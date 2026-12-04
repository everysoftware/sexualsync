import { expect, it, vi, afterEach } from "vitest";
afterEach(() => vi.useRealTimers());
import { createPreviewBudget, inlineVideoSource } from "../video-previews";
it("bounds simultaneous previews and grants released slots in order", () => {
 const reserve = createPreviewBudget(2); const started: number[] = [];
 const release1 = reserve(() => started.push(1));
 const release2 = reserve(() => started.push(2));
 const release3 = reserve(() => started.push(3));
 const release4 = reserve(() => started.push(4));
 expect(started).toEqual([1, 2]); release1(); expect(started).toEqual([1, 2, 3]);
 release1(); expect(started).toEqual([1, 2, 3]);
 release2(); expect(started).toEqual([1, 2, 3, 4]); release3(); release4();
});
it("never starts cancelled queued previews", () => {
 const reserve = createPreviewBudget(1); const started: number[] = [];
 const first = reserve(() => started.push(1));
 const cancelled = reserve(() => started.push(2));
 const third = reserve(() => started.push(3)); cancelled(); first(); expect(started).toEqual([1, 3]); third();
});
it("uses compact media on phones and falls back when a rendition is absent", () => {
 expect(inlineVideoSource({hd:"large",sd:"small"},true)).toBe("small");
 expect(inlineVideoSource({hd:"large",sd:"small"},false)).toBe("large");
 expect(inlineVideoSource({hd:"only"},true)).toBe("only");
 expect(inlineVideoSource({sd:"only"},false)).toBe("only");
});

it("rotates decoder slots so queued visible previews get a turn", () => {
 vi.useFakeTimers(); const reserve = createPreviewBudget(1, 1000); const started: number[] = []; const paused: number[] = [];
 const a = reserve(() => { started.push(1); }, () => { paused.push(1); });
 const b = reserve(() => { started.push(2); }, () => { paused.push(2); });
 expect(started).toEqual([1]); vi.advanceTimersByTime(1000); expect(started).toEqual([1,2]); expect(paused).toEqual([1]);
 vi.advanceTimersByTime(1000); expect(started).toEqual([1,2,1]); expect(paused).toEqual([1,2]);
 a(); b(); const stopped = [...started]; vi.advanceTimersByTime(5000); expect(started).toEqual(stopped);
});
