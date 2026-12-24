/*
 * "What is it asking?" (step-asking, src/asking.js) in Node: the owner's ask "make the questions and diagnostic ensure
 * that the kid truly knows what the question is asking", for the quick check-up and word problems.
 *  1. Every word problem of the bank (the hand-written stories and the generated pool) and every check-up item
 *     (data/diagnostic-items.json, a story item read as a word problem), and every question the quick check-up and its
 *     region checks can ask: the right choice is the one the engine's reading calls for, the three choices are
 *     different in both languages, none of them, the hint or the Find line gives the answer away (StepCheck.leakCheck in
 *     English and Spanish, a story's with its hidden equation as the model), no word is left unfilled or banned, and the
 *     pick is skipped only for a reason listed here (the counts are printed).
 *  2. The pick: scripted students (right first, a miss then right, two misses), never a loop, nothing after it is over.
 *  3. The check-up's proof rule on hand cases (an answer alone, a copied question, the question with its sides swapped,
 *     the answer twice, a note, a real step, a one-line question, unfinished work) and on the real items.
 *  4. The config: every switch off brings back the page as it was (applies() false, the proof says proven), the numbers.
 *     As shipped since the owner's decision of December 20, 2026 the check-up has neither the two steps nor the proof
 *     (where ['word'], proof.on false); sections 3 and 4 check the rules on the older switches (CB, CP) and the shipped ones.
 *     Plain check-up questions (the owner's choice of December 19, 2026, to keep the check-up short): plainCheckup() on
 *     hand cases (a Simplify, a Factor, an equation, an inequality are plain; a system, a graph, a function, a data
 *     question and a story are not), its two switches, and how many of the questions the quick check-up and its region
 *     checks can ask still get the two steps (printed).
 *  5. The teacher's words: counts and ids, never what the student typed.
 *  6. Plain ES5, no DOM, storage, clock or network; the words are in src/strings.js in both languages.
 * Usage: node test/asking.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const A = require('../src/asking.js');
const CFG = require('../src/steps-config.js');
const ITEMS = require('../data/diagnostic-items.json').items;
const SIM = require('./quick-sim.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) { if (fails.length < 60) fails.push(what); } return !!cond; }
const C = CFG.asking;
// the owner's decision of December 20, 2026: the check-up has no asking steps and no written-step proof (where ['word'],
// proof.on false). The rules themselves stay in src/asking.js and are checked below on the older switches: CB (both places)
// and CP (both places, the proof on)
const CB = Object.assign({}, C, { where: ['checkup', 'word'] });
const CP = Object.assign({}, CB, { proof: Object.assign({}, C.proof, { on: true }) });
const BANNED = /\b(wrong|incorrect|failed|incorrecto|incorrecta|equivocad[oa]s?|mal hecho|fallaste|fallido|test|tests|score|scores|prueba|examen|nota|calificación|puntaje)\b/i;
const sentences = (x) => String(x).replace(/[”"]/g, '').split(/[.!?](\s|$)/).filter((y) => y && y.trim()).length;
const storyEs = (p) => (T.es.problems[p.id] ? T.es.problems[p.id][1] : p.storyEs);

// ---------------------------------------------------------------- 0. the config
ok(C && C.on === true && C.where.join() === 'word', 'the asking section is on, for word problems only (the check-up lost its two steps, December 20, 2026)');
ok(C.ownWords.on && C.ownWords.minChars === 3 && C.ownWords.maxChars === 200, 'own words: on, 3 characters to go on, at most 200');
ok(C.pick.on && C.pick.tries === 2, 'the pick: on, two picks in all');
// step Q6: one Skip, one screen less; and no asking over a line 1 the page wrote
ok(C.ownWords.skipBoth === true && C.whenGiven === false, '"Skip" skips both steps, and a problem whose line 1 is done for the student has neither');
{
  const st = (o) => A.firstStage(Object.assign({ words: true, pick: true }, o || {}), C), nx = (o, cfg) => A.nextStage(o, cfg || C);
  ok(st() === 'words' && st({ words: false }) === 'pick' && st({ words: false, pick: false }) === 'work', 'the first screen: own words, else the pick, else the work');
  ok(st({ given: true }) === 'work' && st({ plain: true }) === 'work', 'line 1 done by the page, or a plain check-up question: straight to the work');
  ok(A.firstStage({ words: true, pick: true, given: true }, Object.assign({}, C, { whenGiven: true })) === 'words', 'whenGiven true: the two steps over a given line again (the switch back)');
  ok(nx({ pick: true, skipped: false }) === 'pick' && nx({ pick: true, skipped: true }) === 'work' && nx({ pick: false, skipped: false }) === 'work', 'after own words: the pick, after Skip: the work');
  ok(nx({ pick: true, skipped: true }, Object.assign({}, C, { ownWords: Object.assign({}, C.ownWords, { skipBoth: false }) })) === 'pick', 'skipBoth false: Skip goes on to the pick (the switch back)');
}
ok(C.findLine.on, 'the Find line is on');
ok(!C.proof.on && C.proof.minSteps === 1, 'the proof: off in the check-up (December 20, 2026); one step of the student\'s own when it is turned on');
ok(C.skipKinds.join() === 'interpret,classify', 'the kinds whose answer is already a pick have no asking steps');
ok(C.checkupPlain.join() === 'expr,statement' && C.checkupPlainSteps === false, 'plain check-up questions (an expression, one equation or inequality) skip the two steps');

// ---------------------------------------------------------------- 1. every problem
// the goal an independent reading expects: a statement's solution set, an expression's verb, a system, ...
function expectedGoal(P, text, story, es) {
  if (P.kind === 'statement') {
    if (story) { const lt = A.letOf(story, es, P.variable); if (lt) return 'what'; }
    const st = P.set || {};
    return st.intervals && st.intervals.length ? 'range' : st.values && st.values.length >= 2 ? 'values' : 'value';
  }
  if (P.kind === 'expr') {
    if (P.verb === 'factor') return 'product';
    if (P.numeric) return null;   // a number, or the quantity a story asks for: checked below
    return /\(/.test(text) ? null : 'simpler';
  }
  if (P.kind === 'system') return 'point';
  return null;
}
const why = { word: {}, checkup: {} }, goals = { word: {}, checkup: {} };
let built = 0, offered = 0, findOnly = 0;
const skipped = [];
function checkOne(where, id, text, story, es) {
  const P = S.analyzeProblem(text);
  ok(P.ok, where + ' ' + id + ': the engine reads the problem (' + text + ')');
  const b = A.build({ text, story, storyEs: es, where }, C);
  built++;
  const key = b.ok ? 'offered' : b.why + (b.find ? ' (Find line kept)' : '');
  why[where][key] = (why[where][key] || 0) + 1;
  goals[where][b.goal || '(none)'] = (goals[where][b.goal || '(none)'] || 0) + 1;
  const opts = story ? { model: text } : undefined;
  // the reasons a problem has no pick: its kind is a pick already, the app can't name its goal (a graph to choose or
  // compare, an association, function words), or fewer than two safe misreadings (none today)
  ok(b.ok || ['kind', 'goal', 'choices'].includes(b.why), where + ' ' + id + ': skipped only for a listed reason (' + b.why + ')');
  if (!b.ok) { skipped.push(where + ' ' + id + ' ' + b.why + ' ' + (P.kind || '')); if (b.find) findOnly++; }
  if (b.why === 'kind') ok(C.skipKinds.includes(P.kind), where + ' ' + id + ': skipped as a pick already only for ' + C.skipKinds.join(', '));
  if (b.find) ['en', 'es'].forEach((l) => ok(!S.leakCheck(b.find[l], P, opts), where + ' ' + id + ': the Find line gives nothing away (' + l + ': ' + b.find[l] + ')'));
  if (!b.ok) return;
  offered++;
  ok(b.choices.length === 3 && b.right >= 0 && b.right < 3 && b.choices[b.right].id === 'right', where + ' ' + id + ': three choices, one right');
  const exp = expectedGoal(P, text, story, es);
  if (exp) ok(b.goal === exp, where + ' ' + id + ': the right choice is the one the engine\'s reading calls for (' + b.goal + ', want ' + exp + ')');
  if (P.kind === 'expr' && P.numeric) ok(['number', 'evaluate', 'quantity'].includes(b.goal), where + ' ' + id + ': a number problem asks for a number or a quantity (' + b.goal + ')');
  if (P.kind === 'expr' && !P.numeric && P.verb !== 'factor') ok(['simpler', 'expanded'].includes(b.goal), where + ' ' + id + ': an expression asks for a simpler or multiplied-out expression (' + b.goal + ')');
  ['en', 'es'].forEach((l) => {
    const words = b.choices.map((c) => c[l]);
    ok(new Set(words.map((w) => w.toLowerCase())).size === 3, where + ' ' + id + ': the three choices are different (' + l + ': ' + words.join(' | ') + ')');
    words.concat([b.hint[l], b.find ? b.find[l] : '']).forEach((w) => {
      if (!w) return;
      ok(!S.leakCheck(w, P, opts), where + ' ' + id + ': gives nothing away (' + l + ': ' + w + ')');
      ok(!/\{[a-z]+\}|undefined|null/.test(w), where + ' ' + id + ': every word filled (' + l + ': ' + w + ')');
      ok(!BANNED.test(w), where + ' ' + id + ': no banned word (' + l + ': ' + w + ')');
      ok(sentences(w) <= 2, where + ' ' + id + ': at most two sentences (' + l + ': ' + w + ')');
    });
    // no number of the answer at all in a choice (the leak guard's rule, said once more without it): the numbers in a
    // choice are the story's own (a "Let" sentence such as "the hours after 5 pm")
    words.forEach((w) => { const nums = (w.replace(/\bQ[13]\b/g, '').match(/\d+(?:\.\d+)?/g) || []); nums.forEach((n) => ok((story || text).indexOf(n) >= 0, where + ' ' + id + ': a number in a choice comes from the problem itself (' + n + ' in ' + w + ')')); });
  });
  // a story's own words for its letter are the right choice when it has them
  if (story && b.goal === 'what') { const lt = A.letOf(story, es, P.variable); ok(lt && b.choices[b.right].en.indexOf(lt.en) === 0 && b.choices[b.right].es.indexOf(lt.es) === 0, where + ' ' + id + ': the right choice is the story\'s own words for ' + P.variable); }
  // the order comes from the problem, so it is the same on every build
  const again = A.build({ text, story, storyEs: es, where }, C);
  ok(JSON.stringify(again.choices) === JSON.stringify(b.choices), where + ' ' + id + ': the same choices in the same order every time');
  return b;
}
const words = D.problems.filter((p) => p.story);
words.forEach((p) => checkOne('word', p.id, p.target, p.story, storyEs(p)));
ITEMS.forEach((it, i) => checkOne(it.story ? 'word' : 'checkup', 'item ' + i + ' ' + it.skill, it.text, it.story || null, it.storyEs || null));
// the questions the quick check-up and its region checks can ask (items, and a skill's own bank problems where it has none)
const SQ = SIM.setup(null), asked = {};
[SQ.Q].concat(SQ.regions).forEach((Q) => Object.keys(Q.chains).forEach((b) => Q.chains[b].forEach((id) => (Q.items[id] || []).forEach((it) => { asked[it.key] = it; }))));
let qcWords = 0, qcOffered = 0, qcSteps = 0, qcPlain = 0, qcTwo = 0, qcPlainProof = 0;
const qcKinds = { plain: {}, two: {} };
Object.keys(asked).forEach((k) => {
  const it = asked[k], b = A.build({ text: it.text, story: it.story || null, storyEs: it.storyEs || null, where: 'checkup' }, C), P = S.analyzeProblem(it.text), plain = A.plainCheckup(P, C, { story: it.story || null });
  if (b.ok) qcOffered++;
  ok(typeof it.lines === 'number' && it.lines >= 1, 'check-up question ' + k + ': it knows how many lines its worked solution has');
  if (it.lines > 1) qcSteps++;
  // a plain question goes straight to the answer box (the proof still asks for a step when it has more lines); every
  // other kind keeps own words and the pick
  ok(plain === (C.checkupPlain.includes(P.kind) && !it.story), 'check-up question ' + k + ': plain exactly when its kind is ' + C.checkupPlain.join(' or ') + ' and it is no story (' + P.kind + ')');
  // since step A2 a skill's own question may be asked in words, only when its item says so (`ask`); it is never plain
  if (it.story) { const src = ITEMS.find((x) => x.text === it.text && x.story === it.story); qcWords++; ok(!!src && src.ask === true && !plain, 'check-up question ' + k + ': a question in words is one its item marks (ask), and it is not plain'); }
  if (plain) { qcPlain++; if (it.lines > 1) qcPlainProof++; } else if (b.ok) qcTwo++;
  const g = plain ? qcKinds.plain : qcKinds.two;
  g[P.kind] = (g[P.kind] || 0) + 1;
});
ok(qcPlain > 0 && qcTwo > 0 && qcPlain + qcTwo <= Object.keys(asked).length, 'the check-up has plain questions and questions with the two steps (' + qcPlain + ' plain, ' + qcTwo + ' with the two steps)');
ok(qcWords > 0, 'the check-up asks some questions in words (' + qcWords + ')');
ok(qcTwo < qcOffered, 'fewer check-up questions get the two steps than before (' + qcTwo + ' of ' + qcOffered + ')');
// the right choice by its position: never always the same place
const positions = [0, 0, 0];
words.forEach((p) => { const b = A.build({ text: p.target, story: p.story, storyEs: storyEs(p), where: 'word' }, C); if (b.ok) positions[b.right]++; });
ok(positions.every((n) => n > words.length / 10), 'the right choice is first, second and third about as often (' + positions.join(', ') + ')');

// ---------------------------------------------------------------- 1b. hand cases of the reading
{
  const pick = (text, story, es) => { const b = A.build({ text, story, storyEs: es, where: story ? 'word' : 'checkup' }, C); return b.ok ? b.choices[b.right].en : '(' + b.why + ')'; };
  ok(pick('Solve 2x + 3 = 11') === 'the value of x', 'Solve 2x + 3 = 11: the value of x');
  ok(pick('Solve 3x − 4 < 11') === 'all the values of x that work, as an inequality', 'an inequality: all the values that work');
  ok(pick('Solve x² − 5x + 6 = 0') === 'every value of x that works (there can be two)', 'a quadratic: every value of x');
  ok(pick('Simplify 3x + 5 + 4x') === 'a shorter expression that is equal to it', 'Simplify: a shorter expression');
  ok(pick('Simplify (x + 4)(x + 5)') === 'the expression multiplied out, with no parentheses', 'Simplify a product of groups: multiplied out (never "shorter")');
  ok(pick('Factor x² + 5x + 6') === 'the expression written as a product (things multiplied)', 'Factor: a product');
  ok(pick('Simplify 2 − (−6)') === 'one number', 'a number problem: one number');
  ok(pick('Evaluate 5 + 3m for m = 7') === 'one number: the value of the expression', 'Evaluate: one number');
  ok(pick('Solve the system: y = 2x + 1 and y = −x + 7') === 'the values of x and y that work in both equations', 'a system: both letters');
  ok(pick('Find the median of 6, 3, 2, 4, 1.') === 'the median (the middle value)', 'a statistic: its name');
  const w1 = D.problems.find((p) => p.id === 'word-1');
  const b1 = A.build({ text: w1.target, story: w1.story, storyEs: storyEs(w1), where: 'word' }, C);
  ok(b1.ok && b1.choices[b1.right].en === 'the number of weeks (w)' && b1.choices[b1.right].es === 'el número de semanas (w)', 'word-1: the story\'s own words for w, in both languages', JSON.stringify(b1.choices));
  ok(b1.choices.some((c) => c.en === 'an amount of money'), 'word-1: the other quantity of the story (money) is a misreading', JSON.stringify(b1.choices));
  ok(b1.find.en === 'Find: the number of weeks (w)' && b1.find.es === 'Busca: el número de semanas (w)', 'word-1: the Find line in both languages', JSON.stringify(b1.find));
  const w2 = D.problems.find((p) => p.id === 'word-2'), b2 = A.build({ text: w2.target, story: w2.story, storyEs: storyEs(w2), where: 'word' }, C);
  ok(b2.choices.some((c) => c.en === 'a number of gallons'), 'word-2: minutes asked, gallons is the misreading', JSON.stringify(b2.choices));
  ok(A.questionOf('Leo has $4.50 and 3,200 coins. What is his balance now?') === 'What is his balance now?', 'the story\'s question: its last sentence with "?" ("$4.50" and "3,200" are not sentence ends)');
  ok(A.askedUnit('After how many minutes will 150 gallons be left?') === 'minutes', 'the quantity asked: the unit after "how many"');
  ok(A.askedUnit('What does a 7-mile ride cost?') === 'money', 'the quantity asked: money by its words');
  ok(A.letOf('Let s be his third score.', 'Sea s su tercera nota.', 's') === null, 'a Let sentence with a word the check-up keeps away ("score") is not used');
  ok(A.letOf('Let x be the miles ridden after x hours, so y = 4x.', 'Sea x el número de millas, así que y = 4x.', 'x') === null, 'a Let sentence with math in it is not used');
}

// ---------------------------------------------------------------- 2. the pick: scripted students
{
  const b = A.build({ text: 'Solve 2x + 3 = 11', where: 'checkup' }, C), wrong = [0, 1, 2].filter((i) => i !== b.right);
  let st = A.pickInit(b, C);
  ok(!st.done && st.picks === 0 && st.off.length === 0, 'the pick starts open');
  // right first
  let r1 = A.pickStep(st, b.right), v1 = A.pickView(r1);
  ok(r1.done && r1.firstTry && v1.outcome === 'first' && !v1.hint && v1.choices[b.right].right && !v1.choices[b.right].answerTag, 'right first: done, first try, marked right, no Answer tag');
  ok(st.picks === 0, 'a step never changes the state it was given');
  // a miss, then right
  let m1 = A.pickStep(st, wrong[0]), mv = A.pickView(m1);
  ok(!m1.done && mv.hint && mv.choices[wrong[0]].off && !mv.choices[b.right].off, 'a first miss: one hint, that choice goes off, one more try');
  ok(JSON.stringify(A.pickStep(m1, wrong[0])) === JSON.stringify(m1), 'a choice that is off does nothing');
  let m2 = A.pickStep(m1, b.right), mv2 = A.pickView(m2);
  ok(m2.done && !m2.firstTry && !m2.shown && mv2.outcome === 'second' && !mv2.hint, 'a miss then right: done, on the second try, no Answer tag');
  // two misses
  let t2 = A.pickStep(m1, wrong[1]), tv = A.pickView(t2);
  ok(t2.done && t2.shown && tv.outcome === 'shown' && tv.choices[b.right].answerTag && tv.choices[b.right].right && !tv.hint, 'two misses: the right one is shown with an Answer tag, and it is over');
  ok(JSON.stringify(A.pickStep(t2, b.right)) === JSON.stringify(t2), 'nothing after it is over: never a loop');
  ok(tv.choices.filter((c) => c.off).length === 2, 'two misses: both other choices off');
  // random students: never more than `tries` picks, always over
  let rs = 1;
  const rnd = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };
  let over = 0;
  for (let n = 0; n < 500; n++) {
    let s2 = A.pickInit(b, C), g = 0;
    while (!s2.done && g++ < 10) s2 = A.pickStep(s2, Math.floor(rnd() * 4) - (rnd() < 0.1 ? 1 : 0));
    if (s2.done && s2.picks <= C.pick.tries) over++;
  }
  ok(over === 500, '500 random students: each pick is over within ' + C.pick.tries + ' picks (' + over + ')');
  const one = A.pickInit(b, { pick: { on: true, tries: 1 } });
  ok(A.pickStep(one, wrong[0]).shown, 'tries 1: one miss shows the right one');
}

// ---------------------------------------------------------------- 3. the check-up's proof rule
{
  const pf = (text, lines, n, cfg) => A.proof(S.check(text, lines), { lines: n }, cfg || CP);
  // as shipped (proof.on false): a right final answer counts by itself, with or without a step
  ok(pf('Solve 2x + 3 = 11', ['x = 4'], 2, C) === 'proven' && pf('Simplify 2 − (−6)', ['8'], 2, C) === 'proven' && pf('Solve 2x + 3 = 11', ['2x = 8', 'x = 4'], 2, C) === 'proven', 'as shipped: no written step is asked in the check-up, the answer alone counts');
  ok(pf('Solve 2x + 3 = 11', ['2x = 8'], 2, C) === 'not-done', 'as shipped: unfinished work is still not done');
  ok(pf('Solve 2x + 3 = 11', ['x = 4'], 2) === 'answer-only', 'the answer alone is not proof');
  ok(pf('Solve 2x + 3 = 11', ['2x + 3 = 11', 'x = 4'], 2) === 'answer-only', 'a copy of the question is not a step');
  ok(pf('Solve 2x + 3 = 11', ['11 = 2x + 3', 'x = 4'], 2) === 'answer-only', 'the question with its sides swapped is not a step');
  ok(pf('Solve 2x + 3 = 11', ['x = 4', 'x = 4'], 2) === 'answer-only', 'the answer twice is not a step');
  ok(pf('Solve 2x + 3 = 11', ['subtract 3 from both sides', 'x = 4'], 2) === 'answer-only', 'a note about the step is not a step the engine checks');
  ok(pf('Solve 2x + 3 = 11', ['2x = 8', 'x = 4'], 2) === 'proven', 'a real step before the answer is proof');
  ok(pf('Solve 2x + 3 = 11', ['2x + 3 − 3 = 11 − 3', 'x = 4'], 2) === 'proven', 'a step that shows the move is proof');
  ok(pf('Simplify 2 − (−6)', ['2 + 6', '8'], 2) === 'proven', 'a number problem: a step and the answer');
  ok(pf('Simplify 2 − (−6)', ['8'], 2) === 'answer-only', 'a number problem: the answer alone');
  ok(pf('Factor x² − 12x + 35', ['x² − 12x + 35', '(x − 5)(x − 7)'], 2) === 'answer-only', 'Factor: the expression copied is not a step');
  ok(pf('Solve 7x = 21', ['x = 3'], 1) === 'proven', 'a one-line question needs only the answer');
  ok(pf('Solve 2x + 3 = 11', ['2x = 8'], 2) === 'not-done', 'unfinished work is not done (the page gives one more try)');
  ok(pf('Solve 2x + 3 = 11', ['2x = 9', 'x = 4'], 2) === 'not-done', 'a slip before the answer is not done');
  ok(pf('Solve 2x + 3 = 11', ['x = 4'], 2, { on: true, proof: { on: false, minSteps: 1 } }) === 'proven', 'proof.on false: the answer alone counts, as before');
  ok(pf('Solve 2x + 3 = 11', ['x = 4'], 2, { on: false, proof: { on: true, minSteps: 1 } }) === 'proven', 'asking off: the answer alone counts, as before');
  ok(pf('Solve 2x + 3 = 11', ['2x = 8', 'x = 4'], 2, { on: true, proof: { on: true, minSteps: 2 } }) === 'answer-only', 'minSteps 2: one step is not enough');
  // on the real questions: the answer alone is asked for a step exactly when the worked solution has more lines
  let alone = 0, aloneOk = 0, aloneShipped = 0;
  Object.keys(asked).forEach((k) => {
    const it = asked[k], ans = /^item:/.test(k) ? ITEMS[Number(k.split(':').pop())].answer : (D.problems.find((p) => p.id === k) || { solution: [''] }).solution.slice(-1)[0];
    const r = S.check(it.text, [ans]);
    if (r.state !== 'complete') return;
    alone++;
    if (A.proof(r, { lines: it.lines }, CP) === (it.lines > 1 ? 'answer-only' : 'proven')) aloneOk++;
    if (A.proof(r, { lines: it.lines }, C) === 'proven') aloneShipped++;
  });
  ok(alone > 100 && aloneOk === alone, 'every check-up question, with the proof on: its answer alone is enough only on a one-line question (' + aloneOk + ' of ' + alone + ')');
  ok(aloneShipped === alone, 'every check-up question, as shipped: its answer alone is enough (' + aloneShipped + ' of ' + alone + ')');
}

// ---------------------------------------------------------------- 4. the switches
{
  const P = S.analyzeProblem('Solve 2x + 3 = 11'), PI = S.analyzeProblem(ITEMS.find((it) => /\[key /.test(it.text)).text);
  ok(!A.applies('checkup', P, C) && A.applies('word', P, C), 'as shipped: word problems only, never the check-up (December 20, 2026)');
  ok(A.applies('checkup', P, CB) && A.applies('word', P, CB), 'where both: both places');
  ok(!A.applies('checkup', P, Object.assign({}, C, { on: false })) && !A.applies('word', P, Object.assign({}, C, { on: false })), 'on: false: nowhere');
  ok(!A.applies('word', P, Object.assign({}, C, { where: ['checkup'] })) && A.applies('checkup', P, Object.assign({}, C, { where: ['checkup'] })), 'where: only the places listed');
  ok(!A.applies('checkup', PI, CB), 'a meaning question (its answer is a pick already): no asking');
  ok(!A.applies('elsewhere', P, C), 'never a place that is not listed (Regents practice, Find the mistake, the path)');
  ok(A.ownWordsOk('abc', C) && !A.ownWordsOk('ab', C) && !A.ownWordsOk('  ab  ', C) && A.ownWordsOk('a b c', C), 'own words: Next works from ' + C.ownWords.minChars + ' characters (spaces at the ends not counted)');
  ok(A.ownWordsOk('ab', { ownWords: { minChars: 2 } }), 'minChars comes from the config');
  const b0 = A.build({ text: 'Solve 2x + 3 = 11', where: 'checkup' }, Object.assign({}, C, { skipKinds: ['statement'] }));
  ok(!b0.ok && b0.why === 'kind', 'skipKinds: a kind listed is skipped');
  // plain check-up questions: a Simplify, a Factor, an equation and an inequality go straight to the answer box; a
  // system, a graph, a function, a data question and a story keep the two steps
  const plainOf = (text, opts, cfg) => A.plainCheckup(S.analyzeProblem(text), cfg || C, opts);
  const PLAIN = ['Simplify 3x + 5 + 4x', 'Simplify 2 − (−6)', 'Simplify (x + 4)(x + 5)', 'Evaluate 5 + 3m for m = 7', 'Factor x² + 5x + 6', 'Solve 2x + 3 = 11', 'Solve x² − 5x + 6 = 0', 'Solve 3x − 4 < 11', 'Solve 4 < 3x − 5 ≤ 13'];
  const NOT = ['Solve the system: y = 2x + 1 and y = −x + 7', 'Graph y = 2^x.', 'The graph shows the line through (0, 4) and (3, 8). What is its slope?', 'f(x) = 6x + 9 and g(x) = f(x) − 2. Write g(x).',
    'Find the median of 6, 3, 2, 4, 1.', 'Write an exponential function for the table x: 0, 1, 2, 3; y: 9, 27, 81, 243'];
  PLAIN.forEach((x) => ok(plainOf(x) === true, 'plain: ' + x + ' (' + S.analyzeProblem(x).kind + ')'));
  NOT.forEach((x) => ok(plainOf(x) === false, 'not plain, keeps the two steps: ' + x + ' (' + S.analyzeProblem(x).kind + ')'));
  const w1 = D.problems.find((p) => p.id === 'word-1');
  ok(plainOf(w1.target) === true && plainOf(w1.target, { story: w1.story }) === false, 'a story is never plain (its hidden equation alone would be)');
  ok(A.plainCheckup(S.analyzeProblem('Solve 2x + 3 = 1 1 ='), C) === false && A.plainCheckup(null, C) === false, 'a question the engine can\'t read is not plain');
  ok(A.applies('checkup', S.analyzeProblem('Solve 2x + 3 = 11'), CB), 'a plain question still has its record (applies), for the step proof');
  ok(PLAIN.concat(NOT).every((x) => plainOf(x, null, Object.assign({}, C, { checkupPlain: [] })) === false), 'checkupPlain empty: the two steps on every check-up question again');
  ok(PLAIN.concat(NOT).every((x) => plainOf(x, null, Object.assign({}, C, { checkupPlainSteps: true })) === false), 'checkupPlainSteps true: the two steps on every check-up question again');
  ok(plainOf('Graph y = 2^x.', null, Object.assign({}, C, { checkupPlain: ['expr', 'statement', 'graph'] })) === true && plainOf('Simplify 3x + 5 + 4x', null, Object.assign({}, C, { checkupPlain: ['statement'] })) === false, 'checkupPlain: the kinds come from the config');
  ok(A.plainCheckup(S.analyzeProblem('Simplify 3x + 5 + 4x')) === true, 'plainCheckup reads the asking section by itself when no config is given');
  // with the switches back, every question the check-up can ask gets the two steps again (as before: all with the pick)
  const back = Object.keys(asked).filter((k) => !A.plainCheckup(S.analyzeProblem(asked[k].text), Object.assign({}, C, { checkupPlainSteps: true }))).length;
  ok(back === Object.keys(asked).length, 'checkupPlainSteps true: every question the check-up can ask keeps the two steps (' + back + ')');
  // the proof is unchanged on a plain question: the answer alone is asked once for a step when the solution has more lines
  ok(A.proof(S.check('Solve 2x + 3 = 11', ['x = 4']), { lines: 2 }, CP) === 'answer-only' && A.proof(S.check('Solve 2x + 3 = 11', ['2x = 8', 'x = 4']), { lines: 2 }, CP) === 'proven', 'a plain question keeps the step proof (when it is on)');
  // the simulation with the proof off is the check-up as it was (its draws are its own stream)
  const S1 = SIM.setup(null), on = SIM.row(S1, 'honest', { n: 60, proof: false, noise: true }), off2 = SIM.row(S1, 'honest', { n: 60, proof: false, noise: true });
  ok(JSON.stringify(on) === JSON.stringify(off2), 'the simulation with the proof off is the same every time');
}

// ---------------------------------------------------------------- 5. the teacher's words
{
  const rows = [{ where: 'word', skill: 'lin-create-equation', goal: 'what', words: 'typed', pick: 'first', proof: null },
    { where: 'word', skill: 'lin-two-step', goal: 'value', words: 'skipped', pick: 'second', proof: null },
    { where: 'checkup', skill: 'found-integer-add-sub', goal: 'number', words: 'typed', pick: 'shown', proof: 'asked' },
    { where: 'checkup', skill: 'lin-ineq-flip', goal: 'range', words: 'off', pick: 'none', proof: 'answer-only' },
    { where: 'checkup', skill: 'lin-two-step', goal: 'value', words: 'off', pick: 'plain', proof: 'step' },
    { where: 'checkup', skill: 'found-one-step-equation', goal: 'value', words: 'off', pick: 'plain', proof: 'single' }];
  const ts = A.teacherSummary(rows);
  ok(ts.line === 'Read the question: 1 of 3 right first time.' && ts.picks === 3 && ts.first === 1, 'the clause: "Read the question: n of m right first time", only the questions that had the pick (' + ts.line + ')');
  ok(ts.rows.length === 6 && ts.rows[2].proof === 'showed a step when asked' && ts.rows[3].proof === 'answer only twice (counted as a miss)' && ts.rows[3].pick === 'no pick (no three safe choices)', 'a row per problem, in words');
  ok(ts.rows[4].pick === 'not asked (a plain question)' && ts.rows[4].words === 'not asked' && ts.rows[4].proof === 'showed a step' && ts.rows[5].proof === 'one-line question (answer only is fine)', 'a plain question\'s row: own words and the pick not asked, the step proof as before', JSON.stringify(ts.rows.slice(4)));
  // step Q6: the pick skipped with the own words, or never asked because the app had done line 1: said so, and not counted
  const q6 = A.teacherSummary([{ where: 'word', skill: 'lin-two-step', goal: 'value', words: 'skipped', pick: 'skipped', proof: null }, { where: 'word', skill: 'lin-two-step', goal: 'value', words: 'off', pick: 'given', proof: null }, rows[0]]);
  ok(q6.picks === 1 && q6.line === 'Read the question: 1 of 1 right first time.' && q6.rows[0].pick === 'skipped' && q6.rows[1].pick === 'not asked (line 1 was done by the app)' && q6.rows[1].words === 'not asked', 'a skipped pick and a given line 1 are in words and never in the count: ' + JSON.stringify(q6));
  ok(A.teacherSummary(rows.slice(4)).line === '' && A.teacherSummary(rows.slice(4)).picks === 0, 'plain questions alone: no "Read the question" clause');
  ok(JSON.stringify(ts.rows).indexOf('weeks') < 0 && ts.rows.every((r) => Object.keys(r).join() === 'where,skill,goal,words,pick,proof'), 'the rows hold where, the skill, the goal and outcomes only');
  ok(A.teacherSummary([]).line === '', 'nothing yet: no clause');
}

// ---------------------------------------------------------------- 6. plain ES5, the words
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'asking.js'), 'utf8'), code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`|\.\.\.|\bclass\b|\bawait\b|\basync\b|\(\?<[=!]/.test(code), 'asking.js is plain ES5 (no arrow, let, const, template, spread, class or lookbehind)');
  ok(!/document|window\.|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|Date\.now|new Date|setTimeout|Math\.random/.test(code.replace(/root\.StepCheck\w+/g, '')), 'no DOM, storage, network, clock or chance in asking.js');
  ok(!/\btries\s*[:=]\s*\d|minChars\s*[:=]\s*\d|minSteps\s*[:=]\s*\d/.test(code), 'no number of the asking section is written into the module');
  const keys = Object.keys(T.en).filter((k) => /^ask-/.test(k));
  ok(keys.length > 80 && keys.every((k) => typeof T.es[k] === 'string' && T.es[k] !== T.en[k] || /^ask-g-what$/.test(k)), 'every ask- key is in Spanish too (' + keys.length + ')');
  keys.forEach((k) => ['en', 'es'].forEach((l) => { ok(!BANNED.test(T[l][k]), l + ':' + k + ': no banned word'); ok(sentences(T[l][k]) <= 2, l + ':' + k + ': at most two sentences'); }));
  A.UNITS.forEach((u) => ok(T.en['ask-q-' + u] && T.es['ask-q-' + u], 'the quantity ' + u + ' has its words'));
  A.STATS.forEach((x) => ok(T.en['ask-stat-' + x] && T.es['ask-stat-' + x], 'the statistic ' + x + ' has its words'));
}

// ---------------------------------------------------------------- the counts
console.log('What is it asking? (step-asking)');
console.log('  word problems (' + words.length + ' stories of the bank, ' + ITEMS.filter((i) => i.story).length + ' check-up story items):', JSON.stringify(why.word));
console.log('  check-up items (' + ITEMS.filter((i) => !i.story).length + '):', JSON.stringify(why.checkup));
console.log('  the quick check-up and its region checks can ask ' + Object.keys(asked).length + ' questions: ' + qcOffered + ' could have the pick; ' + qcSteps + ' ask for a step before the answer (the rest are one-line questions)');
console.log('  plain questions (December 19, 2026): ' + qcTwo + ' of ' + Object.keys(asked).length + ' get the two steps (own words and the pick) now, against ' + qcOffered + ' before; ' + qcPlain + ' plain ones go straight to the answer box (' + qcPlainProof + ' of them still ask for a step)');
console.log('    plain, by kind:', JSON.stringify(qcKinds.plain), ' with the two steps, by kind:', JSON.stringify(qcKinds.two));
console.log('  goals, word problems:', JSON.stringify(goals.word));
console.log('  goals, check-up items:', JSON.stringify(goals.checkup));
console.log('  the right choice first / second / third (bank stories): ' + positions.join(' / '));
const skipKinds = {};
skipped.forEach((x) => { const k = x.split(' ').slice(-2).join(' '); skipKinds[k] = (skipKinds[k] || 0) + 1; });
console.log('  skipped, by reason and kind:', JSON.stringify(skipKinds));
fails.forEach((f) => console.log('FAIL asking: ' + f));
console.log(`Asking: ${built} problems built (${offered} with the pick, ${findOnly} with the Find line alone); ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
