import { NTRS_ORIGIN } from '../sources/ntrs';
import { WIKIDATA_ORIGIN } from '../sources/missions';

async function has(origin: string): Promise<boolean> {
  try { return await chrome.permissions.contains({ origins: [`${origin}/*`] }); } catch { return false; }
}
// Request functions must be called directly from a click handler (user gesture).
async function request(origin: string): Promise<boolean> {
  try { return await chrome.permissions.request({ origins: [`${origin}/*`] }); } catch (e) { console.error('[permissions]', e); return false; }
}
export const hasNtrsAccess = () => has(NTRS_ORIGIN);
export const requestNtrsAccess = () => request(NTRS_ORIGIN);
export const hasWikidataAccess = () => has(WIKIDATA_ORIGIN);
export const requestWikidataAccess = () => request(WIKIDATA_ORIGIN);
