/**
 * Google Search Console Dashboard Card
 * Embedded directly on the main Dashboard with Connect flow and live property summary.
 * Never fabricates metrics; displays exact status across all 8 connection states.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  SearchCheck,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Link2Off,
  Loader2,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  fetchGscAnalytics,
  fetchGscStatus,
  GscAnalyticsResponse,
  GscStatusResponse,
  GscUiStatus,
  initGscOAuth,
} from '../../services/gscClient.ts';
import {
  computeGscDateRange,
  formatAvgPosition,
  formatCompactNumber,
  formatCtrPercent,
} from '../../utils/gscHelpers.ts';

export const GscDashboardCard: React.FC = () => {
  const { user, openAuthModal, setActiveRoute, language } = useWorkspace();

  const [uiStatus, setUiStatus] = useState<GscUiStatus>('not_connected');
  const [statusData, setStatusData] = useState<GscStatusResponse | null>(null);
  const [analytics, setAnalytics] = useState<GscAnalyticsResponse | null>(null);
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [authLinkUrl, setAuthLinkUrl] = useState<string | null>(null);

  const isRegisteredUser = Boolean(user && !user.isAnonymous);

  const loadAnalyticsForSite = useCallback(async (siteUrl: string) => {
    setUiStatus('syncing');
    setErrorMessage('');
    try {
      const range = computeGscDateRange('28d');
      const data = await fetchGscAnalytics({
        siteUrl,
        startDate: range.startDate,
        endDate: range.endDate,
        rowLimit: 25,
      });
      setAnalytics(data);
      const hasRows = Boolean(data.summary) || data.daily.length > 0 || data.queries.length > 0;
      setUiStatus(hasRows ? 'connected' : 'no_data');
    } catch (err) {
      const code = (err as Error & { code?: string }).code;
      if (code === 'RECONNECT_REQUIRED') {
        setUiStatus('reconnect_required');
      } else {
        setUiStatus('sync_failed');
      }
      setErrorMessage(err instanceof Error ? err.message : 'Failed to sync Google Search Console data.');
    }
  }, []);

  const refreshConnection = useCallback(async () => {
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
      const targetSite =
        selectedSite && st.properties.some(p => p.siteUrl === selectedSite)
          ? selectedSite
          : st.defaultSiteUrl || st.properties[0].siteUrl;
      setSelectedSite(targetSite);
      await loadAnalyticsForSite(targetSite);
    } catch (err) {
      setUiStatus('sync_failed');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to check Search Console status');
    }
  }, [isRegisteredUser, loadAnalyticsForSite, selectedSite]);

  useEffect(() => {
    void refreshConnection();
  }, [isRegisteredUser]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GSC_OAUTH_COMPLETE') {
        setAuthLinkUrl(null);
        if (event.data.ok) {
          void refreshConnection();
        } else {
          setUiStatus('sync_failed');
          setErrorMessage(event.data.message || 'Google authorization failed.');
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [refreshConnection]);

  const handleConnectClick = async () => {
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
      setErrorMessage(err instanceof Error ? err.message : 'Could not initiate Google Search Console OAuth.');
    }
  };

  return (
    <section
      aria-label="Google Search Console Overview"
      className="bg-card border border-border rounded-lg p-5 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-md bg-background border border-border flex items-center justify-center text-primary shrink-0">
            <SearchCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-semibold text-foreground">
                {language === 'fa' ? 'گوگل سرچ کنسول (Google Search Console)' : 'Google Search Console'}
              </h2>
              {statusData?.googleEmail && (
                <span className="text-[11px] font-mono text-muted-foreground dir-ltr">
                  {statusData.googleEmail}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {language === 'fa'
                ? 'مشاهده داده‌های واقعی کلیک، نمایش، CTR و جایگاه میانگین سایت‌های تأیید شده شما'
                : 'Real-time Search Analytics synced directly from your verified Google Search Console properties.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRegisteredUser && (uiStatus === 'connected' || uiStatus === 'no_data' || uiStatus === 'sync_failed') && selectedSite && (
            <button
              type="button"
              onClick={() => void loadAnalyticsForSite(selectedSite)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-background hover:bg-muted text-xs font-medium text-foreground transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{language === 'fa' ? 'همگام‌سازی' : 'Sync'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveRoute('search-console')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors whitespace-nowrap"
          >
            <span>{language === 'fa' ? 'گزارش کامل' : 'Open Search Console'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* State Body */}
      {!isRegisteredUser ? (
        <div className="rounded-md border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs">
            <Lock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-foreground">
                {language === 'fa' ? 'نیازمند ورود با حساب کاربری ثبت‌شده' : 'Sign in to connect Google Search Console'}
              </div>
              <p className="text-muted-foreground mt-0.5">
                {language === 'fa'
                  ? 'دسترسی به Google Search Console و ذخیره امن توکن‌ها فقط برای کاربران احراز هویت شده فعال است.'
                  : 'Authenticate with your Google account so Search Console properties remain securely scoped to your profile.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-3.5 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium whitespace-nowrap shrink-0"
          >
            {language === 'fa' ? 'ورود / ثبت‌نام' : 'Sign in with Google'}
          </button>
        </div>
      ) : uiStatus === 'not_connected' ? (
        <div className="rounded-md border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs">
            <div className="font-semibold text-foreground">
              {language === 'fa' ? 'حساب سرچ کنسول متصل نیست' : 'No Search Console account connected'}
            </div>
            <p className="text-muted-foreground mt-0.5">
              {language === 'fa'
                ? 'برای مشاهده آمار واقعی کلیک‌ها و کوئری‌های گوگل، حساب خود را با دسترسی فقط‌خواندنی متصل کنید.'
                : 'Connect your Google Search Console account with read-only OAuth permissions to view real site performance.'}
            </p>
            {errorMessage && <p className="text-destructive mt-1.5">{errorMessage}</p>}
          </div>
          <button
            type="button"
            onClick={() => void handleConnectClick()}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            Connect Google Search Console
          </button>
        </div>
      ) : uiStatus === 'connecting' ? (
        <div className="rounded-md border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
            <div>
              <div className="font-semibold text-foreground">
                {language === 'fa' ? 'در انتظار تأیید دسترسی در گوگل...' : 'Waiting for Google authorization...'}
              </div>
              <p className="text-muted-foreground mt-0.5">
                {language === 'fa'
                  ? 'اگر پنجره گوگل باز نشد، از لینک زیر استفاده کنید و سپس وضعیت را بروزرسانی نمایید.'
                  : 'Complete sign-in in the new Google tab, then refresh if it does not sync automatically.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {authLinkUrl && (
              <a
                href={authLinkUrl}
                target="_blank"
                rel="opener"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-foreground font-medium whitespace-nowrap"
              >
                <span>Open Google OAuth</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <button
              type="button"
              onClick={() => void refreshConnection()}
              className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 font-medium whitespace-nowrap"
            >
              {language === 'fa' ? 'بررسی اتصال' : 'Check Status'}
            </button>
          </div>
        </div>
      ) : uiStatus === 'reconnect_required' ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Link2Off className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-destructive">
                {language === 'fa' ? 'نیاز به اتصال مجدد گوگل سرچ کنسول' : 'Reconnect Required'}
              </div>
              <p className="text-muted-foreground mt-0.5">
                {errorMessage || 'Your Google Search Console token expired or was revoked. Reconnect to resume syncing.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleConnectClick()}
            className="px-3.5 py-2 rounded-md bg-destructive text-destructive-foreground hover:bg-destructive/90 font-medium whitespace-nowrap shrink-0"
          >
            Reconnect Google Search Console
          </button>
        </div>
      ) : uiStatus === 'no_properties' ? (
        <div className="rounded-md border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <div className="font-semibold text-foreground">No Verified Properties Available</div>
            <p className="text-muted-foreground mt-0.5">
              This Google account has no verified sites in Google Search Console. Verify a property in Search Console and refresh.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute('search-console')}
            className="px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted font-medium whitespace-nowrap shrink-0"
          >
            Manage Connection
          </button>
        </div>
      ) : uiStatus === 'sync_failed' ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-destructive">Search Console Sync Failed</div>
              <p className="text-muted-foreground mt-0.5">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refreshConnection()}
            className="px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted font-medium whitespace-nowrap shrink-0"
          >
            Retry Sync
          </button>
        </div>
      ) : uiStatus === 'syncing' ? (
        <div className="rounded-md border border-border bg-background p-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Syncing Search Console metrics for {selectedSite}...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Active Property + Last Synced */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-muted-foreground">Property:</span>
              <select
                aria-label="Select Google Search Console property"
                value={selectedSite}
                onChange={e => {
                  setSelectedSite(e.target.value);
                  void loadAnalyticsForSite(e.target.value);
                }}
                className="px-2.5 py-1 rounded-md border border-border bg-background text-foreground font-mono text-xs dir-ltr"
              >
                {statusData?.properties.map(p => (
                  <option key={p.siteUrl} value={p.siteUrl}>
                    {p.siteUrl}
                  </option>
                ))}
              </select>
            </div>
            {analytics?.syncedAt && (
              <span className="text-[11px] font-mono text-muted-foreground dir-ltr">
                Last 28d · Synced {new Date(analytics.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          {uiStatus === 'no_data' || !analytics?.summary ? (
            <div className="rounded-md border border-dashed border-border bg-background p-4 text-xs text-muted-foreground">
              No Search Analytics impressions or clicks were reported by Google for <span className="font-mono text-foreground">{selectedSite}</span> in the last 28 days.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-md border border-border bg-background">
                <div className="text-[11px] text-muted-foreground">Total Clicks</div>
                <div className="text-lg font-semibold text-foreground tabular-nums mt-0.5">
                  {formatCompactNumber(analytics.summary.clicks)}
                </div>
              </div>
              <div className="p-3 rounded-md border border-border bg-background">
                <div className="text-[11px] text-muted-foreground">Total Impressions</div>
                <div className="text-lg font-semibold text-foreground tabular-nums mt-0.5">
                  {formatCompactNumber(analytics.summary.impressions)}
                </div>
              </div>
              <div className="p-3 rounded-md border border-border bg-background">
                <div className="text-[11px] text-muted-foreground">Average CTR</div>
                <div className="text-lg font-semibold text-foreground tabular-nums mt-0.5">
                  {formatCtrPercent(analytics.summary.ctr)}
                </div>
              </div>
              <div className="p-3 rounded-md border border-border bg-background">
                <div className="text-[11px] text-muted-foreground">Average Position</div>
                <div className="text-lg font-semibold text-foreground tabular-nums mt-0.5">
                  {formatAvgPosition(analytics.summary.position)}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
