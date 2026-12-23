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

let plans = 0, finished = 0, onlyRound = 0, examples = 0, leakChecks = 0, sameAcrossSeeds = 0;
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
      // Step A1: on a problem that says "Round to …" a line that is right and only needs rounding ("47 ÷ 6" when the
      // tenth is asked) has no move to name from its shape: reason 'round', exactly when the engine says "now round"
      if (pl.reason === 'round') {
        const rr = S.check(text, lines, word ? { word: true } : undefined);
        ok(!engineDone && rr.firstWrong < 0 && rr.state === 'incomplete' && rr.messageKey === 'fin-round', `${where}: no plan (round) only when the engine says "now round" (${rr.state}, ${rr.messageKey})`);
        onlyRound++;
        continue;
      }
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
    // (a story whose answer is one number, ideas step 1 review: its first piece of number work, or putting the number in
    // on an Evaluate story, never "write the equation", and nothing of the hidden target marked)
    else if (word && from == null && P.kind === 'expr' && P.numeric) ok(pl.kind === 'expr' && pl.move !== 'write-equation' && pl.text === '' && pl.focus.start === 0 && pl.focus.end === 0 && (pl.move === 'substitute') === /^\s*evaluate\b/i.test(text), `${where}: a number story from the start: its number work (substitute on an Evaluate story), nothing of its hidden target marked (${pl.move})`);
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
  // review 9a-2: a − (−b) is the signed-number move (4 − (−9) becomes 4 + 9), never "simplify a number"; a group
  // with work inside still comes first
  ['Simplify 4 − (−9)', null, 'add-signed', '4 - (-9)', 'expr'],
  ['Simplify −6 + (−2)', null, 'add-signed', '-6 + (-2)', 'expr'],
  ['Simplify 39 + (4 − 1)(−4)', null, 'simplify-number', '(4 - 1)', 'expr'],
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
  ['f(x) = 2x + 1. If g(x) = f(x) + k and g(0) = 6, find k.', 'k = 5', null, null, null],
  // Simplify review K02: a label the story's grey text asks for ("x = -8 + 10", "-8 + 10 = x") plans from the work
  // after it, as check() reads it, and marks the part in the line as written
  ['Simplify -8 + 10', 'x = -8 + 10', 'add-signed', '-8 + 10', 'expr', 'x = -8 + 10'],
  ['Simplify -8 + 10', '-8 + 10 = x', 'add-signed', '-8 + 10', 'expr', '-8 + 10 = x'],
  // K04 part 4: the letter to the power 0 or 1 left in the answer is an exponent rule, the power marked
  ['Simplify (6x^2) ÷ (3x^2)', '2x^0', 'exponent-rule', 'x^0', 'expr'],
  ['Simplify 4x^2 ÷ (2x)', '2x^1', 'exponent-rule', 'x^1', 'expr']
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
// Step A1 (rounding): on a problem that says "Round to …" with every step right and only the rounding left, there is no
// move to name from the line's shape ("x = 10/3" would read as clear-fractions): the plan is { ok: false, reason:
// 'round' }, with the work so far or without it, and the page says the engine's own "now round" sentence. A line
// written to the place is finished; a line before the answer still plans its move; a problem with no rounding phrase and
// a data list's statistic plan as they did.
[
  ['Solve 3x = 10. Round to the nearest tenth.', ['x = 10/3'], 'round'],
  ['Solve 3x = 10. Round to the nearest tenth.', ['x = 10/3', 'x = 3.33'], 'round'],
  ['Solve 3x = 10. Round to the nearest tenth.', ['x = 3.30'], 'round'],
  ['Solve 3x = 10. Round to the nearest tenth.', ['x = 3.333'], 'round'],
  ['Solve 3x = 10. Round to the nearest tenth.', ['x = 3.3'], 'finished'],
  ['Solve 3x = 10. Round to the nearest tenth.', ['x = 10/3', 'x ≈ 3.3'], 'finished'],
  ['Solve 3x = 10. Round to the nearest tenth.', ['3x = 10'], 'undo-mult-div'],
  ['Resuelve 3x = 10. Redondea a la décima.', ['x = 3.33'], 'round'],
  ['Simplify 2.5 ÷ 3. Round to the nearest hundredth.', ['2.5 ÷ 3', '0.833'], 'round'],
  ['Simplify 2.5 ÷ 3. Round to the nearest hundredth.', ['2.5 ÷ 3', '0.83'], 'finished'],
  ['Solve x^2 = 5. Round to the nearest tenth.', ['x = ±√5'], 'round'],
  ['If f(x) = 500(1.03)^x, find f(10). Round to the nearest hundredth.', ['f(10) = 671.958'], 'round'],
  ['Round 62.1504 to the nearest hundredth.', ['62.1504'], 'round'],
  ['Round 62.1504 to the nearest hundredth.', ['62.150'], 'round'],
  ['Round 62.1504 to the nearest hundredth.', ['62.15'], 'finished'],
  ['Solve 3x = 10', ['x = 10/3'], 'finished'],
  ['Find the mean of 15, 16. Round to the nearest whole number.', ['mean = 15.5'], 'compute-statistic']
].forEach(([text, lines, want]) => {
  const P = S.analyzeProblem(text), from = lines[lines.length - 1], where = `Step A1: ${text} after ${lines.join(' | ')}`;
  const pl = ST.plan(P, from, { lines }), got = (x) => x.ok ? x.move : x.reason;
  ok(got(pl) === want, `${where}: ${want} with the work so far (got ${got(pl)})`);
  // without the work so far (hint 4, "I get lost here"): the same answer when the line alone says it
  if (lines.length === 1) { const pl1 = ST.plan(P, from, {}); ok(got(pl1) === want, `${where}: ${want} from the line alone (got ${got(pl1)})`); }
  if (want === 'round') ok(!pl.ok && pl.move === undefined && pl.focus === undefined, `${where}: no move and nothing marked`);
});
['en', 'es'].forEach((lang) => { const w = lang === 'en' ? S.messages['fin-round'] : T.es.engine['fin-round']; ok(typeof w === 'string' && /round|redondea/i.test(w), `Step A1: the "now round" sentence has words in ${lang}`); });
// review 2-16: the move named at hint 4 fits the problem. x/6 = −2 (the letter alone with a fraction in front, whole
// numbers across) undoes the dividing; x/3 + 2 = 5 still clears the fraction (above). A square of a group or a product of
// groups is still "Distribute", with words that fit it (desc). The slope from a graph's two points divides the change in
// y by the change in x ('unit-rate', desc 'slope'); its level-4 example is none, and the page says so.
[
  ['Solve x/6 = −2', null, 'undo-mult-div', null],
  ['Solve 0.5x = 3', null, 'undo-mult-div', null],
  ['Solve x/2 = x − 4', null, 'clear-fractions', null],
  ['Simplify (x + 3)²', null, 'distribute', 'power-group'],
  ['Simplify (x + 2)(x + 5)', null, 'distribute', 'groups'],
  ['Simplify 3(x + 2)', null, 'distribute', null],
  ['The graph shows the line through (1, 3) and (4, 9). What is its slope?', null, 'unit-rate', 'slope']
].forEach(([text, from, move, desc]) => {
  const P = S.analyzeProblem(text), pl = ST.plan(P, from, {}), where = `review 2-16: ${text}`;
  ok(pl.ok && pl.move === move && (pl.desc || null) === desc, `${where}: the move is ${move}${desc ? ' (' + desc + ')' : ''} (got ${pl.ok ? pl.move + ' ' + pl.desc : pl.reason})`);
});
['power-group', 'groups', 'slope'].forEach((k) => ['en', 'es'].forEach((lang) => ok(!!T[lang]['move-desc-' + k], `review 2-16: move-desc-${k} has words in ${lang}`)));
['nx-l3-none-end', 'nx-l4-none'].forEach((k) => ['en', 'es'].forEach((lang) => ok(!!T[lang][k], `review 2-16: ${k} has words in ${lang}`)));
{
  const P = S.analyzeProblem('The graph shows the line through (1, 3) and (4, 9). What is its slope?'), pl = ST.plan(P, null, {});
  ok(ST.hasExample && !ST.hasExample(pl) && ST.example(pl, P, 1) === null && ST.hasExample(ST.plan(S.analyzeProblem('Solve 2x + 3 = 11'), null, {})), 'review 2-16: hasExample says when level 4 has no example (a graph problem) and when it has one');
}
// Simplify review (K03 after review): a classify move (0x = −9, 12 = 3, 2 = 2) has no example yet, so What's next?
// level 3 never promises one ("The next press shows an example.") that level 4 then cannot show
{
  const P = S.analyzeProblem('Solve 4(x + 3) - x = 3x + 3'), P2 = S.analyzeProblem('Solve 2(x + 1) = 2x + 2');
  [[P, '0x = -9'], [P, '12 = 3'], [P2, '2 = 2']].forEach(([Q, from]) => {
    const pl = ST.plan(Q, from, {});
    ok(pl.ok && pl.move === 'classify' && !ST.hasExample(pl) && ST.example(pl, Q, 1) === null, `K03 review: no example promised for the classify move at ${from} (${pl.move} ${pl.desc || ''})`);
  });
  ok(ST.hasExample(ST.plan(P, '3x + 12 = 3x + 3', {})), 'K03 review: a move with an example still has one (3x + 12 = 3x + 3)');
}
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
// review fix 9b-6: the "why" of the factor and complete-the-square examples reads right in Spanish (and English), with
// the example's own numbers: "2 por 3 da 6, y 2 más 3 da 5", "La mitad de 6 es 3, ..."
{
  const P = S.analyzeProblem('Solve x² + 5x + 4 = 0');
  const fx = ST.example({ ok: true, move: 'factor', kind: 'statement' }, P, 3), cs = ST.example({ ok: true, move: 'complete-square', kind: 'statement' }, P, 3);
  const say = (lang, pt) => S.fillMessage(T[lang][pt.key], pt.params);
  const f = fx.point.params, c = cs.point.params;
  ok(say('es', fx.point) === f.p + ' por ' + f.q + ' da ' + f.m + ', y ' + f.p + ' más ' + f.q + ' da ' + f.s + '.' && !/multiplican/.test(say('es', fx.point)), `the Spanish why of the factor example says "p por q da m, y p más q da s" (${say('es', fx.point)})`);
  ok(c.b === 2 * c.h && say('es', cs.point) === 'La mitad de ' + c.b + ' es ' + c.h + ', y ' + c.h + ' al cuadrado es ' + c.hh + ': súmalo en los dos lados.' && say('en', cs.point) === 'Half of ' + c.b + ' is ' + c.h + ', and ' + c.h + ' squared is ' + c.hh + ': add it to both sides.' && cs.problem.indexOf(c.b + 'x') >= 0,
    `the why of the complete-the-square example names half of the x coefficient (${say('es', cs.point)} / ${say('en', cs.point)})`);
}
// a template example never writes a coefficient of 1 ("4x + 1x"; review 4b-10, 2-14)
{
  const P = S.analyzeProblem('Solve 3x + 5x + 4 = 20'), pl = ST.plan(P, null, {});
  const seen = [];
  for (let sd = 1; sd <= 300; sd++) { const ex = ST.example(pl, P, sd); if (ex) seen.push([ex.problem].concat(ex.steps).join(' | ')); }
  const one = seen.filter((t) => /(^|[^\d.])1[a-z]\b/.test(t));
  ok(seen.length > 0 && !one.length, `the combine-like-terms example never writes 1x (${seen.length} seeds; ${one.slice(0, 2).join(' / ')})`);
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
ok(T.en['nx-wrong'] === 'That’s not the move this hint has in mind. Try another one.' && T.es['nx-wrong'] === 'Ese no es el movimiento que esta pista tiene en mente. Intenta otro.', 'the softer nx-wrong wording in both languages');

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

// ------------------------------------------------------------- naming the skills (Part B)
// moveTaken on every labeled step of the worked examples the page uses (data/examples.json, then data/examples-pool.json
// for the skills it does not cover: src/examples.js merges them the same way), read from the line before it (or the
// problem). When it is sure, it must agree with the label (the label is one of the moves it names) at least 95% of the
// time. How often it is sure is printed per unit (the unit of the example's skill), and never fails the build.
const X = require('../src/examples.js');
const SKILLS = require('../data/skills.json');
const skillById = Object.fromEntries(SKILLS.map((sk) => [sk.id, sk]));
(function moveTakenOnExamples() {
  const handSkills = new Set(Object.keys(require('../data/examples.json').skills));
  const units = {}, wrong = [];
  let steps = 0, handSteps = 0, sure = 0, agree = 0, two = 0;
  X.skillsWithExamples().forEach((skill) => X.forSkill(skill).forEach((e) => {
    const P = S.analyzeProblem(e.problem);
    e.steps.forEach((st, i) => {
      if (!st.move) return;
      steps++;
      if (handSkills.has(skill)) handSteps++;
      const u = (skillById[skill] && skillById[skill].unit) || '(no unit)', row = (units[u] = units[u] || { steps: 0, sure: 0, agree: 0 });
      row.steps++;
      let r;
      try { r = ST.moveTaken(P, i === 0 ? null : e.steps[i - 1].line, st.line); } catch (err) { r = { moves: [], sure: false, reason: 'threw: ' + err.message }; }
      ok(r && typeof r.sure === 'boolean' && Array.isArray(r.moves) && (r.sure ? r.moves.length >= 1 && r.moves.length <= 2 : r.moves.length === 0 && !!r.reason), `moveTaken ${e.problem} step ${i + 1}: a well-formed answer (${JSON.stringify(r)})`);
      if (!r.sure) return;
      ok(r.moves.every((m) => !!moveById[m]), `moveTaken ${e.problem} step ${i + 1}: moves from data/moves.json (${r.moves})`);
      sure++; row.sure++;
      if (r.moves.length === 2) two++;
      if (r.moves.includes(st.move)) { agree++; row.agree++; } else wrong.push(`${skill}: ${i === 0 ? e.problem : e.steps[i - 1].line} → ${st.line}: labeled ${st.move}, read ${r.moves}`);
    });
  }));
  ok(handSteps >= 217, `the hand-written examples hold at least 217 labeled steps (${handSteps})`);
  ok(sure > 0 && agree / sure >= 0.95, `moveTaken agrees with the label at least 95% of the time when it is sure (${agree} of ${sure})`);
  const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '0.0') + '%';
  console.log('moveTaken on the labeled steps of the worked examples (sure: how often it names the move; agrees: of those, how often the label is one of them):');
  console.log('  unit'.padEnd(22) + 'steps'.padStart(6) + 'sure'.padStart(8) + 'agrees'.padStart(9));
  Object.keys(units).sort().forEach((u) => { const r = units[u]; console.log(('  ' + u).padEnd(22) + String(r.steps).padStart(6) + pct(r.sure, r.steps).padStart(8) + pct(r.agree, r.sure).padStart(9)); });
  console.log('  overall'.padEnd(22) + String(steps).padStart(6) + pct(sure, steps).padStart(8) + pct(agree, sure).padStart(9) + `   (${sure} sure of ${steps} steps, ${agree} agree, ${two} name two moves)`);
  if (wrong.length) console.log('  disagreements: ' + wrong.join('; '));
}());

// hand cases: [problem, the line before (null: the problem), the line, the moves (null: not sure), opts]
[
  ['Solve 3x + 5x + 4 = 20', null, '8x + 4 = 20', ['combine-like-terms']],
  ['Solve 3x + 5x + 4 = 20', '8x + 4 = 20', '8x = 16', ['undo-add-sub']],
  ['Solve 3x + 5x + 4 = 20', '8x = 16', 'x = 2', ['undo-mult-div']],
  ['Solve 3x + 5x + 4 = 20', '8x + 4 = 20', '4x + 2 = 10', ['undo-mult-div']],
  ['Solve 3x + 5x + 4 = 20', null, '8x = 16', ['undo-add-sub', 'combine-like-terms']],   // two at once, both clear
  ['Solve 2(x + 3) = 14', null, '2x + 6 = 14', ['distribute']],
  ['Solve 2(x + 3) + 4x = 20', null, '6x + 6 = 20', ['distribute', 'combine-like-terms']],
  ['Solve 3(x + 2) = 15', null, 'x + 2 = 5', ['undo-mult-div']],
  ['Solve −2x ≤ 8', null, 'x ≥ −4', ['flip-inequality']],
  ['Solve 7 ≥ x + 9', '−2 ≥ x', 'x ≤ −2', ['rewrite-form']],
  ['Solve x/3 + 2 = 5', null, 'x + 6 = 15', ['clear-fractions']],
  ['Evaluate 3x + 2 for x = 4', null, '3(4) + 2', ['substitute']],
  ['Simplify 7 − (x − 4)', null, '7 − x + 4', ['distribute']],
  ['Simplify (x + 5)(x + 2)', null, 'x² + 7x + 10', ['distribute', 'combine-like-terms']],
  ['Simplify (5x³)(3x²)', null, '15x^5', ['exponent-rule']],
  ['Factor 2x + 8', null, '2(x + 4)', ['factor']],
  ['Solve x² + x − 12 = 0', null, '(x + 4)(x − 3) = 0', ['factor']],
  ['Solve (x − 2)(x + 7) = 0', null, 'x − 2 = 0 or x + 7 = 0', ['zero-product']],
  ['Solve x² = 121', null, 'x = ±11', ['square-root']],
  ['Solve (x − 5)² = 49', 'x − 5 = ±7', 'x = 12 or x = −2', ['undo-add-sub']],
  ['Solve x² + 10x = 24', null, 'x² + 10x + 25 = 49', ['complete-square']],
  ['Solve x² − 4x − 1 = 0', null, 'x = (4 ± √20)/2', ['quadratic-formula']],
  ['Solve x + 1 = x + 2', '1 = 2', 'no solution', ['classify']],
  ['Solve the system: x + y = 4 and 2x − y = 14', null, '3x = 18', ['add-equations']],
  ['Solve the system: y = x + 3 and x + 2y = 21', null, 'x + 2(x + 3) = 21', ['substitute']],
  ['Solve the system: y = 4x + 5 and y = x + 8', null, '4x + 5 = x + 8', ['substitute']],
  // a substitution written without parentheses that change nothing (review of Part B, finding 4): never add-equations
  ['Solve y = 2x and x + y = 9', null, 'x + 2x = 9', ['substitute']],
  ['Solve y = 2x and x + y = 9', null, 'x + (2x) = 9', ['substitute']],
  ['Solve x + y = 10 and x - y = 2', 'x = 6', '6 + y = 10', ['substitute']],
  ['Solve the system: y = -3 and 2x + y = 1', null, '2x - 3 = 1', ['substitute']],
  ['Solve the system: x = -3 and 2x + y = 1', null, '2(-3) + y = 1', ['substitute']],
  ['Solve x + y = 10 and x - y = 2', null, '2x = 12', ['add-equations']],
  ['Solve the system: y = x + 3 and x - y = 1', null, 'x - x + 3 = 1', null],
  ['Solve the system: x = -3 and 2x + y = 1', null, '2 - 3 + y = 1', null],
  // not sure: arithmetic on numbers alone, two steps the reading can't separate, a reorder, an unchanged copy, a story's
  // own first line, a graph, a power written as a product, an empty or unreadable line, a problem that can't be read
  ['Simplify 2 + 3 · 4', null, '2 + 12', null],
  ['Solve 2x = 6 + 4', null, '2x = 10', null],
  ['Solve 2x + 4 = 10', null, 'x = 3', null],
  ['Solve 8 − 2x = 4', null, '−2x + 8 = 4', null],
  ['Solve 3x + 5x + 4 = 20', '8x + 4 = 20', '8x + 4 = 20', null],
  ['Solve 2x + 4 = 10', null, 'x + 2 = 5', null, { word: true }],
  ['Graph y = 2x + 1', null, 'y = 2x + 1', null],
  ['Solve the system: y = 3 and x + y = 5', 'y = 3', 'x = 2', null],
  ['Simplify (x + 7)²', null, '(x + 7)(x + 7)', null],
  ['Solve 2x + 4 = 10', null, '', null],
  ['Solve 2x + 4 = 10', null, '3x +', null],
  ['Solve', null, 'x = 3', null]
].forEach(([text, prev, line, want, opts]) => {
  const r = ST.moveTaken(text, prev, line, opts), where = `moveTaken hand case ${text}: ${prev || 'the problem'} → "${line}"`;
  if (want) ok(r.sure && r.moves.join() === want.join(), `${where}: ${want} (got ${r.sure ? r.moves : 'not sure: ' + r.reason})`);
  else ok(!r.sure && r.moves.length === 0 && typeof r.reason === 'string', `${where}: not sure (got ${JSON.stringify(r)})`);
});
// the problem may come read (StepCheck.analyzeProblem) or as text; the answer is the same
ok(JSON.stringify(ST.moveTaken(S.analyzeProblem('Solve 3x + 5x + 4 = 20'), '8x + 4 = 20', '8x = 16')) === JSON.stringify(ST.moveTaken('Solve 3x + 5x + 4 = 20', '8x + 4 = 20', '8x = 16')), 'moveTaken reads a problem given as text or already read');

// skillForMove: the problem's own skills first, then their prerequisites, nearest first; null when none lists the move
{
  const f = ST.skillForMove;
  const a = f('combine-like-terms', ['lin-combine-first'], SKILLS);
  ok(a && a.id === 'lin-combine-first' && a.from === 'problem' && a.depth === 0, `skillForMove: the problem's own skill lists the move (${JSON.stringify(a)})`);
  const b = f('combine-like-terms', ['lin-two-step', 'found-combine-like-terms'], SKILLS);
  ok(b && b.id === 'found-combine-like-terms' && b.from === 'problem', `skillForMove: the first of the problem's skills that lists it, in order (${JSON.stringify(b)})`);
  const c = f('combine-like-terms', ['expr-interpret-context'], SKILLS);
  ok(c && c.id === 'found-combine-like-terms' && c.from === 'prereq' && c.depth === 2, `skillForMove: a prerequisite when no skill of the problem lists it: the move's simplest home under it (${JSON.stringify(c)})`);
  const c2 = f('add-signed', ['expr-add-sub-poly'], SKILLS);
  ok(c2 && c2.id === 'found-integer-add-sub' && c2.from === 'prereq' && c2.depth === 3, `skillForMove: the simplest home, however deep (${JSON.stringify(c2)})`);
  // the problem's own skill keeps a move it lists, unless the move is one of the small ones it only borrowed
  const d = f('distribute', ['lin-distribute'], SKILLS);
  ok(d && d.id === 'lin-distribute' && d.from === 'problem', `skillForMove: the problem's skill keeps its own move (${JSON.stringify(d)})`);
  const d2 = f('undo-add-sub', ['lin-distribute'], SKILLS);
  ok(d2 && d2.id === 'found-one-step-equation' && d2.from === 'prereq', `skillForMove: a generic move the problem's skill borrowed goes to its simplest home (${JSON.stringify(d2)})`);
  const d3 = f('undo-mult-div', ['found-one-step-equation'], SKILLS);
  ok(d3 && d3.id === 'found-one-step-equation' && d3.from === 'problem' && d3.depth === 0, `skillForMove: the problem's skill is the generic move's clear home (${JSON.stringify(d3)})`);
  const d4 = f('undo-add-sub', ['lin-distribute'], SKILLS, { config: { naming: { genericMoves: [] } } });
  ok(d4 && d4.id === 'lin-distribute', `skillForMove: with no generic moves in the config the problem's skill keeps every move it lists (${JSON.stringify(d4)})`);
  // a system's small steps: the simplest home, never a skill that only borrowed the move (the reviewer's lin-distribute)
  const d5 = f('undo-add-sub', ['sys-elimination'], SKILLS), d6 = f('combine-like-terms', ['sys-substitution'], SKILLS);
  ok(d5 && d5.id === 'found-one-step-equation' && d6 && d6.id === 'found-combine-like-terms', `skillForMove: a system's undo step and combine step (${JSON.stringify([d5, d6])})`);
  // naming.notHome: reading a term lists combining, but no step is "reading a term"
  const d7 = f('combine-like-terms', ['sys-substitution'], SKILLS, { config: { naming: { notHome: [] } } });
  ok(d7 && d7.id === 'found-term-meaning', `skillForMove: without notHome the root that lists the move would win (${JSON.stringify(d7)})`);
  // an inequality's step goes to an inequality skill when one fits; an equation's to one that isn't
  const e1 = f('undo-add-sub', ['lin-ineq-flip'], SKILLS, { inequality: true }), e2 = f('undo-add-sub', ['lin-ineq-two-step'], SKILLS, { inequality: true });
  const e3 = f('undo-add-sub', ['lin-ineq-flip'], SKILLS);
  ok(e1 && e1.id === 'lin-ineq-two-step' && e2 && e2.id === 'lin-ineq-two-step' && e2.from === 'problem' && e3 && e3.id === 'found-one-step-equation', `skillForMove: inequality steps (${JSON.stringify([e1, e2, e3])})`);
  ok(f('combine-like-terms', ['lin-two-step'], SKILLS) === null, 'skillForMove: null when neither the problem\'s skills nor anything under them lists the move');
  ok(f('quadratic-formula', [], SKILLS) === null && f(null, ['lin-two-step'], SKILLS) === null && f('distribute', ['no-such-skill'], SKILLS) === null, 'skillForMove: null with no skills, no move, or an unknown skill: it never invents one');
  const byId = f('combine-like-terms', ['lin-combine-first'], skillById);
  ok(byId && byId.id === 'lin-combine-first', 'skillForMove takes the map as a list or by id');
  // every prerequisite it names really lists the move and sits under the problem's skill
  let checked = 0;
  D.problems.slice(0, 120).forEach((p) => (p.skills || []).length && MOVES.forEach((m) => {
    const r = f(m.id, p.skills, SKILLS);
    if (!r) return;
    checked++;
    ok(skillById[r.id].moves.includes(m.id), `skillForMove ${p.id} ${m.id}: ${r.id} lists the move`);
  }));
  ok(checked > 100, `skillForMove over the bank's skills and every move (${checked} answers checked)`);
}

// skillsUsed: the problem's skills plus the skills of the steps it was sure about, each with where it came from
{
  const text = 'Solve 2(x + 3) + 4x = 20', own = D.skillsFor(text, S);
  const u = ST.skillsUsed(text, ['6x + 6 = 20', '6x = 14', 'x = 7/3'], { skills: own, map: SKILLS });
  ok(u.ok && u.problem.join() === own.join(), `skillsUsed: the problem's own skills (${u.problem})`);
  ok(u.steps.length === 3 && u.steps[0].from === 0 && u.steps[0].to === 1 && u.steps[1].from === 1 && u.steps[1].to === 2, 'skillsUsed: one step per line, from the problem (0) and then from line to line');
  ok(u.steps[0].sure && u.steps[0].moves.join() === 'distribute,combine-like-terms' && u.steps[0].skills.every((x) => skillById[x.id].moves.includes(x.move)), `skillsUsed: a step's moves and their skills (${JSON.stringify(u.steps[0])})`);
  ok(u.skills[0].from === 'problem' && u.skills.every((e) => e.from === 'problem' || e.from === 'step') && u.skills.some((e) => e.steps.includes(1)), `skillsUsed: each skill with where it came from (${JSON.stringify(u.skills)})`);
  // a line after the first one that doesn't follow is never read; an unchanged copy is no step
  const v = ST.skillsUsed('Solve 3x + 5x + 4 = 20', ['3x + 5x + 4 = 20', '8x + 4 = 20', '8x = 20', 'x = 2.5'], { skills: ['lin-combine-first'], map: SKILLS });
  ok(v.steps.length === 1 && v.steps[0].from === 1 && v.steps[0].to === 2 && v.steps[0].moves.join() === 'combine-like-terms', `skillsUsed: a copied line is no step, and nothing after a line that doesn't follow (${JSON.stringify(v.steps)})`);
  // a step whose move no skill of the problem (or under it) lists: the move stays, unmapped, never a guessed skill
  const w = ST.skillsUsed('Solve 3x + 5x + 4 = 20', ['8x + 4 = 20'], { skills: ['lin-two-step'], map: SKILLS });
  ok(w.steps[0].sure && w.steps[0].skills.length === 0 && w.steps[0].unmapped.join() === 'combine-like-terms' && w.skills.length === 1, `skillsUsed: a move with no skill here stays unmapped (${JSON.stringify(w.steps[0])})`);
  // a step from a prerequisite joins the list as a step skill
  const y = ST.skillsUsed('Solve the system: y = x + 3 and x + 2y = 21', ['x + 2(x + 3) = 21', '3x + 6 = 21', '3x = 15', 'x = 5'], { skills: ['sys-substitution'], map: SKILLS });
  ok(y.steps.length === 4 && y.steps[0].moves.join() === 'substitute' && y.steps[0].skills[0].id === 'sys-substitution', `skillsUsed on a system: substitute first (${JSON.stringify(y.steps[0])})`);
  ok(y.skills.some((e) => e.from === 'step' && e.id !== 'sys-substitution'), `skillsUsed on a system: the steps' prerequisite skills join (${y.skills.map((e) => e.id + ':' + e.from)})`);
  ok(!ST.skillsUsed('Solve', ['x = 1'], { skills: [], map: SKILLS }).ok, 'skillsUsed: a problem that can\'t be read gives nothing');
}

// Used skills ("What you just practiced" in src/app.js lights them after a finished problem): the ids of skillsUsed on the
// student's own lines, the main skill first, then only the skills of steps moveTaken was sure about
{
  const pre = Object.fromEntries(SKILLS.map((sk) => [sk.id, sk.prerequisites || []]));
  const lit = (text, lines, skills, word) => { const u = ST.skillsUsed(text, lines, { skills: skills || D.skillsFor(text, S, { prereqs: pre }), map: SKILLS, word: !!word }); return u.ok ? u.skills.map((e) => e.id) : []; };
  const same = (got, want, what) => ok(got.join() === want.join(), `used skills: ${what} (${got.join(', ')})`);
  same(lit('Solve 3x + 5x + 4 = 20', ['8x + 4 = 20', '8x = 16', 'x = 2']), ['lin-combine-first', 'found-one-step-equation'], '3x + 5x + 4 = 20 lights combining first and a one-step equation');
  same(lit('Solve 2(x + 3) = 14', ['2x + 6 = 14', '2x = 8', 'x = 4']), ['lin-distribute', 'found-one-step-equation'], '2(x + 3) = 14 lights the distributive property and a one-step equation');
  same(lit('Solve the system: y = x + 3 and x + 2y = 21', ['x + 2(x + 3) = 21', '3x + 6 = 21', '3x = 15', 'x = 5'], ['sys-substitution']),
    ['sys-substitution', 'found-distribute', 'found-combine-like-terms', 'found-one-step-equation'], 'a system by substitution lights its steps\' skills under it');
  same(lit('Solve x^2 - 5x + 6 = 0', ['(x - 2)(x - 3) = 0', 'x - 2 = 0 or x - 3 = 0', 'x = 2 or x = 3']).slice(0, 1), ['quad-factor-solve'], 'a quadratic by factoring keeps its own skill first');
  const quad = D.problems.find((p) => p.id === 'quad-1');
  same(lit(quad.text, quad.solution, quad.skills), ['quad-factor-solve', 'found-one-step-equation'], 'quad-1 (a quadratic from the bank) lights its skill and a one-step equation');
  // a meaning question: its lines are picks, so only the problem's own skill is used
  const mean = D.problems.find((p) => S.analyzeProblem(p.text).kind === 'interpret' && p.skills.length === 1);
  same(lit(mean.text, mean.solution, mean.skills), mean.skills, 'a meaning question (' + mean.id + ') lights only the problem\'s skill');
  // never a skill a step wasn't sure of: an unread line adds nothing
  same(lit('Solve 3x + 5x + 4 = 20', ['8x + 4 = 20', 'x = 7'], ['lin-combine-first']), ['lin-combine-first'], 'a line that doesn\'t follow adds no skill, and neither does any line after it');
  // the bank: how many problems light more than one skill on their own solutions (printed; it moves with the content)
  let more = 0, regions = 0, all = 0, creditMore = 0;
  const stepCredit = {};
  const unitOf = Object.fromEntries(SKILLS.map((sk) => [sk.id, sk.unit]));
  D.problems.forEach((p) => {
    if (!p.solution || !(p.skills || []).length) return;
    const text = p.target || p.text;
    if (!S.analyzeProblem(text).ok) return;
    all++;
    const ids = lit(text, p.solution, p.skills, !!p.story);
    ok(ids[0] === p.skills[0] && ids.every((id) => unitOf[id]), `used skills ${p.id}: the main skill first, every id on the map`);
    if (ids.length > 1) more++;
    if (new Set(ids.map((id) => unitOf[id])).size > 1) regions++;
    // credit 'used' (step K): the step skills a problem doesn't list count toward finishing them too
    const extra = ids.filter((id) => !p.skills.includes(id));
    if (extra.length) { creditMore++; extra.forEach((id) => { stepCredit[id] = (stepCredit[id] || 0) + 1; }); }
  });
  console.log(`Used skills: ${more} of ${all} bank problems light more than one skill on their own solutions (${regions} across more than one region)`);
  const sc = Object.keys(stepCredit);
  console.log(`Credit "used": ${creditMore} of ${all} bank problems count toward skills they don't list (${sc.length} skills, ${sc.filter((id) => stepCredit[id] >= 3).length} of them from 3 or more such problems)`);
}

// compareSkills: each outcome
{
  const step = { sure: true, moves: ['combine-like-terms'], skills: [{ id: 'lin-combine-first', move: 'combine-like-terms' }] };
  const c = (picks, seen, opts) => ST.compareSkills(picks, seen, SKILLS, opts);
  let r = c(['lin-combine-first'], step);
  ok(r.sure && r.results.length === 1 && r.results[0].result === 'match' && r.missed.length === 0, `compareSkills: match (${JSON.stringify(r)})`);
  r = c(['found-combine-like-terms'], step);
  ok(r.results[0].result === 'close' && r.results[0].seen === 'lin-combine-first' && r.results[0].move === 'combine-like-terms' && r.missed.length === 0, `compareSkills: close, the same move one level down (${JSON.stringify(r)})`);
  r = c(['lin-vars-both-sides'], step);
  ok(r.results[0].result === 'close', `compareSkills: close, the same move one level up (${JSON.stringify(r)})`);
  r = c(['lin-vars-both-sides'], step, { config: { naming: { closeDepth: 0 } } });
  ok(r.results[0].result === 'different', `compareSkills: closeDepth 0 turns close off above the seen skill (${JSON.stringify(r)})`);
  r = c(['found-combine-like-terms'], step, { config: { naming: { closeDepth: 0 } } });
  ok(r.results[0].result === 'close', `compareSkills: a skill under the seen skill that lists the move is close at any closeDepth (${JSON.stringify(r)})`);
  r = c(['found-term-meaning'], step);
  ok(r.results[0].result === 'close', `compareSkills: close three links down, still under the seen skill (${JSON.stringify(r)})`);
  // the same tier: a seen skill's `also` is a match
  r = c(['found-distribute'], { sure: true, moves: ['distribute'], skills: [{ id: 'lin-distribute', move: 'distribute', also: ['found-distribute'] }] });
  ok(r.results[0].result === 'match' && r.results[0].seen === 'lin-distribute' && r.missed.length === 0, `compareSkills: a skill in the seen skill's also list is a match (${JSON.stringify(r)})`);
  // under the problem's skills: close at any depth (the problem from seen.problem or opts.problem)
  const borrowed = { sure: true, moves: ['undo-mult-div'], problem: ['lin-distribute'], skills: [{ id: 'found-one-step-equation', move: 'undo-mult-div' }] };
  r = c(['lin-two-step'], borrowed, { config: { naming: { closeDepth: 0 } } });
  ok(r.results[0].result === 'close' && r.results[0].seen === 'found-one-step-equation', `compareSkills: a skill under the problem's skill that lists the move is close (${JSON.stringify(r)})`);
  r = c(['lin-distribute'], borrowed, { config: { naming: { closeDepth: 0 } } });
  ok(r.results[0].result === 'close', `compareSkills: the problem's own skill that lists the move is close (${JSON.stringify(r)})`);
  r = c(['quad-zero-product'], borrowed);
  ok(r.results[0].result === 'different', `compareSkills: a skill that lists the move but has nothing to do with the problem is different (${JSON.stringify(r)})`);
  r = c(['lin-two-step'], { sure: true, moves: ['undo-mult-div'], skills: [{ id: 'found-one-step-equation', move: 'undo-mult-div' }] }, { problem: ['lin-distribute'], config: { naming: { closeDepth: 0 } } });
  ok(r.results[0].result === 'close', `compareSkills: the problem's skills from opts.problem (${JSON.stringify(r)})`);
  r = c(['expr-add-sub-poly'], step);
  ok(r.results[0].result === 'different', `compareSkills: the same move far away on the tree is different, not close (${JSON.stringify(r)})`);
  r = c(['found-one-step-equation'], step);
  ok(r.results[0].result === 'different' && r.results[0].seen === 'lin-combine-first' && r.results[0].move === 'combine-like-terms' && r.missed.length === 0, `compareSkills: different, the checker saw another move (${JSON.stringify(r)})`);
  r = c(['found-one-step-equation', 'found-powers'], step);
  ok(r.results[0].result === 'different' && r.results[1].result === 'extra' && r.results[1].seen === null, `compareSkills: a pick past the seen skills is extra (${JSON.stringify(r)})`);
  r = c(['lin-combine-first', 'found-powers'], step);
  ok(r.results[0].result === 'match' && r.results[1].result === 'extra', `compareSkills: a match and an extra (${JSON.stringify(r)})`);
  r = c([], step);
  ok(r.results.length === 0 && r.missed.length === 1 && r.missed[0].id === 'lin-combine-first' && r.missed[0].move === 'combine-like-terms', `compareSkills: missed, nothing picked (${JSON.stringify(r)})`);
  const two = { sure: true, moves: ['distribute', 'combine-like-terms'], skills: [{ id: 'lin-distribute', move: 'distribute' }, { id: 'found-combine-like-terms', move: 'combine-like-terms' }] };
  r = c(['lin-distribute'], two);
  ok(r.results[0].result === 'match' && r.missed.length === 1 && r.missed[0].id === 'found-combine-like-terms', `compareSkills: one of two seen named, the other missed (${JSON.stringify(r)})`);
  r = c(['lin-distribute'], { sure: false, moves: [], skills: [] });
  ok(!r.sure && r.results[0].result === 'notsure' && r.missed.length === 0, `compareSkills: the checker isn't sure, the pick stands (${JSON.stringify(r)})`);
  r = c(['lin-distribute', 'lin-distribute', ''], step);
  ok(r.results.length === 1, 'compareSkills: a repeated or empty pick counts once');
  // the whole problem: seen as the skill list of skillsUsed
  const u = ST.skillsUsed('Solve 2(x + 3) + 4x = 20', ['6x + 6 = 20', '6x = 14', 'x = 7/3'], { skills: D.skillsFor('Solve 2(x + 3) + 4x = 20', S), map: SKILLS });
  r = c(u.skills.map((e) => e.id), { sure: true, skills: u.skills });
  ok(r.results.every((x) => x.result === 'match') && r.missed.length === 0, `compareSkills: the whole problem, every skill named (${JSON.stringify(r)})`);
  ok(JSON.stringify(step) === JSON.stringify({ sure: true, moves: ['combine-like-terms'], skills: [{ id: 'lin-combine-first', move: 'combine-like-terms' }] }), 'compareSkills changes nothing it is given');
}

// realistic picks (review of Part B, finding 1): a "natural" pick for a step never reads Different. The reviewer's
// examples by hand, then every bank step the checker is sure of: each skill that lists the move the checker saw and is
// the problem's own skill or sits under it is a natural pick (the one a student who knows the move could tap)
{
  const SK = {}; SKILLS.forEach((sk) => { SK[sk.id] = sk; });
  const used = (text, lines, skills) => ST.skillsUsed(text, lines, { skills: skills || D.skillsFor(text, S, { prereqs: Object.fromEntries(SKILLS.map((sk) => [sk.id, sk.prerequisites || []])) }), map: SKILLS });
  const res = (u, i, pick) => ST.compareSkills([pick], u.steps[i], SKILLS).results[0];
  let u = used('Solve 2(x + 3) = 14', ['2x + 6 = 14', '2x = 8', 'x = 4'], ['lin-distribute']);
  ok(res(u, 1, 'found-one-step-equation').result === 'match' && res(u, 2, 'found-one-step-equation').result === 'match', 'picks: "Solve a one-step linear equation" for 2x + 6 = 14 → 2x = 8 and 2x = 8 → x = 4 is a match');
  ok(res(u, 1, 'lin-two-step').result === 'close' && res(u, 2, 'lin-distribute').result === 'close' && res(u, 0, 'found-distribute').result === 'close', 'picks: the problem\'s own skill and the skills under it that list the move are close');
  ok(res(u, 0, 'lin-distribute').result === 'match' && res(u, 1, 'quad-zero-product').result === 'different', 'picks: the problem\'s skill for its own move matches; a skill from another unit is different');
  u = used('Solve x + y = 10 and x - y = 2', ['2x = 12', 'x = 6', '6 + y = 10', 'y = 4'], ['sys-elimination']);
  ok(u.steps[2].sure && u.steps[2].skills[0].id === 'sys-elimination' && u.steps[3].skills[0].id === 'found-one-step-equation' && !u.skills.some((e) => e.id === 'lin-distribute'), `picks: a system's back-substitution and its last step (${u.steps.map((st) => st.skills.map((x) => x.id)).join(' | ')})`);
  ok(res(u, 3, 'found-one-step-equation').result === 'match' && res(u, 3, 'sys-substitution').seen === 'found-one-step-equation', 'picks: "6 + y = 10 → y = 4" is a one-step equation, whatever is picked');
  u = used('Solve 3x + 5x + 4 = 20', ['8x + 4 = 20', '8x = 16', 'x = 2'], ['lin-combine-first']);
  ok(u.steps.map((st) => st.skills[0].id).join() === 'lin-combine-first,found-one-step-equation,found-one-step-equation', `picks: 3x + 5x + 4 = 20, the skill of each step (${u.steps.map((st) => st.skills[0].id)})`);
  ok(res(u, 0, 'lin-combine-first').result === 'match' && res(u, 0, 'found-combine-like-terms').result === 'close' && res(u, 2, 'lin-combine-first').result === 'close' && res(u, 2, 'lin-two-step').result === 'close', 'picks: 3x + 5x + 4 = 20, "Combine like terms first" matches line 1 and is close on line 3');
  u = used('Solve y = 2x and x + y = 9', ['x + 2x = 9', '3x = 9', 'x = 3', 'y = 6'], ['sys-substitution']);
  ok(u.steps[0].skills[0].id === 'sys-substitution' && res(u, 0, 'sys-substitution').result === 'match' && u.steps[1].skills[0].id === 'found-combine-like-terms', `picks: a substitution with no parentheses names substitution (${u.steps.map((st) => st.skills.map((x) => x.id)).join(' | ')})`);
  u = used('Solve -2x + 5 > 11', ['-2x > 6', 'x < -3'], ['lin-ineq-flip']);
  ok(u.steps[0].skills[0].id === 'lin-ineq-two-step' && res(u, 0, 'found-one-step-equation').result === 'close', 'picks: an inequality\'s undo step stays on an inequality skill; the one-step equation is close');
  // the whole bank
  const tally = { match: 0, close: 0, different: 0, extra: 0, notsure: 0 }, perUnit = {}, ownTally = { match: 0, close: 0, different: 0 };
  let sureSteps = 0, mapped = 0, diffs = [];
  D.problems.forEach((p) => {
    if (!p.solution || !(p.skills || []).length) return;
    const text = p.target || p.text, P = S.analyzeProblem(text);
    if (!P.ok) return;
    const uu = ST.skillsUsed(P, p.solution, { skills: p.skills, map: SKILLS, word: !!p.story });
    const under = new Set(p.skills), stack = p.skills.slice();
    while (stack.length) { const x = stack.pop(); (SK[x] ? SK[x].prerequisites || [] : []).forEach((q) => { if (!under.has(q)) { under.add(q); stack.push(q); } }); }
    const unit = SK[p.skills[0]] ? SK[p.skills[0]].unit : '?';
    uu.steps.forEach((st) => {
      if (!st.sure) return;
      sureSteps++;
      if (!st.skills.length) return;
      mapped++;
      // every skill a seen step names lists that step's move and is the problem's skill or under it (never unrelated)
      st.skills.forEach((x) => ok(SK[x.id].moves.includes(x.move) && under.has(x.id), `picks ${p.id}: step ${st.to} ${x.id} lists ${x.move} and sits under the problem`));
      st.skills.forEach((x) => [...under].filter((id) => SK[id] && SK[id].moves.includes(x.move)).forEach((id) => {
        const r = ST.compareSkills([id], { sure: true, moves: st.moves, problem: st.problem, skills: [x] }, SKILLS).results[0];
        tally[r.result]++;
        (perUnit[unit] = perUnit[unit] || { match: 0, close: 0, different: 0 })[r.result] = ((perUnit[unit] || {})[r.result] || 0) + 1;
        if (p.skills.includes(id)) ownTally[r.result] = (ownTally[r.result] || 0) + 1;
        if (r.result === 'different' && diffs.length < 5) diffs.push(`${p.id} step ${st.to}: ${id} for ${x.id} (${x.move})`);
      }));
    });
  });
  ok(tally.different === 0 && tally.match > 0 && tally.close > 0, `picks: no natural pick over the bank is Different (${diffs.join('; ')})`);
  console.log(`Naming, realistic picks over the bank: ${sureSteps} steps the checker is sure of (${mapped} on a skill); natural picks (a skill under the problem that lists the step's move): match ${tally.match}, close ${tally.close}, different ${tally.different}; the problem's own skill as the pick: match ${ownTally.match}, close ${ownTally.close}, different ${ownTally.different}`);
  console.log('  by unit (match / close / different): ' + Object.keys(perUnit).sort().map((k) => `${k} ${perUnit[k].match || 0}/${perUnit[k].close || 0}/${perUnit[k].different || 0}`).join(', '));
}

// the naming words (Part B), English and Spanish: a "what it does" phrase for every move, and the feedback filled in
{
  MOVES.forEach((m) => ok(T.en['nm-what-' + m.id] && T.es['nm-what-' + m.id], `nm-what-${m.id}: what the move does, in both languages`));
  const filled = t('en', 'nm-different', { move: moveById['combine-like-terms'].name, n: 2, what: t('en', 'nm-what-combine-like-terms') });
  ok(filled === 'The checker saw “Combine like terms” on line 2: putting terms of the same kind together on one side.', `the Different sentence reads "${filled}"`);
  const filledEs = t('es', 'nm-different', { move: moveById['combine-like-terms'].es, n: 2, what: t('es', 'nm-what-combine-like-terms') });
  ok(filledEs === 'El revisor vio «Combinar términos semejantes» en la línea 2: juntar los términos del mismo tipo en un lado.', `the Spanish Different sentence reads "${filledEs}"`);
  ['nm-match', 'nm-close', 'nm-different', 'nm-different-whole', 'nm-extra', 'nm-missed', 'nm-missed-whole', 'nm-notsure', 'nm-xp'].forEach((k) => ['en', 'es'].forEach((lang) => {
    const w = t(lang, k, { skill: 'X', move: 'Y', what: 'z', n: 2, p: 1 });
    ok(w.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length <= 2 && !/\b(wrong|incorrect|failed|incorrecto|incorrecta|fallaste)\b/i.test(w), `${k} (${lang}): short and kind: "${w}"`);
  }));
  ok(CFG.naming && typeof CFG.naming.closeDepth === 'number', 'the config holds the naming numbers (naming.closeDepth)');
}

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

// sameProblem (used skills review, 5 of 5): after "Show the skills it used", the same problem typed again another way
// offers no naming, and any different problem still does. The engine reads both problems.
let samePairs = 0, sameBank = 0, sameBankCompared = 0, templateSummary = 'template check: not run';
if (ok(typeof ST.sameProblem === 'function' && typeof ST.readProblem === 'function', 'sameProblem and readProblem are exported')) {
  const R = ST.readProblem, same = (a, b) => { const A = R(a), B = R(b), s1 = ST.sameProblem(A, B), s2 = ST.sameProblem(B, A); samePairs++; ok(s1 === s2, `sameProblem is symmetric: "${a}" / "${b}"`); return s1; };
  const SAME = [
    // the old text key's bypasses
    ['Solve the system: y = 2x + 1 and x + y = 7', 'y = 2x + 1, x + y = 7'], ['Solve the system: y = 2x + 1 and x + y = 7', 'y = 2x + 1; x + y = 7'],
    ['y = 2x + 1 and x + y = 7', 'x + y = 7 and y = 2x + 1'], ['25 + 8w = 89', '89 = 8w + 25'],
    ['3x + 5x + 4 = 20', '(3x + 5x + 4) = 20'], ['3x + 5x + 4 = 20', '3x + 5x + 4 = (20)'], ['3x + 5x + 4 = 20', '3x+5x+4 = 20.0'], ['3x + 5x + 4 = 20', '3x + 5x + 4 = 020'],
    ['Evaluate 3x + 2 for x = 4', 'Evaluate 3x + 2 for x = +4'], ['Evaluate 3x + 2 for x = 4', 'Evaluate 3x + 2 for x = 4.0'], ['Evaluate 3x + 2 for x = 4', 'Evalúa 3*x + 2 para x = 4'],
    ['Solve x^2 - 5x + 6 = 0', 'Solve x*x - 5x + 6 = 0'], ['Solve x² − 5x + 6 = 0', 'x^2-5x+6=0'],
    ['Subtract 2x + 1 from 5x + 3', 'Simplify 5x + 3 − (2x + 1)'], ['Subtract 2x + 1 from 5x + 3', '5x + 3 - (2x + 1)'],
    // swapped sides, terms in another order, "*" or not, the verb, Spanish (the old key's known limits too)
    ['3x + 5x + 4 = 20', '20 = 3x + 5x + 4'], ['3x + 5x + 4 = 20', '5x + 4 + 3x = 20'], ['3x + 5x + 4 = 20', 'Solve 3*x + 5·x + 4 = 20'], ['3x + 5x + 4 = 20', 'Resuelve 3x + 5x + 4 = 20'],
    ['Solve 2(x + 3) = 14', '2(3 + x) = 14'], ['Simplify 3(x − 4) + 2x', 'Simplify 2x + 3(x - 4)'], ['Factor x^2 - 5x + 6', 'Factor 6 - 5x + x^2'],
    ['Solve 5x + y = 18 for x', 'Solve for x: y + 5x = 18'], ['Solve d = rt for t', 'Solve for t: d = r*t'],
    ['Solve 2x + 3 > 7', 'Solve 7 < 2x + 3'], ['Solve 1 < 2x + 3 < 7', 'Solve 7 > 3 + 2x > 1'], ['Solve x < 1 or x > 4', 'Solve x > 4 or x < 1'],
    ['Solve 3x = 10. Round to the nearest tenth.', 'Solve 3x = 10. Round to the nearest tenth'],
    ['f(x) = 3x + 5. Find f(2).', 'If f(x) = 3*x + 5, find f(2).'], ['f(x) = x^2 and g(x) = f(x) + 9. How does the graph of g compare to the graph of f?', 'f(x) = x² and g(x) = f(x) + 9. How does the graph of g compare to the graph of f?'],
    ['Find the vertex of y = (x − 4)² + 6', 'Find the vertex of f(x) = (x - 4)^2 + 6'], ['Make a dot plot of 3, 6, 7, 3, 3, 2, 3, 6. Find the mode.', 'Make a dot plot of 6, 3, 7, 3, 3, 2, 6, 3. Find the mode.'],
    ['Solve x² − 5x + 6 = 0 by factoring', 'Solve x^2 - 5x + 6 = 0 by factoring'], ['Find the slope of (1, 2) and (3, 8)', 'find the slope of (1,2) and (3,8)']];
  const DIFF = [
    // the old text key's collisions
    ['Make a dot plot of 3, 6, 7, 3, 3, 2, 3, 6. Find the mode.', 'Make a dot plot of 3, 6, 7, 3, 3, 2, 3, 6. Find the mean.'], ['Find the mean of 3, 6, 7, 3, 3, 2, 3, 6', 'Find the median of 3, 6, 7, 3, 3, 2, 3, 6'],
    ['Simplify x/2*(x+1)', 'Simplify x/2(x+1)'], ['Solve x/2*(x + 1) = 3', 'Solve x/2(x + 1) = 3'], ['Evaluate x/2*(x + 4) for x = 2', 'Evaluate x/2(x + 4) for x = 2'],
    ['f(x) = x^2 and g(x) = f(x) + 9. How does the graph of g compare to the graph of f?', 'f(x) = 2x and g(x) = f(x) + 9. How does the graph of g compare to the graph of f?'],
    ['f(x) = x^2 and g(x) = f(x) + 9. How does the graph of g compare to the graph of f?', 'g(x) = f(x) + 9. How does the graph of g compare to the graph of f?'],
    // a step already done, a Simplify problem and its own answer, another instruction
    ['3x + 5x + 4 = 20', '8x + 4 = 20'], ['3x + 4 = 20', '3x = 20 - 4'], ['Simplify 2(x + 3)', 'Simplify 2x + 6'], ['Simplify (x − 1)(x − 1)', 'Simplify (x − 1)²'], ['Solve 2x + 3 > 7', 'Solve -2x - 3 < -7'],
    ['Solve (x + 1)² = 2', 'Solve x² + 2x = 1'], ['Solve x² = x + 20', 'Solve x² − x = 20'], ['Simplify √2 · √8', 'Simplify 8/2'],
    ['Solve for x: 2x + 3y = 6', 'Solve for y: 2x + 3y = 6'], ['Solve 5x + y = 18 for x', 'Solve x + 5y = 18 for x'], ['Simplify 6x + 9', 'Factor 6x + 9'], ['Expand (x + 2)(x + 3)', 'Simplify (x + 2)(x + 3)'],
    ['Evaluate 3x + 2 for x = 4', 'Evaluate 3t + 2 for t = 4'], ['Evaluate 3x + 2 for x = 4', 'Evaluate 3x + 2 for x = -4'], ['Evaluate 3x + 2 for x = 4', 'Simplify 3(4) + 2'],
    ['Solve 3x = 10. Round to the nearest tenth.', 'Solve 3x = 10. Round to the nearest hundredth.'], ['Solve 3x = 10. Round to the nearest tenth.', 'Solve 3x = 10'],
    ['f(x) = 3x + 5. Find f(2).', 'f(x) = 3x + 5. Find x when f(x) = 2.'], ['f(x) = 3x + 5. Find f(2).', 'g(x) = 3x + 5. Find g(2).'],
    ['Solve the system: y = 2x + 1 and x + y = 7', 'Solve the system: b = 2a + 1 and a + b = 7'], ['Solve the system: y = 2x + 1 and x + y = 7', 'Solve the system: y = 2x + 1 and x + y = 8'],
    ['Solve 2x + 3 = 7', 'Solve 2x + 3 > 7'], ['Solve 2x + 3 > 7', 'Solve 7 > 2x + 3'], ['Solve 1 < 2x + 3 < 7', 'Solve 1 <= 2x + 3 < 7'], ['Solve x < 1 or x > 4', 'Solve x < 1 and x > 4'],
    ['Solve x² − 5x + 6 = 0 by factoring', 'Solve x² − 5x + 6 = 0 using the quadratic formula'], ['Solve x² − 5x + 6 = 0', 'Factor x² − 5x + 6'],
    ['Find the vertex of y = x² − 4x + 1', 'Write y = x² − 4x + 1 in vertex form'], ['Write an expression for 5 fewer than a number s', 'Write an expression for 5 more than a number s'],
    ['25 + 8w = 89', '25 + 8x = 89'], ['Find the slope of (1, 2) and (3, 8)', 'Find the slope of (2, 1) and (8, 3)'], ['Find the slope of (1, 2) and (3, 8)', '3x + 5x + 4 = 20'], ['', ''],
    // review 6 of 6: the sign in front of a group, a coefficient 1 with its sign, division and powers in their places
    ['Simplify x(x + 2) + 3x', 'Simplify x(x + 3) + 2x'], ['2(x + 1) - (x + 3) = 7', '3x - (2x + 1) = 7'], ['Simplify 12 / 3 * 2', 'Simplify 12 * 2 / 3'],
    ['6/2/3', '6/3/2'], ['(x^3)^2', '(x^2)^3'], ['-3(x + 5) - x', '5(-x - 3) + x'], ['2(x + 4) + 1x', '4(x + 2) - 1x'],
    ['Simplify 2(x + 4) + 1x', 'Simplify 4(x + 2) - 1x'], ['Solve 2(x + 4) + 1x = 9', 'Solve 4(x + 2) - 1x = 9'], ['Solve -3(x + 5) - x < 2', 'Solve 5(-x - 3) + x < 2'],
    ['Simplify 2(x + 1) - (x + 3)', 'Simplify 2(x + 1) + (x + 3)'], ['Simplify 5x - (2x - 3)', 'Simplify 5x - 2x + 3'], ['Solve 5x + 5(0) = 20', 'Solve 5x − 4(0) = 20'],
    ['Simplify x/2*(x+1)', 'Simplify (x + 1)/2 * x'], ['Solve 6/x/2 = 1', 'Solve 6/2/x = 1'], ['Simplify (x + 1) - x', 'Simplify (-x + 1) + x'], ['Simplify 1 + (x - 1)', 'Simplify (x + 1) - 1']];
  // review 6 of 6: written the same way, so still the same problem
  SAME.push(['Simplify 2(x + 4) + 1x', 'Simplify x + 2(4 + x)'], ['Simplify 2(x + 4) - 1x', 'Simplify 2(x+4) - x'], ['Simplify 3x + 2', 'Simplify 2 + x*3'],
    ['Simplify 3x + 2', 'Simplify 3x + 2 + 0'], ['Simplify 3x + 2', 'Simplify 1(3x + 2)'], ['Simplify 3x + 2', 'Simplify 3x + 2.'], ['3x + 4 = 20', '20 =   4 + 3x'],
    ['Simplify 3x - 2', 'Simplify 3x + -2'], ['Simplify 2(x + 1) - (x + 3)', 'Simplify -(3 + x) + 2(1 + x)'], ['Simplify 12 / 3 * 2', 'Simplify 2 * (12/3)'], ['(x^3)^2', '(x ^ 3) ^ 2'],
    ['Subtract 2 from 5x', 'Simplify 5x - 2'], ['Simplify (x + 1) - x', 'Simplify -x + (1 + x)']);
  SAME.forEach(([a, b]) => ok(same(a, b), `sameProblem: "${a}" and "${b}" are the same problem`));
  DIFF.forEach(([a, b]) => ok(!same(a, b), `sameProblem: "${a}" and "${b}" are different problems`));
  // review 6 of 6, a template check: small linear and polynomial expressions built as trees, two random ways of writing
  // each (terms and factors in another order, spaces, "*" or not); every pair the engine calls equivalent is the same
  // problem only when the two trees differ by order alone (as Simplify, as "= 7" and as "< 7")
  (function templateCheck() {
    let seed = 20261107;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const pickOne = (a) => a[Math.floor(rnd() * a.length)];
    const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; } return b; };
    const N = [2, 3, 4, 6], num = (v) => ({ t: 'num', v }), X = { t: 'x' }, prod = (...fs) => ({ t: 'prod', fs }), term = (neg, e) => ({ neg, e });
    const sum = (...terms) => ({ t: 'sum', terms }), div = (a, b) => ({ t: 'div', a, b }), pow = (b, e) => ({ t: 'pow', b, e });
    const simple = () => pickOne([() => num(pickOne(N)), () => X, () => prod(num(pickOne(N)), X)])();
    const group = () => { let a = simple(), b = simple(); while (a.t === b.t) b = simple(); return sum(term(false, a), term(rnd() < 0.5, b)); };
    const piece = () => pickOne([
      () => num(pickOne(N)), () => X, () => prod(num(pickOne(N)), X), () => prod(num(pickOne(N)), group()), () => prod(X, group()),
      () => div(pickOne([num(pickOne(N)), X, prod(num(pickOne(N)), X)]), num(pickOne(N))), () => div(div(num(pickOne(N)), num(pickOne(N))), num(pickOne(N))),
      () => prod(div(num(pickOne(N)), num(pickOne(N))), num(pickOne(N))), () => pow(X, num(pickOne([2, 3]))), () => pow(pow(X, num(pickOne([2, 3]))), num(pickOne([2, 3]))),
      () => prod(num(pickOne(N)), pow(X, num(2)))])();
    const top = () => {
      const n = 2 + Math.floor(rnd() * 2), terms = [];
      for (let i = 0; i < n; i++) { if (rnd() < 0.2) terms.push(term(rnd() < 0.6, group())); else terms.push(term(rnd() < 0.4, piece())); }
      return sum(...terms);
    };
    // the oracle: a tree's key with sums and products in sorted order, and nothing else changed
    const key = (e) => e.t === 'num' ? String(e.v) : e.t === 'x' ? 'x'
      : e.t === 'sum' ? 'S[' + e.terms.map((t) => (t.neg ? '-' : '+') + key(t.e)).sort().join(',') + ']'
      : e.t === 'prod' ? 'P[' + e.fs.map(key).sort().join(',') + ']' : e.t === 'div' ? 'D(' + key(e.a) + ',' + key(e.b) + ')' : 'W(' + key(e.b) + ',' + key(e.e) + ')';
    const val = (e, x) => e.t === 'num' ? e.v : e.t === 'x' ? x : e.t === 'sum' ? e.terms.reduce((s, t) => s + (t.neg ? -1 : 1) * val(t.e, x), 0)
      : e.t === 'prod' ? e.fs.reduce((p, f) => p * val(f, x), 1) : e.t === 'div' ? val(e.a, x) / val(e.b, x) : Math.pow(val(e.b, x), val(e.e, x));
    const sp = () => pickOne(['', ' ', ' ', '  ']);
    const write = (e) => {
      if (e.t === 'num') return String(e.v);
      if (e.t === 'x') return 'x';
      if (e.t === 'sum') return shuffle(e.terms).map((t, i) => { const w = t.e.t === 'sum' ? '(' + write(t.e) + ')' : write(t.e); return i === 0 ? (t.neg ? '-' : '') + w : sp() + (t.neg ? '-' : '+') + sp() + w; }).join('');
      if (e.t === 'prod') {
        const fs = shuffle(e.fs);
        return fs.map((f, i) => {
          const w = f.t === 'sum' || f.t === 'div' ? '(' + write(f) + ')' : write(f);
          if (i === 0) return w;
          const prev = fs[i - 1], implicit = (prev.t === 'num' && f.t !== 'num') || (prev.t === 'x' && f.t === 'sum');
          return (implicit && rnd() < 0.6 ? '' : sp() + '*' + sp()) + w;
        }).join('');
      }
      if (e.t === 'div') return (e.a.t === 'prod' ? '(' + write(e.a) + ')' : write(e.a)) + sp() + '/' + sp() + (e.b.t === 'num' || e.b.t === 'x' ? write(e.b) : '(' + write(e.b) + ')');
      return (e.b.t === 'x' ? 'x' : '(' + write(e.b) + ')') + sp() + '^' + sp() + write(e.e);
    };
    const XS = [0.37, 1.91, -2.3, 3.7];
    const buckets = {};
    for (let i = 0; i < 4000; i++) {
      const e = top(), vs = XS.map((x) => val(e, x));
      if (!vs.every(isFinite)) continue;
      const fp = vs.map((v) => v.toFixed(6)).join('|');
      (buckets[fp] = buckets[fp] || []).push(e);
    }
    const reads = new Map(), read = (t) => { if (!reads.has(t)) reads.set(t, R(t)); return reads.get(t); };
    const tally = { pairs: 0, orderOnly: 0, orderOnlySame: 0, written: 0, writtenSame: 0, notEngine: 0 }, bad = [];
    const comparePair = (e1, e2) => {
      const t1 = write(e1), t2 = write(e2);
      if (t1 === t2) return;
      const L1 = S.parseLine(t1), L2 = S.parseLine(t2);
      if (L1.kind !== 'expr' || L2.kind !== 'expr' || !S.sameExpr(L1, L2)) { tally.notEngine++; return; }
      tally.pairs++;
      const order = key(e1) === key(e2);
      const forms = L1.vars.length ? [['Simplify ', ''], ['Solve ', ' = 7'], ['Solve ', ' < 7']] : [['Simplify ', '']];   // no letter: nothing to solve
      forms.forEach(([a, b]) => {
        const r = ST.sameProblem(read(a + t1 + b), read(a + t2 + b));
        if (order) { tally.orderOnly++; if (r) tally.orderOnlySame++; else bad.push('same expected: ' + a + t1 + b + ' / ' + a + t2 + b); }
        else { tally.written++; if (r) { tally.writtenSame++; bad.push('different expected: ' + a + t1 + b + ' / ' + a + t2 + b); } }
      });
    };
    Object.keys(buckets).forEach((fp) => {
      const L = buckets[fp].slice(0, 10);
      for (let i = 0; i < L.length; i++) { comparePair(L[i], L[i]); for (let j = i + 1; j < L.length; j++) comparePair(L[i], L[j]); }
    });
    ok(tally.written > 300 && tally.orderOnly > 300, `sameProblem template check: enough pairs (${tally.written} written differently, ${tally.orderOnly} by order alone)`);
    ok(bad.length === 0, `sameProblem template check: every pair as the trees say (${bad.slice(0, 6).join('; ')})`);
    templateSummary = `template check: ${tally.pairs} equivalent pairs the engine reads (${Object.keys(buckets).length} values), as Simplify, "= 7" and "< 7": ` +
      `${tally.written} written differently (${tally.writtenSame} called the same), ${tally.orderOnly} the same up to order, spaces and "*" (${tally.orderOnlySame} called the same)`;
  }());
  // a bank word problem is the same problem as its target typed in (the page reads a word problem by its target)
  const w1 = D.problems.find((p) => p.id === 'word-1');
  ok(ST.sameProblem(R(w1.target), R('25 + 8w = 89')) && ST.sameProblem(R(w1.target), R('8w + 25 = 89')), 'sameProblem: word-1 (its target) and "25 + 8w = 89" / "8w + 25 = 89" typed in are the same problem');
  // the bank: every problem is the same problem as itself, and no two different bank problems are the same problem
  const reads = D.problems.map((p) => ({ p, P: R(p.target || p.text) })), buckets = {};
  reads.forEach((r) => { ok(!r.P.ok || ST.sameProblem(r.P, r.P), `sameProblem: ${r.p.id} is the same problem as itself`); const k = r.P.ok ? r.P.kind + '|' + r.P.verb : 'unread'; (buckets[k] = buckets[k] || []).push(r); });
  const pairs = [];
  Object.keys(buckets).forEach((k) => { const L = buckets[k]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { sameBankCompared++; if (ST.sameProblem(L[i].P, L[j].P)) pairs.push(L[i].p.id + ' = ' + L[j].p.id); } });
  sameBank = pairs.length;
  ok(pairs.length === 0, `sameProblem: no two different bank problems are the same problem (${pairs.slice(0, 8).join(', ')})`);
  // problems of other kinds are never the same problem (a reading and an unreadable text, two kinds)
  ok(!ST.sameProblem(R('3x + 5x + 4 = 20'), R('Find x: 3x + 5x + 4 = 20')), 'sameProblem: a reading and an unreadable text are different problems');
  ok(!ST.sameProblem(null, R('3x = 6')) && !ST.sameProblem(R('3x = 6'), undefined), 'sameProblem: no reading is never the same problem');
}

// The example under an answer box (src/steps.js answerLike, review finding S-1): it is picked by the question's shape
// alone, never by its answer, so a changed example can never point at the answer; and no question of the bank (its
// text, or a story's target) or of the check-up items has it as its finished answer or can't read it (finding S-2).
let likeQuestions = 0;
{
  const AL = CFG.answerLike, items = require('../data/diagnostic-items.json').items, qs = new Set(items.map((i) => i.text));
  D.problems.forEach((p) => { if (p.text) qs.add(p.text); if (p.target) qs.add(p.target); });
  ok(Object.keys(AL).every((k) => typeof AL[k] === 'string'), 'answerLike: one example per shape in src/steps-config.js');
  // step Q9 (changed on purpose): a question of whole numbers alone ("Simplify −5 − 6") has a whole number as its example,
  // not "2.75"; read here from the question's own words, never its answer
  const whole = (q) => /^[A-Za-záéíóúñ]+ (?:[\d ()+·×÷²³−]|\^\d)+\.?$/.test(String(q).trim());
  const blind = (P, q) => {
    if (!P || !P.ok) return null;
    const ans = String(P.answerText || '');
    const key = P.kind === 'statement' ? (P.topic === 'inequality' ? ((ans.match(/<=|>=|[<>≤≥]/g) || []).length > 1 ? 'compound' : 'ineq') : / or |,/.test(ans) ? 'two' : 'eq')
      : P.kind === 'expr' ? (P.verb === 'factor' ? 'factor' : P.numeric ? (whole(q) ? 'int' : 'num') : P.verb === 'simplify' ? 'expr' : null)
      : P.kind === 'system' ? 'system' : (P.kind === 'vertex-point' || (P.kind === 'graph' && /^\(.*,.*\)$/.test(ans))) ? 'point' : null;
    const vs = P.variables || [];
    return key && AL[key] ? AL[key].split('{v}').join(P.variable || 'x').split('{v1}').join(vs[0] || 'x').split('{v2}').join(vs[1] || 'y') : null;
  };
  const differs = [], answers = [], unread = [], wholes = [], notWhole = [];
  qs.forEach((q) => {
    let P = null; try { P = S.analyzeProblem(q); } catch (e) { P = null; }
    const ex = ST.answerLike(q);
    likeQuestions++;
    if (ex !== blind(P, q)) differs.push(q + ' -> ' + ex);
    if (ex === AL.int) { wholes.push(q); if (!/^[-−]?\d+$/.test(String(P.answerText))) notWhole.push(q + ' = ' + P.answerText); }
    if (ex) { let r = null; try { r = S.check(q, [ex]); } catch (e) { r = null; } if (r && r.state === 'complete') answers.push(q + ' -> ' + ex); if (!r || (r.state !== 'wrong' && r.state !== 'incomplete')) unread.push(q + ' -> ' + ex + ' ' + (r && r.state)); }
  });
  ok(likeQuestions > 1000, `answerLike: the bank and the check-up items give enough questions (${likeQuestions})`);
  ok(differs.length === 0, `answerLike: every question's example is the one its shape alone gives (${differs.slice(0, 6).join('; ')})`);
  ok(answers.length === 0, `answerLike: no question has its example as its finished answer (${answers.slice(0, 6).join('; ')})`);
  // step Q9 (finding first-run-11 / student-persona-5: "Like 2.75" under "Simplify −5 − 6")
  ok(/^\d+$/.test(AL.int) && ST.answerLike('Simplify −5 − 6') === AL.int && ST.answerLike('Simplify −45 ÷ (−5)') === AL.int && ST.answerLike('Simplify 3/4 + 1/8') === AL.num && ST.answerLike('Simplify 2.5 + 1') === AL.num, `answerLike: whole numbers alone get a whole number (${ST.answerLike('Simplify −5 − 6')}), a fraction or a point keeps "${AL.num}"`);
  ok(wholes.length > 100 && notWhole.length === 0, `answerLike: every question with a whole-number example has a whole-number answer (${wholes.length} questions; ${notWhole.slice(0, 5).join('; ')})`);
  // the shape alone, for the check-up's first keys: an inequality question, one sign or two
  ok(ST.answerKind('Solve 3 − 2x > 9') === 'ineq' && ST.answerKind('Solve 2 < 3x − 1 ≤ 20') === 'compound' && ST.answerKind('Solve 7x = 21') === 'eq' && ST.answerKind('no question') === null, 'answerKind: the shape of a question, null when it is not read');
  ok(CFG.keyboard.checkupIneq.slice().sort().join() === ['<', '>', '≤', '≥'].sort().join() && !CFG.keyboard.checkupIneq.some((k) => CFG.keyboard.checkupFirst.includes(k)), 'the check-up adds all four signs to its first keys on an inequality question, so none points at the answer');
  // review finding S-2: a system in other letters gets its example in those letters, which the checker reads
  ok(ST.answerLike('Solve the system: a + c = 7 and 9a + 5c = 55') === 'a = 1.5, c = 2.5', 'answerLike: a system in a and c gets "a = 1.5, c = 2.5"');
  ok(unread.length === 0, `answerLike: the checker reads every example for its question (${unread.slice(0, 6).join('; ')})`);
}

// The December 2026 review, 4.4: hints and the input hint that fit the kind of problem.
// (a) "What's next?" level 1 on a graph problem marks ONE part of it (its first equation, else its first point, else a
// "7 units to the right" phrase), never the answer and never a part that is the whole line, except where no such part
// is there (a number to plot on a number line); a story marks nothing (checked above).
let graphParts = 0, graphPlans = 0;
{
  D.problems.forEach((p) => {
    const text = p.target || p.text, P = S.analyzeProblem(text);
    if (!P.ok || P.kind !== 'graph' || p.story) return;
    const pl = ST.plan(P, null, {});
    if (!pl.ok) return;
    graphPlans++;
    const part = pl.text.slice(pl.focus.start, pl.focus.end), flat = (x) => S.normalize(String(x)).replace(/\s+/g, '');
    if (part.length < pl.text.length) graphParts++;
    ok(part.trim() === part && part.length > 0, `4.4 ${p.id}: the marked part has no spaces at its ends ("${part}")`);
    ok(part.length === pl.text.length || flat(part) !== flat(P.answerText || ''), `4.4 ${p.id}: the marked part is not the answer ("${part}")`);
    ok(part.length === pl.text.length || flat(part) !== flat(p.solution[0] || ''), `4.4 ${p.id}: the marked part is not line 1 of the solution ("${part}")`);
  });
  ok(graphPlans > 60 && graphParts / graphPlans >= 0.9, `4.4: at least 90% of the graph problems mark one part, not the whole problem (${graphParts} of ${graphPlans})`);
  const partOf = (text) => { const pl = ST.plan(S.analyzeProblem(text), null, {}); return pl.text.slice(pl.focus.start, pl.focus.end); };
  ok(partOf('Graph x + y = −5 and y = 3x + 3. Where do the lines cross?') === 'x + y = -5', `4.4: the first equation whole, never "y = -5" (${partOf('Graph x + y = −5 and y = 3x + 3. Where do the lines cross?')})`);
  ok(partOf('Plot the point that is 7 units to the right of the origin and 1 unit up.') === '7 units to the right', '4.4: a units phrase is marked');
  ok(partOf('The point (2, −4) moves 6 units to the right and 3 units up. Where does it land?') === '(2, -4)', '4.4: the starting point is marked');
  ok(partOf('Plot the point (3, −2).') === 'plot the point (3, -2)', `4.4: a point that is the answer is never the marked part (${partOf('Plot the point (3, −2).')})`);
  ok(partOf('Sketch f(x) = 2x for 0 ≤ x ≤ 2 and f(x) = 4 for 2 < x ≤ 4.') === 'f*(x) = 2x', '4.4: the first piece of a piecewise function is marked');
  // an absolute value or a square root stays inside the marked equation, never cut at "f(x) = -" or "y ="
  [['Graph f(x) = −|x − 3| + 2.', 'f*(x) = -abs(x - 3) + 2'], ['Graph f(x) = 2√(x + 4) − 4.', 'f*(x) = 2sqrt(x + 4) - 4'],
    ['The graph of f is y = √(x + 4) + 2. State the domain and range.', 'y = sqrt(x + 4) + 2'],
    ['Use the graphs of f(x) = |x| + 1 and g(x) = 3 to solve f(x) = g(x).', 'f*(x) = abs(x) + 1']].forEach(([q, want]) => {
    ok(partOf(q) === want, `4.4: the whole equation with |…| or √ is marked in "${q}" (${partOf(q)})`);
  });
  D.problems.forEach((p) => {
    const P = S.analyzeProblem(p.target || p.text);
    if (!P.ok || P.kind !== 'graph' || p.story) return;
    const pl = ST.plan(P, null, {}), part = pl.ok ? pl.text.slice(pl.focus.start, pl.focus.end) : '';
    ok(!/[=<>+\-*\/]\s*$/.test(part), `4.4 ${p.id}: the marked part never ends at a sign ("${part}")`);
  });
}
// (b) the hint words of a catch-all slip (sign slip, arithmetic, other) on a graph, data or graph-move problem (the
// kh- keys of src/strings.js, which src/app.js shapeHint uses): every key in English and Spanish, filled with line
// labels, at most two sentences, a question at hint 1, never "both sides", "term" or "between {p} and {n}", and through
// the leak guard against every such problem of the bank; and line 1's grey text for those problems (the placeholder-
// keys), words with no digit, so it never names a number of the problem.
let shapeLeaks = 0;
{
  const shapes = { graph: (P) => P.kind === 'graph', data: (P) => P.kind === 'data', shift: (P) => P.kind === 'func' && P.mode === 'compare',
    seq: (P) => P.kind === 'classify' && P.classify.type === 'sequence' };   // step A2: "arithmetic or geometric?", where "check the arithmetic" would name an answer
  const mids = ['sign-slip', 'arithmetic', 'other'];
  const probs = D.problems.map((p) => ({ p, P: S.analyzeProblem(p.target || p.text) })).filter((x) => x.P.ok);
  Object.keys(shapes).forEach((sh) => {
    const mine = probs.filter((x) => shapes[sh](x.P));
    ok(mine.length > 0, `4.4: the bank has ${sh} problems`);
    mids.forEach((mid) => ['q', 'n'].forEach((f) => ['en', 'es'].forEach((lang) => {
      const key = 'kh-' + sh + '-' + mid + '-' + f, raw = (lang === 'es' ? T.es : T.en)[key];
      if (!ok(typeof raw === 'string' && raw.length > 0, `4.4: ${lang}:${key} is there`)) return;
      ok(/\{n\}/.test(raw), `4.4: ${lang}:${key} names the line by its number`);
      ok(!/both sides|ambos lados|los dos lados|\bterms?\b|t[ée]rminos?|\{p\}/i.test(raw), `4.4: ${lang}:${key} speaks the problem's shape, not an equation's ("${raw}")`);
      if (f === 'q') ok(/\?/.test(raw), `4.4: ${lang}:${key} asks a question`);
      const filled = raw.replace(/\{n\}/g, lang === 'es' ? 'la línea 1' : 'line 1');
      ok((filled.match(/[.?!](\s|$)/g) || []).length <= 2, `4.4: ${lang}:${key} is at most two sentences`);
      mine.forEach((x) => { shapeLeaks++; ok(!S.leakCheck(filled, x.P, x.p.story ? { model: x.p.target } : undefined), `4.4: ${lang}:${key} passes the leak guard on ${x.p.id}`); });
    })));
  });
  ['en', 'es'].forEach((lang) => {
    const kp = (lang === 'es' ? T.es : T.en)['kh-part'];
    ok(typeof kp === 'string' && /\{n\}/.test(kp) && /\{part\}/.test(kp) && !/\{p\}/.test(kp), `4.4: ${lang}:kh-part names the line and the part`);
    ['placeholder-point', 'placeholder-number-line', 'placeholder-boundary', 'placeholder-choose', 'placeholder-read', 'placeholder-data', 'placeholder-data-word', 'placeholder-shift', 'placeholder-func'].forEach((k) => {
      const v = (lang === 'es' ? T.es : T.en)[k];
      ok(typeof v === 'string' && v.length > 0 && v.length <= 42 && !/\d/.test(v), `4.4: ${lang}:${k} is short words with no number ("${v}")`);
    });
  });
}

// K03 (Simplify review, proof track): a line whose every letter term has 0 in front is a line to decide ("classify",
// desc zero-letter, the term's letter), never "undo multiplying or dividing" or the formula; hint 4's words built from
// the frame stay at two sentences and pass the leak guard on every special-answer bank problem, English and Spanish.
{
  const zp = (prob, line) => ST.plan(S.analyzeProblem(prob), line, {});
  [['Solve 4(x + 3) - x = 3x + 3', '0x = -9', 'x'], ['Solve 4(x + 3) - x = 3x + 3', '0x = 0', 'x'], ['Solve 4(x + 3) - x = 3x + 3', '0x > 5', 'x'],
    ['Solve 4(x + 3) - x = 3x + 3', '0x >= -2', 'x'], ['Solve 4(x + 3) - x = 3x + 3', '0x^2 = 5', 'x'], ['Solve x^2 - 5x + 6 = 0', '0x^2 = 5', 'x'],
    ['Solve x^2 - 5x + 6 = 0', '0x > 5', 'x'], ['Solve the system: x + y = 4, x + y = 10', '0y = 6', 'y'], ['Solve 4(x + 3) - x = 3x + 3', '0x + 5 = 9', 'x']].forEach(([prob, line, letter]) => {
    const p = zp(prob, line);
    ok(p && p.ok && p.move === 'classify' && p.desc === 'zero-letter' && p.letter === letter, `K03: ${line} on "${prob}" plans classify / zero-letter / ${letter}: ${p && p.move} ${p && p.desc} ${p && p.letter}`);
  });
  const two = zp('Solve 4(x + 3) - x = 3x + 3', '2x + 0x = 6');
  ok(two && two.ok && two.move !== 'classify' && !two.desc, `K03: 2x + 0x = 6 is not a zero-letter line: ${two && two.move}`);
  const fill = (tpl, prm) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (prm[k] != null ? prm[k] : '{' + k + '}'));
  const sentences = (s) => s.split(/(?<=[.?!])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/).filter(Boolean).length;
  let zeroChecked = 0;
  D.problems.filter((pr) => { const P = S.analyzeProblem(pr.text); return P.ok && P.kind === 'statement' && P.set && (P.set.none || P.set.all); }).forEach((pr) => {
    const P = S.analyzeProblem(pr.text);
    ['en', 'es'].forEach((lg) => {
      const L = lg === 'es' ? T.es : T.en;
      const desc = fill(L['move-desc-zero-letter'], { v: P.variable || 'x' });
      const move = lg === 'es' ? 'Decide el tipo' : 'Decide the type';
      const text = fill(L.guided, { from: lg === 'es' ? 'la línea 2' : 'line 2', move, desc });
      zeroChecked++;
      ok(sentences(text) <= 2, `K03: hint 4 with the zero-letter words is at most two sentences (${lg}): ${text}`);
      ok(!S.leakCheck(text, P), `K03: hint 4 with the zero-letter words passes the leak guard on ${pr.id} (${lg}): ${text}`);
    });
  });
  ok(zeroChecked >= 16, `K03: the zero-letter words checked on the special-answer bank problems (${zeroChecked})`);
}

// K04 (Simplify review, proof track): a letter to the power 0 or 1 left in the work plans an exponent rule
{
  [['Simplify (6x^2) ÷ (3x^2)', '2x^0'], ['Simplify 3x - x', '2x^1'], ['Simplify x^5 * x^0', 'x^5x^0'], ['Simplify (4x^3)(x^0)', '4x^3 * x^0']].forEach(([prob, line]) => {
    const p = ST.plan(S.analyzeProblem(prob), line, {});
    ok(p && p.ok && p.move === 'exponent-rule', `K04: ${line} on "${prob}" plans exponent-rule: ${p && (p.move || p.reason)}`);
  });
}

// K14 (after the merge): a named form written with its sides swapped as the last line gets fin-swap from the engine, and
// the plan says the same (reason 'swap', the name as written), never a move such as distribute, write-equation or
// simplify-number on a line that has nothing left of them
{
  const NAME = /^\s*([a-z](?:\s*\(\s*[a-z]\s*\))?|[a-z]_\{?[a-z0-9]+\}?)\s*$/i;
  let swaps = 0;
  D.problems.forEach((p) => {
    const text = p.target || p.text, sol = p.solution || [];
    if (!sol.length) return;
    const h = String(sol[sol.length - 1]).split('=');
    if (h.length !== 2 || !NAME.test(h[0]) || NAME.test(h[1])) return;
    const sw = h[1].trim() + ' = ' + h[0].trim(), lines = sol.slice(0, -1).concat([sw]);
    const r = S.check(text, lines, p.story ? { word: true } : undefined);
    if (r.messageKey !== 'fin-swap') return;
    swaps++;
    const pl = ST.plan(S.analyzeProblem(text), sw, { word: !!p.story, lines });
    ok(!pl.ok && pl.reason === 'swap' && pl.name === r.messageParams.v, `K14: ${p.id}: the swapped last line ${sw} plans the swap sentence, not ${pl.move || pl.reason}`);
  });
  ok(swaps >= 35, `K14: the bank's swapped named forms are read (${swaps})`);
  const P = S.analyzeProblem('Write g(x) = f(x) - 6 for f(x) = 4x - 8');
  if (P.ok) { const pl = ST.plan(P, '4x - 8 - 6 = g(x)', {}); ok(!pl.ok ? pl.reason !== 'swap' : true, 'K14: without the lines the plan does not guess a swap'); }
}

// Step Q3 (student-persona-6): numberStep, the number-line reading of a number-only line of two numbers for hint 4
// ("Start at 22 on a number line and move 62 to the left."): the two numbers as written and the direction, never where
// the walk lands; null for anything else. And the hint-4 switches of src/steps-config.js.
{
  const NXC = require('../src/steps-config.js'), TT = require('../src/strings.js');
  [['Simplify 22 − 62', '22', '62', 'left'], ['22 - 62', '22', '62', 'left'], ['Simplifica −7 + 3', '−7', '3', 'right'], ['(−7) + 3', '−7', '3', 'right'], ['3.5 − 9', '3.5', '9', 'left'], ['Evaluate 7 + 15', '7', '15', 'right']]
    .forEach(([t, a, b, dir]) => { const ns = ST.numberStep(t); ok(ns && ns.a === a && ns.b === b && ns.dir === dir && Object.keys(ns).sort().join() === 'a,b,dir', `Q3 numberStep: "${t}" is ${a}, ${b}, ${dir} (${JSON.stringify(ns)})`); });
  ['5 − (−2)', '−8 − 5 + 6', '2x + 3', '12 ÷ 4', '3 · 4', 'Solve 2x = 4', '40', '', '22 − 62 = −40', 'x − 5'].forEach((t) => ok(ST.numberStep(t) === null, `Q3 numberStep: "${t}" is not read (${JSON.stringify(ST.numberStep(t))})`));
  ok(ST.numberStep(null) === null && ST.numberStep(undefined) === null, 'Q3 numberStep: no text, no reading');
  const moveIds = (require('../data/moves.json').moves || require('../data/moves.json')).map((m) => m.id);
  ok(NXC.guided && Array.isArray(NXC.guided.nameOnly) && NXC.guided.nameOnly.every((m) => moveIds.indexOf(m) >= 0) && NXC.guided.fromLine === true, 'Q3: the hint-4 switches name real moves');
  // the sentence built from the line passes the leak guard on its own problem, in both languages, and never says where it lands
  let walks = 0;
  D.problems.forEach((p) => {
    if (p.story) return;
    const P = S.analyzeProblem(p.text), ns = P.ok && P.numeric ? ST.numberStep(P.body || P.raw) : null;
    if (!ns) return;
    ['en', 'es'].forEach((lg) => {
      const text = S.fillMessage(TT[lg]['guided-from-' + ns.dir], { a: ns.a, b: ns.b });
      walks++;
      ok(!S.leakCheck(text, P, undefined), `Q3 numberStep: ${p.id} "${text}" passes the leak guard`);
      ok(text.indexOf(String(P.answerText)) < 0 || ns.a === String(P.answerText) || ns.b === String(P.answerText), `Q3 numberStep: ${p.id} "${text}" does not say ${P.answerText}`);
    });
  });
  ok(walks >= 6, `Q3 numberStep: the bank has number-only lines of two numbers to walk (${walks})`);
  console.log(`  Step Q3: hint 4's number-line sentence: ${walks} bank and pool sentences (English and Spanish) through the leak guard`);
}

fails.slice(0, 30).forEach((f) => console.log('FAIL steps: ' + f));
console.log(`What's next?: ${plans} plans over ${D.problems.length} problems (${finished} finished, ${onlyRound} with only the rounding left), ${examples} examples finished by the engine, ${leakChecks} words through the leak guard in English and Spanish, moves: ${Object.keys(byMove).map((k) => k + ' ' + byMove[k]).join(', ')}; sameProblem: ${samePairs} hand pairs, ${sameBankCompared} bank pairs compared (${sameBank} the same problem), ${templateSummary}; 4.4: ${graphParts} of ${graphPlans} graph problems mark one part, ${shapeLeaks} shape hints through the leak guard; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
