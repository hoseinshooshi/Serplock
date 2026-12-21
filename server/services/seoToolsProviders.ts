import { isIP } from 'node:net';

export interface SeoProviderCapabilities {
  contentAnalyzer: true;
  pageSpeedConfigured: boolean;
  keywordSuggestionsAvailable: true;
  seoWorkerConfigured: boolean;
}

function envValue(name: string): string {
  return (process.env[name] || '').trim();
}

export function getSeoProviderCapabilities(): SeoProviderCapabilities {
  return {
    contentAnalyzer: true,
    pageSpeedConfigured: Boolean(envValue('PAGESPEED_INSIGHTS_API_KEY')),
    keywordSuggestionsAvailable: true,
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

export interface GoogleAutocompleteSuggestion {
  keyword: string;
}

const GOOGLE_LANGUAGE_ALIASES: Record<string, string> = {
  arabic: 'ar',
  chinese: 'zh-CN',
  dutch: 'nl',
  english: 'en',
  farsi: 'fa',
  french: 'fr',
  german: 'de',
  hindi: 'hi',
  italian: 'it',
  japanese: 'ja',
  persian: 'fa',
  portuguese: 'pt',
  russian: 'ru',
  spanish: 'es',
  turkish: 'tr',
};

export function normalizeGoogleLanguage(value: string): string {
  const normalized = value.trim().toLowerCase().replace(/_/g, '-');
  const language = GOOGLE_LANGUAGE_ALIASES[normalized] || normalized;
  if (!/^[a-z]{2,3}(?:-[a-z]{2})?$/.test(language)) {
    const error = new Error('Enter a language name such as Persian or a language code such as fa.');
    (error as Error & { code?: string; status?: number }).code = 'INVALID_LANGUAGE';
    (error as Error & { status?: number }).status = 400;
    throw error;
  }
  return language;
}

export function normalizeGoogleCountry(value?: string): string | undefined {
  if (!value?.trim()) return undefined;
  const country = value.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) {
    const error = new Error('Country must be a two-letter ISO country code, such as IR or DE.');
    (error as Error & { code?: string; status?: number }).code = 'INVALID_COUNTRY';
    (error as Error & { status?: number }).status = 400;
    throw error;
  }
  return country;
}

export function parseGoogleAutocompletePayload(
  payload: unknown,
  seedKeyword: string,
  limit: number,
): GoogleAutocompleteSuggestion[] {
  if (!Array.isArray(payload) || !Array.isArray(payload[1])) {
    throw new Error('Google Autocomplete returned an unexpected response.');
  }

  const seed = seedKeyword.trim().toLocaleLowerCase();
  const seen = new Set<string>();
  const suggestions: GoogleAutocompleteSuggestion[] = [];

  for (const value of payload[1]) {
    if (typeof value !== 'string') continue;
    const keyword = value.trim();
    const key = keyword.toLocaleLowerCase();
    if (!keyword || key === seed || seen.has(key)) continue;
    seen.add(key);
    suggestions.push({ keyword });
    if (suggestions.length >= limit) break;
  }

  return suggestions;
}

/**
 * Uses Google's public Search autocomplete suggestion endpoint.
 * It provides query ideas only: it does not return search volume, CPC,
 * competition or keyword difficulty. This endpoint is undocumented and
 * may be rate-limited or changed by Google.
 */
export async function getGoogleAutocompleteSuggestions(input: {
  keyword: string;
  languageName: string;
  countryCode?: string;
  limit: number;
}): Promise<{
  provider: 'Google Autocomplete';
  items: GoogleAutocompleteSuggestion[];
  seedKeyword: string;
  language: string;
  countryCode: string | null;
  metricsAvailable: false;
  fetchedAt: string;
  sourceNote: string;
}> {
  const keyword = input.keyword.trim();
  if (!keyword || keyword.length > 200) {
    const error = new Error('Enter a keyword phrase (up to 200 characters).');
    (error as Error & { code?: string; status?: number }).code = 'INVALID_KEYWORD';
    (error as Error & { status?: number }).status = 400;
    throw error;
  }

  const language = normalizeGoogleLanguage(input.languageName);
  const countryCode = normalizeGoogleCountry(input.countryCode);
  const limit = Math.min(10, Math.max(1, Math.trunc(input.limit)));

  const endpoint = new URL('https://suggestqueries.google.com/complete/search');
  endpoint.searchParams.set('client', 'firefox');
  endpoint.searchParams.set('q', keyword);
  endpoint.searchParams.set('hl', language);
  if (countryCode) endpoint.searchParams.set('gl', countryCode);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; Serplock/1.0; keyword-suggestions)',
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    const error = new Error('Google Autocomplete could not be reached. Please retry later.');
    (error as Error & { code?: string; status?: number }).code = 'GOOGLE_AUTOCOMPLETE_UNAVAILABLE';
    (error as Error & { status?: number }).status = 502;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(response.status === 429
      ? 'Google Autocomplete is temporarily rate-limiting requests. Please retry later.'
      : 'Google Autocomplete request failed (' + response.status + ').');
    (error as Error & { code?: string; status?: number }).code = response.status === 429
      ? 'GOOGLE_AUTOCOMPLETE_RATE_LIMITED'
      : 'GOOGLE_AUTOCOMPLETE_REQUEST_FAILED';
    (error as Error & { status?: number }).status = response.status === 429 ? 429 : 502;
    throw error;
  }

  const payload = await response.json().catch(() => null);
  let items: GoogleAutocompleteSuggestion[];
  try {
    items = parseGoogleAutocompletePayload(payload, keyword, limit);
  } catch {
    const error = new Error('Google Autocomplete returned an unreadable response. Please retry later.');
    (error as Error & { code?: string; status?: number }).code = 'GOOGLE_AUTOCOMPLETE_BAD_RESPONSE';
    (error as Error & { status?: number }).status = 502;
    throw error;
  }

  return {
    provider: 'Google Autocomplete',
    items,
    seedKeyword: keyword,
    language,
    countryCode: countryCode || null,
    metricsAvailable: false,
    fetchedAt: new Date().toISOString(),
    sourceNote: 'Google Autocomplete query suggestions only. Search volume, CPC, competition and keyword difficulty are not provided by this source.',
  };
}
