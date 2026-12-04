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
  try { upstream = await fetch(url.href, { headers, redirect: 'manual', signal: AbortSignal.timeout(60000) }); }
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
