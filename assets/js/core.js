// Shared state, data loading, formatting and small UI helpers.
import { icon } from './icons.js';
export { icon };

export const CUTOFF = '2026-11-28';
export const PARTY_COLOR = { INC: 'var(--inc)', BRS: 'var(--brs)', BJP: 'var(--bjp)', AIMIM: 'var(--aimim)', TDP: 'var(--tdp)', Others: 'var(--oth)', OTH: 'var(--oth)', IND: 'var(--oth)', NOTA: 'var(--nota)', CPI: '#C0504D', Unattached: 'var(--faint)', None: 'var(--faint)' };
export const pc = (p) => PARTY_COLOR[p] || 'var(--oth)';
export const MAIN = ['INC', 'BRS', 'BJP', 'AIMIM'];
export const mainOf = (p) => (MAIN.includes(p) ? p : 'Others');

export const fmt = {
  int: (v) => (v == null || v === '' || isNaN(v) ? '—' : Math.round(+v).toLocaleString('en-IN')),
  pct: (v, d = 1) => (v == null || v === '' || isNaN(v) ? '—' : (+v).toFixed(d) + '%'),
  pts: (v, d = 1) => (v == null || isNaN(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d)),
  crore: (v) => (v / 1e7).toFixed(2) + ' Cr',
  lakh: (v) => (v / 1e5).toFixed(1) + ' lakh',
  date: (s) => { if (!s) return '—'; const d = new Date(s + 'T00:00:00Z'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); },
};
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = (u) => (/^https?:\/\//.test(u || '') ? u : '#');

// ---------- data store ----------
const FILES = {
  constituencies: 'constituencies.csv', results: 'results_assembly.csv', candidates: 'candidates.csv', statewide: 'results_statewide.csv',
  polling: 'polling_2023.csv', changes: 'representation_changes.csv', local: 'results_local_bodies.csv', governance: 'governance_commitments.csv',
  timeline: 'timeline.csv', socio: 'socioeconomic_indicators.csv', byelections: 'by_elections.csv', composition: 'assembly_composition.csv',
  ls24: 'lok_sabha_2024_pc.csv', sources: 'sources.csv',
  projDistricts: 'delimitation_projection_districts.csv', projOld: 'delimitation_projection_old_districts.csv', projLS: 'delimitation_projection_lok_sabha.csv',
  acDist: 'ac_district_2016.csv', resv: 'delimitation_reserved_projection.csv', scQuota: 'delimitation_sc_district_quota.csv',
};
export const DATA = {};
export async function loadCore() {
  // Numbers become numbers; dates and codes stay as text so comparisons are exact.
  const typer = (row) => { for (const k in row) { const v = row[k]; if (v === '') row[k] = null; else if (/^-?\d+(\.\d+)?$/.test(v) && !/^0\d/.test(v)) row[k] = +v; } return row; };
  const entries = await Promise.all(Object.entries(FILES).map(async ([k, f]) => [k, await d3.csv('data/' + f, typer)]));
  for (const [k, v] of entries) DATA[k] = v;
  const [parties, delim, topo, projSummary, distTopo] = await Promise.all([d3.json('data/parties.json'), d3.json('data/delimitation.json'), d3.json('data/geo/telangana_ac.topo.json'), d3.json('data/delimitation_projection_summary.json'), d3.json('data/geo/telangana_districts.topo.json')]);
  Object.assign(DATA, { parties, delim, topo, projSummary, distTopo });
  DATA.acById = new Map(DATA.constituencies.map((c) => [c.ac, c]));
  DATA.srcById = new Map(DATA.sources.map((s) => [s.id, s]));
  DATA.pollById = new Map(DATA.polling.map((p) => [p.ac, p]));
  DATA.changeById = new Map(DATA.changes.map((c) => [c.ac, c]));
  DATA.res = (y) => DATA.results.filter((r) => r.year === +y);
  DATA.resAt = (y, ac) => DATA.results.find((r) => r.year === +y && r.ac === +ac);
  return DATA;
}

/** Officially recorded MLA now (2023 winner, or by-election winner). */
export function currentMember(ac) {
  const by = DATA.byelections.find((b) => b.ac === ac);
  if (by) return { name: by.winner, party: by.winner_party, note: `Won ${fmt.date(by.date)} by-election`, recorded: by.winner_party };
  const r = DATA.resAt(2023, ac), ch = DATA.changeById.get(ac);
  if (ch && ch.type === 'Aligned with INC') return { name: r.winner, party: r.winner_party, note: 'Elected as BRS; aligned with INC in 2024 — still BRS on the Assembly\'s books', recorded: 'BRS', aligned: 'INC' };
  if (ac === 65) return { name: r.winner, party: 'Unattached', note: 'Elected as BJP; left the party on June 30, 2025', recorded: 'Unattached' };
  return { name: r.winner, party: r.winner_party, note: 'Elected December 2023', recorded: r.winner_party };
}

// ---------- DOM helpers ----------
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const evBadge = (ev) => `<span class="ev" data-ev="${esc(ev)}">${esc(ev)}</span>`;
export const statusTag = (s) => `<span class="status" data-s="${esc(s)}">${esc(s)}</span>`;
export const partyTag = (p) => `<span class="party"><span class="sw" style="background:${pc(p)}"></span>${esc(p)}</span>`;
export function srcLink(id, short = false) {
  const s = DATA.srcById.get(id);
  if (!s) return '<span class="ev" data-ev="Unverified information">No source</span>';
  return `<a class="link" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(short ? s.publisher : s.publisher + ': ' + s.title)}${icon('external-link')}</a>`;
}
export function evidence(q) { // three-question executive insight block
  return `<details class="evidence"><summary>${icon('chevron-right')}Evidence and limitations</summary>
    <div class="qa"><div><h4>What happened</h4><p>${q.what}</p></div><div><h4>What the evidence establishes</h4><p>${q.evidence}</p></div><div><h4>Limitations</h4><p>${q.limits}</p></div></div>
    ${q.src ? `<p class="note">Source: ${q.src}</p>` : ''}</details>`;
}

// ---------- tooltip ----------
let tipEl;
export function tip(evt, html) {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl); }
  if (!html) { tipEl.classList.remove('on'); return; }
  tipEl.innerHTML = html; tipEl.classList.add('on');
  const w = tipEl.offsetWidth, hh = tipEl.offsetHeight, x = evt.clientX + 14, y = evt.clientY + 14;
  tipEl.style.left = Math.min(window.innerWidth - w - 8, x) + 'px';
  tipEl.style.top = (y + hh > window.innerHeight - 8 ? evt.clientY - hh - 10 : y) + 'px';
}
export const tipRows = (title, rows) => `<b>${esc(title)}</b>` + rows.map(([k, v, c]) => `<div class="r"><span>${c ? `<span class="sw" style="background:${c};margin-right:6px"></span>` : ''}${esc(k)}</span><span>${esc(v)}</span></div>`).join('');

// ---------- CSV download ----------
export function downloadCSV(name, rows) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const q = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const blob = new Blob([[cols.join(','), ...rows.map((r) => cols.map((c) => q(r[c])).join(','))].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function printView(title) {
  const head = $('#print-head');
  head.innerHTML = `<b>TELANGANA 2028 — ${esc(title)}</b><br>Political &amp; Electoral Intelligence Platform · Generated ${fmt.date(new Date().toISOString().slice(0, 10))} · Research cutoff ${fmt.date(CUTOFF)} · Sources and methodology: see "About &amp; Methodology". Simulations are not predictions.`;
  window.print();
}

export const store = {
  get(k, d) { try { return localStorage.getItem('t28:' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('t28:' + k, v); } catch { /* storage unavailable */ } },
};
