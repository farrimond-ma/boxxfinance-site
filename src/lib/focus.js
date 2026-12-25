// Which articles and locations the site links to. Pages about other kinds of
// funding stay live at their own addresses and in the sitemap, but nothing on
// the site links to them (Mark's decision, December 2026).
const LINKED = /^(bridging|development|latest news|landlord guides)/i;

export const isLinked = (page) => LINKED.test(String(page?.service || '').replace(/-/g, ' ').trim());
