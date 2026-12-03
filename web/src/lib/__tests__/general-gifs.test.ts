import { expect, it } from "vitest";
import { generalGifSearchParams, generalGifRatingAllowed, safeGeneralGifUrl } from "../general-gifs";
it("accepts direct HTTPS GIPHY GIFs", () => {
 expect(safeGeneralGifUrl("https://media2.giphy.com/media/example/giphy.gif?x=1")).toBe("https://media2.giphy.com/media/example/giphy.gif?x=1");
});
it("rejects external URLs, insecure schemes and credentials", () => {
 for (const url of ["https://giphy.com.evil.example/media/a.gif", "http://media.giphy.com/media/a.gif", "https://user@media.giphy.com/media/a.gif", "javascript:alert(1)", "https://media.giphy.com/page.html"]) expect(safeGeneralGifUrl(url)).toBe("");
});

it("uses selected ratings and omits the filter for all ratings", () => {
 for (const rating of ["g", "pg", "pg-13", "r"]) expect(generalGifSearchParams("test", "cats & hugs", "ru", rating).get("rating")).toBe(rating);
 const all = generalGifSearchParams("test", "cats & hugs", "ru", "all");
 expect(all.has("rating")).toBe(false);
 expect(all.get("q")).toBe("cats & hugs");
 expect(generalGifSearchParams("test", "cats", "en", "invalid").get("rating")).toBe("g");
});

it("honors noncontiguous rating selections and rejects unknown ratings", () => {
 expect(generalGifRatingAllowed("g", ["g", "pg-13"])).toBe(true);
 expect(generalGifRatingAllowed("pg-13", ["g", "pg-13"])).toBe(true);
 expect(generalGifRatingAllowed("pg", ["g", "pg-13"])).toBe(false);
 expect(generalGifRatingAllowed("r", ["g", "pg-13"])).toBe(false);
 expect(generalGifRatingAllowed("g", [])).toBe(false);
 expect(generalGifRatingAllowed(undefined, ["g"])).toBe(false);
 expect(generalGifRatingAllowed("unknown", ["unknown"])).toBe(false);
});
