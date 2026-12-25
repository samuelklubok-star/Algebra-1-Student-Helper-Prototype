/*
 * Checks progress on the skill tree (src/progress.js, T2) in Node.
 * Usage: node test/progress.js
 *
 *  - the catalog: which skills can be finished now and which are "coming soon", and the skills open at the start;
 *    a coming-soon skill never blocks the skills after it (since Part 4 none is coming soon, so these run on a catalog
 *    trimmed of two skills' problems, section 1b);
 *  - the done rule from src/tree-config.js: different problems, no help (help that opened by itself is not help),
 *    the explanation, only on an open skill, a done skill never goes back; config overrides;
 *  - hard locks, the tutor's unlock and undo, "working on it", the refresh glow by date, mark-done;
 *  - a scripted student who finishes every skill that can be finished, in order; random events never break the rules;
 *  - a review question (the 'reviewed' event): fresh today or "ready for a refresh", only on a done skill, nothing else
 *    moves, and a save-code round trip keeps the new freshness;
 *  - step() never changes the record it is given; the record holds ids, keys, counts and dates only; ES5.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const P = require('../src/progress.js');
const CFG = require('../src/tree-config.js');
const D = require('../src/problems.js');
const skills = require('../data/skills.json');

// the record 3,000 events made with the code before step C1 (section 4c1)
const BEFORE_C1 = '773ff377cc754f08';
// the record 4,000 events made with the code before step C2 (section 4c2)
const BEFORE_C2 = '00402a3484de8288';

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const cat = P.catalog(skills, D.problems, D.typedSkillIds);
const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
const DAY = '2026-10-26';
const st = (state, id, today) => P.status(cat, state, id, today || DAY);
// Changed on purpose (step C2, item 5): a skill that meets the rule is "done today" (status 'today') until one more solve
// with no help on a later day; from the next day on it shows "ready for a refresh" until then. Checks below that asked for
// 'done' right after the practice now ask for 'today'; `finished` asks only whether the skill is done at all.
const finished = (state, id, today) => P.isDone(st(state, id, today));
// Sections 1 to 4c are the scenarios from before Part 2, item 4a: they run under the override that brings back the plain
// rule (no varied or spaced solve needed), as the item asked; section 4d checks the owner's rule with the real config.
const PLAIN = { done: { varied: { need: 0 }, spaced: { need: 0 } } };
const deepMerge = (a, b) => { const out = Object.assign({}, a); Object.keys(b || {}).forEach((k) => { out[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && out[k] && typeof out[k] === 'object' ? deepMerge(out[k], b[k]) : b[k]; }); return out; };
const plain = (opts) => Object.assign({}, opts || {}, { config: deepMerge(PLAIN, (opts && opts.config) || {}) });
function send(state, ev, opts) {
  const before = JSON.stringify(state);
  const next = P.step(cat, state, Object.assign({ today: DAY }, ev), plain(opts));
  ok(JSON.stringify(state) === before, `step(${ev.type}) changed the record it was given`);
  return next;
}
const solve = (state, skillsList, key, help, opts) => send(state, { type: 'solved', key, skills: skillsList, help: help || [] }, opts);
// Changed on purpose (step C1, item 3): the done rule's explanation is a step named on the tree (named: true). Words in the
// free-text box (`written`) count only with the switch done.explanation.written.
const explain = (state, skillsList, opts) => send(state, { type: 'explained', skills: skillsList, named: true }, opts);
const written = (state, skillsList, words, opts) => send(state, { type: 'explained', skills: skillsList, words }, opts);
// What a skill needs, worked out here from the config and the bank alone (never from src/progress.js): is every counting
// problem one a guess can answer, does any offer naming, and the whole rule on a record
const IN_SK = CFG.progress.interpret.skills, IN_NEED = CFG.progress.interpret.firstTryRight;
const GUESS_KINDS = CFG.diagnostic.guessKinds, NO_NAMING = CFG.progress.done.explanation.noNaming || [];
const kindsOf = Object.fromEntries(cat.ids.map((id) => [id, D.problems.filter((p) => !p.warmOnly && p.skills.includes(id)).map((p) => p.kind)]));
const allGuess = (id) => kindsOf[id].length > 0 && kindsOf[id].every((k) => GUESS_KINDS.includes(k));
const offersNaming = (id) => kindsOf[id].some((k) => !NO_NAMING.includes(k));
const wholeRule = (id, r) => (IN_SK.includes(id) ? r.clean.length >= IN_NEED : r.clean.length >= 3 && (r.explained || !offersNaming(id)) && r.varied >= 1 && r.spaced >= 1);
// finish one skill by the rule: three different problems with no help, then an explanation
function finish(state, id, tag) {
  for (let i = 0; i < CFG.progress.done.problems; i++) state = solve(state, [id], (tag || id) + ':' + i);
  return explain(state, [id]);
}

// ------------------------------------------------------------------ 1. the catalog
const can = cat.ids.filter((id) => cat.byId[id].canFinish), soon = cat.ids.filter((id) => !cat.byId[id].canFinish);
ok(can.length + soon.length === skills.length && cat.ids.length === skills.length, 'every skill in the catalog');
// section 5's generated pool gives every foundations and linear-equations skill the engine can check its problems
ok(can.length === 141 && soon.length === 0, `all 141 skills can be finished now, none is coming soon (${can.length}, ${soon.length}; 110 and 31 before Part 4; 56 and 85 before part 2)`);
can.forEach((id) => {
  const c = cat.byId[id], n = c.problems.length;
  ok(n >= CFG.progress.canFinish.problems || (n >= CFG.progress.canFinish.withTyped && D.typedSkillIds.includes(id)), `${id} can be finished: ${n} problems${c.typed ? ', typed problems reach it' : ''}`);
  ok(c.problems.length === new Set(c.problems).size && c.problems.every((pid) => D.problems.some((p) => p.id === pid && p.skills.includes(id))), `${id}: its problems list it`);
  ok(c.main.every((pid) => D.problems.find((p) => p.id === pid).skills[0] === id), `${id}: main-skill problems first`);
});
soon.forEach((id) => {
  const n = cat.byId[id].problems.length;
  ok(n < CFG.progress.canFinish.problems && !(n >= CFG.progress.canFinish.withTyped && D.typedSkillIds.includes(id)), `${id} is coming soon (${n} problems)`);
});
let s0 = P.init();
const open0 = cat.ids.filter((id) => st(s0, id) === 'open');
// open at the start: every skill that can be finished whose prerequisites can't be finished and have nothing finishable
// under them (a coming-soon skill never blocks by itself, but a finishable skill under it still does)
const expectOpen = can.filter((id) => cat.byId[id].prerequisites.every((p) => !cat.byId[p].canFinish && P.view(cat, s0, p, DAY).missing.length === 0)).sort();
ok(open0.sort().join() === expectOpen.join() && open0.length >= 4 && open0.includes('found-integer-add-sub'), `open at the start: ${open0}`);
ok(cat.ids.every((id) => ['open', 'locked', 'soon'].includes(st(s0, id))), 'at the start every skill is open, locked or coming soon');
soon.forEach((id) => ok(st(s0, id) === 'soon', `${id} shows "coming soon"`));
// a locked skill's missing list names only skills that can be finished, or coming-soon ones with something missing under them
cat.ids.filter((id) => st(s0, id) === 'locked').forEach((id) => {
  const v = P.view(cat, s0, id, DAY);
  ok(v.missing.length > 0, `${id}: locked with something missing`);
  v.missing.forEach((m) => ok(cat.byId[m].canFinish || P.view(cat, s0, m, DAY).missing.length > 0, `${id}: ${m} blocks it only if it can be finished or has a blocker under it`));
});
// coming soon never blocks: a skill whose prerequisites are all coming soon (with nothing finishable under them) is open
cat.ids.filter((id) => cat.byId[id].canFinish && cat.byId[id].prerequisites.every((p) => !cat.byId[p].canFinish && P.view(cat, s0, p, DAY).missing.length === 0))
  .forEach((id) => ok(st(s0, id) === 'open', `${id}: only coming-soon skills under it, so it is open`));

// ------------------------------------------------------------------ 1b. coming soon, on a catalog that still has some
// Since Part 4 every skill can be finished, so the checks above that walk the coming-soon skills walk none. The rules
// stay in src/progress.js (a skill with too few problems is coming soon, and coming soon never blocks), so they run here
// on a catalog built without the problems of two skills: found-plot-points (a root: the skills over it must open) and
// lin-distribute (with finishable skills under it: the skills over it wait for those, never for lin-distribute itself).
const SOON_IDS = ['found-plot-points', 'lin-distribute'];
const catS = P.catalog(skills, D.problems.filter((p) => !p.skills.some((k) => SOON_IDS.includes(k))), D.typedSkillIds);
const canS = catS.ids.filter((id) => catS.byId[id].canFinish), soonS = catS.ids.filter((id) => !catS.byId[id].canFinish);
const stS = (state, id) => P.status(catS, state, id, DAY);
ok(soonS.length > 0 && SOON_IDS.every((id) => soonS.includes(id)), `the trimmed catalog has coming-soon skills (${soonS.join(', ')})`);
soonS.forEach((id) => {
  const n = catS.byId[id].problems.length;
  ok(n < CFG.progress.canFinish.problems && !(n >= CFG.progress.canFinish.withTyped && D.typedSkillIds.includes(id)), `trimmed: ${id} is coming soon (${n} problems)`);
  ok(stS(s0, id) === 'soon', `trimmed: ${id} shows "coming soon"`);
});
ok(catS.ids.every((id) => ['open', 'locked', 'soon'].includes(stS(s0, id))), 'trimmed: at the start every skill is open, locked or coming soon');
const lockedS = catS.ids.filter((id) => stS(s0, id) === 'locked');
ok(lockedS.length > 0, `trimmed: some skills are locked at the start (${lockedS.length})`);
lockedS.forEach((id) => {
  const v = P.view(catS, s0, id, DAY);
  ok(v.missing.length > 0, `trimmed: ${id}: locked with something missing`);
  v.missing.forEach((m) => ok(catS.byId[m].canFinish || P.view(catS, s0, m, DAY).missing.length > 0, `trimmed: ${id}: ${m} blocks it only if it can be finished or has a blocker under it`));
});
// coming soon never blocks: the skills over found-plot-points with nothing else under them are open at the start
const overRoot = canS.filter((id) => catS.byId[id].prerequisites.every((p) => !catS.byId[p].canFinish && P.view(catS, s0, p, DAY).missing.length === 0));
ok(overRoot.length > 0 && overRoot.includes('func-is-function') && overRoot.includes('stat-dot-plot-histogram'), `trimmed: skills with only coming-soon skills under them (${overRoot.join(', ')})`);
overRoot.forEach((id) => ok(stS(s0, id) === 'open', `trimmed: ${id}: only coming-soon skills under it, so it is open`));
// a coming-soon skill with something finishable under it still waits for that: lin-justify-steps (over lin-distribute
// alone) is locked at the start, by lin-distribute with its blockers under it
ok(stS(s0, 'lin-justify-steps') === 'locked' && P.view(catS, s0, 'lin-justify-steps', DAY).missing.includes('lin-distribute') && P.view(catS, s0, 'lin-distribute', DAY).missing.length > 0,
  'trimmed: lin-justify-steps waits for the finishable skills under the coming-soon lin-distribute');
// a student who finishes every skill that can be finished, in order (the plain rule): every one gets done, never blocked
// by a coming-soon skill; lin-justify-steps opens with lin-distribute still coming soon; the coming-soon skills stay so
{
  const sendS = (state, ev) => {
    const before = JSON.stringify(state), next = P.step(catS, state, Object.assign({ today: DAY }, ev), plain());
    ok(JSON.stringify(state) === before, `trimmed: step(${ev.type}) changed the record it was given`);
    return next;
  };
  let sS = s0, guard = 0, justifyOpenedSoon = false;
  for (;;) {
    const todo = canS.filter((id) => stS(sS, id) === 'open');
    if (!todo.length || guard++ > 400) break;
    todo.forEach((id) => {
      for (let i = 0; i < Math.max(CFG.progress.done.problems, IN_NEED); i++) sS = sendS(sS, { type: 'solved', key: id + ':t' + i, skills: [id], help: [], interpret: { firstTry: true, words: true } });
      sS = sendS(sS, { type: 'explained', skills: [id], named: true });
    });
    if (stS(sS, 'lin-justify-steps') === 'open' && stS(sS, 'lin-distribute') === 'soon') justifyOpenedSoon = true;
  }
  const leftS = canS.filter((id) => !P.isDone(stS(sS, id)));
  ok(leftS.length === 0, `trimmed: every skill that can be finished gets done, none blocked by a coming-soon skill (left: ${leftS.join(', ') || 'none'})`);
  ok(justifyOpenedSoon || P.isDone(stS(sS, 'lin-justify-steps')), 'trimmed: lin-justify-steps opens while lin-distribute is still coming soon');
  ok(soonS.every((id) => stS(sS, id) === 'soon'), 'trimmed: coming-soon skills stay coming soon after everything else is done');
}

// ------------------------------------------------------------------ 2. the done rule
const ONE = 'found-integer-add-sub';   // open at the start (no prerequisites), with problems from the pool
const TWO = 'found-integer-mult-div';  // another one
let s = s0;
s = solve(s, [ONE], 'a'); s = solve(s, [ONE], 'b');
ok(st(s, ONE) === 'open' && P.view(cat, s, ONE, DAY).clean === 2, 'two problems: still open, 2 counted');
s = solve(s, [ONE], 'b');
ok(P.view(cat, s, ONE, DAY).clean === 2, 'the same problem again does not count twice');
s = solve(s, [ONE], 'c', [{ kind: 'hint-2', asked: true }]);
ok(P.view(cat, s, ONE, DAY).clean === 2 && P.view(cat, s, ONE, DAY).helped === 1, 'a problem solved with a hint asked for counts as helped, not clean');
s = solve(s, [ONE], 'd', [{ kind: 'hint-1', asked: false }, { kind: 'card', asked: false }]);
ok(P.view(cat, s, ONE, DAY).clean === 3, 'a hint 1 or picture card that opened by itself is not help (autoHelpCounts false)');
ok(!finished(s, ONE), 'three problems but no explanation: not done');
// Changed on purpose (step C1, item 3): writing in the free-text box never counts now, however long; a step named does
s = written(s, [ONE], 40);
ok(!finished(s, ONE) && !P.view(cat, s, ONE, DAY).explained, 'words in the free-text box never count, however many');
const WRITTEN = { config: { done: { explanation: { written: true } } } };
ok(!P.view(cat, written(s, [ONE], 2, WRITTEN), ONE, DAY).explained && P.view(cat, written(s, [ONE], 3, WRITTEN), ONE, DAY).explained, 'config: done.explanation.written brings the free-text box back (3 words or more)');
s = explain(s, [ONE]);
ok(st(s, ONE) === 'today' && P.view(cat, s, ONE, DAY).doneOn === DAY && P.view(cat, s, ONE, DAY).source === 'practice', 'three problems and a step named on the tree: done today, by practice');
// a done skill never goes back
let s2 = s;
s2 = solve(s2, [ONE], 'e', [{ kind: 'hint-3', asked: true }]);
s2 = send(s2, { type: 'flagged', key: 'e', skills: [ONE] });
s2 = send(s2, { type: 'relock', id: ONE });
ok(st(s2, ONE) === 'today', 'help, flagged lines and a relock never undo a done skill');
// explanation first, then problems
let s3 = explain(s0, [ONE]);
for (const k of ['x', 'y', 'z']) s3 = solve(s3, [ONE], k);
ok(st(s3, ONE) === 'today', 'the explanation can come before the problems');
// help kinds from the config, each one
CFG.progress.done.help.forEach((kind) => {
  const r = solve(s0, [ONE], 'k', [{ kind, asked: true }]);
  ok(P.view(cat, r, ONE, DAY).clean === 0 && P.view(cat, r, ONE, DAY).helped === 1, `help "${kind}" asked for: not clean`);
});
ok(P.view(cat, solve(s0, [ONE], 'k', [{ kind: 'flagged', asked: true }]), ONE, DAY).clean === 1, 'a flagged line fixed alone is not help');
// the owner's decision (December 2026 feel review, item 3): a worked example seen on the problem is help whichever
// button showed it ("See an example": 'example'; "What's next?" level 4: 'next-4'); the kind note with no example,
// "What's next?" levels 1 to 3 and the warm-up are not
['example', 'next-4'].forEach((kind) => ok(CFG.progress.done.help.indexOf(kind) >= 0, `help "${kind}" (a worked example on the problem) is in the help list`));
['example-none', 'next-4-none', 'next-1', 'next-2', 'next-3', 'warm-up'].forEach((kind) => {
  ok(P.view(cat, solve(s0, [ONE], 'k', [{ kind, asked: true }]), ONE, DAY).clean === 1, `"${kind}" is not help`);
});
// config overrides
const easy = { config: { done: { problems: 1, explanation: { need: false } } } };
ok(st(solve(s0, [ONE], 'q', [], easy), ONE) === 'today', 'config: one problem and no explanation');
ok(P.view(cat, solve(s0, [ONE], 'q', [{ kind: 'hint-1', asked: false }], { config: { done: { autoHelpCounts: true } } }), ONE, DAY).helped === 1, 'config: help that opened by itself can count');
const mainOnly = solve(s0, ['found-distribute', ONE], 'm', [], { config: { done: { credit: 'main' } } });
ok(P.view(cat, mainOnly, 'found-distribute', DAY).clean === 1 && P.view(cat, mainOnly, ONE, DAY).clean === 0, 'config credit "main": only the first skill counts');
const allCredit = solve(s0, ['found-distribute', ONE], 'm');
ok(P.view(cat, allCredit, 'found-distribute', DAY).clean === 1 && P.view(cat, allCredit, ONE, DAY).clean === 1, 'credit "used" (the default) and "all": every skill the problem lists counts');
ok(CFG.progress.done.problems === 3, 'overrides leave the config as it was');
ok(JSON.stringify(solve(s0, ['no-such-skill'], 'n').skills) === '{}', 'unknown skill ids are ignored');
ok(Object.keys(solve(s0, [ONE], '').skills).length === 0 || P.view(cat, solve(s0, [ONE], ''), ONE, DAY).clean === 0, 'a solve with no key counts nothing');

// ------------------------------------------------------------------ 3. hard locks, the tutor, working on it, refresh
const LOCKED = 'lin-two-step';
const NEEDS = P.view(cat, s0, LOCKED, DAY).missing;
ok(st(s0, LOCKED) === 'locked' && NEEDS.includes('found-one-step-equation'), `lin-two-step waits for the one-step equation (${NEEDS})`);
let sl = finish(s0, LOCKED);
ok(st(sl, LOCKED) === 'locked' && P.view(cat, sl, LOCKED, DAY).clean === 3, 'work on a locked skill is kept, but it is not done while locked');
// finish what it needs, and what those need first (with the pool, the one-step equation itself waits on integer skills)
const finishDeep = (state, id) => { cat.byId[id].prerequisites.filter((p) => cat.byId[p].canFinish && !finished(state, p)).forEach((p) => { state = finishDeep(state, p); }); return finish(state, id); };
NEEDS.forEach((id) => { sl = finishDeep(sl, id); });
ok(st(sl, 'found-one-step-equation') === 'today' && st(sl, LOCKED) === 'today', 'when what it needs is done today, the locked skill opens and is done at once (it already met the rule)');
let su = send(s0, { type: 'unlock', id: LOCKED });
ok(st(su, LOCKED) === 'open' && P.view(cat, su, LOCKED, DAY).unlocked, 'the tutor unlocks a locked skill');
su = finish(su, LOCKED);
ok(st(su, LOCKED) === 'today', 'an unlocked skill can be done');
let sr = send(send(s0, { type: 'unlock', id: LOCKED }), { type: 'relock', id: LOCKED });
ok(st(sr, LOCKED) === 'locked', 'the tutor can lock it again');
let sw = send(s0, { type: 'flagged', key: 'f', skills: [ONE] });
ok(st(sw, ONE) === 'working', 'a flagged line: working on it');
ok(st(send(s0, { type: 'help', key: 'h', skills: [ONE], kind: 'hint-2', asked: true }), ONE) === 'working', 'a hint asked for: working on it');
ok(st(send(s0, { type: 'help', key: 'h', skills: [ONE], kind: 'hint-1', asked: false }), ONE) === 'open', 'a hint that opened by itself: still open');
ok(st(solve(s0, [ONE], 'h', [{ kind: 'explore', asked: true }]), ONE) === 'working', 'a problem solved with help: working on it');
ok(st(send(s0, { type: 'flagged', key: 'f', skills: [LOCKED] }), LOCKED) === 'locked', 'a locked skill stays locked with a flagged line');
// refresh: by date only
const days = CFG.progress.refresh.days;
const later = (n) => { const d = new Date(Date.UTC(2026, 9, 26 + n)); return d.toISOString().slice(0, 10); };
// Changed on purpose (step C2, item 5): this counted from the day the skill was done; the `days` now start with the solve on
// a later day that finishes it for good, and a skill done on one day only is ready for that solve from the next day on
ok(st(s, ONE, later(1)) === 'refresh' && P.view(cat, s, ONE, later(1)).againNow === true, 'done on one day only: ready for the later day\'s solve from the next day on');
{
  const s1 = send(s, { type: 'solved', key: 'next-day', skills: [ONE], help: [], today: later(1) });
  ok(st(s1, ONE, later(1)) === 'done' && st(s1, ONE, later(days)) === 'done' && st(s1, ONE, later(days + 1)) === 'refresh', `ready for a refresh ${days} days after it was last solved`);
}
let sf = send(s, { type: 'solved', key: 'later', skills: [ONE], help: [], today: later(days) });
ok(st(sf, ONE, later(days)) === 'done' && st(sf, ONE, later(2 * days)) === 'refresh', 'a problem solved with no help keeps it fresh for another stretch');
ok(st(send(s, { type: 'solved', key: 'later', skills: [ONE], help: [{ kind: 'hint-2', asked: true }], today: later(days) }), ONE, later(days)) === 'refresh', 'with help it stays ready for a refresh');
ok(st(s, ONE) === 'today', 'no date given: never a refresh');
let sm = send(s0, { type: 'mark-done', id: LOCKED, source: 'diagnostic' });
ok(st(sm, LOCKED) === 'done' && P.view(cat, sm, LOCKED, DAY).source === 'diagnostic', 'mark-done (for the diagnostic and the save code)');
ok(st(sm, 'lin-combine-first') === 'locked' || st(sm, 'lin-combine-first') === 'open', 'skills after a marked one follow the usual locks');
// the tutor's summary
const T = P.tutor(cat, send(send(solve(s0, [TWO], 'p', [{ kind: 'hint-3', asked: true }]), { type: 'flagged', key: 'f', skills: [ONE] }), { type: 'unlock', id: LOCKED }), DAY);
ok(T.gaps.map((g) => g.id).sort().join() === [ONE, TWO].sort().join() && T.unlocked.join() === LOCKED && T.done.length === 0, `tutor: gaps by help needed, unlocks (${JSON.stringify(T)})`);

// ------------------------------------------------------------------ 4. a student who finishes everything, in order
// With the real config (the owner's whole rule: three clean solves, an explanation, one varied and one spaced solve)
// and the real bank problems (StepCheckData.problems): each problem's first move is computed from its solution exactly
// as the page does (StepCheckWhich.firstMoveOf), and the student goes round the open skills one problem at a time,
// with a problem of a done skill (or another open one) in between when the next solve would not be spaced or would
// start with the same first move as the problem before it. Every skill that can be finished must get done this way.
const W = require('../src/which.js');
const probById = Object.fromEntries(D.problems.map((p) => [p.id, p]));
const moveMemo = {};
const moveOf = (pid) => {
  if (!(pid in moveMemo)) { const p = probById[pid]; moveMemo[pid] = W.firstMoveOf(p.target || p.text, p.solution, { word: !!p.story }); }
  return moveMemo[pid];
};
const real = (state, ev) => P.step(cat, state, Object.assign({ today: DAY }, ev));   // no override: the real config
const walk = { solves: 0, fillers: 0, order: [], lockedAfter: 0 };
let all = s0;
{
  const solvedKeys = new Set(), explained = new Set();
  const doneIds = () => can.filter((id) => finished(all, id));   // (done today counts as done all through the walk: step C2)
  const sinceLastTry = (id) => { const r = all.recent; let n = 0; for (let i = r.length - 1; i >= 0; i--) { if (r[i].skills.includes(id)) return n; n++; } return Infinity; };
  const S = require('../src/engine.js');
  const solveP = (pid) => {
    const p = probById[pid];
    // a meaning question (Part 4, item 14): picked right the first time, then the meaning in the student's words
    const kind = S.analyzeProblem(p.target || p.text).kind, inQ = kind === 'interpret';
    // (a warm-up's own flag goes along, as on the page: step A2)
    all = real(all, { type: 'attempt', key: pid, skills: p.skills, warmOnly: p.warmOnly });
    all = real(all, Object.assign({ type: 'solved', key: pid, skills: p.skills, help: [], firstMove: moveOf(pid), warmOnly: p.warmOnly }, inQ ? { interpret: { firstTry: true, words: true } } : {}, GUESS_KINDS.includes(p.kind) ? { guess: { firstTry: true } } : {}));
    solvedKeys.add(pid); walk.solves++;
  };
  // a problem in between: never one of the target skill; a done skill's first (review), else an open skill's; a first
  // move unlike `avoid` (the move the target problem will start with), and unlike the move just before when it can
  const filler = (target, avoid) => {
    const done = new Set(doneIds());
    const okP = (p) => !p.skills.includes(target) && moveOf(p.id) && moveOf(p.id) !== avoid;
    const review = D.problems.filter((p) => okP(p) && p.skills.every((k) => done.has(k) || !cat.byId[k] || !cat.byId[k].canFinish));
    const pick = review.find((p) => moveOf(p.id) !== all.lastMove) || review[0] ||
      D.problems.find((p) => okP(p) && !solvedKeys.has(p.id) && p.skills.every((k) => !cat.byId[k] || ['open', 'working', 'done', 'today', 'refresh', 'soon'].includes(st(all, k))));
    return pick ? pick.id : null;
  };
  let guardN = 0;
  while (guardN++ < 2000) {
    const todo = can.filter((id) => ['open', 'working'].includes(st(all, id)));
    if (!todo.length) break;
    let progress = false;
    for (const id of todo) {
      if (finished(all, id)) continue;
      const v = P.view(cat, all, id, DAY);
      // the problems that count first, as the page serves them; the warm-ups after them
      const left = cat.byId[id].problems.filter((pid) => !solvedKeys.has(pid) && moveOf(pid)).sort((x, y) => (probById[x].warmOnly ? 1 : 0) - (probById[y].warmOnly ? 1 : 0));
      if (!left.length) continue;
      // the next problem of the skill: one whose first move differs from the move just before when one does
      // (a skill with problems of both kinds: one a guess can't answer first, while it still needs one: step C1)
      const pid = (v.needWorked > v.worked && left.find((x) => !GUESS_KINDS.includes(probById[x].kind))) || (v.varied < v.needVaried && left.find((x) => moveOf(x) !== all.lastMove)) || left[0];
      // spaced: enough problems of other skills since the last try; varied: the problem before starts differently
      let n = 0;
      while ((v.spaced < v.needSpaced && sinceLastTry(id) < CFG.progress.done.spaced.others && sinceLastTry(id) !== Infinity) ||
        (v.varied < v.needVaried && all.lastMove === moveOf(pid))) {
        const f = filler(id, moveOf(pid));
        if (!f || n++ > 4) break;
        solveP(f); walk.fillers++;
      }
      solveP(pid);
      // Changed on purpose (step C1, item 3): a step is named only where the page offers naming, and only that counts;
      // a skill whose problems never offer it is finished with nothing named
      if (offersNaming(id) && !explained.has(id)) { all = real(all, { type: 'explained', skills: [id], named: true }); explained.add(id); }
      progress = true;
    }
    can.filter((id) => finished(all, id) && !walk.order.includes(id)).forEach((id) => walk.order.push(id));
    if (!progress) break;
  }
}
// Changed on purpose (step C2, item 5): the walk is two days. On the first every skill gets "done today", and each of
// those opens the skills above it the same day (the order below)
const notDone = can.filter((id) => st(all, id) !== 'today');
ok(notDone.length === 0 && walk.order.length === can.length, `real rule, real bank problems: every skill that can be finished gets done by practice (${walk.order.length} of ${can.length}; never done: ${notDone.join(', ')})`);
ok(can.every((id) => !all.skills[id] || all.skills[id].source === 'practice'), 'each one by practice (no check-up, code or tutor)');
// Changed on purpose (step C1, item 3): this asked for r.explained on every skill but the meaning questions
ok(can.every((id) => { const r = all.skills[id]; return r && wholeRule(id, r); }), 'each one met the whole rule: three clean solves, a step named where naming is offered, one varied, one spaced (a meaning-question skill: its first-try-right solves)');
const noName = can.filter((id) => !offersNaming(id) && !IN_SK.includes(id));
ok(noName.length > 0 && noName.every((id) => !all.skills[id].explained && !P.view(cat, all, id, DAY).needExplanation) && can.every((id) => P.view(cat, all, id, DAY).needExplanation === (offersNaming(id) && !IN_SK.includes(id))),
  `a skill whose problems never offer naming needs no named step (${noName.length} skills, not counting the ${IN_SK.length} of meaning questions)`);
ok(soon.every((id) => st(all, id) === 'soon'), 'coming-soon skills stay coming soon');
// the second day (step C2): every skill is ready for its last solve; one solve with no help, or a right answer in the
// "Quick review" (every other skill), finishes it for good; not one with help, and not the same day
{
  const NEXT = '2026-10-27', nx = (state, id) => P.status(cat, state, id, NEXT);
  ok(can.every((id) => nx(all, id) === 'refresh' && P.view(cat, all, id, NEXT).againNow === true), 'the next day every one of them is ready to be solved once more');
  let d2 = all, used = 0;
  can.forEach((id, i) => {
    if (nx(d2, id) === 'done') return;   // (a problem credits every skill it lists)
    const pid = cat.byId[id].problems[0], ev = i % 2 ? { type: 'reviewed', id, ok: true } : { type: 'solved', key: pid, skills: probById[pid].skills, help: [], firstMove: moveOf(pid), interpret: { firstTry: true, words: true }, guess: { firstTry: true } };
    const helped = P.step(cat, d2, { type: 'solved', key: pid, skills: probById[pid].skills, help: [{ kind: 'hint-2', asked: true }], today: NEXT });
    ok(nx(helped, id) === 'refresh' && helped.skills[id].done, `the second day, ${id}: with help it stays ready, and stays done`);
    d2 = P.step(cat, d2, Object.assign({ today: NEXT }, ev)); used++;
    ok(nx(d2, id) === 'done' && P.view(cat, d2, id, NEXT).again === false, `the second day, ${id}: one more solve (or a review question) finishes it for good`);
  });
  ok(can.every((id) => nx(d2, id) === 'done') && P.snapshot(cat, d2).again.length === 0, `all ${can.length} skills are done for good on the second day (${used} problems and questions)`);
}
const order = walk.order;
order.forEach((id, i) => {
  const before = order.slice(0, i + 1);
  cat.byId[id].prerequisites.forEach((p) => ok(!cat.byId[p].canFinish ? true : before.includes(p) && order.indexOf(p) <= i, `${id} was done only after ${p}`));
});
// ------------------------------------------------------------------ 4e. meaning questions (Part 4, item 14; extension 9)
// A choice among 3 or 4 options can be guessed: an interpret skill is done when, of its last progress.interpret.window
// first tries, firstTryRight different problems were right on the first pick, with no help and the meaning in the
// student's own words (step C1, item 2; 2 of any number before it); a pick that was not right the first time counts
// toward nothing and is never help; the same problem twice counts once. The chances: section 4c1.
{
  const IN = CFG.progress.interpret, id = IN_SK.find((x) => st(s0, x) === 'open') || IN_SK[0];
  ok(IN && IN.skills.length === 9 && IN.firstTryRight >= 1, `the interpret section of src/tree-config.js: ${IN.skills.length} skills, ${IN.firstTryRight} first-try-right solves`);
  ok(IN.skills.every((x) => cat.byId[x] && cat.byId[x].canFinish), 'every interpret skill can be finished now (9 practice problems each)');
  const open = (x) => P.step(cat, P.init(), { type: 'unlock', id: x });
  const go = (state, key, inter, help) => P.step(cat, state, { type: 'solved', key, skills: [id], help: help || [], today: DAY, interpret: inter });
  let q = open(id);
  q = go(q, 'q1', { firstTry: false, words: true });
  let v = P.view(cat, q, id, DAY);
  ok(v.clean === 0 && v.helped === 0 && Object.keys(v.help).length === 0, 'a pick that was not right the first time counts toward nothing and is never help');
  ok(v.interpret === true && v.need === IN.firstTryRight && v.needExplanation === false && v.needVaried === 0 && v.needSpaced === 0, `the node's view: an interpret skill, need ${v.need}, no explanation, varied or spaced needed`);
  q = go(q, 'q2', { firstTry: true, words: false });
  ok(P.view(cat, q, id, DAY).clean === 0, 'a first-try pick with no words written does not count yet');
  q = go(q, 'q3', { firstTry: true, words: true });
  q = go(q, 'q3', { firstTry: true, words: true });
  ok(P.view(cat, q, id, DAY).clean === 1 && !P.isDone(st(q, id)), 'the same problem twice counts once');
  q = go(q, 'q4', { firstTry: true, words: true }, [{ kind: 'hint-1', asked: true }]);
  ok(P.view(cat, q, id, DAY).clean === 1 && P.view(cat, q, id, DAY).helped === 1, 'a first-try pick after a hint is a solve with help');
  for (let i = 1; i < IN.firstTryRight; i++) q = go(q, 'q-more-' + i, { firstTry: true, words: true });
  ok(st(q, id) === 'today' && q.skills[id].source === 'practice', `${IN.firstTryRight} first-try-right solves with the student's words: done`);
  ok(!P.isDone(st(go(go(open(id), 'g1', { firstTry: false, words: true }), 'g2', { firstTry: false, words: true }), id)), 'right only after other picks, every time: never done');
  ok(!P.isDone(st(go(open(id), 'n1'), id)) && P.view(cat, go(open(id), 'n1'), id, DAY).clean === 0, 'a solve event with no interpret record counts nothing on an interpret skill');
  // the config moves the rule
  const one = P.step(cat, open(id), { type: 'solved', key: 'c1', skills: [id], help: [], today: DAY, interpret: { firstTry: true, words: true } }, { config: { interpret: { firstTryRight: 1 } } });
  let two = open(id);
  ['d1', 'd2'].forEach((k) => { two = go(two, k, { firstTry: true, words: true }); });
  ok(!P.isDone(st(two, id)), 'two first-try-right solves are not enough any more (step C1, item 2)');
  ok(st(one, id) === 'today', 'progress.interpret.firstTryRight: 1 makes one solve enough');
  // a skill that is not an interpret skill keeps the whole rule (the interpret record is ignored there)
  const other = P.step(cat, P.init(), { type: 'solved', key: 'o1', skills: ['found-integer-add-sub'], help: [], today: DAY, interpret: { firstTry: false, words: false } });
  ok(P.view(cat, other, 'found-integer-add-sub', DAY).clean === 1, 'another skill counts its solves as before');
}
// ------------------------------------------------------------------ 4f. guessable problems (Part 4 review)
// A problem a guess can answer (an association alone, a graph picked by its letter, a two-word classification, a meaning
// question) counts toward done only when its first check that picked was right (the page sends guess: { firstTry }); a
// later right answer counts toward nothing (not clean, not help, the guard untouched), on every skill it names
{
  const G = CFG.progress.guess, sk = 'found-integer-add-sub';
  ok(G && G.firstTry === true, 'progress.guess.firstTry in src/tree-config.js is on');
  const solve = (state, key, guess, opts) => P.step(cat, state, { type: 'solved', key, skills: [sk], help: [], today: DAY, guess }, opts);
  let g = solve(P.init(), 'g1', { firstTry: false });
  let gv = P.view(cat, g, sk, DAY);
  ok(gv.clean === 0 && gv.helped === 0 && Object.keys(gv.help).length === 0, 'a guessable problem right only on a later try counts toward nothing and is never help');
  g = P.step(cat, P.step(cat, P.init(), { type: 'attempt', key: 'g2', skills: [sk] }), { type: 'solved', key: 'g2', skills: [sk], help: [], today: DAY, guess: { firstTry: false } });
  ok(fill0(g.skills[sk]).attempts.length === 1, 'a later right answer leaves the guard\'s count of tries as it was (it clears nothing)');
  ok(P.view(cat, solve(P.init(), 'g3', { firstTry: true }), sk, DAY).clean === 1, 'right on the first check: it counts');
  ok(P.view(cat, solve(P.init(), 'g4', {}), sk, DAY).clean === 0, 'a guess record with no firstTry counts nothing');
  ok(P.view(cat, solve(P.init(), 'g5', undefined), sk, DAY).clean === 1, 'a problem that is not guessable (no guess record) counts as before');
  ok(P.view(cat, solve(P.init(), 'g6', { firstTry: false }, { config: { guess: { firstTry: false } } }), sk, DAY).clean === 1, 'progress.guess.firstTry: false turns the rule off');
  // three guessed solves on three problems never finish a skill
  let three = P.init();
  ['h1', 'h2', 'h3'].forEach((k) => { three = solve(three, k, { firstTry: false }); three = P.step(cat, three, { type: 'explained', skills: [sk], named: true, today: DAY }); });
  ok(st(three, sk) !== 'done' && P.view(cat, three, sk, DAY).clean === 0, 'flipping the answer on three problems never finishes the skill');
}
function fill0(r) { return Object.assign({ attempts: [] }, r || {}); }
// ------------------------------------------------------------------ 4g. warm-up problems (step A2)
// A problem that is arithmetic a skill leans on, not the skill's own question, carries `warmOnly` (data/problems-pool.json)
// and the page sends the flag with its events: a solve of one counts toward nothing, for its skill and for the skills of
// its steps, and the catalog never lets one help a skill to be finished
{
  const warm = D.problems.filter((p) => p.warmOnly), w1 = warm[0], sk = w1 && w1.skills[0];
  ok(warm.length > 0 && warm.every((p) => cat.byId[p.skills[0]].warm[p.id] === true && cat.byId[p.skills[0]].problems.includes(p.id)), `the catalog knows the ${warm.length} warm-ups and still lists them as practice`);
  ok(can.every((id) => cat.byId[id].problems.filter((pid) => !cat.byId[id].warm[pid]).length >= 3), 'every skill has at least 3 problems that count');
  const go = (state, ev) => P.step(cat, state, Object.assign({ key: w1.id, skills: w1.skills, today: DAY }, ev));
  let x = go(P.init(), { type: 'attempt', warmOnly: true });
  x = go(x, { type: 'solved', help: [], used: ['found-integer-add-sub'], warmOnly: true });
  const v = P.view(cat, x, sk, DAY);
  ok(v.clean === 0 && v.helped === 0 && v.varied === 0 && v.spaced === 0 && v.attempts === 0 && P.view(cat, x, 'found-integer-add-sub', DAY).clean === 0, `a warm-up solved alone leaves "on your own" where it was (${v.clean})`);
  const y = go(go(P.init(), { type: 'attempt' }), { type: 'solved', help: [] });
  ok(P.view(cat, y, sk, DAY).clean === 1, 'the same events with no flag count, as for every other problem (the check can fail)');
  ok(x.lastMove === null && x.recent.length === 1, 'the order of tries is kept (a warm-up is a problem in between for other skills)');
  ok(P.view(cat, go(x, { type: 'explained', named: true, warmOnly: true }), sk, DAY).explained === false, 'a step named after a warm-up is not the skill\'s explanation');
  ok(P.view(cat, go(P.init(), { type: 'flagged', warmOnly: true }), sk, DAY).flagged === 1, 'a line flagged on a warm-up is still seen ("working on it")');
  let many = P.init();
  for (let i = 0; i < 12; i++) many = P.step(cat, P.step(cat, many, { type: 'attempt', key: 'w' + i, skills: [sk], warmOnly: true }), { type: 'solved', key: 'w' + i, skills: [sk], help: [], today: DAY, warmOnly: true });
  ok(P.view(cat, many, sk, DAY).stuck === false && P.view(cat, many, sk, DAY).clean === 0, 'twelve warm-ups in a row never call the skill stuck, and never finish it');
  // the catalog: a skill whose problems are warm-ups only can't be finished
  const mini = [{ id: 'a', unit: 'foundations', prerequisites: [] }], ps = (n, w) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, skills: ['a'], warmOnly: i < w ? true : undefined }));
  ok(P.catalog(mini, ps(3, 0), []).byId.a.canFinish && !P.catalog(mini, ps(3, 1), []).byId.a.canFinish && P.catalog(mini, ps(4, 1), []).byId.a.canFinish, 'canFinish counts only the problems that count');
  // the order the page serves: the ones that count first
  const byP = Object.fromEntries(D.problems.map((p) => [p.id, p])), ord = P.skillOrder(cat, sk, byP), first = ord.findIndex((id) => byP[id].warmOnly);
  ok(first > 0 && ord.slice(first).every((id) => byP[id].warmOnly), `a skill's problems are served with the warm-ups last (${first} of ${ord.length} come before them)`);
}
console.log(`Reachability walk (real rule, real bank problems): ${walk.order.length} of ${can.length} skills done in ${walk.solves} problems solved (${walk.fillers} of them in between, for spacing or a different first move)`);
// random events never break the rules
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
let sx = P.init(), wasDone = new Set();
const kinds = CFG.progress.done.help;
for (let i = 0; i < 4000; i++) {
  const id = cat.ids[Math.floor(rnd() * cat.ids.length)], r = rnd();
  const ev = r < 0.45 ? { type: 'solved', key: 'k' + Math.floor(rnd() * 6), skills: [id], help: rnd() < 0.3 ? [{ kind: kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.5 }] : [] }
    : r < 0.6 ? { type: 'flagged', key: 'f', skills: [id] } : r < 0.75 ? { type: 'explained', skills: [id], named: Math.floor(rnd() * 6) >= 3 }
      : r < 0.85 ? { type: 'help', key: 'h', skills: [id], kind: kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.5 }
        : r < 0.93 ? { type: 'unlock', id } : { type: 'relock', id };
  sx = P.step(cat, sx, Object.assign({ today: DAY }, ev), plain());
  if (i % 200 === 0 || i === 3999) {
    cat.ids.forEach((k) => {
      const v = P.view(cat, sx, k, DAY), rec = sx.skills[k];
      if (wasDone.has(k)) ok(P.isDone(v.status), `fuzz: ${k} stayed done`);
      if (P.isDone(v.status)) {
        wasDone.add(k);
        if (rec.source === 'practice') ok(IN_SK.includes(k) ? rec.clean.length >= IN_NEED : rec.clean.length >= 3 && (rec.explained || !offersNaming(k)), `fuzz: ${k} done only by the rule`);
      }
      if (!cat.byId[k].canFinish) ok(v.status === 'soon', `fuzz: ${k} coming soon`);
    });
  }
}
ok(wasDone.size > 0, `fuzz: some skills got done (${wasDone.size})`);
// the same random events on the trimmed catalog (section 1b), where some skills are still coming soon: they stay so,
// whatever practice happens (the tutor's unlock too; only a check-up or tutor mark-done credits one), and done skills stay done
{
  let sy = P.init(), soonSeen = 0;
  const doneS = new Set();
  for (let i = 0; i < 2000; i++) {
    const id = rnd() < 0.3 ? soonS[Math.floor(rnd() * soonS.length)] : catS.ids[Math.floor(rnd() * catS.ids.length)], r = rnd();
    const ev = r < 0.45 ? { type: 'solved', key: 'k' + Math.floor(rnd() * 6), skills: [id], help: [] } : r < 0.6 ? { type: 'flagged', key: 'f', skills: [id] }
      : r < 0.75 ? { type: 'explained', skills: [id], named: true } : r < 0.85 ? { type: 'help', key: 'h', skills: [id], kind: kinds[Math.floor(rnd() * kinds.length)], asked: true }
        : r < 0.93 ? { type: 'unlock', id } : { type: 'relock', id };
    sy = P.step(catS, sy, Object.assign({ today: DAY }, ev), plain());
    if (i % 100 === 0 || i === 1999) {
      catS.ids.forEach((k) => {
        const v = P.view(catS, sy, k, DAY);
        if (doneS.has(k)) ok(P.isDone(v.status), `trimmed fuzz: ${k} stayed done`);
        if (P.isDone(v.status)) doneS.add(k);
        if (!catS.byId[k].canFinish) { soonSeen++; ok(v.status === 'soon', `trimmed fuzz: ${k} coming soon`); }
      });
    }
  }
  ok(soonSeen > 0 && doneS.size > 0, `trimmed fuzz: coming-soon skills looked at (${soonSeen}) and some skills done (${doneS.size})`);
}
const dump = JSON.stringify(sx);
ok(!/Solve|Simplify|Factor|[=+]/.test(dump), 'the record holds no problem text or work');
const recKeys = new Set();
Object.values(sx.skills).forEach((r) => Object.keys(r).forEach((k) => recKeys.add(k)));
// firsts and row (step C1, item 2): the first tries of a skill with the miss rule (a problem key, right or missed, and its
// place among the tries) and whether the rule was met. again and solvedOn (step C2): the solve on a later day is still to
// come, and the day of the last solve with no help
ok([...recKeys].sort().join() === 'again,solvedOn,clean,doneOn,explained,flagged,freshOn,help,helped,source,unlocked,unlockedBy,done,stale,varied,spaced,attempts,fulls,stuck,fullKeys,firsts,row'.split(',').sort().join(), `only these fields per skill (${[...recKeys].sort()})`);
ok(Object.values(sx.skills).every((r) => (r.firsts || []).every((x) => Object.keys(x).sort().join() === 'at,key,ok' && typeof x.ok === 'boolean' && typeof x.at === 'number')), 'a first try is a problem key, true or false and a place, nothing else');
ok(Object.keys(sx).sort().join() === 'lastMove,lastPrev,recent,skills' && Object.keys(sx.lastPrev).sort().join() === 'key,prev' && sx.recent.every((e) => Object.keys(e).sort().join() === 'key,skills'), 'the record keeps the skills, the last first move (and the one before it, for a late "used" event), the problems tried (keys and skill ids), nothing else');

// ------------------------------------------------------------------ 4b. a stumble (small steps, section 1e)
{
  let s = P.init();
  s = send(s, { type: 'stumble', id: ONE });
  ok(st(s, ONE) === 'working', 'a stumble on an open skill marks it "working on it"');
  s = send(s, { type: 'stumble', id: ONE, flagged: true });
  ok(s.skills[ONE].flagged === 1, 'a stumble already counted as a flagged line adds nothing');
  let d = finish(P.init(), ONE);
  ok(st(d, ONE) === 'today', 'a done skill (done today: step C2)');
  d = send(d, { type: 'stumble', id: ONE });
  ok(st(d, ONE) === 'refresh' && d.skills[ONE].done, 'a stumble on a done skill: it stays done and shows "ready for a refresh"');
  d = solve(d, [ONE], 'again', [{ kind: 'hint-1', asked: true }]);
  ok(st(d, ONE) === 'refresh', 'solving it with help doesn’t clear the glow');
  d = solve(d, [ONE], 'again-2');
  ok(st(d, ONE) === 'today', 'solving it with no help clears the glow (the same day: still done today, step C2)');
  ok(st(send(P.init(), { type: 'stumble', id: 'no-such-skill' }), ONE) === 'open', 'a stumble on an unknown id changes nothing');
}

// ------------------------------------------------------------------ 4c. the teacher hand-off card (Algebra 1 plan, Part 2, item 1)
{
  const HC = CFG.handoff;
  const LIN = 'lin-distribute', FOUND = 'found-integer-add-sub';
  const units = Object.fromEntries(skills.map((x) => [x.id, x.unit]));
  const ho = (state, extra, opts) => P.handoff(cat, state, Object.assign({ units }, extra || {}), Object.assign({ today: DAY }, opts || {}));
  const rowOf = (H, id) => H.rows.find((r) => r.id === id);
  ok(HC && HC.sameMistake.times === 3 && HC.rapidHints.seconds === 5 && HC.rapidHints.times === 3 && HC.prerequisiteGap.unit === 'foundations' && HC.moves.default, 'the handoff config holds every threshold and a default move');
  // K09 (changed on purpose): the gap needs two slips of one foundation home, never "other" or "arithmetic"; "the same
  // mistake" counts named slips only; unnamed repeats have their own flag; hint speed is off the closed card
  ok(HC.prerequisiteGap.times === 2 && HC.prerequisiteGap.skip.join() === 'other,arithmetic' && HC.sameMistake.skip.join() === 'other' && HC.unnamedRepeat.times === 3 &&
    HC.short.hideFlags.join() === 'rapid-hints' && HC.short.checkupFocus === 'before-work' && HC.defaultWhen === 'help-or-slip' && HC.moves['unnamed-repeat'] === 'sit-one-line', 'K09: the handoff config holds the new rules');
  // an empty visit
  let H = ho(P.init(), {});
  ok(H.rows.length === 0 && H.recheck.length === 0 && H.totals.alone === 0 && H.totals.helped === 0, 'an empty visit: no rows, nothing to recheck');
  // a clean solve, a helped solve, hints to rung 3: alone, helped, deepest, totals
  let s = solve(P.init(), [LIN], 'p1');
  s = solve(s, [LIN], 'p2', [{ kind: 'hint-3', asked: true }]);
  s = send(s, { type: 'help', key: 'p2', skills: [LIN], kind: 'hint-1', asked: true });
  s = send(s, { type: 'help', key: 'p2', skills: [LIN], kind: 'hint-3', asked: true });
  H = ho(s, {});
  let r = rowOf(H, LIN);
  ok(H.rows.length === 1 && r.alone === 1 && r.helped === 1 && r.deepest === 3 && r.fulls === 0 && r.flags.length === 0 && r.suggest === HC.moves.default, `one row: alone 1, helped 1, deepest 3, no flags, the default move (${JSON.stringify(r)})`);
  ok(H.totals.alone === 1 && H.totals.helped === 1, 'totals count distinct problems');
  // a problem that credits two skills counts once in the totals
  const two = solve(P.init(), [LIN, FOUND], 'p1');
  ok(ho(two, {}).totals.alone === 1 && ho(two, {}).rows.length === 2, 'a solve credited to two skills: two rows, one problem in the totals');
  // hint 5 asked twice: deepest 5, fulls 2
  let s5 = send(P.init(), { type: 'help', key: 'k', skills: [LIN], kind: 'hint-5', asked: true });
  s5 = send(s5, { type: 'help', key: 'k', skills: [LIN], kind: 'hint-5', asked: true });
  ok(rowOf(ho(s5, {}), LIN).deepest === 5 && rowOf(ho(s5, {}), LIN).fulls === 2, 'two full solutions: deepest 5 of 5, fulls 2');
  ok(rowOf(ho(send(P.init(), { type: 'help', key: 'k', skills: [LIN], kind: 'hint-1', asked: false }), {}), LIN) === undefined, 'a hint that opened by itself touches nothing');
  // same-mistake at the boundary: 2 is no flag, 3 is
  const came = (n, alone, home) => ({ cameUp: { [LIN]: { 'distribute-partial': { n, alone: alone || 0, home: home || 'found-distribute' } } } });
  ok(rowOf(ho(P.init(), came(2)), LIN).flags.indexOf('same-mistake') < 0, 'the same mistake twice: no flag');
  r = rowOf(ho(P.init(), came(3, 1)), LIN);
  ok(r.flags.indexOf('same-mistake') >= 0 && r.mistakes.length === 1 && r.mistakes[0].id === 'distribute-partial' && r.mistakes[0].n === 3 && r.mistakes[0].alone === 1, `the same mistake three times: 'same-mistake', with the mistake row (${JSON.stringify(r)})`);
  ok(r.suggest === HC.moves['distribute-partial'], 'the move for the mistake id comes first');
  ok(rowOf(ho(P.init(), { cameUp: { [LIN]: { 'called-prime': { n: 3, alone: 0, home: 'expr-factor-trinomial' } } } }), LIN).suggest === HC.moves['same-mistake'], 'a mistake id with no move of its own: the same-mistake move');
  ok(rowOf(ho(P.init(), came(3)), LIN).flags.indexOf('prerequisite-gap') >= 0, 'distribute-partial (home: a foundation skill) on a linear node is a prerequisite gap too');
  ok(rowOf(ho(P.init(), came(4), { config: { sameMistake: { times: 5 } } }), LIN).flags.indexOf('same-mistake') < 0 && rowOf(ho(P.init(), came(4), { config: { sameMistake: { times: 4 } } }), LIN).flags.indexOf('same-mistake') >= 0, 'config: the same-mistake threshold');
  // rapid hints at the boundary
  ok(rowOf(ho(P.init(), { rapid: { [LIN]: 2 } }), LIN).flags.indexOf('rapid-hints') < 0, 'rapid hints twice: no flag');
  r = rowOf(ho(P.init(), { rapid: { [LIN]: 3 } }), LIN);
  ok(r.flags.indexOf('rapid-hints') >= 0 && r.suggest === HC.moves['rapid-hints'], 'rapid hints three times: the flag and "sit with the student for one line"');
  ok(rowOf(ho(P.init(), { rapid: { [LIN]: 3 } }, { config: { rapidHints: { times: 4 } } }), LIN).flags.length === 0, 'config: the rapid-hints threshold');
  // a foundation mistake on a linear node: prerequisite-gap; the same mistake on its own foundation node: none
  // K09 (changed on purpose): one slip is never a gap; two with the same foundation home, not all fixed alone, are
  ok(rowOf(ho(P.init(), { cameUp: { [LIN]: { 'sign-slip': { n: 1, alone: 0, home: FOUND } } } }), LIN).flags.length === 0, 'K09: one sign slip on a linear node is no gap');
  ok(rowOf(ho(P.init(), { cameUp: { [LIN]: { 'sign-slip': { n: 2, alone: 2, home: FOUND } } } }), LIN).flags.length === 0, 'K09: two slips both fixed with no help asked: no gap');
  ok(rowOf(ho(P.init(), { cameUp: { [LIN]: { arithmetic: { n: 4, alone: 0, home: FOUND } } } }), LIN).flags.indexOf('prerequisite-gap') < 0, 'K09: arithmetic slips never set the gap');
  const gap = { cameUp: { [LIN]: { 'sign-slip': { n: 2, alone: 1, home: FOUND } } } };
  r = rowOf(ho(P.init(), gap), LIN);
  ok(r.flags.join() === 'prerequisite-gap' && r.suggest === HC.moves['prerequisite-gap'] && r.why['prerequisite-gap'].skills.join() === FOUND, `two sign slips (home: integers) on a linear node: 'prerequisite-gap', its move, the home in why (${JSON.stringify(r)})`);
  r = rowOf(ho(P.init(), { cameUp: { [LIN]: { 'sign-slip': { n: 1, alone: 0, home: FOUND }, 'move-term-sign': { n: 1, alone: 0, home: 'found-one-step' } } } }), LIN);
  ok(r.flags.indexOf('prerequisite-gap') < 0, `K09: two slips of two different homes are no gap (${JSON.stringify(r.flags)})`);
  // K09: "other" three times is not "the same mistake" but its own flag; the student's nudge has its own words
  r = rowOf(ho(P.init(), { cameUp: { [LIN]: { other: { n: 6, alone: 0 }, 'sign-slip': { n: 3, alone: 0, home: FOUND } } } }), LIN);
  ok(r.flags.indexOf('unnamed-repeat') >= 0 && r.why['unnamed-repeat'].n === 6 && r.why['same-mistake'].id === 'sign-slip' && r.why['same-mistake'].n === 3, `K09: unnamed repeats and the named mistake's own count (${JSON.stringify(r.why)})`);
  ok(rowOf(ho(P.init(), { cameUp: { [LIN]: { other: { n: 3, alone: 0 } } } }), LIN).flags.indexOf('same-mistake') < 0, 'K09: other three times is not "the same mistake"');
  // K09: a repeat the student got past (cleared: a later problem solved with no help asked and no such slip) is resolved
  r = rowOf(ho(P.init(), { cameUp: { [LIN]: { 'distribute-partial': { n: 3, alone: 2, home: LIN, cleared: true } } } }), LIN);
  ok(r.flags.indexOf('same-mistake') >= 0 && r.resolved.join() === 'same-mistake' && r.shortFlags.indexOf('same-mistake') < 0, `K09: a cleared repeat is resolved, off the short flags (${JSON.stringify(r)})`);
  const clr = ho(P.init(), { cameUp: { [LIN]: { 'distribute-partial': { n: 3, alone: 2, home: LIN, cleared: true } } } });
  ok(clr.short.focus && clr.short.focus.source === 'cleared' && clr.recheck[0] === LIN, `K09: "Cleared by the end" in the focus slot, and the skill on the next-day line (${JSON.stringify(clr.short.focus)})`);
  // K09: a clean row gets no default move
  ok(rowOf(ho(solve(P.init(), [LIN], 'c1'), {}), LIN).suggest === null, 'K09: a clean row has no move');
  ok(rowOf(ho(P.init(), { cameUp: { [FOUND]: { 'sign-slip': { n: 1, alone: 0 } } } }), FOUND).flags.length === 0, 'the same slip on its own foundation node: no gap');
  ok(rowOf(ho(P.init(), { cameUp: { [LIN]: { 'inverse-inside-side': { n: 1, alone: 0, home: 'lin-combine-first' } } } }), LIN).flags.length === 0, 'a mistake whose home is in the same unit: no gap');
  ok(rowOf(ho(P.init(), gap, { config: { prerequisiteGap: { unit: 'number' } } }), LIN).flags.length === 0, 'config: the unit that counts as a prerequisite');
  // the same mistake 3 times on a linear node with a foundation home: same-mistake before prerequisite-gap in the move
  r = rowOf(ho(P.init(), { cameUp: { [LIN]: { 'sign-slip': { n: 3, alone: 0, home: FOUND } } } }), LIN);
  ok(r.flags.join() === 'same-mistake,prerequisite-gap' && r.suggest === HC.moves['sign-slip'], `both flags: the mistake's own move wins (${JSON.stringify(r)})`);
  // the warm-up
  ok(rowOf(ho(P.init(), { warmups: [{ skill: LIN, mistake: 'distribute-partial', cleared: false }] }), LIN) === undefined, 'a warm-up alone is not a touch');
  r = rowOf(ho(send(P.init(), { type: 'flagged', key: 'f', skills: [LIN] }), { warmups: [{ skill: LIN, mistake: 'distribute-partial', cleared: false }] }), LIN);
  ok(r.flags.join() === 'warm-up-not-cleared' && r.flagged === 1 && r.suggest === HC.moves['warm-up-not-cleared'], `a warm-up that did not clear the spot: the flag and its move (${JSON.stringify(r)})`);
  ok(rowOf(ho(send(P.init(), { type: 'flagged', key: 'f', skills: [LIN] }), { warmups: [{ skill: LIN, mistake: 'distribute-partial', cleared: true }] }), LIN).flags.length === 0, 'a warm-up that cleared it: no flag');
  // the stuck mark (contract with item 3): read from the record when it is there, never set here
  const stuckState = send(P.init(), { type: 'flagged', key: 'f', skills: [LIN] });
  stuckState.skills[LIN].stuck = true;
  r = rowOf(ho(stuckState, { rapid: { [LIN]: 3 } }), LIN);
  ok(r.flags[0] === 'stuck' && r.flags.indexOf('rapid-hints') > 0 && r.suggest === HC.moves.stuck, `stuck comes first in the flags and the move (${JSON.stringify(r)})`);
  ok(send(P.init(), { type: 'flagged', key: 'f', skills: [LIN] }).skills[LIN].stuck === false, 'one flagged line never sets stuck (the guard is section 4d)');
  // recheck: only skills done today
  let d = finish(P.init(), FOUND);
  d = send(d, { type: 'restore', id: 'found-integer-mult-div', doneOn: '2026-10-01', freshOn: '2026-10-01' });
  d = send(d, { type: 'mark-done', id: 'found-distribute', source: 'diagnostic' });
  H = ho(d, {});
  ok(H.recheck.sort().join() === ['found-distribute', FOUND].sort().join(), `recheck lists the skills done today only, by practice or the check-up (${H.recheck})`);
  ok(ho(d, {}, { today: '2026-10-27' }).recheck.length === 0, 'another day: nothing to recheck');
  ok(ho(d, {}, { today: null }).recheck.length === 0, 'no date: nothing to recheck');
  // rows are sorted: flagged nodes first
  const mixed = solve(solve(P.init(), ['found-distribute'], 'a'), [LIN], 'b');
  ok(ho(mixed, { rapid: { [LIN]: 3 } }).rows[0].id === LIN, 'a flagged node comes first');
  // the output holds ids, numbers and codes only: no text, no work, no dates
  const dumpH = JSON.stringify(ho(stuckState, Object.assign({}, came(3, 1), { rapid: { [LIN]: 3 }, warmups: [{ skill: LIN, mistake: 'distribute-partial', cleared: false }] })));
  ok(!/Solve|Simplify|[=]|\d{4}-\d{2}-\d{2}/.test(dumpH), 'the card holds no problem text, work or dates');
  const codes = new Set(['stuck', 'same-mistake', 'warm-up-not-cleared', 'rapid-hints', 'prerequisite-gap']);
  const hoAll = ho(stuckState, Object.assign({}, came(3, 1), { rapid: { [LIN]: 3 } }));
  ok(hoAll.rows.every((row) => Object.keys(row).sort().join() === 'alone,deepest,flagged,flags,fulls,help,helped,id,mistakes,resolved,shortFlags,suggest,why,worked' && row.flags.every((f) => codes.has(f)) &&
    typeof row.suggest === 'string' && Object.values(HC.moves).includes(row.suggest) && row.mistakes.every((m) => Object.keys(m).sort().join() === 'alone,id,n' && typeof m.n === 'number')), 'each row: these keys only, flags from the fixed set, a move from the table');
  ok(JSON.stringify(stuckState.skills[LIN].help) === '{}' && JSON.stringify(ho(stuckState, {})) === JSON.stringify(ho(stuckState, {})), 'handoff() is pure and changes nothing');
  ok(typeof P.handoff === 'function' && P.handoffConfig === CFG.handoff, 'exported beside tutor(), with its config');
  // (review fix a) recheck: done today by practice, the check-up or the unlock check only; never a skill restored from a
  // save code, even a code made today (its 'this week' skills decode to the code's day), never one the tutor marked done
  ok(HC.recheckSources.join() === 'practice,diagnostic,unlock-check', 'the recheck sources live in the handoff config');
  let rc = finish(P.init(), FOUND);
  rc = send(rc, { type: 'restore', id: 'found-integer-mult-div', doneOn: DAY, freshOn: DAY });
  rc = send(rc, { type: 'restore', id: 'found-distribute', today: DAY });
  rc = send(rc, { type: 'mark-done', id: 'found-order-of-operations', source: 'unlock-check' });
  rc = send(rc, { type: 'mark-done', id: 'found-powers', source: 'diagnostic' });
  rc = send(rc, { type: 'mark-done', id: 'found-fraction-add-sub' });
  ok(rc.skills['found-integer-mult-div'].done && rc.skills['found-integer-mult-div'].doneOn === DAY && rc.skills['found-integer-mult-div'].source === 'code', 'a code restored today: done, dated today, source code');
  H = ho(rc, {});
  ok(H.recheck.sort().join() === [FOUND, 'found-order-of-operations', 'found-powers'].sort().join(), `recheck: practice, the unlock check and the check-up today; not the two restored from a code dated today, not the tutor's mark (${H.recheck})`);
  ok(ho(rc, {}, { config: { recheckSources: ['practice'] } }).recheck.join() === FOUND, 'config: the recheck sources');
  // (review fix c) a node reached only by a stumble (the slip's home skill, never tried) gets no row; its mistake shows on
  // the node worked on, and a row prints its flagged lines
  let sb = send(P.init(), { type: 'attempt', key: 'p', skills: [LIN] });
  sb = send(sb, { type: 'flagged', key: 'p', skills: [LIN] });
  sb = send(sb, { type: 'stumble', id: 'found-distribute-negative' });
  sb = send(sb, { type: 'stumble', id: 'found-distribute-negative' });
  ok(sb.skills['found-distribute-negative'] && sb.skills['found-distribute-negative'].flagged === 2, 'the stumbles are in the record (for the tree\'s "working on it")');
  H = ho(sb, { cameUp: { [LIN]: { 'distribute-negative': { n: 2, alone: 0, home: 'found-distribute-negative' } } } });
  ok(H.rows.length === 1 && H.rows[0].id === LIN && H.rows[0].flagged === 1 && H.rows[0].mistakes[0].id === 'distribute-negative', `a stumble-only node has no row; the slip is on the node worked on (${JSON.stringify(H.rows.map((x) => x.id))})`);
  ok(rowOf(ho(send(P.init(), { type: 'stumble', id: LIN }), {}), LIN) === undefined, 'a stumble alone is not a touch');
  ok(rowOf(ho(send(P.init(), { type: 'flagged', key: 'f', skills: [LIN] }), {}), LIN).flagged === 1, 'a flagged line on a problem tried is a touch, with its count');
  // (review fix f) a problem solved with help and later solved alone counts once, as alone, in the totals and the row
  let tw = solve(P.init(), [LIN], 'p', [{ kind: 'hint-2', asked: true }]);
  tw = solve(tw, [LIN], 'p');
  tw = solve(tw, [LIN], 'q', [{ kind: 'hint-2', asked: true }]);
  H = ho(tw, {});
  ok(H.totals.alone === 1 && H.totals.helped === 1 && rowOf(H, LIN).alone === 1 && rowOf(H, LIN).helped === 1, `a key in both lists counts as alone only (p alone, q with help) (${JSON.stringify(H.totals)} ${JSON.stringify(rowOf(H, LIN))})`);
  const tw2 = solve(solve(solve(P.init(), [LIN], 'p', [{ kind: 'hint-2', asked: true }]), ['found-distribute'], 'p'), [LIN], 'z');
  ok(ho(tw2, {}).totals.alone === 2 && ho(tw2, {}).totals.helped === 0, 'the same key alone on another skill: alone in the totals, never both');
  // (review fix i, for "Which move comes first?") the problems solved after the level-5 full solution: fullKeys, a new field
  let fk = solve(P.init(), [LIN], 'f1', [{ kind: 'hint-4', asked: true }, { kind: 'hint-5', asked: true }]);
  fk = solve(fk, [LIN], 'f2', [{ kind: 'hint-2', asked: true }]);
  ok(JSON.stringify(fk.skills[LIN].fullKeys) === '["f1"]' && fk.skills[LIN].helped.join() === 'f1,f2', 'fullKeys: the key solved after hint 5, the helped list unchanged');
  ok(!('fullKeys' in solve(P.init(), [LIN], 'c').skills[LIN]), 'no full solution: no fullKeys field');

  // ---- the closed card: at most five items (Reviewer 5, point B), handoff().short
  const SC = HC.short;
  ok(SC && SC.repeatMistake.times === 2 && SC.repeatMistake.show === 3 && SC.repeatMistake.skip.join() === 'other' && SC.recheck.show === 3, 'the short card\'s numbers live in the handoff config (twice or more, 3 mistakes named, 3 skills named)');
  // an empty visit: the two items that always show
  let K = ho(P.init(), {}).short;
  ok(Object.keys(K).sort().join() === 'exit,focus,items,recheck,recheckMore,repeats,repeatsMore,totals,unfinished', `short: these keys only (${Object.keys(K)})`);
  ok(K.items === 2 && K.totals.alone === 0 && K.totals.helped === 0 && K.exit === null && K.focus === null && K.repeats.length === 0 && K.recheck.length === 0 && K.repeatsMore === 0 && K.recheckMore === 0, `an empty visit: finished and recheck only (${JSON.stringify(K)})`);
  // item 1: the totals, the same numbers as the card's own
  K = ho(tw, {}).short;
  ok(K.totals.alone === 1 && K.totals.helped === 1 && K.items === 2 && K.focus === null, `item 1: finished alone 1, with help 1; a visit with no flag and no check-up names no skill (${JSON.stringify(K)})`);
  // item 1, its first line (Step Q15): "Started, not finished: n" with the mistake that came up on the most of them
  const UF = (list, o) => ho(tw, { unfinished: list }, o).short;
  ok(SC.unfinished && SC.unfinished.show === true && SC.unfinished.last.join() === 'other', 'the unfinished line\'s switch and its last-resort list live in handoff.short');
  ok(K.unfinished === null && UF([]).unfinished === null && UF('x').unfinished === null && UF([null]).unfinished === null, 'nothing unfinished: no line');
  K = UF([{ skill: LIN, mistakes: ['distribute-negative', 'arithmetic'] }]);
  ok(JSON.stringify(K.unfinished) === JSON.stringify({ n: 1, mistake: 'distribute-negative' }) && K.items === 2 && K.totals.alone === 1 && K.totals.helped === 1, `one problem not finished: its mistake that came up most, still two items, the totals as they were (${JSON.stringify(K)})`);
  ok(JSON.stringify(UF([{ skill: LIN, mistakes: [] }, { skill: LIN }]).unfinished) === JSON.stringify({ n: 2, mistake: null }), 'two not finished with no slip on them: the count alone');
  ok(UF([{ skill: LIN, mistakes: ['sign-slip', 'arithmetic'] }, { skill: LIN, mistakes: ['arithmetic'] }, { skill: FOUND, mistakes: [] }]).unfinished.mistake === 'arithmetic', 'the mistake on the most of the unfinished problems');
  ok(UF([{ skill: LIN, mistakes: ['sign-slip'] }, { skill: LIN, mistakes: ['arithmetic', 'combine-sign'] }]).unfinished.mistake === 'arithmetic', 'a tie: the one of the problem worked on last, the one that came up most on it');
  ok(UF([{ skill: LIN, mistakes: ['other'] }, { skill: LIN, mistakes: ['other'] }, { skill: LIN, mistakes: ['sign-slip'] }]).unfinished.mistake === 'sign-slip' && UF([{ skill: LIN, mistakes: ['other'] }]).unfinished.mistake === 'other', 'a slip the checker could not name is said only when no other came up');
  ok(UF([{ skill: LIN, mistakes: ['sign-slip'] }], { config: { short: { unfinished: { show: false } } } }).unfinished === null, 'config: the line can be left off');
  {
    const two = ho(solve(P.init(), [LIN], 'p'), { unfinished: [{ skill: LIN, mistakes: ['sign-slip'], text: 'Solve 2x = 6', line: '2x = 5' }, { skill: LIN, mistakes: [] }, { skill: FOUND, mistakes: [] }] });
    ok(rowOf(two, LIN).unfinished === 2 && !('unfinished' in rowOf(ho(tw, {}), LIN)) && two.short.unfinished.n === 3, `a row counts its own skill's unfinished problems, only when there is one (${JSON.stringify(rowOf(two, LIN))})`);
    ok(!/Solve|2x/.test(JSON.stringify(two)), 'no problem text or work comes through');
  }
  // item 2: the exit question's slot. Nothing sets it yet; "Today's session" passes extra.exit
  ok(ho(tw, {}).short.exit === null, 'item 2: no exit question, no item');
  K = ho(tw, { exit: { id: LIN, ok: true, sure: 'no', text: 'Solve 2x = 6' } }).short;
  ok(JSON.stringify(K.exit) === JSON.stringify({ id: LIN, ok: true }) && K.items === 3, `item 2: extra.exit comes back as { id, ok } and nothing else (${JSON.stringify(K.exit)})`);
  ok(JSON.stringify(ho(tw, { exit: { id: LIN, ok: false } }).short.exit) === JSON.stringify({ id: LIN, ok: false }), 'item 2: a "not yet" result is kept as false');
  ok(ho(tw, { exit: { id: 'no-such-skill', ok: true } }).short.exit === null && ho(tw, { exit: { id: LIN } }).short.exit === null && ho(tw, { exit: { id: LIN, ok: 'yes' } }).short.exit === null, 'item 2: an unknown skill or a result that is not true / false is no item');
  // item 3: the ONE skill that most needs the teacher: the top flagged row
  const flagX = { rapid: { [LIN]: 3 }, cameUp: { 'found-distribute': { 'sign-slip': { n: 1, alone: 1 } } } };
  let Hf = ho(mixed, flagX);
  // K09 (changed on purpose): hint speed alone is a fact under Details, never "Needs you most"
  ok(Hf.short.focus === null && Hf.rows[0].flags.join() === 'rapid-hints' && Hf.rows[0].shortFlags.length === 0, `item 3: rapid hints alone fill no focus slot (${JSON.stringify(Hf.short.focus)})`);
  const twoFlags = Object.assign({}, came(3), { rapid: { [LIN]: 3, [FOUND]: 3 } });
  Hf = ho(solve(mixed, [FOUND], 'c'), twoFlags);
  ok(Hf.rows.filter((x) => x.flags.length).length === 2 && Hf.short.focus.id === Hf.rows[0].id && Hf.short.focus.id === LIN, `item 3: two flagged skills, one named: the one with more flags (${JSON.stringify(Hf.rows.map((x) => x.id + ':' + x.flags.length))})`);
  // ... or, when no row is flagged, the check-up's first Start here skill with its reason and move
  const CU = { right: [], credited: [], startHere: [{ id: 'found-unit-rate', reason: 'missed', from: 'linf-slope-graph' }, { id: 'found-gcf', reason: 'new' }] };
  // K09 (changed on purpose): the check-up's start fills the slot only before any problem is worked
  ok(ho(mixed, { checkup: CU }).short.focus === null, 'K09: after practice the check-up start is under Details only');
  Hf = ho(P.init(), { checkup: CU });
  ok(Hf.short.focus && Hf.short.focus.source === 'checkup' && Hf.short.focus.id === 'found-unit-rate' && Hf.short.focus.reason === 'missed' && Hf.short.focus.from === 'linf-slope-graph' &&
    Hf.short.focus.move === Hf.checkup.starting[0].move && Object.values(HC.moves).includes(Hf.short.focus.move) && Hf.short.items === 3, `item 3: no flag: the check-up's first Start here skill, its reason and its move (${JSON.stringify(Hf.short.focus)})`);
  Hf = ho(mixed, Object.assign({ checkup: CU }, came(3)));
  ok(Hf.short.focus.source === 'flagged' && Hf.short.focus.id === LIN, 'item 3: a flagged skill comes before the check-up\'s Start here');
  ok(ho(P.init(), { checkup: { right: [], credited: [], startHere: [] } }).short.focus === null, 'item 3: a check-up with no Start here and no flag names no skill');
  // step Q9: the skills the check-up asked and the student missed, on the check-up row: known skills only, each once, never
  // a done one, never one that is a starting point; with only that list the row is still there
  {
    const doneOne = P.step(cat, P.init(), { type: 'mark-done', id: 'found-term-meaning', source: 'diagnostic', today: '2026-11-11' });
    const C9 = ho(doneOne, { checkup: Object.assign({}, CU, { missed: ['found-integer-add-sub', 'found-gcf', 'found-term-meaning', 'no-such', 'found-integer-add-sub', 'lin-ineq-flip'] }) }).checkup;
    ok(C9.missed.join() === 'found-integer-add-sub,lin-ineq-flip', `check-up row: missed (${C9.missed})`);
    const only = ho(P.init(), { checkup: { missed: ['found-integer-add-sub'] } });
    ok(only.checkup && only.checkup.missed.length === 1 && only.checkup.starting.length === 0 && only.short.focus === null, 'a missed skill alone: the row is there, and the short card names no skill for it');
    ok(ho(P.init(), { checkup: CU }).checkup.missed.length === 0, 'a check-up with none missed: an empty list');
    // a starting point one step up from right answers: no need for the teacher, so never the short card's focus; a real one after it is
    const upS = { id: 'found-gcf', reason: 'above', from: 'found-integer-mult-div' };
    const Cu = ho(P.init(), { checkup: { right: [], credited: [], startHere: [upS] } });
    ok(Cu.checkup.starting[0].reason === 'above' && Cu.checkup.starting[0].move === HC.moves['checkup-above'] && Object.values(HC.moves).includes(Cu.checkup.starting[0].move) && Cu.short.focus === null, `"one step up" is on the row with a move, and is not the short card's focus (${JSON.stringify(Cu.short.focus)})`);
    ok(ho(P.init(), { checkup: { right: [], credited: [], startHere: [upS, { id: 'found-unit-rate', reason: 'missed' }] } }).short.focus.id === 'found-unit-rate', 'a real starting point after it is the focus');
  }
  // item 4: mistakes that came up twice or more, every skill together
  const rep = (o) => ({ cameUp: o });
  ok(ho(P.init(), rep({ [LIN]: { 'sign-slip': { n: 1, alone: 0 } } })).short.repeats.length === 0, 'item 4: a mistake that came up once is not listed');
  K = ho(P.init(), rep({ [LIN]: { 'sign-slip': { n: 2, alone: 1 } } })).short;
  ok(JSON.stringify(K.repeats) === JSON.stringify([{ id: 'sign-slip', n: 2, alone: 1 }]) && K.repeatsMore === 0 && K.items === 3, `item 4: twice on one skill is listed, with how many were fixed alone (${JSON.stringify(K.repeats)})`);
  K = ho(P.init(), rep({ [LIN]: { 'sign-slip': { n: 1, alone: 1 } }, [FOUND]: { 'sign-slip': { n: 1, alone: 0 } } })).short;
  ok(JSON.stringify(K.repeats) === JSON.stringify([{ id: 'sign-slip', n: 2, alone: 1 }]), `item 4: once on each of two skills is twice this visit (${JSON.stringify(K.repeats)})`);
  K = ho(P.init(), rep({ [LIN]: { other: { n: 4, alone: 0 }, 'sign-slip': { n: 2, alone: 0 }, 'distribute-partial': { n: 5, alone: 2 }, 'move-term-sign': { n: 2, alone: 0 }, arithmetic: { n: 3, alone: 3 }, 'combine-sign': { n: 1, alone: 0 } } })).short;
  ok(K.repeats.map((x) => x.id + ':' + x.n).join() === 'distribute-partial:5,arithmetic:3,sign-slip:2' && K.repeatsMore === 1, `item 4: most often first, at most 3 named, the rest counted, never the unnamed kind (${JSON.stringify(K.repeats)} + ${K.repeatsMore})`);
  ok(ho(P.init(), rep({ [LIN]: { 'sign-slip': { n: 2, alone: 0 } } }), { config: { short: { repeatMistake: { times: 3 } } } }).short.repeats.length === 0 &&
    ho(P.init(), rep({ [LIN]: { 'sign-slip': { n: 2, alone: 0 }, arithmetic: { n: 2, alone: 0 } } }), { config: { short: { repeatMistake: { show: 1 } } } }).short.repeats.length === 1, 'config: the "twice or more" threshold and how many are named');
  // item 5: "Recheck on paper another day": the first 3 named, the rest counted, the full list still on the card's data
  K = ho(rc, {});
  ok(K.recheck.length === 3 && K.short.recheck.join() === K.recheck.join() && K.short.recheckMore === 0, `item 5: three skills to recheck, all named (${K.short.recheck})`);
  let many = rc;
  for (const id of ['found-gcf', 'found-term-meaning']) many = send(many, { type: 'mark-done', id, source: 'diagnostic' });
  K = ho(many, {});
  ok(K.recheck.length === 5 && K.short.recheck.join() === K.recheck.slice(0, 3).join() && K.short.recheckMore === 2, `item 5: five skills to recheck: three named, two counted (${K.short.recheck} + ${K.short.recheckMore})`);
  ok(ho(many, {}, { config: { short: { recheck: { show: 5 } } } }).short.recheckMore === 0, 'config: how many skills the closed card names');
  // "Today's session" (extra.recheck): its target skill goes on the list whatever its record says, in front, once; an id
  // that is not in the catalog, or not a string, is left out; nothing else on the card changes
  K = ho(many, { recheck: [LIN, 'no-such-skill', 7, LIN] });
  ok(K.recheck.length === 6 && K.recheck[0] === LIN && K.recheck.slice(1).join() === ho(many, {}).recheck.join() && K.short.recheck[0] === LIN && K.short.recheckMore === 3, `extra.recheck: the session's target skill is first on "Recheck on paper another day" (${K.recheck})`);
  K = ho(many, { recheck: ['found-gcf'] });
  ok(K.recheck.length === 5 && K.recheck[0] === 'found-gcf' && K.recheck.filter((x) => x === 'found-gcf').length === 1, 'extra.recheck: a skill already on the list moves to the front and is named once');
  ok(ho(P.init(), { recheck: [LIN] }).recheck.join() === LIN && ho(P.init(), { recheck: [LIN] }).rows.length === 0 && ho(P.init(), { recheck: 'x' }).recheck.length === 0, 'extra.recheck: no record needed; it adds no row; anything but a list is nothing');
  // every feature at once: five items, never more; ids, counts and codes only; pure
  const allX = Object.assign({ checkup: CU, exit: { id: LIN, ok: false }, warmups: [{ skill: LIN, mistake: 'distribute-partial', cleared: false }] }, came(3, 1), { rapid: { [LIN]: 3 } });
  const fullState = solve(many, [LIN], 'p9', [{ kind: 'hint-5', asked: true }]);
  allX.unfinished = [{ skill: LIN, mistakes: ['distribute-negative'] }];
  K = ho(fullState, allX);
  ok(K.short.unfinished.n === 1 && K.short.items === 5 && K.short.exit && K.short.focus && K.short.repeats.length === 1 && K.short.recheck.length === 3, `every feature used: five items, never more (${JSON.stringify(K.short)})`);
  ok(!/Solve|Simplify|[=]|\d{4}-\d{2}-\d{2}/.test(JSON.stringify(K.short)), 'the short card holds no problem text, work or dates');
  ok(JSON.stringify(ho(fullState, allX)) === JSON.stringify(K) && K.rows.length >= 1 && K.checkup.starting.length === 1 && K.checkup.starting[0].id === 'found-unit-rate', 'the short card is computed beside the rows and the check-up row, which stay as they were');
}

// ------------------------------------------------------------------ 4d. mastery within a visit (Algebra 1 plan, Part 2, item 4a), with the real config
{
  const R = CFG.progress, G = R.stuck;
  ok(R.done.varied.need === 1 && R.done.spaced.need === 1 && R.done.spaced.others === 2 && G.attempts === 8 && G.fullSolutions === 2, 'the config: one varied solve, one spaced solve after two other skills, stuck at 8 tries or 2 full solutions');
  // the real rule: no override
  const go = (state, ev, opts) => { const before = JSON.stringify(state); const next = P.step(cat, state, Object.assign({ today: DAY }, ev), opts); ok(JSON.stringify(state) === before, `4d: step(${ev.type}) changed the record it was given`); return next; };
  const sv = (state, id, key, extra, help) => go(state, Object.assign({ type: 'solved', key, skills: [id], help: help || [] }, extra || {}));
  const ex = (state, id) => go(state, { type: 'explained', skills: [id], named: true });
  const at = (state, id, key) => go(state, { type: 'attempt', key, skills: [id] });
  const vw = (state, id) => P.view(cat, state, id, DAY);
  const A = 'found-integer-add-sub', B = 'found-gcf', Cc = 'found-term-meaning';   // three skills open at the start
  // three clean solves and an explanation alone do not finish a skill
  let s = P.init();
  for (const k of ['a1', 'a2', 'a3']) s = sv(s, A, k);
  s = ex(s, A);
  let v = vw(s, A);
  ok(st(s, A) !== 'done' && v.clean === 3 && v.explained && v.varied === 0 && v.spaced === 0 && v.needVaried === 1 && v.needSpaced === 1, `three clean solves and an explanation alone: not done (varied ${v.varied} of ${v.needVaried}, spaced ${v.spaced} of ${v.needSpaced})`);
  ok(st(P.step(cat, s, { type: 'explained', skills: [A], named: true, today: DAY }, plain()), A) === 'today', 'the same record under the override (varied 0, spaced 0) is done today: the plain rule');
  // varied: a solve from the mixed set
  let m = sv(s, A, 'a4', { mixed: true });
  ok(vw(m, A).varied === 1 && vw(m, A).spaced === 0 && st(m, A) !== 'done', 'a mixed solve counts as varied (still not spaced)');
  // varied: a first move unlike the problem solved just before (any skill)
  let f = P.init();
  f = sv(f, A, 'f1', { firstMove: 'combine' });
  ok(vw(f, A).varied === 0 && f.lastMove === 'combine', 'the first solve of the visit has nothing to differ from; the last move is kept');
  f = sv(f, A, 'f2', { firstMove: 'combine' });
  ok(vw(f, A).varied === 0, 'the same first move again: not varied');
  f = sv(f, B, 'f3', { firstMove: 'both-sides' });
  ok(vw(f, B).varied === 1 && f.lastMove === 'both-sides', 'a different first move than the problem before (another skill): varied');
  f = sv(f, A, 'f4', { firstMove: 'other' }, [{ kind: 'hint-2', asked: true }]);
  ok(vw(f, A).varied === 0 && f.lastMove === 'other', 'a solve with help never counts, but its first move becomes the one to differ from');
  f = sv(f, A, 'f5', { firstMove: 'combine' });
  ok(vw(f, A).varied === 1, 'then a clean solve with another first move is varied');
  f = sv(f, A, 'f5', { firstMove: 'both-sides' });
  ok(vw(f, A).varied === 1 && vw(f, A).clean === 3, 'the same problem solved again counts nothing more');
  ok(vw(sv(P.init(), A, 'n1', { firstMove: '' }), A).varied === 0 && sv(P.init(), A, 'n1', { firstMove: '' }).lastMove === null, 'an empty first move is no move');
  // "the problem before" is the last problem solved, whatever its skill or first move (fix a)
  {
    let q = sv(P.init(), B, 'a', { firstMove: 'other' });
    q = sv(q, 'quad-zero-product', 'q', { firstMove: 'zero-product' });
    q = sv(q, B, 'b', { firstMove: 'other' });
    ok(vw(q, B).varied === 1 && q.lastMove === 'other', 'a solve after a problem of another kind (zero-product) is varied: the problem before is the last one solved');
    let u = sv(P.init(), B, 'a', { firstMove: 'factor' });
    u = sv(u, Cc, 'q', { firstMove: null });
    ok(u.lastMove === null, 'a solved problem with no first move clears the last move (it is still the problem before)');
    u = sv(u, B, 'b', { firstMove: 'other' });
    ok(vw(u, B).varied === 0, 'so the next solve is not compared with the one before that: not varied (both must be known)');
    let hp = sv(P.init(), B, 'a', { firstMove: 'combine' });
    hp = sv(hp, Cc, 'h', { firstMove: 'substitute' }, [{ kind: 'hint-3', asked: true }]);
    hp = sv(hp, B, 'b', { firstMove: 'combine' });
    ok(vw(hp, B).varied === 1 && hp.lastMove === 'combine', 'a helped solve of any skill is the problem before too');
  }
  // spaced: 0, 1, 2 problems of other skills between the last try of the skill and this one
  const spacedAfter = (others) => {
    let x = at(P.init(), A, 'first');
    others.forEach((o, i) => { x = at(x, o, 'o' + i); });
    x = sv(x, A, 'again');
    return vw(x, A).spaced;
  };
  ok(spacedAfter([]) === 0 && spacedAfter([B]) === 0 && spacedAfter([B, Cc]) === 1 && spacedAfter([B, B]) === 1 && spacedAfter([B, Cc, B]) === 1, 'spaced after 2 or more problems of other skills (0, 1 between: no; 2, 3: yes)');
  ok(vw(sv(at(at(P.init(), B, 'o1'), Cc, 'o2'), A, 'only'), A).spaced === 0, 'the first try of a skill is never spaced, however many problems came before');
  {
    // one sitting (the checks of one problem in a row) is one try: an attempt, a flagged check and the solve
    let y = at(P.init(), A, 'p1');
    y = sv(y, A, 'p1');
    y = at(y, B, 'o1'); y = at(y, Cc, 'o2');
    y = at(y, A, 'p2'); y = go(y, { type: 'flagged', key: 'p2', skills: [A] }); y = sv(y, A, 'p2');
    ok(vw(y, A).spaced === 1 && y.recent.map((e) => e.key).join() === 'p1,o1,o2,p2', `one sitting is one try, counted from its first check (${y.recent.map((e) => e.key).join()})`);
    // a problem checked again after other problems is a new try at the end: "the last try of the skill" is its latest
    // check of any of its problems (fix c)
    let x = at(P.init(), A, 'p1');
    x = sv(x, A, 'p1');
    x = at(x, B, 'o1'); x = at(x, Cc, 'o2');
    x = at(x, A, 'p2'); x = at(x, B, 'o3');
    x = sv(x, A, 'p2');
    ok(vw(x, A).spaced === 0 && x.recent.map((e) => e.key).join() === 'p1,o1,o2,p2,o3,p2', `p2 tried, one other problem, p2 solved: one problem since the last try, not spaced (${x.recent.map((e) => e.key).join()})`);
    x = at(x, Cc, 'o4'); x = at(x, B, 'o5');
    x = sv(x, A, 'p3');
    ok(vw(x, A).spaced === 1, 'then two other problems and a solve: spaced');
    x = sv(x, A, 'p3');
    ok(vw(x, A).spaced === 1, 'solving it again adds nothing');
    // the review's flow: lin-1 flagged, three problems of other skills, back to lin-1 and solved clean: spaced
    const LT = 'lin-two-step';
    let sk = go(go(P.init(), { type: 'attempt', key: 'lin-1', skills: [LT] }), { type: 'flagged', key: 'lin-1', skills: [LT] });
    sk = sv(sk, 'found-gcf', 'a'); sk = sv(sk, 'found-powers', 'b'); sk = sv(sk, 'found-integer-add-sub', 'c');
    sk = go(sk, { type: 'attempt', key: 'lin-1', skills: [LT] });
    sk = sv(sk, LT, 'lin-1');
    ok(vw(sk, LT).spaced === 1 && vw(sk, LT).clean === 1, `the same problem retried after three problems of other skills: spaced (${vw(sk, LT).spaced}; recent ${sk.recent.map((e) => e.key).join()})`);
    const fl = go(go(P.init(), { type: 'flagged', key: 'q1', skills: [A] }), { type: 'flagged', key: 'q1', skills: [A] });
    ok(fl.recent.length === 1 && fl.skills[A].attempts.join() === 'q1', 'a flagged check is a try too, once per problem');
  }
  // both conditions from one solve, and the whole rule
  {
    let x = sv(P.init(), A, 'w1', { firstMove: 'combine' });
    x = sv(x, A, 'w2', { firstMove: 'combine' });
    x = sv(x, B, 'b1', { firstMove: 'combine' }); x = sv(x, Cc, 'c1', { firstMove: 'combine' });
    x = ex(x, A);
    ok(st(x, A) !== 'done' && vw(x, A).clean === 2, 'two clean solves and two other skills: not done yet');
    x = sv(x, A, 'w3', { firstMove: 'both-sides' });
    v = vw(x, A);
    ok(v.varied === 1 && v.spaced === 1 && v.clean === 3 && st(x, A) === 'today' && x.skills[A].source === 'practice', `one solve can be varied and spaced at once, and the skill is done today (${JSON.stringify([v.varied, v.spaced, v.clean, st(x, A)])})`);
    ok(st(sv(x, A, 'w4', [], [{ kind: 'hint-5', asked: true }]), A) === 'today', 'done never goes back');
    // config: a higher need
    const two = { config: { done: { varied: { need: 2 } } } };
    let y = P.init();
    y = go(y, { type: 'solved', key: 'w1', skills: [A], help: [], firstMove: 'combine' }, two);
    y = go(y, { type: 'solved', key: 'w2', skills: [A], help: [], firstMove: 'other' }, two);
    y = go(y, { type: 'attempt', key: 'o1', skills: [B] }, two); y = go(y, { type: 'attempt', key: 'o2', skills: [Cc] }, two);
    y = go(y, { type: 'solved', key: 'w3', skills: [A], help: [], firstMove: 'other' }, two);
    y = go(y, { type: 'explained', skills: [A], named: true }, two);
    ok(P.view(cat, y, A, DAY, two).varied === 1 && P.view(cat, y, A, DAY, two).needVaried === 2 && P.status(cat, y, A, DAY, two) !== 'done', 'config: varied.need 2 wants a second varied solve');
    ok(P.view(cat, go(go(P.init(), { type: 'attempt', key: 'z', skills: [A] }, { config: { done: { spaced: { others: 1 } } } }), { type: 'attempt', key: 'o', skills: [B] }), A, DAY).spaced === 0 &&
      P.view(cat, go(go(go(P.init(), { type: 'attempt', key: 'z', skills: [A] }), { type: 'attempt', key: 'o', skills: [B] }), { type: 'solved', key: 'z2', skills: [A], help: [] }, { config: { done: { spaced: { others: 1 } } } }), A, DAY).spaced === 1, 'config: spaced.others 1 counts one problem between');
  }
  // the wheel-spinning guard: 8 tries with no clean solve
  {
    let x = P.init();
    for (let i = 1; i <= G.attempts - 1; i++) x = at(x, A, 't' + i);
    const before = st(x, A);
    ok(x.skills[A].stuck === false && vw(x, A).stuck === false && vw(x, A).attempts === G.attempts - 1, `${G.attempts - 1} tries: not stuck`);
    x = at(x, A, 't' + G.attempts);
    ok(x.skills[A].stuck === true && vw(x, A).stuck === true, `${G.attempts} tries with no solve alone: stuck`);
    ok(st(x, A) === before && st(x, A) === 'open', `stuck is not a status: still ${before} (never a lockout)`);
    x = go(x, { type: 'flagged', key: 't9', skills: [A] });
    ok(st(x, A) === 'working' && x.skills[A].stuck === true, 'a flagged line: working on it, still stuck');
    x = sv(x, A, 't9', {}, [{ kind: 'hint-3', asked: true }]);
    ok(x.skills[A].stuck === true, 'a solve with help does not clear it');
    x = go(x, { type: 'explained', skills: [A], named: true });
    ok(x.skills[A].stuck === true, 'an explanation does not clear it');
    x = sv(x, A, 't10');
    ok(x.skills[A].stuck === false && vw(x, A).stuck === false, 'a clean solve clears it');
    x = at(x, A, 't11'); x = at(x, A, 't12');
    ok(x.skills[A].stuck === false && vw(x, A).attempts === 2, `two more tries after a clean solve: not stuck, the count started again (${vw(x, A).attempts})`);
    // fix h: the tries count since the last clean solve, not only while the skill has none ("8 attempts without an
    // independent solve"): one clean solve, then 7 tries is not stuck and 8 is
    let h = sv(P.init(), A, 'c1');
    for (let i = 1; i <= G.attempts - 1; i++) h = at(h, A, 'u' + i);
    ok(h.skills[A].stuck === false && vw(h, A).attempts === G.attempts - 1, `one clean solve, then ${G.attempts - 1} tries: not stuck`);
    h = at(h, A, 'u' + G.attempts);
    ok(h.skills[A].stuck === true && vw(h, A).clean === 1, `one clean solve, then ${G.attempts} tries with no solve alone: stuck`);
    h = sv(h, A, 'u3');
    ok(h.skills[A].stuck === false && vw(h, A).attempts === 0, 'a clean solve of one of them clears it and the count');
    let hh = sv(P.init(), A, 'c1');
    for (let i = 1; i <= G.attempts - 1; i++) hh = at(hh, A, 'w' + i);
    hh = sv(hh, A, 'w1', {}, [{ kind: 'hint-2', asked: true }]);
    ok(hh.skills[A].stuck === false && vw(hh, A).attempts === G.attempts - 1, 'a helped solve of a problem already tried adds no try');
    hh = sv(hh, A, 'w8', {}, [{ kind: 'hint-2', asked: true }]);
    ok(hh.skills[A].stuck === true, 'a helped solve of a new problem is the eighth try: stuck');
    // the same 8 tries on another skill counted by the same problems: each skill its own count
    let two = P.init();
    for (let i = 1; i <= G.attempts; i++) two = go(two, { type: 'attempt', key: 'k' + i, skills: [A, B] });
    ok(two.skills[A].stuck === true && two.skills[B].stuck === true, 'a problem that credits two skills counts as a try on each');
    ok(go(P.init(), { type: 'attempt', key: '', skills: [A] }).skills[A] === undefined || go(P.init(), { type: 'attempt', key: '', skills: [A] }).skills[A].attempts.length === 0, 'an attempt with no key counts nothing');
    // config
    let c3 = P.init();
    for (let i = 1; i <= 3; i++) c3 = go(c3, { type: 'attempt', key: 'c' + i, skills: [A] }, { config: { stuck: { attempts: 3 } } });
    ok(c3.skills[A].stuck === true, 'config: stuck.attempts 3');
    let c9 = P.init();
    for (let i = 1; i <= 8; i++) c9 = go(c9, { type: 'attempt', key: 'c' + i, skills: [A] }, { config: { stuck: { attempts: 9 } } });
    ok(c9.skills[A].stuck === false, 'config: stuck.attempts 9 leaves 8 tries alone');
  }
  // the wheel-spinning guard: 2 full solutions
  {
    const full = (x, key) => go(x, { type: 'help', key, skills: [A], kind: 'hint-5', asked: true });
    // fix d: the guard counts problems, not presses: the full solution twice on the same problem is one problem
    let same = full(full(P.init(), 'h1'), 'h1');
    ok(same.skills[A].stuck === false && vw(same, A).fulls === 1 && vw(same, A).attempts === 0, `the full solution shown twice on one problem: one problem, not stuck (${vw(same, A).fulls})`);
    same = full(same, 'h1');
    ok(same.skills[A].stuck === false, 'three presses on one problem: still one problem');
    ok(go(P.init(), { type: 'help', key: '', skills: [A], kind: 'hint-5', asked: true }).skills[A].fulls.length === 0, 'a full solution with no problem key counts nothing');
    let x = full(P.init(), 'h1');
    ok(x.skills[A].stuck === false && vw(x, A).fulls === 1, 'one full solution: not stuck');
    x = full(x, 'h2');
    ok(x.skills[A].stuck === true && vw(x, A).fulls === 2 && st(x, A) === 'working', 'two full solutions: stuck, and the status is "working on it" as with any help');
    x = sv(x, A, 'h3');
    ok(x.skills[A].stuck === false && vw(x, A).fulls === 0, 'a clean solve clears it and the count of full solutions since');
    x = full(x, 'h4');
    ok(x.skills[A].stuck === false, 'one more full solution after the clean solve: not stuck again');
    ok(go(go(P.init(), { type: 'help', key: 'h', skills: [A], kind: 'hint-5', asked: false }), { type: 'help', key: 'h', skills: [A], kind: 'hint-5', asked: false }).skills[A].stuck === false, 'a full solution not asked for is not counted');
    ok(go(go(P.init(), { type: 'help', key: 'h', skills: [A], kind: 'hint-4', asked: true }), { type: 'help', key: 'h', skills: [A], kind: 'hint-4', asked: true }).skills[A].stuck === false, 'the guided step is not a full solution');
    ok(go(full(P.init(), 'h1'), { type: 'help', key: 'h2', skills: [A], kind: 'hint-5', asked: true }, { config: { stuck: { fullSolutions: 3 } } }).skills[A].stuck === false, 'config: stuck.fullSolutions 3');
    // a done skill is never stuck, and done never goes back
    let d = go(P.init(), { type: 'mark-done', id: A, source: 'diagnostic' });
    for (let i = 1; i <= G.attempts + 2; i++) d = at(d, A, 'd' + i);
    d = full(d, 'd1'); d = full(d, 'd2');
    ok(st(d, A) === 'done' && d.skills[A].stuck === false, 'a done skill: many tries and full solutions never mark it stuck, and it stays done');
    let r = P.init();
    for (let i = 1; i <= G.attempts; i++) r = at(r, A, 'r' + i);
    r = go(r, { type: 'restore', id: A, doneOn: '2026-10-01', freshOn: '2026-10-01' });
    ok(st(r, A) === 'refresh' || st(r, A) === 'done', 'a stuck skill restored from a save code is done');
    ok(r.skills[A].stuck === false, '... and no longer stuck');
  }
  // suggest(): the nearest prerequisite not done, and a sibling in the same unit
  {
    const LIN = 'lin-distribute';
    let x = P.init();
    let sg = P.suggest(cat, x, LIN);
    ok(sg.prereq === 'lin-combine-first' && sg.sibling === null, `nothing done: the first direct prerequisite, no open sibling yet (${JSON.stringify(sg)})`);
    x = go(x, { type: 'mark-done', id: 'lin-combine-first', source: 'diagnostic' });
    sg = P.suggest(cat, x, LIN);
    ok(sg.prereq === 'found-distribute-negative', `the first prerequisite done: the next direct one (${sg.prereq})`);
    x = go(x, { type: 'mark-done', id: 'found-distribute-negative', source: 'diagnostic' });
    sg = P.suggest(cat, x, LIN);
    ok(cat.byId['lin-combine-first'].prerequisites.includes(sg.prereq) && !x.skills[sg.prereq], `every direct prerequisite done: one of theirs, not done (${sg.prereq})`);
    let all = x;
    cat.ids.forEach((id) => { if (cat.byId[id].canFinish && id !== LIN) all = P.step(cat, all, { type: 'mark-done', id, source: 'diagnostic', today: DAY }); });
    ok(P.suggest(cat, all, LIN).prereq === null, 'everything under it done: no prerequisite to suggest');
    // the sibling: an open skill of the same unit, the most clean solves first, never the skill itself or a stuck one
    let y = go(go(P.init(), { type: 'unlock', id: 'lin-two-step' }), { type: 'unlock', id: 'lin-vars-both-sides' });
    ok(P.suggest(cat, y, LIN).sibling === 'lin-two-step', 'two open siblings with no solves: the first in map order');
    y = sv(y, 'lin-vars-both-sides', 'v1');
    ok(P.suggest(cat, y, LIN).sibling === 'lin-vars-both-sides', 'the sibling with the most clean solves');
    let ys = y;
    for (let i = 1; i <= G.attempts; i++) ys = at(ys, 'lin-vars-both-sides', 's' + i);
    ys.skills['lin-vars-both-sides'].clean = [];   // a stuck sibling (the guard needs no clean solve): set up by hand
    ys = at(ys, 'lin-vars-both-sides', 's9');
    ok(ys.skills['lin-vars-both-sides'].stuck === true && P.suggest(cat, ys, LIN).sibling === 'lin-two-step', 'a stuck sibling is passed over');
    ok(P.suggest(cat, go(P.init(), { type: 'unlock', id: LIN }), LIN).sibling === null, 'the skill itself is never its own sibling');
    ok(JSON.stringify(P.suggest(cat, P.init(), 'no-such-skill')) === '{"prereq":null,"sibling":null}', 'an unknown skill: nothing');
    ok(typeof P.suggest === 'function' && typeof P.view(cat, P.init(), LIN, DAY).stuck === 'boolean', 'exported, and view() carries stuck');
  }
  // the teacher card picks the guard up by itself (Part 2, item 1's contract)
  {
    const HC = CFG.handoff, units = Object.fromEntries(skills.map((x) => [x.id, x.unit]));
    let x = P.init();
    for (let i = 1; i <= G.attempts; i++) x = at(x, A, 'g' + i);
    const row = P.handoff(cat, x, { units }, { today: DAY }).rows.find((r) => r.id === A);
    ok(row && row.flags[0] === 'stuck' && row.suggest === HC.moves.stuck, `handoff(): the stuck flag and the prerequisite-first move on a stuck skill (${JSON.stringify(row)})`);
    let y = P.init();
    for (let i = 1; i <= G.attempts - 1; i++) y = at(y, A, 'g' + i);
    const row2 = P.handoff(cat, y, { units }, { today: DAY }).rows.find((r) => r.id === A);
    ok(!row2 || row2.flags.indexOf('stuck') < 0, 'one try short: no flag');
  }
  // a 4,000-event fuzz with the real config: done never goes back, stuck never changes a status, the record holds ids only
  {
    let seed = 11;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    let sx = P.init(), wasDone = new Set(), sawStuck = 0, sawDone = 0;
    const kinds = R.done.help, MOVES = ['distribute', 'combine', 'both-sides', 'other', null];
    for (let i = 0; i < 4000; i++) {
      const id = cat.ids[Math.floor(rnd() * cat.ids.length)], r = rnd(), key = 'k' + Math.floor(rnd() * 12);
      const ev = r < 0.35 ? { type: 'solved', key, skills: [id], help: rnd() < 0.3 ? [{ kind: kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.5 }] : [], mixed: rnd() < 0.15, firstMove: MOVES[Math.floor(rnd() * MOVES.length)] }
        : r < 0.5 ? { type: 'attempt', key, skills: [id] } : r < 0.6 ? { type: 'flagged', key, skills: [id] } : r < 0.72 ? { type: 'explained', skills: [id], named: Math.floor(rnd() * 6) >= 3 }
          : r < 0.85 ? { type: 'help', key, skills: [id], kind: rnd() < 0.4 ? 'hint-5' : kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.6 }
            : r < 0.93 ? { type: 'unlock', id } : { type: 'relock', id };
      sx = P.step(cat, sx, Object.assign({ today: DAY }, ev));
      if (i % 200 === 0 || i === 3999) {
        cat.ids.forEach((k) => {
          const v = P.view(cat, sx, k, DAY), rec = sx.skills[k];
          if (wasDone.has(k)) ok(P.isDone(v.status), `fuzz 4d: ${k} stayed done`);
          if (P.isDone(v.status)) {
            wasDone.add(k); sawDone++;
            if (rec.source === 'practice') ok(wholeRule(k, rec), `fuzz 4d: ${k} done only by the whole rule`);
            ok(rec.stuck === false, `fuzz 4d: ${k} done and not stuck`);
          }
          if (rec && rec.stuck) {
            sawStuck++;
            const copy = JSON.parse(JSON.stringify(sx)); copy.skills[k].stuck = false;
            ok(P.status(cat, copy, k, DAY) === v.status && !P.isDone(v.status), `fuzz 4d: stuck never changes ${k}'s status (${v.status})`);
            ok(rec.attempts.length >= G.attempts || rec.fulls.length >= G.fullSolutions, `fuzz 4d: ${k} stuck only by the guard (since its last clean solve)`);
          }
        });
      }
    }
    ok(sawStuck > 0 && sawDone > 0, `fuzz 4d: the guard and the rule both came up (${sawStuck}, ${sawDone})`);
    const dump = JSON.stringify(sx);
    ok(!/Solve|Simplify|Factor|[=+]/.test(dump), 'fuzz 4d: the record holds no problem text or work');
    ok(sx.recent.every((e) => typeof e.key === 'string' && Array.isArray(e.skills) && e.skills.every((k) => cat.byId[k])) && (sx.lastMove === null || MOVES.includes(sx.lastMove)), 'fuzz 4d: the tries hold keys and skill ids only, the last move a move word');
  }
  // snapshot (the save code): done, fresh and, since step C2, which skills still need a solve on a later day
  {
    let x = P.init();
    for (let i = 1; i <= G.attempts; i++) x = at(x, A, 'n' + i);
    x = sv(x, B, 'm1', { mixed: true });
    ok(Object.keys(P.snapshot(cat, x)).sort().join() === 'again,done,fresh' && P.snapshot(cat, x).done.length === 0, 'the save code snapshot carries done, fresh and again only');
  }
}

// ------------------------------------------------------------------ 4u. credit "used" (step K: the skills a problem used count)
// A solve counts for the skills the problem lists and the step skills the page sends (ev.used: src/steps.js skillsUsed on
// the student's own lines). The same help rule, key and done rule; 'all' and 'main' give the old record. A 'used' event
// (the step skills the page held while naming the skills was offered) counts exactly as if they had come with the solve.
{
  const STEP = 'found-gcf';   // open at the start; here a skill the problems used in a step but don't list
  const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, kk) => { o[kk] = v[kk]; return o; }, {}) : v));
  ok(CFG.progress.done.credit === 'used', 'config: credit "used" is the default');
  const su = (state, key, used, help, opts, more) => send(state, Object.assign({ type: 'solved', key, skills: [ONE], used, help: help || [] }, more || {}), opts);
  let u = s0;
  for (const k of ['u1', 'u2']) u = su(u, k, [STEP]);
  ok(P.view(cat, u, STEP, DAY).clean === 2 && st(u, STEP) === 'open', 'credit "used": two problems that used a step skill: 2 counted, still open');
  u = su(u, 'u2', [STEP]);
  ok(P.view(cat, u, STEP, DAY).clean === 2, 'credit "used": the same problem again does not count twice for a step skill');
  u = su(u, 'u3', [STEP]);
  ok(P.view(cat, u, STEP, DAY).clean === 3 && P.view(cat, u, ONE, DAY).clean === 3 && st(u, STEP) !== 'done', 'credit "used": three different problems count for the step skill as for the listed one; no explanation yet: not done');
  u = send(u, { type: 'explained', skills: [ONE], used: [STEP], named: true });
  ok(st(u, STEP) === 'today' && st(u, ONE) === 'today' && P.view(cat, u, STEP, DAY).source === 'practice', 'credit "used": the step explained after them finishes the step skill too (by practice): finishable the same way');
  ok(P.view(cat, send(su(su(su(s0, 'u1', [STEP]), 'u2', [STEP]), 'u3', [STEP]), { type: 'explained', skills: [ONE], named: true }), STEP, DAY).explained === false, 'credit "used": an explanation counts for a step skill only when the page sends it with the step skills');
  // help: a solve with help counts for none of them (the step skill is "working on it", as a listed skill is)
  let uh = s0;
  for (const k of ['h1', 'h2', 'h3']) uh = su(uh, k, [STEP], [{ kind: 'hint-2', asked: true }]);
  uh = send(uh, { type: 'explained', skills: [ONE], used: [STEP], named: true });
  ok(P.view(cat, uh, STEP, DAY).clean === 0 && P.view(cat, uh, STEP, DAY).helped === 3 && st(uh, STEP) === 'working' && st(uh, ONE) === 'working', 'credit "used": with help, a solve counts for none of the skills; the step skill is "working on it" like the listed one');
  ok(P.view(cat, su(s0, 'h', [STEP], [{ kind: 'hint-1', asked: false }]), STEP, DAY).clean === 1, 'credit "used": help that opened by itself is not help for a step skill either');
  // unknown step skills are ignored; a step skill the problem also lists counts once
  ok(Object.keys(su(s0, 'x', ['no-such-skill']).skills).join() === ONE, 'credit "used": an unknown step skill id is ignored');
  ok(P.view(cat, su(s0, 'x', [ONE]), ONE, DAY).clean === 1, 'credit "used": a listed skill sent as a step skill too counts once');
  // 'all' and 'main': the step skills (and a late 'used' event) change nothing, so the record is the old one
  for (const mode of ['all', 'main']) {
    const o = { config: { done: { credit: mode } } };
    let a = s0, b = s0;
    ['a1', 'a2', 'a3'].forEach((k) => { a = su(a, k, [STEP], [], o); b = send(b, { type: 'solved', key: k, skills: [ONE], help: [] }, o); });
    a = send(a, { type: 'explained', skills: [ONE], used: [STEP], named: true }, o); b = send(b, { type: 'explained', skills: [ONE], named: true }, o);
    a = send(a, { type: 'used', key: 'a3', used: [STEP], help: [] }, o);
    ok(canon(a) === canon(b) && !a.skills[STEP], `credit "${mode}": the step skills and a late "used" event change nothing: the old record`);
  }
  // locked and coming soon: as 'all' does for a listed skill (work is kept; done only once it opens; coming soon stays so)
  let ul = s0;
  for (const k of ['l1', 'l2', 'l3']) ul = su(ul, k, [LOCKED]);
  ul = send(ul, { type: 'explained', skills: [ONE], used: [LOCKED], named: true });
  ok(st(ul, LOCKED) === 'locked' && P.view(cat, ul, LOCKED, DAY).clean === 3, 'credit "used": a locked step skill keeps the work but stays locked (no new way to open it)');
  NEEDS.forEach((id) => { ul = finishDeep(ul, id); });
  ok(st(ul, LOCKED) === 'today', 'credit "used": when what it needs is done, it opens and is done at once, as a listed skill would be');
  {
    let us = P.init();
    for (const k of ['s1', 's2', 's3']) us = P.step(catS, us, { type: 'solved', key: k, skills: [ONE], used: ['found-plot-points'], help: [], today: DAY }, plain());
    us = P.step(catS, us, { type: 'explained', skills: [ONE], used: ['found-plot-points'], named: true, today: DAY }, plain());
    ok(stS(us, 'found-plot-points') === 'soon' && (us.skills['found-plot-points'] || { clean: [] }).clean.length === 3, 'credit "used": a coming-soon step skill stays coming soon (the work is kept)');
  }
  // the refresh glow: a clean solve that used a done skill keeps it fresh and clears "ready for a refresh"
  {
    const later = (n) => { const d = new Date(Date.UTC(2026, 9, 26 + n)); return d.toISOString().slice(0, 10); };
    const days = CFG.progress.refresh.days;
    let rf = send(u, { type: 'stumble', id: STEP });
    ok(st(rf, STEP) === 'refresh', 'a stumble on a done step skill: ready for a refresh');
    rf = send(rf, { type: 'solved', key: 'r1', skills: [ONE], used: [STEP], help: [], today: later(days) });
    ok(st(rf, STEP, later(days)) === 'done' && st(rf, STEP, later(2 * days - 1)) === 'done', 'credit "used": a clean solve that used it clears the glow and keeps it fresh (and on a later day finishes it for good: step C2)');
    ok(st(send(send(u, { type: 'stumble', id: STEP }), { type: 'solved', key: 'r1', skills: [ONE], used: [STEP], help: [{ kind: 'hint-2', asked: true }] }), STEP) === 'refresh', 'credit "used": with help it stays ready for a refresh');
  }
  // the tutor's gaps take a step skill solved with help, like a listed one
  ok(P.tutor(cat, su(s0, 'g', [STEP], [{ kind: 'hint-3', asked: true }]), DAY).gaps.map((g) => g.id).sort().join() === [ONE, STEP].sort().join(), 'credit "used": the tutor\'s gaps list a step skill solved with help');
  // the save code: done, fresh and (step C2) again only, the step skill done with them
  {
    const two = cat.ids.filter((id) => id === ONE || id === STEP);
    ok(canon(P.snapshot(cat, u)) === canon({ done: two, fresh: { [ONE]: DAY, [STEP]: DAY }, again: two }), 'credit "used": the save code snapshot is done, fresh and again only, with the step skill done');
  }
  // held and sent late ('used' event) = sent with the solve: the same record, with the real rule (varied, spaced, tries)
  {
    const go = (state, ev) => P.step(cat, state, Object.assign({ today: DAY }, ev));
    const PROBS = [
      { key: 'p1', skills: [ONE], used: [STEP], move: 'combine' },
      { key: 'p2', skills: ['found-term-meaning'], used: [], move: 'other' },
      { key: 'p3', skills: ['found-plot-points'], used: [STEP], move: 'both-sides', help: [{ kind: 'hint-2', asked: true }] },
      { key: 'p4', skills: ['found-term-meaning'], used: [], move: 'other' },
      { key: 'p5', skills: ['found-plot-points'], used: [], move: 'other' },
      { key: 'p6', skills: [ONE], used: [STEP], move: 'distribute', explain: true },
      { key: 'p7', skills: [ONE], used: [STEP], move: 'distribute', mixed: true },
      { key: 'p8', skills: ['found-term-meaning'], used: [STEP], move: 'combine' }
    ];
    const run = (late) => {
      let x = P.init();
      PROBS.forEach((p) => {
        x = go(x, { type: 'attempt', key: p.key, skills: p.skills });
        const base = { key: p.key, help: p.help || [], firstMove: p.move, mixed: !!p.mixed };
        if (!late) x = go(x, Object.assign({ type: 'solved', skills: p.skills, used: p.used }, base));
        else x = go(x, Object.assign({ type: 'solved', skills: p.skills }, base));
        if (p.explain) x = go(x, late ? { type: 'explained', skills: p.skills, named: true } : { type: 'explained', skills: p.skills, used: p.used, named: true });
        if (late && p.used.length) {
          x = go(x, Object.assign({ type: 'used', skills: p.skills, used: p.used }, base));
          if (p.explain) x = go(x, { type: 'explained', skills: [], used: p.used, named: true });
        }
      });
      return x;
    };
    const now = run(false), held = run(true), v = P.view(cat, now, STEP, DAY);
    ok(canon(now) === canon(held), 'credit "used": the step skills held and sent late (a "used" event) give the same record as sent with the solve (real rule)');
    ok(v.clean === 4 && v.helped === 1 && v.varied >= 1 && v.spaced >= 1 && st(now, STEP) === 'today' && now.lastMove === 'combine', `credit "used": with the real rule a step skill gets varied and spaced solves and is done (clean ${v.clean}, varied ${v.varied}, spaced ${v.spaced})`);
    ok(now.recent.find((e) => e.key === 'p1').skills.join() === [ONE, STEP].join(), 'credit "used": a sitting lists the step skills it credited (the spacing rule sees them)');
  }
  // sent after other problems (a naming left open and finished later): the page's prevMove keeps the solve's varied check
  {
    const go = (state, ev) => P.step(cat, state, Object.assign({ today: DAY }, ev));
    let x = P.init();
    x = go(x, { type: 'solved', key: 'q0', skills: [ONE], help: [], firstMove: 'combine' });
    x = go(x, { type: 'solved', key: 'q1', skills: [ONE], help: [], firstMove: 'distribute' });
    x = go(x, { type: 'solved', key: 'q2', skills: ['found-term-meaning'], help: [], firstMove: 'distribute' });
    const y = go(x, { type: 'used', key: 'q1', skills: [ONE], used: [STEP], help: [], firstMove: 'distribute', prevMove: null });
    x = go(x, { type: 'used', key: 'q1', skills: [ONE], used: [STEP], help: [], firstMove: 'distribute', prevMove: 'combine' });
    ok(P.view(cat, x, STEP, DAY).clean === 1 && P.view(cat, x, STEP, DAY).varied === 1 && P.view(cat, y, STEP, DAY).varied === 0 && x.lastMove === 'distribute' && x.recent.find((e) => e.key === 'q1').skills.includes(STEP),
      'credit "used": a "used" event sent after other problems is varied against the move before its own solve (prevMove), and leaves the last move');
  }
  // a fuzz with step skills and late events: done never goes back, done only by the whole rule, ids only in the record
  {
    let seed = 23;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const kinds = CFG.progress.done.help, MOVES = ['distribute', 'combine', 'both-sides', 'other', null];
    let sx = P.init(), wasDone = new Set(), sawDone = 0, sawStep = 0;
    const pick = () => cat.ids[Math.floor(rnd() * cat.ids.length)];
    for (let i = 0; i < 4000; i++) {
      const id = pick(), r = rnd(), key = 'k' + Math.floor(rnd() * 12), used = rnd() < 0.7 ? [pick(), pick()].slice(0, 1 + Math.floor(rnd() * 2)) : [];
      const help = rnd() < 0.3 ? [{ kind: kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.5 }] : [];
      const ev = r < 0.3 ? { type: 'solved', key, skills: [id], used, help, mixed: rnd() < 0.15, firstMove: MOVES[Math.floor(rnd() * MOVES.length)] }
        : r < 0.42 ? { type: 'used', key, used, help, firstMove: MOVES[Math.floor(rnd() * MOVES.length)] }
          : r < 0.55 ? { type: 'attempt', key, skills: [id] } : r < 0.62 ? { type: 'flagged', key, skills: [id] } : r < 0.75 ? { type: 'explained', skills: [id], used, named: Math.floor(rnd() * 6) >= 3 }
            : r < 0.87 ? { type: 'help', key, skills: [id], kind: kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.6 }
              : r < 0.94 ? { type: 'unlock', id } : { type: 'relock', id };
      sx = P.step(cat, sx, Object.assign({ today: DAY }, ev));
      if (i % 200 === 0 || i === 3999) {
        cat.ids.forEach((k) => {
          const v = P.view(cat, sx, k, DAY), rec = sx.skills[k];
          if (wasDone.has(k)) ok(P.isDone(v.status), `fuzz 4u: ${k} stayed done`);
          if (P.isDone(v.status)) {
            if (!wasDone.has(k)) sawDone++;
            wasDone.add(k);
            if (rec.source === 'practice') ok(wholeRule(k, rec), `fuzz 4u: ${k} done only by the whole rule`);
          }
        });
      }
      if (ev.type === 'used' && ev.used.length) sawStep++;
    }
    ok(sawDone > 0 && sawStep > 0, `fuzz 4u: skills got done (${sawDone}) and late events came (${sawStep})`);
    ok(!/Solve|Simplify|Factor|[=+]/.test(JSON.stringify(sx)) && sx.recent.every((e) => Object.keys(e).sort().join() === 'key,skills' && e.skills.every((k) => cat.byId[k])), 'fuzz 4u: the record holds keys and skill ids only');
  }
}

// ------------------------------------------------------------------ 4y. naming the skills (Part B)
// a 'named' event counts "Named it on your own" per node for the visit (a close pick half); with the switch
// progress.identifyCountsAsExplained (on since step C1, item 3) a step's match counts as a step explained (off: naming
// never counts toward done);
// the hand-off card shows the counts and each different pick as ids; snapshot() carries nothing new
{
  const N = ONE;
  const named = (state, result, extra, opts) => send(state, Object.assign({ type: 'named', id: N, result, key: 'p1', step: 1 }, extra || {}), opts);
  ok(CFG.progress.identifyCountsAsExplained === true && CFG.progress.done.explanation.written === false, 'step C1, item 3: identifyCountsAsExplained is on in the config, and the free-text box counts for nothing');
  let x = P.init();
  ok(P.view(cat, x, N, DAY).named === 0, 'nothing named: 0');
  x = named(x, 'match', { step: 1 });
  x = named(x, 'close', { step: 2 });
  x = named(x, 'close', { step: 3 });
  x = named(x, 'different', { step: 4, picked: 'found-powers', move: 'add-signed', seen: N });
  x = named(x, 'notsure', { step: 5 });
  ok(P.view(cat, x, N, DAY).named === 2, `a match counts 1 and each close half: 1 + 0.5 + 0.5 = ${P.view(cat, x, N, DAY).named}`);
  const again = named(x, 'match', { step: 1 });
  ok(P.view(cat, again, N, DAY).named === 2, 'the same step named again (after the feedback) counts once');
  ok(P.view(cat, named(x, 'match', { key: 'p2', step: 1 }), N, DAY).named === 3, 'the same step number of another problem counts');
  ok(JSON.stringify(send(x, { type: 'named', id: N, result: 'extra', key: 'p1', step: 9 })) === JSON.stringify(x) && JSON.stringify(send(x, { type: 'named', id: 'no-such-skill', result: 'match' })) === JSON.stringify(x) && JSON.stringify(send(x, { type: 'named', id: N, result: 'wrong-kind' })) === JSON.stringify(x), 'an extra pick, an unknown skill or result changes nothing');
  // the done rule with the switch on (the default since step C1: changed on purpose): a step's match is the explanation (a
  // 'named' event of the whole problem is not: the page sends `explained` itself where no step can be told); off, it never is
  let y = P.init();
  for (let i = 0; i < CFG.progress.done.problems; i++) y = solve(y, [N], 'nm:' + i);
  ok(st(y, N) !== 'done' && !P.view(cat, y, N, DAY).explained, 'three clean solves and no explanation: not done');
  const OFF = { config: { identifyCountsAsExplained: false, done: { explanation: { written: true } } } };
  const off = named(y, 'match', {}, OFF);
  ok(P.status(cat, off, N, DAY, plain(OFF)) !== 'done' && !P.view(cat, off, N, DAY).explained, 'the switch off: a matched step does not count as explained');
  ok(!P.view(cat, explain(y, [N], OFF), N, DAY).explained && P.status(cat, written(y, [N], 6, OFF), N, DAY, plain(OFF)) === 'today', 'the switches of the older rule: naming never counts, six words in the free-text box do');
  const ON = {};
  const on = named(y, 'match', {}, ON);
  ok(P.view(cat, on, N, DAY).explained && P.status(cat, on, N, DAY, plain(ON)) === 'today', 'the switch on: a matched step counts like an explanation and the skill is done');
  ok(!P.view(cat, named(y, 'close', {}, ON), N, DAY).explained && !P.view(cat, named(y, 'match', { scope: 'problem' }, ON), N, DAY).explained && !P.view(cat, named(y, 'different', {}, ON), N, DAY).explained, 'the switch on: a close pick, a different pick or the whole problem matched is not an explanation');
  const both = explain(y, [N]);
  ok(st(both, N) === 'today' && st(named(both, 'different'), N) === 'today', 'an explanation still finishes it, and a different pick never takes done away');
  // with the switch off, a whole visit with naming events reaches exactly the states it reaches without them
  const vst = (state) => P.status(cat, state, N, DAY, plain(OFF));
  let a = P.init(), b = P.init();
  for (let i = 0; i < 6; i++) {
    const ev = i % 3 === 2 ? { type: 'explained', skills: [N], words: 5 } : { type: 'solved', key: 'v' + i, skills: [N], help: i === 1 ? [{ kind: 'hint-1', asked: true }] : [] };
    a = send(a, ev, OFF); b = send(b, ev, OFF);
    b = send(b, { type: 'named', id: N, result: ['match', 'close', 'different', 'notsure'][i % 4], key: 'v' + i, step: 1 }, OFF);
    ok(vst(a) === vst(b) && P.view(cat, a, N, DAY).clean === P.view(cat, b, N, DAY).clean && P.view(cat, a, N, DAY).explained === P.view(cat, b, N, DAY).explained, `switch off, event ${i}: naming changes no status (${vst(a)} / ${vst(b)})`);
  }
  // the hand-off card
  const row = P.handoff(cat, x, { units: {} }, { today: DAY }).rows.find((r) => r.id === N);
  ok(row && row.named && row.named.match === 1 && row.named.close === 2 && row.named.different === 1 && row.named.notsure === 1 && row.named.score === 2, `handoff(): "Named it: matched / close / different / not sure" (${JSON.stringify(row && row.named)})`);
  ok(row.named.pairs.length === 1 && JSON.stringify(row.named.pairs[0]) === JSON.stringify({ picked: 'found-powers', move: 'add-signed', seen: N }), `handoff(): the different pick as ids (${JSON.stringify(row.named.pairs)})`);
  const plainRow = P.handoff(cat, solve(P.init(), [N], 'q1'), { units: {} }, { today: DAY }).rows.find((r) => r.id === N);
  ok(plainRow && !('named' in plainRow), 'handoff(): a node not named this visit has no named field (the card is as before)');
  const dump = JSON.stringify(x);
  ok(!/Solve|Simplify|Factor|[=+]/.test(dump), 'the naming record holds ids, keys and counts only, no problem text or work');
  ok(JSON.stringify(P.snapshot(cat, x)) === JSON.stringify(P.snapshot(cat, P.init())) && Object.keys(P.snapshot(cat, on)).sort().join() === 'again,done,fresh', 'snapshot() carries nothing about naming');
}

// ------------------------------------------------------------------ 4c1. a "done" that means something (step C1)
// Item 1: a right answer with no work is practice (progress.answerOnlyCounts). Item 2: the miss rule of the skills whose
// problems a guess can answer, with the chance of a guesser and of a student worked out on the real questions. Item 3 is
// in sections 2, 4 and 4y.
{
  const R = CFG.progress, I = R.interpret, A = 'found-integer-add-sub', B = 'found-gcf';
  const go = (state, ev, opts) => { const before = JSON.stringify(state), next = P.step(cat, state, Object.assign({ today: DAY }, ev), opts); ok(JSON.stringify(state) === before, `4c1: step(${ev.type}) changed the record it was given`); return next; };
  const vw = (state, id, opts) => P.view(cat, state, id, DAY, opts);

  // ---- item 1: the answer alone
  ok(R.answerOnlyCounts === false, 'item 1: progress.answerOnlyCounts is false in the config');
  const AO = { type: 'solved', key: 'a1', skills: [A, B], help: [], answerOnly: true, firstMove: 'combine' };
  let x = go(P.init(), AO), v = vw(x, A);
  ok(v.clean === 0 && v.helped === 0 && v.answerOnly === 1 && v.varied === 0 && v.spaced === 0 && vw(x, B).clean === 0, `the answer alone counts toward done for no skill, and is not called help (${JSON.stringify([v.clean, v.helped, v.answerOnly])})`);
  ok(x.skills[A].helped.join() === 'a1' && x.lastMove === 'combine', 'it is kept as practice, and it is the problem before the next one');
  let three = P.init();
  ['a1', 'a2', 'a3', 'a4', 'a5'].forEach((k) => { three = go(three, Object.assign({}, AO, { key: k, mixed: true }), plain()); three = go(three, { type: 'explained', skills: [A, B], named: true }, plain()); });
  ok(!finished(three, A) && !P.isDone(P.status(cat, three, A, DAY, plain())), 'five right answers with no work never finish a skill (three did before step C1)');
  // the same problem solved again with work, or checked again with a step (the page's work-shown event): it counts then
  const again = go(x, { type: 'solved', key: 'a1', skills: [A, B], help: [] });
  ok(vw(again, A).clean === 1 && vw(again, A).answerOnly === 0 && again.skills[A].helped.length === 0 && vw(again, B).clean === 1, 'the same problem solved again with work counts, once, for each of its skills');
  const shown = go(x, { type: 'work-shown', key: 'a1', skills: [A, B], help: [], firstMove: 'combine', prevMove: 'distribute' });
  ok(vw(shown, A).clean === 1 && vw(shown, A).answerOnly === 0 && vw(shown, A).varied === 1 && shown.skills[A].helped.length === 0 && vw(shown, B).clean === 1, `a step added and checked again: the solve counts then, varied against the problem before it (${JSON.stringify(vw(shown, A).varied)})`);
  ok(vw(go(shown, { type: 'work-shown', key: 'a1', skills: [A, B], help: [] }), A).clean === 1, 'and never twice');
  const hinted = go(x, { type: 'work-shown', key: 'a1', skills: [A, B], help: [{ kind: 'hint-2', asked: true }] });
  ok(vw(hinted, A).clean === 0 && vw(hinted, A).helped === 1 && vw(hinted, A).answerOnly === 0, 'a step added after a hint is a solve with help, like any other');
  ok(vw(go(go(P.init(), { type: 'solved', key: 'w1', skills: [A], help: [] }), { type: 'solved', key: 'w1', skills: [A], help: [], answerOnly: true }), A).clean === 1, 'a problem already solved with work keeps its solve when only the answer is written later');
  ok(vw(go(P.init(), { type: 'solved', key: 'h1', skills: [A], help: [{ kind: 'hint-1', asked: true }], answerOnly: true }), A).helped === 1, 'the answer alone after a hint is a solve with help, as before');
  // the step skills held while naming was offered follow the solve they belong to
  const held = go(x, { type: 'used', key: 'a1', skills: [A, B], used: ['found-powers'], help: [], answerOnly: true, prevMove: null });
  ok(vw(held, 'found-powers').clean === 0 && vw(go(held, { type: 'work-shown', key: 'a1', skills: [A, B], used: ['found-powers'], help: [] }), 'found-powers').clean === 1, 'a step skill of an answer-only solve counts nothing, and counts once the work is shown');
  // the guard: the answer alone is neither a solve that clears it nor a try that feeds it
  let gd = P.init();
  for (let i = 1; i <= R.stuck.attempts - 1; i++) gd = go(gd, { type: 'attempt', key: 't' + i, skills: [A] });
  gd = go(go(gd, { type: 'attempt', key: 'a1', skills: [A] }), { type: 'solved', key: 'a1', skills: [A], help: [], answerOnly: true });
  ok(vw(gd, A).attempts === R.stuck.attempts - 1 || gd.skills[A].stuck, 'an answer alone leaves the count of tries where it was');
  // a done skill never goes back, and the answer alone does not make it fresh again
  let dn = P.step(cat, P.init(), { type: 'restore', id: A, doneOn: '2026-10-01', freshOn: '2026-10-01' });
  dn = go(dn, Object.assign({}, AO, { skills: [A] }));
  ok(dn.skills[A].done && dn.skills[A].freshOn === '2026-10-01' && st(dn, A) === 'refresh', 'a done skill stays done; the answer alone does not refresh it');
  // the switch: true is the rule before step C1, for every stream of events: the answer alone counts exactly as a solve
  // with work, and only the teacher's mark on it differs
  {
    const ON = { config: { answerOnlyCounts: true } };
    let seed = 41;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const ids = ['found-integer-add-sub', 'found-gcf', 'lin-two-step', 'found-powers'], MV = ['combine', 'distribute', 'other', null];
    let a = P.init(), b = P.init(), marks = 0;
    for (let i = 0; i < 600; i++) {
      const id = ids[Math.floor(rnd() * ids.length)], key = 'k' + Math.floor(rnd() * 14), r = rnd();
      const ev = r < 0.55 ? { type: 'solved', key, skills: [id], used: [ids[Math.floor(rnd() * ids.length)]], help: rnd() < 0.2 ? [{ kind: 'hint-1', asked: true }] : [], firstMove: MV[Math.floor(rnd() * 4)], answerOnly: rnd() < 0.5 }
        : r < 0.7 ? { type: 'work-shown', key, skills: [id], help: [] } : r < 0.8 ? { type: 'attempt', key, skills: [id] } : r < 0.88 ? { type: 'flagged', key, skills: [id] } : r < 0.94 ? { type: 'explained', skills: [id], named: true } : { type: 'unlock', id };
      a = P.step(cat, a, Object.assign({ today: DAY }, ev), ON);
      if (ev.type !== 'work-shown') b = P.step(cat, b, Object.assign({ today: DAY }, ev, { answerOnly: false }), ON);
      if (Object.values(a.skills).some((q) => (q.answerOnly || []).length)) marks++;
      const strip = (state) => JSON.stringify(state, (k, val) => (k === 'answerOnly' ? undefined : val));
      if (i % 20 === 0 || i === 599) ok(strip(a) === strip(b), `answerOnlyCounts true, event ${i}: the record is the one of the same solves with work`);
    }
    ok(marks > 0 && ids.some((id) => finished(a, id)), `answerOnlyCounts true: the answers alone were marked (${marks}) and finished skills`);
  }

  // ---- every switch of step C1 at its older value: the record the code before step C1 made. The fingerprint below was
  // taken by running these same 3,000 events through src/progress.js as it was before the step (commit af5aa0f), on a
  // small map of its own, so new problems in the bank never move it.
  {
    const BEFORE = { config: { answerOnlyCounts: true, identifyCountsAsExplained: false, done: { explanation: { written: true }, laterDay: false }, guess: { reason: false, worked: 0 }, interpret: { firstTryRight: 2, window: 0 } } };   // (laterDay: step C2's switch, off as before it)
    const mini = [['r1', []], ['r2', []], ['r3', ['r1']], ['linf-interpret', []], ['w1', []], ['w2', ['w1']], ['mix', ['r2']], ['g1', []]].map(([id, prerequisites]) => ({ id, unit: 'u', prerequisites }));
    const kindFor = { 'linf-interpret': ['interpret'], w1: ['classify'], w2: ['classify', 'data-association'], mix: ['graph-compare', 'statement'], g1: ['graph', 'graph-choose'] };
    const probs = [];
    mini.forEach((m) => { for (let i = 0; i < 6; i++) { const ks = kindFor[m.id] || ['statement']; probs.push({ id: m.id + '-' + i, skills: i === 5 ? [m.id, 'r1'] : [m.id], kind: ks[i % ks.length], warmOnly: i === 4 ? true : undefined }); } });
    const catM = P.catalog(mini, probs, ['r1']);
    let seed = 97, m = P.init(), log = '';
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const canon = (o) => JSON.stringify(o, (k, val) => (val && typeof val === 'object' && !Array.isArray(val) ? Object.keys(val).sort().reduce((q, kk) => { q[kk] = val[kk]; return q; }, {}) : val));
    for (let i = 0; i < 3000; i++) {
      const p = pick(probs), id = p.skills[0], key = p.id, r = rnd(), help = rnd() < 0.25 ? [{ kind: pick(R.done.help), asked: rnd() < 0.7 }] : [];
      const g = GUESS_KINDS.includes(p.kind) ? { guess: { firstTry: rnd() < 0.7 } } : {}, q = p.kind === 'interpret' ? { interpret: { firstTry: rnd() < 0.7, words: rnd() < 0.9 } } : {};
      const today = '2026-10-' + String(1 + (i % 28)).padStart(2, '0'), ao = rnd() < 0.3;
      const ev = r < 0.4 ? Object.assign({ type: 'solved', key, skills: p.skills, used: rnd() < 0.3 ? [pick(mini).id] : [], help, mixed: rnd() < 0.1, firstMove: pick(['combine', 'distribute', 'other', null]), answerOnly: ao, warmOnly: p.warmOnly }, g, q)
        : r < 0.46 ? { type: 'work-shown', key, skills: p.skills, help: [] } : r < 0.6 ? { type: 'attempt', key, skills: p.skills, warmOnly: p.warmOnly } : r < 0.7 ? { type: 'flagged', key, skills: p.skills, guess: GUESS_KINDS.includes(p.kind) }
          : r < 0.8 ? { type: 'explained', skills: p.skills, words: Math.floor(rnd() * 8) } : r < 0.86 ? { type: 'help', key, skills: p.skills, kind: pick(R.done.help), asked: rnd() < 0.6 }
            : r < 0.92 ? { type: 'named', id, result: pick(['match', 'close', 'different', 'notsure']), scope: 'step', key, step: 1 + Math.floor(rnd() * 3), picked: 'r1', move: 'distribute', seen: id } : r < 0.95 ? { type: 'used', key, used: [pick(mini).id], help, firstMove: 'other' }
              : r < 0.97 ? { type: 'stumble', id } : r < 0.985 ? { type: 'unlock', id } : { type: 'relock', id };
      m = P.step(catM, m, Object.assign({ today }, ev), BEFORE);
      // the record starts over now and then, so the fingerprint sees every skill on its way to done many times
      if (i % 25 === 0) log += canon(m) + catM.ids.map((k) => P.status(catM, m, k, today, BEFORE)).join() + canon(P.handoff(catM, m, {}, { today }).totals);
      if (i % 150 === 149) m = P.init();
    }
    const print = crypto.createHash('sha256').update(log).digest('hex').slice(0, 16);
    ok(print === BEFORE_C1, `every switch of step C1 at its older value gives the record the older code gave, event for event (${print})`);
    ok(/"done":true/.test(log) && /"answerOnly":\["/.test(log), 'and those events finished skills and wrote answers with no work');
  }

  // ---- item 2: the miss rule, by hand
  const IQ = 'linf-interpret', WQ = 'func-is-function';
  const openSk = (id) => P.step(cat, P.init(), { type: 'unlock', id });
  const right = (state, id, key, back) => go(go(state, { type: 'attempt', key, skills: [id] }), Object.assign({ type: 'solved', key, skills: [id], help: [], mixed: true, guess: { firstTry: true, back: !!back } }, IN_SK.includes(id) ? { interpret: { firstTry: true, words: true } } : {}));
  // a first pick that is not it: the flagged check, then the right answer found later on the same question (practice)
  const miss = (state, id, key, back) => go(go(go(state, { type: 'attempt', key, skills: [id] }), { type: 'flagged', key, skills: [id], guess: true, back: !!back }),
    Object.assign({ type: 'solved', key, skills: [id], help: [], guess: { firstTry: false, back: !!back } }, IN_SK.includes(id) ? { interpret: { firstTry: false, words: true } } : {}));
  const others = (state, n, tag) => { for (let i = 0; i < n; i++) state = go(state, { type: 'attempt', key: (tag || 'o') + i, skills: [B] }); return state; };
  ok(I.firstTryRight === 5 && I.window === 7 && I.misses === 2 && I.wordMisses === 0 && I.comeBack.after === 5 && I.comeBack.most === 1, `the numbers of the miss rule: ${JSON.stringify([I.firstTryRight, I.window, I.misses, I.wordMisses, I.comeBack])}`);
  ok(allGuess(IQ) && allGuess(WQ) && !allGuess(A), 'the skills used here: a meaning question, a one-word question, neither');
  const run = (id, marks) => marks.split('').reduce((state, mk, i) => (mk === '1' ? right : miss)(state, id, id + ':q' + i), openSk(id));
  ok(!finished(run(IQ, '1111'), IQ) && vw(run(IQ, '1111'), IQ).clean === 4 && vw(run(IQ, '1111'), IQ).need === 5, 'meaning: four right on the first try: 4 of 5');
  ok(finished(run(IQ, '11111'), IQ) && finished(run(IQ, '1011011'), IQ), 'five right finish it, also with two misses among the last seven');
  ok(!finished(run(IQ, '10101011'), IQ) && vw(run(IQ, '10101011'), IQ).clean === 4, 'five right with a third miss between: the first one is out of the last seven, 4 of 5');
  ok(finished(run(IQ, '101010111'), IQ), 'and the next right one finishes it');
  ok(st(run(IQ, '0000'), IQ) === 'working' && vw(run(IQ, '0000'), IQ).helped === 0 && vw(run(IQ, '0000'), IQ).clean === 0, 'misses alone: working on it, no help counted');
  ok(!finished(run(WQ, '11'), WQ) && !finished(run(WQ, '1101'), WQ) && vw(run(WQ, '110'), WQ).clean === 0 && vw(run(WQ, '1101'), WQ).clean === 1 && !finished(run(WQ, '11011'), WQ), 'one word: three first tries in a row; a miss starts the row again');
  // the count a student reads says what is left: after any row of first tries, need - count more right ones finish the
  // skill, and one fewer does not
  [[IQ, 7], [WQ, 5]].forEach(([id, n]) => {
    let off = null;
    for (let m = 0; m < 2 ** n && !off; m++) {
      const marks = m.toString(2).padStart(n, '0'), at = vw(run(id, marks), id);
      if (P.guessable(cat, run(id, marks), id).met) continue;
      const left = at.need - at.clean, more = (k) => P.guessable(cat, run(id, marks + '1'.repeat(k)), id).met;
      if (left < 1 || !more(left) || more(left - 1)) off = marks + ': ' + at.clean + ' of ' + at.need;
    }
    ok(!off, `${id}: "n of need" always says how many more right first tries finish it (${off || 'all rows of ' + n})`);
    ok(vw(run(id, '1'), id).window === (id === IQ ? 7 : 3) && vw(P.init(), A).window === 0, `${id}: how many of the last first tries count is there for the page's words`);
  });
  {
    // the first reason picked did not fit (one word): the miss is kept, and nothing else moves
    const before = go(P.init(), { type: 'attempt', key: 'r1', skills: [WQ] }), after = go(before, { type: 'missed', key: 'r1', skills: [WQ] });
    ok(P.guessable(cat, after, WQ).tries === 1 && vw(after, WQ).flagged === 0 && vw(after, WQ).helped === 0 && vw(after, WQ).attempts === vw(before, WQ).attempts && st(after, WQ) === st(before, WQ), 'a reason that does not fit first is kept as a miss, never as a flagged line or help');
    ok(vw(go(after, { type: 'solved', key: 'r1', skills: [WQ], help: [], guess: { firstTry: false } }), WQ).clean === 0 && P.guessable(cat, go(after, { type: 'solved', key: 'r1', skills: [WQ], help: [], guess: { firstTry: false } }), WQ).tries === 1, 'and the reason found after it counts for nothing more');
    ok(JSON.stringify(P.guessable(cat, after, WQ).tried) === '["r1"]' && vw(go(P.init(), { type: 'missed', key: 'r1', skills: [A] }), A).attempts === 0, 'the page can see which questions were tried; a skill with no miss rule keeps nothing');
  }
  {
    const d = run(WQ, '110111');
    ok(P.guessable(cat, d, WQ).met === true && vw(d, WQ).clean === 3, 'three in a row after a miss: met');
    const e = miss(d, WQ, 'after');
    ok(P.guessable(cat, e, WQ).met === true && vw(e, WQ).clean === 3, 'once met it stays met: a miss after it takes nothing away');
  }
  ok(finished(miss(run(IQ, '11111'), IQ, 'later'), IQ), 'a done skill never goes back, whatever is missed after it');
  // help: a hinted pick is neither right nor missed for the rule
  {
    const h = go(run(IQ, '1111'), { type: 'solved', key: 'hq', skills: [IQ], help: [{ kind: 'hint-1', asked: true }], guess: { firstTry: true }, interpret: { firstTry: true, words: true } });
    ok(vw(h, IQ).clean === 4 && vw(h, IQ).helped === 1 && !finished(h, IQ) && P.guessable(cat, h, IQ).tries === 4, 'a right first pick after a hint counts for nothing here (a solve with help), and is no miss');
  }
  // the same question again is no new first try
  ok(P.guessable(cat, right(run(IQ, '01'), IQ, IQ + ':q0'), IQ).tries === 2 && vw(right(run(IQ, '01'), IQ, IQ + ':q0'), IQ).clean === 1, 'a missed question answered right later is still a miss');
  // the switch off
  ok(P.guessable(cat, run(IQ, '1111'), IQ, { config: { interpret: { window: 0 } } }) === null && P.guessable(cat, run(IQ, '1'), A) === null, 'window 0, or a skill with other problems: no miss rule');
  // when every question was used: one missed question comes back, after 5 other problems, once
  {
    const qs = cat.byId[IQ].problems.filter((k) => !cat.byId[IQ].warm[k]);
    let q = openSk(IQ);
    '101010100'.split('').forEach((mk, i) => { q = (mk === '1' ? right : miss)(q, IQ, qs[i]); });
    let G = P.guessable(cat, q, IQ);
    ok(qs.length === 9 && G.total === 9 && G.left === 0 && !G.met && st(q, IQ) === 'working', `all nine questions used, the rule not met: working on it (${JSON.stringify(G)})`);
    ok(G.back.join() === [qs[1], qs[3]].join() && G.wait === null && !G.over, 'the missed questions with five other problems after them may be asked again now, the oldest first');
    ok(P.guessable(cat, right(q, IQ, qs[1]), IQ).tries === 9, 'answered again on its own, without the page asking it again: no new try');
    q = right(q, IQ, qs[1], true);
    G = P.guessable(cat, q, IQ);
    ok(G.tries === 10 && G.back.length === 0 && G.over === true && G.wait === null, `asked again once: a first try again; no second one comes back this visit (${JSON.stringify(G)})`);
    ok(!finished(q, IQ), 'and the skill stays working on it');
    // too early: only one other problem since the miss
    let e = openSk(IQ);
    '111100001'.split('').forEach((mk, i) => { e = (mk === '1' ? right : miss)(e, IQ, qs[i]); });
    G = P.guessable(cat, e, IQ);
    ok(G.left === 0 && G.back.length === 0 && G.wait === 1 && !G.over && G.need === 5, `before that: how many other problems to go (${JSON.stringify(G)})`);
    ok(P.guessable(cat, right(e, IQ, qs[4], true), IQ).tries === 9, 'a question sent back too early is no new try');
    e = others(e, 1);
    G = P.guessable(cat, e, IQ);
    ok(G.back.join() === qs[4] && G.wait === null, 'one other problem later it may come back');
    // questions the page never serves again (their worked lines were on screen) are not left and do not come back
    ok(P.guessable(cat, openSk(IQ), IQ, { seen: { [qs[0]]: true } }).left === 8, 'a question whose answer was shown elsewhere is not left');
  }
  // a skill with both kinds of problem where naming is never offered: at least one of its solves is one a guess can't give
  const mixedNoName = can.filter((id) => !IN_SK.includes(id) && !allGuess(id) && !offersNaming(id) && kindsOf[id].some((k) => GUESS_KINDS.includes(k)));
  ok(mixedNoName.sort().join() === 'func-compare,func-graph-story', `the skills with problems of both kinds and no naming (${mixedNoName})`);
  {
    const FC = 'func-compare';
    let c = openSk(FC);
    ['c1', 'c2', 'c3', 'c4'].forEach((k) => { c = others(right(c, FC, k), 2, k); });
    ok(!finished(c, FC) && vw(c, FC).solves === 4 && vw(c, FC).worked === 0 && vw(c, FC).needWorked === 1, 'four picks right on the first try: not done, one worked problem to go');
    c = go(c, { type: 'solved', key: 'c5', skills: [FC], help: [], mixed: true });
    ok(st(c, FC) === 'today', 'one problem that takes work finishes it');
    ok(can.every((id) => vw(P.init(), id).needWorked === (mixedNoName.includes(id) ? 1 : 0)), 'no other skill asks for it');
  }

  // ---- item 2: the chances, worked out on the real questions
  // Each question's chance for a student who picks by chance: 1 of its choices; one word of two and one reason of three;
  // an association's direction (1 of 2), with its strength asked too 1 of 6.
  const SE = require('../src/engine.js');
  const chanceOf = (p) => {
    const Q = SE.analyzeProblem(p.target || p.text);
    if (p.kind === 'interpret') return 1 / SE.interpretShow(p.target || p.text, 'en').options.length;
    if (p.kind === 'classify') return 1 / 2 / (R.guess.reason ? Q.classify.reasons.length : 1);
    if (p.kind === 'data-association') return Q.data && Q.data.strengthAsked ? 1 / 6 : 1 / 2;
    return 1 / 2;
  };
  // every way the first tries can go, question by question (ps: the chance of each, in the order the page serves them);
  // then the missed ones that may come back, oldest first; back(p): the chance on one that came back
  const finishChance = (ps, W, most, back) => {
    const met = (h) => { const l = h.slice(-W.window), n = l.filter(Boolean).length; return n >= W.need && l.length - n <= W.misses; };
    const from = (i, h, missed) => {
      if (met(h)) return 1;
      if (i < ps.length) return ps[i] * from(i + 1, h.concat(true), missed) + (1 - ps[i]) * from(i + 1, h.concat(false), missed.concat(ps[i]));
      const k = i - ps.length;
      if (k >= Math.min(most, missed.length)) return 0;
      const q = back(missed[k]);
      return q * from(i + 1, h.concat(true), missed) + (q < 1 ? (1 - q) * from(i + 1, h.concat(false), missed) : 0);
    };
    return from(0, [], []);
  };
  const guessSkills = can.filter((id) => allGuess(id));
  ok(IN_SK.every((id) => guessSkills.includes(id)) && guessSkills.length === 16, `the skills whose every counting problem a guess can answer: the ${IN_SK.length} of meaning questions and ${guessSkills.length - IN_SK.length} more (${guessSkills.filter((id) => !IN_SK.includes(id))})`);
  // stat-scatter-association asks for one direction of two: no rule over its nine questions keeps a guesser under 5%
  // and lets a student through, so it is listed here, in the PR and in docs/decisions-made-for-you.md. It also needs a
  // named step, which a guess does not give.
  const LISTED = ['stat-scatter-association'];
  const pct = (n) => (100 * n).toFixed(1).padStart(5) + '%';
  const rows = guessSkills.map((id) => {
    const list = P.skillOrder(cat, id, probById).filter((k) => !cat.byId[id].warm[k]).map((k) => probById[k]), ps = list.map(chanceOf);
    const W = IN_SK.includes(id) ? { need: I.firstTryRight, window: I.window, misses: I.misses } : { need: R.done.problems, window: R.done.problems + I.wordMisses, misses: I.wordMisses };
    return { id, n: ps.length, ps, W, guess: finishChance(ps, W, I.comeBack.most, (q) => q), memory: finishChance(ps, W, I.comeBack.most, () => 1), student: finishChance(ps.map(() => 0.8), W, I.comeBack.most, () => 0.8) };
  });
  console.log('The chance to finish a skill whose problems a guess can answer (by enumeration, on the real questions):');
  console.log('  skill                          questions  chance of one guess  rule             guesses all  guesses, remembers  right 80%');
  rows.forEach((r) => console.log(`  ${r.id.padEnd(32)}${String(r.n).padStart(5)}    ${[...new Set(r.ps.map((q) => '1 of ' + Math.round(1 / q)))].join(' or ').padEnd(19)}  ${(r.W.need + ' of the last ' + r.W.window).padEnd(15)}  ${pct(r.guess).padStart(9)}  ${pct(r.memory).padStart(16)}  ${pct(r.student).padStart(11)}${LISTED.includes(r.id) ? '   (listed: also needs a named step)' : ''}`));
  rows.forEach((r) => {
    ok(r.student >= 0.85, `${r.id}: a student who is right 80% of the time finishes it at least 85% of the time (${pct(r.student)})`);
    if (LISTED.includes(r.id)) { ok(r.guess >= 0.05 && offersNaming(r.id), `${r.id}: listed because no rule fits, and it asks for a named step too (${pct(r.guess)})`); return; }
    ok(r.guess < 0.05, `${r.id}: a student who guesses every pick finishes it under 5% of the time (${pct(r.guess)})`);
    if (IN_SK.includes(r.id)) ok(r.memory < 0.05, `${r.id}: also one who remembers every answer they saw (${pct(r.memory)})`);
  });
  // no smaller number of right answers fits the meaning questions while a missed one may come back
  {
    const ps = rows.find((r) => r.id === IQ).ps, fits = [];
    for (let need = 2; need <= 5; need++) for (let misses = 0; misses <= 3; misses++) {
      const W = { need, window: need + misses, misses };
      if (finishChance(ps, W, 1, (q) => q) < 0.05 && finishChance(ps, W, 1, () => 1) < 0.05 && finishChance(ps.map(() => 0.8), W, 1, () => 0.8) >= 0.85) fits.push(need + ' of ' + W.window);
    }
    ok(fits.join() === '5 of 6,5 of 7' && I.firstTryRight + ' of ' + I.window === '5 of 7', `the rules with up to 5 right answers that meet all three (${fits}); the kinder one is in the config`);
  }

  // ---- the same guesser through the real rules: every event as the page sends it, on the real bank, a fixed seed. The
  // share that finishes must be the one worked out above, so the rule in the code is the rule in the table
  {
    let seed = 2026;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const quiet = (state, ev) => P.step(catG, state, Object.assign({ today: DAY }, ev));
    let catG = null;   // the skill and one more, with nothing under them (a small map keeps this quick)
    const mapFor = (id) => { catG = P.catalog(skills.filter((q) => q.id === id || q.id === B).map((q) => Object.assign({}, q, { prerequisites: [] })), D.problems, []); };
    const visit = (id, chance) => {
      let state = P.init(), n = 0;
      const between = () => { for (let i = 0; i < 2; i++) state = quiet(state, { type: 'attempt', key: 'b' + n++, skills: [B] }); };
      const ask = (k, back) => {
        const p = probById[k], hit = rnd() < chance(p), more = p.kind === 'interpret' ? (f) => ({ interpret: { firstTry: f, words: true } }) : () => ({});
        between();
        state = quiet(state, { type: 'attempt', key: k, skills: p.skills });
        if (!hit) state = quiet(state, { type: 'flagged', key: k, skills: p.skills, guess: true, back });
        state = quiet(state, Object.assign({ type: 'solved', key: k, skills: p.skills, help: [], mixed: true, guess: { firstTry: hit, back } }, more(hit)));
        if (offersNaming(id)) state = quiet(state, { type: 'explained', skills: p.skills, named: true });
      };
      P.skillOrder(catG, id, probById).filter((k) => !catG.byId[id].warm[k]).forEach((k) => { if (!P.isDone(P.status(catG, state, id, DAY)) && GUESS_KINDS.includes(probById[k].kind)) ask(k, false); });
      for (let i = 0; i < 6 && !P.isDone(P.status(catG, state, id, DAY)); i++) { const G = P.guessable(catG, state, id); if (G && G.back.length) ask(G.back[0], true); else between(); }
      return P.isDone(P.status(catG, state, id, DAY));   // (done today is done: step C2)
    };
    const RUNS = 200;
    let all = 0, of = 0;
    rows.forEach((r) => {
      let g = 0, s8 = 0;
      mapFor(r.id);
      for (let i = 0; i < RUNS; i++) { if (visit(r.id, chanceOf)) g++; if (visit(r.id, () => 0.8)) s8++; }
      const near = (got, want) => Math.abs(got / RUNS - want) <= 4 * Math.sqrt(want * (1 - want) / RUNS) + 0.005;
      if (!LISTED.includes(r.id)) { all += g; of += RUNS; }
      ok(near(g, r.guess) && near(s8, r.student), `${r.id}: ${RUNS} visits through the real rules agree with the table (guessing ${pct(g / RUNS)} for ${pct(r.guess)}, right 80% ${pct(s8 / RUNS)} for ${pct(r.student)})`);
    });
    ok(all / of < 0.05, `a student who guesses every pick, ${of} visits through the real rules: under 5% finish the skill (${pct(all / of)})`);
    console.log(`  through the real rules, ${of} visits by a student who guesses every pick: ${pct(all / of).trim()} finish the skill`);
    // the two skills with problems of both kinds and no naming: a guesser who only picks never finishes them
    mixedNoName.forEach((id) => { let g = 0; mapFor(id); for (let i = 0; i < 50; i++) if (visit(id, () => 1)) g++; ok(g === 0, `${id}: right on every pick and nothing worked out never finishes it`); });
  }
}

// ------------------------------------------------------------------ 4c2. a later day (step C2, item 5; the switch: item 6)
// A skill that meets the rule in one visit is "done today": done (it opens what is above it, pays its XP once, never goes
// back), and one more solve with no help on a later day finishes it for good.
{
  const R = CFG.progress, A = 'found-integer-add-sub', UP = 'found-one-step-equation', T1 = '2026-10-26', T2 = '2026-10-27', T9 = '2026-11-20';
  ok(R.done.laterDay === true, 'item 6: progress.done.laterDay is true in the config');
  const go = (state, ev, today, opts) => { const before = JSON.stringify(state), next = P.step(cat, state, Object.assign({ today }, ev), plain(opts)); ok(JSON.stringify(state) === before, `4c2: step(${ev.type}) changed the record it was given`); return next; };
  const sat = (state, id, today, opts) => { ['p1', 'p2', 'p3'].forEach((k) => { state = go(state, { type: 'solved', key: id + k, skills: [id], help: [] }, today, opts); }); return go(state, { type: 'explained', skills: [id], named: true }, today, opts); };
  const day = (state, id, today, opts) => P.status(cat, state, id, today, plain(opts)), one = (key, help) => ({ type: 'solved', key, skills: [A], help: help || [] });
  const d1 = sat(P.init(), A, T1), v1 = P.view(cat, d1, A, T1);
  ok(day(d1, A, T1) === 'today' && v1.again && !v1.againNow && v1.doneOn === T1 && d1.skills[A].done, 'done today: done, with one more solve to come on a later day');
  ok(['done', 'today', 'refresh'].every(P.isDone) && !['open', 'working', 'locked', 'soon', null, undefined].some(P.isDone), 'isDone(): the three statuses of a done skill, and no other');
  // the skills above it open the same day
  const under = cat.byId[UP].prerequisites, deep = (state, id) => sat(cat.byId[id].prerequisites.filter((p) => !P.isDone(day(state, p, T1))).reduce(deep, state), id, T1), up = under.reduce(deep, P.init());
  ok(under.length > 0 && under.every((id) => day(up, id, T1) === 'today') && day(P.init(), UP, T1) === 'locked' && day(up, UP, T1) === 'open', `done today opens the skills above it (${under.join(', ')} open ${UP})`);
  // the same day nothing more is asked, and nothing more counts as the later day
  ok(day(go(d1, one('p9'), T1), A, T1) === 'today' && day(go(d1, { type: 'reviewed', id: A, ok: true }, T1), A, T1) === 'today' && day(go(d1, one('p9'), '2026-10-20'), A, T1) === 'today', 'another solve or a review question the same day (or a day before it) is not the later day');
  ok(day(go(d1, one('p9'), null), A, T1) === 'today', 'a solve with no date is not one either');
  // the next day: ready, then each path
  ok(day(d1, A, T2) === 'refresh' && P.view(cat, d1, A, T2).againNow && day(d1, A, T9) === 'refresh', 'from the next day on it is ready to be solved once more, however long it takes');
  ok(day(go(d1, one('p9'), T2), A, T2) === 'done' && day(go(d1, one('Ap1'), T2), A, T2) === 'done', 'a solve with no help on a later day finishes it for good, a problem solved before too');
  ok(day(go(d1, one('p9', [{ kind: 'hint-1', asked: true }]), T2), A, T2) === 'refresh' && day(go(d1, Object.assign(one('p9'), { answerOnly: true }), T2), A, T2) === 'refresh', 'with help, or the answer alone, it does not, and nothing goes back');
  ok(day(go(d1, { type: 'reviewed', id: A, ok: true }, T2), A, T2) === 'done', 'a right answer in the "Quick review" on a later day counts as that solve');
  const miss1 = go(d1, { type: 'reviewed', id: A, ok: false }, T2);
  ok(day(miss1, A, T2) === 'refresh' && miss1.skills[A].done && day(go(miss1, one('p9'), T2), A, T2) === 'done', 'a review question missed: still done, and the next solve with no help finishes it');
  const stepUse = go(d1, { type: 'solved', key: 'q1', skills: ['found-term-meaning'], used: [A], help: [] }, T2);
  ok(day(stepUse, A, T2) === 'done', 'a problem of another skill that used it in a step counts too (credit "used")');
  // after it: the usual refresh, and never "done today" again
  const good = go(d1, one('p9'), T2);
  ok(!('again' in good.skills[A]) && !P.view(cat, good, A, T2).again && day(good, A, '2026-11-09') === 'done' && day(good, A, '2026-11-10') === 'refresh', 'done for good: the refresh glow comes back 14 days after it, as before');
  ok(day(go(go(good, { type: 'stumble', id: A }, T9), one('p8'), T9), A, T9) === 'done', 'a slip after that glows, and a solve clears it: done, not "done today"');
  // a slip the same day
  const slip = go(d1, { type: 'stumble', id: A }, T1);
  ok(day(slip, A, T1) === 'refresh' && slip.skills[A].done && day(go(slip, one('p9'), T1), A, T1) === 'today', 'a slip the same day: still done, ready for a refresh; a solve brings back done today');
  // the check-up, the unlock check and the tutor: no later day
  ['diagnostic', 'unlock', 'tutor'].forEach((source) => { const m = go(P.init(), { type: 'mark-done', id: A, source }, T1); ok(day(m, A, T1) === 'done' && !P.view(cat, m, A, T1).again && P.snapshot(cat, m).again.length === 0, `marked done by the ${source}: done, no later day asked for`); });
  ok(day(go(d1, { type: 'mark-done', id: A, source: 'diagnostic' }, T1), A, T1) === 'today' && day(go(d1, { type: 'mark-done', id: A, source: 'diagnostic' }, T2), A, T2) === 'done', 'a skill done today and marked by a check the same day waits still; on a later day the check is enough');
  // the save code's events
  const back = (again, on, today, first) => go(first || P.init(), { type: 'restore', id: A, doneOn: on, freshOn: on, again }, today);
  ok(day(back(true, T1, T1), A, T1) === 'today' && day(back(true, T1, T2), A, T2) === 'refresh' && day(back(false, T1, T2), A, T2) === 'done' && day(back(undefined, T1, T2), A, T2) === 'done', 'from a save code: done today the same day, ready the next day; a skill done for good, or from an older code, is done');
  ok(day(go(back(true, T1, T2), one('p9'), T2), A, T2) === 'done', 'and one solve with no help finishes it');
  ok(day(back(true, T1, T2, go(P.init(), one('p9'), T2)), A, T2) === 'done', 'the code typed after the solve: that solve was the later day\'s one');
  ok(day(back(true, T1, T1, go(P.init(), one('p9'), T1)), A, T1) === 'today', 'but not when both were the same day');
  ok(day(back(true, T1, T2, sat(P.init(), A, T2)), A, T2) === 'done' && day(back(false, T1, T1, d1), A, T1) === 'done' && day(back(true, T1, T1, d1), A, T1) === 'today', 'done again this visit and done on an earlier day in the code, or done for good in the code: done for good');
  ok(day(back(true, T9, T2, good), A, T2) === 'done', 'a code never takes "done for good" back');
  // two of her own codes in one visit (a code only says "done on its day" or "done before it", so two days in two codes
  // are one finish, not two): whichever is typed first, the skill still waits for its solve on a later day
  const both = (first, second) => back(true, second, T9, back(true, first, T9)), bothOrders = [both(T1, T2), both(T2, T1)];
  ok(bothOrders.every((s) => day(s, A, T9) === 'refresh' && P.view(cat, s, A, T9).again && P.snapshot(cat, s).fresh[A] !== undefined && day(go(s, one('p9'), T9), A, T9) === 'done'), 'two codes, the newer or the older one first: ready for a refresh both ways, and one solve finishes it');
  ok(both(T2, T1).skills[A].doneOn === T1 && both(T1, T2).skills[A].doneOn === T1, '... with the earlier day kept as the day it was done');
  ok(day(back(true, T1, T2, sat(back(false, T1, T1, null), A, T2)), A, T2) === 'done', '... and a code never holds back a skill that is done for good in the visit');
  // what the save code gets
  const snap = P.snapshot(cat, go(d1, { type: 'mark-done', id: 'found-gcf', source: 'diagnostic' }, T1));
  ok(JSON.stringify(snap) === JSON.stringify({ done: cat.ids.filter((id) => id === A || id === 'found-gcf'), fresh: snap.fresh, again: [A] }) && snap.fresh[A] === T1, 'snapshot(): the done skills, their days, and which need one more solve');
  const later1 = go(d1, one('p9', [{ kind: 'hint-1', asked: true }]), T2);
  ok(P.snapshot(cat, later1).fresh[A] === T1, 'the day in it is the day it was done');
  // the teacher's card: "solved today" goes on "recheck on paper another day" as before
  ok(P.handoff(cat, d1, { units: {} }, { today: T1 }).recheck.map((x) => x.id || x).join() === P.handoff(cat, d1, { units: {} }, plain({ today: T1, config: { done: { laterDay: false } } })).recheck.map((x) => x.id || x).join(), 'the hand-off card\'s recheck list is the one it was');

  // ---- the switch the other way: the record the code before step C2 made. The fingerprint was taken by running these
  // same 4,000 events through src/progress.js as it was before the step (commit e1f267a), on a small map of its own
  const switchLog = (PG, config) => {
    const mini = [['r1', []], ['r2', []], ['r3', ['r1']], ['linf-interpret', []], ['w1', []], ['w2', ['w1']], ['mix', ['r2']], ['g1', ['r3']]].map(([id, prerequisites]) => ({ id, unit: 'u', prerequisites }));
    const kindFor = { 'linf-interpret': ['interpret'], w1: ['classify'], w2: ['classify', 'data-association'], mix: ['graph-compare', 'statement'], g1: ['graph', 'graph-choose'] }, guess = ['classify', 'data-association', 'interpret', 'graph-compare', 'graph-choose'];
    const probs = [];
    mini.forEach((m) => { for (let i = 0; i < 6; i++) { const ks = kindFor[m.id] || ['statement']; probs.push({ id: m.id + '-' + i, skills: i === 5 ? [m.id, 'r1'] : [m.id], kind: ks[i % ks.length], warmOnly: i === 4 ? true : undefined }); } });
    const catM = PG.catalog(mini, probs, ['r1']), opts = { config };
    let seed = 151, m = PG.init(), log = '';
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, pick = (list) => list[Math.floor(rnd() * list.length)];
    const canon = (o) => JSON.stringify(o, (k, val) => (val && typeof val === 'object' && !Array.isArray(val) ? Object.keys(val).sort().reduce((q, kk) => { if (kk !== 'again' && kk !== 'againNow') q[kk] = val[kk]; return q; }, {}) : val));
    const date = (n) => new Date(Date.UTC(2026, 9, 1 + n)).toISOString().slice(0, 10);
    for (let i = 0; i < 4000; i++) {
      const p = pick(probs), id = p.skills[0], key = p.id, r = rnd(), help = rnd() < 0.2 ? [{ kind: pick(['hint-1', 'hint-5', 'example', 'next-4', 'partial']), asked: rnd() < 0.7 }] : [], isG = guess.includes(p.kind);
      const g = isG ? { guess: { firstTry: rnd() < 0.8 } } : {}, q = p.kind === 'interpret' ? { interpret: { firstTry: rnd() < 0.8, words: rnd() < 0.9 } } : {}, today = date(Math.floor(i / 9) % 60), on = date(Math.floor(rnd() * 60));
      const ev = r < 0.42 ? Object.assign({ type: 'solved', key, skills: p.skills, used: rnd() < 0.3 ? [pick(mini).id] : [], help, mixed: rnd() < 0.25, firstMove: pick(['combine', 'distribute', 'other', null]), answerOnly: rnd() < 0.1, warmOnly: p.warmOnly }, g, q)
        : r < 0.46 ? { type: 'work-shown', key, skills: p.skills, help: [] } : r < 0.56 ? { type: 'attempt', key, skills: p.skills, warmOnly: p.warmOnly } : r < 0.62 ? { type: 'flagged', key, skills: p.skills, guess: isG }
          : r < 0.72 ? { type: 'explained', skills: p.skills, named: true } : r < 0.76 ? { type: 'help', key, skills: p.skills, kind: pick(['hint-1', 'hint-5', 'example']), asked: rnd() < 0.6 }
            : r < 0.8 ? { type: 'named', id, result: pick(['match', 'close', 'different']), scope: 'step', key, step: 1 + Math.floor(rnd() * 3), picked: 'r1', move: 'distribute', seen: id } : r < 0.83 ? { type: 'used', key, used: [pick(mini).id], help, firstMove: 'other' }
              : r < 0.87 ? { type: 'stumble', id } : r < 0.92 ? { type: 'reviewed', id, ok: rnd() < 0.7 } : r < 0.95 ? { type: 'restore', id, doneOn: on, freshOn: on, again: rnd() < 0.5 }
                : r < 0.96 ? { type: 'mark-done', id, source: pick(['diagnostic', 'unlock', 'tutor']) } : r < 0.985 ? { type: 'unlock', id } : { type: 'relock', id };
      m = PG.step(catM, m, Object.assign({ today }, ev), opts);
      if (i % 20 === 0) log += canon(m) + catM.ids.map((k) => PG.status(catM, m, k, today, opts) + canon(PG.view(catM, m, k, today, opts))).join() + canon(PG.handoff(catM, m, {}, { today, config })) + canon(PG.snapshot(catM, m, opts)) + canon(PG.tutor(catM, m, today, opts));
      if (i % 200 === 199) m = PG.init();
    }
    return log;
  };
  // (switchLog ends)
  const off = switchLog(P, { done: { laterDay: false } }), on = switchLog(P, {}), print = crypto.createHash('sha256').update(off).digest('hex').slice(0, 16);
  ok(print === BEFORE_C2, `progress.done.laterDay false gives the record, the statuses, the views, the hand-off card and the save code's list the older code gave, event for event (${print})`);
  ok(/"done":true/.test(off) && /refresh/.test(off) && !/today\{/.test(off) && /today\{/.test(on), 'and those events finished skills; "done today" shows only with the switch on');
  // both switches of the step (progress.answerOnlyCounts, C1; done.laterDay, C2): three right answers with no work finish a
  // skill, done for good, as before the step
  const BOTH = { config: { answerOnlyCounts: true, done: { laterDay: false } } };
  let ao = P.init();
  ['b1', 'b2', 'b3'].forEach((k) => { ao = go(ao, Object.assign(one(k), { answerOnly: true }), T1, BOTH); });
  ao = go(ao, { type: 'explained', skills: [A], named: true }, T1, BOTH);
  ok(day(ao, A, T1, BOTH) === 'done' && P.snapshot(cat, ao, plain(BOTH)).again.length === 0, 'both switches the other way: the answers alone finish a skill, done the same day');
}

// ------------------------------------------------------------------ 4z. one-word classifications (extension 7)
// a reason picked in the "Why?" box that does not fit, before the one that does, is not help: like a flagged line the
// student fixes alone, the student finds the right reason alone (the done rule's help list in src/tree-config.js has no
// such kind, and the page sends no help event for it); only real help (a hint) makes a classification a solve with help
{
  ok(P.config.done.help.indexOf('reason') < 0, "the done rule does not count a reason that did not fit first as help (no kind 'reason')");
  let c = solve(P.init(), [ONE], 'cl-1', [{ kind: 'reason', asked: true }]);
  ok(P.view(cat, c, ONE, DAY).clean === 1 && P.view(cat, c, ONE, DAY).helped === 0, 'a classification solved after a reason that did not fit still counts as solved alone, even if an old page logged it');
  c = solve(c, [ONE], 'cl-2', [{ kind: 'hint-1', asked: true }]);
  ok(P.view(cat, c, ONE, DAY).clean === 1 && P.view(cat, c, ONE, DAY).helped === 1 && st(c, ONE) !== 'locked', 'one solved after a hint is a solve with help (nothing taken away)');
}

// ------------------------------------------------------------------ 4r. a review question (six improvements, Part 2, item 4)
// { type: 'reviewed', id, ok, today } from src/review.js, on a done skill only. Right: fresh today, "ready for a refresh"
// cleared. Not right: "ready for a refresh". Done never goes back and nothing else changes: it is not a solve.
{
  const SCODE = require('../src/savecode.js');
  const A = 'found-integer-add-sub', B = 'found-integer-mult-div', C = 'found-distribute', OLD = '2026-10-01', WEEK = '2026-10-19';
  const others = (r) => JSON.stringify(Object.assign({}, r, { freshOn: null, stale: null }));
  let base = P.init();
  base = send(base, { type: 'restore', id: A, doneOn: OLD, freshOn: OLD });
  base = send(base, { type: 'restore', id: B, doneOn: WEEK, freshOn: WEEK });
  base = send(base, { type: 'restore', id: C, doneOn: OLD, freshOn: OLD });
  ok(st(base, A) === 'refresh' && st(base, B) === 'done', 'from a code: a skill 25 days old is ready for a refresh, one a week old is done');
  // right: fresh today
  let r1 = send(base, { type: 'reviewed', id: A, ok: true });
  ok(r1.skills[A].freshOn === DAY && r1.skills[A].stale === false && st(r1, A) === 'done', 'reviewed and still got it: fresh today, the refresh glow is gone');
  ok(r1.skills[A].done && r1.skills[A].doneOn === OLD && r1.skills[A].source === 'code' && others(r1.skills[A]) === others(base.skills[A]), 'nothing else in its record moves: not a solve, no help, no attempt, the day it was done stays');
  ok(JSON.stringify(Object.assign({}, r1, { skills: null })) === JSON.stringify(Object.assign({}, base, { skills: null })) && JSON.stringify(r1.skills[B]) === JSON.stringify(base.skills[B]) && JSON.stringify(r1.skills[C]) === JSON.stringify(base.skills[C]) && Object.keys(r1.skills).length === 3, 'no other skill and nothing else in the record moves');
  ok(P.view(cat, r1, A, DAY).clean === 0 && P.view(cat, r1, A, DAY).helped === 0 && P.view(cat, r1, A, DAY).attempts === 0, 'a review answer is no clean solve, no solve with help and no attempt');
  // not right: ready for a refresh, as fresh as before, still done
  let r2 = send(base, { type: 'reviewed', id: B, ok: false });
  ok(r2.skills[B].stale === true && r2.skills[B].freshOn === WEEK && r2.skills[B].done && st(r2, B) === 'refresh', 'reviewed and not yet: ready for a refresh, the date it was last fresh stays, done stays');
  ok(others(r2.skills[B]) === others(base.skills[B]) && JSON.stringify(r2.skills[A]) === JSON.stringify(base.skills[A]), 'again nothing else moves');
  ok(send(base, { type: 'reviewed', id: B }).skills[B].stale === true && send(base, { type: 'reviewed', id: B, ok: null }).skills[B].stale === true && send(base, { type: 'reviewed', id: B, ok: 'yes' }).skills[B].stale === true, 'only ok: true counts as right');
  // right clears a "ready for a refresh" from a slip or from an earlier review; a solve with no help does too, as before
  let r3 = send(send(base, { type: 'stumble', id: B }), { type: 'reviewed', id: B, ok: true });
  ok(r3.skills[B].stale === false && r3.skills[B].freshOn === DAY && st(r3, B) === 'done', 'still got it clears a "ready for a refresh" from a slip');
  let r4 = send(r2, { type: 'reviewed', id: B, ok: true });
  ok(r4.skills[B].stale === false && r4.skills[B].freshOn === DAY, 'and one from an earlier review');
  let r5 = solve(r2, [B], 'rv-solve');
  ok(r5.skills[B].stale === false && r5.skills[B].freshOn === DAY && r5.skills[B].done, 'after a review that was not yet, a solve with no help refreshes the skill (the existing rule)');
  // the date only moves forward; with no date the glow is cleared and the date stays
  let r6 = send(r1, { type: 'reviewed', id: A, ok: true, today: '2026-10-20' });
  ok(r6.skills[A].freshOn === DAY, 'an older date never makes a skill less fresh');
  let r7 = send(send(base, { type: 'stumble', id: B }), { type: 'reviewed', id: B, ok: true, today: null });
  ok(r7.skills[B].stale === false && r7.skills[B].freshOn === WEEK, 'right with no date: the glow is cleared, the date stays');
  // only on a done skill: one not done, one never touched, an unknown id
  let nd = solve(P.init(), [ONE], 'rv-1');
  const ndBefore = JSON.stringify(nd);
  ok(JSON.stringify(send(nd, { type: 'reviewed', id: ONE, ok: true })) === ndBefore && JSON.stringify(send(nd, { type: 'reviewed', id: ONE, ok: false })) === ndBefore, 'a review of a skill that is not done changes nothing');
  ok(JSON.stringify(send(P.init(), { type: 'reviewed', id: A, ok: false })) === JSON.stringify(P.init()) && JSON.stringify(send(P.init(), { type: 'reviewed', id: 'no-such-skill', ok: true })) === JSON.stringify(P.init()), 'a skill never touched, or an unknown id: no record is made');
  // done never goes back, whatever the reviews say; and a skill done by practice is reviewed the same way
  let many = base;
  for (let i = 0; i < 6; i++) many = send(many, { type: 'reviewed', id: A, ok: i % 2 === 0 });
  ok(many.skills[A].done && many.skills[A].doneOn === OLD && many.skills[A].stale === true && many.skills[A].freshOn === DAY && st(many, A) === 'refresh', 'six reviews, right and not: still done; the last one (not yet) leaves it ready for a refresh');
  let byPractice = finish(P.init(), ONE, 'rv-p');
  ok(st(byPractice, ONE) === 'today', 'a skill done by practice (done today: step C2)');
  byPractice = send(byPractice, { type: 'reviewed', id: ONE, ok: false, today: '2026-10-27' });
  ok(st(byPractice, ONE, '2026-10-27') === 'refresh' && byPractice.skills[ONE].clean.length === CFG.progress.done.problems && byPractice.skills[ONE].source === 'practice', 'reviewed not yet the next day: ready for a refresh, its solves untouched');
  byPractice = send(byPractice, { type: 'reviewed', id: ONE, ok: true, today: '2026-10-28' });
  ok(st(byPractice, ONE, '2026-10-28') === 'done' && byPractice.skills[ONE].freshOn === '2026-10-28' && byPractice.skills[ONE].doneOn === DAY, 'then still got it: done and fresh that day (and, since step C2, done for good: a review question is the later day\'s solve)');
  // the hand-off card: a review never puts a skill restored from a code on "recheck on paper", and adds no row
  const H = P.handoff(cat, r1, { units: {} }, { today: DAY });
  ok(H.recheck.length === 0 && H.rows.length === 0, 'the hand-off card: a reviewed skill is no row and no paper recheck');
  // the save code round trip: snapshot -> encode -> decode -> restore keeps the new freshness
  let rec = send(send(base, { type: 'reviewed', id: A, ok: true }), { type: 'reviewed', id: B, ok: false });
  const snap = Object.assign({}, P.snapshot(cat, rec), { day: DAY, xp: 12, streak: 1, freezes: 0, abilities: [], solved: 3, quests: 0 });
  ok(snap.fresh[A] === DAY && snap.fresh[B] === WEEK && snap.fresh[C] === OLD && snap.done.length === 3 && !/stale/.test(JSON.stringify(snap)), 'snapshot(): the reviewed skill is fresh today; the code carries no "ready for a refresh" mark');
  const dec = SCODE.decode(SCODE.encode(snap));
  ok(dec.ok && dec.snapshot.day === DAY && dec.snapshot.fresh[A] === DAY && dec.snapshot.fresh[B] === WEEK && dec.snapshot.fresh[C] === '2026-10-12', `the save code carries it by week: today, a week ago, two weeks ago or more (${dec.ok && JSON.stringify(dec.snapshot.fresh)})`);
  let back = P.init();
  dec.snapshot.done.forEach((id) => { back = send(back, { type: 'restore', id, doneOn: dec.snapshot.fresh[id], freshOn: dec.snapshot.fresh[id] }); });
  ok(back.skills[A].done && back.skills[A].freshOn === DAY && st(back, A) === 'done', 'after the round trip the skill reviewed right is done and fresh on the code\'s day');
  ok(back.skills[B].done && back.skills[B].freshOn === WEEK && back.skills[C].done && st(back, C) === 'refresh', 'the one reviewed not yet is still done and as old as before; the old one still glows');
  // without the review the same code would carry the old week for A
  const plainCode = SCODE.decode(SCODE.encode(Object.assign({}, P.snapshot(cat, base), { day: DAY, xp: 12, streak: 1, freezes: 0, abilities: [], solved: 3, quests: 0 })));
  ok(plainCode.ok && plainCode.snapshot.fresh[A] === '2026-10-12', 'without the review, the code would carry two weeks ago for that skill');
}

// ------------------------------------------------------------------ 5. code
['progress.js'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), `${f} is plain ES5`);
  ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), `${f}: no DOM, storage, network or clock`);
});

fails.forEach((f) => console.log('FAIL progress: ' + f));
console.log(`Skill tree progress: ${can.length} skills can be finished now, ${soon.length} coming soon, ${open0.length} open at the start; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
