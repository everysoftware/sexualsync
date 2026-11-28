import { test } from "node:test";
import assert from "node:assert/strict";
import { isOpenAI, openAIRequestBody } from "../../functions/api/_openai.js";

test("only the official OpenAI endpoint selects the OpenAI adapter", () => {
  assert.equal(isOpenAI({ LLM_BASE_URL: "https://api.openai.com/v1" }), true);
  assert.equal(isOpenAI({ LLM_BASE_URL: "http://localhost:11434/v1" }), false);
  assert.equal(isOpenAI({ LLM_BASE_URL: "https://api.openai.com.example.test/v1" }), false);
});

test("OpenAI reasoning requests omit Ollama and unsupported sampling options", () => {
  const source = { model: "gpt-5.4-mini", messages: [{ role: "user", content: "Hello" }], max_tokens: 50, keep_alive: "24h", temperature: 0.8, top_p: 0.9, presence_penalty: 0.9, frequency_penalty: 0.6 };
  const body = openAIRequestBody(source, "narrate");
  for (const key of ["max_tokens", "keep_alive", "temperature", "top_p", "presence_penalty", "frequency_penalty"]) assert.equal(key in body, false);
  assert.equal(body.store, false);
  assert.equal(body.reasoning_effort, "low");
  assert.ok(body.max_completion_tokens > 2048);
  assert.equal(source.max_tokens, 50, "do not mutate provider-neutral input");
});

test("OpenAI prompt pools use a parseable JSON object and Russian relationship copy", () => {
  const body = openAIRequestBody({ model: "gpt-5.4-mini", format: "json", max_tokens: 1200, messages: [{ role: "system", content: "OLD EROTIC INSTRUCTIONS. Write every prompt in natural Russian." }, { role: "user", content: "Generate 30 prompts. JSON array only." }] }, "prompts");
  assert.deepEqual(body.response_format, { type: "json_object" });
  assert.equal("format" in body, false);
  assert.match(body.messages[0].content, /Russian/);
  assert.match(body.messages[0].content, /mutual consent/);
  assert.ok(!JSON.stringify(body).includes("OLD EROTIC INSTRUCTIONS"));
  assert.match(body.messages.at(-1).content, /prompts/);
});
