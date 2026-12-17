import { describe, expect, it } from 'vitest';
import { addRecent, MAX_RECENT, parseRecent, RecentListing } from './recentlyViewed';

const item = (id: string, viewedAt = 0): RecentListing => ({ id, title: `Home ${id}`, price: 1_00_00_000, listing_type: 'sale', viewedAt });

describe('addRecent', () => {
  it('puts the newest view first', () => {
    const list = addRecent([item('a'), item('b')], item('c'));
    expect(list.map((l) => l.id)).toEqual(['c', 'a', 'b']);
  });

  it('moves a re-viewed home to the front instead of duplicating it', () => {
    const list = addRecent([item('a'), item('b'), item('c')], item('b'));
    expect(list.map((l) => l.id)).toEqual(['b', 'a', 'c']);
  });

  it(`keeps at most ${MAX_RECENT}`, () => {
    let list: RecentListing[] = [];
    for (let i = 0; i < MAX_RECENT + 5; i++) list = addRecent(list, item(String(i)));
    expect(list).toHaveLength(MAX_RECENT);
    expect(list[0].id).toBe(String(MAX_RECENT + 4));
  });
});

describe('parseRecent', () => {
  it('survives corrupt or tampered storage', () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent('not json')).toEqual([]);
    expect(parseRecent('{"id":"x"}')).toEqual([]);
    expect(parseRecent('[{"id":1},{"id":"ok","title":"T","price":5}]')).toHaveLength(1);
  });
});
