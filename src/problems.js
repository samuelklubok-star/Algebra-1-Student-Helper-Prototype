/*
 * Algebra Step Checker: practice problems and the common-mistake catalog.
 * Problems are written in the style of the NY Algebra I Regents (not copied from exams).
 * Each problem has sample work with one planted mistake (for demos) and a correct solution (for tests),
 * and skills: ids from the skill map (data/skills.json), the skill it practices first, then the other skills
 * its solution uses that aren't already prerequisites (direct or indirect) of the main skill. node scripts/check-skills.js checks the ids; test/run.js checks that the planted mistake
 * is one those skills list.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    var pool = null, kinds = null;
    try { pool = require('../data/problems-pool.json'); } catch (e) { pool = null; }   // the pool is optional (scripts/content-gen.js writes it)
    try { kinds = require('../data/bank-kinds.json').kinds; } catch (e2) { kinds = null; }   // so are the stored kinds (step Q10, the same script)
    module.exports = factory(pool, kinds);
  } else root.StepCheckData = factory(root.StepCheckProblemPool || null, root.StepCheckBankKinds || null);
}(typeof self !== 'undefined' ? self : this, function (pool, kinds) {
  'use strict';

  var topics = [
    { id: 'number', label: 'Numbers' },
    { id: 'linear', label: 'Equations' },
    { id: 'inequality', label: 'Inequalities' },
    { id: 'expression', label: 'Simplify & factor' },
    { id: 'quadratic', label: 'Quadratics' },
    { id: 'system', label: 'Systems' },
    { id: 'exponential', label: 'Exponentials' },
    { id: 'word', label: 'Word problems' }
  ];

  var problems = [
    // ---------------------------------------------------------------- equations
    { id: 'lin-1', topic: 'linear', text: 'Solve 2(x + 3) = 14',
      sample: ['2x + 3 = 14', '2x = 11', 'x = 5.5'],
      solution: ['2x + 6 = 14', '2x = 8', 'x = 4'],
      skills: ['lin-distribute'] },
    { id: 'lin-2', topic: 'linear', text: 'Solve 5x − 7 = 3x + 9',
      sample: ['2x − 7 = 9', '2x = 2', 'x = 1'],
      solution: ['2x − 7 = 9', '2x = 16', 'x = 8'],
      skills: ['lin-vars-both-sides'] },
    { id: 'lin-3', topic: 'linear', text: 'Solve −3(x − 4) + 2x = 10',
      sample: ['−3x − 12 + 2x = 10', '−x − 12 = 10', '−x = 22', 'x = −22'],
      solution: ['−3x + 12 + 2x = 10', '−x + 12 = 10', '−x = −2', 'x = 2'],
      skills: ['lin-distribute'] },
    { id: 'lin-4', topic: 'linear', text: 'Solve (2/3)x − 4 = 6',
      sample: ['2x − 4 = 18', '2x = 22', 'x = 11'],
      solution: ['(2/3)x = 10', 'x = 15'],
      skills: ['lin-fractions-decimals'] },
    { id: 'lin-5', topic: 'linear', text: 'Solve 4(x − 1) − 2(x + 3) = 0',
      sample: ['4x − 4 − 2x + 6 = 0', '2x + 2 = 0', 'x = −1'],
      solution: ['4x − 4 − 2x − 6 = 0', '2x − 10 = 0', '2x = 10', 'x = 5'],
      skills: ['lin-distribute'] },
    { id: 'lin-6', topic: 'linear', text: 'Solve 0.5(6x + 8) = 2x + 9',
      sample: ['3x + 8 = 2x + 9', 'x + 8 = 9', 'x = 1'],
      solution: ['3x + 4 = 2x + 9', 'x + 4 = 9', 'x = 5'],
      skills: ['lin-fractions-decimals', 'lin-vars-both-sides'] },
    { id: 'lin-7', topic: 'linear', text: 'Solve x/6 = −2',
      sample: ['x = −2 ÷ 6', 'x = −1/3'],
      solution: ['x = −2 × 6', 'x = −12'],
      skills: ['found-one-step-equation'] },
    { id: 'lin-8', topic: 'linear', text: 'Solve 5x + 8 = 43',
      sample: ['5x = 51', 'x = 51/5'],
      solution: ['5x = 35', 'x = 7'],
      skills: ['lin-two-step'] },
    { id: 'lin-9', topic: 'linear', text: 'Solve 3x + 8 − 5x = 2',
      sample: ['2x + 8 = 2', '2x = −6', 'x = −3'],
      solution: ['−2x + 8 = 2', '−2x = −6', 'x = 3'],
      skills: ['lin-combine-first'] },
    { id: 'lin-10', topic: 'linear', text: 'Solve 4(x + 3) − x = 3x + 3',
      sample: ['4x + 12 − x = 3x + 3', '3x + 12 = 3x + 3', '12 = 3', 'x = 0'],
      solution: ['4x + 12 − x = 3x + 3', '3x + 12 = 3x + 3', '12 = 3', 'no solution'],
      skills: ['lin-special-cases'] },

    // ---------------------------------------------------------------- inequalities
    { id: 'ineq-1', topic: 'inequality', text: 'Solve 3x − 5 > 10',
      sample: ['3x > 15', 'x ≥ 5'],
      solution: ['3x > 15', 'x > 5'],
      skills: ['lin-ineq-two-step'] },
    { id: 'ineq-2', topic: 'inequality', text: 'Solve −2x + 7 ≤ 15',
      sample: ['−2x ≤ 8', 'x ≤ −4'],
      solution: ['−2x ≤ 8', 'x ≥ −4'],
      skills: ['lin-ineq-flip'] },
    { id: 'ineq-3', topic: 'inequality', text: 'Solve 4 − 3x < 2x − 11',
      sample: ['−5x < −15', 'x < 3'],
      solution: ['−5x < −15', 'x > 3'],
      skills: ['lin-ineq-flip', 'lin-vars-both-sides'] },
    { id: 'ineq-4', topic: 'inequality', text: 'Solve 2(x + 1) ≥ 5x − 7',
      sample: ['2x + 1 ≥ 5x − 7', '−3x ≥ −8', 'x ≤ 8/3'],
      solution: ['2x + 2 ≥ 5x − 7', '−3x ≥ −9', 'x ≤ 3'],
      skills: ['lin-ineq-flip', 'lin-distribute', 'lin-vars-both-sides'] },
    { id: 'ineq-5', topic: 'inequality', text: 'Solve −5 < 2x + 1 ≤ 9',
      sample: ['−6 < 2x ≤ 8', '−6 < x ≤ 8'],
      solution: ['−6 < 2x ≤ 8', '−3 < x ≤ 4'],
      skills: ['lin-ineq-compound'] },

    // ---------------------------------------------------------------- simplify and factor
    { id: 'expr-1', topic: 'expression', text: 'Simplify 3(x − 4) + 2x',
      sample: ['3x − 4 + 2x', '5x − 4'],
      solution: ['3x − 12 + 2x', '5x − 12'],
      skills: ['found-distribute', 'found-combine-like-terms'] },
    { id: 'expr-2', topic: 'expression', text: 'Simplify 2x(x + 5) − 3x',
      sample: ['2x² + 5 − 3x'],
      solution: ['2x² + 10x − 3x', '2x² + 7x'],
      skills: ['expr-mono-times-poly', 'found-combine-like-terms'] },
    { id: 'expr-3', topic: 'expression', text: 'Simplify (x + 3)²',
      sample: ['x² + 9'],
      solution: ['(x + 3)(x + 3)', 'x² + 3x + 3x + 9', 'x² + 6x + 9'],
      skills: ['expr-square-binomial'] },
    { id: 'expr-4', topic: 'expression', text: 'Simplify (2x − 1)(x + 4)',
      sample: ['2x² + 8x − x + 4', '2x² + 7x + 4'],
      solution: ['2x² + 8x − x − 4', '2x² + 7x − 4'],
      skills: ['expr-binomial-product'] },
    { id: 'expr-5', topic: 'expression', text: 'Simplify 4x² − 3x + 2 − (x² − 5x + 6)',
      sample: ['4x² − 3x + 2 − x² − 5x + 6', '3x² − 8x + 8'],
      solution: ['4x² − 3x + 2 − x² + 5x − 6', '3x² + 2x − 4'],
      skills: ['expr-add-sub-poly'] },
    { id: 'expr-6', topic: 'expression', text: 'Factor x² − x − 12',
      sample: ['(x − 3)(x + 4)'],
      solution: ['(x − 4)(x + 3)'],
      skills: ['expr-factor-trinomial'] },
    { id: 'expr-7', topic: 'expression', text: 'Simplify 5x − 3(x − 2)',
      sample: ['5x − 3x − 6', '2x − 6'],
      solution: ['5x − 3x + 6', '2x + 6'],
      skills: ['found-distribute-negative', 'found-combine-like-terms'] },
    { id: 'expr-8', topic: 'expression', text: 'Simplify (4x³)(−2x)',
      sample: ['4 · (−2) · x³ · x', '−8x³'],
      solution: ['4 · (−2) · x³ · x', '−8x⁴'],
      skills: ['expr-mult-monomials'] },
    { id: 'expr-9', topic: 'expression', text: 'Simplify (−3x)³',
      sample: ['(−3)³ · x³', '27x³'],
      solution: ['(−3)³ · x³', '−27x³'],
      skills: ['expr-power-monomial'] },
    { id: 'expr-10', topic: 'expression', text: 'Simplify (20x⁴) ÷ (5x)',
      sample: ['(20 ÷ 5)x⁴', '4x⁴'],
      solution: ['(20 ÷ 5)x^(4 − 1)', '4x³'],
      skills: ['expr-divide-monomials'] },
    { id: 'expr-11', topic: 'expression', text: 'Simplify (x + 4)(x² − 2x + 3)',
      sample: ['x(x² − 2x + 3) + 4(x² − 2x + 3)', 'x³ − 2x² + 3x + 4x² − 2x + 3', 'x³ + 2x² + x + 3'],
      solution: ['x(x² − 2x + 3) + 4(x² − 2x + 3)', 'x³ − 2x² + 3x + 4x² − 8x + 12', 'x³ + 2x² − 5x + 12'],
      skills: ['expr-poly-product'] },
    { id: 'expr-12', topic: 'expression', text: 'Factor 9x² − 25',
      sample: ['(3x)² − 5²', '(3x − 5)(3x − 5)', '(3x − 5)²'],
      solution: ['(3x)² − 5²', '(3x + 5)(3x − 5)'],
      skills: ['expr-factor-dos'] },
    // like terms only (V2 explore mode): no parentheses, so "Explore with pictures" can start from the problem
    { id: 'expr-13', topic: 'expression', text: 'Simplify 3x + 5 − x + 2',
      sample: ['3x − x + 5 + 2', '9x'],
      solution: ['3x − x + 5 + 2', '2x + 7'],
      skills: ['found-combine-like-terms'] },
    { id: 'expr-14', topic: 'expression', text: 'Simplify 2x − 5x + 4 − 6',
      sample: ['3x − 2'],
      solution: ['−3x + 4 − 6', '−3x − 2'],
      skills: ['found-combine-like-terms'] },
    { id: 'expr-15', topic: 'expression', text: 'Simplify 4x − 2 + x² − x + 3x²',
      sample: ['x² + 3x² + 4x − x − 2', '7x² − 2'],
      solution: ['x² + 3x² + 4x − x − 2', '4x² + 3x − 2'],
      skills: ['expr-poly-standard-form'] },
    // V5 like-terms pilot (owner review: docs/like-terms-pilot.md, written by scripts/pilot-review.js). pilot: its
    // order in the set. likely: mistakes students often make on it, each with the mistake id the engine names and the
    // V3 picture card it gets ('kind/model', or null for the text hints only); test/pilot.js checks every one.
    { id: 'expr-16', topic: 'expression', text: 'Simplify 6x + 3 + 2x + 5', pilot: 1,
      sample: ['6x + 2x + 3 + 5', '16x'],
      solution: ['6x + 2x + 3 + 5', '8x + 8'],
      skills: ['found-combine-like-terms'],
      likely: [{ lines: ['6x + 2x + 3 + 5', '16x'], mistake: 'combine-unlike', picture: 'unlike-number/termGroups' },
        { lines: ['8x² + 8'], mistake: 'like-terms-exponent', picture: 'unlike-power/shapes' }] },
    { id: 'expr-17', topic: 'expression', text: 'Combine like terms in 4x + 1 + 3x + 6', pilot: 2,
      sample: ['4x + 3x + 1 + 6', '7x² + 7'],
      solution: ['4x + 3x + 1 + 6', '7x + 7'],
      skills: ['found-combine-like-terms'],
      likely: [{ lines: ['4x + 3x + 1 + 6', '7x² + 7'], mistake: 'like-terms-exponent', picture: 'unlike-power/shapes' },
        { lines: ['14x'], mistake: 'combine-unlike', picture: 'unlike-number/termGroups' }] },
    { id: 'expr-18', topic: 'expression', text: 'Simplify 5x − 7 − 8x + 2', pilot: 3,
      sample: ['5x − 8x − 7 + 2', '3x − 5'],
      solution: ['5x − 8x − 7 + 2', '−3x − 5'],
      skills: ['found-combine-like-terms'],
      likely: [{ lines: ['5x − 8x − 7 + 2', '3x − 5'], mistake: 'sign-slip', picture: 'sign/numberLine' },
        { lines: ['13x − 5'], mistake: 'sign-slip', picture: 'added/numberLine' },
        { lines: ['−3x − 9'], mistake: 'sign-slip', picture: 'added/numberLine' }] },
    { id: 'expr-19', topic: 'expression', text: 'Simplify −3x + 4 + x − 9', pilot: 4,
      sample: ['−3x + x + 4 − 9', '−4x − 5'],
      solution: ['−3x + x + 4 − 9', '−2x − 5'],
      skills: ['found-combine-like-terms'],
      likely: [{ lines: ['−3x + x + 4 − 9', '−4x − 5'], mistake: 'sign-slip', picture: 'added/numberLine' },
        { lines: ['2x − 5'], mistake: 'sign-slip', picture: 'sign/numberLine' },
        { lines: ['−2x + 5'], mistake: 'sign-slip', picture: 'sign/numberLine' }] },
    { id: 'expr-20', topic: 'expression', text: 'Simplify 2x² + 5x − x² − 3x + 1', pilot: 5,
      sample: ['2x² − x² + 5x − 3x + 1', '3x² + 1'],
      solution: ['2x² − x² + 5x − 3x + 1', 'x² + 2x + 1'],
      skills: ['expr-poly-standard-form'],
      likely: [{ lines: ['2x² − x² + 5x − 3x + 1', '3x² + 1'], mistake: 'combine-unlike', picture: 'unlike-power/shapes' },
        { lines: ['3x² + 2x + 1'], mistake: 'sign-slip', picture: 'added/numberLine' },
        { lines: ['x² + 8x + 1'], mistake: 'sign-slip', picture: 'added/numberLine' }] },
    { id: 'expr-21', topic: 'expression', text: 'Simplify 9x − (4x − 6)', pilot: 6,
      sample: ['9x − 4x − 6', '5x − 6'],
      solution: ['9x − 4x + 6', '5x + 6'],
      skills: ['found-distribute-negative', 'found-combine-like-terms'],
      likely: [{ lines: ['9x − 4x − 6'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['9x + 4x − 6'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['9x − 4x + 6', '13x + 6'], mistake: 'sign-slip', picture: 'added/numberLine' }] },
    { id: 'expr-22', topic: 'expression', text: 'Simplify 3 − (2x + 5) + 6x', pilot: 7,
      sample: ['3 − 2x + 5 + 6x', '4x + 8'],
      solution: ['3 − 2x − 5 + 6x', '4x − 2'],
      skills: ['found-distribute-negative', 'found-combine-like-terms'],
      likely: [{ lines: ['3 − 2x + 5 + 6x'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['3 + 2x + 5 + 6x'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['3 − 2x − 5 + 6x', '8x − 2'], mistake: 'sign-slip', picture: 'added/numberLine' }] },
    { id: 'expr-23', topic: 'expression', text: 'Simplify −2(x − 4) + 3x', pilot: 8,
      sample: ['−2x − 8 + 3x', 'x − 8'],
      solution: ['−2x + 8 + 3x', 'x + 8'],
      skills: ['found-distribute-negative', 'found-combine-like-terms'],
      likely: [{ lines: ['−2x − 8 + 3x'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['−2x − 4 + 3x'], mistake: 'distribute-partial', picture: 'group-copies/tiles' },
        { lines: ['−2x + 8 + 3x', '−5x + 8'], mistake: 'sign-slip', picture: 'added/numberLine' }] },
    { id: 'expr-24', topic: 'expression', text: 'Simplify (5x² − 2x + 3) − (2x² + 4x − 1)', pilot: 9,
      sample: ['5x² − 2x + 3 − 2x² + 4x − 1', '3x² + 2x + 2'],
      solution: ['5x² − 2x + 3 − 2x² − 4x + 1', '3x² − 6x + 4'],
      skills: ['expr-add-sub-poly'],
      likely: [{ lines: ['5x² − 2x + 3 − 2x² + 4x − 1'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['5x² − 2x + 3 + 2x² + 4x − 1'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['5x² − 2x + 3 − 2x² − 4x + 1', '3x² − 2x + 4'], mistake: 'sign-slip', picture: 'sign/numberLine' }] },
    { id: 'expr-25', topic: 'expression', text: 'Subtract (x² − 3x + 4) from (5x² + x − 2)', pilot: 10,
      sample: ['(x² − 3x + 4) − (5x² + x − 2)', '−4x² − 4x + 6'],
      solution: ['5x² + x − 2 − x² + 3x − 4', '4x² + 4x − 6'],
      skills: ['expr-add-sub-poly'],
      likely: [{ lines: ['(x² − 3x + 4) − (5x² + x − 2)'], mistake: 'setup-reversed-order', picture: null },
        { lines: ['5x² + x − 2 − x² − 3x + 4'], mistake: 'distribute-negative', picture: 'group-sign/tiles' },
        { lines: ['−4x² − 4x + 6'], mistake: 'setup-reversed-order', picture: null }] },

    // ---------------------------------------------------------------- quadratics
    { id: 'quad-1', topic: 'quadratic', text: 'Solve x² + 3x − 10 = 0',
      sample: ['(x − 5)(x + 2) = 0', 'x = 5 or x = −2'],
      solution: ['(x + 5)(x − 2) = 0', 'x + 5 = 0 or x − 2 = 0', 'x = −5 or x = 2'],
      skills: ['quad-factor-solve'] },
    { id: 'quad-2', topic: 'quadratic', text: 'Solve x² − 9x + 20 = 0',
      sample: ['(x − 4)(x − 5) = 0', 'x = −4 or x = −5'],
      solution: ['(x − 4)(x − 5) = 0', 'x = 4 or x = 5'],
      skills: ['quad-factor-solve'] },
    { id: 'quad-3', topic: 'quadratic', text: 'Solve x² − 49 = 0',
      sample: ['x² = 49', 'x = 7'],
      solution: ['x² = 49', 'x = ±7'],
      skills: ['quad-sqrt-solve'] },
    { id: 'quad-4', topic: 'quadratic', text: 'Solve 2x² + 5x − 3 = 0',
      sample: ['(2x − 1)(x + 3) = 0', '2x − 1 = 0 or x + 3 = 0', 'x = 1 or x = −3'],
      solution: ['(2x − 1)(x + 3) = 0', '2x − 1 = 0 or x + 3 = 0', 'x = 1/2 or x = −3'],
      skills: ['quad-factor-a-not-1'] },
    { id: 'quad-5', topic: 'quadratic', text: 'Solve x² = 6x',
      sample: ['x = 6'],
      solution: ['x² − 6x = 0', 'x(x − 6) = 0', 'x = 0 or x = 6'],
      skills: ['quad-factor-rearrange'] },
    { id: 'quad-6', topic: 'quadratic', text: 'Solve x² + 3x − 5 = 0',
      sample: ['x = (−3 ± √(−3² + 20))/2', 'x = (−3 ± √11)/2'],
      solution: ['x = (−3 ± √(9 + 20))/2', 'x = (−3 ± √29)/2'],
      skills: ['quad-formula-irrational'] },
    { id: 'quad-7', topic: 'quadratic', text: 'Solve x² − 4x − 4 = 0',
      sample: ['x = (4 ± √(16 + 16))/2', 'x = (4 ± √32)/2', 'x = (4 ± 4√2)/2', 'x = 4 ± 2√2'],
      solution: ['x = (4 ± √(16 + 16))/2', 'x = (4 ± √32)/2', 'x = (4 ± 4√2)/2', 'x = 2 ± 2√2'],
      skills: ['quad-formula-irrational'] },
    { id: 'quad-8', topic: 'quadratic', text: 'Solve x² + 4x − 3 = 0 by completing the square',
      sample: ['x² + 4x = 3', 'x² + 4x + 4 = 3', '(x + 2)² = 3', 'x + 2 = ±√3', 'x = −2 ± √3'],
      solution: ['x² + 4x = 3', 'x² + 4x + 4 = 7', '(x + 2)² = 7', 'x + 2 = ±√7', 'x = −2 ± √7'],
      skills: ['quad-complete-square'] },
    { id: 'quad-9', topic: 'quadratic', text: 'Solve (x − 6)(x + 2) = 0',
      sample: ['x = −6 or x = 2'],
      solution: ['x − 6 = 0 or x + 2 = 0', 'x = 6 or x = −2'],
      skills: ['quad-zero-product'] },
    { id: 'quad-10', topic: 'quadratic', text: 'Solve 3x² − 6x − 24 = 0',
      sample: ['3(x² − 2x − 8) = 0', '3(x − 4)(x + 2) = 0', 'x = 3 or x = 4 or x = −2'],
      solution: ['3(x² − 2x − 8) = 0', '3(x − 4)(x + 2) = 0', 'x − 4 = 0 or x + 2 = 0', 'x = 4 or x = −2'],
      skills: ['quad-factor-gcf'] },
    { id: 'quad-11', topic: 'quadratic', text: 'Solve (x + 4)² = 25',
      sample: ['x + 4 = 5', 'x = 5 − 4', 'x = 1'],
      solution: ['x + 4 = ±5', 'x = −4 ± 5', 'x = 1 or x = −9'],
      skills: ['quad-sqrt-binomial'] },
    { id: 'quad-12', topic: 'quadratic', text: 'Solve 2x² − 3x − 5 = 0',
      sample: ['x = (−3 ± √((−3)² − 4(2)(−5)))/(2(2))', 'x = (−3 ± √49)/4', 'x = (−3 ± 7)/4', 'x = 1 or x = −5/2'],
      solution: ['x = (3 ± √((−3)² − 4(2)(−5)))/(2(2))', 'x = (3 ± √49)/4', 'x = (3 ± 7)/4', 'x = 10/4 or x = −4/4', 'x = 5/2 or x = −1'],
      skills: ['quad-formula-rational', 'found-gcf'] },

    // ---------------------------------------------------------------- systems of two linear equations
    { id: 'sys-1', topic: 'system', text: 'Solve the system: y = 2x + 1 and x + y = 7',
      sample: ['2x + 1 = 2x + 1'],
      solution: ['x + (2x + 1) = 7', '3x + 1 = 7', '3x = 6', 'x = 2', 'y = 2(2) + 1', 'y = 5'],
      skills: ['sys-substitution'] },
    { id: 'sys-2', topic: 'system', text: 'Solve the system: 2x + 3y = 12 and 4x − 3y = 6',
      sample: ['6x = 18', 'x = 3', '2(3) + 3y = 12', '6 + 3y = 12', '3y = 18', 'y = 6'],
      solution: ['6x = 18', 'x = 3', '2(3) + 3y = 12', '6 + 3y = 12', '3y = 6', 'y = 2'],
      skills: ['sys-elimination'] },
    { id: 'sys-3', topic: 'system', text: 'Solve the system: 3x + 2y = 16 and 4y − 3x = 14',
      sample: ['7x − y = 30'],
      solution: ['6y = 30', 'y = 5', '3x + 2(5) = 16', '3x + 10 = 16', '3x = 6', 'x = 2'],
      skills: ['sys-elimination'] },
    { id: 'sys-4', topic: 'system', text: 'Solve the system: y = 3x − 2 and 6x − 2y = 8',
      sample: ['6x − 2(3x − 2) = 8', '6x − 6x + 4 = 8', '4 = 8', 'infinitely many solutions'],
      solution: ['6x − 2(3x − 2) = 8', '6x − 6x + 4 = 8', '4 = 8', 'no solution'],
      skills: ['sys-number-of-solutions'] },

    // ---------------------------------------------------------------- word problems
    // The student sees the story and writes their own equation first; target is the hidden equation
    // it is checked against (any equation with the same solutions counts).
    { id: 'word-1', topic: 'word', title: 'Saving each week', target: '25 + 8w = 89',
      story: 'Maya has $25 saved. She adds $8 every week. Let w be the number of weeks. After how many weeks will she have $89?',
      sample: ['8 + 25w = 89', '25w = 81', 'w = 81/25'],
      solution: ['25 + 8w = 89', '8w = 64', 'w = 8'],
      skills: ['lin-create-equation'] },
    { id: 'word-2', topic: 'word', title: 'Draining a tank', target: '600 − 15m = 150',
      story: 'A tank holds 600 gallons of water. It drains 15 gallons each minute. Let m be the number of minutes. After how many minutes will 150 gallons be left?',
      sample: ['600 + 15m = 150', '15m = −450', 'm = −30'],
      solution: ['600 − 15m = 150', '−15m = −450', 'm = 30'],
      skills: ['lin-create-equation'] },
    { id: 'word-3', topic: 'word', title: 'Bake sale goal', target: '120 + 2c ≥ 300',
      story: 'A club already has $120 and sells cookies for $2 each. It needs at least $300 in all. Let c be the number of cookies. How many cookies must it sell?',
      sample: ['120 + 2c ≤ 300', '2c ≤ 180', 'c ≤ 90'],
      solution: ['120 + 2c ≥ 300', '2c ≥ 180', 'c ≥ 90'],
      skills: ['lin-ineq-create', 'lin-ineq-two-step'] },
    { id: 'word-4', topic: 'word', title: 'Phone data', target: '20 + 5g ≤ 50',
      story: 'A phone plan costs $20 a month plus $5 for each gigabyte of data. Jordan can spend at most $50 a month. Let g be the number of gigabytes. How many gigabytes can Jordan buy?',
      sample: ['5 + 20g ≤ 50', '20g ≤ 45', 'g ≤ 9/4'],
      solution: ['20 + 5g ≤ 50', '5g ≤ 30', 'g ≤ 6'],
      skills: ['lin-ineq-create', 'lin-ineq-two-step'] },
    { id: 'word-5', topic: 'word', title: 'Growing bacteria', target: '100(2)^h = 3200',
      story: 'A lab starts with 100 bacteria. The number doubles every hour. Let h be the number of hours. After how many hours will there be 3,200 bacteria?',
      sample: ['100 + 2h = 3200', '2h = 3100', 'h = 1550'],
      solution: ['100(2)^h = 3200', '2^h = 32', 'h = 5'],
      skills: ['exp-write-context', 'exp-solve-table-graph'] },
    { id: 'word-6', topic: 'word', title: 'Town growth', target: '2000(1.1)^t = 2420',
      story: 'A town has 2,000 people. Its population grows by 10% each year. Let t be the number of years. After how many years will it have 2,420 people?',
      sample: ['2000(0.1)^t = 2420'],
      solution: ['2000(1.1)^t = 2420', '1.1^t = 1.21', 't = 2'],
      skills: ['exp-write-context', 'exp-solve-table-graph'] },
    { id: 'word-7', topic: 'word', title: 'Two gyms', target: '40 + 10m = 15m',
      story: 'Gym A costs $40 to join plus $10 a month. Gym B costs $15 a month and nothing to join. Let m be the number of months. After how many months do the two gyms cost the same?',
      sample: ['40m + 10 = 15m', '10 = −25m', 'm = −2/5'],
      solution: ['40 + 10m = 15m', '40 = 5m', 'm = 8'],
      skills: ['lin-create-equation', 'lin-vars-both-sides'] },
    { id: 'word-8', topic: 'word', title: 'Rectangle garden', target: '2w + 2(2w + 3) = 54',
      story: 'A garden is a rectangle whose length is 3 feet more than twice its width. The perimeter is 54 feet. Let w be the width in feet. What is the width?',
      sample: ['2w + 2(2w + 3) = 54', '2w + 4w + 3 = 54', '6w + 3 = 54', '6w = 51', 'w = 8.5'],
      solution: ['2w + 2(2w + 3) = 54', '2w + 4w + 6 = 54', '6w + 6 = 54', '6w = 48', 'w = 8'],
      skills: ['lin-create-equation', 'lin-distribute'] }
  ];
  // the hand-written bank above; the generated pool (small steps part 1, section 5: data/problems-pool.json, written and
  // verified by scripts/content-gen.js) comes after it, each problem marked pool: true. The page keeps the pool behind
  // "More practice" in the topic lists; the skill tree, the check-up and the practice sets use it like any problem.
  // `kind` (step Q10): the kind of problem as the math engine reads it, worked out when the page is built, so the check-up
  // can plan without running the engine over the whole bank (src/diagnostic.js). The pool's problems carry their own; the
  // hand-written ones get theirs here from data/bank-kinds.json. Never write one by hand: node scripts/content-gen.js
  // writes them all, and test/content.js asks the engine about every one. A problem without one works as before.
  var base = problems.slice(), have = {};
  base.forEach(function (p) { have[p.id] = true; if (kinds && typeof kinds[p.id] === 'string') p.kind = kinds[p.id]; });
  ((pool && pool.problems) || []).forEach(function (p) { if (have[p.id] !== true) { have[p.id] = true; problems.push(p); } });

  // Common Algebra 1 mistakes. {n} = the wrong line, {p} = the line before it.
  // question = hint 1 (a guiding question), nudge = hint 2 (points at the spot).
  // errorType (Regents practice, six improvements Part 3): how a Rating Guide would count the mistake, one of
  // computational | conceptual | rounding | graphing (the `regents.errorTypes` of src/tree-config.js). Every entry has
  // one (test/regents.js); docs/regents-practice.md lists them all with a reason, for a teacher to confirm.
  var mistakes = [
    { id: 'distribute-partial', label: 'Distributed to only part of the parentheses', skill: 'found-distribute', errorType: 'computational',
      question: 'A number multiplies a group in parentheses. Which terms inside does it multiply?',
      nudge: 'In {n}, multiply every term inside, not only the first one.' },
    { id: 'distribute-negative', label: 'Sign error with a negative and parentheses', skill: 'found-distribute-negative', errorType: 'computational',
      question: 'You multiply a group by a negative, or subtract a whole group. What happens to the sign of each term inside?',
      nudge: 'In {n}, check the sign of each term from the parentheses. A negative times a negative is positive.' },
    { id: 'move-term-sign', label: 'Moved a term to the other side without changing its sign', skill: 'found-one-step-equation', errorType: 'computational',
      question: 'Moving a term really means adding or subtracting it on both sides. What does that do to its sign?',
      nudge: 'In {n}, find the term that changed sides. Write out what you added or subtracted on both sides.' },
    { id: 'divide-one-term', label: 'Divided only some of the terms', skill: 'lin-two-step', errorType: 'computational',
      question: 'You divide one side by a number. Does every term on that side get divided?',
      nudge: 'In {n}, check each term on both sides. Was every one divided by the same number?' },
    { id: 'inverse-operation', label: 'Used an opposite operation that doesn’t undo the step', skill: 'found-one-step-equation', errorType: 'conceptual',
      question: 'What operation connects the number to x, and which operation undoes it?',
      nudge: 'In {n}, the number is multiplied or divided with x. Did you undo it with the opposite operation?' },
    { id: 'divided-other-order', label: 'Divided in the other order', skill: 'found-one-step-equation', errorType: 'computational',
      question: 'Which number did you divide by in {n}?',
      nudge: 'To get the letter alone, divide by the number next to it. That number goes on the bottom.' },
    { id: 'sign-slip', label: 'Lost or changed a negative sign', skill: 'found-integer-add-sub', errorType: 'computational',
      question: 'Which signs changed between {p} and {n}? Was each change allowed?',
      nudge: 'Compare each sign in {n} with {p}, term by term.' },
    { id: 'arithmetic', label: 'Arithmetic slip', skill: 'found-integer-add-sub', errorType: 'computational',
      question: 'Check the arithmetic in {n}. What do you get if you work that part out again slowly?',
      nudge: 'Redo {n} on scrap paper, one operation at a time.' },
    { id: 'combine-unlike', label: 'Combined unlike terms', skill: 'found-combine-like-terms', errorType: 'conceptual',
      question: 'Are the terms you combined in {n} the same kind? Which terms are like terms?',
      nudge: 'In {n}, combine only like terms. Like terms have the same letter part, like 3x and 2x.' },
    { id: 'inequality-flip', label: 'Didn’t flip the inequality after multiplying or dividing by a negative', skill: 'lin-ineq-flip', errorType: 'conceptual',
      question: 'You multiply or divide both sides by a negative. What happens to the inequality symbol?',
      nudge: 'Pick a number that makes {p} true. Does it make {n} true too?' },
    { id: 'inequality-endpoint', label: 'Changed whether the boundary is included (< vs ≤)', skill: 'found-inequality-graph', errorType: 'computational',
      question: 'Is the boundary number itself a solution? Which symbol shows that?',
      nudge: 'Compare the inequality symbols in {p} and {n}. Did any step change whether the boundary is included?' },
    { id: 'square-binomial', label: 'Squared a sum term by term', skill: 'expr-square-binomial', errorType: 'conceptual',
      question: 'What does (a + b)² mean if you write it as a multiplication?',
      nudge: 'In {n}, write the square as two copies of the group. Then multiply every term by every term.' },
    { id: 'factoring', label: 'Factors don’t multiply back to the original', skill: 'expr-factor-trinomial', errorType: 'computational',
      question: 'Multiply your factors back together. Do you get the expression from {p}?',
      nudge: 'Check {n} by multiplying the factors out. Look closely at the middle term and its sign.' },
    { id: 'called-prime', label: 'Said it can’t be factored when it can', skill: 'expr-factor-trinomial', errorType: 'conceptual',
      question: 'Do all the terms share a common factor? Is it a pattern you know, like a difference of two squares?',
      nudge: 'In {n}, you said it can’t be factored. Look for a common factor first, then the patterns you know.' },
    { id: 'zero-product', label: 'Solved the factors with the sign flipped', skill: 'quad-zero-product', errorType: 'computational',
      question: 'What value of x makes the factor (x − a) equal zero?',
      nudge: 'In {n}, set each factor equal to 0. Then solve each small equation.' },
    { id: 'lost-solution', label: 'Lost a solution', skill: 'quad-sqrt-solve', errorType: 'computational',
      question: 'Could another value of x also work? Did you divide by something with x, or take a square root?',
      nudge: 'In {n}, a square root gives two answers: positive and negative. Dividing by something with x can lose a solution.' },
    { id: 'extra-solution', label: 'Added a value that doesn’t work', skill: 'lin-special-cases', errorType: 'conceptual',
      question: 'Put each value you found back into the problem. Does it make the problem true?',
      nudge: 'Put each value from {n} into the problem. Which ones make it true?' },
    { id: 'exponent-rules', label: 'Exponent rule error', skill: 'expr-mult-monomials', errorType: 'conceptual',
      question: 'Write out every x, like x · x · x. How many x’s do you end up with?',
      nudge: 'In {n}, write out the x’s. Count every x to multiply; cross out pairs that cancel to divide.' },
    // the two exponent shapes that need their own words (Simplify review K06, piece 8; errorType for a teacher to confirm)
    { id: 'power-skipped-coefficient', label: 'Raised the letter to the power but not the number in front', skill: 'expr-power-monomial', errorType: 'conceptual',
      question: 'In {n}, the power is outside the parentheses. Which parts inside does it reach?',
      nudge: 'A power outside parentheses reaches every factor, the number in front too.' },
    { id: 'zero-power-is-zero', label: 'Thought a zero exponent makes the term 0', skill: 'expr-divide-monomials', errorType: 'conceptual',
      question: 'In {n}, a term with a zero power turned into 0. What do you get when you divide a number by itself?',
      nudge: 'A zero power does not make the term 0. Think of the letter divided by itself.' },
    { id: 'like-terms-exponent', label: 'Changed the exponent when adding like terms', skill: 'found-term-meaning', errorType: 'conceptual',
      question: '{n} has a higher power than {p}. Is x + x equal to x times x, or two x’s?',
      nudge: 'In {n}, count the x tiles instead. Adding like terms changes the number in front, not the power.' },
    // V5: "Subtract A from B" written as A − B (the engine's tag subtract-order)
    { id: 'setup-reversed-order', label: 'Wrote a subtraction in reverse order', skill: 'found-write-expression', errorType: 'conceptual',
      question: 'When you subtract A from B, which one do you start with? Check the order in {n}.',
      nudge: '“Subtract A from B” means B − A. In {n}, put the expression that comes after “from” first.' },
    { id: 'fraction-clearing', label: 'Didn’t multiply every term when clearing a fraction', skill: 'lin-fractions-decimals', errorType: 'computational',
      question: 'You multiply both sides to clear a fraction. Does every term get multiplied?',
      nudge: 'In {n}, check each term on both sides. Was each one multiplied by the same number?' },
    { id: 'changed-symbol', label: 'Changed the symbol between lines', skill: 'lin-ineq-two-step', errorType: 'computational',
      question: 'Which symbol (=, <, ≤, >, ≥) should carry through every line?',
      nudge: 'Compare the symbol in {n} with the one in {p}.' },
    { id: 'changed-type', label: 'Turned an expression into an equation', skill: 'found-combine-like-terms', errorType: 'conceptual',
      question: 'Simplifying keeps the expression’s value the same. Should this line add an equals sign and something new?',
      nudge: 'In {n}, write only the simplified expression. Or chain equal expressions with =.' },
    { id: 'substituted-same-equation', label: 'Put the expression back into the equation it came from', skill: 'sys-substitution', errorType: 'conceptual',
      question: 'Which equation did your expression come from? What happens if you put it into the other equation instead?',
      nudge: '{n} is true, but it can’t help you find a value. Put the expression into the other equation.' },
    { id: 'elimination-alignment', label: 'Added or subtracted equations without lining up like terms', skill: 'sys-elimination', errorType: 'conceptual',
      question: 'You add two equations. Which terms can be combined with each other?',
      nudge: 'In {n}, line up x with x and y with y. Line up numbers with numbers too, then add or subtract.' },
    { id: 'special-case-mixup', label: 'Mixed up “no solution” and “infinitely many solutions”', skill: 'lin-special-cases', errorType: 'conceptual',
      question: 'When the letters drop out, is what is left true or false? What does that tell you?',
      nudge: 'A false line like 4 = 8 means no solution. A true line like 4 = 4 means infinitely many.' },
    { id: 'forgot-plus-minus', label: 'Forgot the ± when taking a square root', skill: 'quad-sqrt-solve', errorType: 'conceptual',
      question: 'Which two numbers squared give the number on the other side?',
      nudge: 'In {n}, a square root gives two answers, one + and one −. Write ± to keep both.' },
    { id: 'negative-square', label: 'Squared a negative without parentheses (−3² instead of (−3)²)', skill: 'found-powers', errorType: 'computational',
      question: 'What is (−3)² compared with −3²? Which one is b² when b is −3?',
      nudge: 'In {n}, b² is always positive or zero. Put the number for b in parentheses before you square it.' },
    { id: 'discriminant-sign', label: 'Sign slip in b² − 4ac', skill: 'quad-formula-rational', errorType: 'computational',
      question: 'What are a, b, and c here, signs included? What is −4 times a times c?',
      nudge: 'In {n}, work out b² − 4ac slowly. Watch the sign of 4ac when a or c is negative.' },
    { id: 'neg-b-dropped', label: 'Used b instead of −b in the quadratic formula', skill: 'quad-formula-rational', errorType: 'computational',
      question: 'The formula starts with −b. If b is a number, what is the opposite of that number?',
      nudge: 'In {n}, check the first number on top. It should be the opposite of b.' },
    { id: 'formula-denominator', label: 'Divided by 2 instead of 2a in the quadratic formula', skill: 'quad-formula-rational', errorType: 'computational',
      question: 'In the formula, is the bottom 2, or 2 times a?',
      nudge: 'In {n}, look at the bottom of the fraction. It should be 2 times a, and a is not 1 here.' },
    { id: 'complete-square-unbalanced', label: 'Added the number to only one side when completing the square', skill: 'quad-complete-square', errorType: 'conceptual',
      question: 'You added a number to make a perfect square. Did you add it to both sides?',
      nudge: 'In {n}, add the same number to the other side too.' },
    { id: 'word-setup', label: 'Equation doesn’t match the story', skill: 'lin-create-equation', errorType: 'conceptual',
      question: 'Read the story again. Which numbers go together, and what does it ask you to find?',
      nudge: 'In {n}, check each number from the story. Is it added, multiplied, or put in for the letter?' },
    { id: 'rate-start-swap', label: 'Mixed up the starting amount and the amount that changes', skill: 'lin-create-equation', errorType: 'conceptual',
      question: 'Which number goes with the letter, and which number stands alone?',
      nudge: 'In {n}, check which number goes with the letter that changes. Does the other number change the total again and again?' },
    { id: 'add-vs-multiply', label: 'Added the change when it should be multiplied, or the reverse', skill: 'exp-linear-or-exp-table', errorType: 'conceptual',
      question: 'Is the change added or multiplied each time?',
      nudge: 'In {n}, the same amount each time means add. Doubling or a percent each time means multiply.' },
    { id: 'setup-wrong-operation', label: 'Used an operation that doesn’t match the words', skill: 'lin-create-equation', errorType: 'conceptual',
      question: 'Does the story make the amount go up or go down?',
      nudge: 'In {n}, check the sign before the amount that changes.' },
    { id: 'growth-factor-rate', label: 'Used the percent rate instead of the growth factor', skill: 'found-percent-change', errorType: 'conceptual',
      question: 'If something grows by 10% each time, what do you multiply by?',
      nudge: 'In {n}, growing by r means multiplying by 1 + r. Shrinking by r means multiplying by 1 − r.' },
    { id: 'inequality-words', label: 'Mixed up “at least” and “at most”', skill: 'lin-ineq-create', errorType: 'conceptual',
      question: 'Can “at least” mean more, less, or the same amount?',
      nudge: 'In {n}, “at least” means ≥ and “at most” means ≤. Check the symbol.' },
    // small steps, part 1: the starter list's gaps (a change to one side only, the order of operations, the letter
    // dropped) and two fraction slips the number-only problems can now name
    { id: 'one-side-only', label: 'Changed one side only', skill: 'found-one-step-equation', errorType: 'conceptual',
      question: 'You changed one side between {p} and {n}. Did the other side get the same change?',
      nudge: 'In {n}, change both sides the same way. Add, subtract, multiply or divide on both sides.' },
    { id: 'order-of-operations', label: 'Order of operations slip', skill: 'found-order-of-operations', errorType: 'conceptual',
      question: 'Which operation comes first in {p}? Think parentheses, then powers, then multiplying and dividing, then adding and subtracting.',
      nudge: 'In {n}, do parentheses first, then powers. Then multiply or divide, then add or subtract.' },
    { id: 'dropped-variable', label: 'Dropped the letter', skill: 'found-combine-like-terms', errorType: 'computational',
      question: 'The terms in {p} have a letter with them. Where did the letter go in {n}?',
      nudge: 'In {n}, putting letter terms together keeps the letter. 5x − 3x is 2x, not 2.' },
    { id: 'add-across-fractions', label: 'Added the tops and the bottoms', skill: 'found-fraction-add-sub', errorType: 'conceptual',
      question: 'Can you add two fractions when their bottoms are different? What has to match first?',
      nudge: 'In {n}, give both fractions the same bottom first. Then add only the tops.' },
    { id: 'fraction-divide-flip', label: 'Divided fractions without flipping the second one', skill: 'found-fraction-mult-div', errorType: 'conceptual',
      question: 'Dividing by a fraction is the same as multiplying by what?',
      nudge: 'In {n}, flip the second fraction upside down, then multiply.' },
    // Algebra 1 plan, item 1: a term taken away inside one side, as if undoing it, instead of putting the like terms
    // together (3x + 5x + 4 = 20 as 2x + 4 = 20); the engine's tag inverse-inside-side. Home skill lin-combine-first, so
    // the stumble, the warm-up and the level-3 example land on combining first.
    { id: 'inverse-inside-side', label: 'Took a term away inside one side instead of combining', skill: 'lin-combine-first', errorType: 'conceptual',
      question: 'Are the two x-terms on the same side of the equals sign? If they are, putting them together only rewrites that side.',
      nudge: 'In {n}, one side lost a term; the other did not. Put the like terms on that side together instead.' },
    // Step Q3 (help-1): the plain numbers of one side put together to another total, the letter terms right and the
    // other side as it was (4x − 4 − 2x − 6 = 0 as 2x − 2 = 0). An equation's slip in combining: its home is combining
    // first. The words point at the numbers and their signs and never say the total.
    { id: 'combine-numbers', label: 'Got a different total for the plain numbers on one side', skill: 'lin-combine-first', errorType: 'computational',
      question: 'Find the numbers with no letter on one side of {p}. What do they add up to, each with its sign?',
      nudge: 'In {n}, one side’s plain numbers have a new total. Add the plain numbers of {p} again, each with its sign.' },
    // slope from two points (A3, plan item 7): (y2 − y1)/(x2 − x1) worked upside down, or the change in y left alone.
    // Kept ahead of 'other', which stays the last entry (mistakeById falls back to it).
    { id: 'slope-flipped', label: 'Put the change in x over the change in y', skill: 'linf-slope-points', errorType: 'conceptual',
      question: 'For slope, which goes on top: change in x, or in y?',
      nudge: 'In {n}, the change in x is on top. Slope is how much y changes for each step in x.' },
    { id: 'rate-ignores-x-step', label: 'Used the change in y without dividing by the change in x', skill: 'linf-slope-points', errorType: 'conceptual',
      question: 'Look at how far x moved between the two points. Is it 1 step, or more than 1?',
      nudge: 'In {n}, x moved more than 1 step. How much does y change for each single step?' },
    // plan item 8 (A4): x = 0 written when the x terms canceled in an equation every number solves
    { id: 'variable-canceled-to-zero', label: 'Wrote x = 0 when the x terms canceled', skill: 'lin-special-cases', errorType: 'conceptual',
      question: 'The x-terms canceled, and what is left is true with no x. What does that tell you about which numbers work?',
      nudge: 'Try two different numbers for the letter in the problem. If both work, 0 in {n} is not the only answer.' },
    // Part 3, extension 2 (expressions from words): "8 less than three times a number" written 8 − 3n, or "7 subtracted
    // from a number" written 7 − n; the engine's tag less-than-order. Kept ahead of 'other', which stays the last entry.
    { id: 'less-than-order', label: 'Wrote a “less than” subtraction in reverse order', skill: 'found-write-expression', errorType: 'conceptual',
      question: 'With “less than” or “subtracted from”, the first number is taken away. Which number is taken away in {n}?',
      nudge: '“5 less than a number” means the number, then take 5 away. Check the order in {n}.' },
    // rounding (extension 8, Part 3 item 9): a rounded last line off by about one in the last place or rounded to
    // another place (the engine's reason 'rounding', tag rounding-place), or a decimal rounded on a line before the end
    // (tag rounded-early). Home skill num-accuracy.
    { id: 'rounding-precision', label: 'Rounded too early or to another place', skill: 'num-accuracy', errorType: 'rounding',
      question: 'Which place does the problem ask you to round to? Look at the digit just to the right of that place.',
      nudge: 'In {n}, keep every digit until the last line. Then round once, to the place the problem asks for.' },
    // an answer rounded on a problem that doesn't ask to round (x = 0.33 for 1/3; the engine's tag exact-needed). Home
    // skill num-accuracy.
    { id: 'exact-needed', label: 'Rounded when the exact answer was needed', skill: 'num-accuracy', errorType: 'rounding',
      question: 'The problem didn’t ask you to round. Can you write the exact value, as a fraction or a root?',
      nudge: 'In {n}, keep the exact value. Write a fraction or a square root, not a rounded decimal.' },
    // vertex form (Part 3, extension 10): the vertex of a(x − h)² + k read as (−h, k), and b (or b²) used where half
    // of b belongs when completing the square (the engine's tags vertex-sign and complete-square-half)
    { id: 'vertex-sign', label: 'Read the vertex with the sign of h flipped', skill: 'quad-vertex-form-read', errorType: 'computational',
      question: 'What value of x makes the parentheses equal zero?',
      nudge: 'In {n}, check the sign of each number in the point. Compare it with the function in {p}.' },
    { id: 'complete-square-half', label: 'Used b instead of half of b when completing the square', skill: 'quad-vertex-form-convert', errorType: 'conceptual',
      question: 'To complete the square, add the square of half of b. What is half of the number in front of x?',
      nudge: 'In {n}, look at the number in the parentheses. It should be half of the number in front of x.' },
    // half of b used rightly, but the number taken away after completing the square is h instead of h², or h²
    // instead of a·h² when a number is in front (the engine's tag complete-square-take-away)
    { id: 'complete-square-take-away', label: 'Took away a different amount than was added when completing the square', skill: 'quad-vertex-form-convert', errorType: 'computational',
      question: 'You added a number inside the parentheses to make a perfect square. How much did that really add to the function?',
      nudge: 'In {n}, check the number you took away. It should undo exactly what you added inside the parentheses.' },
    // function notation (Algebra 1 plan, Part 3, item 12): g(x) = f(x + 2) written as f(x − 2), or "right 2" for it
    { id: 'shift-direction', label: 'Shifted the graph the opposite way for f(x + k)', skill: 'func-transform-horizontal', errorType: 'conceptual',
      question: 'For f(x + k), which x makes x + k equal 0? Is that x to the left or to the right of 0?',
      nudge: 'In {n}, check the sign that goes with k. Put x + k in for x as written, then look again.' },
    // data lists (Part 4, item 13; extension 13): the engine's tags for a statistic that does not fit the data (src/engine.js
    // dlSlips): the middle of the unsorted list, the mean for the median (or back), quartiles with the median in both
    // halves, the range for the IQR, the other standard deviation, the count of the mode for the mode, a value on an
    // interval's edge, a flipped direction (or sign of r), and a strong negative r read as weak
    { id: 'median-unsorted', label: 'Took the middle number without putting the data in order first', skill: 'stat-mean-median', errorType: 'conceptual',
      question: 'Is the list in order from least to greatest? The median is the middle of the ordered list.',
      nudge: 'Write the values from least to greatest before {n}. Then find the middle one.' },
    { id: 'mean-median-mixup', label: 'Mixed up the mean and the median', skill: 'stat-mean-median', errorType: 'conceptual',
      question: 'Does it ask for the middle value, or the total shared equally?',
      nudge: 'In {n}, check the word. Median is the middle, and mean is the total over the count.' },
    { id: 'quartile-include-median', label: 'Counted the median in both halves when finding Q1 and Q3', skill: 'stat-five-number-iqr', errorType: 'computational',
      question: 'The list has an odd number of values. Is the middle value in either half?',
      nudge: 'In {n}, leave the median out of both halves. Then find the middle of each half.' },
    { id: 'iqr-vs-range', label: 'Found the range instead of the IQR', skill: 'stat-five-number-iqr', errorType: 'conceptual',
      question: 'The IQR uses the quartiles, not the smallest and largest values. Which two numbers does it subtract?',
      nudge: 'In {n}, use Q3 − Q1, not the largest minus the smallest.' },
    { id: 'population-sd', label: 'Mixed up the sample and the population standard deviation', skill: 'stat-std-dev', errorType: 'conceptual',
      question: 'Does the problem ask for the sample or the population standard deviation? The sample one divides by one less than the count.',
      nudge: 'In {n}, check what you divided by. Use s for a sample, σ for a population.' },
    { id: 'association-sign', label: 'Mixed up a positive and a negative association', skill: 'stat-scatter-association', errorType: 'conceptual',
      question: 'As x gets bigger, do the y values go up or down?',
      nudge: 'In {n}, look at the points from left to right. Going up means positive, and going down means negative.' },
    { id: 'r-sign-strength', label: 'Read a negative r as a weak correlation', skill: 'stat-correlation-r', errorType: 'conceptual',
      question: 'Strength depends on how close r is to 1 or to −1. How close is this r to −1?',
      nudge: 'In {n}, look at the size of r without its sign. Close to 1 means strong, and close to 0 means weak.' },
    { id: 'freq-vs-value', label: 'Mixed up a data value with how many times it appears', skill: 'stat-dot-plot-histogram', errorType: 'conceptual',
      question: 'The mode is a data value, not a count. Which value shows up most often?',
      nudge: 'In {n}, give the value with the tallest stack of dots. Do not give how many dots it has.' },
    { id: 'histogram-bin-edge', label: 'Counted a value on the edge of an interval in the interval next to it', skill: 'stat-dot-plot-histogram', errorType: 'graphing',
      question: 'Which values sit right on the edge of the interval? Which interval does each one belong to?',
      nudge: 'In {n}, check each value at the ends of the interval. Count it in the interval whose numbers include it.' },
    // slips the engine already tagged with no catalog entry (November 2026 review): sequences, exponential functions
    // from points or a table, a graph change on the other axis, the strength of an association
    { id: 'sequence-n-off-by-one', label: 'Used n where the formula needs n − 1', skill: 'seq-geom-write', errorType: 'conceptual',
      question: 'Put n = 1 into your formula in {n}. Do you get the first term?',
      nudge: 'In {n}, the first term has no ratio multiplied in yet. So the exponent should be 0 when n = 1.' },
    { id: 'exp-division-reversed', label: 'Used the ratio upside down', skill: 'exp-write-points', errorType: 'conceptual',
      question: 'Divide one value by the value just before it. Do you get the number you used in {n}?',
      nudge: 'In {n}, divide a value by the one just before it. Not the other way around.' },
    { id: 'exp-ratio-not-root', label: 'Used the change over two or more steps as the change for one step', skill: 'exp-write-points', errorType: 'conceptual',
      question: 'How many steps of x are between the points in {n}? What do you multiply by for each step?',
      nudge: 'In {n}, the points are more than one step apart. Find the number that, used once per step, gives the whole change.' },
    { id: 'exp-start-not-at-zero', label: 'Used a starting value that is not at x = 0', skill: 'exp-write-points', errorType: 'conceptual',
      question: 'What is y when x = 0? Is that the number in front in {n}?',
      nudge: 'In {n}, the front number is the value at x = 0. Work back from the first point to x = 0.' },
    { id: 'shift-axis-swap', label: 'Mixed up a change left and right with a change up and down', skill: 'func-transform-horizontal', errorType: 'conceptual',
      question: 'In {n}, is the change inside f( ), or outside?',
      nudge: 'In {n}, inside f( ) the graph changes left and right. Outside, it changes up and down.' },
    { id: 'association-strength', label: 'Mixed up how strong the association is', skill: 'stat-scatter-association', errorType: 'conceptual',
      question: 'How close do the points come to a straight line?',
      nudge: 'In {n}, points close to a line show a strong association. Points spread far from a line show a weak one.' },
    // written explanations (Algebra 1 plan, Part 4, item 14; extension 9): a meaning question answered by choosing one
    // option; each option that is not the key carries the slip it stands for (the engine's tag is that id)
    { id: 'input-output-swap', label: 'Mixed up the input (x) and the output (y or f(x))', skill: 'func-domain-range', errorType: 'conceptual',
      question: 'Which values go in, and which values come out?',
      nudge: 'In {n}, check which values go in and which come out. The input goes in, and the output comes back out.' },
    { id: 'non-viable-answer', label: 'Gave an answer that can’t happen in the story', skill: 'func-domain-context', errorType: 'conceptual',
      question: 'Could that value really happen in the story?',
      nudge: 'In {n}, think about what the numbers stand for. A time can’t be negative, and you can’t buy half a ticket.' },
    { id: 'intercept-axis-swap', label: 'Mixed up the x-intercept and the y-intercept', skill: 'func-intercepts-sign', errorType: 'conceptual',
      question: 'At an x-intercept, what is the y-value? At the y-intercept, what is the x-value?',
      nudge: 'In {n}, check which axis the point is on. At the y-intercept x is 0; at an x-intercept y is 0.' },
    { id: 'mixed-measures', label: 'Compared a center of one group with a different kind of measure for the other', skill: 'stat-compare-distributions', errorType: 'conceptual',
      question: 'Which numbers tell the middle, and which tell the spread?',
      nudge: 'In {n}, compare center with center, and spread with spread. Look again at which numbers go together.' },
    { id: 'center-only', label: 'Compared only the centers and left out the spread', skill: 'stat-compare-distributions', errorType: 'conceptual',
      question: 'What does the question ask you to compare besides the middle?',
      nudge: 'In {n}, does it talk about the middle and the spread? One of them is not enough here.' },
    { id: 'correlation-as-cause', label: 'Said one thing causes the other just because they are linked', skill: 'stat-correlation-causation', errorType: 'conceptual',
      question: 'Could something else make both of these go up together?',
      nudge: 'In {n}, think what else could make both change together. Then read each choice again.' },
    { id: 'early-values-only', label: 'Decided which grows faster from only the first few values', skill: 'exp-compare-growth', errorType: 'conceptual',
      question: 'What happens to each one past the first few values?',
      nudge: 'In {n}, look at bigger inputs too. Which one is ahead when the inputs get large?' },
    // graphs (extension 6, Part 4): a point with x and y swapped, a boundary line of the other kind, the other side
    // shaded, the two intercepts mixed up, an interval written with y-values, inputs and outputs mixed up, and a compare
    // answer that follows another feature
    { id: 'coordinates-swapped', label: 'Swapped x and y in a point', skill: 'found-plot-points', errorType: 'graphing',
      question: 'In a point (x, y), which number moves you left or right? Which moves you up or down?',
      nudge: 'In {n}, which number did you write first in the point? Does it tell you how far left or right?' },
    { id: 'boundary-dashed-solid', label: 'Used a dashed line for ≤ or ≥, or a solid line for < or >', skill: 'sys-ineq-graph', errorType: 'graphing',
      question: 'Are the points on the boundary line solutions? Which sign tells you that?',
      nudge: 'In {n}, look at the inequality sign. With < or > the line is dashed, and with ≤ or ≥ it is solid.' },
    { id: 'shaded-wrong-side', label: 'Shaded the other side of the boundary', skill: 'sys-ineq-graph', errorType: 'graphing',
      question: 'Pick a test point, like (0, 0). Does it make the inequality true?',
      nudge: 'In {n}, put a test point into the inequality. If it makes it true, shade the side with that point.' },
    { id: 'interval-uses-y', label: 'Wrote an interval with y-values instead of x-values', skill: 'func-increase-decrease', errorType: 'conceptual',
      question: 'Where a graph goes up or down is a set of x-values. Which x-value is at the turn?',
      nudge: 'In {n}, use the turning point’s x-value, not its y-value.' },
    { id: 'compare-wrong-feature', label: 'Compared a different feature than the one asked about', skill: 'func-compare', errorType: 'conceptual',
      question: 'Which feature does the question ask you to compare?',
      nudge: 'Find that one feature for each function, side by side. Then compare just those two numbers.' },
    { id: 'other', label: 'Other or unclear', errorType: 'computational',
      question: 'Compare {n} with {p}. What changed, and was that change allowed?',
      nudge: 'Redo the step from {p} to {n} slowly. Which part comes out different?' }
  ];

  // Engine tags -> catalog ids (first match wins, in tag order: the engine puts a rule it rebuilt the line with,
  // like distribute-negative or minus-dropped, and the like-terms clues, like combine-sign or like-terms-exponent,
  // ahead of the shape tags, so they win over sign and exponent)
  var tagToMistake = {
    'distribute-partial': 'distribute-partial',
    'distribute-negative': 'distribute-negative',
    'minus-dropped': 'distribute-negative',
    'move-term-sign': 'move-term-sign',
    'divide-one-term': 'divide-one-term',
    'inverse-operation': 'inverse-operation',
    'dropped-negative': 'sign-slip',
    'inequality-flip': 'inequality-flip',
    'endpoint': 'inequality-endpoint',
    'missing-middle-term': 'square-binomial',
    'combined-unlike': 'combine-unlike',
    'factoring': 'factoring',
    'called-prime': 'called-prime',
    'lost-solution': 'lost-solution',
    'extra-solution': 'extra-solution',
    'changed-symbol': 'changed-symbol',
    'changed-type': 'changed-type',
    'fraction-clearing': 'fraction-clearing',
    'exponent': 'exponent-rules',
    'like-terms-exponent': 'like-terms-exponent',
    'power-skipped-coefficient': 'power-skipped-coefficient',
    'zero-power-is-zero': 'zero-power-is-zero',
    'subtract-order': 'setup-reversed-order',
    'forgot-coefficient': 'inverse-operation',
    'sign': 'sign-slip',
    'combine-sign': 'sign-slip',
    'combine-added': 'sign-slip',
    'coefficient-sign': 'sign-slip',
    'substituted-same-equation': 'substituted-same-equation',
    'misaligned-terms': 'elimination-alignment',
    'special-mixup': 'special-case-mixup',
    'negative-square': 'negative-square',
    'discriminant-sign': 'discriminant-sign',
    'formula-partial-division': 'divide-one-term',
    'neg-b-dropped': 'neg-b-dropped',
    'formula-denominator': 'formula-denominator',
    'complete-square-unbalanced': 'complete-square-unbalanced',
    'forgot-plus-minus': 'forgot-plus-minus',
    'rate-start-swap': 'rate-start-swap',
    'add-vs-multiply': 'add-vs-multiply',
    'setup-wrong-operation': 'setup-wrong-operation',
    'growth-factor-rate': 'growth-factor-rate',
    'inequality-words': 'inequality-words',
    'one-side-only': 'one-side-only',
    'order-of-operations': 'order-of-operations',
    'dropped-variable': 'dropped-variable',
    'added-across': 'add-across-fractions',
    'no-reciprocal': 'fraction-divide-flip',
    'inverse-inside-side': 'inverse-inside-side',
    'combine-numbers': 'combine-numbers',
    'slope-flipped': 'slope-flipped',
    'rate-ignores-x-step': 'rate-ignores-x-step',
    'variable-canceled-to-zero': 'variable-canceled-to-zero',
    'less-than-order': 'less-than-order',
    'rounding-place': 'rounding-precision',
    'rounded-early': 'rounding-precision',
    'exact-needed': 'exact-needed',
    'vertex-sign': 'vertex-sign',
    'complete-square-half': 'complete-square-half',
    'complete-square-take-away': 'complete-square-take-away',
    'shift-direction': 'shift-direction',
    // data lists (Part 4, item 13)
    'median-unsorted': 'median-unsorted',
    'mean-median-mixup': 'mean-median-mixup',
    'quartile-include-median': 'quartile-include-median',
    'iqr-vs-range': 'iqr-vs-range',
    'population-sd': 'population-sd',
    'association-sign': 'association-sign',
    'r-sign-strength': 'r-sign-strength',
    'freq-vs-value': 'freq-vs-value',
    'histogram-bin-edge': 'histogram-bin-edge',
    'n-not-n-minus-1': 'sequence-n-off-by-one',
    'division-reversed': 'exp-division-reversed',
    // the division done in the other order on an equation (x = 2/8 for 2x = 8; Simplify review K06): a last resort
    'division-flipped': 'divided-other-order',
    // a coefficient raised with its base (2·3² as 6², Simplify review K06): a last resort, the order of operations
    'coefficient-raised': 'order-of-operations',
    'ratio-not-root': 'exp-ratio-not-root',
    'start-not-at-zero': 'exp-start-not-at-zero',
    'shift-axis-swap': 'shift-axis-swap',
    'association-strength': 'association-strength',
    // written explanations (Part 4, item 14; extension 9): the tag of the option picked
    'input-output-swap': 'input-output-swap',
    'non-viable-answer': 'non-viable-answer',
    'intercept-axis-swap': 'intercept-axis-swap',
    'mixed-measures': 'mixed-measures',
    'center-only': 'center-only',
    'correlation-as-cause': 'correlation-as-cause',
    'early-values-only': 'early-values-only',
    // graphs (extension 6, Part 4); y-arithmetic: a point with the right x and a y the rule does not give
    'coordinates-swapped': 'coordinates-swapped', 'boundary-dashed-solid': 'boundary-dashed-solid', 'shaded-wrong-side': 'shaded-wrong-side',
    'interval-uses-y': 'interval-uses-y',
    'compare-wrong-feature': 'compare-wrong-feature', 'y-arithmetic': 'arithmetic'
  };

  // Specific word-problem, quadratic-formula and completing-the-square tags win over the general tags.
  var FIRST = ['rate-start-swap', 'add-vs-multiply', 'growth-factor-rate', 'setup-wrong-operation', 'inequality-words', 'negative-square', 'discriminant-sign', 'formula-partial-division', 'neg-b-dropped', 'formula-denominator', 'complete-square-unbalanced', 'forgot-plus-minus'];

  // Tags named only when no other tag names the line (Simplify review K06): they fill "other", never take a name.
  var LAST = ['division-flipped', 'coefficient-raised'];

  function mistakeById(id) {
    for (var i = 0; i < mistakes.length; i++) if (mistakes[i].id === id) return mistakes[i];
    return mistakes[mistakes.length - 1];
  }

  // Choose the catalog entry for the first wrong line of a check result.
  function pickMistake(result) {
    if (!result || !result.ok || result.firstWrong < 0) return null;
    var line = result.lines[result.firstWrong];
    var tags = (line.diag && line.diag.tags) || [];
    var P = result.problem;
    // x = 0 after the x terms canceled (plan item 8) wins over extra-solution, move-term-sign and one-side-only, which
    // fit the line only by chance: 0 does work, and so does every other number
    if (tags.indexOf('variable-canceled-to-zero') >= 0) return 'variable-canceled-to-zero';
    // a false number line that came from dropping the letter (5x − 3x + 1 = 7 written as 3 = 7) names that slip
    if (tags.indexOf('dropped-variable') >= 0) return 'dropped-variable';
    // a term taken away inside one side (Algebra 1 plan, item 1): ahead of move-term-sign, one-side-only and
    // forgot-coefficient, which can rebuild the same line, and ahead of the false number line it can lead to
    // (4x + 4x + 2 = 18 as 2 = 18)
    if (tags.indexOf('inverse-inside-side') >= 0) return 'inverse-inside-side';
    // expressions from words (Part 3, extension 2): a "less than" subtraction written in the order it is said
    if (tags.indexOf('less-than-order') >= 0) return 'less-than-order';
    // rounding (extension 8): a rounded answer off in the last place, or a decimal rounded before the end
    if (tags.indexOf('rounding-place') >= 0 || tags.indexOf('rounded-early') >= 0) return 'rounding-precision';
    if (tags.indexOf('exact-needed') >= 0) return 'exact-needed';
    if (line.reason === 'false-arithmetic') return 'arithmetic';
    // "prime" for something that factors: there are no factors to multiply back, so not 'factoring'
    if (tags.indexOf('called-prime') >= 0) return 'called-prime';
    // the expression set equal to 0 and solved (Factor x² − x − 12 as (x − 4)(x + 3) = 0, or x = 4 or x = −3): the
    // factors may be right, so the slip is turning the expression into an equation, not the factoring
    if (P.verb === 'factor' && (line.reason === 'changed-type' || tags.indexOf('changed-type') >= 0)) return 'changed-type';
    if (P.verb === 'factor' && tags.indexOf('distribute-partial') < 0 && tags.indexOf('distribute-negative') < 0) return 'factoring';
    for (var j = 0; j < FIRST.length; j++) if (tags.indexOf(FIRST[j]) >= 0) return tagToMistake[FIRST[j]];
    // a story's line keeps two real tags ahead of the setup fallback (Simplify review K02, C9): the slope flipped
    // (change in x over change in y), and = written for "at least / at most" when the story's own relation is ≤ or ≥
    if (line.reason === 'model-mismatch') {
      if (tags.indexOf('slope-flipped') >= 0) return tagToMistake['slope-flipped'];
      if (tags.indexOf('changed-symbol') >= 0 && /<=|>=|\u2264|\u2265/.test(String(P.normalized || ''))) return 'inequality-words';
      return 'word-setup';
    }
    // vertex form (Part 3, extension 10): a point read with h's sign flipped, and b used where half of b belongs; a
    // sign slip there is a sign slip, not factors solved with the sign flipped (there are no factors)
    if (tags.indexOf('vertex-sign') >= 0) return 'vertex-sign';
    if (tags.indexOf('complete-square-half') >= 0) return 'complete-square-half';
    if (tags.indexOf('complete-square-take-away') >= 0) return 'complete-square-take-away';
    if ((P.kind === 'vertex-form' || P.kind === 'vertex-point') && tags.indexOf('sign') >= 0) return 'sign-slip';
    // factors solved with the wrong sign; a letter in an exponent (2^x = 8) means there are no factors
    if (P.topic === 'quadratic' && !P.nonPoly && tags.indexOf('sign') >= 0 && tags.indexOf('factoring') < 0) return 'zero-product';
    for (var i = 0; i < tags.length; i++) if (tagToMistake[tags[i]] && LAST.indexOf(tags[i]) < 0) return tagToMistake[tags[i]];
    for (var jl = 0; jl < LAST.length; jl++) if (tags.indexOf(LAST[jl]) >= 0) return tagToMistake[LAST[jl]];
    // a data list (Part 4, item 13): a number that does not fit the data with no named slip is a slip in the arithmetic;
    // an association in words that does not fit stays unnamed
    if (P.kind === 'data') return line.reason === 'data-assoc' ? 'other' : 'arithmetic';
    // a number-only problem (2 + 3 · 4, −7 + 3): a line with no named slip is a slip in the arithmetic
    if (P.numeric) return 'arithmetic';
    return 'other';
  }

  // The one skill a mistake type belongs to (its home: the skill to mark "working on it" and to warm up on). Every
  // catalog entry has one; scripts/check-skills.js checks the skill exists and lists the mistake.
  function skillOfMistake(id) { var m = mistakeById(id); return m && m.skill ? m.skill : null; }

  // K12 (Simplify review): hint 2 on a letter Simplify problem is the try-value sentence and ONE sentence of the nudge,
  // its action. That sentence must make sense alone: never one that leans on the sentence it follows ("Or …", "Then
  // …", "Count them all …", "Calcula otra vez su signo …"). nudgeLeans(s) says whether a sentence leans;
  // nudgeAction(text) gives the nudge's last sentence that does not lean (its action), else its first sentence.
  var LEAN_START = /^[¿¡"“«(\s]*(?:or|then|so|also|not|it|its|they|them|this|that|these|those|which ones|which part|is it|if it|if both|does it|did you undo it|does the other|was every one|was each one|outside|o|luego|después|así|por eso|no al revés|tienen|debe|si la|si ambos|cuáles lo|lo|también|el otro|afuera|uno solo|se dividió cada uno|se multiplicó cada uno|se suma)(?=[\s,;:.?!]|$)/i;
  var LEAN_ANY = /(?:^|[\s,;:])(?:that part|them|out its|esa parte|cuéntalas|otra vez su)(?=[\s,;:.?!]|$)/i;
  function nudgeSentences(text) {
    var t0 = String(text || ''), re = /[.?!]\s+(?=[A-ZÁÉÍÓÚÑ¿¡“«"({0-9])/g, m, at = 0, out = [];
    while ((m = re.exec(t0))) { out.push(t0.slice(at, m.index + 1)); at = m.index + m[0].length; }
    out.push(t0.slice(at));
    return out.filter(function (x) { return /\S/.test(x); });
  }
  function nudgeLeans(sentence) { var s = String(sentence || ''); return LEAN_START.test(s) || LEAN_ANY.test(s); }
  function nudgeAction(text) {
    var ss = nudgeSentences(text);
    for (var i = ss.length - 1; i >= 0; i--) if (!nudgeLeans(ss[i])) return ss[i];
    return ss[0] || '';
  }

  // ---- Skills for a typed problem (Step 10) ----
  // skillsFor(text, StepCheck, opts) reads the problem's shape and gives skill ids from data/skills.json, main skill
  // first, like a practice problem's skills. [] means "not sure". It only reads the problem: check() never uses it.
  // opts.prereqs (id -> direct prerequisites) drops a later skill that is already under an earlier one.
  // Quadratics that factor over the integers list factoring first (then the formula when a is not 1 or -1); ones
  // that don't factor list the formula only. "by completing the square" always means completing the square.
  function node0(n) { while (n && n.type === 'ParenthesisNode') n = n.content; return n; }
  function isOp(n, op) { n = node0(n); return !!n && n.type === 'OperatorNode' && n.op === op && n.args.length === 2; }
  function isNeg(n) { n = node0(n); return !!n && n.type === 'OperatorNode' && n.fn === 'unaryMinus'; }
  function anyNode(n, test) {
    if (!n) return false;
    if (test(n)) return true;
    if (n.content && anyNode(n.content, test)) return true;
    for (var i = 0; n.args && i < n.args.length; i++) if (anyNode(n.args[i], test)) return true;
    return false;
  }
  function hasX(n) { return anyNode(n, function (m) { return m.type === 'SymbolNode'; }); }
  // A sum in parentheses: (x + 3), (4x - 6)
  function isGroup(n) { return !!n && n.type === 'ParenthesisNode' && (isOp(n.content, '+') || isOp(n.content, '-')); }
  function hasGroup(n) { return anyNode(n, isGroup); }
  function hasFraction(n) {
    return anyNode(n, function (m) {
      return (m.type === 'OperatorNode' && m.op === '/') || (m.type === 'ConstantNode' && typeof m.value === 'number' && m.value % 1 !== 0);
    });
  }
  // The terms of a sum as written, with their signs: a - (b + c) -> [{sign: 1, n: a}, {sign: -1, n: (b + c)}]
  function termsOf(n, sign, out) {
    out = out || [];
    sign = sign || 1;
    var m = n.type === 'ParenthesisNode' && out.length === 0 && sign === 1 && !isGroup(n) ? node0(n) : n;
    var sum = m.type === 'OperatorNode' && m.args && m.args.length === 2;
    if (sum && m.op === '+') { termsOf(m.args[0], sign, out); termsOf(m.args[1], sign, out); }
    else if (sum && m.op === '-') { termsOf(m.args[0], sign, out); termsOf(m.args[1], -sign, out); }
    else out.push({ sign: sign, n: m });
    return out;
  }
  // A number, x, or a product, power or negative of those: 3, -2x, 4x^3, (x)
  function isMono(n) {
    n = node0(n);
    if (!n) return false;
    if (n.type === 'ConstantNode' || n.type === 'SymbolNode') return true;
    if (isNeg(n)) return isMono(n.args[0]);
    if (isOp(n, '*') || isOp(n, '^')) return isMono(n.args[0]) && isMono(n.args[1]);
    return false;
  }
  // A product that has a group as a factor; gives the other factor (null for a lone group)
  function groupFactor(n) {
    if (isGroup(n)) return { other: null, group: n };
    if (isOp(n, '*') && !isGroup(n.args[0]) && isGroup(n.args[1])) return { other: n.args[0], group: n.args[1] };
    if (isOp(n, '*') && isGroup(n.args[0]) && !isGroup(n.args[1])) return { other: n.args[1], group: n.args[0] };
    return null;
  }
  function evalX(compiled, x, name) { var scope = {}; scope[name || 'x'] = x; try { var v = compiled.evaluate(scope); return typeof v === 'number' ? v : NaN; } catch (e) { return NaN; } }
  function near(a, b) { return Math.abs(a - b) < 1e-9; }
  // a, b, c of a quadratic f, as integers with no common factor beyond what is written; null if f is not degree <= 2
  function quadOf(f) {
    var v = [-2, -1, 0, 1, 2, 3].map(f);
    for (var i = 0; i < v.length; i++) if (!isFinite(v[i])) return null;
    var c = v[2], a = (v[3] + v[1]) / 2 - c, b = (v[3] - v[1]) / 2;
    if (!near(a * 4 + b * 2 + c, v[4]) || !near(a * 4 - b * 2 + c, v[0]) || !near(a * 9 + b * 3 + c, v[5])) return null;
    for (var k = 1; k <= 60; k++) {
      if (near(a * k, Math.round(a * k)) && near(b * k, Math.round(b * k)) && near(c * k, Math.round(c * k))) {
        return { a: Math.round(a * k), b: Math.round(b * k), c: Math.round(c * k), scaled: k > 1 };
      }
    }
    return null;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function isSquare(n) { var r = Math.round(Math.sqrt(n)); return n >= 0 && r * r === n; }

  function linearSkills(P, ch) {
    var L = ch.sides[0].node, R = ch.sides[1].node, out = [];
    var lx = hasX(L), rx = hasX(R), any = function (t) { return t(L) || t(R); };
    if (P.set && (P.set.all || P.set.none)) out.push('lin-special-cases');
    if (!any(hasGroup)) {
      var xs = lx ? L : R, num = lx ? R : L;
      var xt = termsOf(xs), lone = xt.length === 1 && xt[0].sign === 1;
      var bare = xt.length === 2 && node0(xt[0].n).type === 'SymbolNode' && !hasX(xt[1].n);
      if (lx !== rx && !hasX(num) && termsOf(num).length === 1 && (lone || bare)) return ['found-one-step-equation'];
    }
    if (any(hasFraction)) out.push('lin-fractions-decimals');
    if (any(hasGroup)) out.push('lin-distribute');
    if (lx && rx) out.push('lin-vars-both-sides');
    var crowded = [L, R].some(function (s) {
      var t = termsOf(s), nx = 0, nn = 0;
      t.forEach(function (u) { if (hasX(u.n)) nx++; else nn++; });
      return nx >= 2 || nn >= 2;
    });
    if (!out.length && crowded) out.push('lin-combine-first');
    if (!out.length) out.push('lin-two-step');
    return out;
  }

  function inequalitySkills(P, ch) {
    var sides = ch.sides, out = [];
    var all = function (t) { return sides.some(function (s) { return t(s.node); }); };
    if (ch.ops.length > 1 || P.stmt.parts.length > 1) out.push('lin-ineq-compound');
    else {
      var fl = sides[0].compiled, fr = sides[1].compiled;
      var v = P.variable, coef = (evalX(fl, 1, v) - evalX(fl, 0, v)) - (evalX(fr, 1, v) - evalX(fr, 0, v));
      out.push(coef < 0 ? 'lin-ineq-flip' : 'lin-ineq-two-step');
    }
    if (all(hasFraction)) out.push('lin-fractions-decimals');
    if (all(hasGroup)) out.push('lin-distribute');
    if (sides.length === 2 && hasX(sides[0].node) && hasX(sides[1].node)) out.push('lin-vars-both-sides');
    return out;
  }

  // A number-only problem (small steps, part 1): the skill is the arithmetic it asks for
  function numericSkills(P) {
    var n = P.normalized || '', ev = P.evaluate;
    if (ev) return ['found-evaluate-expression'];
    // the operations between numbers (a minus that starts a number isn't one)
    var ops = [], m, re = /[+*\/^-]/g;
    while ((m = re.exec(n))) { var before = n.slice(0, m.index).replace(/\s+$/, ''); if (before && !/[(+*\/^-]$/.test(before)) ops.push(m[0]); }
    if (!ops.length && !/sqrt/.test(n)) return [];   // one number: nothing to do
    var kinds = {};
    ops.forEach(function (o) { kinds[o] = true; });
    var count = Object.keys(kinds).length;
    // a fraction: a division that doesn't come out whole, or a decimal point
    var frac = /\d\.\d/.test(n), dm, dre = /(\d+)\s*\/\s*(\d+)/g;
    while ((dm = dre.exec(n))) if (Number(dm[1]) % Number(dm[2]) !== 0) frac = true;
    if (/sqrt/.test(n)) return ['found-perfect-square-roots'];
    if (kinds['^'] && ops.length === 1) return ['found-powers'];
    if (frac) return [(kinds['*'] || (kinds['/'] && ops.length > 1)) && !kinds['+'] && !kinds['-'] ? 'found-fraction-mult-div' : 'found-fraction-add-sub'];
    // parentheses that hold a group (not just a signed number or a fraction) mean the order of operations
    var grouped = /\(/.test(n.replace(/\(\s*-?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?\s*\)/g, '0'));
    if (count >= 2 || grouped || kinds['^']) return ['found-order-of-operations'];
    if (kinds['*'] || kinds['/']) return ['found-integer-mult-div'];
    return ['found-integer-add-sub'];
  }

  function simplifySkills(P) {
    if (P.numeric) return numericSkills(P);
    if (P.subtractFrom) return ['expr-add-sub-poly'];
    var n = node0(P.expr.node);
    var degree = (P.poly || []).length - 1;
    // One product, power or quotient
    if (isOp(n, '*') && isGroup(n.args[0]) && isGroup(n.args[1])) {
      var two = termsOf(n.args[0].content).length === 2 && termsOf(n.args[1].content).length === 2;
      return [two ? 'expr-binomial-product' : 'expr-poly-product'];
    }
    if (isOp(n, '^') && isGroup(n.args[0])) return [termsOf(n.args[0].content).length === 2 && node0(n.args[1]).value === 2 ? 'expr-square-binomial' : 'expr-poly-product'];
    if (isOp(n, '^') && isMono(n.args[0])) return ['expr-power-monomial'];
    if (isOp(n, '/') && isMono(n.args[0]) && isMono(n.args[1]) && hasX(n.args[1])) return ['expr-divide-monomials'];
    if (isOp(n, '*') && isMono(n) && n.args.every(hasX)) return ['expr-mult-monomials'];
    // A sum: the groups decide the main skill, other terms mean combining like terms after
    var found = [], loose = 0;
    termsOf(n).forEach(function (t) {
      var g = groupFactor(t.n), m = node0(t.n);
      if (!g && isNeg(m)) { g = groupFactor(m.args[0]); if (g) t = { sign: -t.sign, n: m.args[0] }; }
      if (!g) { loose++; return; }
      var inner = g.group.content, deep = anyNode(inner, function (u) { return isOp(u, '^'); });
      var negOther = g.other && (isNeg(g.other) || (node0(g.other).type === 'ConstantNode' && node0(g.other).value < 0));
      if (g.other && hasX(g.other)) found.push('expr-mono-times-poly');
      else if (t.sign < 0 || negOther) found.push(deep ? 'expr-add-sub-poly' : 'found-distribute-negative');
      else if (g.other) found.push('found-distribute');
      else loose++;
    });
    var order = ['expr-mono-times-poly', 'expr-add-sub-poly', 'found-distribute-negative', 'found-distribute'];
    var out = order.filter(function (id) { return found.indexOf(id) >= 0; });
    if (out.length) {
      if (loose || found.length > 1) out.push(degree >= 2 && out[0] !== 'expr-mono-times-poly' ? 'expr-poly-standard-form' : 'found-combine-like-terms');
      return out;
    }
    return [degree >= 2 ? 'expr-poly-standard-form' : 'found-combine-like-terms'];
  }

  function factorSkills(P, S) {
    var p = P.poly || [], d = p.length - 1, i;
    if (d < 1) return [];
    var even = d === 4 && p[1] === 0 && p[3] === 0;
    if (even) return ['expr-factor-structure'];
    var g = 0;
    for (i = 0; i < p.length; i++) g = gcd(g, p[i]);
    var low = 0;
    while (low < d && p[low] === 0) low++;
    if (g > 1 || low > 0 || p[d] < 0) {
      var rest = [];
      for (i = low; i < p.length; i++) rest.push(p[i] / g * (p[d] < 0 ? -1 : 1));
      var prime = rest.length < 3 || (S && S._internal && S._internal.isPrimeZ ? S._internal.isPrimeZ(rest) : true);
      return [prime ? 'expr-factor-gcf' : 'expr-factor-completely'];
    }
    if (d !== 2) return [];
    if (p[1] === 0 && p[2] > 0 && p[0] < 0 && isSquare(p[2]) && isSquare(-p[0])) return ['expr-factor-dos'];
    return [p[2] === 1 ? 'expr-factor-trinomial' : 'quad-factor-a-not-1'];
  }

  function quadraticSkills(P, ch, text) {
    if (/complet/i.test(text)) return ['quad-complete-square'];
    if (P.nonPoly) return ['exp-solve-table-graph'];
    if (P.stmt.parts.length !== 1 || ch.sides.length !== 2 || ch.ops[0] !== '=' || (ch.dens && ch.dens.length)) return [];
    var L = node0(ch.sides[0].node), R = node0(ch.sides[1].node);
    var zero = function (m) { return node0(m).type === 'ConstantNode' && node0(m).value === 0; };
    if (zero(R) && isOp(L, '*') && isGroup(L.args[0]) && isGroup(L.args[1])) return ['quad-zero-product'];
    if (!hasX(R) && isOp(L, '^') && isGroup(L.args[0])) return ['quad-sqrt-binomial'];
    var fl = ch.sides[0].compiled, fr = ch.sides[1].compiled;
    var q = quadOf(function (x) { return evalX(fl, x, P.variable) - evalX(fr, x, P.variable); });
    if (!q || q.a === 0) return [];
    if (q.b === 0) return ['quad-sqrt-solve'];
    var disc = q.b * q.b - 4 * q.a * q.c;
    if (disc < 0) return [];
    if (!isSquare(disc)) return ['quad-formula-irrational'];
    if (!zero(R) && !zero(L)) return ['quad-factor-rearrange'];
    var g = gcd(gcd(q.a, q.b), q.c);
    if (g > 1 || q.c === 0) return ['quad-factor-gcf'];
    if (Math.abs(q.a) === 1) return ['quad-factor-solve'];
    return ['quad-factor-a-not-1', 'quad-formula-rational'];
  }

  // The engine reads linear systems only ("system-nonlinear" otherwise)
  function systemSkills(P) {
    if (P.sys && (P.sys.type === 'none' || P.sys.type === 'many')) return ['sys-number-of-solutions'];
    var parts = P.stmt.parts, i, j;
    for (i = 0; i < parts.length; i++) {
      for (j = 0; j < parts[i].sides.length; j++) if (node0(parts[i].sides[j].node).type === 'SymbolNode') return ['sys-substitution'];
    }
    return ['sys-elimination'];
  }

  // Every skill id skillsFor can give (test/typed-skills.js checks the list both ways). The skill tree (T2) uses it:
  // a skill typed problems reach can be finished with fewer built-in problems.
  var typedSkillIds = ['lin-special-cases', 'found-one-step-equation', 'lin-fractions-decimals', 'lin-distribute', 'lin-vars-both-sides',
    'lin-combine-first', 'lin-two-step', 'lin-ineq-compound', 'lin-ineq-flip', 'lin-ineq-two-step', 'expr-add-sub-poly',
    'expr-binomial-product', 'expr-poly-product', 'expr-square-binomial', 'expr-power-monomial', 'expr-divide-monomials',
    'expr-mult-monomials', 'expr-mono-times-poly', 'found-distribute-negative', 'found-distribute', 'expr-poly-standard-form',
    'found-combine-like-terms', 'expr-factor-structure', 'expr-factor-completely', 'expr-factor-gcf', 'expr-factor-dos',
    'expr-factor-trinomial', 'quad-factor-a-not-1', 'quad-complete-square', 'quad-zero-product', 'quad-sqrt-binomial',
    'quad-sqrt-solve', 'quad-factor-rearrange', 'quad-factor-gcf', 'quad-factor-solve', 'quad-formula-rational',
    'quad-formula-irrational', 'exp-solve-table-graph', 'sys-number-of-solutions', 'sys-substitution', 'sys-elimination',
    'found-evaluate-expression', 'found-perfect-square-roots', 'found-powers', 'found-fraction-mult-div', 'found-fraction-add-sub',
    'found-order-of-operations', 'found-integer-mult-div', 'found-integer-add-sub', 'lin-formula-rearrange', 'lin-literal-coef',
    'sys-create-ineq',
    'found-write-expression',
    'found-classify-rational', 'num-classify-sum-product', 'func-is-function',
    'quad-vertex-form-convert', 'quad-vertex-form-read', 'quad-axis-vertex',
    'exp-write-points', 'seq-geom-write', 'exp-write-context',
    'func-transform-vertical', 'func-transform-horizontal', 'func-transform-stretch'];   // Part 3: extensions 1, 2, 7, 10, 11 and 12
  // extension 7's classify skills with content (a typed story-only skill such as exp-linear-or-exp-context is not here:
  // test/typed-skills.js reads the plain problems only)
  typedSkillIds.push('exp-linear-or-exp-table', 'stat-shape-center');
  // step A2: arithmetic or geometric, the lines x = a and y = b, and f(x) = a(b)^x at a number
  typedSkillIds.push('seq-identify-type', 'linf-horizontal-vertical', 'exp-evaluate');
  // data lists (Part 4, item 13): every skill dataSkills can give
  typedSkillIds.push('stat-box-plot', 'stat-dot-plot-histogram', 'stat-correlation-r', 'stat-scatter-association', 'stat-std-dev', 'stat-five-number-iqr', 'stat-mean-median');

  // a data problem's skills (Part 4, item 13): by what it asks and the plot it names
  function dataSkills(P) {
    var D = P.data, a = D.asks, has = function (x) { return a.indexOf(x) >= 0; }, out = [];
    if (D.plot === 'box') out.push('stat-box-plot');
    if (D.plot === 'dot' || D.plot === 'histogram') out.push('stat-dot-plot-histogram');
    if (has('r')) out.push('stat-correlation-r');
    if (has('association')) out.push('stat-scatter-association');
    if (has('s') || has('sigma') || has('sd')) out.push('stat-std-dev');
    if (has('q1') || has('q3') || has('iqr') || has('range') || (has('min') && has('max'))) out.push('stat-five-number-iqr');
    if (has('count') && out.indexOf('stat-dot-plot-histogram') < 0) out.push('stat-dot-plot-histogram');
    if (has('mean') || has('median') || has('mode')) out.push('stat-mean-median');
    return out;
  }
  // extension 9 (Part 4, item 14): a meaning question names its skill in its markup
  typedSkillIds.push('expr-interpret-context', 'func-interpret-notation', 'func-domain-context', 'linf-interpret', 'quad-interpret-context',
    'stat-compare-distributions', 'stat-interpret-slope-intercept', 'stat-correlation-causation', 'exp-compare-growth');
  // graphs (extension 6, Part 4): every skill a typed graph problem can name (StepCheck's P.graph.skills)
  ['found-plot-points', 'linf-graph-slope-intercept', 'func-graph-story', 'found-inequality-graph', 'sys-ineq-graph', 'sys-ineq-system-graph',
    'sys-graph-solve', 'sys-intersect-solve', 'quad-graph-features', 'func-graph-abs-sqrt', 'exp-graph', 'func-piecewise-graph', 'linf-slope-graph',
    'func-domain-range', 'func-intercepts-sign', 'func-increase-decrease', 'func-evaluate', 'func-compare', 'func-transform-horizontal', 'func-transform-vertical']
    .forEach(function (id) { if (typedSkillIds.indexOf(id) < 0) typedSkillIds.push(id); });

  function skillsFor(text, S, opts) {
    var P, out;
    try { P = S.analyzeProblem(text || ''); } catch (e) { return []; }
    if (!P || !P.ok) return [];
    try {
      var ch = P.stmt && P.stmt.parts && P.stmt.parts[0];
      if (P.kind === 'classify') out = (P.classify && P.classify.skills || []).slice();   // a one-word classification names its skill (extension 7)
      else if (P.kind === 'interpret') out = (P.interpret && P.interpret.skills || []).slice();   // a meaning question names its skill (extension 9, Part 4)
      else if (P.kind === 'system') out = systemSkills(P);
      // Part 3, extension 1: more than one letter (a statement to write from a story, a formula, letter coefficients)
      else if (P.kind === 'literal') out = !P.target ? (P.inequality ? ['sys-create-ineq'] : []) : (P.solved.coefIsLetter && P.target === 'x' && !/^\s*re(?:write|escrib)/i.test(P.raw) && !/[A-Z]/.test(P.body) ? ['lin-literal-coef'] : ['lin-formula-rearrange']);
      else if (P.kind === 'vertex-form' || P.kind === 'vertex-point') out = P.kind === 'vertex-form' ? ['quad-vertex-form-convert'] : P.written ? ['quad-vertex-form-read'] : ['quad-axis-vertex'];   // Part 3, extension 10
      else if (P.kind === 'expwrite') out = (P.skills || []).slice();   // extension 11: the engine names the skill
      else if (P.kind === 'expr') out = P.verb === 'factor' ? factorSkills(P, S) : simplifySkills(P);
      else if (P.kind === 'words') out = ['found-write-expression'];
      else if (P.kind === 'data') out = dataSkills(P);   // data lists (Part 4, item 13)
      // graphs (extension 6): the engine names the skill; the line x = 3 or y = −5 is a skill of its own (step A2)
      else if (P.kind === 'graph') out = P.graph.mode === 'line' && P.graph.line && (P.graph.line.vertical || P.graph.line.A === 0) ? ['linf-horizontal-vertical'] : (P.graph.skills || []).slice();
      else if (P.kind === 'func') out = P.mode === 'evaluate' ? [/\^\s*\(?\s*[-−]?\s*\d*[a-z]/i.test(P.raw || '') ? 'exp-evaluate' : 'func-evaluate'] : P.shape && /^(vertical|horizontal|stretch)$/.test(P.shape.kind) ? ['func-transform-' + P.shape.kind] : [];
      else if (P.topic === 'linear' && ch && ch.sides.length === 2) out = linearSkills(P, ch);
      else if (P.topic === 'inequality' && ch) out = inequalitySkills(P, ch);
      else if (P.topic === 'quadratic' && ch) out = quadraticSkills(P, ch, text);
      else out = [];
    } catch (e2) { return []; }
    // Drop a later skill already under an earlier one (prerequisites, direct or indirect), and repeats
    var pre = (opts && opts.prereqs) || null, kept = [], under = {};
    function mark(id) { var ps = (pre && pre[id]) || []; for (var k = 0; k < ps.length; k++) if (!under[ps[k]]) { under[ps[k]] = true; mark(ps[k]); } }
    for (var i = 0; i < out.length && kept.length < 4; i++) {
      if (kept.indexOf(out[i]) >= 0 || under[out[i]]) continue;
      kept.push(out[i]);
      mark(out[i]);
    }
    return kept;
  }

  return { topics: topics, problems: problems, base: base, pool: (pool && pool.problems) || [], mistakes: mistakes, tagToMistake: tagToMistake, mistakeById: mistakeById, pickMistake: pickMistake,
    skillOfMistake: skillOfMistake, skillsFor: skillsFor, typedSkillIds: typedSkillIds, nudgeAction: nudgeAction, nudgeLeans: nudgeLeans };
}));
