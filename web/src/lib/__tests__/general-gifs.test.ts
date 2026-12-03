import { expect, it } from "vitest";
import { safeGeneralGifUrl } from "../general-gifs";
it("accepts direct HTTPS GIPHY GIFs", () => {
 expect(safeGeneralGifUrl("https://media2.giphy.com/media/example/giphy.gif?x=1")).toBe("https://media2.giphy.com/media/example/giphy.gif?x=1");
});
it("rejects external URLs, insecure schemes and credentials", () => {
 for (const url of ["https://giphy.com.evil.example/media/a.gif", "http://media.giphy.com/media/a.gif", "https://user@media.giphy.com/media/a.gif", "javascript:alert(1)", "https://media.giphy.com/page.html"]) expect(safeGeneralGifUrl(url)).toBe("");
});
