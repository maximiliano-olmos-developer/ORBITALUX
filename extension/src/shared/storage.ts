import type { LangPref } from './i18n';

export interface Settings {
  langPref: LangPref;
  onboarded: boolean;
}
export const DEFAULT_SETTINGS: Settings = { langPref: 'auto', onboarded: false };
const KEY = 'settings';

const hasChrome = typeof chrome !== 'undefined' && !!chrome.storage?.local;

export async function loadSettings(): Promise<Settings> {
  try {
    if (hasChrome) {
      const r = await chrome.storage.local.get(KEY);
      return { ...DEFAULT_SETTINGS, ...(r[KEY] as Partial<Settings> | undefined) };
    }
    const raw = localStorage.getItem(KEY);
    return { ...DEFAULT_SETTINGS, ...(raw ? JSON.parse(raw) : {}) };
  } catch (e) {
    console.error('[settings] load failed', e);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await loadSettings()), ...patch };
  if (hasChrome) await chrome.storage.local.set({ [KEY]: next });
  else localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function onSettingsChanged(cb: (s: Settings) => void): () => void {
  if (!hasChrome) return () => {};
  const handler = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area === 'local' && changes[KEY]) cb({ ...DEFAULT_SETTINGS, ...(changes[KEY].newValue as Partial<Settings>) });
  };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}

// ---- Generic key/value helpers (cache, favorites) ----
export async function kvGet<T>(key: string): Promise<T | undefined> {
  try {
    if (hasChrome) return (await chrome.storage.local.get(key))[key] as T | undefined;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch (e) { console.error('[kv] get failed', e); return undefined; }
}
export async function kvSet<T>(key: string, value: T): Promise<void> {
  if (hasChrome) await chrome.storage.local.set({ [key]: value });
  else localStorage.setItem(key, JSON.stringify(value));
}
export async function kvRemove(key: string): Promise<void> {
  if (hasChrome) await chrome.storage.local.remove(key);
  else localStorage.removeItem(key);
}
