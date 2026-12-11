/**
 * Google Search Console Daily Metric Chart
 * Crisp responsive SVG line & area chart using existing palette tokens.
 */
import React, { useState } from 'react';
import { GscDailyMetric } from '../../services/gscClient.ts';
import { formatAvgPosition, formatCompactNumber, formatCtrPercent } from '../../utils/gscHelpers.ts';

export type GscMetricKey = 'clicks' | 'impressions' | 'ctr' | 'position';

interface GscMetricChartProps {
  daily: GscDailyMetric[];
  metric: GscMetricKey;
  language: 'en' | 'fa';
}

export const GscMetricChart: React.FC<GscMetricChartProps> = ({ daily, metric, language }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!daily || daily.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center rounded-md border border-dashed border-border bg-background text-xs text-muted-foreground">
        {language === 'fa' ? 'داده‌ای برای رسم نمودار در این بازه زمانی وجود ندارد.' : 'No daily time-series points returned for this date range.'}
      </div>
    );
  }

  const width = 760;
  const height = 220;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getValue = (d: GscDailyMetric) => {
    switch (metric) {
      case 'clicks':
        return d.clicks;
      case 'impressions':
        return d.impressions;
      case 'ctr':
        return d.ctr * 100;
      case 'position':
        return d.position;
    }
  };

  const values = daily.map(getValue);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);

  // For position, lower rank (e.g. #1) sits higher visually
  const isPosition = metric === 'position';
  const minVal = isPosition ? Math.max(1, Math.floor(rawMin)) : 0;
  const maxVal = rawMax === minVal ? minVal + 1 : rawMax * 1.1;

  const points = daily.map((d, idx) => {
    const val = getValue(d);
    const x =
      daily.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (daily.length - 1)) * plotW;
    const ratio = (val - minVal) / (maxVal - minVal || 1);
    const y = isPosition
      ? padTop + ratio * plotH
      : padTop + (1 - ratio) * plotH;
    return { x, y, val, item: d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const formatAxisVal = (v: number) => {
    if (metric === 'ctr') return `${v.toFixed(1)}%`;
    if (metric === 'position') return v.toFixed(1);
    if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
    return Math.round(v).toString();
  };

  const formatTooltipMetric = (item: GscDailyMetric) => {
    switch (metric) {
      case 'clicks':
        return `${formatCompactNumber(item.clicks)} clicks`;
      case 'impressions':
        return `${formatCompactNumber(item.impressions)} impressions`;
      case 'ctr':
        return `${formatCtrPercent(item.ctr)} CTR`;
      case 'position':
        return `Pos ${formatAvgPosition(item.position)}`;
    }
  };

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;
  const yTicks = [0, 0.5, 1];
  const xTickIndices =
    daily.length <= 5
      ? daily.map((_, i) => i)
      : [0, Math.floor((daily.length - 1) / 2), daily.length - 1];

  return (
    <div className="relative dir-ltr">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 overflow-visible select-none"
        role="img"
        aria-label={`Search Console ${metric} trend chart`}
      >
        {/* Horizontal Grid Lines */}
        {yTicks.map((t, i) => {
          const y = padTop + t * plotH;
          const labelVal = isPosition
            ? minVal + t * (maxVal - minVal)
            : maxVal - t * (maxVal - minVal);
          return (
            <g key={i}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray={i === 2 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-muted-foreground text-[10px] font-mono"
              >
                {formatAxisVal(labelVal)}
              </text>
            </g>
          );
        })}

        {/* Area Fill */}
        {areaPath && (
          <path d={areaPath} fill="var(--chart-1)" fillOpacity="0.12" />
        )}

        {/* Line Path */}
        <path
          d={linePath}
          fill="none"
          stroke="var(--chart-1)"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X Axis Labels */}
        {xTickIndices.map(idx => {
          const pt = points[idx];
          if (!pt) return null;
          return (
            <text
              key={idx}
              x={pt.x}
              y={height - 8}
              textAnchor={idx === 0 ? 'start' : idx === daily.length - 1 ? 'end' : 'middle'}
              className="fill-muted-foreground text-[10px] font-mono"
            >
              {pt.item.date}
            </text>
          );
        })}

        {/* Interactive Points & Hover Strip */}
        {points.map((pt, idx) => (
          <g key={pt.item.date}>
            <rect
              x={pt.x - plotW / Math.max(daily.length * 2, 16)}
              y={padTop}
              width={plotW / Math.max(daily.length, 8)}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
            {(hoveredIdx === idx || daily.length <= 14) && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === idx ? 4.5 : 2.5}
                fill={hoveredIdx === idx ? 'var(--foreground)' : 'var(--chart-1)'}
                stroke="var(--card)"
                strokeWidth="1.5"
                pointerEvents="none"
              />
            )}
          </g>
        ))}

        {/* Hovered Vertical Rule */}
        {hovered && (
          <line
            x1={hovered.x}
            x2={hovered.x}
            y1={padTop}
            y2={padTop + plotH}
            stroke="var(--muted-foreground)"
            strokeWidth="1"
            strokeDasharray="2 2"
            pointerEvents="none"
          />
        )}
      </svg>

      {hovered && (
        <div
          className="absolute top-2 end-3 px-3 py-2 rounded-md bg-popover border border-border shadow-xs text-[11px] pointer-events-none"
        >
          <div className="font-mono font-semibold text-foreground">{hovered.item.date}</div>
          <div className="text-primary font-semibold mt-0.5 tabular-nums">
            {formatTooltipMetric(hovered.item)}
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5 font-mono tabular-nums">
            {formatCompactNumber(hovered.item.clicks)} clicks · {formatCompactNumber(hovered.item.impressions)} impr
          </div>
        </div>
      )}
    </div>
  );
};
