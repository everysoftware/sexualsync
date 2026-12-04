// A browser-only recovery path for native cross-origin media/range failures.
// Fetching the complete small clip avoids Safari's stalled range loader. Never
// route these bytes through our API; reject oversized clips before buffering.
const MAX_BYTES = 12 * 1024 * 1024;
export async function fetchDirectVideo(url: string, signal: AbortSignal): Promise<Blob> {
  const target = new URL(url);
  if (target.protocol !== "https:" || target.hostname !== "media.redgifs.com" || target.port || target.username || target.password) throw new Error("Invalid media host");
  const response = await fetch(url, { signal, mode: "cors", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" });
  if (!response.ok || !response.body || !/^video\/mp4(?:;|$)/i.test(response.headers.get("content-type") || "")) { await response.body?.cancel(); throw new Error(response.ok ? "direct-format" : `direct-http-${response.status}`); }
  if (Number(response.headers.get("content-length")) > MAX_BYTES) { await response.body.cancel(); throw new Error("Media too large"); }
  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) throw new Error("Media too large");
      chunks.push(value as BlobPart);
    }
    if (!size) throw new Error("Empty media");
    return new Blob(chunks, { type: "video/mp4" });
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

export function recoverDirectVideo(video: HTMLVideoElement, sources: string[], callbacks: { loading: () => void; failed: (error?: unknown) => void; diagnostic?: (stage: string) => void }) {
  const controller = new AbortController();
  let stopped = false;
  let attempted = false;
  let objectUrl = "";
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const playing = () => { clearTimeout(timer); };
  async function recover() {
    if (stopped || attempted) return;
    attempted = true; clearTimeout(timer); callbacks.loading(); callbacks.diagnostic?.("direct-fetch-start");
    video.pause(); video.removeAttribute("src"); video.load();
    deadline = setTimeout(() => controller.abort(), 20000);
    try {
      let blob: Blob | undefined;
      let lastError: unknown;
      for (const source of [...new Set(sources.filter(Boolean))]) {
        try { blob = await fetchDirectVideo(source, controller.signal); break; }
        catch (error) { lastError = error; if (controller.signal.aborted) break; }
      }
      if (stopped) return;
      if (!blob) {
        const reason = controller.signal.aborted ? "direct-timeout" : lastError instanceof TypeError ? "direct-network-or-cors" : lastError instanceof Error && /^direct-http-\d+$/.test(lastError.message) ? lastError.message : lastError instanceof Error && lastError.message === "Media too large" ? "direct-size-limit" : "direct-download-failed";
        callbacks.diagnostic?.(reason); callbacks.failed(lastError); return;
      }
      callbacks.diagnostic?.("direct-local-ready");
      objectUrl = URL.createObjectURL(blob);
      video.muted = true; video.defaultMuted = true;
      video.src = objectUrl; video.load();
      await video.play();
    } catch (error) { if (!stopped) callbacks.failed(error); }
    finally { clearTimeout(deadline); }
  }
  const error = () => { if (!video.getAttribute("src")) return; if (attempted) callbacks.failed(); else void recover(); };
  const waiting = () => {
    if (attempted || stopped) return;
    clearTimeout(timer);
    timer = setTimeout(() => { if (video.paused && video.readyState >= 2) return; void recover(); }, 4000);
  };
  video.addEventListener("playing", playing);
  video.addEventListener("error", error);
  video.addEventListener("waiting", waiting);
  video.addEventListener("stalled", waiting);
  waiting();
  return () => {
    stopped = true; controller.abort(); clearTimeout(timer); clearTimeout(deadline);
    video.removeEventListener("playing", playing); video.removeEventListener("error", error);
    video.removeEventListener("waiting", waiting); video.removeEventListener("stalled", waiting);
    if (objectUrl) {
      if (video.getAttribute("src") === objectUrl) { video.pause(); video.removeAttribute("src"); video.load(); }
      URL.revokeObjectURL(objectUrl);
    }
  };
}
