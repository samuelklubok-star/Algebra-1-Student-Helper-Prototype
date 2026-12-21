/*
 * Checks "I get lost here" (src/lost.js; the owner's request of December 21, 2026) in Node.
 * Usage: node test/lost.js
 *
 *  - the token diff: hand cases (the part that changed is marked in the line before and in the new line, the pieces
 *    join back to the line as shown), every line of every worked example cut into tokens that join back, display() and
 *    the Spanish "o" / "y", the line too long to compare;
 *  - the lines of an example: problemMath (a problem's math as written, none for a problem in words), wordy, stepsOf (a
 *    template example's plain lines get the move the planner is sure of);
 *  - every step of every worked example (data/examples.json and data/examples-pool.json), English and Spanish, with a
 *    student's problem the example is really shown for (a bank problem of its skill that src/examples.js fits() lets it
 *    sit beside) and with a random bank problem: the panel's parts build; every word shown (the two lines, the move said
 *    another way, the short example's problem, lines and sentence) passes StepCheck.leakCheck against that problem, in
 *    both languages; the picture is the move on the example's own line before (the page then runs vzSafe on it, and so
 *    does this test, the way the page does); every "same move" example is finished by the engine, is never the
 *    student's answer and never the worked example itself;
 *  - template examples (src/steps.js example(), plain lines): their panels build too;
 *  - the moves' second sentences (data/moves.json plain / plainEs): every move has both, at most two sentences, no
 *    digit, never the same words as the description;
 *  - the record: one row per example line, "That helps" and "I'm still lost", the teacher's summary and clause (move
 *    ids, places and counts only: never the example or a line);
 *  - the config switches (on, parts and their order, maxTokens);
 *  - plain ES5; no DOM, storage, clock or network.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const L = require('../src/lost.js');
const NX = require('../src/steps.js');
const EXM = require('../src/examples.js');
const V = require('../src/visuals.js');
const PX = require('../src/pictures.js');
const PC = require('../src/pictures-config.js');
const MOVES = require('../data/moves.json');
const EX = require('../data/examples.json');
const POOL = require('../data/examples-pool.json');

let checks = 0;
const fails = [];
function ok(cond, what, detail) { checks++; if (!cond) fails.push(what + (detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); return !!cond; }
const marked = (ps) => ps.map((p) => p.changed ? '[' + p.text + ']' : p.text).join('');
const joined = (ps) => ps.map((p) => p.text).join('');
// the template's own sentences in both languages (src/app.js tplWords)
const words = (key, params) => ['en', 'es'].map((lg) => String(T[lg][key] == null ? '' : T[lg][key]).replace(/\{(\w+)\}/g, (m, k) => params && params[k] != null ? String(params[k]) : m)).filter((x) => x);
// the page's say() for a V1 picture's words
const sayPic = (text) => PX.words(text, (k, p) => String(T.en[k] == null ? k : T.en[k]).replace(/\{(\w+)\}/g, (m, q) => p && p[q] != null ? String(p[q]) : m));
const tEn = (k, p) => String(T.en[k] == null ? k : T.en[k]).replace(/\{(\w+)\}/g, (m, q) => p && p[q] != null ? String(p[q]) : m);

// ---------------------------------------------------------------- 1. the token diff
{
  const cases = [
    ['3x + 3 = 15', '3x = 12', '3x [+ 3] = [15]', '3x = [12]'],
    ['4x + 3 = x + 15', '3x + 3 = 15', '[4x] + 3 = [x +] 15', '[3x] + 3 = 15'],
    ['2(x + 5)', '2x + 10', '[2(x] + [5)]', '[2x] + [10]'],
    ['−7 + 3', '−4', '[−7 + 3]', '[−4]'],
    ['5 − (−2)', '5 + 2', '5 [− (−2)]', '5 [+ 2]'],
    ['3x + 2', '3(4) + 2', '[3x] + 2', '[3(4)] + 2'],
    ['x^2 + 10x = 24', 'x^2 + 10x + 25 = 49', 'x^2 + 10x = [24]', 'x^2 + 10x [+ 25] = [49]'],
    ['(71 + 78 + 98 + 93)/4', '340/4', '[(71 + 78 + 98 + 93)]/4', '[340]/4'],
    ['2x + 6 = 14', '2x + 6 = 14', '2x + 6 = 14', '2x + 6 = 14'],
    ['x + 0 = 5', 'x = 5', 'x [+ 0] = 5', 'x = 5'],
    ['3 − 4x = 10', '−4x = 7', '[3 − 4x] = [10]', '[−4x] = [7]']
  ];
  cases.forEach(([a, b, wantA, wantB]) => {
    const d = L.diff(a, b);
    ok(!!d && marked(d.before) === wantA && marked(d.after) === wantB, 'diff ' + a + ' → ' + b + ': the changed parts are marked', d && [marked(d.before), marked(d.after)]);
    ok(!!d && joined(d.before) === a && joined(d.after) === b, 'diff ' + a + ' → ' + b + ': the pieces join back to both lines');
    ok(!!d && JSON.stringify(d.beforeParts) === JSON.stringify(d.before.filter((p) => p.changed).map((p) => p.text.trim())) && d.afterParts.every((p) => p === p.trim() && p), 'diff ' + a + ': the parts are the marked pieces, trimmed');
  });
  // tokens: a power with its exponent, a sign that is part of its number, a sign between two terms
  const tk = (s) => L.tokens(s).filter((x) => x.kind !== 'space').map((x) => x.text);
  ok(JSON.stringify(tk('a_n = 3(2)^(n − 1)')) === '["a_n","=","3","(","2",")^(n − 1)"]', 'tokens: a subscripted letter is one token, and a power after a bracket goes with it', tk('a_n = 3(2)^(n − 1)'));
  ok(JSON.stringify(tk('x^2 − 4')) === '["x^2","−","4"]', 'tokens: x^2 is one token and the minus between two terms is a sign', tk('x^2 − 4'));
  ok(JSON.stringify(tk('x^(n − 1) + 2')) === '["x^(n − 1)","+","2"]', 'tokens: a power in parentheses is one token', tk('x^(n − 1) + 2'));
  ok(JSON.stringify(tk('−4 = (−2)')) === '["−4","=","(","−2",")"]', 'tokens: a sign with no term before it belongs to its number', tk('−4 = (−2)'));
  ok(JSON.stringify(tk('x = 3 or x = −1')) === '["x","=","3","or","x","=","−1"]', 'tokens: "or −1" keeps the sign on its number', tk('x = 3 or x = −1'));
  ok(JSON.stringify(tk('2√5 + √(4 · 5)')) === '["2√5","+","√","(","4","·","5",")"]', 'tokens: 2√5 is one token', tk('2√5 + √(4 · 5)'));
  // display: the page's symbols, the Spanish words between answers
  ok(L.display('x-3 <= 2*y') === 'x−3 ≤ 2·y', 'display: a hyphen is a minus, <= is ≤, * is ·', L.display('x-3 <= 2*y'));
  ok(L.display('five-number summary') === 'five-number summary', 'display: a hyphen inside a word stays');
  ok(L.display('x = 3 or x = −1', 'es') === 'x = 3 o x = −1' && L.display('x = 3 or x = −1', 'en') === 'x = 3 or x = −1', 'display: "or" reads "o" on the Spanish page');
  ok(L.display('x = 1 and z = 2', 'es') === 'x = 1 y z = 2' && L.display('x = 1 and y = 2', 'es') === 'x = 1 and y = 2', 'display: "and" reads "y" only where y is not a letter of the line');
  // too long to compare: no diff (the other parts still show)
  const long = Array.from({ length: 40 }, (_, k) => 'x' + k).join(' + ');
  ok(L.diff(long, long + ' + 1') === null && !!L.diff(long, long + ' + 1', { maxTokens: 200 }), 'diff: a line with more than maxTokens terms and signs is not compared');
  // every line of every example cut into tokens that join back, and every diff of two lines joins back
  let lines = 0, bad = 0;
  [EX, POOL].forEach((f) => Object.keys(f.skills).forEach((sk) => f.skills[sk].forEach((ex) => {
    const all = [ex.problem].concat(ex.steps.map((st) => st.line));
    all.forEach((ln) => { lines++; if (L.tokens(ln).map((x) => x.text).join('') !== ln) bad++; });
  })));
  ok(bad === 0, 'tokens join back to the line for every problem and line of every worked example (' + lines + ')', bad);
}

// ---------------------------------------------------------------- 2. the lines of an example
{
  const pm = [['Solve 4x + 3 = x + 15', '4x + 3 = x + 15'], ['Evaluate 3x + 2 for x = 4', '3x + 2'], ['Simplify (−3)²', '(−3)²'], ['Solve x² + 6x = 7 by completing the square', 'x² + 6x = 7'],
    ['Solve the system: x + y = 4 and 2x − y = 14', 'x + y = 4 and 2x − y = 14'], ['Solve x^2 - 5x + 6 = 0 using the quadratic formula', 'x^2 - 5x + 6 = 0'],
    ['Find the mean of 3, 4, 5.', null], ['Classify √25 as rational or irrational', null], ['Plot the points of y = −x for x = −1, 0 and 1.', null],
    ['Is the table linear or exponential? x: 0, 1, 2, 3; y: 4, 7, 10, 13', null], ['Write an inequality: 3r + 2g ≤ 24', '3r + 2g ≤ 24'], ['Solve ax = bx + c for x', 'ax = bx + c']];
  pm.forEach(([p, want]) => ok(L.problemMath(p) === want, 'problemMath "' + p + '"', L.problemMath(p)));
  ok(L.wordy('rational') && L.wordy('the fee paid once') && L.wordy('No value is far from the rest') && !L.wordy('x = 3 or x = −1') && !L.wordy('x(a − b) = c') && !L.wordy('√(4 · 5)') && !L.wordy('(2, −6)'), 'wordy: words are words, math is math');
  // a template example's plain lines: each gets the move the planner is sure of, else the example's own move
  const tpl = { problem: 'Solve 3x + 5 = 20', steps: ['3x = 15', 'x = 5'], move: 'undo-add-sub' };
  const st = L.stepsOf(tpl);
  ok(st.length === 2 && st[0].move === 'undo-add-sub' && st[1].move === 'undo-mult-div' && st[0].line === '3x = 15', 'stepsOf: a template example\'s second line is named undo-mult-div by the planner', st);
}

// ---------------------------------------------------------------- 3. every step of every worked example
const PROBS = D.problems.map((p) => ({ p, P: (() => { try { const Q = S.analyzeProblem(p.target || p.text); return Q.ok ? Q : null; } catch (e) { return null; } })() })).filter((x) => x.P);
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const tally = { steps: 0, panels: 0, from: 0, plain: 0, picture: 0, pictureDrawn: 0, same: 0, words: 0, realistic: 0 };
function wordsShown(pp, lang) {
  const out = [];
  if (pp.from) out.push(pp.from.before.line, pp.from.after.line);
  if (pp.plain) out.push(pp.plain);
  if (pp.same) {
    out.push(pp.same.problem);
    pp.same.steps.forEach((s) => out.push(s));
    if (pp.same.point && pp.same.point.key) out.push(words(pp.same.point.key, pp.same.point.params)[lang === 'es' ? 1 : 0]);
  }
  return out;
}
function checkPanel(ex, i, P, lang, where) {
  const pp = L.parts(ex, i, { lang, against: P ? [P] : [], words });
  tally.panels++;
  if (!ok(pp.ok, where + ': the panel builds')) return;
  ok(pp.n === i + 1 && pp.title && T[lang][pp.title.key] != null, where + ': the panel has its line number and a title');
  ok(pp.order.length >= 1, where + ': the panel shows at least one part', pp);
  // (a) the two lines join back to the lines as shown
  if (pp.from) {
    tally.from++;
    const before = i === 0 ? L.problemMath(ex.problem) : ex.steps[i - 1].line;
    ok(joined(pp.from.before.pieces) === L.display(before, lang) && joined(pp.from.after.pieces) === L.display(ex.steps[i].line, lang), where + ': the two lines are the example\'s, as shown');
  }
  if (pp.plain) tally.plain++;
  // every word shown passes the leak guard against the student's problem, in this language (the module checked both)
  const ws = wordsShown(pp, lang);
  tally.words += ws.length;
  if (P) {
    const hit = ws.filter((w) => S.leakCheck(String(w), P));
    ok(hit.length === 0, where + ': every word on the panel passes the leak guard against the student\'s problem', hit);
  }
  // (c) the picture: the move on the example's own line before; drawn and guarded the way the page does it
  if (pp.picture) {
    tally.picture++;
    // (the planner may read the line before its own way, "f(x) = 2(x² − 8x) + 7" as its right side: every number of
    // the picture's line is one the example wrote on that line or in its problem: a data list's dot plot is its data)
    const vis = pp.picture.vis, before = (i === 0 ? '' : ex.steps[i - 1].line + ' ') + ex.problem;
    const nums = (s) => (S.normalize(String(s)).match(/\d+(?:\.\d+)?/g) || []);
    ok(nums(vis.line).every((n) => nums(before).indexOf(n) >= 0), where + ': the picture is drawn from the line before, on the example\'s own numbers', [vis.line, before]);
    let drawn = false;
    if (V.models.indexOf(vis.model) >= 0) {
      let sc = V.scene({ model: vis.model, mode: vis.mode, line: vis.line, focus: vis.focus, problem: pp.picture.problem }, { width: PC.width, example: true });
      if (!sc.ok && vis.fallback) sc = V.scene({ model: vis.fallback, line: vis.line, focus: vis.focus, problem: pp.picture.problem }, { width: PC.width, example: true });
      drawn = sc.ok && (!P || V.leakTexts(sc, tEn).every((w) => !S.leakCheck(String(w), P)));
    } else if (typeof PX[vis.model] === 'function') {
      const T2 = S.terms(vis.line), sc = T2 && T2.ok ? PX[vis.model](T2, { width: PC.width }) : null;
      drawn = !!(sc && sc.ok) && (!P || !S.leakCheck(sayPic(sc.text), P));
    }
    if (drawn) tally.pictureDrawn++;
  }
  // (d) the same move on other numbers: finished by the engine, never the student's answer, never this example
  if (pp.same) {
    tally.same++;
    const v = S.verifyExample(pp.same.problem, pp.same.steps, P || null);
    ok(v.ok, where + ': the same-move example is finished by the engine and is not the student\'s answer', [pp.same.problem, pp.same.steps, v.reason]);
    ok(pp.same.problem !== ex.problem && pp.same.steps.length <= L.config().same.maxSteps, where + ': the same-move example is another problem, short', pp.same.problem);
    if (P) ok(words(pp.same.point.key, pp.same.point.params).every((w) => !S.leakCheck(w, P)), where + ': the same-move example\'s sentence passes the guard in both languages');
  }
}
{
  const t0 = Date.now();
  [EX, POOL].forEach((f, fi) => Object.keys(f.skills).forEach((sk) => f.skills[sk].forEach((ex, xi) => {
    // a student's problem the example is really shown for: a bank problem of its skill that fits() lets it sit beside
    const mine = PROBS.filter((x) => (x.p.skills || []).indexOf(sk) >= 0);
    let real = null;
    for (let k = 0; k < mine.length && !real; k++) { const fit = EXM.fits(ex, mine[k].P, {}); if (fit.ok) real = mine[k].P; }
    if (real) tally.realistic++;
    const random = PROBS[Math.floor(rnd() * PROBS.length)].P;
    ex.steps.forEach((st, i) => {
      tally.steps++;
      ['en', 'es'].forEach((lang) => {
        const where = (fi ? 'pool ' : '') + sk + ' #' + xi + ' line ' + (i + 1) + ' (' + lang + ')';
        if (real) checkPanel(ex, i, real, lang, where + ', its own student problem');
        checkPanel(ex, i, random, lang, where + ', a random problem');
      });
    });
  })));
  // a classify example shown as a balanced set: no line in words is compared, and no answer word is said by the panel
  const cl = EX.skills['found-classify-rational'][0], clP = S.analyzeProblem('Classify √49 as rational or irrational');
  const cpp = L.parts(cl, 0, { lang: 'en', against: [clP], words });
  ok(cpp.ok && !cpp.from && !cpp.same && !cpp.picture && (!cpp.plain || !/rational/i.test(cpp.plain)), 'a classify example: no diff of a word, no picture, no short example, and the plain sentence names no answer word', cpp);
  // every step's panel, with no student problem at all (the session's Learn step before its problems are read)
  let none = 0;
  [EX, POOL].forEach((f) => Object.keys(f.skills).forEach((sk) => f.skills[sk].forEach((ex) => ex.steps.forEach((st, i) => { if (!L.parts(ex, i, { lang: 'en', words }).ok) none++; }))));
  ok(none === 0, 'every step\'s panel builds with no student problem', none);
  console.log('  every worked example: ' + tally.steps + ' lines, ' + tally.panels + ' panels (' + tally.realistic + ' examples with a student problem they are shown for, plus a random bank problem each, English and Spanish) in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  console.log('  parts: the two lines ' + tally.from + ', in other words ' + tally.plain + ', a picture ' + tally.picture + ' (drawn and passing the guard: ' + tally.pictureDrawn + '), the same move ' + tally.same + '; ' + tally.words + ' texts through the leak guard');
}

// ---------------------------------------------------------------- 4. template examples (plain lines)
{
  let built = 0, n = 0;
  D.problems.slice(0, 400).forEach((p, k) => {
    let P = null;
    try { P = S.analyzeProblem(p.target || p.text); } catch (e) { P = null; }
    if (!P || !P.ok || p.story) return;
    let pl = null;
    try { pl = NX.plan(P, null, {}); } catch (e) { pl = null; }
    if (!pl || !pl.ok) return;
    let tpl = null;
    try { tpl = NX.example(pl, P, 'lost-test-' + k, { words }); } catch (e) { tpl = null; }
    if (!tpl) return;
    n++;
    const steps = L.stepsOf(tpl);
    ok(steps.length === tpl.steps.length && steps.every((s) => typeof s.line === 'string' && !!s.move), 'template ' + tpl.problem + ': every line has a move', steps);
    tpl.steps.forEach((st, i) => {
      const pp = L.parts(tpl, i, { lang: k % 2 ? 'es' : 'en', against: [P], words });
      if (ok(pp.ok && pp.order.length >= 1, 'template ' + tpl.problem + ' line ' + (i + 1) + ': the panel builds')) built++;
      const hit = wordsShown(pp, k % 2 ? 'es' : 'en').filter((w) => S.leakCheck(String(w), P));
      ok(hit.length === 0, 'template ' + tpl.problem + ' line ' + (i + 1) + ': every word passes the guard against the student\'s problem', hit);
    });
  });
  ok(n > 50, 'template examples were tried', n);
  console.log('  template examples: ' + n + ' examples, ' + built + ' line panels');
}

// ---------------------------------------------------------------- 5. the moves said another way
{
  const used = new Set();
  [EX, POOL].forEach((f) => Object.keys(f.skills).forEach((sk) => f.skills[sk].forEach((ex) => ex.steps.forEach((st) => used.add(st.move)))));
  const sentences = (s) => String(s).split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
  MOVES.forEach((m) => {
    ok(typeof m.plain === 'string' && m.plain && typeof m.plainEs === 'string' && m.plainEs, 'move ' + m.id + ': has a second sentence in English and Spanish');
    ok(sentences(m.plain) <= 2 && sentences(m.plainEs) <= 2, 'move ' + m.id + ': at most two sentences', [m.plain, m.plainEs]);
    ok(!/\d/.test(m.plain) && !/\d/.test(m.plainEs), 'move ' + m.id + ': no digit (it can never read as an answer)', m.plain);
    ok(m.plain !== m.description && m.plainEs !== m.descriptionEs, 'move ' + m.id + ': said another way, not the description again');
    ok(L.plainOf(m.id, 'en') === m.plain && L.plainOf(m.id, 'es') === m.plainEs, 'move ' + m.id + ': plainOf gives it');
  });
  used.forEach((id) => ok(MOVES.some((m) => m.id === id && m.plain), 'every move a worked example uses has its second sentence: ' + id));
}

// ---------------------------------------------------------------- 6. the record and the teacher's words
{
  let st = L.init();
  st = L.step(st, { type: 'open', key: 'example|Solve 4x + 3 = x + 15|1', move: 'undo-add-sub', where: 'example' });
  st = L.step(st, { type: 'open', key: 'example|Solve 4x + 3 = x + 15|1', move: 'undo-add-sub', where: 'example' });
  ok(st.rows.length === 1, 'record: a line pressed twice is one row');
  st = L.step(st, { type: 'open', key: 'hint|Simplify 2(x + 5)|0', move: 'distribute', where: 'hint' });
  st = L.step(st, { type: 'open', key: 'learn|Solve 3(x − 1) = 9|0', move: 'distribute', where: 'learn' });
  st = L.step(st, { type: 'helps', key: 'hint|Simplify 2(x + 5)|0' });
  st = L.step(st, { type: 'still', key: 'learn|Solve 3(x − 1) = 9|0' });
  st = L.step(st, { type: 'still', key: 'not-open' });
  const before = JSON.stringify(st);
  L.step(st, { type: 'open', key: 'x|y|0', move: 'factor' });
  ok(JSON.stringify(st) === before, 'record: step never changes the record it is given');
  const sum = L.teacherSummary(st);
  ok(sum.lines === 3 && sum.helps === 1 && sum.still === 1 && sum.moves[0].move === 'distribute' && sum.moves[0].n === 2 && sum.moves[0].where.join() === 'hint,learn' && sum.moves[1].move === 'undo-add-sub', 'teacher summary: rows by move, most first, with the places', sum);
  ok(!/Solve|Simplify|\d\(/.test(JSON.stringify(sum)), 'teacher summary: no example, no line, only move ids, places and counts', JSON.stringify(sum));
  const name = (m) => (MOVES.find((x) => x.id === m) || {}).name;
  ok(L.clause(sum, name) === 'Got lost in a worked example at: Distribute (2), Undo adding or subtracting (on both sides) (1); “That helps” 1, “I’m still lost” 1.', 'teacher clause', L.clause(sum, name));
  ok(L.clause(L.teacherSummary(L.init()), name) === '', 'teacher clause: nothing pressed, no clause');
  ok(Object.keys(st.rows[0]).sort().join() === 'helps,key,move,still,where', 'record: a row holds the key, the move, the place and two yes / no answers only');
}

// ---------------------------------------------------------------- 7. the config
{
  const cfg = L.config();
  const real = require('../src/steps-config.js').lost;
  ok(!!real && real.on === true && JSON.stringify(cfg.parts) === JSON.stringify(real.parts) && cfg.maxTokens === real.maxTokens && cfg.same.tries === real.same.tries, 'config: the lost section of src/steps-config.js', cfg);
  const ex = EX.skills['found-distribute'] ? EX.skills['found-distribute'][1] : null;
  if (ex) {
    const a = L.parts(ex, 0, { lang: 'en', words, config: { parts: ['plain', 'from'] } });
    ok(a.order.join() === 'plain,from' && !a.picture && !a.same, 'config: parts and their order', a.order);
    const b = L.parts(ex, 0, { lang: 'en', words, config: { maxTokens: 2 } });
    ok(!b.from && !!b.plain, 'config: maxTokens leaves the two lines out, the rest stays', b.order);
    const c = L.config({ on: false, same: { tries: 1 } });
    ok(c.on === false && c.same.tries === 1 && c.same.maxSteps === real.same.maxSteps, 'config: an override merges into the section');
  }
}

// ---------------------------------------------------------------- 8. plain ES5, no DOM, storage, clock or network
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'lost.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`|\.\.\.|\bclass\b|\bawait\b|\basync\b/.test(src), 'lost.js is plain ES5');
  ok(!/document\.|window\.|localStorage|sessionStorage|indexedDB|cookie|fetch\(|XMLHttpRequest|sendBeacon|Date\.now|new Date\(|setTimeout|setInterval|Math\.random/.test(src), 'lost.js: no DOM, storage, network, clock or randomness of its own');
  ok(/root\.StepCheckLost = factory\(/.test(src) && /module\.exports = factory\(/.test(src), 'lost.js is UMD (window.StepCheckLost)');
}

fails.slice(0, 40).forEach((f) => console.log('FAIL lost: ' + f));
console.log(`I get lost here: ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
