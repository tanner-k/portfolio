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
 * @returns {{ points: { code: string, name: string, x: number, y: number, tag: string | null }[], offChart: string[] }}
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
    points.push({ code: t.code, name: t.name, x, y, tag });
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
  solo_share: (t) => t.solo_share,
};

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
 * Pick which dots get a text label. Candidates arrive in priority order; each label sits
 * to the right of its dot and is skipped if it would overlap a placed label, cover another
 * point's dot, or leave the plot.
 * Width is estimated from character count.
 * @param {{ id: string, x: number, y: number, text: string }[]} items priority order, pixel coords
 * @param {{ fontSize: number, dotRadius: number, plot: { left: number, right: number, top: number, bottom: number } }} opts
 * @returns {{ id: string, x: number, y: number, text: string }[]} placed labels (x = text start, y = baseline centre)
 */
export function placeLabels(items, { fontSize, dotRadius, plot }) {
  const CHAR_WIDTH = 0.55; // ponytail: average glyph width; no real font metrics
  const boxes = [];
  const placed = [];
  for (const { id, x, y, text } of items) {
    const left = x + dotRadius + 3;
    const box = { left, right: left + text.length * CHAR_WIDTH * fontSize, top: y - fontSize / 2, bottom: y + fontSize / 2 };
    const inside = box.left >= plot.left && box.right <= plot.right && box.top >= plot.top && box.bottom <= plot.bottom;
    const clear = boxes.every((b) => box.right <= b.left || box.left >= b.right || box.bottom <= b.top || box.top >= b.bottom);
    const covers = items.some((o) => o.id !== id && o.x + dotRadius > box.left && o.x - dotRadius < box.right && o.y + dotRadius > box.top && o.y - dotRadius < box.bottom);
    if (!inside || !clear || covers) continue;
    boxes.push(box);
    placed.push({ id, x: left, y, text });
  }
  return placed;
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
