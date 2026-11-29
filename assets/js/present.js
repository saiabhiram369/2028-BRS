// Executive presentation mode: ten full-screen chapters with presenter notes and keyboard control.
import { DATA, fmt, icon, esc, pc, mainOf, evidence, srcLink } from './core.js';
import { seatBars, lines, hbars, acMap } from './charts.js';
import * as C from './calc.js';
import { facts } from './views/overview.js';

let idx = 0, root, slides = [], onClose;
const big = (n, l) => `<div><div style="font-family:var(--serif);font-size:clamp(34px,4vw,64px);line-height:1;color:#F1F4F8">${n}</div><div style="color:#94A3B8;font-size:15px;margin-top:6px">${l}</div></div>`;

function chapters() {
  const F = facts();
  const gv = (g) => { const v = DATA.governance.filter((r) => r.government === g); return { n: v.length, imp: v.filter((r) => r.status === 'Implemented').length, part: v.filter((r) => r.status === 'Partially implemented').length, not: v.filter((r) => r.status === 'Not implemented').length }; };
  const B = gv('BRS (2014–2023)'), I = gv('INC (Dec 2023–present)');
  const bt = C.backtest(DATA.results, 2018, 2023, 'uniform'), bt2 = C.backtest(DATA.results, 2014, 2018, 'uniform');
  return [
    { t: 'Telangana at a Glance', i: `119 Assembly constituencies, ${fmt.crore(F.elect)} electors and ${fmt.pct(F.polling23, 1)} turnout in 2023. This platform consolidates every result since statehood into one verified database.`,
      vis: (el) => { el.innerHTML = `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:40px 48px">${big('119', 'Assembly constituencies · 88 GEN, 19 SC, 12 ST')}${big('17', 'Lok Sabha constituencies')}${big(fmt.crore(F.elect), 'Electors, 2023')}${big(fmt.int(d3.sum(DATA.polling, (p) => p.polling_stations)), 'Polling stations, 2023')}${big('5', 'Statewide elections analysed (2014–2024)')}${big(String(DATA.sources.length), 'Registered sources')}</div>`; },
      ev: { what: 'Scope: Assembly 2014, 2018, 2023; Lok Sabha 2019, 2024; by-elections; 2026 urban local bodies.', evidence: 'ECI, TCPD and State Election Commission data, validated by automated tests.', limits: 'Present-day district boundaries and seat-level development data are not included.' },
      n: 'Open by framing the platform as research infrastructure, not a campaign tool. Emphasise that every number on screen traces to a named source.' },
    { t: 'The Electoral Evolution', i: 'BRS won 63 and then 88 seats; in 2023 INC formed the government with 64. Two by-elections since have moved two more seats to INC.',
      vis: (el) => { const rows = [2014, 2018, 2023].map((y) => ({ label: String(y), parts: C.seatsMain(C.seatCounts(DATA.results, y)) })); const now = {}; DATA.composition.forEach((r) => (now[mainOf(r.party)] = (now[mainOf(r.party)] || 0) + r.recorded_now)); rows.push({ label: 'Now', parts: now }); seatBars(el, rows); },
      ev: { what: 'Seats: 2014 BRS 63 · 2018 BRS 88 · 2023 INC 64.', evidence: 'Computed seat by seat from candidate-level files; matches declared results.', limits: '"Now" counts ten BRS-elected MLAs aligned with INC as BRS, as the Assembly does.' },
      n: 'Point to the majority line at 60. Note the officially recorded House versus functional alignment — the distinction matters for any legislative analysis.' },
    { t: 'The Changing Political Landscape', i: `Vote shares move differently in state and national contests: BRS polled ${fmt.pct(F.sh(2023, 'BRS'))} in the 2023 Assembly poll and ${fmt.pct(F.sh(2024, 'BRS'))} in the 2024 Lok Sabha poll, while BJP rose to ${fmt.pct(F.sh(2024, 'BJP'))}.`,
      vis: (el) => lines(el, ['INC', 'BRS', 'BJP', 'AIMIM'].map((p) => ({ key: p, color: pc(p), points: [[2014, 'AE'], [2018, 'AE'], [2019, 'LS'], [2023, 'AE'], [2024, 'LS']].map(([y, k]) => ({ x: `${y} ${k}`, y: F.sh(y, p), hollow: k === 'LS' })) })), ['2014 AE', '2018 AE', '2019 LS', '2023 AE', '2024 LS'], { height: 380, yDomain: [0, 50], labels: false }),
      ev: { what: 'Hollow markers are Lok Sabha results.', evidence: 'Assembly: computed; Lok Sabha: ECI figures via a secondary compilation.', limits: 'Aggregate shifts are not evidence of individual voters switching.' },
      n: 'Avoid reading the 2024 result as a forecast for 2028; it is a different contest. The 2026 urban polls (INC 39.1%, BRS 28.8%, BJP 15.7%) are a closer state-level signal.' },
    { t: 'Regional Intelligence', i: (() => { const R = F.byRegion; return `In 2023 BRS won ${R.get('Hyderabad').BRS + R.get('Rangareddy').BRS} of 29 seats in Hyderabad and Rangareddy; INC won ${R.get('North').INC + R.get('South').INC} of 90 elsewhere. The verdict was geographic.`; })(),
      vis: (el) => { el.parentElement.style.position = 'relative'; el.parentElement.insertAdjacentHTML('beforeend', '<div class="map-legend" style="right:0;bottom:6%;background:#131F2C;border-color:#2B3948;color:#F1F4F8"></div>'); acMap(el, { layer: 'winner', year: 2023, compact: true, height: Math.min(window.innerHeight * 0.62, 620) }); },
      ev: { what: 'Winners by constituency, 2023, with pre-2016 district lines.', evidence: 'ECI results on 2008 boundaries (Hindustan Times Labs geodata).', limits: 'Regions use old districts; present-day districts are not drawn.' },
      n: 'Switch to the desktop map afterwards to show margin, turnout and women-versus-men layers if the audience asks.' },
    { t: 'Constituency Deep Dive', i: (() => { const r = DATA.resAt(2023, 96), p = DATA.pollById.get(96); return `Thungathurthi (SC): ${r.winner_party} won by ${fmt.int(r.margin_votes)} votes on ${fmt.pct(p.polling_pct)} turnout — one of 119 dossiers combining results, candidates and polling detail.`; })(),
      vis: (el) => { const h = [2014, 2018, 2023].map((y) => DATA.resAt(y, 96)); el.innerHTML = '<div id="pv-c"></div>'; lines(el.firstChild, ['BRS', 'INC', 'BJP'].map((q) => ({ key: q, color: pc(q), points: h.map((r) => ({ x: String(r.year), y: r[q.toLowerCase() + '_share'] })) })), ['2014', '2018', '2023'], { height: 360, yDomain: [0, 70] }); },
      ev: { what: 'BRS won Thungathurthi in 2014 and 2018; INC won it in 2023.', evidence: 'Candidate-level results and ECI Form 8 polling summary.', limits: 'No verified seat-level development data; programme delivery is reported statewide.' },
      n: 'Offer to open any constituency the audience names — the dossier exports to PDF.' },
    { t: 'Governance and Accountability', i: `One method for both governments. BRS (2014–23): ${B.imp} of ${B.n} tracked commitments implemented, ${B.part} partly, ${B.not} not. INC (since Dec 2023): ${I.imp} of ${I.n} implemented, ${I.part} partly, ${I.not} not.`,
      vis: (el) => hbars(el, [{ label: 'BRS implemented', value: B.imp, color: 'var(--ok)' }, { label: 'BRS partial', value: B.part, color: 'var(--warn)' }, { label: 'BRS not implemented', value: B.not, color: 'var(--bad)' }, { label: 'INC implemented', value: I.imp, color: 'var(--ok)' }, { label: 'INC partial', value: I.part, color: 'var(--warn)' }, { label: 'INC not implemented', value: I.not, color: 'var(--bad)' }], { labelW: 180, barH: 30 }),
      ev: { what: 'Tracked commitments with standard status labels.', evidence: 'CAG, PRS, court records and journalism; government figures labelled as claims.', limits: 'Tenures differ (9.5 years vs ~3); the list is selective, not exhaustive.' },
      n: 'Stress the symmetry: Kaleshwaram and the unemployment allowance for BRS; the Rs 2,500 women\'s payment and pensions for INC. Both administrations rely on guaranteed borrowing.' },
    { t: "Telangana's Development Priorities", i: 'Per capita income is about 1.9 times the national figure, but output is concentrated around Hyderabad: Rangareddy\'s per capita figure is more than twice any other published district.',
      vis: (el) => hbars(el, DATA.socio.filter((s) => s.indicator === 'District per capita income').sort((a, b) => b.value - a.value).map((s) => ({ label: s.geography, value: s.value })), { valueFmt: (v) => '₹' + fmt.int(v), labelW: 170, barH: 24 }),
      ev: { what: 'Top ten districts by per capita income (SEO 2026).', evidence: 'Government statistics as reported; PRS for fiscal indicators.', limits: 'Only ten districts published in sources found; no constituency-level series exists.' },
      n: 'Use this to show resolution discipline: we show district data as district data and never assign it to constituencies.' },
    { t: 'Statistical Scenario Laboratory', i: `Transparent "what if" modelling, back-tested: uniform swing called ${(bt2.accuracy * 100).toFixed(0)}% of seats in 2014→2018 but ${(bt.accuracy * 100).toFixed(0)}% in 2018→2023 — which is why every simulation carries an uncertainty range.`,
      vis: (el) => { const sig = C.swingDeviation(DATA.results, 2018, 2023), mc = C.monteCarlo(DATA.res(2023), {}, sig, 2, 400); el.innerHTML = `<div>${Object.entries(mc.summary).map(([p, s]) => `<div style="display:grid;grid-template-columns:90px 1fr 120px;gap:14px;align-items:center;margin:16px 0;font-size:18px"><b>${p}</b><div style="position:relative;height:22px"><span style="position:absolute;top:9px;height:4px;left:${(s.lo / 119) * 100}%;width:${((s.hi - s.lo) / 119) * 100}%;background:${pc(p)}"></span><span style="position:absolute;top:0;width:4px;height:22px;left:${(s.median / 119) * 100}%;background:${pc(p)}"></span><span style="position:absolute;top:-6px;bottom:-6px;left:${(60 / 119) * 100}%;border-left:1px dashed var(--gold)"></span></div><span class="num">${Math.round(s.median)} (${Math.round(s.lo)}–${Math.round(s.hi)})</span></div>`).join('')}<p style="color:#94A3B8">Replay of 2023 with historical seat-level noise: median and 90% interval. A simulation, not a prediction.</p></div>`; },
      ev: { what: 'Uniform/proportional swing, turnout scenarios, Monte Carlo uncertainty.', evidence: 'Reproducible (seeded), tested calculations on official results.', limits: 'No polls, alliances or candidate effects; not a 2028 forecast.' },
      n: 'If time allows, open the laboratory live and move one slider to show seats changing hands on the map.' },
    { t: 'The Technology', i: 'Static, auditable architecture: raw official files → reproducible build scripts → validated, version-controlled datasets → tested analytics → this interface and its reports.',
      vis: (el) => { const box = (t, s) => `<div style="border:1px solid #2B3948;border-radius:10px;padding:16px;background:#131F2C"><div style="color:var(--gold);font-size:12px;letter-spacing:.16em;text-transform:uppercase">${t}</div><div style="margin-top:6px;color:#D6DEE8;font-size:15px">${s}</div></div>`; el.innerHTML = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${box('Sources', 'ECI, TCPD, SEC, CAG, PRS, courts, press')}${box('Ingestion', 'Python build scripts; PDF and spreadsheet parsers')}${box('Validation', 'Automated tests: totals, margins, seat counts, citations')}${box('Datasets', `${Object.keys(DATA).length > 0 ? 16 : 0} CSV/JSON files, documented schemas`)}${box('Analytics', 'Swing models, Monte Carlo, back-tests (unit-tested)')}${box('Delivery', 'Interactive maps, dossiers, PDF/CSV export, GitHub Pages')}</div>`; },
      ev: { what: 'No server, no keys, no tracking.', evidence: 'All code and data are in the public repository.', limits: 'A generative assistant would need a secure server; a grounded, structured assistant is provided instead.' },
      n: 'Mention that rebuilding every dataset takes one command and that tests run on every change.' },
    { t: 'Institutional Research Applications', i: 'The same engine supports constituency briefings, governance tracking on a common standard, delimitation analysis as seat numbers change, and transparent scenario testing.',
      vis: (el) => { el.innerHTML = `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:16px;font-size:20px">${['Constituency briefing dossiers for all 119 seats', 'Commitment tracking with evidence classes and sources', 'Electoral-roll revision (SIR) monitoring by seat', 'Delimitation readiness: Lok Sabha 17 → 26 and Assembly ~179 if the bills pass', 'Booth-level (Form 20) extension for local analysis'].map((x) => `<li style="display:flex;gap:14px;align-items:baseline"><span style="width:9px;height:9px;border-radius:50%;background:var(--gold);flex:none"></span>${x}</li>`).join('')}</ul>`; },
      ev: { what: 'Next research steps are listed in the repository README.', evidence: '—', limits: 'Each extension requires new official data before it can be shown.' },
      n: 'Close by inviting questions; offer the dossier for any seat and the governance table as handouts.' },
  ];
}

export function openPresentation(n = 0, closeCb) {
  onClose = closeCb;
  root = document.getElementById('present');
  slides = chapters();
  root.innerHTML = `<div class="p-top"><span class="brand-t">TELANGANA 2028</span><span>Executive presentation</span><span style="margin-left:auto" id="p-count"></span><button class="iconbtn" id="p-x" aria-label="Exit presentation (Esc)" style="background:#131F2C;border-color:#2B3948;color:#F1F4F8">${icon('x')}</button></div>
    <div class="p-prog"><span id="p-bar"></span></div><div class="stage" id="stage">${slides.map((s, i) => `<section class="slide" aria-roledescription="slide" aria-label="Chapter ${i + 1}: ${esc(s.t)}"><div><div class="chap">Chapter ${String(i + 1).padStart(2, '0')}</div><h2>${esc(s.t)}</h2><p class="insight">${s.i}</p>${evidence(s.ev)}</div><div class="vis"><div class="chart"></div></div></section>`).join('')}
    <div class="notes" id="notes"></div></div>
    <div class="p-bot"><button id="p-prev" aria-label="Previous chapter">${icon('chevron-left')}</button><button id="p-next" aria-label="Next chapter">${icon('chevron-right')}</button>
    <div class="chapters">${slides.map((_, i) => `<button data-i="${i}" aria-label="Chapter ${i + 1}">${String(i + 1).padStart(2, '0')}</button>`).join('')}</div>
    <button id="p-notes">${icon('notebook-pen')} Notes (N)</button><button id="p-fs">${icon('maximize')} Full screen (F)</button></div>`;
  root.classList.add('on'); document.body.style.overflow = 'hidden';
  root.querySelector('#p-x').onclick = close; root.querySelector('#p-prev').onclick = () => go(idx - 1); root.querySelector('#p-next').onclick = () => go(idx + 1);
  root.querySelectorAll('.chapters button').forEach((b) => (b.onclick = () => go(+b.dataset.i)));
  root.querySelector('#p-notes').onclick = () => root.querySelector('#notes').classList.toggle('on');
  root.querySelector('#p-fs').onclick = fullscreen;
  document.addEventListener('keydown', keys);
  go(n, true);
}
function go(n, first) {
  idx = Math.max(0, Math.min(slides.length - 1, n));
  const els = root.querySelectorAll('.slide');
  els.forEach((s, i) => { s.classList.toggle('on', i === idx); s.classList.toggle('prev', i < idx); });
  const vis = els[idx].querySelector('.vis .chart');
  if (!vis.dataset.done) { vis.dataset.done = 1; requestAnimationFrame(() => slides[idx].vis(vis)); }
  root.querySelector('#p-bar').style.width = ((idx + 1) / slides.length) * 100 + '%';
  root.querySelector('#p-count').textContent = `${idx + 1} / ${slides.length}`;
  root.querySelectorAll('.chapters button').forEach((b, i) => b.setAttribute('aria-current', i === idx));
  root.querySelector('#notes').innerHTML = `<b>Presenter notes — Chapter ${idx + 1}.</b> ${esc(slides[idx].n)}`;
  if (!first) history.replaceState(null, '', '#/present/' + (idx + 1));
}
function keys(e) {
  if (!root?.classList.contains('on')) return;
  if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(idx + 1); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(idx - 1); }
  else if (e.key === 'Home') go(0); else if (e.key === 'End') go(slides.length - 1);
  else if (e.key === 'Escape' && !document.fullscreenElement) close();
  else if (e.key.toLowerCase() === 'n') root.querySelector('#notes').classList.toggle('on');
  else if (e.key.toLowerCase() === 'f') fullscreen();
  else if (/^[0-9]$/.test(e.key)) go(e.key === '0' ? 9 : +e.key - 1);
}
function fullscreen() { if (document.fullscreenElement) document.exitFullscreen?.(); else root.requestFullscreen?.().catch(() => {}); }
function close() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  root.classList.remove('on'); root.innerHTML = ''; document.body.style.overflow = ''; document.removeEventListener('keydown', keys);
  if (onClose) onClose();
}
