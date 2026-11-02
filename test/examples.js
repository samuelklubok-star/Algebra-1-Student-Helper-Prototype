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
      const esText = X.problemIn(ex, 'es'), es = S.verifyExample(esText, X.lines(ex));
      ok(es.ok, `${where}: the Spanish problem "${esText}" reads and finishes too (${es.reason})`);
      ok(esText !== ex.problem, `${where}: the Spanish problem text differs (the verb is translated, or the words are given in Spanish)`);
      if (ex.problemEs) { const Pe = S.analyzeProblem(ex.problemEs), Pn = S.analyzeProblem(ex.problem); ok(Pe.ok && Pe.lang === 'es' && Pe.answerText === Pn.answerText, `${where}: its Spanish words "${ex.problemEs}" read as Spanish and build the same expression (${Pe.answerText} / ${Pn.answerText})`); }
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
    ['en', 'es'].forEach((lang) => X.wordsOf(ex, lang).forEach((w) => { const lk = S.leakCheck(w, P, leak); ok(!lk, `${p.id} (${lang}): "${w}" gives away ${lk && (lk.form || lk.value)}`); }));
  });
  ok(pk.items[pk.at].level === 'typical' || !pk.items.some((e) => e.level === 'typical'), `${p.id}: the typical example comes first when it fits`);
  // the levels stay in order easy → harder
  const order = pk.items.map((e) => X.levels.indexOf(e.level));
  ok(order.every((v, i) => !i || v > order[i - 1]), `${p.id}: the fitting examples are in level order`);
});
ok(noPick.filter((id) => !/^pool-/.test(id)).length === 0, `every hand-written practice problem with a skill that has examples gets one (not: ${noPick.join(', ')})`);
ok(noPick.length <= 40, `at most a few pool problems fall back to the template example (${noPick.length}: ${noPick.slice(0, 12).join(', ')})`);
ok(special.every((id) => /^pool-lin-special-cases-|^lin-10$|^sys-4$|^pool-sys-number-of-solutions-/.test(id)), `special-answer problems fall back to the template example (${special.join(', ')})`);

// a problem that is itself an example: the other two still fit; a typed problem with no skill example: null
{
  const P = S.analyzeProblem('Solve 2x + 3 = 11'), pk = X.pick(['lin-two-step'], P, {});
  ok(pk && pk.items.length === 2 && pk.items.every((e) => e.problem !== 'Solve 2x + 3 = 11'), 'the student\'s own problem is never the example; the other two levels fit');
  ok(X.pick(['linf-slope-graph'], P, {}) === null && X.pick([], P, {}) === null, 'no examples for a skill (one of the dropped ones): null');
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

fails.slice(0, 40).forEach((f) => console.log('FAIL examples: ' + f));
console.log(`Worked examples: ${total} examples over ${Object.keys(EX.skills).length} skills (${generated} generated; ${engineChecked} finished by the engine, ${secondChecked} by the second check, ${stories} with a story), ${picks} practice problems get one; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
