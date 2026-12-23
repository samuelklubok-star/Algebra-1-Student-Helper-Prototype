/*
 * Checks the worked examples (data/examples.json through src/examples.js, small steps part 1, section 4) in Node.
 * Usage: node test/examples.js
 *
 *  - every skill with examples has three (easy, typical, harder); every step names a move from data/moves.json and has a
 *    why in English and Spanish (at most two sentences, no banned words); a story example has its story in both languages;
 *  - the engine finishes every example step by step (StepCheck.verifyExample); the ones with letters the engine can't
 *    read (check: 'second') get a second, independent check here: random numbers for the letters, the answer line
 *    solved for the letter, and every line and the original equation must hold at those numbers;
 *  - no example is a practice problem of the bank; the Spanish problem text reads for the engine;
 *  - pick() for every practice problem of every skill with examples: an example that is not that problem, passes the
 *    engine against it and the leak guard in both languages;
 *  - classify problems (extension 7): a balanced set chosen without the student's answer (flipping the answer word never
 *    changes it), covering every answer word the skill's examples use, never the student's own item, every step verified
 *    in both languages; outside such a set the strict classify leak rule still holds;
 *  - the dropped list names the skills of the two units with no verifiable example; ES5.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const X = require('../src/examples.js');
const EXH = require('../data/examples.json');
const EXP = require('../data/examples-pool.json');
// every example: the hand-written ones, then the generated ones (part 2) for the skills they do not cover
const EX = { skills: Object.assign({}, EXP.skills, EXH.skills), dropped: EXH.dropped.concat(EXP.dropped.filter((d) => !EXH.skills[d.skill] && !EXP.skills[d.skill] && !EXH.dropped.some((h) => h.skill === d.skill))) };   // a skill both files drop is listed once, as src/examples.js lists it
const MOVES = require('../data/moves.json');
const ST = require('../src/steps.js');
const SKILLS = require('../data/skills.json');
const math = require('mathjs');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const moveIds = new Set(MOVES.map((m) => m.id));
const twoSentences = (s) => String(s).split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length <= 2;
const banned = (s) => /\b(wrong|incorrect|failed|incorrecto|mal hecho|fallaste)\b/i.test(s);
const norm = (s) => S.normalize(String(s)).replace(/\s+/g, '');
const body = (s) => String(s).replace(/^\s*\S+\s*/, '');

// ---------------------------------------------------------------------------- the second check (letters)
// "Solve <equation> for <v>": random values for the other letters; the last line gives v; every line holds.
function toMath(s) {
  return String(s).replace(/−/g, '-').replace(/·/g, '*').replace(/²/g, '^2').replace(/\s+/g, '')
    .replace(/(\d)([A-Za-z(])/g, '$1*$2').replace(/([A-Za-z])([A-Za-z(])/g, '$1*$2').replace(/\)([A-Za-z0-9(])/g, ')*$1');
}
function secondCheck(ex) {
  const m = /^Solve\s+(.+?)\s+for\s+([A-Za-z])\s*$/.exec(ex.problem);
  if (!m) return { ok: false, reason: 'not a "Solve ... for v" problem' };
  const v = m[2], eqs = [m[1]].concat(ex.steps.map((st) => st.line)), last = ex.steps[ex.steps.length - 1].line;
  const lm = new RegExp('^\\s*' + v + '\\s*=\\s*(.+)$').exec(last);
  if (!lm) return { ok: false, reason: 'the last line is not "' + v + ' = ..."' };
  const letters = Array.from(new Set(eqs.join(' ').replace(/[^A-Za-z]/g, '').split(''))).filter((l) => l !== v);
  let tried = 0;
  for (let k = 0; k < 40; k++) {
    const scope = {};
    letters.forEach((l) => { scope[l] = (k % 2 ? 1 : -1) * (1 + ((k * 7 + l.charCodeAt(0)) % 9)) + 0.5 * ((k + 1) % 3); });
    let val;
    try { val = math.evaluate(toMath(lm[1]), scope); } catch (e) { return { ok: false, reason: 'cannot evaluate ' + last + ': ' + e.message }; }
    if (!isFinite(val)) continue;
    scope[v] = val;
    tried++;
    for (let i = 0; i < eqs.length; i++) {
      const sides = eqs[i].split('=');
      if (sides.length !== 2) return { ok: false, reason: 'not an equation: ' + eqs[i] };
      let l, r;
      try { l = math.evaluate(toMath(sides[0]), scope); r = math.evaluate(toMath(sides[1]), scope); } catch (e) { return { ok: false, reason: 'cannot evaluate ' + eqs[i] + ': ' + e.message }; }
      if (!(Math.abs(l - r) < 1e-9 * Math.max(1, Math.abs(l)))) return { ok: false, reason: eqs[i] + ' fails at ' + JSON.stringify(scope) };
    }
  }
  return tried >= 20 ? { ok: true } : { ok: false, reason: 'too few samples' };
}

// ---------------------------------------------------------------------------- the data
const bankTexts = new Set(D.problems.map((p) => norm(body(p.target || p.text))));
let total = 0, engineChecked = 0, secondChecked = 0, stories = 0, generated = 0;
Object.keys(EX.skills).forEach((skill) => {
  const list = EX.skills[skill];
  ok(SKILLS.some((s) => s.id === skill), `${skill}: a skill in the map`);
  ok(list.length === 3 && list.map((e) => e.level).join() === 'easy,typical,harder', `${skill}: three examples, easy then typical then harder (${list.map((e) => e.level)})`);
  list.forEach((ex) => {
    total++;
    const where = `${skill} ${ex.level} "${ex.problem}"`;
    ok(ex.steps.length >= 1 && ex.steps.every((st) => st.line && moveIds.has(st.move) && st.why && st.whyEs), `${where}: every step has a line, a move from data/moves.json and a why in both languages`);
    ex.steps.forEach((st) => ok(twoSentences(st.why) && twoSentences(st.whyEs) && !banned(st.why) && !banned(st.whyEs), `${where}: why "${st.why}" / "${st.whyEs}": at most two sentences, no banned words`));
    if (ex.story) { stories++; ok(!!ex.storyEs && twoSentences(ex.story) && twoSentences(ex.storyEs), `${where}: the story in both languages, short`); }
    // no line only writes the line before again, and where the engine is sure which move a step made, the step's label
    // is that move (review 4b-11)
    ex.steps.forEach((st, i) => { if (i) ok(norm(st.line) !== norm(ex.steps[i - 1].line), `${where}: step ${i + 1} ("${st.line}") is not the line before written again`); });
    {
      let PP = null;
      try { PP = S.analyzeProblem(ex.problem); } catch (e) { PP = null; }
      if (PP && PP.ok) ex.steps.forEach((st, i) => {
        let m = null;
        try { m = ST.moveTaken(PP, i ? ex.steps[i - 1].line : null, st.line, { word: !!ex.story }); } catch (e) { m = null; }
        if (m && m.sure) ok(m.moves.indexOf(st.move) >= 0, `${where}: step ${i + 1} ("${st.line}") is labeled ${st.move}, the engine is sure it is ${m.moves.join(' or ')}`);
      });
    }
    if (ex.pool) generated++;
    ok(!bankTexts.has(norm(body(ex.problem))), `${where}: not a practice problem of the bank`);
    if (ex.check === 'second') {
      const r = secondCheck(ex);
      ok(r.ok, `${where}: the second check (random numbers for the letters) holds (${r.reason})`);
      if (r.ok) secondChecked++;
      ok(!S.analyzeProblem(ex.problem).ok, `${where}: marked for the second check only because the engine can't read it`);
    } else {
      const v = S.verifyExample(ex.problem, X.lines(ex));
      ok(v.ok, `${where}: the engine finishes every step (${v.reason}${v.index != null ? ' at step ' + (v.index + 1) : ''})`);
      if (v.ok) engineChecked++;
      // (a meaning question, Part 4 item 14: its Spanish text holds the Spanish choices, so its lines are the Spanish words)
      const esLines = S.analyzeProblem(ex.problem).kind === 'interpret' ? ex.steps.map((st) => st.lineEs || st.line) : X.lines(ex);
      const esText = X.problemIn(ex, 'es'), es = S.verifyExample(esText, esLines);
      ok(es.ok, `${where}: the Spanish problem "${esText}" reads and finishes too (${es.reason})`);
      ok(esText !== ex.problem, `${where}: the Spanish problem text differs (the verb is translated, or the words are given in Spanish)`);
      // (a classify story carries its whole Spanish text; the reader gives a classify problem no lang, the same word is the check)
      if (ex.problemEs) { const Pe = S.analyzeProblem(ex.problemEs), Pn = S.analyzeProblem(ex.problem); ok(Pe.ok && (Pe.lang === 'es' || (Pe.kind === 'classify' && Pn.kind === 'classify')) && Pe.answerText === Pn.answerText, `${where}: its Spanish words "${ex.problemEs}" read as Spanish and build the same expression (${Pe.answerText} / ${Pn.answerText})`); }
    }
    // the words of the example never hold the word "answer" in a way that gives one away: every line is a step the engine checked
  });
  // the three differ from each other
  ok(new Set(list.map((e) => norm(body(e.problem)))).size === 3, `${skill}: three different problems`);
});
ok(total === Object.keys(EX.skills).length * 3, `${total} examples in all`);

// every unit (part 2): every skill has examples or is in a dropped list with a reason
{
  const units = SKILLS.map((s) => s.id);
  const droppedIds = (EX.dropped || []).map((d) => d.skill);
  units.forEach((id) => ok((EX.skills[id] && EX.skills[id].length === 3) || droppedIds.includes(id), `${id}: three examples or a stated reason for none`));
  (EX.dropped || []).forEach((d) => ok(SKILLS.some((s) => s.id === d.skill) && !EX.skills[d.skill] && d.reason && d.reason.length > 20, `dropped ${d.skill}: a real skill, no examples, a reason`));
  ok(Object.keys(EXP.skills).every((id) => !EXH.skills[id]), 'the generated pool never repeats a hand-written skill');
  console.log(`  units: ${units.length} skills, ${units.filter((id) => EX.skills[id]).length} with examples (${Object.keys(EXP.skills).length} generated), ${droppedIds.length} dropped`);
}

// ---------------------------------------------------------------------------- pick() against the bank
let picks = 0, noPick = [], special = [];
D.problems.forEach((p) => {
  const text = p.target || p.text, P = S.analyzeProblem(text);
  if (!P.ok) return;
  const skills = (p.skills || []).filter((id) => EX.skills[id]);
  if (!skills.length) return;
  const exclude = [text].concat(D.problems.filter((q) => (q.skills || []).some((id) => (p.skills || []).includes(id))).map((q) => q.target || q.text));
  const leak = p.story ? { model: p.target } : undefined;
  const pk = X.pick(skills, P, { exclude, leak });
  // a problem whose answer is "no solution" or "all real numbers": every example of its skill ends the same way (the
  // engine calls that the same answer), so the page falls back to the template example of the next move
  if (!pk) { (/no solution|all real numbers|infinitely many/i.test(String(P.answerText)) ? special : noPick).push(p.id); return; }
  // (a pool problem whose skill examples all share a number with it falls back to the template example on the page)
  picks++;
  ok(pk.items.length >= 1 && pk.items.every((ex) => norm(body(ex.problem)) !== norm(body(text))), `${p.id}: the picked examples are not the student's problem`);
  ok(pk.items.every((ex) => !exclude.some((q) => norm(body(q)) === norm(body(ex.problem)))), `${p.id}: no picked example is in its practice set`);
  pk.items.forEach((ex) => {
    const v = S.verifyExample(ex.problem, X.lines(ex), P);
    ok(v.ok, `${p.id}: "${ex.problem}" verifies against the student's problem (${v.reason})`);
    // a classify problem's balanced set may name an answer word (it is chosen without the answer: the classify section
    // below); every other example passes the leak guard
    if (P.kind !== 'classify' && !(P.kind === 'data' && P.guessAs && pk.balanced)) ['en', 'es'].forEach((lang) => X.wordsOf(ex, lang).forEach((w) => { const lk = S.leakCheck(w, P, leak); ok(!lk, `${p.id} (${lang}): "${w}" gives away ${lk && (lk.form || lk.value)}`); }));
  });
  if (P.kind !== 'classify' && !(P.kind === 'data' && P.guessAs)) ok(pk.items[pk.at].level === 'typical' || !pk.items.some((e) => e.level === 'typical'), `${p.id}: the typical example comes first when it fits`);
  // the levels stay in order easy → harder
  const order = pk.items.map((e) => X.levels.indexOf(e.level));
  ok(order.every((v, i) => !i || v > order[i - 1]), `${p.id}: the fitting examples are in level order`);
});
// Part 4 review fix: a pick-one question (a meaning question, a graph to choose) is compared by its question and the
// SET of its choices: no example is a bank problem with its choices in another order (it would show that problem's
// key), and fits() refuses such a copy of the student's problem or of its practice set
{
  const bankQ = {};
  D.problems.forEach((p) => { const q = X.choiceKey(p.target || p.text); if (q) (bankQ[q] = bankQ[q] || []).push(p.id); });
  let choiceEx = 0;
  Object.keys(EX.skills).forEach((sk) => EX.skills[sk].forEach((ex) => {
    const q = X.choiceKey(ex.problem);
    if (!q) return;
    choiceEx++;
    ok(!bankQ[q], `${sk} example "${ex.problem.slice(0, 60)}…" is not a bank problem with its choices reordered (${(bankQ[q] || []).join(', ')})`);
  }));
  ok(choiceEx >= 20 && Object.keys(bankQ).length >= 80, `choice questions compared by their set of choices: ${choiceEx} examples against ${Object.keys(bankQ).length} bank questions`);
  const rock = 'A rock is thrown from the ground, and h(t) = −16t(t − 2) is its height in feet after t seconds. What does the zero t = 2 mean? (A) the rock rises 2 feet each second (B) the rock is highest after 2 seconds (C) the rock lands on the ground after 2 seconds (D) the rock starts 2 feet above the ground [key C] [skill quad-interpret-context] [tag D intercept-axis-swap]';
  const rock2 = 'A rock is thrown from the ground, and h(t) = −16t(t − 2) is its height in feet after t seconds. What does the zero t = 2 mean? (A) the rock starts 2 feet above the ground (B) the rock is highest after 2 seconds (C) the rock rises 2 feet each second (D) the rock lands on the ground after 2 seconds [key D] [skill quad-interpret-context] [tag A intercept-axis-swap]';
  const exR = { level: 'typical', problem: rock2, steps: [{ line: 'the rock lands on the ground after 2 seconds', move: 'interpret', why: 'x', whyEs: 'x' }] };
  const other = S.analyzeProblem('In C = 8h + 25, C is the cost in dollars to rent a kayak for h hours. What does 25 mean? (A) the cost for each hour (B) the number of hours (C) the fee paid once to rent [key C]');
  ok(X.choiceKey(rock) === X.choiceKey(rock2) && X.fits(exR, S.analyzeProblem(rock), {}).ok === false, 'fits: the student\'s own meaning question with its choices reordered is refused');
  ok(X.fits(exR, other, { exclude: [rock] }).reason === 'in-practice-set', 'fits: a practice-set question with its choices reordered is refused');
  // a decimal with no 0 in front right after "Solve" keeps its point (the reader once read "Solve .5x + 3 = 7" as
  // 5x + 3 = 7, so an example on 5x + 3 = 7 was refused as the student's own problem)
  const half = S.analyzeProblem('Solve .5x + 3 = 7');
  ok(X.fits({ level: 'typical', problem: 'Solve 5x + 3 = 7', steps: [{ line: '5x = 4', move: 'undo-add-sub', why: 'x', whyEs: 'x' }, { line: 'x = 4/5', move: 'undo-mult-div', why: 'x', whyEs: 'x' }] }, half, {}).reason !== 'same-problem', 'fits: "Solve 5x + 3 = 7" is not the same problem as "Solve .5x + 3 = 7"');
  ok(!X.fits({ level: 'typical', problem: 'Solve 0.5x + 3 = 7', steps: [{ line: '0.5x = 4', move: 'undo-add-sub', why: 'x', whyEs: 'x' }, { line: 'x = 8', move: 'undo-mult-div', why: 'x', whyEs: 'x' }] }, half, {}).ok, 'fits: "Solve 0.5x + 3 = 7" is refused for "Solve .5x + 3 = 7" (the same equation)');
  const g1 = 'Which graph shows y = 3x + 5? A: the line through (0, 5) and (1, 8). B: the line through (5, 0) and (6, 3). C: the line through (0, 5) and (3, 6).';
  const g2 = 'Which graph shows y = 3x + 5? A: the line through (0, 5) and (1, 8). B: the line through (0, 5) and (3, 6). C: the line through (5, 0) and (6, 3).';
  ok(X.choiceKey(g1) === X.choiceKey(g2) && X.choiceKey(g1) !== X.choiceKey(g1.replace('3x + 5', '3x + 4')) && X.choiceKey('Solve 2x + 3 = 7') === null, 'choiceKey: a graph to choose with its choices reordered is the same question; another question or no choices is not');
}
ok(noPick.filter((id) => !/^pool-/.test(id)).length === 0, `every hand-written practice problem with a skill that has examples gets one (not: ${noPick.join(', ')})`);
// 41 since the Part 4 review fix: the generator no longer draws a question twice with its choices reordered, so the pool's
// old pool-quad-interpret-context-6 (pool-quad-interpret-context-2 reordered) is a new rock question, and like -5 and -9
// every example of its skill holds its key's words (the leak guard refuses them); 40 before
ok(noPick.length <= 41, `at most a few pool problems fall back to the template example (${noPick.length}: ${noPick.slice(0, 12).join(', ')})`);
ok(special.every((id) => /^pool-lin-special-cases-|^lin-10$|^sys-4$|^pool-sys-number-of-solutions-/.test(id)), `special-answer problems fall back to the template example (${special.join(', ')})`);

// ---------------------------------------------------------------------------- classify problems: balanced sets
// (extension 7) the examples of a one-word classification are chosen without the student's answer: flipping the answer
// word never changes the set or the first one shown; the set covers every answer word of the vocabulary that the skill's
// examples use; it never holds the student's own item (the same number, list or table); every step verifies in both
// languages. An example alone (strict mode, no balanced set) still never names the right word.
let clProblems = 0, clPicked = 0;
{
  const flip = (P, w) => { const Q = Object.assign({}, P, { answerText: w }); Q.classify = Object.assign({}, P.classify, { answer: w, meaning: w === 'yes' ? 'function' : w === 'no' ? 'not a function' : w }); return Q; };
  const meanings = (P) => (P.classify.type === 'function' ? ['function', 'not a function'] : Object.keys(P.classify.vocab));
  const sig = (pk) => (pk ? pk.skill + '#' + pk.at + '#' + pk.items.map((e) => e.problem).join('|') : 'none');
  D.problems.forEach((p) => {
    const text = p.target || p.text, P = S.analyzeProblem(text);
    if (!P.ok || P.kind !== 'classify') return;
    clProblems++;
    const skills = (p.skills || []).filter((id) => EX.skills[id]);
    ok(skills.length > 0, `${p.id}: a classify problem whose skill has worked examples`);
    const exclude = [text].concat(D.problems.filter((q) => (q.skills || []).some((id) => (p.skills || []).includes(id))).map((q) => q.target || q.text));
    const leak = p.story ? { model: p.target } : undefined;
    const pk = X.pick(skills, P, { exclude, leak, level: 'typical' });
    ok(!!pk && pk.balanced === true, `${p.id}: a balanced set of examples (${pk ? pk.items.length : 0})`);
    if (!pk) return;
    clPicked++;
    // the same whatever the answer would be: every word of the vocabulary as the answer, and the page's other levels
    Object.keys(P.classify.vocab).forEach((w) => {
      ok(sig(X.pick(skills, flip(P, w), { exclude, leak, level: 'typical' })) === sig(pk), `${p.id}: the set and the first one shown stay the same with "${w}" as the answer`);
    });
    ok(sig(X.pick(skills, P, { exclude, leak, level: 'easy' })) === sig(pk), `${p.id}: the level asked for does not choose the first one of a classify set`);
    // covers every answer word of the student's vocabulary that the skill's examples use
    const words = (list) => Array.from(new Set(list.map((ex) => { const Q = S.analyzeProblem(ex.problem); return Q.ok && Q.kind === 'classify' ? Q.classify.meaning : null; }).filter((w) => w && meanings(P).includes(w)))).sort();
    const need = words(X.forSkill(pk.skill)), have = words(pk.items);
    ok(need.join() === have.join() && need.join() === X.classifyWords(pk.skill, P).join(), `${p.id}: the set covers every word the skill's examples use (${have} of ${need})`);
    ok(need.length !== 1, `${p.id}: never a set that ends on one word of its vocabulary only (${need})`);
    const mine = S.classifyItem(P);
    pk.items.forEach((ex) => {
      const Q = S.analyzeProblem(ex.problem);
      ok(Q.ok && S.classifyItem(Q) !== mine, `${p.id}: "${ex.problem}" is not the student's own item`);
      ['en', 'es'].forEach((lang) => { const v = S.verifyExample(X.problemIn(ex, lang), X.lines(ex), P); ok(v.ok, `${p.id} (${lang}): "${X.problemIn(ex, lang)}" verifies against the student's problem (${v.reason})`); });
    });
  });
  ok(clProblems > 0 && clPicked === clProblems, `every classify bank problem gets a balanced set (${clPicked} of ${clProblems})`);
  // the student's own item in the set: refused, and a word left with no example leaves the set unbalanced: none
  const P1 = S.analyzeProblem('Is √8 rational or irrational?'), pk1 = X.pick(['found-classify-rational'], P1, {});
  ok(pk1 === null, `the student's own number as the skill's only "irrational" example: the set cannot be balanced, so none (${pk1 && pk1.items.length})`);
  const P2 = S.analyzeProblem('Is √25 rational or irrational?'), pk2 = X.pick(['found-classify-rational'], P2, {});
  ok(pk2 && pk2.items.length === 2 && pk2.items.every((e) => !/√25/.test(e.problem)), 'the student\'s own number is left out; the other two still cover both words');
  ok(X.pick(['found-classify-rational'], flip(P2, 'irrational'), {}) && sig(X.pick(['found-classify-rational'], flip(P2, 'irrational'), {})) === sig(pk2), 'and the same with the answer flipped');
  // strict mode (no balanced set): an example naming the right word is refused by the leak guard
  const ex7 = X.forSkill('found-classify-rational').find((e) => /√25/.test(e.problem)), P7 = S.analyzeProblem('Is √49 rational or irrational?');
  ok(!X.fits(ex7, P7, {}).ok && X.fits(ex7, P7, {}).reason === 'leak' && X.fits(ex7, P7, { balanced: true }).ok, 'outside a balanced set the strict classify leak rule still refuses an example naming the right word');
  // the leak guard itself is unchanged for every hint: a sentence naming only the right word is a leak
  ok(!!S.leakCheck('So √49 is rational.', P7) && !S.leakCheck('Is it rational or irrational?', P7), 'the strict classify leak rule still holds for hints');
  // a spread question gets a balanced spread set; a center question gets the spread examples (another question)
  const P3 = S.analyzeProblem('The data is 3, 5, 6, 7, 9, 60. Which spread is best, the IQR or the standard deviation?'), pk3 = X.pick(['stat-shape-center'], P3, {});
  ok(pk3 && X.classifyWords('stat-shape-center', P3).join() === 'IQR,standard deviation' && sig(X.pick(['stat-shape-center'], flip(P3, 'standard deviation'), {})) === sig(pk3), 'a spread question: a balanced spread set, the same with the answer flipped');
  const P4 = S.analyzeProblem('The data is 3, 5, 6, 7, 9, 60. Which center is best, the mean or the median?'), pk4 = X.pick(['stat-shape-center'], P4, {});
  ok(pk4 && pk4.items.length === 3 && X.classifyWords('stat-shape-center', P4).length === 0, 'a center question: the three spread examples (another question, no center word)');
  // a yes / no question about a relation: the function examples, by meaning
  const P5 = S.analyzeProblem('Does each input have just one output? {(2, 1), (4, 3), (2, 8)}'), pk5 = X.pick(['func-is-function'], P5, {});
  ok(pk5 && X.classifyWords('func-is-function', P5).join() === 'function,not a function' && sig(X.pick(['func-is-function'], flip(P5, 'yes'), {})) === sig(pk5), 'a yes / no question: the function examples cover both meanings, the same with the answer flipped');
  // the context problems, after a named add-vs-multiply slip (home skill: the table skill): the table set covers both words
  const P6 = S.analyzeProblem('A garden has 12 tomato plants. The number of plants triples each year. Is the growth linear or exponential?'), pk6 = X.pick(['exp-linear-or-exp-table'], P6, {});
  ok(pk6 && X.classifyWords('exp-linear-or-exp-table', P6).join() === 'exponential,linear' && sig(X.pick(['exp-linear-or-exp-table'], flip(P6, 'linear'), {})) === sig(pk6), 'a story problem with the table skill\'s examples: linear and exponential both, the same with the answer flipped');
  // every balanced set covers every answer word the skill's examples end on, of any question they ask: a center
  // question whose data is the standard deviation example's data gets no set (the rest would end on IQR only)
  const anyWords = (list) => Array.from(new Set(list.map((ex) => { const Q = S.analyzeProblem(ex.problem); return Q.ok && Q.kind === 'classify' ? Q.classify.meaning : null; }).filter(Boolean))).sort().join();
  const P8 = S.analyzeProblem('The data is 4, 6, 7, 8, 10. Which center is best, the mean or the median?'), pk8 = X.pick(['stat-shape-center'], P8, {});
  ok(pk8 === null, `a center question on the data of the skill's only "standard deviation" example: the set would end on IQR only, so none (${pk8 && pk8.items.map((e) => e.problem).join(' | ')})`);
  ok(pk4 && anyWords(pk4.items) === anyWords(X.forSkill('stat-shape-center')), 'a center question\'s spread set ends on both spread words');
  D.problems.forEach((p) => {
    const P = S.analyzeProblem(p.target || p.text);
    if (!P.ok || P.kind !== 'classify') return;
    const pk = X.pick((p.skills || []).filter((id) => EX.skills[id]), P, {});
    if (pk) ok(anyWords(pk.items) === anyWords(X.forSkill(pk.skill)), `${p.id}: the set ends on every word the skill's examples use, of any question (${anyWords(pk.items)})`);
  });
  // the student's own item reordered or respelled is still the student's own item (by value): left out of the set
  const P9 = S.analyzeProblem('Is √3 + 4 rational or irrational?'), pk9 = X.pick(['num-classify-sum-product'], P9, {});
  ok(!pk9 || pk9.items.every((e) => !/4 \+ √3/.test(e.problem)), `the student's "√3 + 4" never sees the example "4 + √3" (${pk9 && pk9.items.map((e) => e.problem).join(' | ')})`);
  const P10 = S.analyzeProblem('Is sqrt 8 rational or irrational?'), pk10 = X.pick(['found-classify-rational'], P10, {});
  ok(pk10 === null, `"sqrt 8" is the √8 example's own number: the set cannot be balanced, so none (${pk10 && pk10.items.map((e) => e.problem).join(' | ')})`);
  // a line in words has its Spanish (lineEs): the engine reads it as the same word, so the Spanish example checks out too
  Object.keys(EX.skills).forEach((id) => EX.skills[id].forEach((ex, i) => {
    const P = S.analyzeProblem(ex.problem);
    ex.steps.forEach((st, j) => {
      const words = String(st.line).replace(/\b(?:Q[13]|sqrt|pi)\b/g, '').match(/[A-Za-z]{2,}/g) || [];
      if (P.ok && P.kind === 'classify' && words.length) ok(!!st.lineEs, `${id} ${i}: step ${j + 1} "${st.line}" has its Spanish (lineEs)`);
    });
    if (ex.steps.some((st) => st.lineEs) && ex.check !== 'second') {
      const v = S.verifyExample(ex.problem, ex.steps.map((st) => st.lineEs || st.line), null);
      ok(v.ok, `${id} ${i}: the Spanish lines (${ex.steps.map((st) => st.lineEs || st.line).join(' / ')}) check out as the English ones do (${v.reason})`);
      ok(X.wordsOf(ex, 'es').every((w) => !/\b(?:rational|irrational|linear|exponential|neither|function|IQR|standard deviation)\b/.test(w)), `${id} ${i}: no English answer word among the Spanish words`);
    }
  }));
  console.log(`  classify: ${clPicked} of ${clProblems} bank problems get a balanced set`);
}

// ---------------------------------------------------------------- a line whose answer is words, in Spanish (step A2)
// The Spanish page shows a problem's own lines (the sample, a Quick review's worked lines, "Find the mistake", the full
// solution, an example's step) through esLine: "median = 13" is "mediana = 13", "geometric" is "geométrica". The engine
// reads the Spanish lines the same way, line by line, and no English answer word is left in one.
{
  const TS = require('../src/strings.js').es, WORDS = { none: TS['warm-ans-none'], all: TS['warm-ans-all'], noneReal: TS['sol-ans-none-real'] };
  const EN = /\b(?:median|mean|mode|range|through|and|line|open|closed|arithmetic|geometric|neither|rational|irrational|linear|exponential|positive|negative|weak|strong|moderate|left|right|up|down|solid|dashed|function|not|yes|above|below|lower|upper|half|min|max|solutions?|all|numbers|domain|zeros|intercept|vertex|axis|dot|at|increasing|decreasing|maximum|minimum|asymptote|rise|run|test|shaded)\b/i;
  const sig = (r) => JSON.stringify([r.ok, r.state, r.firstWrong, (r.lines || []).map((L) => [L.status, (L.tags || []).join()])]);
  let read = 0, inWords = 0;
  const left = [], differ = [];
  D.problems.forEach((p) => {
    const text = p.target || p.text, P = S.analyzeProblem(text), o = p.story ? { word: true } : undefined;
    [p.sample, p.solution].forEach((lines) => {
      if (!lines || !P.ok || P.kind === 'interpret') return;
      read++;
      const es = lines.map((l) => X.esLine(l, P, WORDS));
      es.forEach((l) => { if (EN.test(l)) left.push(p.id + ': ' + l); });
      if (es.join('\n') === lines.join('\n')) return;
      inWords++;
      if (sig(S.check(text, lines, o)) !== sig(S.check(text, es, o))) differ.push(p.id + ': ' + es.join(' / '));
    });
  });
  ok(read > 2500 && inWords > 350, `esLine: ${read} samples and solutions read, ${inWords} with an answer in words`);
  ok(!left.length, `esLine leaves no English answer word (${left.slice(0, 4).join('; ')})`);
  ok(!differ.length, `the engine reads each Spanish line as it reads the English one (${differ.slice(0, 4).join('; ')})`);
  const said = [['median = 13', 'Find the median of 20, 2, 5, 16, 13.', 'mediana = 13'], ['geometric', 'Is the sequence 6, 12, 24, 48, … arithmetic or geometric?', 'geométrica'], ['neither', 'Is the sequence 7, 10, 14, 19, … arithmetic, geometric, or neither?', 'ninguna de las dos'],
    ['no solution', 'Solve 2x + 1 = 2x + 5', WORDS.none], ['2x = 4', 'Solve 2x + 1 = 5', '2x = 4']];
  ok(said.every((x) => X.esLine(x[0], x[1], WORDS) === x[2]), `esLine by hand: ${said.map((x) => X.esLine(x[0], x[1], WORDS)).join(' | ')}`);
  Object.keys(EX.skills).forEach((id) => EX.skills[id].forEach((ex, i) => ex.steps.forEach((st, j) => {
    const P = S.analyzeProblem(ex.problem);
    if (!P.ok || ex.check === 'second' || P.kind === 'interpret') return;
    const l = st.lineEs || X.esLine(st.line, P, WORDS);
    ok(!EN.test(l), `${id} ${i}: step ${j + 1} "${l}" has no English word on the Spanish page`);
  })));
  console.log(`  a line in words: ${inWords} samples and solutions read the same in Spanish`);
}

// a problem that is itself an example: the other two still fit; a typed problem with no skill example: null
{
  const P = S.analyzeProblem('Solve 2x + 3 = 11'), pk = X.pick(['lin-two-step'], P, {});
  ok(pk && pk.items.length === 2 && pk.items.every((e) => e.problem !== 'Solve 2x + 3 = 11'), 'the student\'s own problem is never the example; the other two levels fit');
  // a skill still dropped (Part 4 opened linf-slope-graph, the one named here before), when any is left
  const stillDropped = EX.dropped.length ? EX.dropped[0].skill : null;
  ok((!stillDropped || X.pick([stillDropped], P, {}) === null) && X.pick([], P, {}) === null, `no examples for a skill (one of the dropped ones, ${stillDropped}): null`);
  // Part 3, extension 1: the formula examples are finished by the engine now (no second check), so they can show; never
  // as the student's own formula problem, nor as the same problem with its terms reordered
  const PL = S.analyzeProblem('Solve 3x + y = 12 for x'), PL2 = S.analyzeProblem('Solve y + 3x = 12 for x');
  ok(X.forSkill('lin-formula-rearrange').every((e) => e.check !== 'second') && X.fits(X.forSkill('lin-formula-rearrange')[0], P, {}).ok, 'a formula example is finished by the engine and fits a one-letter problem');
  ok(X.fits(X.forSkill('lin-formula-rearrange')[1], PL, {}).ok === false && X.fits(X.forSkill('lin-formula-rearrange')[1], PL2, {}).ok === false, 'a formula example is never the student\'s own formula problem (same text, or the same equation reordered)');
  ok(X.dropped().length === EX.dropped.length && X.skillsWithExamples().length === Object.keys(EX.skills).length, 'the module reads the hand-written data and the generated pool');
}

// ---------------------------------------------------------------------------- preferSkill(): the problem's own skill first
// (plan item 10) when the slip's home skill is a prerequisite of it, direct or through the map; else the order as given
{
  const pre = Object.fromEntries(SKILLS.filter((s) => (s.prerequisites || []).length).map((s) => [s.id, s.prerequisites]));
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(eq(X.preferSkill(['found-one-step-equation', 'lin-combine-first'], 'lin-combine-first', pre), ['lin-combine-first', 'found-one-step-equation']), 'a home skill under the problem\'s skill through the map (one-step → two-step → combine first): the problem\'s skill first');
  ok(eq(X.preferSkill(['lin-two-step', 'found-one-step-equation', 'lin-combine-first'], 'lin-combine-first', pre), ['lin-combine-first', 'lin-two-step', 'found-one-step-equation']), 'a direct prerequisite: the problem\'s skill first, the rest in their order, no repeat');
  ok(eq(X.preferSkill(['found-one-step-equation', 'found-one-step-equation', 'lin-combine-first'], 'lin-combine-first', pre), ['lin-combine-first', 'found-one-step-equation', 'found-one-step-equation']), 'the page\'s list (the marked slip\'s skill, the hint\'s, then the problem\'s): the problem\'s skill first');
  ok(eq(X.preferSkill(['expr-factor-trinomial', 'lin-combine-first'], 'lin-combine-first', pre), ['expr-factor-trinomial', 'lin-combine-first']), 'a home skill that is not under the problem\'s skill: the order as given');
  ok(eq(X.preferSkill(['lin-combine-first', 'found-one-step-equation'], 'found-one-step-equation', pre), ['lin-combine-first', 'found-one-step-equation']), 'the other way round (the problem\'s skill under the slip\'s): the order as given');
  ok(eq(X.preferSkill(['found-one-step-equation', 'lin-two-step'], 'found-one-step-equation', pre), ['found-one-step-equation', 'lin-two-step']), 'a slip on its own skill: the order as given');
  ok(eq(X.preferSkill(['found-one-step-equation', 'lin-combine-first'], 'lin-combine-first', null), ['found-one-step-equation', 'lin-combine-first']) && eq(X.preferSkill(['found-one-step-equation', 'lin-combine-first'], null, pre), ['found-one-step-equation', 'lin-combine-first']), 'no map or no problem skill: the order as given');
  ok(eq(X.preferSkill([], 'lin-combine-first', pre), []) && eq(X.preferSkill([null, 'found-one-step-equation', 'lin-combine-first'], 'lin-combine-first', pre), ['lin-combine-first', 'found-one-step-equation']), 'an empty list stays empty; empty entries are dropped');
  ok(!SKILLS.some((s) => X.preferSkill([s.id], s.id, pre).join() !== s.id), 'no skill is under itself: the map has no cycle that moves a skill ahead of itself');
  // through pick(): a sign slip named on a foundation step of "Solve 3x + 5x + 4 = 20" (its skill lin-combine-first; the
  // engine names 8x + 4 = 20 → 8x = 24 move-term-sign, home found-one-step-equation): today's order gives the one-step
  // example, the preferred order the multi-step one
  const text = 'Solve 3x + 5x + 4 = 20', P = S.analyzeProblem(text);
  const r = S.check(text, ['8x + 4 = 20', '8x = 24']), mid = D.pickMistake(r), home = D.skillOfMistake(mid);
  ok(r.ok && r.firstWrong === 1 && home === 'found-one-step-equation' && D.skillsFor(text, S, { prereqs: pre })[0] === 'lin-combine-first', `the slip is named with a foundation home skill (${mid} → ${home}) on a lin-combine-first problem`);
  const today = [home, home, 'lin-combine-first'], pref = X.preferSkill(today, 'lin-combine-first', pre);
  const before = X.pick(today, P, {}), after = X.pick(pref, P, {});
  ok(before && before.skill === 'found-one-step-equation' && before.items[before.at].problem === 'Solve 3x = 21', `today's order: the one-step example (${before && before.items[before.at].problem})`);
  ok(after && after.skill === 'lin-combine-first' && after.items[after.at].problem === 'Solve 4x + 5 − x = 17' && X.lines(after.items[after.at]).join('|') === '3x + 5 = 17|3x = 12|x = 4', `the preferred order: the multi-step example of the problem's skill (${after && after.items[after.at].problem})`);
  // the problem's skill has no fitting example: pick() falls through to today's order
  const fake = { 'made-up-skill': ['lin-two-step'] }, fb = X.pick(X.preferSkill(['lin-two-step', 'made-up-skill'], 'made-up-skill', fake), S.analyzeProblem('Solve 4x − 3 = 13'), {});
  ok(fb && fb.skill === 'lin-two-step', 'a problem skill with no example: the slip\'s home skill example as before');
  // a slip on a one-step problem keeps the one-step example (the home skill is the problem's skill)
  const one = X.pick(X.preferSkill(['found-one-step-equation', 'found-one-step-equation'], 'found-one-step-equation', pre), S.analyzeProblem('Solve 5x = 30'), {});
  ok(one && one.skill === 'found-one-step-equation' && one.items[one.at].problem === 'Solve 3x = 21', 'a one-step problem: the one-step example as before');
  // how many bank and pool samples change their level-3 example skill under the rule (printed, never fails)
  let changed = 0, kept = 0, noHome = 0;
  D.problems.forEach((p) => {
    if (!p.sample || !p.sample.length) return;
    const t = p.target || p.text;
    let rr; try { rr = S.check(t, p.sample); } catch (e) { return; }
    if (!rr.ok || rr.firstWrong < 0) return;
    const hm = D.skillOfMistake(D.pickMistake(rr));
    if (!hm) { noHome++; return; }
    const sk = p.skills || [], ex = [t].concat(D.problems.filter((q) => (q.skills || []).some((id) => sk.includes(id) || id === hm)).map((q) => q.target || q.text)), lk = p.story ? { model: p.target } : undefined;
    const b = X.pick([hm].concat(sk), rr.problem, { exclude: ex, leak: lk }), a = X.pick(X.preferSkill([hm].concat(sk), sk[0], pre), rr.problem, { exclude: ex, leak: lk });
    if ((b && b.skill) !== (a && a.skill)) changed++; else kept++;
  });
  console.log(`  preferSkill: ${changed} practice samples get their own skill's example instead of the slip's home skill's, ${kept} keep it, ${noHome} have no home skill`);
}

// ---------------------------------------------------------------------------- vertex form with h < 0 (Part 3 review)
// The student's own completed square is never shown: x² + 8x + 3 must not get an example whose square is (x + 4)²
// (the leak guard once built "(x+-4)^2" for h < 0 and let the pool example y = x² + 8x + 7 through).
{
  const P = S.analyzeProblem('Rewrite in vertex form: y = x² + 8x + 3'), got = X.pick(['quad-vertex-form-convert'], P);
  const lines = got && got.items ? [].concat.apply([], got.items.map((e) => [e.problem].concat(e.steps.map((st) => st.line)))) : [];
  ok(lines.length > 0 && lines.every((l) => String(l).replace(/\s+/g, '').indexOf('(x+4)²') < 0 && String(l).replace(/\s+/g, '').indexOf('x²+8x+16') < 0),
    'vertex form, h < 0: no example shows the student\'s own square (x + 4)²: ' + lines.join(' | '));
}

// ---------------------------------------------------------------------------- function notation in Spanish (extension 12)
// every problem in function notation the page can show (bank and pool, check-up items, warm-ups, examples) has its
// words in Spanish (esFunc, problemNodes on the Spanish page): no English word left, the math kept, and the engine
// reads the Spanish text as the same problem; a graph phrase answer has its Spanish words (funcPhrase, answerTextEs)
{
  const W = require('../data/warmups.json'), I = require('../data/diagnostic-items.json').items, texts = new Set();
  D.problems.forEach((p) => texts.add(p.text));
  I.forEach((it) => texts.add(it.text));
  Object.keys(W).forEach((k) => { if (Array.isArray(W[k])) W[k].forEach((it) => texts.add(it.text)); });
  Object.keys(EX.skills).forEach((k) => EX.skills[k].forEach((ex) => texts.add(ex.problem)));
  let fnCount = 0;
  texts.forEach((t) => {
    const P = S.analyzeProblem(t);
    if (!P.ok || P.kind !== 'func') return;
    fnCount++;
    const es = X.esFunc(t), Q = S.analyzeProblem(es);
    ok(!/\b(and|write|simplify|find|evaluate|solve|if|for|how|graph|compare|related)\b/i.test(es), `esFunc leaves no English word: "${t}" -> "${es}"`);
    ok((es.match(/[0-9]+/g) || []).join(',') === (t.match(/[0-9]+/g) || []).join(','), `esFunc keeps the numbers: "${es}"`);
    ok(Q.ok && Q.kind === 'func' && Q.answerText === P.answerText, `the engine reads the Spanish text as the same problem: "${es}"`);
    if (P.mode === 'compare') ok(P.answerTextEs && S.funcPhrase(P.answerText, 'es') === P.answerTextEs && S.funcPhrase(P.answerTextEs, 'en') === P.answerText, `the graph phrase in Spanish: ${P.answerText} / ${P.answerTextEs}`);
  });
  ok(fnCount >= 40, `function notation problems found: ${fnCount}`);
  ok(X.esProblem('Simplify g(x) for f(x) = 2x − 9 and g(x) = f(x) − 8') === 'Simplifica g(x) para f(x) = 2x − 9 y g(x) = f(x) − 8', 'esProblem gives "Simplify g(x) for …" whole in Spanish');
  console.log(`  function notation in Spanish: ${fnCount} problems`);
}

// ---------------------------------------------------------------------------- the Spanish page's problem text
// The page shows every problem form in Spanish through esProblem (src/app.js problemNodes; a problem that is words
// carries its own textEs): every non-story problem of the bank and the pool, every check-up item, every warm-up, every
// worked example and the "What's next?" template examples of every bank problem. The Spanish has no English word left
// and the engine reads it the same way (same kind, same answer).
{
  const NX = require('../src/steps.js');
  const WU = require('../data/warmups.json');
  const ITEMS = require('../data/diagnostic-items.json').items;
  const EN_WORDS = /\b(for|and|the|is|are|of|what|which|write|find|rewrite|classify|does|each|data|how|graph|if|in|to|round|nearest|solve|simplify|factor|evaluate|when|as|or|vertex|form|an|by|completing|square|system|combine|like|terms|expression|number|less|than|fewer|subtracted|subtract|from|table|relation|function|rational|irrational|linear|exponential|mean|median|center|best|better|input|output|compare|related|explicit|recursive|formula|sequence|through|decimal|places|tenth|hundredth|thousandth|whole|expand|multiply|distribute|maximum|minimum|it|times|twice|sum|difference|product|quotient|half)\b/i;
  const EN_WORD = new RegExp('^' + EN_WORDS.source.replace(/^\\b/, '').replace(/\\b$/, '') + '$', 'i');
  const all = [];
  D.problems.forEach((p) => { if (!p.story && p.text) all.push([`problem ${p.id}`, p.text, p.textEs]); });
  ITEMS.forEach((it, i) => { if (!it.story) all.push([`check-up item ${it.skill} #${i}`, it.text, it.textEs]); });
  Object.keys(WU).filter((k) => Array.isArray(WU[k])).forEach((k) => WU[k].forEach((it, i) => { if (!it.story) all.push([`warm-up ${k} #${i + 1}`, it.text, it.textEs]); }));
  Object.keys(EX.skills).forEach((id) => EX.skills[id].forEach((ex, i) => { if (ex.check !== 'second') all.push([`example ${id} #${i + 1}`, ex.problem, X.problemIn(ex, 'es')]); }));
  let templ = 0;
  D.problems.forEach((p) => {
    if (p.story || !p.text) return;
    const P = S.analyzeProblem(p.text);
    if (!P.ok) return;
    let pl = null, ex = null;
    try { pl = NX.plan(P, p.text, {}); ex = NX.example(pl, P, 7); } catch (e) { ex = null; }
    if (ex && !ex.story) { all.push([`"What's next?" example for ${p.id} (${pl.move})`, ex.problem, null]); templ++; }
  });
  let shown = 0;
  all.forEach(([where, en, given]) => {
    const es = given || X.esProblem(en);
    shown++;
    // single letters are math (a, y, x), and a function's name with its input is math too; a meaning question's markup
    // (Part 4, item 14: "[key B] [skill …] [tag C …]") never reaches the page, so it is not words the page shows, and
    // neither are its choice letters "(A)" … "(D)"
    // (the function names first, so a single letter taken out never joins a word to the next "(")
    const words = es.replace(/\[[^\]]*\]/g, ' ').replace(/(^|\s)\([A-D]\)(?=\s)/g, ' ').replace(/[a-z]_?[a-z]?\s*\(/gi, ' (').replace(/\b[a-zA-Z]\b/g, ' ');
    // whole words only, a Spanish letter with an accent counting as a letter ("días" is one word, not "d" and "as")
    const enLeft = words.split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/).find((w) => w && EN_WORD.test(w));
    ok(!enLeft, `${where}: the Spanish page shows "${es}" for "${en}" (an English word is left: ${enLeft})`);
    const A = S.analyzeProblem(en), B = S.analyzeProblem(es);
    ok(A.ok === B.ok && (!A.ok || (A.kind === B.kind && String(A.answerText) === String(B.answerText))), `${where}: "${es}" reads as "${en}" does (${A.kind} ${A.answerText} / ${B.ok ? B.kind + ' ' + B.answerText : B.messageKey})`);
  });
  // the hand cases of the Part 3 review: "for" and "and" in function notation, and "for x" before a rounding phrase
  ok(X.esProblem('Simplify g(x) for f(x) = 2x − 9 and g(x) = f(x) − 8') === 'Simplifica g(x) para f(x) = 2x − 9 y g(x) = f(x) − 8', `function notation in Spanish: "${X.esProblem('Simplify g(x) for f(x) = 2x − 9 and g(x) = f(x) − 8')}"`);
  ok(X.esProblem('Solve x^2 = 20 for x. Round to the nearest tenth.') === 'Resuelve x^2 = 20 para x. Redondea a la décima.', `"for x" before a rounding phrase: "${X.esProblem('Solve x^2 = 20 for x. Round to the nearest tenth.')}"`);
  ok(X.esProblem('Write the exponential function through (0, 3) and (1, 4). Round to the nearest hundredth.') === 'Escribe la función exponencial que pasa por (0, 3) y (1, 4). Redondea a la centésima.', 'a "Write …" problem with a rounding phrase in Spanish');
  // a teacher's typed system, with or without a colon, "and" or a comma: the whole phrase in Spanish, read the same
  // (ideas step 2 review: "Solve the system x + y = 10 and x − y = 2" showed as "Resuelve the system …")
  ['Solve the system x + y = 10 and x - y = 2', 'Solve the system: x + y = 10 and x - y = 2', 'Solve the system x + y = 10, x - y = 2', 'Solve the system: x + y = 10, x - y = 2'].forEach((en) => {
    const es = X.esProblem(en), A = S.analyzeProblem(en), B = S.analyzeProblem(es);
    ok(es === 'Resuelve el sistema: x + y = 10, x - y = 2' && B.ok && A.kind === B.kind && String(A.answerText) === String(B.answerText), `a typed system in Spanish: "${en}" -> "${es}"`);
  });
  // a line's one x-intercept is singular in Spanish, a parabola's are plural (Part 4 review)
  const xi1 = X.esProblem('The graph of f is the line y = 2x − 8. Find the x-intercept.'), xi2 = X.esProblem('The graph of f is the parabola y = x^2 − 4. Find the x-intercepts.');
  ok(/ Halla el intercepto con el eje x\.$/.test(xi1) && !/interceptos/.test(xi1), `one x-intercept in Spanish is singular: "${xi1}"`);
  ok(/ Halla los interceptos con el eje x\.$/.test(xi2), `two x-intercepts in Spanish are plural: "${xi2}"`);
  ok(templ >= 50, `"What's next?" template examples looked at: ${templ}`);
  console.log(`  Spanish page: ${shown} problem texts (${templ} "What's next?" template examples) shown in Spanish and read the same`);
}

// ---------------------------------------------------------------------------- review 2-3: the example shows the slip's move
// When preferSkill puts the problem's own skill first, the page (exampleFor in src/app.js) takes only an example of it
// that shows the slip's home move (pick's opts.shows: one of the home skill's moves, from a line with a negative for a
// home skill about negatives); when none does, the home skill's own example. The same rule, worked here.
{
  const pre = Object.fromEntries(SKILLS.filter((s) => (s.prerequisites || []).length).map((s) => [s.id, s.prerequisites]));
  const movesOf = Object.fromEntries(SKILLS.map((s) => [s.id, s.moves || []]));
  const pageExample = (text, lines) => {
    const P = S.analyzeProblem(text), r = S.check(text, lines), mid = D.pickMistake(r), home = D.skillOfMistake(mid);
    const own = D.skillsFor(text, S, { prereqs: pre })[0], skills = [home, own];
    let order = X.preferSkill(skills, own, pre);
    if (order[0] !== home) {
      const pk = X.pick([order[0]], P, { level: 'typical', shows: { moves: movesOf[home], negative: /negative/.test(home) } });
      if (pk) return { mid, home, pk, ex: pk.items[pk.at] };
      order = skills;
    }
    const pk = X.pick(order, P, { level: 'typical' });
    return { mid, home, pk, ex: pk && pk.items[pk.at] };
  };
  const a = pageExample('Solve −3(x − 4) + 2x = 10', ['−3x − 12 + 2x = 10']);
  ok(a.mid === 'distribute-negative' && a.ex && /[−-]\s*\d*\s*\(/.test(a.ex.problem) && a.ex.problem !== 'Solve 2(3x − 4) = 10',
    `review 2-3: a negative-distribution slip on Solve −3(x − 4) + 2x = 10 gets an example with a negative times a group (${a.mid}: ${a.ex && a.ex.problem})`);
  const b = pageExample('Solve 4(x − 1) − 2(x + 3) = 0', ['4x − 4 − 2x + 6 = 0']);
  ok(b.ex && /[−-]\s*\d*\s*\(/.test(b.ex.problem), `review 2-3: the same on Solve 4(x − 1) − 2(x + 3) = 0 (${b.mid}: ${b.ex && b.ex.problem})`);
  const c = pageExample('Solve 0.5(6x + 8) = 2x + 9', ['3x + 8 = 2x + 9']);
  ok(c.ex && c.ex.steps.some((st) => st.move === 'distribute') && c.ex.problem !== 'Solve x/3 + 2 = 5',
    `review 2-3: a partial-distribution slip on Solve 0.5(6x + 8) = 2x + 9 gets an example that distributes (${c.mid}: ${c.ex && c.ex.problem})`);
  ok(X.showsMove({ problem: 'Solve 5 − 2(x + 1) = 11', steps: [{ line: '5 − 2x − 2 = 11', move: 'distribute' }] }, { moves: ['distribute'], negative: true }) &&
    !X.showsMove({ problem: 'Solve 2(3x − 4) = 10', steps: [{ line: '6x − 8 = 10', move: 'distribute' }] }, { moves: ['distribute'], negative: true }) &&
    X.showsMove({ problem: 'Solve 2(3x − 4) = 10', steps: [{ line: '6x − 8 = 10', move: 'distribute' }] }, { moves: ['distribute'] }) &&
    !X.showsMove({ problem: 'Solve x/3 + 2 = 5', steps: [{ line: 'x/3 = 3', move: 'undo-add-sub' }] }, { moves: ['distribute'] }), 'review 2-3: showsMove reads the moves and, for a negative, a minus right before a group');
}

// ---------------------------------------------------------------------------- review 2026-12, proposal 3.1: never the same example twice
// opts.seen (the problems of the examples already shown this visit) moves `at` to one not seen yet, the nearest level
// first, while one is left; the items never change; every example seen: `at` as without it. A balanced classify set
// keeps its set and moves its first card round the set, the same whatever the answer would be.
let seenMoved = 0, seenSkills = 0;
{
  const sig = (pk) => (pk ? pk.skill + '#' + pk.items.map((e) => e.problem).join('|') : 'none');
  D.problems.forEach((p) => {
    const text = p.target || p.text, P = S.analyzeProblem(text);
    if (!P.ok) return;
    const skills = (p.skills || []).filter((id) => EX.skills[id]);
    if (!skills.length) return;
    const exclude = [text].concat(D.problems.filter((q) => (q.skills || []).some((id) => (p.skills || []).includes(id))).map((q) => q.target || q.text));
    const leak = p.story ? { model: p.target } : undefined;
    const pk = X.pick(skills, P, { exclude, leak, lang: 'en' });
    if (!pk) return;
    seenSkills++;
    const first = pk.items[pk.at];
    const pk2 = X.pick(skills, P, { exclude, leak, lang: 'en', seen: [first.problem] });
    ok(sig(pk2) === sig(pk), `${p.id}: opts.seen never changes the examples offered`);
    if (pk.items.length > 1) {
      seenMoved++;
      ok(pk2.items[pk2.at].problem !== first.problem, `${p.id}: the example seen already is skipped ("${first.problem}")`);
      if (!pk.balanced) {
        const want = 1, d = (ex) => Math.abs(['easy', 'typical', 'harder'].indexOf(ex.level) - want);
        const best = Math.min(...pk.items.filter((ex) => ex.problem !== first.problem).map(d));
        ok(d(pk2.items[pk2.at]) === best, `${p.id}: the next example is the nearest level not seen yet`);
      }
      // all seen: the first one again (nothing else to show)
      const pk3 = X.pick(skills, P, { exclude, leak, lang: 'en', seen: pk.items.map((ex) => ex.problem) });
      ok(pk3.at === pk.at, `${p.id}: every example seen: the same first one as without opts.seen`);
      // seen in turn, each press shows a new one until none is left
      const shown = [];
      for (let k = 0; k < pk.items.length; k++) { const q = X.pick(skills, P, { exclude, leak, lang: 'en', seen: shown.slice() }); shown.push(q.items[q.at].problem); }
      ok(new Set(shown).size === pk.items.length, `${p.id}: one press after another shows every example once (${shown.length})`);
    }
    if (pk.balanced && P.kind === 'classify') {
      Object.keys(P.classify.vocab).forEach((w) => {
        const Q = Object.assign({}, P, { answerText: w }); Q.classify = Object.assign({}, P.classify, { answer: w, meaning: w === 'yes' ? 'function' : w === 'no' ? 'not a function' : w });
        const q = X.pick(skills, Q, { exclude, leak, seen: [first.problem] });
        ok(q && q.at === pk2.at && sig(q) === sig(pk2), `${p.id}: a classify set's next card is the same with "${w}" as the answer`);
      });
    }
  });
  ok(seenMoved > 50, `proposal 3.1: many bank problems have a second example to show (${seenMoved})`);
  console.log(`  never twice (proposal 3.1): ${seenMoved} of ${seenSkills} bank problems with an example have another one to show next`);
}

// ---------------------------------------------------------------------------- strings and code
Object.keys(T.en).filter((k) => /^exm-/.test(k)).forEach((k) => {
  ok(!!T.es[k], `${k} in Spanish`);
  ['en', 'es'].forEach((lang) => { const s = (lang === 'es' ? T.es : T.en)[k] || ''; ok(twoSentences(s) && !banned(s), `${k} (${lang}): short and kind: "${s}"`); });
});
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'examples.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'examples.js is plain ES5');
  ok(!/document\.|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), 'examples.js: no DOM, storage, network or clock');
}

// K07 (Simplify review, proof track): the extra examples (data/examples.json "extra", read by pick() only with
// opts.shape) verify step by step and pass the leak guard in both languages for the problems they are for; the shape
// preference picks them, or the skill's own easy fraction example, and reads only the words shown (never the answer);
// without opts.shape pick() is unchanged.
{
  const EXRAW = require('../data/examples.json');
  let extraN = 0;
  Object.keys(EXRAW.extra || {}).forEach((sk) => {
    ok(!!EXRAW.skills[sk], `K07: extra examples belong to a skill with examples (${sk})`);
    EXRAW.extra[sk].forEach((ex) => {
      extraN++;
      ok(X.levels.indexOf(ex.level) >= 0 && ex.steps.every((st) => st.line && st.move && st.why && st.whyEs), `K07: extra example ${ex.problem} has a level and a move and a why in both languages on every step`);
      ok(X.fits(ex, null, {}).ok, `K07: extra example ${ex.problem} verifies on its own`);
      ok(!D.problems.some((p) => S.normalize(p.text || p.target || '') === S.normalize(ex.problem)), `K07: extra example ${ex.problem} is never a bank or pool problem`);
    });
  });
  ok(extraN >= 2, `K07: the extra examples are there (${extraN})`);
  const want = { 'lin-4': 'Solve x/3 + 2 = 5', 'lin-7': 'Solve x/4 = 5', 'word-3': 'Solve 40 + 5c ≥ 100' };
  Object.keys(want).forEach((id) => {
    const p = D.problems.find((x) => x.id === id);
    const P = S.analyzeProblem(p.text || p.target), shape = X.shapeOf(p.story || P.raw), leak = p.story ? { model: p.target } : undefined;
    const pk = X.pick(p.skills, P, { level: 'typical', shape, leak });
    ok(pk && pk.items[pk.at].problem === want[id], `K07: rung 3 on ${id} shows "${want[id]}" (got ${pk && pk.items[pk.at].problem})`);
    // answer-blind: the same words with another hidden answer pick the same example
    const flipped = Object.assign({}, P, { answerText: 'x = 999' });
    const pk2 = X.pick(p.skills, flipped, { level: 'typical', shape, leak });
    ok(pk2 && pk && pk2.items[pk2.at].problem === pk.items[pk.at].problem, `K07: the shape choice on ${id} does not read the answer`);
    // (review) "Show an easier one" / "Show a harder one" step to another level: no two items of one level
    const lv = pk ? pk.items.map((ex) => ex.level) : [];
    ok(pk && new Set(lv).size === lv.length, `K07: the shape pick on ${id} keeps one example per level (${lv.join(', ')})`);
  });
  ['en', 'es'].forEach((lg) => {
    const p = D.problems.find((x) => x.id === 'word-3');
    const P = S.analyzeProblem(p.target), ex = EXRAW.extra['lin-ineq-create'][0];
    ok(X.fits(ex, P, { lang: lg, leak: { model: p.target } }).ok, `K07: the "at least" story fits word-3 in ${lg}`);
  });
  // without opts.shape, the first card is today's on every bank problem with examples (the extras never show)
  let same = 0, seenExtra = 0;
  D.problems.slice(0, 400).forEach((p) => {
    const P = S.analyzeProblem(p.text || p.target);
    if (!P.ok) return;
    const pk = X.pick(p.skills, P, { level: 'typical', leak: p.story ? { model: p.target } : undefined });
    if (!pk) return;
    same++;
    if (Object.keys(EXRAW.extra || {}).some((sk) => EXRAW.extra[sk].some((ex) => ex.problem === pk.items[pk.at].problem))) seenExtra++;
  });
  ok(seenExtra === 0, `K07: without a shape, no extra example is ever chosen (${same} problems, ${seenExtra} extra)`);
  ok(X.shapeOf('Solve 2x + 3 = 11') === null && X.shapeOf('Solve (2/3)x − 4 = 6').frac && X.shapeOf('Tiene al menos $5').atLeast && X.shapeOf('Tiene a lo sumo 5').atMost && X.shapeOf('at most 5 hours').atMost, 'K07: shapeOf reads a fraction coefficient, "at least" and "at most" from words');
}

// Step Q3 (student-persona-6): on a flagged line the card never opens on the harder example (opts.cap), and integer
// examples are picked by the shape of the line that went off (22 − 62 gets a "bigger number taken away" example, not
// "5 − (−2)"); the extra example shows only for its shape, and the list keeps one example per level.
{
  const EXRAW = require('../data/examples.json');
  const INT = 'found-integer-add-sub', pickInt = (text, o) => X.pick([INT], S.analyzeProblem(text), Object.assign({ level: 'typical' }, o));
  const shown = (pk) => pk && pk.items[pk.at];
  // the shapes, read from the expression as written (a verb in front left off), never from an answer
  [['Simplify 22 − 62', 'takeMore'], ['22 - 62', 'takeMore'], ['Simplifica 3 − 8', 'takeMore'], ['Simplify 5 − (−2)', 'subNeg'], ['Simplify −7 + 3', 'negStart'], ['(−7) + 3', 'negStart'], ['Simplify −8 − 5', 'negStart']]
    .forEach(([t, k]) => ok(X.shapeOf(t) && X.shapeOf(t)[k] === true && ['takeMore', 'subNeg', 'negStart'].filter((q) => X.shapeOf(t)[q]).join() === k, `Q3: shapeOf("${t}") is ${k}`));
  ['Simplify 14 − 5', 'Simplify 7 + 15', 'Simplify −8 − 5 + 6', 'Simplify 2 + 3 · 4', 'Solve 2x + 3 = 11', 'Simplify 3x − 8x', 'Simplify 12 ÷ 4', '40'].forEach((t) => ok(X.shapeOf(t) === null, `Q3: shapeOf("${t}") is no shape`));
  ok(X.shapeOf('Solve (2/3)x − 4 = 6').frac && !X.shapeOf('Solve (2/3)x − 4 = 6').takeMore, 'Q3: a fraction coefficient keeps its own shape');
  // the extra example: one, for the takeMore shape, and its numbers are its own
  const extra = (EXRAW.extra[INT] || [])[0];
  ok((EXRAW.extra[INT] || []).length === 1 && extra.level === 'typical' && X.shapeOf(extra.problem).takeMore === true, 'Q3: one extra integer example, of the "bigger number taken away" shape');
  // 22 − 62 (the audit's case): the example of its shape, with the shape; today's example without
  const a = pickInt('Simplify 22 − 62', { shape: X.shapeOf('Simplify 22 − 62'), cap: 'typical' });
  ok(shown(a) && shown(a).problem === extra.problem && shown(a).level === 'typical', `Q3: 22 − 62 opens on ${extra.problem} (${shown(a) && shown(a).problem})`);
  ok(a && new Set(a.items.map((ex) => ex.level)).size === a.items.length, `Q3: the list keeps one example per level (${a && a.items.map((ex) => ex.level + ' ' + ex.problem).join(' ; ')})`);
  ok(shown(pickInt('Simplify 22 − 62', {})).problem === 'Simplify 5 − (−2)', 'Q3: without a shape the first card is as it was');
  // answer-blind: another hidden answer picks the same example
  const flipped = Object.assign({}, S.analyzeProblem('Simplify 22 − 62'), { answerText: '999' });
  ok(shown(X.pick([INT], flipped, { level: 'typical', shape: X.shapeOf('Simplify 22 − 62'), cap: 'typical' })).problem === extra.problem, 'Q3: the shape choice does not read the answer');
  // a start below zero opens on the example that starts below zero; subtracting a negative keeps its example
  const b = pickInt('Simplify −9 + 4', { shape: X.shapeOf('Simplify −9 + 4'), cap: 'typical' });
  ok(shown(b).problem === 'Simplify −7 + 3' && b.items.every((ex) => ex.problem !== extra.problem) && new Set(b.items.map((ex) => ex.level)).size === b.items.length, `Q3: −9 + 4 opens on −7 + 3, the extra example stays out (${b.items.map((ex) => ex.problem).join(' ; ')})`);
  ok(shown(pickInt('Simplify 9 − (−4)', { shape: X.shapeOf('Simplify 9 − (−4)'), cap: 'typical' })).problem === 'Simplify 5 − (−2)', 'Q3: 9 − (−4) keeps 5 − (−2)');
  // a shape no example has: the extras leave the list (the choice as without a shape)
  const c = pickInt('Simplify 14 − 5', { shape: { frac: true }, cap: 'typical' });
  ok(shown(c).problem === 'Simplify 5 − (−2)' && c.items.every((ex) => ex.problem !== extra.problem), 'Q3: with a shape no example has, the extra example is not in the list');
  // the student's own problem is never its example, and an example that holds the student's answer is refused
  ok(shown(pickInt(extra.problem, { shape: X.shapeOf(extra.problem), cap: 'typical' })).problem !== extra.problem, 'Q3: the extra example is never shown for its own problem');
  ok(shown(pickInt('Simplify 7 − 32', { shape: X.shapeOf('Simplify 7 − 32'), cap: 'typical' })).problem !== extra.problem, 'Q3: an example that holds the student\'s answer (−25) is refused');
  // the cap: never the harder example first, whatever level is asked and whatever was seen
  const P22 = S.analyzeProblem('Simplify 22 − 62');
  ok(shown(X.pick([INT], P22, { level: 'harder', cap: 'typical' })).level === 'typical', 'Q3 cap: asked for the harder one on a flagged line, the usual one opens');
  ok(shown(X.pick([INT], P22, { level: 'typical', cap: 'typical', seen: ['Simplify 5 − (−2)'] })).level === 'easy', 'Q3 cap: the usual one seen, the easier one opens');
  ok(shown(X.pick([INT], P22, { level: 'typical', cap: 'typical', seen: ['Simplify 5 − (−2)', 'Simplify −7 + 3'] })).level !== 'harder', 'Q3 cap: both seen, still not the harder one');
  ok(shown(X.pick([INT], P22, { level: 'typical', seen: ['Simplify 5 − (−2)', 'Simplify −7 + 3'] })).level === 'harder', 'Q3 cap: without the cap the unseen harder one opens, as before');
  ok(X.pick([INT], P22, { level: 'typical', cap: 'typical' }).items.some((ex) => ex.level === 'harder'), 'Q3 cap: the harder example stays in the list ("Show a harder one" steps to it)');
  // over the bank: with the cap, no skill's first card is its harder example; without it the pick is as it was
  let capped = 0, harderFirst = 0, sameFirst = 0, passed = 0;
  D.problems.forEach((p) => {
    const P = S.analyzeProblem(p.text || p.target);
    if (!P.ok || P.kind === 'classify' || (P.kind === 'data' && P.guessAs)) return;
    const leak = p.story ? { model: p.target } : undefined;
    const plain = X.pick(p.skills, P, { level: 'typical', leak }), cap1 = X.pick(p.skills, P, { level: 'typical', leak, cap: 'typical' });
    if (!plain) return;
    if (!cap1) { passed++; return; }
    capped++;
    if (shown(cap1).level === 'harder') harderFirst++;
    if (shown(plain).level !== 'harder' && shown(plain).problem === shown(cap1).problem) sameFirst++;
  });
  ok(capped > 500 && harderFirst === 0, `Q3 cap: over the bank no first card is the harder example (${capped} problems, ${harderFirst} harder)`);
  console.log(`  Step Q3: with the cap ${capped} bank and pool problems get a first card, none the harder one; ${sameFirst} the same card as without it, ${passed} with only a harder example that fits get none from that skill`);
  // the config's move for the plain-numbers slip is a real move, and the home skill's examples show it
  const NXC = require('../src/steps-config.js'), MOVES = require('../data/moves.json');
  const moveIds = (MOVES.moves || MOVES).map((m) => m.id);
  Object.keys(NXC.slipMoves || {}).forEach((mid) => {
    ok(D.mistakes.some((m) => m.id === mid) && NXC.slipMoves[mid].every((mv) => moveIds.indexOf(mv) >= 0), `Q3: slipMoves.${mid} names a mistake of the catalog and real moves`);
    const home = D.skillOfMistake(mid), list = EXRAW.skills[home] || [];
    ok(list.some((ex) => ex.level !== 'harder' && X.showsMove(ex, { moves: NXC.slipMoves[mid] })), `Q3: ${home} has an example below "harder" that shows ${NXC.slipMoves[mid].join(', ')}`);
  });
}

fails.slice(0, 40).forEach((f) => console.log('FAIL examples: ' + f));
console.log(`Worked examples: ${total} examples over ${Object.keys(EX.skills).length} skills (${generated} generated; ${engineChecked} finished by the engine, ${secondChecked} by the second check, ${stories} with a story), ${picks} practice problems get one; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
