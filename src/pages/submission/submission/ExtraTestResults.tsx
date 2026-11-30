import React from "react";

import StatusText from "@/components/StatusText";
import type { SubmissionStatus } from "@/interfaces/SubmissionStatus";
import { useLocalizer } from "@/utils/hooks";

import style from "./SubmissionPage.module.less";

export interface ExtraTestsProgress {
  ordinaryScore: number;
  verdict?: SubmissionStatus;
  testcases?: (SubmissionStatus | "Waiting" | "Running" | "Skipped")[];
}

interface ExtraTestResultsProps {
  extraTests?: ExtraTestsProgress;
  score?: number;
}

const ExtraTestResults: React.FC<ExtraTestResultsProps> = ({ extraTests, score }) => {
  const hack = useLocalizer("hack");
  if (!extraTests?.testcases?.length && !extraTests?.verdict) return null;

  return (
    <section className={style.extraTestsResult}>
      <h4>{hack(".extra_tests")}</h4>
      {extraTests.testcases?.length ? (
        <ul>
          {extraTests.testcases.map((status, index) => (
            <li key={index}>
              <span>{hack(".extra_test_case", { index: index + 1 })}</span>
              <StatusText status={status} />
            </li>
          ))}
        </ul>
      ) : (
        <p>
          <StatusText status={extraTests.verdict} />
        </p>
      )}
      {score != null && <p>{hack(".extra_tests_scores", { ordinary: extraTests.ordinaryScore, final: score })}</p>}
    </section>
  );
};

export default ExtraTestResults;
