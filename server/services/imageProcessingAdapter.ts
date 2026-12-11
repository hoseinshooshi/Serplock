/**
 * Pluggable Image Processing Adapter Layer
 * Decouples the frontend & Express API from where image processing executes:
 *  - Python Worker (FastAPI running rembg, Real-ESRGAN, Pillow) via IMAGE_WORKER_URL
 *  - Local Node/Sharp adapter for fast WebP conversion & metadata inspection
 *  - Async job queue & temporary file auto-cleanup
 */
import sharp from 'sharp';
import crypto from 'node:crypto';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  calculateSavingsPercent,
  clampUpscaleFactor,
  clampWebpQuality,
  validateImageDimensions,
  validateImageUploadInput,
} from './imageValidation.ts';
import { removeTempFile, startTempCleanupScheduler, writeTempArtifact } from './tempStorage.ts';

startTempCleanupScheduler();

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

export interface ImageJobStatus {
  id: string;
  operation: ImageOperation;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  createdAt: string;
  error?: string;
  code?: string;
  setupHint?: string;
  result?: ImageProcessingResult;
}

const jobStore = new Map<string, ImageJobStatus>();

function pruneOldJobs() {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [id, job] of jobStore.entries()) {
    if (new Date(job.createdAt).getTime() < cutoff) {
      jobStore.delete(id);
    }
  }
}

export function getWorkerUrl(): string | null {
  const url = (process.env.IMAGE_WORKER_URL || '').trim().replace(/\/+$/, '');
  return url || null;
}

export function getCapabilitiesStatus() {
  const workerUrl = getWorkerUrl();
  return {
    workerConfigured: Boolean(workerUrl),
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

  const form = new FormData();
  const blob = new Blob([new Uint8Array(fileBuffer)], { type: mimeType });
  form.append('file', blob, fileName);
  for (const [k, v] of Object.entries(fields)) {
    form.append(k, v);
  }

  const headers: Record<string, string> = {};
  if (process.env.IMAGE_WORKER_SECRET) {
    headers['X-Worker-Secret'] = process.env.IMAGE_WORKER_SECRET;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);

  try {
    const resp = await fetch(`${workerUrl}${endpoint}`, {
      method: 'POST',
      headers,
      body: form,
      signal: controller.signal,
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
  if (!check.ok) {
    throw new ImageProcessingError(check.error, 400, 'INVALID_IMAGE');
  }

  let inputMeta: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>;
  try {
    inputMeta = await sharp(params.buffer).metadata();
  } catch {
    throw new ImageProcessingError('Could not decode uploaded image file.', 400, 'CORRUPT_IMAGE');
  }

  const dimCheck = validateImageDimensions(inputMeta.width, inputMeta.height);
  if (!dimCheck.ok) {
    throw new ImageProcessingError(dimCheck.error, 400, 'DIMENSIONS_EXCEEDED');
  }

  const inputExt = check.detectedMime === 'image/png' ? 'png' : check.detectedMime === 'image/webp' ? 'webp' : 'jpg';
  const tempIn = await writeTempArtifact(params.buffer, inputExt);
  let tempOutPath: string | null = null;

  try {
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
      const tempOut = await writeTempArtifact(workerRes.outputBuffer, 'png');
      tempOutPath = tempOut.filePath;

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
      const workerRes = await callPythonWorker(
        '/api/upscale',
        params.buffer,
        params.originalName,
        check.detectedMime,
        { scale: String(scale) }
      );
      const tempOut = await writeTempArtifact(workerRes.outputBuffer, 'png');
      tempOutPath = tempOut.filePath;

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
        outputWidth: workerRes.width || origWidth * scale,
        outputHeight: workerRes.height || origHeight * scale,
        savingsPercent: calculateSavingsPercent(params.buffer.length, workerRes.outputBuffer.length),
        hasAlpha: Boolean(inputMeta.hasAlpha),
        outputBase64: workerRes.outputBuffer.toString('base64'),
        processingMs: Date.now() - startedAt,
      };
    }

    // WebP Converter: use Python Pillow worker if configured, else Node Sharp adapter
    const quality = clampWebpQuality(params.quality);
    if (getWorkerUrl()) {
      const workerRes = await callPythonWorker(
        '/api/webp',
        params.buffer,
        params.originalName,
        check.detectedMime,
        { quality: String(quality) }
      );
      const tempOut = await writeTempArtifact(workerRes.outputBuffer, 'webp');
      tempOutPath = tempOut.filePath;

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

    const tempOut = await writeTempArtifact(outputBuffer, 'webp');
    tempOutPath = tempOut.filePath;

    return {
      operation: 'webp',
      adapter: 'LocalSharpWebpAdapter',
      engine: 'Sharp / libwebp (Pillow-compatible API)',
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
  } finally {
    await removeTempFile(tempIn.filePath);
    await removeTempFile(tempOutPath);
  }
}

export function enqueueImageJob(params: {
  operation: ImageOperation;
  buffer: Buffer;
  originalName: string;
  declaredMime?: string;
  quality?: unknown;
  scale?: unknown;
}): ImageJobStatus {
  pruneOldJobs();
  const id = `imgjob-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const job: ImageJobStatus = {
    id,
    operation: params.operation,
    status: 'queued',
    progress: 10,
    createdAt: new Date().toISOString(),
  };
  jobStore.set(id, job);

  setImmediate(async () => {
    const current = jobStore.get(id);
    if (!current) return;
    current.status = 'processing';
    current.progress = 45;

    try {
      const result = await processImageRequest(params);
      current.status = 'completed';
      current.progress = 100;
      current.result = result;
    } catch (err) {
      current.status = 'failed';
      current.progress = 100;
      if (err instanceof ImageProcessingError) {
        current.error = err.message;
        current.code = err.code;
        current.setupHint = err.setupHint;
      } else {
        current.error = err instanceof Error ? err.message : 'Image processing failed';
        current.code = 'PROCESSING_ERROR';
      }
    }
  });

  return job;
}

export function getImageJob(jobId: string): ImageJobStatus | null {
  return jobStore.get(jobId) || null;
}
