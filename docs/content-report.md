# Content report: foundations and linear equations (small steps, part 1, section 5)

Written by `node scripts/content-gen.js` (seed 20261027) from `scripts/content-templates.js`; the pipeline and its rules are `docs/content-prompts.md`. Every problem below was verified by the engine before it was kept: the solution finishes one move per line, and the sample's planted mistake is flagged on exactly that line. "Named" is how often the engine also names the planted mistake type (the hint and the warm-up then match it; otherwise the student gets the general hint for a line that doesn't follow).

**In all:** 279 practice problems (111 stories) and 248 check-up items over 31 skills; the engine named the planted mistake in 224 of 279 samples. 5 skills got nothing (listed below with the reason).

## By skill

| Skill | Engine | Easy / typical / harder | Stories | Items | Named | Mistake types planted | Step checking |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Add and subtract integers<br><sub>`found-integer-add-sub`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide integers<br><sub>`found-integer-mult-div`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 100% | sign-slip (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Plot and read points on a number line and the coordinate plane<br><sub>`found-plot-points`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | — | — | — |
| Use inequality symbols and graph a simple inequality on a number line<br><sub>`found-inequality-graph`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 100% | inequality-endpoint (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Find the greatest common factor and use it to simplify a fraction<br><sub>`found-gcf`</sub> | partial | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Add and subtract fractions with unlike denominators<br><sub>`found-fraction-add-sub`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 44% | add-across-fractions (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Multiply and divide fractions<br><sub>`found-fraction-mult-div`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 67% | arithmetic (3), fraction-divide-flip (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate whole-number powers, including negative bases<br><sub>`found-powers`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 100% | arithmetic (5), negative-square (3), sign-slip (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Find square roots of perfect squares<br><sub>`found-perfect-square-roots`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 100% | arithmetic (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Classify a number as rational or irrational<br><sub>`found-classify-rational`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | — | — | — |
| Use the order of operations on a numerical expression<br><sub>`found-order-of-operations`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 44% | order-of-operations (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Evaluate an algebraic expression for given values<br><sub>`found-evaluate-expression`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 56% | order-of-operations (4), arithmetic (2), sign-slip (2), negative-square (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Translate a verbal phrase into an algebraic expression<br><sub>`found-write-expression`</sub> | partial | 0 / 0 / 0 | 0 | 0 | — | — | — |
| Read a term: 3x means 3 copies of x<br><sub>`found-term-meaning`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 56% | combine-unlike (4), like-terms-exponent (3), dropped-variable (2) | every line is checked against the line before it; the final form is what the engine can judge |
| Combine like terms in a linear expression<br><sub>`found-combine-like-terms`</sub> | checkable | 3 / 3 / 3 (+12 in the bank) | 3 | 8 | 100% | combine-unlike (3), like-terms-exponent (1), dropped-variable (1), sign-slip (4) | every step |
| Distribute a positive number over a sum or difference<br><sub>`found-distribute`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 100% | distribute-partial (9) | every step |
| Distribute a negative number over a sum or difference<br><sub>`found-distribute-negative`</sub> | checkable | 3 / 3 / 3 (+4 in the bank) | 3 | 8 | 100% | distribute-negative (9) | every step |
| Solve a one-step linear equation<br><sub>`found-one-step-equation`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 100% | move-term-sign (4), inverse-operation (4), sign-slip (1) | every step |
| Find a unit rate from a ratio or a table<br><sub>`found-unit-rate`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 100% | arithmetic (6), fraction-divide-flip (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Find a percent of a number or the whole from a part<br><sub>`found-percent-of`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 67% | arithmetic (3), inverse-operation (6) | every line is checked against the line before it; the final form is what the engine can judge |
| Apply a percent increase or decrease with a multiplier<br><sub>`found-percent-change`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 33% | growth-factor-rate (6), arithmetic (3) | every line is checked against the line before it; the final form is what the engine can judge |
| Solve a two-step linear equation<br><sub>`lin-two-step`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 89% | move-term-sign (4), inverse-operation (3), sign-slip (2) | every step |
| Solve a linear equation that needs like terms combined first<br><sub>`lin-combine-first`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 33% | combine-unlike (3), like-terms-exponent (2), move-term-sign (2), sign-slip (1), inverse-operation (1) | every step |
| Solve a linear equation that needs the distributive property<br><sub>`lin-distribute`</sub> | checkable | 3 / 3 / 3 (+5 in the bank) | 3 | 8 | 89% | distribute-partial (5), move-term-sign (1), distribute-negative (3) | every step |
| Solve a linear equation with variables on both sides<br><sub>`lin-vars-both-sides`</sub> | checkable | 3 / 3 / 3 (+5 in the bank) | 3 | 8 | 100% | move-term-sign (7), distribute-partial (1), sign-slip (1) | every step |
| Solve a linear equation with fraction or decimal coefficients<br><sub>`lin-fractions-decimals`</sub> | checkable | 3 / 3 / 3 (+2 in the bank) | 3 | 8 | 89% | inverse-operation (6), move-term-sign (2), fraction-clearing (1) | every step |
| Recognize a linear equation with no solution or infinitely many solutions<br><sub>`lin-special-cases`</sub> | partial | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 33% | special-case-mixup (9) | every line is checked against the line before it; the final form is what the engine can judge |
| Justify each step of solving an equation with a property<br><sub>`lin-justify-steps`</sub> | partial | 3 / 3 / 3 | 3 | 8 | 89% | inverse-operation (3), move-term-sign (4), one-side-only (1), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Write a one-variable linear equation for a real-world situation<br><sub>`lin-create-equation`</sub> | partial | 3 / 3 / 3 (+4 in the bank) | 9 | 8 | 100% | rate-start-swap (3), setup-wrong-operation (2), word-setup (4) | every line is checked against the line before it; the final form is what the engine can judge |
| Solve a two-step linear inequality<br><sub>`lin-ineq-two-step`</sub> | checkable | 3 / 3 / 3 (+3 in the bank) | 3 | 8 | 100% | inequality-endpoint (4), move-term-sign (2), one-side-only (2), divide-one-term (1) | every step |
| Solve a linear inequality that requires reversing the sign<br><sub>`lin-ineq-flip`</sub> | checkable | 3 / 3 / 3 (+3 in the bank) | 3 | 8 | 89% | inequality-flip (7), sign-slip (1), distribute-negative (1) | every step |
| Write a one-variable linear inequality for a real-world situation<br><sub>`lin-ineq-create`</sub> | partial | 3 / 3 / 3 (+2 in the bank) | 9 | 8 | 100% | inequality-words (5), rate-start-swap (2), move-term-sign (1), inverse-operation (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Interpret the solution of an equation or inequality in context<br><sub>`lin-interpret-solution`</sub> | partial | 3 / 3 / 3 | 9 | 8 | 100% | inverse-operation (3), move-term-sign (2), inequality-flip (1), sign-slip (2), distribute-partial (1) | every line is checked against the line before it; the final form is what the engine can judge |
| Rewrite a formula or a two-variable equation to solve for a given variable<br><sub>`lin-formula-rearrange`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | — | — | — |
| Solve a linear equation whose coefficients are letters<br><sub>`lin-literal-coef`</sub> | not-yet | 0 / 0 / 0 | 0 | 0 | — | — | — |
| Solve a compound inequality (and / or) [enrichment]<br><sub>`lin-ineq-compound`</sub> | checkable | 3 / 3 / 3 (+1 in the bank) | 3 | 8 | 11% | one-side-only (5), inequality-endpoint (1), inequality-flip (3) | every step |

## Dropped

Skills with no verifiable problem (nothing shipped; the engine extension below would unblock each):

- **Plot and read points on a number line and the coordinate plane** (`found-plot-points`): Plotting a point has no line the engine can check (proposed extension 6).
- **Classify a number as rational or irrational** (`found-classify-rational`): A classification has no step the engine can check (proposed extension 7).
- **Translate a verbal phrase into an algebraic expression** (`found-write-expression`): Turning words into an expression cannot be checked against the words yet (proposed extension 2).
- **Rewrite a formula or a two-variable equation to solve for a given variable** (`lin-formula-rearrange`): The engine reads one letter: "Solve 3x + y = 12 for x" is refused (proposed extension 1).
- **Solve a linear equation whose coefficients are letters** (`lin-literal-coef`): Letter coefficients need two or more letters, which the engine does not read yet (proposed extension 1).

Candidates the generator made and threw away because a check failed: 2 (the templates then made another), plus 39 that repeated a problem already in the bank, the examples or the pool. By skill and reason:

- found-fraction-mult-div | the solution is not finished (incomplete) (1)
- lin-create-equation (items) | the sample is flagged at line 0, not the planted line 4 (1)

## Where step checking works and where only the final answer can be judged

- **Checkable skills** (`engineSupport: checkable`): every line is checked against the line before it, the finished form is recognized, and the underlining, "What's next?" and the warm-ups work on every step.
- **Partial skills**: every line is still checked for equivalence with the line before it (so a slip is flagged on its line), but the engine judges the finished form more loosely (a number-only problem is finished at one simple number; a fraction is finished when it is in lowest terms) and names fewer mistake types. The planted-mistake naming rate above shows where the hint will be general rather than specific.
- **Not-yet skills** that still got problems (`lin-justify-steps`, `lin-interpret-solution`): the lines are ordinary equation steps, so the engine checks them; the justification or the interpretation lives in the hints, the whys of the worked examples and the story, not in a line the engine can judge.
- **Nothing shipped**: see Dropped above.

## Proposed engine extensions (biggest gaps first)

1. **Equations with two or more letters** (`lin-formula-rearrange`, `lin-literal-coef`): read "Solve 3x + y = 12 for x", check each line by substituting random values for the other letters (the same second check `test/examples.js` runs), and recognize "x = …" with the other letters as finished. Unblocks 2 skills, their check-up items and their examples on the page.
2. **Expressions from words** (`found-write-expression`, part of `lin-create-equation`): a small grammar for "five more than twice a number", "the product of…", "… less than …" so a typed expression can be checked against the words, the way a story's equation is checked against its target now. Unblocks 1 skill and makes the setup step of every story checkable from the words.
3. **Compound inequalities, one side only**: name the slip when a step changes one part of a < x + b < c but not the others (`one-side-only` for three parts). Raises the naming rate for `lin-ineq-compound`.
4. **Special cases**: name `special-case-mixup` when a true statement with no letter is followed by "no solution" (or a false one by "all real numbers" or an x value). Raises the naming rate for `lin-special-cases`.
5. **Roots and powers**: name `extra-solution` for "±7" as the value of √49, and `exponent-rules` for 3⁴ written as 12 (base times exponent). Raises the naming rate for `found-powers` and `found-perfect-square-roots`.
6. **Points and graphs** (`found-plot-points`, `found-inequality-graph` as a graph): a typed point "(2, 3)" or a number-line description "open circle at 3, shaded right" checked against the equation. Unblocks 1 skill and the graph half of another.
7. **Classifying numbers** (`found-classify-rational`): read "rational" / "irrational" as an answer and judge it for roots, fractions and decimals. Unblocks 1 skill.
