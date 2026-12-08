/**
 * @typedef {{ code: string, name: string, sector: string, loans?: any, growth?: any,
 *   purchases?: any, solo_share?: number | null, tags?: string[] }} Trade
 * @typedef {'asc' | 'desc'} Direction
 */

/**
 * Check the snapshot has the shape the page relies on.
 * @template T
 * @param {T & { schema_version?: number, trades?: Trade[] }} data
 * @returns {T}
 */
export function validateScorecard(data) {
  if (data?.schema_version !== 1) throw new Error('scorecard: unsupported schema_version');
  if (!Array.isArray(data.trades) || data.trades.length === 0) {
    throw new Error('scorecard: trades missing or empty');
  }
  for (const t of data.trades) {
    for (const field of ['code', 'name', 'sector']) {
      if (!t?.[field]) throw new Error(`scorecard: trade missing ${field}`);
    }
  }
  return data;
}

/**
 * Scatter-plot points (x = per-resident growth, y = new-business loan rate).
 * @param {Trade[]} trades
 * @param {string[]} tagOrder strongest tag first
 * @returns {{ points: { code: string, name: string, x: number, y: number, tag: string | null,
 *   tags: string[], established: number | null }[], offChart: string[] }}
 */
export function chartPoints(trades, tagOrder) {
  const points = [];
  const offChart = [];
  for (const t of trades) {
    const x = t.growth?.per_resident;
    const y = t.loans?.new?.rate;
    if (x == null || y == null) {
      offChart.push(t.name);
      continue;
    }
    const tag = tagOrder.find((g) => t.tags?.includes(g)) ?? null;
    points.push({
      code: t.code, name: t.name, x, y, tag,
      tags: [...(t.tags ?? [])], established: t.loans?.established?.rate ?? null,
    });
  }
  return { points, offChart };
}

/** @type {Record<string, (t: Trade) => number | string | null | undefined>} */
const SORT_VALUES = {
  name: (t) => t.name,
  new: (t) => t.loans?.new?.rate,
  established: (t) => t.loans?.established?.rate,
  per_resident: (t) => t.growth?.per_resident,
  jobs_per_location: (t) => t.growth?.jobs_per_location?.[1], // 2023 value
  per_1000_per_year: (t) => t.purchases?.per_1000_per_year,
  pay_per_job: (t) => t.growth?.pay_per_job,
  solo_share: (t) => t.solo_share,
};

/**
 * A fraction as a signed percent with one decimal and a real minus sign: -0.0959 -> "−9.6%".
 * @param {number} v
 * @returns {string}
 */
export function signedPct1(v) {
  const r = Number((v * 100).toFixed(1));
  return `${r > 0 ? '+' : r < 0 ? '\u2212' : ''}${Math.abs(r).toFixed(1)}%`;
}

/**
 * Sort trades by a column; blanks always last. Returns a new array.
 * @param {Trade[]} trades
 * @param {string} key
 * @param {Direction} direction
 * @returns {Trade[]}
 */
export function sortTrades(trades, key, direction) {
  const get = SORT_VALUES[key];
  if (!get) throw new Error(`scorecard: unknown sort key ${key}`);
  const sign = direction === 'desc' ? -1 : 1;
  return trades
    .map((t) => ({ t, v: get(t) ?? null }))
    .sort((a, b) => {
      if (a.v === null || b.v === null) return (a.v === null) - (b.v === null);
      const cmp = typeof a.v === 'string' ? a.v.localeCompare(String(b.v)) : a.v - Number(b.v);
      return sign * cmp;
    })
    .map(({ t }) => t);
}

/**
 * CSS-safe slug for a tag name: "Buy, don't start" -> "buy-dont-start".
 * @param {string} tag
 * @returns {string}
 */
export function tagSlug(tag) {
  return tag
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The page's one-sentence headline, computed from the data.
 * @param {{ trades: Trade[] }} data
 * @returns {string}
 */
export function headline({ trades }) {
  const k = trades.filter((t) => t.tags?.includes("Buy, don't start")).length;
  const n = trades.filter((t) => t.loans?.new != null).length;
  return `${k} of ${n} trades with enough loans to compare are tagged “Buy, don't start”: new businesses' loans were written off at least twice as often as established ones.`;
}
