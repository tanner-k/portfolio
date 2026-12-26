// Hover cards for the layoffs tracker's charts: the text for each point, and the pointer and
// keyboard rules that pick a point. Plain .mjs so `node --test` can import it.

/** @typedef {{ title: string, lines: string[] }} Card */

const pct = (x) => `${Math.round(x * 100)}%`;
const num = (n) => n.toLocaleString('en-US');
const plural = (n, word) => `${num(n)} ${word}${n === 1 ? '' : 's'}`;

/** "2026-10" -> "October 2026" */
export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

/** "2026Q3" -> "Q3 2026" */
const quarterLabel = (q) => `Q${q.slice(5)} ${q.slice(0, 4)}`;

/**
 * @param {{ quarter: string, method: 'paper_audited' | 'jev', total: number, ai_true: number,
 *   unresolved: number, share_low: number | null, share_high: number | null }} q
 * @param {boolean} partial  the quarter is still in progress
 * @returns {Card}
 */
export function aiShareCard(q, partial) {
  const when = `${quarterLabel(q.quarter)}${partial ? ' so far' : ''}`;
  if (!q.total || q.share_low === null) return { title: when, lines: ['No filings'] };
  const high = q.share_high ?? q.share_low;
  const share = high > q.share_low ? `${Math.round(q.share_low * 100)}–${pct(high)}` : pct(q.share_low);
  const counts = q.unresolved
    ? `${q.ai_true} cited AI, ${q.unresolved} unresolved, of ${plural(q.total, 'filing')}`
    : `${q.ai_true} of ${plural(q.total, 'filing')} cited AI`;
  const method = q.method === 'paper_audited'
    ? "Labeled by the paper's audit"
    : q.unresolved ? 'Labeled by Jev; the range counts unresolved filings as AI' : 'Labeled by Jev';
  return { title: `${when} · ${share}`, lines: [counts, method] };
}

/** @param {{ month: string, filings: number }} m @returns {Card} */
export const filingsCard = (m) => ({
  title: `${monthLabel(m.month)} · ${plural(m.filings, 'filing')}`,
  lines: [],
});

/**
 * @param {{ month: string, notices: number, workers: number, notices_missing_workers: number }} m
 * @returns {Card}
 */
export function warnCard(m) {
  const missing = m.notices_missing_workers;
  return {
    title: `${monthLabel(m.month)} · ${plural(m.workers, 'worker')}`,
    lines: [`${plural(m.notices, 'notice')}${missing ? `, ${missing} without a worker count` : ''}`],
  };
}

/** Index of the point whose x (0-1 across the plot) is closest to `x`. */
export function nearestIndex(x, xs) {
  let best = 0;
  xs.forEach((v, i) => {
    if (Math.abs(v - x) < Math.abs(xs[best] - x)) best = i;
  });
  return best;
}

/** The point a key moves to, or null for keys the chart ignores. */
export function stepIndex(i, key, n) {
  const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[key];
  return to === undefined ? null : Math.min(Math.max(to, 0), n - 1);
}
