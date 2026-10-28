# Content report: every unit (small steps, section 5)

Written by `node scripts/content-gen.js` (seed 20261027) from `scripts/content-templates.js` (foundations and linear equations, part 1) and `scripts/content-templates-part2*.js` (the other units, part 2); the pipeline and its rules are `docs/content-prompts.md`. Every problem below was verified by the engine before it was kept: the solution finishes one move per line, and the sample's planted mistake is flagged on exactly that line. "Named" is how often the engine also names the planted mistake type (the hint and the warm-up then match it; otherwise the student gets the general hint for a line that doesn't follow). Part 2's content for the units the engine only partly reads is stories with a hidden numeric target (a slope, a mean, a term, an intercept): the engine checks every line of the arithmetic, and the reasoning that chooses it lives in the story, the hints and the examples.

**In all:** 828 practice problems (370 stories), 736 check-up items and 276 worked examples (99 hand-written, 183 generated) over 92 skills; the engine named the planted mistake in 617 of 828 samples. 49 skills got nothing (listed below with the reason).

## foundations (part 1)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Add and subtract integers<br><sub>`found-integer-add-sub`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide integers<br><sub>`found-integer-mult-div`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Plot and read points on a number line and the coordinate plane<br><sub>`found-plot-points`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Use inequality symbols and graph a simple inequality on a number line<br><sub>`found-inequality-graph`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | inequality-endpoint (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the greatest common factor and use it to simplify a fraction<br><sub>`found-gcf`</sub> | partial | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Add and subtract fractions with unlike denominators<br><sub>`found-fraction-add-sub`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 44% | add-across-fractions (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide fractions<br><sub>`found-fraction-mult-div`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | arithmetic (3), fraction-divide-flip (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate whole-number powers, including negative bases<br><sub>`found-powers`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (5), negative-square (3), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find square roots of perfect squares<br><sub>`found-perfect-square-roots`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Classify a number as rational or irrational<br><sub>`found-classify-rational`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Use the order of operations on a numerical expression<br><sub>`found-order-of-operations`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 44% | order-of-operations (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate an algebraic expression for given values<br><sub>`found-evaluate-expression`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 56% | order-of-operations (4), arithmetic (2), sign-slip (2), negative-square (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Translate a verbal phrase into an algebraic expression<br><sub>`found-write-expression`</sub> | partial | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Read a term: 3x means 3 copies of x<br><sub>`found-term-meaning`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 56% | combine-unlike (4), like-terms-exponent (3), dropped-variable (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Combine like terms in a linear expression<br><sub>`found-combine-like-terms`</sub> | checkable | 3 / 3 / 3 (+12 in the bank) | 3 | 8 | 3 | 100% | combine-unlike (3), like-terms-exponent (1), dropped-variable (1), sign-slip (4) | every step |
| Distribute a positive number over a sum or difference<br><sub>`found-distribute`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | distribute-partial (9) | every step |
| Distribute a negative number over a sum or difference<br><sub>`found-distribute-negative`</sub> | checkable | 3 / 3 / 3 (+4 in the bank) | 3 | 8 | 3 | 100% | distribute-negative (9) | every step |
| Solve a one-step linear equation<br><sub>`found-one-step-equation`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | move-term-sign (4), inverse-operation (4), sign-slip (1) | every step |
| Find a unit rate from a ratio or a table<br><sub>`found-unit-rate`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (6), fraction-divide-flip (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a percent of a number or the whole from a part<br><sub>`found-percent-of`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | arithmetic (3), inverse-operation (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Apply a percent increase or decrease with a multiplier<br><sub>`found-percent-change`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 33% | growth-factor-rate (6), arithmetic (3) | every line is checked against the line before it; the final form is what the engine can judge |

## number (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Convert units using conversion factors<br><sub>`num-unit-conversion`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Choose a sensible level of accuracy when reporting an answer<br><sub>`num-accuracy`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Simplify the square root of a whole number<br><sub>`num-simplify-sqrt`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Add and subtract square roots<br><sub>`num-add-sub-radicals`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 44% | combine-unlike (5), sign-slip (2), arithmetic (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide square roots<br><sub>`num-mult-div-radicals`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (8), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Rationalize a denominator of the form a/√b<br><sub>`num-rationalize`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Classify a sum or product of rational and irrational numbers<br><sub>`num-classify-sum-product`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |

## expressions (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Write a polynomial in standard form and name its parts<br><sub>`expr-poly-standard-form`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 3 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Interpret the parts of an expression in a real-world context<br><sub>`expr-interpret-context`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Add and subtract polynomials<br><sub>`expr-add-sub-poly`</sub> | checkable | 3 / 3 / 3 (+3 in the bank) | 3 | 8 | 3 | 100% | combine-unlike (3), distribute-negative (4), setup-reversed-order (2) | every step |
| Multiply monomials using the product rule<br><sub>`expr-mult-monomials`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | exponent-rules (7), sign-slip (2) | every step |
| Raise a monomial to a power<br><sub>`expr-power-monomial`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 67% | exponent-rules (6), sign-slip (3) | every step |
| Divide monomials and use the zero exponent<br><sub>`expr-divide-monomials`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | exponent-rules (9) | every step |
| Multiply a polynomial by a monomial<br><sub>`expr-mono-times-poly`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 33% | distribute-partial (7), distribute-negative (2) | every step |
| Multiply two binomials<br><sub>`expr-binomial-product`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 78% | square-binomial (3), sign-slip (4), distribute-partial (2) | every step |
| Square a binomial<br><sub>`expr-square-binomial`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 67% | square-binomial (3), sign-slip (3), exponent-rules (3) | every step |
| Multiply a binomial by a trinomial<br><sub>`expr-poly-product`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 33% | distribute-partial (3), sign-slip (3), distribute-negative (3) | every step |
| Factor out the greatest common factor<br><sub>`expr-factor-gcf`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | factoring (8), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Factor a trinomial x² + bx + c<br><sub>`expr-factor-trinomial`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 44% | factoring (4), sign-slip (5) | every step |
| Factor a difference of two squares<br><sub>`expr-factor-dos`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 56% | sign-slip (4), factoring (5) | every step |
| Factor completely: take out the GCF, then factor what is left<br><sub>`expr-factor-completely`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 33% | sign-slip (5), factoring (3), distribute-negative (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Factor by treating x² (or another expression) as one quantity<br><sub>`expr-factor-structure`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | exponent-rules (3), factoring (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Rewrite an exponential expression using exponent rules<br><sub>`expr-exp-rewrite`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 0% | exponent-rules (9) | every line is checked against the line before it; the final form is what the engine can judge |

## linear-equations (part 1)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Solve a two-step linear equation<br><sub>`lin-two-step`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 89% | move-term-sign (4), inverse-operation (3), sign-slip (2) | every step |
| Solve a linear equation that needs like terms combined first<br><sub>`lin-combine-first`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 33% | combine-unlike (3), like-terms-exponent (2), move-term-sign (2), sign-slip (1), inverse-operation (1) | every step |
| Solve a linear equation that needs the distributive property<br><sub>`lin-distribute`</sub> | checkable | 3 / 3 / 3 (+5 in the bank) | 3 | 8 | 3 | 89% | distribute-partial (5), move-term-sign (1), distribute-negative (3) | every step |
| Solve a linear equation with variables on both sides<br><sub>`lin-vars-both-sides`</sub> | checkable | 3 / 3 / 3 (+5 in the bank) | 3 | 8 | 3 | 100% | move-term-sign (7), distribute-partial (1), sign-slip (1) | every step |
| Solve a linear equation with fraction or decimal coefficients<br><sub>`lin-fractions-decimals`</sub> | checkable | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 3 | 89% | inverse-operation (6), move-term-sign (2), fraction-clearing (1) | every step |
| Recognize a linear equation with no solution or infinitely many solutions<br><sub>`lin-special-cases`</sub> | partial | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 33% | special-case-mixup (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Justify each step of solving an equation with a property<br><sub>`lin-justify-steps`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | inverse-operation (3), move-term-sign (4), one-side-only (1), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write a one-variable linear equation for a real-world situation<br><sub>`lin-create-equation`</sub> | partial | 3 / 3 / 3 (+4 in the bank) | 9 | 8 | 3 | 100% | rate-start-swap (3), setup-wrong-operation (2), word-setup (4) | every line is checked against the line before it; the final form is what the engine can judge |
| Solve a two-step linear inequality<br><sub>`lin-ineq-two-step`</sub> | checkable | 3 / 3 / 3 (+3 in the bank) | 3 | 8 | 3 | 100% | inequality-endpoint (4), move-term-sign (2), one-side-only (2), divide-one-term (1) | every step |
| Solve a linear inequality that requires reversing the sign<br><sub>`lin-ineq-flip`</sub> | checkable | 3 / 3 / 3 (+3 in the bank) | 3 | 8 | 3 | 89% | inequality-flip (7), sign-slip (1), distribute-negative (1) | every step |
| Write a one-variable linear inequality for a real-world situation<br><sub>`lin-ineq-create`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 9 | 8 | 3 | 100% | inequality-words (5), rate-start-swap (2), move-term-sign (1), inverse-operation (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Interpret the solution of an equation or inequality in context<br><sub>`lin-interpret-solution`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 100% | inverse-operation (3), move-term-sign (2), inequality-flip (1), sign-slip (2), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Rewrite a formula or a two-variable equation to solve for a given variable<br><sub>`lin-formula-rearrange`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Solve a linear equation whose coefficients are letters<br><sub>`lin-literal-coef`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Solve a compound inequality (and / or) [enrichment]<br><sub>`lin-ineq-compound`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 11% | one-side-only (5), inequality-endpoint (1), inequality-flip (3) | every step |

## systems (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Solve a system of two linear equations by graphing<br><sub>`sys-graph-solve`</sub> | partial | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Solve a system of linear equations by substitution<br><sub>`sys-substitution`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | distribute-partial (3), move-term-sign (4), substituted-same-equation (2) | every step |
| Solve a system of linear equations by elimination<br><sub>`sys-elimination`</sub> | checkable | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 3 | 33% | sign-slip (4), move-term-sign (2), distribute-partial (2), elimination-alignment (1) | every step |
| Determine whether a linear system has one, no, or infinitely many solutions<br><sub>`sys-number-of-solutions`</sub> | partial | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | special-case-mixup (8), move-term-sign (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write a system of linear equations for a real-world situation<br><sub>`sys-create`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 0% | setup-wrong-operation (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Write a linear inequality or a system of linear inequalities in two variables for a real-world situation<br><sub>`sys-create-ineq`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Graph a linear inequality in two variables<br><sub>`sys-ineq-graph`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Graph a system of linear inequalities and identify its solution region<br><sub>`sys-ineq-system-graph`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Solve f(x) = g(x) using the intersection of two graphs or a table<br><sub>`sys-intersect-solve`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Solve a linear-quadratic system algebraically<br><sub>`sys-linquad-solve`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 100% | move-term-sign (3), zero-product (3), sign-slip (2), lost-solution (1) | every line is checked against the line before it; the final form is what the engine can judge |

## functions (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Decide whether a relation is a function<br><sub>`func-is-function`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Evaluate a function at a given input from a rule, table, or graph<br><sub>`func-evaluate`</sub> | partial | 3 / 3 / 3 | 5 | 8 | 3 | 67% | order-of-operations (2), arithmetic (1), sign-slip (3), negative-square (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Interpret a function notation statement in context<br><sub>`func-interpret-notation`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| State the domain and range from points, a table, or a graph<br><sub>`func-domain-range`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Choose an appropriate domain for a function in context<br><sub>`func-domain-context`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Identify intercepts and where a function is positive or negative<br><sub>`func-intercepts-sign`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Identify where a function increases or decreases and its maximum or minimum<br><sub>`func-increase-decrease`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Sketch or choose a graph that matches a description of a situation<br><sub>`func-graph-story`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Calculate and interpret average rate of change over an interval<br><sub>`func-avg-rate`</sub> | partial | 3 / 3 / 3 | 5 | 8 | 3 | 100% | sign-slip (6), arithmetic (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Compare properties of two functions shown in different ways<br><sub>`func-compare`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Graph absolute value and square root functions and show key features<br><sub>`func-graph-abs-sqrt`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Evaluate a piecewise function, including a step function<br><sub>`func-piecewise`</sub> | partial | 3 / 3 / 3 | 7 | 8 | 3 | 22% | inequality-endpoint (7), sign-slip (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Graph a piecewise function, including a step function<br><sub>`func-piecewise-graph`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Describe the effect of f(x) + k on a graph and find k<br><sub>`func-transform-vertical`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Describe the effect of f(x + k) on a graph<br><sub>`func-transform-horizontal`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Describe the effect of k·f(x) on a graph<br><sub>`func-transform-stretch`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |

## linear-functions (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Find the slope of a line from its graph<br><sub>`linf-slope-graph`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Find the slope (rate of change) from two points or a table<br><sub>`linf-slope-points`</sub> | partial | 3 / 3 / 3 | 7 | 8 | 3 | 78% | arithmetic (3), sign-slip (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Graph a line from slope-intercept form<br><sub>`linf-graph-slope-intercept`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Recognize zero and undefined slope and graph horizontal and vertical lines<br><sub>`linf-horizontal-vertical`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | arithmetic (6), sign-slip (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Check whether an ordered pair is a solution of an equation, an inequality, or a system<br><sub>`linf-point-on-line`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | sign-slip (6), arithmetic (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the intercepts of a line and use them to graph it<br><sub>`linf-graph-intercepts`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 78% | inverse-operation (3), arithmetic (2), sign-slip (1), move-term-sign (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Write the equation of a line from its slope and a point, or from two points<br><sub>`linf-write-equation`</sub> | partial | 3 / 3 / 3 | 7 | 8 | 3 | 78% | move-term-sign (6), sign-slip (2), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Interpret the slope and y-intercept of a linear function in context<br><sub>`linf-interpret`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Write and use a linear function to model a situation<br><sub>`linf-model`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 33% | rate-start-swap (5), add-vs-multiply (1), setup-wrong-operation (2), order-of-operations (1) | every line is checked against the line before it; the final form is what the engine can judge |

## exponential (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Decide whether a table shows a linear or an exponential function<br><sub>`exp-linear-or-exp-table`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Decide whether a situation is linear or exponential from its description<br><sub>`exp-linear-or-exp-context`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Identify the starting amount, growth or decay factor, and percent rate in a(b)^x<br><sub>`exp-interpret-params`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 11% | growth-factor-rate (8), arithmetic (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate an exponential function or model for a given input<br><sub>`exp-evaluate`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 56% | add-vs-multiply (4), arithmetic (5) | every line is checked against the line before it; the final form is what the engine can judge |
| Write an exponential function from a description<br><sub>`exp-write-context`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 9 | 8 | 3 | 89% | add-vs-multiply (3), growth-factor-rate (3), rate-start-swap (1), word-setup (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Graph an exponential function and identify its key features<br><sub>`exp-graph`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Write an exponential function from a table, a graph, or two points<br><sub>`exp-write-points`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Solve an exponential equation in context using a table or graph<br><sub>`exp-solve-table-graph`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 9 | 8 | 3 | 11% | word-setup (6), growth-factor-rate (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Show that exponential growth eventually exceeds linear and quadratic growth<br><sub>`exp-compare-growth`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |

## sequences (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Read subscript notation and identify an arithmetic or geometric sequence<br><sub>`seq-identify-type`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 44% | sign-slip (4), add-vs-multiply (5) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a term of an arithmetic sequence from its explicit formula<br><sub>`seq-arith-term`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | arithmetic (3), sign-slip (5), order-of-operations (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write an explicit formula for an arithmetic sequence<br><sub>`seq-arith-write`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 78% | word-setup (3), distribute-negative (2), rate-start-swap (1), distribute-partial (2), combine-unlike (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the term number of a given value in an arithmetic sequence<br><sub>`seq-arith-find-n`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 67% | word-setup (2), inverse-operation (1), distribute-partial (3), sign-slip (2), move-term-sign (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a term of a geometric sequence from its explicit formula<br><sub>`seq-geom-term`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 56% | arithmetic (3), add-vs-multiply (3), sign-slip (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Write an explicit formula for a geometric sequence<br><sub>`seq-geom-write`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |

## quadratics (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Solve a factored quadratic equation using the zero product property<br><sub>`quad-zero-product`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | zero-product (5), inverse-operation (2), lost-solution (2) | every step |
| Solve x² + bx + c = 0 by factoring<br><sub>`quad-factor-solve`</sub> | checkable | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 3 | 100% | zero-product (4), lost-solution (1), factoring (4) | every step |
| Solve a quadratic by factoring after moving all terms to one side<br><sub>`quad-factor-rearrange`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 44% | move-term-sign (4), lost-solution (2), zero-product (3) | every step |
| Solve a quadratic by factoring out a common factor first<br><sub>`quad-factor-gcf`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 78% | lost-solution (3), extra-solution (2), divide-one-term (2), factoring (2) | every step |
| Factor and solve ax² + bx + c = 0 when a is not 1 and there is no common factor [enrichment]<br><sub>`quad-factor-a-not-1`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 67% | factoring (4), inverse-operation (3), zero-product (2) | every step |
| Connect zeros, factors, and x-intercepts of a quadratic function<br><sub>`quad-zeros-factors`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 100% | zero-product (3), lost-solution (2), factoring (2), inverse-operation (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Solve x² = k by taking square roots (±)<br><sub>`quad-sqrt-solve`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 89% | forgot-plus-minus (5), move-term-sign (2), arithmetic (1), sign-slip (1) | every step |
| Solve (x − p)² = q by taking square roots<br><sub>`quad-sqrt-binomial`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 89% | forgot-plus-minus (5), move-term-sign (2), zero-product (1), arithmetic (1) | every step |
| Solve a quadratic equation by completing the square<br><sub>`quad-complete-square`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | complete-square-unbalanced (4), forgot-plus-minus (2), move-term-sign (1), neg-b-dropped (2) | every step |
| Identify a, b, and c and solve with the quadratic formula when the answers are rational<br><sub>`quad-formula-rational`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 89% | neg-b-dropped (3), divide-one-term (2), lost-solution (2), discriminant-sign (1), move-term-sign (1) | every step |
| Solve with the quadratic formula when the answers are irrational<br><sub>`quad-formula-irrational`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 3 | 78% | neg-b-dropped (3), divide-one-term (5), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Use the discriminant to find the number of real solutions<br><sub>`quad-discriminant`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | negative-square (3), discriminant-sign (3), sign-slip (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the axis of symmetry and the vertex from standard form<br><sub>`quad-axis-vertex`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | sign-slip (3), arithmetic (3), negative-square (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Read the vertex and whether it is a maximum or minimum from vertex form<br><sub>`quad-vertex-form-read`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Rewrite a quadratic function in vertex form by completing the square<br><sub>`quad-vertex-form-convert`</sub> | partial | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Graph a quadratic function and label its key features<br><sub>`quad-graph-features`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Interpret the vertex, zeros and y-intercept of a quadratic model in context<br><sub>`quad-interpret-context`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Write a quadratic equation or function for a real-world situation<br><sub>`quad-create-equation`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 78% | word-setup (6), move-term-sign (2), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |

## statistics (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Make and read a dot plot or histogram<br><sub>`stat-dot-plot-histogram`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Find the mean and median of a data set<br><sub>`stat-mean-median`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the five-number summary and interquartile range<br><sub>`stat-five-number-iqr`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Make and read a box plot<br><sub>`stat-box-plot`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Find and interpret sample standard deviation with technology<br><sub>`stat-std-dev`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Choose center and spread based on shape and outliers<br><sub>`stat-shape-center`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Compare two data distributions in context<br><sub>`stat-compare-distributions`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Complete a two-way table and find joint and marginal relative frequencies<br><sub>`stat-two-way-table`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find conditional relative frequencies and identify an association<br><sub>`stat-conditional-association`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Make a scatter plot and describe the association<br><sub>`stat-scatter-association`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Find a linear regression line with technology and use it to predict<br><sub>`stat-regression-line`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 33% | rate-start-swap (3), arithmetic (3), order-of-operations (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Interpret the slope and intercept of a linear model in context<br><sub>`stat-interpret-slope-intercept`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Find and interpret the correlation coefficient<br><sub>`stat-correlation-r`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |
| Distinguish correlation from causation<br><sub>`stat-correlation-causation`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | 0 | — | — | — |

## Dropped

Skills with no verifiable problem (nothing shipped; the engine extension named would unblock each):

- **Plot and read points on a number line and the coordinate plane** (`found-plot-points`, foundations): Plotting a point has no line the engine can check (proposed extension 6).
- **Classify a number as rational or irrational** (`found-classify-rational`, foundations): A classification has no step the engine can check (proposed extension 7).
- **Translate a verbal phrase into an algebraic expression** (`found-write-expression`, foundations): Turning words into an expression cannot be checked against the words yet (proposed extension 2).
- **Rewrite a formula or a two-variable equation to solve for a given variable** (`lin-formula-rearrange`, linear-equations): The engine reads one letter: "Solve 3x + y = 12 for x" is refused (proposed extension 1).
- **Solve a linear equation whose coefficients are letters** (`lin-literal-coef`, linear-equations): Letter coefficients need two or more letters, which the engine does not read yet (proposed extension 1).
- **Choose a sensible level of accuracy when reporting an answer** (`num-accuracy`, number): Rounding and "about" answers are what the skill is, and the engine compares values exactly (proposed extension 8).
- **Classify a sum or product of rational and irrational numbers** (`num-classify-sum-product`, number): A classification (rational or irrational) has no line the engine can check (proposed extension 7).
- **Interpret the parts of an expression in a real-world context** (`expr-interpret-context`, expressions): The answer is a sentence about what a part of an expression means; nothing the engine can read (proposed extension 9).
- **Solve a system of two linear equations by graphing** (`sys-graph-solve`, systems): The graph cannot be entered; only the final point could be checked, and that is not the skill (proposed extension 6).
- **Write a linear inequality or a system of linear inequalities in two variables for a real-world situation** (`sys-create-ineq`, systems): An inequality in two letters is refused (proposed extension 1).
- **Graph a linear inequality in two variables** (`sys-ineq-graph`, systems): Two-letter inequalities and graphs cannot be entered (proposed extensions 1 and 6).
- **Graph a system of linear inequalities and identify its solution region** (`sys-ineq-system-graph`, systems): A system of inequalities and its region cannot be entered (proposed extensions 1 and 6).
- **Solve f(x) = g(x) using the intersection of two graphs or a table** (`sys-intersect-solve`, systems): Reading an intersection from a graph or a table has no line the engine can check (proposed extension 6).
- **Decide whether a relation is a function** (`func-is-function`, functions): A relation given as pairs, a table or a graph cannot be entered, and yes / no is not read (proposed extensions 6 and 7).
- **Interpret a function notation statement in context** (`func-interpret-notation`, functions): The answer is a sentence in context (proposed extension 9).
- **State the domain and range from points, a table, or a graph** (`func-domain-range`, functions): Graphs, tables and interval notation cannot be entered (proposed extension 6).
- **Choose an appropriate domain for a function in context** (`func-domain-context`, functions): The answer is a set chosen from the story (proposed extension 9).
- **Identify intercepts and where a function is positive or negative** (`func-intercepts-sign`, functions): Graphs and interval notation cannot be entered (proposed extension 6).
- **Identify where a function increases or decreases and its maximum or minimum** (`func-increase-decrease`, functions): Graphs and interval notation cannot be entered (proposed extension 6).
- **Sketch or choose a graph that matches a description of a situation** (`func-graph-story`, functions): A graph cannot be entered (proposed extension 6).
- **Compare properties of two functions shown in different ways** (`func-compare`, functions): Two functions shown in different ways cannot be entered together (proposed extension 6).
- **Graph absolute value and square root functions and show key features** (`func-graph-abs-sqrt`, functions): A graph cannot be entered (proposed extension 6).
- **Graph a piecewise function, including a step function** (`func-piecewise-graph`, functions): A graph cannot be entered (proposed extension 6).
- **Describe the effect of f(x) + k on a graph and find k** (`func-transform-vertical`, functions): f(x) + k is refused as two letters; the effect on a graph is a sentence (proposed extensions 6 and 12).
- **Describe the effect of f(x + k) on a graph** (`func-transform-horizontal`, functions): f(x + k) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).
- **Describe the effect of k·f(x) on a graph** (`func-transform-stretch`, functions): k·f(x) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).
- **Find the slope of a line from its graph** (`linf-slope-graph`, linear-functions): A graph cannot be entered (proposed extension 6).
- **Graph a line from slope-intercept form** (`linf-graph-slope-intercept`, linear-functions): A graph cannot be entered, and y = 2x + 1 has two letters (proposed extensions 1 and 6).
- **Interpret the slope and y-intercept of a linear function in context** (`linf-interpret`, linear-functions): The answer is a sentence in context (proposed extension 9).
- **Decide whether a table shows a linear or an exponential function** (`exp-linear-or-exp-table`, exponential): The answer is a classification (proposed extension 7).
- **Decide whether a situation is linear or exponential from its description** (`exp-linear-or-exp-context`, exponential): The answer is a classification (proposed extension 7).
- **Graph an exponential function and identify its key features** (`exp-graph`, exponential): A graph cannot be entered (proposed extension 6).
- **Write an exponential function from a table, a graph, or two points** (`exp-write-points`, exponential): The engine never marks an exponential expression like 6(3)^x as finished, so the written function is never accepted (proposed extension 11).
- **Show that exponential growth eventually exceeds linear and quadratic growth** (`exp-compare-growth`, exponential): The answer is a comparison in words or a graph (proposed extensions 6 and 9).
- **Write an explicit formula for a geometric sequence** (`seq-geom-write`, sequences): The written formula a(r)^(n − 1) is never marked finished by the engine (proposed extension 11).
- **Read the vertex and whether it is a maximum or minimum from vertex form** (`quad-vertex-form-read`, quadratics): Reading the vertex from vertex form has no step; a point like (3, 5) is not read as an answer (proposed extension 10).
- **Rewrite a quadratic function in vertex form by completing the square** (`quad-vertex-form-convert`, quadratics): The engine marks the vertex form "keep going" (it wants the parentheses multiplied out), so a right answer is never finished (proposed extension 10).
- **Graph a quadratic function and label its key features** (`quad-graph-features`, quadratics): A graph cannot be entered or checked (proposed extension 6).
- **Interpret the vertex, zeros and y-intercept of a quadratic model in context** (`quad-interpret-context`, quadratics): The answer is an interpretation in words; the engine also requires every root, while the skill drops the one that makes no sense (proposed extension 9).
- **Make and read a dot plot or histogram** (`stat-dot-plot-histogram`, statistics): A plot cannot be entered or read (proposed extension 13).
- **Find the five-number summary and interquartile range** (`stat-five-number-iqr`, statistics): The engine has no list input, no median and no quartiles (proposed extension 13).
- **Make and read a box plot** (`stat-box-plot`, statistics): A plot cannot be entered or read (proposed extension 13).
- **Find and interpret sample standard deviation with technology** (`stat-std-dev`, statistics): The standard deviation comes out rounded, and the engine compares values exactly (proposed extensions 8 and 13).
- **Choose center and spread based on shape and outliers** (`stat-shape-center`, statistics): The answer is a choice in words (proposed extension 7).
- **Compare two data distributions in context** (`stat-compare-distributions`, statistics): The answer is a sentence in context (proposed extension 9).
- **Make a scatter plot and describe the association** (`stat-scatter-association`, statistics): A plot cannot be entered, and the answer is a description (proposed extensions 7 and 13).
- **Interpret the slope and intercept of a linear model in context** (`stat-interpret-slope-intercept`, statistics): The answer is a sentence in context (proposed extension 9).
- **Find and interpret the correlation coefficient** (`stat-correlation-r`, statistics): The engine has no correlation function, and the answer is a judgment in words (proposed extensions 7 and 13).
- **Distinguish correlation from causation** (`stat-correlation-causation`, statistics): The answer is a judgment in words (proposed extension 9).

Candidates the generator made and threw away because a check failed: 20 (the templates then made another), plus 256 that repeated a problem already in the bank, the examples or the pool. By skill and reason:

- exp-interpret-params (items) | a "…" word would give the answer away ("…" gives away 2) (1)
- found-fraction-mult-div | the solution is not finished (incomplete) (1)
- func-piecewise (items) | a "…" word would give the answer away ("…" gives away 1) (1)
- lin-create-equation (items) | the sample is flagged at line 0, not the planted line 4 (1)
- linf-point-on-line (items) | a "…" word would give the answer away ("…" gives away 2) (1)
- linf-point-on-line (items) | a "…" word would give the answer away ("…" gives away 3) (1)
- linf-point-on-line | a "…" word would give the answer away ("…" gives away 1) (1)
- linf-slope-points (items) | a "…" word would give the answer away ("…" gives away 1) (2)
- linf-slope-points (items) | a "…" word would give the answer away ("…" gives away 3) (2)
- linf-slope-points | a "…" word would give the answer away ("…" gives away 1) (2)
- quad-axis-vertex (items) | a "…" word would give the answer away ("…" gives away 3) (1)
- seq-arith-find-n | the engine names factoring, which the skill does not list (1)
- seq-identify-type (items) | a "…" word would give the answer away ("…" gives away 2) (2)
- seq-identify-type (items) | a "…" word would give the answer away ("…" gives away 3) (2)
- sys-elimination | the sample is flagged at line 0, not the planted line 2 (1)

Skills with no generated worked examples:

- `num-accuracy`: Rounding and "about" answers are what the skill is, and the engine compares values exactly (proposed extension 8).
- `num-classify-sum-product`: A classification (rational or irrational) has no line the engine can check (proposed extension 7).
- `expr-interpret-context`: The answer is a sentence about what a part of an expression means; nothing the engine can read (proposed extension 9).
- `quad-vertex-form-read`: Reading the vertex from vertex form has no step; a point like (3, 5) is not read as an answer (proposed extension 10).
- `quad-vertex-form-convert`: The engine marks the vertex form "keep going" (it wants the parentheses multiplied out), so a right answer is never finished (proposed extension 10).
- `quad-graph-features`: A graph cannot be entered or checked (proposed extension 6).
- `quad-interpret-context`: The answer is an interpretation in words; the engine also requires every root, while the skill drops the one that makes no sense (proposed extension 9).
- `sys-graph-solve`: The graph cannot be entered; only the final point could be checked, and that is not the skill (proposed extension 6).
- `sys-create-ineq`: An inequality in two letters is refused (proposed extension 1).
- `sys-ineq-graph`: Two-letter inequalities and graphs cannot be entered (proposed extensions 1 and 6).
- `sys-ineq-system-graph`: A system of inequalities and its region cannot be entered (proposed extensions 1 and 6).
- `sys-intersect-solve`: Reading an intersection from a graph or a table has no line the engine can check (proposed extension 6).
- `exp-linear-or-exp-table`: The answer is a classification (proposed extension 7).
- `exp-linear-or-exp-context`: The answer is a classification (proposed extension 7).
- `exp-graph`: A graph cannot be entered (proposed extension 6).
- `exp-write-points`: The engine never marks an exponential expression like 6(3)^x as finished, so the written function is never accepted (proposed extension 11).
- `exp-compare-growth`: The answer is a comparison in words or a graph (proposed extensions 6 and 9).
- `seq-geom-write`: The written formula a(r)^(n − 1) is never marked finished by the engine (proposed extension 11).
- `linf-slope-graph`: A graph cannot be entered (proposed extension 6).
- `linf-graph-slope-intercept`: A graph cannot be entered, and y = 2x + 1 has two letters (proposed extensions 1 and 6).
- `linf-interpret`: The answer is a sentence in context (proposed extension 9).
- `func-is-function`: A relation given as pairs, a table or a graph cannot be entered, and yes / no is not read (proposed extensions 6 and 7).
- `func-interpret-notation`: The answer is a sentence in context (proposed extension 9).
- `func-domain-range`: Graphs, tables and interval notation cannot be entered (proposed extension 6).
- `func-domain-context`: The answer is a set chosen from the story (proposed extension 9).
- `func-intercepts-sign`: Graphs and interval notation cannot be entered (proposed extension 6).
- `func-increase-decrease`: Graphs and interval notation cannot be entered (proposed extension 6).
- `func-graph-story`: A graph cannot be entered (proposed extension 6).
- `func-compare`: Two functions shown in different ways cannot be entered together (proposed extension 6).
- `func-graph-abs-sqrt`: A graph cannot be entered (proposed extension 6).
- `func-piecewise-graph`: A graph cannot be entered (proposed extension 6).
- `func-transform-vertical`: f(x) + k is refused as two letters; the effect on a graph is a sentence (proposed extensions 6 and 12).
- `func-transform-horizontal`: f(x + k) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).
- `func-transform-stretch`: k·f(x) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).
- `stat-dot-plot-histogram`: A plot cannot be entered or read (proposed extension 13).
- `stat-five-number-iqr`: The engine has no list input, no median and no quartiles (proposed extension 13).
- `stat-box-plot`: A plot cannot be entered or read (proposed extension 13).
- `stat-std-dev`: The standard deviation comes out rounded, and the engine compares values exactly (proposed extensions 8 and 13).
- `stat-shape-center`: The answer is a choice in words (proposed extension 7).
- `stat-compare-distributions`: The answer is a sentence in context (proposed extension 9).
- `stat-scatter-association`: A plot cannot be entered, and the answer is a description (proposed extensions 7 and 13).
- `stat-interpret-slope-intercept`: The answer is a sentence in context (proposed extension 9).
- `stat-correlation-r`: The engine has no correlation function, and the answer is a judgment in words (proposed extensions 7 and 13).
- `stat-correlation-causation`: The answer is a judgment in words (proposed extension 9).

## Where step checking works and where only the final answer can be judged

- **Checkable skills** (`engineSupport: checkable`): every line is checked against the line before it, the finished form is recognized, and the underlining, "What's next?" and the warm-ups work on every step.
- **Partial skills**: every line is still checked for equivalence with the line before it (so a slip is flagged on its line), but the engine judges the finished form more loosely (a number-only problem is finished at one simple number; a fraction is finished when it is in lowest terms; an exponential equation only when the answer is exact) and names fewer mistake types. The planted-mistake naming rate above shows where the hint will be general rather than specific.
- **Numeric-target stories** (part 2: slopes, averages, terms of sequences, intercepts, percent rates, relative frequencies, predictions): the story asks the question and names the arithmetic; the student writes that arithmetic as the first line and every line after it is checked. Choosing the right arithmetic (which total, which two points, which piece of a function) is not judged by the engine beyond "the first line must equal the target"; a wrong choice is flagged there as a setup slip.
- **Not-yet skills** that still got problems (`lin-justify-steps`, `lin-interpret-solution`, `seq-identify-type`, `linf-horizontal-vertical`, `linf-point-on-line`, `func-piecewise`, `exp-interpret-params`, `stat-conditional-association`, `stat-two-way-table`, `stat-regression-line`): the lines are ordinary arithmetic or equation steps, so the engine checks them; the classification, the choice or the interpretation lives in the story, the hints and the whys, not in a line the engine can judge.
- **Nothing shipped**: see Dropped above.

## Proposed engine extensions (biggest gaps first)

1. **Equations with two or more letters** (`lin-formula-rearrange`, `lin-literal-coef`, `sys-create-ineq`, `linf-graph-slope-intercept`): read "Solve 3x + y = 12 for x" and two-letter inequalities, check each line by substituting random values for the other letters (the same second check `test/examples.js` runs), and recognize "x = …" with the other letters as finished. Unblocks 4 skills, their check-up items and their examples on the page.
2. **Expressions from words** (`found-write-expression`, part of `lin-create-equation`): a small grammar for "five more than twice a number", "the product of…", "… less than …" so a typed expression can be checked against the words, the way a story's equation is checked against its target now. Unblocks 1 skill and makes the setup step of every story checkable from the words.
3. **Compound inequalities, one side only**: name the slip when a step changes one part of a < x + b < c but not the others (`one-side-only` for three parts). Raises the naming rate for `lin-ineq-compound`.
4. **Special cases**: name `special-case-mixup` when a true statement with no letter is followed by "no solution" (or a false one by "all real numbers" or an x value). Raises the naming rate for `lin-special-cases`.
5. **Roots and powers**: name `extra-solution` for "±7" as the value of √49, and `exponent-rules` for 3⁴ written as 12 (base times exponent). Raises the naming rate for `found-powers`, `found-perfect-square-roots`, `expr-mult-monomials` and `expr-exp-rewrite`.
6. **Points and graphs** (`found-plot-points`, `found-inequality-graph`, `quad-graph-features`, `sys-graph-solve`, `sys-ineq-graph`, `sys-ineq-system-graph`, `sys-intersect-solve`, `exp-graph`, `linf-slope-graph`, `func-domain-range`, `func-intercepts-sign`, `func-increase-decrease`, `func-graph-story`, `func-compare`, `func-graph-abs-sqrt`, `func-piecewise-graph`, `func-is-function` as a graph): a typed point "(2, 3)", a list of points, or a description of a graph ("open circle at 3, shaded right", "a line through (0, 1) with slope 2") checked against the equation, plus a small picture the student plots on. The biggest gap in the functions unit: 11 skills.
7. **Classifying** (`found-classify-rational`, `num-classify-sum-product`, `exp-linear-or-exp-table`, `exp-linear-or-exp-context`, `stat-shape-center`, `stat-scatter-association`, `stat-correlation-r`, `func-is-function`): read a one-word typed answer ("rational", "exponential", "function", "positive") and judge it from the numbers, the table or the pairs given. Unblocks 8 skills.
8. **Rounding** (`num-accuracy`, `stat-std-dev`, the Regents "nearest hundredth" form of `quad-formula-irrational`): a problem that says "round to the nearest hundredth" accepts an answer within half a hundredth, and ≈ reads. Unblocks 2 skills and the usual exam form of a third.
9. **Interpretations** (`expr-interpret-context`, `quad-interpret-context`, `linf-interpret`, `func-interpret-notation`, `func-domain-context`, `stat-compare-distributions`, `stat-interpret-slope-intercept`, `stat-correlation-causation`): short typed answers matched to a key of accepted phrasings per problem (the AI coach could grade these when it is on; built in, a key per problem). Unblocks 8 skills.
10. **Vertex form** (`quad-vertex-form-read`, `quad-vertex-form-convert`): a "Write in vertex form" verb whose finished check is a(x − h)² + k, and a typed vertex "(3, 5)" read as an answer. Unblocks 2 skills.
11. **Exponential expressions as answers** (`exp-write-points`, `seq-geom-write`): count a(b)^x as finished when the problem asks for the function, and read aₙ with a subscript. Unblocks 2 skills.
12. **Function notation and transformations** (`func-transform-vertical`, `func-transform-horizontal`, `func-transform-stretch`, `func-evaluate` in f(x) form): read f(x) = … as a rule, f(3) as a value, and g(x) = f(x) + k as a shift; the effect on a graph then checks as a sentence key (9) or a picture (6). Unblocks 3 skills and the natural form of a fourth.
14. **Factored answer text**: a Factor problem whose answer is a common factor times a polynomial (16x + 12 → 4(4x + 3)), a cubic or a quadratic in form (x⁴ + 6x² + 5) shows the polynomial itself as its answer in the teacher view and to the leak guard; write the factored form instead. Tidies the teacher view for `expr-factor-gcf`, `expr-factor-completely` and `expr-factor-structure`.
13. **Data lists** (`stat-dot-plot-histogram`, `stat-five-number-iqr`, `stat-box-plot`, `stat-std-dev`, `stat-scatter-association`, `stat-correlation-r`, the median half of `stat-mean-median`): read a list of numbers as a problem, with median, quartiles, range, standard deviation and a plot drawn from it. Unblocks 6 skills and finishes a seventh.
