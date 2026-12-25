// Turns a generated article's stored HTML into the pieces the page lays out.

export const headingId = (text) =>
    'section-' + text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const ENTITIES = { '&amp;': '&', '&#39;': '’', '&rsquo;': '’', '&lsquo;': '‘', '&quot;': '"', '&ndash;': '–', '&mdash;': '—', '&pound;': '£', '&nbsp;': ' ' };
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, (e) => ENTITIES[e] || e).trim();

// Articles are written with their own FAQ section matching the FAQ schema. The
// page shows the schema's version as an accordion, so the written copy is
// removed, keeping any sections or closing paragraph that follow it. With no
// schema to show instead, the written copy stays.
function takeOutFaq(html, hasSchema) {
    if (!hasSchema) return { body: html, closing: '' };
    const m = html.match(/<h2[^>]*>\s*Frequently Asked Questions\s*<\/h2>/i);
    if (!m) return { body: html, closing: '' };
    const before = html.slice(0, m.index);
    let faq = html.slice(m.index + m[0].length);
    let after = '';
    const next = faq.search(/<h2[\s>]/i);
    if (next >= 0) { after = faq.slice(next); faq = faq.slice(0, next); }
    // A closing paragraph can only be told apart from an answer when the
    // questions are in a list, or share a paragraph with their answers.
    const end = faq.match(/(?:<\/dl>|<p>\s*<strong>(?:(?!<\/p>)[\s\S])*<\/strong>\s*<br(?:(?!<\/p>)[\s\S])*<\/p>)\s*((?:<p>(?!\s*<strong>)(?:(?!<\/p>)[\s\S])*<\/p>\s*)+)$/i);
    return { body: before + after, closing: end ? end[1] : '' };
}

export function layOutArticle(html, hasSchema) {
    const { body, closing } = takeOutFaq(html || '', hasSchema);
    const headings = [];
    const seen = new Set();
    const withIds = body
        .replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (all, attrs, inner) => {
            const text = plain(inner);
            let id = headingId(text);
            while (seen.has(id)) id += '-2';
            seen.add(id);
            headings.push({ id, text });
            return `<h2 id="${id}">${inner}</h2>`;
        })
        // Wide tables scroll on their own instead of stretching the page.
        .replace(/<table[\s\S]*?<\/table>/gi, (t) => `<div class="table-wrap" tabindex="0" role="region" aria-label="Table">${t}</div>`);
    const sections = withIds.split(/(?=<h2 id=)/i).filter((s) => s.trim());
    // The quote form goes in at the section break nearest the middle.
    const mid = sections.length < 4 ? sections.length : Math.ceil((sections.length + 1) / 2);
    return { first: sections.slice(0, mid).join(''), second: sections.slice(mid).join(''), closing, headings };
}

export const minutesToRead = (html) =>
    Math.max(1, Math.round((html || '').replace(/<[^>]+>/g, ' ').split(/\s+/).length / 230));
