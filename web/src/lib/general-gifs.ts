/** Only direct GIPHY GIF URLs; never arbitrary HTML, frames or external schemes. */
export function safeGeneralGifUrl(value: string): string {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password && !u.port
      && /^media[0-9]*\.giphy\.com$/.test(u.hostname)
      && u.pathname.startsWith("/media/") && /\.gif$/i.test(u.pathname) ? u.href : "";
  } catch { return ""; }
}
