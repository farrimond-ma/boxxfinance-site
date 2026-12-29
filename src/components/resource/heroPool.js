// Curated bridging-property hero images (fetched via scripts/fetch-bridging-heroes.js
// plus user-supplied shots). Wide establishing images only — tight close-ups are
// excluded because, cropped to the right of the hero behind the navy gradient,
// they show only texture rather than obvious property.
//
// Used by both location pages and bridging blog posts so no bridging page ever
// shows an off-theme (e.g. office) image. Deterministic per slug.
// 1,3-7 = Pexels property shots; 9-11 = user-supplied refurbishment/extension
// photos. (2 and 8 are close-ups, excluded — they show only texture cropped
// behind the hero gradient.)
import HERO_TOPICS from './heroTopics.json';

const HERO_POOL = [1, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25].map((i) => `/images/hero/bridging-${i}.webp`);

const slugHash = (slug) => [...String(slug)].reduce((a, c) => a + c.charCodeAt(0), 0);

// Town and county pages show a photo of the place itself. `photo` is added to the
// index by split-content.js from src/data/placePhotos.json; a place without one
// falls back to the shared pool.
export const placeHero = (page) => (page.photo ? `/images/places/${page.photo}.webp` : pickHero(page.slug));

// Pages with no specific subject (service pages).
export const pickHero = (slug) => HERO_POOL[slugHash(slug) % HERO_POOL.length];

// Bridging articles are matched to a picture of what they are about. The old
// slug hash alone put Cotswold cottages on a post about flats and a building
// site on one about listed buildings. Rules live in heroTopics.json, which the
// publisher also reads so the stored social image matches the rendered one.
const TOPICS = HERO_TOPICS.topics.map((t) => ({ ...t, re: new RegExp(t.pattern, 'i') }));
const topicImagePath = (img) => (typeof img === 'number' ? `/images/hero/bridging-${img}.webp` : img);

export const pickTopicHero = (post) => {
    const text = `${post.title || ''} ${post.slug || ''}`.replace(/-/g, ' ');
    const topic = TOPICS.find((t) => t.re.test(text));
    const images = topic ? topic.images : HERO_TOPICS.generic;
    return topicImagePath(images[slugHash(post.slug) % images.length]);
};

// Slugs with a genuinely bespoke, hand-made topical hero that should override
// the curated pool. Everything else bridging uses the pool: the content engine
// saved the SAME 4 stock photos under dozens of per-slug filenames, so a
// post's own /images/blog/<slug>.webp is NOT a reliable source of variety.
const BESPOKE_HERO_SLUGS = new Set([
    'bridging-loans-for-hmo-conversion',
    // Pool hash landed on a posh finished London terrace for a post about
    // unmortgageable property — pinned to a genuine redevelopment shot instead.
    'bridging-finance-unmortgageable-property',
]);

// The hero image for a post, used identically by the /insights cards and the
// article hero so a card always matches the page it links to.
//   - Bridging posts → a curated image matched to the post's subject
//     (pickTopicHero), unless the post is on the bespoke allowlist above.
//   - Other services → the post's own image (caller supplies any fallback).
// Re-sourcing a hero replaces the file at the SAME path, so browsers that
// already cached it keep showing the old picture (images are served with a
// 7-day max-age). Appending the version makes it a different URL, which no
// cache can answer from — the only fix that also clears images already
// cached before the change. heroVersion is the Pexels photo id, written by
// publish-personal-finance-news.js and reimage-news-posts.js.
const withVersion = (url, version) =>
    url && version ? `${url}${url.includes('?') ? '&' : '?'}v=${version}` : url;

export const heroForPost = (post) => {
    if (!post) return null;
    const own = post.heroImage || post.image || null;
    const isBridging = /bridging/i.test(post.service || '');
    if (isBridging) {
        if (own && BESPOKE_HERO_SLUGS.has(post.slug)) return withVersion(own, post.heroVersion);
        return pickTopicHero(post);
    }
    return withVersion(own, post.heroVersion);
};

export default HERO_POOL;

// Phone-sized copies exist for the shared pool and the place photos only, not for each article's own photo.
export const mobileHero = (url) =>
    /^\/images\/(?:hero|places)\/[^?]+\.webp$/i.test(url || '') ? url.replace(/\.webp$/i, '-800.webp') : url;
