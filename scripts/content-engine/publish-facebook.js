require('dotenv').config();
const { plainSocialText } = require('./lib/plain-social-text');
const { writeSocialPost } = require('./lib/write-social-post');
const GITHUB_OWNER = process.env.GITHUB_OWNER || 'farrimond-ma';
const GITHUB_REPO  = process.env.GITHUB_REPO  || 'boxxfinance-site';
const BLOG_FILE    = 'src/data/blogPosts.json';
const SITE_URL     = 'https://boxxfinance.co.uk';
const LOOKBACK_DAYS = 3;
const octokit = new (require('@octokit/rest').Octokit)({ auth: process.env.GH_TOKEN || process.env.GITHUB_TOKEN });

async function getBlogPostsFile() {
  const { data } = await octokit.repos.getContent({ owner: GITHUB_OWNER, repo: GITHUB_REPO, path: BLOG_FILE });
  // Files >1MB: contents API returns empty content but still gives the sha — fetch via blob API
  const content = data.content && data.encoding !== 'none'
    ? data.content
    : (await octokit.git.getBlob({ owner: GITHUB_OWNER, repo: GITHUB_REPO, file_sha: data.sha })).data.content;
  return { sha: data.sha, posts: JSON.parse(Buffer.from(content, 'base64').toString('utf8')) };
}
async function pushBlogPostsFile(posts, message) {
  const { data: latest } = await octokit.repos.getContent({ owner: GITHUB_OWNER, repo: GITHUB_REPO, path: BLOG_FILE });
  await octokit.repos.createOrUpdateFileContents({
    owner: GITHUB_OWNER, repo: GITHUB_REPO, path: BLOG_FILE,
    message, sha: latest.sha, branch: 'main',
    content: Buffer.from(JSON.stringify(posts, null, 2)).toString('base64'),
  });
}
const SERVICE_FILTER = process.env.SERVICE_FILTER || '';
function getUnpostedBlog(posts, flag) {
  const today = new Date().toISOString().split('T')[0];
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - LOOKBACK_DAYS);
  const cutoffDate = cutoff.toISOString().split('T')[0];
  return posts.filter(p =>
    p.status === 'published' && !p[flag] &&
    // Use the real publish timestamp, not the (possibly long-past) scheduled
    // date — a backlogged post that finally goes live days late must still
    // get its 3-day window from *today*, not from its stale scheduled date.
    // Posts published before this field existed have no publishedAt and are
    // deliberately excluded rather than flooding social all at once.
    p.publishedAt && p.publishedAt.slice(0, 10) >= cutoffDate && p.publishedAt.slice(0, 10) <= today &&
    (!SERVICE_FILTER || p.service === SERVICE_FILTER)
  ).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))[0] || null;
}
function getArticleText(post, maxLen) {
  if (!post.content) return '';
  return post.content.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<[^>]+>/g,' ')
    .replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().substring(0, maxLen || 2000);
}
function getImageUrl(post) {
  if (post.heroImage) return post.heroImage.startsWith('http') ? post.heroImage : `${SITE_URL}${post.heroImage}`;
  const serviceKey = (post.service || '').toLowerCase().replace(/\s+/g,'-');
  const pillar = { 'bridging-finance':'/images/blog/bridging-finance-1.webp','development-finance':'/images/blog/development-finance-1.webp',
    'commercial-mortgage':'/images/blog/commercial-mortgage-1.webp','commercial-mortgages':'/images/blog/commercial-mortgage-1.webp',
    'invoice-finance':'/images/blog/invoice-finance-1.webp','asset-finance':'/images/blog/asset-finance-1.webp',
    'working-capital':'/images/blog/working-capital-1.webp','trade-finance':'/images/blog/trade-finance-1.webp',
    'business-loans':'/images/blog/business-loans-1.webp','cashflow-finance':'/images/blog/cashflow-finance-1.webp',
    'mezzanine-finance':'/images/blog/mezzanine-finance-1.webp','structured-finance':'/images/blog/structured-finance-1.webp' };
  return `${SITE_URL}${pillar[serviceKey] || '/header_bg.png'}`;
}
const Anthropic = require('@anthropic-ai/sdk');
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const FB_PAGE_ID = process.env.FACEBOOK_PAGE_ID;
const FB_TOKEN   = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
const FB_API_VER = 'v21.0';

async function generateFacebookPost(post) {
  const text = getArticleText(post, 2000);
  const url  = post.url.startsWith('http') ? post.url : SITE_URL + post.url;
  const prompt = text
    ? 'Write a Facebook post for Boxx Finance based on this article.\nTitle: ' + post.title + '\nURL: ' + url + '\nContent: ' + text + '\n\nPost requirements:\n- 80-120 words, punchy and mobile-friendly\n- Opens with question or bold statement from the article\n- 2-3 relevant emojis\n- Ends with CTA to read more\n- Include URL on own line then 3 hashtags\n\nFormat:\nPOST:\n[text]\n\n' + url + '\n#tag1 #tag2 #tag3'
    : 'Write a Facebook post for Boxx Finance about "' + post.title + '".\n80-120 words, 2-3 emojis, CTA.\nURL: ' + url + '\n\nPOST:\n[text]\n\n' + url + '\n#tag1 #tag2 #tag3';
  const t = await writeSocialPost(async (rule) => {
    const r = await anthropic.messages.create({ model:'claude-haiku-4-5-20251001', max_tokens:500, messages:[{role:'user',content:prompt + '\n\n' + rule}] });
    return r.content[0].type === 'text' ? plainSocialText(r.content[0].text) : '';
  });
  return (t.match(/POST:\n([\s\S]*)/) || ['',t])[1].trim();
}

// Exchange system user token for Page Access Token.
// System user tokens are User tokens — posting to a Page requires a Page token.
async function getPageToken() {
  const res = await fetch(
    'https://graph.facebook.com/' + FB_API_VER + '/' + FB_PAGE_ID +
    '?fields=access_token&access_token=' + FB_TOKEN
  );
  const data = await res.json();
  if (data.access_token) {
    console.log('  Page Access Token obtained via /page?fields=access_token');
    return data.access_token;
  }
  // Fallback: try /me/accounts
  const acctRes = await fetch(
    'https://graph.facebook.com/' + FB_API_VER + '/me/accounts?access_token=' + FB_TOKEN
  );
  const acctData = await acctRes.json();
  const page = (acctData.data || []).find(p => p.id === FB_PAGE_ID);
  if (page?.access_token) {
    console.log('  Page Access Token obtained via /me/accounts');
    return page.access_token;
  }
  console.log('  Could not get Page Access Token — using stored token as fallback');
  return FB_TOKEN;
}

// Facebook caches whatever og:image it first scrapes for a URL and does not
// reliably re-scrape on its own — Mark reported posts showing an image that
// hadn't been used on the site "for weeks", even though the live page's
// og:image (heroForPost, same logic the page itself uses) was already
// correct. The fix isn't a site change — it's forcing Facebook to actually
// re-scrape the URL right before posting, via the Graph API's official
// scrape=true parameter (the same thing the Sharing Debugger UI does).
async function forceFacebookRescrape(url, pageToken) {
  try {
    const res = await fetch('https://graph.facebook.com/' + FB_API_VER + '/?id=' + encodeURIComponent(url) + '&scrape=true', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + pageToken },
    });
    const data = await res.json();
    if (data.error) {
      console.warn('  OG re-scrape failed (non-fatal): ' + JSON.stringify(data.error));
    } else {
      console.log('  Forced fresh OG scrape for ' + url);
    }
  } catch (err) {
    console.warn('  OG re-scrape request failed (non-fatal): ' + err.message);
  }
}

async function postToFacebook(postText, articleUrl) {
  if (!FB_PAGE_ID || !FB_TOKEN) throw new Error('FACEBOOK_PAGE_ID and FACEBOOK_PAGE_ACCESS_TOKEN required');

  const pageToken = await getPageToken();

  if (articleUrl) await forceFacebookRescrape(articleUrl, pageToken);

  // Facebook auto-scrapes the OG image from the link URL — no need to pass picture param
  // (passing picture requires domain ownership verification which is unreliable).
  // The forced re-scrape above ensures it picks up the CURRENT image, not a
  // stale cached one from whenever this URL was first shared anywhere.
  const body = { message: postText };
  if (articleUrl) body.link = articleUrl;

  const res = await fetch('https://graph.facebook.com/' + FB_API_VER + '/' + FB_PAGE_ID + '/feed', {
    method:'POST', headers:{ Authorization:'Bearer ' + pageToken, 'Content-Type':'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('Facebook API: ' + await res.text());
  const data = await res.json();
  if (data.error) throw new Error('Facebook API error: ' + JSON.stringify(data.error));
  return data.id || '';
}

async function main() {
  console.log('[Facebook Publisher]');
  const { posts } = await getBlogPostsFile();

  // POST_SLUG targets one article regardless of the 3-day window, for a post that
  // matters on its own (a company announcement, say) and would otherwise age out of the
  // queue unposted. Still refuses to post the same article twice.
  const slug = (process.env.POST_SLUG || '').trim();
  let post;
  if (slug) {
    post = posts.find(p => p.slug === slug) || null;
    if (!post) { console.error('POST_SLUG "' + slug + '" matches no post.'); process.exit(1); }
    if (post.status !== 'published') { console.error('"' + slug + '" is not published.'); process.exit(1); }
    if (post.fbPosted) { console.log('"' + slug + '" has already been posted to Facebook. Nothing to do.'); return; }
  } else {
    post = getUnpostedBlog(posts, 'fbPosted');
  }
  if (!post) { console.log('No unposted blogs in the last 3 days.'); return; }
  console.log('Found: "' + post.title + '" (' + post.date + ')');
  const postText   = await generateFacebookPost(post);
  const articleUrl = post.url.startsWith('http') ? post.url : SITE_URL + post.url;
  let fbSuccess = false;
  try {
    const id = await postToFacebook(postText, articleUrl);
    post.fbPosted = true;
    fbSuccess = true;
    console.log('Facebook posted: ' + id);
  } catch (err) {
    console.error('Facebook failed: ' + err.message);
    console.error('Post NOT marked as fbPosted — will retry next run.');
  }
  if (fbSuccess) {
    await pushBlogPostsFile(posts, 'social: facebook posted for ' + post.slug);
  } else {
    console.error('Skipping git commit — nothing was successfully posted.');
    process.exit(1); // a failed attempt should show red, not green
  }
  console.log('Done.');
}
main().catch(err => { console.error('Fatal:', err.message); process.exit(1); });