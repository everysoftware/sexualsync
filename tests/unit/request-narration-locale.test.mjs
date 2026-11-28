import { test } from "node:test";
import assert from "node:assert/strict";
import { readRequestBoardForWorkspace } from "../../functions/api/request-board.js";
import { mutateKey, readKey } from "../../functions/api/_state.js";
import { makeStateEnv } from "./helpers.mjs";
const ME = "alex@example.test";
const EN = "Alex kisses Jordan slowly.";
const RU = "Алекс медленно целует Джордана.";
function request() {
  const now = new Date().toISOString();
  return { id: "agreed-one", workspaceId: "narration-room", requesterEmail: ME, reviewerEmail: "jordan@example.test", requesterName: "Alex", reviewerName: "Jordan", status: "on_deck", categories: ["Massage"], decisions: [{ label: "Massage", targetType: "act", decision: "Yes" }], timing: "Tonight", filming: "No", createdAt: now, updatedAt: now, sentAt: now, matchNarration: EN };
}
async function setup(row) {
  const env = { ...makeStateEnv(), LLM_BASE_URL: "https://llm.example.test/v1", LLM_API_KEY: "fake", LLM_ENABLED: "1", LLM_SENSITIVE_CONTENT_ALLOWED: "1", NARRATION_CACHE_SECRET: "request-test-secret-of-at-least-32-characters" };
  await mutateKey(env, "sexualsync-request-board", "requests:narration-room", () => ({ value: [row] }));
  return env;
}
function options(locale, tasks, env) {
  return { viewerEmail: ME, legacyPeople: {}, context: { env, request: new Request("https://app.example.test/api/sexboard", { headers: { "x-app-locale": locale } }), waitUntil: (task) => tasks.push(task) } };
}
test("Ask summary projection selects Russian and keeps language storage private", async () => {
  const env = await setup({ ...request(), matchNarrations: { en: EN, ru: RU } });
  const ru = await readRequestBoardForWorkspace(env, "narration-room", options("ru", [], env));
  assert.equal(ru.requests[0].matchNarration, RU);
  assert.equal(ru.requests[0].matchNarrations, undefined);
  const en = await readRequestBoardForWorkspace(env, "narration-room", options("en", [], env));
  assert.equal(en.requests[0].matchNarration, EN);
});
test("embedded Ask reads generate missing Russian despite an existing English summary", { timeout: 5000 }, async (t) => {
  const env = await setup(request());
  let start;
  let finish;
  const started = new Promise((resolve) => { start = resolve; });
  const gate = new Promise((resolve) => { finish = resolve; });
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    assert.match(JSON.parse(init.body).messages[0].content, /Russian|русск/i);
    start(); await gate;
    return Response.json({ choices: [{ message: { content: RU } }] });
  });
  const tasks = [];
  const first = await readRequestBoardForWorkspace(env, "narration-room", options("ru", tasks, env));
  assert.equal(first.requests[0].matchNarration, "", "legacy English is withheld while Russian generates");
  await started;
  await mutateKey(env, "sexualsync-request-board", "requests:narration-room", (rows) => ({ value: rows.map((row) => ({ ...row, feedback: "keep my note" })) }));
  finish(); await Promise.all(tasks);
  const [stored] = await readKey(env, "sexualsync-request-board", "requests:narration-room");
  assert.equal(stored.matchNarration, EN);
  assert.equal(stored.matchNarrations.ru, RU);
  assert.equal(stored.feedback, "keep my note");
  assert.equal(stored.decisions[0].decision, "Yes");
  const second = await readRequestBoardForWorkspace(env, "narration-room", options("ru", [], env));
  assert.equal(second.requests[0].matchNarration, RU);
});
