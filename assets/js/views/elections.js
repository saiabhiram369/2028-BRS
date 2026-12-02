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
  const NA = nowAfter(elect);
  const RV = reservedData();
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
  <section class="card" style="margin-top:16px" id="now-after"><div class="card-head"><div><h2>Assembly seats: today vs after delimitation</h2><p class="sub">Today's 119 seats were drawn in 2008 on the 2001 census. The projection redraws ${S.total_seats} on the 2011 census. "After" figures are the unofficial projection, not a decision.</p></div>${evBadge('Statistical simulation')}</div>
    <div class="grid g2" style="align-items:start">
      <div class="tw"><table class="t na-t"><thead><tr><th></th><th class="n">Today</th><th class="n">After (projected)</th><th class="n">Change</th></tr></thead><tbody>${NA.summary.map((r) => `<tr><td><b>${r[0]}</b>${r[4] ? `<br><small style="color:var(--muted)">${r[4]}</small>` : ''}</td><td class="n">${r[1]}</td><td class="n"><b style="color:var(--gold)">${r[2]}</b></td><td class="n">${r[3]}</td></tr>`).join('')}</tbody></table></div>
      <div><h3 style="font-family:var(--serif);font-weight:500;margin:0 0 8px">What changes, in plain terms</h3>
        <ul class="insights">${NA.insights.map((t) => `<li><span>${t}</span></li>`).join('')}</ul></div>
    </div>
    <div class="card-head" style="margin-top:18px"><div><h3 style="font-family:var(--serif);font-weight:500;margin:0">District by district: today → after</h3><p class="sub">Grey dot = seats today, gold dot = projected seats. Sorted by gain. Hover for people per seat.</p></div>
      <div class="seg no-print" id="na-sort"><button type="button" data-s="gain" aria-pressed="true">By gain</button><button type="button" data-s="after" aria-pressed="false">By size</button><button type="button" data-s="pct" aria-pressed="false">By % growth</button></div></div>
    <div class="chart" id="na-dumb"></div>
    <details class="evidence" open><summary>${icon('chevron-right')}Every district: today's constituencies and projected seats</summary>
      <div class="tw" style="max-height:560px;margin-top:10px"><table class="t"><thead><tr><th>District</th><th>Today's constituencies</th><th class="n">Today</th><th class="n">After</th><th class="n">Change</th><th class="n">People per seat<br>today → after</th><th class="n">SC seats<br>today → projected</th><th class="n">ST seats<br>today → likely</th></tr></thead><tbody>${NA.rows.map((r) => `<tr><td><b>${esc(r.district)}</b><br><small style="color:var(--muted)">${esc(r.old_district)} (old)</small></td><td style="min-width:260px;font-size:12.5px">${r.acs.map((a) => `<a href="#/constituency/${a.ac}" title="${a.partly ? esc(`${Math.round(a.overlap_pct)}% of its area here; also ${a.second_district}`) : ''}">${esc(a.name)}${a.reservation !== 'GEN' ? ` <small>(${a.reservation})</small>` : ''}${a.partly ? '*' : ''}</a>`).join(', ') || '—'}</td><td class="n">${r.now}</td><td class="n"><b>${r.after}</b></td><td class="n">${r.gain > 0 ? '+' + r.gain : r.gain}${r.now ? ` <small style="color:var(--muted)">(${r.gain >= 0 ? '+' : ''}${Math.round((r.gain / r.now) * 100)}%)</small>` : ''}</td><td class="n">${r.now ? fmt.lakh(r.ppsNow).replace(' lakh', '') : '—'} → ${fmt.lakh(r.ppsAfter)}</td><td class="n">${r.scNow} → ${r.scAfter}${r.scModel !== r.scAfter ? ` <small style="color:var(--muted)">(model ${r.scModel})</small>` : ''}</td><td class="n">${r.stNow} → ${r.stAfter}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td><b>Telangana</b></td><td></td><td class="n"><b>119</b></td><td class="n"><b>${S.total_seats}</b></td><td class="n"><b>+${S.total_seats - 119}</b></td><td class="n">${fmt.lakh(S.population_2011 / 119).replace(' lakh', '')} → ${fmt.lakh(S.population_2011 / S.total_seats)}</td><td class="n">${NA.scNow} → ${S.sc_seats}</td><td class="n">${NA.stNow} → ${S.st_seats}</td></tr></tfoot></table></div>
      <p class="note">* Constituency crosses a district line (hover for detail). Today's constituencies are placed in the district that holds most of their area (2008 boundaries over the 2016 district map), so "today" counts are approximate: ${NA.partly} of 119 constituencies straddle districts. People per seat uses the 2011 census. Clicking a constituency opens its dossier.</p>
      <div class="more no-print"><button class="iconbtn" id="na-dl">${icon('download')} Download today vs after (CSV)</button></div>
    </details>
  </section>
  <section class="card" style="margin-top:16px" id="reserved"><div class="card-head"><div><h2>Reserved seats after delimitation (projected)</h2><p class="sub">Will reservations change? <b>Yes.</b> Every constituency is redrawn, then SC and ST seats are chosen afresh; no seat keeps its status automatically. Below: the most likely reserved areas, named after their core town or area.</p></div>${evBadge('Statistical simulation')}</div>
    <div class="kpis" style="margin-bottom:14px">
      <div class="kpi"><div><b class="num">${RV.scNow} → 28</b><span>SC seats (2011 census: ${S.sc_share}%)</span></div></div>
      <div class="kpi"><div><b class="num">${RV.stNow} → 16</b><span>ST seats (2011 census: ${S.st_share}%)</span></div></div>
      <div class="kpi"><div><b class="num">${RV.newSC + RV.newST}</b><span>New reserved areas (${RV.newSC} SC, ${RV.newST} ST)</span></div></div>
      <div class="kpi"><div><b class="num">${RV.general.length}</b><span>Today's SC seats likely to become general</span></div></div>
    </div>
    <div class="callout" style="margin-bottom:14px">${icon('scale')}<div><b>How the Commission chooses.</b> SC: seats are shared among districts in proportion to each district's SC population, then reserved in the constituencies with the highest SC share inside each district. ST: seats go to the constituencies with the highest ST share statewide. Boundaries are drawn first, so final names exist only in the Commission's order. This is the Election Commission's delimitation procedure applied to 2011 census figures; names inside districts are estimates.</div></div>
    <div class="card-head" style="margin:0 0 8px"><div class="seg no-print" id="rv-tab"><button type="button" data-t="SC" aria-pressed="true">SC seats (28)</button><button type="button" data-t="ST" aria-pressed="false">ST seats (16)</button><button type="button" data-t="GEN" aria-pressed="false">Becoming general (${RV.general.length})</button></div>
      <div class="seg no-print" id="rv-conf"><button type="button" data-c="all" aria-pressed="true">All</button><button type="button" data-c="High" aria-pressed="false">High</button><button type="button" data-c="Medium" aria-pressed="false">Medium</button><button type="button" data-c="Low" aria-pressed="false">Low / toss-up</button></div></div>
    <div class="tw" id="rv-table"></div>
    <p class="note" id="rv-note"></p>
    <details class="evidence"><summary>${icon('chevron-right')}District SC quotas: Commission method vs projection model</summary>
      <div class="tw" style="margin-top:10px;max-height:460px"><table class="t"><thead><tr><th>District</th><th class="n">SC population (2011)</th><th class="n">Exact quota</th><th class="n">Commission method</th><th class="n">Projection model</th></tr></thead><tbody>${DATA.scQuota.map((q) => `<tr${q.sc_seats_commission_method !== q.sc_seats_model ? ' style="background:var(--gold-soft)"' : ''}><td>${esc(q.district)}</td><td class="n">${fmt.int(q.sc_population)}</td><td class="n">${q.sc_quota_exact.toFixed(2)}${Math.abs(q.sc_quota_exact - Math.floor(q.sc_quota_exact) - 0.528) < 0.06 ? ' <small style="color:var(--gold)">knife-edge</small>' : ''}</td><td class="n"><b>${q.sc_seats_commission_method}</b></td><td class="n">${q.sc_seats_model}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Exact quota = district SC population ÷ (state SC population ÷ 28). Seats go to whole quotas first, then to the largest remainders (cut-off about 0.53 here), so districts near the cut-off can swing on small changes. Highlighted rows: the projection model differs. ST seats have no district quota; their district counts follow the model's concentration estimate.</p>
    </details>
    <div class="more no-print"><button class="iconbtn" id="rv-dl">${icon('download')} Download reserved-seat projection (CSV)</button></div>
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
      <div class="map-wrap"><div class="seg no-print" id="proj-sv" role="group" aria-label="Seats shown" style="margin-bottom:8px"><button type="button" data-v="now" aria-pressed="false">Today (119)</button><button type="button" data-v="after" aria-pressed="true">After (${S.total_seats})</button><button type="button" data-v="change" aria-pressed="false">Change</button></div><div class="seg no-print" id="proj-scm" role="group" aria-label="SC method" style="margin-bottom:8px;display:none"><button type="button" data-m="ec" aria-pressed="true">Commission method</button><button type="button" data-m="model" aria-pressed="false">Projection model</button></div><div class="map-stage"><div class="chart" id="proj-map"></div><div class="map-legend" id="proj-legend"></div></div>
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
  dumbbell(view.querySelector('#na-dumb'), NA.rows, view.querySelector('#na-sort'));
  view.querySelector('#na-dl').onclick = () => downloadCSV('telangana_assembly_today_vs_after_by_district.csv', NA.rows.map((r) => ({ district: r.district, old_district: r.old_district, seats_today: r.now, seats_after_projected: r.after, change: r.gain, people_per_seat_today: Math.round(r.ppsNow || 0), people_per_seat_after: Math.round(r.ppsAfter), sc_today: r.scNow, sc_likely: r.scAfter, st_today: r.stNow, st_likely: r.stAfter, constituencies_today: r.acs.map((a) => a.name + (a.partly ? '*' : '')).join('; ') })));
  reservedTable(view, RV);
  view.querySelector('#rv-dl').onclick = () => downloadCSV('telangana_projected_reserved_seats.csv', DATA.resv);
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


// ---------- today vs after: Assembly seats by present-day district ----------
function nowAfter(elect) {
  const S = DATA.projSummary, map = DATA.acDist, c = DATA.constituencies;
  const rows = DATA.projDistricts.map((p) => {
    const acs = map.filter((a) => a.district === p.district).map((a) => ({ ...a, partly: a.overlap_pct < 90 }));
    const now = acs.length;
    return { district: p.district, old_district: p.old_district, acs, now, after: p.projected_seats, gain: p.projected_seats - now, pct: now ? (p.projected_seats - now) / now : 0,
      ppsNow: now ? p.population_2011 / now : null, ppsAfter: p.population_2011 / p.projected_seats, pop: p.population_2011,
      scNow: acs.filter((a) => a.reservation === 'SC').length, scAfter: DATA.scQuota.find((q) => q.district === p.district).sc_seats_commission_method, scModel: p.likely_sc, stNow: acs.filter((a) => a.reservation === 'ST').length, stAfter: p.likely_st };
  }).sort((a, b) => b.gain - a.gain || b.after - a.after);
  const scNow = c.filter((x) => x.reservation === 'SC').length, stNow = c.filter((x) => x.reservation === 'ST').length;
  const genNow = 119 - scNow - stNow, genAfter = S.total_seats - S.sc_seats - S.st_seats;
  const metro = ['Hyderabad', 'Medchal-Malkajgiri', 'Rangareddy'], mN = d3.sum(rows.filter((r) => metro.includes(r.district)), (r) => r.now), mA = d3.sum(rows.filter((r) => metro.includes(r.district)), (r) => r.after);
  const pct = (v) => (v * 100).toFixed(1) + '%', sg = (v) => (v > 0 ? '+' : '') + v;
  const summary = [
    ['Total Assembly seats', 119, S.total_seats, `${sg(S.total_seats - 119)} (+50%)`, '119 × 1.5 = 178.5, rounded to 179; some reports say 182'],
    ['Majority needed to form government', 60, Math.floor(S.total_seats / 2) + 1, sg(Math.floor(S.total_seats / 2) + 1 - 60), 'More than half of all seats'],
    ['General (unreserved) seats', genNow, genAfter, sg(genAfter - genNow), ''],
    ['SC-reserved seats', scNow, S.sc_seats, sg(S.sc_seats - scNow), `Follows SC population share (${S.sc_share}%, 2011)`],
    ['ST-reserved seats', stNow, S.st_seats, sg(S.st_seats - stNow), `Follows ST population share (${S.st_share}%, 2011)`],
    ['Seats reserved for women', 0, S.women_seats, sg(S.women_seats), 'One-third, by rotation; overlaps SC/ST seats'],
    ['People per seat (2011 census)', fmt.lakh(S.population_2011 / 119), fmt.lakh(S.population_2011 / S.total_seats), '−33%', 'Smaller seats: each MLA represents fewer people'],
    ['Electors per seat (2023 roll)', fmt.lakh(elect / 119), fmt.lakh(elect / S.total_seats), '−33%', 'Same voters, spread over more seats'],
    ['Assembly seats per Lok Sabha seat', 7, '6 or 7', '', `119 ÷ 17 today; ${S.total_seats} ÷ ${S.ls_seats} after`],
    ['Hyderabad metro seats', `${mN} (${pct(mN / 119)})`, `${mA} (${pct(mA / S.total_seats)})`, sg(mA - mN), 'Hyderabad + Medchal-Malkajgiri + Rangareddy districts'],
    ['Ministers allowed (15% cap)', '18', '≈27', '≈+9', 'Article 164(1A): ministers, incl. CM, capped at 15% of Assembly strength'],
  ];
  const top = rows[0], zero = rows.filter((r) => r.gain <= 0), above = rows.filter((r) => r.now && r.pct > 0.5);
  const m = rows.find((r) => r.district === 'Medchal-Malkajgiri');
  const insights = [
    `<b>Every seat gets smaller.</b> Today an MLA represents about ${fmt.lakh(S.population_2011 / 119)} people (2011 census); after, about ${fmt.lakh(S.population_2011 / S.total_seats)}. A party needs ${Math.floor(S.total_seats / 2) + 1} seats for a majority instead of 60.`,
    `<b>Growth decides who gains, not a flat 50%.</b> Seats follow 2011 population, so fast-growing districts gain more than half again and slow-growing ones less. ${above.length} districts grow by more than 50%; ${zero.length} gain nothing (${zero.map((r) => esc(r.district)).join(', ')}) because they already had more seats than their population share.`,
    `<b>${esc(top.district)} gains the most: ${top.now} → ${top.after}.</b> Today each of its seats holds about ${fmt.lakh(m.ppsNow)} people, the largest in the state, because suburban Hyderabad grew fastest after the 2001 census the current map uses.`,
    `<b>The Hyderabad metro takes ${mA - mN} of the ${S.total_seats - 119} new seats</b> (${mN} → ${mA}), raising its share of the House from ${pct(mN / 119)} to ${pct(mA / S.total_seats)}. Urban issues weigh more in a ${S.total_seats}-seat House.`,
    `<b>Reserved seats rise with population share:</b> SC ${scNow} → ${S.sc_seats}, ST ${stNow} → ${S.st_seats}. Some current SC seats near Hyderabad (e.g. Chevella, Secunderabad Cantonment) could lose reservation as their SC share falls; the Commission decides.`,
    `<b>Boundaries of almost every seat would change.</b> Today's results cannot be mapped onto new seats; the counts here only show where seats are likely to be added.`,
  ];
  return { rows, summary, insights, scNow, stNow, partly: map.filter((a) => a.overlap_pct < 90).length };
}

function dumbbell(el, rows0, seg) {
  let by = 'gain';
  const draw = () => {
    el.innerHTML = '';
    const rows = [...rows0].sort(by === 'gain' ? (a, b) => b.gain - a.gain || b.after - a.after : by === 'after' ? (a, b) => b.after - a.after : (a, b) => b.pct - a.pct || b.gain - a.gain);
    const W = Math.max(300, el.clientWidth), small = W < 560, rh = 21, L = small ? 120 : 170, R = small ? 74 : 120, H = rows.length * rh + 26;
    const x = d3.scaleLinear([0, d3.max(rows, (r) => Math.max(r.now, r.after))], [L, W - R]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Assembly seats today and projected, by district');
    svg.append('g').attr('transform', `translate(0,${H - 18})`).call(d3.axisBottom(x).ticks(small ? 4 : 8).tickSize(-(H - 22)).tickFormat(d3.format('d')))
      .call((g) => g.selectAll('line').style('stroke', 'var(--border)').style('opacity', 0.5)).call((g) => g.select('.domain').remove()).call((g) => g.selectAll('text').style('fill', 'var(--muted)'));
    rows.forEach((r, i) => {
      const y = i * rh + rh / 2 + 2;
      const g = svg.append('g').style('cursor', 'default')
        .on('pointermove', (ev) => tip(ev, tipRows(r.district, [['Seats today', r.now], ['Projected seats', r.after], ['Change', (r.gain > 0 ? '+' : '') + r.gain + (r.now ? ` (${Math.round(r.pct * 100)}%)` : '')], ['People per seat today', r.now ? fmt.lakh(r.ppsNow) : '—'], ['People per seat after', fmt.lakh(r.ppsAfter)], ['Population 2011', fmt.int(r.pop)]]))).on('pointerleave', () => tip());
      g.append('rect').attr('x', 0).attr('y', y - rh / 2).attr('width', W).attr('height', rh).style('fill', 'transparent');
      g.append('text').attr('x', L - 10).attr('y', y + 4).attr('text-anchor', 'end').style('fill', 'var(--text)').style('font-size', small ? '10.5px' : '11.5px').text(small && r.district.length > 18 ? r.district.replace('Hanumakonda + ', 'Hnk + ').replace('Jayashankar ', 'J. ').replace('Kumram Bheem ', 'K.B. ').replace('Bhadradri ', 'B. ') : r.district);
      g.append('line').attr('x1', x(r.now)).attr('x2', x(r.after)).attr('y1', y).attr('y2', y).style('stroke', 'var(--gold)').style('stroke-width', 3).style('opacity', 0.45);
      g.append('circle').attr('cx', x(r.now)).attr('cy', y).attr('r', 5).style('fill', 'var(--muted)');
      g.append('circle').attr('cx', x(r.after)).attr('cy', y).attr('r', 6).style('fill', 'var(--gold)');
      g.append('text').attr('x', x(Math.max(r.now, r.after)) + 11).attr('y', y + 4).style('fill', 'var(--text)').style('font-size', '11.5px')
        .text(`${r.now} → ${r.after}${r.gain ? ` (${r.gain > 0 ? '+' : ''}${r.gain})` : ''}`);
    });
  };
  seg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { by = b.dataset.s; seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }));
  draw(); let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => el.isConnected && draw(), 150); });
}

// ---------- projected reserved seats (Commission method for SC, concentration for ST) ----------
function reservedData() {
  const c = DATA.constituencies, R = DATA.resv;
  const one = R.filter((r) => r.status === 'One of two stays');
  const general = one.map((r) => {
    const acs = String(r.today_ac).split(';').map(Number);
    const out = r.proposed_seat.includes(' or ') ? acs : c.filter((x) => x.district_old && x.reservation === 'SC' && /would become general/.test(r.basis) && r.basis.includes(`(${x.ac})`)).map((x) => +x.ac);
    return { district: r.district, acs: out, either: r.proposed_seat.includes(' or ') };
  });
  return { scNow: c.filter((x) => x.reservation === 'SC').length, stNow: c.filter((x) => x.reservation === 'ST').length,
    newSC: R.filter((r) => r.category === 'SC' && r.status === 'New').length, newST: R.filter((r) => r.category === 'ST' && r.status === 'New').length, general };
}
const RV_COL = { 'Stays reserved': 'var(--ok, #4CAF7A)', 'One of two stays': '#E0A458', New: 'var(--gold)', 'Model alternative': 'var(--muted)' };
const CONF_COL = { High: '#4CAF7A', Medium: '#D4B36A', Low: '#94A3B8', 'Toss-up': '#E0A458' };
function reservedTable(view, RV) {
  let tab = 'SC', conf = 'all';
  const el = view.querySelector('#rv-table'), note = view.querySelector('#rv-note');
  const byAc = new Map(DATA.constituencies.map((x) => [+x.ac, x])), res = new Map(DATA.results.filter((r) => r.year === 2023).map((r) => [+r.ac, r]));
  const acLinks = (s) => String(s ?? '').split(';').filter(Boolean).map((n) => byAc.get(+n)).filter(Boolean).map((x) => `<a href="#/constituency/${x.ac}">${esc(x.name)}${x.reservation !== 'GEN' ? ` <small>(${x.reservation})</small>` : ''}</a>`).join(', ');
  const pill = (t, col) => `<span class="pill" style="border-color:${col};color:${col}">${esc(t)}</span>`;
  function draw() {
    if (tab === 'GEN') {
      const rows = RV.general.flatMap((g) => g.acs.map((n) => ({ g, x: byAc.get(n), r: res.get(n) })));
      el.innerHTML = `<table class="t"><thead><tr><th>Today's SC seat</th><th>District</th><th>Outlook</th><th>2023 winner</th><th class="n">Margin</th></tr></thead><tbody>${rows.map(({ g, x, r }) => `<tr><td><a href="#/constituency/${x.ac}"><b>${esc(x.name)}</b></a></td><td>${esc(g.district)}</td><td>${g.either ? pill('One of these two becomes general', '#E0A458') : pill('Likely becomes general', '#E08A6A')}</td><td>${r ? `${esc(r.winner)} <small style="color:var(--muted)">(${esc(r.winner_party)})</small>` : '—'}</td><td class="n">${r ? r.margin_pct.toFixed(1) + '%' : ''}</td></tr>`).join('')}</tbody></table>`;
      note.innerHTML = 'Under the Commission method these four districts drop from two SC seats to one, so one of today\'s two SC seats in each becomes general (open to all candidates). The projection model keeps both. Sitting SC MLAs there would need another reserved seat or would contest as general candidates.';
      return;
    }
    const rows = DATA.resv.filter((r) => r.category === tab && (conf === 'all' || (conf === 'Low' ? /Low|Toss/.test(r.confidence) : r.confidence === conf)));
    el.innerHTML = `<table class="t"><thead><tr><th class="n">#</th><th>Proposed ${tab} seat (core area)</th><th>District</th><th>Status</th><th>Confidence</th><th>Today's constituency</th><th>Why</th></tr></thead><tbody>${rows.map((r) => `<tr${r.status === 'Model alternative' ? ' style="opacity:.75"' : ''}><td class="n">${r.no ?? '—'}</td><td><b>${esc(r.proposed_seat)}</b></td><td>${esc(r.district)}</td><td>${pill(r.status, RV_COL[r.status])}</td><td>${pill(r.confidence, CONF_COL[r.confidence])}</td><td style="font-size:12.5px">${acLinks(r.today_ac) || '—'}</td><td style="font-size:12.5px;color:var(--muted);min-width:220px">${esc(r.basis)}</td></tr>`).join('')}</tbody></table>`;
    note.innerHTML = tab === 'SC'
      ? '<b>High</b>: reserved today and still the highest-share area. <b>Medium</b>: strong evidence (SC-reserved before 2008, or the district quota leaves one of two). <b>Low / toss-up</b>: the district is due the seat but the exact area needs mandal-level census data. Greyed rows are the projection model\'s alternatives (it gives SC seats to Jayashankar Bhupalpally and Wanaparthy instead of six Commission-method districts).'
      : 'ST seats follow the highest ST share statewide, so they stay in the agency (Gond, Koya) and Lambada belts. The 16th seat is the least certain: it could go to Lambada areas of Suryapet or Nagarkurnool, or the Amrabad Chenchu belt, instead.';
  }
  view.querySelectorAll('#rv-tab button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t; view.querySelectorAll('#rv-tab button').forEach((x) => x.setAttribute('aria-pressed', x === b)); view.querySelector('#rv-conf').style.visibility = tab === 'GEN' ? 'hidden' : ''; draw(); }));
  view.querySelectorAll('#rv-conf button').forEach((b) => b.addEventListener('click', () => { conf = b.dataset.c; view.querySelectorAll('#rv-conf button').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }));
  draw();
}

// ---------- clickable projection explorer: where the projected seats fall ----------
const PROJ_COL = { seats: ['#1E3550', '#D4B36A'], sc: ['#22324A', '#7AA2D6'], st: ['#21352C', '#4CAF7A'], women: ['#33263A', '#E08AB8'] };
function projExplorer(view) {
  const rows = DATA.projDistricts, by = new Map(rows.map((r) => [r.district, r]));
  const topo = DATA.distTopo, geoms = topo.objects.d.geometries;
  const names = [...new Set(geoms.map((g) => g.properties.district))];
  const shapes = names.map((n) => ({ type: 'Feature', properties: { district: n }, geometry: topojson.merge(topo, geoms.filter((g) => g.properties.district === n)) }));
  const lsSegs = DATA.projLS.map((s) => ({ ...s, parts: s.composition.split(',').map((p) => { const m = p.trim().match(/^(.+?)\s+(\d+)$/); return { district: m[1], n: +m[2] }; }) }));
  let mode = 'seats', lsSel = 1, sv = 'after', picked = null, scm = 'ec';
  const ecSC = new Map(DATA.scQuota.map((q) => [q.district, q.sc_seats_commission_method]));
  const scOf = (r) => (scm === 'ec' ? ecSC.get(r.district) : r.likely_sc);
  const namesOf = (d, cat) => DATA.resv.filter((x) => x.district === d && x.category === cat && x.status !== 'Model alternative').map((x) => x.proposed_seat);
  const scmSeg = view.querySelector('#proj-scm');
  const acsOf = (d) => DATA.acDist.filter((a) => a.district === d), nowOf = (d) => acsOf(d).length;
  const svSeg = view.querySelector('#proj-sv');
  const el = view.querySelector('#proj-map'), side = view.querySelector('#proj-side'), legend = view.querySelector('#proj-legend');

  function value(r) { return mode === 'seats' ? (sv === 'now' ? nowOf(r.district) : sv === 'change' ? r.projected_seats - nowOf(r.district) : r.projected_seats) : mode === 'sc' ? scOf(r) : mode === 'st' ? r.likely_st : r.projected_seats / 3; }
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
      const [a, b] = PROJ_COL[mode], mx = mode === 'seats' && sv !== 'change' ? d3.max(rows, (r) => Math.max(r.projected_seats, nowOf(r.district))) : d3.max(rows, value) || 1;
      const s = d3.scaleLinear([0, mx], [0, 1]);
      fill = (d) => { const v = value(by.get(d)); return mode !== 'seats' && mode !== 'women' && v === 0 ? 'color-mix(in srgb, var(--oth) 22%, var(--panel))' : d3.interpolateRgb(a, b)(0.18 + 0.82 * s(v)); };
      labelOf = (d) => { const v = value(by.get(d)); return mode === 'women' ? '~' + Math.round(v) : mode === 'seats' && sv === 'change' ? (v > 0 ? '+' + v : '0') : v || ''; };
      tipOf = (d) => { const r = by.get(d), n = nowOf(d); const base = [['Seats today (approx.)', n], ['Projected seats', r.projected_seats], ['Change', (r.projected_seats - n > 0 ? '+' : '') + (r.projected_seats - n)], ['Exact quota', r.exact_quota], ['Old district', r.old_district]];
        if (mode === 'sc') base.unshift([scm === 'ec' ? 'SC seats (Commission method)' : 'SC seats (model)', scOf(r)], ['SC population', r.sc_pct + '%'], ['Proposed', scm === 'ec' ? namesOf(d, 'SC').join('; ') || '—' : '—']);
        if (mode === 'st') base.unshift(['Proposed', namesOf(d, 'ST').join('; ') || '—']);
        if (mode === 'st') base.unshift(['Likely ST seats', r.likely_st], ['ST population', r.st_pct + '%']);
        if (mode === 'women') base.unshift(['Illustrative one-third', '~' + (r.projected_seats / 3).toFixed(1)]);
        return tipRows(d, base) + (r.notes && mode !== 'seats' && mode !== 'women' ? `<div class="r" style="display:block;margin-top:4px;max-width:260px">${esc(r.notes)}</div>` : ''); };
      const stops = d3.range(0, 1.01, 0.1).map((t) => d3.interpolateRgb(a, b)(0.18 + 0.82 * t));
      const title = { seats: sv === 'now' ? 'Assembly seats today (approx.)' : sv === 'change' ? 'Seats gained' : 'Projected Assembly seats', sc: 'Likely SC-reserved seats', st: 'Likely ST-reserved seats', women: "Women's seats (illustrative one-third)" }[mode];
      legend.innerHTML = `<h4>${title}</h4><div class="ramp" style="background:linear-gradient(90deg,${stops.join(',')})"></div><div class="ramp-l"><span>${mode === 'women' ? '~0' : 0}</span><span>${mode === 'women' ? '~' + Math.round(mx) : mode === 'seats' && sv === 'change' ? '+' + mx : mx}</span></div>${mode !== 'ls' ? '<div class="row" style="margin-top:6px"><span style="color:var(--muted)">Tap a district for detail</span></div>' : ''}`;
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
      .on('click', (ev, f) => { if (mode === 'ls') { const s = lsSegs.find((x) => x.parts.some((p) => p.district === f.properties.district)); if (s) { lsSel = s.no; draw(); sideLS(); } } else pick(f.properties.district); })
      .classed('sel', (f) => mode !== 'ls' && f.properties.district === picked);
    const kk = +gz.attr('data-k') > 1.15 ? +gz.attr('data-k') : 1;
    gz.append('g').selectAll('text').data(shapes).join('text').attr('transform', (f) => `translate(${path.centroid(f)}) scale(${1 / kk})`).attr('text-anchor', 'middle').attr('dy', '0.35em')
      .style('font-size', '11px').style('font-weight', 700).style('fill', '#fff').style('paint-order', 'stroke').style('stroke', 'rgba(11,18,28,.75)').style('stroke-width', '2.5px').style('pointer-events', 'none')
      .text((f) => labelOf(f.properties.district));
  }
  function list(items) { return `<div class="dev-list" style="max-height:440px;overflow:auto">${items}</div>`; }
  function sideDistricts() {
    const cfg = {
      seats: { h: sv === 'now' ? '119 Assembly seats today, by district' : sv === 'change' ? `Where the ${DATA.projSummary.total_seats - 119} new seats go` : `${DATA.projSummary.total_seats} Assembly seats by district`, p: 'Each district gets seats in proportion to its 2011 population (largest-remainder rounding). Today\'s counts place each current constituency in the district holding most of its area. Tap a district for its constituencies.', k: (r) => (sv === 'now' ? nowOf(r.district) : sv === 'change' ? r.projected_seats - nowOf(r.district) : r.projected_seats), f: () => true },
      sc: { h: `Where the ${DATA.projSummary.sc_seats} SC seats are likely`, p: scm === 'ec' ? 'Commission method: districts get SC seats in proportion to their SC population, then the highest-SC-share areas are reserved. Names are projected core areas.' : "Projection model: a judgement-based placement that keeps more of today's SC seats.", k: (r) => scOf(r), f: (r) => scOf(r) > 0 },
      st: { h: `Where the ${DATA.projSummary.st_seats} ST seats are likely`, p: 'State total follows the ST population share (9.07%). Agency and Lambada belts carry most ST seats; placement is judgement.', k: (r) => r.likely_st, f: (r) => r.likely_st > 0 },
      women: { h: `${DATA.projSummary.women_seats} seats for women`, p: "One-third of seats, including about one-third of SC and ST seats, are allotted by rotation, so which constituencies cannot be known yet. The map shows each district's one-third share only as an illustration.", k: (r) => '~' + Math.round(r.projected_seats / 3), f: () => true },
    }[mode];
    const items = rows.filter(cfg.f).sort((a, b) => (mode === 'women' ? b.projected_seats - a.projected_seats : cfg.k(b) - cfg.k(a) || b.projected_seats - a.projected_seats))
      .map((r) => `<a href="#/delimitation" data-d="${esc(r.district)}" onclick="return false"><time>${mode === 'seats' && sv === 'change' ? (cfg.k(r) > 0 ? '+' : '') + cfg.k(r) : cfg.k(r)}</time><span><b>${esc(r.district)}</b>${mode === 'seats' ? `<small style="color:var(--muted)"> · today ${nowOf(r.district)} → after ${r.projected_seats}</small>` : (mode === 'sc' && scm === 'ec') || mode === 'st' ? `<br><small style="color:var(--gold)">${esc(namesOf(r.district, mode.toUpperCase()).join(' · '))}</small>` : mode === 'sc' ? `<br><small style="color:var(--muted)">${esc(r.notes)}</small>` : `<small style="color:var(--muted)"> · ${esc(r.old_district)}</small>`}</span></a>`).join('');
    side.innerHTML = `<h3 style="font-family:var(--serif);font-weight:500;margin:0 0 6px">${cfg.h}</h3><p class="note" style="margin:0 0 10px">${cfg.p}</p>${list(items)}${mode === 'women' ? '<p class="note">' + evBadge('Statistical simulation') + ' Illustrative only.</p>' : ''}`;
    side.querySelectorAll('[data-d]').forEach((a) => a.addEventListener('click', () => pick(a.dataset.d)));
  }
  function pick(d) {
    picked = d; d3.select(el).selectAll('path.ac').classed('sel', (f) => f.properties.district === d);
    const r = by.get(d), acs = acsOf(d), n = acs.length, g = r.projected_seats - n;
    const res = (t) => acs.filter((a) => a.reservation === t).length;
    side.innerHTML = `<button type="button" class="iconbtn" id="pd-back" style="margin-bottom:10px">${icon('chevron-left')} All districts</button>
      <h3 style="font-family:var(--serif);font-weight:500;margin:0 0 2px">${esc(d)}</h3><p class="note" style="margin:0 0 10px">Old district: ${esc(r.old_district)} · population ${fmt.int(r.population_2011)} (2011)</p>
      <div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px">
        <div class="kpi" style="padding:10px"><div><b class="num" style="font-size:24px">${n}</b><span>Today</span></div></div>
        <div class="kpi" style="padding:10px"><div><b class="num" style="font-size:24px;color:var(--gold)">${r.projected_seats}</b><span>After</span></div></div>
        <div class="kpi" style="padding:10px"><div><b class="num" style="font-size:24px">${g > 0 ? '+' : ''}${g}</b><span>${n ? Math.round((g / n) * 100) + '%' : 'Change'}</span></div></div></div>
      <dl class="kv"><dt>Exact quota</dt><dd>${r.exact_quota} seats (2011 population ÷ state average)</dd><dt>People per seat</dt><dd>${n ? fmt.lakh(r.population_2011 / n) : '—'} today → ${fmt.lakh(r.population_2011 / r.projected_seats)} after</dd>
        <dt>SC seats</dt><dd>${res('SC')} today → ${ecSC.get(d)} (Commission method) / ${r.likely_sc} (model); SC ${r.sc_pct}% of population${namesOf(d, 'SC').length ? `<br><small style="color:var(--gold)">Proposed: ${esc(namesOf(d, 'SC').join(' · '))}</small>` : ''}</dd><dt>ST seats</dt><dd>${res('ST')} today → ${r.likely_st} likely; ST ${r.st_pct}% of population${namesOf(d, 'ST').length ? `<br><small style="color:var(--gold)">Proposed: ${esc(namesOf(d, 'ST').join(' · '))}</small>` : ''}</dd>
        <dt>Women (illustrative)</dt><dd>~${Math.round(r.projected_seats / 3)} of ${r.projected_seats}, by rotation</dd></dl>
      <h4 style="margin:12px 0 6px">Today's constituencies here</h4>
      <div class="dev-list" style="max-height:260px;overflow:auto">${acs.map((a) => `<a href="#/constituency/${a.ac}"><time>${a.ac}</time><span><b>${esc(a.name)}</b>${a.reservation !== 'GEN' ? ` <small>(${a.reservation})</small>` : ''}${a.overlap_pct < 90 ? `<br><small style="color:var(--muted)">${Math.round(a.overlap_pct)}% of its area here; rest mainly in ${esc(a.second_district)}</small>` : ''}</span></a>`).join('') || '<p class="note">None mainly inside this district today.</p>'}</div>
      ${r.notes ? `<p class="note">${esc(r.notes)}</p>` : ''}<p class="note">Projected. Where new boundaries fall inside the district is for the Delimitation Commission.</p>`;
    side.querySelector('#pd-back').onclick = () => { picked = null; d3.select(el).selectAll('path.ac').classed('sel', false); sideDistricts(); };
  }
  function sideLS() {
    side.innerHTML = `<h3 style="font-family:var(--serif);font-weight:500;margin:0 0 6px">26 projected Lok Sabha seats</h3><p class="note" style="margin:0 0 10px">Select a seat to see which districts its Assembly segments come from (numbers on the map). Names and boundaries are estimates.</p>
      ${list(lsSegs.map((s) => `<a href="#/delimitation" data-ls="${s.no}" onclick="return false" style="${s.no === lsSel ? 'background:var(--gold-soft);border-radius:6px' : ''}"><time>${s.no}</time><span><b>${esc(s.seat)}</b><br><small style="color:var(--muted)">${esc(s.projected_status)} · ${esc(s.confidence)} · ${esc(s.composition)}</small></span></a>`).join(''))}`;
    side.querySelectorAll('[data-ls]').forEach((a) => a.addEventListener('click', () => { lsSel = +a.dataset.ls; draw(); sideLS(); }));
    const cur = side.querySelector(`[data-ls="${lsSel}"]`); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  function set(m) {
    mode = m; picked = null; svSeg.style.display = m === 'seats' ? '' : 'none'; scmSeg.style.display = m === 'sc' ? '' : 'none';
    view.querySelectorAll('.proj-kpis [data-proj]').forEach((b) => b.setAttribute('aria-selected', b.dataset.proj === m));
    draw(); m === 'ls' ? sideLS() : sideDistricts();
  }
  view.querySelectorAll('.proj-kpis [data-proj]').forEach((b) => b.addEventListener('click', () => set(b.dataset.proj)));
  scmSeg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { scm = b.dataset.m; scmSeg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); picked ? pick(picked) : sideDistricts(); }));
  svSeg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { sv = b.dataset.v; svSeg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); picked ? pick(picked) : sideDistricts(); }));
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => el.isConnected && draw(), 150); });
  set('seats');
}
