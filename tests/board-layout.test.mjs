import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  arrangeBoardCards,
  boardPanGeometry,
  boardPositionFromPointer,
  clampBoardPosition,
  findReadingAnchorIndex,
  readBoardPositions,
  writeBoardPositions,
} from '../src/lib/board-layout.mjs';

test('places differently sized cards in two columns below the header', () => {
  assert.deepEqual(
    arrangeBoardCards(
      [
        { width: 225, height: 120 },
        { width: 190, height: 160 },
        { width: 240, height: 110 },
      ],
      { inset: 25, gap: 20, contentTop: 115 },
    ),
    [{ x: 25, y: 115 }, { x: 285, y: 115 }, { x: 25, y: 295 }],
  );
});

test('converts viewport pointer coordinates and preserves the grab offset at zoom', () => {
  assert.deepEqual(
    boardPositionFromPointer({ x: 315, y: 235 }, { x: 195, y: 55 }, 0.75, { x: 20, y: 40 }),
    { x: 140, y: 200 },
  );
});

test('surrounding space can pan in both directions on both axes when all cards fit', () => {
  const viewport = { width: 717, height: 558 };
  const content = { width: 912, height: 470 };
  const { stage, frame, gutter } = boardPanGeometry(viewport, content, 75);

  assert.ok(frame.x >= 200 && stage.width - viewport.width - frame.x >= 200);
  assert.ok(frame.y >= 200 && stage.height - viewport.height - frame.y >= 200);
  assert.equal(gutter.x + content.width * 0.75 / 2 - frame.x, viewport.width / 2);
  assert.equal(gutter.y, frame.y);
});

test('Show all fits and centers the content while leaving the surrounding space pannable', () => {
  const viewport = { width: 717, height: 558 };
  const content = { width: 912, height: 952 };
  const { stage, center, zoom, gutter } = boardPanGeometry(viewport, content, 'fit');

  assert.equal(zoom, 51);
  assert.ok(Math.abs(gutter.x + content.width * zoom / 200 - center.x - viewport.width / 2) < 0.01);
  assert.ok(Math.abs(gutter.y + content.height * zoom / 200 - center.y - viewport.height / 2) < 0.01);
  assert.ok(center.x >= 200 && stage.width - viewport.width - center.x >= 200);
  assert.ok(center.y >= 200 && stage.height - viewport.height - center.y >= 200);
});

test('keeps cards under the heading and within the recoverable coordinate range', () => {
  assert.deepEqual(
    clampBoardPosition({ x: -50, y: 190 }, { x: 24, y: 260 }),
    { x: 24, y: 260 },
  );
  assert.deepEqual(
    clampBoardPosition({ x: 100_000, y: 100_000 }, { x: 24, y: 260 }),
    { x: 12_000, y: 12_000 },
  );
});

test('preserves the visible card when the header is horizontally offscreen', () => {
  const viewport = { left: 250, right: 970, top: 0, bottom: 558 };
  const heading = { left: -400, right: 244, top: 24, bottom: 138 };
  const card = { left: 945, right: 1200, top: 505, bottom: 610 };
  assert.equal(findReadingAnchorIndex([heading, card], viewport), 1);
});

test('keeps the heading at the start of the board when it is visible', () => {
  const viewport = { left: 250, right: 970, top: 0, bottom: 558 };
  const heading = { left: 274, right: 910, top: 24, bottom: 138 };
  const card = { left: 500, right: 814, top: 158, bottom: 325 };
  assert.equal(findReadingAnchorIndex([heading, card], viewport), 0);
});

test('round trips known card positions in their stacking order', () => {
  const positions = new Map([['projects', { x: 100, y: 400 }], ['about', { x: 30, y: 200 }]]);
  assert.deepEqual([...readBoardPositions(writeBoardPositions(positions), new Set(['about', 'projects']))], [...positions]);
});

test('ignores unknown cards and malformed or out-of-range coordinates', () => {
  const raw = JSON.stringify([
    ['valid', { x: 100, y: 200 }],
    ['unknown', { x: 100, y: 200 }],
    ['strings', { x: '100', y: 200 }],
    ['negative', { x: -50, y: 200 }],
    ['far', { x: 1e6, y: 200 }],
    ['missing', { x: 100 }],
    ['empty', null],
    null,
  ]);
  const known = new Set(['valid', 'strings', 'negative', 'far', 'missing', 'empty']);
  assert.deepEqual([...readBoardPositions(raw, known)], [['valid', { x: 100, y: 200 }]]);
  assert.equal(readBoardPositions('{invalid json', known).size, 0);
  assert.equal(readBoardPositions('{"valid":{"x":100,"y":200}}', known).size, 0);
});
