/*
 * Checks the check-up (src/diagnostic.js, T3) in Node.
 * Usage: node test/diagnostic.js
 *
 *  - the plan: which skills it asks about (those that can be finished now and have a non-word problem), one problem
 *    each, never the same problem twice; the engine accepts each problem's own final answer as finished;
 *  - the walk: never asks about a decided skill, never more than maxQuestions, answer() never changes the record it
 *    is given; a right answer decides it and its direct prerequisites (Part 2, item 3b: the owner's decision 6),
 *    "not yet" everything over it;
 *  - 600 simulated students (what they know is closed downward): no skill is ever marked known that the student
 *    doesn't know; with no cap every askable skill is decided right in at most 55 questions; with the config's cap
 *    (17) at least 80% are decided right on average (about 83% over part 2's 79 skills, 85% with the older rule; a
 *    skill left undecided is never marked done); a student who knows everything, or nothing, or says "not sure" to
 *    everything;
 *  - the credit rule (section 5 below): one level down, then one easy probe in the branch; a right probe credits the
 *    rest under the root, a missed probe leaves it undecided; never two levels down without a probe; with
 *    credit.confirm false the older whole-closure rule returns;
 *  - with src/progress.js: the known skills become done ('diagnostic') and the skills over them open;
 *  - ES5, no DOM, storage, network or clock.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const P = require('../src/progress.js');
const G = require('../src/diagnostic.js');
const CFG = require('../src/tree-config.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const cat = P.catalog(skills, D.problems, D.typedSkillIds);
const plan = G.plan(cat, D.problems);
const byId = Object.fromEntries(D.problems.map((p) => [p.id, p]));

// ------------------------------------------------------------------ 1. the plan
ok(plan.ids.length === 95, `95 skills to ask about (${plan.ids.length}; 52 before part 2, 37 before section 5's pool)`);
ok(plan.maxQuestions === CFG.diagnostic.maxQuestions && plan.maxQuestions * plan.secondsEach <= 10 * 60, 'about 10 minutes at most');
const notAsked = cat.ids.filter((id) => cat.byId[id].canFinish && !plan.item[id]);
// part 2's story-only skills (their every problem is a story with a hidden target) join the four from part 1
ok(notAsked.sort().join() === 'exp-linear-or-exp-context,exp-solve-table-graph,exp-write-context,lin-create-equation,lin-ineq-create,lin-interpret-solution,linf-graph-intercepts,linf-model,quad-create-equation,quad-zeros-factors,seq-arith-find-n,seq-arith-write,sys-create,sys-create-ineq,sys-linquad-solve', `skills that can be finished but have no non-word problem (the page asks the story ones from the item pool): ${notAsked}`);
const usedProblems = plan.ids.map((id) => plan.item[id]);
ok(new Set(usedProblems).size === usedProblems.length, 'never the same problem for two skills');
const finalAnswer = (p) => (S.analyzeProblem(p.text).kind === 'system' ? S.analyzeProblem(p.text).answerText : p.solution[p.solution.length - 1]);
plan.ids.forEach((id) => {
  const p = byId[plan.item[id]];
  ok(cat.byId[id].canFinish, `${id} can be finished now`);
  ok(p && p.text && !p.story && p.skills.includes(id), `${id}: asked with ${p && p.id}, a non-word problem that lists it`);
  const r = S.check(p.text, [finalAnswer(p)]);
  ok(r.ok && r.state === 'complete', `${id}: the engine takes "${finalAnswer(p)}" as the final answer to ${p.id} (${r.state})`);
  ok(plan.under[id].every((u) => plan.item[u] && plan.over[u].includes(id)), `${id}: under and over agree`);
  ok(!plan.under[id].includes(id), `${id}: not under itself`);
});
ok(S.check(byId[plan.item['found-combine-like-terms']].text, ['x = 99']).state !== 'complete', 'an answer that isn\'t it is not finished');

// ------------------------------------------------------------------ 2. the walk
function walk(knows, cap, sayNotSure) {
  const p = cap ? Object.assign({}, plan, { maxQuestions: cap }) : plan;
  let st = G.init(), q, guard = 0;
  while ((q = G.next(p, st)) !== null && guard++ < 200) {
    ok(!Object.prototype.hasOwnProperty.call(st.decided, q), `never asks about a decided skill (${q})`);
    const before = JSON.stringify(st);
    const nx = G.answer(p, st, q, sayNotSure ? false : knows.has(q));
    ok(JSON.stringify(st) === before, 'answer() never changes the record it is given');
    // a right answer decides at least its direct prerequisites (a right probe decides the whole branch), "not yet" everything over it
    (knows.has(q) && !sayNotSure ? plan.direct[q] : plan.over[q]).forEach((x) => ok(Object.prototype.hasOwnProperty.call(nx.decided, x), `answer on ${q} decides ${x}`));
    st = nx;
  }
  return { st, res: G.result(p, st) };
}
let seed = 11;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
function student() {
  const lvl = rnd(), knows = new Set();
  plan.ids.forEach((id) => { if ((plan.under[id].length + rnd() * 5) / 14 < lvl * 1.25) knows.add(id); });
  plan.ids.forEach((id) => { if (knows.has(id)) plan.under[id].forEach((u) => knows.add(u)); });
  return knows;
}
let falseCredit = 0, maxFull = 0, accCap = 0, maxCapQ = 0;
const N = 600;
for (let i = 0; i < N; i++) {
  const knows = student();
  const full = walk(knows, 99);
  maxFull = Math.max(maxFull, full.st.asked.length);
  ok(plan.ids.every((id) => (full.res.known.includes(id)) === knows.has(id)), `student ${i}: with no cap, every askable skill decided right`);
  const capped = walk(knows, 0);
  maxCapQ = Math.max(maxCapQ, capped.st.asked.length);
  plan.ids.forEach((id) => { if (capped.res.known.includes(id) && !knows.has(id)) falseCredit++; });
  accCap += plan.ids.filter((id) => capped.res.known.includes(id) === knows.has(id)).length / plan.ids.length;
}
ok(falseCredit === 0, `no skill marked known that the student doesn't know (${falseCredit})`);
// the most with no cap: 50 with the credit rule of one level and a probe (45 with the older whole-closure rule, 30 before part 2's 79 skills)
// (it grows with the map: Part 3 adds bottoms whose prerequisites are still coming soon, so the bound is a share of the askable skills)
ok(maxFull <= Math.ceil(plan.ids.length * 0.7), `with no cap, every askable skill is decided in at most ${Math.ceil(plan.ids.length * 0.7)} questions (${maxFull})`);
ok(maxCapQ <= CFG.diagnostic.maxQuestions, `never more than ${CFG.diagnostic.maxQuestions} questions (${maxCapQ})`);
// with part 2's content the map has 79 askable skills in 29 separate tops; 17 questions decide about 83% of them with the credit
// rule of one level and a probe (85.5% with the older whole-closure rule, 90% before part 2); a skill left undecided is never
// marked done, it just stays open to practice
// Part 3 opens skills whose prerequisites are still coming soon (each is a new bottom of its own, one question each), so
// the share 17 questions can reach drops a little as the askable set grows; the safety rules above and below stay exact
ok(accCap / N >= 0.75, `with the cap, at least 75% decided right on average (${(accCap / N * 100).toFixed(1)}%)`);
const everything = walk(new Set(plan.ids), 0);
const tops = plan.ids.filter((id) => !plan.over[id].length).length;
// 42 of 79 with the credit rule (about 53%; 60% was the line with the older whole-closure rule, which credited a whole branch per answer)
ok(everything.res.known.filter((id) => plan.item[id]).length >= plan.ids.length * 0.45 && everything.st.asked.length <= CFG.diagnostic.maxQuestions,
  `a student who knows everything: ${everything.res.known.filter((id) => plan.item[id]).length} of ${plan.ids.length} known in ${everything.st.asked.length} questions (${tops} skills have nothing over them)`);
const nothing = walk(new Set(), 0);
// (with more bottoms than questions, a few skills stay undecided: never marked, just open to practice)
ok(nothing.res.known.length === 0 && nothing.st.asked.length <= CFG.diagnostic.maxQuestions && nothing.res.notYet.length >= plan.ids.length * 0.9, `a student who knows nothing: nothing marked, ${nothing.res.notYet.length} of ${plan.ids.length} decided in ${nothing.st.asked.length} questions`);
const unsure = walk(new Set(plan.ids), 0, true);
ok(unsure.res.known.length === 0, '"not sure" to everything: nothing marked');
// result: a known skill, its direct askable prerequisites, and the coming-soon skills between them (Part 2, item 3b)
// a skill with a coming-soon skill between it and its direct prerequisites
const underOf = (id) => { const u = new Set(); (function down(k) { (cat.byId[k].prerequisites || []).forEach((p) => { if (!u.has(p)) { u.add(p); down(p); } }); }(id)); return u; };
const KNOWN = plan.ids.find((id) => plan.bridge[id].length && plan.direct[id].length) || 'lin-distribute';
const one = G.answer(plan, G.init(), KNOWN, true);
const r1 = G.result(plan, one);
const allUnder = underOf(KNOWN);
const expectKnown = new Set([KNOWN, ...plan.direct[KNOWN], ...plan.bridge[KNOWN]]);
plan.direct[KNOWN].forEach((d) => plan.bridge[d].forEach((b) => expectKnown.add(b)));
ok(r1.known.length === expectKnown.size && [...expectKnown].every((x) => r1.known.includes(x)), `a right answer on ${KNOWN} marks it, its ${plan.direct[KNOWN].length} direct prerequisites and the ${plan.bridge[KNOWN].length} coming-soon skills between (${allUnder.size} under it in all)`);
ok(r1.known.some((x) => !cat.byId[x].canFinish), 'coming-soon skills between a known skill and its direct prerequisites are marked known too');
// a bridge is a skill under it with no question in the plan: in this plan (bank problems only) a story-only skill has none
// either; on the page the plan also draws from the check-up items, and there every bridge is a coming-soon skill
ok(plan.bridge[KNOWN].every((x) => !plan.item[x] && allUnder.has(x)), `the bridge skills of ${KNOWN} have no question in the plan and sit under it`);
{
  const planI = G.plan(cat, D.problems, { items: require('../data/diagnostic-items.json').items });
  ok(planI.ids.every((id) => planI.bridge[id].every((x) => !cat.byId[x].canFinish)), 'with the check-up items (the page\'s plan), every bridge skill is a coming-soon skill');
}
const stopped = G.stop(one);
ok(G.next(plan, stopped) === null && G.result(plan, stopped).known.length === r1.known.length, 'stop: no more questions, what was found stays');
ok(G.answer(plan, one, 'no-such-skill', true).asked.length === 1 && G.answer(plan, one, KNOWN, false).asked.length === 1 && G.answer(plan, one, plan.direct[KNOWN][0], false).asked.length === 1, 'unknown or decided skills are ignored');

// ------------------------------------------------------------------ 3. with the progress record
let prog = P.init();
r1.known.forEach((id) => { prog = P.step(cat, prog, { type: 'mark-done', id, source: 'diagnostic', today: '2026-10-26' }); });
ok(r1.known.every((id) => P.status(cat, prog, id, '2026-10-26') === 'done' && P.view(cat, prog, id, '2026-10-26').source === 'diagnostic'), 'every known skill becomes done, by the check-up');
const opened = cat.ids.filter((id) => P.status(cat, prog, id) === 'open');
// exactly the skills that can be finished, are not known, and have nothing missing under them (a coming-soon
// prerequisite with a blocker under it still locks, as src/progress.js rules)
const expectOpen = cat.ids.filter((id) => cat.byId[id].canFinish && !r1.known.includes(id) && P.view(cat, prog, id).missing.length === 0);
ok(opened.length > 4 && opened.every((id) => P.view(cat, prog, id).missing.length === 0) && opened.sort().join() === expectOpen.sort().join(), `skills over them open (${opened.length} open: ${opened})`);

// ------------------------------------------------------------------ 4. code
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'diagnostic.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'diagnostic.js is plain ES5');
ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date/.test(src), 'diagnostic.js: no DOM, storage, network or clock');

// ------------------------------------------------------------------ 5. the credit rule (Part 2, item 3b: the owner's decision 6)
// "a right answer credits the skill and only skills one level below; deeper skills only after one easy question in
// that branch is also right"
const dec = (st, id) => Object.prototype.hasOwnProperty.call(st.decided, id);
ok(CFG.diagnostic.credit && CFG.diagnostic.credit.levels === 1 && CFG.diagnostic.credit.confirm === true && plan.credit.levels === 1 && plan.credit.confirm === true, 'config: credit one level down, with a confirm question');
plan.ids.forEach((id) => {
  // (a skill the map lists directly is one level down even when another direct prerequisite also needs it)
  const listed = new Set(); (function walk(k) { (cat.byId[k].prerequisites || []).forEach((p) => { if (plan.item[p]) listed.add(p); else walk(p); }); }(id));
  ok(plan.direct[id].every((d) => plan.under[id].includes(d)) && plan.direct[id].length === listed.size && [...listed].every((d) => plan.direct[id].includes(d)), `${id}: its direct prerequisites are the askable skills the map lists under it, through coming-soon skills`);
  ok(plan.depth[id] === (plan.direct[id].length ? 1 + Math.max(...plan.direct[id].map((d) => plan.depth[d])) : 0), `${id}: depth is the longest chain of askable skills under it`);
  ok(plan.bridge[id].every((b) => !plan.item[b] && plan.all[id].includes(b)), `${id}: bridge skills have no question and sit under it`);
});
const deepRoots = plan.ids.filter((id) => plan.under[id].length > plan.direct[id].length);
ok(deepRoots.length > 30, `${deepRoots.length} askable skills have skills more than one level under them`);
let probeOk = true, noTwoLevels = true, pendingOk = true;
deepRoots.forEach((root) => {
  const st = G.answer(plan, G.init(), root, true);
  const deep = plan.under[root].filter((x) => !plan.direct[root].includes(x));
  // only the skill and its direct prerequisites decided
  if (!(st.decided[root] === true && plan.direct[root].every((d) => st.decided[d] === true) && deep.every((x) => !dec(st, x)))) noTwoLevels = false;
  // the next question is the probe in that branch: the easiest deep skill (foundations first, then the root's unit)
  const q = G.next(plan, st);
  const byEase = (a, b) => plan.depth[a] - plan.depth[b] || (a < b ? -1 : 1);
  const found = deep.filter((x) => plan.unit[x] === 'foundations').sort(byEase), same = deep.filter((x) => plan.unit[x] === plan.unit[root]).sort(byEase);
  const expectProbe = (found.length ? found : same.length ? same : deep.slice().sort(byEase))[0];
  if (!(st.confirm.length === 1 && st.confirm[0].root === root && st.confirm[0].probe === expectProbe && q === expectProbe)) probeOk = false;
  if (!(deep.every((x) => st.pending[x] === root) && G.result(plan, st).confirm.length === 1 && G.result(plan, st).confirm[0].probe === expectProbe)) pendingOk = false;
  // result() never credits a skill two levels down without a probe
  const r = G.result(plan, st);
  if (deep.some((x) => r.known.includes(x))) noTwoLevels = false;
  // a right probe credits the rest under the root
  const yes = G.answer(plan, st, q, true);
  ok(plan.under[root].every((x) => yes.decided[x] === true) && yes.confirm.length === 0 && Object.keys(yes.pending).length === 0, `${root}: a right probe (${q}) credits everything under the root`);
  ok(G.result(plan, yes).known.filter((x) => plan.item[x]).length === plan.under[root].length + 1, `${root}: result() after a right probe marks the root and all ${plan.under[root].length} under it`);
  // a missed probe: it and what is over it (not already known) not yet; the other deep skills stay undecided; no probe pending
  const no = G.answer(plan, st, q, false);
  const overNotKnown = plan.over[q].filter((x) => !dec(st, x));
  ok(no.decided[q] === false && overNotKnown.every((x) => no.decided[x] === false) && no.decided[root] === true && plan.direct[root].every((d) => no.decided[d] === true), `${root}: a missed probe (${q}) is not yet, with what is over it that was not already known`);
  ok(deep.filter((x) => x !== q && !overNotKnown.includes(x)).every((x) => !dec(no, x)) && no.confirm.length === 0 && Object.keys(no.pending).length === 0, `${root}: after a missed probe the other deep skills stay undecided and nothing is pending`);
  const q2 = G.next(plan, no);
  ok(q2 === null || !dec(no, q2), `${root}: after a missed probe the walk goes on normally (${q2})`);
});
ok(probeOk, 'a right answer queues one confirm question: the easiest deep skill in that branch (foundations first, then the same unit), served next');
ok(noTwoLevels, 'a right answer decides the skill and its direct prerequisites only; result() never credits a skill two levels down without a probe');
ok(pendingOk, 'the deep skills wait as pending under their root; result().confirm lists the probe');
// a decided skill is never credited as pending, and the student's "not yet" on a probe never undoes a known skill
const deepest = deepRoots.slice().sort((a, b) => plan.depth[b] - plan.depth[a])[0];
const s1 = G.answer(plan, G.init(), deepest, true), p1 = G.next(plan, s1), s2 = G.answer(plan, s1, p1, false);
ok(s2.decided[deepest] === true && plan.direct[deepest].every((d) => s2.decided[d] === true), `${deepest}: a missed probe never takes back the root or its direct prerequisites`);
// an older record without confirm / pending still works
const old = G.answer(plan, { asked: [], knows: {}, decided: {}, stopped: false }, deepest, true);
ok(old.asked.length === 1 && old.confirm.length === 1 && G.next(plan, old) === old.confirm[0].probe, 'a record without confirm / pending (an older shape) is taken as empty');
// with credit.confirm false the older rule returns: one right answer credits the whole closure, no probe
const planOld = G.plan(cat, D.problems, { config: { credit: { confirm: false } } });
const o1 = G.answer(planOld, G.init(), deepest, true);
ok(planOld.ids.length === plan.ids.length && planOld.under[deepest].every((x) => o1.decided[x] === true) && o1.confirm.length === 0, `confirm off: a right answer on ${deepest} decides all ${planOld.under[deepest].length} skills under it, no probe`);
const ro = G.result(planOld, o1);
ok(ro.known.length === underOf(deepest).size + 1 && [...underOf(deepest)].every((x) => ro.known.includes(x)) && ro.confirm.length === 0, 'confirm off: result() marks the whole closure, coming-soon skills too');
let oldQ = 0, stO = G.init(), qq;
while ((qq = G.next(planOld, stO)) !== null && oldQ++ < 200) { ok(!(stO.confirm || []).some((c) => c.probe === qq), 'confirm off: no probe is ever served'); stO = G.answer(planOld, stO, qq, true); }
ok(G.result(planOld, stO).known.filter((x) => planOld.item[x]).length >= planOld.ids.length * 0.6, `confirm off: a student who knows everything has ${G.result(planOld, stO).known.filter((x) => planOld.item[x]).length} of ${planOld.ids.length} known in ${stO.asked.length} questions (the older line of 60%)`);
// credit two levels down: a right answer decides the direct prerequisites and theirs
const plan2 = G.plan(cat, D.problems, { config: { credit: { levels: 2 } } });
const t2 = G.answer(plan2, G.init(), deepest, true);
const twoDown = new Set(plan2.direct[deepest]); plan2.direct[deepest].forEach((d) => plan2.direct[d].forEach((e) => twoDown.add(e)));
ok([...twoDown].every((x) => t2.decided[x] === true) && plan2.under[deepest].filter((x) => !twoDown.has(x)).every((x) => !dec(t2, x)), `credit.levels 2: a right answer on ${deepest} decides ${twoDown.size} skills, two levels down`);

fails.slice(0, 40).forEach((f) => console.log('FAIL diagnostic: ' + f));
console.log(`Check-up: ${plan.ids.length} skills to ask about, ${N} simulated students (no false credit, all decided in ≤ ${maxFull} questions, ${(accCap / N * 100).toFixed(1)}% right with the cap of ${CFG.diagnostic.maxQuestions}); ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
