/**
 * Catches claims about Boxx Finance's past work that nobody can back up.
 *
 * Why this exists: the generators wrote "hundreds of Glasgow transactions",
 * "we've completed in 48 hours" and invented client stories across several
 * hundred pages. Mark's rule (30 December 2026) is no false claims. The only
 * confirmed past deals are the three in src/data/deals.js, and neither
 * publisher is given those, so anything it says about past work is made up.
 *
 * Saying what Boxx does ("we arrange bridging loans in Leeds") is fine.
 */
const DONE = 'arranged|helped|funded|placed|completed|worked|secured|sourced|supported|structured|delivered|closed|handled|assisted|financed|seen|had|noticed|found|observed|spent|pushed|released|dealt|guided';

const PATTERNS = [
  // "Once we've found a lender" is about the reader's own case, not a past one
  new RegExp(`(?<!\\b(?:once|when|after|until|if) )\\bwe(?:['’]ve| have) (?:\\w+ )?(?:${DONE})\\b`, 'i'),
  new RegExp(`\\bBoxx(?: Finance)? has (?:\\w+ )?(?:${DONE})\\b`, 'i'),
  /\bwe(?:['’]d)? (?:(?:also|often|regularly|frequently|typically|routinely|commonly|still|now|do|also) )*see\b/i,
  /\bin our experience\b|(?<!y)\bour experience\b|\bour track record\b/i,
  /\byears of experience (?:in |of )?(?:arranging|helping|funding)\b|\b(?:over|more than) a decade of\b/i,
  /\b(?:we|boxx(?: finance)?|our (?:team|brokers))\b[^.?!]{0,30}\b(?:arranged|helped|funded|completed|handled) (?:hundreds|dozens|thousands|countless|numerous)\b/i,
  /\b(?:clients?|colleagues?) of ours\b|\bone of our (?:clients|borrowers|landlords|developers)\b/i,
  // One article was written as a broker telling their own clients' stories
  /\bin my experience\b|\bclients? of mine\b|\bI(?:['’]ve| have)? (?:seen|see|worked on|lost count|always tell|been involved|arranged)\b|\bI['’]ve (?:seen|worked|lost|been)\b/,
  /(?<!\b(?:once|when|after|until|if) )\bwe had\b/i,
  /\b(?:our pipeline|our deal flow|(?:our|my) desk|through our doors)\b|\bcalls we get\b/i,
  // "Most loans we arrange in Hitchin..." implies a track record
  /\b(?:most|majority of|typical|most common|most frequent) (?:[\w’'-]+ ){1,8}?we (?:arrange|handle|place|deal with)(?! (?:both|bridging|finance|loans|funding|more|larger|smaller|the|a|auction)\b)/i,
  /\b(?:we|boxx(?: finance)?|our team) (?:recently |once |also )?(?:arranged|helped|funded|completed|placed|secured|closed)\b(?!\s*$)/i,
];

const NO_CLAIMS_RULE = `NO CLAIMS ABOUT PAST WORK (hard rule): never say or imply what Boxx Finance has done before. No numbers of loans or clients, no years of experience, no local track record, no completion speeds "we've achieved", no "we see", "we've seen" or "in our experience", and no client stories told as real. Say what Boxx does ("we arrange bridging loans for landlords") or what can happen ("a lender can decline..."). Label any example as made up: "This is an illustration, not a real client or a quote."`;

// The three real deals in src/data/deals.js. A sentence about one of them is true.
const CONFIRMED = /£3\.75m|\b11 properties\b|\b(?:32|37|44) days\b/;

const isClaim = (sentence) => !CONFIRMED.test(sentence) && PATTERNS.some((p) => p.test(sentence));

/** Sentences in a piece of HTML or plain text that claim past work. */
function findUnsupportedClaims(text) {
  return String(text || '')
    .replace(/<\/(?:p|h\d|li|td|th|dt|dd)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .split(/\n|(?<=[.?!])\s+/)
    .map((s) => s.trim())
    .filter((s) => s && isClaim(s));
}

/** Every claim in any text field of an object, including nested FAQ schema. */
function findClaimsInRecord(value) {
  if (typeof value === 'string') return findUnsupportedClaims(value);
  if (value && typeof value === 'object') return Object.values(value).flatMap(findClaimsInRecord);
  return [];
}

/** Stops a page being published with a claim in it. The run fails, and the failure watchdog reports it. */
function assertNoUnsupportedClaims(record, label) {
  const claims = [...new Set(findClaimsInRecord(record))];
  if (claims.length === 0) return;
  throw new Error(
    `${label}: not published, it makes ${claims.length} claim(s) about past work that nobody has confirmed:\n`
    + claims.map((c) => `  - ${c.slice(0, 200)}`).join('\n'),
  );
}

module.exports = { NO_CLAIMS_RULE, findUnsupportedClaims, findClaimsInRecord, assertNoUnsupportedClaims };
