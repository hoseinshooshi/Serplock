/**
 * Frontend API Client for authenticated Image Processing Studio (/api/image/*)
 */
import { auth } from './firebase.ts';

async function getImageAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) {
    throw new Error('Please sign in with a registered account to use Image Processing Studio.');
  }
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

export type ImageStudioOperation = 'remove-bg' | 'upscale' | 'webp';

export interface ImageCapabilitiesResponse {
  workerConfigured: boolean;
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

export async function fetchImageStudioCapabilities(): Promise<ImageCapabilitiesResponse> {
  const headers = await getImageAuthHeaders();
  const resp = await fetch('/api/image/capabilities', { headers, cache: 'no-store' });
  if (!resp.ok) {
    throw new Error('Failed to load Image Studio capabilities');
  }
  return resp.json();
}

export async function processImageWithStudio(params: {
  operation: ImageStudioOperation;
  file: File;
  quality?: number;
  scale?: 2 | 4;
}): Promise<ImageProcessResponse> {
  const formData = new FormData();
  formData.append('file', params.file);
  if (typeof params.quality === 'number') {
    formData.append('quality', String(params.quality));
  }
  if (params.scale) {
    formData.append('scale', String(params.scale));
  }

  const endpoint =
    params.operation === 'remove-bg'
      ? '/api/image/remove-bg'
      : params.operation === 'upscale'
      ? '/api/image/upscale'
      : '/api/image/webp';

  const headers = await getImageAuthHeaders();
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: formData,
  });

  const data = await resp.json();
  if (!resp.ok) {
    const err = new Error(data.error || 'Image processing failed') as ImageClientError;
    err.code = data.code;
    err.setupHint = data.setupHint;
    throw err;
  }

  return data as ImageProcessResponse;
}
