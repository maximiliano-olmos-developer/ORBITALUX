import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildMissionQuery, escapeSparqlString, inferStatus, parseMissionResponse, searchMissions } from '../src/sources/missions';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
});
// SYNTHETIC fixture: follows the SPARQL JSON results format; names and values are invented for testing only.
const lit = (value: string) => ({ type: 'literal', value });
const fixture = { head: { vars: [] }, results: { bindings: [
  { m: { type: 'uri', value: 'http://www.wikidata.org/entity/Q111' }, label: lit('Test Mission A'), desc: lit('A test probe'), launch: lit('1990-05-01T00:00:00Z'), end: lit('1995-06-02T00:00:00Z'), operators: lit('Agency X|Agency Y'), destinations: lit('') },
  { m: { type: 'uri', value: 'http://www.wikidata.org/entity/Q222' }, label: lit('Test Mission B'), launch: { type: 'bnode', value: 'unknown' }, end: lit(''), operators: lit(''), destinations: lit('Moon') },
  { m: { type: 'uri', value: 'http://www.wikidata.org/entity/Q333' }, label: lit('') },
  { m: { type: 'uri', value: 'http://example.com/notq' }, label: lit('Bad id') },
] } };
const ok = (json: unknown, status = 200) => ({ ok: status < 400, status, json: async () => json }) as Response;

describe('query building', () => {
  it('escapes quotes, backslashes and control characters', () => {
    expect(escapeSparqlString('a"b\\c\nd')).toBe('a\\"b\\\\c d');
    const q = buildMissionQuery('x" } UNION { ?s ?p ?o');
    expect(q).toContain('\\"');
    expect(q).not.toMatch(/"x" \}/);
  });
  it('lowercases the term, limits results and rejects terms under 2 characters', () => {
    expect(buildMissionQuery('VOYAGER')).toContain('"voyager"');
    expect(buildMissionQuery('voyager', 10)).toContain('LIMIT 10');
    expect(() => buildMissionQuery(' a ')).toThrow();
  });
});

describe('parseMissionResponse', () => {
  it('normalizes valid rows and drops invalid ones', () => {
    const r = parseMissionResponse(fixture);
    expect(r.map((m) => m.id)).toEqual(['Q111', 'Q222']);
    expect(r[0]).toMatchObject({ name: 'Test Mission A', launchDate: '1990-05-01', endDate: '1995-06-02', operators: ['Agency X', 'Agency Y'], url: 'https://www.wikidata.org/wiki/Q111' });
    expect(r[1]).toMatchObject({ launchDate: null, endDate: null, destinations: ['Moon'], description: '' }); // unknown-value node ignored
  });
  it('throws a parse error on unexpected shape', () => { expect(() => parseMissionResponse({})).toThrow(); });
});

describe('inferStatus', () => {
  const today = '2026-12-06';
  it.each([
    [{ launchDate: '1990-01-01', endDate: '1995-01-01' }, 'ended'],
    [{ launchDate: '2030-01-01', endDate: null }, 'planned'],
    [{ launchDate: '2020-01-01', endDate: null }, 'launched'],
    [{ launchDate: '2020-01-01', endDate: '2040-01-01' }, 'launched'],
    [{ launchDate: null, endDate: null }, 'unknown'],
  ])('%j -> %s', (m, expected) => { expect(inferStatus(m as any, today)).toBe(expected); });
});

describe('searchMissions', () => {
  it('requests the endpoint with JSON accept and caches the result', async () => {
    const f = vi.fn().mockResolvedValue(ok(fixture));
    const r = await searchMissions('test', { fetchImpl: f as any });
    expect(r).toHaveLength(2);
    expect(f.mock.calls[0][0]).toContain('https://query.wikidata.org/sparql?format=json&query=');
    await searchMissions('test', { fetchImpl: f as any });
    expect(f).toHaveBeenCalledOnce();
  });
  it('maps failures to typed errors', async () => {
    await expect(searchMissions('aa', { fetchImpl: vi.fn().mockResolvedValue(ok({}, 429)) as any })).rejects.toMatchObject({ kind: 'rate_limit' });
    await expect(searchMissions('bb', { fetchImpl: vi.fn().mockResolvedValue(ok({}, 500)) as any })).rejects.toMatchObject({ kind: 'http', status: 500 });
    await expect(searchMissions('cc', { fetchImpl: vi.fn().mockRejectedValue(new TypeError('x')) as any })).rejects.toMatchObject({ kind: 'network' });
    await expect(searchMissions('dd', { fetchImpl: vi.fn().mockRejectedValue(Object.assign(new Error(), { name: 'AbortError' })) as any })).rejects.toMatchObject({ kind: 'timeout' });
  });
});
