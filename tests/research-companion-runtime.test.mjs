import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const sourcePath = new URL('../src/lib/research-companion.ts', import.meta.url);

function companion({ reduced = false, narrow = false, scrollY = 0, runwayActive = true } = {}) {
  assert.ok(existsSync(sourcePath), 'the companion controller must exist');
  const code = ts.transpileModule(readFileSync(sourcePath, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const eventTarget = () => {
    const listeners = new Map();
    return {
      listeners,
      addEventListener(name, callback, options) {
        if (!listeners.has(name)) listeners.set(name, new Map());
        listeners.get(name).set(callback, options);
      },
      removeEventListener(name, callback) { listeners.get(name)?.delete(callback); },
      emit(name) { [...(listeners.get(name)?.keys() ?? [])].forEach(callback => callback()); },
      listenerCount() { return [...listeners.values()].reduce((sum, callbacks) => sum + callbacks.size, 0); },
    };
  };
  const timers = new Map();
  let now = 0, timerId = 0;
  const setTimeout = (callback, delay) => {
    timers.set(++timerId, { callback, at: now + delay });
    return timerId;
  };
  const clearTimeout = id => timers.delete(id);
  const motion = { ...eventTarget(), matches: reduced };
  const smallScreen = { ...eventTarget(), matches: narrow };
  const matchMedia = query => query.includes('prefers-reduced-motion') ? motion : smallScreen;
  const window = { ...eventTarget(), scrollY, innerHeight: 900, matchMedia, setTimeout, clearTimeout };
  const element = () => ({
    ...eventTarget(), dataset: {}, parentElement: null,
    style: { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } },
    append(child) { child.parentElement = this; },
    before(child) { child.parentElement = this.parentElement; },
  });
  const aside = element(), home = element(), masthead = element(), world = element(), runway = element(), reader = element();
  home.parentElement = reader;
  aside.parentElement = reader;
  runway.dataset.runwayActive = String(runwayActive);
  const document = { ...eventTarget(), hidden: false, querySelector: selector => ({
    '[data-research-companion-home]': home, '.research-masthead': masthead,
    '[data-research-runway]': runway, '.research-runway-world': world,
  })[selector] ?? null };
  const properties = new Map();
  const button = {
    ...eventTarget(), dataset: {},
    style: { setProperty: (name, value) => properties.set(name, value) },
    closest: () => aside,
  };
  let mutation;
  let disconnected = false;
  const geometry = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/lib/research-runway-geometry.ts', import.meta.url), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, { exports: geometry });
  const exports = {};
  vm.runInNewContext(code, { exports, window, document, matchMedia, setTimeout, clearTimeout, require: () => geometry,
    MutationObserver: class { constructor(callback) { mutation = callback; } observe() {} disconnect() { disconnected = true; } },
  });
  const cleanup = exports.initResearchCompanion(button);
  return {
    button, window, document, motion, smallScreen, timers, cleanup, aside, reader, masthead, world,
    mode(value) { runway.dataset.runwayActive = String(value); mutation?.(); },
    disconnected: () => disconnected,
    state: () => button.dataset.state,
    offset: () => Number.parseFloat(properties.get('--raccoon-offset')),
    click: () => button.emit('click'),
    scroll: position => { window.scrollY = position; window.emit('scroll'); },
    reduce: value => { motion.matches = value; motion.emit('change'); },
    narrow: value => { smallScreen.matches = value; smallScreen.emit('change'); },
    hide: value => { document.hidden = value; document.emit('visibilitychange'); },
    tick(duration) {
      const end = now + duration;
      let next;
      while ((next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0]) && next[1].at <= end) {
        now = next[1].at;
        timers.delete(next[0]);
        next[1].callback();
      }
      now = end;
    },
  };
}

test('starts sitting with no motion or scheduled work even at a restored scroll position', () => {
  const page = companion({ scrollY: 900 });
  assert.equal(page.state(), 'idle');
  assert.equal(page.offset(), 0);
  assert.equal(page.timers.size, 0);
  page.scroll(900);
  assert.equal(page.state(), 'idle');
});

test('the companion sits in the 3D world and follows its slope through viewport resizing', () => {
  const page = companion();
  assert.equal(page.aside.parentElement, page.world);
  assert.equal(page.aside.dataset.onSlope, 'true');
  assert.match(page.aside.style.transform, /translate3d.*rotateX/);
  const before = page.aside.style.transform;
  page.window.innerHeight = 600;
  page.window.emit('resize');
  assert.notEqual(page.aside.style.transform, before);
  page.scroll(60);
  assert.equal(page.state(), 'down');
  assert.ok(page.offset() > 0, 'downhill travel follows the plane toward its near edge');
  page.scroll(10);
  assert.equal(page.state(), 'up');
});

test('mode and mobile changes move the same companion between slope, gutter and masthead', () => {
  const page = companion();
  page.mode(false);
  assert.equal(page.aside.parentElement, page.reader);
  assert.equal(page.aside.dataset.onSlope, 'false');
  assert.equal(page.aside.style.transform, undefined);
  page.narrow(true);
  assert.equal(page.aside.parentElement, page.masthead);
  page.mode(true);
  assert.equal(page.aside.parentElement, page.masthead, 'narrow view takes precedence over stale runway state');
  page.narrow(false);
  assert.equal(page.aside.parentElement, page.world);
  page.reduce(true);
  assert.equal(page.aside.parentElement, page.reader);
  page.reduce(false);
  assert.equal(page.aside.parentElement, page.world);
});

test('cleanup disconnects the slope observer and stops later layout updates', () => {
  const page = companion();
  page.cleanup();
  assert.equal(page.disconnected(), true);
  const before = page.aside.style.transform;
  page.window.innerHeight = 500;
  page.window.emit('resize');
  assert.equal(page.aside.style.transform, before);
});

test('actual scroll positions drive both directions through a passive listener', () => {
  const page = companion();
  page.scroll(40);
  assert.equal(page.state(), 'down');
  assert.ok(page.offset() > 0);
  const lowerOffset = page.offset();
  page.scroll(10);
  assert.equal(page.state(), 'up');
  assert.ok(page.offset() < lowerOffset);
  assert.equal([...page.window.listeners.get('scroll').values()][0].passive, true);
  assert.equal(page.window.listeners.has('wheel'), false);
  assert.equal(page.window.listeners.has('keydown'), false);
});

test('ignores tiny position jitter without reversing direction or prolonging the run', () => {
  const page = companion();
  page.scroll(2);
  assert.equal(page.state(), 'idle');
  assert.equal(page.offset(), 0);
  page.scroll(30);
  const offset = page.offset();
  page.tick(100);
  page.scroll(29);
  assert.equal(page.state(), 'down');
  assert.equal(page.offset(), offset);
  page.tick(79);
  assert.equal(page.state(), 'down');
  page.tick(1);
  assert.equal(page.state(), 'idle');
  assert.equal(page.timers.size, 0);
});

test('ongoing scroll resets the quiet delay before returning to the seated pose', () => {
  const page = companion();
  page.scroll(50);
  page.tick(150);
  page.scroll(100);
  page.tick(179);
  assert.equal(page.state(), 'down');
  page.tick(1);
  assert.equal(page.state(), 'idle');
});

test('large Home, End and anchor jumps stay within a small bounded lane', () => {
  const page = companion();
  page.scroll(100000);
  assert.equal(page.state(), 'down');
  assert.ok(page.offset() > 0 && page.offset() <= 22);
  for (let position = 100001; position < 101000; position += 30) page.scroll(position);
  assert.ok(page.offset() <= 22);
  page.scroll(0);
  assert.equal(page.state(), 'up');
  assert.ok(page.offset() >= -22 && page.offset() <= 22);
  for (let position = -30; position > -1000; position -= 30) page.scroll(position);
  assert.ok(page.offset() >= -22);
});

test('one activation hops for 600ms and ignores repeated activations without queuing', () => {
  const page = companion();
  page.click();
  assert.equal(page.state(), 'hop');
  page.tick(400);
  page.click();
  page.tick(199);
  assert.equal(page.state(), 'hop');
  page.tick(1);
  assert.equal(page.state(), 'idle');
  assert.equal(page.timers.size, 0);
  page.click();
  assert.equal(page.state(), 'hop');
});

test('scrolling during a hop preserves the gesture and resumes the latest active direction', () => {
  const page = companion({ scrollY: 100 });
  page.scroll(150);
  page.click();
  page.tick(500);
  page.scroll(120);
  assert.equal(page.state(), 'hop');
  page.tick(100);
  assert.equal(page.state(), 'up');
  page.tick(80);
  assert.equal(page.state(), 'idle');
});

test('a hop ends seated if scrolling stopped during it', () => {
  const page = companion();
  page.scroll(100);
  page.click();
  page.tick(600);
  assert.equal(page.state(), 'idle');
  assert.equal(page.timers.size, 0);
});

for (const stationaryMode of ['reduced', 'narrow']) {
  test(`${stationaryMode} mode stays still and acknowledges activation without a hop`, () => {
    const page = companion({ [stationaryMode]: true });
    page.scroll(1000);
    assert.equal(page.state(), 'idle');
    assert.equal(page.offset(), 0);
    assert.equal(page.timers.size, 0);
    page.click();
    assert.equal(page.state(), 'hello');
    page.scroll(2000);
    assert.equal(page.state(), 'hello');
    assert.equal(page.offset(), 0);
    page.tick(600);
    assert.equal(page.state(), 'idle');
  });
}

test('a live reduced-motion change cancels travel and an active hop', () => {
  const page = companion();
  page.scroll(100);
  page.click();
  page.reduce(true);
  assert.equal(page.state(), 'idle');
  assert.equal(page.offset(), 0);
  assert.equal(page.timers.size, 0);
  page.scroll(1000);
  page.reduce(false);
  page.scroll(1000);
  assert.equal(page.state(), 'idle');
  page.scroll(990);
  assert.equal(page.state(), 'up');
});

test('changing to a narrow viewport stops running and restores normal behavior when widened', () => {
  const page = companion();
  page.scroll(100);
  page.narrow(true);
  assert.equal(page.state(), 'idle');
  assert.equal(page.offset(), 0);
  assert.equal(page.timers.size, 0);
  page.scroll(2000);
  page.narrow(false);
  page.scroll(2000);
  assert.equal(page.state(), 'idle');
  page.scroll(2020);
  assert.equal(page.state(), 'down');
});

test('hidden documents clear work and ignore interaction until visible without replaying scroll', () => {
  const page = companion();
  page.scroll(50);
  page.click();
  page.hide(true);
  assert.equal(page.state(), 'idle');
  assert.equal(page.offset(), 0);
  assert.equal(page.timers.size, 0);
  page.scroll(2000);
  page.click();
  assert.equal(page.state(), 'idle');
  assert.equal(page.timers.size, 0);
  page.hide(false);
  page.scroll(2000);
  assert.equal(page.state(), 'idle');
  page.scroll(1990);
  assert.equal(page.state(), 'up');
});

for (const stop of ['cleanup', 'pagehide']) {
  test(`${stop} clears timers and listeners, and leaves no response to later events`, () => {
    const page = companion();
    page.scroll(100);
    page.click();
    if (stop === 'cleanup') page.cleanup();
    else page.window.emit('pagehide');
    page.cleanup();
    assert.equal(page.state(), 'idle');
    assert.equal(page.offset(), 0);
    assert.equal(page.timers.size, 0);
    for (const target of [page.window, page.document, page.button, page.motion, page.smallScreen]) {
      assert.equal(target.listenerCount(), 0);
    }
    page.click();
    page.scroll(200);
    page.reduce(true);
    page.tick(1000);
    assert.equal(page.state(), 'idle');
    assert.equal(page.timers.size, 0);
  });
}
