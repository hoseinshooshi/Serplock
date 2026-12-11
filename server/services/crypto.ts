/**
 * Cryptographic utilities for OAuth token encryption (AES-256-GCM)
 * and CSRF-safe HMAC-SHA256 OAuth state tokens.
 */
import crypto from 'node:crypto';

let ephemeralFallbackKey: Buffer | null = null;

function getEncryptionKey(explicitKey?: string): Buffer {
  const raw = (explicitKey ?? process.env.TOKEN_ENCRYPTION_KEY ?? '').trim();

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'TOKEN_ENCRYPTION_KEY must be configured in production as exactly 64 hexadecimal characters (32 bytes).'
    );
  }

  if (raw) {
    // Passphrases are accepted only in local development/test environments.
    return crypto.createHash('sha256').update(raw, 'utf8').digest();
  }

  // A process-local fallback is useful for local previews only. It is never allowed in production.
  if (!ephemeralFallbackKey) {
    ephemeralFallbackKey = crypto.randomBytes(32);
  }
  return ephemeralFallbackKey;
}

function getOAuthStateSigningKey(explicitKey?: string): Buffer {
  // Domain-separate the HMAC key from the AES-GCM encryption key.
  return crypto
    .createHmac('sha256', getEncryptionKey(explicitKey))
    .update('serplock:oauth-state:hmac:v1')
    .digest();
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
  const key = getOAuthStateSigningKey(explicitKey);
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
  if (state.length > 4096) {
    throw new Error('OAuth state parameter is too large');
  }
  const parts = state.split('.');
  if (parts.length !== 2) {
    throw new Error('Malformed OAuth state parameter');
  }
  const [encoded, sig] = parts;
  const key = getOAuthStateSigningKey(explicitKey);
  const expectedSig = crypto.createHmac('sha256', key).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error('Invalid OAuth state signature');
  }

  if (!expectedNonce) {
    throw new Error('OAuth state nonce cookie is missing');
  }

  let parsed: OAuthStatePayload;
  try {
    parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OAuthStatePayload;
  } catch {
    throw new Error('Malformed OAuth state payload');
  }

  if (
    !parsed.userId ||
    !parsed.nonce ||
    typeof parsed.iat !== 'number' ||
    typeof parsed.exp !== 'number' ||
    !parsed.redirectUri ||
    !parsed.origin
  ) {
    throw new Error('Incomplete OAuth state payload');
  }

  const now = Date.now();
  if (parsed.iat > now + 30_000 || parsed.exp <= parsed.iat || parsed.exp - parsed.iat > 10 * 60 * 1000) {
    throw new Error('Invalid OAuth state lifetime');
  }
  if (now > parsed.exp) {
    throw new Error('OAuth state has expired');
  }
  const nonceBuffer = Buffer.from(parsed.nonce, 'utf8');
  const expectedNonceBuffer = Buffer.from(expectedNonce, 'utf8');
  if (
    nonceBuffer.length !== expectedNonceBuffer.length ||
    !crypto.timingSafeEqual(nonceBuffer, expectedNonceBuffer)
  ) {
    throw new Error('OAuth state CSRF nonce mismatch');
  }
  return parsed;
}
