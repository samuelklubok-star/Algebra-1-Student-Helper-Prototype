/*
 * Algebra Step Checker: visual models for like terms (algebra tiles, term groups, number line, symbols).
 * Every picture is drawn from one structure, StepCheck.terms(line) in src/engine.js: the terms as written,
 * never combined, already checked against the engine's own evaluation. So the pictures and the symbols can't
 * disagree, and this file never decides what is right: it only draws.
 *
 * Two layers:
 *  - Scene functions, with no DOM: tiles(T, opts), termGroups(T, opts), numberLine(T, opts), symbols(T, opts).
 *    T is a StepCheck.terms() result. Each returns plain data that the tests check in Node:
 *      { ok: true, version, kind, side, state, open, width, height, shapes: [...], text: [{ key, params }] }
 *      or a refusal { ok: false, kind, reason, at, shapes: [], text: [{ key, params }] }. They never throw.
 *  - draw(scene, doc, say): the only DOM code. Builds one <svg role="img"> with createElementNS and textContent
 *    (never innerHTML, no ids, no <pattern>, no url(#)), classes instead of colors (src/pictures.css), and
 *    data-term / data-group / data-like / data-sign / data-slot on every shape. say(text) turns a scene's text
 *    into words: pass function (text) { return StepCheckPictures.words(text, t); } with the page's t().
 *
 * opts: { state: 'written' (default) | 'opened' | { open: { 'g0.1': true } } (one group opened),
 *         width: px to lay out for (default and limits in src/pictures-config.js), config: overrides of that file,
 *         like: 'x' (numberLine: which kind of term, default the first), hideEnd: true (numberLine: the end is
 *         left for the student to find; kept for the mistake pictures in a later step) }
 *
 * States. 'written' draws parentheses as written: −(x + 2) is its tiles inside a frame with a minus sign, 3(x − 4)
 * is 3 copies of the frame, and the tiles keep the signs written inside. 'opened' draws the same tile slots in the
 * same places with the signs applied, so "flip every tile in the group" is only a change of state. Term groups and
 * number lines leave a kind alone until the parentheses touching it are opened (factor 1 parentheses excepted).
 *
 * Shapes (all coordinates in px, origin top left):
 *  tile    { tile: 'x2' | 'x' | '1', letter, sign, termId, groupId, like, copy, slot: 't0.3/c1/n2', x, y, w, h,
 *            hatch: [[x1, y1, x2, y2]] (negative only), minus: { x, y, w, h, back } (negative only), label }
 *  empty   a term with 0 tiles (0x): the tile's outline with a 0 in it
 *  bracket { groupId, copy, copies, paren, x, y, w, h, badge: { sign, multiplier, copy, copies }, tab }
 *  bin     { bin: like | 'parens' | 'flip', like, kind, label: { key, params }, members, x, y, w, h, icon, labelAt }
 *  chip    { role: 'term' | 'group' | 'open' | 'close' | 'op', termId, groupId, like, kind, text, x, y, w, h }
 *  title, axis { min, max, step, ticks }, start { v: 0 }, jump { termId, from, to, by, side, dashed, label },
 *  end     { v } (v null when the end is hidden)
 * UMD like src/engine.js: Node require / window.StepCheckPictures. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(function () { return require('./pictures-config.js'); });
  else root.StepCheckPictures = factory(function () { return root.StepCheckPicturesConfig; });
}(typeof self !== 'undefined' ? self : this, function (getConfig) {
  'use strict';

  var VERSION = 1;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MINUS = '−';
  var SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

  // Every text key this file can put in a scene (all in src/strings.js, English and Spanish).
  var TEXT_KEYS = [
    'pic-kind-1', 'pic-kind-x', 'pic-kind-x2', 'pic-kind-xp', 'pic-bin-parens', 'pic-bin-flip',
    'pic-term-1', 'pic-term-1-neg', 'pic-term-x', 'pic-term-x-neg', 'pic-term-x2', 'pic-term-x2-neg', 'pic-term-xp', 'pic-term-xp-neg',
    'pic-tiles', 'pic-tiles-opened',
    'pic-tiles-1-1', 'pic-tiles-1-n', 'pic-tiles-1-neg-1', 'pic-tiles-1-neg-n',
    'pic-tiles-x-1', 'pic-tiles-x-n', 'pic-tiles-x-neg-1', 'pic-tiles-x-neg-n',
    'pic-tiles-x2-1', 'pic-tiles-x2-n', 'pic-tiles-x2-neg-1', 'pic-tiles-x2-neg-n',
    'pic-tiles-paren', 'pic-tiles-paren-take', 'pic-tiles-take', 'pic-tiles-copies', 'pic-tiles-copies-take', 'pic-tiles-group-end',
    'pic-groups', 'pic-bin-say', 'pic-bin-parens-1', 'pic-bin-parens-n', 'pic-bin-flip-1', 'pic-bin-flip-n',
    'pic-nl', 'pic-nl-start', 'pic-nl-right', 'pic-nl-left', 'pic-nl-stay', 'pic-nl-end', 'pic-nl-end-neg', 'pic-nl-ask',
    'pic-symbols',
    'pic-why-fraction', 'pic-why-too-many', 'pic-why-power', 'pic-why-two-letters', 'pic-why-closed', 'pic-why-not-whole',
    'pic-why-too-far', 'pic-why-equation', 'pic-why-other'
  ];
  // why a picture wasn't drawn -> the words for it (anything else, like the engine's own reasons: pic-why-other)
  var WHY = {
    'fraction': 'pic-why-fraction', 'decimal': 'pic-why-fraction', 'fraction-multiplier': 'pic-why-fraction',
    'too-many-tiles': 'pic-why-too-many', 'too-many-copies': 'pic-why-too-many', 'power-above-2': 'pic-why-power',
    'two-letters': 'pic-why-two-letters', 'closed-group': 'pic-why-closed', 'not-whole': 'pic-why-not-whole',
    'too-far': 'pic-why-too-far', 'not-an-expression': 'pic-why-equation'
  };

  // sizes that only affect the look (the limits are in src/pictures-config.js)
  var TAB_W = 22, TAB_H = 12;                       // the tab with the minus sign on a frame
  var CHIP_FONT = 15, CHIP_PAD = 8, CHIP_H = 28, CHIP_GAP = 6;
  var BIN_PAD = 8, BIN_HEAD = 26, BIN_GAP = 8;
  var NL_TITLE = 20, NL_SIDE = 16, NL_ABOVE = 16, NL_BELOW = 28, NL_LEVEL = 11, NL_LABEL = 16, NL_TICK_ROW = 22;
  var NL_TICK_FONT = 11, NL_JUMP_FONT = 12, NL_DETACHED = 34;

  // -------------------------------------------------------------- small helpers
  function r2(v) { return Math.round(v * 100) / 100; }
  function isArray(x) { return Object.prototype.toString.call(x) === '[object Array]'; }
  function index(list) { var m = {}; for (var i = 0; i < list.length; i++) m[list[i].id] = list[i]; return m; }
  function spanOf(x) { return x ? { start: x.start, end: x.end } : null; }
  function kindOf(power) { return power === 0 ? '1' : power === 1 ? 'x' : power === 2 ? 'x2' : 'other'; }
  function clamp(v, lo, hi) { return hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)); }
  // a rough text width for layout without a DOM (generous, so labels fit)
  function textWidth(s, font) {
    var w = 0;
    for (var i = 0; i < s.length; i++) w += /[ ().,·²³\/1il|]/.test(s.charAt(i)) ? 0.42 : 0.66;
    return w * font;
  }

  // -------------------------------------------------------------- numbers, terms and words
  // A number {n, d} the way a student reads it: "3", "−3", "0.25" (when it was written as a decimal), "1/2".
  function numText(q, written) {
    if (!q || typeof q.n !== 'number' || !q.d) return '';
    var n = Math.abs(q.n), d = q.d, s = d === 1 ? String(n) : null;
    if (s === null && written === 'decimal') s = decimalText(n, d);
    if (s === null) s = n + '/' + d;
    return (q.n < 0 ? MINUS : '') + s;
  }
  // n/d as an exact decimal, or null when it doesn't end (1/3) or needs more than 12 places
  function decimalText(n, d) {
    var p = 1, k = 0;
    while (p % d !== 0) { if (++k > 12) return null; p *= 10; }
    var m = n * (p / d), whole = Math.floor(m / p), frac = String(m - whole * p);
    while (frac.length < k) frac = '0' + frac;
    frac = frac.replace(/0+$/, '');
    return frac ? whole + '.' + frac : String(whole);
  }
  function supDigits(p) { var s = String(p), out = ''; for (var i = 0; i < s.length; i++) out += SUP[+s.charAt(i)]; return out; }
  function letterPart(variable, power, ascii) {
    if (!power) return '';
    if (power === 1) return variable;
    return variable + (ascii ? '^' + power : supDigits(power));
  }
  // a term's number and letter, without a sign: 3x, x, (1/2)x, 0.5x, x², 7, 1/2, 0x
  function termBody(q, variable, power, written, ascii) {
    var a = { n: Math.abs(q.n), d: q.d }, num = numText(a, written), lp = letterPart(variable, power, ascii);
    if (!lp) return num;
    if (a.n === a.d) return lp;
    return num.indexOf('/') >= 0 ? '(' + num + ')' + lp : num + lp;
  }
  // with its sign: −3x, x²; plus: true writes +3x (number-line jumps). Zero has no sign.
  function termText(q, variable, power, written, plus) {
    var body = termBody(q, variable, power, written);
    if (q.n < 0) return MINUS + body;
    return plus && q.n > 0 ? '+' + body : body;
  }
  // the math the way the page shows it: real minus signs, ≤ ≥, · for times, superscript powers
  function pretty(s) {
    return String(s).replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\*/g, '·')
      .replace(/\^(\d+)/g, function (m, d) { return supDigits(d); }).replace(/-/g, MINUS);
  }
  // a term in words for the text description: "negative 3 x squared"
  function spoken(q, variable, power, written) {
    var k = power === 0 ? '1' : power === 1 ? 'x' : power === 2 ? 'x2' : 'xp', n = numText({ n: Math.abs(q.n), d: q.d }, written);
    var params = power === 0 ? { n: n } : (k === 'xp' ? { n: n, letter: variable, p: power } : { n: n, letter: variable });
    return { key: 'pic-term-' + k + (q.n < 0 ? '-neg' : ''), params: params };
  }
  // the name of a kind of term: "x terms", "number terms"
  function kindName(L) {
    if (L.power === 0) return { key: 'pic-kind-1', params: {} };
    if (L.power === 1) return { key: 'pic-kind-x', params: { letter: L.variable } };
    if (L.power === 2) return { key: 'pic-kind-x2', params: { letter: L.variable } };
    return { key: 'pic-kind-xp', params: { letter: L.variable, p: L.power } };
  }

  // words(text, t): a scene's text in words. t(key, params) is the page's translator. A param can itself be
  // { key, params } (translated first) or a list of them (joined with commas).
  function words(text, t) {
    function one(item) {
      if (item == null) return '';
      if (typeof item === 'string') return item;
      var p = {}, src = item.params || {};
      Object.keys(src).forEach(function (k) {
        var v = src[k];
        if (isArray(v)) p[k] = v.map(one).join(', ');
        else if (v && typeof v === 'object' && v.key) p[k] = one(v);
        else p[k] = v;
      });
      return t(item.key, p);
    }
    return (text || []).map(one).join(' ');
  }

  // -------------------------------------------------------------- shared setup
  function configOf(opts) {
    var base = getConfig() || {}, over = (opts && opts.config) || {}, out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(over).forEach(function (k) {
      var b = out[k], o = over[k];
      if (b && o && typeof b === 'object' && typeof o === 'object' && !isArray(b) && !isArray(o)) {
        var m = {};
        Object.keys(b).forEach(function (kk) { m[kk] = b[kk]; });
        Object.keys(o).forEach(function (kk) { m[kk] = o[kk]; });
        out[k] = m;
      } else out[k] = o;
    });
    return out;
  }
  function refuse(kind, reason, at, params) {
    return { ok: false, version: VERSION, kind: kind, reason: reason, at: at || null, width: 0, height: 0, shapes: [],
      text: [{ key: WHY[reason] || 'pic-why-other', params: params || {} }] };
  }
  // a scene function never throws: an unexpected error comes back as reason 'internal' (the tests make sure
  // that never happens)
  function guard(kind, fn) {
    try { return fn(); } catch (e) { var r = refuse(kind, 'internal'); r.error = String((e && e.message) || e); return r; }
  }
  // which groups are opened: { name: 'written' | 'opened' | 'mixed', open: { id: true }, ids }
  function stateOf(T, state) {
    var all = [], open = {}, ids = [];
    T.sides.forEach(function (sd) { sd.groups.forEach(function (g) { all.push(g.id); }); });
    all.forEach(function (id) {
      if (state === 'opened' || (state && typeof state === 'object' && state.open && state.open[id])) { open[id] = true; ids.push(id); }
    });
    var name = state === 'opened' ? 'opened' : (!state || typeof state !== 'object') ? 'written' :
      (!ids.length ? 'written' : (ids.length === all.length ? 'opened' : 'mixed'));
    return { name: name, open: open, ids: ids };
  }
  function prepare(T, kind, opts, anyKind) {
    opts = opts || {};
    if (!T || typeof T !== 'object' || typeof T.ok !== 'boolean') return { fail: refuse(kind, 'no-structure') };
    if (!T.ok) return { fail: refuse(kind, typeof T.reason === 'string' ? T.reason : 'unreadable', T.at) };
    if (!isArray(T.sides) || !T.sides.length || typeof T.normalized !== 'string') return { fail: refuse(kind, 'no-structure') };
    if (!anyKind && T.kind !== 'expr') return { fail: refuse(kind, 'not-an-expression') };
    var C = configOf(opts), W = opts.width == null ? C.width : Number(opts.width);
    if (!(W >= C.minWidth)) return { fail: refuse(kind, 'too-narrow') };
    return { opts: opts, C: C, W: Math.floor(W), side: T.sides[0], state: stateOf(T, opts.state) };
  }
  // a group that the term groups and the number line leave alone for now: parentheses (or a minus before a
  // negative) not opened yet, with a factor other than 1
  function waits(g, st) { return !!g && !st.open[g.id] && g.factor.n !== g.factor.d; }
  // a side's terms in written order, grouped: [{ group: null, terms: [t] } | { group: g, terms: [...] }]
  function blocksOf(side, groups) {
    var out = [], cur = null;
    side.terms.forEach(function (t) {
      if (!t.group) { out.push({ group: null, terms: [t] }); cur = null; return; }
      if (!cur || cur.group.id !== t.group) { cur = { group: groups[t.group], terms: [] }; out.push(cur); }
      cur.terms.push(t);
    });
    return out;
  }
  // place boxes {w, h} left to right, wrapping at room; sets each box's x, y; returns the size used
  function flow(items, room, gapX, gapY) {
    var x = 0, y = 0, rowH = 0, w = 0;
    items.forEach(function (it) {
      if (x > 0 && x + it.w > room) { x = 0; y += rowH + gapY; rowH = 0; }
      it.x = x; it.y = y;
      x += it.w + gapX;
      rowH = Math.max(rowH, it.h);
      w = Math.max(w, it.x + it.w);
    });
    return { w: w, h: y + rowH };
  }
  function chipWidth(text) { return r2(textWidth(text, CHIP_FONT) + 2 * CHIP_PAD); }

  // -------------------------------------------------------------- algebra tiles
  // Stripes for a negative tile: lines at 45° every step px, clipped to the tile (so Node can test them).
  function hatch(x, y, w, h, step) {
    var out = [];
    for (var c = step; c < w + h - 0.5; c += step) {
      var x1 = Math.max(0, c - h), y1 = c - x1, x2 = Math.min(w, c), y2 = c - x2;
      out.push([r2(x + x1), r2(y + y1), r2(x + x2), r2(y + y2)]);
    }
    return out;
  }
  // the minus sign of a negative tile: a bar on a small patch in the page color, in the middle of the tile
  function minusBar(x, y, w, h) {
    var s = Math.min(w, h), bw = Math.min(20, r2(s * 0.58)), bh = s >= 40 ? 4.5 : 3.5, cx = x + w / 2, cy = y + h / 2;
    return { x: r2(cx - bw / 2), y: r2(cy - bh / 2), w: bw, h: bh,
      back: { x: r2(cx - bw / 2 - 2.5), y: r2(cy - bh / 2 - 2.5), w: r2(bw + 5), h: r2(bh + 5) } };
  }

  function tiles(T, opts) {
    return guard('tiles', function () {
      var P = prepare(T, 'tiles', opts);
      if (P.fail) return P.fail;
      var side = P.side, C = P.C.tiles, st = P.state, groups = index(side.groups), i, t, g, n;
      var whole = { start: side.start, end: side.end };

      // 1. Can tiles draw this line? All or nothing, and the same answer in both states.
      var letter = null;
      for (i = 0; i < side.terms.length; i++) {
        t = side.terms[i];
        if (t.variable && letter && t.variable !== letter) return refuse('tiles', 'two-letters', whole);
        if (t.variable) letter = t.variable;
      }
      for (i = 0; i < side.terms.length; i++) {
        t = side.terms[i];
        if (t.power > 2) return refuse('tiles', 'power-above-2', spanOf(t), { letter: t.variable });
      }
      for (i = 0; i < side.terms.length; i++) {
        t = side.terms[i];
        if (t.coef.d !== 1) return refuse('tiles', t.written === 'decimal' ? 'decimal' : 'fraction', spanOf(t));
      }
      for (i = 0; i < side.groups.length; i++) {
        g = side.groups[i];
        if (g.multiplier.d !== 1) return refuse('tiles', 'fraction-multiplier', spanOf(g));
        if (g.multiplier.n === 0) return refuse('tiles', 'zero-copies', spanOf(g));
      }
      var total = 0;
      for (i = 0; i < side.terms.length; i++) {
        t = side.terms[i];
        n = Math.abs(t.value.n);
        if (n > C.perTerm) return refuse('tiles', 'too-many-tiles', spanOf(t), { n: n });
        total += n;
      }
      if (total > C.total) return refuse('tiles', 'too-many-tiles', whole, { n: total });
      for (i = 0; i < side.groups.length; i++) {
        g = side.groups[i];
        if (Math.abs(g.multiplier.n) > C.groupCopies) return refuse('tiles', 'too-many-copies', spanOf(g), { n: Math.abs(g.multiplier.n) });
      }

      // 2. Layout, from the structure only (never from the state), so both states put every tile in the same slot.
      // A term's tiles stay together in one cluster, in rows of perRow; terms keep their written order.
      var unit = C.unit, xl = r2(unit * C.xLength), margin = C.margin, pad = C.framePad, room = P.W - 2 * margin;
      var narrow = false;
      function cluster(term, copy, count, space) {
        var kind = kindOf(term.power), tw = kind === 'x2' ? xl : unit, th = kind === '1' ? unit : xl;
        var c = { t: term, copy: copy, count: count, kind: kind, tw: tw, th: th, cols: 0, rows: 0, w: tw, h: th };
        if (!count) return c;
        c.cols = Math.min(count, C.perRow, Math.floor((space + C.gap) / (tw + C.gap)));
        if (c.cols < 1) { narrow = true; return c; }
        c.rows = Math.ceil(count / c.cols);
        c.w = r2(c.cols * tw + (c.cols - 1) * C.gap);
        c.h = r2(c.rows * th + (c.rows - 1) * C.gap);
        return c;
      }
      var blocks = blocksOf(side, groups), items = [], hasTab = false;
      blocks.forEach(function (b) {
        if (!b.group) { var c = cluster(b.terms[0], 1, Math.abs(b.terms[0].value.n), room); items.push({ cluster: c, w: c.w, h: c.h }); return; }
        var gr = b.group, copies = Math.abs(gr.multiplier.n);
        if (gr.factor.n < 0) hasTab = true;
        for (var k = 1; k <= copies; k++) {
          var inner = b.terms.map(function (term) { return cluster(term, k, Math.abs(term.coef.n), room - 2 * pad); });
          var f = flow(inner, room - 2 * pad, C.termGap, C.rowGap);
          items.push({ group: gr, copy: k, copies: copies, inner: inner, w: r2(f.w + 2 * pad), h: r2(f.h + 2 * pad) });
        }
      });
      if (narrow) return refuse('tiles', 'too-narrow');
      var used = flow(items, room, C.termGap, C.rowGap);
      var ox = margin, oy = margin + (hasTab ? TAB_H / 2 : 0);

      // 3. Shapes. The state only decides the signs drawn and whether the frames are drawn.
      function signOf(term) {
        var gr = term.group ? groups[term.group] : null;
        return ((gr && !st.open[gr.id]) ? term.coef.n : term.value.n) < 0 ? -1 : 1;
      }
      var shapes = [];
      function tileShape(c, gr, sign, k, x, y) {
        var term = c.t, w = c.tw, h = c.th;
        var s = { type: 'tile', tile: c.kind, letter: c.kind === '1' ? null : term.variable, sign: sign, termId: term.id,
          groupId: gr ? gr.id : null, like: term.like, copy: c.copy, slot: term.id + '/c' + c.copy + '/n' + k,
          x: r2(x), y: r2(y), w: w, h: h, hatch: [], minus: null, label: null };
        if (c.kind !== '1') {
          var lw = c.kind === 'x2' ? 24 : 15, ly = y + (c.kind === 'x2' ? 15 : 12);
          s.label = { text: letterPart(term.variable, term.power), x: r2(x + w / 2), y: r2(ly),
            back: sign < 0 ? { x: r2(x + w / 2 - lw / 2), y: r2(ly - 8), w: lw, h: 16 } : null };
        }
        if (sign < 0) { s.hatch = hatch(x, y, w, h, C.hatchStep); s.minus = minusBar(x, y, w, h); }
        return s;
      }
      function emit(c, x0, y0, gr) {
        var term = c.t;
        if (!c.count) {
          shapes.push({ type: 'empty', tile: c.kind, letter: c.kind === '1' ? null : term.variable, termId: term.id,
            groupId: gr ? gr.id : null, like: term.like, copy: c.copy, slot: term.id + '/c' + c.copy + '/n0',
            x: r2(x0), y: r2(y0), w: c.tw, h: c.th, label: { text: '0', x: r2(x0 + c.tw / 2), y: r2(y0 + c.th / 2) } });
          return;
        }
        var sign = signOf(term);
        for (var k = 0; k < c.count; k++) {
          shapes.push(tileShape(c, gr, sign, k + 1, x0 + (k % c.cols) * (c.tw + C.gap), y0 + Math.floor(k / c.cols) * (c.th + C.gap)));
        }
      }
      items.forEach(function (it) {
        var x0 = ox + it.x, y0 = oy + it.y;
        if (it.cluster) { emit(it.cluster, x0, y0, null); return; }
        var gr = it.group, neg = gr.factor.n < 0;
        if (!st.open[gr.id]) {
          shapes.push({ type: 'bracket', groupId: gr.id, copy: it.copy, copies: it.copies, paren: gr.paren,
            x: r2(x0), y: r2(y0), w: it.w, h: it.h,
            badge: { sign: neg ? -1 : 1, multiplier: { n: Math.abs(gr.factor.n), d: gr.factor.d }, copy: it.copy, copies: it.copies },
            tab: neg ? { x: r2(x0 + 8), y: r2(y0 - TAB_H / 2), w: TAB_W, h: TAB_H,
              minus: { x: r2(x0 + 8 + (TAB_W - 12) / 2), y: r2(y0 - 1.5), w: 12, h: 3 } } : null });
        }
        it.inner.forEach(function (c) { emit(c, x0 + pad + c.x, y0 + pad + c.y, gr); });
      });

      // 4. The same picture in words, counting the same tiles.
      function tileWords(term, q) {
        var cnt = Math.abs(q.n), kind = kindOf(term.power);
        return { key: 'pic-tiles-' + kind + (q.n < 0 ? '-neg' : '') + (cnt === 1 ? '-1' : '-n'),
          params: kind === '1' ? { n: cnt } : { n: cnt, letter: term.variable } };
      }
      var text = [{ key: side.groups.length && st.name === 'opened' ? 'pic-tiles-opened' : 'pic-tiles' }];
      blocks.forEach(function (b) {
        var gr = b.group;
        if (!gr || st.open[gr.id]) { b.terms.forEach(function (term) { text.push(tileWords(term, term.value)); }); return; }
        var copies = Math.abs(gr.multiplier.n), take = gr.factor.n < 0;
        if (!gr.paren) text.push({ key: 'pic-tiles-take' });
        else if (copies === 1) text.push({ key: take ? 'pic-tiles-paren-take' : 'pic-tiles-paren' });
        else text.push({ key: take ? 'pic-tiles-copies-take' : 'pic-tiles-copies', params: { n: copies } });
        b.terms.forEach(function (term) { text.push(tileWords(term, term.coef)); });
        text.push({ key: 'pic-tiles-group-end' });
      });

      return { ok: true, version: VERSION, kind: 'tiles', side: 0, state: st.name, open: st.ids.slice(),
        width: r2(ox + used.w + margin), height: r2(oy + used.h + margin), unit: unit, shapes: shapes, text: text };
    });
  }

  // -------------------------------------------------------------- term groups
  // One bin per kind of term in first-appearance order, each with its terms in written order (never combined).
  // Terms inside parentheses that aren't opened yet stay together as one chip in a "still in parentheses" bin.
  function termGroups(T, opts) {
    return guard('termGroups', function () {
      var P = prepare(T, 'termGroups', opts);
      if (P.fail) return P.fail;
      var side = P.side, st = P.state, groups = index(side.groups), terms = index(side.terms), m = P.C.tiles.margin, W = P.W;
      var bins = [];
      side.likes.forEach(function (L) {
        var members = L.termIds.filter(function (id) { return !waits(groups[terms[id].group], st); });
        if (!members.length) return;
        bins.push({ bin: L.like, L: L, kind: kindOf(L.power), label: kindName(L), members: members, chips: members.map(function (id) {
          var t = terms[id];
          return { type: 'chip', role: 'term', termId: t.id, groupId: t.group, like: t.like, kind: kindOf(t.power),
            sign: t.value.n < 0 ? -1 : (t.value.n > 0 ? 1 : 0), text: termText(t.value, t.variable, t.power, t.written) };
        }) });
      });
      function groupBin(name, list) {
        if (!list.length) return;
        bins.push({ bin: name, L: null, kind: 'group', label: { key: 'pic-bin-' + name, params: {} },
          members: list.map(function (g) { return g.id; }), chips: list.map(function (g) {
            var raw = pretty(T.normalized.slice(g.start, g.end).trim()).replace(/^([−+]) (?=[^−+])/, '$1');
            return { type: 'chip', role: 'group', termId: null, groupId: g.id, like: null, kind: 'group', sign: g.factor.n < 0 ? -1 : 1, text: raw };
          }) });
      }
      groupBin('parens', side.groups.filter(function (g) { return waits(g, st) && g.paren; }));
      groupBin('flip', side.groups.filter(function (g) { return waits(g, st) && !g.paren; }));

      var shapes = [], y = m, room = W - 2 * m - 2 * BIN_PAD;
      bins.forEach(function (b) {
        b.chips.forEach(function (c) { c.w = Math.min(room, chipWidth(c.text)); c.h = CHIP_H; });
        var f = flow(b.chips, room, CHIP_GAP, CHIP_GAP), h = r2(BIN_PAD + BIN_HEAD + f.h + BIN_PAD), ix = m + BIN_PAD, iy = y + BIN_PAD;
        var icon = b.kind === 'x2' ? { x: ix, y: iy, w: 18, h: 18 } : b.kind === 'x' ? { x: ix + 6, y: iy, w: 6, h: 18 } :
          b.kind === '1' ? { x: ix + 6, y: iy + 6, w: 6, h: 6 } : null;
        shapes.push({ type: 'bin', bin: b.bin, like: b.L ? b.L.like : null, kind: b.kind, label: b.label, members: b.members.slice(),
          x: m, y: r2(y), w: W - 2 * m, h: h, icon: icon, labelAt: { x: ix + (icon ? 26 : 0), y: r2(iy + 9) } });
        b.chips.forEach(function (c) { c.x = r2(m + BIN_PAD + c.x); c.y = r2(y + BIN_PAD + BIN_HEAD + c.y); shapes.push(c); });
        y += h + BIN_GAP;
      });

      var text = [{ key: 'pic-groups' }];
      bins.forEach(function (b) {
        if (!b.L) { text.push({ key: 'pic-bin-' + b.bin + (b.members.length === 1 ? '-1' : '-n'), params: { n: b.members.length } }); return; }
        text.push({ key: 'pic-bin-say', params: { name: b.label, list: b.members.map(function (id) {
          var t = terms[id];
          return spoken(t.value, t.variable, t.power, t.written);
        }) } });
      });
      return { ok: true, version: VERSION, kind: 'termGroups', side: 0, state: st.name, open: st.ids.slice(),
        width: W, height: r2(Math.max(y - BIN_GAP, m) + m), shapes: shapes, text: text };
    });
  }

  // -------------------------------------------------------------- coefficient number line
  // One kind of term (opts.like): start at 0, one signed jump per term in written order, end at the total.
  // Jumps right go above the line (solid), jumps left go below it (dashed). With opts.hideEnd the last jump
  // is drawn as an arrow off the line and nothing shows where it lands (end.v is null).
  function arrowHead(x, y, dx, dy) {
    var len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, bx = x - ux * 7, by = y - uy * 7;
    return [[r2(x), r2(y)], [r2(bx - uy * 3.5), r2(by + ux * 3.5)], [r2(bx + uy * 3.5), r2(by - ux * 3.5)]];
  }
  function numberLine(T, opts) {
    return guard('numberLine', function () {
      var P = prepare(T, 'numberLine', opts);
      if (P.fail) return P.fail;
      var side = P.side, st = P.state, NL = P.C.numberLine, m = P.C.tiles.margin, W = P.W, o = P.opts, i;
      var groups = index(side.groups), terms = index(side.terms), L = null;
      for (i = 0; i < side.likes.length; i++) {
        if (o.like == null ? i === 0 : side.likes[i].like === o.like) { L = side.likes[i]; break; }
      }
      if (!L) return refuse('numberLine', 'no-such-kind');
      var ts = L.termIds.map(function (id) { return terms[id]; }), kind = kindOf(L.power);
      for (i = 0; i < ts.length; i++) {
        var g = ts[i].group ? groups[ts[i].group] : null;
        if (waits(g, st)) return refuse('numberLine', 'closed-group', spanOf(g));
      }
      if (NL.wholeOnly) for (i = 0; i < ts.length; i++) if (ts[i].value.d !== 1) return refuse('numberLine', 'not-whole', spanOf(ts[i]));

      var hide = !!o.hideEnd, at = 0, jumps = [];
      ts.forEach(function (t) { var v = t.value.n / t.value.d; jumps.push({ t: t, from: at, to: at + v, by: v }); at += v; });
      var total = at, last = jumps[jumps.length - 1], seen = [0];
      jumps.forEach(function (j, k) { if (!hide || k < jumps.length - 1) seen.push(j.to); });
      var lo = Math.min.apply(null, seen), hi = Math.max.apply(null, seen);
      // a hidden end: the range reaches |last jump| past every shown landing on both sides, so its size and
      // place don't tell where the last jump lands
      if (hide) { lo -= Math.abs(last.by); hi += Math.abs(last.by); }
      lo -= NL.pad; hi += NL.pad;
      var step = null;
      for (i = 0; i < NL.steps.length; i++) if (hi - lo <= NL.steps[i].upTo) { step = NL.steps[i].step; break; }
      if (step === null) return refuse('numberLine', 'too-far', null, { n: r2(hi - lo) });
      lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
      if (hi - lo > NL.maxRange) return refuse('numberLine', 'too-far', null, { n: r2(hi - lo) });
      var x0 = m + NL_SIDE, span = W - 2 * m - 2 * NL_SIDE;
      function sx(v) { return r2(x0 + (v - lo) / (hi - lo) * span); }

      // rows: title, jumps above, the line, tick labels and jumps below
      var nA = 0, nB = 0;
      jumps.forEach(function (j, k) {
        j.detached = hide && k === jumps.length - 1;
        if (!j.detached) j.level = j.by < 0 ? nB++ : nA++;
      });
      if (hide) last.level = nA++;
      var axisY = m + NL_TITLE + (nA ? NL_ABOVE + NL_LEVEL * (nA - 1) + NL_LABEL : 6);
      var below = Math.max(NL_TICK_ROW, nB ? NL_BELOW + NL_LEVEL * (nB - 1) + NL_LABEL : 0);
      var height = r2(axisY + below + m);

      var shapes = [{ type: 'title', like: L.like, kind: kind, label: kindName(L), x: m, y: m, w: W - 2 * m, h: NL_TITLE, at: { x: m, y: m + 9 } }];
      // ticks: every step; labels on every 1st, 2nd, 5th, ... tick so there are at most maxLabels, plus the end
      var count = Math.round((hi - lo) / step) + 1, every = 1, strides = [1, 2, 5, 10, 20];
      for (i = 0; i < strides.length; i++) { every = strides[i]; if (Math.ceil(count / every) <= NL.maxLabels) break; }
      var endV = hide ? null : total, ticks = [], v;
      for (v = lo; v <= hi; v += step) {
        var isEnd = endV !== null && v === endV, regular = Math.round(v / step) % every === 0;
        var show = isEnd || (regular && (endV === null || Math.abs(v - endV) >= every * step));
        ticks.push({ v: v, x: sx(v), label: show ? numText({ n: v, d: 1 }) : null, end: isEnd });
      }
      if (endV !== null && (endV - lo) % step !== 0) {        // the end between two ticks gets a tick of its own
        ticks.push({ v: endV, x: sx(endV), label: numText({ n: endV, d: 1 }), end: true });
        ticks.sort(function (a, b) { return a.v - b.v; });
      }
      shapes.push({ type: 'axis', like: L.like, kind: kind, min: lo, max: hi, step: step, every: every,
        x1: sx(lo), x2: sx(hi), y: axisY, ticks: ticks });
      shapes.push({ type: 'start', v: 0, x: sx(0), y: axisY });

      jumps.forEach(function (j) {
        var t = j.t, x1 = sx(j.from), label = termText(t.value, t.variable, t.power, t.written, true), lw = r2(textWidth(label, NL_JUMP_FONT) + 4);
        var s = { type: 'jump', termId: t.id, groupId: t.group, like: L.like, kind: kind, from: j.from, to: j.detached ? null : j.to,
          by: j.by, side: j.by > 0 ? 'above' : (j.by < 0 ? 'below' : 'stay'), dashed: j.by < 0, zero: j.by === 0, detached: !!j.detached,
          label: label, path: null, line: null, ring: null, arrow: null, labelBox: null };
        var lx, ly, h;
        if (j.by === 0) {                                     // a zero term: a small ring, no move
          h = NL_ABOVE + NL_LEVEL * j.level;
          s.ring = { x: x1, y: r2(axisY - h), r: 4.5 };
          lx = x1; ly = axisY - h - 7;
        } else if (j.detached) {                              // hidden end: an arrow off the line, no landing
          var dir = j.by > 0 ? 1 : -1, len = Math.max(8, Math.min(NL_DETACHED, dir > 0 ? W - m - 4 - x1 : x1 - m - 4));
          h = NL_ABOVE + NL_LEVEL * j.level;
          s.line = { x1: x1, y1: axisY, x2: x1, y2: r2(axisY - h), x3: r2(x1 + dir * len), y3: r2(axisY - h) };
          s.arrow = arrowHead(x1 + dir * len, axisY - h, dir, 0);
          lx = x1 + dir * len / 2; ly = axisY - h - 5;
        } else {
          var x2 = sx(j.to), up = j.by > 0, mx = (x1 + x2) / 2;
          h = (up ? NL_ABOVE : NL_BELOW) + NL_LEVEL * j.level;
          var cy = axisY + (up ? -2 * h : 2 * h);
          s.path = { x1: x1, y1: axisY, cx: r2(mx), cy: r2(cy), x2: x2, y2: axisY };
          s.arrow = arrowHead(x2, axisY, x2 - mx, axisY - cy);
          lx = mx; ly = up ? axisY - h - 5 : axisY + h + 13;
        }
        lx = clamp(lx, m + lw / 2, W - m - lw / 2);
        s.labelAt = { x: r2(lx), y: r2(ly) };
        s.labelBox = { x: r2(lx - lw / 2), y: r2(ly - NL_JUMP_FONT), w: lw, h: NL_JUMP_FONT + 3 };
        shapes.push(s);
      });
      shapes.push({ type: 'end', v: endV, x: endV === null ? null : sx(endV), y: axisY });

      var text = [{ key: 'pic-nl', params: { name: kindName(L) } }, { key: 'pic-nl-start' }];
      jumps.forEach(function (j) {
        var n = numText({ n: Math.abs(j.t.value.n), d: j.t.value.d }, j.t.written);
        text.push(j.by > 0 ? { key: 'pic-nl-right', params: { n: n } } : j.by < 0 ? { key: 'pic-nl-left', params: { n: n } } : { key: 'pic-nl-stay' });
      });
      if (hide) text.push({ key: 'pic-nl-ask' });
      else text.push({ key: total < 0 ? 'pic-nl-end-neg' : 'pic-nl-end', params: { n: numText({ n: Math.abs(L.total.n), d: L.total.d }) } });

      return { ok: true, version: VERSION, kind: 'numberLine', side: 0, state: st.name, open: st.ids.slice(), like: L.like,
        total: hide ? null : total, width: W, height: height, shapes: shapes, text: text };
    });
  }

  // -------------------------------------------------------------- symbols
  // The line as chips: one per term (with its own sign), the parts of each group (sign, number, parentheses)
  // and the relation signs. As written, the chips join back into the normalized text exactly (chip.before is
  // the space in front of each chip). An opened group shows its terms with the signs applied instead.
  function symbols(T, opts) {
    return guard('symbols', function () {
      var P = prepare(T, 'symbols', opts, true);
      if (P.fail) return P.fail;
      var s = T.normalized, st = P.state, m = P.C.tiles.margin, W = P.W, chips = [], last = 0;
      function slice(role, a, b, g, t) {
        while (a < b && s.charAt(a) === ' ') a++;
        while (b > a && s.charAt(b - 1) === ' ') b--;
        if (a >= b) return;
        chips.push({ type: 'chip', role: role, termId: t ? t.id : null, groupId: g ? g.id : (t ? t.group : null),
          like: t ? t.like : null, kind: t ? kindOf(t.power) : 'plain', start: a, end: b, before: s.slice(last, a), text: s.slice(a, b) });
        last = b;
      }
      T.sides.forEach(function (side, si) {
        if (si > 0) slice('op', T.sides[si - 1].end, side.start, null, null);
        var groups = index(side.groups), first = true;
        blocksOf(side, groups).forEach(function (b) {
          var g = b.group;
          if (g && st.open[g.id]) {
            b.terms.forEach(function (t, k) {
              var body = termBody(t.value, t.variable, t.power, t.written, true), neg = t.value.n < 0;
              chips.push({ type: 'chip', role: 'term', termId: t.id, groupId: g.id, like: t.like, kind: kindOf(t.power), start: null, end: null,
                before: k ? ' ' : s.slice(last, g.start), text: first ? (neg ? '-' : '') + body : (neg ? '- ' : '+ ') + body });
              first = false;
            });
            last = g.end;
            return;
          }
          if (g) slice('open', g.start, b.terms[0].start, g, null);
          b.terms.forEach(function (t) { slice('term', t.start, t.end, null, t); });
          if (g) slice('close', b.terms[b.terms.length - 1].end, g.end, g, null);
          first = false;
        });
      });
      var joined = '';
      chips.forEach(function (c) {
        joined += c.before + c.text;
        c.show = pretty(c.text);
        c.w = Math.min(W - 2 * m, chipWidth(c.show));
        c.h = CHIP_H;
      });
      var used = flow(chips, W - 2 * m, 4, CHIP_GAP);
      chips.forEach(function (c) { c.x = r2(m + c.x); c.y = r2(m + c.y); });
      return { ok: true, version: VERSION, kind: 'symbols', side: null, state: st.name, open: st.ids.slice(), joined: joined,
        width: r2(used.w + 2 * m), height: r2(used.h + 2 * m), shapes: chips, text: [{ key: 'pic-symbols', params: { expr: pretty(joined) } }] };
    });
  }

  // -------------------------------------------------------------- SVG (the only DOM code)
  function el(doc, tag, attrs, parent) {
    var e = doc.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] != null && attrs[k] !== false) e.setAttribute(k, String(attrs[k]));
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  function textEl(doc, parent, cls, x, y, words) {
    var e = el(doc, 'text', { 'class': cls, x: x, y: y }, parent);
    e.textContent = words;
    return e;
  }
  function rect(doc, parent, cls, b, rx) { return el(doc, 'rect', { 'class': cls, x: b.x, y: b.y, width: b.w, height: b.h, rx: rx || null }, parent); }
  function points(list) { return list.map(function (p) { return p[0] + ',' + p[1]; }).join(' '); }
  function dataOf(s, cls) {
    return { 'class': cls, 'data-term': s.termId || null, 'data-group': s.groupId || null, 'data-like': s.like || null,
      'data-sign': s.sign == null ? null : s.sign, 'data-slot': s.slot || null };
  }
  var PAINT = {
    tile: function (doc, svg, s) {
      var g = el(doc, 'g', dataOf(s, 'tile tile--' + s.tile + ' pic-k-' + s.tile + (s.sign < 0 ? ' tile--neg' : ' tile--pos')), svg);
      rect(doc, g, 'tile__face', s, 2);
      s.hatch.forEach(function (l) { el(doc, 'line', { 'class': 'tile__hatch', x1: l[0], y1: l[1], x2: l[2], y2: l[3] }, g); });
      if (s.minus) { rect(doc, g, 'tile__back', s.minus.back, 1.5); rect(doc, g, 'tile__minus', s.minus, 1); }
      if (s.label) {
        if (s.label.back) rect(doc, g, 'tile__back', s.label.back, 3);
        textEl(doc, g, 'tile__label', s.label.x, s.label.y, s.label.text);
      }
    },
    empty: function (doc, svg, s) {
      var g = el(doc, 'g', dataOf(s, 'tile tile--empty tile--' + s.tile + ' pic-k-' + s.tile), svg);
      rect(doc, g, 'tile__slot', s, 2);
      textEl(doc, g, 'tile__zero', s.label.x, s.label.y, s.label.text);
    },
    bracket: function (doc, svg, s) {
      var g = el(doc, 'g', { 'class': 'pic-bracket' + (s.badge.sign < 0 ? ' pic-bracket--take' : ''), 'data-group': s.groupId, 'data-copy': s.copy,
        'data-copies': s.copies, 'data-sign': s.badge.sign }, svg);
      rect(doc, g, 'pic-bracket__frame', s, 8);
      if (s.tab) { rect(doc, g, 'pic-bracket__tab', s.tab, 4); rect(doc, g, 'pic-bracket__minus', s.tab.minus, 1); }
    },
    bin: function (doc, svg, s, say) {
      var g = el(doc, 'g', { 'class': 'pic-bin pic-k-' + s.kind, 'data-bin': s.bin, 'data-like': s.like }, svg);
      rect(doc, g, 'pic-bin__box', s, 10);
      if (s.icon) rect(doc, g, 'pic-bin__icon', s.icon, 1.5);
      textEl(doc, g, 'pic-bin__label', s.labelAt.x, s.labelAt.y, say([s.label]));
    },
    chip: function (doc, svg, s) {
      var plain = s.role === 'open' || s.role === 'close' || s.role === 'op';
      var g = el(doc, 'g', dataOf(s, 'pic-chip pic-chip--' + s.role + ' pic-k-' + s.kind + (plain ? ' pic-chip--plain' : '')), svg);
      rect(doc, g, 'pic-chip__box', s, 6);
      textEl(doc, g, 'pic-chip__text', r2(s.x + s.w / 2), r2(s.y + s.h / 2), s.show || s.text);
    },
    title: function (doc, svg, s, say) {
      textEl(doc, svg, 'pic-nl__title pic-k-' + s.kind, s.at.x, s.at.y, say([s.label]));
    },
    axis: function (doc, svg, s) {
      var g = el(doc, 'g', { 'class': 'pic-nl__axis-group', 'data-like': s.like }, svg);
      el(doc, 'line', { 'class': 'pic-nl__axis', x1: s.x1, y1: s.y, x2: s.x2, y2: s.y }, g);
      s.ticks.forEach(function (tk) {
        el(doc, 'line', { 'class': 'pic-nl__tick', x1: tk.x, y1: s.y - 5, x2: tk.x, y2: s.y + 5 }, g);
        if (tk.label !== null) textEl(doc, g, 'pic-nl__tick-label' + (tk.end ? ' pic-nl__tick-label--end' : ''), tk.x, s.y + 18, tk.label);
      });
    },
    start: function (doc, svg, s) { el(doc, 'circle', { 'class': 'pic-nl__start', cx: s.x, cy: s.y, r: 4.5 }, svg); },
    jump: function (doc, svg, s) {
      var g = el(doc, 'g', dataOf({ termId: s.termId, groupId: s.groupId, like: s.like, sign: s.by < 0 ? -1 : (s.by > 0 ? 1 : 0) },
        'pic-nl__move pic-k-' + s.kind + (s.dashed ? ' pic-nl__move--neg' : '')), svg);
      var cls = 'pic-nl__jump' + (s.dashed ? ' pic-nl__jump--neg' : '');
      if (s.ring) el(doc, 'circle', { 'class': 'pic-nl__stay', cx: s.ring.x, cy: s.ring.y, r: s.ring.r }, g);
      if (s.path) el(doc, 'path', { 'class': cls, d: 'M' + s.path.x1 + ' ' + s.path.y1 + ' Q' + s.path.cx + ' ' + s.path.cy + ' ' + s.path.x2 + ' ' + s.path.y2 }, g);
      if (s.line) el(doc, 'path', { 'class': cls, d: 'M' + s.line.x1 + ' ' + s.line.y1 + ' L' + s.line.x2 + ' ' + s.line.y2 + ' L' + s.line.x3 + ' ' + s.line.y3 }, g);
      if (s.arrow) el(doc, 'polygon', { 'class': 'pic-nl__arrow', points: points(s.arrow) }, g);
      textEl(doc, g, 'pic-nl__jump-label', s.labelAt.x, s.labelAt.y, s.label);
    },
    end: function (doc, svg, s) {
      if (s.v === null) return;
      el(doc, 'circle', { 'class': 'pic-nl__end', cx: s.x, cy: s.y, r: 6 }, svg);
    }
  };
  // draw(scene, doc, say): an <svg> for a scene, or null for a refusal (show words(scene.text, t) instead).
  function draw(scene, doc, say) {
    if (!scene || !scene.ok || !doc || typeof doc.createElementNS !== 'function') return null;
    var speak = typeof say === 'function' ? say : function (text) { return words(text, function (k) { return k; }); };
    var svg = el(doc, 'svg', { 'class': 'pic pic--' + scene.kind, viewBox: '0 0 ' + scene.width + ' ' + scene.height,
      width: scene.width, height: scene.height, role: 'img', 'aria-label': speak(scene.text), 'data-state': scene.state, focusable: 'false' });
    scene.shapes.forEach(function (s) { if (PAINT[s.type]) PAINT[s.type](doc, svg, s, speak); });
    return svg;
  }

  return {
    version: VERSION,
    tiles: tiles,
    termGroups: termGroups,
    numberLine: numberLine,
    symbols: symbols,
    draw: draw,
    words: words,
    numText: numText,
    termText: termText,
    pretty: pretty,
    kindOf: kindOf,
    textKeys: TEXT_KEYS.slice(),
    config: function (opts) { return configOf(opts); }
  };
}));
