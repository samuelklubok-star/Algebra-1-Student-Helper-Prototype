/*
 * Checks the check-up (src/diagnostic.js, T3) in Node.
 * Usage: node test/diagnostic.js
 *
 *  - the plan: which skills it asks about (those that can be finished now and have a non-word problem), one problem
 *    each, never the same problem twice; the engine accepts each problem's own final answer as finished;
 *  - the walk: never asks about a decided skill, never more than maxQuestions, answer() never changes the record it
 *    is given; a right answer decides everything under it, "not yet" everything over it;
 *  - 600 simulated students (what they know is closed downward): no skill is ever marked known that the student
 *    doesn't know; with no cap every askable skill is decided right in at most 50 questions; with the config's cap
 *    (17) at least 80% are decided right on average (about 85% over part 2's 79 skills; a skill left undecided is
 *    never marked done); a student who knows everything, or nothing, or says "not sure" to everything;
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
ok(plan.ids.length === 79, `79 skills to ask about (${plan.ids.length}; 52 before part 2, 37 before section 5's pool)`);
ok(plan.maxQuestions === CFG.diagnostic.maxQuestions && plan.maxQuestions * plan.secondsEach <= 10 * 60, 'about 10 minutes at most');
const notAsked = cat.ids.filter((id) => cat.byId[id].canFinish && !plan.item[id]);
// part 2's story-only skills (their every problem is a story with a hidden target) join the four from part 1
ok(notAsked.sort().join() === 'exp-solve-table-graph,exp-write-context,lin-create-equation,lin-ineq-create,lin-interpret-solution,linf-graph-intercepts,linf-model,quad-create-equation,quad-zeros-factors,seq-arith-find-n,seq-arith-write,sys-create,sys-linquad-solve', `skills that can be finished but have no non-word problem (the page asks the story ones from the item pool): ${notAsked}`);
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
    (knows.has(q) && !sayNotSure ? plan.under[q] : plan.over[q]).forEach((x) => ok(Object.prototype.hasOwnProperty.call(nx.decided, x), `answer on ${q} decides ${x}`));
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
ok(maxFull <= 50, `with no cap, every askable skill is decided in at most 50 questions (${maxFull}; 30 before part 2's 79 skills)`);
ok(maxCapQ <= CFG.diagnostic.maxQuestions, `never more than ${CFG.diagnostic.maxQuestions} questions (${maxCapQ})`);
// with part 2's content the map has 79 askable skills in 29 separate tops; 17 questions decide about 85% of them (90% before
// part 2); a skill left undecided is never marked done, it just stays open to practice
ok(accCap / N >= 0.8, `with the cap, at least 80% decided right on average (${(accCap / N * 100).toFixed(1)}%)`);
const everything = walk(new Set(plan.ids), 0);
const tops = plan.ids.filter((id) => !plan.over[id].length).length;
ok(everything.res.known.filter((id) => plan.item[id]).length >= plan.ids.length * 0.6 && everything.st.asked.length <= CFG.diagnostic.maxQuestions,
  `a student who knows everything: ${everything.res.known.filter((id) => plan.item[id]).length} of ${plan.ids.length} known in ${everything.st.asked.length} questions (${tops} skills have nothing over them)`);
const nothing = walk(new Set(), 0);
ok(nothing.res.known.length === 0 && nothing.res.notYet.length === plan.ids.length, `a student who knows nothing: nothing marked, all decided in ${nothing.st.asked.length} questions`);
const unsure = walk(new Set(plan.ids), 0, true);
ok(unsure.res.known.length === 0, '"not sure" to everything: nothing marked');
// result: everything under a known skill on the whole map, coming-soon skills too
// a skill with a coming-soon skill under it (with section 5's pool every skill under lin-distribute can be finished)
const underOf = (id) => { const u = new Set(); (function down(k) { (cat.byId[k].prerequisites || []).forEach((p) => { if (!u.has(p)) { u.add(p); down(p); } }); }(id)); return u; };
const KNOWN = plan.ids.find((id) => [...underOf(id)].some((x) => !cat.byId[x].canFinish)) || 'lin-distribute';
const one = G.answer(plan, G.init(), KNOWN, true);
const r1 = G.result(plan, one);
const allUnder = underOf(KNOWN);
ok(r1.known.length === allUnder.size + 1 && [...allUnder].every((x) => r1.known.includes(x)), `a right answer on ${KNOWN} marks it and all ${allUnder.size} skills under it`);
ok(r1.known.some((x) => !cat.byId[x].canFinish), 'coming-soon skills under a known one are marked known too');
const stopped = G.stop(one);
ok(G.next(plan, stopped) === null && G.result(plan, stopped).known.length === r1.known.length, 'stop: no more questions, what was found stays');
ok(G.answer(plan, one, 'no-such-skill', true).asked.length === 1 && G.answer(plan, one, 'lin-distribute', false).asked.length === 1, 'unknown or decided skills are ignored');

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

fails.slice(0, 40).forEach((f) => console.log('FAIL diagnostic: ' + f));
console.log(`Check-up: ${plan.ids.length} skills to ask about, ${N} simulated students (no false credit, all decided in ≤ ${maxFull} questions, ${(accCap / N * 100).toFixed(1)}% right with the cap of ${CFG.diagnostic.maxQuestions}); ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
