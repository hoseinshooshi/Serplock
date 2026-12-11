/**
 * Vercel Serverless API Catch-All Entrypoint
 * Routes /api/* requests through the shared Express app on Vercel.
 */
import { createApiApp } from '../server/app.ts';

const app = createApiApp();

export default app;
