/**
 * Google Search Console Full View
 * Real OAuth connection management, property switcher, date presets, metric chart,
 * and Search Queries / Pages / Countries / Devices / Search Appearance reports.
 */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  SearchCheck,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Link2Off,
  Loader2,
  Lock,
  Search,
  Star,
  Download,
  Unplug,
  Calendar,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import {
  disconnectGscAccount,
  fetchGscAnalytics,
  fetchGscStatus,
  GscAnalyticsResponse,
  GscStatusResponse,
  GscUiStatus,
  initGscOAuth,
  refreshGscSites,
  setDefaultGscProperty,
} from '../services/gscClient.ts';
import {
  computeGscDateRange,
  formatAvgPosition,
  formatCompactNumber,
  formatCtrPercent,
  GscDatePreset,
} from '../utils/gscHelpers.ts';
import { GscMetricChart, GscMetricKey } from '../components/gsc/GscMetricChart.tsx';

type ReportTab = 'queries' | 'pages' | 'countries' | 'devices' | 'appearance';

export const SearchConsoleView: React.FC = () => {
  const { user, openAuthModal, language } = useWorkspace();

  const [uiStatus, setUiStatus] = useState<GscUiStatus>('not_connected');
  const [statusData, setStatusData] = useState<GscStatusResponse | null>(null);
  const [analytics, setAnalytics] = useState<GscAnalyticsResponse | null>(null);
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [preset, setPreset] = useState<GscDatePreset>('28d');
  const [customStart, setCustomStart] = useState<string>(() => computeGscDateRange('28d').startDate);
  const [customEnd, setCustomEnd] = useState<string>(() => computeGscDateRange('28d').endDate);
  const [activeMetric, setActiveMetric] = useState<GscMetricKey>('clicks');
  const [reportTab, setReportTab] = useState<ReportTab>('queries');
  const [tableFilter, setTableFilter] = useState<string>('');
  const [rowLimit, setRowLimit] = useState<number>(100);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [authLinkUrl, setAuthLinkUrl] = useState<string | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const isRegisteredUser = Boolean(user && !user.isAnonymous);

  const activeRange = useMemo(
    () => computeGscDateRange(preset, new Date(), { startDate: customStart, endDate: customEnd }),
    [preset, customStart, customEnd]
  );

  const loadAnalytics = useCallback(
    async (siteUrl: string, startDate: string, endDate: string, limit: number) => {
      if (!siteUrl) return;
      setUiStatus('syncing');
      setErrorMessage('');
      try {
        const res = await fetchGscAnalytics({
          siteUrl,
          startDate,
          endDate,
          rowLimit: limit,
        });
        setAnalytics(res);
        const hasAnyData =
          Boolean(res.summary) ||
          res.daily.length > 0 ||
          res.queries.length > 0 ||
          res.pages.length > 0;
        setUiStatus(hasAnyData ? 'connected' : 'no_data');
      } catch (err) {
        const typedError = err as Error & { code?: string; status?: number };
        const rawErrorMessage = err instanceof Error ? err.message : 'Failed to load Search Analytics.';
        const isPropertyPermissionError =
          typedError.status === 403 &&
          /does not have sufficient permission|insufficient permission|permission for site/i.test(rawErrorMessage);

        if (typedError.code === 'RECONNECT_REQUIRED') {
          setUiStatus('reconnect_required');
        } else {
          setUiStatus('sync_failed');
        }

        if (isPropertyPermissionError) {
          setErrorMessage(
            language === 'fa'
              ? `حساب گوگلی که به Serplock وصل کرده‌اید، اجازه دیدن اطلاعات این سایت را در سرچ کنسول ندارد:
${siteUrl}

برای رفع مشکل:
۱. در Google Search Console با همان حسابی وارد شوید که به Serplock متصل کرده‌اید.
۲. همین سایت را از فهرست Propertyها انتخاب کنید و به مسیر Settings ← Users and permissions بروید.
۳. ایمیل متصل به Serplock باید برای این سایت دست‌کم دسترسی Restricted (محدود) داشته باشد. در صورت نیاز آن را اضافه کنید.
۴. اگر فقط به آدرس https://example.com/ دسترسی دارید، همان آدرس را از فهرست سایت‌های Serplock انتخاب کنید؛ لازم نیست نسخه Domain با شناسه sc-domain را انتخاب کنید.
۵. به Serplock برگردید و دوباره روی Re-sync بزنید.`
              : `The Google account connected to Serplock does not have permission to view this Search Console property:
${siteUrl}

To fix this:
1. Open Google Search Console with the same Google account connected to Serplock.
2. Select this exact property and go to Settings → Users and permissions.
3. Make sure the connected account has at least Restricted access to this property. Add it if needed.
4. If you only have access to a URL-prefix property such as https://example.com/, select that exact URL in Serplock instead of the sc-domain property.
5. Return to Serplock and click Re-sync.`
          );
        } else {
          setErrorMessage(rawErrorMessage);
        }
      }
    },
    [language]
  );

  const refreshStatusAndSync = useCallback(async () => {
    if (!isRegisteredUser) {
      setUiStatus('not_connected');
      setStatusData(null);
      setAnalytics(null);
      return;
    }

    setErrorMessage('');
    try {
      const st = await fetchGscStatus();
      setStatusData(st);
      if (st.status === 'not_connected') {
        setUiStatus('not_connected');
        setAnalytics(null);
        return;
      }
      if (st.status === 'reconnect_required') {
        setUiStatus('reconnect_required');
        return;
      }
      if (st.status === 'no_properties' || st.properties.length === 0) {
        setUiStatus('no_properties');
        setAnalytics(null);
        return;
      }
      const nextSite =
        selectedSite && st.properties.some(p => p.siteUrl === selectedSite)
          ? selectedSite
          : st.defaultSiteUrl || st.properties[0].siteUrl;
      setSelectedSite(nextSite);
      await loadAnalytics(nextSite, activeRange.startDate, activeRange.endDate, rowLimit);
    } catch (err) {
      setUiStatus('sync_failed');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to fetch Search Console status.');
    }
  }, [activeRange.endDate, activeRange.startDate, isRegisteredUser, loadAnalytics, rowLimit, selectedSite]);

  useEffect(() => {
    void refreshStatusAndSync();
  }, [isRegisteredUser]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GSC_OAUTH_COMPLETE') {
        setAuthLinkUrl(null);
        if (event.data.ok) {
          void refreshStatusAndSync();
        } else {
          setUiStatus('sync_failed');
          setErrorMessage(event.data.message || 'Google authorization failed.');
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [refreshStatusAndSync]);

  const handleConnect = async () => {
    if (!isRegisteredUser) {
      openAuthModal();
      return;
    }
    setUiStatus('connecting');
    setErrorMessage('');
    try {
      const { authUrl } = await initGscOAuth();
      setAuthLinkUrl(authUrl);
      const anchor = document.createElement('a');
      anchor.href = authUrl;
      anchor.target = '_blank';
      anchor.rel = 'opener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch (err) {
      setUiStatus('not_connected');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to start Google Search Console OAuth.');
    }
  };

  const handleRefreshProperties = async () => {
    setBusyAction('sites');
    setErrorMessage('');
    try {
      const updated = await refreshGscSites();
      setStatusData(updated);
      if (updated.properties.length === 0) {
        setUiStatus('no_properties');
        setAnalytics(null);
      } else {
        const nextSite =
          selectedSite && updated.properties.some(p => p.siteUrl === selectedSite)
            ? selectedSite
            : updated.defaultSiteUrl || updated.properties[0].siteUrl;
        setSelectedSite(nextSite);
        await loadAnalytics(nextSite, activeRange.startDate, activeRange.endDate, rowLimit);
      }
    } catch (err) {
      const code = (err as Error & { code?: string }).code;
      setUiStatus(code === 'RECONNECT_REQUIRED' ? 'reconnect_required' : 'sync_failed');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to refresh verified properties.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSetDefault = async () => {
    if (!selectedSite) return;
    setBusyAction('default');
    try {
      const updated = await setDefaultGscProperty(selectedSite);
      setStatusData(updated);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save default property.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisconnect = async () => {
    setBusyAction('disconnect');
    try {
      await disconnectGscAccount();
      setConfirmDisconnect(false);
      setStatusData(null);
      setAnalytics(null);
      setSelectedSite('');
      setUiStatus('not_connected');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to disconnect account.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePresetChange = (nextPreset: GscDatePreset) => {
    setPreset(nextPreset);
    if (nextPreset !== 'custom' && selectedSite) {
      const nextRange = computeGscDateRange(nextPreset);
      void loadAnalytics(selectedSite, nextRange.startDate, nextRange.endDate, rowLimit);
    }
  };

  const currentRows = useMemo(() => {
    if (!analytics) return [];
    const q = tableFilter.trim().toLowerCase();
    switch (reportTab) {
      case 'queries':
        return analytics.queries
          .filter(r => !q || r.query.toLowerCase().includes(q))
          .map(r => ({ keyLabel: r.query, ...r }));
      case 'pages':
        return analytics.pages
          .filter(r => !q || r.page.toLowerCase().includes(q))
          .map(r => ({ keyLabel: r.page, ...r }));
      case 'countries':
        return analytics.countries
          .filter(r => !q || r.country.toLowerCase().includes(q))
          .map(r => ({ keyLabel: r.country.toUpperCase(), ...r }));
      case 'devices':
        return analytics.devices
          .filter(r => !q || r.device.toLowerCase().includes(q))
          .map(r => ({ keyLabel: r.device, ...r }));
      case 'appearance':
        return analytics.searchAppearance
          .filter(r => !q || r.appearance.toLowerCase().includes(q))
          .map(r => ({ keyLabel: r.appearance, ...r }));
    }
  }, [analytics, reportTab, tableFilter]);

  const handleExportCsv = () => {
    if (!analytics || currentRows.length === 0) return;
    const header = [reportTab, 'clicks', 'impressions', 'ctr_percent', 'position'].join(',');
    const lines = currentRows.map(r =>
      [
        `"${r.keyLabel.replace(/"/g, '""')}"`,
        r.clicks,
        r.impressions,
        (r.ctr * 100).toFixed(2),
        r.position.toFixed(2),
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gsc-${reportTab}-${analytics.startDate}-to-${analytics.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Eyebrow */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono tracking-wide">
          {language === 'fa' ? 'سنجش · گوگل سرچ کنسول' : 'MEASUREMENT · GOOGLE SEARCH CONSOLE'}
        </span>
        <span>
          {language === 'fa' ? 'اتصال امن OAuth · داده‌های واقعی سرچ آنالیتیکس' : 'Read-only OAuth · Live Search Analytics API v3'}
        </span>
      </div>

      {/* Main Page Heading + Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {language === 'fa' ? 'گزارش گوگل سرچ کنسول' : 'Google Search Console'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {language === 'fa'
              ? 'اتصال حساب سرچ کنسول، انتخاب سایت پیش‌فرض و بررسی کوئری‌ها، صفحات، کشورها و دستگاه‌ها'
              : 'Monitor verified properties, clicks, impressions, CTR, average ranking position, and search queries.'}
          </p>
        </div>

        {isRegisteredUser && statusData && statusData.status !== 'not_connected' && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleRefreshProperties()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'sites' ? 'animate-spin' : ''}`} />
              <span>{language === 'fa' ? 'بروزرسانی سایت‌ها' : 'Refresh Sites'}</span>
            </button>

            {confirmDisconnect ? (
              <div className="flex items-center gap-1.5 bg-destructive/10 border border-destructive/30 rounded-md px-2.5 py-1">
                <span className="text-[11px] text-destructive font-medium">Disconnect?</span>
                <button
                  type="button"
                  disabled={busyAction === 'disconnect'}
                  onClick={() => void handleDisconnect()}
                  className="px-2 py-0.5 rounded bg-destructive text-destructive-foreground text-[11px] font-semibold"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDisconnect(false)}
                  className="px-2 py-0.5 rounded bg-card border border-border text-[11px]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDisconnect(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:border-destructive/50 text-xs font-medium text-destructive transition-colors whitespace-nowrap"
              >
                <Unplug className="w-3.5 h-3.5" />
                <span>{language === 'fa' ? 'قطع اتصال' : 'Disconnect'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* State Switcher */}
      {!isRegisteredUser ? (
        <div className="bg-card border border-border rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-md bg-background border border-border flex items-center justify-center text-primary shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {language === 'fa' ? 'ورود با حساب گوگل الزامی است' : 'Registered account required'}
              </h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-xl">
                {language === 'fa'
                  ? 'برای اتصال امن Google Search Console و نگهداری داده‌ها به صورت اختصاصی برای حساب شما، ابتدا وارد حساب گوگل شوید.'
                  : 'Sign in with a registered Google account to authorize Google Search Console and store encrypted credentials scoped strictly to your user profile.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            {language === 'fa' ? 'ورود / ثبت‌نام با گوگل' : 'Sign in with Google'}
          </button>
        </div>
      ) : uiStatus === 'not_connected' ? (
        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-background border border-border flex items-center justify-center text-primary shrink-0">
                <SearchCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {language === 'fa' ? 'اتصال به Google Search Console' : 'Connect Google Search Console'}
                </h2>
                <p className="text-xs text-muted-foreground mt-1 max-w-xl leading-relaxed">
                  {language === 'fa'
                    ? 'با اتصال حساب سرچ کنسول، فقط دسترسی خواندنی (webmasters.readonly) دریافت می‌شود و توکن‌ها با رمزنگاری AES-256-GCM در سرور نگهداری می‌شوند.'
                    : 'Authorize read-only access (webmasters.readonly) to view real verified properties, clicks, impressions, CTR, average positions, queries, and landing pages.'}
                </p>
                {errorMessage && (
                  <p className="text-xs text-destructive mt-2">{errorMessage}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleConnect()}
              className="px-4 py-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Connect Google Search Console
            </button>
          </div>
          {statusData && !statusData.oauthConfigured && (
            <div className="rounded-md border border-border bg-background p-3.5 text-xs text-muted-foreground">
              <strong className="text-foreground">Server setup notice:</strong> Configure{' '}
              <code className="font-mono text-foreground">GOOGLE_CLIENT_ID</code> and{' '}
              <code className="font-mono text-foreground">GOOGLE_CLIENT_SECRET</code> on the backend before launching OAuth.
            </div>
          )}
        </div>
      ) : uiStatus === 'connecting' ? (
        <div className="bg-card border border-border rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-primary shrink-0" />
            <div>
              <div className="font-semibold text-foreground">Completing Google OAuth authorization...</div>
              <p className="text-muted-foreground mt-0.5">
                Approve read-only Search Console permission in the opened Google consent tab, then check status below.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {authLinkUrl && (
              <a
                href={authLinkUrl}
                target="_blank"
                rel="opener"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-border bg-background hover:bg-muted font-medium"
              >
                <span>Open Google Consent</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => void refreshStatusAndSync()}
              className="px-3.5 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
            >
              Check Connection
            </button>
          </div>
        </div>
      ) : uiStatus === 'reconnect_required' ? (
        <div className="bg-card border border-destructive/30 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-start gap-3">
            <Link2Off className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-destructive">Reconnect Required</h2>
              <p className="text-muted-foreground mt-1">
                {errorMessage || 'Stored Google refresh token expired or was revoked. Re-authorize your account to continue syncing.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleConnect()}
            className="px-4 py-2 rounded-md bg-destructive text-destructive-foreground hover:bg-destructive/90 font-semibold whitespace-nowrap shrink-0"
          >
            Reconnect Google Search Console
          </button>
        </div>
      ) : uiStatus === 'no_properties' ? (
        <div className="bg-card border border-border rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div>
            <h2 className="text-sm font-semibold text-foreground">No Verified Properties Available</h2>
            <p className="text-muted-foreground mt-1">
              Connected as <span className="font-mono text-foreground">{statusData?.googleEmail || 'Google User'}</span>, but Google Search Console returned zero verified properties. Verify your domain or URL-prefix property in Search Console, then click Refresh Sites.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRefreshProperties()}
            className="px-3.5 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 font-medium whitespace-nowrap shrink-0"
          >
            Refresh Sites
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Property Switcher & Date Filter Bar */}
          <div className="bg-card border border-border rounded-lg p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <label htmlFor="gsc-property-select" className="text-xs font-medium text-muted-foreground">
                  {language === 'fa' ? 'سایت:' : 'Property:'}
                </label>
                <select
                  id="gsc-property-select"
                  value={selectedSite}
                  onChange={e => {
                    const next = e.target.value;
                    setSelectedSite(next);
                    void loadAnalytics(next, activeRange.startDate, activeRange.endDate, rowLimit);
                  }}
                  className="px-3 py-1.5 rounded-md border border-border bg-background text-xs font-mono text-foreground dir-ltr max-w-full"
                >
                  {statusData?.properties.map(p => (
                    <option key={p.siteUrl} value={p.siteUrl}>
                      {p.siteUrl} ({p.permissionLevel})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={busyAction === 'default' || statusData?.defaultSiteUrl === selectedSite}
                  onClick={() => void handleSetDefault()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border bg-background hover:bg-muted text-xs text-foreground disabled:opacity-50 whitespace-nowrap"
                >
                  <Star className={`w-3.5 h-3.5 ${statusData?.defaultSiteUrl === selectedSite ? 'text-primary fill-primary' : 'text-muted-foreground'}`} />
                  <span>{statusData?.defaultSiteUrl === selectedSite ? 'Default' : 'Set Default'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {statusData?.googleEmail && (
                  <span className="text-[11px] font-mono text-muted-foreground dir-ltr">
                    {statusData.googleEmail}
                  </span>
                )}
                {analytics?.syncedAt && (
                  <span className="text-[11px] font-mono text-muted-foreground dir-ltr">
                    · Synced {new Date(analytics.syncedAt).toLocaleString()}
                  </span>
                )}
                <button
                  type="button"
                  disabled={uiStatus === 'syncing'}
                  onClick={() => void loadAnalytics(selectedSite, activeRange.startDate, activeRange.endDate, rowLimit)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${uiStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>{uiStatus === 'syncing' ? 'Syncing...' : 'Re-sync'}</span>
                </button>
              </div>
            </div>

            {/* Date Range Presets */}
            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['7d', '28d', '3m', '6m', 'custom'] as GscDatePreset[]).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePresetChange(p)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      preset === p
                        ? 'bg-foreground text-background'
                        : 'bg-background border border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {p === '7d'
                      ? 'Last 7 days'
                      : p === '28d'
                      ? 'Last 28 days'
                      : p === '3m'
                      ? 'Last 3 months'
                      : p === '6m'
                      ? 'Last 6 months'
                      : 'Custom'}
                  </button>
                ))}
              </div>

              {preset === 'custom' ? (
                <div className="flex flex-wrap items-center gap-2 text-xs dir-ltr">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    type="date"
                    aria-label="Start date"
                    value={customStart}
                    onChange={e => setCustomStart(e.target.value)}
                    className="px-2 py-1 rounded border border-border bg-background text-xs font-mono"
                  />
                  <span className="text-muted-foreground">to</span>
                  <input
                    type="date"
                    aria-label="End date"
                    value={customEnd}
                    onChange={e => setCustomEnd(e.target.value)}
                    className="px-2 py-1 rounded border border-border bg-background text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => void loadAnalytics(selectedSite, activeRange.startDate, activeRange.endDate, rowLimit)}
                    className="px-3 py-1 rounded bg-primary text-primary-foreground text-xs font-medium"
                  >
                    Apply
                  </button>
                </div>
              ) : (
                <span className="text-[11px] font-mono text-muted-foreground dir-ltr">
                  {activeRange.startDate} → {activeRange.endDate}
                </span>
              )}
            </div>
          </div>

          {uiStatus === 'sync_failed' && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2 text-destructive">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="whitespace-pre-line leading-relaxed">{errorMessage || 'Sync failed while querying Search Console API.'}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadAnalytics(selectedSite, activeRange.startDate, activeRange.endDate, rowLimit)}
                className="px-3 py-1.5 rounded-md bg-card border border-border font-medium text-foreground"
              >
                Retry
              </button>
            </div>
          )}

          {/* 4 KPI Summary Cards */}
          {analytics && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {(
                  [
                    {
                      key: 'clicks' as GscMetricKey,
                      label: 'Total Clicks',
                      value: analytics.summary ? formatCompactNumber(analytics.summary.clicks) : '0',
                    },
                    {
                      key: 'impressions' as GscMetricKey,
                      label: 'Total Impressions',
                      value: analytics.summary ? formatCompactNumber(analytics.summary.impressions) : '0',
                    },
                    {
                      key: 'ctr' as GscMetricKey,
                      label: 'Average CTR',
                      value: analytics.summary ? formatCtrPercent(analytics.summary.ctr) : '0.00%',
                    },
                    {
                      key: 'position' as GscMetricKey,
                      label: 'Average Position',
                      value: analytics.summary ? formatAvgPosition(analytics.summary.position) : '—',
                    },
                  ] as const
                ).map(kpi => {
                  const selected = activeMetric === kpi.key;
                  return (
                    <button
                      key={kpi.key}
                      type="button"
                      onClick={() => setActiveMetric(kpi.key)}
                      className={`p-4 rounded-lg border text-start transition-colors ${
                        selected
                          ? 'bg-card border-primary ring-1 ring-primary/25'
                          : 'bg-card border-border hover:border-primary/40'
                      }`}
                    >
                      <div className="text-xs text-muted-foreground">{kpi.label}</div>
                      <div className="text-2xl font-semibold text-foreground tabular-nums mt-1">
                        {kpi.value}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Time-Series Chart */}
              <div className="bg-card border border-border rounded-lg p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    Daily Performance Trend · <span className="capitalize">{activeMetric}</span>
                  </h2>
                  <span className="text-[11px] font-mono text-muted-foreground dir-ltr">
                    {analytics.startDate} to {analytics.endDate} · aggregation: {analytics.aggregationType}
                  </span>
                </div>
                <GscMetricChart daily={analytics.daily} metric={activeMetric} language={language} />
              </div>

              {/* Dimension Tables */}
              <div className="bg-card border border-border rounded-lg overflow-hidden">
                <div className="p-4 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'queries', label: `Queries (${analytics.queries.length})` },
                        { id: 'pages', label: `Pages (${analytics.pages.length})` },
                        { id: 'countries', label: `Countries (${analytics.countries.length})` },
                        { id: 'devices', label: `Devices (${analytics.devices.length})` },
                        { id: 'appearance', label: `Search Appearance (${analytics.searchAppearance.length})` },
                      ] as const
                    ).map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReportTab(tab.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                          reportTab === tab.id
                            ? 'bg-foreground text-background'
                            : 'bg-background border border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={tableFilter}
                        onChange={e => setTableFilter(e.target.value)}
                        placeholder="Filter rows..."
                        className="ps-8 pe-3 py-1.5 rounded-md border border-border bg-background text-xs w-44"
                      />
                    </div>

                    <select
                      aria-label="Row limit"
                      value={rowLimit}
                      onChange={e => {
                        const nextLimit = Number(e.target.value);
                        setRowLimit(nextLimit);
                        void loadAnalytics(selectedSite, activeRange.startDate, activeRange.endDate, nextLimit);
                      }}
                      className="px-2.5 py-1.5 rounded-md border border-border bg-background text-xs"
                    >
                      <option value={100}>100 rows</option>
                      <option value={250}>250 rows</option>
                      <option value={500}>500 rows</option>
                    </select>

                    <button
                      type="button"
                      disabled={currentRows.length === 0}
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border bg-background hover:bg-muted text-xs font-medium disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                {currentRows.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No data rows available in Google Search Console for this dimension and date range.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start border-collapse">
                      <thead>
                        <tr className="border-b border-border bg-background text-muted-foreground">
                          <th className="py-2.5 px-4 font-medium text-start capitalize">{reportTab}</th>
                          <th className="py-2.5 px-4 font-medium text-end">Clicks</th>
                          <th className="py-2.5 px-4 font-medium text-end">Impressions</th>
                          <th className="py-2.5 px-4 font-medium text-end">CTR</th>
                          <th className="py-2.5 px-4 font-medium text-end">Avg Position</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {currentRows.map(row => (
                          <tr key={row.keyLabel} className="hover:bg-background/70">
                            <td className="py-2.5 px-4 font-medium text-foreground max-w-md truncate dir-ltr">
                              {row.keyLabel}
                            </td>
                            <td className="py-2.5 px-4 text-end tabular-nums font-mono">
                              {formatCompactNumber(row.clicks)}
                            </td>
                            <td className="py-2.5 px-4 text-end tabular-nums font-mono">
                              {formatCompactNumber(row.impressions)}
                            </td>
                            <td className="py-2.5 px-4 text-end tabular-nums font-mono">
                              {formatCtrPercent(row.ctr)}
                            </td>
                            <td className="py-2.5 px-4 text-end tabular-nums font-mono">
                              {formatAvgPosition(row.position)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
