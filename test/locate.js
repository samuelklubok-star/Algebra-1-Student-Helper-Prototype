/*
 * Checks where the engine says a wrong line went wrong (StepCheck.locate, small steps part 1), the map from the
 * normalized line back to the typed one (StepCheck.normalizeMap) and StepCheck.follows.
 * Usage: node test/locate.js
 *
 *  - normalizeMap gives exactly normalize's text for every test and practice line, and its spans point back at the
 *    typed characters;
 *  - the starter list of mistake types: at least 3 cases each, with the exact part marked (the term, the sign, the
 *    number or the relation sign) and never anything larger;
 *  - every practice sample's planted mistake and every wrong line in test/cases.js gets a mark; how often the mark
 *    had to fall back to more than one term (a run of terms, a side or the whole line) is reported;
 *  - the marked span never holds the corrected line or the answer;
 *  - on a planted slip of one line the mark touches the characters that differ from the solution line (a floor);
 *  - follows: every step of every practice solution follows from the one before; a planted slip doesn't; a line that
 *    continues a slip correctly does.
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const C = require('./cases.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const marked = (L) => L.text.slice(L.start, L.end);
const rawMarked = (raw, L) => { const M = S.normalizeMap(raw); return M.ok && L.end > L.start ? raw.slice(M.from[L.start], M.to[L.end - 1]) : null; };

// ------------------------------------------------------------------ 1. normalizeMap agrees with normalize
const lines = [];
C.steps.forEach((c) => { lines.push(c.problem); c.lines.forEach((l) => lines.push(l)); });
D.problems.forEach((p) => (p.sample || []).concat(p.solution || []).forEach((l) => lines.push(l)));
['  2x+3 = 14 ', 'x² − 4 = (x-2)(x+2)', '−3x−12+2x=10', 'x ≤ −4', '1,000 + 2x', 'Answer: x = 4', '=> x = 5', '[x = 4]', '√(−4)', '2x2', '0x = -1',
  'x(x+1)', '½x + ¼', '3 ** 2', '{2x + 1} = 7', '5 ✓', 'X = 4', 'x  =  4;', '3x ≥ 9', 'a +/- b', '7∓2', 'therefore x = 2', 'y = 2 (x + 1)',
  '1 1/2', '−2 3/4', 'x = 1½', 'x = −2¾ + 1', '3+12⅓', '1½^2', 'x = 1 1/2 + 3', '1 1/2 + 2 1/4 = 3 3/4', '(1 1/2)x', '3 5/4', 'x 1/2'].forEach((l) => lines.push(l));
let mismatches = 0;
lines.forEach((l) => { const M = S.normalizeMap(l); if (!M.ok || M.text !== S.normalize(l)) mismatches++; });
ok(mismatches === 0, `normalizeMap agrees with normalize on every line (${mismatches} of ${lines.length} differ)`);
// spans point back at the typed characters: the marked part of the typed line reads as the normalized mark
[['−3x − 12 + 2x = 10', '-'], ['x ≤ −4', '<='], ['2x² + 5 − 3x', '+ 5'], ['2(x + 3)  = 14', '3'], ['x = 1 1/2 + 3', '+ 3'], ['x = 1 1/2 + 3', '3/2']].forEach(([raw, part]) => {
  const n = S.normalize(raw), at = n.indexOf(part), M = S.normalizeMap(raw);
  const back = raw.slice(M.from[at], M.to[at + part.length - 1]);
  ok(S.normalize(back) === part, `"${raw}": the mark "${part}" maps back to "${back}"`);
});
// a mixed number: the fraction written for "1 1/2" covers exactly the typed mixed number, not the space before it
ok(rawMarked('x = 1 1/2 + 3', { text: 'x = 3/2 + 3', start: 4, end: 7 }) === '1 1/2', 'a mark on "3/2" lands on the typed "1 1/2"');
// slips around a mixed number: the mark lands on the typed slip
{
  const Pm = S.analyzeProblem('Solve x + 1 1/2 = 4');
  const L1 = S.locate(Pm, null, 'x = 3');
  ok(L1.level === 'number' && rawMarked('x = 3', L1) === '3', `a slip after a mixed number in the problem: "x = 3" marks ${L1.level} "${rawMarked('x = 3', L1)}"`);
  const L2 = S.locate(Pm, 'x = 4 − 1 1/2', 'x = 2 1/2 + 1', { fromPrev: true });
  ok(L2.level === 'term' && rawMarked('x = 2 1/2 + 1', L2) === '+ 1', `a slip after a mixed number in the line: "x = 2 1/2 + 1" marks ${L2.level} "${rawMarked('x = 2 1/2 + 1', L2)}"`);
  const L3 = S.locate(Pm, null, 'x = 1 1/2 + 4');
  ok(rawMarked('x = 1 1/2 + 4', L3) === '1 1/2', `a mixed number whose sign was dropped: the mark is the typed "1 1/2" (got "${rawMarked('x = 1 1/2 + 4', L3)}")`);
}

// ------------------------------------------------------------------ 2. the starter list, 3 cases each
// [mistake id, problem, line before (null: the problem), the wrong line, expected level, expected mark]
const STARTER = [
  // distributing to only one term
  ['distribute-partial', 'Solve 2(x + 3) = 14', null, '2x + 3 = 14', 'number', '3'],
  ['distribute-partial', 'Simplify 3(x − 4) + 2x', null, '3x − 4 + 2x', 'number', '4'],
  ['distribute-partial', 'Simplify 2x(x + 5) − 3x', null, '2x² + 5 − 3x', 'term', '+ 5'],
  ['distribute-partial', 'Solve 4(x + 3) − x = 3x + 3', null, '4x + 3 − x = 3x + 3', 'number', '3'],
  // December 2026 review (4.12): the 4 the −3 did not reach, not the 3 it did (5x for −3x would fit too, from nowhere)
  ['distribute-partial', 'Solve −3(x − 4) + 2x = 10', null, '−3x − 4 + 2x = 10', 'number', '4'],
  // a minus sign outside parentheses applied to only part of the group
  ['distribute-negative', 'Solve −3(x − 4) + 2x = 10', null, '−3x − 12 + 2x = 10', 'sign', '-'],
  ['distribute-negative', 'Simplify 5x − 3(x − 2)', null, '5x − 3x − 6', 'sign', '-'],
  ['distribute-negative', 'Simplify (7x + 6) − (x + 2)', null, '6x + 8', 'number', '8'],
  ['distribute-negative', 'Simplify 4x² − 3x + 2 − (x² − 5x + 6)', null, '4x² − 3x + 2 − x² − 5x + 6', 'terms', '- 5x + 6'],
  // November 2026 review (5b-9): the run the minus did not reach is the mark even when another term could absorb the
  // difference by changing its kind (− 6x to + 8 here): the run of flipped signs is tried before such a term
  ['distribute-negative', 'Simplify (5x^2 - 6x - 3) - (x^2 - 3x - 4)', null, '5x^2 - 6x - 3 - x^2 - 3x - 4', 'terms', '- 3x - 4'],
  // combining unlike terms
  ['combine-unlike', 'Simplify 3x + 2', null, '5x', 'line', '5x'],
  ['combine-unlike', 'Simplify 3x + 5 − x + 2', '3x − x + 5 + 2', '9x', 'line', '9x'],
  ['combine-unlike', 'Simplify 4x − 2 + x² − x + 3x²', 'x² + 3x² + 4x − x − 2', '7x² − 2', 'line', '7x^2 - 2'],
  // x + x = x²
  ['like-terms-exponent', 'Simplify x + x', null, 'x²', 'term', 'x^2'],
  ['like-terms-exponent', 'Simplify 3x + 2x', null, '5x²', 'term', '5x^2'],
  ['like-terms-exponent', 'Simplify 6x + 3 + 2x + 5', '6x + 2x + 3 + 5', '8x² + 8', 'term', '8x^2'],
  // a sign slip when adding or subtracting signed numbers
  ['sign-slip', 'Simplify −7 + 3', null, '−10', 'number', '10'],
  ['sign-slip', 'Simplify 5x − 7 − 8x + 2', '5x − 8x − 7 + 2', '3x − 5', 'sign', '3x'],
  ['sign-slip', 'Simplify 2x − 5x + 4 − 6', null, '3x − 2', 'sign', '3x'],
  ['sign-slip', 'Simplify 5 − (−2)', null, '3', 'number', '3'],
  // doing an operation to one side only
  ['one-side-only', 'Solve 2x + 6 = 14', null, '2x = 14', 'number', '14'],
  ['one-side-only', 'Solve 3x = 12', null, 'x = 12', 'term', 'x'],
  ['one-side-only', 'Solve x − 7 = 3', null, 'x = 3', 'number', '3'],
  // dividing only one term
  ['divide-one-term', 'Solve 2x + 6 = 14', null, 'x + 6 = 7', 'number', '6'],
  ['divide-one-term', 'Solve 3x + 9 = 15', null, 'x + 9 = 5', 'number', '9'],
  ['divide-one-term', 'Solve 4x − 8 = 12', null, 'x − 8 = 3', 'number', '8'],
  // an order of operations slip
  ['order-of-operations', 'Simplify 2 + 3 × 4', null, '20', 'number', '20'],
  ['order-of-operations', 'Simplify 10 − 2 · 3', null, '24', 'number', '24'],
  ['order-of-operations', 'Simplify 2 + 3 × 4', null, '5 × 4', 'term', '5 * 4'],
  // forgetting to flip the inequality sign
  ['inequality-flip', 'Solve −2x + 7 ≤ 15', '−2x ≤ 8', 'x ≤ −4', 'symbol', '<='],
  ['inequality-flip', 'Solve 4 − 3x < 2x − 11', '−5x < −15', 'x < 3', 'symbol', '<'],
  ['inequality-flip', 'Solve −x > 5', null, 'x > −5', 'symbol', '>'],
  // dropping the variable
  ['dropped-variable', 'Simplify 5x − 3x', null, '2', 'term', '2'],
  ['dropped-variable', 'Simplify 5x − 3x + 4', null, '2 + 4', 'term', '2'],
  ['dropped-variable', 'Solve 4x + 2x = 18', null, '6 = 18', 'term', '6'],
  // November 2026 review (5b-4): a term carried over unchanged (the x, the 2x, the 7x) is not the slip; the number the
  // student worked out is, and a bare letter has no written number to be wrong
  ['move-term-sign', 'Solve x + 3 = 6', null, 'x = 9', 'number', '9'],
  ['move-term-sign', 'Solve 2(x + 3) = 14', '2x + 6 = 14', '2x = 20', 'number', '20'],
  ['move-term-sign', 'Solve 7x + 6 = -36', null, '7x = -30', 'number', '30'],
  ['inverse-operation', 'Solve 9w = 81', null, 'w = 72', 'number', '72'],
  ['inverse-operation', 'Solve 0.1x = 6', null, 'x = 0.6', 'number', '0.6'],
  ['inverse-operation', 'Solve 4(0) + 4y = 4', '4y = 4', 'y = 16', 'number', '16'],
  // November 2026 review (5b-7): after a dividing step (one term or one group against one number) the quotient is a
  // size the line may carry, so a sign slip on it marks the minus (or the number whose minus is missing), not the letter
  ['sign-slip', 'Solve -5x = -40', null, 'x = -8', 'sign', '-'],
  ['sign-slip', 'Solve 80 - 8h = 32', '-8h = -48', 'h = -6', 'sign', '-'],
  ['sign-slip', 'Solve 5y = -10', null, 'y = 2', 'sign', '2'],
  ['sign-slip', 'Solve 4x = 36', null, 'x = -9', 'sign', '-'],
  // November 2026 review (5b-8): a ± forgotten after a square root is marked on the number written without it (x = 7
  // from x² = 49), not on the letter, whose only fix would change its power (x²/7 = 7)
  ['forgot-plus-minus', 'Solve x^2 = 49', null, 'x = 7', 'number', '7'],
  ['forgot-plus-minus', 'Solve x^2 - 49 = 0', 'x^2 = 49', 'x = 7', 'number', '7'],
  ['forgot-plus-minus', 'Solve 4x^2 = 36', 'x^2 = 9', 'x = 3', 'number', '3'],
  ['forgot-plus-minus', 'Solve (x - 3)^2 = 25', null, 'x - 3 = 5', 'number', '5']
];
const byType = {};
STARTER.forEach(([id, problem, prev, line, level, mark]) => {
  byType[id] = (byType[id] || 0) + 1;
  const P = S.analyzeProblem(problem);
  if (!ok(P.ok, `${id}: "${problem}" reads`)) return;
  const r = S.check(problem, prev ? [prev, line] : [line]);
  ok(r.ok && r.firstWrong === (prev ? 1 : 0), `${id}: "${line}" is the flagged line`);
  ok(D.pickMistake(r) === id, `${id}: "${line}" is named ${D.pickMistake(r)}`);
  const L = S.locate(P, prev, line);
  ok(L.level === level && marked(L) === mark, `${id}: "${line}" marks ${L.level} "${marked(L)}" (want ${level} "${mark}")`);
  ok(S.locateLevels.indexOf(L.level) >= 0 && L.start >= 0 && L.end <= L.text.length && L.start < L.end, `${id}: "${line}" span is inside the line`);
  const back = rawMarked(line, L);
  ok(back !== null && S.normalize(back) === mark, `${id}: "${line}" the mark in the typed line is "${back}"`);
});
Object.keys(byType).forEach((id) => ok(byType[id] >= 3, `${id}: at least 3 cases (${byType[id]})`));
ok(Object.keys(byType).length === 13, `the 13 starter mistake types (10 of the small-steps plan, 3 of the November 2026 review: ${Object.keys(byType).length})`);

// ------------------------------------------------------------------ 3. every planted mistake and every wrong case line
const tally = {};
let total = 0, leaks = 0;
function record(P, prevText, line, where) {
  const L = S.locate(P, prevText, line);
  total++;
  tally[L.level] = (tally[L.level] || 0) + 1;
  if (L.end <= L.start || L.end > L.text.length) fails.push(`${where}: empty or overflowing span`);
  // never the corrected line or the answer: the mark is a piece of the student's own line, never longer than it
  if (marked(L).length > L.text.length) leaks++;
  if (P.answerText && L.level !== 'line' && S.normalize(marked(L)) === S.normalize(P.answerText) && S.normalize(line) !== S.normalize(P.answerText)) leaks++;
  return L;
}
D.problems.forEach((p) => {
  const text = p.target || p.text, r = S.check(text, p.sample, p.story ? { word: true } : undefined);
  if (!r.ok || r.firstWrong < 0 || r.problem.kind === 'system') return;
  const k = r.firstWrong, prev = r.lines[k].prevIndex >= 0 ? r.lines[r.lines[k].prevIndex].raw : null;
  record(r.problem, prev, p.sample[k], 'sample ' + p.id);
});
C.steps.forEach((c) => {
  const r = S.check(c.problem, c.lines, c.opts);
  if (!r.ok || r.firstWrong < 0 || r.problem.kind === 'system') return;
  const k = r.firstWrong, prev = r.lines[k].prevIndex >= 0 ? r.lines[r.lines[k].prevIndex].raw : null;
  record(r.problem, prev, c.lines[k], 'case ' + c.id);
});
ok(leaks === 0, `the mark never spells the answer (${leaks})`);
const small = (tally.symbol || 0) + (tally.sign || 0) + (tally.number || 0) + (tally.term || 0);
const fallback = total - small;
ok(fallback / total <= 0.6, `the mark is one term or smaller at least 40% of the time (${small} of ${total}; the rest are mostly quadratics in factored or formula form and special answers)`);
// which kinds of problem fall back to the whole line (reported, for the pull request)
const lineBy = {};
D.problems.concat(C.steps.map((c) => ({ id: c.id, text: c.problem, sample: c.lines, opts: c.opts }))).forEach((p) => {
  const text = p.target || p.text, r = S.check(text, p.sample, p.story ? { word: true } : p.opts);
  if (!r.ok || r.firstWrong < 0 || r.problem.kind === 'system') return;
  const k = r.firstWrong, prev = r.lines[k].prevIndex >= 0 ? r.lines[r.lines[k].prevIndex].raw : null, L = S.locate(r.problem, prev, p.sample[k]);
  if (L.level === 'line' || L.level === 'side') { const key = r.problem.topic + (r.lines[k].model ? ' (story equation)' : r.problem.set && (r.problem.set.all || r.problem.set.none) ? ' (special answer)' : ''); lineBy[key] = (lineBy[key] || 0) + 1; }
});

// ------------------------------------------------------------------ 3b. the mark lands on what the student changed
// November 2026 review (5b-11): over every bank and pool problem whose planted sample differs from its solution in one
// line only (the same number of lines, the lines before it the same), the mark must touch the characters of that line
// that differ from the solution line (the longest common start and end taken off; a missing piece, like a dropped
// minus, is the place where it goes). A whole-line mark counts as touching: this measures a mark put in the wrong
// place, and the "one term or smaller" rate above measures a mark that is too large. Lines more than 60% different
// are another shape of line and are skipped. The rate was 684 of 719 (95.1%) before the fixes of 5b-4 and 5b-7 to
// 5b-9 and 708 of 719 after them; the floor is LOCATE_PLACED. The misses are printed for a teacher to judge.
const LOCATE_PLACED = 0.98;
let placedN = 0, placedHit = 0;
const placedMiss = [];
D.problems.forEach((p) => {
  if (!p.sample || !p.solution || p.sample.length !== p.solution.length) return;
  const text = p.target || p.text;
  let r; try { r = S.check(text, p.sample, p.story ? { word: true } : undefined); } catch (e) { return; }
  if (!r.ok || r.firstWrong < 0) return;
  const k = r.firstWrong, a = S.normalize(p.sample[k]), b = S.normalize(p.solution[k]);
  if (a === b) return;
  for (let i = 0; i < k; i++) if (S.normalize(p.sample[i]) !== S.normalize(p.solution[i])) return;
  let pre = 0; while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0; while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const dStart = pre, dEnd = Math.max(pre, a.length - suf);
  if (dEnd - dStart > a.length * 0.6) return;
  const prev = r.lines[k].prevIndex >= 0 ? r.lines[r.lines[k].prevIndex].raw : null;
  let L; try { L = S.locate(r.problem, prev, r.lines[k].raw); } catch (e) { return; }
  placedN++;
  if (L.level === 'line' || (L.start < dEnd + 1 && L.end > dStart - 1)) placedHit++;
  else placedMiss.push(`${p.id}: "${a}" marks ${L.level} "${a.slice(L.start, L.end)}", changed "${a.slice(dStart, dEnd)}" (solution "${b}")`);
});
ok(placedN > 500, `placement: ${placedN} one-line planted slips compared`);
ok(placedHit / placedN >= LOCATE_PLACED, `the mark touches the changed characters at least ${LOCATE_PLACED * 100}% of the time (${placedHit} of ${placedN})`);

// ------------------------------------------------------------------ 4. follows
let steps = 0;
D.problems.forEach((p) => {
  const text = p.target || p.text, P = S.analyzeProblem(text);
  if (!P.ok || P.kind === 'system') return;
  const sol = p.solution || [];
  for (let i = 1; i < sol.length; i++) {
    const f = S.follows(sol[i - 1], sol[i], P);   // with the problem: a rounded last line (extension 8) keeps the value
    if (f === null) continue;   // a special line or a side calculation: not compared
    steps++;
    ok(f === true, `${p.id}: solution line ${i + 1} follows from line ${i}`);
  }
});
ok(steps > 80, `follows: ${steps} solution steps compared`);
ok(S.follows('2x + 6 = 14', '2x = 8') === true && S.follows('2x + 6 = 14', '2x = 14') === false, 'follows: an equation step, right and wrong');
// extension 8: on a rounded problem a last line rounded to the place keeps the value; one off in the last place does not
{ const RP = S.analyzeProblem('Solve x² + 3x − 2 = 0. Round to the nearest hundredth.');
  ok(S.follows('x = (−3 ± √17)/2', 'x ≈ 0.56 or x ≈ −3.56', RP) === true && S.follows('x = (−3 ± √17)/2', 'x ≈ 0.57 or x ≈ −3.56', RP) === false && S.follows('x = (−3 ± √17)/2', 'x = 0.56 or x = −3.56') === false, 'follows: a rounded last line, with and without the rounded problem'); }
ok(S.follows('3x − 4 + 2x', '5x − 4') === true && S.follows('3x − 4 + 2x', '5x + 4') === false, 'follows: an expression step after an earlier slip, right and wrong');
ok(S.follows('3x − 4 + 2x', '5x − 4 = 0') === null || S.follows('3x − 4 + 2x', '5x − 4 = 0') === false, 'follows: an expression and an equation are not compared as equal');
ok(S.follows('no solution', 'x = 2') === null && S.follows('', 'x = 2') === null && S.follows('x = 2', 'banana') === null, 'follows: nothing to compare gives null');
// step A2: in "Find the vertex" the y under the x is the point's other number, so it is not compared with it (a student who
// goes on rightly from a slipped x is not marked twice); two lines about y still are
{ const PV = S.analyzeProblem('Find the vertex of y = x² − 6x');
  ok(PV.kind === 'vertex-point' && S.follows('x = 3', 'y = −9', PV) === null && S.follows('x = −3', 'y = 27', PV) === null, 'follows: the y of a vertex under its x is not compared');
  ok(S.follows('y = 9 − 18', 'y = −9', PV) === true && S.follows('y = 9 − 18', 'y = 9', PV) === false, 'follows: two lines about the y of a vertex are compared'); }
// Part 4 review fix: a meaning question's lines are each their own pick (like data lists and graphs), never "following"
{ const PI = S.analyzeProblem('A taxi ride costs 13m + 32 dollars for m miles. What does 32 mean? (A) the total cost after one mile (B) the charge paid once to start the ride (C) the number of miles of the ride (D) the cost for each mile of the ride [key B] [tag D rate-start-swap]');
  ok(PI.kind === 'interpret' && S.follows('A', 'D', PI) === null && S.follows('D', 'B', PI) === null && S.follows('B', 'B', PI) === null, 'follows: two picks of a meaning question are not compared'); }
// a line judged against the line before (fromPrev): the 2 in "2x = 10" after the slip "2x + 3 = 14"
const Pf = S.analyzeProblem('Solve 2(x + 3) = 14'), Lf = S.locate(Pf, '2x + 3 = 14', '2x = 10', { fromPrev: true });
ok(Lf.level === 'number' && marked(Lf) === '10', `fromPrev: "2x = 10" after "2x + 3 = 14" marks ${Lf.level} "${marked(Lf)}"`);
// November 2026 review (5b-4): a coefficient that changed (5x to 4x) is still the mark when no term was carried over unchanged
const Pg = S.analyzeProblem('Solve 5x + 8 = 43'), Lg = S.locate(Pg, null, '4x = 35');
ok(Lg.level === 'number' && marked(Lg) === '4', `a changed coefficient: "4x = 35" after "5x + 8 = 43" marks ${Lg.level} "${marked(Lg)}"`);
// November 2026 review (5b-7): a dividing step whose one side is a single group (the engine names no mistake here, so
// the row is not in the starter list): the quotient 4 is a size the line may carry, and the sign slip marks the minus
const Ph = S.analyzeProblem('Solve 61 - 5(n - 1) = 41'), Lh = S.locate(Ph, '-5(n - 1) = -20', 'n - 1 = -4');
ok(Lh.level === 'sign' && marked(Lh) === '-' && Lh.start === 8, `a group divided: "n - 1 = -4" after "-5(n - 1) = -20" marks ${Lh.level} "${marked(Lh)}" at ${Lh.start}`);
// November 2026 review (5b-8): a + written where the ± should be (x = 3 + 5 after x - 3 = ±5, judged against that line)
// marks the +; a ± with another number (x = ±8 for x² = 49) is never blamed on the x (the whole line, as before)
const Pi = S.analyzeProblem('Solve (x - 3)^2 = 25'), Li = S.locate(Pi, 'x - 3 = ±5', 'x = 3 + 5', { fromPrev: true });
ok(Li.level === 'sign' && marked(Li) === '+' && Li.start === 6, `a + for the ±: "x = 3 + 5" after "x - 3 = ±5" marks ${Li.level} "${marked(Li)}" at ${Li.start}`);
const Pj = S.analyzeProblem('Solve x^2 = 49'), Lj = S.locate(Pj, null, 'x = ±8');
ok(marked(Lj).indexOf('8') >= 0 && marked(Lj) !== 'x', `a ± with another number: "x = ±8" for "x² = 49" marks ${Lj.level} "${marked(Lj)}"`);

// November 2026 review (5b-3): a very long wrong line (a paste, or a runaway of hundreds of terms) gets its mark at once:
// past the `locate` limits of src/steps-config.js the search for one term's fix, which parses the whole line once per
// term (seconds at 400 terms), is skipped and the mark is the side that changed or the whole line. The time is the best
// of three runs, so a busy machine does not fail it. No practice line comes near the limits.
{
  const LC = require('../src/steps-config.js').locate;
  const sumN = (n) => Array.from({ length: n }, (_, i) => (i + 1) + 'x').join(' + ');
  const best = (fn) => { let ms = Infinity, out = null; for (let i = 0; i < 3; i++) { const t0 = process.hrtime.bigint(); out = fn(); ms = Math.min(ms, Number(process.hrtime.bigint() - t0) / 1e6); } return { ms, out }; };
  const Pl = S.analyzeProblem('Solve 2x + 6 = 14'), Ps = S.analyzeProblem('Simplify 3x + 5x + 4');
  const l1 = best(() => S.locate(Pl, null, sumN(400) + ' = 5'));
  ok(l1.ms < 200 && l1.out.level === 'line', `a 400-term wrong equation line: marked as the ${l1.out.level} in ${Math.round(l1.ms)} ms (under 200)`);
  const l2 = best(() => S.locate(Pl, null, '2x + 6 = ' + sumN(300)));
  ok(l2.ms < 200 && l2.out.level === 'side' && marked(l2.out) === S.normalize(sumN(300)), `a kept left side and a 300-term right side: marked as the ${l2.out.level} in ${Math.round(l2.ms)} ms (under 200)`);
  const l3 = best(() => S.locate(Ps, null, sumN(400)));
  ok(l3.ms < 200 && l3.out.level === 'line', `a 400-term wrong expression: marked as the ${l3.out.level} in ${Math.round(l3.ms)} ms (under 200)`);
  // under the limits the one-term mark is as before
  const u = S.locate(Pl, null, sumN(30) + ' = 5');
  ok(u.level === 'number' && marked(u) === '5', `a 30-term wrong line, under the limits, keeps its one-term mark: ${u.level} "${marked(u)}"`);
  // the limits are at least twice every practice line (the longest today: 8 terms, 126 characters)
  let maxTerms = 0, maxChars = 0;
  D.problems.forEach((p) => (p.sample || []).concat(p.solution || []).forEach((l) => {
    maxChars = Math.max(maxChars, S.normalize(l).length);
    let T = null; try { T = S.terms(l); } catch (e) { T = null; }
    if (T && T.ok) maxTerms = Math.max(maxTerms, T.sides.reduce((a, sd) => a + sd.terms.filter((t) => !t.group).length, 0));
  }));
  ok(LC && maxTerms * 2 <= LC.maxTerms && maxChars * 2 <= LC.maxChars, `the limits (${LC && LC.maxTerms} terms, ${LC && LC.maxChars} characters) are at least twice every practice line (${maxTerms} terms, ${maxChars} characters)`);
}

// ------------------------------------------------------------------ 8. never a new lone sign on an answer line
// (Simplify review K14, C6) every one-step sign slip of x ± a = b, ax = b and -ax = b, the answer written with its sign
// flipped (x = -3 for x = 3, and swapped, -3 = x): a lone + or - is marked only where main e4fff63 marked it too
// (test/locate-lone-signs.json, recorded from main); a mark that the kept letter moved covers the signed number.
{
  const base = require('./locate-lone-signs.json'), allowed = new Set(base.keys);
  let n = 0, lone = 0;
  const fresh = [];
  for (let a = 1; a <= 9; a++) for (let b = -9; b <= 9; b++) {
    [['x + ' + a + ' = ' + b, b - a], ['x - ' + a + ' = ' + b, b + a], [a + 'x = ' + (a * b), b], ['-' + a + 'x = ' + (-a * b), b]].forEach(([eq, root]) => {
      if (!root) return;
      const P = S.analyzeProblem('Solve ' + eq);
      ['x = ' + (-root), (-root) + ' = x'].forEach((line) => {
        const L = S.locate(P, eq, line), m = marked(L);
        n++;
        if (m === '-' || m === '+') { lone++; if (!allowed.has(eq + ' => ' + line)) fresh.push(`${eq} => ${line}`); }
      });
    });
  }
  ok(fresh.length === 0, `no answer line gains a lone-sign mark against main (${fresh.length} new of ${n}: ${fresh.slice(0, 5).join('; ')})`);
  ok(lone <= base.count, `lone-sign marks over the sweep: ${lone}, at most main's ${base.count}`);
  [['Solve x - 3 = 0', 'x - 3 = 0', 'x = -3', '-3'], ['Solve x + 3 = 4', 'x + 3 = 4', 'x = -1', '-1'], ['Solve x + 2 = 4', 'x + 2 = 4', 'x = -2', '-2'],
    ['Solve x - 9 = 0', 'x - 9 = 0', 'x = -9', '-9'], ['Solve x - 7 = -3', 'x - 7 = -3', 'x = -4', '-4']].forEach(([prob, prev, line, part]) => {
    const L = S.locate(S.analyzeProblem(prob), prev, line);
    ok(L.level === 'number' && marked(L) === part, `${line} from ${prev}: the signed number "${part}" is marked (got ${L.level} "${marked(L)}")`);
  });
}

fails.slice(0, 30).forEach((f) => console.log('FAIL locate: ' + f));
const dist = Object.keys(tally).sort((a, b) => S.locateLevels.indexOf(a) - S.locateLevels.indexOf(b)).map((k) => `${k} ${tally[k]}`).join(', ');
console.log('  whole-line or whole-side marks by kind: ' + Object.keys(lineBy).sort((a, b) => lineBy[b] - lineBy[a]).map((k) => `${k} ${lineBy[k]}`).join(', '));
console.log(`  marks away from the changed characters (${placedMiss.length}, for a teacher to judge):`);
placedMiss.forEach((m) => console.log('    ' + m));
console.log(`Where a line went wrong: ${STARTER.length} starter cases over ${Object.keys(byType).length} mistake types; ${total} planted and test slips marked (${dist}); one term or smaller ${small}/${total} (${Math.round(small / total * 100)}%), larger ${fallback}; on the changed characters ${placedHit}/${placedN} (${(placedHit / placedN * 100).toFixed(1)}%); normalizeMap on ${lines.length} lines; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
