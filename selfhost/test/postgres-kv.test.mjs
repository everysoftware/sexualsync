import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import pg from 'pg';
import { createPostgresKvNamespace } from '../adapters/kv-postgres.mjs';
import { initializeSchema, importRows, readFsRows, readPgRows, summarizeRows, writeExport } from '../scripts/postgres-store.mjs';
import { mutateKey, mutateRecord } from '../../functions/api/_state.js';
import { getStore } from '../../functions/api/_kv.js';
const exec = promisify(execFile);

test('raw migration validates source envelopes and hashes value bytes plus exact TTL', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'sexualsync-pg-source-'));
  try {
    const rows = [{key:'name:кириллица',v:'opaque\nvalue',e:0}];
    const filename = path.join(dir,encodeURIComponent(rows[0].key));
    await writeFile(filename,JSON.stringify({v:rows[0].v,e:rows[0].e}));
    assert.deepEqual(await readFsRows(dir),rows);
    assert.notEqual(summarizeRows(rows).sha256,summarizeRows([{...rows[0],e:null}]).sha256);
    assert.notEqual(summarizeRows(rows).sha256,summarizeRows([{...rows[0],v:'opaque value'}]).sha256);
    await writeFile(filename,'{broken'); await assert.rejects(readFsRows(dir));
    await writeFile(filename,JSON.stringify({v:'opaque',e:undefined})); await assert.rejects(readFsRows(dir),/Missing/);
    await rm(filename); await writeFile(path.join(dir,'pending.tmp-123'),'incomplete');
    await assert.rejects(readFsRows(dir),/stop writers/);
    assert.throws(()=>summarizeRows([{key:'a',v:'x',e:null},{key:'a',v:'x',e:null}]),/Duplicate/);
    await assert.rejects(exec(process.execPath,['selfhost/scripts/postgres-store.mjs','import','--dryrun'],{cwd:path.resolve(import.meta.dirname,'../..')}), /Unknown or duplicate migration option/);
  } finally {await rm(dir,{recursive:true,force:true});}
});

test('native PostgreSQL preserves raw data and TTL, transactions, cross-process mutations and migration', { skip: !process.env.PG_KV_TEST_URL }, async () => {
  // Only uses a newly created disposable database; never truncates the caller's DB.
  const admin = new pg.Pool({ connectionString: process.env.PG_KV_TEST_URL });
  const db = `sexualsync_adapter_test_${process.pid}`;
  await admin.query(`CREATE DATABASE ${db}`);
  const url = new URL(process.env.PG_KV_TEST_URL); url.pathname = `/${db}`;
  const pool = new pg.Pool({ connectionString: url.href });
  const ns = createPostgresKvNamespace({ connectionString: url.href });
  const dir = await mkdtemp(path.join(tmpdir(), 'sexualsync-pg-'));
  try {
    await initializeSchema(pool); await ns.ready();
    const raw = ' {"encrypted":"opaque/кириллица😀"}\n';
    const rows = [{ key: 'opaque:key', v: raw, e: null }, { key: 'expired', v: 'kept', e: 1 }];
    for (const row of rows) await writeFile(path.join(dir, encodeURIComponent(row.key)), JSON.stringify({v:row.v,e:row.e}));
    assert.deepEqual(await readFsRows(dir), [...rows].sort((a,b) => a.key.localeCompare(b.key)));
    await importRows(pool, rows, { dryRun: true }); assert.equal((await readPgRows(pool)).length, 0);
    const first = await importRows(pool, rows); assert.equal(first.inserted, 2);
    assert.equal((await importRows(pool, rows)).inserted, 0);
    assert.equal(await ns.get('opaque:key'), raw); assert.equal(await ns.get('expired'), null);
    assert.equal((await readPgRows(pool)).find((r) => r.key === 'expired').e, 1);
    assert.deepEqual(summarizeRows(await readPgRows(pool)), summarizeRows(rows));
    await assert.rejects(importRows(pool, [{key:'a-new-key',v:'temporary',e:null}, {...rows[0],v:'conflict'}]), /collision/);
    assert.equal(await ns.get('a-new-key'), null);
    await assert.rejects(importRows(pool, [rows[0]]), /count\/hash/);
    const exported = path.join(dir,'snapshot'); await writeExport(exported, rows);
    await assert.rejects(writeExport(exported, rows), { code: 'EEXIST' });
    assert.equal(await ns.get('opaque:key','arrayBuffer').then((b) => Buffer.from(b).toString()), raw);
    assert.equal(await new Response(await ns.get('opaque:key','stream')).text(), raw);
    await ns.put('zero','exists'); await pool.query('UPDATE public.sexualsync_kv SET expires_at_ms=0 WHERE key=$1',['zero']); assert.equal(await ns.get('zero'),'exists');
    await ns.put('ttl', 'gone', {expirationTtl:0.01}); await new Promise((r) => setTimeout(r,25)); assert.equal(await ns.get('ttl'),null);
    for (let i=0;i<5;i++) await ns.put(`literal_%:${i}`, String(i));
    let cursor, listed=[];
    do { const page=await ns.list({prefix:'literal_%:',limit:2,cursor}); listed.push(...page.keys.map((k)=>k.name)); cursor=page.cursor; } while(cursor);
    assert.equal(listed.length,5); assert.equal(new Set(listed).size,5);
    await assert.rejects(ns.list({cursor:'bad'}), /cursor/);
    await assert.rejects(ns.withMutationLock('rollback',async()=>{ await ns.put('rollback','x'); throw new Error('test rollback'); }), /test rollback/);
    assert.equal(await ns.get('rollback'),null);
    const env={ STORE:ns,APP_SESSION_SECRET:'test-session-secret-at-least-thirty-two-chars',SELF_HOST_TARGET:'node' };
    const store='sexualsync-request-board';
    await mutateKey(env,store,'counter',()=>({value:{n:0}}));
    const worker = `import {createPostgresKvNamespace} from './selfhost/adapters/kv-postgres.mjs';
      import {mutateKey} from './functions/api/_state.js';
      const STORE=createPostgresKvNamespace({connectionString:process.env.TEST_DB_URL});
      const env={STORE,APP_SESSION_SECRET:'test-session-secret-at-least-thirty-two-chars',SELF_HOST_TARGET:'node'};
      try { await Promise.all(Array.from({length:15},()=>mutateKey(env,'sexualsync-request-board','counter',c=>({value:{n:c.n+1}})))); } finally {await STORE.close();}`;
    await Promise.all(Array.from({length:3},()=>exec(process.execPath,['--input-type=module','-e',worker],{cwd:path.resolve(import.meta.dirname,'../..'),env:{...process.env,TEST_DB_URL:url.href}})));
    assert.equal((await getStore(env,store).get('counter',{type:'json'})).n,45);
    assert.notEqual(await ns.get(`${store}:counter`),JSON.stringify({n:45}), 'raw STORE stays encrypted');
    await assert.rejects(mutateRecord(env,'record',store,['a','b'],()=>({values:{a:1,unexpected:2}})), /outside/);
    assert.equal(await ns.get(`${store}:a`), null);
    // Force the second record write to fail: the first must roll back too.
    await assert.rejects(mutateRecord(env,'record',store,['a','bad\0key'],()=>({values:{a:1,['bad\0key']:2}})));
    assert.equal(await ns.get(`${store}:a`), null);
    await mutateRecord(env,'record',store,['a','b'],()=>({values:{a:1,b:2}}));
    assert.equal(await getStore(env,store).get('a',{type:'json'}),1);
    await ns.delete('opaque:key'); assert.equal(await ns.get('opaque:key'),null);
  } finally {
    await ns.close(); await pool.end(); await admin.query(`DROP DATABASE ${db} WITH (FORCE)`); await admin.end(); await rm(dir,{recursive:true,force:true});
  }
});
