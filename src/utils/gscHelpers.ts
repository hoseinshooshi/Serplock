/**
 * Pure Google Search Console helpers (date ranges, metric formatting, aggregation)
 */

export type GscDatePreset = '7d' | '28d' | '3m' | '6m' | 'custom';

export interface GscDateRange {
  startDate: string;
  endDate: string;
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Computes Search Console date ranges accounting for the standard 2-day GSC data lag.
 */
export function computeGscDateRange(
  preset: GscDatePreset,
  referenceDate: Date = new Date(),
  customRange?: Partial<GscDateRange>
): GscDateRange {
  if (preset === 'custom' && customRange?.startDate && customRange?.endDate) {
    return customRange.startDate <= customRange.endDate
      ? { startDate: customRange.startDate, endDate: customRange.endDate }
      : { startDate: customRange.endDate, endDate: customRange.startDate };
  }

  const end = new Date(referenceDate);
  end.setUTCDate(end.getUTCDate() - 2);
  const start = new Date(end);

  switch (preset) {
    case '7d':
      start.setUTCDate(end.getUTCDate() - 6);
      break;
    case '28d':
      start.setUTCDate(end.getUTCDate() - 27);
      break;
    case '3m':
      start.setUTCMonth(end.getUTCMonth() - 3);
      start.setUTCDate(start.getUTCDate() + 1);
      break;
    case '6m':
      start.setUTCMonth(end.getUTCMonth() - 6);
      start.setUTCDate(start.getUTCDate() + 1);
      break;
    case 'custom':
      start.setUTCDate(end.getUTCDate() - 27);
      break;
  }

  return {
    startDate: formatIsoDate(start),
    endDate: formatIsoDate(end),
  };
}

export function formatCtrPercent(ctrRatio: number): string {
  if (!Number.isFinite(ctrRatio)) return '0.00%';
  return `${(ctrRatio * 100).toFixed(2)}%`;
}

export function formatAvgPosition(position: number): string {
  if (!Number.isFinite(position) || position <= 0) return '—';
  return position.toFixed(1);
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString();
}

export function normalizeSitePropertyId(siteUrl: string): string {
  return siteUrl
    .replace(/^sc-domain:/i, 'domain_')
    .replace(/^https?:\/\//i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120) || 'property';
}
