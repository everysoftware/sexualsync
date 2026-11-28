export function relationshipPromptMessages(messages) {
  const russian = messages.some((message) => /Write every prompt in natural Russian/.test(message.content));
  return [
    { role: "system", content: `Write brief, respectful conversation questions for consenting adult couples about communication, affection, trust, boundaries, and mutual consent. Do not write erotic stories, graphic sexual descriptions, or pressure either partner. Each question is optional to answer. Each question must be one sentence, under 18 words and at most 140 characters. Return exactly the requested number of distinct questions. Write in ${russian ? "Russian" : "English"}. Return a JSON object with a prompts array of strings.` },
    ...messages.filter((message) => message.role !== "system"),
  ];
}
