#!/usr/bin/env node
//
// One-command LinkedIn re-authorisation.
//
//   node scripts/content-engine/linkedin-auth.js --who=mark
//
// Opens LinkedIn's consent screen in your browser, catches the redirect on a
// local port, exchanges the code, and prints the exact `gh secret set` command
// to run. It never prints a token to the terminal in full and never sets a
// secret by itself: you stay in control of the credential.
//
// Needs LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in the environment, and
// the redirect URI below registered in the LinkedIn app under
// Auth -> Authorized redirect URLs.

const http = require('http');
const { URL } = require('url');
const { execSync } = require('child_process');

const PORT = Number(process.env.LINKEDIN_AUTH_PORT || 5555);
const REDIRECT_URI = process.env.LINKEDIN_REDIRECT_URI || `http://localhost:${PORT}/callback`;

// openid + profile are needed to resolve the person URN via /v2/userinfo.
// w_member_social is what actually allows posting and commenting.
const SCOPES = (process.env.LINKEDIN_SCOPES || 'openid profile w_member_social').split(/\s+/);

const who = (process.argv.find(a => a.startsWith('--who=')) || '').split('=')[1];
if (!who || !['mark', 'andrew'].includes(who.toLowerCase())) {
  console.error('Usage: node scripts/content-engine/linkedin-auth.js --who=<mark|andrew>');
  process.exit(1);
}
const KEY = who.toUpperCase();

const clientId = process.env.LINKEDIN_CLIENT_ID;
const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error(
    'LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET must be set.\n' +
    'Read them from the LinkedIn app at https://www.linkedin.com/developers/apps\n' +
    'then run, in this shell:\n' +
    '  $env:LINKEDIN_CLIENT_ID="..."; $env:LINKEDIN_CLIENT_SECRET="..."'
  );
  process.exit(1);
}

const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
const authUrl = new URL('https://www.linkedin.com/oauth/v2/authorization');
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('client_id', clientId);
authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
authUrl.searchParams.set('state', state);
authUrl.searchParams.set('scope', SCOPES.join(' '));

const mask = t => (t ? `${t.slice(0, 6)}...${t.slice(-4)} (${t.length} chars)` : '(none)');

async function exchange(code) {
  const res = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Token exchange failed (${res.status}): ${text}`);
  return JSON.parse(text);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname !== new URL(REDIRECT_URI).pathname) { res.writeHead(404).end(); return; }

  const err = url.searchParams.get('error');
  if (err) {
    res.writeHead(200, { 'Content-Type': 'text/html' })
       .end(`<h2>Authorisation refused</h2><p>${err}: ${url.searchParams.get('error_description') || ''}</p>`);
    console.error(`\nLinkedIn refused: ${err} ${url.searchParams.get('error_description') || ''}`);
    server.close(); process.exit(1);
  }
  if (url.searchParams.get('state') !== state) {
    res.writeHead(400).end('State mismatch');
    console.error('\nState mismatch: ignoring this callback.');
    server.close(); process.exit(1);
  }

  try {
    const tok = await exchange(url.searchParams.get('code'));
    res.writeHead(200, { 'Content-Type': 'text/html' })
       .end('<h2>Done.</h2><p>You can close this tab and go back to the terminal.</p>');

    const accessDays = Math.round((tok.expires_in || 0) / 86400);
    console.log('\n--- Token received ---');
    console.log(`  access_token   : ${mask(tok.access_token)}, valid ~${accessDays} days`);

    if (tok.refresh_token) {
      const refreshDays = Math.round((tok.refresh_token_expires_in || 0) / 86400);
      console.log(`  refresh_token  : ${mask(tok.refresh_token)}, valid ~${refreshDays} days`);
      console.log('\nSet this one. It is the whole point: the publishers will mint');
      console.log('their own access tokens from it and stop expiring every 60 days.\n');
      console.log(`  gh secret set LINKEDIN_REFRESH_TOKEN_${KEY}`);
      console.log('\n(run that, then paste the refresh token when prompted)');
      try {
        require('fs').writeFileSync(`linkedin-refresh-${who.toLowerCase()}.txt`, tok.refresh_token);
        console.log(`\nWritten to linkedin-refresh-${who.toLowerCase()}.txt for copying.`);
        console.log('DELETE THAT FILE once the secret is set. It is a live credential.');
      } catch { /* non-fatal */ }
    } else {
      console.log('\n  No refresh_token returned.');
      console.log('  This LinkedIn app is not approved for refresh tokens, so the');
      console.log('  60-day expiry cannot be designed away and this will need');
      console.log('  redoing roughly every two months. Set the access token:\n');
      console.log(`  gh secret set LINKEDIN_ACCESS_TOKEN_${KEY}`);
      try {
        require('fs').writeFileSync(`linkedin-access-${who.toLowerCase()}.txt`, tok.access_token);
        console.log(`\nWritten to linkedin-access-${who.toLowerCase()}.txt for copying.`);
        console.log('DELETE THAT FILE once the secret is set. It is a live credential.');
      } catch { /* non-fatal */ }
    }

    // Prove the token actually works before anyone trusts it.
    const check = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${tok.access_token}` },
    });
    if (check.ok) {
      const me = await check.json();
      console.log(`\nVerified against /v2/userinfo: signed in as ${me.name || me.sub}`);
    } else {
      console.warn(`\nWARNING: /v2/userinfo returned ${check.status}. Scopes may be wrong.`);
    }
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/html' }).end(`<h2>Failed</h2><pre>${e.message}</pre>`);
    console.error(`\n${e.message}`);
    server.close(); process.exit(1);
  }
  server.close(); process.exit(0);
});

server.listen(PORT, () => {
  console.log(`Re-authorising LinkedIn for: ${KEY}`);
  console.log(`Redirect URI: ${REDIRECT_URI}`);
  console.log(`Scopes: ${SCOPES.join(' ')}`);
  console.log('\nIf LinkedIn says the redirect does not match, add the URI above to');
  console.log('the app at https://www.linkedin.com/developers/apps under');
  console.log('Auth -> Authorized redirect URLs, then run this again.\n');
  console.log('Open this in the browser where you are signed in as the right person:\n');
  console.log(authUrl.toString());
  console.log('\nWaiting for the redirect...');
  // Best effort only; the URL above is the real instruction.
  try {
    execSync(`start "" "${authUrl.toString()}"`, { stdio: 'ignore', shell: 'cmd.exe' });
  } catch { /* user opens it manually */ }
});
