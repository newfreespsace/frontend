const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const { test } = require("node:test");
const esbuild = require("esbuild");
const { JSDOM } = require("jsdom");
const BYTES_PER_HACK_MB = 1024 * 1024;

function loadModule(filename, mocks) {
  const source = esbuild.transformSync(fs.readFileSync(filename, "utf8"), {
    loader: "tsx",
    format: "cjs",
    supported: { "dynamic-import": false }
  }).code;
  const localModule = new Module(filename, module);
  localModule.paths = module.paths;
  const nativeRequire = localModule.require.bind(localModule);
  localModule.require = name => {
    if (name in mocks) return mocks[name];
    if (name.startsWith("@/") || name.endsWith(".less")) return {};
    return nativeRequire(name);
  };
  localModule._compile(source, filename);
  return localModule.exports;
}

function loadSubmissionPage(mocks) {
  const directory = path.resolve(__dirname, "../src/pages/submission/submission");
  return loadModule(path.join(directory, "SubmissionPage.tsx"), {
    ...mocks,
    "@/components/LazyAccordionContent": loadModule(path.resolve(__dirname, "../src/components/LazyAccordionContent.tsx"), mocks)
  });
}

async function fixture(t) {
  const dom = new JSDOM('<div id="root"></div>', {
    url: "https://nsoj.test/p/12",
    pretendToBeVisual: true
  });
  Object.assign(global, {
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element,
    Node: dom.window.Node,
    requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window),
    cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
    IS_REACT_ACT_ENVIRONMENT: true
  });
  const React = require("react");
  const { createRoot } = require("react-dom/client");
  const { observable } = require("mobx");
  const el = React.createElement;
  const root = createRoot(document.getElementById("root"));
  const target = { id: 31, language: "cpp", time: "2026-11-27T00:00:00Z" };
  const appState = observable({ currentUser: { id: 4 }, activeGroupContests: [], enterNewPage() {} });
  const mocks = {
    "mobx-react": require("mobx-react-lite"),
    "@/appState": { appState },
    "@/api": {
      default: {
        problem: { getProblem: async () => ({ response: { meta: { id: 12, type: "Traditional" } } }) },
        contest: {
          getContest: async () => ({
            response: { meta: { problemIds: [12], endTime: "2000-01-01T00:00:00Z" } }
          })
        }
      },
      __esModule: true
    },
    "@/utils/hooks": {
      Link: ({ href, children }) => el("a", { href }, children),
      useLocalizer: () => (key, values) => key === ".size" ? `${values.bytes}/${values.limit} MB` : key
    }
  };
  const api = {
    targets: async () => ({ response: { enabled: true, inputLimit: 100, targets: [target] } }),
    target: async () => ({ response: { target: { ...target, inputLimit: 100 } } }),
    history: async () => ({ response: [] }),
    mine: async () => ({ response: [] })
  };
  const panel = loadModule(path.resolve(__dirname, "../src/hack/HackPanel.tsx"), {
    ...mocks,
    "@/components/UserLink": loadModule(path.resolve(__dirname, "../src/components/UserLink.tsx"), mocks),
    "@/components/StatusText": { default: ({ status }) => el("span", null, status), __esModule: true },
    "./api": { hackApi: api, BYTES_PER_HACK_MB, saveHackFile() {} },
    "./HackPanel.module.less": {
      recordHeader: "hack-record-header",
      recordDetails: "hack-record-details",
      recordSummary: "hack-record-summary",
      recordActions: "hack-record-actions",
      recordDownloads: "hack-record-downloads"
    }
  });
  const render = view => React.act(async () => root.render(view));
  const click = element => React.act(async () => element.click());
  const button = text => [...document.querySelectorAll("button")].find(element => element.textContent === text);
  const setInput = value =>
    React.act(async () => {
      const textarea = document.querySelector("textarea");
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set.call(textarea, value);
      textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
  t.after(async () => {
    await React.act(async () => root.unmount());
    dom.window.close();
  });
  return { React, el, panel, api, target, appState, mocks, render, click, button, setInput };
}

test("the public user list shows successful Hacks after rating for each user", async t => {
  const { mocks, appState, render, el } = await fixture(t);
  appState.serverPreference = { pagination: { userList: 20 }, misc: {} };
  let canManageUsers = false;
  appState.currentUserHasPrivilege = () => canManageUsers;
  const first = { id: 1, username: "first", rating: 1500, successfulHackCount: 3 };
  const second = { id: 2, username: "second", rating: 1200, successfulHackCount: 0 };
  const third = { id: 3, username: "third", rating: 1100 };
  const requests = [];
  const route = loadModule(path.resolve(__dirname, "../src/pages/user/users/UsersPage.tsx"), {
    ...mocks,
    "react-navi": { useCurrentRoute: () => ({ url: { query: {} } }) },
    "@/api": {
      __esModule: true,
      default: {
        user: {
          getUserList: async request => {
            requests.push(request);
            return { response: { userMetas: [first, second, third], count: 23 } };
          }
        },
        auth: { listActiveUsers: async () => ({ response: { users: [{ user: first, lastAccessTime: 0 }] } }) }
      }
    },
    "@/AppRouter": { defineRoute: load => load, RouteError: Error },
    "@/utils/hooks": { ...mocks["@/utils/hooks"], useNavigationChecked: () => ({}) },
    "@/components/Pagination": { Pagination: () => null },
    "@/components/UserLink": { default: ({ user }) => user.username, __esModule: true },
    "@/components/UserSearch": { default: () => null, __esModule: true },
    "@/components/EmojiRenderer": { EmojiRenderer: ({ children }) => el("div", null, children) },
    "@/components/TimeAgo": { default: () => null, __esModule: true }
  }).default;

  await render(await route({ query: { page: "2", sortBy: "rating" } }));
  assert.deepEqual(requests, [{ sortBy: "rating", skipCount: 20, takeCount: 20 }]);
  assert.deepEqual(Array.from(document.querySelectorAll("thead th"), cell => cell.textContent.trim()).slice(-2), [
    ".rating",
    ".successful_hack_count"
  ]);
  assert.deepEqual(
    Array.from(document.querySelectorAll("tbody tr"), row =>
      Array.from(row.cells, cell => cell.textContent.trim()).slice(-2)
    ),
    [
      ["1500", "3"],
      ["1200", "0"],
      ["1100", "—"]
    ]
  );

  canManageUsers = true;
  await render(await route({ query: { view: "active" } }));
  assert.equal(document.querySelector("thead th:last-child").textContent.trim(), ".rating");
  assert.equal(document.querySelector("tbody td:last-child").textContent.trim(), "1500");
});

test("judge settings put the Hack profile after the ordinary editor and save both source fields", async t => {
  const { React, el, mocks, render, click, button } = await fixture(t);
  const filepath = name => path.resolve(__dirname, "../src", name);
  const languages = loadModule(filepath("interfaces/CodeLanguage.ts"), mocks);
  const writes = [];
  const reads = [];
  const removals = [];
  const profileMock = {
    profile: async request => {
      reads.push(request);
      return {
        response: {
          problemId: 12,
          enabled: true,
          extraTestsEnabled: false,
          inputLimit: 1048576,
          validator: { language: "cpp", code: "validator", compileAndRunOptions: { std: "c++14" } },
          reference:
            request.id === 12
              ? { language: "cpp", code: "reference", compileAndRunOptions: { compiler: "g++" } }
              : undefined
        }
      };
    },
    saveProfile: async request => {
      writes.push(request);
      return { response: { success: true } };
    },
    extraTests: async () => ({ response: { tests: [{ id: 19, sourceHackId: 42, active: true }], rejudging: false, failures: 0 } }),
    removeExtraTest: async request => {
      removals.push(request);
      return { response: { success: true } };
    }
  };
  const settings = loadModule(filepath("hack/HackSettings.tsx"), {
    ...mocks,
    "@/interfaces/CodeLanguage": languages,
    "./api": { hackApi: profileMock, BYTES_PER_HACK_MB, saveHackFile() {} }
  });
  const editor = label =>
    Object.assign(() => el("div", null, label), {
      parseJudgeInfo: value => value,
      normalizeJudgeInfo() {}
    });
  const problem = {
    meta: { id: 12, type: "Traditional", submissionMethod: "Local" },
    permissionOfCurrentUser: ["Modify"],
    submittable: true,
    judgeInfo: {},
    testData: []
  };
  const routes = loadModule(filepath("pages/problem/judge-settings/ProblemJudgeSettingsPage.tsx"), {
    ...mocks,
    "@/api": { __esModule: true, default: { problem: { getProblem: async () => ({ response: { ...problem } }) } } },
    "@/utils/hooks": {
      ...mocks["@/utils/hooks"],
      useNavigationChecked: () => ({}),
      useConfirmNavigation: () => [false, () => {}],
      useDialog: () => ({})
    },
    "@/remote-judge/SubmissionMethodSettings": { default: () => el("p", null, "submission-method"), __esModule: true },
    "@/hack/HackSettings": settings,
    "@/remote-judge/api": { isRemoteProblem: meta => meta.submissionMethod !== "Local" },
    "@/components/CodeBox": { HighlightedCodeBox: () => el("div", null, "yaml-preview") },
    "@/components/LazyCodeEditor": { default: () => null, __esModule: true },
    "@/AppRouter": { defineRoute: load => load, RouteError: Error },
    "@/interfaces/ProblemType": { ProblemType: { Traditional: "Traditional", Interaction: "Interaction" } },
    "../utils": { getProblemIdString: () => "P12", getProblemUrl: () => "/p/12" },
    "./types/TraditionalProblemEditor": { default: editor("ordinary-settings"), __esModule: true },
    "./types/InteractionProblemEditor": { default: editor("interaction-settings"), __esModule: true }
  }).default;
  await render(await routes.byId({ params: { id: "12" } }));
  assert.match(document.body.textContent, /submission-method.*yaml-preview.*ordinary-settings.*\.settings/);
  assert.deepEqual(reads, [{ id: 12 }]);
  const validator = document.querySelector('textarea[aria-label=".validator"]');
  const reference = document.querySelector('textarea[aria-label=".reference"]');
  assert.equal(validator.value, "validator");
  assert.equal(reference.value, "reference");
  assert.equal(document.getElementById(validator.getAttribute("aria-describedby")).textContent, ".validator_exit");
  const standardIo = [...document.querySelectorAll("label")].find(label => label.textContent === ".reference_standard_io");
  assert.equal(document.getElementById(standardIo.htmlFor).checked, false);
  await click(standardIo);
  const language = document.querySelector('[aria-label=".reference · .code_language"]');
  const python = [...language.querySelectorAll(".menu .item")].find(item => item.textContent === ".python.name");
  await click(python);
  await React.act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set.call(validator, "updated");
    validator.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  const extraToggle = [...document.querySelectorAll("label")].find(label => label.textContent === ".extra_tests_enabled");
  await click(extraToggle);
  await click(button(".save"));
  assert.equal(writes.length, 1);
  assert.equal(writes[0].inputLimit, 1048576);
  assert.equal(writes[0].extraTestsEnabled, true);
  assert.deepEqual(writes[0].validator, { language: "cpp", code: "updated", compileAndRunOptions: { std: "c++14" } });
  assert.equal(writes[0].reference.language, "python");
  assert.equal(writes[0].reference.code, "reference");
  assert.equal(writes[0].reference.useStandardIo, true);
  await click(standardIo);
  await click(button(".save"));
  assert.equal(writes[1].reference.useStandardIo, false);
  t.mock.method(window, "prompt", () => "Invalid fixture");
  await click(button(".extra_test_remove"));
  assert.deepEqual(removals, [{ problemId: 12, id: 19, reason: "Invalid fixture" }]);

  problem.permissionOfCurrentUser = ["View"];
  await render(await routes.byId({ params: { id: "12" } }));
  assert.doesNotMatch(document.body.textContent, /\.settings/);
  problem.permissionOfCurrentUser = ["Modify"];
  problem.meta.type = "Interaction";
  await render(await routes.byDisplayId({ params: { displayId: "12" } }));
  assert.match(document.body.textContent, /interaction-settings/);
  assert.doesNotMatch(document.body.textContent, /\.settings/);
  problem.meta.submissionMethod = "Codeforces";
  await render(await routes.byDisplayId({ params: { displayId: "12" } }));
  assert.equal(document.body.textContent, "submission-method");
  assert.deepEqual(reads, [{ id: 12 }]);

  await render(el(settings.default, { problemId: 13 }));
  const defaultStandardIo = [...document.querySelectorAll("label")].find(label => label.textContent === ".reference_standard_io");
  assert.equal(document.getElementById(defaultStandardIo.htmlFor).checked, true);
});

test("the Traditional problem header shows the Hack badge after the limits when enabled", async t => {
  const { el, render, mocks } = await fixture(t);
  const viewDirectory = path.resolve(__dirname, "../src/pages/problem/view");
  const view = loadModule(path.join(viewDirectory, "types/TraditionalProblemView.tsx"), {
    ...mocks,
    "@/utils/hooks": { useLocalizer: () => key => (key === "hack.title" ? "Hack" : key) },
    "../common": loadModule(path.join(viewDirectory, "common/index.ts"), {}),
    "../common/SubmitViewFrame": {},
    "../common/CodeLanguageAndOptions": {}
  }).default;
  const judgeInfo = {
    timeLimit: 1000,
    memoryLimit: 256,
    subtasks: [{ testcases: [{}] }],
    fileIo: { inputFilename: "data.in", outputFilename: "data.out" }
  };
  const labels = () => [...document.querySelectorAll(".ui.label")].map(label => label.textContent);

  for (const hackEnabled of [false, undefined]) {
    await render(el(view.Labels, { judgeInfo, hackEnabled }));
    assert.deepEqual(labels(), ["1000 ms", "256 MiB", ".fileio.fileio"]);
  }

  await render(el(view.Labels, { judgeInfo, hackEnabled: true, size: "small" }));
  assert.deepEqual(labels(), ["1000 ms", "256 MiB", "Hack", ".fileio.fileio"]);
  assert.ok(document.querySelectorAll(".ui.small.label")[2].querySelector(".bug.icon"));
});

test("My Hacks opens from the last menu item and puts counterexample input after the record details", async t => {
  const { el, panel, api, render, click, button } = await fixture(t);
  const { Menu } = require("semantic-ui-react");
  const mineCalls = [];
  api.mine = async request => {
    mineCalls.push(request);
    if (request.id) return { response: [{ input: "1\n  2\n" }] };
    return {
      response: [
        { id: 88, targetSubmissionId: 31, state: "Succeeded", hasInput: true, createdAt: "2026-11-27T00:00:00Z" },
        { id: 87, targetSubmissionId: 31, state: "Failed", hasInput: false, createdAt: "2026-11-27T00:00:00Z" }
      ]
    };
  };
  await render(
    el(
      Menu,
      { vertical: true },
      el(Menu.Item, { content: "submit" }),
      el(Menu.Item, { content: "submissions" }),
      el(Menu.Item, { content: "files" }),
      el(panel.MyHacksMenuItem, { problemId: 12 })
    )
  );
  const menuItem = button(".mine");
  assert.equal(menuItem, document.querySelector(".menu").lastElementChild);
  assert.equal(document.querySelectorAll(".menu .item").length, 4);
  assert.equal(mineCalls.length, 0);
  await click(menuItem);
  const header = document.querySelector(".modal .hack-record-header");
  assert.match(header.firstElementChild.textContent, /#88 \/ #31/);
  assert.equal(header.lastElementChild.className, "hack-record-actions");
  assert.equal(document.querySelectorAll(".modal .hack-record-actions").length, 1);
  const inputButton = header.lastElementChild.querySelector("button");
  assert.equal(inputButton.textContent, ".input");
  await click(inputButton);
  assert.deepEqual(mineCalls, [{}, { id: 88 }]);
  assert.equal(document.querySelector(".modal pre").textContent, "1\n  2\n");
  await click(button(".close"));
  assert.equal(document.querySelector(".modal pre"), null);
});

test("Hack history groups authorized downloads and revocation on the record row", async t => {
  const { el, panel, api, target, render, click } = await fixture(t);
  const requests = [];
  const revocations = [];
  api.history = async () => ({
    response: [
      { id: 88, state: "Succeeded", createdAt: target.time, canDownload: true, canRevoke: true },
      { id: 87, state: "Succeeded", createdAt: target.time, canDownload: true },
      { id: 86, state: "Succeeded", createdAt: target.time, canRevoke: true },
      { id: 85, state: "InvalidInput", createdAt: target.time }
    ]
  });
  api.downloadFile = async (id, input) => {
    requests.push({ id, input });
    return { response: new Blob() };
  };
  api.revoke = async request => {
    revocations.push(request);
    return { response: { success: true } };
  };
  t.mock.method(window, "prompt", () => "  Reviewed  ");

  await render(el(panel.HackHistory, { id: target.id, onChange() {} }));
  const [manageable, downloadOnly, revokeOnly, invalid] = document.querySelectorAll(".hack-record-header");
  assert.match(manageable.firstElementChild.textContent, /#88.*\.state\.Succeeded/);
  assert.equal(manageable.firstElementChild.className, "hack-record-details");
  const actions = manageable.lastElementChild;
  assert.equal(actions.className, "hack-record-actions");
  const [downloads, revoke] = actions.children;
  assert.equal(downloads.className, "hack-record-downloads");
  const [input, output] = downloads.querySelectorAll("button");
  assert.deepEqual([input.textContent, output.textContent], [".download_input", ".download_output"]);
  assert.equal(revoke.textContent, ".revoke");
  assert.equal(downloadOnly.lastElementChild.querySelectorAll("button").length, 2);
  assert.equal(revokeOnly.querySelector(".hack-record-actions button").textContent, ".revoke");
  assert.equal(invalid.querySelector("button"), null);

  await click(input);
  await click(output);
  await click(revoke);
  assert.deepEqual(requests, [
    { id: 88, input: true },
    { id: 88, input: false }
  ]);
  assert.deepEqual(revocations, [{ id: 88, reason: "Reviewed" }]);
});

test("Hack history links the challenger and places the time after the localized outcome", async t => {
  const { el, panel, api, target, render } = await fixture(t);
  const { IntlProvider } = require("react-intl");
  const translations = new Function(fs.readFileSync(path.resolve(__dirname, "../src/locales/messages/zh-CN/hack.js"), "utf8"))();
  const messages = Object.fromEntries(
    Object.entries(translations.history_event).map(([state, message]) => [`hack.history_event.${state}`, ` ${message}`])
  );
  const named = { username: "first-user", nickname: "小林" };
  const unnamed = { username: "second-user", nickname: "" };
  api.history = async () => ({
    response: [
      { id: 88, state: "Succeeded", challenger: named, createdAt: target.time },
      { id: 87, state: "Failed", challenger: unnamed, verdict: "Accepted", createdAt: target.time },
      { id: 86, state: "InvalidInput", challenger: named, createdAt: target.time },
      { id: 85, state: "JudgeError", challenger: named, createdAt: target.time },
      { id: 84, state: "Running", challenger: named, createdAt: target.time },
      { id: 83, state: "Failed", createdAt: target.time }
    ]
  });
  await render(
    el(IntlProvider, { locale: "zh-CN", messages }, el(panel.HackHistory, { id: target.id, onChange() {} }))
  );

  const details = [...document.querySelectorAll(".hack-record-details")];
  assert.deepEqual(
    details.slice(0, 5).map(row => row.querySelector(".hack-record-summary").textContent.trim()),
    ["小林 成功 Hack", "second-user Hack 未成功", "小林 Hack 失败（无效输入）", "小林 的 Hack 遇到评测故障", "小林 的 Hack 正在评测"]
  );
  const links = details.slice(0, 2).map(row => row.querySelector("a"));
  assert.deepEqual(links.map(link => [link.textContent, link.getAttribute("href")]), [
    ["小林", "/u/first-user"],
    ["second-user", "/u/second-user"]
  ]);
  for (const row of details.slice(0, 5)) {
    const time = row.querySelector(".hack-record-summary").nextElementSibling;
    assert.equal(time.dateTime, target.time);
    assert.equal(time.textContent, new Date(target.time).toLocaleString());
  }
  assert.equal(details[1].querySelector("time").nextElementSibling.textContent, "Accepted");
  assert.equal(details[5].querySelector("a"), null);
  assert.match(details[5].textContent, /\.state\.Failed/);
});

test("submission detail renders extra results from the initial load, live updates and refresh", async t => {
  const { React, el, panel, target, mocks, render, click } = await fixture(t);
  const { diff } = require("jsondiffpatch");
  const extraCase = {
    status: "WrongAnswer",
    score: 35,
    time: 9,
    memory: 128,
    testcaseInfo: { timeLimit: 1000, memoryLimit: 128 },
    input: "extra input",
    output: "expected output",
    userOutput: "user output",
    checkerMessage: "checker feedback"
  };
  const running = {
    progressType: "Running",
    subtasks: [{ score: 100, fullScore: 100, testcases: [{ testcaseHash: "ordinary" }, { testcaseHash: "ordinary" }] }],
    testcaseResult: { ordinary: { ...extraCase, status: "Accepted", score: 100 } },
    extraTests: { ordinaryScore: 100, testcases: ["Accepted", "Running", "Waiting"] }
  };
  const response = {
    meta: { id: target.id, problem: { id: 12, type: "Traditional" }, submitter: { id: 4 } },
    progress: running,
    progressSubscriptionKey: "progress-key"
  };
  let receive;
  let reconnect;
  const downloads = [];
  const savedFiles = [];
  const routes = loadSubmissionPage({
    ...mocks,
    "@/api": { default: { submission: { getSubmissionDetail: async () => ({ response }) } }, __esModule: true },
    "@/AppRouter": { defineRoute: load => load, RouteError: Error },
    "@/utils/hooks": {
      useLocalizer: () => (key, values) => values ? `${key} ${Object.values(values).join(" ")}` : key,
      useNavigationChecked: () => ({}),
      useSocket(_namespace, _query, configure, onConnect, enabled) {
        if (enabled) {
          configure({ on: (_event, handler) => (receive = handler) });
          reconnect = onConnect;
        }
      },
      useScreenWidthWithin: min => min === 1024
    },
    "@/utils/submissionCelebration": { consumeSubmissionCelebration: () => false },
    "@/components/StatusText": { default: ({ status }) => el("span", null, status), __esModule: true },
    "@/components/CodeBox": { OmittableAnsiCodeBox: ({ title, ansiMessage }) => ansiMessage && el("div", null, title, el("pre", null, ansiMessage)) },
    "@/components/EmojiRenderer": { EmojiRenderer: ({ children }) => children },
    "@/utils/formatFileSize": { default: bytes => `${bytes / 1024} K`, __esModule: true },
    "@/interfaces/SubmissionStatus": { SubmissionStatus: { Accepted: "Accepted" } },
    "@/hack/HackPanel": panel,
    "@/hack/api": {
      hackApi: {
        downloadExtraTestFile: async (...args) => {
          downloads.push(args);
          return { response: "downloaded file" };
        }
      },
      saveHackFile: (...args) => savedFiles.push(args)
    },
    "../componments/SubmissionItem": {
      SubmissionHeader: () => null,
      SubmissionItem: ({ statusText }) => el("tr", null, el("td", { id: "status" }, statusText))
    },
    "../common": { SubmissionProgressType: { Running: "Running", Finished: "Finished" } },
    "./SubmissionPage.module.less": { extraTestsResult: "extra-tests-result" },
    "./types/TraditionalProblemSubmissionView": {
      default: ({ getSubtasksView }) => getSubtasksView(result => el("div", null, result.checkerMessage)),
      __esModule: true
    }
  });
  const load = () => routes.default({ params: { id: String(target.id) } });
  const extraSection = () => document.querySelector(".ui.accordion + .extra-tests-result");
  const caseRows = () => Array.from(extraSection().querySelectorAll(".title"), row => row.textContent);
  await render(await load());
  assert.equal(document.querySelector("#status").textContent, "Running 3/5");
  assert.deepEqual(caseRows(), [".testcase.title #1Accepted", ".testcase.title #2Running", ".testcase.title #3Waiting"]);
  assert.equal(extraSection().querySelector("p"), null);

  const finished = {
    ...running,
    progressType: "Finished",
    status: "PartiallyCorrect",
    score: 97,
    testcaseResult: { ...running.testcaseResult, "extra-test:52": extraCase },
    extraTests: {
      ordinaryScore: 100,
      verdict: "WrongAnswer",
      testcases: ["Accepted", "WrongAnswer", "Skipped"],
      testcaseDetails: { 1: { caseId: 52, testcaseHash: "extra-test:52" } }
    }
  };
  const firstMessage = { progressDetail: running };
  const finalMessage = { progressDetail: finished };
  await React.act(async () => receive(target.id, diff(undefined, firstMessage)));
  await React.act(async () => receive(target.id, diff(firstMessage, finalMessage)));
  assert.deepEqual(caseRows(), [".testcase.title #1Accepted", ".testcase.title #2WrongAnswer35 pts9 ms128 K", ".testcase.title #3Skipped"]);
  assert.equal(extraSection().lastElementChild.textContent, ".extra_tests_scores 100 97");
  reconnect();
  await React.act(async () => receive(target.id, diff(undefined, finalMessage)));
  await click(extraSection().querySelectorAll(".title")[1]);
  assert.match(extraSection().querySelector(".content.active").textContent, /extra input.*expected output.*user output.*checker feedback/);
  assert.equal(extraSection().querySelector("button"), null);

  response.permissionRejudge = true;
  response.progress = finished;
  await render(await load());
  await click(extraSection().querySelectorAll(".title")[1]);
  const downloadButtons = extraSection().querySelectorAll("button");
  await click(downloadButtons[0]);
  await click(downloadButtons[1]);
  assert.deepEqual(downloads, [[12, 52, true], [12, 52, false]]);
  assert.deepEqual(savedFiles, [["extra-52.in", "downloaded file"], ["extra-52.out", "downloaded file"]]);

  response.progress = { ...finished, extraTests: { ordinaryScore: 100, verdict: "WrongAnswer", failedCaseId: 52 } };
  await render(await load());
  assert.deepEqual(caseRows(), [".testcase.titleWrongAnswer"]);
  await click(extraSection().querySelector(".title"));
  assert.equal(extraSection().querySelectorAll("button").length, 2);

  response.permissionRejudge = false;
  const { input, output, userOutput, ...hiddenCase } = extraCase;
  response.progress = { ...finished, testcaseResult: { ...finished.testcaseResult, "extra-test:52": hiddenCase } };
  await render(await load());
  await click(extraSection().querySelectorAll(".title")[1]);
  assert.equal(extraSection().querySelector(".content.active").textContent, "checker feedback");

  response.progress = {
    ...finished,
    status: "Accepted",
    score: 100,
    extraTests: { ordinaryScore: 100, testcases: ["Accepted"] }
  };
  await render(await load());
  assert.deepEqual(caseRows(), [".testcase.title #1Accepted"]);
  assert.equal(extraSection().lastElementChild.textContent, ".extra_tests_scores 100 100");
});

test("submission details honor the server decision and only eligible ACs show the Hack form", async t => {
  const { el, panel, api, target, mocks, render, button } = await fixture(t);
  const requests = [];
  let authorized = false;
  api.target = async request => {
    requests.push(request);
    return { response: { target: authorized ? { ...target, inputLimit: 100 } : null } };
  };
  const routes = loadSubmissionPage({
    ...mocks,
    "@/api": {
      default: { submission: { getSubmissionDetail: async () => ({ response: { error: "PERMISSION_DENIED" } }) } },
      __esModule: true
    },
    "@/AppRouter": { defineRoute: load => load, RouteError: Error },
    "@/hack/api": { hackApi: api },
    "@/hack/HackPanel": panel,
    "@/locales": { makeToBeLocalizedText: key => key },
    "../componments/SubmissionItem": {},
    "../common": {}
  });
  await assert.rejects(routes.default({ params: { id: "31" } }), /PERMISSION_DENIED/);
  await assert.rejects(routes.contest({ params: { id: "45", sid: "31" } }), /PERMISSION_DENIED/);
  assert.deepEqual(requests, []);

  const props = { id: target.id, contestId: 45 };
  await render(el(panel.HackSubmissionPanel, { ...props, eligible: false }));
  assert.deepEqual(requests, []);
  assert.equal(document.querySelector("form"), null);
  await render(el(panel.HackSubmissionPanel, { ...props, eligible: true }));
  assert.deepEqual(requests, [{ id: target.id, contestId: 45 }]);
  assert.equal(document.querySelector("form"), null);

  authorized = true;
  await render(el(panel.HackSubmissionPanel, { ...props, eligible: true, key: "authorized-account" }));
  assert.ok(button(".send"));
});

test("Hack input preserves whitespace by default and uses cleaned bytes only when selected", async t => {
  const { el, panel, api, target, render, click, button, setInput } = await fixture(t);
  const input = " \n  é  \t 2 \n \n 3   4  \n\n ";
  const cleaned = "é 2\n3 4\n";
  const writes = [];
  api.create = async request => {
    writes.push(request);
    return { response: { id: 88, targetSubmissionId: target.id, state: "Queued", createdAt: target.time } };
  };

  await render(el(panel.HackSubmissionPanel, { key: "preserve", id: target.id, eligible: true }));
  assert.equal(document.querySelector("#hack-clean-whitespace").checked, false);
  assert.equal(document.querySelectorAll('input[type="checkbox"], input[type="radio"]').length, 1);
  await setInput(input);
  assert.match(document.querySelector("form p").textContent, /MB$/);
  await click(button(".send"));
  assert.deepEqual(writes, [{ id: target.id, input }]);
  assert.equal(button(".send").disabled, true);
  assert.match(document.body.textContent, /state\.Queued/);

  const limit = Buffer.byteLength(cleaned);
  api.target = async () => ({ response: { target: { ...target, inputLimit: limit } } });
  await render(el(panel.HackSubmissionPanel, { key: "clean", id: target.id, eligible: true }));
  await setInput(input);
  assert.equal(button(".send").disabled, true);
  const checkboxLabel = document.querySelector('label[for="hack-clean-whitespace"]');
  await click(checkboxLabel);
  assert.equal(document.querySelector("#hack-clean-whitespace").checked, true);
  assert.equal(document.querySelector("textarea").value, input);
  const [used, maximum] = document.querySelector("form p").textContent.replace(" MB", "").split("/");
  assert.equal(used, maximum);
  assert.equal(button(".send").disabled, false);
  await click(checkboxLabel);
  assert.equal(button(".send").disabled, true);
  await click(checkboxLabel);
  await click(button(".send"));
  assert.deepEqual(writes[1], { id: target.id, input: cleaned });
});

test("Hack file submission shows MB and enforces the 64 MB file limit", async t => {
  const { React, el, panel, api, target, render, click, button } = await fixture(t);
  const limit = 64 * BYTES_PER_HACK_MB;
  const uploads = [];
  api.target = async () => ({ response: { target: { ...target, inputLimit: limit } } });
  api.upload = async (id, file) => {
    uploads.push({ id, file });
    return { response: { id: 88, targetSubmissionId: id, state: "Queued", createdAt: target.time } };
  };
  await render(el(panel.HackSubmissionPanel, { id: target.id, eligible: true }));
  const input = document.querySelector('input[type="file"]');
  const select = async size => {
    const file = new window.File(["1\n"], "sample.in");
    Object.defineProperty(file, "size", { value: size });
    await React.act(async () => {
      Object.defineProperty(input, "files", { configurable: true, value: [file] });
      input.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    return file;
  };
  await select(limit + 1);
  assert.equal(button(".send").disabled, true);
  const file = await select(limit);
  assert.equal(document.querySelector("form p").textContent, "64/64 MB");
  assert.equal(document.querySelector("textarea").disabled, true);
  assert.equal(document.querySelector("#hack-clean-whitespace").disabled, true);
  await click(button(".send"));
  assert.deepEqual(uploads, [{ id: target.id, file }]);
});
