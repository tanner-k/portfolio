import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stepRunner, stepFootprints, paperBitmapSize, paperScenePoint, growPaperInkBounds } from '../src/lib/paper-motion.mjs';

const standing = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, phase: 0, stride: 0, moving: false };

test('runner trails a moving pointer and settles at the stationary target', () => {
  const target = { x: 200, y: 50 };
  let runner = stepRunner(standing, target, 1 / 60);
  assert.ok(runner.x > 0 && runner.x < target.x / 10);
  assert.ok(runner.y > 0 && runner.y < target.y);
  assert.ok(runner.stride > 0);
  assert.ok(runner.phase > 0);

  for (let frame = 0; frame < 120 && runner.moving; frame++) {
    runner = stepRunner(runner, target, 1 / 60);
  }
  assert.deepEqual(
    [runner.x, runner.y, runner.vx, runner.vy, runner.stride, runner.moving],
    [target.x, target.y, 0, 0, 0, false],
  );
});

test('runner carries its momentum through a reversal and turns as it runs back', () => {
  const forward = stepRunner(standing, { x: 180, y: 0 }, 1 / 12);
  const behind = { x: -120, y: 0 };
  const carriesOn = stepRunner(forward, behind, 1 / 60);
  assert.ok(carriesOn.x > forward.x);
  assert.equal(carriesOn.facing, 1);

  const turned = stepRunner(carriesOn, behind, 1 / 5);
  assert.ok(turned.x < carriesOn.x);
  assert.equal(turned.facing, -1);
});

test('footprints alternate beside the runner path and do not accumulate while stationary', () => {
  const steps = stepFootprints({ distance: 0, side: 1 }, { x: -28, y: -10 }, { x: 14, y: -10 });
  assert.deepEqual(steps.prints, [
    { x: -14, y: -7, angle: 0, side: 1 },
    { x: 0, y: -13, angle: 0, side: -1 },
    { x: 14, y: -7, angle: 0, side: 1 },
  ]);
  const stopped = stepFootprints(steps, { x: 14, y: -10 }, { x: 14, y: -10 });
  assert.deepEqual(stopped, { distance: 0, side: -1, prints: [] });
});

test('footprint spacing is stable across animation frame sizes', () => {
  const expected = stepFootprints({ distance: 0, side: 1 }, { x: 0, y: 0 }, { x: 100, y: 0 });
  let state = { distance: 0, side: 1 };
  const prints = [];
  for (let x = 0; x < 100; x += 5) {
    const result = stepFootprints(state, { x, y: 0 }, { x: x + 5, y: 0 });
    prints.push(...result.prints);
    state = { distance: result.distance, side: result.side };
  }
  assert.deepEqual(prints, expected.prints);
  assert.deepEqual(state, { distance: expected.distance, side: expected.side });
});

test('footprints carry partial steps around turns and point along the new heading', () => {
  const first = stepFootprints({ distance: 0, side: 1 }, { x: 0, y: 0 }, { x: 8, y: 0 });
  assert.equal(first.prints.length, 0);
  const turned = stepFootprints(first, { x: 8, y: 0 }, { x: 8, y: 20 });
  assert.deepEqual(turned.prints, [
    { x: 5, y: 6, angle: Math.PI / 2, side: 1 },
    { x: 11, y: 20, angle: Math.PI / 2, side: -1 },
  ]);
});

test('retained scribble bitmaps stay bounded on large or high-density displays', () => {
  assert.deepEqual(paperBitmapSize(1000, 600, 1), { width: 1000, height: 600, scale: 1 });
  assert.deepEqual(paperBitmapSize(1000, 600, 3), { width: 2000, height: 1200, scale: 2 });
  const large = paperBitmapSize(8000, 5000, 3);
  assert.ok(large.width * large.height <= 8_000_000);
  assert.ok(large.width > 0 && large.height > 0);
  for (const [width, height] of [[128, 20000], [20000, 128]]) {
    const skinny = paperBitmapSize(width, height, 2);
    assert.ok(skinny.width <= 4096 && skinny.height <= 4096);
    assert.ok(skinny.width * skinny.height <= 8_000_000);
  }
});

test('ink remains in the same signed world location across camera and zoom changes', () => {
  const minimum = { x: -200, y: -100 }, logical = { x: -100, y: 0 };
  assert.deepEqual(paperScenePoint({ x: 150, y: 100 }, { left: 100, top: 50 }, 0.5, minimum), logical);
  assert.deepEqual(paperScenePoint({ x: -50, y: 0 }, { left: -100, top: -50 }, 0.5, minimum), logical);
  assert.deepEqual(paperScenePoint({ x: 220, y: 230 }, { left: 20, top: 30 }, 2, minimum), logical);
});

test('ink bounds expand into negative space and reuse the bitmap within existing bounds', () => {
  const first = growPaperInkBounds(undefined, { x: 10, y: 10 }, { x: 20, y: 20 });
  assert.deepEqual(first, { left: 0, top: 0, right: 128, bottom: 128 });
  assert.equal(growPaperInkBounds(first, { x: 20, y: 20 }, { x: 30, y: 30 }), first);
  assert.deepEqual(growPaperInkBounds(first, { x: 20, y: 20 }, { x: -30, y: -10 }), { left: -128, top: -128, right: 128, bottom: 128 });
});
