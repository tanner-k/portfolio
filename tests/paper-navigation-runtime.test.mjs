import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as helpers from '../src/lib/paper-navigation.mjs';

const component = readFileSync(new URL('../src/components/PaperNavigation.astro', import.meta.url), 'utf8');
const source = component.match(/<script>([\s\S]+)<\/script>/)[1].replace(/^\s*import[^;]+;/, '');
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

function navigationHarness({ native = false, withCard = true, withEntry = false, withRunway = false, reduced = false } = {}) {
  const documentEvents = new Map();
  const windowEvents = new Map();
  const destinations = [];
  const entrances = [];
  const exits = [];
  const main = { animate: frames => entrances.push(frames) };
  const animation = Promise.withResolvers();
  const body = { dataset: {} };
  const card = {
    dataset: {},
    removeAttribute() { delete this.dataset.paperOpening; },
    matches: selector => withRunway && selector === '[data-runway-panel]',
    animate: (frames, options) => { exits.push({ frames, options }); return { finished: animation.promise, cancel() {} }; },
  };
  const anchor = {
    href: 'https://example.test/professional',
    target: '',
    hasAttribute: () => false,
    closest: () => withCard ? card : null,
  };
  class Element { closest() { return anchor; } }
  const window = { addEventListener: (name, listener) => windowEvents.set(name, listener) };
  if (native) Object.assign(window, { onpageswap: null, onpagereveal: null, CSSViewTransitionRule: class {} });
  vm.runInNewContext(code, {
    ...helpers,
    matchMedia: () => ({ matches: reduced }),
    document: { body, addEventListener: (name, listener) => documentEvents.set(name, listener),
      querySelector: selector => selector === 'main' ? main : (withRunway && selector === '[data-runway-panel]' ? {} : null) },
    window,
    location: { href: 'https://example.test/', assign: href => destinations.push(href) },
    sessionStorage: { getItem: () => withEntry ? JSON.stringify({ href: 'https://example.test/', at: Date.now() }) : null, setItem() {}, removeItem() {} },
    performance: { getEntriesByType: () => [{ type: 'navigate' }] },
    Element, HTMLDetailsElement: class {}, setTimeout: () => 1, clearTimeout() {},
  });
  return {
    destinations, entrances, exits, card, body, finish: animation.resolve,
    show: persisted => windowEvents.get('pageshow')({ persisted }),
    click() {
      const event = { target: new Element(), button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
      documentEvents.get('click')(event);
      return event.defaultPrevented;
    },
    swap(url = anchor.href) {
      const finished = Promise.withResolvers();
      let skipped = false;
      windowEvents.get('pageswap')({
        viewTransition: { finished: finished.promise, skipTransition() { skipped = true; } },
        activation: { entry: { url } },
      });
      return { skipped, finish: finished.resolve };
    },
  };
}

function pendingFallback() {
  const fallback = navigationHarness();
  assert.equal(fallback.click(), true);
  return fallback;
}

test('initial pageshow during a fallback exit cannot cancel the requested navigation', async () => {
  const fallback = pendingFallback();
  fallback.show(false);
  fallback.finish();
  await Promise.resolve();
  assert.deepEqual(fallback.destinations, ['https://example.test/professional']);
});

test('BFCache restore clears a fallback exit so it cannot navigate again later', async () => {
  const fallback = pendingFallback();
  fallback.show(true);
  fallback.finish();
  await Promise.resolve();
  assert.deepEqual(fallback.destinations, []);
});

test('skips the native snapshot for an ordinary link', () => {
  const native = navigationHarness({ native: true, withCard: false });
  assert.equal(native.click(), false);
  assert.equal(native.swap().skipped, true);
});

test('keeps the native card snapshot through a trailing-slash redirect and cleans up on finish', async () => {
  const native = navigationHarness({ native: true });
  assert.equal(native.click(), false);
  assert.equal(native.body.dataset.paperLeaving, '');
  assert.equal(native.card.dataset.paperOpening, '');

  const transition = native.swap('https://example.test/professional/');
  assert.equal(transition.skipped, false);
  transition.finish();
  await Promise.resolve();
  assert.deepEqual(native.body.dataset, {});
  assert.deepEqual(native.card.dataset, {});
});

test('a pending card click cannot animate an unrelated native navigation', () => {
  const native = navigationHarness({ native: true });
  native.click();
  assert.equal(native.swap('https://example.test/projects').skipped, true);
  assert.deepEqual(native.card.dataset, {});
});

test('runway entry fades without transforming the fixed scene containing block', () => {
  const runway = navigationHarness({ withEntry: true, withRunway: true });
  assert.equal(runway.entrances.length, 1);
  assert.ok(runway.entrances[0].every(frame => !('transform' in frame)));
  const ordinary = navigationHarness({ withEntry: true });
  assert.ok(ordinary.entrances[0].some(frame => 'transform' in frame));
});


test('a runway card fallback preserves the existing 3D pose and still opens the destination', async () => {
  const runway = navigationHarness({ withRunway: true });
  assert.equal(runway.click(), true);
  assert.equal(runway.exits.length, 1);
  assert.ok(runway.exits[0].frames.every(frame => !('transform' in frame)));
  assert.ok(runway.exits[0].options.duration <= 200);
  runway.finish();
  await Promise.resolve();
  assert.deepEqual(runway.destinations, ['https://example.test/professional']);
});

test('reduced motion leaves both native and fallback runway clicks to the browser', () => {
  for (const native of [false, true]) {
    const runway = navigationHarness({ native, withRunway: true, reduced: true });
    assert.equal(runway.click(), false);
    assert.equal(runway.exits.length, 0);
    assert.deepEqual(runway.card.dataset, {});
  }
});
