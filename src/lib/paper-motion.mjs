const SPRING_RATE = 9;

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {Point & {
 *   vx: number, vy: number, facing: number, phase: number, stride: number, moving: boolean
 * }} Runner */

/**
 * A critically damped spring retains velocity when the target changes.
 * @param {Runner} runner
 * @param {Point} target
 * @param {number} seconds
 * @returns {Runner}
 */
export function stepRunner(runner, target, seconds) {
  const decay = Math.exp(-SPRING_RATE * seconds);
  const offsetX = runner.x - target.x;
  const offsetY = runner.y - target.y;
  const dampingX = (runner.vx + SPRING_RATE * offsetX) * seconds;
  const dampingY = (runner.vy + SPRING_RATE * offsetY) * seconds;
  const x = target.x + (offsetX + dampingX) * decay;
  const y = target.y + (offsetY + dampingY) * decay;
  const vx = (runner.vx - SPRING_RATE * dampingX) * decay;
  const vy = (runner.vy - SPRING_RATE * dampingY) * decay;
  const speed = Math.hypot(vx, vy);
  const facing = Math.abs(vx) < 15 ? runner.facing : Math.sign(vx);

  if (Math.hypot(x - target.x, y - target.y) < 1 && speed < 8) {
    return { ...target, vx: 0, vy: 0, facing, phase: runner.phase, stride: 0, moving: false };
  }

  const stride = Math.min(1, speed / 145);
  const phase = (runner.phase + seconds * (11 + stride * 13)) % (2 * Math.PI);
  return { x, y, vx, vy, facing, phase, stride, moving: true };
}

/**
 * Space alternating prints along distance travelled, independent of frame rate.
 * @param {{ distance: number, side: number }} state
 * @param {Point} start
 * @param {Point} end
 */
export function stepFootprints(state, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  /** @type {{ x: number, y: number, angle: number, side: number }[]} */
  const prints = [];
  if (!length) return { ...state, prints };

  const angle = Math.atan2(dy, dx);
  let side = state.side;
  let distance = 14 - state.distance;
  for (; distance <= length; distance += 14) {
    prints.push({
      x: start.x + dx * distance / length - dy / length * side * 3,
      y: start.y + dy * distance / length + dx / length * side * 3,
      angle,
      side,
    });
    side = -side;
  }
  return { distance: length - (distance - 14), side, prints };
}

/**
 * Bound each retained canvas to eight million pixels and 4096px per axis,
 * at most 2x resolution, including long skinny document drawings.
 * @param {number} width
 * @param {number} height
 * @param {number} pixelRatio
 */
export function paperBitmapSize(width, height, pixelRatio) {
  const scale = Math.min(Math.max(1, pixelRatio), 2, 4096 / Math.max(1, width, height),
    Math.sqrt(8_000_000 / (Math.max(1, width) * Math.max(1, height))));
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)), scale };
}

/**
 * @param {Point} point
 * @param {{ left: number, top: number }} origin
 * @param {number} scale
 * @param {Point} minimum
 */
export function paperScenePoint(point, origin, scale, minimum) {
  return { x: (point.x - origin.left) / scale + minimum.x, y: (point.y - origin.top) / scale + minimum.y };
}

/** @typedef {{ left: number, top: number, right: number, bottom: number }} InkBounds */
/**
 * Expand in small blocks to avoid copying the bitmap for every pointer sample.
 * @param {InkBounds | undefined} bounds
 * @param {Point} start
 * @param {Point} end
 * @returns {InkBounds}
 */
export function growPaperInkBounds(bounds, start, end) {
  const left = Math.floor((Math.min(start.x, end.x) - 4) / 128) * 128;
  const top = Math.floor((Math.min(start.y, end.y) - 4) / 128) * 128;
  const right = Math.ceil((Math.max(start.x, end.x) + 4) / 128) * 128;
  const bottom = Math.ceil((Math.max(start.y, end.y) + 4) / 128) * 128;
  if (!bounds) return { left, top, right, bottom };
  if (left >= bounds.left && top >= bounds.top && right <= bounds.right && bottom <= bounds.bottom) return bounds;
  return { left: Math.min(bounds.left, left), top: Math.min(bounds.top, top), right: Math.max(bounds.right, right), bottom: Math.max(bounds.bottom, bottom) };
}
