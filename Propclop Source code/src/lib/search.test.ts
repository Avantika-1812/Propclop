import { describe, expect, it } from 'vitest';
import { BUDGETS, locationSuggestions, parseBudget, sortListings } from './search';

describe('parseBudget', () => {
  it('returns no bounds for "Any budget"', () => {
    expect(parseBudget('')).toEqual({});
  });

  it('parses closed ranges', () => {
    expect(parseBudget('5000000-10000000')).toEqual({ minPrice: 5_000_000, maxPrice: 10_000_000 });
  });

  it('parses open-ended ranges', () => {
    expect(parseBudget('50000000-')).toEqual({ minPrice: 50_000_000, maxPrice: undefined });
  });

  it('ignores garbage instead of sending NaN to the database', () => {
    expect(parseBudget('abc-xyz')).toEqual({ minPrice: undefined, maxPrice: undefined });
  });

  it('every offered budget option parses cleanly', () => {
    for (const option of [...BUDGETS.buy, ...BUDGETS.rent]) {
      const { minPrice, maxPrice } = parseBudget(option.value);
      expect(minPrice).toBeTypeOf('number');
      if (maxPrice !== undefined) expect(maxPrice).toBeGreaterThan(minPrice!);
    }
  });

  it('buy and rent bands are contiguous with no gaps', () => {
    for (const bands of [BUDGETS.buy, BUDGETS.rent]) {
      for (let i = 1; i < bands.length; i++) {
        expect(parseBudget(bands[i].value).minPrice).toBe(parseBudget(bands[i - 1].value).maxPrice);
      }
    }
  });
});

describe('sortListings', () => {
  const listings = [
    { id: 'a', price: 300, created_at: '2026-01-02T00:00:00Z' },
    { id: 'b', price: 100, created_at: '2026-01-03T00:00:00Z' },
    { id: 'c', price: 200, created_at: '2026-01-01T00:00:00Z' },
  ];
  const ids = (list: typeof listings) => list.map((l) => l.id).join('');

  it('keeps server order for "recommended" (featured-first)', () => {
    expect(ids(sortListings(listings, 'recommended'))).toBe('abc');
  });

  it('sorts by price both ways', () => {
    expect(ids(sortListings(listings, 'price_asc'))).toBe('bca');
    expect(ids(sortListings(listings, 'price_desc'))).toBe('acb');
  });

  it('sorts newest first', () => {
    expect(ids(sortListings(listings, 'newest'))).toBe('bac');
  });

  it('does not mutate the input', () => {
    sortListings(listings, 'price_asc');
    expect(ids(listings)).toBe('abc');
  });
});

describe('locationSuggestions', () => {
  it('lists cities first, then full neighbourhood names, without duplicates', () => {
    expect(locationSuggestions([
      'Bandra West, Mumbai',
      'Koregaon Park, Pune',
      'Andheri East,  Mumbai',
      'Bandra West, Mumbai',
      'Goa',
      null,
      '  ',
    ])).toEqual(['Goa', 'Mumbai', 'Pune', 'Andheri East, Mumbai', 'Bandra West, Mumbai', 'Koregaon Park, Pune']);
  });

  it('keeps multi-part locations intact', () => {
    expect(locationSuggestions(['Sector 54, Gurugram, Delhi NCR'])).toEqual(['Delhi NCR', 'Sector 54, Gurugram, Delhi NCR']);
  });
});
