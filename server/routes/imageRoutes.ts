/**
 * Image Processing Studio Backend Routes (/api/image/*)
 * Handles file validation, temp artifact cleanup, adapter routing, and job status.
 */
import express from 'express';
import multer from 'multer';
import {
  enqueueImageJob,
  getCapabilitiesStatus,
  getImageJob,
  ImageOperation,
  ImageProcessingError,
  processImageRequest,
} from '../services/imageProcessingAdapter.ts';
import { MAX_IMAGE_FILE_BYTES } from '../services/imageValidation.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_FILE_BYTES,
    files: 1,
  },
});

export const imageRouter = express.Router();

imageRouter.get('/capabilities', (_req, res) => {
  res.json(getCapabilitiesStatus());
});

async function handleImageRoute(operation: ImageOperation, req: express.Request, res: express.Response) {
  if (!req.file) {
    return res.status(400).json({
      error: 'No image file provided. Upload an image using multipart field "file".',
      code: 'MISSING_FILE',
    });
  }

  const asyncMode = req.query.async === '1' || req.body?.async === 'true';

  if (asyncMode) {
    const job = enqueueImageJob({
      operation,
      buffer: req.file.buffer,
      originalName: req.file.originalname || 'image',
      declaredMime: req.file.mimetype,
      quality: req.body?.quality,
      scale: req.body?.scale,
    });
    return res.status(202).json(job);
  }

  try {
    const result = await processImageRequest({
      operation,
      buffer: req.file.buffer,
      originalName: req.file.originalname || 'image',
      declaredMime: req.file.mimetype,
      quality: req.body?.quality,
      scale: req.body?.scale,
    });
    return res.json(result);
  } catch (err) {
    if (err instanceof ImageProcessingError) {
      return res.status(err.status).json({
        error: err.message,
        code: err.code,
        setupHint: err.setupHint,
      });
    }
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected image processing error',
      code: 'PROCESSING_FAILED',
    });
  }
}

imageRouter.post('/remove-bg', upload.single('file'), (req, res) => {
  void handleImageRoute('remove-bg', req, res);
});

imageRouter.post('/upscale', upload.single('file'), (req, res) => {
  void handleImageRoute('upscale', req, res);
});

imageRouter.post('/webp', upload.single('file'), (req, res) => {
  void handleImageRoute('webp', req, res);
});

imageRouter.get('/jobs/:jobId', (req, res) => {
  const job = getImageJob(req.params.jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found or expired' });
  }
  return res.json(job);
});

// Multer error handler (file too large, etc.)
imageRouter.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: `File exceeds maximum allowed upload limit of ${(MAX_IMAGE_FILE_BYTES / (1024 * 1024)).toFixed(0)} MB.`,
        code: 'FILE_TOO_LARGE',
      });
    }
    return res.status(400).json({ error: err.message, code: err.code });
  }
  next(err);
});
