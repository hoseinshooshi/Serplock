/**
 * Frontend API Client for authenticated Image Processing Studio (/api/image/*).
 * When a private Worker is configured, binaries travel directly between browser and
 * Worker using a short-lived operation ticket; the Worker shared secret never reaches the client.
 */
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase.ts';

async function getImageAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser || await new Promise<typeof auth.currentUser>(resolve => {
    const unsubscribe = onAuthStateChanged(auth, currentUser => {
      unsubscribe();
      resolve(currentUser);
    });
  });
  if (!user || user.isAnonymous) {
    throw new Error('Please sign in with a registered account to use Image Processing Studio.');
  }
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

export type ImageStudioOperation = 'remove-bg' | 'upscale' | 'webp';

export interface ImageCapabilitiesResponse {
  workerConfigured: boolean;
  serverless: boolean;
  maxUploadBytes: number;
  tools: {
    'remove-bg': { engine: string; available: boolean; executionTarget: string };
    upscale: { engine: string; available: boolean; executionTarget: string; scales: number[] };
    webp: { engine: string; available: boolean; executionTarget: string };
  };
}

export interface ImageProcessResponse {
  operation: ImageStudioOperation;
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

export interface ImageClientError extends Error {
  code?: string;
  setupHint?: string;
}

interface WorkerTicketResponse {
  workerUrl: string;
  ticket: string;
  expiresIn: number;
}

function endpointFor(operation: ImageStudioOperation): string {
  return operation === 'remove-bg'
    ? '/api/rembg'
    : operation === 'upscale'
      ? '/api/upscale'
      : '/api/webp';
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

async function readImageDimensions(blob: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(blob);
  const dimensions = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return dimensions;
}

async function readErrorMessage(response: Response): Promise<{ message: string; code?: string; setupHint?: string }> {
  const text = await response.text();
  try {
    const data = JSON.parse(text) as { detail?: string; error?: string; code?: string; setupHint?: string };
    return {
      message: data.error || data.detail || `Image worker returned HTTP ${response.status}`,
      code: data.code,
      setupHint: data.setupHint,
    };
  } catch {
    return { message: text || `Image worker returned HTTP ${response.status}` };
  }
}

export async function fetchImageStudioCapabilities(): Promise<ImageCapabilitiesResponse> {
  const headers = await getImageAuthHeaders();
  const resp = await fetch('/api/image/capabilities', { headers, cache: 'no-store' });
  if (!resp.ok) {
    throw new Error('Failed to load Image Studio capabilities');
  }
  return resp.json();
}

async function fetchWorkerTicket(
  operation: ImageStudioOperation,
  authHeaders: Record<string, string>
): Promise<WorkerTicketResponse | null> {
  const response = await fetch('/api/image/worker-ticket', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ operation }),
  });

  if (response.ok) return response.json();

  const data = await response.json().catch(() => ({} as { error?: string; code?: string; setupHint?: string }));
  if (data.code === 'WORKER_NOT_CONFIGURED') return null;

  const err = new Error(data.error || 'Could not authorize direct image worker upload') as ImageClientError;
  err.code = data.code;
  err.setupHint = data.setupHint;
  throw err;
}

async function processDirectWithWorker(params: {
  operation: ImageStudioOperation;
  file: File;
  quality?: number;
  scale?: 2 | 4;
  ticket: WorkerTicketResponse;
}): Promise<ImageProcessResponse> {
  const formData = new FormData();
  formData.append('file', params.file);
  if (typeof params.quality === 'number') formData.append('quality', String(params.quality));
  if (params.scale) formData.append('scale', String(params.scale));

  let response: Response;
  try {
    response = await fetch(`${params.ticket.workerUrl}${endpointFor(params.operation)}`, {
      method: 'POST',
      headers: { 'X-Worker-Ticket': params.ticket.ticket },
      body: formData,
    });
  } catch {
    const err = new Error(
      'Could not reach the image worker. Check that the Worker CORS allowlist includes this website origin.'
    ) as ImageClientError;
    err.code = 'WORKER_UNREACHABLE';
    throw err;
  }

  if (!response.ok) {
    const details = await readErrorMessage(response);
    const err = new Error(details.message) as ImageClientError;
    err.code = details.code || 'WORKER_ERROR';
    err.setupHint = details.setupHint;
    throw err;
  }

  const outputBlob = await response.blob();
  const [originalDimensions, outputDimensions, outputBase64] = await Promise.all([
    readImageDimensions(params.file),
    readImageDimensions(outputBlob),
    blobToBase64(outputBlob),
  ]);
  const outputMime = outputBlob.type || 'application/octet-stream';
  const outputExt = outputMime === 'image/webp' ? 'webp' : outputMime === 'image/png' ? 'png' : 'jpg';

  return {
    operation: params.operation,
    adapter: 'DirectWorkerUpload',
    engine: response.headers.get('x-image-engine') || 'Python Image Worker',
    originalFileName: params.file.name,
    originalMime: params.file.type || 'application/octet-stream',
    originalBytes: params.file.size,
    originalWidth: originalDimensions.width,
    originalHeight: originalDimensions.height,
    outputMime,
    outputExt,
    outputBytes: outputBlob.size,
    outputWidth: outputDimensions.width,
    outputHeight: outputDimensions.height,
    savingsPercent: params.file.size > 0
      ? Number((((params.file.size - outputBlob.size) / params.file.size) * 100).toFixed(1))
      : 0,
    hasAlpha: response.headers.get('x-image-has-alpha') === 'true',
    outputBase64,
    processingMs: Number(response.headers.get('x-image-processing-ms') || 0),
  };
}

export async function processImageWithStudio(params: {
  operation: ImageStudioOperation;
  file: File;
  quality?: number;
  scale?: 2 | 4;
}): Promise<ImageProcessResponse> {
  const headers = await getImageAuthHeaders();
  const ticket = await fetchWorkerTicket(params.operation, headers);

  // Direct browser-to-worker transfer avoids Vercel Function request/response payload ceilings.
  if (ticket) {
    return processDirectWithWorker({ ...params, ticket });
  }

  // The built-in Sharp path is retained for WebP when no external Worker is deployed.
  if (params.operation !== 'webp') {
    const err = new Error('A dedicated Python Image Worker is required for this tool.') as ImageClientError;
    err.code = 'WORKER_NOT_CONFIGURED';
    err.setupHint = 'Deploy worker/ and configure IMAGE_WORKER_URL plus IMAGE_WORKER_SECRET.';
    throw err;
  }

  const capabilities = await fetchImageStudioCapabilities();
  if (params.file.size > capabilities.maxUploadBytes) {
    const err = new Error(
      capabilities.serverless
        ? 'Without a Worker, Vercel uploads are limited to 4 MB. Configure the Image Worker to process larger images.'
        : 'The uploaded file exceeds the configured image size limit.'
    ) as ImageClientError;
    err.code = 'FILE_TOO_LARGE';
    throw err;
  }

  const formData = new FormData();
  formData.append('file', params.file);
  if (typeof params.quality === 'number') formData.append('quality', String(params.quality));

  const response = await fetch('/api/image/webp', {
    method: 'POST',
    headers,
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data.error || 'Image processing failed') as ImageClientError;
    err.code = data.code;
    err.setupHint = data.setupHint;
    throw err;
  }

  return data as ImageProcessResponse;
}
