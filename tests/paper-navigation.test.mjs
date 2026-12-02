import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isPaperNavigation, isSamePaperDestination } from '../src/lib/paper-navigation.mjs';

const current = 'https://example.com/portfolio/about';
const click = { defaultPrevented: false, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
const link = (href, overrides = {}) => ({ href, target: '', hasAttribute: () => false, ...overrides });

test('card navigation supports base paths and cross-page deep links', () => {
  assert.equal(isPaperNavigation(click, link('/portfolio/professional'), current), true);
  assert.equal(isPaperNavigation(click, link('/portfolio/about/details#role-heading'), current), true);
  assert.equal(isPaperNavigation(click, link('/portfolio/read.html'), current), true);
});

test('modified clicks and browser link actions retain their native behavior', () => {
  for (const modifier of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey', 'defaultPrevented']) {
    assert.equal(isPaperNavigation({ ...click, [modifier]: true }, link('/portfolio/professional'), current), false);
  }
  assert.equal(isPaperNavigation({ ...click, button: 1 }, link('/portfolio/professional'), current), false);
  for (const target of ['_blank', '_parent', '_top', 'other-tab']) {
    assert.equal(isPaperNavigation(click, link('/portfolio/professional', { target }), current), false);
  }
  assert.equal(isPaperNavigation(click, link('/portfolio/professional', { hasAttribute: () => true }), current), false);
});

test('same-page anchors, external destinations, email and files bypass motion', () => {
  for (const href of ['#background', current, `${current}#role-heading`, 'https://elsewhere.example/work',
    'mailto:tanner@example.com', '/portfolio/papers/research.pdf', '/portfolio/photo.png']) {
    assert.equal(isPaperNavigation(click, link(href), current), false, href);
  }
});

test('fallback entrance follows a directory-index slash redirect without losing the destination', () => {
  assert.equal(isSamePaperDestination('https://example.com/portfolio/about', 'https://example.com/portfolio/about/'), true);
  assert.equal(isSamePaperDestination('https://example.com/portfolio/about/?mode=read#role', 'https://example.com/portfolio/about?mode=read#role'), true);
  for (const href of ['https://elsewhere.example/portfolio/about/', 'http://example.com/portfolio/about/',
    'https://example.com/portfolio/about/?other=1', 'https://example.com/portfolio/about/#role',
    'https://example.com/portfolio/professional/', 'invalid']) {
    assert.equal(isSamePaperDestination('https://example.com/portfolio/about', href), false, href);
  }
});
