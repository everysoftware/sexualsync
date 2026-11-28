import { test } from "node:test";
import assert from "node:assert/strict";
import { publicPile, readPile, readPileResponse } from "../../functions/api/pile.js";
import { narrateMatch } from "../../functions/api/_match_narration.js";
import { mutateKey, readKey } from "../../functions/api/_state.js";
import { makeStateEnv } from "./helpers.mjs";

const ME = "alex@example.test";
const PARTNER = "jordan@example.test";
const EN = "Alex pulls Jordan close and kisses him.";
const RU = "Алекс притягивает Джордана и жадно целует его.";
const workspace = { id: "locale-pile", members: [
  { email: ME, displayName: "Alex", status: "active" },
  { email: PARTNER, displayName: "Jordan", status: "active" },
] };
function revealedPile() {
  return {
    startedAt: new Date(Date.now() - 3600000).toISOString(),
    revealAt: new Date(Date.now() - 60000).toISOString(),
    maxDropCount: 2,
    contributions: { [ME]: ["Kiss", "Massage"], [PARTNER]: ["Kiss", "Massage"] },
    revealNarration: EN,
  };
}
function llmEnv() {
  return { ...makeStateEnv(), LLM_BASE_URL: "https://llm.example.test/v1", LLM_API_KEY: "fake", LLM_ENABLED: "1", LLM_SENSITIVE_CONTENT_ALLOWED: "1", NARRATION_CACHE_SECRET: "test-secret-with-at-least-32-characters" };
}
function requestContext(locale, tasks) {
  return { request: new Request(`https://app.example.test/api/sexboard?workspaceId=${workspace.id}`, { headers: { "x-app-locale": locale } }), waitUntil: (task) => tasks.push(task) };
}

test("Pile narration selects the viewer language without leaking the English legacy value", () => {
  const pile = revealedPile();
  assert.equal(publicPile(pile, ME, "en").revealNarration, EN);
  assert.equal(publicPile(pile, ME, "ru").revealNarration, "");
  pile.revealNarrations = { en: EN, ru: RU };
  assert.equal(publicPile(pile, ME, "ru").revealNarration, RU);
  assert.equal(publicPile(pile, ME, "en").revealNarration, EN);
});

test("Russian embedded Pile reads generate separately, remain nonblocking, and preserve concurrent fields", { timeout: 5000 }, async (t) => {
  const env = llmEnv();
  const activeKey = `pile:${workspace.id}:active`;
  await mutateKey(env, "sexualsync-pile", activeKey, () => ({ value: revealedPile() }));
  let completeFetch;
  let fetchStarted;
  const started = new Promise((resolve) => { fetchStarted = resolve; });
  const gate = new Promise((resolve) => { completeFetch = resolve; });
  let body;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    body = JSON.parse(init.body);
    fetchStarted();
    await gate;
    return Response.json({ choices: [{ message: { content: RU } }] });
  });
  const tasks = [];
  const first = await readPileResponse(env, workspace, ME, "Alex", { context: requestContext("ru", tasks) });
  assert.equal(first.pile.revealNarration, "", "GET must return before the LLM finishes");
  await started;
  await mutateKey(env, "sexualsync-pile", activeKey, (current) => ({ value: { ...current, concurrentMarker: "keep" } }));
  completeFetch();
  await Promise.all(tasks);
  assert.match(body.messages[0].content, /Russian|русск/i);
  const stored = await readPile(env, workspace.id);
  assert.equal(stored.revealNarration, EN, "English legacy value stays English");
  assert.equal(stored.revealNarrations.ru, RU);
  assert.equal(stored.concurrentMarker, "keep", "narration patches the fresh CAS record");
  const second = await readPileResponse(env, workspace, ME, "Alex", { context: requestContext("ru", []) });
  assert.equal(second.pile.revealNarration, RU);
});

test("background narration cannot overwrite a replacement pile", { timeout: 5000 }, async (t) => {
  const env = llmEnv();
  const key = `pile:${workspace.id}:active`;
  await mutateKey(env, "sexualsync-pile", key, () => ({ value: revealedPile() }));
  let finish;
  let start;
  const started = new Promise((resolve) => { start = resolve; });
  const gate = new Promise((resolve) => { finish = resolve; });
  t.mock.method(globalThis, "fetch", async () => { start(); await gate; return Response.json({ choices: [{ message: { content: RU } }] }); });
  const tasks = [];
  await readPileResponse(env, workspace, ME, "Alex", { locale: "ru", context: requestContext("ru", tasks) });
  await started;
  const replacement = { ...revealedPile(), startedAt: new Date().toISOString(), revealNarration: "" };
  await mutateKey(env, "sexualsync-pile", key, () => ({ value: replacement }));
  finish();
  await Promise.all(tasks);
  const stored = await readPile(env, workspace.id);
  assert.equal(stored.revealNarration, "");
  assert.equal(stored.revealNarrations?.ru, undefined);
});

test("historic Pile narration is localized separately without changing saved Acts", { timeout: 5000 }, async (t) => {
  const env = llmEnv();
  const session = { id: "session-one", acts: ["Kiss", "Massage"], revealNarration: EN, lockedAt: new Date().toISOString() };
  await mutateKey(env, "sexualsync-pile", `pile:${workspace.id}:sessions`, () => ({ value: [session] }));
  t.mock.method(globalThis, "fetch", async () => Response.json({ choices: [{ message: { content: RU } }] }));
  const tasks = [];
  const first = await readPileResponse(env, workspace, ME, "Alex", { context: requestContext("ru", tasks) });
  assert.equal(first.sessions[0].revealNarration, "");
  await Promise.all(tasks);
  const second = await readPileResponse(env, workspace, ME, "Alex", { context: requestContext("ru", []) });
  assert.equal(second.sessions[0].revealNarration, RU);
  assert.deepEqual(second.sessions[0].acts, session.acts);
  const [stored] = await readKey(env, "sexualsync-pile", `pile:${workspace.id}:sessions`);
  assert.equal(stored.revealNarration, EN);
});

test("narrator caches English and Russian independently", { timeout: 5000 }, async (t) => {
  const env = llmEnv();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    calls += 1;
    const body = JSON.parse(init.body);
    const ru = /Russian|русск/i.test(body.messages[0].content);
    return Response.json({ choices: [{ message: { content: ru ? RU : EN } }] });
  });
  const input = { you: "Alex", partner: "Jordan", acts: ["Kiss"], timing: "Tonight" };
  assert.equal((await narrateMatch(env, { ...input, locale: "en" })).text, EN);
  assert.equal((await narrateMatch(env, { ...input, locale: "ru" })).text, RU);
  assert.equal((await narrateMatch(env, { ...input, locale: "en" })).text, EN);
  assert.equal((await narrateMatch(env, { ...input, locale: "ru" })).text, RU);
  assert.equal(calls, 2);
});

test("Russian narration does not publish an English-only model reply", { timeout: 5000 }, async (t) => {
  const env = llmEnv();
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls += 1; return Response.json({ choices: [{ message: { content: EN } }] }); });
  await assert.rejects(narrateMatch(env, { you: "Alex", partner: "Jordan", acts: ["Kiss"], locale: "ru" }), /Russian/);
  assert.equal(calls, 2, "retry once with the language rule before declining the generated copy");
});
