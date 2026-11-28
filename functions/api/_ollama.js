import { relationshipPromptMessages } from "./_relationship_prompts.js";

export function ollamaRequestBody(env, body, feature) {
  const { format, keep_alive, ...request } = body;
  if (env.LLM_THINKING === "0") request.reasoning_effort = "none";
  if (feature === "prompts" && env.LLM_PROMPT_PROFILE === "relationship") {
    request.messages = relationshipPromptMessages(body.messages);
  }
  if (format === "json") {
    request.response_format = { type: "json_object" };
    const count = body.messages.map(message => message.content).join("\n").match(/Generate (\d+) prompts/i);
    if (feature === "prompts" && count) {
      const size = Math.max(1, Math.min(30, Number(count[1])));
      request.response_format = { type: "json_schema", json_schema: {
        name: "prompt_batch", strict: true,
        schema: { type: "object", properties: { prompts: { type: "array", minItems: size, maxItems: size, items: { type: "string", minLength: 12, maxLength: 140 } } }, required: ["prompts"], additionalProperties: false },
      } };
    }
    request.max_tokens = Math.max(Number(body.max_tokens) || 0, 4096);
    request.messages = [...request.messages, { role: "user", content: 'Return JSON as {"prompts":["question", "question"]}.' }];
  }
  return request;
}
