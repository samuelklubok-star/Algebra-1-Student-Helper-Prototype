# Content report: every unit (small steps, section 5)

Written by `node scripts/content-gen.js` (seed 20261027) from `scripts/content-templates.js` (foundations and linear equations, part 1) and `scripts/content-templates-part2*.js` (the other units, part 2), and `scripts/content-templates-part3-ext*.js` / `scripts/content-templates-part4-ext*.js` (the 49 skills filled in Parts 3 and 4: `FILL` in `scripts/content-gen.js`); the pipeline and its rules are `docs/content-prompts.md`. Every problem below was verified by the engine before it was kept: the solution finishes one move per line, and the sample's planted mistake is flagged on exactly that line. "Named" is how often the engine also names the planted mistake type (the hint and the warm-up then match it; otherwise the student gets the general hint for a line that doesn't follow). Part 2's content for the units the engine only partly reads is stories with a hidden numeric target (a slope, a mean, a term, an intercept): the engine checks every line of the arithmetic, and the first line shows whether the student chose the right arithmetic. Twelve skills have their own templates (`scripts/content-templates-a2.js`, step A2), so that each asks the question it is named for; their older problems that only hand over the arithmetic ("Simplify 14 − 5") stay as warm-ups (`warmOnly`): practice that counts toward nothing and is never asked in a check-up, an unlock check, a review or a session. The "Easy / typical / harder" column says how many of a skill's problems are warm-ups.

**In all:** 1386 practice problems (617 stories), 1135 check-up items and 423 worked examples (120 hand-written, 303 generated) over 141 skills; the engine named the planted mistake in 1177 of 1386 samples. 0 skills got nothing (listed below with the reason).

## foundations (part 1)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Add and subtract integers<br><sub>`found-integer-add-sub`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide integers<br><sub>`found-integer-mult-div`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Use inequality symbols and graph a simple inequality on a number line<br><sub>`found-inequality-graph`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | inequality-endpoint (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the greatest common factor and use it to simplify a fraction<br><sub>`found-gcf`</sub> | partial | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Add and subtract fractions with unlike denominators<br><sub>`found-fraction-add-sub`</sub> | partial | 4 / 3 / 3 | 3 | 10 | 3 | 50% | add-across-fractions (10) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide fractions<br><sub>`found-fraction-mult-div`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | arithmetic (3), fraction-divide-flip (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate whole-number powers, including negative bases<br><sub>`found-powers`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (5), negative-square (3), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find square roots of perfect squares<br><sub>`found-perfect-square-roots`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Use the order of operations on a numerical expression<br><sub>`found-order-of-operations`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | order-of-operations (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate an algebraic expression for given values<br><sub>`found-evaluate-expression`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | order-of-operations (4), arithmetic (2), sign-slip (2), negative-square (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Read a term: 3x means 3 copies of x<br><sub>`found-term-meaning`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 56% | combine-unlike (4), like-terms-exponent (3), dropped-variable (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Combine like terms in a linear expression<br><sub>`found-combine-like-terms`</sub> | checkable | 3 / 3 / 3 (+12 in the bank) | 3 | 8 | 3 | 100% | combine-unlike (3), like-terms-exponent (1), dropped-variable (1), sign-slip (4) | every step |
| Distribute a positive number over a sum or difference<br><sub>`found-distribute`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | distribute-partial (9) | every step |
| Distribute a negative number over a sum or difference<br><sub>`found-distribute-negative`</sub> | checkable | 3 / 3 / 3 (+4 in the bank) | 3 | 8 | 3 | 100% | distribute-negative (9) | every step |
| Solve a one-step linear equation<br><sub>`found-one-step-equation`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | move-term-sign (4), inverse-operation (4), sign-slip (1) | every step |
| Find a unit rate from a ratio or a table<br><sub>`found-unit-rate`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (6), fraction-divide-flip (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a percent of a number or the whole from a part<br><sub>`found-percent-of`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | arithmetic (3), inverse-operation (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Apply a percent increase or decrease with a multiplier<br><sub>`found-percent-change`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 56% | growth-factor-rate (6), arithmetic (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Plot and read points on a number line and the coordinate plane<br><sub>`found-plot-points`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | sign-slip (5), coordinates-swapped (4) | every step |
| Classify a number as rational or irrational<br><sub>`found-classify-rational`</sub> | checkable | 3 / 5 / 3 | 3 | 8 | 3 | 100% | other (11) | every step |
| Translate a verbal phrase into an algebraic expression<br><sub>`found-write-expression`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | less-than-order (6), distribute-partial (3) | every step |

## number (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Convert units using conversion factors<br><sub>`num-unit-conversion`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Simplify the square root of a whole number<br><sub>`num-simplify-sqrt`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Add and subtract square roots<br><sub>`num-add-sub-radicals`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 44% | combine-unlike (5), sign-slip (2), arithmetic (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide square roots<br><sub>`num-mult-div-radicals`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (8), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Rationalize a denominator of the form a/√b<br><sub>`num-rationalize`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Choose a sensible level of accuracy when reporting an answer<br><sub>`num-accuracy`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | rounding-precision (8), arithmetic (1) | every step |
| Classify a sum or product of rational and irrational numbers<br><sub>`num-classify-sum-product`</sub> | checkable | 3 / 3 / 5 | 3 | 8 | 3 | 100% | other (11) | every step |

## expressions (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Write a polynomial in standard form and name its parts<br><sub>`expr-poly-standard-form`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 3 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Add and subtract polynomials<br><sub>`expr-add-sub-poly`</sub> | checkable | 3 / 3 / 3 (+3 in the bank) | 3 | 8 | 3 | 100% | combine-unlike (3), distribute-negative (4), setup-reversed-order (2) | every step |
| Multiply monomials using the product rule<br><sub>`expr-mult-monomials`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | exponent-rules (7), sign-slip (2) | every step |
| Raise a monomial to a power<br><sub>`expr-power-monomial`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | power-skipped-coefficient (3), exponent-rules (3), sign-slip (3) | every step |
| Divide monomials and use the zero exponent<br><sub>`expr-divide-monomials`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | exponent-rules (9) | every step |
| Multiply a polynomial by a monomial<br><sub>`expr-mono-times-poly`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 78% | distribute-partial (7), distribute-negative (2) | every step |
| Multiply two binomials<br><sub>`expr-binomial-product`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 78% | square-binomial (3), sign-slip (4), distribute-partial (2) | every step |
| Square a binomial<br><sub>`expr-square-binomial`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 67% | square-binomial (3), sign-slip (3), exponent-rules (3) | every step |
| Multiply a binomial by a trinomial<br><sub>`expr-poly-product`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 33% | distribute-partial (3), sign-slip (3), distribute-negative (3) | every step |
| Factor out the greatest common factor<br><sub>`expr-factor-gcf`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | factoring (8), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Factor a trinomial x² + bx + c<br><sub>`expr-factor-trinomial`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 44% | factoring (4), sign-slip (5) | every step |
| Factor a difference of two squares<br><sub>`expr-factor-dos`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 56% | sign-slip (4), factoring (5) | every step |
| Factor completely: take out the GCF, then factor what is left<br><sub>`expr-factor-completely`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 33% | sign-slip (5), factoring (3), distribute-negative (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Factor by treating x² (or another expression) as one quantity<br><sub>`expr-factor-structure`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 67% | exponent-rules (3), factoring (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Rewrite an exponential expression using exponent rules<br><sub>`expr-exp-rewrite`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 0% | exponent-rules (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Interpret the parts of an expression in a real-world context<br><sub>`expr-interpret-context`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | rate-start-swap (9) | every line is checked against the line before it; the final form is what the engine can judge |

## linear-equations (part 1)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Solve a two-step linear equation<br><sub>`lin-two-step`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 89% | move-term-sign (4), inverse-operation (3), sign-slip (2) | every step |
| Solve a linear equation that needs like terms combined first<br><sub>`lin-combine-first`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 78% | combine-unlike (3), like-terms-exponent (2), move-term-sign (2), sign-slip (1), inverse-operation (1) | every step |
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
| Solve a compound inequality (and / or) [enrichment]<br><sub>`lin-ineq-compound`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 44% | one-side-only (5), inequality-endpoint (1), inequality-flip (3) | every step |
| Rewrite a formula or a two-variable equation to solve for a given variable<br><sub>`lin-formula-rearrange`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | inverse-operation (3), divide-one-term (4), move-term-sign (2) | every step |
| Solve a linear equation whose coefficients are letters<br><sub>`lin-literal-coef`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | inverse-operation (3), divide-one-term (3), move-term-sign (2), distribute-partial (1) | every step |

## systems (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Solve a system of linear equations by substitution<br><sub>`sys-substitution`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | distribute-partial (3), move-term-sign (4), substituted-same-equation (2) | every step |
| Solve a system of linear equations by elimination<br><sub>`sys-elimination`</sub> | checkable | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 3 | 33% | sign-slip (4), move-term-sign (2), distribute-partial (2), elimination-alignment (1) | every step |
| Determine whether a linear system has one, no, or infinitely many solutions<br><sub>`sys-number-of-solutions`</sub> | partial | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 3 | 100% | special-case-mixup (8), move-term-sign (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write a system of linear equations for a real-world situation<br><sub>`sys-create`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 0% | setup-wrong-operation (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Solve a linear-quadratic system algebraically<br><sub>`sys-linquad-solve`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 100% | move-term-sign (3), zero-product (3), sign-slip (2), lost-solution (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Solve a system of two linear equations by graphing<br><sub>`sys-graph-solve`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | coordinates-swapped (7), sign-slip (2) | every step |
| Write a linear inequality or a system of linear inequalities in two variables for a real-world situation<br><sub>`sys-create-ineq`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 100% | inequality-words (5), word-setup (4) | every line is checked against the line before it; the final form is what the engine can judge |
| Graph a linear inequality in two variables<br><sub>`sys-ineq-graph`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | boundary-dashed-solid (4), shaded-wrong-side (3), inequality-endpoint (1), inequality-flip (1) | every step |
| Graph a system of linear inequalities and identify its solution region<br><sub>`sys-ineq-system-graph`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | boundary-dashed-solid (3), shaded-wrong-side (4), inequality-endpoint (1), inequality-flip (1) | every step |
| Solve f(x) = g(x) using the intersection of two graphs or a table<br><sub>`sys-intersect-solve`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | input-output-swap (8), arithmetic (1) | every step |

## functions (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Evaluate a function at a given input from a rule, table, or graph<br><sub>`func-evaluate`</sub> | partial | 3 / 3 / 3 | 5 | 8 | 3 | 67% | order-of-operations (2), arithmetic (1), sign-slip (3), negative-square (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Calculate and interpret average rate of change over an interval<br><sub>`func-avg-rate`</sub> | partial | 6 / 6 / 5 (7 of them warm-ups) | 13 | 8 | 3 | 88% | sign-slip (8), arithmetic (3), word-setup (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate a piecewise function, including a step function<br><sub>`func-piecewise`</sub> | partial | 3 / 3 / 5 | 9 | 8 | 3 | 18% | inequality-endpoint (9), sign-slip (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Decide whether a relation is a function<br><sub>`func-is-function`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | other (9) | every step |
| Interpret a function notation statement in context<br><sub>`func-interpret-notation`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | input-output-swap (9) | every line is checked against the line before it; the final form is what the engine can judge |
| State the domain and range from points, a table, or a graph<br><sub>`func-domain-range`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | input-output-swap (5), inequality-endpoint (4) | every step |
| Choose an appropriate domain for a function in context<br><sub>`func-domain-context`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | non-viable-answer (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Identify intercepts and where a function is positive or negative<br><sub>`func-intercepts-sign`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | intercept-axis-swap (5), inequality-endpoint (2), other (2) | every step |
| Identify where a function increases or decreases and its maximum or minimum<br><sub>`func-increase-decrease`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | interval-uses-y (5), input-output-swap (3), coordinates-swapped (1) | every step |
| Sketch or choose a graph that matches a description of a situation<br><sub>`func-graph-story`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | other (6), coordinates-swapped (2), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Compare properties of two functions shown in different ways<br><sub>`func-compare`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | compare-wrong-feature (5), arithmetic (3), other (1) | every step |
| Graph absolute value and square root functions and show key features<br><sub>`func-graph-abs-sqrt`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 89% | shift-direction (4), sign-slip (2), arithmetic (2), coordinates-swapped (1) | every step |
| Graph a piecewise function, including a step function<br><sub>`func-piecewise-graph`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 89% | inequality-endpoint (8), sign-slip (1) | every step |
| Describe the effect of f(x) + k on a graph and find k<br><sub>`func-transform-vertical`</sub> | partial | 4 / 3 / 3 | 3 | 8 | 3 | 100% | sign-slip (8), arithmetic (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Describe the effect of f(x + k) on a graph<br><sub>`func-transform-horizontal`</sub> | partial | 4 / 3 / 3 | 3 | 8 | 3 | 100% | distribute-partial (6), shift-direction (4) | every line is checked against the line before it; the final form is what the engine can judge |
| Describe the effect of k·f(x) on a graph<br><sub>`func-transform-stretch`</sub> | partial | 4 / 3 / 3 | 3 | 8 | 3 | 100% | distribute-partial (9), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |

## linear-functions (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Find the slope (rate of change) from two points or a table<br><sub>`linf-slope-points`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 16 | 8 | 3 | 83% | arithmetic (3), sign-slip (7), slope-flipped (2), word-setup (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Recognize zero and undefined slope and graph horizontal and vertical lines<br><sub>`linf-horizontal-vertical`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 9 | 8 | 3 | 72% | arithmetic (6), sign-slip (3), coordinates-swapped (4), word-setup (5) | every line is checked against the line before it; the final form is what the engine can judge |
| Check whether an ordered pair is a solution of an equation, an inequality, or a system<br><sub>`linf-point-on-line`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 12 | 8 | 3 | 89% | sign-slip (7), arithmetic (3), coordinates-swapped (3), word-setup (5) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the intercepts of a line and use them to graph it<br><sub>`linf-graph-intercepts`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 78% | inverse-operation (3), arithmetic (2), sign-slip (1), move-term-sign (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Write the equation of a line from its slope and a point, or from two points<br><sub>`linf-write-equation`</sub> | partial | 3 / 3 / 3 | 7 | 8 | 3 | 78% | move-term-sign (6), sign-slip (2), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write and use a linear function to model a situation<br><sub>`linf-model`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 33% | rate-start-swap (5), add-vs-multiply (1), setup-wrong-operation (2), order-of-operations (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the slope of a line from its graph<br><sub>`linf-slope-graph`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | slope-flipped (6), sign-slip (3) | every step |
| Graph a line from slope-intercept form<br><sub>`linf-graph-slope-intercept`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | slope-flipped (4), sign-slip (4), coordinates-swapped (1) | every step |
| Interpret the slope and y-intercept of a linear function in context<br><sub>`linf-interpret`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | rate-start-swap (9) | every line is checked against the line before it; the final form is what the engine can judge |

## exponential (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Identify the starting amount, growth or decay factor, and percent rate in a(b)^x<br><sub>`exp-interpret-params`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 12 | 8 | 3 | 56% | growth-factor-rate (11), arithmetic (1), word-setup (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate an exponential function or model for a given input<br><sub>`exp-evaluate`</sub> | partial | 5 / 4 / 4 (2 of them warm-ups) | 4 | 11 | 3 | 69% | add-vs-multiply (4), order-of-operations (8), rounding-precision (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write an exponential function from a description<br><sub>`exp-write-context`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 9 | 8 | 3 | 89% | add-vs-multiply (3), growth-factor-rate (3), rate-start-swap (1), word-setup (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Solve an exponential equation in context using a table or graph<br><sub>`exp-solve-table-graph`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 9 | 8 | 3 | 11% | word-setup (6), growth-factor-rate (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Decide whether a table shows a linear or an exponential function<br><sub>`exp-linear-or-exp-table`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | add-vs-multiply (9) | every step |
| Decide whether a situation is linear or exponential from its description<br><sub>`exp-linear-or-exp-context`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 100% | add-vs-multiply (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Graph an exponential function and identify its key features<br><sub>`exp-graph`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 67% | add-vs-multiply (5), coordinates-swapped (1), sign-slip (1), other (2) | every step |
| Write an exponential function from a table, a graph, or two points<br><sub>`exp-write-points`</sub> | checkable | 3 / 3 / 5 | 3 | 8 | 3 | 100% | add-vs-multiply (6), rate-start-swap (3), arithmetic (1), growth-factor-rate (1) | every step |
| Show that exponential growth eventually exceeds linear and quadratic growth<br><sub>`exp-compare-growth`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | early-values-only (9) | every line is checked against the line before it; the final form is what the engine can judge |

## sequences (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Read subscript notation and identify an arithmetic or geometric sequence<br><sub>`seq-identify-type`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 9 | 8 | 3 | 61% | sign-slip (4), add-vs-multiply (11), word-setup (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a term of an arithmetic sequence from its explicit formula<br><sub>`seq-arith-term`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 89% | arithmetic (3), sign-slip (5), order-of-operations (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write an explicit formula for an arithmetic sequence<br><sub>`seq-arith-write`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 78% | word-setup (3), distribute-negative (2), rate-start-swap (1), distribute-partial (2), combine-unlike (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the term number of a given value in an arithmetic sequence<br><sub>`seq-arith-find-n`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 67% | word-setup (2), inverse-operation (1), distribute-partial (3), sign-slip (2), move-term-sign (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a term of a geometric sequence from its explicit formula<br><sub>`seq-geom-term`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 56% | arithmetic (3), add-vs-multiply (3), sign-slip (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Write an explicit formula for a geometric sequence<br><sub>`seq-geom-write`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | rate-start-swap (3), add-vs-multiply (6) | every step |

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
| Use the discriminant to find the number of real solutions<br><sub>`quad-discriminant`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 12 | 8 | 3 | 83% | negative-square (4), discriminant-sign (6), sign-slip (6), word-setup (1), move-term-sign (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the axis of symmetry and the vertex from standard form<br><sub>`quad-axis-vertex`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 9 | 8 | 3 | 100% | sign-slip (8), arithmetic (4), negative-square (3), word-setup (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Write a quadratic equation or function for a real-world situation<br><sub>`quad-create-equation`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 3 | 78% | word-setup (6), move-term-sign (2), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Read the vertex and whether it is a maximum or minimum from vertex form<br><sub>`quad-vertex-form-read`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | vertex-sign (7), sign-slip (2) | every step |
| Rewrite a quadratic function in vertex form by completing the square<br><sub>`quad-vertex-form-convert`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | complete-square-unbalanced (3), complete-square-half (2), sign-slip (4) | every step |
| Graph a quadratic function and label its key features<br><sub>`quad-graph-features`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 89% | vertex-sign (4), intercept-axis-swap (3), coordinates-swapped (1), sign-slip (1) | every step |
| Interpret the vertex, zeros and y-intercept of a quadratic model in context<br><sub>`quad-interpret-context`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | input-output-swap (3), intercept-axis-swap (4), non-viable-answer (2) | every line is checked against the line before it; the final form is what the engine can judge |

## statistics (part 2)

| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Find the mean and median of a data set<br><sub>`stat-mean-median`</sub> | checkable | 7 / 7 / 7 (7 of them warm-ups) | 8 | 10 | 3 | 100% | arithmetic (11), median-unsorted (7), mean-median-mixup (2), word-setup (1) | every step |
| Complete a two-way table and find joint and marginal relative frequencies<br><sub>`stat-two-way-table`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 12 | 8 | 3 | 100% | arithmetic (9), word-setup (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find conditional relative frequencies and identify an association<br><sub>`stat-conditional-association`</sub> | partial | 6 / 6 / 6 (9 of them warm-ups) | 12 | 8 | 3 | 89% | arithmetic (9), word-setup (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a linear regression line with technology and use it to predict<br><sub>`stat-regression-line`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 33% | rate-start-swap (3), arithmetic (3), order-of-operations (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Make and read a dot plot or histogram<br><sub>`stat-dot-plot-histogram`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | freq-vs-value (2), histogram-bin-edge (6), arithmetic (1) | every step |
| Find the five-number summary and interquartile range<br><sub>`stat-five-number-iqr`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | iqr-vs-range (2), quartile-include-median (5), arithmetic (1), median-unsorted (1) | every step |
| Make and read a box plot<br><sub>`stat-box-plot`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | iqr-vs-range (2), quartile-include-median (5), arithmetic (1), median-unsorted (1) | every step |
| Find and interpret sample standard deviation with technology<br><sub>`stat-std-dev`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | population-sd (6), rounding-precision (2), arithmetic (1) | every step |
| Choose center and spread based on shape and outliers<br><sub>`stat-shape-center`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | other (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Compare two data distributions in context<br><sub>`stat-compare-distributions`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | mixed-measures (5), center-only (4) | every line is checked against the line before it; the final form is what the engine can judge |
| Make a scatter plot and describe the association<br><sub>`stat-scatter-association`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | association-sign (9) | every step |
| Interpret the slope and intercept of a linear model in context<br><sub>`stat-interpret-slope-intercept`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | rate-start-swap (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find and interpret the correlation coefficient<br><sub>`stat-correlation-r`</sub> | checkable | 3 / 3 / 3 | 3 | 8 | 3 | 100% | association-sign (4), r-sign-strength (4), rounding-precision (1) | every step |
| Distinguish correlation from causation<br><sub>`stat-correlation-causation`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 3 | 100% | correlation-as-cause (9) | every line is checked against the line before it; the final form is what the engine can judge |

## Dropped

Candidates the generator made and threw away because a check failed: 32 (the templates then made another), plus 292 that repeated a problem already in the bank, the examples or the pool. By skill and reason:

- exp-interpret-params (items) | a "…" word would give the answer away ("…" gives away 2) (1)
- found-fraction-mult-div | the solution is not finished (incomplete) (1)
- func-avg-rate (items) | a "…" word would give the answer away ("…" gives away 2) (1)
- func-avg-rate (items) | the sample is flagged at line 0, not the planted line 1 (2)
- func-avg-rate | the sample is flagged at line 0, not the planted line 1 (1)
- func-piecewise (items) | a "…" word would give the answer away ("…" gives away 1) (1)
- lin-create-equation (items) | the sample is flagged at line 0, not the planted line 4 (1)
- linf-point-on-line (items) | a "…" word would give the answer away ("…" gives away 2) (1)
- linf-point-on-line (items) | a "…" word would give the answer away ("…" gives away 3) (1)
- linf-point-on-line | a "…" word would give the answer away ("…" gives away 1) (1)
- linf-point-on-line | a "…" word would give the answer away ("…" gives away yes) (3)
- linf-slope-points (items) | a "…" word would give the answer away ("…" gives away 1) (2)
- linf-slope-points (items) | a "…" word would give the answer away ("…" gives away 3) (2)
- linf-slope-points | a "…" word would give the answer away ("…" gives away 1) (2)
- linf-slope-points | a "…" word would give the answer away ("…" gives away 2) (2)
- quad-axis-vertex (items) | a "…" word would give the answer away ("…" gives away 3) (1)
- seq-arith-find-n | the engine names factoring, which the skill does not list (1)
- seq-identify-type (items) | a "…" word would give the answer away ("…" gives away 2) (3)
- seq-identify-type (items) | a "…" word would give the answer away ("…" gives away 3) (3)
- seq-identify-type | a "…" word would give the answer away ("…" gives away 3) (1)
- sys-elimination | the sample is flagged at line 0, not the planted line 2 (1)

## Where step checking works and where only the final answer can be judged

- **Checkable skills** (`engineSupport: checkable`): every line is checked against the line before it, the finished form is recognized, and the underlining, "What's next?" and the warm-ups work on every step.
- **Partial skills**: every line is still checked for equivalence with the line before it (so a slip is flagged on its line), but the engine judges the finished form more loosely (a number-only problem is finished at one simple number; a fraction is finished when it is in lowest terms; an exponential equation only when the answer is exact) and names fewer mistake types. The planted-mistake naming rate above shows where the hint will be general rather than specific.
- **Numeric-target stories** (part 2: slopes, averages, terms of sequences, intercepts, percent rates, relative frequencies, predictions): the story asks the question; the student writes the arithmetic that answers it as the first line, and every line after it is checked. Choosing that arithmetic (which total, which two points, which piece of a function) is the student's: a wrong choice is flagged on the first line as a setup slip, and the student's own side work (one part of the fraction, a value read from the story) is let through. The twelve skills of step A2 never name the steps in the story; the older stories that do are warm-ups there.
- **Not-yet skills** that still got problems (`lin-justify-steps`, `lin-interpret-solution`, `func-piecewise`, `stat-regression-line`): the lines are ordinary arithmetic or equation steps, so the engine checks them; the classification, the choice or the interpretation lives in the story, the hints and the whys, not in a line the engine can judge.
- **Nothing shipped**: see Dropped above.

## Proposed engine extensions (biggest gaps first)

1. **Equations with two or more letters** (done in Part 3, item 6: the `literal` kind). Opened `lin-formula-rearrange`, `lin-literal-coef` and `sys-create-ineq`; `linf-graph-slope-intercept` , whose answer is a graph, opened with extension 6 (Part 4, item 15a).
2. **Expressions from words** (done in Part 3, item 7: the `words` kind). Opened `found-write-expression`; the setup step of a story is still checked against its hidden target, not the words.
3. **Compound inequalities, one side only**: name the slip when a step changes one part of a < x + b < c but not the others (`one-side-only` for three parts). Raises the naming rate for `lin-ineq-compound`.
4. **Special cases**: name `special-case-mixup` when a true statement with no letter is followed by "no solution" (or a false one by "all real numbers" or an x value). Raises the naming rate for `lin-special-cases`.
5. **Roots and powers**: name `extra-solution` for "±7" as the value of √49, and `exponent-rules` for 3⁴ written as 12 (base times exponent). Raises the naming rate for `found-powers`, `found-perfect-square-roots`, `expr-mult-monomials` and `expr-exp-rewrite`.
6. **Points and graphs** (done in Part 4, item 15a: the `graph` kind, modes plot, line, numline, ineq, cross, curve, read, compare, choose and move; every answer a typed line the coming grid writes too). Opened `found-plot-points`, `linf-graph-slope-intercept`, `linf-slope-graph`, `sys-graph-solve`, `sys-intersect-solve`, `sys-ineq-graph`, `sys-ineq-system-graph`, `func-domain-range`, `func-intercepts-sign`, `func-increase-decrease`, `func-graph-story`, `func-compare`, `func-graph-abs-sqrt`, `func-piecewise-graph`, `exp-graph` and `quad-graph-features`; `found-inequality-graph` is read on a number line too. A pick (a letter or a function's name) is a guess the check-up never asks.
7. **Classifying** (done in Part 3, item 8: the `classify` kind, with the "Why?" reason). Opened `found-classify-rational`, `num-classify-sum-product`, `exp-linear-or-exp-table`, `exp-linear-or-exp-context`, `stat-shape-center` and `func-is-function`; `stat-scatter-association` and `stat-correlation-r` opened with the data lists (extension 13). A one-word answer can be guessed, so the check-up and the unlock check never ask one.
8. **Rounding** (done in Part 3, item 9: "round to the nearest …" and ≈). Opened `num-accuracy` and the Regents form of `quad-formula-irrational`; `stat-std-dev` opened with the data lists (extension 13), which round the same way.
9. **Interpretations** (done in Part 4, item 14: the `interpret` kind). A meaning question answered by one of 3 or 4 written choices in English and Spanish, judged from the problem's own key; after the right pick the student writes the meaning in their own words, kept on the page and never graded. Opened `expr-interpret-context`, `func-interpret-notation`, `func-domain-context`, `linf-interpret`, `quad-interpret-context`, `stat-compare-distributions`, `stat-interpret-slope-intercept`, `stat-correlation-causation` and `exp-compare-growth` (as a meaning question; its graph form waits for extension 6). A choice can be guessed, so the check-up and the unlock check never ask one, and the done rule counts first-try-right picks only.
10. **Vertex form** (done in Part 3, item 10: the `vertex-form` and `vertex-point` kinds). Opened `quad-vertex-form-read` and `quad-vertex-form-convert`.
11. **Exponential expressions as answers** (done in Part 3, item 11: the `expwrite` kind). Opened `exp-write-points` and `seq-geom-write`.
12. **Function notation and transformations** (done in Part 3, item 12: the `func` kind). Opened `func-transform-vertical`, `func-transform-horizontal` and `func-transform-stretch`, and `func-evaluate` reads f(x) form; the effect on a graph is still a sentence (9) or a picture (6).
14. **Factored answer text**: a Factor problem whose answer is a common factor times a polynomial (16x + 12 → 4(4x + 3)), a cubic or a quadratic in form (x⁴ + 6x² + 5) shows the polynomial itself as its answer in the teacher view and to the leak guard; write the factored form instead. Tidies the teacher view for `expr-factor-gcf`, `expr-factor-completely` and `expr-factor-structure`.
13. **Data lists** (done in Part 4, item 13: the `data` kind). A list of numbers or (x, y) pairs and a statistic: the mean, median, mode, range, quartiles (TI-84 / Regents: the median left out of both halves), IQR, five-number summary, sample or population standard deviation, a count, r and the association, in English and Spanish, rounded as the problem says; the page draws the plot a problem names, never marking an answer. Opened `stat-dot-plot-histogram`, `stat-five-number-iqr`, `stat-box-plot`, `stat-std-dev`, `stat-scatter-association` and `stat-correlation-r`, and `stat-mean-median` reads its median half (since the November 2026 review its practice problems and check-up items ask for medians too, review 4a-12).
