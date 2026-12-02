import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as helpers from '../src/lib/paper-navigation.mjs';

const component = readFileSync(new URL('../src/components/PaperNavigation.astro', import.meta.url), 'utf8');
const source = component.match(/<script>([\s\S]+)<\/script>/)[1].replace(/^\s*import[^;]+;/, '');
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

function pendingFallback() {
  const documentEvents = new Map();
  const windowEvents = new Map();
  const destinations = [];
  const animation = Promise.withResolvers();
  const card = { dataset: {}, removeAttribute() {}, animate: () => ({ finished: animation.promise, cancel() {} }) };
  const anchor = { href: 'https://example.test/professional', target: '', hasAttribute: () => false, closest: () => card };
  class Element { closest() { return anchor; } }
  vm.runInNewContext(code, {
    ...helpers,
    matchMedia: () => ({ matches: false }),
    document: { body: { dataset: {} }, addEventListener: (name, listener) => documentEvents.set(name, listener), querySelector: () => null },
    window: { addEventListener: (name, listener) => windowEvents.set(name, listener) },
    location: { href: 'https://example.test/', assign: href => destinations.push(href) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    performance: { getEntriesByType: () => [{ type: 'navigate' }] },
    Element, HTMLDetailsElement: class {}, setTimeout: () => 1, clearTimeout() {},
  });
  const click = { target: new Element(), button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
  documentEvents.get('click')(click);
  assert.equal(click.defaultPrevented, true);
  return { destinations, finish: animation.resolve, show: persisted => windowEvents.get('pageshow')({ persisted }) };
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
