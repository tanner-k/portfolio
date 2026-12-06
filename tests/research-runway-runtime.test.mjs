import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compile = name => ts.transpileModule(readFileSync(new URL(`../src/lib/${name}.ts`, import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const geometry = {};
vm.runInNewContext(compile('research-runway-geometry'), { exports: geometry });
const controller = compile('research-runway');

function page({ reduced = false, desktop = true, hash = '' } = {}) {
  function events() {
    const listeners = new Map();
    return {
      listeners,
      addEventListener(name, callback, options) {
        if (!listeners.has(name)) listeners.set(name, new Map());
        listeners.get(name).set(callback, options);
      },
      removeEventListener(name, callback) { listeners.get(name)?.delete(callback); },
      emit(name, event = {}) { for (const callback of listeners.get(name)?.keys() ?? []) callback(event); },
    };
  }
  class Element {
    constructor() {
      Object.assign(this, events());
      this.dataset = {};
      this.attributes = new Map();
      this.style = { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } };
    }
    matches() { return false; }
    closest(selector) {
      if (selector === 'a[href]') return this.link ? this : null;
      if (selector === '[data-runway-chapter]') return this.chapterElement ?? this.panel?.chapterElement ?? null;
      return this.panel ?? null;
    }
    querySelector() { return this.childPanel ?? null; }
    querySelectorAll(_selector) { return []; }
    setAttribute(name, value) { this.attributes.set(name, value); }
    removeAttribute(name) { this.attributes.delete(name); }
    hasAttribute(name) { return this.attributes.has(name); }
    focus(options) { this.focused = options; }
  }
  const window = { ...events(), scrollY: 0, innerHeight: 900, innerWidth: 1440, scrollCalls: [],
    getComputedStyle(element) {
      return {
        get translate() { return element.style.transition === 'none' ? '0px 0px 28px' : element.computedTranslate ?? 'none'; },
        get scale() { return element.style.transition === 'none' ? '1.025' : element.computedScale ?? 'none'; },
      };
    },
    scrollTo({ top }) { this.scrollY = top; this.scrollCalls.push(top); } };
  let measurements = 0;
  const panels = [300, 60, 360, 520].map((height, index) => {
    const panel = new Element();
    panel.panel = panel;
    Object.defineProperty(panel, 'offsetHeight', { get() { measurements++; return height; }, set(value) { height = value; } });
    panel.chapterElement = { dataset: { runwayChapter: ['overview', 'layoffs', 'layoffs', 'deere'][index] } };
    panel.getBoundingClientRect = () => ({ top: 200 + index * 400 - window.scrollY });
    return panel;
  });
  const target = new Element();
  target.panel = panels[2];
  const article = new Element();
  article.childPanel = panels[1];
  const link = new Element();
  link.link = true;
  link.panel = panels[0];
  link.href = 'https://example.test/research#finding';
  const toggle = new Element();
  const strips = Array.from({ length: 48 }, () => new Element());
  const stops = ['hero', 'article', 'last'].map(id => {
    const stop = new Element();
    stop.link = true;
    stop.href = `https://example.test/research#${id}`;
    return stop;
  });
  const root = new Element();
  const space = new Element();
  root.querySelectorAll = selector => selector === '[data-runway-panel]' ? panels : selector === '[data-runway-stop]' ? stops : strips;
  root.querySelector = () => toggle;
  root.contains = element => panels.includes(element) || stops.includes(element) || [target, article, link].includes(element);
  const motion = { ...events(), matches: reduced };
  const desktopMedia = { ...events(), matches: desktop };
  const location = { hash, href: 'https://example.test/research', origin: 'https://example.test', pathname: '/research' };
  const history = { calls: [], pushState(_state, _title, value) { location.hash = value; this.calls.push(value); } };
  const frames = new Map();
  let frame = 0;
  let resize;
  const document = { getElementById: id => ({ finding: target, article, hero: panels[0], last: panels[3], 'research-space': space })[id] ?? null };
  const exports = {};
  vm.runInNewContext(controller, {
    exports, require: () => geometry, Element, window, document, location, history, URL,
    matchMedia: query => query.includes('prefers-reduced-motion') ? motion : desktopMedia,
    CSS: { supports: () => true },
    requestAnimationFrame: callback => { frames.set(++frame, callback); return frame; },
    cancelAnimationFrame: id => frames.delete(id),
    ResizeObserver: class { constructor(callback) { resize = callback; } observe() {} disconnect() {} },
  });
  const cleanup = exports.initResearchRunway(root);
  return {
    root, space, toggle, panels, strips, stops, target, article, link, window, motion, desktopMedia, location, history, cleanup, frames,
    measurements: () => measurements,
    resize: () => resize(),
    tick() { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); },
  };
}

test('native scrolling drives a live DOM runway without intercepting wheel or keyboard input', () => {
  const p = page();
  assert.equal(p.root.dataset.runwayActive, 'true');
  assert.equal(p.toggle.hidden, false);
  const before = p.panels[0].style.transform;
  p.window.scrollY = 250;
  p.window.emit('scroll');
  p.tick();
  assert.notEqual(p.panels[0].style.transform, before);
  assert.equal([...p.window.listeners.get('scroll').values()][0].passive, true);
  assert.equal(p.window.listeners.has('wheel'), false);
  p.window.emit('keydown', { key: 'PageDown', preventDefault() { assert.fail('native keyboard scrolling must remain enabled'); } });
  assert.equal(p.window.scrollY, 250);
});

test('star travel follows scroll in both directions, stays bounded and adds no layout reads or idle frames', () => {
  const p = page();
  const reads = p.measurements();
  const travel = () => Number(p.space.style['--star-travel']);
  assert.equal(travel(), 0);
  p.window.scrollY = 600;
  p.window.emit('scroll'); p.tick();
  const down = travel();
  assert.ok(down > 0 && down < 1);
  p.window.scrollY = 300;
  p.window.emit('scroll'); p.tick();
  assert.ok(travel() > 0 && travel() < down);
  for (const [scroll, expected] of [[-50, 0], [100000, 1]]) {
    p.window.scrollY = scroll;
    p.window.emit('scroll'); p.tick();
    assert.equal(travel(), expected);
  }
  assert.equal(p.measurements(), reads);
  assert.equal(p.frames.size, 0);
  p.cleanup();
  assert.equal(p.space.style['--star-travel'], undefined);
});

test('star travel resets in flat, mobile and reduced-motion modes', () => {
  const p = page();
  p.window.scrollY = 600;
  p.window.emit('scroll'); p.tick();
  assert.ok(Number(p.space.style['--star-travel']) > 0);
  p.toggle.emit('click');
  assert.equal(Number(p.space.style['--star-travel']), 0);
  p.toggle.emit('click');
  assert.ok(Number(p.space.style['--star-travel']) > 0);
  p.motion.matches = true; p.motion.emit('change');
  assert.equal(Number(p.space.style['--star-travel']), 0);
  p.motion.matches = false; p.motion.emit('change');
  p.desktopMedia.matches = false; p.desktopMedia.emit('change');
  assert.equal(Number(p.space.style['--star-travel']), 0);
});

test('scrolling down moves a panel upward and away from the viewer', () => {
  const p = page();
  const translation = panel => panel.style.transform.match(/translate3d\(0, ([-.\d]+)px, ([-.\d]+)px\)/).slice(1).map(Number);
  const before = translation(p.panels[0]);
  p.window.scrollY = 250;
  p.window.emit('scroll');
  p.tick();
  const after = translation(p.panels[0]);
  assert.ok(after[0] < before[0], 'scroll down must move the panel upward');
  assert.ok(after[1] < before[1], 'scroll down must move the panel away');
});

test('controls dock only beyond the first-header threshold and reset at Home without measuring', () => {
  const p = page();
  const threshold = Math.min(geometry.runwayPanelPositions([300, 60, 360, 520])[1], p.window.innerHeight * 0.5);
  const reads = p.measurements();
  assert.equal(p.root.dataset.runwayScrolled, 'false');
  for (const [scroll, expected] of [[threshold, 'false'], [threshold + 1, 'true'], [0, 'false']]) {
    p.window.scrollY = scroll;
    p.window.emit('scroll');
    p.tick();
    assert.equal(p.root.dataset.runwayScrolled, expected);
  }
  assert.equal(p.measurements(), reads);
});

test('controls docking follows Flat, 3D, reduced-motion, and mobile mode changes', () => {
  const p = page();
  p.window.scrollY = geometry.runwayPanelPositions([300, 60, 360, 520])[2];
  p.window.emit('scroll');
  p.tick();
  assert.equal(p.root.dataset.runwayScrolled, 'true');
  p.toggle.emit('click');
  assert.equal(p.root.dataset.runwayScrolled, 'false');
  p.toggle.emit('click');
  assert.equal(p.root.dataset.runwayScrolled, 'true');
  p.motion.matches = true;
  p.motion.emit('change');
  assert.equal(p.root.dataset.runwayScrolled, 'false');
  p.motion.matches = false;
  p.motion.emit('change');
  assert.equal(p.root.dataset.runwayScrolled, 'true');
  p.desktopMedia.matches = false;
  p.desktopMedia.emit('change');
  assert.equal(p.root.dataset.runwayScrolled, 'false');
  p.desktopMedia.matches = true;
  p.desktopMedia.emit('change');
  assert.equal(p.root.dataset.runwayScrolled, 'true');
});

test('controls docking recalculates its viewport threshold on resize', () => {
  const p = page();
  p.window.scrollY = 250;
  p.window.emit('scroll');
  p.tick();
  assert.equal(p.root.dataset.runwayScrolled, 'false');
  p.window.innerHeight = 400;
  p.window.emit('resize');
  p.tick();
  assert.equal(p.root.dataset.runwayScrolled, 'true');
  p.window.innerHeight = 900;
  p.window.emit('resize');
  p.tick();
  assert.equal(p.root.dataset.runwayScrolled, 'false');
});

test('3D timeline marks one current milestone without adding history entries on scroll', () => {
  const p = page();
  const positions = geometry.runwayPanelPositions([300, 60, 360, 520]);
  const current = () => p.stops.flatMap((stop, index) => stop.attributes.get('aria-current') === 'location' ? [index] : []);
  assert.deepEqual(current(), [0]);
  for (const [panel, milestone] of [[1, 1], [2, 1], [3, 2], [0, 0]]) {
    p.window.scrollY = positions[panel];
    p.window.emit('scroll');
    p.tick();
    assert.deepEqual(current(), [milestone]);
  }
  assert.equal(p.location.hash, '');
  assert.equal(p.history.calls.length, 0);
});

test('Flat view timeline follows actual document positions and keeps native anchor clicks', () => {
  const p = page({ desktop: false });
  const current = () => p.stops.flatMap((stop, index) => stop.attributes.get('aria-current') === 'location' ? [index] : []);
  assert.deepEqual(current(), [0]);
  for (const [scroll, milestone] of [[870, 1], [1270, 2], [0, 0]]) {
    p.window.scrollY = scroll;
    p.window.emit('scroll');
    p.tick();
    assert.deepEqual(current(), [milestone]);
  }
  p.root.emit('click', { target: p.stops[2], button: 0, preventDefault() { assert.fail('Flat view anchors remain native'); } });
  assert.equal(p.history.calls.length, 0);
});

test('timeline links skip to and focus the target panel, including history navigation', () => {
  const p = page();
  const positions = geometry.runwayPanelPositions([300, 60, 360, 520]);
  let prevented = false;
  p.root.emit('click', { target: p.stops[2], button: 0, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(p.window.scrollY, positions[3]);
  assert.equal(p.panels[3].focused?.preventScroll, true);
  assert.equal(p.stops[2].attributes.get('aria-current'), 'location');
  assert.deepEqual(p.history.calls, ['#last']);
  p.location.hash = '#article';
  p.window.emit('popstate');
  assert.equal(p.window.scrollY, positions[1]);
  assert.equal(p.stops[1].attributes.get('aria-current'), 'location');
  assert.equal(p.history.calls.length, 1);
});

test('continuous sheet color bands travel with chapter boundaries without measuring during scroll', () => {
  const p = page();
  const positions = geometry.runwayPanelPositions([300, 60, 360, 520]);
  const strip = p.strips[10];
  const reads = p.measurements();
  assert.equal(strip.dataset.runwayChapter, 'overview');
  for (const [scroll, chapter] of [[positions[1], 'layoffs'], [positions[3], 'deere'], [0, 'overview']]) {
    p.window.scrollY = scroll;
    p.window.emit('scroll');
    p.tick();
    assert.equal(strip.dataset.runwayChapter, chapter);
  }
  assert.equal(p.measurements(), reads);
});

for (const options of [{ reduced: true }, { desktop: false }]) {
  test(`keeps normal document layout for ${JSON.stringify(options)}`, () => {
    const p = page(options);
    assert.notEqual(p.root.dataset.runwayActive, 'true');
    assert.equal(p.root.style.height, undefined);
    assert.equal(p.root.dataset.runwayScrolled, 'false');
    assert.equal(p.panels[0].style.transform, undefined);
    assert.equal(p.toggle.hidden, true);
  });
}

test('flat view restores content styles and keeps the reader near the current panel', () => {
  const p = page();
  const positions = geometry.runwayPanelPositions([300, 60, 360, 520]);
  p.window.scrollY = positions[2];
  p.toggle.emit('click');
  assert.equal(p.root.dataset.runwayActive, 'false');
  assert.equal(p.panels[2].style.transform, undefined);
  assert.equal(p.panels[2].style.opacity, undefined);
  assert.equal(p.root.style.height, undefined);
  assert.equal(p.window.scrollY, 870);
  p.toggle.emit('click');
  assert.equal(p.root.dataset.runwayActive, 'true');
  assert.equal(p.window.scrollY, positions[2]);
});

test('initial fragments, fragment links, and keyboard focus reach the actual target panels', () => {
  const positions = geometry.runwayPanelPositions([300, 60, 360, 520]);
  const p = page({ hash: '#finding' });
  assert.equal(p.window.scrollY, positions[2]);
  p.window.scrollY = 0;
  let prevented = false;
  p.root.emit('click', { target: p.link, button: 0, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(p.location.hash, '#finding');
  assert.equal(p.window.scrollY, positions[2]);
  assert.equal(p.panels[2].focused.preventScroll, true);
  p.window.scrollY = 10000;
  p.root.emit('focusin', { target: p.link });
  assert.equal(p.window.scrollY, 0);
  p.location.hash = '#article';
  p.window.emit('hashchange');
  assert.equal(p.window.scrollY, positions[1]);
});

test('returning to 3D keeps the current reading position after scrolling away from a fragment', () => {
  const positions = geometry.runwayPanelPositions([300, 60, 360, 520]);
  const p = page({ hash: '#finding' });
  p.window.scrollY = positions[3];
  p.toggle.emit('click');
  p.toggle.emit('click');
  assert.equal(p.window.scrollY, positions[3]);
});

test('section index links focus the visible panel inside a display-contents article', () => {
  const p = page();
  p.link.href = 'https://example.test/research#article';
  p.root.emit('click', { target: p.link, button: 0, preventDefault() {} });
  assert.equal(p.location.hash, '#article');
  assert.equal(p.window.scrollY, geometry.runwayPanelPositions([300, 60, 360, 520])[1]);
  assert.equal(p.article.focused, undefined);
  assert.equal(p.panels[1].attributes.get('tabindex'), '-1');
  assert.equal(p.panels[1].focused?.preventScroll, true);
});

for (const offset of [-80, 80]) {
  test(`content resizing preserves the current panel and its ${offset}px reading offset`, () => {
    const p = page();
    const before = geometry.runwayPanelPositions([300, 60, 360, 520]);
    p.window.scrollY = before[2] + offset;
    p.panels.forEach(panel => { panel.offsetHeight *= 1.7; });
    p.resize();
    p.tick();
    const after = geometry.runwayPanelPositions(p.panels.map(panel => panel.offsetHeight));
    assert.equal(p.window.scrollY, after[2] + offset);
    const scrollCount = p.window.scrollCalls.length;
    p.resize();
    p.tick();
    assert.equal(p.window.scrollCalls.length, scrollCount, 'unchanged measurements must not scroll the page');
  });
}

test('returning from Flat view measures new sizes without an intermediate runway jump', () => {
  const p = page();
  p.window.scrollY = geometry.runwayPanelPositions([300, 60, 360, 520])[2];
  p.toggle.emit('click');
  p.panels.forEach(panel => { panel.offsetHeight *= 1.7; });
  const before = p.window.scrollCalls.length;
  p.toggle.emit('click');
  assert.equal(p.window.scrollCalls.length, before + 1);
  assert.equal(p.window.scrollY, geometry.runwayPanelPositions(p.panels.map(panel => panel.offsetHeight))[2]);
});

test('pointer focus keeps a distant figure still until its native link click completes', () => {
  const p = page();
  p.link.panel = p.panels[2];
  p.link.href = 'https://example.test/papers/figure.png';
  p.root.emit('pointerdown', { target: p.link });
  p.root.emit('focusin', { target: p.link });
  assert.equal(p.window.scrollCalls.length, 0, 'focusing the clicked figure must not move it beneath the pointer');
  p.window.emit('pointerup');
  p.root.emit('click', { target: p.link, button: 0, preventDefault() { assert.fail('the figure link must retain native navigation'); } });
  assert.equal(p.window.scrollCalls.length, 0);
  p.window.emit('keydown', { key: 'Tab' });
  p.root.emit('focusin', { target: p.link });
  assert.equal(p.window.scrollY, geometry.runwayPanelPositions([300, 60, 360, 520])[2]);
});

test('a press freezes the current hover transition through native click dispatch, then restores it', () => {
  const p = page();
  const panel = p.panels[2];
  p.link.panel = panel;
  p.link.href = 'https://example.test/papers/figure.png';
  panel.computedTranslate = '0px 0px 12px';
  panel.computedScale = '1.011';
  panel.style.transition = 'translate 180ms, scale 180ms';
  const pose = panel.style.transform;
  p.root.emit('pointerdown', { target: p.link });
  assert.equal(panel.style.translate, '0px 0px 12px');
  assert.equal(panel.style.scale, '1.011');
  assert.equal(panel.style.transition, 'none');
  p.root.emit('focusin', { target: p.link });
  assert.equal(p.window.scrollCalls.length, 0);
  p.window.emit('pointerup');
  assert.equal(panel.style.translate, '0px 0px 12px', 'pointerup must keep the hit target pinned until click dispatch');
  p.root.emit('click', { target: p.link, button: 0, preventDefault() { assert.fail('figure navigation remains native'); } });
  assert.equal(panel.style.scale, '1.011');
  p.tick();
  assert.equal(panel.style.translate, undefined);
  assert.equal(panel.style.scale, undefined);
  assert.equal(panel.style.transition, 'translate 180ms, scale 180ms');
  assert.equal(panel.style.transform, pose, 'press handling must not rewrite the runway pose');
});

for (const reset of ['pointercancel', 'keydown', 'cleanup']) {
  test(`${reset} restores pinned hover styles and cancels their release frame`, () => {
    const p = page();
    p.link.panel = p.panels[2];
    p.root.emit('pointerdown', { target: p.link });
    p.window.emit('pointerup');
    assert.equal(p.frames.size, 1);
    if (reset === 'cleanup') p.cleanup();
    else p.window.emit(reset, { key: 'Tab' });
    assert.equal(p.frames.size, 0);
    for (const property of ['translate', 'scale', 'transition']) assert.equal(p.panels[2].style[property], undefined);
  });
}

test('pressing a control outside a panel schedules no hover release work', () => {
  const p = page();
  p.root.emit('pointerdown', { target: p.stops[0] });
  p.window.emit('pointerup');
  assert.equal(p.frames.size, 0);
  assert.ok(p.panels.every(panel => panel.style.translate === undefined && panel.style.scale === undefined));
});

for (const reset of ['pointerup', 'pointercancel', 'keydown']) {
  test(`${reset} clears pointer focus suppression`, () => {
    const p = page();
    p.link.panel = p.panels[2];
    p.root.emit('pointerdown', { target: p.link });
    p.window.emit(reset, { key: 'Tab' });
    p.root.emit('focusin', { target: p.link });
    assert.equal(p.window.scrollY, geometry.runwayPanelPositions([300, 60, 360, 520])[2]);
  });
}

test('content size changes update travel and a live reduced-motion change restores flat layout', () => {
  const p = page();
  const before = Number.parseFloat(p.root.style.height);
  p.panels[2].offsetHeight += 200;
  p.resize();
  p.tick();
  assert.ok(Number.parseFloat(p.root.style.height) > before);
  p.motion.matches = true;
  p.motion.emit('change');
  assert.equal(p.root.dataset.runwayActive, 'false');
  assert.equal(p.panels[2].style.transform, undefined);
  assert.equal(p.toggle.hidden, true);
});

test('the footer follows within one viewport while the final panel remains available', () => {
  const p = page();
  const positions = geometry.runwayPanelPositions([300, 60, 360, 520]);
  const trailingSpace = Number.parseFloat(p.root.style.height) - positions.at(-1);
  assert.ok(trailingSpace > 0 && trailingSpace < p.window.innerHeight, 'the ending must not add empty screens after the last panel');
  p.window.scrollY = positions.at(-1) + trailingSpace;
  p.window.emit('scroll');
  p.tick();
  assert.equal(p.panels.at(-1).style.opacity, '1');
  assert.equal(p.panels.at(-1).style.pointerEvents, 'auto');
  p.location.hash = '#last';
  p.window.emit('hashchange');
  assert.equal(p.window.scrollY, positions.at(-1), 'the final panel can still be reached directly');
});

test('cleanup removes listeners and pending animation work', () => {
  const p = page();
  p.window.emit('scroll');
  p.resize();
  p.cleanup();
  assert.equal(p.frames.size, 0);
  for (const target of [p.root, p.toggle, p.window, p.motion, p.desktopMedia]) {
    assert.ok([...target.listeners.values()].every(callbacks => callbacks.size === 0));
  }
});
