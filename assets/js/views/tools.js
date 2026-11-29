import { DATA, fmt, icon, esc, pc, mainOf, srcLink, evBadge, statusTag, partyTag, printView, downloadCSV, CUTOFF } from '../core.js';
import * as C from '../calc.js';
import { facts } from './overview.js';

// ---------- Research assistant: answers computed from the verified database, with citations ----------
const EXAMPLES = [
  'How did the Assembly composition change between 2014 and 2023?', 'Which constituencies had the narrowest margins in 2023?', 'How does voter turnout vary across election years?',
  'What are the documented outcomes of agricultural programmes?', 'What indicators are available for Rangareddy district?', 'How are the simulations calculated?',
  'Where did NOTA exceed the winning margin?', 'What is the status of delimitation?', 'Tell me about Thungathurthi',
];
function answer(qRaw) {
  const q = qRaw.toLowerCase(), F = facts();
  const ac = DATA.constituencies.find((c) => q.includes(c.name.toLowerCase().replace(/\s*\(.*\)/, '')));
  const yr = (q.match(/20(14|18|23)/) || [])[0];
  if (/composition|seats? (change|won)|house|assembly strength/.test(q)) {
    const s = [2014, 2018, 2023].map((y) => [y, F.seats(y)]);
    return { a: `${s.map(([y, v]) => `<b>${y}</b>: BRS ${v.BRS}, INC ${v.INC}, BJP ${v.BJP}, AIMIM ${v.AIMIM}, others ${v.Others}`).join('<br>')}<br><b>Recorded now</b>: ${DATA.composition.map((c) => `${c.party} ${c.recorded_now}`).join(', ')}.`, ev: 'Official record', src: ['eci23', 'tcpd', 'sf_speaker'], lim: 'Ten BRS-elected MLAs aligned with INC remain BRS on the Assembly\'s books and are counted as BRS.' };
  }
  if (/narrow|closest|close contest|smallest margin/.test(q)) {
    const y = +(yr || 2023), L = [...DATA.res(y)].sort((a, b) => a.margin_pct - b.margin_pct).slice(0, 10);
    return { a: `Ten narrowest margins in ${y}:<ol>${L.map((r) => `<li><a class="link" href="#/constituency/${r.ac}">${esc(DATA.acById.get(r.ac).name)}</a> — ${r.winner_party} over ${r.runner_party} by ${fmt.int(r.margin_votes)} votes (${fmt.pct(r.margin_pct, 2)})</li>`).join('')}</ol>`, ev: 'Official record', src: [y === 2023 ? 'eci23' : 'tcpd'], lim: 'Margins are as a share of all votes counted, including NOTA.' };
  }
  if (/turnout/.test(q) && !/women|gender|men/.test(q)) {
    return { a: `Votes counted ÷ electors: ${[2014, 2018, 2023].map((y) => `<b>${y}</b> ${fmt.pct(F.turnout(y))}`).join(', ')}. ECI's 2023 polling percentage (voters incl. postal ÷ electors) is ${fmt.pct(F.polling23, 2)}. Lowest 2023 seats: ${[...DATA.polling].sort((a, b) => a.polling_pct - b.polling_pct).slice(0, 3).map((p) => `${esc(p.name)} ${fmt.pct(p.polling_pct)}`).join(', ')}; highest: ${[...DATA.polling].sort((a, b) => b.polling_pct - a.polling_pct).slice(0, 3).map((p) => `${esc(p.name)} ${fmt.pct(p.polling_pct)}`).join(', ')}.`, ev: 'Official record', src: ['eci23', 'tcpd'], lim: 'The two turnout definitions differ slightly; the platform uses votes counted for cross-year comparison.' };
  }
  if (/women|gender|female/.test(q)) {
    const P = DATA.polling;
    return { a: `In 2023, ${fmt.int(F.vw)} women and ${fmt.int(F.vm)} men voted. Women's turnout was higher than men's in ${P.filter((p) => p.turnout_women > p.turnout_men).length} of 119 seats; the widest gaps were ${[...P].sort((a, b) => (b.turnout_women - b.turnout_men) - (a.turnout_women - a.turnout_men)).slice(0, 3).map((p) => `${esc(p.name)} (${fmt.pts(p.turnout_women - p.turnout_men)} pts)`).join(', ')}.`, ev: 'Official record', src: ['eci23'], lim: 'Postal ballots are not split by sex; reasons for the gaps are not in the data.' };
  }
  if (/agri|farm|rythu|crop|paddy/.test(q)) {
    const L = DATA.governance.filter((r) => r.sector === 'Agriculture');
    return { a: `<ul>${L.map((r) => `<li><b>${esc(r.commitment)}</b> (${esc(r.government.split(' ')[0])}): ${statusTag(r.status)} — ${esc(r.reported_beneficiaries)}${r.verified_outcome !== 'Insufficient verified data' ? '; ' + esc(r.verified_outcome) : ''}. Gap: ${esc(r.implementation_gap)}.</li>`).join('')}</ul>`, ev: 'Government-reported claim', src: [...new Set(L.map((r) => r.source_id))], lim: 'Most beneficiary and spending figures are government-reported; independent evaluations were not found.' };
  }
  const dist = DATA.socio.filter((s) => s.resolution.startsWith('Present-day') && q.includes(s.geography.toLowerCase()));
  if (dist.length || /district|indicator|per capita|gsdp/.test(q)) {
    const L = dist.length ? dist : DATA.socio.filter((s) => s.resolution === 'State').slice(0, 6);
    return { a: `<ul>${L.map((s) => `<li>${esc(s.indicator)} (${esc(s.geography)}, ${esc(s.period)}): <b>${Math.abs(s.value) < 100 ? s.value : fmt.int(s.value)} ${esc(s.unit)}</b></li>`).join('')}</ul>${dist.length ? '' : 'Name a district to see its published indicators.'}`, ev: 'Government-reported claim', src: [...new Set(L.map((s) => s.source_id))], lim: 'District tables are partly published; constituency-level indicators are not available.' };
  }
  if (/simulat|model|scenario|swing|calculat/.test(q)) {
    const b = C.backtest(DATA.results, 2018, 2023, 'uniform');
    return { a: `The laboratory applies uniform or proportional swing to each constituency's base result, with optional turnout change, and adds Monte Carlo uncertainty from historical seat-level swing spreads. Uniform swing called ${(b.accuracy * 100).toFixed(1)}% of seats correctly when back-tested from 2018 to 2023. <a class="link" href="#/lab">Open the laboratory</a>.`, ev: 'Statistical simulation', src: ['eci23', 'tcpd'], lim: 'Simulations are not predictions; alliances, candidates and new parties are not modelled.' };
  }
  if (/nota/.test(q)) {
    const L = DATA.polling.filter((p) => p.nota > p.margin);
    return { a: `NOTA exceeded the winning margin in ${L.length} seats in 2023: ${L.map((p) => `<a class="link" href="#/constituency/${p.ac}">${esc(p.name)}</a> (NOTA ${fmt.int(p.nota)}, margin ${fmt.int(p.margin)})`).join('; ')}. Statewide NOTA: ${fmt.int(d3.sum(DATA.polling, (p) => p.nota))}.`, ev: 'Official record', src: ['eci23'], lim: 'NOTA votes cannot be assigned to any candidate.' };
  }
  if (/delimit|153|seats increase/.test(q)) {
    const D = DATA.delim;
    return { a: `<b>Lok Sabha:</b> 17 → ${D.lok_sabha.proposed_seats} projected. ${esc(D.lok_sabha.status)}. <b>Assembly:</b> ${esc(D.assembly.status)}. ${esc(D.assembly.proposed_rule)}. ${esc(D.assembly.projection)} <a class="link" href="#/delimitation">Open delimitation</a>.`, ev: 'Official record', src: [D.assembly.source_id, 'prs_delim', D.lok_sabha.source_id], lim: 'Proposed seat numbers are government statements, not bill text.' };
  }
  if (/by-?election|bypoll/.test(q)) {
    return { a: DATA.byelections.map((b) => `<b>${esc(b.constituency)}</b> (${fmt.date(b.date)}): ${b.winner_party}'s ${esc(b.winner)} won with ${fmt.int(b.winner_votes)}; BRS ${b.brs_position.toLowerCase()} with ${fmt.int(b.brs_votes)}.`).join('<br>'), ev: 'Independently verified finding', src: DATA.byelections.map((b) => b.source_id), lim: 'Two contests; small samples.' };
  }
  const party = ['INC', 'BRS', 'BJP', 'AIMIM'].find((p) => q.includes(p.toLowerCase()) || (p === 'INC' && q.includes('congress')));
  if (ac) {
    const r = DATA.resAt(+(yr || 2023), ac.ac), p = DATA.pollById.get(ac.ac);
    return { a: `<b>${esc(ac.name)}</b> (${ac.reservation}, ${esc(ac.pc_name)} PC): in ${r.year} ${esc(r.winner)} (${r.winner_party}) won by ${fmt.int(r.margin_votes)} votes (${fmt.pct(r.margin_pct)}) over ${r.runner_party}; turnout ${fmt.pct(r.turnout)}. 2023 electors ${fmt.int(p.electors_total)}. <a class="link" href="#/constituency/${ac.ac}">Open the dossier</a>.`, ev: 'Official record', src: ['eci23', 'tcpd'], lim: 'Seat-level socio-economic data are not available.' };
  }
  if (party) {
    const rows = DATA.statewide.filter((s) => s.party === party);
    return { a: `${party}: ${rows.map((s) => `${s.election} — ${s.seats} seats, ${fmt.pct(s.share)}`).join('; ')}. <a class="link" href="#/landscape">Political landscape</a>.`, ev: 'Official record', src: ['eci23', 'tcpd', 'wikils24'], lim: 'Lok Sabha figures come from a secondary compilation.' };
  }
  return null;
}

export function renderAssistant(view) {
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Grounded research interface</div><h1 class="h1">Research Assistant</h1>
    <p class="lede">Ask a question in plain English. Answers are computed from this platform's verified datasets and always cite their sources. No generative AI model is used, so nothing is invented; questions outside the database return search results instead.</p></div></header>
  <section class="card"><form id="ask" class="no-print" style="display:flex;gap:10px"><div class="search" style="width:100%"><span>${icon('search')}</span><input id="aq" type="search" placeholder="e.g. Which seats had the narrowest margins in 2018?" aria-label="Research question"></div><button class="iconbtn gold" type="submit">Ask</button></form>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${EXAMPLES.map((e) => `<button class="iconbtn" type="button" data-q="${esc(e)}" style="height:auto;padding:6px 10px;font-size:12.5px">${esc(e)}</button>`).join('')}</div></section>
  <div id="answers" style="display:flex;flex-direction:column;gap:12px;margin-top:16px"></div>
  <p class="note">Adding a generative assistant would need a server-side key and retrieval over this database; on a static site that cannot be done securely, so this structured assistant is provided instead.</p>`;
  const out = view.querySelector('#answers');
  const ask = (q) => {
    if (!q.trim()) return;
    const r = answer(q);
    const card = document.createElement('section'); card.className = 'card';
    card.innerHTML = r ? `<div class="card-head"><div><div class="eyebrow">Question</div><h3>${esc(q)}</h3></div>${evBadge(r.ev)}</div><div style="font-size:14.5px;line-height:1.6">${r.a}</div>
      <details class="evidence" open><summary>${icon('chevron-right')}Sources and limitations</summary><p class="note">${r.src.map((s) => srcLink(s)).join('<br>')}</p><p class="note"><b>Limitation:</b> ${esc(r.lim)}</p></details>`
      : `<div class="card-head"><div><div class="eyebrow">Question</div><h3>${esc(q)}</h3></div>${evBadge('Insufficient verified data')}</div><p>This question is outside what the verified database can answer directly. Matching records:</p><div>${searchIndex(q).slice(0, 8).map((x) => `<a class="link" style="display:block;margin:4px 0" href="${x.href}">${esc(x.label)} <small style="color:var(--muted)">${esc(x.type)}</small></a>`).join('') || '<div class="empty">No matching records.</div>'}</div>`;
    out.prepend(card);
  };
  view.querySelector('#ask').onsubmit = (e) => { e.preventDefault(); ask(view.querySelector('#aq').value); };
  view.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { view.querySelector('#aq').value = b.dataset.q; ask(b.dataset.q); }));
  ask(EXAMPLES[0]);
}

/** Global search index over constituencies, MLAs, commitments, events, indicators and sources. */
let IDX;
export function searchIndex(q) {
  if (!IDX) {
    IDX = [
      ...DATA.constituencies.map((c) => ({ label: `${c.ac}. ${c.name}`, extra: `${c.district_old} ${c.pc_name} ${c.region} ${c.reservation}`, type: 'Constituency', href: `#/constituency/${c.ac}` })),
      ...DATA.res(2023).map((r) => ({ label: `${r.winner} — MLA elected, ${DATA.acById.get(r.ac).name}`, extra: r.winner_party, type: 'Member', href: `#/constituency/${r.ac}` })),
      ...[...new Set(DATA.constituencies.map((c) => c.district_old))].map((d) => ({ label: `${d} (pre-2016 district)`, extra: 'district', type: 'District', href: '#/constituencies' })),
      ...DATA.governance.map((g) => ({ label: g.commitment, extra: `${g.sector} ${g.government} ${g.status}`, type: 'Commitment', href: '#/governance' })),
      ...DATA.timeline.map((e) => ({ label: e.headline, extra: `${e.detail} ${e.institution} ${e.category}`, type: 'Event · ' + fmt.date(e.date), href: '#/timeline' })),
      ...DATA.socio.map((s) => ({ label: `${s.indicator} — ${s.geography}`, extra: s.theme, type: 'Indicator', href: '#/socio' })),
      ...[['Executive Overview', '#/overview'], ['Electoral History', '#/history'], ['Delimitation', '#/delimitation'], ['Political Landscape', '#/landscape'], ['Statistical Laboratory', '#/lab'], ['Reports & Exports', '#/reports'], ['About & Methodology', '#/about']].map(([l, hr]) => ({ label: l, extra: 'page', type: 'Page', href: hr })),
    ];
  }
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return IDX.map((x) => { const t = (x.label + ' ' + x.extra).toLowerCase(); const s = terms.reduce((a, w) => a + (t.includes(w) ? (x.label.toLowerCase().includes(w) ? 2 : 1) : -5), 0); return { ...x, s }; })
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s || (a.type === 'Constituency' ? -1 : 1));
}

export function renderReports(view) {
  const files = [['constituencies.csv', 'Constituency master (AC, district, PC, region)'], ['results_assembly.csv', 'Assembly results by constituency, 2014–2023'], ['candidates.csv', 'Candidate-level results, 2014–2023'], ['results_statewide.csv', 'Statewide results incl. Lok Sabha'], ['polling_2023.csv', '2023 polling profile (ECI Form 8)'], ['lok_sabha_2024_pc.csv', 'Lok Sabha 2024 by constituency'], ['by_elections.csv', 'By-elections'], ['results_local_bodies.csv', 'Urban local bodies 2026'], ['assembly_composition.csv', 'Recorded Assembly composition'], ['representation_changes.csv', 'Representation changes since 2023'], ['governance_commitments.csv', 'Governance commitments, both administrations'], ['socioeconomic_indicators.csv', 'Socio-economic indicators'], ['timeline.csv', 'Developments timeline'], ['sources.csv', 'Source register'], ['delimitation.json', 'Delimitation status'], ['geo/telangana_ac.geojson', 'Constituency boundaries (GeoJSON)']];
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Report generation</div><h1 class="h1">Reports &amp; Exports</h1>
    <p class="lede">Print-ready reports (save as PDF from the print dialog) and every dataset in open formats. Each report carries its generation date, research cutoff (${fmt.date(CUTOFF)}), methodology note and sources.</p></div></header>
  <section class="grid g3">
    ${rep('house', 'Executive intelligence report', 'Overview, key findings and composition', '#/overview')}
    ${rep('history', 'Historical electoral analysis', 'Party results, margins, regions, transitions', '#/history')}
    ${rep('scale', 'Governance performance assessment', 'Both administrations, one method', '#/governance')}
    ${rep('trending-up', 'Regional socio-economic report', 'Indicators with resolution labels', '#/socio')}
    ${rep('sigma', 'Statistical methodology report', 'Models, validation and limits', '#/about')}
    <div class="card"><div class="title-ic">${icon('book-open')}<h3>Constituency research dossier</h3></div><p class="note">Pick a seat, then use “Export dossier”.</p>
      <div style="display:flex;gap:8px;margin-top:10px"><select class="sel" id="r-ac" style="flex:1">${DATA.constituencies.map((c) => `<option value="${c.ac}">${c.ac}. ${esc(c.name)}</option>`).join('')}</select><a class="iconbtn gold" id="r-go" href="#/constituency/96">Open</a></div></div>
  </section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Datasets</h2><p class="sub">Version-controlled files served with this site; schemas in data/SCHEMA.md</p></div><button class="iconbtn" id="r-src">${icon('download')} Citations (CSV)</button></div>
    <div class="tw"><table class="t"><thead><tr><th>File</th><th>Contents</th><th></th></tr></thead><tbody>${files.map(([f, d]) => `<tr><td class="num">${f}</td><td>${d}</td><td><a class="link" href="data/${f}" download>${icon('download')} Download</a></td></tr>`).join('')}</tbody></table></div></section>`;
  const sel = view.querySelector('#r-ac'); sel.value = 96; sel.onchange = () => (view.querySelector('#r-go').href = '#/constituency/' + sel.value);
  view.querySelector('#r-src').onclick = () => downloadCSV('telangana2028_sources.csv', DATA.sources);
  view.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => { location.hash = b.dataset.print; setTimeout(() => printView(b.dataset.title), 900); }));
}
const rep = (ic, t, d, href) => `<div class="card"><div class="title-ic">${icon(ic)}<h3>${t}</h3></div><p class="note">${d}</p><div style="display:flex;gap:8px;margin-top:10px"><a class="iconbtn" href="${href}">${icon('arrow-right')} Open</a><button class="iconbtn gold" type="button" data-print="${href}" data-title="${t}">${icon('printer')} Print / PDF</button></div></div>`;

export function renderAbout(view) {
  const types = d3.rollups(DATA.sources, (v) => v.length, (s) => s.source_type).sort((a, b) => b[1] - a[1]);
  view.innerHTML = `<header class="page-head"><div><div class="eyebrow">Research integrity</div><h1 class="h1">About &amp; Methodology</h1>
    <p class="lede">TELANGANA 2028 is an independent research platform. It is not affiliated with, endorsed by or produced for any government body or political party. Research cutoff: ${fmt.date(CUTOFF)}.</p></div>
    <div class="tools no-print"><button class="iconbtn" id="a-pr">${icon('printer')} Export methodology</button></div></header>
  <section class="grid g2">
    <div class="card"><h2>Source hierarchy</h2><ol style="margin:10px 0 0;padding-left:18px;line-height:1.8"><li>Election Commission of India</li><li>Telangana State Election Commission</li><li>Telangana Legislative Assembly</li><li>Government of Telangana</li><li>Comptroller and Auditor General</li><li>Reserve Bank of India · MoSPI</li><li>Telangana Socio-Economic Outlook · budget documents</li><li>Peer-reviewed and independent research (PRS, Lokniti-CSDS, ICRISAT)</li><li>Reputable independent journalism</li></ol>
      <p class="note">Outlets associated with a party (for example <i>Telangana Today</i> and <i>Namasthe Telangana</i> with BRS) are used only for facts checkable elsewhere and are labelled.</p></div>
    <div class="card"><h2>Evidence classes</h2><dl class="kv" style="margin-top:10px">${[['Official record', 'Published by ECI, a court, a legislature or a statutory body'], ['Independently verified finding', 'Audit, court ruling or independent research, or facts confirmed by independent journalism'], ['Government-reported claim', 'A government\'s own figure, not independently verified'], ['Political-party claim', 'A party\'s or leader\'s statement'], ['Survey estimate', 'Sample survey (e.g. Lokniti-CSDS)'], ['Statistical simulation', 'Output of the platform\'s models'], ['Unverified information', 'Press tallies or compilations not yet checked against primary records']].map(([k, v]) => `<dt>${evBadge(k)}</dt><dd style="text-align:left">${v}</dd>`).join('')}</dl></div>
  </section>
  <section class="card" style="margin-top:16px"><h2>Calculations</h2><ul class="insights" style="margin-top:10px">
    <li><span><b>Vote share</b> = party votes ÷ all votes counted in the seat, including NOTA. Statewide shares sum votes across seats.</span></li>
    <li><span><b>Winning margin</b> = winner's votes − runner-up's votes, also expressed as points of votes counted.</span></li>
    <li><span><b>Turnout (cross-year)</b> = votes counted ÷ electors. <b>ECI polling %</b> (2023) = voters incl. postal ÷ electors. Turnout by sex uses booth votes only.</span></li>
    <li><span><b>Party labels:</b> TRS and BRS are one party. In the 2023 ECI file Bharat Rashtra Samithi appears as "BHRS"; an unrelated party abbreviated "BRS" (one candidate, Karwan) is kept separate.</span></li>
    <li><span><b>Regions:</b> the ten pre-2016 districts grouped as Hyderabad (15 seats), Rangareddy (14), North (54) and South (36).</span></li>
    <li><span><b>Governance status:</b> Implemented, Partially implemented, Announced, Not implemented, Insufficient evidence — the same rules for every administration; an announcement is never counted as implementation.</span></li>
    <li><span><b>Simulations:</b> uniform or proportional swing, optional turnout change, Monte Carlo uncertainty from historical seat-level swing spreads, back-tested on 2014→2018 and 2018→2023. All outputs are labelled as simulations.</span></li></ul></section>
  <section class="grid g2" style="margin-top:16px">
    <div class="card"><h2>Known limitations</h2><ul class="insights" style="margin-top:10px">
      <li><span>Lok Sabha figures come from a secondary compilation; Assembly-segment Lok Sabha results are not yet included.</span></li>
      <li><span>Present-day (33) district boundaries are not drawn; seats map only to pre-2016 districts.</span></li>
      <li><span>No constituency-level infrastructure, economic, health or education data has been verified.</span></li>
      <li><span>Most outcome figures for both governments are self-reported; independent evaluations were not found.</span></li>
      <li><span>Gram panchayat "party-backed" counts are press tallies of non-party contests.</span></li>
      <li><span>Boundaries reflect the 2008 delimitation and will change after any new delimitation.</span></li></ul></div>
    <div class="card"><h2>Data source inventory</h2><p class="sub">${DATA.sources.length} registered sources</p><div class="tw" style="max-height:300px"><table class="t"><tbody>${types.map(([t, n]) => `<tr><td>${esc(t)}</td><td class="n">${n}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Open-source components: d3 (ISC), topojson-client (ISC), Lucide icons (ISC), Inter and Playfair Display (SIL OFL 1.1), constituency boundaries © Hindustan Times Labs (MIT).</p></div>
  </section>
  <section class="card" style="margin-top:16px"><div class="card-head"><div><h2>Full source register</h2></div></div><div class="tw" style="max-height:480px"><table class="t"><thead><tr><th>ID</th><th>Title</th><th>Publisher</th><th>Type</th></tr></thead><tbody>${DATA.sources.map((s) => `<tr><td class="num">${esc(s.id)}</td><td><a class="link" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></td><td>${esc(s.publisher)}</td><td>${esc(s.source_type)}</td></tr>`).join('')}</tbody></table></div></section>`;
  view.querySelector('#a-pr').onclick = () => printView('Statistical and research methodology');
}
