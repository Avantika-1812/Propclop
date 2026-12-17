import { describe, expect, it } from 'vitest';
import { formatListingPrice, formatPrice, listedAgo } from './format';

describe('formatPrice (Indian lakh/crore convention)', () => {
  it('formats crores', () => {
    expect(formatPrice(2_85_00_000)).toBe('₹2.85 Cr');
    expect(formatPrice(1_00_00_000)).toBe('₹1 Cr');
    expect(formatPrice(45_00_00_000)).toBe('₹45 Cr');
  });

  it('formats lakhs', () => {
    expect(formatPrice(85_00_000)).toBe('₹85 L');
    expect(formatPrice(1_00_000)).toBe('₹1 L');
    expect(formatPrice(1_50_000)).toBe('₹1.5 L');
  });

  it('drops trailing zeros and rounds to two decimals', () => {
    expect(formatPrice(1_10_00_000)).toBe('₹1.1 Cr');
    expect(formatPrice(1_23_45_678)).toBe('₹1.23 Cr');
  });

  it('uses Indian digit grouping below one lakh', () => {
    expect(formatPrice(25_000)).toBe('₹25,000');
    expect(formatPrice(99_999)).toBe('₹99,999');
    expect(formatPrice(0)).toBe('₹0');
  });

  it('never shows "100 L" — values that round up to a crore read as crores', () => {
    expect(formatPrice(99_99_999)).toBe('₹1 Cr');
    expect(formatPrice(99_99_000)).toBe('₹99.99 L');
    expect(formatPrice(1_00_00_000)).toBe('₹1 Cr');
  });
});

describe('formatListingPrice', () => {
  it('adds a monthly suffix only for rentals', () => {
    expect(formatListingPrice(45_000, 'rent')).toBe('₹45,000/mo');
    expect(formatListingPrice(1_50_000, 'rent')).toBe('₹1.5 L/mo');
    expect(formatListingPrice(2_85_00_000, 'sale')).toBe('₹2.85 Cr');
  });
});

describe('listedAgo', () => {
  const NOW = new Date('2026-11-15T12:00:00Z').getTime();
  const daysAgo = (d: number) => new Date(NOW - d * 86_400_000).toISOString();

  it.each([
    [0, 'Listed today'],
    [1, 'Listed yesterday'],
    [5, 'Listed 5 days ago'],
    [13, 'Listed 13 days ago'],
    [14, 'Listed 2 weeks ago'],
    [59, 'Listed 8 weeks ago'],
  ])('%i days → %s', (d, expected) => {
    expect(listedAgo(daysAgo(d), NOW)).toBe(expected);
  });

  it('shows the date for older listings', () => {
    expect(listedAgo('2026-07-01T10:00:00Z', NOW)).toMatch(/^Listed on 1 Jul 2026$/);
  });
});
