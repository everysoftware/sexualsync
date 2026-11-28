// Adapt the existing OpenAI-compatible/Ollama requests to the OpenAI API.
export function isOpenAI(env) {
  try { return new URL(env.LLM_BASE_URL).hostname === "api.openai.com"; }
  catch { return false; }
}

export function openAIRequestBody(body, feature) {
  const { keep_alive, format, max_tokens, temperature, top_p, presence_penalty, frequency_penalty, ...request } = body;
  const reasoning = /^(gpt-[5-9]|o[134])/.test(String(body.model));
  request.store = false;
  request.max_completion_tokens = reasoning ? Math.max(2048, Number(max_tokens || 0) + 2048) : Number(max_tokens || 512);
  if (reasoning) request.reasoning_effort = "low";
  else Object.assign(request, { temperature, top_p, presence_penalty, frequency_penalty });

  if (feature === "prompts") {
    // This profile is a relationship conversation helper. The other provider's
    // erotic scenario instructions are not appropriate for this model.
    const russian = body.messages.some((message) => /Write every prompt in natural Russian/.test(message.content));
    request.messages = [
      { role: "system", content: `Write brief, respectful conversation questions for consenting adult couples about communication, affection, trust, boundaries, and mutual consent. Do not write erotic stories, graphic sexual descriptions, or pressure either partner. Each question is optional to answer. Write in ${russian ? "Russian" : "English"}. Return a JSON object with a prompts array of strings.` },
      ...body.messages.filter((message) => message.role !== "system"),
    ];
  }
  if (format === "json") {
    request.response_format = { type: "json_object" };
    request.messages = [...request.messages, { role: "user", content: 'Return JSON as {"prompts":["question", "question"]}.' }];
  }
  return request;
}
