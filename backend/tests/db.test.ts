import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from '../src/migrate.js';
import { Repo } from '../src/repo.js';
import { asUser, newUser, resetDb, TEST_DB } from './helpers.js';

describe.skipIf(!TEST_DB)('database (needs TEST_DATABASE_URL)', () => {
  let pool: pg.Pool; let a: string; let b: string;
  beforeAll(async () => { pool = await resetDb(); a = await newUser(pool, 'a@test.dev'); b = await newUser(pool, 'b@test.dev'); });
  afterAll(async () => { await pool.end(); });

  it('migrations are idempotent and create profiles via trigger', async () => {
    expect(await migrate(pool)).toEqual([]);
    expect((await pool.query('select count(*)::int n from profiles')).rows[0].n).toBe(2);
  });

  it('RLS: users see and change only their own rows', async () => {
    await asUser(pool, a, async (c) => { await c.query("insert into research (user_id, title) values ($1, 'A study')", [a]); });
    await pool.query("insert into research (user_id, title) values ($1, 'A study')", [a]);
    await asUser(pool, b, async (c) => {
      expect((await c.query('select * from research')).rowCount).toBe(0);
      expect((await c.query("update research set title = 'hacked'")).rowCount).toBe(0);
      expect((await c.query('delete from research')).rowCount).toBe(0);
      await expect(c.query("insert into research (user_id, title) values ($1, 'forged')", [a])).rejects.toThrow(/row-level security/);
    });
    await asUser(pool, a, async (c) => { expect((await c.query('select * from research')).rowCount).toBeGreaterThan(0); });
  });

  it('RLS also covers reports and favorites', async () => {
    await pool.query(`insert into reports (user_id, title, format, content) values ($1,'R','json','{}')`, [a]);
    await pool.query(`insert into favorites (user_id, item_key, item, category) values ($1,'k','{}','research')`, [a]);
    await asUser(pool, b, async (c) => {
      expect((await c.query('select * from reports')).rowCount).toBe(0);
      expect((await c.query('select * from favorites')).rowCount).toBe(0);
    });
  });

  it('users cannot grant themselves plans, fake usage, or change their status', async () => {
    await asUser(pool, a, async (c) => { await expect(c.query(`insert into subscriptions (user_id, plan, status) values ($1,'enterprise','active')`, [a])).rejects.toThrow(/permission denied/); });
    await asUser(pool, a, async (c) => { await expect(c.query(`insert into ai_usage (user_id, input_tokens, output_tokens, model) values ($1,1,1,'m')`, [a])).rejects.toThrow(/permission denied/); });
    await asUser(pool, a, async (c) => { await expect(c.query("update profiles set status = 'active'")).rejects.toThrow(/permission denied/); });
    await asUser(pool, a, async (c) => { expect((await c.query("update profiles set name = 'Ana'")).rowCount).toBe(1); });
  });

  it('subscriptions and usage are readable only by their owner; anon sees nothing', async () => {
    await pool.query(`insert into subscriptions (user_id, plan, status) values ($1,'explorer','active')`, [a]);
    await pool.query(`insert into ai_usage (user_id, input_tokens, output_tokens, model) values ($1,10,5,'m')`, [a]);
    await asUser(pool, b, async (c) => {
      expect((await c.query('select * from subscriptions')).rowCount).toBe(0);
      expect((await c.query('select * from ai_usage')).rowCount).toBe(0);
    });
    await asUser(pool, a, async (c) => { expect((await c.query('select * from subscriptions')).rowCount).toBe(1); });
    const c = await pool.connect();
    try { await c.query('begin'); await c.query('set local role anon'); await expect(c.query('select * from research')).rejects.toThrow(/permission denied/); }
    finally { await c.query('rollback'); c.release(); }
  });

  it('deleting the auth user removes all their data', async () => {
    const x = await newUser(pool, 'x@test.dev');
    await pool.query(`insert into research (user_id, title) values ($1,'t')`, [x]);
    await pool.query(`insert into ai_usage (user_id, input_tokens, output_tokens, model) values ($1,1,1,'m')`, [x]);
    await pool.query('delete from auth.users where id = $1', [x]);
    for (const t of ['profiles', 'research', 'ai_usage']) expect((await pool.query(`select 1 from ${t} where ${t === 'profiles' ? 'id' : 'user_id'} = $1`, [x])).rowCount).toBe(0);
  });

  it('Repo.getPlan picks the best valid subscription', async () => {
    const repo = new Repo(pool); const u = await newUser(pool, 'plan@test.dev');
    expect(await repo.getPlan(u)).toBe('free');
    const sub = (plan: string, status: string, ends: string | null) => pool.query('insert into subscriptions (user_id, plan, status, ends_at) values ($1,$2,$3,$4)', [u, plan, status, ends]);
    await sub('professional', 'past_due', null); await sub('enterprise', 'canceled', null); await sub('professional', 'active', "2000-01-01");
    expect(await repo.getPlan(u)).toBe('free');
    await sub('explorer', 'active', null);
    expect(await repo.getPlan(u)).toBe('explorer');
    await sub('professional', 'trialing', null);
    expect(await repo.getPlan(u)).toBe('professional');
  });

  it('Repo counts usage per user and per day', async () => {
    const repo = new Repo(pool); const u = await newUser(pool, 'use@test.dev');
    const before = await repo.aiTokensToday();
    await repo.recordAiUsage({ userId: u, inputTokens: 100, outputTokens: 20, model: 'm' });
    await pool.query(`insert into ai_usage (user_id, input_tokens, output_tokens, model, used_on) values ($1,999,999,'m','2000-01-01')`, [u]);
    expect(await repo.aiQueriesToday(u)).toBe(1);
    expect((await repo.aiTokensToday()) - before).toBe(120);
  });
});
