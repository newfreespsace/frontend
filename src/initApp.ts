import { appState, initAppStateStore, setAuthToken, syncAuthToken } from "@/appState";
import { getAuthToken } from "@/authToken";
import api from "@/api";
import { loadGoogleAnalytics, loadPlausible } from "@/misc/analytics";
import { runInAction } from "mobx";

interface SessionSwrInfo {
  version: number;
  token: string;
  sessionInfo: ApiTypes.GetSessionInfoResponseDto;
  date: number;
}

const SESSION_SWR_INFO_KEY = "session-swr";
const SESSION_SWR_INFO_VERSION = 1;
const SESSION_SWR_INFO_VALID_FOR = 7 * 24 * 60 * 60 * 1000;
let contestRestrictionTimer: number;

function scheduleContestRestrictionRefresh(sessionInfo: ApiTypes.GetSessionInfoResponseDto) {
  window.clearTimeout(contestRestrictionTimer);
  const delay = sessionInfo.contestRestrictionRefreshAfterMs;
  if (sessionInfo.userMeta && Number.isFinite(delay)) {
    contestRestrictionTimer = window.setTimeout(() => {
      const reload = () => window.location.reload();
      void refreshSession().then(reload, reload);
    }, Math.min(delay + 200, 0x7fffffff));
  }
}

function applySessionInfo(sessionInfo: ApiTypes.GetSessionInfoResponseDto) {
  runInAction(() => {
    appState.currentUser = sessionInfo.userMeta;
    appState.currentUserJoinedGroupsCount = sessionInfo.joinedGroupsCount;
    appState.currentUserPrivileges = sessionInfo.userPrivileges || [];
    appState.activeGroupContests = sessionInfo.activeGroupContests || [];
    appState.userPreference = sessionInfo.userPreference || {};
    appState.serverPreference = sessionInfo.serverPreference;
    appState.serverVersion = sessionInfo.serverVersion;
  });
}

function saveSessionSwrInfo(sessionInfo: ApiTypes.GetSessionInfoResponseDto) {
  localStorage.setItem(
    SESSION_SWR_INFO_KEY,
    JSON.stringify(<SessionSwrInfo>{
      version: SESSION_SWR_INFO_VERSION,
      token: appState.token,
      sessionInfo,
      date: Date.now()
    })
  );
}

// Wait for getSessionInfo JSONP API returns
async function waitForSessionInitialization() {
  const requestedToken = window.initialSessionToken;
  const sessionInfo =
    window.sessionInfo ||
    (await new Promise(resolve => {
      window.getSessionInfoCallback = sessionInfo => {
        resolve(sessionInfo);
        delete window.getSessionInfoCallback;
      };
    }));

  delete window.sessionInfo;
  if (getAuthToken() !== requestedToken) {
    syncAuthToken();
    await refreshSession();
    return;
  }

  if (!sessionInfo.userMeta && requestedToken) setAuthToken("");
  applySessionInfo(sessionInfo);
  scheduleContestRestrictionRefresh(sessionInfo);
  saveSessionSwrInfo(sessionInfo);
  console.log("session refreshed");
}

// SWR cache for getSessionInfo JSONP API
function firstSessionInitialization() {
  let sessionSwrInfo: SessionSwrInfo;
  try {
    sessionSwrInfo = JSON.parse(localStorage.getItem(SESSION_SWR_INFO_KEY));
  } catch {}

  let usingCachedSessionInfo = false;
  if (
    sessionSwrInfo?.version === SESSION_SWR_INFO_VERSION &&
    sessionSwrInfo.token === appState.token &&
    Date.now() - sessionSwrInfo.date <= SESSION_SWR_INFO_VALID_FOR
  ) {
    console.log("session stale");
    applySessionInfo(sessionSwrInfo.sessionInfo);
    usingCachedSessionInfo = true;
  }

  // revalidate (and apply new session info after)
  const waitNewSessionInfoPromise = waitForSessionInitialization();
  if (!usingCachedSessionInfo) return waitNewSessionInfoPromise;
}

export default async function initApp() {
  await initAppStateStore();
  await firstSessionInitialization();
  loadGoogleAnalytics(appState.serverPreference.misc.googleAnalyticsId);
  loadPlausible(appState.serverPreference.misc.plausibleApiEndpoint);
}

export const refreshSession = async () => {
  const token = syncAuthToken();
  const { requestError, response } = await api.auth.getSessionInfo({ token });
  if (requestError) throw new Error("Failed to refresh session");
  if (getAuthToken() !== token) return;

  if (!response.userMeta && token) setAuthToken("");
  applySessionInfo(response);
  scheduleContestRestrictionRefresh(response);
  saveSessionSwrInfo(response);
};

export const refreshSessionIfChanged = async () => {
  while (getAuthToken() !== appState.token) await refreshSession();
};
