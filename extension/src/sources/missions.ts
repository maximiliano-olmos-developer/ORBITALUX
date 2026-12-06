// Mission Explorer data source: Wikidata Query Service (SPARQL, no key, data CC0).
// Wikidata has NO reliable "status" or "cancelled" field, so status is derived from dates (see inferStatus).
import { cacheGet, cacheSet } from '../shared/cache';
import { SourceError } from './errors';

export const WIKIDATA_ORIGIN = 'https://query.wikidata.org';
export const WIKIDATA_ENDPOINT = `${WIKIDATA_ORIGIN}/sparql`;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 30_000;
export const RESULT_LIMIT = 50;

// Instance-of classes searched (direct P31): space mission, space probe, space telescope, human spaceflight.
const CLASSES = ['Q2133344', 'Q26529', 'Q148578', 'Q752783'];

export type MissionStatus = 'planned' | 'launched' | 'ended' | 'unknown';
export interface Mission {
  id: string; // Wikidata Q-id
  name: string;
  description: string;
  launchDate: string | null; // YYYY-MM-DD
  endDate: string | null;
  operators: string[];
  destinations: string[];
  url: string; // Wikidata item page (lists references)
  source: 'Wikidata';
}

export function escapeSparqlString(s: string): string {
  return s.replace(/[\u0000-\u001f]/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"').trim().slice(0, 80);
}

export function buildMissionQuery(term: string, limit = RESULT_LIMIT): string {
  const t = escapeSparqlString(term).toLowerCase();
  if (t.length < 2) throw new Error('term too short');
  return `SELECT ?m ?label (SAMPLE(?d) AS ?desc) (MIN(?l) AS ?launch) (MAX(?e) AS ?end)
  (GROUP_CONCAT(DISTINCT ?opl; separator="|") AS ?operators)
  (GROUP_CONCAT(DISTINCT ?destl; separator="|") AS ?destinations)
WHERE {
  VALUES ?class { ${CLASSES.map((c) => `wd:${c}`).join(' ')} }
  ?m wdt:P31 ?class .
  ?m rdfs:label ?label . FILTER(LANG(?label) = "en")
  FILTER(CONTAINS(LCASE(?label), "${t}"))
  OPTIONAL { ?m schema:description ?d . FILTER(LANG(?d) = "en") }
  OPTIONAL { ?m wdt:P619 ?l }
  OPTIONAL { ?m wdt:P620|wdt:P621|wdt:P582 ?e }
  OPTIONAL { ?m wdt:P137 ?op . ?op rdfs:label ?opl . FILTER(LANG(?opl) = "en") }
  OPTIONAL { ?m wdt:P1444 ?dest . ?dest rdfs:label ?destl . FILTER(LANG(?destl) = "en") }
}
GROUP BY ?m ?label
ORDER BY DESC(?launch)
LIMIT ${limit}`;
}

const DATE_RE = /^-?\d{4}-\d{2}-\d{2}/;
type Binding = Record<string, { type: string; value: string } | undefined>;
const lit = (b: Binding, k: string) => (b[k]?.type === 'literal' ? b[k]!.value : '');
const date = (b: Binding, k: string) => { const v = lit(b, k); return DATE_RE.test(v) && !v.startsWith('-') ? v.slice(0, 10) : null; };
const list = (b: Binding, k: string) => lit(b, k).split('|').map((x) => x.trim()).filter(Boolean);

export function parseMissionResponse(json: unknown): Mission[] {
  const rows = (json as { results?: { bindings?: Binding[] } })?.results?.bindings;
  if (!Array.isArray(rows)) throw new SourceError('parse');
  const out: Mission[] = [];
  for (const b of rows) {
    const uri = b.m?.value ?? '';
    const id = uri.split('/').pop() ?? '';
    const name = lit(b, 'label').trim();
    if (!/^Q\d+$/.test(id) || !name) continue;
    out.push({
      id, name, description: lit(b, 'desc'), launchDate: date(b, 'launch'), endDate: date(b, 'end'),
      operators: list(b, 'operators'), destinations: list(b, 'destinations'),
      url: `https://www.wikidata.org/wiki/${id}`, source: 'Wikidata',
    });
  }
  return out;
}

/**
 * Status is DERIVED from dates only:
 *  - ended: an end/landing/decay date on or before today
 *  - planned: launch date after today
 *  - launched: launch date on or before today and no end date recorded (may in fact have ended)
 *  - unknown: no usable dates
 * "Active" and "cancelled" cannot be determined reliably from this source.
 */
export function inferStatus(m: Pick<Mission, 'launchDate' | 'endDate'>, today: string = new Date().toISOString().slice(0, 10)): MissionStatus {
  if (m.endDate && m.endDate <= today) return 'ended';
  if (m.launchDate && m.launchDate > today) return 'planned';
  if (m.launchDate) return 'launched';
  return 'unknown';
}

export async function searchMissions(term: string, opts: { fetchImpl?: typeof fetch; useCache?: boolean } = {}): Promise<Mission[]> {
  const query = buildMissionQuery(term);
  const key = `cache:missions:${query}`;
  if (opts.useCache !== false) { const hit = await cacheGet<Mission[]>(key, CACHE_TTL_MS); if (hit) return hit; }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await (opts.fetchImpl ?? fetch)(`${WIKIDATA_ENDPOINT}?format=json&query=${encodeURIComponent(query)}`, {
      headers: { Accept: 'application/sparql-results+json' }, signal: ctrl.signal,
    });
  } catch (e) { throw new SourceError((e as Error)?.name === 'AbortError' ? 'timeout' : 'network'); }
  finally { clearTimeout(timer); }
  if (res.status === 429) throw new SourceError('rate_limit', 429);
  if (!res.ok) throw new SourceError('http', res.status);
  let json: unknown;
  try { json = await res.json(); } catch { throw new SourceError('parse'); }
  const missions = parseMissionResponse(json);
  await cacheSet(key, missions);
  return missions;
}
