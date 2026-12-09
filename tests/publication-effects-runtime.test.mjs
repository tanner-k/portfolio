import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const component = readFileSync(new URL('../src/components/PublicationEffects.astro', import.meta.url), 'utf8');
const source = component.match(/<script>([\s\S]+)<\/script>/)[1];
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

function publication({ reduced = false } = {}) {
  const animations = [], frames = new Map(), observed = new Set();
  let frameId = 0, intersection;
  const eventTarget = () => {
    const events = new Map();
    return {
      addEventListener: (name, callback) => events.set(name, callback),
      emit: (name, event) => events.get(name)?.(event),
    };
  };
  const element = (hidden = false) => ({
    hidden,
    animate() {
      const deferred = Promise.withResolvers();
      const animation = {
        element: this,
        finished: deferred.promise,
        cancelled: false,
        cancel() { this.cancelled = true; deferred.reject(new Error('cancelled')); },
      };
      animations.push(animation);
      return animation;
    },
  });
  const front = element(), back = element(true), entry = element();
  const properties = new Map();
  const image = {
    style: { setProperty: (name, value) => properties.set(name, value) },
    getBoundingClientRect: () => ({ top: 150, height: 200 }),
  };
  const faces = new Map([['[data-postcard-front]', front], ['[data-postcard-back]', back]]);
  const attributes = new Map([['aria-expanded', 'false']]);
  const button = {
    ...eventTarget(), hidden: true,
    closest: () => ({ querySelector: selector => faces.get(selector) }),
    getAttribute: name => attributes.get(name),
    setAttribute: (name, value) => attributes.set(name, value),
  };
  const elements = new Map([
    ['[data-publication-parallax]', [image]],
    ['[data-publication-reveal]', [entry]],
    ['[data-postcard-toggle]', [button]],
  ]);
  const media = { ...eventTarget(), matches: reduced };
  class IntersectionObserver {
    constructor(callback) { intersection = callback; }
    observe(target) { observed.add(target); }
    unobserve(target) { observed.delete(target); }
  }
  const window = { ...eventTarget(), IntersectionObserver };
  vm.runInNewContext(code, {
    document: { body: { dataset: { publication: 'about' } }, querySelectorAll: selector => elements.get(selector) ?? [] },
    window, IntersectionObserver, innerHeight: 800,
    matchMedia: () => media,
    requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
  });
  return {
    front, back, button, entry, animations, observed, properties, frames, window,
    click: () => button.emit('click'),
    reveal: () => intersection([{ target: entry, isIntersecting: true }]),
    tick: () => {
      const callbacks = [...frames.values()]; frames.clear();
      callbacks.forEach(callback => callback());
    },
    reduce: value => { media.matches = value; media.emit('change'); },
  };
}

test('postcard control reveals the back and restores the front with matching accessible state', () => {
  const page = publication();
  assert.equal(page.button.hidden, false);
  assert.equal(page.front.hidden, false);
  assert.equal(page.back.hidden, true);
  page.click();
  assert.equal(page.button.getAttribute('aria-expanded'), 'true');
  assert.equal(page.front.hidden, true);
  assert.equal(page.back.hidden, false);
  assert.equal(page.animations.at(-1).element, page.back);
  page.click();
  assert.equal(page.button.getAttribute('aria-expanded'), 'false');
  assert.equal(page.front.hidden, false);
  assert.equal(page.back.hidden, true);
  assert.equal(page.animations.at(-1).element, page.front);
});

test('initial reduced motion keeps postcard actions available without reveal or image motion', () => {
  const page = publication({ reduced: true });
  page.reveal();
  page.click();
  page.window.emit('scroll');
  page.window.emit('resize');
  page.tick();
  assert.equal(page.animations.length, 0);
  assert.equal(page.frames.size, 0);
  assert.equal(page.properties.size, 0);
  assert.equal(page.entry.hidden, false);
  assert.equal(page.back.hidden, false);
  assert.equal(page.button.getAttribute('aria-expanded'), 'true');
  assert.equal(page.observed.size, 0);
});

test('enabling reduced motion cancels running effects and resets images even with a queued frame', async () => {
  const page = publication();
  page.reveal();
  page.click();
  page.tick();
  assert.equal(page.animations.length, 2);
  assert.notEqual(page.properties.get('--publication-image-shift'), '0px');
  page.window.emit('scroll');
  assert.equal(page.frames.size, 1);
  page.reduce(true);
  page.tick();
  await Promise.resolve();
  assert.ok(page.animations.every(animation => animation.cancelled));
  assert.equal(page.properties.get('--publication-image-shift'), '0px');
  page.click();
  assert.equal(page.front.hidden, false);
  assert.equal(page.animations.length, 2);
  page.window.emit('scroll');
  assert.equal(page.frames.size, 0);
});
