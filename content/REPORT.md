# Content report, part 2

Written by `node scripts/content-gen.js` (seed 20261027); the per-skill tables are `docs/content-report.md`. Counts here are candidates the generator made: **kept** (verified and shipped), **dropped** (a check failed: the engine could not read or finish it, the sample was not flagged at its planted line, or the story was too long) and **regenerated** (the text repeated one already made, so the template was drawn again).

## Counts per skill

| Skill | Unit | Kept | Dropped | Regenerated |
| --- | --- | --- | --- | --- |
| `found-integer-add-sub` | foundations | 17 | 0 | 0 |
| `found-integer-mult-div` | foundations | 17 | 0 | 1 |
| `found-inequality-graph` | foundations | 17 | 0 | 0 |
| `found-gcf` | foundations | 17 | 0 | 3 |
| `found-fraction-add-sub` | foundations | 17 | 0 | 4 |
| `found-fraction-mult-div` | foundations | 17 | 1 | 3 |
| `found-powers` | foundations | 17 | 0 | 10 |
| `found-perfect-square-roots` | foundations | 17 | 0 | 1 |
| `found-order-of-operations` | foundations | 17 | 0 | 0 |
| `found-evaluate-expression` | foundations | 17 | 0 | 0 |
| `found-term-meaning` | foundations | 17 | 0 | 0 |
| `found-combine-like-terms` | foundations | 17 | 0 | 0 |
| `found-distribute` | foundations | 17 | 0 | 0 |
| `found-distribute-negative` | foundations | 17 | 0 | 0 |
| `found-one-step-equation` | foundations | 17 | 0 | 0 |
| `found-unit-rate` | foundations | 17 | 0 | 5 |
| `found-percent-of` | foundations | 17 | 0 | 2 |
| `found-percent-change` | foundations | 17 | 0 | 7 |
| `lin-two-step` | linear-equations | 17 | 0 | 0 |
| `lin-combine-first` | linear-equations | 17 | 0 | 0 |
| `lin-distribute` | linear-equations | 17 | 0 | 0 |
| `lin-vars-both-sides` | linear-equations | 17 | 0 | 0 |
| `lin-fractions-decimals` | linear-equations | 17 | 0 | 0 |
| `lin-special-cases` | linear-equations | 17 | 0 | 0 |
| `lin-justify-steps` | linear-equations | 17 | 0 | 1 |
| `lin-create-equation` | linear-equations | 17 | 1 | 1 |
| `lin-ineq-two-step` | linear-equations | 17 | 0 | 0 |
| `lin-ineq-flip` | linear-equations | 17 | 0 | 0 |
| `lin-ineq-create` | linear-equations | 17 | 0 | 1 |
| `lin-interpret-solution` | linear-equations | 17 | 0 | 0 |
| `lin-ineq-compound` | linear-equations | 17 | 0 | 0 |
| `num-unit-conversion` | number | 20 | 0 | 3 |
| `num-simplify-sqrt` | number | 20 | 0 | 6 |
| `num-add-sub-radicals` | number | 20 | 0 | 1 |
| `num-mult-div-radicals` | number | 20 | 0 | 3 |
| `num-rationalize` | number | 20 | 0 | 17 |
| `expr-poly-standard-form` | expressions | 20 | 0 | 0 |
| `expr-add-sub-poly` | expressions | 20 | 8 | 0 |
| `expr-mult-monomials` | expressions | 20 | 0 | 0 |
| `expr-power-monomial` | expressions | 20 | 0 | 50 |
| `expr-divide-monomials` | expressions | 20 | 0 | 0 |
| `expr-mono-times-poly` | expressions | 20 | 0 | 0 |
| `expr-binomial-product` | expressions | 20 | 0 | 0 |
| `expr-square-binomial` | expressions | 20 | 0 | 16 |
| `expr-poly-product` | expressions | 20 | 0 | 1 |
| `expr-factor-gcf` | expressions | 20 | 0 | 1 |
| `expr-factor-trinomial` | expressions | 20 | 0 | 1 |
| `expr-factor-dos` | expressions | 20 | 0 | 10 |
| `expr-factor-completely` | expressions | 20 | 0 | 2 |
| `expr-factor-structure` | expressions | 20 | 0 | 2 |
| `expr-exp-rewrite` | expressions | 20 | 0 | 3 |
| `quad-zero-product` | quadratics | 20 | 0 | 3 |
| `quad-factor-solve` | quadratics | 20 | 1 | 3 |
| `quad-factor-rearrange` | quadratics | 20 | 3 | 3 |
| `quad-factor-gcf` | quadratics | 20 | 2 | 2 |
| `quad-factor-a-not-1` | quadratics | 20 | 0 | 1 |
| `quad-zeros-factors` | quadratics | 20 | 0 | 3 |
| `quad-sqrt-solve` | quadratics | 20 | 1 | 0 |
| `quad-sqrt-binomial` | quadratics | 20 | 0 | 1 |
| `quad-complete-square` | quadratics | 20 | 0 | 4 |
| `quad-formula-rational` | quadratics | 20 | 0 | 8 |
| `quad-formula-irrational` | quadratics | 20 | 0 | 1 |
| `quad-discriminant` | quadratics | 20 | 1 | 0 |
| `quad-axis-vertex` | quadratics | 20 | 1 | 1 |
| `quad-create-equation` | quadratics | 20 | 0 | 3 |

## Unverifiable: nothing shipped

- `found-plot-points` (foundations): Plotting a point has no line the engine can check (proposed extension 6).
- `found-classify-rational` (foundations): A classification has no step the engine can check (proposed extension 7).
- `found-write-expression` (foundations): Turning words into an expression cannot be checked against the words yet (proposed extension 2).
- `lin-formula-rearrange` (linear-equations): The engine reads one letter: "Solve 3x + y = 12 for x" is refused (proposed extension 1).
- `lin-literal-coef` (linear-equations): Letter coefficients need two or more letters, which the engine does not read yet (proposed extension 1).
- `num-accuracy` (number): Rounding and "about" answers are what the skill is, and the engine compares values exactly (proposed extension 8).
- `num-classify-sum-product` (number): A classification (rational or irrational) has no line the engine can check (proposed extension 7).
- `expr-interpret-context` (expressions): The answer is a sentence about what a part of an expression means; nothing the engine can read (proposed extension 9).
- `sys-graph-solve` (systems): The graph cannot be entered; only the final point could be checked, and that is not the skill (proposed extension 6).
- `sys-substitution` (systems): no templates
- `sys-elimination` (systems): no templates
- `sys-number-of-solutions` (systems): no templates
- `sys-create` (systems): no templates
- `sys-create-ineq` (systems): An inequality in two letters is refused (proposed extension 1).
- `sys-ineq-graph` (systems): Two-letter inequalities and graphs cannot be entered (proposed extensions 1 and 6).
- `sys-ineq-system-graph` (systems): A system of inequalities and its region cannot be entered (proposed extensions 1 and 6).
- `sys-intersect-solve` (systems): Reading an intersection from a graph or a table has no line the engine can check (proposed extension 6).
- `sys-linquad-solve` (systems): no templates
- `func-is-function` (functions): A relation given as pairs, a table or a graph cannot be entered, and yes / no is not read (proposed extensions 6 and 7).
- `func-evaluate` (functions): no templates
- `func-interpret-notation` (functions): The answer is a sentence in context (proposed extension 9).
- `func-domain-range` (functions): Graphs, tables and interval notation cannot be entered (proposed extension 6).
- `func-domain-context` (functions): The answer is a set chosen from the story (proposed extension 9).
- `func-intercepts-sign` (functions): Graphs and interval notation cannot be entered (proposed extension 6).
- `func-increase-decrease` (functions): Graphs and interval notation cannot be entered (proposed extension 6).
- `func-graph-story` (functions): A graph cannot be entered (proposed extension 6).
- `func-avg-rate` (functions): no templates
- `func-compare` (functions): Two functions shown in different ways cannot be entered together (proposed extension 6).
- `func-graph-abs-sqrt` (functions): A graph cannot be entered (proposed extension 6).
- `func-piecewise` (functions): no templates
- `func-piecewise-graph` (functions): A graph cannot be entered (proposed extension 6).
- `func-transform-vertical` (functions): f(x) + k is refused as two letters; the effect on a graph is a sentence (proposed extensions 6 and 12).
- `func-transform-horizontal` (functions): f(x + k) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).
- `func-transform-stretch` (functions): k·f(x) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).
- `linf-slope-graph` (linear-functions): A graph cannot be entered (proposed extension 6).
- `linf-slope-points` (linear-functions): no templates
- `linf-graph-slope-intercept` (linear-functions): A graph cannot be entered, and y = 2x + 1 has two letters (proposed extensions 1 and 6).
- `linf-horizontal-vertical` (linear-functions): no templates
- `linf-point-on-line` (linear-functions): no templates
- `linf-graph-intercepts` (linear-functions): no templates
- `linf-write-equation` (linear-functions): no templates
- `linf-interpret` (linear-functions): The answer is a sentence in context (proposed extension 9).
- `linf-model` (linear-functions): no templates
- `exp-linear-or-exp-table` (exponential): The answer is a classification (proposed extension 7).
- `exp-linear-or-exp-context` (exponential): The answer is a classification (proposed extension 7).
- `exp-interpret-params` (exponential): no templates
- `exp-evaluate` (exponential): no templates
- `exp-write-context` (exponential): no templates
- `exp-graph` (exponential): A graph cannot be entered (proposed extension 6).
- `exp-write-points` (exponential): The engine never marks an exponential expression like 6(3)^x as finished, so the written function is never accepted (proposed extension 11).
- `exp-solve-table-graph` (exponential): no templates
- `exp-compare-growth` (exponential): The answer is a comparison in words or a graph (proposed extensions 6 and 9).
- `seq-identify-type` (sequences): no templates
- `seq-arith-term` (sequences): no templates
- `seq-arith-write` (sequences): no templates
- `seq-arith-find-n` (sequences): no templates
- `seq-geom-term` (sequences): no templates
- `seq-geom-write` (sequences): The written formula a(r)^(n − 1) is never marked finished by the engine (proposed extension 11).
- `quad-vertex-form-read` (quadratics): Reading the vertex from vertex form has no step; a point like (3, 5) is not read as an answer (proposed extension 10).
- `quad-vertex-form-convert` (quadratics): The engine marks the vertex form "keep going" (it wants the parentheses multiplied out), so a right answer is never finished (proposed extension 10).
- `quad-graph-features` (quadratics): A graph cannot be entered or checked (proposed extension 6).
- `quad-interpret-context` (quadratics): The answer is an interpretation in words; the engine also requires every root, while the skill drops the one that makes no sense (proposed extension 9).
- `stat-dot-plot-histogram` (statistics): A plot cannot be entered or read (proposed extension 13).
- `stat-mean-median` (statistics): no templates
- `stat-five-number-iqr` (statistics): The engine has no list input, no median and no quartiles (proposed extension 13).
- `stat-box-plot` (statistics): A plot cannot be entered or read (proposed extension 13).
- `stat-std-dev` (statistics): The standard deviation comes out rounded, and the engine compares values exactly (proposed extensions 8 and 13).
- `stat-shape-center` (statistics): The answer is a choice in words (proposed extension 7).
- `stat-compare-distributions` (statistics): The answer is a sentence in context (proposed extension 9).
- `stat-two-way-table` (statistics): no templates
- `stat-conditional-association` (statistics): no templates
- `stat-scatter-association` (statistics): A plot cannot be entered, and the answer is a description (proposed extensions 7 and 13).
- `stat-regression-line` (statistics): no templates
- `stat-interpret-slope-intercept` (statistics): The answer is a sentence in context (proposed extension 9).
- `stat-correlation-r` (statistics): The engine has no correlation function, and the answer is a judgment in words (proposed extensions 7 and 13).
- `stat-correlation-causation` (statistics): The answer is a judgment in words (proposed extension 9).

76 skills. Every other skill's content was verified by the engine line by line (and the examples in both languages); nothing is marked verified that the engine did not check.

## Mistake ids used

No new mistake id was added in part 2: every planted mistake is a catalog id from part 1 or earlier. Planted, by id:

- `add-across-fractions`: 9
- `arithmetic`: 82
- `combine-unlike`: 18
- `complete-square-unbalanced`: 4
- `discriminant-sign`: 4
- `distribute-negative`: 23
- `distribute-partial`: 31
- `divide-one-term`: 10
- `dropped-variable`: 3
- `exponent-rules`: 37
- `extra-solution`: 2
- `factoring`: 37
- `forgot-plus-minus`: 12
- `fraction-clearing`: 1
- `fraction-divide-flip`: 9
- `growth-factor-rate`: 6
- `inequality-endpoint`: 14
- `inequality-flip`: 11
- `inequality-words`: 5
- `inverse-operation`: 36
- `like-terms-exponent`: 6
- `lost-solution`: 13
- `move-term-sign`: 42
- `neg-b-dropped`: 8
- `negative-square`: 10
- `one-side-only`: 8
- `order-of-operations`: 13
- `rate-start-swap`: 5
- `setup-reversed-order`: 2
- `setup-wrong-operation`: 2
- `sign-slip`: 82
- `special-case-mixup`: 9
- `square-binomial`: 6
- `word-setup`: 10
- `zero-product`: 15

## Step-checking coverage

| Skill | Engine | What the engine checks |
| --- | --- | --- |
| `found-integer-add-sub` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-integer-mult-div` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-inequality-graph` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-gcf` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-fraction-add-sub` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-fraction-mult-div` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-powers` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-perfect-square-roots` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-order-of-operations` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-evaluate-expression` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-term-meaning` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-combine-like-terms` | checkable | every step |
| `found-distribute` | checkable | every step |
| `found-distribute-negative` | checkable | every step |
| `found-one-step-equation` | checkable | every step |
| `found-unit-rate` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-percent-of` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-percent-change` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `lin-two-step` | checkable | every step |
| `lin-combine-first` | checkable | every step |
| `lin-distribute` | checkable | every step |
| `lin-vars-both-sides` | checkable | every step |
| `lin-fractions-decimals` | checkable | every step |
| `lin-special-cases` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `lin-justify-steps` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `lin-create-equation` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `lin-ineq-two-step` | checkable | every step |
| `lin-ineq-flip` | checkable | every step |
| `lin-ineq-create` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `lin-interpret-solution` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `lin-ineq-compound` | checkable | every step |
| `num-unit-conversion` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `num-simplify-sqrt` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `num-add-sub-radicals` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `num-mult-div-radicals` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `num-rationalize` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `expr-poly-standard-form` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `expr-add-sub-poly` | checkable | every step |
| `expr-mult-monomials` | checkable | every step |
| `expr-power-monomial` | checkable | every step |
| `expr-divide-monomials` | checkable | every step |
| `expr-mono-times-poly` | checkable | every step |
| `expr-binomial-product` | checkable | every step |
| `expr-square-binomial` | checkable | every step |
| `expr-poly-product` | checkable | every step |
| `expr-factor-gcf` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `expr-factor-trinomial` | checkable | every step |
| `expr-factor-dos` | checkable | every step |
| `expr-factor-completely` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `expr-factor-structure` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `expr-exp-rewrite` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `quad-zero-product` | checkable | every step |
| `quad-factor-solve` | checkable | every step |
| `quad-factor-rearrange` | checkable | every step |
| `quad-factor-gcf` | checkable | every step |
| `quad-factor-a-not-1` | checkable | every step |
| `quad-zeros-factors` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `quad-sqrt-solve` | checkable | every step |
| `quad-sqrt-binomial` | checkable | every step |
| `quad-complete-square` | checkable | every step |
| `quad-formula-rational` | checkable | every step |
| `quad-formula-irrational` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `quad-discriminant` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `quad-axis-vertex` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `quad-create-equation` | partial | every line is checked against the line before it; the final form is what the engine can judge |

## A random sample of problems

- **pool-found-fraction-add-sub-2** (found-fraction-add-sub, level 1): Simplify 5/10 + 3/10
  - solution: 8/10 → 4/5
  - sample with `add-across-fractions` at line 1: 8/20 → 2/5
- **pool-quad-factor-rearrange-4** (quad-factor-rearrange, level 2): The square of a number x equals 5 times the number, so x² = 5x. Find both values of x. [target: Solve x² = 5x]
  - solution: x² = 5x → x² − 5x = 0 → x(x − 5) = 0 → x = 0 or x = 5
  - sample with `lost-solution` at line 2: x² = 5x → x = 5
  - Spanish: El cuadrado de un número x es igual a 5 veces el número, así que x² = 5x. Halla los dos valores de x.
- **pool-lin-ineq-flip-4** (lin-ineq-flip, level 2): A $60 gift card buys coffees at $6 each. Let c be the coffees. For how many coffees does more than $36 stay on the card? [target: Solve 60 − 6c > 36]
  - solution: 60 − 6c > 36 → −6c > −24 → c < 4
  - sample with `inequality-flip` at line 3: 60 − 6c > 36 → −6c > −24 → c > 4
  - Spanish: Una tarjeta de regalo de $60 compra cafés a $6 cada uno. Sea c los cafés. ¿Para cuántos cafés quedan más de $36 en la tarjeta?
- **pool-found-gcf-4** (found-gcf, level 2): A pizza was cut into 12 equal slices and 9 are left. What fraction of the pizza is left, in simplest form? [target: Simplify 9/12]
  - solution: 9/12 → 3/4
  - sample with `arithmetic` at line 2: 9/12 → 9/4
  - Spanish: Una pizza se cortó en 12 rebanadas iguales y quedan 9. ¿Qué fracción de la pizza queda, en su forma más simple?
- **pool-found-distribute-negative-4** (found-distribute-negative, level 2): A cooler holds 27 drinks. A team takes out a pack of d drinks minus the 2 that were missing from the pack. Write how many drinks are left, in terms of d. [target: Simplify 27 − (d − 2)]
  - solution: 27 − (d − 2) → 27 − d + 2 → 29 − d
  - sample with `distribute-negative` at line 2: 27 − (d − 2) → 27 − d − 2 → 25 − d
  - Spanish: Una hielera tiene 27 bebidas. Un equipo saca un paquete de d bebidas menos las 2 que faltaban en el paquete. Escribe cuántas bebidas quedan, en términos de d.
- **pool-num-rationalize-4** (num-rationalize, level 2): A formula gives a speed of 1/√3 meters per second. Write it with no root in the denominator. [target: Simplify 1/√3]
  - solution: 1/√3 → 1√3/3
  - sample with `arithmetic` at line 2: 1/√3 → 1√3/9
  - Spanish: Una fórmula da una velocidad de 1/√3 metros por segundo. Escríbela sin raíz en el denominador.
- **pool-expr-poly-product-9** (expr-poly-product, level 3): Simplify (x − 4)(x² + 2x − 5)
  - solution: x³ + 2x² − 5x − 4x² − 8x + 20 → x³ − 2x² − 13x + 20
  - sample with `distribute-negative` at line 1: x³ + 2x² − 5x + 4x² + 8x − 20
- **pool-lin-combine-first-9** (lin-combine-first, level 3): Solve 2 − 3x + 5 = 5x − 25
  - solution: 7 − 3x = 5x − 25 → 7 = 8x − 25 → 32 = 8x → x = 4
  - sample with `move-term-sign` at line 2: 7 − 3x = 5x − 25 → 7 = 2x − 25
- **pool-expr-factor-structure-3** (expr-factor-structure, level 1): Factor x⁴ + 3x² + 2
  - solution: (x² + 1)(x² + 2)
  - sample with `exponent-rules` at line 1: (x + 1)(x + 2)
- **pool-expr-mult-monomials-5** (expr-mult-monomials, level 2): Simplify 2x³ · −2x³
  - solution: −4x^6
  - sample with `sign-slip` at line 1: 4x^6
- **pool-lin-justify-steps-3** (lin-justify-steps, level 1): Solve x − 9 = 2
  - solution: x = 11
  - sample with `move-term-sign` at line 1: x = -7
- **pool-lin-justify-steps-6** (lin-justify-steps, level 2): Solve 6x + 7 = 43
  - solution: 6x = 36 → x = 6
  - sample with `move-term-sign` at line 1: 6x = 50 → x = 25/3
- **pool-lin-special-cases-1** (lin-special-cases, level 1): Plan A costs $19 plus $7 a month and Plan B costs $21 plus $7 a month. Let m be the months. When do the plans cost the same? [target: Solve 19 + 7m = 21 + 7m]
  - solution: 19 + 7m = 21 + 7m → 19 = 21 → no solution
  - sample with `special-case-mixup` at line 3: 19 + 7m = 21 + 7m → 19 = 21 → m = 2
  - Spanish: El plan A cuesta $19 más $7 al mes y el plan B cuesta $21 más $7 al mes. Sea m los meses. ¿Cuándo cuestan lo mismo los planes?
- **pool-expr-binomial-product-2** (expr-binomial-product, level 1): Simplify (x + 2)(x + 3)
  - solution: x² + 3x + 2x + 6 → x² + 5x + 6
  - sample with `square-binomial` at line 1: x² + 6
- **pool-found-term-meaning-8** (found-term-meaning, level 3): Simplify 4x + x + x + 8
  - solution: 6x + 8
  - sample with `combine-unlike` at line 1: 6x + 8x → 14x
- **pool-lin-ineq-two-step-3** (lin-ineq-two-step, level 1): Solve 2x + 9 > 23
  - solution: 2x > 14 → x > 7
  - sample with `inequality-endpoint` at line 2: 2x > 14 → x ≥ 7
- **pool-expr-factor-structure-8** (expr-factor-structure, level 3): Factor (x + 2)² + 6(x + 2) + 5
  - solution: (x + 2 + 1)(x + 2 + 5) → (x + 3)(x + 7)
  - sample with `factoring` at line 1: (x + 2 + 6)(x + 2 + 1)
- **pool-lin-vars-both-sides-4** (lin-vars-both-sides, level 2): Tank A has 31 liters and gains 3 liters a minute. Tank B has 19 liters and gains 5 liters a minute. Let t be the minutes. When do they hold the same amount? [target: Solve 31 + 3t = 19 + 5t]
  - solution: 31 + 3t = 19 + 5t → 31 = 19 + 2t → 12 = 2t → t = 6
  - sample with `move-term-sign` at line 2: 31 + 3t = 19 + 5t → 31 = 19 + 8t
  - Spanish: El tanque A tiene 31 litros y gana 3 litros por minuto. El tanque B tiene 19 litros y gana 5 litros por minuto. Sea t los minutos. ¿Cuándo tienen la misma cantidad?
- **pool-quad-discriminant-3** (quad-discriminant, level 1): Simplify (−7)² − 4(1)(5)
  - solution: 49 − 20 → 29
  - sample with `negative-square` at line 1: −49 − 20 → −69
- **pool-quad-formula-rational-4** (quad-formula-rational, level 2): A sales model gives 2x² − 5x − 12 = 0, where x is a price in dollars. Solve with the quadratic formula. [target: Solve 2x² − 5x − 12 = 0]
  - solution: 2x² − 5x − 12 = 0 → x = (5 ± √((−5)² − 4(2)(−12)))/(2(2)) → x = (5 ± √121)/4 → x = (5 ± 11)/4 → x = −3/2 or x = 4
  - sample with `divide-one-term` at line 4: 2x² − 5x − 12 = 0 → x = (5 ± √((−5)² − 4(2)(−12)))/(2(2)) → x = (5 ± √121)/4 → x = 5 ± 11/4
  - Spanish: Un modelo de ventas da 2x² − 5x − 12 = 0, donde x es un precio en dólares. Resuelve con la fórmula cuadrática.
- **pool-quad-create-equation-1** (quad-create-equation, level 1): A rectangle is x meters wide and 6 meters longer than it is wide. Its area is 40 square meters. Write an equation and solve it for every x. [target: Solve x(x + 6) = 40]
  - solution: x(x + 6) = 40 → x² + 6x = 40 → x² + 6x − 40 = 0 → (x + 10)(x − 4) = 0 → x = 4 or x = −10
  - sample with `word-setup` at line 1: x + x + 6 = 40
  - Spanish: Un rectángulo mide x metros de ancho y 6 metros más de largo que de ancho. Su área es de 40 metros cuadrados. Escribe una ecuación y resuélvela para cada x.
- **pool-lin-special-cases-3** (lin-special-cases, level 1): Solve x + 7 = x + 10
  - solution: 7 = 10 → no solution
  - sample with `special-case-mixup` at line 2: 7 = 10 → x = 3
- **pool-lin-ineq-flip-9** (lin-ineq-flip, level 3): Solve 2x + 2 < 4x − 4
  - solution: −2x + 2 < −4 → −2x < −6 → x > 3
  - sample with `inequality-flip` at line 3: −2x + 2 < −4 → −2x < −6 → x < 3
- **pool-found-inequality-graph-4** (found-inequality-graph, level 2): A bus seats at most 24 people. 5 adults ride with x students. What do we know about x? [target: Solve x + 5 ≤ 24]
  - solution: x + 5 ≤ 24 → x ≤ 19
  - sample with `inequality-endpoint` at line 2: x + 5 ≤ 24 → x < 19
  - Spanish: En un autobús caben como mucho 24 personas. Viajan 5 adultos con x estudiantes. ¿Qué sabemos de x?

## Every hint text

The built-in hints of every mistake id planted in the pool (question, nudge, example; English, then the Spanish from src/strings.js):

- `add-across-fractions` (Added the tops and the bottoms):
  - Can you add two fractions when their bottoms are different? What has to match first?
  - In {n}, give both fractions the same bottom first. Then add only the tops.
  - undefined
  - ¿Se pueden sumar dos fracciones cuando los de abajo son distintos? ¿Qué tiene que coincidir primero?
  - En {n}, dale a las dos fracciones el mismo número de abajo primero. Luego suma solo los de arriba.
- `arithmetic` (Arithmetic slip):
  - Check the arithmetic in {n}. What do you get if you work that part out again slowly?
  - Redo the calculation in {n} on the side of your paper, one operation at a time.
  - undefined
  - Revisa el cálculo en {n}. ¿Qué te da si haces esa parte otra vez despacio?
  - Vuelve a hacer el cálculo de {n} al lado de tu hoja, una operación a la vez.
- `combine-unlike` (Combined unlike terms):
  - Are the terms you combined in {n} the same kind? Which terms are like terms?
  - In {n}, only terms with the same variable part (like 3x and 2x) can be combined.
  - undefined
  - ¿Los términos que juntaste en {n} son del mismo tipo? ¿Cuáles son términos semejantes?
  - En {n}, solo se combinan términos con la misma parte de variable (como 3x y 2x).
- `complete-square-unbalanced` (Added the number to only one side when completing the square):
  - You added a number to make a perfect square. Did you add it to both sides?
  - In {n}, whatever you add to one side, add to the other side too.
  - undefined
  - Sumaste un número para formar un cuadrado perfecto. ¿Lo sumaste a los dos lados?
  - En {n}, lo que sumas a un lado, súmalo también al otro lado.
- `discriminant-sign` (Sign slip in b² − 4ac):
  - What are a, b, and c here, signs included? What is −4 times a times c?
  - In {n}, work out b² − 4ac slowly. Watch the sign of 4ac when a or c is negative.
  - undefined
  - ¿Cuáles son a, b y c aquí, con sus signos? ¿Cuánto es −4 por a por c?
  - En {n}, calcula b² − 4ac despacio. Cuida el signo de 4ac cuando a o c es negativo.
- `distribute-negative` (Sign error with a negative and parentheses):
  - When you multiply a group by a negative number, or subtract a whole group, what happens to the sign of each term inside?
  - In {n}, check the sign of every term that came out of the parentheses. A negative times a negative is positive.
  - undefined
  - Cuando multiplicas un grupo por un número negativo, o restas un grupo entero, ¿qué pasa con el signo de cada término de adentro?
  - En {n}, revisa el signo de cada término que salió del paréntesis. Negativo por negativo da positivo.
- `distribute-partial` (Distributed to only part of the parentheses):
  - When a number multiplies a group in parentheses, which terms inside the group does it multiply?
  - Look at {n}. Check that the number outside the parentheses multiplied every term inside, not only the first one.
  - undefined
  - Cuando un número multiplica un grupo entre paréntesis, ¿qué términos del grupo multiplica?
  - Mira {n}. Revisa que el número de afuera multiplique cada término de adentro, no solo el primero.
- `divide-one-term` (Divided only some of the terms):
  - When you divide one side by a number, does every term on that side get divided?
  - In {n}, check each term on both sides. Was every one divided by the same number?
  - undefined
  - Cuando divides un lado entre un número, ¿se divide cada término de ese lado?
  - En {n}, revisa cada término de los dos lados. ¿Se dividió cada uno entre el mismo número?
- `dropped-variable` (Dropped the letter):
  - The terms in {p} have a letter with them. Where did the letter go in {n}?
  - In {n}, putting letter terms together keeps the letter: 5x − 3x is 2x, not 2.
  - undefined
  - Los términos de {p} llevan una letra. ¿Adónde se fue la letra en {n}?
  - En {n}, juntar términos con letra conserva la letra: 5x − 3x es 2x, no 2.
- `exponent-rules` (Exponent rule error):
  - If you write out every x, like x · x · x, how many x’s do you end up with?
  - In {n}, write out the x’s. When you multiply, count them all; when you divide, cross out the ones that cancel.
  - undefined
  - Si escribes cada x, como x · x · x, ¿cuántas x te quedan?
  - En {n}, escribe todas las x. Al multiplicar, cuéntalas todas; al dividir, tacha las que se cancelan.
- `extra-solution` (Added a value that doesn’t work):
  - Does every value you found make the original problem true?
  - Plug each value from {n} into the original problem and see which ones work.
  - undefined
  - ¿Cada valor que encontraste hace verdadero el problema original?
  - Sustituye cada valor de {n} en el problema original y mira cuáles funcionan.
- `factoring` (Factors don’t multiply back to the original):
  - If you multiply your factors back together, do you get the expression from {p}?
  - Check {n} by multiplying the factors out. Look closely at the middle term and its sign.
  - undefined
  - Si vuelves a multiplicar tus factores, ¿te da la expresión de {p}?
  - Revisa {n} multiplicando los factores. Mira bien el término del medio y su signo.
- `forgot-plus-minus` (Forgot the ± when taking a square root):
  - Which two numbers squared give the number on the other side?
  - In {n}, a square root step gives two answers, one with + and one with −. Write ± so you keep both.
  - undefined
  - ¿Qué dos números al cuadrado dan el número del otro lado?
  - En {n}, sacar raíz cuadrada da dos respuestas, una con + y otra con −. Escribe ± para quedarte con las dos.
- `fraction-clearing` (Didn’t multiply every term when clearing a fraction):
  - When you multiply both sides to clear a fraction, does every term get multiplied?
  - In {n}, check that each term on both sides was multiplied by the same number.
  - undefined
  - Cuando multiplicas los dos lados para quitar una fracción, ¿se multiplica cada término?
  - En {n}, revisa que cada término de los dos lados se multiplicara por el mismo número.
- `fraction-divide-flip` (Divided fractions without flipping the second one):
  - Dividing by a fraction is the same as multiplying by what?
  - In {n}, flip the second fraction upside down, then multiply.
  - undefined
  - Dividir entre una fracción es lo mismo que multiplicar ¿por qué?
  - En {n}, voltea la segunda fracción y luego multiplica.
- `growth-factor-rate` (Used the percent rate instead of the growth factor):
  - If something grows by 10% each time, what do you multiply by?
  - In {n}, growing by a rate r means multiplying by 1 + r. Shrinking by r means multiplying by 1 − r.
  - undefined
  - Si algo crece un 10% cada vez, ¿por cuánto multiplicas?
  - En {n}, crecer en una tasa r significa multiplicar por 1 + r. Bajar en r significa multiplicar por 1 − r.
- `inequality-endpoint` (Changed whether the boundary is included (< vs ≤)):
  - Is the boundary number itself a solution? Which symbol shows that?
  - Compare the inequality symbols in {p} and {n}. Did any step change whether the boundary is included?
  - undefined
  - ¿El número del borde es una solución? ¿Qué símbolo lo muestra?
  - Compara los símbolos de desigualdad en {p} y {n}. ¿Algún paso cambió si el borde está incluido?
- `inequality-flip` (Didn’t flip the inequality after multiplying or dividing by a negative):
  - What happens to the inequality symbol when you multiply or divide both sides by a negative number?
  - Pick a number that makes {p} true and see if it makes {n} true too. Then look at the symbol.
  - undefined
  - ¿Qué pasa con el símbolo de desigualdad cuando multiplicas o divides los dos lados por un número negativo?
  - Elige un número que haga verdadera {p} y mira si también hace verdadera {n}. Luego mira el símbolo.
- `inequality-words` (Mixed up “at least” and “at most”):
  - Does “at least” mean the amount can be more, less, or the same?
  - In {n}, “at least” means ≥ and “at most” means ≤. Check the symbol.
  - undefined
  - ¿“Por lo menos” significa que la cantidad puede ser más, menos o igual?
  - En {n}, “por lo menos” es ≥ y “como máximo” es ≤. Revisa el símbolo.
- `inverse-operation` (Used the wrong opposite operation):
  - What operation connects the number to x, and which operation undoes it?
  - In {n}, the number is multiplied or divided with x. Did you undo it with the opposite operation?
  - undefined
  - ¿Qué operación une el número con la x, y qué operación la deshace?
  - En {n}, el número multiplica o divide a la x. ¿Lo deshiciste con la operación opuesta?
- `like-terms-exponent` (Changed the exponent when adding like terms):
  - {n} has a higher power than {p}. When you add x and x, do you get x times x, or two copies of x?
  - In {n}, count the x tiles instead. Adding like terms changes the number in front, not the power.
  - undefined
  - En {n} hay una potencia más alta que en {p}. Al sumar x y x, ¿se obtiene x por x, o dos copias de x?
  - En {n}, cuenta las fichas de x. Al sumar términos semejantes cambia el número de adelante, no la potencia.
- `lost-solution` (Lost a solution):
  - Could another value of x also work? What happens when you divide by something that contains x, or take a square root?
  - Check {n}: a square root has a positive and a negative answer, and dividing by x can throw away x = 0.
  - undefined
  - ¿Podría funcionar otro valor de x? ¿Qué pasa cuando divides entre algo que tiene x, o sacas raíz cuadrada?
  - Revisa {n}: una raíz cuadrada tiene una respuesta positiva y una negativa, y dividir entre x puede perder x = 0.
- `move-term-sign` (Moved a term to the other side without changing its sign):
  - Moving a term to the other side really means adding or subtracting it on both sides. What does that do to its sign?
  - In {n}, find the term that changed sides. Write out what you added or subtracted on both sides.
  - undefined
  - Pasar un término al otro lado en realidad es sumarlo o restarlo en los dos lados. ¿Qué le hace eso a su signo?
  - En {n}, busca el término que cambió de lado. Escribe qué sumaste o restaste en los dos lados.
- `neg-b-dropped` (Used b instead of −b in the quadratic formula):
  - The formula starts with −b. If b is a number, what is the opposite of that number?
  - In {n}, check the first number on top. It should be the opposite of b.
  - undefined
  - La fórmula empieza con −b. Si b es un número, ¿cuál es el opuesto de ese número?
  - En {n}, revisa el primer número de arriba. Debe ser el opuesto de b.
- `negative-square` (Squared a negative without parentheses (−3² instead of (−3)²)):
  - Is b² the same as −b² when b is negative? What is (−3)² compared with −3²?
  - In {n}, b² is always positive or zero. Put the number for b in parentheses before you square it.
  - undefined
  - ¿b² es lo mismo que −b² cuando b es negativo? ¿Cuánto es (−3)² comparado con −3²?
  - En {n}, b² siempre es positivo o cero. Pon el número de b entre paréntesis antes de elevarlo al cuadrado.
- `one-side-only` (Changed one side only):
  - You changed one side between {p} and {n}. Did the other side get the same change?
  - In {n}, whatever you add, subtract, multiply or divide on one side, do on the other side too.
  - undefined
  - Cambiaste un lado entre {p} y {n}. ¿El otro lado recibió el mismo cambio?
  - En {n}, lo que sumes, restes, multipliques o dividas en un lado, hazlo también en el otro.
- `order-of-operations` (Order of operations slip):
  - Which operation comes first in {p}? Think powers, then multiplying and dividing, then adding and subtracting.
  - In {n}, work the multiplying or dividing before the adding or subtracting, and powers before both.
  - undefined
  - ¿Qué operación va primero en {p}? Piensa: potencias, luego multiplicar y dividir, luego sumar y restar.
  - En {n}, haz la multiplicación o la división antes de la suma o la resta, y las potencias antes que todo.
- `rate-start-swap` (Mixed up the starting amount and the amount that changes):
  - What is the starting amount? What changes each time?
  - In {n}, the starting amount appears once. The amount that changes each time goes with the letter.
  - undefined
  - ¿Cuál es la cantidad inicial? ¿Qué cambia cada vez?
  - En {n}, la cantidad inicial aparece una vez. La cantidad que cambia cada vez va con la letra.
- `setup-reversed-order` (Wrote a subtraction in reverse order):
  - When you subtract A from B, which one do you start with? Check the order in {n}.
  - “Subtract A from B” means B − A. In {n}, put the expression that comes after “from” first.
  - undefined
  - Cuando restas A de B, ¿con cuál empiezas? Revisa el orden en {n}.
  - “Resta A de B” significa B − A. En {n}, pon primero la expresión que va después de “de”.
- `setup-wrong-operation` (Used the wrong operation for the words):
  - Does the story make the amount go up or go down?
  - In {n}, check the sign in front of the amount that changes each time.
  - undefined
  - ¿La historia hace que la cantidad suba o baje?
  - En {n}, revisa el signo delante de la cantidad que cambia cada vez.
- `sign-slip` (Lost or changed a negative sign):
  - Which signs changed between {p} and {n}? Was each change allowed?
  - Compare the signs in {n} with {p}, one term at a time.
  - undefined
  - ¿Qué signos cambiaron entre {p} y {n}? ¿Estaba permitido cada cambio?
  - Compara los signos de {n} con los de {p}, un término a la vez.
- `special-case-mixup` (Mixed up “no solution” and “infinitely many solutions”):
  - When the letters drop out, is the statement that is left true or false? What does that tell you?
  - Look at the line where the letters dropped out. A false statement like 4 = 8 means no solution; a true one like 4 = 4 means infinitely many.
  - undefined
  - Cuando las letras desaparecen, ¿lo que queda es verdadero o falso? ¿Qué te dice eso?
  - Mira la línea donde desaparecieron las letras. Algo falso como 4 = 8 significa que no tiene solución; algo verdadero como 4 = 4 significa infinitas soluciones.
- `square-binomial` (Squared a sum term by term):
  - What does (a + b)² mean if you write it as a multiplication?
  - In {n}, write the square as two copies of the group multiplied together, then multiply every term by every term.
  - undefined
  - ¿Qué significa (a + b)² si lo escribes como una multiplicación?
  - En {n}, escribe el cuadrado como dos copias del grupo multiplicadas, y multiplica cada término por cada término.
- `word-setup` (Equation doesn’t match the story):
  - What is the starting amount, and what changes each time?
  - Is the change added or multiplied? Check that {n} uses each number from the story in the right place.
  - undefined
  - ¿Cuál es la cantidad inicial, y qué cambia cada vez?
  - ¿El cambio se suma o se multiplica? Revisa que {n} use cada número de la historia en el lugar correcto.
- `zero-product` (Solved the factors with the wrong sign):
  - If (x − a) = 0, what value of x makes that factor equal zero?
  - In {n}, set each factor equal to 0 and solve each small equation separately.
  - undefined
  - Si (x − a) = 0, ¿qué valor de x hace que ese factor sea cero?
  - En {n}, iguala cada factor a 0 y resuelve cada ecuación pequeña por separado.

## Every generated example text

- **num-unit-conversion**, easy: Simplify 2 · 12
  - 24 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
- **num-unit-conversion**, typical: Simplify 300/60
  - 5 (unit-rate: Divide to find how much for one. / Divide para saber cuánto es por uno.)
- **num-unit-conversion**, harder: Simplify 2 · 40 · 5280
  - 80 · 5280 (unit-rate: Divide to find how much for one. / Divide para saber cuánto es por uno.)
  - 422400 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
- **num-simplify-sqrt**, easy: Simplify √20
  - √(4 · 5) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 2√5 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **num-simplify-sqrt**, typical: Simplify √40
  - 2√10 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **num-simplify-sqrt**, harder: Simplify 4√112
  - 4 · 4√7 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 16√7 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **num-add-sub-radicals**, easy: Simplify 5√5 + 3√5
  - 8√5 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **num-add-sub-radicals**, typical: Simplify √45 + 4√5
  - 3√5 + 4√5 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - 7√5 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **num-add-sub-radicals**, harder: Simplify √45 + √80
  - 3√5 + 4√5 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - 7√5 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **num-mult-div-radicals**, easy: Simplify √5 · √6
  - √30 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **num-mult-div-radicals**, typical: Simplify 4√3 · 4√6
  - 16√18 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
  - 48√2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **num-mult-div-radicals**, harder: Simplify √3(√27 + 1)
  - √81 + 1√3 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 9 + 1√3 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **num-rationalize**, easy: Simplify 10/√5
  - 10√5/5 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
  - 2√5 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **num-rationalize**, typical: Simplify 7/√2
  - 7√2/2 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
- **num-rationalize**, harder: Simplify √2/√7
  - √14/7 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
- **expr-poly-standard-form**, easy: Simplify 5x + 8 + 5x² + 3x
  - 5x² + 8x + 8 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-poly-standard-form**, typical: Simplify 5x − 4 + 3x² − 2x + x²
  - 4x² + 3x − 4 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-poly-standard-form**, harder: Simplify 9 + 3x − x² + 2x² − 6
  - x² + 3x + 3 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-add-sub-poly**, easy: Simplify (2x² − 4x + 2) + (x² − 3x − 5)
  - 3x² − 7x − 3 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-add-sub-poly**, typical: Simplify (3x² − 4x + 1) − (x² + 5x + 2)
  - 3x² − 4x + 1 − x² − 5x − 2 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 2x² − 9x − 1 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-add-sub-poly**, harder: Simplify (3x² − 5x + 8) + (2x² + 2x + 4)
  - 5x² − 3x + 12 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-mult-monomials**, easy: Simplify (5x³)(3x²)
  - 15x^5 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-mult-monomials**, typical: Simplify 3x² · −5x
  - −15x³ (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-mult-monomials**, harder: Simplify (2x)(2x³)(−2x)
  - (4x⁴)(−2x) (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
  - −8x^5 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-power-monomial**, easy: Simplify (5x²)²
  - 25x⁴ (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **expr-power-monomial**, typical: Simplify (−4x²)³
  - −64x^6 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **expr-power-monomial**, harder: Simplify (3x³)²
  - 9x^6 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **expr-divide-monomials**, easy: Simplify 4x^5 ÷ 2x³
  - 2x² (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-divide-monomials**, typical: Simplify 4x^6/(2x⁴)
  - 2x² (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-divide-monomials**, harder: Simplify 4x² ÷ 2x²
  - 2 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-mono-times-poly**, easy: Simplify x(4x − 5)
  - 4x² − 5x (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
- **expr-mono-times-poly**, typical: Simplify 5x(4x − 3)
  - 20x² − 15x (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
- **expr-mono-times-poly**, harder: Simplify 2x(3x² − 2x − 1)
  - 6x³ − 4x² − 2x (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
- **expr-binomial-product**, easy: Simplify (x + 5)(x + 2)
  - x² + 2x + 5x + 10 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² + 7x + 10 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-binomial-product**, typical: Simplify (x + 4)(x − 6)
  - x² − 6x + 4x − 24 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² − 2x − 24 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-binomial-product**, harder: Simplify (3x + 4)(x + 5)
  - 3x² + 15x + 4x + 20 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 3x² + 19x + 20 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-square-binomial**, easy: Simplify (x + 7)²
  - (x + 7)(x + 7) (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² + 14x + 49 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-square-binomial**, typical: Simplify (x − 2)²
  - (x − 2)(x − 2) (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² − 4x + 4 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-square-binomial**, harder: Simplify (2x − 5)²
  - (2x − 5)(2x − 5) (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 4x² − 20x + 25 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-poly-product**, easy: Simplify (x + 1)(x² + 4x + 4)
  - x³ + 4x² + 4x + x² + 4x + 4 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x³ + 5x² + 8x + 4 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-poly-product**, typical: Simplify (x + 4)(x² − 3x + 6)
  - x³ − 3x² + 6x + 4x² − 12x + 24 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x³ + x² − 6x + 24 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-poly-product**, harder: Simplify (x − 3)(x² + x − 2)
  - x³ + x² − 2x − 3x² − 3x + 6 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x³ − 2x² − 5x + 6 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-factor-gcf**, easy: Factor 2x + 8
  - 2(x + 4) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-gcf**, typical: Factor 15x² + 10x
  - 5x(3x + 2) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-gcf**, harder: Factor −6x − 4
  - −2(3x + 2) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-trinomial**, easy: Factor x² + 14x + 48
  - (x + 6)(x + 8) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-trinomial**, typical: Factor x² − 12x + 32
  - (x − 4)(x − 8) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-trinomial**, harder: Factor x² + 3x + 7
  - prime (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-dos**, easy: Factor x² − 64
  - (x + 8)(x − 8) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-dos**, typical: Factor 25x² − 4
  - (5x + 2)(5x − 2) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-dos**, harder: Factor x² + 64
  - prime (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-completely**, easy: Factor 3x² − 48
  - 3(x² − 16) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 3(x + 4)(x − 4) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-completely**, typical: Factor 3x² + 6x − 24
  - 3(x² + 2x − 8) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 3(x + 4)(x − 2) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-completely**, harder: Factor −3x² − 15x − 12
  - −3(x² + 5x + 4) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - −3(x + 4)(x + 1) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-structure**, easy: Factor x⁴ + 4x² + 3
  - (x² + 1)(x² + 3) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-structure**, typical: Factor x⁴ − 3x² + 2
  - (x² − 1)(x² − 2) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - (x + 1)(x − 1)(x² − 2) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **expr-factor-structure**, harder: Factor (x + 2)² + 9(x + 2) + 20
  - (x + 2 + 4)(x + 2 + 5) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - (x + 6)(x + 7) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **expr-exp-rewrite**, easy: Simplify 2^1 · 2³
  - 2⁴ (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
  - 16 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **expr-exp-rewrite**, typical: Simplify (3³)²
  - 3^6 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
  - 729 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **expr-exp-rewrite**, harder: Simplify 3²/3^1
  - 3^1 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
  - 3 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **quad-zero-product**, easy: Solve 0 = (x + 1)(x − 3)
  - x = −1 or x = 3 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-zero-product**, typical: Solve (4x − 9)(x + 7) = 0
  - 4x − 9 = 0 or x + 7 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - 4x = 9 or x = −7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 9/4 or x = −7 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **quad-zero-product**, harder: Solve (4x + 6)(2x − 1) = 0
  - 4x + 6 = 0 or 2x − 1 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - 4x = −6 or 2x = 1 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = −3/2 or x = 1/2 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **quad-factor-solve**, easy: Solve x² + 12x + 32 = 0
  - (x + 4)(x + 8) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −4 or x = −8 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-solve**, typical: Solve x² − x − 6 = 0
  - (x + 2)(x − 3) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −2 or x = 3 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-solve**, harder: Solve x² + 16x + 64 = 0
  - (x + 8)(x + 8) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −8 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-rearrange**, easy: Solve x² − x = 12
  - x² − x − 12 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 3)(x − 4) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −3 or x = 4 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-rearrange**, typical: Solve x² + 9x + 12 = 1x
  - x² + 8x + 12 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 2)(x + 6) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −2 or x = −6 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-rearrange**, harder: Solve x(x − 4) = 21
  - x² − 4x = 21 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² − 4x − 21 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 3)(x − 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −3 or x = 7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, easy: Solve 2x² + 14x = 0
  - 2x(x + 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 0 or x = −7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, typical: Solve 4x² − 12x − 72 = 0
  - 4(x² − 3x − 18) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 4(x + 3)(x − 6) = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = −3 or x = 6 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, harder: Solve 15x² − 21x = 0
  - 3x(5x − 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 0 or 5x = 7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = 0 or x = 7/5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **quad-factor-a-not-1**, easy: Solve 2x² + x − 10 = 0
  - (2x + 5)(x − 2) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −5/2 or x = 2 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-a-not-1**, typical: Solve 3x² − 5x − 2 = 0
  - (3x + 1)(x − 2) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 3x = −1 or x = 2 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = −1/3 or x = 2 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **quad-factor-a-not-1**, harder: Solve 6x² + 13x + 6 = 0
  - (2x + 3)(3x + 2) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −3/2 or x = −2/3 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-zeros-factors**, easy: Solve (x + 3)(x − 7) = 0
  - x = −3 or x = 7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-zeros-factors**, typical: Solve x² − 2x − 35 = 0
  - (x + 5)(x − 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −5 or x = 7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-zeros-factors**, harder: Solve (4x − 2)(x + 3) = 0
  - 4x − 2 = 0 or x + 3 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = 1/2 or x = −3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-sqrt-solve**, easy: Solve x² = 144
  - x = ±12 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-sqrt-solve**, typical: Solve 5x² = 45
  - x² = 9 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = ±3 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-sqrt-solve**, harder: Solve x² = 12
  - x = ±√12 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = ±2√3 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-sqrt-binomial**, easy: Solve (x − 5)² = 49
  - x − 5 = ±7 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = 12 or x = −2 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-sqrt-binomial**, typical: Solve (x + 2)² = 25
  - x + 2 = ±5 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = 3 or x = −7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-sqrt-binomial**, harder: Solve (x − 3)² = 20
  - x − 3 = ±√20 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x − 3 = ±2√5 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 3 ± 2√5 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, easy: Solve x² + 2x = 63
  - x² + 2x + 1 = 64 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x + 1)² = 64 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x + 1 = ±8 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 7 or x = −9 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, typical: Solve x² − 8x = 33
  - x² − 8x + 16 = 49 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x − 4)² = 49 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x − 4 = ±7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 11 or x = −3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, harder: Solve x² + 4x = −1
  - x² + 4x + 4 = 3 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x + 2)² = 3 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x + 2 = ±√3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = −2 ± √3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-formula-rational**, easy: Solve x² + 2x − 24 = 0
  - x = (−2 ± √(2² − 4(1)(−24)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (−2 ± √100)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = (−2 ± 10)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = 4 or x = −6 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-rational**, typical: Solve 2x² − 7x − 4 = 0
  - x = (7 ± √((−7)² − 4(2)(−4)))/(2(2)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (7 ± √81)/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = (7 ± 9)/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = −1/2 or x = 4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-rational**, harder: Solve x² − 2x = 8
  - x² − 2x − 8 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = (2 ± √((−2)² − 4(1)(−8)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (2 ± √36)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = (2 ± 6)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = 4 or x = −2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-irrational**, easy: Solve x² + x − 5 = 0
  - x = (−1 ± √(1² − 4(1)(−5)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (−1 ± √21)/2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-formula-irrational**, typical: Solve x² − 2x − 2 = 0
  - x = (2 ± √((−2)² − 4(1)(−2)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (2 ± √12)/2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = (2 ± 2√3)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = 1 ± √3 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-irrational**, harder: Solve x² + 8x + 14 = 0
  - x = (−8 ± √(8² − 4(1)(14)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (−8 ± √8)/2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = (−8 ± 2√2)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = −4 ± √2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-discriminant**, easy: Simplify (7)² − 4(2)(−4)
  - 49 + 32 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 81 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **quad-discriminant**, typical: Simplify (−1)² − 4(4)(−1)
  - 1 + 16 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 17 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **quad-discriminant**, harder: Simplify (−3)² − 4(4)(3)
  - 9 − 48 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - −39 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **quad-axis-vertex**, easy: Simplify −(−12)/(2 · 3)
  - 12/6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-axis-vertex**, typical: Simplify −(−3)/(2 · 3)
  - 3/6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 1/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-axis-vertex**, harder: Evaluate x² + 4x − 2 for x = −2
  - (−2)² + 4(−2) − 2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 4 − 8 − 2 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - −6 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-create-equation**, easy: Solve x(x + 5) = 84
  - x² + 5x = 84 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² + 5x − 84 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 12)(x − 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 7 or x = −12 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-create-equation**, typical: Solve x(x + 1) = 30
  - x² + x = 30 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² + x − 30 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 6)(x − 5) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 5 or x = −6 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-create-equation**, harder: Solve 9x − x² = 20
  - x² − 9x + 20 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x − 4)(x − 5) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 4 or x = 5 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
