# Math checker test report

Engine version 0.13.0, run 2026-12-25.

```
Step cases: 1924
  First wrong step found in the right place: 1924/1924 (100%)
  Finished / unfinished state correct: 1924/1924 (100%)
  Mistake type detected (where specified): 610/610 (100%)
  Cases fully passing: 1924/1924 (100%)
Rounding switches (Step A1): 151 rounding cases as they were before the step with strictLast: false and exactFinishes: true (28 of them with another verdict as shipped), each switch alone, and no config: all pass
Answer-leak guard: 623/623; picture facts (group, merged, picture) hold ids and written terms only: all pass
Example verifier: 60/60
Answer lines in the other language (dataPhrase, graphPhrase): 18/18
Windows and named points of a given graph's picture: 5/5
Classify reasons (extension 7): 86 classify cases, reasons right, deterministic, worded in both languages and never holding the answer word: all pass
Problem bank: 1450/1450 problems valid; samples with a detected mistake type: 1332/1450; planted mistake listed by its skills: 1450/1450
Written terms (StepCheck.terms): hand cases 150/150; generated expressions 2000/2000; shapes that must be refused 300/300
  Practice and real-work lines: 7490/7490 pass (4812 read, 2678 refused with a known reason, 0 mismatches)
Lines the pictures write (StepCheck.rewrite): hand cases 59/59; fuzz 192 lines, 5836 actions, 1456 lines written, 163 explore flows (672 lines): all pass
```

Real student work: how often the engine agrees with a teacher's marking is in [real/REPORT.md](real/REPORT.md).

## Step cases

| ID | Topic | What it tests | Expected first wrong line | Found | Mistake tags | Result |
| --- | --- | --- | --- | --- | --- | --- |
| TR2-D1 | data | the count written after the mean (was: complete) | line 3 | line 3 (wrong) | data-after-answer | pass |
| TR2-D2 | data | the sum written after the mean as a fraction (was: complete) | line 2 | line 2 (wrong) | data-after-answer | pass |
| TR2-D3 | data | the largest value written after the range (was: complete) | line 3 | line 3 (wrong) | data-after-answer | pass |
| TR2-D4 | data | guard: the largest value first, on the way to the range, is still fine | none | none (incomplete) |  | pass |
| TR2-D5 | data | guard: the mean, then the mean again | none | none (complete) |  | pass |
| TR2-D6 | data | guard: the sorted data, then the median | none | none (complete) |  | pass |
| TR2-T1 | messy | "-6 both sides" after the line (was: flagged) | none | none (complete) |  | pass |
| TR2-T2 | messy | "(-6)" and "/2" after the lines (was: flagged) | none | none (complete) |  | pass |
| TR2-T3 | messy | two spaces, then the note | none | none (complete) |  | pass |
| TR2-T4 | messy | guard: a real slip with a note after it is still flagged | line 1 | line 1 (wrong) | one-side-only | pass |
| TR2-T5 | messy | guard: a number in parentheses with no sign is a product, still flagged | line 1 | line 1 (wrong) |  | pass |
| TR2-T6 | messy | guard: a line that works out as written is never changed (x = 4 -1 is x = 3, on the way) | none | none (incomplete) |  | pass |
| TR2-T7 | messy | guard: "+ 5" with spaces is math, never a note | line 1 | line 1 (wrong) |  | pass |
| TR2-R1 | rounding | the exact roots, then rounded (was: flagged as rounding) | none | none (complete) |  | pass |
| TR2-R2 | rounding | the exact answer, then ≈ (was: unreadable) | none | none (complete) |  | pass |
| TR2-R3 | rounding | ≈ alone is read, and named as rounding (was: unreadable) | line 1 | line 1 (wrong) | exact-needed | pass |
| TR2-R4 | rounding | guard: a rounded answer alone is still the exact-needed slip | line 1 | line 1 (wrong) | exact-needed | pass |
| TR2-R5 | rounding | guard: a value cut short after the exact answer is flagged (0.42 for 3/7) | line 2 | line 2 (wrong) | exact-needed | pass |
| TR2-R6 | rounding | guard: a problem that asks to round is as before | none | none (complete) |  | pass |
| V1-K02-1 | v1 | K02: x = <line 1> on a number story is the work after its label, not a slip | none | none (incomplete) |  | pass |
| V1-K02-2 | v1 | K02: x = <line 1>, then x = <answer>: finished | none | none (complete) |  | pass |
| V1-K02-3 | v1 | K02: the label on the right (-8 + 10 = x) | none | none (incomplete) |  | pass |
| V1-K02-4 | v1 | K02: 2 = x on a number story is finished | none | none (complete) |  | pass |
| V1-K02-5 | v1 | K02: x = 2 alone is finished, like the bare 2 (never need-equation on a number story) | none | none (complete) |  | pass |
| V1-K02-6 | v1 | K02: the Finish face (line 1 done for the student, then x = <answer>) | none | none (complete) |  | pass |
| V1-K02-7 | v1 | K02 guard: a labeled line with the wrong math is still the setup slip | line 1 | line 1 (wrong) | combine-added, sign | pass |
| V1-K02-8 | v1 | K02 guard: a wrong answer after a right labeled line is flagged at line 2 | line 2 | line 2 (wrong) | combine-sign, sign | pass |
| V1-K02-9 | v1 | K02 guard: a letter on both sides is not a label | line 1 | line 1 (wrong) | degree-changed | pass |
| V1-K02-10 | v1 | K02: on a plain number problem x = <answer> is finished (a gain: it was named arithmetic) | none | none (complete) |  | pass |
| V1-K02-11 | v1 | K02 guard: x = <wrong number> on a plain number problem is still flagged | line 1 | line 1 (wrong) | order-of-operations | pass |
| V1-K02-12 | v1 | K02 guard (RC7): the Evaluate letter is never a label, on a story too | line 1 | line 1 (wrong) | degree-changed | pass |
| V1-K02-13 | v1 | K02 guard: m = 5 + 3(7) on the taxi story stays wrong (m is 7) | line 1 | line 1 (wrong) | degree-changed | pass |
| V1-K02-14 | v1 | K02 guard: 5 + 3(7) = m on the taxi story stays wrong (the right-hand label is never the Evaluate letter) | line 1 | line 1 (wrong) | degree-changed | pass |
| V1-K02-15 | v1 | K02 A5: a one-letter name in front of a letter expression says to write just the expression | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K02-16 | v1 | K02 C9: the cookie story with = for at least is named inequality-words (the story relation is >=) | line 1 | line 1 (wrong) | changed-symbol | pass |
| V1-K02-17 | v1 | K02 C9 guard: a strict "more than" story with = keeps word-setup (no at least / at most name) | line 1 | line 1 (wrong) | changed-symbol | pass |
| V1-K02-18 | v1 | K02 C9: a story slope written change in x over change in y is named slope-flipped | line 1 | line 1 (wrong) | slope-flipped | pass |
| V1-K06-8a | v1 | K06 piece 8: (5x³)² written 5x⁶, the number in front not raised: power-skipped-coefficient | line 1 | line 1 (wrong) | power-skipped-coefficient | pass |
| V1-K06-8b | v1 | K06 piece 8: (−3x²)² written −3x⁴: power-skipped-coefficient | line 1 | line 1 (wrong) | power-skipped-coefficient | pass |
| V1-K06-8c | v1 | K06 piece 8 guard: (x³)² written x⁵ stays exponent-rules (no number in front) | line 1 | line 1 (wrong) | degree-changed, exponent | pass |
| V1-K06-8d | v1 | K06 piece 8: 2x⁰ written 0: zero-power-is-zero | line 1 | line 1 (wrong) | zero-power-is-zero | pass |
| V1-K06-8e | v1 | K06 piece 8: 3x⁰ + 4 written 4: zero-power-is-zero | line 1 | line 1 (wrong) | zero-power-is-zero | pass |
| V1-K06-8f | v1 | K06 piece 8: (8x⁴) ÷ (8x⁴) written 0: zero-power-is-zero | line 1 | line 1 (wrong) | zero-power-is-zero | pass |
| V1-K06-8g | v1 | K06 piece 8 guard: 3x − 3x written 0 is right (no zero power) | none | none (complete) |  | pass |
| V1-K06-1 | v1 | K06: 2x = 8 then x = 2/8: the division done in the other order | line 2 | line 2 (wrong) | division-flipped | pass |
| V1-K06-2 | v1 | K06: the flip simplified (x = 1/4) is named the same, by value | line 1 | line 1 (wrong) | division-flipped | pass |
| V1-K06-3 | v1 | K06: the flip as a decimal (x = 0.25) | line 1 | line 1 (wrong) | division-flipped | pass |
| V1-K06-4 | v1 | K06: an answer-only flip (5x + 8 = 43 answered x = 5/35) | line 1 | line 1 (wrong) | division-flipped | pass |
| V1-K06-5 | v1 | K06 guard: 4x = 1 answered x = 4 keeps inverse-operation (a last-resort tag never takes a name) | line 1 | line 1 (wrong) | inverse-operation, division-flipped | pass |
| V1-K06-6 | v1 | K06 guard: x/4 = 2 answered x = 2/4 keeps inverse-operation | line 1 | line 1 (wrong) | inverse-operation | pass |
| V1-K06-7 | v1 | K06: (2/3)x = 10 answered x = 5 (divided by the top only) is the opposite operation, not fraction clearing | line 1 | line 1 (wrong) | inverse-operation | pass |
| V1-K06-8 | v1 | K06 guard: a written 2x = 10 from (2/3)x = 10 stays fraction clearing | line 1 | line 1 (wrong) | fraction-clearing | pass |
| V1-K06-9 | v1 | K06: a padded answer (3.00 for 3.33 to the hundredth) is not called a rounding slip; it stays wrong | line 1 | line 1 (wrong) |  | pass |
| V1-K06-10 | v1 | K06 guard: a line before the padded answer keeps its status | line 2 | line 2 (wrong) |  | pass |
| V1-K06-11 | v1 | K06 guard: a near miss (3.32) stays a rounding slip | line 1 | line 1 (wrong) | rounding-place | pass |
| V1-K06-12 | v1 | K06 guard: a cut-off answer (3.3) stays a rounding slip | line 1 | line 1 (wrong) | rounding-place | pass |
| V1-K06-13 | v1 | K06: exponents multiplied past degree 6 (2x³ · (−2x³) as −4x^9) is an exponent rule slip | line 1 | line 1 (wrong) | exponent | pass |
| V1-K06-14 | v1 | K06: a power of a power with the exponents added ((x^4)^3 as x^7) | line 1 | line 1 (wrong) | exponent | pass |
| V1-K06-15 | v1 | K06: x^3 · x^4 as x^12 | line 1 | line 1 (wrong) | exponent | pass |
| V1-K06-16 | v1 | K06: an Evaluate coefficient raised with its base (2·3² as 6²) is the order of operations | line 1 | line 1 (wrong) | coefficient-raised | pass |
| V1-K06-17 | v1 | K06: 20(3)³ written 60³ | line 2 | line 2 (wrong) | coefficient-raised | pass |
| V1-K06-18 | v1 | K06: 3x² + 5x at −3 worked as 81 − 15 | line 1 | line 1 (wrong) | coefficient-raised | pass |
| V1-K06-19 | v1 | K06 guard: a plain power slip on a number problem stays arithmetic | line 2 | line 2 (wrong) |  | pass |
| V1-K04-1 | v1 | B6: 2x^0 is not finished, with its own message | none | none (incomplete) |  | pass |
| V1-K04-2 | v1 | B6: 2x^1 is not finished | none | none (incomplete) |  | pass |
| V1-K04-3 | v1 | B6: x^5x^0 is not finished | none | none (incomplete) |  | pass |
| V1-K04-4 | v1 | B6 guard: 2 and 2x are finished | none | none (complete) |  | pass |
| V1-K04-5 | v1 | D11: "x is 7" leaves out words (never "use ^ for powers") | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-6 | v1 | D11: "x es 7" in Spanish | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-7 | v1 | D11: "x = 7 ok" | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-8 | v1 | D11: two steps joined by "so": put the second on its own line | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-9 | v1 | D11: two steps with only a space between | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-14 | v1 | review L10: "x = no solution" asks for the words alone, never "leave out words" (the answer is words) | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| MRG-1 | v1 | the merge with main (messy lines): a word answer after a letter is never cut to "x = no"; it keeps its own message | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-15 | v1 | review L10: "x is any number" asks for the words alone | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-16 | v1 | review L10: two inequality answers side by side are joined by a word the student picks, never split into two lines | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-16b | v1 | review L10 guard: two steps side by side keep "Put … on its own line" | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-10 | v1 | D12: 3x4 on a problem with no power asks about times | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-11 | v1 | D12 guard: 3x4 on a problem with a power keeps "Did you mean x^4?" | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-12 | v1 | D12: a lone ÷5 on an equation asks for the whole equation | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K04-13 | v1 | D12: the story chain "x=-8+10 so x=2" says to split the line, not "just the numbers" | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K14-1 | v1 | K14: 3x − 5x = −2x from the problem is a side calculation (A2, S18) | none | none (no-steps) |  | pass |
| V1-K14-2 | v1 | K14: the side line, then the steps: finished | none | none (complete) |  | pass |
| V1-K14-3 | v1 | K14: the side line after a step (its terms are the problem's) | none | none (incomplete) |  | pass |
| V1-K14-4 | v1 | K14: 3x + 5x = 8x on the opening problem, then the steps: side, ok, ok, ok | none | none (complete) |  | pass |
| V1-K14-4b | v1 | K14 guard: a group on the left is left out on purpose (resolved K14) | line 1 | line 1 (wrong) |  | pass |
| V1-K14-5 | v1 | K14: a like-terms side line on a Simplify problem (judgeExprLine) | none | none (complete) |  | pass |
| V1-K14-6 | v1 | K14: the leading term written with its minus (−2x² + 5x² = 3x²) | none | none (no-steps) |  | pass |
| V1-K14-7 | v1 | K14 guard: a false letter side line stays flagged | line 1 | line 1 (wrong) |  | pass |
| V1-K14-8 | v1 | K14 guard: on a no-solution problem an identity that is the slip stays flagged | line 1 | line 1 (wrong) |  | pass |
| V1-K14-9 | v1 | K14 guard: on a no-solution problem a whole side is never a side line (2(x + 3) = 2x + 6 drops the 5) | line 1 | line 1 (wrong) |  | pass |
| V1-K14-10 | v1 | K14 guard: terms only reordered (the right side is not shorter) stay flagged | line 1 | line 1 (wrong) |  | pass |
| V1-K14-11 | v1 | K14 guard: never on Evaluate (RV38) | line 1 | line 1 (wrong) | degree-changed | pass |
| V1-K14-12 | v1 | K14 guard: never on a story's model line | line 1 | line 1 (wrong) |  | pass |
| V1-K14-13 | v1 | K14 guard: a bare −3x keeps "Write this line as a whole equation" | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| V1-K14-14 | v1 | K14: x + 4 = 9, x = 5 on one line is finished (D13) | none | none (complete) |  | pass |
| V1-K14-15 | v1 | K14: x = −2·6, x = −12 is finished (D13) | none | none (complete) |  | pass |
| V1-K14-16 | v1 | K14 guard: a guess list stays wrong | line 1 | line 1 (wrong) | extra-solution | pass |
| V1-K14-17 | v1 | K14 guard: x = 3, x = 5 stays wrong | line 1 | line 1 (wrong) | extra-solution | pass |
| V1-K14-18 | v1 | K14 guard: two answers of a quadratic keep the "or" reading | none | none (complete) |  | pass |
| V1-K14-19 | v1 | K14 guard: x = 2,5 on a quadratic with roots 2 and 5 stays the list it is | none | none (complete) |  | pass |
| V1-K14-20 | v1 | K14: 7(6)^x = y on an exponential function is read, right and not finished (fin-swap) | none | none (incomplete) |  | pass |
| V1-K14-20b | v1 | K14: a function written with g(x) on the right says to put it on the left, not "simplify more" | none | none (incomplete) |  | pass |
| V1-K14-20c | v1 | K14: vertex form written with m(x) on the right | none | none (incomplete) |  | pass |
| V1-K14-20d | v1 | K14 guard: an inequality swapped without turning its sign stays wrong | line 1 | line 1 (wrong) | changed-symbol | pass |
| V1-K14-21 | v1 | K14: 6 = f(3) on a graph problem | none | none (complete) |  | pass |
| V1-K14-22 | v1 | K14: 4 = Q1 on a data problem | none | none (complete) |  | pass |
| V1-K14-23 | v1 | K14: 2x = −8 from 2x + 3 = 11 never marks the 2x kept as it was | line 1 | line 1 (wrong) | move-term-sign, sign | pass |
| V1-K14-23b | v1 | K14: x = −4 from x − 7 = −3 marks the signed −4, never the kept x or a lone sign | line 1 | line 1 (wrong) | move-term-sign, sign | pass |
| V1-K14-23c | v1 | K14 guard: x = −3 from −2x = −6 keeps today's sign mark (November 5b-7) | line 1 | line 1 (wrong) | sign | pass |
| V1-K14-23d | v1 | K14 C6: x = −3 from x − 3 = 0 marks the signed −3, never a new lone sign (the kept x moved the mark) | line 1 | line 1 (wrong) | move-term-sign, sign | pass |
| V1-K14-23e | v1 | K14 C6: x = −1 from x + 3 = 4 marks the signed −1, never a lone sign | line 1 | line 1 (wrong) | move-term-sign, sign | pass |
| V1-K14-23f | v1 | K14 C6 guard: −3 = x from x − 3 = 0 keeps today's mark on the number's sign, never the letter | line 1 | line 1 (wrong) | move-term-sign, sign | pass |
| V1-K14-25 | v1 | K14 part 3: 6 = f(3) on "find f(3)" is read as its twin f(3) = 6, finished (never "work it down") | none | none (complete) |  | pass |
| V1-K14-25b | v1 | K14 guard: 7 = f(3) is a false value, flagged (a call of the problem on the right is never dropped as a label) | line 1 | line 1 (wrong) |  | pass |
| V1-K14-25c | v1 | K02 guard: 7 = y on "find f(3)" is a false value with a label on the right, flagged | line 1 | line 1 (wrong) |  | pass |
| V1-K14-26 | v1 | K14 part 1: a false like-terms side line on Simplify, 3x − 5x = 2x, is named combine-sign as the line it stands for (2x + 4), never "other" | line 1 | line 1 (wrong) | combine-sign, sign | pass |
| V1-K14-26b | v1 | K14 guard: the same false side line on an equation keeps its 0.10.0 tags (none) | line 1 | line 1 (wrong) |  | pass |
| V1-K14-27 | v1 | K14 part 4 term A (S22 v1): x + 8 = 8.6 from 5x + 8 = 43 marks the undivided 8, not the right 8.6 (in step with the pinned divide-one-term rows) | line 1 | line 1 (wrong) | divide-one-term | pass |
| V1-K14-24 | v1 | K14: S02, 4x − 4 − 2x + 3 = 0 marks the + 3 (−6 is a size the line before had), not the right 4 | line 1 | line 1 (wrong) |  | pass |
| V1-K02-19 | v1 | K02 A3: with modelGiven the quadratic formula lines alone finish the story | none | none (complete) |  | pass |
| V1-K02-20 | v1 | K02 A3 guard: without the flag the same lines still ask for the equation first | none | none (need-equation) |  | pass |
| NW1 | word | a mean story: the numbers added first, then divided (was: model-mismatch on line 1) | none | none (complete) |  | pass |
| NW2 | word | a slope story: the rise and the run worked out first | none | none (complete) |  | pass |
| NW3 | word | a ticket story: each product first | none | none (complete) |  | pass |
| NW4 | word | a taxi story (Evaluate): the substituted term first | none | none (complete) |  | pass |
| NW5 | word | a running total: a side line may use an earlier side line's result | none | none (complete) |  | pass |
| NW6 | word | two of the numbers added in another order | none | none (complete) |  | pass |
| NW7 | word | side work after the whole calculation | none | none (complete) |  | pass |
| NW8 | word | side work, then the answer alone | none | none (complete) |  | pass |
| NW9 | word | side work with its result off is a slip with the arithmetic, not with the story | line 1 | line 1 (wrong) |  | pass |
| NW10 | word | guard: a true line with numbers the story does not use keeps "doesn't match the story" | line 1 | line 1 (wrong) |  | pass |
| NW11 | word | guard: a true line whose value is no part of the target keeps "doesn't match the story" | line 1 | line 1 (wrong) |  | pass |
| NW12 | word | guard: the story's numbers put together the wrong way keep "doesn't match the story" | line 1 | line 1 (wrong) |  | pass |
| NW13 | numeric | guard: on a plain Simplify problem (no story) a number line is the work itself, judged as before | line 1 | line 1 (wrong) |  | pass |
| SW1 | word | an average rate from a rule: the two function values first, with their names | none | none (complete) |  | pass |
| SW2 | word | the same, each value worked out on its line | none | none (complete) |  | pass |
| SW3 | word | a line that uses what two parts of the target come to: 18 − 3 = 15 | none | none (complete) |  | pass |
| SW4 | word | guard: a function value that is not a part of the target keeps "doesn't match the story" | line 1 | line 1 (wrong) | order-of-operations | pass |
| SW5 | word | guard: the change alone, with a name that is not a function value, is still a slip (the rate was not finished) | line 1 | line 1 (wrong) | rate-ignores-x-step | pass |
| SW6 | word | a part of one row as a decimal, the row total worked out in the head | none | none (complete) |  | pass |
| SW7 | word | guard: two parts of a mean put together another way keep "doesn't match the story" | line 1 | line 1 (wrong) |  | pass |
| SW8 | word | a discriminant story: a, b and c named first | none | none (complete) |  | pass |
| SW9 | word | one letter to a line | none | none (complete) |  | pass |
| SW10 | word | the equation read with a sign lost: c = 5 is flagged on its line, a sign slip | line 1 | line 1 (wrong) | coefficient-sign | pass |
| SW11 | word | an axis of symmetry story: a and b named first (c is not in the target, so it is not judged) | none | none (complete) |  | pass |
| SW12 | word | and b = 12 is a sign slip | line 1 | line 1 (wrong) | coefficient-sign | pass |
| SW13 | word | guard: "a = 3" names an answer on a story with no a, b, c of its own | none | none (complete) |  | pass |
| SW14 | word | the next term of 4, 11, 18, 25: the student finds the difference first (was: not read) | none | none (complete) |  | pass |
| SW15 | word | the difference named d | none | none (complete) |  | pass |
| SW16 | word | a ratio, then the term before the one asked for | none | none (complete) |  | pass |
| SW17 | word | guard: the term before the one asked for, given as the answer, is flagged | line 1 | line 1 (wrong) |  | pass |
| SW18 | word | a difference with a slip is a slip with the arithmetic | line 1 | line 1 (wrong) |  | pass |
| SW19 | word | guard: added where each term is multiplied is flagged (54 − 18 is no part of the list's ratio) | line 1 | line 1 (wrong) |  | pass |
| SW19b | word | a term named with a small number, or with none of the marks: a₅, a6 | none | none (complete) |  | pass |
| SW20 | word | a slope from a table: another pair of rows, worked out one part at a time | none | none (complete) |  | pass |
| SW21 | word | guard: on that table the rise alone called m is still a slip | line 1 | line 1 (wrong) | rate-ignores-x-step | pass |
| NW14 | word | side work alone is correct so far (was: no-steps, "Write a full step") | none | none (incomplete) |  | pass |
| NW15 | word | one signed term of a sum (−3 · −2 = 6 in 2(−2)² − 3(−2)) is side work (was: model-mismatch on line 3) | none | none (complete) |  | pass |
| NW16 | word | the sum written with no "=" before any line checks out is side work (was: model-mismatch) | none | none (complete) |  | pass |
| NW17 | word | "x" typed for times on a story with no letter (was: model-mismatch) | none | none (complete) |  | pass |
| NW18 | numeric | "x" typed for times on a plain Simplify problem with no letter | none | none (complete) |  | pass |
| NW19 | word | guard: a try at the whole problem with no "=" is never side work (9√3/9 is √3, a piece of 9/√3) | line 2 | line 2 (wrong) |  | pass |
| NW20 | word | a sentence answer after the work is a note about the step (was: unreadable line 3) | none | none (complete) |  | pass |
| NW21 | word | guard: a sentence with another number stays unreadable | unreadable line 3 | unreadable line 3 (unreadable) |  | pass |
| NW22 | word | guard: a sentence that turns the answer down stays unreadable | unreadable line 3 | unreadable line 3 (unreadable) |  | pass |
| NW23 | word | a sentence answer after a story's equation is a note too | none | none (complete) |  | pass |
| NW25 | word | guard: "a equals 4" on a system story is a line of math, never a sentence answer (b = 4 is the line before) | unreadable line 8 | unreadable line 8 (unreadable) |  | pass |
| NW24 | word | a word label in front of a chain of number work (was: unreadable) | none | none (complete) |  | pass |
| DC1 | linear | a Spanish decimal comma (was: read as x = 2 or x = 5) | none | none (complete) |  | pass |
| DC2 | linear | a decimal comma in English too | none | none (complete) |  | pass |
| DC3 | rounding | a rounded answer with a decimal comma | none | none (complete) |  | pass |
| DC4 | rounding | decimal commas in the problem and in every line | none | none (complete) |  | pass |
| DC5 | linear | a decimal comma inside parentheses that is no point | none | none (complete) |  | pass |
| DC6 | linear | three digits after a comma with a whole part of 0 are a decimal | none | none (complete) |  | pass |
| DC7 | numeric | a decimal comma under a square root | none | none (complete) |  | pass |
| DC8 | quadratic | x = 2,5 on a quadratic with roots 2 and 5: the decimal 2.5 needs another look and the list checks out, so the list stands | none | none (complete) |  | pass |
| DC9 | quadratic | guard: with a space after the comma, x = 2, 5 stays two answers | none | none (complete) |  | pass |
| DC10 | quadratic | guard: "x = 2 or x = 5" stays two answers | none | none (complete) |  | pass |
| DC11 | linear | guard: a thousands comma stays a thousands comma | none | none (complete) |  | pass |
| DC12 | quadratic | guard: a run of bare commas stays a list of answers | none | none (complete) |  | pass |
| DC13 | system | guard: a point alone in its parentheses stays a point | none | none (complete) |  | pass |
| DC14 | quadratic | two answers with a comma and no space, smallest first (was: flagged as the decimal 4.5) | none | none (complete) |  | pass |
| DC15 | quadratic | two answers with a comma and no space, the negative first (was: flagged as -2.3) | none | none (complete) |  | pass |
| DC16 | quadratic | x=-3,3 on x² − 9 = 0 (was: flagged as -3.3) | none | none (complete) |  | pass |
| DC17 | absolute | x=-4,4 on \|x\| = 4 (was: flagged as -4.4) | none | none (complete) |  | pass |
| DC18 | quadratic | neither reading checks out: the decimal reading stands, and the teacher sees how it was read | line 1 | line 1 (wrong) |  | pass |
| DC19 | system | a system's two equations joined by a bare comma (was: the problem was not read) | none | none (complete) |  | pass |
| DC20 | system | a Spanish system joined by a bare comma (was: the problem was not read) | none | none (complete) |  | pass |
| DC21 | system | the two equations copied with a bare comma are a correct line (was: changes-solutions) | none | none (complete) |  | pass |
| DC22 | quadratic | guard: x = 2,5 or x = 3 stays the decimal 2.5 and 3 | none | none (complete) |  | pass |
| DC23 | numeric | a decimal comma in a product with parentheses (was: unreadable) | none | none (complete) |  | pass |
| DC24 | numeric | a decimal comma in parentheses raised to a power (was: unreadable) | none | none (complete) |  | pass |
| DC25 | numeric | a negative decimal comma squared, in Spanish (was: unreadable) | none | none (complete) |  | pass |
| DC26 | numeric | a number times a negative decimal comma (was: unreadable) | none | none (complete) |  | pass |
| DC27 | linear | three digits after the comma: the thousands reading needs another look and the decimal checks out (was: read as 2625) | none | none (complete) |  | pass |
| DC28 | linear | the teacher sees how a decimal comma was read | none | none (complete) |  | pass |
| DC29 | system | two numbers alone with a comma on a system are the point (was: a side calculation 2.5) | none | none (complete) |  | pass |
| DC30 | system | two numbers alone with a comma and a space on a system are the point (was: unreadable) | none | none (complete) |  | pass |
| DC31 | system | guard: the point with its values swapped is still flagged | line 1 | line 1 (wrong) | coordinates-swapped | pass |
| MS1 | parsing | a line of words about the step is a note, and the lines after it are checked | none | none (complete) |  | pass |
| MS2 | parsing | the same operation under both sides ("/2 /2") is a note | none | none (complete) |  | pass |
| MS3 | parsing | ÷ and − under both sides are notes too | none | none (complete) |  | pass |
| MS4 | parsing | step numbers in front of the lines | none | none (complete) |  | pass |
| MS5 | parsing | "Step 1:" and a bullet in front of the lines | none | none (complete) |  | pass |
| MS6 | parsing | words after the answer ("is the answer") and an arrow back to it | none | none (complete) |  | pass |
| MS7 | parsing | "<-- answer" after the line | none | none (complete) |  | pass |
| MS8 | parsing | a note after the step with no parentheses | none | none (complete) |  | pass |
| MS9 | parsing | "!" and a smiley after the answer | none | none (complete) |  | pass |
| MS10 | parsing | the Spanish note after the answer | none | none (complete) |  | pass |
| MS11 | parsing | two steps on one line joined by an arrow: read as the last step | none | none (complete) |  | pass |
| MS12 | parsing | an arrow line whose last step is a slip is still flagged | line 1 | line 1 (wrong) | move-term-sign | pass |
| MS13 | parsing | a wrong answer with a note after it is still flagged | line 2 | line 2 (wrong) |  | pass |
| MS14 | parsing | a label before a colon on a Simplify line | none | none (complete) |  | pass |
| MS15 | parsing | a note word after an expression | none | none (complete) |  | pass |
| MS16 | parsing | a bullet between a number and a letter is times | none | none (complete) |  | pass |
| MS17 | parsing | guard: an answer turned down ("extraneous") keeps its words and is not read as the answer | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| MS18 | parsing | guard: "is not the answer" keeps its words | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| MS19 | parsing | guard: a math word after the number ("squared") keeps its words | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| MS20 | parsing | guard: "x -> 6" is no arrow between two steps | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| MS21 | parsing | guard: x => 4 is still x ≥ 4 | none | none (complete) |  | pass |
| MS22 | parsing | guard: "is prime" after a factor keeps its words (a prime claim) | none | none (complete) |  | pass |
| MS23 | parsing | a note between two steps of a system | none | none (complete) |  | pass |
| MS24 | parsing | units on an inequality answer | none | none (complete) |  | pass |
| MS25 | parsing | a note after a product of letters | none | none (complete) |  | pass |
| MS26 | parsing | a slip with "is the answer" after a product of letters stays a slip | line 1 | line 1 (wrong) | inverse-operation | pass |
| MS27 | parsing | a note after a power above 3 | none | none (complete) |  | pass |
| RS1 | linear | 6 taken off the right side only (2x: the divide-one-term line has the same solution) | line 1 | line 1 (wrong) | one-side-only, divide-one-term | pass |
| RS2 | linear | 6 taken off the right side only (3x control) | line 1 | line 1 (wrong) | one-side-only | pass |
| RS3 | linear | multiplied by 4 to clear x/4 but not the 3 | line 1 | line 1 (wrong) | fraction-clearing | pass |
| RS4 | linear | multiplied by 2 to clear (1/2)x but not the 3 | line 1 | line 1 (wrong) | fraction-clearing | pass |
| RS5 | linear | run-on = signs: 3x = 18 is right, 18 = 6 is not; no solving slip named | line 1 | line 1 (wrong) |  | pass |
| RS6 | linear | run-on = signs through the whole solve (35 = x is the link that is not equal) | line 1 | line 1 (wrong) |  | pass |
| RS7 | linear | guard: a chain whose first link is not a correct step keeps its slip (3x = 20 = 6) | line 1 | line 1 (wrong) | one-side-only | pass |
| RS8 | linear | 5x and 8 added into 13x on an equation | line 1 | line 1 (wrong) | combined-unlike | pass |
| RS9 | linear | 3x, 1 and 1x added into 5x on the right side (pool-lin-combine-first-6 shape) | line 1 | line 1 (wrong) | combined-unlike | pass |
| RS10 | linear | guard: the letter dropped (2 + 4) stays dropped-variable, not combined-unlike | line 1 | line 1 (wrong) | dropped-variable | pass |
| RS11 | inequalities | compound: 1 added to every part instead of taken away | line 1 | line 1 (wrong) | move-term-sign | pass |
| RS12 | inequalities | compound: 1 taken from the middle and the right part, not the left | line 1 | line 1 (wrong) | one-side-only | pass |
| RS13 | inequalities | compound: divided by −3 with neither sign flipped (an empty set: no by-chance divided-one-term) | line 1 | line 1 (wrong) | inequality-flip, divide-one-term | pass |
| RS14 | inequalities | compound: 6 taken from the left part and the middle only, written in the other order | line 1 | line 1 (wrong) | one-side-only | pass |
| RS15 | inequalities | guard: the right compound step stays right | none | none (incomplete) |  | pass |
| RS16 | exponential | n for n − 1 in the formula of a geometric sequence | line 1 | line 1 (wrong) | n-not-n-minus-1 | pass |
| RS17 | exponential | the ratio upside down (2 for 1/2) | line 1 | line 1 (wrong) | division-reversed | pass |
| RS18 | exponential | two steps apart, the ratio 4 used with no root taken | line 1 | line 1 (wrong) | ratio-not-root | pass |
| RS19 | exponential | the value at x = 1 used as the start | line 1 | line 1 (wrong) | start-not-at-zero | pass |
| RS20 | function | 3f(x) read as a horizontal stretch | line 1 | line 1 (wrong) | shift-axis-swap | pass |
| RS21 | data | a strong association called weak | line 1 | line 1 (wrong) | association-strength | pass |
| RS22 | quadratic | (x + 4)² squared term by term on an equation | line 1 | line 1 (wrong) | missing-middle-term | pass |
| RS23 | quadratic | (x − 3)² with the middle term halved, on the right side of an equation | line 1 | line 1 (wrong) | missing-middle-term | pass |
| RS24 | expression | (x + 3)² with one middle term instead of two | line 1 | line 1 (wrong) | missing-middle-term | pass |
| RS25 | quadratic | guard: another wrong quadratic line on (x + 4)² = 25 is not called square-binomial | line 1 | line 1 (wrong) |  | pass |
| RS26 | expression | guard: a middle term that is not exactly half is not named | line 1 | line 1 (wrong) |  | pass |
| RS27 | expression | x · x written as 2x (the x's added, not multiplied) | line 1 | line 1 (wrong) | degree-changed, exponent | pass |
| RS28 | expression | x · x · x written as 3x | line 1 | line 1 (wrong) | degree-changed, exponent | pass |
| RS29 | expression | guard: 2x² written as 4x is not called an exponent slip (no x · x written) | line 1 | line 1 (wrong) | degree-changed | pass |
| RS30 | system | the answer as a point with x and y swapped | line 1 | line 1 (wrong) | coordinates-swapped | pass |
| RS31 | system | the two values given to the other letters | line 1 | line 1 (wrong) | coordinates-swapped | pass |
| RS32 | system | guard: a point that is not the answer swapped is not named | line 1 | line 1 (wrong) |  | pass |
| RS33 | quadratic | formula divided by 2 instead of 2a | line 1 | line 1 (wrong) | formula-denominator | pass |
| RS34 | quadratic | formula over 2 with b² − 4ac written out | line 1 | line 1 (wrong) | formula-denominator | pass |
| RS35 | quadratic | formula over 2 with a negative b | line 1 | line 1 (wrong) | formula-denominator | pass |
| RS36 | quadratic | guard: over 2a is fine | none | none (incomplete) |  | pass |
| RS37 | quadratic | guard: a = 1 over 2 is the formula | none | none (incomplete) |  | pass |
| L01 | linear | distribute first | none | none (complete) |  | pass |
| L02 | linear | divide first (different valid order) | none | none (complete) |  | pass |
| L03 | linear | distributed to the first term only | line 1 | line 1 (wrong) | distribute-partial | pass |
| L04 | linear | variables on both sides | none | none (complete) |  | pass |
| L05 | linear | moved -7 without changing its sign | line 2 | line 2 (wrong) | move-term-sign | pass |
| L06 | linear | negative outside parentheses, correct | none | none (complete) |  | pass |
| L06b | linear | the negative reached only the first term: the mark is the 4, not the 3 | line 1 | line 1 (wrong) | distribute-partial | pass |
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
| L29 | linear | no-solution equation, unfinished: says keep going, not "until x is by itself" | none | none (incomplete) |  | pass |
| L30 | linear | ordinary equation, unfinished: still says keep going until x is by itself | none | none (incomplete) |  | pass |
| L31 | linear | "infinite solutions" is read as all real numbers | none | none (complete) |  | pass |
| L32 | linear | "infinitely many solution" (singular) is read too | none | none (complete) |  | pass |
| L33 | linear | no solution: 6 = 4 does not follow from 2x + 6 = 2x + 5 (6 = 5 does) | line 2 | line 2 (wrong) |  | pass |
| L34 | linear | no solution: distributed to the first term only, then 1 = 5 | line 1 | line 1 (wrong) | distribute-partial | pass |
| L35 | linear | no solution: moved the 6 without changing its sign (0 = 11) | line 2 | line 2 (wrong) | move-term-sign | pass |
| L36 | linear | no solution: 12 = 4 does not follow from 3x + 12 = 3x + 3 | line 3 | line 3 (wrong) |  | pass |
| L37 | linear | no solution: 12 = 10 straight from 2x + 6 = 2x + 5 (doubled and cancelled in one hidden step) is flagged | line 2 | line 2 (wrong) |  | pass |
| L38 | linear | no solution: a line with x whose gap changes (x^2 + 1 = 0) does not follow either | line 2 | line 2 (wrong) |  | pass |
| L39 | linear | no solution: subtract 2x from both sides (6 = 5) | none | none (complete) |  | pass |
| L40 | linear | no solution: 0 = 1 (1 = 0 with the sides swapped) | none | none (complete) |  | pass |
| L41 | linear | no solution: everything moved to the left (1 = 0) | none | none (complete) |  | pass |
| L42 | linear | no solution: divided by the x coefficient and cancelled in one step (3 = 2.5) | none | none (complete) |  | pass |
| L43 | linear | no solution: divided by 3 and cancelled in one step (7/3 = 2/3) | none | none (complete) |  | pass |
| L44 | linear | no solution: 3 = 6, then divided by 3 (1 = 2) | none | none (complete) |  | pass |
| L45 | linear | no solution: divided out the common factor 2 and cancelled (3 = 2) | none | none (complete) |  | pass |
| L46 | linear | no solution: divided by 2 while x still shows, then cancelled | none | none (complete) |  | pass |
| L47 | linear | identity: 6 = 6 and 0 = 0 are both fine | none | none (complete) |  | pass |
| L48 | linear | excluded value: "all real numbers" forgets that x = 2 makes the bottom 0 | line 4 | line 4 (wrong) | extra-solution | pass |
| L49 | linear | excluded value: "all real numbers except 2" is finished; the answer text is x < 2 or x > 2 | none | none (complete) |  | pass |
| L50 | linear | excluded value: the answer written x ≠ 2 is finished | none | none (complete) |  | pass |
| L51 | linear | excluded value: stopping at the true number line 2 = 2 is not finished | none | none (incomplete) |  | pass |
| L52 | linear | excluded value: cancelling x − 2 is fine, but x = 2 as the answer makes the bottom 0 | line 2 | line 2 (wrong) | extra-solution | pass |
| L53 | linear | excluded value: x = 2, then no solution, is finished | none | none (complete) |  | pass |
| L54 | linear | excluded value: x ≠ 2 written first as a note is a side line | none | none (complete) |  | pass |
| L55 | linear | excluded value 0 (x/x = 1): "every number" is not the answer | line 2 | line 2 (wrong) | extra-solution | pass |
| L56 | linear | excluded value 0 (x/x = 1): 1 = 1, then "all real numbers except 0", is finished | none | none (complete) |  | pass |
| L57 | linear | excluded value 0 ((2x)/x = 2): x ≠ 0 is finished | none | none (complete) |  | pass |
| L58 | linear | excluded value 0 ((2x)/x = 2): "all real numbers" is not the answer | line 2 | line 2 (wrong) | extra-solution | pass |
| L59 | linear | excluded value −3: "all real numbers" is not the answer | line 2 | line 2 (wrong) | extra-solution | pass |
| L60 | linear | excluded value −3: x ≠ −3 is finished | none | none (complete) |  | pass |
| L61 | linear | a bottom that is never 0 (x² + 1): every number still works | none | none (complete) |  | pass |
| L62 | linear | excluded value: "every number except 2" is read | none | none (complete) |  | pass |
| L63 | linear | excluded value: "all real numbers but 2" is read | none | none (complete) |  | pass |
| L64 | linear | excluded value: "x can be any number except 2" is read | none | none (complete) |  | pass |
| L65 | linear | excluded value: "all real numbers, x != 2" is read | none | none (complete) |  | pass |
| L66 | linear | excluded values ±2: "all real numbers except ±2" is read | none | none (complete) |  | pass |
| L67 | linear | excluded values ±2: x ≠ ±2 means x ≠ 2 and x ≠ −2 | none | none (complete) |  | pass |
| L68 | linear | excluded value: excluding only one of ±2 is not the answer | line 2 | line 2 (wrong) | extra-solution | pass |
| L69 | linear | excluded value: a check line that divides by 0 is not a finished answer | none | none (incomplete) |  | pass |
| L70 | linear | excluded value: multiplying by x − 2 is fine, but x = 2 in the answer is not | line 2 | line 2 (wrong) | extra-solution | pass |
| L71 | linear | excluded value: cancelling x − 2 and solving is finished | none | none (complete) |  | pass |
| L72 | linear | guard: no solution: clearing the denominator of 1/x = 0 gives 1 = 0 (kept as on main after the gap rule) | none | none (complete) |  | pass |
| L73 | linear | no solution: 2 = 0 does not follow from 1/x = 0 | line 1 | line 1 (wrong) |  | pass |
| L74 | linear | excluded value with the letter t: "all real numbers except 2" uses t | none | none (complete) |  | pass |
| L75 | linear | ≠ is read in any answer line: x ≠ 3 for 2x = 6 does not follow (no changed-symbol tag) | line 1 | line 1 (wrong) |  | pass |
| L76 | linear | ≠ in a chain is still not read | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| L77 | linear | no solution: 6 ≠ 5 is a true side line | none | none (complete) |  | pass |
| L78 | linear | excluded value: multiplying both sides by x − 3 gives x = 3, which is then rejected | none | none (complete) |  | pass |
| L79 | linear | excluded value: x = 3 as the answer of x/(x − 3) = 3/(x − 3) | line 1 | line 1 (wrong) | extra-solution | pass |
| L80 | linear | special answers mixed up: bare "no solution" for an identity is a mix-up, not a distributing slip | line 1 | line 1 (wrong) | special-mixup | pass |
| L81 | linear | special answers mixed up: "no solution" after the true line 6 = 6 | line 3 | line 3 (wrong) | special-mixup | pass |
| L82 | linear | special answers mixed up: bare "all real numbers" for a no-solution equation | line 1 | line 1 (wrong) | special-mixup | pass |
| L83 | linear | special answers mixed up: "infinitely many solutions" after the false line 6 = 5 | line 3 | line 3 (wrong) | special-mixup | pass |
| L84 | linear | special answers mixed up: "no solution" for 5x + 3 − 2x = 3x + 3 (no divide-one-term) | line 1 | line 1 (wrong) | special-mixup | pass |
| L85 | linear | special answers mixed up: "no solution" for 3x + 7 = 7 + 3x (no move-term-sign) | line 1 | line 1 (wrong) | special-mixup | pass |
| L86 | linear | special answers mixed up: "no solution" for 2x = 2x | line 1 | line 1 (wrong) | special-mixup | pass |
| L87 | linear | special answers mixed up: "no solution" for 6x/2 = 3x | line 1 | line 1 (wrong) | special-mixup | pass |
| L88 | linear | special answers mixed up: "infinitely many solutions" for 4(x + 3) − x = 3x + 3 (no distribute-partial) | line 1 | line 1 (wrong) | special-mixup | pass |
| L89 | linear | special answers mixed up: "all real numbers" for (x² − 4)/(x − 2) = x + 3 (x = 2 makes the bottom 0) | line 3 | line 3 (wrong) | special-mixup | pass |
| L90 | linear | guard: "no solution" for x/x = 1 is not a mix-up (the answer is every number except 0) | line 2 | line 2 (wrong) |  | pass |
| L91 | linear | guard: x = 0 as the only line for an identity keeps its old tags (no special-mixup) | line 1 | line 1 (wrong) | variable-canceled-to-zero, move-term-sign, one-side-only, extra-solution | pass |
| L92 | linear | guard: "no solution" for an equation with one solution is not a mix-up | line 2 | line 2 (wrong) | one-side-only | pass |
| I01 | inequality | basic | none | none (complete) |  | pass |
| I02 | inequality | changed > to >= | line 2 | line 2 (wrong) | endpoint | pass |
| I03 | inequality | divided by a negative and flipped | none | none (complete) |  | pass |
| I04 | inequality | forgot to flip | line 2 | line 2 (wrong) | inequality-flip | pass |
| I05 | inequality | variables on both sides | none | none (complete) |  | pass |
| I06 | inequality | forgot to flip (both sides negative) | line 2 | line 2 (wrong) | inequality-flip | pass |
| I07 | inequality | distribute then flip | none | none (complete) |  | pass |
| I08 | inequality | kept x on the right | none | none (complete) |  | pass |
| I09 | inequality | compound inequality | none | none (complete) |  | pass |
| I10 | inequality | compound: divided only the middle | line 2 | line 2 (wrong) | divide-one-term | pass |
| I11 | inequality | compound written with "and" | none | none (complete) |  | pass |
| I12 | inequality | typed <= and >= | none | none (complete) |  | pass |
| I13 | inequality | excluded value in an inequality: x > −2 forgets that x = 2 makes the bottom 0 | line 2 | line 2 (wrong) | extra-solution | pass |
| I14 | inequality | excluded value in an inequality: leaving out x = 2 is finished | none | none (complete) |  | pass |
| I15 | inequality | x in a denominator: 1/x > 2 means 0 < x < 1/2 | none | none (complete) |  | pass |
| I16 | inequality | special answers mixed up: always-true inequality called "no solution" (no inequality-flip) | line 2 | line 2 (wrong) | special-mixup | pass |
| I17 | inequality | special answers mixed up: never-true inequality called "all real numbers" | line 1 | line 1 (wrong) | special-mixup | pass |
| I18 | inequality | special answers mixed up: "no solution" after the true line −3 ≤ 2 | line 3 | line 3 (wrong) | special-mixup | pass |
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
| E19 | expression | dividing monomials: the lone x treated as having no exponent | line 1 | line 1 (wrong) | degree-changed, exponent | pass |
| E20 | expression | dividing monomials, right answer | none | none (complete) |  | pass |
| E21 | expression | a typed superscript 5 (x⁵) is read as a power | none | none (complete) |  | pass |
| E22 | expression | a superscript with a minus inside (x⁴⁻¹) is one exponent, 4 − 1 | none | none (complete) |  | pass |
| E23 | expression | a superscript with a plus inside (x²⁺³) is one exponent, 2 + 3 | none | none (complete) |  | pass |
| Q01 | quadratic | factor and zero product | none | none (complete) |  | pass |
| Q02 | quadratic | factor signs switched | line 1 | line 1 (wrong) | factoring, sign | pass |
| Q03 | quadratic | two positive roots | none | none (complete) |  | pass |
| Q04 | quadratic | square root of both sides with ± | none | none (complete) |  | pass |
| Q05 | quadratic | kept only the positive root | line 2 | line 2 (wrong) | forgot-plus-minus, lost-solution | pass |
| Q06 | quadratic | leading coefficient 2 | none | none (complete) |  | pass |
| Q07 | quadratic | forgot to divide by 2 | line 3 | line 3 (wrong) | forgot-coefficient | pass |
| Q08 | quadratic | divided both sides by x | line 1 | line 1 (wrong) | lost-solution | pass |
| Q09 | quadratic | factor out x (written x(x - 6)) | none | none (complete) |  | pass |
| Q10 | quadratic | roots written with a comma | none | none (complete) |  | pass |
| Q11 | quadratic | zero product with the signs flipped | line 1 | line 1 (wrong) | sign | pass |
| Q12 | quadratic | typed x² | none | none (complete) |  | pass |
| Q13 | quadratic | ± with a fraction is finished (x = ±3/2) | none | none (complete) |  | pass |
| Q14 | quadratic | ± with an unreduced fraction keeps going (x = ±6/4) | none | none (incomplete) |  | pass |
| Q15 | quadratic | "no real roots" is read as no solution | none | none (complete) |  | pass |
| Q16 | quadratic | "no real roots" when there are two roots is still wrong | line 1 | line 1 (wrong) | move-term-sign, one-side-only | pass |
| Q17 | quadratic | no real solution: false arithmetic on the side (9 - 40 = 31) is not a finished answer | line 1 | line 1 (wrong) |  | pass |
| Q18 | quadratic | no real solution: a false number line after x^2 = -4 | line 2 | line 2 (wrong) |  | pass |
| Q19 | quadratic | no real solution: true discriminant work on the side, then the answer | none | none (complete) |  | pass |
| Q20 | quadratic | no real solution: a line with square roots of negative numbers is not called false | none | none (complete) |  | pass |
| Q21 | quadratic | no real solution: √(-4) = √(-4) after x^2 = -4 is not called false | none | none (complete) |  | pass |
| Q22 | quadratic | no real solution: x = ±√(−4) after x^2 = −4 asks what the negative under the root means | none | none (incomplete) |  | pass |
| Q23 | quadratic | no real solution: x = ±√(−4) as the only line gets the same question | none | none (incomplete) |  | pass |
| Q24 | quadratic | no real solution: x = sqrt(-4) without the ± gets the same question | none | none (incomplete) |  | pass |
| Q25 | quadratic | no real solution: x = ±√(−4), then "no real solution" finishes it | none | none (complete) |  | pass |
| Q26 | quadratic | dropped the negative under the root (±√(−4) became ±2): sign slip, not the b² − 4ac slip | line 3 | line 3 (wrong) | dropped-negative, extra-solution | pass |
| Q27 | quadratic | no real solution: the wrong number under the root (√(−5) for √(−4)) is caught, though neither is a real number | line 2 | line 2 (wrong) |  | pass |
| Q28 | quadratic | no real solution: √(-4) = √(-4) as the last line is true but not a finished answer | none | none (incomplete) |  | pass |
| Q29 | quadratic | x^2 = −9: ±√(−9) became ±3 (dropped the negative): sign slip | line 2 | line 2 (wrong) | dropped-negative, extra-solution | pass |
| Q30 | quadratic | guard: abs(x) = −2 is not a quadratic, so x = sqrt(−2) does not get the square-root question | none | none (incomplete) |  | pass |
| Q31 | quadratic | guard: x⁴ + 4 = 0 is not a quadratic, so x² = sqrt(−4) does not get the square-root question | none | none (incomplete) |  | pass |
| Q32 | quadratic | guard: "no solution" for x² − 9 = 0 keeps move-term-sign (the x terms do not cancel, so no special-mixup) | line 1 | line 1 (wrong) | move-term-sign, one-side-only | pass |
| P01 | parsing | "Solve for x:" prefix | none | none (complete) |  | pass |
| P02 | parsing | "Simplify:" prefix | none | none (complete) |  | pass |
| P03 | parsing | "for x" at the end | none | none (complete) |  | pass |
| P04 | parsing | 2/3x read as (2/3)x | none | none (complete) |  | pass |
| P05 | parsing | line uses a different letter | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| P06 | parsing | missing right side | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P07 | parsing | x2 instead of x^2 | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P08 | parsing | blank lines are skipped | none | none (complete) |  | pass |
| P09 | parsing | √−4 with no parentheses is read as √(−4) | none | none (incomplete) |  | pass |
| S01 | system | substitution, all correct | none | none (complete) |  | pass |
| S02 | system | elimination by adding, all correct | none | none (complete) |  | pass |
| S03 | system | multiply one equation first, then eliminate | none | none (complete) |  | pass |
| S04 | system | put the expression back into the same equation | line 1 | line 1 (wrong) | substituted-same-equation | pass |
| S05 | system | added equations without lining up like terms | line 1 | line 1 (wrong) | misaligned-terms | pass |
| S06 | system | lined up like terms, all correct | none | none (complete) |  | pass |
| S07 | system | answer written as an ordered pair | none | none (complete) |  | pass |
| S08 | system | both values on one line | none | none (complete) |  | pass |
| S09 | system | found x but not y yet | none | none (incomplete) |  | pass |
| S10 | system | slip finding y at the end | line 5 | line 5 (wrong) | one-side-only | pass |
| S11 | system | moved a number without changing its sign after substituting | line 5 | line 5 (wrong) | move-term-sign | pass |
| S12 | system | no solution: letters drop out, false statement | none | none (complete) |  | pass |
| S13 | system | no-solution system called infinitely many | line 3 | line 3 (wrong) | special-mixup | pass |
| S14 | system | same line twice: infinitely many solutions | none | none (complete) |  | pass |
| S15 | system | claims no solution when there is one | line 1 | line 1 (wrong) |  | pass |
| S16 | system | stopped at the false statement | none | none (incomplete) |  | pass |
| S17 | system | other letters (a and b) | none | none (complete) |  | pass |
| S18 | system | a check line after the answer | none | none (complete) |  | pass |
| S19 | system | an inequality line in a system | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| S20 | system | a value not simplified yet | none | none (incomplete) |  | pass |
| S21 | system | "infinite solutions" for a system with the same line twice | none | none (complete) |  | pass |
| S22 | system | no solution: 4 = 9 does not follow from 6x - 6x + 4 = 8 | line 3 | line 3 (wrong) |  | pass |
| S23 | system | no solution: parallel lines, -2 = 7 instead of -2 = 5 | line 2 | line 2 (wrong) |  | pass |
| S24 | system | no solution by elimination: 0 = 5 instead of 0 = 4 | line 2 | line 2 (wrong) |  | pass |
| S25 | system | no solution: sign slip distributing -2 after substituting | line 2 | line 2 (wrong) | distribute-negative, one-side-only | pass |
| S26 | system | no solution by elimination, then halved (6 = 10, 3 = 5) | none | none (complete) |  | pass |
| S27 | system | no solution by elimination, subtracted the other way (0 = -4) | none | none (complete) |  | pass |
| S28 | system | no solution: 4 = 8, then divided by 4 (1 = 2) | none | none (complete) |  | pass |
| S29 | system | no solution: substituted and divided by the x coefficient in one step (3 = 2.5) | none | none (complete) |  | pass |
| R01 | quadratic | quadratic formula, irrational answers | none | none (complete) |  | pass |
| R02 | quadratic | typed with √ and a unicode minus | none | none (complete) |  | pass |
| R03 | quadratic | forgot the ± in the formula | line 1 | line 1 (wrong) | forgot-plus-minus, lost-solution | pass |
| R04 | quadratic | wrote -b² (−3²) instead of b² | line 1 | line 1 (wrong) | negative-square | pass |
| R05 | quadratic | divided only the square root by 2a | line 1 | line 1 (wrong) | formula-partial-division | pass |
| R06 | quadratic | divided only -b by 2a | line 1 | line 1 (wrong) | formula-partial-division | pass |
| R07 | quadratic | divided only -b when simplifying | line 3 | line 3 (wrong) | formula-partial-division | pass |
| R08 | quadratic | used b instead of -b | line 1 | line 1 (wrong) | formula-denominator, neg-b-dropped, move-term-sign, sign | pass |
| R09 | quadratic | sign slip on 4ac | line 1 | line 1 (wrong) | discriminant-sign, move-term-sign | pass |
| R10 | quadratic | radical not simplified yet (√32) | none | none (incomplete) |  | pass |
| R11 | quadratic | fraction not reduced yet | none | none (incomplete) |  | pass |
| R12 | quadratic | simplified radical is finished | none | none (complete) |  | pass |
| R13 | quadratic | completing the square, irrational answers | none | none (complete) |  | pass |
| R14 | quadratic | completing the square: added 4 to one side only | line 2 | line 2 (wrong) | complete-square-unbalanced | pass |
| R15 | quadratic | completing the square: forgot ± at the square root | line 4 | line 4 (wrong) | forgot-plus-minus, lost-solution | pass |
| R16 | quadratic | ±√8 is not simplified; ±2√2 is | none | none (complete) |  | pass |
| R17 | quadratic | stopped at ±√8 | none | none (incomplete) |  | pass |
| R18 | quadratic | a ≠ 1, answer reduced to (1 ± √7)/3 | none | none (complete) |  | pass |
| R19 | quadratic | rational roots: divided only the 7 by 2 | line 3 | line 3 (wrong) | formula-partial-division | pass |
| R20 | quadratic | no real solution: false arithmetic right after the formula line | line 2 | line 2 (wrong) |  | pass |
| R21 | quadratic | quadratic formula with a negative discriminant asks about the negative under the root | none | none (incomplete) |  | pass |
| R22 | quadratic | formula written out with a negative discriminant, then √(−31): same question | none | none (incomplete) |  | pass |
| R23 | quadratic | √(9 − 40) = √(−31) as the only line is true but not a finished answer | none | none (incomplete) |  | pass |
| R24 | quadratic | a false line with square roots of negative numbers after the formula line is caught | line 2 | line 2 (wrong) |  | pass |
| R25 | quadratic | formula with b instead of −b and a negative discriminant | line 1 | line 1 (wrong) | neg-b-dropped | pass |
| R26 | quadratic | formula: √(−31) became √31 (dropped the negative) | line 2 | line 2 (wrong) | dropped-negative, extra-solution | pass |
| R27 | quadratic | completing the square to (x + 1)² = −4, then x + 1 = ±√(−4): same question | none | none (incomplete) |  | pass |
| R28 | quadratic | completing the square to x = −1 ± √(−4), then "no real solution" finishes it | none | none (complete) |  | pass |
| R29 | quadratic | completing the square: x + 1 = ±√(−4) became x + 1 = ±2 (dropped the negative) | line 5 | line 5 (wrong) | dropped-negative, extra-solution | pass |
| R30 | quadratic | negative discriminant: (2 ± √(−8))/2, (2 ± 2√(−2))/2 and 1 ± √(−2) are all correct steps | none | none (incomplete) |  | pass |
| R31 | quadratic | formula with −b² for b² (−9 for (−3)²) and a negative discriminant | line 1 | line 1 (wrong) | negative-square | pass |
| W01 | word | equation from the story, then solved | none | none (complete) |  | pass |
| W02 | word | equation written in another order still matches | none | none (complete) |  | pass |
| W03 | word | starting amount and rate swapped | line 1 | line 1 (wrong) | rate-start-swap | pass |
| W04 | word | answer only, no equation | none | none (need-equation) |  | pass |
| W05 | word | arithmetic on the side, then just the number | none | none (need-equation) |  | pass |
| W06 | word | drains: added instead of subtracted | line 1 | line 1 (wrong) | setup-wrong-operation, move-term-sign, sign | pass |
| W07 | word | "at least" written as ≤ | line 1 | line 1 (wrong) | inequality-words, inequality-flip | pass |
| W08 | word | "at most" story solved | none | none (complete) |  | pass |
| W09 | word | doubling added instead of multiplied | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| W10 | word | doubling story solved | none | none (complete) |  | pass |
| W11 | word | used the rate 0.1 instead of the factor 1.1 | line 1 | line 1 (wrong) | growth-factor-rate | pass |
| W12 | word | two plans: fee and monthly cost swapped | line 1 | line 1 (wrong) | rate-start-swap | pass |
| W13 | word | right equation, then a solving slip (usual checking continues) | line 2 | line 2 (wrong) | distribute-partial | pass |
| W14 | word | used a different letter than the story | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| W15 | word | started from a correct first step | none | none (complete) |  | pass |
| X01 | spanish | "Resuelve" (solve) | none | none (complete) |  | pass |
| X02 | spanish | "Simplifica" (simplify) with a distribution slip | line 1 | line 1 (wrong) | distribute-partial | pass |
| X03 | spanish | "Factoriza" (factor) | none | none (complete) |  | pass |
| X04 | spanish | "Resuelve el sistema" with a comma between the equations | none | none (complete) |  | pass |
| X05 | spanish | "Resuelve la ecuación" and "para x" at the end | none | none (complete) |  | pass |
| X06 | spanish | a method named in Spanish: "completando el cuadrado" | none | none (complete) |  | pass |
| X07 | spanish | a method named in Spanish: "usando la fórmula cuadrática" | none | none (complete) |  | pass |
| X08 | spanish | "infinitas soluciones" (infinitely many solutions) | none | none (complete) |  | pass |
| X09 | spanish | "no hay solución" (no solution) | none | none (complete) |  | pass |
| X10 | spanish | "no hay solución real" (no real solution) | none | none (complete) |  | pass |
| X11 | spanish | "sin solución" for a system with no solution | none | none (complete) |  | pass |
| X12 | spanish | "todos los números reales" (all real numbers) | none | none (complete) |  | pass |
| X13 | spanish | "soluciones infinitas" for a system with the same line twice | none | none (complete) |  | pass |
| X14 | spanish | "conjunto vacío" (empty set), typed without the accent | none | none (complete) |  | pass |
| X15 | spanish | "todos los reales" (all reals) | none | none (complete) |  | pass |
| X16 | spanish | "no tiene solución" when there is one is still wrong | line 1 | line 1 (wrong) |  | pass |
| X17 | spanish | "ninguna solución" (no solution) | none | none (complete) |  | pass |
| X18 | spanish | "sin solución" for an identity is the special-answer mix-up | line 2 | line 2 (wrong) | special-mixup | pass |
| L93 | linear | no solution: 0.4x + 2 = 0.4x + 1 times 10 gives 20 = 10 | none | none (complete) |  | pass |
| L94 | linear | no solution: times 10 to clear the decimals, x terms cancelled in the same step (30 = −6) | none | none (complete) |  | pass |
| L95 | linear | no solution: times 100 to clear two decimal places (12 = 50) | none | none (complete) |  | pass |
| L96 | linear | no solution: times 4·6 = 24, the product of the denominators (4 = 8) | none | none (complete) |  | pass |
| L97 | linear | no solution: 1.2 = 2.4, then times 10 (12 = 24) | none | none (complete) |  | pass |
| L98 | linear | guard: x/2 + 3 = x/2 + 1 times 10 (30 = 10) is still flagged: 10 is not a factor the line shows | line 1 | line 1 (wrong) |  | pass |
| L99 | linear | no solution with abs: divided by 2 while abs(x) still shows, then 3 = 2 | none | none (complete) |  | pass |
| L100 | linear | no solution with abs: divided out the common factor 2 and cancelled (3 = 2) | none | none (complete) |  | pass |
| L101 | linear | no solution with sqrt: divided by 3 while sqrt(x) still shows | none | none (complete) |  | pass |
| L102 | linear | no solution with 1/x: divided by 2 while 1/x still shows | none | none (complete) |  | pass |
| L103 | linear | guard: no solution with abs: 6 = 5 does not follow from 2abs(x) + 6 = 2abs(x) + 4 | line 1 | line 1 (wrong) |  | pass |
| L104 | linear | excluded value: "all real numbers except 2" for (x² − 4)/(x − 2) = 4 is a wrong answer, not a side note | line 2 | line 2 (wrong) |  | pass |
| L105 | linear | excluded value: "all real numbers except 2" as the only line is a wrong answer | line 1 | line 1 (wrong) |  | pass |
| L106 | linear | no solution: 2 + x − x = 0 does not follow from 1/x = 0 (1 + x − x = 0 does) | line 1 | line 1 (wrong) |  | pass |
| L107 | linear | no solution: (x + 2)/x = 1 cleared to x + 2 = x + 5 (should be x + 2 = x) | line 1 | line 1 (wrong) |  | pass |
| L108 | linear | no solution: cleared x + 1 but −3(x + 1) became −3x + 3 | line 1 | line 1 (wrong) |  | pass |
| L109 | linear | guard: no solution: clearing by 2x (2x + 4 = 2x), then 4 = 0, is fine | none | none (complete) |  | pass |
| L110 | linear | no solution: moved −4 without changing its sign; 0 = 8 is half of 0 = 16 only by chance | line 2 | line 2 (wrong) | move-term-sign | pass |
| L111 | linear | no solution: 2 = 1 from 6x + 9 = 6x + 3 (dividing by 3 gives 3 = 1) | line 2 | line 2 (wrong) |  | pass |
| L112 | linear | guard: no solution: divided by the common factor 3 and cancelled (3 = 1) | none | none (complete) |  | pass |
| L113 | linear | moved 3x with the wrong sign (6x = −5): keeps move-term-sign | line 1 | line 1 (wrong) | move-term-sign, extra-solution | pass |
| L114 | linear | x = 0 for 4x = 4x + 4: keeps inverse-operation | line 1 | line 1 (wrong) | inverse-operation, extra-solution | pass |
| L115 | linear | abs(x) = −2: a number line with no solution is left as on main (not a quadratic) | none | none (complete) |  | pass |
| L116 | linear | sqrt(x) + 5 = 2: 3 = −3 is left as on main (not a quadratic) | none | none (complete) |  | pass |
| L117 | linear | no solution: dropped x/4 and doubled the numbers that are left (1 = 3) | none | none (complete) |  | pass |
| L118 | linear | no solution: dropped x/3 and multiplied the numbers by 4 (2 = 1) | none | none (complete) |  | pass |
| L119 | linear | guard: no solution: 3 = 2 from 3x + 6 = 3x + 4 (2 is not a common factor of 3, 6 and 4) | line 1 | line 1 (wrong) |  | pass |
| L120 | linear | 6 = 4 for 2x + 6 = 2x + 5: its solutions (no solution) are not sent as a fact | line 1 | line 1 (wrong) |  | pass |
| L121 | linear | excluded value: x − 2 ≠ 0 written first is a side note | none | none (complete) |  | pass |
| L122 | linear | excluded value: x + 1 ≠ 0 written first is a side note | none | none (complete) |  | pass |
| L123 | linear | guard: x − 3 ≠ 0 is not a restriction of x/(x − 2) = 3 | line 1 | line 1 (wrong) |  | pass |
| L124 | linear | excluded value: checked x = 2 (0/0), then x = 3: finished | none | none (complete) |  | pass |
| L125 | linear | excluded value: stopping right after the 0/0 check is not finished | none | none (incomplete) |  | pass |
| L126 | linear | excluded value 0: the wrong line shows its own solutions, not the answer | line 3 | line 3 (wrong) | extra-solution | pass |
| I19 | inequality | 1/(x − 2) > 0 or x <= 2: x = 2 is a solution, so "all real numbers" is right | none | none (complete) |  | pass |
| I20 | inequality | 1/(x − 2) > 0 or x <= 2: leaving out x = 2 is not the answer | line 1 | line 1 (wrong) | endpoint | pass |
| Q33 | quadratic | x⁴ + 4 = 0: 0 = −4 is left as on main (not a quadratic) | none | none (complete) |  | pass |
| Q34 | quadratic | x² = −4, then x < √(−4): an inequality can not hold at the complex roots, so it is a wrong step | line 2 | line 2 (wrong) |  | pass |
| Q35 | quadratic | x² = −4 straight to x = ±2 (dropped the negative without writing the root): sign slip | line 2 | line 2 (wrong) | dropped-negative, extra-solution | pass |
| Q36 | quadratic | x² = −4 straight to x = ±√4: sign slip, not the b² − 4ac slip | line 2 | line 2 (wrong) | dropped-negative, extra-solution | pass |
| Q37 | quadratic | (x + 1)² = −4 straight to x + 1 = ±2: sign slip | line 1 | line 1 (wrong) | dropped-negative, extra-solution | pass |
| Q38 | quadratic | 2x² = −8 straight to x² = 4: sign slip | line 2 | line 2 (wrong) | dropped-negative, extra-solution | pass |
| Q39 | quadratic | guard: x² = −4, then x = 2 (one value, sign kept away) stays an extra solution | line 2 | line 2 (wrong) | extra-solution | pass |
| Q40 | quadratic | guard: x² = 4, then x = ±2 is right (no negative to drop) | none | none (complete) |  | pass |
| Q41 | quadratic | guard: the factors of (x − 2)(x − 3) = 0 solved with the wrong sign keep the zero-product hint | line 1 | line 1 (wrong) | sign | pass |
| E24 | expression | "all real numbers except 2" next to an expression is not read (as on main) | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| E25 | expression | prime: x² + 49 answered "prime" is finished; the teacher view shows "prime" | none | none (complete) |  | pass |
| E26 | expression | prime: the expression in front, "x² + 36 can’t be factored" | none | none (complete) |  | pass |
| E27 | expression | prime: a trinomial with no whole-number factors, "it is prime" | none | none (complete) |  | pass |
| E28 | expression | prime: a ≠ 1 with no whole-number factors, "does not factor" | none | none (complete) |  | pass |
| E29 | expression | prime: real roots that aren’t rational, "It’s prime." | none | none (complete) |  | pass |
| E30 | expression | prime: "cannot be factored" | none | none (complete) |  | pass |
| E31 | expression | prime: "doesn't factor" | none | none (complete) |  | pass |
| E32 | expression | prime: "not factorable" | none | none (complete) |  | pass |
| E33 | expression | prime: x² − 2 is prime over the integers | none | none (complete) |  | pass |
| E34 | expression | guard: x² − 2 factored over the reals, (x + √2)(x − √2), is still accepted | none | none (complete) |  | pass |
| E35 | expression | prime: "prime" for a difference of squares is the called-prime slip | line 1 | line 1 (wrong) | called-prime | pass |
| E36 | expression | prime: "prime" for a trinomial that factors | line 1 | line 1 (wrong) | called-prime | pass |
| E37 | expression | prime: "prime" when a common factor comes out (2x² + 4 = 2(x² + 2)) | line 1 | line 1 (wrong) | called-prime | pass |
| E38 | expression | prime: 2(x² + 4), then "prime" is a side note about x² + 4; the product is the answer | none | none (complete) |  | pass |
| E39 | expression | prime: 2(x² + 4), then "x² + 4 is prime" as a side note | none | none (complete) |  | pass |
| E40 | expression | prime: 2(x² − 4), then "prime" for a part that still factors | line 2 | line 2 (wrong) | called-prime | pass |
| E41 | expression | prime: x(x² + 4), then "prime": a single-letter factor is left out | none | none (complete) |  | pass |
| E42 | expression | prime: −x² − 4 is prime (−1 is not counted as a common factor) | none | none (complete) |  | pass |
| E43 | expression | prime: restating x² + 49, then "prime" | none | none (complete) |  | pass |
| E44 | expression | prime: degree 4 with no rational root, the engine can’t tell: "I can’t check this kind of line yet." | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| E45 | expression | prime: a decimal coefficient, the engine can’t tell | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| E46 | expression | prime: an expression in front that is neither the problem nor a factor is a wrong line | line 1 | line 1 (wrong) |  | pass |
| E47 | expression | guard: "not prime" is not read as the answer | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| E48 | expression | guard: "it’s not prime" is not read as the answer | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| E49 | expression | guard: "none" is not read as "prime" (an equation word: changed-type, as on main) | line 1 | line 1 (wrong) | changed-type | pass |
| E50 | expression | guard: restating a prime problem still says keep going (no giveaway) | none | none (incomplete) |  | pass |
| E51 | expression | guard: made-up factors for x² + 49 keep the factoring hint | line 1 | line 1 (wrong) | sign | pass |
| E52 | expression | guard: a trinomial that factors keeps its factored answer text | none | none (complete) |  | pass |
| E53 | expression | prime: −(x² + 4), then "x² + 4 is prime" (the problem with its sign changed) is the answer | none | none (complete) |  | pass |
| E54 | expression | prime: −(x² + 4x + 5), then "x² + 4x + 5 is prime" | none | none (complete) |  | pass |
| E55 | expression | prime: −(x² − 4), then "x² − 4 is prime" is the called-prime slip (x² − 4 factors) | line 2 | line 2 (wrong) | called-prime | pass |
| E56 | expression | prime: "2(x² + 4) is prime" on one line: the product is the answer and x² + 4 is prime | none | none (complete) |  | pass |
| E57 | expression | prime: the product again with "is prime" after it (its factors can’t be factored) | none | none (complete) |  | pass |
| E58 | expression | prime: "x(x² + 4) is prime" on one line | none | none (complete) |  | pass |
| E59 | expression | guard: "2(x² − 4) is prime" is the called-prime slip (x² − 4 still factors) | line 1 | line 1 (wrong) | called-prime | pass |
| E60 | expression | minus dropped: the group added instead of subtracted; the facts name the group as written | line 1 | line 1 (wrong) | minus-dropped | pass |
| E61 | expression | minus dropped, then combined in the same line | line 1 | line 1 (wrong) | minus-dropped | pass |
| E62 | expression | minus dropped in front of a number times a group (a − k(b + c) as a + k(b + c)) | line 1 | line 1 (wrong) | minus-dropped | pass |
| E63 | expression | minus dropped in front of a lone group (−(b + c) as b + c) | line 1 | line 1 (wrong) | minus-dropped | pass |
| E64 | expression | a − k(b + c) as a − kb + c: the number reached the first term only | line 1 | line 1 (wrong) | distribute-partial | pass |
| E65 | expression | every term but the last multiplied | line 1 | line 1 (wrong) | distribute-partial | pass |
| E66 | expression | minus reached the first term only: the facts hold the group's ids and written text, not the opened terms | line 1 | line 1 (wrong) | distribute-negative | pass |
| E67 | expression | three groups, the last one mis-flipped: the facts point at that group | line 1 | line 1 (wrong) | distribute-negative | pass |
| E68 | expression | one term's sign flipped while combining one kind (−4x − 2x as −2x) | line 1 | line 1 (wrong) | combine-sign | pass |
| E69 | expression | sizes added while combining (3x − 2x as 5x) | line 1 | line 1 (wrong) | combine-added | pass |
| E70 | expression | sizes added: 3x − x as 4x | line 1 | line 1 (wrong) | combine-added | pass |
| E71 | expression | the total with the other sign: combine-sign beside sign, same mistake | line 1 | line 1 (wrong) | combine-sign, sign | pass |
| E72 | expression | x + x as 2x²: the exponent changed when adding like terms | line 1 | line 1 (wrong) | like-terms-exponent, degree-changed, exponent | pass |
| E73 | expression | x² + x² as x⁴ | line 1 | line 1 (wrong) | like-terms-exponent, degree-changed | pass |
| E74 | expression | 3x + 2x as 5x²: like-terms-exponent wins over the exponent shape | line 1 | line 1 (wrong) | like-terms-exponent, degree-changed, exponent | pass |
| E75 | expression | expr-15 sample: x merged into x² (a power the line already had): combined-unlike with the kinds named, not like-terms-exponent | line 2 | line 2 (wrong) | combined-unlike | pass |
| E76 | expression | number merged into x: the facts name the two kinds by their written ids | line 2 | line 2 (wrong) | combined-unlike | pass |
| E77 | expression | x² + x as x³: every kind merged into one new power | line 1 | line 1 (wrong) | combined-unlike, degree-changed | pass |
| E78 | expression | guard: an arithmetic slip on the coefficient gets no like-terms clue and no picture fact | line 1 | line 1 (wrong) |  | pass |
| E79 | expression | guard: 2x + 3x as 5 is not a like-terms clue (no picture fact) | line 1 | line 1 (wrong) | dropped-variable, degree-changed, exponent | pass |
| E80 | expression | guard: a merged line whose total does not match stays unnamed | line 1 | line 1 (wrong) |  | pass |
| E81 | expression | guard: two kinds slipped in different ways (sizes added and a flipped total): no clue | line 1 | line 1 (wrong) |  | pass |
| E82 | expression | guard: a slip inside a subtracted group is the distributing story, not a combining one | line 1 | line 1 (wrong) | distribute-negative, sign | pass |
| E83 | expression | Subtract A from B: restated, opened, combined | none | none (complete) |  | pass |
| E84 | expression | Subtract A from B: the answer straight away | none | none (complete) |  | pass |
| E85 | expression | Subtract A from B written as A − B: the reversed subtraction | line 1 | line 1 (wrong) | subtract-order, sign | pass |
| E86 | expression | the reversed subtraction already simplified | line 1 | line 1 (wrong) | subtract-order, sign | pass |
| E87 | expression | Spanish: Resta A de B | none | none (complete) |  | pass |
| E88 | expression | Subtract with parentheses written in the problem | none | none (complete) |  | pass |
| E89 | expression | Subtract A from B: the minus reached only the first term (as for (B) − (A)) | line 1 | line 1 (wrong) | distribute-negative | pass |
| E90 | expression | guard: every sign flipped on a plain Simplify problem is a sign slip, not the reversed subtraction | line 1 | line 1 (wrong) | sign | pass |
| E91 | expression | Subtract one term from another | none | none (complete) |  | pass |
| E92 | expression | the reversed subtraction after a right first line | line 2 | line 2 (wrong) | subtract-order, combine-sign, sign | pass |
| E93 | expression | factored completely: (x² − 9)(x² − 4) still has two differences of squares | none | none (incomplete) |  | pass |
| E94 | expression | factored completely: one difference of squares opened, the other still in parentheses | none | none (incomplete) |  | pass |
| E95 | expression | factored completely: four linear factors is the answer | none | none (complete) |  | pass |
| E96 | expression | factored completely: (4x + 4)(4x − 4) still has a common factor in each parenthesis | none | none (incomplete) |  | pass |
| E97 | expression | factored completely: the common square factor out first, then the difference of squares | none | none (complete) |  | pass |
| E98 | expression | factored completely: 9(x + 2)(x − 2) after (3x + 6)(3x − 6) was not finished | none | none (incomplete) |  | pass |
| E99 | expression | factored completely: the GCF out, but the trinomial left still factors | none | none (incomplete) |  | pass |
| E100 | expression | factored completely: the GCF, then the trinomial, is the answer | none | none (complete) |  | pass |
| E101 | expression | factored completely: sums of squares in the factors are prime, so this is the answer | none | none (complete) |  | pass |
| E102 | expression | factored completely: x² − 2 and x² − 3 are prime over the integers, so this is the answer | none | none (complete) |  | pass |
| E103 | expression | guard: when the engine can’t tell (x⁴ + 1: degree 4, no rational root) it accepts as before | none | none (complete) |  | pass |
| E104 | expression | guard: fraction coefficients are outside the rule, so (x + 1/2)(x − 1/2) is accepted as before | none | none (complete) |  | pass |
| P10 | parsing | guard: "prime" on a Solve problem stays unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| X19 | spanish | prime: "no se puede factorizar" | none | none (complete) |  | pass |
| X20 | spanish | prime: "Es primo." | none | none (complete) |  | pass |
| X21 | spanish | prime: "no se factoriza" | none | none (complete) |  | pass |
| X22 | spanish | prime: "es primo" for a difference of squares is the called-prime slip | line 1 | line 1 (wrong) | called-prime | pass |
| X23 | spanish | guard: "no es primo" is not read as the answer | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| S30 | system | no solution: 0.5x + 3 = 0.5x − 2 times 10 (30 = −20) | none | none (complete) |  | pass |
| S31 | system | no solution: substituted and multiplied by 10 in one step (15 = 25) | none | none (complete) |  | pass |
| S32 | system | no solution: doubled only the left side (2x + 2y = 3) | line 1 | line 1 (wrong) |  | pass |
| S33 | system | no solution: solved 2x − 3y = 4 for y with a sign slip (+4/3) | line 1 | line 1 (wrong) |  | pass |
| S34 | system | no solution: 4x + 2y = 7 solved for y as y = −2x + 3 | line 2 | line 2 (wrong) |  | pass |
| S35 | system | no solution: multiplied 2x + 4y = 5 by 3 but wrote 10 | line 2 | line 2 (wrong) |  | pass |
| S36 | system | guard: no solution: y = −2x + 3.5 is the second equation solved for y | none | none (complete) |  | pass |
| S37 | system | guard: no solution: adding the two equations (6x + 3y = 12) is a correct step | none | none (complete) |  | pass |
| S38 | system | no solution: moved 3 without changing its sign; 0 = 2 is half of 0 = 4 only by chance | line 2 | line 2 (wrong) | move-term-sign | pass |
| S39 | system | no solution: 3 ≠ −1 is a true side line | none | none (complete) |  | pass |
| S40 | system | no solution: 3 ≠ 3 is false arithmetic | line 3 | line 3 (wrong) |  | pass |
| R32 | quadratic | a, b, c named on one line, then the formula and the roots | none | none (complete) |  | pass |
| R33 | quadratic | a, b, c with only spaces between (a=2 b=5 c=-3) | none | none (complete) |  | pass |
| R34 | quadratic | a, b, c with semicolons and a unicode minus | none | none (complete) |  | pass |
| R35 | quadratic | a, b, c one per line | none | none (complete) |  | pass |
| R36 | quadratic | a, b, c from moving every term to the other side (−2, −5, 3) | none | none (complete) |  | pass |
| R37 | quadratic | 2x² = 3 − 5x: a, b, c with every term moved to the left (2, 5, −3) | none | none (complete) |  | pass |
| R38 | quadratic | 2x² = 3 − 5x: a, b, c with every term moved to the right (−2, −5, 3) | none | none (complete) |  | pass |
| R39 | quadratic | b = −5 for 2x² + 5x − 3 = 0: a sign slip on one value | line 1 | line 1 (wrong) | coefficient-sign | pass |
| R40 | quadratic | one per line, sign slip on the b line | line 2 | line 2 (wrong) | coefficient-sign | pass |
| R41 | quadratic | a = 4, b = 10, c = −6 is not the equation as written or reduced: flagged | line 1 | line 1 (wrong) |  | pass |
| R42 | quadratic | 2x² = 3 − 5x read off as a = 2, b = −5, c = 3 (moved without changing signs) | line 1 | line 1 (wrong) | move-term-sign | pass |
| R43 | quadratic | 2x² − 8 = 0: a = 2 is a coefficient line (side line) although 2 is also a root | none | none (no-steps) |  | pass |
| R44 | quadratic | 2x² − 8 = 0: a = 2 and c = −8 one per line, then solved | none | none (complete) |  | pass |
| R45 | quadratic | guard: the roots written with a and b (a = −2, b = −3) stay unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| R46 | quadratic | a, b, c with the common factor 2 divided out | none | none (complete) |  | pass |
| R47 | quadratic | a, b, c with the fractions cleared (0.5x² + x − 4 = 0 as 1, 2, −8) | none | none (complete) |  | pass |
| R48 | quadratic | a, b, c from the student’s last correct equation (divided by 6) | none | none (complete) |  | pass |
| R49 | quadratic | a wrong c in an equation with no real roots is caught (values compared, not solutions) | line 1 | line 1 (wrong) |  | pass |
| R50 | quadratic | only some letters named (a = 1, c = −16) | none | none (complete) |  | pass |
| R51 | quadratic | a, b, c joined with "and" | none | none (complete) |  | pass |
| R52 | quadratic | one per line: a = 2 is right, then b = 2 keeps the sign of 2x on the right (not read as the roots 2 and 2) | line 2 | line 2 (wrong) | move-term-sign | pass |
| R53 | quadratic | completing the square (bank problem quad-8): c = 4 is the (b/2)² number, not the equation’s c, so it is not read as a coefficient line (unreadable, as before) | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| R54 | quadratic | completing the square: c = (4/2)² is not read as a coefficient line | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| R55 | quadratic | c = 9 for x² + 6x = 7 is (6/2)², not a wrong coefficient (no method named) | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| R56 | quadratic | a = 1, b = 6, c = 9 names the perfect-square trinomial of the line before, not a wrong coefficient | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| R57 | quadratic | b = 6 is a side line, then c = 9 is (b/2)², not a wrong coefficient | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| R58 | quadratic | c = 4 after dividing 2x² + 8x = 10 by 2 is (b/2)² of the line before | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| R59 | quadratic | guard: c = 8 for x² + 6x = 7 is neither the equation’s c nor (b/2)²: still a wrong line | line 1 | line 1 (wrong) |  | pass |
| R60 | quadratic | a = 2, b = 3 as the two numbers that multiply to 6 and add to 5 is not read as a coefficient line (unreadable, as before) | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| R61 | quadratic | a = 6, b = 1 as the ac-method pair for 2x² + 7x + 3 = 0 (multiply to 6, add to 7) is not read as a coefficient line | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| R62 | quadratic | guard: a = 2, b = 3, c = 6 names c too, so it is a coefficient line with wrong values | line 1 | line 1 (wrong) |  | pass |
| R63 | quadratic | a, b, c with a comma before "and" (a = 2, b = 5, and c = −3) | none | none (complete) |  | pass |
| R64 | quadratic | guard: the right a, b, c in a problem that names completing the square are still a side line | none | none (incomplete) |  | pass |
| X24 | spanish | a, b, c joined with "y" | none | none (complete) |  | pass |
| X25 | spanish | a, b, c with a comma before "y" | none | none (complete) |  | pass |
| X26 | spanish | completar el cuadrado: c = 9 is (6/2)², not a wrong coefficient | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| X27 | spanish | prime: −(x² + 4), then "x² + 4 es primo" | none | none (complete) |  | pass |
| P11 | parsing | guard: a problem in the letter a: a = 2 is the answer, not a coefficient | none | none (complete) |  | pass |
| P12 | parsing | guard: a, b lines in a linear equation stay unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P13 | parsing | guard: a quadratic in the letter a: a, b, c lines stay unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P14 | parsing | guard: Factor problems don’t read a, b, c lines | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| W16 | word | guard: word problems don’t read a, b, c lines | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| S41 | system | guard: a system in a and b: a = 7, b = 3 is the answer | none | none (complete) |  | pass |
| S42 | system | guard: a, b, c lines in a system in x and y stay unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| L127 | linear | no solution: 0x = −1 keeps the gap, then "no solution" | none | none (complete) |  | pass |
| L128 | linear | no solution: 0x = −5 after 2x + 6 = 2x + 5 changes the gap | line 2 | line 2 (wrong) |  | pass |
| L129 | linear | identity: 0x = 0, then "all real numbers" | none | none (complete) |  | pass |
| L130 | linear | no solution: stopping at 0x = −1 is keep going | none | none (incomplete) |  | pass |
| L131 | linear | no solution: 0x = 5 (the 6 dropped) changes the gap | line 2 | line 2 (wrong) | one-side-only | pass |
| L132 | linear | guard: 10x and 2.0x are numbers times x, not hex | none | none (complete) |  | pass |
| L133 | linear | guard: 0.5x and x = 0 read as before | none | none (complete) |  | pass |
| L134 | linear | equations stay as before V3: a dropped minus in an equation keeps its old name (move-term-sign), no minus-dropped tag and no group fact | line 1 | line 1 (wrong) | move-term-sign | pass |
| L135 | linear | equations stay as before V3: k reaching one term of a subtracted group (a − kb + c) is not named distribute-partial in an equation | line 1 | line 1 (wrong) |  | pass |
| L136 | linear | equations stay as before V3: every term but the last multiplied is not named distribute-partial in an equation | line 1 | line 1 (wrong) |  | pass |
| VZ1 | linear | identity: x = 0 as the only line is variable-canceled-to-zero, not move-term-sign | line 1 | line 1 (wrong) | variable-canceled-to-zero, move-term-sign, one-side-only, extra-solution | pass |
| VZ2 | linear | identity: x = 0 after 0 = 0 (line 4) is variable-canceled-to-zero, not extra-solution | line 4 | line 4 (wrong) | variable-canceled-to-zero, extra-solution | pass |
| VZ3 | linear | guard: "all real numbers" for the identity stays complete | none | none (complete) |  | pass |
| VZ4 | linear | guard: "infinitely many solutions" for the identity stays complete | none | none (complete) |  | pass |
| VZ5 | linear | guard: "no solution" for the identity stays special-case-mixup | line 1 | line 1 (wrong) | special-mixup | pass |
| VZ6 | linear | guard: x = 0 after a false number line (no solution) stays extra-solution | line 3 | line 3 (wrong) | extra-solution | pass |
| VZ7 | linear | guard: x = 0 when 0 is the one answer is complete | none | none (complete) |  | pass |
| VZ8 | linear | guard: a value other than 0 after 0 = 0 in an identity stays extra-solution | line 3 | line 3 (wrong) | extra-solution | pass |
| VZ9 | linear | the teacher's identity: x = 0 after 3 = 3 (line 4) is variable-canceled-to-zero | line 4 | line 4 (wrong) | variable-canceled-to-zero, extra-solution | pass |
| VZ10 | linear | another letter: y = 0 after 0 = 0 in an identity | line 3 | line 3 (wrong) | variable-canceled-to-zero, extra-solution | pass |
| VZ11 | linear | an inequality every number solves: x = 0 is a changed symbol first, not variable-canceled-to-zero | line 1 | line 1 (wrong) | changed-symbol | pass |
| VZ12 | linear | the new linear-equations mission (one solution, x = 3) on its full path | none | none (complete) |  | pass |
| VZ13 | linear | guard: a slip on an identity that merely solves to 0 keeps its own name (the line is not x = 0) | line 2 | line 2 (wrong) | move-term-sign, one-side-only, extra-solution | pass |
| VZ14 | linear | guard: 4x = 0 after a true number line is not "x = 0" written | line 2 | line 2 (wrong) | move-term-sign, one-side-only, extra-solution | pass |
| P15 | parsing | 0x2 is read like 2x2 (x2 asks for ^), not as the hex number 2 | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P16 | parsing | a mixed number in the problem: 1 1/2 is 3/2 | none | none (complete) |  | pass |
| P17 | parsing | mixed numbers in the lines too: 4 − 1 1/2 and the answer 2 1/2 | none | none (complete) |  | pass |
| P18 | parsing | a slip after a mixed number is still a slip | line 1 | line 1 (wrong) |  | pass |
| P19 | parsing | two mixed numbers added: 2 3/4 + 1 1/4 is 4 | none | none (complete) |  | pass |
| P20 | parsing | a negative mixed number: −2 3/4 is −11/4 | none | none (complete) |  | pass |
| P21 | parsing | a negative mixed number in an expression: −2 3/4 + 1/4 is −5/2 | none | none (complete) |  | pass |
| P22 | parsing | guard: an improper "3 5/4" is not a mixed number and stays unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P23 | parsing | guard: a letter before the fraction ("x 1/2") is not a mixed number | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| P24 | parsing | guard: 2x/3 is untouched | none | none (complete) |  | pass |
| P25 | parsing | ".5x" right after "Solve" keeps its decimal point | none | none (complete) |  | pass |
| P26 | parsing | ".5x" after "Solve", the student writes 0.5x | none | none (complete) |  | pass |
| P27 | parsing | guard: the colon after "Solve" is still taken off | none | none (complete) |  | pass |
| P28 | parsing | guard: a period and a space after "Solve" are still taken off | none | none (complete) |  | pass |
| P29 | parsing | guard: a colon, then ".5x": the colon goes, the decimal point stays | none | none (complete) |  | pass |
| P30 | parsing | guard: "-.5x" after "Solve" (the minus sign was always kept) | none | none (complete) |  | pass |
| P31 | parsing | ".5x" after "Solve for x" | none | none (complete) |  | pass |
| P32 | parsing | ".25" (a number, no letter) right after "Solve" | none | none (complete) |  | pass |
| P33 | parsing | ".25x" right after "Simplify" | none | none (complete) |  | pass |
| P34 | parsing | ".5x" right after "Evaluate" | none | none (complete) |  | pass |
| P35 | parsing | ".5x²" right after "Factor" | none | none (complete) |  | pass |
| P36 | parsing | ".5x²" right after "Write in vertex form" | none | none (complete) |  | pass |
| EX01 | exponential | 1000(1.04)^t = 2000 has a solution (t ≈ 17.673): "no solution" is not it | line 1 | line 1 (wrong) |  | pass |
| EX02 | exponential | 5000(1.02)^t = 7000: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| EX03 | exponential | decay factor 0.98: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| EX04 | exponential | 100(1.01)^t = 200: the solution (t ≈ 69.66) is past t = 60, and "no solution" is not it | line 1 | line 1 (wrong) |  | pass |
| EX05 | exponential | a decimal answer accurate enough is complete, and the answer text is that number | none | none (complete) |  | pass |
| EX06 | exponential | dividing by 1000 is a correct step; then isolate t | none | none (incomplete) |  | pass |
| EX07 | exponential | (1.04)^t = 3 does not follow from 1000(1.04)^t = 2000 | line 1 | line 1 (wrong) |  | pass |
| EX08 | exponential | divided, then an accurate decimal answer | none | none (complete) |  | pass |
| EX09 | exponential | divided, then "no solution": line 2 is the one to look at | line 2 | line 2 (wrong) |  | pass |
| EX10 | exponential | decay: divided, then an accurate decimal answer | none | none (complete) |  | pass |
| EX11 | exponential | an answer past t = 60 | none | none (complete) |  | pass |
| EX12 | exponential | guard: the inequality form still works | none | none (complete) |  | pass |
| EX13 | exponential | a strict inequality keeps > in the answer text | none | none (complete) |  | pass |
| EX14 | exponential | guard: 2400(1.03)^t = 3000 as before | none | none (complete) |  | pass |
| EX15 | exponential | guard: 2400(1.03)^t = 3000, "no solution" is still flagged | line 1 | line 1 (wrong) |  | pass |
| EX16 | exponential | guard: a rounded answer is still marked (the rounding rule is not decided) | line 2 | line 2 (wrong) | exact-needed | pass |
| EX17 | exponential | doubling at 0.1% growth: the answer (t ≈ 693.5) is found | none | none (complete) |  | pass |
| EX18 | exponential | guard: an exponential identity is still all real numbers | none | none (complete) |  | pass |
| EX19 | exponential | guard: 1.04^t = 1.04^t + 1 still has no solution | none | none (complete) |  | pass |
| EX20 | exponential | guard: a growth amount is never negative, so no solution | none | none (complete) |  | pass |
| EX21 | exponential | an exponential denominator gives no made-up excluded values ((1.001)^t is never 0) | none | none (complete) |  | pass |
| EX22 | exponential | Simplify (1.03)^t · (1.03)^2: no made-up polynomial answer | none | none (incomplete) |  | pass |
| EX23 | exponential | Simplify 1000(1.04)^t: a wrong line gets no made-up degree-changed tag | line 1 | line 1 (wrong) |  | pass |
| EX24 | exponential | an excluded value past t = 60 (1.01^t − 2 is 0 at t ≈ 69.66) is found: "all real numbers" leaves it in | line 1 | line 1 (wrong) | extra-solution | pass |
| EX25 | exponential | the reciprocal 1.25 for 800/1000 is not named as a zero-product (factor sign) slip | line 1 | line 1 (wrong) |  | pass |
| EX26 | exponential | x = −3 for 2^x = 8 is a sign slip, not a zero-product slip (there are no factors) | line 1 | line 1 (wrong) | sign | pass |
| W17 | word | growth story with factor 1.02: "no solution" is not the answer | line 2 | line 2 (wrong) |  | pass |
| W18 | word | guard: the rate 0.02 instead of the factor 1.02 is still named | line 1 | line 1 (wrong) | growth-factor-rate | pass |
| W19 | word | guard: adding 1.02t instead of multiplying is still named | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| X28 | spanish | "Combina los términos semejantes:" is read as simplify | none | none (complete) |  | pass |
| X29 | spanish | "Combinar términos semejantes en" (no "los") | none | none (complete) |  | pass |
| X30 | spanish | "Reduce los términos semejantes:" with x² terms | none | none (complete) |  | pass |
| X31 | spanish | "Reducir" alone, with unlike terms combined | line 1 | line 1 (wrong) | combined-unlike | pass |
| X32 | spanish | "Combine los términos semejantes de" (the formal "combine") | none | none (complete) |  | pass |
| X33 | spanish | lower case, "terminos" without the accent, then "en la expresión" | none | none (complete) |  | pass |
| X34 | spanish | "Reduce" with a sign slip on the x terms | line 1 | line 1 (wrong) | combine-sign, sign | pass |
| X35 | spanish | ".5x" right after "Resuelve" keeps its decimal point | none | none (complete) |  | pass |
| X36 | spanish | ".25x" right after "Simplifica" | none | none (complete) |  | pass |
| X37 | spanish | ".5x" right after "Evalúa" | none | none (complete) |  | pass |
| X38 | spanish | ".5x²" right after "Factoriza" | none | none (complete) |  | pass |
| X39 | spanish | "Resuelve:" with a colon: the colon is still taken off | none | none (complete) |  | pass |
| N01 | numeric | order of operations, finished | none | none (complete) |  | pass |
| N02 | numeric | added before multiplying (left to right) | line 1 | line 1 (wrong) | order-of-operations | pass |
| N03 | numeric | subtracted before multiplying | line 1 | line 1 (wrong) | order-of-operations | pass |
| N04 | numeric | multiplied before the power (2 × 3² as 6²) | line 1 | line 1 (wrong) | order-of-operations, coefficient-raised | pass |
| N05 | numeric | the problem restated is a correct, unfinished line | none | none (incomplete) |  | pass |
| N06 | numeric | integers: −7 + 3 | none | none (complete) |  | pass |
| N07 | numeric | integers: sizes added with the first sign (−10) | line 1 | line 1 (wrong) | combine-added, sign | pass |
| N08 | numeric | integers: a minus before a negative dropped (5 − (−2) as 3) | line 1 | line 1 (wrong) | sign | pass |
| N09 | numeric | integers: a plain slip in the arithmetic gets the arithmetic hint, not "other" | line 1 | line 1 (wrong) |  | pass |
| N10 | numeric | fractions: a common bottom, then the sum | none | none (complete) |  | pass |
| N11 | numeric | fractions: tops added and bottoms added | line 1 | line 1 (wrong) | added-across | pass |
| N12 | numeric | fractions: an unreduced answer is unfinished | none | none (incomplete) |  | pass |
| N13 | numeric | fractions: divided without the flip | line 1 | line 1 (wrong) | no-reciprocal | pass |
| N14 | numeric | fractions: divided with the flip | none | none (complete) |  | pass |
| N15 | numeric | powers: (−3)² is 9 | none | none (complete) |  | pass |
| N16 | numeric | powers: (−3)² worked as −3² | line 1 | line 1 (wrong) | negative-square, sign | pass |
| N17 | numeric | powers: −3² worked as (−3)² | line 1 | line 1 (wrong) | order-of-operations, negative-square, sign | pass |
| N18 | numeric | square root of a perfect square | none | none (complete) |  | pass |
| N19 | numeric | evaluate: the letter replaced, then worked out | none | none (complete) |  | pass |
| N20 | numeric | evaluate: a negative value, with the square | none | none (complete) |  | pass |
| N21 | numeric | evaluate: (−3)² taken as −9 | line 2 | line 2 (wrong) | sign, negative-square | pass |
| N22 | numeric | evaluate in Spanish | none | none (complete) |  | pass |
| N23 | numeric | evaluate: the answer alone | none | none (complete) |  | pass |
| N24 | numeric | a number-only line with a letter in it is a wrong line (the letter was given) | line 1 | line 1 (wrong) | degree-changed | pass |
| N26 | numeric | dropped the letter: 5x − 3x as 2 | line 1 | line 1 (wrong) | dropped-variable, degree-changed, exponent | pass |
| N27 | numeric | dropped the letter with a number term left | line 1 | line 1 (wrong) | dropped-variable, combined-unlike, degree-changed | pass |
| N28 | numeric | dropped the letter in an equation: a false number line names the slip, not an arithmetic one | line 1 | line 1 (wrong) | dropped-variable | pass |
| N29 | numeric | dropped the letter: 4x + 2x = 18 as 6 = 18 | line 1 | line 1 (wrong) | dropped-variable | pass |
| N30 | numeric | combining like terms correctly keeps the letter (no slip) | none | none (complete) |  | pass |
| N31 | numeric | took 6 off one side only | line 1 | line 1 (wrong) | one-side-only | pass |
| N32 | numeric | divided one side only | line 1 | line 1 (wrong) | one-side-only, forgot-coefficient | pass |
| N33 | numeric | divided the whole left side only | line 1 | line 1 (wrong) | one-side-only | pass |
| N34 | numeric | took −7 off one side only | line 1 | line 1 (wrong) | one-side-only | pass |
| N35 | numeric | moved a term and changed its sign: still move-term-sign, not one-side-only | line 2 | line 2 (wrong) | move-term-sign | pass |
| N36 | numeric | the wrong opposite operation is still inverse-operation | line 1 | line 1 (wrong) | inverse-operation | pass |
| II1 | linear | inverse inside one side: 3x taken from 3x and from 5x (Dulce’s line), the right side as it was | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II2 | linear | inverse inside one side: 6x taken from 6x and from −2x | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II3 | linear | inverse inside one side: 7x taken from 7x and from −2x (−9x is not the sizes added, so not a sign slip) | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II4 | linear | inverse inside one side: 5x taken from 5x and from 3x | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II5 | linear | inverse inside one side: 2x taken from 2x and from 7x | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II6 | linear | inverse inside one side: the like terms on the right side | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II7 | linear | inverse inside one side: 2x taken from 2x and from 6x | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II8 | linear | inverse inside one side: 2x taken from 2x and from 3x; one-side-only and forgot-coefficient fit the same line and lose | line 1 | line 1 (wrong) | inverse-inside-side, one-side-only, move-term-sign, forgot-coefficient | pass |
| II9 | linear | inverse inside one side: 4x taken from both 4x leaves a false number line, named for the move, not the arithmetic | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II10 | linear | inverse inside one side, a = 2b: 2x taken from 4x and 2x is also the larger term dropped (one-side-only); the decision is inverse-inside-side, whose warm-up and example (combine first) help either way | line 1 | line 1 (wrong) | inverse-inside-side, one-side-only, move-term-sign | pass |
| II11 | linear | inverse inside one side, three like terms: 2x taken from each (0 + x + 2x) | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II12 | linear | inverse inside one side, continued: the first wrong line stays line 1; lines 2 and 3 follow from it and are left unchecked, not flagged | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II13 | linear | ambiguous: 7x − 2x as 9x is the signs ignored (also −2x taken from both): sign-slip, not inverse-inside-side | line 1 | line 1 (wrong) | combine-added, move-term-sign | pass |
| II14 | linear | ambiguous: 6x − 2x as 8x is the signs ignored: sign-slip | line 1 | line 1 (wrong) | combine-added, move-term-sign | pass |
| II15 | linear | ambiguous: 9x − 7x as 16x (pool-lin-combine-first-5’s planted sign slip, named move-term-sign before) | line 1 | line 1 (wrong) | combine-added, move-term-sign | pass |
| II16 | linear | guard: 2x really moved across without its sign changing is still move-term-sign | line 1 | line 1 (wrong) | move-term-sign | pass |
| II17 | linear | guard: 3x moved across without its sign changing, the like terms still apart, is move-term-sign | line 1 | line 1 (wrong) | move-term-sign | pass |
| II18 | linear | guard: the total with the other sign (−5x for 5x) is a sign slip, not a term taken away inside the side | line 1 | line 1 (wrong) | sign | pass |
| II19 | linear | guard: the Simplify path is unchanged (combine-sign, a sign slip, with its number-line card) | line 1 | line 1 (wrong) | combine-sign | pass |
| II20 | linear | guard: the like terms put together, then undone on both sides, is complete | none | none (complete) |  | pass |
| II21 | linear | inverse inside one side on an inequality | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II22 | linear | inverse inside one side with another letter | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| II23 | linear | guard: the answer line of continued work after the slip is not the slip (named as before) | line 1 | line 1 (wrong) | move-term-sign | pass |
| OS1 | linear | took the right side's 2x off the left side only (no solution left): one-side-only, not other | line 1 | line 1 (wrong) | one-side-only | pass |
| OS2 | linear | guard: moved 2x without changing its sign stays move-term-sign (one-side-only also fits by chance, and yields) | line 1 | line 1 (wrong) | move-term-sign | pass |
| OS3 | linear | guard: a term of this side dropped stays one-side-only | line 1 | line 1 (wrong) | one-side-only | pass |
| OS4 | linear | took the left side's 3x off the right side only | line 1 | line 1 (wrong) | one-side-only | pass |
| OS5 | linear | took the left side's 4 off the right side only | line 1 | line 1 (wrong) | one-side-only | pass |
| OS6 | linear | added the right side's 6 to the left side only (its term is −6) | line 1 | line 1 (wrong) | one-side-only | pass |
| OS7 | linear | took the right side's 3x off the left side only, where the x term has a minus | line 1 | line 1 (wrong) | one-side-only | pass |
| OS8 | linear | the slip, then the work continued to "no solution": the first line is the wrong one | line 1 | line 1 (wrong) | one-side-only | pass |
| OS9 | linear | guard: another line with no solution is not the slip's line (strict test), so it stays unnamed | line 1 | line 1 (wrong) |  | pass |
| OS10 | linear | guard: like terms taken apart on the same side (3x + 5x as 2x) is not this slip (plan item 1 names it) | line 1 | line 1 (wrong) | inverse-inside-side, move-term-sign | pass |
| CN1 | linear | lin-5: −4 − 6 written as −2, the x terms right, the other side as it was (was: move-term-sign, by its solution alone) | line 2 | line 2 (wrong) | combine-numbers | pass |
| CN2 | linear | 5 + 4 written as 8 (was: no name) | line 1 | line 1 (wrong) | combine-numbers | pass |
| CN3 | linear | the numbers on the side with no letter: 20 − 5 − 3 written as 18 (was: move-term-sign, by its solution alone) | line 1 | line 1 (wrong) | combine-numbers | pass |
| CN4 | inequality | an inequality: 5 − 2 written as 7 (was: move-term-sign) | line 1 | line 1 (wrong) | combine-numbers | pass |
| CN5 | linear | the sides swapped as well: 20 − 5 − 3 = 3x written as 3x = 13 (was: no name) | line 1 | line 1 (wrong) | combine-numbers | pass |
| CN6 | linear | a letter on both sides: 3 − 7 written as −10, the right side as it was (was: move-term-sign) | line 1 | line 1 (wrong) | combine-numbers | pass |
| CN7 | linear | the total with the other sign: −4 − 6 written as +10 (was: one-side-only, by its solution alone: no term was taken off) | line 2 | line 2 (wrong) | combine-numbers, one-side-only, sign | pass |
| CN8 | linear | the second line of the work: 8 − 3 written as 11 (was: move-term-sign) | line 2 | line 2 (wrong) | combine-numbers | pass |
| CN9 | quadratic | a squared term: 3 + 4 written as 8 (was: no name) | line 1 | line 1 (wrong) | combine-numbers | pass |
| CN10 | linear | a fraction in front of x: 3 + 4 written as 12 (was: no name) | line 1 | line 1 (wrong) | combine-numbers | pass |
| CN11 | linear | the x terms put together right and the numbers copied, one with another sign: the numbers no longer add up to what they did (was: move-term-sign) | line 2 | line 2 (wrong) | combine-numbers | pass |
| CN12 | linear | guard: a number term taken off one side is the line as written of one-side-only, which keeps its name | line 1 | line 1 (wrong) | one-side-only, combine-numbers | pass |
| CN13 | linear | guard: the other side's number taken off this side only (x + 4 + 3 = 10 as x − 3 = 10) keeps one-side-only | line 1 | line 1 (wrong) | one-side-only, combine-numbers | pass |
| CN14 | linear | guard: parentheses on that side of the line before: a distributing slip keeps its name (lin-6's sample) | line 1 | line 1 (wrong) | distribute-partial, move-term-sign | pass |
| CN15 | linear | guard: one plain number only, so nothing was put together: no name, as before | line 1 | line 1 (wrong) |  | pass |
| CN16 | linear | guard: one number copied with the other sign keeps the tag it had (move-term-sign); the fact sideKept says no term changed sides, so the page gives it no name | line 1 | line 1 (wrong) | move-term-sign | pass |
| CN17 | linear | guard: a term that did change sides is move-term-sign as before, with no sideKept fact | line 1 | line 1 (wrong) | move-term-sign | pass |
| CN18 | linear | guard: the x terms no longer add up (2x + x as 2x): not this slip | line 1 | line 1 (wrong) | one-side-only, move-term-sign | pass |
| CN19 | linear | guard: both sides changed: not this slip, and no sideKept fact | line 1 | line 1 (wrong) |  | pass |
| CN20 | linear | guard: a dropped minus before parentheses keeps the tag it had (L134); the fact sideKept says the right side is as it was | line 1 | line 1 (wrong) | move-term-sign | pass |
| CN21 | literal | guard: a formula with several letters is left alone (no sideKept fact, the tag it had) | line 1 | line 1 (wrong) | move-term-sign | pass |
| CN22 | expression | guard: a Simplify problem keeps its own like-terms tags (22 − 62 as 40 is combine-sign) | line 1 | line 1 (wrong) | combine-sign, sign | pass |
| CN23 | linear | guard: the right step from the same line is still right | none | none (complete) |  | pass |
| OS11 | linear | an inequality: took the right side's 2x off the left side only | line 1 | line 1 (wrong) | one-side-only | pass |
| OS12 | system | guard: in a system, a number moved without changing its sign stays move-term-sign (the one-variable slips come in the same order as for one equation) | line 5 | line 5 (wrong) | move-term-sign | pass |
| OS13 | linear | guard: a line that only shares the solution (3(0) read as 3, then 3 added to both sides) is not one-side-only | line 1 | line 1 (wrong) |  | pass |
| OS14 | linear | guard: a bare "no solution" claim on a one-solution problem is not one-side-only | line 1 | line 1 (wrong) |  | pass |
| SL1 | numeric | slope: the change in x on top (4/8 for (13 − 5)/(6 − 2)) | line 1 | line 1 (wrong) | slope-flipped | pass |
| SL2 | numeric | slope: the reciprocal, then reduced: the first line is the slip | line 1 | line 1 (wrong) | slope-flipped | pass |
| SL3 | numeric | rate: the change in y alone while x moved 2 steps | line 1 | line 1 (wrong) | rate-ignores-x-step | pass |
| SL4 | numeric | slope worked out stays complete (guard) | none | none (complete) |  | pass |
| SL5 | numeric | a plain slip in the division after 8/4 stays arithmetic (guard: 8/4 is not a slope shape) | line 2 | line 2 (wrong) |  | pass |
| SL6 | numeric | equal changes: 5 is the change in y alone and the change in x alone, so no slope tag (guard) | line 1 | line 1 (wrong) |  | pass |
| SL7 | numeric | a change in x of 1 (the flip 1/8 is unambiguous; the change in y alone would be the slope, so only that tag is skipped) of 1: the reciprocal 1/8 is a coincidence, so no slope tag (guard) | line 1 | line 1 (wrong) | slope-flipped | pass |
| SL8 | numeric | slope with negatives inside the parentheses: the reciprocal is still named | line 1 | line 1 (wrong) | slope-flipped | pass |
| SL9 | numeric | the problem copied as line 1, then the reciprocal on line 2 | line 2 | line 2 (wrong) | slope-flipped | pass |
| SL10 | numeric | rate with a falling y: the change in y alone, sign kept (−30 for (10 − 40)/(5 − 2)) | line 1 | line 1 (wrong) | rate-ignores-x-step | pass |
| SL11 | numeric | a line that is both the reciprocal and the change in y (2 for (6 − 4)/(7 − 3)) is named slope-flipped | line 1 | line 1 (wrong) | slope-flipped | pass |
| SL12 | numeric | a slip that is neither slope slip stays arithmetic (12/6 for (16 − 4)/(6 − 3)) | line 1 | line 1 (wrong) |  | pass |
| SL13 | numeric | the change in y on top, the bottom wrong (9 instead of 9 − 5): arithmetic, not the flip, although 6/9 = 4/6 by chance | line 1 | line 1 (wrong) |  | pass |
| SL14 | numeric | the change in y on top over a wrong bottom (8/16 = 4/8 by chance): arithmetic | line 1 | line 1 (wrong) |  | pass |
| SL15 | numeric | a change in x of 1 with the flip written: slope-flipped | line 1 | line 1 (wrong) | slope-flipped | pass |
| ML01 | literal | "Solve 3x + y = 12 for x": each line checked by putting numbers in for y; x by itself is finished | none | none (complete) |  | pass |
| ML02 | literal | "Solve for x: …" with y moved across without its sign changing | line 1 | line 1 (wrong) | move-term-sign | pass |
| ML03 | literal | "Rewrite A = lw for w": letters next to each other are a product; w = A/l is finished | none | none (complete) |  | pass |
| ML04 | literal | A = lw solved by subtracting l instead of dividing: inverse-operation | line 1 | line 1 (wrong) | inverse-operation | pass |
| ML05 | literal | Spanish "Resuelve … para x", another finished form (4 − y/3) | none | none (complete) |  | pass |
| ML06 | literal | Spanish "Despeja x en …" | none | none (complete) |  | pass |
| ML07 | literal | only one term of the other side divided by 3 (x = 12 − y/3) | line 2 | line 2 (wrong) | divide-one-term | pass |
| ML08 | literal | every term but one divided (x = 4 − y) | line 2 | line 2 (wrong) | divide-one-term | pass |
| ML09 | literal | divided the x term and the right side by 6 but not 2y | line 1 | line 1 (wrong) | divide-one-term | pass |
| ML10 | literal | letter coefficients: "Solve ax + b = c for x" | none | none (complete) |  | pass |
| ML11 | literal | letter coefficients: b moved without its sign changing | line 1 | line 1 (wrong) | move-term-sign | pass |
| ML12 | literal | letter coefficients on both sides: factor out x, then divide | none | none (complete) |  | pass |
| ML13 | literal | x still on both sides is not finished | none | none (incomplete) |  | pass |
| ML14 | literal | x by itself but divided by 3y, which can be 0 when the problem still has an answer: not finished | none | none (incomplete) |  | pass |
| ML15 | literal | dividing by the letter in front of x (a) is the expected last move: finished | none | none (complete) |  | pass |
| ML16 | literal | unfinished: keep going until the letter is by itself | none | none (incomplete) |  | pass |
| ML17 | literal | perimeter: 2l divided by 2 but P not (w = P − l) | line 2 | line 2 (wrong) | divide-one-term | pass |
| ML18 | literal | a letter the problem does not have is unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| ML19 | literal | side calculations (a true number line, one side alone) are not steps | none | none (complete) |  | pass |
| ML20 | literal | a two-letter inequality solved for y (no flip: 3 is positive) | none | none (complete) |  | pass |
| ML21 | literal | dividing by −2 without turning the sign around | line 2 | line 2 (wrong) |  | pass |
| ML22 | literal | dividing by −2 and turning the sign around | none | none (complete) |  | pass |
| ML23 | literal | "Write an inequality": any line that says the same is the answer | none | none (complete) |  | pass |
| ML24 | literal | "Write an inequality" written with < instead of ≤: at least / at most mixed up | line 1 | line 1 (wrong) | inequality-words | pass |
| ML25 | literal | a sys-create-ineq story: the student's inequality is checked against the hidden target | line 1 | line 1 (wrong) | inequality-words | pass |
| ML26 | literal | a story: the two quantities swapped is a setup slip | line 1 | line 1 (wrong) |  | pass |
| ML27 | literal | a bare two-letter equation with y alone (y = 2x + 1) is read as solved for y | none | none (complete) |  | pass |
| ML28 | literal | "Graph y = 2x + 1" is a graph problem since Part 4 (extension 6): "y − 1 = 2x" is the same line, and two points finish it | none | none (incomplete) |  | pass |
| ML29 | literal | point-slope to slope-intercept for y | none | none (complete) |  | pass |
| ML30 | literal | point-slope: 2 reached only the x in the parentheses | line 1 | line 1 (wrong) | distribute-partial | pass |
| ML31 | literal | a fraction in front: (1/2)bh solved for h | none | none (complete) |  | pass |
| ML32 | literal | the answer alone on one line (a check-up item's final answer) | none | none (complete) |  | pass |
| ML33 | literal | guard: a squared target letter is refused with its own reason | none | n/a |  | pass |
| ML34 | literal | guard: an inequality with a letter in front of the target is refused (its sign decides the direction) | none | n/a |  | pass |
| ML35 | literal | guard: "Solve" with two letters and no letter named stays refused | none | n/a |  | pass |
| ML36 | literal | guard: an expression with two letters is still refused for Solve | none | n/a |  | pass |
| ML37 | literal | guard: an expression with two letters is still refused for Simplify | none | n/a |  | pass |
| ML38 | literal | guard: a bare two-letter equation with no letter alone stays refused | none | n/a |  | pass |
| ML39 | literal | guard: a system of two equations still goes to the system checker | none | none (complete) |  | pass |
| ML40 | literal | guard: a bare system (two equations, y alone in one) is still a system | none | none (complete) |  | pass |
| ML41 | literal | guard: a one-letter equation with "for x" is unchanged | none | none (complete) |  | pass |
| ML43 | literal | the sign typed as ≤ in the problem; the answer text keeps it | none | none (complete) |  | pass |
| ML42 | literal | guard: a one-letter word problem is unchanged | none | none (complete) |  | pass |
| ML44 | literal | "Solve for w in A = lw": "in" is a word, not i·n; w = A/l is finished | none | none (complete) |  | pass |
| ML45 | literal | "in" is not a letter of the problem: a line with i and n in it is unreadable, never finished | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| ML46 | literal | "when" before the equation | none | none (complete) |  | pass |
| ML47 | literal | "given" before the equation | none | none (complete) |  | pass |
| ML48 | literal | "using" before the equation | none | none (complete) |  | pass |
| ML49 | literal | "to solve for w" after the equation | none | none (complete) |  | pass |
| ML50 | literal | "the area formula" before the equation | none | none (complete) |  | pass |
| ML51 | literal | Spanish "en" before the equation | none | none (complete) |  | pass |
| ML52 | literal | "Solve for x in 3x + y = 12" reads as the formula, not as a squared x | none | none (complete) |  | pass |
| ML53 | literal | a minus right after "when" (a known instruction word) | none | none (complete) |  | pass |
| ML54 | literal | Spanish "para despejar w" after the equation | none | none (complete) |  | pass |
| ML66 | literal | Spanish "la fórmula del área" before the equation | none | none (complete) |  | pass |
| ML67 | literal | "if" before the equation | none | none (complete) |  | pass |
| ML55 | literal | guard: words left between the letters are refused, never guessed | none | n/a |  | pass |
| ML56 | literal | guard: a product of letters before a minus is math, not a word (bx − 5) | none | none (complete) |  | pass |
| ML57 | literal | A and a in one formula (the trapezoid) are refused with a reason, never read as one letter | none | n/a |  | pass |
| ML58 | literal | guard: a capital alone still reads as its small letter | none | none (complete) |  | pass |
| ML59 | literal | V/lw is V/(lw): finished | none | none (complete) |  | pass |
| ML60 | literal | s/pq is s/(pq): finished | none | none (complete) |  | pass |
| ML61 | literal | guard: (V/l)w written with parentheses is still not h | line 1 | line 1 (wrong) |  | pass |
| ML62 | literal | a line true only for positive x (17 − 3\|x\|) is caught | line 1 | line 1 (wrong) |  | pass |
| ML63 | literal | x = 12 − y/3 written straight from 3x + y = 12: divide-one-term | line 1 | line 1 (wrong) | divide-one-term | pass |
| ML64 | literal | x = y − b/m straight from y = mx + b: divide-one-term | line 1 | line 1 (wrong) | divide-one-term | pass |
| ML65 | literal | w = P − 2l/2 straight from P = 2l + 2w: divide-one-term | line 1 | line 1 (wrong) | divide-one-term | pass |
| WE01 | words | B more than A with twice: 2n + 5 | none | none (complete) |  | pass |
| WE02 | words | any one letter when the words name none, in either order | none | none (complete) |  | pass |
| WE03 | words | the numbers swapped: a first line that does not match the words | line 1 | line 1 (wrong) |  | pass |
| WE04 | words | the product of A and B, then a comma: (4n) − 7 | none | none (complete) |  | pass |
| WE05 | words | the comma keeps 4(n − 7) out | line 1 | line 1 (wrong) |  | pass |
| WE06 | words | B less than A is A − B, the letter named | none | none (complete) |  | pass |
| WE07 | words | less than written in the order said: less-than-order | line 1 | line 1 (wrong) | less-than-order | pass |
| WE08 | words | the letter the words name is the one to use | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| WE09 | words | B subtracted from A is A − B | none | none (complete) |  | pass |
| WE10 | words | subtracted from written in the order said: less-than-order | line 1 | line 1 (wrong) | less-than-order | pass |
| WE11 | words | B fewer than A | line 1 | line 1 (wrong) | less-than-order | pass |
| WE12 | words | the difference of A and B is A − B (not a reversed phrase): no less-than-order | line 1 | line 1 (wrong) |  | pass |
| WE13 | words | minus / decreased by keep their order | none | none (complete) |  | pass |
| WE14 | words | A plus B, A increased by B, A added to B | none | none (complete) |  | pass |
| WE15 | words | twice the sum: 2(n + 3) is finished as the words say it | none | none (complete) |  | pass |
| WE16 | words | twice the sum, multiplied out: also finished | none | none (complete) |  | pass |
| WE17 | words | line 2 checked against line 1: distributed to the first term only | line 2 | line 2 (wrong) | distribute-partial | pass |
| WE18 | words | the same value but not simplified: keep going | none | none (incomplete) |  | pass |
| WE19 | words | the sum of twice a number and 3 is 2n + 3 | none | none (complete) |  | pass |
| WE20 | words | k times A decreased by B: times holds tighter | none | none (complete) |  | pass |
| WE21 | words | the quotient of A and B, then a comma | none | none (complete) |  | pass |
| WE22 | words | half of A: 0.5n is the same | none | none (complete) |  | pass |
| WE23 | words | a third of A, A divided by k | none | none (complete) |  | pass |
| WE24 | words | the square of A, A squared | none | none (complete) |  | pass |
| WE25 | words | the square of a sum: (n + 1)^2 is finished as written | none | none (complete) |  | pass |
| WE26 | words | triple, A multiplied by B | none | none (complete) |  | pass |
| WE27 | words | A less B and number words up to twenty | none | none (complete) |  | pass |
| WE28 | words | Spanish: B más que el doble de A | none | none (complete) |  | pass |
| WE29 | words | Spanish: B menos que A, said in order: less-than-order | line 1 | line 1 (wrong) | less-than-order | pass |
| WE30 | words | Spanish: B menos que A is A − B | none | none (complete) |  | pass |
| WE31 | words | Spanish: el producto de A y B, disminuido en | none | none (complete) |  | pass |
| WE32 | words | Spanish: restado de written in the order said | line 1 | line 1 (wrong) | less-than-order | pass |
| WE33 | words | Spanish: la mitad de, al cuadrado, menos | none | none (complete) |  | pass |
| WE34 | words | Spanish: la suma de A y B, el triple de, dividido entre | none | none (complete) |  | pass |
| WE35 | words | Spanish: veces, la diferencia entre, aumentado en, por | none | none (complete) |  | pass |
| WE36 | words | a chain of equal expressions is one line | none | none (complete) |  | pass |
| WE37 | words | an equation with a number on the other side is not the expression | line 1 | line 1 (wrong) |  | pass |
| WE38 | words | refused: a phrase outside the grammar | none | n/a |  | pass |
| WE39 | words | refused: words that read two ways | none | n/a |  | pass |
| WE40 | words | refused: no number to stand for | none | n/a |  | pass |
| WE41 | words | guard: math after the words reads as before (a Simplify problem) | none | none (complete) |  | pass |
| WE42 | words | guard: Simplify problems unchanged | line 1 | line 1 (wrong) | distribute-partial | pass |
| WE43 | words | guard: Subtract A from B keeps setup-reversed-order | line 1 | line 1 (wrong) | subtract-order, sign | pass |
| WE44 | words | guard: Solve problems unchanged | none | none (complete) |  | pass |
| CL01 | classify | rational: √50 is irrational (not a perfect square) | none | none (complete) |  | pass |
| CL02 | classify | rational, in Spanish, a Spanish word (capital letter) | none | none (complete) |  | pass |
| CL03 | classify | rational: every square root called irrational, even √16, is flagged with the kind reason sentence | line 1 | line 1 (wrong) |  | pass |
| CL04 | classify | rational, in Spanish, the other word flagged | line 1 | line 1 (wrong) |  | pass |
| CL05 | classify | a repeating decimal written with "..." is rational (1/3) | none | none (complete) |  | pass |
| CL06 | classify | a repeating decimal written with parentheses, a Spanish word | none | none (complete) |  | pass |
| CL07 | classify | a repeating decimal written with a bar over the digit | line 1 | line 1 (wrong) |  | pass |
| CL08 | classify | π is irrational | line 1 | line 1 (wrong) |  | pass |
| CL09 | classify | "Classify ... as rational or irrational": a decimal that stops | none | none (complete) |  | pass |
| CL10 | classify | a sum: √2 + 3 stays irrational (num-classify-sum-product) | none | none (complete) |  | pass |
| CL11 | classify | a product that works out to a whole number: 2 · √9 = 6 is rational | line 1 | line 1 (wrong) |  | pass |
| CL12 | classify | a sum of a fraction and a decimal | none | none (complete) |  | pass |
| CL13 | classify | a product of two square roots that is a whole number: √2 · √8 = 4 | none | none (complete) |  | pass |
| CL14 | classify | work before the answer is not judged; the word on line 2 finishes it | none | none (complete) |  | pass |
| CL15 | classify | work with no word yet: not finished, asks for the word | none | none (incomplete) |  | pass |
| CL16 | classify | yes / no is not read on a question that is not yes / no | none | none (incomplete) |  | pass |
| CL17 | classify | "not rational" is not read as "rational" | none | none (incomplete) |  | pass |
| CL18 | classify | table: the outputs double each step, exponential | none | none (complete) |  | pass |
| CL19 | classify | table: "linear" for a doubling table names add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| CL20 | classify | table in Spanish: the same amount added, lineal | none | none (complete) |  | pass |
| CL21 | classify | table: neither pattern (squares) | none | none (complete) |  | pass |
| CL22 | classify | table: "exponential" for a table with neither pattern is flagged and named add-vs-multiply too: the name depends on the word written, never on the answer (else naming it would tell "neither" from the other word) | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| CL23 | classify | story: the same amount each week is linear | none | none (complete) |  | pass |
| CL24 | classify | story: doubling called linear names add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| CL25 | classify | story in Spanish: a percent each year is exponential | none | none (complete) |  | pass |
| CL26 | classify | story: the amount added each month, not the joining fee, is the reason | none | none (complete) |  | pass |
| CL27 | classify | function: an input with two outputs; "no" answers the yes / no question | none | none (complete) |  | pass |
| CL28 | classify | function: "yes" flagged | line 1 | line 1 (wrong) |  | pass |
| CL29 | classify | function: a sentence answer | none | none (complete) |  | pass |
| CL30 | classify | function: "No, it is a function" says two things and is not read | none | none (incomplete) |  | pass |
| CL31 | classify | function in Spanish: sí | none | none (complete) |  | pass |
| CL32 | classify | function in Spanish: "no es función" flagged | line 1 | line 1 (wrong) |  | pass |
| CL33 | classify | function from a table: a repeated output is fine | none | none (complete) |  | pass |
| CL34 | classify | "Classify the relation" is not a yes / no question: "no" is not read | none | none (incomplete) |  | pass |
| CL35 | classify | center: a lopsided list (40 far away) wants the median | none | none (complete) |  | pass |
| CL36 | classify | center: the mean for a lopsided list is flagged | line 1 | line 1 (wrong) |  | pass |
| CL37 | classify | center in Spanish: a balanced list wants la media | none | none (complete) |  | pass |
| CL38 | classify | spread: an outlier by the 1.5 × IQR rule wants the IQR | none | none (complete) |  | pass |
| CL39 | classify | spread in Spanish: rango intercuartil | none | none (complete) |  | pass |
| CL40 | classify | spread: a balanced list wants the standard deviation (Spanish words) | none | none (complete) |  | pass |
| CL41 | classify | spread: the IQR for a balanced list is flagged | line 1 | line 1 (wrong) |  | pass |
| CL42 | classify | the work before the answer stays unjudged: "mean = 10.4" is not the word mean | none | none (complete) |  | pass |
| CL43 | classify | a word, then its reason on the same line | none | none (complete) |  | pass |
| CL48 | classify | spread asked in Spanish, naming both choices | none | none (complete) |  | pass |
| CL49 | classify | "Which is greater, the mean or the median?" compares two values: not read as "which center fits" (was: a correct "mean" flagged) | none | n/a |  | pass |
| CL50 | classify | "Is the standard deviation or the IQR larger?" is a comparison too: not read | none | n/a |  | pass |
| CL51 | classify | a data list with the − sign (U+2212): the negatives stay negative (was: read as 1, 0, 1, 2 and median flagged) | none | none (complete) |  | pass |
| CL52 | classify | a table with the − sign (U+2212) is read (was: not a classify problem) | none | none (complete) |  | pass |
| CL53 | classify | story: "by a factor of 1.05" is exponential, factor 1.05 (was: linear, "the same amount, 05") | none | none (complete) |  | pass |
| CL54 | classify | story: "grows by a factor of 3" is exponential | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| CL55 | classify | story: a decimal is not a sentence end, the same amount is 0.5 (was: 5) | none | none (complete) |  | pass |
| CL56 | classify | story: 2.5% each year is the factor 1.025 (was: 1.05) | none | none (complete) |  | pass |
| CL57 | classify | story: each bounce 80% as high is the factor 0.8 (was: 0.2, "dropped" read as a drop of 80%) | none | none (complete) |  | pass |
| CL58 | classify | story: reaches 60% of the height before is the factor 0.6 (was: 0.4) | none | none (complete) |  | pass |
| CL59 | classify | story: "less than 10,000 people" is not the change; grows 4% is the factor 1.04 (was: 0.96) | none | none (complete) |  | pass |
| CL60 | classify | story: loses 15% of its value is still a decrease, the factor 0.85 | none | none (complete) |  | pass |
| CL61 | classify | story in Spanish: pierde el 15% de su valor, the factor 0.85 | none | none (complete) |  | pass |
| CL62 | classify | "neither linear nor exponential" answers neither (was: flagged) | none | none (complete) |  | pass |
| CL63 | classify | "it's not linear or exponential" answers neither (was: flagged) | none | none (complete) |  | pass |
| CL64 | classify | "the median is better than the mean" chooses the median (was: read as mean and flagged) | none | none (complete) |  | pass |
| CL65 | classify | guard: "the mean is better than the median" chooses the mean, flagged | line 1 | line 1 (wrong) |  | pass |
| CL66 | classify | "La mediana es mejor que la media" chooses la mediana | none | none (complete) |  | pass |
| CL67 | classify | "It can't be rational" is a negation like "not rational": not read, never flagged (was: flagged as rational) | none | none (incomplete) |  | pass |
| CL68 | classify | √0 · √2 is 0, rational (was: √0 read as 1, irrational) | none | none (complete) |  | pass |
| CL69 | classify | √0 is the whole number 0 (was: "the whole number 1") | none | none (complete) |  | pass |
| CL70 | classify | a false number statement in the work is flagged as in every other problem (was: side, solved alone) | line 1 | line 1 (wrong) |  | pass |
| CL71 | classify | false differences in a table's work line are flagged | line 1 | line 1 (wrong) |  | pass |
| CL72 | classify | guard: true differences in a work line stay side work | none | none (complete) |  | pass |
| CL73 | classify | guard: an approximate value with ≈ or "..." in the work is not judged | none | none (complete) |  | pass |
| CL74 | classify | "linear" for a table with neither pattern is named add-vs-multiply, as it is for an exponential table | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| CL75 | classify | "Is the relation {(...)} a function?" with the set before the question words is read (was: not read) | none | none (complete) |  | pass |
| CL76 | classify | "Which measure of central tendency is best?" is read | none | none (complete) |  | pass |
| CL77 | classify | "an irrational number" answers irrational (was: side) | none | none (complete) |  | pass |
| CL78 | classify | 0.12112111... is the textbook pattern that never repeats: not read as a repeating decimal (was: rational, 109009/900000) | none | n/a |  | pass |
| CL79 | classify | guard: 0.1666... still repeats (rational) | none | none (complete) |  | pass |
| SQ1 | classify | sequence: the same number added each time is arithmetic (was: not read) | none | none (complete) |  | pass |
| SQ2 | classify | sequence: the same number multiplied each time is geometric | none | none (complete) |  | pass |
| SQ3 | classify | sequence: "arithmetic" for a list that is multiplied is named add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| SQ4 | classify | sequence: going down by the same number is still arithmetic | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| SQ5 | classify | sequence: halving is geometric, the ratio as a fraction | none | none (complete) |  | pass |
| SQ5b | classify | sequence: a list with decimals gives the difference as a decimal | none | none (complete) |  | pass |
| SQ6 | classify | sequence in Spanish, a Spanish word with its accent | none | none (complete) |  | pass |
| SQ7 | classify | sequence in Spanish, the other word flagged | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| SQ8 | classify | sequence: squares are neither; "neither" is always an answer | none | none (complete) |  | pass |
| SQ9 | classify | sequence: "arithmetic" for a list with neither pattern is named too, so the name never tells the answer | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| SQ10 | classify | sequence: work with no word yet asks for the word | none | none (incomplete) |  | pass |
| SQ11 | classify | sequence: false work is flagged | line 1 | line 1 (wrong) |  | pass |
| SQ12 | classify | "Classify the sequence ... as arithmetic or geometric" is read | none | none (complete) |  | pass |
| SQ13 | classify | the same number every time is both (difference 0, ratio 1): not asked | none | n/a |  | pass |
| SQ14 | classify | two terms show no pattern: not asked | none | n/a |  | pass |
| SQ15 | classify | guard: a geometric sequence whose formula is asked for is still a writing problem | none | none (complete) |  | pass |
| CL44 | classify | guard: Simplify √50 is still a Simplify problem | none | none (complete) |  | pass |
| CL45 | classify | guard: Evaluate 1/3 + 0.5 is still a number problem | none | none (complete) |  | pass |
| CL46 | classify | guard: Solve is unchanged | none | none (complete) |  | pass |
| CL47 | classify | guard: Simplify 2 · √9 is unchanged | line 1 | line 1 (wrong) |  | pass |
| RD1 | rounding | the Regents form: both roots to the nearest hundredth, one line | none | none (complete) |  | pass |
| RD2 | rounding | the roots in the other order, with = | none | none (complete) |  | pass |
| RD3 | rounding | the formula filled in exactly, then the rounded roots | none | none (complete) |  | pass |
| RD4 | rounding | the exact roots on a rounded problem are never flagged, and not the answer yet (Step A1; was: complete) | none | none (incomplete) |  | pass |
| RD5 | rounding | one root off by one in the last place (0.57 for 0.5616): reason rounding, named rounding-precision | line 2 | line 2 (wrong) | rounding-place | pass |
| RD6 | rounding | rounded to the tenth when the hundredth is asked: reason rounding | line 1 | line 1 (wrong) | rounding-place | pass |
| RD7 | rounding | guard: a value far from a root is not a rounding slip (the exact verdict stays) | line 1 | line 1 (wrong) |  | pass |
| RD8 | rounding | intermediate rounding still flagged: √17 written as 4.12 on a line before the end stays wrong, tag rounded-early | line 1 | line 1 (wrong) | rounded-early | pass |
| RD9 | rounding | guard: only one rounded root of two is not the answer | line 1 | line 1 (wrong) |  | pass |
| RD10 | rounding | guard: no rounding phrase, so the rounded roots are not the answer (exact only, as before) | line 1 | line 1 (wrong) | exact-needed | pass |
| RD11 | rounding | no rounding phrase: ≈ is read as = (trial step 2; it was unreadable, with a message about a missing number), so the rounded answer is named as a rounding slip and is not the answer | line 1 | line 1 (wrong) | exact-needed | pass |
| RD12 | rounding | guard: no rounding phrase on a number-only problem: 0.83 for 2.5 ÷ 3 stays wrong | line 1 | line 1 (wrong) |  | pass |
| RD13 | rounding | a number-only problem: the setup, then a bare rounded number | none | none (complete) |  | pass |
| RD14 | rounding | a number-only problem: "2.5 ÷ 3 ≈ 0.83" on one line (≈ read, the left side is the exact value) | none | none (complete) |  | pass |
| RD15 | rounding | within half a hundredth: 0.833 is kept to more places, so it is fine and not rounded yet (Step A1; was: complete) | none | none (incomplete) |  | pass |
| RD16 | rounding | just outside half a hundredth (0.825 for 0.8333): reason rounding | line 2 | line 2 (wrong) | rounding-place | pass |
| RD17 | rounding | off by one in the last place (0.84): reason rounding | line 1 | line 1 (wrong) | rounding-place | pass |
| RD18 | rounding | the exact value 5/6 on a rounded number-only problem is never flagged, and not the answer yet (Step A1; was: complete) | none | none (incomplete) |  | pass |
| RD19 | rounding | a story with a numeric target: the setup line, then the rounded answer | none | none (complete) |  | pass |
| RD20 | rounding | a linear equation: the exact line, then x ≈ to the hundredth | none | none (complete) |  | pass |
| RD21 | rounding | intermediate rounding: x ≈ 62.15 on a line before the end is checked exactly | line 1 | line 1 (wrong) | rounded-early | pass |
| RD22 | rounding | to the nearest tenth: within half a tenth (3.66 for 3.667) is not flagged, and not rounded to the tenth yet (Step A1; was: complete) | none | none (incomplete) |  | pass |
| RD23 | rounding | to the nearest tenth: 3.6 for 3.667 is outside half a tenth (cut off, not rounded) | line 2 | line 2 (wrong) | rounding-place | pass |
| RD24 | rounding | to the nearest whole number | none | none (complete) |  | pass |
| RD25 | rounding | to 2 decimal places | none | none (complete) |  | pass |
| RD26 | rounding | x = ± a rounded number | none | none (complete) |  | pass |
| RD27 | rounding | a square root to the nearest tenth | none | none (complete) |  | pass |
| RD28 | rounding | a standard-deviation shape (extension 13 will give the target): s ≈ 3.61 after the exact steps | none | none (complete) |  | pass |
| RD29 | rounding | "Round 62.1504 to the nearest hundredth": the rounded number is the answer | none | none (complete) |  | pass |
| RD30 | rounding | "Round 62.1504 …": the number as given is not rounded yet (keep going) | none | none (incomplete) |  | pass |
| RD31 | rounding | "Round 62.1504 …": 62.16 is off by one in the last place | line 1 | line 1 (wrong) | rounding-place | pass |
| RD32 | rounding | Spanish: "Redondea a la centésima", the roots joined with "o" | none | none (complete) |  | pass |
| RD33 | rounding | Spanish: "con dos decimales" | none | none (complete) |  | pass |
| RD34 | rounding | Spanish: "al entero más cercano" | none | none (complete) |  | pass |
| RD35 | rounding | Spanish: "Redondea 62.1504 a la centésima más cercana" | none | none (complete) |  | pass |
| RD36 | rounding | Spanish: off by one in the last place | line 1 | line 1 (wrong) | rounding-place | pass |
| RD37 | rounding | a story whose hidden equation is rounded: the answer alone is not the equation yet | none | none (need-equation) |  | pass |
| RD38 | rounding | guard: an inequality with a rounding phrase stays exact (no list of numbers to round) | none | none (complete) |  | pass |
| RD39 | rounding | the answer text holds the exact form and the rounded form (the leak guard protects both) | none | none (empty) |  | pass |
| RD40 | rounding | "Solve for x: … Round …" is read (the rounding reader runs before the literal one) | none | none (complete) |  | pass |
| RD41 | rounding | the Regents formula form "Solve for x: … Express the answer to the nearest hundredth." | none | none (complete) |  | pass |
| RD42 | rounding | "Solve for x to the nearest tenth: …" (the phrase before the equation) | none | none (complete) |  | pass |
| RD43 | rounding | "Solve … algebraically for x, to the nearest hundredth." | none | none (complete) |  | pass |
| RD44 | rounding | Spanish "redondea al centésimo más cercano" (masculine place word) | none | none (complete) |  | pass |
| RD45 | rounding | the calculator value, then the rounded answer: both lines accepted | none | none (complete) |  | pass |
| RD46 | rounding | the formula, the calculator values, then the rounded roots | none | none (complete) |  | pass |
| RD47 | rounding | the rounded answer copied down a second time | none | none (complete) |  | pass |
| RD48 | rounding | guard: a value rounded too far before the end (3.3 for a hundredth) keeps rounded-early | line 1 | line 1 (wrong) | rounded-early | pass |
| RD49 | rounding | the calculator value, then a last line off in the last place: reason rounding on the last line | line 2 | line 2 (wrong) | rounding-place | pass |
| RD50 | rounding | "Round 2/3 to the nearest hundredth": 0.666 is cut off, not rounded | line 1 | line 1 (wrong) | rounding-place | pass |
| RD51 | rounding | "Round 62.1504 to the nearest tenth": 62.15 is not rounded to the tenth | line 1 | line 1 (wrong) | rounding-place | pass |
| RD52 | rounding | "Round 45 to the nearest ten": a 5 rounds up, so 40 is not it | line 1 | line 1 (wrong) | rounding-place | pass |
| RD53 | rounding | "Round 45 to the nearest ten": 50 | none | none (complete) |  | pass |
| RD54 | rounding | "Round sqrt(20) to the nearest tenth": 4.47 has one place too many | line 1 | line 1 (wrong) | rounding-place | pass |
| RD55 | rounding | a money answer with a dollar sign | none | none (complete) |  | pass |
| RD56 | rounding | a function value rounded: f(10) = 671.96 after the exact line | none | none (complete) |  | pass |
| RD57 | rounding | a function value with ≈, to the nearest dollar | none | none (complete) |  | pass |
| RD58 | rounding | a function value off in the last place | line 1 | line 1 (wrong) | rounding-place | pass |
| RD59 | rounding | Spanish function value rounded | none | none (complete) |  | pass |
| RD60 | rounding | solve f(x) = 9, rounded | none | none (complete) |  | pass |
| RD61 | rounding | a vertex problem that asks to round is refused (exact answers here) | none | n/a |  | pass |
| RD62 | rounding | an exponential function that asks to round is refused | none | n/a |  | pass |
| RD63 | rounding | vertex form with a rounding phrase is refused | none | n/a |  | pass |
| A1-1 | rounding | one place too many: 3.33 to the nearest tenth is not flagged and not finished (was: complete, with the note "rounded to the nearest tenth") | none | none (incomplete) |  | pass |
| A1-2 | rounding | padded: 3.30 to the nearest tenth is not flagged and not finished (was: complete) | none | none (incomplete) |  | pass |
| A1-3 | rounding | two places too many: 3.333 to the nearest tenth (was: complete) | none | none (incomplete) |  | pass |
| A1-4 | rounding | "Round 62.1504 to the nearest hundredth": the padded 62.150 is not written to the hundredth (was: complete) | none | none (incomplete) |  | pass |
| A1-5 | rounding | guard: 3.3 is written to the tenth, so it finishes the work and carries the note | none | none (complete) |  | pass |
| A1-6 | rounding | guard: 3.4 for 3.333 is off in the last place: still flagged, reason rounding | line 1 | line 1 (wrong) | rounding-place | pass |
| A1-7 | rounding | the exact value 10/3 is treated like 3.33: not flagged, not the answer yet (was: complete) | none | none (incomplete) |  | pass |
| A1-8 | rounding | the exact value, the calculator value, then the answer: finished, and only the last line carries the note | none | none (complete) |  | pass |
| A1-9 | rounding | the rounded answer, then a longer value under it: the last line decides (was: complete) | none | none (incomplete) |  | pass |
| A1-10 | rounding | the bare number of a check-up answer: 3.33 alone (was: complete) | none | none (incomplete) |  | pass |
| A1-11 | rounding | an exact decimal with a place too many: 3.25 when the tenth is asked (was: complete) | none | none (incomplete) |  | pass |
| A1-12 | rounding | guard: the exact answer already sits at the place (2.5 to the tenth): finished | none | none (complete) |  | pass |
| A1-13 | rounding | guard: rounding changes nothing, so the exact 5/2 is still the answer | none | none (complete) |  | pass |
| A1-14 | rounding | the exact answer padded past the place: 2.50 when the tenth is asked (was: complete) | none | none (incomplete) |  | pass |
| A1-15 | rounding | guard: a zero at the end may be left off (3 for 3.0 to the tenth) | none | none (complete) |  | pass |
| A1-16 | rounding | guard: 3.0 to the tenth | none | none (complete) |  | pass |
| A1-17 | rounding | to the nearest whole number: 7.0 is padded (was: complete) | none | none (incomplete) |  | pass |
| A1-18 | rounding | to the nearest whole number: 6.7 is rounded to the tenth, within half of one (was: complete) | none | none (incomplete) |  | pass |
| A1-19 | rounding | to the nearest ten: 47 for 46.67 is within half of ten but not a ten (was: complete) | none | none (incomplete) |  | pass |
| A1-20 | rounding | guard: to the nearest ten, 50 | none | none (complete) |  | pass |
| A1-21 | rounding | two roots, one of them left with a place too many (was: complete) | none | none (incomplete) |  | pass |
| A1-22 | rounding | x = ±2.24 to the nearest tenth (was: complete) | none | none (incomplete) |  | pass |
| A1-23 | rounding | the exact roots ±√5 on a rounded problem (was: complete) | none | none (incomplete) |  | pass |
| A1-24 | rounding | a function value with a place too many (was: complete) | none | none (incomplete) |  | pass |
| A1-25 | rounding | a money answer with a place too many (was: complete) | none | none (incomplete) |  | pass |
| A1-26 | rounding | "2.5 ÷ 3 ≈ 0.833" on one line (was: complete) | none | none (incomplete) |  | pass |
| A1-27 | rounding | Spanish: 3.33 a la décima (was: complete) | none | none (incomplete) |  | pass |
| A1-28 | rounding | guard: Spanish, 3.3 a la décima | none | none (complete) |  | pass |
| A1-29 | rounding | "Round 62.1504 to the nearest tenth": the padded 62.20 (was: complete) | none | none (incomplete) |  | pass |
| A1-30 | rounding | "Round 45 to the nearest ten": 50.0 is padded (was: complete) | none | none (incomplete) |  | pass |
| A1-31 | rounding | guard: a story still asks for its equation first, whatever the places of the answer | none | none (need-equation) |  | pass |
| A1-32 | rounding | a story with its equation, then the answer padded (was: complete) | none | none (incomplete) |  | pass |
| A1-33 | rounding | guard: the calculator value before the answer carries no note (RD45: both lines accepted) | none | none (complete) |  | pass |
| A1-34 | rounding | guard: exactly halfway (3.25 to the tenth), the lower neighbour is still within half of the place and written to it: accepted as before | none | none (complete) |  | pass |
| A1-35 | rounding | guard: an inequality with a rounding phrase stays exact, padded or not (RD38: no list of numbers to round) | none | none (complete) |  | pass |
| A1-36 | rounding | guard: no rounding phrase, so nothing changes: the exact answer finishes | none | none (complete) |  | pass |
| A1b-1 | rounding | words after the rounded answer: the answer is not flagged; the words are a line the checker cannot read (was: line 2 flagged, rounded-early) | unreadable line 3 | unreadable line 3 (unreadable) |  | pass |
| A1b-2 | rounding | a check line after the rounded answer is side work, and the work is finished (was: line 2 flagged) | none | none (complete) |  | pass |
| A1b-3 | rounding | the rounded answer alone, then its check (was: line 1 flagged) | none | none (complete) |  | pass |
| A1b-4 | rounding | guard: the same answer written again after it (both lines are rounded numbers) | none | none (complete) |  | pass |
| A1b-5 | rounding | guard: words the checker takes as a note after the answer already worked | none | none (complete) |  | pass |
| A1b-6 | rounding | guard: 3.4 is still flagged, reason rounding | line 2 | line 2 (wrong) | rounding-place | pass |
| A1b-7 | rounding | 3.4 with words after it: the same line is flagged, now as the rounding slip it is (was: reason changes-solutions, tag rounded-early) | line 2 | line 2 (wrong) | rounding-place | pass |
| A1b-8 | rounding | guard: an unrounded line in the middle, then the rounded answer | none | none (complete) |  | pass |
| A1b-9 | rounding | guard: x = 3.33, then x = 3.3 | none | none (complete) |  | pass |
| A1b-10 | rounding | guard: x = 3.3, then x = 3.33 (un-rounding after the answer). By the follows rule 3.33 keeps 3.3 (within half a tenth), so it is no slip; the last line of numbers is the answer, so: now round (as A1-9) | none | none (incomplete) |  | pass |
| A1b-11 | rounding | an answer with a place too many, then words: not flagged; the words are the line to fix first (was: line 1 flagged) | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| A1b-12 | rounding | an answer with a place too many, then its check: the check is side work and the answer still needs rounding (was: line 1 flagged) | none | none (incomplete) |  | pass |
| A1b-13 | rounding | a check that is not true, after the rounded answer: the check is the flagged line, not the answer (was: line 2 flagged, rounded-early) | line 3 | line 3 (wrong) |  | pass |
| A1b-14 | rounding | an equation that is not true to the problem, after the rounded answer: flagged on its own line (was: line 2 flagged) | line 3 | line 3 (wrong) |  | pass |
| A1b-15 | rounding | guard: a correct exact step after a rounded value still means it was rounded early (RD21) | line 2 | line 2 (wrong) | rounded-early | pass |
| A1b-16 | rounding | guard: another number line after the answer is still read with it, as before (x = 4 is no rounding of 10/3) | line 2 | line 2 (wrong) | rounded-early | pass |
| A1b-17 | rounding | guard: a side calculation with a rounded result BEFORE the answer is still flagged as false arithmetic (not part of this step) | line 2 | line 2 (wrong) |  | pass |
| A1b-18 | rounding | a story: the equation, the rounded answer, then the answer in a sentence (was: line 2 flagged) | none | none (complete) |  | pass |
| A1b-19 | rounding | a story: the rounded answer and a sentence, no equation yet: the equation is asked for (was: line 1 flagged) | none | none (need-equation) |  | pass |
| A1b-20 | rounding | a number-only problem: words after the rounded answer (was: line 2 flagged) | unreadable line 3 | unreadable line 3 (unreadable) |  | pass |
| A1b-21 | rounding | a number-only problem: other arithmetic after the answer is flagged on its own line, as on any Simplify problem, not the answer (was: line 2 flagged) | line 3 | line 3 (wrong) |  | pass |
| A1b-22 | rounding | "Round sqrt(20) to the nearest tenth": the calculator value, the answer, then words (was: line 1 flagged) | unreadable line 3 | unreadable line 3 (unreadable) |  | pass |
| A1b-23 | rounding | "Round sqrt(20) …": 4.47 then words is still the rounding slip, on its own line (was: line 1, the calculator value, flagged) | line 2 | line 2 (wrong) | rounding-place | pass |
| A1b-24 | rounding | a function value, then words (was: line 1 flagged) | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| A1b-25 | rounding | two rounded roots, then a check of one of them (was: line 1 flagged) | none | none (complete) |  | pass |
| A1b-26 | rounding | Spanish: words after the rounded answer (was: line 1 flagged) | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| A1b-27 | rounding | a check, then words, after the answer: the check is side work, the words are the line to fix (was: line 1 flagged) | unreadable line 3 | unreadable line 3 (unreadable) |  | pass |
| A1b-28 | rounding | guard: no rounding phrase, so nothing changes: a rounded value after the exact answer is set apart and words after it are a line to fix | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| VF1 | vertex | completing the square, finished at the vertex form | none | none (complete) |  | pass |
| VF2 | vertex | the expanded form is equal but not finished | none | none (incomplete) |  | pass |
| VF3 | vertex | one squared group but two numbers: not finished yet | none | none (incomplete) |  | pass |
| VF4 | vertex | f(x) with a number in front, finished at 2(x + 2)² − 7 | none | none (complete) |  | pass |
| VF5 | vertex | the both-sides way with y kept on the left | none | none (complete) |  | pass |
| VF6 | vertex | Spanish problem | none | none (complete) |  | pass |
| VF7 | vertex | "Complete the square to write …", the answer with no y = | none | none (complete) |  | pass |
| VF8 | vertex | b used where half of b belongs: (x − 6)² | line 1 | line 1 (wrong) | complete-square-half | pass |
| VF9 | vertex | b² added where (b/2)² belongs, in the middle form | line 1 | line 1 (wrong) | complete-square-half | pass |
| VF10 | vertex | the square completed but nothing taken away | line 1 | line 1 (wrong) | complete-square-unbalanced | pass |
| VF11 | vertex | h with its sign flipped is a sign slip, never factors solved with the sign flipped | line 1 | line 1 (wrong) | sign | pass |
| VF12 | vertex | = 0 added: turned into an equation | line 1 | line 1 (wrong) | changed-type | pass |
| VF13 | vertex | the vertex as a point | none | none (complete) |  | pass |
| VF14 | vertex | "vertex (3, 5)" | none | none (complete) |  | pass |
| VF15 | vertex | "(3,5)" with no space | none | none (complete) |  | pass |
| VF16 | vertex | "x = 3, y = 5" on one line | none | none (complete) |  | pass |
| VF17 | vertex | x and y on two lines | none | none (complete) |  | pass |
| VF18 | vertex | x alone: keep going to the point | none | none (incomplete) |  | pass |
| VF19 | vertex | the point read with the sign of h flipped | line 1 | line 1 (wrong) | vertex-sign | pass |
| VF20 | vertex | k with its sign flipped is a sign slip | line 1 | line 1 (wrong) | sign | pass |
| VF21 | vertex | x = −3 for (x − 3)² | line 1 | line 1 (wrong) | vertex-sign | pass |
| VF22 | vertex | both parts on one line | none | none (complete) |  | pass |
| VF23 | vertex | both parts on two lines | none | none (complete) |  | pass |
| VF24 | vertex | the point alone when the word is asked too | none | none (incomplete) |  | pass |
| VF25 | vertex | minimum for a parabola that opens down | line 2 | line 2 (wrong) |  | pass |
| VF26 | vertex | the word alone | none | none (complete) |  | pass |
| VF27 | vertex | Spanish problem and word | none | none (complete) |  | pass |
| VF28 | vertex | standard form: x = −b/(2a) worked out, y not yet a plain number | none | none (incomplete) |  | pass |
| VF29 | vertex | standard form, the point with a flipped sign: a sign slip (no vertex form to read) | line 1 | line 1 (wrong) | sign | pass |
| VF30 | vertex | guard: solving the same quadratic is unchanged | none | none (complete) |  | pass |
| VF31 | vertex | guard: Simplify still wants the parentheses multiplied out | none | none (incomplete) |  | pass |
| VF32 | vertex | guard: Simplify finished at the expanded form | none | none (complete) |  | pass |
| VF33 | vertex | guard: solving by completing the square is unchanged | none | none (complete) |  | pass |
| VF34 | vertex | a negative number in front | none | none (complete) |  | pass |
| VF35 | vertex | the square written as a product is not the vertex form yet | none | none (incomplete) |  | pass |
| VF36 | vertex | a fraction vertex written as decimals | none | none (complete) |  | pass |
| VF37 | vertex | the parentheses set to zero, then x, then the point | none | none (complete) |  | pass |
| VF38 | vertex | the parentheses set to zero with the sign flipped: vertex-sign | line 1 | line 1 (wrong) | vertex-sign | pass |
| VF39 | vertex | guard: the whole function set to zero still changes the problem | line 1 | line 1 (wrong) | changed-type | pass |
| VF40 | vertex | f(3) worked out on a function-head problem | none | none (complete) |  | pass |
| VF41 | vertex | f(3) with the sign of k flipped | line 2 | line 2 (wrong) | sign | pass |
| VF42 | vertex | half of b used rightly but h taken away where h² belongs: not complete-square-half | line 1 | line 1 (wrong) | complete-square-take-away | pass |
| VF43 | vertex | a ≠ 1: h² taken away where a·h² belongs (middle form) | line 2 | line 2 (wrong) | complete-square-take-away | pass |
| VF44 | vertex | a ≠ 1: h² taken away where a·h² belongs (vertex form) | line 1 | line 1 (wrong) | complete-square-take-away | pass |
| VF45 | vertex | negative a: −(x − 2)² − 3 for −x² + 4x + 1 (the sign of a·h²) | line 1 | line 1 (wrong) | complete-square-take-away | pass |
| VF46 | vertex | a two-sentence question: "What is the vertex …? Is it a maximum or a minimum?" | none | none (complete) |  | pass |
| VF47 | vertex | Spanish two-sentence question | none | none (complete) |  | pass |
| EXA1 | exponential | the function written as y = a(b)^x is finished | none | none (complete) |  | pass |
| EXA2 | exponential | f(x) = 6 · 3^x is finished too | none | none (complete) |  | pass |
| EXA3 | exponential | the bare expression 6(3)^x is a one-line final answer | none | none (complete) |  | pass |
| EXA4 | exponential | side lines for b and a, then the function | none | none (complete) |  | pass |
| EXA5 | exponential | b = 3 alone is right but not finished | none | none (incomplete) |  | pass |
| EXA6 | exponential | an equivalent function that is not a(b)^x yet is right, not finished | none | none (incomplete) |  | pass |
| EXA7 | exponential | the difference 12 used as the factor: add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| EXA8 | exponential | the start and the factor swapped: rate-start-swap | line 1 | line 1 (wrong) | rate-start-swap | pass |
| EXA9 | exponential | a straight line through the points: add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| EXA10 | exponential | b named as the difference: add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| EXA11 | exponential | a false division on the side is arithmetic | line 1 | line 1 (wrong) |  | pass |
| EXA12 | exponential | a table: finished at y = 5(2)^x | none | none (complete) |  | pass |
| EXA13 | exponential | points two steps apart: 3b^2 = 12 and b = 2 are right steps | none | none (complete) |  | pass |
| EXA14 | exponential | a story with the letter it names | none | none (complete) |  | pass |
| EXA15 | exponential | a percent story: the rate used as the factor | line 1 | line 1 (wrong) | growth-factor-rate | pass |
| EXA16 | spanish | the doubling story in Spanish | none | none (complete) |  | pass |
| EXA17 | spanish | two points in Spanish | none | none (complete) |  | pass |
| EXA18 | exponential | a geometric sequence, a_n written with an underscore | none | none (complete) |  | pass |
| EXA19 | exponential | aₙ with a subscript and a dot for times | none | none (complete) |  | pass |
| EXA20 | exponential | a(n) as the name | none | none (complete) |  | pass |
| EXA21 | exponential | an as the name | none | none (complete) |  | pass |
| EXA22 | exponential | r on the side, then the formula | none | none (complete) |  | pass |
| EXA23 | exponential | n for n − 1: not the sequence (its catalog entry since the November 2026 review, RS16) | line 1 | line 1 (wrong) | n-not-n-minus-1 | pass |
| EXA24 | exponential | the difference 4 as the ratio: add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| EXA25 | exponential | an arithmetic formula for a geometric sequence: add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| EXA26 | exponential | first term and ratio swapped: rate-start-swap | line 1 | line 1 (wrong) | rate-start-swap | pass |
| EXA27 | exponential | a recursive rule when the explicit formula is asked: right, not finished | none | none (incomplete) |  | pass |
| EXA28 | exponential | a recursive formula on one line | none | none (complete) |  | pass |
| EXA29 | exponential | a recursive formula with subscripts on two lines | none | none (complete) |  | pass |
| EXA30 | exponential | the rule without the first term is not finished | none | none (incomplete) |  | pass |
| EXA31 | exponential | the explicit formula when a recursive one is asked: right, not finished | none | none (incomplete) |  | pass |
| EXA32 | exponential | a recursive rule that adds the difference: add-vs-multiply | line 2 | line 2 (wrong) | add-vs-multiply | pass |
| EXA33 | exponential | another letter than the problem's | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| EXA34 | exponential | guard: an exponential equation is still solved as before | none | none (complete) |  | pass |
| EXA35 | exponential | guard: a number-only power is still simplified to one number | none | none (complete) |  | pass |
| EXA36 | exponential | guard: Simplify 6(3)^x keeps its old reading (not a problem that asks for a function) | none | none (incomplete) |  | pass |
| EXA37 | exponential | guard: a growth equation from a story keeps its old reading | none | none (complete) |  | pass |
| EXA38 | exponential | a side line written as a chain, b = 6/3 = 2, is read part by part (was refused as a mixed chain) | none | none (complete) |  | pass |
| EXA39 | exponential | a function chain y = 3(2)^x = 3 · 2^x is finished | none | none (complete) |  | pass |
| EXA40 | exponential | a chain whose last part is off is a wrong line, not a mixed chain | line 1 | line 1 (wrong) | add-vs-multiply, rate-start-swap | pass |
| EXA41 | exponential | a recursive formula with its domain note "for n ≥ 2" is finished | none | none (complete) |  | pass |
| EXA42 | exponential | the domain note after a comma (", n ≥ 2") is read too | none | none (complete) |  | pass |
| EXA43 | exponential | a recursive rule written for the next term, a_(n + 1) = 2a_n, is finished | none | none (complete) |  | pass |
| EXA44 | exponential | a_(n + 1) = a_n + 3 adds the difference: add-vs-multiply | line 1 | line 1 (wrong) | add-vs-multiply | pass |
| EXA45 | exponential | three points that fit one function are read (was refused) | none | none (complete) |  | pass |
| EXA46 | exponential | two steps apart, the ratio 4 used with no root taken: ratio-not-root | line 1 | line 1 (wrong) | ratio-not-root | pass |
| EXA47 | exponential | a story that counts "after t years" uses the letter t (was "use x") | none | none (complete) |  | pass |
| FN01 | function | Find f(3): the value written as f(3) = 2(3) + 1, then f(3) = 7 | none | none (complete) |  | pass |
| FN02 | function | Find f(3): just the value, as a one-line answer | none | none (complete) |  | pass |
| FN03 | function | a number chain on one line, part by part | none | none (complete) |  | pass |
| FN04 | function | stopped before one number: keep going | none | none (incomplete) |  | pass |
| FN05 | function | an arithmetic slip in the value: arithmetic | line 2 | line 2 (wrong) |  | pass |
| FN06 | function | a sign slip while putting the number in: sign-slip | line 1 | line 1 (wrong) | sign | pass |
| FN07 | function | a slip inside a chain is flagged on its line | line 1 | line 1 (wrong) |  | pass |
| FN08 | function | func-evaluate in its natural form: "Evaluate f(3) for f(x) = …" | none | none (complete) |  | pass |
| FN09 | function | "If f(x) = …, find f(−2)": squaring the negative wrong is named | line 2 | line 2 (wrong) | sign, negative-square | pass |
| FN10 | function | Spanish: "Halla f(3)" | none | none (complete) |  | pass |
| FN11 | function | Find x when f(x) = 5: a Solve problem; f(x) = 5 as a line is the equation | none | none (complete) |  | pass |
| FN12 | function | Find x when f(x) = 5: the term moved without its sign | line 2 | line 2 (wrong) | move-term-sign | pass |
| FN13 | function | vertical: g(x) = f(x) + 3 finished at g(x) = 2x + 4 | none | none (complete) |  | pass |
| FN14 | function | vertical, down: g(x) = f(x) − 5 in one line | none | none (complete) |  | pass |
| FN15 | function | vertical: not combined yet, keep going | none | none (incomplete) |  | pass |
| FN16 | function | horizontal: g(x) = f(x + 2) → 2(x + 2) + 1 → 2x + 5, lines checked as expressions in x | none | none (complete) |  | pass |
| FN17 | function | horizontal shift written the other way (2(x − 2) + 1 for f(x + 2)): shift-direction | line 1 | line 1 (wrong) | shift-direction | pass |
| FN18 | function | shift-direction for f(x − 3) written as f(x + 3), as the first line | line 1 | line 1 (wrong) | shift-direction | pass |
| FN19 | function | horizontal: the 2 multiplied only x: distribute-partial, not shift-direction | line 2 | line 2 (wrong) | distribute-partial | pass |
| FN20 | function | stretch: g(x) = 3f(x) with the 3 on only part of the rule: distribute-partial | line 2 | line 2 (wrong) | distribute-partial | pass |
| FN21 | function | stretch: g(x) = f(2x) finished at 4x + 1 | none | none (complete) |  | pass |
| FN22 | function | Spanish "Escribe g(x)", the letters h and p, and a restated rule as a side line | none | none (complete) |  | pass |
| FN23 | function | find k: g(0) = f(0) + k with g(0) = 6, a Solve in k | none | none (complete) |  | pass |
| FN24 | function | find k: f(0) = 1 worked out on the side, then the answer | none | none (complete) |  | pass |
| FN25 | function | find k: a false value on the side (f(0) = 2) is a false number line: arithmetic | line 1 | line 1 (wrong) |  | pass |
| FN26 | function | graph effect, English: "up 3" for f(x) + 3 | none | none (complete) |  | pass |
| FN27 | function | graph effect: "down 3" for f(x) + 3 is a sign slip | line 1 | line 1 (wrong) | sign | pass |
| FN28 | function | graph effect: "right 2" for f(x + 2) is shift-direction | line 1 | line 1 (wrong) | shift-direction | pass |
| FN29 | function | graph effect in a sentence: "shifted 2 units to the left" | none | none (complete) |  | pass |
| FN30 | function | graph effect, Spanish question and answer: "se mueve 4 unidades hacia abajo" | none | none (complete) |  | pass |
| FN31 | function | graph effect, Spanish: "izquierda 1" for f(x + 1) | none | none (complete) |  | pass |
| FN32 | function | graph effect: "stretched by 3" for 3f(x) | none | none (complete) |  | pass |
| FN33 | function | graph effect, Spanish: "comprimida por 1/2" for (1/2)f(x) | none | none (complete) |  | pass |
| FN34 | function | graph effect: a phrase outside the vocabulary is unreadable with its own message | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| FN40 | function | a verb first, the rules after: "Simplifica g(x) para …" (the worked-example form) | none | none (complete) |  | pass |
| FN41 | function | compare: the number first ("3 right") reads too, for f(x − 3) | none | none (complete) |  | pass |
| FN42 | function | compare: the wrong axis ("horizontally stretched by 3" for 3f(x)) is a wrong line, shift-axis-swap (was accepted) | line 1 | line 1 (wrong) | shift-axis-swap | pass |
| FN43 | function | compare: "vertical shift left 2" for f(x + 2) names the wrong axis | line 1 | line 1 (wrong) | shift-axis-swap | pass |
| FN44 | function | compare: the right axis named is still right ("stretched vertically by a factor of 3") | none | none (complete) |  | pass |
| FN45 | function | a first line equal to f(x + 2) for f(x − 2) with a negative x-coefficient is distribute-negative, not shift-direction | line 1 | line 1 (wrong) | distribute-negative | pass |
| FN46 | function | a value that does not exist (f(0) for 1/x) is not read (was read with the answer "null") | none | n/a |  | pass |
| FN47 | function | compare: for a line, "left 2" is the same graph as up 4 (f(x) = 2x) | none | none (complete) |  | pass |
| FN48 | function | compare: "compressed by 2" names (1/2)f(x) too | none | none (complete) |  | pass |
| FN49 | function | compare: a number written as a word ("left two") | none | none (complete) |  | pass |
| FN50 | function | compare, Spanish, the question first and the rules after "si" | none | none (complete) |  | pass |
| FN51 | function | compare: for x², "left 2" is not the same graph as up 4 | line 1 | line 1 (wrong) |  | pass |
| FN35 | function | guard: a plain Solve is read as before | none | none (complete) |  | pass |
| FN36 | function | guard: "Evaluate 2x + 1 for x = 3" is read as before | none | none (complete) |  | pass |
| FN37 | function | guard: x(2x + 2) is a product, not a function | none | none (complete) |  | pass |
| FN38 | function | guard: a story that only mentions f(x) is not read as function notation (still not read) | none | n/a |  | pass |
| FN39 | function | guard: Solve p(p − 5) = 0 stays a product in p | none | none (complete) |  | pass |
| DL1 | data | the median of an odd list: sorted, then the middle | none | none (complete) |  | pass |
| DL2 | data | the median of an even list: the mean of the two middle values | none | none (complete) |  | pass |
| DL3 | data | the middle of the list as written, not sorted: median-unsorted | line 1 | line 1 (wrong) | median-unsorted, data-value | pass |
| DL4 | data | the mean given for the median: mean-median-mixup | line 1 | line 1 (wrong) | mean-median-mixup, data-value | pass |
| DL5 | data | Spanish: "Halla la mediana", "la mediana es 5" | none | none (complete) |  | pass |
| DL6 | data | the mean: a true sum, then the division | none | none (complete) |  | pass |
| DL7 | data | a false sum on the way: arithmetic | line 1 | line 1 (wrong) |  | pass |
| DL8 | data | the mean as a fraction not yet a number: fine, not finished | none | none (incomplete) |  | pass |
| DL9 | data | the quartiles of an odd list leave the median out of both halves (TI-84 / Regents) | none | none (complete) |  | pass |
| DL10 | data | quartiles with the median in both halves: quartile-include-median | line 1 | line 1 (wrong) | quartile-include-median, data-value | pass |
| DL11 | data | the range for the IQR: iqr-vs-range | line 1 | line 1 (wrong) | iqr-vs-range, data-value | pass |
| DL12 | data | the lower half with the median in it is flagged on its own line | line 1 | line 1 (wrong) | quartile-include-median, data-value | pass |
| DL13 | data | the lower half, then Q1 (median left out): 2 | none | none (complete) |  | pass |
| DL14 | data | the five-number summary as five numbers, or labeled | none | none (complete) |  | pass |
| DL15 | data | the five-number summary labeled, in Spanish words | none | none (complete) |  | pass |
| DL16 | data | the sample standard deviation with no rounding words: two places, correct to them | none | none (complete) |  | pass |
| DL17 | data | no rounding words and one place: fine, not finished (data.unroundedDecimals) | none | none (incomplete) |  | pass |
| DL18 | data | to the nearest tenth (S.rounding): within half a tenth | none | none (complete) |  | pass |
| DL19 | data | lesson 2: a longer decimal that rounds right but is not the true value to two places (2.18 for 2.137) is not accepted | line 1 | line 1 (wrong) | data-value | pass |
| DL20 | data | a longer decimal that is the true value to its places (2.14), then the tenth | none | none (complete) |  | pass |
| DL21 | data | one off in the tenths: reason rounding, rounding-precision | line 1 | line 1 (wrong) | rounding-place | pass |
| DL22 | data | the population value for the sample one: population-sd | line 1 | line 1 (wrong) | population-sd, data-value | pass |
| DL23 | data | "standard deviation" alone accepts either (data.sdUnspecified: either) | none | none (complete) |  | pass |
| DL24 | data | r to the nearest hundredth, ".96" reads as 0.96 | none | none (complete) |  | pass |
| DL25 | data | r with the sign flipped: association-sign | line 1 | line 1 (wrong) | association-sign, data-value | pass |
| DL26 | data | the direction of an association from pairs | none | none (complete) |  | pass |
| DL27 | data | the other direction, in Spanish: association-sign | line 1 | line 1 (wrong) | association-sign | pass |
| DL28 | data | strength asked: the direction alone is fine but not finished | none | none (incomplete) |  | pass |
| DL29 | data | Spanish noun-adjective order: "asociación positiva fuerte" | none | none (complete) |  | pass |
| DL30 | data | a strong negative r called weak: r-sign-strength | line 1 | line 1 (wrong) | r-sign-strength | pass |
| DL31 | data | a histogram count in a named interval | none | none (complete) |  | pass |
| DL32 | data | 30 counted in 20–29: histogram-bin-edge | line 1 | line 1 (wrong) | histogram-bin-edge, data-value | pass |
| DL33 | data | the mode of a dot plot | none | none (complete) |  | pass |
| DL34 | data | the count of the mode for the mode: freq-vs-value | line 1 | line 1 (wrong) | freq-vs-value, data-value | pass |
| DL35 | data | no value repeats: "no mode" | none | none (complete) |  | pass |
| DL36 | data | a copied list with a value changed | line 1 | line 1 (wrong) | data-value | pass |
| DL37 | data | thousands commas: "1,000, 2,000, 3,000" is three values | none | none (complete) |  | pass |
| DL38 | data | bare commas: "3,8,5,10" is four values | none | none (complete) |  | pass |
| DL39 | data | a rounding phrase on a mean | none | none (complete) |  | pass |
| DL40 | data | a count with "mayores o iguales que" | none | none (complete) |  | pass |
| DL41 | data | a line the reader does not know: unreadable with its message | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| DL42 | data | guard (lesson 1): a function's range over a domain is not a data list | none | n/a |  | pass |
| DL43 | data | guard (lesson 1): f(x) = x^2 over a domain | none | n/a |  | pass |
| DL44 | data | guard (lesson 1): a letter among the values | none | n/a |  | pass |
| DL45 | data | guard (lesson 1): the values of an expression | none | n/a |  | pass |
| DL46 | data | guard (lesson 1): a sequence | none | n/a |  | pass |
| DL47 | data | guard (lesson 1): day labels and the data, two lists: refused, never the labels | none | n/a |  | pass |
| DL48 | data | guard (lesson 1): "12,500,8" can be split two ways: refused | none | n/a |  | pass |
| DL49 | data | guard: an association needs pairs | none | n/a |  | pass |
| DL50 | data | guard: "Let s be her third score" stays a story equation (not data) | none | n/a |  | pass |
| DL51 | data | guard: a plain mean target is read as before (a number problem) | none | none (complete) |  | pass |
| DL52 | data | review: an unlabeled calculation on the last line that ends at the unsorted middle: median-unsorted | line 1 | line 1 (wrong) | median-unsorted, data-value | pass |
| DL53 | data | review: dividing by the wrong count on the last line is flagged, even though 4 is the count | line 2 | line 2 (wrong) | data-value | pass |
| DL54 | data | review: the population value as the last calculation of a sample standard deviation: population-sd | line 4 | line 4 (wrong) | population-sd, data-value | pass |
| DL55 | data | guard (review): a calculation on the last line that stops at a value on the way is fine, not finished | none | none (incomplete) |  | pass |
| DL56 | data | review: an exact tie rounds half-up (4.5 to the nearest whole number is 5): 4 is a rounding slip | line 1 | line 1 (wrong) | rounding-place | pass |
| DL57 | data | guard (review): the tie the other way is the answer | none | none (complete) |  | pass |
| DL58 | data | review: 2.675 to the nearest hundredth is 2.68, not 2.67 | line 1 | line 1 (wrong) | rounding-place | pass |
| DL59 | data | review: the exact mean is fine but not the answer when rounding is asked | none | none (incomplete) |  | pass |
| DL60 | data | guard (review): an exact fraction, then the rounded value | none | none (complete) |  | pass |
| DL61 | data | review: the last link of a chain is the claim: 4.5 ≈ 4 rounds the wrong way | line 1 | line 1 (wrong) | rounding-place | pass |
| DL62 | data | review: intervals that share edges count [a, b), like the page's histogram: 2 in 10–20 | none | none (complete) |  | pass |
| DL63 | data | review: 20 counted in 10–20 when the bins share edges: histogram-bin-edge | line 1 | line 1 (wrong) | histogram-bin-edge, data-value | pass |
| DL64 | data | guard (review): the last interval is closed | none | none (complete) |  | pass |
| DL65 | data | review: intervals of a width share edges too: [2, 3) holds 2 and 2.5 | none | none (complete) |  | pass |
| DL66 | data | review: overlapping intervals are refused | none | n/a |  | pass |
| DL67 | data | review: the sixth number from a known mean is not a data list | none | n/a |  | pass |
| DL68 | data | review: the score needed for a goal mean is not a data list | none | n/a |  | pass |
| DL69 | data | review: the same goal in Spanish | none | n/a |  | pass |
| DL70 | data | review: a value added to the data | none | n/a |  | pass |
| DL71 | data | review: each value doubled | none | n/a |  | pass |
| DL72 | data | review: how many values are above the mean | none | n/a |  | pass |
| DL73 | data | review: the mean absolute deviation is not the mean | none | n/a |  | pass |
| DL74 | data | review: one more value added, then the new median | none | n/a |  | pass |
| DL75 | data | guard (review): the number of values in the problem is fine ("the 5 students") | none | none (complete) |  | pass |
| DL76 | data | review: Q1 named by its symbol | none | none (complete) |  | pass |
| DL77 | data | review: Q1 and Q3 by symbol, in Spanish | none | none (complete) |  | pass |
| DL78 | data | review: a formula before the numbers ("IQR = Q3 − Q1 = 8 − 3 = 5") | none | none (complete) |  | pass |
| DL79 | data | review: the range formula, then the numbers | none | none (complete) |  | pass |
| DL80 | data | review: the range formula used for the IQR is still iqr-vs-range | line 1 | line 1 (wrong) | iqr-vs-range, data-value | pass |
| DL81 | data | review: "mean = sum/n = 20/4 = 5" | none | none (complete) |  | pass |
| DL82 | data | review: "The IQR is 5." with "the" | none | none (complete) |  | pass |
| DL83 | data | review: a reason after "because" is more claims | none | none (complete) |  | pass |
| DL84 | data | review: the squared deviations as a labeled list | none | none (complete) |  | pass |
| DL85 | data | review: a squared deviation miscopied | line 1 | line 1 (wrong) | data-value | pass |
| DL86 | data | review: a Spanish decimal comma ("r ≈ 0,96") | none | none (complete) |  | pass |
| DL87 | data | review: "the association between x and y" names the variables, not letters in the math | none | none (complete) |  | pass |
| DL88 | data | review: the same in Spanish ("entre x e y") | none | none (complete) |  | pass |
| DL89 | data | review: "greater than or equal to" in a count | none | none (complete) |  | pass |
| DL90 | data | review: "less than or equal to" in a count | none | none (complete) |  | pass |
| IN01 | interpret | the letter of the key | none | none (complete) |  | pass |
| IN02 | interpret | the letter in lower case and in parentheses | none | none (complete) |  | pass |
| IN03 | interpret | a letter with words after it reads as that letter ("B because …") | none | none (complete) |  | pass |
| IN04 | interpret | "the answer is B" | none | none (complete) |  | pass |
| IN05 | interpret | Spanish: "opción B" | none | none (complete) |  | pass |
| IN06 | interpret | the key's words in English | none | none (complete) |  | pass |
| IN07 | interpret | the key's words in Spanish | none | none (complete) |  | pass |
| IN08 | interpret | every word only the key has, in another order, reads as the key | none | none (complete) |  | pass |
| IN09 | interpret | two letters are no answer ("A or B"): not finished, asks for one | none | none (incomplete) |  | pass |
| IN10 | interpret | two letters in Spanish ("a o b") | none | none (incomplete) |  | pass |
| IN11 | interpret | the words of two choices are no answer | none | none (incomplete) |  | pass |
| IN12 | interpret | a letter that disagrees with the words written after it is no answer | none | none (incomplete) |  | pass |
| IN13 | interpret | "not B" is not read as B | none | none (incomplete) |  | pass |
| IN14 | interpret | the article "a" is not the letter A | none | none (incomplete) |  | pass |
| IN15 | interpret | "A" alone is the letter A: the rate-start swap, flagged with its nudge | line 1 | line 1 (wrong) | rate-start-swap | pass |
| IN16 | interpret | "A because …" is the letter A | line 1 | line 1 (wrong) | rate-start-swap | pass |
| IN17 | interpret | the words of a tagged choice name its slip | line 1 | line 1 (wrong) | input-output-swap | pass |
| IN18 | interpret | a choice with no tag gets the plain nudge and no name | line 1 | line 1 (wrong) |  | pass |
| IN19 | interpret | a line of thinking first, then the letter: the first choice is judged | none | none (complete) |  | pass |
| IN20 | interpret | nothing chosen yet: asks for a choice | none | none (incomplete) |  | pass |
| IN21 | interpret | a letter that is not a choice here (D with three choices) is no answer | none | none (incomplete) |  | pass |
| IN22 | interpret | function notation: input and output swapped | line 1 | line 1 (wrong) | input-output-swap | pass |
| IN23 | interpret | function notation: the key's words with a capital letter and a period | none | none (complete) |  | pass |
| IN24 | interpret | the Spanish part alone (src/examples.js esProblem) reads to the same key | none | none (complete) |  | pass |
| IN25 | interpret | guard: a problem with no key is not a meaning question (a plain Simplify reads as before) | none | none (complete) |  | pass |
| IN26 | interpret | guard: a key that is not one of the choices is not read as a meaning question | none | n/a |  | pass |
| INF2-01 | interpret | review fix: a minus sign is kept, so the key's words "n = 28 shirts" are that choice alone (not also "n = −28 shirts") | none | none (complete) |  | pass |
| INF2-02 | interpret | review fix: the key's words in Spanish, beside a choice that differs only by a minus sign | none | none (complete) |  | pass |
| INF2-03 | interpret | review fix: the negative choice typed with a plain hyphen is that choice, flagged with the can't-happen nudge | line 1 | line 1 (wrong) | non-viable-answer | pass |
| INF2-04 | interpret | review fix: the negative choice with a real minus sign, when it is choice B | line 1 | line 1 (wrong) | non-viable-answer | pass |
| INF2-05 | interpret | review fix: "at 2 seconds after the throw" is not "at −2 seconds after the throw" | line 1 | line 1 (wrong) |  | pass |
| INF2-06 | interpret | review fix: the negative time typed out is that choice, flagged as one that can't happen | line 1 | line 1 (wrong) | non-viable-answer | pass |
| INF2-07 | interpret | review fix: "I think a" is the letter A | none | none (complete) |  | pass |
| INF2-08 | interpret | review fix: "its a" is the letter A | none | none (complete) |  | pass |
| INF2-09 | interpret | review fix: "I'd go with a" is the letter A | none | none (complete) |  | pass |
| INF2-10 | interpret | review fix: "A I think" is the letter A | none | none (complete) |  | pass |
| INF2-11 | interpret | review fix: Spanish "creo que a" is the letter A | none | none (complete) |  | pass |
| INF2-12 | interpret | review fix: Spanish "yo digo a" is the letter A | none | none (complete) |  | pass |
| INF2-13 | interpret | guard: "a" in front of a word is still the article | none | none (incomplete) |  | pass |
| INF2-14 | interpret | review fix: "B, not D" picks B | none | none (complete) |  | pass |
| INF2-15 | interpret | review fix: "B. Not D" picks B | none | none (complete) |  | pass |
| INF2-16 | interpret | review fix: "D, not B" picks D, flagged with its nudge | line 1 | line 1 (wrong) | rate-start-swap | pass |
| INF2-17 | interpret | guard: "not A or B" refuses both: no answer | none | none (incomplete) |  | pass |
| INF2-18 | interpret | guard: "B, not B" is no answer | none | none (incomplete) |  | pass |
| GR01 | graph | plot: a point given by moves from the origin | none | none (complete) |  | pass |
| GR02 | graph | plot: x and y swapped is coordinates-swapped | line 1 | line 1 (wrong) | coordinates-swapped | pass |
| GR03 | graph | plot: a symmetric point (4, 4) can never be a swap | line 2 | line 2 (wrong) | coordinates-swapped | pass |
| GR04 | graph | plot: a swapped point that is itself another point asked for is right, not a swap | none | none (complete) |  | pass |
| GR05 | graph | plot: Spanish problem ("Ubica el punto que está …") | none | none (complete) |  | pass |
| GR06 | graph | plot: a number on a number line ("point at", "punto en", a fraction) | none | none (complete) |  | pass |
| GR07 | graph | plot: a number line point on the other side of 0 is a sign slip | line 1 | line 1 (wrong) | sign | pass |
| GR08 | graph | plot: points of a rule, a true calculation as a side line, one at a time | none | none (incomplete) |  | pass |
| GR09 | graph | plot: a y the rule does not give is an arithmetic slip | line 2 | line 2 (wrong) | y-arithmetic | pass |
| GR10 | graph | move: a point moved one axis at a time, then all the way | none | none (complete) |  | pass |
| GR11 | graph | move: down instead of up is a sign slip | line 1 | line 1 (wrong) | sign | pass |
| GR12 | graph | line: the y-intercept, one step of the slope, then "through … and …" | none | none (complete) |  | pass |
| GR13 | graph | line: run and rise swapped from (0, 1) is slope-flipped | line 2 | line 2 (wrong) | slope-flipped | pass |
| GR14 | graph | line: one point is not enough | none | none (incomplete) |  | pass |
| GR15 | graph | line in another form: written with y alone, then two points | none | none (complete) |  | pass |
| GR16 | graph | line in another form: the slope with its sign changed is a sign slip | line 1 | line 1 (wrong) | sign | pass |
| GR17 | graph | line: a vertical line, and (0, −3) for x = −3 is a swap | line 2 | line 2 (wrong) | coordinates-swapped | pass |
| GR18 | graph | line: a horizontal line through two points | none | none (complete) |  | pass |
| GR19 | graph | line: a slope and a point given, so its equation in any form finishes | none | none (complete) |  | pass |
| GR20 | graph | line: the problem's own equation copied is not finished | none | none (incomplete) |  | pass |
| GR21 | graph | line: Spanish answer "pasa por (0, 1) y (1, 3)" | none | none (complete) |  | pass |
| GR22 | graph | number line: a closed dot and the side | none | none (complete) |  | pass |
| GR23 | graph | number line: an open circle for ≥ is inequality-endpoint | line 1 | line 1 (wrong) | endpoint | pass |
| GR24 | graph | number line: the other side is shaded-wrong-side | line 1 | line 1 (wrong) | shaded-wrong-side | pass |
| GR25 | graph | number line: solved first, then the inequality finishes | none | none (complete) |  | pass |
| GR26 | graph | number line: the problem's own inequality copied needs the dot and the side | none | none (incomplete) |  | pass |
| GR27 | graph | inequality: the boundary, its kind, then the side | none | none (complete) |  | pass |
| GR28 | graph | inequality: a solid line for > is boundary-dashed-solid | line 1 | line 1 (wrong) | boundary-dashed-solid | pass |
| GR29 | graph | inequality: the other side is shaded-wrong-side | line 2 | line 2 (wrong) | shaded-wrong-side | pass |
| GR30 | graph | inequality: the side judged by a test point | none | none (complete) |  | pass |
| GR31 | graph | inequality: a test point on the other side | line 1 | line 1 (wrong) | shaded-wrong-side | pass |
| GR32 | graph | inequality: a test that comes out false, said so, is a side line | none | none (complete) |  | pass |
| GR33 | graph | inequality: dividing by −2 without turning the sign is inequality-flip | line 2 | line 2 (wrong) | inequality-flip | pass |
| GR34 | graph | inequality: a vertical boundary is shaded left or right | none | none (complete) |  | pass |
| GR35 | graph | inequality: "above" for a vertical boundary cannot be read | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| GR36 | graph | inequality: Spanish answer ("línea discontinua …, sombreado arriba") | none | none (complete) |  | pass |
| GR37 | graph | a system joined with ";", one part per line or both on one | none | none (complete) |  | pass |
| GR38 | graph | a system: one part is not enough | none | none (incomplete) |  | pass |
| GR39 | graph | a system: a point claimed in the region that is not | line 1 | line 1 (wrong) | shaded-wrong-side | pass |
| GR40 | graph | a system in Spanish ("Grafica el sistema: …; …") | none | none (complete) |  | pass |
| GR41 | graph | cross: points of each line, then the crossing | none | none (complete) |  | pass |
| GR42 | graph | cross: the swapped crossing on neither line is coordinates-swapped (with y = −x + c the swap stays on the line, so not that one) | line 1 | line 1 (wrong) | coordinates-swapped | pass |
| GR43 | graph | cross: "x = 2, y = 3" is the point | none | none (complete) |  | pass |
| GR44 | graph | f(x) = g(x) from graphs: the point, then the x | none | none (complete) |  | pass |
| GR45 | graph | f(x) = g(x): the y-value given as the x is input-output-swap | line 2 | line 2 (wrong) | input-output-swap | pass |
| GR46 | graph | f(x) = g(x): the point alone asks for the x | none | none (incomplete) |  | pass |
| GR47 | graph | f(x) = g(x) for a line and a parabola, Spanish ("Usa las gráficas …", "x = −1 o x = 2") | none | none (complete) |  | pass |
| GR48 | graph | f(x) = g(x) from a table: values, then the x | none | none (complete) |  | pass |
| GR49 | graph | f(x) = g(x) from a table: a value the table does not give | line 1 | line 1 (wrong) |  | pass |
| GR50 | graph | absolute value: the vertex and a point on each side | none | none (complete) |  | pass |
| GR51 | graph | absolute value: a vertex moved the other way is shift-direction | line 1 | line 1 (wrong) | shift-direction | pass |
| GR52 | graph | absolute value: three points on one side of the vertex are not enough | none | none (incomplete) |  | pass |
| GR53 | graph | square root: the starting point and two more | none | none (complete) |  | pass |
| GR54 | graph | quadratic: the labeled key points, one per part, joined by ";" | none | none (complete) |  | pass |
| GR55 | graph | quadratic: a vertex with the sign of h flipped is vertex-sign | line 1 | line 1 (wrong) | vertex-sign | pass |
| GR56 | graph | quadratic: (3, 0) labeled the y-intercept is intercept-axis-swap | line 1 | line 1 (wrong) | intercept-axis-swap | pass |
| GR57 | graph | quadratic: a point on the graph labeled the vertex | line 1 | line 1 (wrong) |  | pass |
| GR58 | graph | exponential: the y-intercept and two more points (the asymptote is not needed: config) | none | none (complete) |  | pass |
| GR59 | graph | exponential: 6 at x = 3 adds instead of multiplying | line 2 | line 2 (wrong) | add-vs-multiply | pass |
| GR60 | graph | exponential: the asymptote line is checked | none | none (complete) |  | pass |
| GR61 | graph | piecewise: open and closed ends at the break, a point on each piece | none | none (complete) |  | pass |
| GR62 | graph | piecewise: a closed dot where the piece leaves the end out is inequality-endpoint | line 1 | line 1 (wrong) | endpoint | pass |
| GR63 | graph | piecewise: an open dot at a point that is on the graph is inequality-endpoint | line 1 | line 1 (wrong) | endpoint | pass |
| GR64 | graph | piecewise in Spanish ("para", "punto abierto en") | none | none (complete) |  | pass |
| GR65 | graph | a step function: every end with its dot | none | none (complete) |  | pass |
| GR66 | graph | a piecewise graph with no gap needs no open dot at the joint | none | none (complete) |  | pass |
| GR67 | graph | read: both intercepts, labeled | none | none (complete) |  | pass |
| GR68 | graph | read: (0, 3) for the x-intercept is intercept-axis-swap | line 1 | line 1 (wrong) | intercept-axis-swap | pass |
| GR69 | graph | read: where positive, with "or" | none | none (complete) |  | pass |
| GR70 | graph | read: the zeros put in the set is inequality-endpoint | line 1 | line 1 (wrong) | endpoint | pass |
| GR71 | graph | read: where positive in interval notation | none | none (complete) |  | pass |
| GR72 | graph | read: a slope worked out as a chain | none | none (complete) |  | pass |
| GR73 | graph | read: the change in x over the change in y is slope-flipped | line 1 | line 1 (wrong) | slope-flipped | pass |
| GR74 | graph | read: rise and run, then the slope | none | none (complete) |  | pass |
| GR75 | graph | read: domain and range of points as sets | none | none (complete) |  | pass |
| GR76 | graph | read: the range given for the domain is input-output-swap | line 1 | line 1 (wrong) | input-output-swap | pass |
| GR77 | graph | read: a segment with an open end, in inequality and interval notation | none | none (complete) |  | pass |
| GR78 | graph | read: "all real numbers" and the range of a parabola | none | none (complete) |  | pass |
| GR79 | graph | read: Spanish "todos los números reales" | none | none (complete) |  | pass |
| GR80 | graph | read: the range of an exponential leaves out its asymptote | line 1 | line 1 (wrong) | endpoint | pass |
| GR81 | graph | read: the range written with x is input-output-swap | line 1 | line 1 (wrong) | input-output-swap | pass |
| GR82 | graph | read: increasing with the vertex's y in place of its x is interval-uses-y | line 1 | line 1 (wrong) | interval-uses-y | pass |
| GR83 | graph | read: increasing may include its end (config monotoneEnds), and the maximum | none | none (complete) |  | pass |
| GR84 | graph | read: the maximum given as the vertex's x is input-output-swap | line 2 | line 2 (wrong) | input-output-swap | pass |
| GR85 | graph | compare: values, then the name | none | none (complete) |  | pass |
| GR86 | graph | compare: f, the one with the greater rate, is compare-wrong-feature | line 1 | line 1 (wrong) | compare-wrong-feature | pass |
| GR87 | graph | compare: a number answer ("How much greater …?") | none | none (complete) |  | pass |
| GR88 | graph | compare in Spanish ("La tabla muestra g", "g tiene el mayor …") | none | none (complete) |  | pass |
| GR89 | graph | choose: the letter | none | none (complete) |  | pass |
| GR90 | graph | choose: another letter | line 1 | line 1 (wrong) |  | pass |
| GR91 | graph | move a graph: right and up, in any order | none | none (complete) |  | pass |
| GR92 | graph | move a graph: left for x − 2 is shift-direction | line 1 | line 1 (wrong) | shift-direction | pass |
| GR100 | graph | compare: values alone do not finish; the answer is still to give | none | none (incomplete) |  | pass |
| GR101 | graph | number line: an open circle alone is a start, not the whole answer | none | none (incomplete) |  | pass |
| GR93 | graph | reader order: "f(x) = … Find f(3)." stays function notation | none | none (complete) |  | pass |
| GR94 | graph | reader order: "Is this relation a function?" stays a classification | none | none (complete) |  | pass |
| GR95 | graph | reader order: "f(x) = … If g(x) = f(x) + k and g(1) = 20, find k." stays function notation | none | none (complete) |  | pass |
| GR96 | graph | reader order: "Solve the system by graphing" stays a system of equations | none | none (complete) |  | pass |
| GR97 | graph | a line of words the graph reader cannot place is unreadable, with an example of a line | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| GR98 | graph | a "Graph" problem the reader cannot read is refused with a graph message | none | n/a |  | pass |
| GR102 | graph | cross: the rules set equal and solved, then the y and the point, all checked as algebra | none | none (complete) |  | pass |
| GR103 | graph | cross: "x = 2" then "y = 3" on two lines is the crossing | none | none (complete) |  | pass |
| GR104 | graph | cross: a substitution step in one letter is algebra, not a wrong line | none | none (complete) |  | pass |
| GR105 | graph | cross: a solving step that changes the answer is wrong (gr-why-solve) | line 2 | line 2 (wrong) |  | pass |
| GR106 | graph | cross: the equation set equal alone does not answer "solve f(x) = g(x)" | none | none (incomplete) |  | pass |
| GR107 | graph | cross: a line and a parabola, factored, one factor at a time | none | none (complete) |  | pass |
| GR108 | graph | cross: a factoring slip has other answers (gr-why-solve) | line 1 | line 1 (wrong) |  | pass |
| GR109 | graph | cross: a y that is no crossing's y | line 2 | line 2 (wrong) |  | pass |
| GR110 | graph | cross: the planted sign slip rewriting x + y = 4 stays wrong (a line through the crossing is not taken as work) | line 1 | line 1 (wrong) | sign | pass |
| GR111 | graph | cross: two parallel lines never meet ("no solution"); their points are fine on the way | none | none (complete) |  | pass |
| GR112 | graph | cross: parallel lines by algebra, ending in a false statement | none | none (complete) |  | pass |
| GR113 | graph | cross: "no solution" when the lines do cross is wrong (gr-why-count) | line 1 | line 1 (wrong) |  | pass |
| GR114 | graph | cross: one line written two ways has infinitely many solutions | none | none (complete) |  | pass |
| GR115 | graph | compare: facts about the other function on the way are side lines, then the pick | none | none (complete) |  | pass |
| GR116 | graph | compare: "g: 3", a rate worked out, and "g goes up by 3" are facts about g | none | none (complete) |  | pass |
| GR117 | graph | compare: "g has the smaller rate of change" agrees with the pick and is not the pick yet | none | none (incomplete) |  | pass |
| GR118 | graph | compare: a fact with the wrong number is wrong | line 1 | line 1 (wrong) |  | pass |
| GR119 | graph | compare: "f has the smaller rate" picks the other one | line 1 | line 1 (wrong) |  | pass |
| GR120 | graph | compare: two values on one line, then the difference worked out | none | none (complete) |  | pass |
| GR121 | graph | compare: values and the name on one line | none | none (complete) |  | pass |
| GR122 | graph | rounding: rounded zeros within half a tenth of the exact ones | none | none (complete) |  | pass |
| GR123 | graph | rounding: a zero more than half a tenth off is still wrong | line 1 | line 1 (wrong) |  | pass |
| GR124 | graph | rounding: read the x-intercepts, rounded, with ≈ | none | none (complete) |  | pass |
| GR125 | graph | no rounding asked: a rounded zero stays wrong (answers stay exact) | line 1 | line 1 (wrong) |  | pass |
| GR126 | graph | answer text: irrational zeros written exactly, and that answer finishes | none | none (complete) |  | pass |
| GR127 | graph | answer text: (−1 ± √5)/2 written as −1/2 ± √5/2, and it finishes | none | none (complete) |  | pass |
| GR128 | graph | answer text: a closed joint counts for its own piece only, so the engine's answer finishes | none | none (complete) |  | pass |
| GR129 | graph | answer text: a line's answer with "(through … and …)" finishes | none | none (complete) |  | pass |
| GR130 | graph | answer text: Spanish "mínimo" is read as minimum (not "min" + "imo") | none | none (complete) |  | pass |
| GR131 | graph | curve: "(2, 3) open" is an open dot, not a claim that (2, 3) is on the graph | none | none (incomplete) |  | pass |
| GR132 | graph | curve: "(2, 5) open" for a point on the graph is inequality-endpoint | line 1 | line 1 (wrong) | endpoint | pass |
| GR133 | graph | curve: other words with a point make the line unreadable, never a silent point claim | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| GR134 | graph | reader: "Graph the equation …" reads like "Graph …" (it was literal before Part 4, refused in Part 4) | none | none (complete) |  | pass |
| GR135 | graph | reader: "Graph the inequality …" | none | none (complete) |  | pass |
| GR136 | graph | reader: two inequalities joined by "and" are a system, with no "the system" | none | none (complete) |  | pass |
| GR137 | graph | reader: "the system of inequalities" | none | none (incomplete) |  | pass |
| GR138 | graph | reader: a Spanish system joined by " y " (the letter y is never cut) | none | none (complete) |  | pass |
| GR139 | graph | reader: "the solution set of x > 3" goes on a number line | none | none (complete) |  | pass |
| GR140 | graph | reader: "Plot (2, 3)." | none | none (complete) |  | pass |
| GR141 | graph | reader: "Graph and label the vertex of …" | none | none (complete) |  | pass |
| GR142 | graph | reader: a "Graph …" problem the graph reader refuses goes to the readers before Part 4 (a compound number line is still refused, with the graph message) | none | n/a |  | pass |
| GR143 | graph | curve: the vertex by −b/2a, a true calculation, then the vertex | none | none (incomplete) |  | pass |
| GR144 | graph | curve: −b/2a with the sign of b dropped is vertex-sign | line 1 | line 1 (wrong) | vertex-sign | pass |
| GR145 | graph | curve: factoring for the zeros, checked as algebra | none | none (incomplete) |  | pass |
| GR146 | graph | curve: a factoring slip has other answers (gr-why-solve) | line 1 | line 1 (wrong) |  | pass |
| GR147 | graph | curve: the curve's equation rewritten is a side line; a different rule is wrong (gr-why-rule) | line 2 | line 2 (wrong) |  | pass |
| GR148 | graph | line: the intercepts labeled, and the algebra that finds them | none | none (complete) |  | pass |
| GR149 | graph | line: the y-intercept labeled the x-intercept is intercept-axis-swap | line 1 | line 1 (wrong) | intercept-axis-swap | pass |
| GR150 | graph | reader: a scatter-plot question that never says "scatter plot" is not a graph problem | none | none (complete) |  | pass |
| RV1 | quadratic | zero product with each factor on its own line, then the answer | none | none (complete) |  | pass |
| RV2 | quadratic | the same without the summary line | none | none (complete) |  | pass |
| RV3 | quadratic | each root on its own line after the product | none | none (complete) |  | pass |
| RV4 | quadratic | guard: one root alone that ends the work is still a lost solution (the planted sample of pool-quad-zero-product-6) | line 1 | line 1 (wrong) | lost-solution | pass |
| RV5 | quadratic | the "or" line, then each root on its own line | none | none (complete) |  | pass |
| RV6 | quadratic | both factors first, then both roots | none | none (complete) |  | pass |
| RV7 | quadratic | a slip inside one factor is flagged on its own line, not as a lost solution | line 3 | line 3 (wrong) | move-term-sign | pass |
| RV8 | quadratic | guard: one factor solved and the work stopped there keeps the verdict it had | line 2 | line 2 (wrong) | lost-solution | pass |
| RV9 | quadratic | the second factor written but not solved yet: keep going | none | none (incomplete) |  | pass |
| RV10 | quadratic | three factors, each root on its own line | none | none (complete) |  | pass |
| RV11 | quadratic | one factor solved, then both answers on one line | none | none (complete) |  | pass |
| RV12 | inequality | compound inequality worked as two parts, then the answer | none | none (complete) |  | pass |
| RV13 | inequality | the same without the summary line | none | none (complete) |  | pass |
| RV14 | inequality | the second part first, then the answer written with "and" | none | none (complete) |  | pass |
| RV15 | inequality | a slip inside one part is flagged on its own line | line 3 | line 3 (wrong) | one-side-only | pass |
| RV16 | inequality | one part solved and the work stopped there: keep going (the other part is still open) | none | none (incomplete) |  | pass |
| RV17 | inequality | a part taken out of the chain in the middle of the work is one part too: keep going | none | none (incomplete) |  | pass |
| RV18 | inequality | the second part written but not solved yet: keep going | none | none (incomplete) |  | pass |
| RV19 | inequality | one part solved, then the whole answer on one line | none | none (complete) |  | pass |
| RV20 | inequality | parentheses in the middle, each part on its own lines | none | none (complete) |  | pass |
| RV21 | inequality | a negative in the middle: each part flips on its own lines | none | none (complete) |  | pass |
| RV22 | inequality | a forgotten flip inside one part, where the work stops, is flagged on its own line (not line 1) | line 3 | line 3 (wrong) |  | pass |
| RV23 | inequality | the chain written with "and" first, then each part on its own lines | none | none (complete) |  | pass |
| RV24 | inequality | an "and" problem worked one part at a time | none | none (complete) |  | pass |
| RV25 | expression | the number check before the factors is a side line | none | none (complete) |  | pass |
| RV26 | expression | a false number check is an arithmetic slip, not a factoring slip | line 1 | line 1 (wrong) |  | pass |
| RV27 | expression | the product worked out before distributing is a side line | none | none (complete) |  | pass |
| RV28 | expression | guard: a number line whose sides both equal the expression is the answer (the chain rule comes first) | none | none (complete) |  | pass |
| RV29 | expression | guard: on a number-only problem a true line is the work itself, so an order-of-operations slip stays flagged | line 1 | line 1 (wrong) |  | pass |
| RV30 | numeric | evaluate: the expression first, then the substitution, in one chain | none | none (complete) |  | pass |
| RV31 | numeric | evaluate: the expression copied on its own line, then the work | none | none (complete) |  | pass |
| RV32 | numeric | evaluate: a slip at the end of the chain is still flagged, as an arithmetic slip | line 1 | line 1 (wrong) |  | pass |
| RV33 | numeric | evaluate: a square, the expression first | none | none (complete) |  | pass |
| RV34 | numeric | evaluate: the expression equal to its value at once | none | none (complete) |  | pass |
| RV35 | numeric | evaluate: the expression and the substitution on line 1, then the arithmetic | none | none (complete) |  | pass |
| RV36 | numeric | evaluate in Spanish, the expression first | none | none (complete) |  | pass |
| RV37 | numeric | evaluate: a slip in the substitution is flagged on that side | line 1 | line 1 (wrong) |  | pass |
| RV38 | numeric | guard: a chain of the expression alone, nothing worked out, stays a wrong line (the letter was given, as N24) | line 1 | line 1 (wrong) | degree-changed | pass |
| RV39 | numeric | guard: the copied expression is a side line only before more work; followed by the answer the work is complete | none | none (complete) |  | pass |
| RV40 | rounding | the rounded answer as a bare number on the last line of a solve (the check-up and the review ask for only the final answer) | none | none (complete) |  | pass |
| RV41 | rounding | the check-up item: the bare rounded answer alone | none | none (complete) |  | pass |
| RV42 | rounding | a bare number ends a chain of rounded lines after the exact check stopped (as x ≈ 4.3 would) | none | none (complete) |  | pass |
| RV43 | rounding | guard: a bare number off by one in the last place is still the rounding slip | line 1 | line 1 (wrong) | rounding-place | pass |
| RV44 | rounding | a bare ±5.92 on the last line reads as x = ±5.92 | none | none (complete) |  | pass |
| RV45 | rounding | guard: one bare rounded root of two is still not the answer (RD9) | line 1 | line 1 (wrong) |  | pass |
| RV46 | rounding | a function solved to a rounded place: the bare answer on the last line (the exact check reads a bare 11/3 there) | none | none (complete) |  | pass |
| RV47 | rounding | a story with a hidden rounded equation: the bare answer alone is not the equation yet (RD37) | none | none (need-equation) |  | pass |
| RV48 | rounding | Spanish: the bare rounded answer | none | none (complete) |  | pass |
| RV49 | quadratic | no rounding: a bare ±6 on the last line of a solve reads as x = ±6 (as a bare 4 reads as x = 4) | none | none (complete) |  | pass |
| RV50 | quadratic | guard: a bare ± line before the end stays unreadable (only the last line is read as the answer) | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| RV51 | parsing | a mixed number typed with the ½ character is 1 + ½, the same as 1 1/2 (not 1 × ½) | none | none (complete) |  | pass |
| RV52 | parsing | a negative mixed number with the ½ character: the sign covers the whole number | none | none (complete) |  | pass |
| RV53 | parsing | guard: a ½ alone after an operation is still one half | none | none (complete) |  | pass |
| RV54 | quadratic | +- typed for ± (no ± key on a laptop) right after = is plus or minus | none | none (complete) |  | pass |
| RV55 | quadratic | +- typed for ± before a square root | none | none (complete) |  | pass |
| RV56 | linear | guard: + - between two terms keeps its meaning (x + -7 is x − 7) | none | none (complete) |  | pass |
| RV57 | inequality | guard: >= +- is not read as ±; x >= +-3 is x >= -3 | none | none (complete) |  | pass |
| RV58 | linear | no solution: x = 4/0 after 0x = 4 divides by 0, which gives no number | line 3 | line 3 (wrong) |  | pass |
| RV59 | linear | no solution: x = 0/0 is not a number either | line 2 | line 2 (wrong) |  | pass |
| RV60 | linear | no solution: a number too big for the checker (1e309) is not an answer | line 1 | line 1 (wrong) |  | pass |
| RV61 | linear | no solution: a bare 5/0 as the last line is read as x = 5/0 | line 1 | line 1 (wrong) |  | pass |
| RV62 | rational | guard: a side with x and a division by it (3/x = 1) is still read | none | none (complete) |  | pass |
| RV63 | vertex | a true chain for the vertex x (x = 4/2 = 2) is right work | none | none (complete) |  | pass |
| RV64 | vertex | a chain with the sign of -b flipped is a vertex-x slip, not an equals sign that does not belong | line 1 | line 1 (wrong) | sign | pass |
| RV65 | vertex | the formula line x = -b/2a = 4/2 = 2 is read as a chain | none | none (complete) |  | pass |
| RV66 | vertex | the formula line with parentheses, x = -b/(2a) = 4/2 = 2 | none | none (complete) |  | pass |
| RV67 | vertex | a chain with a false link (x = 4/2 = 3) is false arithmetic | line 1 | line 1 (wrong) |  | pass |
| RV68 | vertex | vertex form: a true chain for h (x = 6/2 = 3) is right work | none | none (complete) |  | pass |
| RV69 | exponential | the letter in both exponents: 2x = x + 3, then x = 3, is right work | none | none (complete) |  | pass |
| RV70 | exponential | the letter in both exponents: x = 1 for 3^(x + 1) = 9^x | none | none (complete) |  | pass |
| RV71 | exponential | no solution for 5(0.1)^t = 0 is right | none | none (complete) |  | pass |
| RV72 | exponential | guard: a t where 5(0.1)^t is only tiny is not a solution | line 1 | line 1 (wrong) | extra-solution | pass |
| RV73 | exponential | guard: x = -101.5 does not solve 2^x = 0 | line 1 | line 1 (wrong) | extra-solution | pass |
| RV74 | exponential | guard: an extra root where both sides are tiny is not accepted | line 1 | line 1 (wrong) | extra-solution | pass |
| RV75 | fractions | a fraction after ÷ is one number: 1/2 ÷ 1/3 is 3/2 | none | none (complete) |  | pass |
| RV76 | fractions | the problem copied without its parentheses is right work | none | none (complete) |  | pass |
| RV77 | fractions | a whole number divided by a fraction: 6 ÷ 2/3 is 9 | none | none (complete) |  | pass |
| RV78 | fractions | guard: no flip after 3/4 ÷ 2/5 is still the dividing-fractions slip | line 1 | line 1 (wrong) | no-reciprocal | pass |
| RV79 | no-solution | a false chain 6 = 5 = 4 changes the gap (6 = 4) | line 2 | line 2 (wrong) |  | pass |
| RV80 | no-solution | an "or" line with a part that changes the gap | line 2 | line 2 (wrong) |  | pass |
| RV81 | no-solution | an inequality number line that does not follow: 4 < 1 from 2x + 3 < 2x + 1 | line 1 | line 1 (wrong) | endpoint | pass |
| RV82 | no-solution | guard: 3 < 1 keeps the gap, and a chain with a true link keeps it too | none | none (complete) |  | pass |
| RV83 | no-solution | guard: 6 = 3 + 3 = 5 keeps the gap | none | none (complete) |  | pass |
| RV84 | system | y found in a chain: y = 2(2) + 1 = 5 counts as y found | none | none (complete) |  | pass |
| RV85 | system | y found in a chain after substitution: y = 6 - 4 = 2 | none | none (complete) |  | pass |
| RV86 | system | guard: a false chain is still a wrong line | line 4 | line 4 (wrong) |  | pass |
| RV87 | word | a unit word after the answer is read (build step 1; it was the plain words message) | none | none (complete) |  | pass |
| RV88 | linear | a note in parentheses after the step is read (build step 1; it was the plain words message) | none | none (complete) |  | pass |
| RV89 | linear | a two-letter unit (cm) after the answer is read (build step 1) | none | none (complete) |  | pass |
| RV90 | numeric | a unit on a number-only problem never names a letter the problem lacks | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| RV91 | linear | guard: two letters side by side keep the powers and * message | unreadable line 2 | unreadable line 2 (unreadable) |  | pass |
| RV92 | word | dollar signs copied from a money story are read as numbers | none | none (complete) |  | pass |
| RV93 | linear | x = $6 as the answer | none | none (complete) |  | pass |
| RV94 | evaluate | a money answer $202.50 on Evaluate | none | none (complete) |  | pass |
| RV95 | linear | guard: a wrong money answer is still flagged | line 2 | line 2 (wrong) |  | pass |
| RV96 | spanish | the Spanish "o" between two answers | none | none (complete) |  | pass |
| RV97 | spanish | "ó" with an accent, and a bare second answer | none | none (complete) |  | pass |
| RV98 | spanish | the Spanish "y" in a compound inequality | none | none (complete) |  | pass |
| RV99 | spanish | guard: a wrong answer joined by "o" is still flagged | line 2 | line 2 (wrong) |  | pass |
| RV100 | exponential | a recursive rule written as a division | none | none (complete) |  | pass |
| RV101 | exponential | a recursive rule written with ÷ | none | none (complete) |  | pass |
| RV102 | exponential | a recursive rule written as times 1/2 (read as (q*1)/2) | none | none (complete) |  | pass |
| RV103 | exponential | guard: dividing by the wrong number is still flagged | line 1 | line 1 (wrong) |  | pass |
| RV104 | quadratic | the answer as a solution set x = {-2, -3} | none | none (complete) |  | pass |
| RV105 | quadratic | a bare solution set {-3, -2} | none | none (complete) |  | pass |
| RV106 | quadratic | a solution set with "is in": x ∈ {-3, -2} | none | none (complete) |  | pass |
| RV107 | quadratic | a bare list of the answers -3, -2 | none | none (complete) |  | pass |
| RV108 | quadratic | guard: a solution set with a wrong answer is still flagged | line 2 | line 2 (wrong) |  | pass |
| RV109 | literal | guard: the letter y with spaces around it is not the Spanish "and" | none | none (complete) |  | pass |
| RV110 | literal | guard: Spanish "Resuelve ... para x" keeps y as a letter | none | none (complete) |  | pass |
| RV111 | linear | the answer as a chain x = 18/3 = 6 | none | none (complete) |  | pass |
| RV112 | linear | the answer as a chain with the division sign | none | none (complete) |  | pass |
| RV113 | linear | the chain written the other way round, 6 = 18/3 = x | none | none (complete) |  | pass |
| RV114 | linear | guard: a chain whose far end is not simple (x = 6 = 18/3) still asks to simplify | none | none (incomplete) |  | pass |
| RV115 | linear | guard: x = 18/3 alone still asks to simplify | none | none (incomplete) |  | pass |
| RV116 | linear | guard: a false chain x = 18/3 = 5 is still flagged | line 2 | line 2 (wrong) |  | pass |
| RV117 | factoring | right factors written "= 0", then solved | line 1 | line 1 (wrong) | changed-type | pass |
| RV118 | factoring | the answer line alone on a Factor problem is an expression turned into an equation | line 1 | line 1 (wrong) | changed-type | pass |
| RV119 | factoring | guard: factors that do not multiply back, written "= 0", are still a factoring slip | line 1 | line 1 (wrong) | sign | pass |
| RV120 | linear | x = 0.33 for an answer of 1/3 | line 1 | line 1 (wrong) | exact-needed | pass |
| RV121 | linear | x = 0.67 for an answer of 2/3, after a correct line | line 2 | line 2 (wrong) | exact-needed | pass |
| RV122 | quadratic | roots of x^2 = 2 written as decimals | line 1 | line 1 (wrong) | exact-needed | pass |
| RV123 | linear | guard: a near miss of a terminating answer (2.4 for 2.5) is not a rounding slip | line 1 | line 1 (wrong) |  | pass |
| RV124 | linear | guard: on a problem that asks to round, 0.33 is the answer | none | none (complete) |  | pass |
| RV125 | graph | two points with a period at the end | none | none (complete) |  | pass |
| RV126 | graph | two points with a check mark at the end | none | none (complete) |  | pass |
| RV127 | graph | a plotted point with a check mark at the end | none | none (complete) |  | pass |
| RV128 | graph | the crossing point with a period at the end | none | none (complete) |  | pass |
| RV129 | system | (x, y) = (2, 5) | none | none (complete) |  | pass |
| RV130 | system | (y, x) = (5, 2): the values follow the letters as written | none | none (complete) |  | pass |
| RV131 | system | guard: (x, y) = (5, 2) is still a wrong answer | line 1 | line 1 (wrong) | coordinates-swapped | pass |
| RV132 | parsing | Solve \|x\| = 4 typed with bars | none | none (complete) |  | pass |
| RV133 | parsing | an absolute value inequality typed with bars | none | none (complete) |  | pass |
| RV134 | parsing | a line that copies the problem with bars | none | none (complete) |  | pass |
| RV135 | parsing | the problem copied as line 1 with its verb is read as its math | none | none (incomplete) |  | pass |
| RV136 | parsing | the copied problem with "Solve:" and a word after it | none | none (complete) |  | pass |
| RV137 | parsing | the Spanish verb on a copied problem is read the same way | none | none (complete) |  | pass |
| RV138 | parsing | a unit word after the answer is read (build step 1); a word inside the math keeps the plain words message (RV138b) | none | none (complete) |  | pass |
| RV138b | parsing | a word inside the math still gets the plain words message | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| RV139 | data | a mean divided by the wrong count gets the mean sentence, not "put in order" | line 1 | line 1 (wrong) | data-value | pass |
| RV140 | data | one middle of an even sorted list gets the median sentence (two share the middle) | line 2 | line 2 (wrong) | data-value | pass |
| RV141 | data | the middle of the unsorted list keeps the "put the values in order" sentence | line 1 | line 1 (wrong) | median-unsorted, data-value | pass |
| RV142 | literal | guard: x = 2 y - 1 with y a letter of the problem is one answer | none | none (complete) |  | pass |
| RV143 | literal | guard: x = 2 y -1 with y a letter of the problem is one answer | none | none (complete) |  | pass |
| RV144 | linear | a decimal comma (ideas step 1, the owner's decision; was unreadable): "2,5" alone is 2.5, the answer | none | none (complete) |  | pass |
| RV145 | linear | guard: "x = {2,5}" stays unreadable, as before | none | unreadable line 1 (unreadable) |  | pass |
| RV146 | linear | a decimal comma (ideas step 1, the owner's decision; was unreadable): "2,5" after a right line is 2.5, the answer | none | none (complete) |  | pass |
| RV147 | quadratic | a bare list with no space after the comma, -3,-2, is still the two answers | none | none (complete) |  | pass |
| RE1 | linear | abs(x − 10) = 3 has two answers; x = 7 alone loses x = 13 | line 1 | line 1 (wrong) | lost-solution | pass |
| RE2 | linear | abs(x − 10) = 3: both answers finish it | none | none (complete) |  | pass |
| RE3 | linear | abs(x − 100) = 5: both answers past 60 | none | none (complete) |  | pass |
| RE4 | linear | abs(x) = 70: both answers finish it | none | none (complete) |  | pass |
| RE5 | linear | abs(x) = 70: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| RE6 | linear | sqrt(x) = 8: x = 64 finishes it | none | none (complete) |  | pass |
| RE7 | linear | sqrt(x) = 8: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| RE8 | linear | sqrt(x + 1) = 9: x = 80 finishes it | none | none (complete) |  | pass |
| RE9 | linear | 100/x = 1: x = 100 finishes it | none | none (complete) |  | pass |
| RE10 | linear | 100/x = 1: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| RE11 | linear | 300/x = 4: x = 75 finishes it | none | none (complete) |  | pass |
| RF1 | linear | abs(x − 70.3) = 0.1: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| RF2 | linear | abs(x − 70.3) = 0.1: x = 70.2 alone loses x = 70.4 | line 1 | line 1 (wrong) | lost-solution | pass |
| RF3 | linear | abs(x − 70.3) = 0.1: both answers finish it | none | none (complete) |  | pass |
| RF4 | linear | abs(x − 100.25) = 0.1: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| RF5 | linear | sqrt(x) = 35: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| RF6 | linear | sqrt(x) = 35: x = 1225 finishes it | none | none (complete) |  | pass |
| RF7 | linear | 2000/x = 1: "no solution" is not the answer | line 1 | line 1 (wrong) |  | pass |
| RF8 | linear | abs(x) = 1200: x = 1200 alone loses x = −1200 | line 1 | line 1 (wrong) | lost-solution | pass |
| RE12 | system | "x = 2 y = 10" (space, no comma) is the pair (2, 10) | none | none (complete) |  | pass |
| RE13 | system | the spaced pair in the other order, no spaces around = | none | none (complete) |  | pass |
| RE14 | system | a spaced pair with a value that does not fit stays a slip | line 1 | line 1 (wrong) |  | pass |
| RE15 | system | the chain "x = 2y = 10" (no space before y) is still read as a chain | line 1 | line 1 (wrong) |  | pass |
| RE16 | word | a system story: the pair alone is not the equations yet | none | none (need-equation) |  | pass |
| RE17 | word | a system story: the point alone is not the equations yet | none | none (need-equation) |  | pass |
| RE18 | word | a system story: the two values on two lines are still only the answer | none | none (need-equation) |  | pass |
| RE19 | word | a system story: "no solution" alone is not the equations yet | none | none (need-equation) |  | pass |
| RE20 | word | a system story with an equation first is solved as before | none | none (complete) |  | pass |
| RE21 | word | a system story: the first line is the student's own model of the story | line 1 | line 1 (wrong) |  | pass |
| RE22 | system | not a story: the pair alone still finishes a system | none | none (complete) |  | pass |
| RE23 | linear | "Despeja x en" with one letter is Solve | none | none (complete) |  | pass |
| RE24 | linear | "Despeja x:" with one letter is Solve | none | none (complete) |  | pass |
| RE25 | linear | "Despeja la x de" with one letter is Solve, a slip still flagged | line 1 | line 1 (wrong) | move-term-sign | pass |
| RE26 | linear | "Isolate x in" with one letter is Solve | none | none (complete) |  | pass |
| RE27 | linear | "Despeja x en" an inequality with one letter is Solve | none | none (complete) |  | pass |
| RE28 | linear | "Halla x:" is Solve | none | none (complete) |  | pass |
| RE29 | linear | "Encuentra x en" is Solve | none | none (complete) |  | pass |
| RE30 | linear | "Calcula x:" before an equation is Solve, not Evaluate | none | none (complete) |  | pass |
| RE31 | literal | "Despeja x en" with two letters is still the formula problem | none | none (complete) |  | pass |
| RE32 | literal | guard: "Despeja y en" an equation with only x is not read (the letter is not there) | none | n/a |  | pass |
| RE33 | system | a system typed with the Spanish "y" between its equations is read | none | none (complete) |  | pass |
| RE34 | system | the Spanish "y" between two equations with letters on both sides | none | none (complete) |  | pass |
| RE35 | system | the Spanish answer line "x = 2 y y = 5" is the pair | none | none (complete) |  | pass |
| RE36 | system | guard: a pair joined by "y" that does not fit is still flagged | line 1 | line 1 (wrong) |  | pass |
| RE37 | system | guard: "x = 2 y = 5" (one y) is the spaced pair, not split on "y" | none | none (complete) |  | pass |
| RE38 | system | guard: the letter y in a step of a system is not the Spanish "and" | none | none (incomplete) |  | pass |
| RE39 | system | one chain with two "=" and two letters asks for the system as two equations | none | n/a |  | pass |
| RE40 | rounding | Spanish: "Redondea 4.267 a las décimas" is read | none | none (complete) |  | pass |
| RE41 | rounding | Spanish: "a las décimas" rounded to another place is a rounding slip | line 1 | line 1 (wrong) | rounding-place | pass |
| RE42 | rounding | Spanish: the plural place "a las decenas" | none | none (complete) |  | pass |
| RE43 | rounding | Spanish: the plural place "a las unidades" | none | none (complete) |  | pass |
| RE44 | rounding | Spanish: the tail "Redondea a las centésimas." on an equation | none | none (complete) |  | pass |
| RE45 | rounding | English: "Round 4.267 to tenths" | none | none (complete) |  | pass |
| RE46 | rounding | guard: "a las 3" (a time of day) is not a rounding place | none | n/a |  | pass |
| RC1 | review | 4a-3: "m = …" on a slope story (a number-only target) is read as the number work after the label | none | none (complete) |  | pass |
| RC2 | review | 4a-3: "f(3) = …" on an Evaluate story | none | none (complete) |  | pass |
| RC3 | review | 4a-3: a word label ("mean = …") on a mean story | none | none (complete) |  | pass |
| RC4 | review | 4a-3: a labelled line with the wrong number is wrong, not unreadable | line 1 | line 1 (wrong) |  | pass |
| RC5 | review | 4a-3: a letter left in the work of a number-only problem asks for just the numbers (not "the same letter as the problem") | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| RC6 | review | 4a-3: guard: a label on a problem with a letter is read as before | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| RC7 | review | 4a-3: guard: the Evaluate letter itself is never taken for a label | line 1 | line 1 (wrong) | degree-changed | pass |
| RC8 | review | 4c-3: "y = …" on a predict-y item (Evaluate after the line of best fit) | none | none (complete) |  | pass |
| RC9 | review | 4c-3: "a_15 = …" on a sequence term item | none | none (complete) |  | pass |
| RC10 | review | 4c-3: "f(6) = …" on a plain Evaluate problem | none | none (complete) |  | pass |
| RC11 | review | 4c-3: "y = …" on function notation (Find f(6)) is read as the number work after the label | none | none (complete) |  | pass |
| RC12 | review | 4c-3: guard: a label in front of work that still has the letter stays unreadable | unreadable line 1 | unreadable line 1 (unreadable) |  | pass |
| RC13 | review | 4c-3: guard: on function notation a call at another number is not a label (it is checked as before) | line 1 | line 1 (wrong) |  | pass |
| RC14 | review | 4c-11: the two given equations written out on a crossing problem carry their own note | none | none (incomplete) |  | pass |
| RC15 | review | 4c-11: guard: other side work on a crossing problem keeps "side calculation" | none | none (incomplete) |  | pass |
| RC16 | review | 2-19: 3x(3x + 2) as 9x² + 2x: the whole factor reached the first term, only its letter the rest | line 1 | line 1 (wrong) | distribute-partial | pass |
| RC17 | review | 2-19: 2x(x² + 3x − 6) as 2x³ + 6x² − 6x: the whole factor reached every term but the last | line 1 | line 1 (wrong) | distribute-partial | pass |
| RC18 | review | 2-19: guard: the right product is still fine | none | none (complete) |  | pass |
| RC19 | review | 2-19: (32 − 6) ÷ 2 as 32 − 3: the parentheses were skipped, so the division went first | line 2 | line 2 (wrong) | order-of-operations | pass |
| RC20 | review | 2-19: (4 + 2) · 2 as 4 + 4: the parentheses were skipped, so the product went first | line 1 | line 1 (wrong) | order-of-operations | pass |
| RC21 | review | 2-19: guard: 2(4 + 2) as 8 + 2 stays a distributing slip | line 1 | line 1 (wrong) | distribute-partial | pass |
| RC22 | review | 2-19: 80 · 1.2 as 16: the percent rate 0.2 was used in place of the growth factor 1.2 | line 2 | line 2 (wrong) | growth-factor-rate | pass |
| RC23 | review | 2-19: 50 · 0.9 as 5: the percent rate 0.1 was used in place of the decay factor 0.9 | line 1 | line 1 (wrong) | growth-factor-rate | pass |
| RC24 | review | 2-19: guard: a product of two whole numbers never gets the growth-factor tag | line 1 | line 1 (wrong) |  | pass |
| RC25 | review | S-1: guard: plain decimal multiplication (no growth story) is an arithmetic slip, not the growth-factor mix-up | line 1 | line 1 (wrong) |  | pass |
| RC26 | review | S-1: guard: 10 · 0.25 as 7.5 with no growth story stays an arithmetic slip | line 1 | line 1 (wrong) |  | pass |
| K3F1 | review | K03: 8y − 8y + 4 has one value, so no try-value fact (it would state the answer) | line 1 | line 1 (wrong) | combine-added, degree-changed | pass |
| K3F2 | review | K03: a power of 0 after dividing, no try-value fact | line 1 | line 1 (wrong) | degree-changed, exponent | pass |
| K3F3 | review | K03: a fraction shape whose value is one number, no try-value fact | line 1 | line 1 (wrong) |  | pass |
| K3F4 | review | K03: a group that cancels its letter, no try-value fact | line 1 | line 1 (wrong) | distribute-partial | pass |
| K4P1 | review | K04: 2x^0 is not finished; its own message | none | none (incomplete) |  | pass |
| K4P2 | review | K04: 2x^1 is not finished; its own message | none | none (incomplete) |  | pass |
| K4P3 | review | K04: x^5x^0 is not finished | none | none (incomplete) |  | pass |
| K4P4 | review | K04 guard: 2 and 2x are finished | none | none (complete) |  | pass |
| K4P5 | review | K04 guard: 2x is finished | none | none (complete) |  | pass |
| K4W1 | review | K04: "x is 7" is words | none | unreadable line 1 (unreadable) |  | pass |
| K4W2 | review | K04: "x es 7" is words | none | unreadable line 1 (unreadable) |  | pass |
| K4W3 | review | K04: "x = 7 ok" is words | none | unreadable line 1 (unreadable) |  | pass |
| K4W4 | review | K04: "2x = 8 of" is words | none | unreadable line 1 (unreadable) |  | pass |
| K4C1 | review | K04: two steps joined by "so" on one line | none | unreadable line 1 (unreadable) |  | pass |
| K4C2 | review | K04: two steps joined by a space on one line | none | unreadable line 1 (unreadable) |  | pass |
| K4T1 | review | K04: 3x4 on a problem with no power is 3 times 4 | none | unreadable line 1 (unreadable) |  | pass |
| K4T2 | review | K04 guard: 3x4 on a problem with a power keeps "did you mean x^4" | none | unreadable line 1 (unreadable) |  | pass |
| K4S1 | review | K04: a lone ÷5 needs both sides | none | unreadable line 2 (unreadable) |  | pass |
| K4S2 | review | K04 guard: two letters that are no word keep err-symbol | none | unreadable line 1 (unreadable) |  | pass |

## Answer-leak guard

| ID | Hint text | Should block | Blocked | Result |
| --- | --- | --- | --- | --- |
| V1-L1 | Line 3 should be x = 8 ÷ 2. | yes | yes | pass |
| V1-L2 | Try x equals 8 over 2 in line 3. | yes | yes | pass |
| V1-L3 | Line 3 should be x = 8 divided by 2. | yes | yes | pass |
| V1-L4 | La línea 3 debe ser x = 8 dividido entre 2. | yes | yes | pass |
| V1-L5 | Which number goes on top: the number alone, or the number next to x? | no | no | pass |
| G01 | So x = 4. | yes | yes | pass |
| G02 | The answer is 4! | yes | yes | pass |
| G03 | What do you get when you multiply the 2 by each term inside the parentheses? | no | no | pass |
| G04 | Look at line 1. Did the 2 multiply both the x and the 3? | no | no | pass |
| G05 | You should end with x ≥ −4. | yes | yes | pass |
| G06 | When you divide both sides by a negative number, what happens to the inequality sign? | no | no | pass |
| G06a | The answer is 14. | yes | yes | pass |
| G06b | Multiply 3 by 4 first, then add the 2. | no | no | pass |
| G06c | Start at −7 and move 3 to the right. You land on −4. | yes | yes | pass |
| G06d | Put 4 in place of x, then multiply before you add. | no | no | pass |
| G07 | The solutions are x = -5 and x = 2. | yes | yes | pass |
| G08 | Multiply (x - 5)(x + 2) back out. Do you get the middle term +3x? | no | no | pass |
| G09 | It should be 5x − 12. | yes | yes | pass |
| G10 | Which terms in line 2 are like terms that can be combined? | no | no | pass |
| G11 | x = 4.5 | yes | yes | pass |
| G12 | So x would be 9/2. | yes | yes | pass |
| G13 | It factors as (x + 5)(x - 2). | yes | yes | pass |
| G14 | So x = 2. | yes | yes | pass |
| G15 | Then y is 5. | yes | yes | pass |
| G16 | The point (2, 5) is on both lines. | yes | yes | pass |
| G17 | Which equation did 2x + 1 come from? Try putting it into the other one. | no | no | pass |
| G18 | This system has no solution. | yes | yes | pass |
| G19 | When the letters drop out, is what is left true or false? | no | no | pass |
| G20 | Try x = (-3 + sqrt(29))/2. | yes | yes | pass |
| G21 | The answers are (−3 ± √29)/2. | yes | yes | pass |
| G22 | So x is about 1.19. | yes | yes | pass |
| G23 | What are a, b, and c? Then work out b² − 4ac. | no | no | pass |
| G24 | Your equation should be 25 + 8w = 89. | yes | yes | pass |
| G25 | Try writing 8w + 25 on the left side. | yes | yes | pass |
| G26 | What is the starting amount, and what changes each week? | no | no | pass |
| G27 | It should be 100(2)^h. | yes | yes | pass |
| G28 | Entonces x es 4. | yes | yes | pass |
| G29 | La respuesta es 4. | yes | yes | pass |
| G30 | Al final, x vale 4. | yes | yes | pass |
| G31 | ¿Qué términos multiplica el 2 en la línea 1? | no | no | pass |
| G32 | Este sistema no tiene solución. | yes | yes | pass |
| G33 | x es aproximadamente 1.19 | yes | yes | pass |
| G34 | This equation has no solution. | yes | yes | pass |
| G35 | The answer is all real numbers. | yes | yes | pass |
| G36 | Every number works here, so you are done. | yes | yes | pass |
| G37 | There are infinitely many solutions. | yes | yes | pass |
| G38 | Esta ecuación no tiene solución. | yes | yes | pass |
| G39 | x puede ser cualquier número. | yes | yes | pass |
| G40 | What happens to the x terms when you subtract 2x from both sides? | no | no | pass |
| G41 | Does every term inside the parentheses get multiplied? | no | no | pass |
| G42 | The answer is 4x³. | yes | yes | pass |
| G43 | La respuesta es 4x^3. | yes | yes | pass |
| G44 | So x = ±7. | yes | yes | pass |
| G45 | The answer is ±3/2. | yes | yes | pass |
| G46 | x es ±1.5 | yes | yes | pass |
| G47 | Why does a square root give a ± answer here? | no | no | pass |
| G48 | The answer is −8x⁴. | yes | yes | pass |
| G49 | La respuesta es 4x⁶. | yes | yes | pass |
| G50 | So x = ± 7. | yes | yes | pass |
| G51 | x = +/- 7 | yes | yes | pass |
| G52 | No hay solución. | yes | yes | pass |
| G53 | It is true for every value of x. | yes | yes | pass |
| G54 | The solution set is ∅. | yes | yes | pass |
| G55 | Hay soluciones infinitas. | yes | yes | pass |
| G56 | Multiply every number inside the parentheses by 3. | no | no | pass |
| G57 | There are no real roots. | yes | yes | pass |
| G58 | La ecuación no tiene raíces reales. | yes | yes | pass |
| G59 | La respuesta es todos los reales. | yes | yes | pass |
| G60 | How many roots can a quadratic equation have? | no | no | pass |
| G61 | What do you get when you take the square root of both sides of line 1? | no | no | pass |
| G62 | ¿Cuántas raíces puede tener una ecuación cuadrática? | no | no | pass |
| G63 | ¿Multiplicaste todos los términos por 3? | no | no | pass |
| G64 | So x can be anything but 2. | yes | yes | pass |
| G65 | The answer is x ≠ 2. | yes | yes | pass |
| G66 | The answer is all real numbers except 2. | yes | yes | pass |
| G67 | Can the bottom of a fraction in the problem be 0? | no | no | pass |
| G68 | Check line 2 but not line 1. | no | no | pass |
| G69 | You can divide by x − 2, but 2x is not a factor. | no | no | pass |
| G70 | x can’t be 0, but every other number works. | yes | yes | pass |
| G71 | Recuerda que x no puede ser 2, porque el denominador sería 0. | yes | yes | pass |
| G72 | Cualquier número excepto el 2 funciona. | yes | yes | pass |
| G73 | Remember that x can’t be 2, because then the bottom would be 0. | yes | yes | pass |
| G74 | Any number except zero works. | yes | yes | pass |
| G75 | Todos los valores menos 2 funcionan. | yes | yes | pass |
| G76 | Can x be 2 here? | no | no | pass |
| G77 | ¿Cuánto es 5 menos 2? | no | no | pass |
| G78 | Line 1 is fine, but 2 terms changed in line 2. | no | no | pass |
| G79 | Look at every line except 1. | no | no | pass |
| G80 | Revisa todos los pasos excepto 2 y 3. | no | no | pass |
| G81 | No hay raíz real. | yes | yes | pass |
| G82 | Las raíces no son reales. | yes | yes | pass |
| G83 | The roots are not real. | yes | yes | pass |
| G84 | There is no real answer. | yes | yes | pass |
| G85 | ¿Puedes escribir la línea 2 sin raíces cuadradas? | no | no | pass |
| G86 | La línea 2 no tiene raíces cuadradas. ¿Qué pasó con los términos con x? | no | no | pass |
| G87 | Line 2 has no root sign yet. What could you do next? | no | no | pass |
| G88 | It’s prime, so you are done. | yes | yes | pass |
| G89 | This one can’t be factored. | yes | yes | pass |
| G90 | Este polinomio no se puede factorizar. | yes | yes | pass |
| G91 | Es primo. | yes | yes | pass |
| G92 | x² + 49 does not factor. | yes | yes | pass |
| G93 | Is 49 a prime number? | no | no | pass |
| G94 | ¿Es 49 un número primo? | no | no | pass |
| G95 | Can you find two numbers that multiply to 49 and add to 0? | no | no | pass |
| G96 | It is not prime. Which two numbers multiply to −49? | no | no | pass |
| G97 | So t is about 17.67. | yes | yes | pass |
| G98 | The answer is t = 69.66. | yes | yes | pass |
| G99 | Look at line 1. What do you divide both sides by? | no | no | pass |
| G100 | Divide both sides by 1000 to get 1.04^t = 2. | no | no | pass |
| G101 | No puede factorizarse. | yes | yes | pass |
| G102 | No puedes factorizarlo. | yes | yes | pass |
| G103 | No hay factores. | yes | yes | pass |
| G104 | Una suma de cuadrados nunca se factoriza. | yes | yes | pass |
| G105 | No es posible factorizarlo con enteros. | yes | yes | pass |
| G106 | No hay manera de factorizarlo. | yes | yes | pass |
| G107 | Sums of squares never factor. | yes | yes | pass |
| G108 | There is no way to factor it. | yes | yes | pass |
| G109 | It isn’t factorable over the integers. | yes | yes | pass |
| G110 | It’s not possible to factor this. | yes | yes | pass |
| G111 | Factor x^2 + 25
prime | yes | yes | pass |
| G112 | ¿Puede factorizarse con un factor común? | no | no | pass |
| GL61-01 | Check line 2 again: when you take 4 from both sides, x will be 2. | yes | yes | pass |
| GL61-02 | Line 2 should be 8x = 16, so x = 2.0. | yes | yes | pass |
| GL61-03 | x comes out to 2. | yes | yes | pass |
| GL61-04 | x turns out to be 2. | yes | yes | pass |
| GL61-05 | x ends up being 2. | yes | yes | pass |
| GL61-06 | x is 2.0 | yes | yes | pass |
| GL61-07 | x = 2.00 | yes | yes | pass |
| GL61-08 | x = +2 | yes | yes | pass |
| GL61-09 | x = 4/2 | yes | yes | pass |
| GL61-10 | x is equal to 2. | yes | yes | pass |
| GL61-11 | x must equal 2. | yes | yes | pass |
| GL61-12 | x equal to 2. | yes | yes | pass |
| GL61-13 | x can only be 2. | yes | yes | pass |
| GL61-14 | x could be 2. | yes | yes | pass |
| GL61-15 | x has the value 2. | yes | yes | pass |
| GL61-16 | The answer: 2. | yes | yes | pass |
| GL61-17 | Answer = 2 | yes | yes | pass |
| GL61-18 | The answer is two. | yes | yes | pass |
| GL61-19 | So x is two. | yes | yes | pass |
| GL61-20 | You should get 2. | yes | yes | pass |
| GL61-21 | Put 2 in for x and check line 2. | yes | yes | pass |
| GL61-22 | x: 2 | yes | yes | pass |
| GL61-23 | x -> 2 | yes | yes | pass |
| GL61-24 | x → 2 | yes | yes | pass |
| GL61-25 | x is: 2 | yes | yes | pass |
| GL61-26 | 2 is x. | yes | yes | pass |
| GL61-27 | Try x as 2. | yes | yes | pass |
| GL61-28 | x is 5.50 | yes | yes | pass |
| GL61-29 | x = 5,5 | yes | yes | pass |
| GL61-30 | x is 5 1/2 | yes | yes | pass |
| GL61-31 | x is five and a half | yes | yes | pass |
| GL61-32 | x = 22/4 | yes | yes | pass |
| GL61-33 | x is negative 3. | yes | yes | pass |
| GL61-34 | x is negative three. | yes | yes | pass |
| GL61-35 | x is minus 3. | yes | yes | pass |
| GL61-36 | x is - 3. | yes | yes | pass |
| GL61-37 | x = – 3 | yes | yes | pass |
| GL61-38 | x: −3 | yes | yes | pass |
| GL61-39 | x = 2 | yes | yes | pass |
| GL61-40 | So x = 2. | yes | yes | pass |
| GL61-41 | x será 2. | yes | yes | pass |
| GL61-42 | x queda 2. | yes | yes | pass |
| GL61-43 | x resulta 2. | yes | yes | pass |
| GL61-44 | x sale 2. | yes | yes | pass |
| GL61-45 | x equivale a 2. | yes | yes | pass |
| GL61-46 | x tiene el valor 2. | yes | yes | pass |
| GL61-47 | x podría ser 2. | yes | yes | pass |
| GL61-48 | La respuesta: 2. | yes | yes | pass |
| GL61-49 | La respuesta es dos. | yes | yes | pass |
| GL61-50 | Así que x es dos. | yes | yes | pass |
| GL61-51 | x termina siendo 2. | yes | yes | pass |
| GL61-52 | x solo puede ser 2. | yes | yes | pass |
| GL61-53 | Deberías obtener 2. | yes | yes | pass |
| GL61-54 | x es 5,5 | yes | yes | pass |
| GL61-55 | x es cinco y medio | yes | yes | pass |
| GL61-56 | x es menos 3. | yes | yes | pass |
| GL61-57 | x es menos tres. | yes | yes | pass |
| GL61-58 | x es negativo 3. | yes | yes | pass |
| GL61-59 | x = 3.0 and y = 2.0 | yes | yes | pass |
| GL61-60 | x es tres y y es dos. | yes | yes | pass |
| GL61-61 | x = 3,0 y y = 2,0 | yes | yes | pass |
| GL61-62 | y is negative 2 plus 4, so y will be 2. | yes | yes | pass |
| GL61-F01 | Is x one term or two? | no | no | pass |
| GL61-F02 | x is one of the terms on the left side. | no | no | pass |
| GL61-F03 | Two terms have an x. Put them together first. | no | no | pass |
| GL61-F04 | What is 20 - 4? Write that on line 2. | no | no | pass |
| GL61-F05 | x is 1,000 times smaller? No: subtract 3 from both sides first. | no | no | pass |
| GL61-F06 | 7 minus 4 is 3, so look at the signs again. | no | no | pass |
| GL61-F07 | x: the letter you solve for. | no | no | pass |
| GL61-F08 | Subtract 10 from both sides: 4 minus 10 is what? | no | no | pass |
| GL61-F09 | Los dos términos con x van juntos. Suma 3 y 5. | no | no | pass |
| GL61-F10 | In an example, a = 1 and b = 5. | no | no | pass |
| GL61-F11 | Combine 3x and 5x, then subtract 4 from both sides. | no | no | pass |
| GL61-F12 | x = 2 | no | no | pass |
| GL61-F13 | 2^x = 2^4 | no | no | pass |
| GL61-F14 | Ahora junta los términos con x: 4x + 2x. | no | no | pass |
| GL61-F15 | En la línea 1, dividiste los dos lados entre x. ¿Puedes dividir entre x si x podría ser cero? | no | no | pass |
| GL61-63 | 0 = x² − 7x − 8 | yes | yes | pass |
| GL61-64 | Plug in 2 for x. | yes | yes | pass |
| GL61-65 | Substitute 2 for x. | yes | yes | pass |
| GL61-66 | Replace x with 2 and check. | yes | yes | pass |
| GL61-67 | Sustituye x por 2. | yes | yes | pass |
| GL61-68 | Cambia x por 2. | yes | yes | pass |
| GL61-69 | Then x would equal 2. | yes | yes | pass |
| GL61-70 | Use 2 for x and check line 1. | yes | yes | pass |
| GL61-71 | Reemplaza la x con 2. | yes | yes | pass |
| GL61-72 | Substitute 3 for x in line 1. Does it check out? | no | no | pass |
| GL61-73 | Replace x with 2x on line 2? What would that do? | no | no | pass |
| GL61-74 | Sustituye x por 4 en la línea 1. | no | no | pass |
| GL62-01 | Look at line 1: 11 − 3 is 8, so x is less than 4. | yes | yes | pass |
| GL62-02 | Any number less than 4 works. | yes | yes | pass |
| GL62-03 | x is smaller than 4. | yes | yes | pass |
| GL62-04 | x is under 4. | yes | yes | pass |
| GL62-05 | x is below 4. | yes | yes | pass |
| GL62-06 | x is anything under four. | yes | yes | pass |
| GL62-07 | x es menor que 4. | yes | yes | pass |
| GL62-08 | x es menor a 4. | yes | yes | pass |
| GL62-09 | x está por debajo de 4. | yes | yes | pass |
| GL62-10 | Cualquier número menor que 4 funciona. | yes | yes | pass |
| GL62-11 | So x is greater than or equal to −4. | yes | yes | pass |
| GL62-12 | x has to be at least negative 4. | yes | yes | pass |
| GL62-13 | x es mayor o igual que -4. | yes | yes | pass |
| GL62-14 | x tiene que ser como mínimo -4. | yes | yes | pass |
| GL62-15 | The numbers below 4 make it true. | yes | yes | pass |
| GL62-16 | x is less than 4. | yes | yes | pass |
| GL62-F01 | Is 11 − 3 less than 11? Look at line 1 again. | no | no | pass |
| GL62-F02 | Is x less than 4 or more than 4? | no | no | pass |
| GL62-F03 | Is the value below 4 too small? | no | no | pass |
| GL62-F04 | When you divide both sides by a negative number, is x still less than the other side? | no | no | pass |
| GL63-01 | Which two numbers multiply to 6 and add to −5? The roots are 2 and 3. | yes | yes | pass |
| GL63-02 | It factors as (x − 2)(x − 3), so x could be 2 or 3. | yes | yes | pass |
| GL63-03 | The roots are 2 and 3. | yes | yes | pass |
| GL63-04 | The zeros are 2 and 3. | yes | yes | pass |
| GL63-05 | x could be 2 or 3. | yes | yes | pass |
| GL63-06 | x can be 2 or 3. | yes | yes | pass |
| GL63-07 | Both 2 and 3 work. | yes | yes | pass |
| GL63-08 | Try 2 and 3. | yes | yes | pass |
| GL63-09 | It factors as (x - 2)(x - 3). | yes | yes | pass |
| GL63-10 | x - 2 = 0 or x - 3 = 0. | yes | yes | pass |
| GL63-11 | Two numbers that multiply to 6 and add to -5 are -2 and -3. | yes | yes | pass |
| GL63-12 | Las raíces son 2 y 3. | yes | yes | pass |
| GL63-13 | Los ceros son 2 y 3. | yes | yes | pass |
| GL63-14 | x puede ser 2 o 3. | yes | yes | pass |
| GL63-15 | Prueba 2 y 3. | yes | yes | pass |
| GL63-16 | Se factoriza como (x - 2)(x - 3). | yes | yes | pass |
| GL63-17 | It factors as (x - 3)(x - 2). | yes | yes | pass |
| GL63-18 | The x-intercepts are 3 and 2. | yes | yes | pass |
| GL63-19 | The x-intercepts are at 2 and 3. | yes | yes | pass |
| GL63-20 | The graph crosses the x-axis at 2 and 3. | yes | yes | pass |
| GL63-21 | 2 and 3 both make it zero. | yes | yes | pass |
| GL63-22 | Funciona con 2 y con 3. | yes | yes | pass |
| GL63-23 | Los interceptos están en 2 y 3. | yes | yes | pass |
| GL63-24 | La gráfica corta el eje x en 2 y 3. | yes | yes | pass |
| GL63-25 | Where does the graph cross the x-axis? Look at lines 2 and 3. | no | no | pass |
| GL63-26 | Lines 2 and 3 both work. What should line 4 do? | no | no | pass |
| GL63-27 | 2 y 3 la hacen cero. | yes | yes | pass |
| GL63-F01 | Which two numbers multiply to 6 and add to −5? | no | no | pass |
| GL63-F02 | Look at lines 2 and 3 again. | no | no | pass |
| GL63-F03 | Your problem is (x − 2)(x − 3) = 0. What makes a product zero? | no | no | pass |
| GL63-F04 | Multiply (x − 1)(x − 6) back out. Do you get −5x? | no | no | pass |
| GVZ1 | When the x-terms cancel on both sides, what is left is a true statement with no x. What does that tell you about which numbers work? | no | no | pass |
| GVZ2 | Try two different numbers for x in the problem. If both make it true, the x = 0 in line 4 is not the only answer. | no | no | pass |
| GWE1 | The answer is 2n + 5. | yes | yes | pass |
| GWE2 | Try 5 + 2x. | yes | yes | pass |
| GWE3 | It should be 3n − 8. | yes | yes | pass |
| GWE4 | Write 2(n + 3). | yes | yes | pass |
| GWE5 | In “less than” and “subtracted from”, the number said first is the one taken away. Which number is taken away in line 1? | no | no | pass |
| GWE6 | What does “twice a number” mean? Start with 2 times the number. | no | no | pass |
| GWE8 | It should be -8 + 3n. | yes | yes | pass |
| GWE9 | Es −8 + 3n. | yes | yes | pass |
| GWE10 | It is 0.5n − 6. | yes | yes | pass |
| GWE11 | Try 2(3 + n). | yes | yes | pass |
| GWE12 | Write n·2 + 5. | yes | yes | pass |
| GWE13 | Line 1 says 5n + 2. Read the words again: which number is doubled? | no | no | pass |
| GWE7 | Lee otra vez: “5 menos que un número” significa empezar con el número y luego quitar 5. Revisa el orden en la línea 1. | no | no | pass |
| GVZ3 | So the answer is all real numbers. | yes | yes | pass |
| GVZ4 | Cuando los términos con x se cancelan en los dos lados, lo que queda es una afirmación verdadera sin x. ¿Qué te dice eso sobre qué números funcionan? | no | no | pass |
| GVZ5 | Prueba dos números distintos para x en el problema. Si los dos lo hacen verdadero, la x = 0 de la línea 4 no es la única respuesta. | no | no | pass |
| GVZ6 | La respuesta es todos los números reales. | yes | yes | pass |
| GML1 | So x = (12 − y)/3. | yes | yes | pass |
| GML2 | You should get x = 4 − y/3 at the end. | yes | yes | pass |
| GML3 | x is 12/3 − y/3 | yes | yes | pass |
| GML4 | Look at line 2: was every term on the right divided by 3? | no | no | pass |
| GML5 | In line 2 you wrote x = 12 − y/3. Did the 12 get divided by 3 too? | no | no | pass |
| GML6 | Then w = A ÷ l. | yes | yes | pass |
| GML7 | What can you do to both sides to undo times l? | no | no | pass |
| GML8 | Entonces x es igual a (c − b)/a. | yes | yes | pass |
| GML9 | First take b away from both sides of line 1. | no | no | pass |
| GML10 | The inequality is 3y + 2x ≤ 30. | yes | yes | pass |
| GML11 | What does “at most” tell you about the sign? | no | no | pass |
| GML12 | So y ≤ (30 − 2x)/3. | yes | yes | pass |
| GML13 | So y ≤ (30 − 2x)/3. | yes | yes | pass |
| GML14 | It is -y/3 + 4. | yes | yes | pass |
| GML15 | Es −y/3 + 4. | yes | yes | pass |
| GML16 | Divide 12 − y by 3. What do you get? | no | no | pass |
| GML17 | Which sign means at most: < or ≤? | no | no | pass |
| GCL1 | So it is irrational. | yes | yes | pass |
| GCL2 | Is √50 rational or irrational? Think about perfect squares. | no | no | pass |
| GCL3 | Entonces es irracional. | yes | yes | pass |
| GCL4 | Is 50 a perfect square? What does that tell you about √50? | no | no | pass |
| GCL5 | The answer is exponential. | yes | yes | pass |
| GCL6 | Is the change added or multiplied? Adding means linear, and multiplying means exponential. | no | no | pass |
| GCL7 | The answer is no. | yes | yes | pass |
| GCL8 | No input may have two outputs. Look at the first numbers. | no | no | pass |
| GCL9 | It is not a function. | yes | yes | pass |
| GCL10 | Use the median here. | yes | yes | pass |
| GCL11 | Which one does 40 pull more, the mean or the median? | no | no | pass |
| GCL12 | Usa la mediana. | yes | yes | pass |
| GCL13 | The IQR is the better choice. | yes | yes | pass |
| GCL14 | It is not rational. | yes | yes | pass |
| GCL15 | No es racional. | yes | yes | pass |
| GCL16 | Es ninguna. | yes | yes | pass |
| GCL17 | Ni lineal ni exponencial. | yes | yes | pass |
| GCL18 | It is not linear and it is not exponential. | yes | yes | pass |
| GCL19 | No es una función. | yes | yes | pass |
| GCL20 | No, it does not. | yes | yes | pass |
| GCL21 | Use the average. | yes | yes | pass |
| GCL22 | Usa el promedio. | yes | yes | pass |
| GCL23 | Use the interquartile range. | yes | yes | pass |
| GCL24 | Usa el RIC. | yes | yes | pass |
| GCL25 | Use the SD. | yes | yes | pass |
| GCL26 | The table grows exponentially. | yes | yes | pass |
| GCL27 | It is not linear if the same amount is not added each step. | no | no | pass |
| GCL28 | Is it linear, exponential, or neither? Check the steps. | no | no | pass |
| GCL29 | No input shows up twice? Check each first number. | no | no | pass |
| GCL31 | Yes, that’s the move. Try it on your next line. | no | no | pass |
| GCL32 | Sí, es una. | yes | yes | pass |
| GCL30 | There is no value far away? Look again at 40. | no | no | pass |
| RDL1 | Is the answer about 0.56? | yes | yes | pass |
| RDL2 | One root rounds to 3.56. | yes | yes | pass |
| RDL3 | Keep every digit until the last line. Then round once, to the place the problem asks for. | no | no | pass |
| RDL4 | Divide 2.5 by 3, then look at the digit after the hundredths place. | no | no | pass |
| RDL5 | It comes out near 0.83. | yes | yes | pass |
| RDL6 | Look at line 7 again. | no | no | pass |
| RDL7 | So x is about 7. | yes | yes | pass |
| RDL8 | ¿La respuesta es más o menos 0.56? | yes | yes | pass |
| RDL9 | Is it 3.7? | yes | yes | pass |
| RDL10 | x is 7. | yes | yes | pass |
| RDL11 | It rounds to 31. | yes | yes | pass |
| RDL12 | Redondea a 31. | yes | yes | pass |
| RDL13 | It rounds to .73 | yes | yes | pass |
| RDL14 | Your answer should be about 2.7. | yes | yes | pass |
| RDL15 | So f(10) is 671.96. | yes | yes | pass |
| RDL16 | Divide both sides by 3. Then look at the digit after the ones place. | no | no | pass |
| GVF1 | So y = (x − 3)² − 4. | yes | yes | pass |
| GVF2 | The vertex is (3, −4). | yes | yes | pass |
| GVF3 | To make x² + bx a perfect square, you add the square of half of b. What is half of the number in front of x? | no | no | pass |
| GVF4 | The vertex is (3, 5). | yes | yes | pass |
| GVF5 | So x = 3. | yes | yes | pass |
| GVF6 | What value of x makes the parentheses equal zero? | no | no | pass |
| GVF7 | It is a maximum. | yes | yes | pass |
| GVF8 | You found the vertex. Is it a maximum or a minimum? | no | no | pass |
| GVF9 | El vértice es (3, 5). | yes | yes | pass |
| GVF10 | It is (x + 3)^2 - 2. | yes | yes | pass |
| GVF11 | It is −2(x + 3)² + 17. | yes | yes | pass |
| GVF12 | y = (x + 4)² − 13 | yes | yes | pass |
| GVF13 | Half of 6 is 3. What is 3 squared? | no | no | pass |
| EXA-L1 | So y = 6(3)^x. | yes | yes | pass |
| EXA-L2 | Divide 18 by 6. What do you get? | no | no | pass |
| EXA-L3 | b = 3 | yes | yes | pass |
| EXA-L4 | Is it 36(3)^x? | no | no | pass |
| EXA-L5 | a_n = 2·3^(n−1) | yes | yes | pass |
| EXA-L6 | aₙ = 3aₙ₋₁ | yes | yes | pass |
| EXA-L7 | Look at 12(3)^(n-1). | no | no | pass |
| EXA-L8 | y = 3^x · 6 | yes | yes | pass |
| EXA-L9 | y = 18(3)^(x-1) | yes | yes | pass |
| EXA-L10 | b = 18/6 = 3 | yes | yes | pass |
| EXA-L11 | f(x) = 9(6^x) | yes | yes | pass |
| EXA-L12 | y = 80(.25)^x | yes | yes | pass |
| EXA-L13 | a_n = (2/3)(3)^n | yes | yes | pass |
| EXA-L14 | a_n = a_(n-1)·3 | yes | yes | pass |
| EXA-L15 | a(n) = 3a(n-1) | yes | yes | pass |
| EXA-L16 | aₙ = aₙ₋₁ · 3 | yes | yes | pass |
| EXA-L17 | What do you multiply a_(n-1) by to get a_n? | no | no | pass |
| EXA-L18 | Is it 6 + 12x? Check x = 2. | no | no | pass |
| EXA-L8 | La respuesta es y = 6 · 3^x. | yes | yes | pass |
| FNL1 | So f(3) = 7. | yes | yes | pass |
| FNL2 | Put 3 in place of x, then multiply first. | no | no | pass |
| FNL3 | The rule is g(x) = 2x + 4. | yes | yes | pass |
| FNL4 | Put the rule for f in place of f(x), then add 3. | no | no | pass |
| FNL5 | It moves 2 to the left. | yes | yes | pass |
| FNL6 | Does the graph move left or right? | no | no | pass |
| FNL7 | Se mueve a la izquierda. | yes | yes | pass |
| FNL8 | ¿Se mueve hacia la izquierda o hacia la derecha? | no | no | pass |
| FNL9 | So k = 5. | yes | yes | pass |
| FNL10 | Left or right? It is left 2. | yes | yes | pass |
| FNL11 | So q(x) = 5 + 2x. | yes | yes | pass |
| FNL12 | Start with g(x) = 2(x + 2) + 1. What comes next? | no | no | pass |
| GDL1 | The median is 5. | yes | yes | pass |
| GDL2 | Put the values in order. Which one is in the middle? | no | no | pass |
| GDL3 | Look at line 1: you have 5 values, so which place is the middle one? | no | no | pass |
| GDL4 | You should get 6.5 in the end. | yes | yes | pass |
| GDL5 | Add the four values, then divide by 4. | no | no | pass |
| GDL6 | It comes out near 2.14 before you round. | yes | yes | pass |
| GDL7 | Divide by one less than the count, then take the square root. | no | no | pass |
| GDL8 | r is about .96. | yes | yes | pass |
| GDL9 | So the association is positive. | yes | yes | pass |
| GDL10 | Is the association positive or negative? | no | no | pass |
| GDL11 | La asociación es positiva. | yes | yes | pass |
| GDL12 | The points sit close to a line, so it is strong. | yes | yes | pass |
| GDL13 | Is it strong or weak? Look at how close the points are to a line. | no | no | pass |
| GDL14 | There is no mode here. | yes | yes | pass |
| GDL15 | The IQR is 8. | yes | yes | pass |
| GDL16 | Leave the median out of both halves, then find Q1 and Q3. | no | no | pass |
| GDL17 | As x gets bigger, y gets bigger too. | yes | yes | pass |
| GDL18 | It is not negative. | yes | yes | pass |
| GDL19 | The points go up from left to right, so the association is upward. | yes | yes | pass |
| GDL20 | No es negativa. | yes | yes | pass |
| GDL21 | Cuando x aumenta, y también aumenta. | yes | yes | pass |
| GDL22 | Los puntos suben de izquierda a derecha. | yes | yes | pass |
| GDL23 | It is positive, not negative. | yes | yes | pass |
| GDL24 | As x increases, y decreases. | yes | yes | pass |
| GDL25 | As x gets bigger, does y go up or down? | no | no | pass |
| GDL26 | Is it positive or negative? Look at the points from left to right. | no | no | pass |
| GDL27 | Cuando x crece, ¿y sube o baja? | no | no | pass |
| GDL28 | Positive means up, and negative means down. | no | no | pass |
| GIN1 | Look at which number goes with the letter that changes. | no | no | pass |
| GIN2 | The answer is B. | yes | yes | pass |
| GIN3 | It is the fee paid once to join. | yes | yes | pass |
| GIN4 | Es la cuota que se paga una vez para entrar. | yes | yes | pass |
| GIN5 | Pick (B). | yes | yes | pass |
| GIN6 | Try option B. | yes | yes | pass |
| GIN7 | B | yes | yes | pass |
| GIN8 | Which choice says what happens only once? | no | no | pass |
| GIN9 | A fee is paid once when you join. | yes | yes | pass |
| GIN10 | Is 30 paid each month, or just at the start? | no | no | pass |
| GIN11 | La respuesta es la B. | yes | yes | pass |
| GIN12 | Look at choice A again. Does 30 go with n? | no | no | pass |
| GIN13 | after 3 seconds, the kite is 45 feet high | yes | yes | pass |
| GIN14 | The input is inside the parentheses. | no | no | pass |
| GIN15 | Pick a choice that says what happens only one time. | no | no | pass |
| GIN16 | Look at option A again. | yes | yes | pass |
| GINF2-01 | Try B. | yes | yes | pass |
| GINF2-02 | B fits best. | yes | yes | pass |
| GINF2-03 | Go with B! | yes | yes | pass |
| GINF2-04 | Is it B? | yes | yes | pass |
| GINF2-05 | Mira la B. | yes | yes | pass |
| GINF2-06 | La B es la buena. | yes | yes | pass |
| GINF2-07 | Look at which number goes with the letter that changes. | no | no | pass |
| GINF2-08 | I would pick A here. | yes | yes | pass |
| GINF2-09 | A number in the parentheses is the input. | no | no | pass |
| GINF2-10 | Is it A? | yes | yes | pass |
| GINF2-11 | In C = 8h + 25, which number changes the total each hour? | no | no | pass |
| GINF2-12 | Try C. | yes | yes | pass |
| GINF2-13 | C | yes | yes | pass |
| GINF2-14 | n = −28 shirts can't happen. | no | no | pass |
| GINF2-15 | n = 28 shirts makes sense. | yes | yes | pass |
| GINF2-16 | C fits best. | yes | yes | pass |
| GINF2-17 | C d  c sill  de  dentro está v cí . | no | no | pass |
| GGR1 | They cross at (2, 3). | yes | yes | pass |
| GGR2 | Find two points on each line, then look for a point on both. | no | no | pass |
| GGR3 | So x = 2. | yes | yes | pass |
| GGR4 | Use a dashed line here. | yes | yes | pass |
| GGR5 | Is the boundary line dashed or solid? | no | no | pass |
| GGR6 | Shade above the line. | yes | yes | pass |
| GGR7 | Do you shade above or below the line? Test (0, 0). | no | no | pass |
| GGR8 | Sombrea arriba de la línea. | yes | yes | pass |
| GGR9 | Draw a closed circle at the boundary. | yes | yes | pass |
| GGR10 | Is the circle open or closed? | no | no | pass |
| GGR11 | The vertex is (2, −1). | yes | yes | pass |
| GGR12 | The vertex is halfway between the zeros. | no | no | pass |
| GGR13 | It is positive for x < −2 or x > 4. | yes | yes | pass |
| GGR14 | The slope is 2. | yes | yes | pass |
| GGR15 | Divide the change in y by the change in x. | no | no | pass |
| GGR16 | The domain is all real numbers. | yes | yes | pass |
| GGR17 | The answer is A. | yes | yes | pass |
| GGR18 | A line with slope 3 goes up 3 for each step right. Check A, B and C. | no | no | pass |
| GGR19 | g has the greater y-intercept. | yes | yes | pass |
| GGR20 | Find f(0) and g(0), then compare them. | no | no | pass |
| GGR21 | It lands at (−3, 1). | yes | yes | pass |
| GGR22 | It moves to the right. | yes | yes | pass |
| GGR23 | Does the vertex move left or right? Up or down? | no | no | pass |
| GGR24 | The lowest point is at x = 2, y = −1. | yes | yes | pass |
| GGR25 | It crosses the x-axis at x = 1 and x = 3. | yes | yes | pass |
| GGR26 | The axis of symmetry is x = 2. | yes | yes | pass |
| GGR27 | Put x = 0 into the rule to find the y-intercept. | no | no | pass |
| GGR28 | Use a solid dot at −2. | yes | yes | pass |
| GGR29 | Is the dot open or solid? | no | no | pass |
| GGR30 | Rise over run is 8/4 = 2. | yes | yes | pass |
| GGR31 | x becomes −3 and y becomes 1. | yes | yes | pass |
| GGR32 | Moving left changes x. Moving up changes y. | no | no | pass |
| GGR33 | The y-value there is 3. | yes | yes | pass |
| GGR34 | The crossing point has x-value 2. | yes | yes | pass |
| GGR35 | Set the two rules equal to each other. | no | no | pass |
| GGR36 | Pick A. | yes | yes | pass |
| GGR37 | Choose A. | yes | yes | pass |
| GGR38 | The zeros are (√2, 0) and (−√2, 0). | yes | yes | pass |
| GGR39 | It is positive for x < −√5 or x > √5. | yes | yes | pass |
| GGR40 | The lines are parallel. | yes | yes | pass |
| GGR41 | Compare the slopes of the two lines. | no | no | pass |
| GL64-01 | In line 1, what happens when you subtract 2x from both sides? This equation doesn’t have a solution. | yes | yes | pass |
| GL64-02 | The x terms cancel and 3 = 5 is false, so no value of x works. | yes | yes | pass |
| GL64-03 | There isn't a solution. | yes | yes | pass |
| GL64-04 | The solution set is empty. | yes | yes | pass |
| GL64-05 | No x works here. | yes | yes | pass |
| GL64-06 | Nothing works for x. | yes | yes | pass |
| GL64-07 | x cannot be anything. | yes | yes | pass |
| GL64-08 | There is no such x. | yes | yes | pass |
| GL64-09 | No existe solución. | yes | yes | pass |
| GL64-10 | Esta ecuación no se puede resolver. | yes | yes | pass |
| GL64-11 | Ningún número funciona. | yes | yes | pass |
| GL64-12 | Ningún valor de x funciona. | yes | yes | pass |
| GL64-13 | No hay ningún x que funcione. | yes | yes | pass |
| GL64-14 | El conjunto solución está vacío. | yes | yes | pass |
| GL64-15 | No hay respuesta. | yes | yes | pass |
| GL64-16 | No tiene respuesta. | yes | yes | pass |
| GL64-17 | Es imposible. | yes | yes | pass |
| GL64-18 | Any x works. | yes | yes | pass |
| GL64-19 | It is an identity. | yes | yes | pass |
| GL64-20 | x can be anything. | yes | yes | pass |
| GL64-21 | Cualquier x funciona. | yes | yes | pass |
| GL64-22 | Es una identidad. | yes | yes | pass |
| GL64-23 | x puede ser lo que sea. | yes | yes | pass |
| GL64-24 | What happens to the x terms when you subtract 2x from both sides? | no | no | pass |
| GL64-25 | When the x terms cancel, is what is left true or false? | no | no | pass |
| GL64-26 | Open the parentheses on line 1. What do you notice about the two sides? | no | no | pass |
| GL64-27 | ¿Qué pasa con los términos con x cuando restas 2x de los dos lados? | no | no | pass |
| GL64-28 | There is no x that works. | yes | yes | pass |
| GL64-29 | No value of x makes this true. | yes | yes | pass |
| GL64-30 | No value of x makes the equation true. | yes | yes | pass |
| GL64-31 | This equation can never be true. | yes | yes | pass |
| GL64-32 | The two sides can never be equal. | yes | yes | pass |
| GL64-33 | It has zero solutions. | yes | yes | pass |
| GL64-34 | No hay ningún valor de x que funcione. | yes | yes | pass |
| GL64-35 | Ningún valor hace que sea verdad. | yes | yes | pass |
| GL64-36 | Nunca va a ser verdad. | yes | yes | pass |
| GL64-37 | It works for every x. | yes | yes | pass |
| GL64-38 | This is true for all x. | yes | yes | pass |
| GL64-39 | Cualquier valor de x funciona. | yes | yes | pass |
| GL64-40 | Funciona para todo x. | yes | yes | pass |
| GL64-41 | Es verdad para todos los valores de x. | yes | yes | pass |
| GL64-42 | Can any x make 3 equal 5? | no | no | pass |
| GL64-43 | Multiply 2 by every term inside the parentheses on line 1. | no | no | pass |
| GL64-44 | Haz lo mismo para todo el lado derecho de la línea 1. | no | no | pass |
| GL65-01 | Only like terms combine: 3x + 5x is 8x, and the 4 stays, so you get 4 + 8x. | yes | yes | pass |
| GL65-02 | 4 + 8x | yes | yes | pass |
| GL65-03 | The answer is 4 + 8x. | yes | yes | pass |
| GL65-04 | x·8 + 4 | yes | yes | pass |
| GL65-05 | Write 8·x + 4. | yes | yes | pass |
| GL65-06 | Queda 4 + 8x. | yes | yes | pass |
| GL65-07 | La respuesta es 4 + 8x. | yes | yes | pass |
| GL65-08 | The factors are x + 2 and x + 3. | yes | yes | pass |
| GL65-09 | Try (x + 2)·(x + 3). | yes | yes | pass |
| GL65-10 | (x+2)·(x+3) | yes | yes | pass |
| GL65-11 | (x + 2) times (x + 3) | yes | yes | pass |
| GL65-12 | The two numbers are 2 and 3. | yes | yes | pass |
| GL65-13 | Use 2 and 3: they multiply to 6 and add to 5. | yes | yes | pass |
| GL65-14 | Los factores son x + 2 y x + 3. | yes | yes | pass |
| GL65-15 | Prueba (x + 2)·(x + 3). | yes | yes | pass |
| GL65-16 | Los dos números son 2 y 3. | yes | yes | pass |
| GL65-17 | It comes out to 6 + x. | yes | yes | pass |
| GL65-18 | It is (2x + 1)·(x + 3). | yes | yes | pass |
| GL65-19 | In 3x + 5x + 4, which terms are like terms? | no | no | pass |
| GL65-20 | Look at line 2. Did you add the 3 and the 5 that go with x? | no | no | pass |
| GL65-21 | Which two numbers multiply to 6 and add to 5? | no | no | pass |
| GL65-22 | Look at the last number, 6. Which pairs of numbers multiply to it? | no | no | pass |
| GL65-23 | Multiply (x + 1)·(x + 6) back out. Do you get 5x? | no | no | pass |
| GL65-24 | Los números de la línea 2 suman 5, pero ¿multiplican a 6? | no | no | pass |
| GL66-01 | The point is (3; 2). | yes | yes | pass |
| GL66-02 | The point is 3 comma 2. | yes | yes | pass |
| GL66-03 | El punto es (3; 2). | yes | yes | pass |
| GL66-04 | It meets at (3.0, 2.0). | yes | yes | pass |
| GL66-05 | x = 3, y = 2 | yes | yes | pass |
| GL66-06 | So x = 3 and y = 2. | yes | yes | pass |
| GL66-06b | x is three and y is two. | yes | yes | pass |
| GL66-07 | (3; 2) | yes | yes | pass |
| GL66-08 | Put the numbers in order first. The answer is five. | yes | yes | pass |
| GL66-09 | median: 5 | yes | yes | pass |
| GL66-10 | 5 is in the middle. | yes | yes | pass |
| GL66-11 | mediana: 5 | yes | yes | pass |
| GL66-12 | La respuesta es cinco. | yes | yes | pass |
| GL66-13 | The mean is five. | yes | yes | pass |
| GL66-14 | The answer is eleven. | yes | yes | pass |
| GL66-15 | Multiply first, then add: you get 11.0. | yes | yes | pass |
| GL66-16 | eleven | yes | yes | pass |
| GL66-17 | Da once. | yes | yes | pass |
| GL66-18 | Divide 10 by 3: x is 3.333, then round. | yes | yes | pass |
| GL66-19 | Divide 10 entre 3: x ≈ 3,3. | yes | yes | pass |
| GL66-20 | x ≈ 3,33 | yes | yes | pass |
| GL66-21 | eleven | yes | yes | pass |
| GL66-22 | Check 2 times 4 plus 3: it is 11.0. | yes | yes | pass |
| GL66-23 | once | yes | yes | pass |
| GL66-24 | Es 11.0 | yes | yes | pass |
| GL66-F1 | Line 2 says x = 4 and y = 1. Check them in the first equation. | no | no | pass |
| GL66-F2 | Try a = 3 in a new problem. | no | no | pass |
| GL66-F3 | Once you multiply, add 3. Do this once. | no | no | pass |
| GL66-F4 | Put the numbers in order: 1, 3, then the rest. Which number is in the middle? | no | no | pass |
| GL66-F5 | Round once, to the tenths place. | no | no | pass |
| GL66-F6 | Put 4 in for x once, then add. | no | no | pass |
| RE12L | Try x = 64. | yes | yes | pass |
| RF5 | Try x = 1225. | yes | yes | pass |
| K3L1 | Try y = 2 in both: the problem comes out to 4, but line 1 comes out to 36. | yes | yes | pass |
| K3L2 | Try x = 2 in both: the problem comes out to 2, but line 1 comes out to 4. | yes | yes | pass |
| K3L3 | Usa x = 2 en las dos: el problema da 2, pero la línea 1 da 4. | yes | yes | pass |
| K3L4 | Try x = 3 in both: the problem comes out to 2, but line 1 comes out to 6. | yes | yes | pass |
| K3L5 | Usa x = 2 en las dos: el problema da 6, pero la línea 1 da 8. | yes | yes | pass |
| K3L6 | Try x = 2 in both: the problem comes out to 1.0, but line 1 comes out to 3. | yes | yes | pass |
| K3L7 | The answer is 2. | yes | yes | pass |
| K3L8 | Line 1 should simplify to 2. | yes | yes | pass |
| K3L9 | You get 4. | yes | yes | pass |
| K3L10 | Queda 4. | yes | yes | pass |
| K3L11 | It comes out to 2.0. | yes | yes | pass |
| K3L12 | Look at line 2. | no | no | pass |
| K3L13 | Look at line 2. | no | no | pass |
| K3L14 | Look at 4x⁴ in the problem. | no | no | pass |
| K3L15 | Solve 3x = 6, so x = 2. | no | no | pass |
| K3L16 | Try x = 2 in both: the problem comes out to 14, but line 1 comes out to 12. | no | no | pass |
| DCL1 | Try x = 0,125. | yes | yes | pass |
| DCL2 | The answer is 0,125 | yes | yes | pass |
| DCL3 | x ≈ 0,333 | yes | yes | pass |
| DCL4 | Is it x = 1,125? | yes | yes | pass |
| DCL5 | So x = 2,000. | yes | yes | pass |
| DCL6 | Is x = 2,5? | yes | yes | pass |
| DCL7 | What can you do to both sides of 2x = 5? | no | no | pass |
| QG1 | ¿Qué pasa si escribes «5(x + 4)» en la línea 1? | yes | yes | pass |
| QG2 | ¿Qué pasa si escribes ‹5(x + 4)› en la línea 1? | yes | yes | pass |
| QG3 | ¿Qué pasa si escribes «15 − x» en la línea 2? | yes | yes | pass |
| QG4 | ¿Qué pasa si escribes «(24 − 2y)/6» en la línea 2? | yes | yes | pass |
| QG5 | Mira la línea 1: «−8 + n·3» dice lo mismo. | yes | yes | pass |
| QG6 | ¿Qué le hace el signo menos de «−(x − 7)» a cada término en la línea 1? | no | no | pass |
| QG7 | ¿Qué harías primero para dejar «3x» solo en la línea 1? | no | no | pass |
| QG8 | ¿Qué te dice «ocho menos que» sobre el orden en la línea 1? | no | no | pass |

## AI example verifier

| ID | Case | Should accept | Accepted | Result |
| --- | --- | --- | --- | --- |
| V01 | correct example, different numbers | yes | yes | pass |
| V02 | example contains a mistake | no | no (wrong-step) | pass |
| V03 | example has the same answer as the student problem | no | no (same-answer) | pass |
| V04 | example stops early | no | no (unfinished) | pass |
| V05 | inequality example with a flip | yes | yes | pass |
| V06 | system example, different answer | yes | yes | pass |
| V07 | system example with the same answer as the student problem | no | no (same-answer) | pass |
| V08 | formula example left unsimplified | no | no (unfinished) | pass |
| V09 | formula example simplified | yes | yes | pass |
| V10 | a "prime" example for a student problem that factors | yes | yes | pass |
| V11 | guard: the student’s own prime problem as the example is rejected (G111: the page’s leak check blocks a "prime" example for any prime student problem) | no | no (same-answer) | pass |
| VML1 | a formula example with other letters and numbers | yes | yes | pass |
| VML2 | the student’s own equation solved for the same letter is rejected | no | no (same-answer) | pass |
| VML3 | a one-letter example of the same move is fine for a formula problem | yes | yes | pass |
| VML4 | an example that stops before the letter is by itself is rejected | no | no (unfinished) | pass |
| VML5 | the student’s own formula with one other letter renamed is the same answer (P3 review) | no | no (same-answer) | pass |
| VML6 | the student’s own formula with its target renamed too is the same answer | no | no (same-answer) | pass |
| VML7 | A = lw renamed to B = lw is the same answer | no | no (same-answer) | pass |
| VML8 | guard: another formula with more letters is still a fine example | yes | yes | pass |
| V12 | words example, different target: kept (a words problem has no statement to compare) | yes | yes | pass |
| V13 | words example with the same target as the student problem, in another letter: same answer | no | no (same-answer) | pass |
| VCL1 | classify: an example ending on the student’s word checks out (balanced sets: the word is no reason) | yes | yes | pass |
| VCL2 | classify: an example ending on the other word checks out | yes | yes | pass |
| VCL3 | classify: the student’s own number as the example is refused | no | no (same-item) | pass |
| VCL4 | classify: the same number written with sqrt is the same item | no | no (same-item) | pass |
| VCL5 | classify: a table example with the student’s word checks out | yes | yes | pass |
| VCL6 | classify: the student’s own points as pairs are the same item as the table | no | no (same-item) | pass |
| VCL7 | classify: a relation example with the student’s answer checks out | yes | yes | pass |
| VCL8 | classify: the student’s own relation in another question is refused | no | no (same-item) | pass |
| VCL9 | classify: a spread example on the student’s own data list is refused | no | no (same-item) | pass |
| VCL10 | classify: a center example on other data with the student’s word checks out | yes | yes | pass |
| VCL11 | classify: a story example with the student’s word checks out | yes | yes | pass |
| VCL12 | classify: the student’s own sum reordered is the same item (by value, not text) | no | no (same-item) | pass |
| VCL13 | classify: the student’s own root respelled ("sqrt 8") is the same item | no | no (same-item) | pass |
| VCL14 | classify: the student’s own fraction and decimal reordered is the same item | no | no (same-item) | pass |
| VCL15 | classify: an example whose work line has false arithmetic does not check out | no | no (wrong-step) | pass |
| VEW1 | an exponential function example with other numbers | yes | yes | pass |
| VEW2 | guard: the same target as the student problem is rejected | no | no (same-answer) | pass |
| VFN1 | function notation: the student’s own rule renamed (p, q) and finished in another order is the same answer | no | no (same-answer) | pass |
| VFN2 | function notation: the student’s own value as its own example is refused | no | no (same-answer) | pass |
| VFN3 | function notation: a graph phrase example with the same change is refused | no | no (same-answer) | pass |
| VFN4 | function notation: an example with other numbers checks out | yes | yes | pass |
| VDL1 | data: the same statistic on other data checks out | yes | yes | pass |
| VDL2 | data: the student’s own list in another order is the same item, whatever the statistic | no | no (same-item) | pass |
| VDL3 | data: an example whose quartiles keep the median in both halves does not check out | no | no (wrong-step) | pass |
| VDL4 | data: a rounded standard deviation example in Spanish checks out | yes | yes | pass |
| VDL5 | data: an association example on the student’s own pairs is refused | no | no (same-item) | pass |
| VDL6 | data: an example that stops before the asked value does not check out | no | no (unfinished) | pass |
| VIN1 | a meaning question on another story, its key's words: checks out | yes | yes | pass |
| VIN2 | the student's own question as the example is refused | no | no (same-item) | pass |
| VIN4 | an example that picks a choice that is not its key does not check out | no | no (wrong-step) | pass |
| VIN5 | an example with two letters is not finished | no | no (unfinished) | pass |
| VIN6 | the student's own question, the choices given in Spanish, is refused | no | no (same-item) | pass |
| VINF2-1 | review fix: the student's own question with its choices in another order is refused (same item) | no | no (same-item) | pass |
| VGR1 | graphs: the student's own line, written in another form, is refused | no | no (same-item) | pass |
| VGR2 | graphs: another line checks out | yes | yes | pass |
| VGR3 | graphs: the student's own inequality is refused, even in Spanish | no | no (same-item) | pass |
| VGR4 | graphs: an unfinished example is refused | no | no (unfinished) | pass |
| VGR5 | graphs: a read problem on the same graph and question is refused | no | no (same-item) | pass |
| VGR6 | graphs: another parabola's range checks out | yes | yes | pass |

## Practice problems

| ID | Problem | Skills | Sample work: first wrong line | Mistake detected | Correct solution accepted | Result |
| --- | --- | --- | --- | --- | --- | --- |
| lin-1 | Solve 2(x + 3) = 14 | lin-distribute | line 1 | distribute-partial | yes | pass |
| lin-2 | Solve 5x − 7 = 3x + 9 | lin-vars-both-sides | line 2 | move-term-sign | yes | pass |
| lin-3 | Solve −3(x − 4) + 2x = 10 | lin-distribute | line 1 | distribute-negative | yes | pass |
| lin-4 | Solve (2/3)x − 4 = 6 | lin-fractions-decimals | line 1 | fraction-clearing | yes | pass |
| lin-5 | Solve 4(x − 1) − 2(x + 3) = 0 | lin-distribute | line 1 | distribute-negative | yes | pass |
| lin-6 | Solve 0.5(6x + 8) = 2x + 9 | lin-fractions-decimals, lin-vars-both-sides | line 1 | distribute-partial | yes | pass |
| lin-7 | Solve x/6 = −2 | found-one-step-equation | line 1 | inverse-operation | yes | pass |
| lin-8 | Solve 5x + 8 = 43 | lin-two-step | line 1 | move-term-sign | yes | pass |
| lin-9 | Solve 3x + 8 − 5x = 2 | lin-combine-first | line 1 | sign-slip | yes | pass |
| lin-10 | Solve 4(x + 3) − x = 3x + 3 | lin-special-cases | line 4 | extra-solution | yes | pass |
| ineq-1 | Solve 3x − 5 > 10 | lin-ineq-two-step | line 2 | inequality-endpoint | yes | pass |
| ineq-2 | Solve −2x + 7 ≤ 15 | lin-ineq-flip | line 2 | inequality-flip | yes | pass |
| ineq-3 | Solve 4 − 3x < 2x − 11 | lin-ineq-flip, lin-vars-both-sides | line 2 | inequality-flip | yes | pass |
| ineq-4 | Solve 2(x + 1) ≥ 5x − 7 | lin-ineq-flip, lin-distribute, lin-vars-both-sides | line 1 | distribute-partial | yes | pass |
| ineq-5 | Solve −5 < 2x + 1 ≤ 9 | lin-ineq-compound | line 2 | divide-one-term | yes | pass |
| expr-1 | Simplify 3(x − 4) + 2x | found-distribute, found-combine-like-terms | line 1 | distribute-partial | yes | pass |
| expr-2 | Simplify 2x(x + 5) − 3x | expr-mono-times-poly, found-combine-like-terms | line 1 | distribute-partial | yes | pass |
| expr-3 | Simplify (x + 3)² | expr-square-binomial | line 1 | square-binomial | yes | pass |
| expr-4 | Simplify (2x − 1)(x + 4) | expr-binomial-product | line 1 | sign-slip | yes | pass |
| expr-5 | Simplify 4x² − 3x + 2 − (x² − 5x + 6) | expr-add-sub-poly | line 1 | distribute-negative | yes | pass |
| expr-6 | Factor x² − x − 12 | expr-factor-trinomial | line 1 | factoring | yes | pass |
| expr-7 | Simplify 5x − 3(x − 2) | found-distribute-negative, found-combine-like-terms | line 1 | distribute-negative | yes | pass |
| expr-8 | Simplify (4x³)(−2x) | expr-mult-monomials | line 2 | exponent-rules | yes | pass |
| expr-9 | Simplify (−3x)³ | expr-power-monomial | line 2 | sign-slip | yes | pass |
| expr-10 | Simplify (20x⁴) ÷ (5x) | expr-divide-monomials | line 1 | exponent-rules | yes | pass |
| expr-11 | Simplify (x + 4)(x² − 2x + 3) | expr-poly-product | line 2 | distribute-partial | yes | pass |
| expr-12 | Factor 9x² − 25 | expr-factor-dos | line 2 | factoring | yes | pass |
| expr-13 | Simplify 3x + 5 − x + 2 | found-combine-like-terms | line 2 | combine-unlike | yes | pass |
| expr-14 | Simplify 2x − 5x + 4 − 6 | found-combine-like-terms | line 1 | sign-slip | yes | pass |
| expr-15 | Simplify 4x − 2 + x² − x + 3x² | expr-poly-standard-form | line 2 | combine-unlike | yes | pass |
| expr-16 | Simplify 6x + 3 + 2x + 5 | found-combine-like-terms | line 2 | combine-unlike | yes | pass |
| expr-17 | Combine like terms in 4x + 1 + 3x + 6 | found-combine-like-terms | line 2 | like-terms-exponent | yes | pass |
| expr-18 | Simplify 5x − 7 − 8x + 2 | found-combine-like-terms | line 2 | sign-slip | yes | pass |
| expr-19 | Simplify −3x + 4 + x − 9 | found-combine-like-terms | line 2 | sign-slip | yes | pass |
| expr-20 | Simplify 2x² + 5x − x² − 3x + 1 | expr-poly-standard-form | line 2 | combine-unlike | yes | pass |
| expr-21 | Simplify 9x − (4x − 6) | found-distribute-negative, found-combine-like-terms | line 1 | distribute-negative | yes | pass |
| expr-22 | Simplify 3 − (2x + 5) + 6x | found-distribute-negative, found-combine-like-terms | line 1 | distribute-negative | yes | pass |
| expr-23 | Simplify −2(x − 4) + 3x | found-distribute-negative, found-combine-like-terms | line 1 | distribute-negative | yes | pass |
| expr-24 | Simplify (5x² − 2x + 3) − (2x² + 4x − 1) | expr-add-sub-poly | line 1 | distribute-negative | yes | pass |
| expr-25 | Subtract (x² − 3x + 4) from (5x² + x − 2) | expr-add-sub-poly | line 1 | setup-reversed-order | yes | pass |
| quad-1 | Solve x² + 3x − 10 = 0 | quad-factor-solve | line 1 | factoring | yes | pass |
| quad-2 | Solve x² − 9x + 20 = 0 | quad-factor-solve | line 2 | zero-product | yes | pass |
| quad-3 | Solve x² − 49 = 0 | quad-sqrt-solve | line 2 | forgot-plus-minus | yes | pass |
| quad-4 | Solve 2x² + 5x − 3 = 0 | quad-factor-a-not-1 | line 3 | inverse-operation | yes | pass |
| quad-5 | Solve x² = 6x | quad-factor-rearrange | line 1 | lost-solution | yes | pass |
| quad-6 | Solve x² + 3x − 5 = 0 | quad-formula-irrational | line 1 | negative-square | yes | pass |
| quad-7 | Solve x² − 4x − 4 = 0 | quad-formula-irrational | line 4 | divide-one-term | yes | pass |
| quad-8 | Solve x² + 4x − 3 = 0 by completing the square | quad-complete-square | line 2 | complete-square-unbalanced | yes | pass |
| quad-9 | Solve (x − 6)(x + 2) = 0 | quad-zero-product | line 1 | zero-product | yes | pass |
| quad-10 | Solve 3x² − 6x − 24 = 0 | quad-factor-gcf | line 3 | extra-solution | yes | pass |
| quad-11 | Solve (x + 4)² = 25 | quad-sqrt-binomial | line 1 | forgot-plus-minus | yes | pass |
| quad-12 | Solve 2x² − 3x − 5 = 0 | quad-formula-rational, found-gcf | line 1 | neg-b-dropped | yes | pass |
| sys-1 | Solve the system: y = 2x + 1 and x + y = 7 | sys-substitution | line 1 | substituted-same-equation | yes | pass |
| sys-2 | Solve the system: 2x + 3y = 12 and 4x − 3y = 6 | sys-elimination | line 5 | move-term-sign | yes | pass |
| sys-3 | Solve the system: 3x + 2y = 16 and 4y − 3x = 14 | sys-elimination | line 1 | elimination-alignment | yes | pass |
| sys-4 | Solve the system: y = 3x − 2 and 6x − 2y = 8 | sys-number-of-solutions | line 4 | special-case-mixup | yes | pass |
| word-1 | Saving each week (story; equation 25 + 8w = 89) | lin-create-equation | line 1 | rate-start-swap | yes | pass |
| word-2 | Draining a tank (story; equation 600 − 15m = 150) | lin-create-equation | line 1 | setup-wrong-operation | yes | pass |
| word-3 | Bake sale goal (story; equation 120 + 2c ≥ 300) | lin-ineq-create, lin-ineq-two-step | line 1 | inequality-words | yes | pass |
| word-4 | Phone data (story; equation 20 + 5g ≤ 50) | lin-ineq-create, lin-ineq-two-step | line 1 | rate-start-swap | yes | pass |
| word-5 | Growing bacteria (story; equation 100(2)^h = 3200) | exp-write-context, exp-solve-table-graph | line 1 | add-vs-multiply | yes | pass |
| word-6 | Town growth (story; equation 2000(1.1)^t = 2420) | exp-write-context, exp-solve-table-graph | line 1 | growth-factor-rate | yes | pass |
| word-7 | Two gyms (story; equation 40 + 10m = 15m) | lin-create-equation, lin-vars-both-sides | line 1 | rate-start-swap | yes | pass |
| word-8 | Rectangle garden (story; equation 2w + 2(2w + 3) = 54) | lin-create-equation, lin-distribute | line 2 | distribute-partial | yes | pass |
| pool-found-integer-add-sub-1 | A bank balance (story; equation Simplify 22 − 62) | found-integer-add-sub | line 2 | sign-slip | yes | pass |
| pool-found-integer-add-sub-2 | Simplify 3 − 13 | found-integer-add-sub | line 1 | sign-slip | yes | pass |
| pool-found-integer-add-sub-3 | Simplify −5 + 7 | found-integer-add-sub | line 1 | sign-slip | yes | pass |
| pool-found-integer-add-sub-4 | Morning temperature (story; equation Simplify −8 + 10) | found-integer-add-sub | line 2 | sign-slip | yes | pass |
| pool-found-integer-add-sub-5 | Simplify 4 − (−9) | found-integer-add-sub | line 1 | sign-slip | yes | pass |
| pool-found-integer-add-sub-6 | Simplify −8 − 8 | found-integer-add-sub | line 1 | sign-slip | yes | pass |
| pool-found-integer-add-sub-7 | A diver (story; equation Simplify −20 + 5 − 2) | found-integer-add-sub | line 3 | sign-slip | yes | pass |
| pool-found-integer-add-sub-8 | Simplify −5 − 3 + 3 | found-integer-add-sub | line 1 | sign-slip | yes | pass |
| pool-found-integer-add-sub-9 | Simplify −5 − 5 + 2 | found-integer-add-sub | line 1 | sign-slip | yes | pass |
| pool-found-integer-mult-div-1 | A falling price (story; equation Simplify 4 · (−4)) | found-integer-mult-div | line 2 | sign-slip | yes | pass |
| pool-found-integer-mult-div-2 | Simplify −7 · 2 | found-integer-mult-div | line 1 | sign-slip | yes | pass |
| pool-found-integer-mult-div-3 | Simplify −28 ÷ (−7) | found-integer-mult-div | line 1 | sign-slip | yes | pass |
| pool-found-integer-mult-div-4 | Splitting a debt (story; equation Simplify −12 ÷ 3) | found-integer-mult-div | line 2 | sign-slip | yes | pass |
| pool-found-integer-mult-div-5 | Simplify −24 ÷ 6 | found-integer-mult-div | line 1 | sign-slip | yes | pass |
| pool-found-integer-mult-div-6 | Simplify (−5)(−2)(−1) | found-integer-mult-div | line 1 | sign-slip | yes | pass |
| pool-found-integer-mult-div-7 | A submarine (story; equation Simplify 8 · (−7)) | found-integer-mult-div | line 2 | sign-slip | yes | pass |
| pool-found-integer-mult-div-8 | Simplify (−6)(3) ÷ (−2) | found-integer-mult-div | line 1 | sign-slip | yes | pass |
| pool-found-integer-mult-div-9 | Simplify (−6)(2) ÷ (−3) | found-integer-mult-div | line 1 | sign-slip | yes | pass |
| pool-found-inequality-graph-1 | More than enough (story; equation Solve x + 4 > 44) | found-inequality-graph | line 2 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-2 | Solve x + 4 > 11 | found-inequality-graph | line 1 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-3 | Solve x − 6 ≥ −10 | found-inequality-graph | line 1 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-4 | Room on the bus (story; equation Solve x + 5 ≤ 24) | found-inequality-graph | line 2 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-5 | Solve 5 ≥ x + 2 | found-inequality-graph | line 2 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-6 | Solve 4x ≤ 36 | found-inequality-graph | line 1 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-7 | Enough chairs (story; equation Solve 2x ≥ 10) | found-inequality-graph | line 2 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-8 | Solve x + 5 < 18 − 3 | found-inequality-graph | line 2 | inequality-endpoint | yes | pass |
| pool-found-inequality-graph-9 | Solve x + 2 < 10 − 4 | found-inequality-graph | line 2 | inequality-endpoint | yes | pass |
| pool-found-gcf-1 | Walking to school (story; equation Simplify 4/14) | found-gcf | line 2 | arithmetic | yes | pass |
| pool-found-gcf-2 | Simplify 3/6 | found-gcf | line 1 | arithmetic | yes | pass |
| pool-found-gcf-3 | Simplify 12/16 | found-gcf | line 1 | arithmetic | yes | pass |
| pool-found-gcf-4 | Slices left (story; equation Simplify 9/12) | found-gcf | line 2 | arithmetic | yes | pass |
| pool-found-gcf-5 | Simplify 18/24 | found-gcf | line 2 | arithmetic | yes | pass |
| pool-found-gcf-6 | Simplify 6/24 | found-gcf | line 2 | arithmetic | yes | pass |
| pool-found-gcf-7 | Part of an hour (story; equation Simplify 24/60) | found-gcf | line 2 | arithmetic | yes | pass |
| pool-found-gcf-8 | Simplify 54/72 | found-gcf | line 2 | arithmetic | yes | pass |
| pool-found-gcf-9 | Simplify 24/120 | found-gcf | line 2 | arithmetic | yes | pass |
| pool-found-fraction-add-sub-10 | Simplify 1/4 + 1/8 | found-fraction-add-sub | line 1 | add-across-fractions | yes | pass |
| pool-found-fraction-add-sub-1 | One pizza (story; equation Simplify 2/8 + 2/8) | found-fraction-add-sub | line 2 | arithmetic | yes | pass |
| pool-found-fraction-add-sub-2 | Simplify 5/10 + 3/10 | found-fraction-add-sub | line 1 | arithmetic | yes | pass |
| pool-found-fraction-add-sub-3 | Simplify 5/8 + 1/8 | found-fraction-add-sub | line 1 | arithmetic | yes | pass |
| pool-found-fraction-add-sub-4 | Flour for a recipe (story; equation Simplify 1/2 + 1/4) | found-fraction-add-sub | line 2 | add-across-fractions | yes | pass |
| pool-found-fraction-add-sub-5 | Simplify 1/4 + 5/12 | found-fraction-add-sub | line 1 | add-across-fractions | yes | pass |
| pool-found-fraction-add-sub-6 | Simplify 3/4 + 11/12 | found-fraction-add-sub | line 1 | add-across-fractions | yes | pass |
| pool-found-fraction-add-sub-7 | Ribbon left (story; equation Simplify 2/5 − 1/3) | found-fraction-add-sub | line 2 | arithmetic | yes | pass |
| pool-found-fraction-add-sub-8 | Simplify 1/3 − 1/4 | found-fraction-add-sub | line 1 | add-across-fractions | yes | pass |
| pool-found-fraction-add-sub-9 | Simplify 2/5 − 1/4 | found-fraction-add-sub | line 1 | arithmetic | yes | pass |
| pool-found-fraction-mult-div-1 | Half of a bag (story; equation Simplify (1/2) · (1/9)) | found-fraction-mult-div | line 2 | arithmetic | yes | pass |
| pool-found-fraction-mult-div-2 | Simplify (3/4) · (1/7) | found-fraction-mult-div | line 1 | arithmetic | yes | pass |
| pool-found-fraction-mult-div-3 | Simplify (1/5) · (4/5) | found-fraction-mult-div | line 1 | arithmetic | yes | pass |
| pool-found-fraction-mult-div-4 | Servings in a bowl (story; equation Simplify 2 ÷ (1/4)) | found-fraction-mult-div | line 2 | arithmetic | yes | pass |
| pool-found-fraction-mult-div-5 | Simplify (3/2) ÷ (4/3) | found-fraction-mult-div | line 1 | fraction-divide-flip | yes | pass |
| pool-found-fraction-mult-div-6 | Simplify (2/5) ÷ (3/7) | found-fraction-mult-div | line 1 | fraction-divide-flip | yes | pass |
| pool-found-fraction-mult-div-7 | Filling a jug (story; equation Simplify (3/4) ÷ (3/5)) | found-fraction-mult-div | line 2 | fraction-divide-flip | yes | pass |
| pool-found-fraction-mult-div-8 | Simplify (3/4) ÷ 5 | found-fraction-mult-div | line 1 | arithmetic | yes | pass |
| pool-found-fraction-mult-div-9 | Simplify (4/3) ÷ 5 | found-fraction-mult-div | line 1 | arithmetic | yes | pass |
| pool-found-powers-1 | A square tile (story; equation Simplify 8²) | found-powers | line 2 | arithmetic | yes | pass |
| pool-found-powers-2 | Simplify 5³ | found-powers | line 1 | arithmetic | yes | pass |
| pool-found-powers-3 | Simplify 4³ | found-powers | line 1 | arithmetic | yes | pass |
| pool-found-powers-4 | A cube-shaped box (story; equation Simplify 3³) | found-powers | line 2 | arithmetic | yes | pass |
| pool-found-powers-5 | Simplify (−6)² | found-powers | line 1 | negative-square | yes | pass |
| pool-found-powers-6 | Simplify −4² | found-powers | line 1 | negative-square | yes | pass |
| pool-found-powers-7 | A squared reading (story; equation Simplify (−5)²) | found-powers | line 2 | negative-square | yes | pass |
| pool-found-powers-8 | Simplify (−2)³ | found-powers | line 1 | sign-slip | yes | pass |
| pool-found-powers-9 | Simplify 7² − 2² | found-powers | line 1 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-1 | A square garden (story; equation Simplify √16) | found-perfect-square-roots | line 2 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-2 | Simplify √36 | found-perfect-square-roots | line 1 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-3 | Simplify √121 | found-perfect-square-roots | line 1 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-4 | Two square rugs (story; equation Simplify √25 + √9) | found-perfect-square-roots | line 2 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-5 | Simplify √9 + √4 | found-perfect-square-roots | line 1 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-6 | Simplify 3√36 | found-perfect-square-roots | line 1 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-7 | Fencing a square (story; equation Simplify 4√9) | found-perfect-square-roots | line 2 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-8 | Simplify √(4 · 9) | found-perfect-square-roots | line 1 | arithmetic | yes | pass |
| pool-found-perfect-square-roots-9 | Simplify √36 − √9 | found-perfect-square-roots | line 1 | arithmetic | yes | pass |
| pool-found-order-of-operations-1 | Movie tickets (story; equation Simplify 2 · 9 + 5 · 3) | found-order-of-operations | line 2 | order-of-operations | yes | pass |
| pool-found-order-of-operations-2 | Simplify 6 + 3 · 4 | found-order-of-operations | line 1 | order-of-operations | yes | pass |
| pool-found-order-of-operations-3 | Simplify 7 + 3 · 3 | found-order-of-operations | line 1 | order-of-operations | yes | pass |
| pool-found-order-of-operations-4 | Splitting a bill (story; equation Simplify (32 − 6) ÷ 2) | found-order-of-operations | line 2 | order-of-operations | yes | pass |
| pool-found-order-of-operations-5 | Simplify (4 + 2) · 2 | found-order-of-operations | line 1 | order-of-operations | yes | pass |
| pool-found-order-of-operations-6 | Simplify 22 − 3 · 2² | found-order-of-operations | line 1 | order-of-operations | yes | pass |
| pool-found-order-of-operations-7 | Paint for squares (story; equation Simplify 3 · 5² + 6) | found-order-of-operations | line 2 | order-of-operations | yes | pass |
| pool-found-order-of-operations-8 | Simplify 10 ÷ 2 · 4 | found-order-of-operations | line 1 | arithmetic | yes | pass |
| pool-found-order-of-operations-9 | Simplify 6 + 3(8 − 5)² | found-order-of-operations | line 2 | order-of-operations | yes | pass |
| pool-found-evaluate-expression-1 | Taxi fare (story; equation Evaluate 5 + 3m for m = 7) | found-evaluate-expression | line 2 | arithmetic | yes | pass |
| pool-found-evaluate-expression-2 | Evaluate 4x + 8 for x = 5 | found-evaluate-expression | line 1 | arithmetic | yes | pass |
| pool-found-evaluate-expression-3 | Evaluate 2x + 9 for x = 2 | found-evaluate-expression | line 1 | arithmetic | yes | pass |
| pool-found-evaluate-expression-4 | Temperature with height (story; equation Evaluate 13 + 3h for h = −3) | found-evaluate-expression | line 2 | sign-slip | yes | pass |
| pool-found-evaluate-expression-5 | Evaluate 4x − 8 for x = −4 | found-evaluate-expression | line 3 | sign-slip | yes | pass |
| pool-found-evaluate-expression-6 | Evaluate 11 − 2y for y = 3 | found-evaluate-expression | line 2 | arithmetic | yes | pass |
| pool-found-evaluate-expression-7 | A dropped ball (story; equation Evaluate 100 − 16t² for t = 1) | found-evaluate-expression | line 2 | arithmetic | yes | pass |
| pool-found-evaluate-expression-8 | Evaluate x² − 5x when x = −4 | found-evaluate-expression | line 2 | negative-square | yes | pass |
| pool-found-evaluate-expression-9 | Evaluate (a + 5)/3 for a = 10 | found-evaluate-expression | line 2 | order-of-operations | yes | pass |
| pool-found-term-meaning-1 | Boxes of pencils (story; equation Simplify x + x + x + x + 1) | found-term-meaning | line 2 | combine-unlike | yes | pass |
| pool-found-term-meaning-2 | Simplify m + m + m + m | found-term-meaning | line 1 | other | yes | pass |
| pool-found-term-meaning-3 | Simplify 3y + y | found-term-meaning | line 1 | like-terms-exponent | yes | pass |
| pool-found-term-meaning-4 | Bags of marbles (story; equation Simplify 4n + n) | found-term-meaning | line 2 | like-terms-exponent | yes | pass |
| pool-found-term-meaning-5 | Simplify 5x − x + 2 | found-term-meaning | line 1 | other | yes | pass |
| pool-found-term-meaning-6 | Simplify 8y − 8y + 4 | found-term-meaning | line 1 | other | yes | pass |
| pool-found-term-meaning-7 | Tickets given away (story; equation Simplify 6t + 2 − t) | found-term-meaning | line 2 | other | yes | pass |
| pool-found-term-meaning-8 | Simplify 4x + x + x + 8 | found-term-meaning | line 1 | combine-unlike | yes | pass |
| pool-found-term-meaning-9 | Simplify n + n + n + n + 5 | found-term-meaning | line 1 | combine-unlike | yes | pass |
| pool-found-combine-like-terms-1 | Apples over three days (story; equation Simplify x + 5 + 4x) | found-combine-like-terms | line 2 | combine-unlike | yes | pass |
| pool-found-combine-like-terms-2 | Simplify 3x + 5x | found-combine-like-terms | line 1 | like-terms-exponent | yes | pass |
| pool-found-combine-like-terms-3 | Simplify 7a − 6a | found-combine-like-terms | line 1 | dropped-variable | yes | pass |
| pool-found-combine-like-terms-4 | Two lunch orders (story; equation Simplify 3s + 7 + 4s + 2) | found-combine-like-terms | line 2 | combine-unlike | yes | pass |
| pool-found-combine-like-terms-5 | Simplify 7m + 7 − m + 6 | found-combine-like-terms | line 1 | sign-slip | yes | pass |
| pool-found-combine-like-terms-6 | Simplify 1 + 5a − 12 + 2a | found-combine-like-terms | line 1 | sign-slip | yes | pass |
| pool-found-combine-like-terms-7 | Earned and spent (story; equation Simplify 6h − 4h + 6 − 6) | found-combine-like-terms | line 2 | sign-slip | yes | pass |
| pool-found-combine-like-terms-8 | Simplify 4y − 3 − 9y + 1 | found-combine-like-terms | line 1 | sign-slip | yes | pass |
| pool-found-combine-like-terms-9 | Simplify 2x² + 6x − x² + 2x | found-combine-like-terms | line 1 | combine-unlike | yes | pass |
| pool-found-distribute-1 | Marbles in bags (story; equation Simplify 3(x + 5)) | found-distribute | line 2 | distribute-partial | yes | pass |
| pool-found-distribute-2 | Simplify 2(x + 2) | found-distribute | line 1 | distribute-partial | yes | pass |
| pool-found-distribute-3 | Simplify 6(x + 2) | found-distribute | line 1 | distribute-partial | yes | pass |
| pool-found-distribute-4 | A trip for friends (story; equation Simplify 3(t + 3)) | found-distribute | line 2 | distribute-partial | yes | pass |
| pool-found-distribute-5 | Simplify 5(4x − 4) | found-distribute | line 1 | distribute-partial | yes | pass |
| pool-found-distribute-6 | Simplify 5(x + 4) + 6 | found-distribute | line 1 | distribute-partial | yes | pass |
| pool-found-distribute-7 | Rows of plants (story; equation Simplify 4(p + 4) + 5) | found-distribute | line 2 | distribute-partial | yes | pass |
| pool-found-distribute-8 | Simplify 5(x + 1) + x | found-distribute | line 1 | distribute-partial | yes | pass |
| pool-found-distribute-9 | Simplify 4(4x + 5) + 3(x + 5) | found-distribute | line 1 | distribute-partial | yes | pass |
| pool-found-distribute-negative-1 | A gift card (story; equation Simplify 40 − 3(x + 3)) | found-distribute-negative | line 2 | distribute-negative | yes | pass |
| pool-found-distribute-negative-2 | Simplify −6(x + 6) | found-distribute-negative | line 1 | distribute-negative | yes | pass |
| pool-found-distribute-negative-3 | Simplify −5(x + 6) | found-distribute-negative | line 1 | distribute-negative | yes | pass |
| pool-found-distribute-negative-4 | Drinks taken out (story; equation Simplify 27 − (d − 2)) | found-distribute-negative | line 2 | distribute-negative | yes | pass |
| pool-found-distribute-negative-5 | Simplify −4(2x − 9) | found-distribute-negative | line 1 | distribute-negative | yes | pass |
| pool-found-distribute-negative-6 | Simplify 8 − (x − 7) | found-distribute-negative | line 1 | distribute-negative | yes | pass |
| pool-found-distribute-negative-7 | A class budget (story; equation Simplify 80 − 4(4m − 4)) | found-distribute-negative | line 2 | distribute-negative | yes | pass |
| pool-found-distribute-negative-8 | Simplify 7 − 4(x + 1) | found-distribute-negative | line 1 | distribute-negative | yes | pass |
| pool-found-distribute-negative-9 | Simplify −(4x − 3) + 7x | found-distribute-negative | line 1 | distribute-negative | yes | pass |
| pool-found-one-step-equation-1 | Stickers given away (story; equation Solve s − 8 = 12) | found-one-step-equation | line 2 | move-term-sign | yes | pass |
| pool-found-one-step-equation-2 | Solve x + 3 = 6 | found-one-step-equation | line 1 | move-term-sign | yes | pass |
| pool-found-one-step-equation-3 | Solve 6x = 30 | found-one-step-equation | line 1 | inverse-operation | yes | pass |
| pool-found-one-step-equation-4 | An even split (story; equation Solve b/5 = 15) | found-one-step-equation | line 2 | inverse-operation | yes | pass |
| pool-found-one-step-equation-5 | Solve x − 6 = −3 | found-one-step-equation | line 1 | move-term-sign | yes | pass |
| pool-found-one-step-equation-6 | Solve x/6 = 8 | found-one-step-equation | line 1 | inverse-operation | yes | pass |
| pool-found-one-step-equation-7 | Pens in packs (story; equation Solve 8p = 72) | found-one-step-equation | line 2 | inverse-operation | yes | pass |
| pool-found-one-step-equation-8 | Solve −5x = −40 | found-one-step-equation | line 1 | sign-slip | yes | pass |
| pool-found-one-step-equation-9 | Solve 15 = x − 8 | found-one-step-equation | line 1 | move-term-sign | yes | pass |
| pool-found-unit-rate-1 | Miles per hour (story; equation Simplify 325/5) | found-unit-rate | line 2 | arithmetic | yes | pass |
| pool-found-unit-rate-2 | Simplify 80/4 | found-unit-rate | line 1 | arithmetic | yes | pass |
| pool-found-unit-rate-3 | Simplify 160/4 | found-unit-rate | line 1 | arithmetic | yes | pass |
| pool-found-unit-rate-4 | Price of one (story; equation Simplify 9/6) | found-unit-rate | line 2 | arithmetic | yes | pass |
| pool-found-unit-rate-5 | Simplify 10/4 | found-unit-rate | line 1 | arithmetic | yes | pass |
| pool-found-unit-rate-6 | Simplify 5/2 | found-unit-rate | line 1 | arithmetic | yes | pass |
| pool-found-unit-rate-7 | A whole batch (story; equation Simplify (1/2) ÷ (1/3)) | found-unit-rate | line 2 | fraction-divide-flip | yes | pass |
| pool-found-unit-rate-8 | Simplify (4/3) ÷ (1/2) | found-unit-rate | line 1 | fraction-divide-flip | yes | pass |
| pool-found-unit-rate-9 | Simplify (5/2) ÷ (1/3) | found-unit-rate | line 1 | fraction-divide-flip | yes | pass |
| pool-found-percent-of-1 | A discount (story; equation Simplify 0.2 · 20) | found-percent-of | line 2 | arithmetic | yes | pass |
| pool-found-percent-of-2 | Simplify 0.5 · 200 | found-percent-of | line 1 | arithmetic | yes | pass |
| pool-found-percent-of-3 | Simplify 0.25 · 200 | found-percent-of | line 1 | arithmetic | yes | pass |
| pool-found-percent-of-4 | Leaving a tip (story; equation Simplify 0.15 · 60) | found-percent-of | line 2 | arithmetic | yes | pass |
| pool-found-percent-of-5 | Simplify 0.85 · 60 | found-percent-of | line 1 | arithmetic | yes | pass |
| pool-found-percent-of-6 | Simplify 0.15 · 80 | found-percent-of | line 1 | arithmetic | yes | pass |
| pool-found-percent-of-7 | Riding the bus (story; equation Solve 0.5x = 15) | found-percent-of | line 2 | inverse-operation | yes | pass |
| pool-found-percent-of-8 | Solve 0.4x = 16 | found-percent-of | line 1 | inverse-operation | yes | pass |
| pool-found-percent-of-9 | Solve 0.1x = 6 | found-percent-of | line 1 | inverse-operation | yes | pass |
| pool-found-percent-change-1 | A price goes up (story; equation Simplify 80 · 1.2) | found-percent-change | line 2 | growth-factor-rate | yes | pass |
| pool-found-percent-change-2 | Simplify 40 · 1.5 | found-percent-change | line 1 | arithmetic | yes | pass |
| pool-found-percent-change-3 | Simplify 40 · 1.2 | found-percent-change | line 1 | arithmetic | yes | pass |
| pool-found-percent-change-4 | A sale price (story; equation Simplify 40 · 0.75) | found-percent-change | line 2 | growth-factor-rate | yes | pass |
| pool-found-percent-change-5 | Simplify 50 · 0.9 | found-percent-change | line 1 | arithmetic | yes | pass |
| pool-found-percent-change-6 | Simplify 50 · 0.7 | found-percent-change | line 1 | arithmetic | yes | pass |
| pool-found-percent-change-7 | Two years of growth (story; equation Simplify 100 · 1.05 · 1.05) | found-percent-change | line 3 | arithmetic | yes | pass |
| pool-found-percent-change-8 | Simplify 500 · 1.2 · 1.2 | found-percent-change | line 2 | arithmetic | yes | pass |
| pool-found-percent-change-9 | Simplify 200 · 1.1 · 1.1 | found-percent-change | line 2 | arithmetic | yes | pass |
| pool-lin-two-step-1 | A gym membership (story; equation Solve 10 + 5m = 50) | lin-two-step | line 2 | move-term-sign | yes | pass |
| pool-lin-two-step-2 | Solve 9x + 7 = 25 | lin-two-step | line 2 | inverse-operation | yes | pass |
| pool-lin-two-step-3 | Solve 2x + 3 = 17 | lin-two-step | line 2 | inverse-operation | yes | pass |
| pool-lin-two-step-4 | A taxi ride (story; equation Solve 3 + 2d = 25) | lin-two-step | line 2 | other | yes | pass |
| pool-lin-two-step-5 | Solve 2x − 6 = 6 | lin-two-step | line 1 | move-term-sign | yes | pass |
| pool-lin-two-step-6 | Solve 13 = 2x − 1 | lin-two-step | line 1 | move-term-sign | yes | pass |
| pool-lin-two-step-7 | Phone battery (story; equation Solve 80 − 8h = 32) | lin-two-step | line 3 | sign-slip | yes | pass |
| pool-lin-two-step-8 | Solve 6 − 4x = 22 | lin-two-step | line 2 | sign-slip | yes | pass |
| pool-lin-two-step-9 | Solve 7x + 6 = −36 | lin-two-step | line 1 | move-term-sign | yes | pass |
| pool-lin-combine-first-1 | Three friends share (story; equation Solve n + 3n + n + 7 = 47) | lin-combine-first | line 2 | combine-unlike | yes | pass |
| pool-lin-combine-first-2 | Solve 3x + 2x = 40 | lin-combine-first | line 1 | other | yes | pass |
| pool-lin-combine-first-3 | Solve 3x + 4x = 21 | lin-combine-first | line 1 | other | yes | pass |
| pool-lin-combine-first-4 | Two shifts (story; equation Solve 6h + 4h + 20 = 60) | lin-combine-first | line 3 | move-term-sign | yes | pass |
| pool-lin-combine-first-5 | Solve 9x + 9 − 7x = 13 | lin-combine-first | line 1 | sign-slip | yes | pass |
| pool-lin-combine-first-6 | Solve 9 = 3x + 1 + x | lin-combine-first | line 1 | combine-unlike | yes | pass |
| pool-lin-combine-first-7 | A garden fence (story; equation Solve w + w + 3 + w + w + 3 = 42) | lin-combine-first | line 2 | combine-unlike | yes | pass |
| pool-lin-combine-first-8 | Solve 4 + 3x + 8 = 27 | lin-combine-first | line 3 | inverse-operation | yes | pass |
| pool-lin-combine-first-9 | Solve 2 − 3x + 5 = 5x − 25 | lin-combine-first | line 2 | move-term-sign | yes | pass |
| pool-lin-distribute-1 | Tickets and snacks (story; equation Solve 5(t + 1) = 35) | lin-distribute | line 2 | distribute-partial | yes | pass |
| pool-lin-distribute-2 | Solve 5(x + 4) = 45 | lin-distribute | line 1 | distribute-partial | yes | pass |
| pool-lin-distribute-3 | Solve 3(x + 1) = 21 | lin-distribute | line 1 | distribute-partial | yes | pass |
| pool-lin-distribute-4 | Perimeter of a rectangle (story; equation Solve 2(w + w + 6) = 40) | lin-distribute | line 3 | distribute-partial | yes | pass |
| pool-lin-distribute-5 | Solve 2(3x − 1) = 28 | lin-distribute | line 2 | move-term-sign | yes | pass |
| pool-lin-distribute-6 | Solve 4(x − 4) = x + 5 | lin-distribute | line 1 | distribute-partial | yes | pass |
| pool-lin-distribute-7 | Money left (story; equation Solve 60 − 4(p + 2) = 24) | lin-distribute | line 2 | distribute-negative | yes | pass |
| pool-lin-distribute-8 | Solve 7 − 2(x + 4) = −5 | lin-distribute | line 1 | distribute-negative | yes | pass |
| pool-lin-distribute-9 | Solve 3(x + 2) + 2(x − 1) = 19 | lin-distribute | line 1 | other | yes | pass |
| pool-lin-vars-both-sides-1 | Two phone plans (story; equation Solve 20 + 2m = 4m) | lin-vars-both-sides | line 2 | move-term-sign | yes | pass |
| pool-lin-vars-both-sides-2 | Solve 8x = 2x + 18 | lin-vars-both-sides | line 1 | move-term-sign | yes | pass |
| pool-lin-vars-both-sides-3 | Solve 9x = 2x + 21 | lin-vars-both-sides | line 1 | move-term-sign | yes | pass |
| pool-lin-vars-both-sides-4 | Two tanks filling (story; equation Solve 31 + 3t = 19 + 5t) | lin-vars-both-sides | line 2 | move-term-sign | yes | pass |
| pool-lin-vars-both-sides-5 | Solve 4x + 9 = 3x + 17 | lin-vars-both-sides | line 2 | move-term-sign | yes | pass |
| pool-lin-vars-both-sides-6 | Solve 2x − 3 = 17 − 2x | lin-vars-both-sides | line 1 | move-term-sign | yes | pass |
| pool-lin-vars-both-sides-7 | Ages in a few years (story; equation Solve 2(n + 3) = n + 3 + 13) | lin-vars-both-sides, lin-distribute | line 2 | distribute-partial | yes | pass |
| pool-lin-vars-both-sides-8 | Solve 4(x − 3) = x + 12 | lin-vars-both-sides | line 3 | move-term-sign | yes | pass |
| pool-lin-vars-both-sides-9 | Solve 6x + 6 = x − 19 | lin-vars-both-sides | line 3 | sign-slip | yes | pass |
| pool-lin-fractions-decimals-1 | Part of a class (story; equation Solve x/3 + 4 = 10) | lin-fractions-decimals | line 3 | inverse-operation | yes | pass |
| pool-lin-fractions-decimals-2 | Solve x/6 + 9 = 15 | lin-fractions-decimals | line 2 | inverse-operation | yes | pass |
| pool-lin-fractions-decimals-3 | Solve x/6 + 5 = 9 | lin-fractions-decimals | line 2 | inverse-operation | yes | pass |
| pool-lin-fractions-decimals-4 | A delivery fee (story; equation Solve 0.4m + 5 = 21) | lin-fractions-decimals | line 2 | move-term-sign | yes | pass |
| pool-lin-fractions-decimals-5 | Solve 0.5x + 1.5 = 4.5 | lin-fractions-decimals | line 2 | inverse-operation | yes | pass |
| pool-lin-fractions-decimals-6 | Solve (1/3)x = 5 | lin-fractions-decimals | line 1 | inverse-operation | yes | pass |
| pool-lin-fractions-decimals-7 | Most of a trip (story; equation Solve t − (3/4)t = 9) | lin-fractions-decimals | line 3 | inverse-operation | yes | pass |
| pool-lin-fractions-decimals-8 | Solve x/3 + x/4 = 21 | lin-fractions-decimals | line 1 | other | yes | pass |
| pool-lin-fractions-decimals-9 | Solve 1.5x = 0.2x + 7.8 | lin-fractions-decimals | line 1 | move-term-sign | yes | pass |
| pool-lin-special-cases-1 | Two plans, same rate (story; equation Solve 19 + 7m = 21 + 7m) | lin-special-cases | line 3 | extra-solution | yes | pass |
| pool-lin-special-cases-2 | Solve 4x + 6 = 4x + 7 | lin-special-cases | line 2 | extra-solution | yes | pass |
| pool-lin-special-cases-3 | Solve x + 7 = x + 10 | lin-special-cases | line 2 | extra-solution | yes | pass |
| pool-lin-special-cases-4 | Two ways to pay (story; equation Solve 4(p + 4) = 4p + 16) | lin-special-cases | line 3 | variable-canceled-to-zero | yes | pass |
| pool-lin-special-cases-5 | Solve 4(x + 2) = 4x + 8 | lin-special-cases | line 2 | variable-canceled-to-zero | yes | pass |
| pool-lin-special-cases-6 | Solve 3(x + 6) = 3x + 7 | lin-special-cases | line 3 | special-case-mixup | yes | pass |
| pool-lin-special-cases-7 | Two tanks, same rate (story; equation Solve 27 + 6t = 48 + 6t) | lin-special-cases | line 3 | special-case-mixup | yes | pass |
| pool-lin-special-cases-8 | Solve 2(x + 2) + 2 = 2(x + 3) | lin-special-cases | line 3 | special-case-mixup | yes | pass |
| pool-lin-special-cases-9 | Solve 2(x − 5) + 2 = 2x − 5 | lin-special-cases | line 4 | extra-solution | yes | pass |
| pool-lin-justify-steps-1 | Weekly allowance (story; equation Solve 8a = 48) | lin-justify-steps | line 2 | inverse-operation | yes | pass |
| pool-lin-justify-steps-2 | Solve x − 5 = 17 | lin-justify-steps | line 1 | move-term-sign | yes | pass |
| pool-lin-justify-steps-3 | Solve x − 9 = 2 | lin-justify-steps | line 1 | move-term-sign | yes | pass |
| pool-lin-justify-steps-4 | Club dues (story; equation Solve 9 + 3m = 18) | lin-justify-steps | line 2 | one-side-only | yes | pass |
| pool-lin-justify-steps-5 | Solve 6x + 2 = 44 | lin-justify-steps | line 2 | inverse-operation | yes | pass |
| pool-lin-justify-steps-6 | Solve 6x + 7 = 43 | lin-justify-steps | line 1 | move-term-sign | yes | pass |
| pool-lin-justify-steps-7 | Boxes of pears (story; equation Solve 2(p + 2) = 22) | lin-justify-steps | line 2 | distribute-partial | yes | pass |
| pool-lin-justify-steps-8 | Solve 5(x + 5) = 40 | lin-justify-steps | line 2 | move-term-sign | yes | pass |
| pool-lin-justify-steps-9 | Solve 2x + 6 = x + 9 | lin-justify-steps | line 2 | other | yes | pass |
| pool-lin-create-equation-1 | Saving each week (story; equation Solve 36 + 10w = 96) | lin-create-equation | line 1 | rate-start-swap | yes | pass |
| pool-lin-create-equation-2 | Saving each week (story; equation Solve 22 + 6w = 70) | lin-create-equation | line 1 | rate-start-swap | yes | pass |
| pool-lin-create-equation-3 | Tickets plus a fee (story; equation Solve 7t + 2 = 16) | lin-create-equation | line 1 | setup-wrong-operation | yes | pass |
| pool-lin-create-equation-4 | A rectangle's width (story; equation Solve 2(w + w + 3) = 18) | lin-create-equation | line 1 | word-setup | yes | pass |
| pool-lin-create-equation-5 | Three in a row (story; equation Solve n + n + 1 + n + 2 = 72) | lin-create-equation | line 1 | word-setup | yes | pass |
| pool-lin-create-equation-6 | A cooling evening (story; equation Solve 62 − 3h = 38) | lin-create-equation | line 1 | setup-wrong-operation | yes | pass |
| pool-lin-create-equation-7 | A group order (story; equation Solve 3(c + 2) = 48) | lin-create-equation | line 1 | word-setup | yes | pass |
| pool-lin-create-equation-8 | A group order (story; equation Solve 4(c + 4) = 68) | lin-create-equation | line 1 | word-setup | yes | pass |
| pool-lin-create-equation-9 | A trip in two parts (story; equation Solve 30 + 40h = 150) | lin-create-equation | line 1 | rate-start-swap | yes | pass |
| pool-lin-ineq-two-step-1 | Tickets on a budget (story; equation Solve 3t + 5 ≤ 26) | lin-ineq-two-step | line 3 | inequality-endpoint | yes | pass |
| pool-lin-ineq-two-step-2 | Solve 2x + 2 < 16 | lin-ineq-two-step | line 2 | inequality-endpoint | yes | pass |
| pool-lin-ineq-two-step-3 | Solve 2x + 9 > 23 | lin-ineq-two-step | line 2 | inequality-endpoint | yes | pass |
| pool-lin-ineq-two-step-4 | A repair bill (story; equation Solve 20 + 10h > 80) | lin-ineq-two-step | line 2 | move-term-sign | yes | pass |
| pool-lin-ineq-two-step-5 | Solve 2x − 9 ≥ 3 | lin-ineq-two-step | line 1 | move-term-sign | yes | pass |
| pool-lin-ineq-two-step-6 | Solve 37 ≤ 5x − 3 | lin-ineq-two-step | line 3 | inequality-endpoint | yes | pass |
| pool-lin-ineq-two-step-7 | The score she needs (story; equation Solve (71 + 90 + s)/3 ≥ 80) | lin-ineq-two-step | line 2 | one-side-only | yes | pass |
| pool-lin-ineq-two-step-8 | Solve 2x + 5 > 15 | lin-ineq-two-step | line 1 | divide-one-term | yes | pass |
| pool-lin-ineq-two-step-9 | Solve 2x + 7 < −5 | lin-ineq-two-step | line 1 | one-side-only | yes | pass |
| pool-lin-ineq-flip-1 | A draining tank (story; equation Solve 80 − 3d ≥ 62) | lin-ineq-flip | line 3 | inequality-flip | yes | pass |
| pool-lin-ineq-flip-2 | Solve −4x > −24 | lin-ineq-flip | line 1 | inequality-flip | yes | pass |
| pool-lin-ineq-flip-3 | Solve −5x ≥ −15 | lin-ineq-flip | line 1 | inequality-flip | yes | pass |
| pool-lin-ineq-flip-4 | Coffee on a gift card (story; equation Solve 60 − 6c > 36) | lin-ineq-flip | line 3 | inequality-flip | yes | pass |
| pool-lin-ineq-flip-5 | Solve 2 − 5x > −18 | lin-ineq-flip | line 2 | inequality-flip | yes | pass |
| pool-lin-ineq-flip-6 | Solve −4x + 8 ≥ 32 | lin-ineq-flip | line 2 | other | yes | pass |
| pool-lin-ineq-flip-7 | Going down (story; equation Solve 30 − 3s < 9) | lin-ineq-flip | line 3 | inequality-flip | yes | pass |
| pool-lin-ineq-flip-8 | Solve −(x + 1) ≥ 8 | lin-ineq-flip | line 1 | distribute-negative | yes | pass |
| pool-lin-ineq-flip-9 | Solve 2x + 2 < 4x − 4 | lin-ineq-flip | line 3 | inequality-flip | yes | pass |
| pool-lin-ineq-create-1 | How many tickets (story; equation Solve 3t ≤ 24) | lin-ineq-create | line 1 | inequality-words | yes | pass |
| pool-lin-ineq-create-2 | How many tickets (story; equation Solve 9t ≤ 36) | lin-ineq-create | line 1 | inequality-words | yes | pass |
| pool-lin-ineq-create-3 | When the bill passes (story; equation Solve 25 + 12h > 97) | lin-ineq-create | line 1 | inequality-words | yes | pass |
| pool-lin-ineq-create-4 | Saving for a goal (story; equation Solve 17 + 12w ≥ 125) | lin-ineq-create | line 1 | rate-start-swap | yes | pass |
| pool-lin-ineq-create-5 | Saving for a goal (story; equation Solve 10 + 8w ≥ 82) | lin-ineq-create | line 1 | rate-start-swap | yes | pass |
| pool-lin-ineq-create-6 | An elevator limit (story; equation Solve 20 + 10b ≤ 70) | lin-ineq-create | line 2 | move-term-sign | yes | pass |
| pool-lin-ineq-create-7 | A test average (story; equation Solve (85 + 73 + s)/3 ≥ 80) | lin-ineq-create | line 1 | inequality-words | yes | pass |
| pool-lin-ineq-create-8 | A test average (story; equation Solve (76 + 79 + s)/3 ≥ 85) | lin-ineq-create | line 1 | inequality-words | yes | pass |
| pool-lin-ineq-create-9 | Minutes on a budget (story; equation Solve 10 + 0.5m ≤ 40) | lin-ineq-create | line 3 | inverse-operation | yes | pass |
| pool-lin-interpret-solution-1 | Weeks of saving (story; equation Solve 11w = 99) | lin-interpret-solution | line 2 | inverse-operation | yes | pass |
| pool-lin-interpret-solution-2 | Weeks of saving (story; equation Solve 9w = 81) | lin-interpret-solution | line 2 | inverse-operation | yes | pass |
| pool-lin-interpret-solution-3 | A field trip (story; equation Solve 100 + 10s = 300) | lin-interpret-solution | line 3 | inverse-operation | yes | pass |
| pool-lin-interpret-solution-4 | Miles for the money (story; equation Solve 12 + 2m = 26) | lin-interpret-solution | line 2 | move-term-sign | yes | pass |
| pool-lin-interpret-solution-5 | Miles for the money (story; equation Solve 15 + 2.5m = 32.5) | lin-interpret-solution | line 2 | move-term-sign | yes | pass |
| pool-lin-interpret-solution-6 | Battery that lasts (story; equation Solve 90 − 10h ≥ 30) | lin-interpret-solution, lin-ineq-flip | line 3 | inequality-flip | yes | pass |
| pool-lin-interpret-solution-7 | Below zero (story; equation Solve 26 − 5h = −4) | lin-interpret-solution | line 3 | sign-slip | yes | pass |
| pool-lin-interpret-solution-8 | Below zero (story; equation Solve 12 − 4h = −8) | lin-interpret-solution | line 3 | sign-slip | yes | pass |
| pool-lin-interpret-solution-9 | Chairs in rows (story; equation Solve 6(c + 2) = 54) | lin-interpret-solution, lin-distribute | line 2 | distribute-partial | yes | pass |
| pool-lin-ineq-compound-1 | Guests and staff (story; equation Solve 20 < g + 6 ≤ 80) | lin-ineq-compound | line 2 | one-side-only | yes | pass |
| pool-lin-ineq-compound-2 | Solve 3 < x + 6 < 8 | lin-ineq-compound | line 1 | one-side-only | yes | pass |
| pool-lin-ineq-compound-3 | Solve 0 < x + 3 < 8 | lin-ineq-compound | line 1 | one-side-only | yes | pass |
| pool-lin-ineq-compound-4 | Hours of heating (story; equation Solve 12 < 3h + 3 ≤ 21) | lin-ineq-compound | line 3 | inequality-endpoint | yes | pass |
| pool-lin-ineq-compound-5 | Solve 6 < 3x − 6 ≤ 21 | lin-ineq-compound | line 2 | divide-one-term | yes | pass |
| pool-lin-ineq-compound-6 | Solve 13 < 4x − 3 ≤ 25 | lin-ineq-compound | line 2 | divide-one-term | yes | pass |
| pool-lin-ineq-compound-7 | A cooling drink (story; equation Solve 36 ≤ 60 − 3m < 51) | lin-ineq-compound | line 3 | other | yes | pass |
| pool-lin-ineq-compound-8 | Solve −6 ≤ −2x + 4 < 14 | lin-ineq-compound | line 2 | inequality-endpoint | yes | pass |
| pool-lin-ineq-compound-9 | Solve −10 ≤ −3x + 2 < 8 | lin-ineq-compound | line 2 | other | yes | pass |
| pool-num-unit-conversion-1 | A field in feet (story; equation Simplify 10 · 3) | num-unit-conversion | line 2 | arithmetic | yes | pass |
| pool-num-unit-conversion-2 | Simplify 7 · 12 | num-unit-conversion | line 1 | arithmetic | yes | pass |
| pool-num-unit-conversion-3 | Simplify 5 · 12 | num-unit-conversion | line 1 | arithmetic | yes | pass |
| pool-num-unit-conversion-4 | A rope in meters (story; equation Simplify 650/100) | num-unit-conversion | line 2 | arithmetic | yes | pass |
| pool-num-unit-conversion-5 | Simplify 420/60 | num-unit-conversion | line 1 | arithmetic | yes | pass |
| pool-num-unit-conversion-6 | Simplify 240/60 | num-unit-conversion | line 1 | arithmetic | yes | pass |
| pool-num-unit-conversion-7 | A movie in seconds (story; equation Simplify 3 · 60 · 60) | num-unit-conversion | line 3 | arithmetic | yes | pass |
| pool-num-unit-conversion-8 | Simplify 2 · 30 · 5280 | num-unit-conversion | line 2 | arithmetic | yes | pass |
| pool-num-unit-conversion-9 | Simplify 3 · 60 · 5280 | num-unit-conversion | line 2 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-1 | A square patio (story; equation Simplify √18) | num-simplify-sqrt | line 3 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-2 | Simplify √12 | num-simplify-sqrt | line 2 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-3 | Simplify √32 | num-simplify-sqrt | line 2 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-4 | A diagonal (story; equation Simplify √108) | num-simplify-sqrt | line 2 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-5 | Simplify √180 | num-simplify-sqrt | line 1 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-6 | Simplify √125 | num-simplify-sqrt | line 1 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-7 | Four square tiles (story; equation Simplify 4√18) | num-simplify-sqrt | line 3 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-8 | Simplify 4√12 | num-simplify-sqrt | line 2 | arithmetic | yes | pass |
| pool-num-simplify-sqrt-9 | Simplify 3√32 | num-simplify-sqrt | line 2 | arithmetic | yes | pass |
| pool-num-add-sub-radicals-1 | Two boards end to end (story; equation Simplify 3√2 + 2√2) | num-add-sub-radicals | line 2 | arithmetic | yes | pass |
| pool-num-add-sub-radicals-2 | Simplify 7√7 + √7 | num-add-sub-radicals | line 1 | arithmetic | yes | pass |
| pool-num-add-sub-radicals-3 | Simplify 7√5 − √5 | num-add-sub-radicals | line 1 | sign-slip | yes | pass |
| pool-num-add-sub-radicals-4 | Ribbon cut off (story; equation Simplify 5√3 − 2√3) | num-add-sub-radicals | line 2 | sign-slip | yes | pass |
| pool-num-add-sub-radicals-5 | Simplify √20 + 2√5 | num-add-sub-radicals | line 2 | arithmetic | yes | pass |
| pool-num-add-sub-radicals-6 | Simplify √45 + 5√5 | num-add-sub-radicals | line 2 | arithmetic | yes | pass |
| pool-num-add-sub-radicals-7 | Two square rugs (story; equation Simplify √20 + √45) | num-add-sub-radicals | line 2 | arithmetic | yes | pass |
| pool-num-add-sub-radicals-8 | Simplify √8 + 3√7 | num-add-sub-radicals | line 1 | arithmetic | yes | pass |
| pool-num-add-sub-radicals-9 | Simplify √27 + √48 | num-add-sub-radicals | line 1 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-1 | Area of a rectangle (story; equation Simplify √2 · √8) | num-mult-div-radicals | line 2 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-2 | Simplify √2 · √5 | num-mult-div-radicals | line 1 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-3 | Simplify √2 · √6 | num-mult-div-radicals | line 1 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-4 | Tiles across a floor (story; equation Simplify √48/√3) | num-mult-div-radicals | line 3 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-5 | Simplify 4√3 · 4√15 | num-mult-div-radicals | line 1 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-6 | Simplify √80/√5 | num-mult-div-radicals | line 2 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-7 | Rows of a garden (story; equation Simplify 3 · √3 · √27) | num-mult-div-radicals | line 2 | arithmetic | yes | pass |
| pool-num-mult-div-radicals-8 | Simplify √3(√12 + 4) | num-mult-div-radicals | line 1 | distribute-partial | yes | pass |
| pool-num-mult-div-radicals-9 | Simplify 15√27/(3√3) | num-mult-div-radicals | line 2 | arithmetic | yes | pass |
| pool-num-rationalize-1 | A height (story; equation Simplify 9/√3) | num-rationalize | line 2 | arithmetic | yes | pass |
| pool-num-rationalize-2 | Simplify 4/√2 | num-rationalize | line 1 | arithmetic | yes | pass |
| pool-num-rationalize-3 | Simplify 15/√5 | num-rationalize | line 1 | arithmetic | yes | pass |
| pool-num-rationalize-4 | A speed (story; equation Simplify 1/√3) | num-rationalize | line 2 | arithmetic | yes | pass |
| pool-num-rationalize-5 | Simplify 1/√5 | num-rationalize | line 1 | arithmetic | yes | pass |
| pool-num-rationalize-6 | Simplify 7/√3 | num-rationalize | line 1 | arithmetic | yes | pass |
| pool-num-rationalize-7 | A ratio of sides (story; equation Simplify √3/√7) | num-rationalize | line 2 | arithmetic | yes | pass |
| pool-num-rationalize-8 | Simplify √5/√2 | num-rationalize | line 1 | arithmetic | yes | pass |
| pool-num-rationalize-9 | Simplify √2/√3 | num-rationalize | line 1 | arithmetic | yes | pass |
| pool-expr-poly-standard-form-1 | A tossed ball (story; equation Simplify 6 + 40t − 16t²) | expr-poly-standard-form | line 2 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-2 | Simplify 5x − 4 + 2x² + 6x | expr-poly-standard-form | line 1 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-3 | Simplify 2x − 6 + 4x² + 4x | expr-poly-standard-form | line 1 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-4 | Two parts of a cost (story; equation Simplify 8x + 8 + 2x² − 7x) | expr-poly-standard-form | line 2 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-5 | Simplify 3x − 7 + x² − 2x + 4x² | expr-poly-standard-form | line 1 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-6 | Simplify 5x + 6 + x² − 3x + x² | expr-poly-standard-form | line 1 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-7 | Pieces of a floor plan (story; equation Simplify 4x + 7 + 3x² + x² − 7) | expr-poly-standard-form | line 2 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-8 | Simplify 4 + x − 2x² + 5x² − 1 | expr-poly-standard-form | line 1 | sign-slip | yes | pass |
| pool-expr-poly-standard-form-9 | Simplify 9 − 5x − 4x² + 3x² − 9 | expr-poly-standard-form | line 1 | sign-slip | yes | pass |
| pool-expr-add-sub-poly-1 | Two gardens (story; equation Simplify (3x² + x) + (3x² + 6x + 9)) | expr-add-sub-poly | line 2 | combine-unlike | yes | pass |
| pool-expr-add-sub-poly-2 | Simplify (2x² − x − 2) + (4x² − 3x + 5) | expr-add-sub-poly | line 1 | combine-unlike | yes | pass |
| pool-expr-add-sub-poly-3 | Simplify (3x² + 5x − 7) + (2x² + 3x − 1) | expr-add-sub-poly | line 1 | combine-unlike | yes | pass |
| pool-expr-add-sub-poly-4 | Profit (story; equation Simplify (5x² + 7x + 3) − (6x + 7)) | expr-add-sub-poly | line 2 | distribute-negative | yes | pass |
| pool-expr-add-sub-poly-5 | Simplify (2x² + 5x − 8) − (x² − 2x − 2) | expr-add-sub-poly | line 1 | distribute-negative | yes | pass |
| pool-expr-add-sub-poly-6 | Simplify (5x² − 6x − 3) − (x² − 3x − 4) | expr-add-sub-poly | line 1 | distribute-negative | yes | pass |
| pool-expr-add-sub-poly-7 | Leftover fabric (story; equation Simplify (3x² + 5x) − (2x² + 4x + 7)) | expr-add-sub-poly | line 2 | distribute-negative | yes | pass |
| pool-expr-add-sub-poly-8 | Subtract 2x² + 5x − 3 from 5x² + 6x | expr-add-sub-poly | line 1 | setup-reversed-order | yes | pass |
| pool-expr-add-sub-poly-9 | Subtract 2x² − x + 2 from 3x² − 4x | expr-add-sub-poly | line 1 | setup-reversed-order | yes | pass |
| pool-expr-mult-monomials-1 | Volume of a box (story; equation Simplify 3x² · 2x) | expr-mult-monomials | line 2 | exponent-rules | yes | pass |
| pool-expr-mult-monomials-2 | Simplify (3x)(3x³) | expr-mult-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-mult-monomials-3 | Simplify (4x)(4x³) | expr-mult-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-mult-monomials-4 | Rows of pixels (story; equation Simplify 5x³ · x²) | expr-mult-monomials | line 2 | exponent-rules | yes | pass |
| pool-expr-mult-monomials-5 | Simplify 2x³ · (−2x³) | expr-mult-monomials | line 1 | sign-slip | yes | pass |
| pool-expr-mult-monomials-6 | Simplify 4x⁴ · (−5x) | expr-mult-monomials | line 1 | sign-slip | yes | pass |
| pool-expr-mult-monomials-7 | A prism (story; equation Simplify 3x · 3x³ · x) | expr-mult-monomials | line 3 | exponent-rules | yes | pass |
| pool-expr-mult-monomials-8 | Simplify (2x)(4x³)(−2x) | expr-mult-monomials | line 2 | exponent-rules | yes | pass |
| pool-expr-mult-monomials-9 | Simplify (2x)(2x²)(−x) | expr-mult-monomials | line 2 | exponent-rules | yes | pass |
| pool-expr-power-monomial-1 | A square with a side of a term (story; equation Simplify (2x²)²) | expr-power-monomial | line 2 | power-skipped-coefficient | yes | pass |
| pool-expr-power-monomial-2 | Simplify (5x³)² | expr-power-monomial | line 1 | power-skipped-coefficient | yes | pass |
| pool-expr-power-monomial-3 | Simplify (4x²)² | expr-power-monomial | line 1 | power-skipped-coefficient | yes | pass |
| pool-expr-power-monomial-4 | A cube (story; equation Simplify (3x)³) | expr-power-monomial | line 2 | exponent-rules | yes | pass |
| pool-expr-power-monomial-5 | Simplify (3x²)³ | expr-power-monomial | line 1 | exponent-rules | yes | pass |
| pool-expr-power-monomial-6 | Simplify (2x)³ | expr-power-monomial | line 1 | exponent-rules | yes | pass |
| pool-expr-power-monomial-7 | A squared term (story; equation Simplify (−3x²)²) | expr-power-monomial | line 2 | sign-slip | yes | pass |
| pool-expr-power-monomial-8 | Simplify (−2x²)³ | expr-power-monomial | line 1 | sign-slip | yes | pass |
| pool-expr-power-monomial-9 | Simplify (−3x³)² | expr-power-monomial | line 1 | sign-slip | yes | pass |
| pool-expr-divide-monomials-1 | Seats per row (story; equation Simplify 18x⁴ ÷ 3x²) | expr-divide-monomials | line 2 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-2 | Simplify (4x^5) ÷ (2x²) | expr-divide-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-3 | Simplify (15x²) ÷ (5x) | expr-divide-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-4 | Height of a box (story; equation Simplify 4x³/(2x²)) | expr-divide-monomials | line 2 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-5 | Simplify 9x⁴/(3x³) | expr-divide-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-6 | Simplify 18x^5/(3x³) | expr-divide-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-7 | Boxes of the same size (story; equation Simplify 9x⁴ ÷ 3x⁴) | expr-divide-monomials | line 2 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-8 | Simplify (8x⁴) ÷ (4x⁴) | expr-divide-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-divide-monomials-9 | Simplify (6x²) ÷ (3x²) | expr-divide-monomials | line 1 | exponent-rules | yes | pass |
| pool-expr-mono-times-poly-1 | Area of a long rectangle (story; equation Simplify x(2x + 2)) | expr-mono-times-poly | line 2 | distribute-partial | yes | pass |
| pool-expr-mono-times-poly-2 | Simplify x(4x + 2) | expr-mono-times-poly | line 1 | distribute-partial | yes | pass |
| pool-expr-mono-times-poly-3 | Simplify x(2x + 6) | expr-mono-times-poly | line 1 | distribute-partial | yes | pass |
| pool-expr-mono-times-poly-4 | Tiles in rows (story; equation Simplify 3x(3x + 2)) | expr-mono-times-poly | line 2 | distribute-partial | yes | pass |
| pool-expr-mono-times-poly-5 | Simplify 5x(3x − 5) | expr-mono-times-poly | line 1 | distribute-partial | yes | pass |
| pool-expr-mono-times-poly-6 | Simplify −2x(x − 6) | expr-mono-times-poly | line 1 | sign-slip | yes | pass |
| pool-expr-mono-times-poly-7 | A loss per box (story; equation Simplify −4x(2x − 4)) | expr-mono-times-poly | line 2 | sign-slip | yes | pass |
| pool-expr-mono-times-poly-8 | Simplify 2x(x² + 3x − 6) | expr-mono-times-poly | line 1 | distribute-partial | yes | pass |
| pool-expr-mono-times-poly-9 | Simplify 3x(x² − 4x + 1) | expr-mono-times-poly | line 1 | distribute-partial | yes | pass |
| pool-expr-binomial-product-1 | A garden with a border (story; equation Simplify (x + 4)(x + 5)) | expr-binomial-product | line 2 | square-binomial | yes | pass |
| pool-expr-binomial-product-2 | Simplify (x + 2)(x + 3) | expr-binomial-product | line 1 | square-binomial | yes | pass |
| pool-expr-binomial-product-3 | Simplify (x + 2)(x + 6) | expr-binomial-product | line 1 | square-binomial | yes | pass |
| pool-expr-binomial-product-4 | A photo (story; equation Simplify (x + 7)(x − 4)) | expr-binomial-product | line 3 | sign-slip | yes | pass |
| pool-expr-binomial-product-5 | Simplify (x + 4)(x − 7) | expr-binomial-product | line 2 | sign-slip | yes | pass |
| pool-expr-binomial-product-6 | Simplify (x + 6)(x − 3) | expr-binomial-product | line 2 | sign-slip | yes | pass |
| pool-expr-binomial-product-7 | A room (story; equation Simplify (2x + 1)(x + 5)) | expr-binomial-product | line 2 | other | yes | pass |
| pool-expr-binomial-product-8 | Simplify (4x + 1)(x + 1) | expr-binomial-product | line 1 | other | yes | pass |
| pool-expr-binomial-product-9 | Simplify (x − 1)(x − 1) | expr-binomial-product | line 2 | sign-slip | yes | pass |
| pool-expr-square-binomial-1 | A bigger square (story; equation Simplify (x + 2)²) | expr-square-binomial | line 2 | square-binomial | yes | pass |
| pool-expr-square-binomial-2 | Simplify (x + 6)² | expr-square-binomial | line 1 | square-binomial | yes | pass |
| pool-expr-square-binomial-3 | Simplify (x + 5)² | expr-square-binomial | line 1 | square-binomial | yes | pass |
| pool-expr-square-binomial-4 | A trimmed square (story; equation Simplify (x − 1)²) | expr-square-binomial | line 3 | sign-slip | yes | pass |
| pool-expr-square-binomial-5 | Simplify (x − 7)² | expr-square-binomial | line 2 | sign-slip | yes | pass |
| pool-expr-square-binomial-6 | Simplify (x − 6)² | expr-square-binomial | line 2 | sign-slip | yes | pass |
| pool-expr-square-binomial-7 | A square of a doubled side (story; equation Simplify (2x + 5)²) | expr-square-binomial | line 3 | other | yes | pass |
| pool-expr-square-binomial-8 | Simplify (4x − 3)² | expr-square-binomial | line 2 | other | yes | pass |
| pool-expr-square-binomial-9 | Simplify (3x − 4)² | expr-square-binomial | line 2 | other | yes | pass |
| pool-expr-poly-product-1 | Volume of a box (story; equation Simplify (x + 2)(x² + x + 2)) | expr-poly-product | line 2 | other | yes | pass |
| pool-expr-poly-product-2 | Simplify (x + 3)(x² + 3x + 6) | expr-poly-product | line 1 | other | yes | pass |
| pool-expr-poly-product-3 | Simplify (x + 1)(x² + 5x + 4) | expr-poly-product | line 1 | other | yes | pass |
| pool-expr-poly-product-4 | A tank (story; equation Simplify (x + 1)(x² − 4x + 3)) | expr-poly-product | line 3 | sign-slip | yes | pass |
| pool-expr-poly-product-5 | Simplify (x + 3)(x² − x + 1) | expr-poly-product | line 2 | sign-slip | yes | pass |
| pool-expr-poly-product-6 | Simplify (x + 2)(x² − 2x + 3) | expr-poly-product | line 2 | sign-slip | yes | pass |
| pool-expr-poly-product-7 | A shorter box (story; equation Simplify (x − 1)(x² + 4x − 5)) | expr-poly-product | line 2 | other | yes | pass |
| pool-expr-poly-product-8 | Simplify (x − 2)(x² + 3x − 6) | expr-poly-product | line 1 | other | yes | pass |
| pool-expr-poly-product-9 | Simplify (x − 4)(x² + 2x − 5) | expr-poly-product | line 1 | other | yes | pass |
| pool-expr-factor-gcf-1 | Equal rows (story; equation Factor 6x + 9) | expr-factor-gcf | line 2 | factoring | yes | pass |
| pool-expr-factor-gcf-2 | Factor 5x + 20 | expr-factor-gcf | line 1 | factoring | yes | pass |
| pool-expr-factor-gcf-3 | Factor 4x + 2 | expr-factor-gcf | line 1 | factoring | yes | pass |
| pool-expr-factor-gcf-4 | Sides from an area (story; equation Factor 2x² + 4x) | expr-factor-gcf | line 2 | factoring | yes | pass |
| pool-expr-factor-gcf-5 | Factor 2x² + 6x | expr-factor-gcf | line 1 | factoring | yes | pass |
| pool-expr-factor-gcf-6 | Factor 3x² + 3x | expr-factor-gcf | line 1 | factoring | yes | pass |
| pool-expr-factor-gcf-7 | A volume factored (story; equation Factor 6x³ + 2x² + 2x) | expr-factor-gcf | line 2 | factoring | yes | pass |
| pool-expr-factor-gcf-8 | Factor −4x − 20 | expr-factor-gcf | line 1 | factoring | yes | pass |
| pool-expr-factor-gcf-9 | Factor 2x³ + 8x² + 2x | expr-factor-gcf | line 1 | factoring | yes | pass |
| pool-expr-factor-trinomial-1 | Sides of a rectangle (story; equation Factor x² + 6x + 8) | expr-factor-trinomial | line 2 | factoring | yes | pass |
| pool-expr-factor-trinomial-2 | Factor x² + 9x + 8 | expr-factor-trinomial | line 1 | factoring | yes | pass |
| pool-expr-factor-trinomial-3 | Factor x² + 13x + 40 | expr-factor-trinomial | line 1 | factoring | yes | pass |
| pool-expr-factor-trinomial-4 | A smaller rectangle (story; equation Factor x² − 11x + 28) | expr-factor-trinomial | line 2 | factoring | yes | pass |
| pool-expr-factor-trinomial-5 | Factor x² − 6x + 8 | expr-factor-trinomial | line 1 | factoring | yes | pass |
| pool-expr-factor-trinomial-6 | Factor x² + 2x − 8 | expr-factor-trinomial | line 1 | factoring | yes | pass |
| pool-expr-factor-trinomial-7 | A frame (story; equation Factor x² − 5x − 14) | expr-factor-trinomial | line 2 | factoring | yes | pass |
| pool-expr-factor-trinomial-8 | Factor x² + x + 3 | expr-factor-trinomial | line 1 | factoring | yes | pass |
| pool-expr-factor-trinomial-9 | Factor x² − 4x − 60 | expr-factor-trinomial | line 1 | factoring | yes | pass |
| pool-expr-factor-dos-1 | A square with a square cut out (story; equation Factor x² − 4) | expr-factor-dos | line 2 | factoring | yes | pass |
| pool-expr-factor-dos-2 | Factor x² − 81 | expr-factor-dos | line 1 | factoring | yes | pass |
| pool-expr-factor-dos-3 | Factor x² − 16 | expr-factor-dos | line 1 | factoring | yes | pass |
| pool-expr-factor-dos-4 | Two square fields (story; equation Factor 16x² − 16) | expr-factor-dos | line 2 | factoring | yes | pass |
| pool-expr-factor-dos-5 | Factor 25x² − 49 | expr-factor-dos | line 1 | factoring | yes | pass |
| pool-expr-factor-dos-6 | Factor 9x² − 36 | expr-factor-dos | line 1 | factoring | yes | pass |
| pool-expr-factor-dos-7 | A square plus a square (story; equation Factor x² + 4) | expr-factor-dos | line 2 | factoring | yes | pass |
| pool-expr-factor-dos-8 | Factor x² + 81 | expr-factor-dos | line 1 | factoring | yes | pass |
| pool-expr-factor-dos-9 | Factor 49 − x² | expr-factor-dos | line 1 | factoring | yes | pass |
| pool-expr-factor-completely-1 | Equal plots (story; equation Factor 5x² − 45) | expr-factor-completely | line 3 | factoring | yes | pass |
| pool-expr-factor-completely-2 | Factor 3x² − 3 | expr-factor-completely | line 2 | factoring | yes | pass |
| pool-expr-factor-completely-3 | Factor 5x² − 5 | expr-factor-completely | line 2 | factoring | yes | pass |
| pool-expr-factor-completely-4 | Stacked boxes (story; equation Factor 2x² + 16x + 30) | expr-factor-completely | line 3 | factoring | yes | pass |
| pool-expr-factor-completely-5 | Factor 4x² − 8x − 12 | expr-factor-completely | line 2 | factoring | yes | pass |
| pool-expr-factor-completely-6 | Factor 4x² + 8x − 12 | expr-factor-completely | line 2 | factoring | yes | pass |
| pool-expr-factor-completely-7 | A box from its volume (story; equation Factor x³ + 9x² + 20x) | expr-factor-completely | line 3 | factoring | yes | pass |
| pool-expr-factor-completely-8 | Factor x³ + 9x² + 18x | expr-factor-completely | line 2 | factoring | yes | pass |
| pool-expr-factor-completely-9 | Factor −3x² − 24x − 45 | expr-factor-completely | line 1 | factoring | yes | pass |
| pool-expr-factor-structure-1 | An area in x² (story; equation Factor x⁴ + 6x² + 5) | expr-factor-structure | line 2 | factoring | yes | pass |
| pool-expr-factor-structure-2 | Factor x⁴ + 9x² + 18 | expr-factor-structure | line 1 | factoring | yes | pass |
| pool-expr-factor-structure-3 | Factor x⁴ + 3x² + 2 | expr-factor-structure | line 1 | factoring | yes | pass |
| pool-expr-factor-structure-4 | Factor it all the way (story; equation Factor x⁴ − 9x² + 20) | expr-factor-structure | line 3 | factoring | yes | pass |
| pool-expr-factor-structure-5 | Factor x⁴ − 6x² + 8 | expr-factor-structure | line 2 | factoring | yes | pass |
| pool-expr-factor-structure-6 | Factor x⁴ − 15x² + 54 | expr-factor-structure | line 2 | factoring | yes | pass |
| pool-expr-factor-structure-7 | A repeated group (story; equation Factor (x + 2)² + 9(x + 2) + 18) | expr-factor-structure | line 2 | factoring | yes | pass |
| pool-expr-factor-structure-8 | Factor (x + 2)² + 6(x + 2) + 5 | expr-factor-structure | line 1 | factoring | yes | pass |
| pool-expr-factor-structure-9 | Factor (x + 4)² + 5(x + 4) + 6 | expr-factor-structure | line 1 | factoring | yes | pass |
| pool-expr-exp-rewrite-1 | Doubling (story; equation Simplify 2³ · 2) | expr-exp-rewrite | line 2 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-2 | Simplify 2² · 2 | expr-exp-rewrite | line 1 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-3 | Simplify 2³ · 2² | expr-exp-rewrite | line 1 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-4 | Rounds of doubling (story; equation Simplify (2⁴)²) | expr-exp-rewrite | line 2 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-5 | Simplify 2 · 2² · 2 | expr-exp-rewrite | line 1 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-6 | Simplify (2³)² | expr-exp-rewrite | line 1 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-7 | Undoing some doublings (story; equation Simplify 2⁴/2) | expr-exp-rewrite | line 2 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-8 | Simplify 2³/2² | expr-exp-rewrite | line 1 | arithmetic | yes | pass |
| pool-expr-exp-rewrite-9 | Simplify 2^5/2³ | expr-exp-rewrite | line 1 | arithmetic | yes | pass |
| pool-sys-substitution-1 | Adult and child tickets (story; equation Solve the system: a = 10 − c and 10a + 3c = 58) | sys-substitution | line 2 | distribute-partial | yes | pass |
| pool-sys-substitution-2 | Solve the system: y = 4x + 1 and 2x + 2y = 32 | sys-substitution | line 2 | distribute-partial | yes | pass |
| pool-sys-substitution-3 | Solve the system: y = 4x − 5 and 2x + 2y = 0 | sys-substitution | line 2 | distribute-partial | yes | pass |
| pool-sys-substitution-4 | Two numbers (story; equation Solve the system: y = x + 3 and x + y = 13) | sys-substitution | line 3 | move-term-sign | yes | pass |
| pool-sys-substitution-5 | Solve the system: x = y + 4 and 2x + 3y = 28 | sys-substitution | line 3 | move-term-sign | yes | pass |
| pool-sys-substitution-6 | Solve the system: x = 2y + 4 and x + y = 10 | sys-substitution | line 3 | move-term-sign | yes | pass |
| pool-sys-substitution-7 | Two phone plans (story; equation Solve the system: c = 30 + 4g and c = 14 + 6g) | sys-substitution | line 1 | substituted-same-equation | yes | pass |
| pool-sys-substitution-8 | Solve the system: x + y = 5 and 4x + 2y = 12 | sys-substitution | line 5 | move-term-sign | yes | pass |
| pool-sys-substitution-9 | Solve the system: y = 3x − 4 and 2x + y = 1 | sys-substitution | line 1 | substituted-same-equation | yes | pass |
| pool-sys-elimination-1 | Pens and pencils (story; equation Solve the system: 4p + q = 9 and 4p − q = 7) | sys-elimination | line 1 | other | yes | pass |
| pool-sys-elimination-2 | Solve the system: 4x + 4y = 8 and 2x − 4y = −2 | sys-elimination | line 1 | other | yes | pass |
| pool-sys-elimination-3 | Solve the system: 4x + 2y = 6 and 3x − 2y = 8 | sys-elimination | line 1 | other | yes | pass |
| pool-sys-elimination-4 | Apples and bananas (story; equation Solve the system: 2a + 2b = 18 and 2a + 3b = 21) | sys-elimination | line 3 | move-term-sign | yes | pass |
| pool-sys-elimination-5 | Solve the system: 2x + 4y = 28 and 2x + 6y = 38 | sys-elimination | line 4 | move-term-sign | yes | pass |
| pool-sys-elimination-6 | Solve the system: 3x + 3y = 6 and 3x − 6y = −3 | sys-elimination | line 1 | other | yes | pass |
| pool-sys-elimination-7 | Dimes and quarters (story; equation Solve the system: d + q = 10 and 10d + 25q = 130) | sys-elimination | line 1 | other | yes | pass |
| pool-sys-elimination-8 | Solve the system: 3x + 4y = 16 and 4y − 3x = −8 | sys-elimination | line 1 | elimination-alignment | yes | pass |
| pool-sys-elimination-9 | Solve the system: 2x + 3y = 16 and 3x − 2y = 11 | sys-elimination | line 3 | other | yes | pass |
| pool-sys-number-of-solutions-1 | Two runners (story; equation Solve the system: d = 5t + 1 and d = 5t + 7) | sys-number-of-solutions | line 3 | special-case-mixup | yes | pass |
| pool-sys-number-of-solutions-2 | Solve the system: y = 4x + 1 and y = 4x + 7 | sys-number-of-solutions | line 3 | special-case-mixup | yes | pass |
| pool-sys-number-of-solutions-3 | Solve the system: y = 4x + 5 and y = 4x + 10 | sys-number-of-solutions | line 3 | special-case-mixup | yes | pass |
| pool-sys-number-of-solutions-4 | Two plans (story; equation Solve the system: c = 3m + 20 and 3c − 9m = 60) | sys-number-of-solutions | line 4 | special-case-mixup | yes | pass |
| pool-sys-number-of-solutions-5 | Solve the system: y = 3x + 4 and 2y − 6x = 8 | sys-number-of-solutions | line 4 | special-case-mixup | yes | pass |
| pool-sys-number-of-solutions-6 | Solve the system: y = 2x + 2 and 3y − 6x = 6 | sys-number-of-solutions | line 4 | special-case-mixup | yes | pass |
| pool-sys-number-of-solutions-7 | Two savers (story; equation Solve the system: s = 2w + 35 and s = 3w + 30) | sys-number-of-solutions | line 3 | move-term-sign | yes | pass |
| pool-sys-number-of-solutions-8 | Solve the system: 2x + 2y = 9 and 6x + 6y = 32 | sys-number-of-solutions | line 3 | special-case-mixup | yes | pass |
| pool-sys-number-of-solutions-9 | Solve the system: 4x + 2y = 5 and 16x + 8y = 20 | sys-number-of-solutions | line 3 | special-case-mixup | yes | pass |
| pool-sys-create-1 | Sum and difference (story; equation Solve the system: x + y = 19 and x − y = 7) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-2 | Writing a ticket system (story; equation Solve the system: a + c = 11 and 6a + 3c = 57) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-3 | Sum and difference (story; equation Solve the system: x + y = 25 and x − y = 9) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-4 | A rectangle from its perimeter (story; equation Solve the system: l = w + 5 and 2l + 2w = 22) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-5 | A rectangle from its perimeter (story; equation Solve the system: l = w + 1 and 2l + 2w = 10) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-6 | Nickels and dimes (story; equation Solve the system: n + d = 10 and 5n + 10d = 70) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-7 | Two jobs (story; equation Solve the system: a + b = 8 and 12a + 10b = 92) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-8 | Two jobs (story; equation Solve the system: a + b = 8 and 11a + 13b = 96) | sys-create | line 2 | other | yes | pass |
| pool-sys-create-9 | Mixing two nut kinds (story; equation Solve the system: x + y = 8 and 5x + 9y = 60) | sys-create | line 2 | other | yes | pass |
| pool-sys-linquad-solve-1 | A parabola and a line (story; equation Solve x² = x + 20) | sys-linquad-solve | line 2 | move-term-sign | yes | pass |
| pool-sys-linquad-solve-2 | A parabola and a line (story; equation Solve x² = x + 12) | sys-linquad-solve | line 2 | move-term-sign | yes | pass |
| pool-sys-linquad-solve-3 | A ball and a ramp (story; equation Solve x² = 2x + 24) | sys-linquad-solve | line 4 | zero-product | yes | pass |
| pool-sys-linquad-solve-4 | A parabola and a sloped line (story; equation Solve x² = 8x − 15) | sys-linquad-solve | line 4 | zero-product | yes | pass |
| pool-sys-linquad-solve-5 | A line that touches (story; equation Solve x² = 12x − 36) | sys-linquad-solve | line 2 | move-term-sign | yes | pass |
| pool-sys-linquad-solve-6 | A parabola and a sloped line (story; equation Solve x² = 5x − 4) | sys-linquad-solve | line 4 | zero-product | yes | pass |
| pool-sys-linquad-solve-7 | A line below (story; equation Solve x² = −5) | sys-linquad-solve | line 2 | sign-slip | yes | pass |
| pool-sys-linquad-solve-8 | A shifted parabola (story; equation Solve x² + 2 = 4x + 7) | sys-linquad-solve | line 4 | lost-solution | yes | pass |
| pool-sys-linquad-solve-9 | A line below (story; equation Solve x² = −3) | sys-linquad-solve | line 2 | sign-slip | yes | pass |
| pool-func-evaluate-1 | A rule behind a table (story; equation Evaluate 2x + 5 for x = 3) | func-evaluate | line 2 | arithmetic | yes | pass |
| pool-func-evaluate-2 | Evaluate a function (story; equation Evaluate 4x + 7 for x = 4) | func-evaluate | line 1 | word-setup | yes | pass |
| pool-func-evaluate-3 | A rule behind a table (story; equation Evaluate 5x + 5 for x = 5) | func-evaluate | line 2 | arithmetic | yes | pass |
| pool-func-evaluate-4 | A negative input (story; equation Evaluate 3x + 4 for x = −6) | func-evaluate | line 2 | sign-slip | yes | pass |
| pool-func-evaluate-5 | Evaluate 6x + 7 for x = 2 | func-evaluate | line 2 | sign-slip | yes | pass |
| pool-func-evaluate-6 | Evaluate 2x − 7 for x = 6 | func-evaluate | line 2 | sign-slip | yes | pass |
| pool-func-evaluate-7 | A squared input (story; equation Evaluate x² − 3x + 4 for x = −4) | func-evaluate | line 2 | negative-square | yes | pass |
| pool-func-evaluate-8 | Evaluate 3x² + 5x for x = −3 | func-evaluate | line 2 | negative-square | yes | pass |
| pool-func-evaluate-9 | Evaluate 2x² + 6x for x = −1 | func-evaluate | line 2 | negative-square | yes | pass |
| pool-func-avg-rate-10 | Values of a function (story; equation Simplify (43 − 1)/(9 − 3) [uses 1 − 43; 3 − 9]) | func-avg-rate | line 2 | word-setup | yes | pass |
| pool-func-avg-rate-11 | A hike (story; equation Simplify (5 − 1)/(4 − 2) [uses 1 − 5; 2 − 4]) | func-avg-rate | line 1 | word-setup | yes | pass |
| pool-func-avg-rate-12 | A morning warming up (story; equation Simplify (79 − 54)/(12 − 7) [uses 54 − 79; 7 − 12]) | func-avg-rate | line 2 | word-setup | yes | pass |
| pool-func-avg-rate-1 | Average rate of change (story; equation Simplify (12 − 2)/(5 − 0)) | func-avg-rate | line 2 | sign-slip | yes | pass |
| pool-func-avg-rate-2 | Simplify (27 − 9)/(5 − 2) | func-avg-rate | line 1 | sign-slip | yes | pass |
| pool-func-avg-rate-3 | Simplify (11 − 2)/(6 − 3) | func-avg-rate | line 1 | sign-slip | yes | pass |
| pool-func-avg-rate-13 | From the rule (story; equation Simplify ((5² + 3) − (3² + 3))/(5 − 3)) | func-avg-rate | line 2 | word-setup | yes | pass |
| pool-func-avg-rate-14 | Values going down (story; equation Simplify (5 − 29)/(7 − 3) [uses 29 − 5; 3 − 7]) | func-avg-rate | line 2 | sign-slip | yes | pass |
| pool-func-avg-rate-15 | A phone battery (story; equation Simplify (29 − 65)/(5 − 2) [uses 65 − 29; 2 − 5]) | func-avg-rate | line 2 | sign-slip | yes | pass |
| pool-func-avg-rate-4 | A falling average rate (story; equation Simplify (10 − 30)/(5 − 1)) | func-avg-rate | line 2 | sign-slip | yes | pass |
| pool-func-avg-rate-5 | Simplify (22 − 34)/(4 − 1) | func-avg-rate | line 1 | sign-slip | yes | pass |
| pool-func-avg-rate-6 | Simplify (14 − 29)/(5 − 2) | func-avg-rate | line 1 | sign-slip | yes | pass |
| pool-func-avg-rate-7 | A rate that is a fraction (story; equation Simplify (6 − 3)/(6 − 2)) | func-avg-rate | line 2 | slope-flipped | yes | pass |
| pool-func-avg-rate-8 | A rate that is a fraction (story; equation Simplify (10 − 8)/(3 − 0)) | func-avg-rate | line 2 | slope-flipped | yes | pass |
| pool-func-avg-rate-16 | A rule that multiplies (story; equation Simplify (3(3)² − 3(3)⁰)/(2 − 0)) | func-avg-rate | line 2 | word-setup | yes | pass |
| pool-func-avg-rate-17 | A ball in the air (story; equation Simplify ((−16(2)² + 80(2)) − (−16(1)² + 80(1)))/(2 − 1)) | func-avg-rate | line 1 | word-setup | yes | pass |
| pool-func-avg-rate-9 | Average speed (story; equation Simplify (59 − 19)/(5 − 1)) | func-avg-rate | line 2 | arithmetic | yes | pass |
| pool-func-piecewise-1 | A function in two pieces (story; equation Evaluate 5x − 2 for x = 9) | func-piecewise | line 1 | word-setup | yes | pass |
| pool-func-piecewise-2 | A function in two pieces (story; equation Evaluate 5x − 1 for x = 7) | func-piecewise | line 1 | word-setup | yes | pass |
| pool-func-piecewise-3 | The lower piece (story; equation Evaluate x + 8 for x = 2) | func-piecewise | line 1 | word-setup | yes | pass |
| pool-func-piecewise-4 | Right at the boundary (story; equation Evaluate 4x − 6 for x = 6) | func-piecewise | line 1 | word-setup | yes | pass |
| pool-func-piecewise-5 | Evaluate 5x − 4 for x = 5 | func-piecewise | line 2 | sign-slip | yes | pass |
| pool-func-piecewise-6 | Evaluate 3x − 2 for x = 2 | func-piecewise | line 2 | sign-slip | yes | pass |
| pool-func-piecewise-10 | Parking by the hour (story; equation Simplify 5 + 3(7 − 1)) | func-piecewise | line 2 | arithmetic | yes | pass |
| pool-func-piecewise-11 | Mailing a box (story; equation Simplify 4 + 3(6 − 1)) | func-piecewise | line 2 | arithmetic | yes | pass |
| pool-func-piecewise-7 | A parking fee (story; equation Simplify 2 + 2(7 − 1)) | func-piecewise | line 2 | arithmetic | yes | pass |
| pool-func-piecewise-8 | A parking fee (story; equation Simplify 5 + 2(5 − 1)) | func-piecewise | line 2 | arithmetic | yes | pass |
| pool-func-piecewise-9 | Shipping by weight (story; equation Simplify 4 + 3(4 − 1)) | func-piecewise | line 2 | arithmetic | yes | pass |
| pool-linf-slope-points-10 | A line through two points (story; equation Simplify (16 − 1)/(5 − 2) [uses 1 − 16; 2 − 5]) | linf-slope-points | line 1 | slope-flipped | yes | pass |
| pool-linf-slope-points-11 | A plant that grows (story; equation Simplify (34 − 19)/(6 − 3) [uses 19 − 34; 3 − 6]) | linf-slope-points | line 1 | word-setup | yes | pass |
| pool-linf-slope-points-12 | A table of values (story; equation Simplify (16 − 9)/(6 − 5) [uses 16 − 9; 6 − 5; 23 − 9; 7 − 5; 9 − 16; 5 − 6; 23 − 16; 7 − 6; 9 − 23; 5 − 7; 16 − 23; 6 − 7]) | linf-slope-points | line 1 | word-setup | yes | pass |
| pool-linf-slope-points-1 | Rate from a table (story; equation Simplify (16 − 4)/(6 − 3)) | linf-slope-points | line 2 | arithmetic | yes | pass |
| pool-linf-slope-points-2 | Slope from two points (story; equation Simplify (14 − 2)/(5 − 2)) | linf-slope-points | line 2 | sign-slip | yes | pass |
| pool-linf-slope-points-3 | Rate from a table (story; equation Simplify (27 − 9)/(6 − 3)) | linf-slope-points | line 2 | arithmetic | yes | pass |
| pool-linf-slope-points-13 | A line with a negative x (story; equation Simplify (−2 − 4)/(0 − (−3)) [uses 4 − (−2); −3 − 0]) | linf-slope-points | line 1 | word-setup | yes | pass |
| pool-linf-slope-points-14 | A table that skips (story; equation Simplify (21 − 9)/(6 − 3) [uses 21 − 9; 6 − 3; 33 − 9; 9 − 3; 9 − 21; 3 − 6; 33 − 21; 9 − 6; 9 − 33; 3 − 9; 21 − 33; 6 − 9]) | linf-slope-points | line 2 | word-setup | yes | pass |
| pool-linf-slope-points-15 | Paying for data (story; equation Simplify (49 − 33)/(5 − 3) [uses 33 − 49; 3 − 5]) | linf-slope-points | line 1 | word-setup | yes | pass |
| pool-linf-slope-points-4 | A falling line (story; equation Simplify (13 − 14)/(3 − 2)) | linf-slope-points | line 2 | sign-slip | yes | pass |
| pool-linf-slope-points-5 | Simplify (18 − 3)/(3 − 0) | linf-slope-points | line 2 | sign-slip | yes | pass |
| pool-linf-slope-points-6 | Simplify (15 − 0)/(5 − 2) | linf-slope-points | line 2 | sign-slip | yes | pass |
| pool-linf-slope-points-16 | A slope that is a fraction (story; equation Simplify (−11 − (−4))/(5 − (−3)) [uses −4 − (−11); −3 − 5]) | linf-slope-points | line 1 | slope-flipped | yes | pass |
| pool-linf-slope-points-17 | A table with uneven steps (story; equation Simplify (13 − 5)/(2 − 0) [uses 13 − 5; 2 − 0; 33 − 5; 7 − 0; 5 − 13; 0 − 2; 33 − 13; 7 − 2; 5 − 33; 0 − 7; 13 − 33; 2 − 7]) | linf-slope-points | line 2 | word-setup | yes | pass |
| pool-linf-slope-points-18 | A point still missing (story; equation Simplify 6 + 3(4 − 2)) | linf-slope-points | line 1 | word-setup | yes | pass |
| pool-linf-slope-points-7 | A slope that is a fraction (story; equation Simplify (0 − (−5))/(1 − (−3))) | linf-slope-points | line 2 | arithmetic | yes | pass |
| pool-linf-slope-points-8 | A slope that is a fraction (story; equation Simplify (0 − (−3))/(3 − (−1))) | linf-slope-points | line 2 | arithmetic | yes | pass |
| pool-linf-slope-points-9 | Cost per mile (story; equation Simplify (17 − 11)/(9 − 5)) | linf-slope-points | line 2 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-10 | Graph x = −7. | linf-horizontal-vertical | line 1 | coordinates-swapped | yes | pass |
| pool-linf-horizontal-vertical-11 | Graph y = −5. | linf-horizontal-vertical | line 1 | coordinates-swapped | yes | pass |
| pool-linf-horizontal-vertical-12 | What kind of line (story; equation What is true about it? (A) it is vertical, and its slope is undefined (B) it is horizontal, and its slope is undefined (C) it is horizontal, and its slope is zero (D) it is vertical, and its slope is zero [es] ¿Qué es cierto sobre ella? (A) es vertical, y su pendiente no está definida (B) es horizontal, y su pendiente no está definida (C) es horizontal, y su pendiente es igual a cero (D) es vertical, y su pendiente es igual a cero [key A] [skill linf-horizontal-vertical] [tag D word-setup]) | linf-horizontal-vertical | line 1 | other | yes | pass |
| pool-linf-horizontal-vertical-1 | A flat line (story; equation Simplify (−3 − (−3))/(5 − 0)) | linf-horizontal-vertical | line 2 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-2 | Simplify (−4 − (−4))/(1 − 0) | linf-horizontal-vertical | line 1 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-3 | Simplify (−6 − (−6))/(8 − 4) | linf-horizontal-vertical | line 1 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-13 | A slope of zero (story; equation Solve k + 4 = 8) | linf-horizontal-vertical | line 1 | word-setup | yes | pass |
| pool-linf-horizontal-vertical-14 | A slope that is undefined (story; equation Solve k − 7 = −5) | linf-horizontal-vertical | line 1 | word-setup | yes | pass |
| pool-linf-horizontal-vertical-15 | Which equation is the line (story; equation What is its equation? (A) y = 5 (B) x = 2 (C) y = 2 (D) x = 5 [es] ¿Cuál es su ecuación? (A) y = 5 (B) x = 2 (C) y = 2 (D) x = 5 [key C] [skill linf-horizontal-vertical] [tag B coordinates-swapped]) | linf-horizontal-vertical | line 1 | coordinates-swapped | yes | pass |
| pool-linf-horizontal-vertical-4 | A horizontal line (story; equation Simplify (5 − 5)/(4 − (−2))) | linf-horizontal-vertical | line 2 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-5 | Simplify (−4 − (−4))/(3 − (−5)) | linf-horizontal-vertical | line 1 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-6 | Simplify (−2 − (−2))/(3 − (−4)) | linf-horizontal-vertical | line 1 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-16 | Graph x − 1 = 0. | linf-horizontal-vertical | line 2 | coordinates-swapped | yes | pass |
| pool-linf-horizontal-vertical-17 | Two lines that cross (story; equation Solve 2k + 3 = 7) | linf-horizontal-vertical | line 1 | word-setup | yes | pass |
| pool-linf-horizontal-vertical-18 | No slope at all (story; equation Which line has an undefined slope? (A) x = 5y (B) x = 5 (C) y = 5 (D) y = 5x [es] ¿Qué recta tiene una pendiente que no está definida? (A) x = 5y (B) x = 5 (C) y = 5 (D) y = 5x [key B] [skill linf-horizontal-vertical] [tag C word-setup]) | linf-horizontal-vertical | line 1 | other | yes | pass |
| pool-linf-horizontal-vertical-7 | A steady reading (story; equation Simplify (35 − 35)/(5 − 2)) | linf-horizontal-vertical | line 2 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-8 | Simplify (75 − 75)/(8 − 3) | linf-horizontal-vertical | line 1 | arithmetic | yes | pass |
| pool-linf-horizontal-vertical-9 | Simplify (50 − 50)/(8 − 2) | linf-horizontal-vertical | line 1 | arithmetic | yes | pass |
| pool-linf-point-on-line-10 | A point on the line (story; equation Evaluate 5x + 8 for x = 5) | linf-point-on-line | line 2 | sign-slip | yes | pass |
| pool-linf-point-on-line-11 | Which point is on the line (story; equation Which point is on the path? (A) (3, 22) (B) (3, 2) (C) (2, 3) (D) (5, 20) [es] ¿Qué punto está en el camino? (A) (3, 22) (B) (3, 2) (C) (2, 3) (D) (5, 20) [key C] [skill linf-point-on-line] [tag A sign-slip] [tag B coordinates-swapped]) | linf-point-on-line | line 1 | coordinates-swapped | yes | pass |
| pool-linf-point-on-line-12 | Is the point on the line (story; equation Is it on the line? (A) no, because the rule gives 3 at x = 3 (B) no, because the rule gives 15 at x = 3 (C) no, because the rule gives −3 at x = 1 (D) yes, because the rule gives 1 at x = 3 [es] ¿Está en la recta? (A) no, porque la regla da 3 en x = 3 (B) no, porque la regla da 15 en x = 3 (C) no, porque la regla da −3 en x = 1 (D) sí, porque la regla da 1 en x = 3 [key A] [skill linf-point-on-line] [tag C coordinates-swapped]) | linf-point-on-line | line 1 | coordinates-swapped | yes | pass |
| pool-linf-point-on-line-1 | Is the point on the line (story; equation Evaluate 3x − 1 for x = 1) | linf-point-on-line | line 2 | sign-slip | yes | pass |
| pool-linf-point-on-line-2 | Evaluate 5x − 5 for x = 1 | linf-point-on-line | line 2 | sign-slip | yes | pass |
| pool-linf-point-on-line-3 | Evaluate 3x + 6 for x = 6 | linf-point-on-line | line 2 | sign-slip | yes | pass |
| pool-linf-point-on-line-13 | The x of a point (story; equation Solve 4x + 2 = 14) | linf-point-on-line | line 1 | word-setup | yes | pass |
| pool-linf-point-on-line-14 | A point on ax + by = c (story; equation Solve 3(3) + 6y = 57) | linf-point-on-line | line 1 | word-setup | yes | pass |
| pool-linf-point-on-line-15 | On the edge (story; equation Is it a solution? (A) yes, because 6 ≥ 4 is true (B) no, because 4 ≥ 10 is not true (C) no, because 6 ≥ 6 is not true (D) yes, because 6 ≥ 6 is true [es] ¿Es una solución? (A) sí, porque 6 ≥ 4 es cierto (B) no, porque 4 ≥ 10 no es cierto (C) no, porque 6 ≥ 6 no es cierto (D) sí, porque 6 ≥ 6 es cierto [key D] [skill linf-point-on-line] [tag B coordinates-swapped] [tag C word-setup]) | linf-point-on-line | line 1 | coordinates-swapped | yes | pass |
| pool-linf-point-on-line-4 | A point with a negative x (story; equation Evaluate 4x + 2 for x = −2) | linf-point-on-line | line 2 | sign-slip | yes | pass |
| pool-linf-point-on-line-5 | Evaluate 3x + 1 for x = −2 | linf-point-on-line | line 2 | sign-slip | yes | pass |
| pool-linf-point-on-line-6 | Evaluate 4x + 9 for x = −5 | linf-point-on-line | line 2 | sign-slip | yes | pass |
| pool-linf-point-on-line-16 | The number that fits (story; equation Solve 5k − 3 = −13) | linf-point-on-line | line 1 | word-setup | yes | pass |
| pool-linf-point-on-line-17 | A point left of the y-axis (story; equation Solve 2(−2) + 5y = 21) | linf-point-on-line | line 1 | word-setup | yes | pass |
| pool-linf-point-on-line-18 | Does it solve both (story; equation Is it the solution? (A) yes, because it makes both equations true (B) no, because neither equation is true for it (C) no, because only x + y = 6 is true for it (D) no, because only 2x − y = 7 is true for it [es] ¿Es la solución? (A) sí, porque hace ciertas las dos ecuaciones (B) no, porque ninguna de las ecuaciones es cierta (C) no, porque solo x + y = 6 es cierta (D) no, porque solo 2x − y = 7 es cierta [key C] [skill linf-point-on-line] [tag A word-setup]) | linf-point-on-line | line 1 | other | yes | pass |
| pool-linf-point-on-line-7 | Checking a point in standard form (story; equation Simplify 4(3) + 2(5)) | linf-point-on-line | line 2 | arithmetic | yes | pass |
| pool-linf-point-on-line-8 | Simplify 4(3) + 2(1) | linf-point-on-line | line 1 | sign-slip | yes | pass |
| pool-linf-point-on-line-9 | Simplify 4(2) + 2(1) | linf-point-on-line | line 1 | arithmetic | yes | pass |
| pool-linf-graph-intercepts-1 | The x-intercept (story; equation Solve 3x + 5(0) = 6) | linf-graph-intercepts | line 3 | inverse-operation | yes | pass |
| pool-linf-graph-intercepts-2 | The x-intercept (story; equation Solve 5x + 5(0) = 20) | linf-graph-intercepts | line 3 | inverse-operation | yes | pass |
| pool-linf-graph-intercepts-3 | The y-intercept (story; equation Solve 4(0) + 4y = 4) | linf-graph-intercepts | line 3 | inverse-operation | yes | pass |
| pool-linf-graph-intercepts-4 | An intercept with a minus (story; equation Solve 3x − 3(0) = 3) | linf-graph-intercepts | line 2 | other | yes | pass |
| pool-linf-graph-intercepts-5 | An intercept with a minus (story; equation Solve 5x − 4(0) = 20) | linf-graph-intercepts | line 2 | other | yes | pass |
| pool-linf-graph-intercepts-6 | A negative y-intercept (story; equation Solve 2(0) + 5y = −10) | linf-graph-intercepts | line 3 | sign-slip | yes | pass |
| pool-linf-graph-intercepts-7 | Where a line crosses the x-axis (story; equation Solve 0 = 5x − 15) | linf-graph-intercepts | line 2 | move-term-sign | yes | pass |
| pool-linf-graph-intercepts-8 | Where a line crosses the x-axis (story; equation Solve 0 = 5x − 10) | linf-graph-intercepts | line 2 | move-term-sign | yes | pass |
| pool-linf-graph-intercepts-9 | Where a line crosses the x-axis (story; equation Solve 0 = 4x − 4) | linf-graph-intercepts | line 2 | move-term-sign | yes | pass |
| pool-linf-write-equation-1 | Find the y-intercept (story; equation Solve 15 = 4(3) + b) | linf-write-equation | line 3 | move-term-sign | yes | pass |
| pool-linf-write-equation-2 | Solve 11 = 4(3) + b | linf-write-equation | line 2 | move-term-sign | yes | pass |
| pool-linf-write-equation-3 | Solve −1 = 4(1) + b | linf-write-equation | line 2 | move-term-sign | yes | pass |
| pool-linf-write-equation-4 | A falling line through a point (story; equation Solve −5 = −4(4) + b) | linf-write-equation | line 2 | move-term-sign | yes | pass |
| pool-linf-write-equation-5 | A falling line through a point (story; equation Solve 3 = −5 + b) | linf-write-equation | line 2 | move-term-sign | yes | pass |
| pool-linf-write-equation-6 | From point-slope form (story; equation Simplify 5(x − 1) + 4) | linf-write-equation | line 2 | distribute-partial | yes | pass |
| pool-linf-write-equation-7 | A line through two points (story; equation Solve the system: 3 = m + b and 8 = 2m + b) | linf-write-equation | line 4 | move-term-sign | yes | pass |
| pool-linf-write-equation-8 | A line through two points (story; equation Solve the system: 7 = 2m + b and 10 = 5m + b) | linf-write-equation | line 4 | move-term-sign | yes | pass |
| pool-linf-write-equation-9 | A cost line (story; equation Solve 19 = 2(2) + b) | linf-write-equation | line 3 | move-term-sign | yes | pass |
| pool-linf-model-1 | A phone plan model (story; equation Evaluate 10 + 7g for g = 9) | linf-model | line 1 | word-setup | yes | pass |
| pool-linf-model-2 | A phone plan model (story; equation Evaluate 30 + 7g for g = 4) | linf-model | line 1 | word-setup | yes | pass |
| pool-linf-model-3 | Savings model (story; equation Evaluate 75 + 13w for w = 12) | linf-model | line 1 | word-setup | yes | pass |
| pool-linf-model-4 | Hours from a bill (story; equation Solve 80 + 18h = 188) | linf-model | line 1 | rate-start-swap | yes | pass |
| pool-linf-model-5 | Hours from a bill (story; equation Solve 80 + 17h = 148) | linf-model | line 1 | rate-start-swap | yes | pass |
| pool-linf-model-6 | Miles from a fare (story; equation Solve 3 + 4d = 55) | linf-model | line 1 | add-vs-multiply | yes | pass |
| pool-linf-model-7 | Water draining (story; equation Evaluate 100 − 11t for t = 5) | linf-model | line 1 | word-setup | yes | pass |
| pool-linf-model-8 | Water draining (story; equation Evaluate 100 − 5t for t = 4) | linf-model | line 1 | word-setup | yes | pass |
| pool-linf-model-9 | Cooling at night (story; equation Evaluate 59 − 5h for h = 3) | linf-model | line 2 | arithmetic | yes | pass |
| pool-exp-interpret-params-10 | The amount at the start (story; equation Evaluate 8700(1.08)^t for t = 0) | exp-interpret-params | line 1 | word-setup | yes | pass |
| pool-exp-interpret-params-11 | What the factor means (story; equation What does 1.07 tell you? (A) the number grows by 1.07 each month (B) the number grows by 107% each month (C) the number at the start is 1.07 (D) the number grows by 7% each month [es] ¿Qué te dice 1.07? (A) el número crece 1.07 cada mes (B) el número crece un 107% cada mes (C) el número al principio es 1.07 (D) el número crece un 7% cada mes [key D] [skill exp-interpret-params] [tag B growth-factor-rate] [tag C rate-start-swap]) | exp-interpret-params | line 1 | growth-factor-rate | yes | pass |
| pool-exp-interpret-params-12 | How fast it grows (story; equation Simplify 1.31 − 1) | exp-interpret-params | line 1 | word-setup | yes | pass |
| pool-exp-interpret-params-1 | A growth rate (story; equation Simplify (1.15 − 1) · 100) | exp-interpret-params | line 2 | arithmetic | yes | pass |
| pool-exp-interpret-params-2 | Simplify (1.11 − 1) · 100 | exp-interpret-params | line 1 | arithmetic | yes | pass |
| pool-exp-interpret-params-3 | Simplify (1.04 − 1) · 100 | exp-interpret-params | line 1 | arithmetic | yes | pass |
| pool-exp-interpret-params-13 | How fast it drops (story; equation Simplify 1 − 0.83) | exp-interpret-params | line 1 | word-setup | yes | pass |
| pool-exp-interpret-params-14 | A factor less than 1 (story; equation What does 0.85 tell you? (A) its value drops by $0.85 each year (B) its value grows by 85% each year (C) its value drops by 85% each year (D) its value drops by 15% each year [es] ¿Qué te dice 0.85? (A) su valor baja $0.85 cada año (B) su valor sube un 85% cada año (C) su valor baja un 85% cada año (D) su valor baja un 15% cada año [key D] [skill exp-interpret-params] [tag C growth-factor-rate]) | exp-interpret-params | line 1 | growth-factor-rate | yes | pass |
| pool-exp-interpret-params-15 | The factor b (story; equation Simplify 1 + 0.19) | exp-interpret-params | line 1 | word-setup | yes | pass |
| pool-exp-interpret-params-4 | A decay rate (story; equation Simplify (1 − 0.96) · 100) | exp-interpret-params | line 2 | growth-factor-rate | yes | pass |
| pool-exp-interpret-params-5 | Simplify (1 − 0.6) · 100 | exp-interpret-params | line 1 | arithmetic | yes | pass |
| pool-exp-interpret-params-6 | Simplify (1 − 0.85) · 100 | exp-interpret-params | line 1 | arithmetic | yes | pass |
| pool-exp-interpret-params-16 | The factor for a drop (story; equation Simplify 1 − 0.44) | exp-interpret-params | line 1 | word-setup | yes | pass |
| pool-exp-interpret-params-17 | Which model fits (story; equation Which model gives its members after t years? (A) y = 1.08(300)^t (B) y = 300(0.92)^t (C) y = 300(1.08)^t (D) y = 300(0.08)^t [es] ¿Qué modelo da sus miembros después de t años? (A) y = 1.08(300)^t (B) y = 300(0.92)^t (C) y = 300(1.08)^t (D) y = 300(0.08)^t [key C] [skill exp-interpret-params] [tag A rate-start-swap] [tag D growth-factor-rate]) | exp-interpret-params | line 1 | growth-factor-rate | yes | pass |
| pool-exp-interpret-params-18 | The first year (story; equation Simplify 650(1 − 0.92) [uses 650 · 0.92; 650 − 598]) | exp-interpret-params | line 2 | growth-factor-rate | yes | pass |
| pool-exp-interpret-params-7 | The starting amount (story; equation Simplify 600(1.1)^0) | exp-interpret-params | line 2 | arithmetic | yes | pass |
| pool-exp-interpret-params-8 | Simplify 1 − 35/100 | exp-interpret-params | line 1 | arithmetic | yes | pass |
| pool-exp-interpret-params-9 | Simplify 1 + 22/100 | exp-interpret-params | line 1 | arithmetic | yes | pass |
| pool-exp-evaluate-1 | Savings after some years (story; equation Evaluate 250(1.1)^t for t = 2) | exp-evaluate | line 2 | arithmetic | yes | pass |
| pool-exp-evaluate-10 | Evaluate 160(1.5)^x for x = 2 | exp-evaluate | line 2 | order-of-operations | yes | pass |
| pool-exp-evaluate-11 | Views on a video (story; equation Evaluate 510(4)^d for d = 2) | exp-evaluate | line 2 | order-of-operations | yes | pass |
| pool-exp-evaluate-2 | Simplify 900(0.9)² | exp-evaluate | line 1 | order-of-operations | yes | pass |
| pool-exp-evaluate-3 | Simplify 250(1.1)² | exp-evaluate | line 1 | order-of-operations | yes | pass |
| pool-exp-evaluate-4 | A phone loses value (story; equation Evaluate 900(0.9)^t for t = 2) | exp-evaluate | line 2 | order-of-operations | yes | pass |
| pool-exp-evaluate-5 | Evaluate 20(3)^x for x = 3 | exp-evaluate | line 2 | arithmetic | yes | pass |
| pool-exp-evaluate-6 | Evaluate 640(0.5)^x for x = 3 | exp-evaluate | line 2 | arithmetic | yes | pass |
| pool-exp-evaluate-12 | f(x) = 270(3)^x. Find f(3). | exp-evaluate | line 2 | order-of-operations | yes | pass |
| pool-exp-evaluate-7 | Cells that multiply (story; equation Evaluate 100(2)^h for h = 5) | exp-evaluate | line 2 | arithmetic | yes | pass |
| pool-exp-evaluate-8 | Evaluate 640(0.5)^t for t = 3 | exp-evaluate | line 2 | order-of-operations | yes | pass |
| pool-exp-evaluate-9 | Evaluate 300(1.2)^t for t = 3 | exp-evaluate | line 2 | order-of-operations | yes | pass |
| pool-exp-evaluate-13 | Evaluate 450(1.04)^t for t = 3. Round to the nearest hundredth. | exp-evaluate | line 2 | rounding-precision | yes | pass |
| pool-exp-write-context-1 | Write the exponential equation (story; equation Solve 35(3)^d = 2835) | exp-write-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-write-context-2 | Write the exponential equation (story; equation Solve 3(4)^m = 192) | exp-write-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-write-context-3 | Tripling (story; equation Solve 2(3)^d = 54) | exp-write-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-write-context-4 | Percent growth (story; equation Solve 3200(1.5)^t = 7200) | exp-write-context | line 1 | growth-factor-rate | yes | pass |
| pool-exp-write-context-5 | Percent growth (story; equation Solve 1600(1.5)^t = 3600) | exp-write-context | line 1 | growth-factor-rate | yes | pass |
| pool-exp-write-context-6 | Start and factor (story; equation Solve 18(4)^m = 1152) | exp-write-context | line 1 | rate-start-swap | yes | pass |
| pool-exp-write-context-7 | Decay (story; equation Solve 7000(0.5)^h = 437.5) | exp-write-context | line 1 | word-setup | yes | pass |
| pool-exp-write-context-8 | Decay (story; equation Solve 5000(0.5)^h = 312.5) | exp-write-context | line 1 | word-setup | yes | pass |
| pool-exp-write-context-9 | Halving (story; equation Solve 80(0.5)^h = 5) | exp-write-context | line 1 | word-setup | yes | pass |
| pool-exp-solve-table-graph-1 | When does it reach the goal (story; equation Solve 20(3)^d = 1620) | exp-solve-table-graph | line 2 | other | yes | pass |
| pool-exp-solve-table-graph-2 | When does it reach the goal (story; equation Solve 27(4)^m = 1728) | exp-solve-table-graph | line 2 | other | yes | pass |
| pool-exp-solve-table-graph-3 | A doubling goal (story; equation Solve 25(2)^w = 400) | exp-solve-table-graph | line 2 | other | yes | pass |
| pool-exp-solve-table-graph-4 | Reaching a target (story; equation Solve 2800(1.5)^t = 6300) | exp-solve-table-graph | line 1 | growth-factor-rate | yes | pass |
| pool-exp-solve-table-graph-5 | A tripling goal (story; equation Solve 6(3)^m = 54) | exp-solve-table-graph | line 1 | word-setup | yes | pass |
| pool-exp-solve-table-graph-6 | A tripling goal (story; equation Solve 8(3)^m = 648) | exp-solve-table-graph | line 1 | word-setup | yes | pass |
| pool-exp-solve-table-graph-7 | Down to a level (story; equation Solve 7200(0.9)^t = 5832) | exp-solve-table-graph | line 2 | other | yes | pass |
| pool-exp-solve-table-graph-8 | A half-life (story; equation Solve 40(0.5)^h = 5) | exp-solve-table-graph | line 2 | other | yes | pass |
| pool-exp-solve-table-graph-9 | Down to a level (story; equation Solve 4000(0.5)^h = 250) | exp-solve-table-graph | line 2 | other | yes | pass |
| pool-seq-identify-type-10 | Is the sequence 6, 12, 24, 48, … arithmetic or geometric? | seq-identify-type | line 1 | add-vs-multiply | yes | pass |
| pool-seq-identify-type-11 | Seats in a theater (story; equation Is the sequence 14, 21, 28, 35, … arithmetic or geometric?) | seq-identify-type | line 1 | add-vs-multiply | yes | pass |
| pool-seq-identify-type-12 | What comes next (story; equation Simplify 53 + 12 [uses 29 − 17; 41 − 29; 53 − 41]) | seq-identify-type | line 1 | word-setup | yes | pass |
| pool-seq-identify-type-1 | An arithmetic sequence (story; equation Simplify 4 − 1) | seq-identify-type | line 2 | sign-slip | yes | pass |
| pool-seq-identify-type-2 | Simplify 14 − 5 | seq-identify-type | line 1 | sign-slip | yes | pass |
| pool-seq-identify-type-3 | Simplify 16 − 9 | seq-identify-type | line 1 | sign-slip | yes | pass |
| pool-seq-identify-type-13 | Difference or ratio (story; equation Simplify 35/7) | seq-identify-type | line 1 | word-setup | yes | pass |
| pool-seq-identify-type-14 | Is the sequence 32, 16, 8, 4, … arithmetic or geometric? | seq-identify-type | line 1 | add-vs-multiply | yes | pass |
| pool-seq-identify-type-15 | A term by its name (story; equation Simplify 375 · 5 [uses 15/3; 75/15; 375/75]) | seq-identify-type | line 1 | word-setup | yes | pass |
| pool-seq-identify-type-4 | A geometric sequence (story; equation Simplify 8/2) | seq-identify-type | line 2 | arithmetic | yes | pass |
| pool-seq-identify-type-5 | Simplify 30/6 | seq-identify-type | line 1 | arithmetic | yes | pass |
| pool-seq-identify-type-6 | Simplify 15/3 | seq-identify-type | line 1 | arithmetic | yes | pass |
| pool-seq-identify-type-16 | Is the sequence 7, 10, 14, 19, … arithmetic, geometric, or neither? | seq-identify-type | line 1 | add-vs-multiply | yes | pass |
| pool-seq-identify-type-17 | Two terms past the list (story; equation Simplify 24 + 4 + 4 [uses 16 − 12; 20 − 16; 24 − 20; 24 + 4]) | seq-identify-type | line 2 | word-setup | yes | pass |
| pool-seq-identify-type-18 | A burning candle (story; equation Simplify 30 − 3 − 3 [uses 36 − 39; 33 − 36; 30 − 33; 39 − 36; 36 − 33; 33 − 30; 30 − 3]) | seq-identify-type | line 2 | word-setup | yes | pass |
| pool-seq-identify-type-7 | A sequence going down (story; equation Simplify 21 − 27) | seq-identify-type | line 2 | sign-slip | yes | pass |
| pool-seq-identify-type-8 | Simplify 40/80 | seq-identify-type | line 1 | arithmetic | yes | pass |
| pool-seq-identify-type-9 | Simplify 20/80 | seq-identify-type | line 1 | arithmetic | yes | pass |
| pool-seq-arith-term-1 | A term of a sequence (story; equation Simplify 9 + (8 − 1)(4)) | seq-arith-term | line 2 | arithmetic | yes | pass |
| pool-seq-arith-term-2 | Evaluate 2 + (n − 1)(2) for n = 8 | seq-arith-term | line 2 | arithmetic | yes | pass |
| pool-seq-arith-term-3 | Evaluate 6 + (n − 1)(2) for n = 12 | seq-arith-term | line 2 | arithmetic | yes | pass |
| pool-seq-arith-term-4 | A term going down (story; equation Simplify 67 + (9 − 1)(−3)) | seq-arith-term | line 3 | sign-slip | yes | pass |
| pool-seq-arith-term-5 | Evaluate 46 + (n − 1)(−6) for n = 9 | seq-arith-term | line 3 | sign-slip | yes | pass |
| pool-seq-arith-term-6 | Evaluate 80 + (n − 1)(−5) for n = 6 | seq-arith-term | line 3 | sign-slip | yes | pass |
| pool-seq-arith-term-7 | Far along the list (story; equation Simplify 8 + (12 − 1)(6)) | seq-arith-term | line 2 | arithmetic | yes | pass |
| pool-seq-arith-term-8 | Evaluate 7n + 8 for n = 19 | seq-arith-term | line 2 | sign-slip | yes | pass |
| pool-seq-arith-term-9 | Evaluate 2n − 3 for n = 18 | seq-arith-term | line 2 | sign-slip | yes | pass |
| pool-seq-arith-write-1 | A formula for the nth term (story; equation Simplify 7 + (n − 1)(8)) | seq-arith-write | line 1 | word-setup | yes | pass |
| pool-seq-arith-write-2 | A formula for the nth term (story; equation Simplify 7 + (n − 1)(6)) | seq-arith-write | line 1 | word-setup | yes | pass |
| pool-seq-arith-write-3 | Savings by week (story; equation Simplify 25 + (n − 1)(4)) | seq-arith-write | line 1 | word-setup | yes | pass |
| pool-seq-arith-write-4 | A formula going down (story; equation Simplify 60 + (n − 1)(−7)) | seq-arith-write | line 2 | distribute-negative | yes | pass |
| pool-seq-arith-write-5 | A formula going down (story; equation Simplify 45 + (n − 1)(−9)) | seq-arith-write | line 2 | distribute-negative | yes | pass |
| pool-seq-arith-write-6 | Two terms given (story; equation Simplify 8 + (n − 1)(6)) | seq-arith-write | line 1 | word-setup | yes | pass |
| pool-seq-arith-write-7 | Seats in rows (story; equation Simplify 19 + (n − 1)(3)) | seq-arith-write | line 2 | distribute-partial | yes | pass |
| pool-seq-arith-write-8 | Seats in rows (story; equation Simplify 16 + (n − 1)(2)) | seq-arith-write | line 2 | distribute-partial | yes | pass |
| pool-seq-arith-write-9 | A stack of cups (story; equation Simplify 5 + (n − 1)(2)) | seq-arith-write | line 3 | other | yes | pass |
| pool-seq-arith-find-n-1 | Which term is it (story; equation Solve 6 + 5(n − 1) = 56) | seq-arith-find-n | line 1 | word-setup | yes | pass |
| pool-seq-arith-find-n-2 | Which term is it (story; equation Solve 9 + 6(n − 1) = 57) | seq-arith-find-n | line 1 | word-setup | yes | pass |
| pool-seq-arith-find-n-3 | Which row (story; equation Solve 19 + 4(n − 1) = 43) | seq-arith-find-n | line 3 | other | yes | pass |
| pool-seq-arith-find-n-4 | Term number by distributing (story; equation Solve 6 + 3(n − 1) = 36) | seq-arith-find-n | line 2 | distribute-partial | yes | pass |
| pool-seq-arith-find-n-5 | Term number by distributing (story; equation Solve 7 + 6(n − 1) = 55) | seq-arith-find-n | line 2 | distribute-partial | yes | pass |
| pool-seq-arith-find-n-6 | Term number by distributing (story; equation Solve 4 + 8(n − 1) = 60) | seq-arith-find-n | line 2 | distribute-partial | yes | pass |
| pool-seq-arith-find-n-7 | A countdown (story; equation Solve 61 − 5(n − 1) = 41) | seq-arith-find-n | line 3 | other | yes | pass |
| pool-seq-arith-find-n-8 | A countdown (story; equation Solve 90 − 4(n − 1) = 46) | seq-arith-find-n | line 3 | other | yes | pass |
| pool-seq-arith-find-n-9 | How many cups (story; equation Solve 6 + 2(n − 1) = 24) | seq-arith-find-n | line 4 | move-term-sign | yes | pass |
| pool-seq-geom-term-1 | A term of a geometric sequence (story; equation Simplify 3(3)^(5 − 1)) | seq-geom-term | line 2 | arithmetic | yes | pass |
| pool-seq-geom-term-2 | Evaluate 3(3)^(n − 1) for n = 5 | seq-geom-term | line 2 | arithmetic | yes | pass |
| pool-seq-geom-term-3 | Evaluate 3(2)^(n − 1) for n = 5 | seq-geom-term | line 2 | arithmetic | yes | pass |
| pool-seq-geom-term-4 | A sequence that halves (story; equation Simplify 160(0.5)^(4 − 1)) | seq-geom-term | line 3 | arithmetic | yes | pass |
| pool-seq-geom-term-5 | Evaluate 160(0.5)^(n − 1) for n = 4 | seq-geom-term | line 3 | arithmetic | yes | pass |
| pool-seq-geom-term-6 | Evaluate 64(0.5)^(n − 1) for n = 4 | seq-geom-term | line 3 | arithmetic | yes | pass |
| pool-seq-geom-term-7 | A sequence that flips sign (story; equation Simplify 4(−2)^(5 − 1)) | seq-geom-term | line 3 | negative-square | yes | pass |
| pool-seq-geom-term-8 | Evaluate 5(−2)^(n − 1) for n = 4 | seq-geom-term | line 3 | sign-slip | yes | pass |
| pool-seq-geom-term-9 | Evaluate 4(−2)^(n − 1) for n = 4 | seq-geom-term | line 3 | sign-slip | yes | pass |
| pool-quad-zero-product-1 | When the ball lands (story; equation Solve (x − 5)(x + 4) = 0) | quad-zero-product | line 3 | zero-product | yes | pass |
| pool-quad-zero-product-2 | Solve (x − 2)(x + 8) = 0 | quad-zero-product | line 2 | zero-product | yes | pass |
| pool-quad-zero-product-3 | Solve 0 = (x + 8)(x − 6) | quad-zero-product | line 1 | zero-product | yes | pass |
| pool-quad-zero-product-4 | A profit of zero (story; equation Solve (2x − 1)(x + 1) = 0) | quad-zero-product | line 3 | inverse-operation | yes | pass |
| pool-quad-zero-product-5 | Solve (5x − 4)(x + 1) = 0 | quad-zero-product | line 2 | inverse-operation | yes | pass |
| pool-quad-zero-product-6 | Solve x(x − 5) = 0 | quad-zero-product | line 1 | lost-solution | yes | pass |
| pool-quad-zero-product-7 | A model rocket (story; equation Solve x(x − 9) = 0) | quad-zero-product | line 2 | lost-solution | yes | pass |
| pool-quad-zero-product-8 | Solve (3x + 2)(4x − 7) = 0 | quad-zero-product | line 3 | zero-product | yes | pass |
| pool-quad-zero-product-9 | Solve (3x + 4)(4x − 3) = 0 | quad-zero-product | line 3 | zero-product | yes | pass |
| pool-quad-factor-solve-1 | Both times on the ground (story; equation Solve x² − 12x + 35 = 0) | quad-factor-solve | line 3 | zero-product | yes | pass |
| pool-quad-factor-solve-2 | Solve x² + 13x + 40 = 0 | quad-factor-solve | line 2 | zero-product | yes | pass |
| pool-quad-factor-solve-3 | Solve x² + 14x + 48 = 0 | quad-factor-solve | line 2 | zero-product | yes | pass |
| pool-quad-factor-solve-4 | Breaking even (story; equation Solve x² + x − 20 = 0) | quad-factor-solve | line 3 | lost-solution | yes | pass |
| pool-quad-factor-solve-5 | Solve x² − 8x + 12 = 0 | quad-factor-solve | line 1 | factoring | yes | pass |
| pool-quad-factor-solve-6 | Solve x² − 13x + 42 = 0 | quad-factor-solve | line 1 | factoring | yes | pass |
| pool-quad-factor-solve-7 | A garden equation (story; equation Solve x² − 9x − 22 = 0) | quad-factor-solve | line 2 | factoring | yes | pass |
| pool-quad-factor-solve-8 | Solve x² + 16x + 64 = 0 | quad-factor-solve | line 2 | zero-product | yes | pass |
| pool-quad-factor-solve-9 | Solve x² − 6x − 27 = 0 | quad-factor-solve | line 1 | factoring | yes | pass |
| pool-quad-factor-rearrange-1 | A rectangle from its area (story; equation Solve x² − 7x = 60) | quad-factor-rearrange | line 2 | divide-one-term | yes | pass |
| pool-quad-factor-rearrange-2 | Solve x² − x = 20 | quad-factor-rearrange | line 1 | move-term-sign | yes | pass |
| pool-quad-factor-rearrange-3 | Solve x² + 4x = 5 | quad-factor-rearrange | line 1 | move-term-sign | yes | pass |
| pool-quad-factor-rearrange-4 | A number and its square (story; equation Solve x² = 9x) | quad-factor-rearrange | line 2 | lost-solution | yes | pass |
| pool-quad-factor-rearrange-5 | Solve x² = 5x | quad-factor-rearrange | line 1 | lost-solution | yes | pass |
| pool-quad-factor-rearrange-6 | Solve x² + 12x + 15 = 4x | quad-factor-rearrange | line 1 | other | yes | pass |
| pool-quad-factor-rearrange-7 | A photo in a frame (story; equation Solve x(x − 5) = 36) | quad-factor-rearrange | line 2 | other | yes | pass |
| pool-quad-factor-rearrange-8 | Solve x(x − 6) = 7 | quad-factor-rearrange | line 1 | other | yes | pass |
| pool-quad-factor-rearrange-9 | Solve x(x − 4) = 21 | quad-factor-rearrange | line 1 | other | yes | pass |
| pool-quad-factor-gcf-1 | A ball thrown up (story; equation Solve −5x² + 30x = 0) | quad-factor-gcf | line 2 | lost-solution | yes | pass |
| pool-quad-factor-gcf-2 | Solve 3x² + 6x = 0 | quad-factor-gcf | line 1 | lost-solution | yes | pass |
| pool-quad-factor-gcf-3 | Solve 5x² + 15x = 0 | quad-factor-gcf | line 1 | lost-solution | yes | pass |
| pool-quad-factor-gcf-4 | Twice the area (story; equation Solve 2x² − 2x − 24 = 0) | quad-factor-gcf | line 4 | extra-solution | yes | pass |
| pool-quad-factor-gcf-5 | Solve 4x² − 4x − 8 = 0 | quad-factor-gcf | line 3 | extra-solution | yes | pass |
| pool-quad-factor-gcf-6 | Solve 5x² − 55x + 150 = 0 | quad-factor-gcf | line 1 | other | yes | pass |
| pool-quad-factor-gcf-7 | A scaled-up plan (story; equation Solve 4x² − 12x + 8 = 0) | quad-factor-gcf | line 2 | other | yes | pass |
| pool-quad-factor-gcf-8 | Solve −4x² + 4x = 0 | quad-factor-gcf | line 1 | factoring | yes | pass |
| pool-quad-factor-gcf-9 | Solve −3x² + 24x = 0 | quad-factor-gcf | line 1 | factoring | yes | pass |
| pool-quad-factor-a-not-1-1 | A poster (story; equation Solve 2x² − 7x − 4 = 0) | quad-factor-a-not-1 | line 2 | factoring | yes | pass |
| pool-quad-factor-a-not-1-2 | Solve 2x² + 3x − 5 = 0 | quad-factor-a-not-1 | line 1 | factoring | yes | pass |
| pool-quad-factor-a-not-1-3 | Solve 2x² + 9x + 9 = 0 | quad-factor-a-not-1 | line 1 | factoring | yes | pass |
| pool-quad-factor-a-not-1-4 | A ticket price (story; equation Solve 3x² − x − 10 = 0) | quad-factor-a-not-1 | line 3 | other | yes | pass |
| pool-quad-factor-a-not-1-5 | Solve 3x² − 7x − 20 = 0 | quad-factor-a-not-1 | line 2 | other | yes | pass |
| pool-quad-factor-a-not-1-6 | Solve 5x² + x − 4 = 0 | quad-factor-a-not-1 | line 2 | zero-product | yes | pass |
| pool-quad-factor-a-not-1-7 | A launch (story; equation Solve 2x² + 7x − 30 = 0) | quad-factor-a-not-1 | line 3 | zero-product | yes | pass |
| pool-quad-factor-a-not-1-8 | Solve 6x² + 17x + 5 = 0 | quad-factor-a-not-1 | line 2 | other | yes | pass |
| pool-quad-factor-a-not-1-9 | Solve 4x² − 15x − 4 = 0 | quad-factor-a-not-1 | line 1 | factoring | yes | pass |
| pool-quad-zeros-factors-1 | Zeros of a function (story; equation Solve (x − 5)(x + 3) = 0) | quad-zeros-factors | line 2 | zero-product | yes | pass |
| pool-quad-zeros-factors-2 | Zeros of a function (story; equation Solve (x − 4)(x + 5) = 0) | quad-zeros-factors | line 2 | zero-product | yes | pass |
| pool-quad-zeros-factors-3 | Where a graph crosses (story; equation Solve (x + 1)(x − 3) = 0) | quad-zeros-factors | line 2 | lost-solution | yes | pass |
| pool-quad-zeros-factors-4 | Intercepts of a parabola (story; equation Solve x² − 11x + 24 = 0) | quad-zeros-factors | line 2 | factoring | yes | pass |
| pool-quad-zeros-factors-5 | Zeros from standard form (story; equation Solve x² − 4x − 32 = 0) | quad-zeros-factors | line 3 | zero-product | yes | pass |
| pool-quad-zeros-factors-6 | Intercepts of a parabola (story; equation Solve x² − 8x + 15 = 0) | quad-zeros-factors | line 2 | factoring | yes | pass |
| pool-quad-zeros-factors-7 | Zeros with a coefficient (story; equation Solve (5x − 7)(x + 7) = 0) | quad-zeros-factors | line 3 | inverse-operation | yes | pass |
| pool-quad-zeros-factors-8 | A parabola through the origin (story; equation Solve x² − 2x = 0) | quad-zeros-factors | line 2 | lost-solution | yes | pass |
| pool-quad-zeros-factors-9 | Zeros with a coefficient (story; equation Solve (2x − 7)(x + 7) = 0) | quad-zeros-factors | line 3 | inverse-operation | yes | pass |
| pool-quad-sqrt-solve-1 | A square tile (story; equation Solve x² = 100) | quad-sqrt-solve | line 2 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-solve-2 | Solve x² = 49 | quad-sqrt-solve | line 1 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-solve-3 | Solve x² = 25 | quad-sqrt-solve | line 1 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-solve-4 | Time to fall (story; equation Solve 16x² = 64) | quad-sqrt-solve | line 3 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-solve-5 | Solve 4x² = 36 | quad-sqrt-solve | line 2 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-solve-6 | Solve x² + 5 = 30 | quad-sqrt-solve | line 1 | move-term-sign | yes | pass |
| pool-quad-sqrt-solve-7 | A distance formula (story; equation Solve x² + 4 = 29) | quad-sqrt-solve | line 2 | move-term-sign | yes | pass |
| pool-quad-sqrt-solve-8 | Solve x² = 48 | quad-sqrt-solve | line 2 | other | yes | pass |
| pool-quad-sqrt-solve-9 | Solve x² + 15 = 6 | quad-sqrt-solve | line 2 | sign-slip | yes | pass |
| pool-quad-sqrt-binomial-1 | A square with a border (story; equation Solve (x − 5)² = 16) | quad-sqrt-binomial | line 2 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-binomial-2 | Solve (x − 6)² = 4 | quad-sqrt-binomial | line 1 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-binomial-3 | Solve (x − 3)² = 49 | quad-sqrt-binomial | line 1 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-binomial-4 | A target (story; equation Solve (x − 5)² − 4 = 12) | quad-sqrt-binomial | line 2 | move-term-sign | yes | pass |
| pool-quad-sqrt-binomial-5 | Solve (x + 2)² = 9 | quad-sqrt-binomial | line 2 | zero-product | yes | pass |
| pool-quad-sqrt-binomial-6 | Solve (x − 3)² − 2 = 7 | quad-sqrt-binomial | line 1 | move-term-sign | yes | pass |
| pool-quad-sqrt-binomial-7 | A number puzzle (story; equation Solve (x + 4)² = 7) | quad-sqrt-binomial | line 2 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-binomial-8 | Solve (x + 1)² = 2 | quad-sqrt-binomial | line 1 | forgot-plus-minus | yes | pass |
| pool-quad-sqrt-binomial-9 | Solve (x − 1)² = 8 | quad-sqrt-binomial | line 2 | divide-one-term | yes | pass |
| pool-quad-complete-square-1 | A square plus a strip (story; equation Solve x² + 8x = 20) | quad-complete-square | line 2 | complete-square-unbalanced | yes | pass |
| pool-quad-complete-square-2 | Solve x² + 6x = 72 | quad-complete-square | line 1 | complete-square-unbalanced | yes | pass |
| pool-quad-complete-square-3 | Solve x² + 4x = 77 | quad-complete-square | line 1 | complete-square-unbalanced | yes | pass |
| pool-quad-complete-square-4 | A thrown stone (story; equation Solve x² − 4x = 32) | quad-complete-square | line 4 | forgot-plus-minus | yes | pass |
| pool-quad-complete-square-5 | Solve x² − 10x = 24 | quad-complete-square | line 3 | forgot-plus-minus | yes | pass |
| pool-quad-complete-square-6 | Solve x² + 8x − 48 = 0 | quad-complete-square | line 1 | move-term-sign | yes | pass |
| pool-quad-complete-square-7 | An exact solution (story; equation Solve x² + 4x = 1) | quad-complete-square | line 5 | neg-b-dropped | yes | pass |
| pool-quad-complete-square-8 | Solve x² + 2x = 1 | quad-complete-square | line 4 | neg-b-dropped | yes | pass |
| pool-quad-complete-square-9 | Solve x² + 7x = −10 | quad-complete-square | line 1 | complete-square-unbalanced | yes | pass |
| pool-quad-formula-rational-1 | A rocket by the formula (story; equation Solve x² − x − 2 = 0) | quad-formula-rational | line 2 | neg-b-dropped | yes | pass |
| pool-quad-formula-rational-2 | Solve x² − 2x − 24 = 0 | quad-formula-rational | line 1 | neg-b-dropped | yes | pass |
| pool-quad-formula-rational-3 | Solve x² − 5x − 14 = 0 | quad-formula-rational | line 1 | neg-b-dropped | yes | pass |
| pool-quad-formula-rational-4 | A price by the formula (story; equation Solve 2x² − 3x − 20 = 0) | quad-formula-rational | line 4 | divide-one-term | yes | pass |
| pool-quad-formula-rational-5 | Solve 3x² + 8x + 4 = 0 | quad-formula-rational | line 4 | lost-solution | yes | pass |
| pool-quad-formula-rational-6 | Solve 2x² + 3x + 1 = 0 | quad-formula-rational | line 3 | divide-one-term | yes | pass |
| pool-quad-formula-rational-7 | A field by the formula (story; equation Solve 3x² − 8x − 16 = 0) | quad-formula-rational | line 5 | lost-solution | yes | pass |
| pool-quad-formula-rational-8 | Solve 2x² + 11x + 5 = 0 | quad-formula-rational | line 1 | discriminant-sign | yes | pass |
| pool-quad-formula-rational-9 | Solve x² − 3x = 4 | quad-formula-rational | line 1 | divide-one-term | yes | pass |
| pool-quad-formula-irrational-1 | An exact time (story; equation Solve x² + 3x − 1 = 0) | quad-formula-irrational | line 2 | neg-b-dropped | yes | pass |
| pool-quad-formula-irrational-2 | Solve x² + 3x − 3 = 0 | quad-formula-irrational | line 1 | neg-b-dropped | yes | pass |
| pool-quad-formula-irrational-3 | Solve x² + 5x − 2 = 0 | quad-formula-irrational | line 1 | neg-b-dropped | yes | pass |
| pool-quad-formula-irrational-4 | An exact length (story; equation Solve x² − 10x + 22 = 0) | quad-formula-irrational | line 5 | divide-one-term | yes | pass |
| pool-quad-formula-irrational-5 | Solve x² − 8x + 13 = 0 | quad-formula-irrational | line 4 | divide-one-term | yes | pass |
| pool-quad-formula-irrational-6 | Solve 2x² + x − 2 = 0 | quad-formula-irrational | line 2 | formula-denominator | yes | pass |
| pool-quad-formula-irrational-7 | A doubled design (story; equation Solve 2x² − 12x + 14 = 0) | quad-formula-irrational | line 5 | divide-one-term | yes | pass |
| pool-quad-formula-irrational-8 | Solve x² + 8x + 14 = 0 | quad-formula-irrational | line 4 | neg-b-dropped | yes | pass |
| pool-quad-formula-irrational-9 | Solve 2x² − 12x + 12 = 0 | quad-formula-irrational | line 4 | divide-one-term | yes | pass |
| pool-quad-discriminant-10 | A discriminant (story; equation Simplify (−5)² − 4(1)(−7)) | quad-discriminant | line 2 | sign-slip | yes | pass |
| pool-quad-discriminant-11 | How many real solutions (story; equation How many real solutions? (A) 1, because b² − 4ac is 57 (B) 2, because b² − 4ac is 105 (C) 2, because b² − 4ac is 57 (D) 0, because b² − 4ac is 57 [es] ¿Cuántas soluciones reales? (A) 1, porque b² − 4ac es 57 (B) 2, porque b² − 4ac es 105 (C) 2, porque b² − 4ac es 57 (D) 0, porque b² − 4ac es 57 [key C] [skill quad-discriminant] [tag B discriminant-sign]) | quad-discriminant | line 1 | discriminant-sign | yes | pass |
| pool-quad-discriminant-12 | Watch the middle number (story; equation Simplify (−6)² − 4(1)(3)) | quad-discriminant | line 1 | negative-square | yes | pass |
| pool-quad-discriminant-1 | How many real solutions (story; equation Simplify (−1)² − 4(1)(4)) | quad-discriminant | line 2 | negative-square | yes | pass |
| pool-quad-discriminant-2 | Simplify (−5)² − 4(3)(−1) | quad-discriminant | line 1 | negative-square | yes | pass |
| pool-quad-discriminant-3 | Simplify (−2)² − 4(3)(−6) | quad-discriminant | line 1 | negative-square | yes | pass |
| pool-quad-discriminant-13 | A number in front of x² (story; equation Simplify (5)² − 4(3)(−2)) | quad-discriminant | line 2 | sign-slip | yes | pass |
| pool-quad-discriminant-14 | Count the real solutions (story; equation How many real solutions? (A) 0, because b² − 4ac is −27 (B) 2, because b² − 4ac is 189 (C) 2, because b² − 4ac is −27 (D) 1, because b² − 4ac is −27 [es] ¿Cuántas soluciones reales? (A) 0, porque b² − 4ac es −27 (B) 2, porque b² − 4ac es 189 (C) 2, porque b² − 4ac es −27 (D) 1, porque b² − 4ac es −27 [key A] [skill quad-discriminant] [tag B discriminant-sign]) | quad-discriminant | line 1 | discriminant-sign | yes | pass |
| pool-quad-discriminant-15 | All positive numbers (story; equation Simplify (5)² − 4(4)(7)) | quad-discriminant | line 3 | sign-slip | yes | pass |
| pool-quad-discriminant-4 | A discriminant with a minus (story; equation Simplify (7)² − 4(1)(−1)) | quad-discriminant | line 2 | sign-slip | yes | pass |
| pool-quad-discriminant-5 | Simplify (−1)² − 4(4)(−1) | quad-discriminant | line 1 | sign-slip | yes | pass |
| pool-quad-discriminant-6 | Simplify (2)² − 4(3)(−4) | quad-discriminant | line 1 | sign-slip | yes | pass |
| pool-quad-discriminant-16 | Not equal to 0 yet (story; equation Simplify (−2)² − 4(3)(−8)) | quad-discriminant | line 1 | word-setup | yes | pass |
| pool-quad-discriminant-17 | Exactly one solution (story; equation Solve (8)² − 4(1)k = 0) | quad-discriminant | line 3 | move-term-sign | yes | pass |
| pool-quad-discriminant-18 | Two, one or none (story; equation How many real solutions? (A) 0, because b² − 4ac is 0 (B) 1, because b² − 4ac is 0 (C) 2, because b² − 4ac is 512 (D) 2, because b² − 4ac is 0 [es] ¿Cuántas soluciones reales? (A) 0, porque b² − 4ac es 0 (B) 1, porque b² − 4ac es 0 (C) 2, porque b² − 4ac es 512 (D) 2, porque b² − 4ac es 0 [key B] [skill quad-discriminant] [tag C discriminant-sign]) | quad-discriminant | line 1 | discriminant-sign | yes | pass |
| pool-quad-discriminant-7 | Below zero (story; equation Simplify (−2)² − 4(1)(6)) | quad-discriminant | line 3 | sign-slip | yes | pass |
| pool-quad-discriminant-8 | Simplify (3)² − 4(3)(5) | quad-discriminant | line 2 | sign-slip | yes | pass |
| pool-quad-discriminant-9 | Simplify (4)² − 4(3)(4) | quad-discriminant | line 2 | sign-slip | yes | pass |
| pool-quad-axis-vertex-10 | Find the vertex of y = x² − 6x | quad-axis-vertex | line 1 | sign-slip | yes | pass |
| pool-quad-axis-vertex-11 | The axis of symmetry (story; equation Simplify −(10)/(2 · 1)) | quad-axis-vertex | line 2 | sign-slip | yes | pass |
| pool-quad-axis-vertex-12 | Two points at one height (story; equation Simplify (2 + 6)/2 [uses 6 − 2; 2 + 2]) | quad-axis-vertex | line 1 | word-setup | yes | pass |
| pool-quad-axis-vertex-1 | The axis of symmetry (story; equation Simplify −(−4)/(2 · 1)) | quad-axis-vertex | line 2 | sign-slip | yes | pass |
| pool-quad-axis-vertex-2 | Simplify −(18)/(2 · 3) | quad-axis-vertex | line 1 | sign-slip | yes | pass |
| pool-quad-axis-vertex-3 | Simplify −(6)/(2 · 1) | quad-axis-vertex | line 1 | sign-slip | yes | pass |
| pool-quad-axis-vertex-13 | Find the vertex of y = 3x² + 12x | quad-axis-vertex | line 1 | sign-slip | yes | pass |
| pool-quad-axis-vertex-14 | Folding a parabola (story; equation Simplify −(48)/(2 · 4)) | quad-axis-vertex | line 2 | arithmetic | yes | pass |
| pool-quad-axis-vertex-15 | When is it highest (story; equation Simplify −(64)/(2(−16))) | quad-axis-vertex | line 1 | word-setup | yes | pass |
| pool-quad-axis-vertex-4 | The axis with a coefficient (story; equation Simplify −(12)/(2 · 3)) | quad-axis-vertex | line 2 | arithmetic | yes | pass |
| pool-quad-axis-vertex-5 | Simplify −(6)/(2 · 2) | quad-axis-vertex | line 1 | arithmetic | yes | pass |
| pool-quad-axis-vertex-6 | Simplify −(−4)/(2 · 4) | quad-axis-vertex | line 1 | arithmetic | yes | pass |
| pool-quad-axis-vertex-16 | The greatest height (story; equation Simplify −16(2)² + 64(2) + 10 [uses −(64)/(2(−16)); 64/32]) | quad-axis-vertex | line 2 | sign-slip | yes | pass |
| pool-quad-axis-vertex-17 | Find the vertex of y = x² − 3x + 12 | quad-axis-vertex | line 1 | sign-slip | yes | pass |
| pool-quad-axis-vertex-18 | The lowest cost (story; equation Simplify 2(4)² − 16(4) + 64 [uses −(−16)/(2 · 2); 16/4]) | quad-axis-vertex | line 1 | word-setup | yes | pass |
| pool-quad-axis-vertex-7 | The vertex (story; equation Evaluate x² + 8x − 5 for x = −4) | quad-axis-vertex | line 2 | negative-square | yes | pass |
| pool-quad-axis-vertex-8 | Evaluate x² + 4x − 1 for x = −2 | quad-axis-vertex | line 2 | negative-square | yes | pass |
| pool-quad-axis-vertex-9 | Evaluate x² + 2x + 5 for x = −1 | quad-axis-vertex | line 2 | negative-square | yes | pass |
| pool-quad-create-equation-1 | A rectangle (story; equation Solve x(x + 4) = 77) | quad-create-equation | line 1 | word-setup | yes | pass |
| pool-quad-create-equation-2 | A rectangle (story; equation Solve x(x + 2) = 24) | quad-create-equation | line 1 | word-setup | yes | pass |
| pool-quad-create-equation-3 | A number and its square (story; equation Solve x² + 3x = 54) | quad-create-equation | line 1 | word-setup | yes | pass |
| pool-quad-create-equation-4 | Two numbers in a row (story; equation Solve x(x + 1) = 12) | quad-create-equation | line 1 | word-setup | yes | pass |
| pool-quad-create-equation-5 | Two numbers in a row (story; equation Solve x(x + 1) = 72) | quad-create-equation | line 1 | word-setup | yes | pass |
| pool-quad-create-equation-6 | A square and a strip (story; equation Solve x² + 5x = 104) | quad-create-equation | line 1 | word-setup | yes | pass |
| pool-quad-create-equation-7 | A ball at a height (story; equation Solve 10x − x² = 24) | quad-create-equation | line 2 | other | yes | pass |
| pool-quad-create-equation-8 | A ball at a height (story; equation Solve 6x − x² = 5) | quad-create-equation | line 2 | other | yes | pass |
| pool-quad-create-equation-9 | A poster (story; equation Solve x(x + 5) = 36) | quad-create-equation | line 2 | distribute-partial | yes | pass |
| pool-stat-mean-median-10 | Find the median of 20, 2, 5, 16, 13. | stat-mean-median | line 1 | median-unsorted | yes | pass |
| pool-stat-mean-median-11 | The middle number (story; equation Find the median of 6, 3, 2, 4, 1.) | stat-mean-median | line 1 | median-unsorted | yes | pass |
| pool-stat-mean-median-16 | Find the mean of 73, 64, 93, 74. | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-mean-median-17 | Books at a book fair (story; equation Find the mean of 13, 23, 20, 12.) | stat-mean-median | line 1 | mean-median-mixup | yes | pass |
| pool-stat-mean-median-1 | A test average (story; equation Simplify (76 + 76 + 82 + 70)/4) | stat-mean-median | line 2 | arithmetic | yes | pass |
| pool-stat-mean-median-2 | Simplify (61 + 85 + 91 + 71)/4 | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-mean-median-3 | Simplify (67 + 83 + 100 + 62)/4 | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-mean-median-12 | Find the median of 22, 46, 23, 50, 36, 42, 10. | stat-mean-median | line 1 | median-unsorted | yes | pass |
| pool-stat-mean-median-13 | A week of practice (story; equation Find the median of 25, 34, 39, 58, 40, 36, 54.) | stat-mean-median | line 1 | median-unsorted | yes | pass |
| pool-stat-mean-median-4 | Goals per game (story; equation Simplify (5 + 1 + 13 + 9 + 12)/5) | stat-mean-median | line 2 | arithmetic | yes | pass |
| pool-stat-mean-median-18 | Find the mean of 11, 18, 25, 19, 37. | stat-mean-median | line 1 | mean-median-mixup | yes | pass |
| pool-stat-mean-median-19 | Find the mean of 27, 14, 31, 54. | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-mean-median-5 | Simplify (7 + 19 + 15 + 13 + 1)/5 | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-mean-median-6 | Simplify (5 + 20 + 20 + 6 + 14)/5 | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-mean-median-14 | Find the median of 21, 22, 23, 35, 7, 24. | stat-mean-median | line 1 | median-unsorted | yes | pass |
| pool-stat-mean-median-15 | Plant heights (story; equation Find the median of 62, 27, 30, 60, 57, 56.) | stat-mean-median | line 1 | median-unsorted | yes | pass |
| pool-stat-mean-median-7 | Minutes of reading (story; equation Simplify (16 + 17 + 24 + 9)/4) | stat-mean-median | line 3 | arithmetic | yes | pass |
| pool-stat-mean-median-20 | Find the mean and the median of 39, 29, 4, 35, 48. | stat-mean-median | line 2 | median-unsorted | yes | pass |
| pool-stat-mean-median-21 | The score still needed (story; equation Simplify 4 · 82 − (79 + 96 + 75)) | stat-mean-median | line 1 | word-setup | yes | pass |
| pool-stat-mean-median-8 | Simplify (23 + 40 + 32 + 37 + 13 + 35)/6 | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-mean-median-9 | Simplify (27 + 13 + 12 + 27 + 24 + 23)/6 | stat-mean-median | line 1 | arithmetic | yes | pass |
| pool-stat-two-way-table-10 | The empty box (story; equation Simplify 120 − (17 + 19 + 26)) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-11 | A total in the table (story; equation Simplify 12 + 47) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-12 | A part of everyone (story; equation Simplify 12/50) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-1 | A joint relative frequency (story; equation Simplify 24/40) | stat-two-way-table | line 2 | arithmetic | yes | pass |
| pool-stat-two-way-table-2 | Simplify 24/80 | stat-two-way-table | line 1 | arithmetic | yes | pass |
| pool-stat-two-way-table-3 | Simplify 15/100 | stat-two-way-table | line 1 | arithmetic | yes | pass |
| pool-stat-two-way-table-13 | Out of the whole group (story; equation Simplify 20/(20 + 17 + 12 + 11)) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-14 | A share of the total (story; equation Simplify (14 + 12)/50) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-15 | A box from two totals (story; equation Simplify (60 − 22) − (21 − 12) [uses 22 − 12; 60 − 21; 39 − 10]) | stat-two-way-table | line 2 | word-setup | yes | pass |
| pool-stat-two-way-table-4 | A marginal relative frequency (story; equation Simplify (17 + 8)/40) | stat-two-way-table | line 2 | arithmetic | yes | pass |
| pool-stat-two-way-table-5 | Simplify (7 + 5)/80 | stat-two-way-table | line 1 | arithmetic | yes | pass |
| pool-stat-two-way-table-6 | Simplify (17 + 6)/80 | stat-two-way-table | line 1 | arithmetic | yes | pass |
| pool-stat-two-way-table-16 | A share as a decimal (story; equation Simplify (11 + 59)/(22 + 11 + 8 + 59)) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-17 | Back to the count (story; equation Simplify 0.35 · 120) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-18 | One box as a decimal (story; equation Simplify 16/(20 + 10 + 16 + 34)) | stat-two-way-table | line 1 | word-setup | yes | pass |
| pool-stat-two-way-table-7 | A relative frequency as a decimal (story; equation Simplify 10/40) | stat-two-way-table | line 2 | arithmetic | yes | pass |
| pool-stat-two-way-table-8 | Simplify 16/50 | stat-two-way-table | line 1 | arithmetic | yes | pass |
| pool-stat-two-way-table-9 | Simplify 12/200 | stat-two-way-table | line 1 | arithmetic | yes | pass |
| pool-stat-conditional-association-10 | A part of one group (story; equation Simplify 16/(16 + 34)) | stat-conditional-association | line 1 | word-setup | yes | pass |
| pool-stat-conditional-association-11 | A part of one choice (story; equation Simplify 30/(38 + 30)) | stat-conditional-association | line 1 | word-setup | yes | pass |
| pool-stat-conditional-association-12 | One group as a decimal (story; equation Simplify 15/(15 + 5)) | stat-conditional-association | line 1 | word-setup | yes | pass |
| pool-stat-conditional-association-1 | A conditional relative frequency (story; equation Simplify 20/30) | stat-conditional-association | line 2 | arithmetic | yes | pass |
| pool-stat-conditional-association-2 | Simplify 8/40 | stat-conditional-association | line 1 | arithmetic | yes | pass |
| pool-stat-conditional-association-3 | Simplify 6/25 | stat-conditional-association | line 1 | arithmetic | yes | pass |
| pool-stat-conditional-association-13 | More common in which group (story; equation Simplify 35/(35 + 15) − 14/(14 + 11)) | stat-conditional-association | line 1 | word-setup | yes | pass |
| pool-stat-conditional-association-14 | Does the table show a link (story; equation What does this suggest? (A) an association: a bigger part of the adults choose comics (B) no association: the two groups have different sizes (C) no association: the same part of each group chooses comics (D) an association: a bigger part of the teens choose comics [es] ¿Qué sugiere esto? (A) hay asociación: una parte mayor de los adultos elige cómics (B) no hay asociación: los dos grupos tienen distinto tamaño (C) no hay asociación: la misma parte de cada grupo elige cómics (D) hay asociación: una parte mayor de los jóvenes elige cómics [key D] [skill stat-conditional-association] [tag A word-setup]) | stat-conditional-association | line 1 | other | yes | pass |
| pool-stat-conditional-association-15 | One choice as a decimal (story; equation Simplify 13/(13 + 37)) | stat-conditional-association | line 1 | word-setup | yes | pass |
| pool-stat-conditional-association-4 | Conditional on a column (story; equation Simplify 18/20) | stat-conditional-association | line 2 | arithmetic | yes | pass |
| pool-stat-conditional-association-5 | Simplify 10/30 | stat-conditional-association | line 1 | arithmetic | yes | pass |
| pool-stat-conditional-association-6 | Simplify 15/40 | stat-conditional-association | line 1 | arithmetic | yes | pass |
| pool-stat-conditional-association-16 | If the groups were alike (story; equation Simplify (9/25) · 150) | stat-conditional-association | line 1 | word-setup | yes | pass |
| pool-stat-conditional-association-17 | Look at the parts (story; equation What does this suggest? (A) an association: a bigger part of the advanced members play guitar (B) no association: the two groups have different sizes (C) no association: the same part of each group plays guitar (D) an association: a bigger part of the beginners play guitar [es] ¿Qué sugiere esto? (A) hay asociación: una parte mayor de los miembros avanzados toca guitarra (B) no hay asociación: los dos grupos tienen distinto tamaño (C) no hay asociación: la misma parte de cada grupo toca guitarra (D) hay asociación: una parte mayor de los principiantes toca guitarra [key C] [skill stat-conditional-association] [tag A word-setup]) | stat-conditional-association | line 1 | other | yes | pass |
| pool-stat-conditional-association-18 | The counts can fool you (story; equation Simplify 24/(26 + 24) − 28/(52 + 28)) | stat-conditional-association | line 1 | word-setup | yes | pass |
| pool-stat-conditional-association-7 | Is there an association (story; equation Simplify 3/100) | stat-conditional-association | line 2 | arithmetic | yes | pass |
| pool-stat-conditional-association-8 | Simplify 24/25 | stat-conditional-association | line 1 | arithmetic | yes | pass |
| pool-stat-conditional-association-9 | Simplify 4/32 | stat-conditional-association | line 1 | arithmetic | yes | pass |
| pool-stat-regression-line-1 | A prediction from a regression line (story; equation Evaluate 2.5x + 10 for x = 2) | stat-regression-line | line 1 | word-setup | yes | pass |
| pool-stat-regression-line-2 | Evaluate 1.5x + 12 for x = 6 | stat-regression-line | line 1 | arithmetic | yes | pass |
| pool-stat-regression-line-3 | Evaluate 1.5x + 4 for x = 8 | stat-regression-line | line 1 | arithmetic | yes | pass |
| pool-stat-regression-line-4 | A prediction with decimals (story; equation Evaluate 2.25x + 6.3 for x = 8) | stat-regression-line | line 2 | arithmetic | yes | pass |
| pool-stat-regression-line-5 | Evaluate 1.75x + 4.1 for x = 12 | stat-regression-line | line 2 | arithmetic | yes | pass |
| pool-stat-regression-line-6 | Evaluate 1.75x + 2.5 for x = 4 | stat-regression-line | line 2 | arithmetic | yes | pass |
| pool-stat-regression-line-7 | A falling regression line (story; equation Evaluate 40 − 1.5x for x = 4) | stat-regression-line | line 2 | arithmetic | yes | pass |
| pool-stat-regression-line-8 | Evaluate 50 − 1.5x for x = 12 | stat-regression-line | line 2 | arithmetic | yes | pass |
| pool-stat-regression-line-9 | Evaluate 50 − 0.5x for x = 12 | stat-regression-line | line 2 | arithmetic | yes | pass |
| pool-found-plot-points-1 | A cold morning (story; equation Plot −2 on a number line.) | found-plot-points | line 1 | sign-slip | yes | pass |
| pool-found-plot-points-2 | Plot the point that is 7 units to the right of the origin and 1 unit up. | found-plot-points | line 1 | coordinates-swapped | yes | pass |
| pool-found-plot-points-3 | Plot −6 on a number line. | found-plot-points | line 1 | sign-slip | yes | pass |
| pool-found-plot-points-4 | A game piece (story; equation Plot the point that is 4 units to the right of the origin and 3 units down.) | found-plot-points | line 1 | coordinates-swapped | yes | pass |
| pool-found-plot-points-5 | Plot the points of y = 3x for x = 0, 1 and 2. | found-plot-points | line 2 | coordinates-swapped | yes | pass |
| pool-found-plot-points-6 | Plot the points in the table x: 1, −1, −3; y: 4, 4, −2. | found-plot-points | line 2 | coordinates-swapped | yes | pass |
| pool-found-plot-points-7 | A treasure map (story; equation Plot the point that is 5 units to the left of the origin and 8 units up.) | found-plot-points | line 1 | sign-slip | yes | pass |
| pool-found-plot-points-8 | The point (2, −4) moves 6 units to the right and 3 units up. Where does it land? | found-plot-points | line 2 | sign-slip | yes | pass |
| pool-found-plot-points-9 | Plot −7/2 on a number line. | found-plot-points | line 2 | sign-slip | yes | pass |
| pool-found-classify-rational-1 | Is √81 rational or irrational? | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-2 | Classify −3.18 | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-3 | Is √49 rational or irrational? | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-4 | A square garden (story; equation Is √72 rational or irrational?) | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-5 | Is 1.717171... rational or irrational? | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-6 | Is √15 rational or irrational? | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-7 | Is √(1/36) rational or irrational? | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-8 | Is √324 rational or irrational? | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-9 | Is 355/113 rational or irrational? | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-10 | A square garden (story; equation Is √28 rational or irrational?) | found-classify-rational | line 1 | other | yes | pass |
| pool-found-classify-rational-11 | A square poster (story; equation Is √50 rational or irrational?) | found-classify-rational | line 1 | other | yes | pass |
| pool-found-write-expression-1 | Sticker books (story; equation Write an expression for 5 fewer than a number s) | found-write-expression | line 1 | less-than-order | yes | pass |
| pool-found-write-expression-2 | Write an expression for 15 less than a number | found-write-expression | line 1 | less-than-order | yes | pass |
| pool-found-write-expression-3 | Write an expression for 3 subtracted from a number n | found-write-expression | line 1 | less-than-order | yes | pass |
| pool-found-write-expression-4 | Movie snacks (story; equation Write an expression for 1 less than 4 times a number s) | found-write-expression | line 1 | less-than-order | yes | pass |
| pool-found-write-expression-5 | Write an expression for 13 less than 3 times a number | found-write-expression | line 1 | less-than-order | yes | pass |
| pool-found-write-expression-6 | Write an expression for 3 subtracted from the product of 9 and a number m | found-write-expression | line 1 | less-than-order | yes | pass |
| pool-found-write-expression-7 | Lunch for friends (story; equation Write an expression for 4 times the sum of a number s and 3) | found-write-expression, found-distribute | line 2 | distribute-partial | yes | pass |
| pool-found-write-expression-8 | Write an expression for twice the sum of a number and 7 | found-write-expression, found-distribute | line 2 | distribute-partial | yes | pass |
| pool-found-write-expression-9 | Write an expression for 5 times the difference of a number m and 3 | found-write-expression, found-distribute | line 2 | distribute-partial | yes | pass |
| pool-num-accuracy-1 | Cutting a board (story; equation Simplify 2.2 ÷ 3. Round to the nearest hundredth.) | num-accuracy | line 2 | rounding-precision | yes | pass |
| pool-num-accuracy-2 | Simplify (38 + 9) ÷ 6. Round to the nearest tenth. | num-accuracy | line 2 | rounding-precision | yes | pass |
| pool-num-accuracy-3 | Simplify 5 · 43 ÷ 7. Round to the nearest whole number. | num-accuracy | line 1 | arithmetic | yes | pass |
| pool-num-accuracy-4 | Price of gas (story; equation Simplify 37.60 ÷ 12. Round to the nearest hundredth.) | num-accuracy | line 2 | rounding-precision | yes | pass |
| pool-num-accuracy-5 | Solve 2.4x = 8. Round to the nearest hundredth. | num-accuracy | line 2 | rounding-precision | yes | pass |
| pool-num-accuracy-6 | Simplify 2.5 · 6 ÷ 7. Round to the nearest hundredth. | num-accuracy | line 1 | rounding-precision | yes | pass |
| pool-num-accuracy-7 | A square patio (story; equation Simplify √90 to 2 decimal places.) | num-accuracy | line 2 | rounding-precision | yes | pass |
| pool-num-accuracy-8 | Solve x² = 20. Round to the nearest hundredth. | num-accuracy | line 1 | rounding-precision | yes | pass |
| pool-num-accuracy-9 | Simplify (−1 + √(1 + 28)) ÷ 2. Round to the nearest hundredth. | num-accuracy | line 1 | rounding-precision | yes | pass |
| pool-num-classify-sum-product-1 | Is 5.5 − 3.65 rational or irrational? | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-2 | Is 1/2 + 3 rational or irrational? | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-3 | Is 0.2 · 0.12 rational or irrational? | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-4 | Classify √15 − 6 as rational or irrational | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-5 | Classify 5√3 as rational or irrational | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-6 | Classify 3/4 + √75 as rational or irrational | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-7 | A rectangle's area (story; equation Is √3 · √6 rational or irrational?) | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-8 | Classify √2 · √14 | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-9 | Classify √25 + 1 as rational or irrational | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-10 | A longer board (story; equation Is √20 + 4 rational or irrational?) | num-classify-sum-product | line 1 | other | yes | pass |
| pool-num-classify-sum-product-11 | A longer board (story; equation Is √20 + 9 rational or irrational?) | num-classify-sum-product | line 1 | other | yes | pass |
| pool-expr-interpret-context-1 | A gym plan (story; equation What does 58 mean? (A) the fee Jada pays once to join (B) the number of months Jada goes (C) the total Jada pays after a year (D) the fee Jada pays for each month [es] ¿Qué significa 58? (A) la cuota que Jada paga una vez al entrar (B) el número de meses que Jada va (C) el total que Jada paga en un año (D) la cuota que Jada paga cada mes [key A] [skill expr-interpret-context] [tag D rate-start-swap]) | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-2 | A taxi ride costs 13m + 32 dollars for m miles. What does 32 mean? (A) the total cost after one mile (B) the charge paid once to start the ride (C) the number of miles of the ride (D) the cost for each mile of the ride [es] Un viaje en taxi cuesta 13m + 32 dólares por m millas. ¿Qué significa 32? (A) el costo total después de una milla (B) el cobro que se paga una vez al empezar (C) el número de millas del viaje (D) el costo de cada milla del viaje [key B] [skill expr-interpret-context] [tag D rate-start-swap] | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-3 | A boat tour costs 8p + 40 dollars for p people. What does 8 mean? (A) the price paid once for the boat (B) the number of people on the tour (C) the total cost for one person (D) the cost for each person on the tour [es] Un paseo en bote cuesta 8p + 40 dólares por p personas. ¿Qué significa 8? (A) el precio que se paga una vez por el bote (B) el número de personas del paseo (C) el costo total por una persona (D) el costo de cada persona del paseo [key D] [skill expr-interpret-context] [tag A rate-start-swap] | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-4 | A bake sale (story; equation What does 32 mean? (A) the money the club spent before selling (B) the number of muffins the club sold (C) the money the club earns on each muffin (D) the profit the club makes in all [es] ¿Qué significa 32? (A) el dinero que el club gastó antes de vender (B) el número de panecillos que el club vendió (C) el dinero que el club gana por cada panecillo (D) la ganancia que el club obtiene en total [key A] [skill expr-interpret-context] [tag C rate-start-swap]) | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-5 | A plant is 56 + 12w centimeters tall after w weeks. What does 56 mean? (A) the height of the plant after a week (B) the centimeters it grows each week (C) the height of the plant at the start (D) the number of weeks it has grown [es] Una planta mide 56 + 12w centímetros después de w semanas. ¿Qué significa 56? (A) la altura de la planta después de una semana (B) los centímetros que crece cada semana (C) la altura de la planta al principio (D) el número de semanas que ha crecido [key C] [skill expr-interpret-context] [tag B rate-start-swap] | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-6 | A library has 51 + 3m books after m months. What does 3 mean? (A) the number of months that have passed (B) the books the library adds each month (C) the books the library has after a month (D) the books the library had at the start [es] Una biblioteca tiene 51 + 3m libros después de m meses. ¿Qué significa 3? (A) el número de meses que han pasado (B) los libros que la biblioteca suma cada mes (C) los libros que la biblioteca tiene después de un mes (D) los libros que la biblioteca tenía al principio [key B] [skill expr-interpret-context] [tag D rate-start-swap] | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-7 | A water tank (story; equation What does 30 mean? (A) the gallons left after the first day (B) the gallons in the tank at the start (C) the gallons the animals drink each day (D) the days until the tank is empty [es] ¿Qué significa 30? (A) los galones que quedan después del primer día (B) los galones del tanque al principio (C) los galones que los animales beben cada día (D) los días hasta que el tanque se vacía [key C] [skill expr-interpret-context] [tag B rate-start-swap]) | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-8 | A pool holds 60 − 9t liters after t minutes of draining. What does 60 mean? (A) the minutes it takes to drain (B) the liters in the pool at the start (C) the liters that drain out each minute (D) the liters left after one minute [es] Una piscina tiene 60 − 9t litros después de t minutos de vaciarse. ¿Qué significa 60? (A) los minutos que tarda en vaciarse (B) los litros de la piscina al principio (C) los litros que salen cada minuto (D) los litros que quedan después de un minuto [key B] [skill expr-interpret-context] [tag C rate-start-swap] | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-expr-interpret-context-9 | A phone has 150 − 10t percent of its battery left after t hours. What does 10 mean? (A) the battery percent after one hour (B) the hours the battery lasts (C) the battery percent at the start (D) the battery percent used each hour [es] A un teléfono le queda 150 − 10t por ciento de batería después de t horas. ¿Qué significa 10? (A) el porcentaje de batería después de una hora (B) las horas que dura la batería (C) el porcentaje de batería al principio (D) el porcentaje de batería que se usa cada hora [key D] [skill expr-interpret-context] [tag C rate-start-swap] | expr-interpret-context | line 1 | rate-start-swap | yes | pass |
| pool-lin-formula-rearrange-1 | A train trip (story; equation Solve d = rt for t) | lin-formula-rearrange | line 2 | inverse-operation | yes | pass |
| pool-lin-formula-rearrange-2 | Solve 5x + y = 18 for x | lin-formula-rearrange | line 2 | divide-one-term | yes | pass |
| pool-lin-formula-rearrange-3 | Solve 7x + y = 18 for y | lin-formula-rearrange | line 1 | move-term-sign | yes | pass |
| pool-lin-formula-rearrange-4 | A taxi ride (story; equation Solve C = 9 + 5m for m) | lin-formula-rearrange | line 3 | divide-one-term | yes | pass |
| pool-lin-formula-rearrange-5 | Rewrite V = lwh for h | lin-formula-rearrange | line 1 | inverse-operation | yes | pass |
| pool-lin-formula-rearrange-6 | Rewrite P = 2w + 2l for w | lin-formula-rearrange | line 2 | divide-one-term | yes | pass |
| pool-lin-formula-rearrange-7 | Two test scores (story; equation Solve A = (s + t)/2 for t) | lin-formula-rearrange | line 3 | move-term-sign | yes | pass |
| pool-lin-formula-rearrange-8 | Rewrite V = (1/3)Bh for h | lin-formula-rearrange | line 2 | inverse-operation | yes | pass |
| pool-lin-formula-rearrange-9 | Rewrite y = b + mx for m | lin-formula-rearrange | line 2 | divide-one-term | yes | pass |
| pool-lin-literal-coef-1 | Rows of chairs (story; equation Solve cx = s for x) | lin-literal-coef | line 2 | inverse-operation | yes | pass |
| pool-lin-literal-coef-2 | Solve 4dx = s for x | lin-literal-coef | line 1 | inverse-operation | yes | pass |
| pool-lin-literal-coef-3 | Solve bx + d = s for x | lin-literal-coef | line 2 | divide-one-term | yes | pass |
| pool-lin-literal-coef-4 | A streaming plan (story; equation Solve px + k = t for x) | lin-literal-coef | line 2 | move-term-sign | yes | pass |
| pool-lin-literal-coef-5 | Solve s(x + 3) = m for x | lin-literal-coef | line 1 | distribute-partial | yes | pass |
| pool-lin-literal-coef-6 | Solve x/d + 6 = p for x | lin-literal-coef | line 2 | divide-one-term | yes | pass |
| pool-lin-literal-coef-7 | Two printers (story; equation Solve mx + nx = t for x) | lin-literal-coef | line 3 | inverse-operation | yes | pass |
| pool-lin-literal-coef-8 | Solve mx + 4 = bx + 15 for x | lin-literal-coef | line 1 | move-term-sign | yes | pass |
| pool-lin-literal-coef-9 | Solve 3(cx + 2) − 2cx = 11 + 2c for x | lin-literal-coef | line 4 | divide-one-term | yes | pass |
| pool-sys-graph-solve-1 | Two plans (story; equation Graph y = 12x + 21 and y = 15x. Where do the lines cross?) | sys-graph-solve | line 2 | coordinates-swapped | yes | pass |
| pool-sys-graph-solve-2 | Graph y = −3x + 2 and y = 3x − 10. Where do the lines cross? | sys-graph-solve | line 2 | coordinates-swapped | yes | pass |
| pool-sys-graph-solve-3 | Graph y = x + 2 and y = 3x + 10. Where do the lines cross? | sys-graph-solve | line 2 | coordinates-swapped | yes | pass |
| pool-sys-graph-solve-4 | Two walkers (story; equation Graph y = 4x + 4 and y = 5x + 1. Where do the lines cross?) | sys-graph-solve | line 2 | coordinates-swapped | yes | pass |
| pool-sys-graph-solve-5 | Graph x + y = −5 and y = 3x + 3. Where do the lines cross? | sys-graph-solve | line 1 | sign-slip | yes | pass |
| pool-sys-graph-solve-6 | Graph x + y = 4 and y = −2x + 4. Where do the lines cross? | sys-graph-solve | line 1 | sign-slip | yes | pass |
| pool-sys-graph-solve-7 | Two pools (story; equation Graph y = 4x + 7 and y = −2x + 37. Where do the lines cross?) | sys-graph-solve | line 2 | coordinates-swapped | yes | pass |
| pool-sys-graph-solve-8 | Graph y = 3x + 1 and y = −2x − 9. Where do the lines cross? | sys-graph-solve | line 3 | coordinates-swapped | yes | pass |
| pool-sys-graph-solve-9 | Graph y = (1/2)x + 4 and y = x + 6. Where do the lines cross? | sys-graph-solve | line 3 | coordinates-swapped | yes | pass |
| pool-sys-create-ineq-1 | A movie budget (story; equation Write an inequality: 14x + 3y ≤ 80) | sys-create-ineq | line 1 | inequality-words | yes | pass |
| pool-sys-create-ineq-2 | School supplies (story; equation Write an inequality: 3x + 8y ≤ 17) | sys-create-ineq | line 1 | word-setup | yes | pass |
| pool-sys-create-ineq-3 | Plants for a garden (story; equation Write an inequality: 6x + 4y ≤ 35) | sys-create-ineq | line 1 | word-setup | yes | pass |
| pool-sys-create-ineq-4 | Two jobs (story; equation Write an inequality: 14x + 10y ≥ 330) | sys-create-ineq | line 1 | inequality-words | yes | pass |
| pool-sys-create-ineq-5 | A passing score (story; equation Write an inequality: 4x + 10y ≥ 40) | sys-create-ineq | line 1 | inequality-words | yes | pass |
| pool-sys-create-ineq-6 | A field trip (story; equation Write an inequality: 31x + 10y ≥ 150) | sys-create-ineq | line 1 | inequality-words | yes | pass |
| pool-sys-create-ineq-7 | A savings goal (story; equation Write an inequality: 23x + 7y + 70 > 500) | sys-create-ineq | line 1 | word-setup | yes | pass |
| pool-sys-create-ineq-8 | Fruit by the pound (story; equation Write an inequality: 0.75x + 3.25y < 24) | sys-create-ineq | line 1 | inequality-words | yes | pass |
| pool-sys-create-ineq-9 | An elevator load (story; equation Write an inequality: 50x + 70y + 140 ≤ 800) | sys-create-ineq | line 1 | word-setup | yes | pass |
| pool-sys-ineq-graph-1 | Bonus points (story; equation Graph y ≥ 3x + 9.) | sys-ineq-graph | line 2 | boundary-dashed-solid | yes | pass |
| pool-sys-ineq-graph-2 | Graph y ≤ 3x + 3. | sys-ineq-graph | line 2 | boundary-dashed-solid | yes | pass |
| pool-sys-ineq-graph-3 | Graph y ≤ −x + 1. | sys-ineq-graph | line 2 | shaded-wrong-side | yes | pass |
| pool-sys-ineq-graph-4 | Movie night (story; equation Graph 6x + 2y ≤ 42.) | sys-ineq-graph | line 2 | shaded-wrong-side | yes | pass |
| pool-sys-ineq-graph-5 | Graph 6x + 2y < −2. | sys-ineq-graph | line 1 | inequality-endpoint | yes | pass |
| pool-sys-ineq-graph-6 | Graph x ≥ −6. | sys-ineq-graph | line 1 | shaded-wrong-side | yes | pass |
| pool-sys-ineq-graph-7 | A garden fence (story; equation Graph 2x + 2y > 36.) | sys-ineq-graph | line 2 | boundary-dashed-solid | yes | pass |
| pool-sys-ineq-graph-8 | Graph −3x − 3y ≤ −6. | sys-ineq-graph | line 2 | inequality-flip | yes | pass |
| pool-sys-ineq-graph-9 | Graph y ≤ −(1/3)x + 3. | sys-ineq-graph | line 1 | boundary-dashed-solid | yes | pass |
| pool-sys-ineq-system-graph-1 | Study and play (story; equation Graph the system y ≤ −x + 6 and y ≥ x + 3.) | sys-ineq-system-graph | line 2 | boundary-dashed-solid | yes | pass |
| pool-sys-ineq-system-graph-2 | Graph the system y < x − 2 and y < −3x + 2. | sys-ineq-system-graph | line 2 | boundary-dashed-solid | yes | pass |
| pool-sys-ineq-system-graph-3 | Graph the system y ≥ 2x and y ≤ −2x + 4. | sys-ineq-system-graph | line 1 | shaded-wrong-side | yes | pass |
| pool-sys-ineq-system-graph-4 | Hats and mugs (story; equation Graph the system x + y ≤ 15 and y ≥ x.) | sys-ineq-system-graph | line 2 | shaded-wrong-side | yes | pass |
| pool-sys-ineq-system-graph-5 | Graph the system x + y < 4 and y < 2x − 4. | sys-ineq-system-graph | line 1 | inequality-endpoint | yes | pass |
| pool-sys-ineq-system-graph-6 | Graph the system x ≤ 0 and y ≥ −2x + 3. | sys-ineq-system-graph | line 1 | shaded-wrong-side | yes | pass |
| pool-sys-ineq-system-graph-7 | A bake sale (story; equation Graph the system x + y ≤ 20 and 2x + y ≥ 48.) | sys-ineq-system-graph | line 2 | shaded-wrong-side | yes | pass |
| pool-sys-ineq-system-graph-8 | Graph the system x ≥ 0 and y < −x + 7 and y ≥ 2x. | sys-ineq-system-graph | line 2 | boundary-dashed-solid | yes | pass |
| pool-sys-ineq-system-graph-9 | Graph the system −y < −x + 4 and y > −2x. | sys-ineq-system-graph | line 1 | inequality-flip | yes | pass |
| pool-sys-intersect-solve-1 | Saving up (story; equation Use the graphs of f(x) = 3x + 6 and g(x) = 2x + 15 to solve f(x) = g(x).) | sys-intersect-solve | line 2 | input-output-swap | yes | pass |
| pool-sys-intersect-solve-2 | Use the graphs of f(x) = 3x − 7 and g(x) = 2x − 6 to solve f(x) = g(x). | sys-intersect-solve | line 2 | input-output-swap | yes | pass |
| pool-sys-intersect-solve-3 | Use the graphs of f(x) = 2x and g(x) = x + 3 to solve f(x) = g(x). | sys-intersect-solve | line 1 | arithmetic | yes | pass |
| pool-sys-intersect-solve-4 | Two phones (story; equation The table shows f and g. x: 0, 1, 2, 3, 4; f(x): 2, 5, 8, 11, 14; g(x): 8, 9, 10, 11, 12. For what x is f(x) = g(x)?) | sys-intersect-solve | line 2 | input-output-swap | yes | pass |
| pool-sys-intersect-solve-5 | The table shows f and g. x: 0, 1, 2, 3, 4; f(x): 6, 9, 12, 15, 18; g(x): 10, 9, 8, 7, 6. For what x is f(x) = g(x)? | sys-intersect-solve | line 3 | input-output-swap | yes | pass |
| pool-sys-intersect-solve-6 | The table shows f and g. x: 0, 1, 2, 3, 4; f(x): 0, 3, 6, 9, 12; g(x): 8, 7, 6, 5, 4. For what x is f(x) = g(x)? | sys-intersect-solve | line 3 | input-output-swap | yes | pass |
| pool-sys-intersect-solve-7 | A head start (story; equation Use the graphs of f(x) = 6x and g(x) = 4x + 12 to solve f(x) = g(x).) | sys-intersect-solve | line 2 | input-output-swap | yes | pass |
| pool-sys-intersect-solve-8 | Use the graphs of f(x) = \|x\| + 1 and g(x) = 3 to solve f(x) = g(x). | sys-intersect-solve | line 3 | input-output-swap | yes | pass |
| pool-sys-intersect-solve-9 | Use the graphs of f(x) = \|x\| + 1 and g(x) = 4 to solve f(x) = g(x). | sys-intersect-solve | line 3 | input-output-swap | yes | pass |
| pool-func-is-function-1 | Is this relation a function? {(6, 18), (7, 18), (2, 13), (0, 9)} | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-2 | Does each input have just one output? {(7, 9), (2, 4), (9, 8), (2, 6)} | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-3 | Classify the relation {(12, 11), (11, 3), (7, 6), (4, 14)} as a function or not a function | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-4 | Is this relation a function? x: 0, 3, 8, 10; y: 1, 1, 20, 9 | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-5 | Does each input have just one output? x: 0, 2, 10, 11; y: 16, 4, 2, 2 | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-6 | Classify the relation x: 1, 1, 2, 5, 9, 10; y: 15, 2, 11, 11, 8, 16 as a function or not a function | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-7 | Locker list (story; equation Is this relation a function? {(15, 315), (18, 320), (13, 316), (16, 318), (18, 306)}) | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-8 | Locker list (story; equation Is this relation a function? {(15, 320), (19, 306), (18, 308), (17, 320)}) | func-is-function | line 1 | other | yes | pass |
| pool-func-is-function-9 | Lap times (story; equation Does each input have just one output? {(5, 60), (11, 67), (8, 55), (11, 58), (10, 58)}) | func-is-function | line 1 | other | yes | pass |
| pool-func-interpret-notation-1 | A fish tank (story; equation What does g(4) = 25 mean? (A) the tank fills 25 gallons every 4 minutes (B) after 25 minutes, the tank holds 4 gallons (C) the tank holds 29 gallons after a while (D) after 4 minutes, the tank holds 25 gallons [es] ¿Qué significa g(4) = 25? (A) la pecera se llena 25 galones cada 4 minutos (B) después de 25 minutos, la pecera tiene 4 galones (C) la pecera tiene 29 galones después de un rato (D) después de 4 minutos, la pecera tiene 25 galones [key D] [skill func-interpret-notation] [tag B input-output-swap]) | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-2 | s(x) is the dollars Omar has saved after x weeks. What does s(7) = 78 mean? (A) after 7 weeks, Omar has saved 78 dollars (B) after 85 weeks, Omar has saved 78 dollars (C) Omar saves 78 dollars every 7 weeks (D) after 78 weeks, Omar has saved 7 dollars [es] s(x) son los dólares que Omar ha ahorrado después de x semanas. ¿Qué significa s(7) = 78? (A) después de 7 semanas, Omar ha ahorrado 78 dólares (B) después de 85 semanas, Omar ha ahorrado 78 dólares (C) Omar ahorra 78 dólares cada 7 semanas (D) después de 78 semanas, Omar ha ahorrado 7 dólares [key A] [skill func-interpret-notation] [tag D input-output-swap] | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-3 | w(n) is the gallons of water in a tub after n minutes. What does w(0) = 33 mean? (A) after 34 minutes, the tub holds 33 gallons (B) after 0 minutes, the tub holds 33 gallons (C) after 33 minutes, the tub holds 0 gallons (D) the tub fills 33 gallons every minute [es] w(n) son los galones de agua en una tina después de n minutos. ¿Qué significa w(0) = 33? (A) después de 34 minutos, la tina tiene 33 galones (B) después de 0 minutos, la tina tiene 33 galones (C) después de 33 minutos, la tina tiene 0 galones (D) la tina se llena 33 galones cada minuto [key B] [skill func-interpret-notation] [tag C input-output-swap] | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-4 | A bike trip (story; equation Which statement says that after 2 hours he has gone 14 miles? (A) m(2) = 28 (B) m(14) = 2 (C) m(2) = 14 (D) m(16) = 14 [es] ¿Qué expresión dice que después de 2 horas ha recorrido 14 millas? (A) m(2) = 28 (B) m(14) = 2 (C) m(2) = 14 (D) m(16) = 14 [key C] [skill func-interpret-notation] [tag B input-output-swap]) | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-5 | s(x) is the dollars Omar has saved after x weeks. What does s(40) = 12 mean? (A) after 52 weeks, Omar has saved 12 dollars (B) after 12 weeks, Omar has saved 40 dollars (C) after 40 weeks, Omar has saved 12 dollars (D) Omar saves 12 dollars every 40 weeks [es] s(x) son los dólares que Omar ha ahorrado después de x semanas. ¿Qué significa s(40) = 12? (A) después de 52 semanas, Omar ha ahorrado 12 dólares (B) después de 12 semanas, Omar ha ahorrado 40 dólares (C) después de 40 semanas, Omar ha ahorrado 12 dólares (D) Omar ahorra 12 dólares cada 40 semanas [key C] [skill func-interpret-notation] [tag B input-output-swap] | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-6 | w(n) is the gallons of water in a tub after n minutes. Which statement says that after 6 minutes, the tub holds 68 gallons? (A) w(6) = 68 (B) w(74) = 68 (C) w(6) = 74 (D) w(68) = 6 [es] w(n) son los galones de agua en una tina después de n minutos. ¿Qué expresión dice que después de 6 minutos, la tina tiene 68 galones? (A) w(6) = 68 (B) w(74) = 68 (C) w(6) = 74 (D) w(68) = 6 [key A] [skill func-interpret-notation] [tag D input-output-swap] | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-7 | Concert tickets (story; equation What does T(47) = 564 mean? (A) selling 47 tickets makes 611 dollars (B) each ticket costs 564 dollars (C) selling 564 tickets makes 47 dollars (D) selling 47 tickets makes 564 dollars [es] ¿Qué significa T(47) = 564? (A) vender 47 boletos deja 611 dólares (B) cada boleto cuesta 564 dólares (C) vender 564 boletos deja 47 dólares (D) vender 47 boletos deja 564 dólares [key D] [skill func-interpret-notation] [tag C input-output-swap]) | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-8 | w(n) is the gallons of water in a tub after n minutes. What do w(3) = 28 and w(6) = 55 tell you? (A) the output grew by 3 from input 28 to input 55 (B) the output grew by 27 from input 3 to input 6 (C) the output stayed at 28 from input 3 to input 6 (D) the output grew by 83 from input 3 to input 6 [es] w(n) son los galones de agua en una tina después de n minutos. ¿Qué te dicen w(3) = 28 y w(6) = 55? (A) la salida creció 3 de la entrada 28 a la entrada 55 (B) la salida creció 27 de la entrada 3 a la entrada 6 (C) la salida se quedó en 28 de la entrada 3 a la entrada 6 (D) la salida creció 83 de la entrada 3 a la entrada 6 [key B] [skill func-interpret-notation] [tag A input-output-swap] | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-interpret-notation-9 | w(n) is the gallons of water in a tub after n minutes. What does w(0) = 29 mean? (A) after 0 minutes, the tub holds 29 gallons (B) the tub fills 29 gallons every minute (C) after 29 minutes, the tub holds 0 gallons (D) after 30 minutes, the tub holds 29 gallons [es] w(n) son los galones de agua en una tina después de n minutos. ¿Qué significa w(0) = 29? (A) después de 0 minutos, la tina tiene 29 galones (B) la tina se llena 29 galones cada minuto (C) después de 29 minutos, la tina tiene 0 galones (D) después de 30 minutos, la tina tiene 29 galones [key A] [skill func-interpret-notation] [tag C input-output-swap] | func-interpret-notation | line 1 | input-output-swap | yes | pass |
| pool-func-domain-range-1 | A hike (story; equation The graph of f is the segment from (0, 200) to (3, 600), with closed dots at both ends. State the domain and range.) | func-domain-range | line 1 | input-output-swap | yes | pass |
| pool-func-domain-range-2 | The graph shows the points (−3, 2), (−2, −1), (1, −4) and (4, 2). State the domain and range. | func-domain-range | line 1 | input-output-swap | yes | pass |
| pool-func-domain-range-3 | The graph of f is the segment from (−2, 3) to (2, −2), with closed dots at both ends. State the domain and range. | func-domain-range | line 1 | inequality-endpoint | yes | pass |
| pool-func-domain-range-4 | A phone battery (story; equation The graph of f is the segment from (0, 100) to (5, 20), with closed dots at both ends. State the domain and range.) | func-domain-range | line 2 | inequality-endpoint | yes | pass |
| pool-func-domain-range-5 | The graph of f is the segment from (−1, −2) to (4, −3), with a closed dot at (−1, −2) and an open dot at (4, −3). State the domain and range. | func-domain-range | line 2 | inequality-endpoint | yes | pass |
| pool-func-domain-range-6 | The graph of f is the segment from (−1, 1) to (2, 5), with closed dots at both ends. State the domain and range. | func-domain-range | line 1 | input-output-swap | yes | pass |
| pool-func-domain-range-7 | Cooling down (story; equation The graph of f is y = 20(1/2)^x + 3. State the range.) | func-domain-range | line 1 | inequality-endpoint | yes | pass |
| pool-func-domain-range-8 | The graph of f is the parabola y = −(x − 1)² − 5. State the domain and range. | func-domain-range | line 2 | input-output-swap | yes | pass |
| pool-func-domain-range-9 | The graph of f is y = √(x + 4) + 2. State the domain and range. | func-domain-range | line 1 | input-output-swap | yes | pass |
| pool-func-domain-context-1 | A car wash (story; equation Which domain makes sense? (A) the whole numbers from −50 to 50 (B) all the numbers from 0 to 50 (C) the whole numbers from 0 to 50 (D) the whole numbers from 0 to 550 [es] ¿Qué dominio tiene sentido? (A) los números enteros de −50 a 50 (B) todos los números de 0 a 50 (C) los números enteros de 0 a 50 (D) los números enteros de 0 a 550 [key C] [skill func-domain-context] [tag A non-viable-answer] [tag B non-viable-answer] [tag D input-output-swap]) | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-2 | A theater sells tickets for $11 each, and it has 30 seats. Let R(n) = 11n be the money from n tickets. What is a sensible domain? (A) the whole numbers from −30 to 30 (B) all the numbers from 0 to 30 (C) the whole numbers from 0 to 330 (D) the whole numbers from 0 to 30 [es] Un teatro vende boletos a $11 cada uno, y tiene 30 asientos. Sea R(n) = 11n el dinero por n boletos. ¿Cuál es un dominio razonable? (A) los números enteros de −30 a 30 (B) todos los números de 0 a 30 (C) los números enteros de 0 a 330 (D) los números enteros de 0 a 30 [key D] [skill func-domain-context] [tag A non-viable-answer] [tag B non-viable-answer] [tag C input-output-swap] | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-3 | A school orders T-shirts for a club of 70 students. Let c(n) be the cost of n shirts. Which input makes sense? (A) n = 7.5 shirts (B) n = 145 shirts (C) n = 28 shirts (D) n = −28 shirts [es] Una escuela pide camisetas para un club de 70 estudiantes. Sea c(n) el costo de n camisetas. ¿Qué entrada tiene sentido? (A) n = 7.5 camisetas (B) n = 145 camisetas (C) n = 28 camisetas (D) n = −28 camisetas [key C] [skill func-domain-context] [tag A non-viable-answer] [tag B non-viable-answer] [tag D non-viable-answer] | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-4 | A hike (story; equation What is a sensible domain? (A) only the whole numbers from 1 to 5 (B) all the numbers greater than 5 (C) all the numbers from −5 to 5 (D) all the numbers from 0 to 5 [es] ¿Cuál es un dominio razonable? (A) solo los números enteros de 1 a 5 (B) todos los números mayores que 5 (C) todos los números de −5 a 5 (D) todos los números de 0 a 5 [key D] [skill func-domain-context] [tag B non-viable-answer] [tag C non-viable-answer]) | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-5 | A movie lasts 8 minutes. Let s(t) be the scenes shown after t minutes. What is a sensible domain? (A) all the numbers from −8 to 8 (B) only the whole numbers from 1 to 8 (C) all the numbers greater than 8 (D) all the numbers from 0 to 8 [es] Una película dura 8 minutos. Sea s(t) el número de escenas mostradas después de t minutos. ¿Cuál es un dominio razonable? (A) todos los números de −8 a 8 (B) solo los números enteros de 1 a 8 (C) todos los números mayores que 8 (D) todos los números de 0 a 8 [key D] [skill func-domain-context] [tag A non-viable-answer] [tag C non-viable-answer] | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-6 | A bus holds 120 riders, and each ride costs $3. Let R(n) = 3n be the money from n riders. What is a sensible domain? (A) all the numbers from 0 to 120 (B) the whole numbers from 0 to 360 (C) the whole numbers from 0 to 120 (D) the whole numbers from −120 to 120 [es] Un autobús lleva 120 pasajeros, y cada viaje cuesta $3. Sea R(n) = 3n el dinero por n pasajeros. ¿Cuál es un dominio razonable? (A) todos los números de 0 a 120 (B) los números enteros de 0 a 360 (C) los números enteros de 0 a 120 (D) los números enteros de −120 a 120 [key C] [skill func-domain-context] [tag A non-viable-answer] [tag B input-output-swap] [tag D non-viable-answer] | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-7 | A garden fence (story; equation What is a sensible domain? (A) only the whole numbers from 1 to 8 (B) all the numbers from 0 to 32 (C) all the numbers from −8 to 8 (D) all the numbers from 0 to 8 [es] ¿Cuál es un dominio razonable? (A) solo los números enteros de 1 a 8 (B) todos los números de 0 a 32 (C) todos los números de −8 a 8 (D) todos los números de 0 a 8 [key D] [skill func-domain-context] [tag B non-viable-answer] [tag C non-viable-answer]) | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-8 | A school orders T-shirts for a club of 60 students. Let c(n) be the cost of n shirts. Which input makes sense? (A) n = 42 shirts (B) n = −42 shirts (C) n = 94 shirts (D) n = 7.5 shirts [es] Una escuela pide camisetas para un club de 60 estudiantes. Sea c(n) el costo de n camisetas. ¿Qué entrada tiene sentido? (A) n = 42 camisetas (B) n = −42 camisetas (C) n = 94 camisetas (D) n = 7.5 camisetas [key A] [skill func-domain-context] [tag B non-viable-answer] [tag C non-viable-answer] [tag D non-viable-answer] | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-domain-context-9 | A movie lasts 4 minutes. Let s(t) be the scenes shown after t minutes. What is a sensible domain? (A) all the numbers from 0 to 4 (B) all the numbers from −4 to 4 (C) only the whole numbers from 1 to 4 (D) all the numbers greater than 4 [es] Una película dura 4 minutos. Sea s(t) el número de escenas mostradas después de t minutos. ¿Cuál es un dominio razonable? (A) todos los números de 0 a 4 (B) todos los números de −4 a 4 (C) solo los números enteros de 1 a 4 (D) todos los números mayores que 4 [key A] [skill func-domain-context] [tag B non-viable-answer] [tag D non-viable-answer] | func-domain-context | line 1 | non-viable-answer | yes | pass |
| pool-func-intercepts-sign-1 | A drone flight (story; equation The graph of f is the parabola y = −x² + 4x. Find the zeros and the y-intercept.) | func-intercepts-sign | line 1 | intercept-axis-swap | yes | pass |
| pool-func-intercepts-sign-2 | The graph of f is the line y = 3x + 15. Find the x-intercept and the y-intercept. | func-intercepts-sign | line 1 | intercept-axis-swap | yes | pass |
| pool-func-intercepts-sign-3 | The graph of f is the line y = 2x − 4. Find the x-intercept and the y-intercept. | func-intercepts-sign | line 1 | intercept-axis-swap | yes | pass |
| pool-func-intercepts-sign-4 | A lemonade stand (story; equation The graph of f is the line y = 5x − 30. Find the x-intercept and the y-intercept.) | func-intercepts-sign | line 1 | intercept-axis-swap | yes | pass |
| pool-func-intercepts-sign-5 | The graph of f is the parabola y = x² + x − 12. Where is f positive? | func-intercepts-sign | line 2 | inequality-endpoint | yes | pass |
| pool-func-intercepts-sign-6 | The graph of f is the parabola y = −x² + 9. Find the zeros and the y-intercept. | func-intercepts-sign | line 2 | intercept-axis-swap | yes | pass |
| pool-func-intercepts-sign-7 | A dive (story; equation The graph of f is the parabola y = −x² + 4x + 5. Where is f positive?) | func-intercepts-sign | line 2 | inequality-endpoint | yes | pass |
| pool-func-intercepts-sign-8 | The graph of f is the parabola y = −2x² + 2x + 4. Where is f negative? | func-intercepts-sign | line 2 | other | yes | pass |
| pool-func-intercepts-sign-9 | The graph of f is the parabola y = −2x² + 32. Where is f positive? | func-intercepts-sign | line 2 | other | yes | pass |
| pool-func-increase-decrease-1 | A thrown ball (story; equation The graph of f is the parabola y = −(x − 4)² + 11 for 0 ≤ x ≤ 8. Where is f increasing, and what is its maximum?) | func-increase-decrease | line 1 | interval-uses-y | yes | pass |
| pool-func-increase-decrease-2 | The graph of f is the parabola y = (x − 4)² + 1. Where is f decreasing? | func-increase-decrease | line 2 | interval-uses-y | yes | pass |
| pool-func-increase-decrease-3 | The graph of f is the parabola y = −(x + 4)² − 3. Where is f increasing? | func-increase-decrease | line 2 | interval-uses-y | yes | pass |
| pool-func-increase-decrease-4 | A swing (story; equation The graph of f is y = \|x − 3\| + 1. Where is f decreasing, and what is its minimum?) | func-increase-decrease | line 2 | input-output-swap | yes | pass |
| pool-func-increase-decrease-5 | The graph of f is y = \|x − 3\| + 4. Where is f decreasing, and what is its minimum? | func-increase-decrease | line 2 | input-output-swap | yes | pass |
| pool-func-increase-decrease-6 | The graph of f is the parabola y = −(x − 4)² − 1. Where is f decreasing, and what is its maximum? | func-increase-decrease | line 2 | interval-uses-y | yes | pass |
| pool-func-increase-decrease-7 | A model rocket (story; equation The graph of f is the parabola y = −(x − 6)² + 64 for 0 ≤ x ≤ 12. Where is f decreasing, and what is its maximum?) | func-increase-decrease | line 2 | input-output-swap | yes | pass |
| pool-func-increase-decrease-8 | The graph of f is the parabola y = −(x − 4)² + 7 for 2 ≤ x ≤ 5. Where is f increasing, and what is its maximum? | func-increase-decrease | line 1 | interval-uses-y | yes | pass |
| pool-func-increase-decrease-9 | The graph of f is the parabola y = 3(x − 3)² + 1. Where is f increasing, and what is its minimum? | func-increase-decrease | line 2 | coordinates-swapped | yes | pass |
| pool-func-graph-story-1 | A draining tank (story; equation Which graph shows y = 16 − 4x for 0 ≤ x ≤ 4? A: the segment from (0, 16) to (3, 0), with closed dots at both ends. B: the segment from (0, 0) to (4, 16), with closed dots at both ends. C: the segment from (0, 16) to (4, 0), with closed dots at both ends.) | func-graph-story | line 1 | other | yes | pass |
| pool-func-graph-story-2 | Which graph shows y = 2x + 5? A: the line through (0, 5) and (2, 6). B: the line through (0, 5) and (1, 7). C: the line through (5, 0) and (6, 2). | func-graph-story | line 1 | other | yes | pass |
| pool-func-graph-story-3 | Sketch y = 18 − 3x for 0 ≤ x ≤ 4. | func-graph-story | line 2 | other | yes | pass |
| pool-func-graph-story-4 | A bike ride (story; equation Sketch y = 4x for 0 ≤ x ≤ 5.) | func-graph-story | line 2 | coordinates-swapped | yes | pass |
| pool-func-graph-story-5 | Which graph shows y = 15 − 3x for 0 ≤ x ≤ 5? A: the segment from (0, 15) to (5, 0), with closed dots at both ends. B: the segment from (0, 0) to (5, 15), with closed dots at both ends. C: the segment from (0, 15) to (4, 0), with closed dots at both ends. | func-graph-story | line 1 | other | yes | pass |
| pool-func-graph-story-6 | Sketch f(x) = 2x for 0 ≤ x ≤ 2 and f(x) = 4 for 2 < x ≤ 4. | func-graph-story | line 2 | coordinates-swapped | yes | pass |
| pool-func-graph-story-7 | A savings jar (story; equation Which graph shows y = 3x + 5? A: the line through (0, 5) and (1, 8). B: the line through (5, 0) and (6, 3). C: the line through (0, 5) and (3, 6).) | func-graph-story | line 1 | other | yes | pass |
| pool-func-graph-story-8 | Which graph shows y = −4x + 6? A: the line through (0, 6) and (−4, 7). B: the line through (0, 6) and (1, 2). C: the line through (6, 0) and (7, −4). | func-graph-story | line 1 | other | yes | pass |
| pool-func-graph-story-9 | Sketch y = 60 − 4x for 0 ≤ x ≤ 3. | func-graph-story | line 2 | arithmetic | yes | pass |
| pool-func-compare-1 | Two gyms (story; equation f(x) = 25x + 40, and the table shows g: x: 0, 1, 2; g(x): 10, 40, 70. Which function has the greater y-intercept?) | func-compare | line 3 | compare-wrong-feature | yes | pass |
| pool-func-compare-2 | f(x) = 4x + 4, and the table shows g: x: 0, 1, 2; g(x): 8, 11, 14. Which function has the greater y-intercept? | func-compare | line 3 | compare-wrong-feature | yes | pass |
| pool-func-compare-3 | f(x) = 6x, and the table shows g: x: 0, 1, 2; g(x): 2, 5, 8. Which function has the greater rate of change? | func-compare | line 2 | compare-wrong-feature | yes | pass |
| pool-func-compare-4 | Two runners (story; equation f(x) = 5x + 20, and the graph of g is the line through (0, 0) and (2, 12). Which function has the greater rate of change?) | func-compare | line 2 | compare-wrong-feature | yes | pass |
| pool-func-compare-5 | f(x) = 2x + 2, and the graph of g is the line through (0, 0) and (2, 8). Which function has the greater rate of change? | func-compare | line 3 | compare-wrong-feature | yes | pass |
| pool-func-compare-6 | f(x) = 3x + 2, and the table shows g: x: 0, 1, 2; g(x): 7, 11, 15. How much greater is the y-intercept of g than the y-intercept of f? | func-compare | line 3 | arithmetic | yes | pass |
| pool-func-compare-7 | Two plants (story; equation f(x) = 4x + 3, and the table shows g: x: 0, 1, 2; g(x): 6, 9, 12. How much greater is the y-intercept of g than the y-intercept of f?) | func-compare | line 1 | arithmetic | yes | pass |
| pool-func-compare-8 | f(x) = 4x + 2, and the table shows g: x: 0, 1, 2; g(x): −3, −2, −1. Which function has the greater value at x = 4? | func-compare | line 3 | other | yes | pass |
| pool-func-compare-9 | f(x) = −(x + 3)² + 3, and the graph of g is the parabola with vertex (2, 5) through (3, 4). Which function has the greater maximum? | func-compare | line 2 | arithmetic | yes | pass |
| pool-func-graph-abs-sqrt-1 | A skate ramp (story; equation Graph y = \|x − 4\| + 3.) | func-graph-abs-sqrt | line 1 | shift-direction | yes | pass |
| pool-func-graph-abs-sqrt-2 | Graph f(x) = \|x + 5\| − 4. | func-graph-abs-sqrt | line 1 | shift-direction | yes | pass |
| pool-func-graph-abs-sqrt-3 | Graph f(x) = \|x − 1\| − 3. | func-graph-abs-sqrt | line 2 | coordinates-swapped | yes | pass |
| pool-func-graph-abs-sqrt-4 | A fountain (story; equation Graph y = √x + 3.) | func-graph-abs-sqrt | line 2 | arithmetic | yes | pass |
| pool-func-graph-abs-sqrt-5 | Graph f(x) = √(x + 1) − 1. | func-graph-abs-sqrt | line 1 | shift-direction | yes | pass |
| pool-func-graph-abs-sqrt-6 | Graph f(x) = −\|x − 3\| + 2. | func-graph-abs-sqrt | line 2 | sign-slip | yes | pass |
| pool-func-graph-abs-sqrt-7 | A light beam (story; equation Graph y = 3\|x − 4\|.) | func-graph-abs-sqrt | line 1 | coordinates-swapped | yes | pass |
| pool-func-graph-abs-sqrt-8 | Graph f(x) = 2\|x + 4\| + 2. | func-graph-abs-sqrt | line 1 | shift-direction | yes | pass |
| pool-func-graph-abs-sqrt-9 | Graph f(x) = 2√(x + 4) − 4. | func-graph-abs-sqrt | line 2 | arithmetic | yes | pass |
| pool-func-piecewise-graph-1 | Parking (story; equation Graph f(x) = 4 for 0 < x ≤ 1 and f(x) = 7 for 1 < x ≤ 2.) | func-piecewise-graph | line 1 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-2 | Graph f(x) = 2x + 3 for x < 3 and f(x) = −x + 4 for x ≥ 3. | func-piecewise-graph | line 1 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-3 | Graph f(x) = 3x + 3 for x ≤ 3 and f(x) = 0 for x > 3. | func-piecewise-graph | line 2 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-4 | Shipping a box (story; equation Graph f(x) = 7 for 0 < x ≤ 2 and f(x) = 11 for 2 < x ≤ 4.) | func-piecewise-graph | line 2 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-5 | Graph f(x) = 4 for 0 < x ≤ 1 and f(x) = 5 for 1 < x ≤ 2. | func-piecewise-graph | line 3 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-6 | Graph f(x) = 5 for 0 ≤ x < 2 and f(x) = 3 for 2 ≤ x ≤ 4. | func-piecewise-graph | line 1 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-7 | A taxi ride (story; equation Graph f(x) = 5 for 0 < x ≤ 1 and f(x) = 8 for 1 < x ≤ 2 and f(x) = 11 for 2 < x ≤ 3.) | func-piecewise-graph | line 1 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-8 | Graph f(x) = 3 for 0 < x ≤ 1 and f(x) = 4 for 1 < x ≤ 2 and f(x) = 6 for 2 < x ≤ 3. | func-piecewise-graph | line 2 | inequality-endpoint | yes | pass |
| pool-func-piecewise-graph-9 | Graph f(x) = 3x − 2 for x < 2 and f(x) = −2 for x ≥ 2. | func-piecewise-graph | line 2 | arithmetic | yes | pass |
| pool-func-transform-vertical-1 | Two plants (story; equation f(x) = 3x + 5 and g(x) = f(x) + 7. Write g(x).) | func-transform-vertical | line 2 | sign-slip | yes | pass |
| pool-func-transform-vertical-2 | f(x) = 4x − 8 and g(x) = f(x) − 6. Write g(x). | func-transform-vertical | line 2 | sign-slip | yes | pass |
| pool-func-transform-vertical-3 | Simplify g(x) for f(x) = 3x − 9 and g(x) = f(x) + 2 | func-transform-vertical | line 2 | sign-slip | yes | pass |
| pool-func-transform-vertical-4 | Simplify g(x) for f(x) = x² + 2x + 9 and g(x) = f(x) − 3 | func-transform-vertical | line 2 | sign-slip | yes | pass |
| pool-func-transform-vertical-5 | f(x) = −4x − 6 and g(x) = f(x) − 9. Write g(x). | func-transform-vertical | line 2 | sign-slip | yes | pass |
| pool-func-transform-vertical-6 | g(x) = f(x) + 9. How does the graph of g compare to the graph of f? | func-transform-vertical | line 1 | sign-slip | yes | pass |
| pool-func-transform-vertical-7 | A night fare (story; equation f(x) = 3x + 3. If g(x) = f(x) + k and g(8) = 29, find k.) | func-transform-vertical | line 1 | arithmetic | yes | pass |
| pool-func-transform-vertical-8 | f(x) = 5x + 6. If g(x) = f(x) + k and g(1) = 20, find k. | func-transform-vertical | line 1 | arithmetic | yes | pass |
| pool-func-transform-vertical-9 | Simplify g(x) for f(x) = 2x² − x − 9 and g(x) = f(x) − 2 | func-transform-vertical | line 2 | sign-slip | yes | pass |
| pool-func-transform-vertical-10 | Two plants (story; equation f(x) = 4x + 9 and g(x) = f(x) + 2. Write g(x).) | func-transform-vertical | line 2 | sign-slip | yes | pass |
| pool-func-transform-horizontal-1 | Two candles (story; equation f(x) = 36 − 2x and g(x) = f(x − 2). Write g(x).) | func-transform-horizontal | line 2 | distribute-partial | yes | pass |
| pool-func-transform-horizontal-2 | f(x) = 5x + 5 and g(x) = f(x − 4). Write g(x). | func-transform-horizontal | line 1 | shift-direction | yes | pass |
| pool-func-transform-horizontal-3 | Simplify g(x) for f(x) = 3x − 6 and g(x) = f(x − 4) | func-transform-horizontal | line 2 | distribute-partial | yes | pass |
| pool-func-transform-horizontal-4 | Simplify g(x) for f(x) = x² − 8 and g(x) = f(x + 2) | func-transform-horizontal | line 1 | shift-direction | yes | pass |
| pool-func-transform-horizontal-5 | f(x) = −2x − 6 and g(x) = f(x − 1). Write g(x). | func-transform-horizontal | line 1 | shift-direction | yes | pass |
| pool-func-transform-horizontal-6 | g(x) = f(x + 7). How is the graph of g related to the graph of f? | func-transform-horizontal | line 1 | shift-direction | yes | pass |
| pool-func-transform-horizontal-7 | An early start (story; equation f(x) = 5x + 15 and g(x) = f(x + 3). Write g(x).) | func-transform-horizontal | line 2 | distribute-partial | yes | pass |
| pool-func-transform-horizontal-8 | Simplify g(x) for f(x) = x² + 3x − 9 and g(x) = f(x − 4) | func-transform-horizontal | line 2 | distribute-partial | yes | pass |
| pool-func-transform-horizontal-9 | f(x) = 3x + 5. If g(x) = f(x − k) and g(4) = 11, find k. | func-transform-horizontal | line 2 | distribute-partial | yes | pass |
| pool-func-transform-horizontal-10 | Two candles (story; equation f(x) = 24 − 3x and g(x) = f(x − 3). Write g(x).) | func-transform-horizontal | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-1 | A family plan (story; equation f(x) = 12x + 15 and g(x) = 3f(x). Write g(x).) | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-2 | Simplify g(x) for f(x) = 4x + 7 and g(x) = 3f(x) | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-3 | f(x) = 4x − 1 and g(x) = 6f(x). Write g(x). | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-4 | Simplify g(x) for f(x) = x² + 6x − 9 and g(x) = 4f(x) | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-5 | Simplify g(x) for f(x) = 12x − 6 and g(x) = (1/3)f(x) | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-6 | f(x) = 2x − 4 and g(x) = 2f(x) + 7. Write g(x). | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-7 | A smaller tank (story; equation f(x) = 4x + 40 and g(x) = (1/2)f(x). Write g(x).) | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-8 | Simplify g(x) for f(x) = x² − 4x + 6 and g(x) = f(3x) | func-transform-stretch | line 2 | sign-slip | yes | pass |
| pool-func-transform-stretch-9 | Simplify g(x) for f(x) = 2x² + 6x + 8 and g(x) = (1/2)f(x) | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-func-transform-stretch-10 | A family plan (story; equation f(x) = 5x + 25 and g(x) = 2f(x). Write g(x).) | func-transform-stretch | line 2 | distribute-partial | yes | pass |
| pool-linf-slope-graph-1 | A growing plant (story; equation The graph shows the line through (0, 5) and (3, 14). What is its slope?) | linf-slope-graph | line 1 | slope-flipped | yes | pass |
| pool-linf-slope-graph-2 | The graph shows the line through (1, 3) and (4, 9). What is its slope? | linf-slope-graph | line 1 | slope-flipped | yes | pass |
| pool-linf-slope-graph-3 | The graph shows the line through (−4, 1) and (−1, −5). What is its slope? | linf-slope-graph | line 1 | sign-slip | yes | pass |
| pool-linf-slope-graph-4 | A hike (story; equation The graph shows the line through (0, 300) and (2, 800). What is its slope?) | linf-slope-graph | line 1 | slope-flipped | yes | pass |
| pool-linf-slope-graph-5 | The graph shows the line through (−1, 4) and (2, 6). What is its slope? | linf-slope-graph | line 1 | slope-flipped | yes | pass |
| pool-linf-slope-graph-6 | The graph shows the line through (−1, −4) and (2, −13). What is its slope? | linf-slope-graph | line 1 | slope-flipped | yes | pass |
| pool-linf-slope-graph-7 | Gas in the tank (story; equation The graph shows the line through (0, 40) and (3, 31). What is its slope?) | linf-slope-graph | line 1 | sign-slip | yes | pass |
| pool-linf-slope-graph-8 | The graph shows the line through (−5, −3) and (−3, −10). What is its slope? | linf-slope-graph | line 1 | sign-slip | yes | pass |
| pool-linf-slope-graph-9 | The graph shows the line through (4, −5) and (2, −13). What is its slope? | linf-slope-graph | line 1 | slope-flipped | yes | pass |
| pool-linf-graph-slope-intercept-1 | A phone plan (story; equation Graph y = 4x + 22.) | linf-graph-slope-intercept | line 2 | slope-flipped | yes | pass |
| pool-linf-graph-slope-intercept-2 | Graph y = −2x + 4. | linf-graph-slope-intercept | line 2 | slope-flipped | yes | pass |
| pool-linf-graph-slope-intercept-3 | Graph y = −3x + 1. | linf-graph-slope-intercept | line 2 | sign-slip | yes | pass |
| pool-linf-graph-slope-intercept-4 | A draining tank (story; equation Graph y = −5x + 29.) | linf-graph-slope-intercept | line 2 | sign-slip | yes | pass |
| pool-linf-graph-slope-intercept-5 | Graph y = −(5/4)x − 6. | linf-graph-slope-intercept | line 2 | slope-flipped | yes | pass |
| pool-linf-graph-slope-intercept-6 | Graph x = 7. | linf-graph-slope-intercept | line 1 | coordinates-swapped | yes | pass |
| pool-linf-graph-slope-intercept-7 | Snack money (story; equation Graph 8x + 2y = 24.) | linf-graph-slope-intercept | line 1 | sign-slip | yes | pass |
| pool-linf-graph-slope-intercept-8 | Graph 4x + 2y = −8. | linf-graph-slope-intercept | line 1 | sign-slip | yes | pass |
| pool-linf-graph-slope-intercept-9 | Graph the line through (−4, 5) with slope 2. | linf-graph-slope-intercept | line 1 | slope-flipped | yes | pass |
| pool-linf-interpret-1 | A skate park (story; equation What does the slope mean? (A) the visit lasts 8 hours in all (B) getting in costs $8 before skating (C) each hour adds $8 to the cost (D) each hour adds $20 to the cost [es] ¿Qué significa la pendiente? (A) la visita dura 8 horas en total (B) entrar cuesta $8 antes de patinar (C) cada hora suma $8 al costo (D) cada hora suma $20 al costo [key C] [skill linf-interpret] [tag B rate-start-swap]) | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-2 | A taxi charges y = 4x + 11 dollars for a ride of x miles. What does the slope mean? (A) the cost goes up $11 for each mile (B) the cost is $4 before any miles (C) the cost goes up $4 for each mile (D) the ride is 4 miles long in all [es] Un taxi cobra y = 4x + 11 dólares por un viaje de x millas. ¿Qué significa la pendiente? (A) el costo sube $11 por cada milla (B) el costo es $4 antes de cualquier milla (C) el costo sube $4 por cada milla (D) el viaje mide 4 millas en total [key C] [skill linf-interpret] [tag B rate-start-swap] | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-3 | A tree is y = 6x + 33 feet tall x years after it is planted. What does the y-intercept mean? (A) the tree grows for 33 years in all (B) the tree is 6 feet tall when planted (C) the tree grows 33 feet each year (D) the tree is 33 feet tall when planted [es] Un árbol mide y = 6x + 33 pies de alto x años después de plantarlo. ¿Qué significa el intercepto con el eje y? (A) el árbol crece durante 33 años en total (B) el árbol mide 6 pies al plantarlo (C) el árbol crece 33 pies cada año (D) el árbol mide 33 pies al plantarlo [key D] [skill linf-interpret] [tag C rate-start-swap] | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-4 | Gas in the tank (story; equation What does 13 mean? (A) the tank holds 13 gallons at the start (B) the trip takes 13 hours in all (C) the tank holds 2 gallons at the start (D) the car uses 13 gallons each hour [es] ¿Qué significa 13? (A) el tanque tiene 13 galones al principio (B) el viaje toma 13 horas en total (C) el tanque tiene 2 galones al principio (D) el carro usa 13 galones cada hora [key A] [skill linf-interpret] [tag D rate-start-swap]) | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-5 | A candle is h = 20 − 6t centimeters tall after t hours. What does −6 mean? (A) the candle gets 6 centimeters shorter each hour (B) the candle gets 6 centimeters taller each hour (C) the candle is 6 centimeters tall at the start (D) the candle burns for 6 hours before it is gone [es] Una vela mide h = 20 − 6t centímetros después de t horas. ¿Qué significa −6? (A) la vela se acorta 6 centímetros cada hora (B) la vela crece 6 centímetros cada hora (C) la vela mide 6 centímetros al principio (D) la vela se quema 6 horas hasta acabarse [key A] [skill linf-interpret] [tag C rate-start-swap] | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-6 | A taxi charges y = 5x + 33 dollars for a ride of x miles. What does the slope mean? (A) the cost goes up $5 for each mile (B) the cost goes up $33 for each mile (C) the ride is 5 miles long in all (D) the cost is $5 before any miles [es] Un taxi cobra y = 5x + 33 dólares por un viaje de x millas. ¿Qué significa la pendiente? (A) el costo sube $5 por cada milla (B) el costo sube $33 por cada milla (C) el viaje mide 5 millas en total (D) el costo es $5 antes de cualquier milla [key A] [skill linf-interpret] [tag D rate-start-swap] | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-7 | Filling a pool (story; equation What does 80 mean? (A) the hose adds 500 gallons each minute (B) the pool has 80 gallons at the start (C) the hose adds 80 gallons each minute (D) the pool fills up in 80 minutes [es] ¿Qué significa 80? (A) la manguera agrega 500 galones cada minuto (B) la piscina tiene 80 galones al principio (C) la manguera agrega 80 galones cada minuto (D) la piscina se llena en 80 minutos [key C] [skill linf-interpret] [tag B rate-start-swap]) | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-8 | Kai's savings are y = 27x + 174 dollars after x weeks. What does the point (0, 174) mean? (A) Kai adds 174 dollars to savings each week (B) Kai has 27 dollars before any weeks pass (C) Kai has 174 dollars before any weeks pass (D) Kai has 0 dollars after 174 weeks pass [es] Los ahorros de Kai son y = 27x + 174 dólares después de x semanas. ¿Qué significa el punto (0, 174)? (A) Kai suma 174 dólares a sus ahorros cada semana (B) Kai tiene 27 dólares antes de que pase cualquier semana (C) Kai tiene 174 dólares antes de que pase cualquier semana (D) Kai tiene 0 dólares después de 174 semanas [key C] [skill linf-interpret] [tag A rate-start-swap] [tag D input-output-swap] | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-linf-interpret-9 | A candle is h = 45 − 3t centimeters tall after t hours. What does −3 mean? (A) the candle gets 3 centimeters shorter each hour (B) the candle gets 3 centimeters taller each hour (C) the candle is 3 centimeters tall at the start (D) the candle burns for 3 hours before it is gone [es] Una vela mide h = 45 − 3t centímetros después de t horas. ¿Qué significa −3? (A) la vela se acorta 3 centímetros cada hora (B) la vela crece 3 centímetros cada hora (C) la vela mide 3 centímetros al principio (D) la vela se quema 3 horas hasta acabarse [key A] [skill linf-interpret] [tag C rate-start-swap] | linf-interpret | line 1 | rate-start-swap | yes | pass |
| pool-exp-linear-or-exp-table-1 | A savings jar (story; equation Is the table linear or exponential? x: 0, 1, 2, 3; y: 3, 8, 13, 18) | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-2 | Is the table linear or exponential? x: 0, 1, 2, 3; y: 1, 10, 19, 28 | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-3 | Is the table linear or exponential? x: 0, 1, 2, 3; y: 6, 12, 24, 48 | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-4 | A phone battery (story; equation Is the table linear or exponential? x: 0, 1, 2, 3; y: 96, 48, 24, 12) | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-5 | Is the table linear or exponential? x: 0, 1, 2, 3; y: 34, 28, 22, 16 | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-6 | Is the table linear or exponential? x: 0, 1, 2, 3; y: 8, 4, 2, 1 | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-7 | Counting cells (story; equation Is the table linear or exponential? x: 0, 2, 4, 6; y: 16, 23, 30, 37) | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-8 | Are the points linear or exponential? (4, 7), (9, 12), (14, 17), (19, 22) | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-table-9 | Are the points linear or exponential? (3, 2), (5, 8), (7, 32), (9, 128) | exp-linear-or-exp-table | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-1 | Lilies on a pond (story; equation A pond has 5 water lilies. The number of lilies doubles each week. Is the growth linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-2 | Splitting cells (story; equation A dish starts with 25 yeast cells. The number of cells doubles every hour. Is the growth linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-3 | A growing puppy (story; equation A puppy weighs 5 pounds. It gains 2 pounds each month. Is the growth linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-4 | A draining tank (story; equation A water tank holds 560 liters. It loses 25 liters each hour. Is the change linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-5 | A bus pass (story; equation A monthly bus pass costs $33 this year. The price rises $1 each year. Is the change linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-6 | A used car (story; equation A car costs $21000 new. It loses 10% of its value each year. Is the change linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-7 | A savings account (story; equation Ana puts $600 in a bank account. The account earns 4% interest each year, and she adds nothing else. Is the growth linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-8 | Medicine in the body (story; equation A patient takes 200 mg of a medicine. Every 6 hours, half of what is left is gone. Is the change linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-linear-or-exp-context-9 | A taxi ride (story; equation A taxi ride starts at $3. Then the taxi charges $3 for each mile. Is the cost of a ride linear or exponential?) | exp-linear-or-exp-context | line 1 | add-vs-multiply | yes | pass |
| pool-exp-graph-1 | Growing bacteria (story; equation Graph y = 5(2)^x.) | exp-graph | line 2 | add-vs-multiply | yes | pass |
| pool-exp-graph-2 | Graph y = 3^x. | exp-graph | line 3 | add-vs-multiply | yes | pass |
| pool-exp-graph-3 | Graph y = 4(2)^x. | exp-graph | line 1 | intercept-axis-swap | yes | pass |
| pool-exp-graph-4 | A car loses value (story; equation Graph y = 16(1/2)^x.) | exp-graph | line 2 | add-vs-multiply | yes | pass |
| pool-exp-graph-5 | Graph y = 4(1/2)^x. | exp-graph | line 3 | add-vs-multiply | yes | pass |
| pool-exp-graph-6 | Graph y = 6(3)^x. | exp-graph | line 2 | add-vs-multiply | yes | pass |
| pool-exp-graph-7 | Money that triples (story; equation Graph y = 100(3)^x.) | exp-graph | line 2 | add-vs-multiply | yes | pass |
| pool-exp-graph-8 | Graph y = 2^x − 2. | exp-graph | line 2 | other | yes | pass |
| pool-exp-graph-9 | Graph y = 2(2)^x − 5. | exp-graph | line 2 | arithmetic | yes | pass |
| pool-exp-write-points-1 | Write the exponential function through (0, 7) and (1, 42) | exp-write-points | line 2 | add-vs-multiply | yes | pass |
| pool-exp-write-points-2 | Write an exponential function through (0, 9) and (1, 54) | exp-write-points | line 2 | rate-start-swap | yes | pass |
| pool-exp-write-points-3 | Write the exponential function through (0, 6) and (1, 3) | exp-write-points | line 2 | add-vs-multiply | yes | pass |
| pool-exp-write-points-4 | Write an exponential function for the table x: 0, 1, 2, 3; y: 12, 48, 192, 768 | exp-write-points | line 2 | add-vs-multiply | yes | pass |
| pool-exp-write-points-5 | Write an exponential function for the table x: 0, 1, 2, 3; y: 3, 12, 48, 192 | exp-write-points | line 1 | arithmetic | yes | pass |
| pool-exp-write-points-6 | Write an exponential function through (0, 7) and (2, 252) | exp-write-points | line 3 | rate-start-swap | yes | pass |
| pool-exp-write-points-7 | Water in a tank (story; equation An amount of 640 is cut in half every day. Let d be the number of days. Write a function W(d).) | exp-write-points | line 1 | add-vs-multiply | yes | pass |
| pool-exp-write-points-8 | Write an exponential function for the table x: 0, 1, 2, 3; y: 375, 75, 15, 3 | exp-write-points | line 2 | rate-start-swap | yes | pass |
| pool-exp-write-points-9 | Write an exponential function through (0, 200) and (2, 8) | exp-write-points | line 3 | add-vs-multiply | yes | pass |
| pool-exp-write-points-10 | Bacteria in a dish (story; equation An amount of 4 triples every hour. Let h be the number of hours. Write a function B(h).) | exp-write-points | line 1 | add-vs-multiply | yes | pass |
| pool-exp-write-points-11 | A garden club (story; equation A count of 600 grows by 4% every month. Let t be the number of months. Write a function M(t).) | exp-write-points | line 2 | growth-factor-rate | yes | pass |
| pool-exp-compare-growth-1 | Two cultures (story; equation Which dish has more cells after 12 hours? (A) Dish 2, because doubling soon passes adding (B) Neither, because the two dishes stay equal (C) Dish 1, because it has more cells at first (D) Dish 1, because 52 cells beats doubling 10 [es] ¿Qué plato tiene más células después de 12 horas? (A) el plato 2, porque duplicar pronto supera a sumar (B) ninguno, porque los dos platos quedan iguales (C) el plato 1, porque tiene más células al principio (D) el plato 1, porque 52 células le gana a duplicar 10 [key A] [skill exp-compare-growth] [tag C early-values-only] [tag D early-values-only]) | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-2 | Mia's savings start at $19 and grow by $35 each week. Leo's savings start at $3 and double each week. Whose savings are larger after week 11? (A) Mia's, because adding $35 beats starting at $3 (B) Leo's, because the amount that doubles passes the other (C) Neither, because both amounts go up each week (D) Mia's, because Mia has more in the first weeks [es] Los ahorros de Mia empiezan en $19 y crecen $35 cada semana. Los ahorros de Leo empiezan en $3 y se duplican cada semana. ¿Quién tiene más ahorros después de la semana 11? (A) los de Mia, porque sumar $35 le gana a empezar con $3 (B) los de Leo, porque la cantidad que se duplica pasa a la otra (C) Ninguno, porque las dos cantidades suben cada semana (D) los de Mia, porque Mia tiene más en las primeras semanas [key B] [skill exp-compare-growth] [tag A early-values-only] [tag D early-values-only] | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-3 | Mia's savings start at $9 and grow by $50 each week. Leo's savings start at $1 and double each week. Whose savings are larger after week 13? (A) Mia's, because Mia has more in the first weeks (B) Leo's, because the amount that doubles passes the other (C) Neither, because both amounts go up each week (D) Mia's, because adding $50 beats starting at $1 [es] Los ahorros de Mia empiezan en $9 y crecen $50 cada semana. Los ahorros de Leo empiezan en $1 y se duplican cada semana. ¿Quién tiene más ahorros después de la semana 13? (A) los de Mia, porque Mia tiene más en las primeras semanas (B) los de Leo, porque la cantidad que se duplica pasa a la otra (C) Ninguno, porque las dos cantidades suben cada semana (D) los de Mia, porque sumar $50 le gana a empezar con $1 [key B] [skill exp-compare-growth] [tag A early-values-only] [tag D early-values-only] | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-4 | Two videos (story; equation Which video has more views on day 11? (A) Neither, since the two videos stay equal (B) Video 2, since doubling soon passes adding (C) Video 1, since 600 a day beats doubling 5 (D) Video 1, since it has more views at first [es] ¿Qué video tiene más vistas el día 11? (A) ninguno, porque los dos videos quedan iguales (B) el video 2, porque duplicar pronto supera a sumar (C) el video 1, porque 600 al día le gana a duplicar 5 (D) el video 1, porque tiene más vistas al principio [key B] [skill exp-compare-growth] [tag C early-values-only] [tag D early-values-only]) | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-5 | For x = 0, 1, 2, 3, f(x) is 10, 67, 124, 181 and g(x) is 3, 6, 12, 24. The patterns go on. Which is greater at x = 12? (A) g(x), since it is multiplied by 2 each time (B) f(x), since it goes up by 57 each time (C) neither, since they will be equal by then (D) f(x), since it is greater for the first values [es] Para x = 0, 1, 2, 3, f(x) es 10, 67, 124, 181 y g(x) es 3, 6, 12, 24. Los patrones siguen. ¿Cuál es mayor en x = 12? (A) g(x), porque se multiplica por 2 cada vez (B) f(x), porque sube 57 cada vez (C) ninguna, porque para entonces serán iguales (D) f(x), porque es mayor en los primeros valores [key A] [skill exp-compare-growth] [tag B early-values-only] [tag D early-values-only] | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-6 | Nora's savings start at $7 and grow by $31 each week. Sol's savings start at $2 and double each week. Whose savings are larger after week 10? (A) Nora's, because Nora has more in the first weeks (B) Sol's, because the amount that doubles passes the other (C) Nora's, because adding $31 beats starting at $2 (D) Neither, because both amounts go up each week [es] Los ahorros de Nora empiezan en $7 y crecen $31 cada semana. Los ahorros de Sol empiezan en $2 y se duplican cada semana. ¿Quién tiene más ahorros después de la semana 10? (A) los de Nora, porque Nora tiene más en las primeras semanas (B) los de Sol, porque la cantidad que se duplica pasa a la otra (C) los de Nora, porque sumar $31 le gana a empezar con $2 (D) Ninguno, porque las dos cantidades suben cada semana [key B] [skill exp-compare-growth] [tag A early-values-only] [tag C early-values-only] | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-7 | Two job offers (story; equation Which job pays more on day 14? (A) Job 1, because it pays more in the first days (B) Neither, because both pay the same by then (C) Job 1, because $70 is far more than 1 cent (D) Job 2, because its daily pay keeps doubling [es] ¿Qué trabajo paga más el día 14? (A) el trabajo 1, porque paga más los primeros días (B) ninguno, porque los dos pagan lo mismo para entonces (C) el trabajo 1, porque $70 es mucho más que 1 centavo (D) el trabajo 2, porque su pago diario se sigue duplicando [key D] [skill exp-compare-growth] [tag A early-values-only] [tag C early-values-only]) | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-8 | Compare f(x) = 80x and g(x) = 2^x for x ≥ 1. Which statement is true? (A) g(x) is greater for every value of x (B) g(x) is less at first, but later it is greater (C) f(x) is greater at first, so it stays greater (D) f(x) and g(x) are equal for every x [es] Compara f(x) = 80x y g(x) = 2^x para x ≥ 1. ¿Qué afirmación es verdadera? (A) g(x) es mayor para todo valor de x (B) g(x) es menor al principio, pero después es mayor (C) f(x) es mayor al principio, por eso sigue siendo mayor (D) f(x) y g(x) son iguales para todo x [key B] [skill exp-compare-growth] [tag C early-values-only] | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-exp-compare-growth-9 | For x = 0, 1, 2, 3, f(x) is 2, 31, 60, 89 and g(x) is 5, 10, 20, 40. The patterns go on. Which is greater at x = 8? (A) neither, since they will be equal by then (B) f(x), since it goes up by 29 each time (C) f(x), since it is greater for the first values (D) g(x), since it is multiplied by 2 each time [es] Para x = 0, 1, 2, 3, f(x) es 2, 31, 60, 89 y g(x) es 5, 10, 20, 40. Los patrones siguen. ¿Cuál es mayor en x = 8? (A) ninguna, porque para entonces serán iguales (B) f(x), porque sube 29 cada vez (C) f(x), porque es mayor en los primeros valores (D) g(x), porque se multiplica por 2 cada vez [key D] [skill exp-compare-growth] [tag B early-values-only] [tag C early-values-only] | exp-compare-growth | line 1 | early-values-only | yes | pass |
| pool-seq-geom-write-1 | New app users (story; equation Write an explicit formula for the geometric sequence 4, 12, 36, 108, …) | seq-geom-write | line 2 | rate-start-swap | yes | pass |
| pool-seq-geom-write-2 | Write an explicit formula for the geometric sequence 3, 9, 27, 81, … | seq-geom-write | line 2 | add-vs-multiply | yes | pass |
| pool-seq-geom-write-3 | Write an explicit formula for the geometric sequence 10, 50, 250, … | seq-geom-write | line 2 | add-vs-multiply | yes | pass |
| pool-seq-geom-write-4 | A bouncing ball (story; equation Write an explicit formula for the geometric sequence 56, 28, 14, 7, …) | seq-geom-write | line 2 | add-vs-multiply | yes | pass |
| pool-seq-geom-write-5 | Write an explicit formula for the geometric sequence 8, −32, 128, −512, … | seq-geom-write | line 2 | add-vs-multiply | yes | pass |
| pool-seq-geom-write-6 | Write an explicit formula for the geometric sequence 24, 12, 6, 3, … | seq-geom-write | line 2 | rate-start-swap | yes | pass |
| pool-seq-geom-write-7 | A tournament (story; equation Write a recursive formula for the geometric sequence 64, 32, 16, 8, …) | seq-geom-write | line 2 | add-vs-multiply | yes | pass |
| pool-seq-geom-write-8 | Write a recursive formula for the geometric sequence 10, 20, 40, 80, … | seq-geom-write | line 2 | add-vs-multiply | yes | pass |
| pool-seq-geom-write-9 | Write a recursive formula for the geometric sequence 12, 48, 192, 768, … | seq-geom-write | line 2 | rate-start-swap | yes | pass |
| pool-quad-vertex-form-read-1 | A rope bridge (story; equation Find the vertex of y = (x − 4)² + 6) | quad-vertex-form-read | line 1 | vertex-sign | yes | pass |
| pool-quad-vertex-form-read-2 | Find the vertex of y = (x + 5)² + 8 | quad-vertex-form-read | line 1 | vertex-sign | yes | pass |
| pool-quad-vertex-form-read-3 | What is the vertex of f(x) = (x − 5)² + 8? | quad-vertex-form-read | line 1 | sign-slip | yes | pass |
| pool-quad-vertex-form-read-4 | Bake sale profit (story; equation Find the vertex of p(x) = −(x − 7)² + 60) | quad-vertex-form-read | line 1 | vertex-sign | yes | pass |
| pool-quad-vertex-form-read-5 | Find the vertex of y = 3(x − 3)² + 11 | quad-vertex-form-read | line 1 | vertex-sign | yes | pass |
| pool-quad-vertex-form-read-6 | What is the vertex of g(x) = −(x + 5)² − 7? | quad-vertex-form-read | line 1 | sign-slip | yes | pass |
| pool-quad-vertex-form-read-7 | A thrown ball (story; equation Find the vertex of h(t) = −16(t − 3)² + 149, and is it a maximum or a minimum?) | quad-vertex-form-read | line 1 | vertex-sign | yes | pass |
| pool-quad-vertex-form-read-8 | Find the vertex of y = 15 − 5(x − 5)² | quad-vertex-form-read | line 1 | vertex-sign | yes | pass |
| pool-quad-vertex-form-read-9 | What is the vertex of f(x) = 3(x + 9)² − 13, and is it a maximum or a minimum? | quad-vertex-form-read | line 1 | vertex-sign | yes | pass |
| pool-quad-vertex-form-convert-1 | Running a machine (story; equation Write m(x) = x² − 4x + 17 in vertex form) | quad-vertex-form-convert | line 1 | complete-square-unbalanced | yes | pass |
| pool-quad-vertex-form-convert-2 | Rewrite in vertex form: y = x² − 4x + 12 | quad-vertex-form-convert | line 1 | complete-square-unbalanced | yes | pass |
| pool-quad-vertex-form-convert-3 | Write y = x² − 10x + 28 in vertex form | quad-vertex-form-convert | line 1 | complete-square-half | yes | pass |
| pool-quad-vertex-form-convert-4 | A dolphin dive (story; equation Write d(t) = t² − 4t + 2 in vertex form) | quad-vertex-form-convert | line 2 | sign-slip | yes | pass |
| pool-quad-vertex-form-convert-5 | Rewrite in vertex form: y = x² + 14x + 42 | quad-vertex-form-convert | line 2 | sign-slip | yes | pass |
| pool-quad-vertex-form-convert-6 | Write y = x² + 6x + 7 in vertex form | quad-vertex-form-convert | line 2 | sign-slip | yes | pass |
| pool-quad-vertex-form-convert-7 | A ball from a roof (story; equation Write h(t) = −16t² + 32t + 13 in vertex form) | quad-vertex-form-convert | line 2 | complete-square-unbalanced | yes | pass |
| pool-quad-vertex-form-convert-8 | Rewrite in vertex form: f(x) = 3x² − 12x + 4 | quad-vertex-form-convert | line 3 | complete-square-half | yes | pass |
| pool-quad-vertex-form-convert-9 | Write y = −2x² − 12x − 1 in vertex form | quad-vertex-form-convert | line 3 | sign-slip | yes | pass |
| pool-quad-graph-features-1 | A kicked ball (story; equation Graph y = −x² + 8x. Label the vertex, the zeros and the y-intercept.) | quad-graph-features | line 1 | vertex-sign | yes | pass |
| pool-quad-graph-features-2 | Graph y = x² − 2x − 15. Label the vertex, the zeros and the y-intercept. | quad-graph-features | line 1 | vertex-sign | yes | pass |
| pool-quad-graph-features-3 | Graph y = x² − 9. Label the vertex, the zeros and the y-intercept. | quad-graph-features | line 2 | intercept-axis-swap | yes | pass |
| pool-quad-graph-features-4 | A bridge arch (story; equation Graph y = −x² + 9. Label the vertex, the zeros and the y-intercept.) | quad-graph-features | line 1 | intercept-axis-swap | yes | pass |
| pool-quad-graph-features-5 | Graph y = x² − 4x − 5. Label the vertex, the axis of symmetry and the y-intercept. | quad-graph-features | line 1 | vertex-sign | yes | pass |
| pool-quad-graph-features-6 | Graph y = −x² + 4x + 12. Label the vertex, the zeros and the y-intercept. | quad-graph-features | line 3 | intercept-axis-swap | yes | pass |
| pool-quad-graph-features-7 | A water jet (story; equation Graph y = −x² + 4x. Label the vertex, the zeros and the y-intercept.) | quad-graph-features | line 2 | coordinates-swapped | yes | pass |
| pool-quad-graph-features-8 | Graph y = −(x − 1)² + 4. Label the vertex and the y-intercept. | quad-graph-features | line 1 | vertex-sign | yes | pass |
| pool-quad-graph-features-9 | Graph y = 2x² + 8x + 6. Label the vertex, the zeros and the y-intercept. | quad-graph-features | line 1 | vertex-sign | yes | pass |
| pool-quad-interpret-context-1 | A water fountain (story; equation What does the vertex tell you? (A) the water is highest, 66 feet, after 2 seconds (B) the water starts out 66 feet above the ground (C) the water is highest, 2 feet, after 66 seconds (D) the water falls back down after 2 seconds [es] ¿Qué te dice el vértice? (A) el agua está más alta, a 66 pies, a los 2 segundos (B) el agua empieza a 66 pies sobre el suelo (C) el agua está más alta, a 2 pies, a los 66 segundos (D) el agua vuelve a caer a los 2 segundos [key A] [skill quad-interpret-context] [tag C input-output-swap] [tag D intercept-axis-swap]) | quad-interpret-context | line 1 | input-output-swap | yes | pass |
| pool-quad-interpret-context-2 | A ball's height is h(t) = −16t² + 96t + 5 feet after t seconds. Its vertex is (3, 149). What does the vertex mean? (A) the ball is highest, 149 feet, after 3 seconds (B) the ball starts out 149 feet above the ground (C) the ball is highest, 3 feet, after 149 seconds (D) the ball hits the ground after 3 seconds [es] La altura de una pelota es h(t) = −16t² + 96t + 5 pies después de t segundos. Su vértice es (3, 149). ¿Qué significa el vértice? (A) la pelota está más alta, a 149 pies, a los 3 segundos (B) la pelota empieza a 149 pies sobre el suelo (C) la pelota está más alta, a 3 pies, a los 149 segundos (D) la pelota cae al suelo a los 3 segundos [key A] [skill quad-interpret-context] [tag C input-output-swap] [tag D intercept-axis-swap] | quad-interpret-context | line 1 | input-output-swap | yes | pass |
| pool-quad-interpret-context-3 | A ball's height is h(t) = −16t² + 80t + 10 feet after t seconds. What does the y-intercept, 10, mean? (A) the ball goes 10 feet high at the most (B) the ball starts 10 feet above the ground (C) the ball is 10 feet high after 1 second (D) the ball lands on the ground after 10 seconds [es] La altura de una pelota es h(t) = −16t² + 80t + 10 pies después de t segundos. ¿Qué significa el intercepto con el eje y, 10? (A) la pelota sube 10 pies como máximo (B) la pelota empieza a 10 pies sobre el suelo (C) la pelota está a 10 pies después de 1 segundo (D) la pelota cae al suelo a los 10 segundos [key B] [skill quad-interpret-context] [tag D intercept-axis-swap] | quad-interpret-context | line 1 | intercept-axis-swap | yes | pass |
| pool-quad-interpret-context-4 | Pricing a T-shirt (story; equation What does the vertex mean? (A) a price of $700 gives the most profit, $40 (B) a price of $40 gives no profit at all (C) a price of $40 gives the most profit, $700 (D) a price of $40 gives the least profit, $700 [es] ¿Qué significa el vértice? (A) un precio de $700 da la mayor ganancia, $40 (B) un precio de $40 no da ninguna ganancia (C) un precio de $40 da la mayor ganancia, $700 (D) un precio de $40 da la menor ganancia, $700 [key C] [skill quad-interpret-context] [tag A input-output-swap] [tag B intercept-axis-swap]) | quad-interpret-context | line 1 | input-output-swap | yes | pass |
| pool-quad-interpret-context-5 | A rock is thrown from the ground, and h(t) = −16t(t − 2) is its height in feet after t seconds. What does the zero t = 2 mean? (A) the rock rises 2 feet each second (B) the rock is highest after 2 seconds (C) the rock lands on the ground after 2 seconds (D) the rock starts 2 feet above the ground [es] Se lanza una roca desde el suelo, y h(t) = −16t(t − 2) es su altura en pies después de t segundos. ¿Qué significa el cero t = 2? (A) la roca sube 2 pies cada segundo (B) la roca está más alta a los 2 segundos (C) la roca cae al suelo a los 2 segundos (D) la roca empieza a 2 pies sobre el suelo [key C] [skill quad-interpret-context] [tag D intercept-axis-swap] | quad-interpret-context | line 1 | intercept-axis-swap | yes | pass |
| pool-quad-interpret-context-6 | A rock is thrown from the ground, and h(t) = −32t(t − 5) is its height in feet after t seconds. What does the zero t = 5 mean? (A) the rock starts 5 feet above the ground (B) the rock is highest after 5 seconds (C) the rock rises 5 feet each second (D) the rock lands on the ground after 5 seconds [es] Se lanza una roca desde el suelo, y h(t) = −32t(t − 5) es su altura en pies después de t segundos. ¿Qué significa el cero t = 5? (A) la roca empieza a 5 pies sobre el suelo (B) la roca está más alta a los 5 segundos (C) la roca sube 5 pies cada segundo (D) la roca cae al suelo a los 5 segundos [key D] [skill quad-interpret-context] [tag A intercept-axis-swap] | quad-interpret-context | line 1 | intercept-axis-swap | yes | pass |
| pool-quad-interpret-context-7 | A model rocket (story; equation When does the rocket land? (A) at 5 seconds after the launch (B) at −2 and at 5 seconds (C) at 7 seconds after the launch (D) at −2 seconds after the launch [es] ¿Cuándo aterriza el cohete? (A) a los 5 segundos del lanzamiento (B) a los −2 y a los 5 segundos (C) a los 7 segundos del lanzamiento (D) a los −2 segundos del lanzamiento [key A] [skill quad-interpret-context] [tag B non-viable-answer] [tag D non-viable-answer]) | quad-interpret-context | line 1 | non-viable-answer | yes | pass |
| pool-quad-interpret-context-8 | A model for a ball's height has zeros t = −2 and t = 5, with t in seconds after it is thrown. When does the ball hit the ground? (A) at −2 and at 5 seconds (B) at −2 seconds after the throw (C) at 3 seconds after the throw (D) at 5 seconds after the throw [es] Un modelo de la altura de una pelota tiene ceros t = −2 y t = 5, con t en segundos después de lanzarla. ¿Cuándo cae la pelota al suelo? (A) a los −2 y a los 5 segundos (B) a los −2 segundos del lanzamiento (C) a los 3 segundos del lanzamiento (D) a los 5 segundos del lanzamiento [key D] [skill quad-interpret-context] [tag A non-viable-answer] [tag B non-viable-answer] | quad-interpret-context | line 1 | non-viable-answer | yes | pass |
| pool-quad-interpret-context-9 | A rock is thrown from the ground, and h(t) = −32t(t − 2) is its height in feet after t seconds. What does the zero t = 2 mean? (A) the rock is highest after 2 seconds (B) the rock rises 2 feet each second (C) the rock lands on the ground after 2 seconds (D) the rock starts 2 feet above the ground [es] Se lanza una roca desde el suelo, y h(t) = −32t(t − 2) es su altura en pies después de t segundos. ¿Qué significa el cero t = 2? (A) la roca está más alta a los 2 segundos (B) la roca sube 2 pies cada segundo (C) la roca cae al suelo a los 2 segundos (D) la roca empieza a 2 pies sobre el suelo [key C] [skill quad-interpret-context] [tag D intercept-axis-swap] | quad-interpret-context | line 1 | intercept-axis-swap | yes | pass |
| pool-stat-dot-plot-histogram-1 | Pets at home (story; equation Make a dot plot of 1, 0, 6, 1, 4, 6, 1, 2. Find the mode.) | stat-dot-plot-histogram | line 2 | freq-vs-value | yes | pass |
| pool-stat-dot-plot-histogram-2 | Make a dot plot of 3, 6, 7, 3, 3, 2, 3, 6. Find the mode. | stat-dot-plot-histogram | line 2 | freq-vs-value | yes | pass |
| pool-stat-dot-plot-histogram-3 | Make a dot plot of 7, 9, 2, 3, 2, 6, 8, 7. How many values are greater than 3? | stat-dot-plot-histogram | line 2 | histogram-bin-edge | yes | pass |
| pool-stat-dot-plot-histogram-4 | Ages at a party (story; equation Make a histogram of 16, 41, 40, 32, 24, 30, 35, 49, 30 with intervals 10–19, 20–29, 30–39 and 40–49. How many values are in the interval 30–39?) | stat-dot-plot-histogram | line 2 | histogram-bin-edge | yes | pass |
| pool-stat-dot-plot-histogram-5 | Make a histogram of 40, 42, 58, 50, 51, 49, 40, 48 with intervals 30–39, 40–49 and 50–59. How many values are in the interval 40–49? | stat-dot-plot-histogram | line 2 | histogram-bin-edge | yes | pass |
| pool-stat-dot-plot-histogram-6 | Make a dot plot of 5, 10, 14, 6, 5, 9, 9, 3, 16. Find the range. | stat-dot-plot-histogram | line 2 | arithmetic | yes | pass |
| pool-stat-dot-plot-histogram-7 | Test scores (story; equation Make a histogram of 72, 87, 65, 68, 63, 70, 71, 80, 87, 83 with intervals 60–69, 70–79, 80–89 and 90–99. How many values are in the interval 70–79?) | stat-dot-plot-histogram | line 2 | histogram-bin-edge | yes | pass |
| pool-stat-dot-plot-histogram-8 | Make a dot plot of 5, 4, 13, 11, 10, 4, 13, 11, 6, 7. How many values are at least 6? | stat-dot-plot-histogram | line 2 | histogram-bin-edge | yes | pass |
| pool-stat-dot-plot-histogram-9 | Make a dot plot of 12, 6, 14, 8, 17, 8, 6, 4, 18, 4. How many values are at most 6? | stat-dot-plot-histogram | line 2 | histogram-bin-edge | yes | pass |
| pool-stat-five-number-iqr-1 | Bean plants (story; equation Find the interquartile range of 27, 14, 7, 13, 10, 30, 9, 16.) | stat-five-number-iqr | line 3 | iqr-vs-range | yes | pass |
| pool-stat-five-number-iqr-2 | Find the first quartile of 2, 29, 12, 9, 22, 4, 20. | stat-five-number-iqr | line 2 | quartile-include-median | yes | pass |
| pool-stat-five-number-iqr-3 | Find the interquartile range of 3, 2, 9, 23, 14, 7, 4, 10. | stat-five-number-iqr | line 3 | iqr-vs-range | yes | pass |
| pool-stat-five-number-iqr-4 | Minutes of homework (story; equation Find the five-number summary of 22, 27, 36, 23, 58, 14, 55, 37, 34.) | stat-five-number-iqr | line 2 | quartile-include-median | yes | pass |
| pool-stat-five-number-iqr-5 | Find the interquartile range of 5, 19, 32, 38, 22, 28, 16, 6, 24. | stat-five-number-iqr | line 2 | quartile-include-median | yes | pass |
| pool-stat-five-number-iqr-6 | Find the five-number summary of 53, 48, 38, 43, 39, 52, 33, 49, 45. | stat-five-number-iqr | line 2 | quartile-include-median | yes | pass |
| pool-stat-five-number-iqr-7 | Race times (story; equation Find the interquartile range of 24, 58, 26, 59, 52, 53, 56, 43, 25, 50, 20.) | stat-five-number-iqr | line 2 | quartile-include-median | yes | pass |
| pool-stat-five-number-iqr-8 | Find the range and the interquartile range of 18, 47, 41, 30, 45, 17, 36, 12, 26, 15. | stat-five-number-iqr | line 3 | arithmetic | yes | pass |
| pool-stat-five-number-iqr-9 | Find the five-number summary of 41, 80, 83, 66, 65, 87, 88, 35, 59, 31, 55. | stat-five-number-iqr | line 1 | median-unsorted | yes | pass |
| pool-stat-box-plot-1 | Bean plants in a box plot (story; equation Make a box plot of 21, 4, 24, 8, 26, 20, 16, 12. Find the IQR.) | stat-box-plot | line 3 | iqr-vs-range | yes | pass |
| pool-stat-box-plot-2 | Make a box plot of 14, 19, 15, 26, 4, 20, 16. Find the five-number summary. | stat-box-plot | line 2 | quartile-include-median | yes | pass |
| pool-stat-box-plot-3 | Make a box plot of 14, 5, 4, 16, 9, 23, 13, 21. Find the IQR. | stat-box-plot | line 3 | iqr-vs-range | yes | pass |
| pool-stat-box-plot-4 | Homework in a box plot (story; equation Make a box plot of 56, 36, 31, 34, 39, 21, 41, 55, 20. Find the five-number summary.) | stat-box-plot | line 2 | quartile-include-median | yes | pass |
| pool-stat-box-plot-5 | Make a box plot of 19, 27, 21, 18, 34, 8, 23, 13, 35. Find the IQR. | stat-box-plot | line 2 | quartile-include-median | yes | pass |
| pool-stat-box-plot-6 | Make a box plot of 12, 47, 32, 44, 55, 24, 38, 52, 46. Find the five-number summary. | stat-box-plot | line 2 | quartile-include-median | yes | pass |
| pool-stat-box-plot-7 | Race times in a box plot (story; equation Make a box plot of 51, 21, 55, 60, 25, 59, 22, 53, 41, 36, 40. Find the IQR.) | stat-box-plot | line 2 | quartile-include-median | yes | pass |
| pool-stat-box-plot-8 | Make a box plot of 49, 40, 48, 57, 23, 56, 68, 41, 63, 67. Find the range and the interquartile range. | stat-box-plot | line 3 | arithmetic | yes | pass |
| pool-stat-box-plot-9 | Make a box plot of 69, 58, 65, 22, 67, 71, 24, 80, 72, 35, 23. Find the five-number summary. | stat-box-plot | line 1 | median-unsorted | yes | pass |
| pool-stat-std-dev-1 | Quiz scores (story; equation Find the sample standard deviation of 9, 4, 5, 8, 5. Round to the nearest tenth.) | stat-std-dev | line 2 | population-sd | yes | pass |
| pool-stat-std-dev-2 | Find the sample standard deviation of 11, 15, 13, 9, 3. Round to the nearest tenth. | stat-std-dev | line 2 | population-sd | yes | pass |
| pool-stat-std-dev-3 | Find the population standard deviation of 6, 3, 18, 11, 11. Round to the nearest tenth. | stat-std-dev | line 2 | population-sd | yes | pass |
| pool-stat-std-dev-4 | Miles walked (story; equation Find the sample standard deviation of 6, 7, 7, 8, 11, 3. Round to the nearest hundredth.) | stat-std-dev | line 3 | rounding-precision | yes | pass |
| pool-stat-std-dev-5 | Find the sample standard deviation of 11, 7, 19, 13, 10, 6. Round to the nearest hundredth. | stat-std-dev | line 3 | rounding-precision | yes | pass |
| pool-stat-std-dev-6 | Find the population standard deviation of 24, 15, 18, 30, 22, 29. Round to the nearest hundredth. | stat-std-dev | line 2 | population-sd | yes | pass |
| pool-stat-std-dev-7 | Waiting for the bus (story; equation Find the sample standard deviation of 16, 6, 12, 13, 2, 7, 14. Round to the nearest hundredth.) | stat-std-dev | line 2 | population-sd | yes | pass |
| pool-stat-std-dev-8 | Find the sample standard deviation of 24, 23, 32, 12, 21, 21, 14. Round to the nearest hundredth. | stat-std-dev | line 2 | arithmetic | yes | pass |
| pool-stat-std-dev-9 | Find the population standard deviation of 22, 30, 53, 58, 37, 38, 32, 38. Round to the nearest hundredth. | stat-std-dev | line 3 | population-sd | yes | pass |
| pool-stat-shape-center-1 | Quiz scores (story; equation The data is 2, 8, 7, 7, 9, 7. Which center is best, the mean or the median?) | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-2 | The data is 11, 60, 9, 10, 7, 11. Which center is best, the mean or the median? | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-3 | The data is 19, 22, 24, 26, 29. Which center is best, the mean or the median? | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-4 | Minutes to school (story; equation The data is 28, 28, 32, 36, 24, 32, 30. Which center is best, the mean or the median?) | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-5 | Which measure of center fits the data 46, 48, 42, 53, 50, 54, 43 best, the mean or the median? | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-6 | The data is 131, 41, 40, 46, 43, 40, 47, 40. Which center is best, the mean or the median? | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-7 | Prices on one street (story; equation The data is 251, 253, 261, 265, 279, 247, 1070. Which center is best, the mean or the median?) | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-8 | The data is 61, 71, 79, 53, 46, 86, 74, 58, 66. Which center is best, the mean or the median? | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-shape-center-9 | The data is 30, 30, 31, 31, 31, 32, 39, 42, 44, 46. Which center is best, the mean or the median? | stat-shape-center | line 1 | other | yes | pass |
| pool-stat-compare-distributions-1 | Two classes (story; equation Which statement compares both the centers and the spreads? (A) Class 1 scored higher in the middle, and Class 2 varied more (B) Class 2 scored higher in the middle, so it was better in every way (C) Class 2 scored higher in the middle, and Class 1 varied more (D) Class 1's IQR is more than Class 2's, so Class 1 scored higher [es] ¿Qué afirmación compara los centros y las dispersiones? (A) La clase 1 sacó más en el centro, y la clase 2 varió más (B) La clase 2 sacó más en el centro, por eso fue mejor en todo (C) La clase 2 sacó más en el centro, y la clase 1 varió más (D) El rango intercuartil de la clase 1 es mayor, por eso la clase 1 sacó más [key C] [skill stat-compare-distributions] [tag B center-only] [tag D mixed-measures]) | stat-compare-distributions | line 1 | mixed-measures | yes | pass |
| pool-stat-compare-distributions-2 | Team X: mean 22 points, IQR 2. Team Y: mean 26, IQR 8. Which statement compares both the centers and the spreads? (A) Team Y has the higher mean, and Team Y has the larger IQR (B) Team X has the higher mean, and Team Y has the larger IQR (C) Team X's mean of 22 is more than Team Y's IQR of 8, so Team X is ahead (D) Team Y has the higher mean, so Team Y is better in every way [es] El equipo X: media 22 puntos, rango intercuartil 2. El equipo Y: media 26, rango intercuartil 8. ¿Qué afirmación compara los centros y las dispersiones? (A) El equipo Y tiene la media más alta, y el equipo Y tiene el rango intercuartil mayor (B) El equipo X tiene la media más alta, y el equipo Y tiene el rango intercuartil mayor (C) La media del equipo X, 22, es mayor que el rango intercuartil del equipo Y, 8, por eso gana el equipo X (D) El equipo Y tiene la media más alta, por eso es mejor en todo [key A] [skill stat-compare-distributions] [tag C mixed-measures] [tag D center-only] | stat-compare-distributions | line 1 | mixed-measures | yes | pass |
| pool-stat-compare-distributions-3 | Farm 1: median 24 pounds of apples per tree, range 10. Farm 2: median 28, range 2. Which statement compares both the centers and the spreads? (A) Farm 1 has the higher median, and Farm 1 has the larger range (B) Farm 2 has the higher median, so Farm 2 is better in every way (C) Farm 1's median of 24 is more than Farm 2's range of 2, so Farm 1 is ahead (D) Farm 2 has the higher median, and Farm 1 has the larger range [es] La granja 1: mediana 24 libras de manzanas por árbol, rango 10. La granja 2: mediana 28, rango 2. ¿Qué afirmación compara los centros y las dispersiones? (A) La granja 1 tiene la mediana más alta, y la granja 1 tiene el rango mayor (B) La granja 2 tiene la mediana más alta, por eso es mejor en todo (C) La mediana de la granja 1, 24, es mayor que el rango de la granja 2, 2, por eso gana la granja 1 (D) La granja 2 tiene la mediana más alta, y la granja 1 tiene el rango mayor [key D] [skill stat-compare-distributions] [tag B center-only] [tag C mixed-measures] | stat-compare-distributions | line 1 | center-only | yes | pass |
| pool-stat-compare-distributions-4 | Two runners (story; equation Which statement compares both the centers and the spreads? (A) Mia was faster on average, and Zoe’s times were steadier (B) Mia’s mean is more than Zoe’s range, so Zoe was faster (C) Zoe was faster on average, and Mia’s times were steadier (D) Mia was faster on average, so she was better in every way [es] ¿Qué afirmación compara los centros y las dispersiones? (A) Mia fue más rápida en promedio, y los tiempos de Zoe fueron más parejos (B) La media de Mia es mayor que el rango de Zoe, por eso Zoe fue más rápida (C) Zoe fue más rápida en promedio, y los tiempos de Mia fueron más parejos (D) Mia fue más rápida en promedio, por eso fue mejor en todo [key A] [skill stat-compare-distributions] [tag B mixed-measures] [tag D center-only]) | stat-compare-distributions | line 1 | mixed-measures | yes | pass |
| pool-stat-compare-distributions-5 | Room 1: 31, 33, 35, 37, 39. Room 2: 27, 31, 35, 39, 43. Which statement compares both the centers and the spreads? (A) the medians are the same, but Room 2 is more spread out (B) the medians are the same, so the two groups are alike in every way (C) the medians are the same, but Room 1 is more spread out (D) Room 1's median is more than Room 2's range, so Room 1 is ahead [es] El salón 1: 31, 33, 35, 37, 39. El salón 2: 27, 31, 35, 39, 43. ¿Qué afirmación compara los centros y las dispersiones? (A) las medianas son iguales, pero el salón 2 está más disperso (B) las medianas son iguales, por eso los dos grupos son iguales en todo (C) las medianas son iguales, pero el salón 1 está más disperso (D) la mediana del salón 1 es mayor que el rango del salón 2, por eso va adelante [key A] [skill stat-compare-distributions] [tag B center-only] [tag D mixed-measures] | stat-compare-distributions | line 1 | center-only | yes | pass |
| pool-stat-compare-distributions-6 | Team X: mean 16 points, range 6. Team Y: mean 22, range 2. Which statement compares both the centers and the spreads? (A) Team X has the higher mean, and Team X has the larger range (B) Team Y has the higher mean, so Team Y is better in every way (C) Team X's mean of 16 is more than Team Y's range of 2, so Team X is ahead (D) Team Y has the higher mean, and Team X has the larger range [es] El equipo X: media 16 puntos, rango 6. El equipo Y: media 22, rango 2. ¿Qué afirmación compara los centros y las dispersiones? (A) El equipo X tiene la media más alta, y el equipo X tiene el rango mayor (B) El equipo Y tiene la media más alta, por eso es mejor en todo (C) La media del equipo X, 16, es mayor que el rango del equipo Y, 2, por eso gana el equipo X (D) El equipo Y tiene la media más alta, y el equipo X tiene el rango mayor [key D] [skill stat-compare-distributions] [tag B center-only] [tag C mixed-measures] | stat-compare-distributions | line 1 | center-only | yes | pass |
| pool-stat-compare-distributions-7 | Two orchards (story; equation Which statement compares both the centers and the spreads? (A) the centers match, but the first orchard varies more (B) the centers match, so the two orchards are alike in every way (C) the centers match, but the second orchard varies more (D) the second IQR is more than the first median, so it grew more [es] ¿Qué afirmación compara los centros y las dispersiones? (A) los centros coinciden, pero el primer huerto varía más (B) los centros coinciden, por eso los dos huertos son iguales en todo (C) los centros coinciden, pero el segundo huerto varía más (D) el segundo rango intercuartil es mayor que la primera mediana, por eso creció más [key C] [skill stat-compare-distributions] [tag B center-only] [tag D mixed-measures]) | stat-compare-distributions | line 1 | mixed-measures | yes | pass |
| pool-stat-compare-distributions-8 | Farm 1: 22, 26, 30, 34, 38. Farm 2: 26, 28, 30, 32, 34. Which statement compares both the centers and the spreads? (A) the medians are the same, but Farm 2 is more spread out (B) Farm 2's median is more than Farm 1's range, so Farm 2 is ahead (C) the medians are the same, so the two groups are alike in every way (D) the medians are the same, but Farm 1 is more spread out [es] La granja 1: 22, 26, 30, 34, 38. La granja 2: 26, 28, 30, 32, 34. ¿Qué afirmación compara los centros y las dispersiones? (A) las medianas son iguales, pero la granja 2 está más dispersa (B) la mediana de la granja 2 es mayor que el rango de la granja 1, por eso va adelante (C) las medianas son iguales, por eso los dos grupos son iguales en todo (D) las medianas son iguales, pero la granja 1 está más dispersa [key D] [skill stat-compare-distributions] [tag B mixed-measures] [tag C center-only] | stat-compare-distributions | line 1 | mixed-measures | yes | pass |
| pool-stat-compare-distributions-9 | Team X: median 29 points, IQR 11. Team Y: median 39, IQR 5. Which statement compares both the centers and the spreads? (A) Team X's median of 29 is more than Team Y's IQR of 5, so Team X is ahead (B) Team X has the higher median, and Team X has the larger IQR (C) Team Y has the higher median, so Team Y is better in every way (D) Team Y has the higher median, and Team X has the larger IQR [es] El equipo X: mediana 29 puntos, rango intercuartil 11. El equipo Y: mediana 39, rango intercuartil 5. ¿Qué afirmación compara los centros y las dispersiones? (A) La mediana del equipo X, 29, es mayor que el rango intercuartil del equipo Y, 5, por eso gana el equipo X (B) El equipo X tiene la mediana más alta, y el equipo X tiene el rango intercuartil mayor (C) El equipo Y tiene la mediana más alta, por eso es mejor en todo (D) El equipo Y tiene la mediana más alta, y el equipo X tiene el rango intercuartil mayor [key D] [skill stat-compare-distributions] [tag A mixed-measures] [tag C center-only] | stat-compare-distributions | line 1 | center-only | yes | pass |
| pool-stat-scatter-association-1 | Study time and scores (story; equation Make a scatter plot of (2, 7), (4, 11), (6, 9), (8, 14), (10, 14). Is the association positive or negative?) | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-2 | Make a scatter plot of (3, 10), (4, 13), (5, 16), (6, 18), (7, 24). Is the association positive or negative? | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-3 | Make a scatter plot of (3, 31), (5, 27), (7, 22), (9, 13), (11, 7), (13, 4). Describe the association. | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-4 | Cold days and cocoa (story; equation Make a scatter plot of (1, 32), (3, 31), (5, 23), (7, 20), (9, 15), (11, 13). Describe the association.) | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-5 | Make a scatter plot of (1, 39), (2, 37), (3, 35), (4, 33), (5, 32), (6, 27), (7, 27). Describe the association. | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-6 | Make a scatter plot of (1, 37), (3, 38), (5, 30), (7, 32), (9, 28), (11, 34), (13, 26). Is the association positive or negative? | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-7 | Old phones, short battery (story; equation Make a scatter plot of (1, 37), (2, 33), (3, 32), (4, 33), (5, 30), (6, 25), (7, 27). Describe the direction and strength of the association.) | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-8 | Make a scatter plot of (3, 10), (5, 13), (7, 21), (9, 23), (11, 25), (13, 31), (15, 37). Describe the direction and strength of the association. | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-scatter-association-9 | Make a scatter plot of (2, 15), (3, 6), (4, 9), (5, 17), (6, 21), (7, 23), (8, 27), (9, 18). Describe the direction and strength of the association. | stat-scatter-association | line 1 | association-sign | yes | pass |
| pool-stat-interpret-slope-intercept-1 | Screen time (story; equation What does 0.4 mean? (A) each extra hour online goes with about 3.6 hours of sleep lost (B) a student with 0 hours online loses about 0.4 hours of sleep (C) a typical student spends about 0.4 hours online each day (D) each extra hour online goes with about 0.4 hours of sleep lost [es] ¿Qué significa 0.4? (A) cada hora más en línea va con unas 3.6 horas de sueño perdidas (B) un estudiante con 0 horas en línea pierde unas 0.4 horas de sueño (C) un estudiante típico pasa unas 0.4 horas en línea cada día (D) cada hora más en línea va con unas 0.4 horas de sueño perdidas [key D] [skill stat-interpret-slope-intercept] [tag B rate-start-swap]) | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-2 | A line of best fit for the temperature in °F, x, and drinks sold at a stand, y, is y = 5x + 56. What does 5 mean? (A) each extra degree goes with about 5 more drinks sold (B) a day at 0 degrees goes with about 5 drinks sold (C) each extra degree goes with about 56 more drinks sold (D) a typical day in the data is about 5 degrees [es] Una recta de mejor ajuste para la temperatura en °F, x, y las bebidas vendidas en un puesto, y, es y = 5x + 56. ¿Qué significa 5? (A) cada grado más va con unas 5 bebidas más vendidas (B) un día a 0 grados va con unas 5 bebidas vendidas (C) cada grado más va con unas 56 bebidas más vendidas (D) un día típico en los datos tiene unos 5 grados [key A] [skill stat-interpret-slope-intercept] [tag B rate-start-swap] | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-3 | A line of best fit for hours studied, x, and test score, y, is y = 2x + 13. What does 13 mean? (A) a typical student studies about 13 hours for the test (B) a student who studies 0 hours scores about 2 points (C) a student who studies 0 hours scores about 13 points (D) each extra hour of study goes with about 13 more points [es] Una recta de mejor ajuste para las horas de estudio, x, y la nota del examen, y, es y = 2x + 13. ¿Qué significa 13? (A) un estudiante típico estudia unas 13 horas para el examen (B) un estudiante que estudia 0 horas saca unos 2 puntos (C) un estudiante que estudia 0 horas saca unos 13 puntos (D) cada hora más de estudio va con unos 13 puntos más [key C] [skill stat-interpret-slope-intercept] [tag D rate-start-swap] | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-4 | Plant growth (story; equation What does 1.6 mean? (A) the plants grow about 50 millimeters each day (B) the plants are about 1.6 millimeters tall when planted (C) the plants grow about 1.6 millimeters each day (D) the plants grow for about 1.6 days in all [es] ¿Qué significa 1.6? (A) las plantas crecen unos 50 milímetros cada día (B) las plantas miden unos 1.6 milímetros al sembrarlas (C) las plantas crecen unos 1.6 milímetros cada día (D) las plantas crecen durante unos 1.6 días en total [key C] [skill stat-interpret-slope-intercept] [tag B rate-start-swap]) | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-5 | A line of best fit for hours studied, x, and test score, y, is y = 2.1x + 58. What does 2.1 mean? (A) each extra hour of study goes with about 2.1 more points (B) each extra hour of study goes with about 58 more points (C) a typical student studies about 2.1 hours for the test (D) a student who studies 0 hours scores about 2.1 points [es] Una recta de mejor ajuste para las horas de estudio, x, y la nota del examen, y, es y = 2.1x + 58. ¿Qué significa 2.1? (A) cada hora más de estudio va con unos 2.1 puntos más (B) cada hora más de estudio va con unos 58 puntos más (C) un estudiante típico estudia unas 2.1 horas para el examen (D) un estudiante que estudia 0 horas saca unos 2.1 puntos [key A] [skill stat-interpret-slope-intercept] [tag D rate-start-swap] | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-6 | A line of best fit for the temperature in °F, x, and drinks sold at a stand, y, is y = 1.8x + 31. What does 31 mean? (A) a day at 0 degrees goes with about 31 drinks sold (B) a typical day in the data is about 31 degrees (C) each extra degree goes with about 31 more drinks sold (D) a day at 0 degrees goes with about 1.8 drinks sold [es] Una recta de mejor ajuste para la temperatura en °F, x, y las bebidas vendidas en un puesto, y, es y = 1.8x + 31. ¿Qué significa 31? (A) un día a 0 grados va con unas 31 bebidas vendidas (B) un día típico en los datos tiene unos 31 grados (C) cada grado más va con unas 31 bebidas más vendidas (D) un día a 0 grados va con unas 1.8 bebidas vendidas [key A] [skill stat-interpret-slope-intercept] [tag C rate-start-swap] | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-7 | Used cars (story; equation What does −1600 mean? (A) each extra year goes with about $1600 less in price (B) each extra year goes with about $21000 less in price (C) a new car of this model costs about $1600 (D) each extra year goes with about $1600 more in price [es] ¿Qué significa −1600? (A) cada año más va con unos $1600 menos de precio (B) cada año más va con unos $21000 menos de precio (C) un carro nuevo de este modelo cuesta unos $1600 (D) cada año más va con unos $1600 más de precio [key A] [skill stat-interpret-slope-intercept] [tag C rate-start-swap]) | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-8 | A line of best fit for hours studied, x, and test score, y, is y = 4.4x + 55. What does 4.4 mean? (A) each extra hour of study goes with about 55 more points (B) a student who studies 0 hours scores about 4.4 points (C) each extra hour of study goes with about 4.4 more points (D) a typical student studies about 4.4 hours for the test [es] Una recta de mejor ajuste para las horas de estudio, x, y la nota del examen, y, es y = 4.4x + 55. ¿Qué significa 4.4? (A) cada hora más de estudio va con unos 55 puntos más (B) un estudiante que estudia 0 horas saca unos 4.4 puntos (C) cada hora más de estudio va con unos 4.4 puntos más (D) un estudiante típico estudia unas 4.4 horas para el examen [key C] [skill stat-interpret-slope-intercept] [tag B rate-start-swap] | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-interpret-slope-intercept-9 | A line of best fit for the temperature in °F, x, and drinks sold at a stand, y, is y = 9x + 59. What does 59 mean? (A) a day at 0 degrees goes with about 59 drinks sold (B) a typical day in the data is about 59 degrees (C) a day at 0 degrees goes with about 9 drinks sold (D) each extra degree goes with about 59 more drinks sold [es] Una recta de mejor ajuste para la temperatura en °F, x, y las bebidas vendidas en un puesto, y, es y = 9x + 59. ¿Qué significa 59? (A) un día a 0 grados va con unas 59 bebidas vendidas (B) un día típico en los datos tiene unos 59 grados (C) un día a 0 grados va con unas 9 bebidas vendidas (D) cada grado más va con unas 59 bebidas más vendidas [key A] [skill stat-interpret-slope-intercept] [tag D rate-start-swap] | stat-interpret-slope-intercept | line 1 | rate-start-swap | yes | pass |
| pool-stat-correlation-r-1 | Hours of sun (story; equation Find the correlation coefficient r for (3, 17), (5, 20), (7, 28), (9, 35), (11, 39). Round to the nearest hundredth.) | stat-correlation-r | line 1 | association-sign | yes | pass |
| pool-stat-correlation-r-2 | Find the correlation coefficient r for (1, 8), (2, 11), (3, 16), (4, 18), (5, 23). Round to the nearest hundredth. | stat-correlation-r | line 1 | association-sign | yes | pass |
| pool-stat-correlation-r-3 | Find the correlation coefficient r for (2, 39), (3, 35), (4, 34), (5, 33), (6, 28), (7, 27). | stat-correlation-r | line 1 | association-sign | yes | pass |
| pool-stat-correlation-r-4 | Older bikes (story; equation Find the correlation coefficient r for (1, 41), (3, 38), (5, 33), (7, 30), (9, 28), (11, 21) and describe the association. Round to the nearest hundredth.) | stat-correlation-r | line 1 | r-sign-strength | yes | pass |
| pool-stat-correlation-r-5 | Find the correlation coefficient r for (2, 35), (3, 35), (4, 33), (5, 33), (6, 28), (7, 30) and describe the association. Round to the nearest hundredth. | stat-correlation-r | line 1 | r-sign-strength | yes | pass |
| pool-stat-correlation-r-6 | Find the correlation coefficient r for (1, 42), (2, 41), (3, 29), (4, 38), (5, 28), (6, 36), (7, 28). Round to the nearest hundredth. | stat-correlation-r | line 1 | rounding-precision | yes | pass |
| pool-stat-correlation-r-7 | Practice and puzzle time (story; equation Find the correlation coefficient r for (1, 29), (3, 29), (5, 21), (7, 20), (9, 16), (11, 13), (13, 8) and describe the association. Round to the nearest hundredth.) | stat-correlation-r | line 1 | r-sign-strength | yes | pass |
| pool-stat-correlation-r-8 | Find the correlation coefficient r for (2, 6), (4, 5), (6, 4), (8, 13), (10, 12), (12, 7), (14, 9), (16, 16). Round to the nearest hundredth. | stat-correlation-r | line 1 | association-sign | yes | pass |
| pool-stat-correlation-r-9 | Find the correlation coefficient r for (1, 42), (3, 32), (5, 30), (7, 20), (9, 15), (11, 12), (13, 5) and describe the association. Round to the nearest hundredth. | stat-correlation-r | line 1 | r-sign-strength | yes | pass |
| pool-stat-correlation-causation-1 | A news story (story; equation Is the writer right to say that? (A) Yes, a link in data proves a cause (B) Yes, because the two go up together (C) No, a link in data does not prove a cause (D) No, because the two are not linked [es] ¿Tiene razón el autor al decir eso? (A) Sí, una relación en los datos prueba una causa (B) Sí, porque los dos suben juntos (C) No, una relación en los datos no prueba una causa (D) No, porque los dos no están relacionados [key C] [skill stat-correlation-causation] [tag A correlation-as-cause] [tag B correlation-as-cause]) | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-2 | A study finds a strong positive link between shoe size and reading level in children. Which statement is best? (A) the two amounts have no link at all (B) having bigger shoe sizes causes higher reading levels (C) the two are linked, but that does not show a cause (D) having higher reading levels causes bigger shoe sizes [es] Un estudio encuentra una relación positiva fuerte entre la talla de zapato y el nivel de lectura en los niños. ¿Qué afirmación es la mejor? (A) las dos cantidades no tienen ninguna relación (B) si hay tallas de zapato más grandes, eso causa niveles de lectura más altos (C) los dos están relacionados, pero eso no muestra una causa (D) si hay niveles de lectura más altos, eso causa tallas de zapato más grandes [key C] [skill stat-correlation-causation] [tag B correlation-as-cause] [tag D correlation-as-cause] | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-3 | A study finds a positive link between firefighters at a fire and damage from the fire. Which statement is best? (A) having more damage from the fire causes more firefighters at a fire (B) having more firefighters at a fire causes more damage from the fire (C) the two amounts have no link at all (D) the two are linked, but that does not show a cause [es] Un estudio encuentra una relación positiva entre los bomberos en un incendio y el daño del incendio. ¿Qué afirmación es la mejor? (A) si hay más daño del incendio, eso causa más bomberos en un incendio (B) si hay más bomberos en un incendio, eso causa más daño del incendio (C) las dos cantidades no tienen ninguna relación (D) los dos están relacionados, pero eso no muestra una causa [key D] [skill stat-correlation-causation] [tag A correlation-as-cause] [tag B correlation-as-cause] | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-4 | Breakfast and grades (story; equation What can the survey show? (A) that good grades make students hungry (B) a link between the two, but not a cause (C) no link at all between the two (D) that eating breakfast raises grades [es] ¿Qué puede mostrar la encuesta? (A) que las buenas notas dan hambre a los estudiantes (B) una relación entre los dos, pero no una causa (C) ninguna relación entre los dos (D) que desayunar sube las notas [key B] [skill stat-correlation-causation] [tag A correlation-as-cause] [tag D correlation-as-cause]) | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-5 | For many towns, hot chocolate sales and flu cases have a correlation of r = 0.8. Does this show that one causes the other? (A) No, a value of r must be exactly 1 to show it (B) Yes, r is close to 1, so one causes the other (C) Yes, they go up together, so one causes the other (D) No, a strong link alone can’t show a cause [es] En muchos pueblos, las ventas de chocolate caliente y los casos de gripe tienen una correlación de r = 0.8. ¿Muestra esto que uno causa el otro? (A) No, el valor de r tiene que ser exactamente 1 para mostrarlo (B) Sí, r está cerca de 1, por eso uno causa el otro (C) Sí, suben juntos, por eso uno causa el otro (D) No, una relación fuerte sola no puede mostrar una causa [key D] [skill stat-correlation-causation] [tag B correlation-as-cause] [tag C correlation-as-cause] | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-6 | A study finds a strong positive link between ice cream sales and sunburns. Which statement is best? (A) having more ice cream sales causes more sunburns (B) the two amounts have no link at all (C) having more sunburns causes more ice cream sales (D) the two are linked, but that does not show a cause [es] Un estudio encuentra una relación positiva fuerte entre las ventas de helado y las quemaduras de sol. ¿Qué afirmación es la mejor? (A) si hay más ventas de helado, eso causa más quemaduras de sol (B) las dos cantidades no tienen ninguna relación (C) si hay más quemaduras de sol, eso causa más ventas de helado (D) los dos están relacionados, pero eso no muestra una causa [key D] [skill stat-correlation-causation] [tag A correlation-as-cause] [tag C correlation-as-cause] | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-7 | A garden test (story; equation Which plan could show a cause? (A) find a link between food and growth in old notes (B) ask a friend which plants look the best (C) feed 17 plants picked at random and compare (D) feed every plant and see if they all grow [es] ¿Qué plan podría mostrar una causa? (A) buscar una relación entre abono y crecimiento en notas viejas (B) preguntar a un amigo qué plantas se ven mejor (C) dar abono a 17 plantas elegidas al azar y comparar (D) dar abono a todas las plantas y ver si crecen [key C] [skill stat-correlation-causation] [tag A correlation-as-cause] [tag D correlation-as-cause]) | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-8 | A school wants to know if music in class helps students finish work faster. Which plan could show a cause? (A) asking a few students what they think about it (B) an experiment with two groups chosen at random (C) a scatter plot of past data with r close to 1 (D) a survey that finds a strong link between the two [es] Una escuela quiere saber si la música en clase ayuda a terminar el trabajo más rápido. ¿Qué plan podría mostrar una causa? (A) preguntar a unos pocos estudiantes qué opinan (B) un experimento con dos grupos elegidos al azar (C) un diagrama de dispersión de datos pasados con r cerca de 1 (D) una encuesta que encuentra una relación fuerte entre los dos [key B] [skill stat-correlation-causation] [tag C correlation-as-cause] [tag D correlation-as-cause] | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |
| pool-stat-correlation-causation-9 | For many towns, hot chocolate sales and flu cases have a correlation of r = 0.91. Does this show that one causes the other? (A) Yes, they go up together, so one causes the other (B) No, a strong link alone can’t show a cause (C) Yes, r is close to 1, so one causes the other (D) No, a value of r must be exactly 1 to show it [es] En muchos pueblos, las ventas de chocolate caliente y los casos de gripe tienen una correlación de r = 0.91. ¿Muestra esto que uno causa el otro? (A) Sí, suben juntos, por eso uno causa el otro (B) No, una relación fuerte sola no puede mostrar una causa (C) Sí, r está cerca de 1, por eso uno causa el otro (D) No, el valor de r tiene que ser exactamente 1 para mostrarlo [key B] [skill stat-correlation-causation] [tag A correlation-as-cause] [tag C correlation-as-cause] | stat-correlation-causation | line 1 | correlation-as-cause | yes | pass |

## Written terms (StepCheck.terms)

The visual models are drawn from this: each line split into its terms as written, never combined. A number after → is the term once its group is opened. Also checked: 2000 generated expressions (2000 pass), 300 shapes that must be refused (300 pass), and 7490 lines from the practice problems and the real-work set (4812 read, 2678 refused: exponent 120, function 203, letter-in-denominator 32, letter-times-group 69, nested-groups 14, power-of-group 74, product-of-groups 345, several-parts 397, two-letters-in-term 156, unreadable:operator 122, unreadable:symbol 519, unreadable:syntax 593, words 34; 0 problems).

| ID | Group | Line | Read as | Result |
| --- | --- | --- | --- | --- |
| T01 | plain | 3x + 2 | “3x” 3 x “+ 2” 2 | pass |
| T02 | plain | x | “x” 1 x (coefficient-1) | pass |
| T03 | plain | −x | “-x” -1 x (coefficient-minus-1) | pass |
| T04 | plain | 7 | “7” 7 | pass |
| T05 | plain | −4 | “-4” -4 | pass |
| T06 | plain | 5 − 8 | “5” 5 “- 8” -8 | pass |
| T07 | written | 1x + 2 | “1x” 1 x “+ 2” 2 | pass |
| T08 | written | x + x + x | “x” 1 x (coefficient-1) “+ x” 1 x (coefficient-1) “+ x” 1 x (coefficient-1) | pass |
| T09 | written | −x + 4 − 2x | “-x” -1 x (coefficient-minus-1) “+ 4” 4 “- 2x” -2 x | pass |
| T10 | written | 2.0x | “2.0x” 2 x | pass |
| T11 | written | X + 3X | “x” 1 x (coefficient-1) “+ 3x” 3 x | pass |
| T12 | written | 3 x+2  x | “3 x” 3 x “+2 x” 2 x | pass |
| T13 | written | -x-x-x | “-x” -1 x (coefficient-minus-1) “-x” -1 x (coefficient-minus-1) “-x” -1 x (coefficient-minus-1) | pass |
| T14 | written | x+x+x+1+1 | “x” 1 x (coefficient-1) “+x” 1 x (coefficient-1) “+x” 1 x (coefficient-1) “+1” 1 “+1” 1 | pass |
| T15 | x-squared | x² | “x^2” 1 x^2 (coefficient-1) | pass |
| T16 | x-squared | −x² | “-x^2” -1 x^2 (coefficient-minus-1) | pass |
| T17 | x-squared | x^2 + 3x − x^2 | “x^2” 1 x^2 (coefficient-1) “+ 3x” 3 x “- x^2” -1 x^2 (coefficient-minus-1) | pass |
| T18 | x-squared | x² + 3x − x² | “x^2” 1 x^2 (coefficient-1) “+ 3x” 3 x “- x^2” -1 x^2 (coefficient-minus-1) | pass |
| T19 | x-squared | −2x² + x − 1 | “-2x^2” -2 x^2 “+ x” 1 x (coefficient-1) “- 1” -1 | pass |
| T20 | x-squared | 3x² + 2x + x² | “3x^2” 3 x^2 “+ 2x” 2 x “+ x^2” 1 x^2 (coefficient-1) | pass |
| T21 | x-squared | −x^2 + x | “-x^2” -1 x^2 (coefficient-minus-1) “+ x” 1 x (coefficient-1) | pass |
| T22 | repeated | 3x + 2x − 5 | “3x” 3 x “+ 2x” 2 x “- 5” -5 | pass |
| T23 | repeated | 2x − 5x | “2x” 2 x “- 5x” -5 x | pass |
| T24 | repeated | 3x + 4 + 2x | “3x” 3 x “+ 4” 4 “+ 2x” 2 x | pass |
| T25 | repeated | −4x + 7 − 2x − 3 | “-4x” -4 x “+ 7” 7 “- 2x” -2 x “- 3” -3 | pass |
| T26 | zeros | x − x | “x” 1 x (coefficient-1) “- x” -1 x (coefficient-minus-1) | pass |
| T27 | zeros | x + (−x) | “x” 1 x (coefficient-1) “+ (-x)” -1 x (coefficient-minus-1, parentheses) | pass |
| T28 | zeros | 3 − 3 + x | “3” 3 “- 3” -3 “+ x” 1 x (coefficient-1) | pass |
| T29 | zeros | 0x + 3 | “0*x” 0 x “+ 3” 3 | pass |
| T30 | zeros | 0 | “0” 0 | pass |
| T31 | signs | x − −3 | “x” 1 x (coefficient-1) [− no parentheses: “-3” -3 → 3 ] | pass |
| T32 | signs | x − (−3) | “x” 1 x (coefficient-1) [−: “-3” -3 → 3 ] | pass |
| T33 | signs | x + −3 | “x” 1 x (coefficient-1) “+ -3” -3 (double-sign) | pass |
| T34 | signs | −(−3x) | [−: “-3x” -3 x → 3 ] | pass |
| T35 | signs | 3 − −2 | “3” 3 [− no parentheses: “-2” -2 → 2 ] | pass |
| T36 | signs | x − −x | “x” 1 x (coefficient-1) [− no parentheses: “-x” -1 x → 1 (coefficient-minus-1) ] | pass |
| T37 | signs | x − (−x) | “x” 1 x (coefficient-1) [−: “-x” -1 x → 1 (coefficient-minus-1) ] | pass |
| T38 | signs | 4 + −2x | “4” 4 “+ -2x” -2 x (double-sign) | pass |
| T39 | signs | −(−x) + 1 | [−: “-x” -1 x → 1 (coefficient-minus-1) ] “+ 1” 1 | pass |
| T40 | signs | x − −2x | “x” 1 x (coefficient-1) [− no parentheses: “-2x” -2 x → 2 ] | pass |
| T41 | signs | x − (3) | “x” 1 x (coefficient-1) [−: “3” 3 → -3 ] | pass |
| T42 | signs | x + (3) | “x” 1 x (coefficient-1) “+ (3)” 3 (parentheses) | pass |
| T43 | signs | x − ½ | “x” 1 x (coefficient-1) “- (1/2)” -1/2 (parentheses) | pass |
| T44 | signs | −4 − (−3x) > 2 | “-4” -4 [−: “-3x” -3 x → 3 ]  >  “2” 2 | pass |
| T45 | groups | (7x + 6) − (x + 2) | [+: “7x” 7 x “+ 6” 6 ] [−: “x” 1 x → -1 (coefficient-1) “+ 2” 2 → -2 ] | pass |
| T46 | groups | 3x − (2x − 5) | “3x” 3 x [−: “2x” 2 x → -2 “- 5” -5 → 5 ] | pass |
| T47 | groups | −(x − 3) + 2x | [−: “x” 1 x → -1 (coefficient-1) “- 3” -3 → 3 ] “+ 2x” 2 x | pass |
| T48 | groups | 2(x + 3) | [+×2: “x” 1 x → 2 (coefficient-1) “+ 3” 3 → 6 ] | pass |
| T49 | groups | 5x − 3(x − 2) | “5x” 5 x [−×3: “x” 1 x → -3 (coefficient-1) “- 2” -2 → 6 ] | pass |
| T50 | groups | (−3)(x − 2) | [+×-3: “x” 1 x → -3 (coefficient-1) “- 2” -2 → 6 ] | pass |
| T51 | groups | 3(x − 4) + 2x | [+×3: “x” 1 x → 3 (coefficient-1) “- 4” -4 → -12 ] “+ 2x” 2 x | pass |
| T52 | groups | 5x² − 3x + 2 − (2x² + x − 7) | “5x^2” 5 x^2 “- 3x” -3 x “+ 2” 2 [−: “2x^2” 2 x^2 → -2 “+ x” 1 x → -1 (coefficient-1) “- 7” -7 → 7 ] | pass |
| T53 | groups | 2(x + 1) − 3x | [+×2: “x” 1 x → 2 (coefficient-1) “+ 1” 1 → 2 ] “- 3x” -3 x | pass |
| T54 | groups | −3(x − 2) + 4x | [−×3: “x” 1 x → -3 (coefficient-1) “- 2” -2 → 6 ] “+ 4x” 4 x | pass |
| T55 | groups | 5 − 3(x − 2) | “5” 5 [−×3: “x” 1 x → -3 (coefficient-1) “- 2” -2 → 6 ] | pass |
| T56 | groups | +(x − 3) + 1 | [+: “x” 1 x (coefficient-1) “- 3” -3 ] “+ 1” 1 | pass |
| T57 | groups | −(2)(x + 1) | [−×2: “x” 1 x → -2 (coefficient-1) “+ 1” 1 → -2 ] | pass |
| T58 | groups | x − 2(−x + 1) | “x” 1 x (coefficient-1) [−×2: “-x” -1 x → 2 (coefficient-minus-1) “+ 1” 1 → -2 ] | pass |
| T59 | groups | (4x^2 − 3x + 1) − (x^2 + 5x − 4) | [+: “4x^2” 4 x^2 “- 3x” -3 x “+ 1” 1 ] [−: “x^2” 1 x^2 → -1 (coefficient-1) “+ 5x” 5 x → -5 “- 4” -4 → 4 ] | pass |
| T60 | groups | [2x + 1] − {x − 1} | [+: “2x” 2 x “+ 1” 1 ] [−: “x” 1 x → -1 (coefficient-1) “- 1” -1 → 1 ] | pass |
| T61 | groups | 3x−(2x+1) | “3x” 3 x [−: “2x” 2 x → -2 “+1” 1 → -1 ] | pass |
| T62 | groups | x − −3(x + 1) | “x” 1 x (coefficient-1) [−×-3: “x” 1 x → 3 (coefficient-1) “+ 1” 1 → 3 ] | pass |
| T63 | groups | 3·−(x + 1) | [−×3: “x” 1 x → -3 (coefficient-1) “+ 1” 1 → -3 ] | pass |
| T64 | groups | −(x + 1)/2 | [−×1/2 divided: “x” 1 x → -1/2 (coefficient-1) “+ 1” 1 → -1/2 ] | pass |
| T65 | groups | 2(x + 1)/3 | [+×2/3 divided: “x” 1 x → 2/3 (coefficient-1) “+ 1” 1 → 2/3 ] | pass |
| T66 | groups | (x + 1)2 | [+×2: “x” 1 x → 2 (coefficient-1) “+ 1” 1 → 2 ] | pass |
| T67 | groups | ((x + 1)) − x | [+: “x” 1 x (coefficient-1) “+ 1” 1 ] “- x” -1 x (coefficient-minus-1) | pass |
| T68 | groups | 2(7) | [+×2: “7” 7 → 14 ] | pass |
| T69 | groups | 2(3x) − x | [+×2: “3x” 3 x → 6 ] “- x” -1 x (coefficient-minus-1) | pass |
| T70 | groups | 3(x − ½) | [+×3: “x” 1 x → 3 (coefficient-1) “- (1/2)” -1/2 → -3/2 (parentheses) ] | pass |
| T71 | groups | 0.5(6x + 8) | [+×1/2: “6x” 6 x → 3 “+ 8” 8 → 4 ] | pass |
| T72 | letter | 3n + 2 − n | “3n” 3 n “+ 2” 2 “- n” -1 n (coefficient-minus-1) | pass |
| T73 | letter | 3y − y | “3y” 3 y “- y” -1 y (coefficient-minus-1) | pass |
| T74 | products | x·x + x | “x*x” 1 x^2 (coefficient-1, letter-times-letter) “+ x” 1 x (coefficient-1) | pass |
| T75 | products | 2x·3 | “2x*3” 6 x (number-times-number) | pass |
| T76 | products | x·x + 2x | “x*x” 1 x^2 (coefficient-1, letter-times-letter) “+ 2x” 2 x | pass |
| T77 | products | 2·3x | “2*3x” 6 x (number-times-number) | pass |
| T78 | products | (x)(x) − 1 | “(x)(x)” 1 x^2 (coefficient-1, parentheses, letter-times-letter) “- 1” -1 | pass |
| T79 | products | 3x(2) + x | “3x*(2)” 6 x (parentheses, number-times-number) “+ x” 1 x (coefficient-1) | pass |
| T80 | products | (2x)^2 | “(2x)^2” 4 x^2 (parentheses, power-of-product) | pass |
| T81 | products | (−x)^2 + 1 | “(-x)^2” 1 x^2 (parentheses, power-of-product) “+ 1” 1 | pass |
| T82 | products | x^0 + 1 | “x^0” 1 (power-zero) “+ 1” 1 | pass |
| T83 | products | x^1 | “x^1” 1 x (coefficient-1, power-one) | pass |
| T84 | no-tiles | 13x + 1 | “13x” 13 x “+ 1” 1 | pass |
| T85 | no-tiles | 25x + 1 | “25x” 25 x “+ 1” 1 | pass |
| T86 | no-tiles | 6(2x + 3) | [+×6: “2x” 2 x → 12 “+ 3” 3 → 18 ] | pass |
| T87 | no-tiles | 9x² − 25 | “9x^2” 9 x^2 “- 25” -25 | pass |
| T88 | no-tiles | 0.5x + 1.5x | “0.5x” 1/2 x “+ 1.5x” 3/2 x | pass |
| T89 | no-tiles | 0.1x + 0.2x | “0.1x” 1/10 x “+ 0.2x” 1/5 x | pass |
| T90 | no-tiles | 0.3x + 0.30x | “0.3x” 3/10 x “+ 0.30x” 3/10 x | pass |
| T91 | no-tiles | 2.5x − x | “2.5x” 5/2 x “- x” -1 x (coefficient-minus-1) | pass |
| T92 | no-tiles | x/2 + 3 | “x/2” 1/2 x “+ 3” 3 | pass |
| T93 | no-tiles | x/2 + x | “x/2” 1/2 x “+ x” 1 x (coefficient-1) | pass |
| T94 | no-tiles | 1/2x + 3 | “1/2x” 1/2 x “+ 3” 3 | pass |
| T95 | no-tiles | ½x + 1 | “(1/2)x” 1/2 x (parentheses) “+ 1” 1 | pass |
| T96 | no-tiles | −½ + x | “-(1/2)” -1/2 (parentheses) “+ x” 1 x (coefficient-1) | pass |
| T97 | no-tiles | 2x/3 − x | “2x/3” 2/3 x “- x” -1 x (coefficient-minus-1) | pass |
| T98 | no-tiles | (4x + 6)/2 | [+×1/2 divided: “4x” 4 x → 2 “+ 6” 6 → 3 ] | pass |
| T99 | no-tiles | (x + 1)/2 + x | [+×1/2 divided: “x” 1 x → 1/2 (coefficient-1) “+ 1” 1 → 1/2 ] “+ x” 1 x (coefficient-1) | pass |
| T100 | no-tiles | x³ + 2x | “x^3” 1 x^3 (coefficient-1) “+ 2x” 2 x | pass |
| T101 | no-tiles | x^3 + x | “x^3” 1 x^3 (coefficient-1) “+ x” 1 x (coefficient-1) | pass |
| T102 | no-tiles | 2x + 3y + x | “2x” 2 x “+ 3y” 3 y “+ x” 1 x (coefficient-1) | pass |
| T103 | no-tiles | 3x + 2y − x | “3x” 3 x “+ 2y” 2 y “- x” -1 x (coefficient-minus-1) | pass |
| T104 | refused | (x + 1)(x + 2) | refused: product-of-groups at "(x + 1)(x + 2)" | pass |
| T105 | refused | x(x + 3) | refused: letter-times-group at "x*(x + 3)" | pass |
| T106 | refused | x(x + 1) | refused: letter-times-group at "x*(x + 1)" | pass |
| T107 | refused | (x + 3)² | refused: power-of-group at "(x + 3)^2" | pass |
| T108 | refused | 1 - (x - 1)^2 | refused: power-of-group at "(x - 1)^2" | pass |
| T109 | refused | 2(3(x + 1) − x) | refused: nested-groups at "3(x + 1)" | pass |
| T110 | refused | 3(x − 4)(x + 2) | refused: product-of-groups at "3(x - 4)(x + 2)" | pass |
| T111 | refused | x − −(3) | refused: nested-groups at "-(3)" | pass |
| T112 | refused | x − 3·−(x + 1) | refused: nested-groups at "3*-(x + 1)" | pass |
| T113 | refused | −−x | refused: nested-groups at "--x" | pass |
| T114 | refused | 2(3 − −x) | refused: nested-groups at "-x" | pass |
| T115 | refused | √x + 1 | refused: function at "sqrt(x)" | pass |
| T116 | refused | x/2x | refused: letter-in-denominator at "x/2x" | pass |
| T117 | refused | (x + 1)/(x + 2) | refused: letter-in-denominator at "(x + 1)/(x + 2)" | pass |
| T118 | refused | x/0 | refused: divide-by-zero at "x/0" | pass |
| T119 | refused | x^-1 + 2 | refused: exponent at "x^-1" | pass |
| T120 | refused | x^100 | refused: exponent at "x^100" | pass |
| T121 | refused | x·y + 1 | refused: two-letters-in-term at "x*y" | pass |
| T122 | refused | pi x | refused: number at "pi" | pass |
| T123 | refused | 2e3x | refused: number at "2e3" | pass |
| T124 | refused | x2 + 3x | refused: unreadable:symbol at "x2 + 3x" | pass |
| T125 | refused | x = 5 or x = −2 | refused: several-parts at "x = 5 or x = -2" | pass |
| T126 | refused | 2x − 4 < 6 or x > 9 | refused: several-parts at "2x - 4 < 6 or x > 9" | pass |
| T127 | refused | x + y = 3, x − y = 1 | refused: several-parts at "x + y = 3, x - y = 1" | pass |
| T128 | refused | no solution | refused: words at "no solution" | pass |
| T129 | refused | x ≠ 2 | refused: not-equal at "x != 2" | pass |
| T130 | refused |  | refused: empty | pass |
| T131 | equation | 3x + 2 = 5x − 4 | “3x” 3 x “+ 2” 2  =  “5x” 5 x “- 4” -4 | pass |
| T132 | equation | 2(x + 3) ≤ x − 1 | [+×2: “x” 1 x → 2 (coefficient-1) “+ 3” 3 → 6 ]  <=  “x” 1 x (coefficient-1) “- 1” -1 | pass |
| T133 | equation | 2(x − 4) − 3(x + 1) = 7 | [+×2: “x” 1 x → 2 (coefficient-1) “- 4” -4 → -8 ] [−×3: “x” 1 x → -3 (coefficient-1) “+ 1” 1 → -3 ]  =  “7” 7 | pass |
| T134 | equation | 6 − (x + 2) = 3(x − 1) + 5 | “6” 6 [−: “x” 1 x → -1 (coefficient-1) “+ 2” 2 → -2 ]  =  [+×3: “x” 1 x → 3 (coefficient-1) “- 1” -1 → -3 ] “+ 5” 5 | pass |
| T135 | equation | 1 < 2x + 1 < 5 | “1” 1  < <  “2x” 2 x “+ 1” 1  < <  “5” 5 | pass |
| T136 | big numbers | 999999999999999·9 + 999999999999999·9 | refused: number at "999999999999999*9 + 999999999999999*9" | pass |
| T137 | big numbers | 999999999999999x/7 + 999999999999998x/7 | “999999999999999x/7” 999999999999999/7 x “+ 999999999999998x/7” 999999999999998/7 x | pass |
| T138 | big numbers | 3x/7 + 999999999999999x/7 + 999999999999998x/7 − 999999999999998x/7 | “3x/7” 3/7 x “+ 999999999999999x/7” 999999999999999/7 x “+ 999999999999998x/7” 999999999999998/7 x “- 999999999999998x/7” -999999999999998/7 x | pass |
| T139 | big numbers | 999999999999999 + 999999999999999·9x/7 − 899999999999999·10x/7 | “999999999999999” 999999999999999 “+ 999999999999999*9x/7” 8999999999999991/7 x (number-times-number) “- 899999999999999*10x/7” -8999999999999990/7 x (number-times-number) | pass |
| T140 | big numbers | 999999999999999·9 + 999999999999999·9 = 1 | refused: number at "999999999999999*9 + 999999999999999*9" | pass |
| T141 | big numbers | 1 = 999999999999999·9 + 999999999999999·9 | refused: number at "999999999999999*9 + 999999999999999*9" | pass |
| T142 | group numbers | 4(x + 1)/2 | [+×2 divided: “x” 1 x → 2 (coefficient-1) “+ 1” 1 → 2 ] | pass |
| T143 | group numbers | −4(x + 1)/2 | [−×2 divided: “x” 1 x → -2 (coefficient-1) “+ 1” 1 → -2 ] | pass |
| T144 | group numbers | (x + 1)/2·2 | [+ divided: “x” 1 x (coefficient-1) “+ 1” 1 ] | pass |
| T145 | group numbers | 0.5(2x + 4) | [+×1/2: “2x” 2 x → 1 “+ 4” 4 → 2 ] | pass |
| T146 | group numbers | (1/2)(x + 1) | [+×1/2: “x” 1 x → 1/2 (coefficient-1) “+ 1” 1 → 1/2 ] | pass |
| T147 | group numbers | (−3)(x − 2) | [+×-3: “x” 1 x → -3 (coefficient-1) “- 2” -2 → 6 ] | pass |
| T148 | group numbers | −(x + 1) + (x + 2) | [−: “x” 1 x → -1 (coefficient-1) “+ 1” 1 → -1 ] [+: “x” 1 x (coefficient-1) “+ 2” 2 ] | pass |
| T149 | group numbers | 5 − 3(x − 2) = 2(x + 1)·3 | “5” 5 [−×3: “x” 1 x → -3 (coefficient-1) “- 2” -2 → 6 ]  =  [+×6: “x” 1 x → 6 (coefficient-1) “+ 1” 1 → 6 ] | pass |
| T150 | group numbers | x − −3 | “x” 1 x (coefficient-1) [− no parentheses: “-3” -3 → 3 ] | pass |

## Lines the pictures write (StepCheck.rewrite)

In explore mode each picture action (take away a zero pair, put terms of one kind together, move each kind together) writes the next line. Each line written is checked with check() like a typed line, has the same value as the line before, and takes exactly 2 tiles away for each zero pair. Also checked: 192 generated like-terms lines, 5836 actions (1456 lines written; refused: already 125, not-like 3579, not-whole 70, same-sign 590, written-form 16) and 163 explore flows, one line per zero pair until the work is finished (672 lines; 0 problems).

| ID | Group | Line | Action | Line written | Result |
| --- | --- | --- | --- | --- | --- |
| RW01 | zero-pair | 3x + 5 − 2x | zero-pair t0.0, t0.2 | 2x + 5 − x | pass |
| RW02 | zero-pair | 2x + 5 − x | zero-pair t0.0, t0.2 | x + 5 | pass |
| RW03 | zero-pair | 3x + 5 − 2x | zero-pair t0.2, t0.0 (all) | x + 5 | pass |
| RW04 | zero-pair | 3x+5-2x | zero-pair t0.0, t0.2 | 2x+5−x | pass |
| RW05 | zero-pair | x + 3 − x | zero-pair t0.0, t0.2 | 3 | pass |
| RW06 | zero-pair | x − x | zero-pair t0.0, t0.1 | 0 | pass |
| RW07 | zero-pair | 3x + (−2x) | zero-pair t0.0, t0.1 | 2x + (−x) | pass |
| RW08 | zero-pair | 5 + −3 + x | zero-pair t0.0, t0.1 | 4 + −2 + x | pass |
| RW09 | zero-pair | −x + 4 − 2x + x | zero-pair t0.0, t0.3 | 4 − 2x | pass |
| RW10 | zero-pair | 4x² − 3x + 2 − x² + 5x − 6 | zero-pair t0.0, t0.3 | 3x² − 3x + 2 + 5x − 6 | pass |
| RW11 | zero-pair | 3*x + 2 − 2*x | zero-pair t0.0, t0.2 | 2·x + 2 − x | pass |
| RW12 | zero-pair | 0.5x + 2 − 0.5x | zero-pair t0.0, t0.2 | 2 | pass |
| RW13 | zero-pair | 2x·3 − 6x | zero-pair t0.0, t0.1 (all) | 0 | pass |
| RW14 | zero-pair | 5x − 3(x − 2) − 2x | zero-pair t0.0, t0.3 | 4x − 3(x − 2) − x | pass |
| RW15 | zero-pair | 2x − 5x + 4 − 6 | zero-pair t0.2, t0.3 (2) | 2x − 5x + 2 − 4 | pass |
| RW16 | zero-pair | 3 x + 2 − 2 x | zero-pair t0.0, t0.2 (2) | x + 2 | pass |
| RW17 | zero-pair | x − x + −3 | zero-pair t0.0, t0.1 | −3 | pass |
| RW18 | zero-pair | 0 + x − x | zero-pair t0.1, t0.2 | 0 | pass |
| RW19 | combine | 3x + 5 − 2x | combine t0.2, t0.0 | x + 5 | pass |
| RW20 | combine | 3x + 2x − 5 | combine t0.0, t0.1 | 5x − 5 | pass |
| RW21 | combine | x+5+2 | combine t0.1, t0.2 | x+7 | pass |
| RW22 | combine | −4x + 7 − 2x − 3 | combine t0.1, t0.3 | −4x + 4 − 2x | pass |
| RW23 | combine | x + x + x | combine t0.0, t0.1, t0.2 | 3x | pass |
| RW24 | combine | 5 − 3x + 3x | combine t0.1, t0.2 | 5 | pass |
| RW25 | combine | −3 − 4 + x | combine t0.0, t0.1 | −7 + x | pass |
| RW26 | combine | (1/2)x + 3 + (1/4)x | combine t0.0, t0.2 | (3/4)x + 3 | pass |
| RW27 | combine | 0.5x + 1.25x | combine t0.0, t0.1 | 1.75x | pass |
| RW28 | group | 3x + 5 − x + 2 | group | 3x − x + 5 + 2 | pass |
| RW29 | group | 3x+5-2x | group (written) | 3x−2x+5 | pass |
| RW30 | group | 4x − 2 + x² − x + 3x² | group (power) | x² + 3x² + 4x − x − 2 | pass |
| RW31 | group | 4x − 2 + x² − x + 3x² | group | 4x − x − 2 + x² + 3x² | pass |
| RW32 | group | 5 − 3x + 2 + x | group (power) | −3x + x + 5 + 2 | pass |
| RW33 | group | 3x + 5 + −2x | group | 3x + −2x + 5 | pass |
| RW34 | refused | 3(x + 1)(x + 2) | group | refused: unreadable | pass |
| RW35 | refused | 2x + 3 = 7 | group | refused: not-an-expression | pass |
| RW36 | refused | 3x + 5 − 2x | split | refused: unknown-op | pass |
| RW37 | refused | 3x + 5 − 2x | group (size) | refused: unknown-op | pass |
| RW38 | refused | 3x + 5 − 2x | zero-pair t0.0, t0.9 | refused: no-such-term | pass |
| RW39 | refused | 3x + 5 − 2x | combine t0.0 | refused: too-few | pass |
| RW40 | refused | 3x + 5 − 2x | zero-pair t0.0, t0.0 | refused: same-term | pass |
| RW41 | refused | 3x + 5 − 2x | combine t0.0, t0.2, t0.0 | refused: same-term | pass |
| RW42 | refused | 5x − 3(x − 2) | zero-pair t0.0, t0.1 | refused: in-group | pass |
| RW43 | refused | 5x − 3(x − 2) | group | refused: in-group | pass |
| RW44 | refused | 3x + 5 − 2x | zero-pair t0.0, t0.1 | refused: not-like | pass |
| RW45 | refused | 3x + 5 − 2x | combine t0.0, t0.1 | refused: not-like | pass |
| RW46 | refused | 4x² − x | zero-pair t0.0, t0.1 | refused: not-like | pass |
| RW47 | refused | 3 + 0 − 2 | zero-pair t0.1, t0.2 | refused: zero-term | pass |
| RW48 | refused | 3x + 5 + 2x | zero-pair t0.0, t0.2 | refused: same-sign | pass |
| RW49 | refused | 0.5x + 2 − 1.5x | zero-pair t0.0, t0.2 | refused: not-whole | pass |
| RW50 | refused | 3x + 5 − 2x | zero-pair t0.0, t0.2 (3) | refused: count | pass |
| RW51 | refused | 3x + 5 − 2x | zero-pair t0.0, t0.2 (0) | refused: count | pass |
| RW52 | refused | 2x·3 − x | zero-pair t0.0, t0.1 | refused: written-form | pass |
| RW53 | refused | 2.0x − x | zero-pair t0.0, t0.1 | refused: written-form | pass |
| RW54 | refused | x·3 − x | zero-pair t0.0, t0.1 | refused: written-form | pass |
| RW55 | refused | x − −3 − x | zero-pair t0.0, t0.2 | refused: double-sign | pass |
| RW56 | refused | 3x − 2x + 5 | group | refused: already | pass |
| RW57 | refused | 999999999999999x − 999999999999999x +... | combine t0.0, t0.2, t0.4, t0.6, t0.8,... | refused: number | pass |
| RW58 | refused | 3x + 5 − 2x | zero-pair t0.0, t0.2 | refused: mismatch | pass |
| RW59 | refused | 3x + 5 − 2x | zero-pair t0.0, t0.2 | refused: internal | pass |
