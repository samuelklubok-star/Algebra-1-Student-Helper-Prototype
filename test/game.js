/*
 * Checks the game layer (src/game.js, T5) in Node.
 * Usage: node test/game.js
 *
 *  - Regents weights: only Algebra I skills, by their first AI- standard, adding up to 100, each category's share the
 *    middle of the NYSED range in src/tree-config.js; "Regents ready" from done skills;
 *  - the path: open skills first, bigger Regents share first, never a done or coming-soon skill;
 *  - XP for each kind; the streak day by day, freeze days used and earned, a lapsed streak; nothing given is changed;
 *  - step D2: `fixed` is not a kind, and a slip fixed alone then solved earns what a clean solve earns (2 + 10);
 *  - abilities by skill, the rocket's parts, the bosses (locked, ready, launched), the quest;
 *  - every boss problem is original (not a practice problem), and the engine finishes it with a worked answer;
 *  - every ability and launch has a bit in the save code;
 *  - class pacing (ideas step 5): pace() on four records and every unit ('unit', 'route', 'none'), the nearest first,
 *    the session's target and the quest from the paced path;
 *  - "Next on your path" beside "You are here" (step R7): nextUp() on hand cases and every open skill of four records;
 *  - ES5, no DOM, storage, network or clock.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const GM = require('../src/game.js');
const P = require('../src/progress.js');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const C = require('../src/savecode.js');
const CFG = require('../src/tree-config.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const cat = P.catalog(skills, D.problems, D.typedSkillIds);
const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
const DAY = '2026-10-26';
const plus = (n) => C.dayStr(C.dayNum(DAY) + n);

// ------------------------------------------------------------------ 1. Regents weights
const w = GM.weights(skills);
const total = Object.values(w).reduce((a, b) => a + b, 0);
ok(Math.abs(total - 100) < 1e-9, `weights add up to 100 (${total})`);
Object.keys(w).forEach((id) => ok(byId[id].unit !== 'foundations' && !/\[enrichment\]/.test(byId[id].name), `${id}: an Algebra I skill`));
ok(skills.filter((s) => s.unit !== 'foundations' && !/\[enrichment\]/.test(s.name)).every((s) => w[s.id] > 0), 'every Algebra I skill has a share');
const cats = CFG.game.regents.categories, mids = Object.fromEntries(Object.entries(cats).map(([k, r]) => [k, (r[0] + r[1]) / 2]));
const midTotal = Object.values(mids).reduce((a, b) => a + b, 0);
Object.keys(cats).forEach((k) => {
  const share = Object.keys(w).filter((id) => GM.category(byId[id]) === k).reduce((a, id) => a + w[id], 0);
  ok(Math.abs(share - mids[k] / midTotal * 100) < 1e-9, `category ${k}: ${share.toFixed(1)}% (the middle of ${cats[k].join('–')}%)`);
});
ok(/NYSED/.test(CFG.game.regents.source), 'the weights name their source');
ok(GM.regentsReady(w, () => false) === 0 && GM.regentsReady(w, () => true) === 100, 'Regents ready: 0% with nothing done, 100% with everything');
ok(GM.regentsReady(w, (id) => GM.category(byId[id]) === 'A') === Math.round(mids.A / midTotal * 100), 'Regents ready: all of Algebra is its share');
// how the page shows it (December 2026 review, proposal 1.5; display only): a count until `readyFrom` skills that carry
// a Regents weight are done, then the bar
{
  const F = CFG.game.readyFrom, wIds = Object.keys(w), first = (k) => { const s = new Set(wIds.slice(0, k)); return (id) => s.has(id); };
  ok(Number.isInteger(F) && F > 0, `readyFrom is a whole number of skills (${F})`);
  const v0 = GM.readyView(w, () => false);
  ok(!v0.bar && v0.n === 0 && v0.from === F && v0.percent === 0, 'readyView: nothing done is a count of 0, not the bar');
  const vb = GM.readyView(w, first(F - 1)), va = GM.readyView(w, first(F));
  ok(!vb.bar && vb.n === F - 1 && vb.percent === GM.regentsReady(w, first(F - 1)), `readyView: ${F - 1} done is still a count`);
  ok(va.bar && va.n === F && va.percent === GM.regentsReady(w, first(F)), `readyView: ${F} done shows the bar with the same percent as regentsReady`);
  const fnd = skills.filter((s) => !w[s.id]).map((s) => s.id), fset = new Set(fnd);
  ok(fnd.length > 0 && GM.readyView(w, (id) => fset.has(id)).n === 0, 'readyView: a done skill with no Regents share (foundations, enrichment) is not counted');
  ok(GM.readyView(w, () => true).bar && GM.readyView(w, () => true).n === wIds.length, 'readyView: everything done is the bar');
  ok(GM.readyView(w, () => false, { from: 0 }).bar && !GM.readyView(w, first(2), { from: 3 }).bar, 'readyView: opts.from overrides the threshold');
  const frozen = JSON.stringify(w); GM.readyView(w, first(5)); ok(JSON.stringify(w) === frozen, 'readyView() changes nothing it is given');
}

// ------------------------------------------------------------------ 2. the path
const st0 = P.init(), statusOf = (prog) => (id) => P.status(cat, prog, id, DAY);
const p0 = GM.path(cat.ids, w, statusOf(st0));
ok(p0.length > 0 && p0.every((id) => ['open', 'working', 'locked'].includes(statusOf(st0)(id))), 'the path holds only skills to work on');
const firstLocked = p0.findIndex((id) => statusOf(st0)(id) === 'locked');
ok(firstLocked > 0 && p0.slice(0, firstLocked).every((id) => statusOf(st0)(id) !== 'locked') && p0.slice(firstLocked).every((id) => statusOf(st0)(id) === 'locked'), 'open skills before locked ones');
for (let i = 1; i < firstLocked; i++) ok((w[p0[i - 1]] || 0) >= (w[p0[i]] || 0), `bigger Regents share first (${p0[i - 1]}, ${p0[i]}); open foundations without a share come in map order`);
ok(!p0.some((id) => !cat.byId[id].canFinish), 'no coming-soon skill on the path');
// the wheel-spinning guard (Part 2, item 4a): a stuck skill is left out while it is stuck, the rest of the path as it was
{
  const stuck = new Set([p0[0]]);
  const p1 = GM.path(cat.ids, w, statusOf(st0), (id) => stuck.has(id));
  ok(p1.length === p0.length - 1 && p1[0] === p0[1] && p1.join() === p0.filter((id) => !stuck.has(id)).join(), `path(): the stuck skill is skipped and the next one is first (${p1[0]})`);
  ok(GM.path(cat.ids, w, statusOf(st0), () => false).join() === p0.join() && GM.path(cat.ids, w, statusOf(st0)).join() === p0.join(), 'path(): nothing stuck, or no callback: as before');
  const q = GM.quest(DAY, p1, null);
  ok(q.skill === p0[1], 'the quest made from that path names the next skill');
  stuck.clear();
  ok(GM.path(cat.ids, w, statusOf(st0), (id) => stuck.has(id)).join() === p0.join(), 'no longer stuck: back on the path');
}

// ------------------------------------------------------------------ 3. XP and the streak
const m0 = { xp: 0, streak: 0, streakDay: null, freezes: 0, abilities: [] };
const frozen = JSON.stringify(m0);
Object.keys(CFG.game.xp).forEach((k) => ok(GM.xp(m0, k).xp === CFG.game.xp[k], `XP for ${k}: ${CFG.game.xp[k]}`));
ok(JSON.stringify(m0) === frozen, 'xp() changes nothing it is given');
let m = GM.dayDone(m0, DAY);
ok(m.streak === 1 && m.streakDay === DAY && JSON.stringify(m0) === frozen, 'the first day: a streak of 1');
ok(GM.dayDone(m, DAY).streak === 1, 'a second problem the same day: still 1');
for (let d = 1; d < 7; d++) m = GM.dayDone(m, plus(d));
ok(m.streak === 7 && m.freezes === 1, `7 days in a row: a freeze day earned (${m.streak}, ${m.freezes})`);
const skip1 = GM.dayDone(m, plus(8));
ok(skip1.streak === 8 && skip1.freezes === 0 && skip1.usedFreezes === 1, 'one missed day: a freeze day covers it');
ok(GM.streakNow(m, plus(8)) === 7 && GM.streakNow(m, plus(9)) === 0, 'the streak as it stands: covered by a freeze day, then lapsed');
const skip2 = GM.dayDone(m, plus(9));
ok(skip2.streak === 1 && skip2.freezes === 1, 'two missed days with one freeze day: the streak starts again, the freeze day kept');
let many = m0;
for (let d = 0; d < 40; d++) many = GM.dayDone(many, plus(d));
ok(many.freezes === CFG.game.streak.maxFreezes, `freeze days stop at ${CFG.game.streak.maxFreezes}`);

// the streak a save code carries is the streak as it stands today (review 14c-1): a lapsed streak is 0, a missed day a
// freeze day covers spends that freeze day, and carry() never adds a day
{
  const five = { xp: 0, streak: 5, streakDay: DAY, freezes: 0, abilities: [] };
  ok(typeof GM.carry === 'function', 'carry() exists');
  if (typeof GM.carry === 'function') {
    ok(GM.carry(five, plus(21)).streak === 0, 'a code made 3 weeks after the last solve carries a streak of 0');
    ok(GM.carry(five, DAY).streak === 5 && GM.carry(five, plus(1)).streak === 5, 'the same day or the next: the streak as it is, never +1');
    const fr = Object.assign({}, five, { freezes: 2 });
    const c2 = GM.carry(fr, plus(3));
    ok(c2.streak === 5 && c2.freezes === 0, `two missed days covered by two freeze days: they are spent (${c2.streak}, ${c2.freezes})`);
    const c3 = GM.carry(fr, plus(4));
    ok(c3.streak === 0 && c3.freezes === 2, 'three missed days with two freeze days: lapsed, the freeze days kept');
    ok(GM.carry(m0, DAY).streak === 0, 'no streak: 0');
    ok(JSON.stringify(five.streak) === '5' && five.freezes === 0, 'carry() changes nothing it is given');
  }
}

// a streak day after today (a device clock off, review 8-7): counts as today, never freeze days by the gap
{
  const MAXF = CFG.game.streak.maxFreezes;
  const ahead = { xp: 0, streak: 5, streakDay: plus(1100), freezes: 1, abilities: [] };
  const d1 = GM.dayDone(ahead, DAY);
  ok(d1.streak === 5 && d1.freezes === 1 && d1.usedFreezes === 0 && d1.streakDay === DAY, `a streak day years ahead: the same streak, no freeze day used or added (${JSON.stringify(d1)})`);
  const one = GM.dayDone(Object.assign({}, ahead, { streakDay: plus(1) }), DAY);
  ok(one.streak === 5 && one.freezes === 1 && one.usedFreezes === 0, `one day ahead: the same (${JSON.stringify(one)})`);
  ok(GM.dayDone(d1, plus(1)).streak === 6, 'the next day the streak goes on from today');
  ok(GM.streakNow(ahead, DAY) === 5, 'streakNow: a streak day ahead is the streak as it is');
  const cf = GM.carry(ahead, DAY);
  ok(cf.streak === 5 && cf.freezes === 1, 'carry: a streak day ahead is the streak as it is');
  const big = GM.dayDone({ xp: 0, streak: 3, streakDay: DAY, freezes: 7, abilities: [] }, plus(2));
  ok(big.freezes <= MAXF, `freeze days never pass ${MAXF}, even from a code holding 7 (${big.freezes})`);
  ok(GM.carry({ streak: 3, streakDay: DAY, freezes: 7 }, DAY).freezes === MAXF, 'carry: freeze days at most the maximum');
}

// ------------------------------------------------------------------ 4. abilities, rocket, bosses, quest
const allDone = () => true;
ok(GM.abilitiesFor(allDone).length === CFG.game.abilities.length && GM.abilitiesFor(() => false).length === 0, 'abilities follow their skills');
CFG.game.abilities.forEach((a) => {
  ok(byId[a.skill] && cat.byId[a.skill].canFinish, `${a.id}: earned with ${a.skill}, a skill that can be finished now`);
  ok(C.abilities.includes(a.id), `${a.id}: has a bit in the save code`);
});
CFG.game.bosses.forEach((b) => ok(C.abilities.includes('launch-' + b.branch), `launch-${b.branch}: has a bit in the save code`));
ok(C.abilities.length <= 16, 'the save code has room for every ability and launch');
ok(GM.rocketParts(0) === 0 && GM.rocketParts(1) === 1 && GM.rocketParts(5) === 5 && GM.rocketParts(100) === CFG.game.rocket.parts.length, 'the rocket: a part for every skill done, up to the list');
// the rocket's state (part 2, section 7): it grows with everything, and there is always a next upgrade to see
{
  const RK = CFG.game.rocket;
  ok(['skill', 'quest', 'launch'].every((k) => typeof RK.costs[k] === 'number' && RK.costs[k] > 0) && /R\.costs\.skill/.test(fs.readFileSync(path.join(__dirname, '..', 'src/game.js'), 'utf8')) && !/cost: \d/.test(fs.readFileSync(path.join(__dirname, '..', 'src/game.js'), 'utf8')),
    'the rocket: the next upgrade\'s costs come from game.rocket.costs in src/tree-config.js, none written in src/game.js');
  const r0 = GM.rocket({}, 0, 0, 0);
  ok(r0.parts === 0 && r0.upgrades === 0 && r0.trail === 0 && r0.decorations === 0 && r0.stop === 0 && r0.stopId === RK.stops[0] && r0.next && r0.next.need >= 1, 'a new student: nothing built, a next upgrade in view');
  const r1 = GM.rocket({ solved: 5, quests: 1 }, 3, 1, 5);
  ok(r1.parts === 3 && r1.partIds.join() === RK.parts.slice(0, 3).join() && r1.upgrades === Math.floor(5 / RK.upgrades.every) && r1.upgradeIds.length === r1.upgrades &&
    r1.trail === Math.min(Math.floor(5 / RK.trail.perDays), RK.trail.max) && r1.decorations === 1 && r1.decorationIds[0] === RK.decorations.list[0] && r1.stop === 1 && r1.stopId === RK.stops[1], 'parts, upgrades, trail, decorations and the stop follow the counts');
  ok(['problem', 'streak'].includes(r1.next.kind) && r1.next.need === 1, `the nearest next upgrade: one more problem or streak day (${r1.next.kind})`);
  ok(r1.nextPart.kind === 'skill' && r1.nextPart.id === RK.parts[3] && r1.nextTrip.kind === 'launch' && r1.nextTrip.id === RK.stops[2], 'the next part and the next trip are always in view');
  const rMax = GM.rocket({ solved: 9999, quests: 999 }, 200, 99, 999);
  ok(rMax.parts === RK.parts.length && rMax.stars === 200 - RK.parts.length && rMax.upgrades === RK.upgrades.list.length && rMax.trail === RK.trail.max && rMax.decorations === RK.decorations.list.length && rMax.stop === RK.stops.length - 1, 'every count is capped at its list');
  ok(rMax.next && rMax.next.kind === 'skill' && rMax.next.id === 'star' && rMax.nextPart.id === 'star' && rMax.nextTrip === null, 'with everything built, the next upgrade is a star for one more skill, and no trip is left');
  const kinds = new Set();
  for (let s = 0; s < 40; s++) for (let d = 0; d < 14; d++) { const r = GM.rocket({ solved: s, quests: s % 7 }, d, d % 7, s % 9); if (r.next) kinds.add(r.next.kind); ok(!!r.next, `rocket(${s}, ${d}): a next upgrade`); }
  ok(['problem', 'quest', 'streak'].every((k) => kinds.has(k)), `every kind of small next upgrade shows up (${[...kinds].join(', ')})`);
  ok(RK.parts.length === 12 && RK.upgrades.list.length === 8 && RK.decorations.list.length === 6 && RK.stops.length === 7, 'the config lists 12 parts, 8 upgrades, 6 decorations and 7 stops');
}
const unitOf = (id) => byId[id].unit;
let B = GM.bosses(cat, unitOf, () => false, m0);
ok(B.length === 6 && B.every((b) => b.status === 'locked' && b.left.length > 0), 'every boss locked at the start (six branches with missions)');
const exprDone = (id) => byId[id].unit === 'expressions';
B = GM.bosses(cat, unitOf, exprDone, m0);
ok(B.find((b) => b.branch === 'expressions').status === 'ready' && B.filter((b) => b.status === 'ready').length === 1, 'a branch with every skill done: its boss is ready');
B = GM.bosses(cat, unitOf, exprDone, Object.assign({}, m0, { abilities: ['launch-expressions'] }));
ok(B.find((b) => b.branch === 'expressions').status === 'launched', 'after the launch: launched');
// the feel review, 4.11: a region's climb shows a locked mission only once game.missionNear skills or fewer are left
// (src/app.js treeMarkers' `near`): a small positive whole number, below every mission branch's skill count, so no
// branch shows "Finish every skill" at the start
ok(Number.isInteger(CFG.game.missionNear) && CFG.game.missionNear >= 1 && GM.bosses(cat, unitOf, () => false, m0).every((b) => b.left.length > CFG.game.missionNear),
  'game.missionNear is a positive whole number smaller than every mission branch, so a fresh region hides its locked mission');
const Q = GM.quest(DAY, p0, 'found-distribute');
ok(Q.skill === p0[0] && Q.refresh === 'found-distribute' && Q.need === CFG.game.quest.problems && !Q.done, 'the quest: the next skill on the path and the least fresh done skill');

// ------------------------------------------------------------------ 5. boss problems
const BOSS_WORK = {
  foundations: ['8x − 12 − 2x + 10', '6x − 2'],
  expressions: ['2x² − 8x + 3x − 12 − x² + 5x − 2', 'x² − 14'],
  'linear-equations': ['6x − 8 − 5 = 4x + 8 + 1', '6x − 13 = 4x + 9', '2x = 22', 'x = 11'],
  systems: ['5x − 2y = 34', '10x − 4y = 68', '13x = 78', 'x = 6, y = −2'],
  exponential: ['2^x = 32', 'x = 5'],
  quadratics: ['(2x − 5)(x + 4) = 0', 'x = 5/2 or x = −4']
};
// the second mission of a branch (section 5): its work, finished by the engine
const BOSS_WORK_2 = {
  foundations: ['3(−2)² − 2(−2 − 4)', '3 · 4 − 2(−6)', '12 + 12', '24'],
  'linear-equations': ['5x − 10 + 3x = 4x − 14 + 16', '8x − 10 = 4x + 2', '4x − 10 = 2', '4x = 12', 'x = 3'],
  expressions: ['3x(x² − 4)', '3x(x + 2)(x − 2)'],
  systems: ['2x + 3(3x − 7) = 1', '2x + 9x − 21 = 1', '11x = 22', 'x = 2', 'y = 3(2) − 7', 'y = −1'],
  exponential: ['3^x = 81', 'x = 4'],
  quadratics: ['x = (6 ± √(36 − 8))/2', 'x = (6 ± √28)/2', 'x = (6 ± 2√7)/2', 'x = 3 ± √7']
};
CFG.game.bosses.forEach((b) => {
  ok(!D.problems.some((p) => p.text && S.normalize(p.text) === S.normalize(b.problem)), `${b.branch}: the boss problem is not a practice problem`);
  const r = S.check(b.problem, BOSS_WORK[b.branch]);
  ok(r.ok && r.state === 'complete', `${b.branch}: the engine finishes "${b.problem}" (${r.state})`);
  ok(cat.ids.some((id) => byId[id].unit === b.branch && cat.byId[id].canFinish), `${b.branch}: has skills to finish`);
  if (b.problems) {
    ok(b.problems.length === 2 && b.problems[0] === b.problem && b.problems[1] !== b.problem, `${b.branch}: two different missions, the first is \`problem\``);
    ok(!D.problems.some((p) => (p.text || p.target) && S.normalize(p.text || p.target) === S.normalize(b.problems[1])), `${b.branch}: the second mission is not a practice problem`);
    const r2 = S.check(b.problems[1], BOSS_WORK_2[b.branch]);
    ok(r2.ok && r2.state === 'complete', `${b.branch}: the engine finishes the second mission "${b.problems[1]}" (${r2 && r2.state})`);
  }
});
ok(CFG.game.bosses.filter((b) => b.branch === 'foundations' || b.branch === 'linear-equations').every((b) => b.problems && b.problems.length === 2), 'the foundations and linear-equations branches have two missions each');
ok(GM.bosses(cat, unitOf, () => false, m0).every((b) => Array.isArray(b.problems) && b.problems.length >= 1 && b.problems[0] === b.problem), 'bosses() carries the mission list');
// plan item 8 (owner decision 3): no mission is an identity or has no solution unless its entry says `special: true`.
// An equation mission has a definite answer (a linear one exactly one value, a quadratic one its real roots, never
// "all real numbers" or "no solution"); a system mission has exactly one point.
CFG.game.bosses.forEach((b) => (b.problems || [b.problem]).forEach((t) => {
  if (b.special === true) return;
  const P = S.analyzeProblem(t);
  if (!ok(P.ok, `${b.branch}: the engine reads the mission "${t}"`)) return;
  if (P.kind === 'system') ok(P.sys && P.sys.type === 'one', `${b.branch}: the system mission "${t}" has exactly one solution (${P.sys && P.sys.type})`);
  else if (P.kind === 'statement') {
    const set = P.set || {}, n = (set.points || []).length;
    ok(!set.all && !set.none && !set.allBut && n >= 1 && !(set.intervals || []).length, `${b.branch}: the mission "${t}" has a definite answer, not an identity or no solution (${set.text})`);
    if (P.topic === 'linear') ok(n === 1, `${b.branch}: the linear mission "${t}" has exactly one solution (${set.text})`);
  }
}));
ok(CFG.game.bosses.some((b) => (b.problems || []).includes('Solve 5(x − 2) + 3x = 2(2x − 7) + 16')) && !CFG.game.bosses.some((b) => (b.problems || []).includes('Solve 5(x − 2) + 3x = 2(4x − 7) + 4')), 'the second linear-equations mission is the one-solution equation (x = 3), not the old identity');

// ------------------------------------------------------------------ 6. code
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'game.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'game.js is plain ES5');
ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), 'game.js: no DOM, storage, network or clock');

// ------------------------------------------------------------------ 7. rewards (Algebra 1 plan, Part 2, item 5)
// A solve on your own earns the full XP, a solve with help a smaller amount, never zero; nothing is ever taken away.
// The rocket's upgrades count a solve on your own fully and a solve with help at the config weight.
{
  const X = CFG.game.xp;
  ok(X.solvedAlone === 10 && X.solvedWithHelp === 4 && !Object.prototype.hasOwnProperty.call(X, 'solved'), `XP: solved on your own 10, with help 4, and the old \`solved\` kind is gone (${JSON.stringify(X)})`);
  ok(GM.xp(m0, 'solvedAlone').xp === 10 && GM.xp(m0, 'solvedWithHelp').xp === 4, 'xp(): solvedAlone gives 10, solvedWithHelp gives 4');
  ok(X.solvedWithHelp > 0 && X.solvedWithHelp < X.solvedAlone, 'a solve with help earns less than one on your own, but never zero');
  ok(Object.keys(X).every((k) => typeof X[k] === 'number' && X[k] > 0), `no XP kind is zero or negative (${Object.keys(X).map((k) => k + ' ' + X[k]).join(', ')})`);
  ok(GM.xp(m0, 'solved').xp === m0.xp && GM.xp(m0, 'hint').xp === m0.xp, 'an unknown kind (the old `solved`, a hint) adds nothing and takes nothing');
  // Step D2: the `fixed` kind (a flagged line fixed with no help, once 10) is gone, deleted and not set to 0. A slip
  // fixed alone and then solved earns the first check and the solve, the same as a clean solve and never more.
  ok(!Object.prototype.hasOwnProperty.call(X, 'fixed') && X.attempt === 2, `XP: \`fixed\` is not a kind, and \`attempt\` stays at 2 (${JSON.stringify(X)})`);
  ok(GM.xp(m0, 'fixed').xp === m0.xp, 'xp(): the old `fixed` kind adds nothing and takes nothing');
  const run = (kinds) => kinds.reduce((m, k) => GM.xp(m, k), m0).xp - (m0.xp || 0);
  const cleanSolve = run(['attempt', 'solvedAlone']), fixedAlone = run(['attempt', 'fixed', 'solvedAlone']), helped = run(['attempt', 'solvedWithHelp']);
  ok(cleanSolve === X.attempt + X.solvedAlone && cleanSolve === 12, `a clean solve earns its first check and the solve: 2 + 10 = 12 (${cleanSolve})`);
  ok(fixedAlone === 12 && fixedAlone === cleanSolve, `a slip fixed alone, then solved, earns exactly what a clean solve earns, never more (${fixedAlone} and ${cleanSolve})`);
  ok(helped === X.attempt + X.solvedWithHelp && helped > 0 && helped < cleanSolve, `a solve with help still earns its check and the smaller amount (${helped}), below a clean solve`);
  // the page asks for no XP on a fix, and no string promises any (src/app.js, src/strings.js, both languages)
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8'), STRINGS = require('../src/strings.js');
  ok(!/gameXp\(\s*['"]fixed['"]\s*\)/.test(appSrc) && /gameXp\('attempt'\)/.test(appSrc), 'src/app.js: no gameXp(\'fixed\') call; the first check still earns its attempt XP');
  ok(['en', 'es'].every((l) => !('game-xp-with-fix' in STRINGS[l]) && typeof STRINGS[l]['game-xp-with-check'] === 'string'), 'the string game-xp-with-fix is gone in both languages; game-xp-with-check stays');
  ok(['en', 'es'].every((l) => Object.keys(STRINGS[l]).filter((k) => /^(game-xp|hud-xp)/.test(k)).every((k) => !/\bfix|correg|arregl/i.test(STRINGS[l][k]))), 'no XP line promises XP for fixing, in English or Spanish');
  // 400 random kinds in a row, with and without help: XP never goes down
  let m = m0, down = 0, expected = m0.xp || 0;
  const KINDS = Object.keys(X).concat(['hint', 'solved', 'fixed', 'example', 'picture']);
  for (let i = 0; i < 400; i++) { const k = KINDS[(i * 7 + 3) % KINDS.length], n = GM.xp(m, k); if (n.xp < m.xp) down++; expected += X[k] || 0; m = n; }
  ok(down === 0 && m.xp === expected && m.xp > 0, `XP never goes down over 400 events (${m.xp} XP, expected ${expected}, ${down} drops)`);
  // the rocket's upgrades
  const RK5 = CFG.game.rocket, every = RK5.upgrades.every;
  ok(RK5.upgrades.helpedWeight === 0.5, `rocket.upgrades.helpedWeight is 0.5 in the config (${RK5.upgrades.helpedWeight})`);
  ok(every === 2, 'an upgrade every 2 problems (the cases below assume it)');
  const whole = (r) => r.next && Number.isInteger(r.next.need) && r.next.need >= 1;
  const rA = GM.rocket({ solved: 4 }, 0, 0, 0);
  ok(rA.upgrades === 2 && rA.credit === 4 && rA.helped === 0, `4 solves on your own: 2 upgrades (${rA.upgrades}, credit ${rA.credit})`);
  const rH = GM.rocket({ solved: 4, helped: 4 }, 0, 0, 0);
  ok(rH.upgrades === 1 && rH.credit === 2 && whole(rH), `4 solves with help (solved 4, helped 4): 1 upgrade (${rH.upgrades}, credit ${rH.credit}, next ${JSON.stringify(rH.next)})`);
  const rM = GM.rocket({ solved: 4, helped: 2 }, 0, 0, 0);
  ok(rM.upgrades === 1 && rM.credit === 3 && rM.next.kind === 'problem' && rM.next.need === 1 && whole(rM), `2 on your own + 2 with help: 1 upgrade and one whole problem to the next (${rM.upgrades}, ${JSON.stringify(rM.next)})`);
  const rHalf = GM.rocket({ solved: 3, helped: 1 }, 0, 0, 0);
  ok(rHalf.upgrades === 1 && rHalf.credit === 2.5 && whole(rHalf) && rHalf.next.need === 2, `credit 2.5: need is rounded up to whole problems (${JSON.stringify(rHalf.next)})`);
  ok(GM.rocket({ solved: 1, helped: 1 }, 0, 0, 0).upgrades === 0 && GM.rocket({ solved: 2, helped: 1 }, 0, 0, 0).upgrades === 0 && GM.rocket({ solved: 3, helped: 1 }, 0, 0, 0).upgrades === 1, 'a helped solve is never worth nothing: two helped solves and one alone reach the first upgrade');
  ok(GM.rocket({ solved: 2, helped: 5 }, 0, 0, 0).upgrades === 0 && GM.rocket({ solved: 2, helped: 5 }, 0, 0, 0).credit === 1, 'more helped than solved (a code loaded mid-visit) is capped at the solves: never negative');
  // a restored meta (a save code loaded: no `helped`) counts every solve fully
  const rR = GM.rocket({ solved: 6, quests: 0 }, 0, 0, 0);
  ok(rR.upgrades === 3 && rR.helped === 0 && rR.credit === 6, `a restored meta without \`helped\` counts fully (${rR.upgrades} upgrades)`);
  // the weight is read from the config, live
  const keep = RK5.upgrades.helpedWeight;
  RK5.upgrades.helpedWeight = 1;
  ok(GM.rocket({ solved: 4, helped: 4 }, 0, 0, 0).upgrades === 2, 'helpedWeight 1 in the config: helped solves count fully');
  RK5.upgrades.helpedWeight = 0.25;
  ok(GM.rocket({ solved: 4, helped: 4 }, 0, 0, 0).credit === 1 && GM.rocket({ solved: 4, helped: 4 }, 0, 0, 0).upgrades === 0, 'helpedWeight 0.25 in the config: four helped solves are one problem');
  delete RK5.upgrades.helpedWeight;
  ok(GM.rocket({ solved: 4, helped: 4 }, 0, 0, 0).upgrades === 2, 'no helpedWeight in the config: every solve counts fully, as before');
  RK5.upgrades.helpedWeight = keep;
  ok(GM.rocket({ solved: 4, helped: 4 }, 0, 0, 0).upgrades === 1 && GM.rocket({ solved: 4, helped: 4 }, 0, 0, 0).helpedWeight === 0.5, 'the config is back to 0.5');
  // every combination: upgrades never go down when one more problem is solved, with or without help, and need stays whole
  let bad = 0;
  for (let s = 0; s < 30; s++) for (let hd = 0; hd <= s; hd++) {
    const r = GM.rocket({ solved: s, helped: hd }, 0, 0, 0), r1 = GM.rocket({ solved: s + 1, helped: hd }, 0, 0, 0), r2 = GM.rocket({ solved: s + 1, helped: hd + 1 }, 0, 0, 0);
    if (r1.upgrades < r.upgrades || r2.upgrades < r.upgrades || !whole(r) || r.credit < 0) bad++;
  }
  ok(bad === 0, `over every (solved, helped) pair up to 30: one more solve never loses an upgrade, need is whole, credit is never negative (${bad} bad)`);
  // the save code is untouched: it carries one count of problems solved and nothing about help
  const code = C.encode({ day: DAY, done: [], fresh: {}, xp: 14, streak: 1, freezes: 0, abilities: [], solved: 3, quests: 0, helped: 2 });
  const back = C.decode(code);
  ok(back.ok && back.snapshot.solved === 3 && !('helped' in back.snapshot), 'the save code still carries one problems-solved count and nothing about help');
}

// ------------------------------------------------------------------ 8. naming the skills (Part B)
// `named` XP per match, `namedClose` per close pick, at most `namedCap` per problem; misses, extras and "not sure" cost
// nothing, and XP never goes down
{
  const X = CFG.game.xp;
  ok(X.named === 2 && X.namedClose === 1 && CFG.game.namedCap === 6, `naming XP in the config: named 2, namedClose 1, namedCap 6 (${X.named}, ${X.namedClose}, ${CFG.game.namedCap})`);
  const cmp = (results) => ({ sure: true, results: results.map((r) => ({ pick: 'x', result: r })), missed: [] });
  let r = GM.namedXp(m0, cmp(['match']));
  ok(r.xp === 2 && r.meta.xp === (m0.xp || 0) + 2, `one match: +2 (${r.xp})`);
  r = GM.namedXp(m0, cmp(['close']));
  ok(r.xp === 1, `one close pick: +1 (${r.xp})`);
  r = GM.namedXp(m0, cmp(['different', 'extra', 'notsure']));
  ok(r.xp === 0 && r.meta.xp === (m0.xp || 0), 'different, extra and not sure: nothing, and nothing taken away');
  r = GM.namedXp(m0, [cmp(['match', 'match']), cmp(['match', 'close'])]);
  ok(r.xp === 6, `a problem's comparisons together: 2 + 2 + 2 + 1 = 7, capped at 6 (${r.xp})`);
  r = GM.namedXp(m0, cmp(['match', 'match']), 4);
  ok(r.xp === 2, `4 XP already given for this problem: 2 more reach the cap (${r.xp})`);
  r = GM.namedXp({ xp: 50 }, cmp(['match']), 6);
  ok(r.xp === 0 && r.meta.xp === 50, 'the cap reached: nothing more, nothing taken away');
  r = GM.namedXp({ xp: 50 }, cmp(['match']), 99);
  ok(r.xp === 0 && r.meta.xp === 50, 'more given than the cap (never negative)');
  r = GM.namedXp(m0, cmp(['match']).results);
  ok(r.xp === 2, 'a list of results works too');
  const frozen2 = JSON.stringify(m0);
  // an upgrade: the whole problem's match of a skill a step named close earns the difference, of one named different all of it
  r = GM.namedXp(m0, [{ result: 'match', from: 'close' }]);
  ok(r.xp === 1, `namedXp(): a match that upgrades a close pick earns the difference (${r.xp})`);
  r = GM.namedXp(m0, [{ result: 'match', from: 'different' }, { result: 'close', from: 'close' }, { result: 'close', from: 'match' }]);
  ok(r.xp === 2, `namedXp(): an upgrade from different earns the match; no upgrade earns nothing (${r.xp})`);
  GM.namedXp(m0, cmp(['match', 'close']));
  ok(JSON.stringify(m0) === frozen2, 'namedXp() changes nothing it is given');
  // 300 random comparisons: never down, never past the cap per problem
  let m = { xp: 0 }, bad = 0;
  const KINDS = ['match', 'close', 'different', 'extra', 'notsure', 'missed'];
  for (let i = 0; i < 300; i++) {
    const list = Array.from({ length: (i % 5) + 1 }, (_, j) => KINDS[(i * 7 + j * 3) % KINDS.length]);
    const given = i % 4 === 0 ? 0 : (i * 3) % 7;
    const n = GM.namedXp(m, cmp(list), given);
    if (n.meta.xp < m.xp || n.xp < 0 || n.xp > Math.max(0, CFG.game.namedCap - given) || n.meta.xp !== m.xp + n.xp) bad++;
    m = n.meta;
  }
  ok(bad === 0, `300 random comparisons: XP never goes down and never past the cap per problem (${bad} bad)`);
  const back = C.decode(C.encode({ day: DAY, done: [], fresh: {}, xp: 14, streak: 1, freezes: 0, abilities: [], solved: 3, quests: 0 }));
  ok(back.ok && back.snapshot.xp === 14, 'the save code is unchanged (XP is the one count it carries)');
}

// ------------------------------------------------------------------ 9. class pacing (ideas step 5): pace()
// A ?unit= link steers the path to one region: the unit's skills when one can be practiced now, else the open skills
// under them (nearest first), else the path as given. Never a skill outside these, never a lock, nothing changed.
let paceTable = '', paceUnits = 0;
{
  const units = [];
  skills.forEach((s) => { if (units.indexOf(s.unit) < 0) units.push(s.unit); });
  // the skills under id that lead into it: reached through skills not done (a done skill is in place, so what sits under
  // it opens nothing more), the same rule pace() keeps, written here on its own
  const under = (id, statusOf) => {
    const out = {}, todo = [id], live = (p) => ['done', 'refresh'].indexOf(statusOf(p)) < 0;
    while (todo.length) { const x = todo.pop(); (cat.byId[x].prerequisites || []).forEach((p) => { if (!out[p] && live(p)) { out[p] = true; todo.push(p); } }); }
    return out;
  };
  const rec = (doneUnits, extra) => {
    let st = P.init();
    cat.ids.filter((id) => doneUnits.indexOf(cat.byId[id].unit) >= 0 || (extra || []).indexOf(id) >= 0).forEach((id) => { st = P.step(cat, st, { type: 'mark-done', id, source: 'diagnostic', today: DAY }); });
    return st;
  };
  const records = { new: rec([]), ground: rec(['foundations']), midway: rec(['foundations', 'number', 'expressions']), late: rec(['foundations', 'number', 'expressions', 'linear-equations', 'systems', 'functions', 'linear-functions']) };
  const counts = {};
  Object.keys(records).forEach((name) => {
    const st = records[name], statusOf = (id) => P.status(cat, st, id, DAY), pth = GM.path(cat.ids, w, statusOf);
    const frozen = JSON.stringify(pth);
    ok(GM.pace(pth, { cat, statusOf }).from === null && JSON.stringify(GM.pace(pth, { cat, statusOf }).ids) === frozen, name + ': no unit: the path as given');
    ok(GM.pace(pth, { unit: 'nope', cat, statusOf }).from === null && JSON.stringify(GM.pace(pth, { unit: 'nope', cat, statusOf }).ids) === frozen, name + ': a unit the catalog has no skill of: the path as given');
    units.forEach((u) => {
      const r = GM.pace(pth, { unit: u, cat, statusOf });
      counts[r.from] = (counts[r.from] || 0) + 1;
      const now = (id) => statusOf(id) === 'open' || statusOf(id) === 'working';
      const mine = pth.filter((id) => cat.byId[id].unit === u);
      ok(JSON.stringify(pth) === frozen, name + '/' + u + ': the path given is not changed');
      {
        const todo = cat.ids.filter((id) => cat.byId[id].unit === u && ['done', 'refresh'].indexOf(statusOf(id)) < 0);
        const below = {}; todo.forEach((id) => Object.assign(below, under(id, statusOf)));
        const want = Object.keys(below).filter((id) => cat.byId[id].unit !== u).sort();
        ok(JSON.stringify(Object.keys(r.under).sort()) === JSON.stringify(want) && Object.keys(r.under).every((id) => ['done', 'refresh'].indexOf(statusOf(id)) < 0 && r.under[id] >= 1),
          name + '/' + u + ': "under" is every skill of another unit that leads into it through skills not done, never a done one');
      }
      ok(r.unit === u && r.ids.every((id) => pth.indexOf(id) >= 0), name + '/' + u + ': only skills of the path');
      if (r.from === 'unit') {
        ok(mine.some(now) && JSON.stringify(r.ids) === JSON.stringify(mine), name + '/' + u + ': "unit": the path\'s skills of the unit, in its order');
        ok(now(r.ids[0]), name + '/' + u + ': "unit": the first can be practiced now');
      } else if (r.from === 'route') {
        const todo = cat.ids.filter((id) => cat.byId[id].unit === u && ['done', 'refresh'].indexOf(statusOf(id)) < 0);
        const below = {}; todo.forEach((id) => Object.assign(below, under(id, statusOf)));
        const route = r.ids.filter((id) => cat.byId[id].unit !== u);
        ok(!mine.some(now), name + '/' + u + ': "route" only when no skill of the unit can be practiced now');
        ok(route.length > 0 && route.every((id) => below[id] && now(id)), name + '/' + u + ': "route": open skills under a skill of the unit not done yet');
        ok(JSON.stringify(r.ids.slice(route.length)) === JSON.stringify(mine), name + '/' + u + ': "route": the unit\'s own skills after them');
        ok(pth.filter((id) => below[id] && now(id) && cat.byId[id].unit !== u).length === route.length, name + '/' + u + ': "route": every such skill of the path');
      } else {
        ok(r.from === 'none' && JSON.stringify(r.ids) === frozen, name + '/' + u + ': "none": the path as given');
        ok(!mine.some(now), name + '/' + u + ': "none" only when no skill of the unit can be practiced now');
      }
    });
  });
  // the nearest first: a skill right under the unit before one further down
  {
    const statusOf = (id) => ({ a: 'open', b: 'open', c: 'locked', d: 'locked' })[id];
    const toy = { ids: ['a', 'b', 'c', 'd'], byId: { a: { id: 'a', unit: 'g', prerequisites: [] }, b: { id: 'b', unit: 'g', prerequisites: [] }, c: { id: 'c', unit: 'm', prerequisites: ['a'] }, d: { id: 'd', unit: 'u', prerequisites: ['b', 'c'] } } };
    const r = GM.pace(['a', 'b', 'd'], { unit: 'u', cat: toy, statusOf });
    ok(r.from === 'route' && JSON.stringify(r.ids) === '["b","a","d"]', 'route: the skill one link under the unit before the one two links under (' + JSON.stringify(r) + ')');
    const r2 = GM.pace(['a', 'b', 'd'], { unit: 'u', cat: toy, statusOf: (id) => (id === 'd' ? 'done' : statusOf(id)) });
    ok(r2.from === 'none' && JSON.stringify(r2.ids) === '["a","b","d"]', 'none: every skill of the unit done, the path as given');
    const r3 = GM.pace(['a', 'b', 'd'], { unit: 'u', cat: toy, statusOf: (id) => (id === 'd' ? 'working' : statusOf(id)) });
    ok(r3.from === 'unit' && JSON.stringify(r3.ids) === '["d"]', 'unit: a working skill of the unit counts as "can be practiced now"');
    ok(GM.pace(null, { unit: 'u', cat: toy, statusOf }).from === 'none', 'an empty path with a unit: "none", nothing thrown');
    // a done skill in the middle of a chain: what sits under it opens nothing more in the unit, so it is not on the route
    // (e <- f (done) <- g, and e <- h; the unit's skill e is locked by h alone)
    const toy2 = { ids: ['g', 'f', 'h', 'e'], byId: { g: { id: 'g', unit: 'x', prerequisites: [] }, f: { id: 'f', unit: 'y', prerequisites: ['g'] }, h: { id: 'h', unit: 'x', prerequisites: [] }, e: { id: 'e', unit: 'u', prerequisites: ['f', 'h'] } } };
    const st2 = (id) => ({ g: 'open', f: 'done', h: 'open', e: 'locked' })[id];
    const r4 = GM.pace(['g', 'h', 'e'], { unit: 'u', cat: toy2, statusOf: st2 });
    ok(r4.from === 'route' && JSON.stringify(r4.ids) === '["h","e"]' && JSON.stringify(r4.under) === '{"h":1}', 'route: never through a done skill (g sits under the done f, so only h leads into the unit) (' + JSON.stringify(r4) + ')');
    const r5 = GM.pace(['g', 'e'], { unit: 'u', cat: toy2, statusOf: (id) => (id === 'h' ? 'done' : st2(id)) });
    ok(r5.from === 'none' && JSON.stringify(r5.under) === '{}', 'none: an open skill only under a done one is no route (' + JSON.stringify(r5) + ')');
  }
  // the real record the review found: a skill under a done quadratics skill was put first for Systems
  {
    const doneIds = ['num-add-sub-radicals', 'expr-poly-standard-form', 'expr-divide-monomials', 'expr-mono-times-poly', 'sys-graph-solve', 'quad-factor-rearrange'];
    ok(doneIds.every((id) => cat.byId[id]), 'the review\'s record: every skill is on the map');
    let st = P.init();
    doneIds.forEach((id) => { st = P.step(cat, st, { type: 'mark-done', id, source: 'diagnostic', today: DAY }); });
    const statusOf = (id) => P.status(cat, st, id, DAY), pth = GM.path(cat.ids, w, statusOf), r = GM.pace(pth, { unit: 'systems', cat, statusOf });
    const route = r.ids.filter((id) => cat.byId[id].unit !== 'systems');
    ok(r.from === 'route' && route.indexOf('expr-factor-gcf') < 0 && !r.under['expr-factor-gcf'] && /^found-/.test(r.ids[0]),
      'the review\'s record (?unit=systems): no "Factor out the GCF" (it sits only under a done quadratics skill); a Ground work skill first (' + route.slice(0, 6).join(', ') + ')');
    const SS = require('../src/session.js'), tg = SS.target({ startHere: [], path: r.ids, statusOf });
    ok(Object.prototype.hasOwnProperty.call(r.under, tg), 'the review\'s record: the session\'s target leads into Systems (' + tg + ')');
  }
  // the session's target from the paced lists (the page: SS.target with paceStart's starting points and the paced path)
  {
    const SS = require('../src/session.js');
    const st = records.midway, statusOf = (id) => P.status(cat, st, id, DAY), pth = GM.path(cat.ids, w, statusOf);
    const r = GM.pace(pth, { unit: 'statistics', cat, statusOf });
    const tg = SS.target({ startHere: ['lin-two-step'].filter((id) => r.ids.indexOf(id) >= 0), path: r.ids, statusOf });
    ok(r.from === 'unit' && cat.byId[tg].unit === 'statistics' && SS.target({ startHere: [], path: pth, statusOf }) !== tg,
      'a unit changes the session\'s target: statistics, where the usual pick is ' + SS.target({ startHere: [], path: pth, statusOf }) + ' (' + tg + ')');
    const q = GM.quest(DAY, r.ids, null);
    ok(q.skill === r.ids[0] && cat.byId[q.skill].unit === 'statistics', 'today\'s quest from the paced path is a skill of the unit');
  }
  paceTable = Object.keys(counts).map((k) => k + ' ' + counts[k]).join(', ');
  paceUnits = units.length;
  // ES5 and no DOM in the new code
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'game.js'), 'utf8');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'src/game.js is still plain ES5');
}

// ------------------------------------------------------------------ 10. "Next on your path" beside "You are here" (step R7): nextUp()
let nextTable = '';
{
  const PRE = (id) => cat.byId[id].prerequisites, unitOf = (id) => cat.byId[id].unit;
  const past = (s) => s === 'done' || s === 'refresh' || s === 'soon', now = (s) => s === 'open' || s === 'working';
  // hand cases on a small catalog: a opens b (alone) and c (with x); d and x are the region's other open skills; z is another region's
  const small = { ids: ['a', 'b', 'c', 'd', 'x', 'z', 'y'], byId: {} };
  [['a', 'one', []], ['b', 'one', ['a']], ['c', 'one', ['a', 'x']], ['d', 'one', []], ['x', 'one', []], ['z', 'two', []], ['y', 'two', ['a']]].forEach(([id, unit, prerequisites]) => { small.byId[id] = { id, unit, prerequisites }; });
  const st0 = { a: 'open', b: 'locked', c: 'locked', d: 'open', x: 'open', z: 'open', y: 'locked' }, up = (cur, st, pth, o) => GM.nextUp(cur, Object.assign({ cat: small, statusOf: (id) => st[id], path: pth || ['z', 'd', 'x', 'a'] }, o || {}));
  const is = (r, id, kind) => !!r && r.id === id && r.kind === kind;
  ok(is(up('a', st0), 'b', 'opens'), 'nextUp: the skill this one opens, its own region first');
  ok(is(up('a', st0, ['y', 'a'], { steer: true }), 'y', 'opens'), 'nextUp: a class unit steers it to the unit\'s skill');
  ok(is(up('a', Object.assign({}, st0, { b: 'done', y: 'done' })), 'd', 'region'), 'nextUp: c needs another skill too, so it is not "next": the region\'s next open skill in the path\'s order');
  ok(is(up('a', Object.assign({}, st0, { b: 'done', y: 'done', x: 'done' })), 'c', 'opens'), 'nextUp: once the other need is done, c is what this one opens');
  ok(is(up('d', { a: 'done', b: 'done', c: 'done', d: 'open', x: 'done', z: 'open', y: 'open' }), 'z', 'also'), 'nextUp: nothing left in the region: another open skill, said as "also open"');
  ok(up('a', { a: 'open', b: 'done', c: 'done', d: 'done', x: 'done', z: 'done', y: 'done' }, ['a']) === null && up(null, st0) === null && up('nope', st0) === null, 'nextUp: nothing left, no skill, an unknown skill: null');
  // the real map: for every skill a student can be on, from four records, the rule holds
  const w0 = GM.weights(skills), count = { opens: 0, region: 0, also: 0, none: 0 };
  let bad = 0;
  const records = [[], ['foundations'], ['foundations', 'number', 'linear-equations'], ['foundations', 'number', 'expressions', 'linear-equations', 'functions', 'systems']].map((units) => {
    let st = P.init();
    cat.ids.filter((id) => units.includes(unitOf(id))).forEach((id) => { st = P.step(cat, st, { type: 'mark-done', id, source: 'practice', today: DAY }); });
    return st;
  });
  records.forEach((st) => {
    const statusOf = (id) => P.status(cat, st, id, DAY), pth = GM.path(cat.ids, w0, statusOf);
    cat.ids.filter((id) => now(statusOf(id))).forEach((cur) => {
      const r = GM.nextUp(cur, { cat, statusOf, path: pth });
      count[r ? r.kind : 'none']++;
      const canOpen = cat.ids.some((id) => PRE(id).includes(cur) && !past(statusOf(id)) && PRE(id).every((p) => p === cur || past(statusOf(p))));
      const inRegion = pth.some((id) => id !== cur && unitOf(id) === unitOf(cur) && now(statusOf(id)));
      const right = !r ? !canOpen && !pth.some((id) => id !== cur && now(statusOf(id))) : r.id !== cur && !past(statusOf(r.id)) &&
        (r.kind === 'opens' ? canOpen && PRE(r.id).includes(cur) && PRE(r.id).every((p) => p === cur || past(statusOf(p))) : r.kind === 'region' ? !canOpen && unitOf(r.id) === unitOf(cur) && now(statusOf(r.id)) : !canOpen && !inRegion && now(statusOf(r.id)));
      if (!right) bad++;
    });
  });
  ok(bad === 0 && count.opens > 0 && count.region > 0, 'nextUp: on the real map, four records, every skill a student can be on (' + bad + ' off)');
  nextTable = Object.keys(count).map((k) => k + ' ' + count[k]).join(', ');
}

// ------------------------------------------------------------------ 11. "Done today. Check again another day." (step C2)
// A skill done today is done for everything the game layer decides: the path, a class's pace, what comes next, the
// rocket and the bosses. Checked against the same record with every such skill done for good, on real events.
{
  const NEXT = '2026-11-12', unitsOf = ['foundations', 'linear-equations', 'quadratics'], F = 'found-integer-add-sub';
  const solve = (st, id, day) => { ['a', 'b', 'c', 'd'].forEach((k) => { st = P.step(cat, st, { type: 'solved', key: id + k, skills: [id], help: [], mixed: true, today: day }, OPT); }); return P.step(cat, st, { type: 'explained', skills: [id], named: true, today: day }, OPT); };
  const OPT = { config: { done: { spaced: { need: 0 } }, guess: { worked: 0 } } };
  let st = P.init(), todays = 0, bad = [];
  cat.ids.filter((id) => cat.byId[id].unit === 'foundations').forEach((id) => { st = solve(st, id, DAY); });
  const real = (id) => P.status(cat, st, id, DAY, OPT), asDone = (id) => { const s = real(id); return s === 'today' ? 'done' : s; };
  todays = cat.ids.filter((id) => real(id) === 'today').length;
  ok(todays >= 15, 'step C2: a day of clean solves leaves skills "done today" on the real map (' + todays + ')');
  const pthA = GM.path(cat.ids, w, real), pthB = GM.path(cat.ids, w, asDone);
  if (JSON.stringify(pthA) !== JSON.stringify(pthB) || pthA.some((id) => real(id) === 'today')) bad.push('path');
  unitsOf.forEach((u) => { if (JSON.stringify(GM.pace(pthA, { unit: u, cat, statusOf: real })) !== JSON.stringify(GM.pace(pthB, { unit: u, cat, statusOf: asDone }))) bad.push('pace ' + u); });
  cat.ids.filter((id) => real(id) === 'open' || real(id) === 'working').forEach((id) => { if (JSON.stringify(GM.nextUp(id, { cat, statusOf: real, path: pthA })) !== JSON.stringify(GM.nextUp(id, { cat, statusOf: asDone, path: pthB }))) bad.push('nextUp ' + id); });
  ok(bad.length === 0, 'step C2: the path, a class unit\'s pace and "next on your path" take a skill done today as done (' + bad.slice(0, 4).join(', ') + ')');
  // the rocket's parts and the save code count it: snapshot() lists it, with the mark that one more day is to come
  const snap = P.snapshot(cat, st, OPT);
  ok(snap.done.length === cat.ids.filter((id) => P.isDone(real(id))).length && GM.rocketParts(snap.done.length) > 0 && snap.done.indexOf(F) >= 0 && snap.again.indexOf(F) >= 0, 'step C2: the rocket and the save code count a skill done today (' + snap.done.length + ')');
  // the next day: ready for a refresh, still done, and the path does not move back onto it
  const next = (id) => P.status(cat, st, id, NEXT, OPT);
  ok(next(F) === 'refresh' && GM.path(cat.ids, w, next).indexOf(F) < 0, 'step C2: the next day it is ready for a refresh and never back on the path');
}

fails.slice(0, 30).forEach((f) => console.log('FAIL game: ' + f));
console.log('"Next on your path" beside "You are here", four records: ' + nextTable);
console.log('Class pacing over 4 records × ' + paceUnits + ' units: ' + paceTable);
console.log(`Game layer: Regents weights from NYSED (N ${(mids.N / midTotal * 100).toFixed(1)}%, A ${(mids.A / midTotal * 100).toFixed(1)}%, F ${(mids.F / midTotal * 100).toFixed(1)}%, S ${(mids.S / midTotal * 100).toFixed(1)}%), streaks, abilities, 5 boss problems; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
