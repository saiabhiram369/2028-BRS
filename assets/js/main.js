import { loadCore, DATA, icon, esc, $, $$, store, CUTOFF, fmt } from './core.js';
import * as Overview from './views/overview.js';
import * as Elections from './views/elections.js';
import * as Const from './views/constituencies.js';
import * as Research from './views/research.js';
import * as Lab from './views/lab.js';
import * as Tools from './views/tools.js';
import { openPresentation } from './present.js';

const NAV = [
  ['overview', 'house', 'Executive Overview'], ['history', 'history', 'Electoral History'], ['delimitation', 'scale', 'Delimitation'],
  ['constituencies', 'map', 'Constituencies (119)'], ['landscape', 'users', 'Political Landscape'], ['governance', 'landmark', 'Governance & Accountability'],
  ['socio', 'chart-column-big', 'Socioeconomic Intelligence'], ['lab', 'sigma', 'Statistical Laboratory'], ['timeline', 'calendar-days', 'Developments Timeline'],
  ['assistant', 'search', 'Research Assistant', 'Beta'], ['reports', 'file-down', 'Reports & Exports'], null, ['about', 'info', 'About & Methodology'],
];
const ROUTES = {
  overview: (v) => Overview.render(v), history: (v, a) => Elections.render(v, a[0]), delimitation: (v) => Elections.renderDelimitation(v),
  constituencies: (v) => Const.render(v), constituency: (v, a) => Const.renderDossier(v, a[0]), landscape: (v) => Research.renderLandscape(v),
  governance: (v, a, q) => Research.renderGovernance(v, q), socio: (v) => Research.renderSocio(v), lab: (v) => Lab.render(v), timeline: (v) => Research.renderTimeline(v),
  assistant: (v) => Tools.renderAssistant(v), reports: (v) => Tools.renderReports(v), about: (v) => Tools.renderAbout(v),
};
// Links shared from the earlier version of this site keep working.
const LEGACY = { results: 'overview', statewide: 'overview', seats: 'history', regions: 'history', explorer: 'constituencies', since2023: 'timeline', polling: 'history', record: 'governance', 'at-a-glance': 'governance', 'congress-record': 'governance', shortfalls: 'governance', 'brs-record': 'governance', 'brs-next': 'governance', 'about-work': 'about' };

function shell() {
  $('#nav').innerHTML = NAV.map((n) => (n ? `<a href="#/${n[0]}" data-r="${n[0]}">${icon(n[1])}<span>${n[2]}</span>${n[3] ? `<span class="tag">${n[3]}</span>` : ''}</a>` : '<hr>')).join('');
  $('#side-foot').innerHTML = `<span class="dot"></span><span>Data verified up to<br><b style="color:var(--text)">${fmt.date(CUTOFF)}</b></span><a href="#/about" style="margin-left:auto;color:var(--muted)" aria-label="About the data">${icon('info')}</a>`;
  const theme = store.get('theme', 'dark'); setTheme(theme);
  $('#theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  $('#present-btn').onclick = () => (location.hash = '#/present/1');
  $('#menu').onclick = () => $('.side').classList.toggle('open');
  window.addEventListener('scroll', () => $('.topbar').classList.toggle('scrolled', scrollY > 4), { passive: true });
  // global search
  const inp = $('#q'), box = $('#search-results'); let active = -1, items = [];
  const show = () => {
    items = Tools.searchIndex(inp.value).slice(0, 12); active = -1;
    box.innerHTML = items.length ? items.map((x, i) => `<a href="${x.href}" data-i="${i}">${esc(x.label)}<small>${esc(x.type)}</small></a>`).join('') : inp.value ? '<div class="empty">No matches</div>' : '';
    box.classList.toggle('open', !!inp.value);
  };
  inp.addEventListener('input', show);
  inp.addEventListener('keydown', (e) => {
    const as = $$('a', box);
    if (e.key === 'ArrowDown') { active = Math.min(as.length - 1, active + 1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); e.preventDefault(); }
    else if (e.key === 'Enter') { const t = as[Math.max(0, active)]; if (t) { location.hash = t.getAttribute('href'); close(); } return; }
    else if (e.key === 'Escape') return close();
    as.forEach((a, i) => a.classList.toggle('active', i === active));
  });
  box.addEventListener('click', () => close());
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) box.classList.remove('open'); });
  function close() { box.classList.remove('open'); inp.value = ''; inp.blur(); }
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input,select,textarea')) return;
    if (e.key === '/') { e.preventDefault(); inp.focus(); }
    else if (e.key.toLowerCase() === 'p' && !e.metaKey && !e.ctrlKey) location.hash = '#/present/1';
  });
  // table rows with data-href behave like links
  document.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button')) location.hash = tr.dataset.href; });
  document.addEventListener('keydown', (e) => { const tr = e.target.closest?.('tr[data-href]'); if (tr && e.key === 'Enter') location.hash = tr.dataset.href; });
}
function setTheme(t) { document.documentElement.dataset.theme = t; store.set('theme', t); $('#theme').innerHTML = icon(t === 'light' ? 'moon' : 'sun'); $('#theme').setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme'); if (window.__route) route(); }

function route() {
  window.__route = true;
  let hash = location.hash.replace(/^#\/?/, '');
  if (LEGACY[hash]) { location.replace('#/' + LEGACY[hash]); return; }
  const [path, qs] = hash.split('?');
  const [name, ...args] = (path || 'overview').split('/');
  const query = Object.fromEntries(new URLSearchParams(qs || ''));
  if (name === 'present') { openPresentation(Math.max(0, (+args[0] || 1) - 1), () => { if (location.hash.startsWith('#/present')) location.hash = '#/overview'; }); return; }
  const fn = ROUTES[name] || ROUTES.overview;
  const view = $('#view');
  view.classList.remove('view'); void view.offsetWidth; view.classList.add('view');
  try { fn(view, args, query); } catch (err) { console.error(err); view.innerHTML = `<div class="empty" style="margin-top:40px">This view could not be displayed. ${esc(err.message)} <a class="link" href="#/overview">Return to the overview</a></div>`; }
  const navKey = name === 'constituency' ? 'constituencies' : ROUTES[name] ? name : 'overview';
  $$('#nav a').forEach((a) => (a.dataset.r === navKey ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const label = NAV.find((n) => n && n[0] === navKey)?.[2] || '';
  document.title = `${name === 'constituency' && DATA.acById.get(+args[0]) ? DATA.acById.get(+args[0]).name + ' — ' : label + ' — '}TELANGANA 2028`;
  $('.side').classList.remove('open');
  if (!location.hash.includes('present')) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  $('#view').focus({ preventScroll: true });
}

(async function init() {
  shell();
  try { await loadCore(); } catch (err) { $('#view').innerHTML = `<div class="empty" style="margin-top:40px">The research datasets could not be loaded (${esc(err.message)}). If you opened the file directly, serve the folder over HTTP (for example <code>python3 -m http.server</code>) or use the published site.</div>`; return; }
  window.addEventListener('hashchange', route);
  route();
})();
