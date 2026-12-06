import { readFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import { migrate } from '../src/migrate.js';

export const TEST_DB = process.env.TEST_DATABASE_URL;
const SHIM = path.resolve(__dirname, '../../database/test/supabase_shim.sql');

/** Wipes the test database, installs the Supabase stand-in (test only) and applies the real migrations. */
export async function resetDb(): Promise<pg.Pool> {
  const pool = new pg.Pool({ connectionString: TEST_DB, max: 5 });
  await pool.query('drop schema if exists public cascade; drop schema if exists auth cascade; create schema public;');
  await pool.query(await readFile(SHIM, 'utf8'));
  await migrate(pool);
  return pool;
}
export const newUser = async (pool: pg.Pool, email: string): Promise<string> =>
  (await pool.query('insert into auth.users (email) values ($1) returning id', [email])).rows[0].id;

/** Runs fn inside a transaction as the Supabase `authenticated` role with the given user id (what RLS sees). */
export async function asUser<T>(pool: pg.Pool, userId: string, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('begin'); await c.query('set local role authenticated');
    await c.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    return await fn(c);
  } finally { await c.query('rollback').catch(() => {}); c.release(); }
}
