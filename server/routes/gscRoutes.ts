/**
 * Google Search Console Backend Routes (/api/gsc/*)
 * Enforces Firebase Auth verification, CSRF state protection, AES-256-GCM token storage,
 * and server-only communication with Google OAuth & Search Console API v3.
 */
import express from 'express';
import { verifyFirebaseBearerToken } from '../services/firebaseAuthVerify.ts';
import {
  createSignedOAuthState,
  decryptSecret,
  encryptSecret,
  verifySignedOAuthState,
} from '../services/crypto.ts';
import {
  deleteGscConnection,
  getGscConnection,
  GscConnectionSecretRecord,
  parseCookies,
  saveGscConnection,
  toPublicGscStatus,
} from '../services/gscVault.ts';
import {
  buildGoogleAuthUrl,
  exchangeAuthCodeForTokens,
  fetchGscSites,
  fetchGoogleUserEmail,
  getGoogleOAuthConfig,
  GSC_READONLY_SCOPE,
  queryGscSearchAnalytics,
  refreshGoogleAccessToken,
  revokeGoogleToken,
} from '../services/gscApi.ts';

const OAUTH_NONCE_COOKIE = 'gsc_oauth_nonce';

export const gscRouter = express.Router();

function getRequestOrigin(req: express.Request): string {
  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl && appUrl !== 'MY_APP_URL') return new URL(appUrl).origin;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('APP_URL must be configured in production; request Host headers are not trusted for OAuth origins.');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

async function getValidAccessTokenForUser(
  userId: string,
  req: express.Request,
  res: express.Response
): Promise<{ accessToken: string; record: GscConnectionSecretRecord }> {
  const record = await getGscConnection(userId, req);
  if (!record) {
    const err = new Error('Google Search Console is not connected for this account.');
    (err as Error & { code?: string; status?: number }).code = 'NOT_CONNECTED';
    (err as Error & { status?: number }).status = 404;
    throw err;
  }

  // Return cached access token if still valid for > 60 seconds
  if (
    record.encryptedAccessToken &&
    record.accessTokenExpiresAt &&
    Date.now() < record.accessTokenExpiresAt - 60_000
  ) {
    try {
      const token = decryptSecret(record.encryptedAccessToken);
      if (token) return { accessToken: token, record };
    } catch {
      // Fall through to refresh
    }
  }

  const oauthConfig = getGoogleOAuthConfig(req);
  if (!oauthConfig) {
    const err = new Error('Google OAuth client credentials are not configured on the server.');
    (err as Error & { code?: string; status?: number }).code = 'OAUTH_NOT_CONFIGURED';
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const refreshToken = decryptSecret(record.encryptedRefreshToken);
  const refreshed = await refreshGoogleAccessToken(refreshToken, oauthConfig);

  const updated: GscConnectionSecretRecord = {
    ...record,
    encryptedAccessToken: encryptSecret(refreshed.access_token),
    accessTokenExpiresAt: Date.now() + (refreshed.expires_in || 3600) * 1000,
    ...(refreshed.refresh_token ? { encryptedRefreshToken: encryptSecret(refreshed.refresh_token) } : {}),
  };

  await saveGscConnection(updated, res);
  return { accessToken: refreshed.access_token, record: updated };
}

// 1. Get connection status & saved properties for current user
gscRouter.get('/status', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({
      error: 'Please sign in with a registered account to connect Google Search Console.',
      code: 'AUTH_REQUIRED',
    });
  }

  const oauthConfigured = Boolean(getGoogleOAuthConfig(req));
  try {
    const record = await getGscConnection(user.uid, req);
    return res.json(toPublicGscStatus(record, oauthConfigured));
  } catch (err) {
    // A corrupted/legacy encrypted record must not invalidate the Firebase session.
    // Present a recoverable GSC-only state so the user can authorize a fresh connection.
    console.warn(
      '[gsc] Stored credentials need reauthorization:',
      err instanceof Error ? err.message : String(err)
    );
    return res.json({
      status: 'reconnect_required',
      oauthConfigured,
      googleEmail: null,
      connectedAt: null,
      lastSyncedAt: null,
      defaultSiteUrl: null,
      properties: [],
    });
  }
});

// 2. Initiate Google OAuth 2.0 Web Server Flow
gscRouter.post('/oauth/init', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({
      error: 'Please sign in with a registered account before connecting Google Search Console.',
      code: 'AUTH_REQUIRED',
    });
  }

  const oauthConfig = getGoogleOAuthConfig(req);
  if (!oauthConfig) {
    return res.status(503).json({
      error: 'Google OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not configured on the server.',
      code: 'OAUTH_NOT_CONFIGURED',
    });
  }

  const origin = getRequestOrigin(req);
  const { state, nonce } = createSignedOAuthState({
    userId: user.uid,
    redirectUri: oauthConfig.redirectUri,
    origin,
  });

  // Bind CSRF nonce to browser session via HttpOnly cookie
  res.append(
    'Set-Cookie',
    `${OAUTH_NONCE_COOKIE}=${encodeURIComponent(nonce)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=600`
  );

  const authUrl = buildGoogleAuthUrl(oauthConfig, state);
  return res.json({ authUrl, redirectUri: oauthConfig.redirectUri });
});

// 3. Google OAuth 2.0 Callback
gscRouter.get('/oauth/callback', async (req, res) => {
  const errorParam = typeof req.query.error === 'string' ? req.query.error : null;
  const code = typeof req.query.code === 'string' ? req.query.code : null;
  const state = typeof req.query.state === 'string' ? req.query.state : null;

  const renderCallbackResult = (ok: boolean, message: string, originOverride?: string) => {
    const safeMsg = JSON.stringify(message).replace(/</g, '\\u003c');
    const safeHtmlMessage = message.replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[char] || char);
    const redirectOrigin = originOverride || getRequestOrigin(req);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.status(ok ? 200 : 400).send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Google Search Console Connection</title></head>
<body style="font-family: system-ui, sans-serif; background:#f8f7f4; color:#1a1f2e; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0;">
  <div style="background:#fff; border:1px solid #e8e6e1; border-radius:8px; padding:24px; max-width:420px; text-align:center;">
    <h2 style="margin:0 0 8px 0; font-size:16px;">${ok ? 'Google Search Console Connected' : 'Connection Failed'}</h2>
    <p style="margin:0 0 16px 0; font-size:13px; color:#6b7280;">${safeHtmlMessage}</p>
    <script>
      (function() {
        var payload = { type: 'GSC_OAUTH_COMPLETE', ok: ${ok}, message: ${safeMsg} };
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(payload, ${JSON.stringify(redirectOrigin)});
            window.close();
            return;
          }
        } catch (e) {}
        setTimeout(function() {
          window.location.href = ${JSON.stringify(redirectOrigin + '/?gsc=' + (ok ? 'connected' : 'error'))};
        }, 900);
      })();
    </script>
    <a href="/" style="display:inline-block; padding:8px 14px; background:#7c9082; color:#fff; text-decoration:none; border-radius:6px; font-size:12px;">Return to SEO Workspace</a>
  </div>
</body>
</html>`);
  };

  if (errorParam) {
    return renderCallbackResult(false, `Google authorization declined: ${errorParam}`);
  }
  if (!code || !state || code.length > 4096 || state.length > 4096) {
    return renderCallbackResult(false, 'Missing or invalid OAuth authorization code or state parameter.');
  }

  try {
    const cookies = parseCookies(req.headers.cookie);
    const expectedNonce = cookies[OAUTH_NONCE_COOKIE];
    if (!expectedNonce) {
      return renderCallbackResult(false, 'OAuth session cookie is missing or expired. Please start the connection again.');
    }

    const verifiedState = verifySignedOAuthState(state, expectedNonce);
    const oauthConfig = getGoogleOAuthConfig(req);
    if (!oauthConfig) {
      return renderCallbackResult(false, 'Server OAuth configuration missing.', verifiedState.origin);
    }
    if (
      verifiedState.origin !== getRequestOrigin(req) ||
      verifiedState.redirectUri !== oauthConfig.redirectUri
    ) {
      return renderCallbackResult(false, 'OAuth origin or redirect URI validation failed.', verifiedState.origin);
    }

    const tokenRes = await exchangeAuthCodeForTokens(code, {
      ...oauthConfig,
      redirectUri: verifiedState.redirectUri || oauthConfig.redirectUri,
    });

    // Google can omit refresh_token on repeat authorizations even when prompt=consent
    // is used. Never silently keep an old token here: it may be the exact token that
    // triggered RECONNECT_REQUIRED. Require a newly issued offline credential.
    console.info('[gsc] OAuth token exchange completed; refresh token received:', Boolean(tokenRes.refresh_token));
    if (!tokenRes.refresh_token) {
      return renderCallbackResult(
        false,
        'Google did not issue a new offline refresh token, so the old connection was not reused. First disconnect the saved GSC connection in Serplock, then remove Serplock access from your Google Account third-party connections at https://myaccount.google.com/connections. After that, start Connect again and approve access.',
        verifiedState.origin
      );
    }

    // Existing connection data is optional metadata only. If its ciphertext is unreadable,
    // start a clean record; the new refresh token below always replaces the old credential.
    let existing: GscConnectionSecretRecord | null = null;
    try {
      existing = await getGscConnection(verifiedState.userId, req);
    } catch (readError) {
      console.warn(
        '[gsc] Replacing unreadable stored credentials after fresh OAuth:',
        readError instanceof Error ? readError.message : String(readError)
      );
    }

    const [googleEmail, properties] = await Promise.all([
      fetchGoogleUserEmail(tokenRes.access_token),
      fetchGscSites(tokenRes.access_token).catch(() => []),
    ]);

    const prevDefault = existing?.defaultSiteUrl;
    const defaultSiteUrl =
      prevDefault && properties.some(p => p.siteUrl === prevDefault)
        ? prevDefault
        : properties[0]?.siteUrl;

    const record: GscConnectionSecretRecord = {
      userId: verifiedState.userId,
      googleEmail: googleEmail || existing?.googleEmail || null,
      encryptedRefreshToken: encryptSecret(tokenRes.refresh_token),
      encryptedAccessToken: encryptSecret(tokenRes.access_token),
      accessTokenExpiresAt: Date.now() + (tokenRes.expires_in || 3600) * 1000,
      scope: tokenRes.scope || GSC_READONLY_SCOPE,
      connectedAt: existing?.connectedAt || new Date().toISOString(),
      lastSyncedAt: new Date().toISOString(),
      defaultSiteUrl,
      properties: properties.map(p => ({
        ...p,
        isDefault: p.siteUrl === defaultSiteUrl,
      })),
    };

    // Clear OAuth nonce cookie and persist encrypted vault
    res.append(
      'Set-Cookie',
      `${OAUTH_NONCE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
    );
    await saveGscConnection(record, res);

    return renderCallbackResult(
      true,
      `Connected${googleEmail ? ` as ${googleEmail}` : ''}. Found ${properties.length} Search Console propert${properties.length === 1 ? 'y' : 'ies'}.`,
      verifiedState.origin
    );
  } catch (err) {
    return renderCallbackResult(
      false,
      err instanceof Error ? err.message : 'Failed to complete Google Search Console OAuth.'
    );
  }
});

// 4. Refresh & list verified properties from Google Search Console API
gscRouter.get('/sites', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
  }

  try {
    const { accessToken, record } = await getValidAccessTokenForUser(user.uid, req, res);
    const properties = await fetchGscSites(accessToken);
    const defaultSiteUrl =
      record.defaultSiteUrl && properties.some(p => p.siteUrl === record.defaultSiteUrl)
        ? record.defaultSiteUrl
        : properties[0]?.siteUrl;

    const updated: GscConnectionSecretRecord = {
      ...record,
      lastSyncedAt: new Date().toISOString(),
      defaultSiteUrl,
      properties: properties.map(p => ({ ...p, isDefault: p.siteUrl === defaultSiteUrl })),
    };

    await saveGscConnection(updated, res);
    return res.json(toPublicGscStatus(updated, true));
  } catch (err) {
    const code = (err as Error & { code?: string }).code;
    const status = (err as Error & { status?: number }).status || 500;
    if (code === 'RECONNECT_REQUIRED') {
      const existing = await getGscConnection(user.uid, req);
      return res.status(401).json({
        error: 'Google authorization expired or revoked. Please reconnect.',
        code: 'RECONNECT_REQUIRED',
        statusInfo: toPublicGscStatus(existing, true, true),
      });
    }
    return res.status(status).json({
      error: err instanceof Error ? err.message : 'Failed to fetch properties',
      code: code || 'SYNC_FAILED',
    });
  }
});

// 5. Select default property
gscRouter.post('/properties/default', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
  }

  const siteUrl = typeof req.body?.siteUrl === 'string' ? req.body.siteUrl.trim() : '';
  if (!siteUrl) {
    return res.status(400).json({ error: 'siteUrl is required' });
  }

  const record = await getGscConnection(user.uid, req);
  if (!record) {
    return res.status(404).json({ error: 'Google Search Console not connected', code: 'NOT_CONNECTED' });
  }

  if (!record.properties.some(p => p.siteUrl === siteUrl)) {
    return res.status(403).json({ error: 'Property does not belong to this connected account' });
  }

  const updated: GscConnectionSecretRecord = {
    ...record,
    defaultSiteUrl: siteUrl,
    properties: record.properties.map(p => ({ ...p, isDefault: p.siteUrl === siteUrl })),
  };
  await saveGscConnection(updated, res);
  return res.json(toPublicGscStatus(updated, Boolean(getGoogleOAuthConfig(req))));
});

// 6. Query Search Analytics (summary totals, time-series, queries, pages, countries, devices, searchAppearance)
gscRouter.post('/analytics', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
  }

  const { siteUrl, startDate, endDate, rowLimit = 100, startRow = 0 } = req.body || {};
  if (typeof siteUrl !== 'string' || !siteUrl.trim()) {
    return res.status(400).json({ error: 'siteUrl is required' });
  }
  const isValidIsoDate = (value: unknown): value is string => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate) || endDate < startDate) {
    return res.status(400).json({ error: 'A valid date range is required; use YYYY-MM-DD and ensure endDate is not before startDate.' });
  }

  try {
    const { accessToken, record } = await getValidAccessTokenForUser(user.uid, req, res);
    if (!record.properties.some(p => p.siteUrl === siteUrl)) {
      return res.status(403).json({ error: 'Selected property is not verified under your connected Google account.' });
    }

    const requestedLimit = Number(rowLimit);
    const requestedStartRow = Number(startRow);
    const safeLimit = Math.min(1000, Math.max(1, Number.isFinite(requestedLimit) ? Math.floor(requestedLimit) : 100));
    const safeStartRow = Math.min(
      25_000,
      Math.max(0, Number.isFinite(requestedStartRow) ? Math.floor(requestedStartRow) : 0)
    );

    // Fetch site-wide totals without dimension filtering + daily trend + dimension breakdowns in parallel
    const [totalsRes, dailyRes, queriesRes, pagesRes, countriesRes, devicesRes, appearanceRes] = await Promise.all([
      queryGscSearchAnalytics(accessToken, siteUrl, { startDate, endDate, dimensions: [], rowLimit: 1 }),
      queryGscSearchAnalytics(accessToken, siteUrl, { startDate, endDate, dimensions: ['date'], rowLimit: 500 }),
      queryGscSearchAnalytics(accessToken, siteUrl, { startDate, endDate, dimensions: ['query'], rowLimit: safeLimit, startRow: safeStartRow }),
      queryGscSearchAnalytics(accessToken, siteUrl, { startDate, endDate, dimensions: ['page'], rowLimit: safeLimit, startRow: safeStartRow }),
      queryGscSearchAnalytics(accessToken, siteUrl, { startDate, endDate, dimensions: ['country'], rowLimit: 100 }),
      queryGscSearchAnalytics(accessToken, siteUrl, { startDate, endDate, dimensions: ['device'], rowLimit: 25 }),
      queryGscSearchAnalytics(accessToken, siteUrl, { startDate, endDate, dimensions: ['searchAppearance'], rowLimit: 50 }).catch(() => ({ rows: [] })),
    ]);

    const syncedAt = new Date().toISOString();
    await saveGscConnection({ ...record, lastSyncedAt: syncedAt }, res);

    const summaryRow = totalsRes.rows[0] || null;

    return res.json({
      siteUrl,
      startDate,
      endDate,
      syncedAt,
      aggregationType: totalsRes.responseAggregationType || dailyRes.responseAggregationType || 'auto',
      summary: summaryRow
        ? {
            clicks: summaryRow.clicks,
            impressions: summaryRow.impressions,
            ctr: summaryRow.ctr,
            position: summaryRow.position,
          }
        : null,
      daily: dailyRes.rows.map(r => ({
        date: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
      queries: queriesRes.rows.map(r => ({
        query: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
      pages: pagesRes.rows.map(r => ({
        page: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
      countries: countriesRes.rows.map(r => ({
        country: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
      devices: devicesRes.rows.map(r => ({
        device: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
      searchAppearance: appearanceRes.rows.map(r => ({
        appearance: r.keys?.[0] || '',
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
    });
  } catch (err) {
    const code = (err as Error & { code?: string }).code;
    const status = (err as Error & { status?: number }).status || 500;
    return res.status(status).json({
      error: err instanceof Error ? err.message : 'Failed to load Search Analytics data',
      code: code || 'SYNC_FAILED',
    });
  }
});

// 7. Disconnect & revoke/delete stored tokens
gscRouter.post('/disconnect', async (req, res) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
  }

  let record: GscConnectionSecretRecord | null = null;
  try {
    record = await getGscConnection(user.uid, req);
  } catch (readError) {
    // Disconnect must still be able to remove an unreadable encrypted record.
    console.warn(
      '[gsc] Removing unreadable stored credentials during disconnect:',
      readError instanceof Error ? readError.message : String(readError)
    );
  }
  if (record?.encryptedRefreshToken) {
    try {
      const refresh = decryptSecret(record.encryptedRefreshToken);
      await revokeGoogleToken(refresh);
    } catch {
      // Ignore decrypt/revoke failures during disconnect; the local record is still deleted below.
    }
  }

  await deleteGscConnection(user.uid, res);
  return res.json({ disconnected: true, status: 'not_connected' });
});
