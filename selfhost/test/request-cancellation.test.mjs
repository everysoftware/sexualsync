import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createSelfHostServer } from '../server.mjs';

test('real HTTP disconnect cancels pending work without aborting completed responses', { timeout: 5000 }, async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sexualsync-cancellation-'));
  const instance = await createSelfHostServer({ host: '127.0.0.1', dataDir, envOverrides: { APP_SESSION_SECRET: 'selfhost-request-cancellation-secret-0001' } });
  try {
    await new Promise(resolve => instance.server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${instance.server.address().port}`;
    let normalSignal;
    instance.pipeline.handle = async request => { normalSignal = request.signal; return { response: new Response('ok'), pending: [] }; };
    assert.equal(await (await fetch(base + '/complete')).text(), 'ok');
    await new Promise(resolve => setImmediate(resolve)); assert.equal(normalSignal.aborted, false);
    let start;
    const started = new Promise(resolve => { start = resolve; });
    instance.pipeline.handle = async request => {
      start(request.signal);
      await new Promise(resolve => request.signal.addEventListener('abort', resolve, { once: true }));
      return { response: new Response('cancelled'), pending: [] };
    };
    const client = http.get(base + '/pending'); client.on('error', () => {});
    const signal = await started;
    const cancelled = new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }));
    client.destroy();
    await Promise.race([cancelled, new Promise((_resolve, reject) => { const timer = setTimeout(() => reject(new Error('Disconnect did not cancel pending request')), 1000); timer.unref(); })]);
    assert.equal(signal.aborted, true);
  } finally {
    instance.server.closeAllConnections(); await new Promise(resolve => instance.server.close(resolve));
    await instance.env.STORE.close?.(); await fs.rm(dataDir, { recursive: true, force: true });
  }
});
