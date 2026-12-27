const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const read = name => fs.readFileSync(path.resolve(__dirname, "../src/pages/classroom", name), "utf8");
test("courseware is confined to a scripts-only frame with restrictive CSP", () => {
  const source = read("index.tsx");
  assert.match(source, /sandbox="allow-scripts"/);
  assert.match(source, /default-src 'none'/);
  assert.match(source, /form-action 'none'/);
  assert.doesNotMatch(source, /dangerouslySetInnerHTML|allow-same-origin/);
});
test("binary search simulation handles retries, rewinding, absent and present targets", () => {
  const nodes = {};
  const node = id => (nodes[id] ??= { style: {}, children: Array.from({ length: 9 }, () => ({})) });
  const target = node("target");
  Object.assign(target, { value: "23", valueAsNumber: 23, checkValidity: () => true });
  vm.runInNewContext(read("binary.html").split("<script>")[1].split("</script>")[0], {
    document: { getElementById: node }
  });
  node("choices").children[1].onclick();
  assert.match(node("note").textContent, /再想想/);
  node("next").onclick();
  node("prev").onclick();
  assert.equal(node("prev").disabled, true);
  for (let i = -99; i <= 99; i++) {
    target.value = String(i);
    target.valueAsNumber = i;
    target.oninput();
    let count = 0;
    while (!node("next").disabled) {
      assert.ok(++count < 7);
      node("next").onclick();
    }
    const index = [2, 5, 8, 12, 17, 21, 23, 29, 36].indexOf(i);
    if (index < 0) assert.match(node("ask").textContent, /区间为空/);
    else assert.ok(node("note").textContent.includes("下标为 " + index));
  }
});
test("lesson URL survives renames, Markdown escapes nested links and uses the current host", () => {
  const { transformSync } = require("esbuild");
  const exports = {};
  vm.runInNewContext(transformSync(read("links.ts"), { loader: "ts", format: "cjs" }).code, {
    module: {
      set exports(v) {
        exports.lessonLink = v.lessonLink;
      }
    },
    URL
  });
  const origin = "https://nsoj.top";
  const item = { id: 12, title: "二分查找" };
  assert.equal(exports.lessonLink(origin, item, true), "[二分查找](https://nsoj.top/courseware/12)");
  item.title = "新名称 [1]";
  assert.equal(exports.lessonLink(origin, item, false), "https://nsoj.top/courseware/12");
  assert.equal(
    exports.lessonLink("http://localhost:3000", item, true),
    "[新名称 \\[1\\]](http://localhost:3000/courseware/12)"
  );
});

test("direct lesson links return after login and display the contest lock before loading content", async () => {
  const { transformSync } = require("esbuild");
  const navi = require("navi");
  const appState = { currentUser: null, activeGroupContests: [] };
  const source = read("../../AppRouter.tsx");
  const guards = source.slice(source.indexOf("function isContestLockedPath"), source.indexOf("const AppRouter:"));
  const { withLoginRequired, withContestAccessRestriction } = vm.runInNewContext(
    transformSync(guards, { loader: "tsx" }).code + "\n;({withLoginRequired,withContestAccessRestriction})",
    {
      ...navi,
      appState,
      refreshSessionIfChanged: async () => {},
      React: require("react"),
      ErrorPage: "error",
      makeToBeLocalizedText: key => key
    }
  );
  const routes = withLoginRequired(
    withContestAccessRestriction(
      navi.mount({
        "/login": navi.route({ view: "login" }),
        "/courseware/:id": navi.route({ view: "lesson" })
      })
    )
  );
  const url = "/courseware/12";
  const login = await navi.resolve({ url, routes, followRedirects: true });
  assert.equal(login.url.query.loginRedirectUrl, url);
  appState.currentUser = { username: "test" };
  assert.ok((await navi.resolve({ url, routes })).views.includes("lesson"));
  appState.activeGroupContests = [{ id: 1 }];
  for (const path of [url, "/courseware", "/classroom?id=12", "/courseware/demo"]) {
    const locked = await navi.resolve({ url: path, routes });
    assert.equal(locked.views[0].props.message, "common.contest_access_restricted");
  }
});

test("player bundles fonts and handles static, dynamic and explicit math without touching code", async () => {
  const { JSDOM } = require("jsdom");
  const { bundleRequire } = require("bundle-require");
  const { mod } = await bundleRequire({ filepath: path.resolve(__dirname, "../src/pages/classroom/mathAssets.js") });
  const { data } = mod.default();
  assert.match(data, /data:font\/woff2;base64,/);
  assert.doesNotMatch(data, /url\((?!data:)/);
  const dom = new JSDOM(
    "<!doctype html>" +
      data +
      String.raw`
    <main>
      <p id="inline">$a_i$ and \(x^2\)</p>
      <p id="block">$$\frac{1}{2}$$ and \[\sum_{i=1}^n i\]</p>
      <pre>$a$</pre><code><span>$a$</span></code><textarea>$a$</textarea>
      <div class="no-math">$a$</div><svg><text>$a$</text></svg>
      <span id="dynamic"></span><span id="manual"></span>
      <script>NSOJ.renderMath(document.getElementById("manual"),"x^2",true)</script>
    </main>`,
    { runScripts: "dangerously" }
  );
  try {
    const { document, NSOJ } = dom.window;
    const flush = () => new Promise(resolve => setImmediate(resolve));
    await flush();
    assert.equal(document.querySelectorAll("#inline .katex").length, 2);
    assert.equal(document.querySelectorAll("#block .katex-display").length, 2);
    assert.ok(document.querySelector("#manual .katex-display"));
    assert.equal(document.querySelectorAll(".katex").length, 5);
    const dynamic = document.getElementById("dynamic");
    dynamic.textContent = "$x_1$";
    await flush();
    assert.equal(dynamic.querySelector("annotation").textContent, "x_1");
    dynamic.innerHTML = "<span>$$x_2$$</span>";
    document.querySelector("code span").textContent = "$x_3$";
    await flush();
    assert.equal(dynamic.querySelector(".katex-display annotation").textContent, "x_2");
    assert.equal(document.querySelector("code span").textContent, "$x_3$");
    NSOJ.typeset(document.body);
    assert.equal(document.querySelectorAll(".katex").length, 6);
    assert.equal(document.querySelector(".katex .katex"), null);
    NSOJ.renderMath(dynamic, String.raw`\href{https://example.org}{link}`);
    assert.equal(dynamic.querySelector("a"), null);
    dynamic.textContent = String.raw`$\frac{$ and $x$`;
    await flush();
    dynamic.textContent = "$y$";
    await flush();
    assert.equal(dynamic.querySelector("annotation").textContent, "y");
  } finally {
    dom.window.close();
  }
});
