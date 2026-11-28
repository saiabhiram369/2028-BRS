import { DATA, fmt, icon, esc, pc, mainOf, evidence, srcLink, CUTOFF } from '../core.js';
import { seatBars, donut, lines, acMap, mapShell, wireMapControls, MAP_LAYERS } from '../charts.js';
import * as C from '../calc.js';

/** Facts computed from the datasets, reused by the overview, the presentation and the assistant. */
export function facts() {
  const sw = DATA.statewide, sh = (y, p) => sw.find((r) => r.year === y && r.party === p && r.kind === (y === 2019 || y === 2024 ? 'Lok Sabha' : 'Assembly'))?.share;
  const seats = (y) => C.seatsMain(C.seatCounts(DATA.results, y));
  const r23 = DATA.res(2023);
  const turnout = (y) => { const r = DATA.res(y); return (d3.sum(r, (d) => d.total_votes) / d3.sum(r, (d) => d.electors)) * 100; };
  const close23 = r23.filter((r) => r.margin_pct < 5).length;
  const byRegion = d3.rollup(r23, (v) => ({ n: v.length, INC: v.filter((r) => r.winner_party === 'INC').length, BRS: v.filter((r) => r.winner_party === 'BRS').length }), (r) => r.region);
  const P = DATA.polling, elect = d3.sum(P, (p) => p.electors_total), voters = d3.sum(P, (p) => p.voters_total);
  const vw = d3.sum(P, (p) => p.voters_women), vm = d3.sum(P, (p) => p.voters_men);
  const gov = d3.rollup(DATA.governance, (v) => d3.rollup(v, (x) => x.length, (x) => x.status), (r) => r.government);
  return { sh, seats, turnout, close23, byRegion, elect, voters, vw, vm, gov, polling23: (voters / elect) * 100, medianMargin23: C.median(r23.map((r) => r.margin_pct)) };
}

export function shortInsights(F) {
  const hyd = F.byRegion.get('Hyderabad'), rr = F.byRegion.get('Rangareddy');
  return [`INC won 64 of 119 seats in 2023, ending BRS's nine-year tenure.`, `BRS held ${hyd.BRS + rr.BRS} of 29 seats in Hyderabad and Rangareddy in 2023.`,
    `${F.close23} seats were decided by under 5 points in 2023.`, `BJP's vote rose from ${fmt.pct(F.sh(2018, 'BJP'))} (2018) to ${fmt.pct(F.sh(2023, 'BJP'))} (2023) in Assembly polls.`];
}

export function insightList(F) {
  const hyd = F.byRegion.get('Hyderabad'), rr = F.byRegion.get('Rangareddy'), no = F.byRegion.get('North'), so = F.byRegion.get('South');
  return [
    { t: `INC won 64 of 119 seats in 2023 with ${fmt.pct(F.sh(2023, 'INC'), 1)} of the vote, ending BRS's nine-year tenure; BRS polled ${fmt.pct(F.sh(2023, 'BRS'), 1)}.`,
      q: { what: 'A 2.05-point vote lead became a 25-seat lead.', evidence: 'ECI constituency results, computed seat by seat.', limits: 'Aggregate results cannot show which voters changed their choice.', src: srcLink('eci23', true) } },
    { t: `Geography split the verdict: BRS won ${hyd.BRS + rr.BRS} of ${hyd.n + rr.n} Hyderabad and Rangareddy seats, while INC won ${no.INC + so.INC} of ${no.n + so.n} elsewhere.`,
      q: { what: 'BRS held the capital region; INC swept North and South Telangana.', evidence: 'Winners by pre-2016 district groupings.', limits: 'Regions use the ten old districts, not today\'s 33.', src: srcLink('eci23', true) } },
    { t: `${F.close23} seats were decided by under 5 points in 2023; the median winning margin was ${fmt.pct(F.medianMargin23, 1)}.`,
      q: { what: 'A fifth of seats were close contests.', evidence: 'Margin = winner minus runner-up, as a share of votes counted.', limits: 'Close seats are not predictions of future change.', src: srcLink('eci23', true) } },
    { t: `Women voters outnumbered men in 2023 (${fmt.crore(F.vw)} vs ${fmt.crore(F.vm)}), even though slightly fewer women were on the roll.`,
      q: { what: `Turnout was ${fmt.pct((F.vw / d3.sum(DATA.polling, (p) => p.electors_women)) * 100)} among women and ${fmt.pct((F.vm / d3.sum(DATA.polling, (p) => p.electors_men)) * 100)} among men.`, evidence: 'ECI Constituency Data Summary for all 119 seats.', limits: 'Booth votes only: postal ballots are not split by sex.', src: srcLink('eci23', true) } },
    { t: `Lok Sabha and Assembly results diverge: BRS fell from ${fmt.pct(F.sh(2023, 'BRS'))} (Assembly 2023) to ${fmt.pct(F.sh(2024, 'BRS'))} (Lok Sabha 2024) as BJP rose to ${fmt.pct(F.sh(2024, 'BJP'))}.`,
      q: { what: 'BJP won 8 Lok Sabha seats and BRS none in 2024.', evidence: 'ECI results via a secondary compilation.', limits: 'National and state contests differ; this is not proof of individual voter movement.', src: srcLink('wikils24', true) } },
  ];
}

export function render(view) {
  const F = facts();
  const recNow = DATA.composition;
  view.innerHTML = `
  <section class="hero">
    <div><div class="eyebrow">Telangana 2028</div><h1 class="h1">Executive Intelligence Overview</h1>
      <div class="crumbs"><span>Elections</span><span>Governance</span><span>Development</span><span>Data</span><span>Analysis</span></div></div>
    <p class="hero-quote">Understanding Telangana's electoral dynamics and development trajectory through evidence and analysis.</p>
  </section>
  <div class="kpis">
    ${kpi('landmark', '119', 'Assembly constituencies', '88 general · 19 SC · 12 ST')}
    ${kpi('users', fmt.crore(F.elect), 'Registered electors (2023)', 'ECI Constituency Data Summary')}
    ${kpi('chart-column-big', fmt.pct(F.polling23, 2), 'Voter turnout (2023)', 'Voters ÷ electors, incl. postal (ECI)')}
    ${kpi('layers', '4', 'Key political parties', 'INC, BRS, BJP, AIMIM')}
    ${kpi('calendar', '2028', 'Next Assembly election (due)', 'Five-year term from Dec 2023')}
  </div>
  <div class="ov-grid">
    <section class="card ov-seats" id="ov-seats"><div class="card-head"><div><h2>Assembly Elections — Historical Results</h2><p class="sub">Seat distribution 2014–2023 and the officially recorded House today</p></div></div>
      <div class="chart" id="seatbars"></div><div class="legend" id="seat-legend" style="margin-top:8px"></div>
      ${evidence({ what: 'BRS governed from 2014 to 2023 with 63 and then 88 seats; INC formed the government in December 2023 with 64.', evidence: 'Seat counts computed from TCPD (2014, 2018) and ECI (2023) candidate files; "Recorded now" reflects two by-elections and one MLA leaving BJP.', limits: 'Ten MLAs elected as BRS sit with INC but remain BRS on the Assembly\'s books; they are counted as BRS here.', src: srcLink('eci23', true) + ' · ' + srcLink('sf_speaker', true) })}
    </section>
    <div class="ov-small">
      <section class="card"><div class="card-head"><div><h3>Statewide Vote Share (2023)</h3></div></div><div class="grow" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div class="chart" id="donut" style="width:150px;min-height:150px"></div><div class="legend" id="donut-legend" style="flex-direction:column;flex:1;min-width:120px"></div></div></section>
      <section class="card"><div class="card-head"><div><h3>Voter Turnout Trend</h3><p class="sub" style="margin-bottom:0">Votes counted ÷ electors</p></div></div><div class="chart grow" id="turnout"></div></section>
    </div>
    <section class="card ov-map" id="ov-map"><div class="card-head"><div><h2>Telangana — Constituency Map</h2><p class="sub" style="margin-bottom:0">Real boundaries for all 119 seats · tap a seat for its research profile</p></div><a class="link" href="#/constituencies">Full map ${icon('arrow-right')}</a></div>
      ${mapShell('ovmap')}</section>
    <aside class="ov-right">
      <section class="card"><div class="card-head"><div class="title-ic">${icon('chart-column-big')}<h3>Key Research Insights</h3></div></div>
        <ul class="insights">${shortInsights(F).map((t) => `<li><span>${t}</span></li>`).join('')}</ul>
        <div class="more"><a class="link" href="#/history">View detailed analysis ${icon('arrow-right')}</a></div></section>
      <section class="card"><div class="card-head"><div class="title-ic">${icon('layers')}<h3>Governance at a Glance</h3></div></div>
        ${govBar(F, 'INC (Dec 2023–present)', 'INC govt (since Dec 2023)')}${govBar(F, 'BRS (2014–2023)', 'BRS govt (2014–23)')}
        <div class="legend" style="margin-top:8px;font-size:11.5px">${[['Implemented', 'var(--ok)'], ['Partial', 'var(--warn)'], ['Not implemented', 'var(--bad)'], ['Insufficient evidence', 'var(--faint)']].map(([l, c]) => `<span><span class="sw" style="background:${c};width:9px;height:9px"></span>${l}</span>`).join('')}</div>
        <div class="more"><a class="link" href="#/governance">Explore governance dashboard ${icon('arrow-right')}</a></div></section>
      <section class="card"><div class="card-head"><div class="title-ic">${icon('calendar-days')}<h3>Recent Developments</h3></div></div>
        <div class="dev-list">${DATA.timeline.filter((e) => e.date <= CUTOFF).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3).map((e) => `<a href="#/timeline"><time>${fmt.date(e.date)}</time><span>${esc(e.headline)}</span></a>`).join('')}</div>
        <div class="more"><a class="link" href="#/timeline">View full timeline ${icon('arrow-right')}</a></div></section>
    </aside>
  </div>
  <nav class="tiles" aria-label="Research modules">
    ${tile('#/constituencies', 'map', 'Constituency Intelligence', 'Detailed profiles for all 119 constituencies', 'tile-constituency')}
    ${tile('#/governance', 'scale', 'Governance & Accountability', 'Commitments, spending and implementation status', 'tile-governance')}
    ${tile('#/landscape', 'users', 'Political Landscape', 'INC, BRS, BJP & AIMIM — historical record', 'tile-landscape')}
    ${tile('#/socio', 'trending-up', 'Socioeconomic Intelligence', 'Development indicators and regional disparities', 'tile-socio')}
    ${tile('#/lab', 'sigma', 'Statistical Scenario Lab', 'Transparent, hypothetical sensitivity models', 'tile-lab')}
  </nav>`;

  const rows = [2014, 2018, 2023].map((y) => ({ label: String(y), parts: C.seatsMain(C.seatCounts(DATA.results, y)) }));
  const now = {}; recNow.forEach((r) => (now[mainOf(r.party)] = (now[mainOf(r.party)] || 0) + r.recorded_now));
  rows.push({ label: 'Now', parts: now });
  const sb = seatBars(view.querySelector('#seatbars'), rows);
  legendToggle(view.querySelector('#seat-legend'), ['INC', 'BRS', 'BJP', 'AIMIM', 'Others'], (p) => sb.toggle(p));

  const parts = ['INC', 'BRS', 'BJP', 'AIMIM'].map((p) => ({ key: p, value: F.sh(2023, p) }));
  const oth = 100 - d3.sum(parts, (d) => d.value); parts.push({ key: 'Others', value: oth, label: 'Others incl. NOTA' });
  donut(view.querySelector('#donut'), parts, { size: 150, center: fmt.crore(d3.sum(DATA.res(2023), (r) => r.total_votes)), centerSub: 'votes counted' });
  view.querySelector('#donut-legend').innerHTML = parts.map((p) => `<span style="display:flex;justify-content:space-between;gap:10px"><span><span class="sw" style="background:${pc(p.key)};margin-right:6px"></span>${p.key}</span><b class="num" style="color:var(--text)">${fmt.pct(p.value)}</b></span>`).join('');

  lines(view.querySelector('#turnout'), [{ key: 'Turnout', color: 'var(--gold)', points: [2014, 2018, 2023].map((y) => ({ x: String(y), y: F.turnout(y), note: 'Votes counted ÷ electors' })) }], ['2014', '2018', '2023'], { height: 170 });

  const mapEl = view.querySelector('#ovmap');
  const ctl = acMap(mapEl, { layer: 'winner', year: 2023, onSelect: (ac) => (location.hash = '#/constituency/' + ac), height: Math.round(Math.min(640, mapEl.clientWidth * 1.08)) });
  wireMapControls(view.querySelector('#ov-map'), ctl);
  view.querySelectorAll('#ovmap-tabs button').forEach((b) => b.addEventListener('click', () => {
    view.querySelectorAll('#ovmap-tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b)); ctl.set({ layer: b.dataset.layer, party: 'BRS' });
  }));
}

function kpi(ic, big, label, title) { return `<div class="kpi" title="${esc(title)}">${icon(ic)}<div><b class="num">${big}</b><span>${label}</span></div></div>`; }
function tile(href, ic, t, p, img) { return `<a class="tile" href="${href}"><span class="img" style="background-image:url(assets/img/${img}.jpg)"></span>${icon(ic)}<h3>${t}</h3><p>${p}</p></a>`; }
function govBar(F, key, label) {
  const m = F.gov.get(key) || new Map(), tot = d3.sum([...m.values()]);
  const segs = [['Implemented', 'var(--ok)'], ['Partially implemented', 'var(--warn)'], ['Announced', 'var(--info)'], ['Not implemented', 'var(--bad)'], ['Insufficient evidence', 'var(--faint)']];
  return `<div style="margin-top:8px"><div style="display:flex;justify-content:space-between;font-size:12.5px"><b style="font-weight:600">${label}</b><span class="num" style="color:var(--muted)">${tot} tracked</span></div>
  <div class="gbar" style="height:20px;margin:6px 0 4px">${segs.map(([s, c]) => (m.get(s) ? `<span title="${s}: ${m.get(s)}" style="width:${(m.get(s) / tot) * 100}%;background:${c};color:#0B121C;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center">${m.get(s)}</span>` : '')).join('')}</div></div>`;
}
export function legendToggle(el, keys, onToggle) {
  el.innerHTML = keys.map((k) => `<button type="button" aria-pressed="true" data-k="${k}"><span class="sw" style="background:${pc(k)}"></span>${k}</button>`).join('');
  el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'false'); onToggle(b.dataset.k); }));
}
