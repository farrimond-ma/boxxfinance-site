import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * pinterest-rss.xml: the latest bridging loan articles, each with its picture.
 *
 * Pinterest pins new items from this by itself ("Auto-publish" in its settings), which
 * needs no developer approval. rss.xml won't do: it has no pictures, and it lists every
 * article ever published, so Pinterest would pin hundreds of old ones, oldest first.
 *
 * Runs after the prerender so it can copy the picture each finished page really uses.
 * Links have no www because Pinterest rejects any that don't match the claimed website.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://boxxfinance.co.uk';
const HOW_MANY = 15;

const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const when = (p) => p.publishedAt || p.date;

const pictureFor = (post) => {
    const page = path.join(ROOT, 'dist/insights', post.slug, 'index.html');
    const html = fs.existsSync(page) ? fs.readFileSync(page, 'utf8') : '';
    const tag = (html.match(/<meta[^>]*property="og:image"[^>]*>/) || [''])[0];
    const url = (tag.match(/content="([^"]+)"/) || [])[1] || post.heroImage || '/images/hero/bridging-1.webp';
    return new URL(url.replace(/&amp;/g, '&'), SITE).href.replace('://www.', '://');
};

const posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/blogPosts.json'), 'utf8'))
    .filter((p) => p.status === 'published' && p.service === 'Bridging Finance')
    .sort((a, b) => when(b).localeCompare(when(a)))
    .slice(0, HOW_MANY);

const items = posts.map((post) => {
    const url = `${SITE}/insights/${post.slug}`;
    const picture = pictureFor(post);
    const type = /\.jpe?g(\?|$)/i.test(picture) ? 'image/jpeg' : /\.png(\?|$)/i.test(picture) ? 'image/png' : 'image/webp';
    return `        <item>
            <title>${esc(post.title)}</title>
            <link>${url}</link>
            <guid>${url}</guid>
            <pubDate>${new Date(when(post)).toUTCString()}</pubDate>
            <description>${esc(post.excerpt)}</description>
            <enclosure url="${esc(picture)}" length="0" type="${type}" />
        </item>`;
}).join('\n');

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
    <channel>
        <title>Boxx Finance: bridging loans</title>
        <link>${SITE}</link>
        <description>Plain-English guides to bridging loans from Boxx Finance.</description>
        <language>en-gb</language>
${items}
    </channel>
</rss>
`;

fs.writeFileSync(path.join(ROOT, 'dist/pinterest-rss.xml'), rss);
console.log(`✅ Pinterest feed generated with ${posts.length} articles`);
