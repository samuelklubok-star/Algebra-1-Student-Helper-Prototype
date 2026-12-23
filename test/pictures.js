/*
 * Checks the visual models (src/pictures.js) in Node, with no browser. Usage: node test/pictures.js
 *
 * Every picture is drawn from StepCheck.terms(), so these checks hold the pictures to the engine:
 *  - a named matrix of expressions (plain terms, coefficient 1, x², repeated terms, zeros, double signs,
 *    parentheses, other letters, products, lines that get no tiles, lines the engine refuses, equations), each
 *    with what its tiles, brackets and number lines must be, in both states ('written' and 'opened');
 *  - the same invariants on every matrix row, every practice-problem and real-work line and 300 generated
 *    expressions (fixed seed), at 324 px (a phone) and 600 px:
 *      tiles: the signed tile sum equals the engine's value at x = −2.5, −1, 0, 1, 2, 3.7 in both states; each
 *        term owns |value| tiles of its sign; every tile belongs to one term; the slots are identical in both
 *        states; negative tiles have stripes and a minus sign, positive ones neither; each term's tiles are one
 *        cluster; nothing goes past the width; the text description counts the same tiles;
 *      term groups: the bins split the terms by kind in written order, nothing missing or repeated;
 *      number line: starts at 0, jumps by each term's value in written order, ends at the total (the engine's
 *        own combined coefficient) and its range covers every landing;
 *      every visible label (chips, jump labels, tick labels), read alone by the engine, equals the number that
 *      state draws; the symbol chips join back into the normalized text;
 *  - refusals come back as data and never throw; the limits come from src/pictures-config.js;
 *  - the owner's decisions: negatives keep their kind's color (stripes + minus sign show the sign); no tiles
 *    for fractions, decimals, x³, two letters or too many tiles while term groups and number lines still draw;
 *    parentheses not opened yet are frames (one per copy) with a minus sign when taken away;
 *  - draw() with a stand-in document: role="img", an aria-label, data-* on every shape, no innerHTML, no ids;
 *    opts.focus (V3) puts a group's frames and chips in focus by a class only, and mark() takes a group's id too;
 *  - src/pictures.css: tile edges, stripes and minus signs clear 3:1 in light and dark mode; a forced-colors block;
 *  - every text key in English and Spanish; src/pictures.js, src/pictures-config.js and src/pictures-dev.js stay
 *    plain ES5 with no innerHTML; the dev page's list of test expressions is this named matrix.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const P = require('../src/pictures.js');
const CFG = require('../src/pictures-config.js');
const STR = require('../src/strings.js');
const D = require('../src/problems.js');

let checks = 0;
const fails = [];
function ok(cond, what) {
  checks++;
  if (!cond && fails.length < 400) fails.push(what);
  return !!cond;
}
const POINTS = [-2.5, -1, 0, 1, 2, 3.7];
const WIDTHS = [324, 600];
const STATES = ['written', 'opened'];
const EPS = 0.011;   // coordinates are rounded to 0.01 px
const SVG_NS = 'http://www.w3.org/2000/svg', HTML_NS = 'http://www.w3.org/1999/xhtml';

const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const qv = (q) => q.n / q.d;
const POW = { x2: 2, x: 1, 1: 0 };
const allTerms = (T) => T.sides[0].terms;
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
// the engine's value of a text at x (every letter set to x), NaN when it isn't one expression
function valueAt(text, x) {
  const L = S.parseLine(text);
  return L.kind === 'expr' ? S._internal.evalAt(L, x) : NaN;
}
// does the engine read text as q·x^p (any letter)?
function readsAs(text, fn) { return POINTS.every((x) => near(valueAt(text, x), fn(x))); }
const t = (lang) => (key, params) => S.fillMessage(STR[lang][key] != null ? STR[lang][key] : '{missing ' + key + '}', params);
const say = (lang) => (text) => P.words(text, t(lang));
const inside = (b, W, H) => b.x >= -EPS && b.y >= -EPS && b.x + b.w <= W + EPS && b.y + b.h <= H + EPS;
const overlap = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
function closedIn(sc, g) { return !!g && sc.open.indexOf(g.id) < 0; }
function waiting(sc, g) { return closedIn(sc, g) && (g.factor.n !== g.factor.d || g.divided); }

// ---------------------------------------------------------------------------- the named matrix
// tiles: counts per tile kind and sign ("x2+1 x+3 1-2"), the same in both states unless { written, opened };
//   '!reason' when tiles are refused. empty: how many 0 slots. brackets: "copies/with a minus tab" (written).
// nl: "like=end" for each kind ('like=!reason' when refused), the same in both states unless { written, opened }.
// refused: the engine's reason (every picture refuses it). equation: pictures other than symbols refuse it.
const CLOSED = (likes) => likes.map((l) => l + '=!closed-group').join(' ');
const MATRIX = [
  // plain terms
  { g: 'plain', input: '3x + 2', tiles: 'x+3 1+2', nl: 'x=3 1=2' },
  { g: 'plain', input: 'x', tiles: 'x+1', nl: 'x=1' },
  { g: 'plain', input: '−x', tiles: 'x-1', nl: 'x=-1' },
  { g: 'plain', input: '7', tiles: '1+7', nl: '1=7' },
  { g: 'plain', input: '−4', tiles: '1-4', nl: '1=-4' },
  { g: 'plain', input: '5 − 8', tiles: '1+5 1-8', nl: '1=-3' },
  // coefficient 1 and written forms
  { g: 'written forms', input: '1x + 2', tiles: 'x+1 1+2', nl: 'x=1 1=2' },
  { g: 'written forms', input: 'x + x + x', tiles: 'x+3', nl: 'x=3' },
  { g: 'written forms', input: '−x + 4 − 2x', tiles: 'x-3 1+4', nl: 'x=-3 1=4' },
  { g: 'written forms', input: '2.0x', tiles: 'x+2', nl: 'x=2' },
  // x²
  { g: 'x squared', input: 'x²', tiles: 'x2+1', nl: 'x^2=1' },
  { g: 'x squared', input: '−x²', tiles: 'x2-1', nl: 'x^2=-1' },
  { g: 'x squared', input: 'x^2 + 3x − x^2', tiles: 'x2+1 x2-1 x+3', nl: 'x^2=0 x=3' },
  { g: 'x squared', input: '−2x² + x − 1', tiles: 'x2-2 x+1 1-1', nl: 'x^2=-2 x=1 1=-1' },
  { g: 'x squared', input: '3x² + 2x + x²', tiles: 'x2+4 x+2', nl: 'x^2=4 x=2' },
  // repeated terms
  { g: 'repeated', input: '3x + 2x − 5', tiles: 'x+5 1-5', nl: 'x=5 1=-5' },
  { g: 'repeated', input: '2x − 5x', tiles: 'x+2 x-5', nl: 'x=-3' },
  { g: 'repeated', input: '3x + 4 + 2x', tiles: 'x+5 1+4', nl: 'x=5 1=4' },
  { g: 'repeated', input: '−4x + 7 − 2x − 3', tiles: 'x-6 1+7 1-3', nl: 'x=-6 1=4' },
  { g: 'repeated', input: '12x', tiles: 'x+12', nl: 'x=12', rows: 2 },
  { g: 'repeated', input: '10 − 9', tiles: '1+10 1-9', nl: '1=1' },
  { g: 'repeated', input: '12x − 11x', tiles: 'x+12 x-11', nl: 'x=1' },
  // the V2 like-terms practice problems (explore mode)
  { g: 'like terms', input: '3x + 5 − x + 2', tiles: 'x+3 x-1 1+7', nl: 'x=2 1=7' },
  { g: 'like terms', input: '2x − 5x + 4 − 6', tiles: 'x+2 x-5 1+4 1-6', nl: 'x=-3 1=-2' },
  { g: 'like terms', input: '4x − 2 + x² − x + 3x²', tiles: 'x2+4 x+4 x-1 1-2', nl: 'x=3 1=-2 x^2=4' },
  // zeros
  { g: 'zeros', input: 'x − x', tiles: 'x+1 x-1', nl: 'x=0' },
  { g: 'zeros', input: 'x + (−x)', tiles: 'x+1 x-1', nl: 'x=0' },
  { g: 'zeros', input: '3 − 3 + x', tiles: 'x+1 1+3 1-3', nl: '1=0 x=1' },
  { g: 'zeros', input: '0x + 3', tiles: '1+3', empty: 1, nl: 'x=0 1=3' },
  { g: 'zeros', input: '0', tiles: '', empty: 1, nl: '1=0' },
  { g: 'zeros', input: '0(x + 1) + x', tiles: '!zero-copies', nl: { written: CLOSED(['x', '1']), opened: 'x=1 1=0' } },
  // zero pairs and alternating terms: jumps that go back and forth over the same span
  { g: 'zero pairs', input: '3 − 3 + 3', tiles: '1+6 1-3', nl: '1=3' },
  { g: 'zero pairs', input: 'x − x + x', tiles: 'x+2 x-1', nl: 'x=1' },
  { g: 'zero pairs', input: '1 − 1 + 1 − 1 + 1 − 1', tiles: '1+3 1-3', nl: '1=0' },
  { g: 'zero pairs', input: 'x − 2x + 3x − 4x + 5x', tiles: 'x+9 x-6', nl: 'x=3' },
  { g: 'zero pairs', input: '10 + 1 − 1 + 1', tiles: '1+12 1-1', nl: '1=11' },
  // double signs
  { g: 'double signs', input: 'x − −3', tiles: { written: 'x+1 1-3', opened: 'x+1 1+3' }, brackets: '1/1', nl: { written: 'x=1 1=!closed-flip', opened: 'x=1 1=3' } },
  { g: 'double signs', input: 'x − (−3)', tiles: { written: 'x+1 1-3', opened: 'x+1 1+3' }, brackets: '1/1', nl: { written: 'x=1 1=!closed-group', opened: 'x=1 1=3' } },
  { g: 'double signs', input: 'x + −3', tiles: 'x+1 1-3', nl: 'x=1 1=-3' },
  { g: 'double signs', input: '−(−3x)', tiles: { written: 'x-3', opened: 'x+3' }, brackets: '1/1', nl: { written: 'x=!closed-group', opened: 'x=3' } },
  // a double sign before a division: math.js reads "− −3/4x" alone as 3/(4x), so the chips must not start that way
  { g: 'double signs', input: 'x − −3/4x', tiles: '!fraction', nl: { written: 'x=!closed-flip', opened: 'x=!not-whole' } },
  { g: 'double signs', input: '5 + −1/2x', tiles: '!fraction', nl: '1=5 x=!not-whole' },
  { g: 'double signs', input: 'x − −1/2x + 1', tiles: '!fraction', nl: { written: 'x=!closed-flip 1=1', opened: 'x=!not-whole 1=1' } },
  // parentheses
  { g: 'groups', input: '(7x + 6) − (x + 2)', tiles: { written: 'x+8 1+8', opened: 'x+7 x-1 1+6 1-2' }, brackets: '2/1', nl: { written: CLOSED(['x', '1']), opened: 'x=6 1=4' } },
  { g: 'groups', input: '3x − (2x − 5)', tiles: { written: 'x+5 1-5', opened: 'x+3 x-2 1+5' }, brackets: '1/1', nl: { written: CLOSED(['x', '1']), opened: 'x=1 1=5' } },
  { g: 'groups', input: '−(x − 3) + 2x', tiles: { written: 'x+3 1-3', opened: 'x+2 x-1 1+3' }, brackets: '1/1', nl: { written: CLOSED(['x', '1']), opened: 'x=1 1=3' } },
  { g: 'groups', input: '−(x + 2) + 4', tiles: { written: 'x+1 1+6', opened: 'x-1 1+4 1-2' }, brackets: '1/1', nl: { written: 'x=!closed-group 1=!closed-group', opened: 'x=-1 1=2' } },
  { g: 'groups', input: '2(x + 3)', tiles: 'x+2 1+6', brackets: '2/0', nl: { written: CLOSED(['x', '1']), opened: 'x=2 1=6' } },
  { g: 'groups', input: '5x − 3(x − 2)', tiles: { written: 'x+8 1-6', opened: 'x+5 x-3 1+6' }, brackets: '3/3', nl: { written: CLOSED(['x', '1']), opened: 'x=2 1=6' } },
  { g: 'groups', input: '−3(x − 2)', tiles: { written: 'x+3 1-6', opened: 'x-3 1+6' }, brackets: '3/3', nl: { written: CLOSED(['x', '1']), opened: 'x=-3 1=6' } },
  { g: 'groups', input: '(−3)(x − 2)', tiles: { written: 'x+3 1-6', opened: 'x-3 1+6' }, brackets: '3/3', nl: { written: CLOSED(['x', '1']), opened: 'x=-3 1=6' } },
  { g: 'groups', input: '3(x − 4) + 2x', tiles: 'x+5 1-12', brackets: '3/0', nl: { written: CLOSED(['x', '1']), opened: 'x=5 1=-12' } },
  { g: 'groups', input: '5x² − 3x + 2 − (2x² + x − 7)', tiles: { written: 'x2+7 x+1 x-3 1+2 1-7', opened: 'x2+5 x2-2 x-4 1+9' }, brackets: '1/1', nl: { written: CLOSED(['x^2', 'x', '1']), opened: 'x^2=3 x=-4 1=9' } },
  // another letter
  { g: 'other letter', input: '3n + 2 − n', tiles: 'x+3 x-1 1+2', letter: 'n', nl: 'n=2 1=2' },
  // products written as one term: tiles and term groups draw only numbers as written (rule 2), so x·x is no x² tile or
  // chip and 2x·3 no 6 x tiles or chip "6x": the picture would draw the step the student still has to write
  { g: 'products', input: 'x·x + x', tiles: '!worked-out', groups: '!worked-out', nl: 'x^2=1 x=1' },
  { g: 'products', input: '2x·3', tiles: '!worked-out', groups: '!worked-out', nl: 'x=6' },
  // no tiles, but term groups and number lines
  { g: 'no tiles', input: '13x + 1', tiles: '!too-many-tiles', nl: 'x=13 1=1' },
  { g: 'no tiles', input: '6(2x + 3)', tiles: '!too-many-tiles', nl: { written: CLOSED(['x', '1']), opened: 'x=12 1=18' } },
  { g: 'no tiles', input: '6(x + 1)', tiles: '!too-many-copies', nl: { written: CLOSED(['x', '1']), opened: 'x=6 1=6' } },
  { g: 'no tiles', input: '9x² − 25', tiles: '!too-many-tiles', nl: 'x^2=9 1=-25' },
  { g: 'no tiles', input: '8x + 9x + 7 + 8', tiles: '!too-many-tiles', nl: 'x=17 1=15' },
  { g: 'no tiles', input: '0.5x + 1.5x', tiles: '!decimal', nl: 'x=!not-whole' },
  { g: 'no tiles', input: 'x/2 + 3', tiles: '!fraction', nl: 'x=!not-whole 1=3' },
  { g: 'no tiles', input: '(4x + 6)/2', tiles: '!fraction-multiplier', nl: { written: CLOSED(['x', '1']), opened: 'x=2 1=3' } },
  { g: 'no tiles', input: 'x³ + 2x', tiles: '!power-above-2', nl: 'x^3=1 x=2' },
  { g: 'no tiles', input: '2x + 3y + x', tiles: '!two-letters', nl: 'x=3 y=3' },
  { g: 'no tiles', input: '60x − 3', tiles: '!too-many-tiles', nl: 'x=60 1=-3' },
  { g: 'no tiles', input: '200 + x', tiles: '!too-many-tiles', nl: '1=!too-far x=1' },
  // a division after parentheses: as written, 4(x + 1)/2 is not 2 copies yet, so no tiles and the others wait
  { g: 'no tiles', input: '4(x + 1)/2', tiles: '!divided', nl: { written: CLOSED(['x', '1']), opened: 'x=2 1=2' } },
  { g: 'no tiles', input: '2(x + 1)/2', tiles: '!divided', nl: { written: CLOSED(['x', '1']), opened: 'x=1 1=1' } },
  // a long group: its chip wraps onto more lines instead of running past its box
  { g: 'no tiles', input: '4 − (x² + 2x + 3 + x² + 4x + 5 + x² + 6x + 7 + 8x + 9)', tiles: '!too-many-tiles', nl: { written: CLOSED(['1', 'x^2', 'x']), opened: '1=-20 x^2=-3 x=-20' } },
  // the engine refuses these, so every picture does
  { g: 'refused', input: '(x + 1)(x + 2)', refused: 'product-of-groups' },
  { g: 'refused', input: 'x(x + 3)', refused: 'letter-times-group' },
  { g: 'refused', input: '(x + 3)²', refused: 'power-of-group' },
  { g: 'refused', input: '2(3(x + 1) − x)', refused: 'nested-groups' },
  { g: 'refused', input: '√x + 1', refused: 'function' },
  { g: 'refused', input: 'x/2x', refused: 'letter-in-denominator' },
  { g: 'refused', input: 'x = 5 or x = −2', refused: 'several-parts' },
  { g: 'refused', input: 'no solution', refused: 'words' },
  // equation sides get structures, but V1 pictures draw expressions only (symbols draw anything read)
  { g: 'equation', input: '3x + 2 = 5x − 4', equation: true },
  { g: 'equation', input: '2(x + 3) ≤ x − 1', equation: true }
];

// ---------------------------------------------------------------------------- invariants
function tileCounts(sc) {
  const c = {};
  sc.shapes.filter((s) => s.type === 'tile').forEach((s) => { const k = s.tile + (s.sign < 0 ? '-' : '+'); c[k] = (c[k] || 0) + 1; });
  return ['x2+', 'x2-', 'x+', 'x-', '1+', '1-'].filter((k) => c[k]).map((k) => k + c[k]).join(' ');
}
// the tiles the text description counts, per kind and sign (copies multiply the counts inside a group)
function textCounts(sc) {
  const c = {};
  let times = 1;
  sc.text.forEach((it) => {
    if (/^pic-tiles-copies/.test(it.key)) times = it.params.n;
    else if (it.key === 'pic-tiles-group-end') times = 1;
    else {
      const m = /^pic-tiles-(x2|x|1)(-neg)?-(1|n)$/.exec(it.key);
      if (m) { const k = m[1] + (m[2] ? '-' : '+'); c[k] = (c[k] || 0) + it.params.n * times; }
    }
  });
  return ['x2+', 'x2-', 'x+', 'x-', '1+', '1-'].filter((k) => c[k]).map((k) => k + c[k]).join(' ');
}

function checkTiles(where, T, L, sc, W, C) {
  const side = T.sides[0], terms = byId(side.terms), groups = byId(side.groups), tl = sc.shapes.filter((s) => s.type === 'tile');
  ok(sc.width <= W + EPS, `${where}: width ${sc.width} > ${W}`);
  // signed tile sum (with the minus of a frame not opened yet) = the engine's value
  if (L && L.kind === 'expr') {
    POINTS.forEach((x) => {
      const sum = tl.reduce((a, s) => a + s.sign * (waiting(sc, groups[s.groupId]) && groups[s.groupId].factor.n < 0 ? -1 : 1) * Math.pow(x, POW[s.tile]), 0);
      ok(near(sum, S._internal.evalAt(L, x)), `${where}: tiles add up to ${sum} at x = ${x}, the engine says ${S._internal.evalAt(L, x)}`);
    });
  }
  // each term owns |value| tiles of its sign; every tile belongs to a term
  tl.forEach((s) => ok(terms[s.termId], `${where}: tile ${s.slot} has no term`));
  side.terms.forEach((tm) => {
    const mine = tl.filter((s) => s.termId === tm.id), g = groups[tm.group];
    const q = closedIn(sc, g) ? tm.coef : tm.value, want = q.n < 0 ? -1 : 1;
    ok(mine.length === Math.abs(tm.value.n), `${where}: ${tm.id} has ${mine.length} tiles, value ${qv(tm.value)}`);
    ok(mine.every((s) => s.sign === want), `${where}: ${tm.id} tiles should all have sign ${want}`);
    ok(mine.every((s) => s.tile === (tm.power === 0 ? '1' : tm.power === 1 ? 'x' : 'x2')), `${where}: ${tm.id} tile kind`);
    const empties = sc.shapes.filter((s) => s.type === 'empty' && s.termId === tm.id).length;
    ok(empties === (tm.value.n === 0 ? (g ? Math.abs(g.multiplier.n) : 1) : 0), `${where}: ${tm.id} empty slots ${empties}`);
  });
  // stripes and a minus sign on negatives only, inside the tile
  tl.forEach((s) => {
    if (s.sign < 0) {
      ok(s.hatch.length > 0 && s.minus, `${where}: negative tile ${s.slot} needs stripes and a minus sign`);
      ok(s.hatch.every((l) => l[0] >= s.x - EPS && l[2] <= s.x + s.w + EPS && Math.min(l[1], l[3]) >= s.y - EPS && Math.max(l[1], l[3]) <= s.y + s.h + EPS),
        `${where}: stripes outside tile ${s.slot}`);
      ok(s.minus && inside({ x: s.minus.back.x - s.x, y: s.minus.back.y - s.y, w: s.minus.back.w, h: s.minus.back.h }, s.w, s.h), `${where}: minus sign outside tile ${s.slot}`);
    } else ok(!s.hatch.length && !s.minus, `${where}: positive tile ${s.slot} has stripes or a minus sign`);
  });
  // nothing past the width or height
  sc.shapes.forEach((s) => {
    ok(inside(s, sc.width, sc.height), `${where}: ${s.type} ${s.slot || s.groupId} outside the picture`);
    if (s.tab) ok(inside(s.tab, sc.width, sc.height), `${where}: tab of ${s.groupId} outside the picture`);
  });
  // each term (per copy of its group) is one cluster: consecutive, its own box, on as few rows as it can be
  const clusters = {}, order = [];
  tl.concat(sc.shapes.filter((s) => s.type === 'empty')).forEach((s) => {
    const k = s.termId + '/' + s.copy;
    if (!clusters[k]) { clusters[k] = []; order.push(k); }
    clusters[k].push(s);
  });
  let last = null;
  const seenKeys = new Set();
  tl.forEach((s) => {
    const k = s.termId + '/' + s.copy;
    if (k !== last) { ok(!seenKeys.has(k), `${where}: cluster ${k} is split`); seenKeys.add(k); last = k; }
  });
  const boxes = order.map((k) => {
    const list = clusters[k], x = Math.min(...list.map((s) => s.x)), y = Math.min(...list.map((s) => s.y));
    return { k, x, y, w: Math.max(...list.map((s) => s.x + s.w)) - x, h: Math.max(...list.map((s) => s.y + s.h)) - y, list };
  });
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => ok(!overlap(a, b), `${where}: clusters ${a.k} and ${b.k} overlap`)));
  const room = W - 2 * C.tiles.margin;
  boxes.forEach((b) => {
    const s = b.list[0], rows = new Set(b.list.map((x) => x.y)).size, n = b.list.length;
    const fit = Math.floor((room - (s.groupId ? 2 * C.tiles.framePad : 0) + C.tiles.gap) / (s.w + C.tiles.gap));
    const cols = Math.min(n, C.tiles.perRow, fit);
    ok(rows === Math.ceil(n / cols), `${where}: cluster ${b.k} has ${rows} rows, expected ${Math.ceil(n / cols)}`);
  });
  // the words count the same tiles
  ok(textCounts(sc) === tileCounts(sc), `${where}: text counts "${textCounts(sc)}", picture "${tileCounts(sc)}"`);
  // frames: one per copy of every group not opened yet, a minus tab when taken away; none once opened
  const br = sc.shapes.filter((s) => s.type === 'bracket');
  side.groups.forEach((g) => {
    const mine = br.filter((b) => b.groupId === g.id);
    if (!closedIn(sc, g)) { ok(!mine.length, `${where}: opened ${g.id} still has a frame`); return; }
    ok(mine.length === Math.abs(g.multiplier.n), `${where}: ${g.id} has ${mine.length} frames, multiplier ${qv(g.multiplier)}`);
    ok(mine.every((b) => !!b.tab === (g.factor.n < 0) && b.badge.sign === (g.factor.n < 0 ? -1 : 1)), `${where}: ${g.id} minus tab`);
    // the group's tiles sit inside its frames
    tl.filter((s) => s.groupId === g.id).forEach((s) => {
      const f = mine.find((b) => b.copy === s.copy);
      ok(f && s.x >= f.x - EPS && s.y >= f.y - EPS && s.x + s.w <= f.x + f.w + EPS && s.y + s.h <= f.y + f.h + EPS, `${where}: tile ${s.slot} outside its frame`);
    });
  });
}
// the same slots in the same places in both states
function checkSlots(where, a, b) {
  const map = (sc) => Object.fromEntries(sc.shapes.filter((s) => s.type === 'tile' || s.type === 'empty').map((s) => [s.slot, [s.x, s.y, s.w, s.h, s.tile, s.termId].join(' ')]));
  const A = map(a), B = map(b);
  ok(JSON.stringify(Object.keys(A).sort()) === JSON.stringify(Object.keys(B).sort()), `${where}: slots differ between states`);
  Object.keys(A).forEach((k) => ok(A[k] === B[k], `${where}: slot ${k} moved between states`));
  ok(a.width === b.width && a.height === b.height, `${where}: picture size changes between states`);
}

function checkGroups(where, T, sc, W) {
  const side = T.sides[0], terms = byId(side.terms), groups = byId(side.groups), bins = sc.shapes.filter((s) => s.type === 'bin');
  const chips = sc.shapes.filter((s) => s.type === 'chip');
  ok(sc.width <= W, `${where}: width`);
  sc.shapes.forEach((s) => ok(inside(s, sc.width, sc.height), `${where}: ${s.type} ${s.text || s.bin} outside the picture`));
  const seen = [];
  const kindBins = bins.filter((b) => b.bin !== 'parens' && b.bin !== 'flip');
  kindBins.forEach((b) => {
    ok(b.members.every((id) => terms[id] && terms[id].like === b.like), `${where}: bin ${b.bin} holds another kind`);
    ok(b.members.every((id) => !waiting(sc, groups[terms[id].group])), `${where}: bin ${b.bin} holds a term still in parentheses`);
    const idx = b.members.map((id) => side.terms.indexOf(terms[id]));
    ok(idx.every((v, i) => !i || v > idx[i - 1]), `${where}: bin ${b.bin} not in written order`);
    seen.push(...b.members);
  });
  // first-appearance order
  const likes = side.likes.map((l) => l.like).filter((l) => kindBins.some((b) => b.like === l));
  ok(JSON.stringify(kindBins.map((b) => b.like)) === JSON.stringify(likes), `${where}: bins not in first-appearance order`);
  bins.filter((b) => b.bin === 'parens' || b.bin === 'flip').forEach((b) => {
    b.members.forEach((gid) => {
      const g = groups[gid];
      ok(g && waiting(sc, g) && g.paren === (b.bin === 'parens'), `${where}: ${gid} in bin ${b.bin}`);
      if (g) seen.push(...g.termIds);
    });
  });
  ok(seen.length === side.terms.length && new Set(seen).size === seen.length, `${where}: bins don't split the terms exactly (${seen.join(' ')})`);
  // every chip read back by the engine is the number drawn
  chips.forEach((c) => {
    if (c.role === 'term') {
      const tm = terms[c.termId];
      ok(readsAs(c.text, (x) => qv(tm.value) * Math.pow(x, tm.power)), `${where}: chip "${c.text}" doesn't read as ${tm.id}'s value`);
    } else {
      const g = groups[c.groupId];
      ok(readsAs(c.text, (x) => g.termIds.reduce((a, id) => a + qv(terms[id].value) * Math.pow(x, terms[id].power), 0)), `${where}: chip "${c.text}" doesn't read as its group`);
    }
  });
  ok(chips.length === kindBins.reduce((a, b) => a + b.members.length, 0) + bins.filter((b) => !kindBins.includes(b)).reduce((a, b) => a + b.members.length, 0), `${where}: one chip per member`);
  const says = sc.text.filter((x) => x.key === 'pic-bin-say');
  ok(says.length === kindBins.length && says.every((x, i) => x.params.list.length === kindBins[i].members.length), `${where}: words don't match the bins`);
  // each group still waiting is said in words, with every term in it
  const groupSays = sc.text.filter((x) => x.key === 'pic-bin-parens-say' || x.key === 'pic-bin-flip-say');
  const groupChips = chips.filter((c) => c.role === 'group');
  ok(groupSays.length === groupChips.length && groupSays.every((x, i) => {
    const g = groups[groupChips[i].groupId], said = x.params.group, then = said.key === 'pic-group-then', p = (then ? said.params.group : said).params;
    // and every number written next to its parentheses, as written and in order: a whole number in front is the
    // number of copies, every other one is "times" or "divided by" (so 4(x + 1)/2 is never said as 2 copies)
    const nums = g.numbers || [], lead = nums[0] && !nums[0].den && nums[0].written === 'integer' && nums[0].q.d === 1 && nums[0].end <= g.open ? 1 : 0;
    const steps = then ? said.params.steps : [];
    return x.key === (g.paren ? 'pic-bin-parens-say' : 'pic-bin-flip-say') && (p.list ? p.list.length : 1) === g.termIds.length &&
      steps.length === nums.length - lead && steps.every((st, k) => st.key === (nums[lead + k].den ? 'pic-group-divided' : 'pic-group-times')) &&
      (!lead || (p.n === undefined ? 1 : p.n) === Math.abs(nums[0].q.n));
  }), `${where}: the words don't say what is in each group still waiting, as written`);
  checkChipText(where, chips);
}

function checkLine(where, T, L, sc, W, like) {
  const side = T.sides[0], terms = byId(side.terms), lk = side.likes.find((l) => l.like === like);
  const axis = sc.shapes.find((s) => s.type === 'axis'), jumps = sc.shapes.filter((s) => s.type === 'jump');
  const start = sc.shapes.find((s) => s.type === 'start'), end = sc.shapes.find((s) => s.type === 'end');
  ok(start && start.v === 0, `${where}: doesn't start at 0`);
  ok(JSON.stringify(jumps.map((j) => j.termId)) === JSON.stringify(lk.termIds), `${where}: jumps not in written order`);
  let at = 0;
  jumps.forEach((j) => {
    const tm = terms[j.termId];
    ok(j.from === at && j.by === qv(tm.value) && j.to === at + j.by, `${where}: jump ${j.termId} ${j.from}→${j.to}`);
    ok(j.dashed === (j.by < 0) && j.side === (j.by > 0 ? 'above' : j.by < 0 ? 'below' : 'stay'), `${where}: jump ${j.termId} style`);
    ok(readsAs(j.label, (x) => qv(tm.value) * Math.pow(x, tm.power)), `${where}: jump label "${j.label}" isn't ${qv(tm.value)}`);
    ok(inside(j.labelBox, W, sc.height), `${where}: jump label "${j.label}" outside the picture`);
    if (j.path) ok([j.path.x1, j.path.x2, j.path.cx].every((x) => x >= 0 && x <= W), `${where}: jump ${j.termId} outside the picture`);
    at += j.by;
  });
  ok(end && end.v === at && near(at, qv(lk.total)), `${where}: ends at ${end && end.v}, total ${qv(lk.total)}`);
  // the engine's own combined coefficient (one letter)
  if (L && L.kind === 'expr' && T.variables.length <= 1) {
    const c = S._internal.fitPoly((x) => S._internal.evalAt(L, x), 6) || [];
    ok(near(c[lk.power] || 0, at), `${where}: ends at ${at}, the engine's coefficient is ${c[lk.power] || 0}`);
  }
  const landings = [0].concat(jumps.map((j) => j.to));
  ok(landings.every((v) => v >= axis.min && v <= axis.max), `${where}: range ${axis.min}..${axis.max} misses a landing`);
  ok(axis.min % axis.step === 0 && axis.max % axis.step === 0 && axis.max - axis.min <= CFG.numberLine.maxRange, `${where}: axis range`);
  axis.ticks.forEach((tk) => {
    ok(tk.x >= 0 && tk.x <= W, `${where}: tick ${tk.v} outside`);
    if (tk.label !== null) ok(readsAs(tk.label, () => tk.v), `${where}: tick label "${tk.label}" isn't ${tk.v}`);
  });
  const endTick = axis.ticks.find((tk) => tk.end);
  ok(endTick && endTick.v === at && endTick.label !== null && readsAs(endTick.label, () => at), `${where}: the end has no label`);
  const labelled = axis.ticks.filter((tk) => tk.label !== null).length;
  ok(labelled <= CFG.numberLine.maxLabels + 1, `${where}: ${labelled} tick labels`);
  const moves = sc.text.filter((x) => /^pic-nl-(right|left|stay)$/.test(x.key)).map((x) => x.key.slice(7));
  ok(JSON.stringify(moves) === JSON.stringify(jumps.map((j) => j.by > 0 ? 'right' : j.by < 0 ? 'left' : 'stay')), `${where}: words don't match the jumps`);
  // the start (0) always has its number, even next to the end
  const zero = axis.ticks.find((tk) => tk.v === 0);
  ok(zero && zero.label === '0', `${where}: the start (0) has no tick label`);
  checkLineGeometry(where, sc, W);
}
// What a student must be able to read on a number line: nothing drawn over a label, every arrowhead and the
// start dot visible. Shared by the lines with an end and with a hidden end.
function curve(p, n) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([(1 - t) * (1 - t) * p.x1 + 2 * t * (1 - t) * p.cx + t * t * p.x2, (1 - t) * (1 - t) * p.y1 + 2 * t * (1 - t) * p.cy + t * t * p.y2]); }
  return out;
}
const strictlyIn = (pt, b) => pt[0] > b.x + 0.5 && pt[0] < b.x + b.w - 0.5 && pt[1] > b.y + 0.5 && pt[1] < b.y + b.h - 0.5;
function checkLineGeometry(where, sc, W) {
  const sh = sc.shapes, idx = (f) => sh.findIndex(f), jumps = sh.filter((s) => s.type === 'jump');
  const end = sh.find((s) => s.type === 'end'), start = sh.find((s) => s.type === 'start'), tl = sh.find((s) => s.type === 'tickLabels');
  // drawing order: the end ring, then the start dot (inside the ring when the end is 0), then the jumps (every
  // arrowhead on top, the last one too), then the tick labels on their patches
  ok(idx((s) => s.type === 'end') < idx((s) => s.type === 'start') && (!jumps.length || idx((s) => s.type === 'start') < idx((s) => s.type === 'jump')) &&
    tl && sh.indexOf(tl) === sh.length - 1, `${where}: drawing order`);
  ok(start.r < end.r - 1.25, `${where}: the start dot doesn't fit inside the end ring`);
  // tick labels: each on a patch as wide as its text, none touching another
  const ticks = tl ? tl.labels : [];
  ticks.forEach((a) => {
    ok(a.box.w >= P.textWidth(a.text, a.end ? 14 : 13) + 2 && a.box.x <= a.x - a.box.w / 2 + EPS && a.box.y < a.y && a.box.y + a.box.h > a.y, `${where}: tick label "${a.text}" not on its patch`);
    ok(inside(a.box, W, sc.height), `${where}: tick label "${a.text}" outside the picture`);
  });
  ticks.forEach((a, i) => ticks.slice(i + 1).forEach((b) => ok(!overlap(a.box, b.box), `${where}: tick labels "${a.text}" and "${b.text}" touch`)));
  ok(ticks.length === sc.shapes.find((s) => s.type === 'axis').ticks.filter((tk) => tk.label !== null).length, `${where}: tick labels drawn`);
  // jump labels: never touching another jump label or a tick label
  jumps.forEach((a, i) => {
    ok(a.labelBox.w >= P.textWidth(a.label, 14), `${where}: jump label "${a.label}" box too small`);
    jumps.slice(i + 1).forEach((b) => ok(!overlap(a.labelBox, b.labelBox), `${where}: jump labels "${a.label}" (${a.termId}) and "${b.label}" (${b.termId}) touch`));
    ticks.forEach((b) => ok(!overlap(a.labelBox, b.box), `${where}: jump label "${a.label}" touches tick label "${b.text}"`));
  });
  // no jump, detached arrow, ring or arrowhead passes through a jump label; no arrowhead hides under a tick label
  jumps.forEach((j) => {
    const pts = j.path ? curve(j.path, 240) : j.line ? [].concat(...[0, 1].map((k) => {
      const a = k ? [j.line.x2, j.line.y2] : [j.line.x1, j.line.y1], b = k ? [j.line.x3, j.line.y3] : [j.line.x2, j.line.y2];
      return Array.from({ length: 121 }, (_, i) => [a[0] + (b[0] - a[0]) * i / 120, a[1] + (b[1] - a[1]) * i / 120]);
    })) : [];
    if (j.ring) for (let k = 0; k < 64; k++) pts.push([j.ring.x + j.ring.r * Math.cos(k / 10), j.ring.y + j.ring.r * Math.sin(k / 10)]);
    const arrow = j.arrow || [];
    jumps.forEach((o) => {
      ok(!pts.some((pt) => strictlyIn(pt, o.labelBox)), `${where}: jump ${j.termId} runs through the label "${o.label}" of ${o.termId}`);
      ok(!arrow.some((pt) => strictlyIn(pt, o.labelBox)), `${where}: the arrowhead of ${j.termId} touches the label "${o.label}"`);
    });
    ticks.forEach((b) => ok(!arrow.some((pt) => strictlyIn(pt, b.box)), `${where}: the arrowhead of ${j.termId} hides under tick label "${b.text}"`));
  });
}

function checkSymbols(where, T, sc, state) {
  const chips = sc.shapes;
  const joined = chips.map((c) => c.before + c.text).join('');
  ok(joined === sc.joined, `${where}: joined text`);
  const all = [].concat(...T.sides.map((sd) => sd.terms));
  all.forEach((tm) => ok(chips.filter((c) => c.termId === tm.id).length === 1, `${where}: ${tm.id} needs one chip`));
  if (state === 'written') {
    ok(joined === T.normalized, `${where}: chips join into "${joined}", not "${T.normalized}"`);
    chips.forEach((c) => ok(c.text === T.normalized.slice(c.start, c.end), `${where}: chip "${c.text}" isn't its slice`));
  } else if (T.kind === 'expr') {
    ok(S.sameExpr(S.parseLine(joined), S.parseLine(T.normalized)), `${where}: opened chips "${joined}" aren't the same expression`);
  }
  // the opened line is normalized text too: read back as it is (no normalize()), it is the same line
  if (state !== 'written') {
    const R = S.terms({ normalized: joined });
    ok(R.ok && R.kind === T.kind && R.sides.length === T.sides.length, `${where}: opened text "${joined}" doesn't read back as normalized text (${R.reason})`);
    if (R.ok) R.sides.forEach((sd, i) => sd.likes.forEach((l) => {
      const o = T.sides[i].likes.find((k) => k.like === l.like);
      ok(l.total.n === 0 ? !o || o.total.n === 0 : o && o.total.n === l.total.n && o.total.d === l.total.d, `${where}: opened text "${joined}" reads back with ${l.like} = ${l.total.n}/${l.total.d}`);
    }));
  }
  // term chips read back as the number drawn: as written inside a group not opened, else the value. A chip that
  // starts with an operator is read as that operator applied to the rest (c.op, c.body): math.js reads "+ -1/2x"
  // alone as −1/(2x), but "-1/2x" alone as (−1/2)x, the way it reads the whole line
  const groups = byId([].concat(...T.sides.map((sd) => sd.groups))), terms = byId(all);
  chips.filter((c) => c.role === 'term').forEach((c) => {
    const tm = terms[c.termId], q = closedIn(sc, groups[tm.group]) ? tm.coef : tm.value, sg = c.op === '-' ? -1 : 1;
    ok(c.op + (c.op ? ' ' : '') + c.body === c.text, `${where}: chip "${c.text}" op "${c.op}" body "${c.body}"`);
    ok(readsAs(c.body, (x) => sg * qv(q) * Math.pow(x, tm.power)), `${where}: chip "${c.text}" doesn't read as ${qv(q)}`);
  });
  chips.forEach((c) => ok(inside(c, sc.width, sc.height), `${where}: chip "${c.text}" outside the picture`));
  checkChipText(where, chips);
}
// a chip's text fits inside its box: on one line, or in its lines
function checkChipText(where, chips) {
  chips.forEach((c) => {
    const lines = c.lines || [c.show || c.text], room = c.w - 2 * 8 + EPS;
    ok(lines.every((l) => P.textWidth(l, 15) <= room), `${where}: chip text "${lines.join(' / ')}" wider than its box ${c.w}`);
    ok(c.h >= 28 + 20 * (lines.length - 1) - EPS, `${where}: chip "${c.text}" not tall enough for ${lines.length} lines`);
    if (c.lines) ok(c.lines.join(' ') === (c.show || c.text), `${where}: chip lines "${c.lines.join(' / ')}" aren't its text`);
  });
}

// ---------------------------------------------------------------------------- V2 explore mode
// Tap targets: one per term (per copy of a group: tiles), chip or shape, in the order the scene lays them out
// (reading order), each at least minSize px each way (default config), covering what it stands for, inside the
// picture, and never overlapping another. A number line and a refusal have none.
const TCFG = CFG.explore.targets;
function targetIds(sc) {
  const out = [];
  sc.shapes.forEach((s) => {
    let id = null;
    if ((s.type === 'tile' || s.type === 'empty') && s.termId) id = s.termId + '/c' + s.copy;
    else if (s.type === 'chip' && s.role === 'term' && s.termId) id = s.termId;
    else if (s.type === 'chip' && s.role === 'group' && sc.kind === 'termGroups') id = s.groupId;
    else if (s.type === 'shape') id = s.termId;
    if (id && out.indexOf(id) < 0) out.push(id);
  });
  return out;
}
function shapesOf(sc, t) {
  return sc.shapes.filter((s) => ((s.type === 'tile' || s.type === 'empty') && s.termId + '/c' + s.copy === t.id) ||
    (s.type === 'chip' && (s.role === 'term' ? s.termId === t.id : (s.role === 'group' && s.groupId === t.id))) || (s.type === 'shape' && s.termId === t.id));
}
let targetsChecked = 0;
function checkTargets(where, sc, opts) {
  const ts = P.targets(sc, opts);
  if (!sc.ok || sc.kind === 'numberLine') { ok(Array.isArray(ts) && ts.length === 0, `${where}: targets of a ${sc.ok ? 'number line' : 'refusal'} should be none`); return ts; }
  targetsChecked += ts.length;
  ok(JSON.stringify(ts.map((t) => t.id)) === JSON.stringify(targetIds(sc)), `${where}: targets ${ts.map((t) => t.id).join(' ')} aren't one per term in reading order (${targetIds(sc).join(' ')})`);
  const pad = sc.kind === 'tiles' ? TCFG.hitPad : 0;
  ts.forEach((t) => {
    ok(t.box.w >= TCFG.minSize - EPS && t.box.h >= TCFG.minSize - EPS, `${where}: target ${t.id} is ${t.box.w}×${t.box.h}, under ${TCFG.minSize} px`);
    ok(inside(t.box, sc.width, sc.height), `${where}: target ${t.id} outside the picture`);
    const mine = shapesOf(sc, t);
    ok(mine.length > 0 && mine.every((s) => s.x - pad >= t.box.x - EPS && s.y - pad >= t.box.y - EPS && s.x + s.w + pad <= t.box.x + t.box.w + EPS && s.y + s.h + pad <= t.box.y + t.box.h + EPS),
      `${where}: target ${t.id} doesn't cover its ${mine.length} shapes, padded ${pad} px`);
    ok(t.termIds.length >= 1 && (t.termId ? t.termIds.length === 1 && t.termIds[0] === t.termId : !!t.groupId), `${where}: target ${t.id} terms`);
  });
  ts.forEach((a, i) => ts.slice(i + 1).forEach((b) => ok(!overlap(a.box, b.box), `${where}: targets ${a.id} and ${b.id} overlap`)));
  // reading order on the page: the next target is further right in the same row, or in a lower row (tiles in
  // frames read a frame's rows first, so they only keep written order)
  if (!(sc.kind === 'tiles' && ts.some((t) => t.groupId))) {
    const at = ts.map((t) => shapesOf(sc, t)[0]);
    at.forEach((a, i) => { if (i) { const b = at[i - 1]; ok(a.y > b.y + EPS || (Math.abs(a.y - b.y) <= EPS && a.x > b.x), `${where}: target ${ts[i].id} comes before ${ts[i - 1].id} on the page`); } });
  }
  return ts;
}

// Term groups while sorting: only the sorted terms are in bins, the rest wait in the tray in written order, with
// no kind of their own; nothing in the scene, its words or its drawing tells how the unsorted terms group.
function freeTerms(T, sc) {
  const side = T.sides[0], groups = byId(side.groups);
  return side.terms.filter((t) => !waiting(sc, groups[t.group]));
}
function checkSorted(where, T, W) {
  const side = T.sides[0], terms = byId(side.terms), base = P.termGroups(T, { width: W });
  if (!base.ok) return;
  const free = freeTerms(T, base).map((t) => t.id), firstKind = side.likes.map((L) => L.termIds.filter((id) => free.indexOf(id) >= 0)).find((l) => l.length) || [];
  const tries = [[], free.slice(0, 1), firstKind, free.slice().reverse(), free.concat(['nope', free[0]])];
  tries.forEach((sorted, k) => {
    const at = `${where} sorted #${k} [${sorted.join(' ')}]`, sc = P.termGroups(T, { width: W, sorted }), want = [];
    sorted.forEach((id) => { if (free.indexOf(id) >= 0 && want.indexOf(id) < 0) want.push(id); });
    const rest = free.filter((id) => want.indexOf(id) < 0);
    ok(sc.ok && JSON.stringify(sc.sorted) === JSON.stringify(want) && JSON.stringify(sc.unsorted) === JSON.stringify(rest), `${at}: sorted ${sc.sorted} unsorted ${sc.unsorted}`);
    if (!sc.ok) return;
    const bins = sc.shapes.filter((s) => s.type === 'bin'), chips = sc.shapes.filter((s) => s.type === 'chip');
    const tray = bins.filter((b) => b.bin === 'unsorted');
    ok(rest.length ? tray.length === 1 && bins[0] === tray[0] && JSON.stringify(tray[0].members) === JSON.stringify(rest) : !tray.length, `${at}: the tray should hold ${rest.join(' ')} first`);
    // tray chips: written order, no kind (no like, the neutral 'unsorted' look)
    const trayChips = chips.filter((c) => c.kind === 'unsorted');
    ok(JSON.stringify(trayChips.map((c) => c.termId)) === JSON.stringify(rest) && trayChips.every((c) => c.like === null && c.role === 'term'), `${at}: tray chips`);
    ok(!tray.length || (tray[0].like === null && tray[0].icon === null && tray[0].label.key === 'pic-bin-unsorted'), `${at}: the tray has no kind`);
    // kind bins hold the sorted terms only, each once, in their own kind, the bins in the order sorted
    const kindBins = bins.filter((b) => b.bin !== 'unsorted' && b.bin !== 'parens' && b.bin !== 'flip');
    const inBins = [].concat(...kindBins.map((b) => b.members));
    ok(inBins.length === want.length && want.every((id) => inBins.indexOf(id) >= 0) && kindBins.every((b) => b.members.every((id) => terms[id].like === b.like)), `${at}: bins hold ${inBins.join(' ')}`);
    const firsts = kindBins.map((b) => Math.min(...b.members.map((id) => want.indexOf(id))));
    ok(firsts.every((v, i) => !i || v > firsts[i - 1]), `${at}: bins not in the order sorted`);
    // words: the tray lists its terms, the bins only the sorted ones, and no kind is named for a term not sorted
    const says = sc.text.filter((x) => x.key === 'pic-bin-say');
    ok(says.length === kindBins.length + tray.length && (!tray.length || (says[0].params.name.key === 'pic-bin-unsorted' && says[0].params.list.length === rest.length)), `${at}: words for the tray and bins`);
    const kindsNamed = says.filter((x) => /^pic-kind-/.test(x.params.name.key)).map((x) => x.params.name.key + JSON.stringify(x.params.name.params));
    ok(kindsNamed.length === kindBins.length, `${at}: kinds named ${kindsNamed.join(' ')}`);
    // the drawing: tray chips have the neutral class and no data-like
    const svg = P.draw(sc, fakeDoc(), say('en'));
    const trayEls = find(svg, 'pic-k-unsorted').filter((e) => classOf(e).indexOf('pic-chip') >= 0);
    ok(trayEls.length === rest.length && trayEls.every((e) => !('data-like' in e.attrs) && e.attrs['data-term']), `${at}: drawn tray chips`);
    checkChipText(at, chips);
    chips.filter((c) => c.role === 'term').forEach((c) => { const tm = terms[c.termId]; ok(readsAs(c.text, (x) => qv(tm.value) * Math.pow(x, tm.power)), `${at}: chip "${c.text}"`); });
    sc.shapes.forEach((sh) => ok(inside(sh, sc.width, sc.height), `${at}: ${sh.type} outside the picture`));
    checkTargets(at, sc);
    // the core rule: before any sorting, the scene is the same whatever the kinds are (it only lists the terms)
    if (!sorted.length) ok(kindBins.length === 0 && chips.every((c) => c.role === 'group' || c.kind === 'unsorted') && !sc.text.some((x) => x.params && x.params.name && /^pic-kind-/.test(x.params.name.key)),
      `${at}: before sorting, nothing groups the terms`);
  });
  // everything sorted, in written order: the same bins as without opts.sorted, and no tray (the very same scene
  // when nothing waits in parentheses; else the bins may come in another order, since first appearance counts
  // a term still in parentheses)
  const all = P.termGroups(T, { width: W, sorted: free }), binsOf = (sc) => sc.shapes.filter((x) => x.type === 'bin').map((b) => b.bin + ':' + b.members.join(',')).sort().join(' ');
  if (free.length === side.terms.length) ok(JSON.stringify(all.shapes) === JSON.stringify(base.shapes) && JSON.stringify(all.text) === JSON.stringify(base.text), `${where}: all sorted in written order should be the usual term groups`);
  else ok(binsOf(all) === binsOf(base) && !all.shapes.some((x) => x.bin === 'unsorted'), `${where}: all sorted should give the usual bins (${binsOf(all)} | ${binsOf(base)})`);
}

// A zero pair picked: one tile of each term marked, joined by a line with a "0" on it in the gap under a row; the
// tiles don't move (pair: null makes the same room); the line and its "0" never run over a tile, except rows the
// line has to cross on its way down to a term two or more rows lower.
let pairsChecked = 0;
function checkPairs(where, T, L, W) {
  const side = T.sides[0], base = P.tiles(T, { width: W, pair: null });
  if (!base.ok) return;
  ok(base.pair === null && !base.shapes.some((s) => s.paired || s.type === 'pair'), `${where}: pair: null picks nothing`);
  const pos = (sc) => JSON.stringify(sc.shapes.filter((s) => s.type === 'tile' || s.type === 'empty' || s.type === 'bracket').map((s) => [s.slot || s.groupId, s.x, s.y, s.w, s.h]));
  const basePos = pos(base), tilesOf = (sc) => sc.shapes.filter((s) => s.type === 'tile');
  const loose = side.terms.filter((t) => !t.group && t.value.n !== 0);
  loose.forEach((a) => loose.forEach((b) => {
    if (a === b || a.like !== b.like || (a.value.n < 0) === (b.value.n < 0)) return;
    const at = `${where} pair ${a.id} ${b.id}`, sc = P.tiles(T, { width: W, pair: { a: a.id, b: b.id } });
    pairsChecked++;
    ok(sc.ok && sc.pair && sc.pair.ok && sc.pair.a === a.id && sc.pair.b === b.id && sc.width === base.width && sc.height === base.height && pos(sc) === basePos, `${at}: the tiles moved or the pair was refused (${sc.pair && sc.pair.reason})`);
    if (!sc.ok || !sc.pair || !sc.pair.ok) return;
    const paired = tilesOf(sc).filter((s) => s.paired), shape = sc.shapes.filter((s) => s.type === 'pair');
    ok(paired.length === 2 && paired.some((s) => s.termId === a.id) && paired.some((s) => s.termId === b.id) && sc.pair.slots.every((sl) => paired.some((s) => s.slot === sl)), `${at}: one tile of each term picked`);
    ok(shape.length === 1 && sc.shapes[sc.shapes.length - 1] === shape[0] && shape[0].label === '0', `${at}: one pair line, drawn last, with a 0`);
    if (paired.length !== 2 || shape.length !== 1) return;
    const pr = shape[0], pts = pr.path, first = paired.find((s) => s.slot === sc.pair.slots[0]), second = paired.find((s) => s.slot === sc.pair.slots[1]);
    ok(pts.length === 4 && pts.every((p, i) => !i || p[0] === pts[i - 1][0] || p[1] === pts[i - 1][1]), `${at}: the line goes straight down, along and up or down`);
    ok(near(pts[0][0], first.x + first.w / 2) && near(pts[0][1], first.y + first.h) && near(pts[3][0], second.x + second.w / 2) &&
      (near(pts[3][1], second.y + second.h) || near(pts[3][1], second.y)), `${at}: the line runs from one picked tile to the other`);
    const tl = tilesOf(sc), crosses = (x1, y1, x2, y2, t) => segmentHits(x1, y1, x2, y2, t);
    ok(!tl.some((t) => crosses(pts[0][0], pts[0][1], pts[1][0], pts[1][1], t) || crosses(pts[1][0], pts[1][1], pts[2][0], pts[2][1], t)), `${at}: the line runs over a tile on its way to the gap`);
    const over = tl.filter((t) => crosses(pts[2][0], pts[2][1], pts[3][0], pts[3][1], t));
    ok(over.every((t) => t.y > pts[2][1] && t.y + t.h < second.y), `${at}: the line runs over a tile it doesn't need to cross`);
    ok(!tl.some((t) => overlap(t, pr.badge)) && inside(pr.badge, sc.width, sc.height) && near(pr.badge.y + pr.badge.h / 2, pts[1][1]) && pr.badge.x <= Math.max(pts[1][0], pts[2][0]) && pr.badge.x + pr.badge.w >= Math.min(pts[1][0], pts[2][0]),
      `${at}: the 0 sits on the line, clear of every tile`);
    ok(inside(pr, sc.width, sc.height) && pts.every((p) => p[0] >= 0 && p[0] <= sc.width && p[1] >= 0 && p[1] <= sc.height), `${at}: the line outside the picture`);
    checkTiles(at, T, L, sc, W, CFG);
  }));
  // picks that aren't a zero pair: said why, nothing marked, nothing moved
  const bad = [];
  if (loose.length) bad.push([{ a: loose[0].id, b: loose[0].id }, 'same-term'], [{ a: loose[0].id, b: 'nope' }, 'no-such-term']);
  loose.forEach((a) => loose.forEach((b) => {
    if (a === b) return;
    if (a.like !== b.like) bad.push([{ a: a.id, b: b.id }, 'not-like']);
    else if ((a.value.n < 0) === (b.value.n < 0)) bad.push([{ a: a.id, b: b.id }, 'same-sign']);
  }));
  side.terms.filter((t) => t.group).slice(0, 1).forEach((g) => { if (loose.length) bad.push([{ a: g.id, b: loose[0].id }, 'in-group']); });
  side.terms.filter((t) => !t.group && t.value.n === 0).slice(0, 1).forEach((z) => { const o = loose.find((t) => t.like === z.like); if (o) bad.push([{ a: z.id, b: o.id }, 'zero-term']); });
  bad.slice(0, 8).forEach(([pr, reason]) => {
    const sc = P.tiles(T, { width: W, pair: pr });
    ok(sc.ok && sc.pair && sc.pair.ok === false && sc.pair.reason === reason && !sc.shapes.some((s) => s.paired || s.type === 'pair') && pos(sc) === basePos,
      `${where}: pair ${pr.a} ${pr.b} should be refused (${reason}), got ${sc.pair && sc.pair.reason}`);
  });
}
// does the segment pass through the inside of box b (not just touch its edge)?
function segmentHits(x1, y1, x2, y2, b) {
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n;
    if (x > b.x + 0.5 && x < b.x + b.w - 0.5 && y > b.y + 0.5 && y < b.y + b.h - 0.5) return true;
  }
  return false;
}

// Shapes with labels: one shape per term in written order, its kind's shape, the term written under it (read
// back, it is the term's value), at least minSize px, apart from the others; the sign by stripes and a minus sign.
let shapesDrawn = 0;
function shapesReason(T, state) {
  const side = T.sides[0], letters = new Set(side.terms.filter((t) => t.variable).map((t) => t.variable));
  if (letters.size > 1) return 'two-letters';
  if (side.terms.some((t) => t.power > 2)) return 'power-above-2';
  const sc = { open: state === 'opened' ? side.groups.map((g) => g.id) : [] }, g = side.groups.find((x) => waiting(sc, x));
  return g ? (g.paren ? 'closed-group' : 'closed-flip') : null;
}
function checkShapes(where, T, sc, W, state) {
  const side = T.sides[0], why = shapesReason(T, state), C = CFG.shapes;
  if (why) { ok(!sc.ok && sc.reason === why, `${where}: shapes should be refused (${why}), got ${sc.ok ? 'shapes' : sc.reason}`); return; }
  ok(sc.ok, `${where}: shapes refused (${sc.reason})`);
  if (!sc.ok) return;
  shapesDrawn++;
  const sh = sc.shapes.filter((s) => s.type === 'shape');
  ok(sh.length === sc.shapes.length && JSON.stringify(sh.map((s) => s.termId)) === JSON.stringify(side.terms.map((t) => t.id)), `${where}: one shape per term, in written order`);
  ok(sc.width <= W + EPS, `${where}: width ${sc.width} > ${W}`);
  const terms = byId(side.terms);
  sh.forEach((s) => {
    const tm = terms[s.termId], q = tm.value, sign = q.n < 0 ? -1 : q.n > 0 ? 1 : 0;
    ok(s.shape === (tm.power === 0 ? '1' : tm.power === 1 ? 'x' : 'x2') && s.sign === sign && s.zero === (sign === 0) && s.like === tm.like, `${where}: shape of ${tm.id}`);
    ok(readsAs(s.label.text, (x) => qv(q) * Math.pow(x, tm.power)), `${where}: shape label "${s.label.text}" isn't ${tm.id}'s value`);
    ok(s.w >= C.minSize - EPS && s.h >= C.minSize - EPS, `${where}: shape ${tm.id} is ${s.w}×${s.h}, under ${C.minSize} px`);
    ok(inside(s, sc.width, sc.height), `${where}: shape ${tm.id} outside the picture`);
    ok(inside({ x: s.body.x - s.x, y: s.body.y - s.y, w: s.body.w, h: s.body.h }, s.w, s.h), `${where}: shape ${tm.id} body outside its box`);
    const lw = P.textWidth(s.label.text, 18);
    ok(s.label.x - lw / 2 >= s.x - EPS && s.label.x + lw / 2 <= s.x + s.w + EPS && s.label.y + 9 <= s.y + s.h + EPS && s.label.y - 9 >= s.body.y + s.body.h, `${where}: label of ${tm.id} outside its box or over the shape`);
    // the tiles' proportions: x² is long × long, x is unit × long, a number unit × unit
    ok(s.body.w === (s.shape === 'x2' ? C.long : C.unit) && s.body.h === (s.shape === '1' ? C.unit : C.long), `${where}: shape ${tm.id} size`);
    if (sign < 0) ok(s.hatch.length > 0 && s.minus && s.hatch.every((l) => l[0] >= s.body.x - EPS && l[2] <= s.body.x + s.body.w + EPS && Math.min(l[1], l[3]) >= s.body.y - EPS && Math.max(l[1], l[3]) <= s.body.y + s.body.h + EPS), `${where}: negative shape ${tm.id} needs stripes and a minus sign inside it`);
    else ok(!s.hatch.length && !s.minus, `${where}: shape ${tm.id} has stripes or a minus sign`);
  });
  sh.forEach((a, i) => sh.slice(i + 1).forEach((b) => ok(!overlap(a, b), `${where}: shapes ${a.termId} and ${b.termId} overlap`)));
  ok(sc.text[0].key === 'pic-shapes' && sc.text.length === side.terms.length + 1 && sc.text.slice(1).every((x, i) => {
    const tm = side.terms[i];
    return x.key === 'pic-shape-' + (tm.power === 0 ? '1' : tm.power === 1 ? 'x' : 'x2') && x.params.letter === tm.variable && x.params.term.key.indexOf('pic-term-') === 0;
  }), `${where}: shapes words`);
}

// every scene of one line, both states, both widths
function scenes(T, state, W, opts) {
  const o = Object.assign({ state, width: W }, opts || {});
  return {
    tiles: P.tiles(T, o), groups: P.termGroups(T, o), symbols: P.symbols(T, o),
    lines: T.ok ? T.sides[0].likes.map((l) => ({ like: l.like, sc: P.numberLine(T, Object.assign({ like: l.like }, o)) })) : []
  };
}
const ALL_KEYS = new Set();
function checkAll(where, input) {
  const T = S.terms(input), L = S.parseLine(input), C = CFG;
  const res = {};
  for (const W of WIDTHS) {
    for (const state of STATES) {
      const at = `${where} [${state}, ${W}px]`, sc = scenes(T, state, W);
      res[state + W] = sc;
      [sc.tiles, sc.groups, sc.symbols].concat(sc.lines.map((l) => l.sc)).forEach((x) => {
        ok(x && typeof x.ok === 'boolean' && Array.isArray(x.text) && x.text.length, `${at}: not a scene`);
        ok(x.reason !== 'internal', `${at}: ${x.kind} failed inside: ${x.error}`);
        x.text.forEach((it) => { ALL_KEYS.add(it.key); (function walk(p) { Object.values(p || {}).forEach((v) => { if (Array.isArray(v)) v.forEach((y) => { ALL_KEYS.add(y.key); walk(y.params); }); else if (v && v.key) { ALL_KEYS.add(v.key); walk(v.params); } }); })(it.params); });
        if (!x.ok) ok(x.shapes.length === 0 && typeof x.reason === 'string', `${at}: refusal shape`);
      });
      if (!T.ok) continue;
      if (sc.tiles.ok) checkTiles(`${at} tiles`, T, L, sc.tiles, W, C);
      if (sc.groups.ok) checkGroups(`${at} term groups`, T, sc.groups, W);
      sc.lines.forEach((l) => {
        if (!l.sc.ok) return;
        checkLine(`${at} number line ${l.like}`, T, L, l.sc, W, l.like);
        // the same line with its end hidden (for the mistake pictures): the detached arrow clears every label too
        const hid = P.numberLine(T, { state, width: W, like: l.like, hideEnd: true });
        if (hid.ok) checkLineGeometry(`${at} number line ${l.like} hidden end`, hid, W);
      });
      if (sc.symbols.ok) checkSymbols(`${at} symbols`, T, sc.symbols, state);
      ok(sc.symbols.ok, `${at}: symbols refused (${sc.symbols.reason})`);
      // V2 explore mode: shapes, tap targets on every picture, the sorting tray and zero pairs
      const shp = P.shapes(T, { state, width: W });
      ok(shp.reason !== 'internal', `${at}: shapes failed inside: ${shp.error}`);
      shp.text.forEach((it) => ALL_KEYS.add(it.key));
      if (T.kind === 'expr') checkShapes(`${at} shapes`, T, shp, W, state);
      [sc.tiles, sc.groups, sc.symbols, shp].concat(sc.lines.map((l) => l.sc)).forEach((x) => checkTargets(`${at} ${x.kind} targets`, x));
      if (state === 'written' && T.kind === 'expr') {
        checkSorted(`${at} term groups`, T, W);
        checkPairs(`${at} tiles`, T, L, W);
      }
    }
    if (T.ok && res['written' + W].tiles.ok) checkSlots(`${where} [${W}px]`, res['written' + W].tiles, res['opened' + W].tiles);
    if (T.ok) ok(res['written' + W].tiles.ok === res['opened' + W].tiles.ok, `${where}: tiles drawn in one state only`);
  }
  return { T, res };
}

// ---------------------------------------------------------------------------- the matrix
function lineSummary(sc) {
  return sc.lines.map((l) => l.like + '=' + (l.sc.ok ? l.sc.total : '!' + l.sc.reason)).join(' ');
}
let matrixRows = 0;
MATRIX.forEach((row) => {
  matrixRows++;
  const where = `"${row.input}"`, { T, res } = checkAll(where, row.input);
  if (row.refused) {
    ok(!T.ok && T.reason === row.refused, `${where}: the engine should refuse it (${row.refused}), got ${T.ok ? 'ok' : T.reason}`);
    const sc = res['written324'];
    [sc.tiles, sc.groups, sc.symbols, P.numberLine(T, {})].forEach((x) => ok(!x.ok && x.reason === row.refused, `${where}: ${x.kind} should refuse with ${row.refused}`));
    return;
  }
  ok(T.ok, `${where}: the engine couldn't read it (${T.reason})`);
  if (!T.ok) return;
  if (row.equation) {
    const sc = res['written324'];
    [sc.tiles, sc.groups, P.numberLine(T, {})].forEach((x) => ok(!x.ok && x.reason === 'not-an-expression', `${where}: ${x.kind} should refuse an equation`));
    ok(sc.symbols.ok && sc.symbols.joined === T.normalized, `${where}: symbols of an equation`);
    return;
  }
  STATES.forEach((state) => {
    const sc = res[state + '324'], want = typeof row.tiles === 'object' ? row.tiles[state] : row.tiles;
    if (want.charAt(0) === '!') ok(!sc.tiles.ok && sc.tiles.reason === want.slice(1), `${where} ${state}: tiles should be refused (${want.slice(1)}), got ${sc.tiles.ok ? 'tiles' : sc.tiles.reason}`);
    else ok(sc.tiles.ok && tileCounts(sc.tiles) === want, `${where} ${state}: tiles "${sc.tiles.ok ? tileCounts(sc.tiles) : sc.tiles.reason}", want "${want}"`);
    if (row.empty !== undefined) ok(sc.tiles.ok && sc.tiles.shapes.filter((s) => s.type === 'empty').length === row.empty, `${where}: empty slots`);
    if (row.letter) ok(sc.tiles.ok && sc.tiles.shapes.filter((s) => s.type === 'tile' && s.tile !== '1').every((s) => s.letter === row.letter && s.label.text === row.letter), `${where}: tiles should use the letter ${row.letter}`);
    if (row.rows) ok(sc.tiles.ok && new Set(sc.tiles.shapes.map((s) => s.y)).size === row.rows, `${where}: ${row.rows} rows (rows of ${CFG.tiles.perRow})`);
    if (row.brackets) {
      const br = sc.tiles.ok ? sc.tiles.shapes.filter((s) => s.type === 'bracket') : [];
      const got = br.length + '/' + br.filter((b) => b.tab).length;
      ok(got === (state === 'written' ? row.brackets : '0/0'), `${where} ${state}: frames ${got}`);
    }
    const nlWant = typeof row.nl === 'object' ? row.nl[state] : row.nl;
    ok(lineSummary(sc) === nlWant, `${where} ${state}: number lines "${lineSummary(sc)}", want "${nlWant}"`);
    // term groups draw every expression the engine reads, unless the row says why not (a number worked out, rule 2)
    if (row.groups) ok(!sc.groups.ok && sc.groups.reason === row.groups.slice(1), `${where} ${state}: term groups should be refused (${row.groups.slice(1)}), got ${sc.groups.ok ? 'term groups' : sc.groups.reason}`);
    else ok(sc.groups.ok, `${where} ${state}: term groups refused (${sc.groups.reason})`);
  });
});

// ---------------------------------------------------------------------------- counts as written (rule 2)
// Tiles and term groups draw a number only as the student wrote it. A number worked out from a product, a quotient or a
// power (and a letter times a letter, a power of a product, x⁰, x¹) gets no tiles and no term groups in either state,
// with words: on a number-only line those tiles were the answer (the Simplify review's measure M3: "What's next?" level
// 3 drew it on 44 bank problems), and a term-groups chip said it too ("Simplify 2 · 3 + x − x": the chip 6; after
// 4 · x + 4 · 3 − 4x: 12). A group whose copies are worked out gets no tiles; term groups draw it as written while it
// waits (its chip is the group as written), and its terms' numbers only in the opened state, the opened line. The same
// numbers written plainly still draw.
let workedRows = 0;
const chipsOf = (sc) => sc.shapes.filter((s) => s.type === 'chip').map((s) => s.text).join(' | ');
[['−28 ÷ (−7)', 't0.0'], ['(−6)(3) ÷ (−2)', 't0.0'], ['(−2)³', 't0.0'], ['2^3/2^2', 't0.0'], ['0/5', 't0.0'], ['64(0.5)^3', 't0.0'],
  ['3 · 4 + 2', 't0.0'], ['5 + 12/3', 't0.1'], ['6x/2 + 1', 't0.0'], ['5x⁰ + x', 't0.0'], ['x^1 + 2', 't0.0'], ['(2x)² + x', 't0.0'],
  ['2·3(x + 1)', 'g0.0'], ['2²(x + 1)', 'g0.0'], ['(x + 1)·2·3', 'g0.0'],
  // term groups' own rows: a product or a quotient next to like terms, the two lines that drew the answer as a chip
  ['2·3 + x − x', 't0.0'], ['4·x + 4·3 − 4x', 't0.1'], ['x·x + x', 't0.0']].forEach(([input, at]) => {
  workedRows++;
  const T = S.terms(input), where = `worked numbers: "${input}"`;
  if (!ok(T.ok, `${where}: the engine reads it (${T.reason})`)) return;
  const part = [].concat(T.sides[0].terms, T.sides[0].groups).filter((x) => x.id === at)[0];
  const copies = at.charAt(0) === 'g';
  STATES.forEach((state) => {
    const sc = P.tiles(T, { state });
    ok(!sc.ok && sc.reason === 'worked-out' && sc.shapes.length === 0, `${where} ${state}: tiles should be refused (worked-out), got ${sc.ok ? tileCounts(sc) : sc.reason}`);
    ok(!sc.ok && part && sc.at && sc.at.start === part.start && sc.at.end === part.end, `${where} ${state}: the refusal says where (${at})`);
    ['en', 'es'].forEach((lang) => ok(!sc.ok && say(lang)(sc.text) === STR[lang]['pic-why-other'], `${where} ${state} (${lang}): the refusal has words`));
    const tg = P.termGroups(T, { state });
    if (copies) {
      // worked-out copies: the group waits as written (one chip, the group as written), and opens to the opened line
      if (state === 'written') ok(tg.ok && chipsOf(tg) === P.pretty(T.normalized.slice(part.start, part.end).trim()), `${where} written: term groups draw the group as written (${tg.ok ? chipsOf(tg) : tg.reason})`);
      return;
    }
    ok(!tg.ok && tg.reason === 'worked-out' && tg.shapes.length === 0, `${where} ${state}: term groups should be refused (worked-out), got ${tg.ok ? chipsOf(tg) : tg.reason}`);
    ok(!tg.ok && part && tg.at && tg.at.start === part.start && tg.at.end === part.end, `${where} ${state}: the term-groups refusal says where (${at})`);
    ['en', 'es'].forEach((lang) => ok(!tg.ok && say(lang)(tg.text) === STR[lang]['pic-why-other'], `${where} ${state} (${lang}): the term-groups refusal has words`));
  });
});
[['4', '1+4'], ['3x + 4', 'x+3 1+4'], ['−x² + 2', 'x2-1 1+2'], ['2.0x', 'x+2'], ['x + (−3)', 'x+1 1-3']].forEach(([input, want]) => {
  workedRows++;
  const sc = P.tiles(S.terms(input));
  ok(sc.ok && tileCounts(sc) === want, `worked numbers: "${input}" as written still draws (${sc.ok ? tileCounts(sc) : sc.reason})`);
});
// a fraction worked out (reduced, or come out whole) gets no term groups; tiles draw no fraction at all
[['6/4 + x', 't0.0'], ['2x/4 + x', 't0.0'], ['1 + 10/5', 't0.1']].forEach(([input, at]) => {
  workedRows++;
  const T = S.terms(input), where = `worked numbers: "${input}"`;
  if (!ok(T.ok, `${where}: the engine reads it (${T.reason})`)) return;
  const part = T.sides[0].terms.filter((x) => x.id === at)[0];
  STATES.forEach((state) => {
    const tg = P.termGroups(T, { state });
    ok(!tg.ok && tg.reason === 'worked-out' && part && tg.at && tg.at.start === part.start, `${where} ${state}: term groups should be refused (worked-out) at ${at}, got ${tg.ok ? chipsOf(tg) : tg.reason}`);
  });
});
// term groups keep a number as written, a fraction too: its chip is its own numbers (x/2 is (1/2)x), never one worked out
[['4 + x − x', '4 | x | −x'], ['4·x − 4x + 3', '4x | −4x | 3'], ['x/2 + x/3', '(1/2)x | (1/3)x'], ['(1/2)x + (1/4)x', '(1/2)x | (1/4)x'],
  ['3/4 + 1/4', '3/4 | 1/4'], ['−x/2 + 1', '−(1/2)x | 1'], ['0.5x + 2 + x', '0.5x | x | 2'], ['2.0x − x', '2x | −x']].forEach(([input, want]) => {
  workedRows++;
  const sc = P.termGroups(S.terms(input));
  ok(sc.ok && chipsOf(sc) === want, `worked numbers: "${input}" term groups as written still draw (${sc.ok ? chipsOf(sc) : sc.reason}, want ${want})`);
});
[['3(x + 1)', 'x+3 1+3'], ['(−3)(x − 2)', 'x+3 1-6'], ['(x + 1)3', 'x+3 1+3']].forEach(([input, want]) => {
  workedRows++;
  const sc = P.tiles(S.terms(input));
  ok(sc.ok && tileCounts(sc) === want, `worked numbers: "${input}" (copies as written) still draws (${sc.ok ? tileCounts(sc) : sc.reason})`);
});

// ---------------------------------------------------------------------------- the owner's decisions
// 1. A negative tile has its kind's color: the same kind classes as a positive one; the sign is the stripes and
//    the minus sign. In the CSS, nothing about a negative tile changes a fill.
// SVG elements only, plus (explore mode's draw(..., { interactive: true })) the HTML frame and its words, made with
// createElementNS in the XHTML namespace
function fakeDoc() {
  function Elem(ns, tag) { this.ns = ns; this.tagName = tag; this.attrs = {}; this.children = []; this.text = null; }
  Elem.prototype.setAttribute = function (k, v) {
    if (typeof v !== 'string') throw new Error('attribute ' + k + ' is not a string');
    this.attrs[k] = v;
  };
  Elem.prototype.getAttribute = function (k) { return k in this.attrs ? this.attrs[k] : null; };
  Elem.prototype.appendChild = function (c) { this.children.push(c); return c; };
  Object.defineProperty(Elem.prototype, 'textContent', { get() { return this.text; }, set(v) { this.text = String(v); } });
  Object.defineProperty(Elem.prototype, 'innerHTML', { get() { return ''; }, set() { throw new Error('innerHTML used'); } });
  return {
    createElementNS(ns, tag) {
      if (ns === HTML_NS && (tag === 'div' || tag === 'p')) return new Elem(ns, tag);
      if (ns !== SVG_NS) throw new Error('not SVG');
      return new Elem(ns, tag);
    },
    createElement() { throw new Error('createElement used: that makes HTML elements, not SVG'); }
  };
}
function walk(e, fn) { fn(e); e.children.forEach((c) => walk(c, fn)); }
function find(root, cls) { const out = []; walk(root, (e) => { if ((' ' + (e.attrs.class || '') + ' ').indexOf(' ' + cls + ' ') >= 0) out.push(e); }); return out; }
function classOf(e) { return (e.attrs.class || '').split(' '); }

{
  const neg = P.tiles(S.terms('−x + 4 − 2x')), pos = P.tiles(S.terms('3x + 2'));
  const svgN = P.draw(neg, fakeDoc(), say('en')), svgP = P.draw(pos, fakeDoc(), say('en'));
  const nx = find(svgN, 'tile--x'), px = find(svgP, 'tile--x');
  ok(nx.length === 3 && px.length === 3, 'decision 1: x tiles drawn');
  const kindClasses = (e) => classOf(e).filter((c) => c !== 'tile--neg' && c !== 'tile--pos').sort().join(' ');
  ok(nx.every((e) => kindClasses(e) === kindClasses(px[0])), 'decision 1: a negative x tile has the same kind classes (color) as a positive one');
  ok(nx.every((e) => find(e, 'tile__hatch').length > 0 && find(e, 'tile__minus').length === 1), 'decision 1: negative x tiles have stripes and a minus sign');
  ok(px.every((e) => find(e, 'tile__hatch').length === 0 && find(e, 'tile__minus').length === 0), 'decision 1: positive x tiles have no stripes or minus sign');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'pictures.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = css.split('}').map((r) => r.split('{')).filter((r) => r.length === 2);
  ok(!rules.some((r) => /neg|pos/.test(r[0]) && /(^|;|\s)fill\s*:/.test(r[1]) && /tile/.test(r[0])), 'decision 1: no CSS rule colors a tile by its sign');
  ok(/\.tile__face\s*\{[^}]*fill:\s*var\(--k-face\)/.test(css), 'decision 1: a tile face takes its kind color');
}
// 2. No tiles for fractions, decimals, x³, two letters or too many tiles, while term groups and the number line
//    (whole numbers) still draw.
[['x/2 + 3', 'fraction', '1'], ['0.5x + 1.5x', 'decimal', null], ['x³ + 2x', 'power-above-2', 'x'], ['2x + 3y + x', 'two-letters', 'y'],
  ['13x + 1', 'too-many-tiles', 'x'], ['9x² − 25', 'too-many-tiles', '1'], ['(4x + 6)/2', 'fraction-multiplier', null]].forEach(([input, reason, like]) => {
  const T = S.terms(input), tl = P.tiles(T);
  ok(!tl.ok && tl.reason === reason && tl.at && typeof tl.at.start === 'number', `decision 2: "${input}" gets no tiles (${reason}) and says where`);
  ok(P.termGroups(T).ok, `decision 2: "${input}" still gets term groups`);
  if (like) ok(P.numberLine(T, { like }).ok, `decision 2: "${input}" still gets a number line for ${like}`);
  ok(tl.text.length === 1 && STR.en[tl.text[0].key] && STR.es[tl.text[0].key], `decision 2: "${input}" says why in both languages`);
});
// 3. Parentheses not opened yet: −(x + 2) is one frame with a minus sign; 3(x − 4) is 3 frames; term groups wait
//    (a "still in parentheses" chip) and so does the number line; opening keeps every slot and flips the signs.
{
  const T1 = S.terms('−(x + 2)'), w1 = P.tiles(T1), o1 = P.tiles(T1, { state: 'opened' });
  const f1 = w1.shapes.filter((s) => s.type === 'bracket');
  ok(f1.length === 1 && f1[0].tab && f1[0].tab.minus && f1[0].badge.sign === -1, 'decision 3: −(x + 2) is one frame with a minus sign');
  ok(w1.shapes.filter((s) => s.type === 'tile').every((s) => s.sign === 1), 'decision 3: as written, the tiles inside −(x + 2) are positive');
  ok(o1.shapes.filter((s) => s.type === 'tile').every((s) => s.sign === -1) && !o1.shapes.some((s) => s.type === 'bracket'), 'decision 3: opened, every tile flips and the frame goes');
  checkSlots('decision 3: −(x + 2)', w1, o1);
  const svg = P.draw(w1, fakeDoc(), say('en'));
  ok(find(svg, 'pic-bracket__minus').length === 1, 'decision 3: the frame draws its minus sign');
  const T3 = S.terms('3(x − 4)'), w3 = P.tiles(T3), f3 = w3.shapes.filter((s) => s.type === 'bracket');
  ok(f3.length === 3 && f3.every((b, i) => b.copy === i + 1 && b.copies === 3 && !b.tab), 'decision 3: 3(x − 4) is 3 copies of the frame');
  ok(w3.text.some((x) => x.key === 'pic-tiles-copies' && x.params.n === 3), 'decision 3: the words say 3 copies');
  const g3 = P.termGroups(T3);
  ok(g3.shapes.some((s) => s.type === 'bin' && s.bin === 'parens') && g3.shapes.some((s) => s.type === 'chip' && s.role === 'group' && s.text === '3(x \u2212 4)'), 'decision 3: term groups show a "still in parentheses" chip');
  ok(P.numberLine(T3, { like: 'x' }).reason === 'closed-group' && P.numberLine(T3, { like: 'x', state: 'opened' }).ok, 'decision 3: the number line waits until the parentheses are opened');
  ok(P.termGroups(T3, { state: 'opened' }).shapes.filter((s) => s.type === 'bin').map((s) => s.bin).join(' ') === 'x 1', 'decision 3: opened, the terms are sorted');
  // the minus sign of a group taken away is bigger than any tile's own minus sign (it applies to the whole group),
  // and each copy of a group with copies says which copy it is ("1 of 3"), clear of the minus tab
  const T5 = S.terms('5x − 3(x − 2)'), w5 = P.tiles(T5), f5 = w5.shapes.filter((s) => s.type === 'bracket');
  const tileMinus = w5.shapes.filter((s) => s.type === 'tile' && s.minus).map((s) => s.minus);
  ok(f5.length === 3 && tileMinus.length && f5.every((b) => b.tab && tileMinus.every((m) => b.tab.minus.w > m.w && b.tab.minus.h > m.h)), 'decision 3: a group\'s minus sign is bigger than a tile\'s');
  ok(f5.every((b, i) => b.badge.box && b.badge.label && P.words([b.badge.label], t('en')) === (i + 1) + ' of 3' && P.words([b.badge.label], t('es')) === (i + 1) + ' de 3' &&
    !overlap(b.badge.box, b.tab) && b.badge.box.x + b.badge.box.w <= b.x + b.w && inside(b.badge.box, w5.width, w5.height)), 'decision 3: each copy has a "1 of 3" badge, clear of the minus tab');
  ok(f1[0].badge.box === null && f3.every((b) => b.badge.box && !b.tab), 'decision 3: one copy has no badge; copies without a minus have no tab');
  const svg5 = P.draw(w5, fakeDoc(), say('en')), badgeTexts = [];
  walk(svg5, (e) => { if (e.tagName === 'text' && classOf(e).indexOf('pic-bracket__badge-text') >= 0) badgeTexts.push(e.text); });
  ok(badgeTexts.join('|') === '1 of 3|2 of 3|3 of 3' && find(svg5, 'pic-bracket__minus').length === 3, 'decision 3: draw() paints the badges and the minus signs');
  // as written, 4(x + 1)/2 is 4 copies divided by 2: no tiles, and term groups and number lines wait (even 2(x + 1)/2)
  ['4(x + 1)/2', '2(x + 1)/2'].forEach((input) => {
    const T = S.terms(input), g = P.termGroups(T);
    ok(P.tiles(T).reason === 'divided' && P.tiles(T, { state: 'opened' }).reason === 'divided' && P.words(P.tiles(T).text, t('en')) === 'Tiles can\u2019t show dividing yet.' &&
      P.words(P.tiles(T).text, t('es')) === 'Las fichas todavía no muestran divisiones.', `decision 3: "${input}" gets no tiles (divided), and says why`);
    ok(g.shapes.some((s) => s.type === 'bin' && s.bin === 'parens') && !g.shapes.some((s) => s.type === 'bin' && s.bin === 'x'), `decision 3: "${input}" term groups wait`);
    ok(P.numberLine(T, { like: 'x' }).reason === 'closed-group' && P.numberLine(T, { like: 'x', state: 'opened' }).ok, `decision 3: "${input}" number line waits`);
  });
  // and the term-groups words say a waiting group the way its chip is written: the numbers as written, in
  // written order, never the simplified multiplier (2(x + 1)/2 is not "times 1", 0.5(…) is not "times 1/2")
  const P0 = 'Still in parentheses: ', E0 = 'Todavía entre paréntesis: ';
  [['2(x + 1)/2', '2 copies of a group of x, 1, divided by 2', '2 copias de un grupo con x, 1, dividido entre 2'],
    ['4(x + 1)/2', '4 copies of a group of x, 1, divided by 2', '4 copias de un grupo con x, 1, dividido entre 2'],
    ['−4(x + 1)/2', 'take away 4 copies of a group of x, 1, divided by 2', 'se restan 4 copias de un grupo con x, 1, dividido entre 2'],
    ['6(x+1)/3 - x', '6 copies of a group of x, 1, divided by 3', '6 copias de un grupo con x, 1, dividido entre 3'],
    ['(x+1)/2*2', 'a group of x, 1, divided by 2, times 2', 'un grupo con x, 1, dividido entre 2, por 2'],
    ['−(x + 1)/2', 'take away a group of x, 1, divided by 2', 'se resta un grupo con x, 1, dividido entre 2'],
    ['0.5(2x + 4)', 'a group of 2 x, 4, times 0.5', 'un grupo con 2 x, 4, por 0.5'],
    ['(2x + 4)/0.5', 'a group of 2 x, 4, divided by 0.5', 'un grupo con 2 x, 4, dividido entre 0.5'],
    ['(1/2)(x + 1)', 'a group of x, 1, times 1/2', 'un grupo con x, 1, por 1/2'],
    ['2(x + 1)·3', '2 copies of a group of x, 1, times 3', '2 copias de un grupo con x, 1, por 3'],
    ['(−3)(x − 2)', 'take away 3 copies of a group of x, negative 2', 'se restan 3 copias de un grupo con x, menos 2'],
    ['5x − 3(x − 2)', 'take away 3 copies of a group of x, negative 2', 'se restan 3 copias de un grupo con x, menos 2'],
    ['3(x − 4)', '3 copies of a group of x, negative 4', '3 copias de un grupo con x, menos 4']].forEach(([input, en, es]) => {
    const g = P.termGroups(S.terms(input)), wEn = P.words(g.text, t('en')), wEs = P.words(g.text, t('es'));
    ok(wEn.indexOf(P0 + en + '.') >= 0 && wEs.indexOf(E0 + es + '.') >= 0, `term groups: "${input}" says the group as written ("${wEn}" | "${wEs}")`);
  });
  // one group opened at a time (the mistake pictures flip one group)
  const T2 = S.terms('(7x + 6) − (x + 2)'), one = P.tiles(T2, { state: { open: { 'g0.1': true } } });
  ok(one.ok && one.state === 'mixed' && one.shapes.filter((s) => s.type === 'bracket').length === 1 && tileCounts(one) === 'x+7 x-1 1+6 1-2', 'decision 3: one group opened by itself');
}

// ---------------------------------------------------------------------------- the hidden end (for later steps)
{
  const T = S.terms('3x + 4 + 2x'), sc = P.numberLine(T, { like: 'x', hideEnd: true }), end = sc.shapes.find((s) => s.type === 'end');
  const jumps = sc.shapes.filter((s) => s.type === 'jump'), last = jumps[jumps.length - 1], axis = sc.shapes.find((s) => s.type === 'axis');
  ok(sc.ok && end.v === null && sc.total === null, 'hidden end: no end');
  ok(last.detached && last.to === null && last.line && !last.path, 'hidden end: the last jump is an arrow off the line');
  ok(!axis.ticks.some((tk) => tk.end), 'hidden end: no end label');
  ok(sc.text.some((x) => x.key === 'pic-nl-ask') && !sc.text.some((x) => /pic-nl-end/.test(x.key)), 'hidden end: the words ask, they don\'t tell');
  ok(axis.min <= 3 - 2 && axis.max >= 3 + 2, 'hidden end: the range reaches the last jump on both sides');
  // the range is the same whichever way the last jump goes
  const a = P.numberLine(S.terms('3x + 2x'), { hideEnd: true }).shapes.find((s) => s.type === 'axis');
  const b = P.numberLine(S.terms('3x − 2x'), { hideEnd: true }).shapes.find((s) => s.type === 'axis');
  ok(a.min === b.min && a.max === b.max, 'hidden end: the range doesn\'t give away the direction');
}

// ---------------------------------------------------------------------------- a minus before a negative has no parentheses
// x − −3 is a group without parentheses: its words never ask to open parentheses, in either language
{
  const T = S.terms('x − −3'), nl = P.numberLine(T, { like: '1' });
  ok(nl.reason === 'closed-flip' && P.words(nl.text, t('en')) === 'Work out the two signs first.' && P.words(nl.text, t('es')) === 'Primero resuelve los dos signos.', 'double sign: the number line asks to work out the signs');
  ok(P.tiles(T, { state: 'opened' }).text[0].key === 'pic-tiles-signs' && P.symbols(T, { state: 'opened' }).text[0].key === 'pic-symbols-signs', 'double sign: opened, the words say the signs were worked out');
  ok(P.termGroups(T).text.some((x) => x.key === 'pic-bin-flip-say') && P.words(P.termGroups(T).text, t('en')).indexOf('Minus a negative: take away negative 3.') >= 0, 'double sign: term groups say what is waiting');
  ['written', 'opened'].forEach((state) => {
    const all = [P.tiles(T, { state }), P.termGroups(T, { state }), P.symbols(T, { state })].concat(T.sides[0].likes.map((l) => P.numberLine(T, { state, like: l.like })));
    ok(all.every((sc) => !/parenthes/i.test(P.words(sc.text, t('en'))) && !/paréntesis/i.test(P.words(sc.text, t('es')))), `double sign: no word about parentheses (${state})`);
  });
  const T2 = S.terms('(7x + 6) − (x + 2)');
  ok(P.tiles(T2, { state: 'opened' }).text[0].key === 'pic-tiles-opened' && P.symbols(T2, { state: 'opened' }).text[0].key === 'pic-symbols-opened' &&
    P.symbols(T2).text[0].key === 'pic-symbols', 'parentheses: opened, the words say the parentheses were opened; as written, "Written as"');
  // the term-groups words say what is in each group still waiting
  ok(P.words(P.termGroups(S.terms('−(x + 2) + 4')).text, t('en')) === 'Term groups. Number terms: 4. Still in parentheses: take away a group of x, 2.', 'term groups: the words say what is still in parentheses');
}

// ---------------------------------------------------------------------------- number lines: exact numbers, labels from the config
{
  // with wholeOnly off, positions and the end are exact, and the end label is written the way the terms were
  const NOFRAC = { config: { numberLine: { wholeOnly: false } } };
  [['0.1 + 0.2', '0.3'], ['1/3 + 1/3', '2/3'], ['0.5x + 1.5x', '2'], ['x/2 + x/3', '5/6'], ['0.25 − 1', '−0.75']].forEach(([input, want]) => {
    const T = S.terms(input), L = T.sides[0].likes[0], sc = P.numberLine(T, Object.assign({ like: L.like }, NOFRAC));
    const end = sc.shapes.find((s) => s.type === 'end'), jumps = sc.shapes.filter((s) => s.type === 'jump'), tl = sc.shapes.find((s) => s.type === 'tickLabels');
    const endLabel = sc.ok ? tl.labels.find((a) => a.end) : null, words = P.words(sc.text, t('en'));
    ok(sc.ok && P.numberLine(T, { like: L.like }).reason === 'not-whole', `wholeOnly: "${input}" is drawn only with wholeOnly off`);
    if (!sc.ok) return;
    ok(end.v === qv(L.total) && sc.total === qv(L.total) && jumps[jumps.length - 1].to === qv(L.total), `wholeOnly: "${input}" ends at ${end.v}, the total is ${qv(L.total)}`);
    ok(endLabel && endLabel.text === want && readsAs(endLabel.text, () => qv(L.total)), `wholeOnly: "${input}" end label "${endLabel && endLabel.text}", want "${want}"`);
    ok(words.endsWith('End at ' + want.replace('\u2212', 'negative ') + '.'), `wholeOnly: "${input}" words "${words}"`);
    checkLineGeometry(`wholeOnly "${input}"`, sc, 324);
  });
  // tick labels: at most maxLabels besides the end, whatever range the config allows
  [['900x + x', 1000, 600], ['250x + x', 300, 600], ['45 − 2', 50, 324]].forEach(([input, range, W]) => {
    const sc = P.numberLine(S.terms(input), { width: W, config: { numberLine: { maxRange: range, steps: [{ upTo: range, step: 1 }] } } });
    const axis = sc.ok && sc.shapes.find((s) => s.type === 'axis'), regular = axis ? axis.ticks.filter((tk) => tk.label !== null && !tk.end).length : -1;
    ok(sc.ok && regular <= CFG.numberLine.maxLabels, `labels: "${input}" with range ${range}: ${regular} tick labels`);
    if (sc.ok) checkLineGeometry(`labels "${input}"`, sc, W);
    ok(sc.ok && P.numberLine(S.terms(input), { width: W, config: { numberLine: { maxRange: range, steps: [{ upTo: range, step: 1 }], maxLabels: 4 } } })
      .shapes.find((s) => s.type === 'axis').ticks.filter((tk) => tk.label !== null && !tk.end).length <= 4, `labels: "${input}" keeps to maxLabels 4`);
  });
}

// ---------------------------------------------------------------------------- refusals never throw
{
  const junk = [null, undefined, 0, 'x', {}, { ok: true }, { ok: true, sides: [] }, { ok: true, kind: 'expr', normalized: 'x', sides: [{}] },
    { ok: false }, { ok: false, reason: 'words' }, S.terms(''), S.terms('2 +'), S.terms('x2 + 3x'), S.terms('x ≠ 2')];
  junk.forEach((T, i) => {
    ['tiles', 'termGroups', 'numberLine', 'symbols', 'shapes'].forEach((f) => {
      let r;
      try { r = P[f](T, { state: 'opened', sorted: ['x'], pair: { a: 1 } }); } catch (e) { r = null; ok(false, `refusals: ${f}(junk ${i}) threw ${e.message}`); }
      if (r) ok(r.ok === false && typeof r.reason === 'string' && r.shapes.length === 0 && r.text.length === 1, `refusals: ${f}(junk ${i}) should refuse with data (got ${r.ok} ${r.reason})`);
      let tg;
      try { tg = P.targets(r); } catch (e) { tg = null; ok(false, `refusals: targets(junk ${i}) threw ${e.message}`); }
      if (tg) ok(Array.isArray(tg) && !tg.length, `refusals: targets(junk ${i})`);
    });
  });
  ok(P.draw(P.tiles(S.terms('13x')), fakeDoc(), say('en')) === null, 'refusals: draw() of a refusal is null');
  // odd opts never throw either: junk pairs are refused, junk sorted lists ignored
  const T3 = S.terms('3x + 5 − x');
  [undefined, 'x', 7, [], { a: 't0.0' }, { a: 't0.0', b: 't0.0' }].forEach((pr, i) => {
    const sc = P.tiles(T3, { pair: pr });
    ok(sc.ok && (pr === undefined ? sc.pair === undefined : sc.pair && sc.pair.ok === false), `refusals: odd pair #${i} is refused, the tiles still drawn`);
  });
  ['x', 7, [1, null, 't0.9'], {}].forEach((sorted, i) => {
    const sc = P.termGroups(T3, { sorted });
    ok(sc.ok && (typeof sorted !== 'object' ? !sc.unsorted : !!sc.sorted && sc.sorted.length === 0 && !!sc.unsorted && sc.unsorted.length === 3), `refusals: odd sorted #${i}`);
  });
  ok(P.tiles(S.terms('3x + 2'), { width: 50 }).reason === 'too-narrow', 'refusals: too narrow to draw');
  ok(P.numberLine(S.terms('3x + 2'), { like: 'x^2' }).reason === 'no-such-kind', 'refusals: a kind the line doesn\'t have');
}

// ---------------------------------------------------------------------------- limits come from the config
{
  const T13 = S.terms('13x + 1');
  ok(P.tiles(T13).reason === 'too-many-tiles' && P.tiles(T13, { config: { tiles: { perTerm: 13 } } }).ok, 'config: tiles per term');
  ok(P.tiles(S.terms('3x + 2')).ok && P.tiles(S.terms('3x + 2'), { config: { tiles: { total: 4 } } }).reason === 'too-many-tiles', 'config: tiles in total');
  ok(P.tiles(S.terms('6(x + 1)')).reason === 'too-many-copies' && P.tiles(S.terms('6(x + 1)'), { config: { tiles: { groupCopies: 6 } } }).ok, 'config: copies of a group');
  const rows = (sc) => new Set(sc.shapes.map((s) => s.y)).size;
  ok(rows(P.tiles(S.terms('12'))) === 2 && rows(P.tiles(S.terms('12'), { config: { tiles: { perRow: 6 } } })) === 2 && rows(P.tiles(S.terms('12'), { config: { tiles: { perRow: 4 } } })) === 3, 'config: tiles per row');
  const u = P.tiles(S.terms('x + 1'), { config: { tiles: { unit: 30 } } }).shapes;
  ok(u[1].w === 30 && u[0].h === 30 * CFG.tiles.xLength, 'config: unit tile size and x length');
  ok(CFG.tiles.xLength % 1 !== 0, 'config: the x tile is not a whole number of units long');
  ok(P.numberLine(S.terms('120x')).reason === 'too-far' && P.numberLine(S.terms('120x'), { config: { numberLine: { maxRange: 200, steps: [{ upTo: 200, step: 10 }] } } }).ok, 'config: number line range');
  ok(P.numberLine(S.terms('25x')).shapes.find((s) => s.type === 'axis').step === 2, 'config: number line tick step');
  ok(P.config().tiles.perTerm === CFG.tiles.perTerm && P.config({ config: { tiles: { perTerm: 3 } } }).tiles.total === CFG.tiles.total, 'config: overrides merge with the file');
}

// ---------------------------------------------------------------------------- draw() with a stand-in document
function checkDraw(where, sc) {
  let svg;
  try { svg = P.draw(sc, fakeDoc(), say('en')); } catch (e) { ok(false, `${where}: draw threw ${e.message}`); return; }
  if (!sc.ok) { ok(svg === null, `${where}: a refusal draws nothing`); return; }
  ok(svg && svg.tagName === 'svg' && svg.attrs.role === 'img', `${where}: an <svg role="img">`);
  ok(svg.attrs['aria-label'] === P.words(sc.text, t('en')) && svg.attrs['aria-label'].length > 3 && !/\{|missing/.test(svg.attrs['aria-label']), `${where}: aria-label "${svg.attrs['aria-label']}"`);
  let ids = 0, urls = 0;
  walk(svg, (e) => { if ('id' in e.attrs) ids++; Object.values(e.attrs).forEach((v) => { if (/url\(/.test(v)) urls++; }); if (e.tagName === 'pattern') urls++; });
  ok(!ids && !urls, `${where}: no ids, patterns or url()`);
  if (sc.kind === 'tiles') {
    const tl = sc.shapes.filter((s) => s.type === 'tile'), gs = find(svg, 'tile').filter((e) => classOf(e).indexOf('tile--empty') < 0);
    ok(gs.length === tl.length, `${where}: ${gs.length} tiles drawn, scene has ${tl.length}`);
    gs.forEach((e, i) => {
      const s = tl[i];
      ok(e.attrs['data-term'] === s.termId && e.attrs['data-sign'] === String(s.sign) && e.attrs['data-slot'] === s.slot && e.attrs['data-like'] === s.like &&
        (s.groupId ? e.attrs['data-group'] === s.groupId : !('data-group' in e.attrs)), `${where}: data-* on tile ${s.slot}`);
      ok((find(e, 'tile__hatch').length > 0) === (s.sign < 0) && (find(e, 'tile__minus').length === 1) === (s.sign < 0), `${where}: stripes and minus on ${s.slot}`);
      // the stripes are one <path> per tile, with one stroke per stripe of the scene
      const hp = find(e, 'tile__hatch');
      ok(s.sign < 0 ? hp.length === 1 && hp[0].tagName === 'path' && (hp[0].attrs.d.match(/M/g) || []).length === s.hatch.length && (hp[0].attrs.d.match(/L/g) || []).length === s.hatch.length : !hp.length,
        `${where}: stripes of ${s.slot} should be one path with ${s.hatch.length} strokes`);
    });
  }
  if (sc.kind === 'termGroups' || sc.kind === 'symbols') {
    const texts = [];
    walk(svg, (e) => { if (e.tagName === 'text') texts.push(e.text); });
    sc.shapes.filter((s) => s.type === 'chip').forEach((c) => ok(texts.indexOf(c.show || c.text) >= 0, `${where}: chip "${c.text}" not drawn`));
  }
  if (sc.kind === 'numberLine') {
    ok(find(svg, 'pic-nl__jump--neg').length === sc.shapes.filter((s) => s.type === 'jump' && s.dashed && !s.zero).length, `${where}: dashed jumps`);
    ok(find(svg, 'pic-nl__end').length === (sc.total === null ? 0 : 1), `${where}: end ring`);
  }
}
['3x + 2', '−2x² + x − 1', '5x − 3(x − 2)', 'x − −3', '0x + 3', '3n + 2 − n', '(7x + 6) − (x + 2)', 'x³ + 2x', '−4x + 7 − 2x − 3'].forEach((input) => {
  const T = S.terms(input);
  STATES.forEach((state) => {
    checkDraw(`draw "${input}" tiles ${state}`, P.tiles(T, { state }));
    checkDraw(`draw "${input}" term groups ${state}`, P.termGroups(T, { state }));
    checkDraw(`draw "${input}" symbols ${state}`, P.symbols(T, { state }));
    T.sides[0].likes.forEach((l) => { const sc = P.numberLine(T, { state, like: l.like }); if (sc.ok) checkDraw(`draw "${input}" number line ${l.like} ${state}`, sc); });
  });
});
checkDraw('draw hidden end', P.numberLine(S.terms('3x + 2x'), { hideEnd: true }));
// the words in Spanish too, with nothing left unfilled
['3x + 2', '5x − 3(x − 2)', 'x − −3', '−x² + 4'].forEach((input) => {
  const T = S.terms(input);
  [P.tiles(T), P.termGroups(T), P.numberLine(T), P.symbols(T), P.tiles(T, { state: 'opened' })].forEach((sc) => {
    const es = P.words(sc.text, t('es')), en = P.words(sc.text, t('en'));
    ok(es.length > 3 && en !== es && !/\{|missing/.test(es), `Spanish words for "${input}" ${sc.kind}: "${es}"`);
  });
});
ok(P.words(P.tiles(S.terms('−x² + 2x − 3')).text, t('en')) === 'Algebra tiles. 1 negative x squared tile. 2 x tiles. 3 negative unit tiles.', 'words: tiles in English');
ok(P.words(P.numberLine(S.terms('5x − 3x'), { like: 'x' }).text, t('en')) === 'x terms on a number line. Start at 0. Move 5 to the right. Move 3 to the left. End at 2.', 'words: number line in English');
ok(P.words(P.termGroups(S.terms('3x − 2 + x')).text, t('es')) === 'Grupos de términos. Términos con x: 3 x, x. Términos numéricos: menos 2.', 'words: term groups in Spanish');

// ---------------------------------------------------------------------------- V2: a coefficient of 1 said as a student says it
{
  const T = S.terms('x − x + x² − x² + 1 − 1');
  ok(P.words(P.termGroups(T).text, t('en')) === 'Term groups. x terms: x, negative x. x squared terms: x squared, negative x squared. Number terms: 1, negative 1.', 'spoken: "x", "negative x", "x squared" (never "1 x"); 1 stays "1"');
  ok(P.words(P.termGroups(T).text, t('es')) === 'Grupos de términos. Términos con x: x, menos x. Términos con x al cuadrado: x al cuadrado, menos x al cuadrado. Términos numéricos: 1, menos 1.', 'spoken: in Spanish, "menos x", "x al cuadrado"');
  ok(P.words(P.termGroups(S.terms('3n − n')).text, t('en')) === 'Term groups. n terms: 3 n, negative n.', 'spoken: another letter');
  ok(P.words(P.termGroups(S.terms('x − −x')).text, t('en')).indexOf('Minus a negative: take away negative x.') >= 0, 'spoken: inside a group too');
  ok(JSON.stringify(P.spoken({ n: -1, d: 1 }, 'x', 1)) === JSON.stringify({ key: 'pic-term-x-neg-1', params: { letter: 'x' } }) && P.spoken({ n: 1, d: 2 }, 'x', 1, 'fraction').key === 'pic-term-x' &&
    P.spoken({ n: 1, d: 1 }, null, 0).key === 'pic-term-1', 'spoken: the -1 keys only for a whole coefficient of 1 on x or x²');
}

// ---------------------------------------------------------------------------- V2: the explore-mode pictures, worked examples
{
  const T = S.terms('3x + 5 − x + 2');
  // the tray before sorting lists the terms and nothing else, in both languages
  const g0 = P.termGroups(T, { sorted: [] }), g1 = P.termGroups(T, { sorted: ['t0.0', 't0.2'] });
  ok(P.words(g0.text, t('en')) === 'Term groups. Not sorted yet: 3 x, 5, negative x, 2.' && P.words(g0.text, t('es')) === 'Grupos de términos. Sin ordenar todavía: 3 x, 5, menos x, 2.', 'sorting: before sorting, the words list the terms only');
  ok(P.words(g1.text, t('en')) === 'Term groups. Not sorted yet: 5, 2. x terms: 3 x, negative x.', 'sorting: the x terms sorted, the numbers still waiting');
  ok(P.words(P.termGroups(T, { sorted: ['t0.3', 't0.0'] }).text, t('en')) === 'Term groups. Not sorted yet: 5, negative x. Number terms: 2. x terms: 3 x.', 'sorting: bins in the order sorted');
  ok(P.words(P.termGroups(T, { sorted: { 't0.1': true } }).text, t('en')) === 'Term groups. Not sorted yet: 3 x, negative x, 2. Number terms: 5.', 'sorting: sorted can be a map of term ids');
  // a picked zero pair: 3x's last tile and −x's tile, a line under the row, a "0" on it
  const pr = P.tiles(T, { pair: { a: 't0.2', b: 't0.0' } }), line = pr.shapes.find((s) => s.type === 'pair');
  ok(!!pr.pair && pr.pair.ok && pr.pair.slots.join(' ') === 't0.0/c1/n3 t0.2/c1/n1' && line && line.a === 't0.2' && line.b === 't0.0' && line.label === '0', 'pair: 3x and −x picked (either order)');
  ok(P.words(pr.text, t('en')) === P.words(P.tiles(T).text, t('en')), 'pair: the words stay the same (the page says what was picked)');
  ok(P.tiles(T).pair === undefined && P.tiles(T, { pair: null }).height > P.tiles(T).height, 'pair: without opts.pair the tiles are as before; pair: null makes room for the line');
  // shapes: one per term, in words
  ok(P.words(P.shapes(T).text, t('en')) === 'Shapes with labels. 3 x is a long x bar. 5 is a small number square. negative x is a long x bar. 2 is a small number square.', 'shapes: words in English');
  ok(P.words(P.shapes(S.terms('4x − 2 + x² − x + 3x²')).text, t('es')) === 'Formas con nombre. 4 x es una barra larga de x. menos 2 es un cuadrito de número. x al cuadrado es un cuadrado grande de x². menos x es una barra larga de x. 3 x al cuadrado es un cuadrado grande de x².', 'shapes: words in Spanish');
  // any whole number: 13x and 60x get no tiles but one shape each; 0x is the shape's outline
  [['13x − 2x + 1', 3], ['60x − 3', 2], ['0x + 3', 2], ['x/2 + 3', 2]].forEach(([input, n]) => {
    const sc = P.shapes(S.terms(input));
    ok(sc.ok && sc.shapes.length === n && sc.shapes.every((x) => x.w >= 44 && x.h >= 44), `shapes: "${input}" draws ${n} shapes of 44 px or more`);
  });
  const z0 = P.shapes(S.terms('0x + 3')).shapes[0];
  ok(!!z0 && z0.zero && z0.label.text === '0x', 'shapes: 0x is drawn as an outline labelled 0x');
  [['x³ + 2x', 'power-above-2'], ['2x + 3y', 'two-letters'], ['3(x − 4)', 'closed-group'], ['x − −3', 'closed-flip'], ['3x + 2 = 5', 'not-an-expression']].forEach(([input, reason]) => {
    const sc = P.shapes(S.terms(input));
    ok(!sc.ok && sc.reason === reason && STR.en[sc.text[0].key] && STR.es[sc.text[0].key], `shapes: "${input}" refused (${reason}) with words`);
  });
  ok(P.shapes(S.terms('3(x − 4)'), { state: 'opened' }).ok, 'shapes: drawn once the parentheses are opened');
  // targets: the sizes from the config
  const tl = P.tiles(T), ts = P.targets(tl);
  // a tile block's box is the block padded by hitPad, or minSize when that is more (a row of unit tiles: 22 + 2 · 3 < 44)
  ok(ts.length === 4 && ts.every((x) => x.box.w >= TCFG.minSize && x.box.h >= TCFG.minSize) && ts[1].box.h === Math.max(22 + 2 * TCFG.hitPad, TCFG.minSize), 'targets: tile blocks padded by hitPad, at least minSize');
  // padded by hitPad alone when minSize is under it, as before
  const ts0 = P.targets(P.tiles(T, { config: { explore: { targets: { minSize: 0 } } } }), { config: { explore: { targets: { minSize: 0 } } } });
  ok(ts0.length === 4 && ts0[1].box.h === 22 + 2 * TCFG.hitPad, 'targets: with minSize 0 a tile block is padded by hitPad alone');
  if (ts.length !== 4) ts.push({ box: { x: 0, y: 0, w: 0, h: 0 } }, { box: { x: 0, y: 0, w: 0, h: 0 } });
  const big = P.targets(tl, { config: { explore: { targets: { hitPad: 10, minSize: 60 } } } });
  ok(big.length === 4 && big.every((x) => x.box.w > ts[0].box.w - 80) && big.every((a, i) => big.slice(i + 1).every((b) => !overlap(a.box, b.box))) && big[1].box.h > ts[1].box.h,
    'targets: config overrides change the boxes (merged one level deep), and boxes still never overlap');
  ok(P.config({ config: { explore: { targets: { minSize: 30 } } } }).explore.targets.hitPad === TCFG.hitPad, 'config: overrides merge at every level');
  ok(P.targets(P.numberLine(T, { like: 'x' })).length === 0 && P.targets(P.tiles(S.terms('13x'))).length === 0 && P.targets(null).length === 0, 'targets: none for a number line or a refusal');
  const gt = P.targets(P.termGroups(S.terms('3x − (2x − 5)')));
  ok(gt.some((x) => x.groupId === 'g0.0' && x.termId === null && x.termIds.join(' ') === 't0.1 t0.2'), 'targets: a group still in parentheses is one target with its terms');
}

// ---------------------------------------------------------------------------- V2: interactive draw and mark()
{
  const T = S.terms('3x + 5 − x + 2'), en = say('en');
  const frame = P.draw(P.tiles(T), fakeDoc(), en, { interactive: true });
  ok(frame && frame.ns === HTML_NS && frame.tagName === 'div' && classOf(frame).indexOf('pic-frame') >= 0 && frame.attrs['data-pic'] === 'tiles', 'interactive draw: an HTML frame');
  const p = frame.children[0] || { attrs: {} }, svg = frame.children[1] || { attrs: {} };
  ok(frame.children.length === 2 && p.tagName === 'p' && p.ns === HTML_NS && classOf(p).indexOf('pic-frame__words') >= 0 && classOf(p).indexOf('sr-only') >= 0 &&
    p.text === P.words(P.tiles(T).text, t('en')), 'interactive draw: a visually hidden description with the words');
  ok(svg.tagName === 'svg' && svg.attrs['aria-hidden'] === 'true' && !('role' in svg.attrs) && !('aria-label' in svg.attrs) && svg.attrs.focusable === 'false', 'interactive draw: the SVG is aria-hidden, with no role or label');
  ['termGroups', 'symbols', 'shapes', 'numberLine'].forEach((k) => {
    const f = P.draw(P[k](T, k === 'termGroups' ? { sorted: [] } : {}), fakeDoc(), en, { interactive: true });
    const words = f && f.children[0] ? String(f.children[0].text || '') : '';
    ok(f && f.tagName === 'div' && f.children[1].attrs['aria-hidden'] === 'true' && words.length > 3 && !/\{|missing/.test(words), `interactive draw: ${k}`);
  });
  const plain = P.draw(P.tiles(T), fakeDoc(), en);
  ok(plain.tagName === 'svg' && plain.attrs.role === 'img' && !('aria-hidden' in plain.attrs), 'draw: without interactive, still an <svg role="img">');
  ok(P.draw(P.tiles(S.terms('13x')), fakeDoc(), en, { interactive: true }) === null, 'interactive draw: a refusal draws nothing');
  // mark(): the same term outlined in every picture at once, by data-term; [] clears
  const box = fakeDoc().createElementNS(HTML_NS, 'div');
  [P.tiles(T), P.termGroups(T), P.symbols(T), P.shapes(T), P.numberLine(T, { like: 'x' })].forEach((sc) => { const d = P.draw(sc, fakeDoc(), en, { interactive: true }); if (d) box.appendChild(d); });
  const marked = () => { const out = []; walk(box, (e) => { if (classOf(e).indexOf('is-marked') >= 0) out.push(e); }); return out; };
  const n = P.mark(box, ['t0.0', 't0.2']), m1 = marked();
  // 3 + 1 tiles, 2 chips in term groups, 2 in symbols, 2 shapes, 2 jumps
  ok(n === 12 && m1.length === 12 && m1.every((e) => ['t0.0', 't0.2'].indexOf(e.attrs['data-term']) >= 0), `mark: 3x and −x outlined in all five pictures (${n}, ${m1.length})`);
  const before = m1.length ? classOf(m1[0]).filter((c) => c !== 'is-marked').join(' ') : 'none';
  P.mark(box, 't0.1');
  ok(marked().length === 5 + 1 + 1 + 1 && marked().every((e) => e.attrs['data-term'] === 't0.1'), 'mark: a new pick replaces the old one');
  ok(m1.length > 0 && classOf(m1[0]).join(' ') === before, 'mark: unmarking leaves the other classes alone');
  ok(P.mark(box, []) === 0 && marked().length === 0 && P.mark(null, ['t0.0']) === 0, 'mark: [] clears; no root, nothing');
  ok(P.mark(box, ['t0.0'], 'is-picked') === 3 + 1 + 1 + 1 + 1 && marked().length === 0, 'mark: another class name');
  // V3 pictures for mistakes: opts.focus puts a group's frames (tiles) and chips (symbols) in focus, by a class only;
  // nothing else in the scene changes, and the group stays as written. mark() takes a group's id too: the group's
  // own chip (term groups, the parentheses chips of the symbols), which has no term.
  const Tg = S.terms('5x − 3(x − 2) + (x + 1)'), plainT = P.tiles(Tg), focusT = P.tiles(Tg, { focus: 'g0.0' });
  const strip = (sc) => JSON.stringify(sc.shapes.map((x) => { const o = Object.assign({}, x); delete o.focus; return o; }));
  ok(focusT.ok && focusT.state === 'written' && strip(focusT) === strip(plainT) && focusT.text.length === plainT.text.length, 'focus: the tiles scene is the written one, only the frames know');
  ok(focusT.shapes.filter((x) => x.type === 'bracket' && x.groupId === 'g0.0').every((x) => x.focus === true) && focusT.shapes.filter((x) => x.type === 'bracket' && x.groupId === 'g0.0').length === 3 &&
    focusT.shapes.filter((x) => x.type === 'bracket' && x.groupId !== 'g0.0').every((x) => !('focus' in x)) && plainT.shapes.every((x) => !('focus' in x)), 'focus: every copy of the group has it, the other group and a plain scene do not');
  const fsvg = P.draw(focusT, fakeDoc(), en), fb = find(fsvg, 'pic-bracket--focus');
  ok(fb.length === 3 && fb.every((e) => e.attrs['data-group'] === 'g0.0' && classOf(e).indexOf('pic-bracket') >= 0) && find(P.draw(plainT, fakeDoc(), en), 'pic-bracket--focus').length === 0, 'focus: pic-bracket--focus on the frames of that group only');
  const focusS = P.symbols(Tg, { focus: 'g0.1' }), fchips = focusS.shapes.filter((c) => c.focus);
  ok(focusS.ok && focusS.joined === P.symbols(Tg).joined && fchips.map((c) => c.text).join(' ') === '+ ( x + 1 )' && fchips.every((c) => c.groupId === 'g0.1'), 'focus: the symbols chips of the group (parentheses and terms), the line unchanged');
  ok(find(P.draw(focusS, fakeDoc(), en), 'pic-chip--focus').length === 4 && find(P.draw(P.symbols(Tg), fakeDoc(), en), 'pic-chip--focus').length === 0, 'focus: pic-chip--focus on those chips only');
  ok(P.tiles(Tg, { focus: 'nope' }).shapes.every((x) => !('focus' in x)) && P.tiles(Tg, { focus: 'g0.0', state: 'opened' }).shapes.every((x) => x.type !== 'bracket'), 'focus: an unknown id or an opened group puts nothing in focus');
  const gbox = fakeDoc().createElementNS(HTML_NS, 'div');
  [P.tiles(Tg, { focus: 'g0.0' }), P.termGroups(Tg), P.symbols(Tg, { focus: 'g0.0' })].forEach((sc) => { const d = P.draw(sc, fakeDoc(), en, { interactive: true }); if (d) gbox.appendChild(d); });
  const outlined = () => { const out = []; walk(gbox, (e) => { if (classOf(e).indexOf('is-outlined') >= 0) out.push(e); }); return out; };
  const ng = P.mark(gbox, ['t0.1', 't0.2', 'g0.0'], 'is-outlined'), og = outlined();
  // tiles: 3 copies × (1 + 2 tiles) and 3 frames; term groups: the group's chip; symbols: 2 term chips + "− 3(" and ")"
  ok(ng === 9 + 3 + 1 + 2 + 2 && og.length === ng && og.every((e) => e.attrs['data-term'] ? ['t0.1', 't0.2'].indexOf(e.attrs['data-term']) >= 0 : e.attrs['data-group'] === 'g0.0'), `mark: a group id outlines its tiles, frames and chips (${ng}, ${og.length})`);
  ok(P.mark(gbox, ['g0.0'], 'is-outlined') === 3 + 1 + 2 && outlined().every((e) => !e.attrs['data-term'] && e.attrs['data-group'] === 'g0.0'), 'mark: a group id alone outlines only what stands for the whole group');
  ok(P.mark(gbox, [], 'is-outlined') === 0 && outlined().length === 0, 'mark: cleared again');
  // the drawn pair and shapes
  const pairSvg = P.draw(P.tiles(T, { pair: { a: 't0.0', b: 't0.2' } }), fakeDoc(), en);
  ok(find(pairSvg, 'tile--paired').length === 2 && find(pairSvg, 'pic-pair').length === 1 && find(pairSvg, 'pic-pair__line').length === 1 && find(pairSvg, 'pic-pair__halo').length === 1 &&
    (find(pairSvg, 'pic-pair__zero')[0] || {}).text === '0' && !('data-term' in (find(pairSvg, 'pic-pair')[0] || { attrs: {} }).attrs), 'draw: the pair line, its halo and its 0 (no data-term on it)');
  const shSvg = P.draw(P.shapes(S.terms('3x − x² + 0x − 2')), fakeDoc(), en) || fakeDoc().createElementNS(SVG_NS, 'svg'), gs = find(shSvg, 'pic-shape');
  ok(gs.length === 4 && gs.map((e) => e.attrs['data-term'] + ' ' + e.attrs['data-sign']).join('|') === 't0.0 1|t0.1 -1|t0.2 0|t0.3 -1' && find(shSvg, 'pic-shape--zero').length === 1 &&
    gs.length === 4 && find(gs[1], 'tile__hatch').length === 1 && find(gs[1], 'tile__minus').length === 1 && !find(gs[0], 'tile__hatch').length, 'draw: shapes with data-term, data-sign, stripes and minus signs on negatives');
  const texts = [];
  walk(shSvg, (e) => { if (e.tagName === 'text') texts.push(e.text); });
  ok(texts.join(' ') === '3x −x² 0x −2', 'draw: each shape has its term written under it');
}

// ---------------------------------------------------------------------------- numbers as students write them
[[{ n: 3, d: 10 }, 'decimal', '0.3'], [{ n: -3, d: 10 }, 'decimal', '\u22120.3'], [{ n: 1, d: 2 }, 'fraction', '1/2'], [{ n: 1, d: 2 }, 'decimal', '0.5'],
  [{ n: 1, d: 3 }, 'decimal', '1/3'], [{ n: 5, d: 4 }, 'decimal', '1.25'], [{ n: 7, d: 1 }, 'integer', '7'], [{ n: -12, d: 1 }, 'integer', '\u221212'],
  [{ n: 1, d: 16 }, 'decimal', '0.0625']].forEach(([q, w, want]) => ok(P.numText(q, w) === want, `numText ${q.n}/${q.d} ${w}: "${P.numText(q, w)}", want "${want}"`));
ok(S.fmtNum(0.3) === '3/10' && P.termText({ n: 3, d: 10 }, 'x', 1, 'decimal') === '0.3x' && P.termText({ n: 1, d: 2 }, 'x', 1, 'fraction') === '(1/2)x', 'numText keeps decimals as decimals (fmtNum doesn\'t)');

// ---------------------------------------------------------------------------- every line of the practice problems and the real work, plus generated ones
function corpusLines() {
  const out = [];
  D.problems.forEach((p) => ['sample', 'solution'].forEach((k) => (p[k] || []).forEach((l) => out.push(l))));
  const dir = path.join(__dirname, 'real', 'work');
  fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().forEach((f) => (JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).lines || []).forEach((l) => out.push(l)));
  return out;
}
function generatedLines(n, seed) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const term = (first) => {
    const c = pick([0, 1, 1, 2, 3, 4, 5, 6]), p = pick([0, 1, 1, 2]), v = p === 0 ? '' : p === 1 ? 'x' : pick(['x²', 'x^2']);
    const body = p && c === 1 ? v : c + v, neg = r() < 0.4;
    return first ? (neg ? '−' : '') + body : (neg ? pick([' − ', ' + −', ' − −']) : ' + ') + body;
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    let text = '';
    const k = 1 + Math.floor(r() * 4);
    for (let j = 0; j < k; j++) {
      if (r() < 0.25) {
        const inner = term(true) + term(false), form = pick(['(', '−(', '2(', '3(', '−2(']);
        text += (j ? (form.charAt(0) === '−' ? ' ' : ' + ') : '') + form + inner + ')';
      } else text += term(!j);
    }
    out.push(text);
  }
  return out;
}
const corpus = corpusLines(), gen = generatedLines(300, 20261022);
let corpusDrawn = 0;
corpus.concat(gen).forEach((line, i) => {
  const { T, res } = checkAll((i < corpus.length ? 'corpus' : 'generated') + ` "${line}"`, line);
  if (T.ok && res['written324'].tiles.ok) corpusDrawn++;
});
ok(corpusDrawn > 150, `corpus: only ${corpusDrawn} lines got tiles`);

// ---------------------------------------------------------------------------- text keys, both languages
P.textKeys.forEach((k) => ok(typeof STR.en[k] === 'string' && typeof STR.es[k] === 'string', `strings: ${k} missing in English or Spanish`));
ALL_KEYS.forEach((k) => ok(P.textKeys.indexOf(k) >= 0, `strings: scenes use ${k}, not in P.textKeys`));
Object.keys(STR.en).filter((k) => /^pic-/.test(k)).forEach((k) => ok(P.textKeys.indexOf(k) >= 0, `strings: ${k} is never used`));
Object.keys(STR.en).filter((k) => /^pic-/.test(k)).forEach((k) => {
  ok(!/\b(wrong|incorrect)\b/i.test(STR.en[k]), `strings: ${k} says wrong`);
  ok(STR.en[k].split(/[.?!]\s/).length <= 2, `strings: ${k} is more than two sentences`);
});
['-1', '-n'].forEach(() => {});
P.textKeys.filter((k) => /-1$/.test(k) && /^pic-(tiles|bin)/.test(k)).forEach((k) => ok(P.textKeys.indexOf(k.replace(/-1$/, '-n')) >= 0, `strings: ${k} has no -n plural`));

// ---------------------------------------------------------------------------- colors: 3:1 in light and dark, forced colors
{
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'pictures.css'), 'utf8'), base = fs.readFileSync(path.join(__dirname, '..', 'src', 'style.css'), 'utf8');
  const tokens = (text, part) => Object.fromEntries([...part.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2].toLowerCase()]));
  const block = (text, re) => { const m = re.exec(text); return m ? m[1] : ''; };
  const light = Object.assign(tokens(base, block(base, /:root\s*\{([^}]*)\}/)), tokens(css, block(css, /:root\s*\{([^}]*)\}/)));
  const darkMedia = Object.assign({}, light, tokens(base, block(base, /:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/)), tokens(css, block(css, /:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/)));
  const darkAttr = Object.assign({}, light, tokens(base, block(base, /:root\[data-theme="dark"\]\s*\{([^}]*)\}/)), tokens(css, block(css, /:root\[data-theme="dark"\]\s*\{([^}]*)\}/)));
  ok(JSON.stringify(darkMedia) === JSON.stringify(darkAttr), 'colors: the two dark-mode blocks match');
  const lum = (hex) => { const c = hex.slice(1).match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  [['light', light], ['dark', darkMedia]].forEach(([name, k]) => {
    ['x2', 'x', '1', 'other'].forEach((kind) => {
      const face = k['tile-' + kind], edge = k['tile-' + kind + '-edge'];
      ok(face && edge, `colors ${name}: tokens for ${kind}`);
      if (!face || !edge) return;
      ok(ratio(edge, k.sheet) >= 3, `colors ${name}: ${kind} edge vs the page ${ratio(edge, k.sheet).toFixed(2)}`);
      ok(ratio(edge, face) >= 3, `colors ${name}: ${kind} stripes vs the tile ${ratio(edge, face).toFixed(2)}`);
      ok(ratio(k.ink, face) >= 4.5, `colors ${name}: ${kind} letter vs the tile ${ratio(k.ink, face).toFixed(2)}`);
    });
    ok(ratio(k.ink, k.sheet) >= 3, `colors ${name}: minus sign vs its patch`);
    ok(ratio(k['ink-2'], k.sheet) >= 3, `colors ${name}: frames vs the page`);
    ok(ratio(k['ink-3'], k.sheet) >= 3, `colors ${name}: empty slot vs the page`);
  });
  const forced = block(css, /@media \(forced-colors: active\)\s*\{([\s\S]*)\}\s*$/);
  ok(/\.pic \.tile__face[^{]*\{[^}]*fill:\s*Canvas;\s*stroke:\s*CanvasText/.test(forced) && /\.tile__hatch/.test(forced) && /\.tile__minus[^{]*\{[^}]*fill:\s*CanvasText/.test(forced), 'colors: forced-colors maps faces, stripes and minus signs to system colors');
  // the grid on the page (Part 4, item 15b) draws a dashed boundary because the math says so (a strict inequality): its
  // block is left out here; in every other picture a dash keeps its one meaning
  const cssNoGrid = css.split('/* ---- the grid on the page')[0];
  ok(/stroke-dasharray/.test(cssNoGrid) && (cssNoGrid.match(/stroke-dasharray/g) || []).length === 1 && /\.pic-nl__jump--neg\s*\{\s*stroke-dasharray/.test(cssNoGrid), 'colors: dashes only for jumps to the left');
  // V2: the stripes are a path (no fill), the new parts take system colors in forced colors, a marked term's
  // outline clears 3:1 and is thicker than a plain edge (so it doesn't rely on color), a tray chip has no kind color
  ok(/\.tile__hatch\s*\{[^}]*fill:\s*none/.test(css), 'colors: the stripes path has no fill');
  ok(/\.pic-shape__body/.test(forced) && /\.pic-pair__line/.test(forced) && /\.pic-pair__badge/.test(forced) && /\.is-marked[^{]*\{[^}]*stroke:\s*Highlight/.test(forced), 'colors: forced colors cover shapes, the pair line and marked terms');
  [['light', light], ['dark', darkMedia]].forEach(([name, k]) => ok(ratio(k.pen, k.sheet) >= 3 && ratio(k.ink, k.sheet) >= 4.5, `colors ${name}: a marked outline and the pair line vs the page`));
  ok(/\.is-marked \.tile__face[^{]*\{[^}]*stroke-width:\s*3\.5/.test(css) && /\.pic-k-unsorted\s*\{\s*--k-face:\s*var\(--sheet\);\s*--k-edge:\s*var\(--ink-2\)/.test(css), 'colors: marked = a thick outline; a tray chip has no kind color');
  ok(/\.pic-frame__words\s*\{[^}]*clip:/.test(css) && /\.pic-frame\s*\{[^}]*position:\s*relative/.test(css), 'css: the explore frame holds the page\'s buttons, its words are visually hidden');
}

// ---------------------------------------------------------------------------- the number line beside a lesson's idea
// opts.lesson (step R6's review): the number at both ends of every arrow, every arrow over the line (so no number cuts
// one), the longest one outside, no title; the words and the arrows themselves as without it. Without it nothing changed.
{
  [['−7 + 3', ['0', '−7', '−4']], ['5 + 2', ['0', '5', '7']], ['4 − 9', ['0', '4', '−5']], ['−2 − 6', ['0', '−2', '−8']], ['8 − 3 + 1', ['0', '8', '5', '6']], ['−1 + 12', ['0', '−1', '11']]].forEach(([line, ends]) => [240, 300, 420].forEach((width) => {
    const sc = P.numberLine(S.terms(line), { width, lesson: true }), plain = P.numberLine(S.terms(line), { width }), where = `lesson number line "${line}" at ${width}`;
    if (line === '−1 + 12' && width === 240) { ok(!sc.ok && sc.reason === 'too-narrow' && plain.ok, `${where}: 0 and −1 have no room for their numbers, so it is not drawn (another line is)`); return; }
    if (!ok(sc.ok && plain.ok, `${where} draws`)) return;
    const labels = sc.shapes.find((s) => s.type === 'tickLabels').labels, jumps = sc.shapes.filter((s) => s.type === 'jump'), axis = sc.shapes.find((s) => s.type === 'axis');
    ok(ends.every((w) => labels.some((l) => l.text === w)), `${where}: a number at both ends of every arrow (${labels.map((l) => l.text).join(' ')}; expected ${ends.join(' ')})`);
    ok(labels.every((a, i) => labels.every((b, k) => k <= i || a.box.x + a.box.w <= b.box.x || b.box.x + b.box.w <= a.box.x || a.box.y + a.box.h <= b.box.y || b.box.y + b.box.h <= a.box.y)), `${where}: no two numbers touch`);
    ok(jumps.every((j) => j.side === 'above' && j.path.cy < axis.y), `${where}: every arrow is over the line`);
    ok(jumps.every((j) => jumps.every((k) => Math.abs(j.by) <= Math.abs(k.by) || j.path.cy < k.path.cy)), `${where}: a longer arrow is outside a shorter one`);
    ok(!sc.shapes.some((s) => s.type === 'title') && plain.shapes[0].type === 'title', `${where}: no title (the plain one keeps it)`);
    ok(JSON.stringify(sc.text) === JSON.stringify(plain.text) && jumps.map((j) => j.label).join() === plain.shapes.filter((s) => s.type === 'jump').map((j) => j.label).join(), `${where}: the same words and the same moves`);
  }));
}

// ---------------------------------------------------------------------------- the dev page's list
// dist/pictures-dev.html shows the named matrix as buttons, and test/e2e.js types each one into it: same groups, same order
{
  const DEV = require('../src/pictures-dev.js');
  const devList = DEV.matrix.map((grp) => grp.items.map((x) => grp.id + ': ' + x).join('\n')).join('\n');
  ok(devList === MATRIX.map((row) => row.g + ': ' + row.input).join('\n'), 'dev page: its test expressions should be the named matrix (src/pictures-dev.js)');
  ok(DEV.matrix.every((grp) => typeof grp.label === 'string' && grp.label), 'dev page: every group has a label');
}

// ---------------------------------------------------------------------------- plain ES5
['pictures.js', 'pictures-config.js', 'pictures-dev.js'].forEach((f) => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'(?:\\.|[^'\\])*'/g, "''");
  ok(!/\b(let|const|class)\s/.test(code) && !/=>/.test(code) && !/`/.test(code) && !/\.\.\.\w/.test(code), `ES5: ${f} uses newer syntax`);
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(code), `ES5: ${f} uses innerHTML or document.write`);
  // the pictures make SVG (and explore mode's frame) with createElementNS only; the dev page builds its own HTML
  // with createElement + textContent
  if (f !== 'pictures-dev.js') ok(!/createElement\(/.test(code), `ES5: ${f} uses createElement`);
});

fails.forEach((f) => console.log('FAIL pictures: ' + f));
console.log(`Pictures: ${matrixRows} named expressions, ${workedRows} worked-number rows, ${corpus.length} practice and real-work lines, ${gen.length} generated (${targetsChecked} tap targets, ${pairsChecked} zero pairs, ${shapesDrawn} shapes pictures), ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
