import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const component = readFileSync(new URL('../src/components/SectionCover.astro', import.meta.url), 'utf8');
const script = component.match(/<script>([\s\S]+)<\/script>/)?.[1];
assert.ok(script, 'The phone needs a live client clock');
const code = ts.transpileModule(script, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

function clockHarness(at) {
  let now = Date.parse(at);
  let id = 0;
  const clock = {};
  const timers = new Map();
  const events = new Map();
  const document = { hidden: false, querySelector: () => clock, addEventListener: (name, fn) => events.set(name, fn) };
  class ClockDate extends Date {
    constructor() { super(now); }
    static now() { return now; }
  }
  vm.runInNewContext(code, {
    Date: ClockDate, Intl, document,
    window: { addEventListener: (name, fn) => events.set(name, fn) },
    setTimeout(fn, delay) { timers.set(++id, { fn, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
  });
  return { clock, timers, events, document, at: value => { now = Date.parse(value); } };
}

test('the phone shows Mountain Time in winter and summer regardless of the viewer time zone', () => {
  assert.equal(clockHarness('2026-12-08T22:41:00Z').clock.textContent, '3:41');
  assert.equal(clockHarness('2026-07-08T22:41:00Z').clock.textContent, '4:41');
  assert.equal(clockHarness('2026-12-09T07:05:00Z').clock.textContent, '12:05');
});

test('the clock refreshes on the minute and after the Mountain daylight-saving jump', () => {
  const h = clockHarness('2026-03-08T08:59:45Z');
  assert.equal(h.clock.textContent, '1:59');
  const timer = [...h.timers.values()][0];
  assert.equal(timer.delay, 15000);
  h.at('2026-03-08T09:00:00Z');
  timer.fn();
  assert.equal(h.clock.textContent, '3:00');
  assert.equal(h.clock.dateTime, '2026-03-08T09:00:00.000Z');
  assert.equal(h.timers.size, 1);
});

test('returning to the page refreshes the clock without duplicate timers', () => {
  const h = clockHarness('2026-12-08T22:41:00Z');
  h.events.get('pagehide')();
  assert.equal(h.timers.size, 0);
  h.at('2026-12-08T23:05:00Z');
  h.events.get('pageshow')();
  assert.equal(h.clock.textContent, '4:05');
  h.at('2026-12-08T23:06:00Z');
  h.events.get('visibilitychange')();
  assert.equal(h.clock.textContent, '4:06');
  assert.equal(h.timers.size, 1);
});
