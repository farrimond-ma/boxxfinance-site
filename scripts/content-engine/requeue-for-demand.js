/**
 * Boxx Finance — Requeue For Demand
 *
 * Why this exists (Dec 2026):
 * The scheduled blog queue had filled up with occupation keywords —
 * "bridging finance for accountants", "...for dentists", "...for pharmacies",
 * "...for transport companies" — which have no meaningful search demand and
 * are not about property, which is the actual business. Meanwhile Search
 * Console showed real impressions sitting at positions 20-45 for the terms
 * that matter ("bridging loans", "fast bridging loans", "bad credit bridging
 * loans", "bridging loan broker") and for repossession intent ("missed
 * mortgage payment", "how many missed mortgage payments before repossession").
 * The publisher was working the wrong list.
 *
 * What it does:
 *   --audit  (default) prints every scheduled blog row, flags which ones match
 *            the no-demand patterns, and changes nothing.
 *   --apply  sets status 'skipped' on the flagged rows. Reversible: it only
 *            rewrites the status cell, so setting them back to 'scheduled'
 *            restores them. Nothing is deleted.
 *
 * Skipping is deliberately conservative: a row is only flagged if its keyword
 * matches one of the explicit patterns below. Anything unmatched is left alone
 * and listed under KEEP so it can be reviewed by eye.
 *
 * Run: node requeue-for-demand.js [--apply]
 */

require('dotenv').config();
const { google } = require('googleapis');

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

// Occupation and sector keywords with no property intent and no real volume.
// Each pattern is anchored on "for <thing>" so that genuine property topics
// ("bridging loan for auction purchase") are never caught.
const NO_DEMAND_PATTERNS = [
  /\bfor\s+(accountants?|solicitors?|dentists?|pharmac(y|ies)|opticians?|vets?|veterinary)\b/i,
  /\bfor\s+(retailers?|manufacturers?|wholesalers?|distributors?)\b/i,
  /\bfor\s+(hospitality|restaurants?|cafes?|pubs?|hotels?|takeaways?)\b/i,
  /\bfor\s+(transport|haulage|logistics|courier)\s*(companies|businesses|firms)?\b/i,
  /\bfor\s+(construction|engineering|manufacturing)\s*(companies|businesses|firms)\b/i,
  /\bfor\s+(startups?|small businesses|sole traders?|franchises?|charities)\b/i,
  /\bfor\s+(gyms?|salons?|nurseries|care homes?|schools?)\b/i,
];

function classify(keyword) {
  const hit = NO_DEMAND_PATTERNS.find(p => p.test(keyword));
  return hit ? { skip: true, reason: hit.source.slice(0, 40) } : { skip: false };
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
  console.log(apply ? 'MODE: APPLY — flagged rows will be set to skipped\n'
                    : 'MODE: AUDIT — nothing will be written\n');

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
      rowIndex: i + 2,                 // sheet rows are 1-based with a header
      publishDate: (row[3] || '').trim(),
      service: (row[5] || '').trim(),
      keyword: (row[7] || '').trim(),
      title: (row[9] || '').trim(),
    });
  });

  console.log(`${scheduled.length} scheduled blog row(s) in the queue\n`);

  const toSkip = [];
  const toKeep = [];
  for (const r of scheduled) {
    (classify(r.keyword).skip ? toSkip : toKeep).push(r);
  }

  console.log(`--- SKIP (${toSkip.length}) — no search demand, not property ---`);
  toSkip.forEach(r => console.log(`  row ${r.rowIndex}  ${r.publishDate}  ${r.keyword}`));

  console.log(`\n--- KEEP (${toKeep.length}) — review these by eye ---`);
  toKeep.forEach(r => console.log(`  row ${r.rowIndex}  ${r.publishDate}  ${r.keyword}`));

  if (!apply) {
    console.log('\nAudit only. Re-run with --apply to set the SKIP rows to skipped.');
    return;
  }
  if (!toSkip.length) {
    console.log('\nNothing to skip.');
    return;
  }

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      valueInputOption: 'RAW',
      data: toSkip.map(r => ({
        range: `ContentEngine!C${r.rowIndex}`,
        values: [['skipped']],
      })),
    },
  });

  console.log(`\nSet ${toSkip.length} row(s) to skipped. ${toKeep.length} row(s) still scheduled.`);
  console.log('To reverse: set those status cells back to "scheduled".');
}

main().catch(err => { console.error(err); process.exit(1); });
