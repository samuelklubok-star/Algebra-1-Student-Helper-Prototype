# Starter issues for GitHub Copilot

Copy each one into a new GitHub issue and assign it to **@copilot**. Each issue is sized to one pull request. Rules that apply to all of them are in `.github/copilot-instructions.md`.

**Status:** issues 1 to 7 are built (steps 1 to 7, plus the skill map). Issues 8 to 13 are the next ones; they come from the skill map review (`docs/skill-map-review.md`, `docs/skill-map-engine-notes.md`). Half of issue 11 is done in engine 0.7.0 (step 9a); the rest is step 9b.

---

## 1. Move the AI coach to a server endpoint

**Why:** The Artifact version uses each viewer's Claude account. A version for a classroom needs one server that holds the API key, applies rate limits, and keeps a log teachers can review.

**What to build**
- A small Node server (`server/`) with `POST /api/coach` that accepts `{ task: "hint" | "example" | "transcribe" | "explain", prompt, image? }` and calls the Anthropic Messages API with a key from an environment variable.
- In `src/app.js`, give the `AI` object a second mode that calls `/api/coach` when the page is served by this server. Keep the Claude `sample` mode working.
- Per-IP rate limit and a 10-second timeout. Never log student text with names.

**Done when:** `npm run check` passes, both modes work, and the README explains how to run the server.

---

## 2. Systems of two linear equations

**Why:** Systems are a large part of the Algebra I Regents.

**What to build**
- Teach `src/engine.js` to accept a problem made of two equations in x and y (one per line, or joined with "and").
- A step is correct if the system's solution set (a point, a line, or nothing) is unchanged. Compare by solving each system exactly.
- Detectors for: adding equations without lining up like terms, and substituting into the same equation the expression came from.
- At least 15 new test cases and 4 practice problems with planted-mistake samples.

**Done when:** all old and new tests pass.

---

## 3. Quadratic formula and completing the square

**What to build**
- Accept steps with square roots and ± (for example `x = (-3 ± sqrt(29))/2`) and show irrational answers in exact form in the teacher view.
- Finished-work check: accept a simplified radical as finished.
- Detectors for: forgetting the ± , using −b² instead of b², and dividing only part of the numerator by 2a.
- 12 new test cases, 3 practice problems.

---

## 4. Word-problem decoder

**What to build**
- A new "Word problems" topic. Each problem has a short story and a target equation or inequality.
- The student first writes the equation; the engine checks it against the target (same solution set), then the usual step checking continues.
- Built-in hints: "What is the starting amount?", "What changes each time?", "Is the change added or multiplied?"
- 8 Regents-style word problems written from scratch.

---

## 5. Spanish

**What to build**
- Move every student-facing string in `src/app.js` and `src/problems.js` into one table, add Spanish, and add a language switch.
- Ask the AI coach to answer in the selected language; the answer-leak guard stays the same.

**Done when:** a browser test switches to Spanish and checks a full flow.

---

## 6. Real-work test set

**What to build**
- `test/real/` with a format for anonymized student work collected with a teacher: the problem, the lines as the student wrote them, and the teacher's mark of the first wrong line and mistake type.
- A runner that reports agreement between the engine and the teacher, and lists every disagreement.

**Done when:** the report is generated in CI and linked from `test/REPORT.md`.

---

## 7. Teacher dashboard (needs a privacy review first)

**What to build**
- Requires issue 1. Class codes instead of student names; counts of mistake types per class; the problems students finish and the ones they abandon.
- Data-privacy agreement template, data retention limits, and a delete-all button before any real student uses it.

---

## 8. Mastery estimates by skill (with the AI tutor)

**What to build**
- A per-skill estimate for the current visit, keyed by skill ids from `data/skills.json`: credit the problem's main skill on a clean finish, and the skill whose `commonMistakes` holds the detected mistake on an error. Leave out skills marked [enrichment].
- Keep it in the page only (no storage), following rule 4, unless a server with a signed data-privacy agreement exists.
- Show it in the teacher view, and use it to suggest the next practice problem.

**Done when:** a browser test works three problems and the teacher view shows the matching skills moving.

---

## 9. Skills for problems a student types

**What to build**
- Map a typed problem to skills from `S.analyzeProblem()` (topic, verb and shape: a linear equation with parentheses → `lin-distribute`, `Factor x² + bx + c` → `expr-factor-trinomial`, and so on), so explanations and estimates have skill ids for typed problems too.

**Done when:** every built-in practice problem except the word problems, typed in as a custom problem, gets back one of its tagged skills. Where two problems have the same shape but different main skills (quad-4 is tagged as factoring with a ≠ 1, quad-12 as the quadratic formula), say which one the shape maps to and why.

---

## 10. Real-work test set by skill

**What to build**
- An optional `skills` list in `test/real/work/*.json`, validated against `data/skills.json` by `test/real/run.js` and `selftest.js`.
- Break the agreement numbers in `test/real/REPORT.md` down by main skill.

**Done when:** the report shows agreement per skill for the made-up examples.

---

## 11. Engine gaps found while checking the skill map

Each needs a case in `test/cases.js` that fails before and passes after. Details for each are in `docs/skill-map-engine-notes.md`.

**Done in engine 0.7.0 (step 9a)**
- [x] A false number line in a special-case equation is accepted: for 2(x + 3) = 2x + 5, "6 = 4" passes because it also has no solution. Now a line after the x terms cancel must keep the gap between the two sides, or scale both sides by a factor the student can see; "6 = 4" gets "Line 2 doesn’t follow from line 1." The same rule covers systems with no solution, and a false number line in a quadratic with no real solution ("9 − 40 = 31") is a false statement.
- [x] Mixing up "no solution" and "infinitely many solutions" is named only for systems, not for single equations. Now single equations and linear inequalities get the same special-case hint.
- [x] A quadratic with no real solution, written with x by itself (x = ±√(−4) for x² + 4 = 0), is told to simplify the square root instead of being told there is no real solution. Now it asks what a negative number inside the square root says about the solutions. Lines with the square root of a negative number are checked, and dropping the negative (±√(−4) → ±2) is named as a sign slip.
- [x] An identity with an excluded value, like (x² − 4)/(x − 2) = x + 2, is finished with "every number works", but x = 2 doesn’t work. Now the excluded value is checked at the final answer, "x ≠ 2" and "all real numbers except 2" are read (English only), and "2 = 2" as the last line is "keep going".
- [x] Also read: "infinite solutions", "no real roots", and Spanish forms of both special answers ("sin solución", "no hay solución real", "infinitas soluciones", "todos los números reales").

**Still open (step 9b)**
- Exponential equations with a base close to 1, like 1000(1.04)^t = 2000, are judged to have no solution, so a correct t ≈ 17.67 is marked as an extra solution.
- "prime" or "does not factor" can’t be read as the answer to a Factor problem like x² + 49.
- Lines like "a = 2, b = 5, c = −3" can’t be read in quadratic formula work.
- "0x = −1" can’t be read; it is the most common way students write the line where the x terms cancel.
- Rounded answers ("to the nearest hundredth") are marked wrong; this needs a decision on how close counts as correct.

**Related gaps found during step 9a (not fixed)**
- x² = −5 for x² + 4 = 0 is accepted, because it has no real solutions either. x = ±2 written straight from x² = −4 is tagged extra-solution, and x = ±√4 straight from x² = −4 discriminant-sign; only after a line with √(−4) is the dropped negative named.
- The gap rule doesn’t check chain lines (6 = 5 = 4), "or" lines, or inequalities with no solution (4 < 1 after 2x + 3 < 2x + 1). A slip that gives a true number line (3 = 3, or 0 = 0 after a no-solution line) is a side line, not flagged.
- A false number line in a no-solution problem that isn’t a quadratic (3 = 1 after abs(x) = −2) is still accepted, and lines with non-real numbers are checked only in quadratics with no real solution (x² = √(−4) for x⁴ + 4 = 0 is accepted). Widening this needs the owner’s approval.
- In a system with no solution, a slip whose number happens to match another allowed combination of the equations still passes (rare).
- "0 = 3" written straight from 5x − 10 = 5x + 5 is flagged (writing "0 = 15" first is accepted). This follows decision 1 ("scales both sides").
- "x = ±2i" gets "This line has more than one letter".
- Unreadable answers: the Spanish "todos los números reales excepto 2", "todos los números" (without "reales") and "no tiene raíces reales". "all real numbers except 2" or "x ≠ 2" after a Simplify problem is unreadable too.
- "x = 0" as the only line for an identity gets a tag that depends on the problem (move-term-sign, inverse-operation, divide-one-term); a proposed mistake type variable-canceled-to-zero would fit better.
- In completing the square with no real solution, x = 1 ± √(−4) after x + 1 = ±√(−4) is tagged neg-b-dropped, whose hint is about the quadratic formula (the same tag this slip gets with real roots).
- The special-case hint’s nudge says "Look at the line where the letters dropped out" even when the student wrote only "no solution", and its examples are equations, which students solving inequalities also see. No inequality skill in `data/skills.json` lists special-case-mixup yet.
- The AI coach gets no extra note for a "doesn’t follow" line after the x terms cancel, or for an excluded value.
- The leak guard blocks "What happens when x = 2?" in problems with an excluded value (on purpose: it points straight at the excluded value).
- Some formula lines with square roots of negative numbers take 60 to 100 ms to check (as before this step).

---

## 12. Spanish skill descriptions

**What to build**
- Spanish versions of each skill's `studentDescription`, in `src/strings.js` with the other Spanish text, checked by `test/strings-selftest.js`, before any page shows skill descriptions to students.

---

## 13. Practice problems for partial skills

**What to build**
- Practice problems for skills the engine checks only in a rewritten form (number-only tasks wrapped as `Solve x = ...`, radicals, function values), with the page showing the student the natural wording. Each problem gets `skills` like the others.

