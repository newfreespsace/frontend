import React, { Suspense, useMemo } from "react";
import { mount, lazy, withView, route, redirect, Matcher, map, NaviRequest } from "navi";
import { NotFoundBoundary, Router, View } from "react-navi";
import { IntlProvider } from "react-intl";
import { observer } from "mobx-react";
import { GoogleReCaptchaProvider } from "react-google-recaptcha-v3";

import AppLayout from "./layouts/AppLayout";
import ErrorPage, { ErrorPageProps } from "./pages/error/ErrorPage";
import getRoute from "./utils/getRoute";
import { appState } from "./appState";
import { refreshSessionIfChanged } from "./initApp";
import { loadLocaleData, makeToBeLocalizedText, ToBeLocalizedText } from "./locales";
import localeMeta from "./locales/meta";

export class RouteError implements ErrorPageProps {
  constructor(
    public message: React.ReactNode | ToBeLocalizedText,
    public options: {
      showRefresh?: true;
      showBack?: true;
    } = { showBack: true }
  ) {}
}

export function defineRoute(getViewFunction: (request: NaviRequest) => Promise<React.ReactNode | Matcher<any, any>>) {
  return map(async request => {
    try {
      const result = await getViewFunction(request);
      return typeof result === "function"
        ? (result as Matcher<any, any>)
        : route({
            view: result
          });
    } catch (e) {
      if (e instanceof RouteError)
        return route({
          view: <ErrorPage {...e} />
        });

      if (!(e instanceof Error)) e = new Error(String(e));
      return route({
        view: <ErrorPage uncaughtError={e} message={null} options={null} />
      });
    }
  });
}

class ErrorBoundary extends React.Component<React.PropsWithChildren, { hasError: boolean; error?: Error }> {
  constructor(props: React.PropsWithChildren) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: unknown) {
    return { hasError: true, error: error instanceof Error ? error : new Error(String(error)) };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPage
          uncaughtError={this.state.error}
          message={null}
          options={null}
          onRecover={() => this.setState({ hasError: false })}
        />
      );
    }

    return this.props.children;
  }
}

export function legacyRoutes(paths: Record<string, Matcher<any, any>>): Record<string, Matcher<any, any>> {
  return appState.serverPreference.misc.redirectLegacyUrls ? paths : {};
}

function isContestLockedPath(request: NaviRequest): boolean {
  const contests = appState.activeGroupContests || [];
  if (contests.length === 0) return true;

  const activeContestIds = new Set(contests.map(contest => String(contest.id)));
  const pathname = request.path;

  if (pathname === "/c" || pathname === "/c/") return true;

  const contestMatch = pathname.match(/^\/c\/(\d+)(?:\/p\/\d+(?:\/files)?|\/s\/\d+|\/ranklist|\/post-ranklist)?\/?$/);
  if (contestMatch) return activeContestIds.has(contestMatch[1]);

  if (pathname === "/s" || pathname === "/s/") {
    const contestId = request.query.contestId;
    return activeContestIds.has(contestId) && request.query.submitter === appState.currentUser?.username;
  }

  return false;
}

function isAnonymousAllowedPath(pathname: string): boolean {
  return pathname === "/login" || pathname === "/register" || pathname === "/forgot";
}

function withLoginRequired(routes: Matcher<any, any>): Matcher<any, any> {
  return map(async request => {
    await refreshSessionIfChanged();
    const loggedIn = Boolean(appState.currentUser);

    if (!loggedIn) {
      if (isAnonymousAllowedPath(request.path)) return routes;
      const lesson = /^\/courseware\/(?:[1-9]\d*|demo)\/?$/.test(request.path)
        ? request.path
        : request.path === "/classroom" && /^(?:[1-9]\d*|demo)$/.test(request.query.id)
        ? "/courseware/" + request.query.id
        : "";
      if (lesson) return redirect("/login?loginRedirectUrl=" + encodeURIComponent(lesson), { exact: false });
      return redirect("/login", { exact: false });
    }

    if (request.path === "/login" && request.query.loginRedirectUrl) return routes;

    if (request.path === "/login" || request.path === "/register" || request.path === "/forgot") {
      return redirect("/", { exact: false });
    }

    return routes;
  });
}

function withContestAccessRestriction(routes: Matcher<any, any>): Matcher<any, any> {
  return map(request => {
    const contestLocked = (appState.activeGroupContests || []).length > 0;
    if (contestLocked && (request.path === "/" || request.path === "")) return redirect("/c");

    if (isContestLockedPath(request)) return routes;

    const restricted = route({
      view: (
        <ErrorPage message={makeToBeLocalizedText("common.contest_access_restricted")} options={{ showBack: true }} />
      )
    });
    // A bare Navi route only matches an empty remaining path.
    if (/^\/(courseware|classroom)(\/|$)/.test(request.path)) {
      return mount({ "/courseware/:id": restricted, "/courseware": restricted, "/classroom": restricted });
    }
    return restricted;
  });
}

const AppRouter: React.FC = () => {
  const routes = useMemo(
    () =>
      withView(
        async () => {
          const localeHyphen = appState.locale.replace("_", "-");
          const localeData = await loadLocaleData(appState.locale);
          const elements = (
            <IntlProvider locale={localeHyphen} messages={localeData}>
              <AppLayout key={localeHyphen}>
                <ErrorBoundary>
                  <NotFoundBoundary
                    render={() => (
                      <ErrorPage message={makeToBeLocalizedText("common.invalid_url")} options={{ showBack: true }} />
                    )}
                  >
                    <View />
                  </NotFoundBoundary>
                </ErrorBoundary>
              </AppLayout>
            </IntlProvider>
          );

          return appState.serverPreference.security.recaptchaEnabled ? (
            <GoogleReCaptchaProvider
              reCaptchaKey={appState.serverPreference.security.recaptchaKey}
              language={localeMeta[appState.locale].recaptchaLanguageCode}
              useRecaptchaNet
            >
              {elements}
            </GoogleReCaptchaProvider>
          ) : (
            elements
          );
        },
        withLoginRequired(
          withContestAccessRestriction(
            mount({
              "/": getRoute(() => import("./pages/home"), "home"),
              "/homepage-settings": getRoute(() => import("./pages/home"), "homeSettings"),
              "/classroom": redirect(request =>
                /^(?:[1-9]\d*|demo)$/.test(request.query.id) ? "/courseware/" + request.query.id : "/courseware"
              ),
              "/courseware": mount({
                "/:id": lazy(() => import("./pages/classroom")),
                "/": lazy(() => import("./pages/classroom"))
              }),
              "/draw": lazy(() => import("./pages/draw")),
              "/reviews": lazy(() => import("./pages/problem-review/ProblemReviewPage")),
              "/login": lazy(() => import("./pages/auth/login")),
              "/register": lazy(() => import("./pages/auth/register")),
              "/forgot": lazy(() => import("./pages/auth/forgot")),
              "/p": getRoute(() => import("./pages/problem"), "p"),
              "/c": getRoute(() => import("./pages/contest"), "c"),
              "/s": getRoute(() => import("./pages/submission"), "s"),
              "/u": getRoute(() => import("./pages/user"), "u"),
              "/user": getRoute(() => import("./pages/user"), "user"),
              "/groups": getRoute(() => import("./pages/user"), "groups"),
              "/d": getRoute(() => import("./pages/discussion"), "d"),
              "/judge-machine": lazy(() => import("./pages/judge-machine")),
              "/site-settings": lazy(() => import("./pages/site-settings")),
              "/notifications/admin": lazy(() => import("./pages/notifications/NotificationAdminPage")),
              "/notifications": lazy(() => import("./pages/notifications/NotificationsPage")),
              "/gallery": lazy(() => import("./pages/gallery")),
              "/t": getRoute(() => import("./pages/training"), "t"),
              ...legacyRoutes({
                "/problem": getRoute(() => import("./pages/problem"), "problem"),
                "/problems": getRoute(() => import("./pages/problem"), "problems"),
                "/contest": getRoute(() => import("./pages/contest"), "contest"),
                "/contests": getRoute(() => import("./pages/contest"), "contests"),
                "/submissions": redirect(request => ({ pathname: "/s", query: request.query })),
                "/submission/:id": redirect(request => `/s/${request.params.id}`),
                "/ranklist": redirect("/u"),
                "/discussion/global": redirect("/d"),
                "/discussion/problems": redirect("/d?problemId=all"),
                "/discussion/problem/:id": redirect(request => `/d?problemId=${request.params.id}`),
                "/article/0/edit": redirect("/d/new"),
                "/article/:id": redirect(request => `/d/${request.params.id}`),
                "/article/:id/edit": redirect(request => `/d/${request.params.id}/edit`)
              })
            })
          )
        )
      ),
    []
  );

  return (
    <Router routes={routes}>
      <Suspense fallback={null}>
        <View />
      </Suspense>
    </Router>
  );
};

export default observer(AppRouter);
