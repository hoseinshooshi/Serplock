import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSignedOAuthState,
  decryptSecret,
  encryptSecret,
  verifySignedOAuthState,
} from './crypto';

const TEST_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

test('encryptSecret and decryptSecret roundtrip preserves plaintext', () => {
  const token = '1//0gRefreshToken_Example_Value_998877';
  const encrypted = encryptSecret(token, TEST_KEY);
  assert.ok(encrypted.startsWith('v1:'));
  assert.notEqual(encrypted, token);

  const decrypted = decryptSecret(encrypted, TEST_KEY);
  assert.equal(decrypted, token);
});

test('decryptSecret rejects tampered ciphertext or wrong key', () => {
  const encrypted = encryptSecret('secret-refresh-token', TEST_KEY);
  const tampered = encrypted.slice(0, -2) + 'aa';
  assert.throws(() => decryptSecret(tampered, TEST_KEY));

  const wrongKey = 'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210';
  assert.throws(() => decryptSecret(encrypted, wrongKey));
});

test('createSignedOAuthState and verifySignedOAuthState enforce CSRF nonce and signature', () => {
  const { state, nonce } = createSignedOAuthState(
    {
      userId: 'firebase-uid-123',
      redirectUri: 'https://example.com/api/gsc/oauth/callback',
      origin: 'https://example.com',
    },
    60_000,
    TEST_KEY
  );

  const verified = verifySignedOAuthState(state, nonce, TEST_KEY);
  assert.equal(verified.userId, 'firebase-uid-123');
  assert.equal(verified.nonce, nonce);

  assert.throws(() => verifySignedOAuthState(state, 'wrong-nonce', TEST_KEY), /CSRF nonce mismatch/);
  assert.throws(() => verifySignedOAuthState(state + 'x', nonce, TEST_KEY), /Invalid OAuth state signature/);
});

test('verifySignedOAuthState rejects expired state tokens', () => {
  const { state, nonce } = createSignedOAuthState(
    {
      userId: 'firebase-uid-123',
      redirectUri: 'https://example.com/api/gsc/oauth/callback',
      origin: 'https://example.com',
    },
    -1000,
    TEST_KEY
  );

  assert.throws(() => verifySignedOAuthState(state, nonce, TEST_KEY), /expired|lifetime/i);
});

test('production encryption rejects missing or non-hex keys', () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousKey = process.env.TOKEN_ENCRYPTION_KEY;
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.TOKEN_ENCRYPTION_KEY;
    assert.throws(() => encryptSecret('secret'), /exactly 64 hexadecimal characters/i);
    assert.throws(() => encryptSecret('secret', 'a-passphrase'), /exactly 64 hexadecimal characters/i);
    assert.doesNotThrow(() => encryptSecret('secret', TEST_KEY));
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    if (previousKey === undefined) delete process.env.TOKEN_ENCRYPTION_KEY;
    else process.env.TOKEN_ENCRYPTION_KEY = previousKey;
  }
});

test('OAuth state requires the matching browser nonce cookie', () => {
  const { state } = createSignedOAuthState(
    {
      userId: 'firebase-uid-123',
      redirectUri: 'https://example.com/api/gsc/oauth/callback',
      origin: 'https://example.com',
    },
    60_000,
    TEST_KEY
  );
  assert.throws(() => verifySignedOAuthState(state, undefined, TEST_KEY), /nonce cookie is missing/i);
});
