
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

const STATIC_PATHS = ['/', '/search', '/search?listingType=rent', '/search?newDevelopment=true', '/pricing', '/privacy', '/terms'];

// Signed-in areas: nothing useful for search engines, and no reason to advertise them.
const PRIVATE_PREFIXES = ['/admin', '/contacts', '/deals', '/finance', '/financing', '/properties', '/team', '/market', '/reports', '/login', '/signup'];

function xmlEscape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildRobots(origin) {
  return [
    'User-agent: *',
    'Allow: /',
    ...PRIVATE_PREFIXES.map((p) => `Disallow: ${p}`),
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemap(origin, listings) {
  // Broker profile pages for every broker with at least one live listing.
  const brokerIds = [...new Set(listings.filter((l) => l.listing_source === 'broker' && l.user_id).map((l) => l.user_id))];
  const urls = [
    ...STATIC_PATHS.map((path) => `  <url><loc>${xmlEscape(origin + path)}</loc></url>`),
    ...brokerIds.map((id) => `  <url><loc>${xmlEscape(`${origin}/agent/${id}`)}</loc></url>`),
    ...listings.map((l) => {
      const lastmod = l.updated_at ? `<lastmod>${new Date(l.updated_at).toISOString().slice(0, 10)}</lastmod>` : '';
      return `  <url><loc>${xmlEscape(`${origin}/listing/${l.id}`)}</loc>${lastmod}</url>`;
    }),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

async function loadLiveListings() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/properties?select=id,updated_at,user_id,listing_source&is_public=eq.true&status=eq.available&verification_status=eq.verified&order=updated_at.desc&limit=45000`,
    { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
  );
  if (!res.ok) throw new Error(`Listings query failed: ${res.status}`);
  return res.json();
}

export default async function handler(req, res) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${req.headers.host}`;

  if (req.query.file === 'robots') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=86400');
    return res.status(200).send(buildRobots(origin));
  }

  let listings = [];
  try {
    listings = await loadLiveListings();
  } catch {
    // Serve the static pages rather than an error; crawlers retry later.
  }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).send(buildSitemap(origin, listings));
}
