// Server-side retrieval from NASA NTRS (public API, no key; 500 requests / 15 min).
// The model only sees these records, and references returned to the user come from them, never from the model.
import { ApiError } from '../errors.js';
import type { Source } from './types.js';

const NTRS = 'https://ntrs.nasa.gov';
const MAX_SOURCES = 5;
const MAX_ABSTRACT = 1200;

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export function toSources(json: unknown): Source[] {
  const results = (json as Json)?.results;
  if (!Array.isArray(results)) throw new ApiError(502, 'sources_unavailable', 'The science sources replied in an unexpected format.');
  const out: Source[] = [];
  for (const r of results as Json[]) {
    if (r?.id == null || typeof r.title !== 'string' || !r.title.trim()) continue;
    const abstract = typeof r.abstract === 'string' ? r.abstract.trim() : '';
    if (!abstract) continue; // nothing to ground an answer on
    const date = r.publications?.[0]?.publicationDate;
    out.push({
      n: out.length + 1, id: `ntrs:${r.id}`, title: r.title.trim(), url: `${NTRS}/citations/${r.id}`,
      published: typeof date === 'string' ? date.slice(0, 10) : null, center: r.center?.name ?? null,
      abstract: abstract.slice(0, MAX_ABSTRACT),
    });
    if (out.length >= MAX_SOURCES) break;
  }
  return out;
}

export function makeNtrsRetriever(fetchImpl: typeof fetch = fetch) {
  return async (question: string): Promise<Source[]> => {
    let res: Response;
    try {
      res = await fetchImpl(`${NTRS}/api/citations/search`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ q: question, page: { size: 10, from: 0 } }), signal: AbortSignal.timeout(15_000),
      });
    } catch { throw new ApiError(502, 'sources_unavailable', 'Could not reach the science sources. Try again in a moment.'); }
    if (!res.ok) throw new ApiError(502, 'sources_unavailable', 'The science sources are not available right now.');
    return toSources(await res.json().catch(() => { throw new ApiError(502, 'sources_unavailable', 'Invalid reply from science sources.'); }));
  };
}
