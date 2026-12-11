/**
 * Backend image file validation & dimension/compression utilities
 */

export const MAX_IMAGE_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_IMAGE_DIMENSION_PX = 8192;
export const MAX_IMAGE_MEGAPIXELS = 36_000_000;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export interface ImageMagicCheckResult {
  valid: boolean;
  detectedMime: 'image/png' | 'image/jpeg' | 'image/webp' | null;
  error?: string;
}

export function detectImageSignature(buffer: Buffer): ImageMagicCheckResult {
  if (!buffer || buffer.length < 12) {
    return { valid: false, detectedMime: null, error: 'File is empty or too small to be a valid image.' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, detectedMime: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, detectedMime: 'image/jpeg' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { valid: true, detectedMime: 'image/webp' };
  }

  return {
    valid: false,
    detectedMime: null,
    error: 'Unsupported or invalid image signature. Only PNG, JPG/JPEG, and WebP are accepted.',
  };
}

export function validateImageUploadInput(params: {
  buffer: Buffer;
  declaredMime?: string;
  allowedMimes?: Set<string>;
  maxBytes?: number;
}): { ok: true; detectedMime: 'image/png' | 'image/jpeg' | 'image/webp' } | { ok: false; error: string } {
  const maxBytes = params.maxBytes ?? MAX_IMAGE_FILE_BYTES;
  if (params.buffer.length === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }
  if (params.buffer.length > maxBytes) {
    return {
      ok: false,
      error: `File exceeds maximum allowed size of ${(maxBytes / (1024 * 1024)).toFixed(0)} MB.`,
    };
  }

  const sig = detectImageSignature(params.buffer);
  if (!sig.valid || !sig.detectedMime) {
    return { ok: false, error: sig.error || 'Invalid image format.' };
  }

  if (params.allowedMimes && !params.allowedMimes.has(sig.detectedMime)) {
    return {
      ok: false,
      error: `Image format ${sig.detectedMime} is not supported for this tool.`,
    };
  }

  return { ok: true, detectedMime: sig.detectedMime };
}

export function validateImageDimensions(width?: number, height?: number): { ok: true } | { ok: false; error: string } {
  if (!width || !height || width <= 0 || height <= 0) {
    return { ok: false, error: 'Unable to determine valid image dimensions.' };
  }
  if (width > MAX_IMAGE_DIMENSION_PX || height > MAX_IMAGE_DIMENSION_PX) {
    return {
      ok: false,
      error: `Image dimensions (${width}x${height}) exceed maximum ${MAX_IMAGE_DIMENSION_PX}px per side.`,
    };
  }
  if (width * height > MAX_IMAGE_MEGAPIXELS) {
    return {
      ok: false,
      error: `Image resolution (${((width * height) / 1_000_000).toFixed(1)} MP) exceeds the 36 MP limit.`,
    };
  }
  return { ok: true };
}

export function clampWebpQuality(quality: unknown): number {
  const n = Number(quality);
  if (!Number.isFinite(n)) return 82;
  return Math.max(1, Math.min(100, Math.round(n)));
}

export function clampUpscaleFactor(scale: unknown): 2 | 4 {
  return Number(scale) === 4 ? 4 : 2;
}

export function calculateSavingsPercent(originalBytes: number, outputBytes: number): number {
  if (originalBytes <= 0) return 0;
  return Number((((originalBytes - outputBytes) / originalBytes) * 100).toFixed(1));
}
