import express from 'express';
import { verifyFirebaseBearerToken } from '../services/firebaseAuthVerify.ts';
import { analyzeSeoContent, validateSitemapXml } from '../services/seoContentAnalyzer.ts';
import {
  getDataForSeoKeywordSuggestions,
  getSeoProviderCapabilities,
  runPageSpeedAnalysis,
  validatePublicWebsiteUrl,
} from '../services/seoToolsProviders.ts';

export const seoToolsRouter = express.Router();

function isValidProjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
}
function sendError(res: express.Response, error: unknown, fallback: string) {
  const err = error as Error & { code?: string; status?: number };
  const status = Number.isInteger(err.status) && Number(err.status) >= 400 && Number(err.status) <= 599
    ? Number(err.status)
    : 500;
  return res.status(status).json({
    error: err instanceof Error ? err.message : fallback,
    code: err.code || 'SEO_TOOL_REQUEST_FAILED',
  });
}
function workerConfig(): { baseUrl: string; secret: string } | null {
  const baseUrl = (process.env.SEO_WORKER_URL || '').trim().replace(/\/+$/, '');
  const secret = (process.env.SEO_WORKER_SECRET || '').trim();
  if (!baseUrl || !secret) return null;
  return { baseUrl, secret };
}
async function callSeoWorker(path: string, userId: string, init?: RequestInit): Promise<any> {
  const config = workerConfig();
  if (!config) {
    const err = new Error('The dedicated SEO Worker is not configured. Full-site crawling is unavailable on this deployment.');
    (err as Error & { code?: string; status?: number }).code = 'SEO_WORKER_NOT_CONFIGURED';
    (err as Error & { status?: number }).status = 503;
    throw err;
  }
  const response = await fetch(config.baseUrl + path, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      'Content-Type': 'application/json',
      'X-SEO-Worker-Secret': config.secret,
      'X-SEO-User-Id': userId,
    },
    signal: init?.signal || AbortSignal.timeout(10_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(String(payload.detail || payload.error || 'SEO Worker request failed.').slice(0, 1000));
    (err as Error & { code?: string; status?: number }).code = response.status === 429 ? 'SEO_WORKER_BUSY' : 'SEO_WORKER_REQUEST_FAILED';
    (err as Error & { status?: number }).status = response.status;
    throw err;
  }
  return payload;
}

seoToolsRouter.use(async (req, res, next) => {
  const user = await verifyFirebaseBearerToken(req);
  if (!user || user.isAnonymous) {
    return res.status(401).json({ error: 'Sign in with a registered account to use SEO Tools.', code: 'AUTH_REQUIRED' });
  }
  res.locals.userId = user.uid;
  next();
});

seoToolsRouter.get('/capabilities', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const capabilities = getSeoProviderCapabilities();
  return res.json({
    ...capabilities,
    providers: {
      pageSpeed: capabilities.pageSpeedConfigured ? 'configured' : 'not-configured',
      dataForSeo: capabilities.dataForSeoConfigured ? 'configured' : 'not-configured',
      seoWorker: capabilities.seoWorkerConfigured ? 'configured' : 'not-configured',
    },
  });
});

seoToolsRouter.post('/content-audit', (req, res) => {
  const { projectId, inputType, content, sourceUrl, targetKeyword } = req.body || {};
  if (!isValidProjectId(projectId)) {
    return res.status(400).json({ error: 'A valid projectId is required.', code: 'INVALID_PROJECT' });
  }
  if (!['html', 'text'].includes(inputType)) {
    return res.status(400).json({ error: 'inputType must be html or text.', code: 'INVALID_INPUT_TYPE' });
  }
  if (typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'Paste HTML or text to analyze.', code: 'EMPTY_CONTENT' });
  }
  if (Buffer.byteLength(content, 'utf8') > 500_000) {
    return res.status(413).json({ error: 'The supplied content exceeds the 500 KB limit.', code: 'CONTENT_TOO_LARGE' });
  }
  if (sourceUrl !== undefined && sourceUrl !== null && sourceUrl !== '') {
    try { validatePublicWebsiteUrl(sourceUrl); }
    catch (error) { return sendError(res, error, 'Invalid source URL.'); }
  }
  if (targetKeyword !== undefined && (typeof targetKeyword !== 'string' || targetKeyword.length > 200)) {
    return res.status(400).json({ error: 'targetKeyword must be a string of 200 characters or fewer.', code: 'INVALID_KEYWORD' });
  }

  try {
    const result = analyzeSeoContent({
      inputType,
      content,
      sourceUrl: sourceUrl || null,
      targetKeyword: targetKeyword || null,
    });
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      toolId: 'content-analyzer',
      projectId,
      userId: res.locals.userId,
      runAt: new Date().toISOString(),
      result,
    });
  } catch (error) {
    return sendError(res, error, 'Content analysis failed.');
  }
});

seoToolsRouter.post('/sitemap/validate', (req, res) => {
  const { projectId, xml, siteHost } = req.body || {};
  if (!isValidProjectId(projectId)) {
    return res.status(400).json({ error: 'A valid projectId is required.', code: 'INVALID_PROJECT' });
  }
  if (typeof xml !== 'string' || !xml.trim()) {
    return res.status(400).json({ error: 'Paste the XML sitemap contents first.', code: 'EMPTY_SITEMAP' });
  }
  if (Buffer.byteLength(xml, 'utf8') > 2_000_000) {
    return res.status(413).json({ error: 'The XML input exceeds the 2 MB limit.', code: 'SITEMAP_TOO_LARGE' });
  }
  let host: string | undefined;
  if (siteHost) {
    try {
      const parsed = validatePublicWebsiteUrl(String(siteHost).includes('://') ? String(siteHost) : 'https://' + String(siteHost));
      host = parsed.hostname;
    } catch (error) {
      return sendError(res, error, 'Invalid site host.');
    }
  }
  try {
    const result = validateSitemapXml(xml, host);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ toolId: 'internal-linking', projectId, userId: res.locals.userId, runAt: new Date().toISOString(), result });
  } catch (error) {
    return sendError(res, error, 'Sitemap validation failed.');
  }
});

seoToolsRouter.post('/pagespeed', async (req, res) => {
  const { projectId, url, strategy } = req.body || {};
  if (!isValidProjectId(projectId)) {
    return res.status(400).json({ error: 'A valid projectId is required.', code: 'INVALID_PROJECT' });
  }
  if (!['mobile', 'desktop'].includes(strategy)) {
    return res.status(400).json({ error: 'Choose mobile or desktop strategy.', code: 'INVALID_STRATEGY' });
  }
  try {
    const target = validatePublicWebsiteUrl(url);
    const result = await runPageSpeedAnalysis({ url: target.toString(), strategy });
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ toolId: 'performance', projectId, userId: res.locals.userId, runAt: new Date().toISOString(), result });
  } catch (error) {
    return sendError(res, error, 'PageSpeed analysis failed.');
  }
});

seoToolsRouter.post('/keywords/suggestions', async (req, res) => {
  const { projectId, keyword, locationCode, languageName, limit = 50, costAcknowledged } = req.body || {};
  if (!isValidProjectId(projectId)) {
    return res.status(400).json({ error: 'A valid projectId is required.', code: 'INVALID_PROJECT' });
  }
  if (typeof keyword !== 'string' || !keyword.trim() || keyword.length > 200) {
    return res.status(400).json({ error: 'Enter a keyword phrase (up to 200 characters).', code: 'INVALID_KEYWORD' });
  }
  if (typeof languageName !== 'string' || !languageName.trim() || languageName.length > 80) {
    return res.status(400).json({ error: 'Enter a supported language name for DataForSEO.', code: 'INVALID_LANGUAGE' });
  }
  if (locationCode !== undefined && (!Number.isInteger(locationCode) || locationCode <= 0)) {
    return res.status(400).json({ error: 'locationCode must be a positive numeric DataForSEO location code.', code: 'INVALID_LOCATION' });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ error: 'limit must be between 1 and 100.', code: 'INVALID_LIMIT' });
  }
  if (costAcknowledged !== true) {
    return res.status(400).json({
      error: 'Confirm that DataForSEO may bill this provider request before continuing.',
      code: 'COST_ACKNOWLEDGEMENT_REQUIRED',
    });
  }
  try {
    const result = await getDataForSeoKeywordSuggestions({
      keyword: keyword.trim(),
      locationCode,
      languageName: languageName.trim(),
      limit,
    });
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      toolId: 'keyword-research',
      projectId,
      userId: res.locals.userId,
      runAt: new Date().toISOString(),
      provider: 'DataForSEO',
      result,
    });
  } catch (error) {
    return sendError(res, error, 'Keyword research request failed.');
  }
});

seoToolsRouter.post('/crawls', async (req, res) => {
  const { projectId, startUrl, maxPages = 100, maxDepth = 3 } = req.body || {};
  if (!isValidProjectId(projectId)) {
    return res.status(400).json({ error: 'A valid projectId is required.', code: 'INVALID_PROJECT' });
  }
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 250) {
    return res.status(400).json({ error: 'maxPages must be between 1 and 250.', code: 'INVALID_MAX_PAGES' });
  }
  if (!Number.isInteger(maxDepth) || maxDepth < 0 || maxDepth > 5) {
    return res.status(400).json({ error: 'maxDepth must be between 0 and 5.', code: 'INVALID_MAX_DEPTH' });
  }
  try {
    const target = validatePublicWebsiteUrl(startUrl);
    const result = await callSeoWorker('/api/crawls', res.locals.userId, {
      method: 'POST',
      body: JSON.stringify({
        user_id: res.locals.userId,
        project_id: projectId,
        start_url: target.toString(),
        max_pages: maxPages,
        max_depth: maxDepth,
      }),
    });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(202).json({ ...result, projectId, toolId: 'technical-audit' });
  } catch (error) {
    return sendError(res, error, 'Could not queue the SEO crawl.');
  }
});

seoToolsRouter.get('/crawls/:jobId', async (req, res) => {
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(req.params.jobId)) {
    return res.status(400).json({ error: 'Invalid crawl job ID.', code: 'INVALID_JOB_ID' });
  }
  const projectId = req.query.projectId;
  if (!isValidProjectId(projectId)) {
    return res.status(400).json({ error: 'A valid projectId query parameter is required.', code: 'INVALID_PROJECT' });
  }
  try {
    const query = new URLSearchParams({ user_id: res.locals.userId, project_id: projectId });
    const result = await callSeoWorker('/api/crawls/' + encodeURIComponent(req.params.jobId) + '?' + query.toString(), res.locals.userId, { method: 'GET' });
    res.setHeader('Cache-Control', 'no-store');
    return res.json(result);
  } catch (error) {
    return sendError(res, error, 'Could not retrieve the crawl status.');
  }
});

seoToolsRouter.delete('/crawls/:jobId', async (req, res) => {
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(req.params.jobId)) {
    return res.status(400).json({ error: 'Invalid crawl job ID.', code: 'INVALID_JOB_ID' });
  }
  const projectId = req.query.projectId;
  if (!isValidProjectId(projectId)) {
    return res.status(400).json({ error: 'A valid projectId query parameter is required.', code: 'INVALID_PROJECT' });
  }
  try {
    const query = new URLSearchParams({ user_id: res.locals.userId, project_id: projectId });
    const result = await callSeoWorker('/api/crawls/' + encodeURIComponent(req.params.jobId) + '?' + query.toString(), res.locals.userId, { method: 'DELETE' });
    res.setHeader('Cache-Control', 'no-store');
    return res.json(result);
  } catch (error) {
    return sendError(res, error, 'Could not cancel the crawl.');
  }
});
