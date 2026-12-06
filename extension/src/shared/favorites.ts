import { kvGet, kvSet } from './storage';
import type { ResearchItem } from '../sources/ntrs';

const KEY = 'favorites';
export const FAVORITES_LIMIT = 100;
export interface Favorite extends ResearchItem { savedAt: string }

export async function listFavorites(): Promise<Favorite[]> { return (await kvGet<Favorite[]>(KEY)) ?? []; }

/** Returns false when the limit is reached. Adding an existing item is a no-op that returns true. */
export async function addFavorite(item: ResearchItem, now = new Date()): Promise<boolean> {
  const list = await listFavorites();
  if (list.some((f) => f.id === item.id)) return true;
  if (list.length >= FAVORITES_LIMIT) return false;
  await kvSet(KEY, [{ ...item, savedAt: now.toISOString() }, ...list]);
  return true;
}
export async function removeFavorite(id: string): Promise<void> {
  await kvSet(KEY, (await listFavorites()).filter((f) => f.id !== id));
}
