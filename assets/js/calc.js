// Pure, testable calculations. No DOM access. Used by the app and by tests/calc.test.mjs.

// OTH is the strongest single candidate outside the named parties (an independent or a minor party);
// FRAG is every remaining vote, which is split across candidates and cannot win a seat.
export const MODEL_PARTIES = ['INC', 'BRS', 'BJP', 'AIMIM', 'TDP', 'OTH'];
const ALL = [...MODEL_PARTIES, 'FRAG', 'NOTA'];

/** Seats won per party for one election year. */
export function seatCounts(results, year) {
  const out = {};
  for (const r of results) if (+r.year === +year) out[r.winner_party] = (out[r.winner_party] || 0) + 1;
  return out;
}

/** Group seats into the four parties the platform tracks plus Others. */
export function seatsMain(counts) {
  const main = ['INC', 'BRS', 'BJP', 'AIMIM'];
  const o = { INC: 0, BRS: 0, BJP: 0, AIMIM: 0, Others: 0 };
  for (const [p, n] of Object.entries(counts)) (main.includes(p) ? (o[p] += n) : (o.Others += n));
  return o;
}

export function median(a) {
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function quantile(a, q) {
  const s = [...a].sort((x, y) => x - y);
  const pos = (s.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

/** Party shares (0–100) for one AC row of results_assembly. OTH = everything except named parties and NOTA. */
export function acShares(r) {
  const t = r.total_votes;
  const v = { INC: r.inc_votes, BRS: r.brs_votes, BJP: r.bjp_votes, AIMIM: r.aimim_votes, TDP: r.tdp_votes };
  const named = v.INC + v.BRS + v.BJP + v.AIMIM + v.TDP;
  const s = {};
  for (const p of ['INC', 'BRS', 'BJP', 'AIMIM', 'TDP']) s[p] = (v[p] / t) * 100;
  s.OTH = ((r.oth_top_votes || 0) / t) * 100;
  s.FRAG = ((t - named - r.nota_votes - (r.oth_top_votes || 0)) / t) * 100;
  s.NOTA = (r.nota_votes / t) * 100;
  return s;
}

/** Statewide shares from AC rows (vote-weighted). */
export function stateShares(rows) {
  const tot = rows.reduce((a, r) => a + r.total_votes, 0);
  const s = Object.fromEntries(ALL.map((p) => [p, 0]));
  for (const r of rows) {
    const a = acShares(r);
    for (const p in s) s[p] += (a[p] * r.total_votes) / tot;
  }
  return s;
}

function winnerOf(sh) {
  let best = null, bv = -Infinity;
  for (const p of MODEL_PARTIES) if (sh[p] > bv) { bv = sh[p]; best = p; }
  return best;
}

/** Apply a statewide change (percentage points) to one AC's shares.
 *  method 'uniform': add the change to every seat. 'proportional': scale by (S+d)/S.
 *  OTH absorbs the net change so shares still sum to the same total. Shares are floored at 0. */
export function applySwing(sh, delta, method, state) {
  const out = { ...sh };
  let net = 0;
  for (const p of ['INC', 'BRS', 'BJP', 'AIMIM', 'TDP']) {
    const d = delta[p] || 0;
    if (!d) continue;
    const before = out[p];
    if (method === 'proportional') out[p] = state[p] > 0 ? before * ((state[p] + d) / state[p]) : before;
    else out[p] = before + d;
    out[p] = Math.max(0, out[p]);
    net += out[p] - before;
  }
  // The net change comes out of (or goes into) the non-winning remainder first, then the top other candidate.
  const fromFrag = Math.min(net, out.FRAG);
  out.FRAG -= fromFrag;
  out.OTH = Math.max(0, out.OTH - (net - fromFrag));
  const sum = ALL.reduce((a, p) => a + out[p], 0);
  for (const p of ALL) out[p] = (out[p] / sum) * 100;
  return out;
}

/** Simulate one scenario over all ACs of a base year.
 *  params: { delta:{INC,BRS,BJP,...} (pts), method, turnout:{ extra:pts of electorate, split:{INC,BRS,BJP,OTH} (sum 100) } } */
export function simulate(rows, params) {
  const state = stateShares(rows);
  const seats = {}, acs = [];
  for (const r of rows) {
    let sh = applySwing(acShares(r), params.delta || {}, params.method || 'uniform', state);
    const t = params.turnout;
    if (t && t.extra) {
      const total = r.total_votes, add = (t.extra / 100) * r.electors;
      const votes = {};
      for (const p of ALL) votes[p] = (sh[p] / 100) * total;
      for (const p of ['INC', 'BRS', 'BJP', 'OTH']) votes[p] = Math.max(0, votes[p] + add * ((t.split?.[p] || 0) / 100));
      const nt = Object.values(votes).reduce((a, b) => a + b, 0);
      for (const p in votes) sh[p] = (votes[p] / nt) * 100;
    }
    const w = winnerOf(sh);
    seats[w] = (seats[w] || 0) + 1;
    const sorted = MODEL_PARTIES.map((p) => sh[p]).sort((a, b) => b - a);
    acs.push({ ac: r.ac, winner: w, margin: sorted[0] - sorted[1], shares: sh });
  }
  return { seats, acs, state: stateShares(rows) };
}

/** Deterministic PRNG so simulations are reproducible. */
export function rng(seed = 2028) {
  let a = seed >>> 0;
  const u = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = () => { let x = 0, y = 0; while (x === 0) x = u(); while (y === 0) y = u(); return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * y); };
  return { u, n };
}

/** Constituency-level deviation from the statewide swing between two elections (SD, pts), per party. */
export function swingDeviation(results, y1, y2, parties = ['INC', 'BRS', 'BJP']) {
  const a = new Map(results.filter((r) => +r.year === +y1).map((r) => [r.ac, r]));
  const bRows = results.filter((r) => +r.year === +y2);
  const s1 = stateShares([...a.values()]), s2 = stateShares(bRows);
  const out = {};
  for (const p of parties) {
    const dev = [];
    for (const r of bRows) {
      const p1 = acShares(a.get(r.ac))[p], p2 = acShares(r)[p];
      if (p1 < 0.5 || p2 < 0.5) continue; // party did not contest (or barely) in one year: alliance seat-sharing
      dev.push(p2 - p1 - (s2[p] - s1[p]));
    }
    const m = dev.reduce((x, y) => x + y, 0) / dev.length;
    out[p] = Math.sqrt(dev.reduce((x, y) => x + (y - m) ** 2, 0) / (dev.length - 1));
  }
  return out;
}

/** Monte Carlo uncertainty around a scenario. sigmaAC: per-party seat-level SD; sigmaState: statewide SD (pts). */
export function monteCarlo(rows, params, sigmaAC, sigmaState = 2, n = 500, seed = 2028) {
  const R = rng(seed), base = rows.map((r) => ({ r, sh: null }));
  const state = stateShares(rows);
  const draws = { INC: [], BRS: [], BJP: [], AIMIM: [], Others: [] };
  const winCount = new Map();
  const det = simulate(rows, params);
  for (let i = 0; i < n; i++) {
    // Statewide error: zero-sum transfers among the three largest parties.
    const e0 = { INC: R.n() * sigmaState, BRS: R.n() * sigmaState, BJP: R.n() * sigmaState * 0.75 };
    const em = (e0.INC + e0.BRS + e0.BJP) / 3;
    const eps = { INC: e0.INC - em, BRS: e0.BRS - em, BJP: e0.BJP - em };
    const seats = { INC: 0, BRS: 0, BJP: 0, AIMIM: 0, Others: 0 };
    det.acs.forEach((a, k) => {
      const sh = { ...a.shares };
      // Seat-level error: zero-sum among INC, BRS and BJP, so minor parties keep their base share.
      const z = { INC: R.n() * (sigmaAC.INC || 0), BRS: R.n() * (sigmaAC.BRS || 0), BJP: R.n() * (sigmaAC.BJP || 0) };
      const zm = (z.INC + z.BRS + z.BJP) / 3;
      let net = 0;
      for (const p of ['INC', 'BRS', 'BJP']) {
        if (sh[p] <= 0) continue; // a party not contesting a seat stays out of it
        const before = sh[p];
        sh[p] = Math.max(0, sh[p] + eps[p] + z[p] - zm);
        net += sh[p] - before;
      }
      const fromFrag = Math.min(net, sh.FRAG); sh.FRAG -= fromFrag; sh.OTH = Math.max(0, sh.OTH - (net - fromFrag));
      const w = winnerOf(sh);
      const key = ['INC', 'BRS', 'BJP', 'AIMIM'].includes(w) ? w : 'Others';
      seats[key]++;
      const m = winCount.get(a.ac) || {}; m[key] = (m[key] || 0) + 1; winCount.set(a.ac, m);
    });
    for (const p in seats) draws[p].push(seats[p]);
  }
  const summary = {};
  for (const p in draws) summary[p] = { median: median(draws[p]), lo: quantile(draws[p], 0.05), hi: quantile(draws[p], 0.95), draws: draws[p] };
  const majority = draws.INC.map((_, i) => Object.keys(draws).find((p) => draws[p][i] >= 60) || 'None');
  const majShare = {};
  for (const m of majority) majShare[m] = (majShare[m] || 0) + 1 / n;
  return { summary, majShare, winCount, n, base: base.length, state };
}

/** Back-test: apply the actual statewide change between y1 and y2 to y1 seats and compare with y2 winners. */
export function backtest(results, y1, y2, method = 'uniform') {
  const r1 = results.filter((r) => +r.year === +y1), r2 = results.filter((r) => +r.year === +y2);
  const s1 = stateShares(r1), s2 = stateShares(r2);
  const delta = {};
  for (const p of ['INC', 'BRS', 'BJP', 'AIMIM', 'TDP']) delta[p] = s2[p] - s1[p];
  const sim = simulate(r1, { delta, method });
  const actual = new Map(r2.map((r) => [r.ac, ['INC', 'BRS', 'BJP', 'AIMIM', 'TDP'].includes(r.winner_party) ? r.winner_party : 'OTH']));
  let correct = 0;
  for (const a of sim.acs) if (actual.get(a.ac) === a.winner) correct++;
  const actualSeats = {};
  for (const v of actual.values()) actualSeats[v] = (actualSeats[v] || 0) + 1;
  const err = {};
  for (const p of MODEL_PARTIES) err[p] = (sim.seats[p] || 0) - (actualSeats[p] || 0);
  return { y1, y2, method, accuracy: correct / r2.length, correct, total: r2.length, predicted: sim.seats, actual: actualSeats, error: err };
}

/** Seat-to-seat transitions between two elections. */
export function transitions(results, y1, y2) {
  const a = new Map(results.filter((r) => +r.year === +y1).map((r) => [r.ac, r.winner_party]));
  const m = {};
  for (const r of results.filter((r) => +r.year === +y2)) {
    const k = `${a.get(r.ac)}→${r.winner_party}`;
    m[k] = (m[k] || 0) + 1;
  }
  return m;
}
