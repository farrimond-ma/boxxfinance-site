/**
 * Boxx Finance — Fix search snippets (titles and meta descriptions)
 *
 * Why this exists (Dec 2026):
 * The site ranks on page 1 for ~2,000 queries and earned 138 clicks in 90
 * days, a click-through rate of 0.15% at positions 4-10 against a normal
 * 3-8%. The cause was visible as soon as rankings were joined to what the
 * pages actually publish:
 *
 *   - 69 posts carried the boilerplate description "<Title>. Expert advice
 *     from Boxx Finance, a whole-of-market UK bridging finance broker." That
 *     is the sentence Google was showing searchers. It repeats the title and
 *     says nothing.
 *   - 28 titles were raw lowercase keywords ("Bridging loan after bankruptcy
 *     uk"), which look broken in a result list.
 *   - 38 descriptions ran past ~165 characters and were cut off mid-sentence.
 *
 * Two passes:
 *   1. OVERRIDES — hand-written titles and descriptions for the pages with
 *      real impressions, each matched to the query Search Console shows the
 *      page is actually being judged on. A page ranking for "bad credit
 *      bridging loans" should not be titled "No Credit Check".
 *   2. Generic pass — for everything else, derive a description from the
 *      article's own opening so it is specific to that page, and repair raw
 *      keyword titles.
 *
 * Never invents facts: derived descriptions are taken from text already
 * published on the page. Em dashes are stripped to match house style.
 *
 * Run: node fix-snippets.js [--apply]   (default is a dry run)
 */

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', '..', 'src', 'data', 'blogPosts.json');
const MAX_DESC = 158;   // Google truncates around 160
const MAX_TITLE = 60;

const BOILERPLATE = /Expert advice from Boxx Finance/i;

// Hand-written, query-matched. Keyed by slug.
const OVERRIDES = {
  // 27,249 impressions, the single biggest query on the site. Title did not
  // contain "HMRC" or "property inspections", which is what people search.
  'mansion-tax-hmrc-inspectors-property-valuations': {
    title: 'HMRC Mansion Tax Property Inspections: Your Rights',
    desc: 'What HMRC inspectors can and cannot do when valuing your home for the mansion tax, what they may enter, and where you are entitled to refuse.',
  },
  // Ranked for "bad credit bridging loans" while titled "No Credit Check".
  // Different intent, and the old title implies a promise we should not make.
  'bridging-lenders-no-credit-check-uk': {
    title: 'Bad Credit Bridging Loans UK: What Lenders Check',
    desc: 'Bridging lenders weigh security and exit more heavily than your credit score. What defaults, CCJs and arrears actually mean for a UK bridging loan.',
  },
  'bridging-finance-northern-ireland': {
    title: 'Bridging Loans in Northern Ireland and Belfast',
    desc: 'Which lenders cover Northern Ireland, how Belfast deals differ from the mainland, and what to expect on timescales, security and legal work.',
  },
  'bridging-loan-borrowers-over-70': {
    title: 'Bridging Loans for Over 70s: Age Limits Explained',
    desc: 'Many bridging lenders set no upper age limit, unlike mainstream mortgages. Which lenders consider over 70s, and how they assess the exit.',
  },
  'bridging-loan-after-bankruptcy-uk': {
    title: 'Bridging Loans for Bankrupts and After Bankruptcy',
    desc: 'Discharged, or still bankrupt and need property finance? How bridging lenders treat bankruptcy, annulment cases, CCJs and arrears, and what they check.',
  },
  'bridging-loan-to-release-equity-quickly-uk': {
    title: 'Bridging Loans to Release Equity Quickly in the UK',
    desc: 'How a bridging loan releases equity against property you already own, what lenders require, realistic timescales, and how the exit is assessed.',
  },
  'bridging-loans-wales': {
    title: 'Bridging Loans in Wales: Lenders, Costs and Timescales',
    desc: 'How bridging loans work for property in Wales, which lenders cover it, what drives pricing, and the local legal and valuation points that slow deals.',
  },
  'bridging-loan-credit-check': {
    title: 'Do Bridging Loans Need a Credit Check?',
    desc: 'Bridging lenders do run credit checks, but weigh them differently to mortgage lenders. What shows on your file, what matters, and what does not.',
  },
  'desktop-valuation-bridging-loan': {
    title: 'Desktop Valuations for Bridging Loans Explained',
    desc: 'A desktop valuation can save a week on a bridging case. When lenders accept one, which properties are ruled out, and the effect on your loan amount.',
  },
  'bridging-loan-case-study-examples': {
    title: 'UK Bridging Loan Case Studies: Real Examples',
    desc: 'Worked examples of UK bridging cases covering auction purchases, broken chains and refurbishments, with figures, timescales and exits set out.',
  },
  'bridging-loan-property-flip': {
    title: 'Using Bridging Loans to Flip Property in the UK',
    desc: 'How flippers fund purchase and refurbishment with bridging, what lenders need to see on the exit, and the costs that decide whether a flip pays.',
  },
  'refinancing-a-bridging-loan': {
    title: 'Refinancing a Bridging Loan: Your Options',
    desc: 'What to do as a bridging loan nears term: refinance onto a term product, extend with the current lender, or sell. How lenders assess each route.',
  },
  'bridging-loan-broker-vs-direct-lender': {
    title: 'Bridging Loan Broker or Direct Lender: Which Is Better?',
    desc: 'Going direct looks cheaper and often is not. How the two routes differ on pricing, lender choice and speed, and when each one makes sense.',
  },
  'bridging-loan-downsizing': {
    title: 'Using a Bridging Loan When Downsizing',
    desc: 'Buy the smaller home before yours sells. How downsizers use bridging loans, what it costs, and what lenders need to see to accept the sale as an exit.',
  },
  'bridging-loan-costs-breakdown': {
    title: 'Bridging Loan Costs: Rates, Fees and the Real Total',
    desc: 'Every cost on a bridging loan set out: interest, arrangement and exit fees, valuation and legals, and what the total actually comes to.',
  },
  'bridging-loan-for-barn-conversion-uk': {
    title: 'Bridging Loans for Barn Conversions in the UK',
    desc: 'How bridging funds a barn conversion purchase and the works, what lenders ask about planning and permitted development, and the common pitfalls.',
  },
  'bridging-loans-foreign-nationals-expats-uk': {
    title: 'Bridging Loans for Expats and Foreign Nationals',
    desc: 'Which UK bridging lenders accept expats and foreign nationals, the evidence they ask for, and how criteria differ across the lender panel.',
  },
};

function stripTags(html) {
  return (html || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

// House style: no em dashes anywhere in published copy.
function houseStyle(s) {
  return s.replace(/\s*—\s*/g, ', ').replace(/\s*–\s*/g, ', ').replace(/,\s*,/g, ',').replace(/\s+/g, ' ').trim();
}

function trimTo(s, max) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max + 1);
  const at = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(', '), cut.lastIndexOf(' '));
  return cut.slice(0, at > max * 0.6 ? at : max).replace(/[,.\s]+$/, '');
}

// A sentence that opens on a pronoun or a bare conjunction reads as a
// fragment once it is lifted out of the article and shown on its own in a
// result list ("They encompass factors like...", "Not bound by FCA
// regulations, they provide...").
const DANGLING_OPENER = /^(they|it|this|these|those|that|he|she|we|there|such|not|but|and|so|however|instead|also)\b/i;

// A call to action describes nothing. Lifted into a result list it tells the
// searcher only that we would like them to click, which is why these pages
// were not being clicked in the first place.
const CTA_SENTENCE = /\b(learn how|learn more|read (our|more)|check our|explore|discover (how|whether)|contact us|get in touch|find out (how|more)|see our|our services|our site|speak to|for more on|visit our)\b/i;

// A demonstrative inside the opening words points at something the searcher
// cannot see ("Lenders charge this premium for...").
const ORPHAN_REFERENCE = /^([\w,]+\s+){0,7}(this|that|these|those)\s+\w+/i;

// Build a description from the article's own opening sentences. Only whole
// sentences are used: a snippet cut off mid-clause is what we are replacing,
// so producing more of them would defeat the point.
function deriveDesc(post) {
  const text = houseStyle(stripTags(post.content));
  if (!text) return null;
  const title = (post.metaTitle || post.title || '').toLowerCase();

  const sentences = text.split(/(?<=\.)\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 40 && s.length <= MAX_DESC && /\.$/.test(s));

  const useful = sentences.filter(s =>
    !s.toLowerCase().startsWith(title.slice(0, 25)) &&
    !DANGLING_OPENER.test(s) &&
    !CTA_SENTENCE.test(s) &&
    !ORPHAN_REFERENCE.test(s) &&
    // Keyword-stuffed sentences the generator left behind, e.g. "reputable
    // bridging loan lenders uk 2026 , firms can...". Lifting one of those
    // into a result list advertises the stuffing.
    !/\b(uk|UK)\s+20\d{2}\b/.test(s) &&
    !/\s[,.]/.test(s)
  );
  if (!useful.length) return null;

  // Accumulate whole sentences while they still fit.
  let out = useful[0];
  for (let i = 1; i < useful.length; i++) {
    if (out.length >= 90) break;
    const next = `${out} ${useful[i]}`;
    if (next.length > MAX_DESC) break;
    out = next;
  }
  return out.length > MAX_DESC ? null : out;
}

const SMALL = new Set(['a','an','and','as','at','but','by','for','from','in','of','on','or','the','to','vs','with','your']);
function titleCase(s) {
  return s.split(/\s+/).map((w, i, arr) => {
    const bare = w.toLowerCase();
    if (bare === 'uk') return 'UK';
    if (bare === 'hmo') return 'HMO';
    if (bare === 'ltd') return 'Ltd';
    if (i !== 0 && i !== arr.length - 1 && SMALL.has(bare)) return bare;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}

// "Bridging loan after bankruptcy uk" reads as a dropped keyword, not a
// headline. Detects a title that is all lower case after the first word.
function isRawKeywordTitle(t) {
  const words = t.trim().split(/\s+/);
  if (words.length < 3) return false;
  const rest = words.slice(1);
  const capitalised = rest.filter(w => /^[A-Z]/.test(w)).length;
  return capitalised === 0;
}

function main() {
  const apply = process.argv.includes('--apply');
  const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const posts = Array.isArray(raw) ? raw : raw.posts;

  let overridden = 0, descFixed = 0, titleFixed = 0, trimmed = 0, skipped = 0;
  const log = [];

  for (const post of posts) {
    if (post.status !== 'published') continue;
    const before = { t: post.metaTitle || post.title, d: post.metaDescription };

    const ov = OVERRIDES[post.slug];
    if (ov) {
      post.metaTitle = ov.title;
      post.metaDescription = ov.desc;
      overridden++;
      log.push(`OVERRIDE  ${post.slug}\n   title: ${before.t}\n       -> ${ov.title}\n   desc : ${(before.d || '').slice(0, 80)}...\n       -> ${ov.desc}`);
      continue;
    }

    let changed = false;

    const title = post.metaTitle || post.title || '';
    if (isRawKeywordTitle(title)) {
      const fixed = trimTo(titleCase(title), MAX_TITLE);
      if (fixed !== title) { post.metaTitle = fixed; titleFixed++; changed = true;
        log.push(`TITLE     ${post.slug}\n   ${title}\n-> ${fixed}`); }
    }

    const desc = post.metaDescription || '';
    const repeatsTitle = desc.toLowerCase().startsWith((post.title || '').toLowerCase().slice(0, 30));
    if (BOILERPLATE.test(desc) || repeatsTitle || !desc.trim()) {
      const derived = deriveDesc(post);
      if (derived && derived.length > 60) {
        post.metaDescription = derived; descFixed++; changed = true;
        log.push(`DESC      ${post.slug}\n   ${desc.slice(0, 90)}\n-> ${derived}`);
      } else { skipped++; }
    } else if (desc.length > 165) {
      post.metaDescription = trimTo(houseStyle(desc), MAX_DESC); trimmed++; changed = true;
    }

    if (!changed) continue;
  }

  console.log(log.join('\n\n'));
  console.log('\n=== Summary ===');
  console.log(`hand-written overrides : ${overridden}`);
  console.log(`descriptions rewritten : ${descFixed}`);
  console.log(`descriptions trimmed   : ${trimmed}`);
  console.log(`titles repaired        : ${titleFixed}`);
  console.log(`could not derive       : ${skipped}`);

  if (!apply) { console.log('\nDry run. Re-run with --apply to write.'); return; }
  fs.writeFileSync(FILE, JSON.stringify(raw, null, 2) + '\n');
  console.log('\nWritten to src/data/blogPosts.json');
}

main();
