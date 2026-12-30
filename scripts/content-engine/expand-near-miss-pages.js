/**
 * Expand the pages that rank just off page one.
 *
 * Positions 21-30 are the band worth working on: Search Console shows the
 * query, so we know what the page is being asked for, but almost nobody at
 * that depth clicks (the 21-50 band produced 25 clicks from 28,408
 * impressions). A page there is usually ranking on a query it only partly
 * answers, so the fix is to answer it properly rather than to re-title it.
 *
 * Built 2026-12-30 at Mark's request, to run every 28 days.
 *
 * What it does, per page:
 *   - takes the queries actually driving its impressions in that band
 *   - writes ONE new <h2> section answering them, with a named, dated source
 *   - inserts it before the FAQ, leaving every existing word alone
 *   - sets updatedAt
 *
 * It only ever ADDS. The December title incident came from a job that
 * rewrote what was already there on a Search Console signal, so this one is
 * deliberately additive: if the new section is wrong it can be deleted
 * without having lost anything.
 *
 *   --dry-run   report what it would expand, write nothing
 *   --limit=N   pages per run (default 3)
 */
require('dotenv').config();
const { google }   = require('googleapis');
const { Octokit }  = require('@octokit/rest');
const { createOpenAICompatClient } = require('./lib/anthropic-openai-shim');

const DRY       = process.argv.includes('--dry-run');
const LIMIT     = Number((process.argv.find(a => a.startsWith('--limit=')) || '').split('=')[1] || 3);
const WINDOW     = 28;
const SITE_GSC   = 'sc-domain:boxxfinance.co.uk';
const SITE_URL   = 'https://boxxfinance.co.uk';
const BLOG_FILE  = 'src/data/blogPosts.json';
const GH_OWNER   = process.env.GITHUB_OWNER || 'farrimond-ma';
const GH_REPO    = process.env.GITHUB_REPO  || 'boxxfinance-site';

// The band to work on, and the floor below which a page isn't worth the call.
const POS_MIN = 21, POS_MAX = 30, MIN_IMPRESSIONS = 40;

const octokit = new Octokit({ auth: process.env.GH_TOKEN || process.env.GITHUB_TOKEN });
const openai  = createOpenAICompatClient({ apiKey: process.env.ANTHROPIC_API_KEY });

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

/** Pages in the band, with the queries driving them, worst-served first. */
async function findNearMissPages() {
  const webmasters = google.webmasters({ version: 'v3', auth: await auth().getClient() });
  const startDate = dateNDaysAgo(WINDOW + 2); // GSC lags ~2 days
  const endDate   = dateNDaysAgo(2);

  const res = await webmasters.searchanalytics.query({
    siteUrl: SITE_GSC,
    requestBody: { startDate, endDate, dimensions: ['page', 'query'], rowLimit: 25000, type: 'web' },
  });

  const pages = new Map();
  for (const row of res.data.rows || []) {
    const [page, query] = row.keys;
    if (row.position < POS_MIN || row.position > POS_MAX) continue;
    if (!page.includes('/insights/')) continue; // only articles can take a new section
    const p = pages.get(page) || { page, impressions: 0, clicks: 0, queries: [] };
    p.impressions += row.impressions;
    p.clicks      += row.clicks;
    p.queries.push({ query, impressions: row.impressions, position: row.position });
    pages.set(page, p);
  }

  return [...pages.values()]
    .filter(p => p.impressions >= MIN_IMPRESSIONS)
    .map(p => ({ ...p, queries: p.queries.sort((a, b) => b.impressions - a.impressions).slice(0, 8) }))
    // Most impressions, fewest clicks: the biggest gap between being seen and being chosen.
    .sort((a, b) => (b.impressions - b.clicks * 50) - (a.impressions - a.clicks * 50))
    .slice(0, LIMIT);
}

/** One new section answering the queries the page is already ranking for. */
async function writeSection(post, queries) {
  const qList = queries.map(q => `- "${q.query}" (${q.impressions} impressions, avg position ${q.position.toFixed(1)})`).join('\n');

  const prompt = `You are writing ONE additional section for an existing article on a UK commercial finance broker's site.

ARTICLE: ${post.title}
URL: ${SITE_URL}/insights/${post.slug}

This article appears in Google for the searches below but sits around position ${POS_MIN}-${POS_MAX} and gets almost no clicks. That usually means it mentions the subject without actually answering it.

SEARCHES IT ALREADY RANKS FOR:
${qList}

EXISTING ARTICLE (so you do not repeat it):
${(post.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 6000)}

Write ONE new <h2> section that directly and fully answers what those searchers are asking. Requirements:

- 250-400 words of genuinely new information. Do not restate anything already in the article above.
- Open by answering the question in the first sentence. No preamble.
- Cite at least one named, dated official source for a figure — the FCA, Bank of England, ONS, UK Finance, HMRC or Ministry of Justice, with the body AND the period (e.g. "FCA mortgage lending statistics, Q3 2026"). Never invent a source or a figure: if you do not have a real one, write the point in hedged general terms instead and cite a real source for something you do know.
- Include one simple <table> with a header row IF two or more numeric values are genuinely being compared. Do not force one.
- Maximum bridging loan-to-value on this site is 70%. Never write a higher Boxx or general bridging LTV.
- UK English. No em dashes. Plain broker's prose, no marketing language.
- Return ONLY the HTML, starting with <h2> and nothing before it. No markdown fence, no commentary.`;

  const res = await openai.chat.completions.create({
    model: process.env.ANTHROPIC_MODEL || 'claude-opus-5',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  });

  let html = (res.choices[0].message.content || '').trim();
  html = html.replace(/^```(?:html)?\s*/i, '').replace(/```\s*$/, '').trim();
  if (!html.startsWith('<h2')) throw new Error('model did not return a section starting with <h2>');
  return html;
}

/** Put the section before the FAQ, which is where the body ends. */
function insert(content, section) {
  const faq = content.match(/<h2[^>]*>\s*Frequently Asked Questions\s*<\/h2>/i);
  if (faq) return content.slice(0, faq.index) + section + '\n' + content.slice(faq.index);
  return content + '\n' + section;
}

(async () => {
  console.log(`─── Expanding pages in positions ${POS_MIN}-${POS_MAX} (last ${WINDOW} days) ───`);
  if (DRY) console.log('DRY RUN — nothing will be written\n');

  const targets = await findNearMissPages();
  if (!targets.length) { console.log('No pages in the band above the impressions floor. Nothing to do.'); return; }

  console.log(`${targets.length} page(s) to expand:\n`);
  targets.forEach(t => console.log(`  ${t.page}\n    ${t.impressions} impressions, ${t.clicks} clicks, top query: "${t.queries[0].query}"`));
  console.log();

  const { data: file } = await octokit.repos.getContent({ owner: GH_OWNER, repo: GH_REPO, path: BLOG_FILE });
  const raw   = Buffer.from(file.content, 'base64').toString('utf8');
  const posts = JSON.parse(raw);
  const list  = Array.isArray(posts) ? posts : posts.posts;

  let changed = 0;
  for (const t of targets) {
    const slug = t.page.replace(/^https?:\/\/[^/]+/, '').replace(/^\/insights\//, '').replace(/\/$/, '');
    const post = list.find(p => p.slug === slug && p.status === 'published');
    if (!post) { console.log(`  skip ${slug}: not a published article in blogPosts.json`); continue; }

    try {
      const section = await writeSection(post, t.queries);
      const words   = section.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
      const heading = (section.match(/<h2[^>]*>(.*?)<\/h2>/i) || [, '?'])[1];
      console.log(`  ${slug}: + "${heading}" (${words} words)`);

      if (!DRY) {
        post.content   = insert(post.content, section);
        post.updatedAt = new Date().toISOString().split('T')[0];
        changed++;
      }
    } catch (err) {
      console.log(`  ${slug}: FAILED — ${err.message}`);
    }
  }

  if (DRY || !changed) { console.log(`\n${DRY ? 'Dry run complete.' : 'Nothing changed.'}`); return; }

  await octokit.repos.createOrUpdateFileContents({
    owner: GH_OWNER, repo: GH_REPO, path: BLOG_FILE,
    message: `content: expand ${changed} page(s) ranking just off page one\n\nAdds one section per page answering the queries it already ranks for in\npositions ${POS_MIN}-${POS_MAX}. Existing copy untouched.`,
    content: Buffer.from(JSON.stringify(posts, null, 2) + '\n').toString('base64'),
    sha: file.sha,
  });
  console.log(`\nExpanded ${changed} page(s) and pushed.`);
})().catch(err => { console.error('FAILED:', err.message); process.exit(1); });
