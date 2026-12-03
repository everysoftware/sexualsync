import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync, writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const current = 'a'.repeat(40);
const older = 'b'.repeat(40);
function deploy(sha, automatic = true, lookupFails = false, mainChanges = false) {
  const dir = mkdtempSync(join(tmpdir(), 'sexualsync-deploy-'));
  try {
    mkdirSync(join(dir, 'bin'));
    copyFileSync(new URL('../../deploy/update.sh', import.meta.url), join(dir, 'update.sh'));
    writeFileSync(join(dir, '.env.deploy'), `SEXUALSYNC_IMAGE=ghcr.io/everysoftware/sexualsync:sha-${current}\n`);
    for (const [name, script] of Object.entries({
      flock: 'exit 0',
      curl: lookupFails ? 'exit 22' : mainChanges ? `if [ -f "$DEPLOY_CALLS" ]; then printf '%s' '{"object":{"sha":"${older}"}}'; else printf '%s' '{"object":{"sha":"${current}"}}'; fi` : `printf '%s' '{"object":{"sha":"${current}"}}'`,
      docker: 'echo "$*" >> "$DEPLOY_CALLS"\ncase "$*" in *"ps --all --quiet"*) echo container;; inspect*) echo healthy;; esac',
    })) writeFileSync(join(dir, 'bin', name), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
    const result = spawnSync('bash', [join(dir, 'update.sh'), `ghcr.io/everysoftware/sexualsync:sha-${sha}`, ...(automatic ? ['--current-main'] : [])], {
      encoding: 'utf8', env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, DEPLOY_CALLS: join(dir, 'calls') },
    });
    let calls = '';
    try { calls = readFileSync(join(dir, 'calls'), 'utf8'); } catch {}
    return { ...result, calls, env: readFileSync(join(dir, '.env.deploy'), 'utf8') };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('delayed automatic deployment cannot replace current main with an older image', () => {
  const result = deploy(older);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.calls, '');
  assert.match(result.env, new RegExp(current));
  assert.match(result.stdout, /Skipping/);
});
test('automatic deployment fails closed when current main cannot be verified', () => {
  const result = deploy(older, true, true);
  assert.notEqual(result.status, 0);
  assert.equal(result.calls, '');
});
test('automatic current main deployment proceeds', () => {
  const result = deploy(current);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.calls, /up --detach/);
});
test('operator can still deliberately deploy a pinned older image', () => {
  const result = deploy(older, false);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.env, new RegExp(older));
  assert.match(result.calls, /up --detach/);
});

test('main advancing while an image pulls skips replacing the running service', () => {
  const result = deploy(current, true, false, true);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.calls, /pull sexualsync/);
  assert.doesNotMatch(result.calls, /up --detach/);
  assert.match(result.stdout, /Skipping/);
});
