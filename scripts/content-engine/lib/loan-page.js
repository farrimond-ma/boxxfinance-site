// Which of the six loan pages (/bridging-loans/<slug>) a new bridging article
// belongs to, and the guarantee that the article links to it. The matching
// rules live in src/data/loanTypes.js so the site and the publisher agree.

const path = require('path');
const { pathToFileURL } = require('url');

const SITE = 'https://boxxfinance.co.uk';

// Repossession-campaign wording that is too loose for the site-wide rules
// (a news story about evicting a tenant is not about losing your property),
// but is unambiguous on a queued bridging topic.
const CAMPAIGN = /eviction|mortgage payment|possession order|calling[- ]up/i;

async function loanPageFor(row) {
  if (row.service !== 'Bridging Finance') return null;
  const { loanTypeForText, loanTypeBySlug } = await import(
    pathToFileURL(path.resolve(__dirname, '../../../src/data/loanTypes.js')).href);
  const text = `${row.keyword || ''} ${row.title || ''} ${row.slug || ''}`;
  const type = loanTypeForText(text) || (CAMPAIGN.test(text) ? loanTypeBySlug('stop-repossession') : null);
  return type && { slug: type.slug, title: type.title, url: `${SITE}/bridging-loans/${type.slug}` };
}

const linksTo = (html, page) => new RegExp(`href=['"](?:${SITE})?/bridging-loans/${page.slug}/?['"]`, 'i').test(html || '');

// Last step before publishing: the writer is told to link the page, but later
// rewrites can lose a link, so add one to the opening paragraph if it's gone.
function ensureLoanPageLink(html, page) {
  if (!page || linksTo(html, page)) return html;
  const sentence = `See how we arrange <a href='${page.url}'>${page.title.replace(/^B/, 'b')}</a>.`;
  return /<\/p>/i.test(html)
    ? html.replace(/<\/p>/i, (end) => ` ${sentence}${end}`)
    : `<p>${sentence}</p>${html}`;
}

module.exports = { loanPageFor, linksTo, ensureLoanPageLink };
