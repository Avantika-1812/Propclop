import type { PublicProperty } from '../types';

export type Intent = 'buy' | 'rent';
export type SortKey = 'recommended' | 'price_asc' | 'price_desc' | 'newest';

// Budget bands differ completely between buying (lakhs/crores) and renting (monthly).
export const BUDGETS: Record<Intent, { value: string; label: string }[]> = {
  buy: [
    { value: '0-5000000', label: 'Under ₹50 L' },
    { value: '5000000-10000000', label: '₹50 L – ₹1 Cr' },
    { value: '10000000-20000000', label: '₹1 – 2 Cr' },
    { value: '20000000-50000000', label: '₹2 – 5 Cr' },
    { value: '50000000-', label: '₹5 Cr+' },
  ],
  rent: [
    { value: '0-20000', label: 'Under ₹20,000/mo' },
    { value: '20000-50000', label: '₹20,000 – 50,000/mo' },
    { value: '50000-100000', label: '₹50,000 – 1 L/mo' },
    { value: '100000-', label: '₹1 L+/mo' },
  ],
};

// "5000000-10000000" → { minPrice: 5000000, maxPrice: 10000000 }; "50000000-" → no upper bound.
export function parseBudget(budget: string): { minPrice?: number; maxPrice?: number } {
  if (!budget) return {};
  const [min, max] = budget.split('-');
  const minPrice = min ? Number(min) : undefined;
  const maxPrice = max ? Number(max) : undefined;
  return {
    minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
  };
}

// "Recommended" keeps the server order: Featured listings first, then newest.
export function sortListings<T extends Pick<PublicProperty, 'price' | 'created_at'>>(list: T[], sort: SortKey): T[] {
  if (sort === 'recommended') return list;
  return [...list].sort((a, b) => {
    if (sort === 'price_asc') return a.price - b.price;
    if (sort === 'price_desc') return b.price - a.price;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

// Search-box suggestions from live listing locations: every city on its own (so "Pune"
// finds all of Pune), plus each full "Neighbourhood, City" string. Cities first.
export function locationSuggestions(locations: (string | null | undefined)[]): string[] {
  const cities = new Set<string>();
  const full = new Set<string>();
  for (const raw of locations) {
    const loc = (raw || '').trim().replace(/\s+/g, ' ');
    if (!loc) continue;
    const parts = loc.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length) cities.add(parts[parts.length - 1]);
    if (parts.length > 1) full.add(parts.join(', '));
  }
  const byName = (a: string, b: string) => a.localeCompare(b, 'en-IN');
  return [...[...cities].sort(byName), ...[...full].filter((f) => !cities.has(f)).sort(byName)];
}
