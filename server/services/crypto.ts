/**
 * Cryptographic utilities for OAuth token encryption (AES-256-GCM)
 * and CSRF-safe HMAC-SHA256 OAuth state tokens.
 */
import crypto from 'node:crypto';

let ephemeralFallbackKey: Buffer | null = null;

function getEncryptionKey(explicitKey?: string): Buffer {
  const raw = (explicitKey ?? process.env.TOKEN_ENCRYPTION_KEY ?? '').trim();
  if (raw) {
    if (/^[0-9a-fA-F]{64}$/.test(raw)) {
      return Buffer.from(raw, 'hex');
    }
    return crypto.createHash('sha256').update(raw, 'utf8').digest();
  }

  // Ephemeral in-memory key for local preview when TOKEN_ENCRYPTION_KEY is not yet configured.
  if (!ephemeralFallbackKey) {
    ephemeralFallbackKey = crypto.randomBytes(32);
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '[security] TOKEN_ENCRYPTION_KEY is not set. Using ephemeral in-memory key; encrypted tokens will not survive restarts.'
      );
    }
  }
  return ephemeralFallbackKey;
}

export function encryptSecret(plaintext: string, explicitKey?: string): string {
  const key = getEncryptionKey(explicitKey);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${authTag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptSecret(ciphertext: string, explicitKey?: string): string {
  const parts = ciphertext.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Invalid encrypted payload format');
  }
  const [, ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey(explicitKey);
  const iv = Buffer.from(ivB64, 'base64url');
  const authTag = Buffer.from(tagB64, 'base64url');
  const encrypted = Buffer.from(dataB64, 'base64url');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

export interface OAuthStatePayload {
  userId: string;
  nonce: string;
  iat: number;
  exp: number;
  redirectUri: string;
  origin: string;
}

export function createSignedOAuthState(
  payload: Omit<OAuthStatePayload, 'nonce' | 'iat' | 'exp'>,
  ttlMs: number = 10 * 60 * 1000,
  explicitKey?: string
): { state: string; nonce: string } {
  const key = getEncryptionKey(explicitKey);
  const nonce = crypto.randomBytes(16).toString('hex');
  const now = Date.now();
  const fullPayload: OAuthStatePayload = {
    ...payload,
    nonce,
    iat: now,
    exp: now + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', key).update(encoded).digest('base64url');
  return { state: `${encoded}.${sig}`, nonce };
}

export function verifySignedOAuthState(
  state: string,
  expectedNonce?: string,
  explicitKey?: string
): OAuthStatePayload {
  const parts = state.split('.');
  if (parts.length !== 2) {
    throw new Error('Malformed OAuth state parameter');
  }
  const [encoded, sig] = parts;
  const key = getEncryptionKey(explicitKey);
  const expectedSig = crypto.createHmac('sha256', key).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error('Invalid OAuth state signature');
  }

  const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OAuthStatePayload;
  if (!parsed.userId || !parsed.nonce || typeof parsed.exp !== 'number') {
    throw new Error('Incomplete OAuth state payload');
  }
  if (Date.now() > parsed.exp) {
    throw new Error('OAuth state has expired');
  }
  if (expectedNonce && parsed.nonce !== expectedNonce) {
    throw new Error('OAuth state CSRF nonce mismatch');
  }
  return parsed;
}
