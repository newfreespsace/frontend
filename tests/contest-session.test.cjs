const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");
const { transformSync } = require("esbuild");

test("a competition boundary refreshes the cached session before reloading the route", async () => {
  const module = { exports: {} };
  const state = { token: "session" };
  const actions = [];
  const timers = [];
  const responses = [
    { userMeta: { id: 3 }, contestRestrictionRefreshAfterMs: 1000, activeGroupContests: [{ id: 12 }] },
    { userMeta: { id: 3 }, activeGroupContests: [] }
  ];
  const dependencies = {
    "@/appState": { appState: state, syncAuthToken: () => state.token },
    "@/authToken": { getAuthToken: () => state.token },
    "@/api": { auth: { getSessionInfo: async () => ({ response: responses.shift() }) } },
    "@/misc/analytics": {},
    mobx: { runInAction: update => update() }
  };
  const source = readFileSync(resolve(__dirname, "../src/initApp.ts"), "utf8");
  runInNewContext(transformSync(source, { loader: "ts", format: "cjs" }).code, {
    module,
    require: name => dependencies[name],
    localStorage: {
      setItem: (_, value) => actions.push({ cachedContests: JSON.parse(value).sessionInfo.activeGroupContests })
    },
    window: {
      setTimeout: (callback, delay) => timers.push({ callback, delay }),
      clearTimeout: () => {},
      location: { reload: () => actions.push("reload") }
    }
  });

  await module.exports.refreshSession();
  assert.equal(timers[0].delay, 1200);
  timers[0].callback();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(actions, [{ cachedContests: [{ id: 12 }] }, { cachedContests: [] }, "reload"]);
  assert.equal(timers.length, 1);
});
