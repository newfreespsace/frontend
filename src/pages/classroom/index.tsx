import React, { useEffect, useState, useRef } from "react";
import { Button, Form, Header, Icon, Loader, Message, Segment, Table, Input } from "semantic-ui-react";
import { defineRoute } from "@/AppRouter";
import { appState } from "@/appState";
import toast from "@/utils/toast";
import copyToClipboard from "@/utils/copyToClipboard";
import { Link, useLocalizer, useNavigationChecked } from "@/utils/hooks";
import { lessonLink } from "./links";
import { Detail, Lesson, listLessons, openLesson, saveLesson, removeLesson } from "./api";
import sample from "./binary.html?raw";
import styles from "./style.module.less";

const mathHead = import.meta.compileTime("./mathAssets.js") as string;

function Viewer({ html, title, children }: { children?: React.ReactNode; html: string; title: string }) {
  const _ = useLocalizer("common");
  const frame = useRef<HTMLIFrameElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  const policy =
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; base-uri 'none'; form-action 'none'";
  const source =
    '<!doctype html><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><meta name="referrer" content="no-referrer">' +
    mathHead +
    html;
  return (
    <div className={expanded ? styles.expanded : styles.viewer}>
      <div className={styles.toolbar}>
        {!expanded && children}
        <Button
          icon={expanded ? "compress" : "expand"}
          content={_(".classroom.full")}
          onClick={async () => {
            if (!expanded && frame.current.requestFullscreen) {
              try {
                await frame.current.requestFullscreen();
                return;
              } catch {}
            }
            setExpanded(!expanded);
          }}
        />
      </div>
      <iframe title={title} ref={frame} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={source} />
    </div>
  );
}

function Classroom({ id, editing }: { id: string; editing: boolean }) {
  const common = useLocalizer("common");
  const t = (key: string) => common(".classroom." + key);
  const navigation = useNavigationChecked();
  const manage = appState.currentUserHasPrivilege("ManageProblem");
  const [items, setItems] = useState<Lesson[]>([]);
  const [lesson, setLesson] = useState<Detail>();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [edit, setEdit] = useState(manage && editing && !!id && id !== "demo");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");

  const [published, publish] = useState(true);
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const inputGeneration = useRef(0);
  useEffect(() => {
    let active = true;
    appState.enterNewPage(t("name"));
    async function load() {
      setBusy(true);
      setFailed(false);
      if (!id) {
        if (!manage) {
          setBusy(false);
          return;
        }
        const { response } = await listLessons({});
        if (!active) return;
        if (response) setItems(response);
        else setFailed(true);
      } else if (id === "demo") {
        setLesson({ id: 0, title: t("sample"), published: true, updatedAt: null, sizeBytes: null, html: sample });
      } else {
        const { response } = await openLesson({ id: Number(id) });
        if (!active) return;
        if (!response) setFailed(true);
        else {
          setLesson(response);
          appState.enterNewPage(response.title);
          setTitle(response.title);
          publish(response.published);
        }
      }
      setBusy(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [attempt, id]);
  async function upload(file?: File) {
    const generation = ++inputGeneration.current;
    setHtml("");
    setError("");
    setReading(false);
    if (!file) return;
    if (!/\.html?$/i.test(file.name) || file.size > 2097152) return setError(t("invalid"));
    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (generation !== inputGeneration.current) return;
      if (!text.trim()) throw Error();
      setHtml(text);
    } catch {
      if (generation === inputGeneration.current) setError(t("invalid"));
    } finally {
      if (generation === inputGeneration.current) setReading(false);
    }
  }
  async function save() {
    if (reading || saving || !title.trim() || (!lesson && !html) || error === t("invalid")) return;
    setSaving(true);
    setError("");
    const { response } = await saveLesson({
      id: lesson?.id,
      title: title.trim(),
      published,

      html: html || undefined
    });
    setSaving(false);
    if (!response) return setError(t("error"));
    setEdit(false);
    setHtml("");
    if (lesson && !editing) retry(attempt + 1);
    else navigation.navigate("/courseware/" + response.id);
  }
  async function copy(item: Lesson, markdown: boolean) {
    const ok = await copyToClipboard(lessonLink(window.location.origin, item, markdown)).catch(() => false);
    if (ok) toast.success(t("copied"));
    else toast.error(t("failed"));
  }
  async function remove(item: Lesson) {
    if (!window.confirm(item.title + "\n" + t("confirm"))) return;
    const { response } = await removeLesson({ id: item.id });
    if (response) setItems(prev => prev.filter(row => row.id !== item.id));
    else toast.error(t("error"));
  }
  const copies = (item: Lesson) => (
    <>
      <Button size="small" onClick={() => copy(item, false)}>
        {t("copy")}
      </Button>
      <Button size="small" onClick={() => copy(item, true)}>
        {t("markdown")}
      </Button>
    </>
  );
  const back = manage ? (
    <Button as={Link} href="/courseware" icon="arrow left" content={t("name")} />
  ) : (
    <Button
      icon="arrow left"
      content={t("back")}
      onClick={() => (window.history.length > 1 ? window.history.back() : navigation.navigate("/"))}
    />
  );
  if (!id && !manage)
    return (
      <Message warning>
        {t("denied")} {back}
      </Message>
    );
  if (busy) return <Loader active inline="centered" />;
  if (failed)
    return (
      <Message negative>
        {t(id ? "unavailable" : "error")} {back}
        <Button onClick={() => retry(attempt + 1)}>{t("reload")}</Button>
      </Message>
    );
  if (edit && manage)
    return (
      <>
        <Header as="h2">{t(lesson ? "edit" : "upload")}</Header>
        <Segment>
          <Form onSubmit={save}>
            <Form.Input
              label={t("title")}
              required
              maxLength={100}
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <Form.Field>
              <label>{t("file")}</label>
              <input type="file" accept=".html,.htm" disabled={saving} onChange={e => upload(e.target.files[0])} />
            </Form.Field>
            <p>{t("hint")}</p>
            {lesson ? (
              <>
                <p>{t("replace")}</p>
                <Form.Checkbox label={t("public")} checked={published} onChange={() => publish(!published)} />
              </>
            ) : (
              <p>{t("public")}</p>
            )}
            {error && (
              <Message visible negative>
                {error}
              </Message>
            )}
            <Button
              primary
              loading={saving}
              disabled={reading || saving || !title.trim() || (!lesson && !html) || error === t("invalid")}
            >
              {t("save")}
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={() => {
                inputGeneration.current++;
                setReading(false);
                setError("");
                setHtml("");
                setEdit(false);
                setTitle(lesson?.title || "");
                publish(lesson?.published ?? true);
                if (editing) navigation.navigate("/courseware");
              }}
            >
              {t("cancel")}
            </Button>
          </Form>
        </Segment>
        {(html || lesson) && (
          <>
            <Header>{t("preview")}</Header>
            <Viewer title={title || t("preview")} html={html || lesson.html} />
          </>
        )}
      </>
    );
  if (lesson)
    return (
      <>
        <Viewer html={lesson.html} title={lesson.title}>
          {back}
          <Header as="h2">
            {lesson.title}
            {!lesson.published && " · " + t("draft")}
          </Header>
          {manage && !!lesson.id && copies(lesson)}
          {manage && !!lesson.id && <Button icon="edit" content={t("edit")} onClick={() => setEdit(true)} />}
          <Button as="a" href="/draw" target="_blank" rel="noopener" icon="pencil" content={common(".navbar.draw")} />
        </Viewer>
      </>
    );
  const filtered = items.filter(item => item.title.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <div className={styles.toolbar}>
        <Header as="h1">
          <Icon name="graduation cap" />
          {t("name")}
        </Header>
        <Input icon="search" placeholder={t("search")} value={query} onChange={e => setQuery(e.target.value)} />
        <Button primary icon="plus" content={t("upload")} onClick={() => setEdit(true)} />
      </div>
      <p>{t("instructions")}</p>
      {!filtered.length ? (
        <Message>{t(items.length ? "none" : "empty")}</Message>
      ) : (
        <Table>
          <Table.Header>
            <Table.Row>
              {["title", "size", "updated", "actions"].map(key => (
                <Table.HeaderCell key={key}>{t(key)}</Table.HeaderCell>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {filtered.map(item => (
              <Table.Row key={item.id}>
                <Table.Cell className={styles.name}>
                  <Link href={"/courseware/" + item.id}>{item.title}</Link>
                  {!item.published && " · " + t("draft")}
                </Table.Cell>
                <Table.Cell>{item.sizeBytes == null ? "—" : (item.sizeBytes / 1024).toFixed(1) + " KiB"}</Table.Cell>
                <Table.Cell>
                  {item.updatedAt ? new Date(item.updatedAt).toLocaleString(appState.locale.replace("_", "-")) : "—"}
                </Table.Cell>
                <Table.Cell>
                  <div className={styles.actions}>
                    <Button as={Link} size="small" href={"/courseware/" + item.id}>
                      {t("preview")}
                    </Button>
                    {copies(item)}
                    <Button as={Link} size="small" href={"/courseware/" + item.id + "?edit=1"}>
                      {t("edit")}
                    </Button>
                    <Button basic color="red" size="small" onClick={() => remove(item)}>
                      {t("remove")}
                    </Button>
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </>
  );
}
export default defineRoute(async request => (
  <Classroom
    key={request.params.id + ":" + request.query.edit}
    id={request.params.id || ""}
    editing={request.query.edit === "1"}
  />
));
