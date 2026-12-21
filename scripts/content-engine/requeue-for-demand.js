/**
 * Boxx Finance — Requeue For Demand
 *
 * Why this exists (Dec 2026):
 * The scheduled blog queue had grown to ~400 rows and the publisher was
 * working the wrong end of it. The near-term rows were business-lending
 * framings of bridging ("bridging finance for ecommerce / vans / trucks /
 * stock / cash flow gaps") and occupation keywords ("...for accountants,
 * dentists, pharmacies"), none of which are about property and none of which
 * have meaningful search demand. Further down sat the topics that match what
 * Search Console actually shows demand for — auction finance, refurbishment
 * finance, second charge, "best bridging loan lenders UK" — plus the
 * repossession campaign.
 *
 * Buckets:
 *   RETIRED   service is not a focus service (business loans, asset finance,
 *             equipment finance). Mark stopped publishing these in Nov 2026.
 *   NO-DEMAND occupation and non-property business framings.
 *   JUNK      brand terms, typos and harvested nonsense queries that would
 *             publish as embarrassing articles ("sallford unifersity bridging
 *             loans", "boxx creative", "box loans").
 *   STALE     a past year baked into the keyword.
 *   KEEP      everything else.
 *
 * --audit (default) classifies and prints, writing nothing.
 * --apply sets status 'skipped' on RETIRED, NO-DEMAND, JUNK and STALE rows.
 *         Status-only write, so setting a cell back to 'scheduled' restores
 *         the row. Nothing is deleted.
 *
 * Run: node requeue-for-demand.js [--apply]
 */

require('dotenv').config();
const { google } = require('googleapis');

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

// Matches src/data/serviceFocus.js — the only services still being published.
const FOCUS_SERVICES = ['bridging finance', 'bridging loans', 'development finance'];

const NO_DEMAND = [
  // occupations
  /\bfor\s+(accountants?|solicitors?|dentists?|pharmac(y|ies)|opticians?|vets?|veterinary)\b/i,
  /\bfor\s+(retailers?|manufacturers?|wholesalers?|distributors?|contractors?)\b/i,
  /\bfor\s+(hospitality|restaurants?|cafes?|pubs?|hotels?|takeaways?)\b/i,
  /\bfor\s+(transport|haulage|logistics|courier)\b/i,
  /\bfor\s+(construction|engineering|manufacturing)\s*(companies|businesses|firms)\b/i,
  /\bfor\s+(startups?|small businesses|sole traders?|franchises?|charities|partnerships)\b/i,
  /\bfor\s+(gyms?|salons?|nurseries|care homes?|schools?|ecommerce)\b/i,
  // business-lending framings with no property intent
  /\bfor\s+(vans?|trucks?|equipment|stock|premises|expansion|growth|cash\s*flow)\b/i,
  /\bcash\s*flow\s*gaps?\b/i,
];

// Brand names, harvested nonsense and misspellings. These came in from Search
// Console query harvesting and would publish as real articles if left alone.
const JUNK = [
  /\bboxx\s+creative\b/i,
  /\bbox\s+loans\b/i,
  /\bbusiness\s+lending\s+exchange\b/i,
  /\bsallford|unifersity|indepent|solictor|specialing\b/i,
];

const currentYear = new Date().getFullYear();
function isStale(keyword) {
  const years = [...keyword.matchAll(/\b(20\d{2})\b/g)].map(m => Number(m[1]));
  return years.length > 0 && years.every(y => y < currentYear);
}

function classify(row) {
  const kw = row.keyword;
  const svc = row.service.toLowerCase();
  if (svc && !FOCUS_SERVICES.some(f => svc.includes(f))) return 'RETIRED';
  if (JUNK.some(p => p.test(kw))) return 'JUNK';
  if (NO_DEMAND.some(p => p.test(kw))) return 'NO-DEMAND';
  if (isStale(kw)) return 'STALE';
  return 'KEEP';
}

async function getSheetsClient() {
  let credentials;
  if (process.env.GOOGLE_CREDENTIALS) {
    try { credentials = JSON.parse(Buffer.from(process.env.GOOGLE_CREDENTIALS, 'base64').toString('utf8')); }
    catch { credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS); }
  }
  const auth = credentials
    ? new google.auth.GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/spreadsheets'] })
    : new google.auth.GoogleAuth({ keyFile: 'google-credentials.json', scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
  return google.sheets({ version: 'v4', auth });
}

async function main() {
  const apply = process.argv.includes('--apply');

  console.log('\n=== Boxx Content Engine: Requeue For Demand ===');
  console.log(apply ? 'MODE: APPLY — flagged rows set to skipped\n'
                    : 'MODE: AUDIT — nothing written\n');

  const sheets = await getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: 'ContentEngine!A2:AC',
  });
  const rows = res.data.values || [];

  const scheduled = [];
  rows.forEach((row, i) => {
    const type   = (row[1] || '').toLowerCase().trim();
    const status = (row[2] || '').toLowerCase().trim();
    if (type !== 'blog' || status !== 'scheduled') return;
    scheduled.push({
      rowIndex: i + 2,
      publishDate: (row[3] || '').trim(),
      service: (row[5] || '').trim(),
      keyword: (row[7] || '').trim(),
    });
  });

  const buckets = { RETIRED: [], 'NO-DEMAND': [], JUNK: [], STALE: [], KEEP: [] };
  scheduled.forEach(r => buckets[classify(r)].push(r));

  console.log(`${scheduled.length} scheduled blog row(s)\n`);
  for (const [name, list] of Object.entries(buckets)) {
    console.log(`${name}: ${list.length}`);
  }

  for (const name of ['RETIRED', 'NO-DEMAND', 'JUNK', 'STALE']) {
    const list = buckets[name];
    if (!list.length) continue;
    console.log(`\n--- ${name} (${list.length}), first 20 ---`);
    list.slice(0, 20).forEach(r => console.log(`  ${r.rowIndex}  ${r.publishDate}  [${r.service}]  ${r.keyword}`));
  }

  // What the publisher reaches first once the junk is cleared. The publisher
  // takes eligible rows in sheet order, so this is the real running order.
  const today = new Date().toISOString().slice(0, 10);
  const nextUp = buckets.KEEP.filter(r => r.publishDate <= today).slice(0, 25);
  console.log(`\n--- NEXT UP after cleanup (${nextUp.length} shown of ${buckets.KEEP.filter(r => r.publishDate <= today).length} eligible) ---`);
  nextUp.forEach(r => console.log(`  ${r.rowIndex}  ${r.publishDate}  [${r.service}]  ${r.keyword}`));

  // The repossession campaign Mark approved in Nov 2026. Report whether it is
  // in the queue at all and when it is dated, because it has not published.
  const repo = scheduled.filter(r => /repossess|arrears|receiver|eviction|mortgage payment|section 21/i.test(r.keyword));
  console.log(`\n--- REPOSSESSION CAMPAIGN rows in queue: ${repo.length} ---`);
  repo.slice(0, 30).forEach(r => console.log(`  ${r.rowIndex}  ${r.publishDate}  ${r.keyword}`));

  if (!apply) {
    console.log('\nAudit only. Re-run with apply ticked to skip the flagged rows.');
    return;
  }

  // RETIRED rows are deliberately NOT skipped. SERVICE_FILTER in
  // publish-blog.yml already makes them ineligible, so they are inert, and a
  // few are mis-tagged ("commercial bridging loan rates uk" is filed under
  // Commercial Mortgage but is a bridging topic). Skipping them would throw
  // away usable topics to no benefit. Re-tag them if they are ever wanted.
  const toSkip = [...buckets['NO-DEMAND'], ...buckets.JUNK, ...buckets.STALE];
  if (!toSkip.length) { console.log('\nNothing to skip.'); return; }

  // Sheets caps the number of ranges in one batch, so chunk it.
  const CHUNK = 200;
  for (let i = 0; i < toSkip.length; i += CHUNK) {
    const slice = toSkip.slice(i, i + CHUNK);
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: 'RAW',
        data: slice.map(r => ({ range: `ContentEngine!C${r.rowIndex}`, values: [['skipped']] })),
      },
    });
    console.log(`  skipped ${Math.min(i + CHUNK, toSkip.length)}/${toSkip.length}`);
  }

  console.log(`\nSet ${toSkip.length} row(s) to skipped. ${buckets.KEEP.length} row(s) still scheduled.`);
  console.log('To reverse: set those status cells back to "scheduled".');
}

main().catch(err => { console.error(err); process.exit(1); });
