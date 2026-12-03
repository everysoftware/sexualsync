/** Budget decoder/network work across a scrollable preview gallery. */
export function createPreviewBudget(limit = 4) {
  let active = 0;
  const waiting: { start: () => void; active: boolean; cancelled: boolean }[] = [];
  function drain() {
    while (active < limit && waiting.length) {
      const job = waiting.shift()!;
      if (job.cancelled) continue;
      job.active = true; active += 1; job.start();
    }
  }
  return (start: () => void) => {
    const job = { start, active: false, cancelled: false };
    waiting.push(job); drain();
    return () => {
      if (job.cancelled) return;
      job.cancelled = true;
      if (job.active) active -= 1;
      else { const index = waiting.indexOf(job); if (index >= 0) waiting.splice(index, 1); }
      drain();
    };
  };
}
export const reservePreview = createPreviewBudget(4);

export function inlineVideoSource(media: { hd?: string; sd?: string }, compact: boolean): string {
  return compact ? media.sd || media.hd || "" : media.hd || media.sd || "";
}
