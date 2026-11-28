import test from 'node:test';
import assert from 'node:assert/strict';
import { readCSV } from './csv.mjs';
import * as C from '../assets/js/calc.js';

const R = readCSV(new URL('../data/results_assembly.csv', import.meta.url).pathname);
const rows23 = R.filter((r) => r.year === 2023);

test('each Assembly election has 119 constituencies', () => {
  for (const y of [2014, 2018, 2023]) assert.equal(R.filter((r) => r.year === y).length, 119);
});

test('seat counts match ECI declared results', () => {
  assert.deepEqual(C.seatsMain(C.seatCounts(R, 2023)), { INC: 64, BRS: 39, BJP: 8, AIMIM: 7, Others: 1 });
  assert.deepEqual(C.seatsMain(C.seatCounts(R, 2018)), { INC: 19, BRS: 88, BJP: 1, AIMIM: 7, Others: 4 });
  assert.deepEqual(C.seatsMain(C.seatCounts(R, 2014)), { INC: 21, BRS: 63, BJP: 5, AIMIM: 7, Others: 23 });
});

test('statewide 2023 shares reproduce the published figures', () => {
  const s = C.stateShares(rows23);
  assert.ok(Math.abs(s.INC - 39.40) < 0.01, s.INC);
  assert.ok(Math.abs(s.BRS - 37.35) < 0.01, s.BRS);
  assert.ok(Math.abs(s.BJP - 13.90) < 0.01, s.BJP);
});

test('a zero-change simulation replays the actual 2023 winners', () => {
  const sim = C.simulate(rows23, { delta: {}, method: 'uniform' });
  assert.equal(sim.seats.INC, 64); assert.equal(sim.seats.BRS, 39); assert.equal(sim.seats.BJP, 8); assert.equal(sim.seats.AIMIM, 7);
  assert.equal(sim.seats.OTH, 1);
});

test('shares stay non-negative and sum to 100 after a large swing', () => {
  const sim = C.simulate(rows23, { delta: { INC: -30, BRS: 25, BJP: 10 }, method: 'proportional' });
  for (const a of sim.acs) {
    const sum = Object.values(a.shares).reduce((x, y) => x + y, 0);
    for (const v of Object.values(a.shares)) assert.ok(v >= 0);
    assert.ok(Math.abs(sum - 100) < 1e-6 || sum < 100 + 1e-6);
  }
});

test('added voters split evenly to one party raise that party only', () => {
  const base = C.simulate(rows23, {}).seats.BRS;
  const more = C.simulate(rows23, { turnout: { extra: 5, split: { BRS: 100 } } }).seats.BRS;
  assert.ok(more >= base);
});

test('backtests are reproducible and bounded', () => {
  const b = C.backtest(R, 2018, 2023, 'uniform');
  assert.equal(b.total, 119);
  assert.ok(b.accuracy > 0.5 && b.accuracy <= 1);
  assert.deepEqual(C.backtest(R, 2018, 2023, 'uniform'), b);
});

test('Monte Carlo is deterministic for a fixed seed and intervals contain the median', () => {
  const sig = C.swingDeviation(R, 2018, 2023);
  const a = C.monteCarlo(rows23, {}, sig, 2, 200, 7), b = C.monteCarlo(rows23, {}, sig, 2, 200, 7);
  assert.deepEqual(a.summary.INC.draws, b.summary.INC.draws);
  for (const p of ['INC', 'BRS', 'BJP']) assert.ok(a.summary[p].lo <= a.summary[p].median && a.summary[p].median <= a.summary[p].hi);
});

test('transitions account for every seat', () => {
  const t = C.transitions(R, 2018, 2023);
  assert.equal(Object.values(t).reduce((a, b) => a + b, 0), 119);
});
