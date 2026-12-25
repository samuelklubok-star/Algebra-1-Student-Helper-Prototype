'use strict';
// "Answer only" and answers tried without work (build step 2), in Node: src/steps.js ownLines / answerOnly /
// guessTried on hand cases and on every bank problem, and src/progress.js keeping the answer-only keys for the teacher
// card (the done rule unchanged) and the 'answer-guessing' flag. Run: node test/answer-only.js
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const NX = require('../src/steps.js');
const PG = require('../src/progress.js');
const D = require('../src/problems.js');
const skills = require('../data/skills.json');

let checks = 0, fails = 0;
function ok(cond, what, more) { checks++; if (!cond) { fails++; console.log('FAIL answer-only: ' + what + (more ? '  -- ' + more : '')); } }

// ---- 1. the helpers on hand cases
const T = 'Solve 5x − 7 = 3x + 9', SOL = ['2x − 7 = 9', '2x = 16', 'x = 8'];
const c = (lines, text) => S.check(text || T, lines);
ok(NX.answerOnly(c(['x = 8']), SOL) === true, 'the answer alone on a three-line problem is answer only');
ok(NX.answerOnly(c(['x = 8 is the answer']), SOL) === true, 'with words after it too (build step 1 reads it)');
ok(NX.answerOnly(c(['2x = 16', 'x = 8']), SOL) === false, 'one step and the answer is work');
ok(NX.answerOnly(c(['5x − 7 = 3x + 9', 'x = 8']), SOL) === true, 'a copy of the problem is not work');
// an Evaluate problem: the number put in for the letter is work, however it is spaced; the expression copied is not (C1)
const EV = 'Evaluate 4x + 8 for x = 5', EVS = ['4(5) + 8', '20 + 8', '28'];
ok(NX.answerOnly(c(['4 (5) + 8', '28'], EV), EVS) === false && NX.answerOnly(c(['4(5) + 8', '28'], EV), EVS) === false && NX.answerOnly(c(['28'], EV), EVS) === true, 'Evaluate: putting the number in is a step');
ok(NX.answerOnly(c(['(5x² + 6x) − (2x² + 5x − 3)', '3x² + x + 3'], 'Subtract 2x² + 5x − 3 from 5x² + 6x'), ['5x² + 6x − (2x² + 5x − 3)', '3x² + x + 3']) === false, 'Subtract A from B: writing B − (A) is a step');
ok(NX.answerOnly(c(['5x − 7=3x+9', 'x = 8']), SOL) === true, 'a copy of the problem with other spacing is not work either');
ok(NX.answerOnly(c(['add 7 to both sides', 'x = 8']), SOL) === true, 'a note about the step is not work');
ok(NX.answerOnly(c(['x = 8']), ['x = 8']) === false, 'a problem whose worked solution is one line is never answer only');
ok(NX.answerOnly(c(['x = 8']), null) === false, 'no worked solution: never answer only');
ok(NX.answerOnly(c(['x = 7']), SOL) === false, 'an answer that is not right is not a finished problem');
ok(NX.ownLines(c(['', '2x = 16', 'subtract 3 from both sides', 'x = 8'])).work === 2, 'own lines skip empty lines and notes');
ok(NX.guessTried(c(['x = 7'])) === 'x=7', 'a flagged answer alone is an answer tried');
ok(NX.guessTried(c(['x=7'])) === NX.guessTried(c(['x = 7'])), 'spacing makes no new answer');
ok(NX.guessTried(c(['7'])) === '7', 'a bare number is an answer tried');
ok(NX.guessTried(c(['2x = 10'])) === null, 'a flagged step that is not an answer is not one');
ok(NX.guessTried(c(['2x − 7 = 9', 'x = 7'])) === null, 'an answer after work is not one');
ok(NX.guessTried(c(['x = 8'])) === null, 'the right answer is not one');
const C = NX.answerOnlyConfig();
ok(C.minSolutionLines === 2 && C.guessTries === 2 && C.kinds.join() === 'statement,literal,expr', 'the config: ' + JSON.stringify(C));
ok(NX.answerOnly(c(['x = 8']), SOL, { config: { minSolutionLines: 4 } }) === false, 'the config moves the line (minSolutionLines 4)');

// ---- 2. every bank problem: its own last line alone is answer only exactly when the solution has 2+ lines; the whole
// solution never is
let bank = 0, alone = 0, never = 0;
D.problems.forEach((p) => {
  if (p.story || !p.solution || !p.solution.length) return;
  const text = p.target || p.text;
  let full, last;
  try { full = S.check(text, p.solution); last = S.check(text, [p.solution[p.solution.length - 1]]); } catch (e) { return; }
  if (!full.ok || full.state !== 'complete' || !C.kinds.includes(full.problem.kind)) return;
  bank++;
  const own = NX.ownLines(full).work;
  if (own > 1) ok(NX.answerOnly(full, p.solution) === false, p.id + ': its worked solution is not answer only');
  if (last.ok && last.state === 'complete') {
    const want = p.solution.length >= C.minSolutionLines;
    ok(NX.answerOnly(last, p.solution) === want, p.id + ': its last line alone is ' + (want ? '' : 'not ') + 'answer only');
    if (want) alone++; else never++;
  }
});

// ---- 2b. step C1, item 1: answers tried with no work, then a line that only says the problem again, then the answer
// (the open path of the brief). answerOnly() calls that work, because it is two lines; noStep() says there is no step.
{
  const E = '2x + 3 = 11', ES = ['2x = 8', 'x = 4'];
  const none = (lines, why, text, sol) => { const r = c(lines, text || E); ok(r.state === 'complete' && NX.noStep(r, sol || ES) === true, `no step: ${JSON.stringify(lines)} (${why})`); };
  const step = (lines, why, text, sol) => { const r = c(lines, text || E); ok(r.state === 'complete' && NX.noStep(r, sol || ES) === false, `a step: ${JSON.stringify(lines)} (${why})`); };
  ok(NX.answerOnly(c(['3 + 2x = 11', 'x = 4'], E), ES) === false, 'a line that says the problem in other words is not "answer only" by itself');
  none(['x = 4'], 'the answer alone');
  none(['2x + 3 = 11', 'x = 4'], 'a copy of the problem');
  none(['3 + 2x = 11', 'x = 4'], 'the terms in another order');
  none(['11 = 2x + 3', 'x = 4'], 'the sides swapped');
  none(['(2x + 3) = 11', 'x = 4'], 'parentheses added');
  none(['2*x + 3 = 11', 'x = 4'], 'a times sign written');
  none(['2x + 3 = 11', '3 + 2x = 11', '11 = 3 + 2x', 'x = 4'], 'three ways of saying it');
  none(['x + x + 3 = 11', 'x = 4'], 'a term written as a sum');
  none(['2x + 3 = 5 + 6', 'x = 4'], 'a number written as a sum');
  none(['4 = x', 'x = 4'], 'the answer said twice, sides swapped');
  none(['x = 4', 'x = 4'], 'the answer twice');
  step(['2x = 8', 'x = 4'], 'one step');
  step(['2x + 3 - 3 = 11 - 3', 'x = 4'], 'the same number taken from both sides, written out');
  step(['3 + 2x = 11', '2x = 8', 'x = 4'], 'said again, then a step');
  step(['3x + 5x = 16', 'x = 2'], 'a term moved', '3x + 5x + 4 = 20', ['8x + 4 = 20', '8x = 16', 'x = 2']);
  step(['8x + 4 = 20', 'x = 2'], 'like terms combined', '3x + 5x + 4 = 20', ['8x + 4 = 20', '8x = 16', 'x = 2']);
  none(['(2 + 3 · 4)', '14'], 'parentheses added to an expression', 'Simplify 2 + 3 · 4', ['2 + 12', '14']);
  none(['3 > x + 1', 'x < 2'], 'an inequality with its sides swapped', 'Solve x + 1 < 3', ['x + 1 - 1 < 3 - 1', 'x < 2']);
  step(['3x − x + 5 + 2', '2x + 7'], 'the like terms of an expression put together', 'Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2', '2x + 7']);
  step(['4(5) + 8', '28'], 'the number put in for the letter', 'Evaluate 4x + 8 for x = 5', ['4(5) + 8', '20 + 8', '28']);
  step(['2 + 12', '14'], 'one part worked out: the checker is sure of no move on this problem, so any new line is a step', 'Simplify 2 + 3 · 4', ['2 + 12', '14']);
  // (found by the browser check: real work the checker can't name as one move was called no step)
  const V = '5x − 7 = 3x + 9', VS = ['2x − 7 = 9', '2x = 16', 'x = 8'];
  step(['3x + 9 = 5x − 7', '2x − 7 = 9', 'x = 8'], 'a step under the problem said the other way round, with its sides swapped back', V, VS);
  step(['9 = 2x − 7', 'x = 8'], 'a step written with its sides swapped', V, VS);
  step(['16 = 2x', 'x = 8'], 'two moves in one line, sides swapped', V, VS);
  step(['2x − 1 = 0 or x + 3 = 0', 'x = 1/2 or x = −3'], 'the factors set to zero, the factoring not written', 'Solve 2x² + 5x − 3 = 0', ['(2x − 1)(x + 3) = 0', '2x − 1 = 0 or x + 3 = 0', 'x = 1/2 or x = −3']);
  step(['20 + 8', '28'], 'the number put in and a product worked out', 'Evaluate 4x + 8 for x = 5', ['4(5) + 8', '20 + 8', '28']);
  step(['9 + 6y = 57', 'y = 8'], 'a product worked out', 'Solve 3(3) + 6y = 57', ['9 + 6y = 57', '6y = 48', 'y = 8']);
  none(['3x + 9 = 5x − 7', 'x = 8'], 'the brief\'s own case', V, VS);
  none(['9 + 3x = 5x − 7', '5x − 7 = 9 + 3x', 'x = 8'], 'said twice', V, VS);
  none(['8 ≤ x', 'x ≥ 8'], 'an inequality\'s answer said the other way round', 'Solve 37 ≤ 5x − 3', ['40 ≤ 5x', '8 ≤ x', 'x ≥ 8']);
  ok(NX.noStep(c(['x = 7'], E), ES) === false && NX.noStep(null, ES) === false, 'work that is not finished is not asked');
  // a guess under a line that only says the problem again is a guess too; one under a step is a slip
  const said = (lines, text) => NX.guessSaid(c(lines, text || E));
  ok(said(['x = 5']) && said(['2x + 3 = 11', 'x = 5']) && said(['3 + 2x = 11', 'x = 5']) && said(['3 + 2x = 11', '11 = 3 + 2x', 'x = 5']), 'guessSaid: the answer tried alone, or under the problem said again');
  ok(!said(['2x = 8', 'x = 5']) && !said(['3 + 2x = 11', '2x = 8', 'x = 5']) && !said(['2x = 14']) && !said(['3 + 2x = 11', '2x = 14']) && !said(['x = 4']) && !said(['3 + 2x = 11', 'x = 4']), 'guessSaid: not under a step, not a line that is no answer, not the right answer');
  // the fairness rule on the whole bank: a problem's own worked solution always holds a step
  let sols = 0;
  D.problems.forEach((p) => {
    if (p.story || !p.solution || p.solution.length < C.minSolutionLines) return;
    const r = S.check(p.target || p.text, p.solution);
    if (!r.ok || r.state !== 'complete' || !C.kinds.includes(r.problem.kind)) return;
    sols++;
    ok(NX.noStep(r, p.solution) === false, p.id + ': its worked solution holds a step');
    const last = S.check(p.target || p.text, [p.solution[p.solution.length - 1]]);
    if (last.ok && last.state === 'complete') ok(NX.noStep(last, p.solution) === true, p.id + ': its last line alone holds none');
  });
  ok(sols > 200, 'worked solutions looked at: ' + sols);
  // and one real line of it is enough: every line of a worked solution, as written or with its sides swapped, alone or
  // under the problem said the other way round, then the answer. Left out: the problem or the answer said again
  const TURN = { '=': '=', '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
  const turn = (s) => { const m = String(s).match(/^([^=<>≤≥]+)(=|<|>|≤|≥)([^=<>≤≥]+)$/); return m ? m[3].trim() + ' ' + TURN[m[2]] + ' ' + m[1].trim() : null; };
  const sq = (x) => (x ? S.normalize(String(x)).replace(/\s+/g, '') : '#');
  let one = 0; const off = [];
  D.problems.forEach((p) => {
    const sol = p.solution || [], text = p.target || p.text;
    if (p.story || sol.length < C.minSolutionLines) return;
    const P = S.analyzeProblem(text);
    if (!P.ok || !C.kinds.includes(P.kind)) return;
    const last = sol[sol.length - 1], said = P.kind === 'statement' ? turn(P.body) : null;
    sol.slice(0, -1).forEach((l) => [l, turn(l)].forEach((line) => [null, said].forEach((first) => {
      if (!line || [P.body, turn(P.body), last, turn(last)].some((x) => sq(x) === sq(line))) return;
      const lines = (first ? [first] : []).concat([line, last]), r = S.check(text, lines);
      if (!r.ok || r.state !== 'complete') return;
      one++;
      if (NX.noStep(r, sol)) off.push(p.id + ' ' + JSON.stringify(lines));
    })));
  });
  // expr-11's first line spreads one factor over the other and is neither a named move nor the problem again; the three
  // compound inequalities' line is the answer read from right to left
  const known = ['expr-11', 'pool-lin-ineq-compound-7', 'pool-lin-ineq-compound-8', 'pool-lin-ineq-compound-9'];
  ok(one > 1200 && off.every((x) => known.includes(x.split(' ')[0])), 'one real line is a step in ' + one + ' works: ' + off.join(' | ').slice(0, 600));
}

// ---- 3. the record. Changed on purpose (step C1, item 1): this section said an answer-only solve counts toward done like
// any other (the choice of December 2026). It is practice now, and the same problem checked again with a step counts. The
// older rule is one switch away (progress.answerOnlyCounts: true), and section 3b keeps the older checks under it.
const cat = PG.catalog(skills, D.problems, D.typedSkillIds);
const sk = 'lin-vars-both-sides';
const AO = { type: 'solved', key: 'lin-2', skills: [sk], help: [], answerOnly: true, today: '2026-12-24' };
const plain = PG.step(cat, null, { type: 'solved', key: 'lin-2', skills: [sk], help: [] });
ok(PG.config.answerOnlyCounts === false, 'progress.answerOnlyCounts is false in src/tree-config.js');
let st = PG.step(cat, null, AO), v = PG.view(cat, st, sk), H;
ok(v.clean === 0 && v.helped === 0 && v.answerOnly === 1 && v.varied === 0 && v.spaced === 0, 'an answer with no work counts nothing toward done, and is not called help: ' + JSON.stringify([v.clean, v.helped, v.answerOnly]));
H = PG.handoff(cat, st, {});
ok(H.totals.alone === 1 && H.totals.helped === 0 && H.totals.answerOnly === 1 && H.short.totals.answerOnly === 1, 'the card still says finished alone, with the answer only: ' + JSON.stringify(H.totals));
ok(H.rows.length === 1 && H.rows[0].alone === 1 && H.rows[0].helped === 0 && H.rows[0].answerOnly === 1, 'and so does its row: ' + JSON.stringify(H.rows[0]));
ok(PG.tutor(cat, st).gaps.length === 0, 'an answer with no work is no gap where help was needed');
st = PG.step(cat, st, { type: 'solved', key: 'lin-2', skills: [sk], help: [] });
H = PG.handoff(cat, st, {});
ok(H.totals.answerOnly === 0 && H.totals.alone === 1 && H.rows[0].answerOnly === undefined && PG.view(cat, st, sk).clean === 1, 'the same problem solved again with work counts, once, and the mark is gone');
const ws = PG.step(cat, PG.step(cat, null, AO), { type: 'work-shown', key: 'lin-2', skills: [sk], help: [] });
ok(PG.handoff(cat, ws, {}).totals.answerOnly === 0 && PG.handoff(cat, ws, {}).totals.alone === 1, 'a step added and checked again (work-shown) takes the mark off');
ok(JSON.stringify(PG.view(cat, ws, sk)) === JSON.stringify(PG.view(cat, plain, sk)), 'and the solve counts exactly like one with work from the start');
ok(PG.view(cat, PG.step(cat, PG.step(cat, null, AO), { type: 'work-shown', key: 'lin-2' }), sk).clean === 0, 'a work-shown event that names no skills counts nothing');
st = PG.step(cat, st, { type: 'solved', key: 'lin-3', skills: [sk], help: [{ kind: 'hint-1', asked: true }], answerOnly: true });
ok(PG.handoff(cat, st, {}).totals.answerOnly === 0 && PG.view(cat, st, sk).helped === 1, 'a solve with help is never counted as answer only');
H = PG.handoff(cat, plain, {});
ok(H.totals.answerOnly === 0 && !('answerOnly' in H.rows[0]), 'a visit with none: no answer-only words on the rows');
// three answers with no work never finish a skill that three solves with work finish
{
  const run = (extra, opts) => { let s = null; ['a', 'b', 'c'].forEach((k) => { s = PG.step(cat, s, Object.assign({ type: 'solved', key: k, skills: ['found-integer-add-sub'], help: [], mixed: true, today: '2026-12-24' }, extra), opts); }); return PG.status(cat, PG.step(cat, s, { type: 'explained', skills: ['found-integer-add-sub'], named: true, today: '2026-12-24' }, opts), 'found-integer-add-sub', '2026-12-24', opts); };
  const easy = (on) => ({ config: { answerOnlyCounts: on, done: { spaced: { need: 0 } } } });
  // (step C2, on purpose: a rule met in one visit is "done today"; with progress.done.laterDay false it is done, as before)
  ok(run({}, easy(false)) === 'today' && !PG.isDone(run({ answerOnly: true }, easy(false))) && run({ answerOnly: true }, easy(true)) === 'today', 'three solves with work finish a skill, three answers alone do not; with the switch on they do');
  const older = (on) => ({ config: { answerOnlyCounts: on, done: { spaced: { need: 0 }, laterDay: false } } });
  ok(run({}, older(false)) === 'done' && !PG.isDone(run({ answerOnly: true }, older(false))) && run({ answerOnly: true }, older(true)) === 'done', 'both switches of the step set the other way: three answers alone finish a skill, and it is done at once');
  // an answer with no work on a later day does not finish a "done today" skill for good; a solve with work does, and so
  // does the answer once the student adds a step (work-shown)
  const F = 'found-integer-add-sub', NEXT = '2026-12-25', O = easy(false);
  let s = null; ['a', 'b', 'c'].forEach((k) => { s = PG.step(cat, s, { type: 'solved', key: k, skills: [F], help: [], mixed: true, today: '2026-12-24' }, O); });
  s = PG.step(cat, s, { type: 'explained', skills: [F], named: true, today: '2026-12-24' }, O);
  const st1 = (x) => PG.status(cat, x, F, NEXT, O), bare = PG.step(cat, s, { type: 'solved', key: 'd', skills: [F], help: [], answerOnly: true, today: NEXT }, O);
  ok(st1(s) === 'refresh' && st1(bare) === 'refresh', 'the next day it is ready for a refresh, and an answer with no work leaves it so');
  ok(st1(PG.step(cat, s, { type: 'solved', key: 'd', skills: [F], help: [], today: NEXT }, O)) === 'done' && st1(PG.step(cat, bare, { type: 'work-shown', key: 'd', skills: [F], help: [], today: NEXT }, O)) === 'done', '... a solve with work finishes it for good, and so does the same answer once a step is added');
}
// ---- 3b. progress.answerOnlyCounts: true brings the older counting back (these are the checks of before step C1; the
// proof over random events, and against a record of the older code, is in test/progress.js section 4c1)
{
  const ON = { config: { answerOnlyCounts: true } }, OLD = { type: 'solved', key: 'lin-2', skills: [sk], help: [], answerOnly: true };
  let o = PG.step(cat, null, OLD, ON);
  const pl = PG.step(cat, null, { type: 'solved', key: 'lin-2', skills: [sk], help: [] }, ON);
  ok(o.skills[sk].clean.includes('lin-2') && (o.skills[sk].answerOnly || []).join() === 'lin-2', 'switch on: an answer-only solve counts and is kept: ' + JSON.stringify(o.skills[sk].answerOnly));
  ok(JSON.stringify(PG.view(cat, o, sk, null, ON)) === JSON.stringify(PG.view(cat, pl, sk, null, ON)), 'switch on: the node view (the done rule) is the same as a solve with work');
  ok(PG.handoff(cat, o, {}).totals.alone === 1 && PG.handoff(cat, o, {}).totals.answerOnly === 1 && PG.handoff(cat, o, {}).rows[0].answerOnly === 1, 'switch on: the card counts it');
  const w2 = PG.step(cat, o, { type: 'work-shown', key: 'lin-2', skills: [sk], help: [] }, ON);
  ok(PG.handoff(cat, w2, {}).totals.answerOnly === 0 && PG.handoff(cat, w2, {}).totals.alone === 1 && JSON.stringify(PG.view(cat, w2, sk, null, ON)) === JSON.stringify(PG.view(cat, pl, sk, null, ON)), 'switch on: a work-shown event takes the mark off, keeps the solve and moves nothing else');
  o = PG.step(cat, o, { type: 'solved', key: 'lin-2', skills: [sk], help: [] }, ON);
  ok(PG.handoff(cat, o, {}).totals.answerOnly === 0, 'switch on: solved again with work: the mark is gone');
}

// ---- 4. the flag for answers tried with no work
H = PG.handoff(cat, plain, { guessing: { [sk]: 1 } });
ok(H.rows[0].flags.includes('answer-guessing') && H.rows[0].suggest === 'show-one-step', 'the flag and its move: ' + JSON.stringify(H.rows[0]));
H = PG.handoff(cat, null, { guessing: { [sk]: 1 } });
ok(H.rows.length === 1 && H.rows[0].id === sk, 'a skill with answers tried and nothing else gets a row');
ok(PG.handoff(cat, plain, {}).rows[0].flags.length === 0, 'no answers tried: no flag');

// ---- 5. plain ES5 where the rules say so
['src/steps.js', 'src/progress.js', 'src/steps-config.js'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  ok(!/\b(?:let|const|class)\s|=>|`/.test(src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/"(?:[^"\\\n]|\\.)*"/g, '""')), f + ' stays plain ES5');
});

console.log(`Answer only: ${bank} bank problems read; the last line alone is answer only on ${alone}, not on ${never} (one-line solutions); ${checks} checks: ${fails ? fails + ' failed' : 'all pass'}`);
process.exit(fails ? 1 : 0);
