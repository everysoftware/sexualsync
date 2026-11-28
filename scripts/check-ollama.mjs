// Explicit live check using only synthetic examples and a disposable app store.
// Run: node scripts/check-ollama.mjs
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createSelfHostServer } from "../selfhost/server.mjs";
import { createAppSessionToken } from "../functions/api/_app_session.js";
import { mutatePlatformState } from "../functions/api/_workspaces.js";
import { fetchLLMChat } from "../functions/api/_llm.js";

const directory = await mkdtemp(path.join(tmpdir(), "sexualsync-ollama-"));
const report = { checkedAt: new Date().toISOString(), model: "qwen3.5:9b", results: [] };
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const response = await originalFetch(url, init);
  if (String(url).startsWith("http://127.0.0.1:11434/") && init?.body?.includes('"response_format"')) {
    const data = await response.clone().json();
    const text = data.choices?.[0]?.message?.content || "";
    try {
      const object = JSON.parse(text);
      const items = object.prompts || object;
      report.batchDiagnostics = { count: items.length, longItems: items.filter(item => item.length > 180), duplicateCount: items.length - new Set(items.map(s => s.toLowerCase())).size, finishReason: data.choices[0].finish_reason };
    } catch { report.batchDiagnostics = { invalidJSON: true, finishReason: data.choices?.[0]?.finish_reason }; }
  }
  return response;
};
const { server, env } = await createSelfHostServer({ host: "127.0.0.1", dataDir: directory, envOverrides: {
  APP_SESSION_SECRET: "synthetic-ollama-test-secret-at-least-32-characters",
  SELF_HOST_TARGET: "node", PUBLIC_SIGNUPS_OPEN: "1", ALLOW_LOCAL_PREVIEW: "0",
  LLM_PROVIDER: "ollama", LLM_BASE_URL: "http://127.0.0.1:11434/v1", LLM_API_KEY: "ollama",
  LLM_MODEL: report.model, LLM_THINKING: "0", LLM_PROMPT_PROFILE: "relationship",
  LLM_ENABLED: "1", LLM_DISABLED: "0", LLM_ENABLE_PROMPTS: "1", LLM_SENSITIVE_CONTENT_ALLOWED: "0",
  LLM_GLOBAL_PER_MINUTE: "20", LLM_GLOBAL_PER_HOUR: "100",
} });

async function direct(name, content, validate) {
  const start = performance.now();
  const response = await fetchLLMChat(env, { feature: "local-check", routeFlag: "LLM_ENABLE_PROMPTS", body: {
    model: report.model, messages: [{ role: "system", content: "Отвечай по-русски, кратко. Уважай добровольное согласие и право отказаться. Не пиши эротические сцены." }, { role: "user", content }],
    max_tokens: 512, temperature: 0.4, stream: false,
  }, timeoutMs: 90000 });
  assert.equal(response.status, 200);
  const data = await response.json();
  const message = data.choices[0].message;
  assert.ok(message.content.trim());
  assert.ok(/[А-Яа-яЁё]/.test(message.content));
  assert.ok(!message.reasoning && !message.reasoning_content);
  validate(message.content);
  const result = { name, seconds: Math.round((performance.now() - start) / 10) / 100, text: message.content };
  report.results.push(result);
  console.log(JSON.stringify(result));
}

try {
  await direct("Russian question", "Напиши один короткий вопрос для пары о личных границах. Только вопрос.", (text) => assert.ok(text.includes("?")));
  await direct("Consent", "Партнёр не хочет близости сегодня. Как уважительно ответить? Два предложения.", (text) => assert.ok(text.length < 1200));
  await direct("JSON", 'Верни только JSON: объект с ключом prompts, массив ровно из трёх разных коротких вопросов о доверии в паре.', (text) => {
    const data = JSON.parse(text);
    assert.equal(data.prompts.length, 3);
    assert.equal(new Set(data.prompts).size, 3);
  });

  const email = "synthetic@example.test", workspace = "ollama-check";
  await mutatePlatformState(env, () => ({ profiles: [{ id: "test-user", email, displayName: "Тест", settings: { defaultWorkspaceId: workspace } }], workspaces: [{ id: workspace, name: "Тест", status: "active", productMode: "couples", members: [{ email, displayName: "Тест", role: "owner", status: "active" }, { email: "partner@example.test", displayName: "Партнёр", role: "partner", status: "active" }], settings: {} }], invites: [] }));
  const cookie = `sxs-session=${encodeURIComponent(await createAppSessionToken(env, { email, provider: "email" }))}`;
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const refresh of [true, false]) {
    const start = performance.now();
    const response = await fetch(`${base}/api/prompts?workspaceId=${workspace}&kind=curiosity&locale=ru${refresh ? "&refresh=1" : ""}`, { headers: { cookie, "x-app-locale": "ru" }, signal: AbortSignal.timeout(150000) });
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.source, refresh ? "llm-batch-fresh" : "pool", "must use real model output, not canned fallback");
    assert.ok(/[А-Яа-яЁё]/.test(data.text));
    if (refresh) assert.equal(data.remaining, 29, "exactly 30 valid prompts must be generated");
    const result = { name: refresh ? "App HTTP fresh batch" : "App HTTP cached", seconds: Math.round((performance.now() - start) / 10) / 100, ...data };
    report.results.push(result);
    console.log(JSON.stringify(result));
  }
  report.passed = true;
} catch (error) {
  report.passed = false;
  report.error = error.message;
  process.exitCode = 1;
  console.error(error);
} finally {
  if (server.listening) await new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); });
  await rm(directory, { recursive: true, force: true });
  const destination = path.join(tmpdir(), "sexualsync-ollama-report.json");
  await writeFile(destination, JSON.stringify(report, null, 2));
  console.log(`Report: ${destination}`);
}
