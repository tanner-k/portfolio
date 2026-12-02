import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as helpers from '../src/lib/paper-motion.mjs';

const component = readFileSync(new URL('../src/components/PaperCursor.astro', import.meta.url), 'utf8');
const source = component.match(/<script>([\s\S]+)<\/script>/)[1].replace(/^\s*import[^;]+;/, '');
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

class Element {
  events = new Map(); style = {}; dataset = {}; rect = { left: 0, top: 0 };
  addEventListener(name, callback) { this.events.set(name, callback); }
  emit(name, event = {}) { this.events.get(name)?.(event); }
  append(child) { child.parentElement = this; }
  closest() { return this.sidebar ? this : null; }
  getBoundingClientRect() { return this.rect; }
}

// Logical paths stand in for pixels so tests detect accidental clearing and
// connectors across camera/interaction gaps, including bitmap growth copies.
class Canvas extends Element {
  clientWidth = 800; clientHeight = 600;
  bitmapWidth = 300; bitmapHeight = 150; largestBitmap = 45000;
  context = {
    segments: [], fills: [], path: [], transform: [1, 0, 0, 1, 0, 0], offset: [0, 0], rotation: 0, stack: [],
    clearRect() { this.segments = []; this.fills = []; },
    drawImage(source) { this.segments.push(...source.context.segments); this.fills.push(...source.context.fills); },
    beginPath() { this.path = []; },
    moveTo(x, y) { this.path.push([x, y]); },
    lineTo(x, y) { this.path.push([x, y]); },
    stroke() { this.segments.push(this.path); },
    fill() { this.fills.push({ at: [...this.offset], angle: this.rotation, path: this.path }); },
    setTransform(...values) { this.transform = values; },
    save() { this.stack.push({ offset: this.offset, rotation: this.rotation }); },
    restore() { Object.assign(this, this.stack.pop()); },
    translate(x, y) { this.offset = [this.offset[0] + x, this.offset[1] + y]; },
    rotate(angle) { this.rotation += angle; },
    ellipse(...values) { this.path.push(values); },
    scale() {}, quadraticCurveTo() {}, fillRect() {},
  };
  set width(value) { this.bitmapWidth = value; this.largestBitmap = Math.max(this.largestBitmap, value * this.bitmapHeight); this.context.clearRect(); }
  get width() { return this.bitmapWidth; }
  set height(value) { this.bitmapHeight = value; this.largestBitmap = Math.max(this.largestBitmap, value * this.bitmapWidth); this.context.clearRect(); }
  get height() { return this.bitmapHeight; }
  getContext() { return this.context; }
}

function cursor({ initialMode = 'pencil', reduced = false, fine = true, desk = false } = {}) {
  const controls = new Element(), erase = new Element(), window = new Element(), root = new Element();
  const body = new Element(), world = new Element(), layer = new Element();
  body.dataset.desk = desk ? 'on' : 'off';
  const canvas = new Canvas(), ink = new Canvas(), footprints = new Canvas();
  layer.append(ink); layer.append(footprints);
  const canvases = [canvas, ink, footprints], media = new Map(), frames = new Map(), published = [];
  const geometry = { '--desk-scale': '1', '--desk-min-x': '0', '--desk-min-y': '0' };
  window.dispatchEvent = event => { published.push(event); window.emit(event.type, event); };
  let frameId = 0, now = 0, mode = initialMode;
  controls.querySelector = () => ({ value: mode });
  controls.querySelectorAll = () => [];
  const elements = new Map([
    ['[data-paper-cursor]', controls], ['#paper-cursor-status', {}], ['[data-paper-erase]', erase],
    ['[data-paper-cursor-canvas]', canvas], ['[data-paper-ink-canvas]', ink],
    ['[data-paper-footprint-canvas]', footprints],
    ['[data-paper-ink-layer]', layer], ['[data-desk-world]', world],
  ]);
  const document = Object.assign(new Element(), {
    querySelector: name => elements.get(name),
    createElement: () => { const bitmap = new Canvas(); canvases.push(bitmap); return bitmap; },
    body, documentElement: root, hidden: false,
  });
  vm.runInNewContext(code, {
    ...helpers, document, window, devicePixelRatio: 2, Element,
    CustomEvent: class { constructor(type, { detail }) { this.type = type; this.detail = detail; } },
    getComputedStyle: () => ({ getPropertyValue: name => geometry[name] || '' }),
    matchMedia: name => {
      const query = Object.assign(new Element(), { matches: name.includes('any-hover') ? fine : reduced });
      media.set(name, query); return query;
    },
    localStorage: { getItem: () => null, setItem() {} },
    requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
  });
  return {
    canvas, ink, footprints, layer, world, body, canvases, erase, window, root, document, frames, published, geometry,
    tick: (count = 1) => {
      for (let frame = 0; frame < count; frame++) {
        now += 1000 / 60;
        const callbacks = [...frames.values()]; frames.clear();
        for (const callback of callbacks) callback(now);
      }
    },
    move: (x, y, extra = {}) => window.emit('pointermove', { clientX: x, clientY: y, pointerType: 'mouse', buttons: 0, target: new Element(), ...extra }),
    select: next => { mode = next; controls.emit('change'); },
    desk: value => { body.dataset.desk = value ? 'on' : 'off'; window.emit('paper-board-change'); },
    reduce: (value = true) => { const query = media.get('(prefers-reduced-motion: reduce)'); query.matches = value; query.emit('change'); },
  };
}

test('ink persists without an idle loop; interruption events break only the stroke', () => {
  const app = cursor();
  app.move(10, 10); app.move(20, 20);
  const original = [...app.ink.context.segments];
  assert.equal(original.length, 2);
  for (const pause of [() => app.window.emit('blur'), () => app.root.emit('pointerleave'),
    () => app.document.emit('visibilitychange'), () => app.move(50, 50, { pointerType: 'touch' }),
    () => { app.body.rect.top -= 20; app.window.emit('scroll'); }, () => app.window.emit('paper-board-change')]) {
    pause();
    const count = app.ink.context.segments.length;
    app.move(100, 100);
    assert.equal(app.ink.context.segments.length, count);
    assert.deepEqual(app.ink.context.segments.slice(0, 2), original);
    app.move(110, 110);
  }
  assert.equal(app.frames.size, 0);
});

test('desk ink uses signed logical coordinates and survives camera and zoom changes', () => {
  const app = cursor({ desk: true });
  app.world.rect = { left: 100, top: 50 };
  Object.assign(app.geometry, { '--desk-scale': '0.5', '--desk-min-x': '-200', '--desk-min-y': '-100' });
  app.move(150, 100); app.move(160, 110);
  assert.deepEqual(app.ink.context.segments[0], [[-100, 0], [-80, 20]]);
  assert.equal(app.ink.parentElement, app.world);
  assert.equal(app.ink.style.left, 'calc(-128px - var(--desk-min-x, 0px))');
  const original = [...app.ink.context.segments], bounds = app.published.at(-1).detail;
  app.world.rect = { left: 20, top: 30 }; app.geometry['--desk-scale'] = '2';
  app.window.emit('paper-board-change');
  assert.deepEqual(app.ink.context.segments, original);
  assert.deepEqual(app.published.at(-1).detail, bounds);
  app.move(220, 230); app.move(240, 250);
  assert.deepEqual(app.ink.context.segments.at(-2), [[-100, 0], [-90, 10]]);
  assert.equal(app.frames.size, 0);
});

test('dragging and sidebar movement do not draw or bridge new ink', () => {
  const app = cursor({ desk: true });
  app.move(10, 10); app.move(20, 20);
  const sidebar = Object.assign(new Element(), { sidebar: true });
  for (const extra of [{ buttons: 1 }, { target: sidebar }]) {
    app.move(50, 50, extra); app.move(100, 100);
    assert.equal(app.ink.context.segments.length, 2);
  }
  app.move(110, 110);
  assert.deepEqual(app.ink.context.segments.at(-2), [[100, 100], [110, 110]]);
});

test('hidden ink survives desk/document switches and resize; erase clears ink and scene bounds', () => {
  const app = cursor({ desk: true });
  app.move(10, 10); app.move(20, 20);
  const original = [...app.ink.context.segments];
  for (const mode of ['runner', 'off']) {
    app.select(mode);
    assert.equal(app.ink.hidden, true); assert.equal(app.erase.hidden, mode === 'off');
    app.desk(false); assert.equal(app.ink.parentElement, app.layer);
    app.canvas.clientWidth = 1000; app.window.emit('resize');
    app.desk(true); app.select('pencil');
    assert.equal(app.ink.hidden, false);
    assert.deepEqual(app.ink.context.segments, original);
    assert.ok(app.ink.context.transform.every(Number.isFinite));
  }
  app.erase.emit('click');
  assert.equal(app.ink.width, 0); assert.equal(app.ink.hidden, true);
  assert.equal(app.erase.disabled, true); assert.equal(app.published.at(-1).detail, null);
});

test('reduced motion hides retained ink and blocks drawing across layout switches', () => {
  const app = cursor();
  app.move(10, 10); app.move(20, 20);
  const original = [...app.ink.context.segments];
  app.reduce(); app.desk(true); app.move(30, 30); app.move(40, 40);
  assert.equal(app.ink.hidden, true); assert.deepEqual(app.ink.context.segments, original);
  assert.equal(app.frames.size, 0);
  app.reduce(false);
  assert.equal(app.ink.hidden, false); assert.ok(app.ink.context.transform.every(Number.isFinite));
});

for (const [name, options] of [['Off', { initialMode: 'off' }], ['reduced motion', { reduced: true }], ['coarse pointer', { fine: false }]]) {
  test(`initial ${name} does not allocate viewport-sized bitmaps`, () => {
    const app = cursor(options);
    app.window.emit('resize'); app.move(10, 10); app.move(20, 20);
    assert.ok(app.canvases.every(bitmap => bitmap.largestBitmap <= 45000));
    assert.equal(app.frames.size, 0); assert.equal(app.ink.width, 0);
  });
}

test('only drawn ink bounds are allocated; runner animates on a separate canvas', () => {
  const app = cursor({ initialMode: 'off' });
  app.select('pencil'); assert.equal(app.ink.width, 0);
  app.move(10, 10); app.move(20, 20);
  assert.equal(app.ink.width, 256); assert.equal(app.ink.height, 256); assert.equal(app.canvas.width, 0);
  const original = [...app.ink.context.segments];
  app.select('runner'); app.move(100, 100);
  assert.ok(app.canvas.width > 0); assert.equal(app.ink.hidden, true); assert.equal(app.frames.size, 1);
  app.select('pencil');
  assert.equal(app.canvas.width, 0); assert.deepEqual(app.ink.context.segments, original); assert.equal(app.frames.size, 0);
});

test('tall-to-wide extent and viewport changes never allocate an oversized intermediate bitmap', () => {
  const app = cursor({ desk: true });
  app.move(10, 10); app.move(20, 20);
  app.world.rect = { left: 0, top: -20000 };
  app.window.emit('scroll'); app.move(10, 10); app.move(20, 20);
  app.world.rect = { left: -20000, top: 0 };
  app.window.emit('scroll'); app.move(10, 10); app.move(20, 20);
  app.select('runner');
  app.canvas.clientWidth = 100; app.canvas.clientHeight = 10000; app.window.emit('resize');
  app.canvas.clientWidth = 10000; app.canvas.clientHeight = 100; app.window.emit('resize');
  assert.ok(app.canvases.every(bitmap => bitmap.largestBitmap <= 8_000_000));
});

test('runner stamps alternating shoes along its actual logical path and stops stamping at rest', () => {
  const app = cursor({ initialMode: 'runner', desk: true });
  app.world.rect = { left: 100, top: 50 };
  Object.assign(app.geometry, { '--desk-scale': '0.5', '--desk-min-x': '-200', '--desk-min-y': '-100' });
  app.move(300, 200);
  assert.equal(app.footprints.width, 0, 'a target alone leaves no prints');
  app.tick(120);
  assert.equal(app.footprints.parentElement, app.world);
  assert.equal(app.footprints.context.fills.length, 4, 'two footprints, each with toe and heel');
  const steps = app.footprints.context.fills.filter((_, index) => index % 2 === 0);
  assert.deepEqual(steps.map(step => step.at), [[148, 253], [162, 247]]);
  assert.equal(app.frames.size, 0);
  app.move(500, 200); app.tick(1);
  assert.equal(app.footprints.context.fills.length, 4, 'the runner has not yet travelled to its next step');
  app.tick(3);
  assert.ok(app.footprints.context.fills.length > 4);
  assert.ok(app.footprints.context.fills.at(-1).at[0] < 250, 'prints follow the runner, not its distant target');
  app.tick(120);
  const settled = app.footprints.context.fills.length;
  app.tick(600);
  assert.equal(app.footprints.context.fills.length, settled);
  assert.equal(app.frames.size, 0);
});

test('pencil and footsteps retain separate layers and erase only the selected trail', () => {
  const app = cursor({ desk: true });
  app.move(10, 10); app.move(20, 20);
  const pencil = [...app.ink.context.segments];
  app.select('runner'); app.move(200, 100); app.tick(120);
  const prints = [...app.footprints.context.fills];
  assert.ok(prints.length > 0);
  assert.equal(app.erase.textContent, 'Erase footsteps');
  assert.equal(app.footprints.hidden, false);
  assert.deepEqual(app.ink.context.segments, pencil);
  app.select('pencil');
  assert.equal(app.footprints.hidden, true);
  assert.equal(app.erase.textContent, 'Erase scribbles');
  app.erase.emit('click');
  assert.equal(app.ink.width, 0);
  assert.deepEqual(app.footprints.context.fills, prints);
  app.select('runner');
  assert.equal(app.footprints.hidden, false);
  app.erase.emit('click');
  assert.equal(app.footprints.width, 0);
  assert.equal(app.erase.disabled, true);
  assert.equal(app.published.at(-1).detail, null);
});

test('origin-compensating scroll preserves the chase; actual camera movement cancels it', () => {
  const app = cursor({ initialMode: 'runner', desk: true });
  app.move(300, 200); app.tick(5);
  app.geometry['--desk-min-x'] = '-128'; app.world.rect.left = -128;
  app.window.emit('scroll');
  assert.equal(app.frames.size, 1, 'unchanged logical camera must not stop the chase');
  app.tick(120);
  const prints = [...app.footprints.context.fills];
  assert.equal(prints.length, 4, 'runner completed its full 32px catch-up');
  app.move(500, 200); app.tick(1);
  app.world.rect.left -= 0.5; app.window.emit('scroll');
  assert.equal(app.frames.size, 1);
  app.world.rect.left -= 0.5; app.window.emit('scroll');
  assert.equal(app.frames.size, 0, 'small real camera movements accumulate beyond tolerance');
  app.tick(120);
  assert.deepEqual(app.footprints.context.fills, prints);
  app.geometry['--desk-scale'] = '0.5'; app.window.emit('paper-board-change');
  assert.deepEqual(app.footprints.context.fills, prints);
});

test('runner pauses over controls and while dragging without stamping a connector on return', () => {
  const app = cursor({ initialMode: 'runner', desk: true });
  app.move(200, 100); app.tick(120);
  const sidebar = Object.assign(new Element(), { sidebar: true });
  for (const extra of [{ buttons: 1 }, { target: sidebar }]) {
    const before = app.footprints.context.fills.length;
    app.move(300, 100); app.move(400, 100, extra); app.tick(120);
    assert.equal(app.footprints.context.fills.length, before);
    assert.equal(app.frames.size, 0);
    app.move(600, 300); app.tick(120);
    assert.equal(app.footprints.context.fills.length, before + 4, 'restart has only its short catch-up path');
  }
});
