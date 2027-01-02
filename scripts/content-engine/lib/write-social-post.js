// Every AI-written social post goes through here, so none can go out claiming
// past work or clients that nobody has confirmed (Mark's rule, 30 December 2026).
const { NO_CLAIMS_RULE, findUnsupportedClaims } = require('./unsupported-claims');

// Client-story openers that matter in a short post. Kept out of the shared list
// because a full article can use the same words about someone else.
const STORY = [
  /\b(?:came|come|turned|reached out) to (?:us|me|Boxx)\b/i,
  /\bI (?:spoke|talked|met|worked)\b[^.?!]{0,40}\b(?:clients?|landlords?|borrowers?|investors?|developers?|homeowners?|owners?)\b/i,
  /\b(?:a|our|my) (?:recent )?client\b/i,
];

const SOCIAL_RULE = `${NO_CLAIMS_RULE}
Use only facts and figures that are in the article or news summary given to you. Never invent a statistic.
Say "bridging loans", not "bridging finance".`;

function findSocialClaims(text) {
  const stories = String(text || '').split(/\n|(?<=[.?!])\s+/).filter((s) => STORY.some((p) => p.test(s)));
  return [...new Set([...findUnsupportedClaims(text), ...stories.map((s) => s.trim())])];
}

/**
 * Runs write(rule) up to three times and returns the first post with no claims
 * in it. Throws if all three have one: no post is better than a false one, and
 * the red run is reported by the failure watchdog.
 */
async function writeSocialPost(write) {
  let claims = [];
  for (let attempt = 1; attempt <= 3; attempt++) {
    const rule = claims.length
      ? `${SOCIAL_RULE}\nYour last draft broke this rule. Do not write anything like: ${claims.join(' | ')}`
      : SOCIAL_RULE;
    const text = await write(rule);
    claims = findSocialClaims(text);
    if (claims.length === 0) return text;
    console.warn(`  Draft ${attempt} made an unconfirmed claim, rewriting: ${claims.join(' | ')}`);
  }
  throw new Error(`Not posted: three drafts all claimed past work nobody has confirmed: ${claims.join(' | ')}`);
}

module.exports = { writeSocialPost, findSocialClaims, SOCIAL_RULE };
