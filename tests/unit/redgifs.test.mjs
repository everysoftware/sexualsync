import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequestGet as redgifs } from "../../functions/api/redgifs.js";
import { redgifsCandidatesFromText } from "../../functions/api/_redgifs.js";
import { getStore } from "../../functions/api/_kv.js";
import { makeStateEnv } from "./helpers.mjs";

const call = (env, url) => redgifs({ request: new Request(url, { method: "GET" }), env });

// Seeding the server-side gif cache lets us exercise the endpoint (auth, id
// candidates, response shape) without reaching the RedGifs network.
async function seedGif(env, id, payload) {
  await getStore(env, "sexualsync-redgifs-cache").setJSON(`redgifs:v2:gif:${id}`, payload);
}

test("candidate extraction mirrors the shelf: handles watch/share paths, dashed slugs, bare ids", () => {
  // Standard watch URL → the one id.
  assert.deepEqual(redgifsCandidatesFromText("https://www.redgifs.com/watch/test123"), ["test123"]);
  // Share-button style path (any /<word>/<id>) still yields the id.
  assert.deepEqual(redgifsCandidatesFromText("https://www.redgifs.com/share/test123"), ["test123"]);
  // Dashed slug → tries the last segment, then the de-hyphenated whole.
  assert.deepEqual(redgifsCandidatesFromText("https://www.redgifs.com/watch/a-b-cee"), ["cee", "abcee"]);
  // A bare id pasted on its own.
  assert.deepEqual(redgifsCandidatesFromText("test123"), ["test123"]);
  // No RedGifs reference and not a bare token-ish string → nothing.
  assert.deepEqual(redgifsCandidatesFromText("https://example.com/x"), []);
});

test("resolves a RedGifs link (Share-button style) to direct video URLs", async () => {
  const env = makeStateEnv();
  env.ALLOW_LOCAL_PREVIEW = "1";
  await seedGif(env, "test123", {
    hd: "https://media.redgifs.com/Test123.mp4",
    sd: "",
    poster: "https://media.redgifs.com/Test123-poster.jpg",
  });
  // A full URL on a non-standard /share/ path must still resolve via candidates.
  const res = await call(env, "http://localhost/api/redgifs?url=" + encodeURIComponent("https://www.redgifs.com/share/test123"));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.hd, "https://media.redgifs.com/Test123.mp4");
  assert.equal(body.poster, "https://media.redgifs.com/Test123-poster.jpg");
});

test("a bare id still works (back-compat with ?id=)", async () => {
  const env = makeStateEnv();
  env.ALLOW_LOCAL_PREVIEW = "1";
  await seedGif(env, "test123", { hd: "https://media.redgifs.com/Test123.mp4", sd: "", poster: "" });
  const res = await call(env, "http://localhost/api/redgifs?id=Test123");
  assert.equal(res.status, 200);
  assert.equal((await res.json()).hd, "https://media.redgifs.com/Test123.mp4");
});

test("a request with no resolvable id is a 400", async () => {
  const env = makeStateEnv();
  env.ALLOW_LOCAL_PREVIEW = "1";
  const res = await call(env, "http://localhost/api/redgifs");
  assert.equal(res.status, 400);
});

test("an unauthenticated request is rejected", async () => {
  const env = makeStateEnv(); // no ALLOW_LOCAL_PREVIEW, no session
  const res = await call(env, "http://localhost/api/redgifs?id=test123");
  assert.ok(res.status === 401 || res.status === 403, `expected auth rejection, got ${res.status}`);
});

test("search preserves dimensions and caches every bounded result for preview range requests", async t => {
  const { redgifsSearch } = await import("../../functions/api/_redgifs.js");
  const env = makeStateEnv();
  t.mock.method(globalThis, "fetch", async url => new Response(JSON.stringify(String(url).includes('/auth/temporary') ? { token: 'test-token' } : {
    pages: 1, gifs: Array.from({ length: 24 }, (_, i) => ({ id: `clip${i}`, width: 160, height: 320, urls: { sd: `https://media.redgifs.com/clip${i}.mp4`, poster: `https://media.redgifs.com/clip${i}.jpg` } })),
  }), { headers: { 'content-type': 'application/json' } }));
  const result = await redgifsSearch(env, "neutral");
  const cachedLast = await getStore(env, 'sexualsync-redgifs-cache').get('redgifs:v2:gif:clip23', { type: 'json' });
  assert.ok(cachedLast, 'the second half of a search page must not re-resolve through the provider API');
  assert.equal(result.results[0].width, 160); assert.equal(result.results[0].height, 320);
});

test("server mode relays trusted poster images and off mode redirects instead", async t => {
  const { setMediaRelayEnabled } = await import('../../functions/api/_media_settings.js');
  const env = makeStateEnv(); env.ALLOW_LOCAL_PREVIEW = '1';
  await seedGif(env, 'test123', { sd: 'https://media.redgifs.com/test123.mp4', poster: 'https://media.redgifs.com/test123.jpg' });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { 'content-type': 'image/jpeg', 'content-length': '3' } }); });
  const response = await call(env, 'http://localhost/api/redgifs?action=poster&id=test123');
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  assert.equal((await response.arrayBuffer()).byteLength, 3); assert.equal(calls, 1);
  await setMediaRelayEnabled(env, false);
  const direct = await call(env, 'http://localhost/api/redgifs?action=poster&id=test123');
  assert.equal(direct.status, 307); assert.equal(direct.headers.get('location'), 'https://media.redgifs.com/test123.jpg'); assert.equal(calls, 1);
});
