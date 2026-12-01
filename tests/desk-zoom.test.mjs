import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitDeskZoom } from '../src/lib/desk-zoom.mjs';

test('fit uses the limiting axis and leaves a margin around the desk', () => {
  assert.equal(fitDeskZoom(717, 558, 2272, 1728), 28);
  assert.equal(fitDeskZoom(717, 1200, 2272, 1728), 28);
});

test('fit can go below the manual minimum in a short desktop window', () => {
  assert.equal(fitDeskZoom(717, 350, 2272, 1728), 16);
});

test('fit uses the original size when the desk already fits', () => {
  assert.equal(fitDeskZoom(3000, 2300, 2272, 1728), 100);
});
