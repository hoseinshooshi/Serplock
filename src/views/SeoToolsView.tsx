import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Clock3,
  Database, Download, ExternalLink, FileText, Gauge, Globe2, KeyRound,
  Link2, Loader2, RefreshCw, Search, ShieldAlert, Sparkles, Users, Wrench,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { persistEntityToFirestore } from '../services/storage.ts';
import { auth, db } from '../services/firebase.ts';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { fetchGscAnalytics, fetchGscStatus, GscAnalyticsResponse, GscStatusResponse } from '../services/gscClient.ts';
import { computeGscDateRange } from '../utils/gscHelpers.ts';
import { SEO_TOOL_REGISTRY, SeoToolDefinition, SeoToolId, SEO_TOOL_BY_ROUTE } from '../modules/seo-tools/registry.ts';

type ApiResult = Record<string, any>;
type SeoCapabilities = {
  contentAnalyzer: boolean;
  pageSpeedConfigured: boolean;
  keywordSuggestionsAvailable: boolean;
  seoWorkerConfigured: boolean;
};

const icons: Record<SeoToolId, React.ElementType> = {
  'technical-audit': Wrench,
  performance: Gauge,
  'keyword-research': KeyRound,
  'content-analyzer': FileText,
  'search-visibility': Activity,
  'internal-linking': Link2,
  'competitor-research': Users,
};

const routeToToolId: Record<string, SeoToolId> = Object.fromEntries(
  SEO_TOOL_REGISTRY.map(tool => [tool.route, tool.id]),
) as Record<string, SeoToolId>;

function asErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The request could not be completed.';
}
function formatNumber(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat().format(value);
}
function formatCost(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Not reported';
  return '$' + value.toFixed(5);
}
function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows.length) return;
  const keys = [...new Set(rows.flatMap(row => Object.keys(row)))];
  const escape = (value: unknown) => '"' + String(value ?? '').replace(/"/g, '""') + '"';
  const csv = [keys.map(escape).join(','), ...rows.map(row => keys.map(key => escape(row[key])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
function compactResult(value: any): Record<string, unknown> {
  const result = value?.result || value || {};
  const compact: Record<string, unknown> = {};
  if (result.summary && typeof result.summary === 'object') compact.summary = result.summary;
  if (result.ruleCoverage) compact.ruleCoverage = result.ruleCoverage;
  if (result.metadata) compact.metadata = result.metadata;
  if (result.headings) compact.headings = result.headings;
  if (result.content) compact.content = result.content;
  if (result.scores) compact.scores = result.scores;
  if (result.metrics) compact.metrics = result.metrics;
  if (result.fieldData) compact.fieldData = result.fieldData;
  if (result.provenance) compact.provenance = result.provenance;
  if (result.provider) compact.provider = result.provider;
  if (result.metricsAvailable !== undefined) compact.metricsAvailable = result.metricsAvailable;
  if (result.seedKeyword) compact.seedKeyword = result.seedKeyword;
  if (result.language) compact.language = result.language;
  if (result.countryCode !== undefined) compact.countryCode = result.countryCode;
  if (result.providerCostUsd !== undefined) compact.providerCostUsd = result.providerCostUsd;
  if (result.providerTaskId) compact.providerTaskId = result.providerTaskId;
  if (result.formula) compact.formula = result.formula;
  if (result.visibilityPercent !== undefined) {
    compact.visibilityPercent = result.visibilityPercent;
    compact.volumeCoveragePercent = result.volumeCoveragePercent;
    compact.totalSuppliedSearchVolume = result.totalSuppliedSearchVolume;
    compact.matchedSearchVolume = result.matchedSearchVolume;
  }
  if (Array.isArray(result.findings)) compact.findings = result.findings.slice(0, 200);
  if (Array.isArray(result.issues)) compact.issues = result.issues.slice(0, 200);
  if (Array.isArray(result.items)) compact.items = result.items.slice(0, 100);
  if (Array.isArray(result.urls)) {
    compact.locCount = result.locCount;
    compact.validCount = result.validCount;
    compact.invalidCount = result.invalidCount;
    compact.duplicateCount = result.duplicateCount;
    compact.missingLastmodCount = result.missingLastmodCount;
    compact.urls = result.urls.slice(0, 100);
  }
  if (Array.isArray(result.links)) compact.links = result.links.slice(0, 100);
  if (Array.isArray(result.rows)) compact.rows = result.rows.slice(0, 200);
  if (Array.isArray(result.opportunities)) compact.opportunities = result.opportunities.slice(0, 20);
  if (Array.isArray(result.pages)) {
    compact.pages = result.pages.slice(0, 150).map((page: any) => ({
      url: page.url,
      finalUrl: page.finalUrl,
      status: page.status,
      depth: page.depth,
      title: page.title,
      metaDescription: page.metaDescription,
      h1: page.h1,
      h2: page.h2,
      canonical: page.canonical,
      robots: page.robots,
      imagesMissingAlt: page.imagesMissingAlt,
      issues: Array.isArray(page.issues) ? page.issues.slice(0, 10) : [],
    }));
  }
  if (result.sitemap && typeof result.sitemap === 'object') {
    compact.sitemap = {
      notCrawledCandidates: (result.sitemap.notCrawledCandidates || []).slice(0, 100),
      crawledNotInSitemapCandidates: (result.sitemap.crawledNotInSitemapCandidates || []).slice(0, 100),
    };
  }
  if (Array.isArray(result.notEvaluated)) compact.notEvaluated = result.notEvaluated;
  if (result.sourceNote) compact.sourceNote = result.sourceNote;
  if (result.property) compact.property = result.property;
  if (result.period) compact.period = result.period;
  if (result.startDate) compact.startDate = result.startDate;
  if (result.endDate) compact.endDate = result.endDate;
  if (result.url) compact.url = result.url;
  if (result.strategy) compact.strategy = result.strategy;
  return compact;
}

function statusLabel(status: string, fa: boolean): string {
  const values: Record<string, string> = {
    ready: fa ? 'قابل استفاده' : 'Ready',
    'worker-required': fa ? 'نیازمند Worker' : 'Worker required',
    'provider-required': fa ? 'نیازمند اتصال سرویس' : 'Provider required',
    'existing-integration': fa ? 'اتصال موجود' : 'Existing integration',
    'not-configured': fa ? 'تنظیم نشده' : 'Not configured',
    'configured': fa ? 'فعال' : 'Configured',
    Queued: fa ? 'در صف' : 'Queued',
    Processing: fa ? 'در حال پردازش' : 'Processing',
    Completed: fa ? 'تکمیل شد' : 'Completed',
    Failed: fa ? 'ناموفق' : 'Failed',
    Cancelled: fa ? 'لغو شد' : 'Cancelled',
  };
  return values[status] || status;
}

export const SeoToolsView: React.FC = () => {
  const { activeRoute, setActiveRoute, activeProject, language, user } = useWorkspace();
  const isFa = language === 'fa';
  const [capabilities, setCapabilities] = useState<SeoCapabilities | null>(null);
  const [capabilityError, setCapabilityError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ApiResult | null>(null);
  const [notice, setNotice] = useState('');
  const [htmlOrText, setHtmlOrText] = useState('');
  const [contentType, setContentType] = useState<'html' | 'text'>('html');
  const [contentUrl, setContentUrl] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [sitemapXml, setSitemapXml] = useState('');
  const [sitemapHost, setSitemapHost] = useState(activeProject?.domain || '');
  const [pageSpeedUrl, setPageSpeedUrl] = useState(activeProject?.domain ? 'https://' + activeProject.domain : '');
  const [strategy, setStrategy] = useState<'mobile' | 'desktop'>('mobile');
  const [keywordSeed, setKeywordSeed] = useState('');
  const [keywordLanguage, setKeywordLanguage] = useState('Persian');
  const [keywordCountryCode, setKeywordCountryCode] = useState('');
  const [visibilityRows, setVisibilityRows] = useState('');
  const [gscStatus, setGscStatus] = useState<GscStatusResponse | null>(null);
  const [gscAnalytics, setGscAnalytics] = useState<GscAnalyticsResponse | null>(null);
  const [crawlJob, setCrawlJob] = useState<ApiResult | null>(null);
  const [recentRuns, setRecentRuns] = useState<ApiResult[]>([]);
  const savedJobRef = useRef<string | null>(null);

  const activeTool = SEO_TOOL_BY_ROUTE[activeRoute] || null;
  const t = useMemo(() => ({
    title: isFa ? 'ابزارهای سئو' : 'SEO Tools',
    subtitle: isFa ? 'ابزارهای فنی، محتوایی و تحلیل جست‌وجو در یک فضای کاری' : 'Technical, content and search intelligence in one workspace.',
    project: isFa ? 'پروژه فعال' : 'Active project',
    overview: isFa ? 'نمای کلی ابزارها' : 'Tools overview',
    recent: isFa ? 'آخرین اجراها' : 'Recent runs',
    run: isFa ? 'اجرای تحلیل' : 'Run analysis',
    running: isFa ? 'در حال اجرا...' : 'Running...',
    source: isFa ? 'منبع و مجوز' : 'Source & License',
    ready: isFa ? 'آماده' : 'Ready',
    setup: isFa ? 'نیازمند تنظیم' : 'Needs setup',
    unavailable: isFa ? 'در این نسخه فعال نیست' : 'Unavailable in this release',
    enterContent: isFa ? 'متن یا HTML را وارد کنید' : 'Paste text or HTML',
    targetKeyword: isFa ? 'کلمه کلیدی هدف (اختیاری)' : 'Target keyword (optional)',
    pageUrl: isFa ? 'آدرس صفحه' : 'Page URL',
    sitemap: isFa ? 'محتوای XML سایت‌مپ' : 'XML sitemap content',
    domain: isFa ? 'دامنه پروژه' : 'Project domain',
    export: isFa ? 'خروجی CSV' : 'Export CSV',
    noProject: isFa ? 'ابتدا یک پروژه انتخاب کنید.' : 'Select a project first.',
  }), [isFa]);

  const api = useCallback(async (path: string, body?: Record<string, unknown>, method = 'POST') => {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.isAnonymous) {
      throw new Error(isFa ? 'برای استفاده از ابزارهای سئو ابتدا وارد حساب کاربری شوید.' : 'Sign in with a registered account to use SEO Tools.');
    }
    const token = await currentUser.getIdToken(true);
    const response = await fetch('/api/seo-tools' + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      credentials: 'include',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.detail || 'SEO Tool request failed (' + response.status + ').');
    return data as ApiResult;
  }, [isFa]);

  const loadCapabilities = useCallback(async () => {
    setCapabilityError('');
    try {
      const data = await api('/capabilities', undefined, 'GET');
      setCapabilities(data as SeoCapabilities);
    } catch (e) {
      setCapabilityError(asErrorMessage(e));
    }
  }, [api]);

  useEffect(() => { void loadCapabilities(); }, [loadCapabilities]);

  useEffect(() => {
    if (!activeProject?.domain) return;
    setSitemapHost(activeProject.domain);
    setPageSpeedUrl(activeProject.domain.startsWith('http') ? activeProject.domain : 'https://' + activeProject.domain);
  }, [activeProject?.domain]);

  const loadRecentRuns = useCallback(async () => {
    if (!user || user.isAnonymous || !activeProject?.id) {
      setRecentRuns([]);
      return;
    }
    try {
      const runsQuery = query(
        collection(db, 'users', user.uid, 'projects', activeProject.id, 'seoToolRuns'),
        orderBy('runAt', 'desc'),
        limit(8),
      );
      const snapshot = await getDocs(runsQuery);
      setRecentRuns(snapshot.docs.map(item => item.data() as ApiResult));
    } catch (e) {
      console.warn('[SEO Tools] Could not load project run history:', e);
      setRecentRuns([]);
    }
  }, [activeProject?.id, user?.isAnonymous, user?.uid]);

  useEffect(() => { void loadRecentRuns(); }, [loadRecentRuns]);

  const saveRun = useCallback(async (toolId: SeoToolId, inputSummary: string, data: ApiResult) => {
    if (!user || user.isAnonymous || !activeProject?.id) return;
    const tool = SEO_TOOL_REGISTRY.find(item => item.id === toolId);
    const record = {
      id: 'seo-run-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
      userId: user.uid,
      projectId: activeProject.id,
      toolId,
      runAt: new Date().toISOString(),
      status: 'Completed',
      inputSummary: inputSummary.slice(0, 500),
      resultSummary: compactResult(data.result || data),
      sourceMetadata: (tool?.sources || []).map(source => ({
        name: source.name,
        url: source.url,
        license: source.license,
        integrationType: source.integrationType,
      })),
    };
    try {
      await persistEntityToFirestore(user.uid, activeProject.id, 'seoToolRuns', record.id, record);
      setRecentRuns(previous => [record as ApiResult, ...previous.filter(item => item.id !== record.id)].slice(0, 8));
    } catch (e) {
      console.warn('[SEO Tools] Report persistence failed:', e);
      setNotice(isFa ? 'گزارش اجرا شد، اما ذخیره تاریخچه انجام نشد.' : 'The analysis completed, but its history could not be saved.');
    }
  }, [activeProject?.id, isFa, user]);

  const run = async (handler: () => Promise<ApiResult>) => {
    setLoading(true);
    setError('');
    setNotice('');
    setResult(null);
    try {
      const response = await handler();
      setResult(response.result || response);
      return response;
    } catch (e) {
      setError(asErrorMessage(e));
      return null;
    } finally {
      setLoading(false);
    }
  };

  const runContentAudit = async () => {
    if (!activeProject?.id) { setError(t.noProject); return; }
    const response = await run(() => api('/content-audit', {
      projectId: activeProject.id,
      inputType: contentType,
      content: htmlOrText,
      sourceUrl: contentUrl || undefined,
      targetKeyword: targetKeyword || undefined,
    }));
    if (response) await saveRun('content-analyzer', contentType + ' · ' + (contentUrl || activeProject.domain), response);
  };

  const validateSitemap = async () => {
    if (!activeProject?.id) { setError(t.noProject); return; }
    const response = await run(() => api('/sitemap/validate', {
      projectId: activeProject.id,
      xml: sitemapXml,
      siteHost: sitemapHost || activeProject.domain,
    }));
    if (response) await saveRun('internal-linking', 'XML sitemap · ' + (sitemapHost || activeProject.domain), response);
  };

  const runPageSpeed = async () => {
    if (!activeProject?.id) { setError(t.noProject); return; }
    const response = await run(() => api('/pagespeed', {
      projectId: activeProject.id,
      url: pageSpeedUrl,
      strategy,
    }));
    if (response) await saveRun('performance', strategy + ' · ' + pageSpeedUrl, response);
  };

  const runKeywordResearch = async () => {
    if (!activeProject?.id) { setError(t.noProject); return; }
    const response = await run(() => api('/keywords/suggestions', {
      projectId: activeProject.id,
      keyword: keywordSeed,
      languageName: keywordLanguage,
      ...(keywordCountryCode.trim() ? { countryCode: keywordCountryCode.trim().toUpperCase() } : {}),
      limit: 10,
    }));
    if (response) await saveRun('keyword-research', 'Google Autocomplete suggestions · ' + keywordSeed, response);
  };

  const loadGscData = async () => {
    setLoading(true);
    setError('');
    try {
      const status = await fetchGscStatus();
      setGscStatus(status);
      if (!status.properties.length) throw new Error(isFa ? 'برای این حساب هیچ Property قابل دسترسی در سرچ کنسول پیدا نشد.' : 'No accessible Search Console properties were returned for this account.');
      const siteUrl = status.defaultSiteUrl || status.properties[0].siteUrl;
      const range = computeGscDateRange('28d');
      const analytics = await fetchGscAnalytics({
        siteUrl,
        startDate: range.startDate,
        endDate: range.endDate,
        rowLimit: 1000,
      });
      setGscAnalytics(analytics);
      setNotice((isFa ? 'داده‌های واقعی GSC دریافت شد: ' : 'Loaded GSC data for ') + siteUrl);
    } catch (e) {
      setError(asErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const calculateVisibility = async () => {
    if (!gscAnalytics) { setError(isFa ? 'ابتدا داده‌های سرچ کنسول را دریافت کنید.' : 'Load Search Console data first.'); return; }
    if (!activeProject?.id) { setError(t.noProject); return; }
    const entries = visibilityRows.split(/\r?\n/).map(line => {
      const parts = line.split(/[,\t;]/);
      const keyword = (parts[0] || '').trim();
      const volume = Number((parts[1] || '').replace(/[,\s]/g, ''));
      return { keyword, volume };
    }).filter(row => row.keyword && Number.isFinite(row.volume) && row.volume > 0);
    if (!entries.length) { setError(isFa ? 'حداقل یک کلمه کلیدی همراه با حجم جست‌وجوی ماهانه وارد کنید.' : 'Enter at least one keyword with a monthly search volume.'); return; }

    const metrics = new Map(gscAnalytics.queries.map(row => [row.query.trim().toLocaleLowerCase(), row]));
    const matched = entries.map(entry => {
      const row = metrics.get(entry.keyword.toLocaleLowerCase());
      return {
        keyword: entry.keyword,
        suppliedMonthlySearchVolume: entry.volume,
        gscClicks: row?.clicks ?? null,
        gscImpressions: row?.impressions ?? null,
        gscCtr: row?.ctr ?? null,
        gscAveragePosition: row?.position ?? null,
        capturedSearchesEstimate: row ? entry.volume * row.ctr : null,
        source: row ? 'User volume + observed GSC CTR' : 'No exact GSC query match',
      };
    });
    const totalVolume = entries.reduce((sum, item) => sum + item.volume, 0);
    const matchedVolume = matched.filter(row => row.gscCtr !== null).reduce((sum, row) => sum + row.suppliedMonthlySearchVolume, 0);
    const captured = matched.reduce((sum, row) => sum + (row.capturedSearchesEstimate || 0), 0);
    const result = {
      formula: '100 × Σ(user-supplied monthly search volume × observed GSC CTR for exact-matched query) ÷ Σ(user-supplied monthly search volume).',
      visibilityPercent: matchedVolume ? Math.round((captured / totalVolume) * 10000) / 100 : null,
      totalSuppliedSearchVolume: totalVolume,
      matchedSearchVolume: matchedVolume,
      volumeCoveragePercent: Math.round((matchedVolume / totalVolume) * 10000) / 100,
      rows: matched,
      sourceNote: 'This is a custom directional metric, not a Google metric. Search volume is manually supplied; CTR, clicks, impressions and average position are from the selected GSC property and its 28-day query report. Exact query matching only. Unmatched volume contributes no estimated clicks.',
      property: gscAnalytics.siteUrl,
      period: { startDate: gscAnalytics.startDate, endDate: gscAnalytics.endDate },
    };
    setResult(result);
    setError('');
    setNotice('');
    await saveRun('search-visibility', entries.length + ' supplied keywords · ' + gscAnalytics.siteUrl, { result });
  };

  const startCrawl = async () => {
    if (!activeProject?.id) { setError(t.noProject); return; }
    const response = await run(() => api('/crawls', {
      projectId: activeProject.id,
      startUrl: pageSpeedUrl || (activeProject.domain.startsWith('http') ? activeProject.domain : 'https://' + activeProject.domain),
      maxPages: 100,
      maxDepth: 3,
    }));
    if (response) {
      setCrawlJob(response);
      savedJobRef.current = null;
    }
  };

  const refreshCrawl = useCallback(async () => {
    if (!crawlJob?.id || !activeProject?.id) return;
    try {
      const response = await api('/crawls/' + encodeURIComponent(crawlJob.id) + '?projectId=' + encodeURIComponent(activeProject.id), undefined, 'GET');
      setCrawlJob(response);
      if (response.status === 'Completed' && savedJobRef.current !== response.id) {
        savedJobRef.current = response.id;
        setResult(response.result || null);
        await saveRun('technical-audit', 'Website crawl · ' + (response.startUrl || activeProject.domain), { result: response.result });
      } else if (response.status === 'Failed') {
        setError(response.error || 'The crawl job failed.');
      }
    } catch (e) {
      setError(asErrorMessage(e));
    }
  }, [activeProject?.domain, activeProject?.id, api, crawlJob?.id, saveRun]);

  useEffect(() => {
    if (!crawlJob?.id || !['Queued', 'Processing'].includes(crawlJob.status)) return;
    const timer = window.setInterval(() => { void refreshCrawl(); }, 3000);
    return () => window.clearInterval(timer);
  }, [crawlJob?.id, crawlJob?.status, refreshCrawl]);

  const cancelCrawl = async () => {
    if (!crawlJob?.id || !activeProject?.id) return;
    try {
      const response = await api('/crawls/' + encodeURIComponent(crawlJob.id) + '?projectId=' + encodeURIComponent(activeProject.id), undefined, 'DELETE');
      setCrawlJob(prev => ({ ...prev, ...response }));
    } catch (e) {
      setError(asErrorMessage(e));
    }
  };

  const showTool = async (route: string) => {
    setError('');
    setNotice('');
    setResult(null);
    setActiveRoute(route as any);
    if (route === 'seo-tool-visibility') {
      setGscAnalytics(null);
      setGscStatus(null);
    }
  };

  const currentToolId = routeToToolId[activeRoute];
  const currentTool = currentToolId ? SEO_TOOL_REGISTRY.find(tool => tool.id === currentToolId) || null : null;
  const resultObject = result?.result || result;
  const resultFindings = Array.isArray(resultObject?.findings) ? resultObject.findings : (Array.isArray(resultObject?.issues) ? resultObject.issues : []);
  const resultRows = Array.isArray(resultObject?.items) ? resultObject.items : [];
  const isLoggedIn = Boolean(user && !user.isAnonymous);
  const toolStatus = (tool: SeoToolDefinition) => {
    if (tool.id === 'technical-audit') return capabilities?.seoWorkerConfigured ? 'configured' : 'worker-required';
    if (tool.id === 'performance') return capabilities?.pageSpeedConfigured ? 'configured' : 'not-configured';
    if (tool.id === 'keyword-research') return capabilities?.keywordSuggestionsAvailable ? 'ready' : 'not-configured';
    return tool.baseStatus;
  };

  const renderSources = (tool: SeoToolDefinition) => (
    <section className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold"><Database className="w-4 h-4 text-primary" />{t.source}</div>
      <div className="grid gap-3 md:grid-cols-2">
        {tool.sources.map(source => (
          <div key={source.repository + source.name} className="rounded-md border border-border/80 p-3 space-y-1.5">
            <div className="text-xs font-semibold">{source.name}</div>
            <div className="text-[11px] text-muted-foreground">License: {source.license} · {source.integrationType}</div>
            <p className="text-xs text-muted-foreground leading-relaxed">{source.note}</p>
            <a className="inline-flex items-center gap-1 text-xs text-primary hover:underline" href={source.url} target="_blank" rel="noreferrer">
              {isFa ? 'مشاهده منبع' : 'View source'} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ))}
      </div>
    </section>
  );

  const renderFindings = () => (
    <div className="space-y-2">
      {resultFindings.length ? resultFindings.map((item: any, i: number) => (
        <div key={item.id || item.issue + i} className="rounded-md border border-border bg-card p-3 grid gap-2 md:grid-cols-[100px_1fr]">
          <div className="text-xs font-semibold text-primary">{item.severity || 'Info'}</div>
          <div className="space-y-1">
            <div className="text-sm font-semibold">{item.issue || item.title}</div>
            <p className="text-xs text-muted-foreground">{item.description || item.evidence}</p>
            {item.evidence && <p className="text-xs font-mono text-foreground/80 break-all">{item.evidence}</p>}
            {item.recommendation && <p className="text-xs"><span className="font-semibold">{isFa ? 'پیشنهاد: ' : 'Suggested fix: '}</span>{item.recommendation}</p>}
          </div>
        </div>
      )) : <p className="text-xs text-muted-foreground">{isFa ? 'در این نتیجه موردی ثبت نشده است.' : 'No findings in this result.'}</p>}
    </div>
  );

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-card p-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-semibold">{t.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.subtitle}</p>
        </div>
        <div className="text-xs text-muted-foreground">
          <div>{t.project}</div>
          <div className="font-semibold text-foreground">{activeProject?.name || '—'}</div>
          <div className="font-mono dir-ltr">{activeProject?.domain || '—'}</div>
        </div>
      </div>

      {capabilityError && <p className="text-xs text-destructive">{capabilityError}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SEO_TOOL_REGISTRY.map(tool => {
          const Icon = icons[tool.id];
          const status = toolStatus(tool);
          return (
            <button key={tool.id} type="button" onClick={() => void showTool(tool.route)}
              className="rounded-lg border border-border bg-card p-4 text-start hover:border-primary/50 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-md bg-primary/10 p-2 text-primary"><Icon className="w-5 h-5" /></div>
                <span className={'rounded-full px-2 py-1 text-[10px] ' + (status === 'ready' || status === 'configured' || status === 'existing-integration' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>{statusLabel(status, isFa)}</span>
              </div>
              <h2 className="mt-3 text-sm font-semibold">{isFa ? tool.nameFa : tool.name}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{isFa ? tool.descriptionFa : tool.description}</p>
              <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{tool.possibleExternalCost ? (isFa ? 'هزینه سرویس خارجی' : 'External usage cost') : (isFa ? 'بدون هزینه API اجباری' : 'No mandatory paid API')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          );
        })}
      </div>

      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{t.recent}</h2>
          <button onClick={() => void loadRecentRuns()} className="text-xs text-primary hover:underline">{isFa ? 'بروزرسانی' : 'Refresh'}</button>
        </div>
        {recentRuns.length ? (
          <div className="divide-y divide-border">
            {recentRuns.map(item => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                <div><div className="font-semibold">{SEO_TOOL_REGISTRY.find(tool => tool.id === item.toolId)?.name || item.toolId}</div><div className="text-muted-foreground">{item.inputSummary}</div></div>
                <time className="text-muted-foreground">{item.runAt ? new Date(item.runAt).toLocaleString() : '—'}</time>
              </div>
            ))}
          </div>
        ) : <p className="text-xs text-muted-foreground">{isFa ? 'برای این پروژه هنوز اجرایی ذخیره نشده است.' : 'No saved runs for this project yet.'}</p>}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setActiveRoute('seo-tool-content')} className="rounded-md border border-border px-3 py-2 text-xs hover:bg-muted">{isFa ? 'تحلیل محتوا' : 'Analyze content'}</button>
          <button onClick={() => setActiveRoute('seo-tool-technical')} className="rounded-md border border-border px-3 py-2 text-xs hover:bg-muted">{isFa ? 'خزش سایت' : 'Crawl a site'}</button>
        </div>
      </section>
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h2 className="text-sm font-semibold">{isFa ? 'منابع و مجوزهای شخص ثالث' : 'Third-party sources & licenses'}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {SEO_TOOL_REGISTRY.flatMap(tool => tool.sources.map(source => ({ ...source, toolName: tool.name }))).map(source => (
            <div key={source.name + source.repository} className="rounded-md border border-border/70 p-3">
              <div className="text-xs font-semibold">{source.name}</div>
              <div className="mt-1 text-[10px] text-muted-foreground">{source.license} · {source.integrationType} · {source.toolName}</div>
              <a href={source.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] text-primary hover:underline">{isFa ? 'مشاهده منبع' : 'View source'} <ExternalLink className="h-3 w-3" /></a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  const renderTool = (tool: SeoToolDefinition) => {
    const Icon = icons[tool.id];
    const isBusy = loading;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <button onClick={() => setActiveRoute('seo-tools')} className="rounded-md border border-border bg-card p-2 hover:bg-muted" aria-label="Back"><ArrowLeft className="h-4 w-4" /></button>
            <div>
              <div className="flex items-center gap-2 text-primary"><Icon className="h-4 w-4" /><span className="text-[11px] uppercase tracking-wide">{tool.category}</span></div>
              <h1 className="mt-1 text-xl font-semibold">{isFa ? tool.nameFa : tool.name}</h1>
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{isFa ? tool.descriptionFa : tool.description}</p>
            </div>
          </div>
          <button onClick={() => void loadCapabilities()} className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs hover:bg-muted"><RefreshCw className="h-3.5 w-3.5" />{isFa ? 'بررسی تنظیمات' : 'Check setup'}</button>
        </div>

        {tool.id === 'content-analyzer' && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setContentType('html')} className={'rounded-md px-3 py-2 text-xs ' + (contentType === 'html' ? 'bg-primary text-primary-foreground' : 'border border-border')}>HTML</button>
              <button onClick={() => setContentType('text')} className={'rounded-md px-3 py-2 text-xs ' + (contentType === 'text' ? 'bg-primary text-primary-foreground' : 'border border-border')}>{isFa ? 'متن مقاله' : 'Plain text'}</button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-xs"><span>{isFa ? 'URL صفحه (فقط برای زمینه گزارش)' : 'Page URL (report context only)'}</span><input value={contentUrl} onChange={e => setContentUrl(e.target.value)} placeholder="https://example.com/article" className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs dir-ltr" /></label>
              <label className="space-y-1 text-xs"><span>{t.targetKeyword}</span><input value={targetKeyword} onChange={e => setTargetKeyword(e.target.value)} className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs" /></label>
            </div>
            <label className="block space-y-1 text-xs"><span>{t.enterContent} (max 500 KB)</span><textarea value={htmlOrText} onChange={e => setHtmlOrText(e.target.value)} rows={12} className="w-full rounded-md border border-border bg-background p-3 font-mono text-xs" placeholder={contentType === 'html' ? '<html>...</html>' : (isFa ? 'متن مقاله را اینجا قرار دهید...' : 'Paste the article text here...')} /></label>
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] text-muted-foreground">{formatNumber(new TextEncoder().encode(htmlOrText).length)} / 500,000 bytes · {isFa ? 'فقط HTML/متن ارائه‌شده بررسی می‌شود؛ URL دریافت یا JavaScript اجرا نمی‌شود.' : 'Analyzes supplied HTML/text only; it does not fetch the URL or execute JavaScript.'}</p><button disabled={isBusy || !htmlOrText.trim()} onClick={() => void runContentAudit()} className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">{isBusy ? t.running : t.run}</button></div>
          </section>
        )}

        {tool.id === 'technical-audit' && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-semibold">{isFa ? 'خزش فنی سایت' : 'Website crawl'}</h2><p className="mt-1 text-xs text-muted-foreground">{isFa ? 'محدودیت این اجرا: حداکثر ۱۰۰ صفحه و عمق ۳؛ robots.txt رعایت می‌شود.' : 'This run is capped at 100 pages and depth 3; robots.txt is obeyed.'}</p></div><span className="rounded-full bg-muted px-2 py-1 text-[10px]">{statusLabel(capabilities?.seoWorkerConfigured ? 'configured' : 'worker-required', isFa)}</span></div>
            <label className="block space-y-1 text-xs"><span>{t.pageUrl}</span><input value={pageSpeedUrl} onChange={e => setPageSpeedUrl(e.target.value)} className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs dir-ltr" placeholder="https://example.com" /></label>
            {!capabilities?.seoWorkerConfigured && <div className="rounded-md border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">{isFa ? 'برای خزش چندصفحه‌ای، سرویس مستقل seo-worker باید با دیسک پایدار و متغیرهای SEO_WORKER_URL و SEO_WORKER_SECRET مستقر شود. اجرای Crawl در Vercel Function انجام نمی‌شود.' : 'Full-site crawling requires the separate seo-worker service with persistent storage and SEO_WORKER_URL / SEO_WORKER_SECRET. A long crawl is not run inside a Vercel Function.'}</div>}
            <div className="flex flex-wrap gap-2"><button disabled={isBusy || !capabilities?.seoWorkerConfigured} onClick={() => void startCrawl()} className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">{isBusy ? t.running : (isFa ? 'شروع خزش' : 'Start crawl')}</button>{crawlJob && ['Queued','Processing'].includes(crawlJob.status) && <button onClick={() => void cancelCrawl()} className="rounded-md border border-border px-3 py-2 text-xs">{isFa ? 'لغو' : 'Cancel'}</button>}{crawlJob && <button onClick={() => void refreshCrawl()} className="rounded-md border border-border px-3 py-2 text-xs">{isFa ? 'به‌روزرسانی وضعیت' : 'Refresh status'}</button>}</div>
            {crawlJob && <div className="rounded-md border border-border p-3 text-xs"><div className="flex items-center justify-between"><b>{statusLabel(crawlJob.status, isFa)}</b><span>{crawlJob.progress?.pagesCrawled || 0} / {crawlJob.progress?.pagesDiscovered || 0}</span></div>{crawlJob.progress?.currentUrl && <p className="mt-2 break-all font-mono text-muted-foreground">{crawlJob.progress.currentUrl}</p>}{crawlJob.error && <p className="mt-2 text-destructive">{crawlJob.error}</p>}</div>}
          </section>
        )}

        {tool.id === 'performance' && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <label className="block space-y-1 text-xs"><span>{t.pageUrl}</span><input value={pageSpeedUrl} onChange={e => setPageSpeedUrl(e.target.value)} className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs dir-ltr" /></label>
            <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-xs"><input type="radio" checked={strategy === 'mobile'} onChange={() => setStrategy('mobile')} />Mobile</label><label className="flex items-center gap-2 text-xs"><input type="radio" checked={strategy === 'desktop'} onChange={() => setStrategy('desktop')} />Desktop</label></div>
            {!capabilities?.pageSpeedConfigured && <p className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">{isFa ? 'برای فعال‌سازی، PAGESPEED_INSIGHTS_API_KEY را فقط در Environment Variables سرور تنظیم کنید.' : 'Set PAGESPEED_INSIGHTS_API_KEY in server Environment Variables to enable this test. Never add it to the frontend.'}</p>}
            <button disabled={isBusy || !capabilities?.pageSpeedConfigured} onClick={() => void runPageSpeed()} className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">{isBusy ? t.running : t.run}</button>
          </section>
        )}

        {tool.id === 'keyword-research' && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-xs"><span>{isFa ? 'کلمه کلیدی مبنا' : 'Seed keyword'}</span><input value={keywordSeed} onChange={e => setKeywordSeed(e.target.value)} className="w-full rounded-md border border-border bg-background px-3 py-2" placeholder={isFa ? 'مثلاً خرید مبل راحتی' : 'e.g. comfortable sofa'} /></label>
              <label className="space-y-1 text-xs"><span>{isFa ? 'زبان پیشنهادها' : 'Suggestion language'}</span><input value={keywordLanguage} onChange={e => setKeywordLanguage(e.target.value)} placeholder="Persian / fa" className="w-full rounded-md border border-border bg-background px-3 py-2" /></label>
              <label className="space-y-1 text-xs"><span>{isFa ? 'کشور (اختیاری، کد دوحرفی)' : 'Country (optional, two-letter code)'}</span><input value={keywordCountryCode} onChange={e => setKeywordCountryCode(e.target.value)} placeholder="IR, DE, US" maxLength={2} className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono" /></label>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">{isFa ? 'این ابزار از پیشنهادهای Google Autocomplete استفاده می‌کند و به کلید API یا حساب پولی نیاز ندارد. این پیشنهادها ایده‌های جست‌وجو هستند؛ حجم جست‌وجو، CPC، میزان رقابت و سختی کلمه را ارائه نمی‌کنند. برای عملکرد واقعی کلمات سایت خودتان از ابزار Search Console استفاده کنید.' : 'Uses Google Autocomplete suggestions with no API key or paid account. These are query ideas, not search metrics: search volume, CPC, competition and keyword difficulty are not provided. Use the Search Console tool for your own site’s observed query performance.'}</div>
            <button disabled={isBusy || !keywordSeed.trim()} onClick={() => void runKeywordResearch()} className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">{isBusy ? t.running : (isFa ? 'دریافت پیشنهادها' : 'Get suggestions')}</button>
          </section>
        )}
        {tool.id === 'search-visibility' && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">{isFa ? 'اتصال موجود سرچ کنسول' : 'Existing Search Console connection'}</h2><p className="mt-1 text-xs text-muted-foreground">{gscStatus?.googleEmail || (isFa ? 'برای دریافت داده، اتصال فعلی GSC را بررسی کنید.' : 'Load the existing GSC connection to use its data.')}</p></div><button disabled={isBusy} onClick={() => void loadGscData()} className="rounded-md border border-border px-3 py-2 text-xs hover:bg-muted">{isBusy ? t.running : (isFa ? 'دریافت داده GSC' : 'Load GSC data')}</button></div>
            {gscAnalytics && <p className="text-xs text-muted-foreground">{gscAnalytics.siteUrl} · {gscAnalytics.startDate} – {gscAnalytics.endDate} · {gscAnalytics.queries.length} {isFa ? 'عبارت جست‌وجو' : 'queries'}</p>}
            <label className="block space-y-1 text-xs"><span>{isFa ? 'کلمات کلیدی و حجم جست‌وجوی ماهانه (هر خط: keyword,volume)' : 'Keywords and monthly search volume (one per line: keyword,volume)'}</span><textarea value={visibilityRows} onChange={e => setVisibilityRows(e.target.value)} rows={8} placeholder={'parquet flooring,1200\\nwood flooring,800'} className="w-full rounded-md border border-border bg-background p-3 font-mono text-xs dir-ltr" /></label>
            <p className="text-[11px] text-muted-foreground">{isFa ? 'حجم جست‌وجو را خودتان وارد می‌کنید. فقط CTRهای واقعی و منطبق در GSC استفاده می‌شوند؛ برای کلمات بدون تطبیق تخمین ساخته نمی‌شود.' : 'You supply search volume. Only observed CTR from exact GSC query matches is used; unmatched queries are not estimated.'}</p>
            <button disabled={!gscAnalytics || !visibilityRows.trim()} onClick={() => void calculateVisibility()} className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">{isFa ? 'محاسبه شاخص' : 'Calculate visibility'}</button>
          </section>
        )}

        {tool.id === 'internal-linking' && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-xs"><span>{t.domain}</span><input value={sitemapHost} onChange={e => setSitemapHost(e.target.value)} className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono dir-ltr" /></label>
              <label className="space-y-1 text-xs"><span>{isFa ? 'HTML صفحه برای استخراج لینک‌ها (اختیاری)' : 'Page HTML for link extraction (optional)'}</span><input type="file" accept=".html,.htm,.txt,text/html,text/plain" onChange={async e => { const file = e.target.files?.[0]; if (file) { setContentType('html'); setHtmlOrText((await file.text()).slice(0, 500000)); } }} className="w-full text-xs" /></label>
            </div>
            <label className="block space-y-1 text-xs"><span>{t.sitemap}</span><textarea value={sitemapXml} onChange={e => setSitemapXml(e.target.value)} rows={10} className="w-full rounded-md border border-border bg-background p-3 font-mono text-xs dir-ltr" placeholder="<?xml version='1.0'?><urlset>...</urlset>" /></label>
            <div className="flex flex-wrap gap-2"><button disabled={isBusy || !sitemapXml.trim()} onClick={() => void validateSitemap()} className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">{isBusy ? t.running : (isFa ? 'اعتبارسنجی سایت‌مپ' : 'Validate sitemap')}</button><button disabled={!htmlOrText.trim()} onClick={() => { setActiveRoute('seo-tool-content'); setContentType('html'); }} className="rounded-md border border-border px-3 py-2 text-xs">{isFa ? 'تحلیل HTML لینک‌ها' : 'Analyze HTML links'}</button></div>
          </section>
        )}

        {tool.id === 'competitor-research' && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-start gap-3"><AlertTriangle className="h-5 w-5 shrink-0 text-muted-foreground" /><div><h2 className="text-sm font-semibold">{isFa ? 'Provider هنوز پیکربندی نشده است' : 'Competitor/backlink endpoints are not enabled yet'}</h2><p className="mt-1 text-xs text-muted-foreground leading-relaxed">{isFa ? 'در این نسخه هیچ دادهٔ بک‌لینک، ترافیک تخمینی یا کلمه کلیدی رقیب شبیه‌سازی نمی‌شود. پیشنهادهای رایگان Google Autocomplete فقط برای ایده‌پردازی کلمات هستند و جایگزین داده‌های بک‌لینک یا تحلیل رقبا نیستند.' : 'This release does not fabricate backlink, traffic-estimate or competitor keyword data. Free Google Autocomplete suggestions are for keyword ideation only and do not provide backlink or competitor metrics.'}</p></div></div>
          </section>
        )}

        {renderSources(tool)}
        {error && <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive whitespace-pre-wrap">{error}</div>}
        {notice && <div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">{notice}</div>}
        {result && (
          <section className="rounded-lg border border-border bg-card p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">{isFa ? 'گزارش نتیجه' : 'Analysis report'}</h2><button onClick={() => downloadCsv('seo-tool-results.csv', Array.isArray(resultObject?.urls) ? resultObject.urls : Array.isArray(resultObject?.items) ? resultObject.items : Array.isArray(resultObject?.rows) ? resultObject.rows : resultFindings)} disabled={!resultFindings.length && !resultObject?.urls?.length && !resultObject?.items?.length && !resultObject?.rows?.length} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs disabled:opacity-40"><Download className="h-3.5 w-3.5" />{t.export}</button></div>
            {resultObject?.ruleCoverage && <div className="rounded-md bg-muted/40 p-3 text-xs"><b>{resultObject.ruleCoverage.percentage === null ? '—' : resultObject.ruleCoverage.percentage + '%'}</b> {isFa ? 'پوشش چک‌لیست داخلی' : 'internal checklist coverage'} · {resultObject.ruleCoverage.formula}</div>}
            {resultObject?.summary && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(resultObject.summary).filter(([, value]) => typeof value === 'number').map(([key, value]) => <div key={key} className="rounded-md border border-border p-3"><div className="text-[11px] text-muted-foreground">{key}</div><div className="mt-1 text-lg font-semibold tabular-nums">{formatNumber(value)}</div></div>)}</div>}
            {resultObject?.scores && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(resultObject.scores).map(([key,value]) => <div key={key} className="rounded-md border border-border p-3"><div className="text-[11px] text-muted-foreground">{key}</div><div className="mt-1 text-2xl font-semibold">{typeof value === 'number' ? value : value === null ? '—' : String(value)}</div></div>)}</div>}
            {resultObject?.metrics && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{resultObject.metrics.map((metric: any) => <div key={metric.id} className="rounded-md border border-border p-3"><div className="text-xs font-semibold">{metric.label}</div><div className="mt-1 text-lg">{metric.displayValue || (metric.value === null ? '—' : metric.value)}</div><div className="text-[10px] text-muted-foreground">{metric.source}</div></div>)}</div>}
            {resultObject?.visibilityPercent !== undefined && <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-md border border-border p-3"><div className="text-xs text-muted-foreground">Visibility</div><div className="mt-1 text-2xl font-semibold">{resultObject.visibilityPercent === null ? '—' : resultObject.visibilityPercent + '%'}</div></div><div className="rounded-md border border-border p-3"><div className="text-xs text-muted-foreground">Volume coverage</div><div className="mt-1 text-2xl font-semibold">{resultObject.volumeCoveragePercent}%</div></div><div className="rounded-md border border-border p-3"><div className="text-xs text-muted-foreground">Matched volume</div><div className="mt-1 text-2xl font-semibold">{formatNumber(resultObject.matchedSearchVolume)}</div></div></div>}
            {resultObject?.items && resultObject?.provider === 'Google Autocomplete' && (
              <div className="space-y-2">
                {resultObject.items.length > 0 ? <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-border"><th className="p-2 text-start">{isFa ? 'عبارت پیشنهادی' : 'Suggested query'}</th><th className="p-2 text-start">{isFa ? 'منبع' : 'Source'}</th></tr></thead><tbody>{resultObject.items.map((row: any, i: number) => <tr key={row.keyword + i} className="border-b border-border/70"><td className="p-2">{row.keyword}</td><td className="p-2 text-muted-foreground">Google Autocomplete</td></tr>)}</tbody></table></div> : <p className="text-xs text-muted-foreground">{isFa ? 'برای این عبارت پیشنهادی پیدا نشد. عبارت یا زبان دیگری را امتحان کنید.' : 'No suggestions were returned. Try another seed phrase or language.'}</p>}
                <p className="text-[11px] leading-relaxed text-muted-foreground">{isFa ? 'این منبع فقط پیشنهاد عبارت جست‌وجو را برمی‌گرداند. حجم جست‌وجو، CPC، رقابت و سختی کلمه از این داده قابل استخراج نیست و به‌صورت ساختگی نمایش داده نمی‌شود.' : 'This source returns query suggestions only. Search volume, CPC, competition and keyword difficulty are not available from this response and are not fabricated.'}</p>
              </div>
            )}
            {resultObject?.items && resultObject?.provider !== 'Google Autocomplete' && <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-border text-start">{['keyword','searchVolume','cpc','competition','keywordDifficulty'].map(k => <th key={k} className="p-2 text-start">{k}</th>)}</tr></thead><tbody>{resultObject.items.map((row: any, i: number) => <tr key={row.keyword + i} className="border-b border-border/70"><td className="p-2">{row.keyword}</td><td className="p-2">{formatNumber(row.searchVolume)}</td><td className="p-2">{row.cpc ?? '—'}</td><td className="p-2">{row.competition ?? '—'}</td><td className="p-2">{row.keywordDifficulty ?? '—'}</td></tr>)}</tbody></table><p className="text-[11px] text-muted-foreground">{isFa ? 'خط تیره یعنی Provider داده‌ای برای آن فیلد برنگردانده است.' : 'A dash means the provider did not return a value for that field.'}</p>{resultObject.providerCostUsd !== undefined && <p className="text-xs">{isFa ? 'هزینه گزارش‌شده توسط Provider: ' : 'Provider-reported cost: '}{formatCost(resultObject.providerCostUsd)}</p>}</div>}
            {resultFindings.length > 0 && renderFindings()}
            {Array.isArray(resultObject?.pages) && resultObject.pages.length > 0 && (
              <div className="overflow-x-auto">
                <h3 className="mb-2 text-xs font-semibold">{isFa ? 'صفحات خزش‌شده' : 'Crawled pages'}</h3>
                <table className="w-full text-xs">
                  <thead><tr className="border-b border-border"><th className="p-2 text-start">URL</th><th className="p-2 text-start">HTTP</th><th className="p-2 text-start">Title</th><th className="p-2 text-start">Depth</th><th className="p-2 text-start">Issues</th></tr></thead>
                  <tbody>{resultObject.pages.slice(0,250).map((page: any, i: number) => (
                    <tr key={page.url + i} className="border-b border-border/70">
                      <td className="p-2 font-mono dir-ltr break-all">{page.url}</td>
                      <td className="p-2">{page.status ?? '—'}</td>
                      <td className="p-2">{page.title || '—'}</td>
                      <td className="p-2">{page.depth ?? '—'}</td>
                      <td className="p-2">{page.issues?.length ?? 0}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
            {resultObject?.urls && <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-border"><th className="p-2 text-start">URL</th><th className="p-2 text-start">Status</th><th className="p-2 text-start">lastmod</th><th className="p-2 text-start">Reason</th></tr></thead><tbody>{resultObject.urls.slice(0,1000).map((row: any, i:number) => <tr key={row.loc + i} className="border-b border-border/70"><td className="p-2 font-mono dir-ltr break-all">{row.loc}</td><td className="p-2">{row.valid ? 'Valid' : 'Invalid'}</td><td className="p-2">{row.lastmod || '—'}</td><td className="p-2">{row.reason || '—'}</td></tr>)}</tbody></table></div>}
            {resultObject?.rows && Array.isArray(resultObject.rows) && <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-border">{['keyword','suppliedMonthlySearchVolume','gscClicks','gscImpressions','gscCtr','gscAveragePosition'].map(k => <th key={k} className="p-2 text-start">{k}</th>)}</tr></thead><tbody>{resultObject.rows.map((row: any, i: number) => <tr key={row.keyword+i} className="border-b border-border/70"><td className="p-2">{row.keyword}</td><td className="p-2">{formatNumber(row.suppliedMonthlySearchVolume)}</td><td className="p-2">{formatNumber(row.gscClicks)}</td><td className="p-2">{formatNumber(row.gscImpressions)}</td><td className="p-2">{row.gscCtr === null ? '—' : (row.gscCtr*100).toFixed(2)+'%'}</td><td className="p-2">{formatNumber(row.gscAveragePosition)}</td></tr>)}</tbody></table></div>}
            {resultObject?.notEvaluated && <div className="rounded-md bg-muted/30 p-3"><h3 className="text-xs font-semibold">{isFa ? 'موارد بررسی‌نشده' : 'Not evaluated'}</h3><ul className="mt-2 list-disc ps-4 text-xs text-muted-foreground space-y-1">{resultObject.notEvaluated.map((item: string) => <li key={item}>{item}</li>)}</ul></div>}
            {resultObject?.sourceNote && resultObject?.provider !== 'Google Autocomplete' && <p className="text-xs leading-relaxed text-muted-foreground">{resultObject.sourceNote}</p>}
            {resultObject?.provenance && <p className="text-xs leading-relaxed text-muted-foreground">{JSON.stringify(resultObject.provenance)}</p>}
          </section>
        )}
      </div>
    );
  };

  if (!activeTool) return renderOverview();
  return renderTool(activeTool);
};
