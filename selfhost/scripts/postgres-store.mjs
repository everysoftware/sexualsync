// Run only against an explicitly selected DATABASE_URL. Stop the application
// before importing/exporting; no application secret is needed or read here.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { POSTGRES_KV_SCHEMA, POSTGRES_KV_TABLE } from '../adapters/kv-postgres.mjs';

function validate(rows) {
  const seen = new Set();
  for (const row of rows) {
    if (!row || typeof row.key !== 'string' || typeof row.v !== 'string'
      || !(row.e === null || (Number.isSafeInteger(row.e) && row.e >= 0))) throw new Error('Invalid raw KV envelope');
    if (seen.has(row.key)) throw new Error('Duplicate raw KV key');
    seen.add(row.key);
  }
  return rows.sort((a,b) => Buffer.compare(Buffer.from(a.key), Buffer.from(b.key)));
}
export function summarizeRows(input) {
  const rows = validate([...input]);
  const hash = createHash('sha256');
  for (const row of rows) hash.update(JSON.stringify([row.key, row.v, row.e]) + '\n');
  return { count: rows.length, sha256: hash.digest('hex') };
}
export async function readFsRows(dir) {
  const rows = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    // Never import a partial live writer file; require a quiesced source.
    if (!entry.isFile() || entry.name.includes('.tmp-')) throw new Error('Source KV directory contains temporary or non-file entries; stop writers and inspect it');
    const key = decodeURIComponent(entry.name);
    if (encodeURIComponent(key) !== entry.name) throw new Error('Noncanonical KV filename');
    const envelope = JSON.parse(await fs.readFile(path.join(dir, entry.name), 'utf8'));
    if (!Object.hasOwn(envelope, 'v') || !Object.hasOwn(envelope, 'e')) throw new Error('Missing KV envelope fields');
    rows.push({ key, v: envelope.v, e: envelope.e });
  }
  return validate(rows);
}
export async function readPgRows(client) {
  const { rows } = await client.query(`SELECT key,value,expires_at_ms FROM ${POSTGRES_KV_TABLE} ORDER BY key COLLATE "C"`);
  return validate(rows.map(({ key, value, expires_at_ms }) => ({ key, v: value, e: expires_at_ms === null ? null : Number(expires_at_ms) })));
}
export async function initializeSchema(pool) {
  const client = await pool.connect();
  try { await client.query('BEGIN'); await client.query(POSTGRES_KV_SCHEMA); await client.query('COMMIT'); }
  catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
  finally { client.release(); }
}
export async function importRows(pool, input, { dryRun = false } = {}) {
  const rows = validate([...input]);
  const expected = summarizeRows(rows);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Coordinates imports and all normal INSERT/UPDATE/DELETE operations.
    await client.query(`LOCK TABLE ${POSTGRES_KV_TABLE} IN EXCLUSIVE MODE`);
    const existing = new Map((await readPgRows(client)).map((row) => [row.key, row]));
    for (const row of rows) {
      const prior = existing.get(row.key);
      if (prior && (prior.v !== row.v || prior.e !== row.e)) throw new Error('Import collision: existing PostgreSQL value/TTL differs; transaction aborted');
      if (!prior) await client.query(`INSERT INTO ${POSTGRES_KV_TABLE}(key,value,expires_at_ms) VALUES($1,$2,$3)`, [row.key, row.v, row.e]);
    }
    const actual = summarizeRows(await readPgRows(client));
    if (actual.count !== expected.count || actual.sha256 !== expected.sha256) throw new Error('Full destination count/hash differs from source; transaction aborted');
    await client.query(dryRun ? 'ROLLBACK' : 'COMMIT');
    return { ...actual, dryRun, inserted: rows.filter((row) => !existing.has(row.key)).length };
  } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
  finally { client.release(); }
}
export async function writeExport(file, rows) {
  const summary = summarizeRows(rows);
  await fs.writeFile(file, JSON.stringify({ format: 'sexualsync-raw-kv-v1', ...summary, rows }) + '\n', { mode: 0o600, flag: 'wx' });
  return summary;
}
async function readExport(file) {
  const data = JSON.parse(await fs.readFile(file, 'utf8'));
  if (data.format !== 'sexualsync-raw-kv-v1' || !Array.isArray(data.rows)) throw new Error('Invalid export format');
  const actual = summarizeRows(data.rows);
  if (actual.count !== data.count || actual.sha256 !== data.sha256) throw new Error('Export count/hash mismatch');
  return data.rows;
}
async function main() {
  const args = process.argv.slice(2);
  const command = args.shift();
  const parsed = new Map();
  const allowed = {
    'init': [], 'inspect-fs': ['--from-dir'],
    'import': ['--from-dir','--from-file','--dry-run'],
    'export': ['--out'], 'verify': ['--from-dir','--from-file']
  }[command] || [];
  for (let i=0;i<args.length;i++) {
    const name=args[i];
    if (!allowed.includes(name) || parsed.has(name)) throw new Error('Unknown or duplicate migration option');
    if (name === '--dry-run') parsed.set(name,true);
    else {
      const value=args[++i];
      if (!value || value.startsWith('--')) throw new Error('Missing migration option value');
      parsed.set(name,value);
    }
  }
  const option = (name) => parsed.get(name);
  const dir = option('--from-dir'), file = option('--from-file');
  if (command === 'inspect-fs') { if (!dir) throw new Error('--from-dir required'); console.log(JSON.stringify(summarizeRows(await readFsRows(dir)))); return; }
  if (!['init','import','export','verify'].includes(command)) throw new Error('Usage: postgres-store.mjs init|inspect-fs|import|export|verify [--from-dir KV_DIR|--from-file SNAPSHOT] [--out NEW_FILE] [--dry-run]');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL required');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
  try {
    if (command === 'init') { await initializeSchema(pool); console.log(JSON.stringify({ initialized: true })); return; }
    if (command === 'export') {
      const out = option('--out'); if (!out) throw new Error('--out required');
      const client = await pool.connect();
      try {
        await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
        const rows = await readPgRows(client);
        const result = await writeExport(out, rows);
        await client.query('COMMIT');
        console.log(JSON.stringify(result));
      } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
      finally { client.release(); }
      return;
    }
    if (!!dir === !!file) throw new Error('Supply exactly one --from-dir or --from-file');
    const rows = dir ? await readFsRows(dir) : await readExport(file);
    if (command === 'import') console.log(JSON.stringify(await importRows(pool, rows, { dryRun: parsed.has('--dry-run') })));
    else {
      const expected = summarizeRows(rows), actual = summarizeRows(await readPgRows(pool));
      if (actual.count !== expected.count || actual.sha256 !== expected.sha256) throw new Error('Verification count/hash mismatch');
      console.log(JSON.stringify({ ...actual, verified: true }));
    }
  } finally { await pool.end(); }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((error) => {
    // PostgreSQL diagnostics may include data/credentials. Never print them.
    console.error(error?.code ? `PostgreSQL operation failed (code ${error.code}); no secret or row data logged` : error.message);
    process.exitCode = 1;
  });
}
