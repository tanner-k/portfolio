const SPRING_RATE = 9;
export const TRAIL_LIFETIME = 430;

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
 * @param {number} drawnAt
 * @param {number} now
 */
export function trailOpacity(drawnAt, now) {
  const age = Math.max(0, now - drawnAt);
  const remaining = Math.max(0, 1 - age / TRAIL_LIFETIME);
  return 0.26 * remaining ** 2;
}
