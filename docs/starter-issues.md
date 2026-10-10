# Starter issues for GitHub Copilot

Copy each one into a new GitHub issue and assign it to **@copilot**. Each issue is sized to one pull request. Rules that apply to all of them are in `.github/copilot-instructions.md`.

**Status:** issues 1 to 7 are built (steps 1 to 7, plus the skill map). Issues 8 to 13 are the next ones; they come from the skill map review (`docs/skill-map-review.md`, `docs/skill-map-engine-notes.md`).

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
- Exponential equations with a base close to 1, like 1000(1.04)^t = 2000, are judged to have no solution, so a correct t ≈ 17.67 is marked as an extra solution.
- A false number line in a special-case equation is accepted: for 2(x + 3) = 2x + 5, "6 = 4" passes because it also has no solution.
- "prime" or "does not factor" can't be read as the answer to a Factor problem like x² + 49.
- Lines like "a = 2, b = 5, c = −3" can't be read in quadratic formula work.
- Mixing up "no solution" and "infinitely many solutions" is named only for systems, not for single equations.
- Rounded answers ("to the nearest hundredth") are marked wrong; this needs a decision on how close counts as correct.
- A quadratic with no real solution, written with x by itself (x = ±√(−4) for x² + 4 = 0), is told to simplify the square root instead of being told there is no real solution.
- An identity with an excluded value, like (x² − 4)/(x − 2) = x + 2, is finished with "every number works", but x = 2 doesn't work.

---

## 12. Spanish skill descriptions

**What to build**
- Spanish versions of each skill's `studentDescription`, in `src/strings.js` with the other Spanish text, checked by `test/strings-selftest.js`, before any page shows skill descriptions to students.

---

## 13. Practice problems for partial skills

**What to build**
- Practice problems for skills the engine checks only in a rewritten form (number-only tasks wrapped as `Solve x = ...`, radicals, function values), with the page showing the student the natural wording. Each problem gets `skills` like the others.

