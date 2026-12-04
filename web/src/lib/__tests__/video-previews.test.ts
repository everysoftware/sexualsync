import { expect, it } from "vitest";
import { inlineVideoSource, previewAspectRatio } from "../video-previews";

it("uses safe stable aspect ratios before media metadata arrives", () => {
 expect(previewAspectRatio({width:320,height:160})).toBe(2);
 expect(previewAspectRatio({width:160,height:320})).toBe(0.5);
 for(const media of [{},{width:0,height:1},{width:1,height:0},{width:Infinity,height:1}]) expect(previewAspectRatio(media)).toBe(1);
});
it("uses compact media on phones and falls back when a rendition is absent", () => {
 expect(inlineVideoSource({hd:"large",sd:"small"},true)).toBe("small");
 expect(inlineVideoSource({hd:"large",sd:"small"},false)).toBe("large");
 expect(inlineVideoSource({hd:"only"},true)).toBe("only");
 expect(inlineVideoSource({sd:"only"},false)).toBe("only");
});
