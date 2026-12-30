require('dotenv').config();
const { Octokit } = require('@octokit/rest');
const { createOpenAICompatClient } = require('./lib/anthropic-openai-shim');
const { parseModelJson, logJsonFailure } = require('./lib/parse-model-json');
const { NO_CLAIMS_RULE, assertNoUnsupportedClaims } = require('./lib/unsupported-claims');

// Structured output schema — same reason as publish-blog.js: the model embeds a
// large HTML document in a JSON string and occasionally emits an unescaped `"`
// mid-prose, which makes the whole document unparseable. A schema constrains
// decoding so quotes inside values are escaped automatically.
const LOCATION_SCHEMA = {
  type: 'object',
  properties: {
    slug:            { type: 'string' },
    title:           { type: 'string' },
    metaTitle:       { type: 'string' },
    metaDescription: { type: 'string' },
    content:         { type: 'string' },
    faqSchema: {
      type: 'object',
      properties: {
        '@type': { type: 'string' },
        mainEntity: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              '@type': { type: 'string' },
              name:    { type: 'string' },
              acceptedAnswer: {
                type: 'object',
                properties: { '@type': { type: 'string' }, text: { type: 'string' } },
                required: ['@type', 'text'],
                additionalProperties: false,
              },
            },
            required: ['@type', 'name', 'acceptedAnswer'],
            additionalProperties: false,
          },
        },
      },
      required: ['@type', 'mainEntity'],
      additionalProperties: false,
    },
  },
  required: ['slug', 'title', 'metaTitle', 'metaDescription', 'content', 'faqSchema'],
  additionalProperties: false,
};
const { google } = require('googleapis');

// ─── Clients ────────────────────────────────────────────────────────────────
const octokit = new Octokit({ auth: process.env.GH_TOKEN || process.env.GITHUB_PAT });
// Migrated from OpenAI gpt-4o to Claude (2026-07-20) via a drop-in shim. Same call sites.
const openai = createOpenAICompatClient({ apiKey: process.env.ANTHROPIC_API_KEY });

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const GITHUB_OWNER = process.env.GITHUB_OWNER;
const GITHUB_REPO = process.env.GITHUB_REPO;
const LOCATION_FILE = 'src/data/locationPages.json';

// ─── Column mapping (0-indexed) ──────────────────────────────────────────────
// A=0 id, B=1 type, C=2 status, D=3 publishDate, E=4 publishSlot
// F=5 service, G=6 city, H=7 keyword, I=8 topic, J=9 title
// K=10 slug, L=11 url, M=12 metaTitle, N=13 metaDescription, O=14 category
// P=15 contentBrief, Q=16 internalLinkService, R=17 internalLinkCity1
// S=18 internalLinkCity2, T=19 internalLinkCity3
// AA=26 jsonStatus, AB=27 publishedAt

// ─── Google Sheets Auth ──────────────────────────────────────────────────────
async function getSheetsClient() {
  let auth;
  if (process.env.GOOGLE_CREDENTIALS) {
    let credentials;
    try {
      // Try base64 decode first (GitHub Actions)
      credentials = JSON.parse(
        Buffer.from(process.env.GOOGLE_CREDENTIALS, 'base64').toString('utf8')
      );
    } catch {
      // Fall back to raw JSON (local .env)
      credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS);
    }
    auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
  } else {
    auth = new google.auth.GoogleAuth({
      keyFile: 'google-credentials.json',
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
  }
  return google.sheets({ version: 'v4', auth });
}

function buildLocationRow(i, row) {
  return retargetBridgingRow({
    rowIndex:     i + 2,
    id:           row[0] || '',
    publishDate:  row[3] || '',
    publishSlot:  (row[4] || '').toUpperCase().trim(),
    service:      row[5] || '',
    city:         row[6] || '',
    keyword:      row[7] || '',
    topic:        row[8] || '',
    title:        row[9] || '',
    slug:         row[10] || '',
    url:          row[11] || '',
    metaTitle:    row[12] || '',
    metaDescription: row[13] || '',
    category:     row[14] || '',
    contentBrief: row[15] || '',
  });
}

// The sheet's queued bridging rows were populated with "bridging finance"
// slugs/titles, but the pages target the higher-volume consumer term
// "bridging loans" (migration 2026-07-06). Normalise rows at publish time so
// the sheet doesn't need a manual rewrite. The service field is deliberately
// left as "Bridging Finance" — it's the internal identity used by
// SERVICE_FILTER and related-content grouping.
function retargetBridgingRow(row) {
  if ((row.service || '').trim().toLowerCase() !== 'bridging finance') return row;
  const swap = (s) => (s || '')
    .replace(/Bridging Finance/g, 'Bridging Loans')
    .replace(/bridging finance/g, 'bridging loans');
  row.slug = (row.slug || '').replace(/^bridging-finance-/, 'bridging-loans-');
  row.title = swap(row.title);
  row.metaTitle = swap(row.metaTitle);
  row.metaDescription = swap(row.metaDescription);
  row.keyword = swap(row.keyword);
  row.topic = swap(row.topic);
  row.contentBrief = swap(row.contentBrief);
  return row;
}

// ─── Get ALL scheduled location rows due today or earlier ────────────────────
// SERVICE_FILTER (optional env var): if set, only publish rows for that service.
// e.g. SERVICE_FILTER=Bridging Finance restricts to bridging finance locations
// during the strategic pivot period.
async function getScheduledRows(sheets) {
  const today         = new Date().toISOString().split('T')[0];
  const serviceFilter = (process.env.SERVICE_FILTER || '').trim().toLowerCase();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: 'ContentEngine!A2:AC',
  });
  const rows = res.data.values || [];

  if (serviceFilter) {
    console.log(`  SERVICE_FILTER active: only publishing "${process.env.SERVICE_FILTER}" location pages`);
  }

  const eligible = [];

  for (let i = 0; i < rows.length; i++) {
    const row         = rows[i];
    const type        = (row[1] || '').toLowerCase().trim();
    const status      = (row[2] || '').toLowerCase().trim();
    const publishDate = (row[3] || '').trim();
    const service     = (row[5] || '').trim();

    // Skip rows that don't match the service filter
    if (serviceFilter && service.toLowerCase() !== serviceFilter) continue;

    if (type === 'location' && status === 'scheduled' && publishDate <= today) {
      eligible.push(buildLocationRow(i, row));
    }
  }

  // Sort oldest-first so we always catch up in order
  eligible.sort((a, b) => {
    if (a.publishDate !== b.publishDate) return a.publishDate.localeCompare(b.publishDate);
    return a.publishSlot.localeCompare(b.publishSlot);
  });

  return eligible;
}

// ─── Get published blogs for internal linking ─────────────────────────────────
async function getPublishedBlogs(sheets, service) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: 'ContentEngine!A2:L',
  });

  const rows = res.data.values || [];
  const blogs = [];

  for (const row of rows) {
    const type    = (row[1]  || '').toLowerCase().trim();
    const status  = (row[2]  || '').toLowerCase().trim();
    const rowSvc  = (row[5]  || '').toLowerCase().trim();
    const title   = row[9]   || '';
    const url     = row[11]  || '';

    if (type === 'blog' && status === 'published' && rowSvc === service.toLowerCase() && url) {
      blogs.push({
        url: url.startsWith('http') ? url : `https://boxxfinance.co.uk${url}`,
        title,
      });
    }
  }

  return blogs.slice(0, 4);
}

// ─── Prompt: business-audience services (asset finance, invoice finance,
// commercial mortgages, business loans, etc.) — genuinely SME/business buyers ──
function businessLocationPrompt(row, serviceUrl, chatUrl, blogLinksText) {
  return `Write a location landing page for ${row.service} in ${row.city}. Return as a single JSON object with exactly these keys:

slug, title, metaTitle, metaDescription, faqSchema, content

OUTPUT FORMAT RULES:
- content must be valid HTML using only single quotes inside HTML attributes e.g. href='/path/to/page'
- Do NOT include an <h1> tag — the title is rendered separately on the page
- No markdown, backticks, code fences, or curly quotes — raw JSON only
- slug format: ${row.service.toLowerCase().replace(/\s+/g, '-').replace(/&/g, 'and')}-${row.city.toLowerCase().replace(/\s+/g, '-')} (e.g. business-loans-leeds)
- title format: "${row.service} ${row.city}" (e.g. "Business Loans Leeds")
- metaTitle format: "${row.service} in ${row.city}" — do NOT append "| Boxx Finance" or any brand suffix (the site template adds the brand automatically)

CONTENT STRUCTURE — follow this exact order:

1. OPENING PARAGRAPH (2–3 sentences, 60–80 words)
Start with clear intent matching: "Looking for ${row.service} in ${row.city}?" or similar. Directly answer why a ${row.city} business owner would come to this page. Mention Boxx Finance and link it to ${serviceUrl} using anchor text like "${row.service.toLowerCase()} for ${row.city} businesses".

2. <h2>What We Can Fund in ${row.city}</h2>
Specific types of businesses and deals common in ${row.city} — think about the actual economy of this city (manufacturing, retail, hospitality, property, logistics, professional services, etc.). What would a local business owner typically need ${row.service.toLowerCase()} for? Be specific and local — not generic. 3–4 short paragraphs or a practical list.

3. <h2>${row.city} Business Finance: What You Need to Know</h2>
THIS IS THE MOST IMPORTANT SECTION. Genuine local market insight:
- The ${row.city} business and property landscape (growth sectors, key industries, economic context)
- Common deal types and funding structures seen in this area
- Lender appetite and how it applies to ${row.city} businesses
- Any regional factors relevant to ${row.service.toLowerCase()} in this city
This must be specific to ${row.city} — not a generic paragraph with the city name swapped in. 2–3 substantive paragraphs.

4. <h2>Our ${row.service} Solutions for ${row.city} Businesses</h2>
What Boxx actually offers — amounts, terms, lender types, timescales. Link ${serviceUrl} at least once more using keyword-rich anchor text (e.g. "specialist ${row.service.toLowerCase()} solutions"). Practical and specific — no waffle. 1–2 paragraphs.

5. <h2>A Typical ${row.city} Scenario</h2>
An illustrative, realistic example of how ${row.service.toLowerCase()} works for a ${row.city} business — framed explicitly as an illustration, NOT as a specific real event. Use hedged language throughout: "For example, a ${row.city} business might..." or "A typical case looks like this:...". NEVER write "Recently, we helped..." or present invented specifics (an exact funding amount, an exact timeline, a named outcome) as if they are a real historical event — that reads as a fabricated testimonial, which is misleading to readers and a genuine risk under the ASA CAP Code for financial services advertising. Realistic ballpark figures are fine to illustrate scale (e.g. "funding of around £150,000") as long as the framing stays clearly hypothetical. 1 solid paragraph.

6. <h2>How the Process Works</h2>
Four clear steps: initial enquiry → lender matching → offer received → completion. Brief and reassuring — show it's straightforward. Use a numbered list or 4 short sentences.

7. <h2>Frequently Asked Questions</h2>
4–6 Q&As using <dl><dt><dd> tags. Questions should be exactly what a ${row.city} business owner would type into Google or ask an AI model, e.g.:
- "Can I get ${row.service.toLowerCase()} in ${row.city}?"
- "How quickly can ${row.service.toLowerCase()} be arranged in ${row.city}?"
- "What are the requirements for ${row.service.toLowerCase()} in ${row.city}?"
- "Does Boxx Finance work with businesses in ${row.city}?"
Keep answers direct and specific to ${row.city} where possible.

8. Closing CTA paragraph — this is a plain <p> with NO heading. Do NOT output "<h2>Closing CTA</h2>" or any heading for this section; the paragraph follows the FAQ directly.
Short and direct — 2–3 sentences. Encourage the reader to act now. Link to ${chatUrl} using a keyword-rich anchor — for example: "compare ${row.service.toLowerCase()} deals", "arrange ${row.service.toLowerCase()} today", "get a ${row.service.toLowerCase()} quote", or "find a ${row.service.toLowerCase()} broker in ${row.city}". NEVER use "speak to a specialist", "get in touch", "click here", or any other generic call-to-action phrase as the anchor text. End with a brief confidence statement.

WORD COUNT: Minimum 1000 words in the content field.

TONE AND QUALITY:
- Every section must feel genuinely written for ${row.city} — not a template with city name swapped
- Short paragraphs throughout
- Include natural keyword variations: "${row.service.toLowerCase()} ${row.city}", "${row.service.toLowerCase()} broker ${row.city}", "business finance ${row.city}", "SME funding ${row.city}"
- Mention "Boxx Finance" 2–3 times — as plain text, NOT as a hyperlink
- Do NOT add a link to https://boxxfinance.co.uk/#about or https://boxxfinance.co.uk/about-us
- NEVER promise or guarantee a specific outcome — no "the best rate(s)/terms/deal", "ensuring you get...", "guarantees a...". Use "competitive rates/terms" instead. Boxx cannot promise any individual applicant the best rate on the market, only access to a lender panel.
- ALWAYS use the £ symbol for money — "£50,000", never "50,000 pounds"

INTERNAL LINKS — mandatory, keyword-rich anchor text only:
- ${serviceUrl}: at least 2 links, anchor text like "${row.service.toLowerCase()} for ${row.city} businesses" or "specialist ${row.service.toLowerCase()} solutions"
- ${chatUrl}: in closing CTA — keyword-rich anchor only (see CTA rules above)
- NEVER invent URLs — only use URLs explicitly provided
- NEVER link brand names ("Boxx Finance", "Boxx") — use keyword anchors only
${blogLinksText}

faqSchema: valid @type: FAQPage object, exactly matching the FAQ section in content`;
}

// ─── Prompt: bridging loans — a consumer/property audience (homeowners,
// landlords, property developers, investors), NOT "businesses"/SMEs. Bridging
// is secured against property for a short-term purpose (chain break, auction
// purchase, refurbishment, development exit) — the audience and vocabulary
// are fundamentally different from the business-finance services above, so
// this gets its own structure rather than a bolt-on note. ─────────────────────
function bridgingLocationPrompt(row, serviceUrl, chatUrl, blogLinksText) {
  const city = row.city;
  return `Write a location landing page for bridging loans in ${city}. Return as a single JSON object with exactly these keys:

slug, title, metaTitle, metaDescription, faqSchema, content

OUTPUT FORMAT RULES:
- content must be valid HTML using only single quotes inside HTML attributes e.g. href='/path/to/page'
- Do NOT include an <h1> tag — the title is rendered separately on the page
- No markdown, backticks, code fences, or curly quotes — raw JSON only
- slug format: bridging-loans-${city.toLowerCase().replace(/\s+/g, '-')}
- title format: "Bridging Loans ${city}"
- metaTitle format: "Bridging Loans in ${city}" — do NOT append "| Boxx Finance" or any brand suffix (the site template adds the brand automatically)

AUDIENCE — this page is NOT for "businesses" or "SMEs". Bridging loans are secured
against property and used by:
- Homeowners and residential buyers: chain breaks, auction purchases, downsizing before a sale completes
- Landlords: portfolio purchases, refinancing, releasing equity
- Property developers and investors: refurbishment, conversion, development exit finance, buy-to-let
Never use "business owner", "SME", "your business", or "business finance" anywhere on this page.
The correct terms are "homeowner", "landlord", "property investor", "property developer", "borrower".

CONTENT STRUCTURE — follow this exact order:

1. OPENING PARAGRAPH (2–3 sentences, 60–80 words)
Start with clear intent matching: "Looking for a bridging loan in ${city}?" or similar. Directly answer why a ${city} homeowner, landlord, or property investor would come to this page. Mention Boxx Finance and link it to ${serviceUrl} using anchor text like "bridging loans for ${city} property".

2. <h2>What We Can Fund in ${city}</h2>
Specific property scenarios common in ${city} — residential chain breaks, auction purchases, buy-to-let refinancing, refurbishment projects, development exits, commercial-to-residential conversions. What would a local homeowner, landlord or investor typically need a bridging loan for? Be specific and local — not generic. 3–4 short paragraphs or a practical list.

3. <h2>Bridging Loans in ${city}: What You Need to Know</h2>
THIS IS THE MOST IMPORTANT SECTION. Genuine local market insight:
- The ${city} property market (housing stock, price trends, regeneration areas, popular investment areas)
- Common bridging deal types and structures seen in this area
- Lender appetite for ${city} property and how loan-to-value works locally
- Any regional factors relevant to bridging loans in this city
This must be specific to ${city} — not a generic paragraph with the city name swapped in. 2–3 substantive paragraphs.

4. <h2>Our Bridging Loan Solutions for ${city} Borrowers</h2>
What Boxx actually offers — loan amounts, terms, lender types, timescales, exit strategies (sale, remortgage, development completion). Link ${serviceUrl} at least once more using keyword-rich anchor text (e.g. "specialist bridging loan solutions"). Practical and specific — no waffle. 1–2 paragraphs.

5. <h2>A Typical ${city} Scenario</h2>
An illustrative, realistic example of how a bridging loan works for a homeowner, landlord, or property investor in ${city} — framed explicitly as an illustration, NOT as a specific real event. Use hedged language throughout: "For example, a landlord in ${city} might..." or "A typical case looks like this:...". NEVER write "Recently, we helped..." or present invented specifics (an exact loan amount, an exact timeline, a named outcome) as if they are a real historical event — that reads as a fabricated testimonial, which is misleading to readers and a genuine risk under the ASA CAP Code for financial services advertising. Realistic ballpark figures are fine to illustrate scale (e.g. "a loan of around £250,000") as long as the framing stays clearly hypothetical. 1 solid paragraph.

6. <h2>How the Process Works</h2>
Four clear steps: initial enquiry → lender matching → offer received → completion. Brief and reassuring — show it's straightforward. Use a numbered list or 4 short sentences.

7. <h2>Frequently Asked Questions</h2>
4–6 Q&As using <dl><dt><dd> tags. Questions should be exactly what a ${city} homeowner, landlord, or property investor would type into Google or ask an AI model, e.g.:
- "Can I get a bridging loan in ${city}?"
- "How quickly can a bridging loan be arranged in ${city}?"
- "What are the requirements for a bridging loan in ${city}?"
- "Does Boxx Finance arrange bridging loans in ${city}?"
Keep answers direct and specific to ${city} where possible.

8. Closing CTA paragraph — this is a plain <p> with NO heading. Do NOT output a heading for this section; the paragraph follows the FAQ directly.
Short and direct — 2–3 sentences. Link to ${chatUrl} using a keyword-rich anchor — for example: "compare bridging loan deals", "arrange a bridging loan today", "get a bridging loan quote", or "find a bridging loan broker in ${city}". NEVER use "speak to a specialist", "get in touch", "click here", or any generic call-to-action phrase as the anchor text. End with a brief confidence statement.

WORD COUNT: Minimum 1000 words in the content field.

TONE AND QUALITY:
- Every section must feel genuinely written for ${city} — not a template with city name swapped
- Short paragraphs throughout
- Include natural keyword variations: "bridging loans ${city}", "bridging loan broker ${city}", "bridging loan lender ${city}", "property finance ${city}"
- Mention "Boxx Finance" 2–3 times — as plain text, NOT as a hyperlink
- Do NOT add a link to https://boxxfinance.co.uk/#about or https://boxxfinance.co.uk/about-us
- NEVER promise or guarantee a specific outcome — no "the best rate(s)/terms/deal", "ensuring you get...", "guarantees a...". Use "competitive rates/terms" instead. Boxx cannot promise any individual borrower the best rate on the market, only access to a lender panel.
- ALWAYS use the £ symbol for money — "£50,000", never "50,000 pounds"

BRIDGING TERMINOLOGY (mandatory):
- "Bridging loans" is the ONLY primary term. Use "bridging loan" / "bridging loans" throughout. Do NOT use "bridging finance" — we are deliberately concentrating all ranking signal on "bridging loans". If a sentence would naturally reach for "bridging finance", rewrite it with "bridging loan(s)" or a neutral phrase like "short-term property finance".
- At least one <h2> must contain the phrase "Bridging Loans in ${city}"
- At least one FAQ question must use "bridging loan" phrasing
- metaDescription must include the phrase "bridging loans"
- Address BOTH audiences explicitly: homeowners/residential buyers (chain breaks, auction purchases) AND landlords/property developers/investors (refurbishment, development exits, portfolio purchases). Include local scenarios for each — do not default to one audience only.
- UK English: "bridging loan" not "bridge loan", "property" not "real estate", "solicitor" not "attorney"

INTERNAL LINKS — mandatory, keyword-rich anchor text only:
- ${serviceUrl}: at least 2 links, anchor text like "bridging loans for ${city} property" or "specialist bridging loan solutions"
- ${chatUrl}: in closing CTA — keyword-rich anchor only (see CTA rules above)
- NEVER invent URLs — only use URLs explicitly provided
- NEVER link brand names ("Boxx Finance", "Boxx") — use keyword anchors only
${blogLinksText}

faqSchema: valid @type: FAQPage object, exactly matching the FAQ section in content`;
}

// "Bridging Finance" is the internal service identity (used for SERVICE_FILTER
// and matching against stored data); the public-facing funding-solutions/
// chat-about-funding slug is "bridging-loans" (2026-07 rename).
function toPublicServiceSlug(service) {
  const raw = (service || '').toLowerCase().replace(/\s+/g, '-').replace(/&/g, 'and');
  return raw === 'bridging-finance' ? 'bridging-loans' : raw;
}

// ─── Deterministic compliance-language fixer ──────────────────────────────────
// Catches two mistakes the model makes despite the prompt-level instructions
// above: absolute rate/outcome promises ("the best rate", "ensuring you get",
// "guarantees a...") and spelled-out currency ("50,000 pounds" instead of
// "£50,000"). Found live across 64 of 340 published location pages on
// 2026-08-17 (see git history) — this runs on every new page so it can't
// recur. Deterministic regex rather than another model call: cheap, instant,
// and these are simple, well-defined phrase substitutions, not judgement calls.
function fixComplianceLanguage(text) {
  if (!text) return { text, subs: 0 };
  let subs = 0;
  const count = (replacement) => (...args) => { subs++; return replacement; };

  let out = text
    .replace(/ensuring you get the fastest decision and the best available rates/gi, count('helping you access fast decisions and competitive rates'))
    .replace(/Working with Boxx Finance guarantees a smooth, transparent loan process/g, count('Working with Boxx Finance means a smooth, transparent loan process'))
    .replace(/our expertise and local knowledge guarantee that you're in safe hands/gi, count("our expertise and local knowledge mean you're in safe hands"))
    .replace(/\bensuring you get\b/gi, count('helping you access'))
    .replace(/\bbest available rates\b/gi, count('competitive rates'))
    .replace(/\bbest available rate\b/gi, count('competitive rate'))
    .replace(/\bbest available terms\b/gi, count('competitive terms'))
    .replace(/\bbest rates\b/gi, count('competitive rates'))
    .replace(/\bbest rate\b/gi, count('competitive rate'))
    .replace(/\bbest terms\b/gi, count('competitive terms'))
    .replace(/\bbest deal\b/gi, count('competitive deal'))
    .replace(/\bsecuring the best\b/gi, count('securing a competitive'))
    // Article cleanup for the substitutions above ("the best rate" -> "the
    // competitive rate" reads wrong once "best" is no longer superlative)
    .replace(/\bthe competitive rates\b/g, count('competitive rates'))
    .replace(/\bThe competitive rates\b/g, count('Competitive rates'))
    .replace(/\bthe competitive terms\b/g, count('competitive terms'))
    .replace(/\bThe competitive terms\b/g, count('Competitive terms'))
    .replace(/\bthe competitive rate\b/g, count('a competitive rate'))
    .replace(/\bThe competitive rate\b/g, count('A competitive rate'))
    .replace(/\bthe competitive deal\b/g, count('a competitive deal'))
    .replace(/\bThe competitive deal\b/g, count('A competitive deal'))
    // "50,000 pounds" / "1.2 million pounds" -> "£50,000" / "£1.2 million"
    .replace(/([\d,]+(?:\.\d+)?)\s*(million\s+)?pounds\b/gi, (match, num, million) => {
      subs++;
      return `£${num}${million ? ' million' : ''}`;
    });

  return { text: out, subs };
}

// ─── Generate location page with OpenAI ──────────────────────────────────────
async function generateLocationPage(row, relatedBlogs) {
  console.log(`Generating location page for: ${row.service} in ${row.city}`);

  const serviceSlug = toPublicServiceSlug(row.service);
  const serviceUrl  = `https://boxxfinance.co.uk/funding-solutions/${serviceSlug}`;
  const chatUrl     = `https://boxxfinance.co.uk/chat-about-funding/${serviceSlug}`;

  const blogLinksText = relatedBlogs.length > 0
    ? `\nRelated blog posts to link naturally in the body — the title is for reference only, write a 3-5 word keyword-rich anchor (never use the raw title as anchor text):\n${relatedBlogs.map(b => `${b.url} — title: "${b.title}"`).join('\n')}`
    : '';

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 6000,
    response_format: { json_schema: { schema: LOCATION_SCHEMA } },
    messages: [
      {
        role: 'system',
        content: `You are an experienced UK commercial finance broker at Boxx Finance writing a location-specific landing page. Write as someone who knows the business finance landscape in this city, without claiming any local track record. ${NO_CLAIMS_RULE} Natural, human, advisory tone — as if speaking directly to a local business owner. Never use em dashes. Never use generic AI phrases ("in today's landscape", "navigating the challenges", etc.). No markdown, no backticks, no code fences. Return only a raw JSON object with no wrapper, no explanation.`,
      },
      {
        role: 'user',
        content: row.service === 'Bridging Finance'
          ? bridgingLocationPrompt(row, serviceUrl, chatUrl, blogLinksText)
          : businessLocationPrompt(row, serviceUrl, chatUrl, blogLinksText),
      },
    ],
  });

  // Parse AS WRITTEN \u2014 do not pre-normalise curly quotes. Claude writes
  // typographic quotes inside prose, and rewriting them to straight quotes
  // corrupts otherwise-valid JSON. See lib/parse-model-json.js.
  let page;
  try {
    page = parseModelJson(response.choices[0].message.content, { label: 'location generator' });
  } catch (err) {
    logJsonFailure(err);
    throw err;
  }

  const fixed = fixComplianceLanguage(page.content);
  if (fixed.subs > 0) {
    console.log(`  Compliance-language audit: ${fixed.subs} fix(es) applied (guarantee-style wording / spelled-out currency)`);
    page.content = fixed.text;
  }
  if (page.metaDescription) {
    page.metaDescription = fixComplianceLanguage(page.metaDescription).text;
  }

  assertNoUnsupportedClaims(page, `${row.service} in ${row.city}`);

  return page;
}

// ─── Get current locationPages.json from GitHub ───────────────────────────────
async function getLocationPagesFile() {
  const { data } = await octokit.repos.getContent({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    path: LOCATION_FILE,
  });

  // Files >1MB: contents API returns empty content but still gives the sha — fetch via blob API
  const raw = data.content && data.encoding !== 'none'
    ? data.content
    : (await octokit.git.getBlob({ owner: GITHUB_OWNER, repo: GITHUB_REPO, file_sha: data.sha })).data.content;
  const content = Buffer.from(raw, 'base64').toString('utf8');
  return { sha: data.sha, pages: JSON.parse(content) };
}

// ─── Push updated locationPages.json to GitHub ────────────────────────────────
async function pushLocationPagesFile(pages, sha, slug) {
  const content = Buffer.from(JSON.stringify(pages, null, 2)).toString('base64');

  const { data } = await octokit.repos.createOrUpdateFileContents({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    path: LOCATION_FILE,
    message: `Publish location: ${slug}`,
    content,
    sha,
    branch: 'main',
  });

  console.log(`  Pushed ${LOCATION_FILE} to GitHub`);
  // Return the new SHA so the next push in the loop doesn't conflict
  return { sha: data.content.sha };
}

// ─── Update the Google Sheet row ──────────────────────────────────────────────
async function updateSheetRow(sheets, rowIndex, slug, liveUrl, publishedAt) {
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    resource: {
      valueInputOption: 'RAW',
      data: [
        { range: `ContentEngine!C${rowIndex}`, values: [['published']] },
        { range: `ContentEngine!K${rowIndex}`, values: [[slug]] },
        { range: `ContentEngine!L${rowIndex}`, values: [[liveUrl]] },
        { range: `ContentEngine!AA${rowIndex}`, values: [['published']] },
        { range: `ContentEngine!AB${rowIndex}`, values: [[publishedAt]] },
      ],
    },
  });

  console.log(`Updated sheet row ${rowIndex} to published`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log(`=== Boxx Content Engine: Location Publisher ===`);
  console.log(`Running at: ${new Date().toISOString()}`);

  const sheets = await getSheetsClient();
  console.log('Connected to Google Sheets');

  const allDueRows = await getScheduledRows(sheets);
  if (allDueRows.length === 0) {
    // This used to return 0, so the run went green having published nothing.
    // Locations then stopped silently on 2026-08-10 and nobody noticed for 17
    // days. The queue is scheduled in advance, so empty means it needs
    // refilling — that is a real problem, not a quiet day.
    const filter = (process.env.SERVICE_FILTER || '').trim();
    const detail = filter
      ? `No location rows are due with status "scheduled" and service "${filter}". `
        + `Either the queue is exhausted, or the remaining rows are for other services and `
        + `SERVICE_FILTER is skipping them — check before assuming the former.`
      : 'No location rows are due with status "scheduled". The queue is exhausted.';
    console.error('\n❌ No location pages published.');
    console.error(`   ${detail}`);
    console.error('   Refill with the Populate Content Engine workflow (last run 2026-06-05).\n');
    if (process.env.GITHUB_STEP_SUMMARY) {
      try {
        require('fs').appendFileSync(
          process.env.GITHUB_STEP_SUMMARY,
          `## No location pages published\n\n${detail}\n\nRefill with the **Populate Content Engine** workflow.\n`,
        );
      } catch { /* non-fatal */ }
    }
    process.exit(1);
  }

  // Cap at 10 per run (raised from 5 on 2026-07-15 to drain the backlog faster)
  // — still prevents publishing the entire backlog in one run if dates go stale
  const MAX_PER_RUN = 10;
  const dueRows = allDueRows.slice(0, MAX_PER_RUN);
  console.log(`Found ${allDueRows.length} eligible location page(s); processing ${dueRows.length} this run (cap: ${MAX_PER_RUN})`);

  // Fetch the location pages file once — we'll keep adding to it
  let { sha, pages } = await getLocationPagesFile();
  console.log(`Current locationPages.json has ${pages.length} pages`);

  let published = 0;

  for (const row of dueRows) {
    console.log(`\n── Processing: ${row.service} in ${row.city} (${row.publishDate} ${row.publishSlot}) ──`);

    // Skip if slug already exists — a stale queue row for a page that was
    // published long ago, most likely from before the published-page dedup
    // check existed in the seeder. Mark the row so it stops resurfacing, but
    // record the page's REAL publish date, not today. Stamping today's date
    // here (the previous behaviour) made months-old pages look freshly
    // published on the /dashboard queue snapshot — confusing, and wrong.
    const existingPage = pages.find(p => p.slug === row.slug);
    if (existingPage) {
      console.log(`  Slug "${row.slug}" already exists — marking as published and skipping generation`);
      const realPublishedAt = existingPage.publishedAt || row.publishDate || new Date().toISOString();
      await updateSheetRow(sheets, row.rowIndex, row.slug, `https://boxxfinance.co.uk/locations/${row.slug}`, realPublishedAt);
      continue;
    }

    const relatedBlogs = await getPublishedBlogs(sheets, row.service);
    console.log(`  Found ${relatedBlogs.length} published blogs for ${row.service}`);

    const page = await generateLocationPage(row, relatedBlogs);
    console.log(`  Generated: ${page.title}`);

    const slug = row.slug || page.slug;
    const url = `/locations/${slug}`;
    const publishedAt = new Date().toISOString();
    const fullUrl = `https://boxxfinance.co.uk${url}`;

    const newPage = {
      id: Date.now() + published,  // ensure unique ids when publishing multiple
      status: 'published',
      slug,
      title: row.title || page.title,
      // Strip any brand suffix — SEO.jsx appends the brand, so a baked-in
      // suffix renders a doubled "| Boxx ... | Boxx ..." title tag
      metaTitle: (row.metaTitle || page.metaTitle || '')
        .replace(/(\s*\|\s*Boxx Finance)+\s*$/i, '').trim(),
      metaDescription: row.metaDescription || page.metaDescription,
      location: row.city,
      service: row.service,
      publishDate: row.publishDate,
      publishedAt,
      faqSchema: page.faqSchema || null,
      content: page.content,
    };

    pages.push(newPage);

    // Push updated file and get new SHA for the next iteration
    ({ sha } = await pushLocationPagesFile(pages, sha, slug));
    await updateSheetRow(sheets, row.rowIndex, slug, fullUrl, publishedAt);

    console.log(`  Published: ${fullUrl}`);
    published++;
  }

  // The empty-queue path above exits 1, but reaching here having published
  // nothing was still a green run — every due row can hit the "slug already
  // exists" skip, mark itself published, and leave `published` at 0. That is
  // what the daily runs were quietly doing through August: rows were due,
  // none produced a page, and GitHub showed success every morning.
  if (published === 0) {
    const detail =
      `${dueRows.length} row(s) were due but none produced a page — every one already existed in `
      + `${LOCATION_FILE} and was marked published. The queue is holding rows for pages that are `
      + `already live, so it needs refilling with genuinely new cities rather than re-running.`;
    console.error('\n❌ No location pages published.');
    console.error(`   ${detail}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      try {
        require('fs').appendFileSync(
          process.env.GITHUB_STEP_SUMMARY,
          `## No location pages published\n\n${detail}\n\nRefill with the **Populate Content Engine** workflow.\n`,
        );
      } catch { /* non-fatal */ }
    }
    process.exit(1);
  }

  console.log(`\n=== Done! Published ${published} location page(s) ===`);
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
