// Native PostgreSQL implementation of the raw STORE binding. Values remain
// opaque strings: application encryption and key names stay unchanged.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import pg from 'pg';

export const POSTGRES_KV_TABLE = 'public.sexualsync_kv';
export const POSTGRES_KV_SCHEMA = `CREATE TABLE IF NOT EXISTS ${POSTGRES_KV_TABLE} (
  key text COLLATE "C" PRIMARY KEY,
  value text NOT NULL,
  expires_at_ms bigint CHECK (expires_at_ms IS NULL OR expires_at_ms >= 0)
)`;

function lockId(key) {
  return createHash('sha256').update(String(key)).digest().readBigInt64BE(0).toString();
}

export function createPostgresKvNamespace({ connectionString, pool: suppliedPool, max = 10 } = {}) {
  if (!suppliedPool && !connectionString) throw new Error('PostgreSQL STORE requires DATABASE_URL');
  const pool = suppliedPool || new pg.Pool({ connectionString, max, connectionTimeoutMillis: 10000 });
  // Prevent a disconnected idle connection becoming an unhandled process error.
  pool.on('error', () => {});
  const transactions = new AsyncLocalStorage();
  const query = (...args) => (transactions.getStore() || pool).query(...args);

  async function withMutationLock(keys, task) {
    const names = [...new Set((Array.isArray(keys) ? keys : [keys]).map(String))].sort();
    const nested = transactions.getStore();
    if (nested) {
      for (const key of names) await nested.query('SELECT pg_advisory_xact_lock($1::bigint)', [lockId(key)]);
      return task();
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const key of names) await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [lockId(key)]);
      const result = await transactions.run(client, task);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally { client.release(); }
  }

  return {
    backend: 'postgres',
    withMutationLock,
    async ready() {
      // Startup must fail before listening when schema/permissions are missing.
      await query(`SELECT key, value, expires_at_ms FROM ${POSTGRES_KV_TABLE} LIMIT 0`);
    },
    async close() { if (!suppliedPool) await pool.end(); },
    async get(key, opts) {
      const { rows } = await query(`SELECT value FROM ${POSTGRES_KV_TABLE}
        WHERE key = $1 AND (expires_at_ms IS NULL OR expires_at_ms = 0 OR expires_at_ms >= $2)`, [String(key), Date.now()]);
      if (!rows.length) return null;
      const value = rows[0].value;
      const type = typeof opts === 'string' ? opts : opts?.type;
      if (type === 'json') { try { return JSON.parse(value); } catch { return null; } }
      if (type === 'arrayBuffer') { const b = Buffer.from(value); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
      if (type === 'stream') return new Blob([value]).stream();
      return value;
    },
    async put(key, value, opts = {}) {
      const ttl = Number(opts?.expirationTtl || 0);
      const expiry = Number.isFinite(ttl) && ttl > 0 ? Date.now() + ttl * 1000 : null;
      await withMutationLock(String(key), () => query(`INSERT INTO ${POSTGRES_KV_TABLE} (key,value,expires_at_ms)
        VALUES ($1,$2,$3) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, expires_at_ms=EXCLUDED.expires_at_ms`,
      [String(key), String(value), expiry === null ? null : Math.floor(expiry)]));
    },
    async delete(key) {
      await withMutationLock(String(key), () => query(`DELETE FROM ${POSTGRES_KV_TABLE} WHERE key=$1`, [String(key)]));
    },
    async list(options = {}) {
      const prefix = String(options.prefix || '');
      const limit = Number.isFinite(options.limit) ? Math.min(1000, Math.max(1, Math.floor(options.limit))) : 1000;
      let after = null;
      if (options.cursor) {
        try {
          const parsed = JSON.parse(Buffer.from(options.cursor, 'base64url').toString());
          if (parsed.prefix !== prefix || typeof parsed.after !== 'string') throw new Error();
          after = parsed.after;
        } catch { throw new Error('Invalid PostgreSQL STORE cursor'); }
      }
      const { rows } = await query(`SELECT key FROM ${POSTGRES_KV_TABLE}
        WHERE starts_with(key,$1) AND ($2::text IS NULL OR key > $2 COLLATE "C")
        AND (expires_at_ms IS NULL OR expires_at_ms = 0 OR expires_at_ms >= $3) ORDER BY key COLLATE "C" LIMIT $4`,
      [prefix, after, Date.now(), limit + 1]);
      const complete = rows.length <= limit;
      const page = rows.slice(0, limit);
      return { keys: page.map(({ key }) => ({ name: key })), list_complete: complete,
        cursor: complete ? undefined : Buffer.from(JSON.stringify({ prefix, after: page.at(-1).key })).toString('base64url') };
    }
  };
}
