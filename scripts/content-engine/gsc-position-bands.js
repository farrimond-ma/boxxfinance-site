/**
 * Boxx Finance — Search Console position bands (READ ONLY)
 *
 * Why this exists (Dec 2026):
 * Mark asked why Boxx produces a handful of enquiries a month while a similar
 * content setup at another site produces several a day, with neither running
 * paid ads. The daily diagnostic shows totals, but not the thing that decides
 * whether traffic is even possible: where the site actually ranks. A site with
 * 15,000 impressions sitting at position 25 and a site with 15,000 impressions
 * sitting at position 4 are not comparable businesses.
 *
 * Reports over the last 90 days:
 *   1. Queries, impressions, clicks and CTR grouped by position band
 *   2. The same split for commercial-intent queries only, which is what
 *      actually produces enquiries
 *   3. Page-1 queries listed in full, since that is the entire realistic
 *      source of clicks today
 *   4. The near-miss band (11-20), where a few positions of movement would
 *      convert impressions into clicks
 *
 * Writes nothing. Pure stdout.
 *
 * Run: node gsc-position-bands.js
 */

require('dotenv').config();
const { google } = require('googleapis');

const SITE_URL = 'sc-domain:boxxfinance.co.uk';
const SC_LAG_DAYS = 3;
// Default 90 days. Override to compare a short window against a matched
// earlier one, which is the only way to see whether a change worked: a
// 90-day window swamps a recent fix. The 2026-12-22 title and description
// rewrite was 4 days old in a window to 2026-12-26, so about 97% of that
// window predated it and showed nothing.
//   WINDOW_DAYS=6 node gsc-position-bands.js
//   START_DATE=2026-12-01 END_DATE=2026-12-06 node gsc-position-bands.js
const WINDOW_DAYS = Number(process.env.WINDOW_DAYS || 90);

// Queries that indicate someone wants the product, not an explanation of it.
const COMMERCIAL = /\b(broker|brokers|lender|lenders|rates?|quote|apply|best|fast|cheap|compare|comparison|near me|uk)\b/i;
// Queries that indicate distress, which is the repossession campaign's audience.
const DISTRESS = /\b(repossess\w*|arrears|receiver|eviction|missed mortgage|possession order|behind on)\b/i;

const BANDS = [
  { name: '1-3    (top of page 1)', min: 0,    max: 3.5 },
  { name: '4-10   (rest of page 1)', min: 3.5,  max: 10.5 },
  { name: '11-20  (page 2)',         min: 10.5, max: 20.5 },
  { name: '21-50  (pages 3-5)',      min: 20.5, max: 50.5 },
  { name: '51+    (beyond)',         min: 50.5, max: Infinity },
];

function auth() {
  if (!process.env.GOOGLE_CREDENTIALS) throw new Error('GOOGLE_CREDENTIALS not set');
  let credentials;
  try { credentials = JSON.parse(Buffer.from(process.env.GOOGLE_CREDENTIALS, 'base64').toString('utf8')); }
  catch { credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS); }
  return new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
  });
}

function dateNDaysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function summarise(rows) {
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  return { queries: rows.length, clicks, impressions, ctr: impressions ? (clicks / impressions * 100) : 0 };
}

function table(label, rows) {
  console.log(`\n--- ${label} ---`);
  console.log('  band                      queries   impressions   clicks     CTR');
  for (const b of BANDS) {
    const inBand = rows.filter(r => r.position > b.min && r.position <= b.max);
    const s = summarise(inBand);
    console.log(
      `  ${b.name.padEnd(24)} ${String(s.queries).padStart(7)} ${String(s.impressions).padStart(13)} ${String(s.clicks).padStart(8)} ${s.ctr.toFixed(2).padStart(7)}%`
    );
  }
  const t = summarise(rows);
  console.log(`  ${'TOTAL'.padEnd(24)} ${String(t.queries).padStart(7)} ${String(t.impressions).padStart(13)} ${String(t.clicks).padStart(8)} ${t.ctr.toFixed(2).padStart(7)}%`);
}

async function main() {
  const webmasters = google.webmasters({ version: 'v3', auth: await auth().getClient() });
  const endDate = process.env.END_DATE || dateNDaysAgo(SC_LAG_DAYS);
  const startDate = process.env.START_DATE || dateNDaysAgo(SC_LAG_DAYS + WINDOW_DAYS);
  const spanDays = Math.round(
    (new Date(endDate) - new Date(startDate)) / 86400000);

  console.log('\n=== Boxx — Search Console position bands ===');
  console.log(`Window: ${startDate} to ${endDate} (${spanDays} days)\n`);

  const res = await webmasters.searchanalytics.query({
    siteUrl: SITE_URL,
    requestBody: { startDate, endDate, dimensions: ['query'], rowLimit: 25000, type: 'web' },
  });
  const rows = (res.data.rows || []).map(r => ({
    query: r.keys[0],
    clicks: r.clicks || 0,
    impressions: r.impressions || 0,
    position: r.position || 0,
  }));

  table('ALL QUERIES', rows);
  table('COMMERCIAL INTENT ONLY', rows.filter(r => COMMERCIAL.test(r.query)));
  table('DISTRESS / REPOSSESSION INTENT', rows.filter(r => DISTRESS.test(r.query)));

  const page1 = rows.filter(r => r.position <= 10.5).sort((a, b) => b.impressions - a.impressions);
  console.log(`\n--- EVERY PAGE-1 QUERY (${page1.length}) ---`);
  page1.slice(0, 60).forEach(r =>
    console.log(`  pos ${r.position.toFixed(1).padStart(5)}  impr ${String(r.impressions).padStart(6)}  clicks ${String(r.clicks).padStart(4)}  ${r.query}`)
  );

  const nearMiss = rows
    .filter(r => r.position > 10.5 && r.position <= 20.5 && r.impressions >= 20)
    .sort((a, b) => b.impressions - a.impressions);
  console.log(`\n--- PAGE 2, 20+ IMPRESSIONS (${nearMiss.length}) — closest to earning clicks ---`);
  nearMiss.slice(0, 40).forEach(r =>
    console.log(`  pos ${r.position.toFixed(1).padStart(5)}  impr ${String(r.impressions).padStart(6)}  clicks ${String(r.clicks).padStart(4)}  ${r.query}`)
  );

  // PAGES_FOR: which of our pages Google shows for the queries matching a regex.
  // Check this before choosing which page to improve for a phrase.
  if (process.env.PAGES_FOR) {
    const re = new RegExp(process.env.PAGES_FOR, 'i');
    const byPage = await webmasters.searchanalytics.query({
      siteUrl: SITE_URL,
      requestBody: { startDate, endDate, dimensions: ['query', 'page'], rowLimit: 25000, type: 'web' },
    });
    const hits = (byPage.data.rows || []).filter(r => re.test(r.keys[0])).sort((a, b) => b.impressions - a.impressions);
    console.log(`\n--- PAGES SHOWN FOR /${process.env.PAGES_FOR}/ (${hits.length}) ---`);
    hits.slice(0, 120).forEach(r => console.log(`  pos ${r.position.toFixed(1).padStart(5)}  impr ${String(r.impressions).padStart(5)}  clicks ${r.clicks}  ${r.keys[0]}  =>  ${r.keys[1].replace('https://boxxfinance.co.uk', '')}`));
  }

  // BY_MONTH: site totals and key groups per calendar month, to see whether
  // anything is really improving.
  if (process.env.BY_MONTH === 'true') {
    const get = async (startDate, endDate, dimensions) => (await webmasters.searchanalytics.query({
      siteUrl: SITE_URL, requestBody: { startDate, endDate, dimensions, rowLimit: 25000, type: 'web' },
    })).data.rows || [];
    const sum = (rows) => {
      const i = rows.reduce((t, r) => t + r.impressions, 0);
      return `clicks ${rows.reduce((t, r) => t + r.clicks, 0)}  impr ${i}  pos ${i ? (rows.reduce((t, r) => t + r.position * r.impressions, 0) / i).toFixed(1) : '-'}`;
    };
    console.log('\n--- BY MONTH ---');
    const now = new Date();
    for (let back = 8; back >= 0; back--) {
      const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1));
      const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back + 1, 0));
      const [from, to] = [first, last].map(d => d.toISOString().slice(0, 10));
      const [site, queries, pages] = await Promise.all([get(from, to, []), get(from, to, ['query']), get(from, to, ['page'])]);
      console.log(`${from.slice(0, 7)}  SITE ${sum(site)}  | pages shown ${pages.length}`);
      console.log(`   named queries: ${queries.length}, page 1: ${queries.filter(r => r.position <= 10.5).length}, page 2: ${queries.filter(r => r.position > 10.5 && r.position <= 20.5).length}`);
      const groups = {
        'all bridging': /bridging/i, 'bridging, no brand': /^(?!.*boxx).*bridging/i, brand: /boxx/i,
        'credit': /bridging.*(credit|ccj)|(credit|ccj).*bridging/i, 'n ireland': /(northern ireland|belfast)/i,
        repossession: /reposs|arrears|receiver/i,
      };
      for (const [name, re] of Object.entries(groups)) console.log(`   ${name}: ${sum(queries.filter(r => re.test(r.keys[0])))}`);
      const byPage = {
        'credit page': /bridging-lenders-no-credit-check-uk$/, 'old bad credit page': /bridging-loan-bad-credit-uk$/,
        'NI page': /bridging-finance-northern-ireland$/, homepage: /co\.uk\/$/, articles: /\/insights\//, locations: /\/locations\//,
      };
      for (const [name, re] of Object.entries(byPage)) console.log(`   [${name}] ${sum(pages.filter(r => re.test(r.keys[0])))}`);
    }
  }

  // WHERE_CLICKS: what earns clicks now, and which borrower searches are near page 1.
  if (process.env.BY_MONTH === 'true') {
    const q = async (dimensions) => (await webmasters.searchanalytics.query({
      siteUrl: SITE_URL, requestBody: { startDate, endDate, dimensions, rowLimit: 25000, type: 'web' },
    })).data.rows || [];
    const [pages, devices, countries, pairs] = await Promise.all([q(['page']), q(['device']), q(['country']), q(['query', 'page'])]);
    const line = r => `  clicks ${r.clicks}  impr ${r.impressions}  pos ${r.position.toFixed(1)}  ${r.keys.join('  =>  ').replace(/https:\/\/boxxfinance.co.uk/g, '')}`;
    const show = (title, list) => { console.log(`\n--- ${title} ---`); list.forEach(r => console.log(line(r))); };
    show('TOP PAGES BY CLICKS', [...pages].sort((x, y) => y.clicks - x.clicks).slice(0, 30));
    show('DEVICES', devices);
    show('EVERY BRIDGING ARTICLE', pages.filter(r => /\/insights\/.*(bridg|auction)/.test(r.keys[0])).sort((x, y) => y.clicks - x.clicks || y.impressions - x.impressions));
    show('COUNTRIES', countries.sort((x, y) => y.impressions - x.impressions).slice(0, 6));
    show('QUERIES WITH CLICKS', pairs.filter(r => r.clicks).sort((x, y) => y.clicks - x.clicks).slice(0, 50));
    show('LOAN PAGES', pages.filter(r => /\/(bridging-loans|funding-solutions|bridging-loan-calculator)/.test(r.keys[0])).sort((x, y) => y.impressions - x.impressions).slice(0, 25));
    show('BORROWER SEARCHES, BY IMPRESSIONS', rows.filter(r => /bridg|auction finance|reposses|refurb/i.test(r.query) && !/boxx/i.test(r.query))
      .sort((x, y) => y.impressions - x.impressions).slice(0, 70).map(r => ({ ...r, keys: [r.query] })));
  }

  console.log('\nDone (nothing written).');
}

main().catch(err => { console.error(err); process.exit(1); });
