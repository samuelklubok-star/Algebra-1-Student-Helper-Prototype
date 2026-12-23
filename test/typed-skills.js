/*
 * Checks StepCheckData.skillsFor (src/problems.js, Step 10): the skills a typed problem gets from its shape.
 * Usage: node test/typed-skills.js
 *
 *  - every built-in practice problem that has text, typed in, gets back one of its tagged skills, and its main skill
 *    unless it is listed in SAME_SHAPE below with the reason;
 *  - hand cases for each topic, including the ones it is not sure about ([]);
 *  - every id is in data/skills.json, at most 4, no repeats, none under an earlier one;
 *  - Spanish wording gives the same skills;
 *  - skillsFor only reads the problem: check() gives the same result before and after it runs.
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const ids = new Set(skills.map((s) => s.id));
const prereqs = Object.fromEntries(skills.filter((s) => (s.prerequisites || []).length).map((s) => [s.id, s.prerequisites]));
const opts = { prereqs };
const run = (text) => D.skillsFor(text, S, opts);
function under(id, seen) {
  seen = seen || new Set();
  (prereqs[id] || []).forEach((p) => { if (!seen.has(p)) { seen.add(p); under(p, seen); } });
  return seen;
}

// ------------------------------------------------------------------ 1. the practice problems, typed in
// Same shape, different main skill: quad-4 (2x² + 5x − 3 = 0) and quad-12 (2x² − 3x − 5 = 0) both factor over the
// integers with a not 1. The shape can't tell which method the problem means, so it lists factoring first (the
// Regents' usual first try when it factors) and the formula second; quad-12 practices the formula, its second skill.
const SAME_SHAPE = { 'quad-12': ['quad-factor-a-not-1', 'quad-formula-rational'] };
const typed = D.problems.filter((p) => p.text);
ok(typed.filter((p) => !p.pool).length === 56 && typed.length === 56 + D.pool.filter((p) => p.text).length, `56 hand-written practice problems with text plus the pool (${typed.length})`);
// The generated pool (section 5) practices skills whose problems look like another skill's by shape: a "justify each
// step" problem is a two-step equation, a unit-rate problem is a division, a percent problem is a product with a
// decimal. The shape reader gives the shape's skill; the pool's tag is the skill the problem is meant to practice.
const FAMILY = {
  // extension 7: the root of a fraction, √(1/36), has an operation inside, so the reader calls it a sum or product
  'found-classify-rational': ['num-classify-sum-product'],
  'lin-justify-steps': ['found-one-step-equation', 'lin-two-step', 'lin-distribute', 'lin-vars-both-sides', 'lin-combine-first', 'lin-fractions-decimals'],
  'lin-interpret-solution': ['found-one-step-equation', 'lin-two-step', 'lin-distribute', 'lin-vars-both-sides', 'lin-ineq-flip', 'lin-ineq-two-step'],
  'found-unit-rate': ['found-fraction-mult-div', 'found-fraction-add-sub', 'found-integer-mult-div', 'found-gcf'],
  'found-percent-of': ['found-fraction-mult-div', 'found-one-step-equation'], 'found-percent-change': ['found-fraction-mult-div', 'found-order-of-operations'],
  'found-term-meaning': ['found-combine-like-terms'], 'found-combine-like-terms': ['expr-poly-standard-form'], 'found-powers': ['found-order-of-operations'], 'found-integer-add-sub': ['found-order-of-operations'],
  'found-integer-mult-div': ['found-order-of-operations'], 'lin-ineq-two-step': ['lin-ineq-flip'], 'lin-fractions-decimals': ['found-one-step-equation', 'lin-two-step'],
  'lin-combine-first': ['lin-vars-both-sides', 'lin-two-step'], 'lin-special-cases': ['lin-vars-both-sides', 'lin-distribute'], 'found-inequality-graph': ['lin-ineq-two-step', 'lin-ineq-flip'],
  'lin-ineq-compound': ['lin-ineq-two-step'], 'found-perfect-square-roots': ['found-order-of-operations'], 'found-gcf': ['found-fraction-add-sub', 'found-unit-rate'], 'found-evaluate-expression': ['found-order-of-operations'],
  // part 2: factoring and quadratic shapes that read as a neighbour skill's
  'expr-factor-structure': ['expr-factor-trinomial', 'expr-factor-dos', 'expr-factor-completely'], 'expr-factor-dos': ['expr-factor-completely', 'expr-factor-trinomial', 'expr-factor-gcf'],
  'expr-factor-completely': ['expr-factor-dos', 'expr-factor-trinomial', 'expr-factor-gcf'], 'expr-add-sub-poly': ['found-combine-like-terms', 'expr-poly-standard-form', 'found-distribute-negative'],
  'quad-formula-rational': ['quad-factor-solve', 'quad-factor-a-not-1', 'quad-factor-rearrange'], 'quad-formula-irrational': ['quad-factor-solve', 'quad-complete-square'], 'quad-zero-product': ['quad-factor-solve', 'quad-factor-gcf'],
  'quad-sqrt-binomial': ['quad-complete-square', 'quad-sqrt-solve', 'quad-factor-rearrange'], 'quad-complete-square': ['quad-factor-solve', 'quad-factor-rearrange', 'quad-sqrt-binomial', 'quad-formula-irrational', 'quad-formula-rational'], 'quad-factor-rearrange': ['quad-factor-solve', 'quad-sqrt-solve'],
  'linf-write-equation': ['lin-two-step', 'found-one-step-equation', 'sys-substitution', 'sys-elimination'], 'sys-substitution': ['sys-elimination'], 'sys-create': ['sys-substitution', 'sys-elimination'],
  'sys-number-of-solutions': ['sys-substitution', 'sys-elimination'], 'sys-linquad-solve': ['quad-factor-solve', 'quad-factor-rearrange'], 'exp-write-context': ['exp-solve-table-graph'], 'exp-solve-table-graph': ['exp-write-context'],
  // part 3, extension 8: a rounded answer to x² = k (num-accuracy) reads as the square-root shape it rounds
  'num-accuracy': ['quad-sqrt-solve'],
  // Part 4, extension 6: a story's walk (a line, then a flat part) is a piecewise graph by shape
  'func-graph-story': ['func-piecewise-graph', 'linf-graph-slope-intercept'],
  // step A2: "Graph x = 7" (one older problem of the slope-intercept skill) reads as the vertical line it is
  'linf-graph-slope-intercept': ['linf-horizontal-vertical']
};
// part 2: a skill the engine reads only as arithmetic or a substitution (a slope, a mean, a term, a prediction, a
// percent rate, a relative frequency, an intercept) is practiced through a foundations shape by design: the shape
// reader's guess is then a foundations skill, and that is what the teacher view should show for the typed version
const PART1_UNITS = ['foundations', 'linear-equations'];
const unitById = Object.fromEntries(skills.map((s) => [s.id, s.unit]));
typed.forEach((p) => {
  const got = run(p.text);
  if (p.pool) {
    const fam = [p.skills[0]].concat(FAMILY[p.skills[0]] || []);
    const foundationsShape = !PART1_UNITS.includes(unitById[p.skills[0]]) && got.length && got.every((id) => /^found-/.test(id));
    ok(!got.length || foundationsShape || got.some((id) => fam.includes(id)), `${p.id} "${p.text}": got [${got}], a shape of ${p.skills[0]} or its family`);
    return;
  }
  ok(got.some((id) => p.skills.includes(id)), `${p.id} "${p.text}": got [${got}], tagged [${p.skills}]`);
  if (SAME_SHAPE[p.id]) ok(got.join() === SAME_SHAPE[p.id].join(), `${p.id}: listed same-shape skills [${got}]`);
  else ok(got[0] === p.skills[0], `${p.id} "${p.text}": main skill ${got[0]}, tagged ${p.skills[0]}`);
});

// ------------------------------------------------------------------ 2. hand cases
const HAND = [
  // equations
  ['Solve 3x = 12', ['found-one-step-equation']],
  ['Solve x + 5 = 9', ['found-one-step-equation']],
  ['Solve 12 = x − 4', ['found-one-step-equation']],
  ['Solve 7x − 4 = 24', ['lin-two-step']],
  ['Solve 7 − x = 2', ['lin-two-step']],
  ['Solve 2x + 3x − 1 = 9', ['lin-combine-first']],
  ['Solve 6x + 1 = 2x + 13', ['lin-vars-both-sides']],
  ['Solve 2(x − 1) = 4x + 6', ['lin-distribute', 'lin-vars-both-sides']],
  ['Solve 0.2x + 1.4 = 3', ['lin-fractions-decimals']],
  ['Solve x/4 + 3 = 5', ['lin-fractions-decimals']],
  ['Solve 3x + 5 = 3x + 5', ['lin-special-cases']],
  ['Solve 2x + 3 = 2x + 7', ['lin-special-cases']],
  // inequalities
  ['Solve 4x + 1 < 9', ['lin-ineq-two-step']],
  ['Solve −x ≥ 4', ['lin-ineq-flip']],
  ['Solve x/2 < 3', ['lin-ineq-two-step', 'lin-fractions-decimals']],
  ['Solve 2x − 3 ≥ 5 or 2x − 3 ≤ −5', ['lin-ineq-compound']],
  // more than one letter (Part 3, extension 1): a formula, letter coefficients, an inequality to write from a story
  ['Solve 3x + y = 12 for x', ['lin-formula-rearrange']],
  ['Rewrite A = lw for w', ['lin-formula-rearrange']],
  ['Solve ax + b = c for x', ['lin-literal-coef']],
  // a formula solved for a letter other than x (the bank's story pool-lin-formula-rearrange-1 is this skill too)
  ['Solve d = rt for t', ['lin-formula-rearrange']],
  ['Write an inequality: 2x + 3y ≤ 30', ['sys-create-ineq']],
  ['Write an equation: 5x + 3y = 40', []],
  // simplify
  ['Simplify 3(x + 2)', ['found-distribute']],
  ['Simplify −(x − 4)', ['found-distribute-negative']],
  ['Simplify −4(2x − 1) + x', ['found-distribute-negative', 'found-combine-like-terms']],
  ['Simplify 2(x + 1) + 3(x − 2)', ['found-distribute', 'found-combine-like-terms']],
  ['Simplify x(2x + 3)', ['expr-mono-times-poly']],
  ['Simplify (x − 5)(x + 5)', ['expr-binomial-product']],
  ['Simplify (2x − 3)²', ['expr-square-binomial']],
  ['Simplify (2x²)³', ['expr-power-monomial']],
  ['Simplify 12x⁵ ÷ (4x²)', ['expr-divide-monomials']],
  ['Simplify 3x² · 2x⁴', ['expr-mult-monomials']],
  ['Simplify 3x² + 2x − x² + 5', ['expr-poly-standard-form']],
  ['Simplify 7x + 8 − (4x − 4)', ['found-distribute-negative', 'found-combine-like-terms']],
  // factor
  ['Factor 4x² + 8x', ['expr-factor-gcf']],
  ['Factor 2x² − 8', ['expr-factor-completely']],
  ['Factor 3x² + 6x − 24', ['expr-factor-completely']],
  ['Factor x² − 16', ['expr-factor-dos']],
  ['Factor x² + 7x + 10', ['expr-factor-trinomial']],
  ['Factor 2x² + 7x + 3', ['quad-factor-a-not-1']],
  ['Factor x⁴ − 81', ['expr-factor-structure']],
  // quadratics and exponents
  ['Solve x² − 5x = 0', ['quad-factor-gcf']],
  ['Solve x² + 2x = 8', ['quad-factor-rearrange']],
  ['Solve 4x² = 36', ['quad-sqrt-solve']],
  ['Solve x² + 6x + 9 = 0', ['quad-factor-solve']],
  ['Solve 3x² + 2x − 1 = 0', ['quad-factor-a-not-1', 'quad-formula-rational']],
  ['Solve x² − 2x − 7 = 0', ['quad-formula-irrational']],
  ['Solve x² + 2x − 8 = 0 by completing the square', ['quad-complete-square']],
  ['Solve x² − 6x + 1 = 0 by completing the square', ['quad-complete-square']],
  ['Solve (x − 3)² = 7', ['quad-sqrt-binomial']],
  ['Solve (2x + 1)(x − 4) = 0', ['quad-zero-product']],
  ['Solve 3^x = 81', ['exp-solve-table-graph']],
  // systems
  ['Solve the system: x = 2y and x + y = 9', ['sys-substitution']],
  ['Solve the system: 3x − y = 4 and x + y = 8', ['sys-elimination']],
  ['Solve the system: y = 2x + 1 and y = 2x + 5', ['sys-number-of-solutions']],
  ['Solve the system: x + y = 5 and 2x + 2y = 10', ['sys-number-of-solutions']],
  // other letters
  ['Solve 3n + 2 = 11', ['lin-two-step']],
  ['Solve −2a + 7 ≤ 15', ['lin-ineq-flip']],
  ['Solve t² − 9 = 0', ['quad-sqrt-solve']],
  ['Solve 2p² + 5p − 3 = 0', ['quad-factor-a-not-1', 'quad-formula-rational']],
  ['Factor n² − n − 12', ['expr-factor-trinomial']],
  // number-only problems (small steps, part 1)
  ['Simplify 2 + 3 × 4', ['found-order-of-operations']],
  ['Simplify 8 − 2 × 3 + 4²', ['found-order-of-operations']],
  ['Simplify (2 + 3) × 4', ['found-order-of-operations']],
  ['Simplify −7 + 3', ['found-integer-add-sub']],
  ['Simplify 5 − (−2)', ['found-integer-add-sub']],
  ['Simplify −4 × 6', ['found-integer-mult-div']],
  ['Simplify −18 ÷ 3', ['found-integer-mult-div']],
  ['Simplify 1/2 + 1/3', ['found-fraction-add-sub']],
  ['Simplify 2/3 − 1/6', ['found-fraction-add-sub']],
  ['Simplify (3/4) × (2/5)', ['found-fraction-mult-div']],
  ['Simplify (3/4) ÷ (2/5)', ['found-fraction-mult-div']],
  ['Simplify (−3)²', ['found-powers']],
  ['Simplify 2⁴', ['found-powers']],
  ['Simplify √49', ['found-perfect-square-roots']],
  ['Evaluate 3x + 2 for x = 4', ['found-evaluate-expression']],
  ['Evalúa 2a² − a cuando a = −3', ['found-evaluate-expression']],
  // vertex form (Part 3, extension 10): converting, reading vertex form, and the vertex from standard form
  ['Write y = x² − 6x + 5 in vertex form', ['quad-vertex-form-convert']],
  ['Escribe f(x) = 2x² + 8x + 1 en forma de vértice', ['quad-vertex-form-convert']],
  ['Find the vertex of y = (x − 3)² + 5', ['quad-vertex-form-read']],
  ['What is the vertex of f(x) = −2(x + 1)² − 4, and is it a maximum or a minimum?', ['quad-vertex-form-read']],
  ['Find the vertex of y = x² − 4x + 7', ['quad-axis-vertex']],
  // extension 11: an exponential function or a geometric sequence's formula as the answer
  ['Write the exponential function through (0, 6) and (1, 18)', ['exp-write-points']],
  ['Escribe una función exponencial para la tabla x: 0, 1, 2; y: 5, 10, 20', ['exp-write-points']],
  ['Write a recursive formula for the geometric sequence 2, 6, 18, 54, …', ['seq-geom-write']],
  ['A population of 500 doubles every year. Write a function P(t).', ['exp-write-context']],
  // not sure
  ['Solve x³ = 8', []],
  ['Solve 1/x = 2', []],
  ['Solve the system: y = x² and y = x + 2', []],
  ['Simplify 5', []],
  ['Factor 7', []],
  ['banana', []],
  // graphs (Part 4, extension 6): a number line, a value read off a graph, a graph that moves
  ['Graph x ≥ −2 on a number line.', ['found-inequality-graph']],
  ['The graph of f is the line y = 2x + 1. Find f(3).', ['func-evaluate']],
  ['The graph of y = |x| moves to y = |x − 2| + 3. Describe the move.', ['func-transform-horizontal']],
  // step A2: a vertical or a horizontal line, an exponential function at a number, arithmetic or geometric
  ['Graph x = 4', ['linf-horizontal-vertical']],
  ['Graph y = −2', ['linf-horizontal-vertical']],
  ['Graph y = 2x + 1', ['linf-graph-slope-intercept']],
  ['f(x) = 5(2)^x. Find f(3).', ['exp-evaluate']],
  ['f(x) = x² + 1. Find f(3).', ['func-evaluate']],
  ['Is the sequence 4, 9, 14, 19, … arithmetic or geometric?', ['seq-identify-type']],
  ['', []]
];
HAND.forEach(([text, want]) => {
  const got = run(text);
  ok(got.join() === want.join(), `"${text}": got [${got}], want [${want}]`);
});
ok(D.skillsFor(undefined, S).length === 0, 'no text: []');
ok(D.skillsFor('Solve 2x + 3 = 9', S).join() === 'lin-two-step', 'works without prereqs');

// ------------------------------------------------------------------ 3. ids are real and kept tidy
const all = typed.map((p) => p.text).concat(HAND.map((c) => c[0]));
all.forEach((text) => {
  const got = run(text);
  ok(got.length <= 4, `"${text}": at most 4 skills`);
  ok(new Set(got).size === got.length, `"${text}": no repeats`);
  got.forEach((id, i) => {
    ok(ids.has(id), `"${text}": ${id} is in data/skills.json`);
    got.slice(0, i).forEach((first) => ok(!under(first).has(id), `"${text}": ${id} is under ${first}`));
  });
});

// ------------------------------------------------------------------ 3b. typedSkillIds lists exactly what skillsFor can give
const given = new Set(all.flatMap((text) => run(text)));
ok(D.typedSkillIds.every((id) => ids.has(id)) && new Set(D.typedSkillIds).size === D.typedSkillIds.length, 'typedSkillIds: real ids, no repeats');
ok([...given].every((id) => D.typedSkillIds.includes(id)), `typedSkillIds lists every skill skillsFor gave (${[...given].filter((id) => !D.typedSkillIds.includes(id))})`);
ok(D.typedSkillIds.every((id) => given.has(id)), `every id in typedSkillIds comes from at least one test problem (${D.typedSkillIds.filter((id) => !given.has(id))})`);
const quoted = (() => { const src = require('fs').readFileSync(require.resolve('../src/problems.js'), 'utf8'); const a = src.indexOf('function node0'), b = src.indexOf('var typedSkillIds');
  return new Set((src.slice(a, b).match(/'([a-z]+-[a-z0-9-]+)'/g) || []).map((x) => x.slice(1, -1)).filter((x) => ids.has(x))); })();
ok([...quoted].every((id) => D.typedSkillIds.includes(id)), `typedSkillIds lists every skill id written in the matcher (${[...quoted].filter((id) => !D.typedSkillIds.includes(id))})`);

// ------------------------------------------------------------------ 4. Spanish wording
function spanish(text) {
  const sub = /^Subtract (.+) from (.+)$/.exec(text);
  if (sub) return `Resta ${sub[1]} de ${sub[2]}`;
  // an expression from words is all words: its "and" belongs to the phrase ("the sum of a number and 7"), so it has no
  // verb-only Spanish here (its Spanish words are read by test/cases.js and test/examples.js)
  if (/^Write an expression for /.test(text)) return text;
  // a graph problem (Part 4, extension 6): the page's Spanish (src/examples.js esProblem)
  if (S.analyzeProblem(text).kind === 'graph') return require('../src/examples.js').esProblem(text);
  return text
    .replace(/^Solve the system:/, 'Resuelve el sistema:')
    .replace(/^Solve /, 'Resuelve ')
    .replace(/^Simplify /, 'Simplifica ')
    .replace(/^Factor /, 'Factoriza ')
    .replace(/^Combine like terms in /, 'Combina los términos semejantes en ')
    .replace(/ and /, ', ')
    .replace(/ by completing the square$/, ' completando el cuadrado');
}
all.filter(Boolean).forEach((text) => {
  const es = spanish(text);
  if (es === text) return;
  ok(run(es).join() === run(text).join(), `Spanish "${es}": got [${run(es)}], English [${run(text)}]`);
});

// ------------------------------------------------------------------ 5. check() doesn't change
typed.forEach((p) => {
  const work = p.sample;
  const before = JSON.stringify(S.check(p.text, work));
  run(p.text);
  ok(JSON.stringify(S.check(p.text, work)) === before, `${p.id}: check() is the same after skillsFor`);
});

fails.forEach((f) => console.log('FAIL typed-skills: ' + f));
console.log(`Typed problem skills: ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
