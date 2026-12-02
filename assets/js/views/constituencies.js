import { DATA, fmt, icon, esc, pc, mainOf, srcLink, evBadge, partyTag, currentMember, printView, downloadCSV, CUTOFF } from '../core.js';
import { acMap, mapShell, wireMapControls, MAP_LAYERS, lines } from '../charts.js';

let state = { layer: 'winner', year: 2023, party: 'BRS', pc: false, district: true, sel: 96, sort: 'ac', dir: 1, q: '' };

export function render(view) {
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Interactive intelligence map</div><h1 class="h1">Constituencies <span style="color:var(--muted)">(119)</span></h1>
    <p class="lede">Boundaries from the 2008 delimitation. District lines show the ten pre-2016 districts; present-day district (33) boundaries are not in the boundary file and are not drawn.</p></div></header>
  <div class="map-side">
    <section class="card" id="mapcard">
      <div class="toggles no-print" style="margin-bottom:10px">
        <label>Layer <select class="sel" id="m-layer">${Object.entries(MAP_LAYERS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}<option value="infra" disabled>Public infrastructure — insufficient verified data</option><option value="socio" disabled>Socio-economic (seat level) — insufficient verified data</option></select></label>
        <label id="m-year-l">Year <select class="sel" id="m-year"><option>2023</option><option>2018</option><option>2014</option></select></label>
        <label id="m-party-l">Party <select class="sel" id="m-party">${['BRS', 'INC', 'BJP', 'AIMIM', 'TDP'].map((p) => `<option>${p}</option>`).join('')}</select></label>
        <label><input type="checkbox" id="m-dist" checked> District lines (old 10)</label>
        <label><input type="checkbox" id="m-pc"> Parliamentary constituencies</label>
        <input class="sel" id="m-q" type="search" placeholder="Find a seat…" list="aclist" style="width:160px"><datalist id="aclist">${DATA.constituencies.map((c) => `<option value="${esc(c.name)}">`).join('')}</datalist>
      </div>
      ${mapShell('bigmap', { tabs: false })}
    </section>
    <aside class="card" id="quick"></aside>
  </div>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>All constituencies</h2><p class="sub">Sort any column · select a row to open the research dossier</p></div>
    <div class="tools no-print" style="display:flex;gap:8px"><input class="sel" id="t-q" type="search" placeholder="Filter by seat, district, MLA"><button class="iconbtn" id="t-dl">${icon('download')} CSV</button></div></div>
    <div class="tw" style="max-height:560px"><table class="t" id="actable"><thead><tr>${[['ac', 'No.', 'n'], ['name', 'Constituency'], ['district_old', 'District (old)'], ['pc_name', 'Parliamentary'], ['winner_party', '2023 winner'], ['winner', 'MLA elected'], ['margin_pct', 'Margin', 'n'], ['brs_share', 'BRS %', 'n'], ['inc_share', 'INC %', 'n'], ['bjp_share', 'BJP %', 'n'], ['turnout', 'Turnout', 'n']].map(([k, l, c]) => `<th class="${c || ''}"><button data-k="${k}">${l}</button></th>`).join('')}</tr></thead><tbody></tbody></table></div></section>`;

  const el = view.querySelector('#bigmap');
  const ctl = acMap(el, { layer: state.layer, year: state.year, party: state.party, outlines: { pc: state.pc, district: state.district }, selected: state.sel, onSelect: (ac) => { state.sel = ac; quick(view, ac); }, height: Math.round(Math.min(720, el.clientWidth * 0.92)) });
  wireMapControls(view.querySelector('#mapcard'), ctl);
  const sync = () => { const L = MAP_LAYERS[state.layer]; view.querySelector('#m-year-l').style.display = L.years ? '' : 'none'; view.querySelector('#m-party-l').style.display = L.party ? '' : 'none'; ctl.set({ layer: state.layer, year: state.year, party: state.party, outlines: { pc: state.pc, district: state.district }, selected: state.sel }); };
  view.querySelector('#m-layer').value = state.layer; view.querySelector('#m-year').value = state.year; view.querySelector('#m-party').value = state.party;
  view.querySelector('#m-layer').onchange = (e) => { state.layer = e.target.value; sync(); };
  view.querySelector('#m-year').onchange = (e) => { state.year = +e.target.value; sync(); };
  view.querySelector('#m-party').onchange = (e) => { state.party = e.target.value; sync(); };
  view.querySelector('#m-dist').onchange = (e) => { state.district = e.target.checked; sync(); };
  view.querySelector('#m-pc').onchange = (e) => { state.pc = e.target.checked; sync(); };
  view.querySelector('#m-q').onchange = (e) => { const c = DATA.constituencies.find((x) => x.name.toLowerCase() === e.target.value.toLowerCase()); if (c) { state.sel = c.ac; ctl.focus(c.ac); quick(view, c.ac); } };
  sync(); quick(view, state.sel);

  const tb = view.querySelector('#actable tbody');
  const rows = DATA.res(2023).map((r) => ({ ...r, ...DATA.acById.get(r.ac) }));
  const drawTable = () => {
    const q = state.q.toLowerCase();
    const f = rows.filter((r) => !q || [r.name, r.district_old, r.winner, r.pc_name].some((v) => String(v).toLowerCase().includes(q)));
    f.sort((a, b) => (typeof a[state.sort] === 'string' ? a[state.sort].localeCompare(b[state.sort]) : a[state.sort] - b[state.sort]) * state.dir);
    tb.innerHTML = f.map((r) => `<tr data-href="#/constituency/${r.ac}" tabindex="0"><td class="n">${r.ac}</td><td><b>${esc(r.name)}</b> <span style="color:var(--muted)">${r.reservation !== 'GEN' ? r.reservation : ''}</span></td><td>${esc(r.district_old)}</td><td>${esc(r.pc_name)}</td><td>${partyTag(r.winner_party)}</td><td>${esc(r.winner)}</td><td class="n">${fmt.pct(r.margin_pct)}</td><td class="n">${fmt.pct(r.brs_share)}</td><td class="n">${fmt.pct(r.inc_share)}</td><td class="n">${fmt.pct(r.bjp_share)}</td><td class="n">${fmt.pct(r.turnout)}</td></tr>`).join('');
  };
  view.querySelectorAll('#actable th button').forEach((b) => b.addEventListener('click', () => { state.dir = state.sort === b.dataset.k ? -state.dir : 1; state.sort = b.dataset.k; drawTable(); }));
  view.querySelector('#t-q').oninput = (e) => { state.q = e.target.value; drawTable(); };
  view.querySelector('#t-dl').onclick = () => downloadCSV('telangana_constituencies_2023.csv', rows);
  drawTable();
}

function quick(view, ac) {
  const c = DATA.acById.get(ac), m = currentMember(ac), p = DATA.pollById.get(ac);
  const hist = [2014, 2018, 2023].map((y) => DATA.resAt(y, ac));
  view.querySelector('#quick').innerHTML = `<div class="eyebrow">Constituency ${ac} · ${c.reservation}</div><h2 style="font-family:var(--serif);font-weight:500;font-size:28px;margin:4px 0 2px">${esc(c.name)}</h2>
    <div class="facts"><span>${esc(c.district_old)} (old district)</span><span>${esc(c.pc_name)} PC</span><span>${esc(c.region)}</span></div>
    <div class="callout" style="margin:12px 0"><div style="font-size:12px;color:var(--muted)">Officially recorded MLA</div><div style="font-size:16px;font-weight:600">${esc(m.name)}</div><div>${partyTag(m.recorded)} <span style="color:var(--muted);font-size:12.5px">${esc(m.note)}</span></div></div>
    <div class="tw"><table class="t"><thead><tr><th>Year</th><th>Winner</th><th class="n">Margin</th><th class="n">Turnout</th></tr></thead><tbody>${hist.map((r) => `<tr><td>${r.year}</td><td>${partyTag(r.winner_party)}</td><td class="n">${fmt.pct(r.margin_pct)}</td><td class="n">${fmt.pct(r.turnout)}</td></tr>`).join('')}</tbody></table></div>
    <dl class="kv" style="margin-top:12px"><dt>Electors (2023)</dt><dd>${fmt.int(p.electors_total)}</dd><dt>Women / men turnout</dt><dd>${fmt.pct(p.turnout_women)} / ${fmt.pct(p.turnout_men)}</dd><dt>NOTA vs margin</dt><dd>${fmt.int(p.nota)} vs ${fmt.int(p.margin)}</dd><dt>Polling stations</dt><dd>${fmt.int(p.polling_stations)}</dd></dl>
    <a class="iconbtn gold" style="margin-top:14px;width:100%" href="#/constituency/${ac}">${icon('book-open')} Open research dossier</a>`;
}

export function renderDossier(view, ac) {
  ac = +ac; const c = DATA.acById.get(ac);
  if (!c) { view.innerHTML = `<div class="empty" style="margin-top:30px">No constituency ${esc(ac)}. <a class="link" href="#/constituencies">Back to all constituencies</a></div>`; return; }
  const m = currentMember(ac), p = DATA.pollById.get(ac), ch = DATA.changeById.get(ac), by = DATA.byelections.find((b) => b.ac === ac);
  const hist = [2014, 2018, 2023].map((y) => DATA.resAt(y, ac));
  const cands = (y) => DATA.candidates.filter((x) => x.year === y && x.ac === ac);
  const ls = DATA.ls24.find((r) => r.pc.replace(/\s|\(.*\)/g, '').toLowerCase() === c.pc_name.replace(/\s|\(.*\)/g, '').toLowerCase().replace('mahabubnagar', 'mahbubnagar'));
  view.innerHTML = `<header class="page-head dossier-head"><div><a class="link no-print" href="#/constituencies">${icon('chevron-left')} All constituencies</a>
      <div class="eyebrow" style="margin-top:10px">Constituency research dossier · No. ${ac}</div><h1 class="h1">${esc(c.name)} <span style="color:var(--muted);font-size:.55em">${c.reservation === 'GEN' ? 'General' : c.reservation}</span></h1>
      <div class="facts"><span>District (pre-2016): <b>${esc(c.district_old)}</b></span><span>Parliamentary constituency: <b>${esc(c.pc_name)}</b></span><span>Region: <b>${esc(c.region)}</b></span><span>Last verified: <b>${fmt.date(CUTOFF)}</b></span><span>After delimitation (projected): <a class="link" href="#/delimitation" title="See Reserved seats after delimitation"><b>${esc(resvOutlook(c))}</b></a></span></div></div>
    <div class="tools no-print" style="display:flex;gap:8px"><button class="iconbtn" id="prev" aria-label="Previous constituency">${icon('chevron-left')}</button><button class="iconbtn" id="next" aria-label="Next constituency">${icon('chevron-right')}</button><button class="iconbtn" id="dl">${icon('download')} CSV</button><button class="iconbtn gold" id="pr">${icon('printer')} Export dossier</button></div></header>
  <section class="grid g3">
    <div class="card"><div class="sub" style="margin:0">Officially recorded MLA</div><div class="big" style="margin:6px 0">${esc(m.name)}</div><div>${partyTag(m.recorded)}</div><p class="note">${esc(m.note)}${ch && ch.type !== 'By-election' ? `. ${esc(ch.change)}` : ''}</p>${by ? `<p class="note">${esc(by.vacancy)}; by-election ${fmt.date(by.date)} ${srcLink(by.source_id, true)}</p>` : ''}</div>
    <div class="card"><div class="sub" style="margin:0">2023 result</div><div class="big" style="margin:6px 0">${fmt.pct(hist[2].margin_pct)}</div><div>${partyTag(hist[2].winner_party)} over ${hist[2].runner_party} by ${fmt.int(hist[2].margin_votes)} votes</div><p class="note">Turnout ${fmt.pct(p.polling_pct, 2)} (ECI polling percentage) · ${hist[2].n_candidates} candidates · ${p.forfeited} lost deposit</p></div>
    <div class="card"><div class="sub" style="margin:0">Lok Sabha 2024 (${esc(c.pc_name)})</div><div class="big" style="margin:6px 0">${ls ? esc(ls.winner_2024) : '—'}</div><div>${ls ? `${esc(ls.mp_2024)} · margin ${ls.margin_pts} pts over ${ls.runner_2024}` : 'Insufficient verified data'}</div><p class="note">Result for the whole parliamentary constituency; this segment's own Lok Sabha figures are not yet in the database.</p></div>
  </section>
  <section class="grid g2" style="margin-top:16px">
    <div class="card"><div class="card-head"><div><h2>Party vote share, 2014–2023</h2><p class="sub">Assembly elections, share of all votes counted</p></div></div><div class="chart" id="d-share"></div>
      <div class="legend">${['BRS', 'INC', 'BJP', 'AIMIM', 'TDP'].filter((q) => hist.some((r) => r[q.toLowerCase() + '_share'] > 0)).map((q) => `<span><span class="sw" style="background:${pc(q)}"></span> ${q}</span>`).join('')}</div></div>
    <div class="card"><div class="card-head"><div><h2>Results and turnout history</h2></div>${evBadge('Official record')}</div>
      <div class="tw"><table class="t"><thead><tr><th>Year</th><th>Winner</th><th>Runner-up</th><th class="n">Margin</th><th class="n">Turnout</th><th class="n">Electors</th></tr></thead><tbody>${hist.map((r) => `<tr><td>${r.year}</td><td>${partyTag(r.winner_party)} ${esc(r.winner)}</td><td>${esc(r.runner)} (${r.runner_party})</td><td class="n">${fmt.int(r.margin_votes)}<br><small style="color:var(--muted)">${fmt.pct(r.margin_pct)}</small></td><td class="n">${fmt.pct(r.turnout)}</td><td class="n">${fmt.int(r.electors)}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Turnout here is votes counted ÷ electors, comparable across years. Sources: ${srcLink('tcpd', true)} (2014, 2018), ${srcLink('eci23', true)} (2023).</p></div>
  </section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Candidate-level results</h2></div><div class="seg no-print" id="cy">${[2023, 2018, 2014].map((y, i) => `<button type="button" data-y="${y}" aria-pressed="${i === 0}">${y}</button>`).join('')}</div></div><div id="cands"></div></section>
  <section class="grid g2" style="margin-top:16px">
    <div class="card"><div class="card-head"><div><h2>2023 polling profile</h2><p class="sub">ECI Constituency Data Summary</p></div>${evBadge('Official record')}</div>
      <dl class="kv"><dt>Electors (men · women · third gender)</dt><dd>${fmt.int(p.electors_men)} · ${fmt.int(p.electors_women)} · ${fmt.int(p.electors_tg)}</dd><dt>Voted (incl. postal)</dt><dd>${fmt.int(p.voters_total)} (${fmt.pct(p.polling_pct, 2)})</dd>
      <dt>Women's turnout</dt><dd>${fmt.pct(p.turnout_women, 2)}</dd><dt>Men's turnout</dt><dd>${fmt.pct(p.turnout_men, 2)}</dd><dt>Postal ballots</dt><dd>${fmt.int(p.voters_postal)}</dd><dt>NOTA</dt><dd>${fmt.int(p.nota)} ${p.nota > p.margin ? '<span class="pill" style="color:var(--gold-ink)">exceeds margin</span>' : ''}</dd>
      <dt>Polling stations</dt><dd>${fmt.int(p.polling_stations)} (${fmt.int(p.avg_electors_per_ps)} electors each)</dd><dt>Nominations filed · rejected · withdrawn</dt><dd>${p.nom_filed} · ${p.nom_rejected} · ${p.withdrawn}</dd><dt>Candidates · women · lost deposit</dt><dd>${p.contested} · ${p.contested_women} · ${p.forfeited}</dd></dl></div>
    <div class="card"><div class="card-head"><div><h2>Development and programme data</h2><p class="sub">Infrastructure, economy, education, health, programme delivery</p></div>${evBadge('Insufficient verified data')}</div>
      <p>No verified constituency-level dataset for infrastructure, economic, education or health indicators, or for scheme beneficiaries, is held in this platform. State-wide programmes (for example Rythu Bharosa, Mahalakshmi, Indiramma housing) apply here, but seat-level delivery figures are not published in a form that can be verified.</p>
      <p class="note">Nearest available resolution: state and present-day district estimates in <a class="link" href="#/socio">Socioeconomic Intelligence</a>. The boundary file maps this seat to the pre-2016 district of ${esc(c.district_old)} only.</p></div>
  </section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Sources for this dossier</h2></div></div>
    <ul class="insights"><li><span>${srcLink('eci23')}</span></li><li><span>${srcLink('tcpd')}</span></li><li><span>${srcLink('htgeo')}</span></li>${by ? `<li><span>${srcLink(by.source_id)}</span></li>` : ''}${ch && ch.type !== 'By-election' ? `<li><span>${srcLink('sf_speaker')}</span></li>` : ''}<li><span>${srcLink('wikils24')}</span></li></ul></section>`;

  lines(view.querySelector('#d-share'), ['BRS', 'INC', 'BJP', 'AIMIM', 'TDP'].filter((q) => hist.some((r) => r[q.toLowerCase() + '_share'] > 0)).map((q) => ({ key: q, color: pc(q), points: hist.map((r) => ({ x: String(r.year), y: r[q.toLowerCase() + '_share'] || null })) })), ['2014', '2018', '2023'], { height: 230, yDomain: [0, Math.max(60, d3.max(hist, (r) => Math.max(r.brs_share, r.inc_share, r.bjp_share, r.aimim_share, r.tdp_share)) + 5)], labels: false });
  const showC = (y) => { const L = cands(y).sort((a, b) => (a.party === 'NOTA') - (b.party === 'NOTA') || a.rank - b.rank); view.querySelector('#cands').innerHTML = `<div class="tw" style="max-height:380px"><table class="t"><thead><tr><th class="n">Rank</th><th>Candidate</th><th>Party</th><th>Sex</th><th class="n">Votes</th><th class="n">Share</th><th>Deposit</th></tr></thead><tbody>${L.map((x) => `<tr><td class="n">${x.rank || '—'}</td><td>${esc(x.candidate)}</td><td>${partyTag(x.party)}</td><td>${x.sex || '—'}</td><td class="n">${fmt.int(x.votes)}</td><td class="n">${fmt.pct(x.share, 2)}</td><td>${x.party === 'NOTA' ? '' : x.deposit_lost === true || x.deposit_lost === 'True' ? 'Lost' : 'Retained'}</td></tr>`).join('')}</tbody></table></div>`; };
  view.querySelectorAll('#cy button').forEach((b) => b.addEventListener('click', () => { view.querySelectorAll('#cy button').forEach((x) => x.setAttribute('aria-pressed', x === b)); showC(+b.dataset.y); }));
  showC(2023);
  view.querySelector('#pr').onclick = () => printView(`Constituency dossier: ${ac}. ${c.name}`);
  view.querySelector('#dl').onclick = () => downloadCSV(`ac_${ac}_${c.name.replace(/\W+/g, '_')}_candidates.csv`, DATA.candidates.filter((x) => x.ac === ac));
  view.querySelector('#prev').onclick = () => (location.hash = '#/constituency/' + (ac === 1 ? 119 : ac - 1));
  view.querySelector('#next').onclick = () => (location.hash = '#/constituency/' + (ac === 119 ? 1 : ac + 1));
}

// Projected reservation outlook for one of today's constituencies (see data/delimitation_reserved_projection.csv).
function resvOutlook(c) {
  const rows = (DATA.resv || []).filter((r) => r.status !== 'Model alternative' && String(r.today_ac ?? '').split(';').map(Number).includes(+c.ac));
  const stay = rows.find((r) => r.status === 'Stays reserved'); if (stay) return `stays ${stay.category} (${stay.confidence.toLowerCase()} confidence)`;
  const one = rows.find((r) => r.status === 'One of two stays');
  if (one) return one.proposed_seat.includes(' or ') ? 'SC or general: toss-up' : `likely stays ${one.category}`;
  if ((DATA.resv || []).some((r) => r.status === 'One of two stays' && new RegExp(`\\(${c.ac}\\) would become general`).test(r.basis))) return 'likely becomes general';
  const nw = rows.find((r) => r.status === 'New'); if (nw) return `area may anchor a new ${nw.category} seat (${nw.confidence.toLowerCase()} confidence)`;
  return c.reservation === 'GEN' ? 'likely stays general' : `reservation to be re-decided`;
}
