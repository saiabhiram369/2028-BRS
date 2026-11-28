import { DATA, fmt, icon, esc, pc, srcLink, evBadge, statusTag, partyTag, printView, downloadCSV, CUTOFF } from '../core.js';
import { lines, hbars } from '../charts.js';
import * as C from '../calc.js';
import { facts } from './overview.js';

export function renderLandscape(view) {
  const F = facts(), P = DATA.parties;
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Political landscape analysis</div><h1 class="h1">Political Landscape</h1>
    <p class="lede">The four parties with legislative representation, held to the same evidence standard. Facts are labelled by type; party statements are reported as statements.</p></div></header>
  <section class="card"><div class="card-head"><div><h2>Seats and vote share, side by side</h2><p class="sub">Assembly seats (bars) and vote share across Assembly and Lok Sabha elections</p></div></div>
    <div class="tw"><table class="t"><thead><tr><th>Party</th>${['2014 AE', '2018 AE', '2019 LS', '2023 AE', '2024 LS'].map((x) => `<th class="n">${x}</th>`).join('')}<th class="n">Assembly now</th></tr></thead><tbody>
    ${['INC', 'BRS', 'BJP', 'AIMIM'].map((p) => `<tr><td>${partyTag(p)}</td>${[[2014, 'Assembly'], [2018, 'Assembly'], [2019, 'Lok Sabha'], [2023, 'Assembly'], [2024, 'Lok Sabha']].map(([y, k]) => { const r = DATA.statewide.find((s) => s.year === y && s.kind === k && s.party === p); return `<td class="n"><b>${r ? r.seats : '—'}</b> <span style="color:var(--muted)">${r ? fmt.pct(r.share) : ''}</span></td>`; }).join('')}<td class="n"><b>${DATA.composition.find((c) => c.party === p)?.recorded_now ?? '—'}</b></td></tr>`).join('')}</tbody></table></div>
    <p class="note">Seats of 119 (Assembly) or 17 (Lok Sabha). "Assembly now" is the officially recorded composition, which counts ten BRS-elected MLAs who sit with INC as BRS.</p></section>
  <section class="grid g2" style="margin-top:16px">${['INC', 'BRS', 'BJP', 'AIMIM'].map((k) => profile(k, P[k])).join('')}</section>`;
  ['INC', 'BRS', 'BJP', 'AIMIM'].forEach((k) => lines(view.querySelector('#pl-' + k), [{ key: k, color: pc(k), points: [[2014, 'AE'], [2018, 'AE'], [2019, 'LS'], [2023, 'AE'], [2024, 'LS']].map(([y, t]) => ({ x: `${y} ${t}`, y: F.sh(y, k), hollow: t === 'LS' })) }], ['2014 AE', '2018 AE', '2019 LS', '2023 AE', '2024 LS'], { height: 150, yDomain: [0, 50] }));
}
function profile(k, p) {
  return `<article class="card"><div class="card-head"><div><div class="eyebrow" style="color:${pc(k)}">${k}</div><h2>${esc(p.name)}</h2><p class="sub">Founded ${esc(p.founded)} · ${esc(p.role_now)}</p></div></div>
    <div class="chart" id="pl-${k}"></div>
    <h4 style="margin:12px 0 6px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Documented record ${evBadge('Official record')}</h4><ul class="insights">${p.facts.map((f) => `<li><span>${esc(f)}</span></li>`).join('')}</ul>
    <dl class="kv" style="margin-top:12px"><dt>Alliances</dt><dd style="text-align:left">${esc(p.alliances)}</dd><dt>Stated positions ${evBadge('Political-party claim')}</dt><dd style="text-align:left">${esc(p.stated_positions)}</dd></dl>
    ${p.record_section ? `<div class="more"><a class="link" href="#/governance?gov=${encodeURIComponent(p.record_section)}">Governance record ${icon('arrow-right')}</a></div>` : '<p class="note">No state governance record to assess in Telangana.</p>'}</article>`;
}

let gstate = { gov: 'All', sector: 'All', status: 'All' };
export function renderGovernance(view, query) {
  if (query?.gov) gstate.gov = query.gov;
  const G = DATA.governance, govs = ['BRS (2014–2023)', 'INC (Dec 2023–present)'];
  const statuses = ['Implemented', 'Partially implemented', 'Announced', 'Not implemented', 'Insufficient evidence'];
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Governance intelligence and accountability</div><h1 class="h1">Governance &amp; Accountability</h1>
    <p class="lede">One method for both administrations. A commitment counts as implemented only when delivery is documented, not when it is announced. Government-reported outcomes are labelled as such.</p></div>
    <div class="tools no-print"><button class="iconbtn" id="g-dl">${icon('download')} CSV</button><button class="iconbtn" id="g-pr">${icon('printer')} Export assessment</button></div></header>
  <section class="grid g2">${govs.map((g) => { const v = G.filter((r) => r.government === g); return `<div class="card"><div class="card-head"><div><h2>${g}</h2><p class="sub">${v.length} tracked commitments</p></div></div>
    <div class="gbar" style="height:22px">${statuses.map((s) => { const n = v.filter((r) => r.status === s).length; return n ? `<span title="${s}: ${n}" style="width:${(n / v.length) * 100}%;background:${{ Implemented: 'var(--ok)', 'Partially implemented': 'var(--warn)', Announced: 'var(--info)', 'Not implemented': 'var(--bad)', 'Insufficient evidence': 'var(--faint)' }[s]}"></span>` : ''; }).join('')}</div>
    <div class="legend">${statuses.map((s) => `<span>${statusTag(s)} <b class="num" style="color:var(--text)">${v.filter((r) => r.status === s).length}</b></span>`).join('')}</div></div>`; }).join('')}</section>
  <div class="callout" style="margin:16px 0">${icon('shield-check')} <b>Reading this fairly.</b> BRS's record covers nine and a half years; INC's covers about three. Counts are of tracked commitments, chosen for scale and public salience, not a complete list. Both governments relied on optimistic revenue assumptions and on guaranteed or off-budget borrowing; neither has published independent outcome evaluations of its flagship schemes.</div>
  <section class="card"><div class="toggles no-print" style="margin-bottom:12px">
      <label>Government <select class="sel" id="f-gov"><option>All</option>${govs.map((g) => `<option>${g}</option>`).join('')}</select></label>
      <label>Sector <select class="sel" id="f-sec"><option>All</option>${[...new Set(G.map((r) => r.sector))].sort().map((s) => `<option>${s}</option>`).join('')}</select></label>
      <label>Status <select class="sel" id="f-st"><option>All</option>${statuses.map((s) => `<option>${s}</option>`).join('')}</select></label><span id="g-count" style="margin-left:auto"></span></div>
    <div class="tw" style="max-height:none"><table class="t gov-t"><colgroup><col style="width:19%"><col style="width:5%"><col style="width:7%"><col style="width:12%"><col style="width:11%"><col style="width:19%"><col style="width:15%"><col style="width:12%"></colgroup><thead><tr><th>Commitment</th><th>Government</th><th>Announced</th><th>Budget / spending</th><th>Status</th><th>Reported beneficiaries &amp; outcome</th><th>Gap</th><th>Evidence &amp; source</th></tr></thead><tbody id="g-body"></tbody></table></div>
    <p class="note">Verified on ${fmt.date(CUTOFF)}. "Insufficient verified data" means no reliable figure was found, not that nothing happened.</p></section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Public finance on the same footing</h2><p class="sub">Indicators that span both administrations</p></div></div><div id="fin"></div></section>`;
  const body = view.querySelector('#g-body');
  const draw = () => {
    const f = G.filter((r) => (gstate.gov === 'All' || r.government === gstate.gov) && (gstate.sector === 'All' || r.sector === gstate.sector) && (gstate.status === 'All' || r.status === gstate.status));
    view.querySelector('#g-count').textContent = `${f.length} of ${G.length}`;
    const na = (v) => (v === 'Insufficient verified data' || v == null ? '<span style="color:var(--faint);font-size:12px">Insufficient verified data</span>' : esc(v));
    body.innerHTML = f.map((r) => `<tr><td><b>${esc(r.commitment)}</b><br><small style="color:var(--muted)">${esc(r.sector)}</small></td><td>${esc(r.government.split(' ')[0])}</td><td class="num">${esc(r.announced)}</td><td>${na(r.budget_allocation)}${r.actual_expenditure && r.actual_expenditure !== 'Insufficient verified data' ? `<br><small style="color:var(--muted)">Spent: ${esc(r.actual_expenditure)}</small>` : ''}</td><td>${statusTag(r.status)}</td><td>${na(r.reported_beneficiaries)}${r.verified_outcome !== 'Insufficient verified data' ? `<br><small style="color:var(--muted)">${esc(r.verified_outcome)}</small>` : ''}</td><td>${esc(r.implementation_gap)}</td><td>${evBadge(r.evidence_class)}<br>${srcLink(r.source_id, true)}</td></tr>`).join('') || '<tr><td colspan="8"><div class="empty">No commitments match these filters.</div></td></tr>';
  };
  [['#f-gov', 'gov'], ['#f-sec', 'sector'], ['#f-st', 'status']].forEach(([s, k]) => { const el = view.querySelector(s); el.value = gstate[k]; el.onchange = () => { gstate[k] = el.value; draw(); }; });
  draw();
  const fin = DATA.socio.filter((s) => s.theme === 'Public finance');
  view.querySelector('#fin').innerHTML = `<div class="tw"><table class="t"><thead><tr><th>Indicator</th><th class="n">Value</th><th>Period</th><th>Note</th><th>Evidence</th></tr></thead><tbody>${fin.map((s) => `<tr><td>${esc(s.indicator)}</td><td class="n"><b>${fmt.int(s.value) === '0' ? s.value : (Math.abs(s.value) < 100 ? s.value : fmt.int(s.value))}</b> ${esc(s.unit)}</td><td>${esc(s.period)}</td><td>${esc(s.note)}</td><td>${evBadge(s.evidence_class)} ${srcLink(s.source_id, true)}</td></tr>`).join('')}</tbody></table></div>`;
  view.querySelector('#g-dl').onclick = () => downloadCSV('governance_commitments.csv', G);
  view.querySelector('#g-pr').onclick = () => printView('Governance performance assessment');
}

export function renderSocio(view) {
  const S = DATA.socio, get = (ind, period) => S.find((s) => s.indicator === ind && (!period || s.period.startsWith(period)));
  const pci = S.filter((s) => s.indicator === 'District per capita income').sort((a, b) => b.value - a.value);
  const gddp = S.filter((s) => s.indicator === 'Gross District Domestic Product').sort((a, b) => b.value - a.value);
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Telangana socio-economic intelligence</div><h1 class="h1">Socioeconomic Intelligence</h1>
    <p class="lede">Development indicators at the resolution the evidence allows. Most official series are state- or district-level; none is published for Assembly constituencies, so none is shown at that level.</p></div>
    <div class="tools no-print"><button class="iconbtn" id="s-pr">${icon('printer')} Export report</button></div></header>
  <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
    <div class="kpi">${icon('trending-up')}<div><b class="num">₹${get('GSDP at current prices', '2025').value} L Cr</b><span>GSDP 2025–26 (provisional) · state figure</span></div></div>
    <div class="kpi">${icon('users')}<div><b class="num">₹${fmt.int(get('Per capita income', '2025').value)}</b><span>Per capita income 2025–26 vs ₹${fmt.int(S.find((s) => s.geography === 'India').value)} India</span></div></div>
    <div class="kpi">${icon('scale')}<div><b class="num">${get('Outstanding liabilities').value}%</b><span>Outstanding liabilities, % of GSDP (2026–27 BE, PRS)</span></div></div>
    <div class="kpi">${icon('building-2')}<div><b class="num">₹${get('Total debt incl. entities and guarantees').value} L Cr</b><span>Total debt incl. guarantees, Dec 2025 (state report)</span></div></div></div>
  <section class="grid g2">
    <div class="card"><div class="card-head"><div><h2>District per capita income</h2><p class="sub">Ten highest districts published (SEO 2026); 23 other districts: insufficient verified data</p></div>${evBadge('Government-reported claim')}</div><div class="chart" id="pci"></div>
      <p class="note">Rangareddy's figure is about ${(pci[0].value / pci[1].value).toFixed(1)}× Hyderabad's and reflects where output is recorded, not household incomes. Lowest named in 2023–24: Vikarabad, ₹1,80,241. Source: ${srcLink('siasat_seo26', true)}.</p></div>
    <div class="card"><div class="card-head"><div><h2>Gross District Domestic Product</h2><p class="sub">2024–25 (first revised), ₹ crore</p></div>${evBadge('Government-reported claim')}</div><div class="chart" id="gddp"></div>
      <p class="note">Three districts around Hyderabad (Rangareddy, Hyderabad, Medchal-Malkajgiri) account for the largest outputs. Independent data journalism finds peripheral districts lag on income and household amenities (${srcLink('hindu_dist', true)}).</p></div>
  </section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Indicator register</h2><p class="sub">Every indicator with its period, geography, resolution and evidence class</p></div></div>
    <div class="tw" style="max-height:520px"><table class="t"><thead><tr><th>Theme</th><th>Indicator</th><th class="n">Value</th><th>Period</th><th>Geography</th><th>Resolution</th><th>Evidence</th></tr></thead><tbody>${S.map((s) => `<tr><td>${esc(s.theme)}</td><td>${esc(s.indicator)}${s.note ? `<br><small style="color:var(--muted)">${esc(s.note)}</small>` : ''}</td><td class="n">${Math.abs(s.value) < 100 ? s.value : fmt.int(s.value)} <small>${esc(s.unit)}</small></td><td>${esc(s.period)}</td><td>${esc(s.geography)}</td><td>${esc(s.resolution)}</td><td>${evBadge(s.evidence_class)}<br>${srcLink(s.source_id, true)}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="grid g3" style="margin-top:16px">
    <div class="card"><h3>Correlation is not causation</h3><p class="note">Turnout, income and voting are not plotted against each other here: constituency-level income data do not exist, and district averages cannot be assigned to seats whose boundaries cross districts.</p></div>
    <div class="card"><h3>Health and education signals</h3><p class="note">Institutional deliveries are high (97%) but C-sections are 60.7% of deliveries against 21.5% nationally; CAG found a 69% shortage of Community Health Centres. An independent analysis puts per capita education spending 38% below the all-India average (${srcLink('tif_reddy', true)}).</p></div>
    <div class="card"><h3>Not yet in the platform</h3><p class="note">Unemployment (PLFS), agricultural productivity, drinking-water service levels, environment and transport series. Each needs an official district table before it can be added.</p></div>
  </section>`;
  hbars(view.querySelector('#pci'), pci.map((s) => ({ label: s.geography, value: s.value })), { valueFmt: (v) => '₹' + fmt.int(v), labelW: 140 });
  hbars(view.querySelector('#gddp'), gddp.map((s) => ({ label: s.geography, value: s.value, color: 'color-mix(in srgb, var(--gold) 70%, var(--info))' })), { valueFmt: (v) => '₹' + fmt.int(v), labelW: 140 });
  view.querySelector('#s-pr').onclick = () => printView('Regional socio-economic report');
}

let tstate = { cat: 'All', q: '' };
export function renderTimeline(view) {
  const T = [...DATA.timeline].sort((a, b) => (a.date < b.date ? 1 : -1)), cats = [...new Set(T.map((e) => e.category))].sort();
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Political developments and research timeline</div><h1 class="h1">Developments Timeline</h1>
    <p class="lede">Source-backed events, newest first. Each carries its institution and verification status. A representative's declared affiliation is kept separate from their officially recognised legislative status.</p></div>
    <div class="tools no-print"><button class="iconbtn" id="t-dl">${icon('download')} CSV</button></div></header>
  <div class="toggles no-print" style="margin-bottom:12px"><label>Category <select class="sel" id="t-cat"><option>All</option>${cats.map((c) => `<option>${c}</option>`).join('')}</select></label><input class="sel" id="t-q" type="search" placeholder="Search events"></div>
  <section class="card"><div class="tw" style="border:0"><table class="t"><thead><tr><th>Date</th><th>Event</th><th>Institution</th><th>Category</th><th>Verification</th><th>Source</th></tr></thead><tbody id="t-body"></tbody></table></div></section>`;
  const draw = () => {
    const q = tstate.q.toLowerCase();
    view.querySelector('#t-body').innerHTML = T.filter((e) => (tstate.cat === 'All' || e.category === tstate.cat) && (!q || (e.headline + e.detail + e.institution).toLowerCase().includes(q)))
      .map((e) => `<tr><td class="num" style="white-space:nowrap">${fmt.date(e.date)}${e.date > CUTOFF ? '<br><span class="pill">Scheduled</span>' : ''}</td><td><b>${esc(e.headline)}</b><br><span style="color:var(--muted)">${esc(e.detail)}</span></td><td>${esc(e.institution)}</td><td>${esc(e.category)}</td><td>${evBadge(e.evidence_class)}</td><td>${srcLink(e.source_id, true)}</td></tr>`).join('');
  };
  const c = view.querySelector('#t-cat'); c.value = tstate.cat; c.onchange = () => { tstate.cat = c.value; draw(); };
  view.querySelector('#t-q').oninput = (e) => { tstate.q = e.target.value; draw(); };
  view.querySelector('#t-dl').onclick = () => downloadCSV('telangana_timeline.csv', T);
  draw();
}
