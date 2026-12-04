import { expect, it } from "vitest";
import { providerEmbedUrl } from "../provider-embed";
it("uses only the provider embed with autoplay muted", () => {
  expect(providerEmbedUrl("NeutralClip")).toBe("https://www.redgifs.com/ifr/neutralclip?autoplay=1&muted=1");
});
it("rejects URLs and ids that could inject paths or parameters", () => {
  for (const id of ["", "../clip", "clip?token=secret", "clip#fragment", "https://example.com", "clip/other", "clip\" onload=evil"]) expect(providerEmbedUrl(id)).toBe("");
});
