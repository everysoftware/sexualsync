/** Budget decoder/network work; rotate visible previews instead of starving the queue. */
export function createPreviewBudget(limit = 4, leaseMs = 8000) {
  let active = 0;
  type Job = { start: () => void; pause: () => void; active: boolean; cancelled: boolean; timer?: ReturnType<typeof setTimeout> };
  const waiting: Job[] = [];
  function lease(job: Job) {
    job.timer = setTimeout(() => {
      if (job.cancelled) return;
      if (waiting.length) {
        job.pause(); job.active = false; active -= 1;
        waiting.push(job); drain();
      } else lease(job);
    }, leaseMs);
  }
  function drain() {
    while (active < limit && waiting.length) {
      const job = waiting.shift()!;
      if (job.cancelled) continue;
      job.active = true; active += 1; job.start(); lease(job);
    }
  }
  return (start: () => void, pause: () => void = () => {}) => {
    const job: Job = { start, pause, active: false, cancelled: false };
    waiting.push(job); drain();
    return () => {
      if (job.cancelled) return;
      job.cancelled = true; clearTimeout(job.timer);
      if (job.active) active -= 1;
      else { const index = waiting.indexOf(job); if (index >= 0) waiting.splice(index, 1); }
      drain();
    };
  };
}
export const reservePreview = createPreviewBudget(4);
// Give direct recovery time to finish, with at most two buffered tiles.
export const reserveDirectPreview = createPreviewBudget(2, 30000);
export function inlineVideoSource(media: { hd?: string; sd?: string }, compact: boolean): string {
  return compact ? media.sd || media.hd || "" : media.hd || media.sd || "";
}
