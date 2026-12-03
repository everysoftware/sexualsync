/** Only direct GIPHY GIF URLs; never arbitrary HTML, frames or external schemes. */
export function safeGeneralGifUrl(value: string): string {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password && !u.port
      && /^media[0-9]*\.giphy\.com$/.test(u.hostname)
      && u.pathname.startsWith("/media/") && /\.gif$/i.test(u.pathname) ? u.href : "";
  } catch { return ""; }
}

export function generalGifSearchParams(key: string, query: string, language: string, rating: string): URLSearchParams {
  const params = new URLSearchParams({ api_key: key, q: query, limit: "20", lang: language });
  if (rating !== "all") params.set("rating", ["g", "pg", "pg-13", "r"].includes(rating) ? rating : "g");
  return params;
}

/** GIPHY's API ceiling is followed by exact client-side rating selection. */
export function generalGifRatingAllowed(rating: string | undefined, selected: readonly string[]): boolean {
  return ["g", "pg", "pg-13", "r"].includes(rating || "") && selected.includes(rating!);
}
