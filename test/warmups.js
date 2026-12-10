/*
 * Checks the warm-up questions (data/warmups.json, small steps part 1, section 1d) in Node.
 * Usage: node test/warmups.js
 *
 *  - every catalog mistake has at least 3 questions, ordered easier to harder (level 1, 2, 3), with no repeats;
 *  - the engine reads every question and finds a correct final answer complete (a word item: the equation checks out);
 *  - no question is a practice problem of the bank (the student is sent back to their own problem after);
 *  - for the mistake types with a planted slip in the bank, that slip typed as a warm-up answer is named the same.
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const W = require('../data/warmups.json');
const ST = require('../src/steps.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const ids = Object.keys(W).filter((k) => k !== '_about');
const bank = new Set(D.problems.map((p) => S.normalize(p.target || p.text)));
// the bank and pool problems as src/steps.js reads them: a question that is one of them with its terms in another
// order ("Simplify 1/4 + 1/2" for "Simplify 1/2 + 1/4") is the same problem, and its shown answer would be the student's
const bankRead = D.problems.map((p) => ({ id: p.id, P: ST.readProblem(p.target || p.text) }));
let items = 0;

D.mistakes.forEach((m) => ok(ids.includes(m.id), `${m.id}: has warm-up questions`));
ids.forEach((id) => ok(D.mistakes.some((m) => m.id === id), `${id}: is a catalog mistake`));

// a correct final answer for an item: the engine's own answer text (a solve), the simplified form (an expression),
// the factored form, or the equation itself for a story
function answerFor(P, item) {
  if (item.answer) return item.answer;
  if (item.story) return item.check;
  if (P.kind === 'system') return P.sys.type === 'one' ? `${P.variables[0]} = ${S.fmtNum(P.sys.point[0])}, ${P.variables[1]} = ${S.fmtNum(P.sys.point[1])}` : (P.sys.type === 'none' ? 'no solution' : 'infinitely many solutions');
  if (P.kind === 'expr') return P.answerText;
  if (P.exact) return P.exact.text;
  return P.answerText;
}
ids.forEach((id) => {
  const list = W[id];
  ok(Array.isArray(list) && list.length >= 3, `${id}: at least 3 questions (${list.length})`);
  const levels = list.map((x) => x.level);
  ok(levels.every((l, i) => i === 0 || l >= levels[i - 1]) && levels[0] === 1 && levels.includes(2) && levels.includes(3), `${id}: levels run 1 to 3 (${levels})`);
  ok(new Set(list.map((x) => S.normalize(x.check || x.text))).size === list.length, `${id}: no repeated question`);
  list.forEach((item, i) => {
    items++;
    const text = item.check || item.text, where = `${id} #${i + 1} "${item.story || text}"`;
    const P = S.analyzeProblem(text);
    if (!ok(P.ok, `${where}: reads (${P.messageKey})`)) return;
    ok(!bank.has(S.normalize(text)), `${where}: not a practice problem of the bank`);
    const RP = ST.readProblem(text), same = bankRead.filter((b) => ST.sameProblem(RP, b.P)).map((b) => b.id);
    ok(!same.length, `${where}: not the same problem as a bank or pool problem (${same.join(', ')})`);
    ok(!!item.story === !!item.check, `${where}: a story comes with its check equation`);
    const ans = answerFor(P, item), r = S.check(text, [ans], item.story ? { word: true } : undefined);
    if (item.story) ok(r.ok && r.firstWrong < 0 && r.firstUnreadable < 0 && r.modelIndex === 0, `${where}: its own equation checks out (${r.state})`);
    else ok(r.ok && r.state === 'complete', `${where}: the answer "${ans}" is complete (${r.state})`);
  });
});

// in Spanish: a story has its Spanish (storyEs, the same numbers and letter), a question that is words has its Spanish
// words (textEs) the engine reads to the same answer; any other question is shown through src/examples.js esProblem
// (test/examples.js checks those)
ids.forEach((id) => W[id].forEach((item, i) => {
  const where = `${id} #${i + 1}`;
  if (item.story) {
    if (!ok(typeof item.storyEs === 'string' && item.storyEs.trim() && item.storyEs !== item.story, `${where}: the story in Spanish (storyEs)`)) return;
    const nums = (s) => (String(s).replace(/,(?=\d{3})/g, '').match(/\d+(?:\.\d+)?/g) || []).join(' ');
    ok(nums(item.story) === nums(item.storyEs), `${where}: the Spanish story keeps the numbers (${nums(item.story)} / ${nums(item.storyEs)})`);
    const letter = (/[=<>≤≥]/.test(item.check) && (item.check.match(/[a-z]/g) || [])[0]) || '';
    ok(!letter || new RegExp('\\b' + letter + '\\b').test(item.storyEs), `${where}: the Spanish story names the letter ${letter}`);
  } else if (/^\s*Write an expression for\b/i.test(item.text)) {
    if (!ok(typeof item.textEs === 'string', `${where}: words in Spanish (textEs)`)) return;
    const A = S.analyzeProblem(item.text), B = S.analyzeProblem(item.textEs);
    ok(A.ok && B.ok && B.lang === 'es' && A.answerText === B.answerText, `${where}: "${item.textEs}" reads to the same expression (${A.answerText} / ${B.answerText})`);
  } else ok(item.textEs === undefined && item.storyEs === undefined, `${where}: Spanish only on a story or on words`);
}));

// the planted slips of the bank, typed as one-line answers to a warm-up question of the same type, are named the same
const PLANTED = [
  ['distribute-partial', 'Simplify 3(x + 2)', '3x + 2'],
  ['distribute-negative', 'Simplify −2(x − 3)', '−2x − 6'],
  ['combine-unlike', 'Simplify 5x + 2 + 3x', '10x'],
  ['like-terms-exponent', 'Simplify 4x + 3x', '7x²'],
  ['sign-slip', 'Simplify −8 + 5', '−13'],
  ['one-side-only', 'Solve x + 8 = 15', 'x = 15'],
  ['divide-one-term', 'Solve 3x + 6 = 21', 'x + 6 = 7'],
  ['order-of-operations', 'Simplify 5 + 2 × 3', '21'],
  ['inequality-flip', 'Solve −3x ≤ 12', 'x ≤ −4'],
  ['dropped-variable', 'Simplify 7x − 4x', '3']
];
PLANTED.forEach(([id, problem, line]) => {
  ok(W[id].some((x) => S.normalize(x.text || '') === S.normalize(problem)), `${id}: "${problem}" is one of its warm-ups`);
  const r = S.check(problem, [line]);
  ok(r.ok && r.firstWrong === 0 && D.pickMistake(r) === id, `${id}: the slip "${line}" on "${problem}" is named ${r.ok ? D.pickMistake(r) : 'unread'}`);
});

// the answer guard (Simplify review K06, rules guard R3; src/steps.js warmLeak, which the page calls): a warm-up that
// is "Solve" plus a line of a bank or pool problem's worked solution is refused while that problem is open with the line
// on the sheet (its shown answer would be the next step of the student's own work), and an item whose answer the leak
// guard refuses against the open problem is refused. STILL: the same item with an empty sheet and an open problem it
// has nothing to do with is offered.
let guarded = 0, sheetHits = 0;
{
  const solves = [];
  ids.forEach((id) => W[id].forEach((it) => { if (!it.story && /^Solve\b/i.test(it.check || it.text)) solves.push(it); }));
  const read = solves.map((it) => ST.readProblem(it.check || it.text));
  D.problems.forEach((p) => {
    const sheet = (p.solution || []).slice(0, -1);
    sheet.forEach((l) => {
      if (!/=/.test(l) || /[<>≤≥]/.test(l)) return;
      const L = ST.readProblem('Solve ' + l);
      if (!L || !L.ok) return;
      solves.forEach((it, k) => {
        let same = false; try { same = ST.sameProblem(L, read[k]); } catch (e) { same = false; }
        if (!same) return;
        sheetHits++;
        ok(ST.warmLeak(it, p.text, sheet), `warm-up "${it.check || it.text}" is refused while ${p.id} is open with "${l}" on the sheet`);
      });
    });
  });
  // the leak guard against the open problem: an item whose answer is the open problem's answer is refused
  solves.slice(0, 40).forEach((it) => {
    const Q = S.check(it.check || it.text, []).problem, ans = it.answer || (Q && Q.answerText);
    if (!ans || !Q || !Q.ok || Q.kind !== 'statement') return;
    guarded++;
    ok(ST.warmLeak(it, it.check || it.text, []), `warm-up "${it.check || it.text}": refused when its own problem is open (its answer ${ans})`);
    ok(!ST.warmLeak(it, 'Simplify 7a + 2a - 3', []), `warm-up "${it.check || it.text}": offered next to an unrelated problem with an empty sheet`);
  });
  // the case the rules guard found: inverse-operation's "Solve 6x = 42" and pool-lin-justify-steps-5's line 1
  const io = (W['inverse-operation'] || []).find((x) => S.normalize(x.text || '') === S.normalize('Solve 6x = 42'));
  const pj = D.problems.find((p) => p.id === 'pool-lin-justify-steps-5');
  if (io && pj) ok(ST.warmLeak(io, pj.text, [pj.solution[0]]), `"Solve 6x = 42" is refused with ${pj.id}'s line 1 (${pj.solution[0]}) on the sheet`);
  else console.log('  (the rules guard\'s case is not in the data any more: skipped)');
  ok(sheetHits > 0, `warm-ups equal to a solution line were found (${sheetHits})`);
}

fails.slice(0, 30).forEach((f) => console.log('FAIL warmups: ' + f));
console.log(`Warm-ups: ${ids.length} mistake types, ${items} questions, each read and finished by the engine; the answer guard on ${sheetHits} sheet lines and ${guarded} items; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
