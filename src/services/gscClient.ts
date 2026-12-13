/**
 * Frontend API Client for Google Search Console Backend Endpoints (/api/gsc/*)
 * Tokens and client secrets are strictly confined to the backend.
 */
import { auth, db, handleFirestoreError, OperationType } from '../services/firebase.ts';
import { doc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { normalizeSitePropertyId } from '../utils/gscHelpers.ts';

export type GscUiStatus =
  | 'not_connected'
  | 'connecting'
  | 'connected'
  | 'syncing'
  | 'sync_failed'
  | 'reconnect_required'
  | 'no_properties'
  | 'no_data';

export interface GscPropertyItem {
  siteUrl: string;
  permissionLevel: string;
  isDefault?: boolean;
}

export interface GscStatusResponse {
  status: 'not_connected' | 'connected' | 'reconnect_required' | 'no_properties';
  oauthConfigured: boolean;
  googleEmail: string | null;
  connectedAt: string | null;
  lastSyncedAt: string | null;
  defaultSiteUrl: string | null;
  properties: GscPropertyItem[];
}

export interface GscDailyMetric {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscPageRow {
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscCountryRow {
  country: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscDeviceRow {
  device: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscAppearanceRow {
  appearance: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscAnalyticsResponse {
  siteUrl: string;
  startDate: string;
  endDate: string;
  syncedAt: string;
  aggregationType: string;
  summary: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  } | null;
  daily: GscDailyMetric[];
  queries: GscQueryRow[];
  pages: GscPageRow[];
  countries: GscCountryRow[];
  devices: GscDeviceRow[];
  searchAppearance: GscAppearanceRow[];
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.isAnonymous) {
    throw new Error('Please sign in with a registered Google account to access Search Console.');
  }
  // Force a fresh Firebase ID token before sending requests to the Admin SDK verifier.
  // This refreshes an expired/stale token without signing the user out.
  const token = await currentUser.getIdToken(true);
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchGscStatus(): Promise<GscStatusResponse> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/gsc/status', { headers, credentials: 'include' });
  const data = await resp.json();
  if (!resp.ok) {
    const err = new Error(data.error || 'Failed to check Search Console status');
    (err as Error & { code?: string }).code = data.code;
    throw err;
  }
  await syncNonSecretGscMetadataToFirestore(data);
  return data;
}

export async function initGscOAuth(): Promise<{ authUrl: string; redirectUri: string }> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/gsc/oauth/init', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  const data = await resp.json();
  if (!resp.ok) {
    const err = new Error(data.error || 'Failed to start Google OAuth flow');
    (err as Error & { code?: string }).code = data.code;
    throw err;
  }
  return data;
}

export async function refreshGscSites(): Promise<GscStatusResponse> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/gsc/sites', { headers, credentials: 'include' });
  const data = await resp.json();
  if (!resp.ok) {
    const err = new Error(data.error || 'Failed to sync Search Console properties');
    (err as Error & { code?: string; statusInfo?: GscStatusResponse }).code = data.code;
    (err as Error & { statusInfo?: GscStatusResponse }).statusInfo = data.statusInfo;
    throw err;
  }
  await syncNonSecretGscMetadataToFirestore(data);
  return data;
}

export async function setDefaultGscProperty(siteUrl: string): Promise<GscStatusResponse> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/gsc/properties/default', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ siteUrl }),
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.error || 'Failed to update default property');
  }
  await syncNonSecretGscMetadataToFirestore(data);
  return data;
}

export async function fetchGscAnalytics(params: {
  siteUrl: string;
  startDate: string;
  endDate: string;
  rowLimit?: number;
  startRow?: number;
}): Promise<GscAnalyticsResponse> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/gsc/analytics', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await resp.json();
  if (!resp.ok) {
    const err = new Error(data.error || 'Failed to fetch Search Console analytics');
    const typedError = err as Error & { code?: string; status?: number };
    typedError.code = data.code;
    typedError.status = resp.status;
    throw err;
  }
  return data;
}

export async function disconnectGscAccount(): Promise<void> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/gsc/disconnect', {
    method: 'POST',
    headers,
    credentials: 'include',
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.error || 'Failed to disconnect Google Search Console');
  }
  await clearNonSecretGscMetadataInFirestore();
}

/**
 * Syncs ONLY non-secret metadata (email, connected properties, default site, timestamps) to Firestore.
 * Access & refresh tokens NEVER leave the backend.
 */
async function syncNonSecretGscMetadataToFirestore(status: GscStatusResponse): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || auth.currentUser?.isAnonymous || !auth.currentUser?.emailVerified) return;

  try {
    const connRef = doc(db, 'users', uid, 'gscConnections', 'primary');
    await setDoc(connRef, {
      id: 'primary',
      userId: uid,
      googleEmail: status.googleEmail || '',
      status: status.status,
      defaultSiteUrl: status.defaultSiteUrl || '',
      connectedAt: status.connectedAt || '',
      lastSyncedAt: status.lastSyncedAt || '',
    });

    for (const prop of status.properties) {
      const propId = normalizeSitePropertyId(prop.siteUrl);
      const propRef = doc(db, 'users', uid, 'gscProperties', propId);
      await setDoc(propRef, {
        id: propId,
        userId: uid,
        siteUrl: prop.siteUrl,
        permissionLevel: prop.permissionLevel,
        isDefault: Boolean(prop.isDefault),
        lastSyncedAt: status.lastSyncedAt || '',
      });
    }
  } catch (err) {
    // Non-fatal if rules/offline block metadata mirror
    console.warn('[gscClient] Firestore metadata mirror skipped:', err);
  }
}

async function clearNonSecretGscMetadataInFirestore(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || auth.currentUser?.isAnonymous || !auth.currentUser?.emailVerified) return;

  try {
    await deleteDoc(doc(db, 'users', uid, 'gscConnections', 'primary'));
    const snap = await getDocs(collection(db, 'users', uid, 'gscProperties'));
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/gscConnections/primary`);
  }
}
