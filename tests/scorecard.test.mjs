import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { chartPoints, headline, signedPct1, sortTrades, tagSlug, validateScorecard } from '../src/lib/scorecard.mjs';

const trade = (name, over = {}) => ({
  code: name,
  name,
  sector: 's',
  loans: { new: { rate: 0.1 } },
  growth: { per_resident: 0.1, jobs_per_location: [1, 2] },
  tags: [],
  ...over,
});

test('validateScorecard rejects a wrong schema_version', () => {
  assert.throws(() => validateScorecard({ schema_version: 2, trades: [{}] }), /schema_version/);
});

test('validateScorecard rejects empty or missing trades', () => {
  assert.throws(() => validateScorecard({ schema_version: 1, trades: [] }), /scorecard:/);
  assert.throws(() => validateScorecard({ schema_version: 1 }), /scorecard:/);
});

test('validateScorecard rejects a trade missing code, name or sector', () => {
  for (const f of ['code', 'name', 'sector']) {
    const t = trade('a');
    delete t[f];
    assert.throws(() => validateScorecard({ schema_version: 1, trades: [t] }), new RegExp(f));
  }
});

test('validateScorecard accepts and returns the real snapshot', () => {
  const data = JSON.parse(readFileSync(new URL('../src/data/small-business-scorecard.json', import.meta.url)));
  assert.equal(validateScorecard(data), data);
});

test('chartPoints sends null-valued trades to offChart by name', () => {
  const { points, offChart } = chartPoints(
    [trade('A'), trade('B', { loans: { new: null } }), trade('C', { growth: { per_resident: null } })],
    [],
  );
  assert.deepEqual(points.map((p) => [p.code, p.x, p.y]), [['A', 0.1, 0.1]]);
  assert.deepEqual(offChart, ['B', 'C']);
});

test('chartPoints picks the first tag in tagOrder', () => {
  const { points } = chartPoints(
    [trade('A', { tags: ['Growing', "Buy, don't start"] }), trade('B', { tags: ['Other'] })],
    ["Buy, don't start", 'Growing'],
  );
  assert.equal(points[0].tag, "Buy, don't start");
  assert.equal(points[1].tag, null);
});

test('chartPoints carries tags and the established rate', () => {
  const { points } = chartPoints(
    [trade('A', { tags: ['Growing'], loans: { new: { rate: 0.1 }, established: { rate: 0.04 } } }), trade('B', { tags: undefined })],
    [],
  );
  assert.deepEqual(points.map((p) => [p.tags, p.established]), [[['Growing'], 0.04], [[], null]]);
});

test('sortTrades keeps nulls last both ways and does not mutate', () => {
  const ts = [
    trade('A', { solo_share: 0.5 }),
    trade('B', { solo_share: null }),
    trade('C', { solo_share: 0.9 }),
  ];
  const before = [...ts];
  assert.deepEqual(sortTrades(ts, 'solo_share', 'asc').map((t) => t.name), ['A', 'C', 'B']);
  assert.deepEqual(sortTrades(ts, 'solo_share', 'desc').map((t) => t.name), ['C', 'A', 'B']);
  assert.deepEqual(ts, before);
});

test('sortTrades uses the 2023 jobs_per_location and treats [null, null] as blank', () => {
  const ts = [
    trade('A', { growth: { jobs_per_location: [9, 3] } }),
    trade('B', { growth: { jobs_per_location: [null, null] } }),
    trade('C', { growth: { jobs_per_location: [1, 5] } }),
    trade('D', { growth: { jobs_per_location: null } }),
  ];
  assert.deepEqual(sortTrades(ts, 'jobs_per_location', 'asc').map((t) => t.name).slice(0, 2), ['A', 'C']);
  assert.deepEqual(sortTrades(ts, 'jobs_per_location', 'desc').map((t) => t.name).slice(0, 2), ['C', 'A']);
});

test('sortTrades sorts new/established rates and names', () => {
  const ts = [
    trade('b', { loans: { new: { rate: 0.2 }, established: null } }),
    trade('a', { loans: { new: { rate: 0.1 }, established: { rate: 0.3 } } }),
  ];
  assert.deepEqual(sortTrades(ts, 'new', 'desc').map((t) => t.name), ['b', 'a']);
  assert.deepEqual(sortTrades(ts, 'established', 'asc').map((t) => t.name), ['a', 'b']);
  assert.deepEqual(sortTrades(ts, 'name', 'asc').map((t) => t.name), ['a', 'b']);
});

test('sortTrades sorts pay_per_job with blanks last', () => {
  const ts = [
    trade('A', { growth: { pay_per_job: 50000 } }),
    trade('B', { growth: { pay_per_job: null } }),
    trade('C', { growth: { pay_per_job: 60000 } }),
  ];
  assert.deepEqual(sortTrades(ts, 'pay_per_job', 'desc').map((t) => t.name), ['C', 'A', 'B']);
  assert.deepEqual(sortTrades(ts, 'pay_per_job', 'asc').map((t) => t.name), ['A', 'C', 'B']);
});

test('sortTrades puts a trade with purchases: null last, never throws', () => {
  const ts = [
    trade('A', { purchases: null }),
    trade('B', { purchases: { per_1000_per_year: 0 } }),
    trade('C', { purchases: { per_1000_per_year: null } }),
    trade('D', { purchases: { per_1000_per_year: 2 } }),
  ];
  assert.deepEqual(sortTrades(ts, 'per_1000_per_year', 'desc').map((t) => t.name).slice(0, 2), ['D', 'B']);
  assert.deepEqual(sortTrades(ts, 'per_1000_per_year', 'asc').map((t) => t.name).slice(0, 2), ['B', 'D']);
});

test('signedPct1 shows one decimal and a real minus sign', () => {
  assert.equal(signedPct1(-0.0959), '\u22129.6%');
  assert.equal(signedPct1(-0.1004), '\u221210.0%');
  assert.equal(signedPct1(0.04), '+4.0%');
  assert.equal(signedPct1(0), '0.0%');
  assert.equal(signedPct1(-0.00001), '0.0%');
});

test('tagSlug lowercases, drops apostrophes and dashes the rest', () => {
  assert.equal(tagSlug("Buy, don't start"), 'buy-dont-start');
  assert.equal(tagSlug('Often sold'), 'often-sold');
  assert.equal(tagSlug('Growing'), 'growing');
});

test('headline counts Buy, don\'t start trades out of trades with a new/established split', () => {
  const data = {
    trades: [
      trade('a', { tags: ["Buy, don't start"] }),
      trade('b', { tags: [] }),
      trade('c', { loans: { new: null }, tags: ['Growing'] }),
    ],
  };
  assert.equal(
    headline(data),
    "1 of 2 trades with enough loans to compare are tagged “Buy, don't start”: new businesses' loans were written off at least twice as often as established ones.",
  );
});

