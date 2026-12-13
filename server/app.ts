/**
 * Shared Express Application Factory
 * Used by both server.ts (Node/AI Studio preview) and api/index.ts (Vercel Serverless)
 */
import express from 'express';
import { gscRouter } from './routes/gscRoutes.ts';
import { imageRouter } from './routes/imageRoutes.ts';
import { seoToolsRouter } from './routes/seoToolsRoutes.ts';
import { assertProductionConfig } from './services/productionConfig.ts';

export function createApiApp() {
  assertProductionConfig();
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      gscOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      imageWorkerConfigured: Boolean(process.env.IMAGE_WORKER_URL),
      seoWorkerConfigured: Boolean(process.env.SEO_WORKER_URL && process.env.SEO_WORKER_SECRET),
    });
  });

  app.use('/api/gsc', gscRouter);
  app.use('/api/image', imageRouter);
  app.use('/api/seo-tools', seoToolsRouter);

  return app;
}
