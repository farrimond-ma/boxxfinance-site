// Shared LinkedIn token handling for the publishers.
//
// Why this exists: LinkedIn member access tokens last 60 days. The publishers
// used to read a hard-coded access token straight out of a GitHub secret,
// which meant the whole thing silently stopped working every two months. It
// last posted successfully on 2026-08-20 and was still failing on 2026-12-23,
// four months and 100+ failed runs later, because nobody was reading the
// watchdog issues it was filing.
//
// The fix is to store a REFRESH token instead. Refresh tokens last 365 days
// and can mint a fresh access token on every run, so the publishers stop
// depending on a value that rots. Run linkedin-auth.js once a year to renew.
//
// Falls back to the old static access token if no refresh token is set, so
// nothing breaks while the secrets are being switched over.

const WHO = { mark: 'MARK', andrew: 'ANDREW' };

function whoKey(author = '') {
  return author.toLowerCase().includes('andrew') ? WHO.andrew : WHO.mark;
}

// Days left on an access token, from the expires_at we record alongside it.
// Returns null when unknown, which callers treat as "cannot tell", not "fine".
function daysLeft(expiresAtIso) {
  if (!expiresAtIso) return null;
  const ms = new Date(expiresAtIso).getTime() - Date.now();
  return Number.isFinite(ms) ? Math.floor(ms / 86400000) : null;
}

async function mintFromRefreshToken(refreshToken) {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET not set, cannot refresh');
  }
  const res = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  const body = await res.text();
  if (!res.ok) {
    // A dead refresh token is the one failure a human has to act on, so say
    // so in terms that make the next step obvious in the run log.
    throw new Error(
      `LinkedIn refresh failed (${res.status}): ${body}\n` +
      `  -> Run: node scripts/content-engine/linkedin-auth.js --who=<mark|andrew>`
    );
  }
  const json = JSON.parse(body);
  return {
    accessToken: json.access_token,
    expiresInDays: Math.round((json.expires_in || 0) / 86400),
  };
}

/**
 * Resolve a usable access token for an author.
 * Prefers the refresh-token flow; falls back to a static access token.
 */
async function getAccessToken(author) {
  const key = whoKey(author);
  const refresh = process.env[`LINKEDIN_REFRESH_TOKEN_${key}`];

  if (refresh) {
    const { accessToken, expiresInDays } = await mintFromRefreshToken(refresh);
    console.log(`  Minted a fresh access token for ${key} (valid ~${expiresInDays} days)`);
    return accessToken;
  }

  const stat = process.env[`LINKEDIN_ACCESS_TOKEN_${key}`];
  if (!stat) {
    throw new Error(
      `No LinkedIn credentials for ${key}. Set LINKEDIN_REFRESH_TOKEN_${key} ` +
      `(preferred) or LINKEDIN_ACCESS_TOKEN_${key}.\n` +
      `  -> Run: node scripts/content-engine/linkedin-auth.js --who=${key.toLowerCase()}`
    );
  }
  console.warn(
    `  WARNING: using a static access token for ${key}. These expire after 60 ` +
    `days and are why this job silently stopped for four months in 2026. ` +
    `Switch to a refresh token with linkedin-auth.js.`
  );
  return stat;
}

module.exports = { getAccessToken, mintFromRefreshToken, whoKey, daysLeft };
