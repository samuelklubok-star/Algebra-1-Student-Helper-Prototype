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

// ------------------------------------------------------------------ 5. code
['progress.js'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), `${f} is plain ES5`);
  ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), `${f}: no DOM, storage, network or clock`);
});

fails.forEach((f) => console.log('FAIL progress: ' + f));
console.log(`Skill tree progress: ${can.length} skills can be finished now, ${soon.length} coming soon, ${open0.length} open at the start; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
