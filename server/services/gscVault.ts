/**
 * Encrypted server-side GSC OAuth credential & property store.
 * Production uses Redis as the only persistence layer. The encrypted local file
 * fallback exists for local development only; secrets are never placed in cookies.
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
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && process.env.NODE_ENV === 'production') {
      throw new Error('Redis REST endpoint must use HTTPS in production.');
    }
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

function requireProductionKv(kv: { url: string; token: string } | null) {
  if (process.env.NODE_ENV === 'production' && !kv) {
    throw new Error(
      'Persistent GSC storage is not configured. Set KV_REST_API_URL and KV_REST_API_TOKEN (or the UPSTASH_REDIS_REST_* equivalents).'
    );
  }
  return kv;
}

function kvKey(userId: string): string {
  return `gsc_conn:${userId}`;
}

async function readLocalVaultMap(): Promise<Record<string, string>> {
  try {
    const raw = await fs.readFile(VAULT_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Local GSC vault has an invalid data format.');
    }
    return parsed as Record<string, string>;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw err;
  }
}

async function writeLocalVaultMap(map: Record<string, string>): Promise<void> {
  await fs.mkdir(path.dirname(VAULT_FILE), { recursive: true });
  await fs.writeFile(VAULT_FILE, JSON.stringify(map, null, 2), { mode: 0o600 });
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
  const kv = requireProductionKv(getKvConfig());

  if (kv) {
    const r = await fetch(`${kv.url}/set/${encodeURIComponent(kvKey(record.userId))}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'text/plain; charset=utf-8',
      },
      // The encrypted payload is already a string. Upstash REST appends the raw
      // POST body as the Redis value; JSON.stringify() would store extra quote characters.
      body: encryptedRecord,
      signal: AbortSignal.timeout(8_000),
    });
    if (!r.ok) {
      throw new Error(`Failed to persist encrypted GSC connection to KV (${r.status})`);
    }
  } else {
    const map = await readLocalVaultMap();
    map[record.userId] = encryptedRecord;
    await writeLocalVaultMap(map);
  }

  // Remove any legacy cookie from earlier builds. The encrypted token is Redis-only in production.
  if (res) clearVaultSessionCookie(res);
}

export async function getGscConnection(
  userId: string,
  _req?: Request
): Promise<GscConnectionSecretRecord | null> {
  const kv = requireProductionKv(getKvConfig());
  let encryptedBlob: string | null = null;

  if (kv) {
    const r = await fetch(`${kv.url}/get/${encodeURIComponent(kvKey(userId))}`, {
      headers: { Authorization: `Bearer ${kv.token}` },
      signal: AbortSignal.timeout(8_000),
    });
    if (!r.ok) {
      throw new Error(`Failed to read encrypted GSC connection from Redis (${r.status}).`);
    }
    const json = (await r.json()) as { result?: string | null };
    if (typeof json.result === 'string' && json.result.length > 0) {
      encryptedBlob = json.result;

      // Backward compatibility: older builds JSON-stringified the ciphertext before
      // POSTing it to Upstash, so Redis may return a JSON-quoted string such as
      // "\\"v1:...\\"". Unwrap exactly one JSON string layer before decryption.
      if (encryptedBlob.startsWith('"') && encryptedBlob.endsWith('"')) {
        try {
          const unwrapped: unknown = JSON.parse(encryptedBlob);
          if (typeof unwrapped === 'string' && unwrapped.startsWith('v1:')) {
            encryptedBlob = unwrapped;
          }
        } catch {
          // Leave malformed values untouched; decryptSecret will reject them below.
        }
      }
    }
  } else {
    const map = await readLocalVaultMap();
    if (map[userId]) encryptedBlob = map[userId];
  }

  if (!encryptedBlob) return null;

  let parsed: GscConnectionSecretRecord;
  try {
    parsed = JSON.parse(decryptSecret(encryptedBlob)) as GscConnectionSecretRecord;
  } catch {
    throw new Error('Stored GSC credentials could not be decrypted. Verify TOKEN_ENCRYPTION_KEY has not changed.');
  }
  if (!parsed || parsed.userId !== userId) {
    // Strict user isolation: never return another user's connection.
    return null;
  }
  return parsed;
}

export async function deleteGscConnection(userId: string, res?: Response): Promise<void> {
  const kv = requireProductionKv(getKvConfig());
  if (kv) {
    const response = await fetch(`${kv.url}/del/${encodeURIComponent(kvKey(userId))}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${kv.token}` },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error(`Failed to delete GSC connection from Redis (${response.status}).`);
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
