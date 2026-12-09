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
} from './board-layout.mjs';

type Point = { x: number; y: number };
type Bounds = ReturnType<typeof boardContentBounds>;
type PlacedItem = {
  position: Point;
  width: number;
  height: number;
};
type Card = PlacedItem & {
  element: HTMLElement;
  move: HTMLButtonElement;
};
type PointerGesture = {
  id: number;
  start: Point;
  origin: Point;
  card?: Card;
  grabOffset: Point;
  started: boolean;
};

const layoutInset = 32;
const layoutGap = 24;
const initialZoom = 75;
const minZoom = 20;
const maxZoom = 125;
const zoomStep = 25;
const modeKey = 'portfolio-design-study-desk';
const interactive = 'a, button, input, select, textarea, label, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="link"]';
const arrowOffsets = new Map<string, Point>([
  ['ArrowLeft', { x: -1, y: 0 }],
  ['ArrowRight', { x: 1, y: 0 }],
  ['ArrowUp', { x: 0, y: -1 }],
  ['ArrowDown', { x: 0, y: 1 }],
]);

export function setupBoard() {
  const viewport = document.querySelector<HTMLElement>('[data-board-id]');
  const stage = viewport?.querySelector<HTMLElement>('[data-desk-stage]');
  const world = stage?.querySelector<HTMLElement>('[data-desk-world]');
  const header = world?.querySelector<HTMLElement>('[data-board-header]');
  const setting = document.querySelector<HTMLElement>('[data-desk-setting]');
  const toggle = setting?.querySelector<HTMLInputElement>('[data-desk-toggle]');
  const hint = setting?.querySelector<HTMLElement>('[data-desk-hint]');
  const zoomControls = setting?.querySelector<HTMLElement>('[data-desk-zoom]');
  const zoomOut = zoomControls?.querySelector<HTMLButtonElement>('[data-desk-zoom-out]');
  const zoomIn = zoomControls?.querySelector<HTMLButtonElement>('[data-desk-zoom-in]');
  const zoomReset = zoomControls?.querySelector<HTMLButtonElement>('[data-desk-zoom-reset]');
  const zoomValue = zoomReset?.querySelector<HTMLElement>('[data-desk-zoom-value]');
  const zoomFit = zoomControls?.querySelector<HTMLButtonElement>('[data-desk-zoom-fit]');
  const resetLayout = zoomControls?.querySelector<HTMLButtonElement>('[data-board-reset]');
  const status = viewport?.querySelector<HTMLElement>('[data-board-status]');

  if (!viewport || !stage || !world || !header || !setting || !toggle || !hint || !zoomControls ||
      !zoomOut || !zoomIn || !zoomReset || !zoomValue || !zoomFit || !resetLayout || !status) return;

  // Narrow desktop previews still need the desk controls; touch layouts keep normal scrolling.
  const desktop = matchMedia('(min-width: 35rem) and (hover: hover) and (pointer: fine)');
  const cards = [...world.querySelectorAll<HTMLElement>(':scope > [data-board-card]')].flatMap((element): Card[] => {
    const move = element.querySelector<HTMLButtonElement>('[data-board-move]');
    return move ? [{ element, move, position: { x: 0, y: 0 }, width: 0, height: 0 }] : [];
  });
  const sectionCards = cards.filter(({ element }) => element !== header);
  const movableIntro = sectionCards.length !== cards.length;
  const items = [header, ...sectionCards.map(({ element }) => element)];
  const cardIds = new Set(cards.map(({ element }) => element.id));
  const storageKey = `portfolio-board-positions-v1:${viewport.dataset.boardId}`;
  const onDesk = () => document.body.dataset.desk === 'on';
  const wantsDesk = () => desktop.matches && toggle.checked;
  let saved = new Map<string, Point>();
  let zoom = initialZoom;
  let contentBounds = { left: 0, top: 0, right: 0, bottom: 0 };
  let inkBounds: Bounds | undefined;
  let renderedGeometry: ReturnType<typeof boardPanGeometry> | undefined;
  let boardChangePending = false;
  let fixedHeader: PlacedItem | undefined;
  let visibleItem = header;
  let modeInitialized = false;
  let gesture: PointerGesture | undefined;
  let keyboard: { card: Card; before: Map<string, Point> } | undefined;

  stage.style.setProperty('--desk-inset', `${layoutInset}px`);
  stage.style.setProperty('--desk-gap', `${layoutGap}px`);

  const loadSettings = () => {
    try {
      toggle.checked = localStorage.getItem(modeKey) !== 'off';
      saved = readBoardPositions(localStorage.getItem(storageKey), cardIds);
    } catch {}
  };

  const persistPositions = () => {
    try {
      if (saved.size) localStorage.setItem(storageKey, writeBoardPositions(saved));
      else localStorage.removeItem(storageKey);
    } catch {}
  };

  const viewportSize = () => ({ width: viewport.clientWidth, height: viewport.clientHeight });
  const geometryAt = (requestedZoom: number | 'fit') =>
    boardPanGeometry(viewportSize(), contentBounds, requestedZoom, layoutInset, inkBounds);

  const notifyBoardChange = () => {
    if (boardChangePending) return;
    boardChangePending = true;
    queueMicrotask(() => {
      boardChangePending = false;
      window.dispatchEvent(new Event('paper-board-change'));
    });
  };

  const renderStage = (geometry: ReturnType<typeof boardPanGeometry>) => {
    const previous = renderedGeometry;
    const scroll = { x: viewport.scrollLeft, y: viewport.scrollTop };
    renderedGeometry = geometry;
    stage.style.setProperty('--desk-width', `${geometry.world.width}px`);
    stage.style.setProperty('--desk-height', `${geometry.world.height}px`);
    stage.style.setProperty('--desk-min-x', `${geometry.world.minimum.x}px`);
    stage.style.setProperty('--desk-min-y', `${geometry.world.minimum.y}px`);
    stage.style.setProperty('--desk-gutter-x', `${geometry.gutter.x}px`);
    stage.style.setProperty('--desk-gutter-y', `${geometry.gutter.y}px`);
    stage.style.setProperty('--desk-origin-x', `${geometry.origin.x}px`);
    stage.style.setProperty('--desk-origin-y', `${geometry.origin.y}px`);
    stage.style.setProperty('--desk-stage-width', `${geometry.stage.width}px`);
    stage.style.setProperty('--desk-stage-height', `${geometry.stage.height}px`);
    if (previous && (previous.viewport.width !== geometry.viewport.width ||
        previous.origin.x !== geometry.origin.x || previous.origin.y !== geometry.origin.y)) {
      // Expanding on the left or top moves the logical origin within the stage.
      const { x, y } = boardScrollAfterGeometryChange(scroll, previous, geometry);
      viewport.scrollTo({ left: x, top: y, behavior: 'instant' });
    }
  };

  const updateBounds = () => {
    contentBounds = boardContentBounds(fixedHeader ? [fixedHeader, ...cards] : cards);
    renderStage(geometryAt(zoom));
  };

  const frameDesk = () => {
    const { frame } = geometryAt(zoom);
    viewport.scrollTo({ left: frame.x, top: frame.y, behavior: 'instant' });
  };

  const setPosition = (card: Card, position: Point) => {
    card.position = position;
    card.element.style.setProperty('--board-card-x', `${position.x}px`);
    card.element.style.setProperty('--board-card-y', `${position.y}px`);
  };

  const updateLayers = () => {
    const layers = new Map(Array.from(saved.keys(), (id, index) => [id, index + 1]));
    for (const { element } of cards) {
      element.style.setProperty('--board-card-layer', String(layers.get(element.id) ?? 0));
    }
  };

  const layoutCards = () => {
    if (!onDesk()) return;
    const contentTop = layoutInset + header.offsetHeight + layoutGap;
    if (!movableIntro) {
      fixedHeader = {
        position: { x: layoutInset, y: layoutInset },
        width: header.offsetWidth,
        height: header.offsetHeight,
      };
    }
    for (const card of cards) {
      card.width = card.element.offsetWidth;
      card.height = card.element.offsetHeight;
    }

    const positions = arrangeBoardCards(sectionCards, { inset: layoutInset, gap: layoutGap, contentTop });
    if (movableIntro) positions.unshift({ x: layoutInset, y: layoutInset });
    cards.forEach((card, index) => {
      const preferred = saved.get(card.element.id);
      const position = gesture?.started && gesture.card === card ? card.position : preferred;
      setPosition(card, position ? clampBoardPosition(position) : positions[index]);
    });
    updateLayers();
    updateBounds();
    notifyBoardChange();
  };

  const rememberCard = (card: Card) => {
    saved.delete(card.element.id);
    saved.set(card.element.id, card.position);
    updateLayers();
    persistPositions();
  };

  const finishPointer = (commit: boolean) => {
    if (!gesture) return;
    const { id, started, card, origin } = gesture;
    gesture = undefined;
    delete viewport.dataset.panning;
    if (card && started) {
      delete card.element.dataset.lifted;
      if (commit && (card.position.x !== origin.x || card.position.y !== origin.y)) rememberCard(card);
      else layoutCards();
    }
    if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
  };

  const finishKeyboard = (cancel = false) => {
    if (!keyboard) return;
    const { card, before } = keyboard;
    keyboard = undefined;
    card.move.setAttribute('aria-pressed', 'false');
    delete card.element.dataset.lifted;
    if (cancel) {
      saved = before;
      persistPositions();
      layoutCards();
      status.textContent = 'Move undone.';
    }
  };

  const startKeyboard = (card: Card) => {
    if (keyboard?.card === card) return;
    finishKeyboard();
    keyboard = { card, before: new Map(saved) };
    card.move.setAttribute('aria-pressed', 'true');
    card.element.dataset.lifted = 'keyboard';
  };

  const applyZoom = (requestedZoom: number | 'fit') => {
    finishPointer(false);
    finishKeyboard();
    const area = viewport.getBoundingClientRect();
    const centerX = area.left + viewport.clientWidth / 2;
    const centerY = area.top + viewport.clientHeight / 2;
    const before = world.getBoundingClientRect();
    const x = (centerX - before.left) / before.width;
    const y = (centerY - before.top) / before.height;

    const geometry = geometryAt(requestedZoom);
    zoom = geometry.zoom;
    stage.style.setProperty('--desk-scale', String(zoom / 100));
    zoomValue.textContent = `${zoom}%`;
    zoomReset.setAttribute('aria-label', `${zoom}%, reset desk zoom to 100%`);
    zoomOut.setAttribute('aria-disabled', String(zoom <= minZoom));
    zoomIn.setAttribute('aria-disabled', String(zoom >= maxZoom));
    status.textContent = `Desk zoom ${zoom}%.`;
    renderStage(geometry);

    const after = world.getBoundingClientRect();
    viewport.scrollTo({
      left: requestedZoom === 'fit' ? geometry.center.x : viewport.scrollLeft + after.left + x * after.width - centerX,
      top: requestedZoom === 'fit' ? geometry.center.y : viewport.scrollTop + after.top + y * after.height - centerY,
      behavior: 'instant',
    });
    notifyBoardChange();
  };

  const showHashTarget = () => {
    if (!location.hash) return;
    let id: string;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (target && world.contains(target)) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const trackVisibleItem = () => {
    // A media-query change can update CSS before its JavaScript event arrives.
    if (onDesk() !== wantsDesk()) return;
    const { left, right, top, bottom } = viewport.getBoundingClientRect();
    const area = onDesk() ? { left, right, top, bottom } : { left, right, top: 0, bottom: window.innerHeight };
    const index = findReadingAnchorIndex(items.map((item) => item.getBoundingClientRect()), area);
    visibleItem = items[index];
  };

  const updateMode = () => {
    finishPointer(false);
    finishKeyboard();
    const firstLayout = !modeInitialized;
    modeInitialized = true;
    const wasDesk = onDesk();
    const desk = wantsDesk();
    setting.hidden = !desktop.matches;
    zoomControls.hidden = !desk;
    document.body.dataset.desk = desk ? 'on' : 'off';
    viewport.tabIndex = desk ? 0 : -1;
    hint.textContent = desk
      ? 'Drag cards to arrange them or drag empty space to pan.'
      : 'Scroll to move through the portfolio.';
    for (const { move } of cards) move.hidden = !desk;

    if (desk) {
      layoutCards();
      if (!wasDesk) {
        window.scrollTo(0, 0);
        frameDesk();
        if (firstLayout) showHashTarget();
        else {
          const movedIntro = visibleItem === header && movableIntro && saved.has(header.id);
          visibleItem.scrollIntoView({ block: 'nearest', inline: movedIntro ? 'start' : 'nearest' });
        }
      }
    } else if (wasDesk) {
      if (visibleItem === header) window.scrollTo(0, 0);
      else visibleItem.scrollIntoView({ block: 'nearest' });
    }
    trackVisibleItem();
    notifyBoardChange();
  };

  const pointFromEvent = (event: PointerEvent): Point => ({ x: event.clientX, y: event.clientY });
  const worldOrigin = (): Point => {
    const { left, top } = world.getBoundingClientRect();
    const minimum = renderedGeometry?.world.minimum;
    return {
      x: left - (minimum?.x ?? 0) * zoom / 100,
      y: top - (minimum?.y ?? 0) * zoom / 100,
    };
  };

  const followPointer = (event: PointerEvent, { card, start, origin, grabOffset }: PointerGesture) => {
    if (card) {
      const position = boardPositionFromPointer(pointFromEvent(event), worldOrigin(), zoom / 100, grabOffset);
      setPosition(card, clampBoardPosition(position));
      updateBounds();
    } else {
      viewport.scrollTo({
        left: origin.x - (event.clientX - start.x),
        top: origin.y - (event.clientY - start.y),
        behavior: 'instant',
      });
    }
  };

  viewport.addEventListener('pointerdown', (event) => {
    if (!onDesk() || gesture || event.button !== 0 || !event.isPrimary || event.pointerType === 'touch' ||
        !(event.target instanceof Element)) return;
    const target = event.target;
    const cardElement = target.closest('[data-board-card]');
    const card = cards.find(({ element }) => element === cardElement);
    const control = target.closest(interactive);
    if (control && control !== card?.move) return;
    if (!card && target !== viewport && target !== stage && target !== world) return;

    if (!control) {
      finishKeyboard();
      event.preventDefault();
    }
    const start = pointFromEvent(event);
    const origin = card?.position ?? { x: viewport.scrollLeft, y: viewport.scrollTop };
    gesture = {
      id: event.pointerId,
      start,
      origin,
      card,
      grabOffset: card ? boardPositionFromPointer(start, worldOrigin(), zoom / 100, origin) : { x: 0, y: 0 },
      started: false,
    };
  });

  window.addEventListener('pointermove', (event) => {
    if (gesture?.id !== event.pointerId) return;
    if (!(event.buttons & 1)) {
      finishPointer(false);
      return;
    }
    if (!gesture.started) {
      if (Math.hypot(event.clientX - gesture.start.x, event.clientY - gesture.start.y) < 5) return;
      try { viewport.setPointerCapture(event.pointerId); } catch {
        finishPointer(false);
        return;
      }
      finishKeyboard();
      gesture.started = true;
      if (gesture.card) gesture.card.element.dataset.lifted = 'pointer';
      else viewport.dataset.panning = '';
    }
    followPointer(event, gesture);
  });

  window.addEventListener('pointerup', (event) => {
    if (gesture?.id !== event.pointerId) return;
    if (gesture.started) followPointer(event, gesture);
    finishPointer(true);
  });
  for (const type of ['pointercancel', 'lostpointercapture'] as const) {
    window.addEventListener(type, (event) => {
      if (gesture?.id === event.pointerId) finishPointer(false);
    });
  }
  window.addEventListener('blur', () => {
    finishPointer(false);
    finishKeyboard();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && gesture) finishPointer(false);
  });

  for (const card of cards) {
    card.move.addEventListener('click', () => {
      if (keyboard?.card === card) {
        finishKeyboard();
        status.textContent = 'Card placed.';
      } else startKeyboard(card);
    });
    card.move.addEventListener('blur', () => {
      if (keyboard?.card === card) finishKeyboard();
    });
    card.move.addEventListener('keydown', (event) => {
      if (!onDesk() || gesture || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape' && keyboard?.card === card) {
        event.preventDefault();
        finishKeyboard(true);
        return;
      }
      const direction = arrowOffsets.get(event.key);
      if (!direction) return;
      event.preventDefault();
      startKeyboard(card);
      const step = event.shiftKey ? 48 : 12;
      const position = clampBoardPosition({
        x: card.position.x + direction.x * step,
        y: card.position.y + direction.y * step,
      });
      if (position.x === card.position.x && position.y === card.position.y) return;
      setPosition(card, position);
      rememberCard(card);
      updateBounds();
      card.move.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      status.textContent = `Card is ${card.position.x} pixels across and ${card.position.y} pixels down.`;
    });
  }

  toggle.addEventListener('change', () => {
    try { localStorage.setItem(modeKey, toggle.checked ? 'on' : 'off'); } catch {}
    updateMode();
  });
  desktop.addEventListener('change', updateMode);
  viewport.addEventListener('scroll', trackVisibleItem);
  window.addEventListener('scroll', trackVisibleItem);
  window.addEventListener('resize', () => {
    layoutCards();
    trackVisibleItem();
  });
  window.addEventListener('hashchange', () => { if (onDesk()) showHashTarget(); });
  window.addEventListener('paper-ink-bounds', (event) => {
    if (!(event instanceof CustomEvent)) return;
    const bounds = event.detail as Bounds | null;
    if (bounds !== null && (!bounds || ![bounds.left, bounds.top, bounds.right, bounds.bottom].every(Number.isFinite) ||
        bounds.left > bounds.right || bounds.top > bounds.bottom)) return;
    inkBounds = bounds ?? undefined;
    if (onDesk()) renderStage(geometryAt(zoom));
  });
  window.addEventListener('pageshow', () => {
    // Session history can restore the previous switch state after pageshow.
    requestAnimationFrame(() => {
      loadSettings();
      updateMode();
    });
  });

  zoomOut.addEventListener('click', () => {
    if (onDesk() && zoom > minZoom) applyZoom(Math.max(minZoom, zoom - zoomStep));
  });
  zoomIn.addEventListener('click', () => {
    if (onDesk() && zoom < maxZoom) applyZoom(Math.min(maxZoom, Math.max(minZoom, zoom + zoomStep)));
  });
  zoomReset.addEventListener('click', () => {
    if (onDesk() && zoom !== 100) applyZoom(100);
  });
  zoomFit.addEventListener('click', () => {
    if (onDesk()) applyZoom('fit');
  });
  resetLayout.addEventListener('click', () => {
    finishPointer(false);
    finishKeyboard();
    saved.clear();
    persistPositions();
    layoutCards();
    frameDesk();
    status.textContent = 'Board layout restored.';
  });

  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(layoutCards);
    resize.observe(viewport);
    resize.observe(header);
    for (const { element } of cards) resize.observe(element);
  } else {
    world.addEventListener('toggle', layoutCards, true);
  }
  loadSettings();
  updateMode();
}
