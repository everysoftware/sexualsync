import { expect, it, vi, afterEach } from "vitest";
import { createPreviewBudget, inlineVideoSource, previewAspectRatio } from "../video-previews";
afterEach(() => vi.useRealTimers());
it("bounds simultaneous previews and grants released slots in order", async () => {
 const reserve = createPreviewBudget(2); const started: number[] = [];
 const releases = [1,2,3,4].map(n => reserve(() => started.push(n)));
 await Promise.resolve(); expect(started).toEqual([1,2]);
 releases[0](); await Promise.resolve(); expect(started).toEqual([1,2,3]);
 releases[0](); releases[1](); await Promise.resolve(); expect(started).toEqual([1,2,3,4]);
 releases.forEach(release => release());
});
it("does not start queued work while a whole gallery is being closed", async () => {
 const reserve = createPreviewBudget(1); const started: number[] = [];
 const releases = [1,2,3].map(n => reserve(() => started.push(n)));
 await Promise.resolve(); expect(started).toEqual([1]);
 releases.forEach(release => release()); await Promise.resolve(); expect(started).toEqual([1]);
});
it("does not restart a visible clip on a periodic rotation timer", async () => {
 vi.useFakeTimers(); const reserve = createPreviewBudget(1); const started: number[] = [];
 const a = reserve(() => started.push(1)), b = reserve(() => started.push(2));
 await vi.runAllTicks(); await Promise.resolve(); expect(started).toEqual([1]);
 await vi.advanceTimersByTimeAsync(30000); expect(started).toEqual([1]);
 a(); await vi.runAllTicks(); await Promise.resolve(); expect(started).toEqual([1,2]); b();
});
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
