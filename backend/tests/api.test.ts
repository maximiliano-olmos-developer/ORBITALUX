import { SignJWT } from 'jose';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { loadConfig } from '../src/config.js';
import { Repo } from '../src/repo.js';
import { buildApp } from '../src/server.js';
import type { Source } from '../src/ai/types.js';
import { newUser, resetDb, TEST_DB } from './helpers.js';

const SECRET = 'test-secret-test-secret-test-secret-123456';
const key = new TextEncoder().encode(SECRET);
const token = (sub: string, o: { aud?: string; exp?: string; secret?: Uint8Array } = {}) =>
  new SignJWT({ email: `${sub}@t.dev` }).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setAudience(o.aud ?? 'authenticated').setExpirationTime(o.exp ?? '1h').sign(o.secret ?? key);
const auth = (t: string) => ({ authorization: `Bearer ${t}` });
const source: Source = { n: 1, id: 'ntrs:1', title: 'Paper', url: 'https://ntrs.nasa.gov/citations/1', published: '2020-01-01', center: null, abstract: 'abs' };

describe.skipIf(!TEST_DB)('API (needs TEST_DATABASE_URL)', () => {
  let pool: pg.Pool; let app: FastifyInstance; let a: string; let b: string; let ta: string; let tb: string;
  const complete = vi.fn().mockResolvedValue({ text: '{"answer":"ok","claims":[{"text":"c","type":"confirmed","sources":[1]}]}', inputTokens: 10, outputTokens: 5, model: 'm' });
  beforeAll(async () => {
    pool = await resetDb(); a = await newUser(pool, 'a@t.dev'); b = await newUser(pool, 'b@t.dev'); ta = await token(a); tb = await token(b);
    app = await buildApp({ config: loadConfig({ NODE_ENV: 'test', DATABASE_URL: 'x', SUPABASE_JWT_SECRET: SECRET, ALLOWED_ORIGINS: 'chrome-extension://abc' }), repo: new Repo(pool),
      ai: { provider: { complete }, retrieve: async () => [source] } });
  });
  afterAll(async () => { await app.close(); await pool.end(); });

  it('health is public; everything else needs a valid token', async () => {
    expect((await app.inject('/health')).statusCode).toBe(200);
    expect((await app.inject('/me')).statusCode).toBe(401);
    expect((await app.inject({ url: '/me', headers: auth('garbage') })).statusCode).toBe(401);
    expect((await app.inject({ url: '/me', headers: auth(await token(a, { secret: new TextEncoder().encode('another-secret-another-secret-12345') })) })).statusCode).toBe(401);
    expect((await app.inject({ url: '/me', headers: auth(await token(a, { exp: '-1h' })) })).statusCode).toBe(401);
    expect((await app.inject({ url: '/me', headers: auth(await token(a, { aud: 'anon' })) })).statusCode).toBe(401);
  });

  it('/me returns profile, plan and limits', async () => {
    const r = await app.inject({ url: '/me', headers: auth(ta) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ plan: 'free', profile: { email: 'a@t.dev' }, aiUsedToday: 0 });
  });

  it('research: create, list, isolate between users, delete', async () => {
    const c = await app.inject({ method: 'POST', url: '/research', headers: auth(ta), payload: { title: 'Kepler', sources: [{ title: 'P', url: 'https://ntrs.nasa.gov/citations/1', source: 'NASA NTRS' }] } });
    expect(c.statusCode).toBe(201);
    const id = c.json().id;
    expect((await app.inject({ url: '/research', headers: auth(ta) })).json().items).toHaveLength(1);
    expect((await app.inject({ url: '/research', headers: auth(tb) })).json().items).toHaveLength(0);
    expect((await app.inject({ url: `/research/${id}`, headers: auth(tb) })).statusCode).toBe(404);
    expect((await app.inject({ method: 'DELETE', url: `/research/${id}`, headers: auth(tb) })).statusCode).toBe(404);
    expect((await app.inject({ method: 'DELETE', url: `/research/${id}`, headers: auth(ta) })).statusCode).toBe(204);
  });

  it('validates input and never trusts client-supplied user ids', async () => {
    const bad = (payload: unknown) => app.inject({ method: 'POST', url: '/research', headers: auth(ta), payload: payload as object });
    expect((await bad({ title: '' })).statusCode).toBe(400);
    expect((await bad({ title: 'x', sources: [{ title: 'p', url: 'http://insecure.example', source: 's' }] })).statusCode).toBe(400);
    const forged = await app.inject({ method: 'POST', url: '/research', headers: auth(tb), payload: { title: 'mine', user_id: a } });
    expect(forged.statusCode).toBe(201);
    expect((await app.inject({ url: '/research', headers: auth(ta) })).json().items.some((x: { title: string }) => x.title === 'mine')).toBe(false);
  });

  it('enforces plan limits on the server, and a paid plan raises them', async () => {
    const u = await newUser(pool, 'lim@t.dev'); const t = await token(u);
    for (let i = 0; i < 10; i++) expect((await app.inject({ method: 'POST', url: '/research', headers: auth(t), payload: { title: `r${i}` } })).statusCode).toBe(201);
    const over = await app.inject({ method: 'POST', url: '/research', headers: auth(t), payload: { title: 'one too many' } });
    expect(over.statusCode).toBe(403); expect(over.json().error.code).toBe('plan_limit');
    await pool.query(`insert into subscriptions (user_id, plan, status) values ($1,'explorer','active')`, [u]);
    expect((await app.inject({ method: 'POST', url: '/research', headers: auth(t), payload: { title: 'now ok' } })).statusCode).toBe(201);
  });

  it('favorites are upserted by key', async () => {
    const p = { item_key: 'ntrs:1', category: 'research', item: { title: 'x' } };
    expect((await app.inject({ method: 'POST', url: '/favorites', headers: auth(ta), payload: p })).statusCode).toBe(201);
    expect((await app.inject({ method: 'POST', url: '/favorites', headers: auth(ta), payload: { ...p, item: { title: 'y' } } })).statusCode).toBe(201);
    const items = (await app.inject({ url: '/favorites', headers: auth(ta) })).json().items;
    expect(items).toHaveLength(1); expect(items[0].item.title).toBe('y');
  });

  it('reports can be saved and read back', async () => {
    const c = await app.inject({ method: 'POST', url: '/reports', headers: auth(ta), payload: { title: 'Rep', format: 'json', content: { a: 1 } } });
    expect(c.statusCode).toBe(201);
    expect((await app.inject({ url: `/reports/${c.json().id}`, headers: auth(ta) })).json().content).toEqual({ a: 1 });
    expect((await app.inject({ url: `/reports/${c.json().id}`, headers: auth(tb) })).statusCode).toBe(404);
  });

  it('AI: answers with references, records usage, and stops at the free quota', async () => {
    const u = await newUser(pool, 'ai@t.dev'); const t = await token(u);
    const ask = () => app.inject({ method: 'POST', url: '/ai/ask', headers: auth(t), payload: { question: 'What is Kepler?', lang: 'en' } });
    const first = await ask();
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({ answer: 'ok', references: [{ url: 'https://ntrs.nasa.gov/citations/1' }], remainingToday: 4 });
    expect(complete.mock.calls[0][0].user).not.toContain(u); // no user identifiers reach the provider
    for (let i = 0; i < 4; i++) expect((await ask()).statusCode).toBe(200);
    const blocked = await ask();
    expect(blocked.statusCode).toBe(429); expect(blocked.json().error.code).toBe('quota_exceeded');
    expect((await app.inject({ method: 'POST', url: '/ai/ask', headers: auth(t), payload: { question: 'x' } })).statusCode).toBe(400);
  });

  it('suspended accounts are refused', async () => {
    const u = await newUser(pool, 'sus@t.dev'); await pool.query("update profiles set status = 'suspended' where id = $1", [u]);
    expect((await app.inject({ url: '/me', headers: auth(await token(u)) })).statusCode).toBe(403);
  });

  it('CORS only allows configured origins and errors do not leak internals', async () => {
    const ok = await app.inject({ url: '/health', headers: { origin: 'chrome-extension://abc' } });
    expect(ok.headers['access-control-allow-origin']).toBe('chrome-extension://abc');
    const no = await app.inject({ url: '/health', headers: { origin: 'https://evil.example' } });
    expect(no.headers['access-control-allow-origin']).toBeUndefined();
    const nf = await app.inject({ url: '/nope', headers: auth(ta) });
    expect(nf.json()).toEqual({ error: { code: 'not_found', message: 'Not found.' } });
  });
});
