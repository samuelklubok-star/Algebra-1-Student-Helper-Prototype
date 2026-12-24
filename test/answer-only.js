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
  ok(run({}, easy(false)) === 'done' && run({ answerOnly: true }, easy(false)) !== 'done' && run({ answerOnly: true }, easy(true)) === 'done', 'three solves with work finish a skill, three answers alone do not; with the switch on they do');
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
