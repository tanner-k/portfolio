import { fitDeskZoom } from './desk-zoom.mjs';

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ left: number, right: number, top: number, bottom: number }} Bounds */
/** @typedef {Size & { position: Point }} PlacedItem */
/** @typedef {{ viewport: Size, origin: Point }} BoardAnchor */

// Bound restored coordinates so a bad storage value cannot create an enormous scroll area.
const maxCoordinate = 12_000;

/** @param {PlacedItem[]} items @returns {Bounds} */
export function boardContentBounds(items) {
  return {
    left: Math.min(...items.map(({ position }) => position.x)),
    top: Math.min(...items.map(({ position }) => position.y)),
    right: Math.max(...items.map(({ position, width }) => position.x + width)),
    bottom: Math.max(...items.map(({ position, height }) => position.y + height)),
  };
}

/**
 * @param {Size} viewport
 * @param {Bounds} content
 * @param {number | 'fit'} requestedZoom
 * @param {number} inset
 * @param {Bounds} sceneBounds
 */
export function boardPanGeometry(viewport, content, requestedZoom, inset = 0, sceneBounds = content) {
  const contentWidth = content.right - content.left;
  const contentHeight = content.bottom - content.top;
  const zoom = requestedZoom === 'fit'
    ? fitDeskZoom(viewport.width, viewport.height, contentWidth, contentHeight)
    : requestedZoom;
  const scale = zoom / 100;
  const width = contentWidth * scale;
  const height = contentHeight * scale;
  const gutter = {
    x: Math.max(384, Math.ceil(viewport.width * 0.75)),
    y: Math.max(384, Math.ceil(viewport.height * 0.75)),
  };
  const minimum = {
    x: Math.min(0, Math.min(content.left, sceneBounds.left) - inset),
    y: Math.min(0, Math.min(content.top, sceneBounds.top) - inset),
  };
  const origin = { x: gutter.x - minimum.x * scale, y: gutter.y - minimum.y * scale };
  const left = origin.x + content.left * scale;
  const top = origin.y + content.top * scale;
  const center = {
    x: left + (width - viewport.width) / 2,
    y: top + (height - viewport.height) / 2,
  };
  const world = {
    minimum,
    width: Math.max(0, Math.max(content.right, sceneBounds.right) + inset) - minimum.x,
    height: Math.max(0, Math.max(content.bottom, sceneBounds.bottom) + inset) - minimum.y,
  };
  return {
    zoom,
    viewport,
    gutter,
    origin,
    center,
    frame: {
      x: width <= viewport.width ? center.x : left - inset * scale,
      y: top - inset * scale,
    },
    world,
    stage: {
      width: Math.ceil(2 * gutter.x + Math.max(viewport.width, world.width * scale)),
      height: Math.ceil(2 * gutter.y + Math.max(viewport.height, world.height * scale)),
    },
  };
}

/** @param {Point} scroll @param {BoardAnchor} previous @param {BoardAnchor} next */
export function boardScrollAfterGeometryChange(scroll, previous, next) {
  return {
    x: scroll.x + next.origin.x - previous.origin.x + (previous.viewport.width - next.viewport.width) / 2,
    y: scroll.y + next.origin.y - previous.origin.y,
  };
}

/**
 * @param {Size[]} cards
 * @param {{ inset: number, gap: number, contentTop: number }} options
 * @returns {Point[]}
 */
export function arrangeBoardCards(cards, { inset, gap, contentTop }) {
  const leftWidth = Math.max(0, ...cards.filter((_, index) => index % 2 === 0).map(({ width }) => width));
  const columnX = [inset, inset + leftWidth + gap];
  const columnY = [contentTop, contentTop];

  // Even cards go left, odd cards right; each column stacks on its own.
  return cards.map(({ height }, index) => {
    const column = index % 2;
    const position = { x: columnX[column], y: columnY[column] };
    columnY[column] += height + gap;
    return position;
  });
}

/**
 * @param {Point} pointer
 * @param {Point} worldOrigin
 * @param {number} scale
 * @param {Point} grabOffset
 * @returns {Point}
 */
export function boardPositionFromPointer(pointer, worldOrigin, scale, grabOffset) {
  return {
    x: (pointer.x - worldOrigin.x) / scale - grabOffset.x,
    y: (pointer.y - worldOrigin.y) / scale - grabOffset.y,
  };
}

/** @param {Point} position @returns {Point} */
export function clampBoardPosition(position) {
  return {
    x: Math.max(-maxCoordinate, Math.min(maxCoordinate, Math.round(position.x))),
    y: Math.max(-maxCoordinate, Math.min(maxCoordinate, Math.round(position.y))),
  };
}

/**
 * @param {Bounds[]} items
 * @param {Bounds} viewport
 */
export function findReadingAnchorIndex(items, viewport) {
  const [header] = items;
  /** @param {Bounds} item */
  const visibleHeight = (item) => Math.min(item.bottom, viewport.bottom) - Math.max(item.top, viewport.top);
  /** @param {Bounds} item */
  const visible = (item) => item.left < viewport.right && item.right > viewport.left && visibleHeight(item) > 0;
  if (visible(header) && visibleHeight(header) >= Math.min(32, header.bottom - header.top)) return 0;

  const x = (viewport.left + viewport.right) / 2;
  const y = (viewport.top + viewport.bottom) / 2;
  let nearest = Infinity;
  let anchorIndex = 0;
  let anchorVisible = false;
  items.forEach((item, index) => {
    const { left, right, top, bottom } = item;
    const itemVisible = visible(item);
    const distance = Math.hypot(Math.max(left - x, x - right, 0), Math.max(top - y, y - bottom, 0));
    if ((itemVisible && !anchorVisible) || (itemVisible === anchorVisible && distance < nearest)) {
      nearest = distance;
      anchorIndex = index;
      anchorVisible = itemVisible;
    }
  });
  return anchorIndex;
}

/** @param {unknown} value */
function isCoordinate(value) {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= maxCoordinate;
}

/**
 * @param {string | null} raw
 * @param {Set<string>} cardIds
 * @returns {Map<string, Point>}
 */
export function readBoardPositions(raw, cardIds) {
  /** @type {Map<string, Point>} */
  const positions = new Map();
  if (!raw) return positions;

  try {
    const entries = JSON.parse(raw);
    if (!Array.isArray(entries)) return positions;

    for (const entry of entries) {
      if (!Array.isArray(entry) || entry.length !== 2) continue;
      const [id, point] = entry;
      if (cardIds.has(id) && isCoordinate(point?.x) && isCoordinate(point?.y)) {
        positions.set(id, { x: point.x, y: point.y });
      }
    }
  } catch {}

  return positions;
}

/** @param {Map<string, Point>} positions */
export function writeBoardPositions(positions) {
  return JSON.stringify([...positions]);
}
