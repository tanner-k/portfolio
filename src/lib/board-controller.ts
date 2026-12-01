import {
  arrangeBoardCards,
  boardPositionFromPointer,
  clampBoardPosition,
  readBoardPositions,
  writeBoardPositions,
} from './board-layout.mjs';
import { fitDeskZoom } from './desk-zoom.mjs';

type Point = { x: number; y: number };
type Card = {
  element: HTMLElement;
  move: HTMLButtonElement;
  position: Point;
  width: number;
  height: number;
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
  const status = setting?.querySelector<HTMLElement>('[data-board-status]');

  if (!viewport || !stage || !world || !header || !setting || !toggle || !hint || !zoomControls ||
      !zoomOut || !zoomIn || !zoomReset || !zoomValue || !zoomFit || !resetLayout || !status) return;

  const desktop = matchMedia('(min-width: 55rem) and (hover: hover) and (pointer: fine)');
  const cards = [...world.querySelectorAll<HTMLElement>(':scope > [data-board-card]')].flatMap((element): Card[] => {
    const move = element.querySelector<HTMLButtonElement>('[data-board-move]');
    return move ? [{ element, move, position: { x: 0, y: 0 }, width: 0, height: 0 }] : [];
  });
  const cardIds = new Set(cards.map(({ element }) => element.id));
  const storageKey = `portfolio-board-positions-v1:${viewport.dataset.boardId}`;
  const onDesk = () => document.body.dataset.desk === 'on';
  const wantsDesk = () => desktop.matches && toggle.checked;
  let saved = new Map<string, Point>();
  let zoom = initialZoom;
  let fitWidth = 0;
  let baseWidth = 0;
  let minimum: Point = { x: layoutInset, y: layoutInset };
  let visibleItem = header;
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

  const updateBounds = () => {
    const width = Math.max(baseWidth, ...cards.map(({ position, width }) => position.x + width + layoutInset));
    const height = Math.max(minimum.y, ...cards.map(({ position, height }) => position.y + height)) + layoutInset;
    stage.style.setProperty('--desk-width', `${width}px`);
    stage.style.setProperty('--desk-height', `${height}px`);
  };

  const updateWorldOrigin = () => {
    // Keep the world anchored as a card grows the scroll area during a drag.
    const scaledWidth = Math.max(baseWidth, fitWidth) * zoom / 100;
    stage.style.setProperty('--desk-origin-x', `${Math.max(0, (viewport.clientWidth - scaledWidth) / 2)}px`);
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
    baseWidth = header.offsetWidth + layoutInset * 2;
    minimum = { x: layoutInset, y: header.offsetTop + header.offsetHeight + layoutGap };
    for (const card of cards) {
      card.width = card.element.offsetWidth;
      card.height = card.element.offsetHeight;
    }

    const positions = arrangeBoardCards(cards, { inset: layoutInset, gap: layoutGap, contentTop: minimum.y });
    cards.forEach((card, index) => {
      const preferred = saved.get(card.element.id);
      const position = gesture?.started && gesture.card === card ? card.position : preferred;
      setPosition(card, position ? clampBoardPosition(position, minimum) : positions[index]);
    });
    updateLayers();
    updateBounds();
    updateWorldOrigin();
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

  const applyZoom = (nextZoom: number, showAll = false) => {
    finishPointer(false);
    finishKeyboard();
    const area = viewport.getBoundingClientRect();
    const centerX = area.left + viewport.clientWidth / 2;
    const centerY = area.top + viewport.clientHeight / 2;
    const before = world.getBoundingClientRect();
    const x = showAll ? 0.5 : (centerX - before.left) / before.width;
    const y = showAll ? 0.5 : (centerY - before.top) / before.height;

    zoom = nextZoom;
    fitWidth = showAll ? world.offsetWidth : 0;
    stage.style.setProperty('--desk-scale', String(zoom / 100));
    zoomValue.textContent = `${zoom}%`;
    zoomReset.setAttribute('aria-label', `${zoom}%, reset desk zoom to 100%`);
    zoomOut.setAttribute('aria-disabled', String(zoom <= minZoom));
    zoomIn.setAttribute('aria-disabled', String(zoom >= maxZoom));
    updateWorldOrigin();

    const after = world.getBoundingClientRect();
    viewport.scrollTo({
      left: viewport.scrollLeft + after.left + x * after.width - centerX,
      top: viewport.scrollTop + after.top + y * after.height - centerY,
      behavior: 'instant',
    });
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
    const area = viewport.getBoundingClientRect();
    const { top, bottom } = header.getBoundingClientRect();
    const visibleTop = onDesk() ? area.top : 0;
    if (top >= visibleTop || bottom > visibleTop + 32) {
      visibleItem = header;
      return;
    }
    const x = area.left + area.width / 2;
    const y = visibleTop + (onDesk() ? area.height : window.innerHeight) / 2;
    let nearest = Infinity;
    for (const { element } of cards) {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const distance = Math.hypot(Math.max(left - x, x - right, 0), Math.max(top - y, y - bottom, 0));
      if (distance < nearest) {
        visibleItem = element;
        nearest = distance;
      }
    }
  };

  const updateMode = () => {
    finishPointer(false);
    finishKeyboard();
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
        viewport.scrollTo({ left: 0, top: 0, behavior: 'instant' });
        if (visibleItem === header) showHashTarget();
        else visibleItem.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    } else if (wasDesk) {
      if (visibleItem === header) window.scrollTo(0, 0);
      else visibleItem.scrollIntoView({ block: 'nearest' });
    }
    trackVisibleItem();
  };

  const pointFromEvent = (event: PointerEvent): Point => ({ x: event.clientX, y: event.clientY });
  const worldOrigin = (): Point => {
    const { left, top } = world.getBoundingClientRect();
    return { x: left, y: top };
  };

  const followPointer = (event: PointerEvent, { card, start, origin, grabOffset }: PointerGesture) => {
    if (card) {
      const position = boardPositionFromPointer(pointFromEvent(event), worldOrigin(), zoom / 100, grabOffset);
      setPosition(card, clampBoardPosition(position, minimum));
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

    finishKeyboard();
    if (!control) event.preventDefault();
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
      }, minimum);
      if (position.x === card.position.x && position.y === card.position.y) return;
      setPosition(card, position);
      rememberCard(card);
      updateBounds();
      card.move.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      status.textContent = `Card is ${card.position.x - minimum.x} pixels across and ${card.position.y - minimum.y} pixels down.`;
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
    if (!onDesk()) return;
    finishPointer(false);
    applyZoom(fitDeskZoom(viewport.clientWidth, viewport.clientHeight, world.offsetWidth, world.offsetHeight), true);
  });
  resetLayout.addEventListener('click', () => {
    finishPointer(false);
    finishKeyboard();
    saved.clear();
    persistPositions();
    fitWidth = 0;
    layoutCards();
    viewport.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    status.textContent = 'Board layout restored.';
  });

  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(layoutCards);
    resize.observe(header);
    for (const { element } of cards) resize.observe(element);
  } else {
    world.addEventListener('toggle', layoutCards, true);
  }
  loadSettings();
  updateMode();
}
