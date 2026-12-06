import { beforeEach, describe, expect, it, vi } from 'vitest';
import fixture from './fixtures/ntrs-docs-example.json';
import { buildSearchBody, normalizeCitation, parseSearchResponse, searchNtrs, SourceError } from '../src/sources/ntrs';
import { addFavorite, FAVORITES_LIMIT, listFavorites, removeFavorite } from '../src/shared/favorites';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
  };
});
const okResponse = (json: unknown, status = 200) => ({ ok: status < 400, status, json: async () => json }) as Response;

describe('buildSearchBody', () => {
  it('builds q, paging and date range', () => {
    expect(buildSearchBody({ q: ' kepler ', yearFrom: 2018, yearTo: 2020, from: 20 })).toEqual({
      q: 'kepler', page: { size: 20, from: 20 }, published: { gte: '2018-01-01', lte: '2020-12-31' },
    });
  });
  it('omits published when no years are given and rejects an empty query', () => {
    expect(buildSearchBody({ q: 'mars' })).not.toHaveProperty('published');
    expect(() => buildSearchBody({ q: '   ' })).toThrow();
  });
});

describe('parseSearchResponse', () => {
  it('normalizes the documented example and skips invalid records', () => {
    const r = parseSearchResponse(fixture);
    expect(r.total).toBe(41);
    expect(r.items).toHaveLength(2);
    expect(r.skipped).toBe(2);
    const a = r.items[0];
    expect(a.id).toBe('20200000325');
    expect(a.authors).toEqual(['Bryson, S.', 'Coughlin, J.']); // ordered by sequence
    expect(a.published).toBe('2020-01-04');
    expect(a.type).toBe('Conference Paper');
    expect(a.center).toBe('Ames Research Center');
    expect(a.url).toBe('https://ntrs.nasa.gov/citations/20200000325');
    expect(a.publicUse).toBe(true);
    expect(a.hasDocument).toBe(true);
  });
  it('handles a minimal record without inventing data', () => {
    const m = normalizeCitation({ id: 5, title: 'T' })!;
    expect(m).toMatchObject({ abstract: '', authors: [], published: null, center: null, publicUse: false, hasDocument: false });
  });
  it('throws a parse error when results is missing', () => {
    expect(() => parseSearchResponse({ nope: 1 })).toThrow(SourceError);
  });
});

describe('searchNtrs', () => {
  it('POSTs JSON to the NTRS endpoint and returns items', async () => {
    const f = vi.fn().mockResolvedValue(okResponse(fixture));
    const r = await searchNtrs({ q: 'kepler' }, { fetchImpl: f as any });
    expect(f).toHaveBeenCalledOnce();
    expect(f.mock.calls[0][0]).toBe('https://ntrs.nasa.gov/api/citations/search');
    expect(f.mock.calls[0][1].method).toBe('POST');
    expect(JSON.parse(f.mock.calls[0][1].body).q).toBe('kepler');
    expect(r.items).toHaveLength(2);
  });
  it('serves a repeated search from cache', async () => {
    const f = vi.fn().mockResolvedValue(okResponse(fixture));
    await searchNtrs({ q: 'kepler' }, { fetchImpl: f as any });
    await searchNtrs({ q: 'kepler' }, { fetchImpl: f as any });
    expect(f).toHaveBeenCalledOnce();
  });
  it.each([[429, 'rate_limit'], [500, 'http']])('maps HTTP %i to %s', async (status, kind) => {
    const f = vi.fn().mockResolvedValue(okResponse({}, status));
    await expect(searchNtrs({ q: 'x' }, { fetchImpl: f as any })).rejects.toMatchObject({ kind, status });
  });
  it('maps network failure, timeout abort and invalid JSON', async () => {
    await expect(searchNtrs({ q: 'a' }, { fetchImpl: vi.fn().mockRejectedValue(new TypeError('x')) as any })).rejects.toMatchObject({ kind: 'network' });
    const abort = Object.assign(new Error('a'), { name: 'AbortError' });
    await expect(searchNtrs({ q: 'b' }, { fetchImpl: vi.fn().mockRejectedValue(abort) as any })).rejects.toMatchObject({ kind: 'timeout' });
    const bad = { ok: true, status: 200, json: async () => { throw new Error('bad'); } } as unknown as Response;
    await expect(searchNtrs({ q: 'c' }, { fetchImpl: vi.fn().mockResolvedValue(bad) as any })).rejects.toMatchObject({ kind: 'parse' });
  });
});

describe('favorites', () => {
  const item = (n: number) => ({ ...parseSearchResponse(fixture).items[1], id: String(n) });
  it('adds once, removes, and enforces the limit', async () => {
    expect(await addFavorite(item(1))).toBe(true);
    expect(await addFavorite(item(1))).toBe(true);
    expect(await listFavorites()).toHaveLength(1);
    await removeFavorite('1');
    expect(await listFavorites()).toHaveLength(0);
    for (let i = 0; i < FAVORITES_LIMIT; i++) await addFavorite(item(i));
    expect(await addFavorite(item(9999))).toBe(false);
  });
});
