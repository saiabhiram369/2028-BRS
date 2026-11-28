// Chart and map renderers (d3 v7). Every chart sizes itself from its container and redraws on resize.
import { DATA, pc, fmt, tip, tipRows, esc, mainOf, MAIN, icon } from './core.js';

const redraws = new Set();
let rt;
window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => redraws.forEach((f) => (f.el.isConnected ? f() : redraws.delete(f))), 150); });
function responsive(el, draw) { const f = () => { el.innerHTML = ''; draw(Math.max(200, el.clientWidth || 300)); }; f.el = el; redraws.add(f); f(); return f; }
const svgIn = (el, w, hgt, label) => d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${hgt}`).attr('role', 'img').attr('aria-label', label);

/** Horizontal stacked seat bars. rows: [{label, parts:{INC:n,...}}]. */
export function seatBars(el, rows, { order = ['INC', 'BRS', 'BJP', 'AIMIM', 'Others'], total = 119, onPick } = {}) {
  const hidden = new Set();
  const draw = (W) => {
    const bh = 30, gap = 14, left = 44, H = rows.length * (bh + gap) + 6;
    const x = d3.scaleLinear([0, total], [left, W - 4]);
    const svg = svgIn(el, W, H, 'Assembly seats by party and election');
    rows.forEach((r, i) => {
      const y = i * (bh + gap) + 2;
      svg.append('text').attr('x', 0).attr('y', y + bh / 2 + 4).attr('font-size', 13).style('fill', 'var(--text)').text(r.label);
      let acc = 0;
      order.forEach((p) => {
        const n = r.parts[p] || 0; if (!n) return;
        const g = svg.append('g').style('opacity', hidden.has(p) ? 0.15 : 1).style('cursor', onPick ? 'pointer' : 'default');
        g.append('rect').attr('x', x(acc)).attr('y', y).attr('width', Math.max(0, x(acc + n) - x(acc) - 1.5)).attr('height', bh).attr('rx', 2).style('fill', pc(p));
        if (x(acc + n) - x(acc) > 26) g.append('text').attr('class', 'lbl').attr('x', (x(acc) + x(acc + n)) / 2).attr('y', y + bh / 2 + 4.5).attr('text-anchor', 'middle').text(n);
        g.on('pointermove', (e) => tip(e, tipRows(`${r.label} · ${p}`, [['Seats', `${n} of ${total}`], ['Share of House', fmt.pct((n / total) * 100)]]))).on('pointerleave', () => tip())
          .on('click', () => onPick && onPick(r, p));
        acc += n;
      });
    });
    svg.append('line').attr('x1', x(60)).attr('x2', x(60)).attr('y1', -2).attr('y2', H - 4).style('stroke', 'var(--gold)').style('stroke-dasharray', '3 3').style('opacity', 0.8);
    svg.append('text').attr('x', x(60) + 4).attr('y', H + 10).attr('font-size', 10.5).text('majority 60');
  };
  const f = responsive(el, draw);
  return { toggle(p) { hidden.has(p) ? hidden.delete(p) : hidden.add(p); f(); }, isolate(set) { hidden.clear(); set.forEach((p) => hidden.add(p)); f(); } };
}

/** Donut. parts: [{key, value, label}] */
export function donut(el, parts, { center = '', centerSub = '', size = 168 } = {}) {
  responsive(el, (W) => {
    const s = Math.min(size, W), r = s / 2;
    const svg = svgIn(el, s, s, 'Vote share donut').attr('style', `max-width:${s}px`);
    const g = svg.append('g').attr('transform', `translate(${r},${r})`);
    const arcs = d3.pie().value((d) => d.value).sort(null)(parts);
    g.selectAll('path').data(arcs).join('path').attr('d', d3.arc().innerRadius(r * 0.68).outerRadius(r - 2).padAngle(0.012)).style('fill', (d) => pc(d.data.key))
      .on('pointermove', (e, d) => tip(e, tipRows(d.data.label || d.data.key, [['Vote share', fmt.pct(d.data.value, 2)]]))).on('pointerleave', () => tip());
    g.append('text').attr('text-anchor', 'middle').attr('y', -2).style('fill', 'var(--text)').style('font-family', 'var(--serif)').attr('font-size', r * 0.26).text(center);
    g.append('text').attr('text-anchor', 'middle').attr('y', r * 0.22).attr('font-size', 11).text(centerSub);
  });
}

/** Line chart. series: [{key, color, points:[{x (label), y, hollow}]}]; xs: ordered labels. */
export function lines(el, series, xs, { yFmt = (v) => v + '%', height = 190, yDomain, labels = true, band } = {}) {
  responsive(el, (W) => {
    const m = { t: 16, r: 18, b: 26, l: 40 }, H = height;
    const x = d3.scalePoint(xs, [m.l, W - m.r]).padding(0.35);
    const all = series.flatMap((s) => s.points.map((p) => p.y)).filter((v) => v != null);
    const y = d3.scaleLinear(yDomain || [Math.floor((d3.min(all) - 3) / 5) * 5, Math.ceil((d3.max(all) + 3) / 5) * 5], [H - m.b, m.t]).nice();
    const svg = svgIn(el, W, H, 'Line chart');
    if (band != null) svg.append('rect').attr('x', x(band) - x.step() / 2).attr('width', x.step()).attr('y', m.t - 6).attr('height', H - m.b - m.t + 6).style('fill', 'var(--gold-soft)');
    y.ticks(4).forEach((t) => { svg.append('line').attr('class', 'gridline').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)); svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text(yFmt(t)); });
    xs.forEach((v) => svg.append('text').attr('x', x(v)).attr('y', H - 6).attr('text-anchor', 'middle').text(v));
    series.forEach((s) => {
      const pts = s.points.filter((p) => p.y != null);
      svg.append('path').attr('d', d3.line().x((p) => x(p.x)).y((p) => y(p.y))(pts)).style('fill', 'none').style('stroke', s.color).style('stroke-width', 2.2);
      pts.forEach((p, i) => {
        svg.append('circle').attr('cx', x(p.x)).attr('cy', y(p.y)).attr('r', 4.5).style('fill', p.hollow ? 'var(--panel)' : s.color).style('stroke', s.color).style('stroke-width', 2)
          .on('pointermove', (e) => tip(e, tipRows(`${s.key} · ${p.x}`, [[p.note || 'Value', yFmt(p.y.toFixed ? +p.y.toFixed(2) : p.y)]]))).on('pointerleave', () => tip());
        if (labels && (series.length === 1 || i === pts.length - 1)) svg.append('text').attr('x', x(p.x)).attr('y', y(p.y) - 10).attr('text-anchor', 'middle').style('fill', 'var(--text)').attr('font-weight', 600).text(yFmt(+p.y.toFixed(1)));
      });
    });
  });
}

/** Vertical or horizontal bar list. items: [{label, value, color, note}] */
export function hbars(el, items, { valueFmt = fmt.int, max, labelW = 150, barH = 18 } = {}) {
  responsive(el, (W) => {
    const H = items.length * (barH + 9) + 4, mx = max || d3.max(items, (d) => d.value) || 1;
    const x = d3.scaleLinear([0, mx], [labelW, W - 70]);
    const svg = svgIn(el, W, H, 'Bar chart');
    items.forEach((d, i) => {
      const y = i * (barH + 9);
      svg.append('text').attr('x', labelW - 8).attr('y', y + barH / 2 + 4).attr('text-anchor', 'end').style('fill', 'var(--text)').text(d.label.length > 24 ? d.label.slice(0, 23) + '…' : d.label);
      svg.append('rect').attr('x', labelW).attr('y', y).attr('height', barH).attr('rx', 2).attr('width', Math.max(1, x(Math.abs(d.value)) - labelW)).style('fill', d.color || 'var(--gold)')
        .on('pointermove', (e) => tip(e, tipRows(d.label, [['Value', valueFmt(d.value)], ...(d.note ? [['Note', d.note]] : [])]))).on('pointerleave', () => tip());
      svg.append('text').attr('x', x(Math.abs(d.value)) + 6).attr('y', y + barH / 2 + 4).style('fill', 'var(--text)').text(valueFmt(d.value));
    });
  });
}

/** Histogram of values with optional colour. */
export function histogram(el, values, { step = 5, max = 60, xLabel = '', color = 'var(--gold)', height = 170 } = {}) {
  responsive(el, (W) => {
    const m = { t: 10, r: 10, b: 30, l: 34 }, H = height;
    const bins = d3.bin().domain([0, max]).thresholds(d3.range(0, max + step, step))(values.map((v) => Math.min(v, max - 0.001)));
    const x = d3.scaleLinear([0, max], [m.l, W - m.r]), y = d3.scaleLinear([0, d3.max(bins, (b) => b.length)], [H - m.b, m.t]).nice();
    const svg = svgIn(el, W, H, 'Histogram');
    y.ticks(4).forEach((t) => { svg.append('line').attr('class', 'gridline').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)); svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text(t); });
    bins.forEach((b) => svg.append('rect').attr('x', x(b.x0) + 1).attr('width', Math.max(0, x(b.x1) - x(b.x0) - 2)).attr('y', y(b.length)).attr('height', y(0) - y(b.length)).attr('rx', 2).style('fill', color)
      .on('pointermove', (e) => tip(e, tipRows(`${b.x0}–${b.x1}${xLabel.includes('pts') ? ' pts' : ''}`, [['Constituencies', b.length]]))).on('pointerleave', () => tip()));
    x.ticks(6).forEach((t) => svg.append('text').attr('x', x(t)).attr('y', H - 12).attr('text-anchor', 'middle').text(t));
    svg.append('text').attr('x', (m.l + W - m.r) / 2).attr('y', H).attr('text-anchor', 'middle').attr('font-size', 11).text(xLabel);
  });
}

/** Scatter. pts: [{x,y,color,label,id}] */
export function scatter(el, pts, { xLabel, yLabel, diag = true, onPick, sel, height } = {}) {
  responsive(el, (W) => {
    const H = height || Math.min(380, W * 0.78), m = { t: 10, r: 12, b: 36, l: 44 };
    const ex = d3.extent(pts.flatMap((p) => [p.x, p.y])), lo = Math.floor(ex[0] / 5) * 5, hi = Math.ceil(ex[1] / 5) * 5;
    const x = d3.scaleLinear([lo, hi], [m.l, W - m.r]), y = d3.scaleLinear([lo, hi], [H - m.b, m.t]);
    const svg = svgIn(el, W, H, 'Scatter plot');
    x.ticks(6).forEach((t) => { svg.append('line').attr('class', 'gridline').attr('x1', x(t)).attr('x2', x(t)).attr('y1', m.t).attr('y2', H - m.b); svg.append('text').attr('x', x(t)).attr('y', H - m.b + 15).attr('text-anchor', 'middle').text(t + '%'); });
    y.ticks(6).forEach((t) => { svg.append('line').attr('class', 'gridline').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)); svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text(t + '%'); });
    if (diag) svg.append('line').attr('x1', x(lo)).attr('y1', y(lo)).attr('x2', x(hi)).attr('y2', y(hi)).style('stroke', 'var(--gold)').style('stroke-dasharray', '4 3').style('opacity', 0.7);
    svg.append('text').attr('x', (m.l + W) / 2).attr('y', H - 4).attr('text-anchor', 'middle').text(xLabel);
    svg.append('text').attr('transform', `translate(11,${H / 2}) rotate(-90)`).attr('text-anchor', 'middle').text(yLabel);
    svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(p.x)).attr('cy', (p) => y(p.y)).attr('r', (p) => (p.id === sel ? 7 : 4.5))
      .style('fill', (p) => p.color).style('fill-opacity', 0.85).style('stroke', (p) => (p.id === sel ? 'var(--text)' : 'var(--panel)')).style('cursor', onPick ? 'pointer' : 'default')
      .on('pointermove', (e, p) => tip(e, p.tip || `<b>${esc(p.label)}</b>`)).on('pointerleave', () => tip()).on('click', (e, p) => onPick && onPick(p));
  });
}

// ---------- the constituency map ----------
export const MAP_LAYERS = {
  winner: { label: 'Party', years: true },
  share: { label: 'Vote share', years: true, party: true },
  margin: { label: 'Margin', years: true },
  turnout: { label: 'Turnout', years: true },
  change: { label: 'Change' },
  gender: { label: 'Women vs men turnout' },
  nota: { label: 'NOTA vs margin' },
};

/** Render an interactive map. opts: {layer, year, party, onSelect, selected, height, outlines:{pc,district}, compact, controls} */
export function acMap(el, opts) {
  const o = { layer: 'winner', year: 2023, party: 'BRS', outlines: { pc: false, district: true }, ...opts };
  const topo = DATA.topo, feats = topojson.feature(topo, topo.objects.ac).features;
  const geo = { type: 'FeatureCollection', features: feats };
  let svgSel, gSel, zoom, path, current = o.selected;

  function scaleFor() {
    const y = o.year, R = new Map(DATA.res(y).map((r) => [r.ac, r]));
    if (o.layer === 'winner') return { f: (ac) => pc(mainOf(R.get(ac).winner_party)), legend: winnerLegend(y) };
    if (o.layer === 'share') { const key = o.party.toLowerCase() + '_share'; const s = d3.scaleSequential([0, 60], d3.interpolateRgb('#1B2A3A', partyHex(o.party))).clamp(true); return { f: (ac) => s(R.get(ac)[key]), legend: ramp(`${o.party} vote share, ${y}`, s, '0%', '60%+') }; }
    if (o.layer === 'margin') { const s = d3.scaleSequential([0, 40], d3.interpolateRgb('#F2D58F', '#1E3550')).clamp(true); return { f: (ac) => s(R.get(ac).margin_pct), legend: ramp(`Winning margin, ${y} (pts)`, s, 'close', '40+ pts') }; }
    if (o.layer === 'turnout') { const s = d3.scaleSequential([40, 92], d3.interpolateRgb('#1E3550', '#D4B36A')).clamp(true); return { f: (ac) => s(R.get(ac).turnout), legend: ramp(`Turnout, ${y} (votes counted / electors)`, s, '40%', '92%') }; }
    if (o.layer === 'change') { const f = (ac) => changeColor(ac); return { f, legend: changeLegend() }; }
    if (o.layer === 'gender') { const s = d3.scaleDiverging([-8, 0, 8], (t) => d3.interpolateRgb('#3E86D8', '#E2559B')(t)).clamp(true); return { f: (ac) => s(DATA.pollById.get(ac).turnout_women - DATA.pollById.get(ac).turnout_men), legend: ramp('Women minus men turnout, 2023 (pts)', s, 'men higher', 'women higher', true) }; }
    if (o.layer === 'nota') { const P = DATA.pollById; return { f: (ac) => (P.get(ac).nota > P.get(ac).margin ? 'var(--gold)' : 'color-mix(in srgb, var(--oth) 35%, var(--panel))'), legend: `<h4>NOTA vs winning margin, 2023</h4><div class="row"><span><span class="sw" style="background:var(--gold)"></span> NOTA larger than margin</span><span>${DATA.polling.filter((p) => p.nota > p.margin).length}</span></div><div class="row"><span><span class="sw" style="background:var(--oth)"></span> Margin larger</span><span>${DATA.polling.filter((p) => p.nota <= p.margin).length}</span></div>` }; }
  }
  function winnerLegend(y) {
    const c = {}; DATA.res(y).forEach((r) => { const k = mainOf(r.winner_party); c[k] = (c[k] || 0) + 1; });
    return `<h4>${y} result (seats)</h4>` + ['INC', 'BRS', 'BJP', 'AIMIM', 'Others'].filter((p) => c[p]).map((p) => `<div class="row"><span><span class="sw" style="background:${pc(p)}"></span> ${p}</span><span>${c[p]}</span></div>`).join('');
  }
  function changeColor(ac) {
    const by = DATA.byelections.find((b) => b.ac === ac), ch = DATA.changeById.get(ac);
    if (by) return 'var(--inc)'; if (ch) return 'color-mix(in srgb, var(--inc) 45%, var(--brs))'; if (ac === 65) return 'var(--faint)';
    return 'color-mix(in srgb, var(--oth) 25%, var(--panel))';
  }
  function changeLegend() {
    return `<h4>Change since Dec 2023</h4><div class="row"><span><span class="sw" style="background:var(--inc)"></span> By-election gain (INC)</span><span>2</span></div><div class="row"><span><span class="sw" style="background:color-mix(in srgb, var(--inc) 45%, var(--brs))"></span> BRS MLA aligned with INC</span><span>10</span></div><div class="row"><span><span class="sw" style="background:var(--faint)"></span> MLA left party</span><span>1</span></div>`;
  }
  function ramp(title, s, a, b) {
    const stops = d3.range(0, 1.01, 0.1).map((t) => { const d = s.domain(); const v = d.length === 3 ? d[0] + t * (d[2] - d[0]) : d[0] + t * (d[1] - d[0]); return s(v); });
    return `<h4>${esc(title)}</h4><div class="ramp" style="background:linear-gradient(90deg,${stops.join(',')})"></div><div class="ramp-l"><span>${a}</span><span>${b}</span></div>`;
  }

  function draw(W) {
    const H = o.height || Math.round(W * 0.92);
    const proj = d3.geoMercator().fitExtent([[8, 8], [W - 8, H - 8]], geo); path = d3.geoPath(proj);
    svgSel = d3.select(el).append('svg').attr('class', 'map-svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Map of Telangana\'s 119 Assembly constituencies');
    gSel = svgSel.append('g');
    const cs = scaleFor();
    gSel.selectAll('path.ac').data(feats).join('path').attr('class', (d) => 'ac' + (d.properties.ac === current ? ' sel' : '')).attr('d', path).attr('tabindex', o.compact ? null : 0)
      .attr('aria-label', (d) => DATA.acById.get(d.properties.ac).name).style('fill', (d) => cs.f(d.properties.ac))
      .on('pointermove', (e, d) => tip(e, acTip(d.properties.ac))).on('pointerleave', () => tip())
      .on('click', (e, d) => select(d.properties.ac, true))
      .on('keydown', (e, d) => { if (e.key === 'Enter') select(d.properties.ac, true); });
    if (o.outlines.district) gSel.append('path').attr('class', 'outline').attr('d', path(topojson.mesh(topo, topo.objects.ac, (a, b) => a !== b && dist(a) !== dist(b))));
    if (o.outlines.pc) gSel.append('path').attr('class', 'outline pc').attr('d', path(topojson.mesh(topo, topo.objects.ac, (a, b) => a !== b && a.properties.pc !== b.properties.pc)));
    gSel.append('path').attr('class', 'outline').style('stroke-opacity', 0.8).attr('d', path(topojson.mesh(topo, topo.objects.ac, (a, b) => a === b)));
    zoom = d3.zoom().scaleExtent([1, 8]).on('zoom', (e) => gSel.attr('transform', e.transform));
    if (!o.compact) svgSel.call(zoom).on('dblclick.zoom', null);
    const lg = el.parentElement.querySelector('.map-legend'); if (lg) lg.innerHTML = cs.legend;
  }
  const dist = (f) => DATA.acById.get(f.properties.ac).district_old;
  function acTip(ac) {
    const c = DATA.acById.get(ac), r = DATA.resAt(o.year, ac) || DATA.resAt(2023, ac), p = DATA.pollById.get(ac);
    const rows = [['Winner', `${r.winner} (${r.winner_party})`, pc(mainOf(r.winner_party))], ['Runner-up', r.runner_party], ['Margin', `${fmt.int(r.margin_votes)} (${fmt.pct(r.margin_pct)})`], ['Turnout', fmt.pct(r.turnout)]];
    if (o.layer === 'share') rows.push([`${o.party} share`, fmt.pct(r[o.party.toLowerCase() + '_share'])]);
    if (o.layer === 'gender') rows.push(['Women / men turnout', `${fmt.pct(p.turnout_women)} / ${fmt.pct(p.turnout_men)}`]);
    if (o.layer === 'nota') rows.push(['NOTA / margin', `${fmt.int(p.nota)} / ${fmt.int(p.margin)}`]);
    if (o.layer === 'change') { const ch = DATA.changeById.get(ac); if (ch) rows.push(['Change', ch.type]); }
    return tipRows(`${ac}. ${c.name} (${c.reservation}) · ${o.layer === 'gender' || o.layer === 'nota' ? 2023 : o.year}`, rows);
  }
  function select(ac, user) {
    current = ac; svgSel.selectAll('path.ac').classed('sel', (d) => d.properties.ac === ac);
    if (user && o.onSelect) o.onSelect(ac);
  }
  const f = responsive(el, draw);
  return {
    set(p) { Object.assign(o, p); f(); },
    select,
    zoomBy(k) { svgSel.transition().duration(300).call(zoom.scaleBy, k); },
    reset() { svgSel.transition().duration(400).call(zoom.transform, d3.zoomIdentity); },
    focus(ac) {
      const ft = feats.find((d) => d.properties.ac === ac); if (!ft) return;
      const [[x0, y0], [x1, y1]] = path.bounds(ft), vb = svgSel.attr('viewBox').split(' ').map(Number);
      const k = Math.min(6, 0.35 / Math.max((x1 - x0) / vb[2], (y1 - y0) / vb[3]));
      svgSel.transition().duration(600).call(zoom.transform, d3.zoomIdentity.translate(vb[2] / 2, vb[3] / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2));
      select(ac, false);
    },
  };
}
function partyHex(p) { return { INC: '#3E86D8', BRS: '#E2559B', BJP: '#F0923A', AIMIM: '#2FA36B', TDP: '#E2C230' }[p] || '#9AA4B2'; }

export function mapShell(id, { tabs = true, legend = true } = {}) {
  return `<div class="map-wrap">${tabs ? `<div class="map-tabs" id="${id}-tabs" role="group" aria-label="Map layer">${Object.entries(MAP_LAYERS).slice(0, 5).map(([k, v], i) => `<button type="button" data-layer="${k}" aria-pressed="${i === 0}">${v.label}${k === 'winner' ? ' (2023)' : ''}</button>`).join('')}</div>` : ''}
    <div class="map-stage"><div class="chart" id="${id}"></div>
    <div class="map-ctl no-print"><button type="button" data-z="in" aria-label="Zoom in">${icon('plus')}</button><button type="button" data-z="out" aria-label="Zoom out">${icon('minus')}</button><button type="button" data-z="reset" aria-label="Reset view">${icon('locate')}</button></div>
    ${legend ? '<div class="map-legend"></div>' : ''}</div></div>`;
}
export function wireMapControls(wrap, ctl) {
  wrap.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => (b.dataset.z === 'in' ? ctl.zoomBy(1.6) : b.dataset.z === 'out' ? ctl.zoomBy(1 / 1.6) : ctl.reset())));
}
