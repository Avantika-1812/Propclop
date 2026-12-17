import { describe, expect, it } from 'vitest';
import { buildRobots, buildSitemap } from './sitemap.js';

describe('buildSitemap', () => {
  const xml = buildSitemap('https://propclop.in', [
    { id: 'abc-123', updated_at: '2026-11-10T08:30:00Z' },
    { id: 'def-456', updated_at: null },
  ]);

  it('is a valid urlset with the static pages', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('<loc>https://propclop.in/search</loc>');
    expect(xml).toContain('<loc>https://propclop.in/privacy</loc>');
  });

  it('lists each live listing with its last-modified date', () => {
    expect(xml).toContain('<loc>https://propclop.in/listing/abc-123</loc><lastmod>2026-11-10</lastmod>');
    expect(xml).toContain('<loc>https://propclop.in/listing/def-456</loc></url>');
  });

  it('escapes ampersands in query-string URLs', () => {
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
  });
});

describe('buildRobots', () => {
  const robots = buildRobots('https://propclop.in');

  it('points crawlers at the sitemap on the same host', () => {
    expect(robots).toContain('Sitemap: https://propclop.in/sitemap.xml');
  });

  it('keeps signed-in areas out of search results but allows listings', () => {
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Disallow: /deals');
    expect(robots).not.toContain('Disallow: /listing');
    expect(robots).not.toContain('Disallow: /search');
  });
});

describe('buildSitemap broker profiles', () => {
  it('lists each broker with live listings once, and never owners', () => {
    const xml = buildSitemap('https://propclop.in', [
      { id: 'l1', user_id: 'broker-a', listing_source: 'broker' },
      { id: 'l2', user_id: 'broker-a', listing_source: 'broker' },
      { id: 'l3', user_id: 'owner-b', listing_source: 'owner' },
    ]);
    expect(xml.match(/\/agent\/broker-a</g)).toHaveLength(1);
    expect(xml).not.toContain('/agent/owner-b');
  });
});
