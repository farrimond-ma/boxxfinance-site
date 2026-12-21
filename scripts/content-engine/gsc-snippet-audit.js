/**
 * Boxx Finance — Snippet audit for pages already ranking (READ ONLY)
 *
 * Why this exists (Dec 2026):
 * The position-band report showed the site ranking on page 1 for ~2,000
 * queries and earning 138 clicks in 90 days — a click-through rate around
 * 0.15% at positions 4-10, roughly thirty times below par. Pages are being
 * shown and ignored. That is a snippet problem (title and description) or a
 * targeting problem (the query wants somebody else), not an authority problem.
 *
 * This joins Search Console page-and-query data to the title and meta
 * description actually published for that page, so each one can be judged
 * against the query it is being shown for.
 *
 * It also classifies why a page may be getting no clicks:
 *   COMPETITOR  the top query is another lender's brand name. No title will
 *               fix this; the searcher wants them, not us.
 *   QUESTION    a long conversational query Google tends to answer in place.
 *   MISMATCH    the query's main words do not appear in the title.
 *   SNIPPET     intent looks right and the title roughly matches, so the
 *               snippet itself is the likely problem. These are the rewrites
 *               worth doing.
 *
 * Writes nothing. Emits a JSON block to stdout for offline rewriting.
 *
 * Run: node gsc-snippet-audit.js
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');

const SITE_URL = 'sc-domain:boxxfinance.co.uk';
const SC_LAG_DAYS = 3;
const WINDOW_DAYS = 90;
const MIN_IMPRESSIONS = 60;   // below this a CTR reading is noise
const POS_MIN = 3.5;          // position 4 and worse
const POS_MAX = 20.5;         // include page 2, where a snippet fix plus a
                              // small rank gain is realistic

// Lender and competitor brands the site writes about. A query containing one
// of these is somebody else's brand search.
const COMPETITOR_BRANDS = /\b(united trust|woolwich|roma|octopus|together|shawbrook|mt finance|west one|precise|aldermore|hope bridge|masthaven|lendinvest|glenhawk|avamore|kuflink|somo|tuscan|ortus|mfs|bridgebank|capsage|boxer)\b/i;

function isQuestion(q) {
  return /^(how|what|which|why|can|do|does|is|are|if|when|should|who)\b/i.test(q) || q.split(/\s+/).length >= 9;
}

function auth() {
  if (!process.env.GOOGLE_CREDENTIALS) throw new Error('GOOGLE_CREDENTIALS not set');
  let credentials;
  try { credentials = JSON.parse(Buffer.from(process.env.GOOGLE_CREDENTIALS, 'base64').toString('utf8')); }
  catch { credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS); }
  return new google.auth.GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/webmasters.readonly'] });
}

function dateNDaysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function loadPosts() {
  const file = path.join(__dirname, '..', '..', 'src', 'data', 'blogPosts.json');
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const posts = Array.isArray(raw) ? raw : raw.posts;
  const bySlug = new Map();
  posts.forEach(p => { if (p.slug) bySlug.set(p.slug, p); });
  return bySlug;
}

function slugFromUrl(url) {
  const m = url.match(/\/insights\/([^/?#]+)/);
  return m ? m[1] : null;
}

function classify(topQuery, title) {
  if (COMPETITOR_BRANDS.test(topQuery)) return 'COMPETITOR';
  if (isQuestion(topQuery)) return 'QUESTION';
  const stop = new Set(['the','a','an','for','to','of','in','on','and','uk','my','i','with','is','are','can','do']);
  const words = topQuery.toLowerCase().split(/\W+/).filter(w => w && !stop.has(w));
  const t = (title || '').toLowerCase();
  const hit = words.filter(w => t.includes(w)).length;
  return (words.length && hit / words.length < 0.5) ? 'MISMATCH' : 'SNIPPET';
}

async function main() {
  const webmasters = google.webmasters({ version: 'v3', auth: await auth().getClient() });
  const endDate = dateNDaysAgo(SC_LAG_DAYS);
  const startDate = dateNDaysAgo(SC_LAG_DAYS + WINDOW_DAYS);

  console.log('\n=== Boxx — snippet audit for ranking pages ===');
  console.log(`Window: ${startDate} to ${endDate}\n`);

  const res = await webmasters.searchanalytics.query({
    siteUrl: SITE_URL,
    requestBody: { startDate, endDate, dimensions: ['page', 'query'], rowLimit: 25000, type: 'web' },
  });

  // Roll query rows up per page, keeping the biggest query as the one the page
  // is effectively being judged on.
  const pages = new Map();
  for (const r of res.data.rows || []) {
    const [url, query] = r.keys;
    const e = pages.get(url) || { url, impressions: 0, clicks: 0, wpos: 0, queries: [] };
    e.impressions += r.impressions;
    e.clicks += r.clicks;
    e.wpos += (r.position || 0) * r.impressions;
    e.queries.push({ query, impressions: r.impressions, clicks: r.clicks, position: r.position });
    pages.set(url, e);
  }

  const posts = loadPosts();
  const out = [];
  for (const e of pages.values()) {
    const position = e.impressions ? e.wpos / e.impressions : 0;
    if (e.impressions < MIN_IMPRESSIONS) continue;
    if (position <= POS_MIN || position > POS_MAX) continue;
    e.queries.sort((a, b) => b.impressions - a.impressions);
    const slug = slugFromUrl(e.url);
    const post = slug ? posts.get(slug) : null;
    const title = post ? (post.metaTitle || post.title) : null;
    out.push({
      url: e.url.replace('https://boxxfinance.co.uk', ''),
      slug,
      impressions: e.impressions,
      clicks: e.clicks,
      ctr: +(e.clicks / e.impressions * 100).toFixed(2),
      position: +position.toFixed(1),
      topQueries: e.queries.slice(0, 5).map(q => `${q.query} (${q.impressions}/${q.clicks}, pos ${q.position.toFixed(1)})`),
      reason: classify(e.queries[0].query, title),
      title,
      metaDescription: post ? post.metaDescription : null,
      inRepo: !!post,
    });
  }
  out.sort((a, b) => b.impressions - a.impressions);

  const counts = out.reduce((m, r) => (m[r.reason] = (m[r.reason] || 0) + 1, m), {});
  console.log(`${out.length} page(s) ranking ${POS_MIN + 0.5}-${POS_MAX - 0.5} with ${MIN_IMPRESSIONS}+ impressions`);
  console.log('By reason:', JSON.stringify(counts), '\n');

  console.log('===JSON_START===');
  console.log(JSON.stringify(out, null, 1));
  console.log('===JSON_END===');
}

main().catch(err => { console.error(err); process.exit(1); });
