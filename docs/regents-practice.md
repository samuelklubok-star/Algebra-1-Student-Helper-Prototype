# Regents practice

For a teacher. This page says what "Regents practice" in the Algebra Step Checker is, where every rule and number in
it comes from, and what to check by hand. The rules live in `src/regents.js`, the numbers in the `regents` section of
`src/tree-config.js`, the questions in `data/regents-items.json`, and the tests in `test/regents.js` (the rules) and
`test/regents-items.js` (every question).

## What it is

A short set of practice questions in the format of the Regents Examination in Algebra I:

- **9 questions**: 6 multiple choice (like Part I, 2 credits each), 2 two-credit questions where the student shows
  work (like Part II), and 1 four-credit question (like Part III). That is 20 credits.
- **Every third set** swaps the four-credit question for a six-credit one (like Part IV): a story, a system to graph
  on the grid, the point to state, and an explanation. That set has 22 credits.
- **Every set has at least one question done on the grid.**
- The topics follow the exam's own mix (Number 7%, Algebra 54%, Functions 28%, Statistics 11%: the middle of each
  range the app already uses for the "Regents ready" bar).
- A set draws from skills the student has finished or is working on. "Mix in every topic" (a switch next to the
  button) draws from all of them. When her own skills give fewer than 5 questions, the set mixes in every topic by
  itself and says so in one line; with 5 to 8 it stays her own and says how many there are.
- The button appears under the "Regents ready" bar on the skill tree tab once 8 skills are done. Its title shows the
  real number of questions ("9 questions"), never minutes. "Stop for now" keeps her place for the visit.
- **No timer.** At the pace of the real exam (3 hours for 82 credits) a set of this size is about 45 minutes; most
  students will take less or more, and nothing counts the time.
- **Every question is our own.** Nothing is copied from a released exam: no wording, numbers, names or contexts.
  NYSED's own released exams are linked below for you to use directly.

What the student sees while working:

- Multiple choice: four choices. Each of the three other choices is the answer a real common mistake leads to, checked
  by the math engine. After a pick that is not right, the app asks that mistake's guiding question. Only a right
  FIRST pick earns the 2 credits, as on the exam (no partial credit on Part I), and only that counts toward finishing
  a skill, so a guess never does.
- Shown work: the usual sheet, checked line by line as always, plus one sentence on how the work would likely earn
  credit, for example "On the Regents, this would earn 1 of 2 credits. Fix line 3 to earn both."
- A formula sheet (a button after the question's choices and buttons, or under the work on a shown-work question, so
  the question comes first; closed at first, and then as she leaves it; it is also in the toolbox on the skill tree tab) and one line
  about the calculator, in the "You are here" card beside the set.
- A question never shows which choice is right before she picks, and the page holds no answer key in anything a
  student could read: a browser check looks through every word, label and attribute before each pick.

What the student sees at the end: the questions that earned credit first, then the skills to practice (each opens on
the skill tree), then credits by part behind "See credits by part", and two sentences: "You earned 8 of 20 credits. On
recent Regents, about 1 in 3 credits was enough to pass." and "Partial work earns credits too. Write what you can on
every part." Never a scale score.

What you see as her teacher (English only, on her screen, this visit only):

- The short card behind "Card for your teacher" does not change: still five items or fewer.
- Under its "Details": one line, for example "Regents practice, set 1: 9 of 9 questions tried (Part I: 6 of 6 tried,
  8 of 12 credits; Part II: 2 of 2 tried, 3 of 4 credits; Part III: 1 of 1 tried, 4 of 4 credits); 15 of 20 credits,
  75% next to about 35% to pass (rough guide from one short set); skills behind the missed credits: …." A set she
  stopped early says so: a part she never reached reads "Part III: not tried (1 question, 4 credits)", and the credits
  read "13 of 16 credits on the 8 questions tried (20 credits in the set)". The set's line in the teacher notes says the same.
- In the teacher notes: one row per question (its part, its skill, its kind, the tries, the credits, the mistakes named).
- Class totals count a Regents question as "custom", like a problem a student typed: finished or not, and which
  mistake types came up. Nothing else is sent, and nothing is stored.

## Sources, and what each one was used for

All of NYSED's documents below were read from www.nysedregents.org (the Algebra I page is
https://www.nysedregents.org/algebraone/). www.nysed.gov could not be reached when this was built (November 12, 2026),
and not on November 13 either.

| Document | Used for |
|---|---|
| Regents Examination in Algebra I, **Rating Guide, June 2026** (exam of June 17, 2026) | The credit rules. Page 2, "Mechanics of Rating" (correct variations are allowed). **Page 3, "General Rules for Applying Mathematics Rubrics"**: II Full-Credit Responses, III Appropriate Work, IV Multiple Errors (1 credit off for each computational, graphing or rounding error; at most 2 off on a 4-credit question and 3 off on a 6-credit question; what a conceptual error is). Pages 4 to 6, the Part II rubrics (questions 25 to 30): one computational error earns 1 of 2, one conceptual error earns 1 of 2, the answer with no work earns 1 of 2. Pages 7 to 10, the Part III rubrics (questions 31 to 34): the levels 4, 3, 2, 1, 0, with "one conceptual error" at 2 of 4 (question 32) and the "..., but no further correct work is shown" levels. Pages 11 and 12, the Part IV rubric (question 35): the levels 6 to 0. Pages 13 and 14, "Map to the Learning Standards": which cluster each question tests |
| **Rating Guide, August 2026** (exam of August 18, 2026) | A second set of rubrics, to see that the same patterns hold (they do: the General Rules are word for word the same) |
| **The June 2026 exam booklet** | Only the format: the directions printed at the top of each part (Part I: "No partial credit will be allowed"; Parts II to IV: "a correct numerical answer with no work shown will receive only 1 credit"), the cover's line that a graphing calculator and a straightedge must be available, and the "Reference Sheet for Algebra I" on its last page (page 23). No question was copied or adapted |
| **Scoring Key, June 2026** | Only to see that Part I has 24 questions with one right choice of four |
| **Conversion charts**, January, June and August 2025 and 2026 | The pass line (below) |
| NYSED, *Educator Guide to the Regents Examination in Algebra I (Next Generation)*, 2023 | The exam's figures: 35 questions, 82 credits, Part I 24 questions at 2 credits, Part II 6 at 2, Part III 4 at 4, Part IV 1 at 6, 3 hours; and the share of credits per category (Number 4 to 10%, Algebra 48 to 61%, Functions 24 to 32%, Statistics 7 to 15%). These are **as quoted in the owner's prompt, not yet checked against NYSED** (the guide is on www.nysed.gov, which could not be reached) |

What the documents we could read say about those Educator Guide figures: the June 2026 booklet itself states "four
parts, with a total of 35 questions" and prints the credits of each part (48 + 12 + 16 + 6 = 82), and every
conversion chart runs from 0 to 82 raw credits. The two Rating Guides' own standards maps give these shares of
credits: June 2026: Number 7.3%, Algebra 51.2%, Functions 29.3%, Statistics 12.2%; August 2026: Number 7.3%, Algebra
53.7%, Functions 26.8%, Statistics 12.2%. Each is inside the quoted range. That fits the quoted ranges; it does not
replace reading the Educator Guide. The same ranges set the topic mix of the "Regents ready" bar (`game.regents` in
`src/tree-config.js`, built in October 2026 from search results quoting the guide), so that older open item stands
exactly here too: consistent with both 2026 Rating Guides, not yet read from the guide itself.

## How credit is worked out

The math engine decides which lines are right, exactly as it does everywhere in the app. The credit rules only turn
that into credits, the way the Rating Guide's General Rules do.

1. **Full credit**: the work is correct, finished, and shown. A line that only copies the question as it is shown,
   or repeats a line already written, does not count as work shown: the question copied and then the right answer is
   "a correct answer with no work" (rule 4), and the question copied and then another answer earns nothing. This
   applies to a question shown as one equation or expression, or as a system's two equations. It does not apply
   to a story (writing its equation is work), to a list of data (putting it in order is work) or to a function
   question where the first line is the substitution.
2. **Each computational, rounding or graphing error costs 1 credit**, when the rest of the work follows correctly
   from it. At most 2 credits come off a 4-credit question and 3 off a 6-credit question. On a 2-credit question, one
   such error earns 1 and two earn 0. When a question says "Round to the nearest hundredth" and the answer line is
   right but was never rounded (the exact roots, or more decimal places than asked), that is one rounding error; the
   student reads "Round your answer the way the question asks to earn more." The checker says the same on the sheet:
   no line is marked, and the work is not finished until the answer is written to that place ("Now round the answer
   to the place the problem asks for"). An answer that IS rounded to the place never loses this credit, whatever
   else is on its line: both roots written as x ≈ ±2.2, or the work and the answer on one line (2.5 ÷ 3 ≈ 0.83).
3. **One conceptual error earns half credit** (1 of 2, 2 of 4, 3 of 6), when the rest follows. A conceptual error
   and another slip both count (for example 1 of 4). The same conceptual error made twice counts once. Two different
   conceptual errors: no credit from this rule.
4. **A correct answer with no work shown earns 1 credit**, as the exam's own directions say. The exception is a
   question that is naturally done on a calculator (see below): there the answer line alone earns full credit.
5. **Correct work that stops early** earns what the question's own rubric says for the point it reached (the Rating
   Guide's "..., but no further correct work is shown" lines). Each question carries those levels as data. Correct
   work followed by a line with a slip never earns less than the level its correct lines had already reached: the
   student reads "your work before line 5 would earn 4 of 5 credits. Fix line 5 to earn more."
6. **Otherwise 0**: not enough correct work.

Two limits, said plainly to the student:

- **"A teacher would decide."** After a flagged line, the app counts "one error, the rest following correctly" only
  when the engine can compare each later line with the line before it. For some work it cannot: systems with two
  letters, graphs, data lists, lines like "no solution". Then the work before the flagged line keeps the credit its
  rubric level had reached (rule 5). Only when it had reached no level does the app give no partial credit and say
  that on the Regents a teacher would decide.
- **"Your teacher checks this."** An explanation, a justification or a label is credit the app cannot check. It is
  shown apart, with its credits, and is never counted as earned or lost. A 6-credit question with a 1-credit
  explanation is shown as "5 credits" plus "your teacher checks 1 more". If a student types that explanation (or
  what the answer means, such as "8 crates") on the sheet under finished work, the finished work is scored by itself
  and the extra line is left for the teacher; it is never counted as a slip. That holds for any line typed under
  the finished work, a mistaken conclusion included (c ≥ 8 for c ≤ 8.5): the app does not judge it. The sheet may
  still mark that line "take another look", because that is the engine's verdict on the line. When the engine cannot
  read that line as math (a sentence), the words under it say "This line is for your teacher to read." in place of
  "I can't read line n … Then check again", and the teacher's line says to write it on paper.

What the app cannot see at all: whether a required method was used ("algebraically", "graphically": the General Rules
give half credit for another method), and whether the work is laid out so a rater can follow it.

Which error is which type comes from the table further down. Please read it.

### Worked example 1: a 2-credit question

Solve 5x − 3(x − 4) = 20.

| The student writes | The engine says | Credit | Why |
|---|---|---|---|
| 5x − 3x + 12 = 20, then 2x + 12 = 20, then 2x = 8, then x = 4 | every line is right, and it is finished | 2 of 2 | correct work and a correct answer |
| 5x − 3x − 12 = 20, then 2x − 12 = 20, then 2x = 32, then x = 16 | line 1 has a slip (a sign lost while distributing: computational); lines 2 to 4 each follow from the line before; x = 16 is finished work on those numbers | 1 of 2 | "Appropriate work is shown, but one computational error is made." The message: "On the Regents, this would earn 1 of 2 credits. Fix line 1 to earn both." |
| x = 4 | right, finished, but one line | 1 of 2 | the answer with no work shown |
| 5x − 3(x − 4) = 20, then x = 4 | both lines are right, and it is finished | 1 of 2 | copying the question is not work: still the answer with no work shown |
| 5x − 3(x − 4) = 20, then x = 5 | line 2 has a slip | 0 of 2 | copying the question is not work, and the answer is not right. "Fix line 2 first. ..." |
| 5x − 3x − 12 = 20, then 2x − 12 = 20, then 2x = 8, then x = 4 | line 1 has a slip; line 3 does not follow from line 2 (a second slip) | 0 of 2 | two errors; the right answer came from work that does not lead to it |
| 5x − 3x − 12 = 20, then 2x − 12 = 20 | line 1 has a slip, and the work is not finished | 0 of 2 | not enough correct work. The message never says "0": "Fix line 1 first. On the Regents, each correct step can earn credit." |

### Worked example 2: a 4-credit question

Solve 2x² − 6x = 20. Its rubric data adds two "no further correct work" levels: the equation in standard form (1)
and the factored equation (2).

| The student writes | Credit | Why |
|---|---|---|
| 2x² − 6x − 20 = 0, then x² − 3x − 10 = 0, then (x − 5)(x + 2) = 0, then x = 5 or x = −2 | 4 of 4 | correct work and both answers |
| ..., then (x + 5)(x − 2) = 0, then x = −5 or x = 2 | 3 of 4 | one factoring error, the rest following (the Rating Guide groups "one computational or factoring error") |
| ..., then (x + 5)(x − 2) = 0, then x = 5 or x = −2 | 2 of 4 | two errors |
| ..., then (x − 5)(x + 2) = 0, then x = 5 | 3 of 4 | one of the two solutions found (the Rating Guide, June 2026, question 32, level 3: "appropriate work is shown to find either" point) |
| 2x² − 6x − 20 = 0, then x² − 3x − 10 = 0, then (x − 5)(x + 2) = 0 and no more | 2 of 4 | correct up to the factored equation, no further correct work |
| 2x² − 6x − 20 = 0 and no more | 1 of 4 | a correct equation in standard form, no further correct work |
| x = 5 or x = −2 alone | 1 of 4 | the answers with no work |

For comparison, the Rating Guide's own 4-credit rubric for a quadratic and a line (June 2026, question 32, page 8)
has these levels: 4 = both points with algebraic work; 3 = one computational or factoring error, or both x-values
with no further correct work, or one of the two points; 2 = two computational or factoring errors, or one conceptual
error, or the factored equation with no further correct work, or a correct substitution into the quadratic formula
with no further correct work, or a method other than algebraic; 1 = a correct quadratic equation in standard form
with no further correct work, or the answers with no work; 0 = not enough correct work, or a correct response from
an obviously incorrect procedure.

## The error types, for a teacher to confirm

Every mistake the app can name carries one of four types: computational, conceptual, rounding or graphing. The
Rating Guide (page 3) defines them only by example: a conceptual error "involves a more serious lack of knowledge or
procedure", such as "using the incorrect formula", "choosing the incorrect trigonometric function, or multiplying
the exponents instead of adding them when multiplying terms with exponents". We sorted the catalog by that test: a
slip while carrying out the right step is computational; a different rule, a missing idea or the other quantity is
conceptual. Where we were least sure, the last column, "OK / change", says "please confirm".

How to review: for each row, write **OK** or the type you would give in the "OK / change" column (most of all the rows
that say "please confirm"; a blank there means we were more sure, but you can write in it too). Mark up a printed copy,
or tell the owner the mistake's name and the type you would give. You never need to open the code: the owner makes
each change (it is one word, `errorType` in `src/problems.js`). One question can also count a mistake another way in
its own rubric.

The type matters only on 4- and 6-credit questions (on a 2-credit question either kind of single error earns 1).

<!-- the table is checked by test/regents.js: every mistake, its label and its type -->
The 83 mistakes: 22 computational, 56 conceptual, 1 rounding, 4 graphing. 26 rows are marked "please confirm".

| Mistake | What it is | Type | Why | OK / change |
|---|---|---|---|---|
| `distribute-partial` | Distributed to only part of the parentheses | computational | The right step (distribute) carried out on only some of the terms: a slip in doing it, not a different rule. | please confirm |
| `distribute-negative` | Sign error with a negative and parentheses | computational | A sign lost while distributing: a sign slip inside a correct step. |  |
| `move-term-sign` | Moved a term to the other side without changing its sign | computational | A term moved across the equals sign with its sign unchanged: a sign slip. |  |
| `divide-one-term` | Divided only some of the terms | computational | The right operation done to only some of the terms. |  |
| `inverse-operation` | Used an opposite operation that doesn’t undo the step | conceptual | An operation that does not undo the step: the procedure itself is off. |  |
| `divided-other-order` | Divided in the other order | computational | The right operation (divide) with the two numbers the other way round; computational keeps the credit an unnamed slip got. Teacher to confirm (it could be conceptual, like `inverse-operation`). | please confirm |
| `sign-slip` | Lost or changed a negative sign | computational | A negative sign lost or changed. |  |
| `arithmetic` | Arithmetic slip | computational | A number worked out with a slip. |  |
| `combine-unlike` | Combined unlike terms | conceptual | Unlike terms put together: the rule for like terms is not being used. |  |
| `inequality-flip` | Didn’t flip the inequality after multiplying or dividing by a negative | conceptual | The symbol not reversed after dividing by a negative: a rule the standard asks for is missing. | please confirm |
| `inequality-endpoint` | Changed whether the boundary is included (< vs ≤) | computational | The symbol copied with or without the 'or equal to' bar: a copying slip. | please confirm |
| `square-binomial` | Squared a sum term by term | conceptual | (a + b)² worked as a² + b²: a different, untrue rule. |  |
| `factoring` | Factors don’t multiply back to the original | computational | The Rating Guide groups 'one computational or factoring error' together at 1 credit off (June 2026, question 32). |  |
| `called-prime` | Said it can’t be factored when it can | conceptual | Saying it cannot be factored when it can: the method was not tried. |  |
| `zero-product` | Solved the factors with the sign flipped | computational | Each factor set to zero, with a sign slip in the small equation. | please confirm |
| `lost-solution` | Lost a solution | computational | One of two solutions found with correct work. The Rating Guide takes 1 credit for it (June 2026, question 32, level 3: "appropriate work is shown to find either (0, 3) or (3, −3)"), not half. | please confirm |
| `extra-solution` | Added a value that doesn’t work | conceptual | A value kept that does not make the problem true. |  |
| `exponent-rules` | Exponent rule error | conceptual | The Rating Guide's own example of a conceptual error: multiplying exponents instead of adding them. |  |
| `power-skipped-coefficient` | Raised the letter to the power but not the number in front | conceptual | (5x³)² written 5x⁶: the power rule used on the letter only, a rule misapplied. Teacher to confirm (it could be computational, like a slip in one factor). | please confirm |
| `zero-power-is-zero` | Thought a zero exponent makes the term 0 | conceptual | 2x⁰ written 0, or (8x⁴) ÷ (8x⁴) written 0: what a zero power means was missed. Teacher to confirm. | please confirm |
| `like-terms-exponent` | Changed the exponent when adding like terms | conceptual | x + x written as x²: adding treated as multiplying. |  |
| `setup-reversed-order` | Wrote a subtraction in reverse order | conceptual | 'Subtract A from B' set up as A − B: the words were turned into another expression. |  |
| `fraction-clearing` | Didn’t multiply every term when clearing a fraction | computational | The right step (multiply both sides) done to only some of the terms. |  |
| `changed-symbol` | Changed the symbol between lines | computational | The relation symbol copied as another one between lines. |  |
| `changed-type` | Turned an expression into an equation | conceptual | An expression turned into an equation: a different kind of object. |  |
| `substituted-same-equation` | Put the expression back into the equation it came from | conceptual | The expression put back into the equation it came from: the method cannot work. |  |
| `elimination-alignment` | Added or subtracted equations without lining up like terms | conceptual | Equations added without lining up like terms: the method is not being followed. |  |
| `special-case-mixup` | Mixed up “no solution” and “infinitely many solutions” | conceptual | 'No solution' and 'infinitely many' mixed up: what the last line means. |  |
| `forgot-plus-minus` | Forgot the ± when taking a square root | conceptual | One square root instead of two: a missing idea, and it loses a solution. | please confirm |
| `negative-square` | Squared a negative without parentheses (−3² instead of (−3)²) | computational | −3² entered for (−3)²: a sign slip when squaring. | please confirm |
| `discriminant-sign` | Sign slip in b² − 4ac | computational | A sign slip while working out b² − 4ac. |  |
| `neg-b-dropped` | Used b instead of −b in the quadratic formula | computational | b used for −b: a sign slip in a correct formula. |  |
| `formula-denominator` | Divided by 2 instead of 2a in the quadratic formula | computational | 2 written for 2a under a correct formula: a slip in copying it. | please confirm |
| `complete-square-unbalanced` | Added the number to only one side when completing the square | conceptual | A number added to one side only: the equation is no longer the same. | please confirm |
| `word-setup` | Equation doesn’t match the story | conceptual | The equation does not match the story. (A Part IV rubric may count one wrongly written equation as 1 credit off: an item can say so in its own rubric.) | please confirm |
| `rate-start-swap` | Mixed up the starting amount and the amount that changes | conceptual | The starting amount and the rate swapped: the model does not match the story. |  |
| `add-vs-multiply` | Added the change when it should be multiplied, or the reverse | conceptual | A linear model where the change is multiplied, or the reverse: the kind of model is off. |  |
| `setup-wrong-operation` | Used an operation that doesn’t match the words | conceptual | An operation that does not match the words. |  |
| `growth-factor-rate` | Used the percent rate instead of the growth factor | conceptual | The percent rate used as the growth factor: the formula is used with the other number. |  |
| `inequality-words` | Mixed up “at least” and “at most” | conceptual | 'At least' and 'at most' mixed up: the words turned into the opposite symbol. |  |
| `one-side-only` | Changed one side only | conceptual | One side changed and not the other: the idea of keeping an equation balanced. | please confirm |
| `order-of-operations` | Order of operations slip | conceptual | Operations done in another order: a rule, not a slip in a number. | please confirm |
| `dropped-variable` | Dropped the letter | computational | The letter left off while combining: a copying slip. | please confirm |
| `add-across-fractions` | Added the tops and the bottoms | conceptual | Tops and bottoms added: a different, untrue rule. |  |
| `fraction-divide-flip` | Divided fractions without flipping the second one | conceptual | Dividing fractions without the reciprocal: the procedure is missing a step. |  |
| `inverse-inside-side` | Took a term away inside one side instead of combining | conceptual | A term taken away inside one side as if it were being undone: two procedures confused. |  |
| `combine-numbers` | Got a different total for the plain numbers on one side | computational | The plain numbers of one side added to another total, the letter terms and the method right: a slip in the arithmetic. | please confirm |
| `slope-flipped` | Put the change in x over the change in y | conceptual | Change in x over change in y: the formula upside down ('using the incorrect formula' is the Rating Guide's example). |  |
| `rate-ignores-x-step` | Used the change in y without dividing by the change in x | conceptual | The change in y used as the slope with no division: the formula is not used. |  |
| `variable-canceled-to-zero` | Wrote x = 0 when the x terms canceled | conceptual | x = 0 written when the x terms canceled: what the last line means. |  |
| `less-than-order` | Wrote a “less than” subtraction in reverse order | conceptual | '5 less than a number' written 5 − n: the words turned into another expression. |  |
| `rounding-precision` | Rounded too early or to another place | rounding | Rounded too early or to another place: the Rating Guide's 'rounding error'. |  |
| `exact-needed` | Rounded when the exact answer was needed | rounding | A rounded decimal where the exact value was expected (no rounding asked): the Rating Guide's 'rounding error'. |  |
| `vertex-sign` | Read the vertex with the sign of h flipped | computational | The vertex read with the sign of h flipped: a sign slip. | please confirm |
| `complete-square-half` | Used b instead of half of b when completing the square | conceptual | b used where half of b belongs: the procedure for completing the square. |  |
| `complete-square-take-away` | Took away a different amount than was added when completing the square | computational | The right method with another amount taken away: a slip in the number. |  |
| `shift-direction` | Shifted the graph the opposite way for f(x + k) | conceptual | f(x + k) read as a shift the other way: what the notation means. |  |
| `median-unsorted` | Took the middle number without putting the data in order first | conceptual | The middle of the unsorted list: a step of the procedure is missing. | please confirm |
| `mean-median-mixup` | Mixed up the mean and the median | conceptual | The mean given for the median, or the reverse: the other statistic. |  |
| `quartile-include-median` | Counted the median in both halves when finding Q1 and Q3 | computational | The right method with the median counted in both halves: a slip in which values go where. | please confirm |
| `iqr-vs-range` | Found the range instead of the IQR | conceptual | The range given for the IQR: the other statistic. |  |
| `population-sd` | Mixed up the sample and the population standard deviation | conceptual | The other standard deviation: the other statistic. |  |
| `association-sign` | Mixed up a positive and a negative association | conceptual | Positive and negative association mixed up: what the direction means. |  |
| `r-sign-strength` | Read a negative r as a weak correlation | conceptual | A negative r read as weak: what r measures. |  |
| `freq-vs-value` | Mixed up a data value with how many times it appears | conceptual | A count given where a data value is asked for: what the question asks. |  |
| `histogram-bin-edge` | Counted a value on the edge of an interval in the interval next to it | graphing | A value counted in the neighbouring interval while making the histogram: a slip in the display. | please confirm |
| `sequence-n-off-by-one` | Used n where the formula needs n − 1 | conceptual | n used for n − 1: the first term is multiplied by the ratio once too often. | please confirm |
| `exp-division-reversed` | Used the ratio upside down | conceptual | The ratio taken upside down: growth read as decay, or decay as growth. | please confirm |
| `exp-ratio-not-root` | Used the change over two or more steps as the change for one step | conceptual | The change over several steps used as the change for one step: how the steps multiply. | please confirm |
| `exp-start-not-at-zero` | Used a starting value that is not at x = 0 | conceptual | The first value given used as the value at x = 0: what the number in front means. | please confirm |
| `shift-axis-swap` | Mixed up a change left and right with a change up and down | conceptual | A horizontal change read as a vertical one, or the other way: what the notation means. | please confirm |
| `association-strength` | Mixed up how strong the association is | conceptual | Strong and weak association mixed up: what the strength means. | please confirm |
| `input-output-swap` | Mixed up the input (x) and the output (y or f(x)) | conceptual | Inputs and outputs mixed up: what the function means. |  |
| `non-viable-answer` | Gave an answer that can’t happen in the story | conceptual | An answer that cannot happen in the story: the context was not used. |  |
| `intercept-axis-swap` | Mixed up the x-intercept and the y-intercept | conceptual | The x-intercept and the y-intercept mixed up: what each one means. |  |
| `mixed-measures` | Compared a center of one group with a different kind of measure for the other | conceptual | A center compared with a spread: unlike measures. |  |
| `center-only` | Compared only the centers and left out the spread | conceptual | Only the centers compared when the spread is asked for too: part of the idea is missing. |  |
| `correlation-as-cause` | Said one thing causes the other just because they are linked | conceptual | A link read as a cause: the idea the standard names. |  |
| `early-values-only` | Decided which grows faster from only the first few values | conceptual | Growth judged from the first few values: the idea of long-run growth. |  |
| `coordinates-swapped` | Swapped x and y in a point | graphing | A point plotted with x and y swapped: a slip on the graph. |  |
| `boundary-dashed-solid` | Used a dashed line for ≤ or ≥, or a solid line for < or > | graphing | A dashed line for a solid one, or the reverse: a slip on the graph. |  |
| `shaded-wrong-side` | Shaded the other side of the boundary | graphing | The other side shaded: a slip on the graph. |  |
| `interval-uses-y` | Wrote an interval with y-values instead of x-values | conceptual | An interval written with y-values: what 'where it increases' means. |  |
| `compare-wrong-feature` | Compared a different feature than the one asked about | conceptual | Another feature compared than the one asked for. |  |
| `other` | Other or unclear | computational | A slip the checker cannot name is counted the mildest way, as one computational error (on a graph problem, as one graphing error). |  |

A slip the checker flags but cannot name counts as one computational error, or as one graphing error on a graph
question.

## The pass line

The app never shows a scale score: the conversion from credits to a scale score is set again for every exam. What it
shows instead is how few credits have been enough to pass. On each chart below, this is the lowest number of raw
credits (of 82) that converts to a scale score of 65; on every one of them it is also the first raw score at
performance level 3.

| Exam | Chart file (nysedregents.org/algebraone) | Raw credits that convert to 65 | Share of 82 |
|---|---|---|---|
| January 2025 | algone-12025-cc.pdf | 29 | 35.4% |
| June 2025 | algone-62025-cc.pdf | 29 | 35.4% |
| August 2025 | algone-82025-cc.pdf | 29 | 35.4% |
| January 2026 | algone-12026-cc.pdf | 28 | 34.1% |
| June 2026 | algone-62026-cc.pdf | 29 | 35.4% |
| August 2026 | algone-82026-cc.pdf | 29 | 35.4% |

So the owner's "28 to 29 of 82" is confirmed: 29 on five of the six charts and 28 on one (January 2026). On each chart
one credit fewer converts to 64. The app uses 35% for the share, says it to students as "about 1 in 3 credits", and
keeps every number above in `regents.passLine` in `src/tree-config.js`. Add a line there after each new exam.

On the card for the teacher the set's share of credits is shown next to 35%, labeled **"rough guide from one short set"**.
It is 9 questions, not 35, with our questions, not NYSED's, and with fixes allowed: it says where a student stands
on these skills today, not what the student would get in June.

## The calculator, and which questions give full credit for the answer alone

Students see: "You can use a graphing calculator, like on the Regents. If you don't have one, ask your teacher." The
exam's cover says a graphing calculator and a straightedge must be available.

Some questions are done on the calculator, so there is no work to show. For these the answer line alone earns full
credit (the Rating Guide's regression rubric, June 2026 question 33, asks only for the equation, r and the word
"strong"). A question is marked this way (`calculator: true`) when it asks for:

- the equation of a regression line (no question of this kind yet: see "Clusters with no template yet");
- the correlation coefficient r;
- a root or another value "rounded to the nearest tenth" (or hundredth) that the calculator gives, such as a sample
  standard deviation.

In the questions written so far, 12 are calculator questions: 3 with rounded roots of a quadratic, 3 that ask for r,
3 that ask for r and the strength and direction of the association, and 3 with a sample standard deviation.

A rounding slip on such an answer still costs 1 credit, and so does an answer that was never rounded (the exact
roots where the question says "Round to the nearest hundredth"). On the r questions the app checks all 4 credits,
with nothing left for the teacher: r and the direction with no word for the strength earns 2 of 4, because the
Rating Guide's last credit is for "strong" (June 2026, question 33). Every other question follows the exam's rule: the answer with
no work earns 1 credit.

Two edges are left as they are. Exact roots with a radical that is not simplified, such as (6 ± √48)/2, are read
by the engine as work that is not finished, so the student sees "Keep going" and the engine's tip to simplify, not
the rounding sentence. And on a question that is not a calculator question, one answer line left unrounded is still
"an answer with no work" (1 credit).

## The formula sheet

`data/regents-reference.json` is our own layout of every formula and fact on NYSED's "Reference Sheet for Algebra I"
(the last page of each exam; read from the June 2026 booklet): the 4 conversions, the 6 conversions across
measurement systems, and the 13 formulas (quadratic equation, quadratic formula, axis of symmetry, slope, the two
forms of a linear equation, exponential equation, annual compound interest, arithmetic and geometric sequences,
interquartile range, and the two outlier boundaries). Formulas are facts; the headings, order and words are ours,
in English and Spanish. The app links to NYSED's own sheet.

## NYSED's released exams

Past exams, rating guides, model response sets, scoring keys and conversion charts are at
https://www.nysedregents.org/algebraone/. Use them directly with students for real questions; the app links there
and never reproduces one.

## What to check by hand

1. The error-type table above, most of all the rows marked "please confirm": write OK or your type in its "OK / change"
   column and hand it to the owner (see "How to review" there).
2. One set, start to finish: do the credit sentences match what you would give?
3. The questions marked as calculator questions.
4. The Educator Guide figures, when www.nysed.gov is reachable.
5. A handful of multiple-choice questions on radicals and on data lists: is each other choice a mistake your
   students really make? (See the last paragraph of "The questions".)
6. The rubric steps of a few 4- and 6-credit questions (in `data/regents-items.json`, under `rubric`): they are our
   reading of the "..., but no further correct work is shown" lines of the Rating Guides.
7. The 6-credit questions' levels for graphs with no equation written (see "The 6-credit questions" below): the
   Rating Guide has no exact level for that paper, so 1, 2 and 3 are our reading. Please confirm.
8. A known limit of the grid on the 6-credit questions: it marks points and does not draw the two lines, so a
   student does not see the graphs cross on the screen. She marks two points of each line and the crossing point.
9. A slip that the student puts right on the next line, leaving the first line as it is. For Solve 5x − 3(x − 1) =
   21, the lines 5x − 3x − 3 = 21, then 2x + 3 = 21, then 2x = 18, then x = 9 count as two errors: line 1 has the
   slip, and line 2 does not follow from line 1. That is 0 of 2, with the right answer, and the student reads "Fix
   line 1 first." Going back and fixing line 1 earns both credits. The Rating Guide does not settle this case. Is
   it how you would rate that paper?
10. The 174 multiple-choice questions in words (see "The questions"): the mistake named for each other choice is
    the template's, not the engine's own detector's. Whether they stay is the owner's decision.

## The questions

All of the questions are written as templates (`scripts/regents-templates*.js`): a template is one kind of question
with its numbers left open. A generator (`scripts/regents-gen.js`) fills in the numbers, and the math engine checks
every question before it is kept. The result is `data/regents-items.json`, and `test/regents-items.js` checks it again
on every test run. Nothing is taken from a released exam: the test compares every question with a fingerprint of the
June 2026 exam (hashes only, the exam's words are not in this project) and finds no shared run of words and numbers.

<!-- item counts: {"items":538,"part1":370,"part2":108,"part3":47,"part4":13,"grid":36,"calculator":12} -->
**538 questions from 177 templates.**

| | Number | Algebra | Functions | Statistics | All | Done on the grid | Calculator questions |
|---|---|---|---|---|---|---|---|
| Like Part I: multiple choice, 2 credits | 18 | 187 | 123 | 42 | **370** | 0 | 0 |
| Like Part II: shown work, 2 credits | 9 | 50 | 31 | 18 | **108** | 14 | 9 |
| Like Part III: shown work, 4 credits | 2 | 27 | 12 | 6 | **47** | 9 | 3 |
| Like Part IV: shown work, 6 credits | 0 | 9 | 4 | 0 | **13** | 13 | 0 |

How the share of each category compares with the exam's own mix (Number 7%, Algebra 54%, Functions 28%, Statistics
11%, the middle of each range, **as quoted in the owner's prompt, not yet checked against NYSED**): multiple choice
5 / 51 / 33 / 11, two-credit 8 / 46 / 29 / 17, four-credit 4 / 57 / 26 / 13. A set does not depend on these shares:
it draws the category of each question by the exam's mix first, then a skill, then a question. Over 500 sets made
from this file the questions came out Number 6%, Algebra 53%, Functions 31%, Statistics 10%, every set had 9
questions, and every set had one on the grid. When the draw gives no grid question, one is put in: a grid skill
picked evenly among the grid questions of the kinds in the set, then a question of it, in place of one question of
its kind. So the grid question is the four-credit one in about 4 sets of 10 and a two-credit one in about 6 of 10,
and no skill has the four-credit place in more than about 1 set in 6. (Before this, the four-credit question was a
grid question in about 8 sets of 10, and one skill, graphing a system of inequalities, had it in half of them.) The
cost: the four-credit place leans a little toward Functions (the grid skills are mostly there). More grid templates
in Algebra would even that out.

What each kind of question is:

- **Multiple choice.** Four choices. 114 of the 118 Algebra I skills have at least three (the other four are listed
  below with the reason). Each of the 1,110 other choices is the answer a real common mistake leads to, and it was kept
  only when the engine flagged it and named that very mistake; a question with fewer than three such choices was thrown
  away (32 were). There are two kinds, and they are not equally strong:
  - *A problem the engine works itself* (196 questions, 588 other choices: "What is the solution to 3x + 7 = 25?").
    The engine's own detectors look at the line of work behind each choice and name the mistake. The template only
    proposes; a choice the engine names another way is dropped.
  - *A question in words* (174 questions, 522 other choices: "Which inequality models the story?", "What does 35
    stand for?"). Here the engine reads the choices, the right one and the mistake behind each other one from the
    question's own hidden markup, as it does for the app's meaning questions. So for these the mistake's name is the
    template's. To keep the math honest, 150 of them also carry an ordinary problem behind the question that the
    engine works out: the right choice must finish it and each other choice must be flagged (219 such checks, and for
    165 of those choices the engine's own detectors gave the same name). The remaining 24 are pure meaning questions
    (what a number in a formula stands for, whether a link proves a cause): nothing there can be worked out, so a
    teacher's eye is the check. After a pick, the app names the slip and shows that mistake's guiding question. For
    39 of these other choices no question in the catalog fits (an x in the exponent, a unit conversion with no x,
    "how many solutions"), so the app names the slip and only says "Look again and choose another answer."
  - No question is in the file twice: two questions with the same words and the same four choices, in any order,
    count as one, and the generator keeps the first.
- **Shown work.** Each has its worked solution, which the engine finishes line by line, and its own rubric data.
  Each template also plants slips (411 in all): work with one real mistake in it, or work that stops early, with the
  credit that the rubric gives it. The generator and the test both check that the credit rule gives exactly that.
  19 of them (6 four-credit, all 13 six-credit) have a piece the teacher checks, 1 credit each.
- **On the grid.** Graph a line, an inequality, an absolute value function, an exponential function (2 credits);
  graph a system of inequalities, a parabola with its vertex, zeros and y-intercept, a function in two pieces (4
  credits); and every 6-credit question.
- **The 6-credit questions** are a short story, then a numbered list: write the two equations (or the two
  inequalities), graph them on the grid, state the point (or a pair that works), and explain. The explanation is
  1 credit that the app shows as "your teacher checks this". Three kinds: two amounts that go down, two plans or
  plants that go up, and two limits (a system of inequalities). Of the 5 credits the app checks, all 5 need the
  equations written and graphed and the point stated (Rating Guide, June 2026, question 35: "written and graphed
  correctly"). Work that stops early: both equations and both graphs 4; both equations and the point 3; both
  equations 2; one equation 1; the point alone 1. For graphs with no equation written, our reading, for a teacher
  to confirm: one graph 1, both graphs 2, both graphs and the point 3. The marks on the grid earn the same credits
  whether "Write this line" puts them on one line or on several.
- **Calculator questions** (the answer line alone earns full credit): roots rounded to the nearest hundredth, the
  correlation coefficient r, r with the strength and direction of the association, and a sample standard deviation.

Where the app is stricter than a rater, because of what the engine can compare: for systems, graphs, data lists,
formulas with several letters and function notation, the app cannot count "one error, the rest following
correctly". There, work with a flagged line keeps the credit of the rubric step its correct lines reached before
that line, and gets "a teacher would decide" only when it reached none. 63 of the 108 two-credit questions and 26 of
the 47 four-credit ones are plain solve, simplify or factor problems in one letter, where "one slip, the rest
following" is counted.

The four mistake names used most for the other choices are a lost or changed sign (127), adding where the change is
multiplied or the reverse (63), factors that do not multiply back (60) and an arithmetic slip (57). The last one
needs a word: for a problem that is only numbers (a radical, a mean) the engine calls every other value an
arithmetic slip, so there the template, not the engine, decides which slip each choice comes from (the middle of the
unsorted list, the square taken out without its root, and so on). Please look at a few.

## Clusters with no template yet

By standard (New York State Next Generation Algebra I). A cluster is on this list when no question can be made for
it yet, or only part of it.

**No question at all**

| Standard | What it asks | Why there is no question |
|---|---|---|
| AI-A.REI.1a (cluster A-REI.A) | Explain each step of solving an equation, and say which property allows it | The answer is a reason in words. The engine checks lines of math, and the mistake catalog has no mistake for choosing the other property, so a multiple-choice question would have choices that come from nowhere. Skill `lin-justify-steps` |
| AI-N.RN.3b (part of cluster N-RN.B) | Say whether a sum or a product is rational or irrational | The engine reads the one-word answer, but the catalog has no mistake for it, so there is nothing real to build the other choices from. Skill `num-classify-sum-product`. (The other half of the cluster, N.RN.3a, radicals, has 29 questions.) |

**Shown work only, no multiple choice**

| Standard | What it asks | Why |
|---|---|---|
| AI-S.ID.5 (part of cluster S-ID.B) | Two-way tables: joint, marginal and conditional relative frequencies | The usual slip is dividing by the other total, and the catalog has no name for that. The 6 two-credit questions check the fraction the student writes. Skills `stat-two-way-table`, `stat-conditional-association` |

**Only part of the cluster**

| Standard | What is missing | Why |
|---|---|---|
| AI-S.ID.6a (cluster S-ID.B) | Finding the equation of the regression line (a common calculator question, 4 credits on the June 2026 exam) | The engine cannot read a regression equation as an answer yet. The questions here use a given line to predict, and find r |
| AI-F.IF.4, AI-F.IF.7, AI-F.IF.9, AI-S.ID.1 (clusters F-IF.B, F-IF.C, S-ID.A) | Questions that show a picture: a graph, a box plot, a histogram or a dot plot to read | A question has no picture yet. Graphs are told in words ("the segment from (−2, 3) to (4, −1)"), data are given as a list, and the student draws on the grid |
| AI-A.REI.11 (cluster A-REI.D) | Solving f(x) = g(x) from a graph or a table when the functions are not both lines (for example a line and an exponential), with a rounded answer | The engine finds where two lines cross. The questions here use two linear functions, or an exponential equation with a whole-number answer |
| AI-A.REI.7a (cluster A-REI.C) | The y-values of a line and a parabola that cross (both points) | The engine reads a system of two lines only. The questions ask for the x-values, from one equation in x |
| AI-A.APR.3 (cluster A-APR.B) | A rough graph from the zeros; zeros of a cubic | Only "what are the zeros of this factored quadratic" |
| AI-A.SSE.3c (cluster A-SSE.B) | Rewriting an exponential expression to show a rate for another time period (for example a monthly rate from a yearly one) | Only the rule b^(x + k) = b^k · b^x, 3 questions |
| AI-F.IF.7b (cluster F-IF.C) | Step functions and square root graphs | The grid questions here are absolute value and two-piece functions |
| every cluster | Credit for an explanation, a justification or a label | The app cannot check these. They are shown as "your teacher checks this", with their credits, and never counted |
| every cluster | "Solve algebraically" or "solve graphically" (the General Rules give half credit for another method) | The app cannot see which method was used |

Two skills are outside the exam and have no question of their own: compound inequalities and factoring ax² + bx + c
when a is not 1 (both marked as enrichment in the skill map). The second one is a helper skill on three questions.
