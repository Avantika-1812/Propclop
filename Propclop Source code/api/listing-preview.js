const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let cachedShell = null;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Same convention as src/lib/format.ts: ₹2.85 Cr, ₹85 L, ₹25,000.
function formatPrice(amount) {
  const trim = (n) => Number(n.toFixed(2)).toString();
  if (Number((amount / 1_00_000).toFixed(2)) >= 100) return `₹${trim(amount / 1_00_00_000)} Cr`;
  if (amount >= 1_00_000) return `₹${trim(amount / 1_00_000)} L`;
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

function brandImage(pageUrl) {
  const origin = originOf(pageUrl);
  return origin ? `${origin}/og-image.png` : null;
}

export function buildPreviewTags(listing, pageUrl) {
  const price = `${formatPrice(listing.price)}${listing.listing_type === 'rent' ? '/month' : ''}`;
  const facts = [
    listing.bedrooms ? `${listing.bedrooms} BHK` : null,
    listing.area_sqft ? `${Number(listing.area_sqft).toLocaleString('en-IN')} sqft` : null,
    listing.location || null,
  ].filter(Boolean).join(' · ');
  const title = `${price} · ${listing.title}`;
  const description = `${facts ? `${facts}. ` : ''}Verified by propclop before it went live.`;
  // Fall back to the propclop brand card when a listing has no photos.
  const image = (Array.isArray(listing.photo_urls) && listing.photo_urls[0]) || brandImage(pageUrl);

  const tags = [
    `<title>${escapeHtml(`${listing.title} · Propclop`)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Propclop" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`,
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
  ];
  if (image) tags.push(`<meta property="og:image" content="${escapeHtml(image)}" />`);
  return tags.join('\n    ');
}

export function buildAgentTags(agent, listingCount, pageUrl) {
  const name = agent.business_name || agent.name;
  const title = `${name} · Broker on Propclop`;
  const parts = [
    agent.business_name && agent.name ? agent.name : null,
    agent.rera_number ? `RERA ${agent.rera_number}` : null,
    listingCount ? `${listingCount} verified listing${listingCount === 1 ? '' : 's'} on propclop` : 'Real estate broker on propclop',
  ].filter(Boolean);
  const description = `${parts.join(' · ')}.`;
  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta property="og:type" content="profile" />`,
    `<meta property="og:site_name" content="Propclop" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`,
    ...(brandImage(pageUrl) ? [`<meta property="og:image" content="${escapeHtml(brandImage(pageUrl))}" />`] : []),
    `<meta name="twitter:card" content="${brandImage(pageUrl) ? 'summary_large_image' : 'summary'}" />`,
  ].join('\n    ');
}

// Drop the shell's generic title/description/og tags and put the listing's in their place.
export function injectTags(shell, tags) {
  return shell
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+(name="description"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>\s*/gi, '')
    .replace('</head>', `    ${tags}\n  </head>`);
}

async function loadShell(origin) {
  if (cachedShell) return cachedShell;
  const res = await fetch(`${origin}/index.html`);
  if (!res.ok) throw new Error(`Could not load app shell: ${res.status}`);
  cachedShell = await res.text();
  return cachedShell;
}

async function restGet(path) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  if (!res.ok) return null;
  return res.json();
}

// Public broker profile (RLS only exposes verified brokers) plus their live listing count.
async function loadAgent(id) {
  let rows = await restGet(`profiles?select=name,business_name,rera_number&id=eq.${id}`);
  if (rows === null) rows = await restGet(`profiles?select=name,business_name&id=eq.${id}`); // before phase14
  const agent = rows && rows[0];
  if (!agent) return null;
  const listings = await restGet(`properties?select=id&user_id=eq.${id}&is_public=eq.true&status=eq.available&verification_status=eq.verified`);
  return { agent, count: Array.isArray(listings) ? listings.length : 0 };
}

async function loadListing(id) {
  const fields = 'id,title,price,listing_type,bedrooms,area_sqft,location,photo_urls';
  const res = await fetch(`${SUPABASE_URL}/rest/v1/properties?select=${fields}&id=eq.${id}`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

export default async function handler(req, res) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${req.headers.host}`;
  const id = String(req.query.id || req.query.agent || '');
  const isAgent = !req.query.id && !!req.query.agent;

  let shell;
  try {
    shell = await loadShell(origin);
  } catch {
    return res.status(502).send('Propclop is temporarily unavailable. Please try again in a moment.');
  }

  let html = shell;
  if (UUID.test(id)) {
    try {
      if (isAgent) {
        const found = await loadAgent(id);
        if (found) html = injectTags(shell, buildAgentTags(found.agent, found.count, `${origin}/agent/${id}`));
      } else {
        const listing = await loadListing(id);
        if (listing) html = injectTags(shell, buildPreviewTags(listing, `${origin}/listing/${id}`));
      }
    } catch {
      // Fall through with the generic shell: the page still works, it just previews generically.
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Short CDN cache so price edits show up in previews within minutes.
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  return res.status(200).send(html);
}
