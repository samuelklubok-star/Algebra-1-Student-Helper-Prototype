/*
 * Checks the rules of "a short review at the start of a session" (src/review.js; six improvements, Part 2, item 4) in Node.
 * Usage: node test/review.js
 *
 *  - when a review is due: done skills last fresh at least review.minDays days ago, oldest first; nothing due, no review;
 *  - the picks, on hand-made records: review.count questions, never two from a skill, one slot saved for a skill whose
 *    freshness is the save code's day (the later-day check), the rest oldest first, branches interleaved, never a
 *    question a guess can answer, always a worked solution of two lines or more, never a key used this visit, a plain
 *    problem before a story, the same picks for the same seed;
 *  - every problem that can be picked, for every skill that can be finished: the engine takes its final answer as
 *    finished and every line of its solution checks out; every move named is in data/moves.json (prints how many skills
 *    have at least one review problem, how many at least two, and the skills with none);
 *  - the flow on scripted students (all right; a miss, then the redo right; a miss, then the redo not yet; unreadable,
 *    then right; unreadable twice; "Not today", then the second offer; stopping in the middle), with the progress
 *    record following each 'reviewed' effect, and a random-student fuzz that never throws and never changes the record
 *    it is given;
 *  - the teacher summary holds skill ids and true / false only;
 *  - plain ES5; no DOM, storage, clock or network.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const PG = require('../src/progress.js');
const DG = require('../src/diagnostic.js');
const SC = require('../src/savecode.js');
const CFG = require('../src/tree-config.js');
const SKILLS = require('../data/skills.json');
const MOVES = require('../data/moves.json');
const RV = require('../src/review.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const R = CFG.review;
const cat = PG.catalog(SKILLS, D.problems, D.typedSkillIds);
const byProblem = Object.fromEntries(D.problems.map((p) => [p.id, p]));
const moveIds = new Set(MOVES.map((m) => m.id));
const unitOf = (id) => cat.byId[id].unit;
const textOf = (p) => (p.story ? p.target : p.text);
const TODAY = '2026-11-12', CODE = '2026-11-05', WEEK = '2026-10-29', OLD = '2026-10-22';
const OPTS = { problems: D.problems, seed: 1, codeDay: CODE };
// a hand-made record: [[skill, the day it was last fresh], ...], each restored as a save code would
function record(list) {
  let st = PG.init();
  list.forEach(([id, on]) => { st = PG.step(cat, st, { type: 'restore', id, doneOn: on, freshOn: on }); });
  return st;
}
// pick() never changes what it is given
function pick(st, today, opts) {
  const before = JSON.stringify(st), o = Object.assign({}, OPTS, opts || {}), optsBefore = JSON.stringify(o);
  const qs = RV.pick(cat, st, today || TODAY, o);
  ok(JSON.stringify(st) === before && JSON.stringify(o) === optsBefore, 'pick() changed the record or the options it was given');
  return qs;
}

// ---------------------------------------------------------------- 0. the config
ok(R && R.minDays === 1 && R.count === 3 && R.xp === 2 && R.redo === true && R.laterDaySlots === 1, `the review section: minDays 1, count 3, xp 2, redo true, laterDaySlots 1 (${JSON.stringify(R)})`);
ok(R.minLines === 2 && R.preferLines === 3 && R.retries === 1 && same(R.levels, [2, 1, 3]) && same(R.skipKinds, []), 'the review section: minLines 2, preferLines 3, retries 1, levels 2 then 1 then 3, no extra kinds left out');
ok(RV.config === CFG.review && R.xp > 0 && R.xp < CFG.game.xp.solvedWithHelp, 'the review XP is small: less than a problem solved with help');

// ---------------------------------------------------------------- 1. which problems can be picked (the test's own rule)
// A bank or pool problem whose main skill is the skill, with a worked solution of minLines lines or more, not one a
// guess can answer, and not a warm-up (`warmOnly`, step A2: arithmetic, not the skill's own question). Of those: plain
// problems before stories, then the level the config prefers.
const GUESS = CFG.diagnostic.guessKinds;
const fair = (p) => !p.warmOnly && Array.isArray(p.solution) && p.solution.length >= R.minLines && !!textOf(p) && !DG.guessable(textOf(p), GUESS);
const pickable = {};
cat.ids.forEach((id) => { pickable[id] = cat.byId[id].main.map((pid) => byProblem[pid]).filter(fair); });
const levelRank = (p) => { const k = R.levels.indexOf(typeof p.level === 'number' ? p.level : R.levels[0]); return k < 0 ? R.levels.length : k; };
// the best group of a list: plain before story, then a solution of preferLines lines or more (the Part 2 decision: a
// two-line solution only when the skill has no other left), then the preferred level
function best(list, prefer) {
  if (!list.length) return [];
  const want = typeof prefer === 'number' ? prefer : R.preferLines;
  const plain = list.filter((p) => !p.story), kind = plain.length ? plain : list, long = kind.filter((p) => p.solution.length >= want), pool = long.length ? long : kind;
  const top = Math.min(...pool.map(levelRank));
  return pool.filter((p) => levelRank(p) === top);
}
const WITH = cat.ids.filter((id) => pickable[id].length >= 1), WITH2 = cat.ids.filter((id) => pickable[id].length >= 2), NONE = cat.ids.filter((id) => !pickable[id].length);
ok(WITH.length >= 120 && WITH2.length >= 120, `at least 120 skills have a review problem, and a second one for the redo (${WITH.length}, ${WITH2.length})`);
// the skills with none: every question of theirs is a guess (the check-up never asks them either), or a one-line answer
NONE.forEach((id) => {
  const main = cat.byId[id].main.map((pid) => byProblem[pid]);
  ok(main.every((p) => DG.guessable(textOf(p), GUESS) || p.solution.length < R.minLines), `${id} has no review problem: each of its problems is a guess or has a one-line solution`);
});

// ---------------------------------------------------------------- 2. when a review is due
{
  const A = 'found-integer-add-sub', B = 'lin-two-step', C = 'expr-binomial-product', E = 'found-distribute';
  let st = record([[A, CODE], [B, OLD], [C, WEEK], [E, TODAY]]);
  ok(same(RV.due(cat, st, TODAY), [B, C, A]), `due: oldest first, a skill fresh today is not due (${RV.due(cat, st, TODAY)})`);
  ok(same(RV.due(cat, st, CODE), [B, C]), 'due on the code\'s own day: only the older skills (minDays 1)');
  ok(same(RV.due(cat, st, '2026-11-06'), [B, C, A]), 'one day later the code-day skill is due too');
  ok(same(RV.due(cat, st, TODAY, { config: { minDays: 8 } }), [B, C]) && same(RV.due(cat, st, TODAY, { config: { minDays: 30 } }), []), 'minDays comes from the config');
  ok(same(RV.due(cat, st, TODAY, { skip: [B] }), [C, A]), 'a skill reviewed this visit (skip) is not due again');
  ok(same(RV.due(cat, PG.init(), TODAY), []) && same(RV.due(cat, st, null), []) && same(RV.due(cat, st, 'today'), []), 'nothing done, or no date: nothing due');
  // ties keep the map's order
  const tie = record([['lin-two-step', OLD], ['found-distribute', OLD], ['found-gcf', OLD]]);
  ok(same(RV.due(cat, tie, TODAY), ['found-gcf', 'found-distribute', 'lin-two-step']), `equally old: the map's order (${RV.due(cat, tie, TODAY)})`);
  // a skill that is not done is never due, however old its tries are
  let nd = PG.step(cat, PG.init(), { type: 'solved', key: 'k1', skills: [A], help: [], today: OLD });
  ok(!nd.skills[A].done && same(RV.due(cat, nd, TODAY), []), 'a skill not done yet is never due');
  // a done skill with no date (marked done without one) is not due: nothing says how old it is
  let noDate = PG.step(cat, PG.init(), { type: 'mark-done', id: A, source: 'tutor' });
  ok(noDate.skills[A].done && same(RV.due(cat, noDate, TODAY), []), 'a done skill with no date is not due');
  ok(same(pick(PG.init()), []) && same(pick(record([[A, TODAY]])), []), 'nothing due: no questions, so no review');
  ok(same(pick(record([[A, CODE]]), CODE), []), 'a code made today: nothing is a day old, no review');
}

// ---------------------------------------------------------------- 3. the picks
const freshOf = (st, id) => st.skills[id].freshOn;
// every rule a list of questions must keep, whatever the record
function checkPicks(st, qs, opts, tag) {
  const o = Object.assign({}, OPTS, opts || {}), RR = Object.assign({}, R, (o.config || {})), count = typeof o.count === 'number' ? o.count : RR.count;
  const dueIds = RV.due(cat, st, o.today || TODAY, o), used = o.used || {}, isUsed = (id) => (Array.isArray(used) ? used.includes(id) || used.includes('problem:' + id) : !!(used[id] || used['problem:' + id]));
  ok(qs.length <= count, `${tag}: at most ${count} questions (${qs.length})`);
  ok(new Set(qs.map((q) => q.skill)).size === qs.length, `${tag}: never two questions from one skill`);
  const ids = qs.map((q) => q.id).concat(qs.filter((q) => q.alt).map((q) => q.alt.id));
  ok(new Set(ids).size === ids.length, `${tag}: no problem twice, as a question or a redo`);
  const left = (id) => pickable[id].filter((p) => !isUsed(p.id));
  qs.forEach((q) => {
    const p = byProblem[q.id];
    ok(dueIds.includes(q.skill), `${tag}: ${q.skill} is due`);
    ok(!!p && p.skills[0] === q.skill && fair(p), `${tag}: ${q.id} is a problem of ${q.skill} with a full solution that is not a guess`);
    ok(!isUsed(q.id), `${tag}: ${q.id} was not used this visit`);
    ok(q.check === textOf(p) && q.key === p.id && q.branch === unitOf(q.skill) && q.redo === false, `${tag}: ${q.id} carries the text the engine reads, its key and its branch`);
    ok(p.story ? (q.story === p.story && q.text === null) : (q.text === p.text && q.story === null), `${tag}: ${q.id} carries the words to show`);
    ok(best(left(q.skill), RR.preferLines).some((x) => x.id === q.id), `${tag}: ${q.id} is a plain problem, with ${RR.preferLines} lines or more when ${q.skill} has such a one left, at the preferred level`);
    ok(same(q.worked.map((w) => w.line), p.solution) && q.worked.every((w, i) => w.n === i + 1 && (w.move === null || moveIds.has(w.move))), `${tag}: ${q.id} carries its own solution, each line with a move from data/moves.json or none`);
    if (q.alt) {
      const a = byProblem[q.alt.id];
      ok(a && a.id !== p.id && a.skills[0] === q.skill && fair(a) && !isUsed(a.id) && q.alt.redo === true && q.alt.alt === null && q.alt.skill === q.skill, `${tag}: the redo for ${q.skill} is another problem of the skill by the same rules (${q.alt.id})`);
      ok(best(left(q.skill).filter((x) => x.id !== p.id), RR.preferLines).some((x) => x.id === a.id), `${tag}: the redo ${a.id} is the best kind of problem left for ${q.skill}`);
    } else ok(left(q.skill).length === 1, `${tag}: ${q.skill} has no redo only when it has no other problem left`);
  });
  // the later-day slot, then the oldest first: every other chosen skill is at least as old as every due skill left out
  const slots = o.codeDay ? Math.min(RR.laterDaySlots, count) : 0, later = qs.filter((q) => q.laterDay), rest = qs.filter((q) => !q.laterDay);
  const canLater = dueIds.filter((id) => freshOf(st, id) === o.codeDay && left(id).length > 0);
  ok(later.length === Math.min(slots, canLater.length), `${tag}: ${Math.min(slots, canLater.length)} later-day question(s) (${later.length})`);
  ok(later.every((q) => freshOf(st, q.skill) === o.codeDay), `${tag}: the later-day question is on a skill whose freshness is the code's day`);
  const chosen = new Set(qs.map((q) => q.skill)), out = dueIds.filter((id) => !chosen.has(id) && left(id).length > 0);
  ok(rest.every((q) => out.every((id) => freshOf(st, q.skill) <= freshOf(st, id))), `${tag}: the other questions are on the oldest skills that have a problem`);
  ok(qs.length === Math.min(count, dueIds.filter((id) => left(id).length > 0).length), `${tag}: every slot is filled while a due skill has a problem (${qs.length})`);
  // interleaved: two in a row are from the same branch only when no other branch is left
  qs.forEach((q, i) => { if (i && qs[i - 1].branch === q.branch) ok(qs.slice(i).every((x) => x.branch === q.branch), `${tag}: questions ${i} and ${i + 1} are both ${q.branch} while another branch waits`); });
  const perBranch = {};
  qs.forEach((q) => { perBranch[q.branch] = (perBranch[q.branch] || 0) + 1; });
  if (qs.length && Math.max(...Object.values(perBranch)) <= Math.ceil(qs.length / 2)) ok(qs.every((q, i) => !i || qs[i - 1].branch !== q.branch), `${tag}: no two in a row from one branch (${qs.map((q) => q.branch)})`);
  return qs;
}
const run = (st, opts, tag) => checkPicks(st, pick(st, (opts && opts.today) || TODAY, opts), opts, tag);

{
  // (a) oldest first and the later-day slot
  const st = record([['found-integer-add-sub', OLD], ['found-distribute', OLD], ['lin-two-step', OLD], ['lin-distribute', OLD], ['expr-binomial-product', WEEK], ['quad-zero-product', CODE], ['sys-substitution', CODE]]);
  const qs = run(st, {}, 'oldest first');
  ok(qs.length === 3 && qs.filter((q) => q.laterDay).length === 1 && ['quad-zero-product', 'sys-substitution'].includes((qs.find((q) => q.laterDay) || {}).skill), 'three questions, one of them the later-day check of a code-day skill');
  ok(qs.filter((q) => !q.laterDay).every((q) => freshOf(st, q.skill) === OLD), 'the other two are from the oldest skills');
  // equally old skills: a branch not chosen yet first, so the two oldest come from two branches
  ok(new Set(qs.map((q) => q.branch)).size === 3, `the two oldest come from two branches, not both from one (${qs.map((q) => q.branch)})`);
  // no code this visit: no later-day slot, all three the oldest
  const none = run(st, { codeDay: null }, 'no code');
  ok(none.length === 3 && none.every((q) => !q.laterDay && freshOf(st, q.skill) === OLD), 'with no save code this visit, every question is on the oldest skills');
  // the later-day slot only when such a skill is due
  const noRecent = run(record([['found-integer-add-sub', OLD], ['lin-two-step', OLD], ['expr-binomial-product', WEEK], ['quad-zero-product', WEEK]]), {}, 'no code-day skill');
  ok(noRecent.length === 3 && noRecent.every((q) => !q.laterDay), 'no skill from the code\'s day: no later-day question, three from the oldest');
  // the number of slots is the config's
  ok(run(st, { config: { laterDaySlots: 0 } }, 'no slot').every((q) => !q.laterDay), 'laterDaySlots 0: no later-day question');
  ok(run(st, { config: { laterDaySlots: 2 } }, 'two slots').filter((q) => q.laterDay).length === 2, 'laterDaySlots 2: two later-day questions');
  ok(run(st, { count: 1 }, 'count 1').length === 1 && run(st, { count: 1 }, 'count 1').every((q) => q.laterDay), 'one question only: it is the later-day check');
  // (b) count: the config's, or the caller's ("Today's session" asks two); fewer when fewer skills are due
  ok(run(st, { count: 2 }, 'count 2').length === 2 && run(st, { config: { count: 5 } }, 'count 5').length === 5 && run(st, { count: 0 }, 'count 0').length === 0, 'the number of questions: the config\'s, or the caller\'s');
  ok(run(record([['lin-two-step', OLD], ['found-distribute', WEEK]]), {}, 'two due').length === 2, 'two skills due: two questions');
  // (c) the seed: the same seed gives the same questions; other seeds give other problems
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const a = run(st, { seed }, `seed ${seed}`), b = pick(st, TODAY, { seed });
    ok(same(a, b), `seed ${seed}: the same picks twice`);
    seen.add(a.map((q) => q.id).join());
  }
  ok(seen.size >= 6, `other seeds give other questions (${seen.size} different sets from 12 seeds)`);
  ok(same(pick(st, TODAY, { seed: 'visit-a' }), pick(st, TODAY, { seed: 'visit-a' })), 'a seed may be a word too');
}
{
  // (d) interleaved branches: many skills equally old, in two branches
  const st = record([['found-integer-add-sub', OLD], ['found-integer-mult-div', OLD], ['found-distribute', OLD], ['found-gcf', OLD], ['lin-two-step', OLD], ['lin-distribute', OLD]]);
  for (let seed = 1; seed <= 10; seed++) {
    const qs = run(st, { seed, codeDay: null }, `two branches, seed ${seed}`);
    ok(qs.length === 3 && qs[0].branch !== qs[1].branch && qs[1].branch !== qs[2].branch, `two branches: the three questions alternate (${qs.map((q) => q.branch)})`);
  }
  // one branch only: three from it, in a row (there is no other)
  const one = run(record([['found-integer-add-sub', OLD], ['found-integer-mult-div', OLD], ['found-distribute', OLD], ['found-gcf', OLD]]), {}, 'one branch');
  ok(one.length === 3 && one.every((q) => q.branch === 'foundations'), 'one branch only: three questions from it');
  // interleave() itself, on made-up lists
  const br = (s) => s.split('').map((b, i) => ({ branch: b, i }));
  const order = (s) => RV.interleave(br(s)).map((q) => q.branch).join('');
  ok(order('AAB') === 'ABA' && order('ABAB') === 'ABAB' && order('AAAB') === 'ABAA' && order('ABCC') === 'CABC' && order('') === '' && order('AAA') === 'AAA', `interleave: AAB → ${order('AAB')}, AAAB → ${order('AAAB')}, ABCC → ${order('ABCC')}`);
  let x = 12345;
  const rnd = (n) => { x = (x * 69069 + 1) % 4294967296; return Math.floor(x / 4294967296 * n); };
  for (let k = 0; k < 400; k++) {
    const n = 1 + rnd(8), s = Array.from({ length: n }, () => 'ABCD'[rnd(1 + rnd(4))]).join(''), given = br(s), before = JSON.stringify(given), out = RV.interleave(given);
    const counts = {};
    s.split('').forEach((b) => { counts[b] = (counts[b] || 0) + 1; });
    ok(JSON.stringify(given) === before && out.length === n && same(out.map((q) => q.i).sort((a, b) => a - b), given.map((q) => q.i)), `interleave(${s}): the same questions, the list given unchanged`);
    out.forEach((q, i) => { if (i && out[i - 1].branch === q.branch) ok(out.slice(i).every((y) => y.branch === q.branch), `interleave(${s}): ${q.branch} twice in a row while another branch waits`); });
    if (Math.max(...Object.values(counts)) <= Math.ceil(n / 2)) ok(out.every((q, i) => !i || out[i - 1].branch !== q.branch), `interleave(${s}): no two in a row when the branches allow it (${out.map((q) => q.branch).join('')})`);
  }
}
{
  // (e) never a question a guess can answer: the oldest skills here have only such questions, so the next oldest take their slots
  const guessOnly = NONE.filter((id) => cat.byId[id].main.every((pid) => DG.guessable(textOf(byProblem[pid]), GUESS))).slice(0, 4);
  ok(guessOnly.length === 4, 'the bank has skills whose every question is a guess');
  const st = record(guessOnly.map((id) => [id, OLD]).concat([['lin-two-step', WEEK], ['found-distribute', WEEK], ['expr-binomial-product', CODE], ['quad-zero-product', CODE]]));
  const qs = run(st, {}, 'guess-only skills');
  ok(qs.length === 3 && qs.every((q) => !guessOnly.includes(q.skill) && !DG.guessable(q.check, GUESS)), 'skills with only guessable questions are skipped; the next oldest take their slots');
  ok(same(pick(record(guessOnly.map((id) => [id, OLD]))), []), 'only such skills due: no review');
  // a one-line solution is never a review question
  const oneLine = NONE.filter((id) => !guessOnly.includes(id) && cat.byId[id].main.every((pid) => byProblem[pid].solution.length < R.minLines));
  oneLine.forEach((id) => ok(same(pick(record([[id, OLD]])), []), `${id}: one-line solutions only, no review question`));
  // skipKinds: problem kinds the config leaves out, on top of the guessable ones
  const kindOf = (text) => S.analyzeProblem(text).kind, graphSkills = WITH.filter((id) => pickable[id].every((p) => kindOf(textOf(p)) === 'graph')).slice(0, 3);
  ok(graphSkills.length === 3, 'some skills have graph problems only');
  const mixed = record(graphSkills.map((id) => [id, OLD]).concat([['lin-two-step', WEEK], ['found-distribute', WEEK]]));
  ok(pick(mixed).length === 3 && pick(mixed).every((q) => graphSkills.includes(q.skill) && kindOf(q.check) === 'graph'), 'as shipped, a graph problem can be a review question (as in the check-up)');
  const noGraph = pick(mixed, TODAY, { config: { skipKinds: ['graph'] } });
  ok(noGraph.length === 2 && noGraph.every((q) => kindOf(q.check) !== 'graph' && (!q.alt || kindOf(q.alt.check) !== 'graph')), 'skipKinds: [\'graph\'] leaves graph problems out, and the next skills take the slots');
  ok(pick(mixed, TODAY, { config: { skipKinds: ['graph'], count: 9 } }).every((q) => !DG.guessable(q.check, GUESS)), 'and a guessable question is still never asked');
  // minLines is the config's: with 3, every question has three lines or more
  const three = pick(record(WITH.slice(0, 40).map((id) => [id, OLD])), TODAY, { config: { minLines: 3, count: 10 } });
  ok(three.length > 0 && three.every((q) => q.worked.length >= 3 && (!q.alt || q.alt.worked.length >= 3)), 'minLines 3: every question and redo has three worked lines or more');
  // preferLines (the Part 2 decision): among a skill's plain problems one with three worked lines or more is asked first;
  // a two-line one only when the skill has no other left; no skill loses its review; 0 turns the preference off
  const plainOf = (id) => pickable[id].filter((p) => !p.story), kindOf2 = (id) => (plainOf(id).length ? plainOf(id) : pickable[id]);
  const longSkills = WITH.filter((id) => kindOf2(id).some((p) => p.solution.length >= R.preferLines)), shortOnly = WITH.filter((id) => !longSkills.includes(id));
  const mixedLen = longSkills.filter((id) => kindOf2(id).some((p) => p.solution.length < R.preferLines));
  ok(longSkills.length >= 50 && mixedLen.length >= 20 && shortOnly.length >= 20, `skills with a question of ${R.preferLines} lines or more: ${longSkills.length} (${mixedLen.length} of them also have a shorter one); with shorter ones only: ${shortOnly.length}`);
  mixedLen.forEach((id) => {
    const q = pick(record([[id, OLD]]), TODAY, { count: 1 })[0];
    ok(!!q && q.worked.length >= R.preferLines, `${id}: the question has ${R.preferLines} worked lines or more while the skill has such a one (${q && q.id}: ${q && q.worked.length})`);
    // with every longer one used this visit, a two-line one is asked: the skill keeps its review
    const usedLong = kindOf2(id).filter((p) => p.solution.length >= R.preferLines).map((p) => p.id), q2 = pick(record([[id, OLD]]), TODAY, { count: 1, used: usedLong })[0];
    ok(!!q2 && q2.worked.length >= R.minLines && q2.worked.length < R.preferLines, `${id}: with its longer problems used, a shorter one is asked (${q2 && q2.id})`);
  });
  shortOnly.forEach((id) => ok(pick(record([[id, OLD]]), TODAY, { count: 1 }).length === 1, `${id}: only shorter solutions, and it still has its review question`));
  const off = mixedLen.filter((id) => { const q = pick(record([[id, OLD]]), TODAY, { count: 1, config: { preferLines: 0 } })[0]; return q && q.worked.length < R.preferLines; });
  ok(off.length > 0, `preferLines 0 turns the preference off: a shorter problem can be the question again (${off.length} of ${mixedLen.length} skills with this seed)`);
}
{
  // (f) never a key used this visit; a story only when no plain problem is left
  const id = 'lin-two-step', all = pickable[id], plain = all.filter((p) => !p.story), story = all.filter((p) => p.story);
  ok(plain.length >= 2 && story.length >= 1, `${id} has plain problems and stories`);
  const st = record([[id, OLD]]);
  const first = run(st, {}, 'plain first')[0];
  ok(!byProblem[first.id].story && !byProblem[first.alt.id].story, 'a plain problem is asked, and a plain one is the redo, while plain ones are left');
  // every plain problem used but one: that one is asked, and the redo is a story
  const keep = plain[0], usedMap = {}, usedList = [];
  plain.slice(1).forEach((p, i) => { if (i % 2) usedMap[p.id] = true; else usedMap['problem:' + p.id] = true; usedList.push(i % 2 ? p.id : 'problem:' + p.id); });
  const a = run(st, { used: usedMap }, 'used (a map)'), b = run(st, { used: usedList }, 'used (a list)');
  ok(a.length === 1 && a[0].id === keep.id && same(a, b), `every plain problem but one used this visit: that one is asked (${a[0] && a[0].id})`);
  ok(a[0].alt && !!byProblem[a[0].alt.id].story, 'the redo is then a story: no other plain problem is left');
  // every plain problem used: a story is asked
  plain.forEach((p) => { usedMap[p.id] = true; });
  const s1 = run(st, { used: usedMap }, 'plain all used');
  ok(s1.length === 1 && !!byProblem[s1[0].id].story && s1[0].check === byProblem[s1[0].id].target && s1[0].story === byProblem[s1[0].id].story && s1[0].text === null, 'every plain problem used: a story, checked against its hidden target');
  // everything used: the skill is skipped
  all.forEach((p) => { usedMap[p.id] = true; });
  ok(same(pick(st, TODAY, { used: usedMap }), []), 'every problem of the skill used this visit: no question');
  const two = run(record([[id, OLD], ['found-distribute', WEEK]]), { used: usedMap }, 'skill used up');
  ok(two.length === 1 && two[0].skill === 'found-distribute', 'a skill with no problem left is skipped, the next takes its slot');
  // one problem left: asked, with no redo
  const lastOne = Object.assign({}, usedMap);
  delete lastOne[all[all.length - 1].id];
  const l1 = run(st, { used: lastOne }, 'one left');
  ok(l1.length === 1 && l1[0].id === all[all.length - 1].id && l1[0].alt === null, 'the last problem left is asked, with no redo behind it');
  // a story-only skill is asked with a story
  const storyOnly = WITH.filter((sid) => pickable[sid].every((p) => p.story));
  ok(storyOnly.length > 0, `some skills have stories only (${storyOnly.length})`);
  storyOnly.slice(0, 5).forEach((sid) => { const q = run(record([[sid, OLD]]), {}, `story-only ${sid}`)[0]; ok(q && q.story && q.check === byProblem[q.id].target, `${sid}: a story, checked against its target`); });
  // the level: a typical (level 2) problem, or a hand-written one, when the skill has one
  WITH.slice(0, 30).forEach((sid) => { const q = pick(record([[sid, OLD]]))[0], lv = byProblem[q.id].level; ok(best(pickable[sid]).some((p) => p.id === q.id), `${sid}: the question is at the preferred level (${lv})`); });
  const hard = pick(record([['lin-two-step', OLD]]), TODAY, { config: { levels: [3] } })[0];
  ok(byProblem[hard.id].level === 3 || byProblem[hard.id].level === undefined, 'the preferred level is the config\'s');
}

{
  // (g) a made-up map and bank: only a problem whose MAIN skill is the skill, and only one whose final answer the engine
  // takes as finished (today every bank problem's is; the module checks anyway before it asks)
  const mini = PG.catalog([{ id: 's-one', unit: 'u1', prerequisites: [] }, { id: 's-two', unit: 'u2', prerequisites: ['s-one'] }], [], []);
  const bank = [
    { id: 'm1', text: 'Solve 3x = 12', solution: ['3x = 12', 'x = 4'], skills: ['s-one'] },
    { id: 'm2', text: 'Solve 2x + 1 = 9', solution: ['2x + 1 = 9', '2x = 8'], skills: ['s-one'] },          // stops a step short
    { id: 'm3', text: 'Solve x + 2 = 9', solution: ['x = 7'], skills: ['s-one'] },                          // one line
    { id: 'm4', text: 'Solve 5x = 20', solution: ['5x = 20', 'x = 4'], skills: ['s-two', 's-one'] },        // s-one is not its main skill
    { id: 'm5', text: 'Solve 4x = 20', solution: ['4x = 20', 'x = 5'], skills: ['s-one'], level: 3 }
  ];
  const miniCat = PG.catalog([{ id: 's-one', unit: 'u1', prerequisites: [] }, { id: 's-two', unit: 'u2', prerequisites: ['s-one'] }], bank, []);
  let st = PG.init();
  st = PG.step(miniCat, st, { type: 'restore', id: 's-one', doneOn: OLD, freshOn: OLD });
  ok(same(RV.due(mini, st, TODAY), ['s-one']), 'a made-up map: one skill due');
  for (let seed = 0; seed < 8; seed++) {
    const qs = RV.pick(miniCat, st, TODAY, { problems: bank, seed });
    ok(qs.length === 1 && qs[0].id === 'm1' && qs[0].alt && qs[0].alt.id === 'm5' && qs[0].branch === 'u1', `seed ${seed}: the level-2 problem that finishes is asked, the level-3 one is the redo (${qs[0] && qs[0].id}, ${qs[0] && qs[0].alt && qs[0].alt.id})`);
  }
  const left = RV.pick(miniCat, st, TODAY, { problems: bank, used: ['m1', 'problem:m5'] });
  ok(same(left, []), 'never a problem that stops a step short, a one-line solution, or a problem of another main skill');
  ok(same(RV.pick(miniCat, st, TODAY, { problems: [] }), []) && same(RV.pick(miniCat, st, TODAY, {}), []), 'no bank given: no questions');
  st = PG.step(miniCat, st, { type: 'restore', id: 's-two', doneOn: OLD, freshOn: OLD });
  const both = RV.pick(miniCat, st, TODAY, { problems: bank });
  ok(both.length === 2 && both.find((q) => q.skill === 's-two').id === 'm4' && both.find((q) => q.skill === 's-two').alt === null, 'the second skill is asked with its own problem, with no redo (it has no other)');
}

// ---------------------------------------------------------------- 4. every problem that can be picked
// For every skill that can be finished: each problem the module may pick. The engine takes its final answer, typed
// alone, as finished (that is how the page checks a typed answer), and every line of its solution checks out.
let pickableCount = 0, movesNamed = 0, linesShown = 0;
{
  const can = cat.ids.filter((id) => cat.byId[id].canFinish);
  ok(can.length === cat.ids.length, 'every skill can be finished now');
  can.forEach((id) => {
    const st = record([[id, OLD]]), list = pickable[id], used = {};
    list.forEach((p) => { used[p.id] = true; });
    list.forEach((p) => {
      pickableCount++;
      const text = textOf(p), word = !!p.story, fin = RV.finalAnswer(p);
      const r = S.check(text, [fin]);
      ok(r.ok && r.state === 'complete', `${p.id}: the engine takes "${fin}" as the final answer to "${text}" (${r.ok ? r.state : 'unreadable'})`);
      const all = S.check(text, p.solution, word ? { word: true } : undefined);
      ok(all.ok && all.state === 'complete' && all.firstWrong < 0 && all.firstUnreadable < 0 && all.lines.length === p.solution.length && all.lines.every((l) => l.status === 'ok' || l.status === 'side'), `${p.id}: every line of its solution checks out (${all.ok ? all.state : 'unreadable'})`);
      // the module picks it when it is the only one left, with its own lines and a move for each where the checker names one
      const only = Object.assign({}, used);
      delete only[p.id];
      const qs = RV.pick(cat, st, TODAY, { problems: D.problems, seed: 3, used: only });
      if (ok(qs.length === 1 && qs[0].id === p.id && qs[0].alt === null, `${p.id}: picked when it is the only problem of ${id} left`)) {
        const w = qs[0].worked;
        ok(same(w.map((x) => x.line), p.solution) && w.every((x) => x.move === null || moveIds.has(x.move)), `${p.id}: the worked lines are its solution, each move from data/moves.json`);
        ok(same(RV.judge(qs[0], fin), { ok: true, reason: null }), `${p.id}: judge() takes its final answer`);
        linesShown += w.length; movesNamed += w.filter((x) => x.move).length;
      }
    });
    // and nothing else of the skill is ever picked
    ok(same(RV.pick(cat, st, TODAY, { problems: D.problems, seed: 3, used }), []), `${id}: with its review problems used, nothing else is asked`);
  });
  ok(movesNamed / linesShown > 0.8, `most worked lines carry a move name (${movesNamed} of ${linesShown})`);
  // review 9a-2: "4 − (−9)" → "4 + 9" is the signed-number move, never "simplify a number"
  {
    const p = D.problems.find((q) => q.id === 'pool-found-integer-add-sub-5'), w = RV.worked(p);
    ok(!!p && textOf(p).includes('4 − (−9)') && w[0].line === '4 + 9' && w[0].move === 'add-signed' && w[1].move !== 'simplify-number' || false,
      `9a-2: the first worked line of "4 − (−9)" is named add-signed (${JSON.stringify(w)})`);
  }
  // judge(): right, not right, a step on the way, unreadable, empty
  const q = pick(record([['lin-distribute', OLD]]), TODAY, { used: Object.fromEntries(pickable['lin-distribute'].filter((p) => p.id !== 'lin-1').map((p) => [p.id, true])) })[0];
  ok(q && q.id === 'lin-1', 'the hand-written problem lin-1 can be a review question');
  ok(same(RV.judge(q, 'x = 4'), { ok: true, reason: null }) && same(RV.judge(q, ' 4 '), { ok: true, reason: null }), 'judge: the final answer is right');
  ok(same(RV.judge(q, 'x = 5.5'), { ok: false, reason: null }), 'judge: an answer that is not it is not right');
  ok(same(RV.judge(q, '2x + 6 = 14'), { ok: null, reason: 'unfinished' }), 'judge: a step on the way is not an answer yet');
  ok(same(RV.judge(q, 'x = = 4'), { ok: null, reason: 'unreadable' }) && same(RV.judge(q, 'hello there'), { ok: null, reason: 'unreadable' }), 'judge: unreadable');
  ok(same(RV.judge(q, '   '), { ok: null, reason: 'empty' }) && same(RV.judge(q, null), { ok: null, reason: 'empty' }), 'judge: nothing typed');
}

// ---------------------------------------------------------------- 5. the flow, on scripted students
// a walker that checks step() never changes the state it is given and keeps the progress record in step
function student(questions, opts) {
  const w = { st: RV.init(questions, opts), prog: (opts && opts.prog) || PG.init(), xp: 0, log: [], fx: [] };
  w.send = (ev) => {
    const before = JSON.stringify(w.st), r = RV.step(w.st, ev);
    ok(JSON.stringify(w.st) === before, `step(${ev.type}) changed the state it was given`);
    w.st = r.state; w.fx = r.effects; w.log.push({ ev, effects: r.effects });
    r.effects.forEach((e) => {
      if (e.type === 'reviewed') w.prog = PG.step(cat, w.prog, { type: 'reviewed', id: e.id, ok: e.ok, today: TODAY });
      if (e.type === 'xp') w.xp += e.amount;
    });
    return r.effects;
  };
  w.types = () => w.fx.map((e) => e.type).join();
  w.view = () => RV.view(w.st);
  return w;
}
const FLOW = record([['lin-two-step', OLD], ['found-distribute', OLD], ['expr-binomial-product', WEEK], ['quad-zero-product', CODE]]);
const QS = pick(FLOW);
ok(QS.length === 3 && QS.every((q) => q.alt), 'the scripted students get three questions, each with a redo behind it');
const statusOf = (prog, id) => PG.status(cat, prog, id, TODAY);
let scripted = 0;
{
  // (a) all right
  scripted++;
  const w = student(QS, { prog: FLOW });
  let v = w.view();
  ok(v.phase === 'offer' && v.offer.count === 3 && v.offer.second === false && v.question === null && v.canStop === false, 'the offer: "Quick review: 3 questions", nothing shown yet');
  ok(same(w.send({ type: 'start' }), [{ type: 'question', index: 0, skill: QS[0].skill, id: QS[0].id, key: QS[0].key, redo: false }]), 'Start: the first question');
  QS.forEach((q, i) => {
    v = w.view();
    ok(v.phase === 'question' && v.number === i + 1 && v.total === 3 && v.question.id === q.id && v.question.check === q.check && v.feedback === null && v.canStop, `question ${i + 1} of 3`);
    ok(!('worked' in v.question) && !('alt' in v.question) && !/"line"|"worked":\[\{/.test(JSON.stringify(v)), `question ${i + 1}: no worked line is shown before the answer (no hints)`);
    const fx = w.send({ type: 'answer', ok: true });
    ok(same(fx, [{ type: 'still-got-it', skill: q.skill, key: 'rv-right' }, { type: 'reviewed', id: q.skill, ok: true }, { type: 'xp', amount: R.xp }]), `right: "Still got it", the skill reviewed, ${R.xp} XP`);
    v = w.view();
    ok(v.phase === 'feedback' && v.feedback.ok === true && v.feedback.worked === null && v.feedback.practice === false && v.feedback.xp === R.xp && v.feedback.key === 'rv-right' && v.feedback.last === (i === 2), 'the feedback: still got it, nothing else to show');
    ok(w.prog.skills[q.skill].freshOn === TODAY && w.prog.skills[q.skill].stale === false && statusOf(w.prog, q.skill) === 'done', `${q.skill} is fresh today`);
    w.send({ type: 'next' });
  });
  v = w.view();
  ok(w.types() === 'done' && v.phase === 'done' && same(v.done, { stopped: false, declined: false, stillGotIt: QS.map((q) => q.skill), refresh: [], xp: 3 * R.xp }) && w.xp === 3 * R.xp, 'all right: done, three skills still got it');
  ok(same(RV.teacherSummary(w.st), { offered: true, started: true, declined: false, declinedFirst: false, stopped: false, finished: true,
    reviewed: QS.map((q) => ({ id: q.skill, ok: true, laterDay: q.laterDay })), stillGotIt: QS.map((q) => q.skill), refresh: [], redo: [] }), 'the teacher summary: three reviewed, still got it');
  ok(same(RV.due(cat, w.prog, TODAY), ['found-distribute', 'lin-two-step', 'expr-binomial-product', 'quad-zero-product'].filter((id) => !QS.some((q) => q.skill === id))), 'the skills reviewed right are no longer due');
  ok(w.st.questions.length === 3, 'no redo was added');
  ['start', 'next', 'stop', 'not-today', 'offer-again'].forEach((t) => ok(same(RV.step(w.st, { type: t }), { state: w.st, effects: [] }), `after the end, "${t}" changes nothing`));
  ok(same(RV.step(w.st, { type: 'answer', ok: true }), { state: w.st, effects: [] }) && same(RV.step(w.st, null), { state: w.st, effects: [] }) && same(RV.step(w.st, {}), { state: w.st, effects: [] }), 'after the end, an answer or an empty event changes nothing');
}
{
  // (b) a miss, then the redo right
  scripted++;
  const w = student(QS, { prog: FLOW }), q = QS[0];
  w.send({ type: 'start' });
  const fx = w.send({ type: 'answer', ok: false });
  ok(same(fx, [{ type: 'worked', skill: q.skill, id: q.id, lines: q.worked, key: 'rv-miss' }, { type: 'reviewed', id: q.skill, ok: false }, { type: 'practice', skill: q.skill },
    { type: 'redo-added', skill: q.skill, id: q.alt.id, key: 'rv-redo-added' }]), 'a miss: the worked lines with their moves, the skill reviewed not ok, "Practice this skill", a redo added');
  ok(same(fx[0].lines.map((l) => l.line), byProblem[q.id].solution) && fx[0].lines.every((l) => l.move === null || moveIds.has(l.move)), 'the worked lines are the problem\'s own solution, each with its move');
  let v = w.view();
  ok(v.phase === 'feedback' && v.feedback.ok === false && same(v.feedback.worked, q.worked) && v.feedback.practice === true && v.feedback.redoAdded === true && v.feedback.xp === 0 && v.feedback.key === 'rv-miss' && v.number === 1 && v.total === 3, 'the feedback: here is how it comes out; still "Question 1 of 3"');   // step Q4: the total never grows (the redo is counted apart; it said 4)
  ok(w.prog.skills[q.skill].stale === true && w.prog.skills[q.skill].freshOn === freshOf(FLOW, q.skill) && w.prog.skills[q.skill].done && statusOf(w.prog, q.skill) === 'refresh', `${q.skill} is ready for a refresh, still done, as fresh as before`);
  const last = w.st.questions[w.st.questions.length - 1];
  ok(last.id === q.alt.id && last.redo === true && last.skill === q.skill && last.id !== q.id && last.alt === null, 'the redo is the LAST question: another problem of the same skill');
  w.send({ type: 'next' }); w.send({ type: 'answer', ok: true }); w.send({ type: 'next' }); w.send({ type: 'answer', ok: true });
  ok(w.st.questions[w.st.questions.length - 1].id === q.alt.id && w.st.questions.length === 4, 'the redo is still last after the other questions');
  ok(same(w.send({ type: 'next' }), [{ type: 'question', index: 3, skill: q.skill, id: q.alt.id, key: q.alt.key, redo: true }]), 'the fourth question is the redo');
  v = w.view();
  ok(v.question.redo === true && v.number === null && v.total === 3 && !/"line"/.test(JSON.stringify(v)), 'the redo: counted apart, with no number (the page says "One more try on this skill"), the total still 3, no hints');   // step Q4 (it was question 4 of 4)
  const before = JSON.stringify(w.prog), xpBefore = w.xp;
  ok(same(w.send({ type: 'answer', ok: true }), [{ type: 'redo', skill: q.skill, ok: true, key: 'rv-redo-right' }]), 'the redo right: no "reviewed", no XP');
  ok(JSON.stringify(w.prog) === before && w.xp === xpBefore && w.xp === 2 * R.xp && statusOf(w.prog, q.skill) === 'refresh', 'a redo never changes freshness and gives no XP');
  v = w.view();
  ok(v.feedback.ok === true && v.feedback.redo === true && v.feedback.key === 'rv-redo-right' && v.feedback.worked === null && v.feedback.xp === 0 && v.feedback.last === true, 'the redo\'s feedback');
  w.send({ type: 'next' });
  ok(w.view().phase === 'done' && same(w.view().done, { stopped: false, declined: false, stillGotIt: [QS[1].skill, QS[2].skill], refresh: [q.skill], xp: 2 * R.xp }), 'done: two still got it, one ready for a refresh');
  ok(same(RV.teacherSummary(w.st).redo, [{ id: q.skill, ok: true }]) && same(RV.teacherSummary(w.st).refresh, [q.skill]) && RV.teacherSummary(w.st).finished, 'the teacher summary: needs a refresh, redo right');
}
{
  // (c) a miss, then the redo not yet (answered not right; and answered with something unreadable: not yet at once)
  [false, null].forEach((redoAnswer) => {
    scripted++;
    const w = student(QS, { prog: FLOW }), q = QS[1];
    w.send({ type: 'start' }); w.send({ type: 'answer', ok: true }); w.send({ type: 'next' });
    w.send({ type: 'answer', ok: false }); w.send({ type: 'next' }); w.send({ type: 'answer', ok: true }); w.send({ type: 'next' });
    ok(w.view().question.redo === true && w.view().question.id === q.alt.id, 'the redo of the second question comes last');
    const before = JSON.stringify(w.prog), xpBefore = w.xp;
    const fx = w.send({ type: 'answer', ok: redoAnswer });
    ok(same(fx, [{ type: 'worked', skill: q.skill, id: q.alt.id, lines: q.alt.worked, key: 'rv-redo-not-yet' }, { type: 'redo', skill: q.skill, ok: false, key: 'rv-redo-not-yet' }, { type: 'practice', skill: q.skill }]),
      `the redo ${redoAnswer === null ? 'unreadable' : 'not right'}: not yet at once, its worked lines, "Practice this skill", no "reviewed"`);
    ok(JSON.stringify(w.prog) === before && w.xp === xpBefore && w.st.questions.length === 4, 'a redo not yet changes nothing in the record and adds no second redo');
    const v = w.view();
    ok(v.phase === 'feedback' && v.feedback.ok === false && v.feedback.redo && same(v.feedback.worked, q.alt.worked) && v.feedback.practice && !v.feedback.redoAdded && v.feedback.last, 'the redo\'s feedback: how this one comes out');
    w.send({ type: 'next' });
    ok(w.view().phase === 'done' && same(RV.teacherSummary(w.st).redo, [{ id: q.skill, ok: false }]) && same(RV.teacherSummary(w.st).refresh, [q.skill]), 'the teacher summary: needs a refresh, redo not yet');
  });
}
{
  // (d) unreadable, then right
  scripted++;
  const w = student(QS, { prog: FLOW }), q = QS[0];
  w.send({ type: 'start' });
  ok(same(w.send({ type: 'answer', ok: null }), [{ type: 'again', skill: q.skill, key: 'rv-again' }]), 'unreadable or unfinished: one more try');
  let v = w.view();
  ok(v.phase === 'question' && v.number === 1 && v.question.id === q.id && v.question.again === true && w.st.results.length === 0 && !w.prog.skills[q.skill].stale, 'the same question again, nothing counted');
  ok(w.send({ type: 'answer', ok: true }).map((e) => e.type).join() === 'still-got-it,reviewed,xp' && w.prog.skills[q.skill].freshOn === TODAY, 'then right: still got it');
  w.send({ type: 'next' });
  ok(w.view().question.again === false, 'the next question starts with its own tries');
  // (e) unreadable twice: not yet
  scripted++;
  ok(w.send({ type: 'answer', ok: null }).map((e) => e.type).join() === 'again', 'the second question: unreadable once, one more try');
  const fx = w.send({ type: 'answer', ok: undefined });
  ok(fx.map((e) => e.type).join() === 'worked,reviewed,practice,redo-added' && fx[1].ok === false && w.prog.skills[QS[1].skill].stale === true, 'unreadable twice counts as not yet: the worked lines, ready for a refresh, a redo');
  // retries is the config's
  const w0 = student(QS, { config: { retries: 0 } });
  w0.send({ type: 'start' });
  ok(w0.send({ type: 'answer', ok: null }).map((e) => e.type).join() === 'worked,reviewed,practice,redo-added', 'retries 0: an unreadable answer counts at once');
}
{
  // (f) "Not today", then the second offer
  scripted++;
  const w = student(QS, { prog: FLOW });
  ok(!RV.offerAgain(w.st, 5), 'no second offer before "Not today"');
  ok(same(w.send({ type: 'not-today' }), [{ type: 'put-away', again: true, key: 'rv-put-away' }]) && w.view().phase === 'away' && w.view().offer === null, '"Not today": the review is put away');
  ok(same(w.prog, FLOW), '"Not today" changes nothing in the record');
  ok(RV.teacherSummary(w.st).declined === true && RV.teacherSummary(w.st).started === false, 'the teacher summary: review declined');
  ok(!RV.offerAgain(w.st, 0) && !RV.offerAgain(w.st, false) && !RV.offerAgain(w.st), 'no second offer before a problem is solved');
  ok(same(RV.step(w.st, { type: 'start' }), { state: w.st, effects: [] }) && same(RV.step(w.st, { type: 'not-today' }), { state: w.st, effects: [] }), 'while it is put away, Start and Not today do nothing');
  ok(RV.offerAgain(w.st, 1) && RV.offerAgain(w.st, true) && RV.offerAgain(w.st, 3), 'after her first solved problem: offer it once more');
  ok(same(w.send({ type: 'offer-again' }), [{ type: 'offer', second: true, key: 'rv-offer-again' }]) && w.view().phase === 'offer' && w.view().offer.second === true && w.view().offer.count === 3, 'the second offer');
  ok(!RV.offerAgain(w.st, 1) && !RV.offerAgain(w.st, 9), 'the second offer comes exactly once');
  const again = w.st;
  // she says "Not today" again: over for the visit
  ok(same(w.send({ type: 'not-today' }), [{ type: 'put-away', again: false, key: 'rv-put-away' }, { type: 'done', stopped: false, declined: true }]) && w.view().phase === 'done', 'a second "Not today" ends the review for the visit');
  ok(same(w.view().done, { stopped: false, declined: true, stillGotIt: [], refresh: [], xp: 0 }) && !RV.offerAgain(w.st, 9), 'declined: nothing reviewed, never offered again');
  ok(same(RV.teacherSummary(w.st), { offered: true, started: false, declined: true, declinedFirst: true, stopped: false, finished: false, reviewed: [], stillGotIt: [], refresh: [], redo: [] }), 'the teacher summary: review declined, nothing else');
  ['start', 'offer-again', 'not-today', 'next', 'stop'].forEach((t) => ok(same(RV.step(w.st, { type: t }), { state: w.st, effects: [] }), `after two "Not today", "${t}" changes nothing`));
  ok(same(w.prog, FLOW), 'a declined review changes nothing in the record');
  // or she starts at the second offer: the review runs, and it is not "declined"
  scripted++;
  const r = RV.step(again, { type: 'start' });
  ok(r.effects[0].type === 'question' && r.state.phase === 'question', 'Start at the second offer: the first question');
  const sum = RV.teacherSummary(RV.step(r.state, { type: 'answer', ok: true }).state);
  ok(sum.declined === false && sum.declinedFirst === true && sum.started === true && sum.reviewed.length === 1, 'taken at the second offer: not "declined" on the teacher card');
  ok(!RV.offerAgain(r.state, 4), 'once started, no more offers');
}
{
  // (g) stopping in the middle
  scripted++;
  const w = student(QS, { prog: FLOW });
  w.send({ type: 'start' }); w.send({ type: 'answer', ok: true }); w.send({ type: 'next' });
  const before = JSON.stringify(w.prog);
  ok(same(w.send({ type: 'stop' }), [{ type: 'done', stopped: true, declined: false }]) && w.view().phase === 'done' && w.view().done.stopped === true, 'Stop in the middle of question 2: over');
  ok(JSON.stringify(w.prog) === before && w.prog.skills[QS[1].skill].stale === false && w.prog.skills[QS[1].skill].freshOn === freshOf(FLOW, QS[1].skill), 'the open question counts for nothing');
  ok(same(RV.teacherSummary(w.st), { offered: true, started: true, declined: false, declinedFirst: false, stopped: true, finished: false,
    reviewed: [{ id: QS[0].skill, ok: true, laterDay: QS[0].laterDay }], stillGotIt: [QS[0].skill], refresh: [], redo: [] }), 'the teacher summary: one reviewed, stopped');
  ok(same(RV.step(w.st, { type: 'answer', ok: true }), { state: w.st, effects: [] }) && same(RV.step(w.st, { type: 'next' }), { state: w.st, effects: [] }), 'after Stop nothing more is asked');
  // stop on a feedback screen with questions left: stopped; on the last feedback: simply the end
  const w2 = student(QS);
  w2.send({ type: 'start' }); w2.send({ type: 'answer', ok: false });
  ok(w2.send({ type: 'stop' })[0].stopped === true && w2.st.questions.length === 4 && RV.teacherSummary(w2.st).redo.length === 0, 'Stop after a miss: the redo is never asked');
  const w3 = student(QS.slice(0, 1).map((q) => Object.assign({}, q, { alt: null })));
  w3.send({ type: 'start' }); w3.send({ type: 'answer', ok: true });
  ok(w3.send({ type: 'stop' })[0].stopped === false && RV.teacherSummary(w3.st).finished === true, 'Stop on the last feedback is the end, not a stop');
  // Stop is not offered before Start
  const w4 = student(QS);
  ok(same(RV.step(w4.st, { type: 'stop' }), { state: w4.st, effects: [] }) && w4.view().canStop === false, 'nothing to stop before Start');
}
{
  // (h) the redo's rules: none when the skill has no other problem, none with redo off, at most one per skill
  scripted++;
  const noAlt = QS.map((q) => Object.assign({}, q, { alt: null })), w = student(noAlt);
  w.send({ type: 'start' });
  ok(w.send({ type: 'answer', ok: false }).map((e) => e.type).join() === 'worked,reviewed,practice' && w.st.questions.length === 3 && w.view().feedback.redoAdded === false, 'no other problem of the skill: no redo');
  const off = student(QS, { config: { redo: false } });
  off.send({ type: 'start' });
  ok(off.send({ type: 'answer', ok: false }).map((e) => e.type).join() === 'worked,reviewed,practice' && off.st.questions.length === 3, 'redo off in the config: no redo');
  // every question missed: three redos, in the order of the misses, each skill once
  const all = student(QS);
  all.send({ type: 'start' });
  for (let i = 0; i < 6; i++) { all.send({ type: 'answer', ok: false }); all.send({ type: 'next' }); }
  ok(all.view().phase === 'done' && all.st.questions.length === 6 && same(all.st.questions.slice(3).map((q) => q.id), QS.map((q) => q.alt.id)), 'three misses: three redos at the end, in the order of the misses');
  ok(all.st.results.length === 6 && all.st.results.filter((r) => r.redo).length === 3 && all.log.filter((l) => l.effects.some((e) => e.type === 'reviewed')).length === 3 && all.xp === 0, 'a missed redo adds no further redo, no "reviewed" and no XP');
  ok(same(RV.teacherSummary(all.st).redo, QS.map((q) => ({ id: q.skill, ok: false }))) && same(RV.teacherSummary(all.st).refresh, QS.map((q) => q.skill)), 'the teacher summary: three need a refresh, three redos not yet');
  // XP is the config's
  const xp = student(QS, { config: { xp: 5 } });
  xp.send({ type: 'start' });
  ok(xp.send({ type: 'answer', ok: true })[2].amount === 5, 'the XP comes from the config');
  // (i) events that do not fit the phase change nothing
  const o = student(QS);
  ['answer', 'next', 'offer-again', 'stop', 'nonsense'].forEach((t) => ok(same(RV.step(o.st, { type: t, ok: true }), { state: o.st, effects: [] }), `on the offer, "${t}" changes nothing`));
  o.send({ type: 'start' });
  ['start', 'next', 'not-today', 'offer-again'].forEach((t) => ok(same(RV.step(o.st, { type: t }), { state: o.st, effects: [] }), `on a question, "${t}" changes nothing`));
  o.send({ type: 'answer', ok: true });
  ['start', 'not-today', 'offer-again'].forEach((t) => ok(same(RV.step(o.st, { type: t }), { state: o.st, effects: [] }), `on the feedback, "${t}" changes nothing`));
  ok(same(RV.step(o.st, { type: 'answer', ok: false }), { state: o.st, effects: [] }), 'an answer on the feedback screen is not a second answer');
  // (j) nothing to review
  const none = student([]);
  ok(none.view().phase === 'none' && none.view().offer === null && none.view().total === 0 && same(RV.step(none.st, { type: 'start' }), { state: none.st, effects: [] }) && !RV.offerAgain(none.st, 3), 'no questions: no offer, nothing to start');
  ok(same(RV.teacherSummary(none.st), { offered: false, started: false, declined: false, declinedFirst: false, stopped: false, finished: false, reviewed: [], stillGotIt: [], refresh: [], redo: [] }) && RV.view().phase === 'none' && RV.teacherSummary().offered === false, 'no review: an empty teacher summary');
  // init() takes its own copy of the questions
  const mine = JSON.parse(JSON.stringify(QS)), st0 = RV.init(mine);
  mine[0].skill = 'changed';
  ok(st0.questions[0].skill === QS[0].skill && same(QS, pick(FLOW)), 'init() keeps its own copy of the questions');
}
{
  // (k) the later-day question is marked on the teacher summary
  const w = student(QS), at = QS.findIndex((q) => q.laterDay);
  ok(at >= 0, 'one of the three is the later-day check');
  w.send({ type: 'start' });
  for (let i = 0; i < 3; i++) { w.send({ type: 'answer', ok: i !== at }); w.send({ type: 'next' }); }
  const sum = RV.teacherSummary(w.st);
  ok(sum.reviewed[at].laterDay === true && sum.reviewed[at].ok === false && sum.reviewed.filter((r) => r.laterDay).length === 1, 'the teacher summary marks the later-day check and how it went');
}
{
  // (l) 'opened': a question's problem was opened on the Practice tab, where every help is (skeptic review, Part 2).
  // The open question gives way to its alt: another problem of the same skill, no result, no "reviewed", no XP.
  scripted++;
  const w = student(QS, { prog: FLOW }), q = QS[0];
  w.send({ type: 'start' });
  w.send({ type: 'answer', ok: null });   // one try used on the question she is about to open
  ok(w.st.tries === 1, 'opened: (a try was used on the first question)');
  let fx = w.send({ type: 'opened', key: q.key });
  ok(same(fx, [{ type: 'replaced', index: 0, skill: q.skill, id: q.alt.id }, { type: 'question', index: 0, skill: q.skill, id: q.alt.id, key: q.alt.key, redo: false }]), 'opened: the open question is swapped for another problem of its skill, and that one is asked');
  let v = w.view();
  ok(v.phase === 'question' && v.question.id === q.alt.id && v.question.id !== q.id && v.question.skill === q.skill && v.question.redo === false && v.question.laterDay === q.laterDay && v.question.again === false && v.number === 1 && v.total === 3, 'opened: the same place ("Question 1 of 3"), a fresh question with its tries back');
  ok(w.st.results.length === 0 && w.xp === 0 && same(w.prog, FLOW) && w.st.questions[0].alt === null, 'opened: no result, no XP, the record untouched; the swapped-in question has no redo behind it');
  ok(same(w.send({ type: 'opened', key: q.key }), []), 'opened: the same key again changes nothing');
  // a miss on the swapped-in question: no redo (the skill has no third problem lined up)
  fx = w.send({ type: 'answer', ok: false });
  ok(!fx.some((e) => e.type === 'redo-added') && w.st.questions.length === 3, 'opened: a miss on the swapped-in question adds no redo');
  // in the feedback: the question just answered stays as answered; a question still to come is swapped; one with no alt is left out
  const before = JSON.stringify(w.st.results);
  ok(same(w.send({ type: 'opened', key: q.alt.key }), []) && JSON.stringify(w.st.results) === before && w.view().phase === 'feedback', 'opened: an answered question stays as answered');
  fx = w.send({ type: 'opened', key: QS[1].key });
  ok(same(fx, [{ type: 'replaced', index: 1, skill: QS[1].skill, id: QS[1].alt.id }]) && w.view().phase === 'feedback' && w.st.questions[1].id === QS[1].alt.id, 'opened: a question still to come is swapped quietly (the feedback stays)');
  fx = w.send({ type: 'opened', key: QS[1].alt.key });
  ok(same(fx, [{ type: 'left-out', index: 1, skill: QS[1].skill, id: QS[1].alt.id }]) && w.st.questions.length === 2 && w.view().number === 1 && w.view().total === 3, 'opened: with no other problem behind it, the question is left out; the counter keeps its total');   // step Q4 (the total went down to 2)
  // the alt of a waiting question opened: the question stays, its redo is gone
  fx = w.send({ type: 'opened', key: QS[2].alt.key });
  ok(same(fx, []) && w.st.questions[1].id === QS[2].id && w.st.questions[1].alt === null, 'opened: a redo waiting behind a question is dropped, the question stays');
  w.send({ type: 'next' });
  ok(w.view().question.id === QS[2].id && w.view().number === 3 && w.view().total === 3, 'opened: the review goes on with what is left, each question under its own number');   // step Q4 (it was renumbered 2)
  // the last open question opened with nothing behind it: the review is over, with no result for it
  fx = w.send({ type: 'opened', key: QS[2].key });
  ok(same(fx, [{ type: 'left-out', index: 1, skill: QS[2].skill, id: QS[2].id }, { type: 'done', stopped: false, declined: false }]) && w.view().phase === 'done', 'opened: the last question left out ends the review');
  ok(same(w.view().done, { stopped: false, declined: false, stillGotIt: [], refresh: [q.skill], xp: 0 }) && w.xp === 0 && same(RV.teacherSummary(w.st).reviewed, [{ id: q.skill, ok: false, laterDay: q.laterDay }]), 'opened: a left-out question has no result, no XP and no row for the teacher');
  ok(w.prog.skills[QS[2].skill].freshOn === freshOf(FLOW, QS[2].skill) && w.prog.skills[QS[2].skill].stale === FLOW.skills[QS[2].skill].stale, 'opened: its skill is as fresh as before (never "fresh today" for a question that was not answered)');
}
{
  // (m) 'opened' before Start and after "Not today": the card offers what is left; with nothing left there is no card
  scripted++;
  const w = student(QS, { prog: FLOW });
  ok(same(w.send({ type: 'opened', key: QS[0].key }), [{ type: 'replaced', index: 0, skill: QS[0].skill, id: QS[0].alt.id }]) && w.view().phase === 'offer' && w.view().offer.count === 3, 'opened, before Start: the question is swapped, the offer stays');
  w.send({ type: 'opened', key: QS[0].alt.key });
  ok(w.view().phase === 'offer' && w.view().offer.count === 2, 'opened, before Start: with no other problem the offer has one question fewer');
  w.send({ type: 'not-today' });
  w.send({ type: 'opened', key: QS[1].key }); w.send({ type: 'opened', key: QS[1].alt.key });
  ok(w.view().phase === 'away' && w.st.questions.length === 1, 'opened, after "Not today": the same');
  w.send({ type: 'opened', key: QS[2].key }); w.send({ type: 'opened', key: QS[2].alt.key });
  ok(w.view().phase === 'none' && w.st.questions.length === 0 && RV.teacherSummary(w.st).offered === false && RV.offerAgain(w.st, 1) === false, 'opened: nothing left to ask: no review is offered');
  // a redo already added (after a miss) and then opened: it is left out, and the review ends where it would have
  const u = student(QS, { prog: FLOW });
  u.send({ type: 'start' }); u.send({ type: 'answer', ok: false });
  ok(u.st.questions.length === 4, 'opened: (a miss added a redo)');
  ok(same(u.send({ type: 'opened', key: QS[0].alt.key }), [{ type: 'left-out', index: 3, skill: QS[0].skill, id: QS[0].alt.id }]) && u.st.questions.length === 3 && u.view().phase === 'feedback', 'opened: a redo whose problem was opened is left out');
  ok(same(RV.step(u.st, { type: 'opened' }), { state: u.st, effects: [] }) && same(RV.step(u.st, { type: 'opened', key: 7 }), { state: u.st, effects: [] }) && same(RV.step(u.st, { type: 'opened', key: 'no-such-problem' }), { state: u.st, effects: [] }), 'opened: no key, or a key that is no question, changes nothing');
}

// ---------------------------------------------------------------- 6. the review and a save code
{
  // a code made on CODE is loaded on TODAY; two skills are reviewed (one right, one not yet); the new code keeps it
  const first = { day: CODE, done: ['found-distribute', 'lin-two-step', 'expr-binomial-product', 'quad-zero-product'],
    fresh: { 'found-distribute': OLD, 'lin-two-step': WEEK, 'expr-binomial-product': CODE, 'quad-zero-product': CODE }, xp: 40, streak: 2, freezes: 0, abilities: [], solved: 9, quests: 1 };
  const dec = SC.decode(SC.encode(first));
  ok(dec.ok && dec.snapshot.day === CODE && first.done.every((id) => dec.snapshot.fresh[id] === first.fresh[id]), 'the code carries the day it was made and each skill\'s freshness by week');
  let prog = PG.init();
  dec.snapshot.done.forEach((id) => { prog = PG.step(cat, prog, { type: 'restore', id, doneOn: dec.snapshot.fresh[id], freshOn: dec.snapshot.fresh[id] }); });
  const qs = checkPicks(prog, pick(prog, TODAY, { codeDay: dec.snapshot.day, seed: 5 }), { codeDay: dec.snapshot.day, seed: 5 }, 'after a code');
  ok(qs.length === 3 && qs.some((q) => q.laterDay) && qs.some((q) => q.skill === 'found-distribute') && qs.some((q) => q.skill === 'lin-two-step'), 'after the code: the two oldest skills and one from the code\'s day');
  const w = student(qs, { prog });
  w.send({ type: 'start' });
  qs.forEach((q) => { w.send({ type: 'answer', ok: q.skill !== 'lin-two-step' }); w.send({ type: 'next' }); });
  const snap = Object.assign({}, PG.snapshot(cat, w.prog), { day: TODAY, xp: 40 + w.xp, streak: 3, freezes: 0, abilities: [], solved: 9, quests: 1 });
  const back = SC.decode(SC.encode(snap));
  ok(back.ok && back.snapshot.xp === 40 + 2 * R.xp, 'the new code carries the review\'s XP');
  qs.forEach((q) => ok(back.snapshot.fresh[q.skill] === (q.skill === 'lin-two-step' ? '2026-10-29' : TODAY), `${q.skill}: the new code carries ${q.skill === 'lin-two-step' ? 'its old freshness (it needs a refresh)' : 'today'}`));
  let next = PG.init();
  back.snapshot.done.forEach((id) => { next = PG.step(cat, next, { type: 'restore', id, doneOn: back.snapshot.fresh[id], freshOn: back.snapshot.fresh[id] }); });
  const nextDue = RV.due(cat, next, '2026-11-13');
  ok(same(back.snapshot.done.slice().sort(), first.done.slice().sort()) && nextDue[0] === 'lin-two-step' && nextDue.length === 4, 'the next day: every skill is still done, and the one missed is the oldest, so it is asked first');
}

// ---------------------------------------------------------------- 6b. a skill done on one day only (step C2)
// "Done today. Check again another day.": the later-day slot goes to such a skill first, with a save code or without
// one, and a right answer finishes it for good. A miss takes nothing away.
{
  const A = 'quad-zero-product', DONE = ['found-distribute', 'lin-two-step', 'expr-binomial-product', A];
  const first = { day: CODE, done: DONE, again: [A], fresh: { 'found-distribute': OLD, 'lin-two-step': OLD, 'expr-binomial-product': OLD, [A]: CODE }, xp: 40, streak: 2, freezes: 0, abilities: [], solved: 9, quests: 1 };
  const dec = SC.decode(SC.encode(first)).snapshot;
  ok(same(dec.again, [A]) && dec.fresh[A] === CODE, 'again: the code says which skill is still to be solved on another day');
  let prog = PG.init();
  dec.done.forEach((id) => { prog = PG.step(cat, prog, { type: 'restore', id, doneOn: dec.fresh[id], freshOn: dec.fresh[id], again: dec.again.includes(id), today: TODAY }); });
  ok(PG.status(cat, prog, A, TODAY) === 'refresh' && prog.skills[A].again === true && prog.skills['lin-two-step'].again === undefined, 'again: loaded on a later day it is ready for a refresh, with its mark');
  [{ codeDay: CODE }, { codeDay: null }].forEach((o) => {
    for (let seed = 1; seed <= 20; seed++) {
      const qs = pick(prog, TODAY, Object.assign({ seed }, o)), later = qs.filter((q) => q.laterDay);
      ok(qs.length === 3 && later.length === 1 && later[0].skill === A, `again: seed ${seed}, ${o.codeDay ? 'a code' : 'no code'}: the later-day question is on it`);
    }
  });
  // two skills from the code's day, one of them still to be solved again: that one is asked, whatever the seed
  const two = PG.step(cat, prog, { type: 'restore', id: 'sys-substitution', doneOn: CODE, freshOn: CODE, today: TODAY });
  for (let seed = 1; seed <= 20; seed++) ok(pick(two, TODAY, { seed }).find((q) => q.laterDay).skill === A, `again: it comes before another skill of the code's day (seed ${seed})`);
  const q = pick(prog, TODAY).find((x) => x.laterDay);
  const right = PG.step(cat, prog, { type: 'reviewed', id: q.skill, ok: true, today: TODAY }), miss = PG.step(cat, prog, { type: 'reviewed', id: q.skill, ok: false, today: TODAY });
  ok(PG.status(cat, right, A, TODAY) === 'done' && right.skills[A].again === undefined && SC.decode(SC.encode(Object.assign({}, first, PG.snapshot(cat, right), { day: TODAY }))).snapshot.again.length === 0, 'again: a right answer finishes it for good, and the new code says so');
  ok(PG.status(cat, miss, A, TODAY) === 'refresh' && miss.skills[A].done && miss.skills[A].again === true, 'again: a miss takes nothing away: still done, still to be solved again');
  ok(PG.status(cat, PG.step(cat, prog, { type: 'reviewed', id: A, ok: true, today: CODE }), A, CODE) === 'today', 'again: a right answer on the same day is not a later day');
}

// ---------------------------------------------------------------- 7. random students
let fuzzRounds = 0, fuzzSteps = 0;
{
  let x = 2026;
  const rnd = (n) => { x = (x * 69069 + 1) % 4294967296; return Math.floor(x / 4294967296 * n); };
  const DAYS = [TODAY, '2026-11-11', CODE, WEEK, OLD, '2026-09-01'];
  const EVENTS = ['start', 'not-today', 'offer-again', 'answer', 'answer', 'answer', 'next', 'next', 'stop', 'nonsense', 'opened'];
  const leavesOk = (v, key) => (v === null ? false : typeof v === 'boolean' ? true : typeof v === 'string' ? (key === 'id' || key === 'list') && !!cat.byId[v] : Array.isArray(v) ? v.every((y) => leavesOk(y, typeof y === 'string' ? 'list' : key)) : typeof v === 'object' ? Object.keys(v).every((k) => leavesOk(v[k], k)) : false);
  for (let round = 0; round < 300; round++) {
    fuzzRounds++;
    const n = 1 + rnd(25), list = [];
    for (let i = 0; i < n; i++) { const id = cat.ids[rnd(cat.ids.length)]; if (!list.some((e) => e[0] === id)) list.push([id, DAYS[rnd(DAYS.length)]]); }
    const prog0 = record(list), used = {};
    for (let i = rnd(30); i > 0; i--) used[D.problems[rnd(D.problems.length)].id] = true;
    const opts = { seed: round, codeDay: rnd(4) ? CODE : null, used, count: rnd(5) ? undefined : rnd(6), config: rnd(6) ? undefined : { laterDaySlots: rnd(3), redo: !!rnd(2), retries: rnd(3), minDays: 1 + rnd(9) } };
    if (opts.count === undefined) delete opts.count;
    if (opts.config === undefined) delete opts.config;
    let qs = null, w = null;
    try { qs = checkPicks(prog0, pick(prog0, TODAY, opts), opts, `fuzz ${round}`); } catch (e) { ok(false, `fuzz ${round}: pick() threw ${e.message}`); continue; }
    try {
      w = student(qs, { prog: prog0, config: opts.config });
      const cfg = Object.assign({}, R, opts.config || {});
      let prev = w.view().phase, reviewed = {}, total = null, lastN = 0;
      for (let k = 0; k < 40; k++) {
        fuzzSteps++;
        const type = EVENTS[rnd(EVENTS.length)], ev = type === 'answer' ? { type, ok: [true, false, null][rnd(3)] } : { type }, qBefore = w.st.questions.length, cur = w.st.questions[w.st.at], phaseBefore = w.st.phase;
        // a problem opened on the Practice tab: one of the review's own (a question or the redo behind one), or another
        if (type === 'opened') { const mine = w.st.questions.reduce((a, q) => a.concat([q.key], q.alt ? [q.alt.key] : []), []); ev.key = mine.length && rnd(4) ? mine[rnd(mine.length)] : D.problems[rnd(D.problems.length)].id; }
        const resultsBefore = JSON.stringify(w.st.results), progBefore = JSON.stringify(w.prog), xpBefore = w.xp;
        const fx = w.send(ev), v = w.view();
        if (type === 'opened') {
          const from = w.st.phase === 'feedback' ? w.st.at + 1 : w.st.phase === 'question' ? w.st.at : 0;
          ok(JSON.stringify(w.st.results) === resultsBefore && JSON.stringify(w.prog) === progBefore && w.xp === xpBefore && fx.every((e) => ['replaced', 'left-out', 'question', 'done'].includes(e.type)), `fuzz ${round}: an opened problem gives no result, no "reviewed" and no XP`);
          if (w.st.phase !== 'done' && w.st.phase !== 'none') ok(!w.st.questions.some((q, i) => (i >= from && q.key === ev.key) || (q.alt && q.alt.key === ev.key)), `fuzz ${round}: an opened problem is never asked afterwards, as a question or as a redo`);
          ok(w.st.questions.length <= qBefore && w.st.at <= w.st.questions.length, `fuzz ${round}: an opened problem never adds a question`);
        }
        // the phases only move forward along the flow
        const moves = { none: ['none'], offer: ['offer', 'question', 'away', 'done', 'none'], away: ['away', 'offer', 'none'], question: ['question', 'feedback', 'done'], feedback: ['feedback', 'question', 'done'], done: ['done'] };
        ok(moves[prev].includes(v.phase), `fuzz ${round}: ${prev} → ${v.phase} on ${type}`);
        prev = v.phase;
        // step Q4: once the review runs its total never changes, the numbers only go up, and a redo has none
        if (type === 'start' && fx.length) total = v.total;
        if (v.phase === 'question' || v.phase === 'feedback') {
          ok(total !== null && v.total === total && (v.question.redo ? v.number === null : v.number >= Math.max(1, lastN) && v.number <= total), `fuzz ${round}: the counter keeps its total (${v.number} of ${v.total}, began with ${total})`);
          if (!v.question.redo) lastN = v.number;
        }
        fx.forEach((e) => {
          if (e.type === 'reviewed') { ok(!cur.redo && !reviewed[e.id] && prog0.skills[e.id].done, `fuzz ${round}: one "reviewed" per skill, never for a redo`); reviewed[e.id] = true; }
          if (e.type === 'xp') ok(e.amount === cfg.xp && !cur.redo, `fuzz ${round}: XP only for a first question answered right`);
          if (e.type === 'redo-added') ok(cfg.redo && w.st.questions.length === qBefore + 1 && w.st.questions[w.st.questions.length - 1].id === e.id && w.st.questions[w.st.questions.length - 1].redo === true, `fuzz ${round}: the redo is added last`);
          if (e.type === 'worked') ok(same(e.lines.map((l) => l.line), byProblem[e.id].solution), `fuzz ${round}: the worked lines are the problem's solution`);
        });
        if (phaseBefore === 'question' && v.phase === 'question' && type === 'answer') ok(fx.length === 1 && fx[0].type === 'again', `fuzz ${round}: the same question again only after an unreadable answer`);
        if (v.phase === 'question') ok(!/"line"|"worked"|"alt"/.test(JSON.stringify(v)), `fuzz ${round}: no worked line on a question screen`);
        const redoSkills = w.st.questions.filter((q) => q.redo).map((q) => q.skill);
        ok(new Set(redoSkills).size === redoSkills.length && w.st.questions.length <= 2 * qs.length, `fuzz ${round}: at most one redo per skill`);
        ok(leavesOk(RV.teacherSummary(w.st)), `fuzz ${round}: the teacher summary holds ids and true / false only`);
      }
      // the record: only freshness and "ready for a refresh" of reviewed skills moved; done never went back
      Object.keys(prog0.skills).forEach((id) => {
        const a = prog0.skills[id], b = w.prog.skills[id], rest = (r) => JSON.stringify(Object.assign({}, r, { freshOn: null, stale: null }));
        ok(b.done === true && rest(a) === rest(b), `fuzz ${round}: ${id} stays done and nothing else in its record moves`);
        if (!reviewed[id]) ok(a.freshOn === b.freshOn && a.stale === b.stale, `fuzz ${round}: ${id} was not reviewed, so it is as fresh as before`);
      });
      const sum = RV.teacherSummary(w.st);
      ok(sum.reviewed.every((r) => reviewed[r.id]) && sum.reviewed.length === Object.keys(reviewed).length && w.xp === sum.stillGotIt.length * cfg.xp, `fuzz ${round}: the teacher summary matches the "reviewed" effects, and the XP the skills still got`);
      sum.reviewed.forEach((r) => ok(w.prog.skills[r.id].stale === !r.ok && (r.ok ? w.prog.skills[r.id].freshOn === TODAY : w.prog.skills[r.id].freshOn === prog0.skills[r.id].freshOn), `fuzz ${round}: ${r.id} is ${r.ok ? 'fresh today' : 'ready for a refresh'}`));
    } catch (e) { ok(false, `fuzz ${round}: the flow threw ${e.message}`); }
  }
  // odd input never throws
  [undefined, null, {}, { type: 'answer' }, { type: 'start', extra: 1 }].forEach((ev) => { try { RV.step(undefined, ev); RV.step(RV.init(null), ev); RV.view(null); RV.teacherSummary(undefined); ok(true, 'odd input'); } catch (e) { ok(false, `odd input threw: ${e.message}`); } });
  try { ok(same(RV.pick(cat, PG.init(), TODAY), []) && same(RV.pick(cat, null, TODAY, {}), []) && same(RV.due(null, null, TODAY), []), 'pick() and due() with nothing to work on give nothing'); } catch (e) { ok(false, `pick() with nothing threw: ${e.message}`); }
}

// ---------------------------------------------------------------- 8. the teacher summary: ids and true / false only
{
  const w = student(QS);
  w.send({ type: 'start' }); w.send({ type: 'answer', ok: false }); w.send({ type: 'next' }); w.send({ type: 'answer', ok: null }); w.send({ type: 'answer', ok: true }); w.send({ type: 'next' });
  w.send({ type: 'answer', ok: true }); w.send({ type: 'next' }); w.send({ type: 'answer', ok: false }); w.send({ type: 'next' });
  const sum = RV.teacherSummary(w.st), text = JSON.stringify(sum);
  const walk = (v, key) => {
    if (typeof v === 'boolean') return;
    if (typeof v === 'string') { ok(!!cat.byId[v], `the teacher summary's "${key}" holds a skill id (${v})`); return; }
    if (Array.isArray(v)) { v.forEach((y) => walk(y, key)); return; }
    if (v && typeof v === 'object') { Object.keys(v).forEach((k) => walk(v[k], k)); return; }
    ok(false, `the teacher summary's "${key}" is neither an id nor true / false (${v})`);
  };
  walk(sum, 'summary');
  ok(same(Object.keys(sum).sort(), ['declined', 'declinedFirst', 'finished', 'offered', 'redo', 'refresh', 'reviewed', 'started', 'stillGotIt', 'stopped']), 'the teacher summary\'s fields');
  w.st.questions.forEach((q) => {
    ok(!text.includes(q.id) && !text.includes(JSON.stringify(q.check).slice(1, -1)), `the teacher summary never names a problem or its text (${q.id})`);
    q.worked.forEach((l) => ok(l.line.length < 3 || !text.includes(JSON.stringify(l.line).slice(1, -1)), `the teacher summary never holds a worked line of ${q.id}`));
  });
  // the state never holds a typed answer: the page passes only true, false or null
  const st = JSON.stringify(w.st);
  ok(!/typed|answerText|"input"/.test(st) && w.st.results.every((r) => same(Object.keys(r).sort(), ['laterDay', 'ok', 'redo', 'skill'])), 'the state keeps skill ids and true / false for each answer, never what was typed');
}

// ---------------------------------------------------------------- 9. plain ES5, no DOM, storage, clock or network
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'review.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`|\.\.\.|\bclass\b|\bawait\b|\basync\b/.test(src), 'review.js is plain ES5');
  ok(!/document\.|window\.|localStorage|sessionStorage|indexedDB|cookie|fetch\(|XMLHttpRequest|sendBeacon|Date\.now|new Date\(|setTimeout|setInterval|Math\.random/.test(src), 'review.js: no DOM, storage, network, clock or randomness of its own');
  ok(/root\.StepCheckReview = factory\(/.test(src) && /module\.exports = factory\(/.test(src), 'review.js is UMD (window.StepCheckReview)');
  // no number of the rules is written into the module: they come from the review section
  ok(['minDays', 'count', 'xp', 'redo', 'laterDaySlots', 'minLines', 'preferLines', 'retries', 'levels', 'skipKinds'].every((k) => new RegExp('R\\.' + k + '\\b').test(src)), 'every number of the rules comes from the review section of src/tree-config.js');
  const cfg = fs.readFileSync(path.join(__dirname, '..', 'src', 'tree-config.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(cfg), 'tree-config.js stays plain ES5');
}

// ---------------------------------------------------------------- never a warm-up (step A2)
{
  const warmSkills = [...new Set(D.problems.filter((p) => p.warmOnly).map((p) => p.skills[0]))];
  ok(warmSkills.length > 0 && warmSkills.every((id) => cat.byId[id].main.some((pid) => !byProblem[pid].warmOnly)), `${warmSkills.length} skills have warm-ups, each with problems that count too`);
  let warmAsked = 0, asked = 0, without = 0;
  const flagless = D.problems.map((p) => (p.warmOnly ? Object.assign({}, p, { warmOnly: undefined }) : p));
  warmSkills.forEach((id) => { for (let seed = 1; seed <= 12; seed++) {
    pick(record([[id, OLD]]), TODAY, { seed }).forEach((q) => { asked++; [q, q.alt].forEach((x) => { if (x && byProblem[x.id].warmOnly) warmAsked++; }); });
    pick(record([[id, OLD]]), TODAY, { seed, problems: flagless }).forEach((q) => { if (byProblem[q.id].warmOnly) without++; });
  } });
  ok(asked > 0 && warmAsked === 0, `no review question and no redo is a warm-up (${asked} questions asked, ${warmAsked} warm-ups)`);
  ok(without > 0, `and without the flag some would be (${without}: the check can fail)`);
}

// ---------------------------------------------------------------- the numbers
console.log(`  review problems: ${pickableCount} bank and pool problems can be a review question (a worked solution of ${R.minLines} lines or more, not a guess), of ${D.problems.length}`);
console.log(`  skills with at least one review problem: ${WITH.length} of ${cat.ids.length}; with at least two (so a redo exists): ${WITH2.length}`);
console.log(`  skills with none (${NONE.length}): ${NONE.join(', ')}`);
{
  const first = (id) => { const plain = pickable[id].filter((p) => !p.story); return plain.length ? plain : pickable[id]; };
  const long = WITH.filter((id) => first(id).some((p) => p.solution.length >= R.preferLines));
  console.log(`  asked with a worked solution of ${R.preferLines} lines or more: ${long.length} skills; with a ${R.minLines}-line one (they have no longer one of the kind asked): ${WITH.length - long.length}`);
}
console.log(`  worked lines: ${linesShown}, with a move name: ${movesNamed}`);
console.log(`  flow: ${scripted} scripted students, ${fuzzRounds} random students (${fuzzSteps} steps)`);
fails.slice(0, 40).forEach((f) => console.log('FAIL review: ' + f));
console.log(`Review: ${WITH.length} skills with a review problem; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
