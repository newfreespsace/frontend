import React, { useEffect, useId, useState } from "react";
import { Button, Form, Header, List, Message, Segment } from "semantic-ui-react";

import { CodeLanguage, compileAndRunOptions } from "@/interfaces/CodeLanguage";
import { useLocalizer } from "@/utils/hooks";

import { BYTES_PER_HACK_MB, ExtraTestList, HackProfile, Program, hackApi, saveHackFile } from "./api";
import style from "./HackSettings.module.less";

const createProgram = (language: CodeLanguage, code = ""): Program => ({
  language,
  code,
  compileAndRunOptions: Object.fromEntries(
    (compileAndRunOptions[language] ?? []).map(option => [option.name, option.defaultValue])
  )
});

export default function HackSettings({ problemId }: { problemId: number }) {
  const _ = useLocalizer("hack");
  const codeLanguage = useLocalizer("code_language");
  const formId = useId();
  const [profile, setProfile] = useState<HackProfile>();
  const [inputLimitMb, setInputLimitMb] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const [savedVersion, setSavedVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setInputLimitMb(undefined);
    hackApi.profile({ id: problemId }).then(({ response }) => {
      if (active && response)
        setProfile({
          ...response,
          validator: response.validator ?? createProgram(CodeLanguage.Cpp),
          reference: response.reference ?? { ...createProgram(CodeLanguage.Cpp), useStandardIo: true }
        });
    });
    return () => {
      active = false;
    };
  }, [problemId]);

  if (!profile) return null;

  const save = async () => {
    setBusy(true);
    try {
      const { response, errorCode } = await hackApi.saveProfile({
        ...profile,
        validator: profile.validator.code ? profile.validator : undefined,
        reference: profile.reference.code ? profile.reference : undefined
      });
      setMessage({
        error: !response?.success,
        text: response?.success ? _(".saved") : errorCode ? _(`.errors.${errorCode}`) : _(".error")
      });
      if (response?.success) setSavedVersion(version => version + 1);
    } finally {
      setBusy(false);
    }
  };

  const program = (key: "validator" | "reference") => {
    const value = profile[key];
    const label = _(`.${key}`);
    const headingId = `${formId}-${key}`;
    return (
      <section className={style.program} aria-labelledby={headingId}>
        <Header as="h4" id={headingId} content={label} />
        <Form.Select
          className={style.language}
          selection
          aria-label={`${label} · ${codeLanguage(".code_language")}`}
          value={value.language}
          options={Object.values(CodeLanguage).map(language => ({
            key: language,
            value: language,
            text: codeLanguage(`.${language}.name`)
          }))}
          onChange={(_, { value: language }) =>
            setProfile({ ...profile, [key]: { ...value, ...createProgram(language as CodeLanguage, value.code) } })
          }
        />
        <Form.TextArea
          className={style.source}
          rows={9}
          value={value.code}
          aria-label={label}
          aria-describedby={key === "validator" ? `${formId}-validator-help` : undefined}
          onChange={(_, { value: code }) => setProfile({ ...profile, [key]: { ...value, code: String(code) } })}
        />
        {key === "validator" ? (
          <p className={style.description} id={`${formId}-validator-help`}>
            {_(".validator_exit")}
          </p>
        ) : (
          <Form.Checkbox
            id={`${formId}-reference-standard-io`}
            label={_(".reference_standard_io")}
            checked={!!profile.reference.useStandardIo}
            onChange={(_, { checked }) =>
              setProfile({ ...profile, reference: { ...profile.reference, useStandardIo: !!checked } })
            }
          />
        )}
      </section>
    );
  };

  return (
    <Segment>
      <Header as="h3" content={_(".settings")} />
      {message && <Message negative={message.error} positive={!message.error} content={message.text} />}
      <Form onSubmit={save}>
        <div className={style.controls}>
          <Form.Checkbox
            id={`${formId}-enabled`}
            toggle
            label={_(".enabled")}
            checked={profile.enabled}
            onChange={(_, { checked }) => setProfile({ ...profile, enabled: !!checked })}
          />
          <Form.Input
            id={`${formId}-input-limit`}
            className={style.inputLimit}
            type="number"
            min={1 / BYTES_PER_HACK_MB}
            max={64}
            step="any"
            label={_(".input_limit")}
            value={inputLimitMb ?? profile.inputLimit / BYTES_PER_HACK_MB}
            onChange={(_, { value }) => {
              setInputLimitMb(String(value));
              setProfile({ ...profile, inputLimit: Math.round(Number(value) * BYTES_PER_HACK_MB) });
            }}
          />
        </div>
        <Form.Checkbox
          id={`${formId}-extra-tests`}
          label={_(".extra_tests_enabled")}
          checked={!!profile.extraTestsEnabled}
          disabled={!profile.enabled}
          onChange={(_, { checked }) => setProfile({ ...profile, extraTestsEnabled: !!checked })}
        />
        <p className={style.description}>{_(".extra_tests_help")}</p>
        <div className={style.programs}>
          {program("validator")}
          {program("reference")}
        </div>
        <Button loading={busy} disabled={busy || !profile.inputLimit} primary>
          {_(".save")}
        </Button>
      </Form>
      {typeof profile.extraTestsEnabled === "boolean" && (
        <ExtraTestManager key={`${problemId}-${savedVersion}`} problemId={problemId} />
      )}
    </Segment>
  );
}

export function ExtraTestManager({ problemId, showEmpty = false }: { problemId: number; showEmpty?: boolean }) {
  const _ = useLocalizer("hack");
  const [page, setPage] = useState<ExtraTestList>();
  const [before, setBefore] = useState<number>();
  const [previous, setPrevious] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const { response } = await hackApi.extraTests({ problemId, before });
      if (active && response) setPage(response);
    };
    void refresh();
    const interval = window.setInterval(refresh, 10000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [problemId, before, revision]);

  const remove = async (id: number) => {
    const reason = window.prompt(_(".revoke_reason"))?.trim();
    if (!reason) return;
    setBusy(true);
    setError(false);
    try {
      const { response } = await hackApi.removeExtraTest({ problemId, id, reason });
      if (response?.success) setRevision(value => value + 1);
      else setError(true);
    } finally {
      setBusy(false);
    }
  };

  const download = async (id: number, input: boolean) => {
    setError(false);
    setBusy(true);
    try {
      const { response } = await hackApi.downloadExtraTestFile(problemId, id, input);
      if (!response) setError(true);
      else saveHackFile(`extra-${id}.${input ? "in" : "out"}`, response);
    } finally {
      setBusy(false);
    }
  };

  if (!page || (!showEmpty && !page.tests.length && !page.rejudging && !page.failures && !previous.length)) return null;
  return (
    <section>
      <Header as="h4" content={_(".extra_tests")} />
      {error && <Message negative content={_(".error")} />}
      {page.rejudging && <p role="status">{_(".extra_tests_rejudging")}</p>}
      {!!page.failures && <Message warning content={_(".extra_tests_errors", { count: page.failures })} />}
      {!page.tests.length && <Message content={_(".extra_tests_empty")} />}
      <List divided verticalAlign="middle">
        {page.tests.map(test => (
          <List.Item key={test.id}>
            <List.Content floated="right">
              <Button size="small" disabled={busy} onClick={() => void download(test.id, true)}>
                {_(".download_input")}
              </Button>
              <Button size="small" disabled={busy} onClick={() => void download(test.id, false)}>
                {_(".download_output")}
              </Button>
              <Button size="small" disabled={busy} onClick={() => remove(test.id)}>
                {_(".extra_test_remove")}
              </Button>
            </List.Content>
            <List.Content>{_(".extra_test_item", { id: test.id, hack: test.sourceHackId })}</List.Content>
            {test.sourceSubmissionId && (
              <List.Description>{_(".extra_test_submission", { id: test.sourceSubmissionId })}</List.Description>
            )}
            {!test.active && <List.Description>{_(".extra_test_inactive")}</List.Description>}
          </List.Item>
        ))}
      </List>
      {!!previous.length && (
        <Button
          size="small"
          onClick={() => {
            setBefore(previous[previous.length - 1]);
            setPrevious(previous.slice(0, -1));
          }}
        >
          {_(".extra_tests_previous")}
        </Button>
      )}
      {page.tests.length === 25 && (
        <Button
          size="small"
          onClick={() => {
            setPrevious([...previous, before]);
            setBefore(page.tests[24].id);
          }}
        >
          {_(".extra_tests_next")}
        </Button>
      )}
    </section>
  );
}
