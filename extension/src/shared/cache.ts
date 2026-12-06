import { kvGet, kvRemove, kvSet } from './storage';

interface Entry<T> { at: number; value: T }
const INDEX = 'cache:index';
const MAX_ENTRIES = 30;

export async function cacheGet<T>(key: string, ttlMs: number, now = Date.now()): Promise<T | undefined> {
  const e = await kvGet<Entry<T>>(key);
  if (!e) return undefined;
  if (now - e.at > ttlMs) { await kvRemove(key); return undefined; }
  return e.value;
}

export async function cacheSet<T>(key: string, value: T, now = Date.now()): Promise<void> {
  await kvSet<Entry<T>>(key, { at: now, value });
  const index = ((await kvGet<string[]>(INDEX)) ?? []).filter((k) => k !== key);
  index.push(key);
  while (index.length > MAX_ENTRIES) await kvRemove(index.shift()!); // evict oldest
  await kvSet(INDEX, index);
}
