/*
 * Algebra Step Checker: visual hints (small steps, part 1, section 3).
 *
 * Seven more pictures, all drawn by code from the math of one line (never typed in by hand), so a picture and the
 * symbols always agree:
 *   balance    a balance scale for an equation or inequality: one chip per term as written on each pan
 *   area       an area model for a product k(a + b), (a + b)(c + d), (a + b)² or a trinomial to factor
 *   tape       a tape diagram for ax + b = c (a copies of x and the number, over a bar of c; for ax − b = c, the copies
 *              of x over c and the b taken away), never drawn to scale
 *   machine    a function machine: in, the rule as written, out "?"
 *   tableGraph a table linked to a graph: the points a line names, or a rule y = mx + b (its start and its step)
 *   parabola   a sketch of a quadratic: opens up or down, the y-intercept as written, nothing else labelled
 *   dataPlot   a dot plot of a list of numbers
 * and, for the units that had none (the December 2026 review, proposal 2.5): twoTables, timesChain, slopeTriangle,
 * squareTiles, fractionStrips, percentBar and numberCards (see their section below).
 * The pictures of V1 to V5 (algebra tiles, term groups, number lines, symbol chips, labeled shapes) stay in
 * src/pictures.js.
 *
 * Every scene function returns plain data ({ ok, model, width, height, shapes, text, labels }) or a refusal with a
 * reason as data ({ ok: false, reason }); only draw() touches the DOM (SVG via createElementNS + textContent).
 * No answers: a picture shows what the student wrote (the terms, the factors, the data), a "?" where a value would
 * be worked out, and never a kind's total, a product, a root, a vertex, a mean or the next line. texts(scene) lists
 * every word and label a scene can show, for the leak tests (test/visuals.js) and the page's own guard.
 * The limits are the `visuals` section of src/pictures-config.js; the words are `vz-` keys in src/strings.js.
 * UMD like src/engine.js: Node require / window.StepCheckVisuals. Plain ES5, no DOM outside draw(), no clock,
 * storage or network.
 */
(function (root, factory) {
  // getMath: math.js, read only to draw the curves of a graph a problem gives (the grid, extension 6, Part 4)
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./pictures.js'), function () { return require('./pictures-config.js'); }, function () { return require('mathjs'); });
  else root.StepCheckVisuals = factory(root.StepCheck, root.StepCheckPictures, function () { return root.StepCheckPicturesConfig; }, function () { return root.math; });
}(typeof self !== 'undefined' ? self : this, function (S, P, getConfig, getMath) {
  'use strict';

  var VERSION = 1;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MINUS = '−';
  var MODELS = ['balance', 'area', 'tape', 'machine', 'tableGraph', 'parabola', 'dataPlot', 'contrast',
    // the December 2026 review, proposal 2.5: pictures for the units that had none
    'twoTables', 'timesChain', 'slopeTriangle', 'squareTiles', 'fractionStrips', 'percentBar', 'numberCards'];
  var CONTRAST_MODES = ['same-pan', 'both-pans', 'one-pan'];   // Algebra 1 plan, Part 2, item 4: the "same pan vs both pans" balance
  // every text key a scene can hold (all in src/strings.js, English and Spanish)
  // the grid on the page (extension 6, Part 4): every text key its scenes can hold
  var GRID_TEXT_KEYS = [
    'gd-grid', 'gd-grid-step', 'gd-numline', 'gd-numline-step', 'gd-grid-plain', 'gd-numline-plain', 'gd-backdrop', 'gd-start',
    'gd-marks-none', 'gd-marks', 'gd-mark-vertex', 'gd-mark-zero', 'gd-mark-yint', 'gd-mark-endpoint', 'gd-mark-open', 'gd-mark-closed',
    'gd-mark-axis', 'gd-mark-asymptote', 'gd-line-two', 'gd-style-dashed', 'gd-style-solid', 'gd-shade-above', 'gd-shade-below',
    'gd-shade-left', 'gd-shade-right', 'gd-dot-open', 'gd-dot-closed', 'gd-dot-plain', 'gd-done',
    'gd-given', 'gd-given-plain', 'gd-given-option', 'gd-given-table', 'gd-typed', 'gd-typed-nums', 'gd-typed-off',
    'gd-lab-vertex', 'gd-lab-zero', 'gd-lab-yint', 'gd-lab-endpoint', 'gd-lab-open', 'gd-lab-closed', 'gd-lab-axis', 'gd-lab-asymptote'
  ];
  var TEXT_KEYS = [
    'vz-balance', 'vz-pan-left', 'vz-pan-right', 'vz-pan-empty', 'vz-level', 'vz-heavier-left', 'vz-heavier-right', 'vz-outlined',
    'vz-area', 'vz-area-of', 'vz-area-rows', 'vz-area-cols', 'vz-area-blank', 'vz-area-factor', 'vz-area-corners', 'vz-area-middle',
    'vz-tape', 'vz-tape-top', 'vz-tape-top-x', 'vz-tape-bottom', 'vz-tape-bottom-take', 'vz-tape-same', 'vz-cap-tape-take',
    'vz-machine', 'vz-machine-in', 'vz-machine-rule', 'vz-machine-out',
    'vz-table', 'vz-table-row', 'vz-table-blank', 'vz-graph-points', 'vz-graph-two', 'vz-graph-start', 'vz-graph-step-up', 'vz-graph-step-down', 'vz-graph-step-flat',
    'vz-parabola', 'vz-opens-up', 'vz-opens-down', 'vz-y-intercept',
    'vz-dots', 'vz-dots-values', 'vz-dot-each',
    'vz-why-none', 'vz-why-too-many', 'vz-why-shape', 'vz-why-narrow', 'vz-why-not-linear', 'vz-why-negative-copies', 'vz-why-fraction',
    'vz-cap-balance', 'vz-cap-area', 'vz-cap-area-factor', 'vz-cap-tape', 'vz-cap-machine', 'vz-cap-tableGraph', 'vz-cap-parabola', 'vz-cap-dataPlot',
    'vz-of-line', 'vz-of-problem', 'vz-x-axis', 'vz-y-axis',
    'vz-contrast', 'vz-contrast-before', 'vz-contrast-after', 'vz-contrast-after-same-pan', 'vz-contrast-after-both-pans', 'vz-contrast-after-one-pan',
    'vz-contrast-same-pan', 'vz-contrast-both-pans', 'vz-contrast-one-pan', 'vz-contrast-grouped', 'vz-contrast-removed', 'vz-contrast-up-left', 'vz-contrast-up-right',
    'vz-cap-contrast',
    // data plots (Part 4, item 13)
    'vz-hist', 'vz-hist-bar', 'vz-box', 'vz-box-values', 'vz-scatter', 'vz-scatter-points', 'vz-cap-dot', 'vz-cap-histogram', 'vz-cap-box', 'vz-cap-scatter',
    // a worked example's points on a grid (feel review 2.4)
    'vz-plot', 'vz-plot-point', 'vz-plot-origin', 'vz-plot-go-right', 'vz-plot-go-left', 'vz-plot-go-up', 'vz-plot-go-down',
    'vz-plot-lab-right', 'vz-plot-lab-left', 'vz-plot-lab-up', 'vz-plot-lab-down',
    // the later units (the December 2026 review, proposal 2.5)
    'vz-tables', 'vz-tables-one', 'vz-tables-blank', 'vz-chain', 'vz-chain-step', 'vz-chain-count', 'vz-chain-more', 'vz-chain-end',
    'vz-slope', 'vz-slope-legs', 'vz-slope-slant', 'vz-square', 'vz-square-take', 'vz-square-sides', 'vz-square-corner',
    'vz-strips', 'vz-strip', 'vz-bar', 'vz-bar-whole', 'vz-bar-part', 'vz-cards',
    'vz-cap-twoTables', 'vz-cap-timesChain', 'vz-cap-slopeTriangle', 'vz-cap-squareTiles', 'vz-cap-fractionStrips', 'vz-cap-percentBar', 'vz-cap-numberCards',
    // "See what you found" (feel review, proposal 3.2)
    'vz-found-balance', 'vz-found-cross', 'vz-found-cross-at', 'vz-found-roots', 'vz-found-roots-one', 'vz-found-roots-two',
    'vz-found-median', 'vz-found-median-lab', 'vz-cap-found-balance', 'vz-cap-found-cross', 'vz-cap-found-roots', 'vz-cap-found-median'
  ].concat(GRID_TEXT_KEYS);
  var WHY = { 'not-positive': 'vz-why-shape', 'longer': 'vz-why-shape', 'to-scale': 'vz-why-shape', 'too-many': 'vz-why-too-many', 'too-narrow': 'vz-why-narrow', 'not-linear': 'vz-why-not-linear', 'negative-copies': 'vz-why-negative-copies', 'fraction': 'vz-why-fraction' };
  var FONT = 15, PAD = 8;

  // ------------------------------------------------------------------ helpers
  function r2(v) { return Math.round(v * 100) / 100; }
  function isArray(x) { return Object.prototype.toString.call(x) === '[object Array]'; }
  function isPlain(x) { return !!x && typeof x === 'object' && !isArray(x); }
  function merged(base, over) {
    if (!isPlain(over)) return base;
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over) if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = isPlain(base[k]) && isPlain(over[k]) ? merged(base[k], over[k]) : over[k];
    return out;
  }
  var DEFAULTS = {
    width: 324, minWidth: 160,
    visuals: {
      maxWidth: 520,
      balance: { maxChips: 8 },
      area: { maxCells: 16 },
      tape: { maxCopies: 6 },
      tableGraph: { maxPoints: 6, rows: 4, minSpan: 4 },
      parabola: { samples: 48, span: 3 },
      dataPlot: { maxValues: 40, maxTicks: 25 },
      contrast: { autoShowPerVisit: 2, positiveOnly: true, minFrame: 230, gap: 16, examples: {} },
      plotExample: { maxPoints: 3, maxCoord: 9, minSpan: 7, cell: 44, maxHeight: 266 },
      twoTables: { rows: 3 }, timesChain: { maxSteps: 4, steps: 3 }, fractionStrips: { maxParts: 12 }, percentBar: { maxTimes: 3 }, numberCards: { maxCards: 12 },
      found: { on: true, kinds: ['balance', 'cross', 'roots', 'median'], span: 8, maxSquares: 24, maxHeight: 240 },
      // the same as src/pictures-config.js (it wins): with no config, every plot that could show the value asked waits
      dataWaits: { dot: ['median', 'q1', 'q3', 'iqr', 'min', 'max', 'range', 'mode', 'count'], histogram: ['count'],
        box: ['min', 'q1', 'median', 'q3', 'max', 'iqr', 'range'], scatter: ['r', 'association'] }
    },
    grid: {
      tools: { plot: 'points', move: 'points', cross: 'points', line: 'line', numline: 'numline', ineq: 'ineq', curve: 'curve' },
      steps: [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000],
      maxCells: 30, maxCellsExact: 60, minHalf: 10, slack: 3, round: 5, around: 4, crossReach: 20, halfTap: 0.2, minCell: 9, maxHeight: 460, labelGapX: 26, labelGapY: 18,
      maxPoints: 8, samples: 200, numline: { height: 78 }, given: { maxCells: 20, optionWidth: 230, labelX: 16, labelY: 13, stretch: 1.7 }
    }
  };
  function configOf(opts) {
    var base = merged(DEFAULTS, (typeof getConfig === 'function' && getConfig()) || {});
    return merged(base, opts && opts.config);
  }
  function widthOf(opts, cfg) {
    var w = opts && opts.width ? Math.floor(opts.width) : cfg.width;
    return Math.min(cfg.visuals.maxWidth, w);
  }
  function refuse(model, reason, params) { return { ok: false, model: model, reason: reason, text: [{ key: WHY[reason] || 'vz-why-none', params: params || {} }] }; }
  function textWidth(s, font) { return P && P.textWidth ? P.textWidth(s, font) : String(s).length * (font || FONT) * 0.6; }
  // a label as the page writes math: a true minus, a raised dot for times, every whole-number power raised (x⁴, not x^4)
  var RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function pretty(s) {
    return String(s).replace(/-/g, MINUS).replace(/\*/g, '·').replace(/\s+/g, ' ')
      .replace(/\^(\d+)\b/g, function (m, d) { return d.split('').map(function (c) { return RAISED.charAt(+c); }).join(''); });
  }
  function numText(q) {
    if (!q) return '';
    if (q.d === 1) return String(q.n).replace('-', MINUS);
    return (q.n < 0 ? MINUS : '') + Math.abs(q.n) + '/' + q.d;
  }
  // a term's label as the student wrote it: the first term keeps its own sign, "+ 3" becomes "3", "- 4" becomes "−4"
  function termLabel(term) { return pretty(String(term.text).replace(/^\+\s*/, '').replace(/^-\s*/, '-')); }
  function isNeg(term) { return term.coef ? term.coef.n < 0 : /^-/.test(term.text); }
  function kindOf(term) { return term.power === 0 ? '1' : term.variable && term.variable !== 'x' ? 'other' : term.power === 1 ? 'x' : term.power === 2 ? 'x2' : 'other'; }
  function stripLead(line) {
    // "y =", "f(x) =", "g(x) =" in front of a rule: the rule is what gets drawn
    var m = /^\s*([a-z]\(\s*x\s*\)|y)\s*=\s*(.+)$/i.exec(String(line));
    return m ? { out: m[1].replace(/\s+/g, ''), rule: m[2] } : null;
  }
  function likesOf(side) {
    var m = { x2: null, x: null, '1': null, other: false };
    side.likes.forEach(function (lk) {
      var k = lk.like === '1' ? '1' : lk.variable !== 'x' ? 'other' : lk.power === 1 ? 'x' : lk.power === 2 ? 'x2' : 'other';
      if (k === 'other') m.other = true; else m[k] = lk.total;
    });
    return m;
  }
  function fmt(v) { return String(r2(v)).replace('-', MINUS); }
  function text(x, y, s, cls, extra) { var o = { type: 'text', x: r2(x), y: r2(y), text: String(s), cls: cls || 'vz-label' }; if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k]; return o; }
  function rect(x, y, w, h, cls, extra) { var o = { type: 'rect', x: r2(x), y: r2(y), w: r2(w), h: r2(h), cls: cls }; if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k]; return o; }
  function line(x1, y1, x2, y2, cls) { return { type: 'line', x1: r2(x1), y1: r2(y1), x2: r2(x2), y2: r2(y2), cls: cls }; }
  function circle(x, y, r, cls, extra) { var o = { type: 'circle', x: r2(x), y: r2(y), r: r, cls: cls }; if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k]; return o; }
  function poly(pts, cls) { return { type: 'polygon', points: pts.map(function (p) { return [r2(p[0]), r2(p[1])]; }), cls: cls }; }
  function pathOf(pts, cls, closed) { return { type: 'path', points: pts.map(function (p) { return [r2(p[0]), r2(p[1])]; }), cls: cls, closed: !!closed }; }
  function arrow(x1, y1, x2, y2, cls) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, hx = x2 - ux * 8, hy = y2 - uy * 8;
    return [line(x1, y1, hx, hy, cls), poly([[x2, y2], [hx - uy * 4.5, hy + ux * 4.5], [hx + uy * 4.5, hy - ux * 4.5]], cls + '-head')];
  }
  // mods (the contrast scene): gone, a chip taken off the pan (dashed, faded, a line through it); ring, a chip inside
  // the outlined group of like terms
  function chipShape(x, y, label, kind, neg, outlined, extra, mods) {
    var w = r2(textWidth(label, FONT) + 2 * PAD), h = 28, out = [], gone = !!(mods && mods.gone);
    var box = rect(x, y, w, h, 'vz-chip__box' + (neg ? ' vz-chip__box--neg' : ''), extra);
    out.push({ type: 'group', cls: 'vz-chip pic-k-' + kind + (neg ? ' vz-chip--neg' : '') + (outlined ? ' is-outlined' : '') + (gone ? ' vz-chip--gone' : '') + (mods && mods.ring ? ' vz-chip--ring' : ''), termId: extra && extra.termId,
      shapes: [box].concat(neg ? [rect(x + 3, y + 3, w - 6, h - 6, 'vz-chip__hatch')] : []).concat([text(x + w / 2, y + h / 2, label, 'vz-chip__label')]).concat(gone ? [line(x + 4, y + h - 4, x + w - 4, y + 4, 'vz-chip__cross')] : []) });
    return { shapes: out, w: w, h: h };
  }
  // chips laid out in rows inside a width, bottom row first (they sit on a pan or a shelf)
  function flowChips(items, room, gap) {
    var rows = [[]], widths = [0];
    items.forEach(function (it) {
      var w = textWidth(it.label, FONT) + 2 * PAD, r = rows.length - 1;
      if (widths[r] > 0 && widths[r] + gap + w > room) { rows.push([]); widths.push(0); r++; }
      rows[r].push(it); widths[r] += (widths[r] ? gap : 0) + w;
    });
    return { rows: rows, widths: widths };
  }
  function focusHas(focus, term) { return !!(focus && typeof focus.start === 'number' && term.start >= focus.start && term.end <= focus.end); }

  // ------------------------------------------------------------------ balance
  // The scale itself: the stand, the beam (level, or tilted: 1 means the right pan hangs lower), the strings, the two
  // pans and the chips on them, one per item (label, kind, neg, id, outlined; the contrast scene adds gone and ring).
  // Chips flow in rows from the pan up. The ring chips of a pan get one outline around them, behind the chips.
  function panLayout(sides, W, tilt) {
    var panW = Math.floor((W - 3 * PAD) / 2), gap = 6, flows = sides.map(function (it) { return flowChips(it, panW - 2 * PAD, gap); });
    var rowsMax = Math.max(flows[0].rows.length, flows[1].rows.length), chipH = 28, stack = rowsMax * (chipH + 4);
    var drop = tilt ? 9 : 0, beamY = PAD + 6 + drop, hang = 10, panY0 = beamY + hang + stack + 6, H = panY0 + drop + 26, shapes = [], cx = W / 2;
    var pans = [{ x: PAD, dy: tilt < 0 ? drop : -drop }, { x: W - PAD - panW, dy: tilt > 0 ? drop : -drop }];
    // the stand, the pivot and the beam
    shapes.push(line(cx, beamY, cx, H - 4, 'vz-stand'));
    shapes.push(line(cx - 24, H - 4, cx + 24, H - 4, 'vz-stand'));
    shapes.push(line(pans[0].x + panW / 2, beamY + pans[0].dy, pans[1].x + panW / 2, beamY + pans[1].dy, 'vz-beam'));
    shapes.push(circle(cx, beamY, 4, 'vz-pivot'));
    pans.forEach(function (pan, i) {
      var py = panY0 + pan.dy, px = pan.x, top = beamY + pan.dy;
      // the strings from the beam end to the pan's ends, then the pan
      shapes.push(line(px + panW / 2, top, px + 2, py, 'vz-string'));
      shapes.push(line(px + panW / 2, top, px + panW - 2, py, 'vz-string'));
      shapes.push(line(px, py, px + panW, py, 'vz-pan'));
      // chips from the pan up
      var y = py - chipH - 2, ringAt = shapes.length, ring = null;
      flows[i].rows.forEach(function (row, ri) {
        var x = px + (panW - flows[i].widths[ri]) / 2;
        row.forEach(function (it) {
          var c = chipShape(x, y, it.label, it.kind, it.neg, it.outlined, { termId: it.id }, { gone: it.gone, ring: it.ring });
          if (it.ring) ring = ring ? { x0: Math.min(ring.x0, x), y0: Math.min(ring.y0, y), x1: Math.max(ring.x1, x + c.w), y1: Math.max(ring.y1, y + c.h) } : { x0: x, y0: y, x1: x + c.w, y1: y + c.h };
          shapes = shapes.concat(c.shapes); x += c.w + gap;
        });
        y -= chipH + 4;
      });
      if (ring) shapes.splice(ringAt, 0, rect(ring.x0 - 4, ring.y0 - 4, ring.x1 - ring.x0 + 8, ring.y1 - ring.y0 + 8, 'vz-ring'));
    });
    return { shapes: shapes, height: H };
  }
  // K03: at least one letter term, and every letter term has 0 in front (read from the written coefficient)
  function zeroLetterLine(T) {
    var any = false, all = true;
    T.sides.forEach(function (side) { side.terms.forEach(function (tm) { if (!tm.variable) return; any = true; if (!tm.coef || tm.coef.n !== 0) all = false; }); });
    return any && all;
  }
  // K03: left minus right is a number other than 0 (the letter terms cancel, the numbers differ): never true
  function neverTrue(T) {
    if (T.sides.length !== 2) return false;
    var n = T.normalized, L = n.slice(T.sides[0].start, T.sides[0].end), R = n.slice(T.sides[1].start, T.sides[1].end), P = null;
    try { P = S.analyzeProblem('Simplify (' + L + ') - (' + R + ')'); } catch (e) { P = null; }
    return !!(P && P.ok && P.poly && P.poly.length === 1 && Math.abs(P.poly[0]) > 1e-12);
  }
  // One chip per term as written on each pan (a group in parentheses is one chip with the group as written). The beam
  // is level for "=", and tips toward the heavier side for an inequality. Nothing is added up. A line with no letter on
  // either side is refused ('no-letter'): 12 = 3 drawn level would show a false line as true.
  function balance(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), T = S.terms(vis.line);
    if (W < cfg.minWidth) return refuse('balance', 'too-narrow');
    if (!T.ok || T.sides.length !== 2) return refuse('balance', 'shape');
    // numbers alone on both pans (12 = 3): a level beam would show a false line as true, so no balance for it
    if (!T.sides.some(function (side) { return side.terms.some(function (tm) { return !!tm.variable; }); })) return refuse('balance', 'no-letter');
    // K03: every letter term with 0 in front (0x = −9, 0x + 5 = 9, 0x < 5): drawn level it would show a false line as
    // true, so no balance for it (0x = 0 is refused like 3 = 3)
    if (zeroLetterLine(T)) return refuse('balance', 'zero-letter');
    // K03: an equation whose letter terms cancel and whose numbers differ (3x + 12 = 3x + 3) is never true: no level beam
    if (T.ops[0] === '=' && neverTrue(T)) return refuse('balance', 'no-solution');
    var op = T.ops[0], norm = T.normalized, sides = T.sides.map(function (side) {
      var items = [], done = {};
      side.terms.forEach(function (tm) {
        if (tm.group) {
          if (done[tm.group]) return;
          done[tm.group] = true;
          var g = null;
          side.groups.forEach(function (gg) { if (gg.id === tm.group) g = gg; });
          while (g && g.parent) { var pg = null; side.groups.forEach(function (gg) { if (gg.id === g.parent) pg = gg; }); if (!pg || done[pg.id]) break; done[pg.id] = true; g = pg; }
          var txt = pretty(norm.slice(g.start, g.end).replace(/^\+\s*/, ''));
          items.push({ label: txt, kind: 'group', neg: g.sign < 0, id: g.id, outlined: !!(vis.focus && g.start >= vis.focus.start && g.end <= vis.focus.end) });
        } else items.push({ label: termLabel(tm), kind: kindOf(tm), neg: isNeg(tm), id: tm.id, outlined: focusHas(vis.focus, tm) });
      });
      return items;
    });
    if (sides[0].length > cfg.visuals.balance.maxChips || sides[1].length > cfg.visuals.balance.maxChips) return refuse('balance', 'too-many');
    var tilt = op === '=' ? 0 : (op === '<' || op === '≤' || op === '<=') ? 1 : -1;   // 1: the right pan hangs lower
    var lay = panLayout(sides, W, tilt), shapes = lay.shapes, H = lay.height;
    var labels = sides.map(function (it) { return it.map(function (c) { return c.label; }); });
    var txt = [{ key: 'vz-balance' },
      { key: labels[0].length ? 'vz-pan-left' : 'vz-pan-empty', params: { items: labels[0].join(', '), side: 'left' } },
      { key: labels[1].length ? 'vz-pan-right' : 'vz-pan-empty', params: { items: labels[1].join(', '), side: 'right' } },
      { key: tilt === 0 ? 'vz-level' : tilt > 0 ? 'vz-heavier-right' : 'vz-heavier-left' }];
    var outlined = sides[0].concat(sides[1]).filter(function (c) { return c.outlined; }).map(function (c) { return c.label; });
    if (outlined.length) txt.push({ key: 'vz-outlined', params: { items: outlined.join(', ') } });
    return { ok: true, model: 'balance', width: W, height: H, shapes: shapes, text: txt, labels: labels[0].concat(labels[1]), op: op, tilt: tilt };
  }

  // ------------------------------------------------------------------ contrast (same pan vs both pans)
  // Algebra 1 plan, Part 2, item 4. Two (or three) frames of the balance: the line before as written, then the scale
  // after ONE action. same-pan: the like terms of one pan slide next to each other inside one ring, no total written,
  // the beam level. both-pans: the same chip leaves each pan (crossed out), the beam level. one-pan: the student's own
  // line (vis.after) on the pans, the beam tipped with the pan that lost weight up; which pan that is comes from
  // comparing the two lines' terms side by side, never from a solution. vis.also adds a second after frame of another
  // mode (the coach box shows "your move tips it" next to "putting them together keeps it level").
  // Eligible: an equation with one letter, no parentheses, every term positive as written and a positive solution
  // (visuals.contrast.positiveOnly; the solution is worked out here for that one check and never put in the data),
  // at most visuals.balance.maxChips chips a pan. Anything else is refused with a reason, and the page falls back.
  var CAP_H = 20;   // room over each frame for its "Before" / "After" caption
  function chipItems(side) {
    return side.terms.map(function (tm) { return { label: termLabel(tm), kind: kindOf(tm), neg: isNeg(tm), id: tm.id, outlined: false, power: tm.power, variable: tm.variable || '', coef: tm.coef ? tm.coef.n / tm.coef.d : null, key: String(tm.text).replace(/^\+\s*/, '').replace(/\s+/g, '') }; });
  }
  // the chips of an equation line, or why it can't go on the contrast scale
  function contrastSides(lineText, cfg, needSolution) {
    var T = S.terms(lineText), C = cfg.visuals.contrast;
    if (!T.ok || T.sides.length !== 2 || T.ops[0] !== '=' || T.variables.length !== 1) return { why: 'shape' };
    if (T.sides[0].groups.length || T.sides[1].groups.length || !T.sides[0].terms.length || !T.sides[1].terms.length) return { why: 'shape' };
    var sides = T.sides.map(chipItems), i, j;
    for (i = 0; i < 2; i++) {
      if (sides[i].length > cfg.visuals.balance.maxChips) return { why: 'too-many' };
      for (j = 0; j < sides[i].length; j++) if (sides[i][j].coef === null) return { why: 'shape' };
    }
    if (C.positiveOnly) {
      if (/[-−]/.test(String(lineText))) return { why: 'negative' };
      for (i = 0; i < 2; i++) for (j = 0; j < sides[i].length; j++) if (sides[i][j].neg || !(sides[i][j].coef > 0)) return { why: 'negative' };
    }
    if (needSolution && C.positiveOnly) {
      // one positive solution: the engine solves it here; only the yes / no is kept
      var Pr = S.analyzeProblem('Solve ' + T.normalized), set = Pr && Pr.ok ? Pr.set : null;
      if (!set || set.all || set.none || !set.points || set.points.length !== 1 || !(set.points[0] > 0)) return { why: 'solution' };
    }
    return { sides: sides, T: T };
  }
  // which pans changed between two lines, by their written terms alone (no solving): { left, right }
  function contrastChanged(beforeLine, afterLine) {
    var A = S.terms(beforeLine), B = S.terms(afterLine);
    if (!A.ok || !B.ok || A.sides.length !== 2 || B.sides.length !== 2) return null;
    function keys(side) { return chipItems(side).map(function (c) { return c.key; }).sort().join('|'); }
    return { left: keys(A.sides[0]) !== keys(B.sides[0]), right: keys(A.sides[1]) !== keys(B.sides[1]) };
  }
  // did the pan get lighter? Decided from the written terms only (never the solution): every kind's coefficient after is
  // at most what it was before, at least one is smaller, and no new kind appeared. A pan with the same number of chips but
  // a bigger value (x + 9 = 5 for x + 3 = 5) did not lose anything: no picture.
  function panLighter(before, after) {
    var sum = function (chips) { var o = {}; chips.forEach(function (c) { var k = c.power + '|' + c.variable; o[k] = (o[k] || 0) + (typeof c.coef === 'number' ? c.coef : 0); }); return o; };
    var a = sum(before), b = sum(after), k, smaller = false;
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) { if (!Object.prototype.hasOwnProperty.call(a, k) || b[k] > a[k] + 1e-9) return false; if (b[k] < a[k] - 1e-9) smaller = true; }
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k) && !Object.prototype.hasOwnProperty.call(b, k)) smaller = true;
    return smaller;
  }
  function copyItems(sides) { return sides.map(function (s) { return s.map(function (c) { var o = {}; for (var k in c) if (Object.prototype.hasOwnProperty.call(c, k)) o[k] = c[k]; return o; }); }); }
  function panText(sides, skipGone) {
    var lists = sides.map(function (s) { return s.filter(function (c) { return !(skipGone && c.gone); }).map(function (c) { return c.label; }); });
    return [{ key: lists[0].length ? 'vz-pan-left' : 'vz-pan-empty', params: { items: lists[0].join(', '), side: 'left' } },
      { key: lists[1].length ? 'vz-pan-right' : 'vz-pan-empty', params: { items: lists[1].join(', '), side: 'right' } }];
  }
  // the after frame of one mode: { sides, tilt, text } or { why }
  function contrastAfter(mode, B, vis, cfg) {
    var sides = copyItems(B.sides), i, j;
    if (mode === 'same-pan') {
      // the first pan with two or more terms of one kind (letters before numbers): those chips slide together into a ring
      var pick = null;
      for (i = 0; i < 2 && !pick; i++) {
        var byKind = {}, order = [];
        sides[i].forEach(function (c) { var k = c.power + '|' + c.variable; if (!byKind[k]) { byKind[k] = []; order.push(k); } byKind[k].push(c); });
        order.sort(function (a, b) { return Number(b.split('|')[0]) - Number(a.split('|')[0]); });
        for (j = 0; j < order.length && !pick; j++) if (byKind[order[j]].length >= 2) pick = { side: i, chips: byKind[order[j]] };
      }
      if (!pick) return { why: 'no-likes' };
      pick.chips.forEach(function (c) { c.ring = true; });
      var ringed = sides[pick.side].filter(function (c) { return c.ring; }), others = sides[pick.side].filter(function (c) { return !c.ring; }), at = 0;
      while (at < sides[pick.side].length && !sides[pick.side][at].ring) at++;
      sides[pick.side] = others.slice(0, at).concat(ringed, others.slice(at));
      return { sides: sides, tilt: 0, text: panText(sides).concat([{ key: 'vz-level' }, { key: 'vz-contrast-grouped', params: { items: ringed.map(function (c) { return c.label; }).join(', ') } }]) };
    }
    if (mode === 'both-pans') {
      // the chip the undo move takes off each pan: with letters on both pans, the smaller letter chip (the right pan's on a
      // tie); else the number chip on the pan that holds the letter (the smallest). It leaves its own pan crossed out,
      // and the same chip, crossed out, lands on the other pan.
      var letters = [], pickC = null;
      for (i = 0; i < 2; i++) sides[i].forEach(function (c) { if (c.power >= 1) letters.push({ side: i, chip: c }); });
      var sidesWithX = {};
      letters.forEach(function (l) { sidesWithX[l.side] = true; });
      if (sidesWithX[0] && sidesWithX[1]) {
        letters.forEach(function (l) { if (!pickC || l.chip.coef < pickC.chip.coef || (l.chip.coef === pickC.chip.coef && l.side === 1)) pickC = l; });
      } else if (letters.length) {
        var xs = letters[0].side;
        sides[xs].forEach(function (c) { if (c.power === 0 && (!pickC || c.coef < pickC.chip.coef)) pickC = { side: xs, chip: c }; });
      }
      if (!pickC) return { why: 'shape' };
      pickC.chip.gone = true;
      var other = 1 - pickC.side, ghost = { label: pickC.chip.label, kind: pickC.chip.kind, neg: false, id: null, outlined: false, gone: true, power: pickC.chip.power, variable: pickC.chip.variable, coef: pickC.chip.coef, key: pickC.chip.key };
      sides[other] = sides[other].concat([ghost]);
      if (sides[other].length > cfg.visuals.balance.maxChips) return { why: 'too-many' };
      return { sides: sides, tilt: 0, text: panText(sides, true).concat([{ key: 'vz-contrast-removed', params: { item: pickC.chip.label } }, { key: 'vz-level' }]) };
    }
    if (mode === 'one-pan') {
      if (typeof vis.after !== 'string') return { why: 'shape' };
      var A = contrastSides(vis.after, cfg, false);
      if (A.why) return { why: A.why };
      var ch = contrastChanged(B.T.normalized, A.T.normalized);
      if (!ch || (ch.left && ch.right)) return { why: 'both-changed' };
      if (!ch.left && !ch.right) return { why: 'no-change' };
      // the pan that changed lost weight: it rises (tilt 1: the right pan hangs lower). A pan with more chips than
      // before didn't lose anything: no picture.
      var side = ch.left ? 0 : 1, tilt = ch.left ? 1 : -1;
      if (!panLighter(B.sides[side], A.sides[side])) return { why: 'gained' };
      return { sides: A.sides, tilt: tilt, text: panText(A.sides).concat([{ key: ch.left ? 'vz-contrast-up-left' : 'vz-contrast-up-right' }]) };
    }
    return { why: 'shape' };
  }
  function contrast(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.contrast, mode = vis.mode || 'same-pan';
    if (W < cfg.minWidth) return refuse('contrast', 'too-narrow');
    if (CONTRAST_MODES.indexOf(mode) < 0) return refuse('contrast', 'shape');
    var modes = [mode];
    if (vis.also && vis.also !== mode && CONTRAST_MODES.indexOf(vis.also) >= 0) modes.push(vis.also);
    var B = contrastSides(vis.line, cfg, true);
    if (B.why) return refuse('contrast', B.why);
    var frames = [{ kind: 'before', mode: null, caption: 'vz-contrast-before', sides: B.sides, tilt: 0, text: panText(B.sides).concat([{ key: 'vz-level' }]) }], i;
    for (i = 0; i < modes.length; i++) {
      var af = contrastAfter(modes[i], B, vis, cfg);
      if (af.why) return refuse('contrast', af.why);
      frames.push({ kind: 'after', mode: modes[i], caption: modes.length > 1 ? 'vz-contrast-after-' + modes[i] : 'vz-contrast-after', sides: af.sides, tilt: af.tilt, text: af.text });
    }
    // the frames in columns when the width allows (visuals.contrast.minFrame), else one under the other
    var n = frames.length, gap = C.gap, cols = Math.max(1, Math.min(n, Math.floor((W + gap) / (C.minFrame + gap)))), fw = Math.floor((W - (cols - 1) * gap) / cols);
    if (fw < cfg.minWidth) { cols = 1; fw = W; }
    var labels = [], text = [{ key: 'vz-contrast' }], y = 0, rowH = 0, H = 0;
    frames.forEach(function (f, k) {
      var lay = panLayout(f.sides, fw, f.tilt), col = k % cols;
      if (col === 0 && k > 0) { y += rowH + gap; rowH = 0; }
      f.x = col * (fw + gap); f.y = y; f.width = fw; f.height = lay.height; f.shapes = lay.shapes;
      f.labels = f.sides[0].concat(f.sides[1]).map(function (c) { return c.label; });
      f.text = [{ key: f.caption }].concat(f.text);
      delete f.sides;
      rowH = Math.max(rowH, f.height + CAP_H);
      H = y + rowH;
      f.labels.forEach(function (l) { if (labels.indexOf(l) < 0) labels.push(l); });
      text = text.concat(f.text);
    });
    modes.forEach(function (m) { text.push({ key: 'vz-contrast-' + m }); });
    return { ok: true, model: 'contrast', mode: mode, modes: modes, width: cols * fw + (cols - 1) * gap, height: H, cols: cols, frames: frames, shapes: [], text: text, labels: labels };
  }

  // ------------------------------------------------------------------ area
  // k(a + b): one row (k) and one column per term inside; (a + b)(c + d): a row per term of the first group and a
  // column per term of the second; (a + b)²: the same group both ways; a trinomial ax² + bx + c on its own: the 2 × 2
  // frame with x² and c in the corners and the two middle cells blank. Every cell that would hold a product is "?".
  function sideTerms(expr) {
    var T = S.terms(expr);
    if (!T.ok || T.sides.length !== 1 || T.sides[0].groups.length) return null;
    return T.sides[0].terms.map(function (tm) { return { label: termLabel(tm), neg: isNeg(tm), kind: kindOf(tm), start: tm.start, end: tm.end }; });
  }
  // Step Q3 (help-3a). Every part of a normalized line the area model can draw (a squared group, two groups multiplied,
  // a number or x times a group), as { start, end }, left to right; a trinomial's frame has no part of its own.
  function areaSpans(n) {
    var out = [], m, re;
    var free = function (a, b) { return !out.some(function (c) { return a < c.end && b > c.start; }); };
    if (!/\)\s*\(/.test(n)) { re = /\(([^()]+)\)\s*\^?\s*(²|2)\b/g; while ((m = re.exec(n))) out.push({ start: m.index, end: m.index + m[0].length }); }
    re = /\(([^()]+)\)\s*\(([^()]+)\)(?!\s*[\^²³])/g;
    while ((m = re.exec(n))) if (free(m.index, m.index + m[0].length)) out.push({ start: m.index, end: m.index + m[0].length });
    re = /(^|[^a-z0-9)*\/])(-?\s*(?:\d+(?:\.\d+)?(?:\/\d+)?\s*)?x?)\s*\*?\s*\(([^()]+)\)(?!\s*[\^²³])/g;
    while ((m = re.exec(n))) { var at = m.index + m[1].length; if (free(at, m.index + m[0].length)) out.push({ start: at, end: m.index + m[0].length }); }
    // only the parts the area model reads on their own (a group of numbers alone, "(4 + 2) · 2", is no rectangle)
    out = out.filter(function (c) { var A0 = null; try { A0 = areaParse(n.slice(c.start, c.end)); } catch (e) { A0 = null; } return !!A0 && A0.kind !== 'factor'; });
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }
  // the two sides of a normalized line as { start, end } (one for an expression); null for a compound line
  function plainSides(n) {
    var re = /<=|>=|[=<>≤≥]/g, m, ops = [];
    while ((m = re.exec(n))) ops.push({ at: m.index, end: m.index + m[0].length });
    if (!ops.length) return [{ start: 0, end: n.length }];
    if (ops.length !== 1) return null;
    return [{ start: 0, end: ops[0].at }, { start: ops[0].end, end: n.length }];
  }
  // the written terms of a piece of a normalized line with no parentheses in it: its text cut at each + or − (a sign at
  // the very start, or right after "*", "/" or "^", belongs to its term), as { kind } ('1' a number, else a letter term)
  function plainTerms(text) {
    var out = [], cur = '', i, c, prev;
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i); prev = cur.replace(/\s+$/, '').slice(-1);
      if ((c === '+' || c === '-') && cur.replace(/\s/g, '') && !/[*\/^]/.test(prev)) { out.push(cur); cur = c; } else cur += c;
    }
    out.push(cur);
    return out.map(function (t) { return t.replace(/\s/g, ''); }).filter(function (t) { return t && t !== '+' && t !== '-'; })
      .map(function (t) { return { kind: /[a-z]/i.test(t) ? (/\^2/.test(t) ? 'x2' : /\^/.test(t) ? 'other' : /x/.test(t) ? 'x' : 'other') : '1' }; });
  }
  // One side of the line before as the terms a student writes when each "number times a group" on it is opened and
  // nothing is put together: in order, each with the group it comes from (null: a loose term). null when the side has
  // a group of another kind (a squared group, two groups multiplied: opening those gives another number of terms).
  function openedSlots(n, side, mine) {
    var slots = [], at = side.start, bad = false;
    var loose = function (a, b) { plainTerms(n.slice(a, b)).forEach(function (t) { slots.push({ from: null, kind: t.kind }); }); };
    mine.forEach(function (c) {
      var own = n.slice(c.start, c.end), m = /^(-?\s*(?:\d+(?:\.\d+)?(?:\/\d+)?\s*)?x?)\s*\*?\s*\(([^()]+)\)$/.exec(own);
      if (!m) { bad = true; return; }
      loose(at, c.start);
      plainTerms(m[2]).forEach(function () { slots.push({ from: c, kind: null }); });
      at = c.end;
    });
    if (bad) return null;
    loose(at, side.end);
    return slots;
  }
  // Which group of the line before does the marked part of the student's line come from? (help-3a: the picture drew the
  // first group of 4(x − 1) − 2(x + 3) = 0, the one opened right, while the mark sat on the second group's term.)
  //   { any: true }   the line before has no group the area model draws: nothing to choose (a trinomial's frame, or no
  //                   area picture at all), as before
  //   { part }        the group, as { start, end } of the line before, normalized
  //   { none: true }  it can't be decided, or the marked part is not from a group: no area picture
  // Decided three ways, in this order: term by term (the student's side has as many terms as the side before it with
  // its groups opened: the k-th came from the k-th); by kind (one group on that side, and no loose term of the marked
  // part's kind: a marked number can't be the loose 2x); or the whole side is that one group. span: StepCheck.locate's
  // { start, end, text } on the student's line (null: the page has no mark).
  function areaPart(prevLine, line, span) {
    var n = S.normalize(prevLine), cands = areaSpans(n);
    if (!cands.length) return { any: true };
    if (!span || typeof span.start !== 'number' || typeof span.text !== 'string') return cands.length === 1 ? { part: cands[0] } : { none: true };
    var pSides = plainSides(n), lSides = plainSides(span.text), k = -1;
    if (!pSides || !lSides || pSides.length !== lSides.length) return { none: true };
    lSides.forEach(function (sd, i) { if (span.start >= sd.start && span.end <= sd.end) k = i; });
    if (k < 0) return cands.length === 1 ? { part: cands[0] } : { none: true };   // the whole line is marked
    var mine = cands.filter(function (c) { return c.start >= pSides[k].start && c.end <= pSides[k].end; });
    if (!mine.length) return { none: true };   // the marked side had no group: the slip is not in one
    var Tl = S.terms(line), slots = openedSlots(n, pSides[k], mine);
    if (slots && Tl.ok && Tl.normalized === span.text && Tl.sides.length === lSides.length) {
      var ls = Tl.sides[k], hit = ls.terms.filter(function (tm) { return span.start < tm.end && span.end > tm.start; });
      if (hit.length && slots.length === ls.terms.length) {
        var from = [];
        hit.forEach(function (tm) { var c = slots[ls.terms.indexOf(tm)].from; if (from.indexOf(c) < 0) from.push(c); });
        return from.length === 1 && from[0] ? { part: from[0] } : { none: true };
      }
      if (hit.length && mine.length === 1) {
        var loose = slots.filter(function (sl) { return !sl.from; }).map(function (sl) { return sl.kind; });
        if (hit.every(function (tm) { return loose.indexOf(kindOf(tm)) < 0; })) return { part: mine[0] };
        return { none: true };
      }
    }
    var whole = function (c) { return n.slice(c.start, c.end).replace(/\s+/g, '') === n.slice(pSides[k].start, pSides[k].end).replace(/\s+/g, ''); };
    return mine.length === 1 && whole(mine[0]) ? { part: mine[0] } : { none: true };
  }
  // a line with a minus in front of a term or a group, as written (the coach box draws no balance from one: help-3b)
  function hasNegative(lineText) {
    var T = S.terms(lineText);
    if (!T.ok) return /[-−]/.test(S.normalize(lineText));   // a line the engine can't list term by term: any minus counts
    return T.sides.some(function (side) { return side.terms.some(isNeg) || side.groups.some(function (g) { return g.sign < 0; }); });
  }
  // part: { start, end } of the normalized line (areaPart): only the group there is read, or nothing
  function areaParse(lineText, part) {
    var n = S.normalize(lineText), m;
    if (part && typeof part.start === 'number') {
      var own = areaSpans(n).filter(function (c) { return c.start === part.start && c.end === part.end; });
      if (own.length !== 1) return null;
      var A1 = areaParse(n.slice(part.start, part.end));
      if (!A1 || A1.kind === 'factor') return null;
      A1.at = part.start + (A1.at || 0);
      return A1;
    }
    // (a + b)(c + d) and (a + b)^2 / (a + b)²
    m = /\(([^()]+)\)\s*\^?\s*(²|2)\b/.exec(n);
    if (m && !/\)\s*\(/.test(n)) { var g = sideTerms(m[1]); if (g) return { kind: 'square', rows: g, cols: g, part: pretty('(' + m[1] + ')²'), at: m.index }; }
    m = /\(([^()]+)\)\s*\(([^()]+)\)(?!\s*[\^²³])/.exec(n);
    if (m) { var r1 = sideTerms(m[1]), c1 = sideTerms(m[2]); if (r1 && c1) return { kind: 'product', rows: r1, cols: c1, part: pretty('(' + m[1] + ')(' + m[2] + ')'), at: m.index }; }
    // k(a + b), with k a number, a fraction, x, or a number times x (and a minus in front); never a group something is
    // divided by ("4x⁶/(2x⁴)" is a division, not a rectangle)
    m = /(^|[^a-z0-9)*\/])(-?\s*(?:\d+(?:\.\d+)?(?:\/\d+)?\s*)?x?)\s*\*?\s*\(([^()]+)\)(?!\s*[\^²³])/.exec(n);
    if (m) {
      var k = m[2].replace(/\s+/g, ''), inner = sideTerms(m[3]);
      if (inner && !/[a-z]/i.test(m[3]) && !/[a-z]/i.test(k)) inner = null;   // a number-only group: the order of operations, not an area
      if (inner) {
        if (k === '' || k === '-') k = k + '1';
        var klabel = pretty(k);
        return { kind: 'times', rows: [{ label: klabel, neg: /^-/.test(k), kind: /x$/.test(k) ? 'x' : '1' }], cols: inner, part: pretty(k.replace(/^(-?)1$/, '$1') + '(' + m[3] + ')'), at: m.index + m[1].length };
      }
    }
    // a trinomial on its own (or one side): x² and a number present, nothing else but an x term
    var T = S.terms(lineText);
    if (T.ok && T.sides.length >= 1 && !T.sides[0].groups.length) {
      var L = likesOf(T.sides[0]);
      if (L.x2 && L['1'] && !L.other && T.sides[0].terms.length === 3 && L.x) {
        var tms = T.sides[0].terms, byK = {};
        tms.forEach(function (tm) { byK[kindOf(tm)] = tm; });
        if (byK.x2 && byK.x && byK['1']) return { kind: 'factor', a: termLabel(byK.x2), b: termLabel(byK.x), c: termLabel(byK['1']), cNeg: isNeg(byK['1']), part: pretty(T.normalized.slice(T.sides[0].start, T.sides[0].end)) };
      }
    }
    return null;
  }
  function area(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg);
    if (W < cfg.minWidth) return refuse('area', 'too-narrow');
    var A = areaParse(vis.line, vis.part);
    if (!A) return refuse('area', 'shape');
    var shapes = [], labelW = 44, top = 30, left = labelW + PAD;
    if (A.kind === 'factor') {
      var cw = Math.min(120, (W - left - PAD) / 2), ch = 44;
      var cells = [[A.a, '?'], ['?', A.c]];
      for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
        var x = left + j * cw, y = top + i * ch, s = cells[i][j], blank = s === '?';
        shapes.push(rect(x, y, cw, ch, 'vz-cell' + (blank ? ' vz-cell--blank' : '')));
        shapes.push(text(x + cw / 2, y + ch / 2, s, blank ? 'vz-cell__q' : 'vz-cell__label'));
      }
      shapes.push(text(left + cw, top - 12, '?', 'vz-side-q'));
      shapes.push(text(left - 14, top + ch, '?', 'vz-side-q'));
      return { ok: true, model: 'area', width: W, height: top + 2 * ch + PAD, shapes: shapes,
        text: [{ key: 'vz-area' }, { key: 'vz-area-factor', params: { part: A.part } }, { key: 'vz-area-corners', params: { a: A.a, c: A.c } }, { key: 'vz-area-middle', params: { b: A.b } }],
        labels: [A.a, A.b, A.c, '?'], kind: A.kind, part: A.part };
    }
    if (A.rows.length * A.cols.length > cfg.visuals.area.maxCells) return refuse('area', 'too-many');
    var colW = Math.max(40, Math.min(110, (W - left - PAD) / A.cols.length)), rowH = 40;
    A.cols.forEach(function (c, j) {
      var x = left + j * colW;
      shapes.push({ type: 'group', cls: 'vz-head pic-k-' + c.kind + (c.neg ? ' vz-head--neg' : ''), shapes: [rect(x + 2, top - 26, colW - 4, 22, 'vz-head__box' + (c.neg ? ' vz-chip__box--neg' : '')), text(x + colW / 2, top - 15, c.label, 'vz-head__label')] });
    });
    A.rows.forEach(function (r, i) {
      var y = top + i * rowH;
      shapes.push({ type: 'group', cls: 'vz-head pic-k-' + r.kind + (r.neg ? ' vz-head--neg' : ''), shapes: [rect(PAD, y + 4, labelW - 4, rowH - 8, 'vz-head__box' + (r.neg ? ' vz-chip__box--neg' : '')), text(PAD + (labelW - 4) / 2, y + rowH / 2, r.label, 'vz-head__label')] });
      A.cols.forEach(function (c, j) {
        var x = left + j * colW;
        shapes.push(rect(x, y, colW, rowH, 'vz-cell vz-cell--blank'));
        shapes.push(text(x + colW / 2, y + rowH / 2, '?', 'vz-cell__q'));
      });
    });
    var rowLabels = A.rows.map(function (r) { return r.label; }), colLabels = A.cols.map(function (c) { return c.label; });
    return { ok: true, model: 'area', width: W, height: top + A.rows.length * rowH + PAD, shapes: shapes,
      text: [{ key: 'vz-area' }, { key: 'vz-area-of', params: { part: A.part } }, { key: 'vz-area-rows', params: { items: rowLabels.join(', '), n: rowLabels.length } }, { key: 'vz-area-cols', params: { items: colLabels.join(', '), n: colLabels.length } }, { key: 'vz-area-blank' }],
      labels: rowLabels.concat(colLabels, ['?']), kind: A.kind, part: A.part };
  }

  // ------------------------------------------------------------------ tape
  // ax + b = c (either way round), c above 0. The two bars are the two sides, so they are the same length:
  //   b added (ax + b = c, b below c): the top bar holds a boxes of x and then b; the bottom bar is c.
  //   b taken away (ax − b = c): the top bar is the a boxes of x; the bottom bar is c and then the b that was taken
  //   away from them (a striped box), so the x boxes are as long as c and b together (ax = c + b, never ax = c).
  //   no b (ax = c): a boxes of x over c.
  // Nothing is worked out: the numbers are the ones written in the line, and the bars are not drawn to scale, so an x
  // box can never be measured against a number to read x off the picture (shareFor); a number with a longer box is
  // never the smaller one. a is 1 to maxCopies, whole.
  function tapeParse(lineText) {
    var T = S.terms(lineText);
    if (!T.ok || T.sides.length !== 2 || T.ops[0] !== '=') return { why: 'shape' };
    var xs = null, cs = null;
    for (var i = 0; i < 2; i++) {
      var side = T.sides[i], L = likesOf(side);
      if (side.groups.length || L.other) return { why: 'shape' };
      if (L.x2) return { why: 'not-linear' };
      if (L.x && !xs) xs = side; else if (!L.x && !cs) cs = side; else return { why: 'shape' };
    }
    if (!xs || !cs) return { why: 'shape' };
    var xt = xs.terms.filter(function (tm) { return tm.power === 1; }), nt = xs.terms.filter(function (tm) { return tm.power === 0; });
    if (xt.length !== 1 || nt.length > 1 || cs.terms.length !== 1) return { why: 'shape' };
    var a = xt[0].coef, b = nt.length ? nt[0].coef : null, c = cs.terms[0].coef;
    if (a.d !== 1 || (b && b.d !== 1) || c.d !== 1) return { why: 'fraction' };
    if (a.n < 1) return { why: 'negative-copies' };
    return { a: a.n, b: b ? b.n : 0, bLabel: b ? termLabel(nt[0]) : null, c: c.n, cLabel: termLabel(cs.terms[0]), xLabel: 'x', xId: xt[0].id, bId: b ? nt[0].id : null, cId: cs.terms[0].id };
  }
  // The share of its bar given to the box of the smaller number (b on the top bar; the smaller of c and b on the bottom
  // bar): the one nearest 1/(a + 2) between 0.1 and 0.45 (so the smaller number keeps the shorter box) that is far from
  // the share a drawing to scale would give it (exact: then no box measures an x box as x), wide enough for its label
  // (minShare) and not near any share in avoid (an edge under an x box's edge, a box as wide as an x box). null: none.
  function shareFor(a, exact, minShare, avoid) {
    var best = null, pref = 1 / (a + 2), s, j;
    for (var k = 20; k <= 90; k++) {
      s = k / 200;
      if (s < minShare || Math.abs(s - exact) < 0.08) continue;
      for (j = 0; j < avoid.length; j++) if (Math.abs(s - avoid[j]) < 0.02) break;
      if (j < avoid.length) continue;
      if (best === null || Math.abs(s - pref) < Math.abs(best - pref)) best = s;
    }
    return best;
  }
  function tape(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg);
    if (W < cfg.minWidth) return refuse('tape', 'too-narrow');
    var A = tapeParse(vis.line);
    if (A.why) return refuse('tape', A.why);
    if (A.a > cfg.visuals.tape.maxCopies) return refuse('tape', 'too-many');
    // a bar is a length: c is above 0, and an added b is less than c (else the x boxes would have no room)
    if (A.c <= 0) return refuse('tape', 'not-positive');
    if (A.b >= A.c) return refuse('tape', 'longer');
    // c and the b taken away the same: their two boxes would be halves, drawn to scale (an x box as long as b when a
    // is 2), so the picture would show x
    if (A.b < 0 && -A.b === A.c) return refuse('tape', 'to-scale');
    var shapes = [], total = W - 2 * PAD, barH = 36, top = PAD, gapY = 14, take = A.b < 0, bAbs = Math.abs(A.b);
    var y2 = top + barH + gapY, x = PAD, i;
    var room = function (s) { return (textWidth(s, FONT) + 12) / total; };
    function xBoxes(from, width) {
      var unit = width / A.a;
      for (i = 0; i < A.a; i++) shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-x', termId: A.xId, shapes: [rect(from + i * unit, top, unit, barH, 'vz-tape__cell'), text(from + i * unit + unit / 2, top + barH / 2, 'x', 'vz-tape__label')] });
    }
    function numBox(x0, y0, w, label, termId, kind, isTake) {
      var inner = [rect(x0, y0, w, barH, 'vz-tape__cell' + (isTake ? ' vz-tape__cell--take' : ''))];
      if (isTake) inner.push(rect(x0 + 3, y0 + 3, w - 6, barH - 6, 'vz-chip__hatch'));
      inner.push(text(x0 + w / 2, y0 + barH / 2, label, 'vz-tape__label'));
      shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-' + kind + (isTake ? ' vz-tape__box--take' : ''), termId: termId, shapes: inner });
    }
    if (A.b > 0) {
      // the top bar: the x boxes, then b; the bottom bar: c
      var sb = shareFor(A.a, A.b / A.c, room(A.bLabel), [1 / (A.a + 1)]);
      if (sb === null) return refuse('tape', 'too-many');
      var wb = total * sb;
      xBoxes(PAD, total - wb);
      numBox(PAD + total - wb, top, wb, A.bLabel, A.bId, '1', false);
      numBox(PAD, y2, total, A.cLabel, A.cId, 'plain', false);
    } else if (take) {
      // the top bar: the x boxes, all of it; the bottom bar: c, then the b that was taken away from the x boxes
      xBoxes(PAD, total);
      var smallC = A.c < bAbs, exact = Math.min(A.c, bAbs) / (A.c + bAbs);
      var edges = [];
      for (i = 1; i < A.a; i++) edges.push(i / A.a);
      var ss = shareFor(A.a, exact, room(smallC ? A.cLabel : String(bAbs)), edges);
      if (ss === null) return refuse('tape', 'too-many');
      var wc = smallC ? total * ss : total * (1 - ss);
      if ((total - wc) / total < room(String(bAbs)) || wc / total < room(A.cLabel)) return refuse('tape', 'too-many');
      numBox(PAD, y2, wc, A.cLabel, A.cId, 'plain', false);
      numBox(PAD + wc, y2, total - wc, String(bAbs), A.bId, '1', true);
    } else {
      xBoxes(PAD, total);
      numBox(PAD, y2, total, A.cLabel, A.cId, 'plain', false);
    }
    // the line under both bars: they are the same length
    shapes.push(line(PAD, y2 + barH + 6, PAD + total, y2 + barH + 6, 'vz-tape__same'));
    var txt = [{ key: 'vz-tape' }];
    if (take) txt.push({ key: 'vz-tape-top-x', params: { a: A.a } }, { key: 'vz-tape-bottom-take', params: { c: A.cLabel, b: String(bAbs) } });
    else { txt.push(A.b ? { key: 'vz-tape-top', params: { a: A.a, b: A.bLabel } } : { key: 'vz-tape-top-x', params: { a: A.a } }); txt.push({ key: 'vz-tape-bottom', params: { c: A.cLabel } }); }
    txt.push({ key: 'vz-tape-same' });
    return { ok: true, model: 'tape', kind: take ? 'take' : 'add', width: W, height: y2 + barH + 12, shapes: shapes, text: txt, labels: ['x', A.cLabel].concat(A.b ? [take ? String(bAbs) : A.bLabel] : []), a: A.a, b: A.b, c: A.c };
  }

  // ------------------------------------------------------------------ machine
  // In, the rule as written, out "?". From an Evaluate problem (vis.problem.evaluate), a rule "y = ..." / "f(x) = ...",
  // or an expression with a letter. The output is never worked out.
  function machineParse(vis) {
    var Pr = vis.problem;
    if (Pr && Pr.evaluate) return { inLabel: pretty(Pr.evaluate.valueText), rule: pretty(Pr.evaluate.expression), outLabel: '?', letter: Pr.evaluate.variable };
    var lead = stripLead(vis.line);
    if (lead) {
      var T = S.terms(lead.rule);
      if (!T.ok || T.sides.length !== 1 || !T.variables.length) return null;
      return { inLabel: T.variables[0], rule: pretty(S.normalize(lead.rule)), outLabel: pretty(lead.out), letter: T.variables[0] };
    }
    var T2 = S.terms(vis.line);
    if (!T2.ok || T2.sides.length !== 1 || !T2.variables.length) return null;
    return { inLabel: T2.variables[0], rule: pretty(T2.normalized), outLabel: '?', letter: T2.variables[0] };
  }
  function machine(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg);
    if (W < cfg.minWidth) return refuse('machine', 'too-narrow');
    var M = machineParse(vis);
    if (!M) return refuse('machine', 'shape');
    var shapes = [], boxH = 44, y = PAD + 6, inW = Math.max(40, textWidth(M.inLabel, FONT) + 2 * PAD), outW = Math.max(40, textWidth(M.outLabel, FONT) + 2 * PAD);
    var ruleW = Math.max(90, textWidth(M.rule, 17) + 3 * PAD), gap = 26;
    var totalW = inW + gap + ruleW + gap + outW, x = Math.max(PAD, (W - totalW) / 2), H = y + boxH + 28;
    if (totalW > W - 2 * PAD) { // stack the rule under the in and out boxes when the line is long
      ruleW = Math.min(W - 2 * PAD, ruleW);
      shapes.push(rect(PAD, y, inW, boxH, 'vz-io', { role: 'in' })); shapes.push(text(PAD + inW / 2, y + boxH / 2, M.inLabel, 'vz-io__label'));
      shapes.push(rect(W - PAD - outW, y, outW, boxH, 'vz-io vz-io--out')); shapes.push(text(W - PAD - outW / 2, y + boxH / 2, M.outLabel, 'vz-io__q'));
      var ry = y + boxH + 18;
      shapes = shapes.concat(arrow(PAD + inW / 2, y + boxH, PAD + inW / 2, ry, 'vz-arrow'));
      shapes.push(rect((W - ruleW) / 2, ry, ruleW, boxH + 6, 'vz-machine')); shapes.push(text(W / 2, ry + (boxH + 6) / 2, M.rule, 'vz-machine__rule'));
      shapes = shapes.concat(arrow(W - PAD - outW / 2, ry, W - PAD - outW / 2, y + boxH, 'vz-arrow'));
      H = ry + boxH + 6 + PAD;
    } else {
      shapes.push(rect(x, y, inW, boxH, 'vz-io', { role: 'in' })); shapes.push(text(x + inW / 2, y + boxH / 2, M.inLabel, 'vz-io__label'));
      shapes = shapes.concat(arrow(x + inW, y + boxH / 2, x + inW + gap - 2, y + boxH / 2, 'vz-arrow'));
      x += inW + gap;
      shapes.push(rect(x, y - 6, ruleW, boxH + 12, 'vz-machine')); shapes.push(text(x + ruleW / 2, y + boxH / 2, M.rule, 'vz-machine__rule'));
      shapes.push(rect(x + 10, y + boxH + 6, ruleW - 20, 6, 'vz-machine__foot'));
      x += ruleW;
      shapes = shapes.concat(arrow(x, y + boxH / 2, x + gap - 2, y + boxH / 2, 'vz-arrow'));
      x += gap;
      shapes.push(rect(x, y, outW, boxH, 'vz-io vz-io--out')); shapes.push(text(x + outW / 2, y + boxH / 2, M.outLabel, 'vz-io__q'));
    }
    return { ok: true, model: 'machine', width: W, height: H, shapes: shapes,
      text: [{ key: 'vz-machine' }, { key: 'vz-machine-in', params: { v: M.inLabel } }, { key: 'vz-machine-rule', params: { rule: M.rule } }, { key: 'vz-machine-out', params: { out: M.outLabel } }],
      labels: [M.inLabel, M.rule, M.outLabel], inLabel: M.inLabel, rule: M.rule };
  }

  // ------------------------------------------------------------------ table + graph
  // Points named in the line, "(1, 2) and (3, 8)": a table of them and the same points on a grid (two points also get
  // the line through them). A rule y = mx + b: a table of x with every y blank, and on the grid the start (0, b) as
  // written and one step of the slope as written (up or down m, over 1). No point is worked out.
  function pointsIn(s) {
    var re = /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g, m, out = [];
    s = String(s).replace(/−/g, '-');
    while ((m = re.exec(s))) out.push({ x: Number(m[1]), y: Number(m[2]), xs: fmt(Number(m[1])), ys: fmt(Number(m[2])) });
    return out;
  }
  function ruleIn(lineText) {
    var lead = stripLead(lineText);
    if (!lead) return null;
    var T = S.terms(lead.rule);
    if (!T.ok || T.sides.length !== 1 || T.sides[0].groups.length) return null;
    var L = likesOf(T.sides[0]);
    if (L.other || L.x2) return L.x2 ? { why: 'not-linear' } : null;
    var m = L.x || { n: 0, d: 1 }, b = L['1'] || { n: 0, d: 1 };
    if (T.sides[0].terms.length > 2) return null;   // written with more than one x term or one number: not a plain rule yet
    return { m: m, b: b, mLabel: numText(m), bLabel: numText(b), rule: pretty(S.normalize(lineText)), out: pretty(lead.out) };
  }
  function grid(x0, y0, w, h, xr, yr) {
    var sx = w / (xr[1] - xr[0]), sy = h / (yr[1] - yr[0]);
    return { X: function (x) { return r2(x0 + (x - xr[0]) * sx); }, Y: function (y) { return r2(y0 + h - (y - yr[0]) * sy); }, sx: sx, sy: sy };
  }
  function axes(shapes, g, x0, y0, w, h, xr, yr) {
    shapes.push(rect(x0, y0, w, h, 'vz-grid'));
    for (var xv = Math.ceil(xr[0]); xv <= xr[1]; xv++) shapes.push(line(g.X(xv), y0, g.X(xv), y0 + h, xv === 0 ? 'vz-axis' : 'vz-gridline'));
    for (var yv = Math.ceil(yr[0]); yv <= yr[1]; yv++) shapes.push(line(x0, g.Y(yv), x0 + w, g.Y(yv), yv === 0 ? 'vz-axis' : 'vz-gridline'));
  }
  function rangeAround(vals, minSpan) {
    var lo = Math.min.apply(null, vals.concat([0])), hi = Math.max.apply(null, vals.concat([0]));
    lo = Math.floor(lo) - 1; hi = Math.ceil(hi) + 1;
    while (hi - lo < minSpan) { hi++; if (hi - lo < minSpan) lo--; }
    return [lo, hi];
  }
  function tableGraph(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.tableGraph;
    if (W < cfg.minWidth) return refuse('tableGraph', 'too-narrow');
    var pts = pointsIn(vis.line), rule = pts.length ? null : ruleIn(vis.line);
    if (rule && rule.why) return refuse('tableGraph', rule.why);
    if (!pts.length && !rule) return refuse('tableGraph', 'shape');
    if (pts.length > C.maxPoints) return refuse('tableGraph', 'too-many');
    var shapes = [], rows, colX = 'x', colY = rule ? rule.out : 'y';
    if (pts.length) rows = pts.map(function (p) { return [p.xs, p.ys]; });
    else { rows = []; for (var i = 0; i < C.rows; i++) rows.push([String(i), '?']); }
    // the table on the left
    var tW = 92, rowH = 24, tx = PAD, ty = PAD, colW = tW / 2;
    shapes.push(rect(tx, ty, tW, rowH * (rows.length + 1), 'vz-table'));
    shapes.push(rect(tx, ty, tW, rowH, 'vz-table__head'));
    shapes.push(line(tx + colW, ty, tx + colW, ty + rowH * (rows.length + 1), 'vz-table__rule'));
    shapes.push(text(tx + colW / 2, ty + rowH / 2, colX, 'vz-table__h')); shapes.push(text(tx + colW * 1.5, ty + rowH / 2, colY, 'vz-table__h'));
    rows.forEach(function (r, i) {
      var y = ty + rowH * (i + 1);
      shapes.push(line(tx, y, tx + tW, y, 'vz-table__rule'));
      shapes.push(text(tx + colW / 2, y + rowH / 2, r[0], 'vz-table__cell'));
      shapes.push(text(tx + colW * 1.5, y + rowH / 2, r[1], r[1] === '?' ? 'vz-cell__q' : 'vz-table__cell'));
    });
    // the grid on the right
    var gx = tx + tW + 16, gw = Math.max(80, W - gx - PAD), gh = Math.max(rowH * (rows.length + 1), Math.min(gw, 160)), xr, yr;
    if (pts.length) { xr = rangeAround(pts.map(function (p) { return p.x; }), C.minSpan); yr = rangeAround(pts.map(function (p) { return p.y; }), C.minSpan); }
    else { var b0 = rule.b.n / rule.b.d, m0 = rule.m.n / rule.m.d; xr = rangeAround([1], C.minSpan); yr = rangeAround([b0, b0 + m0], C.minSpan); }
    var g = grid(gx, ty, gw, gh, xr, yr);
    axes(shapes, g, gx, ty, gw, gh, xr, yr);
    if (pts.length) {
      if (pts.length === 2) {
        var p1 = pts[0], p2 = pts[1], dx = p2.x - p1.x, dy = p2.y - p1.y, ex = [], t;
        for (t = -20; t <= 20; t += 40) ex.push([g.X(p1.x + dx * t), g.Y(p1.y + dy * t)]);
        if (dx === 0 && dy === 0) ex = [];
        if (ex.length) shapes.push({ type: 'clipLine', x1: ex[0][0], y1: ex[0][1], x2: ex[1][0], y2: ex[1][1], box: { x: gx, y: ty, w: gw, h: gh }, cls: 'vz-line' });
      }
      pts.forEach(function (p, i) { shapes.push(circle(g.X(p.x), g.Y(p.y), 4.5, 'vz-point', { label: '(' + p.xs + ', ' + p.ys + ')', index: i })); });
    } else {
      var b1 = rule.b.n / rule.b.d, m1 = rule.m.n / rule.m.d;
      shapes.push(circle(g.X(0), g.Y(b1), 4.5, 'vz-point vz-point--start'));
      if (m1 !== 0) shapes = shapes.concat(arrow(g.X(0), g.Y(b1), g.X(0), g.Y(b1 + m1), 'vz-step'));
      shapes = shapes.concat(arrow(g.X(0), g.Y(b1 + m1), g.X(1), g.Y(b1 + m1), 'vz-step'));
      shapes.push(text(g.X(0) - 8, g.Y(b1 + m1 / 2), rule.mLabel, 'vz-step__label', { anchor: 'end' }));
      shapes.push(text(g.X(0.5), g.Y(b1 + m1) - 8, '1', 'vz-step__label'));
    }
    var txt = [{ key: 'vz-table', params: { x: colX, y: colY } }];
    if (pts.length) {
      pts.forEach(function (p) { txt.push({ key: 'vz-table-row', params: { x: p.xs, y: p.ys } }); });
      txt.push({ key: pts.length === 2 ? 'vz-graph-two' : 'vz-graph-points', params: { n: pts.length } });
    } else {
      txt.push({ key: 'vz-table-blank', params: { x: colX, xs: rows.map(function (r) { return r[0]; }).join(', ') } });
      txt.push({ key: 'vz-graph-start', params: { b: rule.bLabel } });
      txt.push({ key: rule.m.n > 0 ? 'vz-graph-step-up' : rule.m.n < 0 ? 'vz-graph-step-down' : 'vz-graph-step-flat', params: { m: numText({ n: Math.abs(rule.m.n), d: rule.m.d }) } });
    }
    var labels = [colX, colY].concat(rows.reduce(function (a, r) { return a.concat(r); }, []));
    if (rule) labels.push(rule.mLabel, '1');
    return { ok: true, model: 'tableGraph', width: W, height: Math.max(ty + rowH * (rows.length + 1), ty + gh) + PAD, shapes: shapes, text: txt, labels: labels, points: pts, rule: rule ? { m: rule.mLabel, b: rule.bLabel } : null };
  }

  // ------------------------------------------------------------------ parabola
  // A sketch of y = ax² + bx + c (also "f(x) = ...", "... = 0", or the expression alone): the curve, the axes, and the
  // y-intercept labelled as written. No root or vertex is named or marked, and nothing can be counted off the sketch
  // (review 2026-12, 2.1): the x axis has no ticks and the window is set around the y axis, not centered on the vertex.
  // A problem that asks for the vertex (its point, vertex form, a maximum or minimum, the axis of symmetry) gets no
  // sketch at all: the lowest or highest point, measured against the labelled intercept, would be part of its answer.
  // The problem is vis.problem, or opts.asks (the page's reading of the problem before its first Check).
  var ASKS_VERTEX = /\b(?:vertex|vertices|maximum|minimum|axis of symmetry)\b|v[eé]rtice|m[aá]xim[oa]|m[ií]nim[oa]|eje de simetr[ií]a/i;
  function asksVertex(P) {
    if (!P) return false;
    if (P.kind === 'vertex-point' || P.kind === 'vertex-form' || P.verb === 'vertex' || P.verb === 'vertex-form' || P.extremeWord) return true;
    return ASKS_VERTEX.test(String(P.raw || '') + ' ' + String(P.body || ''));
  }
  function quadIn(lineText) {
    var s = String(lineText).replace(/\s*=\s*0\s*$/, ''), lead = stripLead(s), expr = lead ? lead.rule : s, T = S.terms(expr);
    if (!T.ok || T.sides.length !== 1 || T.sides[0].groups.length) return null;
    var L = likesOf(T.sides[0]);
    if (!L.x2 || L.other) return null;
    var tms = T.sides[0].terms;
    for (var i = 0; i < tms.length; i++) if (tms[i].power > 2) return null;
    var cTerm = null;
    tms.forEach(function (tm) { if (tm.power === 0) cTerm = tm; });
    return { a: L.x2.n / L.x2.d, b: L.x ? L.x.n / L.x.d : 0, c: L['1'] ? L['1'].n / L['1'].d : 0, cLabel: cTerm ? termLabel(cTerm) : '0', expr: pretty(T.normalized) };
  }
  function parabola(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.parabola;
    if (W < cfg.minWidth) return refuse('parabola', 'too-narrow');
    if (asksVertex(vis.problem) || asksVertex(opts.asks) || asksVertex(opts.problem)) return refuse('parabola', 'asks-vertex');
    var Q = quadIn(vis.line);
    if (!Q) return refuse('parabola', 'shape');
    // the window is the same distance either side of the y axis, wide enough to hold the vertex and C.span past it
    var xv = -Q.b / (2 * Q.a), reach = Math.ceil(Math.abs(xv) + C.span), xr = [-reach, reach];
    var pts = [], ys = [], n = C.samples;
    for (var i = 0; i <= n; i++) { var x = xr[0] + (xr[1] - xr[0]) * i / n, y = Q.a * x * x + Q.b * x + Q.c; pts.push([x, y]); ys.push(y); }
    var yv = Q.a * xv * xv + Q.b * xv + Q.c, lo = Math.min(yv, 0, Q.c), hi = Math.max(yv, 0, Q.c), room = Math.max(4, (hi - lo) * 1.6);
    var yr = Q.a > 0 ? [Math.floor(lo - 1), Math.ceil(lo + room)] : [Math.floor(hi - room), Math.ceil(hi + 1)];
    var gx = PAD + 24, gy = PAD, gw = W - gx - PAD, gh = Math.min(200, Math.max(120, gw * 0.7)), g = grid(gx, gy, gw, gh, xr, yr), shapes = [];
    shapes.push(rect(gx, gy, gw, gh, 'vz-grid'));
    shapes.push(line(gx, g.Y(0), gx + gw, g.Y(0), 'vz-axis'));
    if (0 >= xr[0] && 0 <= xr[1]) shapes.push(line(g.X(0), gy, g.X(0), gy + gh, 'vz-axis'));
    var curve = pts.filter(function (p) { return p[1] >= yr[0] - 0.5 && p[1] <= yr[1] + 0.5; }).map(function (p) { return [g.X(p[0]), g.Y(p[1])]; });
    shapes.push(pathOf(curve, 'vz-curve'));
    shapes.push(circle(g.X(0), g.Y(Q.c), 4.5, 'vz-point vz-point--intercept'));
    shapes.push(text(g.X(0) + 8, g.Y(Q.c) - 8, Q.cLabel, 'vz-point__label', { anchor: 'start' }));
    shapes.push(text(gx + gw - 4, g.Y(0) - 6, 'x', 'vz-axis__name', { anchor: 'end' }));
    shapes.push(text(gx - 12, gy + 10, 'y', 'vz-axis__name'));
    return { ok: true, model: 'parabola', width: W, height: gy + gh + PAD, shapes: shapes,
      text: [{ key: 'vz-parabola', params: { expr: Q.expr } }, { key: Q.a > 0 ? 'vz-opens-up' : 'vz-opens-down' }, { key: 'vz-y-intercept', params: { c: Q.cLabel } }],
      labels: [Q.cLabel, 'x', 'y'], opens: Q.a > 0 ? 'up' : 'down', intercept: Q.cLabel };
  }

  // ------------------------------------------------------------------ dot plot
  // The numbers in the line (or the problem), separated by commas, as stacked dots over a number line. No mean,
  // median or count is marked.
  function numbersIn(s) {
    s = String(s).replace(/−/g, '-');
    if (/[a-wyzA-WYZ]/.test(s.replace(/^[^:]*:/, ''))) { /* words before a colon are fine */ }
    var body = s.indexOf(':') >= 0 ? s.slice(s.lastIndexOf(':') + 1) : s;
    if (/[a-zA-Z=]/.test(body)) return null;
    var parts = body.split(/\s*,\s*/).map(function (p) { return p.trim(); }).filter(function (p) { return p; });
    if (parts.length < 3 || !parts.every(function (p) { return /^-?\d+(\.\d+)?$/.test(p); })) return null;
    return parts.map(Number);
  }
  function dataPlot(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.dataPlot;
    if (W < cfg.minWidth) return refuse('dataPlot', 'too-narrow');
    var vals = numbersIn(vis.line) || (vis.problem && vis.problem.raw ? numbersIn(vis.problem.raw) : null);
    if (!vals) return refuse('dataPlot', 'shape');
    if (vals.length > C.maxValues) return refuse('dataPlot', 'too-many');
    var whole = vals.every(function (v) { return v === Math.round(v); }), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var step = whole ? 1 : (hi - lo) / 10 || 1, ticks = [];
    if (whole) { for (var v = lo; v <= hi; v++) ticks.push(v); } else { for (var k = 0; k <= 10; k++) ticks.push(r2(lo + step * k)); }
    if (ticks.length > C.maxTicks) return refuse('dataPlot', 'too-many');
    var counts = {}, most = 0;
    vals.forEach(function (x) { var key = whole ? String(x) : String(r2(x)); counts[key] = (counts[key] || 0) + 1; if (counts[key] > most) most = counts[key]; });
    var r = 5, dotStep = 13, axisY = PAD + most * dotStep + 10, H = axisY + 30, shapes = [], x0 = PAD + 10, x1 = W - PAD - 10;
    var X = function (x) { return hi === lo ? (x0 + x1) / 2 : r2(x0 + (x - lo) / (hi - lo) * (x1 - x0)); };
    shapes.push(line(x0 - 6, axisY, x1 + 6, axisY, 'vz-axis'));
    ticks.forEach(function (tv) { shapes.push(line(X(tv), axisY - 4, X(tv), axisY + 4, 'vz-tick')); shapes.push(text(X(tv), axisY + 18, fmt(tv), 'vz-tick__label')); });
    var seen = {};
    vals.slice().sort(function (a, b) { return a - b; }).forEach(function (x) {
      var key = whole ? String(x) : String(r2(x)), i = seen[key] = (seen[key] || 0) + 1;
      shapes.push(circle(X(x), axisY - 8 - (i - 1) * dotStep, r, 'vz-dot', { value: fmt(x) }));
    });
    // "See what you found" (found(), below): a line at the median the student found, drawn only after the work is finished
    if (typeof vis.mark === 'number' && isFinite(vis.mark) && vis.mark >= lo && vis.mark <= hi) {
      shapes.push(line(X(vis.mark), PAD, X(vis.mark), axisY, 'vz-found-mark'));
      // .vz-point__label is centred by the stylesheet (text-anchor: middle wins over the attribute), so the label's
      // centre is put half its width (about 7 px a character, the word included) beside the mark, never on it
      var mHalf = ('mediana'.length + 1 + fmt(vis.mark).length) * 7 / 2 + 4, mLeft = X(vis.mark) > W / 2;
      shapes.push(text(X(vis.mark) + (mLeft ? -mHalf : mHalf), PAD + 4, fmt(vis.mark), 'vz-point__label', { key: 'vz-found-median-lab' }));
    }
    var list = vals.map(fmt).join(', ');
    return { ok: true, model: 'dataPlot', width: W, height: H, shapes: shapes, text: [{ key: 'vz-dots', params: { n: vals.length } }, { key: 'vz-dots-values', params: { items: list } }, { key: 'vz-dot-each' }], labels: ticks.map(fmt), values: vals.slice() };
  }


  // ------------------------------------------------------------------ data plots (Part 4, item 13; extension 13)
  // dataScene(P, opts): the plot a data problem names (StepCheck kind 'data', P.data.plot: 'dot', 'histogram', 'box' or
  // 'scatter'), drawn from its list as plain data like every scene here. A plot never labels or marks an answer: no line
  // at the mean, median or quartiles, no line of fit, no r, no number over a bar. A plot that would show the value asked
  // (`visuals.dataWaits` in src/pictures-config.js: a dot plot's order shows the median, quartiles, ends, mode and counts;
  // a histogram's bars the count; a box plot the five numbers; a scatter plot's lean the sign of r and the association)
  // waits until opts.done (the math engine found the work complete). Until then the dot plot of the data stands in for a
  // box plot or histogram when the dot plot shows nothing asked, and scene.later names the plot that waits; otherwise the
  // result is a refusal with reason 'waits', `later` and `plot` (the page says the plot comes once the answer checks
  // out). null when the problem names no plot. The limits are `visuals.dataPlots`; the words are vz- keys.
  // dataWaits(P, plot, cfg): true when the plot of this data problem would show a value it asks for
  function dataWaits(Pd, plot, cfg) {
    if (!Pd || !Pd.ok || Pd.kind !== 'data' || !Pd.data || !isArray(Pd.data.asks)) return false;
    var list = (cfg.visuals.dataWaits || {})[plot] || [];
    return Pd.data.asks.some(function (a) { return list.indexOf(a) >= 0; });
  }
  // the scene models that draw a data problem's own data as one of those plots (the dot plot, and the table and grid of
  // points, a scatter plot by another name)
  var MODEL_PLOT = { dataPlot: 'dot', tableGraph: 'scatter' };
  function niceStep(span, most) {
    var steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
    for (var i = 0; i < steps.length; i++) if (span / steps[i] <= most) return steps[i];
    return Math.ceil(span / most);
  }
  function axisTicks(lo, hi, most) {
    var st = niceStep(Math.max(hi - lo, 1), most), a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
    if (a === b) b = a + st;
    for (var v = a; v <= b + 1e-9 && out.length <= most + 2; v += st) out.push(r2(v));
    return out;
  }
  function histogramScene(D, W, C) {
    var bins = D.bins, vals = D.values;
    if (!bins || !bins.length || !vals || bins.length > C.histogram.maxBins) return refuse('histogram', 'shape');
    var counts = bins.map(function (b, i) {
      var last = i === bins.length - 1, whole = bins.every(function (q) { return q[1] === Math.round(q[1]); }) && bins.length > 1 && bins[1][0] === bins[0][1] + 1;
      return vals.filter(function (v) { return v >= b[0] - 1e-9 && (whole || last ? v <= b[1] + 1e-9 : v < b[1] - 1e-9); }).length;
    });
    var most = Math.max.apply(null, counts.concat([1])), top = PAD + 10, base = top + C.histogram.height, left = PAD + 30, right = W - PAD - 4;
    var bw = (right - left) / bins.length, shapes = [], labels = [], tx = [{ key: 'vz-hist', params: { n: vals.length, k: bins.length } }];
    var yt = axisTicks(0, most, C.histogram.maxTicks);
    var Y = function (c) { return r2(base - c / yt[yt.length - 1] * (base - top)); };
    shapes.push(line(left, base, right, base, 'vz-axis'), line(left, top - 4, left, base, 'vz-axis'));
    yt.forEach(function (c) { shapes.push(line(left - 4, Y(c), left, Y(c), 'vz-tick'), text(left - 14, Y(c), fmt(c), 'vz-tick__label')); labels.push(fmt(c)); });
    bins.forEach(function (b, i) {
      var x = left + i * bw, name = fmt(b[0]) + '–' + fmt(b[1]);
      shapes.push(rect(x + 2, Y(counts[i]), bw - 4, base - Y(counts[i]), 'vz-bar', { value: String(counts[i]) }));
      shapes.push(text(x + bw / 2, base + 16, name, 'vz-tick__label'));
      labels.push(name);
      tx.push({ key: 'vz-hist-bar', params: { a: fmt(b[0]), b: fmt(b[1]), c: counts[i] } });
    });
    return { ok: true, model: 'histogram', width: W, height: base + 30, shapes: shapes, text: tx, labels: labels, counts: counts };
  }
  function boxScene(D, W, C) {
    var st = D.stats;
    if (!D.values || !(st.max >= st.min)) return refuse('box', 'shape');
    var x0 = PAD + 14, x1 = W - PAD - 14, mid = PAD + 30, hb = C.box.height / 2, axisY = mid + hb + 18, shapes = [];
    var ticks = axisTicks(st.min, st.max, C.box.maxTicks), lo = ticks[0], hi = ticks[ticks.length - 1];
    var X = function (v) { return hi === lo ? (x0 + x1) / 2 : r2(x0 + (v - lo) / (hi - lo) * (x1 - x0)); };
    shapes.push(line(x0 - 6, axisY, x1 + 6, axisY, 'vz-axis'));
    ticks.forEach(function (v) { shapes.push(line(X(v), axisY - 4, X(v), axisY + 4, 'vz-tick'), text(X(v), axisY + 18, fmt(v), 'vz-tick__label')); });
    shapes.push(line(X(st.min), mid, X(st.q1), mid, 'vz-whisker'), line(X(st.q3), mid, X(st.max), mid, 'vz-whisker'));
    shapes.push(line(X(st.min), mid - hb / 2, X(st.min), mid + hb / 2, 'vz-whisker'), line(X(st.max), mid - hb / 2, X(st.max), mid + hb / 2, 'vz-whisker'));
    shapes.push(rect(X(st.q1), mid - hb, Math.max(1, X(st.q3) - X(st.q1)), 2 * hb, 'vz-box'), line(X(st.median), mid - hb, X(st.median), mid + hb, 'vz-box__mid'));
    return { ok: true, model: 'boxPlot', width: W, height: axisY + 30, shapes: shapes, labels: ticks.map(fmt),
      text: [{ key: 'vz-box', params: {} }, { key: 'vz-box-values', params: { min: fmt(st.min), q1: fmt(st.q1), med: fmt(st.median), q3: fmt(st.q3), max: fmt(st.max) } }] };
  }
  function scatterScene(D, W, C) {
    var ps = D.pairs;
    if (!ps || ps.length < 2 || ps.length > C.scatter.maxPoints) return refuse('scatter', 'too-many');
    var xs = ps.map(function (p) { return p[0]; }), ys = ps.map(function (p) { return p[1]; });
    var xt = axisTicks(Math.min.apply(null, xs), Math.max.apply(null, xs), C.scatter.maxTicks), yt = axisTicks(Math.min.apply(null, ys), Math.max.apply(null, ys), C.scatter.maxTicks);
    var left = PAD + 34, right = W - PAD - 8, top = PAD + 6, base = top + C.scatter.height, shapes = [], labels = [];
    var X = function (v) { return r2(left + (v - xt[0]) / (xt[xt.length - 1] - xt[0]) * (right - left)); };
    var Y = function (v) { return r2(base - (v - yt[0]) / (yt[yt.length - 1] - yt[0]) * (base - top)); };
    shapes.push(rect(left, top, right - left, base - top, 'vz-grid'));
    xt.forEach(function (v) { shapes.push(line(X(v), base, X(v), base + 4, 'vz-tick'), text(X(v), base + 16, fmt(v), 'vz-tick__label')); labels.push(fmt(v)); });
    yt.forEach(function (v) { shapes.push(line(left - 4, Y(v), left, Y(v), 'vz-tick'), text(left - 16, Y(v), fmt(v), 'vz-tick__label')); labels.push(fmt(v)); });
    ps.forEach(function (p) { shapes.push(circle(X(p[0]), Y(p[1]), 5, 'vz-dot', { value: fmt(p[0]) + ',' + fmt(p[1]) })); });
    var items = ps.map(function (p) { return '(' + fmt(p[0]) + ', ' + fmt(p[1]) + ')'; }).join(', ');
    return { ok: true, model: 'scatter', width: W, height: base + 30, shapes: shapes, labels: labels,
      text: [{ key: 'vz-scatter', params: { n: ps.length } }, { key: 'vz-scatter-points', params: { items: items } }] };
  }
  // the dot plot of a list too wide for one tick per whole number (dataPlot refuses it): the same dots and words, the axis
  // labeled every few numbers (a nice step)
  function dotWideScene(D, W, C) {
    var vals = D.values || [], st = D.stats;
    if (vals.length < 2) return refuse('dataPlot', 'shape');
    var ticks = axisTicks(st.min, st.max, C.box.maxTicks), lo = ticks[0], hi = ticks[ticks.length - 1], x0 = PAD + 10, x1 = W - PAD - 10;
    var X = function (v) { return hi === lo ? (x0 + x1) / 2 : r2(x0 + (v - lo) / (hi - lo) * (x1 - x0)); };
    var counts = {}, most = 0;
    vals.forEach(function (x) { var k = String(x); counts[k] = (counts[k] || 0) + 1; if (counts[k] > most) most = counts[k]; });
    var dotStep = 13, axisY = PAD + most * dotStep + 10, shapes = [line(x0 - 6, axisY, x1 + 6, axisY, 'vz-axis')], seen = {};
    ticks.forEach(function (tv) { shapes.push(line(X(tv), axisY - 4, X(tv), axisY + 4, 'vz-tick'), text(X(tv), axisY + 18, fmt(tv), 'vz-tick__label')); });
    vals.slice().sort(function (a, b) { return a - b; }).forEach(function (x) {
      var i = seen[String(x)] = (seen[String(x)] || 0) + 1;
      shapes.push(circle(X(x), axisY - 8 - (i - 1) * dotStep, 5, 'vz-dot', { value: fmt(x) }));
    });
    return { ok: true, model: 'dataPlot', width: W, height: axisY + 30, shapes: shapes, labels: ticks.map(fmt), values: vals.slice(),
      text: [{ key: 'vz-dots', params: { n: vals.length } }, { key: 'vz-dots-values', params: { items: vals.map(fmt).join(', ') } }, { key: 'vz-dot-each' }] };
  }
  function dataScene(Pd, opts) {
    opts = opts || {};
    if (!Pd || !Pd.ok || Pd.kind !== 'data' || !Pd.data || !Pd.data.plot) return null;
    var D = Pd.data, cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.dataPlots;
    if (W < cfg.minWidth) return refuse(D.plot, 'too-narrow');
    if (!C || (D.values || D.pairs || []).length > C.maxValues) return refuse(D.plot, 'too-many');
    var waits = !opts.done && dataWaits(Pd, D.plot, cfg), sc;
    // nothing can stand in (a dot plot that would show the value asked too, or a scatter plot): the plot waits, and the
    // page says it comes once the answer checks out
    if (waits && (D.plot === 'dot' || D.plot === 'scatter' || dataWaits(Pd, 'dot', cfg))) {
      sc = refuse(D.plot, 'waits');
      sc.later = sc.plot = D.plot;
      return sc;
    }
    if (D.plot === 'scatter') sc = scatterScene(D, W, C);
    else if (D.plot === 'dot' || waits) {
      sc = dataPlot({ model: 'dataPlot', line: (D.values || []).join(', ') }, opts);
      if (!sc.ok && sc.reason === 'too-many') sc = dotWideScene(D, W, C);
    }
    else if (D.plot === 'histogram') sc = histogramScene(D, W, C);
    else sc = boxScene(D, W, C);
    if (sc && sc.ok) { sc.plot = D.plot; if (waits) sc.later = D.plot; sc.caption = 'vz-cap-' + (waits || D.plot === 'dot' ? 'dot' : D.plot); }
    return sc;
  }

  // ------------------------------------------------------------------ "See what you found" (feel review, proposal 3.2)
  // found(P, opts): ONE picture of the answer in its home, for a problem the math engine has found finished
  // (opts.done must be true, or it refuses: before that it would show the answer). opts.line is the student's finished
  // line as written. The answer drawn is the engine's own (P.set, P.sys.point, P.data.stats), which a finished check
  // says the student wrote. Kinds, in the order of visuals.found.kinds in the config:
  //   balance  a one-letter equation with one solution: the level scale with the letter alone on one pan and the
  //            number on the other (the student's finished line itself when it is written that way)
  //   cross    a system of two lines with one point: both lines on a grid, crossing at the point found
  //   roots    a quadratic equation with one or two real solutions: the curve of (left side) − (right side), with a
  //            dot at each solution on the x axis
  //   median   a data problem asking for the median, with no plot of its own: the dot plot with a line at the median
  // Anything else (a story's hidden equation drawn as lines or a curve, an inequality, a value with more than two
  // decimal places, a plot the problem already names) is refused, and the page shows nothing.
  // Plain data like every scene here; caption: its vz-cap-found- key.
  function exact2(v) { return typeof v === 'number' && isFinite(v) && Math.abs(r2(v) - v) < 1e-9; }
  function engNum(v) { return String(r2(v)); }
  function foundBalance(P, opts) {
    var set = P.set, v = P.variable;
    if (P.kind !== 'statement' || P.topic !== 'linear' || !set || set.all || set.none || set.allBut || (set.intervals || []).length) return null;
    if ((set.values || []).length !== 1 || !exact2(set.values[0]) || !v || v.length !== 1) return null;
    var tries = [], own = String(opts.line || ''), T = null;
    try { T = own ? S.terms(own) : null; } catch (e) { T = null; }
    // the student's own finished line, when it is the letter alone on one side and one number on the other
    if (T && T.ok && T.sides.length === 2 && T.ops[0] === '=' && T.sides.every(function (sd) { return sd.terms.length === 1 && !sd.groups.length; }) &&
      T.sides.filter(function (sd) { var tm = sd.terms[0]; return tm.variable === v && tm.power === 1 && tm.coef && tm.coef.n === 1 && tm.coef.d === 1; }).length === 1 &&
      T.sides.filter(function (sd) { return sd.terms[0].power === 0; }).length === 1) tries.push(own);
    tries.push(v + ' = ' + engNum(set.values[0]));
    for (var i = 0; i < tries.length; i++) {
      var sc = balance({ model: 'balance', line: tries[i] }, opts);
      if (sc.ok && sc.tilt === 0) { sc.text.push({ key: 'vz-found-balance', params: { v: v, value: fmt(set.values[0]) } }); return sc; }
    }
    return null;
  }
  function foundCross(P, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.found;
    if (P.kind !== 'system' || !P.sys || P.sys.type !== 'one' || !P.rows || P.rows.length !== 2 || (P.variables || []).length !== 2) return null;
    var pt = P.sys.point;
    if (!pt || !exact2(pt[0]) || !exact2(pt[1])) return null;
    if (!P.rows.every(function (rw) { return rw.length === 3 && rw.every(function (n) { return typeof n === 'number' && isFinite(n); }) && (rw[0] !== 0 || rw[1] !== 0); })) return null;
    var xr = rangeAround([pt[0]], C.span), yr = rangeAround([pt[1]], C.span);
    if ((xr[1] - xr[0]) > C.maxSquares || (yr[1] - yr[0]) > C.maxSquares) return null;
    var gx = PAD + 18, gy = PAD, side = Math.min(W - gx - PAD, C.maxHeight), g = grid(gx, gy, side, side, xr, yr), shapes = [], box = { x: gx, y: gy, w: side, h: side };
    axes(shapes, g, gx, gy, side, side, xr, yr);
    P.rows.forEach(function (rw, i) {
      var a = rw[0], b = rw[1], c = rw[2], x1, y1, x2, y2;
      if (b !== 0) { x1 = xr[0] - 1; x2 = xr[1] + 1; y1 = (c - a * x1) / b; y2 = (c - a * x2) / b; } else { x1 = x2 = c / a; y1 = yr[0] - 1; y2 = yr[1] + 1; }
      shapes.push({ type: 'clipLine', x1: g.X(x1), y1: g.Y(y1), x2: g.X(x2), y2: g.Y(y2), box: box, cls: i ? 'vz-line vz-line--b' : 'vz-line' });
    });
    var ptLabel = '(' + fmt(pt[0]) + ', ' + fmt(pt[1]) + ')', px = g.X(pt[0]), py = g.Y(pt[1]);
    // the label goes where its box (about 7 px a character, 14 px tall) is farthest from both lines, so no line runs
    // through it: around the point (corners first, then above, below, left, right), inside the grid
    var lw = ptLabel.length * 7, lh = 14, best = null;
    var dirs = P.rows.map(function (rw) { var dx = g.X(pt[0] + rw[1]) - px, dy = g.Y(pt[1] - rw[0]) - py, n = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / n, dy / n]; });
    var clear = function (x0, y0) {   // the smallest distance from the box's corners to a line, 0 when a line crosses it
      return Math.min.apply(null, dirs.map(function (d) {
        var s = [[x0, y0], [x0 + lw, y0], [x0, y0 + lh], [x0 + lw, y0 + lh]].map(function (q) { return (q[0] - px) * d[1] - (q[1] - py) * d[0]; });
        return Math.min.apply(null, s) < 0 && Math.max.apply(null, s) > 0 ? 0 : Math.min.apply(null, s.map(Math.abs));
      }));
    };
    // a few px clear is enough: then the nearest place wins (each step outward costs a little)
    [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]].forEach(function (c) {
      for (var k = 0; k <= 32; k += 8) {
        var x0 = (c[0] > 0 ? px + 8 : c[0] < 0 ? px - 8 - lw : px - lw / 2) + c[0] * k, y0 = (c[1] < 0 ? py - 8 - lh : c[1] > 0 ? py + 8 : py - lh / 2) + c[1] * k;
        var inside = x0 >= gx + 2 && x0 + lw <= gx + side - 2 && y0 >= gy + 2 && y0 + lh <= gy + side - 2;
        var score = Math.min(clear(x0, y0), 6) + (inside ? 1000 : 0) - k * 0.01;
        if (!best || score > best.score + 1e-9) best = { x0: x0, y0: y0, score: score };
      }
    });
    shapes.push(circle(px, py, 5, 'vz-point', { value: ptLabel }));
    // .vz-point__label is centred both ways by the stylesheet (text-anchor: middle, dominant-baseline: central)
    shapes.push(text(best.x0 + lw / 2, best.y0 + lh / 2, ptLabel, 'vz-point__label'));
    shapes.push(text(gx + side - 4, g.Y(0) - 8, P.variables[0], 'vz-axis__name', { anchor: 'end' }));
    shapes.push(text(g.X(0) - 10, gy + 10, P.variables[1], 'vz-axis__name'));
    return { ok: true, model: 'found', width: W, height: gy + side + PAD, shapes: shapes,
      text: [{ key: 'vz-found-cross' }, { key: 'vz-found-cross-at', params: { pt: ptLabel } }], labels: [ptLabel, P.variables[0], P.variables[1]], point: ptLabel };
  }
  // f(x) = left side − right side of a one-letter quadratic equation, from the engine's own reading (its compiled sides)
  function quadOf(P) {
    var part = P.stmt && P.stmt.parts && P.stmt.parts.length === 1 ? P.stmt.parts[0] : null, v = P.variable;
    if (!part || !part.sides || part.sides.length !== 2 || !v || !part.sides[0].compiled || !part.sides[1].compiled) return null;
    var f = function (x) { var sc = {}; sc[v] = x; return Number(part.sides[0].compiled.evaluate(sc)) - Number(part.sides[1].compiled.evaluate(sc)); };
    try {
      var c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2;
      if (!isFinite(a) || !isFinite(b) || !isFinite(c) || Math.abs(a) < 1e-12) return null;
      // a quadratic exactly: two more points on the same curve
      for (var x = 2; x <= 3; x++) if (Math.abs(f(x) - (a * x * x + b * x + c)) > 1e-7 * (1 + Math.abs(f(x)))) return null;
      return { a: a, b: b, c: c };
    } catch (e) { return null; }
  }
  function foundRoots(P, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.found, set = P.set;
    if (P.kind !== 'statement' || P.topic !== 'quadratic' || !set || set.all || set.none || set.allBut || (set.intervals || []).length) return null;
    var xs = (set.values || []).slice().sort(function (p, q) { return p - q; });
    if (xs.length < 1 || xs.length > 2 || !xs.every(exact2)) return null;
    var Q = quadOf(P);
    if (!Q || !xs.every(function (x) { return Math.abs(Q.a * x * x + Q.b * x + Q.c) < 1e-7 * (1 + Math.abs(Q.c) + Math.abs(Q.b * x) + Math.abs(Q.a * x * x)); })) return null;
    var xv = -Q.b / (2 * Q.a), yv = Q.a * xv * xv + Q.b * xv + Q.c;
    var xr = rangeAround(xs.concat([xv - 2, xv + 2]), C.span);
    if (xr[1] - xr[0] > C.maxSquares) return null;
    var lo = Math.min(yv, 0), hi = Math.max(yv, 0), room = Math.max(4, (hi - lo) * 1.6);
    var yr = Q.a > 0 ? [Math.floor(lo - 1), Math.ceil(lo + room)] : [Math.floor(hi - room), Math.ceil(hi + 1)];
    var gx = PAD + 18, gy = PAD, gw = W - gx - PAD, gh = Math.min(C.maxHeight, Math.max(120, gw * 0.7)), g = grid(gx, gy, gw, gh, xr, yr), shapes = [];
    shapes.push(rect(gx, gy, gw, gh, 'vz-grid'));
    shapes.push(line(gx, g.Y(0), gx + gw, g.Y(0), 'vz-axis'));
    if (0 >= xr[0] && 0 <= xr[1]) shapes.push(line(g.X(0), gy, g.X(0), gy + gh, 'vz-axis'));
    var pts = [], n = cfg.visuals.parabola.samples * 2;
    for (var i = 0; i <= n; i++) { var x = xr[0] + (xr[1] - xr[0]) * i / n; pts.push([x, Q.a * x * x + Q.b * x + Q.c]); }
    var curve = pts.filter(function (p) { return p[1] >= yr[0] - 0.5 && p[1] <= yr[1] + 0.5; }).map(function (p) { return [g.X(p[0]), g.Y(p[1])]; });
    shapes.push(pathOf(curve, 'vz-curve'));
    var labels = [];
    xs.forEach(function (x, k) {
      shapes.push(circle(g.X(x), g.Y(0), 5, 'vz-point', { value: fmt(x) }));
      // the labels go under the axis where the curve opens up, over it where it opens down
      // centred by the stylesheet: two roots' labels are moved half their width away from each other
      var rHalf = xs.length === 2 ? fmt(x).length * 7 / 2 + 2 : 0;
      shapes.push(text(g.X(x) + (k ? rHalf : -rHalf), g.Y(0) + (Q.a > 0 ? 16 : -14), fmt(x), 'vz-point__label'));
      labels.push(fmt(x));
    });
    shapes.push(text(gx + gw - 4, g.Y(0) + (Q.a > 0 ? -8 : 10), P.variable, 'vz-axis__name', { anchor: 'end' }));
    return { ok: true, model: 'found', width: W, height: gy + gh + PAD, shapes: shapes,
      text: [{ key: 'vz-found-roots', params: { v: P.variable } }, { key: xs.length === 2 ? 'vz-found-roots-two' : 'vz-found-roots-one', params: { a: labels[0], b: labels[1] || '' } }],
      labels: labels.concat([P.variable]), roots: labels };
  }
  function foundMedian(P, opts) {
    var D = P.data;
    if (P.kind !== 'data' || !D || D.plot || D.pairs || !D.values || (D.asks || []).indexOf('median') < 0 || !D.stats || !exact2(D.stats.median)) return null;
    var sc = dataPlot({ model: 'dataPlot', line: D.values.map(engNum).join(', '), mark: D.stats.median }, opts);
    if (!sc.ok) return null;
    sc.text.push({ key: 'vz-found-median', params: { m: fmt(D.stats.median) } });
    sc.labels.push(fmt(D.stats.median));
    return sc;
  }
  var FOUND = { balance: foundBalance, cross: foundCross, roots: foundRoots, median: foundMedian };
  function found(P, opts) {
    opts = opts || {};
    var cfg = configOf(opts), C = cfg.visuals.found, W = widthOf(opts, cfg);
    if (!C || C.on === false || !opts.done || !P || !P.ok) return refuse('found', 'shape');   // never before the engine finds the work finished
    if (W < cfg.minWidth) return refuse('found', 'too-narrow');
    // a story's hidden equation is never drawn as lines or a curve (its setup is the student's own line 1)
    var kinds = (C.kinds || []).filter(function (k) { return FOUND[k] && !(opts.story && (k === 'cross' || k === 'roots')); });
    for (var i = 0; i < kinds.length; i++) {
      var sc = null;
      try { sc = FOUND[kinds[i]](P, opts); } catch (e) { sc = null; }
      if (sc && sc.ok) { sc.found = kinds[i]; sc.model = 'found'; sc.caption = 'vz-cap-found-' + kinds[i]; return sc; }
    }
    return refuse('found', 'shape');
  }

  // ------------------------------------------------------------------ the grid on the page (extension 6, Part 4)
  // A graph problem (StepCheck kind 'graph') gets a grid under the sheet. Everything here is plain data; the page
  // (src/app.js "the grid on the page") keeps the student's marks and draws the scene with draw().
  //   gridFrame(P)            the grid a problem gets: its tools ('points', 'line', 'numline', 'ineq', 'curve'), one or
  //                           two axes, the window and one square's size, the problem's own start point (a move) and
  //                           its given graphs (a "Use the graphs of …" problem); a refusal for read, compare and choose
  //                           (they only show the graph the problem gives) and for a graph that moves (typed words).
  //                           The window and the square come only from what the problem states (gridGiven, below), so
  //                           they stay the same when the answer changes; they still hold every point the answer needs,
  //                           with room around it, and never mark or name one of them.
  //   gridMove / gridSnap     the cursor after a key (arrows one square, with Shift half a square; Page Up / Page Down
  //                           five; Home the origin) / the grid point nearest a tap (a half when the tap is near one)
  //   gridToggle              a point placed or taken away (line and ineq keep the last two, numline one)
  //   gridLine                the line the marks say, in the engine's own words (English, or Spanish through
  //                           StepCheck.graphPhrase), or why there is none yet; the grid never judges it
  //   gridScene               the grid with the student's marks, the cursor, a line or boundary through two points, the
  //                           shading, the dot; words: the window and the marks (the student's own)
  //   givenScenes             the graph a read, compare or choose problem gives (P.graph.draw): its curves, its given
  //                           dots and points, a table, each graph to choose from with its letter, tick numbers; words:
  //                           the problem's own description, passed in by the page. Never an answer or a key point the
  //                           problem does not give.
  // The limits are the `grid` section of src/pictures-config.js; the words are `gd-` keys in src/strings.js.
  var GRID_MARGIN = 14, GRID_LABELS = ['none', 'vertex', 'zero', 'yint', 'endpoint', 'open', 'closed', 'axis', 'asymptote'];
  function gcfg(opts) { return configOf(opts).grid; }
  function r6(v) { return Math.round(v * 1e6) / 1e6; }
  function isMult(v, s) { var q = v / s; return Math.abs(q - Math.round(q)) < 1e-7; }
  function ptText(p) { return '(' + fmt(p.x) + ', ' + fmt(p.y) + ')'; }
  function samePt(a, b) { return !!a && !!b && Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9; }
  function mathLib() { try { return typeof getMath === 'function' ? getMath() : null; } catch (e) { return null; } }
  // ---- the window: only what the problem states (Part 4 review). Neither an edge nor the size of a square depends on
  // a value the student has to find: gridGiven never reads the engine's answer (its crossings, key points, landing
  // point, the solved number of a number line, the two points it would graph a line by). Each axis gets
  //   vals    numbers the problem puts on that axis: its given points, its table, a domain's or a piece's ends, a start
  //           point, the number of a number line that is already solved ("x > 3"), the y-intercept of "y = mx + b"
  //   lo, hi  how far the given graph may reach, worked out from its coefficients and the problem's own numbers (a bound
  //           that holds every point the answer needs, never one of them on purpose)
  //   grains  numbers whose spacing the lattice must keep (the given graph's values at whole x, the stated numbers)
  // axisWin rounds each edge outward to a multiple of `round` squares with at least `slack` squares of room, and picks
  // one square's size from those numbers alone. Every grid takes half squares (Shift with an arrow, or a tap near a
  // half), so a half in the answer changes nothing the student sees or hears.
  var GRID_GRAINS = [1000, 500, 250, 200, 100, 50, 25, 20, 10, 5, 2, 1, 0.5];
  function gAxis() { return { vals: [], lo: 0, hi: 0, grains: [] }; }
  function gPut(A, v) { if (isFinite(v)) A.vals.push(Number(v)); }
  function gSpan(A, lo, hi) { if (isFinite(lo)) A.lo = Math.min(A.lo, lo); if (isFinite(hi)) A.hi = Math.max(A.hi, hi); }
  function gReach(A, r) { if (isFinite(r)) gSpan(A, -Math.abs(r), Math.abs(r)); }
  // the numbers written in the problem's words (their size only), and the numbers written under a fraction bar
  function litNums(s) {
    var t = String(s == null ? '' : s), m, out = [], re = /\d+(?:\.\d+)?/g;
    while ((m = re.exec(t))) out.push(Number(m[0]));
    return out;
  }
  function litDens(s) {
    var t = String(s == null ? '' : s), m, out = [], re = /\/\s*\(?\s*(\d+(?:\.\d+)?)/g;
    while ((m = re.exec(t))) out.push(Number(m[1]));
    return out;
  }
  // the given points "(a, b)" in the problem's words
  function litPoints(s) {
    var t = String(s == null ? '' : s).replace(/−/g, '-'), m, out = [], N = '(-?\\d+(?:\\.\\d+)?(?:\\/\\d+)?)';
    var re = new RegExp('\\(\\s*' + N + '\\s*,\\s*' + N + '\\s*\\)', 'g');
    function val(x) { var p = x.split('/'); return p.length === 2 ? Number(p[0]) / Number(p[1]) : Number(x); }
    while ((m = re.exec(t))) out.push({ x: val(m[1]), y: val(m[2]) });
    return out;
  }
  // the coarsest spacing every number keeps (null when there is none)
  function grainOf(list) {
    var vals = list.filter(function (v) { return isFinite(v); }), i, j;
    if (!vals.length) return null;
    for (i = 0; i < GRID_GRAINS.length; i++) {
      for (j = 0; j < vals.length; j++) if (!isMult(vals[j], GRID_GRAINS[i])) break;
      if (j === vals.length) return GRID_GRAINS[i];
    }
    return 0.5;
  }
  // a function's values at whole x from lo to hi (at most 81 of them), the ones a student could place (whole or half)
  function fnGrains(f, lo, hi) {
    var out = [], a = Math.ceil(lo - 1e-9), b = Math.floor(hi + 1e-9), x;
    if (b - a > 80) { var mid = Math.round((a + b) / 2); a = mid - 40; b = mid + 40; }
    for (x = a; x <= b; x++) { var y = f(x); if (isFinite(y) && Math.abs(y) < 1e7 && isMult(y, 0.5)) out.push(r6(y)); }
    return out;
  }
  // the lowest and highest value of f from lo to hi (sampled every quarter, ends included)
  function fnRange(f, lo, hi) {
    var mn = Infinity, mx = -Infinity, n = Math.min(4000, Math.max(1, Math.ceil((hi - lo) * 4))), i;
    for (i = 0; i <= n; i++) { var y = f(lo + (hi - lo) * i / n); if (isFinite(y)) { mn = Math.min(mn, y); mx = Math.max(mx, y); } }
    return mn <= mx ? { lo: mn, hi: mx } : null;
  }
  // a piece's line m·x + b, read from two of its own inputs
  function pieceLine(pc) {
    var lo = pc.iv.lo, hi = pc.iv.hi, x1, x2;
    if (isFinite(lo) && isFinite(hi)) { x1 = lo + (hi - lo) / 4; x2 = lo + 3 * (hi - lo) / 4; } else if (isFinite(lo)) { x1 = lo + 1; x2 = lo + 2; } else if (isFinite(hi)) { x1 = hi - 2; x2 = hi - 1; } else { x1 = 0; x2 = 1; }
    var y1 = pc.f(x1), y2 = pc.f(x2), m = (y2 - y1) / (x2 - x1);
    return isFinite(m) ? { m: m, b: y1 - m * x1 } : null;
  }
  // the polynomials [c0, c1, c2] a given graph is made of (a line, a parabola, or the two sides of a V), or null
  function polysOf(F) {
    if (!F || !F.p) return null;
    var p = F.p;
    if (isFinite(p.m) && isFinite(p.b)) return [[p.b, p.m, 0]];
    if (F.kind === 'quadratic' && isFinite(p.a)) return [[p.c, p.b, p.a]];
    if (F.kind === 'abs' && isFinite(p.a)) return [[p.k - p.a * p.h, p.a, 0], [p.k + p.a * p.h, -p.a, 0]];
    return null;
  }
  // how far from 0 two given graphs can meet: a bound from their coefficients on the roots of their difference
  // (Cauchy's; for a parabola the smaller of Cauchy's and Fujiwara's), or the engine's own search range for other graphs
  function rootBound(d) {
    var n = d.length - 1, i, cau = 0, fuj = 0;
    while (n > 0 && Math.abs(d[n]) < 1e-12) n--;
    if (n === 0) return null;
    for (i = 0; i < n; i++) {
      cau = Math.max(cau, Math.abs(d[i] / d[n]));
      fuj = Math.max(fuj, Math.pow(Math.abs(d[i] / d[n]) / (i === 0 ? 2 : 1), 1 / (n - i)));
    }
    return n === 1 ? 1 + cau : Math.min(1 + cau, 2 * fuj);   // a line's: one past its root's size, never the root
  }
  function crossReach(F, G, C) {
    var P1 = polysOf(F), P2 = polysOf(G), out = null;
    if (!P1 || !P2) return C.crossReach;
    P1.forEach(function (p) {
      P2.forEach(function (q) {
        var b = rootBound([p[0] - q[0], p[1] - q[1], p[2] - q[2]]);
        if (b !== null) out = Math.max(out || 0, b);
      });
    });
    return out === null ? C.crossReach : out;
  }
  // a line as the problem writes it: its given points; the y-intercept when the words are "y = mx + b" (or say it);
  // else as far as its written numbers reach
  function lineGiven(X, Y, L, words, raw, lits) {
    litPoints(raw).forEach(function (p) { gPut(X, p.x); gPut(Y, p.y); });
    X.grains.push(1);
    if (L.vertical) { gPut(X, L.x); return; }
    var w = String(words || '').replace(/−/g, '-');
    if (/^\s*y\s*(?:=|<=|>=|<|>|≤|≥)/.test(w) || /y-intercept|intercepto/.test(String(raw))) gPut(Y, L.b);
    else gReach(Y, Math.max.apply(null, [0].concat(lits)));
    Y.grains = Y.grains.concat(fnGrains(function (x) { return L.m * x + L.b; }, -10, 10));
  }
  function gridGiven(P, C) {
    var g = P.graph, X = gAxis(), Y = gAxis(), raw = P.raw || '', lits = litNums(raw), R = C.around;
    var litSum = lits.reduce(function (s, v) { return s + v; }, 0);
    var F;
    if (g.mode === 'plot') {
      if (g.dim === 1) g.targets.forEach(function (p) { gPut(X, p.x); });
      else if (g.fn) {
        // "the points of y = 2x − 1 for x = 0, 1 and 2": the x-values are given; y reaches as far as the rule does there
        var xs = g.targets.map(function (p) { return p.x; }), xr = Math.max.apply(null, [0].concat(xs.map(Math.abs)));
        xs.forEach(function (x) { gPut(X, x); });
        var rg = fnRange(g.fn.f, -xr, xr);
        if (rg) gSpan(Y, rg.lo, rg.hi);
        Y.grains = fnGrains(g.fn.f, -xr, xr);
      } else if (g.given || g.table) g.targets.forEach(function (p) { gPut(X, p.x); gPut(Y, p.y); });
      else { gReach(X, litSum); gReach(Y, litSum); X.grains = lits.slice(); Y.grains = lits.slice(); }   // moves from the origin
    } else if (g.mode === 'move') {
      gPut(X, g.from.x); gPut(Y, g.from.y);
      gReach(X, Math.abs(g.from.x) + Math.abs(g.dx || 0)); gReach(Y, Math.abs(g.from.y) + Math.abs(g.dy || 0));
      X.grains = [g.dx || 0]; Y.grains = [g.dy || 0];
    } else if (g.mode === 'line') lineGiven(X, Y, g.line, g.given, raw, lits);
    else if (g.mode === 'ineq') g.ineqs.forEach(function (I, k) { lineGiven(X, Y, I.line, (g.given || [])[k], raw, lits); });
    else if (g.mode === 'numline') {
      // a number line already solved ("x > 3") gives its number; else as far as its written numbers can reach
      if (g.isolated) gPut(X, g.one.c);
      else {
        var dens = litDens(g.one.text || raw), small = lits.filter(function (v) { return v > 0 && v < 1; });
        gReach(X, litSum * Math.max.apply(null, [1].concat(dens)) / Math.min.apply(null, [1].concat(small)));
      }
      X.grains.push(1);
    } else if (g.mode === 'cross') {
      if (g.table) {
        g.table.xs.forEach(function (x, j) { gPut(X, x); g.table.names.forEach(function (n) { gPut(Y, g.table.cols[n][j]); }); });
      } else {
        var bx = crossReach(g.fns[0], g.fns[1], C);
        gReach(X, bx);
        X.grains.push(1);
        // a crossing is on both graphs: y within the part of their ranges (out to that bound) that they share
        var both = null;
        g.fns.forEach(function (Fn) {
          var r = fnRange(Fn.f, -bx, bx);
          if (r) both = both ? { lo: Math.max(both.lo, r.lo), hi: Math.min(both.hi, r.hi) } : r;
          Y.grains = Y.grains.concat(fnGrains(Fn.f, -bx, bx));
        });
        if (both && both.lo <= both.hi) gSpan(Y, both.lo, both.hi);
      }
    } else if (g.mode === 'curve') {
      F = g.fn;
      var p = F.p || {}, ends = [];
      (F.dom || []).forEach(function (iv) { if (isFinite(iv.lo)) ends.push(iv.lo); if (isFinite(iv.hi)) ends.push(iv.hi); });
      X.grains.push(1);
      if (F.kind === 'piecewise') {
        F.pieces.forEach(function (pc) { if (isFinite(pc.iv.lo)) ends.push(pc.iv.lo); if (isFinite(pc.iv.hi)) ends.push(pc.iv.hi); });
        ends.forEach(function (e) { gPut(X, e); });
        var xp = Math.max.apply(null, [0].concat(ends.map(Math.abs))) + R;
        gReach(X, xp);
        F.pieces.forEach(function (pc) { var L = pieceLine(pc); if (L) gSpan(Y, L.b - Math.abs(L.m) * xp, L.b + Math.abs(L.m) * xp); });
        Y.grains = fnGrains(F.f, -xp, xp);
      } else if (isFinite(p.m) && isFinite(p.b)) {   // a line or a constant
        // a segment ("y = 60 − 4x for 0 ≤ x ≤ 3"): its ends' x are given; y within b, give or take the slope times the farthest end
        ends.forEach(function (e) { gPut(X, e); });
        var xe = ends.length ? Math.max.apply(null, ends.map(Math.abs)) : R;
        if (!ends.length) gReach(X, R);
        gSpan(Y, p.b - Math.abs(p.m) * xe, p.b + Math.abs(p.m) * xe);
        Y.grains = fnGrains(F.f, -xe, xe);
      } else if (F.kind === 'abs' || F.kind === 'sqrt') {
        // the turn or the start (h, k) is written in the rule; points go out to `around` from it
        gPut(X, p.h); gPut(Y, p.k);
        if (F.kind === 'abs') gReach(X, Math.abs(p.h) + R);
        else gSpan(X, Math.min(p.h, p.h + p.dir * R / (p.s || 1)), Math.max(p.h, p.h + p.dir * R / (p.s || 1)));
        gSpan(Y, Math.min(p.k, p.k + p.a * R), Math.max(p.k, p.k + p.a * R));
        Y.grains = fnGrains(F.f, p.h - R, p.h + R);
      } else if (F.kind === 'exp') {
        // the asymptote y = k is written in the rule; the curve stays on one side of it
        gPut(Y, p.k);
        gReach(X, R);
        var top = Math.abs(p.a) * Math.pow(Math.max(p.b, 1 / p.b), R / 2);
        gSpan(Y, p.a > 0 ? p.k : p.k - top, p.a > 0 ? p.k + top : p.k);
        Y.grains = fnGrains(F.f, -R / 2, R / 2);
      } else if (F.kind === 'quadratic') {
        // the zeros within the root bound of its coefficients, the turn within |b|/(2|a|), its height within
        // |c| + b²/(4|a|), and points a little to each side of it
        var a = p.a, b = p.b, c = p.c, aa = Math.abs(a), hgt = Math.abs(c) + b * b / (4 * aa), side = aa * (R / 2) * (R / 2);
        var zeros = !g.labels || g.labels.indexOf('zeros') >= 0;
        gReach(X, Math.max(Math.abs(b) / (2 * aa) + R / 2, zeros ? rootBound([c, b, a]) || 0 : 0));
        if (a > 0) gSpan(Y, -hgt, Math.max(c, 0) + side); else gSpan(Y, Math.min(c, 0) - side, hgt);
        Y.grains = fnGrains(F.f, X.lo, X.hi);
      } else {
        gReach(X, R);
        var rr = fnRange(F.f, -R, R);
        if (rr) gSpan(Y, rr.lo, rr.hi);
        Y.grains = fnGrains(F.f, -R, R);
      }
    }
    return { x: X, y: Y };
  }
  // one axis: its window and one square (see the `grid` config). The square is the first of `steps` whose whole squares
  // keep the stated numbers' spacing within maxCells squares; then within maxCellsExact; then the first whose half squares
  // keep it (maxCells, then maxCellsExact); then the first that fits maxCells.
  function axisWin(A, C) {
    var lo = Math.min(0, A.lo), hi = Math.max(0, A.hi), gr, k, i;
    A.vals.forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); });
    gr = grainOf(A.vals.concat(A.grains));
    if (gr === null) gr = 1;
    var steps = C.steps.filter(function (s) { return s > 0; }).sort(function (p, q) { return p - q; }), round = C.round || 5;
    function fit(s, most) {
      var u = round * s, b = Math.ceil((hi + C.slack * s) / u - 1e-9) * u, a = -Math.ceil((-lo + C.slack * s) / u - 1e-9) * u;
      var half = Math.max(C.minHalf * s, b, -a);
      if (2 * half / s <= Math.min(most, C.maxCells) + 1e-9) return { min: r6(-half), max: r6(half), step: s };
      return (b - a) / s <= most + 1e-9 ? { min: r6(a), max: r6(b), step: s } : null;
    }
    var passes = [[1, C.maxCells], [1, C.maxCellsExact], [0.5, C.maxCells], [0.5, C.maxCellsExact], [0, C.maxCells]], w;
    for (k = 0; k < passes.length; k++) {
      for (i = 0; i < steps.length; i++) {
        if (passes[k][0] && !isMult(gr, steps[i] * passes[k][0])) continue;
        if ((w = fit(steps[i], passes[k][1] || C.maxCells))) return w;
      }
    }
    var s = steps[steps.length - 1];
    while (!(w = fit(s, C.maxCells))) s *= 10;
    return w;
  }
  function gridFrame(P, opts) {
    var C = gcfg(opts);
    if (!P || !P.ok || P.kind !== 'graph' || !P.graph) return { ok: false, model: 'gridFrame', reason: 'shape' };
    var g = P.graph, tools = C.tools[g.mode];
    if (!tools || (g.mode === 'move' && !g.from)) return { ok: false, model: 'gridFrame', reason: 'given-only' };
    var dim = g.mode === 'numline' || (g.mode === 'plot' && g.dim === 1) ? 1 : 2;
    if (dim === 1 && tools === 'points') tools = 'number';
    var giv = gridGiven(P, C), xw = axisWin(giv.x, C), yw = dim === 2 ? axisWin(giv.y, C) : { min: 0, max: 0, step: 1 };
    var maxMarks = tools === 'numline' ? 1 : tools === 'line' || tools === 'ineq' ? 2 : C.maxPoints;
    return {
      ok: true, model: 'gridFrame', mode: g.mode, tools: tools, dim: dim, ask: g.ask || null, system: !!(g.ineqs && g.ineqs.length > 1), maxMarks: maxMarks,
      xmin: xw.min, xmax: xw.max, xStep: xw.step, ymin: yw.min, ymax: yw.max, yStep: yw.step,
      from: g.mode === 'move' && g.from ? { x: g.from.x, y: g.from.y } : null,
      backdrop: g.mode === 'cross' && g.draw && g.draw.fns ? g.draw.fns : []
    };
  }
  function gridView() { return { cursor: { x: 0, y: 0 }, marks: [], dot: null, shade: null, style: null, label: 'none', done: [] }; }
  function clampTo(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  // the cursor after a key: an arrow moves one square (half a square with Shift: `half`), Page Up / Page Down five
  // (two and a half with Shift), Home the origin; the cursor stays on the half-square lattice and inside the window
  function gridMove(F, cursor, key, half) {
    var c = { x: cursor.x, y: cursor.y }, hx = F.xStep / 2, hy = F.yStep / 2, n = half ? 1 : 2;
    if (key === 'Home') return { x: clampTo(0, F.xmin, F.xmax), y: F.dim === 2 ? clampTo(0, F.ymin, F.ymax) : 0 };
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], PageUp: [0, 5], PageDown: [0, -5] }[key];
    if (!d) return null;
    if (F.dim === 1) { if (key === 'ArrowUp' || key === 'ArrowDown') return null; if (d[1]) d = [d[1], 0]; }
    c.x = r6(clampTo((Math.round(c.x / hx) + d[0] * n) * hx, F.xmin, F.xmax));
    c.y = F.dim === 2 ? r6(clampTo((Math.round(c.y / hy) + d[1] * n) * hy, F.ymin, F.ymax)) : 0;
    return c;
  }
  // the grid point nearest a tap: a whole square's corner, or a half when the tap is within halfTap squares of it
  function snapAxis(v, s, lo, hi, C) {
    var whole = Math.round(v / s) * s, mid = (Math.floor(v / s) + 0.5) * s;
    return r6(clampTo(Math.abs(v - mid) <= C.halfTap * s ? mid : whole, lo, hi));
  }
  function gridSnap(F, x, y, opts) {
    var C = gcfg(opts);
    return { x: snapAxis(x, F.xStep, F.xmin, F.xmax, C), y: F.dim === 2 ? snapAxis(y, F.yStep, F.ymin, F.ymax, C) : 0 };
  }
  function copyView(v) {
    return { cursor: { x: v.cursor.x, y: v.cursor.y }, marks: v.marks.map(function (m) { return { x: m.x, y: m.y, label: m.label }; }), dot: v.dot, shade: v.shade, style: v.style, label: v.label,
      done: (v.done || []).map(function (d) { return { a: d.a, b: d.b, style: d.style, shade: d.shade }; }) };
  }
  // a point placed or taken away at `at`: { view, did: 'placed' | 'removed' | 'full', mark }
  function gridToggle(F, view, at) {
    var v = copyView(view), label = F.tools === 'curve' && GRID_LABELS.indexOf(v.label) >= 0 ? v.label : 'none', i;
    for (i = 0; i < v.marks.length; i++) {
      if (samePt(v.marks[i], at) && (F.tools !== 'curve' || v.marks[i].label === label)) { var gone = v.marks.splice(i, 1)[0]; return { view: v, did: 'removed', mark: gone }; }
    }
    var mark = { x: at.x, y: F.dim === 2 ? at.y : 0, label: label };
    if (F.tools === 'numline') v.marks = [mark];
    else if (F.tools === 'line' || F.tools === 'ineq') { v.marks.push(mark); if (v.marks.length > 2) v.marks.shift(); }
    else { if (v.marks.length >= F.maxMarks) return { view: view, did: 'full', mark: null }; v.marks.push(mark); }
    return { view: v, did: 'placed', mark: mark };
  }
  // the line through two grid points, in the engine's words: "y = 2x − 1", "y = −(1/3)x + 3", "x = 4"
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function frac(n, d) { if (d < 0) { n = -n; d = -d; } var k = gcd(n, d); return { n: n / k, d: d / k }; }
  function fracText(q) { return (q.n < 0 ? MINUS : '') + (q.d === 1 ? String(Math.abs(q.n)) : Math.abs(q.n) + '/' + q.d); }
  function lineOf(a, b) {
    if (!a || !b || samePt(a, b)) return null;
    var X1 = Math.round(a.x * 2), Y1 = Math.round(a.y * 2), X2 = Math.round(b.x * 2), Y2 = Math.round(b.y * 2), dX = X2 - X1, dY = Y2 - Y1;
    if (dX === 0) return { vertical: true, x: a.x, text: 'x = ' + fmt(a.x) };
    var m = frac(dY, dX), bb = frac(Y1 * dX - dY * X1, 2 * dX), mv = m.n / m.d, bv = bb.n / bb.d, xs = '', out;
    if (m.n !== 0) xs = m.d === 1 ? (Math.abs(m.n) === 1 ? (m.n < 0 ? MINUS : '') + 'x' : fracText(m) + 'x') : (m.n < 0 ? MINUS : '') + '(' + Math.abs(m.n) + '/' + m.d + ')x';
    if (!xs) out = 'y = ' + fracText(bb);
    else out = 'y = ' + xs + (bb.n === 0 ? '' : (bb.n < 0 ? ' ' + MINUS + ' ' : ' + ') + fracText({ n: Math.abs(bb.n), d: bb.d }));
    return { vertical: false, m: mv, b: bv, text: out };
  }
  var CURVE_WORDS = { vertex: 'vertex', zero: 'zeros', yint: 'y-intercept', endpoint: 'endpoint' };
  // the line the marks say, as the student would type it: { ok: true, text } or { ok: false, reason }
  function gridLine(F, view, lang) {
    var marks = view.marks || [], text = null;
    if (!marks.length) return { ok: false, reason: 'empty' };
    if (F.tools === 'points') {
      if (F.mode === 'cross' && F.ask === 'x') {
        var xs = [];
        marks.forEach(function (m) { if (xs.indexOf(m.x) < 0) xs.push(m.x); });
        text = xs.map(function (x) { return 'x = ' + fmt(x); }).join(' or ');
      } else text = marks.map(ptText).join(', ');
    } else if (F.tools === 'number') text = marks.map(function (m) { return fmt(m.x); }).join(', ');
    else if (F.tools === 'line') text = marks.length === 1 ? ptText(marks[0]) : lineOf(marks[0], marks[1]) ? 'through ' + ptText(marks[0]) + ' and ' + ptText(marks[1]) : null;
    else if (F.tools === 'numline') {
      var v = fmt(marks[0].x);
      text = (view.dot === 'open' ? 'open circle at ' : view.dot === 'closed' ? 'closed dot at ' : 'point at ') + v + (view.shade === 'left' || view.shade === 'right' ? ', shaded ' + view.shade : '');
    } else if (F.tools === 'ineq') {
      if (marks.length < 2) return { ok: false, reason: 'need-two' };
      var L = lineOf(marks[0], marks[1]);
      if (!L) return { ok: false, reason: 'need-two' };
      var side = gridSideFits(L, view.shade) ? view.shade : null;
      text = (view.style ? view.style + ' line ' : '') + L.text + (side ? ', shaded ' + side : '');
    } else if (F.tools === 'curve') {
      var groups = [], byLabel = {};
      marks.forEach(function (m) {
        var lb = GRID_LABELS.indexOf(m.label) >= 0 ? m.label : 'none';
        if (lb === 'open' || lb === 'closed') { groups.push((lb === 'open' ? 'open dot at ' : 'closed dot at ') + ptText(m)); return; }
        if (lb === 'axis') { groups.push('axis of symmetry x = ' + fmt(m.x)); return; }
        if (lb === 'asymptote') { groups.push('asymptote y = ' + fmt(m.y)); return; }
        if (!byLabel[lb]) { byLabel[lb] = []; groups.push(byLabel[lb]); }
        byLabel[lb].label = lb;
        byLabel[lb].push(m);
      });
      text = groups.map(function (gr) { return typeof gr === 'string' ? gr : (gr.label === 'none' ? '' : CURVE_WORDS[gr.label] + ' ') + gr.map(ptText).join(', '); }).join('; ');
    }
    if (!text) return { ok: false, reason: 'need-two' };
    if (lang === 'es' && S && typeof S.graphPhrase === 'function') text = S.graphPhrase(text, 'es') || text;
    return { ok: true, text: text };
  }
  // The points the student typed on one line of the sheet (review December 2026, proposal 2.2), to draw on the grid as
  // theirs: { ok: true, pts, off } or null. Only numbers written out as they are (−3, 2.5, 7/2) are read; a point with
  // anything to work out in it ("(2 + 1, 4)", "(a, 3)") is passed over, so nothing is ever worked out for the student.
  // A grid reads "(x, y)" pairs; a number line of points to plot reads a line that is only a list of numbers. A number
  // line for an inequality, a line or a boundary (y = 2x − 1) is never drawn from what was typed: drawing it would graph
  // it for the student. `off`: how many of the points lie outside the window (listed in the words, not drawn).
  var TYPED_NUM = /^[+\u2212\-]?\s*(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*[1-9]\d*)?$/;
  // the number as written ("−7/2" stays "−7/2"): its place on the grid and its own text for the words
  function typedText(s) { return String(s).replace(/\s+/g, '').replace(/^\+/, '').replace(/-/g, MINUS); }
  function typedNum(s) {
    var t = String(s).replace(/\s+/g, '');
    if (!TYPED_NUM.test(t)) return null;
    var neg = /^[\u2212\-]/.test(t), body = t.replace(/^[+\u2212\-]/, ''), parts = body.split('/'), v = parseFloat(parts[0]);
    if (parts.length === 2) v = v / parseFloat(parts[1]);
    return isFinite(v) ? (neg ? -v : v) : null;
  }
  function gridTyped(F, text, opts) {
    var C = gcfg(opts), raw = String(text == null ? '' : text).trim(), pts = [], m, re = /\(([^()]*)\)/g;
    if (!F || !F.ok || !raw || F.tools === 'numline') return null;
    if (F.dim === 1) {
      if (F.tools !== 'number') return null;
      var bits = raw.replace(/[.;]\s*$/, '').split(/\s*(?:,|;|\band\b|\by\b|\bor\b|\bo\b)\s*/).filter(function (b) { return b !== ''; });
      if (!bits.length) return null;
      for (var i = 0; i < bits.length; i++) { var n = typedNum(bits[i]); if (n === null) return null; pts.push({ x: n, y: 0, xs: typedText(bits[i]) }); }
    } else {
      while ((m = re.exec(raw))) {
        var two = m[1].split(/[,;]/);
        if (two.length !== 2) continue;
        var x = typedNum(two[0]), y = typedNum(two[1]);
        if (x !== null && y !== null) pts.push({ x: x, y: y, xs: typedText(two[0]), ys: typedText(two[1]) });
      }
    }
    var seen = [];
    pts.forEach(function (p) { if (!seen.some(function (q) { return samePt(p, q); })) seen.push(p); });
    seen = seen.slice(0, C.typedMax || 12);
    if (!seen.length) return null;
    var off = seen.filter(function (p) { return p.x < F.xmin || p.x > F.xmax || (F.dim === 2 && (p.y < F.ymin || p.y > F.ymax)); }).length;
    return { ok: true, pts: seen, off: off };
  }
  // a side to shade that fits the boundary: above / below a slanted or flat line, left / right of an upright one
  function gridSideFits(L, side) { return !!L && !!side && (L.vertical ? side === 'left' || side === 'right' : side === 'above' || side === 'below'); }
  // the plot box of a two-axis window W px wide
  // minSq (the student's own grid only: the config's minSquare): no square narrower or shorter than that many px; the
  // grid then grows wider than W (the page lets the student slide it sideways) and taller, with the same window
  function gridGeom(win, W, C, minSq) {
    var xCells = Math.max(1, Math.round((win.xmax - win.xmin) / win.xStep)), yCells = Math.max(1, Math.round((win.ymax - win.ymin) / win.yStep));
    var w = W - 2 * GRID_MARGIN, cx = w / xCells, cy, least = Math.max(C.minCell || 0, minSq || 0);
    if (minSq && cx < minSq) { cx = minSq; w = cx * xCells; }
    cy = cx;
    if (cy * yCells > C.maxHeight) cy = C.maxHeight / yCells;
    if (cy < least) cy = least;
    var h = cy * yCells, x0 = GRID_MARGIN, y0 = GRID_MARGIN;
    return { x0: x0, y0: y0, w: w, h: h, cx: cx, cy: cy, width: w + 2 * GRID_MARGIN, height: h + 2 * GRID_MARGIN,
      X: function (x) { return r2(x0 + (x - win.xmin) / (win.xmax - win.xmin) * w); }, Y: function (y) { return r2(y0 + h - (y - win.ymin) / (win.ymax - win.ymin) * h); } };
  }
  // grid lines (every step), the axes, and the tick numbers (as many as fit; with `even`, when a square is the same
  // number across and up, both axes count by the same number of squares)
  // (every, a given picture: { every, everyY } squares between two numbers, no number on the frame's own lines, halos;
  // dots: the y values with a dot on the y axis, whose numbers stand a little further from it)
  function gridAxes(shapes, G, win, C, even, every) {
    var xv, yv, k, tc = every ? 'gd-tick gd-tick--halo' : 'gd-tick', nc = every ? 'gd-axis-name gd-tick--halo' : 'gd-axis-name';
    shapes.push(rect(G.x0, G.y0, G.w, G.h, 'gd-plot'));
    var x1 = Math.ceil(win.xmin / win.xStep - 1e-7), x2 = Math.floor(win.xmax / win.xStep + 1e-7), y1 = Math.ceil(win.ymin / win.yStep - 1e-7), y2 = Math.floor(win.ymax / win.yStep + 1e-7);
    for (k = x1; k <= x2; k++) { xv = r6(k * win.xStep); if (xv !== 0) shapes.push(line(G.X(xv), G.y0, G.X(xv), G.y0 + G.h, 'gd-gridline')); }
    for (k = y1; k <= y2; k++) { yv = r6(k * win.yStep); if (yv !== 0) shapes.push(line(G.x0, G.Y(yv), G.x0 + G.w, G.Y(yv), 'gd-gridline')); }
    var ax = G.X(clampTo(0, win.xmin, win.xmax)), ay = G.Y(clampTo(0, win.ymin, win.ymax));
    shapes.push(line(G.x0, ay, G.x0 + G.w, ay, 'gd-axis'));
    shapes.push(line(ax, G.y0, ax, G.y0 + G.h, 'gd-axis'));
    var kx = Math.max(1, Math.ceil(C.labelGapX / (G.w / Math.max(1, x2 - x1)))), ky = Math.max(1, Math.ceil(C.labelGapY / (G.h / Math.max(1, y2 - y1))));
    if (even && win.xStep === win.yStep) kx = ky = Math.max(kx, ky);
    if (every) { kx = every.every; ky = every.everyY; }
    var below = G.y0 + G.h - ay >= 16, left = ax - G.x0 >= 30, ticks = [], up = -9, down = 11, zero = true, nameY = -8, off;
    if (every) {
      // the numbers of the two axes never meet: with low squares the x axis's go over it when the y axis counts down right
      // under it, and 0 is left out when its neighbour is too near
      down = 9; up = -8;
      if (below && G.cy < 17 && y1 < -1 && ay - G.y0 >= 14) { below = false; nameY = 10; }
      if (!below && nameY < 0) nameY = up - 11;
      zero = G.cx >= 24 && G.cy >= 17;
    }
    for (k = x1; k <= x2; k++) if (k !== 0 && k % kx === 0 && !(every && (k === x1 || k === x2))) { xv = r6(k * win.xStep); shapes.push(text(G.X(xv), below ? ay + down : ay + up, fmt(xv), tc)); ticks.push(fmt(xv)); }
    for (k = y1; k <= y2; k++) if (k !== 0 && k % ky === 0 && !(every && (k === y1 || k === y2))) { yv = r6(k * win.yStep); off = every && every.dots.indexOf(yv) >= 0 ? 8 : 4; shapes.push(text(left ? ax - off : ax + off, G.Y(yv), fmt(yv), tc, { anchor: left ? 'end' : 'start' })); ticks.push(fmt(yv)); }
    if (zero && win.xmin <= 0 && win.xmax >= 0 && win.ymin <= 0 && win.ymax >= 0) shapes.push(text(left ? ax - 4 : ax + 4, below ? ay + down : ay + up, '0', tc, { anchor: left ? 'end' : 'start' }));
    shapes.push(text(G.x0 + G.w - 2, ay + nameY, 'x', nc, { anchor: 'end' }));
    // a given picture's axis names stand clear of its numbers: "y" on the side the y axis's numbers are not, and at the
    // axis's other end when the x axis's numbers have its place
    var yLeft = every && !left && ax - G.x0 >= 15, yLow = every && !below && ay - G.y0 < 30;
    shapes.push(text(yLeft ? ax - 8 : ax + 8, yLow ? G.y0 + G.h - 8 : G.y0 + 8, 'y', nc, { anchor: yLeft ? 'end' : 'start' }));
    return ticks;
  }
  // a polyline cut to a box: the pieces inside it
  function clipPolyline(pts, box) {
    var out = [], cur = null, i;
    for (i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i];
      if (!p || !q || !isFinite(p[0]) || !isFinite(p[1]) || !isFinite(q[0]) || !isFinite(q[1])) { cur = null; continue; }
      var c = clipTo({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, box);
      if (!c) { cur = null; continue; }
      if (!cur || Math.abs(cur[cur.length - 1][0] - c[0]) > 0.01 || Math.abs(cur[cur.length - 1][1] - c[1]) > 0.01) { cur = [[c[0], c[1]]]; out.push(cur); }
      cur.push([c[2], c[3]]);
    }
    return out.filter(function (pl) { return pl.length > 1; });
  }
  // a graph the problem gives: its curves (sampled from its rule with math.js), its dots and its points; nothing else
  function fnShapes(Fn, G, win, C, cls) {
    var out = [], M = mathLib(), box = { x: G.x0, y: G.y0, w: G.w, h: G.h };
    if (Fn.kind === 'points') {
      (Fn.points || []).forEach(function (p) { if (p.x >= win.xmin && p.x <= win.xmax && p.y >= win.ymin && p.y <= win.ymax) out.push(circle(G.X(p.x), G.Y(p.y), 4.5, cls + '-pt')); });
      return out;
    }
    var pieces = Fn.pieces || [{ expr: Fn.expr, domain: Fn.domain }];
    pieces.forEach(function (pc) {
      var code = null;
      try { code = M && pc.expr ? M.compile(String(pc.expr).replace(/−/g, '-')) : null; } catch (e) { code = null; }
      if (!code) return;
      (pc.domain || [{ lo: null, hi: null }]).forEach(function (iv) {
        var lo = iv.lo == null || !isFinite(iv.lo) ? win.xmin : Math.max(iv.lo, win.xmin), hi = iv.hi == null || !isFinite(iv.hi) ? win.xmax : Math.min(iv.hi, win.xmax);
        if (!(hi > lo)) return;
        var n = C.samples, pts = [], i;
        for (i = 0; i <= n; i++) {
          var x = lo + (hi - lo) * i / n, y;
          try { y = code.evaluate({ x: x }); } catch (e) { y = NaN; }
          if (y && typeof y.re === 'number') y = Math.abs(y.im) < 1e-12 ? y.re : NaN;
          pts.push(typeof y === 'number' && isFinite(y) ? [G.X(x), G.Y(y)] : null);
        }
        clipPolyline(pts, box).forEach(function (pl) { out.push(pathOf(pl, cls)); });
      });
    });
    (Fn.ends || []).forEach(function (e) {
      if (e.x >= win.xmin && e.x <= win.xmax && e.y >= win.ymin && e.y <= win.ymax) out.push(circle(G.X(e.x), G.Y(e.y), 4.5, cls + '-end' + (e.closed ? '' : ' ' + cls + '-end--open')));
    });
    return out;
  }
  // the half-plane on one side of a line, cut to the window (data numbers), as a polygon
  function halfPlane(L, side, win) {
    var f = function (p) { return L.vertical ? (side === 'right' ? p.x - L.x : L.x - p.x) : (side === 'above' ? p.y - (L.m * p.x + L.b) : (L.m * p.x + L.b) - p.y); };
    var poly = [{ x: win.xmin, y: win.ymin }, { x: win.xmax, y: win.ymin }, { x: win.xmax, y: win.ymax }, { x: win.xmin, y: win.ymax }], out = [], i;
    for (i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { var t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }
    }
    return out.length >= 3 ? out : null;
  }
  function boundaryShapes(a, b, style, shade, G, win, done) {
    var L = lineOf(a, b), out = [];
    if (!L) return out;
    var mod = done ? ' gd-done' : '';
    if (gridSideFits(L, shade)) {
      var hp = halfPlane(L, shade, win);
      if (hp) out.push(poly(hp.map(function (p) { return [G.X(p.x), G.Y(p.y)]; }), 'gd-shade' + mod));
    }
    var ex = L.vertical ? [[L.x, win.ymin - 1], [L.x, win.ymax + 1]] : [[win.xmin - 1, L.m * (win.xmin - 1) + L.b], [win.xmax + 1, L.m * (win.xmax + 1) + L.b]];
    out.push({ type: 'clipLine', x1: G.X(ex[0][0]), y1: G.Y(ex[0][1]), x2: G.X(ex[1][0]), y2: G.Y(ex[1][1]), box: { x: G.x0, y: G.y0, w: G.w, h: G.h }, cls: 'gd-boundary gd-boundary--' + (style || 'draft') + mod });
    return out;
  }
  function markDot(G, m, cls, label, key) {
    var out = [circle(G.X(m.x), G.Y(m.y), 5, cls, { value: label, mark: m.label || 'none' })];
    var tx = G.X(m.x) + 8, anchor = 'start';
    if (tx > G.x0 + G.w - 60) { tx = G.X(m.x) - 8; anchor = 'end'; }
    out.push(text(tx, G.Y(m.y) - 10, label, 'gd-mark-label', key ? { anchor: anchor, key: key } : { anchor: anchor }));
    return out;
  }
  function cursorShapes(cx, cy) {
    return [{ type: 'group', cls: 'gd-cursor', shapes: [circle(cx, cy, 9, 'gd-cursor__ring'), line(cx - 14, cy, cx - 10, cy, 'gd-cursor__tick'), line(cx + 10, cy, cx + 14, cy, 'gd-cursor__tick'),
      line(cx, cy - 14, cx, cy - 10, 'gd-cursor__tick'), line(cx, cy + 10, cx, cy + 14, 'gd-cursor__tick')] }];
  }
  // the words for the student's marks (their own numbers; the page's leak guard takes them out before it reads)
  function marksText(F, v, labels) {
    var txt = [], marks = v.marks || [];
    if (F.tools === 'numline') {
      if (!marks.length) txt.push({ key: 'gd-marks-none' });
      else { var p = fmt(marks[0].x); labels.push(p); txt.push({ key: v.dot === 'open' ? 'gd-dot-open' : v.dot === 'closed' ? 'gd-dot-closed' : 'gd-dot-plain', params: { p: p } }); }
      if (v.shade === 'left' || v.shade === 'right') txt.push({ key: 'gd-shade-' + v.shade });
      return txt;
    }
    if (!marks.length) { txt.push({ key: 'gd-marks-none' }); return txt; }
    if (F.tools === 'curve') {
      var order = [], by = {};
      marks.forEach(function (m) { var lb = m.label || 'none'; if (!by[lb]) { by[lb] = []; order.push(lb); } by[lb].push(lb === 'axis' ? 'x = ' + fmt(m.x) : lb === 'asymptote' ? 'y = ' + fmt(m.y) : ptText(m)); });
      order.forEach(function (lb) { var list = by[lb].join(', '); labels.push(list); by[lb].forEach(function (x) { labels.push(x); }); txt.push({ key: lb === 'none' ? 'gd-marks' : 'gd-mark-' + lb, params: { list: list } }); });
      return txt;
    }
    var list = marks.map(function (m) { return F.dim === 1 ? fmt(m.x) : ptText(m); });
    list.forEach(function (x) { labels.push(x); });
    labels.push(list.join(', '));
    txt.push({ key: 'gd-marks', params: { list: list.join(', ') } });
    var L = marks.length === 2 ? lineOf(marks[0], marks[1]) : null;
    if (F.tools === 'line' && L) txt.push({ key: 'gd-line-two' });
    if (F.tools === 'ineq') {
      if (v.style) txt.push({ key: 'gd-style-' + v.style });
      if (L && gridSideFits(L, v.shade)) txt.push({ key: 'gd-shade-' + v.shade });
    }
    return txt;
  }
  // the points the student typed (opts.typed from gridTyped, with the line's number): an outlined diamond each, apart from
  // the round dots placed on the grid, with its numbers beside it unless a placed dot already says them
  function typedShapes(typed, marks, X, Y, box) {
    var out = [];
    (typed.pts || []).forEach(function (p) {
      if (p.x < box.xmin || p.x > box.xmax || p.y < box.ymin || p.y > box.ymax) return;
      var cx = X(p.x), cy = Y(p.y), r = 7;
      out.push(poly([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], 'gd-typed'));
      // the label to the right, or to the left near the right edge (as a placed dot's), so it is never cut off
      var tx = cx + 9, anchor = 'start';
      if (tx > X(box.xmax) - 60) { tx = cx - 9; anchor = 'end'; }
      if (!(marks || []).some(function (m) { return samePt(m, p); })) out.push(text(tx, cy + 12, typedLabel(p, box.dim), 'gd-typed-label', { anchor: anchor }));
    });
    return out;
  }
  function typedLabel(p, dim) {
    var xs = p.xs || fmt(p.x);
    return dim === 1 ? xs : '(' + xs + ', ' + (p.ys || fmt(p.y)) + ')';
  }
  function typedWords(typed, dim, labels) {
    var list = (typed.pts || []).map(function (p) { return typedLabel(p, dim); });
    list.forEach(function (x) { labels.push(x); });
    labels.push(list.join(', '));
    var out = [{ key: dim === 1 ? 'gd-typed-nums' : 'gd-typed', params: { n: String(typed.line), list: list.join(', ') } }];
    if (typed.off) out.push({ key: 'gd-typed-off' });
    return out;
  }
  // the grid with the student's marks: plain data like every scene here ({ ok, model: 'grid', width, height, shapes,
  // text, labels, plot }); opts.plain: words without numbers (when the page's leak guard does not pass the window words)
  function gridScene(F, view, opts) {
    var C = gcfg(opts), cfg = configOf(opts);
    if (!F || !F.ok) return refuse('grid', 'shape');
    var v = view || gridView(), W = Math.max(cfg.minWidth, Math.min(C.maxWidth || cfg.visuals.maxWidth, opts && opts.width ? Math.floor(opts.width) : cfg.width));
    var shapes = [], labels = [], txt = [], cur = v.cursor || { x: 0, y: 0 }, plain = !!(opts && opts.plain);
    if (F.dim === 1) return numlineScene(F, v, W, C, plain, opts && opts.typed && opts.typed.pts && opts.typed.pts.length ? opts.typed : null);
    var win = { xmin: F.xmin, xmax: F.xmax, ymin: F.ymin, ymax: F.ymax, xStep: F.xStep, yStep: F.yStep }, G = gridGeom(win, W, C, C.minSquare);
    var ticks = gridAxes(shapes, G, win, C, true);
    (F.backdrop || []).forEach(function (Fn) { shapes = shapes.concat(fnShapes(Fn, G, win, C, 'gd-given')); });
    (v.done || []).forEach(function (d) { shapes = shapes.concat(boundaryShapes(d.a, d.b, d.style, d.shade, G, win, true)); });
    var marks = v.marks || [];
    if (F.tools === 'ineq' && marks.length === 2) shapes = shapes.concat(boundaryShapes(marks[0], marks[1], v.style, v.shade, G, win, false));
    if (F.tools === 'line' && marks.length === 2 && lineOf(marks[0], marks[1])) shapes = shapes.concat(boundaryShapes(marks[0], marks[1], 'solid', null, G, win, false).map(function (s) { s.cls = 'gd-userline'; return s; }));
    if (F.from) { var fs = ptText(F.from); labels.push(fs); shapes.push(rect(G.X(F.from.x) - 5, G.Y(F.from.y) - 5, 10, 10, 'gd-start')); }
    var typed = opts && opts.typed && opts.typed.pts && opts.typed.pts.length ? opts.typed : null;
    if (typed) shapes = shapes.concat(typedShapes(typed, marks, G.X, G.Y, { xmin: F.xmin, xmax: F.xmax, ymin: F.ymin, ymax: F.ymax, dim: 2 }));
    marks.forEach(function (m) {
      var lb = m.label || 'none', p = ptText(m);
      if (lb === 'axis') { shapes.push(line(G.X(m.x), G.y0, G.X(m.x), G.y0 + G.h, 'gd-guide')); shapes = shapes.concat(markDot(G, m, 'gd-mark gd-mark--guide', 'x = ' + fmt(m.x), 'gd-lab-axis')); return; }
      if (lb === 'asymptote') { shapes.push(line(G.x0, G.Y(m.y), G.x0 + G.w, G.Y(m.y), 'gd-guide')); shapes = shapes.concat(markDot(G, m, 'gd-mark gd-mark--guide', 'y = ' + fmt(m.y), 'gd-lab-asymptote')); return; }
      shapes = shapes.concat(markDot(G, m, 'gd-mark' + (lb === 'open' ? ' gd-mark--open' : ''), p, lb === 'none' ? null : 'gd-lab-' + lb));
    });
    shapes = shapes.concat(cursorShapes(G.X(cur.x), G.Y(cur.y)));
    if (plain) txt.push({ key: 'gd-grid-plain' });
    else {
      txt.push({ key: 'gd-grid', params: { xmin: fmt(F.xmin), xmax: fmt(F.xmax), ymin: fmt(F.ymin), ymax: fmt(F.ymax) } });
      txt.push({ key: 'gd-grid-step', params: { xs: fmt(F.xStep), ys: fmt(F.yStep) } });
    }
    if ((F.backdrop || []).length) txt.push({ key: 'gd-backdrop' });
    if (F.from) txt.push({ key: 'gd-start', params: { p: ptText(F.from) } });
    if ((v.done || []).length) txt.push({ key: 'gd-done', params: { n: String(v.done.length) } });
    txt = txt.concat(marksText(F, v, labels));
    if (typed) txt = txt.concat(typedWords(typed, 2, labels));
    return { ok: true, model: 'grid', width: r2(G.width), height: r2(G.height), shapes: shapes, text: txt, labels: labels, ticks: ticks,
      plot: { x0: G.x0, y0: G.y0, w: r2(G.w), h: r2(G.h), xmin: F.xmin, xmax: F.xmax, ymin: F.ymin, ymax: F.ymax } };
  }
  // a number line (numline and "Plot −2 on a number line"): one axis, the dot, the shaded ray
  // (a mark at least minSquare px from the next, as a square of the grid: a longer line is wider than W, to slide sideways)
  function numlineScene(F, v, W, C, plain, typed) {
    var H = (C.numline && C.numline.height) || 78, x0 = GRID_MARGIN + 8, x1 = W - GRID_MARGIN - 8, ay = Math.round(H / 2) - 4, shapes = [], labels = [], ticks = [], k;
    var cells = Math.round((F.xmax - F.xmin) / F.xStep);
    if (C.minSquare && (x1 - x0) / Math.max(1, cells) < C.minSquare) { x1 = x0 + Math.max(1, cells) * C.minSquare; W = x1 + GRID_MARGIN + 8; }
    var X = function (x) { return r2(x0 + (x - F.xmin) / (F.xmax - F.xmin) * (x1 - x0)); };
    var kx = Math.max(1, Math.ceil(C.labelGapX / ((x1 - x0) / Math.max(1, cells))));
    shapes.push(line(x0 - 8, ay, x1 + 8, ay, 'gd-axis'));
    shapes.push(poly([[x0 - 12, ay], [x0 - 4, ay - 5], [x0 - 4, ay + 5]], 'gd-axis-head'));
    shapes.push(poly([[x1 + 12, ay], [x1 + 4, ay - 5], [x1 + 4, ay + 5]], 'gd-axis-head'));
    var k1 = Math.ceil(F.xmin / F.xStep - 1e-7), k2 = Math.floor(F.xmax / F.xStep + 1e-7);
    for (k = k1; k <= k2; k++) {
      var xv = r6(k * F.xStep), big = k % kx === 0;
      shapes.push(line(X(xv), ay - (big ? 6 : 4), X(xv), ay + (big ? 6 : 4), 'gd-tickmark'));
      if (big) { shapes.push(text(X(xv), ay + 18, fmt(xv), 'gd-tick')); ticks.push(fmt(xv)); }
    }
    var marks = v.marks || [];
    if (typed) shapes = shapes.concat(typedShapes(typed, marks, X, function () { return ay; }, { xmin: F.xmin, xmax: F.xmax, ymin: 0, ymax: 0, dim: 1 }));
    if (F.tools === 'numline' && marks.length && (v.shade === 'left' || v.shade === 'right')) {
      var mx = X(marks[0].x), end = v.shade === 'left' ? x0 - 6 : x1 + 6;
      shapes.push(line(mx, ay, end, ay, 'gd-ray'));
      shapes.push(poly(v.shade === 'left' ? [[x0 - 14, ay], [x0 - 4, ay - 7], [x0 - 4, ay + 7]] : [[x1 + 14, ay], [x1 + 4, ay - 7], [x1 + 4, ay + 7]], 'gd-ray-head'));
    }
    marks.forEach(function (m) {
      var p = fmt(m.x), open = F.tools === 'numline' && v.dot === 'open';
      shapes.push(circle(X(m.x), ay, 6, 'gd-mark' + (open ? ' gd-mark--open' : ''), { value: p, mark: F.tools === 'numline' ? (v.dot || 'none') : 'none' }));
      shapes.push(text(X(m.x), ay - 16, p, 'gd-mark-label'));
    });
    var cx = X(v.cursor ? v.cursor.x : 0);
    shapes.push({ type: 'group', cls: 'gd-cursor', shapes: [circle(cx, ay, 10, 'gd-cursor__ring'), poly([[cx, ay - 13], [cx - 5, ay - 21], [cx + 5, ay - 21]], 'gd-cursor__head')] });
    var txt = plain ? [{ key: 'gd-numline-plain' }] : [{ key: 'gd-numline', params: { xmin: fmt(F.xmin), xmax: fmt(F.xmax) } }, { key: 'gd-numline-step', params: { xs: fmt(F.xStep) } }];
    txt = txt.concat(marksText(F, v, labels));
    if (typed) txt = txt.concat(typedWords(typed, 1, labels));
    return { ok: true, model: 'grid', width: W, height: H, shapes: shapes, text: txt, labels: labels, ticks: ticks,
      plot: { x0: x0, y0: 0, w: r2(x1 - x0), h: H, xmin: F.xmin, xmax: F.xmax, ymin: 0, ymax: 0 } };
  }
  // The picture of a graph the problem gives (step R6's review: a student counts squares on it). Its window is what the
  // engine says the problem shows, rounded outward to whole squares with at least one square past every point the problem
  // names. A square is the first of `steps` with at most given.maxCells squares across that leaves every line room for its
  // number (given.labelX / labelY px, more for a longer number): every line has its number, none is skipped, so counting a
  // rise by the numbers is right. The numbers of the two edge lines are left out (the frame would strike them). The squares
  // are square unless the numbers of the x axis need more room (up to given.stretch times as wide as tall).
  // maxH (the check-up's cards): the tallest the picture may be; it is laid out for that room, never shrunk to it.
  // named: the points the problem's own words name ("the line through (1, −4) and (4, −13)"), marked with a dot; never a
  // point the student has to find. all: the named points of every graph to choose from (their pictures share one window).
  function givenFit(lo, hi, pts, room, need, C) {
    var list = C.steps.filter(function (s) { return s >= 1; }).sort(function (a, b) { return a - b; }), i = 0, s, a, b, n;
    for (;;) {
      s = i < list.length ? list[i] : list[list.length - 1] * Math.pow(10, i - list.length + 1);
      a = Math.floor(lo / s + 1e-9) * s; b = Math.ceil(hi / s - 1e-9) * s;
      while (pts.some(function (p) { return p - a < s - 1e-9; })) a -= s;
      while (pts.some(function (p) { return b - p < s - 1e-9; })) b += s;
      n = Math.round((b - a) / s);
      if ((n <= C.given.maxCells && room / n >= need(a, b, s)) || i > list.length + 6) return { min: r6(a), max: r6(b), step: s, cells: n };
      i++;
    }
  }
  function givenGraph(fns, win0, W, C, words, letter, maxH, all) {
    var shapes = [], pts = all || namedOf(fns), avW = W - 2 * GRID_MARGIN, avH = (maxH > 0 ? maxH : C.maxHeight) - 2 * GRID_MARGIN;
    // the widest number of the x axis, about 7 px a character of the 11 px type
    var fx = givenFit(win0.xmin, win0.xmax, pts.map(function (p) { return p.x; }), avW, function (a, b, s) { return Math.max(C.given.labelX, 7 * Math.max(fmt(r6(a + s)).length, fmt(r6(b - s)).length) + 5); }, C);
    var fy = givenFit(win0.ymin, win0.ymax, pts.map(function (p) { return p.y; }), avH, function () { return C.given.labelY; }, C);
    var win = { xmin: fx.min, xmax: fx.max, ymin: fy.min, ymax: fy.max, xStep: fx.step, yStep: fy.step };
    var needX = Math.max(C.given.labelX, 7 * Math.max(fmt(r6(fx.min + fx.step)).length, fmt(r6(fx.max - fx.step)).length) + 5);
    var cy = Math.min(avW / fx.cells, avH / fy.cells), cx = Math.min(avW / fx.cells, Math.max(cy, Math.min(needX, cy * C.given.stretch)));
    var w = cx * fx.cells, h = cy * fy.cells, x0 = GRID_MARGIN, y0 = GRID_MARGIN;
    var G = { x0: x0, y0: y0, w: w, h: h, cx: cx, cy: cy, width: Math.ceil(w + 2 * GRID_MARGIN), height: h + 2 * GRID_MARGIN,
      X: function (x) { return r2(x0 + (x - win.xmin) / (win.xmax - win.xmin) * w); }, Y: function (y) { return r2(y0 + h - (y - win.ymin) / (win.ymax - win.ymin) * h); } };
    // the numbers go over the curves, each with a halo of the sheet (src/pictures.css), so no line runs through one
    var axes = [], ticks = gridAxes(axes, G, win, C, false, { every: Math.max(1, Math.ceil(needX / cx - 1e-9)), everyY: Math.max(1, Math.ceil(C.given.labelY / cy - 1e-9)),
      dots: namedOf(fns).filter(function (p) { return p.x === 0; }).map(function (p) { return r6(p.y); }) });
    var isLabel = function (s) { return s.type === 'text'; };
    shapes = axes.filter(function (s) { return !isLabel(s); });
    fns.forEach(function (Fn) { shapes = shapes.concat(fnShapes(Fn, G, win, C, 'gd-given')); });
    shapes = shapes.concat(axes.filter(isLabel));
    namedOf(fns).forEach(function (p) { shapes.push(circle(G.X(p.x), G.Y(p.y), 4.5, 'gd-given-pt gd-given-named')); });
    if (letter) shapes.push(text(G.x0 + 6, G.y0 + 12, letter, 'gd-letter', { anchor: 'start' }));
    var txt = letter ? [{ key: 'gd-given-option', params: { letter: letter, what: words || '' } }] : words ? [{ key: 'gd-given', params: { what: words } }] : [{ key: 'gd-given-plain' }];
    return { ok: true, model: 'given', letter: letter || null, width: G.width, height: r2(G.height), shapes: shapes, text: txt, labels: (words ? [words] : []).concat(letter ? [letter] : []), ticks: ticks,
      win: win, named: namedOf(fns), cell: { w: r2(cx), h: r2(cy) } };
  }
  function namedOf(fns) {
    var out = [];
    (fns || []).forEach(function (Fn) { (Fn.named || []).forEach(function (p) { if (!out.some(function (q) { return q.x === p.x && q.y === p.y; })) out.push({ x: p.x, y: p.y }); }); });
    return out;
  }
  // A table a problem gives in its words ("Plot the points in the table x: 1, −1, −3; y: 4, 4, −2.", "A table shows
  // x = 3, y = 4 and x = 6, y = 16"), read from the words alone (step Q1): { heads, rows }, every number as it is written
  // in the problem, never worked out; null when the words name no table, or its rows are not of one length. The words are
  // the English ones (the numbers are the same in every language). A two-way table told in sentences is not one of these.
  var TT_NUM = '[\u2212\u2013-]?\\s*\\d+(?:\\.\\d+)?(?:\\/\\d+)?';
  function tableIn(text) {
    var s = String(text == null ? '' : text), heads = [], rows = [], m, re;
    if (!/\btable\b/i.test(s)) return null;
    var val = function (v) { return String(v).replace(/\s+/g, '').replace(/^[\u2013-]/, MINUS); };
    re = new RegExp('(?:^|[^A-Za-z0-9])([a-z](?:\\s*\\(\\s*[a-z]\\s*\\))?)\\s*:\\s*(' + TT_NUM + '(?:\\s*,\\s*' + TT_NUM + ')+)', 'g');
    while ((m = re.exec(s))) { heads.push(m[1].replace(/\s+/g, '')); rows.push(m[2].split(',').map(val)); }
    if (!rows.length) {
      re = new RegExp('(?:^|[^A-Za-z0-9])([a-z])\\s*=\\s*(' + TT_NUM + ')\\s*,\\s*([a-z])\\s*=\\s*(' + TT_NUM + ')', 'g');
      while ((m = re.exec(s))) {
        if (!heads.length) { heads = [m[1], m[3]]; rows = [[], []]; }
        if (m[1] !== heads[0] || m[3] !== heads[1]) return null;
        rows[0].push(val(m[2])); rows[1].push(val(m[4]));
      }
    }
    if (rows.length < 2 || rows[0].length < 2 || rows.some(function (r) { return r.length !== rows[0].length; })) return null;
    return { heads: heads, rows: rows };
  }
  // ... and its picture: the same table givenTable draws, with the names and the numbers as the problem writes them
  function textTable(T, opts) {
    var cfg = configOf(opts);
    if (!T || !T.rows || T.rows.length < 2) return refuse('givenTable', 'shape');
    var W = Math.max(cfg.minWidth, Math.min(gcfg(opts).maxWidth || cfg.visuals.maxWidth, opts && opts.width ? Math.floor(opts.width) : cfg.width));
    return givenTable({ heads: T.heads, rows: T.rows }, W, T.heads.map(function (n, i) { return n + ': ' + T.rows[i].join(', '); }).join('; '));
  }
  function givenTable(tb, W, words) {
    if (!tb.rows) tb = { heads: ['x'].concat(tb.names.map(function (n) { return n + '(x)'; })), rows: [tb.xs.map(fmt)].concat(tb.names.map(function (n) { return tb.cols[n].map(fmt); })) };
    var cols = tb.rows[0].length + 1, rows = tb.rows.length, cw = Math.min(56, Math.floor((W - 2 * PAD) / cols)), rh = 26, shapes = [], labels = [], x0 = PAD, y0 = PAD, r, c;
    shapes.push(rect(x0, y0, cw * cols, rh * rows, 'vz-table'));
    shapes.push(rect(x0, y0, cw, rh * rows, 'vz-table__head'));
    for (r = 1; r < rows; r++) shapes.push(line(x0, y0 + r * rh, x0 + cw * cols, y0 + r * rh, 'vz-table__rule'));
    for (c = 1; c < cols; c++) shapes.push(line(x0 + c * cw, y0, x0 + c * cw, y0 + rh * rows, 'vz-table__rule'));
    var cells = tb.rows.map(function (row, i) { return [tb.heads[i]].concat(row); });
    cells.forEach(function (row, ri) { row.forEach(function (v, ci) { labels.push(v); shapes.push(text(x0 + ci * cw + cw / 2, y0 + ri * rh + rh / 2, v, ci === 0 ? 'vz-table__h' : 'vz-table__cell')); }); });
    if (words) labels.push(words);
    return { ok: true, model: 'givenTable', width: Math.max(cw * cols + 2 * PAD, 120), height: rh * rows + 2 * PAD, shapes: shapes, text: words ? [{ key: 'gd-given-table', params: { what: words } }] : [{ key: 'gd-given-plain' }], labels: labels, ticks: [] };
  }
  // the pictures of what a read, compare, choose or cross problem gives (P.graph.draw); opts.words: { main, options:
  // { A: … } } in the page's language, the problem's own description; opts.skipFns: the graphs are on the grid already;
  // opts.maxHeight: the tallest the problem's own graph may be, in px (left out: the config's)
  function givenScenes(P, opts) {
    var C = gcfg(opts), cfg = configOf(opts), out = [];
    if (!P || !P.ok || P.kind !== 'graph' || !P.graph || !P.graph.draw || !P.graph.draw.window) return out;
    var d = P.graph.draw, words = (opts && opts.words) || {}, W = Math.max(cfg.minWidth, Math.min(C.maxWidth || cfg.visuals.maxWidth, opts && opts.width ? Math.floor(opts.width) : cfg.width));
    var all = namedOf((d.fns || []).concat.apply([], (d.options || []).map(function (o) { return o.fns; })));
    if (d.fns && d.fns.length && !(opts && opts.skipFns)) out.push(givenGraph(d.fns, d.window, W, C, words.main || '', null, (opts && opts.maxHeight) || 0));
    if (d.table) out.push(givenTable(d.table, W, words.main || ''));
    (d.options || []).forEach(function (o) { out.push(givenGraph(o.fns, d.window, Math.min(W, C.given.optionWidth), C, (words.options || {})[o.letter] || '', o.letter, 0, all)); });
    return out;
  }

  // ------------------------------------------------------------------ worked examples (feel review 2.4)
  // A worked example's picture draws the example's own numbers, never the student's line (the example is already worked
  // out on its card, and the page runs the picture's words through the leak guard against the student's problems).
  // exampleModels(line, models): the models to try, in order, for an example's problem line. A product with parentheses
  // (k(a + b), (a + b)(c + d), (a + b)²) is an area model first, ax + b = c with a and c above 0 a tape first, then the
  // skill's own models (pictures.js names such as tiles pass through for the page to draw).
  function exampleModels(lineText, models) {
    var out = [], A = null, Tp = null;
    try { A = areaParse(lineText); } catch (e) { A = null; }
    if (A && A.kind !== 'factor') out.push('area');
    else {
      try { Tp = tapeParse(lineText); } catch (e2) { Tp = null; }
      if (Tp && !Tp.why && Tp.c > 0) out.push('tape');
    }
    (models || []).forEach(function (m) { if (typeof m === 'string' && out.indexOf(m) < 0) out.push(m); });
    return out;
  }
  // plotExample({ line, problem }): the points of a plotting example's last line (the card already shows them) on a grid
  // with square cells, each reached from (0, 0) by an arrow across ("right 2") and an arrow up or down ("down 6"). A
  // problem that names a point of its own (a point that moves) is refused: its arrows would start somewhere else.
  function plotExample(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.plotExample;
    if (W < cfg.minWidth) return refuse('plotExample', 'too-narrow');
    if (!vis || typeof vis.line !== 'string') return refuse('plotExample', 'shape');
    if (pointsIn(vis.problem || '').length) return refuse('plotExample', 'shape');
    var pts = pointsIn(vis.line), seen = {};
    if (!pts.length) return refuse('plotExample', 'shape');
    pts = pts.filter(function (p) { var k = p.x + ',' + p.y; if (seen[k]) return false; seen[k] = true; return true; });
    if (pts.length > C.maxPoints) return refuse('plotExample', 'too-many');
    for (var i = 0; i < pts.length; i++) {
      if (Math.round(pts[i].x) !== pts[i].x || Math.round(pts[i].y) !== pts[i].y || Math.abs(pts[i].x) > C.maxCoord || Math.abs(pts[i].y) > C.maxCoord) return refuse('plotExample', 'shape');
    }
    var xr = rangeAround(pts.map(function (p) { return p.x; }), C.minSpan), yr = rangeAround(pts.map(function (p) { return p.y; }), C.minSpan);
    // step R6: the grid reads as a grid: a number at every line along its left and bottom edges (outside the frame, so
    // they never sit on an arrow's label) and the axes' names. They are the grid's own numbers, not words of the scene.
    var mL = 20, mB = 16;
    var cell = Math.min(C.cell, (W - 2 * PAD - mL) / (xr[1] - xr[0]), C.maxHeight / (yr[1] - yr[0])), gw = cell * (xr[1] - xr[0]), gh = cell * (yr[1] - yr[0]);
    var x0 = PAD + mL + Math.max(0, (W - 2 * PAD - mL - gw) / 2), y0 = PAD, g = grid(x0, y0, gw, gh, xr, yr), shapes = [], txt = [{ key: 'vz-plot' }];
    axes(shapes, g, x0, y0, gw, gh, xr, yr);
    for (var tx = Math.ceil(xr[0]); tx <= xr[1]; tx++) shapes.push(text(g.X(tx), y0 + gh + 10, fmt(tx), 'vz-tick__label'));
    // (the stylesheet centres these labels on their point: each is placed by its middle)
    for (var ty = Math.ceil(yr[0]); ty <= yr[1]; ty++) shapes.push(text(x0 - 11, g.Y(ty), fmt(ty), 'vz-tick__label'));
    shapes.push(text(x0 + gw - 9, g.Y(0) - 9, 'x', 'vz-axis__name'));
    shapes.push(text(g.X(0) + 9, y0 + 9, 'y', 'vz-axis__name'));
    pts.forEach(function (p) {
      if (p.x === 0 && p.y === 0) { txt.push({ key: 'vz-plot-origin' }); return; }
      txt.push({ key: 'vz-plot-point', params: { x: p.xs, y: p.ys } });
      if (p.x !== 0) {
        shapes = shapes.concat(arrow(g.X(0), g.Y(0), g.X(p.x), g.Y(0), 'vz-step'));
        // the label on the side of the axis away from the move up or down
        shapes.push(text(g.X(p.x / 2), g.Y(0) + (p.y > 0 ? 12 : -10), String(Math.abs(p.x)), 'vz-step__label', { key: p.x > 0 ? 'vz-plot-lab-right' : 'vz-plot-lab-left' }));
        txt.push({ key: p.x > 0 ? 'vz-plot-go-right' : 'vz-plot-go-left', params: { n: String(Math.abs(p.x)) } });
      }
      if (p.y !== 0) {
        shapes = shapes.concat(arrow(g.X(p.x), g.Y(0), g.X(p.x), g.Y(p.y), 'vz-step'));
        // beside the arrow, away from the y axis (the other side when the panel ends there); about 40 px each way of its
        // middle (step R6: "down 6" ran over the panel's right edge; the room is counted for the longest words)
        var vx = g.X(p.x) + (p.x < 0 ? -44 : 44);
        if (vx + 40 > W - PAD || vx - 40 < PAD) vx = g.X(p.x) + (p.x < 0 ? 44 : -44);
        shapes.push(text(vx, g.Y(p.y / 2), String(Math.abs(p.y)), 'vz-step__label', { key: p.y > 0 ? 'vz-plot-lab-up' : 'vz-plot-lab-down' }));
        txt.push({ key: p.y > 0 ? 'vz-plot-go-up' : 'vz-plot-go-down', params: { n: String(Math.abs(p.y)) } });
      }
    });
    pts.forEach(function (p) {
      shapes.push(circle(g.X(p.x), g.Y(p.y), 4.5, 'vz-point', { label: '(' + p.xs + ', ' + p.ys + ')' }));
      // each point's own label past its arrow; (0, 0) only a dot where the axes cross (its words say so), clear of the labels
      if (p.x !== 0 || p.y !== 0) shapes.push(text(g.X(p.x), g.Y(p.y) + (p.y < 0 ? 14 : -12), '(' + p.xs + ', ' + p.ys + ')', 'vz-point__label'));
    });
    return { ok: true, model: 'plotExample', width: W, height: y0 + gh + mB + PAD, shapes: shapes, text: txt, labels: [], points: pts.map(function (p) { return { x: p.x, y: p.y }; }) };
  }

  // ------------------------------------------------------------------ the later units (December 2026 review, 2.5)
  // Seven more pictures for the units that had none, each drawn from the line as written with a blank box or "?" for
  // every value that would be worked out (never a sum, a product, a slope, a corner, a median or the next line):
  //   twoTables      a system: one small table per equation, every cell blank
  //   timesChain     an exponential a(b)^n: the start as written, then an arrow "× b" to a blank box, n times
  //   slopeTriangle  (y2 − y1)/(x2 − x1) as written: a right triangle with no grid, no ticks, no scale, always leaning up
  //   squareTiles    x² + bx: the x² tile, the x-term as two strips of the same size, a blank corner
  //   fractionStrips proper fractions a/b: one strip each, b equal parts, a shaded; no strip for the result
  //   percentBar     p% of n, or a decimal times n: the whole as written over a bar of that part, its amount blank
  //   numberCards    a list of numbers: one card each, in the order written (the page lets the student swap them)
  var SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  function plainOf(s) { return String(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (m) { return '^' + m.split('').map(function (c) { return SUP[c]; }).join(''); }).replace(/[−–]/g, '-'); }
  function qBox(x, y, w, h) { return [rect(x, y, w, h, 'vz-cell vz-cell--blank'), text(x + w / 2, y + h / 2, '?', 'vz-cell__q')]; }

  // a system: two equations joined by "and", a comma or a semicolon, with two letters in all
  function systemIn(lineText) {
    var s = String(lineText).replace(/^[^:=]*:\s*/, ''), parts = s.split(/\s+and\s+|\s*[,;]\s*/), eqs = [], letters = {};
    if (parts.length !== 2) return null;
    for (var i = 0; i < 2; i++) {
      var T = S.terms(parts[i]);
      if (!T.ok || T.sides.length !== 2 || T.ops[0] !== '=') return null;
      eqs.push(pretty(parts[i].trim()));
      T.variables.forEach(function (v) { letters[v] = true; });
    }
    var vars = Object.keys(letters).sort();
    return vars.length === 2 ? { eqs: eqs, vars: vars } : null;
  }
  function twoTables(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.twoTables;
    if (W < cfg.minWidth) return refuse('twoTables', 'too-narrow');
    var Y = systemIn(vis.line);
    if (!Y) return refuse('twoTables', 'shape');
    var rowH = 24, colW = 44, tW = 2 * colW, capH = 24, tH = rowH * (C.rows + 1), blockH = capH + tH;
    var eqW = Math.max.apply(null, Y.eqs.map(function (e) { return textWidth(e, 14); })), boxW = Math.max(tW, eqW + 8);
    if (boxW > W - 2 * PAD) return refuse('twoTables', 'too-narrow');
    var side = 2 * boxW + 3 * PAD <= W, shapes = [];
    Y.eqs.forEach(function (eq, k) {
      var bx = side ? PAD + k * (boxW + PAD) : PAD, by = side ? PAD : PAD + k * (blockH + PAD), tx = bx + (boxW - tW) / 2, ty = by + capH;
      shapes.push(text(bx + boxW / 2, by + capH / 2, eq, 'vz-table__h'));
      shapes.push(rect(tx, ty, tW, tH, 'vz-table'));
      shapes.push(rect(tx, ty, tW, rowH, 'vz-table__head'));
      shapes.push(line(tx + colW, ty, tx + colW, ty + tH, 'vz-table__rule'));
      shapes.push(text(tx + colW / 2, ty + rowH / 2, Y.vars[0], 'vz-table__h'));
      shapes.push(text(tx + colW * 1.5, ty + rowH / 2, Y.vars[1], 'vz-table__h'));
      for (var i = 0; i < C.rows; i++) {
        var y = ty + rowH * (i + 1);
        shapes.push(line(tx, y, tx + tW, y, 'vz-table__rule'));
        shapes.push(text(tx + colW / 2, y + rowH / 2, '?', 'vz-cell__q'));
        shapes.push(text(tx + colW * 1.5, y + rowH / 2, '?', 'vz-cell__q'));
      }
    });
    var txt = [{ key: 'vz-tables' }].concat(Y.eqs.map(function (e) { return { key: 'vz-tables-one', params: { eq: e, x: Y.vars[0], y: Y.vars[1] } }; })).concat([{ key: 'vz-tables-blank' }]);
    return { ok: true, model: 'twoTables', width: W, height: (side ? blockH : 2 * blockH + PAD) + 2 * PAD, shapes: shapes, text: txt,
      labels: Y.eqs.concat(Y.vars), equations: Y.eqs.slice(), vars: Y.vars.slice() };
  }

  // an exponential as written: a(b)^n, a·b^n, "y = ..." / "f(x) = ..." / "a_n = ..." in front, "= c" after. From an
  // Evaluate problem drawn as written (vis.problem.evaluate, the line is its body), a letter exponent takes the value
  // the problem gives; an exponent with arithmetic in it, (n − 1), stays a chain that goes on ("…"): counting its
  // arrows would be the first step of the work.
  function chainIn(vis) {
    var Pr = vis.problem, src = vis.line, given = null;
    if (Pr && Pr.evaluate && Pr.body && S.normalize(vis.line).replace(/\s+/g, '') === S.normalize(Pr.body).replace(/\s+/g, '')) { src = Pr.evaluate.expression; given = Pr.evaluate; }
    var s = plainOf(S.normalize(src)).replace(/\s+/g, '').replace(/·|×/g, '*');
    s = s.replace(/^(?:[a-z](?:_[a-z0-9]+)?(?:\([a-z]\))?)=(?=.*\^)/i, '');
    var B = '-?\\d+(?:\\.\\d+)?(?:\\/\\d+)?', N = '-?\\d+(?:\\.\\d+)?';
    var m = new RegExp('^(' + N + ')\\*?(?:\\((' + B + ')\\)|(\\d+(?:\\.\\d+)?))\\^(\\d+|[a-z]|\\([a-z0-9+\\-]+\\))(?:=(' + N + '))?$', 'i').exec(s);
    if (!m) return null;
    var base = m[2] != null ? m[2] : m[3], ex = m[4], e = null;
    if (/^\d+$/.test(ex)) e = Number(ex);
    else if (/^[a-z]$/i.test(ex) && given && given.variable === ex && Math.round(given.value) === given.value && given.value >= 0) e = given.value;
    if (e === 0) return null;
    var bText = pretty(base), bShown = /^-|\//.test(base) ? '(' + bText + ')' : bText;
    return { a: pretty(m[1]), b: bShown, steps: e, end: m[5] != null ? pretty(m[5]) : null };
  }
  function timesChain(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.timesChain;
    if (W < cfg.minWidth) return refuse('timesChain', 'too-narrow');
    var K = chainIn(vis);
    if (!K) return refuse('timesChain', 'shape');
    var exact = K.steps != null && K.steps <= C.maxSteps, n = exact ? K.steps : C.steps, more = !exact;
    var step = '× ' + K.b, boxH = 38, gap = Math.max(44, textWidth(step, 13) + 14), qW = 36, aW = Math.max(40, textWidth(K.a, FONT) + 16);
    var units = [];
    for (var i = 0; i < n; i++) units.push({ kind: 'q', w: qW });
    if (more) units.push({ kind: 'dots', w: 26 });
    if (K.end) units.push({ kind: 'end', w: Math.max(40, textWidth(K.end, FONT) + 16) });
    var shapes = [], rowH = boxH + 34, x = PAD, y = PAD + 18;
    shapes.push(rect(x, y, aW, boxH, 'vz-io', { role: 'in' }), text(x + aW / 2, y + boxH / 2, K.a, 'vz-io__label'));
    x += aW;
    units.forEach(function (u) {
      var arrowed = u.kind !== 'dots';
      if (x + (arrowed ? gap : 6) + u.w > W - PAD) { x = PAD; y += rowH; }
      if (arrowed) {
        shapes = shapes.concat(arrow(x + 2, y + boxH / 2, x + gap - 2, y + boxH / 2, 'vz-arrow'));
        if (u.kind === 'q' || !more) shapes.push(text(x + gap / 2, y - 9, step, 'vz-step__label'));
        x += gap;
      } else x += 6;
      if (u.kind === 'q') shapes = shapes.concat(qBox(x, y, u.w, boxH));
      else if (u.kind === 'dots') shapes.push(text(x + u.w / 2, y + boxH / 2, '…', 'vz-cell__q'));
      else shapes.push(rect(x, y, u.w, boxH, 'vz-io vz-io--out'), text(x + u.w / 2, y + boxH / 2, K.end, 'vz-io__label'));
      x += u.w;
    });
    var txt = [{ key: 'vz-chain', params: { a: K.a } }, { key: 'vz-chain-step', params: { b: K.b } }];
    txt.push(more ? { key: 'vz-chain-more' } : { key: 'vz-chain-count', params: { n: n } });
    if (K.end) txt.push({ key: 'vz-chain-end', params: { c: K.end } });
    return { ok: true, model: 'timesChain', width: W, height: y + boxH + PAD, shapes: shapes, text: txt,
      labels: [K.a, step].concat(K.end ? [K.end] : []).concat(more ? ['…'] : []), start: K.a, factor: K.b, arrows: exact ? n : null, end: K.end };
  }

  // a slope: (y2 − y1)/(x2 − x1) as written. The legs carry the two differences; the triangle is a sketch with two-way
  // arrows on its legs, since working out either difference would be the work. Never to scale, never a grid or a tick,
  // and it always leans the same way: which way two points go is the sign of the slope, part of the answer (the same
  // reason the December 2026 review leaves a scatter plot on "Find r" to the owner), so two points alone get no triangle.
  function slopeIn(lineText) {
    var s = plainOf(lineText).replace(/\s+/g, ''), N = '(-?\\d+(?:\\.\\d+)?)';
    var m = new RegExp('^\\(' + N + '-' + N + '\\)/\\(' + N + '-' + N + '\\)$').exec(s);
    return m ? { dy: pretty(m[1]) + ' ' + MINUS + ' ' + pretty(m[2]), dx: pretty(m[3]) + ' ' + MINUS + ' ' + pretty(m[4]) } : null;
  }
  function slopeTriangle(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg);
    if (W < cfg.minWidth) return refuse('slopeTriangle', 'too-narrow');
    var Q = slopeIn(vis.line);
    if (!Q) return refuse('slopeTriangle', 'shape');
    var legY = Q.dy, legX = Q.dx;
    var room = Math.max(40, textWidth(legY, 13) + 16), tw = Math.min(230, W - 2 * PAD - room - 10), th = Math.round(tw * 0.55);
    if (tw < 90) return refuse('slopeTriangle', 'too-narrow');
    var x0 = PAD + 10, x1 = x0 + tw, yt = PAD + 22, yb = yt + th, shapes = [];
    // the corners: the slanted side from the lower left to the upper right; the right angle under the higher end
    var A = [x0, yb], Bp = [x1, yt], Cn = [x1, yb];
    shapes.push(poly([A, Bp, Cn], 'vz-tri'));
    shapes.push(line(A[0], A[1], Bp[0], Bp[1], 'vz-tri__slant'));
    var vx = Cn[0], up = [vx, yt + 4], dn = [vx, yb - 4];
    shapes = shapes.concat(arrow(vx, (yt + yb) / 2, up[0], up[1], 'vz-step'), arrow(vx, (yt + yb) / 2, dn[0], dn[1], 'vz-step'));
    shapes = shapes.concat(arrow((x0 + x1) / 2, yb, x0 + 4, yb, 'vz-step'), arrow((x0 + x1) / 2, yb, x1 - 4, yb, 'vz-step'));
    shapes.push(rect(Cn[0] - 10, yb - 10, 10, 10, 'vz-tri__corner'));
    // centered to the right of the leg (the label's class centers its text, so an anchor of 'start' would put it on the line)
    shapes.push(text(vx + 8 + textWidth(legY, 13) / 2, (yt + yb) / 2, legY, 'vz-step__label'));
    shapes.push(text((x0 + x1) / 2, yb + 16, legX, 'vz-step__label'));
    // the slope itself: blank, beside the middle of the slanted side, on the side away from the right angle
    shapes.push(text((A[0] + Bp[0]) / 2 - 12, (A[1] + Bp[1]) / 2 - 12, '?', 'vz-cell__q'));
    var txt = [{ key: 'vz-slope' }, { key: 'vz-slope-legs', params: { dy: Q.dy, dx: Q.dx } }, { key: 'vz-slope-slant' }];
    return { ok: true, model: 'slopeTriangle', width: W, height: yb + 26 + PAD, shapes: shapes, text: txt, labels: [Q.dy, Q.dx], kind: 'differences', part: Q.dy, expr: Q.dx };
  }

  // completing the square: a side holding x² (coefficient 1) and one x-term with a whole number, no parentheses.
  // The strips have the same size whatever b is: their size would be b ÷ 2, which is the work.
  function squareIn(lineText) {
    var T = S.terms(lineText);
    if (!T.ok) return null;
    for (var i = 0; i < T.sides.length; i++) {
      var side = T.sides[i], L = likesOf(side);
      if (side.groups.length || L.other || !L.x2 || !L.x) continue;
      var x2 = side.terms.filter(function (tm) { return tm.power === 2; }), x1 = side.terms.filter(function (tm) { return tm.power === 1; });
      if (x2.length !== 1 || x1.length !== 1 || L.x2.n !== 1 || L.x2.d !== 1 || L.x.d !== 1 || L.x.n === 0) continue;
      return { b: L.x.n, bLabel: termLabel(x1[0]) };
    }
    return null;
  }
  function squareTiles(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg);
    if (W < cfg.minWidth) return refuse('squareTiles', 'too-narrow');
    var Q = squareIn(vis.line);
    if (!Q) return refuse('squareTiles', 'shape');
    var side = Math.min(120, Math.floor((W - 2 * PAD - 24) / 1.45)), k = Math.round(side * 0.42), ox = PAD + 22, oy = PAD + 20, shapes = [], take = Q.b < 0;
    function tile(x, y, w, h, kind, label) {
      return { type: 'group', cls: 'vz-chip pic-k-' + kind + (take && kind === 'x' ? ' vz-chip--neg' : ''), shapes: [rect(x, y, w, h, 'vz-chip__box')].concat(take && kind === 'x' ? [rect(x + 3, y + 3, w - 6, h - 6, 'vz-chip__hatch')] : []).concat([text(x + w / 2, y + h / 2, label, label === '?' ? 'vz-cell__q' : 'vz-chip__label')]) };
    }
    shapes.push(tile(ox, oy, side, side, 'x2', 'x²'));
    shapes.push(tile(ox + side, oy, k, side, 'x', '?'));
    shapes.push(tile(ox, oy + side, side, k, 'x', '?'));
    shapes = shapes.concat(qBox(ox + side, oy + side, k, k));
    shapes.push(text(ox + side / 2, oy - 10, 'x', 'vz-axis__name'), text(ox + side + k / 2, oy - 10, '?', 'vz-cell__q'));
    shapes.push(text(ox - 12, oy + side / 2, 'x', 'vz-axis__name'), text(ox - 12, oy + side + k / 2, '?', 'vz-cell__q'));
    return { ok: true, model: 'squareTiles', width: W, height: oy + side + k + PAD, shapes: shapes,
      text: [{ key: take ? 'vz-square-take' : 'vz-square', params: { bx: Q.bLabel } }, { key: 'vz-square-sides' }, { key: 'vz-square-corner' }],
      labels: ['x²', 'x', 'x'], part: Q.bLabel, b: Q.b };
  }

  // two or three proper fractions a/b joined by +, −, ·, ×, * or ÷ (parentheses around them allowed): one strip each
  function fractionsIn(lineText) {
    var s = String(lineText).replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/[()]/g, '');
    if (!/^\d+\/\d+(?:[-+·×*÷]\d+\/\d+){1,2}$/.test(s)) return null;
    var out = [], re = /(\d+)\/(\d+)/g, m;
    while ((m = re.exec(s))) out.push({ a: Number(m[1]), b: Number(m[2]), label: m[1] + '/' + m[2] });
    return out;
  }
  function fractionStrips(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.fractionStrips;
    if (W < cfg.minWidth) return refuse('fractionStrips', 'too-narrow');
    var F = fractionsIn(vis.line);
    if (!F) return refuse('fractionStrips', 'shape');
    if (F.some(function (f) { return f.a < 1 || f.b < 2 || f.a > f.b; })) return refuse('fractionStrips', 'shape');
    if (F.some(function (f) { return f.b > C.maxParts; })) return refuse('fractionStrips', 'too-many');
    var labW = Math.max.apply(null, F.map(function (f) { return textWidth(f.label, FONT); })) + 12, x0 = PAD + labW, barW = W - x0 - PAD, rowH = 30, gap = 12, shapes = [];
    if (barW / Math.max.apply(null, F.map(function (f) { return f.b; })) < 12) return refuse('fractionStrips', 'too-narrow');
    F.forEach(function (f, i) {
      var y = PAD + i * (rowH + gap), cw = barW / f.b;
      shapes.push(text(PAD + labW / 2 - 4, y + rowH / 2, f.label, 'vz-chip__label'));
      for (var c = 0; c < f.b; c++) {
        var cx = x0 + c * cw;
        if (c < f.a) shapes.push({ type: 'group', cls: 'vz-strip vz-strip--on', shapes: [rect(cx, y, cw, rowH, 'vz-strip__on'), line(cx + 3, y + rowH - 3, cx + cw - 3, y + 3, 'vz-strip__mark')] });
        else shapes.push(rect(cx, y, cw, rowH, 'vz-strip__off'));
      }
    });
    return { ok: true, model: 'fractionStrips', width: W, height: PAD + F.length * (rowH + gap) - gap + PAD, shapes: shapes,
      text: [{ key: 'vz-strips', params: { expr: pretty(String(vis.line).trim()) } }].concat(F.map(function (f) { return { key: 'vz-strip', params: { f: f.label, a: f.a, b: f.b } }; })),
      labels: F.map(function (f) { return f.label; }), fractions: F.map(function (f) { return f.label; }), expr: pretty(String(vis.line).trim()) };
  }

  // a part of a whole as written: "30% of 80", or a decimal times a whole number in either order ("0.15 · 80",
  // "40 · 1.5"). The top bar is the whole; the bottom bar is that part of it, its amount blank.
  function percentIn(lineText) {
    var s = String(lineText).replace(/[−–]/g, '-').replace(/\s+/g, ' ').trim(), N = '(\\d+(?:\\.\\d+)?)';
    var m = new RegExp('^' + N + ' ?% ?(?:of|de|·|\\*|×) ?' + N + '$', 'i').exec(s);
    if (m) return { m: Number(m[1]) / 100, mLabel: m[1] + '%', w: m[2] };
    m = new RegExp('^' + N + ' ?(?:·|\\*|×) ?' + N + '$').exec(s);
    if (!m) return null;
    var d1 = /\./.test(m[1]), d2 = /\./.test(m[2]);
    if (d1 === d2) return null;
    return d1 ? { m: Number(m[1]), mLabel: m[1], w: m[2] } : { m: Number(m[2]), mLabel: m[2], w: m[1] };
  }
  function percentBar(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.percentBar;
    if (W < cfg.minWidth) return refuse('percentBar', 'too-narrow');
    var Q = percentIn(vis.line);
    if (!Q || !(Q.m > 0)) return refuse('percentBar', 'shape');
    if (Q.m > C.maxTimes) return refuse('percentBar', 'too-many');
    var labW = textWidth(Q.mLabel, 13) + 14, x0 = PAD + labW, barW = W - x0 - PAD, unit = barW / Math.max(1, Q.m), barH = 34, y1 = PAD, y2 = y1 + barH + 14, shapes = [];
    shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-plain', shapes: [rect(x0, y1, unit, barH, 'vz-tape__cell'), text(x0 + unit / 2, y1 + barH / 2, Q.w, 'vz-tape__label')] });
    shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-x', shapes: qBox(x0, y2, Q.m * unit, barH) });
    shapes.push(line(x0 + unit, y1, x0 + unit, y2 + barH + 6, 'vz-tape__same'));
    shapes.push(text(PAD + labW / 2 - 4, y2 + barH / 2, Q.mLabel, 'vz-step__label'));
    return { ok: true, model: 'percentBar', width: W, height: y2 + barH + 6 + PAD, shapes: shapes,
      text: [{ key: 'vz-bar' }, { key: 'vz-bar-whole', params: { w: Q.w } }, { key: 'vz-bar-part', params: { m: Q.mLabel } }],
      labels: [Q.w, Q.mLabel], whole: Q.w, part: Q.mLabel };
  }

  // a list of numbers as written ("20, 2, 5, 16, 13", "lower half: 2, 4, 9"): one card each, in the order written.
  // Nothing is sorted, counted or marked: putting them in order is the student's own work (the page's cards swap).
  function cardsIn(lineText) {
    var s = String(lineText).replace(/[−–]/g, '-'), body = s.indexOf(':') >= 0 ? s.slice(s.lastIndexOf(':') + 1) : s;
    body = body.replace(/\.\s*$/, '');
    if (/[a-zA-Z=]/.test(body)) return null;
    var parts = body.split(/\s*,\s*/).map(function (p) { return p.trim(); }).filter(function (p) { return p; });
    if (parts.length < 3 || !parts.every(function (p) { return /^-?\d+(\.\d+)?$/.test(p); })) return null;
    return parts.map(function (p) { return pretty(p); });
  }
  function numberCards(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), C = cfg.visuals.numberCards;
    if (W < cfg.minWidth) return refuse('numberCards', 'too-narrow');
    var cards = cardsIn(vis.line);
    if (!cards) return refuse('numberCards', 'shape');
    if (cards.length > C.maxCards) return refuse('numberCards', 'too-many');
    var shapes = [], h = 40, gap = 8, x = PAD, y = PAD;
    cards.forEach(function (c) {
      var w = Math.max(36, textWidth(c, FONT) + 16);
      if (x > PAD && x + w > W - PAD) { x = PAD; y += h + gap; }
      shapes.push({ type: 'group', cls: 'vz-card', shapes: [rect(x, y, w, h, 'vz-card__box'), text(x + w / 2, y + h / 2, c, 'vz-chip__label')] });
      x += w + gap;
    });
    return { ok: true, model: 'numberCards', width: W, height: y + h + PAD, shapes: shapes,
      text: [{ key: 'vz-cards', params: { n: cards.length, items: cards.join(', ') } }], labels: cards.slice(), cards: cards.slice() };
  }

  // ------------------------------------------------------------------ scene, texts, draw
  var SCENES = { balance: balance, area: area, tape: tape, machine: machine, tableGraph: tableGraph, parabola: parabola, dataPlot: dataPlot, contrast: contrast,
    twoTables: twoTables, timesChain: timesChain, slopeTriangle: slopeTriangle, squareTiles: squareTiles, fractionStrips: fractionStrips, percentBar: percentBar, numberCards: numberCards };
  function scene(vis, opts) {
    if (!vis || typeof vis.line !== 'string' || !SCENES[vis.model]) return refuse(vis && vis.model, 'shape');
    // a graph problem (extension 6, Part 4): its picture is the grid the page adds next, never one of these
    if (vis.problem && vis.problem.kind === 'graph') return refuse(vis.model, 'shape');
    // a picture of a data problem's own data that would show the value asked (a dot plot on a median problem, the points
    // of a "Find r" problem): it waits until the work checks out (opts.done; never asked before then), as the plot under
    // the problem does (dataScene). A worked example's own problem (opts.example) shows its answer by design.
    var o = opts || {}, plot = MODEL_PLOT[vis.model];
    if (plot && !o.done && !o.example && (dataWaits(vis.problem, plot, configOf(o)) || dataWaits(o.asks, plot, configOf(o)) || dataWaits(o.problem, plot, configOf(o)))) return refuse(vis.model, 'waits');
    try { return SCENES[vis.model](vis, opts || {}); } catch (e) { return refuse(vis.model, 'shape'); }
  }
  // every word a scene can show: its text items filled by say(key, params) (or the raw keys and params when no say
  // is given), and every label drawn in the SVG
  function texts(sc, say) {
    if (!sc) return [];
    var out = [];
    (sc.text || []).forEach(function (it) { out.push(typeof say === 'function' ? say(it.key, it.params || {}) : it.key + ' ' + JSON.stringify(it.params || {})); });
    function walk(list) { (list || []).forEach(function (s) { if (s.type === 'text') out.push(s.key && typeof say === 'function' ? say(s.key, {}) + ' ' + s.text : s.text); if (s.shapes) walk(s.shapes); }); }
    walk(sc.shapes);
    (sc.frames || []).forEach(function (f) { walk(f.shapes); });   // the contrast scene draws its chips frame by frame
    return out;
  }
  function words(sc, say) { return (sc && sc.text || []).map(function (it) { return say(it.key, it.params || {}); }).join(' '); }
  // the pieces of the student's own line a scene repeats (its labels, the part, rule or expression it names): a leak
  // guard strips them from the words first, so repeating what the student wrote never counts as giving an answer away
  function shown(sc) {
    var out = [];
    ['part', 'rule', 'expr', 'inLabel'].forEach(function (k) { if (sc && typeof sc[k] === 'string' && sc[k]) out.push(sc[k]); });
    (sc && sc.labels || []).forEach(function (l) { if (l && l !== '?') out.push(String(l)); });
    out.sort(function (a, b) { return b.length - a.length; });
    return out;
  }
  // every word of a scene with the student's own pieces taken out: what a leak guard should read
  function leakTexts(sc, say) {
    var pieces = shown(sc);
    return texts(sc, say).map(function (w) {
      var out = String(w);
      pieces.forEach(function (pc) { out = out.split(pc).join(' '); });
      return out;
    });
  }
  function el(doc, tag, attrs, parent) {
    var e = doc.createElementNS(SVG_NS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] != null) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  function paint(doc, parent, s, speak) {
    if (s.type === 'group') {
      var g = el(doc, 'g', { 'class': s.cls, 'data-term': s.termId || null }, parent);
      s.shapes.forEach(function (c) { paint(doc, g, c, speak); });
    } else if (s.type === 'rect') el(doc, 'rect', { 'class': s.cls, x: s.x, y: s.y, width: s.w, height: s.h, rx: 3 }, parent);
    else if (s.type === 'line') el(doc, 'line', { 'class': s.cls, x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }, parent);
    else if (s.type === 'clipLine') {
      // the line through two points, cut to the grid box
      var b = s.box, pts = clipTo(s, b);
      if (pts) el(doc, 'line', { 'class': s.cls, x1: pts[0], y1: pts[1], x2: pts[2], y2: pts[3] }, parent);
    } else if (s.type === 'circle') el(doc, 'circle', { 'class': s.cls, cx: s.x, cy: s.y, r: s.r, 'data-value': s.value || null, 'data-mark': s.mark || null }, parent);
    else if (s.type === 'polygon') el(doc, 'polygon', { 'class': s.cls, points: s.points.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') }, parent);
    else if (s.type === 'path') el(doc, 'path', { 'class': s.cls, d: s.points.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join('') + (s.closed ? 'Z' : '') }, parent);
    else if (s.type === 'text') {
      // a grid mark's label (extension 6, Part 4): its word in the page's language (s.key), then its numbers
      var t = el(doc, 'text', { 'class': s.cls, x: s.x, y: s.y, 'text-anchor': s.anchor || null }, parent);
      t.textContent = s.key && typeof speak === 'function' ? speak(s.key, {}) + (s.text ? ' ' + s.text : '') : s.text;
    }
  }
  function clipTo(s, b) {
    // Liang–Barsky, the segment from (x1, y1) to (x2, y2) cut to the box
    var t0 = 0, t1 = 1, dx = s.x2 - s.x1, dy = s.y2 - s.y1, p = [-dx, dx, -dy, dy], q = [s.x1 - b.x, b.x + b.w - s.x1, s.y1 - b.y, b.y + b.h - s.y1];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return null; continue; }
      var t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
    }
    return [r2(s.x1 + t0 * dx), r2(s.y1 + t0 * dy), r2(s.x1 + t1 * dx), r2(s.y1 + t1 * dy)];
  }
  // draw(vis, doc, say, opts): an <svg role="img"> whose aria-label is the scene's words; null for a refusal
  // (callers show say(reason key) instead, or nothing). say(key, params) gives the words in the page's language.
  // vis may be a scene already (ok: true) or { model, line, focus, problem }.
  function draw(vis, doc, say, opts) {
    var sc = vis && vis.ok === true && vis.shapes ? vis : scene(vis, opts);
    if (!sc || !sc.ok || !doc || typeof doc.createElementNS !== 'function') return null;
    var speak = typeof say === 'function' ? say : function (k) { return k; };
    if (sc.model === 'contrast') return drawContrast(sc, doc, speak);
    var svg = el(doc, 'svg', { 'class': 'pic vz vz--' + sc.model, viewBox: '0 0 ' + sc.width + ' ' + sc.height, width: sc.width, height: sc.height, role: 'img', 'aria-label': words(sc, speak), focusable: 'false', 'data-model': sc.model });
    sc.shapes.forEach(function (s) { paint(doc, svg, s, speak); });
    return svg;
  }
  // the contrast scene: one outer SVG (a group) holding a frame per step, each its own <svg role="img"> with its own
  // words; the "Before" / "After" captions are drawn as text and hidden from the reader, whose words begin with them.
  // Nothing moves: the frames are still pictures, with or without reduced motion.
  function drawContrast(sc, doc, speak) {
    var svg = el(doc, 'svg', { 'class': 'pic vz vz--contrast', viewBox: '0 0 ' + sc.width + ' ' + sc.height, width: sc.width, height: sc.height, role: 'group', 'aria-label': speak('vz-contrast', {}), focusable: 'false', 'data-model': 'contrast', 'data-mode': sc.mode, 'data-cols': String(sc.cols) });
    sc.frames.forEach(function (f, i) {
      var cap = el(doc, 'text', { 'class': 'vz-frame__cap', x: f.x + 2, y: f.y + 12, 'aria-hidden': 'true' }, svg);
      cap.textContent = String(speak(f.caption, {})).replace(/\.$/, '');
      var inner = el(doc, 'svg', { 'class': 'vz-frame vz-frame--' + f.kind + (f.mode ? ' vz-frame--' + f.mode : ''), x: f.x, y: f.y + CAP_H, width: f.width, height: f.height, viewBox: '0 0 ' + f.width + ' ' + f.height,
        role: 'img', 'aria-label': words(f, speak), focusable: 'false', 'data-frame': String(i), 'data-tilt': String(f.tilt) }, svg);
      f.shapes.forEach(function (s) { paint(doc, inner, s); });
    });
    return svg;
  }
  // the first model in `list` that draws this line (and its scene); null when none does
  function first(list, line, opts) {
    for (var i = 0; i < (list || []).length; i++) {
      if (!SCENES[list[i]]) continue;
      var sc = scene({ model: list[i], line: line, problem: opts && opts.problem, focus: opts && opts.focus, part: opts && opts.part }, opts);
      if (sc.ok) return sc;
    }
    return null;
  }

  return {
    version: VERSION,
    models: MODELS.slice(),
    laterModels: MODELS.slice(MODELS.indexOf('twoTables')),   // the December 2026 review, proposal 2.5
    scene: scene,
    draw: draw,
    first: first,
    areaPart: areaPart,       // Step Q3: the group of the line before that a marked part came from
    hasNegative: hasNegative, // Step Q3: a minus in front of a term or a group, as written
    texts: texts,
    leakTexts: leakTexts,
    shown: shown,
    words: words,
    textKeys: TEXT_KEYS.slice(),
    contrastModes: CONTRAST_MODES.slice(),
    contrastChanged: contrastChanged,
    captionKey: function (model, sc) { return model === 'tape' && sc && sc.kind === 'take' ? 'vz-cap-tape-take' : 'vz-cap-' + model; },
    dataScene: dataScene,   // Part 4, item 13: the plot a data problem names
    exampleModels: exampleModels,   // feel review 2.4: a worked example's own picture
    plotExample: plotExample,
    found: found,   // "See what you found": one picture of the answer, after the engine finds the work finished

    config: function (opts) { return configOf(opts); },
    // the grid on the page (extension 6, Part 4)
    gridFrame: gridFrame,
    gridView: gridView,
    gridMove: gridMove,
    gridSnap: gridSnap,
    gridToggle: gridToggle,
    tableIn: tableIn, textTable: textTable,   // step Q1: a table given in a problem's words
    gridLine: gridLine,
    gridScene: gridScene,
    gridTyped: gridTyped,
    givenScenes: givenScenes,
    gridLabels: GRID_LABELS.slice(),
    gridTextKeys: GRID_TEXT_KEYS.slice()
  };
}));
