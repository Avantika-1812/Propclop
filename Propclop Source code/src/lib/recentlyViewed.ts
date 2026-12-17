import type { ListingType } from '../types';
export interface RecentListing {
  id: string;
  title: string;
  price: number;
  listing_type: ListingType;
  location?: string | null;
  photo?: string | null;
  viewedAt: number;
}

const KEY = 'propclop:recently-viewed';
export const MAX_RECENT = 8;

// Newest first, no duplicates, capped.
export function addRecent(list: RecentListing[], item: RecentListing, max = MAX_RECENT): RecentListing[] {
  return [item, ...list.filter((l) => l.id !== item.id)].slice(0, max);
}

export function parseRecent(raw: string | null): RecentListing[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((l) => l && typeof l.id === 'string' && typeof l.title === 'string' && typeof l.price === 'number').slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

// Storage can be unavailable (private mode, blocked cookies); the feature just quietly does nothing then.
export function loadRecent(): RecentListing[] {
  try {
    return parseRecent(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function rememberListing(item: Omit<RecentListing, 'viewedAt'>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(addRecent(loadRecent(), { ...item, viewedAt: Date.now() })));
  } catch {
    /* storage unavailable */
  }
}

export function forgetListing(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadRecent().filter((l) => l.id !== id)));
  } catch {
    /* storage unavailable */
  }
}
