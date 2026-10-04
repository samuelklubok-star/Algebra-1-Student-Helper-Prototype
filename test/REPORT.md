# Math checker test report

Engine version 0.1.0, run 2026-10-03.

```
Step cases: 78
  First wrong step found in the right place: 78/78 (100%)
  Finished / unfinished state correct: 78/78 (100%)
  Mistake type detected (where specified): 21/21 (100%)
  Cases fully passing: 78/78 (100%)
Answer-leak guard: 13/13
Example verifier: 5/5
Problem bank: 22/22 problems valid; samples with a detected mistake type: 21/22
```

Real student work: how often the engine agrees with a teacher's marking is in [real/REPORT.md](real/REPORT.md).

## Step cases

| ID | Topic | What it tests | Expected first wrong line | Found | Mistake tags | Result |
| --- | --- | --- | --- | --- | --- | --- |
| L01 | linear | distribute first | none | none (complete) |  | pass |
| L02 | linear | divide first (different valid order) | none | none (complete) |  | pass |
| L03 | linear | distributed to the first term only | line 1 | line 1 (wrong) | distribute-partial | pass |
| L04 | linear | variables on both sides | none | none (complete) |  | pass |
| L05 | linear | moved -7 without changing its sign | line 2 | line 2 (wrong) | move-term-sign | pass |
| L06 | linear | negative outside parentheses, correct | none | none (complete) |  | pass |
| L07 | linear | sign error distributing a negative | line 1 | line 1 (wrong) | distribute-negative | pass |
| L08 | linear | fraction coefficient | none | none (complete) |  | pass |
| L09 | linear | cleared the fraction by multiplying by 3 | none | none (complete) |  | pass |
| L10 | linear | multiplied only some terms by 3 | line 1 | line 1 (wrong) | fraction-clearing | pass |
| L11 | linear | decimal coefficient | none | none (complete) |  | pass |
| L12 | linear | divided only one term by 2 | line 1 | line 1 (wrong) | divide-one-term | pass |
| L13 | linear | subtracted 2 instead of dividing by 2 | line 1 | line 1 (wrong) | inverse-operation | pass |
| L14 | linear | dropped the negative on -x | line 2 | line 2 (wrong) | dropped-negative, sign | pass |
| L15 | linear | typed with unicode minus and times signs | none | none (complete) |  | pass |
| L16 | linear | side calculation and a check line | none | none (complete) |  | pass |
| L17 | linear | false side calculation | line 2 | line 2 (wrong) |  | pass |
| L18 | linear | correct but unfinished | none | none (incomplete) |  | pass |
| L19 | linear | number not simplified | none | none (incomplete) |  | pass |
| L20 | linear | answer only, correct | none | none (complete) |  | pass |
| L21 | linear | answer only, wrong | line 1 | line 1 (wrong) |  | pass |
| L22 | linear | identity: all real numbers | none | none (complete) |  | pass |
| L23 | linear | no solution | none | none (complete) |  | pass |
| L24 | linear | claims no solution wrongly | line 1 | line 1 (wrong) |  | pass |
| L25 | linear | variable ends on the right | none | none (complete) |  | pass |
| L26 | linear | one side worked separately | none | none (complete) |  | pass |
| L27 | linear | moved 2x without changing its sign | line 1 | line 1 (wrong) | move-term-sign | pass |
| L28 | linear | last line is just the number | none | none (complete) |  | pass |
| I01 | inequality | basic | none | none (complete) |  | pass |
| I02 | inequality | changed > to >= | line 2 | line 2 (wrong) | endpoint | pass |
| I03 | inequality | divided by a negative and flipped | none | none (complete) |  | pass |
| I04 | inequality | forgot to flip | line 2 | line 2 (wrong) | inequality-flip | pass |
| I05 | inequality | variables on both sides | none | none (complete) |  | pass |
| I06 | inequality | forgot to flip (both sides negative) | line 2 | line 2 (wrong) | inequality-flip | pass |
| I07 | inequality | distribute then flip | none | none (complete) |  | pass |
| I08 | inequality | kept x on the right | none | none (complete) |  | pass |
| I09 | inequality | compound inequality | none | none (complete) |  | pass |
| I10 | inequality | compound: divided only the middle | line 2 | line 2 (wrong) |  | pass |
| I11 | inequality | compound written with "and" | none | none (complete) |  | pass |
| I12 | inequality | typed <= and >= | none | none (complete) |  | pass |
| E01 | expression | distribute and combine | none | none (complete) |  | pass |
| E02 | expression | distributed to the first term only | line 1 | line 1 (wrong) | distribute-partial | pass |
| E03 | expression | combined unlike terms | line 1 | line 1 (wrong) | combined-unlike | pass |
| E04 | expression | squared each term | line 1 | line 1 (wrong) | missing-middle-term | pass |
| E05 | expression | squared by writing it twice | none | none (complete) |  | pass |
| E06 | expression | multiply two binomials | none | none (complete) |  | pass |
| E07 | expression | sign slip multiplying binomials | line 1 | line 1 (wrong) | sign | pass |
| E08 | expression | subtracting a group | none | none (complete) |  | pass |
| E09 | expression | minus reached the first term only | line 1 | line 1 (wrong) | distribute-negative | pass |
| E10 | expression | correct but like terms left | none | none (incomplete) |  | pass |
| E11 | expression | whole chain on one line | none | none (complete) |  | pass |
| E12 | expression | lines starting with = | none | none (complete) |  | pass |
| E13 | expression | multiplied exponents | line 1 | line 1 (wrong) | degree-changed, exponent | pass |
| E14 | expression | added exponents | none | none (complete) |  | pass |
| E15 | expression | factor a trinomial | none | none (complete) |  | pass |
| E16 | expression | factor signs switched | line 1 | line 1 (wrong) | sign | pass |
| E17 | expression | negative in front of a group | none | none (complete) |  | pass |
| E18 | expression | negative distributed with the wrong sign | line 1 | line 1 (wrong) | distribute-negative | pass |
| Q01 | quadratic | factor and zero product | none | none (complete) |  | pass |
| Q02 | quadratic | factor signs switched | line 1 | line 1 (wrong) | factoring, sign | pass |
| Q03 | quadratic | two positive roots | none | none (complete) |  | pass |
| Q04 | quadratic | square root of both sides with ± | none | none (complete) |  | pass |
| Q05 | quadratic | kept only the positive root | line 2 | line 2 (wrong) | lost-solution | pass |
| Q06 | quadratic | leading coefficient 2 | none | none (complete) |  | pass |
| Q07 | quadratic | forgot to divide by 2 | line 3 | line 3 (wrong) | forgot-coefficient | pass |
| Q08 | quadratic | divided both sides by x | line 1 | line 1 (wrong) | lost-solution | pass |
| Q09 | quadratic | factor out x (written x(x - 6)) | none | none (complete) |  | pass |
| Q10 | quadratic | roots written with a comma | none | none (complete) |  | pass |
| Q11 | quadratic | zero product with the signs flipped | line 1 | line 1 (wrong) | sign | pass |
| Q12 | quadratic | typed x² | none | none (complete) |  | pass |
| P01 | parsing | "Solve for x:" prefix | none | none (complete) |  | pass |
| P02 | parsing | "Simplify:" prefix | none | none (complete) |  | pass |
| P03 | parsing | "for x" at the end | none | none (complete) |  | pass |
| P04 | parsing | 2/3x read as (2/3)x | none | none (complete) |  | pass |
| P05 | parsing | line uses a different letter | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| P06 | parsing | missing right side | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P07 | parsing | x2 instead of x^2 | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P08 | parsing | blank lines are skipped | none | none (complete) |  | pass |

## Answer-leak guard

| ID | Hint text | Should block | Blocked | Result |
| --- | --- | --- | --- | --- |
| G01 | So x = 4. | yes | yes | pass |
| G02 | The answer is 4! | yes | yes | pass |
| G03 | What do you get when you multiply the 2 by each term inside the parentheses? | no | no | pass |
| G04 | Look at line 1. Did the 2 multiply both the x and the 3? | no | no | pass |
| G05 | You should end with x ≥ −4. | yes | yes | pass |
| G06 | When you divide both sides by a negative number, what happens to the inequality sign? | no | no | pass |
| G07 | The solutions are x = -5 and x = 2. | yes | yes | pass |
| G08 | Multiply (x - 5)(x + 2) back out. Do you get the middle term +3x? | no | no | pass |
| G09 | It should be 5x − 12. | yes | yes | pass |
| G10 | Which terms in line 2 are like terms that can be combined? | no | no | pass |
| G11 | x = 4.5 | yes | yes | pass |
| G12 | So x would be 9/2. | yes | yes | pass |
| G13 | It factors as (x + 5)(x - 2). | yes | yes | pass |

## AI example verifier

| ID | Case | Should accept | Accepted | Result |
| --- | --- | --- | --- | --- |
| V01 | correct example, different numbers | yes | yes | pass |
| V02 | example contains a mistake | no | no (wrong-step) | pass |
| V03 | example has the same answer as the student problem | no | no (same-answer) | pass |
| V04 | example stops early | no | no (unfinished) | pass |
| V05 | inequality example with a flip | yes | yes | pass |

## Practice problems

| ID | Problem | Sample work: first wrong line | Mistake detected | Correct solution accepted | Result |
| --- | --- | --- | --- | --- | --- |
| lin-1 | Solve 2(x + 3) = 14 | line 1 | distribute-partial | yes | pass |
| lin-2 | Solve 5x − 7 = 3x + 9 | line 2 | move-term-sign | yes | pass |
| lin-3 | Solve −3(x − 4) + 2x = 10 | line 1 | distribute-negative | yes | pass |
| lin-4 | Solve (2/3)x − 4 = 6 | line 1 | fraction-clearing | yes | pass |
| lin-5 | Solve 4(x − 1) − 2(x + 3) = 0 | line 1 | distribute-negative | yes | pass |
| lin-6 | Solve 0.5(6x + 8) = 2x + 9 | line 1 | distribute-partial | yes | pass |
| ineq-1 | Solve 3x − 5 > 10 | line 2 | inequality-endpoint | yes | pass |
| ineq-2 | Solve −2x + 7 ≤ 15 | line 2 | inequality-flip | yes | pass |
| ineq-3 | Solve 4 − 3x < 2x − 11 | line 2 | inequality-flip | yes | pass |
| ineq-4 | Solve 2(x + 1) ≥ 5x − 7 | line 1 | distribute-partial | yes | pass |
| ineq-5 | Solve −5 < 2x + 1 ≤ 9 | line 2 | other | yes | pass |
| expr-1 | Simplify 3(x − 4) + 2x | line 1 | distribute-partial | yes | pass |
| expr-2 | Simplify 2x(x + 5) − 3x | line 1 | distribute-partial | yes | pass |
| expr-3 | Simplify (x + 3)² | line 1 | square-binomial | yes | pass |
| expr-4 | Simplify (2x − 1)(x + 4) | line 1 | sign-slip | yes | pass |
| expr-5 | Simplify 4x² − 3x + 2 − (x² − 5x + 6) | line 1 | distribute-negative | yes | pass |
| expr-6 | Factor x² − x − 12 | line 1 | factoring | yes | pass |
| quad-1 | Solve x² + 3x − 10 = 0 | line 1 | factoring | yes | pass |
| quad-2 | Solve x² − 9x + 20 = 0 | line 2 | zero-product | yes | pass |
| quad-3 | Solve x² − 49 = 0 | line 2 | lost-solution | yes | pass |
| quad-4 | Solve 2x² + 5x − 3 = 0 | line 3 | inverse-operation | yes | pass |
| quad-5 | Solve x² = 6x | line 1 | lost-solution | yes | pass |
