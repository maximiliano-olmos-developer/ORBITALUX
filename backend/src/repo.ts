import pg from 'pg';
import { PLAN_RANK, type Plan } from './plans.js';

export type Table = 'research' | 'favorites' | 'reports';
const TABLES: Record<Table, { cols: string; order: string }> = {
  research: { cols: 'id, title, description, sources, created_at, updated_at', order: 'created_at desc' },
  favorites: { cols: 'id, item_key, item, category, created_at', order: 'created_at desc' },
  reports: { cols: 'id, title, format, content, created_at', order: 'created_at desc' },
};

export class Repo {
  constructor(public pool: pg.Pool) {}

  async getProfile(userId: string) {
    const r = await this.pool.query('select id, email, name, language, status from profiles where id = $1', [userId]);
    return r.rows[0] ?? null;
  }

  /** Highest plan among subscriptions that are active/trialing and not expired; otherwise free. past_due falls back to free. */
  async getPlan(userId: string): Promise<Plan> {
    const r = await this.pool.query(
      `select plan from subscriptions where user_id = $1 and status in ('active','trialing') and (ends_at is null or ends_at > now())`, [userId]);
    return (r.rows as { plan: Plan }[]).reduce<Plan>((best, x) => (PLAN_RANK[x.plan] > PLAN_RANK[best] ? x.plan : best), 'free');
  }

  async aiQueriesToday(userId: string): Promise<number> {
    const r = await this.pool.query(`select count(*)::int n from ai_usage where user_id = $1 and used_on = (now() at time zone 'utc')::date`, [userId]);
    return r.rows[0].n;
  }
  async aiTokensToday(): Promise<number> {
    const r = await this.pool.query(`select coalesce(sum(input_tokens + output_tokens), 0)::bigint n from ai_usage where used_on = (now() at time zone 'utc')::date`);
    return Number(r.rows[0].n);
  }
  async recordAiUsage(u: { userId: string; inputTokens: number; outputTokens: number; model: string }) {
    await this.pool.query('insert into ai_usage (user_id, input_tokens, output_tokens, model) values ($1,$2,$3,$4)', [u.userId, u.inputTokens, u.outputTokens, u.model]);
  }

  async count(table: Table, userId: string): Promise<number> {
    const r = await this.pool.query(`select count(*)::int n from ${table} where user_id = $1`, [userId]);
    return r.rows[0].n;
  }
  async list(table: Table, userId: string, limit = 200) {
    const t = TABLES[table];
    return (await this.pool.query(`select ${t.cols} from ${table} where user_id = $1 order by ${t.order} limit $2`, [userId, limit])).rows;
  }
  async get(table: Table, userId: string, id: string) {
    const t = TABLES[table];
    return (await this.pool.query(`select ${t.cols} from ${table} where user_id = $1 and id = $2`, [userId, id])).rows[0] ?? null;
  }
  async remove(table: Table, userId: string, id: string): Promise<boolean> {
    return ((await this.pool.query(`delete from ${table} where user_id = $1 and id = $2`, [userId, id])).rowCount ?? 0) > 0;
  }
  async createResearch(userId: string, v: { title: string; description: string; sources: unknown[] }) {
    return (await this.pool.query(`insert into research (user_id, title, description, sources) values ($1,$2,$3,$4::jsonb) returning ${TABLES.research.cols}`,
      [userId, v.title, v.description, JSON.stringify(v.sources)])).rows[0];
  }
  async createReport(userId: string, v: { title: string; format: string; content: unknown }) {
    return (await this.pool.query(`insert into reports (user_id, title, format, content) values ($1,$2,$3,$4::jsonb) returning ${TABLES.reports.cols}`,
      [userId, v.title, v.format, JSON.stringify(v.content)])).rows[0];
  }
  /** Upsert by (user_id, item_key). */
  async upsertFavorite(userId: string, v: { itemKey: string; category: string; item: unknown }) {
    return (await this.pool.query(
      `insert into favorites (user_id, item_key, category, item) values ($1,$2,$3,$4::jsonb)
       on conflict (user_id, item_key) do update set item = excluded.item, category = excluded.category
       returning ${TABLES.favorites.cols}`, [userId, v.itemKey, v.category, JSON.stringify(v.item)])).rows[0];
  }
  async hasFavorite(userId: string, itemKey: string): Promise<boolean> {
    return ((await this.pool.query('select 1 from favorites where user_id = $1 and item_key = $2', [userId, itemKey])).rowCount ?? 0) > 0;
  }
}
