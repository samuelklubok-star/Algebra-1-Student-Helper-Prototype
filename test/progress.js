/*
 * Checks progress on the skill tree (src/progress.js, T2) in Node.
 * Usage: node test/progress.js
 *
 *  - the catalog: which skills can be finished now and which are "coming soon", and the skills open at the start;
 *    a coming-soon skill never blocks the skills after it;
 *  - the done rule from src/tree-config.js: different problems, no help (help that opened by itself is not help),
 *    the explanation, only on an open skill, a done skill never goes back; config overrides;
 *  - hard locks, the tutor's unlock and undo, "working on it", the refresh glow by date, mark-done;
 *  - a scripted student who finishes every skill that can be finished, in order; random events never break the rules;
 *  - step() never changes the record it is given; the record holds ids, keys, counts and dates only; ES5.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('../src/progress.js');
const CFG = require('../src/tree-config.js');
const D = require('../src/problems.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const cat = P.catalog(skills, D.problems, D.typedSkillIds);
const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
const DAY = '2026-10-26';
const st = (state, id, today) => P.status(cat, state, id, today || DAY);
function send(state, ev, opts) {
  const before = JSON.stringify(state);
  const next = P.step(cat, state, Object.assign({ today: DAY }, ev), opts);
  ok(JSON.stringify(state) === before, `step(${ev.type}) changed the record it was given`);
  return next;
}
const solve = (state, skillsList, key, help, opts) => send(state, { type: 'solved', key, skills: skillsList, help: help || [] }, opts);
const explain = (state, skillsList, words, opts) => send(state, { type: 'explained', skills: skillsList, words: words == null ? 6 : words }, opts);
// finish one skill by the rule: three different problems with no help, then an explanation
function finish(state, id, tag) {
  for (let i = 0; i < CFG.progress.done.problems; i++) state = solve(state, [id], (tag || id) + ':' + i);
  return explain(state, [id]);
}

// ------------------------------------------------------------------ 1. the catalog
const can = cat.ids.filter((id) => cat.byId[id].canFinish), soon = cat.ids.filter((id) => !cat.byId[id].canFinish);
ok(can.length + soon.length === skills.length && cat.ids.length === skills.length, 'every skill in the catalog');
// section 5's generated pool gives every foundations and linear-equations skill the engine can check its problems
ok(can.length === 92 && soon.length === 49, `92 skills can be finished now, 49 are coming soon (${can.length}, ${soon.length}; 56 and 85 before part 2)`);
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
ok(st(s, ONE) !== 'done', 'three problems but no explanation: not done');
s = explain(s, [ONE], 2);
ok(st(s, ONE) !== 'done' && !P.view(cat, s, ONE, DAY).explained, 'an explanation of 2 words does not count');
s = explain(s, [ONE], 3);
ok(st(s, ONE) === 'done' && P.view(cat, s, ONE, DAY).doneOn === DAY && P.view(cat, s, ONE, DAY).source === 'practice', 'three problems and an explanation: done today, by practice');
// a done skill never goes back
let s2 = s;
s2 = solve(s2, [ONE], 'e', [{ kind: 'hint-3', asked: true }]);
s2 = send(s2, { type: 'flagged', key: 'e', skills: [ONE] });
s2 = send(s2, { type: 'relock', id: ONE });
ok(st(s2, ONE) === 'done', 'help, flagged lines and a relock never undo a done skill');
// explanation first, then problems
let s3 = explain(s0, [ONE]);
for (const k of ['x', 'y', 'z']) s3 = solve(s3, [ONE], k);
ok(st(s3, ONE) === 'done', 'the explanation can come before the problems');
// help kinds from the config, each one
CFG.progress.done.help.forEach((kind) => {
  const r = solve(s0, [ONE], 'k', [{ kind, asked: true }]);
  ok(P.view(cat, r, ONE, DAY).clean === 0 && P.view(cat, r, ONE, DAY).helped === 1, `help "${kind}" asked for: not clean`);
});
ok(P.view(cat, solve(s0, [ONE], 'k', [{ kind: 'flagged', asked: true }]), ONE, DAY).clean === 1, 'a flagged line fixed alone is not help');
// config overrides
const easy = { config: { done: { problems: 1, explanation: { need: false } } } };
ok(st(solve(s0, [ONE], 'q', [], easy), ONE) === 'done', 'config: one problem and no explanation');
ok(P.view(cat, solve(s0, [ONE], 'q', [{ kind: 'hint-1', asked: false }], { config: { done: { autoHelpCounts: true } } }), ONE, DAY).helped === 1, 'config: help that opened by itself can count');
const mainOnly = solve(s0, ['found-distribute', ONE], 'm', [], { config: { done: { credit: 'main' } } });
ok(P.view(cat, mainOnly, 'found-distribute', DAY).clean === 1 && P.view(cat, mainOnly, ONE, DAY).clean === 0, 'config credit "main": only the first skill counts');
const allCredit = solve(s0, ['found-distribute', ONE], 'm');
ok(P.view(cat, allCredit, 'found-distribute', DAY).clean === 1 && P.view(cat, allCredit, ONE, DAY).clean === 1, 'credit "all": every skill the problem lists counts');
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
const finishDeep = (state, id) => { cat.byId[id].prerequisites.filter((p) => cat.byId[p].canFinish && st(state, p) !== 'done').forEach((p) => { state = finishDeep(state, p); }); return finish(state, id); };
NEEDS.forEach((id) => { sl = finishDeep(sl, id); });
ok(st(sl, 'found-one-step-equation') === 'done' && st(sl, LOCKED) === 'done', 'when what it needs is done, the locked skill opens and is done at once (it already met the rule)');
let su = send(s0, { type: 'unlock', id: LOCKED });
ok(st(su, LOCKED) === 'open' && P.view(cat, su, LOCKED, DAY).unlocked, 'the tutor unlocks a locked skill');
su = finish(su, LOCKED);
ok(st(su, LOCKED) === 'done', 'an unlocked skill can be done');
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
ok(st(s, ONE, later(days - 1)) === 'done' && st(s, ONE, later(days)) === 'refresh', `ready for a refresh ${days} days after it was done`);
let sf = send(s, { type: 'solved', key: 'later', skills: [ONE], help: [], today: later(days) });
ok(st(sf, ONE, later(days)) === 'done' && st(sf, ONE, later(2 * days)) === 'refresh', 'a problem solved with no help keeps it fresh for another stretch');
ok(st(send(s, { type: 'solved', key: 'later', skills: [ONE], help: [{ kind: 'hint-2', asked: true }], today: later(days) }), ONE, later(days)) === 'refresh', 'with help it stays ready for a refresh');
ok(st(s, ONE) === 'done', 'no date given: never a refresh');
let sm = send(s0, { type: 'mark-done', id: LOCKED, source: 'diagnostic' });
ok(st(sm, LOCKED) === 'done' && P.view(cat, sm, LOCKED, DAY).source === 'diagnostic', 'mark-done (for the diagnostic and the save code)');
ok(st(sm, 'lin-combine-first') === 'locked' || st(sm, 'lin-combine-first') === 'open', 'skills after a marked one follow the usual locks');
// the tutor's summary
const T = P.tutor(cat, send(send(solve(s0, [TWO], 'p', [{ kind: 'hint-3', asked: true }]), { type: 'flagged', key: 'f', skills: [ONE] }), { type: 'unlock', id: LOCKED }), DAY);
ok(T.gaps.map((g) => g.id).sort().join() === [ONE, TWO].sort().join() && T.unlocked.join() === LOCKED && T.done.length === 0, `tutor: gaps by help needed, unlocks (${JSON.stringify(T)})`);

// ------------------------------------------------------------------ 4. a student who finishes everything, in order
let all = s0, order = [], guard = 0;
while (guard++ < 500) {
  const next = cat.ids.find((id) => st(all, id) === 'open');
  if (!next) break;
  all = finish(all, next, 'all-' + next);
  order.push(next);
}
ok(order.length === 92 && can.every((id) => st(all, id) === 'done'), `every skill that can be finished gets done, each when it opens (${order.length}; 56 before part 2)`);
ok(soon.every((id) => st(all, id) === 'soon'), 'coming-soon skills stay coming soon');
order.forEach((id, i) => {
  const before = order.slice(0, i);
  cat.byId[id].prerequisites.forEach((p) => ok(!cat.byId[p].canFinish ? true : before.includes(p), `${id} was done only after ${p}`));
});
// random events never break the rules
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
let sx = P.init(), wasDone = new Set();
const kinds = CFG.progress.done.help;
for (let i = 0; i < 4000; i++) {
  const id = cat.ids[Math.floor(rnd() * cat.ids.length)], r = rnd();
  const ev = r < 0.45 ? { type: 'solved', key: 'k' + Math.floor(rnd() * 6), skills: [id], help: rnd() < 0.3 ? [{ kind: kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.5 }] : [] }
    : r < 0.6 ? { type: 'flagged', key: 'f', skills: [id] } : r < 0.75 ? { type: 'explained', skills: [id], words: Math.floor(rnd() * 6) }
      : r < 0.85 ? { type: 'help', key: 'h', skills: [id], kind: kinds[Math.floor(rnd() * kinds.length)], asked: rnd() < 0.5 }
        : r < 0.93 ? { type: 'unlock', id } : { type: 'relock', id };
  sx = P.step(cat, sx, Object.assign({ today: DAY }, ev));
  if (i % 200 === 0 || i === 3999) {
    cat.ids.forEach((k) => {
      const v = P.view(cat, sx, k, DAY), rec = sx.skills[k];
      if (wasDone.has(k)) ok(v.status === 'done', `fuzz: ${k} stayed done`);
      if (v.status === 'done') {
        wasDone.add(k);
        if (rec.source === 'practice') ok(rec.clean.length >= 3 && rec.explained, `fuzz: ${k} done only by the rule`);
      }
      if (!cat.byId[k].canFinish) ok(v.status === 'soon', `fuzz: ${k} coming soon`);
    });
  }
}
ok(wasDone.size > 0, `fuzz: some skills got done (${wasDone.size})`);
const dump = JSON.stringify(sx);
ok(!/Solve|Simplify|Factor|[=+]/.test(dump), 'the record holds no problem text or work');
const recKeys = new Set();
Object.values(sx.skills).forEach((r) => Object.keys(r).forEach((k) => recKeys.add(k)));
ok([...recKeys].sort().join() === 'clean,doneOn,explained,flagged,freshOn,help,helped,source,unlocked,unlockedBy,done,stale'.split(',').sort().join(), `only these fields per skill (${[...recKeys].sort()})`);

// ------------------------------------------------------------------ 4b. a stumble (small steps, section 1e)
{
  let s = P.init();
  s = send(s, { type: 'stumble', id: ONE });
  ok(st(s, ONE) === 'working', 'a stumble on an open skill marks it "working on it"');
  s = send(s, { type: 'stumble', id: ONE, flagged: true });
  ok(s.skills[ONE].flagged === 1, 'a stumble already counted as a flagged line adds nothing');
  let d = finish(P.init(), ONE);
  ok(st(d, ONE) === 'done', 'a done skill');
  d = send(d, { type: 'stumble', id: ONE });
  ok(st(d, ONE) === 'refresh' && d.skills[ONE].done, 'a stumble on a done skill: it stays done and shows "ready for a refresh"');
  d = solve(d, [ONE], 'again', [{ kind: 'hint-1', asked: true }]);
  ok(st(d, ONE) === 'refresh', 'solving it with help doesn’t clear the glow');
  d = solve(d, [ONE], 'again-2');
  ok(st(d, ONE) === 'done', 'solving it with no help clears the glow');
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
  const gap = { cameUp: { [LIN]: { 'sign-slip': { n: 1, alone: 0, home: FOUND } } } };
  r = rowOf(ho(P.init(), gap), LIN);
  ok(r.flags.join() === 'prerequisite-gap' && r.suggest === HC.moves['prerequisite-gap'], `a sign slip (home: integers) on a linear node: 'prerequisite-gap' and its move (${JSON.stringify(r)})`);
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
  ok(!('stuck' in send(P.init(), { type: 'flagged', key: 'f', skills: [LIN] }).skills[LIN]), 'nothing here sets stuck');
  // recheck: only skills done today
  let d = finish(P.init(), FOUND);
  d = send(d, { type: 'restore', id: 'found-integer-mult-div', doneOn: '2026-10-01', freshOn: '2026-10-01' });
  d = send(d, { type: 'mark-done', id: 'found-distribute', source: 'diagnostic' });
  H = ho(d, {});
  ok(H.recheck.sort().join() === ['found-distribute', FOUND].sort().join(), `recheck lists the skills done today only, however they were done (${H.recheck})`);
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
  ok(hoAll.rows.every((row) => Object.keys(row).sort().join() === 'alone,deepest,flagged,flags,fulls,helped,id,mistakes,suggest' && row.flags.every((f) => codes.has(f)) &&
    typeof row.suggest === 'string' && Object.values(HC.moves).includes(row.suggest) && row.mistakes.every((m) => Object.keys(m).sort().join() === 'alone,id,n' && typeof m.n === 'number')), 'each row: these keys only, flags from the fixed set, a move from the table');
  ok(JSON.stringify(stuckState.skills[LIN].help) === '{}' && JSON.stringify(ho(stuckState, {})) === JSON.stringify(ho(stuckState, {})), 'handoff() is pure and changes nothing');
  ok(typeof P.handoff === 'function' && P.handoffConfig === CFG.handoff, 'exported beside tutor(), with its config');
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
