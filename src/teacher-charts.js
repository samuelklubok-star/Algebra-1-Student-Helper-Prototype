/*
 * The Teacher app's small charts (the owner's plan of January 1, 2027, step T3): one measure by week, drawn with plain HTML
 * and one SVG line, no library. Each has a title, one sentence that says what it shows, the chart, and the same numbers as
 * a table under it ("See the numbers").
 *   StepCheckTeacherCharts.make(h, o) -> a <figure>
 *     o: { id, title, sub, says, kind: 'line' | 'bars' | 'stack', weeks: [{ n, name }], series: [{ key, name }],
 *          values: [[number | null for each series] for each week], max, ticks: [{ at, name }], goal?: { at, name },
 *          read(i) -> the week in words, table: { head: [...], rows: [[...]] },
 *          axis?: what the columns are ("Week"), level?: the title's heading level (3), cut?: { at, name }: a line before column
 *          `at`, with its name: what came before it and what came after. A week's `label` is what stands under its column }
 * One axis, one color: a chart of several parts ("stack") tells them apart by their fill (solid, striped, an empty box),
 * so it reads in print, in forced colors and with any color vision. A pointer over a week puts that week in words on the
 * line under the chart; the table holds the same for the keyboard and a screen reader. The chart itself is one image with
 * its sentence as the label. Plain ES5; no clock, storage or network. The styles are in src/teacher.css ("the charts").
 */
(function (root) {
  'use strict';
  function pct(v, max) { return Math.round(10000 * Math.max(0, Math.min(1, max ? v / max : 0))) / 100; }
  // a round top for the axis: 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, then hundreds
  function top(v) { var S = [4, 6, 8, 10, 12, 16, 20, 24, 30, 40, 50, 60, 80, 100, 120, 160, 200, 240, 300, 400, 500, 600, 800, 1000], i; for (i = 0; i < S.length; i++) if (S[i] >= v) return S[i]; return Math.ceil(v / 500) * 500; }
  // the line's pieces: a week with no number leaves a gap, never a guess
  function runs(values) {
    var out = [], run = [];
    values.forEach(function (v, i) { if (v[0] === null) { if (run.length) out.push(run); run = []; } else run.push(i); });
    if (run.length) out.push(run);
    return out;
  }
  function make(h, o) {
    var n = o.weeks.length, read = h('p', { class: 'tc-read', 'aria-hidden': 'true', text: o.read(n - 1) }), plot = h('div', { class: 'tc-plot', role: 'img', 'aria-labelledby': o.id + '-t ' + o.id + '-s' });
    o.ticks.forEach(function (t) { plot.appendChild(h('span', { class: 'tc-grid' + (t.at === 0 ? ' tc-base' : ''), style: 'bottom:' + pct(t.at, o.max) + '%' }, h('span', { class: 'tc-tick', text: t.name }))); });
    if (o.goal) plot.appendChild(h('span', { class: 'tc-goal', style: 'bottom:' + pct(o.goal.at, o.max) + '%' }, h('span', { class: 'tc-goal-name', text: o.goal.name })));
    if (o.kind === 'line') {
      var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'tc-line'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
      runs(o.values).forEach(function (run) {
        var l = document.createElementNS(NS, 'polyline');
        l.setAttribute('points', run.map(function (i) { return (100 * (i + 0.5) / n).toFixed(3) + ',' + (100 - pct(o.values[i][0], o.max)).toFixed(3); }).join(' '));
        svg.appendChild(l);
      });
      plot.appendChild(svg);
    }
    var cols = h('div', { class: 'tc-cols' });
    o.weeks.forEach(function (w, i) {
      var col = h('div', { class: 'tc-col', 'data-week': w.n }), v = o.values[i];
      if (o.kind === 'line') { if (v[0] !== null) col.appendChild(h('span', { class: 'tc-dot', style: 'bottom:' + pct(v[0], o.max) + '%' })); }
      else {
        var stack = h('span', { class: 'tc-stack' });
        v.forEach(function (x, k) { if (x) stack.appendChild(h('span', { class: 'tc-bar tc-' + o.series[k].key, style: 'height:' + pct(x, o.max) + '%' })); });
        col.appendChild(stack);
      }
      col.appendChild(h('span', { class: 'tc-week', text: w.label || String(w.n) }));
      function on() { read.textContent = o.read(i); Array.prototype.forEach.call(cols.children, function (c) { c.classList.toggle('is-on', c === col); }); }
      col.addEventListener('pointerenter', on); col.addEventListener('pointerdown', on);
      cols.appendChild(col);
    });
    cols.addEventListener('pointerleave', function () { read.textContent = o.read(n - 1); Array.prototype.forEach.call(cols.children, function (c) { c.classList.remove('is-on'); }); });
    plot.appendChild(cols);
    if (o.cut) plot.appendChild(h('span', { class: 'tc-cut' + (o.cut.at > n / 2 ? ' tc-cut--left' : ''), style: 'left:' + pct(o.cut.at, n) + '%' }, h('span', { class: 'tc-cut-name', text: o.cut.name })));
    return h('figure', { class: 'tc', id: o.id, 'aria-labelledby': o.id + '-t' },
      h('h' + (o.level || 3), { class: 'step-title tc-title', id: o.id + '-t', text: o.title }), o.sub ? h('p', { class: 'tc-sub', text: o.sub }) : null,
      h('p', { class: 'tc-says', id: o.id + '-s', text: o.says }),
      o.series.length > 1 ? h('ul', { class: 'tc-key', 'aria-label': 'What the fills mean' }, o.series.map(function (s) { return h('li', null, h('span', { class: 'tc-swatch tc-' + s.key, 'aria-hidden': 'true' }), s.name); })) : null,
      plot, h('p', { class: 'tc-axis', 'aria-hidden': 'true', text: o.axis || 'Week' }), read,
      h('details', { class: 'tc-table' }, h('summary', { 'aria-label': 'See the numbers: ' + o.title }, 'See the numbers'),
        h('table', { class: 't-table' }, h('thead', null, h('tr', null, o.table.head.map(function (t) { return h('th', { scope: 'col', text: t }); }))),
          h('tbody', null, o.table.rows.map(function (r) { return h('tr', null, r.map(function (c, k) { return h(k ? 'td' : 'th', k ? { text: String(c) } : { scope: 'row', text: String(c) }); })); })))));
  }
  root.StepCheckTeacherCharts = { make: make, pct: pct, top: top, runs: runs };
  if (typeof module === 'object' && module.exports) module.exports = root.StepCheckTeacherCharts;
}(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this)));
