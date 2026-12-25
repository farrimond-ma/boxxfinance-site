// Guards the first and last words of a generated article.
//
// Every rewrite pass returns the whole article, and twice the model damaged the
// edges: one article went live opening with its own working note ("I'll expand
// this article significantly..."), another with its first words missing ("ter
// the lender's response follows..."). Nothing looked at the opening.

const NOTE = /^(?:sure|certainly|of course|okay|ok|understood|great|here(?:'|’)?s|here (?:is|are)|below is|i(?:'|’)(?:ll|ve|m)|i (?:will|have|am)|let me|note:|the (?:article|html|following)|this (?:version|article|expanded))\b/i;
const BLOCK = 'p|h2|h3|ul|ol|dl|div|section|table|blockquote|figure';

/** Remove a working note left before the first block or after the last one. */
function stripNotes(html) {
  let out = (html || '').trim();
  const first = out.search(new RegExp(`<(?:${BLOCK})\\b`, 'i'));
  if (first > 0 && NOTE.test(out.slice(0, first).trim())) out = out.slice(first);
  const end = out.lastIndexOf('>') + 1;
  if (end > 0 && NOTE.test(out.slice(end).trim())) out = out.slice(0, end);
  // The same note wrapped in its own paragraph, when it talks about the article.
  out = out.replace(/^<p[^>]*>([^<]*)<\/p>\s*/i, (all, text) =>
    NOTE.test(text.trim()) && /\b(?:article|html|headings?|tags?|word count)\b/i.test(text) ? '' : all);
  return out.trim();
}

/** What is wrong with how the article starts, or null when it is fine. */
function openingProblem(html) {
  const text = (html || '').trim();
  if (!new RegExp(`^<(?:${BLOCK})\\b`, 'i').test(text)) return `does not start with a proper paragraph: "${text.slice(0, 80)}"`;
  const words = text.slice(0, 2000).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/^["'“‘(£]*[A-Z0-9]/.test(words)) return `starts mid-sentence: "${words.slice(0, 80)}"`;
  return null;
}

/** A rewrite with any note removed, or `previous` if its opening is damaged. */
function keepOpening(rewritten, previous, step) {
  const cleaned = stripNotes(rewritten);
  const problem = openingProblem(cleaned);
  if (!problem) return cleaned;
  console.warn(`  ${step}: rewritten article ${problem} — keeping the version before it`);
  return previous;
}

module.exports = { stripNotes, openingProblem, keepOpening };
