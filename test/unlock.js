/*
 * Checks the unlock check for a locked skill (src/unlock.js, small steps part 2, section 6) in Node.
 * Usage: node test/unlock.js
 *
 *  - every locked skill at the start of a visit gets a plan: the target first, then its prerequisites that are not done
 *    (nearest first), each with a question whose text the engine reads and whose answer it finishes;
 *  - the question order: the target first, the target again after a right answer, a step down to a prerequisite after a
 *    miss, between minQuestions and maxQuestions questions in all;
 *  - passing: every target question right and at most maxMisses misses opens the skill (an unlock-check event in
 *    src/progress.js, with its own note) and names the prerequisites answered right as covered;
 *  - not passing: a missed prerequisite is the gap; a missed target with the rest right points at the nearest
 *    prerequisite; stopping early never passes;
 *  - a retake gets new questions (the keys asked are skipped) until the pool is used up;
 *  - config overrides; 400 simulated students (a student who knows a set of skills passes when the set covers the
 *    chain, and never passes when they do not know the target); the record holds ids, keys and true / false only; ES5.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const SKILLS = require('../data/skills.json');
const ITEMS = require('../data/diagnostic-items.json').items;
const PG = require('../src/progress.js');
const U = require('../src/unlock.js');
const CFG = require('../src/tree-config.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const cat = PG.catalog(SKILLS, D.problems, D.typedSkillIds);
const today = '2026-10-27';
const opts = { items: ITEMS, problems: D.problems };
const answerOf = (q) => { const m = /^item:.*:(\d+)$/.exec(q.key); if (m) return ITEMS[Number(m[1])].answer; const p = D.problems.find((x) => 'problem:' + x.id === q.key); return p.solution[p.solution.length - 1]; };

// ---------------------------------------------------------------- 1. a plan for every locked skill
const fresh = PG.init();
const locked = cat.ids.filter((id) => PG.status(cat, fresh, id, today) === 'locked');
ok(locked.length >= 40, `${locked.length} skills are locked at the start`);
let readable = 0, questions = 0;
// a question a guess can answer (a `guessKinds` kind: a two-word classification) is never asked (Part 3 review: a coin
// flip opened the skill); a skill whose every question is one gets no unlock check at all
const guessOnly = cat.ids.filter((id) => cat.byId[id].canFinish && ITEMS.some((it) => it.skill === id) &&
  ITEMS.filter((it) => it.skill === id).every((it) => { const Pi = S.analyzeProblem(it.text); return CFG.diagnostic.guessKinds.includes(Pi.guessAs || Pi.kind); }));   // (the engine's guessAs: an association alone, a graph pick)
ok(guessOnly.sort().join() === 'exp-compare-growth,exp-linear-or-exp-context,exp-linear-or-exp-table,expr-interpret-context,found-classify-rational,func-domain-context,func-interpret-notation,func-is-function,linf-interpret,num-classify-sum-product,quad-interpret-context,stat-compare-distributions,stat-correlation-causation,stat-interpret-slope-intercept,stat-scatter-association,stat-shape-center', `skills whose every check-up item is a guess: the classify skills and, since Part 4, the association skill (item 13) and the meaning-question skills (item 14) (${guessOnly})`);
// Part 4: 137 locked at the start (105 before), of which 16 offer no unlock check (5 before): every question of
// a meaning-question skill is a choice among 3 or 4 options, so a guess could open it
ok(locked.length === 137 && locked.length - locked.filter((id) => U.available(cat, fresh, id, opts)).length === 16, `137 locked skills, 16 with only guessable questions (${locked.length}, ${locked.length - locked.filter((id) => U.available(cat, fresh, id, opts)).length}; 105 and 5 before Part 4)`);
const checkable = locked.filter((id) => U.available(cat, fresh, id, opts));
locked.forEach((id) => {
  const P = U.plan(cat, fresh, id, opts);
  Object.keys(P.pool).forEach((sk) => P.pool[sk].forEach((q) => ok(!CFG.diagnostic.guessKinds.includes(S.analyzeProblem(q.text).guessAs || S.analyzeProblem(q.text).kind), `${id} / ${sk}: never a question a guess can answer ("${q.text}")`)));
  ok(P.chain.every((sk) => !guessOnly.includes(sk) || sk === id), `${id}: no guess-only prerequisite in the chain (${P.chain.join(' > ')})`);
  if (guessOnly.includes(id)) {
    ok(!P.ready && !U.available(cat, fresh, id, opts) && U.next(P, U.init()) === null && !U.result(P, U.init()).passed, `${id}: every question is a guess, so no unlock check is offered and none can pass`);
    return;
  }
  ok(P.ready && U.available(cat, fresh, id, opts), `${id}: a fair question for the target, so the check is offered`);
  ok(P.chain[0] === id && P.chain.length >= 2 && P.chain.length <= P.maxQuestions, `${id}: the chain starts with the target and has a prerequisite (${P.chain.join(' > ')})`);
  const under = (x, seen) => { seen = seen || new Set(); cat.byId[x].prerequisites.forEach((q) => { if (!seen.has(q)) { seen.add(q); under(q, seen); } }); return seen; };
  const below = under(id);
  ok(P.chain.slice(1).every((p) => below.has(p)), `${id}: every chain skill is under the target`);
  ok(P.chain.slice(1).every((p) => PG.status(cat, fresh, p, today) !== 'done' && cat.byId[p].canFinish), `${id}: the chain holds skills not done that can be finished`);
  P.chain.forEach((sk) => {
    const list = P.pool[sk];
    ok(list.length >= 1, `${id}: a question for ${sk}`);
    list.slice(0, 3).forEach((q) => {
      questions++;
      const r = S.check(q.text, [answerOf(q)]);
      if (ok(r.ok && r.state === 'complete', `${id} / ${sk}: the engine finishes "${q.text}" with its answer`)) readable++;
    });
  });
});
console.log(`  plans: ${locked.length} locked skills, ${questions} questions checked, ${readable} finished by the engine`);

// ---------------------------------------------------------------- 2. the order and the pass
function run(P, knows) {
  // a student who knows the skills in `knows` answers right on them; returns the final state
  let st = U.init(), guard = 0;
  while (!st.over && guard++ < 20) {
    const id = U.next(P, st);
    if (id === null) break;
    ok(!!U.question(P, st, id), `a question for ${id}`);
    st = U.answer(P, st, id, knows.includes(id));
  }
  return st;
}
{
  const id = 'lin-two-step', P = U.plan(cat, fresh, id, opts);
  ok(P.chain[0] === id && P.chain[1] === cat.byId[id].prerequisites[0], 'lin-two-step: the target, then its direct prerequisite');
  // all right: target, target, then the prerequisites, at least minQuestions, at most maxQuestions
  const st = run(P, P.chain);
  const res = U.result(P, st);
  ok(st.asked[0] === id && st.asked[1] === id, `all right: the target is asked first and again after a right answer (${st.asked.join(', ')})`);
  ok(st.asked.length >= P.minQuestions && st.asked.length <= P.maxQuestions, `all right: ${st.asked.length} questions, between ${P.minQuestions} and ${P.maxQuestions}`);
  ok(res.passed && res.gap === null && res.covered.length >= 1 && res.covered.every((c) => P.chain.includes(c) && c !== id), `all right: passed; covered ${res.covered.join(', ')}`);
  ok(new Set(st.asked.slice(2)).size === st.asked.slice(2).length, 'all right: each prerequisite asked once');
  // the pass opens the skill and marks the covered prerequisites done
  let prog = fresh;
  res.covered.forEach((c) => { prog = PG.step(cat, prog, { type: 'mark-done', id: c, source: 'unlock-check', today }); });
  prog = PG.step(cat, prog, { type: 'unlock-check', id, today });
  const v = PG.view(cat, prog, id, today);
  ok(v.unlocked && v.unlockedBy === 'check' && (v.status === 'open' || v.status === 'locked'), `the pass opens the skill for the visit (unlockedBy check, status ${v.status})`);
  ok(res.covered.every((c) => PG.status(cat, prog, c, today) === 'done'), 'the covered prerequisites are done');
  ok(PG.view(cat, PG.step(cat, prog, { type: 'relock', id }), id, today).unlockedBy === null, 'a relock clears who opened it');
  // one miss on a prerequisite, the target right: still a pass (maxMisses 1)
  const st1 = run(P, P.chain.filter((x) => x !== P.chain[1]));
  const r1 = U.result(P, st1);
  ok(r1.passed === (r1.misses <= P.maxMisses) && r1.misses >= 1, `one prerequisite missed: ${r1.misses} miss, passed ${r1.passed}`);
  // the target missed: never a pass; the gap is the nearest prerequisite not missed, or the missed one
  const st2 = run(P, P.chain.slice(1));
  const r2 = U.result(P, st2);
  // Simplify review K15 (changed on purpose): only the target missed names the target itself, never a skill answered right
  ok(!r2.passed && r2.gap === id && r2.gapIsTarget, `the target missed: not passed, the gap is the target itself (${r2.gap})`);
  ok(st2.asked[0] === id && st2.asked[1] !== id, `a miss steps down to a prerequisite (${st2.asked.join(', ')})`);
  ok(st2.asked.length >= P.minQuestions, `the target missed: still at least ${P.minQuestions} questions (${st2.asked.length})`);
  // a prerequisite missed and the target right twice: the gap is that prerequisite when the misses are too many
  const Pw = U.plan(cat, fresh, 'quad-factor-solve', opts);
  const st3 = run(Pw, [Pw.chain[0]]);
  const r3 = U.result(Pw, st3);
  ok(!r3.passed && r3.gap === Pw.chain[1] && r3.misses >= 2, `every prerequisite missed: not passed, the gap is the first missed (${r3.gap}, ${r3.misses} misses)`);
  // stopping early never passes
  const stopped = U.stop(U.answer(P, U.init(), id, true));
  ok(!U.result(P, stopped).passed && U.next(P, stopped) === null, 'stopping early: not passed, no next question');
  // the record given is never changed
  const s0 = U.init(), s1 = U.answer(P, s0, id, true);
  ok(s0.asked.length === 0 && s1.asked.length === 1, 'answer() returns a new record');
}

// ---------------------------------------------------------------- 3. retakes get new questions
{
  const id = 'lin-distribute';
  let used = {};
  const seenKeys = [];
  for (let k = 0; k < 3; k++) {
    const P = U.plan(cat, fresh, id, Object.assign({ used }, opts));
    const st = run(P, P.chain);
    Object.keys(st.keys).forEach((key) => { seenKeys.push(key); used[key] = true; });
  }
  ok(new Set(seenKeys).size === seenKeys.length, `three retakes ask ${seenKeys.length} different questions`);
  // every item used: the plan falls back to the used items rather than having none
  const all = {};
  ITEMS.forEach((it, k) => { all['item:' + it.skill + ':' + k] = true; });
  D.problems.forEach((p) => { all['problem:' + p.id] = true; });
  const Pall = U.plan(cat, fresh, id, Object.assign({ used: all }, opts));
  ok(Pall.chain.every((sk) => Pall.pool[sk].length >= 1), 'with every question used, the check still has questions (used ones again)');
}

// ---------------------------------------------------------------- 4. config overrides
{
  const id = 'lin-vars-both-sides';
  const P = U.plan(cat, fresh, id, Object.assign({ config: { minQuestions: 2, maxQuestions: 3, targetQuestions: 1, maxMisses: 0 } }, opts));
  ok(P.minQuestions === 2 && P.maxQuestions === 3 && P.targetQuestions === 1 && P.maxMisses === 0 && P.chain.length <= 3, 'the config overrides are taken');
  const st = run(P, P.chain);
  ok(st.asked.filter((x) => x === id).length === 1 && st.asked.length <= 3, `targetQuestions 1, maxQuestions 3: ${st.asked.join(', ')}`);
  const st1 = run(P, P.chain.slice(0, 1).concat(P.chain.slice(2)));
  ok(!U.result(P, st1).passed, 'maxMisses 0: one miss is not a pass');
  ok(U.config.minQuestions === 4 && U.config.maxQuestions === 6 && U.config.targetQuestions === 2 && U.config.maxMisses === 1 && U.config.confirmPrereq === false, 'the defaults are the config file (the confirm question waits for the owner: off)');
  ok(CFG.unlock === U.config, 'the module reads the unlock section of the config');
}

// ---------------------------------------------------------------- 5. simulated students
{
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  let passes = 0, fails2 = 0, wrongPass = 0, wrongFail = 0, gaps = 0;
  for (let k = 0; k < 400; k++) {
    const id = checkable[Math.floor(rnd() * checkable.length)];
    const P = U.plan(cat, fresh, id, opts);
    const knowsTarget = rnd() < 0.5;
    const knows = P.chain.filter((x, i) => i === 0 ? knowsTarget : rnd() < 0.8);
    const st = run(P, knows), res = U.result(P, st);
    ok(st.asked.length <= P.maxQuestions && st.asked.length >= 1, `${id}: at most ${P.maxQuestions} questions`);
    ok(st.asked[0] === id, `${id}: the target comes first`);
    if (res.passed) { passes++; if (!knowsTarget) wrongPass++; }
    // Simplify review K15 (changed on purpose): a miss on a direct prerequisite, asked twice when it can be, is not a pass
    else { fails2++; if (res.gap) gaps++; if (knowsTarget && res.misses <= P.maxMisses && st.asked.length >= P.minQuestions && P.direct.every((d) => !st.asked.includes(d) || knows.includes(d))) wrongFail++; }
    ok(res.covered.every((c) => knows.includes(c)), `${id}: covered prerequisites were answered right`);
    ok(!res.gap || !knows.includes(res.gap) || !st.asked.includes(res.gap) || res.gap === P.chain[1], `${id}: the gap is a missed prerequisite or the nearest one`);
    ok(JSON.stringify(st).length < 2000 && /^\{"asked":\[.*\],"right":\{.*\},"keys":\{.*\},"over":(true|false)\}$/.test(JSON.stringify(st)), `${id}: the record holds ids, keys and true / false only`);
  }
  ok(wrongPass === 0, `no student who misses the target passes (${wrongPass})`);
  ok(wrongFail === 0, `no student who knows the target with at most one miss fails (${wrongFail})`);
  ok(gaps === fails2, `every check not passed names a gap (${gaps} of ${fails2})`);
  console.log(`  students: 400 simulated, ${passes} passed, ${fails2} not yet (each with a gap)`);
}

// ---------------------------------------------------------------- 5b. Simplify review K15: no pass after a missed direct prerequisite
{
  // a direct prerequisite missed once, then right on its second question: a pass; missed twice: not a pass, and it is the gap
  // the confirm question is held for the owner's yes (off in the config): these runs turn it on
  const on = Object.assign({}, opts, { config: { confirmPrereq: true } });
  const id = 'lin-two-step', P = U.plan(cat, fresh, id, on), d = P.direct[0];
  ok(!!d && P.pool[d].length > 1, `${id}: a direct prerequisite (${d}) with a second question`);
  let st = U.init(), guard = 0, seenD = 0;
  while (!st.over && guard++ < 20) { const sk = U.next(P, st); if (sk === null) break; const right = sk === d ? seenD++ > 0 : true; st = U.answer(P, st, sk, right); }
  const ra = U.result(P, st);
  ok(st.asked.filter((x) => x === d).length === 2 && ra.passed, `a slip on ${d}, then right: asked twice, passed (${st.asked.join(', ')})`);
  const st2 = run(P, P.chain.filter((x) => x !== d));
  const rb = U.result(P, st2);
  ok(st2.asked.filter((x) => x === d).length === 2 && !rb.passed && rb.gap === d, `${d} missed twice: not passed, the gap is ${d} (${rb.gap})`);
  // every locked skill, every answer pattern of a student who knows everything but one skill: never a pass with a direct
  // prerequisite's latest answer a miss, and the gap is never a skill whose latest answer was right
  let passBad = 0, gapBad = 0, runs = 0;
  checkable.forEach((sk) => {
    const Q = U.plan(cat, fresh, sk, on);
    Q.chain.forEach((miss) => {
      runs++;
      const s3 = run(Q, Q.chain.filter((x) => x !== miss)), r3 = U.result(Q, s3);
      const last = (x) => { let v = null; s3.asked.forEach((a, i) => { if (a === x) v = !!s3.right[i]; }); return v; };
      if (r3.passed && Q.direct.some((x) => last(x) === false)) passBad++;
      if (!r3.passed && r3.gap && last(r3.gap) === true) gapBad++;
    });
  });
  ok(passBad === 0, `K15: no pass with a direct prerequisite missed (${passBad} of ${runs})`);
  ok(gapBad === 0, `K15: no gap names a skill answered right (${gapBad} of ${runs})`);
  console.log(`  K15: ${runs} one-miss runs over ${checkable.length} skills: ${passBad} passes after a missed direct prerequisite, ${gapBad} gaps on a skill answered right`);
  // every answer pattern (each question right or missed, in order), the confirm question on and off: when the target
  // was never missed, the gap is never the target ("Practice X itself" only after a miss on X); two slips each answered
  // right later name the nearest of them
  let pats = 0, targetBlamed = 0;
  [on, opts].forEach((o) => checkable.forEach((sk) => {
    const Q = U.plan(cat, fresh, sk, o);
    for (let mask = 0; mask < 64; mask++) {
      let s4 = U.init(), k = 0;
      while (!s4.over && k < 6) { const nx = U.next(Q, s4); if (nx === null) break; s4 = U.answer(Q, s4, nx, !((mask >> k) & 1)); k++; }
      const r4 = U.result(Q, s4);
      if (r4.passed) continue;
      pats++;
      const tMissed = s4.asked.some((a, i) => a === Q.target && !s4.right[i]);
      if (!tMissed && r4.gap === Q.target && s4.asked.some((a, i) => a !== Q.target && !s4.right[i])) targetBlamed++;
    }
  }));
  ok(targetBlamed === 0, `K15: the target is never the gap when only its prerequisites were missed (${targetBlamed} of ${pats} failing patterns)`);
  // the switch: confirmPrereq false brings back the older pass mark (no second question, a missed prerequisite may pass)
  const Po = U.plan(cat, fresh, id, Object.assign({ config: { confirmPrereq: false } }, opts));
  const so = run(Po, Po.chain.filter((x) => x !== d));
  ok(so.asked.filter((x) => x === d).length === 1 && U.result(Po, so).passed === (U.result(Po, so).misses <= Po.maxMisses), `confirmPrereq false: ${d} asked once, the older pass mark (${so.asked.join(', ')})`);
}

// ---------------------------------------------------------------- 5b. never a warm-up (step A2)
// A warm-up (`warmOnly`) is arithmetic a skill leans on, not its question: never in a pool, also when every check-up item
// is used and the plan falls back to practice problems
{
  const warmIds = new Set(D.problems.filter((p) => p.warmOnly).map((p) => 'problem:' + p.id)), used = {};
  ITEMS.forEach((it, k) => { used['item:' + it.skill + ':' + k] = true; });
  const flagless = D.problems.map((p) => (p.warmOnly ? Object.assign({}, p, { warmOnly: undefined }) : p));
  let bad = 0, would = 0, pools = 0;
  locked.forEach((id) => [{}, used].forEach((u) => {
    const Pw = U.plan(cat, fresh, id, { items: ITEMS, problems: D.problems, used: u }), Pf = U.plan(cat, fresh, id, { items: ITEMS, problems: flagless, used: u });
    Object.keys(Pw.pool).forEach((sk) => { pools++; bad += Pw.pool[sk].filter((q) => warmIds.has(q.key)).length; });
    Object.keys(Pf.pool).forEach((sk) => { would += Pf.pool[sk].filter((q) => warmIds.has(q.key)).length; });
  }));
  ok(warmIds.size > 0 && pools > 100 && bad === 0, `no unlock check holds a warm-up (${bad} in ${pools} pools)`);
  ok(would > 0, `and without the flag some would (${would}: the check can fail)`);
}

// ---------------------------------------------------------------- 6. plain ES5, no DOM
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'unlock.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'unlock.js is plain ES5');
  ok(!/document\.|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), 'unlock.js: no DOM, storage, network or clock');
}

fails.slice(0, 40).forEach((f) => console.log('FAIL unlock: ' + f));
console.log(`Unlock check: ${locked.length} locked skills planned (${checkable.length} offer the check; ${locked.length - checkable.length} have only guessable questions), 400 simulated students; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
