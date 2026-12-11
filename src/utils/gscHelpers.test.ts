import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGscDateRange,
  formatAvgPosition,
  formatCompactNumber,
  formatCtrPercent,
  normalizeSitePropertyId,
} from './gscHelpers';

test('computeGscDateRange applies 2-day GSC data lag for 7d and 28d presets', () => {
  const ref = new Date('2026-06-15T12:00:00Z');
  const r7 = computeGscDateRange('7d', ref);
  assert.deepEqual(r7, { startDate: '2026-06-07', endDate: '2026-06-13' });

  const r28 = computeGscDateRange('28d', ref);
  assert.deepEqual(r28, { startDate: '2026-05-17', endDate: '2026-06-13' });
});

test('computeGscDateRange orders custom range dates chronologically', () => {
  const ref = new Date('2026-06-15T12:00:00Z');
  const custom = computeGscDateRange('custom', ref, {
    startDate: '2026-06-10',
    endDate: '2026-06-01',
  });
  assert.deepEqual(custom, { startDate: '2026-06-01', endDate: '2026-06-10' });
});

test('GSC metric formatters and property ID normalizer behave deterministically', () => {
  assert.equal(formatCtrPercent(0.04321), '4.32%');
  assert.equal(formatCtrPercent(Number.NaN), '0.00%');

  assert.equal(formatAvgPosition(4.26), '4.3');
  assert.equal(formatAvgPosition(0), '—');

  assert.equal(formatCompactNumber(12450), '12,450');

  assert.equal(normalizeSitePropertyId('sc-domain:example.com'), 'domain_example_com');
  assert.equal(normalizeSitePropertyId('https://www.example.com/blog/'), 'www_example_com_blog');
});
