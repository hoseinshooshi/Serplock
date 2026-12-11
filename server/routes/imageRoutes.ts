/**
 * Image Processing Studio Backend Routes (/api/image/*)
 * Enforces Firebase authentication before upload parsing and routes synchronous image processing.
 */
import express from 'express';
import multer from 'multer';
import {
  getCapabilitiesStatus,
  getWorkerUrl,
  ImageOperation,
  ImageProcessingError,
  processImageRequest,
} from '../services/imageProcessingAdapter.ts';
import { MAX_IMAGE_FILE_BYTES } from '../services/imageValidation.ts';
import { verifyFirebaseBearerToken } from '../services/firebaseAuthVerify.ts';
import { createImageWorkerTicket } from '../services/imageWorkerTicket.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_FILE_BYTES,
    files: 1,
  },
});

export const imageRouter = express.Router();

// Protect this router before multer reads the multipart body into memory.
imageRouter.use(async (req, res, next) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
  }
  res.locals.userId = user.uid;
  next();
});

imageRouter.get('/capabilities', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(getCapabilitiesStatus());
});

imageRouter.post('/worker-ticket', (req, res) => {
  const operation = req.body?.operation;
  if (!['remove-bg', 'upscale', 'webp'].includes(operation)) {
    return res.status(400).json({ error: 'A valid image operation is required.', code: 'INVALID_OPERATION' });
  }

  try {
    const workerUrl = getWorkerUrl();
    if (!workerUrl) {
      return res.status(503).json({
        error: 'Dedicated Python Image Worker is not configured.',
        code: 'WORKER_NOT_CONFIGURED',
      });
    }
    const { ticket, expiresIn } = createImageWorkerTicket(res.locals.userId, operation as ImageOperation);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    return res.json({ workerUrl, ticket, expiresIn });
  } catch (err) {
    return res.status(503).json({
      error: err instanceof Error ? err.message : 'Could not issue worker ticket.',
      code: 'WORKER_TICKET_FAILED',
    });
  }
});

async function handleImageRoute(operation: ImageOperation, req: express.Request, res: express.Response) {
  if (!req.file) {
    return res.status(400).json({
      error: 'No image file provided. Upload an image using multipart field "file".',
      code: 'MISSING_FILE',
    });
  }

  // Do not return an in-memory 202 job: it would disappear across Vercel instances.
  // A durable async queue will be enabled only when persistent blob storage + a worker queue are configured.
  const asyncMode = req.query.async === '1' || req.body?.async === 'true';
  if (asyncMode) {
    return res.status(409).json({
      error: 'Asynchronous image jobs are not enabled on this deployment. Use the synchronous processing endpoint.',
      code: 'ASYNC_JOBS_NOT_CONFIGURED',
    });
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
