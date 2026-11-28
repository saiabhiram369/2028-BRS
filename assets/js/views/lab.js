import { DATA, fmt, icon, esc, pc, mainOf, evBadge } from '../core.js';
import { acMap, mapShell, wireMapControls, histogram } from '../charts.js';
import * as C from '../calc.js';

const S = { base: 2023, method: 'uniform', INC: 0, BRS: 0, BJP: 0, extra: 0, sINC: 34, sBRS: 33, sBJP: 23, sigma: 2, n: 500 };

export function render(view) {
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Statistical scenario laboratory</div><h1 class="h1">Statistical Laboratory</h1>
    <p class="lede">Explore hypothetical, aggregate "what if" changes to a past result. Every output here is a <b>simulation, not a prediction</b>: no opinion poll is used and no probability of a 2028 outcome is claimed.</p></div>
    <div class="tools no-print"><button class="iconbtn" id="reset">${icon('locate')} Reset to actual result</button></div></header>
  <div class="callout sim" style="margin-bottom:16px">${evBadge('Statistical simulation')} Changes are applied to the base election's constituency results. Uniform swing adds the same points in every seat; proportional swing scales each seat by the party's statewide change. The shares lost or gained come first from votes that cannot win (minor candidates), then from the strongest other candidate.</div>
  <section class="grid" style="grid-template-columns:360px minmax(0,1fr);align-items:start" id="lab-grid">
    <div class="card"><h3>Assumptions</h3>
      <div class="toggles" style="margin:10px 0"><label>Base election <select class="sel" id="l-base"><option>2023</option><option>2018</option></select></label></div>
      <div class="seg" id="l-method" style="margin-bottom:10px"><button type="button" data-m="uniform">Uniform swing</button><button type="button" data-m="proportional">Proportional</button></div>
      <h4 style="margin:12px 0 0;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em">Statewide change in vote share (pts)</h4>
      ${['INC', 'BRS', 'BJP'].map((p) => `<div class="ctrl"><label for="l-${p}">${p}</label><input type="range" id="l-${p}" min="-15" max="15" step="0.5"><output id="o-${p}"></output></div>`).join('')}
      <h4 style="margin:14px 0 0;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em">Alternative turnout</h4>
      <div class="ctrl"><label for="l-extra">Change in turnout</label><input type="range" id="l-extra" min="-10" max="10" step="0.5"><output id="o-extra"></output></div>
      <div id="split" style="display:none"><p class="note" style="margin:0">How the added or lost voters divide (must total 100%; remainder goes to others):</p>
      ${['INC', 'BRS', 'BJP'].map((p) => `<div class="ctrl"><label for="l-s${p}">${p}</label><input type="range" id="l-s${p}" min="0" max="100" step="1"><output id="o-s${p}"></output></div>`).join('')}</div>
      <h4 style="margin:14px 0 0;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em">Uncertainty</h4>
      <div class="ctrl"><label for="l-sigma">Statewide error (SD, pts)</label><input type="range" id="l-sigma" min="0" max="5" step="0.5"><output id="o-sigma"></output></div>
      <p class="note">Seat-level error uses the observed spread of constituency swings around the statewide swing in the previous pair of elections (<span id="sig"></span>). ${S.n} reproducible draws (seed 2028).</p>
    </div>
    <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
      <div class="grid g2">
        <div class="card"><div class="card-head"><div><h3>Simulated seats</h3><p class="sub" id="l-state"></p></div>${evBadge('Statistical simulation')}</div><div id="seats"></div></div>
        <div class="card"><div class="card-head"><div><h3>Uncertainty range</h3><p class="sub">Median and 90% interval across draws</p></div></div><div id="mc"></div><p class="note" id="maj"></p></div>
      </div>
      <div class="grid g2">
        <div class="card" id="labmap"><div class="card-head"><div><h3>Simulated winners</h3><p class="sub">Seats that change hands are outlined in gold</p></div></div>${mapShell('lmap', { tabs: false })}</div>
        <div class="card"><div class="card-head"><div><h3>Simulated margins</h3><p class="sub">Distribution of winning margins (pts)</p></div></div><div class="chart" id="lmargins"></div><div id="flips"></div></div>
      </div>
    </div>
  </section>
  <section class="grid g2" style="margin-top:16px">
    <div class="card"><div class="card-head"><div><h2>Model validation</h2><p class="sub">Back-tests: apply the actual statewide change between two elections to the earlier result, then compare with what happened</p></div></div><div id="bt"></div>
      <p class="note">Uniform swing called about three in four seats correctly in 2014→2018 but only a little over half in 2018→2023, when seat-level swings varied widely and the 2018 alliance had kept INC out of some seats. That is the reason to read any simulated seat count with its uncertainty range.</p></div>
    <div class="card"><div class="card-head"><div><h2>Method, assumptions and limits</h2></div></div>
      <ul class="insights"><li><span><b>Unit:</b> 119 Assembly constituencies, shares of all votes counted (incl. NOTA). Base data: ECI (2023) and TCPD (2018).</span></li>
      <li><span><b>Uniform swing:</b> share′ = share + Δ in every seat. <b>Proportional:</b> share′ = share × (S + Δ)/S, where S is the party's statewide share.</span></li>
      <li><span><b>Turnout:</b> added voters = Δturnout × electors in each seat, divided by the chosen split; lost voters are removed by the same split.</span></li>
      <li><span><b>Uncertainty:</b> each draw adds a zero-sum statewide error among INC, BRS and BJP (SD set above) and a zero-sum seat-level error with the historical SDs. Intervals are the 5th–95th percentiles.</span></li>
      <li><span><b>Not modelled:</b> alliances, candidate effects, new parties, by-election changes, delimitation, and roll revision. Seat boundaries are those of 2008.</span></li>
      <li><span><b>Not a forecast:</b> without polling data, nothing here estimates what will happen in 2028.</span></li></ul></div>
  </section>`;

  const grid = view.querySelector('#lab-grid'); if (window.innerWidth < 1000) grid.style.gridTemplateColumns = '1fr';
  const mapEl = view.querySelector('#lmap'); let mctl;
  const bind = (id, key, fmtv) => { const el = view.querySelector('#l-' + id), out = view.querySelector('#o-' + id); el.value = S[key]; out.textContent = fmtv(S[key]); el.oninput = () => { S[key] = +el.value; out.textContent = fmtv(S[key]); run(); }; };
  ['INC', 'BRS', 'BJP'].forEach((p) => bind(p, p, (v) => fmt.pts(v)));
  bind('extra', 'extra', (v) => fmt.pts(v) + ' pts');
  ['INC', 'BRS', 'BJP'].forEach((p) => bind('s' + p, 's' + p, (v) => v + '%'));
  bind('sigma', 'sigma', (v) => v.toFixed(1));
  view.querySelector('#l-base').value = S.base; view.querySelector('#l-base').onchange = (e) => { S.base = +e.target.value; run(); };
  const mb = view.querySelectorAll('#l-method button');
  mb.forEach((b) => { b.setAttribute('aria-pressed', b.dataset.m === S.method); b.onclick = () => { S.method = b.dataset.m; mb.forEach((x) => x.setAttribute('aria-pressed', x === b)); run(); }; });
  view.querySelector('#reset').onclick = () => { Object.assign(S, { INC: 0, BRS: 0, BJP: 0, extra: 0, sigma: 2 }); render(view); };

  let timer;
  function run() { clearTimeout(timer); timer = setTimeout(compute, 60); }
  function compute() {
    view.querySelector('#split').style.display = S.extra ? '' : 'none';
    const rows = DATA.res(S.base), prev = S.base === 2023 ? 2018 : 2014;
    const params = { delta: { INC: S.INC, BRS: S.BRS, BJP: S.BJP }, method: S.method, turnout: { extra: S.extra, split: { INC: S.sINC, BRS: S.sBRS, BJP: S.sBJP, OTH: Math.max(0, 100 - S.sINC - S.sBRS - S.sBJP) } } };
    const sim = C.simulate(rows, params), base = C.simulate(rows, {});
    const sig = C.swingDeviation(DATA.results, prev, S.base);
    view.querySelector('#sig').textContent = `${prev}→${S.base}: INC ${sig.INC.toFixed(1)}, BRS ${sig.BRS.toFixed(1)}, BJP ${sig.BJP.toFixed(1)} pts`;
    const mc = C.monteCarlo(rows, params, sig, S.sigma, S.n, 2028);
    const st = sim.state;
    view.querySelector('#l-state').textContent = `Implied statewide shares: INC ${fmt.pct(st.INC + S.INC)}, BRS ${fmt.pct(st.BRS + S.BRS)}, BJP ${fmt.pct(st.BJP + S.BJP)} (before turnout change)`;
    const seatsM = { INC: 0, BRS: 0, BJP: 0, AIMIM: 0, Others: 0 }, baseM = { ...seatsM };
    for (const [p, n] of Object.entries(sim.seats)) seatsM[mainOf(p)] += n;
    for (const [p, n] of Object.entries(base.seats)) baseM[mainOf(p)] += n;
    view.querySelector('#seats').innerHTML = Object.keys(seatsM).map((p) => `<div class="seatrow"><span>${p}</span><div style="background:var(--panel-2);border-radius:3px;height:16px;position:relative"><span style="position:absolute;inset:0 auto 0 0;width:${(seatsM[p] / 119) * 100}%;background:${pc(p)};border-radius:3px"></span><span style="position:absolute;top:-3px;bottom:-3px;left:${(60 / 119) * 100}%;border-left:1px dashed var(--gold)"></span></div><span class="num"><b>${seatsM[p]}</b> <span style="color:var(--muted)">(${fmt.pts(seatsM[p] - baseM[p], 0)} vs ${S.base})</span></span></div>`).join('') + `<p class="note">Majority: 60 of 119 (dashed line). Deterministic result of the assumptions, before uncertainty.</p>`;
    view.querySelector('#mc').innerHTML = Object.entries(mc.summary).map(([p, s]) => `<div class="seatrow"><span>${p}</span><div style="position:relative;height:16px"><span style="position:absolute;top:7px;height:2px;left:${(s.lo / 119) * 100}%;width:${((s.hi - s.lo) / 119) * 100}%;background:${pc(p)}"></span><span style="position:absolute;top:2px;width:3px;height:12px;left:calc(${(s.median / 119) * 100}% - 1px);background:${pc(p)}"></span><span style="position:absolute;top:-3px;bottom:-3px;left:${(60 / 119) * 100}%;border-left:1px dashed var(--gold)"></span></div><span class="num">${Math.round(s.median)} <span style="color:var(--muted)">(${Math.round(s.lo)}–${Math.round(s.hi)})</span></span></div>`).join('');
    view.querySelector('#maj').textContent = `Share of draws in which a party reaches 60 seats under these assumptions: ${Object.entries(mc.majShare).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k === 'None' ? 'no single party' : k} ${(v * 100).toFixed(0)}%`).join(', ')}. This describes the model's sensitivity, not a probability of a real outcome.`;
    const winners = new Map(sim.acs.map((a) => [a.ac, a.winner])), baseW = new Map(base.acs.map((a) => [a.ac, a.winner]));
    const flips = sim.acs.filter((a) => a.winner !== baseW.get(a.ac));
    if (mctl && mctl.base !== S.base) { mctl.set({ year: S.base }); mctl.base = S.base; }
    if (!mctl) { mctl = acMap(mapEl, { layer: 'winner', year: S.base, compact: false, onSelect: (ac) => (location.hash = '#/constituency/' + ac), height: Math.round(mapEl.clientWidth * 0.9) }); wireMapControls(view.querySelector('#labmap'), mctl); mctl.base = S.base; }
    paint(mapEl, winners, flips);
    histogram(view.querySelector('#lmargins'), sim.acs.map((a) => a.margin), { step: 2.5, max: 50, xLabel: 'Simulated winning margin (pts)', height: 150, color: '#A78BFA' });
    view.querySelector('#flips').innerHTML = flips.length ? `<p class="note"><b>${flips.length} seats change hands</b>: ${flips.slice(0, 18).map((a) => `${esc(DATA.acById.get(a.ac).name)} (${mainOf(baseW.get(a.ac))}→${mainOf(a.winner)})`).join(', ')}${flips.length > 18 ? '…' : ''}</p>` : '<p class="note">No seat changes hands: this replays the actual result.</p>';
    btTable(view.querySelector('#bt'));
  }
  compute();
}

function paint(mapEl, winners, flips) {
  const flipSet = new Set(flips.map((f) => f.ac));
  d3.select(mapEl).selectAll('path.ac').style('fill', (d) => pc(mainOf(winners.get(d.properties.ac)))).style('stroke', (d) => (flipSet.has(d.properties.ac) ? 'var(--gold)' : null)).style('stroke-width', (d) => (flipSet.has(d.properties.ac) ? 2 : null));
  const c = {}; for (const w of winners.values()) c[mainOf(w)] = (c[mainOf(w)] || 0) + 1;
  const lg = mapEl.parentElement.querySelector('.map-legend');
  if (lg) lg.innerHTML = `<h4>Simulated seats</h4>` + ['INC', 'BRS', 'BJP', 'AIMIM', 'Others'].filter((p) => c[p]).map((p) => `<div class="row"><span><span class="sw" style="background:${pc(p)}"></span> ${p}</span><span>${c[p]}</span></div>`).join('') + `<div class="row"><span><span class="sw" style="border:2px solid var(--gold)"></span> Changes hands</span><span>${flips.length}</span></div>`;
}

let btCache;
function btTable(el) {
  if (!btCache) btCache = [[2014, 2018], [2018, 2023]].flatMap(([a, b]) => ['uniform', 'proportional'].map((m) => C.backtest(DATA.results, a, b, m)));
  el.innerHTML = `<div class="tw"><table class="t"><thead><tr><th>Test</th><th>Method</th><th class="n">Seats called correctly</th><th>Seat-count error (simulated − actual)</th></tr></thead><tbody>${btCache.map((b) => `<tr><td style="white-space:nowrap">${b.y1} → ${b.y2}</td><td>${b.method}</td><td class="n"><b>${(b.accuracy * 100).toFixed(1)}%</b> <span style="color:var(--muted)">(${b.correct}/${b.total})</span></td><td class="num">${['INC', 'BRS', 'BJP', 'AIMIM', 'TDP', 'OTH'].map((p) => `${p} ${fmt.pts(b.error[p], 0)}`).join(' · ')}</td></tr>`).join('')}</tbody></table></div>`;
}
