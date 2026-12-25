# Content report, part 2

Written by `node scripts/content-gen.js` (seed 20261027); the per-skill tables are `docs/content-report.md`. Counts here are candidates the generator made: **kept** (verified and shipped), **dropped** (a check failed: the engine could not read or finish it, the sample was not flagged at its planted line, or the story was too long) and **regenerated** (the text repeated one already made, so the template was drawn again).

## Counts per skill

| Skill | Unit | Kept | Dropped | Regenerated |
| --- | --- | --- | --- | --- |
| `found-integer-add-sub` | foundations | 17 | 0 | 0 |
| `found-integer-mult-div` | foundations | 17 | 0 | 1 |
| `found-inequality-graph` | foundations | 17 | 0 | 0 |
| `found-gcf` | foundations | 17 | 0 | 3 |
| `found-fraction-add-sub` | foundations | 20 | 0 | 4 |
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
| `func-avg-rate` | functions | 36 | 4 | 0 |
| `func-piecewise` | functions | 22 | 1 | 0 |
| `linf-slope-points` | linear-functions | 37 | 8 | 0 |
| `linf-horizontal-vertical` | linear-functions | 37 | 0 | 1 |
| `linf-point-on-line` | linear-functions | 37 | 6 | 1 |
| `linf-graph-intercepts` | linear-functions | 20 | 0 | 2 |
| `linf-write-equation` | linear-functions | 20 | 0 | 2 |
| `linf-model` | linear-functions | 20 | 0 | 0 |
| `exp-interpret-params` | exponential | 37 | 1 | 18 |
| `exp-evaluate` | exponential | 30 | 0 | 7 |
| `exp-write-context` | exponential | 20 | 5 | 5 |
| `exp-solve-table-graph` | exponential | 20 | 1 | 6 |
| `seq-identify-type` | sequences | 37 | 7 | 3 |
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
| `quad-discriminant` | quadratics | 37 | 0 | 2 |
| `quad-axis-vertex` | quadratics | 37 | 1 | 1 |
| `quad-create-equation` | quadratics | 20 | 0 | 5 |
| `stat-mean-median` | statistics | 42 | 0 | 0 |
| `stat-two-way-table` | statistics | 37 | 0 | 4 |
| `stat-conditional-association` | statistics | 37 | 0 | 1 |
| `stat-regression-line` | statistics | 20 | 0 | 2 |
| `found-plot-points` | foundations | 20 | 0 | 0 |
| `found-classify-rational` | foundations | 19 | 0 | 1 |
| `found-write-expression` | foundations | 20 | 0 | 1 |
| `num-accuracy` | number | 20 | 0 | 0 |
| `num-classify-sum-product` | number | 19 | 0 | 0 |
| `expr-interpret-context` | expressions | 20 | 0 | 0 |
| `lin-formula-rearrange` | linear-equations | 17 | 0 | 1 |
| `lin-literal-coef` | linear-equations | 17 | 0 | 0 |
| `sys-graph-solve` | systems | 20 | 0 | 0 |
| `sys-create-ineq` | systems | 17 | 0 | 0 |
| `sys-ineq-graph` | systems | 20 | 0 | 0 |
| `sys-ineq-system-graph` | systems | 20 | 0 | 0 |
| `sys-intersect-solve` | systems | 20 | 0 | 2 |
| `func-is-function` | functions | 17 | 0 | 0 |
| `func-interpret-notation` | functions | 20 | 0 | 0 |
| `func-domain-range` | functions | 20 | 0 | 0 |
| `func-domain-context` | functions | 20 | 0 | 1 |
| `func-intercepts-sign` | functions | 20 | 0 | 0 |
| `func-increase-decrease` | functions | 20 | 0 | 0 |
| `func-graph-story` | functions | 20 | 0 | 2 |
| `func-compare` | functions | 20 | 0 | 0 |
| `func-graph-abs-sqrt` | functions | 20 | 0 | 0 |
| `func-piecewise-graph` | functions | 20 | 0 | 1 |
| `func-transform-vertical` | functions | 21 | 3 | 0 |
| `func-transform-horizontal` | functions | 21 | 1 | 0 |
| `func-transform-stretch` | functions | 21 | 1 | 0 |
| `linf-slope-graph` | linear-functions | 20 | 0 | 0 |
| `linf-graph-slope-intercept` | linear-functions | 20 | 0 | 1 |
| `linf-interpret` | linear-functions | 20 | 0 | 0 |
| `exp-linear-or-exp-table` | exponential | 17 | 0 | 0 |
| `exp-linear-or-exp-context` | exponential | 17 | 0 | 0 |
| `exp-graph` | exponential | 20 | 0 | 12 |
| `exp-write-points` | exponential | 22 | 0 | 0 |
| `exp-compare-growth` | exponential | 20 | 0 | 0 |
| `seq-geom-write` | sequences | 20 | 0 | 1 |
| `quad-vertex-form-read` | quadratics | 20 | 0 | 0 |
| `quad-vertex-form-convert` | quadratics | 20 | 2 | 1 |
| `quad-graph-features` | quadratics | 20 | 0 | 0 |
| `quad-interpret-context` | quadratics | 20 | 0 | 1 |
| `stat-dot-plot-histogram` | statistics | 20 | 0 | 0 |
| `stat-five-number-iqr` | statistics | 20 | 0 | 0 |
| `stat-box-plot` | statistics | 20 | 0 | 0 |
| `stat-std-dev` | statistics | 20 | 0 | 0 |
| `stat-shape-center` | statistics | 17 | 0 | 0 |
| `stat-compare-distributions` | statistics | 20 | 0 | 0 |
| `stat-scatter-association` | statistics | 20 | 0 | 0 |
| `stat-interpret-slope-intercept` | statistics | 20 | 0 | 0 |
| `stat-correlation-r` | statistics | 20 | 0 | 0 |
| `stat-correlation-causation` | statistics | 20 | 0 | 4 |

## Unverifiable: nothing shipped


0 skills. Every other skill's content was verified by the engine line by line (and the examples in both languages); nothing is marked verified that the engine did not check.

## Mistake ids used

No new mistake id was added in part 2: every planted mistake is a catalog id from part 1 or earlier. Planted, by id:

- `add-across-fractions`: 10
- `add-vs-multiply`: 57
- `arithmetic`: 154
- `association-sign`: 13
- `boundary-dashed-solid`: 7
- `center-only`: 4
- `combine-unlike`: 19
- `compare-wrong-feature`: 5
- `complete-square-half`: 2
- `complete-square-unbalanced`: 7
- `coordinates-swapped`: 25
- `correlation-as-cause`: 9
- `discriminant-sign`: 7
- `distribute-negative`: 25
- `distribute-partial`: 61
- `divide-one-term`: 17
- `dropped-variable`: 3
- `early-values-only`: 9
- `elimination-alignment`: 1
- `exponent-rules`: 34
- `extra-solution`: 2
- `factoring`: 38
- `forgot-plus-minus`: 12
- `fraction-clearing`: 1
- `fraction-divide-flip`: 9
- `freq-vs-value`: 2
- `growth-factor-rate`: 24
- `histogram-bin-edge`: 6
- `inequality-endpoint`: 39
- `inequality-flip`: 13
- `inequality-words`: 10
- `input-output-swap`: 28
- `intercept-axis-swap`: 12
- `interval-uses-y`: 5
- `inverse-operation`: 44
- `iqr-vs-range`: 4
- `less-than-order`: 6
- `like-terms-exponent`: 6
- `lost-solution`: 13
- `mean-median-mixup`: 2
- `median-unsorted`: 9
- `mixed-measures`: 5
- `move-term-sign`: 66
- `neg-b-dropped`: 8
- `negative-square`: 14
- `non-viable-answer`: 11
- `one-side-only`: 8
- `order-of-operations`: 28
- `other`: 51
- `population-sd`: 6
- `power-skipped-coefficient`: 3
- `quartile-include-median`: 10
- `r-sign-strength`: 4
- `rate-start-swap`: 48
- `rounding-precision`: 12
- `setup-reversed-order`: 2
- `setup-wrong-operation`: 13
- `shaded-wrong-side`: 7
- `shift-direction`: 8
- `sign-slip`: 178
- `slope-flipped`: 12
- `special-case-mixup`: 17
- `square-binomial`: 6
- `substituted-same-equation`: 2
- `vertex-sign`: 11
- `word-setup`: 81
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
| `found-plot-points` | checkable | every step |
| `found-classify-rational` | checkable | every step |
| `found-write-expression` | checkable | every step |
| `num-accuracy` | checkable | every step |
| `num-classify-sum-product` | checkable | every step |
| `expr-interpret-context` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `lin-formula-rearrange` | checkable | every step |
| `lin-literal-coef` | checkable | every step |
| `sys-graph-solve` | checkable | every step |
| `sys-create-ineq` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `sys-ineq-graph` | checkable | every step |
| `sys-ineq-system-graph` | checkable | every step |
| `sys-intersect-solve` | checkable | every step |
| `func-is-function` | checkable | every step |
| `func-interpret-notation` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-domain-range` | checkable | every step |
| `func-domain-context` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-intercepts-sign` | checkable | every step |
| `func-increase-decrease` | checkable | every step |
| `func-graph-story` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-compare` | checkable | every step |
| `func-graph-abs-sqrt` | checkable | every step |
| `func-piecewise-graph` | checkable | every step |
| `func-transform-vertical` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-transform-horizontal` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `func-transform-stretch` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `linf-slope-graph` | checkable | every step |
| `linf-graph-slope-intercept` | checkable | every step |
| `linf-interpret` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-linear-or-exp-table` | checkable | every step |
| `exp-linear-or-exp-context` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `exp-graph` | checkable | every step |
| `exp-write-points` | checkable | every step |
| `exp-compare-growth` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `seq-geom-write` | checkable | every step |
| `quad-vertex-form-read` | checkable | every step |
| `quad-vertex-form-convert` | checkable | every step |
| `quad-graph-features` | checkable | every step |
| `quad-interpret-context` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `stat-dot-plot-histogram` | checkable | every step |
| `stat-five-number-iqr` | checkable | every step |
| `stat-box-plot` | checkable | every step |
| `stat-std-dev` | checkable | every step |
| `stat-shape-center` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `stat-compare-distributions` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `stat-scatter-association` | checkable | every step |
| `stat-interpret-slope-intercept` | partial | every line is checked against the line before it; the final form is what the engine can judge |
| `stat-correlation-r` | checkable | every step |
| `stat-correlation-causation` | partial | every line is checked against the line before it; the final form is what the engine can judge |

## A random sample of problems

- **pool-found-evaluate-expression-8** (found-evaluate-expression, level 3): Evaluate x² − 5x when x = −4
  - solution: (−4)² − 5(−4) → 16 + 20 → 36
  - sample with `negative-square` at line 2: (−4)² − 5(−4) → −16 + 20 → 4
- **pool-func-piecewise-graph-1** (func-piecewise-graph, level 1): Parking costs $4 for up to 1 hour and $7 for more than 1 hour, up to 2 hours. Let f(x) be the cost for x hours. Graph the cost by its end points. [target: Graph f(x) = 4 for 0 < x ≤ 1 and f(x) = 7 for 1 < x ≤ 2.]
  - solution: open dot at (0, 4); closed dot at (1, 4) → open dot at (0, 4); closed dot at (1, 4); open dot at (1, 7); closed dot at (2, 7)
  - sample with `inequality-endpoint` at line 1: closed dot at (0, 4)
  - Spanish: Estacionar cuesta $4 por hasta 1 hora y $7 por más de 1 hora, hasta 2 horas. Sea f(x) el costo por x horas. Grafica el costo por sus extremos.
- **pool-linf-point-on-line-3** (linf-point-on-line, level 1): Evaluate 3x + 6 for x = 6
  - solution: 3(6) + 6 → 24
  - sample with `sign-slip` at line 2: 3(6) + 6 → 12
- **pool-found-perfect-square-roots-8** (found-perfect-square-roots, level 3): Simplify √(4 · 9)
  - solution: √36 → 6
  - sample with `arithmetic` at line 1: 4 · 3 → 12
- **pool-num-unit-conversion-6** (num-unit-conversion, level 2): Simplify 240/60
  - solution: 4
  - sample with `arithmetic` at line 1: 14400
- **pool-quad-factor-gcf-2** (quad-factor-gcf, level 1): Solve 3x² + 6x = 0
  - solution: 3x(x + 2) = 0 → x = 0 or x = −2
  - sample with `lost-solution` at line 1: 3x + 6 = 0 → x = −2
- **pool-found-write-expression-3** (found-write-expression, level 1): Write an expression for 3 subtracted from a number n
  - solution: n − 3
  - sample with `less-than-order` at line 1: 3 − n
- **pool-expr-factor-dos-1** (expr-factor-dos, level 1): A square x inches on a side has a 2-inch square cut out, leaving an area of x² − 4. Write that area as a product of two binomials. [target: Factor x² − 4]
  - solution: x² − 4 → (x + 2)(x − 2)
  - sample with `sign-slip` at line 2: x² − 4 → (x − 2)(x − 2)
  - Spanish: A un cuadrado de x pulgadas de lado se le recorta un cuadrado de 2 pulgadas, y queda un área de x² − 4. Escribe esa área como el producto de dos binomios.
- **pool-sys-intersect-solve-4** (sys-intersect-solve, level 2): The table shows how many gigabytes two phones have used after x days. x: 0, 1, 2, 3, 4; f(x): 2, 5, 8, 11, 14; g(x): 8, 9, 10, 11, 12. For what x is f(x) = g(x)? [target: The table shows f and g. x: 0, 1, 2, 3, 4; f(x): 2, 5, 8, 11, 14; g(x): 8, 9, 10, 11, 12. For what x is f(x) = g(x)?]
  - solution: f(3) = 11 → x = 3
  - sample with `input-output-swap` at line 2: f(3) = 11 → x = 11
  - Spanish: La tabla muestra cuántos gigabytes han usado dos teléfonos después de x días. x: 0, 1, 2, 3, 4; f(x): 2, 5, 8, 11, 14; g(x): 8, 9, 10, 11, 12. ¿Para qué x es f(x) = g(x)?
- **pool-quad-formula-irrational-6** (quad-formula-irrational, level 2): Solve 2x² + x − 2 = 0
  - solution: x = (−1 ± √(1² − 4(2)(−2)))/(2(2)) → x = (−1 ± √17)/4
  - sample with `divide-one-term` at line 2: x = (−1 ± √(1² − 4(2)(−2)))/(2(2)) → x = (−1 ± √17)/2
- **pool-func-avg-rate-1** (func-avg-rate, level 1): A function has f(0) = 2 and f(5) = 12. Find the average rate of change from x = 0 to x = 5: the change in f over the change in x. [target: Simplify (12 − 2)/(5 − 0)]
  - solution: (12 − 2)/(5 − 0) → 10/5 → 2
  - sample with `sign-slip` at line 2: (12 − 2)/(5 − 0) → −10/5 → −2
  - Spanish: Una función tiene f(0) = 2 y f(5) = 12. Halla la tasa de cambio promedio de x = 0 a x = 5: el cambio en f entre el cambio en x.
- **pool-func-avg-rate-4** (func-avg-rate, level 2): A function has g(1) = 30 and g(5) = 10. Find the average rate of change from x = 1 to x = 5: the change in g over the change in x. [target: Simplify (10 − 30)/(5 − 1)]
  - solution: (10 − 30)/(5 − 1) → −20/4 → −5
  - sample with `sign-slip` at line 2: (10 − 30)/(5 − 1) → 20/4 → 5
  - Spanish: Una función tiene g(1) = 30 y g(5) = 10. Halla la tasa de cambio promedio de x = 1 a x = 5: el cambio en g entre el cambio en x.
- **pool-sys-create-6** (sys-create, level 2): 10 coins, nickels and dimes, are worth 70 cents. Let n be the nickels and d the dimes. Write two equations and solve them. [target: Solve the system: n + d = 10 and 5n + 10d = 70]
  - solution: n + d = 10 → 5n + 10d = 70 → 5n + 5d = 50 → 5d = 20 → d = 4 → n = 6
  - sample with `setup-wrong-operation` at line 2: n + d = 10 → 10n + 5d = 70
  - Spanish: 10 monedas, de 5 y de 10 centavos, valen 70 centavos. Sea n el número de monedas de 5 y d el de monedas de 10. Escribe dos ecuaciones y resuélvelas.
- **pool-stat-two-way-table-15** (stat-two-way-table, level 2): A two-way table shows 60 members. Each one plays guitar or plays drums, not both. 22 are beginners, and 21 of all the members play guitar. If 12 beginners play guitar, how many advanced members play drums? [target: Simplify (60 − 22) − (21 − 12) [uses 22 − 12; 60 − 21; 39 − 10]]
  - solution: (60 − 22) − (21 − 12) → 38 − 9 → 29
  - sample with `word-setup` at line 2: 60 − 22 → 38
  - Spanish: Una tabla de doble entrada muestra 60 miembros. Cada uno toca guitarra o toca batería, no las dos cosas. 22 son principiantes, y 21 de todos los miembros tocan guitarra. Si 12 principiantes tocan guitarra, ¿cuántos miembros avanzados tocan batería?
- **pool-lin-create-equation-5** (lin-create-equation, level 2): Three consecutive whole numbers add up to 72. Let n be the smallest. Find n. [target: Solve n + n + 1 + n + 2 = 72]
  - solution: n + n + 1 + n + 2 = 72 → 3n + 3 = 72 → 3n = 69 → n = 23
  - sample with `word-setup` at line 1: n + n + n = 72 → 3n = 72 → n = 24
  - Spanish: Tres números enteros consecutivos suman 72. Sea n el menor. Halla n.
- **pool-linf-horizontal-vertical-10** (linf-horizontal-vertical, level 1): Graph x = −7.
  - solution: through (−7, 0) and (−7, 3)
  - sample with `coordinates-swapped` at line 1: through (0, −7) and (3, −7)
- **pool-func-is-function-7** (func-is-function, level 3): The office lists pairs (locker number, student ID): (15, 315), (18, 320), (13, 316), (16, 318), (18, 306). Is this relation a function? [target: Is this relation a function? {(15, 315), (18, 320), (13, 316), (16, 318), (18, 306)}]
  - solution: not a function
  - sample with `other` at line 1: a function
  - Spanish: La oficina anota pares (número de casillero, número de estudiante): (15, 315), (18, 320), (13, 316), (16, 318), (18, 306). ¿Esta relación es una función?
- **pool-expr-exp-rewrite-6** (expr-exp-rewrite, level 2): Simplify (2³)²
  - solution: 2^6 → 64
  - sample with `exponent-rules` at line 1: 2^5 → 32
- **pool-stat-std-dev-5** (stat-std-dev, level 2): Find the sample standard deviation of 11, 7, 19, 13, 10, 6. Round to the nearest hundredth.
  - solution: mean = 11 → s² = 110/5 → s ≈ 4.69
  - sample with `rounding-precision` at line 3: mean = 11 → s² = 110/5 → s ≈ 4.7
- **pool-quad-interpret-context-1** (quad-interpret-context, level 1): A fountain shoots water into the air. The water's height is h(t) = −16t² + 64t + 2 feet after t seconds, and the vertex is (2, 66). What does the vertex tell you? [target: What does the vertex tell you? (A) the water is highest, 66 feet, after 2 seconds (B) the water starts out 66 feet above the ground (C) the water is highest, 2 feet, after 66 seconds (D) the water falls back down after 2 seconds [es] ¿Qué te dice el vértice? (A) el agua está más alta, a 66 pies, a los 2 segundos (B) el agua empieza a 66 pies sobre el suelo (C) el agua está más alta, a 2 pies, a los 66 segundos (D) el agua vuelve a caer a los 2 segundos [key A] [skill quad-interpret-context] [tag C input-output-swap] [tag D intercept-axis-swap]]
  - solution: A
  - sample with `input-output-swap` at line 1: C
  - Spanish: Una fuente lanza agua al aire. La altura del agua es h(t) = −16t² + 64t + 2 pies después de t segundos, y el vértice es (2, 66). ¿Qué te dice el vértice?
- **pool-stat-interpret-slope-intercept-7** (stat-interpret-slope-intercept, level 3): A dealer looked at used cars of one model. For age in years, x, and price in dollars, y, the line of best fit is y = −1600x + 21000. What does −1600 mean? [target: What does −1600 mean? (A) each extra year goes with about $1600 less in price (B) each extra year goes with about $21000 less in price (C) a new car of this model costs about $1600 (D) each extra year goes with about $1600 more in price [es] ¿Qué significa −1600? (A) cada año más va con unos $1600 menos de precio (B) cada año más va con unos $21000 menos de precio (C) un carro nuevo de este modelo cuesta unos $1600 (D) cada año más va con unos $1600 más de precio [key A] [skill stat-interpret-slope-intercept] [tag C rate-start-swap]]
  - solution: A
  - sample with `rate-start-swap` at line 1: C
  - Spanish: Un vendedor miró carros usados de un modelo. Para la edad en años, x, y el precio en dólares, y, la recta de mejor ajuste es y = −1600x + 21000. ¿Qué significa −1600?
- **pool-sys-linquad-solve-2** (sys-linquad-solve, level 1): Where do y = x² and y = x + 12 meet? Set the two expressions for y equal and find every x. [target: Solve x² = x + 12]
  - solution: x² = x + 12 → x² − x − 12 = 0 → (x − 4)(x + 3) = 0 → x = 4 or x = −3
  - sample with `move-term-sign` at line 2: x² = x + 12 → x² + x + 12 = 0
  - Spanish: ¿Dónde se cruzan y = x² y y = x + 12? Iguala las dos expresiones de y y halla cada x.
- **pool-linf-point-on-line-9** (linf-point-on-line, level 3): Simplify 4(2) + 2(1)
  - solution: 8 + 2 → 10
  - sample with `arithmetic` at line 1: 4 + 4 → 8
- **pool-found-fraction-mult-div-6** (found-fraction-mult-div, level 2): Simplify (2/5) ÷ (3/7)
  - solution: (2/5) · (7/3) → 14/15
  - sample with `fraction-divide-flip` at line 1: 6/35

## Every hint text

The built-in hints of every mistake id planted in the pool (question, nudge, example; English, then the Spanish from src/strings.js):

- `add-across-fractions` (Added the tops and the bottoms):
  - Can you add two fractions when their bottoms are different? What has to match first?
  - In {n}, give both fractions the same bottom first. Then add only the tops.
  - undefined
  - ¿Se pueden sumar dos fracciones cuando los de abajo son distintos? ¿Qué tiene que coincidir primero?
  - En {n}, dales primero el mismo número de abajo. Luego suma solo los de arriba.
- `add-vs-multiply` (Added the change when it should be multiplied, or the reverse):
  - Is the change added or multiplied each time?
  - In {n}, the same amount each time means add. Doubling or a percent each time means multiply.
  - undefined
  - ¿El cambio se suma o se multiplica cada vez?
  - En {n}, la misma cantidad cada vez significa sumar. Duplicar o un porcentaje cada vez significa multiplicar.
- `arithmetic` (Arithmetic slip):
  - Check the arithmetic in {n}. What do you get if you work that part out again slowly?
  - Redo {n} on scrap paper, one operation at a time.
  - undefined
  - Revisa el cálculo en {n}. ¿Qué te da si haces esa parte otra vez despacio?
  - Rehaz {n} aparte en tu hoja, operación por operación.
- `association-sign` (Mixed up a positive and a negative association):
  - As x gets bigger, do the y values go up or down?
  - In {n}, look at the points from left to right. Going up means positive, and going down means negative.
  - undefined
  - Cuando x crece, ¿los valores de y suben o bajan?
  - En {n}, mira los puntos de izquierda a derecha. Si suben es positiva, y si bajan es negativa.
- `boundary-dashed-solid` (Used a dashed line for ≤ or ≥, or a solid line for < or >):
  - Are the points on the boundary line solutions? Which sign tells you that?
  - In {n}, look at the inequality sign. With < or > the line is dashed, and with ≤ or ≥ it is solid.
  - undefined
  - ¿Los puntos de la línea del borde son soluciones? ¿Qué signo te lo dice?
  - En {n}, mira el signo de desigualdad. Con < o > la línea es discontinua, y con ≤ o ≥ es continua.
- `center-only` (Compared only the centers and left out the spread):
  - What does the question ask you to compare besides the middle?
  - In {n}, does it talk about the middle and the spread? One of them is not enough here.
  - undefined
  - ¿Qué pide comparar la pregunta además del centro?
  - En {n}, ¿habla del centro y de la dispersión? Uno solo no basta aquí.
- `combine-unlike` (Combined unlike terms):
  - Are the terms you combined in {n} the same kind? Which terms are like terms?
  - In {n}, combine only like terms. Like terms have the same letter part, like 3x and 2x.
  - undefined
  - ¿Los términos que juntaste en {n} son del mismo tipo? ¿Cuáles son términos semejantes?
  - En {n}, combina solo términos semejantes. Tienen la misma parte con letra, como 3x y 2x.
- `compare-wrong-feature` (Compared a different feature than the one asked about):
  - Which feature does the question ask you to compare?
  - Find that one feature for each function, side by side. Then compare just those two numbers.
  - undefined
  - ¿Qué característica te pide comparar la pregunta?
  - Halla esa característica para cada función, una al lado de la otra. Luego compara solo esos dos números.
- `complete-square-half` (Used b instead of half of b when completing the square):
  - To complete the square, add the square of half of b. What is half of the number in front of x?
  - In {n}, look at the number in the parentheses. It should be half of the number in front of x.
  - undefined
  - Para completar el cuadrado, suma el cuadrado de la mitad de b. ¿Cuál es la mitad del número que va con x?
  - En {n}, mira el número dentro del paréntesis. Debe ser la mitad del número que va con x.
- `complete-square-unbalanced` (Added the number to only one side when completing the square):
  - You added a number to make a perfect square. Did you add it to both sides?
  - In {n}, add the same number to the other side too.
  - undefined
  - Sumaste un número para formar un cuadrado perfecto. ¿Lo sumaste a los dos lados?
  - En {n}, suma el mismo número también al otro lado.
- `coordinates-swapped` (Swapped x and y in a point):
  - In a point (x, y), which number moves you left or right? Which moves you up or down?
  - In {n}, which number did you write first in the point? Does it tell you how far left or right?
  - undefined
  - En un punto (x, y), ¿qué número te mueve a los lados? ¿Cuál te mueve arriba o abajo?
  - En {n}, ¿qué número escribiste primero en el punto? ¿Te dice cuánto ir a la izquierda o a la derecha?
- `correlation-as-cause` (Said one thing causes the other just because they are linked):
  - Could something else make both of these go up together?
  - In {n}, think what else could make both change together. Then read each choice again.
  - undefined
  - ¿Podría otra cosa hacer que ambas suban juntas?
  - En {n}, piensa qué más las haría cambiar juntas. Luego lee de nuevo cada opción.
- `discriminant-sign` (Sign slip in b² − 4ac):
  - What are a, b, and c here, signs included? What is −4 times a times c?
  - In {n}, work out b² − 4ac slowly. Watch the sign of 4ac when a or c is negative.
  - undefined
  - ¿Cuáles son a, b y c aquí, con sus signos? ¿Cuánto es −4 por a por c?
  - En {n}, calcula b² − 4ac despacio. Cuida el signo de 4ac cuando a o c es negativo.
- `distribute-negative` (Sign error with a negative and parentheses):
  - You multiply a group by a negative, or subtract a whole group. What happens to the sign of each term inside?
  - In {n}, check the sign of each term from the parentheses. A negative times a negative is positive.
  - undefined
  - Multiplicas un grupo por un negativo, o restas un grupo entero. ¿Qué pasa con el signo de cada término de adentro?
  - En {n}, revisa el signo de cada término del paréntesis. Negativo por negativo da positivo.
- `distribute-partial` (Distributed to only part of the parentheses):
  - A number multiplies a group in parentheses. Which terms inside does it multiply?
  - In {n}, multiply every term inside, not only the first one.
  - undefined
  - Un número multiplica un grupo entre paréntesis. ¿Qué términos de adentro multiplica?
  - En {n}, multiplica cada término, no solo el primero.
- `divide-one-term` (Divided only some of the terms):
  - You divide one side by a number. Does every term on that side get divided?
  - In {n}, check each term on both sides. Was every one divided by the same number?
  - undefined
  - Divides un lado entre un número. ¿Se divide cada término de ese lado?
  - En {n}, revisa cada término de los dos lados. ¿Se dividió cada uno entre el mismo número?
- `dropped-variable` (Dropped the letter):
  - The terms in {p} have a letter with them. Where did the letter go in {n}?
  - In {n}, putting letter terms together keeps the letter. 5x − 3x is 2x, not 2.
  - undefined
  - Los términos de {p} llevan una letra. ¿Adónde se fue la letra en {n}?
  - En {n}, juntar términos con letra conserva la letra. 5x − 3x es 2x, no 2.
- `early-values-only` (Decided which grows faster from only the first few values):
  - What happens to each one past the first few values?
  - In {n}, look at bigger inputs too. Which one is ahead when the inputs get large?
  - undefined
  - ¿Qué sucede con cada una más allá de los primeros valores?
  - En {n}, mira también entradas más grandes. ¿Cuál va adelante cuando las entradas son grandes?
- `elimination-alignment` (Added or subtracted equations without lining up like terms):
  - You add two equations. Which terms can be combined with each other?
  - In {n}, line up x with x and y with y. Line up numbers with numbers too, then add or subtract.
  - undefined
  - Sumas dos ecuaciones. ¿Qué términos se pueden combinar entre sí?
  - En {n}, alinea x con x e y con y. Alinea también números con números, y luego suma o resta.
- `exponent-rules` (Exponent rule error):
  - Write out every x, like x · x · x. How many x’s do you end up with?
  - In {n}, write out the x’s. Count every x to multiply; cross out pairs that cancel to divide.
  - undefined
  - Si escribes cada x, como x · x · x, ¿cuántas x te quedan?
  - En {n}, escribe todas las x. Para multiplicar, cuenta cada x; para dividir, tacha pares que se cancelan.
- `extra-solution` (Added a value that doesn’t work):
  - Put each value you found back into the problem. Does it make the problem true?
  - Put each value from {n} into the problem. Which ones make it true?
  - undefined
  - Pon cada valor que encontraste otra vez en el problema. ¿Lo hace verdadero?
  - Pon cada valor de {n} en el problema. ¿Cuáles lo hacen verdadero?
- `factoring` (Factors don’t multiply back to the original):
  - Multiply your factors back together. Do you get the expression from {p}?
  - Check {n} by multiplying the factors out. Look closely at the middle term and its sign.
  - undefined
  - Vuelve a multiplicar tus factores. ¿Te da la expresión de {p}?
  - Revisa {n} multiplicando los factores. Mira bien el término del medio y su signo.
- `forgot-plus-minus` (Forgot the ± when taking a square root):
  - Which two numbers squared give the number on the other side?
  - In {n}, a square root gives two answers, one + and one −. Write ± to keep both.
  - undefined
  - ¿Qué dos números al cuadrado dan el número del otro lado?
  - En {n}, una raíz da dos respuestas, una + y una −. Escribe ± para quedarte con las dos.
- `fraction-clearing` (Didn’t multiply every term when clearing a fraction):
  - You multiply both sides to clear a fraction. Does every term get multiplied?
  - In {n}, check each term on both sides. Was each one multiplied by the same number?
  - undefined
  - Multiplicas los dos lados para quitar una fracción. ¿Se multiplica cada término?
  - En {n}, revisa cada término de los dos lados. ¿Se multiplicó cada uno por el mismo número?
- `fraction-divide-flip` (Divided fractions without flipping the second one):
  - Dividing by a fraction is the same as multiplying by what?
  - In {n}, flip the second fraction upside down, then multiply.
  - undefined
  - Dividir entre una fracción es lo mismo que multiplicar por otra. ¿Por cuál?
  - En {n}, voltea la segunda fracción y luego multiplica.
- `freq-vs-value` (Mixed up a data value with how many times it appears):
  - The mode is a data value, not a count. Which value shows up most often?
  - In {n}, give the value with the tallest stack of dots. Do not give how many dots it has.
  - undefined
  - La moda es un valor de los datos, no una cuenta. ¿Qué valor aparece más veces?
  - En {n}, da el valor de la columna más alta. No des cuántos puntos tiene.
- `growth-factor-rate` (Used the percent rate instead of the growth factor):
  - If something grows by 10% each time, what do you multiply by?
  - In {n}, growing by r means multiplying by 1 + r. Shrinking by r means multiplying by 1 − r.
  - undefined
  - Si algo crece un 10% cada vez, ¿por cuánto multiplicas?
  - En {n}, crecer en r es multiplicar por 1 + r. Bajar en r es multiplicar por 1 − r.
- `histogram-bin-edge` (Counted a value on the edge of an interval in the interval next to it):
  - Which values sit right on the edge of the interval? Which interval does each one belong to?
  - In {n}, check each value at the ends of the interval. Count it in the interval whose numbers include it.
  - undefined
  - ¿Qué valores están justo en el borde del intervalo? ¿A qué intervalo pertenece cada uno?
  - En {n}, revisa cada valor en los extremos del intervalo. Cuéntalo en el intervalo cuyos números lo incluyen.
- `inequality-endpoint` (Changed whether the boundary is included (< vs ≤)):
  - Is the boundary number itself a solution? Which symbol shows that?
  - Compare the inequality symbols in {p} and {n}. Did any step change whether the boundary is included?
  - undefined
  - ¿El número del borde es una solución? ¿Qué símbolo lo muestra?
  - Compara los símbolos de {p} y {n}. ¿Algún paso cambió si el borde está incluido?
- `inequality-flip` (Didn’t flip the inequality after multiplying or dividing by a negative):
  - You multiply or divide both sides by a negative. What happens to the inequality symbol?
  - Pick a number that makes {p} true. Does it make {n} true too?
  - undefined
  - Multiplicas los dos lados por un número negativo, o los divides entre un número negativo. ¿Qué pasa con el símbolo de desigualdad?
  - Elige un número que funcione en {p}. ¿También funciona en {n}?
- `inequality-words` (Mixed up “at least” and “at most”):
  - Can “at least” mean more, less, or the same amount?
  - In {n}, “at least” means ≥ and “at most” means ≤. Check the symbol.
  - undefined
  - ¿«Por lo menos» permite más, menos o la misma cantidad?
  - En {n}, «por lo menos» es ≥ y «como máximo» es ≤. Revisa el símbolo.
- `input-output-swap` (Mixed up the input (x) and the output (y or f(x))):
  - Which values go in, and which values come out?
  - In {n}, check which values go in and which come out. The input goes in, and the output comes back out.
  - undefined
  - ¿Qué valores entran y qué valores salen?
  - En {n}, revisa qué valores entran y cuáles salen. La entrada es lo que pones; la salida, lo que obtienes.
- `intercept-axis-swap` (Mixed up the x-intercept and the y-intercept):
  - At an x-intercept, what is the y-value? At the y-intercept, what is the x-value?
  - In {n}, check which axis the point is on. At the y-intercept x is 0; at an x-intercept y is 0.
  - undefined
  - En un intercepto con el eje x, ¿cuánto vale y? En el intercepto con el eje y, ¿cuánto vale x?
  - En {n}, en el intercepto en y, x vale 0. En el intercepto en x, y vale 0.
- `interval-uses-y` (Wrote an interval with y-values instead of x-values):
  - Where a graph goes up or down is a set of x-values. Which x-value is at the turn?
  - In {n}, use the turning point’s x-value, not its y-value.
  - undefined
  - Donde una gráfica sube o baja son valores de x. ¿Qué valor de x hay en la vuelta?
  - En {n}, usa la x de la vuelta.
- `inverse-operation` (Used an opposite operation that doesn’t undo the step):
  - What operation connects the number to x, and which operation undoes it?
  - In {n}, the number is multiplied or divided with x. Did you undo it with the opposite operation?
  - undefined
  - ¿Qué operación une el número con la x, y cuál la deshace?
  - En {n}, el número multiplica o divide a la x. ¿Lo deshiciste con la operación opuesta?
- `iqr-vs-range` (Found the range instead of the IQR):
  - The IQR uses the quartiles, not the smallest and largest values. Which two numbers does it subtract?
  - In {n}, use Q3 − Q1, not the largest minus the smallest.
  - undefined
  - El rango intercuartil usa los cuartiles, no el mínimo y el máximo. ¿Qué dos números resta?
  - En {n}, usa Q3 − Q1, no máximo menos mínimo.
- `less-than-order` (Wrote a “less than” subtraction in reverse order):
  - With “less than” or “subtracted from”, the first number is taken away. Which number is taken away in {n}?
  - “5 less than a number” means the number, then take 5 away. Check the order in {n}.
  - undefined
  - Con «menos que» o «restado de», se quita el primer número. ¿Qué número se quita en {n}?
  - «5 menos que un número» significa el número, y luego quitar 5. Revisa el orden en {n}.
- `like-terms-exponent` (Changed the exponent when adding like terms):
  - {n} has a higher power than {p}. Is x + x equal to x times x, or two x’s?
  - In {n}, count the x tiles instead. Adding like terms changes the number in front, not the power.
  - undefined
  - {n} tiene una potencia más alta que {p}. ¿x + x es x por x, o dos x?
  - En {n}, cuenta las fichas de x. Al sumar términos semejantes cambia el número de adelante, no la potencia.
- `lost-solution` (Lost a solution):
  - Could another value of x also work? Did you divide by something with x, or take a square root?
  - In {n}, a square root gives two answers: positive and negative. Dividing by something with x can lose a solution.
  - undefined
  - ¿Podría funcionar otro valor de x? ¿Dividiste entre algo con x, o sacaste raíz cuadrada?
  - En {n}, una raíz da dos respuestas: positiva y negativa. Dividir entre algo con x puede perder una solución.
- `mean-median-mixup` (Mixed up the mean and the median):
  - Does it ask for the middle value, or the total shared equally?
  - In {n}, check the word. Median is the middle, and mean is the total over the count.
  - undefined
  - ¿Pide el valor del medio, o el total repartido por igual?
  - En {n}, revisa la palabra. Mediana es el medio, y media es el total entre cuántos hay.
- `median-unsorted` (Took the middle number without putting the data in order first):
  - Is the list in order from least to greatest? The median is the middle of the ordered list.
  - Write the values from least to greatest before {n}. Then find the middle one.
  - undefined
  - ¿La lista está ordenada de menor a mayor? La mediana es el valor del medio de la lista ordenada.
  - Escribe los valores de menor a mayor antes de {n}. Luego busca el del medio.
- `mixed-measures` (Compared a center of one group with a different kind of measure for the other):
  - Which numbers tell the middle, and which tell the spread?
  - In {n}, compare center with center, and spread with spread. Look again at which numbers go together.
  - undefined
  - ¿Qué números dicen el centro y cuáles la dispersión?
  - En {n}, compara centro con centro, y dispersión con dispersión. Vuelve a mirar qué números van juntos.
- `move-term-sign` (Moved a term to the other side without changing its sign):
  - Moving a term really means adding or subtracting it on both sides. What does that do to its sign?
  - In {n}, find the term that changed sides. Write out what you added or subtracted on both sides.
  - undefined
  - Pasar un término de lado es sumarlo o restarlo en ambos lados. ¿Qué le hace eso a su signo?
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
- `non-viable-answer` (Gave an answer that can’t happen in the story):
  - Could that value really happen in the story?
  - In {n}, think about what the numbers stand for. A time can’t be negative, and you can’t buy half a ticket.
  - undefined
  - ¿Ese valor puede pasar de verdad en la historia?
  - En {n}, piensa en lo que significan los números. Un tiempo no es negativo, y no se compra medio boleto.
- `one-side-only` (Changed one side only):
  - You changed one side between {p} and {n}. Did the other side get the same change?
  - In {n}, change both sides the same way. Add, subtract, multiply or divide on both sides.
  - undefined
  - Cambiaste un lado entre {p} y {n}. ¿El otro lado recibió el mismo cambio?
  - En {n}, cambia los dos lados de la misma forma. Suma, resta, multiplica o divide en los dos lados.
- `order-of-operations` (Order of operations slip):
  - Which operation comes first in {p}? Think parentheses, then powers, then multiplying and dividing, then adding and subtracting.
  - In {n}, do parentheses first, then powers. Then multiply or divide, then add or subtract.
  - undefined
  - ¿Qué operación va primero en {p}? Piensa: paréntesis, luego potencias, luego multiplicar y dividir, luego sumar y restar.
  - En {n}, haz primero los paréntesis y luego las potencias. Después multiplica o divide, y al final suma o resta.
- `other` (Other or unclear):
  - Compare {n} with {p}. What changed, and was that change allowed?
  - Redo the step from {p} to {n} slowly. Which part comes out different?
  - undefined
  - Compara {n} con {p}. ¿Qué cambió, y estaba permitido ese cambio?
  - Rehaz el paso de {p} a {n} despacio. ¿Qué parte sale diferente?
- `population-sd` (Mixed up the sample and the population standard deviation):
  - Does the problem ask for the sample or the population standard deviation? The sample one divides by one less than the count.
  - In {n}, check what you divided by. Use s for a sample, σ for a population.
  - undefined
  - ¿El problema pide la desviación estándar muestral o la poblacional? La muestral divide entre uno menos que la cantidad de datos.
  - En {n}, revisa entre qué dividiste. Usa s para una muestra y σ para una población.
- `power-skipped-coefficient` (Raised the letter to the power but not the number in front):
  - In {n}, the power is outside the parentheses. Which parts inside does it reach?
  - A power outside parentheses reaches every factor, the number in front too.
  - undefined
  - En {n}, la potencia está fuera del paréntesis. ¿A qué partes de adentro llega?
  - La potencia de afuera llega a cada factor, también al número.
- `quartile-include-median` (Counted the median in both halves when finding Q1 and Q3):
  - The list has an odd number of values. Is the middle value in either half?
  - In {n}, leave the median out of both halves. Then find the middle of each half.
  - undefined
  - La lista tiene una cantidad impar de valores. ¿El valor del medio está en alguna mitad?
  - En {n}, deja la mediana fuera de las dos mitades. Luego busca el medio de cada mitad.
- `r-sign-strength` (Read a negative r as a weak correlation):
  - Strength depends on how close r is to 1 or to −1. How close is this r to −1?
  - In {n}, look at the size of r without its sign. Close to 1 means strong, and close to 0 means weak.
  - undefined
  - La fuerza depende de cuán cerca está r de 1 o −1. ¿Qué tan cerca está esta r de −1?
  - En {n}, mira el tamaño de r sin su signo. Cerca de 1 es fuerte, y cerca de 0 es débil.
- `rate-start-swap` (Mixed up the starting amount and the amount that changes):
  - Which number goes with the letter, and which number stands alone?
  - In {n}, check which number goes with the letter that changes. Does the other number change the total again and again?
  - undefined
  - ¿Qué número va con la letra y cuál va solo?
  - En {n}, revisa qué número va con la letra. ¿El otro número cambia el total muchas veces?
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
  - «Resta A de B» significa B − A. En {n}, pon primero lo que va después de «de».
- `setup-wrong-operation` (Used an operation that doesn’t match the words):
  - Does the story make the amount go up or go down?
  - In {n}, check the sign before the amount that changes.
  - undefined
  - ¿La historia hace que la cantidad suba o baje?
  - En {n}, revisa el signo de la cantidad que cambia.
- `shaded-wrong-side` (Shaded the other side of the boundary):
  - Pick a test point, like (0, 0). Does it make the inequality true?
  - In {n}, put a test point into the inequality. If it makes it true, shade the side with that point.
  - undefined
  - Elige un punto para comprobar, como (0, 0). ¿Hace verdadera la desigualdad?
  - En {n}, pon un punto para comprobar en la desigualdad. Si la hace verdadera, sombrea el lado de ese punto.
- `shift-direction` (Shifted the graph the opposite way for f(x + k)):
  - For f(x + k), which x makes x + k equal 0? Is that x to the left or to the right of 0?
  - In {n}, check the sign that goes with k. Put x + k in for x as written, then look again.
  - undefined
  - En f(x + k), ¿qué x hace que x + k sea 0? ¿Esa x está a la izquierda o a la derecha del 0?
  - En {n}, revisa el signo que va con k. Pon x + k en lugar de x, tal cual está.
- `sign-slip` (Lost or changed a negative sign):
  - Which signs changed between {p} and {n}? Was each change allowed?
  - Compare each sign in {n} with {p}, term by term.
  - undefined
  - ¿Qué signos cambiaron entre {p} y {n}? ¿Estaba permitido cada cambio?
  - Compara los signos de {n} con {p}.
- `slope-flipped` (Put the change in x over the change in y):
  - For slope, which goes on top: change in x, or in y?
  - In {n}, the change in x is on top. Slope is how much y changes for each step in x.
  - undefined
  - En la pendiente, ¿va arriba el cambio en x o en y?
  - En {n}, el cambio en x quedó arriba. La pendiente es cuánto cambia y por cada paso en x.
- `special-case-mixup` (Mixed up “no solution” and “infinitely many solutions”):
  - When the letters drop out, is what is left true or false? What does that tell you?
  - A false line like 4 = 8 means no solution. A true line like 4 = 4 means infinitely many.
  - undefined
  - Cuando las letras desaparecen, ¿lo que queda es verdadero o falso? ¿Qué te dice eso?
  - Una línea falsa como 4 = 8 significa que no tiene solución. Una verdadera como 4 = 4 significa infinitas soluciones.
- `square-binomial` (Squared a sum term by term):
  - What does (a + b)² mean if you write it as a multiplication?
  - In {n}, write the square as two copies of the group. Then multiply every term by every term.
  - undefined
  - ¿Qué significa (a + b)² si lo escribes como una multiplicación?
  - En {n}, escribe el cuadrado como dos copias del grupo. Luego multiplica cada término por cada término.
- `substituted-same-equation` (Put the expression back into the equation it came from):
  - Which equation did your expression come from? What happens if you put it into the other equation instead?
  - {n} is true, but it can’t help you find a value. Put the expression into the other equation.
  - undefined
  - ¿De qué ecuación salió tu expresión? ¿Qué pasa si la pones en la otra ecuación?
  - {n} es verdadera, pero no te da un valor. Pon la expresión en la otra ecuación.
- `vertex-sign` (Read the vertex with the sign of h flipped):
  - What value of x makes the parentheses equal zero?
  - In {n}, check the sign of each number in the point. Compare it with the function in {p}.
  - undefined
  - ¿Qué valor de x hace que el paréntesis sea cero?
  - En {n}, revisa el signo de cada número del punto. Compáralo con la función en {p}.
- `word-setup` (Equation doesn’t match the story):
  - Read the story again. Which numbers go together, and what does it ask you to find?
  - In {n}, check each number from the story. Is it added, multiplied, or put in for the letter?
  - undefined
  - Lee la historia otra vez. ¿Qué números van juntos, y qué te pide encontrar?
  - En {n}, revisa cada número de la historia. ¿Se suma, se multiplica o va en lugar de la letra?
- `zero-product` (Solved the factors with the sign flipped):
  - What value of x makes the factor (x − a) equal zero?
  - In {n}, set each factor equal to 0. Then solve each small equation.
  - undefined
  - ¿Qué valor de x hace que el factor (x − a) sea cero?
  - En {n}, iguala cada factor a 0. Luego resuelve cada ecuación pequeña.

## Every generated example text

- **num-unit-conversion**, easy: Simplify 2 · 12
  - 24 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **num-unit-conversion**, typical: Simplify 300/60
  - 5 (unit-rate: Divide to find how much for one. / Divide para saber cuánto es por uno.)
- **num-unit-conversion**, harder: Simplify 2 · 40 · 5280
  - 80 · 5280 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 422400 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **num-simplify-sqrt**, easy: Simplify √20
  - √(4 · 5) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 2√5 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
- **num-simplify-sqrt**, typical: Simplify √40
  - 2√10 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
- **num-simplify-sqrt**, harder: Simplify 4√112
  - 4 · 4√7 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - 16√7 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
- **num-add-sub-radicals**, easy: Simplify 5√5 + 3√5
  - 8√5 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **num-add-sub-radicals**, typical: Simplify √45 + 4√5
  - 3√5 + 4√5 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
  - 7√5 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **num-add-sub-radicals**, harder: Simplify √45 + √80
  - 3√5 + 4√5 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
  - 7√5 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **num-mult-div-radicals**, easy: Simplify √5 · √6
  - √30 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
- **num-mult-div-radicals**, typical: Simplify 4√3 · 4√6
  - 16√18 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 48√2 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
- **num-mult-div-radicals**, harder: Simplify √3(√27 + 1)
  - √81 + √3 (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
  - 9 + √3 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
- **num-rationalize**, easy: Simplify 10/√5
  - 10√5/5 (multiply-signed: Multiply or divide numbers that may be negative. / Multiplica o divide números que pueden ser negativos.)
  - 2√5 (square-root: Find the number that squares to this one. / Busca el número que al cuadrado da este.)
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
  - 3x² − 4x + 1 − x² − 5x − 2 (distribute: A minus sign in front of the parentheses changes the sign of every term inside. / Un signo menos delante del paréntesis cambia el signo de cada término de adentro.)
  - 2x² − 9x − 1 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-add-sub-poly**, harder: Simplify (3x² − 5x + 8) + (2x² + 2x + 4)
  - 5x² − 3x + 12 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-mult-monomials**, easy: Simplify (5x³)(3x²)
  - 15x^5 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **expr-mult-monomials**, typical: Simplify 3x² · (−5x)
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
  - 4x² − 5x (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
- **expr-mono-times-poly**, typical: Simplify 5x(4x − 3)
  - 20x² − 15x (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
- **expr-mono-times-poly**, harder: Simplify 2x(3x² − 2x − 1)
  - 6x³ − 4x² − 2x (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
- **expr-binomial-product**, easy: Simplify (x + 5)(x + 2)
  - x² + 2x + 5x + 10 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - x² + 7x + 10 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-binomial-product**, typical: Simplify (x + 4)(x − 6)
  - x² − 6x + 4x − 24 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - x² − 2x − 24 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-binomial-product**, harder: Simplify (3x + 4)(x + 5)
  - 3x² + 15x + 4x + 20 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - 3x² + 19x + 20 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-square-binomial**, easy: Simplify (x + 7)²
  - (x + 7)(x + 7) (distribute: A square means two copies of the group multiplied together. / Un cuadrado son dos copias del grupo multiplicadas entre sí.)
  - x² + 14x + 49 (combine-like-terms: Multiply every term in the first group by every term in the second, then add the terms that are the same kind. / Multiplica cada término del primer grupo por cada término del segundo y luego suma los términos del mismo tipo.)
- **expr-square-binomial**, typical: Simplify (x − 2)²
  - (x − 2)(x − 2) (distribute: A square means two copies of the group multiplied together. / Un cuadrado son dos copias del grupo multiplicadas entre sí.)
  - x² − 4x + 4 (combine-like-terms: Multiply every term in the first group by every term in the second, then add the terms that are the same kind. / Multiplica cada término del primer grupo por cada término del segundo y luego suma los términos del mismo tipo.)
- **expr-square-binomial**, harder: Simplify (2x − 5)²
  - (2x − 5)(2x − 5) (distribute: A square means two copies of the group multiplied together. / Un cuadrado son dos copias del grupo multiplicadas entre sí.)
  - 4x² − 20x + 25 (combine-like-terms: Multiply every term in the first group by every term in the second, then add the terms that are the same kind. / Multiplica cada término del primer grupo por cada término del segundo y luego suma los términos del mismo tipo.)
- **expr-poly-product**, easy: Simplify (x + 1)(x² + 4x + 4)
  - x³ + 4x² + 4x + x² + 4x + 4 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - x³ + 5x² + 8x + 4 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-poly-product**, typical: Simplify (x + 4)(x² − 3x + 6)
  - x³ − 3x² + 6x + 4x² − 12x + 24 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - x³ + x² − 6x + 24 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-poly-product**, harder: Simplify (x − 3)(x² + x − 2)
  - x³ + x² − 2x − 3x² − 3x + 6 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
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
  - prime (factor: No two whole numbers multiply to 7 and add to 3, so it cannot be written as a product. / Ningún par de números enteros da 7 al multiplicarse y 3 al sumarse, así que no se puede escribir como un producto.)
- **expr-factor-dos**, easy: Factor x² − 64
  - (x + 8)(x − 8) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-dos**, typical: Factor 25x² − 4
  - (5x + 2)(5x − 2) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-dos**, harder: Factor x² + 64
  - prime (factor: No two whole numbers multiply to 64 and add to 0, so it cannot be written as a product. / Ningún par de números enteros da 64 al multiplicarse y 0 al sumarse, así que no se puede escribir como un producto.)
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
  - (x + 1)(x − 1)(x² − 2) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
- **expr-factor-structure**, harder: Factor (x + 2)² + 9(x + 2) + 20
  - (x + 2 + 4)(x + 2 + 5) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - (x + 6)(x + 7) (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **expr-exp-rewrite**, easy: Simplify 2 · 2³
  - 2⁴ (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
  - 16 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **expr-exp-rewrite**, typical: Simplify (3³)²
  - 3^6 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
  - 729 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **expr-exp-rewrite**, harder: Simplify 3²/3
  - 3 (exponent-rule: Add, subtract or multiply the exponents, the way the rule says. / Suma, resta o multiplica los exponentes, como dice la regla.)
- **sys-substitution**, easy: Solve the system: y = x + 3 and x + 2y = 21
  - x + 2(x + 3) = 21 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 3x + 6 = 21 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 3x = 15 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - y = 5 + 3 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - y = 8 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **sys-substitution**, typical: Solve the system: y = 3x − 3 and 4x − y = 8
  - 4x − (3x − 3) = 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 4x − 3x + 3 = 8 (distribute: A minus sign in front of the parentheses changes the sign of every term inside. / Un signo menos delante del paréntesis cambia el signo de cada término de adentro.)
  - x + 3 = 8 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
  - x = 5 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - y = 3(5) − 3 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - y = 12 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **sys-substitution**, harder: Solve the system: x + y = 6 and 3x + 2y = 15
  - x = 6 − y (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 3(6 − y) + 2y = 15 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 18 − 3y + 2y = 15 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 18 − y = 15 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
  - −y = −3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - y = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - x = 3 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-elimination**, easy: Solve the system: x + y = 4 and 2x − y = 14
  - 3x = 18 (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - x = 6 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - 6 + y = 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - y = −2 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **sys-elimination**, typical: Solve the system: 2x + 2y = 16 and 2x + 4y = 24
  - 2y = 8 (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - y = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - 2x + 2(4) = 16 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 2x = 8 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
- **sys-elimination**, harder: Solve the system: 2x + 3y = 20 and 3x − 2y = 4
  - 4x + 6y = 40 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - 9x − 6y = 12 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - 13x = 52 (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - x = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - 2(4) + 3y = 20 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 3y = 12 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - y = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
- **sys-number-of-solutions**, easy: Solve the system: y = 4x + 5 and y = x + 8
  - 4x + 5 = x + 8 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 5 = −3x + 8 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - -3 = −3x (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 1 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - y = 9 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-number-of-solutions**, typical: Solve the system: y = 2x + 3 and y = 4x + 1
  - 2x + 3 = 4x + 1 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 3 = 2x + 1 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 2 = 2x (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 1 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - y = 5 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-number-of-solutions**, harder: Solve the system: y = x + 12 and y = 3x + 6
  - x + 12 = 3x + 6 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 12 = 2x + 6 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 6 = 2x (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - y = 15 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-create**, easy: Solve the system: a + c = 11 and 8a + 6c = 84
  - a + c = 11 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
  - 8a + 6c = 84 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
  - a = 11 − c (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 8(11 − c) + 6c = 84 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 88 − 2c = 84 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - −2c = −4 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - c = 2 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - a = 9 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-create**, typical: Solve the system: l = w + 1 and 2l + 2w = 14
  - l = w + 1 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
  - 2l + 2w = 14 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
  - 2(w + 1) + 2w = 14 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 4w + 2 = 14 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 4w = 12 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - w = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - l = 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-create**, harder: Solve the system: a + b = 10 and 14a + 10b = 108
  - a + b = 10 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
  - 14a + 10b = 108 (write-equation: Turn the story into an equation or expression with a letter. / Convierte la historia en una ecuación o expresión con una letra.)
  - a = 10 − b (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - 14(10 − b) + 10b = 108 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 140 − 4b = 108 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - −4b = −32 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - b = 8 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - a = 2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **sys-linquad-solve**, easy: Solve x² = 2x + 3
  - x² − 2x − 3 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x − 3)(x + 1) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 3 or x = −1 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **sys-linquad-solve**, typical: Solve x² = 6x − 5
  - x² − 6x + 5 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x − 1)(x − 5) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 1 or x = 5 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **sys-linquad-solve**, harder: Solve x² + 1 = x + 3
  - x² − x − 2 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 1)(x − 2) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −1 or x = 2 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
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
- **func-avg-rate**, easy: Simplify (97 − 41)/(12 − 5)
  - 56/7 (read-table: It grew 56 mm, and that took 7 days. / Creció 56 mm, y tardó 7 días.)
  - 8 (unit-rate: Divide to get the change for one day: 8 mm a day. / Divide para tener el cambio de un día: 8 mm por día.)
- **func-avg-rate**, typical: Simplify ((7² + 13) − (4² + 13))/(7 − 4)
  - (62 − 29)/(7 − 4) (substitute: Find both outputs first: f(7) is 62 and f(4) is 29. / Primero halla las dos salidas: f(7) es 62 y f(4) es 29.)
  - 33/3 (simplify-number: The output changes by 33 while the input changes by 3. / La salida cambia 33 mientras la entrada cambia 3.)
  - 11 (simplify-number: On average f goes up by 11 for each step of 1 in x. / En promedio f sube 11 por cada paso de 1 en x.)
- **func-avg-rate**, harder: Simplify (19 − 82)/(13 − 6)
  - −63/7 (read-table: Later take away earlier, top and bottom: the water went down by 63 in 7 minutes. / Lo de después menos lo de antes, arriba y abajo: el agua bajó 63 en 7 minutos.)
  - −9 (simplify-number: The rate is negative because the amount goes down. / La tasa es negativa porque la cantidad baja.)
- **func-piecewise**, easy: Evaluate 4x − 4 for x = 8
  - 4(8) − 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 28 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-piecewise**, typical: Evaluate 5x − 4 for x = 6
  - 5(6) − 4 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 26 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **func-piecewise**, harder: Simplify 5 + (5 − 1)
  - 5 + 4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 9 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-slope-points**, easy: Simplify (71 − 17)/(13 − 7)
  - 54/6 (substitute: From one point to the other, y goes up 54 while x goes up 6. / De un punto al otro, y sube 54 mientras x sube 6.)
  - 9 (simplify-number: Slope is the change in y for each step of 1 in x. / La pendiente es el cambio en y por cada paso de 1 en x.)
- **linf-slope-points**, typical: Simplify (43 − 85)/(18 − 12)
  - −42/6 (read-table: Look at both rows: y drops by 42 each time x goes up by 6. / Mira las dos filas: y baja 42 cada vez que x sube 6.)
  - −7 (simplify-number: x moves by 6, not by 1, so divide by 6. / x avanza 6, no 1, así que divide entre 6.)
- **linf-slope-points**, harder: Simplify (17 − (−16))/(11 − (−13))
  - 33/24 (substitute: Taking away a negative adds: 17 + 16 on top, 11 + 13 on the bottom. / Restar un negativo es sumar: 17 + 16 arriba, 11 + 13 abajo.)
  - 11/8 (simplify-number: 33 and 24 both divide by 3. / 33 y 24 se dividen los dos entre 3.)
- **linf-horizontal-vertical**, easy: Graph x = 13.
  - (13, 0) (graph: Every point on this line has x = 13. This one is on the x-axis. / Todos los puntos de esta recta tienen x = 13. Este está en el eje x.)
  - through (13, 0) and (13, 11) (graph: Keep x at 13 and change y. The line goes straight up, so its slope is undefined. / Deja x en 13 y cambia y. La recta va recta hacia arriba, así que su pendiente no está definida.)
- **linf-horizontal-vertical**, typical: Graph y = −14.
  - (0, −14) (graph: Every point on this line has y = −14. This one is on the y-axis. / Todos los puntos de esta recta tienen y = −14. Este está en el eje y.)
  - through (0, −14) and (11, −14) (graph: Keep y at −14 and change x. The line is flat, so its slope is 0. / Deja y en −14 y cambia x. La recta es plana, así que su pendiente es 0.)
- **linf-horizontal-vertical**, harder: Solve k + 6 = −17
  - k + 6 = −17 (write-equation: Slope 0 means the line is flat, so both points have the same y. / Pendiente 0 quiere decir que la recta es plana, así que los dos puntos tienen la misma y.)
  - k = −23 (undo-add-sub: Take 6 away from both sides to get k alone. / Resta 6 de los dos lados para dejar k sola.)
- **linf-point-on-line**, easy: Evaluate 11x − 17 for x = 12
  - 11(12) − 17 (substitute: A point is on the line when its x and y make the equation true. Put in x = 12. / Un punto está en la recta cuando su x y su y hacen cierta la ecuación. Pon x = 12.)
  - 132 − 17 (multiply-signed: 11 times 12 is 132. / 11 por 12 es 132.)
  - 115 (add-signed: So the point is (12, 115). / Entonces el punto es (12, 115).)
- **linf-point-on-line**, typical: Solve 11(13) + 12y = 311
  - 143 + 12y = 311 (simplify-number: The point is on the line, so its x goes in place of x: 11 times 13 is 143. / El punto está en la recta, así que su x va en lugar de x: 11 por 13 es 143.)
  - 12y = 168 (undo-add-sub: Take 143 away from both sides. / Resta 143 de los dos lados.)
  - y = 14 (undo-mult-div: Divide both sides by 12. / Divide los dos lados entre 12.)
- **linf-point-on-line**, harder: Solve 13k + 19 = −124
  - 13k = −143 (undo-add-sub: With x = 13 and y = −124 the line says 13k + 19 = −124. Take 19 away from both sides. / Con x = 13 y y = −124 la recta dice 13k + 19 = −124. Resta 19 de los dos lados.)
  - k = −11 (undo-mult-div: Divide both sides by 13. / Divide los dos lados entre 13.)
- **linf-graph-intercepts**, easy: Solve 3x + 5(0) = 15
  - 3x = 15 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
- **linf-graph-intercepts**, typical: Solve 3x − 4(0) = 15
  - 3x = 15 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
- **linf-graph-intercepts**, harder: Solve 0 = 3x − 15
  - 15 = 3x (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
- **linf-write-equation**, easy: Solve −6 = 2(1) + b
  - −6 = 2 + b (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - b = −8 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **linf-write-equation**, typical: Solve −4 = −2(4) + b
  - −4 = −8 + b (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - b = 4 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **linf-write-equation**, harder: Solve the system: 15 = 2m + b and 30 = 5m + b
  - 15 = 3m (add-equations: Line up the terms and add or subtract so one letter cancels. / Alinea los términos y suma o resta para que una letra se cancele.)
  - m = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - 15 = 10 + b (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - b = 5 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **linf-model**, easy: Evaluate 25 + 7g for g = 9
  - 25 + 7(9) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 25 + 63 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 88 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-model**, typical: Solve 50 + 26h = 128
  - 26h = 78 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - h = 3 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
- **linf-model**, harder: Evaluate 100 − 10t for t = 6
  - 100 − 10(6) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - 100 − 60 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 40 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **exp-interpret-params**, easy: Simplify 1.37 − 1
  - 0.37 (interpret: In 1.37 the 1 keeps all the ants. The 0.37 is what is added each week. / En 1.37 el 1 conserva todas las hormigas. El 0.37 es lo que se suma cada semana.)
- **exp-interpret-params**, typical: Simplify 1 − 0.71
  - 0.29 (interpret: 0.71 of the value stays each year. The rest of the whole, 1, is what it loses. / Cada año se queda 0.71 del valor. Lo que falta para el total, 1, es lo que pierde.)
- **exp-interpret-params**, harder: Simplify 1 − 0.53
  - 0.47 (percent-decimal: 53% is 0.53. The factor is what stays each day, so take 0.53 away from 1. / 53% es 0.53. El factor es lo que se queda cada día, así que resta 0.53 de 1.)
- **exp-evaluate**, easy: Evaluate 70(4)^x for x = 2
  - 70(4)² (substitute: Put 2 in place of x. / Pon 2 en lugar de x.)
  - 70(16) (power: The power comes first, and it is only on the 4. / La potencia va primero, y solo es del 4.)
  - 1120 (multiply-signed: Then multiply by the number in front. / Luego multiplica por el número de delante.)
- **exp-evaluate**, typical: Evaluate 650(1.4)^t for t = 3
  - 650(1.4)³ (substitute: Put 3 in place of t. / Pon 3 en lugar de t.)
  - 650(2.744) (power: Work out the power first: 1.4 · 1.4 · 1.4. / Primero calcula la potencia: 1.4 · 1.4 · 1.4.)
  - 1783.6 (multiply-signed: Then multiply by the starting amount, 650. / Luego multiplica por la cantidad inicial, 650.)
- **exp-evaluate**, harder: Evaluate 730(0.86)^t for t = 4. Round to the nearest hundredth.
  - 730(0.86)⁴ (substitute: Put 4 in place of t. / Pon 4 en lugar de t.)
  - 399.32 (multiply-signed: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **exp-write-context**, easy: Solve 10(3)^d = 810
  - 3^d = 81 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - d = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-write-context**, typical: Solve 60(3)^d = 1620
  - 3^d = 27 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - d = 3 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-write-context**, harder: Solve 3840(0.5)^t = 480
  - 0.5^t = 0.125 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - t = 3 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-solve-table-graph**, easy: Solve 25(3)^d = 2025
  - 3^d = 81 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - d = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-solve-table-graph**, typical: Solve 6(3)^m = 486
  - 3^m = 81 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - m = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **exp-solve-table-graph**, harder: Solve 1000(0.5)^h = 62.5
  - 0.5^h = 0.0625 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - h = 4 (power: Multiply the base by itself as many times as the exponent says. / Multiplica la base por sí misma tantas veces como dice el exponente.)
- **seq-identify-type**, easy: Is the sequence 14, 23, 32, 41, … arithmetic or geometric?
  - 23 − 14 = 9, 32 − 23 = 9, 41 − 32 = 9 (compare: Subtract each term from the next one. The change is 9 every time. / Resta cada término del siguiente. El cambio es 9 cada vez.)
  - arithmetic (classify: The same number is added each time, so the sequence is arithmetic. / Se suma el mismo número cada vez, así que la sucesión es aritmética.)
- **seq-identify-type**, typical: Is the sequence 8, 56, 392, … arithmetic or geometric?
  - 56 − 8 = 48, 392 − 56 = 336 (compare: The changes are 48 and then 336, so the same number is not added each time. / Los cambios son 48 y luego 336, así que no se suma el mismo número cada vez.)
  - 56/8 = 7, 392/56 = 7 (compare: Now divide each term by the one before it. The answer is 7 both times. / Ahora divide cada término entre el anterior. Da 7 las dos veces.)
  - geometric (classify: Each term is multiplied by the same number, so the sequence is geometric. / Cada término se multiplica por el mismo número, así que la sucesión es geométrica.)
- **seq-identify-type**, harder: Is the sequence 96, 81, 66, 51, … arithmetic or geometric?
  - 81 − 96 = −15, 66 − 81 = −15, 51 − 66 = −15 (compare: The terms go down. Subtract each term from the next one: the change is −15 every time. / Los términos bajan. Resta cada término del siguiente: el cambio es −15 cada vez.)
  - arithmetic (classify: Going down by the same number is still adding the same number, −15. It is arithmetic. / Bajar siempre lo mismo también es sumar el mismo número, −15. Es aritmética.)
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
  - 4 + 7n − 7 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - 7n − 3 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **seq-arith-write**, typical: Simplify 43 + (n − 1)(−9)
  - 43 − 9n + 9 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - −9n + 52 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **seq-arith-write**, harder: Simplify 6 + (n − 1)(3)
  - 6 + 3n − 3 (distribute: Multiply every term in the first group by every term in the second. / Multiplica cada término del primer grupo por cada término del segundo.)
  - 3n + 3 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **seq-arith-find-n**, easy: Solve 6 + 6(n − 1) = 66
  - 6(n − 1) = 60 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - n − 1 = 10 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - n = 11 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **seq-arith-find-n**, typical: Solve 3 + 4(n − 1) = 19
  - 3 + 4n − 4 = 19 (distribute: Multiply the number in front by every term inside the parentheses. / Multiplica el número de afuera por cada término de adentro del paréntesis.)
  - 4n − 1 = 19 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
  - 4n = 20 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - n = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
- **seq-arith-find-n**, harder: Solve 66 − 5(n − 1) = 41
  - −5(n − 1) = −25 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - n − 1 = 5 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
  - n = 6 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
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
  - x = 0 or x − 7 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - x = 0 or x = 7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-zero-product**, harder: Solve (3x + 5)(4x − 7) = 0
  - 3x + 5 = 0 or 4x − 7 = 0 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
  - 3x = −5 or 4x = 7 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - x = −5/3 or x = 7/4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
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
  - x² − 3x = 40 (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
  - x² − 3x − 40 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 5)(x − 8) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = −5 or x = 8 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, easy: Solve 2x² + 14x = 0
  - 2x(x + 7) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 0 or x = −7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-factor-gcf**, typical: Solve 3x² − 15x + 18 = 0
  - x² − 5x + 6 = 0 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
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
  - x = −1/3 or x = 2 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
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
  - x² = 4 (undo-mult-div: Multiply or divide both sides by the same number. / Multiplica los dos lados por el mismo número, o divídelos entre el mismo número.)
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
  - x = 8 or x = −4 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-sqrt-binomial**, harder: Solve (x + 6)² = 3
  - x + 6 = ±√3 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = −6 ± √3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, easy: Solve x² + 10x = 24
  - x² + 10x + 25 = 49 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x + 5)² = 49 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x + 5 = ±7 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = 2 or x = −12 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, typical: Solve x² − 4x = 21
  - x² − 4x + 4 = 25 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x − 2)² = 25 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x − 2 = ±5 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x = 7 or x = −3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
- **quad-complete-square**, harder: Solve x² + 6x = −7
  - x² + 6x + 9 = 2 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - (x + 3)² = 2 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x + 3 = ±√2 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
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
- **quad-discriminant**, easy: Simplify (13)² − 4(1)(11)
  - 169 − 44 (power: Read the equation: a is 1, b is 13 and c is 11. Then b² is 169 and 4ac is 44. / Lee la ecuación: a es 1, b es 13 y c es 11. Entonces b² es 169 y 4ac es 44.)
  - 125 (simplify-number: 125 is more than 0, so the equation has two real solutions. / 125 es mayor que 0, así que la ecuación tiene dos soluciones reales.)
- **quad-discriminant**, typical: Simplify (11)² − 4(6)(−12)
  - 121 + 288 (power: c is −12, and its minus sign comes along: −4 · 6 · (−12) is +288. / c es −12, y su signo menos va con él: −4 · 6 · (−12) es +288.)
  - 409 (simplify-number: 409 is more than 0, so there are two real solutions. / 409 es mayor que 0, así que hay dos soluciones reales.)
- **quad-discriminant**, harder: Simplify (−13)² − 4(7)(15)
  - 169 − 420 (power: First make one side 0: 7x² − 13x + 15 = 0. So c is 15, and (−13)² is 169. / Primero deja un lado en 0: 7x² − 13x + 15 = 0. Entonces c es 15, y (−13)² es 169.)
  - −251 (simplify-number: −251 is less than 0, so there are no real solutions. / −251 es menor que 0, así que no hay soluciones reales.)
- **quad-axis-vertex**, easy: Find the vertex of y = x² − 26x + 180
  - x = 13 (substitute: The vertex sits on the axis x = −b/(2a). Here b is −26 and a is 1, so 26/2. / El vértice está en el eje x = −b/(2a). Aquí b es −26 y a es 1, así que 26/2.)
  - y = 11 (simplify-number: Put 13 back in for x: 169 − 338 + 180. / Pon 13 en lugar de x: 169 − 338 + 180.)
  - (13, 11) (plot: The vertex is the point with that x and that y. / El vértice es el punto con esa x y esa y.)
- **quad-axis-vertex**, typical: Simplify −(−132)/(2 · 6)
  - 132/12 (substitute: The fold is the axis of symmetry, x = −b/(2a), with a = 6 and b = −132. / El doblez es el eje de simetría, x = −b/(2a), con a = 6 y b = −132.)
  - 11 (simplify-number: So the graph folds along x = 11. / Entonces la gráfica se dobla por x = 11.)
- **quad-axis-vertex**, harder: Find the vertex of y = −5x² − 130x − 832
  - x = −13 (substitute: −b/(2a) is 130/(−10), so watch both minus signs. / −b/(2a) es 130/(−10), así que cuida los dos signos menos.)
  - y = 13 (simplify-number: Put −13 in for x: −845 + 1690 − 832. / Pon −13 en lugar de x: −845 + 1690 − 832.)
  - (−13, 13) (plot: a is negative, so this is the highest point. / a es negativa, así que este es el punto más alto.)
- **quad-create-equation**, easy: Solve x(x + 4) = 21
  - x² + 4x = 21 (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
  - x² + 4x − 21 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 7)(x − 3) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 3 or x = −7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-create-equation**, typical: Solve x(x + 1) = 42
  - x² + x = 42 (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
  - x² + x − 42 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 7)(x − 6) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 6 or x = −7 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **quad-create-equation**, harder: Solve x(x + 3) = 54
  - x² + 3x = 54 (distribute: Multiply the term in front by every term inside the parentheses. / Multiplica el término de afuera por cada término de adentro del paréntesis.)
  - x² + 3x − 54 = 0 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (x + 9)(x − 6) = 0 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x = 6 or x = −9 (zero-product: If a product is 0, one of the factors is 0. Solve each one. / Si un producto es 0, uno de los factores es 0. Resuelve cada uno.)
- **stat-mean-median**, easy: Find the median of 47, 21, 68, 33, 59.
  - 21, 33, 47, 59, 68 (compute-statistic: The median is the middle number, so put the list in order first. / La mediana es el número del medio, así que primero ordena la lista.)
  - median = 47 (compute-statistic: Two numbers are below 47 and two are above it. / Hay dos números antes de 47 y dos después.)
- **stat-mean-median**, typical: Find the mean of 113, 146, 122, 131.
  - 113 + 146 + 122 + 131 = 512 (compute-statistic: The mean shares the total equally, so find the total first. / La media reparte el total en partes iguales, así que primero halla el total.)
  - mean = 512/4 = 128 (compute-statistic: There are 4 numbers, so divide the total by 4. / Hay 4 números, así que divide el total entre 4.)
- **stat-mean-median**, harder: Find the mean and the median of 118, 44, 73, 109.
  - mean = 344/4 = 86 (compute-statistic: The numbers add up to 344, and there are 4 of them. / Los números suman 344, y son 4.)
  - 44, 73, 109, 118 (compute-statistic: For the median, put the list in order. / Para la mediana, ordena la lista.)
  - mean = 86, median = 91 (compute-statistic: Two numbers are in the middle, 73 and 109. The median is halfway between them. / Hay dos números en el medio, 73 y 109. La mediana está justo entre los dos.)
- **stat-two-way-table**, easy: Simplify 170 − (31 + 47 + 53)
  - 170 − 131 (read-table: The four boxes add up to 170. The three we know add up to 131. / Las cuatro casillas suman 170. Las tres que conocemos suman 131.)
  - 39 (simplify-number: What is left is the new jazz songs. / Lo que falta son las canciones de jazz nuevo.)
- **stat-two-way-table**, typical: Simplify 34/(34 + 51 + 43 + 42)
  - 34/170 (read-table: "Of all the animals" means the whole table, so add the four boxes: 170. / "De todos los animales" es la tabla completa, así que suma las cuatro casillas: 170.)
  - 1/5 (compute-statistic: 34 goes into 170 five times. / 34 cabe cinco veces en 170.)
- **stat-two-way-table**, harder: Simplify (57 + 79)/(57 + 113 + 79 + 151)
  - 136/400 (read-table: Red is two boxes, 57 and 79. Everything is all four boxes, 400. / Lo rojo son dos casillas, 57 y 79. Todo son las cuatro casillas, 400.)
  - 0.34 (compute-statistic: Divide the part by the whole to get a decimal. / Divide la parte entre el total para tener un decimal.)
- **stat-conditional-association**, easy: Simplify 34/(34 + 51)
  - 34/85 (read-table: "Of the dogs" means only the dogs count: 34 + 51 is 85. / "De los perros" quiere decir que solo cuentan los perros: 34 + 51 es 85.)
  - 2/5 (compute-statistic: 34 and 85 both divide by 17. / 34 y 85 se dividen los dos entre 17.)
- **stat-conditional-association**, typical: Simplify 57/(57 + 133)
  - 57/190 (read-table: "Of the red things" means only red counts: 57 + 133 is 190. / "De las cosas rojas" quiere decir que solo cuenta lo rojo: 57 + 133 es 190.)
  - 0.3 (compute-statistic: Divide the part by that total to get a decimal. / Divide la parte entre ese total para tener un decimal.)
- **stat-conditional-association**, harder: Simplify 147/(147 + 63) − 171/(171 + 129)
  - 147/210 − 171/300 (read-table: The groups have different sizes, so compare parts, not counts. / Los grupos tienen distinto tamaño, así que compara partes, no cantidades.)
  - 0.7 − 0.57 (compute-statistic: Write each part as a decimal. / Escribe cada parte como decimal.)
  - 0.13 (simplify-number: The parts are not the same, so time of day and being on time look linked. / Las partes no son iguales, así que la hora y llegar a tiempo parecen estar relacionadas.)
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
- **found-plot-points**, easy: Plot the point that is 2 units to the right of the origin and 6 units down.
  - (2, −6) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **found-plot-points**, typical: Plot the points of y = −x for x = −1, 0 and 1.
  - (−1, 1) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - (0, 0) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (−1, 1), (0, 0), (1, −1) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **found-plot-points**, harder: The point (−4, 3) moves 7 units to the right and 7 units down. Where does it land?
  - (3, 3) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (3, −4) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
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
- **num-accuracy**, harder: Solve x² = 12. Round to the nearest hundredth.
  - x = ±√12 (square-root: Find the number that squares to this one. In an equation, keep both signs. / Busca el número que al cuadrado da este. En una ecuación, conserva los dos signos.)
  - x ≈ ±3.46 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **expr-interpret-context**, easy: A pottery class costs 5k + 16 dollars for k classes. What does 16 mean? (A) the fee paid once to sign up (B) the cost for each class you take (C) the total cost after one class (D) the number of classes you take [es] Un curso de cerámica cuesta 5k + 16 dólares por k clases. ¿Qué significa 16? (A) la cuota que se paga una vez al inscribirse (B) el costo de cada clase que tomas (C) el costo total después de una clase (D) el número de clases que tomas [key A] [skill expr-interpret-context] [tag B rate-start-swap]
  - the fee paid once to sign up (interpret: 16 is added once and does not change with k. / 16 se suma una sola vez y no cambia con k.)
- **expr-interpret-context**, typical: Rosa has 19 + 12w dollars saved after w weeks. What does 19 mean? (A) the money Rosa saves each week (B) the money Rosa had at the start (C) the number of weeks Rosa saves (D) the money Rosa has after a week [es] Rosa tiene 19 + 12w dólares ahorrados después de w semanas. ¿Qué significa 19? (A) el dinero que Rosa ahorra cada semana (B) el dinero que Rosa tenía al principio (C) el número de semanas que Rosa ahorra (D) el dinero que Rosa tiene después de una semana [key B] [skill expr-interpret-context] [tag A rate-start-swap]
  - the money Rosa had at the start (interpret: 19 is the amount when w is 0, before any change. / 19 es la cantidad cuando w es 0, antes de cualquier cambio.)
- **expr-interpret-context**, harder: A pool holds 160 − 5t liters after t minutes of draining. What does 160 mean? (A) the minutes it takes to drain (B) the liters in the pool at the start (C) the liters that drain out each minute (D) the liters left after one minute [es] Una piscina tiene 160 − 5t litros después de t minutos de vaciarse. ¿Qué significa 160? (A) los minutos que tarda en vaciarse (B) los litros de la piscina al principio (C) los litros que salen cada minuto (D) los litros que quedan después de un minuto [key B] [skill expr-interpret-context] [tag C rate-start-swap]
  - the liters in the pool at the start (interpret: 160 is the amount when t is 0, before any change. / 160 es la cantidad cuando t es 0, antes de cualquier cambio.)
- **sys-graph-solve**, easy: Graph y = x − 3 and y = −2x + 6. Where do the lines cross?
  - (0, −3), (1, −2) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (0, 6), (1, 4) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (3, 0) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-graph-solve**, typical: Graph x + y = −4 and y = 3x + 8. Where do the lines cross?
  - y = −x − 4 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (0, −4), (0, 8) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (−3, −1) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-graph-solve**, harder: Graph y = 3x + 9 and y = −3x − 15. Where do the lines cross?
  - (0, 9), (1, 12) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (0, −15), (1, −18) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (−4, −3) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-ineq-graph**, easy: Graph y ≤ −2x.
  - y = −2x (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - solid line y = −2x (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - solid line y = −2x, shaded below (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-ineq-graph**, typical: Graph −3x + y ≤ −1.
  - y ≤ 3x − 1 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - solid line y = 3x − 1, shaded below (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-ineq-graph**, harder: Graph −9x − 3y ≥ 9.
  - −3y ≥ 9 + 9x (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - y ≤ −3x − 3 (flip-inequality: Turn the sign around when you multiply or divide by a negative number. / Voltea el signo cuando multiplicas por un número negativo o divides entre un número negativo.)
  - solid line y = −3x − 3, shaded below (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-ineq-system-graph**, easy: Graph the system y ≥ −x + 4 and y ≥ −2x − 3.
  - solid line y = −x + 4, shaded above (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - solid line y = −2x − 3, shaded above (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - solid line y = −x + 4, shaded above; solid line y = −2x − 3, shaded above (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-ineq-system-graph**, typical: Graph the system x + y ≥ 5 and y ≥ 2x + 1.
  - y ≥ −x + 5 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - solid line y = −x + 5, shaded above (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - solid line y = −x + 5, shaded above; solid line y = 2x + 1, shaded above (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-ineq-system-graph**, harder: Graph the system −y < −x − 3 and y ≥ 2x + 1.
  - y > x + 3 (flip-inequality: Turn the sign around when you multiply or divide by a negative number. / Voltea el signo cuando multiplicas por un número negativo o divides entre un número negativo.)
  - dashed line y = x + 3, shaded above; solid line y = 2x + 1, shaded above (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-intersect-solve**, easy: Use the graphs of f(x) = 2x − 4 and g(x) = x − 1 to solve f(x) = g(x).
  - f(3) = 2 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - x = 3 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-intersect-solve**, typical: The table shows f and g. x: 0, 1, 2, 3, 4; f(x): −1, 2, 5, 8, 11; g(x): 7, 6, 5, 4, 3. For what x is f(x) = g(x)?
  - f(2) = 5 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - g(2) = 5 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - x = 2 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **sys-intersect-solve**, harder: Use the graphs of f(x) = −x² + 3 and g(x) = −x − 3 to solve f(x) = g(x).
  - (−2, −1) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - (3, −6) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - x = −2 or x = 3 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-interpret-notation**, easy: s(x) is the dollars Omar has saved after x weeks. What does s(8) = 41 mean? (A) after 41 weeks, Omar has saved 8 dollars (B) after 49 weeks, Omar has saved 41 dollars (C) Omar saves 41 dollars every 8 weeks (D) after 8 weeks, Omar has saved 41 dollars [es] s(x) son los dólares que Omar ha ahorrado después de x semanas. ¿Qué significa s(8) = 41? (A) después de 41 semanas, Omar ha ahorrado 8 dólares (B) después de 49 semanas, Omar ha ahorrado 41 dólares (C) Omar ahorra 41 dólares cada 8 semanas (D) después de 8 semanas, Omar ha ahorrado 41 dólares [key D] [skill func-interpret-notation] [tag A input-output-swap]
  - after 8 weeks, Omar has saved 41 dollars (interpret: The number inside the parentheses, 8, is the input. The output, 41, is what the function gives for it. / El número dentro del paréntesis, 8, es la entrada. La salida, 41, es lo que la función da para ella.)
- **func-interpret-notation**, typical: h(t) is the height in feet of a kite after t seconds. What does h(35) = 55 mean? (A) after 55 seconds, the kite is 35 feet high (B) after 35 seconds, the kite is 55 feet high (C) the kite rises 55 feet every 35 seconds (D) after 90 seconds, the kite is 55 feet high [es] h(t) es la altura en pies de una cometa después de t segundos. ¿Qué significa h(35) = 55? (A) después de 55 segundos, la cometa está a 35 pies de altura (B) después de 35 segundos, la cometa está a 55 pies de altura (C) la cometa sube 55 pies cada 35 segundos (D) después de 90 segundos, la cometa está a 55 pies de altura [key B] [skill func-interpret-notation] [tag A input-output-swap]
  - after 35 seconds, the kite is 55 feet high (interpret: The number inside the parentheses, 35, is the input. The output, 55, is what the function gives for it. / El número dentro del paréntesis, 35, es la entrada. La salida, 55, es lo que la función da para ella.)
- **func-interpret-notation**, harder: s(x) is the dollars Omar has saved after x weeks. What do s(6) = 23 and s(9) = 39 tell you? (A) the output grew by 16 from input 6 to input 9 (B) the output stayed at 23 from input 6 to input 9 (C) the output grew by 3 from input 23 to input 39 (D) the output grew by 62 from input 6 to input 9 [es] s(x) son los dólares que Omar ha ahorrado después de x semanas. ¿Qué te dicen s(6) = 23 y s(9) = 39? (A) la salida creció 16 de la entrada 6 a la entrada 9 (B) la salida se quedó en 23 de la entrada 6 a la entrada 9 (C) la salida creció 3 de la entrada 23 a la entrada 39 (D) la salida creció 62 de la entrada 6 a la entrada 9 [key A] [skill func-interpret-notation] [tag C input-output-swap]
  - the output grew by 16 from input 6 to input 9 (interpret: Inputs go inside the parentheses. The outputs went from 23 to 39, a change of 16. / Las entradas van dentro del paréntesis. Las salidas pasaron de 23 a 39, un cambio de 16.)
- **func-domain-range**, easy: The graph shows the points (−1, 1), (3, 3), (4, −2) and (5, −4). State the domain and range.
  - domain: {−1, 3, 4, 5} (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - range: {−4, −2, 1, 3} (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - domain: {−1, 3, 4, 5}; range: {−4, −2, 1, 3} (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-domain-range**, typical: The graph of f is the segment from (−2, 2) to (2, 3), with a closed dot at (−2, 2) and an open dot at (2, 3). State the domain and range.
  - domain: −2 ≤ x < 2 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - range: 2 ≤ y < 3 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - domain: −2 ≤ x < 2; range: 2 ≤ y < 3 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-domain-range**, harder: The graph of f is the parabola y = −2(x − 4)² − 5. State the domain and range.
  - domain: all real numbers (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - range: y ≤ −5 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - domain: all real numbers; range: y ≤ −5 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-domain-context**, easy: A school orders T-shirts for a club of 40 students. Let c(n) be the cost of n shirts. Which input makes sense? (A) n = 15.5 shirts (B) n = 20 shirts (C) n = 83 shirts (D) n = −20 shirts [es] Una escuela pide camisetas para un club de 40 estudiantes. Sea c(n) el costo de n camisetas. ¿Qué entrada tiene sentido? (A) n = 15.5 camisetas (B) n = 20 camisetas (C) n = 83 camisetas (D) n = −20 camisetas [key B] [skill func-domain-context] [tag A non-viable-answer] [tag C non-viable-answer] [tag D non-viable-answer]
  - n = 20 shirts (interpret: A count of shirts is a whole number from 0 to 40. / Un número de camisetas es un número entero de 0 a 40.)
- **func-domain-context**, typical: A candle burns for 10 hours. Let h(t) be its height after t hours. What is a sensible domain? (A) only the whole numbers from 1 to 10 (B) all the numbers from 0 to 10 (C) all the numbers greater than 10 (D) all the numbers from −10 to 10 [es] Una vela se quema durante 10 horas. Sea h(t) su altura después de t horas. ¿Cuál es un dominio razonable? (A) solo los números enteros de 1 a 10 (B) todos los números de 0 a 10 (C) todos los números mayores que 10 (D) todos los números de −10 a 10 [key B] [skill func-domain-context] [tag C non-viable-answer] [tag D non-viable-answer]
  - all the numbers from 0 to 10 (interpret: Time starts at 0 and can be any amount up to 10, even part of a unit. / El tiempo empieza en 0 y puede ser cualquier cantidad hasta 10, aun una parte de una unidad.)
- **func-domain-context**, harder: A school orders T-shirts for a club of 90 students. Let c(n) be the cost of n shirts. Which input makes sense? (A) n = 180 shirts (B) n = 50 shirts (C) n = −50 shirts (D) n = 6.5 shirts [es] Una escuela pide camisetas para un club de 90 estudiantes. Sea c(n) el costo de n camisetas. ¿Qué entrada tiene sentido? (A) n = 180 camisetas (B) n = 50 camisetas (C) n = −50 camisetas (D) n = 6.5 camisetas [key B] [skill func-domain-context] [tag A non-viable-answer] [tag C non-viable-answer] [tag D non-viable-answer]
  - n = 50 shirts (interpret: A count of shirts is a whole number from 0 to 90. / Un número de camisetas es un número entero de 0 a 90.)
- **func-intercepts-sign**, easy: The graph of f is the line y = 2x + 10. Find the x-intercept and the y-intercept.
  - x-intercept: (−5, 0) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - y-intercept: (0, 10) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - x-intercept: (−5, 0); y-intercept: (0, 10) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-intercepts-sign**, typical: The graph of f is the parabola y = x² + 4x − 5. Where is f positive?
  - zeros: x = −5 and x = 1 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x < −5 or x > 1 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-intercepts-sign**, harder: The graph of f is the parabola y = −x² − 3x + 4. Where is f negative?
  - zeros: x = −4 and x = 1 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - x < −4 or x > 1 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-increase-decrease**, easy: The graph of f is the parabola y = −(x − 3)² + 4. Where is f increasing?
  - vertex: (3, 4) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - (−∞, 3) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-increase-decrease**, typical: The graph of f is y = |x − 4| + 3. Where is f decreasing, and what is its minimum?
  - decreasing: x < 4 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - minimum: 3 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - decreasing: x < 4; minimum: 3 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-increase-decrease**, harder: The graph of f is the parabola y = −(x − 2)² + 7 for 1 ≤ x ≤ 5. Where is f increasing, and what is its maximum?
  - increasing: 1 < x < 2 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - maximum: 7 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - increasing: 1 < x < 2; maximum: 7 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-graph-story**, easy: Which graph shows y = 4x + 6? A: the line through (0, 6) and (1, 10). B: the line through (6, 0) and (7, 4). C: the line through (0, 6) and (4, 7).
  - A (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-graph-story**, typical: Sketch f(x) = 3x for 0 ≤ x ≤ 3 and f(x) = 9 for 3 < x ≤ 5.
  - closed dot at (0, 0) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - closed dot at (3, 9) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - closed dot at (0, 0); closed dot at (3, 9); closed dot at (5, 9); (4, 9) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **func-graph-story**, harder: Sketch y = 40 − 6x for 0 ≤ x ≤ 5.
  - (0, 40) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (0, 40), (5, 10) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **func-compare**, easy: f(x) = x + 4, and the table shows g: x: 0, 1, 2; g(x): 2, 6, 10. Which function has the greater y-intercept?
  - f(0) = 4 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - g(0) = 2 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - f (compare: Look at two values or features and say how they differ. / Mira dos valores o características y di en qué se diferencian.)
- **func-compare**, typical: f(x) = 5x, and the graph of g is the line through (0, 4) and (2, 12). Which function has the greater rate of change?
  - g(2) = 12 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - (12 − 4)/2 = 4 (unit-rate: Divide to find how much for one. / Divide para saber cuánto es por uno.)
  - f (compare: Look at two values or features and say how they differ. / Mira dos valores o características y di en qué se diferencian.)
- **func-compare**, harder: f(x) = 4x, and the table shows g: x: 0, 1, 2; g(x): 6, 8, 10. Which function has the greater value at x = 4?
  - f(4) = 16 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(4) = 14 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - f (compare: Look at two values or features and say how they differ. / Mira dos valores o características y di en qué se diferencian.)
- **func-graph-abs-sqrt**, easy: Graph f(x) = |x − 5| + 2.
  - (5, 2) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (6, 3) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (5, 2), (4, 3), (6, 3) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-graph-abs-sqrt**, typical: Graph f(x) = √(x + 5) + 3.
  - (−5, 3) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (−4, 4), (−1, 5) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (−5, 3), (−4, 4), (−1, 5) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-graph-abs-sqrt**, harder: Graph f(x) = 2|x + 4| − 1.
  - (−4, −1) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (−3, 1) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (−4, −1), (−5, 1), (−3, 1) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-piecewise-graph**, easy: Graph f(x) = −x + 2 for x < 3 and f(x) = x + 3 for x ≥ 3.
  - open dot at (3, −1) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (2, 0) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - closed dot at (3, 6) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (4, 7) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - open dot at (3, −1); (2, 0); closed dot at (3, 6); (4, 7) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **func-piecewise-graph**, typical: Graph f(x) = 5 for 0 ≤ x < 1 and f(x) = 2 for 1 ≤ x ≤ 3.
  - closed dot at (0, 5); open dot at (1, 5) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - closed dot at (0, 5); open dot at (1, 5); closed dot at (1, 2); closed dot at (3, 2) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **func-piecewise-graph**, harder: Graph f(x) = 2 for 0 < x ≤ 1 and f(x) = 3 for 1 < x ≤ 2 and f(x) = 5 for 2 < x ≤ 3.
  - open dot at (0, 2); closed dot at (1, 2) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - open dot at (0, 2); closed dot at (1, 2); open dot at (1, 3); closed dot at (2, 3); open dot at (2, 5); closed dot at (3, 5) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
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
  - g(x) = x² + 8x + 16 − 5 (distribute: Multiply out the parentheses. A square is the group times itself. / Desarrolla los paréntesis. Un cuadrado es el grupo multiplicado por sí mismo.)
  - g(x) = x² + 8x + 11 (combine-like-terms: Add the terms that are the same kind, like 3x and 2x. / Suma los términos que son del mismo tipo, como 3x y 2x.)
- **func-transform-horizontal**, harder: Simplify g(x) for f(x) = x² + 6x + 9 and g(x) = f(x + 4)
  - g(x) = (x + 4)² + 6(x + 4) + 9 (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - g(x) = x² + 8x + 16 + 6x + 24 + 9 (distribute: Multiply out the parentheses. A square is the group times itself. / Desarrolla los paréntesis. Un cuadrado es el grupo multiplicado por sí mismo.)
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
- **linf-slope-graph**, easy: The graph shows the line through (−3, −3) and (1, 13). What is its slope?
  - (13 − (−3))/(1 − (−3)) (unit-rate: Divide to find how much for one. / Divide para saber cuánto es por uno.)
  - 16/4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 4 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-slope-graph**, typical: The graph shows the line through (0, −3) and (5, 1). What is its slope?
  - (1 − (−3))/(5 − 0) (unit-rate: Divide to find how much for one. / Divide para saber cuánto es por uno.)
  - 4/5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-slope-graph**, harder: The graph shows the line through (6, 6) and (4, 0). What is its slope?
  - (0 − 6)/(4 − 6) (unit-rate: Divide to find how much for one. / Divide para saber cuánto es por uno.)
  - −6/−2 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - 3 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
- **linf-graph-slope-intercept**, easy: Graph y = −3x − 2.
  - (0, −2) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (1, −5) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - through (0, −2) and (1, −5) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **linf-graph-slope-intercept**, typical: Graph y = −(1/4)x + 5.
  - (0, 5) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (4, 4) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - through (0, 5) and (4, 4) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **linf-graph-slope-intercept**, harder: Graph −x + y = 3.
  - y = x + 3 (undo-add-sub: Add or subtract the same number on both sides. / Suma o resta el mismo número en los dos lados.)
  - (0, 3) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - through (0, 3) and (1, 4) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **linf-interpret**, easy: A plumber charges y = 7x + 15 dollars for x hours of work. What does the slope mean? (A) the cost goes up $15 for each hour (B) the cost is $7 before any work (C) the cost goes up $7 for each hour (D) the job takes 7 hours in all [es] Una plomera cobra y = 7x + 15 dólares por x horas de trabajo. ¿Qué significa la pendiente? (A) el costo sube $15 por cada hora (B) el costo es $7 antes de cualquier trabajo (C) el costo sube $7 por cada hora (D) el trabajo toma 7 horas en total [key C] [skill linf-interpret] [tag B rate-start-swap]
  - the cost goes up $7 for each hour (interpret: The slope, 7, is the change in y for each 1 added to x. / La pendiente, 7, es el cambio de y por cada 1 que se suma a x.)
- **linf-interpret**, typical: A candle is h = 35 − 5t centimeters tall after t hours. What does −5 mean? (A) the candle burns for 5 hours before it is gone (B) the candle is 5 centimeters tall at the start (C) the candle gets 5 centimeters taller each hour (D) the candle gets 5 centimeters shorter each hour [es] Una vela mide h = 35 − 5t centímetros después de t horas. ¿Qué significa −5? (A) la vela se quema 5 horas hasta acabarse (B) la vela mide 5 centímetros al principio (C) la vela crece 5 centímetros cada hora (D) la vela se acorta 5 centímetros cada hora [key D] [skill linf-interpret] [tag B rate-start-swap]
  - the candle gets 5 centimeters shorter each hour (interpret: The slope is −5, so h goes down 5 for each hour. / La pendiente es −5, por eso h baja 5 por cada hora.)
- **linf-interpret**, harder: Kai's savings are y = 38x + 165 dollars after x weeks. What does the point (0, 165) mean? (A) Kai has 0 dollars after 165 weeks pass (B) Kai has 165 dollars before any weeks pass (C) Kai adds 165 dollars to savings each week (D) Kai has 38 dollars before any weeks pass [es] Los ahorros de Kai son y = 38x + 165 dólares después de x semanas. ¿Qué significa el punto (0, 165)? (A) Kai tiene 0 dólares después de 165 semanas (B) Kai tiene 165 dólares antes de que pase cualquier semana (C) Kai suma 165 dólares a sus ahorros cada semana (D) Kai tiene 38 dólares antes de que pase cualquier semana [key B] [skill linf-interpret] [tag A input-output-swap] [tag C rate-start-swap]
  - Kai has 165 dollars before any weeks pass (interpret: In the point (0, 165), x is 0 weeks and y is 165 dollars. / En el punto (0, 165), x es 0 semanas y y es 165 dólares.)
- **exp-graph**, easy: Graph y = 2(3)^x.
  - y-intercept (0, 2) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - (1, 6) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (0, 2), (1, 6), (2, 18) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **exp-graph**, typical: Graph y = 3(2)^x.
  - (0, 3) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - (−1, 3/2) (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
  - (0, 3), (−1, 3/2), (1, 6) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **exp-graph**, harder: Graph y = 3^x − 1.
  - (0, 0) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - asymptote y = −1 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - (0, 0), (1, 2), (2, 8); asymptote y = −1 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **exp-write-points**, easy: Write an exponential function through (0, 8) and (1, 16)
  - b = 16/8 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - f(x) = 8(2)^x (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **exp-write-points**, typical: Write an exponential function for the table x: 0, 1, 2, 3; y: 11, 22, 44, 88
  - b = 22/11 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - y = 11(2)^x (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **exp-write-points**, harder: Write an exponential function for the table x: 0, 1, 2, 3; y: 162, 54, 18, 6
  - b = 54/162 (read-table: Find the values in the table and how they change. / Busca los valores en la tabla y cómo cambian.)
  - y = 162(1/3)^x (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
- **exp-compare-growth**, easy: Nora's savings start at $16 and grow by $28 each week. Sol's savings start at $4 and triple each week. Whose savings are larger after week 6? (A) Neither, because both amounts go up each week (B) Nora's, because adding $28 beats starting at $4 (C) Sol's, because the amount that triples passes the other (D) Nora's, because Nora has more in the first weeks [es] Los ahorros de Nora empiezan en $16 y crecen $28 cada semana. Los ahorros de Sol empiezan en $4 y se triplican cada semana. ¿Quién tiene más ahorros después de la semana 6? (A) Ninguno, porque las dos cantidades suben cada semana (B) los de Nora, porque sumar $28 le gana a empezar con $4 (C) los de Sol, porque la cantidad que se triplica pasa a la otra (D) los de Nora, porque Nora tiene más en las primeras semanas [key C] [skill exp-compare-growth] [tag B early-values-only] [tag D early-values-only]
  - Sol's, because the amount that triples passes the other (interpret: By week 3, the amount that triples is already ahead, and it pulls away after that. / Para la semana 3, la cantidad que se triplica ya va adelante, y después se aleja más.)
- **exp-compare-growth**, typical: For x = 0, 1, 2, 3, f(x) is 3, 27, 51, 75 and g(x) is 2, 4, 8, 16. The patterns go on. Which is greater at x = 11? (A) f(x), since it is greater for the first values (B) g(x), since it is multiplied by 2 each time (C) neither, since they will be equal by then (D) f(x), since it goes up by 24 each time [es] Para x = 0, 1, 2, 3, f(x) es 3, 27, 51, 75 y g(x) es 2, 4, 8, 16. Los patrones siguen. ¿Cuál es mayor en x = 11? (A) f(x), porque es mayor en los primeros valores (B) g(x), porque se multiplica por 2 cada vez (C) ninguna, porque para entonces serán iguales (D) f(x), porque sube 24 cada vez [key B] [skill exp-compare-growth] [tag A early-values-only] [tag D early-values-only]
  - g(x), since it is multiplied by 2 each time (interpret: g(x) is multiplied by 2 each step, while f(x) only adds 24. g(x) passes f(x) at x = 7. / g(x) se multiplica por 2 en cada paso, y f(x) solo suma 24. g(x) pasa a f(x) en x = 7.)
- **exp-compare-growth**, harder: Compare f(x) = 30x and g(x) = 2^x for x ≥ 1. Which statement is true? (A) f(x) is greater at first, so it stays greater (B) g(x) is greater for every value of x (C) g(x) is less at first, but later it is greater (D) f(x) and g(x) are equal for every x [es] Compara f(x) = 30x y g(x) = 2^x para x ≥ 1. ¿Qué afirmación es verdadera? (A) f(x) es mayor al principio, por eso sigue siendo mayor (B) g(x) es mayor para todo valor de x (C) g(x) es menor al principio, pero después es mayor (D) f(x) y g(x) son iguales para todo x [key C] [skill exp-compare-growth] [tag A early-values-only]
  - g(x) is less at first, but later it is greater (interpret: f(1) = 30 is more than g(1) = 2, but g(x) doubles each step and passes f(x) at x = 8. / f(1) = 30 es más que g(1) = 2, pero g(x) se duplica en cada paso y pasa a f(x) en x = 8.)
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
  - (1, 4) (plot: In vertex form a(x − h)² + k, the vertex is (h, k). Watch the sign of h. / En la forma de vértice a(x − h)² + k, el vértice es (h, k). Fíjate en el signo de h.)
- **quad-vertex-form-read**, typical: Find the vertex of y = 2(x − 3)² − 12
  - (3, −12) (plot: In vertex form a(x − h)² + k, the vertex is (h, k). Watch the sign of h. / En la forma de vértice a(x − h)² + k, el vértice es (h, k). Fíjate en el signo de h.)
- **quad-vertex-form-read**, harder: Find the vertex of y = 11 − 5(x − 2)²
  - (2, 11) (plot: In vertex form a(x − h)² + k, the vertex is (h, k). Watch the sign of h. / En la forma de vértice a(x − h)² + k, el vértice es (h, k). Fíjate en el signo de h.)
- **quad-vertex-form-convert**, easy: Rewrite in vertex form: y = x² − 8x + 19
  - y = (x² − 8x + 16) − 16 + 19 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - y = (x − 4)² + 3 (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
- **quad-vertex-form-convert**, typical: Rewrite in vertex form: y = x² + 8x + 7
  - y = (x² + 8x + 16) − 16 + 7 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - y = (x + 4)² − 9 (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
- **quad-vertex-form-convert**, harder: Rewrite in vertex form: f(x) = 2x² − 16x + 7
  - f(x) = 2(x² − 8x) + 7 (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - f(x) = 2(x² − 8x + 16) − 32 + 7 (complete-square: Add the number that makes a perfect square, on both sides. / Suma el número que forma un cuadrado perfecto, en los dos lados.)
  - f(x) = 2(x − 4)² − 25 (rewrite-form: Write the same thing a different way, without changing its value. / Escribe lo mismo de otra manera, sin cambiar su valor.)
- **quad-graph-features**, easy: Graph y = x² + 2x − 15. Label the vertex, the zeros and the y-intercept.
  - vertex (−1, −16) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - zeros (−5, 0), (3, 0) (factor: Write the expression as a product. / Escribe la expresión como un producto.)
  - y-intercept (0, −15) (substitute: Put a number or an expression in place of the letter. / Pon un número o una expresión en lugar de la letra.)
  - vertex (−1, −16); zeros (−5, 0), (3, 0); y-intercept (0, −15) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **quad-graph-features**, typical: Graph y = x² + 4x − 5. Label the vertex, the axis of symmetry and the y-intercept.
  - axis of symmetry x = −2 (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - vertex (−2, −9) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - vertex (−2, −9); axis of symmetry x = −2; y-intercept (0, −5); (−4, −5) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **quad-graph-features**, harder: Graph y = (x − 2)² − 4. Label the vertex and the y-intercept.
  - vertex (2, −4) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - y-intercept (0, 0) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
  - vertex (2, −4); y-intercept (0, 0); (4, 0) (graph: Draw the graph, or read what it shows. / Dibuja la gráfica, o lee lo que muestra.)
- **quad-interpret-context**, easy: A ball's height is h(t) = −16t² + 32t + 4 feet after t seconds. Its vertex is (1, 20). What does the vertex mean? (A) the ball is highest, 1 foot, after 20 seconds (B) the ball hits the ground after 1 second (C) the ball starts out 20 feet above the ground (D) the ball is highest, 20 feet, after 1 second [es] La altura de una pelota es h(t) = −16t² + 32t + 4 pies después de t segundos. Su vértice es (1, 20). ¿Qué significa el vértice? (A) la pelota está más alta, a 1 pie, a los 20 segundos (B) la pelota cae al suelo después de 1 segundo (C) la pelota empieza a 20 pies sobre el suelo (D) la pelota está más alta, a 20 pies, después de 1 segundo [key D] [skill quad-interpret-context] [tag A input-output-swap] [tag B intercept-axis-swap]
  - the ball is highest, 20 feet, after 1 second (interpret: The vertex is the top of the path: at t = 1, the height is 20 feet. / El vértice es la parte más alta del camino: en t = 1, la altura es 20 pies.)
- **quad-interpret-context**, typical: A rock is thrown from the ground, and h(t) = −48t(t − 4) is its height in feet after t seconds. What does the zero t = 4 mean? (A) the rock rises 4 feet each second (B) the rock is highest after 4 seconds (C) the rock starts 4 feet above the ground (D) the rock lands on the ground after 4 seconds [es] Se lanza una roca desde el suelo, y h(t) = −48t(t − 4) es su altura en pies después de t segundos. ¿Qué significa el cero t = 4? (A) la roca sube 4 pies cada segundo (B) la roca está más alta a los 4 segundos (C) la roca empieza a 4 pies sobre el suelo (D) la roca cae al suelo a los 4 segundos [key D] [skill quad-interpret-context] [tag C intercept-axis-swap]
  - the rock lands on the ground after 4 seconds (interpret: At a zero, the height is 0, so the rock is on the ground at t = 4. / En un cero, la altura es 0, por eso la roca está en el suelo en t = 4.)
- **quad-interpret-context**, harder: A model for a ball's height has zeros t = −1 and t = 7, with t in seconds after it is thrown. When does the ball hit the ground? (A) at 6 seconds after the throw (B) at −1 seconds after the throw (C) at −1 and at 7 seconds (D) at 7 seconds after the throw [es] Un modelo de la altura de una pelota tiene ceros t = −1 y t = 7, con t en segundos después de lanzarla. ¿Cuándo cae la pelota al suelo? (A) a los 6 segundos del lanzamiento (B) a los −1 segundos del lanzamiento (C) a los −1 y a los 7 segundos (D) a los 7 segundos del lanzamiento [key D] [skill quad-interpret-context] [tag B non-viable-answer] [tag C non-viable-answer]
  - at 7 seconds after the throw (interpret: A time after the throw can't be negative, so only t = 7 fits the story. / Un tiempo después del lanzamiento no puede ser negativo, por eso solo t = 7 encaja con la historia.)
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
  - s² = 177.5/5 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - s ≈ 5.96 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-std-dev**, harder: Find the sample standard deviation of 17, 13, 13, 24, 35, 34, 18. Round to the nearest hundredth.
  - 17 + 13 + 13 + 24 + 35 + 34 + 18 = 154 (compute-statistic: Find a number that describes the data, like the mean. / Halla un número que describe los datos, como la media.)
  - mean = 154/7 = 22 (simplify-number: Work out one number: a fraction, a product, a sum. / Calcula un número: una fracción, un producto, una suma.)
  - s ≈ 9.31 (simplify-number: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-compare-distributions**, easy: Room 1: mean 14 quiz scores, IQR 5. Room 2: mean 23, IQR 15. Which statement compares both the centers and the spreads? (A) Room 2 has the higher mean, so Room 2 is better in every way (B) Room 1's mean of 14 is less than Room 2's IQR of 15, so Room 2 is ahead (C) Room 2 has the higher mean, and Room 2 has the larger IQR (D) Room 1 has the higher mean, and Room 2 has the larger IQR [es] El salón 1: media 14 notas de quiz, rango intercuartil 5. El salón 2: media 23, rango intercuartil 15. ¿Qué afirmación compara los centros y las dispersiones? (A) El salón 2 tiene la media más alta, por eso es mejor en todo (B) La media del salón 1, 14, es menor que el rango intercuartil del salón 2, 15, por eso gana el salón 2 (C) El salón 2 tiene la media más alta, y el salón 2 tiene el rango intercuartil mayor (D) El salón 1 tiene la media más alta, y el salón 2 tiene el rango intercuartil mayor [key C] [skill stat-compare-distributions] [tag A center-only] [tag B mixed-measures]
  - Room 2 has the higher mean, and Room 2 has the larger IQR (interpret: Compare mean with mean and IQR with IQR: the bigger IQR means the data is more spread out. / Compara media con media y rango intercuartil con rango intercuartil: el rango intercuartil mayor significa que los datos están más dispersos.)
- **stat-compare-distributions**, typical: Room 1: 27, 31, 35, 39, 43. Room 2: 31, 33, 35, 37, 39. Which statement compares both the centers and the spreads? (A) the medians are the same, so the two groups are alike in every way (B) the medians are the same, but Room 2 is more spread out (C) Room 2's median is more than Room 1's range, so Room 2 is ahead (D) the medians are the same, but Room 1 is more spread out [es] El salón 1: 27, 31, 35, 39, 43. El salón 2: 31, 33, 35, 37, 39. ¿Qué afirmación compara los centros y las dispersiones? (A) las medianas son iguales, por eso los dos grupos son iguales en todo (B) las medianas son iguales, pero el salón 2 está más disperso (C) la mediana del salón 2 es mayor que el rango del salón 1, por eso va adelante (D) las medianas son iguales, pero el salón 1 está más disperso [key D] [skill stat-compare-distributions] [tag A center-only] [tag C mixed-measures]
  - the medians are the same, but Room 1 is more spread out (interpret: Both lists have the median 35. The range of Room 1 is bigger, so its data is more spread out. / Las dos listas tienen la mediana 35. El rango del salón 1 es mayor, por eso sus datos están más dispersos.)
- **stat-compare-distributions**, harder: Farm 1: 53, 54, 55, 56, 57. Farm 2: 47, 51, 55, 59, 63. Which statement compares both the centers and the spreads? (A) the medians are the same, so the two groups are alike in every way (B) the medians are the same, but Farm 1 is more spread out (C) Farm 1's median is more than Farm 2's range, so Farm 1 is ahead (D) the medians are the same, but Farm 2 is more spread out [es] La granja 1: 53, 54, 55, 56, 57. La granja 2: 47, 51, 55, 59, 63. ¿Qué afirmación compara los centros y las dispersiones? (A) las medianas son iguales, por eso los dos grupos son iguales en todo (B) las medianas son iguales, pero la granja 1 está más dispersa (C) la mediana de la granja 1 es mayor que el rango de la granja 2, por eso va adelante (D) las medianas son iguales, pero la granja 2 está más dispersa [key D] [skill stat-compare-distributions] [tag A center-only] [tag C mixed-measures]
  - the medians are the same, but Farm 2 is more spread out (interpret: Both lists have the median 55. The range of Farm 2 is bigger, so its data is more spread out. / Las dos listas tienen la mediana 55. El rango de la granja 2 es mayor, por eso sus datos están más dispersos.)
- **stat-scatter-association**, easy: Make a scatter plot of (1, 40), (3, 32), (5, 22), (7, 18), (9, 7). Is the association positive or negative?
  - negative (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **stat-scatter-association**, typical: Make a scatter plot of (2, 9), (4, 15), (6, 18), (8, 26), (10, 30), (12, 38), (14, 42). Describe the association.
  - positive association (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **stat-scatter-association**, harder: Make a scatter plot of (3, 31), (4, 26), (5, 22), (6, 17), (7, 15), (8, 7), (9, 7). Describe the direction and strength of the association.
  - strong negative association (plot: Put a point on the line or the grid, or read one off it. / Marca un punto en la recta o la cuadrícula, o léelo de ahí.)
- **stat-interpret-slope-intercept**, easy: A line of best fit for hours studied, x, and test score, y, is y = 7x + 43. What does 7 mean? (A) a student who studies 0 hours scores about 7 points (B) a typical student studies about 7 hours for the test (C) each extra hour of study goes with about 43 more points (D) each extra hour of study goes with about 7 more points [es] Una recta de mejor ajuste para las horas de estudio, x, y la nota del examen, y, es y = 7x + 43. ¿Qué significa 7? (A) un estudiante que estudia 0 horas saca unos 7 puntos (B) un estudiante típico estudia unas 7 horas para el examen (C) cada hora más de estudio va con unos 43 puntos más (D) cada hora más de estudio va con unos 7 puntos más [key D] [skill stat-interpret-slope-intercept] [tag A rate-start-swap]
  - each extra hour of study goes with about 7 more points (interpret: 7 is the slope: the predicted change in y for each 1 added to x. / 7 es la pendiente: el cambio predicho de y por cada 1 que se suma a x.)
- **stat-interpret-slope-intercept**, typical: A line of best fit for the temperature in °F, x, and drinks sold at a stand, y, is y = 1.6x + 47. What does 1.6 mean? (A) each extra degree goes with about 47 more drinks sold (B) a day at 0 degrees goes with about 1.6 drinks sold (C) each extra degree goes with about 1.6 more drinks sold (D) a typical day in the data is about 1.6 degrees [es] Una recta de mejor ajuste para la temperatura en °F, x, y las bebidas vendidas en un puesto, y, es y = 1.6x + 47. ¿Qué significa 1.6? (A) cada grado más va con unas 47 bebidas más vendidas (B) un día a 0 grados va con unas 1.6 bebidas vendidas (C) cada grado más va con unas 1.6 bebidas más vendidas (D) un día típico en los datos tiene unos 1.6 grados [key C] [skill stat-interpret-slope-intercept] [tag B rate-start-swap]
  - each extra degree goes with about 1.6 more drinks sold (interpret: 1.6 is the slope: the predicted change in y for each 1 added to x. / 1.6 es la pendiente: el cambio predicho de y por cada 1 que se suma a x.)
- **stat-interpret-slope-intercept**, harder: A line of best fit for the age of a puppy in weeks, x, and its weight in pounds, y, is y = 2.8x + 16. What does 2.8 mean? (A) each extra week of age goes with about 2.8 more pounds (B) each extra week of age goes with about 16 more pounds (C) a typical puppy is about 2.8 weeks old in the data (D) a puppy that is 0 weeks old weighs about 2.8 pounds [es] Una recta de mejor ajuste para la edad de un cachorro en semanas, x, y su peso en libras, y, es y = 2.8x + 16. ¿Qué significa 2.8? (A) cada semana más de edad va con unas 2.8 libras más (B) cada semana más de edad va con unas 16 libras más (C) un cachorro típico tiene unas 2.8 semanas en los datos (D) un cachorro de 0 semanas pesa unas 2.8 libras [key A] [skill stat-interpret-slope-intercept] [tag D rate-start-swap]
  - each extra week of age goes with about 2.8 more pounds (interpret: 2.8 is the slope: the predicted change in y for each 1 added to x. / 2.8 es la pendiente: el cambio predicho de y por cada 1 que se suma a x.)
- **stat-correlation-r**, easy: Find the correlation coefficient r for (1, 10), (3, 17), (5, 22), (7, 25), (9, 32). Round to the nearest hundredth.
  - r ≈ 0.99 (compute-statistic: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-correlation-r**, typical: Find the correlation coefficient r for (2, 35), (4, 29), (6, 31), (8, 29), (10, 27), (12, 23) and describe the association. Round to the nearest hundredth.
  - r ≈ -0.91, strong negative association (compute-statistic: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-correlation-r**, harder: Find the correlation coefficient r for (1, 6), (2, 1), (3, 13), (4, 13), (5, 15), (6, 17), (7, 9), (8, 21). Round to the nearest hundredth.
  - r ≈ 0.73 (compute-statistic: Keep every digit until here, then round once to the place the problem asks for. / Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.)
- **stat-correlation-causation**, easy: A study finds a positive link between shoe size and reading level in children. Which statement is best? (A) the two are linked, but that does not show a cause (B) having higher reading levels causes bigger shoe sizes (C) having bigger shoe sizes causes higher reading levels (D) the two amounts have no link at all [es] Un estudio encuentra una relación positiva entre la talla de zapato y el nivel de lectura en los niños. ¿Qué afirmación es la mejor? (A) los dos están relacionados, pero eso no muestra una causa (B) si hay niveles de lectura más altos, eso causa tallas de zapato más grandes (C) si hay tallas de zapato más grandes, eso causa niveles de lectura más altos (D) las dos cantidades no tienen ninguna relación [key A] [skill stat-correlation-causation] [tag B correlation-as-cause] [tag C correlation-as-cause]
  - the two are linked, but that does not show a cause (interpret: Both could go up because of something else, like getting older. / Los dos podrían subir por otra cosa, como crecer en edad.)
- **stat-correlation-causation**, typical: For many towns, firefighters at a fire and damage from the fire have a correlation of r = 0.93. Does this show that one causes the other? (A) No, a strong link alone can’t show a cause (B) Yes, they go up together, so one causes the other (C) Yes, r is close to 1, so one causes the other (D) No, a value of r must be exactly 1 to show it [es] En muchos pueblos, los bomberos en un incendio y el daño del incendio tienen una correlación de r = 0.93. ¿Muestra esto que uno causa el otro? (A) No, una relación fuerte sola no puede mostrar una causa (B) Sí, suben juntos, por eso uno causa el otro (C) Sí, r está cerca de 1, por eso uno causa el otro (D) No, el valor de r tiene que ser exactamente 1 para mostrarlo [key A] [skill stat-correlation-causation] [tag B correlation-as-cause] [tag C correlation-as-cause]
  - No, a strong link alone can’t show a cause (interpret: Even a strong r only shows a link. Something else, like the size of the fire, could drive both. / Aun una r fuerte solo muestra una relación. Otra cosa, como el tamaño del incendio, podría mover a los dos.)
- **stat-correlation-causation**, harder: A school wants to know if a morning snack helps students focus. Which plan could show a cause? (A) an experiment with two groups chosen at random (B) a survey that finds a strong link between the two (C) asking a few students what they think about it (D) a scatter plot of past data with r close to 1 [es] Una escuela quiere saber si una merienda en la mañana ayuda a concentrarse. ¿Qué plan podría mostrar una causa? (A) un experimento con dos grupos elegidos al azar (B) una encuesta que encuentra una relación fuerte entre los dos (C) preguntar a unos pocos estudiantes qué opinan (D) un diagrama de dispersión de datos pasados con r cerca de 1 [key A] [skill stat-correlation-causation] [tag B correlation-as-cause] [tag D correlation-as-cause]
  - an experiment with two groups chosen at random (interpret: Only a random experiment keeps other causes the same in both groups. / Solo un experimento al azar mantiene las otras causas iguales en los dos grupos.)
