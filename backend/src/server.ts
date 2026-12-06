import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import { z } from 'zod';
import { ask, type AskDeps } from './ai/ask.js';
import { bearer, makeVerifier, type AuthUser } from './auth.js';
import type { Config } from './config.js';
import { ApiError } from './errors.js';
import { LIMITS } from './plans.js';
import type { Repo, Table } from './repo.js';

declare module 'fastify' { interface FastifyRequest { user: AuthUser } }

export interface AppDeps { config: Config; repo: Repo; ai: Pick<AskDeps, 'provider' | 'retrieve'> }

const title = z.string().trim().min(1).max(200);
const researchBody = z.object({
  title, description: z.string().max(2000).default(''),
  sources: z.array(z.object({ title: z.string().max(500), url: z.string().url().max(1000).startsWith('https://'), source: z.string().max(80) })).max(50).default([]),
});
const favoriteBody = z.object({ item_key: z.string().min(1).max(200), category: z.enum(['research', 'mission', 'earth']), item: z.record(z.unknown()) })
  .refine((v) => JSON.stringify(v.item).length <= 20_000, { message: 'item too large' });
const reportBody = z.object({ title, format: z.enum(['pdf', 'csv', 'json']), content: z.record(z.unknown()) })
  .refine((v) => JSON.stringify(v.content).length <= 200_000, { message: 'content too large' });
const askBody = z.object({ question: z.string().trim().min(3).max(1000), lang: z.enum(['en', 'es']).default('en') });
const idParam = z.object({ id: z.string().uuid() });

export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const { config, repo } = deps;
  const app = Fastify({
    bodyLimit: 512 * 1024,
    logger: config.NODE_ENV === 'test' ? false : { level: 'info', redact: ['req.headers.authorization', 'req.headers.cookie'] },
  });
  const verify = makeVerifier(config);
  const origins = config.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);

  await app.register(helmet);
  await app.register(cors, { origin: origins, methods: ['GET', 'POST', 'DELETE', 'OPTIONS'], allowedHeaders: ['Authorization', 'Content-Type'] });
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ApiError) return reply.status(err.statusCode).send({ error: { code: err.code, message: err.message } });
    if (err instanceof z.ZodError) return reply.status(400).send({ error: { code: 'invalid_request', message: 'Check the fields and try again.', fields: err.issues.map((i) => i.path.join('.')) } });
    const e = err as { statusCode?: number; code?: string };
    if (e.statusCode === 429) return reply.status(429).send({ error: { code: 'rate_limited', message: 'Too many requests. Wait a moment and try again.' } });
    if (e.statusCode && e.statusCode < 500) return reply.status(e.statusCode).send({ error: { code: 'bad_request', message: 'The request could not be processed.' } });
    req.log.error({ err }, 'unhandled error'); // details stay in the logs, never in the response
    return reply.status(500).send({ error: { code: 'internal_error', message: 'Something went wrong on our side. Try again later.' } });
  });
  app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: { code: 'not_found', message: 'Not found.' } }));

  app.get('/health', async () => ({ status: 'ok' }));

  // Everything below requires a valid token.
  await app.register(async (api) => {
    api.addHook('preHandler', async (req: FastifyRequest) => { req.user = await verify(bearer(req.headers.authorization)); });

    const checkLimit = async (table: Table, userId: string, key: 'research' | 'favorites' | 'reports') => {
      const plan = await repo.getPlan(userId);
      if ((await repo.count(table, userId)) >= LIMITS[plan][key]) throw new ApiError(403, 'plan_limit', `Your ${plan} plan allows up to ${LIMITS[plan][key]} saved ${key}. Remove one or upgrade.`);
    };

    api.get('/me', async (req) => {
      const plan = await repo.getPlan(req.user.id);
      const profile = await repo.getProfile(req.user.id);
      if (!profile || profile.status !== 'active') throw new ApiError(403, 'account_inactive', 'This account is not active.');
      return { profile, plan, limits: LIMITS[plan], aiUsedToday: await repo.aiQueriesToday(req.user.id) };
    });

    for (const [table, path] of [['research', '/research'], ['favorites', '/favorites'], ['reports', '/reports']] as [Table, string][]) {
      api.get(path, async (req) => ({ items: await repo.list(table, req.user.id) }));
      api.delete(`${path}/:id`, async (req, reply) => {
        const { id } = idParam.parse(req.params);
        if (!(await repo.remove(table, req.user.id, id))) throw new ApiError(404, 'not_found', 'Not found.');
        return reply.status(204).send();
      });
    }
    api.get('/research/:id', async (req) => {
      const row = await repo.get('research', req.user.id, idParam.parse(req.params).id);
      if (!row) throw new ApiError(404, 'not_found', 'Not found.');
      return row;
    });
    api.get('/reports/:id', async (req) => {
      const row = await repo.get('reports', req.user.id, idParam.parse(req.params).id);
      if (!row) throw new ApiError(404, 'not_found', 'Not found.');
      return row;
    });
    api.post('/research', async (req, reply) => {
      const body = researchBody.parse(req.body);
      await checkLimit('research', req.user.id, 'research');
      return reply.status(201).send(await repo.createResearch(req.user.id, body));
    });
    api.post('/reports', async (req, reply) => {
      const body = reportBody.parse(req.body);
      await checkLimit('reports', req.user.id, 'reports');
      return reply.status(201).send(await repo.createReport(req.user.id, body));
    });
    api.post('/favorites', async (req, reply) => {
      const body = favoriteBody.parse(req.body);
      if (!(await repo.hasFavorite(req.user.id, body.item_key))) await checkLimit('favorites', req.user.id, 'favorites');
      return reply.status(201).send(await repo.upsertFavorite(req.user.id, { itemKey: body.item_key, category: body.category, item: body.item }));
    });

    api.post('/ai/ask', { config: { rateLimit: { max: 10, timeWindow: '1 minute', keyGenerator: (r: FastifyRequest) => r.user?.id ?? r.ip } } }, async (req) => {
      const body = askBody.parse(req.body);
      const profile = await repo.getProfile(req.user.id);
      if (!profile || profile.status !== 'active') throw new ApiError(403, 'account_inactive', 'This account is not active.');
      const plan = await repo.getPlan(req.user.id);
      return ask({
        provider: deps.ai.provider, retrieve: deps.ai.retrieve, dailyTokenBudget: config.AI_DAILY_TOKEN_BUDGET,
        usage: { queriesToday: (u) => repo.aiQueriesToday(u), tokensToday: () => repo.aiTokensToday(), record: (u) => repo.recordAiUsage(u) },
      }, { userId: req.user.id, plan, question: body.question, lang: body.lang });
    });
  });

  return app;
}
