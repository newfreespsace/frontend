import RemoteSubmitMenuItem from "@/remote-judge/RemoteSubmitMenuItem";
import { MyHacksMenuItem } from "@/hack/HackPanel";
import { isRemoteProblem } from "@/remote-judge/api";
import React, { useEffect, useState, useRef } from "react";
import {
  Dropdown,
  Grid,
  Icon,
  Label,
  Header,
  Statistic,
  Menu,
  Divider,
  Segment,
  Popup,
  Button,
  Form,
  Message,
  Loader
} from "semantic-ui-react";
import { observer } from "mobx-react";
import update from "immutability-helper";
import objectPath from "object-path";
import { v4 as uuid } from "uuid";

import style from "./ProblemViewPage.module.less";

import api from "@/api";
import { Locale } from "@/interfaces/Locale";
import localeMeta from "@/locales/meta";
import { appState } from "@/appState";
import {
  useLocalizer,
  useLoginOrRegisterNavigation,
  useDialog,
  useAsyncCallbackPending,
  useRecaptcha,
  useScreenWidthWithin,
  useNavigationChecked,
  Link,
  useConfirmNavigation
} from "@/utils/hooks";
import toast from "@/utils/toast";
import copyToClipboard from "@/utils/copyToClipboard";
import { isValidDisplayId } from "@/utils/validators";
import PermissionManager from "@/components/LazyPermissionManager";
import { sortTags } from "../problemTag";
import { defineRoute, RouteError } from "@/AppRouter";
import { StatusIcon } from "@/components/StatusText";
import { ProblemType } from "@/interfaces/ProblemType";
import { ProblemTypeView } from "./common/interface";
import MarkdownContent, { MarkdownContentPatcher } from "@/markdown/MarkdownContent";
import { callApiWithFileUpload } from "@/utils/callApiWithFileUpload";
import { getProblemDisplayName, getProblemUrl } from "../utils";
import { onEnterPress } from "@/utils/onEnterPress";
import { downloadProblemFile, downloadProblemFilesAsArchive } from "../files/ProblemFilesPage";
import { makeToBeLocalizedText } from "@/locales";
import { EmojiRenderer } from "@/components/EmojiRenderer";
import formatDateTime from "@/utils/formatDateTime";
import { markSubmissionForCelebration } from "@/utils/submissionCelebration";
import { getContestProblemLabel } from "@/utils/contestProblemLabel";
import ContestProblemNavigation from "./common/ContestProblemNavigation";
import ProblemDifficulty from "./ProblemDifficulty";
import ProblemDifficultyRatings from "./ProblemDifficultyRatings";

export function useProblemViewMarkdownContentPatcher(
  problemId: number,
  contestContext?: { contestId: number; contestProblemIndex: number }
): MarkdownContentPatcher {
  const _ = useLocalizer();

  const FILE_DOWNLOAD_LINK_PREFIX = "file:";
  const FILE_DOWNLOAD_LINK_ALL_PREFIX = "allfiles:";

  const FILE_DOWNLOAD_LINK_PREFIXES = [FILE_DOWNLOAD_LINK_PREFIX, FILE_DOWNLOAD_LINK_ALL_PREFIX];

  function isStartedWithFileDownloadPrefix(url: string) {
    return FILE_DOWNLOAD_LINK_PREFIXES.some(s => url.startsWith(s));
  }

  function tryParseAndDownload(fileUrl: string) {
    if (fileUrl.startsWith(FILE_DOWNLOAD_LINK_ALL_PREFIX)) {
      downloadProblemFilesAsArchive(
        problemId,
        fileUrl.substr(FILE_DOWNLOAD_LINK_ALL_PREFIX.length),
        "AdditionalFile",
        [],
        _,
        contestContext
      );
      return true;
    } else if (fileUrl.startsWith(FILE_DOWNLOAD_LINK_PREFIX)) {
      const filename = fileUrl.substr(FILE_DOWNLOAD_LINK_PREFIX.length).split("/").join("");

      downloadProblemFile(problemId, "AdditionalFile", filename, _, contestContext);
      return true;
    }

    return false;
  }

  return {
    onPatchRenderer(renderer) {
      const originValidateLink = renderer.validateLink;
      renderer.validateLink = url => originValidateLink(url) || isStartedWithFileDownloadPrefix(url.toLowerCase());
    },
    onPatchResult(element) {
      const onLinkClick = (href: string) => (e: MouseEvent) => tryParseAndDownload(href) && e.preventDefault();

      for (const link of element.getElementsByTagName("a")) link.addEventListener("click", onLinkClick(link.href));
    },
    onXssFileterAttr(tagName, attrName, value, escapeAttrValue) {
      if (tagName === "a" && attrName === "href" && isStartedWithFileDownloadPrefix(value)) return true;
    }
  };
}

async function fetchData(idType: "id" | "displayId", id: number, locale: Locale) {
  const { requestError, response } = await api.problem.getProblem({
    [idType]: id,
    localizedContentsOfLocale: locale,
    tagsOfLocale: locale,
    samples: true,
    judgeInfo: true,
    judgeInfoToBePreprocessed: true,
    statistics: true,
    hasDifficultyRatings: true,
    discussionCount: true,
    permissionOfCurrentUser: true,
    additionalFiles: true,
    lastSubmissionAndLastAcceptedSubmission: false
  });

  if (requestError) throw new RouteError(requestError, { showRefresh: true, showBack: true });
  else if (response.error) throw new RouteError(makeToBeLocalizedText(`problem.error.${response.error}`));

  sortTags(response.tagsOfLocale);
  return response;
}

async function fetchProblemReview(problemId: number) {
  const { requestError, response } = await api.problemReview.getProblemReview({ problemId });
  if (requestError) throw new RouteError(requestError, { showRefresh: true, showBack: true });
  return response.review;
}

interface ProblemViewPageProps {
  idType?: "id" | "displayId";
  requestedLocale: Locale;
  problem: ApiTypes.GetProblemResponseDto;
  ProblemTypeView: ProblemTypeView<any>;
  review?: ApiTypes.CurrentProblemReviewDto;

  contest?: ApiTypes.ContestMetaDto;
  contestProblems?: ApiTypes.ContestProblemDto[];
  contestPid?: number;
  contestPermissions?: ApiTypes.GetContestProblemResponseDto["permissions"];
}

let ProblemViewPage: React.FC<ProblemViewPageProps> = props => {
  const _ = useLocalizer("problem");
  const navigation = useNavigationChecked();

  const isMobile = useScreenWidthWithin(0, 768);

  const inContest = !!props.contest;
  const contestProblemLabel = inContest ? getContestProblemLabel(props.contestPid - 1) : null;
  const contestDownloadContext = inContest
    ? { contestId: props.contest.id, contestProblemIndex: props.contestPid }
    : undefined;
  const [contestNow, setContestNow] = useState(Date.now());
  const [hasDifficultyRatings, setHasDifficultyRatings] = useState(!!props.problem.hasDifficultyRatings);
  useEffect(() => {
    setHasDifficultyRatings(!!props.problem.hasDifficultyRatings);
  }, [props.problem.meta.id, props.problem.hasDifficultyRatings]);
  const postContestOpensAt = props.contestPermissions?.postContestOpensAt
    ? new Date(props.contestPermissions.postContestOpensAt).getTime()
    : Infinity;
  const contestCanSubmit =
    !inContest ||
    props.contestPermissions?.canSubmit ||
    (props.contestPermissions?.submissionState === "cooldown" && contestNow >= postContestOpensAt);
  useEffect(() => {
    if (props.contestPermissions?.submissionState !== "cooldown") return;
    const timer = window.setInterval(() => setContestNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [props.contestPermissions?.submissionState]);

  const [idString, title, all] = getProblemDisplayName(
    props.problem.meta,
    props.problem.localizedContentsOfLocale.title,
    _,
    "tuple"
  );

  const displayedProblemTitle = inContest ? `${contestProblemLabel}. ${title}` : all;

  useEffect(() => {
    appState.enterNewPage(
      inContest ? `${props.contest.title} - ${displayedProblemTitle}` : `${all} - ${_(".title")}`,
      inContest ? ("contests" as any) : "problem_set"
    );
  }, [appState.locale, props.problem, props.contest]);

  const recaptcha = useRecaptcha();

  // Begin toggle tags
  const [showTags, setShowTags] = useState(appState.showTagsInProblemSet);
  function toggleTags() {
    setShowTags(!showTags);
  }
  // End toggle tags

  // Begin referenced training sections
  const [referencedSections, setReferencedSections] = useState<ApiTypes.ProblemReferencedSectionDto[]>([]);
  useEffect(() => {
    if (inContest) return;

    let cancelled = false;
    api.training
      .querySectionsByProblemId({
        problemId: props.problem.meta.id
      })
      .then(({ requestError, response }) => {
        if (!cancelled && !requestError) setReferencedSections(response.references);
      });

    return () => {
      cancelled = true;
    };
  }, [inContest, props.problem.meta.id]);
  // End referenced training sections

  // Begin referenced contests
  const [referencedContests, setReferencedContests] = useState<ApiTypes.ProblemReferencedContestDto[]>([]);
  useEffect(() => {
    if (inContest) return;

    let cancelled = false;
    api.contest
      .queryContestsByProblemId({
        problemId: props.problem.meta.id
      })
      .then(({ requestError, response }) => {
        if (!cancelled && !requestError) setReferencedContests(response.references);
      });

    return () => {
      cancelled = true;
    };
  }, [inContest, props.problem.meta.id]);
  // End referenced contests

  // Begin copy sample
  const [lastCopiedSample, setLastCopiedSample] = useState<{ id: number; type: "input" | "output" }>({
    id: null,
    type: null
  });
  async function onCopySampleClick(id: number, type: "input" | "output", data: string) {
    if (await copyToClipboard(data)) {
      setLastCopiedSample({ id, type });
    } else {
      toast.error(_(".sample.failed_to_copy"));
    }
  }
  // End copy sample

  // Begin set display ID
  const [setDisplayIdInputValue, setSetDisplayIdInputValue] = useState((props.problem.meta.displayId || "").toString());
  const [setDisplayIdPending, onSetDisplayId] = useAsyncCallbackPending(async () => {
    if (!isValidDisplayId(setDisplayIdInputValue)) {
      toast.error(_(".error.INVALID_DISPLAY_ID"));
    } else {
      const { requestError, response } = await api.problem.setProblemDisplayId({
        problemId: props.problem.meta.id,
        displayId: Number(setDisplayIdInputValue)
      });

      if (requestError) toast.error(requestError(_));
      else if (response.error) {
        toast.error(
          _(`.error.${response.error}`, {
            displayId: setDisplayIdInputValue
          })
        );
      } else {
        navigation.unconfirmed.navigate({
          pathname: !Number(setDisplayIdInputValue)
            ? getProblemUrl(props.problem.meta.id, { use: "id" })
            : getProblemUrl(Number(setDisplayIdInputValue), { use: "displayId" }),
          query: props.requestedLocale
            ? {
                locale: props.requestedLocale
              }
            : null
        });
      }
    }
  });
  // End set display ID

  // Begin set public
  const [setPublicPending, onSetPublic] = useAsyncCallbackPending(async (isPublic: boolean) => {
    const { requestError, response } = await api.problem.setProblemPublic({
      problemId: props.problem.meta.id,
      isPublic
    });

    if (requestError) toast.error(requestError(_));
    else if (response.error) {
      toast.error(_(`.error.${response.error}`));
    } else return navigation.unconfirmed.refresh();
  });
  // End set public

  // Begin "localized content unavailable" message
  const [localizedContentUnavailableMessageVisable, setLocalizedContentUnavailableMessageVisable] = useState(
    !appState.userPreference?.locale?.hideUnavailableMessage
  );
  // End "locaized content unavailable" message

  // Begin Permission Manager
  const refOpenPermissionManager = useRef<() => Promise<boolean>>();
  const [permissionManagerLoading, setPermissionManagerLoading] = useState(false);
  async function onGetInitialPermissions() {
    const { requestError, response } = await api.problem.getProblem({
      id: props.problem.meta.id,
      owner: true,
      permissions: true
    });
    if (requestError) toast.error(requestError(_));
    else if (response.error) toast.error(_(`.error.${response.error}`));
    else {
      return {
        owner: response.owner,
        userPermissions: response.permissions.userPermissions,
        groupPermissions: response.permissions.groupPermissions,
        haveSubmitPermission: props.problem.permissionOfCurrentUser.includes("ManagePermission")
      };
    }
    return null;
  }

  async function onSubmitPermissions(
    userPermissions: { userId: number; permissionLevel: number }[],
    groupPermissions: { groupId: number; permissionLevel: number }[]
  ) {
    const { requestError, response } = await api.problem.setProblemPermissions({
      problemId: props.problem.meta.id,
      userPermissions: userPermissions as any,
      groupPermissions: groupPermissions as any
    });
    if (requestError) toast.error(requestError(_));
    else if (response.error === "NO_SUCH_PROBLEM") toast.error(_(".error.NO_SUCH_PROBLEM"));
    else if (response.error) return response;
    return true;
  }

  async function onClickPermissionManage() {
    if (permissionManagerLoading) return;
    setPermissionManagerLoading(true);
    await refOpenPermissionManager.current();
    setPermissionManagerLoading(false);
  }

  const permissionManager = (
    <PermissionManager
      objectDescription={_(".action.permission_manager_description", { idString })}
      permissionsLevelDetails={{
        1: {
          title: _(".permission_level.read")
        },
        2: {
          title: _(".permission_level.write")
        }
      }}
      refOpen={refOpenPermissionManager}
      onGetInitialPermissions={onGetInitialPermissions}
      onSubmitPermissions={onSubmitPermissions}
    />
  );
  // End Permission Manager

  // Begin delete
  const [deletePending, onDelete] = useAsyncCallbackPending(async () => {
    const { requestError, response } = await api.problem.deleteProblem({
      problemId: props.problem.meta.id
    });
    if (requestError) toast.error(requestError(_));
    else if (response.error) toast.error(_(`.error.${response.error}`));
    else {
      toast.success(_(".action.delete_success"));
      navigation.unconfirmed.navigate("/p");
    }
  });
  const deleteDialog = useDialog(
    {
      basic: true
    },
    () => (
      <>
        <Header icon="delete" className={style.dialogHeader} content={_(".action.delete_confirm_title")} />
      </>
    ),
    () => _(".action.delete_confirm_content"),
    () => (
      <>
        <Button
          basic
          inverted
          negative
          content={_(".action.delete_confirm")}
          loading={deletePending}
          onClick={onDelete}
        />
        <Button
          basic
          inverted
          content={_(".action.delete_cancel")}
          disabled={deletePending}
          onClick={() => deleteDialog.close()}
        />
      </>
    )
  );
  // End delete

  const ProblemTypeView = props.ProblemTypeView;
  const remoteProblem = isRemoteProblem(props.problem.meta);
  const [, setRemoteRevision] = useState(0);
  async function refreshRemoteResult() {
    if (inContest) return;
    const { response } = await api.problem.getProblem({
      id: props.problem.meta.id,
      statistics: true,
      lastSubmissionAndLastAcceptedSubmission: true
    });
    if (response?.meta) {
      Object.assign(props.problem.meta, response.meta);
      props.problem.lastSubmission = response.lastSubmission;
      setRemoteRevision(value => value + 1);
    }
  }

  // Begin submit
  const [inSubmitView, setInSubmitView] = useState(false);
  const refScrollTopBackup = useRef(0);
  const [submissionContent, setSubmissionContent] = useState(
    (!props.review && !inContest && props.problem.lastSubmission?.lastSubmissionContent) ||
      ProblemTypeView.getDefaultSubmissionContent()
  );
  const scrollElement = document.documentElement;

  function openSubmitView() {
    refScrollTopBackup.current = scrollElement.scrollTop;
    scrollElement.scrollTop = 0;
    setInSubmitView(true);
  }

  function closeSubmitView() {
    // Restore scroll top if we're not on a mobile view
    window.requestAnimationFrame(() => {
      scrollElement.scrollTop = isMobile ? 0 : refScrollTopBackup.current;
    });
    setInSubmitView(false);
  }

  const [modified, setModified] = useConfirmNavigation();
  function updateSubmissionContent(path: string, value: any) {
    setModified(true);
    const spec = {};
    objectPath.set(spec, path + ".$set", value);
    setSubmissionContent(submissionContent => update(submissionContent, spec));
  }

  const [submitPending, setSubmitPending] = useState(false);

  async function onSubmit(onGetSubmitFile?: () => Promise<Blob>) {
    if (submitPending) return;
    setSubmitPending(true);

    const { uploadError, requestError, response } = await callApiWithFileUpload(
      api.submission.submit,
      {
        problemId: props.problem.meta.id,
        ...(inContest
          ? {
              contestId: props.contest.id,
              contestProblemIndex: props.contestPid
            }
          : {}),
        content: submissionContent
      },
      () => recaptcha("SubmitProblem"),
      onGetSubmitFile ? await onGetSubmitFile() : null
    );

    if (uploadError) toast.error(_(".upload_error", { error: String(uploadError) }));
    else if (requestError) toast.error(requestError(_));
    else if (response.error) {
      toast.error(_(`.error.${response.error}`));
    } else {
      setModified(false);
      if (!inContest) markSubmissionForCelebration(response.submissionId);
      navigation.navigate(
        inContest ? `/c/${props.contest.id}/s/${response.submissionId}` : `/s/${response.submissionId}`
      );
    }

    setSubmitPending(false);
  }
  // End submit

  const navigateToLogin = useLoginOrRegisterNavigation("login");

  const hasStatistics =
    props.problem.meta.acceptedSubmissionCount != null && props.problem.meta.submissionCount != null;
  const statistic = hasStatistics ? (
    <Statistic.Group size="small" className={style.statistic}>
      <Statistic>
        <Statistic.Value>{props.problem.meta.acceptedSubmissionCount}</Statistic.Value>
        <Statistic.Label>{_(".statistic.accepted")}</Statistic.Label>
      </Statistic>
      <Statistic>
        <Statistic.Value>{props.problem.meta.submissionCount}</Statistic.Value>
        <Statistic.Label>{_(".statistic.submissions")}</Statistic.Label>
      </Statistic>
    </Statistic.Group>
  ) : null;

  const referencedSectionList = !inContest && referencedSections.length > 0 && (
    <Menu pointing secondary vertical className={`${style.actionMenu} ${style.referencesMenu}`}>
      <Menu.Item className={style.referencesTitle} disabled>
        {_(".referenced_sections.title")}
      </Menu.Item>
      {referencedSections.map(reference => (
        <Menu.Item
          as={Link}
          key={`${reference.trainingId}-${reference.chapterId}-${reference.sectionId}`}
          className={style.referenceItem}
          href={`/t/${reference.trainingId}/${reference.chapterId}/${reference.sectionId}`}
        >
          <span>{reference.sectionTitle}</span>
        </Menu.Item>
      ))}
    </Menu>
  );

  const referencedContestList = !inContest && referencedContests.length > 0 && (
    <Menu pointing secondary vertical className={`${style.actionMenu} ${style.referencesMenu}`}>
      <Menu.Item className={style.referencesTitle} disabled>
        {_(".referenced_contests.title")}
      </Menu.Item>
      {referencedContests.map(reference => (
        <Menu.Item
          as={Link}
          key={reference.contestId}
          className={style.referenceItem}
          href={`/c/${reference.contestId}`}
        >
          <span>{reference.contestTitle}</span>
        </Menu.Item>
      ))}
    </Menu>
  );

  const problemViewMarkdownContentPatcher = useProblemViewMarkdownContentPatcher(
    props.problem.meta.id,
    contestDownloadContext
  );
  const lastAcceptedSubmission = !inContest && props.problem.lastSubmission?.lastAcceptedSubmission;
  return (
    <>
      {permissionManager}
      {deleteDialog.element}
      {props.review && (
        <Message info icon>
          <Icon name="repeat" />
          <Message.Content>
            <Message.Header>
              {_(".review.header", {
                current: props.review.reviewNumber,
                total: props.review.totalReviewCount
              })}
            </Message.Header>
            <div>
              {_(".review.deadline", {
                time: formatDateTime(props.review.dueAt)[1]
              })}
              {props.review.overdue &&
                ` · ${_(".review.overdue", {
                  days: props.review.overdueDays
                })}`}
            </div>
            <div>{_(".review.instructions")}</div>
          </Message.Content>
        </Message>
      )}
      <div className={style.topContainer}>
        <div className={style.titleSection}>
          <Header as="h1" className={style.header}>
            {lastAcceptedSubmission && (
              <Link className={style.lastAcceptedSubmission} href={`/s/${lastAcceptedSubmission.id}`}>
                <StatusIcon status="Accepted" />
              </Link>
            )}
            <EmojiRenderer>
              <span>{inContest ? displayedProblemTitle : `${idString}. ${title}`}</span>
            </EmojiRenderer>
            {props.problem.meta.locales.length > 1 && (
              <Dropdown icon="globe" className={style.languageSelectIcon}>
                <Dropdown.Menu>
                  {props.problem.meta.locales.map((locale: Locale) => (
                    <Dropdown.Item
                      key={locale}
                      onClick={() => {
                        navigation.navigate({
                          query: {
                            locale: locale
                          }
                        });
                      }}
                      flag={localeMeta[locale].flag}
                      text={_(`language.${locale}`)}
                      value={locale}
                      selected={locale === props.problem.localizedContentsOfLocale.locale}
                    />
                  ))}
                </Dropdown.Menu>
              </Dropdown>
            )}
          </Header>

          <div className={style.labels}>
            {!inContest && !props.problem.meta.isPublic && (
              <Label size={isMobile ? "small" : null} color="red" basic>
                <Icon name="eye slash" />
                {_(`.meta_labels.non_public`)}
              </Label>
            )}
            {!inContest && !props.problem.meta.displayId && (
              <Label size={isMobile ? "small" : null} color="brown" basic>
                <Icon name="hashtag" />
                {_(`.meta_labels.no_display_id`)}
              </Label>
            )}
            <Label size={isMobile ? "small" : null} color="teal">
              <Icon name="book" />
              {_(`.type.${props.problem.meta.type}`)}
            </Label>
            {!inContest && (
              <ProblemDifficulty
                key={props.problem.meta.id}
                problemId={props.problem.meta.id}
                initialDifficulty={props.problem.meta.difficulty}
                size={isMobile ? "small" : undefined}
                onRated={() => setHasDifficultyRatings(true)}
              />
            )}
            {remoteProblem ? (
              <Label>{props.problem.meta.submissionMethod}</Label>
            ) : (
              <ProblemTypeView.Labels
                size={isMobile ? "small" : null}
                judgeInfo={props.problem.judgeInfo}
                hackEnabled={props.problem.hackEnabled}
              />
            )}
            {!inContest && props.problem.tagsOfLocale.length > 0 && (
              <>
                <Label
                  size={isMobile ? "small" : null}
                  color="grey"
                  as="a"
                  onClick={toggleTags}
                  className={style.toggleTagsLabel}
                >
                  {!showTags ? _(".show_tags") : _(".hide_tags")}
                  <Icon name={"caret down"} style={{ transform: showTags && "rotateZ(-90deg)" }} />
                </Label>
                {showTags && (
                  <>
                    {props.problem.tagsOfLocale.map(tag => (
                      <EmojiRenderer key={tag.id}>
                        <Label
                          size={isMobile ? "small" : null}
                          content={tag.name}
                          color={tag.color as any}
                          as={Link}
                          href={{
                            pathname: "/p",
                            query: {
                              tagIds: tag.id.toString()
                            }
                          }}
                        />
                      </EmojiRenderer>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </div>
        {!isMobile && statistic}
      </div>
      <Divider className={style.divider} />
      {!remoteProblem && (
        <ProblemTypeView.SubmitView
          judgeInfo={props.problem.judgeInfo}
          lastSubmission={!inContest ? props.problem.lastSubmission : undefined}
          inSubmitView={inSubmitView}
          pendingSubmit={submitPending}
          submissionContent={submissionContent}
          onCloseSubmitView={closeSubmitView}
          onUpdateSubmissionContent={updateSubmissionContent}
          onSubmit={onSubmit}
        />
      )}
      <div className={style.statementView} style={{ display: inSubmitView ? "none" : null }}>
        <div className={style.leftContainer}>
          {inContest && props.contestPermissions?.submissionState === "cooldown" && !contestCanSubmit && (
            <Message
              info
              content={_(".post_submission_opens_at", {
                time: formatDateTime(props.contestPermissions.postContestOpensAt)[1]
              })}
            />
          )}
          {localizedContentUnavailableMessageVisable &&
            ![appState.contentLocale, props.requestedLocale].includes(
              props.problem.localizedContentsOfLocale.locale as Locale
            ) && (
              <Message
                onDismiss={() => setLocalizedContentUnavailableMessageVisable(false)}
                content={
                  <span
                    dangerouslySetInnerHTML={{
                      __html: _("common.localized_content_unavailable", {
                        display_locale: `<b>${_(`language.${props.problem.localizedContentsOfLocale.locale}`)}</b>`
                      })
                    }}
                  />
                }
              />
            )}
          {props.problem.localizedContentsOfLocale.contentSections.map((section, i) => (
            <React.Fragment key={i}>
              <EmojiRenderer>
                <Header size="large">{section.sectionTitle}</Header>
              </EmojiRenderer>
              {section.type === "Text" ? (
                <>
                  <MarkdownContent content={section.text} patcher={problemViewMarkdownContentPatcher} />
                </>
              ) : (
                <>
                  <Grid columns="equal">
                    <Grid.Row>
                      <Grid.Column className={style.sample + " " + style.sampleInput}>
                        <Header size="small" className={style.sampleHeader}>
                          {_(".sample.input")}
                          <Label
                            size="small"
                            as="a"
                            pointing="below"
                            className={style.copySample}
                            onClick={e =>
                              onCopySampleClick(
                                section.sampleId,
                                "input",
                                props.problem.samples[section.sampleId].inputData
                              )
                            }
                          >
                            {lastCopiedSample.id === section.sampleId && lastCopiedSample.type === "input"
                              ? _(".sample.copied")
                              : _(".sample.copy")}
                          </Label>
                        </Header>
                        <Segment className={style.sampleDataSegment}>
                          <EmojiRenderer>
                            <pre className={style.sampleDataPre}>
                              <code>{props.problem.samples[section.sampleId].inputData}</code>
                            </pre>
                          </EmojiRenderer>
                        </Segment>
                      </Grid.Column>
                      <Grid.Column
                        className={
                          style.sample +
                          " " +
                          style.sampleOutput +
                          (props.problem.samples[section.sampleId].outputData === "" ? " " + style.empty : "")
                        }
                      >
                        <Header size="small" className={style.sampleHeader}>
                          {_(".sample.output")}
                          <Label
                            size="small"
                            as="a"
                            pointing="below"
                            className={style.copySample}
                            onClick={e =>
                              onCopySampleClick(
                                section.sampleId,
                                "output",
                                props.problem.samples[section.sampleId].outputData
                              )
                            }
                          >
                            {lastCopiedSample.id === section.sampleId && lastCopiedSample.type === "output"
                              ? _(".sample.copied")
                              : _(".sample.copy")}
                          </Label>
                        </Header>
                        <Segment className={style.sampleDataSegment}>
                          <EmojiRenderer>
                            <pre className={style.sampleDataPre}>
                              <code>{props.problem.samples[section.sampleId].outputData}</code>
                            </pre>
                          </EmojiRenderer>
                        </Segment>
                      </Grid.Column>
                    </Grid.Row>
                    <Grid.Row className={style.sampleExplanation}>
                      <Grid.Column>
                        <MarkdownContent content={section.text} patcher={problemViewMarkdownContentPatcher} />
                      </Grid.Column>
                    </Grid.Row>
                  </Grid>
                </>
              )}
            </React.Fragment>
          ))}
        </div>
        {isMobile && (
          <>
            <Divider className={style.divider + " " + style.dividerBottom} />
            {statistic}
          </>
        )}
        <div className={style.rightContainer}>
          <div className={style.actionMenusWrapper}>
            {inContest && (
              <ContestProblemNavigation
                contest={props.contest}
                problems={props.contestProblems}
                currentPid={props.contestPid}
                hideSubmissionResults={props.contest.type === "noi" && props.contestPermissions?.running}
              />
            )}
            <Menu pointing secondary vertical className={style.actionMenu}>
              {remoteProblem && (
                <RemoteSubmitMenuItem
                  className={style.menuItemImportant}
                  meta={props.problem.meta}
                  context={{
                    problemId: props.problem.meta.id,
                    ...(inContest ? { contestId: props.contest.id, contestProblemIndex: props.contestPid } : {})
                  }}
                  canSubmit={contestCanSubmit && props.problem.submittable}
                  onResult={refreshRemoteResult}
                />
              )}
              {!remoteProblem &&
                contestCanSubmit &&
                props.problem.submittable &&
                props.ProblemTypeView.isSubmittable(props.problem.judgeInfo) && (
                  <Popup
                    trigger={
                      <Menu.Item
                        className={style.menuItemImportant}
                        name={_(".action.submit")}
                        icon="paper plane"
                        onClick={appState.currentUser ? openSubmitView : null}
                      />
                    }
                    disabled={!!appState.currentUser}
                    content={
                      <Button primary content={_(".action.login_to_submit")} onClick={() => navigateToLogin()} />
                    }
                    on="click"
                    position="top left"
                  />
                )}
              {!props.review && (
                <Menu.Item
                  name={_(".action.submission")}
                  icon="list"
                  as={Link}
                  href={{
                    pathname: "/s",
                    query: inContest
                      ? {
                          contestId: props.contest.id.toString(),
                          contestProblemIndex: props.contestPid.toString(),
                          ...(appState.activeGroupContests.some(
                            activeContest => activeContest.id === props.contest.id
                          ) && appState.currentUser
                            ? { submitter: appState.currentUser.username }
                            : {})
                        }
                      : props.idType === "id"
                      ? {
                          problemId: props.problem.meta.id.toString()
                        }
                      : {
                          problemDisplayId: props.problem.meta.displayId.toString()
                        }
                  }}
                />
              )}

              {inContest && !remoteProblem && props.problem.additionalFiles?.length > 0 && (
                <Menu.Item
                  name={_(".action.additional_files")}
                  icon="folder open"
                  as={Link}
                  href={{ pathname: `/c/${props.contest.id}/p/${props.contestPid}/files` }}
                />
              )}

              {inContest && (appState.currentUser?.isAdmin || props.contestPermissions?.canGoToProblemSet) && (
                <Menu.Item
                  name={_(".action.go_to_problem_set")}
                  icon="book"
                  as={Link}
                  href={getProblemUrl(props.problem.meta)}
                />
              )}

              {inContest && ProblemTypeView.enableStatistics() && (
                <Menu.Item
                  name={_(".action.back_to_contest")}
                  icon="arrow left"
                  as={Link}
                  href={{ pathname: `/c/${props.contest.id}` }}
                />
              )}

              {!props.review && !inContest && ProblemTypeView.enableStatistics() && (
                <Menu.Item
                  name={_(".action.statistics")}
                  icon="sort content ascending"
                  as={Link}
                  href={getProblemUrl(props.problem.meta, { subRoute: "statistics/fastest" })}
                />
              )}

              {!props.review && !inContest && hasDifficultyRatings && (
                <ProblemDifficultyRatings problemId={props.problem.meta.id} />
              )}

              {!props.review && !inContest && (
                <Menu.Item
                  as={Link}
                  href={{
                    pathname: "/d",
                    query: {
                      problemId: props.problem.meta.id
                    }
                  }}
                >
                  <Icon name="comments" />
                  {_(".action.discussion")}
                  {props.problem.discussionCount ? (
                    <Label
                      className={style.discussionCount}
                      circular
                      content={props.problem.discussionCount}
                      size="tiny"
                    />
                  ) : null}
                </Menu.Item>
              )}
              {!inContest && !remoteProblem && (
                <Menu.Item
                  name={_(".action.files")}
                  icon="folder open"
                  as={Link}
                  href={getProblemUrl(props.problem.meta, { subRoute: "files" })}
                />
              )}
              {!remoteProblem &&
                props.problem.meta.type === ProblemType.Traditional &&
                (!inContest ||
                  (!props.contestPermissions?.running && new Date(props.contest.endTime).getTime() <= Date.now())) &&
                appState.currentUser &&
                !appState.activeGroupContests?.length && (
                  <MyHacksMenuItem
                    key={`${props.problem.meta.id}-${props.contest?.id}-${appState.currentUser.id}`}
                    problemId={props.problem.meta.id}
                    contestId={props.contest?.id}
                  />
                )}
            </Menu>
            {!inContest && (
              <>
                <Menu pointing secondary vertical className={`${style.actionMenu} ${style.secondActionMenu}`}>
                  {props.problem.permissionOfCurrentUser.includes("Modify") && (
                    <Menu.Item
                      name={_(".action.edit")}
                      icon="edit"
                      as={Link}
                      href={{
                        pathname: getProblemUrl(props.problem.meta, { subRoute: "edit" }),
                        query: props.requestedLocale
                          ? {
                              locale: props.requestedLocale
                            }
                          : null
                      }}
                    />
                  )}
                  {props.problem.permissionOfCurrentUser.includes("Modify") && (
                    <Menu.Item
                      name={_(".action.judge_settings")}
                      icon="cog"
                      as={Link}
                      href={getProblemUrl(props.problem.meta, { subRoute: "judge-settings" })}
                    />
                  )}
                  {
                    // Normal users won't interested in permissions
                    // Only show permission manage button when the user have write permission
                    props.problem.permissionOfCurrentUser.includes("Modify") && (
                      <Menu.Item onClick={onClickPermissionManage}>
                        <Icon name="key" />
                        {_(".action.permission_manage")}
                        <Loader size="tiny" active={permissionManagerLoading} />
                      </Menu.Item>
                    )
                  }
                  {props.problem.permissionOfCurrentUser.includes("ManagePublicness") && (
                    <Popup
                      trigger={<Menu.Item name={_(".action.set_display_id")} icon="hashtag" />}
                      content={
                        <Form>
                          <Form.Input
                            style={{ width: 230 }}
                            placeholder={_(".action.set_display_id_new")}
                            value={setDisplayIdInputValue}
                            autoComplete="username"
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setSetDisplayIdInputValue(e.target.value)
                            }
                            onKeyPress={onEnterPress(() => onSetDisplayId())}
                          />
                          <Button loading={setDisplayIdPending} onClick={onSetDisplayId}>
                            {_(".action.set_display_id_submit")}
                          </Button>
                        </Form>
                      }
                      on="click"
                      position="top left"
                    />
                  )}
                  {props.problem.permissionOfCurrentUser.includes("ManagePublicness") && (
                    <Popup
                      trigger={
                        <Menu.Item
                          name={props.problem.meta.isPublic ? _(".action.set_non_public") : _(".action.set_public")}
                          icon={props.problem.meta.isPublic ? "eye slash" : "eye"}
                        />
                      }
                      content={
                        <Button
                          loading={setPublicPending}
                          color={props.problem.meta.isPublic ? null : "green"}
                          content={
                            props.problem.meta.isPublic
                              ? _(".action.set_non_public_confirm")
                              : _(".action.set_public_confirm")
                          }
                          onClick={() => onSetPublic(!props.problem.meta.isPublic)}
                        />
                      }
                      on="click"
                      position="top left"
                    />
                  )}
                  {props.problem.permissionOfCurrentUser.includes("Delete") && (
                    <Menu.Item
                      className={style.menuItemDangerous}
                      name={_(".action.delete")}
                      icon="delete"
                      onClick={deleteDialog.open}
                    />
                  )}
                </Menu>
              </>
            )}
            {referencedSectionList}
            {referencedContestList}
          </div>
        </div>
      </div>
    </>
  );
};

ProblemViewPage = observer(ProblemViewPage);

async function getProblemTypeView(type: ProblemType): Promise<ProblemTypeView<any>> {
  return (
    await (() => {
      switch (type) {
        case ProblemType.Traditional:
          return import("./types/TraditionalProblemView");
        case ProblemType.Interaction:
          return import("./types/InteractionProblemView");
        case ProblemType.SubmitAnswer:
          return import("./types/SubmitAnswerProblemView");
      }
    })()
  ).default;
}

export default {
  byId: defineRoute(async request => {
    const id = parseInt(request.params["id"]);
    const requestedLocale: Locale = request.query["locale"] in Locale && (request.query["locale"] as Locale);
    const problem = await fetchData("id", id, requestedLocale || appState.contentLocale);
    const review = request.query.review === "true" ? await fetchProblemReview(problem.meta.id) : null;

    return (
      <ProblemViewPage
        key={uuid()}
        idType="id"
        requestedLocale={requestedLocale}
        problem={problem}
        review={review}
        ProblemTypeView={await getProblemTypeView(problem.meta.type as ProblemType)}
      />
    );
  }),
  byDisplayId: defineRoute(async request => {
    const displayId = parseInt(request.params["displayId"]);
    const requestedLocale: Locale = request.query["locale"] in Locale && (request.query["locale"] as Locale);
    const problem = await fetchData("displayId", displayId, requestedLocale || appState.contentLocale);
    const review = request.query.review === "true" ? await fetchProblemReview(problem.meta.id) : null;

    return (
      <ProblemViewPage
        key={uuid()}
        idType="displayId"
        requestedLocale={requestedLocale}
        problem={problem}
        review={review}
        ProblemTypeView={await getProblemTypeView(problem.meta.type as ProblemType)}
      />
    );
  }),
  contest: defineRoute(async request => {
    const cid = Number(request.params.id);
    const pid = Number(request.params.pid);
    const requestedLocale: Locale = request.query["locale"] in Locale && (request.query["locale"] as Locale);
    const response = await fetchContestProblemData(cid, pid, requestedLocale || appState.contentLocale);
    const review = request.query.review === "true" ? await fetchProblemReview(response.problem.meta.id) : null;

    const ProblemTypeView = await getProblemTypeView(response.problem.meta.type as ProblemType);

    return (
      <ProblemViewPage
        idType="id"
        requestedLocale={requestedLocale}
        problem={response.problem}
        review={review}
        ProblemTypeView={ProblemTypeView}
        contest={response.contest}
        contestProblems={response.problems}
        contestPid={response.pid}
        contestPermissions={response.permissions}
      />
    );
  })
};

async function fetchContestProblemData(cid: number, pid: number, locale: Locale) {
  const { requestError, response } = await api.contest.getContestProblem({
    contestId: cid,
    pid,
    locale
  });

  if (requestError) throw new RouteError(requestError, { showRefresh: true, showBack: true });
  if (response.error) throw new RouteError(makeToBeLocalizedText(`contest.error.${response.error}`));

  return response;
}
