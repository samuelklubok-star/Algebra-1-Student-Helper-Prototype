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
function waiting(sc, g) { return closedIn(sc, g) && g.factor.n !== g.factor.d; }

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
  // zeros
  { g: 'zeros', input: 'x − x', tiles: 'x+1 x-1', nl: 'x=0' },
  { g: 'zeros', input: 'x + (−x)', tiles: 'x+1 x-1', nl: 'x=0' },
  { g: 'zeros', input: '3 − 3 + x', tiles: 'x+1 1+3 1-3', nl: '1=0 x=1' },
  { g: 'zeros', input: '0x + 3', tiles: '1+3', empty: 1, nl: 'x=0 1=3' },
  { g: 'zeros', input: '0', tiles: '', empty: 1, nl: '1=0' },
  // double signs
  { g: 'double signs', input: 'x − −3', tiles: { written: 'x+1 1-3', opened: 'x+1 1+3' }, brackets: '1/1', nl: { written: 'x=1 1=!closed-group', opened: 'x=1 1=3' } },
  { g: 'double signs', input: 'x − (−3)', tiles: { written: 'x+1 1-3', opened: 'x+1 1+3' }, brackets: '1/1', nl: { written: 'x=1 1=!closed-group', opened: 'x=1 1=3' } },
  { g: 'double signs', input: 'x + −3', tiles: 'x+1 1-3', nl: 'x=1 1=-3' },
  { g: 'double signs', input: '−(−3x)', tiles: { written: 'x-3', opened: 'x+3' }, brackets: '1/1', nl: { written: 'x=!closed-group', opened: 'x=3' } },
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
  // products written as one term
  { g: 'products', input: 'x·x + x', tiles: 'x2+1 x+1', nl: 'x^2=1 x=1' },
  { g: 'products', input: '2x·3', tiles: 'x+6', nl: 'x=6' },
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
  // term chips read back as the number drawn: as written inside a group not opened, else the value
  const groups = byId([].concat(...T.sides.map((sd) => sd.groups))), terms = byId(all);
  chips.filter((c) => c.role === 'term').forEach((c) => {
    const tm = terms[c.termId], q = closedIn(sc, groups[tm.group]) ? tm.coef : tm.value;
    ok(readsAs(c.text, (x) => qv(q) * Math.pow(x, tm.power)), `${where}: chip "${c.text}" doesn't read as ${qv(q)}`);
  });
  chips.forEach((c) => ok(inside(c, sc.width, sc.height), `${where}: chip "${c.text}" outside the picture`));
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
      sc.lines.forEach((l) => { if (l.sc.ok) checkLine(`${at} number line ${l.like}`, T, L, l.sc, W, l.like); });
      if (sc.symbols.ok) checkSymbols(`${at} symbols`, T, sc.symbols, state);
      ok(sc.symbols.ok, `${at}: symbols refused (${sc.symbols.reason})`);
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
    // term groups always draw an expression the engine reads
    ok(sc.groups.ok, `${where} ${state}: term groups refused (${sc.groups.reason})`);
  });
});

// ---------------------------------------------------------------------------- the owner's decisions
// 1. A negative tile has its kind's color: the same kind classes as a positive one; the sign is the stripes and
//    the minus sign. In the CSS, nothing about a negative tile changes a fill.
function fakeDoc() {
  function Elem(ns, tag) { this.ns = ns; this.tagName = tag; this.attrs = {}; this.children = []; this.text = null; }
  Elem.prototype.setAttribute = function (k, v) {
    if (typeof v !== 'string') throw new Error('attribute ' + k + ' is not a string');
    this.attrs[k] = v;
  };
  Elem.prototype.appendChild = function (c) { this.children.push(c); return c; };
  Object.defineProperty(Elem.prototype, 'textContent', { get() { return this.text; }, set(v) { this.text = String(v); } });
  Object.defineProperty(Elem.prototype, 'innerHTML', { get() { return ''; }, set() { throw new Error('innerHTML used'); } });
  return {
    createElementNS(ns, tag) { if (ns !== 'http://www.w3.org/2000/svg') throw new Error('not SVG'); return new Elem(ns, tag); },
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

// ---------------------------------------------------------------------------- refusals never throw
{
  const junk = [null, undefined, 0, 'x', {}, { ok: true }, { ok: true, sides: [] }, { ok: true, kind: 'expr', normalized: 'x', sides: [{}] },
    { ok: false }, { ok: false, reason: 'words' }, S.terms(''), S.terms('2 +'), S.terms('x2 + 3x'), S.terms('x ≠ 2')];
  junk.forEach((T, i) => {
    ['tiles', 'termGroups', 'numberLine', 'symbols'].forEach((f) => {
      let r;
      try { r = P[f](T, { state: 'opened' }); } catch (e) { r = null; ok(false, `refusals: ${f}(junk ${i}) threw ${e.message}`); }
      if (r) ok(r.ok === false && typeof r.reason === 'string' && r.shapes.length === 0 && r.text.length === 1, `refusals: ${f}(junk ${i}) should refuse with data (got ${r.ok} ${r.reason})`);
    });
  });
  ok(P.draw(P.tiles(S.terms('13x')), fakeDoc(), say('en')) === null, 'refusals: draw() of a refusal is null');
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
ok(P.words(P.termGroups(S.terms('3x − 2 + x')).text, t('es')) === 'Grupos de términos. Términos con x: 3 x, 1 x. Términos numéricos: menos 2.', 'words: term groups in Spanish');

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
  ok(/stroke-dasharray/.test(css) && (css.match(/stroke-dasharray/g) || []).length === 1 && /\.pic-nl__jump--neg\s*\{\s*stroke-dasharray/.test(css), 'colors: dashes only for jumps to the left');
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
  // the pictures make SVG only; the dev page builds its own HTML with createElement + textContent
  if (f !== 'pictures-dev.js') ok(!/createElement\(/.test(code), `ES5: ${f} uses createElement`);
});

fails.forEach((f) => console.log('FAIL pictures: ' + f));
console.log(`Pictures: ${matrixRows} named expressions, ${corpus.length} practice and real-work lines, ${gen.length} generated, ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
