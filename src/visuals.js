/*
 * Algebra Step Checker: visual hints (small steps, part 1, section 3).
 *
 * Seven more pictures, all drawn by code from the math of one line (never typed in by hand), so a picture and the
 * symbols always agree:
 *   balance    a balance scale for an equation or inequality: one chip per term as written on each pan
 *   area       an area model for a product k(a + b), (a + b)(c + d), (a + b)² or a trinomial to factor
 *   tape       a tape diagram for ax + b = c (a copies of x and the number, over a bar of c)
 *   machine    a function machine: in, the rule as written, out "?"
 *   tableGraph a table linked to a graph: the points a line names, or a rule y = mx + b (its start and its step)
 *   parabola   a sketch of a quadratic: opens up or down, the y-intercept as written, nothing else labelled
 *   dataPlot   a dot plot of a list of numbers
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
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./pictures.js'), function () { return require('./pictures-config.js'); });
  else root.StepCheckVisuals = factory(root.StepCheck, root.StepCheckPictures, function () { return root.StepCheckPicturesConfig; });
}(typeof self !== 'undefined' ? self : this, function (S, P, getConfig) {
  'use strict';

  var VERSION = 1;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MINUS = '−';
  var MODELS = ['balance', 'area', 'tape', 'machine', 'tableGraph', 'parabola', 'dataPlot', 'contrast'];
  var CONTRAST_MODES = ['same-pan', 'both-pans', 'one-pan'];   // Algebra 1 plan, Part 2, item 4: the "same pan vs both pans" balance
  // every text key a scene can hold (all in src/strings.js, English and Spanish)
  var TEXT_KEYS = [
    'vz-balance', 'vz-pan-left', 'vz-pan-right', 'vz-pan-empty', 'vz-level', 'vz-heavier-left', 'vz-heavier-right', 'vz-outlined',
    'vz-area', 'vz-area-of', 'vz-area-rows', 'vz-area-cols', 'vz-area-blank', 'vz-area-factor', 'vz-area-corners', 'vz-area-middle',
    'vz-tape', 'vz-tape-top', 'vz-tape-top-x', 'vz-tape-bottom', 'vz-tape-bottom-take', 'vz-tape-same',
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
    'vz-hist', 'vz-hist-bar', 'vz-box', 'vz-box-values', 'vz-scatter', 'vz-scatter-points', 'vz-cap-dot', 'vz-cap-histogram', 'vz-cap-box', 'vz-cap-scatter'
  ];
  var WHY = { 'too-many': 'vz-why-too-many', 'too-narrow': 'vz-why-narrow', 'not-linear': 'vz-why-not-linear', 'negative-copies': 'vz-why-negative-copies', 'fraction': 'vz-why-fraction' };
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
      contrast: { autoShowPerVisit: 2, positiveOnly: true, minFrame: 230, gap: 16, examples: {} }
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
  function pretty(s) { return String(s).replace(/-/g, MINUS).replace(/\*/g, '·').replace(/\s+/g, ' ').replace(/\^2\b/g, '²').replace(/\^3\b/g, '³'); }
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
  function numVal(s) { var v = Number(String(s).replace(MINUS, '-')); return isFinite(v) ? v : null; }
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
  // One chip per term as written on each pan (a group in parentheses is one chip with the group as written). The beam
  // is level for "=", and tips toward the heavier side for an inequality. Nothing is added up.
  function balance(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg), T = S.terms(vis.line);
    if (W < cfg.minWidth) return refuse('balance', 'too-narrow');
    if (!T.ok || T.sides.length !== 2) return refuse('balance', 'shape');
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
  function areaParse(lineText) {
    var n = S.normalize(lineText), m;
    // (a + b)(c + d) and (a + b)^2 / (a + b)²
    m = /\(([^()]+)\)\s*\^?\s*(²|2)\b/.exec(n);
    if (m && !/\)\s*\(/.test(n)) { var g = sideTerms(m[1]); if (g) return { kind: 'square', rows: g, cols: g, part: pretty('(' + m[1] + ')²'), at: m.index }; }
    m = /\(([^()]+)\)\s*\(([^()]+)\)(?!\s*[\^²³])/.exec(n);
    if (m) { var r1 = sideTerms(m[1]), c1 = sideTerms(m[2]); if (r1 && c1) return { kind: 'product', rows: r1, cols: c1, part: pretty('(' + m[1] + ')(' + m[2] + ')'), at: m.index }; }
    // k(a + b), with k a number, a fraction, x, or a number times x (and a minus in front)
    m = /(^|[^a-z0-9)*])(-?\s*(?:\d+(?:\.\d+)?(?:\/\d+)?\s*)?x?)\s*\*?\s*\(([^()]+)\)(?!\s*[\^²³])/.exec(n);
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
    var A = areaParse(vis.line);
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
  // ax + b = c (either way round): a boxes of x and a box of b on the top bar, c on the bottom bar; with b taken away,
  // the x boxes on top and c with the b that was taken away underneath. a is 1 to maxCopies, whole; nothing is worked out.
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
  function tape(vis, opts) {
    var cfg = configOf(opts), W = widthOf(opts, cfg);
    if (W < cfg.minWidth) return refuse('tape', 'too-narrow');
    var A = tapeParse(vis.line);
    if (A.why) return refuse('tape', A.why);
    if (A.a > cfg.visuals.tape.maxCopies) return refuse('tape', 'too-many');
    var shapes = [], total = W - 2 * PAD, barH = 36, top = PAD, gapY = 14, take = A.b < 0, bAbs = Math.abs(A.b);
    var n = A.a + (A.b !== 0 ? 1 : 0), unit = total / n, x = PAD;
    // the top bar: a boxes of x, then b (when it is added)
    for (var i = 0; i < A.a; i++) {
      shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-x', termId: A.xId, shapes: [rect(x, top, unit, barH, 'vz-tape__cell'), text(x + unit / 2, top + barH / 2, 'x', 'vz-tape__label')] });
      x += unit;
    }
    if (A.b > 0) shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-1', termId: A.bId, shapes: [rect(x, top, unit, barH, 'vz-tape__cell'), text(x + unit / 2, top + barH / 2, A.bLabel, 'vz-tape__label')] });
    // the bottom bar: c (and, when b was taken away, the b beside it)
    var y2 = top + barH + gapY;
    if (take) {
      var cw = total - unit;
      shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-plain', termId: A.cId, shapes: [rect(PAD, y2, cw, barH, 'vz-tape__cell'), text(PAD + cw / 2, y2 + barH / 2, A.cLabel, 'vz-tape__label')] });
      shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-1 vz-tape__box--take', termId: A.bId, shapes: [rect(PAD + cw, y2, unit, barH, 'vz-tape__cell vz-tape__cell--take'), rect(PAD + cw + 3, y2 + 3, unit - 6, barH - 6, 'vz-chip__hatch'), text(PAD + cw + unit / 2, y2 + barH / 2, String(bAbs), 'vz-tape__label')] });
    } else {
      shapes.push({ type: 'group', cls: 'vz-tape__box pic-k-plain', termId: A.cId, shapes: [rect(PAD, y2, total, barH, 'vz-tape__cell'), text(W / 2, y2 + barH / 2, A.cLabel, 'vz-tape__label')] });
    }
    // the brace showing the two bars are the same length
    shapes.push(line(PAD, y2 + barH + 6, PAD + (take ? total - unit : total), y2 + barH + 6, 'vz-tape__same'));
    var txt = [{ key: 'vz-tape' }];
    if (take) txt.push({ key: 'vz-tape-top-x', params: { a: A.a } }, { key: 'vz-tape-bottom-take', params: { c: A.cLabel, b: String(bAbs) } });
    else { txt.push(A.b ? { key: 'vz-tape-top', params: { a: A.a, b: A.bLabel } } : { key: 'vz-tape-top-x', params: { a: A.a } }); txt.push({ key: 'vz-tape-bottom', params: { c: A.cLabel } }); }
    txt.push({ key: 'vz-tape-same' });
    return { ok: true, model: 'tape', width: W, height: y2 + barH + 12, shapes: shapes, text: txt, labels: ['x', A.cLabel].concat(A.b ? [take ? String(bAbs) : A.bLabel] : []), a: A.a, b: A.b, c: A.c };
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
      txt.push({ key: 'vz-table-blank', params: { xs: rows.map(function (r) { return r[0]; }).join(', ') } });
      txt.push({ key: 'vz-graph-start', params: { b: rule.bLabel } });
      txt.push({ key: rule.m.n > 0 ? 'vz-graph-step-up' : rule.m.n < 0 ? 'vz-graph-step-down' : 'vz-graph-step-flat', params: { m: numText({ n: Math.abs(rule.m.n), d: rule.m.d }) } });
    }
    var labels = [colX, colY].concat(rows.reduce(function (a, r) { return a.concat(r); }, []));
    if (rule) labels.push(rule.mLabel, '1');
    return { ok: true, model: 'tableGraph', width: W, height: Math.max(ty + rowH * (rows.length + 1), ty + gh) + PAD, shapes: shapes, text: txt, labels: labels, points: pts, rule: rule ? { m: rule.mLabel, b: rule.bLabel } : null };
  }

  // ------------------------------------------------------------------ parabola
  // A sketch of y = ax² + bx + c (also "f(x) = ...", "... = 0", or the expression alone): the curve, the axes, and the
  // y-intercept labelled as written. The x axis has unlabelled ticks: no root or vertex is named or marked.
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
    var Q = quadIn(vis.line);
    if (!Q) return refuse('parabola', 'shape');
    var xv = -Q.b / (2 * Q.a), span = Math.max(C.span, Math.abs(xv) + 1.5), xr = [Math.floor(Math.min(xv - span, -1)), Math.ceil(Math.max(xv + span, 1))];
    var pts = [], ys = [], n = C.samples;
    for (var i = 0; i <= n; i++) { var x = xr[0] + (xr[1] - xr[0]) * i / n, y = Q.a * x * x + Q.b * x + Q.c; pts.push([x, y]); ys.push(y); }
    var yv = Q.a * xv * xv + Q.b * xv + Q.c, lo = Math.min(yv, 0, Q.c), hi = Math.max(yv, 0, Q.c), room = Math.max(4, (hi - lo) * 1.6);
    var yr = Q.a > 0 ? [Math.floor(lo - 1), Math.ceil(lo + room)] : [Math.floor(hi - room), Math.ceil(hi + 1)];
    var gx = PAD + 24, gy = PAD, gw = W - gx - PAD, gh = Math.min(200, Math.max(120, gw * 0.7)), g = grid(gx, gy, gw, gh, xr, yr), shapes = [];
    shapes.push(rect(gx, gy, gw, gh, 'vz-grid'));
    shapes.push(line(gx, g.Y(0), gx + gw, g.Y(0), 'vz-axis'));
    if (0 >= xr[0] && 0 <= xr[1]) shapes.push(line(g.X(0), gy, g.X(0), gy + gh, 'vz-axis'));
    for (var xt = xr[0]; xt <= xr[1]; xt++) shapes.push(line(g.X(xt), g.Y(0) - 3, g.X(xt), g.Y(0) + 3, 'vz-tick'));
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
    var list = vals.map(fmt).join(', ');
    return { ok: true, model: 'dataPlot', width: W, height: H, shapes: shapes, text: [{ key: 'vz-dots', params: { n: vals.length } }, { key: 'vz-dots-values', params: { items: list } }, { key: 'vz-dot-each' }], labels: ticks.map(fmt), values: vals.slice() };
  }


  // ------------------------------------------------------------------ data plots (Part 4, item 13; extension 13)
  // dataScene(P, opts): the plot a data problem names (StepCheck kind 'data', P.data.plot: 'dot', 'histogram', 'box' or
  // 'scatter'), drawn from its list as plain data like every scene here. A plot never labels or marks an answer: no line
  // at the mean, median or quartiles, no line of fit, no r, no number over a bar. A dot plot and a scatter plot are the
  // data itself and draw at once. A histogram whose bars would show the count asked, or a box plot whose box would show
  // the quartiles, median, IQR, range or five numbers asked, waits until opts.done (the math engine found the work
  // complete); until then the dot plot of the data stands in, and scene.later names the plot that waits. null when the
  // problem names no plot. The limits are `visuals.dataPlots` in src/pictures-config.js; the words are vz- keys.
  var DATA_SHOWS = { histogram: ['count'], box: ['min', 'q1', 'median', 'q3', 'max', 'iqr', 'range'] };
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
    var waits = (DATA_SHOWS[D.plot] || []).some(function (a) { return D.asks.indexOf(a) >= 0; }) && !opts.done, sc;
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

  // ------------------------------------------------------------------ scene, texts, draw
  var SCENES = { balance: balance, area: area, tape: tape, machine: machine, tableGraph: tableGraph, parabola: parabola, dataPlot: dataPlot, contrast: contrast };
  function scene(vis, opts) {
    if (!vis || typeof vis.line !== 'string' || !SCENES[vis.model]) return refuse(vis && vis.model, 'shape');
    // a graph problem (extension 6, Part 4): its picture is the grid the page adds next, never one of these
    if (vis.problem && vis.problem.kind === 'graph') return refuse(vis.model, 'shape');
    try { return SCENES[vis.model](vis, opts || {}); } catch (e) { return refuse(vis.model, 'shape'); }
  }
  // every word a scene can show: its text items filled by say(key, params) (or the raw keys and params when no say
  // is given), and every label drawn in the SVG
  function texts(sc, say) {
    if (!sc) return [];
    var out = [];
    (sc.text || []).forEach(function (it) { out.push(typeof say === 'function' ? say(it.key, it.params || {}) : it.key + ' ' + JSON.stringify(it.params || {})); });
    function walk(list) { (list || []).forEach(function (s) { if (s.type === 'text') out.push(s.text); if (s.shapes) walk(s.shapes); }); }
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
  function paint(doc, parent, s) {
    if (s.type === 'group') {
      var g = el(doc, 'g', { 'class': s.cls, 'data-term': s.termId || null }, parent);
      s.shapes.forEach(function (c) { paint(doc, g, c); });
    } else if (s.type === 'rect') el(doc, 'rect', { 'class': s.cls, x: s.x, y: s.y, width: s.w, height: s.h, rx: 3 }, parent);
    else if (s.type === 'line') el(doc, 'line', { 'class': s.cls, x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }, parent);
    else if (s.type === 'clipLine') {
      // the line through two points, cut to the grid box
      var b = s.box, pts = clipTo(s, b);
      if (pts) el(doc, 'line', { 'class': s.cls, x1: pts[0], y1: pts[1], x2: pts[2], y2: pts[3] }, parent);
    } else if (s.type === 'circle') el(doc, 'circle', { 'class': s.cls, cx: s.x, cy: s.y, r: s.r, 'data-value': s.value || null }, parent);
    else if (s.type === 'polygon') el(doc, 'polygon', { 'class': s.cls, points: s.points.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') }, parent);
    else if (s.type === 'path') el(doc, 'path', { 'class': s.cls, d: s.points.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join('') + (s.closed ? 'Z' : '') }, parent);
    else if (s.type === 'text') { var t = el(doc, 'text', { 'class': s.cls, x: s.x, y: s.y, 'text-anchor': s.anchor || null }, parent); t.textContent = s.text; }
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
    sc.shapes.forEach(function (s) { paint(doc, svg, s); });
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
      var sc = scene({ model: list[i], line: line, problem: opts && opts.problem, focus: opts && opts.focus }, opts);
      if (sc.ok) return sc;
    }
    return null;
  }

  return {
    version: VERSION,
    models: MODELS.slice(),
    scene: scene,
    draw: draw,
    first: first,
    texts: texts,
    leakTexts: leakTexts,
    shown: shown,
    words: words,
    textKeys: TEXT_KEYS.slice(),
    contrastModes: CONTRAST_MODES.slice(),
    contrastChanged: contrastChanged,
    captionKey: function (model) { return 'vz-cap-' + model; },
    dataScene: dataScene,   // Part 4, item 13: the plot a data problem names

    config: function (opts) { return configOf(opts); }
  };
}));
