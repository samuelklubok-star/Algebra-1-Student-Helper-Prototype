/*
 * Checks the visual hints (src/visuals.js, small steps part 1, section 3) in Node.
 * Usage: node test/visuals.js
 *
 *  - each renderer (balance, area, tape, machine, tableGraph, parabola, dataPlot): a line with a negative, one with a
 *    coefficient of 1 and one with x² (drawn, or refused with a reason when the picture is for another shape), the
 *    scene as plain data, drawn with a stand-in DOM (SVG only, string attributes, role img with the words);
 *  - picture leak tests: for every practice problem's solution lines and every "What's next?" level-3 pick, every word
 *    and label of every picture that draws passes StepCheck.leakCheck against the problem, in English and Spanish, and
 *    never holds the answer, a kind's total or the next line;
 *  - the algebra tiles and term groups of "What's next?" level 3 (drawn by the page from src/pictures.js) on every bank
 *    and pool problem, every state reached with the worked solution's or the sample's correct lines, and each of those
 *    lines written another correct way (products written out, a quotient left whole): never the answer (the Simplify
 *    review's measure M3, 44 problems before the fix), never the next line, every number drawn written in the line, the
 *    words through the leak guard in English and Spanish;
 *  - data/skill-visuals.json: every skill once, one or two known models or a stated reason, and every mapped model draws
 *    at least one line of that skill's practice problems (or the map says why not);
 *  - the strings: every text key in both languages, short and kind; the config holds the limits; ES5, no DOM outside draw().
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const V = require('../src/visuals.js');
const ST = require('../src/steps.js');
const PC = require('../src/pictures-config.js');
const MAP = require('../data/skill-visuals.json');
const SKILLS = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const fill = (tpl, params) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (params && params[k] != null ? params[k] : '{' + k + '}'));
const say = (lang) => (key, params) => fill(lang === 'es' ? (T.es[key] || T.en[key]) : T.en[key], params);
const SVG_NS = 'http://www.w3.org/2000/svg';
function fakeDoc() {
  function Elem(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.text = null; }
  Elem.prototype.setAttribute = function (k, v) { if (typeof v !== 'string') throw new Error('attribute ' + k + ' is not a string'); this.attrs[k] = v; };
  Elem.prototype.getAttribute = function (k) { return k in this.attrs ? this.attrs[k] : null; };
  Elem.prototype.appendChild = function (c) { this.children.push(c); return c; };
  Object.defineProperty(Elem.prototype, 'textContent', { get() { return this.text; }, set(v) { this.text = String(v); } });
  Object.defineProperty(Elem.prototype, 'innerHTML', { get() { return ''; }, set() { throw new Error('innerHTML used'); } });
  return { createElementNS(ns, tag) { if (ns !== SVG_NS) throw new Error('not SVG: ' + ns); return new Elem(tag); }, createElement() { throw new Error('createElement used'); } };
}
function walk(e, fn) { fn(e); e.children.forEach((c) => walk(c, fn)); }
function count(root, pred) { let n = 0; walk(root, (e) => { if (pred(e)) n++; }); return n; }
const hasClass = (e, c) => (' ' + (e.attrs.class || '') + ' ').indexOf(' ' + c + ' ') >= 0;

// ---------------------------------------------------------------------------- each renderer
// [line, what it must show or why it refuses]
const CASES = {
  balance: {
    negative: ['−x + 4 = 9', (sc) => sc.labels.join() === '−x,4,9' && sc.tilt === 0],
    one: ['x + 3 < 7', (sc) => sc.labels.join() === 'x,3,7' && sc.tilt === 1 && sc.text.some((t) => t.key === 'vz-heavier-right')],
    square: ['x² + 1 = 10', (sc) => sc.labels.join() === 'x²,1,10'],
    more: [['3(x + 4) − 2 > 7', (sc) => sc.labels.join() === '3(x + 4),−2,7' && sc.tilt === -1], ['2x + 3', null, 'shape'], ['a + b + c + d + e + f + g + h + i = 1', null, 'too-many']]
  },
  area: {
    negative: ['−2(x + 5) + 3', (sc) => sc.kind === 'times' && sc.labels.join() === '−2,x,5,?' && sc.part === '−2(x + 5)'],
    one: ['x(x + 3)', (sc) => sc.kind === 'times' && sc.labels.join() === 'x,x,3,?'],
    square: ['x² + 5x + 6', (sc) => sc.kind === 'factor' && sc.labels.join() === 'x²,5x,6,?'],
    more: [['(x + 2)(x − 3)', (sc) => sc.kind === 'product' && sc.labels.join() === 'x,2,x,−3,?'], ['(x − 4)²', (sc) => sc.kind === 'square' && sc.labels.join() === 'x,−4,x,−4,?'], ['2x + 3 = 11', null, 'shape'], ['1/2(x + 4)', (sc) => sc.labels[0] === '1/2']]
  },
  tape: {
    negative: ['3x − 5 = 10', (sc) => sc.a === 3 && sc.b === -5 && sc.labels.join() === 'x,10,5' && sc.text.some((t) => t.key === 'vz-tape-bottom-take')],
    one: ['x + 4 = 9', (sc) => sc.a === 1 && sc.labels.join() === 'x,9,4'],
    square: ['x² = 9', null, 'not-linear'],
    more: [['11 = 2x + 3', (sc) => sc.a === 2 && sc.c === 11], ['−2x + 1 = 7', null, 'negative-copies'], ['1/2 x + 3 = 7', null, 'fraction'], ['9x = 18', null, 'too-many'], ['2x + 3 = x + 7', null, 'shape']]
  },
  machine: {
    negative: ['f(x) = −3x + 2', (sc) => sc.rule === '−3x + 2' && sc.labels.join() === 'x,−3x + 2,f(x)'],
    one: ['y = x + 5', (sc) => sc.rule === 'x + 5' && sc.inLabel === 'x'],
    square: ['3x² − 2', (sc) => sc.rule === '3x² − 2' && sc.labels[2] === '?'],
    more: [['5 + 3', null, 'shape']]
  },
  tableGraph: {
    negative: ['(−1, 2) and (3, −4)', (sc) => sc.points.length === 2 && sc.labels.join() === 'x,y,−1,2,3,−4' && sc.text.some((t) => t.key === 'vz-graph-two')],
    one: ['y = x + 2', (sc) => sc.rule && sc.rule.m === '1' && sc.rule.b === '2' && sc.text.some((t) => t.key === 'vz-graph-step-up')],
    square: ['y = x² − 1', null, 'not-linear'],
    more: [['y = −2x + 3', (sc) => sc.rule.m === '−2' && sc.text.some((t) => t.key === 'vz-graph-step-down')], ['(1, 2), (2, 4), (3, 6)', (sc) => sc.points.length === 3], ['y = 4', (sc) => sc.rule.m === '0' && sc.text.some((t) => t.key === 'vz-graph-step-flat')], ['2x + 3 = 11', null, 'shape']]
  },
  parabola: {
    negative: ['−x² + 2x + 8 = 0', (sc) => sc.opens === 'down' && sc.intercept === '8'],
    one: ['y = x² − 4x + 3', (sc) => sc.opens === 'up' && sc.intercept === '3' && sc.labels.join() === '3,x,y'],
    square: ['x²', (sc) => sc.opens === 'up' && sc.intercept === '0'],
    more: [['f(x) = 2x² − 3', (sc) => sc.intercept === '−3'], ['2x + 3 = 11', null, 'shape'], ['x³ + 1', null, 'shape']]
  },
  dataPlot: {
    negative: ['3, 5, 5, 7, 8, −2', (sc) => sc.values.length === 6 && sc.labels[0] === '−2' && sc.labels[sc.labels.length - 1] === '8'],
    one: ['Heights: 1, 1, 1, 2', (sc) => sc.values.join() === '1,1,1,2'],
    square: ['x² + 5x + 6', null, 'shape'],
    more: [['2.5, 3, 3.5, 2', (sc) => sc.values.length === 4], ['1, 2', null, 'shape']]
  }
};
// the December 2026 review, proposal 2.5: the pictures for the units that had none (their blank boxes draw "?" more than once)
const LATER = ['twoTables', 'timesChain', 'slopeTriangle', 'squareTiles', 'fractionStrips', 'percentBar', 'numberCards'];
Object.assign(CASES, {
  twoTables: {
    negative: ['2x + 3y = 12 and 4x − 3y = 6', (sc) => sc.equations.join('|') === '2x + 3y = 12|4x − 3y = 6' && sc.vars.join() === 'x,y' && sc.text.some((t) => t.key === 'vz-tables-blank')],
    one: ['y = x + 1, x + y = 7', (sc) => sc.equations.length === 2],
    square: ['y = x² and y = x + 2', (sc) => sc.equations[0] === 'y = x²'],
    more: [['2x + 3 = 11', null, 'shape'], ['a + b = 4 and a − b = 2', (sc) => sc.vars.join() === 'a,b'], ['x + y + z = 1 and x − y = 2', null, 'shape']]
  },
  timesChain: {
    negative: ['a_n = 8(−40)^(n − 1)', (sc) => sc.start === '8' && sc.factor === '(−40)' && sc.arrows === null && sc.labels.includes('…')],
    one: ['900(0.9)²', (sc) => sc.start === '900' && sc.factor === '0.9' && sc.arrows === 2],
    square: ['x² + 1', null, 'shape'],
    more: [['2000(0.1)^t = 2420', (sc) => sc.end === '2420' && sc.arrows === null], ['6(1/3)^m = 54', (sc) => sc.factor === '(1/3)'], ['640(0.5)³', (sc) => sc.arrows === 3], ['5(2)^9', (sc) => sc.arrows === null], ['2x + 3', null, 'shape']]
  },
  slopeTriangle: {
    negative: ['(10 − 30)/(5 − 1)', (sc) => sc.kind === 'differences' && sc.labels.join('|') === '10 − 30|5 − 1'],
    one: ['(11 − 3)/(6 − 2)', (sc) => sc.kind === 'differences' && sc.labels.join('|') === '11 − 3|6 − 2' && sc.text.some((t) => t.key === 'vz-slope-legs')],
    square: ['x² + 1', null, 'shape'],
    // two points alone get no triangle: which way it leans would be the sign of the slope, part of the answer
    more: [['(2, 3) and (6, 11)', null, 'shape'], ['(2, 9) and (6, 1)', null, 'shape'], ['(1, 4) and (5, 4)', null, 'shape']]
  },
  squareTiles: {
    negative: ['y = x² − 4x + 12', (sc) => sc.b === -4 && sc.part === '−4x' && sc.text.some((t) => t.key === 'vz-square-take')],
    one: ['x² + x = 6', (sc) => sc.b === 1 && sc.part === 'x'],
    square: ['x² + 6x = 72', (sc) => sc.b === 6 && sc.labels.join() === 'x²,x,x'],
    more: [['2x² + 4x = 6', null, 'shape'], ['y = (x² − 4x + 4) + 12', null, 'shape'], ['x² = 9', null, 'shape']]
  },
  fractionStrips: {
    negative: ['5/8 − 1/8', (sc) => sc.fractions.join() === '5/8,1/8'],
    one: ['1/4 + 1/8', (sc) => sc.fractions.join() === '1/4,1/8' && sc.text.filter((t) => t.key === 'vz-strip').length === 2],
    square: ['x² + 1', null, 'shape'],
    more: [['(3/4) · (1/7)', (sc) => sc.fractions.join() === '3/4,1/7'], ['(3/2) ÷ (4/3)', null, 'shape'], ['1/13 + 1/2', null, 'too-many'], ['1/2', null, 'shape']]
  },
  percentBar: {
    negative: ['0.15 · 80', (sc) => sc.whole === '80' && sc.part === '0.15'],
    one: ['30% of 80', (sc) => sc.whole === '80' && sc.part === '30%'],
    square: ['x² + 1', null, 'shape'],
    more: [['40 · 1.5', (sc) => sc.whole === '40' && sc.part === '1.5'], ['4 · 5', null, 'shape'], ['0.5 · 0.5', null, 'shape'], ['40 · 4.5', null, 'too-many']]
  },
  numberCards: {
    negative: ['3, −2, 5', (sc) => sc.cards.join() === '3,−2,5'],
    one: ['20, 2, 5, 16, 13', (sc) => sc.cards.join() === '20,2,5,16,13'],
    square: ['x² + 1', null, 'shape'],
    more: [['lower half: 9, 4, 2', (sc) => sc.cards.join() === '9,4,2'], ['1, 2', null, 'shape'], ['(61 + 85 + 91 + 71)/4', null, 'shape'], ['1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13', null, 'too-many']]
  }
});
const leakWords = (sc, lang) => V.texts(sc, say(lang));
// the words with the student's own pieces (the labels, the part or rule drawn) taken out: a picture repeats the line it
// is drawn from, and repeating what the student wrote is not giving an answer away. What is left must pass the guard.
const guardWords = (sc, lang) => V.leakTexts(sc, say(lang));
const noSpace = (s) => S.normalize(String(s)).replace(/\s+/g, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const holdsLine = (w, l) => l && l.length > 3 && new RegExp('(^|[^0-9a-z.])' + esc(l) + '($|[^0-9a-z.])', 'i').test(noSpace(w));
Object.keys(CASES).forEach((model) => {
  const all = [CASES[model].negative, CASES[model].one, CASES[model].square].concat(CASES[model].more);
  all.forEach(([line, expect, why]) => {
    const sc = V.scene({ model, line }, { width: 320 });
    if (expect) {
      if (!ok(sc.ok, `${model} "${line}": draws (${sc.reason})`)) return;
      ok(expect(sc), `${model} "${line}": shows what it should (${JSON.stringify({ labels: sc.labels, text: sc.text.map((t) => t.key) })})`);
      ok(sc.width === 320 && sc.height > 40 && sc.height < 400, `${model} "${line}": a sensible size (${sc.width} × ${sc.height})`);
      ok(JSON.stringify(JSON.parse(JSON.stringify(sc))) === JSON.stringify(sc), `${model} "${line}": the scene is plain data`);
      ok(sc.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]), `${model} "${line}": every text key is listed and in both languages (${sc.text.map((t) => t.key)})`);
      const svg = V.draw(sc, fakeDoc(), say('en'));
      ok(svg && svg.tagName === 'svg' && svg.attrs.role === 'img' && svg.attrs['aria-label'] && svg.attrs['aria-label'] === V.words(sc, say('en')), `${model} "${line}": an SVG with role img and the words as its label`);
      ok(count(svg, (e) => e.tagName === 'text') === sc.labels.length || model === 'tableGraph' || model === 'area' || model === 'tape' || model === 'dataPlot' || model === 'machine' || LATER.includes(model),
        `${model} "${line}": every label drawn once (${count(svg, (e) => e.tagName === 'text')} texts, ${sc.labels.length} labels)`);
      const drawnTexts = []; walk(svg, (e) => { if (e.tagName === 'text') drawnTexts.push(e.text); });
      ok(drawnTexts.every((tx) => sc.labels.includes(tx) || tx === '?' || tx === '1'), `${model} "${line}": every drawn text is a listed label (${drawnTexts})`);
      ok(!/wrong|incorrect|failed/i.test(leakWords(sc, 'en').join(' ')), `${model} "${line}": no banned words`);
      // a negative term keeps its minus sign in the words and the labels, never a color alone
      if (/−/.test(line) && model !== 'parabola' && model !== 'tape') ok(leakWords(sc, 'en').some((w) => /−/.test(w)), `${model} "${line}": the minus sign is in the words`);
      if (model === 'tape' && /−/.test(line)) ok(leakWords(sc, 'en').some((w) => /taken away/.test(w)), `${model} "${line}": the words say what was taken away`);
    } else {
      ok(!sc.ok && sc.reason === why && sc.text && T.en[sc.text[0].key], `${model} "${line}": refused with "${why}" (${sc.ok ? 'drew it' : sc.reason})`);
    }
  });
});
// ---------------------------------------------------------------------------- the tape's lengths agree with its line
// A tape diagram says one equation by its lengths: the two bars are the two sides, so they are the same length and the
// line under them spans both. Read back from the picture (the x boxes, the numbers on each bar, the box taken away
// counted on the bottom bar as part of the x boxes' length), that equation must give the line's own x: 5x − 7 = 18 is
// five x boxes as long as 18 and the 7 taken away together (5x = 18 + 7), never five x boxes as long as 18. A number
// with a longer box is never the smaller one. And the bars are not to scale: measuring an x box against a number's box
// never gives x, and no number box's edge sits under an x box's edge (a picture that did would show the answer).
// Every tape that draws: the hand cases, the bank's and the worked examples' lines, and every line a·x ± b = c with a
// from 1 to 6, b from −30 to 30 and c from 1 to 40, at a phone's width and the widest.
let tapeScenes = 0;
{
  const shapesOf = (sc) => { const out = []; const w = (l) => (l || []).forEach((s) => { out.push(s); if (s.shapes) w(s.shapes); }); w(sc.shapes); return out; };
  const near = (u, v) => Math.abs(u - v) < 0.05;
  const lines = new Set(['5x − 7 = 18', '3x − 5 = 10', 'x + 4 = 9', '11 = 2x + 3', '18 = 5x − 7', '−7 + 5x = 18', '7 + 5x = 18', 'x − 20 = 3', '3x = 15', '6x − 1 = 300']);
  for (let a = 1; a <= 6; a++) for (let b = -30; b <= 30; b++) for (let c = 1; c <= 40; c++) lines.add((a === 1 ? '' : a) + 'x' + (b ? (b < 0 ? ' − ' + -b : ' + ' + b) : '') + ' = ' + c);
  D.problems.forEach((p) => [p.target || p.text].concat(p.solution || []).forEach((l) => { const P = S.analyzeProblem(String(l)); lines.add(String(P.ok && P.body ? P.body : l)); }));
  require('../src/examples.js').skillsWithExamples().forEach((sk) => require('../src/examples.js').forSkill(sk).forEach((ex) => { const P = S.analyzeProblem(ex.problem); if (P.ok && P.body) lines.add(P.body); }));
  const bad = [];
  const fail = (line, w, why) => { if (bad.length < 12) bad.push(`"${line}" @${w}: ${why}`); };
  lines.forEach((line) => [288, 520].forEach((w) => {
    let sc; try { sc = V.scene({ model: 'tape', line }, { width: w }); } catch (e) { fail(line, w, 'threw ' + e.message); return; }
    if (!sc.ok) return;
    tapeScenes++;
    const { a, b, c } = sc, xTrue = (c - b) / a;
    // the line's own numbers, read again from the line itself
    const own = (() => { const T = S.terms(line); const nums = []; T.sides.forEach((sd) => sd.terms.forEach((tm) => nums.push(tm.power === 1 ? { x: tm.coef.n / tm.coef.d } : { n: tm.coef.n / tm.coef.d }))); return nums; })();
    if (!(own.filter((q) => q.x !== undefined).length === 1 && own.find((q) => q.x !== undefined).x === a)) fail(line, w, 'a is not the line\'s coefficient');
    const boxes = (sc.shapes || []).filter((g) => g.type === 'group' && /vz-tape__box/.test(g.cls)).map((g) => {
      const r = g.shapes.find((s) => s.type === 'rect' && /vz-tape__cell/.test(s.cls)), t = g.shapes.find((s) => s.type === 'text');
      return { x0: r.x, x1: r.x + r.w, w: r.w, y: r.y, label: t.text, isX: t.text === 'x', take: /vz-tape__box--take/.test(g.cls) };
    });
    const ys = Array.from(new Set(boxes.map((bx) => bx.y))).sort((p, q) => p - q);
    if (ys.length !== 2) { fail(line, w, 'not two bars'); return; }
    const topBar = boxes.filter((bx) => bx.y === ys[0]).sort((p, q) => p.x0 - q.x0), botBar = boxes.filter((bx) => bx.y === ys[1]).sort((p, q) => p.x0 - q.x0);
    // each bar is one run of boxes, side by side
    [topBar, botBar].forEach((bar, k) => bar.forEach((bx, i) => { if (i && !near(bar[i - 1].x1, bx.x0)) fail(line, w, (k ? 'bottom' : 'top') + ' bar has a gap or an overlap'); }));
    const span = (bar) => [bar[0].x0, bar[bar.length - 1].x1];
    const [t0, t1] = span(topBar), [b0, b1] = span(botBar);
    if (!near(t0, b0) || !near(t1, b1)) fail(line, w, `the bars are not the same length (top ${t0}–${t1}, bottom ${b0}–${b1})`);
    const same = shapesOf(sc).filter((s) => s.type === 'line' && s.cls === 'vz-tape__same');
    if (same.length !== 1 || !near(same[0].x1, b0) || !near(same[0].x2, b1)) fail(line, w, 'the line under the bars does not span both bars');
    // the boxes hold the line's own numbers: a x boxes of one size, b on the top bar when added, c on the bottom and the
    // b taken away beside it
    const xb = topBar.filter((bx) => bx.isX);
    if (xb.length !== a || botBar.some((bx) => bx.isX)) fail(line, w, `${xb.length} x boxes for ${a}x`);
    if (xb.some((bx) => !near(bx.w, xb[0].w))) fail(line, w, 'the x boxes are not one size');
    const val = (bx) => Number(String(bx.label).replace('−', '-'));
    const topNums = topBar.filter((bx) => !bx.isX), botNums = botBar;
    const wantTop = b > 0 ? [b] : [], wantBot = b < 0 ? [c, -b] : [c];
    if (JSON.stringify(topNums.map(val)) !== JSON.stringify(wantTop) || JSON.stringify(botNums.map(val)) !== JSON.stringify(wantBot)) fail(line, w, `the numbers on the bars (${topNums.map((x) => x.label)} / ${botNums.map((x) => x.label)}) are not the line's own`);
    if (botNums.some((bx, i) => bx.take !== (i === 1 && b < 0)) || topNums.some((bx) => bx.take)) fail(line, w, 'only the b taken away is marked as taken away');
    // the equation the lengths say, under the line that says "the same length": its x is the line's x
    const inSpan = (bx) => bx.x0 >= same[0].x1 - 0.05 && bx.x1 <= same[0].x2 + 0.05;
    const nx = topBar.filter((bx) => bx.isX && inSpan(bx)).length, sumTop = topNums.filter(inSpan).reduce((s, bx) => s + val(bx), 0), sumBot = botNums.filter(inSpan).reduce((s, bx) => s + val(bx), 0);
    if (!nx || Math.abs((sumBot - sumTop) / nx - xTrue) > 1e-9) fail(line, w, `the lengths say ${nx}x${sumTop ? ' + ' + sumTop : ''} = ${sumBot}, not the line's x = ${xTrue}`);
    // a bigger number never has the shorter box
    const nums = topNums.concat(botNums);
    nums.forEach((p) => nums.forEach((q) => { if (val(p) < val(q) && !(p.w < q.w)) fail(line, w, `the box of ${p.label} is not shorter than the box of ${q.label}`); }));
    // not to scale: no number's box measures an x box as x, and no edge of a number's box is under an x box's edge
    if (b !== 0) {
      nums.forEach((p) => { const measured = xb[0].w / (p.w / val(p)); if (Math.abs(measured - xTrue) < 0.05 * Math.abs(xTrue)) fail(line, w, `an x box measured with the box of ${p.label} is ${measured.toFixed(2)}, about x = ${xTrue}`); });
      const xEdges = xb.map((bx) => bx.x1).slice(0, -1).concat(xb.map((bx) => bx.x0).slice(1));
      nums.forEach((p) => [p.x0, p.x1].forEach((e) => { if (!near(e, t0) && !near(e, t1) && xEdges.some((xe) => Math.abs(xe - e) < 2)) fail(line, w, `the edge of the box of ${p.label} is under an x box's edge`); }));
    }
    // every label fits in its box
    boxes.forEach((bx) => { if (bx.w < String(bx.label).length * 15 * 0.6 + 6) fail(line, w, `the box of ${bx.label} is too narrow for its label (${bx.w})`); });
  }));
  ok(tapeScenes > 2000 && bad.length === 0, `tape: every one of ${tapeScenes} tape diagrams says its line's own equation with its lengths, not to scale (${bad.join(' | ')})`);
  // the box taken away, its words and its caption
  const tk = V.scene({ model: 'tape', line: '5x − 7 = 18' }, { width: 320 });
  ok(tk.ok && tk.kind === 'take' && V.captionKey('tape', tk) === 'vz-cap-tape-take' && V.captionKey('tape', V.scene({ model: 'tape', line: '5x + 7 = 18' }, {})) === 'vz-cap-tape', 'tape: a b taken away has its own caption');
  ok(/18, then the 7 that was taken away from the x boxes/.test(V.words(tk, say('en'))) && /18 y luego el 7 que se les quitó a las cajas de x/.test(V.words(tk, say('es'))), 'tape: the words say the 7 was taken away from the x boxes: ' + V.words(tk, say('en')));
  // a bar is a length: nothing is drawn for c of 0 or less, an added b as long as c or longer, or c and the b taken away
  // the same (two halves: to scale)
  [['5x + 20 = 18', 'longer'], ['5x + 18 = 18', 'longer'], ['3x − 5 = −2', 'not-positive'], ['0 = 3x − 15', 'not-positive'], ['2x − 5 = 5', 'to-scale']].forEach(([ln, why]) => {
    const r = V.scene({ model: 'tape', line: ln }, {});
    ok(!r.ok && r.reason === why && T.en[r.text[0].key], `tape "${ln}": refused (${r.ok ? 'drew it' : r.reason})`);
  });
}
console.log(`  tape diagrams: ${tapeScenes} drawn, each one's lengths say its own line`);

// the x² chip, the x² term and a coefficient of 1 in the words
{
  const sc = V.scene({ model: 'balance', line: 'x² + x = 12' }, {});
  ok(sc.ok && V.words(sc, say('en')) === 'A balance scale. On the left pan: x², x. On the right pan: 12. The pans are level.', 'balance words: x² and x read as written: ' + V.words(sc, say('en')));
  ok(V.words(sc, say('es')) === 'Una balanza. En el platillo izquierdo: x², x. En el platillo derecho: 12. Los platillos están nivelados.', 'balance words in Spanish: ' + V.words(sc, say('es')));
  const sc2 = V.scene({ model: 'balance', line: '2x + 3 = 11', focus: { start: 0, end: 2 } }, {});
  ok(sc2.ok && sc2.text.some((t) => t.key === 'vz-outlined' && t.params.items === '2x'), 'balance: the focus outlines the term in the words');
  const svg2 = V.draw(sc2, fakeDoc(), say('en'));
  ok(count(svg2, (e) => hasClass(e, 'is-outlined')) === 1 && count(svg2, (e) => e.attrs['data-term'] === 't0.0') === 1, 'balance: the outlined chip carries the term id');
  const sc3 = V.scene({ model: 'tape', line: '3x − 5 = 10' }, {});
  const svg3 = V.draw(sc3, fakeDoc(), say('en'));
  ok(count(svg3, (e) => hasClass(e, 'vz-tape__box--take')) === 1 && count(svg3, (e) => hasClass(e, 'vz-chip__hatch')) === 1, 'tape: the box taken away is dashed and striped, not colored');
  const sc4 = V.scene({ model: 'machine', line: '', problem: S.analyzeProblem('Evaluate 3x + 2 for x = 4') }, {});
  ok(sc4.ok && sc4.inLabel === '4' && sc4.rule === '3x + 2' && sc4.labels[2] === '?' && !V.texts(sc4, say('en')).some((w) => /14/.test(w)), 'machine: an Evaluate problem puts 4 in, the rule in the middle, "?" out, never 14');
  ok(!V.scene({ model: 'balance', line: '2x + 3 = 11' }, { width: 100 }).ok, 'too narrow: refused');
  // review finding 2-6: numbers alone on both pans are never drawn level (12 = 3 would read as true)
  ['12 = 3', '2 + 3 = 5', '7 < 4'].forEach((ln) => { const r = V.scene({ model: 'balance', line: ln }, {}); ok(!r.ok && r.reason === 'no-letter', `balance: no letter on either pan is refused (${ln})`); });
  ok(V.scene({ model: 'balance', line: '12 = 3x' }, {}).ok, 'balance: a letter on one pan still draws');
  // review 2026-12, 2.1: nothing can be counted off the parabola sketch. No ticks or grid lines on its axes, the window
  // the same distance either side of the y axis (never centered on the vertex), and no sketch at all on a problem that
  // asks for the vertex, vertex form, a maximum or minimum or the axis of symmetry
  [['y = x² − 6x + 5', 3], ['x² + 4x − 3 = 0', -2], ['−x² + 2x + 8 = 0', 1], ['2x² − 3', 0], ['x² − 10x + 21 = 0', 5]].forEach(([ln, xv]) => {
    const sc = V.scene({ model: 'parabola', line: ln, problem: S.analyzeProblem('Solve ' + ln.replace(/^y = /, '') + (/=/.test(ln.replace(/^y = /, '')) ? '' : ' = 0')) }, { width: 320 });
    if (!ok(sc.ok, `parabola "${ln}": draws on a solve problem (${sc.reason})`)) return;
    const flat = []; (function w(list) { (list || []).forEach((s) => { flat.push(s); w(s.shapes); }); })(sc.shapes);
    ok(!flat.some((s) => /vz-tick|vz-gridline/.test(s.cls || '')), `parabola "${ln}": no ticks or grid lines to count`);
    ok(flat.filter((s) => s.type === 'line').every((s) => s.cls === 'vz-axis'), `parabola "${ln}": the only lines are the two axes`);
    const axes = flat.filter((s) => s.type === 'line' && s.cls === 'vz-axis');
    const grid = flat.filter((s) => s.type === 'rect' && s.cls === 'vz-grid')[0];
    const yAxis = axes.filter((s) => s.x1 === s.x2)[0];
    ok(grid && yAxis && Math.abs((yAxis.x1 - grid.x) - (grid.x + grid.w - yAxis.x1)) < 1, `parabola "${ln}": the y axis is in the middle, so the window says nothing about the vertex (${JSON.stringify({ yAxis, grid })})`);
    // the lowest or highest point of the curve sits on the vertex's side of the y axis (the shape), never in the middle
    const curve = flat.filter((s) => s.type === 'path')[0], ys = curve ? curve.points.map((p) => p[1]) : [];
    const turn = curve ? curve.points[ys.indexOf(sc.opens === 'up' ? Math.max.apply(null, ys) : Math.min.apply(null, ys))] : null;
    ok(turn && (xv === 0 ? Math.abs(turn[0] - yAxis.x1) < 3 : Math.sign(turn[0] - yAxis.x1) === Math.sign(xv)), `parabola "${ln}": the curve turns on the vertex's side of the y axis`);
    ok(!/tick|marca/i.test(V.words(sc, say('en')) + V.words(sc, say('es'))), `parabola "${ln}": the words no longer speak of tick marks`);
    ok(V.leakTexts(sc, say('en')).every((w) => !/\{/.test(w)) && V.texts(sc, say('es')).every((w) => !/\{/.test(w)), `parabola "${ln}": every word filled in`);
  });
  ['Find the vertex of y = x² − 6x + 5', 'Rewrite in vertex form: y = x² − 4x + 12', 'Find the vertex of y = (x + 5)² + 8', 'Halla el vértice de y = x² − 6x + 5'].forEach((txt) => {
    const P = S.analyzeProblem(txt), line = txt.replace(/^.*?(y = )/, '$1');
    const sc = V.scene({ model: 'parabola', line, problem: P.ok ? P : { ok: false, raw: txt } }, { width: 320 });
    ok(!sc.ok && sc.reason === 'asks-vertex', `parabola: no sketch on "${txt}" (${sc.ok ? 'drew it' : sc.reason})`);
    const viaFirst = V.first(['parabola'], line, { problem: P.ok ? P : { ok: false, raw: txt }, width: 320 });
    ok(viaFirst === null, `parabola through first(): none on "${txt}"`);
    const viaAsks = V.scene({ model: 'parabola', line }, { width: 320, asks: P.ok ? P : { ok: false, raw: txt } });
    ok(!viaAsks.ok && viaAsks.reason === 'asks-vertex', `parabola: opts.asks (the page's reading before a Check) holds it back on "${txt}"`);
  });
  ['the maximum height of y = −x² + 4x + 1', 'el mínimo de y = x² + 2', 'the axis of symmetry of y = x² − 2x', 'el eje de simetría de y = x² − 2x'].forEach((txt) => {
    const sc = V.scene({ model: 'parabola', line: txt.replace(/^.*?(y = )/, '$1'), problem: { ok: false, raw: txt } }, { width: 320 });
    ok(!sc.ok && sc.reason === 'asks-vertex', `parabola: no sketch when the problem asks "${txt}"`);
  });
  // the table picture's words name its column: "The x column holds …", never "The {x} column" (review 2026-12, 2.1)
  ['y = x + 2', 'y = −2x + 3', 'y = 4'].forEach((ln) => {
    const sc = V.scene({ model: 'tableGraph', line: ln }, { width: 320 });
    const blank = sc.ok && sc.text.filter((t) => t.key === 'vz-table-blank')[0];
    ok(blank && blank.params.x === 'x', `tableGraph "${ln}": the blank column's words carry its letter`);
    ['en', 'es'].forEach((lg) => {
      const words = V.words(sc, say(lg));
      ok(!/\{|\}/.test(words), `tableGraph "${ln}" (${lg}): every word filled in: ${words}`);
      ok(lg === 'en' ? /The x column holds/.test(words) : /La columna x tiene/.test(words), `tableGraph "${ln}" (${lg}): names the x column: ${words}`);
    });
  });
  ok(V.scene({ model: 'balance', line: '2x + 3 = 11' }, { width: 900 }).width === PC.visuals.maxWidth, 'a wide box: laid out for maxWidth');
  ok(V.scene({ model: 'tape', line: '5x + 1 = 16' }, { config: { visuals: { tape: { maxCopies: 4 } } } }).reason === 'too-many', 'config override: maxCopies');
  ok(V.scene({ model: 'nothing', line: 'x = 1' }).ok === false && V.scene(null).ok === false && V.draw(null, fakeDoc()) === null, 'an unknown model or no scene: refused, nothing drawn');
}

// ---------------------------------------------------------------------------- the later units' pictures (proposal 2.5)
// Each shows what is written and a blank for every worked value: none of the values worked out from the line (a
// product, a difference, half of b and its square, a part of the whole, a sum of fractions, the middle card) is in any
// word, label or drawn text, in English or Spanish; the slope triangle has no grid, tick or axis; the cards keep the
// order written.
{
  const allText = (sc) => ['en', 'es'].map((lg) => V.texts(sc, say(lg)).join(' | ') + ' | ' + V.words(sc, say(lg))).join(' || ');
  const shapesOf = (sc) => { const out = []; const w = (l) => (l || []).forEach((s) => { out.push(s); if (s.shapes) w(s.shapes); }); w(sc.shapes); return out; };
  const noNumber = (sc, nums, what) => {
    const all = allText(sc);
    nums.forEach((n) => ok(!new RegExp('(^|[^0-9.])' + esc(String(n)) + '($|[^0-9])').test(all), `${what}: "${n}" is nowhere in the picture (${all})`));
  };
  const chain = V.scene({ model: 'timesChain', line: '20 (3) ^ (3)', problem: S.analyzeProblem('Evaluate 20(3)^x for x = 3') }, {});
  ok(chain.ok && chain.arrows === 3 && shapesOf(chain).filter((s) => s.type === 'text' && s.text === '?').length === 3, 'times chain: the Evaluate problem puts three arrows and three blank boxes after 20');
  noNumber(chain, [60, 180, 540, 27], 'times chain 20(3)^3');
  const chain2 = V.scene({ model: 'timesChain', line: '3 (3) ^ ((5) - 1)', problem: S.analyzeProblem('Evaluate 3(3)^(n − 1) for n = 5') }, {});
  ok(chain2.ok && chain2.arrows === null && chain2.text.some((t) => t.key === 'vz-chain-more'), 'times chain: an exponent with arithmetic in it (n − 1) never shows its count of arrows');
  noNumber(chain2, [4, 9, 27, 81, 243], 'times chain 3(3)^(n − 1)');
  const tri = V.scene({ model: 'slopeTriangle', line: '(27 − 9)/(5 − 2)' }, {});
  ok(tri.ok && !shapesOf(tri).some((s) => /vz-grid|vz-tick|vz-axis/.test(s.cls || '')), 'slope triangle: no grid, tick or axis');
  noNumber(tri, [18, 3, 6], 'slope triangle (27 − 9)/(5 − 2)');
  // the triangle leans the same way whatever the signs: a rising and a falling slope draw the very same shapes
  const shapeKey = (sc) => JSON.stringify(shapesOf(sc).filter((x) => x.type !== 'text'));
  const up = V.scene({ model: 'slopeTriangle', line: '(30 − 10)/(5 − 1)' }, {}), down = V.scene({ model: 'slopeTriangle', line: '(10 − 30)/(5 − 1)' }, {});
  ok(up.ok && down.ok && shapeKey(up) === shapeKey(down), 'slope triangle: a positive and a negative slope lean the same way (the sign is part of the answer)');
  const sq = V.scene({ model: 'squareTiles', line: 'x² + 6x = 72' }, {});
  ok(sq.ok && shapesOf(sq).filter((s) => s.type === 'text' && s.text === '?').length === 5, 'square tiles: both strips, the corner and its two sides are blank');
  noNumber(sq, [3, 9, 81, 3 + 'x'], 'square tiles x² + 6x');
  const bar = V.scene({ model: 'percentBar', line: '0.15 · 80' }, {});
  noNumber(bar, [12], 'percent bar 0.15 · 80');
  const fr = V.scene({ model: 'fractionStrips', line: '1/4 + 1/8' }, {});
  noNumber(fr, ['3/8', '2/8', 3], 'fraction strips 1/4 + 1/8');
  ok(fr.ok && shapesOf(fr).filter((s) => s.cls === 'vz-strip__mark').length === 2, 'fraction strips: each shaded part carries a slash, not only a fill');
  const cards = V.scene({ model: 'numberCards', line: '20, 2, 5, 16, 13' }, {});
  ok(cards.ok && cards.cards.join() === '20,2,5,16,13' && !/median|middle number|centro de los|mediana/i.test(V.words(cards, say('en')) + V.words(cards, say('es'))), 'number cards: the order written, no middle named');
  const tabs = V.scene({ model: 'twoTables', line: '2x + 3y = 12 and 4x − 3y = 6' }, {});
  ok(tabs.ok && shapesOf(tabs).filter((s) => s.type === 'text' && s.text === '?').length === 12, 'two tables: every one of the twelve cells is blank');
  ok(V.laterModels.join() === LATER.join(), 'the models of the later units are listed for the page');
  LATER.forEach((m) => ok(T.en['vz-cap-' + m] && T.es['vz-cap-' + m], `${m}: its caption in both languages`));
}

// ---------------------------------------------------------------------------- picture leak tests over the bank
let drawn = 0, leakChecks = 0, planned = 0, planPics = 0;
const byModel = {};
D.problems.forEach((p) => {
  const text = p.target || p.text, word = !!p.story, P = S.analyzeProblem(text);
  if (!P.ok) return;
  const leakOpts = word ? { model: p.target } : undefined, sol = p.solution;
  // every solution line through every renderer: whatever draws must leak nothing
  const lines = [P.body || text].concat(sol);
  lines.forEach((line, li) => {
    V.models.forEach((model) => {
      const sc = V.scene({ model, line, problem: P }, {});
      if (!sc.ok) return;
      drawn++; byModel[model] = (byModel[model] || 0) + 1;
      // the line after this one in the solution (a story's first solution line repeats its equation: then there is no "next")
      // (nor when the problem itself is drawn and its next line is one of the problem's own equations as written: a system's
      // second equation, or a story's target the page hides by itself; the December 2026 review, proposal 2.5, twoTables)
      const own = li === 0 ? String(P.body || text).split(/\s+and\s+|\s*[,;]\s*/).map(noSpace) : [];
      const next = li < sol.length && noSpace(sol[li]) !== noSpace(line) && !own.includes(noSpace(sol[li])) ? noSpace(sol[li]) : null;
      const answers = P.answerText ? String(P.answerText).split(/\s+or\s+/).map(noSpace) : [];
      // no label is the answer (unless the drawn line is itself the last solution line) and no label is the next line
      sc.labels.forEach((l) => {
        const nl = noSpace(l), own = li === lines.length - 1;
        // a label that is just the letter (the machine's input, an axis name) is never an answer given away
        // (a label that is the problem as written gives nothing away: the engine names a factoring problem's polynomial as
        // its answer text when the only factor to take out is a common one, see docs/content-report.md, extension 14)
        // (nor is a label that is the drawn line itself, as the student wrote it: a words problem's first line is already
        // the expression, Part 3 extension 2, and a picture of the student's own line shows nothing they have not written)
        ok(own || /^[a-z]$/i.test(nl) || nl === noSpace(P.body || text) || nl === noSpace(line) || !answers.some((a) => a && a === nl), `${p.id} ${model} "${line}": the label "${l}" is the answer`);
        ok(!(next && next.length > 3 && nl === next), `${p.id} ${model} "${line}": the label "${l}" is the next line`);
      });
      ['en', 'es'].forEach((lang) => {
        guardWords(sc, lang).forEach((w) => {
          leakChecks++;
          const leak = S.leakCheck(w, P, leakOpts);
          ok(!leak, `${p.id} ${model} "${line}" (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`);
        });
        leakWords(sc, lang).forEach((w) => {
          ok(!(next && holdsLine(w, next) && !holdsLine(line, next)), `${p.id} ${model} "${line}" (${lang}): "${w}" holds the next line`);
        });
      });
    });
  });
  // "What's next?" level 3: the picture it names draws (or the page says none), and leaks nothing
  for (let i = 0; i <= sol.length; i++) {
    const pl = ST.plan(P, i ? sol[i - 1] : null, { word, lines: sol.slice(0, i) });
    if (!pl.ok) continue;
    const vis = ST.visual(pl);
    planned++;
    if (!vis || !V.models.includes(vis.model)) continue;
    let sc = V.scene({ model: vis.model, mode: vis.mode, line: vis.line, focus: vis.focus, problem: P }, {});
    if (!sc.ok && vis.fallback && V.models.includes(vis.fallback)) sc = V.scene({ model: vis.fallback, line: vis.line, focus: vis.focus, problem: P }, {});
    if (!sc.ok) continue;
    planPics++;
    const next = i < sol.length ? noSpace(sol[i]) : null, answers = P.answerText ? String(P.answerText).split(/\s+or\s+/).map(noSpace) : [];
    sc.labels.forEach((l) => ok(!answers.some((a) => a && a === noSpace(l)) && !(next && next.length > 3 && noSpace(l) === next), `${p.id} next level 3 ${vis.model}: the label "${l}" is the answer or the next line`));
    ['en', 'es'].forEach((lang) => {
      guardWords(sc, lang).forEach((w) => {
        leakChecks++;
        const leak = S.leakCheck(w, P, leakOpts);
        ok(!leak, `${p.id} next level 3 ${vis.model} "${vis.line}" (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`);
      });
      leakWords(sc, lang).forEach((w) => ok(!(next && holdsLine(w, next) && !holdsLine(vis.line, next)), `${p.id} next level 3 ${vis.model} (${lang}): "${w}" holds the next line`));
    });
  }
});
ok(drawn >= 100, `the bank draws plenty of pictures (${drawn})`);
ok(Object.keys(byModel).length >= 5, `at least five renderers draw bank lines (${Object.keys(byModel)})`);

// ---------------------------------------------------------------------------- "What's next?" level 3: tiles and term groups
// The tiles and term-groups rungs are drawn by the page itself (src/app.js nextPictureOf: S.terms(vis.line) ->
// Pictures.tiles or Pictures.termGroups -> Pictures.words), as the picture level 3 names or as the skill's other picture
// (nextPictureAlts), so the loop above, which runs src/visuals.js models only, never saw them. Here: every bank and pool
// problem, every state a student reaches with correct lines (the empty sheet, each correct prefix of the worked
// solution, the planted sample's lines before its slip) and, from each of those, the same line written another correct
// way a student may write it (each group opened with its products written out, 4 · x + 4 · 3; a number written as a
// product, 2 · 6; a number left as a quotient, 24/2), each checked by the engine first; both pictures of every level-3
// line whatever model it names, the words in English and Spanish. Rule 2: the Simplify review's measure M3 (one group
// of unit tiles whose signed count is the answer) found 44 problems where this rung drew the answer: −28 ÷ (−7) as 4 unit
// tiles; term groups drew the chip 6 for 2 · 3 and 12 for 4 · 3 the same way. So: no tiles or term-groups picture is the
// answer or the next line (one cluster or chip per kind, equal to its terms), M3's words test finds nothing in either
// language, the words pass the leak guard (term groups: a picture it holds back is the page's second lock, counted), and
// every number drawn (a term's tiles or chip, a group's copies) is a number written in the line, never one worked out.
const Pic = require('../src/pictures.js');
const M3_WORDS = /^(?:Algebra tiles|Fichas de álgebra)\. (\d+) (negative )?unit tiles?\.$|^(?:Algebra tiles|Fichas de álgebra)\. (\d+) fichas? (negativas? )?de 1\.$/;
const tlPower = { '1': 0, x: 1, x2: 2 };
// the numbers written in a piece of the line (a letter's power taken out first: x² is no 2)
const tlWritten = (text) => (String(text || '').replace(/[a-z](\s*\^\s*\d+|[²³])?/gi, '').match(/\d+(?:\.\d+)?/g) || []).map(Number);
// a line written plainly, one term per kind ({ power: value }): an expression in one letter with no parentheses, no
// two terms of a kind and every number as written (an answer "x = 4" or "f(3) = 14" is read after its last =); else
// null. A factored answer or a line with parentheses is not what one cluster per kind of tiles draws.
function tlPlainMap(line) {
  const part = String(line || '').split('=').pop();
  const T2 = S.terms(part);
  if (!T2.ok || T2.kind !== 'expr' || T2.variables.length > 1 || T2.sides[0].groups.length) return null;
  const m = {};
  for (const u of T2.sides[0].terms) {
    const nums = tlWritten(u.text), n = Math.abs(u.value.n / u.value.d);
    if (u.power in m || !((n === 1 && !nums.length) || (nums.length === 1 && nums[0] === n))) return null;
    m[u.power] = u.value.n / u.value.d;
  }
  return m;
}
const tlSame = (a, b) => !!a && !!b && Object.keys(Object.assign({}, a, b)).every((k) => Math.abs((a[k] || 0) - (b[k] || 0)) < 1e-9);
// the picture as { power: signed count } when it draws one cluster per kind (else it can't be a line with one term
// per kind), plus every cluster for the as-written test
function tlClusters(sc) {
  const by = {};
  sc.shapes.filter((s) => s.type === 'tile' || s.type === 'empty').forEach((s) => {
    const k = s.termId + '/' + s.copy;
    if (!by[k]) by[k] = { termId: s.termId, copy: s.copy, power: tlPower[s.tile || '1'], sign: s.sign < 0 ? -1 : 1, n: 0 };
    if (s.type === 'tile') by[k].n++;
  });
  const list = Object.keys(by).map((k) => by[k]), map = {};
  let one = true;
  list.forEach((c) => { if (c.power in map) one = false; map[c.power] = c.sign * c.n; });
  return { list, map: one ? map : null };
}
// a line written plainly for term groups: as tlPlainMap, and a fraction written as its own numbers counts as written
// (x/2, 5/2, 6/25: its chip is the fraction as written), so "Simplify 5/2" drawn as the chip 5/2 is the line itself
function tgPlainMap(line) {
  const part = String(line || '').split('=').pop();
  const T2 = S.terms(part);
  if (!T2.ok || T2.kind !== 'expr' || T2.variables.length > 1 || T2.sides[0].groups.length) return null;
  const m = {};
  for (const u of T2.sides[0].terms) {
    const nums = tlWritten(u.text), a = Math.abs(u.value.n), b = u.value.d, n = a / b;
    const written = (n === 1 && !nums.length) || (nums.length === 1 && nums[0] === n) ||
      (b !== 1 && ((nums.length === 2 && nums[0] === a && nums[1] === b) || (nums.length === 1 && a === 1 && nums[0] === b)));
    if (u.power in m || !written) return null;
    m[u.power] = u.value.n / u.value.d;
  }
  return m;
}
// term groups as { power: value } when there is one chip per kind and no group waits (else it can't be a line with one
// term per kind), plus every term chip for the as-written test
const TG_WORDS = /^(?:Term groups|Grupos de términos)\. (?:Number terms|Términos numéricos): (negative |menos )?(\d+)\.$/;
function tgChips(sc, T2) {
  const terms = {};
  T2.sides[0].terms.forEach((u) => { terms[u.id] = u; });
  const chips = sc.shapes.filter((x) => x.type === 'chip' && x.role === 'term'), map = {};
  let one = !sc.shapes.some((x) => x.type === 'chip' && x.role === 'group');
  chips.forEach((c) => { const u = terms[c.termId]; if (u.power in map) one = false; map[u.power] = u.value.n / u.value.d; });
  return { chips, terms, map: one ? map : null };
}
// The same line written another correct way, as a student may write it (the engine checks each before it is used):
// 'products' opens every group with a whole number of copies with each product written out (4(x + 3) − 4x is
// 4 · x + 4 · 3 − 4x), 'factors' writes a whole number term as a product (12 is 2 · 6, 8x is 2 · 4x), 'quotient' writes it
// as a quotient left whole (4x is 8x/2). Pieces keep their written sign; null when nothing changes.
function tlVariants(line) {
  const T2 = S.terms(line);
  if (!T2.ok || T2.kind !== 'expr' || T2.sides.length !== 1) return [];
  const sd = T2.sides[0], lp = (u) => !u.power ? '' : u.variable + (u.power > 1 ? '^' + u.power : '');
  const pieces = sd.terms.filter((u) => !u.group).map((u) => ({ term: u, start: u.start, end: u.end }))
    .concat(sd.groups.filter((g) => !g.parent).map((g) => ({ group: g, start: g.start, end: g.end }))).sort((a, b) => a.start - b.start);
  const signed = (raw) => { const m = /^([+\-−])\s*(.*)$/.exec(raw); return m ? { sign: m[1] === '+' ? '+' : '-', body: m[2] } : { sign: '+', body: raw }; };
  const plain = (u) => u.value.d === 1 && u.written === 'integer' && !(u.notes || []).some((n) => /times|power/.test(n));
  const out = [];
  ['products', 'factors', 'quotient'].forEach((how) => {
    let changed = false;
    const parts = [];
    pieces.forEach((pc) => {
      const raw = T2.normalized.slice(pc.start, pc.end).trim();
      if (how === 'products' && pc.group) {
        const g = pc.group, c = g.factor, inner = g.termIds.map((id) => sd.terms.filter((u) => u.id === id)[0]);
        if (g.paren && !g.divided && c.d === 1 && Math.abs(c.n) > 1 && (g.numbers || []).length === 1 && !sd.groups.some((h) => h.parent === g.id) &&
          inner.every((u) => u.coef.d === 1 && u.written === 'integer')) {
          inner.forEach((u) => parts.push({ sign: u.value.n < 0 ? '-' : '+', body: Math.abs(c.n) + '·' + (Math.abs(u.coef.n) === 1 && u.power ? '' : Math.abs(u.coef.n)) + lp(u) }));
          changed = true;
          return;
        }
      }
      if (pc.term && plain(pc.term)) {
        const n = Math.abs(pc.term.value.n), f = [2, 3, 5, 7].filter((k) => n % k === 0 && n > k)[0];
        if (how === 'factors' && f) { parts.push({ sign: pc.term.value.n < 0 ? '-' : '+', body: f + '·' + n / f + lp(pc.term) }); changed = true; return; }
        if (how === 'quotient' && n >= 2) { parts.push({ sign: pc.term.value.n < 0 ? '-' : '+', body: 2 * n + lp(pc.term) + '/2' }); changed = true; return; }
      }
      parts.push(signed(raw));
    });
    if (changed) out.push({ how, line: parts.map((x, i) => (i ? ' ' + x.sign + ' ' : (x.sign === '-' ? '-' : '')) + x.body).join('') });
  });
  return out;
}
let tlStates = 0, tlVariantStates = 0, tlDrawn = 0, tlWorked = 0, tgDrawn = 0, tgWorked = 0, tgHeld = 0, tgHeldMain = 0;
const tlProblems = new Set(), tlHits = new Set(), tlAnswer = new Set(), tlNamed = new Set(), tlM3 = new Set(), tlVariantHow = {};
D.problems.forEach((p) => {
  const text = p.target || p.text, word = !!p.story, opts = word ? { word: true } : undefined, sol = p.solution || [];
  const leakOpts = word ? { model: p.target } : undefined;
  const P0 = S.analyzeProblem(text);
  if (!P0.ok) return;
  // the answer: the problem's own polynomial when it is the answer (Simplify, Evaluate, a written expression), and the
  // worked solution's last line (each part of an "or")
  const answers = [];
  if ((P0.kind === 'expr' || P0.kind === 'words') && (P0.verb === 'simplify' || P0.verb === 'write') && P0.poly) answers.push(Object.assign({}, P0.poly.map((c) => c)));
  String(sol[sol.length - 1] || '').split(/\s+or\s+|\s*,\s*/).forEach((part) => { const m = tlPlainMap(part); if (m) answers.push(m); });
  const numeric = P0.kind === 'expr' && P0.numeric && P0.poly ? (P0.poly[0] || 0) : null;
  // one state: the lines on the sheet, the next line of the worked solution (null: none known); variant: how the last
  // line was written another way. Returns the line level 3 draws from (for the variants), or null.
  function sweep(lines, next, variant) {
    let r;
    try { r = S.check(text, lines.length ? lines : [''], opts); } catch (e) { return null; }
    if (!r || !r.ok) return null;
    if (lines.length && (r.firstWrong >= 0 || r.firstUnreadable >= 0 || r.state === 'complete')) return null;
    if (variant && r.lines[lines.length - 1].status !== 'ok') return null;
    const pl = ST.plan(r.problem, lines.length ? lines[lines.length - 1] : null, { word, lines });
    const vis = pl && pl.ok ? ST.visual(pl) : null;
    if (!vis || !vis.line) return null;
    tlStates++;
    if (variant) { tlVariantStates++; tlVariantHow[variant] = (tlVariantHow[variant] || 0) + 1; }
    tlProblems.add(p.id);
    const T2 = S.terms(vis.line);
    if (!T2.ok) return vis.line;
    const where0 = `${p.id} level 3 %s of "${vis.line}" (it names ${vis.model}; after ${lines.length} line${lines.length === 1 ? '' : 's'}${variant ? ', the last written as ' + variant : ''})`;
    const own = tlPlainMap(vis.line), nextMap = next ? tlPlainMap(next) : null;
    // the leak guard on a picture's words; a number the student wrote in the line is theirs, as V.leakTexts takes the
    // student's own pieces out: 6 − 3 is drawn as 6 and 3 negative tiles even when the answer is 3, and "Simplify 5/2"
    // is drawn as the chip 5/2
    const flat = (x) => String(x).replace(/\s+/g, '').replace(/−/g, '-');
    // a miss: the problem, whether the picture is the answer, and whether it is the picture level 3 names (the page drew
    // that one with no leak guard before this fix; another picture of the skill always went through it)
    const miss = (model, answer) => { tlHits.add(p.id); if (answer) tlAnswer.add(p.id); if (model === vis.model) tlNamed.add(p.id); };
    function guard(where, w, model) {
      leakChecks++;
      const leak = S.leakCheck(w, r.problem, leakOpts);
      const theirs = leak && ((typeof leak.value === 'number' && tlWritten(vis.line).includes(Math.abs(leak.value))) ||
        (leak.form != null && flat(vis.line).indexOf(flat(leak.form)) >= 0));
      ok(!leak || theirs, `${where}: "${w}" gives away ${leak && (leak.form || leak.value)}`) || miss(model);
      return !!leak;
    }
    // tiles
    const sc = Pic.tiles(T2, { width: 600 });
    if (!sc.ok && sc.reason === 'worked-out') tlWorked++;
    if (sc.ok) {
      tlDrawn++;
      const where = where0.replace('%s', 'tiles');
      const cl = tlClusters(sc);
      // every count is written in the line: a term's tiles are its own number (none written: 1), a group's copies its
      // own number
      const terms = {};
      T2.sides[0].terms.forEach((u) => { terms[u.id] = u; });
      cl.list.forEach((c) => {
        const nums = tlWritten(terms[c.termId] && terms[c.termId].text);
        ok((c.n === 1 && !nums.length) || (nums.length === 1 && nums[0] === c.n), `${where}: ${c.n} tiles for "${terms[c.termId] && terms[c.termId].text}", a count not written there`) || miss('tiles');
      });
      T2.sides[0].groups.forEach((g) => {
        const br = sc.shapes.filter((x) => x.type === 'bracket' && x.groupId === g.id), copies = br.length ? br[0].copies || br.length : 1;
        const nums = [].concat(...g.numbers.map((q) => tlWritten(T2.normalized.slice(q.start, q.end))));
        ok((copies === 1 && nums.length <= 1) || (nums.length === 1 && nums[0] === copies), `${where}: ${copies} copies of a group, a count not written there`) || miss('tiles');
      });
      // never the answer, never the next line (unless the line drawn is already written that way: then the picture
      // shows only what the student wrote)
      ok(!answers.some((a) => tlSame(cl.map, a) && !tlSame(own, a)), `${where}: the tiles are the answer`) || miss('tiles', true);
      ok(!(tlSame(cl.map, nextMap) && !tlSame(own, nextMap)), `${where}: the tiles are the next line "${next}"`) || miss('tiles');
      ['en', 'es'].forEach((lang) => {
        const w = Pic.words(sc.text, say(lang)).trim(), m = M3_WORDS.exec(w);
        const n = m ? (m[2] || m[4] ? -1 : 1) * Number(m[1] || m[3]) : null;
        const m3 = !!m && numeric !== null && Math.abs(n - numeric) < 1e-9;
        if (m3 && vis.model === 'tiles') tlM3.add(p.id);   // the measure's own count: the tiles level 3 names, M3's words
        ok(!m3, `${where} (${lang}): "${w}" draws the answer ${numeric}`) || miss('tiles', true);
        guard(`${where} (${lang})`, w, 'tiles');
      });
    }
    // term groups: each chip is a term's number as written (a fraction as its own numbers: x/2 is (1/2)x)
    const tg = Pic.termGroups(T2, { width: 600 });
    if (!tg.ok && tg.reason === 'worked-out') tgWorked++;
    if (tg.ok) {
      tgDrawn++;
      const where = where0.replace('%s', 'term groups'), cg = tgChips(tg, T2), tgOwn = tgPlainMap(vis.line);
      cg.chips.forEach((c) => {
        const nums = tlWritten(c.text), w = tlWritten(cg.terms[c.termId].text);
        ok(nums.every((n) => n === 1 || w.includes(n)), `${where}: the chip "${c.text}" for "${cg.terms[c.termId].text}", a number not written there`) || miss('termGroups');
      });
      ok(!answers.some((a) => tlSame(cg.map, a) && !tlSame(tgOwn, a)), `${where}: the chips are the answer`) || miss('termGroups', true);
      ok(!(tlSame(cg.map, nextMap) && !tlSame(tgOwn, nextMap)), `${where}: the chips are the next line "${next}"`) || miss('termGroups');
      let held = false;
      ['en', 'es'].forEach((lang) => {
        const w = Pic.words(tg.text, say(lang)).trim(), m = TG_WORDS.exec(w);
        const n = m ? (m[1] ? -1 : 1) * Number(m[2]) : null, ans = !!m && numeric !== null && Math.abs(n - numeric) < 1e-9 && !tlSame(tgOwn, { 0: numeric });
        ok(!ans, `${where} (${lang}): "${w}" says the answer ${numeric}`) || miss('termGroups', true);
        if (guard(`${where} (${lang})`, w, 'termGroups')) held = true;
      });
      // the page runs the leak guard on term groups too (src/app.js nextPictureOf), so a picture it flags is held back:
      // counted, and on the rung level 3 names (not another picture of the skill, which was guarded before) apart
      if (held) { tgHeld++; if (vis.model === 'termGroups') tgHeldMain++; }
    }
    return vis.line;
  }
  // the states: prefixes of the worked solution, then the sample's lines before its first flagged line; from each, the
  // line level 3 draws from written another way as the next line
  const states = [], seen = new Set();
  for (let k = 0; k < sol.length; k++) states.push({ lines: sol.slice(0, k), next: sol[k] });
  const smp = p.sample || [];
  for (let k = 1; k < smp.length; k++) states.push({ lines: smp.slice(0, k), next: null });
  states.forEach((st) => {
    const key = st.lines.join('\n');
    if (seen.has(key)) return;
    seen.add(key);
    const from = sweep(st.lines, st.next, null);
    if (!from) return;
    tlVariants(from).forEach((v) => {
      const lines = st.lines.concat([v.line]), vkey = lines.join('\n');
      if (seen.has(vkey)) return;
      seen.add(vkey);
      sweep(lines, null, v.how);
    });
  });
});
// the measure's own example, step by step: Simplify −28 ÷ (−7) on an empty sheet, and the slope after two lines
{
  const P1 = S.check('Simplify −28 ÷ (−7)', ['']).problem, v1 = ST.visual(ST.plan(P1, null, { lines: [] }));
  ok(v1 && v1.model === 'tiles' && !Pic.tiles(S.terms(v1.line), { width: 600 }).ok, 'M3: Simplify −28 ÷ (−7), level 3 draws no tiles of 4');
  ok(Pic.tiles(S.terms(v1.line), { width: 600 }).reason === 'worked-out', 'M3: refused as worked out');
  ok(Pic.termGroups(S.terms(v1.line), { width: 600 }).reason === 'worked-out', 'M3: no term groups of 4 either');
}
// the two term-groups lines that drew the answer as a chip (a product next to like terms, on an empty sheet and after a
// correct line with its products written out): level 3 names term groups, and they are refused, tiles too
[['Simplify 2·3 + x − x', [], '6'], ['Simplify 4(x + 3) − 4x', ['4·x + 4·3 − 4x'], '12']].forEach(([prob, lines, answer]) => {
  const r = S.check(prob, lines.length ? lines : ['']);
  ok(r.ok && r.firstWrong < 0 && r.state !== 'complete', `term groups: "${prob}" after ${JSON.stringify(lines)} is correct work`);
  const v = ST.visual(ST.plan(r.problem, lines.length ? lines[lines.length - 1] : null, { lines }));
  ok(v && v.model === 'termGroups', `term groups: "${prob}" level 3 names term groups (${v && v.model})`);
  const T2 = S.terms(v.line), tg = Pic.termGroups(T2, { width: 600 }), tl = Pic.tiles(T2, { width: 600 });
  ok(!tg.ok && tg.reason === 'worked-out', `term groups: "${prob}" no chip ${answer} (${tg.ok ? tg.shapes.filter((x) => x.type === 'chip').map((x) => x.text).join(' | ') : tg.reason})`);
  ok(!tl.ok && tl.reason === 'worked-out', `term groups: "${prob}" no tiles either (${tl.ok ? 'drawn' : tl.reason})`);
  ['en', 'es'].forEach((lang) => ok(!new RegExp('\\b' + answer + '\\b').test(Pic.words(tg.text, say(lang))), `term groups: "${prob}" (${lang}) the words hold no ${answer}`));
});
ok(tlStates >= 1500 && tlProblems.size >= 900, `the sweep reaches the bank (${tlStates} states, ${tlProblems.size} problems)`);
ok(tlVariantStates >= 300 && Object.keys(tlVariantHow).length === 3, `the sweep reaches lines written another way (${tlVariantStates}: ${JSON.stringify(tlVariantHow)})`);
ok(tlDrawn >= 100, `tiles still draw lines as written (${tlDrawn})`);
ok(tgDrawn >= 100, `term groups still draw lines as written (${tgDrawn})`);
ok(tlHits.size === 0, `no problem's tiles or term-groups rung draws the answer, the next line or a worked-out number (${tlHits.size}: ${[...tlHits].slice(0, 12).join(', ')})`);

// ---------------------------------------------------------------------------- the skill → visual map
{
  const ids = SKILLS.map((s) => s.id), known = V.models.concat(['tiles', 'termGroups', 'numberLine']);
  ok(ids.every((id) => MAP.skills[id]), 'every skill is in data/skill-visuals.json');
  ok(Object.keys(MAP.skills).every((id) => ids.includes(id)), 'no stray skill in the map');
  ok(MAP.models.every((m) => known.includes(m)) && MAP.models.length === known.length, 'the map lists the known models');
  let mapped = 0, none = 0, drawsOne = 0, noLine = [];
  const dataWaitSkills = [];
  ids.forEach((id) => {
    const e = MAP.skills[id];
    if (e.visuals.length) {
      mapped++;
      // (the December 2026 review, proposal 2.5: a third picture for a skill whose first two never draw its problem, a system or
      // x² + bx, so the new one comes first and the older ones stay for the student's own lines)
      ok(e.visuals.length <= 3 && e.visuals.every((m) => known.includes(m)) && typeof e.why === 'string' && e.why.length > 20, `${id}: one to three known visuals and a why`);
      // at least one practice problem line of this skill draws with one of its visuals (the V1 pictures count through StepCheck.terms)
      const probs = D.problems.filter((p) => (p.skills || []).includes(id));
      let any = false, waitsOnly = false;
      probs.forEach((p) => {
        const text = p.target || p.text, P = S.analyzeProblem(text);
        if (!P.ok) return;
        [P.body || text].concat(p.solution).forEach((line) => {
          e.visuals.forEach((m) => {
            if (V.models.includes(m)) {
              const sc = V.scene({ model: m, line, problem: P }, {});
              if (sc.ok) any = true;
              // a picture of the data that would show the value asked waits until the work checks out (visuals.dataWaits)
              else if (sc.reason === 'waits' && V.scene({ model: m, line, problem: P }, { done: true }).ok) waitsOnly = true;
            } else { const Tm = S.terms(line); if (Tm.ok) any = true; }
          });
        });
      });
      if (probs.length) { if (any) drawsOne++; else if (waitsOnly) dataWaitSkills.push(id); else noLine.push(id); }
    } else {
      none++;
      ok(typeof e.reason === 'string' && e.reason.length > 10 && /color/i.test(e.instead || ''), `${id}: a stated reason and what is used instead`);
    }
  });
  // (part 2 turned nine skills the engine reads only as arithmetic into reason entries: 101 mapped before; Part 4, item 14
  // turned four meaning-question skills into reason entries, a picture of the model would show what the choices ask: 90 before; item 15a turned
  // the 13 mapped graph skills into reason entries, since their picture is the page's grid)
  ok(mapped + none === ids.length && mapped >= 73, `${mapped} skills mapped, ${none} with a stated reason`);
  ok(noLine.length === 0, `every mapped skill with practice problems draws one of their lines (not: ${noLine.join(', ')})`);
  // the owner's decision on the December 2026 review's items 9 and 10: these skills' practice problems all ask a value
  // their picture of the data would show, so it waits (each draws once the work is done)
  ok(dataWaitSkills.every((id) => /^stat-/.test(id)), `only data skills have pictures that wait for the work (${dataWaitSkills.join(', ')})`);
  console.log(`  pictures that wait until the work checks out on every practice problem of: ${dataWaitSkills.join(', ') || 'none'}`);
  console.log(`  map: ${mapped} mapped (${drawsOne} draw a practice line), ${none} with a reason`);
}

// ---------------------------------------------------------------------------- strings, config, code
V.textKeys.forEach((k) => {
  ok(T.en[k] && T.es[k], `${k} in both languages`);
  ['en', 'es'].forEach((lang) => {
    const s = say(lang)(k);
    ok(s.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length <= 2 && !/\b(wrong|incorrect|failed|incorrecto|mal hecho|fallaste)\b/i.test(s), `${k} (${lang}): at most two sentences, no banned words: "${s}"`);
  });
});
ok(PC.visuals && PC.visuals.balance.maxChips > 0 && PC.visuals.tape.maxCopies > 0 && PC.visuals.dataPlot.maxValues > 0, 'the limits are in src/pictures-config.js');
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'visuals.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'visuals.js is plain ES5');
  ok(!/document\.|window\.|localStorage|fetch\(|Date\.now|new Date\(\)|innerHTML/.test(src), 'visuals.js: no DOM outside draw(), no storage, network or clock');
}

// ---------------------------------------------------------------------------- the grid on the page (Part 4, item 15b; extension 6)
// gridFrame / gridScene / givenScenes as plain data: every graph problem of the bank and the check-up items. A scripted
// student walks the cursor with the arrow keys (gridMove from Home) to each point the answer needs, places it
// (gridToggle), picks the dot, the side and the line style, and writes the line (gridLine): the engine finishes it, in
// English and in Spanish. A scene with no marks holds no mark and no answer; a given picture shows only the curves,
// dots and points the problem gives, and its words pass the leak guard in both languages.
const grid = { problems: 0, frames: 0, scripted: 0, finished: 0, finishedEs: 0, given: 0, givenWords: 0, notReached: [] };
{
  const ITEMS = require('../data/diagnostic-items.json').items;
  const texts = D.problems.map((p) => ({ id: p.id, text: p.target || p.text, word: !!p.story })).concat(ITEMS.map((it, i) => ({ id: 'item-' + i, text: it.text, word: false })));
  const seen = new Set();
  const fmtN = (v) => String(Math.round(v * 100) / 100).replace('-', '−');
  const ptT = (p) => '(' + fmtN(p.x) + ', ' + fmtN(p.y) + ')';
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  // two points of a line on the grid's half-square lattice and inside its window, nearest x = 0 (as a student would
  // pick them: any two points of the line will do)
  const onLat = (v, s, lo, hi) => v >= lo - 1e-9 && v <= hi + 1e-9 && Math.abs(v * 2 / s - Math.round(v * 2 / s)) < 1e-7;
  const twoOn = (F, L) => {
    if (L.vertical) return [{ x: L.x, y: 0 }, { x: L.x, y: F.yStep }];
    const out = [], hx = F.xStep / 2;
    for (let k = 0; k <= 400 && out.length < 2; k++) for (const x of k ? [k * hx, -k * hx] : [0]) { const y = Math.round((L.m * x + L.b) * 1e6) / 1e6; if (out.length < 2 && onLat(x, F.xStep, F.xmin, F.xmax) && onLat(y, F.yStep, F.ymin, F.ymax)) out.push({ x, y }); }
    return out;
  };
  // walk from the origin with the arrow keys (Shift with an arrow for a last half square); null when the point is off
  // the grid's half-square lattice or window
  let halfSteps = 0;
  const walk = (F, to) => {
    let c = V.gridMove(F, { x: 0, y: 0 }, 'Home');
    const ty = F.dim === 2 ? to.y : 0;
    for (let n = 0; n < 400 && !(near(c.x, to.x) && near(c.y, ty)); n++) {
      const onX = !near(c.x, to.x), gap = onX ? Math.abs(to.x - c.x) : Math.abs(ty - c.y), half = gap < (onX ? F.xStep : F.yStep) - 1e-9;
      const key = onX ? (c.x < to.x ? 'ArrowRight' : 'ArrowLeft') : (c.y < ty ? 'ArrowUp' : 'ArrowDown');
      const nx = V.gridMove(F, c, key, half);
      if (!nx || (near(nx.x, c.x) && near(nx.y, c.y))) return null;
      if (half) halfSteps++;
      c = nx;
    }
    return near(c.x, to.x) && near(c.y, ty) ? c : null;
  };
  // P with every value the student has to find taken out ('drop') or moved ('change'): the crossings, the curve's key
  // points and full answer, the two points the engine would graph a line by, the y of "the points of y = …", a landing
  // point, a point reached by moves, a number line's solved number
  const foundTargets = (g) => !!g.targets && (!!g.fn || g.mode === 'move' || (g.mode === 'plot' && g.dim === 2 && !g.given && !g.table));
  const answerless = (P, how) => {
    const g = P.graph, h = Object.assign({}, g), moved = how === 'change', pt = (p) => ({ x: p.x + 37.5, y: p.y - 41 });
    ['crossings', 'full', 'need', 'two', 'keep'].forEach((k) => { delete h[k]; });
    if (moved) {
      if (g.crossings) h.crossings = g.crossings.map(pt);
      if (g.full) h.full = { en: [], es: [], points: g.full.points.map(pt) };
      if (g.need) h.need = Object.assign({}, g.need, { keys: g.need.keys.map((k) => Object.assign({}, k, { pts: (k.pts || []).map(pt), ends: (k.ends || []).map(pt), axis: isFinite(k.axis) ? k.axis + 9 : k.axis, y: isFinite(k.y) ? k.y - 9 : k.y })) });
      if (g.two) h.two = g.two.map(pt);
    }
    if (foundTargets(g)) h.targets = g.fn ? g.targets.map((p) => ({ x: p.x, y: moved ? p.y + 13 : NaN })) : moved ? g.targets.map(pt) : undefined;
    if (g.one && !g.isolated) h.one = Object.assign({}, g.one, { c: moved ? g.one.c + 17 : NaN });
    return Object.assign({}, P, { graph: h, answerText: moved ? 'x' : undefined, answerTextEs: moved ? 'x' : undefined });
  };
  // the values the student has to find, by axis
  const foundValues = (P) => {
    const g = P.graph, xs = [], ys = [], add = (p) => { if (isFinite(p.x)) xs.push(p.x); if (isFinite(p.y)) ys.push(p.y); };
    (g.crossings || []).forEach(add);
    if (g.full) g.full.points.forEach(add);
    if (g.need) g.need.keys.forEach((k) => { (k.pts || []).forEach(add); (k.ends || []).forEach(add); if (isFinite(k.axis)) xs.push(k.axis); if (isFinite(k.y)) ys.push(k.y); });
    if (foundTargets(g)) g.targets.forEach((p) => (g.fn ? ys.push(p.y) : add(p)));
    if (g.one && !g.isolated) xs.push(g.one.c);
    return { xs, ys };
  };
  const windowGrid = { same: 0, edges: 0 };
  const place = (F, view, p, label) => { const at = walk(F, p); if (!at) return null; view.label = label || 'none'; const r = V.gridToggle(F, view, at); return r.did === 'placed' ? r.view : null; };
  // the lines a student writes with the grid for P, or null when a point cannot be reached
  const script = (P, F, lang) => {
    const g = P.graph, lines = [];
    let v = V.gridView();
    const add = (pts, labels) => { for (let i = 0; i < pts.length; i++) { v = place(F, v, pts[i], labels && labels[i]); if (!v) return false; } return true; };
    const write = () => { const r = V.gridLine(F, v, lang); if (!r.ok) return false; lines.push(r.text); return true; };
    if (F.tools === 'points' || F.tools === 'number') { if (!add(g.targets || g.crossings) || !write()) return null; }
    else if (F.tools === 'line') { if (!add(twoOn(F, g.line)) || !write()) return null; }
    else if (F.tools === 'numline') { if (!add([{ x: g.one.c, y: 0 }])) return null; v.dot = g.one.closed ? 'closed' : 'open'; v.shade = g.one.dir === 'gt' ? 'right' : 'left'; if (!write()) return null; }
    else if (F.tools === 'ineq') {
      for (const I of g.ineqs) { v = V.gridView(); if (!add(twoOn(F, I.line))) return null; v.style = I.strict ? 'dashed' : 'solid'; v.shade = I.side; if (!write()) return null; }
    } else if (F.tools === 'curve') {
      const pts = [], labels = [];
      (g.need.keys || []).forEach((k) => {
        if (k.key === 'ends') (k.ends || []).forEach((e) => { pts.push(e); labels.push(e.closed ? 'closed' : 'open'); });
        else if (k.key === 'axis' && isFinite(k.axis)) { pts.push({ x: k.axis, y: 0 }); labels.push('axis'); }
        else if (k.key === 'asymptote' && isFinite(k.y)) { pts.push({ x: 0, y: k.y }); labels.push('asymptote'); }
        else (k.pts || []).forEach((p) => { pts.push(p); labels.push({ vertex: 'vertex', zeros: 'zero', yint: 'yint', endpoint: 'endpoint' }[k.key] || 'none'); });
      });
      (g.full.points || []).forEach((p) => { if (!pts.some((q, i) => labels[i] !== 'axis' && labels[i] !== 'asymptote' && near(q.x, p.x) && near(q.y, p.y))) { pts.push(p); labels.push('none'); } });
      if (!add(pts, labels) || !write()) return null;
    } else return null;
    return lines;
  };
  texts.forEach((x) => {
    const P = S.analyzeProblem(x.text);
    if (!P.ok || P.kind !== 'graph') return;
    const key = S.graphKey(P) + '|' + x.text;
    if (seen.has(key)) return;
    seen.add(key);
    grid.problems++;
    const F = V.gridFrame(P);
    const g = P.graph;
    if (['read', 'compare', 'choose'].includes(g.mode) || (g.mode === 'move' && !g.from)) ok(!F.ok, `${x.id}: a ${g.mode} problem gets no grid (it shows what the problem gives)`);
    if (F.ok) {
      grid.frames++;
      ok(JSON.stringify(JSON.parse(JSON.stringify(F))) === JSON.stringify(F), `${x.id}: the frame is plain data`);
      ok(F.xmin <= 0 && F.xmax >= 0 && (F.dim === 1 || (F.ymin <= 0 && F.ymax >= 0)) && (F.xmax - F.xmin) / F.xStep <= PC.grid.maxCellsExact + 1e-9 && (F.dim === 1 || (F.ymax - F.ymin) / F.yStep <= PC.grid.maxCellsExact + 1e-9), `${x.id}: the window holds the origin and at most maxCellsExact squares each way (${JSON.stringify(F)})`);
      // the window and the square come only from what the problem states (Part 4 review): the same frame with every
      // value the student has to find taken out of P, or moved; each edge a whole number of `round` squares; no edge
      // 0, 1 or 2 squares (the old pad) past a value to find
      const F2 = V.gridFrame(answerless(P, 'drop')), F3 = V.gridFrame(answerless(P, 'change'));
      if (ok(JSON.stringify(F2) === JSON.stringify(F) && JSON.stringify(F3) === JSON.stringify(F), `${x.id}: the window is the same with the answer taken out or moved (${JSON.stringify(F)} / ${JSON.stringify(F2)} / ${JSON.stringify(F3)})`)) windowGrid.same++;
      const roundOk = (e, s) => Math.abs(e / (s * PC.grid.round) - Math.round(e / (s * PC.grid.round))) < 1e-7;
      ok(roundOk(F.xmin, F.xStep) && roundOk(F.xmax, F.xStep) && (F.dim === 1 || (roundOk(F.ymin, F.yStep) && roundOk(F.ymax, F.yStep))), `${x.id}: each edge is a whole number of ${PC.grid.round} squares (${JSON.stringify(F)})`);
      const fv = foundValues(P), padHits = [];
      [0, 1, 2].forEach((k) => {
        fv.xs.forEach((v) => { if (near(F.xmax - k * F.xStep, v) || near(F.xmin + k * F.xStep, v)) padHits.push('x ' + v); });
        if (F.dim === 2) fv.ys.forEach((v) => { if (near(F.ymax - k * F.yStep, v) || near(F.ymin + k * F.yStep, v)) padHits.push('y ' + v); });
      });
      windowGrid.edges += fv.xs.length + fv.ys.length;
      ok(!padHits.length, `${x.id}: no edge sits 0, 1 or 2 squares past a value the student finds (${padHits}; ${JSON.stringify(F)})`);
      // an empty grid: no mark, no answer in its words or labels
      const sc = V.gridScene(F, V.gridView(), { width: 320 });
      ok(sc.ok && sc.model === 'grid' && JSON.stringify(JSON.parse(JSON.stringify(sc))) === JSON.stringify(sc), `${x.id}: the empty grid is plain data`);
      const marks = [];
      (function walkS(list) { list.forEach((s) => { if (s.type === 'circle' && /\bgd-mark\b/.test(s.cls)) marks.push(s); if (s.shapes) walkS(s.shapes); }); })(sc.shapes);
      ok(marks.length === 0 && !sc.shapes.some((s) => /gd-shade|gd-boundary|gd-userline|gd-ray/.test(s.cls || '')), `${x.id}: an empty grid marks nothing`);
      const answers = (g.targets || g.crossings || (g.full && g.full.points) || []).map(ptT);
      const words = V.texts(sc, say('en')).concat(V.texts(sc, say('es')));
      ok(words.every((w) => answers.every((a) => !String(w).includes(a))), `${x.id}: the empty grid names no answer point (${answers})`);
      ['en', 'es'].forEach((lang) => V.leakTexts(sc, say(lang)).forEach((w) => { grid.givenWords++; const leak = S.leakCheck(w, P, x.word ? { model: x.text } : undefined); ok(!leak, `${x.id} grid words (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); }));
      // the scripted student, by keyboard
      const lines = script(P, F, 'en');
      if (!lines) { grid.notReached.push(x.id); return; }
      // a curve whose own full answer (P.graph.full, the engine's) does not finish it yet: the engine's follow-up, not the grid's
      if (g.mode === 'curve' && g.full && S.check(x.text, [g.full.en.join('; ')]).state !== 'complete') { grid.engineShort = (grid.engineShort || []).concat([x.id]); return; }
      grid.scripted++;
      const r = S.check(x.text, lines);
      if (ok(r.ok && r.state === 'complete', `${x.id}: the lines the grid writes finish it (${JSON.stringify(lines)} -> ${r.ok ? r.state : r.problem && r.problem.message})`)) grid.finished++;
      const linesEs = script(P, F, 'es'), rEs = S.check(x.text, linesEs || []);
      if (ok(linesEs && rEs.ok && rEs.state === 'complete', `${x.id}: the Spanish lines finish it too (${JSON.stringify(linesEs)})`)) grid.finishedEs++;
      // the grid with the marks drawn: every mark a circle at its place, the words name them
      const full = V.gridScene(F, (() => { let v = V.gridView(); (g.targets || g.crossings || []).forEach((p) => { const at = walk(F, p); if (at) v = V.gridToggle(F, v, at).view; }); return v; })(), { width: 320 });
      ok(full.ok, `${x.id}: the grid with marks draws`);
    }
    // the given picture: only what the problem gives
    if (g.draw) {
      const words = { main: x.text, options: {} };
      const G = V.givenScenes(P, { width: 320, words, skipFns: F.ok });
      grid.given += G.length;
      const givenPts = [];
      (g.draw.fns || []).concat(...(g.draw.options || []).map((o) => o.fns)).forEach((fn) => { (fn.ends || []).forEach((e) => givenPts.push(e)); (fn.points || []).forEach((p) => givenPts.push(p)); (fn.named || []).forEach((p) => givenPts.push(p)); });
      G.forEach((sc) => {
        ok(sc.ok && JSON.stringify(JSON.parse(JSON.stringify(sc))) === JSON.stringify(sc), `${x.id}: the given picture is plain data`);
        const circles = [];
        (function walkS(list) { list.forEach((s) => { if (s.type === 'circle') circles.push(s); if (s.shapes) walkS(s.shapes); }); })(sc.shapes);
        if (sc.model === 'given') {
          // step R6's review: a student counts squares on it. Every line but the frame's has its number (none skipped), each
          // number has room, every point the problem names is inside with a square to spare, and those are the points marked
          const W0 = sc.win, all = (g.draw.fns || []).concat(...(g.draw.options || []).map((o) => o.fns)).reduce((l, f) => l.concat(f.named || []), []), step = (a, b, s) => { const l = []; for (let k = Math.round(a / s) + 1; k < Math.round(b / s); k++) if (k) l.push(k * s); return l; };
          const want = step(W0.xmin, W0.xmax, W0.xStep).concat(step(W0.ymin, W0.ymax, W0.yStep)).map((v) => String(v).replace('-', '−')).join(' ');
          ok(sc.ticks.join(' ').replace(/,/g, '') === want, `${x.id}: every line of the given picture has its number but the frame's (${sc.ticks.join(' ')}; expected ${want})`);
          ok(sc.cell.h >= 12.9 && sc.cell.w >= 15.9, `${x.id}: each number of the given picture has room (${sc.cell.w} x ${sc.cell.h})`);
          ok(all.every((p) => p.x - W0.xmin >= W0.xStep - 1e-9 && W0.xmax - p.x >= W0.xStep - 1e-9 && p.y - W0.ymin >= W0.yStep - 1e-9 && W0.ymax - p.y >= W0.yStep - 1e-9), `${x.id}: the points the problem names are in the picture with a square to spare`);
          // the axis names stand clear of the numbers ("y" beside the 1 read as "y1" with large text), here and in the low room
          // a phone's check-up card has
          const boxOf = (q) => { const w = 7 * q.text.length, l = q.anchor === 'start' ? q.x : q.anchor === 'end' ? q.x - w : q.x - w / 2; return { l, r: l + w, y: q.y }; };
          const crowded = (pic) => pic.shapes.filter((q) => q.type === 'text' && /gd-axis-name/.test(q.cls)).filter((n) => { const a = boxOf(n); return pic.shapes.some((q) => q.type === 'text' && /gd-tick( |$)/.test(q.cls) && Math.abs(q.y - n.y) < 11 && boxOf(q).l < a.r + 8 && boxOf(q).r > a.l - 8); }).map((n) => n.text);
          const low = V.givenScenes(P, { width: 260, maxHeight: 165, words, skipFns: F.ok }).filter((q) => q.model === 'given' && q.letter === sc.letter);
          ok(low.length === 1 && !crowded(sc).length && !crowded(low[0]).length, `${x.id}: the axis names of the given picture stand clear of its numbers (${crowded(sc)} / ${low.map(crowded)})`);
          // a dot on the y axis never covers its own number (the dot is 4.5 wide each way, with a halo)
          ok(sc.shapes.filter((q) => /gd-given-named/.test(q.cls || '')).every((c) => !sc.shapes.some((q) => q.type === 'text' && /gd-tick( |$)/.test(q.cls) && Math.abs(q.y - c.y) < 1 && boxOf(q).l < c.x + 6.5 && boxOf(q).r > c.x - 6.5)), `${x.id}: a marked point of the given picture leaves its axis number clear`);
          const words0 = String(x.text).replace(/−/g, '-').replace(/\s+/g, ''), marks = sc.shapes.filter((q) => /gd-given-named/.test(q.cls || ''));
          ok(marks.length === sc.named.length && sc.named.every((p) => words0.includes('(' + p.x + ',' + p.y + ')')), `${x.id}: only a point the problem's own words give is marked (${JSON.stringify(sc.named)})`);
          grid.named = (grid.named || 0) + marks.length;
        }
        ok(circles.length <= givenPts.length && circles.every((c) => /gd-given-(end|pt)/.test(c.cls)), `${x.id}: the given picture has only the dots and points the problem gives (${circles.length} of ${givenPts.length})`);
        const drawn = [];
        (function walkT(list) { list.forEach((s) => { if (s.type === 'text') drawn.push(s.text); if (s.shapes) walkT(s.shapes); }); })(sc.shapes);
        ok(drawn.every((w) => /^[−\d.]+$|^[xy]$|^[A-D]$|^[a-z]\(x\)$/.test(w)), `${x.id}: the given picture's drawn words are tick numbers, axis names, letters and table cells (${drawn.filter((w) => !/^[−\d.]+$|^[xy]$|^[A-D]$|^[a-z]\(x\)$/.test(w))})`);
        ['en', 'es'].forEach((lang) => V.leakTexts(sc, say(lang)).forEach((w) => { grid.givenWords++; const leak = S.leakCheck(w, P, x.word ? { model: x.text } : undefined); ok(!leak, `${x.id} given picture (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); }));
        const svg = V.draw(sc, fakeDoc(), say('en'));
        ok(svg && svg.attrs.role === 'img' && /from the problem|^Graph [A-D]/.test(svg.attrs['aria-label']), `${x.id}: the given picture draws as an SVG with role img and the problem's words`);
      });
      if (g.mode === 'choose') ok(G.length === (g.draw.options || []).length && G.every((sc, i) => sc.letter === g.draw.options[i].letter), `${x.id}: each graph to choose from is drawn with its letter`);
      if (['read', 'compare'].includes(g.mode)) ok(G.length >= 1, `${x.id}: a ${g.mode} problem draws what it gives`);
    }
  });
  ok(grid.problems >= 200 && grid.frames >= 120, `the bank and the items hold plenty of graph problems (${grid.problems}, ${grid.frames} with a grid)`);
  ok(grid.notReached.length === 0, `the grid reaches every point every answer needs by keyboard (${grid.notReached.length} not: ${grid.notReached.slice(0, 8)})`);
  ok(windowGrid.same === grid.frames && halfSteps > 0, `every grid's window is the same with the answer taken out or moved (${windowGrid.same} of ${grid.frames}; ${windowGrid.edges} values to find checked against the edges; ${halfSteps} half-square moves by the scripted student)`);
  // the owner's and the review's examples (Part 4 review): the window and the square never give a value away
  const frameOf = (t) => V.gridFrame(S.analyzeProblem(t));
  const same = (a, b) => JSON.stringify(frameOf(a)) === JSON.stringify(frameOf(b));
  ok(same('Graph y = x + 1 and y = −x + 2. Where do the lines cross?', 'Graph y = x + 1 and y = −x + 3. Where do the lines cross?') && frameOf('Graph y = x + 1 and y = −x + 2. Where do the lines cross?').xStep === 1, 'a crossing at a half gets the same grid as one at a whole number: whole squares, the half by Shift');
  ok(same('Graph y = x² − 3x. Label the vertex, the zeros and the y-intercept.', 'Graph y = x² − 2x. Label the vertex, the zeros and the y-intercept.') && frameOf('Graph y = x² − 3x. Label the vertex, the zeros and the y-intercept.').xStep === 1, 'a vertex at x = 1.5 gets the same grid as one at x = 1');
  const Fx = frameOf('Graph y = 12x + 21 and y = 15x. Where do the lines cross?');
  ok(Fx.ymax - 2 * Fx.yStep !== 105 && Fx.ymin <= -Fx.ymax / 2 && Fx.ymax >= 105, 'y = 12x + 21 and y = 15x: the window holds (7, 105) with no edge two squares past it: ' + JSON.stringify(Fx));
  const Fv = frameOf('Graph y = x² − 2x − 15. Label the vertex, the zeros and the y-intercept.');
  ok(Fv.ymin + 2 * Fv.yStep !== -16 && Fv.ymin <= -16, 'y = x² − 2x − 15: the bottom edge is not two squares under the vertex (1, −16): ' + JSON.stringify(Fv));
  const Fs = frameOf('Graph x + 5 > 18 on a number line.'), Fh = frameOf('Graph the solution of 2x + 1 > 12 on a number line.');
  ok(Fs.xmax - 2 * Fs.xStep !== 13 && Fs.xmax >= 13 && Fh.xStep === 1 && Fh.xmax - 2 * Fh.xStep !== 5.5 && !!walk(Fh, { x: 5.5, y: 0 }), 'a number line to solve: no edge two marks past the answer, whole marks, 5.5 by Shift: ' + JSON.stringify([Fs, Fh]));
  const Fst = frameOf('Graph 8x + 2y = 24.'), Fq = frameOf('Use the graphs of f(x) = x and g(x) = −x + 25 to solve f(x) = g(x).');
  ok(Fst.ymax - 2 * Fst.yStep !== 12 && Fq.xStep === 1 && Fq.xmax - 2 * Fq.xStep !== 12.5 && !!walk(Fq, { x: 12.5, y: 12.5 }), 'a standard-form line and a crossing at 12.5: no edge two squares past a value to find, the half by Shift: ' + JSON.stringify([Fst, Fq]));
  // the moves and the toggles by hand
  const F0 = V.gridFrame(S.analyzeProblem('Graph y = 2x + 1.'));
  ok(F0.ok && F0.tools === 'line' && F0.xmin === -10 && F0.xmax === 10 && F0.xStep === 1, 'a small problem gets the usual −10 to 10 grid');
  ok(JSON.stringify(V.gridMove(F0, { x: 10, y: 0 }, 'ArrowRight')) === '{"x":10,"y":0}' && JSON.stringify(V.gridMove(F0, { x: 0, y: 0 }, 'PageUp')) === '{"x":0,"y":5}' && V.gridMove(F0, { x: 0, y: 0 }, 'a') === null, 'arrows stop at the edge, Page Up moves five, other keys do nothing');
  let v0 = V.gridToggle(F0, V.gridView(), { x: 0, y: 1 }).view;
  v0 = V.gridToggle(F0, v0, { x: 1, y: 3 }).view;
  ok(V.gridLine(F0, v0, 'en').text === 'through (0, 1) and (1, 3)' && V.gridLine(F0, v0, 'es').text === 'pasa por (0, 1) y (1, 3)', 'two points on a line: "through (0, 1) and (1, 3)" / "pasa por (0, 1) y (1, 3)"');
  v0 = V.gridToggle(F0, v0, { x: 2, y: 5 }).view;
  ok(v0.marks.length === 2 && v0.marks[0].x === 1, 'a line keeps the last two points');
  ok(V.gridToggle(F0, v0, { x: 2, y: 5 }).did === 'removed', 'Enter on a point takes it away');
  const Fi = V.gridFrame(S.analyzeProblem('Graph y ≤ −(1/3)x + 3.'));
  let vi = V.gridToggle(Fi, V.gridView(), { x: 0, y: 3 }).view;
  ok(!V.gridLine(Fi, vi, 'en').ok && V.gridLine(Fi, vi, 'en').reason === 'need-two', 'a boundary waits for two points');
  vi = V.gridToggle(Fi, vi, { x: 3, y: 2 }).view; vi.style = 'solid'; vi.shade = 'below';
  ok(V.gridLine(Fi, vi, 'en').text === 'solid line y = −(1/3)x + 3, shaded below', 'a boundary in the engine\'s words: ' + V.gridLine(Fi, vi, 'en').text);
  const shaded = V.gridScene(Fi, vi, { width: 320 });
  ok(shaded.shapes.some((s) => s.type === 'polygon' && /gd-shade/.test(s.cls)) && shaded.shapes.some((s) => /gd-boundary--solid/.test(s.cls || '')) && shaded.text.some((t) => t.key === 'gd-shade-below'), 'the scene shades the side and says so in words');
  vi.shade = 'left';
  ok(V.gridLine(Fi, vi, 'en').text === 'solid line y = −(1/3)x + 3', 'a side that does not fit a slanted line is left out');
  const Fn = V.gridFrame(S.analyzeProblem('Plot −7/2 on a number line.'));
  ok(Fn.ok && Fn.dim === 1 && Fn.xStep === 1 && JSON.stringify(V.gridMove(Fn, { x: -3, y: 0 }, 'ArrowLeft', true)) === '{"x":-3.5,"y":0}' && JSON.stringify(V.gridMove(Fn, { x: -3.5, y: 0 }, 'ArrowLeft')) === '{"x":-4.5,"y":0}', 'a half on a number line: whole marks, Shift with an arrow moves half a mark, an arrow then moves a whole mark from there');
  ok(JSON.stringify(V.gridMove(F0, { x: 0, y: 0 }, 'ArrowUp', true)) === '{"x":0,"y":0.5}' && JSON.stringify(V.gridMove(F0, { x: 0, y: 0 }, 'PageDown', true)) === '{"x":0,"y":-2.5}', 'Shift halves the arrows and Page Up / Page Down on a grid too');
  ok(JSON.stringify(V.gridSnap(F0, 2.45, 3.1)) === '{"x":2.5,"y":3}' && JSON.stringify(V.gridSnap(F0, 2.25, 2.62)) === '{"x":2,"y":2.5}', 'a tap lands on a half only within halfTap of a square of it, else on the nearest corner');
  ok(V.gridScene(Fn, V.gridView(), { width: 320 }).height === PC.grid.numline.height, 'a number line is as tall as the config says');
  // proposal 2.3 (docs/review-2026-12-feel.md): on a phone a square of the student's grid, and the room between two marks of
  // a number line, is at least minSquare px; the picture is then wider than the box (the page slides it sideways), and the
  // window, the steps and the words stay the same
  (function () {
    const MS = PC.grid.minSquare;
    ok(MS >= 20 && MS <= 48, 'the grid\'s smallest square is in src/pictures-config.js and about a fingertip: ' + MS);
    const squares = (sc) => { const xs = [], ys = []; sc.shapes.forEach((s) => { if (s.type === 'line' && /\bgd-gridline\b|\bgd-axis\b/.test(s.cls)) { if (s.x1 === s.x2) xs.push(s.x1); else if (s.y1 === s.y2) ys.push(s.y1); } }); xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); const gap = (l) => Math.min(...l.slice(1).map((v, i) => v - l[i])); return { x: gap(xs), y: gap(ys) }; };
    const phone = V.gridScene(F0, V.gridView(), { width: 300 }), desk = V.gridScene(F0, V.gridView(), { width: 520 });
    const sp = squares(phone), sd = squares(desk);
    ok(sp.x >= MS - 0.01 && sp.y >= MS - 0.01 && phone.width > 300 && Math.abs(phone.plot.w - 20 * MS) < 0.5, 'a −10 to 10 grid at 300 px: squares at least minSquare each way, the picture wider than the box (' + JSON.stringify(sp) + ', ' + phone.width + ')');
    ok(Math.abs(sp.x - sp.y) < 0.01, 'the squares stay square: ' + JSON.stringify(sp));
    ok(desk.width === 520 && sd.x >= MS && Math.abs(sd.x - (520 - 28) / 20) < 0.01, 'a wide box keeps its layout: ' + JSON.stringify(sd));
    ok(JSON.stringify(phone.text) === JSON.stringify(V.gridScene(F0, V.gridView(), { width: 520 }).text) && phone.plot.xmin === -10 && phone.plot.xmax === 10, 'the window and the words are the same at every width');
    const tk = (sc) => { const x = [], y = []; sc.shapes.forEach((s) => { if (s.type === 'text' && /gd-tick/.test(s.cls) && s.text !== '0') (s.anchor ? y : x).push(Number(s.text.replace('−', '-'))); }); return { x, y }; };
    const tp = tk(phone), stride = (l) => Math.min(...l.filter((v) => v > 0)) ;
    ok(tp.x.length && tp.y.length && stride(tp.x) === stride(tp.y), 'the two axes count by the same step: ' + JSON.stringify(tp));
    const nl = V.gridScene(Fn, V.gridView(), { width: 300 }), mk = nl.shapes.filter((s) => s.type === 'line' && /gd-tickmark/.test(s.cls)).map((s) => s.x1).sort((a, b) => a - b);
    ok(Math.min(...mk.slice(1).map((v, i) => v - mk[i])) >= MS - 0.01 && nl.width > 300 && nl.height === PC.grid.numline.height, 'a number line at 300 px: marks at least minSquare apart, wider than the box, as tall as before (' + nl.width + ')');
    // a cursor and a mark at the far right are inside the picture
    let vr = V.gridToggle(F0, V.gridView(), { x: 10, y: 10 }).view; vr.cursor = { x: 10, y: 10 };
    const far = V.gridScene(F0, vr, { width: 300 }), dot = far.shapes.find((s) => s.type === 'circle' && /gd-mark/.test(s.cls));
    ok(dot && dot.x <= far.width && dot.x >= far.width - 2 * MS, 'a point at the far edge is drawn inside the wider picture');
    // a given picture (read, compare, choose) still fits the width it is given
    const Pg = S.analyzeProblem('Which graph shows y = 2x + 5? A: the line through (0, 5) and (2, 6). B: the line through (0, 5) and (1, 7). C: the line through (5, 0) and (6, 2).');
    const gv = V.givenScenes(Pg, { width: 230, words: { main: '', options: {} } });
    ok(gv.length && gv.every((sc) => sc.width <= 230), 'a given picture is not widened: ' + gv.map((sc) => sc.width));
  })();
  ok(!V.gridFrame(S.analyzeProblem('The graph of y = |x| moves to y = |x − 2| + 3. Describe the move.')).ok, 'a graph that moves is described in words: no grid');
  ok(PC.grid && PC.grid.maxCells > 0 && PC.grid.steps.length && PC.grid.tools.ineq === 'ineq', 'the grid\'s limits are in src/pictures-config.js');
  // step Q1: a table a problem gives in its words, read as it is written and drawn as a table
  {
    const t = (x) => { const T = V.tableIn(x); return T ? T.heads.map((n, i) => n + ':' + T.rows[i].join(',')).join(';') : null; };
    ok(t('Plot the points in the table x: 1, −1, −3; y: 4, 4, −2.') === 'x:1,−1,−3;y:4,4,−2', 'a table in words: names and numbers as written');
    ok(t('The table of a line shows x: 5, 6, 7 and y: 8, 17, 26. What is its slope?') === 'x:5,6,7;y:8,17,26', 'a table in words: "and" between the rows');
    ok(t('A table shows x = 3, y = 4 and x = 6, y = 16. What is the slope?') === 'x:3,6;y:4,16', 'a table in words: pairs');
    ok(t('The table shows f and g. x: 0, 1, 2; f(x): −4, −1, 2; g(x): 8, 7, 6. For what x is f(x) = g(x)?') === 'x:0,1,2;f(x):−4,−1,2;g(x):8,7,6', 'a table in words: two functions');
    ok(t('Classify the table x: 1, 2, 3; y: 1/2, 0.5, - 3') === 'x:1,2,3;y:1/2,0.5,−3', 'a table in words: a fraction, a decimal and a minus sign as written');
    ok(['Solve 2x + 3 = 7', 'x: 1, 2; y: 3, 4', 'A two-way table shows 120 members. New members: 18 come in the morning and 40 come at night.', 'The table x: 1, 2, 3; y: 4, 5', 'Each chair weighs 5 pounds and each table weighs 15 pounds.', '', null].every((x) => t(x) === null), 'no table: other words, no word "table", rows of different lengths, a table told in sentences');
    // every table in the bank and among the check-up items: only numbers the problem writes, one row length, and the picture
    // holds nothing else (no answer, no number worked out)
    let nT = 0;
    D.problems.concat(require('../data/diagnostic-items.json').items).forEach((p) => {
      const words = p.story || p.text, T = V.tableIn(words);
      if (!T) return;
      nT++;
      const sc = V.textTable(T, { width: 340 }), flat = String(words).replace(/\s+/g, '');
      ok(sc.ok && sc.width <= 340 && T.rows.every((r) => r.length === T.rows[0].length) && T.rows.every((r, i) => flat.includes(T.heads[i] + ':' + r.join(',')) || r.every((v) => flat.includes(T.heads[i] + '=' + v))), (p.id || words.slice(0, 60)) + ': the table is the problem\'s own, number for number');
      const cells = sc.shapes.filter((x) => x.type === 'text').map((x) => x.text);
      ok(JSON.stringify(cells) === JSON.stringify([].concat(...T.rows.map((r, i) => [T.heads[i]].concat(r)))), (p.id || words.slice(0, 60)) + ': the picture holds the names and the numbers, nothing else');
      if (p.storyEs || p.textEs) { const es = String(p.storyEs || p.textEs).replace(/\s+/g, ''); ok([].concat(...T.rows).every((v) => es.includes(v)), (p.id || '') + ': the Spanish words have the same numbers'); }
    });
    ok(nT >= 20, 'tables in words found in the bank and the check-up items: ' + nT);
    ok(!V.textTable(null).ok && !V.textTable({ heads: ['x'], rows: [['1', '2']] }).ok, 'no table: refused, never a throw');
  }
  // the points the student typed (review December 2026, proposal 2.2): drawn as theirs, numbers only as written
  {
    const xy = (r) => JSON.stringify(r && r.pts.map((p) => ({ x: p.x, y: p.y })));
    const Fp = frameOf('Plot the points in the table x: 1, −1, −3; y: 4, 4, −2.');
    const r = V.gridTyped(Fp, '(1, 4), (-1, 4), (−3, 2)');
    ok(r && r.ok && xy(r) === '[{"x":1,"y":4},{"x":-1,"y":4},{"x":-3,"y":2}]' && r.off === 0, 'typed points are read as written, with - or − signs: ' + JSON.stringify(r));
    ok(xy(V.gridTyped(Fp, '(7/2, 2.5) and (0, -1/2)')) === '[{"x":3.5,"y":2.5},{"x":0,"y":-0.5}]', 'a fraction or a decimal as written is a place on the grid');
    ok(xy(V.gridTyped(Fp, '(2 + 1, 4), (1, 4)')) === '[{"x":1,"y":4}]', 'a point with arithmetic in it is passed over, never worked out');
    ok(V.gridTyped(Fp, '(a, 3)') === null && V.gridTyped(Fp, '(3*2, 1)') === null && V.gridTyped(Fp, '') === null && V.gridTyped(Fp, 'y = 2x − 1') === null, 'a letter, a product, an empty line or an equation draws nothing');
    ok(V.gridTyped(Fp, '(1, 4), (1, 4)').pts.length === 1, 'the same point twice is drawn once');
    ok(V.gridTyped(Fp, '(40, 1), (1, 1)').off === 1, 'a point outside the window is counted as off the picture');
    const many = Array.from({ length: 30 }, (_, i) => '(' + (i % 10) + ', ' + Math.floor(i / 10) + ')').join(', ');
    ok(V.gridTyped(Fp, many).pts.length === PC.grid.typedMax, 'at most typedMax typed points (from the config)');
    // a number line for an inequality, a line and a boundary are never drawn from the typed words (that would graph them)
    ok(V.gridTyped(frameOf('Graph x + 5 > 18 on a number line.'), 'x > 13') === null && V.gridTyped(frameOf('Graph x + 5 > 18 on a number line.'), '13') === null, 'an inequality\'s number line draws nothing typed');
    ok(V.gridTyped(F0, 'y = 2x + 1') === null && V.gridTyped(Fi, 'y ≤ −(1/3)x + 3') === null, 'a typed line or boundary is never graphed for the student');
    ok(xy(V.gridTyped(F0, 'through (0, 1) and (1, 3)')) === '[{"x":0,"y":1},{"x":1,"y":3}]', 'the typed points of a line are drawn as points only');
    const Fm = frameOf('Plot −2 and 3 on a number line.');
    ok(Fm.ok && Fm.dim === 1 && xy(V.gridTyped(Fm, '−2, 3')) === '[{"x":-2,"y":0},{"x":3,"y":0}]' && V.gridTyped(Fm, '−2, 1 + 2') === null, 'a number line of points: a list of numbers as written, nothing with arithmetic');
    // the scene: outlined diamonds and words, no line, nothing new besides what was typed; the leak guard strips them
    const plain = V.gridScene(Fp, V.gridView(), { width: 320 });
    const sc = V.gridScene(Fp, V.gridView(), { width: 320, typed: { line: 2, pts: r.pts, off: 0 } });
    const added = sc.shapes.length - plain.shapes.length;
    ok(sc.shapes.filter((x) => x.cls === 'gd-typed').length === 3 && sc.shapes.filter((x) => x.cls === 'gd-typed-label').length === 3 && added === 6, 'three typed points: three diamonds and three labels, nothing else drawn (' + added + ')');
    ok(sc.text.some((x) => x.key === 'gd-typed' && x.params.n === '2' && x.params.list === '(1, 4), (−1, 4), (−3, 2)'), 'the words name line 2 and its points');
    ['en', 'es'].forEach((lang) => guardWords(sc, lang).forEach((w) => ok(!/\(\s*−?\d/.test(w), `${lang}: the guard reads the typed words with the points taken out: "${w}"`)));
    const svg = V.draw(sc, fakeDoc(), say('es'));
    ok(/Puntos que escribiste en la línea 2: \(1, 4\)/.test(svg.getAttribute('aria-label')), 'the Spanish label says the points are the student\'s');
    const vm = V.gridToggle(Fp, V.gridView(), { x: 1, y: 4 }).view;
    const both = V.gridScene(Fp, vm, { width: 320, typed: { line: 2, pts: r.pts, off: 0 } });
    ok(both.shapes.filter((x) => x.cls === 'gd-typed-label').length === 2, 'a typed point under a placed dot is not labeled twice');
    const off = V.gridScene(Fp, V.gridView(), { width: 320, typed: { line: 1, pts: [{ x: 40, y: 1 }], off: 1 } });
    ok(!off.shapes.some((x) => x.cls === 'gd-typed') && off.text.some((x) => x.key === 'gd-typed-off'), 'a point off the window is not drawn and the words say so');
    const edge = V.gridScene(Fp, V.gridView(), { width: 320, typed: { line: 1, pts: [{ x: Fp.xmax, y: 1 }], off: 0 } });
    const edgeLab = edge.shapes.find((x) => x.cls === 'gd-typed-label');
    ok(edgeLab && edgeLab.anchor === 'end' && edgeLab.x < edge.plot.x0 + edge.plot.w, 'a typed point at the right edge has its label to the left, inside the picture: ' + JSON.stringify(edgeLab));
    const nl = V.gridScene(Fm, V.gridView(), { width: 320, typed: { line: 1, pts: [{ x: -2, y: 0 }, { x: 3, y: 0 }], off: 0 } });
    ok(nl.shapes.filter((x) => x.cls === 'gd-typed').length === 2 && nl.text.some((x) => x.key === 'gd-typed-nums' && x.params.list === '−2, 3'), 'a number line draws the typed numbers as diamonds, in words too');
    const asw = V.gridTyped(Fp, '(7/2, -1/2)'), aswSc = V.gridScene(Fp, V.gridView(), { width: 320, typed: { line: 1, pts: asw.pts, off: 0 } });
    ok(aswSc.shapes.some((x) => x.cls === 'gd-typed-label' && x.text === '(7/2, −1/2)') && aswSc.text.some((x) => x.key === 'gd-typed' && x.params.list === '(7/2, −1/2)'), 'the numbers are shown as the student wrote them (7/2 stays 7/2, never worked out to 3.5)');
    const aswN = V.gridTyped(frameOf('Plot −7/2 on a number line.'), '-7/2');
    ok(aswN && aswN.pts[0].x === -3.5 && aswN.pts[0].xs === '−7/2', 'a number line keeps "−7/2" as written for its words');
    ['gd-typed', 'gd-typed-nums', 'gd-typed-off', 'gd-typed-note', 'gd-typed-note-line'].forEach((k) => ok(T.en[k] && T.es[k], `${k} in both languages`));
    // every bank graph problem with a grid: each line of its solution and its sample typed in, drawn as the student's
    // own; the words, with the typed points taken out, pass the leak guard in both languages, and no shape but the
    // diamonds and their labels is added
    let typedLines = 0;
    D.problems.forEach((p) => {
      const P = S.analyzeProblem(p.target || p.text);
      if (!(P && P.ok && P.kind === 'graph')) return;
      const F = V.gridFrame(P);
      if (!F.ok) return;
      const base = V.gridScene(F, V.gridView(), { width: 320 });
      (p.solution || []).concat(p.sample || []).forEach((line, i) => {
        const tr = V.gridTyped(F, line);
        if (!tr) return;
        typedLines++;
        const tsc = V.gridScene(F, V.gridView(), { width: 320, typed: { line: i + 1, pts: tr.pts, off: tr.off } });
        ok(tsc.shapes.length - base.shapes.length === tsc.shapes.filter((x) => x.cls === 'gd-typed' || x.cls === 'gd-typed-label').length, `${p.id}: typed "${line}" adds only diamonds and labels`);
        ['en', 'es'].forEach((lang) => guardWords(tsc, lang).forEach((w) => { const leak = S.leakCheck(w, P, p.story ? { model: p.target } : undefined); ok(!leak, `${p.id} typed (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); }));
      });
    });
    ok(typedLines > 100, `bank lines drawn as typed points: ${typedLines}`);
  }
  V.gridTextKeys.forEach((k) => ok(V.textKeys.includes(k), `${k} is listed with the text keys`));
  console.log(`  grid: ${grid.problems} graph problems (${grid.frames} with a grid, ${grid.scripted} written by keyboard: ${grid.finished} finished in English, ${grid.finishedEs} in Spanish; ${grid.notReached.length} not reached: ${grid.notReached.join(", ")}; ${(grid.engineShort || []).length} curves whose own full answer the engine does not finish yet: ${(grid.engineShort || []).join(', ')}), ${grid.given} given pictures, ${grid.givenWords} words through the leak guard`);
}

// ---------------------------------------------------------------------------- the "same pan vs both pans" balance (Algebra 1 plan, Part 2, item 4)
// The contrast scene: the three modes on the owner's lines and Dulce's line, refusals with a reason, a leak scan of every
// word in both languages (no kind total, no solution, never the next line), the tip direction from the written terms
// alone, draw() with the stand-in DOM (one frame per step, each role img), the config switches, and "What's next?"
// level 3's choice with its fallback.
{
  const DULCE = 'Solve 3x + 5x + 4 = 20', BOTH = 'Solve 4x + 10 = 2x + 16';
  const sceneOf = (vis, opts) => V.scene(Object.assign({ model: 'contrast' }, vis), opts || { width: 520 });
  const frameWords = (sc, lang) => sc.frames.map((f) => V.words(f, say(lang)));
  ok(V.models.includes('contrast') && V.contrastModes.join() === 'same-pan,both-pans,one-pan', 'contrast is a listed model with three modes');
  // 1. scene data for the three modes
  const same = sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' });
  ok(same.ok && same.frames.length === 2 && same.frames[0].kind === 'before' && same.frames[1].mode === 'same-pan' && same.frames[1].tilt === 0 && same.frames[0].tilt === 0,
    `same-pan on Dulce's problem: two frames, both level (${same.ok ? same.frames.map((f) => f.kind + ':' + f.tilt) : same.reason})`);
  ok(same.ok && frameWords(same, 'en').join(' | ') === 'Before. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level. | After. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level. Together in one ring: 3x, 5x.',
    'same-pan: the words of each frame, the ring named with the chips themselves: ' + (same.ok && frameWords(same, 'en').join(' | ')));
  ok(same.ok && same.labels.join() === '3x,5x,4,20' && same.text.some((t) => t.key === 'vz-contrast-same-pan'), 'same-pan: the labels are the written terms and the sentence is the same-pan one');
  const both = sceneOf({ mode: 'both-pans', line: '4x + 10 = 2x + 16' });
  ok(both.ok && both.frames[1].tilt === 0 && frameWords(both, 'en')[1] === 'After. On the left pan: 4x, 10. On the right pan: 16. Taken off each pan: 2x. The pans are level.',
    'both-pans on 4x + 10 = 2x + 16: the 2x leaves each pan, level: ' + (both.ok && frameWords(both, 'en')[1]));
  const both2 = sceneOf({ mode: 'both-pans', line: '3x + 5x + 4 = 20' });
  ok(both2.ok && frameWords(both2, 'en')[1] === 'After. On the left pan: 3x, 5x. On the right pan: 20. Taken off each pan: 4. The pans are level.', 'both-pans on Dulce\'s problem: the 4 leaves each pan: ' + (both2.ok && frameWords(both2, 'en')[1]));
  const one = sceneOf({ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '2x + 4 = 20' });
  ok(one.ok && one.frames[1].tilt === 1 && frameWords(one, 'en')[1] === 'After. On the left pan: 2x, 4. On the right pan: 20. The left pan went up: it lost some weight.',
    'one-pan on Dulce\'s line: her line on the pans, the left pan up: ' + (one.ok ? frameWords(one, 'en')[1] + ' tilt ' + one.frames[1].tilt : one.reason));
  const one2 = sceneOf({ mode: 'one-pan', line: '4x + 10 = 2x + 16', after: '4x + 10 = 16' });
  ok(one2.ok && one2.frames[1].tilt === -1 && one2.text.some((t) => t.key === 'vz-contrast-up-right'), 'one-pan: the right pan lost the 2x, so it goes up');
  const coach = sceneOf({ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '2x + 4 = 20', also: 'same-pan' });
  ok(coach.ok && coach.frames.length === 3 && coach.frames.map((f) => f.caption).join() === 'vz-contrast-before,vz-contrast-after-one-pan,vz-contrast-after-same-pan' && coach.frames[1].tilt === 1 && coach.frames[2].tilt === 0 &&
    coach.modes.join() === 'one-pan,same-pan', `the coach box scene: before, her line (tips), the same pan (level) (${coach.ok ? coach.frames.map((f) => f.caption + ':' + f.tilt) : coach.reason})`);
  ok(frameWords(coach, 'es').join(' | ') === 'Antes. En el platillo izquierdo: 3x, 5x, 4. En el platillo derecho: 20. Los platillos están nivelados. | Después: un solo platillo. En el platillo izquierdo: 2x, 4. En el platillo derecho: 20. El platillo izquierdo subió: perdió peso. | Después: el mismo platillo. En el platillo izquierdo: 3x, 5x, 4. En el platillo derecho: 20. Los platillos están nivelados. Juntos en un anillo: 3x, 5x.',
    'the coach box scene in Spanish: ' + frameWords(coach, 'es').join(' | '));
  [same, both, both2, one, one2, coach].forEach((sc) => {
    ok(JSON.stringify(JSON.parse(JSON.stringify(sc))) === JSON.stringify(sc), 'contrast: the scene is plain data');
    ok(sc.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]), 'contrast: every text key is listed and in both languages (' + sc.text.map((t) => t.key) + ')');
    ok(!/solution|answer|"set"|points/.test(JSON.stringify(sc)), 'contrast: no solution in the data');
    ok(sc.frames.every((f) => f.width >= 160 && f.height > 40 && f.height < 300) && sc.width <= 520 && sc.height < 600, `contrast: a sensible size (${sc.width} × ${sc.height})`);
  });
  // 2. refusals, each with a reason as data
  [[{ mode: 'same-pan', line: '6x − 5 = 4x + 7' }, 'negative'], [{ mode: 'both-pans', line: '2x + 10 = 4' }, 'solution'], [{ mode: 'same-pan', line: '3x + 5x + 4' }, 'shape'],
    [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '8x + 4 = 16' }, 'both-changed'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '3x + 5x + 4 = 20' }, 'no-change'],
    [{ mode: 'one-pan', line: 'x + 3 = 5', after: 'x + 3 + 2 = 5' }, 'gained'], [{ mode: 'one-pan', line: 'x + 3 = 5', after: 'x + 9 = 5' }, 'gained'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '3x + 5x + 4 = 21' }, 'gained'], [{ mode: 'same-pan', line: '4x + 10 = 2x + 16' }, 'no-likes'], [{ mode: 'both-pans', line: '3x = 12' }, 'shape'],
    [{ mode: 'same-pan', line: '2(x + 1) + 3 = 9' }, 'shape'], [{ mode: 'same-pan', line: 'x + x = 0' }, 'negative'], [{ mode: 'same-pan', line: '2x + 3x = 5x' }, 'solution'], [{ mode: 'same-pan', line: 'x + 1 < 3 + x' }, 'shape'],
    [{ mode: 'sideways', line: '3x + 5x + 4 = 20' }, 'shape'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20' }, 'shape'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '2x − 4 = 20' }, 'negative'],
    [{ mode: 'same-pan', line: 'a + b + c + d + e + f + g + h + a = 1' }, 'shape'], [{ mode: 'same-pan', line: 'x + x + x + x + x + x + x + x + x = 18' }, 'too-many']].forEach(([vis, why]) => {
    const sc = sceneOf(vis);
    ok(!sc.ok && sc.reason === why && sc.text && T.en[sc.text[0].key] && T.es[sc.text[0].key], `contrast ${JSON.stringify(vis)}: refused with "${why}" (${sc.ok ? 'drew it' : sc.reason}; words: ${sc.text && sc.text[0].key})`);
  });
  ok(sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 100 }).reason === 'too-narrow', 'contrast: too narrow is refused');
  // 3. the leak scan, English and Spanish: every word, label, caption and text alternative through the guard against
  // the student's problem; never a kind's total, the solution or the next line of the recommended move
  [[DULCE, [same, both2, one, coach], '8x + 4 = 20'], [BOTH, [both, one2], '2x + 10 = 16']].forEach(([prob, scenes, nextLine]) => {
    const P = S.analyzeProblem(prob), pl = ST.plan(P, null, {}), answers = String(P.answerText).split(/\s+or\s+/).map(noSpace);
    const totals = [];
    S.terms(P.body).sides.forEach((s) => s.likes.forEach((lk) => { if (lk.termIds.length > 1) totals.push(S.fmtNum ? String(lk.total.n) + (lk.like === '1' ? '' : lk.like) : ''); }));
    ok(pl.ok && noSpace(nextLine).length > 3, `${prob}: the recommended move is ${pl.move}`);
    scenes.forEach((sc) => {
      ['en', 'es'].forEach((lang) => {
        const all = leakWords(sc, lang), guard = guardWords(sc, lang), doc = V.draw(sc, fakeDoc(), say(lang)), aria = [];
        walk(doc, (e) => { if (e.attrs['aria-label']) aria.push(e.attrs['aria-label']); if (e.tagName === 'text') aria.push(e.text); });
        guard.forEach((w) => { leakChecks++; const leak = S.leakCheck(w, P); ok(!leak, `contrast ${sc.mode} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); });
        const everything = all.concat(aria).join(' ');
        totals.forEach((tot) => ok(!new RegExp('(^|[^0-9a-z])' + esc(tot) + '($|[^0-9a-z])', 'i').test(everything), `contrast ${sc.mode} (${lang}): the kind total ${tot} appears: ${everything}`));
        ok(!answers.some((a) => everything.split(/[,.:;|]\s*/).map(noSpace).includes(a)), `contrast ${sc.mode} (${lang}): the solution appears: ${everything}`);
        ok(!all.concat(aria).some((w) => holdsLine(w, noSpace(nextLine))), `contrast ${sc.mode} (${lang}): the next line ${nextLine} appears: ${everything}`);
        sc.labels.forEach((l) => ok(!answers.includes(noSpace(l)) && noSpace(l) !== noSpace(nextLine), `contrast ${sc.mode}: the label ${l} is the answer or the next line`));
      });
    });
  });
  ok(!/8x/.test(leakWords(coach, 'en').concat(leakWords(coach, 'es')).join(' ')), 'the coach box scene never says 8x');
  // 4. the tip direction comes from the written terms alone (the solutions would point the other way)
  ok(JSON.stringify(V.contrastChanged('3x + 5x + 4 = 20', '2x + 4 = 20')) === '{"left":true,"right":false}' && JSON.stringify(V.contrastChanged('4x + 10 = 2x + 16', '4x + 10 = 16')) === '{"left":false,"right":true}' &&
    JSON.stringify(V.contrastChanged('4x + 10 = 2x + 16', '2x + 10 = 16')) === '{"left":true,"right":true}' && V.contrastChanged('3x + 5x + 4', '2x + 4') === null, 'contrastChanged: which pans changed, by the terms');
  // 3x + 5x + 4 = 20 solves to 2 and 2x + 4 = 20 to 8 (bigger), yet the left pan went up; 4x + 10 = 2x + 16 solves to 3 and
  // 4x + 10 = 16 to 1.5 (smaller), and the right pan went up: the direction is the changed pan's, not the solution's
  ok(one.frames[1].tilt === 1 && one2.frames[1].tilt === -1, 'the tip follows the pan that changed, whichever way the solutions move');
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'visuals.js'), 'utf8');
    const fn = src.slice(src.indexOf('function contrastChanged('), src.indexOf('function copyItems('));
    ok(fn.length > 50 && !/analyzeProblem|check\(|set\.|points|solve/i.test(fn), 'contrastChanged reads S.terms only, never a solution');
  }
  // 5. draw() with the stand-in DOM: one outer group, a role img frame per step with its own words, captions hidden
  // from the reader (its words begin with them), the ring and the crossed chips as shapes, nothing but SVG
  const drawn2 = V.draw(coach, fakeDoc(), say('en'));
  const frames = []; walk(drawn2, (e) => { if (e.tagName === 'svg' && e !== drawn2) frames.push(e); });
  ok(drawn2.tagName === 'svg' && drawn2.attrs.role === 'group' && drawn2.attrs['aria-label'] === 'A balance scale, before and after.' && drawn2.attrs['data-model'] === 'contrast' && drawn2.attrs['data-mode'] === 'one-pan', 'draw: the outer SVG is a labelled group');
  ok(frames.length === 3 && frames.every((f, i) => f.attrs.role === 'img' && f.attrs['aria-label'] === V.words(coach.frames[i], say('en')) && f.attrs['data-tilt'] === String(coach.frames[i].tilt)), `draw: three role img frames with their own words (${frames.map((f) => f.attrs.role + ':' + f.attrs['data-tilt'])})`);
  const caps = drawn2.children.filter((c) => c.tagName === 'text');
  ok(caps.length === 3 && caps.map((c) => c.text).join('|') === 'Before|After: one pan only|After: same pan' && caps.every((c) => c.attrs['aria-hidden'] === 'true'), `draw: the captions are text, hidden from the reader (${caps.map((c) => c.text)})`);
  ok(count(drawn2, (e) => hasClass(e, 'vz-ring')) === 1 && count(frames[2], (e) => hasClass(e, 'vz-ring')) === 1 && count(frames[2], (e) => hasClass(e, 'vz-chip--ring')) === 2, 'draw: one ring around the two ringed chips, in the same-pan frame only');
  const drawnBoth = V.draw(both, fakeDoc(), say('en'));
  ok(count(drawnBoth, (e) => hasClass(e, 'vz-chip--gone')) === 2 && count(drawnBoth, (e) => hasClass(e, 'vz-chip__cross')) === 2 && count(drawnBoth, (e) => e.tagName === 'svg') === 3, 'draw (both pans): the removed chip is crossed out on each pan');
  const texts2 = []; walk(drawn2, (e) => { if (e.tagName === 'text' && !caps.includes(e)) texts2.push(e.text); });
  ok(texts2.every((tx) => coach.labels.includes(tx)), `draw: every drawn text is a listed label (${texts2})`);
  ok(V.texts(coach, say('en')).filter((w) => w === '3x').length === 2 && V.texts(coach, say('en')).filter((w) => w === '20').length === 3, 'texts(): the chips of every frame are in the list the guard reads');
  // 6. the config: the switches live in src/pictures-config.js, and overrides work
  const CC = PC.visuals.contrast;
  ok(CC && CC.autoShowPerVisit === 2 && CC.positiveOnly === true && CC.minFrame > 0 && CC.gap >= 0 && CC.examples['lin-combine-first'] === DULCE && CC.examples['lin-vars-both-sides'] === BOTH && JSON.stringify(PC.visuals.byMistake['inverse-inside-side']) === '["contrast"]',
    'the contrast switches are in src/pictures-config.js, and inverse-inside-side maps to it');
  ok(sceneOf({ mode: 'same-pan', line: '6x − 5 = 4x + 7' }).reason === 'negative' && sceneOf({ mode: 'same-pan', line: '6x − 5x + 1 = 4' }, { width: 520, config: { visuals: { contrast: { positiveOnly: false } } } }).ok, 'config: positiveOnly off lets a minus through');
  ok(sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 324 }).cols === 1 && sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 520 }).cols === 2 &&
    sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 520, config: { visuals: { contrast: { minFrame: 600 } } } }).cols === 1 && sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 340, config: { visuals: { contrast: { minFrame: 150 } } } }).cols === 2,
    'config: the frames sit side by side when the width allows minFrame, else stacked');
  // the node panels' examples draw in both modes and pass the guard against their own problem (the page's vzSafe)
  Object.keys(CC.examples).forEach((id) => {
    const P = S.analyzeProblem(CC.examples[id]);
    // (the both-sides example has no like terms on one pan, so its panel shows the both-pans mode alone)
    const modes = ['same-pan', 'both-pans'].filter((mode) => {
      const sc = sceneOf({ mode, line: P.body }, { width: 324 });
      if (sc.ok) ['en', 'es'].forEach((lang) => guardWords(sc, lang).forEach((w) => { const leak = S.leakCheck(w, P); ok(!leak, `${id} ${mode} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); }));
      return sc.ok;
    });
    ok(modes.includes('both-pans') && (id !== 'lin-combine-first' || modes.includes('same-pan')), `${id}: the example draws (${modes})`);
  });
  // 7. "What's next?" level 3: the contrast for combining or undoing on a plain equation, the balance when it refuses
  const v1 = ST.visual(ST.plan(S.analyzeProblem(DULCE), null, {})), v2 = ST.visual(ST.plan(S.analyzeProblem(BOTH), null, {})), v3 = ST.visual(ST.plan(S.analyzeProblem('Solve 2x + 10 = 4'), null, {}));
  ok(v1 && v1.model === 'contrast' && v1.mode === 'same-pan' && v1.fallback === 'balance' && v2 && v2.model === 'contrast' && v2.mode === 'both-pans' && v2.fallback === 'balance', `level 3: contrast same-pan for combining, both-pans for undoing (${JSON.stringify([v1, v2])})`);
  ok(ST.visual(ST.plan(S.analyzeProblem('Simplify 3x + 5x + 4'), null, {})).model === 'termGroups' && ST.visual(ST.plan(S.analyzeProblem('Solve x + 1 < 3'), null, {})).model === 'balance', 'level 3: an expression keeps term groups, an inequality the balance');
  const fb = V.scene({ model: v3.model, mode: v3.mode, line: v3.line, focus: v3.focus }, { width: 324 });
  ok(v3 && v3.model === 'contrast' && !fb.ok && fb.reason === 'solution' && V.scene({ model: v3.fallback, line: v3.line, focus: v3.focus }, { width: 324 }).ok, 'level 3 on 2x + 10 = 4: the contrast refuses (its solution is not positive) and the balance fallback draws');
  // every level-3 pick of the bank with the page's rule (the pick, then its fallback), through the guard in both languages
  let picks = 0, viaContrast = 0, viaFallback = 0;
  D.problems.forEach((p) => {
    const text = p.target || p.text, word = !!p.story, P = S.analyzeProblem(text);
    if (!P.ok) return;
    const sol = p.solution;
    for (let i = 0; i <= sol.length; i++) {
      const pl = ST.plan(P, i ? sol[i - 1] : null, { word, lines: sol.slice(0, i) });
      if (!pl.ok) continue;
      const vis = ST.visual(pl);
      if (!vis || vis.model !== 'contrast') continue;
      picks++;
      let sc = V.scene({ model: 'contrast', mode: vis.mode, line: vis.line, focus: vis.focus, problem: P }, {});
      if (sc.ok) viaContrast++; else { sc = V.scene({ model: vis.fallback, line: vis.line, focus: vis.focus, problem: P }, {}); if (sc.ok) viaFallback++; }
      if (!sc.ok) continue;
      const next = i < sol.length ? noSpace(sol[i]) : null, answers = P.answerText ? String(P.answerText).split(/\s+or\s+/).map(noSpace) : [];
      sc.labels.forEach((l) => ok(!answers.some((a) => a && a === noSpace(l)) && !(next && next.length > 3 && noSpace(l) === next), `${p.id} level 3 ${sc.model}: the label "${l}" is the answer or the next line`));
      ['en', 'es'].forEach((lang) => {
        guardWords(sc, lang).forEach((w) => { leakChecks++; const leak = S.leakCheck(w, P, word ? { model: p.target } : undefined); ok(!leak, `${p.id} level 3 ${sc.model} "${vis.line}" (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); });
        leakWords(sc, lang).forEach((w) => ok(!(next && holdsLine(w, next) && !holdsLine(vis.line, next)), `${p.id} level 3 ${sc.model} (${lang}): "${w}" holds the next line`));
      });
    }
  });
  ok(picks > 50 && viaContrast > 10 && viaFallback > 10, `level 3 over the bank: ${picks} contrast picks, ${viaContrast} drawn as the contrast, ${viaFallback} as the balance fallback`);
  console.log(`  contrast: ${picks} level-3 picks over the bank, ${viaContrast} drawn as the contrast, ${viaFallback} as the balance fallback`);
}

// ---------------------------------------------------------------------------- data plots (Part 4, item 13)
// Every bank problem that names a plot: the scene before the work is done never marks an answer (a plot that would show
// the value asked waits: the owner's decision on the December 2026 review's items 9 and 10, `visuals.dataWaits`; a dot
// plot stands in for a box plot or histogram only when it shows nothing asked), every word and label goes through the
// leak guard in both languages, a scatter plot has no line of fit and no r, and after the work is done the named plot
// draws. Every data problem: the coach box's and "What's next?"'s picture of its data waits the same way. Plain data,
// drawn with the stand-in DOM.
let dataPlots = 0, dataHeld = 0, dataShown = 0;
const walkShapes = (list) => (list || []).reduce((out, x) => out.concat([x], walkShapes(x.shapes)), []);
{
  // the owner's rule, written here apart from the config: what each plot shows at a glance
  const OWNER = { dot: ['median', 'q1', 'q3', 'iqr', 'min', 'max', 'range'], scatter: ['r', 'association'], histogram: ['count'], box: ['min', 'q1', 'median', 'q3', 'max', 'iqr', 'range'] };
  const W = PC.visuals.dataWaits;
  ok(W && Object.keys(OWNER).every((k) => Array.isArray(W[k]) && OWNER[k].every((a) => W[k].includes(a))), `visuals.dataWaits in src/pictures-config.js holds the owner's rule (${JSON.stringify(W)})`);
  ok(W && ['mean', 's', 'sigma', 'sd'].every((a) => !W.dot.includes(a)), 'a dot plot still shows on a mean or standard deviation problem (it gives neither)');
  const waitsFor = (P, plot) => (W[plot] || []).some((a) => P.data.asks.includes(a));
  const seen = {};
  ['dot', 'histogram', 'box', 'scatter'].forEach((k) => ok(T.en['dp-wait-' + k] && T.es['dp-wait-' + k], `dp-wait-${k} in both languages`));
  D.problems.forEach((p) => {
    const text = p.target || p.text, P = S.analyzeProblem(text);
    if (!P.ok || P.kind !== 'data') return;
    // the pictures of the data the coach box and "What's next?" draw (a dot plot of the list, the table and grid of the
    // points): before the work is done they wait when they would show a value asked, read from the problem on the sheet
    // or from the problem as read before a Check; a worked example's own problem is not held; once done they draw
    const pic = P.data.pairs ? { model: 'tableGraph', plot: 'scatter', line: P.data.pairs.map((q) => '(' + q[0] + ', ' + q[1] + ')').join(', ') } : { model: 'dataPlot', plot: 'dot', line: P.data.values.join(', ') };
    const held = waitsFor(P, pic.plot);
    const b1 = V.scene({ model: pic.model, line: pic.line, problem: P }, {}), b2 = V.scene({ model: pic.model, line: pic.line }, { asks: P }), b3 = V.first([pic.model], pic.line, { problem: P });
    const a1 = V.scene({ model: pic.model, line: pic.line, problem: P }, { done: true }), ex = V.scene({ model: pic.model, line: pic.line, problem: P }, { example: true });
    if (held) {
      dataHeld++;
      ok(!b1.ok && b1.reason === 'waits' && !b2.ok && b2.reason === 'waits' && b3 === null, `${p.id} (${P.data.asks}): the ${pic.model} picture waits before the work is done (${b1.reason}, ${b2.reason})`);
      ok(a1.reason !== 'waits' && ex.reason !== 'waits', `${p.id}: the ${pic.model} picture is not held once done, or for a worked example (${a1.reason}, ${ex.reason})`);
    } else {
      dataShown++;
      ok(b1.reason !== 'waits' && b2.reason !== 'waits', `${p.id} (${P.data.asks}): the ${pic.model} picture shows nothing asked, so it does not wait`);
    }
    // "What's next?" level 3: the dot plot the plan names waits the same way (the page passes the problem as read)
    const vis = ST.visual(ST.plan(P, null, { word: !!p.story }));
    if (vis && vis.model === 'dataPlot') {
      const sc3 = V.scene({ model: vis.model, line: vis.line, focus: vis.focus, problem: null }, { asks: P });
      ok(waitsFor(P, 'dot') ? !sc3.ok && sc3.reason === 'waits' : sc3.reason !== 'waits', `${p.id}: level 3's dot plot ${waitsFor(P, 'dot') ? 'waits' : 'does not wait'} (${sc3.reason})`);
    }
    if (!P.data.plot) return;
    dataPlots++; seen[P.data.plot] = (seen[P.data.plot] || 0) + 1;
    const sc = V.dataScene(P, {});
    const waits = waitsFor(P, P.data.plot), standIn = waits && P.data.plot !== 'dot' && P.data.plot !== 'scatter' && !waitsFor(P, 'dot');
    if (waits && !standIn) {
      ok(sc && !sc.ok && sc.reason === 'waits' && sc.later === P.data.plot && sc.plot === P.data.plot, `${p.id}: the ${P.data.plot} plot waits and nothing stands in (${sc && sc.reason}, later ${sc && sc.later})`);
    } else if (ok(sc && sc.ok, `${p.id}: the ${P.data.plot} plot draws (${sc && sc.reason})`)) {
      ok(standIn ? sc.later === P.data.plot && sc.model === 'dataPlot' : !sc.later, `${p.id}: the ${P.data.plot} plot ${standIn ? 'waits (a dot plot stands in)' : 'draws at once'} (${sc.model}, later ${sc.later})`);
      ok(!walkShapes(sc.shapes).some((x) => x.cls === 'vz-line' || x.cls === 'vz-curve'), `${p.id}: no line of fit or curve in the plot`);
      ['en', 'es'].forEach((lang) => {
        guardWords(sc, lang).forEach((w) => { leakChecks++; const leak = S.leakCheck(w, P, p.story ? { model: p.target } : undefined); ok(!leak, `${p.id} ${sc.model} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); });
        if (P.data.plot === 'scatter') ok(!leakWords(sc, lang).some((w) => /\br\b|positive|negative|positiva|negativa|strong|weak|fuerte|d[eé]bil/i.test(w)), `${p.id} (${lang}): the scatter plot's words name no r, direction or strength`);
        ok(sc.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]) && !!T.en[sc.caption] && !!T.es[sc.caption], `${p.id}: every text key and the caption in both languages`);
      });
      const svg = V.draw(sc, fakeDoc(), say('en'));
      ok(svg && svg.getAttribute('role') === 'img' && (svg.getAttribute('aria-label') || '').length > 10, `${p.id}: drawn as an <svg role="img"> with its words as the label`);
    }
    const after = V.dataScene(P, { done: true });
    ok(after && after.ok && !after.later && after.model === { dot: 'dataPlot', histogram: 'histogram', box: 'boxPlot', scatter: 'scatter' }[P.data.plot], `${p.id}: once the work is done the ${P.data.plot} plot itself draws (${after && after.model})`);
    if (after && after.ok) {
      ok(!walkShapes(after.shapes).some((x) => x.cls === 'vz-line' || x.cls === 'vz-curve'), `${p.id}: no line of fit or curve in the plot once done`);
      ok(after.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]) && !!T.en[after.caption] && !!T.es[after.caption], `${p.id}: every text key and the caption in both languages, once done`);
      const svg2 = V.draw(after, fakeDoc(), say('es'));
      ok(svg2 && svg2.getAttribute('role') === 'img', `${p.id}: drawn once done`);
    }
  });
  ok(['dot', 'histogram', 'box', 'scatter'].every((k) => seen[k] > 0), `the bank names every plot (${JSON.stringify(seen)})`);
  ok(dataHeld > 20 && dataShown > 5, `data pictures over the bank: ${dataHeld} wait, ${dataShown} show`);
  // hand cases: a Find r with a scatter plot, a median with a dot plot (and in Spanish), a mean with a dot plot
  const R = S.analyzeProblem('Make a scatter plot of (1, 2), (2, 4), (3, 5), (4, 9). Find the correlation coefficient r.');
  const r0 = V.dataScene(R, {}), r1 = V.dataScene(R, { done: true });
  ok(!r0.ok && r0.reason === 'waits' && r0.later === 'scatter' && r1.ok && r1.model === 'scatter', `a "Find r" scatter plot waits, then draws (${r0.reason}, ${r1.model})`);
  ['Make a dot plot of 3, 8, 5, 10, 2. Find the median.', 'Haz un diagrama de puntos de 3, 8, 5, 10, 2. Halla la mediana.', 'Make a dot plot of 3, 8, 5, 10, 2, 7. Find the five-number summary.'].forEach((q) => {
    const M = S.analyzeProblem(q), m0 = V.dataScene(M, {}), m1 = V.dataScene(M, { done: true });
    ok(M.ok && !m0.ok && m0.reason === 'waits' && m0.later === 'dot' && m1.ok && m1.model === 'dataPlot', `"${q}": the dot plot waits, then draws (${m0 && m0.reason}, ${m1 && m1.model})`);
  });
  const A = S.analyzeProblem('Make a dot plot of 3, 8, 5, 10, 2. Find the mean.'), a0 = V.dataScene(A, {});
  ok(a0 && a0.ok && a0.model === 'dataPlot' && !a0.later, 'a dot plot on a mean problem draws at once, as before');
  ok(V.scene({ model: 'dataPlot', line: '3, 8, 5, 10, 2', problem: A }, {}).ok, 'the coach box\'s dot plot on a mean problem draws at once');
  // the config decides: empty lists let every plot draw at once
  const open = { config: { visuals: { dataWaits: { dot: [], scatter: [], histogram: [], box: [] } } } };
  ok(V.dataScene(R, open).ok && V.dataScene(S.analyzeProblem('Make a dot plot of 3, 8, 5, 10, 2. Find the median.'), open).ok, 'config: empty dataWaits lists draw every plot at once');
  // a problem that names no plot gets none; a narrow panel and a list over the limit are refused with a reason
  ok(V.dataScene(S.analyzeProblem('Find the median of 3, 8, 5, 10, 2.'), {}) === null, 'a data problem that names no plot: no scene');
  const narrow = V.dataScene(S.analyzeProblem('Make a dot plot of 2, 3, 3, 5, 6. Find the mode.'), { width: 100 });
  ok(narrow && !narrow.ok && narrow.reason === 'too-narrow', 'a panel too narrow for the plot is refused with a reason');
  const box = V.dataScene(S.analyzeProblem('Make a box plot of 4, 7, 9, 12, 15, 18, 21, 24, 30. Find the mean.'), {});
  ok(box && box.ok && box.model === 'boxPlot' && !box.later, 'a box plot whose box shows no asked value (the mean) draws at once');
  ok(PC.visuals.dataPlots && PC.visuals.dataPlots.maxValues > 0 && PC.visuals.dataPlots.histogram.maxBins > 0, 'the data plots\' limits are in src/pictures-config.js');
  console.log(`  data pictures that wait until the work checks out: ${dataHeld} bank problems (${dataShown} show at once)`);
}

// ---------------------------------------------------------------------------- worked examples' own pictures (feel review 2.4)
// exampleModels puts the area model first for a line with parentheses and the tape first for ax + b = c; plotExample
// draws a plotting example's own last line on a grid, with "right / left" and "up / down" arrows from (0, 0), and never
// a point that line does not name. Every worked example of every skill: the picture the card would draw is a picture
// of the example's own problem, and its words are short, kind and in both languages.
let exPics = 0, exArea = 0, exTape = 0, exPlot = 0;
{
  const EXM = require('../src/examples.js');
  ok(JSON.stringify(V.exampleModels('2(3x − 4) = 10', ['balance', 'area'])) === '["area","balance"]', 'exampleModels: a line with parentheses tries the area model before the balance');
  ok(JSON.stringify(V.exampleModels('5x − 7 = 18', ['balance', 'tape'])) === '["tape","balance"]', 'exampleModels: ax + b = c tries the tape first');
  ok(JSON.stringify(V.exampleModels('3(x + 2)', [])) === '["area"]', 'exampleModels: a skill with no picture of its own still gets the area model for a product with parentheses');
  ok(JSON.stringify(V.exampleModels('3x + 5x + 4 = 20', ['balance', 'termGroups'])) === '["balance","termGroups"]', 'exampleModels: any other line keeps the skill\'s own order');
  ok(JSON.stringify(V.exampleModels('0 = 3x − 15', [])) === '[]', 'exampleModels: no tape when the side alone is 0 or less');
  ok(JSON.stringify(V.exampleModels('x^2 + 5x + 6', ['area'])) === '["area"]', 'exampleModels: a trinomial keeps its own area model, listed once');
  const one = V.plotExample({ line: '(2, −6)', problem: 'Plot the point that is 2 units to the right of the origin and 6 units down.' }, {});
  ok(one.ok && one.model === 'plotExample' && JSON.stringify(one.points) === '[{"x":2,"y":-6}]', 'plotExample: one point, as written');
  ['en', 'es'].forEach((lang) => {
    const w = V.words(one, say(lang));
    ok(lang === 'en' ? /right 2/.test(w) && /down 6/.test(w) : /2 a la derecha/.test(w) && /Baja 6/.test(w), `plotExample (${lang}): the words say the moves: "${w}"`);
    const svg = V.draw(one, fakeDoc(), say(lang)), labels = [];
    (function walk(e) { if (e.tagName === 'text') labels.push(e.textContent); (e.children || []).forEach(walk); })(svg);
    ok(svg.getAttribute('role') === 'img' && svg.getAttribute('aria-label') === w, `plotExample (${lang}): an <svg role="img"> with its words`);
    ok(labels.includes(lang === 'en' ? 'right 2' : 'derecha 2') && labels.includes(lang === 'en' ? 'down 6' : 'abajo 6') && labels.includes('(2, −6)'), `plotExample (${lang}): the arrows' labels and the point drawn (${labels.join(' | ')})`);
  });
  const three = V.plotExample({ line: '(−1, 1), (0, 0), (1, −1)', problem: 'Plot the points of y = −x for x = −1, 0 and 1.' }, {});
  ok(three.ok && three.points.length === 3 && V.words(three, say('en')).includes(say('en')('vz-plot-origin')), 'plotExample: three points, (0, 0) said to be where the axes cross');
  ok(!V.plotExample({ line: '(3, −4)', problem: 'The point (−4, 3) moves 7 units to the right and 7 units down. Where does it land?' }, {}).ok, 'plotExample: a point that moves (its start named in the problem) is refused');
  ok(!V.plotExample({ line: '(1, 1), (2, 2), (3, 3), (4, 4)', problem: 'Plot' }, {}).ok, 'plotExample: more points than the limit are refused');
  ok(!V.plotExample({ line: '(1.5, 2)', problem: 'Plot' }, {}).ok && !V.plotExample({ line: '(12, 2)', problem: 'Plot' }, {}).ok, 'plotExample: a point off the whole numbers or past the limit is refused');
  ok(!V.plotExample({ line: 'y = 2x', problem: 'Plot' }, {}).ok, 'plotExample: a line with no point is refused');
  ok(!V.plotExample({ line: '(1, 2)', problem: 'Plot' }, { width: 100 }).ok, 'plotExample: a panel too narrow is refused');
  // square cells: the same step across and up
  {
    const xs = three.shapes.filter((s) => s.type === 'line' && /vz-(gridline|axis)/.test(s.cls));
    const vx = xs.filter((s) => s.x1 === s.x2).map((s) => s.x1).sort((a, b) => a - b), hy = xs.filter((s) => s.y1 === s.y2).map((s) => s.y1).sort((a, b) => a - b);
    ok(Math.abs((vx[1] - vx[0]) - (hy[1] - hy[0])) < 0.05, 'plotExample: square cells');
  }
  ok(PC.visuals.plotExample && PC.visuals.plotExample.maxPoints > 0 && PC.visuals.plotExample.cell > 0, 'the plotting example\'s limits are in src/pictures-config.js');
  // every point up to the limit, at a phone's width and the widest: each label's middle with room on both sides, the grid
  // no taller than the limit
  {
    let bad = [];
    const C = PC.visuals.plotExample;
    for (let x = -C.maxCoord; x <= C.maxCoord; x++) for (let y = -C.maxCoord; y <= C.maxCoord; y++) [288, 520].forEach((w) => {
      const sc = V.plotExample({ line: '(' + x + ', ' + y + ')', problem: 'Plot' }, { width: w });
      if (!sc.ok) { bad.push(x + ',' + y + ' refused'); return; }
      // (step R6: the arrows' words get the room of the longest, "izquierda 9"; the grid's own numbers and the axes'
      // names are one or two characters. The picture is the grid and one row of numbers under it.)
      sc.shapes.filter((s) => s.type === 'text').forEach((s) => { const room = /vz-step__label/.test(s.cls) ? 39 : /vz-point__label/.test(s.cls) ? 24 : 4 * String(s.text).length; if (s.x - room < 0 || s.x + room > sc.width || s.y < 0 || s.y > sc.height) bad.push(x + ',' + y + '@' + w + ': ' + s.text + ' at ' + s.x + ',' + s.y); });
      if (sc.height > C.maxHeight + 2 * 8 + 16 + 1) bad.push(x + ',' + y + '@' + w + ': ' + sc.height + ' tall');
    });
    ok(bad.length === 0, 'plotExample: every point up to the limit draws with its labels inside the picture (' + bad.slice(0, 5).join(' | ') + ')');
    // step R6 (first-run-7): the grid reads as a grid: a number at each line along the left and the bottom, outside the
    // frame, and the axes named x and y; the numbers are the grid's, in order, never a word of the picture
    const nums = one.shapes.filter((s) => s.type === 'text' && /vz-tick__label/.test(s.cls)), names = one.shapes.filter((s) => s.type === 'text' && /vz-axis__name/.test(s.cls)), frame = one.shapes.filter((s) => s.type === 'line');
    const left = Math.min.apply(null, frame.map((s) => Math.min(s.x1, s.x2))), low = Math.max.apply(null, frame.map((s) => Math.max(s.y1, s.y2)));
    const across = nums.filter((s) => s.y > low), up = nums.filter((s) => s.x < left), val = (s) => Number(String(s.text).replace('−', '-'));
    ok(across.length + up.length === nums.length && across.length >= C.minSpan && up.length >= C.minSpan && across.map(val).every((n, i, l) => i === 0 || n === l[i - 1] + 1) && up.map(val).every((n, i, l) => i === 0 || n === l[i - 1] + 1) && across.map(val).includes(2) && up.map(val).includes(-6),
      'plotExample: a number at every line, along the left and under the grid (' + across.map((s) => s.text).join(' ') + ' / ' + up.map((s) => s.text).join(' ') + ')');
    ok(names.map((s) => s.text).sort().join('') === 'xy', 'plotExample: the axes are named x and y');
    ok(!/−5|−4/.test(V.words(one, say('en'))), 'plotExample: the grid\'s numbers are not words of the picture (a screen reader hears the moves)');
    // the arrows' words never cross the grid's edge
    const step = one.shapes.filter((s) => s.type === 'text' && /vz-step__label/.test(s.cls)), right = Math.max.apply(null, frame.map((s) => Math.max(s.x1, s.x2)));
    ok(step.every((s) => s.x + 26 <= right), 'plotExample: "down 6" is inside the grid, not over its edge');
  }
  // every worked example (hand-written and pool) of every skill, as the card picks its picture
  EXM.skillsWithExamples().forEach((skill) => {
    const own = (MAP.skills[skill] && MAP.skills[skill].visuals) || [];
    EXM.forSkill(skill).forEach((ex) => {
      const Pq = S.analyzeProblem(ex.problem), from = (Pq.ok && Pq.body) || ex.problem, steps = ex.steps || [], last = steps[steps.length - 1];
      let sc = null;
      if (Pq.ok && Pq.kind === 'graph' && last && typeof last === 'object' && last.move === 'plot') {
        sc = V.plotExample({ line: String(last.line), problem: ex.problem }, {});
        if (sc.ok) {
          exPlot++;
          const want = (String(last.line).replace(/−/g, '-').match(/\(\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*\)/g) || []).map((p) => p.replace(/\s+/g, ''));
          ok(sc.points.every((p) => want.includes(('(' + p.x + ',' + p.y + ')'))), `${skill} "${ex.problem}": the grid draws only the points its last line names`);
        } else sc = null;
      }
      if (!sc) {
        const models = V.exampleModels(from, own).filter((m) => V.models.includes(m));
        for (const m of models) { const s = V.scene({ model: m, line: from, problem: Pq.ok ? Pq : null }, {}); if (s.ok) { sc = s; break; } }
        if (sc && sc.model === 'area' && /\(/.test(from)) exArea++;
        if (sc && sc.model === 'tape') exTape++;
        if (/\d\s*\(/.test(from) && !/\)\s*\(/.test(from) && V.exampleModels(from, []).includes('area')) ok(!sc || sc.model === 'area', `${skill} "${ex.problem}": a line with parentheses draws an area model, not a ${sc && sc.model}`);
      }
      if (!sc) return;
      exPics++;
      ['en', 'es'].forEach((lang) => {
        V.texts(sc, say(lang)).forEach((w) => ok(!/\{\w+\}/.test(w) && !/\b(wrong|incorrect|failed|incorrecto)\b/i.test(w), `${skill} "${ex.problem}" (${lang}): "${w}" is filled in and kind`));
      });
    });
  });
  ok(exArea >= 5 && exTape >= 5 && exPlot >= 2, `worked examples: area models ${exArea}, tapes ${exTape}, plotting grids ${exPlot}`);
  // the review's two examples: "Solve 2(3x − 4) = 10" (lin-distribute) is an area model now, plotting points draws a grid
  const dist = EXM.forSkill('lin-distribute').find((e) => /2\(3x − 4\)/.test(e.problem));
  const dsc = V.first(V.exampleModels(S.analyzeProblem(dist.problem).body, MAP.skills['lin-distribute'].visuals), S.analyzeProblem(dist.problem).body, {});
  ok(dsc && dsc.model === 'area' && dsc.part === '2(3x − 4)', 'lin-distribute\'s typical example "Solve 2(3x − 4) = 10": an area model of 2(3x − 4), not a balance holding one block');
  // the session's Learn step checks the example's picture against every problem of the session: the words of a plotting
  // example with no (0, 0) of its own name no point but the example's, so they pass the leak guard next to every
  // plotting problem of the bank (a point's words say "where the two axes cross", never "(0, 0)", a point of many answers)
  {
    const plotProblems = D.problems.filter((p) => (p.skills || [])[0] === 'found-plot-points').map((p) => S.analyzeProblem(p.target || p.text)).filter((P) => P.ok);
    ['en', 'es'].forEach((lang) => {
      const words = V.leakTexts(one, say(lang)), hits = [];
      plotProblems.forEach((P) => words.forEach((w) => { if (S.leakCheck(String(w), P)) hits.push(P.body + ': ' + w); }));
      ok(plotProblems.length >= 5 && hits.length === 0 && !words.some((w) => /\(0, 0\)/.test(w)), `plotExample (${lang}): "(2, −6)" passes the leak guard next to every plotting problem of the bank (${hits.slice(0, 3).join(' | ')})`);
    });
  }
  console.log(`  worked examples (feel review 2.4): ${exPics} examples draw a picture of their own numbers (area ${exArea}, tape ${exTape}, plotting grid ${exPlot})`);
}

// ---------------------------------------------------------------------------- "See what you found" (feel review 3.2)
// found(P, opts): one picture of the answer, only once the math engine finds the work finished (opts.done). Every bank
// problem's worked solution: never drawn without done; with done, the picture names the engine's own answer (the level
// scale's number, the crossing point, each root, the median), every word in both languages; a story never gets lines
// or a curve (its hidden equation). Hand cases for each kind and for what it refuses.
let foundCount = 0;
const foundBy = {};
{
  const onePic = (sc) => sc && sc.ok && sc.model === 'found' && ['balance', 'cross', 'roots', 'median'].includes(sc.found) && sc.caption === 'vz-cap-found-' + sc.found;
  D.problems.forEach((p) => {
    const text = p.target || p.text, word = !!p.story;
    if (!text || !p.solution) return;
    const r = S.check(text, p.solution, word ? { word: true } : undefined);
    if (!r.ok || r.state !== 'complete') return;
    const line = p.solution[p.solution.length - 1];
    const before = V.found(r.problem, { line, story: word });
    ok(before && !before.ok, `found ${p.id}: nothing without done (the engine's "finished")`);
    // the work one line short of finished: the page never asks, and found refuses without done all the same
    const sc = V.found(r.problem, { done: true, line, story: word });
    if (!sc.ok) return;
    foundCount++; foundBy[sc.found] = (foundBy[sc.found] || 0) + 1;
    ok(onePic(sc), `found ${p.id}: one of the four pictures, with its caption (${sc.found})`);
    ok(!(word && (sc.found === 'cross' || sc.found === 'roots')), `found ${p.id}: a story's hidden equation is never drawn as lines or a curve`);
    ['en', 'es'].forEach((lg) => {
      ok(sc.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]) && T[lg][sc.caption], `found ${p.id} (${lg}): every key listed and in both languages`);
      ok(V.texts(sc, say(lg)).every((w) => !/\{|undefined|NaN/.test(w)), `found ${p.id} (${lg}): every word filled in`);
    });
    const ans = r.problem;
    if (sc.found === 'balance') ok(sc.tilt === 0 && sc.labels.some((l) => Math.abs(Number(l.replace('−', '-')) - ans.set.values[0]) < 1e-9), `found ${p.id}: the level scale holds the answer ${ans.set.values[0]}`);
    if (sc.found === 'cross') ok(sc.point === '(' + ans.sys.point.map((v) => String(Math.round(v * 100) / 100).replace('-', '−')).join(', ') + ')', `found ${p.id}: the lines cross at the point found ${sc.point}`);
    if (sc.found === 'cross') {
      // the point's label (about 7 px a character, 14 px tall, centred both ways by the stylesheet) sits clear of both
      // lines: no line runs through it
      const lab = sc.shapes.find((s) => s.type === 'text' && s.text === sc.point), w = sc.point.length * 7;
      const box = lab ? [[lab.x - w / 2, lab.y - 7], [lab.x + w / 2, lab.y - 7], [lab.x - w / 2, lab.y + 7], [lab.x + w / 2, lab.y + 7]] : [];
      const gap = Math.min(...sc.shapes.filter((s) => s.type === 'clipLine').map((l) => {
        const dx = l.x2 - l.x1, dy = l.y2 - l.y1, s = box.map((q) => (dy * (q[0] - l.x1) - dx * (q[1] - l.y1)) / Math.hypot(dx, dy));
        return Math.min(...s) < 0 && Math.max(...s) > 0 ? 0 : Math.min(...s.map(Math.abs));
      }));
      ok(lab && !lab.anchor && gap >= 4, `found ${p.id}: the label ${sc.point} sits clear of both lines (${gap.toFixed(1)} px)`);
    }
    if (sc.found === 'roots') ok(sc.roots.length === ans.set.values.length && sc.roots.every((l) => ans.set.values.some((v) => Math.abs(Number(l.replace('−', '-')) - v) < 1e-9)), `found ${p.id}: a dot at each solution (${sc.roots})`);
    if (sc.found === 'median') ok(sc.labels.includes(String(Math.round(ans.data.stats.median * 100) / 100).replace('-', '−')), `found ${p.id}: the mark at the median ${ans.data.stats.median}`);
  });
  ok(foundBy.balance > 0 && foundBy.cross > 0 && foundBy.roots > 0 && foundBy.median > 0, `the bank draws all four pictures (${JSON.stringify(foundBy)})`);
  const F = (text, line, o) => V.found(S.analyzeProblem(text), Object.assign({ done: true, line }, o || {}));
  const own = F('Solve 3x + 5 = 20', '5 = x');
  ok(own.ok && own.found === 'balance' && own.labels[0] === '5' && own.labels[1] === 'x', 'balance: the student\'s own finished line as written (5 = x)');
  ok(F('Solve 3x + 5 = 20', '3x = 15').ok && F('Solve 3x + 5 = 20', '3x = 15').labels.join() === 'x,5', 'balance: a line not written as the letter alone falls back to "x = 5"');
  ok(!F('Solve 2x + 3 < 11', 'x < 4').ok, 'an inequality: no picture');
  ok(!F('Solve x^2 + 2x - 1 = 0', '').ok, 'roots with more than two decimal places: no picture');
  ok(!F('Solve x^2 + 4 = 0', 'no solution').ok, 'no real solution: no picture');
  ok(!F('Simplify 3x + 2x', '5x').ok, 'a Simplify problem: no picture');
  ok(!F('Make a dot plot of 2, 3, 3, 5, 6. Find the median.', 'median = 3').ok, 'a data problem that names its own plot: no second picture');
  ok(!F('Solve the system: y = 2x + 1 and y = -x + 7', 'y = 5', { story: true }).ok, 'a story: never the lines of its hidden system');
  ok(!F('Solve 3x + 5 = 20', 'x = 5', { config: { visuals: { found: { on: false } } } }).ok, 'visuals.found.on false: no picture (the sparkle comes back)');
  ok(!F('Solve 3x + 5 = 20', 'x = 5', { width: 100 }).ok, 'too narrow: refused');
  const md = F('Find the median of 3, 7, 1, 9', 'median = 5');
  ok(md.ok && md.found === 'median' && md.shapes.some((s) => s.cls === 'vz-found-mark'), 'median of an even list: the mark between the middle dots (5)');
  ok(PC.visuals.found && PC.visuals.found.kinds.length === 4, 'the switches are in src/pictures-config.js (visuals.found)');
}

// K03 (Simplify review, proof track): the balance never draws a false line level. A line whose every letter term has 0
// in front is refused ('zero-letter'); an equation whose letter terms cancel and whose numbers differ is refused
// ('no-solution'). A line true for every x still draws. The contrast scene refuses the same lines.
{
  const bal = (line) => V.scene({ model: 'balance', line }, { width: 400 });
  ['0x = 9', '0x = -9', '0x = 0', '0x + 5 = 9', '0x < 5', '5 = 0x + 9'].forEach((l) => {
    const r = bal(l);
    ok(!r.ok && r.reason === 'zero-letter', `K03: balance refuses ${l} (zero-letter): ${r.ok ? 'drawn' : r.reason}`);
  });
  ['3x + 12 = 3x + 3', '2x + 1 = 2x + 5'].forEach((l) => {
    const r = bal(l);
    ok(!r.ok && r.reason === 'no-solution', `K03: balance refuses ${l} (no-solution): ${r.ok ? 'drawn' : r.reason}`);
  });
  ['4x + 8 = 4x + 8', '2x + 0x = 6', '3x + 5 = 20'].forEach((l) => {
    const r = bal(l);
    ok(r.ok, `K03: balance still draws ${l}: ${r.ok ? 'drawn' : r.reason}`);
  });
  ['0x = 9', '0x + 5 = 9', '3x + 12 = 3x + 3'].forEach((l) => {
    ['same-pan', 'both-pans'].forEach((mode) => {
      const r = V.scene({ model: 'contrast', mode, line: l }, { width: 520 });
      ok(!r.ok, `K03: contrast (${mode}) refuses ${l}: ${r.ok ? 'drawn' : r.reason}`);
    });
  });
}

// Step Q3 (help-3): the group of the line before that the marked part of the student's line came from (areaPart), the
// area model drawn from that group only (vis.part), and a line with a negative term (hasNegative: the coach box draws no
// balance from one). The marks are StepCheck.locate's own, as the page takes them.
let q3Parts = 0, q3Bank = { part: 0, none: 0, any: 0 };
{
  const mark = (prob, prev, line) => { const P = S.analyzeProblem(prob); return { P, span: S.locate(P, prev, line), from: prev || P.body || P.raw }; };
  const part = (prob, prev, line) => { const m = mark(prob, prev, line), ap = V.areaPart(m.from, line, m.span); const sc = ap.none ? null : V.first(['area'], m.from, { problem: m.P, part: ap.part, width: 520 }); return { ap, sc, m }; };
  // [problem, line before (null: the problem), the student's line, the group the picture shows (null: no area picture)]
  const PARTS = [
    ['Solve 4(x − 1) − 2(x + 3) = 0', null, '4x - 4 - 2x + 6 = 0', '−2(x + 3)'],     // help-3a: the mark is on the second group's term
    ['Solve 4(x − 1) − 2(x + 3) = 0', null, '4x - 1 - 2x - 6 = 0', '4(x − 1)'],      // and on the first group's
    ['Solve 4(x − 1) − 2(x + 3) = 0', null, '2x + 2 = 0', null],                     // opened and put together in one line: it can't be decided
    ['Solve 2(x + 3) = 14', null, '2x + 3 = 14', '2(x + 3)'],
    ['Solve 3(x + 2) + 4 = 19', null, '3x + 2 + 4 = 19', '3(x + 2)'],
    ['Solve 3(x + 2) + 4 = 19', null, '3x + 6 − 4 = 19', null],                      // the marked part is the loose term: the group was opened right
    ['Solve −3(x − 4) + 2x = 10', null, '−3x − 12 + 2x = 10', '−3(x − 4)'],
    ['Solve −3(x − 4) + 2x = 10', null, '−x − 12 = 10', '−3(x − 4)'],                // by kind: a marked number can't be the loose 2x
    ['Solve (x + 3)² = 25', null, 'x² + 9 = 25', '(x + 3)²'],                        // the whole side is the group
    ['Solve 2(x + 3) = 14', null, '2x + 6 = 7', null],                               // the mark is on the side with no group
    ['Simplify 3(x − 4) + 2x', null, '3x − 4 + 2x', '3(x − 4)'],
    ['Solve 5 + 2(x + 1) = 11', '5 + 2(x + 1) = 11', '5 + 2x + 1 = 11', '2(x + 1)']
  ];
  PARTS.forEach(([prob, prev, line, want]) => {
    const r = part(prob, prev, line);
    q3Parts++;
    ok(r.m.span && typeof r.m.span.start === 'number', `Q3 areaPart: ${line} has a mark`);
    if (want === null) ok(r.ap.none === true && !r.sc, `Q3 areaPart: ${prob} then ${line}: no area picture (${JSON.stringify(r.ap)})`);
    else {
      ok(r.ap.part && r.sc && r.sc.ok && r.sc.part === want, `Q3 areaPart: ${prob} then ${line}: the picture shows ${want} (${r.sc && r.sc.part}, ${JSON.stringify(r.ap)})`);
      // never a product, the corrected line or the answer: the same picture leak tests as every area model
      ['en', 'es'].forEach((lang) => { if (r.sc) guardWords(r.sc, lang).forEach((w) => ok(!S.leakCheck(w, r.m.P), `Q3 areaPart: "${w}" passes the leak guard (${prob}, ${lang})`)); });
    }
  });
  // no group the area model draws in the line before: nothing to choose, as before (a trinomial's frame; no picture at all)
  ok(V.areaPart('x² + 5x + 6 = 0', '(x + 2)(x + 4) = 0', S.locate(S.analyzeProblem('Solve x² + 5x + 6 = 0'), null, '(x + 2)(x + 4) = 0')).any === true, 'Q3 areaPart: a trinomial has no group to choose: any');
  ok(V.areaPart('2x + 6 = 14', '2x = 20', S.locate(S.analyzeProblem('Solve 2x + 6 = 14'), null, '2x = 20')).any === true, 'Q3 areaPart: a line with no parentheses: any');
  // no mark: one group is that group, two can't be decided
  ok(V.areaPart('2(x + 3) = 14', '2x + 3 = 14', null).part && V.areaPart('4(x − 1) − 2(x + 3) = 0', '4x - 4 - 2x + 6 = 0', null).none === true, 'Q3 areaPart: with no mark, one group is the group and two are undecided');
  // a part that is not one of the line's groups draws nothing
  ok(!V.scene({ model: 'area', line: '4(x − 1) − 2(x + 3) = 0', part: { start: 3, end: 9 } }, { width: 520 }).ok, 'Q3 area: a part that is no group of the line is refused');
  ok(V.scene({ model: 'area', line: '4(x − 1) − 2(x + 3) = 0' }, { width: 520 }).part === '4(x − 1)', 'Q3 area: with no part the first group is drawn, as before');
  // hasNegative: a minus in front of a term or a group, as written
  [['2x + 6 = 14', false], ['4x - 4 - 2x - 6 = 0', true], ['2x − 6 = 14', true], ['8 − (2x + 3) = 1', true], ['−3(x − 4) + 2x = 10', true], ['3(x + 2) + 4 = 19', false], ['5 = 2x + 1', false], ['−x = 4', true], ['x + 3 < 7', false]]
    .forEach(([line, want]) => ok(V.hasNegative(line) === want, `Q3 hasNegative: ${line} is ${want}`));
  ok(Array.isArray(PC.visuals.coachNoNegative) && PC.visuals.coachNoNegative.indexOf('balance') >= 0 && Array.isArray(PC.visuals.byMistake['combine-numbers']) && PC.visuals.byMistake['combine-numbers'].length === 0,
    'Q3 config: the coach box draws no balance from a negative term, and the plain-numbers slip has no picture of its own');
  // the bank: every flagged sample whose line before has a group gets one decision, and a group shown is a group of that line
  D.problems.forEach((p) => {
    if (!p.sample || p.story) return;
    let r; try { r = S.check(p.text, p.sample); } catch (e) { return; }
    if (!r.ok || r.firstWrong < 0) return;
    const line = r.lines[r.firstWrong], from = line.prevIndex >= 0 ? p.sample[line.prevIndex] : r.problem.body || r.problem.raw;
    let span = null; try { span = S.locate(r.problem, line.prevIndex >= 0 ? r.lines[line.prevIndex].raw : null, line.raw); } catch (e) { span = null; }
    let ap; try { ap = V.areaPart(from, line.raw, span); } catch (e) { ap = null; }
    if (!ok(!!ap && [ap.any === true, ap.none === true, !!ap.part].filter(Boolean).length === 1, `Q3 areaPart: ${p.id} gets one decision (${JSON.stringify(ap)})`)) return;
    q3Bank[ap.any ? 'any' : ap.none ? 'none' : 'part']++;
    if (ap.part) {
      const sc = V.scene({ model: 'area', line: from, part: ap.part, problem: r.problem }, { width: 520 });
      const n = S.normalize(from), own = n.slice(ap.part.start, ap.part.end);
      ok(ap.part.start >= 0 && ap.part.end <= n.length && /\(/.test(own), `Q3 areaPart: ${p.id} the part is a group of the line before (${own})`);
      if (sc.ok) ['en', 'es'].forEach((lang) => guardWords(sc, lang).forEach((w) => ok(!S.leakCheck(w, r.problem), `Q3 areaPart: ${p.id} "${w}" passes the leak guard (${lang})`)));
    }
  });
}

fails.slice(0, 60).forEach((f) => console.log('FAIL visuals: ' + f));
console.log(`  Step Q3: the group a marked part came from: ${q3Parts} hand cases; ${q3Bank.part + q3Bank.none + q3Bank.any} flagged bank and pool samples (${q3Bank.part} show their group, ${q3Bank.none} get no area picture, ${q3Bank.any} have no group to choose)`);
console.log(`  "See what you found" (feel review 3.2): ${foundCount} finished bank problems drawn (${Object.keys(foundBy).map((k) => k + ' ' + foundBy[k]).join(', ')})`);
console.log(`  data plots (Part 4, item 13): ${dataPlots} bank problems that name a plot, each through the leak guard in both languages`);
console.log(`  "What's next?" level 3, tiles and term groups: ${tlStates} states over ${tlProblems.size} bank and pool problems (the worked solution's and the sample's correct lines, and ${tlVariantStates} with the last line written another way: ${Object.keys(tlVariantHow).map((k) => k + ' ' + tlVariantHow[k]).join(', ')}); tiles ${tlDrawn} drawn, ${tlWorked} refused as worked out; term groups ${tgDrawn} drawn, ${tgWorked} refused as worked out, ${tgHeld} held back by the page's leak guard (a number written in the line; ${tgHeldMain} where level 3 names term groups); words in English and Spanish; ${tlAnswer.size} problems drawing the answer (${tlM3.size} by M3's own measure), ${tlHits.size} giving away the answer, the next line or a worked-out number (${tlNamed.size} on the picture level 3 names)`);
console.log(`Visual hints: 7 renderers and the grid, ${drawn} bank lines drawn (${Object.keys(byModel).map((k) => k + ' ' + byModel[k]).join(', ')}), ${planPics} of ${planned} "What's next?" level-3 picks drawn, ${leakChecks} words through the leak guard in English and Spanish; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
