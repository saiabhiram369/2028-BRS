import { DATA, fmt, icon, esc, pc, mainOf, evidence, srcLink, evBadge, partyTag, printView, downloadCSV, tip, tipRows } from '../core.js';
import { lines, histogram, scatter, hbars } from '../charts.js';
import * as C from '../calc.js';
import { facts } from './overview.js';

const ELECTIONS = [
  { id: '2014', label: '2014 Assembly', kind: 'Assembly', year: 2014, alliance: 'TDP–BJP alliance; INC and TRS contested separately. Held with the undivided Andhra Pradesh poll.' },
  { id: '2018', label: '2018 Assembly', kind: 'Assembly', year: 2018, alliance: 'Praja Kutami: INC, TDP, CPI and TJS. TRS (BRS) and BJP contested separately. Early election after dissolution.' },
  { id: '2019', label: '2019 Lok Sabha', kind: 'Lok Sabha', year: 2019 },
  { id: '2023', label: '2023 Assembly', kind: 'Assembly', year: 2023, alliance: 'INC with CPI (Kothagudem); BJP with Jana Sena. BRS contested alone.' },
  { id: '2024', label: '2024 Lok Sabha', kind: 'Lok Sabha', year: 2024 },
  { id: 'bye', label: 'By-elections', kind: 'By-election' },
  { id: 'local', label: 'Local bodies', kind: 'Local' },
];

export function render(view, sub) {
  const sel = ELECTIONS.find((e) => e.id === sub) || ELECTIONS[3];
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Historical electoral intelligence</div><h1 class="h1">Electoral History</h1>
    <p class="lede">Every Assembly, Lok Sabha, by-election and local-body contest since statehood, kept apart by type. Aggregate changes in vote share are never treated as proof of individual voters switching.</p></div>
    <div class="tools no-print"><button class="iconbtn" id="pr">${icon('printer')} Print</button></div></header>
  <div class="seg no-print" role="tablist" aria-label="Election" style="margin-bottom:18px;flex-wrap:wrap">${ELECTIONS.map((e) => `<button type="button" aria-pressed="${e.id === sel.id}" data-id="${e.id}">${e.label}</button>`).join('')}</div>
  <div id="el-body"></div>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Vote share across five elections</h2><p class="sub">Filled markers: Assembly · hollow markers: Lok Sabha. Assembly and parliamentary contests are not directly comparable.</p></div></div>
    <div class="chart" id="trend"></div><div class="legend" style="margin-top:6px">${['INC', 'BRS', 'BJP', 'AIMIM'].map((p) => `<span><span class="sw" style="background:${pc(p)}"></span> ${p}</span>`).join('')}</div></section>
  <section class="grid g2" style="margin-top:16px">
    <div class="card"><div class="card-head"><div><h2>Seat transitions, 2018 → 2023</h2><p class="sub">Which party held each seat before and after</p></div></div><div id="trans"></div></div>
    <div class="card"><div class="card-head"><div><h2>Turnout by sex, 2023</h2><p class="sub">One dot per seat, coloured by winner. Above the line: women's turnout higher.</p></div></div><div class="chart" id="gender"></div>
      <p class="note">Booth votes only; postal ballots are not split by sex. North Telangana seats such as Armur and Balkonda show much higher women's turnout; a plausible factor is men registered locally but working elsewhere, which this data cannot confirm.</p></div>
  </section>`;
  view.querySelector('#pr').onclick = () => printView('Electoral History');
  view.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => (location.hash = '#/history/' + b.dataset.id)));
  body(view.querySelector('#el-body'), sel);

  const xs = ['2014 AE', '2018 AE', '2019 LS', '2023 AE', '2024 LS'];
  const F = facts();
  lines(view.querySelector('#trend'), ['INC', 'BRS', 'BJP', 'AIMIM'].map((p) => ({ key: p, color: pc(p), points: [[2014, 'AE'], [2018, 'AE'], [2019, 'LS'], [2023, 'AE'], [2024, 'LS']].map(([y, k]) => ({ x: `${y} ${k}`, y: F.sh(y, p), hollow: k === 'LS', note: k === 'LS' ? 'Lok Sabha share' : 'Assembly share' })) })), xs, { height: 240, yDomain: [0, 50], labels: false });

  const T = C.transitions(DATA.results, 2018, 2023);
  const parties = ['BRS', 'INC', 'BJP', 'AIMIM', 'Others'];
  const M = {}; for (const [k, n] of Object.entries(T)) { const [a, b] = k.split('→').map(mainOf); M[a + '|' + b] = (M[a + '|' + b] || 0) + n; }
  view.querySelector('#trans').innerHTML = `<div class="tw"><table class="t"><thead><tr><th>2018 ↓ / 2023 →</th>${parties.map((p) => `<th class="n">${p}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>
    ${parties.map((a) => `<tr><td>${partyTag(a)}</td>${parties.map((b) => `<td class="n" style="${a === b ? 'color:var(--muted)' : M[a + '|' + b] ? 'font-weight:600' : 'color:var(--faint)'}">${M[a + '|' + b] || '·'}</td>`).join('')}<td class="n">${d3.sum(parties, (b) => M[a + '|' + b] || 0)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">Of 88 seats BRS won in 2018, it held ${M['BRS|BRS'] || 0} and lost ${(M['BRS|INC'] || 0)} to INC and ${M['BRS|BJP'] || 0} to BJP in 2023.</p>`;

  const R23 = new Map(DATA.res(2023).map((r) => [r.ac, r]));
  scatter(view.querySelector('#gender'), DATA.polling.map((p) => ({ x: p.turnout_men, y: p.turnout_women, color: pc(mainOf(R23.get(p.ac).winner_party)), label: p.name, id: p.ac,
    tip: `<b>${esc(p.name)}</b><div class="r"><span>Women</span><span>${fmt.pct(p.turnout_women)}</span></div><div class="r"><span>Men</span><span>${fmt.pct(p.turnout_men)}</span></div>` })),
  { xLabel: "Men's turnout", yLabel: "Women's turnout", onPick: (p) => (location.hash = '#/constituency/' + p.id), height: 320 });
}

function body(el, e) {
  if (e.kind === 'Assembly') return assembly(el, e);
  if (e.kind === 'Lok Sabha') return lokSabha(el, e);
  if (e.kind === 'By-election') {
    el.innerHTML = `<section class="card"><div class="card-head"><div><h2>By-elections since 2023</h2><p class="sub">Both vacancies followed the deaths of sitting BRS MLAs; both seats went to INC.</p></div></div>
    <div class="tw"><table class="t"><thead><tr><th>Seat</th><th>Date</th><th>Vacancy</th><th>Winner</th><th class="n">Votes</th><th>Runner-up</th><th class="n">Votes</th><th>BRS</th><th>Source</th></tr></thead><tbody>
    ${DATA.byelections.map((b) => `<tr data-href="#/constituency/${b.ac}"><td>${esc(b.constituency)}</td><td>${fmt.date(b.date)}</td><td>${esc(b.vacancy)}</td><td>${partyTag(b.winner_party)} ${esc(b.winner)}</td><td class="n">${fmt.int(b.winner_votes)}</td><td>${b.runner_party}</td><td class="n">${fmt.int(b.runner_votes)}</td><td>${b.brs_position} (${fmt.int(b.brs_votes)})</td><td>${srcLink(b.source_id, true)}</td></tr>`).join('')}</tbody></table></div></section>`;
    return;
  }
  const L = DATA.local;
  el.innerHTML = `<section class="grid g2"><div class="card"><div class="card-head"><div><h2>Urban local bodies, February 2026</h2><p class="sub">123 bodies, 2,996 wards · Greater Hyderabad not included</p></div>${evBadge('Official record')}</div><div class="chart" id="lb"></div>
    <p class="note">Source: State Election Commission totals as compiled (${srcLink('wikilocal', true)}). Ward share exceeded vote share for INC; a TNM analysis found BJP's vote exceeded the winning margin in 46 localities (${srcLink('tnm_urban', true)}).</p></div>
    <div class="card"><div class="card-head"><div><h2>Gram panchayats, December 2025</h2><p class="sub">Non-party contests (~12,700 sarpanch posts)</p></div>${evBadge('Unverified information')}</div>
    <p>Press tallies of party-backed winners: INC ~53%, BRS ~27%, BJP ~5%, others ~13%. Candidates do not contest on party symbols, so these are estimates, not official results (${srcLink('sf_gp', true)}).</p>
    <p class="note">MPTC and ZPTC polls are overdue; Greater Hyderabad was split into three corporations in February 2026 and their elections are not yet scheduled.</p></div></section>`;
  hbars(el.querySelector('#lb'), L.map((r) => ({ label: r.party, value: r.vote_share, color: pc(r.party === 'Independents' ? 'Others' : r.party), note: `${fmt.int(r.wards_won)} wards` })), { valueFmt: (v) => fmt.pct(v), labelW: 100 });
}

function assembly(el, e) {
  const y = e.year, prev = { 2014: null, 2018: 2014, 2023: 2018 }[y];
  const sw = DATA.statewide.filter((r) => r.year === y && r.kind === 'Assembly');
  const pw = prev ? DATA.statewide.filter((r) => r.year === prev && r.kind === 'Assembly') : [];
  const R = DATA.res(y), tv = d3.sum(R, (r) => r.total_votes), el_ = d3.sum(R, (r) => r.electors);
  const margins = R.map((r) => r.margin_pct);
  const ind = sw.find((r) => r.party === 'IND');
  const regions = d3.rollups(R, (v) => v, (r) => r.region);
  el.innerHTML = `<div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
    <div class="kpi">${icon('vote')}<div><b class="num">${fmt.crore(tv)}</b><span>Votes counted (incl. NOTA)</span></div></div>
    <div class="kpi">${icon('percent')}<div><b class="num">${fmt.pct((tv / el_) * 100)}</b><span>Turnout (votes counted ÷ electors)</span></div></div>
    <div class="kpi">${icon('scale')}<div><b class="num">${fmt.pct(C.median(margins))}</b><span>Median winning margin</span></div></div>
    <div class="kpi">${icon('users')}<div><b class="num">${fmt.int(d3.sum(R, (r) => r.n_candidates))}</b><span>Candidates contested</span></div></div></div>
  <section class="grid g2">
    <div class="card"><div class="card-head"><div><h2>${e.label}: party results</h2><p class="sub">${esc(e.alliance)}</p></div>${evBadge('Official record')}</div>
      <div class="tw"><table class="t"><thead><tr><th>Party</th><th class="n">Contested</th><th class="n">Won</th><th class="n">Votes</th><th class="n">Share</th>${prev ? '<th class="n">Change</th>' : ''}</tr></thead><tbody>
      ${sw.filter((r) => r.party !== 'TDP' || r.contested).map((r) => { const p0 = pw.find((x) => x.party === r.party); return `<tr><td>${partyTag(r.party)}</td><td class="n">${r.contested || '—'}</td><td class="n"><b>${r.seats}</b></td><td class="n">${fmt.int(r.votes)}</td><td class="n">${fmt.pct(r.share, 2)}</td>${prev ? `<td class="n">${p0 ? fmt.pts(r.share - p0.share) : '—'}</td>` : ''}</tr>`; }).join('')}
      </tbody></table></div>
      <p class="note">Independents: ${ind.contested} seats contested by at least one independent, ${ind.seats} won, ${fmt.pct(ind.share)} of the vote. Others include all remaining parties. Shares use all votes counted, including NOTA.</p></div>
    <div class="card"><div class="card-head"><div><h2>Winning margins</h2><p class="sub">Distribution across 119 seats, percentage points</p></div></div><div class="chart" id="hist"></div>
      <p class="note">${R.filter((r) => r.margin_pct < 5).length} seats under 5 pts · ${R.filter((r) => r.margin_pct < 2).length} under 2 pts · closest: ${(() => { const c = [...R].sort((a, b) => a.margin_pct - b.margin_pct)[0]; return `${DATA.acById.get(c.ac).name} (${fmt.int(c.margin_votes)} votes)`; })()}.</p></div>
  </section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Regional differences, ${y}</h2><p class="sub">Regions use the ten pre-2016 districts: Hyderabad 15, Rangareddy 14, North 54, South 36 seats</p></div></div>
    <div class="tw"><table class="t"><thead><tr><th>Region</th><th class="n">Seats</th>${['INC', 'BRS', 'BJP', 'AIMIM'].map((p) => `<th class="n">${p} won</th><th class="n">${p} %</th>`).join('')}<th class="n">Turnout</th></tr></thead><tbody>
    ${regions.map(([rg, v]) => { const t = d3.sum(v, (r) => r.total_votes); return `<tr><td>${rg}</td><td class="n">${v.length}</td>${['INC', 'BRS', 'BJP', 'AIMIM'].map((p) => `<td class="n"><b>${v.filter((r) => r.winner_party === p).length}</b></td><td class="n">${fmt.pct((d3.sum(v, (r) => r[p.toLowerCase() + '_votes']) / t) * 100)}</td>`).join('')}<td class="n">${fmt.pct((t / d3.sum(v, (r) => r.electors)) * 100)}</td></tr>`; }).join('')}</tbody></table></div>
    <div class="more no-print"><button class="iconbtn" id="dl">${icon('download')} Download ${y} constituency results (CSV)</button></div></section>`;
  histogram(el.querySelector('#hist'), margins, { step: 2.5, max: 50, xLabel: 'Winning margin (pts)' });
  el.querySelector('#dl').onclick = () => downloadCSV(`telangana_assembly_${y}.csv`, R);
}

function lokSabha(el, e) {
  const sw = DATA.statewide.filter((r) => r.year === e.year && r.kind === 'Lok Sabha');
  el.innerHTML = `<section class="grid g2"><div class="card"><div class="card-head"><div><h2>${e.label}: 17 seats</h2><p class="sub">Statewide shares and seats</p></div>${evBadge('Unverified information')}</div>
    <div class="tw"><table class="t"><thead><tr><th>Party</th><th class="n">Seats</th><th class="n">Share</th></tr></thead><tbody>${sw.map((r) => `<tr><td>${partyTag(r.party)}</td><td class="n"><b>${r.seats}</b></td><td class="n">${fmt.pct(r.share, 2)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">ECI figures as compiled by a secondary source (${srcLink('wikils24', true)}); that compilation has small internal inconsistencies. Replace with ECI files before formal citation. Assembly-segment results are not yet in this database: <b>insufficient verified data</b>.</p></div>
    ${e.year === 2024 ? `<div class="card"><div class="card-head"><div><h2>2024 constituency results</h2><p class="sub">Winner, runner-up and margin by parliamentary constituency</p></div></div><div class="tw" style="max-height:440px"><table class="t"><thead><tr><th>Constituency</th><th>2019</th><th>2024 winner</th><th>Runner-up</th><th class="n">Margin</th></tr></thead><tbody>
      ${DATA.ls24.map((r) => `<tr><td>${esc(r.pc)}</td><td>${partyTag(r.winner_2019)}</td><td>${partyTag(r.winner_2024)} <span style="color:var(--muted)">${esc(r.mp_2024)}</span></td><td>${r.runner_2024}</td><td class="n">${r.margin_pts} pts</td></tr>`).join('')}</tbody></table></div></div>`
    : `<div class="card"><div class="card-head"><div><h2>Why Lok Sabha results differ</h2></div></div><p>In both cycles BRS's Lok Sabha share trailed its Assembly share and BJP's was 2.5 to 2.8 times higher. Voters can judge national and state contests differently; aggregate data cannot show individual switching.</p></div>`}
  </section>`;
}

export function renderDelimitation(view) {
  const D = DATA.delim, c = DATA.constituencies, P = DATA.polling, S = DATA.projSummary, PO = DATA.projOld;
  const elect = d3.sum(P, (p) => p.electors_total);
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Representation and boundaries</div><h1 class="h1">Delimitation</h1>
    <p class="lede">How many seats Telangana has, why that number has been frozen, and what Parliament is now being asked to change. Status as of ${fmt.date(D.as_of)}: the Lok Sabha passed the reworked bills on 1 December 2026; the Rajya Sabha vote is pending.</p></div></header>
  <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
    <div class="kpi">${icon('building-2')}<div><b class="num">17 → 26?</b><span>Lok Sabha seats: now → projected (+50%)</span></div></div>
    <div class="kpi">${icon('landmark')}<div><b class="num">119 → ~179?</b><span>Assembly seats: now → +50% (projection; some reports 182)</span></div></div>
    <div class="kpi">${icon('users')}<div><b class="num">${fmt.lakh(elect / 119)}</b><span>Average electors per Assembly seat (2023)</span></div></div>
    <div class="kpi">${icon('scale')}<div><b class="num">33%</b><span>Seats proposed for women in the enlarged Houses, by 2029</span></div></div></div>
  <div class="callout" style="margin-bottom:16px">${evBadge('Independently verified finding')} <b>Passed the Lok Sabha; not yet law.</b> On 1 December 2026 the Lok Sabha passed the Constitution (132nd Amendment) Bill by a two-thirds majority and the Delimitation (Second) Bill by 363 votes to 166 ${srcLink('sf_ls', true)}. As reported, they raise Lok Sabha and Assembly seats in every state by 50%, cap the Lok Sabha at 850 (frozen until 2051) and each Assembly at 650, use the 2011 census, and reserve 33% of seats for women ${srcLink('trib_bills', true)}. Still needed: the Rajya Sabha, ratification by at least half the state legislatures, and the President's assent. Seat numbers below remain projections.</div>
  <section class="grid g2">
    <div class="card"><div class="card-head"><div><h2>Lok Sabha: 17 → 26 proposed</h2><p class="sub">${esc(D.lok_sabha.basis)}</p></div>${evBadge('Political-party claim')}</div>
      <dl class="kv"><dt>Projected</dt><dd>${D.lok_sabha.proposed_seats} seats (+9)</dd><dt>Rule</dt><dd>${esc(D.lok_sabha.proposal)}</dd><dt>Status</dt><dd>${esc(D.lok_sabha.status)}</dd></dl>
      <p class="note">The April 2026 package would also have raised the cap from 550 to 850 and used the 2011 census; the amendment failed on 17 April 2026 (298–230) ${srcLink('prs_delim', true)}. Telangana's share stays about 3.1% under a uniform increase. State-wise figure: ${srcLink('trib_states', true)}.</p></div>
    <div class="card"><div class="card-head"><div><h2>Assembly: two tracks</h2><p class="sub">${esc(D.assembly.basis)}</p></div>${evBadge('Official record')}</div>
      <dl class="kv"><dt>Current law</dt><dd>${esc(D.assembly.status)}</dd><dt>AP Reorganisation Act</dt><dd>${D.assembly.statutory_target} seats (${esc(D.assembly.statute)})</dd><dt>Proposed (Nov 2026)</dt><dd>${esc(D.assembly.proposed_rule)}</dd><dt>Projection</dt><dd>${esc(D.assembly.projection)}</dd></dl>
      <div class="callout" style="margin-top:12px">On 25 July 2025 the Supreme Court held that Section 26 is "subject to" Article 170, whose clause (3) bars changing Assembly seat numbers until the first census after 2026 is published ${srcLink('bb_sc_delim', true)}. A constitutional amendment, as now proposed, would be needed to enlarge Assemblies sooner.</div>
      <p class="note">Arithmetic only: at 2023 roll size, ~179 seats would average ${fmt.lakh(elect / 179)} electors each against ${fmt.lakh(elect / 119)} today. New boundaries do not exist, so current results cannot be mapped onto them.</p></div>
  </section>
  <section class="card" style="margin-top:16px" id="projection"><div class="card-head"><div><h2>Projection model: where 179 Assembly and 26 Lok Sabha seats could fall</h2><p class="sub">Unofficial. Seats split across today's 33 districts by 2011 population; reserved seats by SC/ST population share. The Delimitation Commission will decide the real map.</p></div>${evBadge('Statistical simulation')}</div>
    <p class="note no-print" style="margin:0 0 8px">${icon('map-pin')} Tap a number to see where those seats are projected to fall.</p>
    <div class="kpis proj-kpis" role="tablist" aria-label="Projection layers" style="grid-template-columns:repeat(5,minmax(0,1fr));margin-bottom:12px">
      <button type="button" class="kpi" role="tab" data-proj="seats" aria-selected="true"><div><b class="num">${S.total_seats}</b><span>Assembly seats (119 × 1.5 = 178.5, rounded)</span></div></button>
      <button type="button" class="kpi" role="tab" data-proj="sc" aria-selected="false"><div><b class="num">${S.sc_seats} SC</b><span>${S.sc_share}% SC population (2011)</span></div></button>
      <button type="button" class="kpi" role="tab" data-proj="st" aria-selected="false"><div><b class="num">${S.st_seats} ST</b><span>${S.st_share}% ST population (2011)</span></div></button>
      <button type="button" class="kpi" role="tab" data-proj="women" aria-selected="false"><div><b class="num">${S.women_seats}</b><span>Seats for women (one-third, by rotation)</span></div></button>
      <button type="button" class="kpi" role="tab" data-proj="ls" aria-selected="false"><div><b class="num">${S.ls_seats}</b><span>Lok Sabha: ${S.ls_sc} SC, ${S.ls_st} ST, ${S.ls_women} women</span></div></button></div>
    <div class="map-side proj-explorer" id="proj-explorer" style="margin-bottom:16px">
      <div class="map-wrap"><div class="map-stage"><div class="chart" id="proj-map"></div><div class="map-legend" id="proj-legend"></div></div>
        <p class="note">District boundaries: unofficial ISB map (MIT licence); Hanumakonda and Warangal shown together, as in the model.</p></div>
      <aside id="proj-side" style="min-width:0"></aside>
    </div>
    <div style="margin-top:4px"><h3 style="font-family:var(--serif);font-weight:500;margin:4px 0 8px">Seat gains by old district</h3><div class="chart" id="proj-old"></div>
        <p class="note">Rangareddy, Medchal-Malkajgiri and Vikarabad together gain the most (${PO.find((r) => r.old_district === 'Rangareddy').seats_now} → ${PO.find((r) => r.old_district === 'Rangareddy').projected_seats}) because suburban population grew fastest between 2001 and 2011. Old-district totals are ±1 because today's districts cut across the old ones.</p></div>
    <details class="evidence"><summary>${icon('chevron-right')}District-by-district projection (33 districts; Hanumakonda and Warangal combined, 2011 census)</summary>
      <div class="tw" style="max-height:480px;margin-top:10px"><table class="t"><thead><tr><th>District</th><th>Old district</th><th class="n">Population 2011</th><th class="n">Exact quota</th><th class="n">Seats</th><th class="n">SC %</th><th class="n">Likely SC</th><th class="n">ST %</th><th class="n">Likely ST</th><th>Notes</th></tr></thead><tbody>${DATA.projDistricts.map((r) => `<tr><td><b>${esc(r.district)}</b></td><td>${esc(r.old_district)}</td><td class="n">${fmt.int(r.population_2011)}</td><td class="n">${r.exact_quota}</td><td class="n"><b>${r.projected_seats}</b></td><td class="n">${r.sc_pct}</td><td class="n">${r.likely_sc}</td><td class="n">${r.st_pct}</td><td class="n">${r.likely_st}</td><td style="min-width:240px">${esc(r.notes)}</td></tr>`).join('')}</tbody></table></div>
      <div class="more no-print"><button class="iconbtn" id="proj-dl">${icon('download')} Download projection (CSV)</button></div></details>
    <details class="evidence"><summary>${icon('chevron-right')}Method and known gaps</summary>
      <ul class="insights" style="margin-top:8px"><li><span><b>Seats:</b> 179 split across districts in proportion to 2011 population using largest-remainder rounding (exact quotas shown). Set the total to 178 and the allocation shifts by one seat.</span></li>
      <li><span><b>Reserved seats:</b> state totals follow population share (28 SC, 16 ST). Which districts and constituencies get them is judgement: the Commission reserves seats with the highest SC/ST share, spread across the state.</span></li>
      <li><span><b>Women:</b> one-third of seats, including about one-third of SC and ST seats, allotted by rotation, so which constituencies cannot be predicted.</span></li>
      <li><span><b>Gaps:</b> Hyderabad and Vikarabad SC/ST counts are estimates; Hanumakonda and Warangal are merged because 2011 figures follow pre-2021 boundaries; Mulugu (quota 1.51) and the 16th ST seat are rounding or judgement calls.</span></li>
      <li><span><b>Sources:</b> 2011 Census district populations (citypopulation.de, district pages); bill provisions as reported by PRS and The Tribune. The model workbook is in the repository: ${srcLink('proj_model', true)}.</span></li></ul></details>
  </section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Stated positions</h2><p class="sub">Positions as stated by each actor; recorded, not endorsed</p></div></div>
    <div class="tw"><table class="t"><thead><tr><th>Actor</th><th>Position</th><th>Evidence</th><th>Source</th></tr></thead><tbody>${D.positions.map((p) => `<tr><td><b>${esc(p.actor)}</b></td><td>${esc(p.position)}</td><td>${evBadge(p.evidence_class)}</td><td>${srcLink(p.source_id, true)}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="grid g2" style="margin-top:16px">
    <div class="card"><div class="card-head"><div><h2>Delimitation timeline</h2></div></div><div class="dev-list">${DATA.timeline.filter((e) => e.category === 'Delimitation' || /delimitation/i.test(e.headline)).map((e) => `<a href="${esc(DATA.srcById.get(e.source_id)?.url || '#')}" target="_blank" rel="noopener"><time>${fmt.date(e.date)}</time><span>${esc(e.headline)} <span style="color:var(--muted)">— ${esc(e.detail)}</span></span></a>`).join('')}</div></div>
    <div class="card"><div class="card-head"><div><h2>Limits of this analysis</h2></div></div><ul class="insights">${D.limits.map((l) => `<li><span>${esc(l)}</span></li>`).join('')}</ul>
      <p class="note">Reserved seats today: ${c.filter((x) => x.reservation === 'SC').length} SC and ${c.filter((x) => x.reservation === 'ST').length} ST of 119. Their number after any delimitation depends on census SC/ST populations.</p></div>
  </section>`;
  hbarsGain(view.querySelector('#proj-old'), PO);
  projExplorer(view);
  view.querySelector('#proj-dl').onclick = () => downloadCSV('telangana_delimitation_projection_districts.csv', DATA.projDistricts);
}

function hbarsGain(el, rows) {
  const draw = () => {
    el.innerHTML = '';
    const W = Math.max(280, el.clientWidth), bh = 18, gap = 9, L = 110, H = rows.length * (bh + gap);
    const x = d3.scaleLinear([0, d3.max(rows, (r) => r.projected_seats)], [L, W - 115]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Current and projected Assembly seats by old district');
    rows.forEach((r, i) => {
      const y = i * (bh + gap);
      svg.append('text').attr('x', L - 8).attr('y', y + bh / 2 + 4).attr('text-anchor', 'end').style('fill', 'var(--text)').text(r.old_district);
      svg.append('rect').attr('x', L).attr('y', y).attr('height', bh).attr('rx', 2).attr('width', x(r.projected_seats) - L).style('fill', 'var(--gold)').style('opacity', 0.35);
      svg.append('rect').attr('x', L).attr('y', y + 4).attr('height', bh - 8).attr('rx', 2).attr('width', x(r.seats_now) - L).style('fill', 'var(--gold)')
        .on('pointermove', (ev) => tip(ev, tipRows(r.old_district, [['Seats now', r.seats_now], ['Projected', r.projected_seats], ['Gain', '+' + r.gain], ['SC now → projected', `${r.sc_now} → ${r.sc_projected}`], ['ST now → projected', `${r.st_now} → ${r.st_projected}`]]))).on('pointerleave', () => tip());
      svg.append('text').attr('x', x(r.projected_seats) + 6).attr('y', y + bh / 2 + 4).style('fill', 'var(--text)').text(`${r.seats_now} → ${r.projected_seats} (+${r.gain})`);
    });
  };
  draw(); window.addEventListener('resize', () => el.isConnected && draw());
}

// ---------- clickable projection explorer: where the projected seats fall ----------
const PROJ_COL = { seats: ['#1E3550', '#D4B36A'], sc: ['#22324A', '#7AA2D6'], st: ['#21352C', '#4CAF7A'], women: ['#33263A', '#E08AB8'] };
function projExplorer(view) {
  const rows = DATA.projDistricts, by = new Map(rows.map((r) => [r.district, r]));
  const topo = DATA.distTopo, geoms = topo.objects.d.geometries;
  const names = [...new Set(geoms.map((g) => g.properties.district))];
  const shapes = names.map((n) => ({ type: 'Feature', properties: { district: n }, geometry: topojson.merge(topo, geoms.filter((g) => g.properties.district === n)) }));
  const lsSegs = DATA.projLS.map((s) => ({ ...s, parts: s.composition.split(',').map((p) => { const m = p.trim().match(/^(.+?)\s+(\d+)$/); return { district: m[1], n: +m[2] }; }) }));
  let mode = 'seats', lsSel = 1;
  const el = view.querySelector('#proj-map'), side = view.querySelector('#proj-side'), legend = view.querySelector('#proj-legend');

  function value(r) { return mode === 'seats' ? r.projected_seats : mode === 'sc' ? r.likely_sc : mode === 'st' ? r.likely_st : r.projected_seats / 3; }
  function draw() {
    el.innerHTML = '';
    const W = Math.max(280, el.clientWidth), H = Math.round(Math.min(620, W * 0.95));
    const fc = { type: 'FeatureCollection', features: shapes };
    const path = d3.geoPath(d3.geoMercator().fitExtent([[6, 6], [W - 6, H - 6]], fc));
    const svg = d3.select(el).append('svg').attr('class', 'map-svg').style('overflow', 'hidden').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Map of projected seats by district');
    let fill, labelOf, tipOf;
    if (mode === 'ls') {
      const sel = lsSegs.find((s) => s.no === lsSel), share = new Map(sel.parts.map((p) => [p.district, p.n]));
      const col = /ST/.test(sel.projected_status) && !/lose/.test(sel.projected_status) ? '#4CAF7A' : /^SC$/.test(sel.projected_status) ? '#7AA2D6' : /SC or/.test(sel.projected_status) ? '#9FB7D9' : '#D4B36A';
      const touched = (d) => lsSegs.filter((s) => s.parts.some((p) => p.district === d)).map((s) => s.seat);
      fill = (d) => (share.has(d) ? col : 'color-mix(in srgb, var(--oth) 22%, var(--panel))');
      labelOf = (d) => (share.has(d) ? share.get(d) : '');
      tipOf = (d) => tipRows(d, [['Segments in this seat', share.get(d) || 0], ['Projected Assembly seats', by.get(d).projected_seats], ['Lok Sabha seats it feeds', touched(d).join(', ')]]);
      legend.innerHTML = `<h4>${esc(sel.seat)}</h4><div class="row"><span><span class="sw" style="background:${col}"></span> ${esc(sel.projected_status)}</span><span>${sel.assembly_segments} seg.</span></div><div class="row"><span>Confidence</span><span>${esc(sel.confidence)}</span></div><div class="row"><span>SC / ST (est.)</span><span>${sel.sc_pct}% / ${sel.st_pct}%</span></div>`;
    } else {
      const [a, b] = PROJ_COL[mode], mx = d3.max(rows, value) || 1;
      const s = d3.scaleLinear([0, mx], [0, 1]);
      fill = (d) => { const v = value(by.get(d)); return mode !== 'seats' && mode !== 'women' && v === 0 ? 'color-mix(in srgb, var(--oth) 22%, var(--panel))' : d3.interpolateRgb(a, b)(0.18 + 0.82 * s(v)); };
      labelOf = (d) => { const v = value(by.get(d)); return mode === 'women' ? '~' + Math.round(v) : v || ''; };
      tipOf = (d) => { const r = by.get(d); const base = [['Projected seats', r.projected_seats], ['Exact quota', r.exact_quota], ['Old district', r.old_district]];
        if (mode === 'sc') base.unshift(['Likely SC seats', r.likely_sc], ['SC population', r.sc_pct + '%']);
        if (mode === 'st') base.unshift(['Likely ST seats', r.likely_st], ['ST population', r.st_pct + '%']);
        if (mode === 'women') base.unshift(['Illustrative one-third', '~' + (r.projected_seats / 3).toFixed(1)]);
        return tipRows(d, base) + (r.notes && mode !== 'seats' && mode !== 'women' ? `<div class="r" style="display:block;margin-top:4px;max-width:260px">${esc(r.notes)}</div>` : ''); };
      const stops = d3.range(0, 1.01, 0.1).map((t) => d3.interpolateRgb(a, b)(0.18 + 0.82 * t));
      const title = { seats: 'Projected Assembly seats', sc: 'Likely SC-reserved seats', st: 'Likely ST-reserved seats', women: "Women's seats (illustrative one-third)" }[mode];
      legend.innerHTML = `<h4>${title}</h4><div class="ramp" style="background:linear-gradient(90deg,${stops.join(',')})"></div><div class="ramp-l"><span>${mode === 'women' ? '~0' : 0}</span><span>${mode === 'women' ? '~' + Math.round(mx) : mx}</span></div>`;
    }
    const gz = svg.append('g');
    if (mode === 'ls') {
      const sel = lsSegs.find((s) => s.no === lsSel), want = new Set(sel.parts.map((p) => p.district));
      const [[x0, y0], [x1, y1]] = path.bounds({ type: 'FeatureCollection', features: shapes.filter((f) => want.has(f.properties.district)) });
      const k = Math.max(1, Math.min(6, 0.7 / Math.max((x1 - x0) / W, (y1 - y0) / H)));
      if (k > 1.15) gz.attr('transform', `translate(${W / 2},${H / 2}) scale(${k}) translate(${-(x0 + x1) / 2},${-(y0 + y1) / 2})`);
      gz.attr('data-k', k);
    }
    gz.append('g').selectAll('path').data(shapes).join('path').attr('class', 'ac').attr('d', path).style('fill', (f) => fill(f.properties.district))
      .attr('tabindex', 0).attr('aria-label', (f) => f.properties.district)
      .on('pointermove', (ev, f) => tip(ev, tipOf(f.properties.district))).on('pointerleave', () => tip())
      .on('click', (ev, f) => { if (mode === 'ls') { const s = lsSegs.find((x) => x.parts.some((p) => p.district === f.properties.district)); if (s) { lsSel = s.no; draw(); sideLS(); } } });
    const kk = +gz.attr('data-k') > 1.15 ? +gz.attr('data-k') : 1;
    gz.append('g').selectAll('text').data(shapes).join('text').attr('transform', (f) => `translate(${path.centroid(f)}) scale(${1 / kk})`).attr('text-anchor', 'middle').attr('dy', '0.35em')
      .style('font-size', '11px').style('font-weight', 700).style('fill', '#fff').style('paint-order', 'stroke').style('stroke', 'rgba(11,18,28,.75)').style('stroke-width', '2.5px').style('pointer-events', 'none')
      .text((f) => labelOf(f.properties.district));
  }
  function list(items) { return `<div class="dev-list" style="max-height:440px;overflow:auto">${items}</div>`; }
  function sideDistricts() {
    const cfg = {
      seats: { h: `${DATA.projSummary.total_seats} Assembly seats by district`, p: 'Each district gets seats in proportion to its 2011 population (largest-remainder rounding). Hover a district for its exact quota.', k: (r) => r.projected_seats, f: () => true },
      sc: { h: `Where the ${DATA.projSummary.sc_seats} SC seats are likely`, p: 'State total follows the SC population share (15.47%). Placement is judgement: the Delimitation Commission reserves the seats with the highest SC share, spread across the state.', k: (r) => r.likely_sc, f: (r) => r.likely_sc > 0 },
      st: { h: `Where the ${DATA.projSummary.st_seats} ST seats are likely`, p: 'State total follows the ST population share (9.07%). Agency and Lambada belts carry most ST seats; placement is judgement.', k: (r) => r.likely_st, f: (r) => r.likely_st > 0 },
      women: { h: `${DATA.projSummary.women_seats} seats for women`, p: "One-third of seats, including about one-third of SC and ST seats, are allotted by rotation, so which constituencies cannot be known yet. The map shows each district's one-third share only as an illustration.", k: (r) => '~' + Math.round(r.projected_seats / 3), f: () => true },
    }[mode];
    const items = rows.filter(cfg.f).sort((a, b) => (mode === 'women' ? b.projected_seats - a.projected_seats : cfg.k(b) - cfg.k(a) || b.projected_seats - a.projected_seats))
      .map((r) => `<a href="#/delimitation" data-d="${esc(r.district)}" onclick="return false"><time>${cfg.k(r)}</time><span><b>${esc(r.district)}</b>${mode === 'sc' || mode === 'st' ? `<br><small style="color:var(--muted)">${esc(r.notes)}</small>` : `<small style="color:var(--muted)"> · ${esc(r.old_district)}</small>`}</span></a>`).join('');
    side.innerHTML = `<h3 style="font-family:var(--serif);font-weight:500;margin:0 0 6px">${cfg.h}</h3><p class="note" style="margin:0 0 10px">${cfg.p}</p>${list(items)}${mode === 'women' ? '<p class="note">' + evBadge('Statistical simulation') + ' Illustrative only.</p>' : ''}`;
    side.querySelectorAll('[data-d]').forEach((a) => a.addEventListener('click', () => {
      d3.select(el).selectAll('path.ac').classed('sel', (f) => f.properties.district === a.dataset.d);
      side.querySelectorAll('[data-d]').forEach((x) => (x.style.background = x === a ? 'var(--gold-soft)' : ''));
    }));
  }
  function sideLS() {
    side.innerHTML = `<h3 style="font-family:var(--serif);font-weight:500;margin:0 0 6px">26 projected Lok Sabha seats</h3><p class="note" style="margin:0 0 10px">Select a seat to see which districts its Assembly segments come from (numbers on the map). Names and boundaries are estimates.</p>
      ${list(lsSegs.map((s) => `<a href="#/delimitation" data-ls="${s.no}" onclick="return false" style="${s.no === lsSel ? 'background:var(--gold-soft);border-radius:6px' : ''}"><time>${s.no}</time><span><b>${esc(s.seat)}</b><br><small style="color:var(--muted)">${esc(s.projected_status)} · ${esc(s.confidence)} · ${esc(s.composition)}</small></span></a>`).join(''))}`;
    side.querySelectorAll('[data-ls]').forEach((a) => a.addEventListener('click', () => { lsSel = +a.dataset.ls; draw(); sideLS(); }));
    const cur = side.querySelector(`[data-ls="${lsSel}"]`); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  function set(m) {
    mode = m;
    view.querySelectorAll('.proj-kpis [data-proj]').forEach((b) => b.setAttribute('aria-selected', b.dataset.proj === m));
    draw(); m === 'ls' ? sideLS() : sideDistricts();
  }
  view.querySelectorAll('.proj-kpis [data-proj]').forEach((b) => b.addEventListener('click', () => set(b.dataset.proj)));
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => el.isConnected && draw(), 150); });
  set('seats');
}
