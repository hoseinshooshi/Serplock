/**
 * Fail-fast validation for production-only secrets and external services.
 * Local development stays flexible; Production must never silently use ephemeral storage or keys.
 */
export function assertProductionConfig(): void {
  if (process.env.NODE_ENV !== 'production') return;

  const encryptionKey = (process.env.TOKEN_ENCRYPTION_KEY || '').trim();
  if (!/^[0-9a-fA-F]{64}$/.test(encryptionKey)) {
    throw new Error('Production requires TOKEN_ENCRYPTION_KEY as exactly 64 hexadecimal characters (32 bytes).');
  }

  const appUrlValue = (process.env.APP_URL || '').trim();
  if (!appUrlValue) throw new Error('Production requires APP_URL to be set to the canonical HTTPS origin.');
  let appUrl: URL;
  try {
    appUrl = new URL(appUrlValue);
  } catch {
    throw new Error('APP_URL must be a valid absolute URL.');
  }
  if (
    appUrl.protocol !== 'https:' ||
    appUrl.username ||
    appUrl.password ||
    appUrl.pathname !== '/' ||
    appUrl.search ||
    appUrl.hash
  ) {
    throw new Error('APP_URL must be an HTTPS origin without credentials, path, query, or fragment.');
  }

  const redisUrlValue = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const redisToken = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!redisUrlValue || !redisToken) {
    throw new Error('Production requires persistent Redis: set KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_*).');
  }
  let redisUrl: URL;
  try {
    redisUrl = new URL(redisUrlValue);
  } catch {
    throw new Error('The Redis REST endpoint must be a valid absolute URL.');
  }
  if (redisUrl.protocol !== 'https:') {
    throw new Error('The Redis REST endpoint must use HTTPS in production.');
  }

  const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  if (Boolean(googleClientId) !== Boolean(googleClientSecret)) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must either both be set or both be empty.');
  }

  const redirectUriValue = (process.env.GOOGLE_REDIRECT_URI || '').trim();
  if (redirectUriValue) {
    let redirectUri: URL;
    try {
      redirectUri = new URL(redirectUriValue);
    } catch {
      throw new Error('GOOGLE_REDIRECT_URI must be a valid absolute URL.');
    }
    if (
      redirectUri.protocol !== 'https:' ||
      redirectUri.origin !== appUrl.origin ||
      redirectUri.pathname !== '/api/gsc/oauth/callback' ||
      redirectUri.search ||
      redirectUri.hash
    ) {
      throw new Error('GOOGLE_REDIRECT_URI must be the HTTPS callback on the configured APP_URL origin.');
    }
  }

  const seoWorkerUrlValue = (process.env.SEO_WORKER_URL || '').trim();
  const seoWorkerSecret = (process.env.SEO_WORKER_SECRET || '').trim();
  if (Boolean(seoWorkerUrlValue) !== Boolean(seoWorkerSecret)) {
    throw new Error('SEO_WORKER_URL and SEO_WORKER_SECRET must be configured together.');
  }
  if (seoWorkerSecret && seoWorkerSecret.length < 32) {
    throw new Error('SEO_WORKER_SECRET must be at least 32 characters long.');
  }
  if (seoWorkerUrlValue) {
    let seoWorkerUrl: URL;
    try {
      seoWorkerUrl = new URL(seoWorkerUrlValue);
    } catch {
      throw new Error('SEO_WORKER_URL must be a valid absolute URL.');
    }
    if (seoWorkerUrl.protocol !== 'https:' || seoWorkerUrl.username || seoWorkerUrl.password || seoWorkerUrl.search || seoWorkerUrl.hash) {
      throw new Error('SEO_WORKER_URL must be an HTTPS URL without credentials, query, or fragment.');
    }
  }

  const workerUrlValue = (process.env.IMAGE_WORKER_URL || '').trim();
  const workerSecret = (process.env.IMAGE_WORKER_SECRET || '').trim();
  if (Boolean(workerUrlValue) !== Boolean(workerSecret)) {
    throw new Error('IMAGE_WORKER_URL and IMAGE_WORKER_SECRET must be configured together.');
  }
  if (workerSecret && workerSecret.length < 32) {
    throw new Error('IMAGE_WORKER_SECRET must be at least 32 characters long.');
  }
  if (workerUrlValue) {
    let workerUrl: URL;
    try {
      workerUrl = new URL(workerUrlValue);
    } catch {
      throw new Error('IMAGE_WORKER_URL must be a valid absolute URL.');
    }
    if (workerUrl.protocol !== 'https:' || workerUrl.username || workerUrl.password || workerUrl.search || workerUrl.hash) {
      throw new Error('IMAGE_WORKER_URL must be an HTTPS base URL without credentials, query, or fragment.');
    }
  }
}
