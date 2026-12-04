export function previewAspectRatio(media: { width?: number; height?: number }): number {
  const ratio = Number(media.width) / Number(media.height);
  return Number.isFinite(ratio) && ratio > 0 ? Math.max(0.4, Math.min(2.5, ratio)) : 1;
}
export function inlineVideoSource(media: { hd?: string; sd?: string }, compact: boolean): string {
  return compact ? media.sd || media.hd || "" : media.hd || media.sd || "";
}
