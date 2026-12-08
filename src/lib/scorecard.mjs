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

const K = Math.SQRT1_2;
/** Label sides to try, in order: unit direction from the dot and the text-anchor to draw with. */
const SIDES = /** @type {const} */ ([
  [1, 0, 'start'], [-1, 0, 'end'], [0, -1, 'middle'], [0, 1, 'middle'],
  [K, -K, 'start'], [-K, -K, 'end'], [K, K, 'start'], [-K, K, 'end'],
]);

/**
 * Pick which dots get a text label. Candidates arrive in priority order; each tries right, left,
 * above, below, then the four diagonals (offset by the dot radius plus a gap) and takes the first
 * side whose box stays in the plot, overlaps no placed label and covers no other point's dot.
 * Width is estimated from character count.
 * @param {{ id: string, x: number, y: number, text: string }[]} items priority order, pixel coords
 * @param {{ fontSize: number, dotRadius: number, plot: { left: number, right: number, top: number, bottom: number } }} opts
 * @returns {{ id: string, x: number, y: number, text: string, anchor: 'start' | 'middle' | 'end' }[]}
 *   placed labels (x = anchor point for text-anchor, y = baseline centre)
 */
export function placeLabels(items, { fontSize, dotRadius, plot }) {
  const CHAR_WIDTH = 0.55; // ponytail: average glyph width; no real font metrics
  const off = dotRadius + 3;
  /** @type {{ left: number, right: number, top: number, bottom: number }[]} */
  const boxes = [];
  const placed = [];
  /** @param {{ left: number, right: number, top: number, bottom: number }} box @param {string} id */
  const legal = (box, id) =>
    box.left >= plot.left && box.right <= plot.right && box.top >= plot.top && box.bottom <= plot.bottom &&
    boxes.every((b) => box.right <= b.left || box.left >= b.right || box.bottom <= b.top || box.top >= b.bottom) &&
    !items.some((o) => o.id !== id && o.x + dotRadius > box.left && o.x - dotRadius < box.right && o.y + dotRadius > box.top && o.y - dotRadius < box.bottom);
  for (const { id, x, y, text } of items) {
    const w = text.length * CHAR_WIDTH * fontSize;
    for (const [dx, dy, anchor] of SIDES) {
      const ax = x + dx * off;
      const cy = y + dy * off + (Math.sign(dy) * fontSize) / 2;
      const left = anchor === 'start' ? ax : anchor === 'end' ? ax - w : ax - w / 2;
      const box = { left, right: left + w, top: cy - fontSize / 2, bottom: cy + fontSize / 2 };
      if (!legal(box, id)) continue;
      boxes.push(box);
      placed.push({ id, x: ax, y: cy, text, anchor });
      break;
    }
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
