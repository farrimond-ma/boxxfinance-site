// Tells Bing (and the other IndexNow search engines, not Google) which pages are new
// or changed, or gone.
//
//   node scripts/indexnow.js manifest <out.json>           after a build: a fingerprint of every page
//   node scripts/indexnow.js submit <new.json> <sent.json> after the deploy: send what differs
//
// Only a page's own words count, so a redesign or a new "keep reading" card doesn't
// report 700 pages as changed. <sent.json> is updated only once the pages have been
// accepted, so anything that fails is sent again after the next deploy.
import fs from 'fs';
import process from 'process';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'boxxfinance.co.uk';
const SITE = `https://${HOST}`;

// The key is the name of the text file in public/ that proves the site is ours. It is public by design.
const key = () => {
    const files = fs.readdirSync(path.join(ROOT, 'public')).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
    if (files.length !== 1) throw new Error(`Expected one IndexNow key file in public/, found ${files.length}`);
    return files[0].slice(0, -4);
};

const fingerprint = (html) => {
    const pick = (re) => (html.match(re) || [''])[0];
    const own = pick(/<title[^>]*>[^<]*<\/title>/)
        + pick(/<meta[^>]*name="description"[^>]*>/)
        + pick(/<h1[\s\S]*?<\/h1>/)
        + (pick(/<article[\s\S]*?<\/article>/) || pick(/<main[\s\S]*?<\/main>/));
    return crypto.createHash('sha1').update(own.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
        + pick(/<meta[^>]*name="description"[^>]*>/)).digest('hex').slice(0, 12);
};

function manifest(out) {
    const dist = path.join(ROOT, 'dist');
    const urls = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
    const pages = {};
    for (const url of urls) {
        const route = url.replace(SITE, '').replace(/^\/|\/$/g, '');
        const file = [path.join(dist, route, 'index.html'), path.join(dist, `${route}.html`)].find((f) => fs.existsSync(f));
        if (!file) throw new Error(`No built page for ${url}`);
        pages[url] = fingerprint(fs.readFileSync(file, 'utf8'));
    }
    if (!urls.length) throw new Error('The sitemap is empty');
    fs.writeFileSync(out, JSON.stringify(pages));
    console.log(`Fingerprinted ${urls.length} pages`);
}

async function submit(newFile, sentFile) {
    const now = JSON.parse(fs.readFileSync(newFile, 'utf8'));
    const sent = fs.existsSync(sentFile) ? JSON.parse(fs.readFileSync(sentFile, 'utf8')) : {};
    const urlList = [...new Set([...Object.keys(now), ...Object.keys(sent)])].filter((u) => now[u] !== sent[u]);
    console.log(`${urlList.length} of ${Object.keys(now).length} pages are new, changed or gone`);
    urlList.slice(0, 20).forEach((u) => console.log(`  ${u}`));
    if (process.env.DRY_RUN) return;
    if (urlList.length) {
        const k = key();
        const body = JSON.stringify({ host: HOST, key: k, keyLocation: `${SITE}/${k}.txt`, urlList });
        let last = '';
        for (let attempt = 1; ; attempt++) {
            try {
                const res = await fetch('https://api.indexnow.org/indexnow', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json; charset=utf-8' },
                    body,
                    signal: AbortSignal.timeout(30000),
                });
                if (res.status === 200 || res.status === 202) { console.log(`Accepted (${res.status})`); break; }
                last = `${res.status} ${(await res.text()).slice(0, 300)}`;
            } catch (e) { last = e.message; }
            if (attempt === 3) throw new Error(`IndexNow did not accept the pages: ${last}`);
            await new Promise((r) => setTimeout(r, 20000));
        }
    }
    fs.mkdirSync(path.dirname(sentFile), { recursive: true });
    fs.writeFileSync(sentFile, JSON.stringify(now));
}

const [mode, a, b] = process.argv.slice(2);
if (mode === 'manifest' && a) manifest(a);
else if (mode === 'submit' && a && b) await submit(a, b);
else { console.error('Usage: indexnow.js manifest <out> | submit <new> <sent>'); process.exit(1); }
