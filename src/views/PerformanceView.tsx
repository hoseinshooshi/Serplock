/**
 * Performance Tracking View
 * Search Console & Analytics organic metrics, trend curves & change annotations
 */
import React, { useState } from 'react';
import {
  MousePointerClick,
  Eye,
  Percent,
  Award,
  SearchCheck,
  ArrowRight,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

export const PerformanceView: React.FC = () => {
  const { performance, setActiveRoute, language } = useWorkspace();
  const [metricKey, setMetricKey] = useState<'clicks' | 'impressions' | 'ctr' | 'avgPosition'>('clicks');

  const totalClicks = performance.reduce((acc, p) => acc + p.clicks, 0);
  const totalImpressions = performance.reduce((acc, p) => acc + p.impressions, 0);
  const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
  const currentPos = performance[performance.length - 1]?.avgPosition || 5.0;

  const maxVal = Math.max(
    1,
    ...performance.map(p => (metricKey === 'ctr' ? p.ctr : metricKey === 'avgPosition' ? 10 - p.avgPosition : p[metricKey]))
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono tracking-wide">
          {language === 'fa' ? 'سنجش · تاریخچه تغییرات' : 'MEASUREMENT · CHANGE LOG & ANNOTATIONS'}
        </span>
        <span>Workspace baseline · Demo sample series</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {language === 'fa' ? 'ردیابی عملکرد و حاشیه‌نویسی تغییرات' : 'Organic Performance & Annotations'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {language === 'fa'
              ? 'مرور تاثیر انتشار تغییرات روی نمودار زمانی و انتقال به گزارش زنده Google Search Console'
              : 'Historical release annotations paired with quick access to live Google Search Console telemetry.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveRoute('search-console')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <SearchCheck className="w-4 h-4" />
          <span>{language === 'fa' ? 'گزارش زنده سرچ کنسول' : 'Open Live Search Console'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setMetricKey('clicks')}
          className={`p-4 rounded-lg border text-start transition-colors ${
            metricKey === 'clicks'
              ? 'bg-card border-primary ring-1 ring-primary/25'
              : 'bg-card border-border hover:border-primary/40'
          }`}
        >
          <div className="flex items-center justify-between text-muted-foreground text-xs mb-1">
            <span>{language === 'fa' ? 'کلیک‌های ثبت‌شده' : 'Sample Clicks'}</span>
            <MousePointerClick className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">{totalClicks.toLocaleString()}</div>
          <div className="text-[11px] text-primary mt-1 font-medium">Baseline annotation log</div>
        </button>

        <button
          type="button"
          onClick={() => setMetricKey('impressions')}
          className={`p-4 rounded-lg border text-start transition-colors ${
            metricKey === 'impressions'
              ? 'bg-card border-primary ring-1 ring-primary/25'
              : 'bg-card border-border hover:border-primary/40'
          }`}
        >
          <div className="flex items-center justify-between text-muted-foreground text-xs mb-1">
            <span>{language === 'fa' ? 'ایمپرشن نمونه' : 'Sample Impressions'}</span>
            <Eye className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">{totalImpressions.toLocaleString()}</div>
          <div className="text-[11px] text-primary mt-1 font-medium">Annotated window</div>
        </button>

        <button
          type="button"
          onClick={() => setMetricKey('ctr')}
          className={`p-4 rounded-lg border text-start transition-colors ${
            metricKey === 'ctr'
              ? 'bg-card border-primary ring-1 ring-primary/25'
              : 'bg-card border-border hover:border-primary/40'
          }`}
        >
          <div className="flex items-center justify-between text-muted-foreground text-xs mb-1">
            <span>{language === 'fa' ? 'میانگین CTR' : 'Average CTR'}</span>
            <Percent className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">{avgCtr.toFixed(2)}%</div>
          <div className="text-[11px] text-muted-foreground mt-1 font-medium">Sample ratio</div>
        </button>

        <button
          type="button"
          onClick={() => setMetricKey('avgPosition')}
          className={`p-4 rounded-lg border text-start transition-colors ${
            metricKey === 'avgPosition'
              ? 'bg-card border-primary ring-1 ring-primary/25'
              : 'bg-card border-border hover:border-primary/40'
          }`}
        >
          <div className="flex items-center justify-between text-muted-foreground text-xs mb-1">
            <span>{language === 'fa' ? 'جایگاه میانگین' : 'Average Position'}</span>
            <Award className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold text-foreground tabular-nums">{currentPos.toFixed(1)}</div>
          <div className="text-[11px] text-muted-foreground mt-1 font-medium">Annotated period</div>
        </button>
      </div>

      {/* Visual Chart with Annotations */}
      <div className="p-5 rounded-lg bg-card border border-border space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider">
            {language === 'fa' ? 'روند ۳۰ روزه عملکرد با نشانه‌گذاری رویدادها' : 'Performance Trend & Change Annotations'}
          </h2>
          <span className="text-[11px] font-mono text-muted-foreground">
            Active metric: {metricKey.toUpperCase()}
          </span>
        </div>

        <div className="h-64 flex items-end gap-3 sm:gap-6 pt-8 pb-4 border-b border-border select-none dir-ltr">
          {performance.map(day => {
            const rawVal =
              metricKey === 'ctr' ? day.ctr : metricKey === 'avgPosition' ? 10 - day.avgPosition : day[metricKey];
            const heightPercent = Math.max(12, Math.round((rawVal / maxVal) * 100));

            return (
              <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group relative">
                {day.annotation && (
                  <div
                    title={day.annotation}
                    className="absolute -top-6 px-1.5 py-0.5 rounded bg-primary text-primary-foreground text-[9px] font-medium truncate max-w-[100px] z-10"
                  >
                    ★ Change
                  </div>
                )}

                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-2 p-2 rounded bg-popover border border-border shadow-md text-[10px] pointer-events-none whitespace-nowrap z-20">
                  <div className="font-semibold text-foreground">{day.date}</div>
                  <div className="font-mono text-primary">
                    {metricKey}: {day[metricKey]}
                  </div>
                  {day.annotation && (
                    <div className="text-muted-foreground text-[9px] mt-0.5 font-normal">
                      Event: {day.annotation}
                    </div>
                  )}
                </div>

                <div
                  style={{ height: `${heightPercent}%` }}
                  className={`w-full rounded-t transition-all ${
                    day.annotation ? 'bg-primary' : 'bg-primary/40 group-hover:bg-primary/70'
                  }`}
                />

                <span className="text-[10px] text-muted-foreground font-mono truncate">{day.date.slice(5)}</span>
              </div>
            );
          })}
        </div>

        <div className="pt-2 text-xs space-y-1">
          <strong className="text-foreground text-[11px] block">Documented Change Annotations:</strong>
          {performance
            .filter(p => p.annotation)
            .map(p => (
              <div key={p.date} className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="font-mono text-foreground font-medium">{p.date}:</span>
                <span className="text-primary font-medium">{p.annotation}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
