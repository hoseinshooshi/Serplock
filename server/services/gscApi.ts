/**
 * Real Google OAuth 2.0 Web Server Flow & Google Search Console API v3 client.
 * Never fabricates data; communicates directly with Google APIs from backend only.
 */
import type { Request } from 'express';
import { GscStoredProperty } from './gscVault.ts';

export const GSC_READONLY_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
export const GOOGLE_OAUTH_SCOPES = [
  GSC_READONLY_SCOPE,
  'https://www.googleapis.com/auth/userinfo.email',
];

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function getGoogleOAuthConfig(req?: Request): GoogleOAuthConfig | null {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) {
    return null;
  }

  const configuredRedirect = (process.env.GOOGLE_REDIRECT_URI || '').trim();
  if (configuredRedirect) {
    return { clientId, clientSecret, redirectUri: configuredRedirect };
  }

  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl && appUrl !== 'MY_APP_URL') {
    return { clientId, clientSecret, redirectUri: `${appUrl}/api/gsc/oauth/callback` };
  }

  // Never derive an OAuth redirect URI from Host / forwarded headers in production.
  if (req && process.env.NODE_ENV !== 'production') {
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
    const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host');
    if (host) {
      return { clientId, clientSecret, redirectUri: `${proto}://${host}/api/gsc/oauth/callback` };
    }
  }

  return null;
}

export function buildGoogleAuthUrl(config: GoogleOAuthConfig, state: string): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: GOOGLE_OAUTH_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
}

export async function exchangeAuthCodeForTokens(
  code: string,
  config: GoogleOAuthConfig
): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: config.redirectUri,
    grant_type: 'authorization_code',
  });

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = (await resp.json()) as GoogleTokenResponse & { error?: string; error_description?: string };
  if (!resp.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `OAuth token exchange failed (${resp.status})`);
  }
  return data;
}

export async function refreshGoogleAccessToken(
  refreshToken: string,
  config: GoogleOAuthConfig
): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: 'refresh_token',
  });

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = (await resp.json()) as GoogleTokenResponse & { error?: string; error_description?: string };
  if (!resp.ok || !data.access_token) {
    const err = new Error(data.error_description || data.error || 'Token refresh failed');
    (err as Error & { code?: string }).code = data.error === 'invalid_grant' ? 'RECONNECT_REQUIRED' : 'TOKEN_REFRESH_FAILED';
    throw err;
  }
  return data;
}

export async function revokeGoogleToken(token: string): Promise<void> {
  await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }).toString(),
  }).catch(() => undefined);
}

export async function fetchGoogleUserEmail(accessToken: string): Promise<string | null> {
  try {
    const resp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { email?: string };
    return data.email || null;
  } catch {
    return null;
  }
}

export async function fetchGscSites(accessToken: string): Promise<GscStoredProperty[]> {
  const resp = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!resp.ok) {
    const errText = await resp.text();
    const err = new Error(`Search Console sites list failed (${resp.status}): ${errText}`);
    (err as Error & { status?: number }).status = resp.status;
    throw err;
  }

  const data = (await resp.json()) as {
    siteEntry?: Array<{ siteUrl: string; permissionLevel: string }>;
  };

  return (data.siteEntry || []).map((entry, idx) => ({
    siteUrl: entry.siteUrl,
    permissionLevel: entry.permissionLevel,
    isDefault: idx === 0,
  }));
}

export interface SearchAnalyticsRow {
  keys?: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface SearchAnalyticsQueryParams {
  startDate: string;
  endDate: string;
  dimensions?: Array<'date' | 'query' | 'page' | 'country' | 'device' | 'searchAppearance'>;
  rowLimit?: number;
  startRow?: number;
  dataState?: 'final' | 'all';
}

export async function queryGscSearchAnalytics(
  accessToken: string,
  siteUrl: string,
  params: SearchAnalyticsQueryParams
): Promise<{ rows: SearchAnalyticsRow[]; responseAggregationType?: string }> {
  const encodedSite = encodeURIComponent(siteUrl);
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`;

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      startDate: params.startDate,
      endDate: params.endDate,
      dimensions: params.dimensions || [],
      rowLimit: Math.min(25000, Math.max(1, params.rowLimit || 500)),
      startRow: Math.max(0, params.startRow || 0),
      dataState: params.dataState || 'all',
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    const err = new Error(`Search Analytics query failed (${resp.status}): ${errText}`);
    (err as Error & { status?: number }).status = resp.status;
    throw err;
  }

  const data = (await resp.json()) as {
    rows?: SearchAnalyticsRow[];
    responseAggregationType?: string;
  };

  return {
    rows: data.rows || [],
    responseAggregationType: data.responseAggregationType,
  };
}
