import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Table, Icon, Accordion, Grid, SemanticWIDTHS, Button, Popup, Menu } from "semantic-ui-react";
import { observer } from "mobx-react";
import { v4 as uuid } from "uuid";
import { patch } from "jsondiffpatch";

import style from "./SubmissionPage.module.less";

import { appState } from "@/appState";
import api from "@/api";
import toast from "@/utils/toast";
import { useLocalizer, useSocket, useScreenWidthWithin, useNavigationChecked } from "@/utils/hooks";
import { SubmissionHeader, SubmissionItem, SubmissionItemExtraRows } from "../componments/SubmissionItem";
import StatusText from "@/components/StatusText";
import LazyAccordionContent from "@/components/LazyAccordionContent";
import formatFileSize from "@/utils/formatFileSize";
import downloadFile from "@/utils/downloadFile";
import { SubmissionStatus } from "@/interfaces/SubmissionStatus";
import * as CodeFormatter from "@/utils/CodeFormatter";
import { OmittableAnsiCodeBox, OmittableString } from "@/components/CodeBox";
import { defineRoute, RouteError } from "@/AppRouter";
import { TestcaseResultCommon, ProblemTypeSubmissionView, GetAdditionalSectionsCallback } from "./common/interface";
import { SubmissionProgressMessageMetaOnly, SubmissionProgressType } from "../common";
import { makeToBeLocalizedText } from "@/locales";
import { EmojiRenderer } from "@/components/EmojiRenderer";
import { downloadProblemFile } from "@/pages/problem/files/ProblemFilesPage";
import { consumeSubmissionCelebration, fireAcceptedSubmissionConfetti } from "@/utils/submissionCelebration";
import RemoteSubmissionDetails from "@/remote-judge/RemoteSubmissionDetails";
import { HackHistory, HackSubmissionPanel } from "@/hack/HackPanel";
import { hackApi, saveHackFile } from "@/hack/api";

async function fetchData(submissionId: number) {
  const { requestError, response } = await api.submission.getSubmissionDetail({
    submissionId: submissionId.toString(),
    locale: appState.locale
  });
  if (requestError) throw new RouteError(requestError, { showRefresh: true, showBack: true });
  else if (response.error) throw new RouteError(makeToBeLocalizedText(`submission.error.${response.error}`));

  type RemoveOptional<T> = {
    [K in keyof T]-?: T[K];
  };
  return response as RemoveOptional<ApiTypes.GetSubmissionDetailResponseDto>;
}

interface SubmissionProgressMessage extends SubmissionProgressMessageMetaOnly {
  progressDetail?: SubmissionProgress;
}

interface TestcaseProgressReference {
  // If !waiting && !running && !testcaseHash, it's "Skipped"
  waiting?: boolean;
  running?: boolean;
  testcaseHash?: string;
}

export interface SubmissionProgress<TestcaseResult extends TestcaseResultCommon = TestcaseResultCommon> {
  progressType: SubmissionProgressType;

  // Only valid when finished
  status?: SubmissionStatus;
  score?: number;
  isFirstAccepted?: boolean;

  extraTests?: {
    ordinaryScore: number;
    verdict?: SubmissionStatus;
    failedCaseId?: number;
    testcases?: (SubmissionStatus | "Waiting" | "Running" | "Skipped")[];
    testcaseDetails?: Record<number, { caseId: number; testcaseHash: string }>;
  };

  compile?: {
    compileTaskHash: string;
    success: boolean;
    message: OmittableString;
  };

  systemMessage?: OmittableString;

  // testcaseHash
  // ->
  // result
  testcaseResult?: Record<string, TestcaseResult>;
  samples?: TestcaseProgressReference[];
  subtasks?: {
    score: number;
    fullScore: number;
    testcases: TestcaseProgressReference[];
  }[];
}

export interface SubmissionProgressMeta {
  pending: boolean;
  // e.g. "Running"
  status: string;
  // e.g. "Running 3/10"
  statusText?: string;
  score: number;
  timeUsed: number;
  memoryUsed: number;
}

function parseProgress<T extends TestcaseResultCommon>(
  progress: SubmissionProgress<T>,
  resultMeta?: ApiTypes.SubmissionBasicMetaDto
): SubmissionProgressMeta {
  if (!progress) {
    const resultStatus = resultMeta?.status as string | undefined;
    const status = resultStatus === "Canceled" || resultStatus === "Submitted" ? resultStatus : "Waiting";
    return {
      pending: status === "Waiting",
      status,
      score: 0,
      timeUsed: resultMeta?.remote ? resultMeta.timeUsed : 0,
      memoryUsed: resultMeta?.remote ? resultMeta.memoryUsed : 0
    };
  }

  let status = "",
    pending = true;
  switch (progress.progressType) {
    case SubmissionProgressType.Preparing:
      status = "Preparing";
      break;
    case SubmissionProgressType.Compiling:
      status = "Compiling";
      break;
    case SubmissionProgressType.Running:
      status = "Running";
      break;
    case SubmissionProgressType.Finished:
      status = resultMeta?.status ?? progress.status ?? "Submitted";
      pending = false;
      break;
  }

  let statusText = null;
  let score = 0;

  if (progress.progressType === SubmissionProgressType.Finished) {
    // If finished, use the score from result meta
    score = resultMeta?.score ?? progress.score ?? 0;
  } else if (progress.progressType === SubmissionProgressType.Running) {
    // If NOT finished, calculate score and append progress to the status text
    let totalCount = 0;
    let finishedCount = 0;
    statusText = status;
    if (Array.isArray(progress.subtasks)) {
      for (const subtask of progress.subtasks) {
        score += subtask.score;
        for (const testcase of subtask.testcases) {
          totalCount++;
          if (!testcase.running && !testcase.waiting) finishedCount++;
        }
      }
    }
    const extraTestcases = progress.extraTests?.testcases;
    if (extraTestcases) {
      totalCount += extraTestcases.length;
      finishedCount += extraTestcases.filter(status => status !== "Waiting" && status !== "Running").length;
    }
    if (Array.isArray(progress.subtasks) || extraTestcases?.length) statusText += ` ${finishedCount}/${totalCount}`;
  }

  let timeUsed = 0;
  let memoryUsed = 0;
  if (progress.progressType === SubmissionProgressType.Finished) {
    // If finished, use the time/memory usage from result meta
    timeUsed = resultMeta?.remote ? resultMeta.timeUsed : resultMeta?.timeUsed ?? 0;
    memoryUsed = resultMeta?.remote ? resultMeta.memoryUsed : resultMeta?.memoryUsed ?? 0;
  } else if (Array.isArray(progress.subtasks)) {
    // If NOT finished, calculate them
    for (const subtask of progress.subtasks) {
      for (const { testcaseHash } of subtask.testcases) {
        if (!testcaseHash) continue;
        if (progress.testcaseResult[testcaseHash].time != null) timeUsed += progress.testcaseResult[testcaseHash].time;
        if (progress.testcaseResult[testcaseHash].memory != null)
          memoryUsed = Math.max(memoryUsed, progress.testcaseResult[testcaseHash].memory);
      }
    }
  }

  return {
    pending,
    status,
    statusText,
    score: Math.round(score),
    timeUsed,
    memoryUsed
  };
}

interface SubmissionPageProps {
  meta: ApiTypes.SubmissionMetaDto;
  content: unknown;
  progress: SubmissionProgress;
  progressSubscriptionKey?: string;
  permissionRejudge: boolean;
  permissionCancel: boolean;
  permissionSetPublic: boolean;
  permissionDelete: boolean;
  ProblemTypeSubmissionView: ProblemTypeSubmissionView;
}

let SubmissionPage: React.FC<SubmissionPageProps> = props => {
  const _ = useLocalizer("submission");
  const hack = useLocalizer("hack");
  const navigation = useNavigationChecked();

  useEffect(() => {
    appState.enterNewPage(
      `${_(".title")} #${props.meta.id}`,
      props.meta.contestId ? ("contests" as any) : "submissions"
    );
  }, [appState.locale, props.meta]);

  // The meta only provides fields not changing with progress
  // score, status, time, memory are in the full info
  // score and status are in this meta, but we still use them in full info
  const [remoteMeta, setRemoteMeta] = useState(props.meta.remote);
  const [remoteContent, setRemoteContent] = useState(props.content);

  // Completed submissions have no progress subscription; refresh authorized source content separately.
  useEffect(() => {
    if (remoteMeta?.platform !== "AtCoder" || (remoteContent as { code?: string })?.code) return;
    let stopped = false;
    let inFlight = false;
    const refresh = async () => {
      if (inFlight || document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const data = await fetchData(props.meta.id);
        if (!stopped && data.meta.remote?.platform === "AtCoder") {
          setRemoteMeta(data.meta.remote);
          setRemoteContent(data.content);
        }
      } catch {
        // The detail endpoint checks permissions again on every read.
      } finally {
        inFlight = false;
      }
    };
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [props.meta.id, remoteMeta?.platform, remoteContent]);
  const meta: Pick<
    ApiTypes.SubmissionMetaDto,
    | "id"
    | "remote"
    | "problem"
    | "isPublic"
    | "codeLanguage"
    | "answerSize"
    | "submitTime"
    | "problemTitle"
    | "submitter"
  > = { ...props.meta, remote: remoteMeta };

  const [progress, setProgress] = useState(props.progress);
  const [progressMeta, setProgressMeta] = useState(() => parseProgress(props.progress, props.meta));
  const reloadHackResult = useCallback(() => {
    fetchData(props.meta.id)
      .then(result => {
        setProgress(result.progress as SubmissionProgress);
        setProgressMeta(parseProgress(result.progress as SubmissionProgress, result.meta));
      })
      .catch(() => undefined);
  }, [props.meta.id]);

  useEffect(() => {
    if (progressMeta.pending) return;

    const isOwnNonContestSubmission = !props.meta.contestId && props.meta.submitter.id === appState.currentUser?.id;

    // Accepted results wait for the server's first-AC decision before consuming the
    // one-shot marker. Other final results can discard it immediately.
    if (
      progressMeta.status === SubmissionStatus.Accepted &&
      isOwnNonContestSubmission &&
      progress?.isFirstAccepted == null
    )
      return;

    const shouldCelebrate = consumeSubmissionCelebration(props.meta.id);
    if (
      shouldCelebrate &&
      progressMeta.status === SubmissionStatus.Accepted &&
      isOwnNonContestSubmission &&
      progress?.isFirstAccepted
    ) {
      fireAcceptedSubmissionConfetti().catch(error => console.error("Failed to show submission confetti", error));
    }
  }, [
    progressMeta.pending,
    progressMeta.status,
    progress?.isFirstAccepted,
    props.meta.id,
    props.meta.contestId,
    props.meta.submitter.id
  ]);

  // Subscribe to submission progress with the key
  const subscriptionKey = props.progressSubscriptionKey;
  // Save the previous message, since we receive message delta each time
  const messageRef = useRef<SubmissionProgressMessage>();
  useSocket(
    "submission-progress",
    {
      subscriptionKey: subscriptionKey
    },
    socket => {
      socket.on("message", (submissionId: number, messageDelta: any) => {
        messageRef.current = patch(messageRef.current, messageDelta);
        const message = messageRef.current;
        if (message.progressMeta?.resultMeta?.remote) setRemoteMeta(message.progressMeta.resultMeta.remote);

        setProgress(message.progressDetail);
        setProgressMeta(parseProgress(message.progressDetail, message.progressMeta?.resultMeta));
      });
    },
    () => {
      // Server maintains the "previous" messages for each connection,
      // so clear the local "previous" messages after reconnection
      console.log("connected");
      messageRef.current = undefined;
    },
    !!subscriptionKey
  );

  // displayMeta contains fields parsed from the progress
  const displayMeta: ApiTypes.SubmissionMetaDto = {
    ...meta,
    timeUsed: progressMeta.timeUsed,
    memoryUsed: progressMeta.memoryUsed,
    status: progressMeta.status as any,
    score: progressMeta.score
  };

  const refDefaultCopyCodeBox = useRef<HTMLPreElement>(null);

  // Ctrl-A to select all code
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]")) return;
      if (refDefaultCopyCodeBox.current && (event.ctrlKey || event.metaKey) && event.key === "a") {
        var sel = window.getSelection();
        var rg = document.createRange();
        rg.selectNodeContents(refDefaultCopyCodeBox.current);
        sel.removeAllRanges();
        sel.addRange(rg);
        event.preventDefault();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  async function onDownload(filename: string) {
    await downloadProblemFile(meta.problem.id, "TestData", filename, _);
  }

  async function onDownloadExtraTest(caseId: number, input: boolean, filename: string) {
    const { response, requestError } = await hackApi.downloadExtraTestFile(meta.problem.id, caseId, input);
    if (response) saveHackFile(filename, response);
    else toast.error(requestError ? requestError(_) : hack(".error"));
  }

  const isWideScreen = useScreenWidthWithin(1024, Infinity);
  const isMobile = useScreenWidthWithin(0, 768);
  const isNarrowMobile = useScreenWidthWithin(0, 425);

  const samples = progress?.samples || [];
  const samplesRunning = samples.some(sample => sample.running);
  const samplesFinishedCount = samples.filter(sample => !sample.running && !sample.waiting).length;
  const samplesDisplayInfo = {
    status: samplesFinishedCount < samples.length ? (samplesRunning ? "Running" : "Waiting") : null,
    statusText: null
  };
  if (samplesDisplayInfo.status == null) {
    // Samples finished
    for (const sample of samples) {
      if (!sample.testcaseHash) {
        samplesDisplayInfo.status = "Skipped";
        break;
      } else if (progress.testcaseResult[sample.testcaseHash].status !== "Accepted") {
        samplesDisplayInfo.status = progress.testcaseResult[sample.testcaseHash].status;
        break;
      }
    }

    if (samplesDisplayInfo.status == null) samplesDisplayInfo.status = "Accepted";
  } else {
    samplesDisplayInfo.statusText = samplesDisplayInfo.status + " " + samplesFinishedCount + "/" + samples.length;
  }

  const subtasks = progress?.subtasks || [];
  const subtaskDisplayInfo: {
    status: string;
    statusText?: string;
    expandable: boolean;
  }[] = new Array(subtasks.length);
  subtasks.forEach((subtask, i) => {
    let finishedCount = 0,
      runningCount = 0,
      firstNonAcceptedStatus = "";
    for (const testcase of subtask.testcases) {
      if (!testcase.waiting && !testcase.running) {
        finishedCount++;
        if (testcase.testcaseHash) {
          const testcaseResult = progress.testcaseResult[testcase.testcaseHash];
          if (!firstNonAcceptedStatus && testcaseResult.status !== "Accepted")
            firstNonAcceptedStatus = testcaseResult.status;
        } else {
          // Skipped
          if (!firstNonAcceptedStatus) firstNonAcceptedStatus = "Skipped";
        }
      } else if (testcase.running) runningCount++;
    }

    if (finishedCount === subtask.testcases.length) {
      subtaskDisplayInfo[i] = {
        status: firstNonAcceptedStatus || "Accepted",
        expandable: firstNonAcceptedStatus !== "Skipped"
      };
    } else {
      if (finishedCount === 0 && runningCount === 0)
        subtaskDisplayInfo[i] = {
          status: "Waiting",
          expandable: false
        };
      else
        subtaskDisplayInfo[i] = {
          status: "Running",
          expandable: true
        };
      subtaskDisplayInfo[i].statusText =
        subtaskDisplayInfo[i].status + " " + finishedCount + "/" + subtask.testcases.length;
    }
  });

  function round(x?: number) {
    x = x || 0;
    const s = x.toFixed(1);
    return s.endsWith(".0") ? s.slice(0, -2) : s;
  }

  const hideTimeMemory = props.ProblemTypeSubmissionView?.config?.hideTimeMemory;

  const getTestcasePanel = (
    i: number,
    title: string,
    status: string,
    testcaseResult: TestcaseResultCommon | undefined,
    getAdditionalSections: GetAdditionalSectionsCallback,
    downloadExtraCaseId?: number
  ) => {
    const expandable = !!testcaseResult || downloadExtraCaseId != null;
    const renderFile = (input: boolean) => {
      const message = input ? testcaseResult?.input : testcaseResult?.output;
      const kind = input ? "input" : "output";
      const filename =
        downloadExtraCaseId != null
          ? `extra-${downloadExtraCaseId}.${input ? "in" : "out"}`
          : testcaseResult?.testcaseInfo?.[input ? "inputFile" : "outputFile"];
      if (!message && downloadExtraCaseId == null) return null;
      const title = (
        <>
          <strong>{_(`.testcase.${kind}`)}</strong>
          {filename && (
            <button
              type="button"
              className={"monospace " + style.fileNameWrapper}
              onClick={() =>
                downloadExtraCaseId == null
                  ? onDownload(filename)
                  : onDownloadExtraTest(downloadExtraCaseId, input, filename)
              }
            >
              <EmojiRenderer>
                <span className={style.fileName}>{filename}</span>
              </EmojiRenderer>
              <Icon name="download" />
            </button>
          )}
        </>
      );
      return message ? (
        <OmittableAnsiCodeBox title={title} ansiMessage={message} />
      ) : (
        <p className={style.testcaseFile}>{title}</p>
      );
    };

    return {
      key: i,
      // If a testcase is unexpandable, make it unable to be "active"
      [!expandable ? "active" : ""]: false,
      title: (() => {
        const columnTitle = (width: SemanticWIDTHS) => (
          <Grid.Column className={style.testcaseColumnTitle} width={width}>
            <Icon name="dropdown" />
            {title}
          </Grid.Column>
        );

        const columnStatus = (width: SemanticWIDTHS) => (
          <Grid.Column className={style.testcaseColumnStatus} width={width}>
            <StatusText status={status} />
          </Grid.Column>
        );

        const columnScore = (width: SemanticWIDTHS) =>
          testcaseResult && (
            <Grid.Column className={style.testcaseColumnScore} width={width}>
              <Icon className={style.accordionTitleIcon} name="clipboard check" />
              {round(testcaseResult.score)} pts
            </Grid.Column>
          );

        const columnTime = (width: SemanticWIDTHS) =>
          !hideTimeMemory &&
          testcaseResult && (
            <Grid.Column className={style.testcaseColumnTime} width={width}>
              <span
                title={
                  testcaseResult.time == null
                    ? null
                    : Math.round(testcaseResult.time || 0) + " ms / " + testcaseResult.testcaseInfo.timeLimit + " ms"
                }
              >
                <Icon className={style.accordionTitleIcon} name="clock" />
                {Math.round(testcaseResult.time || 0) + " ms"}
              </span>
            </Grid.Column>
          );

        const columnMemory = (width: SemanticWIDTHS) =>
          !hideTimeMemory &&
          testcaseResult && (
            <Grid.Column className={style.testcaseColumnMemory} width={width}>
              <span
                title={
                  testcaseResult.memory == null
                    ? null
                    : (testcaseResult.memory || 0) + " K / " + testcaseResult.testcaseInfo.memoryLimit * 1024 + " K"
                }
              >
                <Icon className={style.accordionTitleIcon} name="microchip" />
                {formatFileSize((testcaseResult.memory || 0) * 1024, 1)}
              </span>
            </Grid.Column>
          );

        return isMobile ? (
          <Accordion.Title className={style.accordionTitle + " " + style.accordionTitleTwoRows}>
            <Grid>
              <Grid.Row className={style.accordionTitleFirstRow}>
                {columnTitle(6)}
                {columnStatus(10)}
              </Grid.Row>
              <Grid.Row className={style.accordionTitleSecondRow}>
                {columnScore(6)}
                {columnTime(5)}
                {columnMemory(5)}
              </Grid.Row>
            </Grid>
          </Accordion.Title>
        ) : (
          <Accordion.Title className={style.accordionTitle}>
            <Grid>
              {columnTitle(3)}
              {columnStatus(4)}
              {columnScore(3)}
              {columnTime(3)}
              {columnMemory(3)}
            </Grid>
          </Accordion.Title>
        );
      })(),
      content: !expandable ? null : (
        <LazyAccordionContent
          className={style.accordionContent}
          renderContent={() => (
            <>
              {renderFile(true)}
              {renderFile(false)}
              {testcaseResult && (
                <>
                  <OmittableAnsiCodeBox title={_(".testcase.user_output")} ansiMessage={testcaseResult.userOutput} />
                  <OmittableAnsiCodeBox title={_(".testcase.user_error")} ansiMessage={testcaseResult.userError} />
                  {getAdditionalSections(testcaseResult)}
                  <OmittableAnsiCodeBox
                    title={_(".testcase.system_message")}
                    ansiMessage={testcaseResult.systemMessage}
                  />
                </>
              )}
            </>
          )}
        />
      )
    };
  };

  const getTestcasesView = (
    testcases: TestcaseProgressReference[],
    isSample: boolean,
    getAdditionalSections: GetAdditionalSectionsCallback,
    className: string,
    leadingPanels: ReturnType<typeof getSamplePanel>[] = []
  ) => (
    <Accordion
      className={className}
      panels={[
        ...leadingPanels,
        ...testcases.map((testcase, index) => {
          const result = progress.testcaseResult?.[testcase.testcaseHash];
          const title = `${isSample ? _(".sample_testcase") : _(".testcase.title")} #${index + 1}`;
          const status = testcase.waiting ? "Waiting" : testcase.running ? "Running" : result?.status || "Skipped";
          return getTestcasePanel(index, title, status, result, getAdditionalSections);
        })
      ]}
    />
  );

  const getSamplePanel = (getAdditionalSections: GetAdditionalSectionsCallback) => ({
    key: "samples",
    title: (() => {
      const columnTitle = (width: SemanticWIDTHS) => (
        <Grid.Column width={width}>
          <Icon name="dropdown" />
          {_(".sample")}
        </Grid.Column>
      );

      const columnStatus = (width: SemanticWIDTHS) => (
        <Grid.Column width={width}>
          <StatusText status={samplesDisplayInfo.status} statusText={samplesDisplayInfo.statusText} />
        </Grid.Column>
      );

      if (isWideScreen) {
        return (
          <Accordion.Title className={style.accordionTitle}>
            <Grid>
              {columnTitle(3)}
              {columnStatus(4)}
            </Grid>
          </Accordion.Title>
        );
      } else if (!isMobile) {
        return (
          <Accordion.Title className={style.accordionTitle}>
            <Grid>
              {columnTitle(4)}
              {columnStatus(5)}
            </Grid>
          </Accordion.Title>
        );
      } else if (!isNarrowMobile) {
        return (
          <Accordion.Title className={style.accordionTitle}>
            <Grid>
              {columnTitle(4)}
              {columnStatus(7)}
            </Grid>
          </Accordion.Title>
        );
      } else {
        return (
          <Accordion.Title className={style.accordionTitle}>
            <Grid>
              {columnTitle(6)}
              {columnStatus(10)}
            </Grid>
          </Accordion.Title>
        );
      }
    })(),
    content: (
      <LazyAccordionContent
        className={style.accordionContent + " " + style.subtaskContent}
        renderContent={() =>
          getTestcasesView(samples, true, getAdditionalSections, "styled fluid " + style.subAccordion)
        }
      />
    )
  });

  const getSubtasksAccordionPanels = (getAdditionalSections: GetAdditionalSectionsCallback) =>
    subtasks.map((subtask, i) => {
      return {
        key: i,
        // If a subtask is unexpandable, make it unable to be "active"
        [!subtaskDisplayInfo[i].expandable ? "active" : ""]: false,
        title: (() => {
          const columnTitle = (width: SemanticWIDTHS) => (
            <Grid.Column width={width}>
              <Icon name="dropdown" />
              {_(".subtask.title")} #{i + 1}
            </Grid.Column>
          );

          const columnStatus = (width: SemanticWIDTHS) => (
            <Grid.Column width={width}>
              <StatusText status={subtaskDisplayInfo[i].status} statusText={subtaskDisplayInfo[i].statusText} />
            </Grid.Column>
          );

          const columnScore = (width: SemanticWIDTHS) => (
            <Grid.Column width={width}>
              <Icon className={style.accordionTitleIcon} name="clipboard check" />
              {round(subtask.score)}/{round(subtask.fullScore)} pts
            </Grid.Column>
          );

          if (isWideScreen) {
            return (
              <Accordion.Title className={style.accordionTitle}>
                <Grid>
                  {columnTitle(3)}
                  {columnStatus(4)}
                  {columnScore(3)}
                </Grid>
              </Accordion.Title>
            );
          } else if (!isMobile) {
            return (
              <Accordion.Title className={style.accordionTitle}>
                <Grid>
                  {columnTitle(4)}
                  {columnStatus(5)}
                  {columnScore(4)}
                </Grid>
              </Accordion.Title>
            );
          } else if (!isNarrowMobile) {
            return (
              <Accordion.Title className={style.accordionTitle}>
                <Grid>
                  {columnTitle(4)}
                  {columnStatus(7)}
                  {columnScore(5)}
                </Grid>
              </Accordion.Title>
            );
          } else {
            return (
              <Accordion.Title className={style.accordionTitle + " " + style.accordionTitleTwoRows}>
                <Grid>
                  <Grid.Row className={style.accordionTitleFirstRow}>
                    {columnTitle(6)}
                    {columnStatus(10)}
                  </Grid.Row>
                  <Grid.Row className={style.accordionTitleSecondRow}>{columnScore(5)}</Grid.Row>
                </Grid>
              </Accordion.Title>
            );
          }
        })(),
        content: (
          <LazyAccordionContent
            className={style.accordionContent + " " + style.subtaskContent}
            renderContent={() =>
              getTestcasesView(subtask.testcases, false, getAdditionalSections, "styled fluid " + style.subAccordion)
            }
          />
        )
      };
    });

  const getOrdinaryTestcasesView = (getAdditionalSections: GetAdditionalSectionsCallback) => {
    if (subtasks.length === 0) return null;
    const leadingPanels = samples.length > 0 ? [getSamplePanel(getAdditionalSections)] : [];
    return subtasks.length === 1 ? (
      getTestcasesView(
        subtasks[0].testcases,
        false,
        getAdditionalSections,
        "styled fluid " + style.accordion,
        leadingPanels
      )
    ) : (
      <Accordion
        className={"styled fluid " + style.accordion}
        panels={[...leadingPanels, ...getSubtasksAccordionPanels(getAdditionalSections)]}
      />
    );
  };

  const getSubtasksView = (getAdditionalSections: GetAdditionalSectionsCallback) => {
    const ordinary = getOrdinaryTestcasesView(getAdditionalSections);
    const extra = progress?.extraTests;
    const hasTestcases = !!extra?.testcases?.length;
    if (!hasTestcases && !extra?.verdict) return ordinary;

    const statuses = hasTestcases ? extra.testcases : [extra.verdict];
    const panels = statuses.map((status, index) => {
      const testcase = extra.testcaseDetails?.[index];
      const result = testcase && progress.testcaseResult?.[testcase.testcaseHash];
      const title = hasTestcases ? `${_(".testcase.title")} #${index + 1}` : _(".testcase.title");
      const caseId = testcase?.caseId ?? (status === extra.verdict ? extra.failedCaseId : undefined);
      return getTestcasePanel(
        index,
        title,
        status,
        result,
        getAdditionalSections,
        props.permissionRejudge ? caseId : undefined
      );
    });
    return (
      <>
        {ordinary}
        <section className={style.extraTestsResult}>
          <h4>{hack(".extra_tests")}</h4>
          <Accordion className={"styled fluid " + style.accordion} panels={panels} />
          {progress.score != null && (
            <p>{hack(".extra_tests_scores", { ordinary: extra.ordinaryScore, final: progress.score })}</p>
          )}
        </section>
      </>
    );
  };

  const answerInfo = useMemo(
    () =>
      props.ProblemTypeSubmissionView.getAnswerInfo && props.ProblemTypeSubmissionView.getAnswerInfo(props.content, _),
    [props.content]
  );
  const onDownloadAnswer =
    props.ProblemTypeSubmissionView?.getDownloadAnswerFilename &&
    (async () => {
      const { requestError, response } = await api.submission.downloadSubmissionFile({
        submissionId: props.meta.id,
        filename: props.ProblemTypeSubmissionView.getDownloadAnswerFilename(props.meta)
      });

      if (requestError) toast.error(requestError(_));
      else if (response.error) toast.error(_(`.errors.${response.error}`));
      else downloadFile(response.url);
    });

  const [operationPending, setOperationPending] = useState(false);

  async function onCancel() {
    if (operationPending) return;
    setOperationPending(true);

    const { requestError, response } = await api.submission.cancelSubmission({
      submissionId: meta.id
    });
    if (requestError) toast.error(requestError(_));
    else if (response.error) toast.error(_(`.error.${response.error}`));
    else {
      toast.success(_(".success_cancel"));
    }

    setCancelPopupOpen(false);
    setOperationPending(false);
  }

  async function onRejudge() {
    if (operationPending) return;
    setOperationPending(true);

    const { requestError, response } = await api.submission.rejudgeSubmission({
      submissionId: meta.id
    });
    if (requestError) toast.error(requestError(_));
    else if (response.error) toast.error(_(`.error.${response.error}`));
    else {
      toast.success(_(".success_rejudge"));
      navigation.refresh();
    }

    setRejudgePopupOpen(false);
    setOperationPending(false);
  }

  async function onTogglePublic() {
    if (operationPending) return;
    setOperationPending(true);

    const { requestError, response } = await api.submission.setSubmissionPublic({
      submissionId: meta.id,
      isPublic: !meta.isPublic
    });
    if (requestError) toast.error(requestError(_));
    else if (response.error) toast.error(_(`.error.${response.error}`));
    else {
      toast.success(_(meta.isPublic ? ".success_set_non_public" : ".success_set_public"));
      navigation.refresh();
    }

    setTogglePublicPopupOpen(false);
    setOperationPending(false);
  }

  async function onDelete() {
    if (operationPending) return;
    setOperationPending(true);

    const { requestError, response } = await api.submission.deleteSubmission({
      submissionId: meta.id
    });
    if (requestError) toast.error(requestError(_));
    else if (response.error) toast.error(_(`.error.${response.error}`));
    else {
      toast.success(_(".success_delete"));
      navigation.navigate("/s");
    }

    setDeletePopupOpen(false);
    setOperationPending(false);
  }

  const [operationsPopupOpen, setOperationsPopupOpen] = useState(false);
  const [cancelPopupOpen, setCancelPopupOpen] = useState(false);
  const [rejudgePopupOpen, setRejudgePopupOpen] = useState(false);
  const [togglePublicPopupOpen, setTogglePublicPopupOpen] = useState(false);
  const [deletePopupOpen, setDeletePopupOpen] = useState(false);

  const showRejudge = props.permissionRejudge;
  const showCancel = props.permissionCancel && progressMeta.pending;
  const showTogglePublic = props.permissionSetPublic;
  const showDelete = props.permissionDelete;

  const statusPopup = (statusNode: JSX.Element, statusNodeRef?: HTMLElement) =>
    !showRejudge && !showCancel && !showTogglePublic && !showDelete ? (
      statusNode
    ) : (
      <>
        <Popup
          className={style.operationsPopup}
          trigger={statusNode}
          open={operationsPopupOpen}
          onOpen={() =>
            !cancelPopupOpen &&
            !rejudgePopupOpen &&
            !togglePublicPopupOpen &&
            !deletePopupOpen &&
            setOperationsPopupOpen(true)
          }
          onClose={() => setOperationsPopupOpen(false)}
          disabled={operationPending}
          hoverable
          content={
            <Menu vertical className={style.operations}>
              {showCancel && (
                <Menu.Item
                  content={
                    <>
                      <Icon name="ban" />
                      {_(".cancel")}
                    </>
                  }
                  onClick={() => (setOperationsPopupOpen(false), setCancelPopupOpen(true))}
                />
              )}
              {showRejudge && (
                <Menu.Item
                  content={
                    <>
                      <Icon name="refresh" />
                      {_(".rejudge")}
                    </>
                  }
                  onClick={() => (setOperationsPopupOpen(false), setRejudgePopupOpen(true))}
                />
              )}
              {showTogglePublic && (
                <Menu.Item
                  content={
                    <>
                      <Icon name={meta.isPublic ? "eye slash" : "eye"} />
                      {_(meta.isPublic ? ".set_non_public" : ".set_public")}
                    </>
                  }
                  onClick={() => (setOperationsPopupOpen(false), setTogglePublicPopupOpen(true))}
                />
              )}
              {showDelete && (
                <Menu.Item
                  content={
                    <>
                      <Icon name="delete" />
                      {_(".delete")}
                    </>
                  }
                  onClick={() => (setOperationsPopupOpen(false), setDeletePopupOpen(true))}
                />
              )}
            </Menu>
          }
          position="bottom left"
          on="hover"
        />
        {showCancel && (
          <Popup
            open={cancelPopupOpen}
            onClose={() => setCancelPopupOpen(false)}
            context={statusNodeRef}
            content={<Button negative content={_(".confirm_cancel")} loading={operationPending} onClick={onCancel} />}
            position="bottom left"
          />
        )}
        {showRejudge && (
          <Popup
            open={rejudgePopupOpen}
            onClose={() => setRejudgePopupOpen(false)}
            context={statusNodeRef}
            content={<Button negative content={_(".confirm_rejudge")} loading={operationPending} onClick={onRejudge} />}
            position="bottom left"
          />
        )}
        {showTogglePublic && (
          <Popup
            open={togglePublicPopupOpen}
            onClose={() => setTogglePublicPopupOpen(false)}
            context={statusNodeRef}
            content={
              <Button
                positive={!meta.isPublic}
                content={_(meta.isPublic ? ".confirm_set_non_public" : ".confirm_set_public")}
                loading={operationPending}
                onClick={onTogglePublic}
              />
            }
            position="bottom left"
          />
        )}
        {showDelete && (
          <Popup
            open={deletePopupOpen}
            onClose={() => setDeletePopupOpen(false)}
            context={statusNodeRef}
            content={<Button negative content={_(".confirm_delete")} loading={operationPending} onClick={onDelete} />}
            position="bottom left"
          />
        )}
      </>
    );

  return (
    <>
      {!isMobile && (
        <Table textAlign="center" basic="very" unstackable fixed={isWideScreen} compact={isWideScreen ? false : "very"}>
          <Table.Header>
            <SubmissionHeader
              page="submission"
              config={{
                hideTimeMemory
              }}
            />
          </Table.Header>
          <Table.Body>
            <SubmissionItem
              submission={displayMeta}
              statusText={progressMeta.statusText}
              answerInfo={answerInfo}
              onDownloadAnswer={onDownloadAnswer}
              page="submission"
              statusPopup={statusPopup}
              config={{
                hideTimeMemory
              }}
            />
          </Table.Body>
        </Table>
      )}
      {!isWideScreen && (
        <SubmissionItemExtraRows
          submission={displayMeta}
          answerInfo={answerInfo}
          onDownloadAnswer={onDownloadAnswer}
          isMobile={isMobile}
          statusPopup={statusPopup}
          config={{
            hideTimeMemory
          }}
        />
      )}
      {meta.remote ? (
        <RemoteSubmissionDetails remote={meta.remote} content={remoteContent} codeRef={refDefaultCopyCodeBox} />
      ) : (
        <props.ProblemTypeSubmissionView
          progress={progress}
          progressMeta={progressMeta}
          content={props.content}
          getCompilationMessage={() =>
            progress?.compile?.message && (
              <OmittableAnsiCodeBox title={_(".compilation_message")} ansiMessage={progress.compile.message} />
            )
          }
          getSystemMessage={() =>
            progress?.systemMessage && (
              <OmittableAnsiCodeBox title={_(".system_message")} ansiMessage={progress.systemMessage} />
            )
          }
          getSubtasksView={getSubtasksView}
          refDefaultCopyCodeBox={refDefaultCopyCodeBox}
        />
      )}
      {!meta.remote &&
        props.meta.problem.type === "Traditional" &&
        appState.currentUser &&
        !appState.activeGroupContests?.length && (
          <React.Fragment key={appState.currentUser.id}>
            <HackSubmissionPanel
              id={props.meta.id}
              contestId={props.meta.contestId}
              eligible={progressMeta.status === SubmissionStatus.Accepted}
              onChange={reloadHackResult}
            />
            <HackHistory id={props.meta.id} onChange={reloadHackResult} />
          </React.Fragment>
        )}
    </>
  );
};

SubmissionPage = observer(SubmissionPage);

async function renderSubmission(submissionId: number, contestId?: number) {
  const queryResult = await fetchData(submissionId);
  if (contestId !== undefined && queryResult.meta.contestId !== contestId) {
    throw new RouteError(makeToBeLocalizedText("submission.error.PERMISSION_DENIED"));
  }

  const ProblemTypeSubmissionView: ProblemTypeSubmissionView = (
    await (() => {
      switch (queryResult.meta.problem.type) {
        case "Traditional":
          return import("./types/TraditionalProblemSubmissionView");
        case "Interaction":
          return import("./types/InteractionProblemSubmissionView");
        case "SubmitAnswer":
          return import("./types/SubmitAnswerProblemSubmissionView");
      }
    })()
  ).default;

  // Load highlight
  const highlightLanguageList =
    (ProblemTypeSubmissionView.getHighlightLanguageList &&
      ProblemTypeSubmissionView.getHighlightLanguageList(queryResult.content)) ||
    [];

  if (highlightLanguageList.some(lang => CodeFormatter.isLanguageSupported(lang))) {
    await CodeFormatter.ready;
  }

  return (
    <SubmissionPage key={uuid()} {...(queryResult as any)} ProblemTypeSubmissionView={ProblemTypeSubmissionView} />
  );
}

export default defineRoute(request => renderSubmission(parseInt(request.params.id) || 0));
export const contest = defineRoute(request =>
  renderSubmission(Number(request.params.sid) || 0, Number(request.params.id))
);
