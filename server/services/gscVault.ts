/**
 * Encrypted server-side GSC OAuth credential & property store.
 * Refresh tokens are always encrypted via AES-256-GCM before storage.
 * Supports:
 *  1) Upstash Redis / Vercel KV (when KV_REST_API_URL or UPSTASH_REDIS_REST_URL is configured)
 *  2) Local encrypted file store (.data/gsc_vault.json) in persistent Node runtimes
 *  3) Encrypted HttpOnly cookie fallback for stateless serverless deployments without external KV
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Request, Response } from 'express';
import { encryptSecret, decryptSecret } from './crypto.ts';

export interface GscStoredProperty {
  siteUrl: string;
  permissionLevel: string;
  isDefault?: boolean;
}

export interface GscConnectionSecretRecord {
  userId: string;
  googleEmail: string | null;
  encryptedRefreshToken: string;
  encryptedAccessToken?: string;
  accessTokenExpiresAt?: number;
  scope: string;
  connectedAt: string;
  lastSyncedAt?: string;
  defaultSiteUrl?: string;
  properties: GscStoredProperty[];
}

export interface GscPublicStatus {
  status:
    | 'not_connected'
    | 'connected'
    | 'reconnect_required'
    | 'no_properties';
  oauthConfigured: boolean;
  googleEmail: string | null;
  connectedAt: string | null;
  lastSyncedAt: string | null;
  defaultSiteUrl: string | null;
  properties: GscStoredProperty[];
}

const VAULT_FILE = path.resolve(process.cwd(), '.data', 'gsc_vault.json');
export const GSC_VAULT_COOKIE_NAME = 'gsc_vault_session';

function getKvConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

function kvKey(userId: string): string {
  return `gsc_conn:${userId}`;
}

async function readLocalVaultMap(): Promise<Record<string, string>> {
  try {
    const raw = await fs.readFile(VAULT_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

async function writeLocalVaultMap(map: Record<string, string>): Promise<void> {
  try {
    await fs.mkdir(path.dirname(VAULT_FILE), { recursive: true });
    await fs.writeFile(VAULT_FILE, JSON.stringify(map, null, 2), { mode: 0o600 });
  } catch (err) {
    // Read-only serverless filesystems (e.g. Vercel /var/task) may reject disk writes;
    // the encrypted HttpOnly cookie & KV layers handle persistence there.
    console.warn('[gscVault] Local file write skipped:', err instanceof Error ? err.message : String(err));
  }
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function setVaultSessionCookie(res: Response, encryptedBlob: string): void {
  const encoded = encodeURIComponent(encryptedBlob);
  // Embedded iframe-safe cookie attributes
  res.append(
    'Set-Cookie',
    `${GSC_VAULT_COOKIE_NAME}=${encoded}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${30 * 24 * 3600}`
  );
}

export function clearVaultSessionCookie(res: Response): void {
  res.append(
    'Set-Cookie',
    `${GSC_VAULT_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
  );
}

export async function saveGscConnection(
  record: GscConnectionSecretRecord,
  res?: Response
): Promise<void> {
  const encryptedRecord = encryptSecret(JSON.stringify(record));
  const kv = getKvConfig();

  if (kv) {
    const r = await fetch(`${kv.url}/set/${encodeURIComponent(kvKey(record.userId))}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(encryptedRecord),
    });
    if (!r.ok) {
      throw new Error(`Failed to persist encrypted GSC connection to KV (${r.status})`);
    }
  } else {
    const map = await readLocalVaultMap();
    map[record.userId] = encryptedRecord;
    await writeLocalVaultMap(map);
  }

  if (res) {
    setVaultSessionCookie(res, encryptedRecord);
  }
}

export async function getGscConnection(
  userId: string,
  req?: Request
): Promise<GscConnectionSecretRecord | null> {
  const kv = getKvConfig();
  let encryptedBlob: string | null = null;

  if (kv) {
    try {
      const r = await fetch(`${kv.url}/get/${encodeURIComponent(kvKey(userId))}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
      });
      if (r.ok) {
        const json = (await r.json()) as { result?: string | null };
        if (typeof json.result === 'string' && json.result.length > 0) {
          encryptedBlob = json.result;
        }
      }
    } catch (err) {
      console.warn('[gscVault] KV read error:', err);
    }
  } else {
    const map = await readLocalVaultMap();
    if (map[userId]) {
      encryptedBlob = map[userId];
    }
  }

  // Fallback to encrypted HttpOnly cookie (strictly bound to userId!)
  if (!encryptedBlob && req) {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[GSC_VAULT_COOKIE_NAME]) {
      encryptedBlob = cookies[GSC_VAULT_COOKIE_NAME];
    }
  }

  if (!encryptedBlob) return null;

  try {
    const parsed = JSON.parse(decryptSecret(encryptedBlob)) as GscConnectionSecretRecord;
    if (parsed.userId !== userId) {
      // Strict user isolation: never return another user's connection
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function deleteGscConnection(userId: string, res?: Response): Promise<void> {
  const kv = getKvConfig();
  if (kv) {
    await fetch(`${kv.url}/del/${encodeURIComponent(kvKey(userId))}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${kv.token}` },
    }).catch(() => undefined);
  } else {
    const map = await readLocalVaultMap();
    if (map[userId]) {
      delete map[userId];
      await writeLocalVaultMap(map);
    }
  }

  if (res) {
    clearVaultSessionCookie(res);
  }
}

export function toPublicGscStatus(
  record: GscConnectionSecretRecord | null,
  oauthConfigured: boolean,
  needsReconnect: boolean = false
): GscPublicStatus {
  if (!record) {
    return {
      status: 'not_connected',
      oauthConfigured,
      googleEmail: null,
      connectedAt: null,
      lastSyncedAt: null,
      defaultSiteUrl: null,
      properties: [],
    };
  }

  if (needsReconnect) {
    return {
      status: 'reconnect_required',
      oauthConfigured,
      googleEmail: record.googleEmail,
      connectedAt: record.connectedAt,
      lastSyncedAt: record.lastSyncedAt || null,
      defaultSiteUrl: record.defaultSiteUrl || null,
      properties: record.properties,
    };
  }

  return {
    status: record.properties.length === 0 ? 'no_properties' : 'connected',
    oauthConfigured,
    googleEmail: record.googleEmail,
    connectedAt: record.connectedAt,
    lastSyncedAt: record.lastSyncedAt || null,
    defaultSiteUrl: record.defaultSiteUrl || record.properties[0]?.siteUrl || null,
    properties: record.properties,
  };
}
