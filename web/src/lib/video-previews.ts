/** Limit active media decoders. Visible clips keep their slot until released. */
export function createPreviewBudget(limit = 4) {
  let active = 0;
  let scheduled = false;
  const waiting: { start: () => void; active: boolean; cancelled: boolean }[] = [];
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    // Coalesce React cleanups: closing a whole picker must not start queued
    // downloads between individual tile unmounts.
    queueMicrotask(() => {
      scheduled = false;
      while (active < limit && waiting.length) {
        const job = waiting.shift()!;
        if (job.cancelled) continue;
        job.active = true; active += 1; job.start();
      }
    });
  }
  return (start: () => void) => {
    const job = { start, active: false, cancelled: false };
    waiting.push(job); schedule();
    return () => {
      if (job.cancelled) return;
      job.cancelled = true;
      if (job.active) active -= 1;
      else { const index = waiting.indexOf(job); if (index >= 0) waiting.splice(index, 1); }
      schedule();
    };
  };
}
export const reservePreview = createPreviewBudget(4);
export function previewAspectRatio(media: { width?: number; height?: number }): number {
  const ratio = Number(media.width) / Number(media.height);
  return Number.isFinite(ratio) && ratio > 0 ? Math.max(0.4, Math.min(2.5, ratio)) : 1;
}
export function inlineVideoSource(media: { hd?: string; sd?: string }, compact: boolean): string {
  return compact ? media.sd || media.hd || "" : media.hd || media.sd || "";
}
