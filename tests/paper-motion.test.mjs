import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stepRunner, trailOpacity } from '../src/lib/paper-motion.mjs';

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

test('pencil marks dim and reach zero opacity within half a second', () => {
  const drawnAt = 1000;
  const fresh = trailOpacity(drawnAt, drawnAt);
  const older = trailOpacity(drawnAt, drawnAt + 200);
  assert.ok(fresh > 0 && fresh <= 0.35);
  assert.ok(older > 0 && older < fresh);
  assert.equal(trailOpacity(drawnAt, drawnAt + 500), 0);
  assert.equal(trailOpacity(drawnAt, drawnAt - 15), fresh);
});
