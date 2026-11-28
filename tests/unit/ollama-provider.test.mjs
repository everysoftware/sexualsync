import { test } from "node:test";
import assert from "node:assert/strict";
import { ollamaRequestBody } from "../../functions/api/_ollama.js";

test("local Ollama disables thinking explicitly and uses the compatible JSON field", () => {
  const source = { model: "qwen3.5:9b", messages: [{ role: "user", content: "Generate JSON" }], max_tokens: 1200, format: "json", keep_alive: "24h" };
  const body = ollamaRequestBody({ LLM_THINKING: "0" }, source, "prompts");
  assert.equal(body.reasoning_effort, "none");
  assert.deepEqual(body.response_format, { type: "json_object" });
  assert.equal(body.max_tokens, 4096);
  assert.equal("format" in body, false);
  assert.equal("keep_alive" in body, false);
  assert.equal(source.max_tokens, 1200);
});

test("relationship profile retains Russian output and excludes old scenario instructions", () => {
  const body = ollamaRequestBody({ LLM_PROMPT_PROFILE: "relationship" }, { messages: [{ role: "system", content: "OLD_SCENARIO. Write every prompt in natural Russian." }, { role: "user", content: "Generate 30 prompts" }] }, "prompts");
  assert.match(body.messages[0].content, /Russian/);
  assert.match(body.messages[0].content, /mutual consent/);
  assert.ok(!JSON.stringify(body).includes("OLD_SCENARIO"));
  assert.equal(body.reasoning_effort, undefined);
});

test("prompt batches constrain the exact requested count in the JSON schema", () => {
  const body = ollamaRequestBody({}, { format: "json", messages: [{ role: "user", content: "Generate 30 prompts. JSON array only." }] }, "prompts");
  const schema = body.response_format.json_schema.schema;
  assert.equal(schema.properties.prompts.minItems, 30);
  assert.equal(schema.properties.prompts.maxItems, 30);
  assert.equal(schema.properties.prompts.items.maxLength, 140);
});
