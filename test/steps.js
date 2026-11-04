/*
 * Checks "What's next?" (src/steps.js, small steps part 1, section 2) in Node.
 * Usage: node test/steps.js
 *
 *  - for every problem in the bank and every correct prefix of its solution, the plan names a move (or says the work
 *    is finished when the engine does), the highlighted part is a piece of the line and never the answer, the menu
 *    holds the right move among 3 or 4 in a seeded order, the picture choice names a kind, and the example is a
 *    different problem with different numbers that the engine finishes step by step;
 *  - leak tests: every word of every level, in English and Spanish (the level sentences, the move names, the "why"
 *    sentence, the example's problem and steps) passes StepCheck.leakCheck and never holds the student's next
 *    solution line or the answer;
 *  - the config file holds the numbers; ES5, no DOM, storage, network or clock.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const ST = require('../src/steps.js');
const CFG = require('../src/steps-config.js');
const MOVES = require('../data/moves.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const moveById = Object.fromEntries(MOVES.map((m) => [m.id, m]));
const fill = (tpl, params) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (params && params[k] != null ? params[k] : '{' + k + '}'));
const t = (lang, key, params) => fill(lang === 'es' ? (T.es[key] || T.en[key]) : T.en[key], params);

let plans = 0, finished = 0, examples = 0, leakChecks = 0, sameAcrossSeeds = 0;
// a word holds a line when the line appears whole in it (not "x = 2" inside "5x = 25"), spaces aside
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const holdsLine = (w, line) => { const l = String(line).replace(/\s+/g, ''); return l.length > 3 && new RegExp('(^|[^0-9a-z.])' + esc(l) + '($|[^0-9a-z.])', 'i').test(String(w).replace(/\s+/g, '')); };
const byMove = {};
D.problems.forEach((p) => {
  const text = p.target || p.text, word = !!p.story, P = S.analyzeProblem(text);
  if (!ok(P.ok, `${p.id}: reads`)) return;
  const sol = p.solution, leakOpts = word ? { model: p.target } : undefined;
  for (let i = 0; i <= sol.length; i++) {
    const from = i === 0 ? null : sol[i - 1], lines = sol.slice(0, i), where = `${p.id} from ${from || 'the problem'}`;
    const pl = ST.plan(P, from, { word, lines });
    plans++;
    const engineDone = S.check(text, lines, word ? { word: true } : undefined).state === 'complete';
    // a graph phrase (function notation, "How does the graph of g compare to the graph of f?") has no move to plan, by
    // design (the hand case below): no plan is the right answer there, before and after the phrase
    if (P.kind === 'func' && P.mode === 'compare') { ok(!pl.ok, `${where}: a graph-phrase problem plans nothing`); continue; }
    if (!pl.ok) {
      ok(pl.reason === 'finished' && engineDone, `${where}: no plan (${pl.reason}); the engine says ${engineDone ? 'finished' : 'not finished'}`);
      if (pl.reason === 'finished') finished++;
      continue;
    }
    ok(!engineDone, `${where}: a plan (${pl.move}) although the work is finished`);
    ok(!!moveById[pl.move], `${where}: the move ${pl.move} is in data/moves.json`);
    byMove[pl.move] = (byMove[pl.move] || 0) + 1;
    // level 1: the highlighted part is a piece of the line, never the answer, never the next line
    const part = pl.text.slice(pl.focus.start, pl.focus.end);
    // (a classify story, extension 7: the move is to decide the type, and its hidden target is not the text either)
    // (a meaning question, Part 4 item 14: the move is to say what it means, and nothing of the question is marked) (a graph story, extension 6: plot or draw, nothing of the hidden target marked)
    if (P.kind === 'interpret') ok(pl.kind === 'interpret' && pl.move === 'interpret' && pl.text === '' && pl.focus.start === 0 && pl.focus.end === 0, `${where}: a meaning question: say what it means, nothing marked`);
    else if (word && from == null) ok(((pl.kind === 'word' && pl.move === 'write-equation') || (pl.kind === 'classify' && pl.move === 'classify') || pl.kind === 'data' || pl.kind === 'graph') && pl.text === '', `${where}: a story from the start: write the equation (or decide the type), and its hidden equation is not the text`);
    else ok(pl.focus.start >= 0 && pl.focus.end <= pl.text.length && pl.focus.end > pl.focus.start, `${where}: the focus is inside the line`);
    const next = i < sol.length ? S.normalize(sol[i]) : null;
    ok(!(next && S.normalize(part) === next && part.length < pl.text.length), `${where}: the highlighted part is not the next line`);
    ok(!(P.answerText && pl.focus.end - pl.focus.start < pl.text.length && S.normalize(part) === S.normalize(P.answerText)), `${where}: the highlighted part is not the answer`);
    // level 2: the menu
    const m = ST.menu(pl, 7, CFG.next.menuSize);
    ok(m.length >= 3 && m.length <= CFG.next.menuSize && m.includes(pl.move) && new Set(m).size === m.length && m.every((id) => moveById[id]), `${where}: a menu of 3 to ${CFG.next.menuSize} moves holding ${pl.move} (${m})`);
    ok(ST.menu(pl, 7, CFG.next.menuSize).join() === m.join() && ([8, 9, 10, 11].some((sd) => ST.menu(pl, sd, CFG.next.menuSize).join() !== m.join()) || m.length < 3), `${where}: the order depends on the seed`);
    // level 3: a picture kind
    const vis = ST.visual(pl);
    // (a data list, Part 4 item 13: the dot plot of the data, whatever the line)
    ok(vis === null || (typeof vis.model === 'string' && vis.line === (pl.kind === 'data' ? pl.dataLine : pl.text)), `${where}: the picture choice names a kind`);
    // level 4: the example
    const ex = ST.example(pl, P, 3);
    // a one-word classification (extension 7) gets no example of the move: the leak guard refuses one that ends on the
    // student's word, so every example would end on the other word, and that pattern would give the answer away
    if (P.kind === 'classify' || (P.kind === 'data' && P.guessAs) || P.kind === 'graph') ok(ex === null, `${where}: no example for a one-word classification or a graph`);   // (an association alone, Part 4 item 13, too; a graph's worked examples show the whole graph)
    // a meaning question (Part 4, item 14) has its skill's own worked examples (src/examples.js), never a template one
    else if (P.kind === 'interpret') ok(ex === null, `${where}: no template example for a meaning question`);
    else if (ok(!!ex, `${where}: an example for ${pl.move}`)) {
      examples++;
      const v = S.verifyExample(ex.problem, ex.steps, P);
      ok(v.ok, `${where}: the example "${ex.problem}" checks out (${v.reason})`);
      ok(S.normalize(ex.problem) !== S.normalize(text), `${where}: the example is not the student's problem`);
      ok(T.en[ex.point.key] && T.es[ex.point.key], `${where}: the "why" sentence ${ex.point.key} exists in both languages`);
      const others = [4, 5, 6, 7, 8, 9].map((sd) => ST.example(pl, P, sd)).filter(Boolean);
      if (!others.some((e2) => e2.problem !== ex.problem)) sameAcrossSeeds++;
    }
    // the words of every level through the leak guard, in both languages
    ['en', 'es'].forEach((lang) => {
      const words = [from == null ? t(lang, 'nx-l1-problem') : t(lang, 'nx-l1', { n: i }), t(lang, 'nx-l2'), t(lang, 'nx-right'), t(lang, 'nx-wrong'), t(lang, 'nx-l3'), t(lang, 'nx-l4')]
        .concat(m.map((id) => lang === 'es' ? moveById[id].es : moveById[id].name), m.map((id) => lang === 'es' ? moveById[id].descriptionEs : moveById[id].description));
      if (ex) words.push(ex.problem, ...ex.steps, t(lang, ex.point.key, ex.point.params), ex.story ? t(lang, ex.story.key, ex.story.params) : '');
      words.filter(Boolean).forEach((w) => {
        leakChecks++;
        const leak = S.leakCheck(w, P, leakOpts);
        ok(!leak, `${where} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`);
        ok(!(next && holdsLine(w, next)), `${where} (${lang}): "${w}" holds the next line`);
      });
    });
  }
});
ok(sameAcrossSeeds <= examples * 0.2, `other seeds give other numbers for most examples (${sameAcrossSeeds} of ${examples} had only one set of numbers that fits)`);
ok(Object.keys(byMove).length >= 12, `the bank exercises at least 12 moves (${Object.keys(byMove).join(', ')})`);

// the sentences of each level are short and kind
Object.keys(T.en).filter((k) => /^(nx-|why-|copy-|keys-)/.test(k)).forEach((k) => {
  ['en', 'es'].forEach((lang) => {
    const s = t(lang, k);
    ok(s.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length <= 2 && !/\b(wrong|incorrect|failed|incorrecto|mal hecho|fallaste)\b/i.test(s), `${k} (${lang}): at most two sentences, no banned words: "${s}"`);
  });
});

// Hand cases (the owner's review of October 2026): the problem, the line planned from (null: the problem), the move and
// the highlighted part. Exponential equations never get the quadratic formula; an Evaluate problem starts by putting the
// number in (the plan shows the expression alone, the letter marked); a system line with one letter left is planned
// like any one-letter equation; one fraction with a bar is reduced, two fractions get the same bottom first; a filled-in
// quadratic formula is worked out, not started again.
[
  ['Solve 100(2)^h = 3200', null, 'undo-mult-div', '100', 'statement'],
  ['Solve 100(2)^h = 3200', '2^h = 32', 'rewrite-form', '2^h = 32', 'statement'],
  ['Solve 3^x = 81', null, 'rewrite-form', '3^x = 81', 'statement'],
  ['Solve 1.5^t = 2.25', null, 'rewrite-form', '1.5^t = 2.25', 'statement'],
  ['Solve 5^x = 30', null, 'read-table', '5^x = 30', 'statement'],
  ['Solve 100(2)^h = 3200', 'h = 5', null, null, null],   // finished: the letter is alone (with and without the work so far)
  ['Solve 3^x = 81', 'x = 4', null, null, null],
  ['Evaluate 3x + 2 for x = 4', null, 'substitute', 'x', 'expr', '3x + 2'],
  ['Evaluate x² − 2x when x = −3', null, 'substitute', 'x', 'expr', 'x^2 - 2x'],
  ['Evaluate 3x + 2 for x = 4', '3(4) + 2', 'multiply-signed', '3(4)', 'expr'],
  ['Solve the system: y = 2x and x + y = 6', null, 'substitute', 'y = 2x and x + y = 6', 'system'],
  ['Solve the system: y = 2x and x + y = 6', 'x + 2x = 6', 'combine-like-terms', 'x + 2x', 'system'],
  ['Solve the system: y = 2x and x + y = 6', '3x = 6', 'undo-mult-div', '3x', 'system'],
  ['Solve the system: 2x + y = 10 and y = 4', '2x + 4 = 10', 'undo-add-sub', '+ 4', 'system'],
  ['Solve the system: y = 2x and x + y = 6', 'x = 2', 'substitute', 'x = 2', 'system'],
  ['Simplify 12/18', null, 'simplify-number', '12/18', 'expr'],
  ['Simplify 12 ÷ 18', null, 'multiply-signed', '12 / 18', 'expr'],
  ['Simplify 1/4 + 2/4', null, 'add-signed', '1/4 + 2/4', 'expr'],
  ['Simplify 3/5 − 1/5', null, 'add-signed', '3/5 - 1/5', 'expr'],
  ['Simplify 1/4 + 1/3', null, 'rewrite-form', '1/4 + 1/3', 'expr'],
  ['Simplify 1/2 + 1/4', '2/4 + 1/4', 'add-signed', '2/4 + 1/4', 'expr'],
  ['Solve x² − 5x − 14 = 0', 'x = (5 ± √81)/2', 'simplify-number', '(5 ± sqrt(81))/2', 'statement'],
  ['Solve x² − 5x − 14 = 0', 'x = (5 ± 9)/2', 'simplify-number', '(5 ± 9)/2', 'statement'],
  ['Solve x² − 5x − 14 = 0', null, 'factor', 'x^2 - 5x - 14', 'statement'],
  ['Solve x² + 3x − 1 = 0', null, 'quadratic-formula', 'x^2 + 3x - 1', 'statement'],
  // function notation (extension 12): the plan of the plain problem the rule stands for, from the line with the names
  // resolved ("f(3) = 2(3) + 1" plans from 2(3) + 1); finished at the value, the simplified rule or k alone
  ['f(x) = 3x + 2. Find f(4).', null, 'substitute', 'x', 'expr', '3x + 2'],
  ['f(x) = 3x + 2. Find f(4).', 'f(4) = 3(4) + 2', 'multiply-signed', '3(4)', 'expr'],
  ['f(x) = 3x + 2. Find f(4).', 'f(4) = 14', null, null, null],
  ['f(x) = 2x + 1 and g(x) = f(x + 2). Write g(x).', null, 'distribute', '2(x + 2)', 'expr'],
  ['f(x) = 2x + 1 and g(x) = f(x + 2). Write g(x).', 'g(x) = 2x + 4 + 1', 'combine-like-terms', '+ 4 + 1', 'expr'],
  ['f(x) = 2x + 1 and g(x) = f(x + 2). Write g(x).', 'g(x) = 2x + 5', null, null, null],
  ['f(x) = 2x + 1. If g(x) = f(x) + k and g(0) = 6, find k.', '6 = 1 + k', 'undo-add-sub', '1', 'statement'],
  ['f(x) = 2x + 1. If g(x) = f(x) + k and g(0) = 6, find k.', 'k = 5', null, null, null]
].forEach(([text, from, move, part, kind, shown]) => {
  const P = S.analyzeProblem(text), pl = ST.plan(P, from, {}), where = `hand case ${text} from ${from || 'the problem'}`;
  if (move === null) {
    const pl2 = ST.plan(P, from, { lines: [from] });   // the page passes the work so far
    ok(!pl.ok && pl.reason === 'finished' && !pl2.ok && pl2.reason === 'finished', `${where}: finished (got ${pl.ok ? pl.move : pl.reason} / ${pl2.ok ? pl2.move : pl2.reason})`);
    return;
  }
  if (!ok(pl.ok && pl.move === move, `${where}: the move is ${move} (got ${pl.ok ? pl.move : pl.reason})`)) return;
  ok(pl.text.slice(pl.focus.start, pl.focus.end).trim() === part, `${where}: the highlighted part is "${part}" (got "${pl.text.slice(pl.focus.start, pl.focus.end)}")`);
  ok(pl.kind === kind, `${where}: the kind is ${kind} (got ${pl.kind})`);
  if (shown) ok(pl.text === shown, `${where}: the plan's text is the expression alone, "${shown}" (got "${pl.text}")`);
});
// the Evaluate menu: substituting, then the arithmetic that follows
{
  const P = S.analyzeProblem('Evaluate 3x + 2 for x = 4'), m = ST.menu(ST.plan(P, null, {}), 7, 4);
  ok(m.length === 4 && ['substitute', 'multiply-signed', 'power', 'add-signed'].every((id) => m.includes(id)), `the Evaluate menu holds substitute, multiply-signed, power and add-signed (${m})`);
}
// the substitution example for a system is a system, not an Evaluate problem; the rewrite-form examples fit the plan's shape
{
  const P = S.analyzeProblem('Solve the system: y = 2x and x + y = 6'), ex = ST.example(ST.plan(P, 'x = 2', {}), P, 3);
  ok(ex && /^Solve the system: y = \d+x and x \+ y = \d+$/.test(ex.problem) && ex.point.key === 'why-substitute-system' && S.verifyExample(ex.problem, ex.steps, P).ok, `the system substitution example is a system the engine finishes (${ex && ex.problem})`);
  ok(T.en['why-substitute-system'] === 'Put the expression for y into the other equation, so only x is left to solve for.' && T.es['why-substitute-system'] === 'Pon la expresión de y en la otra ecuación, así solo queda x por resolver.', 'the owner\'s why-substitute-system wording in both languages');
  const P2 = S.analyzeProblem('Solve 3^x = 81'), ex2 = ST.example(ST.plan(P2, null, {}), P2, 3);
  ok(ex2 && /^Solve \d+\^x = \d+$/.test(ex2.problem) && ex2.point.key === 'why-rewrite-power' && S.verifyExample(ex2.problem, ex2.steps, P2).ok, `the rewrite-form example for an exponential equation (${ex2 && ex2.problem})`);
  const P3 = S.analyzeProblem('Simplify 1/4 + 1/3'), ex3 = ST.example(ST.plan(P3, null, {}), P3, 3);
  ok(ex3 && /^Simplify 1\/\d+ \+ \d+\/\d+$/.test(ex3.problem) && ex3.point.key === 'why-rewrite-fraction' && S.verifyExample(ex3.problem, ex3.steps, P3).ok, `the rewrite-form example for two fractions (${ex3 && ex3.problem})`);
  const P4 = S.analyzeProblem('Evaluate 3x + 2 for x = 4'), ex4 = ST.example(ST.plan(P4, null, {}), P4, 3);
  ok(ex4 && /^Evaluate /.test(ex4.problem) && ex4.point.key === 'why-substitute', `the Evaluate substitution example stays an Evaluate problem (${ex4 && ex4.problem})`);
}
// function notation (extension 12): a graph phrase has no move to plan, and no line of any kind crashes the planner
{
  const Pc = S.analyzeProblem('g(x) = f(x + 2). How does the graph of g compare to the graph of f?');
  ok(Pc.ok && Pc.kind === 'func' && !ST.plan(Pc, null, {}).ok && !ST.plan(Pc, 'left 2', {}).ok, 'a graph-phrase problem plans nothing (ok: false)');
  const Pw = S.analyzeProblem('f(x) = 2x + 1 and g(x) = 3f(x). Write g(x).');
  ['g(x) =', 'h(3) = 2', 'g(x) = f(x) + ', '3(2x + 1)', 'left 2', ''].forEach((from) => {
    let pl = null, threw = false;
    try { pl = ST.plan(Pw, from, { lines: [from] }); } catch (e) { threw = true; }
    ok(!threw && pl && typeof pl.ok === 'boolean', `a function problem plans from "${from}" without a crash`);
  });
}
ok(T.en['nx-wrong'] === 'That’s not the move this hint has in mind. Try another one.' && T.es['nx-wrong'] === 'Ese no es el movimiento que esta pista tiene en mente. Prueba otro.', 'the softer nx-wrong wording in both languages');

// A measurement that never fails the build: how often the planner agrees with the hand-labeled move of every worked
// example (data/examples.json and data/examples-pool.json: each step carries its move), planned from the line before it
// (or the problem), per unit of the step's skill (data/skills.json) and overall. Exact matches are counted first; a
// small printed table of near-synonyms (the same step under another move's name) counts a second time. The
// owner measured 46% exact before the planner changes of October 2026 and 59% after them.
(function measureAgreement() {
  const SK = require('../data/skills.json');
  const unitOf = Object.fromEntries(SK.map((s) => [s.id, s.unit]));
  // the arithmetic family (work the numbers out) counts both ways; a flip is a divide by a negative; a check is a substitution
  const ARITH = ['simplify-number', 'multiply-signed', 'add-signed', 'power'];
  const EQUIV = { 'flip-inequality': ['undo-mult-div'], 'check-answer': ['substitute'] };
  ARITH.forEach((a) => { EQUIV[a] = ARITH.filter((b) => b !== a); });
  const units = {}, mismatch = {};
  let steps = 0, exact = 0, near = 0, noPlan = 0;
  ['examples.json', 'examples-pool.json'].forEach((file) => {
    const bank = require('../data/' + file).skills || {};
    Object.keys(bank).forEach((skill) => bank[skill].forEach((e) => {
      let P;
      try { P = S.analyzeProblem(e.problem); } catch (err) { P = null; }
      if (!P || !P.ok) return;
      const u = unitOf[skill] || '(no unit)', row = (units[u] = units[u] || { steps: 0, exact: 0, near: 0 });
      e.steps.forEach((st, i) => {
        const from = i === 0 ? null : e.steps[i - 1].line, lines = e.steps.slice(0, i).map((x) => x.line);
        let pl;
        try { pl = ST.plan(P, from, { lines }); } catch (err) { pl = { ok: false, reason: 'threw' }; }
        steps++; row.steps++;
        if (!pl.ok) { noPlan++; mismatch[st.move + ' <- (' + pl.reason + ')'] = (mismatch[st.move + ' <- (' + pl.reason + ')'] || 0) + 1; return; }
        if (pl.move === st.move) { exact++; row.exact++; return; }
        if ((EQUIV[st.move] || []).includes(pl.move)) { near++; row.near++; return; }
        mismatch[st.move + ' <- ' + pl.move] = (mismatch[st.move + ' <- ' + pl.move] || 0) + 1;
      });
    }));
  });
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0) + '%';
  console.log('Planner vs the labeled moves of the worked examples (measurement only, never a failure):');
  console.log('  unit'.padEnd(22) + 'steps'.padStart(6) + 'exact'.padStart(8) + ' with near-synonyms');
  Object.keys(units).sort().forEach((u) => { const r = units[u]; console.log(('  ' + u).padEnd(22) + String(r.steps).padStart(6) + pct(r.exact, r.steps).padStart(8) + pct(r.exact + r.near, r.steps).padStart(10)); });
  console.log('  overall'.padEnd(22) + String(steps).padStart(6) + pct(exact, steps).padStart(8) + pct(exact + near, steps).padStart(10) + `   (${exact} exact, ${near} near, ${noPlan} with no plan, of ${steps} steps)`);
  console.log('  near-synonyms accepted (labeled <- planned): ' + Object.keys(EQUIV).map((k) => k + ' <- ' + EQUIV[k].join('/')).join('; '));
  const top = Object.keys(mismatch).sort((a, b) => mismatch[b] - mismatch[a]).slice(0, 12);
  console.log('  most common disagreements (labeled <- planned): ' + top.map((k) => k + ' ' + mismatch[k]).join(', '));
}());

// config and code
ok(CFG.next.levels === 4 && CFG.next.menuSize >= 3 && CFG.next.idleSeconds > 0 && CFG.tries.name < CFG.tries.warm && CFG.warm.questions === 3, 'the config holds the numbers');
['steps.js', 'steps-config.js'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), `${f} is plain ES5`);
  ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), `${f}: no DOM, storage, network or clock`);
});

// vertex form with h < 0 (Part 3 review): the template example never shows the student's own square, (x + 1)² for
// x² + 2x + 5 (it did in 33 of 200 seeds while the leak guard missed h < 0)
{
  const P = S.analyzeProblem('Write y = x^2 + 2x + 5 in vertex form'), pl = ST.plan(P, 'y = x^2 + 2x + 5');
  let shown = 0, own = 0;
  for (let seed = 0; seed < 200; seed++) {
    const ex = ST.example(pl, P, seed);
    if (!ex) continue;
    shown++;
    if ([ex.problem].concat(ex.steps).some((l) => String(l).replace(/\s+/g, '').indexOf('(x+1)²') >= 0)) own++;
  }
  ok(shown > 0 && own === 0, `vertex form, h < 0: ${own} of ${shown} template examples show the student's own square (x + 1)²`);
}

fails.slice(0, 30).forEach((f) => console.log('FAIL steps: ' + f));
console.log(`What's next?: ${plans} plans over ${D.problems.length} problems (${finished} finished), ${examples} examples finished by the engine, ${leakChecks} words through the leak guard in English and Spanish, moves: ${Object.keys(byMove).map((k) => k + ' ' + byMove[k]).join(', ')}; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
