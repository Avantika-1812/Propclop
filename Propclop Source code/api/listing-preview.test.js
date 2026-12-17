import { describe, expect, it } from 'vitest';
import { buildAgentTags, buildPreviewTags, injectTags } from './listing-preview.js';

const SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>propclop — verified homes to buy and rent</title>
    <meta name="description" content="generic" />
    <meta property="og:title" content="generic" />
    <meta property="og:description" content="generic" />
    <script type="module" src="/assets/index.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>`;

const listing = {
  title: 'Sea Breeze Residency',
  price: 2_85_00_000,
  listing_type: 'sale',
  bedrooms: 3,
  area_sqft: 1450,
  location: 'Bandra West, Mumbai',
  photo_urls: ['https://img.example/a.jpg?w=1200&q=80'],
};

describe('buildPreviewTags', () => {
  it('puts price, title, facts and photo into the preview', () => {
    const tags = buildPreviewTags(listing, 'https://propclop.in/listing/1');
    expect(tags).toContain('<meta property="og:title" content="₹2.85 Cr · Sea Breeze Residency" />');
    expect(tags).toContain('3 BHK · 1,450 sqft · Bandra West, Mumbai');
    expect(tags).toContain('og:image" content="https://img.example/a.jpg?w=1200&amp;q=80"');
    expect(tags).toContain('summary_large_image');
  });

  it('marks rentals as monthly', () => {
    const tags = buildPreviewTags({ ...listing, price: 45_000, listing_type: 'rent' }, 'u');
    expect(tags).toContain('₹45,000/month · Sea Breeze Residency');
  });

  it('falls back to the propclop brand card when there are no photos', () => {
    const tags = buildPreviewTags({ ...listing, photo_urls: [] }, 'https://propclop.in/listing/1');
    expect(tags).toContain('og:image" content="https://propclop.in/og-image.png"');
    expect(tags).toContain('summary_large_image');
  });

  it('escapes listing text so a malicious title cannot inject HTML', () => {
    const tags = buildPreviewTags({ ...listing, title: '"><script>alert(1)</script>' }, 'u');
    expect(tags).not.toContain('<script>');
    expect(tags).toContain('&quot;&gt;&lt;script&gt;');
  });
});

describe('injectTags', () => {
  it('replaces generic tags instead of duplicating them', () => {
    const html = injectTags(SHELL, buildPreviewTags(listing, 'u'));
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/name="description"/g)).toHaveLength(1);
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html).toContain('<title>Sea Breeze Residency · Propclop</title>');
    expect(html).not.toContain('content="generic"');
  });

  it('leaves the app shell (scripts, root div) intact', () => {
    const html = injectTags(SHELL, buildPreviewTags(listing, 'u'));
    expect(html).toContain('<script type="module" src="/assets/index.js"></script>');
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('<meta charset="UTF-8" />');
  });
});

describe('buildAgentTags', () => {
  it('shows business name, person, RERA and live listing count', () => {
    const tags = buildAgentTags({ name: 'Ananya Rao', business_name: 'Rao & Co. Realty', rera_number: 'A51900012345' }, 6, 'https://propclop.in/agent/1');
    expect(tags).toContain('<title>Rao &amp; Co. Realty · Broker on Propclop</title>');
    expect(tags).toContain('Ananya Rao · RERA A51900012345 · 6 verified listings on propclop.');
    expect(tags).toContain('og:type" content="profile"');
    expect(tags).toContain('og:image" content="https://propclop.in/og-image.png"');
  });

  it('works for a broker with no business name, RERA or listings yet', () => {
    const tags = buildAgentTags({ name: 'Ravi', business_name: null }, 0, 'u');
    expect(tags).toContain('<title>Ravi · Broker on Propclop</title>');
    expect(tags).toContain('content="Real estate broker on propclop."');
  });

  it('uses singular wording for one listing', () => {
    expect(buildAgentTags({ name: 'X' }, 1, 'u')).toContain('1 verified listing on propclop');
  });
});
