import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = new URL('../src/lib/research-runway-geometry.ts', import.meta.url);
function geometry() {
  assert.ok(existsSync(source), 'the runway geometry module exists');
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(source, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, { exports });
  return exports;
}

test('the runway continues smoothly from its tilted foreground into an upright back', () => {
  const { runwayPoint } = geometry();
  const start = runwayPoint(0, 1800);
  assert.equal(start.y, 0);
  assert.equal(start.z, 0);
  assert.equal(start.angle, 60);
  const before = runwayPoint(-0.001, 1800);
  const after = runwayPoint(0.001, 1800);
  assert.ok(Math.abs(before.y - after.y) < 0.002);
  assert.ok(Math.abs(before.z - after.z) < 0.002);
  const bendEnd = 1800 * Math.PI / 3;
  const back = runwayPoint(bendEnd, 1800);
  const further = runwayPoint(bendEnd + 400, 1800);
  assert.ok(Math.abs(back.angle) < 0.000001);
  assert.ok(Math.abs(further.z - back.z) < 0.000001);
  assert.ok(Math.abs(further.y - back.y + 400) < 0.000001);
});

test('increasing runway distance sends content upward and away without reversing panel order', () => {
  const { runwayPoint, runwayPanelPositions } = geometry();
  const positions = runwayPanelPositions([300, 60, 360, 520]);
  assert.equal(positions[0], 0);
  assert.ok(positions.every((value, index) => !index || value > positions[index - 1]));
  const before = runwayPoint(0, 1800);
  const after = runwayPoint(250, 1800);
  assert.ok(after.y < before.y);
  assert.ok(after.z < before.z);
});

test('panel spacing follows measured heights, including late-loading content', () => {
  const { runwayPanelPositions } = geometry();
  const initial = runwayPanelPositions([300, 60, 360, 520]);
  const loaded = runwayPanelPositions([300, 60, 560, 520]);
  assert.equal(initial[1], loaded[1]);
  assert.ok(loaded[2] > initial[2]);
  assert.ok(loaded[3] > initial[3]);
});

test('panels stay front-facing during visible travel and safe across arbitrarily large scroll jumps', () => {
  const { runwayPanelPose } = geometry();
  for (const distance of [-1e8, -12000, 12000, 1e8]) {
    const pose = runwayPanelPose(distance, 1800, 100);
    assert.equal(pose.visible, false);
    assert.ok(Number.isFinite(pose.y) && Number.isFinite(pose.z));
    assert.ok(pose.z < 900);
  }
  const foreground = runwayPanelPose(0, 1800, 100);
  assert.equal(foreground.visible, true);
  assert.ok(foreground.y < 0 && foreground.z > 0);
  for (const distance of [-540, 0, 450, 900, 1350, 1800, 2160]) {
    const pose = runwayPanelPose(distance, 1800, 100);
    assert.equal(pose.visible, true);
    assert.ok(pose.angle >= 0 && pose.angle <= 8, 'visible text and charts stay within eight degrees of front-facing');
  }
});

test('upright panels keep their lower edge above the actual curved sheet throughout travel', () => {
  const { runwayPanelPose, runwayPoint } = geometry();
  for (const radius of [1200, 1800]) {
    for (const height of [350, 540]) {
      for (const distance of [-radius * 0.1, 0, radius * 0.2, radius * 0.5, radius * 0.8, radius * 1.05]) {
        const pose = runwayPanelPose(distance, radius, 120, height);
        const angle = pose.angle * Math.PI / 180;
        const edgeY = pose.y + height / 2 * Math.cos(angle);
        const edgeZ = pose.z + height / 2 * Math.sin(angle);
        let near = -radius * 5;
        let far = radius * 5;
        for (let step = 0; step < 50; step++) {
          const midpoint = (near + far) / 2;
          if (runwayPoint(midpoint, radius).y > edgeY) near = midpoint;
          else far = midpoint;
        }
        const sheet = runwayPoint((near + far) / 2, radius);
        assert.ok(edgeZ - sheet.z >= 24, `${height}px panel at distance ${distance} must clear the sheet beneath its caption`);
      }
    }
  }
});
