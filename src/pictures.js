/*
 * Algebra Step Checker: visual models for like terms (algebra tiles, term groups, number line, symbols).
 * Every picture is drawn from one structure, StepCheck.terms(line) in src/engine.js: the terms as written,
 * never combined, already checked against the engine's own evaluation. So the pictures and the symbols can't
 * disagree, and this file never decides what is right: it only draws. Tiles and term groups draw a number only as
 * it is written: a term whose number comes from a product, a quotient or a power (3 · 4, −28 ÷ (−7), 2³, x · x) is
 * refused ('worked-out'), so no picture of tiles or term groups ever shows work still to do, and on a number-only
 * line its answer. (Term groups keep a fraction written as its own numbers: x/2 is the chip (1/2)x, 3/4 is 3/4.)
 *
 * Two layers:
 *  - Scene functions, with no DOM: tiles(T, opts), termGroups(T, opts), numberLine(T, opts), symbols(T, opts),
 *    shapes(T, opts). T is a StepCheck.terms() result. Each returns plain data that the tests check in Node:
 *      { ok: true, version, kind, side, state, open, width, height, shapes: [...], text: [{ key, params }] }
 *      or a refusal { ok: false, kind, reason, at, shapes: [], text: [{ key, params }] }. They never throw.
 *    targets(scene, opts) gives the tap boxes of a scene (V2 explore mode): one per term, plain data too.
 *  - draw(scene, doc, say, opts): the only DOM code. Builds one <svg role="img"> with createElementNS and
 *    textContent (never innerHTML, no ids, no <pattern>, no url(#)), classes instead of colors (src/pictures.css),
 *    and data-term / data-group / data-like / data-sign / data-slot on every shape. say(text) turns a scene's
 *    text into words: pass function (text) { return StepCheckPictures.words(text, t); } with the page's t().
 *    With opts.interactive (explore mode, where the page lays buttons over the picture) it returns a
 *    <div class="pic-frame"> holding a visually hidden <p> with the words and the <svg aria-hidden="true">.
 *    mark(root, ids) outlines the terms with those ids in every picture under root (a class on [data-term]; a
 *    group id marks a group's own chip, [data-group] with no term).
 *
 * opts: { state: 'written' (default) | 'opened' | { open: { 'g0.1': true } } (one group opened),
 *         width: px to lay out for (default and limits in src/pictures-config.js), config: overrides of that file,
 *         like: 'x' (numberLine: which kind of term, default the first), hideEnd: true (numberLine: the end is
 *         left for the student to find: explore mode keeps it hidden until the student has guessed),
 *         sorted: ['t0.0', ...] (termGroups: only these terms are in their groups yet, in the order sorted; the
 *         rest wait in a "Not sorted yet" tray, so the picture never shows a grouping the student hasn't made),
 *         pair: { a: 't0.0', b: 't0.2' } (tiles: one tile of each term is picked as a zero pair, joined by a "0";
 *         pair: null makes the same room for it without one, so picking a pair moves nothing),
 *         focus: 'g0.1' (tiles and symbols, V3 pictures for mistakes: the group a picture is about; its frames get
 *         the class pic-bracket--focus and its chips pic-chip--focus, a heavier outline, Highlight in forced colors;
 *         nothing else changes: the group stays as written unless opts.state opens it) }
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
 *  bracket { groupId, copy, copies, paren, x, y, w, h, badge: { sign, multiplier, copy, copies, label, box }, tab, focus }
 *          (tab: the minus sign of a group taken away; badge.label/box: "1 of 3" on each copy of a group with copies;
 *          focus: true on the frames of opts.focus)
 *  bin     { bin: like | 'parens' | 'flip', like, kind, label: { key, params }, members, x, y, w, h, icon, labelAt }
 *  chip    { role: 'term' | 'group' | 'open' | 'close' | 'op', termId, groupId, like, kind, text, x, y, w, h,
 *            lines (a chip too wide for its room, in lines; else null), op and body (symbols' term chips) }
 *  title, axis { min, max, step, ticks }, end { v, r } (v null when the end is hidden), start { v: 0, r },
 *  jump    { termId, from, to, by, side, dashed, label, path | line | ring, arrow, labelAt, labelBox },
 *  tickLabels { labels: [{ v, x, y, text, end, box }] } (drawn last, on a patch of the page color)
 *  tile ... paired: true (opts.pair: the picked tile of each term), pair { a, b, slots, like, path: [[x, y]],
 *          badge: { x, y, w, h }, label: '0' } (the line joining the two picked tiles, with its "0")
 *  shape   { shape: 'x2' | 'x' | '1', letter, sign, termId, groupId, like, x, y, w, h (its box, with the label),
 *            body: { x, y, w, h }, hatch, minus (negative only), zero (a term with 0 copies), label: { text, x, y } }
 * UMD like src/engine.js: Node require / window.StepCheckPictures. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(function () { return require('./pictures-config.js'); });
  else root.StepCheckPictures = factory(function () { return root.StepCheckPicturesConfig; });
}(typeof self !== 'undefined' ? self : this, function (getConfig) {
  'use strict';

  var VERSION = 1;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var HTML_NS = 'http://www.w3.org/1999/xhtml';
  var MINUS = '−';
  var SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

  // Every text key this file can put in a scene (all in src/strings.js, English and Spanish).
  var TEXT_KEYS = [
    'pic-kind-1', 'pic-kind-x', 'pic-kind-x2', 'pic-kind-xp', 'pic-bin-parens', 'pic-bin-flip',
    'pic-term-1', 'pic-term-1-neg', 'pic-term-x', 'pic-term-x-neg', 'pic-term-x2', 'pic-term-x2-neg', 'pic-term-xp', 'pic-term-xp-neg',
    'pic-tiles', 'pic-tiles-opened', 'pic-tiles-signs',
    'pic-tiles-1-1', 'pic-tiles-1-n', 'pic-tiles-1-neg-1', 'pic-tiles-1-neg-n',
    'pic-tiles-x-1', 'pic-tiles-x-n', 'pic-tiles-x-neg-1', 'pic-tiles-x-neg-n',
    'pic-tiles-x2-1', 'pic-tiles-x2-n', 'pic-tiles-x2-neg-1', 'pic-tiles-x2-neg-n',
    'pic-tiles-paren', 'pic-tiles-paren-take', 'pic-tiles-take', 'pic-tiles-copies', 'pic-tiles-copies-take', 'pic-tiles-group-end',
    'pic-tiles-copy',
    'pic-groups', 'pic-bin-say', 'pic-bin-parens-say', 'pic-bin-flip-say',
    'pic-group', 'pic-group-take', 'pic-group-copies', 'pic-group-copies-take', 'pic-group-then', 'pic-group-times', 'pic-group-divided',
    'pic-group-flip',
    'pic-nl', 'pic-nl-start', 'pic-nl-right', 'pic-nl-left', 'pic-nl-stay', 'pic-nl-end', 'pic-nl-end-neg', 'pic-nl-ask',
    'pic-symbols', 'pic-symbols-opened', 'pic-symbols-signs',
    'pic-why-fraction', 'pic-why-divided', 'pic-why-too-many', 'pic-why-power', 'pic-why-two-letters', 'pic-why-closed', 'pic-why-flip', 'pic-why-not-whole',
    'pic-why-too-far', 'pic-why-equation', 'pic-why-other',
    'pic-bin-unsorted', 'pic-shapes', 'pic-shape-x', 'pic-shape-x2', 'pic-shape-1',
    'pic-term-x-1', 'pic-term-x-neg-1', 'pic-term-x2-1', 'pic-term-x2-neg-1'
  ];
  // why a picture wasn't drawn -> the words for it (anything else, like the engine's own reasons: pic-why-other)
  var WHY = {
    'fraction': 'pic-why-fraction', 'decimal': 'pic-why-fraction', 'fraction-multiplier': 'pic-why-fraction', 'divided': 'pic-why-divided',
    'too-many-tiles': 'pic-why-too-many', 'too-many-copies': 'pic-why-too-many', 'power-above-2': 'pic-why-power',
    'two-letters': 'pic-why-two-letters', 'closed-group': 'pic-why-closed', 'closed-flip': 'pic-why-flip', 'not-whole': 'pic-why-not-whole',
    'too-far': 'pic-why-too-far', 'not-an-expression': 'pic-why-equation'
  };

  // sizes that only affect the look (the limits are in src/pictures-config.js)
  // a frame around parentheses: the tab with the minus sign of a group taken away (bigger than any tile's own
  // minus sign, because it applies to the whole group), and the "1 of 3" badge on each copy
  var TAB_X = 8, TAB_W = 34, TAB_H = 16, TAB_BAR_W = 22, TAB_BAR_H = 5, BADGE_W = 46, BADGE_H = 16;
  var CHIP_FONT = 15, CHIP_PAD = 8, CHIP_H = 28, CHIP_GAP = 6, CHIP_LINE = 20;
  var BIN_PAD = 8, BIN_HEAD = 26, BIN_GAP = 8;
  // number line: jumps above the line start NL_ABOVE px up, jumps below NL_BELOW px down (past the tick labels),
  // each level NL_LEVEL px further out: room for a jump label (18 px) and its gaps between two stacked jumps, even
  // where the outer one curves in, so a label can usually sit right by its own jump
  var NL_TITLE = 20, NL_SIDE = 16, NL_ABOVE = 16, NL_BELOW = 30, NL_LEVEL = 28, NL_RAISE = 6, NL_LABEL_GAP = 2;
  var NL_TICK_FONT = 13, NL_END_FONT = 14, NL_TICK_BASE = 22, NL_TICK_GAP = 6, NL_JUMP_FONT = 14, NL_DETACHED = 34;
  var NL_START_R = 4.5, NL_END_R = 6;
  // a zero pair (opts.pair): the gap under each row of tiles that the line joining the two picked tiles runs in,
  // and the "0" on it
  var PAIR_GAP = 28, PAIR_BADGE_W = 26, PAIR_BADGE_H = 20;
  // shapes with labels: the term under its shape, and the space between them
  var SHAPE_FONT = 18, SHAPE_LABEL_GAP = 6;

  // -------------------------------------------------------------- small helpers
  function r2(v) { return Math.round(v * 100) / 100; }
  function isArray(x) { return Object.prototype.toString.call(x) === '[object Array]'; }
  function index(list) { var m = {}; for (var i = 0; i < list.length; i++) m[list[i].id] = list[i]; return m; }
  function spanOf(x) { return x ? { start: x.start, end: x.end } : null; }
  function kindOf(power) { return power === 0 ? '1' : power === 1 ? 'x' : power === 2 ? 'x2' : 'other'; }
  // A count tiles may draw is a number the student wrote, never one worked out from what they wrote. The engine's
  // terms() marks a term whose number or power comes from a product, a quotient or a power: 3 · 4, −28 ÷ (−7) and
  // 6x/2 (written 'fraction', a quotient even when it comes out whole), 2³ and (−2)³, x · x, (2x)², x⁰ and x¹.
  // Drawn as tiles, such a term is the work still to do and, on a line with nothing else, the answer itself (rule 2:
  // "What's next?" level 3 drew the answer on 44 bank problems this way, the Simplify review's measure M3).
  // Term groups draw each term's number as a chip and in words, so the same rule holds there (a chip of 2 · 3 was "6",
  // and on 4 · x + 4 · 3 − 4x "12", the answer); keepFractions keeps a quotient whose chip is its own numbers.
  var WORKED_NOTES = ['number-times-number', 'number-power', 'letter-times-letter', 'power-of-product', 'power-zero', 'power-one'];
  function workedOut(t, keepFractions) {
    for (var i = 0; i < WORKED_NOTES.length; i++) if ((t.notes || []).indexOf(WORKED_NOTES[i]) >= 0) return true;
    return t.written === 'fraction' && !(keepFractions && fractionAsWritten(t));
  }
  // a quotient whose number is the one written: x/2 is (1/2)x, 3/4 and (2/3)x stay; 6x/2 (3x), 12/3 (4) and 6/4 (3/2)
  // were worked out. The term's own numbers (a letter's power taken out first) are its numerator and denominator, or
  // its denominator alone when the numerator is the letter.
  function fractionAsWritten(t) {
    var q = t.coef, a = Math.abs(q.n), b = q.d;
    var nums = String(t.text || '').replace(/[a-z](\s*\^\s*\d+|[\u00b2\u00b3])?/gi, '').match(/\d+(\.\d+)?/g) || [];
    if (b === 1) return false;
    if (nums.length === 2) return Number(nums[0]) === a && Number(nums[1]) === b;
    return nums.length === 1 && a === 1 && Number(nums[0]) === b;
  }
  // a group's copies are one number written as digits (3(x + 1), (−3)(x − 2)), not 2 · 3(x + 1) or 2²(x + 1)
  function copiesWorkedOut(g, normalized) {
    var ns = g.numbers || [];
    if (ns.length > 1) return true;
    if (!ns.length) return false;
    var s = String(normalized || '').slice(ns[0].start, ns[0].end).replace(/\s+/g, '');
    return !/^\(?[\-−]?\d+\)?$/.test(s);
  }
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
  // a term in words for the text description: "negative 3 x squared". A coefficient of 1 is said the way a
  // student says it: "x", "negative x squared" (never "1 x"); the number 1 stays "1".
  function spoken(q, variable, power, written) {
    var k = power === 0 ? '1' : power === 1 ? 'x' : power === 2 ? 'x2' : 'xp', n = numText({ n: Math.abs(q.n), d: q.d }, written);
    if ((k === 'x' || k === 'x2') && Math.abs(q.n) === 1 && q.d === 1) return { key: 'pic-term-' + k + (q.n < 0 ? '-neg' : '') + '-1', params: { letter: variable } };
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
  // the config file with opts.config merged in at every level (lists are replaced, not merged)
  function isPlain(x) { return !!x && typeof x === 'object' && !isArray(x); }
  function merged(base, over) {
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(over).forEach(function (k) { out[k] = isPlain(out[k]) && isPlain(over[k]) ? merged(out[k], over[k]) : over[k]; });
    return out;
  }
  function configOf(opts) {
    var base = getConfig() || {}, over = (opts && opts.config) || {};
    return merged(isPlain(base) ? base : {}, isPlain(over) ? over : {});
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
  // negative) not opened yet, with a factor other than 1 or a division (2(x + 1)/2 waits too: as written it
  // isn't x + 1 yet)
  function waits(g, st) { return !!g && !st.open[g.id] && (g.factor.n !== g.factor.d || !!g.divided); }
  // the groups opened in this state: { paren: true when one has parentheses, any: true when there is one }
  function openedKinds(side, st) {
    var out = { paren: false, any: false };
    side.groups.forEach(function (g) { if (st.open[g.id]) { out.any = true; if (g.paren) out.paren = true; } });
    return out;
  }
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
  // flow() for things a student taps (explore.targets.minSize, src/pictures-config.js): each box gets a slot at least
  // min - gapX wide (the box in its middle) and rows at least min apart from the top of the shortest box to the next
  // row, so the centers of two neighbors are min px apart or more and each tap target can be min x min (targets()).
  // Boxes stay at the top of their row. With min 0 this is flow().
  function flowTap(items, room, gapX, gapY, min) {
    if (!(min > 0) || !items.length) return flow(items, room, gapX, gapY);
    var sw = min - gapX, hMin = Math.min.apply(null, items.map(function (it) { return it.h; }));
    var slots = items.map(function (it) { return { it: it, w: Math.max(it.w, sw), h: it.h }; });
    var used = flow(slots, room, gapX, Math.max(gapY, min - hMin));
    slots.forEach(function (sl) { sl.it.x = r2(sl.x + (sl.w - sl.it.w) / 2); sl.it.y = sl.y; });
    return used;
  }
  function tapMin(C) { return Number(C.explore && C.explore.targets && C.explore.targets.minSize) || 0; }
  function chipWidth(text) { return r2(textWidth(text, CHIP_FONT) + 2 * CHIP_PAD); }
  // Size a chip for the room it has. A chip too wide for the room is broken into lines at the spaces between
  // terms (an operator stays with the term after it); a piece wider than a line is broken between letters.
  // Sets c.w, c.h and c.lines (null for one line).
  function fitChip(c, room, show) {
    var w = chipWidth(show), max = room - 2 * CHIP_PAD;
    c.lines = null;
    if (w <= room) { c.w = w; c.h = CHIP_H; return c; }
    var words = show.split(' '), tokens = [], i;
    for (i = 0; i < words.length; i++) {
      if (!words[i]) continue;
      if (tokens.length && /^[−+=<>≤≥]$/.test(tokens[tokens.length - 1])) tokens[tokens.length - 1] += ' ' + words[i];
      else tokens.push(words[i]);
    }
    var lines = [], cur = '';
    function put(tok) {
      while (textWidth(tok, CHIP_FONT) > max && tok.length > 1) {   // a piece wider than a line: break it
        var k = tok.length - 1;
        while (k > 1 && textWidth(tok.slice(0, k), CHIP_FONT) > max) k--;
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(tok.slice(0, k));
        tok = tok.slice(k);
      }
      var next = cur ? cur + ' ' + tok : tok;
      if (cur && textWidth(next, CHIP_FONT) > max) { lines.push(cur); cur = tok; } else cur = next;
    }
    tokens.forEach(put);
    if (cur) lines.push(cur);
    c.lines = lines;
    c.w = r2(room);
    c.h = CHIP_H + CHIP_LINE * (lines.length - 1);
    return c;
  }

  // exact fractions for the number line, so every position and the end are the engine's own numbers
  function gcdInt(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function qAdd(a, b) {
    var g = gcdInt(a.d, b.d) || 1, x = a.n * (b.d / g), y = b.n * (a.d / g), d = a.d * (b.d / g), SAFE = 9007199254740991;
    if (Math.abs(x) > SAFE || Math.abs(y) > SAFE || Math.abs(x + y) > SAFE || d > SAFE) return null;
    var k = gcdInt(x + y, d) || 1;
    return { n: (x + y) / k || 0, d: d / k };
  }
  function qVal(q) { return q.n / q.d; }
  // how a kind's numbers were written: 'fraction' if any was, else 'decimal' if any was, else 'integer'
  function writtenOf(ts) {
    var w = 'integer';
    ts.forEach(function (t) { if (t.written === 'fraction') w = 'fraction'; else if (t.written === 'decimal' && w === 'integer') w = 'decimal'; });
    return w;
  }
  // geometry for placing labels: does a box meet another box, a segment, or a quadratic curve?
  function boxesMeet(a, b, pad) { return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad; }
  function segmentMeetsBox(x1, y1, x2, y2, b, pad) {
    var x0 = b.x - pad, y0 = b.y - pad, xa = b.x + b.w + pad, ya = b.y + b.h + pad, t0 = 0, t1 = 1, dx = x2 - x1, dy = y2 - y1;
    var p = [-dx, dx, -dy, dy], q = [x1 - x0, xa - x1, y1 - y0, ya - y1];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; continue; }
      var r = q[i] / p[i];
      if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return true;
  }
  // a quadratic curve from (x1, y1) through control (cx, cy) to (x2, y2) as n straight pieces
  function curvePoints(c, n) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
      out.push([a * c.x1 + b * c.cx + d * c.x2, a * c.y1 + b * c.cy + d * c.y2]);
    }
    return out;
  }
  function polylineMeetsBox(pts, b, pad) {
    for (var i = 1; i < pts.length; i++) if (segmentMeetsBox(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], b, pad)) return true;
    return false;
  }
  function boundsOf(pts) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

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
      // only counts as written: a term worked out from a product, a quotient or a power gets no tiles (workedOut)
      for (i = 0; i < side.terms.length; i++) {
        t = side.terms[i];
        if (workedOut(t)) return refuse('tiles', 'worked-out', spanOf(t));
      }
      for (i = 0; i < side.groups.length; i++) {
        g = side.groups[i];
        if (g.multiplier.d !== 1) return refuse('tiles', 'fraction-multiplier', spanOf(g));
        if (g.multiplier.n === 0) return refuse('tiles', 'zero-copies', spanOf(g));
        // 4(x + 1)/2 as written is 4 copies divided by 2, which tiles can't show (2 copies would already be
        // simplified), so no tiles until the parentheses are opened
        if (g.divided) return refuse('tiles', 'divided', spanOf(g));
        if (copiesWorkedOut(g, T.normalized)) return refuse('tiles', 'worked-out', spanOf(g));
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
      var unit = C.unit, xl = r2(unit * C.xLength), margin = C.margin, pad = C.framePad, tap = tapMin(P.C);
      // the tap targets (explore.targets.minSize) reach past the tiles: room for them inside the picture
      var edgeX = Math.max(margin, tap > unit ? C.termGap / 2 : 0), edgeY = Math.max(margin, (tap - unit) / 2), room = P.W - 2 * edgeX;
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
      var blocks = blocksOf(side, groups), items = [], hasTop = false;
      blocks.forEach(function (b) {
        if (!b.group) { var c = cluster(b.terms[0], 1, Math.abs(b.terms[0].value.n), room); items.push({ cluster: c, w: c.w, h: c.h }); return; }
        var gr = b.group, copies = Math.abs(gr.multiplier.n), neg = gr.factor.n < 0;
        // a frame is wide enough for its minus tab and its "1 of 3" badge (in both states, so no tile moves)
        var least = (neg ? TAB_X + TAB_W : 0) + (copies > 1 ? (neg ? 8 : TAB_X) + BADGE_W + 8 : (neg ? 8 : 0));
        if (neg || copies > 1) hasTop = true;
        for (var k = 1; k <= copies; k++) {
          var inner = b.terms.map(function (term) { return cluster(term, k, Math.abs(term.coef.n), room - 2 * pad); });
          var f = flowTap(inner, room - 2 * pad, C.termGap, C.rowGap, tap);
          items.push({ group: gr, copy: k, copies: copies, inner: inner, w: r2(Math.min(room, Math.max(f.w + 2 * pad, least))), h: r2(f.h + 2 * pad) });
        }
      });
      if (narrow) return refuse('tiles', 'too-narrow');
      // with opts.pair (even null), every row has room under it for the line that joins a zero pair, so picking a
      // pair (or a different one) never moves a tile
      var pairing = P.opts.pair !== undefined, rowGap = pairing ? Math.max(C.rowGap, PAIR_GAP) : C.rowGap;
      var used = flowTap(items, room, C.termGap, rowGap, tap);
      var ox = edgeX, oy = Math.max(edgeY, margin + (hasTop ? TAB_H / 2 : 0));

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
          var lw = c.kind === 'x2' ? 30 : 18, ly = y + (c.kind === 'x2' ? 16 : 13);
          s.label = { text: letterPart(term.variable, term.power), x: r2(x + w / 2), y: r2(ly),
            back: sign < 0 ? { x: r2(x + w / 2 - lw / 2), y: r2(ly - 9), w: lw, h: 18 } : null };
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
          var br = { type: 'bracket', groupId: gr.id, copy: it.copy, copies: it.copies, paren: gr.paren,
            x: r2(x0), y: r2(y0), w: it.w, h: it.h,
            badge: { sign: neg ? -1 : 1, multiplier: { n: Math.abs(gr.factor.n), d: gr.factor.d }, copy: it.copy, copies: it.copies,
              label: it.copies > 1 ? { key: 'pic-tiles-copy', params: { copy: it.copy, copies: it.copies } } : null,
              box: it.copies > 1 ? { x: r2(x0 + it.w - 8 - BADGE_W), y: r2(y0 - BADGE_H / 2), w: BADGE_W, h: BADGE_H } : null },
            tab: neg ? { x: r2(x0 + TAB_X), y: r2(y0 - TAB_H / 2), w: TAB_W, h: TAB_H,
              minus: { x: r2(x0 + TAB_X + (TAB_W - TAB_BAR_W) / 2), y: r2(y0 - TAB_BAR_H / 2), w: TAB_BAR_W, h: TAB_BAR_H } } : null };
          if (P.opts.focus != null && P.opts.focus === gr.id) br.focus = true;
          shapes.push(br);
        }
        it.inner.forEach(function (c) { emit(c, x0 + pad + c.x, y0 + pad + c.y, gr); });
      });

      // 3b. A zero pair: one tile of each picked term, joined by a line with a "0" on it. Nothing moves.
      var width = r2(ox + used.w + edgeX), height = r2(oy + used.h + (pairing ? rowGap : 0) + edgeY), pair = null;
      if (pairing) {
        pair = pairOf(side, P.opts.pair);
        if (pair && pair.ok) pairShape(pair);
      }
      // The line runs in the gap under the row of the term written first (E): down from E's last tile, along the
      // gap, then to a tile of the other term (L): up to a tile of L's last tile row when L is in the same row
      // (nothing is under a cluster's last tile row in its row), or down to L's first tile when L is in the next
      // row (a cluster starts at the top of its row). Rows further down are crossed (the line has a halo).
      function pairShape(pr) {
        var at = {}, k;
        items.forEach(function (it, i) { if (it.cluster && (it.cluster.t.id === pr.a || it.cluster.t.id === pr.b)) at[it.cluster.t.id] = i; });
        var iE = Math.min(at[pr.a], at[pr.b]), iL = Math.max(at[pr.a], at[pr.b]), E = items[iE], L = items[iL];
        var same = E.y === L.y, rowBottom = 0;
        items.forEach(function (it) { if (it.y === E.y) rowBottom = Math.max(rowBottom, it.y + it.h); });
        var cE = E.cluster, cL = L.cluster, kE = cE.count, kL = same ? (cL.rows - 1) * cL.cols + 1 : 1;
        var tE = null, tL = null;
        for (k = 0; k < shapes.length; k++) {
          if (shapes[k].slot === cE.t.id + '/c1/n' + kE) tE = shapes[k];
          if (shapes[k].slot === cL.t.id + '/c1/n' + kL) tL = shapes[k];
        }
        tE.paired = true; tL.paired = true;
        var ex = r2(tE.x + tE.w / 2), lx = r2(tL.x + tL.w / 2), gy = r2(oy + rowBottom + rowGap / 2);
        var path = [[ex, r2(tE.y + tE.h)], [ex, gy], [lx, gy], [lx, same ? r2(tL.y + tL.h) : tL.y]];
        var bx = r2(clamp((ex + lx) / 2 - PAIR_BADGE_W / 2, margin, width - margin - PAIR_BADGE_W));
        var badge = { x: bx, y: r2(gy - PAIR_BADGE_H / 2), w: PAIR_BADGE_W, h: PAIR_BADGE_H };
        var box = boundsOf(path.concat([[badge.x, badge.y], [badge.x + badge.w, badge.y + badge.h]]));
        pr.slots = [tE.slot, tL.slot];
        shapes.push({ type: 'pair', a: pr.a, b: pr.b, slots: pr.slots.slice(), like: pr.like, path: path, badge: badge, label: '0',
          x: r2(box.x), y: r2(box.y), w: r2(box.w), h: r2(box.h) });
      }

      // 4. The same picture in words, counting the same tiles.
      function tileWords(term, q) {
        var cnt = Math.abs(q.n), kind = kindOf(term.power);
        return { key: 'pic-tiles-' + kind + (q.n < 0 ? '-neg' : '') + (cnt === 1 ? '-1' : '-n'),
          params: kind === '1' ? { n: cnt } : { n: cnt, letter: term.variable } };
      }
      // "with the parentheses opened", or "with the signs worked out" when the only groups opened are a minus
      // before a negative (x − −3 has no parentheses)
      var ok2 = openedKinds(side, st), text = [{ key: ok2.paren ? 'pic-tiles-opened' : (ok2.any ? 'pic-tiles-signs' : 'pic-tiles') }];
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

      var out = { ok: true, version: VERSION, kind: 'tiles', side: 0, state: st.name, open: st.ids.slice(),
        width: width, height: height, unit: unit, shapes: shapes, text: text };
      if (pairing) out.pair = pair;
      return out;
    });
  }
  // opts.pair checked against the line: { ok: true, a, b, like } for two terms of one kind with opposite signs,
  // outside parentheses (the zero pairs StepCheck.rewrite can take away), else { ok: false, reason }; null for none
  function pairOf(side, pr) {
    if (pr === null) return null;
    var terms = index(side.terms), ta = pr && typeof pr === 'object' ? terms[pr.a] : null, tb = pr && typeof pr === 'object' ? terms[pr.b] : null;
    if (!ta || !tb) return { ok: false, reason: 'no-such-term' };
    if (ta === tb) return { ok: false, reason: 'same-term' };
    if (ta.group || tb.group) return { ok: false, reason: 'in-group' };
    if (ta.like !== tb.like) return { ok: false, reason: 'not-like' };
    if (!ta.value.n || !tb.value.n) return { ok: false, reason: 'zero-term' };
    if ((ta.value.n < 0) === (tb.value.n < 0)) return { ok: false, reason: 'same-sign' };
    return { ok: true, a: ta.id, b: tb.id, like: ta.like };
  }

  // -------------------------------------------------------------- term groups
  // One bin per kind of term in first-appearance order, each with its terms in written order (never combined).
  // Terms inside parentheses that aren't opened yet stay together as one chip in a "still in parentheses" bin.
  // With opts.sorted (explore mode: the terms the student has sorted so far, in the order sorted), only those
  // terms are in their bins, and a bin shows up when its first term is sorted. Every other term waits in a "Not
  // sorted yet" tray on top, in written order, with no kind of its own: no kind color, no data-like, and words
  // that list the terms only. So the picture shows the grouping the student has made, never more.
  function termGroups(T, opts) {
    return guard('termGroups', function () {
      var P = prepare(T, 'termGroups', opts);
      if (P.fail) return P.fail;
      var side = P.side, st = P.state, groups = index(side.groups), terms = index(side.terms), m = P.C.tiles.margin, W = P.W;
      var free = function (id) { return !!terms[id] && !waits(groups[terms[id].group], st); };
      var sorting = P.opts.sorted != null && typeof P.opts.sorted === 'object', rank = {}, sortedIds = [];
      if (sorting) {
        var given = isArray(P.opts.sorted) ? P.opts.sorted : side.terms.map(function (t) { return t.id; }).filter(function (id) { return P.opts.sorted[id] === true; });
        given.forEach(function (id) { if (typeof id === 'string' && free(id) && !(id in rank)) { rank[id] = sortedIds.length; sortedIds.push(id); } });
      }
      // Only numbers as written (the same rule as tiles, workedOut): a chip and its words show a term's number, so a
      // line with a term worked out from a product, a quotient or a power gets no term groups, in either state (rule 2:
      // "Simplify 2 · 3 + x − x" drew the chip 6, its answer). A group needs no such rule: while it waits its chip and
      // words are the group as written ("2 · 3(x + 1)", "4 copies of a group of …, divided by 2"), and its terms show
      // their numbers only in the opened state, which draws the opened line.
      for (var i = 0; i < side.terms.length; i++) if (workedOut(side.terms[i], true)) return refuse('termGroups', 'worked-out', spanOf(side.terms[i]));
      function chipOf(t, plain) {
        return { type: 'chip', role: 'term', termId: t.id, groupId: t.group, like: plain ? null : t.like, kind: plain ? 'unsorted' : kindOf(t.power),
          sign: t.value.n < 0 ? -1 : (t.value.n > 0 ? 1 : 0), text: termText(t.value, t.variable, t.power, t.written) };
      }
      var bins = [];
      side.likes.forEach(function (L) {
        var members = L.termIds.filter(function (id) { return free(id) && (!sorting || id in rank); });
        if (!members.length) return;
        bins.push({ bin: L.like, L: L, kind: kindOf(L.power), label: kindName(L), members: members,
          first: sorting ? Math.min.apply(null, members.map(function (id) { return rank[id]; })) : 0,
          chips: members.map(function (id) { return chipOf(terms[id], false); }) });
      });
      if (sorting) {
        bins.sort(function (a, b) { return a.first - b.first; });
        var waiting = side.terms.filter(function (t) { return free(t.id) && !(t.id in rank); });
        if (waiting.length) {
          bins.unshift({ bin: 'unsorted', L: null, kind: 'unsorted', label: { key: 'pic-bin-unsorted', params: {} }, members: waiting.map(function (t) { return t.id; }),
            chips: waiting.map(function (t) { return chipOf(t, true); }) });
        }
      }
      function groupBin(name, list) {
        if (!list.length) return;
        bins.push({ bin: name, L: null, kind: 'group', label: { key: 'pic-bin-' + name, params: {} },
          members: list.map(function (g) { return g.id; }), groups: list, chips: list.map(function (g) {
            return { type: 'chip', role: 'group', termId: null, termIds: g.termIds.slice(), groupId: g.id, like: null, kind: 'group', sign: g.factor.n < 0 ? -1 : 1, text: groupChipText(g) };
          }) });
      }
      // A group as written, without the + in front ("+ 2(x + 1)" is "2(x + 1)") and with its − next to it. A
      // chip must read alone the way the engine reads it inside the line, and math.js reads a double sign before
      // a division differently alone: "− −3/4x" alone is 3/(4x). So after a double sign, a division goes in
      // parentheses: "−(−3/4x)".
      function groupChipText(g) {
        var raw = pretty(T.normalized.slice(g.start, g.end).trim());
        if (/^\+ /.test(raw)) raw = raw.slice(2);
        if (/^− [^−+]/.test(raw)) return MINUS + raw.slice(2);
        var dbl = /^− ([−+].*)$/.exec(raw);
        if (dbl && dbl[1].indexOf('/') >= 0) return MINUS + '(' + dbl[1] + ')';
        return raw;
      }
      // a group in words, for the text description, the way its chip is written: "take away a group of 1 x, 2",
      // "4 copies of a group of 1 x, 1, divided by 2" for 4(x + 1)/2 (never the simplified "2 copies"). A whole
      // number written before the parentheses is how many copies; every other number written next to them
      // follows in written order, as written ("times 0.5", "divided by 2").
      function groupWords(g) {
        var list = g.termIds.map(function (id) { var t = terms[id]; return spoken(t.coef, t.variable, t.power, t.written); });
        if (!g.paren) return { key: 'pic-group-flip', params: { term: list[0] } };
        var nums = g.numbers || [], first = nums[0], take = g.sign < 0, copies = 1;
        if (first && !first.den && first.written === 'integer' && first.q.d === 1 && first.end <= g.open) {
          copies = Math.abs(first.q.n);
          if (first.q.n < 0) take = !take;
          nums = nums.slice(1);
        }
        var base = copies === 1 ? { key: take ? 'pic-group-take' : 'pic-group', params: { list: list } } :
          { key: take ? 'pic-group-copies-take' : 'pic-group-copies', params: { n: copies, list: list } };
        if (!nums.length) return base;
        return { key: 'pic-group-then', params: { group: base, steps: nums.map(function (k) {
          return { key: k.den ? 'pic-group-divided' : 'pic-group-times', params: { n: spoken(k.q, null, 0, k.written) } };
        }) } };
      }
      groupBin('parens', side.groups.filter(function (g) { return waits(g, st) && g.paren; }));
      groupBin('flip', side.groups.filter(function (g) { return waits(g, st) && !g.paren; }));

      var shapes = [], y = m, room = W - 2 * m - 2 * BIN_PAD;
      bins.forEach(function (b) {
        b.chips.forEach(function (c) { fitChip(c, room, c.text); });
        var f = flowTap(b.chips, room, CHIP_GAP, CHIP_GAP, tapMin(P.C)), h = r2(BIN_PAD + BIN_HEAD + f.h + BIN_PAD), ix = m + BIN_PAD, iy = y + BIN_PAD;
        var icon = b.kind === 'x2' ? { x: ix, y: iy, w: 18, h: 18 } : b.kind === 'x' ? { x: ix + 6, y: iy, w: 6, h: 18 } :
          b.kind === '1' ? { x: ix + 6, y: iy + 6, w: 6, h: 6 } : null;
        shapes.push({ type: 'bin', bin: b.bin, like: b.L ? b.L.like : null, kind: b.kind, label: b.label, members: b.members.slice(),
          x: m, y: r2(y), w: W - 2 * m, h: h, icon: icon, labelAt: { x: ix + (icon ? 26 : 0), y: r2(iy + 9) } });
        b.chips.forEach(function (c) { c.x = r2(m + BIN_PAD + c.x); c.y = r2(y + BIN_PAD + BIN_HEAD + c.y); shapes.push(c); });
        y += h + BIN_GAP;
      });

      var text = [{ key: 'pic-groups' }];
      bins.forEach(function (b) {
        // the groups still waiting, one sentence each, saying what is in them
        if (b.groups) { b.groups.forEach(function (g) { text.push({ key: 'pic-bin-' + b.bin + '-say', params: { group: groupWords(g) } }); }); return; }
        text.push({ key: 'pic-bin-say', params: { name: b.label, list: b.members.map(function (id) {
          var t = terms[id];
          return spoken(t.value, t.variable, t.power, t.written);
        }) } });
      });
      var out = { ok: true, version: VERSION, kind: 'termGroups', side: 0, state: st.name, open: st.ids.slice(),
        width: W, height: r2(Math.max(y - BIN_GAP, m) + m), shapes: shapes, text: text };
      if (sorting) {
        out.sorted = sortedIds;
        out.unsorted = side.terms.filter(function (t) { return free(t.id) && !(t.id in rank); }).map(function (t) { return t.id; });
      }
      return out;
    });
  }

  // -------------------------------------------------------------- coefficient number line
  // One kind of term (opts.like): start at 0, one signed jump per term in written order, end at the total.
  // Jumps right go above the line (solid), jumps left go below it (dashed). With opts.hideEnd the last jump
  // is drawn as an arrow off the line and nothing shows where it lands (end.v is null).
  //
  // Positions are exact fractions, and the end is the engine's own total. Drawing order: the line and its ticks,
  // the end ring, the start dot (inside the ring when the end is 0), the jumps (so every arrowhead shows, even
  // the last one over the end ring), then the tick labels on a patch of the page color, so a jump passing
  // under a number never strikes it through. Jump labels are placed one by one so they never touch another
  // label, a jump, an arrowhead or a tick label: first right above (or below) their own jump, then slid along
  // it, then lifted a little further out.
  function arrowHead(x, y, dx, dy) {
    var len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, bx = x - ux * 7, by = y - uy * 7;
    return [[r2(x), r2(y)], [r2(bx - uy * 3.5), r2(by + ux * 3.5)], [r2(bx + uy * 3.5), r2(by - ux * 3.5)]];
  }
  // label every 1st, 2nd, 5th, 10th, 20th, 50th, ... tick: the first stride that keeps at most maxLabels labels
  // and leaves room for the widest one
  function labelStride(count, maxLabels, tickPx, need) {
    for (var p = 1; p <= 1e9; p *= 10) {
      var fs = [1, 2, 5];
      for (var i = 0; i < fs.length; i++) {
        var e = fs[i] * p;
        if (Math.ceil(count / e) <= Math.max(1, maxLabels) && e * tickPx >= need) return e;
      }
    }
    return 1e10;
  }
  // a text label's box: centered on x, sitting on the baseline y
  function textBox(x, y, w, font) { return { x: r2(x - w / 2 - 2), y: r2(y - font), w: r2(w + 4), h: font + 4 }; }
  // opts.lesson (step R6's review: the picture beside a lesson's idea): the number at both ends of every arrow is on the
  // line, all the arrows are over it (so no number cuts one), the longest one outside, and there is no title
  function numberLine(T, opts) {
    return guard('numberLine', function () {
      var P = prepare(T, 'numberLine', opts);
      if (P.fail) return P.fail;
      var lesson = !!(P.opts && P.opts.lesson), side = P.side, st = P.state, NL = P.C.numberLine, m = P.C.tiles.margin, W = P.W, o = P.opts, i, v;
      var groups = index(side.groups), terms = index(side.terms), L = null;
      for (i = 0; i < side.likes.length; i++) {
        if (o.like == null ? i === 0 : side.likes[i].like === o.like) { L = side.likes[i]; break; }
      }
      if (!L) return refuse('numberLine', 'no-such-kind');
      var ts = L.termIds.map(function (id) { return terms[id]; }), kind = kindOf(L.power);
      for (i = 0; i < ts.length; i++) {
        var g = ts[i].group ? groups[ts[i].group] : null;
        // a minus before a negative (x − −3) has no parentheses to open: its words say so
        if (waits(g, st)) return refuse('numberLine', g.paren ? 'closed-group' : 'closed-flip', spanOf(g));
      }
      if (NL.wholeOnly) for (i = 0; i < ts.length; i++) if (ts[i].value.d !== 1) return refuse('numberLine', 'not-whole', spanOf(ts[i]));

      var hide = !!o.hideEnd, atQ = { n: 0, d: 1 }, jumps = [];
      for (i = 0; i < ts.length; i++) {
        var toQ = qAdd(atQ, ts[i].value);
        if (!toQ) return refuse('numberLine', 'too-far');
        jumps.push({ t: ts[i], from: qVal(atQ), to: qVal(toQ), by: qVal(ts[i].value) });
        atQ = toQ;
      }
      var written = writtenOf(ts), total = qVal(L.total), last = jumps[jumps.length - 1], seen = [0];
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
      var x0 = m + NL_SIDE, span = W - 2 * m - 2 * NL_SIDE, perUnit = span / (hi - lo);
      function sx(q) { return r2(x0 + (q - lo) * perUnit); }

      // 1. Ticks and their labels. 0 (the start) and the end always have a label; the others every few ticks.
      var count = Math.round((hi - lo) / step) + 1, endV = hide ? null : total, widest = 0, ticks = [];
      for (v = lo; v <= hi; v += step) widest = Math.max(widest, textWidth(numText({ n: v, d: 1 }), NL_END_FONT));
      var every = labelStride(count, NL.maxLabels, step * perUnit, widest + 4 + NL_TICK_GAP);
      var endText = hide ? null : numText(L.total, written);
      function isStop(q) { return jumps.some(function (j) { return j.from === q || (!hide && j.to === q); }); }
      for (v = lo; v <= hi; v += step) {
        var isEnd = endV !== null && v === endV, regular = Math.round(v / step) % every === 0;
        var show = isEnd || v === 0 || (regular && (endV === null || Math.abs(v - endV) >= every * step)), at = lesson && isStop(v);
        ticks.push({ v: v, x: sx(v), label: show || at ? (isEnd ? endText : numText({ n: v, d: 1 })) : null, end: isEnd, stop: at || v === 0 });
      }
      if (endV !== null && !ticks.some(function (tk) { return tk.end; })) {   // the end between two ticks gets a tick of its own
        ticks.push({ v: endV, x: sx(endV), label: endText, end: true });
        ticks.sort(function (a, b) { return a.v - b.v; });
      }
      // label boxes, in coordinates where the line is at y = 0 (up is negative); the end label drops to a second
      // row when it would touch another label (an end right next to 0)
      var labels = [];
      if (lesson) ticks.forEach(function (tk) {   // a number between two arrows' ends gives way to them
        if (tk.label === null || tk.end || tk.stop) return;
        var w1 = textWidth(tk.label, NL_TICK_FONT);
        if (ticks.some(function (b) { return b !== tk && b.label !== null && (b.end || b.stop) && Math.abs(b.x - tk.x) < (w1 + textWidth(b.label, b.end ? NL_END_FONT : NL_TICK_FONT)) / 2 + NL_TICK_GAP; })) tk.label = null;
      });
      ticks.forEach(function (tk) {
        if (tk.label === null) return;
        var font = tk.end ? NL_END_FONT : NL_TICK_FONT, w = textWidth(tk.label, font);
        labels.push({ v: tk.v, x: tk.x, y: NL_TICK_BASE, text: tk.label, end: tk.end, font: font, w: w, box: textBox(tk.x, NL_TICK_BASE, w, font) });
      });
      labels.forEach(function (a) {
        if (!a.end) return;
        if (labels.some(function (b) { return b !== a && boxesMeet(a.box, b.box, 1); })) {
          a.y = NL_TICK_BASE + NL_END_FONT + 4;
          a.box = textBox(a.x, a.y, a.w, a.font);
        }
      });

      // (a lesson's line with two arrows' ends too near for their numbers: another line is drawn instead)
      if (lesson && labels.some(function (a, i) { return labels.some(function (b, k) { return k > i && boxesMeet(a.box, b.box, 0); }); })) return refuse('numberLine', 'too-narrow');

      // 2. Jumps. Each side stacks its jumps in written order, one level further out each time.
      var nA = 0, nB = 0;
      jumps.forEach(function (j, k) {
        j.detached = hide && k === jumps.length - 1;
        if (!j.detached) j.level = j.by < 0 && !lesson ? nB++ : nA++;
      });
      if (lesson && !hide) jumps.slice().sort(function (a, b) { return Math.abs(a.by) - Math.abs(b.by); }).forEach(function (j, k) { j.level = k; });
      if (hide) last.level = nA++;
      var obstacles = [];   // { pts } a line or curve, { box } an arrowhead or a ring
      jumps.forEach(function (j) {
        var x1 = sx(j.from), h;
        j.x1 = x1;
        if (j.by === 0) {                                     // a zero term: a small ring, no move
          h = NL_ABOVE + NL_LEVEL * j.level;
          j.ring = { x: x1, y: -h, r: 4.5 };
          j.out = h + 4.5 + 1; j.at = x1; j.up = true; j.slide = 0;
          obstacles.push({ box: { x: x1 - 5.5, y: -h - 5.5, w: 11, h: 11 } });
        } else if (j.detached) {                              // hidden end: an arrow off the line, no landing
          var dir = j.by > 0 ? 1 : -1, len = Math.max(8, Math.min(NL_DETACHED, dir > 0 ? W - m - 4 - x1 : x1 - m - 4));
          h = NL_ABOVE + NL_LEVEL * j.level;
          j.line = { x1: x1, y1: 0, x2: x1, y2: -h, x3: r2(x1 + dir * len), y3: -h };
          j.arrow = arrowHead(x1 + dir * len, -h, dir, 0);
          j.out = h + 1; j.at = x1 + dir * len / 2; j.up = true; j.slide = len / 4;
          obstacles.push({ pts: [[x1, 0], [x1, -h], [x1 + dir * len, -h]] }, { box: boundsOf(j.arrow) });
        } else {
          var x2 = sx(j.to), up = j.by > 0 || lesson, mx = (x1 + x2) / 2;
          h = (up ? NL_ABOVE : NL_BELOW) + NL_LEVEL * j.level;
          var cy = up ? -2 * h : 2 * h;
          j.path = { x1: x1, y1: 0, cx: r2(mx), cy: r2(cy), x2: x2, y2: 0 };
          j.arrow = arrowHead(x2, 0, x2 - mx, -cy);
          j.out = h; j.at = mx; j.up = up; j.slide = Math.abs(x2 - x1) / 4;
          obstacles.push({ pts: curvePoints(j.path, 32) }, { box: boundsOf(j.arrow) });
        }
      });
      function blocked(b) {
        for (var k = 0; k < placed.length; k++) if (boxesMeet(b, placed[k], 1)) return true;
        for (k = 0; k < obstacles.length; k++) {
          var ob = obstacles[k];
          if (ob.box ? boxesMeet(b, ob.box, 1) : polylineMeetsBox(ob.pts, b, 1.5)) return true;
        }
        return false;
      }
      // 3. Jump labels, in written order, after every jump is known.
      var placed = labels.map(function (a) { return a.box; });
      jumps.forEach(function (j) {
        var t = j.t, label = termText(t.value, t.variable, t.power, t.written, true), lw = textWidth(label, NL_JUMP_FONT);
        var shifts = [0], k, r, box = null, lx = 0, ly = 0;
        if (j.slide >= 4) shifts = [0, -j.slide / 2, j.slide / 2, -j.slide, j.slide];
        for (r = 0; r < 400 && !box; r++) {
          for (k = 0; k < shifts.length && !box; k++) {
            var cx = clamp(j.at + shifts[k], m + lw / 2 + 2, W - m - lw / 2 - 2);
            var off = j.out + NL_LABEL_GAP + r * NL_RAISE;
            var base = j.up ? -off - 4 : off + NL_JUMP_FONT;   // the label's baseline
            var b = textBox(cx, base, lw, NL_JUMP_FONT);
            if (!blocked(b)) { box = b; lx = cx; ly = base; }
          }
        }
        if (!box) { lx = clamp(j.at, m + lw / 2 + 2, W - m - lw / 2 - 2); ly = j.up ? -j.out - 4 : j.out + NL_JUMP_FONT; box = textBox(lx, ly, lw, NL_JUMP_FONT); }
        placed.push(box);
        j.label = label; j.labelAt = { x: r2(lx), y: ly }; j.labelBox = box;
      });

      // 4. How tall it is, then everything moved down so the line sits under the title and the jumps above.
      var top = -NL_END_R - 2, bottom = NL_TICK_BASE + 4;
      labels.forEach(function (a) { bottom = Math.max(bottom, a.box.y + a.box.h); });
      jumps.forEach(function (j) {
        top = Math.min(top, j.labelBox.y); bottom = Math.max(bottom, j.labelBox.y + j.labelBox.h);
        if (j.path) { top = Math.min(top, j.up ? -j.out : 0); bottom = Math.max(bottom, j.up ? 0 : j.out); }
        if (j.ring) top = Math.min(top, j.ring.y - 6);
        if (j.line) top = Math.min(top, j.line.y2 - 1);
        if (j.arrow) j.arrow.forEach(function (p) { top = Math.min(top, p[1]); bottom = Math.max(bottom, p[1]); });
      });
      var axisY = r2(m + (lesson ? 0 : NL_TITLE + 2) - top), height = r2(axisY + bottom + m);
      function Y(y) { return r2(y + axisY); }

      var shapes = lesson ? [] : [{ type: 'title', like: L.like, kind: kind, label: kindName(L), x: m, y: m, w: W - 2 * m, h: NL_TITLE, at: { x: m, y: m + 9 } }];
      shapes.push({ type: 'axis', like: L.like, kind: kind, min: lo, max: hi, step: step, every: every,
        x1: sx(lo), x2: sx(hi), y: axisY, ticks: ticks });
      shapes.push({ type: 'end', v: endV, x: endV === null ? null : sx(endV), y: axisY, r: NL_END_R });
      shapes.push({ type: 'start', v: 0, x: sx(0), y: axisY, r: NL_START_R });
      jumps.forEach(function (j) {
        var t = j.t, s = { type: 'jump', termId: t.id, groupId: t.group, like: L.like, kind: kind, from: j.from, to: j.detached ? null : j.to,
          by: j.by, side: j.by > 0 || (lesson && j.by < 0) ? 'above' : (j.by < 0 ? 'below' : 'stay'), dashed: j.by < 0, zero: j.by === 0, detached: !!j.detached,
          label: j.label, path: null, line: null, ring: null, arrow: null, labelAt: { x: j.labelAt.x, y: Y(j.labelAt.y) },
          labelBox: { x: j.labelBox.x, y: Y(j.labelBox.y), w: j.labelBox.w, h: j.labelBox.h } };
        if (j.ring) s.ring = { x: j.ring.x, y: Y(j.ring.y), r: j.ring.r };
        if (j.path) s.path = { x1: j.path.x1, y1: axisY, cx: j.path.cx, cy: Y(j.path.cy), x2: j.path.x2, y2: axisY };
        if (j.line) s.line = { x1: j.line.x1, y1: axisY, x2: j.line.x2, y2: Y(j.line.y2), x3: j.line.x3, y3: Y(j.line.y3) };
        if (j.arrow) s.arrow = j.arrow.map(function (p) { return [p[0], Y(p[1])]; });
        shapes.push(s);
      });
      shapes.push({ type: 'tickLabels', like: L.like, labels: labels.map(function (a) {
        return { v: a.v, x: a.x, y: Y(a.y), text: a.text, end: a.end, box: { x: a.box.x, y: Y(a.box.y), w: a.box.w, h: a.box.h } };
      }) });

      var text = [{ key: 'pic-nl', params: { name: kindName(L) } }, { key: 'pic-nl-start' }];
      jumps.forEach(function (j) {
        var n = numText({ n: Math.abs(j.t.value.n), d: j.t.value.d }, j.t.written);
        text.push(j.by > 0 ? { key: 'pic-nl-right', params: { n: n } } : j.by < 0 ? { key: 'pic-nl-left', params: { n: n } } : { key: 'pic-nl-stay' });
      });
      if (hide) text.push({ key: 'pic-nl-ask' });
      else text.push({ key: L.total.n < 0 ? 'pic-nl-end-neg' : 'pic-nl-end', params: { n: numText({ n: Math.abs(L.total.n), d: L.total.d }, written) } });

      return { ok: true, version: VERSION, kind: 'numberLine', side: 0, state: st.name, open: st.ids.slice(), like: L.like,
        total: hide ? null : total, width: W, height: height, shapes: shapes, text: text };
    });
  }

  // -------------------------------------------------------------- symbols
  // The line as chips: one per term (with its own sign), the parts of each group (sign, number, parentheses)
  // and the relation signs. As written, the chips join back into the normalized text exactly (chip.before is
  // the space in front of each chip). An opened group shows its terms with the signs applied instead, written
  // the way normalize() writes them (0x as 0*x), so the opened line can be read back as normalized text.
  // A term chip also has op ('+', '-' or '' for none) and body, its text after the operator: math.js reads a
  // chip that starts with an operator before −a/b·x differently alone ("+ -1/2x" alone is −1/(2x)), so a chip
  // read alone or reused later is read as op applied to body ("-1/2x" alone is (−1/2)x).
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
              var body = t.value.n === 0 && t.power ? '0*' + letterPart(t.variable, t.power, true) : termBody(t.value, t.variable, t.power, t.written, true);
              var neg = t.value.n < 0;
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
      var joined = '', focus = P.opts.focus;
      chips.forEach(function (c) {
        joined += c.before + c.text;
        if (focus != null && c.groupId === focus) c.focus = true;
        if (c.role === 'term') {
          var opm = /^([+-]) (.*)$/.exec(c.text);
          c.op = opm ? opm[1] : '';
          c.body = opm ? opm[2] : c.text;
        }
        c.show = pretty(c.text);
        fitChip(c, W - 2 * m, c.show);
      });
      var tap = tapMin(P.C), ey = Math.max(m, (tap - CHIP_H) / 2), used = flowTap(chips, W - 2 * m, 4, CHIP_GAP, tap);   // room for the tap targets
      chips.forEach(function (c) { c.x = r2(m + c.x); c.y = r2(ey + c.y); });
      // "Written as …" only for what the student wrote; an opened line says how it was changed
      var paren = false, any = false;
      T.sides.forEach(function (sd) { var k = openedKinds(sd, st); if (k.paren) paren = true; if (k.any) any = true; });
      var key = paren ? 'pic-symbols-opened' : (any ? 'pic-symbols-signs' : 'pic-symbols');
      return { ok: true, version: VERSION, kind: 'symbols', side: null, state: st.name, open: st.ids.slice(), joined: joined,
        width: r2(used.w + 2 * m), height: r2(used.h + 2 * ey), shapes: chips, text: [{ key: key, params: { expr: pretty(joined) } }] };
    });
  }

  // -------------------------------------------------------------- shapes with labels (V2)
  // One shape per term in written order, whatever its number: x² a big square, x a long bar, a number a small
  // square (the tiles' shapes), with the term written under it. It shows what kind each term is, so it works
  // where tiles can't be drawn (13x). A negative term has the tiles' stripes and minus sign; a term with 0
  // copies is the shape's outline. No shapes for x³ or two letters (no shape of their own), or while
  // parentheses wait to be opened (the terms inside aren't what they will be yet).
  function shapes(T, opts) {
    return guard('shapes', function () {
      var P = prepare(T, 'shapes', opts);
      if (P.fail) return P.fail;
      var side = P.side, st = P.state, C = P.C.shapes, groups = index(side.groups), m = P.C.tiles.margin, W = P.W, i, t, letter = null;
      var whole = { start: side.start, end: side.end };
      for (i = 0; i < side.terms.length; i++) {
        t = side.terms[i];
        if (t.variable && letter && t.variable !== letter) return refuse('shapes', 'two-letters', whole);
        if (t.variable) letter = t.variable;
      }
      for (i = 0; i < side.terms.length; i++) if (side.terms[i].power > 2) return refuse('shapes', 'power-above-2', spanOf(side.terms[i]), { letter: side.terms[i].variable });
      for (i = 0; i < side.groups.length; i++) {
        if (waits(side.groups[i], st)) return refuse('shapes', side.groups[i].paren ? 'closed-group' : 'closed-flip', spanOf(side.groups[i]));
      }
      var room = W - 2 * m, top = C.pad + C.long + SHAPE_LABEL_GAP, h = r2(Math.max(C.minSize, top + SHAPE_FONT + 4 + C.pad)), cards = [];
      for (i = 0; i < side.terms.length; i++) {
        t = side.terms[i];
        var kind = kindOf(t.power), bw = kind === 'x2' ? C.long : C.unit, bh = kind === '1' ? C.unit : C.long;
        var label = termText(t.value, t.variable, t.power, t.written), w = r2(Math.max(C.minSize, bw + 2 * C.pad, textWidth(label, SHAPE_FONT) + 2 * C.pad + 4));
        if (w > room) return refuse('shapes', 'too-narrow', spanOf(t));
        cards.push({ t: t, kind: kind, bw: bw, bh: bh, label: label, w: w, h: h });
      }
      var used = flow(cards, room, C.gap, C.gap), hatchStep = P.C.tiles.hatchStep, out = [];
      cards.forEach(function (c) {
        var x = r2(m + c.x), y = r2(m + c.y), q = c.t.value, sign = q.n < 0 ? -1 : (q.n > 0 ? 1 : 0);
        var body = { x: r2(x + (c.w - c.bw) / 2), y: r2(y + C.pad + (C.long - c.bh) / 2), w: c.bw, h: c.bh };
        out.push({ type: 'shape', shape: c.kind, letter: c.kind === '1' ? null : c.t.variable, sign: sign, zero: sign === 0, termId: c.t.id,
          groupId: c.t.group, like: c.t.like, x: x, y: y, w: c.w, h: c.h, body: body,
          hatch: sign < 0 ? hatch(body.x, body.y, body.w, body.h, hatchStep) : [], minus: sign < 0 ? minusBar(body.x, body.y, body.w, body.h) : null,
          label: { text: c.label, x: r2(x + c.w / 2), y: r2(y + top + SHAPE_FONT / 2 + 2) } });
      });
      var text = [{ key: 'pic-shapes' }];
      side.terms.forEach(function (term) {
        text.push({ key: 'pic-shape-' + kindOf(term.power), params: { term: spoken(term.value, term.variable, term.power, term.written), letter: term.variable } });
      });
      return { ok: true, version: VERSION, kind: 'shapes', side: 0, state: st.name, open: st.ids.slice(),
        width: r2(used.w + 2 * m), height: r2(used.h + 2 * m), shapes: out, text: text };
    });
  }

  // -------------------------------------------------------------- tap targets (V2)
  // targets(scene, opts): where a student can tap a term, as plain data for the page's buttons laid over the
  // picture: [{ id, termId, termIds, groupId, like, kind, copy, box: { x, y, w, h } }] in reading order (the
  // order the scene lays the terms out). One per term: a term's tiles (one per copy of a group), its chip or its
  // shape; a group still in parentheses is one chip. Each box covers what it stands for, padded hitPad px around
  // tiles (tiles are 22 px, so a term's whole block is the target, never one tile), and is at least minSize px
  // each way (both in src/pictures-config.js, explore.targets). Boxes never overlap: where padding would make
  // two meet, both stop halfway between what they cover. Number-line jumps are highlighted only, never tapped
  // (their labels crowd on alternating lines), so a number line has no targets; nor has a refusal.
  function targets(scene, opts) {
    if (!scene || !scene.ok || !isArray(scene.shapes) || scene.kind === 'numberLine') return [];
    var C = configOf(opts), TC = (C.explore && C.explore.targets) || {}, min = Number(TC.minSize) || 0, pad = scene.kind === 'tiles' ? Number(TC.hitPad) || 0 : 0;
    var by = {}, order = [];
    function put(key, s, ids) {
      var b = { x: s.x, y: s.y, w: s.w, h: s.h }, o = by[key];
      if (!o) {
        by[key] = { id: key, termId: s.termId || null, termIds: ids, groupId: s.groupId || null, like: s.like || null,
          kind: s.tile || s.shape || s.kind || null, copy: s.copy || 1, raw: b };
        order.push(key);
        return;
      }
      var x0 = Math.min(o.raw.x, b.x), y0 = Math.min(o.raw.y, b.y);
      o.raw = { x: x0, y: y0, w: Math.max(o.raw.x + o.raw.w, b.x + b.w) - x0, h: Math.max(o.raw.y + o.raw.h, b.y + b.h) - y0 };
    }
    scene.shapes.forEach(function (s) {
      if ((s.type === 'tile' || s.type === 'empty') && s.termId) put(s.termId + '/c' + s.copy, s, [s.termId]);
      else if (s.type === 'chip' && s.role === 'term' && s.termId) put(s.termId, s, [s.termId]);
      else if (s.type === 'chip' && s.role === 'group' && s.groupId) put(s.groupId, s, (s.termIds || []).slice());
      else if (s.type === 'shape' && s.termId) put(s.termId, s, [s.termId]);
    });
    var list = order.map(function (k) {
      var t = by[k], r = t.raw, w = Math.max(r.w + 2 * pad, min), h = Math.max(r.h + 2 * pad, min);
      var x = r.x + r.w / 2 - w / 2, y = r.y + r.h / 2 - h / 2;
      // kept inside the picture when it fits (moved, not shrunk)
      if (w <= scene.width) x = clamp(x, 0, scene.width - w);
      if (h <= scene.height) y = clamp(y, 0, scene.height - h);
      t.box = { x: x, y: y, w: w, h: h };
      return t;
    });
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) apart(list[i], list[j], pad);
    return list.map(function (t) {
      var b = t.box, x0 = r2(b.x), y0 = r2(b.y);
      return { id: t.id, termId: t.termId, termIds: t.termIds, groupId: t.groupId, like: t.like, kind: t.kind, copy: t.copy,
        box: { x: x0, y: y0, w: r2(b.x + b.w - x0), h: r2(b.y + b.h - y0) } };
    });
  }
  // two boxes that meet are cut back to the space between what they cover (which never meets: the scenes lay out
  // terms apart), across the way that space is widest: halfway between the two centers (so two boxes of minSize keep
  // it when the scene put their centers minSize apart: flowTap), kept pad px off both, else the middle of the space
  function apart(a, b, pad) {
    var A = a.box, B = b.box;
    if (!(A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h)) return;
    var ra = a.raw, rb = b.raw, gx = Math.max(rb.x - (ra.x + ra.w), ra.x - (rb.x + rb.w)), gy = Math.max(rb.y - (ra.y + ra.h), ra.y - (rb.y + rb.h));
    var first, second, mid;
    function cut(lo, hi, c1, c2) { return r2(hi - lo >= 2 * pad ? clamp((c1 + c2) / 2, lo + pad, hi - pad) : (lo + hi) / 2); }
    if (gx >= gy) {
      first = ra.x <= rb.x ? a : b; second = first === a ? b : a;
      mid = cut(first.raw.x + first.raw.w, second.raw.x, first.raw.x + first.raw.w / 2, second.raw.x + second.raw.w / 2);
      if (first.box.x + first.box.w > mid) first.box.w = Math.max(0, mid - first.box.x);
      if (second.box.x < mid) { second.box.w = Math.max(0, second.box.x + second.box.w - mid); second.box.x = mid; }
    } else {
      first = ra.y <= rb.y ? a : b; second = first === a ? b : a;
      mid = cut(first.raw.y + first.raw.h, second.raw.y, first.raw.y + first.raw.h / 2, second.raw.y + second.raw.h / 2);
      if (first.box.y + first.box.h > mid) first.box.h = Math.max(0, mid - first.box.y);
      if (second.box.y < mid) { second.box.h = Math.max(0, second.box.y + second.box.h - mid); second.box.y = mid; }
    }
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
  // a negative tile's stripes as one path (one element per tile, not one per stripe: a picture redraws fast)
  function hatchPath(lines) { return lines.map(function (l) { return 'M' + l[0] + ' ' + l[1] + 'L' + l[2] + ' ' + l[3]; }).join(''); }
  function marks(doc, g, s) {
    if (s.hatch && s.hatch.length) el(doc, 'path', { 'class': 'tile__hatch', d: hatchPath(s.hatch) }, g);
    if (s.minus) { rect(doc, g, 'tile__back', s.minus.back, 1.5); rect(doc, g, 'tile__minus', s.minus, 1); }
  }
  var PAINT = {
    tile: function (doc, svg, s) {
      var g = el(doc, 'g', dataOf(s, 'tile tile--' + s.tile + ' pic-k-' + s.tile + (s.sign < 0 ? ' tile--neg' : ' tile--pos') + (s.paired ? ' tile--paired' : '')), svg);
      rect(doc, g, 'tile__face', s, 2);
      marks(doc, g, s);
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
    bracket: function (doc, svg, s, say) {
      var g = el(doc, 'g', { 'class': 'pic-bracket' + (s.badge.sign < 0 ? ' pic-bracket--take' : '') + (s.focus ? ' pic-bracket--focus' : ''), 'data-group': s.groupId, 'data-copy': s.copy,
        'data-copies': s.copies, 'data-sign': s.badge.sign }, svg);
      rect(doc, g, 'pic-bracket__frame', s, 8);
      if (s.tab) { rect(doc, g, 'pic-bracket__tab', s.tab, 4); rect(doc, g, 'pic-bracket__minus', s.tab.minus, 1.5); }
      if (s.badge.box && s.badge.label) {
        rect(doc, g, 'pic-bracket__badge', s.badge.box, 8);
        textEl(doc, g, 'pic-bracket__badge-text', r2(s.badge.box.x + s.badge.box.w / 2), r2(s.badge.box.y + s.badge.box.h / 2), say([s.badge.label]));
      }
    },
    bin: function (doc, svg, s, say) {
      var g = el(doc, 'g', { 'class': 'pic-bin pic-k-' + s.kind, 'data-bin': s.bin, 'data-like': s.like }, svg);
      rect(doc, g, 'pic-bin__box', s, 10);
      if (s.icon) rect(doc, g, 'pic-bin__icon', s.icon, 1.5);
      textEl(doc, g, 'pic-bin__label', s.labelAt.x, s.labelAt.y, say([s.label]));
    },
    chip: function (doc, svg, s) {
      var plain = s.role === 'open' || s.role === 'close' || s.role === 'op';
      var g = el(doc, 'g', dataOf(s, 'pic-chip pic-chip--' + s.role + ' pic-k-' + s.kind + (plain ? ' pic-chip--plain' : '') + (s.focus ? ' pic-chip--focus' : '')), svg);
      rect(doc, g, 'pic-chip__box', s, 6);
      if (s.lines) s.lines.forEach(function (line, i) { textEl(doc, g, 'pic-chip__text', r2(s.x + s.w / 2), r2(s.y + CHIP_H / 2 + i * CHIP_LINE), line); });
      else textEl(doc, g, 'pic-chip__text', r2(s.x + s.w / 2), r2(s.y + s.h / 2), s.show || s.text);
    },
    title: function (doc, svg, s, say) {
      textEl(doc, svg, 'pic-nl__title pic-k-' + s.kind, s.at.x, s.at.y, say([s.label]));
    },
    axis: function (doc, svg, s) {
      var g = el(doc, 'g', { 'class': 'pic-nl__axis-group', 'data-like': s.like }, svg);
      el(doc, 'line', { 'class': 'pic-nl__axis', x1: s.x1, y1: s.y, x2: s.x2, y2: s.y }, g);
      s.ticks.forEach(function (tk) { el(doc, 'line', { 'class': 'pic-nl__tick', x1: tk.x, y1: s.y - 5, x2: tk.x, y2: s.y + 5 }, g); });
    },
    // drawn last, each on a patch of the page color, so a jump passing under a number never strikes it through
    tickLabels: function (doc, svg, s) {
      var g = el(doc, 'g', { 'class': 'pic-nl__labels', 'data-like': s.like }, svg);
      s.labels.forEach(function (a) {
        rect(doc, g, 'pic-nl__tick-back', a.box, 3);
        textEl(doc, g, 'pic-nl__tick-label' + (a.end ? ' pic-nl__tick-label--end' : ''), a.x, a.y, a.text);
      });
    },
    start: function (doc, svg, s) { el(doc, 'circle', { 'class': 'pic-nl__start', cx: s.x, cy: s.y, r: s.r }, svg); },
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
      el(doc, 'circle', { 'class': 'pic-nl__end', cx: s.x, cy: s.y, r: s.r }, svg);
    },
    // the line joining a zero pair (on a halo of the page color, so it shows over anything it crosses) and its "0"
    pair: function (doc, svg, s) {
      var g = el(doc, 'g', { 'class': 'pic-pair', 'data-pair': s.a + ' ' + s.b, 'data-like': s.like }, svg);
      var d = 'M' + s.path.map(function (pt) { return pt[0] + ' ' + pt[1]; }).join(' L');
      el(doc, 'path', { 'class': 'pic-pair__halo', d: d }, g);
      el(doc, 'path', { 'class': 'pic-pair__line', d: d }, g);
      rect(doc, g, 'pic-pair__badge', s.badge, 9);
      textEl(doc, g, 'pic-pair__zero', r2(s.badge.x + s.badge.w / 2), r2(s.badge.y + s.badge.h / 2), s.label);
    },
    shape: function (doc, svg, s) {
      var g = el(doc, 'g', dataOf(s, 'pic-shape pic-shape--' + s.shape + ' pic-k-' + s.shape + (s.zero ? ' pic-shape--zero' : (s.sign < 0 ? ' pic-shape--neg' : ' pic-shape--pos'))), svg);
      rect(doc, g, s.zero ? 'pic-shape__slot' : 'pic-shape__body', s.body, 2);
      marks(doc, g, s);
      textEl(doc, g, 'pic-shape__label', s.label.x, s.label.y, s.label.text);
    }
  };
  // draw(scene, doc, say, opts): an <svg role="img"> for a scene, its words as the aria-label; null for a refusal
  // (show words(scene.text, t) instead). With opts.interactive (explore mode: the page lays a button over each
  // target, and the buttons are what a screen reader meets), a <div class="pic-frame"> instead: a visually hidden
  // <p> with the words, then the <svg aria-hidden="true">, which has no role and no label of its own. The frame
  // is the box the page puts the buttons in: its top left corner is the picture's (0, 0), in px.
  function draw(scene, doc, say, opts) {
    if (!scene || !scene.ok || !doc || typeof doc.createElementNS !== 'function') return null;
    var speak = typeof say === 'function' ? say : function (text) { return words(text, function (k) { return k; }); };
    var live = !!(opts && opts.interactive);
    var svg = el(doc, 'svg', { 'class': 'pic pic--' + scene.kind, viewBox: '0 0 ' + scene.width + ' ' + scene.height,
      width: scene.width, height: scene.height, role: live ? null : 'img', 'aria-label': live ? null : speak(scene.text),
      'aria-hidden': live ? 'true' : null, 'data-state': scene.state, focusable: 'false' });
    scene.shapes.forEach(function (s) { if (PAINT[s.type]) PAINT[s.type](doc, svg, s, speak); });
    if (!live) return svg;
    var frame = doc.createElementNS(HTML_NS, 'div'), p = doc.createElementNS(HTML_NS, 'p');
    frame.setAttribute('class', 'pic-frame pic-frame--' + scene.kind);
    frame.setAttribute('data-pic', scene.kind);
    p.setAttribute('class', 'pic-frame__words sr-only');
    p.textContent = speak(scene.text);
    frame.appendChild(p);
    frame.appendChild(svg);
    return frame;
  }

  // mark(root, ids, cls): outline the terms with these ids (a term id or a list; none clears) in every picture
  // under root at once, by a class (default 'is-marked') on each element with a data-term: tiles, chips, shapes,
  // number-line jumps. A group id (V3) marks what stands for the whole group and has no term of its own: a
  // group's chip in the term groups, the parentheses chips of the symbols. The ids are the same in every scene
  // of one StepCheck.terms() result, so nothing is redrawn. Returns how many elements are marked.
  function mark(root, ids, cls) {
    var name = typeof cls === 'string' && cls ? cls : 'is-marked', want = {}, n = 0;
    (isArray(ids) ? ids : (ids == null ? [] : [ids])).forEach(function (id) { want[id] = true; });
    function one(e) {
      if (!e || typeof e.getAttribute !== 'function') return;
      var id = e.getAttribute('data-term') || e.getAttribute('data-group');
      if (!id) return;
      var on = want[id] === true, list = String(e.getAttribute('class') || '').split(/\s+/).filter(function (c) { return c; }), at = list.indexOf(name);
      if (on) n++;
      if (on && at < 0) list.push(name);
      else if (!on && at >= 0) list.splice(at, 1);
      else return;
      e.setAttribute('class', list.join(' '));
    }
    function walk(e) {
      one(e);
      var kids = (e && (e.children || e.childNodes)) || [];
      for (var i = 0; i < kids.length; i++) walk(kids[i]);
    }
    if (!root) return 0;
    if (typeof root.querySelectorAll === 'function') {
      one(root);
      var all = root.querySelectorAll('[data-term], [data-group]');
      for (var i = 0; i < all.length; i++) one(all[i]);
    } else walk(root);
    return n;
  }

  return {
    version: VERSION,
    tiles: tiles,
    termGroups: termGroups,
    numberLine: numberLine,
    symbols: symbols,
    shapes: shapes,
    targets: targets,
    draw: draw,
    mark: mark,
    words: words,
    spoken: spoken,
    numText: numText,
    termText: termText,
    pretty: pretty,
    textWidth: textWidth,
    textKeys: TEXT_KEYS.slice(),
    config: function (opts) { return configOf(opts); }
  };
}));
