import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSavingsPercent,
  clampUpscaleFactor,
  clampWebpQuality,
  detectImageSignature,
  MAX_IMAGE_FILE_BYTES,
  validateImageDimensions,
  validateImageUploadInput,
} from './imageValidation';

test('detectImageSignature recognizes PNG, JPEG, and WebP magic bytes', () => {
  const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.deepEqual(detectImageSignature(pngBuf), { valid: true, detectedMime: 'image/png' });

  const jpgBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(detectImageSignature(jpgBuf), { valid: true, detectedMime: 'image/jpeg' });

  const webpBuf = Buffer.concat([
    Buffer.from('RIFF', 'ascii'),
    Buffer.from([0, 0, 0, 0]),
    Buffer.from('WEBP', 'ascii'),
  ]);
  assert.deepEqual(detectImageSignature(webpBuf), { valid: true, detectedMime: 'image/webp' });
});

test('detectImageSignature and validateImageUploadInput reject invalid or oversized buffers', () => {
  const textBuf = Buffer.from('not-an-image-file-content');
  assert.equal(detectImageSignature(textBuf).valid, false);
  assert.equal(validateImageUploadInput({ buffer: textBuf }).ok, false);

  const empty = Buffer.alloc(0);
  assert.equal(validateImageUploadInput({ buffer: empty }).ok, false);

  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(
    validateImageUploadInput({
      buffer: pngHeader,
      allowedMimes: new Set(['image/jpeg']),
    }).ok,
    false
  );

  assert.equal(
    validateImageUploadInput({
      buffer: pngHeader,
      maxBytes: 4,
    }).ok,
    false
  );
  assert.ok(MAX_IMAGE_FILE_BYTES === 15 * 1024 * 1024);
});

test('validateImageDimensions enforces max side and megapixel limits', () => {
  assert.equal(validateImageDimensions(1920, 1080).ok, true);
  assert.equal(validateImageDimensions(0, 100).ok, false);
  assert.equal(validateImageDimensions(9000, 1000).ok, false);
  assert.equal(validateImageDimensions(7000, 7000).ok, false); // 49 MP > 36 MP
});

test('quality, upscale factor clamping, and savings calculation work cleanly', () => {
  assert.equal(clampWebpQuality(undefined), 82);
  assert.equal(clampWebpQuality(-10), 1);
  assert.equal(clampWebpQuality(150), 100);
  assert.equal(clampWebpQuality(76.4), 76);

  assert.equal(clampUpscaleFactor(4), 4);
  assert.equal(clampUpscaleFactor('4'), 4);
  assert.equal(clampUpscaleFactor(2), 2);
  assert.equal(clampUpscaleFactor(8), 2);

  assert.equal(calculateSavingsPercent(1000, 400), 60);
  assert.equal(calculateSavingsPercent(1000, 1200), -20);
  assert.equal(calculateSavingsPercent(0, 100), 0);
});
