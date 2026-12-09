import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  arrangeBoardCards,
  boardContentBounds,
  boardPanGeometry,
  boardPositionFromPointer,
  boardScrollAfterGeometryChange,
  clampBoardPosition,
  findReadingAnchorIndex,
  readBoardPositions,
  writeBoardPositions,
} from '../src/lib/board-layout.mjs';

test('stacks differently sized cards in two independent columns below the header', () => {
  // A tall card on the right (the Projects phone) must not push the next left card down.
  assert.deepEqual(
    arrangeBoardCards(
      [
        { width: 225, height: 120 },
        { width: 190, height: 400 },
        { width: 240, height: 110 },
        { width: 200, height: 90 },
      ],
      { inset: 25, gap: 20, contentTop: 115 },
    ),
    [{ x: 25, y: 115 }, { x: 285, y: 115 }, { x: 25, y: 255 }, { x: 285, y: 535 }],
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
  const content = { left: 0, top: 0, right: 912, bottom: 470 };
  const { stage, frame, gutter } = boardPanGeometry(viewport, content, 75);

  assert.ok(frame.x >= 200 && stage.width - viewport.width - frame.x >= 200);
  assert.ok(frame.y >= 200 && stage.height - viewport.height - frame.y >= 200);
  assert.equal(gutter.x + content.right * 0.75 / 2 - frame.x, viewport.width / 2);
  assert.equal(gutter.y, frame.y);
});

test('Show all fits and centers the content while leaving the surrounding space pannable', () => {
  const viewport = { width: 717, height: 558 };
  const content = { left: 0, top: 0, right: 912, bottom: 952 };
  const { stage, center, zoom, gutter } = boardPanGeometry(viewport, content, 'fit');

  assert.equal(zoom, 51);
  assert.ok(Math.abs(gutter.x + content.right * zoom / 200 - center.x - viewport.width / 2) < 0.01);
  assert.ok(Math.abs(gutter.y + content.bottom * zoom / 200 - center.y - viewport.height / 2) < 0.01);
  assert.ok(center.x >= 200 && stage.width - viewport.width - center.x >= 200);
  assert.ok(center.y >= 200 && stage.height - viewport.height - center.y >= 200);
});

test('frames translated content at the same fit scale and leaves its right and bottom gutters', () => {
  const viewport = { width: 717, height: 558 };
  const items = [
    { position: { x: 32, y: 32 }, width: 848, height: 230 },
    { position: { x: 458, y: 688 }, width: 412, height: 272 },
  ];
  const initial = boardContentBounds(items);
  const dx = 3_000;
  const dy = 2_000;
  const translated = boardContentBounds(items.map((item) => ({
    ...item,
    position: { x: item.position.x + dx, y: item.position.y + dy },
  })));
  const original = boardPanGeometry(viewport, initial, 'fit', 32);
  const fitted = boardPanGeometry(viewport, translated, 'fit', 32);
  const framed = boardPanGeometry(viewport, translated, 75, 32);
  const originalFrame = boardPanGeometry(viewport, initial, 75, 32).frame;

  assert.equal(fitted.zoom, 53);
  assert.equal(fitted.zoom, original.zoom);
  assert.ok(Math.abs(fitted.center.x - original.center.x - dx * fitted.zoom / 100) < 0.01);
  assert.ok(Math.abs(fitted.center.y - original.center.y - dy * fitted.zoom / 100) < 0.01);
  assert.equal(framed.frame.x - originalFrame.x, dx * 0.75);
  assert.equal(framed.frame.y - originalFrame.y, dy * 0.75);
  assert.ok(fitted.stage.width - viewport.width - fitted.center.x >= 200);
  assert.ok(fitted.stage.height - viewport.height - fitted.center.y >= 200);
});

test('fits a group the same way after it moves into negative board coordinates', () => {
  const viewport = { width: 717, height: 558 };
  const initial = boardPanGeometry(viewport, { left: 32, top: 32, right: 880, bottom: 960 }, 'fit', 32);
  const content = { left: -2968, top: -1968, right: -2120, bottom: -1040 };
  const moved = boardPanGeometry(viewport, content, 'fit', 32);
  const scale = moved.zoom / 100;
  const margins = {
    left: moved.origin.x + content.left * scale - moved.center.x,
    top: moved.origin.y + content.top * scale - moved.center.y,
    right: viewport.width - (moved.origin.x + content.right * scale - moved.center.x),
    bottom: viewport.height - (moved.origin.y + content.bottom * scale - moved.center.y),
  };

  assert.equal(moved.zoom, initial.zoom);
  assert.ok(Object.values(margins).every((margin) => margin >= 32));
  assert.ok(moved.center.x >= 200 && moved.stage.width - viewport.width - moved.center.x >= 200);
  assert.ok(moved.center.y >= 200 && moved.stage.height - viewport.height - moved.center.y >= 200);
});

test('keeps stationary cards in place when the stage expands to the left and top', () => {
  const viewport = { width: 717, height: 558 };
  const before = boardPanGeometry(viewport, { left: 32, top: 32, right: 880, bottom: 960 }, 75, 32);
  const after = boardPanGeometry(viewport, { left: -288, top: -208, right: 880, bottom: 960 }, 75, 32);
  const scrolled = boardScrollAfterGeometryChange(before.frame, before, after);
  const stationary = { x: 32, y: 32 };

  assert.ok(scrolled.x > before.frame.x && scrolled.y > before.frame.y);
  assert.equal(after.origin.x + stationary.x * 0.75 - scrolled.x, before.origin.x + stationary.x * 0.75 - before.frame.x);
  assert.equal(after.origin.y + stationary.y * 0.75 - scrolled.y, before.origin.y + stationary.y * 0.75 - before.frame.y);
});

test('extends the paper around ink without changing card framing or fit zoom', () => {
  const viewport = { width: 717, height: 558 };
  const cards = { left: 32, top: 32, right: 880, bottom: 960 };
  const ink = { left: -1600, top: -1200, right: 2200, bottom: 1800 };
  const clean = boardPanGeometry(viewport, cards, 'fit', 32);
  const marked = boardPanGeometry(viewport, cards, 'fit', 32, ink);

  assert.equal(marked.zoom, clean.zoom);
  for (const target of ['center', 'frame']) {
    for (const axis of ['x', 'y']) {
      const offset = marked[target][axis] - marked.origin[axis];
      const cleanOffset = clean[target][axis] - clean.origin[axis];
      assert.ok(Math.abs(offset - cleanOffset) < 0.01);
    }
  }
  assert.deepEqual(marked.world.minimum, { x: -1632, y: -1232 });
  assert.ok(marked.stage.width > clean.stage.width);
  assert.ok(marked.stage.height > clean.stage.height);
  assert.ok(marked.stage.width - (marked.origin.x + ink.right * marked.zoom / 100) >= marked.gutter.x);
  assert.ok(marked.stage.height - (marked.origin.y + ink.bottom * marked.zoom / 100) >= marked.gutter.y);
});

test('allows rounded negative positions and caps both directions at the recoverable range', () => {
  assert.deepEqual(
    clampBoardPosition({ x: -50.2, y: -190.6 }),
    { x: -50, y: -191 },
  );
  assert.deepEqual(
    clampBoardPosition({ x: 100_000, y: -100_000 }),
    { x: 12_000, y: -12_000 },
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
  const positions = new Map([['projects', { x: 100, y: 400 }], ['about', { x: -12_000, y: -200 }]]);
  assert.deepEqual([...readBoardPositions(writeBoardPositions(positions), new Set(['about', 'projects']))], [...positions]);
});

test('ignores unknown cards and malformed or out-of-range coordinates', () => {
  const raw = JSON.stringify([
    ['valid', { x: 100, y: 200 }],
    ['unknown', { x: 100, y: 200 }],
    ['strings', { x: '100', y: 200 }],
    ['below', { x: -12_001, y: 200 }],
    ['far', { x: 1e6, y: 200 }],
    ['missing', { x: 100 }],
    ['empty', null],
    null,
  ]);
  const known = new Set(['valid', 'strings', 'below', 'far', 'missing', 'empty']);
  assert.deepEqual([...readBoardPositions(raw, known)], [['valid', { x: 100, y: 200 }]]);
  assert.equal(readBoardPositions('{invalid json', known).size, 0);
  assert.equal(readBoardPositions('{"valid":{"x":100,"y":200}}', known).size, 0);
});
