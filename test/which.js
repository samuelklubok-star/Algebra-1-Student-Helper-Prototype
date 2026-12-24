/*
 * Checks "Which move comes first?" (src/which.js, Algebra 1 plan, part 2, item 2) in Node.
 * Usage: node test/which.js
 *
 *  - data/which-move.json: every item's equation reaches `complete` with its stated solution and has exactly one
 *    solution; every example first line per legal bin is `ok` in StepCheck.check; the recommended bin is legal;
 *  - legalMoves() and recommendedMove() agree with the table for all ten items;
 *  - the state machine accepts any legal bin, marks the recommended one, refuses a bin that is not a first move, asks
 *    the reason and judges it by bin, and never emits a line of work (no example line, no solution) in any effect or
 *    view text; the pass rule and the sizes read the config;
 *  - the unlock rule on synthetic progress records (one clean, one helped, both done, neither, one missing);
 *  - mixed sets of size 2 to 4 drawn across the three skills from a seed: deterministic per seed, no repeats, never a
 *    problem in `avoid`, each with legal and recommended bins from the same functions;
 *  - ES5, no DOM, storage, network or clock, and the strings in both languages carry no numbers.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const W = require('../src/which.js');
const CFG = require('../src/steps-config.js');
const DATA = require('../data/which-move.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const squash = (s) => String(s).replace(/\s+/g, '').replace(/-/g, '−');

// ---- the data
ok(DATA.items.length === 10 && DATA.items.map((it) => it.id).join() === 'S1,S2,S3,S4,S5,S6,S7,S8,S9,S10', 'data: S1 to S10 in order');
ok(DATA.bins.join() === 'distribute,combine,both-sides' && W.bins.join() === DATA.bins.join(), 'data: the three bins, in the module too');
const TABLE = {
  S1: ['combine', 'combine,both-sides', 2], S2: ['both-sides', 'both-sides', 3], S3: ['distribute', 'distribute,both-sides', 4], S4: ['combine', 'combine,both-sides', 4],
  S5: ['both-sides', 'both-sides', 6], S6: ['combine', 'combine,both-sides', 3], S7: ['both-sides', 'both-sides', 5], S8: ['distribute', 'distribute,both-sides', 4],
  S9: ['both-sides', 'both-sides', 5], S10: ['combine', 'combine,both-sides', 4]
};
const EXAMPLES = [], SOLUTIONS = [];
DATA.items.forEach((it) => {
  const row = TABLE[it.id];
  ok(/^Solve /.test(it.text) && !/-/.test(it.text), `${it.id}: "Solve …" with the house minus sign`);
  ok(it.bins.recommended === row[0] && it.bins.legal.join() === row[1], `${it.id}: bins as the research table (${it.bins.recommended}; ${it.bins.legal.join()})`);
  ok(it.bins.legal.indexOf(it.bins.recommended) >= 0, `${it.id}: the recommended bin is legal`);
  ok(it.solution === 'x = ' + row[2], `${it.id}: the solution of the table (${it.solution})`);
  const A = S.analyzeProblem(it.text);
  ok(A.ok && A.set && A.set.points && A.set.points.length === 1 && !A.set.all && !A.set.none && A.set.points[0] === row[2], `${it.id}: exactly one solution, ${row[2]}`);
  const c = S.check(it.text, [it.solution]);
  ok(c.ok && c.state === 'complete', `${it.id}: the solution as the only line finishes it (${c.ok ? c.state : 'not read'})`);
  SOLUTIONS.push(it.solution);
  ok(Object.keys(it.examples).sort().join() === it.bins.legal.slice().sort().join(), `${it.id}: one example first line per legal bin`);
  it.bins.legal.forEach((bin) => {
    const ex = it.examples[bin], r = S.check(it.text, [ex]);
    ok(r.ok && r.lines[0].status === 'ok', `${it.id}: the ${bin} example "${ex}" is ok as a first line (${r.ok ? r.lines[0].status : 'not read'})`);
    EXAMPLES.push(ex);
  });
  // the module agrees with the table
  ok(W.legalMoves(it.text).join() === row[1], `${it.id}: legalMoves = ${row[1]} (got ${W.legalMoves(it.text).join()})`);
  ok(W.recommendedMove(it.text) === row[0], `${it.id}: recommendedMove = ${row[0]} (got ${W.recommendedMove(it.text)})`);
  ok(W.legalMoves(it.text.replace(/^Solve /, '')).join() === row[1], `${it.id}: legalMoves reads the bare equation too`);
});
// a few other shapes
ok(W.legalMoves('Solve 2x = 8').join() === 'both-sides' && W.recommendedMove('Solve 2x = 8') === 'both-sides', 'one letter term alone: both sides (divide)');
ok(W.legalMoves('Solve −3(x − 4) + 2x = 10').join() === 'distribute,both-sides', 'a minus number in front of parentheses, a letter term beside it: distribute, or take the 2x off both sides');
ok(W.legalMoves('Simplify 3x + 5x').length === 0 && W.recommendedMove('Simplify 3x + 5x') === null, 'a Simplify problem has no first move here');
ok(W.legalMoves('Solve 4(x − 1) − 2(x + 3) = 0').join() === 'distribute,both-sides', 'two groups: distribute, or move one whole group to the other side');
ok(W.legalMoves('Solve x = 5').length === 0 && W.legalMoves('Solve 5 = x').length === 0 && W.recommendedMove('Solve x = 5') === null, 'a solved equation: no first move, not even both sides');
ok(W.legalMoves('Solve −x = 4').join() === 'both-sides' && W.legalMoves('Solve x/2 = 3').join() === 'both-sides', 'one letter piece with a number to undo (−1, a half): both sides');

// ---- moveTaken (Part 2, item 4a): the first move a student's first line took
DATA.items.forEach((it) => {
  it.bins.legal.forEach((bin) => ok(W.moveTaken(it.text, it.examples[bin]) === bin, `${it.id}: the ${bin} example "${it.examples[bin]}" is read as ${bin} (got ${W.moveTaken(it.text, it.examples[bin])})`));
  ok(W.moveTaken(it.text.replace(/^Solve /, ''), it.examples[it.bins.recommended]) === it.bins.recommended, `${it.id}: the bare equation works too`);
});
ok(W.moveTaken('Solve 2(x + 3) = 14', 'x = 4') === 'both-sides' && W.moveTaken('Solve 2x = 8', 'x = 4') === 'both-sides' && W.moveTaken('Solve x + 4 > 11', 'x > 7') === 'both-sides', 'both sides changed (an inequality too): both sides');
ok(W.moveTaken('Solve 2(x + 3) = 14', '2x + 3 = 14') === 'distribute', 'a slip while opening the parentheses is still the distribute move');
ok(W.moveTaken('Solve 9 = 3x + 1 + 1x', '9 = 4x + 1') === 'combine', 'combining on the right side');
ok(W.moveTaken('Simplify 3x + 5x', '8x') === 'combine' && W.moveTaken('Simplify 2(x + 5) + 1', '2x + 10 + 1') === 'distribute', 'an expression has the one-side moves too (so a Simplify problem has a first move to compare)');
ok(W.moveTaken('Simplify 4 − (−9)', '4 + 9') === 'other', 'a numeric line (no letter) is some other move, never distribute');
ok(W.moveTaken('Simplify 3x + 5 − x + 2', '3x − x + 5 + 2') === 'other' && W.moveTaken('Factor x² + 5x + 6', '(x + 2)(x + 3)') === 'other' && W.moveTaken('Simplify 3/6', '1/2') === 'other', 'a reorder, a factored form, arithmetic: some other move');
ok(W.moveTaken('Simplify 3x + 5x', '3x + 5x') === null && W.moveTaken('Evaluate 3x − 2 for x = 4', '3(4) − 2') === null, 'an unchanged line (a copy, the substitution itself): no move yet');
ok(W.moveTaken('Solve 2(x + 3) = 14', '') === null && W.moveTaken('', 'x = 4') === null && W.moveTaken('nonsense', 'x = 2') === null && W.moveTaken('Solve 2x = 8', '%%%') === 'other', 'an empty line or a problem the engine can\'t read: null; a line it can\'t read is some other move');
ok(W.moveTaken('Solve 2x + 3 = 11', '2x') === null, 'a line of another shape (one side for an equation): nothing to compare');
ok(['distribute', 'combine', 'both-sides', 'other', null].includes(W.moveTaken('Solve 3(x − 2) + x = 10', '4x − 6 = 10')) && W.moveTaken('Solve 3(x − 2) + x = 10', '4x − 6 = 10') === 'distribute', 'parentheses opened and like terms combined in one line: distribute');
// the review's examples (fix b): distribute only when a group with a number other than ±1 in front is opened on a line
// with a letter; a later line is read against the line before it
ok(W.moveTaken('Simplify (61 + 85 + 91 + 71)/4', '308/4') === 'other', `a sum over 4 added up (no letter) is not distribute (${W.moveTaken('Simplify (61 + 85 + 91 + 71)/4', '308/4')})`);
ok(W.moveTaken('Simplify (−5)² − 4(3)(−1)', '25 + 12') === 'other', `"(−5)² − 4(3)(−1)" → "25 + 12" is arithmetic, not distribute (${W.moveTaken('Simplify (−5)² − 4(3)(−1)', '25 + 12')})`);
ok(W.moveTaken('Solve −3(x − 4) + 2x = 10', '−3x + 12 + 2x = 10') === 'distribute', 'lin-3: "−3x + 12 + 2x = 10" opens the group: distribute');
ok(W.moveTaken('Solve −3(x − 4) + 2x = 10', '−x + 12 = 10', '−3x + 12 + 2x = 10') === 'combine', `lin-3: the next line "−x + 12 = 10" against the line before it: combine (${W.moveTaken('Solve −3(x − 4) + 2x = 10', '−x + 12 = 10', '−3x + 12 + 2x = 10')})`);
ok(W.moveTaken('Evaluate 1.5x + 12 for x = 6', '9 + 12', '1.5(6) + 12') === 'other' && W.moveTaken('Evaluate 1.5x + 12 for x = 6', '1.5(6) + 12') !== 'distribute', 'an Evaluate substitution and its arithmetic: never distribute');
ok(W.moveTaken('Solve 3(2) + x = 10', '6 + x = 10') === 'other', 'a number times one number in parentheses is arithmetic, not distribute');
ok(W.moveTaken('Solve −(x − 4) = 3', '−x + 4 = 3') !== 'distribute', 'a group with −1 in front opened (the frame) is not counted as distribute');
ok(W.moveTaken('Solve 2(x + 3) = 4(x − 1)', '2x + 6 = 4x − 4') === 'distribute', 'groups opened on both sides: distribute, not both sides');
ok(W.moveTaken('Solve 2x + 3 = 11', '2x = 8', '2x = 8') === null && W.moveTaken('Solve 2x + 3 = 11', 'x = 4', '2x = 8') === 'both-sides', 'against the line before: unchanged is no move, and a later move is its own');
// firstMoveOf (fix a): the student's bin, else the problem's own first move from StepCheckSteps.plan
{
  const fm = (t, lines, o) => W.firstMoveOf(t, lines, o);
  ok(fm('Solve −3(x − 4) + 2x = 10', ['−3x + 12 + 2x = 10', '−x + 12 = 10', 'x = 2']) === 'distribute', 'firstMoveOf: the first line\'s bin');
  ok(fm('Solve 2x + 3 = 11', ['2x + 3 = 11', '2x = 8', 'x = 4']) === 'both-sides', 'firstMoveOf: a copy-down line is skipped');
  ok(fm('Evaluate 1.5x + 12 for x = 6', ['1.5(6) + 12', '9 + 12', '21']) === 'substitute', 'firstMoveOf: an Evaluate problem starts with substitute (the plan), not "other"');
  ok(fm('Factor x² + 5x + 6', ['(x + 2)(x + 3)']) === 'factor', 'firstMoveOf: a Factor problem: factor');
  ok(fm('Simplify (61 + 85 + 91 + 71)/4', ['308/4', '77']) === 'simplify-number', 'firstMoveOf: numeric work: the plan\'s simplify-number');
  ok(fm('25 + 8w = 89', ['25 + 8w = 89', '8w = 64', 'w = 8'], { word: true }) === 'write-equation', 'firstMoveOf: a story starts by writing the equation');
  ok(fm('Solve 2x + 3 = 11', []) === 'both-sides' && fm('', []) === null && fm('nonsense words', ['x = 2']) === null, 'firstMoveOf: no lines: the plan\'s move; nothing readable: null');
  // every bank problem has a first move, from its solution, as the page computes it
  const none = D.problems.filter((p) => !fm(p.target || p.text, p.solution, { word: !!p.story })).map((p) => p.id);
  ok(none.length === 0, `firstMoveOf: every bank problem has a first move (${none.length} without: ${none.slice(0, 8).join(', ')})`);
  const moves = {};
  D.problems.forEach((p) => { const m = fm(p.target || p.text, p.solution, { word: !!p.story }); moves[m] = (moves[m] || 0) + 1; });
  console.log('first moves of the bank\'s solutions: ' + Object.keys(moves).sort().map((k) => k + ' ' + moves[k]).join(', '));
}

// ---- the view and the effects never carry a line of work
// the problem texts the section may show or keep: the sort items and the bank problems of the mixed pool (never a line of work)
const ITEM_TEXTS = DATA.items.map((it) => squash(it.text)).concat(D.problems.map((p) => squash(p.text)));
function stringsIn(x, out) {
  out = out || [];
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => stringsIn(y, out));
  else if (x && typeof x === 'object') Object.keys(x).forEach((k) => stringsIn(x[k], out));
  return out;
}
function noLeak(x, what) {
  const words = stringsIn(x).map(squash).filter((s) => ITEM_TEXTS.indexOf(s) < 0);
  const bad = words.filter((s) => EXAMPLES.some((e) => s.indexOf(squash(e)) >= 0) || SOLUTIONS.some((e) => s.indexOf(squash(e)) >= 0));
  ok(bad.length === 0, `${what}: no example line or solution in any text (${bad.slice(0, 3).join(' | ')})`);
}

// ---- the sort
let st = W.init({ seed: 7, problems: D.problems });
ok(st.phase === 'sort' && W.view(st).total === 10 && W.view(st).picked === 0 && !W.view(st).ready, 'init: the sort, ten items, nothing picked');
noLeak(W.view(st), 'view at the start');
noLeak(st, 'the record at the start');
DATA.items.forEach((it) => {
  W.bins.forEach((bin) => {
    const r = W.step(st, { type: 'pick', item: it.id, bin });
    const fx = r.effects[0], legal = it.bins.legal.indexOf(bin) >= 0;
    ok(fx && fx.type === 'feedback' && fx.item === it.id && fx.bin === bin, `${it.id} ${bin}: a feedback effect`);
    ok(fx.verdict === (bin === it.bins.recommended ? 'recommended' : legal ? 'legal' : 'none'), `${it.id} ${bin}: verdict ${fx.verdict}`);
    if (fx.verdict === 'recommended') ok(fx.say.length === 1 && fx.say[0].key === 'wm-fb-rec', `${it.id} ${bin}: the recommended words`);
    else if (fx.verdict === 'legal') ok(fx.say.map((s) => s.key).join() === 'wm-fb-legal,wm-nudge-' + it.bins.recommended, `${it.id} ${bin}: allowed, with the nudge toward ${it.bins.recommended}`);
    else ok(fx.say.map((s) => s.key).join() === 'wm-none-' + bin + ',wm-nudge-' + it.bins.recommended, `${it.id} ${bin}: not here, with the nudge toward ${it.bins.recommended}`);
    fx.say.forEach((s) => ok(typeof T.en[s.key] === 'string' && typeof T.es[s.key] === 'string', `${s.key}: in both languages`));
    noLeak(r.effects, `${it.id} ${bin}: effects`);
    const v = W.view(r.state).items.find((x) => x.id === it.id);
    ok(v.pick === bin && v.verdict === fx.verdict, `${it.id} ${bin}: the view shows the pick and its verdict`);
    // step Q13: the reason question only after a pick that is not the recommended one (which.reasonAfter)
    ok(v.askReason === (fx.verdict !== 'recommended'), `${it.id} ${bin}: the reason question after a pick that is not the recommended one, and only then`, v.askReason);
    // the reason: combine and distribute rewrite one side; both sides takes something off both
    ['rewrite', 'takes'].forEach((choice) => {
      const rr = W.step(r.state, { type: 'reason', item: it.id, choice });
      const right = (bin === 'both-sides') === (choice === 'takes');
      ok(rr.effects[0] && rr.effects[0].type === 'reasonFeedback' && rr.effects[0].right === right, `${it.id} ${bin} ${choice}: reason ${right ? 'right' : 'not yet'}`);
      ok(rr.effects[0].say[0].key === (right ? 'wm-reason-yes' : bin === 'both-sides' ? 'wm-reason-is-takes' : 'wm-reason-is-rewrite'), `${it.id} ${bin} ${choice}: the reason words`);
      ok(W.view(rr.state).items.find((x) => x.id === it.id).reasonRight === right, `${it.id} ${bin} ${choice}: the view keeps the reason`);
    });
  });
  // the pick that stays: the recommended one, except S2 (both sides, the only legal bin) picked as combine for the count below
  st = W.step(st, { type: 'pick', item: it.id, bin: it.id === 'S2' ? 'combine' : it.bins.recommended }).state;
});
ok(W.step(st, { type: 'pick', item: 'S99', bin: 'combine' }).effects.length === 0 && W.step(st, { type: 'pick', item: 'S1', bin: 'guess' }).effects.length === 0, 'an unknown item or bin does nothing');
ok(W.step(st, { type: 'reason', item: 'S1', choice: 'maybe' }).effects.length === 0, 'an unknown reason choice does nothing');
let v = W.view(st);
ok(v.ready && v.picked === 10 && v.works === 9 && v.passSort === CFG.which.passSort && !v.belowPass, `all picked: ready, 9 of 10 work, at the pass line (${v.works}, pass ${v.passSort})`);
const st8 = W.step(st, { type: 'pick', item: 'S5', bin: 'distribute' }).state;
ok(W.view(st8).works === 8 && W.view(st8).belowPass && W.view(st8).ready, 'a second pick that is not a first move: 8 work, below the pass line, still ready (never blocked)');
ok(W.view(st8).items.find((x) => x.id === 'S5').reason === null, 'a new pick asks the reason again');
const stSmall = W.init({ seed: 7, problems: D.problems, config: { which: { sortItems: 4, passSort: 2 } } });
ok(W.view(stSmall).total === 4 && W.view(stSmall).passSort === 2 && W.items({ config: { which: { sortItems: 4 } } }).length === 4, 'the sort size and the pass line read the config');
noLeak(W.view(st), 'view with every pick');
noLeak(W.teacherSummary(st), 'teacher summary');
const ts = W.teacherSummary(st);
ok(ts.picked === 10 && ts.works === 9 && ts.recommended === 9 && ts.sort.length === 10 && ts.sort[1].verdict === 'none' && ts.mixed.length === 0, 'teacher summary: the counts and the per-item rows');
ok(!JSON.stringify(ts).includes('Solve'), 'teacher summary: no problem text');

// ---- "same thing to both sides" against the engine (review fix g): over every bank Solve problem of the three skills,
// try each both-sides first line (take each free term or whole group off a side that keeps another piece, writing its
// opposite on the other side; divide both sides by the number of a side that is one piece with the letter). legalMoves
// says both-sides exactly when the engine accepts one of them.
function bothSidesLines(text) {
  const A = S.analyzeProblem(text), Tm = S.terms(A.ok ? A.body : text);
  if (!Tm || !Tm.ok || Tm.sides.length !== 2) return [];
  const N = Tm.normalized, out = [];
  const sideText = (k) => N.slice(Tm.sides[k].start, Tm.sides[k].end).trim();
  const isLetter = (t) => !!t.variable && t.power >= 1;
  [0, 1].forEach((k) => {
    const sd = Tm.sides[k], other = sideText(1 - k);
    const pcs = sd.terms.filter((t) => !t.group).map((t) => ({ start: t.start, end: t.end, factor: t.value, letter: isLetter(t) }))
      .concat(sd.groups.filter((g) => !g.parent).map((g) => ({ start: g.start, end: g.end, factor: g.factor, letter: sd.terms.some((t) => isLetter(t) && t.start >= g.start && t.end <= g.end) })));
    if (pcs.length >= 2) {
      pcs.forEach((pc) => {
        const piece = N.slice(pc.start, pc.end).trim().replace(/^\+\s*/, '');
        let rest = (N.slice(sd.start, pc.start) + N.slice(pc.end, sd.end)).trim().replace(/^\+\s*/, '');
        const line = k === 0 ? rest + ' = ' + other + ' - (' + piece + ')' : other + ' - (' + piece + ') = ' + rest;
        out.push(line);
      });
    } else if (pcs.length === 1 && pcs[0].letter && pcs[0].factor.n !== pcs[0].factor.d) {
      const f = '(' + pcs[0].factor.n + '/' + pcs[0].factor.d + ')';
      out.push('(' + sideText(0) + ')/' + f + ' = (' + sideText(1) + ')/' + f);
    }
  });
  return out;
}
const BANK = D.problems.filter((p) => !p.story && p.skills && CFG.which.mixedSkills.indexOf(p.skills[0]) >= 0 && /^Solve /.test(p.text) && !/[<>≤≥]/.test(p.text));
let bothLegal = 0, bothAccepted = 0;
BANK.forEach((p) => {
  const accepted = bothSidesLines(p.text).filter((line) => { const r = S.check(p.text, [line]); return r.ok && r.lines[0].status === 'ok'; });
  const legal = W.legalMoves(p.text).indexOf('both-sides') >= 0;
  if (legal) bothLegal++;
  if (accepted.length) bothAccepted++;
  if (!legal) ok(accepted.length === 0, `${p.id} "${p.text}": both sides is not legal, so the engine takes no both-sides first line (it took "${accepted[0]}")`);
  else ok(accepted.length > 0, `${p.id} "${p.text}": both sides is legal and the engine takes a both-sides first line`);
});
ok(BANK.length >= 20, `the engine proof ran over ${BANK.length} bank problems (both sides legal on ${bothLegal}, an accepted both-sides line on ${bothAccepted})`);
[['Solve 7 − 2(x + 4) = −5', '−2(x + 4) = −12'], ['Solve −3(x − 4) + 2x = 10', '−3(x − 4) = 10 − 2x'], ['Solve 3(x − 2) + x = 10', '3(x − 2) = 10 − x'], ['Solve 2(x + 3) = 4(x − 1)', 'x + 3 = 2(x − 1)']].forEach(([prob, line]) => {
  const r = S.check(prob, [line]);
  ok(r.ok && r.lines[0].status === 'ok' && W.legalMoves(prob).indexOf('both-sides') >= 0, `the review's cases: "${line}" is ok on "${prob}", and both sides is legal there`);
});
['Solve x = 5', 'Solve 5 = x'].forEach((prob) => ok(bothSidesLines(prob).length === 0 && W.legalMoves(prob).indexOf('both-sides') < 0, `${prob}: nothing to move, no both-sides line, not legal`));

// ---- the unlock rule
const rec = (clean, helped, done) => ({ clean, helped, flagged: 0, help: {}, explained: false, done, doneOn: null, freshOn: null, source: null, unlocked: false, stale: false });
const prog = (a, b) => ({ skills: Object.assign({}, a ? { 'lin-combine-first': a } : {}, b ? { 'lin-vars-both-sides': b } : {}) });
ok(W.unlocked(prog(rec(['lin-9'], [], false), rec([], ['lin-2'], false)), null) === true, 'unlock: one clean solve and one helped solve open it');
ok(W.unlocked(prog(rec([], [], true), rec([], [], true)), null) === true, 'unlock: both done open it');
ok(W.unlocked(prog(null, null), null) === false && W.unlocked({ skills: {} }, null) === false && W.unlocked(null, null) === false, 'unlock: nothing solved keeps it closed');
ok(W.unlocked(prog(rec(['lin-9'], [], false), null), null) === false, 'unlock: one skill solved, the other not: closed');
ok(W.unlocked(prog(rec([], [], false), rec(['x'], [], false)), null) === false, 'unlock: a record with no solve on one skill: closed');
ok(W.unlocked(prog(rec(['lin-9'], [], false), null), null, { config: { which: { unlockAfter: ['lin-combine-first'] } } }) === true, 'unlock: the skills come from the config');
// (review fix i) a solve reached through the level-5 full solution never opens it; the record keeps those keys in fullKeys
const withFull = (clean, helped, fullKeys) => Object.assign(rec(clean, helped, false), { fullKeys });
ok(W.unlocked(prog(withFull([], ['lin-9'], ['lin-9']), rec(['lin-2'], [], false)), null) === false, 'unlock: a helped solve after the full solution does not count');
ok(W.unlocked(prog(withFull([], ['lin-9', 'pool-x'], ['lin-9']), rec(['lin-2'], [], false)), null) === true, 'unlock: another helped solve with no full solution counts');
ok(W.unlocked(prog(withFull(['lin-9'], ['lin-9'], ['lin-9']), withFull([], ['lin-2'], [])), null) === true, 'unlock: the same problem solved again alone counts');
ok(W.unlocked(prog(Object.assign(withFull([], ['lin-9'], ['lin-9']), { done: true }), rec(['lin-2'], [], false)), null) === true, 'unlock: a done skill counts whatever its solves');
{
  // through src/progress.js: two hint-5 solves keep it closed, then a hinted solve without hint 5 opens it
  const P = require('../src/progress.js');
  const skillsMap = require('../data/skills.json');
  const cat = P.catalog(skillsMap.skills || skillsMap, D.problems, D.typedSkillIds);
  let pr = P.init();
  const full = [{ kind: 'hint-4', asked: true }, { kind: 'hint-5', asked: true }];
  pr = P.step(cat, pr, { type: 'solved', key: 'lin-9', skills: ['lin-combine-first'], help: full, today: '2026-11-02' });
  pr = P.step(cat, pr, { type: 'solved', key: 'lin-2', skills: ['lin-vars-both-sides'], help: full, today: '2026-11-02' });
  ok(W.unlocked(pr, cat) === false, 'unlock, with the real record: two solves copied from the full solution keep it closed');
  pr = P.step(cat, pr, { type: 'solved', key: 'lin-10', skills: ['lin-vars-both-sides'], help: [{ kind: 'hint-2', asked: true }], today: '2026-11-02' });
  ok(W.unlocked(pr, cat) === false, 'unlock, with the real record: one skill still has only the full-solution solve');
  pr = P.step(cat, pr, { type: 'solved', key: 'pool-lin-combine-first-2', skills: ['lin-combine-first'], help: [], today: '2026-11-02' });
  ok(W.unlocked(pr, cat) === true, 'unlock, with the real record: a solve of each skill without the full solution opens it');
}

// ---- the mixed set
const SK = CFG.which.mixedSkills;
ok(st.pool.length >= 6 && st.pool.every((p) => SK.indexOf(p.skills[0]) >= 0 && /^Solve /.test(p.text)) && SK.every((id) => st.pool.some((p) => p.skills[0] === id)), `pool: ${st.pool.length} Solve problems across the three skills`);
ok(!st.pool.some((p) => D.problems.find((q) => q.id === p.id).story), 'pool: no word problems');
[2, 3, 4].forEach((n) => {
  const a = W.drawMixed(st.pool, 11, [], { config: { which: { mixedItems: n } } }), b = W.drawMixed(st.pool, 11, [], { config: { which: { mixedItems: n } } });
  ok(a.length === n && JSON.stringify(a) === JSON.stringify(b), `mixed set of ${n}: that size, the same for the same seed`);
  ok(new Set(a.map((p) => p.id)).size === n, `mixed set of ${n}: no repeats`);
  const skillsIn = new Set(a.map((p) => p.skills[0]));
  ok(skillsIn.size === Math.min(n, 3), `mixed set of ${n}: drawn across ${Math.min(n, 3)} skills (${[...skillsIn].join(', ')})`);
  a.forEach((p) => ok(p.legal.join() === W.legalMoves(p.text).join() && p.recommended === W.recommendedMove(p.text) && p.legal.indexOf(p.recommended) >= 0, `mixed ${p.id}: legal and recommended from the same functions`));
});
const seeds = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => W.drawMixed(st.pool, s, []).map((p) => p.id).join());
ok(new Set(seeds).size >= 4, `different seeds draw different sets (${new Set(seeds).size} of 8)`);
const avoid = st.pool.slice(0, 15).map((p) => p.id);
const drawn = W.drawMixed(st.pool, 3, avoid);
ok(drawn.length >= 1 && drawn.every((p) => avoid.indexOf(p.id) < 0), 'a problem solved this visit is never drawn');
ok(W.drawMixed(st.pool, 3, st.pool.map((p) => p.id)).length === 0, 'nothing left to draw: an empty set');
// (review fix l) every mixed problem already solved this visit: the start says so (finished with none), not the closing line
const empty = W.step(st, { type: 'start', avoid: st.pool.map((p) => p.id) });
ok(empty.effects.length === 1 && empty.effects[0].type === 'finished' && empty.effects[0].none === true && W.view(empty.state).none === true && W.view(empty.state).finished && W.view(empty.state).mixed === null,
  'an empty draw: the finished effect carries none, and the view says none');
ok(T.en['wm-mixed-none'] === 'Every mixed equation is already solved this visit.' && T.es['wm-mixed-none'] === 'Ya resolviste todas las ecuaciones mixtas de esta visita.', 'wm-mixed-none: the words in both languages');
ok(W.view(W.step(st, { type: 'start', avoid: [] }).state).none === false, 'a draw with problems: none is false');

// the mixed phase: pick before line 1 (any legal bin accepted), solved, next, finished, back to the sort
let m = W.step(st, { type: 'start', avoid: ['lin-1'] });
ok(m.state.phase === 'mixed' && m.effects[0].type === 'setProblem' && m.effects[0].count === CFG.which.mixedItems && m.effects[0].index === 0, 'start: the first mixed problem');
ok(m.effects[0].skills.length >= 1 && !m.effects[0].text.includes('2(x + 3) = 14'), 'start: skills on the problem, lin-1 avoided');
// (review fix j) the problem's bank id rides on the effect: the page keys the record by it, so the same equation solved in
// the mixed set and from the bank is one problem, never two
ok(m.effects[0].id === m.state.mixed.set[0].id && D.problems.some((q) => q.id === m.effects[0].id && q.text === m.effects[0].text), 'start: the setProblem effect carries the bank id of its equation');
noLeak(m.effects, 'start effects');
let mv = W.view(m.state);
ok(mv.mixed && mv.mixed.awaiting && mv.mixed.pick === null && mv.mixed.index === 0 && mv.mixed.text === m.effects[0].text, 'view: the move is awaited before line 1');
ok(W.step(m.state, { type: 'solved', clean: true }).effects.length === 0 && !W.step(m.state, { type: 'solved', clean: true }).state.mixed.results[0], 'solved before a problem is picked: nothing counted');
const p0 = m.effects[0];
let any = W.step(m.state, { type: 'move', bin: p0.legal[p0.legal.length - 1] });
ok(any.effects[0].type === 'feedback' && any.effects[0].verdict !== 'none' && any.effects[1] && any.effects[1].type === 'open', 'move: a legal bin is accepted and the sheet opens');
const notBin = W.bins.filter((b) => p0.legal.indexOf(b) < 0)[0];
if (notBin) {
  const nb = W.step(m.state, { type: 'move', bin: notBin });
  ok(nb.effects[0].verdict === 'none' && nb.effects[1].type === 'open', 'move: a bin that is not a first move here is said so, and the sheet still opens');
}
m = W.step(m.state, { type: 'move', bin: p0.recommended });
ok(m.effects[0].verdict === 'recommended' && W.view(m.state).mixed.pick === p0.recommended && !W.view(m.state).mixed.awaiting, 'move: the recommended bin is marked');
ok(W.step(m.state, { type: 'move', bin: 'combine' }).effects.length === 0, 'move: a second pick on the same problem does nothing');
const noAsk = W.step(W.init({ seed: 7, problems: D.problems, config: { which: { askMoveBeforeLine1: false } } }), { type: 'start', avoid: [] });
ok(W.view(noAsk.state).mixed.awaiting === false, 'askMoveBeforeLine1 false: the sheet is open right away');
m = W.step(m.state, { type: 'solved', clean: true });
ok(m.state.mixed.results[0].clean === true && W.view(m.state).mixed.solved, 'solved: counted once');
m = W.step(m.state, { type: 'solved', clean: false });
ok(m.state.mixed.results[0].clean === true, 'solved again: the first result stays');
let count = m.state.mixed.set.length, seen = [m.state.mixed.set[0].id];
for (let i = 1; i < count; i++) {
  m = W.step(m.state, { type: 'next' });
  ok(m.effects[0].type === 'setProblem' && m.effects[0].index === i, `next: problem ${i + 1} of ${count}`);
  seen.push(m.state.mixed.set[i].id);
  m = W.step(m.state, { type: 'move', bin: 'both-sides' });
  m = W.step(m.state, { type: 'solved', clean: i % 2 === 0 });
}
ok(new Set(seen).size === count, 'the mixed problems were all different');
m = W.step(m.state, { type: 'next' });
ok(m.effects[0].type === 'finished' && W.view(m.state).finished && W.view(m.state).mixed === null, 'after the last problem: finished');
noLeak(W.view(m.state), 'finished view');
// (step R8's review) the set's end says what the student did, from this count: skipped is not picked, picked is not solved
const all = W.view(m.state).tally;
ok(all.count === count && all.picked === count && all.solved === count && all.all === true, 'the count at the end: every problem picked and solved');
[[0, 0], [2, 1], [count, 0], [count - 1, count - 1]].forEach(([picks, solves]) => {
  let s = W.step(W.init({ seed: 7, problems: D.problems, config: {} }), { type: 'start', avoid: [] }).state;
  for (let i = 0; i < count; i++) {
    if (i < picks) s = W.step(s, { type: 'move', bin: 'combine' }).state;
    if (i < solves) s = W.step(s, { type: 'solved', clean: true }).state;
    s = W.step(s, { type: 'next' }).state;
  }
  const c = W.view(s).tally;
  ok(W.view(s).finished && c.count === count && c.picked === picks && c.solved === solves && c.all === false, `the count at the end: ${picks} picked and ${solves} solved of ${count} is said as it is (${JSON.stringify(c)})`);
});
ok(W.view(st).tally.count === 0 && W.view(st).tally.all === false, 'the count before a mixed set: nothing');
ok(W.mixedLeft(st, []) === st.pool.length && W.mixedLeft(st, st.pool.map((p) => p.id)) === 0 && W.mixedLeft(m.state, []) === st.pool.length - count,
  'another set is offered only while a problem not solved this visit is left');
const ts2 = W.teacherSummary(m.state);
ok(ts2.mixed.length === count && ts2.mixed[0].pick === W.binWords[p0.recommended] && ts2.mixed[0].verdict === 'recommended' && ts2.mixed[0].clean === true && ts2.mixed.every((r) => r.solved), 'teacher summary: one mixed row per problem with the pick and the result');
ok(!JSON.stringify(ts2).includes('Solve') && !JSON.stringify(ts2).includes('x ='), 'teacher summary: no problem text, no line of work');
const back = W.step(m.state, { type: 'sort' });
ok(back.state.phase === 'sort' && back.effects[0].type === 'focus' && W.view(back.state).picked === 10 && W.view(back.state).mixed === null, 'back to the sort: the picks are kept');
const again = W.step(back.state, { type: 'start', avoid: [] });
ok(again.effects[0].type === 'setProblem' && again.effects[0].text !== p0.text, 'mixed practice again: a new draw');
ok(again.state.mixed.set.every((p) => seen.indexOf(p.id) < 0), 'mixed practice again: none of the problems solved in the first round');
ok(JSON.stringify(st) === JSON.stringify(W.step(st, { type: 'start', avoid: [] }).state) === false && W.view(st).phase === 'sort', 'step never changes the record it is given');

// ---- the words: no numbers in the student's feedback (they never name the student's terms), both languages present
const KEYS = Object.keys(T.en).filter((k) => /^wm-|^tab-which$/.test(k));
ok(KEYS.length >= 30, `${KEYS.length} wm- strings`);
KEYS.forEach((k) => {
  ok(typeof T.es[k] === 'string' && T.es[k].trim(), `${k}: Spanish`);
  ok(!/\d/.test(T.en[k]) && !/\d/.test(T.es[k]), `${k}: no numbers in the words`);
});
['distribute', 'combine', 'both-sides'].forEach((b) => ok(T.en['wm-bin-' + b] && T.en['wm-nudge-' + b] && T.en['wm-none-' + b], `${b}: bin, nudge and not-here words`));

// ---- ES5 and no side channels
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'which.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'src/which.js is plain ES5');
ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)|setTimeout/.test(src), 'src/which.js: no DOM, storage, network or clock');
ok(/which:\s*\{/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'steps-config.js'), 'utf8')) && CFG.which.sortItems === 10 && CFG.which.mixedItems === 4 && !('mixedMin' in CFG.which) && CFG.which.passSort === 9 &&
  CFG.which.unlockAfter.join() === 'lin-combine-first,lin-vars-both-sides' && CFG.which.mixedSkills.join() === 'lin-combine-first,lin-vars-both-sides,lin-distribute' && CFG.which.askMoveBeforeLine1 === true, 'the config holds the numbers');

fails.forEach((f) => console.log('FAIL which: ' + f));
console.log(`Which move comes first?: ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
