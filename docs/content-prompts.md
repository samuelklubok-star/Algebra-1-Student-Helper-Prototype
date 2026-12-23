# Content pipeline (small steps, part 1, section 5)

How practice content for a skill is written, checked and shipped. The owner's brief named this file as the pipeline to
use; it did not exist, so this is the first version, written for the foundations and linear-equations units (part 1)
and extended to every other unit (part 2). Everything below is run by `node scripts/content-gen.js`, which writes
`data/problems-pool.json`, `data/diagnostic-items.json`, `data/examples-pool.json`, `docs/content-report.md` and
`content/REPORT.md`; `test/content.js` and `test/examples.js` check the result on every `npm test`. The templates are
`scripts/content-templates.js` (part 1) and `scripts/content-templates-part2.js`, `-part2-quad.js` and `-part2-rest.js`
(part 2: number, expressions, quadratics; systems, exponential, sequences, linear functions, functions, statistics), and
`scripts/content-templates-part3-ext*.js` and `scripts/content-templates-part4-ext*.js` (the 49 skills filled in Parts 3
and 4: `FILL` in `scripts/content-gen.js`, each drawn last from its own random stream), and
`scripts/content-templates-a2.js` (step A2: the twelve skills' own questions, rule 11 below).

## What every skill gets

| Item | How many | Where it lives | Who checks it |
| --- | --- | --- | --- |
| Practice problems | at least 9: 3 easy, 3 typical, 3 harder, at least 3 of them short word problems | `data/problems-pool.json` (`pool: true`, loaded by `src/problems.js`) | the engine finishes every solution step; the sample's planted mistake is flagged on its line |
| Mistake practice | at least 3 questions per mistake type of the skill | `data/warmups.json` | `test/warmups.js` (each finished by the engine) |
| Worked examples | 3 (easy, typical, harder), every step with its move and why | `data/examples.json` (hand-written, part 1) or `data/examples-pool.json` (generated from the templates, part 2: the why is the move's one-line description, or a sentence from the step's shape where that would not fit, and a line that only repeats the line before is left out) | `test/examples.js` (`StepCheck.verifyExample` in both languages, the leak guard, a second check for letters) |
| A visual mapping | one or two pictures, or a stated reason for none | `data/skill-visuals.json` | `test/visuals.js` |
| Hints | one per mistake type (question, nudge, example) | the mistake catalog in `src/problems.js` | `test/run.js` (the leak guard) |
| Moves | the moves the skill uses | `moves` in `data/skills.json` | `scripts/check-skills.js` |
| Unlock diagnostic items | at least 8 short final-answer questions, so a retake gets new ones | `data/diagnostic-items.json` | `test/content.js` (each answer finished by the engine) |

Six branches (Ground work, expressions, linear equations, systems, growth and decay, quadratics) have two Regents-style
boss problems each (`game.bosses` in `src/tree-config.js`), original, finished by the engine (`test/game.js`); the other
five branches have none yet.

## Quality rules

1. **Original.** Nothing copied from Regents exams, textbooks or websites. The templates below make their own numbers
   and stories.
2. **Vary the structure, not just the numbers.** Each level of each skill draws from at least two shapes (the unknown on
   the left or the right, the constant first or last, a minus in front, a fraction coefficient, a story), so a set of
   nine is not one problem nine times.
3. **One change per line.** Every solution line is one move from the line before it (distribute, combine like terms,
   undo adding or subtracting, undo multiplying or dividing, ...). The engine checks each line against the previous one
   with `StepCheck.check`; a solution that skips a move is still accepted by the engine, but the templates write every
   move so "What's next?" and the warm-ups have a line for each.
4. **A planted mistake in each sample.** The sample work repeats the solution up to one line and makes one of the
   skill's common mistakes there (`mistake` names it). The generator keeps a problem only when the engine flags exactly
   that line; it also records whether the engine names the planted type, and the report shows the rate per skill.
5. **Nice numbers.** Whole-number or simple-fraction answers, coefficients up to 9, totals under 100 unless the story
   needs more; no answer is 0 or 1 for a Solve problem (they hide slips), and no two problems in a set share an answer
   when the shape allows.
6. **Short, kind words.** A story is at most three short sentences plus the question (the setting, the letter, and for the interpretation skill what to say about the answer), names its letter ("Let w be the number of
   weeks"), uses an everyday setting (saving, tickets, recipes, trips, phones, sports), and has a Spanish version with
   the same numbers and the same letter. No "wrong", "incorrect" or "failed" anywhere.
7. **No duplicates.** The normalized problem text is unique across the hand-written bank, the pool, the worked examples
   and the diagnostic items (word problems compare their hidden equations too).
8. **Verified or dropped.** A candidate the engine can't read, can't finish, or doesn't flag at the planted line is
   dropped. The report lists every skill that ends up short and why. For skills the engine can't read at all, nothing is
   shipped: the report proposes the engine extension instead. Nothing is marked verified that the engine (or, for
   letters, the second check in `test/examples.js`) did not actually check. A story that calls x a length, a width, a
   height, a time or a count (in either language) and whose equation has a negative solution must end by asking which
   value makes sense ("Then decide which value makes sense: a length can’t be negative." / "Luego decide qué valor tiene
   sentido: una longitud no puede ser negativa.", or the time or count version); the words that count are length, width,
   height, side, time, count and "number of" (and their Spanish). The generator drops a part-2 candidate without that
   sentence, and `test/content.js` checks the shipped stories the same way. A check-up item's story has the sentence
   taken off (the check-up takes one typed final answer that must hold every value), and `test/content.js` checks that.
9. **Stories with a numeric target (part 2).** For a skill whose reasoning the engine cannot read (a slope, an average
   rate, a mean, a term of a sequence, an intercept, a percent rate, a relative frequency, a prediction from a line), the
   problem is a story that asks the question, and its hidden target is the arithmetic that answers it
   (`Simplify (8 − 2)/(3 − 1)`, `Evaluate 20 + 5g for g = 6`). The student writes that arithmetic as the first line; it
   must equal the target (a wrong choice is a setup slip there), and every line after it is checked. A new story never
   names the arithmetic ("the change in y over the change in x"): choosing it is the skill (rule 11). What the engine cannot read at all (a graph, a classification, an
   interpretation in words, a two-letter equation) is dropped and listed with the extension that would unblock it.
10. **A sample never coincides with the answer.** A template guards the numbers for which its planted slip would give the
   right line anyway (2 + 2 = 2 · 2, a swapped pair of equal numbers): the generator drops such a candidate, and the
   dry run `node scripts/content-gen.js` prints any skill left short.

11. **The skill's own question (step A2).** A problem that counts for a skill asks what the skill is named for. Read
   only the words the student sees: would a teacher say "that is a question about *this* skill"? "Simplify 24/80" is not
   a question about two-way tables, and neither is a story that hands over the procedure ("subtract the first term from
   the second"). The checks are in `test/content.js`:
   - A plain problem of numbers alone ("Simplify" and arithmetic) counts only for the skills on that file's short list,
     where working out the number is the skill (whole-number operations, roots, powers, units, rounding). Any other
     template that writes one is marked **`warmOnly: true`**: a warm-up. It is still practice, with one line that says it
     does not count yet; it counts toward nothing, and no plan asks it (the check-up, the unlock check, the Quick review,
     "Today's session", the teacher's warm-up link, the print pack). A `warmOnly` template writes no check-up item.
     Mark the template, never a text pattern.
   - Each skill that has warm-ups keeps at least three problems that count, one at each level or more, shown before the
     warm-ups.
   - Templates in `scripts/content-templates-a2.js` are drawn after every older one, each skill from its own random
     stream, so adding one changes no number and no text of an older problem.
   - A question a guess can answer (a pick from choices, "arithmetic or geometric?") is `practiceOnly: true`: it is
     practice, never a check-up item. Every skill also needs forms with a typed answer for its check-up items.
   - These skills' check-up questions asked in words carry `ask: true` (the generator writes it), so the quick check-up
     may show them; it shows no other story. One that a quick check-up card can show stays within 170 characters
     (`test/diagnostic.js`).
   - Every worked line says something. A question whose answer is read straight off it ("slope 0 through (−2, 8) and
     (3, k)") has no work, and "8 + 0" is not a step: make the work real ("(3, k + 4)", so `k + 4 = 8` says both points
     have the same y). `test/content.js` refuses a line that adds 0, multiplies by 0 or 1 with no reason in the question,
     or says the line before again, in every problem and example.
   - When a student can fairly write a value the story gives or leads to on its own line, the target says so in markup
     the page never shows: `[uses 18, 3]` after the target. Read `readUses` in `src/engine.js` first.

## Prompts for a writer (human or model)

These are the instructions a content writer gets per skill. The generator encodes the same rules as templates; a hand
writer follows them and runs `node scripts/content-gen.js --check` on a JSON file in the pool's format.

**Practice problem.** "Write a {level} problem for the skill '{skill name}' ({student description}). Use the verb the
engine reads (Solve, Simplify, Evaluate, Factor). Give the correct solution one move per line, ending in the finished
form. Then write sample work that repeats the solution up to one line and makes the mistake '{mistake label}' there. Use
numbers not used by these problems: {the set so far}. Vary the shape from them."

**Word problem.** "Write a two-sentence story in an everyday setting that leads to the equation {shape}, naming the
letter and its unit. Ask one question. Give the Spanish version with the same numbers and letter. Then the solution one
move per line and the sample with the mistake '{mistake}'."

**Diagnostic item.** "Write a short {skill} question with one final answer the engine reads, different from every
practice problem of the skill."

**Worked example.** "Write an {easy | typical | harder} example of {skill} with numbers unlike the practice problems.
For every step: the line, the move's name from the moves list, and one sentence saying why, in English and Spanish."
(Part 2's generated examples take the line and the move from the template and the why from the move's description in
`data/moves.json`, except where `shapeWhy` in `scripts/content-gen.js` gives one that fits the step: a square written as
two copies, two groups multiplied, a minus sign or a term in front of parentheses, "prime", a square root with no
equation; a hand-written example in `data/examples.json` always wins over a generated one for the same skill.)

## Format

A pool problem:

```json
{ "id": "pool-lin-two-step-3", "topic": "linear", "text": "Solve 4x − 7 = 21", "level": 2,
  "solution": ["4x = 28", "x = 7"], "sample": ["4x = 14", "x = 3.5"], "mistake": "move-term-sign",
  "skills": ["lin-two-step"], "pool": true }
```

A story problem adds `title`, `story`, `storyEs`, `titleEs` and `target` (the hidden equation; `text` is the target as a
Solve problem). A warm-up adds `"warmOnly": true` (rule 11). A diagnostic item: `{ "skill", "text", "answer" }`, with
`story`, `storyEs` and `"ask": true` when it is asked in words.

## Running it

```bash
node scripts/content-gen.js          # rewrite the pool, the items, the generated examples, docs/content-report.md and content/REPORT.md
node test/content.js                 # check them (also in npm test); node test/examples.js checks the examples
node scripts/skill-map-review.js     # the skill map review lists every problem; rerun after a pool change
```

Part 1's units are drawn first and in their old order, so adding a part-2 template never changes a part-1 problem.

The generator is deterministic (one seed), so a rerun changes nothing unless a template or the engine changed. Changing
a template renumbers nothing: ids are per skill and level.
