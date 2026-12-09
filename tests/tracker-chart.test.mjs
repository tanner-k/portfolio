import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aiShareCard,
  filingsCard,
  monthLabel,
  nearestIndex,
  stepIndex,
  warnCard,
} from '../src/lib/tracker-chart.mjs';

const quarter = (over) => ({
  quarter: '2026Q3',
  method: 'paper_audited',
  total: 153,
  ai_true: 26,
  unresolved: 0,
  share_low: 26 / 153,
  share_high: 26 / 153,
  ...over,
});

test('an audited quarter shows its share, counts and method', () => {
  assert.deepEqual(aiShareCard(quarter({}), false), {
    title: 'Q3 2026 · 17%',
    lines: ['26 of 153 filings cited AI', "Labeled by the paper's audit"],
  });
});

test('a Jev quarter with unresolved filings shows the range and says what it covers', () => {
  const q = quarter({
    quarter: '2026Q4', method: 'jev', total: 22, ai_true: 1, unresolved: 1,
    share_low: 1 / 22, share_high: 2 / 22,
  });
  assert.deepEqual(aiShareCard(q, true), {
    title: 'Q4 2026 so far · 5–9%',
    lines: [
      '1 cited AI, 1 unresolved, of 22 filings',
      'Labeled by Jev; the range counts unresolved filings as AI',
    ],
  });
});

test('a quarter without filings says so', () => {
  const q = quarter({ quarter: '2019Q1', total: 0, ai_true: 0, share_low: null, share_high: null });
  assert.deepEqual(aiShareCard(q, false), { title: 'Q1 2019', lines: ['No filings'] });
});

test('monthly cards name the month and count', () => {
  assert.equal(monthLabel('2026-10'), 'October 2026');
  assert.deepEqual(filingsCard({ month: '2026-10', filings: 1 }), {
    title: 'October 2026 · 1 filing', lines: [],
  });
  assert.deepEqual(
    warnCard({ month: '2026-10', notices: 211, workers: 20660, notices_missing_workers: 2 }),
    { title: 'October 2026 · 20,660 workers', lines: ['211 notices, 2 without a worker count'] },
  );
  assert.deepEqual(
    warnCard({ month: '2026-09', notices: 1, workers: 40, notices_missing_workers: 0 }),
    { title: 'September 2026 · 40 workers', lines: ['1 notice'] },
  );
});

test('the pointer snaps to the nearest point', () => {
  const xs = [0, 0.25, 0.5, 0.75, 1];
  assert.equal(nearestIndex(0.1, xs), 0);
  assert.equal(nearestIndex(0.13, xs), 1);
  assert.equal(nearestIndex(0.99, xs), 4);
  assert.equal(nearestIndex(-0.5, xs), 0);
});

test('arrow, Home and End keys step through points and stop at the ends', () => {
  assert.equal(stepIndex(2, 'ArrowRight', 5), 3);
  assert.equal(stepIndex(4, 'ArrowRight', 5), 4);
  assert.equal(stepIndex(0, 'ArrowLeft', 5), 0);
  assert.equal(stepIndex(3, 'Home', 5), 0);
  assert.equal(stepIndex(1, 'End', 5), 4);
  assert.equal(stepIndex(1, 'Enter', 5), null);
});
