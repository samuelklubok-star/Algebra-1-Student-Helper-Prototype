# Content pipeline (small steps, part 1, section 5)

How practice content for a skill is written, checked and shipped. The owner's brief named this file as the pipeline to
use; it did not exist, so this is the first version, written for the foundations and linear-equations units. Everything
below is run by `node scripts/content-gen.js`, which writes `data/problems-pool.json`, `data/diagnostic-items.json` and
`docs/content-report.md`; `test/content.js` checks the result on every `npm test`.

## What every skill gets

| Item | How many | Where it lives | Who checks it |
| --- | --- | --- | --- |
| Practice problems | at least 9: 3 easy, 3 typical, 3 harder, at least 3 of them short word problems | `data/problems-pool.json` (`pool: true`, loaded by `src/problems.js`) | the engine finishes every solution step; the sample's planted mistake is flagged on its line |
| Mistake practice | at least 3 questions per mistake type of the skill | `data/warmups.json` | `test/warmups.js` (each finished by the engine) |
| Worked examples | 3 (easy, typical, harder), every step with its move and why | `data/examples.json` | `test/examples.js` (`StepCheck.verifyExample`, the leak guard, a second check for letters) |
| A visual mapping | one or two pictures, or a stated reason for none | `data/skill-visuals.json` | `test/visuals.js` |
| Hints | one per mistake type (question, nudge, example) | the mistake catalog in `src/problems.js` | `test/run.js` (the leak guard) |
| Moves | the moves the skill uses | `moves` in `data/skills.json` | `scripts/check-skills.js` |
| Unlock diagnostic items | at least 8 short final-answer questions, so a retake gets new ones | `data/diagnostic-items.json` | `test/content.js` (each answer finished by the engine) |

Every branch also gets two Regents-style boss problems (`game.bosses` in `src/tree-config.js`), original, finished by the
engine (`test/game.js`).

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
   letters, the second check in `test/examples.js`) did not actually check.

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

## Format

A pool problem:

```json
{ "id": "pool-lin-two-step-3", "topic": "linear", "text": "Solve 4x − 7 = 21", "level": 2,
  "solution": ["4x = 28", "x = 7"], "sample": ["4x = 14", "x = 3.5"], "mistake": "move-term-sign",
  "skills": ["lin-two-step"], "pool": true }
```

A story problem adds `title`, `story`, `storyEs`, `titleEs` and `target` (the hidden equation; `text` is the target as a
Solve problem). A diagnostic item: `{ "skill", "text", "answer" }`.

## Running it

```bash
node scripts/content-gen.js          # rewrite the pool, the items and docs/content-report.md
node test/content.js                 # check them (also in npm test)
node scripts/skill-map-review.js     # the skill map review lists every problem; rerun after a pool change
```

The generator is deterministic (one seed), so a rerun changes nothing unless a template or the engine changed. Changing
a template renumbers nothing: ids are per skill and level.
