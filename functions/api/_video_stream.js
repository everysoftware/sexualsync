// Stream only server-resolved provider media; never accept arbitrary client URLs.
export async function streamProviderVideo(request, direct, quality = 'sd') {
  const source = quality === 'hd' ? direct.hd || direct.sd : direct.sd || direct.hd;
  let url;
  try { url = new URL(source); } catch { return new Response('Media unavailable', { status: 502 }); }
  if (url.protocol !== 'https:' || url.hostname !== 'media.redgifs.com' || url.username || url.password || url.port) return new Response('Media unavailable', { status: 502 });
  const range = request.headers.get('range');
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return new Response('Invalid range', { status: 400 });
  const headers = { 'accept-encoding': 'identity' };
  if (range) headers.Range = range;
  if (request.headers.has('if-range')) headers['If-Range'] = request.headers.get('if-range');
  let upstream;
  try { upstream = await fetch(url.href, { headers, redirect: 'manual', signal: AbortSignal.any([request.signal, AbortSignal.timeout(60000)]) }); }
  catch { return new Response('Media unavailable', { status: 502 }); }
  const responseHeaders = new Headers({ 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' });
  if (upstream.status === 416) {
    if (upstream.headers.has('content-range')) responseHeaders.set('content-range', upstream.headers.get('content-range'));
    await upstream.body?.cancel(); return new Response(null, { status: 416, headers: responseHeaders });
  }
  if (![200,206].includes(upstream.status) || !/^video\/mp4(?:;|$)/i.test(upstream.headers.get('content-type') || '')) {
    await upstream.body?.cancel(); return new Response('Media unavailable', { status: 502 });
  }
  for (const name of ['content-type','content-length','content-range','accept-ranges','etag','last-modified']) {
    if (upstream.headers.has(name)) responseHeaders.set(name, upstream.headers.get(name));
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

// Posters use the same authenticated transport as video on phones. Bound their
// size and accept only raster formats; never serve provider HTML/SVG as our page.
export async function streamProviderPoster(request, direct) {
  let url;
  try { url = new URL(direct.poster); } catch { return new Response('Poster unavailable', { status: 502 }); }
  if (url.protocol !== 'https:' || url.hostname !== 'media.redgifs.com' || url.username || url.password || url.port) return new Response('Poster unavailable', { status: 502 });
  let upstream;
  try { upstream = await fetch(url.href, { headers: { 'accept-encoding': 'identity' }, redirect: 'manual', signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]) }); }
  catch { return new Response('Poster unavailable', { status: 502 }); }
  const type = upstream.headers.get('content-type') || '';
  const limit = 1024 * 1024;
  if (!upstream.ok || !upstream.body || !/^image\/(?:jpeg|png|webp)(?:;|$)/i.test(type) || Number(upstream.headers.get('content-length')) > limit) {
    await upstream.body?.cancel(); return new Response('Poster unavailable', { status: 502 });
  }
  const reader = upstream.body.getReader(), chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      total += value.byteLength; if (total > limit) throw new Error('Poster too large');
      chunks.push(value);
    }
    if (!total) throw new Error('Empty poster');
    const bytes = new Uint8Array(total); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return new Response(bytes, { headers: { 'content-type': type, 'content-length': String(total), 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  } catch { return new Response('Poster unavailable', { status: 502 }); }
  finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}
