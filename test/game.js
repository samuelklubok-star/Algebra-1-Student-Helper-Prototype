/*
 * Checks the game layer (src/game.js, T5) in Node.
 * Usage: node test/game.js
 *
 *  - Regents weights: only Algebra I skills, by their first AI- standard, adding up to 100, each category's share the
 *    middle of the NYSED range in src/tree-config.js; "Regents ready" from done skills;
 *  - the path: open skills first, bigger Regents share first, never a done or coming-soon skill;
 *  - XP for each kind; the streak day by day, freeze days used and earned, a lapsed streak; nothing given is changed;
 *  - abilities by skill, the rocket's parts, the bosses (locked, ready, launched), the quest;
 *  - every boss problem is original (not a practice problem), and the engine finishes it with a worked answer;
 *  - every ability and launch has a bit in the save code;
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

// ------------------------------------------------------------------ 2. the path
const st0 = P.init(), statusOf = (prog) => (id) => P.status(cat, prog, id, DAY);
const p0 = GM.path(cat.ids, w, statusOf(st0));
ok(p0.length > 0 && p0.every((id) => ['open', 'working', 'locked'].includes(statusOf(st0)(id))), 'the path holds only skills to work on');
const firstLocked = p0.findIndex((id) => statusOf(st0)(id) === 'locked');
ok(firstLocked > 0 && p0.slice(0, firstLocked).every((id) => statusOf(st0)(id) !== 'locked') && p0.slice(firstLocked).every((id) => statusOf(st0)(id) === 'locked'), 'open skills before locked ones');
for (let i = 1; i < firstLocked; i++) ok((w[p0[i - 1]] || 0) >= (w[p0[i]] || 0), `bigger Regents share first (${p0[i - 1]}, ${p0[i]}); open foundations without a share come in map order`);
ok(!p0.some((id) => !cat.byId[id].canFinish), 'no coming-soon skill on the path');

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

fails.slice(0, 30).forEach((f) => console.log('FAIL game: ' + f));
console.log(`Game layer: Regents weights from NYSED (N ${(mids.N / midTotal * 100).toFixed(1)}%, A ${(mids.A / midTotal * 100).toFixed(1)}%, F ${(mids.F / midTotal * 100).toFixed(1)}%, S ${(mids.S / midTotal * 100).toFixed(1)}%), streaks, abilities, 5 boss problems; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
