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
| `sys-substitution` | systems | 20 | 2 | 0 |
| `sys-elimination` | systems | 20 | 3 | 0 |
| `sys-number-of-solutions` | systems | 20 | 48 | 1 |
| `sys-create` | systems | 20 | 0 | 0 |
| `sys-linquad-solve` | systems | 20 | 0 | 4 |
| `func-evaluate` | functions | 20 | 0 | 3 |
| `func-avg-rate` | functions | 20 | 0 | 0 |
| `func-piecewise` | functions | 20 | 1 | 0 |
| `linf-slope-points` | linear-functions | 20 | 6 | 0 |
| `linf-horizontal-vertical` | linear-functions | 20 | 0 | 0 |
| `linf-point-on-line` | linear-functions | 20 | 3 | 1 |
| `linf-graph-intercepts` | linear-functions | 20 | 0 | 2 |
| `linf-write-equation` | linear-functions | 20 | 0 | 2 |
| `linf-model` | linear-functions | 20 | 0 | 0 |
| `exp-interpret-params` | exponential | 20 | 1 | 17 |
| `exp-evaluate` | exponential | 20 | 0 | 6 |
| `exp-write-context` | exponential | 20 | 5 | 5 |
| `exp-solve-table-graph` | exponential | 20 | 1 | 6 |
| `seq-identify-type` | sequences | 20 | 4 | 3 |
| `seq-arith-term` | sequences | 20 | 0 | 0 |
| `seq-arith-write` | sequences | 20 | 0 | 1 |
| `seq-arith-find-n` | sequences | 20 | 1 | 0 |
| `seq-geom-term` | sequences | 20 | 0 | 0 |
| `quad-zero-product` | quadratics | 20 | 0 | 2 |
| `quad-factor-solve` | quadratics | 20 | 1 | 3 |
| `quad-factor-rearrange` | quadratics | 20 | 5 | 2 |
| `quad-factor-gcf` | quadratics | 20 | 0 | 0 |
| `quad-factor-a-not-1` | quadratics | 20 | 0 | 1 |
| `quad-zeros-factors` | quadratics | 20 | 0 | 3 |
| `quad-sqrt-solve` | quadratics | 20 | 2 | 10 |
| `quad-sqrt-binomial` | quadratics | 20 | 0 | 2 |
| `quad-complete-square` | quadratics | 20 | 0 | 2 |
| `quad-formula-rational` | quadratics | 20 | 1 | 10 |
| `quad-formula-irrational` | quadratics | 20 | 0 | 3 |
| `quad-discriminant` | quadratics | 20 | 0 | 1 |
| `quad-axis-vertex` | quadratics | 20 | 1 | 1 |
| `quad-create-equation` | quadratics | 20 | 0 | 5 |
| `stat-mean-median` | statistics | 20 | 0 | 0 |
| `stat-two-way-table` | statistics | 20 | 0 | 3 |
| `stat-conditional-association` | statistics | 20 | 0 | 0 |
| `stat-regression-line` | statistics | 20 | 0 | 2 |
| `found-classify-rational` | foundations | 19 | 0 | 1 |
| `found-write-expression` | foundations | 20 | 0 | 1 |
| `num-accuracy` | number | 20 | 0 | 0 |
| `num-classify-sum-product` | number | 19 | 0 | 0 |
| `lin-formula-rearrange` | linear-equations | 17 | 0 | 1 |
| `lin-literal-coef` | linear-equations | 17 | 0 | 0 |
| `sys-create-ineq` | systems | 17 | 0 | 0 |
| `func-is-function` | functions | 17 | 0 | 0 |
| `func-transform-vertical` | functions | 21 | 3 | 0 |
| `func-transform-horizontal` | functions | 21 | 1 | 0 |
| `func-transform-stretch` | functions | 21 | 1 | 0 |
| `exp-linear-or-exp-table` | exponential | 17 | 0 | 0 |
| `exp-linear-or-exp-context` | exponential | 17 | 0 | 0 |
| `exp-write-points` | exponential | 22 | 0 | 0 |
| `seq-geom-write` | sequences | 20 | 0 | 1 |
| `quad-vertex-form-read` | quadratics | 20 | 0 | 0 |
| `quad-vertex-form-convert` | quadratics | 20 | 2 | 1 |
| `stat-dot-plot-histogram` | statistics | 20 | 0 | 0 |
| `stat-five-number-iqr` | statistics | 20 | 0 | 0 |
| `stat-box-plot` | statistics | 20 | 0 | 0 |
| `stat-std-dev` | statistics | 20 | 0 | 0 |
| `stat-shape-center` | statistics | 17 | 0 | 0 |
| `stat-scatter-association` | statistics | 20 | 0 | 0 |
| `stat-correlation-r` | statistics | 20 | 0 | 0 |

## Unverifiable: nothing shipped

- `found-plot-points` (foundations): Plotting a point has no line the engine can check (proposed extension 6).
- `expr-interpret-context` (expressions): The answer is a sentence about what a part of an expression means; nothing the engine can read (proposed extension 9).
- `sys-graph-solve` (systems): The graph cannot be entered; only the final point could be checked, and that is not the skill (proposed extension 6).
- `sys-ineq-graph` (systems): Two-letter inequalities and graphs cannot be entered (proposed extensions 1 and 6).
- `sys-ineq-system-graph` (systems): A system of inequalities and its region cannot be entered (proposed extensions 1 and 6).
- `sys-intersect-solve` (systems): Reading an intersection from a graph or a table has no line the engine can check (proposed extension 6).
- `func-interpret-notation` (functions): The answer is a sentence in context (proposed extension 9).
- `func-domain-range` (functions): Graphs, tables and interval notation cannot be entered (proposed extension 6).
- `func-domain-context` (functions): The answer is a set chosen from the story (proposed extension 9).
- `func-intercepts-sign` (functions): Graphs and interval notation cannot be entered (proposed extension 6).
- `func-increase-decrease` (functions): Graphs and interval notation cannot be entered (proposed extension 6).
- `func-graph-story` (functions): A graph cannot be entered (proposed extension 6).
- `func-compare` (functions): Two functions shown in different ways cannot be entered together (proposed extension 6).
- `func-graph-abs-sqrt` (functions): A graph cannot be entered (proposed extension 6).
- `func-piecewise-graph` (functions): A graph cannot be entered (proposed extension 6).
- `linf-slope-graph` (linear-functions): A graph cannot be entered (proposed extension 6).
- `linf-graph-slope-intercept` (linear-functions): A graph cannot be entered (proposed extension 6; two-letter equations read since extension 1).
- `linf-interpret` (linear-functions): The answer is a sentence in context (proposed extension 9).
- `exp-graph` (exponential): A graph cannot be entered (proposed extension 6).
- `exp-compare-growth` (exponential): The answer is a comparison in words or a graph (proposed extensions 6 and 9).
- `quad-graph-features` (quadratics): A graph cannot be entered or checked (proposed extension 6).
- `quad-interpret-context` (quadratics): The answer is an interpretation in words; the engine also requires every root, while the skill drops the one that makes no sense (proposed extension 9).
- `stat-compare-distributions` (statistics): The answer is a sentence in context (proposed extension 9).
- `stat-interpret-slope-intercept` (statistics): The answer is a sentence in context (proposed extension 9).
- `stat-correlation-causation` (statistics): The answer is a judgment in words (proposed extension 9).

25 skills. Every other skill's content was verified by the engine line by line (and the examples in both languages); nothing is marked verified that the engine did not check.

## Mistake ids used

No new mistake id was added in part 2: every planted mistake is a catalog id from part 1 or earlier. Planted, by id:

- `add-across-fractions`: 9
- `add-vs-multiply`: 46
- `arithmetic`: 150
- `association-sign`: 13
- `combine-unlike`: 19
- `complete-square-half`: 2
- `complete-square-unbalanced`: 7
- `discriminant-sign`: 4
- `distribute-negative`: 25
- `distribute-partial`: 61
- `divide-one-term`: 17
- `dropped-variable`: 3
- `elimination-alignment`: 1
- `exponent-rules`: 37
- `extra-solution`: 2
- `factoring`: 38
- `forgot-plus-minus`: 12
- `fraction-clearing`: 1
- `fraction-divide-flip`: 9
- `freq-vs-value`: 2
- `growth-factor-rate`: 21
- `histogram-bin-edge`: 6
- `inequality-endpoint`: 21
- `inequality-flip`: 11
- `inequality-words`: 10
- `inverse-operation`: 44
- `iqr-vs-range`: 4
- `less-than-order`: 6
- `like-terms-exponent`: 6
- `lost-solution`: 13
- `median-unsorted`: 2
- `move-term-sign`: 65
- `neg-b-dropped`: 8
- `negative-square`: 13
- `one-side-only`: 8
- `order-of-operations`: 20
- `other`: 40
- `population-sd`: 6
- `quartile-include-median`: 10
- `r-sign-strength`: 4
- `rate-start-swap`: 21
- `rounding-precision`: 11
- `setup-reversed-order`: 2
- `setup-wrong-operation`: 13
- `shift-direction`: 4
- `sign-slip`: 146
- `special-case-mixup`: 17
- `square-binomial`: 6
- `substituted-same-equation`: 2
- `vertex-sign`: 7
- `word-setup`: 27
- `zero-product`: 21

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
| `sys-substitution` | checkable | every step |
| `sys-elimination` | checkable | every step |
| `sys-number-of-solutions` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `sys-create` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `sys-linquad-solve` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-evaluate` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-avg-rate` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-piecewise` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `linf-slope-points` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `linf-horizontal-vertical` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `linf-point-on-line` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `linf-graph-intercepts` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `linf-write-equation` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `linf-model` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-interpret-params` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-evaluate` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-write-context` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-solve-table-graph` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `seq-identify-type` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `seq-arith-term` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `seq-arith-write` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `seq-arith-find-n` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `seq-geom-term` | partial | every line is checked against the line before it; the final form is what the engine can judge |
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
| `stat-mean-median` | checkable | every step |
| `stat-two-way-table` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `stat-conditional-association` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `stat-regression-line` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `found-classify-rational` | checkable | every step |
| `found-write-expression` | checkable | every step |
| `num-accuracy` | checkable | every step |
| `num-classify-sum-product` | checkable | every step |
| `lin-formula-rearrange` | checkable | every step |
| `lin-literal-coef` | checkable | every step |
| `sys-create-ineq` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-is-function` | checkable | every step |
| `func-transform-vertical` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-transform-horizontal` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-transform-stretch` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-linear-or-exp-table` | checkable | every step |
| `exp-linear-or-exp-context` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-write-points` | checkable | every step |
| `seq-geom-write` | checkable | every step |
| `quad-vertex-form-read` | checkable | every step |
| `quad-vertex-form-convert` | checkable | every step |
| `stat-dot-plot-histogram` | checkable | every step |
| `stat-five-number-iqr` | checkable | every step |
| `stat-box-plot` | checkable | every step |
| `stat-std-dev` | checkable | every step |
| `stat-shape-center` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `stat-scatter-association` | checkable | every step |
| `stat-correlation-r` | checkable | every step |

## A random sample of problems

- **pool-found-perfect-square-roots-6** (found-perfect-square-roots, level 2): Simplify 3√36
  - solution: 3 · 6 → 18
  - sample with `arithmetic` at line 1: √108
- **pool-num-classify-sum-product-8** (num-classify-sum-product, level 3): Classify √2 · √14
  - solution: irrational
  - sample with `other` at line 1: rational
- **pool-expr-factor-structure-3** (expr-factor-structure, level 1): Factor x⁴ + 3x² + 2
  - solution: (x² + 1)(x² + 2)
  - sample with `exponent-rules` at line 1: (x + 1)(x + 2)
- **pool-found-powers-1** (found-powers, level 1): A square tile is 8 cm on each side. What is its area, in square centimeters? [target: Simplify 8²]
  - solution: 8² → 64
  - sample with `arithmetic` at line 2: 8² → 16
  - Spanish: Una loseta cuadrada mide 8 cm de lado. ¿Cuál es su área, en centímetros cuadrados?
- **pool-lin-justify-steps-1** (lin-justify-steps, level 1): Jo saves her whole allowance of a dollars a week. After 8 weeks she has $48. Find a, and name the property you use. [target: Solve 8a = 48]
  - solution: 8a = 48 → a = 6
  - sample with `inverse-operation` at line 2: 8a = 48 → a = 40
  - Spanish: Jo ahorra toda su mesada de a dólares por semana. Después de 8 semanas tiene $48. Halla a y di qué propiedad usas.
- **pool-linf-write-equation-7** (linf-write-equation, level 3): A line passes through (1, 3) and (2, 8). Each point gives an equation in y = mx + b. Find m and b. [target: Solve the system: 3 = m + b and 8 = 2m + b]
  - solution: 5 = m → m = 5 → 3 = 5 + b → b = −2
  - sample with `move-term-sign` at line 4: 5 = m → m = 5 → 3 = 5 + b → b = 8
  - Spanish: Una recta pasa por (1, 3) y (2, 8). Cada punto da una ecuación en y = mx + b. Halla m y b.
- **pool-quad-sqrt-solve-9** (quad-sqrt-solve, level 3): Solve x² + 15 = 6
  - solution: x² = −9 → no real solution
  - sample with `sign-slip` at line 2: x² = −9 → x = ±3
- **pool-num-rationalize-8** (num-rationalize, level 3): Simplify √5/√2
  - solution: √10/2
  - sample with `arithmetic` at line 1: √10/4
- **pool-stat-mean-median-8** (stat-mean-median, level 3): Simplify (23 + 40 + 32 + 37 + 13 + 35)/6
  - solution: 180/6 → 30
  - sample with `arithmetic` at line 1: 180/5
- **pool-seq-identify-type-4** (seq-identify-type, level 2): A sequence is 2, 8, 32, 128, … Each term is multiplied by the same number. Find the common ratio, the second term divided by the first. [target: Simplify 8/2]
  - solution: 8/2 → 4
  - sample with `add-vs-multiply` at line 2: 8/2 → 6
  - Spanish: Una sucesión es 2, 8, 32, 128, … Cada término se multiplica por el mismo número. Halla la razón común, el segundo término entre el primero.
- **pool-expr-square-binomial-6** (expr-square-binomial, level 2): Simplify (x − 6)²
  - solution: (x − 6)(x − 6) → x² − 12x + 36
  - sample with `sign-slip` at line 2: (x − 6)(x − 6) → x² − 12x − 36
- **pool-expr-poly-product-2** (expr-poly-product, level 1): Simplify (x + 3)(x² + 3x + 6)
  - solution: x³ + 3x² + 6x + 3x² + 9x + 18 → x³ + 6x² + 15x + 18
  - sample with `distribute-partial` at line 1: x³ + 3x² + 6x + 3
- **pool-expr-mono-times-poly-5** (expr-mono-times-poly, level 2): Simplify 5x(3x − 5)
  - solution: 15x² − 25x
  - sample with `distribute-partial` at line 1: 15x² − 5x
- **pool-quad-factor-solve-9** (quad-factor-solve, level 3): Solve x² − 6x − 27 = 0
  - solution: (x + 3)(x − 9) = 0 → x = −3 or x = 9
  - sample with `factoring` at line 1: (x − 3)(x + 9) = 0 → x = 3 or x = -9
- **pool-lin-combine-first-5** (lin-combine-first, level 2): Solve 9x + 9 − 7x = 13
  - solution: 2x + 9 = 13 → 2x = 4 → x = 2
  - sample with `sign-slip` at line 1: 16x + 9 = 13 → 16x = 4 → x = 1/4
- **pool-expr-factor-dos-3** (expr-factor-dos, level 1): Factor x² − 16
  - solution: (x + 4)(x − 4)
  - sample with `sign-slip` at line 1: (x − 4)(x − 4)
- **pool-stat-two-way-table-7** (stat-two-way-table, level 3): In a survey of 40 people, 10 are adults who prefer tea. Write that joint relative frequency, 10 out of 40, as a decimal. [target: Simplify 10/40]
  - solution: 10/40 → 0.25
  - sample with `arithmetic` at line 2: 10/40 → 4
  - Spanish: En una encuesta de 40 personas, 10 son adultos que prefieren té. Escribe esa frecuencia relativa conjunta, 10 de 40, como decimal.
- **pool-expr-mult-monomials-5** (expr-mult-monomials, level 2): Simplify 2x³ · −2x³
  - solution: −4x^6
  - sample with `sign-slip` at line 1: 4x^6
- **pool-stat-box-plot-1** (stat-box-plot, level 1): Eight bean plants grew 21, 4, 24, 8, 26, 20, 16, 12 cm. Make a box plot of the heights. What is the IQR? [target: Make a box plot of 21, 4, 24, 8, 26, 20, 16, 12. Find the IQR.]
  - solution: 4, 8, 12, 16, 20, 21, 24, 26 → Q1 = 10, Q3 = 22.5 → IQR = 22.5 − 10 = 12.5
  - sample with `iqr-vs-range` at line 3: 4, 8, 12, 16, 20, 21, 24, 26 → Q1 = 10, Q3 = 22.5 → IQR = 26 − 4 = 22
  - Spanish: Ocho plantas de frijol crecieron 21, 4, 24, 8, 26, 20, 16, 12 cm. Haz un diagrama de caja de las alturas. ¿Cuál es el rango intercuartílico?
- **pool-quad-vertex-form-read-6** (quad-vertex-form-read, level 2): What is the vertex of g(x) = −(x + 5)² − 7?
  - solution: (−5, −7)
  - sample with `sign-slip` at line 1: (−5, 7)
- **pool-stat-scatter-association-3** (stat-scatter-association, level 1): Make a scatter plot of (3, 31), (5, 27), (7, 22), (9, 13), (11, 7), (13, 4). Describe the association.
  - solution: negative association
  - sample with `association-sign` at line 1: positive association
- **pool-expr-mono-times-poly-9** (expr-mono-times-poly, level 3): Simplify 3x(x² − 4x + 1)
  - solution: 3x³ − 12x² + 3x
  - sample with `distribute-partial` at line 1: 3x³ − 12x² + x
- **pool-expr-exp-rewrite-3** (expr-exp-rewrite, level 1): Simplify 2³ · 2²
  - solution: 2^5 → 32
  - sample with `exponent-rules` at line 1: 2^6 → 64
- **pool-found-fraction-add-sub-4** (found-fraction-add-sub, level 2): A recipe uses 1/2 cup of flour for the dough and 1/4 cup for dusting. How much flour is that in all? [target: Simplify 1/2 + 1/4]
  - solution: 1/2 + 1/4 → 2/4 + 1/4 → 3/4
  - sample with `add-across-fractions` at line 2: 1/2 + 1/4 → 1/3
  - Spanish: Una receta usa 1/2 de taza de harina para la masa y 1/4 de taza para espolvorear. ¿Cuánta harina es en total?

## Every hint text

The built-in hints of every mistake id planted in the pool (question, nudge, example; English, then the Spanish from src/strings.js):

- `add-across-fractions` (Added the tops and the bottoms):
  - Can you add two fractions when their bottoms are different? What has to match first?
  - In {n}, give both fractions the same bottom first. Then add only the tops.
  - undefined
  - ¿Se pueden sumar dos fracciones cuando los de abajo son distintos? ¿Qué tiene que coincidir primero?
  - En {n}, dale a las dos fracciones el mismo número de abajo primero. Luego suma solo los de arriba.
- `add-vs-multiply` (Added the change when it should be multiplied, or the reverse):
  - Is the change added or multiplied each time?
  - In {n}, the same amount each time means add. Doubling or a percent each time means multiply.
  - undefined
  - ¿El cambio se suma o se multiplica cada vez?
  - En {n}, la misma cantidad cada vez significa sumar. Duplicar o un porcentaje cada vez significa multiplicar.
- `arithmetic` (Arithmetic slip):
  - Check the arithmetic in {n}. What do you get if you work that part out again slowly?
  - Redo the calculation in {n} on the side of your paper, one operation at a time.
  - undefined
  - Revisa el cálculo en {n}. ¿Qué te da si haces esa parte otra vez despacio?
  - Vuelve a hacer el cálculo de {n} al lado de tu hoja, una operación a la vez.
- `association-sign` (Mixed up a positive and a negative association):
  - As x gets bigger, do the y values go up or down?
  - In {n}, look at the points from left to right. Going up means positive, and going down means negative.
  - undefined
  - Cuando x crece, ¿los valores de y suben o bajan?
  - En {n}, mira los puntos de izquierda a derecha. Si suben es positiva, y si bajan es negativa.
- `combine-unlike` (Combined unlike terms):
  - Are the terms you combined in {n} the same kind? Which terms are like terms?
  - In {n}, only terms with the same variable part (like 3x and 2x) can be combined.
  - undefined
  - ¿Los términos que juntaste en {n} son del mismo tipo? ¿Cuáles son términos semejantes?
  - En {n}, solo se combinan términos con la misma parte de variable (como 3x y 2x).
- `complete-square-half` (Used b instead of half of b when completing the square):
  - To make x² + bx a perfect square, you add the square of half of b. What is half of the number in front of x?
  - In {n}, look at the number inside the parentheses. Squaring (x + d) gives a middle term of 2d times x, so d is half of that number.
  - undefined
  - Para que x² + bx sea un cuadrado perfecto, sumas el cuadrado de la mitad de b. ¿Cuál es la mitad del número que va con x?
  - En {n}, mira el número dentro del paréntesis. Al elevar (x + d) al cuadrado, el término del medio es 2d por x, así que d es la mitad de ese número.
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
- `elimination-alignment` (Added or subtracted equations without lining up like terms):
  - When you add two equations, which terms can be combined with each other?
  - In {n}, line up x with x, y with y, and numbers with numbers before you add or subtract.
  - undefined
  - Cuando sumas dos ecuaciones, ¿qué términos se pueden combinar entre sí?
  - En {n}, alinea x con x, y con y, y números con números antes de sumar o restar.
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
- `freq-vs-value` (Mixed up a data value with how many times it appears):
  - The mode is a data value, not a count. Which value shows up most often?
  - In {n}, give the value with the tallest stack of dots, not the number of dots in it.
  - undefined
  - La moda es un valor de los datos, no una cuenta. ¿Qué valor aparece más veces?
  - En {n}, da el valor con la columna de puntos más alta, no la cantidad de puntos que tiene.
- `growth-factor-rate` (Used the percent rate instead of the growth factor):
  - If something grows by 10% each time, what do you multiply by?
  - In {n}, growing by a rate r means multiplying by 1 + r. Shrinking by r means multiplying by 1 − r.
  - undefined
  - Si algo crece un 10% cada vez, ¿por cuánto multiplicas?
  - En {n}, crecer en una tasa r significa multiplicar por 1 + r. Bajar en r significa multiplicar por 1 − r.
- `histogram-bin-edge` (Counted a value on the edge of an interval in the interval next to it):
  - Which values sit right on the edge of the interval? Which interval does each one belong to?
  - In {n}, check each value at the ends of the interval again. Count it in the interval whose numbers include it.
  - undefined
  - ¿Qué valores están justo en el borde del intervalo? ¿A qué intervalo pertenece cada uno?
  - En {n}, revisa otra vez cada valor en los extremos del intervalo. Cuéntalo en el intervalo cuyos números lo incluyen.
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
- `inverse-operation` (Used an opposite operation that doesn’t undo the step):
  - What operation connects the number to x, and which operation undoes it?
  - In {n}, the number is multiplied or divided with x. Did you undo it with the opposite operation?
  - undefined
  - ¿Qué operación une el número con la x, y qué operación la deshace?
  - En {n}, el número multiplica o divide a la x. ¿Lo deshiciste con la operación opuesta?
- `iqr-vs-range` (Found the range instead of the IQR):
  - The IQR uses the quartiles, not the smallest and largest values. Which two numbers does it subtract?
  - In {n}, take Q1 away from Q3 instead of the minimum from the maximum.
  - undefined
  - El rango intercuartílico usa los cuartiles, no el valor más pequeño y el más grande. ¿Qué dos números resta?
  - En {n}, resta Q1 de Q3 en lugar del mínimo del máximo.
- `less-than-order` (Wrote a “less than” subtraction in reverse order):
  - In “less than” and “subtracted from”, the number said first is the one taken away. Which number is taken away in {n}?
  - Read the words again: “5 less than a number” means start with the number, then take 5 away. Check the order in {n}.
  - undefined
  - En “menos que” y “restado de”, el número que se dice primero es el que se quita. ¿Qué número se quita en {n}?
  - Lee otra vez: “5 menos que un número” significa empezar con el número y luego quitar 5. Revisa el orden en {n}.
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
- `median-unsorted` (Took the middle number without putting the data in order first):
  - Is the list in order from least to greatest? The median is the middle of the ordered list.
  - Write the values from least to greatest before {n}. Then find the middle one.
  - undefined
  - ¿La lista está ordenada de menor a mayor? La mediana es el valor del medio de la lista ordenada.
  - Escribe los valores de menor a mayor antes de {n}. Luego busca el del medio.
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
  - What is (−3)² compared with −3²? Which one is b² when b is −3?
  - In {n}, b² is always positive or zero. Put the number for b in parentheses before you square it.
  - undefined
  - ¿Cuánto es (−3)² comparado con −3²? ¿Cuál de los dos es b² cuando b es −3?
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
- `other` (Other or unclear):
  - Compare {n} with {p}. What changed, and was that change allowed?
  - Redo the step from {p} to {n} slowly, doing the same thing to both sides. Which part comes out different?
  - undefined
  - Compara {n} con {p}. ¿Qué cambió, y estaba permitido ese cambio?
  - Rehaz el paso de {p} a {n} despacio, haciendo lo mismo en los dos lados. ¿Qué parte sale diferente?
- `population-sd` (Mixed up the sample and the population standard deviation):
  - Does the problem ask for the sample or the population standard deviation? The sample one divides by one less than the count.
  - In {n}, check what you divided by. Use s for a sample and σ for a population, the one the problem names.
  - undefined
  - ¿El problema pide la desviación estándar muestral o la poblacional? La muestral divide entre uno menos que la cantidad de datos.
  - En {n}, revisa entre qué dividiste. Usa s para una muestra y σ para una población, la que nombra el problema.
- `quartile-include-median` (Counted the median in both halves when finding Q1 and Q3):
  - When the list has an odd number of values, is the middle value part of either half?
  - In {n}, leave the median out of both halves. Then find the middle of each half.
  - undefined
  - Cuando la lista tiene una cantidad impar de valores, ¿el valor del medio está en alguna de las mitades?
  - En {n}, deja la mediana fuera de las dos mitades. Luego busca el medio de cada mitad.
- `r-sign-strength` (Read a negative r as a weak correlation):
  - Strength depends on how close r is to 1 or to −1. How close is this r to −1?
  - In {n}, look at the size of r without its sign. Close to 1 means strong, and close to 0 means weak.
  - undefined
  - La fuerza depende de qué tan cerca está r de 1 o de −1. ¿Qué tan cerca está esta r de −1?
  - En {n}, mira el tamaño de r sin su signo. Cerca de 1 es fuerte, y cerca de 0 es débil.
- `rate-start-swap` (Mixed up the starting amount and the amount that changes):
  - What is the starting amount? What changes each time?
  - In {n}, the starting amount appears once. The amount that changes each time goes with the letter.
  - undefined
  - ¿Cuál es la cantidad inicial? ¿Qué cambia cada vez?
  - En {n}, la cantidad inicial aparece una vez. La cantidad que cambia cada vez va con la letra.
- `rounding-precision` (Rounded too early or to another place):
  - Which place does the problem ask you to round to? Look at the digit just to the right of that place.
  - In {n}, keep every digit until the last line. Then round once, to the place the problem asks for.
  - undefined
  - ¿A qué lugar pide redondear el problema? Mira el dígito justo a la derecha de ese lugar.
  - En {n}, conserva todos los dígitos hasta la última línea. Luego redondea una sola vez, al lugar que pide el problema.
- `setup-reversed-order` (Wrote a subtraction in reverse order):
  - When you subtract A from B, which one do you start with? Check the order in {n}.
  - “Subtract A from B” means B − A. In {n}, put the expression that comes after “from” first.
  - undefined
  - Cuando restas A de B, ¿con cuál empiezas? Revisa el orden en {n}.
  - “Resta A de B” significa B − A. En {n}, pon primero la expresión que va después de “de”.
- `setup-wrong-operation` (Used an operation that doesn’t match the words):
  - Does the story make the amount go up or go down?
  - In {n}, check the sign in front of the amount that changes each time.
  - undefined
  - ¿La historia hace que la cantidad suba o baje?
  - En {n}, revisa el signo delante de la cantidad que cambia cada vez.
- `shift-direction` (Shifted the graph the opposite way for f(x + k)):
  - For f(x + k), which x makes x + k equal 0? Is that x to the left or to the right of 0?
  - In {n}, check the sign that goes with k. Put x + k in for x just as it is written, then look again.
  - undefined
  - En f(x + k), ¿qué x hace que x + k sea 0? ¿Esa x está a la izquierda o a la derecha del 0?
  - En {n}, revisa el signo que va con k. Pon x + k en lugar de x tal como está escrito y vuelve a mirar.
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
- `substituted-same-equation` (Put the expression back into the equation it came from):
  - Which equation did your expression come from? What happens if you put it into the other equation instead?
  - {n} is true, but it can’t help you find a value. Put the expression into the other equation.
  - undefined
  - ¿De qué ecuación salió tu expresión? ¿Qué pasa si la pones en la otra ecuación?
  - {n} es verdadera, pero no te ayuda a encontrar un valor. Pon la expresión en la otra ecuación.
- `vertex-sign` (Read the vertex with the sign of h flipped):
  - What value of x makes the parentheses equal zero?
  - In {n}, check the sign of each number in the point. Compare it with the function in {p}.
  - undefined
  - ¿Qué valor de x hace que el paréntesis sea cero?
  - En {n}, revisa el signo de cada número del punto. Compáralo con la función en {p}.
- `word-setup` (Equation doesn’t match the story):
  - What is the starting amount, and what changes each time?
  - Is the change added or multiplied? Check that {n} uses each number from the story in the right place.
  - undefined
  - ¿Cuál es la cantidad inicial, y qué cambia cada vez?
  - ¿El cambio se suma o se multiplica? Revisa que {n} use cada número de la historia en el lugar correcto.
- `zero-product` (Solved the factors with the sign flipped):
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
- **expr-divide-monomials**, easy: Simplify (4x^5) ÷ (2x³)
  - 2x² (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-divide-monomials**, typical: Simplify 4x^6/(2x⁴)
  - 2x² (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-divide-monomials**, harder: Simplify (4x²) ÷ (2x²)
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
- **sys-substitution**, easy: Solve the system: y = x + 3 and x + 2y = 21
  - 1x + 2(x + 3) = 21 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 3x + 6 = 21 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 3x = 15 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 1(5) + 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 8 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-substitution**, typical: Solve the system: y = 3x − 3 and 4x − y = 8
  - 4x − 1(3x − 3) = 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 4x − 3x + 3 = 8 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x + 3 = 8 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 3(5) − 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 12 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-substitution**, harder: Solve the system: x + y = 6 and 3x + 2y = 15
  - x = 6 − y (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 3(6 − y) + 2y = 15 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 18 − 3y + 2y = 15 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 18 − y = 15 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - −y = −3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-elimination**, easy: Solve the system: x + y = 4 and 2x − y = 14
  - 3x = 18 (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - x = 6 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 1(6) + 1y = 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 1y = −2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - y = −2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-elimination**, typical: Solve the system: 2x + 2y = 16 and 2x + 4y = 24
  - 2y = 8 (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - y = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 2x + 2(4) = 16 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 2x = 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-elimination**, harder: Solve the system: 2x + 3y = 20 and 3x − 2y = 4
  - 4x + 6y = 40 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 9x − 6y = 12 (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - 13x = 52 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 2(4) + 3y = 20 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 3y = 12 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - y = 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-number-of-solutions**, easy: Solve the system: y = 4x + 5 and y = x + 8
  - 4x + 5 = x + 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 5 = −3x + 8 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - -3 = −3x (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = 1 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 9 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-number-of-solutions**, typical: Solve the system: y = 2x + 3 and y = 4x + 1
  - 2x + 3 = 4x + 1 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 3 = 2x + 1 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 2 = 2x (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = 1 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-number-of-solutions**, harder: Solve the system: y = x + 12 and y = 3x + 6
  - x + 12 = 3x + 6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 12 = 2x + 6 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 6 = 2x (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - y = 15 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-create**, easy: Solve the system: a + c = 11 and 8a + 6c = 84
  - a + c = 11 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 8a + 6c = 84 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - a = 11 − c (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 8(11 − c) + 6c = 84 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 88 − 2c = 84 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - c = 2 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - a = 9 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-create**, typical: Solve the system: l = w + 1 and 2l + 2w = 14
  - l = w + 1 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 2l + 2w = 14 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 2(w + 1) + 2w = 14 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 4w + 2 = 14 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 4w = 12 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - w = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - l = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-create**, harder: Solve the system: a + b = 10 and 14a + 10b = 108
  - a + b = 10 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 14a + 10b = 108 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - a = 10 − b (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 14(10 − b) + 10b = 108 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - 140 + -4b = 108 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - b = 8 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - a = 2 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **sys-linquad-solve**, easy: Solve x² = 2x + 3
  - x² − 2x − 3 = 0 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - (x − 3)(x + 1) = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 3 or x = −1 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **sys-linquad-solve**, typical: Solve x² = 6x − 5
  - x² − 6x + 5 = 0 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - (x − 1)(x − 5) = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 1 or x = 5 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **sys-linquad-solve**, harder: Solve x² + 1 = x + 3
  - x² − x − 2 = 0 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - (x + 1)(x − 2) = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = −1 or x = 2 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **func-evaluate**, easy: Evaluate 5x + 8 for x = 3
  - 5(3) + 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 23 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-evaluate**, typical: Evaluate 2x + 6 for x = 2
  - 2(2) + 6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 10 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-evaluate**, harder: Evaluate 3x² + 5x for x = −4
  - 3(−4)² + 5(−4) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 48 − 20 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 28 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-avg-rate**, easy: Simplify (32 − 2)/(6 − 1)
  - 30/5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 6 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-avg-rate**, typical: Simplify (7 − 22)/(5 − 2)
  - −15/3 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - −5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-avg-rate**, harder: Simplify (8 − 5)/(6 − 0)
  - 3/6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 1/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-piecewise**, easy: Evaluate 4x − 4 for x = 8
  - 4(8) − 4 (compare: Look at two values or features and say how they differ. / Mira dos valores o características y di en qué se diferencian.)
  - 28 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **func-piecewise**, typical: Evaluate 5x − 4 for x = 6
  - 5(6) − 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 26 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-piecewise**, harder: Simplify 5 + 1(5 − 1)
  - 5 + 1(4) (compare: Look at two values or features and say how they differ. / Mira dos valores o características y di en qué se diferencian.)
  - 9 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **linf-slope-points**, easy: Simplify (21 − 1)/(5 − 1)
  - 20/4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-slope-points**, typical: Simplify (1 − 7)/(4 − 2)
  - −6/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - −3 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-slope-points**, harder: Simplify (2 − (−3))/(−2 − (−4))
  - 5/2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **linf-horizontal-vertical**, easy: Simplify (6 − 6)/(6 − 2)
  - 0/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 0 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-horizontal-vertical**, typical: Simplify (−8 − (−8))/(3 − (−2))
  - 0/5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 0 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-horizontal-vertical**, harder: Simplify (35 − 35)/(7 − 3)
  - 0/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 0 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-point-on-line**, easy: Evaluate 5x + 2 for x = 5
  - 5(5) + 2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 27 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **linf-point-on-line**, typical: Evaluate 5x + 3 for x = −2
  - 5(−2) + 3 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - −10 + 3 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - −7 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **linf-point-on-line**, harder: Simplify 3(6) + 4(5)
  - 18 + 20 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 38 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-graph-intercepts**, easy: Solve 3x + 5(0) = 15
  - 3x = 15 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **linf-graph-intercepts**, typical: Solve 3x − 4(0) = 15
  - 3x = 15 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **linf-graph-intercepts**, harder: Solve 0 = 3x − 15
  - 15 = 3x (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 5 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **linf-write-equation**, easy: Solve −6 = 2(1) + b
  - −6 = 2 + b (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - b = −8 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **linf-write-equation**, typical: Solve −4 = −2(4) + b
  - −4 = −8 + b (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - b = 4 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **linf-write-equation**, harder: Solve the system: 15 = 2m + b and 30 = 5m + b
  - 15 = 3m (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - m = 5 (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - 15 = 10 + b (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - b = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **linf-model**, easy: Evaluate 25 + 7g for g = 9
  - 25 + 7(9) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 25 + 63 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 88 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-model**, typical: Solve 50 + 26h = 128
  - 26h = 78 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - h = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **linf-model**, harder: Evaluate 100 − 10t for t = 6
  - 100 − 10(6) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 100 − 60 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 40 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **exp-interpret-params**, easy: Simplify (1.18 − 1) · 100
  - 0.18 · 100 (percent-decimal: Divide the percent by 100 before you multiply. / Divide el porcentaje entre 100 antes de multiplicar.)
  - 18 (percent-decimal: Divide the percent by 100 before you multiply. / Divide el porcentaje entre 100 antes de multiplicar.)
- **exp-interpret-params**, typical: Simplify (1 − 0.88) · 100
  - 0.12 · 100 (percent-decimal: Divide the percent by 100 before you multiply. / Divide el porcentaje entre 100 antes de multiplicar.)
  - 12 (percent-decimal: Divide the percent by 100 before you multiply. / Divide el porcentaje entre 100 antes de multiplicar.)
- **exp-interpret-params**, harder: Simplify 1 + 3/100
  - 1 + 0.03 (percent-decimal: Divide the percent by 100 before you multiply. / Divide el porcentaje entre 100 antes de multiplicar.)
  - 1.03 (percent-decimal: Divide the percent by 100 before you multiply. / Divide el porcentaje entre 100 antes de multiplicar.)
- **exp-evaluate**, easy: Evaluate 1000(0.8)^t for t = 2
  - 1000(0.8)² (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 1000(0.64) (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 640 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-evaluate**, typical: Evaluate 1000(0.8)^x for x = 2
  - 1000(0.8)² (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 1000(0.64) (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 640 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-evaluate**, harder: Simplify 40(1.5)²
  - 40(2.25) (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 90 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
- **exp-write-context**, easy: Solve 10(3)^d = 810
  - 3^d = 81 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - d = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-write-context**, typical: Solve 60(3)^d = 1620
  - 3^d = 27 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - d = 3 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-write-context**, harder: Solve 3840(0.5)^t = 480
  - 0.5^t = 0.125 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - t = 3 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-solve-table-graph**, easy: Solve 25(3)^d = 2025
  - 3^d = 81 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - d = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-solve-table-graph**, typical: Solve 6(3)^m = 486
  - 3^m = 81 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - m = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-solve-table-graph**, harder: Solve 1000(0.5)^h = 62.5
  - 0.5^h = 0.0625 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - h = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **seq-identify-type**, easy: Simplify 9 − 7
  - 2 (add-signed: Add or subtract numbers that may be negative. / Suma o resta números que pueden ser negativos.)
- **seq-identify-type**, typical: Simplify 20/4
  - 5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **seq-identify-type**, harder: Simplify 8/32
  - 1/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **seq-arith-term**, easy: Evaluate 2 + (n − 1)(7) for n = 14
  - 2 + (14 − 1)(7) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 2 + 13(7) (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 2 + 91 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 93 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **seq-arith-term**, typical: Evaluate 59 + (n − 1)(−6) for n = 7
  - 59 + (7 − 1)(−6) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 59 + 6(−6) (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
  - 59 − 36 (add-signed: Add or subtract numbers that may be negative. / Suma o resta números que pueden ser negativos.)
  - 23 (add-signed: Add or subtract numbers that may be negative. / Suma o resta números que pueden ser negativos.)
- **seq-arith-term**, harder: Evaluate 3n + 6 for n = 20
  - 3(20) + 6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 60 + 6 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 66 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **seq-arith-write**, easy: Simplify 4 + (n − 1)(7)
  - 4 + 7n − 7 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 7n − 3 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **seq-arith-write**, typical: Simplify 43 + (n − 1)(−9)
  - 43 − 9n + 9 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - −9n + 52 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **seq-arith-write**, harder: Simplify 6 + (n − 1)(3)
  - 6 + 3n − 3 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 3n + 3 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **seq-arith-find-n**, easy: Solve 6 + 6(n − 1) = 66
  - 6(n − 1) = 60 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - n − 1 = 10 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - n = 11 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **seq-arith-find-n**, typical: Solve 3 + 4(n − 1) = 19
  - 3 + 4n − 4 = 19 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 4n − 1 = 19 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 4n = 20 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - n = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **seq-arith-find-n**, harder: Solve 66 − 5(n − 1) = 41
  - −5(n − 1) = −25 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - n − 1 = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - n = 6 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **seq-geom-term**, easy: Evaluate 3(2)^(n − 1) for n = 6
  - 3(2)^(6 − 1) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 3(2)⁵ (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 3(32) (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 96 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **seq-geom-term**, typical: Evaluate 160(0.5)^(n − 1) for n = 3
  - 160(0.5)^(3 − 1) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 160(0.5)² (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 160(0.25) (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 40 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **seq-geom-term**, harder: Evaluate 2(−2)^(n − 1) for n = 3
  - 2(−2)^(3 − 1) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 2(−2)² (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - 2(4) (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
  - 8 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
- **quad-zero-product**, easy: Solve (x − 2)(x + 7) = 0
  - x − 2 = 0 or x + 7 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = 2 or x = −7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-zero-product**, typical: Solve x(x − 7) = 0
  - x = 0 or x + -7 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = 0 or x = 7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-zero-product**, harder: Solve (3x + 5)(4x − 7) = 0
  - 3x + 5 = 0 or 4x − 7 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - 3x = −5 or 4x = 7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = −5/3 or x = 7/4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **quad-factor-solve**, easy: Solve x² + 7x + 12 = 0
  - (x + 3)(x + 4) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −3 or x = −4 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-solve**, typical: Solve x² + x − 12 = 0
  - (x + 4)(x − 3) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −4 or x = 3 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-solve**, harder: Solve x² + 4x + 4 = 0
  - (x + 2)(x + 2) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −2 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-rearrange**, easy: Solve x² − 2x = 8
  - x² − 2x − 8 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 2)(x − 4) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −2 or x = 4 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-rearrange**, typical: Solve x² + 8x + 4 = 3x
  - x² + 5x + 4 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 1)(x + 4) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −1 or x = −4 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-rearrange**, harder: Solve x(x − 3) = 40
  - x² − 3x = 40 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² − 3x − 40 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 5)(x − 8) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −5 or x = 8 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, easy: Solve 2x² + 14x = 0
  - 2x(x + 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 0 or x = −7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, typical: Solve 3x² − 15x + 18 = 0
  - x² − 5x + 6 = 0 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - (x − 2)(x − 3) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 2 or x = 3 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, harder: Solve −3x² + 21x = 0
  - −3x(x − 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 0 or x = 7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-a-not-1**, easy: Solve 2x² − x − 1 = 0
  - (2x + 1)(x − 1) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −1/2 or x = 1 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-a-not-1**, typical: Solve 3x² − 5x − 2 = 0
  - (3x + 1)(x − 2) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 3x = −1 or x = 2 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = −1/3 or x = 2 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
- **quad-factor-a-not-1**, harder: Solve 6x² + 11x + 4 = 0
  - (2x + 1)(3x + 4) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −1/2 or x = −4/3 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-zeros-factors**, easy: Solve (x − 4)(x + 2) = 0
  - x = 4 or x = −2 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-zeros-factors**, typical: Solve x² + 2x − 8 = 0
  - (x + 4)(x − 2) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −4 or x = 2 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-zeros-factors**, harder: Solve (5x − 4)(x + 3) = 0
  - 5x − 4 = 0 or x + 3 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = 4/5 or x = −3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-sqrt-solve**, easy: Solve x² = 121
  - x = ±11 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-sqrt-solve**, typical: Solve 6x² = 24
  - x² = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica o divide los dos lados por el mismo número.)
  - x = ±2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-sqrt-solve**, harder: Solve x² = 80
  - x = ±√80 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = ±4√5 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-sqrt-binomial**, easy: Solve (x − 5)² = 49
  - x − 5 = ±7 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = 12 or x = −2 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-sqrt-binomial**, typical: Solve (x − 2)² − 6 = 30
  - (x − 2)² = 36 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x − 2 = ±6 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = 8 or x = −4 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-sqrt-binomial**, harder: Solve (x + 6)² = 3
  - x + 6 = ±√3 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = −6 ± √3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, easy: Solve x² + 10x = 24
  - x² + 10x + 25 = 49 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x + 5)² = 49 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x + 5 = ±7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 2 or x = −12 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, typical: Solve x² − 4x = 21
  - x² − 4x + 4 = 25 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x − 2)² = 25 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x − 2 = ±5 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 7 or x = −3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, harder: Solve x² + 6x = −7
  - x² + 6x + 9 = 2 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x + 3)² = 2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x + 3 = ±√2 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = −3 ± √2 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-formula-rational**, easy: Solve x² − 4x − 12 = 0
  - x = (4 ± √((−4)² − 4(1)(−12)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (4 ± √64)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = (4 ± 8)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = 6 or x = −2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-rational**, typical: Solve 3x² − 11x − 4 = 0
  - x = (11 ± √((−11)² − 4(3)(−4)))/(2(3)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (11 ± √169)/6 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = (11 ± 13)/6 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = −1/3 or x = 4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-rational**, harder: Solve 2x² + 13x + 15 = 0
  - x = (−13 ± √(13² − 4(2)(15)))/(2(2)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (−13 ± √49)/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = (−13 ± 7)/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = −3/2 or x = −5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-irrational**, easy: Solve x² + x − 1 = 0
  - x = (−1 ± √(1² − 4(1)(−1)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (−1 ± √5)/2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
- **quad-formula-irrational**, typical: Solve x² − 4x − 1 = 0
  - x = (4 ± √((−4)² − 4(1)(−1)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (4 ± √20)/2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = (4 ± 2√5)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = 2 ± √5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-formula-irrational**, harder: Solve x² + 6x + 6 = 0
  - x = (−6 ± √(6² − 4(1)(6)))/(2(1)) (quadratic-formula: Put a, b and c into the formula, signs included. / Pon a, b y c en la fórmula, con sus signos.)
  - x = (−6 ± √12)/2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = (−6 ± 2√3)/2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - x = −3 ± √3 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-discriminant**, easy: Simplify (−4)² − 4(2)(1)
  - 16 − 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 8 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **quad-discriminant**, typical: Simplify (7)² − 4(3)(−4)
  - 49 + 48 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 97 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **quad-discriminant**, harder: Simplify (1)² − 4(4)(6)
  - 1 − 96 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - −95 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **quad-axis-vertex**, easy: Simplify −(−8)/(2 · 1)
  - 8/2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-axis-vertex**, typical: Simplify −(−7)/(2 · 3)
  - 7/6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 7/6 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-axis-vertex**, harder: Evaluate x² − 6x + 1 for x = 3
  - (3)² − 6(3) + 1 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 9 − 18 + 1 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
  - −8 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **quad-create-equation**, easy: Solve x(x + 4) = 21
  - x² + 4x = 21 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² + 4x − 21 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 7)(x − 3) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 3 or x = −7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-create-equation**, typical: Solve x(x + 1) = 42
  - x² + x = 42 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² + x − 42 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 7)(x − 6) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 6 or x = −7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-create-equation**, harder: Solve x(x + 3) = 54
  - x² + 3x = 54 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - x² + 3x − 54 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 9)(x − 6) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 6 or x = −9 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **stat-mean-median**, easy: Simplify (71 + 78 + 98 + 93)/4
  - 340/4 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - 85 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **stat-mean-median**, typical: Simplify (4 + 8 + 13 + 19 + 1)/5
  - 45/5 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - 9 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **stat-mean-median**, harder: Simplify (21 + 26 + 11 + 32 + 14 + 28)/6
  - 132/6 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - 22 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **stat-two-way-table**, easy: Simplify 5/50
  - 1/10 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-two-way-table**, typical: Simplify (13 + 20)/60
  - 33/60 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - 11/20 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-two-way-table**, harder: Simplify 20/50
  - 0.4 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-conditional-association**, easy: Simplify 6/20
  - 3/10 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-conditional-association**, typical: Simplify 6/36
  - 1/6 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-conditional-association**, harder: Simplify 4/20
  - 0.2 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-regression-line**, easy: Evaluate 3.5x + 4 for x = 6
  - 3.5(6) + 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 21 + 4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 25 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **stat-regression-line**, typical: Evaluate 3.25x + 4.1 for x = 12
  - 3.25(12) + 4.1 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 39 + 4.1 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 43.1 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **stat-regression-line**, harder: Evaluate 60 − 0.5x for x = 8
  - 60 − 0.5(8) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 60 − 4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 56 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **found-write-expression**, easy: Write an expression for 11 less than a number
  - n − 11 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
- **found-write-expression**, typical: Write an expression for 13 less than 5 times a number
  - 5n − 13 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
- **found-write-expression**, harder: Write an expression for 5 times the sum of a number and 2
  - 5(n + 2) (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
  - 5n + 10 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
- **num-accuracy**, easy: Simplify (12 + 4) ÷ 7. Round to the nearest tenth.
  - 16 ÷ 7 (add-signed: Add or subtract numbers that may be negative. / Suma o resta números que pueden ser negativos.)
  - 2.3 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **num-accuracy**, typical: Simplify 2.75 · 8 ÷ 6. Round to the nearest hundredth.
  - 22 ÷ 6 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
  - 3.67 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **num-accuracy**, harder: Solve x^2 = 12. Round to the nearest hundredth.
  - x = ±√12 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x ≈ ±3.46 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **func-transform-vertical**, easy: Simplify g(x) for f(x) = 2x − 9 and g(x) = f(x) − 8
  - g(x) = 2x − 9 − 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = 2x − 17 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **func-transform-vertical**, typical: Simplify g(x) for f(x) = x² − 4x + 8 and g(x) = f(x) − 3
  - g(x) = x² − 4x + 8 − 3 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = x² − 4x + 5 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **func-transform-vertical**, harder: Simplify g(x) for f(x) = 4x² + 5x − 1 and g(x) = f(x) − 2
  - g(x) = 4x² + 5x − 1 − 2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = 4x² + 5x − 3 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **func-transform-horizontal**, easy: Simplify g(x) for f(x) = 2x + 7 and g(x) = f(x + 3)
  - g(x) = 2(x + 3) + 7 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = 2x + 6 + 7 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - g(x) = 2x + 13 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **func-transform-horizontal**, typical: Simplify g(x) for f(x) = x² − 5 and g(x) = f(x + 4)
  - g(x) = (x + 4)² − 5 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = x² + 8x + 16 − 5 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - g(x) = x² + 8x + 11 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **func-transform-horizontal**, harder: Simplify g(x) for f(x) = x² + 6x + 9 and g(x) = f(x + 4)
  - g(x) = (x + 4)² + 6(x + 4) + 9 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = x² + 8x + 16 + 6x + 24 + 9 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - g(x) = x² + 14x + 49 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **func-transform-stretch**, easy: Simplify g(x) for f(x) = 6x − 1 and g(x) = 2f(x)
  - g(x) = 2(6x − 1) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = 12x − 2 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
- **func-transform-stretch**, typical: Simplify g(x) for f(x) = x² + 6x + 7 and g(x) = 3f(x)
  - g(x) = 3(x² + 6x + 7) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = 3x² + 18x + 21 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
- **func-transform-stretch**, harder: Simplify g(x) for f(x) = 6x² − 12x − 6 and g(x) = (1/3)f(x)
  - g(x) = (1/3)(6x² − 12x − 6) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = 2x² − 4x − 2 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
- **exp-write-points**, easy: Write an exponential function through (0, 8) and (1, 16)
  - b = 16/8 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - f(x) = 8(2)^x (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **exp-write-points**, typical: Write an exponential function for the table x: 0, 1, 2, 3; y: 11, 22, 44, 88
  - b = 22/11 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - y = 11(2)^x (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **exp-write-points**, harder: Write an exponential function for the table x: 0, 1, 2, 3; y: 162, 54, 18, 6
  - b = 54/162 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - y = 162(1/3)^x (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **seq-geom-write**, easy: Write an explicit formula for the geometric sequence 6, 30, 150, 750, …
  - r = 30/6 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - a_n = 6(5)^(n − 1) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **seq-geom-write**, typical: Write an explicit formula for the geometric sequence 7, −14, 28, −56, …
  - r = −14/7 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - a_n = 7(−2)^(n − 1) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **seq-geom-write**, harder: Write a recursive formula for the geometric sequence 5, 10, 20, 40, …
  - r = 10/5 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - a_1 = 5, a_n = 2a_(n − 1) (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
- **quad-vertex-form-read**, easy: Find the vertex of y = (x − 1)² + 4
  - (1, 4) (interpret: Explain what a number or a feature means in the situation. / Explica qué significa un número o una característica en la situación.)
- **quad-vertex-form-read**, typical: Find the vertex of y = 2(x − 3)² − 12
  - (3, −12) (interpret: Explain what a number or a feature means in the situation. / Explica qué significa un número o una característica en la situación.)
- **quad-vertex-form-read**, harder: Find the vertex of y = 11 − 5(x − 2)²
  - (2, 11) (interpret: Explain what a number or a feature means in the situation. / Explica qué significa un número o una característica en la situación.)
- **quad-vertex-form-convert**, easy: Rewrite in vertex form: y = x² − 8x + 19
  - y = (x² − 8x + 16) − 16 + 19 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - y = (x − 4)² + 3 (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
- **quad-vertex-form-convert**, typical: Rewrite in vertex form: y = x² + 8x + 7
  - y = (x² + 8x + 16) − 16 + 7 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - y = (x + 4)² − 9 (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
- **quad-vertex-form-convert**, harder: Rewrite in vertex form: f(x) = 2x² − 16x + 7
  - f(x) = 2(x² − 8x) + 7 (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
  - f(x) = 2(x² − 8x + 16) − 32 + 7 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - f(x) = 2(x − 4)² − 25 (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
- **stat-dot-plot-histogram**, easy: Make a dot plot of 8, 5, 9, 7, 7, 7, 7, 8. Find the mode.
  - 5, 7, 7, 7, 7, 8, 8, 9 (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - mode = 7 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-dot-plot-histogram**, typical: Make a dot plot of 16, 18, 14, 8, 20, 13, 14, 20, 13. Find the range.
  - 8, 13, 13, 14, 14, 16, 18, 20, 20 (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - range = 20 − 8 = 12 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-dot-plot-histogram**, harder: Make a dot plot of 11, 4, 7, 8, 17, 7, 15, 4, 14, 16. How many values are at least 11?
  - 4, 4, 7, 7, 8, 11, 14, 15, 16, 17 (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - 5 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-five-number-iqr**, easy: Find the first quartile of 27, 13, 26, 25, 12, 29, 4.
  - 4, 12, 13, 25, 26, 27, 29 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - lower half: 4, 12, 13 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - Q1 = 12 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-five-number-iqr**, typical: Find the interquartile range of 7, 36, 29, 8, 23, 22, 33, 6, 40.
  - 6, 7, 8, 22, 23, 29, 33, 36, 40 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - Q1 = 7.5, Q3 = 34.5 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - IQR = 34.5 − 7.5 = 27 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-five-number-iqr**, harder: Find the range and the interquartile range of 64, 49, 28, 46, 50, 13, 34, 15, 35, 62.
  - 13, 15, 28, 34, 35, 46, 49, 50, 62, 64 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - Q1 = 28, Q3 = 50 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - range = 64 − 13 = 51, IQR = 50 − 28 = 22 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-box-plot**, easy: Make a box plot of 13, 14, 26, 10, 17, 5, 11. Find the five-number summary.
  - 5, 10, 11, 13, 14, 17, 26 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - lower half: 5, 10, 11 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - min = 5, Q1 = 10, median = 13, Q3 = 17, max = 26 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-box-plot**, typical: Make a box plot of 25, 29, 16, 39, 26, 28, 30, 22, 15. Find the IQR.
  - 15, 16, 22, 25, 26, 28, 29, 30, 39 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - Q1 = 19, Q3 = 29.5 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - IQR = 29.5 − 19 = 10.5 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-box-plot**, harder: Make a box plot of 57, 55, 17, 49, 25, 14, 23, 12, 56, 34. Find the range and the interquartile range.
  - 12, 14, 17, 23, 25, 34, 49, 55, 56, 57 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - Q1 = 17, Q3 = 55 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - range = 57 − 12 = 45, IQR = 55 − 17 = 38 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
- **stat-std-dev**, easy: Find the sample standard deviation of 4, 14, 7, 15, 7. Round to the nearest tenth.
  - mean = 9.4 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - s ≈ 4.8 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-std-dev**, typical: Find the sample standard deviation of 21, 12, 22, 6, 15, 17. Round to the nearest hundredth.
  - mean = 15.5 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - s^2 = 177.5/5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - s ≈ 5.96 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-std-dev**, harder: Find the sample standard deviation of 17, 13, 13, 24, 35, 34, 18. Round to the nearest hundredth.
  - 17 + 13 + 13 + 24 + 35 + 34 + 18 = 154 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - mean = 154/7 = 22 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - s ≈ 9.31 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-scatter-association**, easy: Make a scatter plot of (1, 40), (3, 32), (5, 22), (7, 18), (9, 7). Is the association positive or negative?
  - negative (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **stat-scatter-association**, typical: Make a scatter plot of (2, 9), (4, 15), (6, 18), (8, 26), (10, 30), (12, 38), (14, 42). Describe the association.
  - positive association (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **stat-scatter-association**, harder: Make a scatter plot of (3, 31), (4, 26), (5, 22), (6, 17), (7, 15), (8, 7), (9, 7). Describe the direction and strength of the association.
  - strong negative association (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **stat-correlation-r**, easy: Find the correlation coefficient r for (1, 10), (3, 17), (5, 22), (7, 25), (9, 32). Round to the nearest hundredth.
  - r ≈ 0.99 (compute-statistic: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-correlation-r**, typical: Find the correlation coefficient r for (2, 35), (4, 29), (6, 31), (8, 29), (10, 27), (12, 23) and describe the association. Round to the nearest hundredth.
  - r ≈ -0.91, strong negative association (compute-statistic: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-correlation-r**, harder: Find the correlation coefficient r for (1, 6), (2, 1), (3, 13), (4, 13), (5, 15), (6, 17), (7, 9), (8, 21). Round to the nearest hundredth.
  - r ≈ 0.73 (compute-statistic: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
