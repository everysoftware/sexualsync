import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeKvEnv } from './helpers.mjs';
import { createAppSessionToken } from '../../functions/api/_app_session.js';
import { onRequest } from '../../functions/api/admin/dashboard.js';
import { readLLMAdminStats } from '../../functions/api/_llm.js';

async function dashboard(overrides = {}) {
  const env = { ...makeKvEnv(), SELF_HOST_TARGET: 'node', APP_SESSION_SECRET: 'admin-status-test-secret-0123456789abcdef', SEXUALSYNC_ADMIN_EMAIL: 'owner@example.com', ...overrides };
  const token = await createAppSessionToken(env, { email: 'owner@example.com', provider: 'email' });
  const response = await onRequest({ env, request: new Request('https://app.example/api/admin/dashboard', { headers: { cookie: `sxs-session=${token}` } }) });
  assert.equal(response.status, 200);
  return response.json();
}

test('native filesystem admin status names the actual runtime and local mutation protection', async () => {
  const { systemStatus: { services } } = await dashboard();
  const byId = Object.fromEntries(services.map(service => [service.id, service]));
  assert.equal(byId.pages.label, 'Node.js server');
  assert.equal(byId.kv.label, 'Filesystem storage');
  assert.equal(byId.kv.status, 'ok');
  assert.equal(byId.state.status, 'ok');
  assert.match(byId.state.detail, /In-process/);
  assert.match(byId.supabase.detail, /Optional integration/);
  assert.match(byId.sentry.detail, /Optional/);
});

test('native Postgres status recognizes the active adapter and database locking', async () => {
  const { STORE } = makeKvEnv();
  STORE.backend = 'postgres';
  let lockProbed = false;
  STORE.withMutationLock = async (_keys, fn) => { lockProbed = true; return fn(); };
  const { systemStatus: { services } } = await dashboard({ STORE });
  assert.equal(services.find(s => s.id === 'kv').label, 'PostgreSQL');
  assert.match(services.find(s => s.id === 'state').detail, /PostgreSQL advisory locks/);
  assert.equal(lockProbed, true);
  assert.equal(services.find(s => s.id === 'supabase').status, 'disabled');
});

test('admin route availability includes sensitive opt-in, metering and caps, and parses false strings', async () => {
  const env = { ...makeKvEnv(), LLM_BASE_URL: 'https://provider.example/v1', LLM_API_KEY: 'test-key', LLM_ENABLED: '1', ...Object.fromEntries(['PROMPTS','PILE_NARRATION','REFINE','NARRATE','REACTION_SUGGESTIONS','GENTLE_NO','PUSH_BODIES'].map(name => [`LLM_ENABLE_${name}`, '1'])) };
  const available = async overrides => (await readLLMAdminStats({ ...env, ...overrides })).routes.filter(route => route.enabled).map(route => route.id);
  assert.deepEqual(await available({ LLM_SENSITIVE_CONTENT_ALLOWED: '0' }), ['prompts', 'push-bodies']);
  assert.equal((await available({ LLM_SENSITIVE_CONTENT_ALLOWED: 'true' })).length, 7);
  assert.deepEqual(await available({ LLM_ENABLED: 'false' }), []);
  assert.deepEqual(await available({ LLM_GLOBAL_PER_HOUR: '0' }), []);
  assert.deepEqual(await available({ STORE: null }), []);
  assert.ok(!(await available({ LLM_ENABLE_PROMPTS: '0' })).includes('prompts'));
});
