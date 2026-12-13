import { isIP } from 'node:net';

export interface SeoProviderCapabilities {
  contentAnalyzer: true;
  pageSpeedConfigured: boolean;
  dataForSeoConfigured: boolean;
  seoWorkerConfigured: boolean;
}

function envValue(name: string): string {
  return (process.env[name] || '').trim();
}

export function getSeoProviderCapabilities(): SeoProviderCapabilities {
  return {
    contentAnalyzer: true,
    pageSpeedConfigured: Boolean(envValue('PAGESPEED_INSIGHTS_API_KEY')),
    dataForSeoConfigured: Boolean(envValue('DATAFORSEO_API_KEY')),
    seoWorkerConfigured: Boolean(envValue('SEO_WORKER_URL') && envValue('SEO_WORKER_SECRET')),
  };
}

/**
 * Validates a public website URL before it is sent to an external provider.
 * Direct IP targets, local hostnames and non-standard ports are intentionally
 * rejected. The SEO worker applies its own DNS/IP checks before connecting.
 */
export function validatePublicWebsiteUrl(value: unknown): URL {
  if (typeof value !== 'string' || value.length > 2048) {
    throw new Error('Enter a valid website URL (maximum 2,048 characters).');
  }
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('Enter a complete website URL, including https://.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS website URLs are supported.');
  }
  if (url.username || url.password) {
    throw new Error('Website URLs must not contain login credentials.');
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') ||
      host.endsWith('.internal') || host.endsWith('.test') || host.endsWith('.invalid')) {
    throw new Error('Local or internal network addresses cannot be analyzed.');
  }
  if (isIP(host)) {
    throw new Error('Enter the website domain instead of a direct IP address.');
  }
  if (!host.includes('.') || host === 'metadata.google.internal') {
    throw new Error('Enter a public website domain.');
  }
  if (url.port && url.port !== '80' && url.port !== '443') {
    throw new Error('Only standard HTTP/HTTPS ports are supported.');
  }
  url.hash = '';
  return url;
}

export interface PageSpeedMetric {
  id: string;
  label: string;
  value: number | null;
  displayValue: string | null;
  unit: 'ms' | 'score' | 'unitless' | 'unknown';
  source: 'Lighthouse lab' | 'CrUX field' | 'not available';
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function auditMetric(audits: Record<string, any>, key: string, label: string, unit: PageSpeedMetric['unit']): PageSpeedMetric {
  const item = audits[key] || {};
  const numeric = numberValue(item.numericValue);
  return {
    id: key,
    label,
    value: numeric,
    displayValue: typeof item.displayValue === 'string' ? item.displayValue : null,
    unit,
    source: numeric === null ? 'not available' : 'Lighthouse lab',
  };
}

function cruxMetric(metrics: Record<string, any>, keys: string[], label: string, unit: PageSpeedMetric['unit']): PageSpeedMetric {
  const key = keys.find(candidate => metrics[candidate] && numberValue(metrics[candidate].percentile) !== null);
  if (!key) return { id: keys[0], label, value: null, displayValue: null, unit, source: 'not available' };
  const entry = metrics[key];
  const value = numberValue(entry.percentile);
  return {
    id: key,
    label,
    value,
    displayValue: typeof entry.distribution?.[0]?.proportion === 'number'
      ? String(Math.round(entry.distribution[0].proportion * 100)) + '% in first distribution bucket'
      : null,
    unit,
    source: 'CrUX field',
  };
}

export async function runPageSpeedAnalysis(input: {
  url: string;
  strategy: 'mobile' | 'desktop';
  locale?: string;
}): Promise<Record<string, unknown>> {
  const key = envValue('PAGESPEED_INSIGHTS_API_KEY');
  if (!key) {
    const error = new Error('PageSpeed Insights is not configured. Add PAGESPEED_INSIGHTS_API_KEY to the server environment.');
    (error as Error & { code?: string; status?: number }).code = 'PAGESPEED_NOT_CONFIGURED';
    (error as Error & { status?: number }).status = 503;
    throw error;
  }

  const target = validatePublicWebsiteUrl(input.url);
  const apiUrl = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  apiUrl.searchParams.set('url', target.toString());
  apiUrl.searchParams.set('key', key);
  apiUrl.searchParams.set('strategy', input.strategy);
  apiUrl.searchParams.set('locale', input.locale || 'en');
  for (const category of ['performance', 'accessibility', 'best-practices', 'seo']) {
    apiUrl.searchParams.append('category', category);
  }

  const response = await fetch(apiUrl, { signal: AbortSignal.timeout(25_000) });
  const payload = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) {
    const message = payload.error?.message || 'Google PageSpeed Insights request failed (' + response.status + ').';
    const error = new Error(String(message).slice(0, 1000));
    (error as Error & { code?: string; status?: number }).code = response.status === 429 ? 'PAGESPEED_RATE_LIMITED' : 'PAGESPEED_REQUEST_FAILED';
    (error as Error & { status?: number }).status = response.status === 429 ? 429 : 502;
    throw error;
  }

  const lighthouse = payload.lighthouseResult || {};
  const audits = (lighthouse.audits || {}) as Record<string, any>;
  const categories = (lighthouse.categories || {}) as Record<string, any>;
  const fieldMetrics = (payload.loadingExperience?.metrics || payload.originLoadingExperience?.metrics || {}) as Record<string, any>;
  const score = (name: string) => {
    const raw = numberValue(categories[name]?.score);
    return raw === null ? null : Math.round(raw * 100);
  };

  const metrics: PageSpeedMetric[] = [
    auditMetric(audits, 'largest-contentful-paint', 'LCP', 'ms'),
    cruxMetric(fieldMetrics, ['INTERACTION_TO_NEXT_PAINT', 'INTERACTION_TO_NEXT_PAINT_MS'], 'INP', 'ms'),
    auditMetric(audits, 'cumulative-layout-shift', 'CLS', 'unitless'),
    auditMetric(audits, 'first-contentful-paint', 'FCP', 'ms'),
    auditMetric(audits, 'server-response-time', 'Server response time (TTFB proxy)', 'ms'),
    auditMetric(audits, 'total-blocking-time', 'Total Blocking Time', 'ms'),
  ];

  const opportunities = Object.entries(audits)
    .filter(([, item]) => item && item.details?.type === 'opportunity' && item.score !== null && item.score !== undefined)
    .map(([id, item]) => ({
      id,
      title: String(item.title || id),
      description: String(item.description || ''),
      displayValue: typeof item.displayValue === 'string' ? item.displayValue : null,
      score: numberValue(item.score) === null ? null : Math.round(Number(item.score) * 100),
      savingsMs: numberValue(item.details?.overallSavingsMs),
    }))
    .sort((a, b) => (b.savingsMs || 0) - (a.savingsMs || 0))
    .slice(0, 20);

  return {
    url: target.toString(),
    strategy: input.strategy,
    fetchedAt: new Date().toISOString(),
    lighthouseVersion: lighthouse.lighthouseVersion || null,
    scores: {
      performance: score('performance'),
      accessibility: score('accessibility'),
      bestPractices: score('best-practices'),
      seo: score('seo'),
    },
    metrics,
    opportunities,
    fieldData: payload.loadingExperience ? {
      id: payload.loadingExperience.id || target.origin,
      overallCategory: payload.loadingExperience.overall_category || null,
      available: true,
    } : { available: false, note: 'No URL-level CrUX field data was returned for this request.' },
    provenance: {
      scores: 'Lighthouse lab data returned by Google PageSpeed Insights API.',
      fieldMetrics: 'CrUX field data when returned by the API; missing field metrics are not inferred.',
      googleRankingScore: false,
    },
  };
}

export interface DataForSeoKeywordSuggestion {
  keyword: string;
  searchVolume: number | null;
  cpc: number | null;
  competition: number | string | null;
  keywordDifficulty: number | null;
  monthlySearches: Array<{ year: number; month: number; searchVolume: number | null }>;
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

export async function getDataForSeoKeywordSuggestions(input: {
  keyword: string;
  locationCode?: number;
  languageName: string;
  limit: number;
}): Promise<{ items: DataForSeoKeywordSuggestion[]; providerCostUsd: number | null; providerTaskId: string | null }> {
  const credential = envValue('DATAFORSEO_API_KEY').replace(/^Basic\s+/i, '');
  if (!credential) {
    const error = new Error('DataForSEO is not configured. Add DATAFORSEO_API_KEY to the server environment.');
    (error as Error & { code?: string; status?: number }).code = 'DATAFORSEO_NOT_CONFIGURED';
    (error as Error & { status?: number }).status = 503;
    throw error;
  }

  const body: Record<string, unknown> = {
    keyword: input.keyword,
    language_name: input.languageName,
    include_serp_info: false,
    include_seed_keyword: true,
    limit: input.limit,
  };
  if (input.locationCode) body.location_code = input.locationCode;

  const response = await fetch('https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_suggestions/live', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + credential,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([body]),
    signal: AbortSignal.timeout(20_000),
  });
  const payload = await response.json().catch(() => ({})) as Record<string, any>;
  if (!response.ok) {
    const error = new Error('DataForSEO request failed (' + response.status + '). Check provider credentials and account balance.');
    (error as Error & { code?: string; status?: number }).code = response.status === 429 ? 'DATAFORSEO_RATE_LIMITED' : 'DATAFORSEO_REQUEST_FAILED';
    (error as Error & { status?: number }).status = response.status === 429 ? 429 : 502;
    throw error;
  }

  const task = payload.tasks?.[0] || {};
  if (Number(task.status_code || 0) >= 40000 || Number(payload.status_code || 0) >= 40000) {
    const error = new Error(String(task.status_message || payload.status_message || 'DataForSEO rejected this keyword request.').slice(0, 1000));
    (error as Error & { code?: string; status?: number }).code = 'DATAFORSEO_TASK_FAILED';
    (error as Error & { status?: number }).status = 502;
    throw error;
  }

  const resultRows = Array.isArray(task.result) ? task.result : [];
  const rawItems = resultRows.flatMap((row: any) => Array.isArray(row?.items) ? row.items : []);
  const items = rawItems.map((raw: any): DataForSeoKeywordSuggestion => {
    const data = raw.keyword_data || raw;
    const info = data.keyword_info || raw.keyword_info || {};
    const properties = data.keyword_properties || raw.keyword_properties || {};
    const searches = Array.isArray(info.monthly_searches) ? info.monthly_searches : [];
    return {
      keyword: String(data.keyword || raw.keyword || ''),
      searchVolume: readNumber(info.search_volume ?? raw.search_volume),
      cpc: readNumber(info.cpc ?? raw.cpc),
      competition: typeof info.competition === 'number' || typeof info.competition === 'string' ? info.competition : null,
      keywordDifficulty: readNumber(properties.keyword_difficulty ?? raw.keyword_difficulty),
      monthlySearches: searches.map((m: any) => ({
        year: Number(m.year) || 0,
        month: Number(m.month) || 0,
        searchVolume: readNumber(m.search_volume),
      })),
    };
  }).filter((item: DataForSeoKeywordSuggestion) => item.keyword.length > 0);

  const taskCost = readNumber(task.cost);
  const totalCost = readNumber(payload.cost);
  return {
    items,
    providerCostUsd: taskCost ?? totalCost,
    providerTaskId: typeof task.id === 'string' ? task.id : null,
  };
}
