// NASA Technical Reports Server (NTRS) client.
// Docs: NASA STI OpenAPI, POST https://ntrs.nasa.gov/api/citations/search (no key; 500 requests / 15 min).
// Use the citation page URL (ntrs.nasa.gov/citations/{id}) for sharing, not download links (per NTRS terms).
import { cacheGet, cacheSet } from '../shared/cache';
import { SourceError } from './errors';

export const NTRS_ORIGIN = 'https://ntrs.nasa.gov';
export const NTRS_SEARCH_URL = `${NTRS_ORIGIN}/api/citations/search`;
export const NTRS_ATTRIBUTION = 'Data provided by NASA Scientific and Technical Information Program (ntrs.nasa.gov)';
export const PAGE_SIZE = 20;
const CACHE_TTL_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 15_000;

export interface ResearchItem {
  id: string;
  title: string;
  abstract: string;
  authors: string[];
  published: string | null; // YYYY-MM-DD
  type: string;
  center: string | null;
  url: string;
  source: 'NASA NTRS';
  publicUse: boolean; // NTRS marks the record PUBLIC_USE_PERMITTED
  hasDocument: boolean;
}
export interface SearchParams { q: string; yearFrom?: number; yearTo?: number; from?: number; size?: number }
export interface SearchResult { total: number; items: ResearchItem[]; skipped: number }

export { SourceError };

export function buildSearchBody(p: SearchParams): Record<string, unknown> {
  const q = p.q.trim();
  if (!q) throw new Error('empty query');
  const body: Record<string, unknown> = { q, page: { size: p.size ?? PAGE_SIZE, from: p.from ?? 0 } };
  const published: Record<string, string> = {};
  if (p.yearFrom) published.gte = `${p.yearFrom}-01-01`;
  if (p.yearTo) published.lte = `${p.yearTo}-12-31`;
  if (Object.keys(published).length) body.published = published;
  return body;
}

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export function normalizeCitation(r: Json): ResearchItem | null {
  if (r?.id == null || typeof r.title !== 'string' || !r.title.trim()) return null;
  const id = String(r.id);
  const authors: string[] = Array.isArray(r.authorAffiliations)
    ? [...r.authorAffiliations]
        .sort((a, b) => (a?.sequence ?? 0) - (b?.sequence ?? 0))
        .map((a) => a?.meta?.author?.name)
        .filter((n): n is string => typeof n === 'string' && n.length > 0)
    : [];
  const date: unknown = r.publications?.[0]?.publicationDate;
  return {
    id,
    title: r.title.trim(),
    abstract: typeof r.abstract === 'string' ? r.abstract.trim() : '',
    authors,
    published: typeof date === 'string' ? date.slice(0, 10) : null,
    type: String(r.stiTypeDetails ?? r.stiType ?? '').trim(),
    center: r.center?.name ?? null,
    url: `${NTRS_ORIGIN}/citations/${id}`,
    source: 'NASA NTRS',
    publicUse: r.copyright?.determinationType === 'PUBLIC_USE_PERMITTED',
    hasDocument: r.downloadsAvailable === true,
  };
}

export function parseSearchResponse(json: unknown): SearchResult {
  const j = json as Json;
  if (!j || typeof j !== 'object' || !Array.isArray(j.results)) throw new SourceError('parse');
  const items: ResearchItem[] = [];
  let skipped = 0;
  for (const r of j.results) { const it = normalizeCitation(r); if (it) items.push(it); else skipped++; }
  const total = typeof j.stats?.total === 'number' ? j.stats.total : items.length;
  return { total, items, skipped };
}

export async function searchNtrs(
  params: SearchParams,
  opts: { fetchImpl?: typeof fetch; useCache?: boolean } = {},
): Promise<SearchResult> {
  const body = buildSearchBody(params);
  const cacheKey = `cache:ntrs:${JSON.stringify(body)}`;
  if (opts.useCache !== false) {
    const hit = await cacheGet<SearchResult>(cacheKey, CACHE_TTL_MS);
    if (hit) return hit;
  }
  const doFetch = opts.fetchImpl ?? fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await doFetch(NTRS_SEARCH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new SourceError((e as Error)?.name === 'AbortError' ? 'timeout' : 'network');
  } finally { clearTimeout(timer); }
  if (res.status === 429) throw new SourceError('rate_limit', 429);
  if (!res.ok) throw new SourceError('http', res.status);
  let json: unknown;
  try { json = await res.json(); } catch { throw new SourceError('parse'); }
  const result = parseSearchResponse(json);
  await cacheSet(cacheKey, result);
  return result;
}
