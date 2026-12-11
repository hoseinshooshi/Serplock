/**
 * Pluggable Image Processing Adapter Layer
 * Decouples the frontend & Express API from where image processing executes:
 *  - Python Worker (FastAPI running rembg, Real-ESRGAN, Pillow) via IMAGE_WORKER_URL
 *  - Local Node/Sharp adapter for fast WebP conversion & metadata inspection
 * Heavy operations are synchronous over the private worker API; no process-local job state is exposed.
 */
import sharp from 'sharp';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_FILE_BYTES,
  calculateSavingsPercent,
  clampUpscaleFactor,
  clampWebpQuality,
  validateImageDimensions,
  validateImageUploadInput,
} from './imageValidation.ts';

export type ImageOperation = 'remove-bg' | 'upscale' | 'webp';

export interface ImageProcessingResult {
  operation: ImageOperation;
  adapter: string;
  engine: string;
  originalFileName: string;
  originalMime: string;
  originalBytes: number;
  originalWidth: number;
  originalHeight: number;
  outputMime: string;
  outputExt: string;
  outputBytes: number;
  outputWidth: number;
  outputHeight: number;
  savingsPercent: number;
  hasAlpha: boolean;
  outputBase64: string;
  processingMs: number;
}

export class ImageProcessingError extends Error {
  status: number;
  code: string;
  setupHint?: string;

  constructor(message: string, status: number, code: string, setupHint?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.setupHint = setupHint;
  }
}

export function getWorkerUrl(): string | null {
  const raw = (process.env.IMAGE_WORKER_URL || '').trim();
  if (!raw) return null;

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ImageProcessingError('IMAGE_WORKER_URL is not a valid absolute URL.', 503, 'WORKER_URL_INVALID');
  }

  const isLocalHttp =
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
  if (
    (parsed.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && isLocalHttp)) ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash
  ) {
    throw new ImageProcessingError(
      'IMAGE_WORKER_URL must be an HTTPS base URL without credentials, query, or fragment.',
      503,
      'WORKER_URL_INVALID'
    );
  }
  return parsed.toString().replace(/\/+$/, '');
}

export function getCapabilitiesStatus() {
  const workerUrl = getWorkerUrl();
  const serverless = process.env.VERCEL === '1' || process.env.VERCEL === 'true';
  return {
    workerConfigured: Boolean(workerUrl),
    serverless,
    maxUploadBytes: serverless ? 4 * 1024 * 1024 : MAX_IMAGE_FILE_BYTES,
    tools: {
      'remove-bg': {
        engine: 'rembg (danielgatis/rembg)',
        available: Boolean(workerUrl),
        executionTarget: workerUrl ? 'python-worker' : 'requires-python-worker',
      },
      upscale: {
        engine: 'Real-ESRGAN (xinntao/Real-ESRGAN)',
        available: Boolean(workerUrl),
        executionTarget: workerUrl ? 'python-worker' : 'requires-python-worker',
        scales: [2, 4],
      },
      webp: {
        engine: workerUrl ? 'Pillow (python-pillow/Pillow)' : 'Sharp / libwebp (Node Adapter)',
        available: true,
        executionTarget: workerUrl ? 'python-worker' : 'local-node-adapter',
      },
    },
  };
}

async function callPythonWorker(
  endpoint: string,
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  fields: Record<string, string>
): Promise<{ outputBuffer: Buffer; outputMime: string; width: number; height: number; engine: string }> {
  const workerUrl = getWorkerUrl();
  if (!workerUrl) {
    throw new ImageProcessingError(
      'Dedicated Python Image Worker is not configured.',
      503,
      'WORKER_NOT_CONFIGURED',
      'Deploy the included /worker FastAPI service (rembg, Real-ESRGAN, Pillow) and set IMAGE_WORKER_URL in environment variables.'
    );
  }

  const workerSecret = (process.env.IMAGE_WORKER_SECRET || '').trim();
  if (!workerSecret) {
    throw new ImageProcessingError(
      'IMAGE_WORKER_SECRET is required whenever IMAGE_WORKER_URL is configured.',
      503,
      'WORKER_SECRET_MISSING'
    );
  }

  const form = new FormData();
  const blob = new Blob([new Uint8Array(fileBuffer)], { type: mimeType });
  form.append('file', blob, fileName);
  for (const [k, v] of Object.entries(fields)) {
    form.append(k, v);
  }

  const headers: Record<string, string> = {
    'X-Worker-Secret': workerSecret,
  };

  const controller = new AbortController();
  // Vercel's configured API function limit is 30s; fail before the platform kills the request.
  const timeoutMs = process.env.VERCEL ? 25_000 : 120_000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(`${workerUrl}${endpoint}`, {
      method: 'POST',
      headers,
      body: form,
      signal: controller.signal,
      redirect: 'error',
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new ImageProcessingError(
        `Image worker returned HTTP ${resp.status}${errText ? `: ${errText}` : ''}`,
        resp.status >= 400 && resp.status < 600 ? resp.status : 502,
        'WORKER_ERROR'
      );
    }

    const arrayBuf = await resp.arrayBuffer();
    const outputBuffer = Buffer.from(arrayBuf);
    const meta = await sharp(outputBuffer).metadata();

    return {
      outputBuffer,
      outputMime: resp.headers.get('content-type') || 'image/png',
      width: meta.width || 0,
      height: meta.height || 0,
      engine: resp.headers.get('x-image-engine') || 'python-worker',
    };
  } catch (err) {
    if (err instanceof ImageProcessingError) throw err;
    throw new ImageProcessingError(
      err instanceof Error ? err.message : 'Failed to reach Python Image Worker',
      502,
      'WORKER_UNREACHABLE'
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function processImageRequest(params: {
  operation: ImageOperation;
  buffer: Buffer;
  originalName: string;
  declaredMime?: string;
  quality?: unknown;
  scale?: unknown;
}): Promise<ImageProcessingResult> {
  const startedAt = Date.now();
  const allowedMimes =
    params.operation === 'webp'
      ? new Set(['image/png', 'image/jpeg'])
      : ALLOWED_IMAGE_MIME_TYPES;

  const check = validateImageUploadInput({
    buffer: params.buffer,
    declaredMime: params.declaredMime,
    allowedMimes,
  });
  if (!check.ok) throw new ImageProcessingError(check.error, 400, 'INVALID_IMAGE');

  let inputMeta: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>;
  try {
    inputMeta = await sharp(params.buffer).metadata();
  } catch {
    throw new ImageProcessingError('Could not decode uploaded image file.', 400, 'CORRUPT_IMAGE');
  }

  const dimCheck = validateImageDimensions(inputMeta.width, inputMeta.height);
  if (!dimCheck.ok) throw new ImageProcessingError(dimCheck.error, 400, 'DIMENSIONS_EXCEEDED');

  const origWidth = inputMeta.width || 0;
  const origHeight = inputMeta.height || 0;

  if (params.operation === 'remove-bg') {
    const workerRes = await callPythonWorker(
      '/api/rembg',
      params.buffer,
      params.originalName,
      check.detectedMime,
      {}
    );
    return {
      operation: 'remove-bg',
      adapter: 'WorkerHttpAdapter',
      engine: workerRes.engine || 'rembg (u2net)',
      originalFileName: params.originalName,
      originalMime: check.detectedMime,
      originalBytes: params.buffer.length,
      originalWidth: origWidth,
      originalHeight: origHeight,
      outputMime: 'image/png',
      outputExt: 'png',
      outputBytes: workerRes.outputBuffer.length,
      outputWidth: workerRes.width || origWidth,
      outputHeight: workerRes.height || origHeight,
      savingsPercent: calculateSavingsPercent(params.buffer.length, workerRes.outputBuffer.length),
      hasAlpha: true,
      outputBase64: workerRes.outputBuffer.toString('base64'),
      processingMs: Date.now() - startedAt,
    };
  }

  if (params.operation === 'upscale') {
    const scale = clampUpscaleFactor(params.scale);
    const outWidth = origWidth * scale;
    const outHeight = origHeight * scale;
    if (outWidth > 16_384 || outHeight > 16_384 || outWidth * outHeight > 64_000_000) {
      throw new ImageProcessingError(
        'Requested upscale exceeds the safe output dimensions or 64 MP output limit.',
        400,
        'UPSCALE_OUTPUT_TOO_LARGE'
      );
    }

    const workerRes = await callPythonWorker(
      '/api/upscale',
      params.buffer,
      params.originalName,
      check.detectedMime,
      { scale: String(scale) }
    );
    return {
      operation: 'upscale',
      adapter: 'WorkerHttpAdapter',
      engine: workerRes.engine || `Real-ESRGAN (${scale}x)`,
      originalFileName: params.originalName,
      originalMime: check.detectedMime,
      originalBytes: params.buffer.length,
      originalWidth: origWidth,
      originalHeight: origHeight,
      outputMime: workerRes.outputMime || 'image/png',
      outputExt: 'png',
      outputBytes: workerRes.outputBuffer.length,
      outputWidth: workerRes.width || outWidth,
      outputHeight: workerRes.height || outHeight,
      savingsPercent: calculateSavingsPercent(params.buffer.length, workerRes.outputBuffer.length),
      hasAlpha: Boolean(inputMeta.hasAlpha),
      outputBase64: workerRes.outputBuffer.toString('base64'),
      processingMs: Date.now() - startedAt,
    };
  }

  // WebP uses the private worker when configured, otherwise the built-in Sharp/libwebp adapter.
  const quality = clampWebpQuality(params.quality);
  if (getWorkerUrl()) {
    const workerRes = await callPythonWorker(
      '/api/webp',
      params.buffer,
      params.originalName,
      check.detectedMime,
      { quality: String(quality) }
    );
    return {
      operation: 'webp',
      adapter: 'WorkerHttpAdapter',
      engine: workerRes.engine || 'Pillow (WebP)',
      originalFileName: params.originalName,
      originalMime: check.detectedMime,
      originalBytes: params.buffer.length,
      originalWidth: origWidth,
      originalHeight: origHeight,
      outputMime: 'image/webp',
      outputExt: 'webp',
      outputBytes: workerRes.outputBuffer.length,
      outputWidth: workerRes.width || origWidth,
      outputHeight: workerRes.height || origHeight,
      savingsPercent: calculateSavingsPercent(params.buffer.length, workerRes.outputBuffer.length),
      hasAlpha: Boolean(inputMeta.hasAlpha),
      outputBase64: workerRes.outputBuffer.toString('base64'),
      processingMs: Date.now() - startedAt,
    };
  }

  const { data: outputBuffer, info } = await sharp(params.buffer)
    .rotate()
    .webp({
      quality,
      alphaQuality: 100,
      effort: 4,
    })
    .toBuffer({ resolveWithObject: true });

  // Vercel function responses have a 4.5 MB payload ceiling; JSON base64 expands binary data.
  if (process.env.VERCEL && outputBuffer.length > 2_900_000) {
    throw new ImageProcessingError(
      'The WebP output is too large to return through a Vercel Function. Configure IMAGE_WORKER_URL for direct browser-to-worker processing.',
      413,
      'OUTPUT_TOO_LARGE_USE_WORKER'
    );
  }

  return {
    operation: 'webp',
    adapter: 'LocalSharpWebpAdapter',
    engine: 'Sharp / libwebp',
    originalFileName: params.originalName,
    originalMime: check.detectedMime,
    originalBytes: params.buffer.length,
    originalWidth: origWidth,
    originalHeight: origHeight,
    outputMime: 'image/webp',
    outputExt: 'webp',
    outputBytes: outputBuffer.length,
    outputWidth: info.width || origWidth,
    outputHeight: info.height || origHeight,
    savingsPercent: calculateSavingsPercent(params.buffer.length, outputBuffer.length),
    hasAlpha: Boolean(inputMeta.hasAlpha),
    outputBase64: outputBuffer.toString('base64'),
    processingMs: Date.now() - startedAt,
  };
}
