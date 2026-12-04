import { afterEach, expect, it, vi } from "vitest";
import { fetchDirectVideo, recoverDirectVideo } from "../direct-video";
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });
const url = "https://media.redgifs.com/Neutral.mp4";
it("loads an MP4 directly without credentials or application relay", async () => {
  const fetcher = vi.fn(async () => new Response(new Uint8Array([0, 1, 2]), { headers: { "content-type": "video/mp4" } }));
  vi.stubGlobal("fetch", fetcher);
  expect((await fetchDirectVideo(url, new AbortController().signal)).size).toBe(3);
  expect(fetcher).toHaveBeenCalledWith(url, expect.objectContaining({ mode: "cors", credentials: "omit", redirect: "error" }));
});
it("rejects unexpected hosts, HTML and oversized responses", async () => {
  const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
  await expect(fetchDirectVideo("https://example.com/a.mp4", new AbortController().signal)).rejects.toThrow();
  expect(fetcher).not.toHaveBeenCalled();
  for (const headers of [{ "content-type": "text/html" }, { "content-type": "video/mp4", "content-length": "13000000" }]) {
    fetcher.mockResolvedValueOnce(new Response("bad", { headers: headers as Record<string, string> }));
    await expect(fetchDirectVideo(url, new AbortController().signal)).rejects.toThrow();
  }
});
it("enforces the size cap even when content length is absent", async () => {
  const cancel = vi.fn();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(13 * 1024 * 1024)); }, cancel }), { headers: { "content-type": "video/mp4" } })));
  await expect(fetchDirectVideo(url, new AbortController().signal)).rejects.toThrow("Media too large");
  expect(cancel).toHaveBeenCalled();
});
function videoFixture() {
  const target = new EventTarget();
  const fixture = Object.assign(target, { src: url, muted: false, defaultMuted: false, paused: false, readyState: 1,
    play: vi.fn(async () => {}), pause: vi.fn(), load: vi.fn(),
    getAttribute: () => fixture.src, removeAttribute: () => { fixture.src = ""; },
  });
  return fixture;
}
let targetVideo: ReturnType<typeof videoFixture>;
it("recovers a metadata-only stall once and releases its local blob", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn(async () => new Response("clip", { headers: { "content-type": "video/mp4" } })));
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:local");
  const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  targetVideo = videoFixture();
  const failed = vi.fn(); const cleanup = recoverDirectVideo(targetVideo as unknown as HTMLVideoElement, [url], { loading: vi.fn(), failed });
  await vi.advanceTimersByTimeAsync(4100);
  expect(targetVideo.src).toBe("blob:local"); expect(targetVideo.play).toHaveBeenCalledOnce();
  targetVideo.dispatchEvent(new Event("stalled")); await vi.advanceTimersByTimeAsync(5000);
  expect(fetch).toHaveBeenCalledOnce(); expect(failed).not.toHaveBeenCalled();
  cleanup(); expect(revoke).toHaveBeenCalledWith("blob:local"); expect(targetVideo.src).toBe("");
});
it("cancels a pending direct download when the tile leaves the viewport", async () => {
  vi.useFakeTimers(); let signal: AbortSignal | undefined;
  vi.stubGlobal("fetch", vi.fn((_url, init) => { signal = init.signal; return new Promise(() => {}); }));
  targetVideo = videoFixture();
  const cleanup = recoverDirectVideo(targetVideo as unknown as HTMLVideoElement, [url], { loading: vi.fn(), failed: vi.fn() });
  await vi.advanceTimersByTimeAsync(4100); cleanup(); expect(signal?.aborted).toBe(true);
});
