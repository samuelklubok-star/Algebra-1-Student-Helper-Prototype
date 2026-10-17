# Algebra Step Checker: project handoff

Status as of October 17, 2026.

## What the project is

A practice tool for high school students who struggle with Algebra 1 (NY Algebra I Regents). A student writes their work one step per line, by typing or uploading a photo. A math engine finds the first step that went wrong. An AI coach then asks a short guiding question, so the student fixes the step themselves instead of being given the answer.

- **Code:** https://github.com/samuelklubok-star/Algebra-1-Student-Helper-Prototype (branch `main`)
- **Live app (Claude Artifact, private, version 3):** https://claude.ai/artifact/7GJXisDNG3FU33XXviSfCo
- **No-account version:** `dist/standalone.html`. It opens in any browser and uses built-in hints only, with no AI coach and no photo reading.
- **Project rules:** `CLAUDE.md` in the repo (short version) and `.github/copilot-instructions.md` (full version; it wins if they disagree). Planned work is in `docs/starter-issues.md`.

## Rules that must never break

1. **The math engine decides right and wrong** (`src/engine.js`, exact computation). AI never changes a line's status.
2. **Hints never give away the answer.** Every AI hint passes `StepCheck.leakCheck()`, and every AI worked example passes `StepCheck.verifyExample()`. If either fails, the app falls back to the built-in hint.
3. **All AI calls go through the `AI` object in `src/app.js`.**
4. **No student personal data:** no accounts, tracking or stored student work. The only thing the server keeps is class totals (counts per class code, deleted after 30 days). Any server must follow NY Education Law 2-d, FERPA and COPPA.
5. **Student-facing words are short and kind:** about a grade 6 reading level, at most two sentences per hint, never "wrong" or "incorrect", and lines referred to by number.
6. **Accessible:** every control works by keyboard, has a label, and shows status with text or an icon as well as color.

## How the work is done

- **One step = one branch = one pull request into `main`.** Run `npm run check` (build + engine tests + browser tests) before every PR, then wait for the owner to merge it.
- **Engine changes:** every change needs a test case in `test/cases.js` that fails before and passes after.
- **Ask the owner first** before adding dependencies, changing the math.js version (pinned at 15.2.0), or touching `.github/workflows`. Also stop and ask for any decision about cost, privacy or accounts.
- **No API key is available.** AI tests use a mock.
- **PR descriptions use plain words:** what changed, the test results, and what to check by hand.
- **The owner:** not a developer, and reviews in plain language.

## What's been built (all merged)

| Step | What | PR |
| --- | --- | --- |
| 0 | Project instructions (CLAUDE.md), first skill map draft | #1, #2, #4 |
| 1 | Real-work test set: anonymized student work in `test/real/` (5 made-up examples so far) | #3 |
| 2 | Systems of two linear equations | #7 |
| 3 | Quadratic formula and completing the square | #8 |
| 4 | Word-problem decoder (stories to equations) | #9 |
| 5 | AI coach server (`server/index.js`, Anthropic SDK, logs no student text) | #10 |
| 6 | Spanish: every student-facing word (332 strings); the AI coach answers in Spanish | #11 |
| 7 | Teacher dashboard: class codes, 7/30-day class totals, delete-all, privacy review and data-privacy agreement template in `docs/privacy/` | #12 |
| 8 | Finished skill map, plus engine fixes it exposed | #13, #14, #15 |
| 9a | Engine gaps, part 1: false number lines, excluded values, square roots of negatives, special-answer mix-ups (engine 0.7.0) | #16 |

**Step 8 in detail:**
- **Skill map** (`data/skills.json`): 140 skills (20 grade 6-8 foundations, 118 Algebra I, 2 enrichment), each with NY standards, prerequisites, common mistakes and how well the engine checks it (33 checkable, 52 partial, 55 not-yet).
- **Practice problems:** 51, each tagged with skills. Every checkable skill has at least one.
- **Teacher view:** shows each problem's skills.
- **Teacher review sheet:** `docs/skill-map-review.md`, with an "OK / change" column. A teacher hasn't reviewed it yet. The open questions have defaults the map follows until a teacher decides.
- **Engine (version 0.6.0):** fixed several ways a hint could leak the answer (superscripts, ±, special-case wording), plus Spanish method phrases.
- **Tests at the end of step 8:**
  - 148 step cases
  - 56 leak cases
  - 104 browser checks
  - 80 coach-server checks
  - 29 skill-map checks

## Step 9a, engine gaps (part 1): merged

- **Merged** as PR #16 on October 17, 2026. Step 9b (the rest of issue #11) is in progress on branch `step-9b-engine-gaps`.
- **Engine version:** 0.7.0.
- **What it fixes** (half of starter issue #11):
  - **False number lines.** For 2(x + 3) = 2x + 5, a student who writes 2x + 6 = 2x + 5 and then "6 = 4" used to pass, because "6 = 4" also has no solution. Now line 2 gets "Line 2 doesn't follow from line 1."
  - **Mixing up the two special answers in one equation.** "no solution" for an equation every number solves (or the other way round) now gets the special-case hint, as it already did for systems.
  - **No real solution.** For x² + 4 = 0, "x = ±√(−4)" used to be told to simplify the square root. Now it asks: "What does a negative number inside the square root tell you about the solutions?"
  - **Excluded values.** For (x² − 4)/(x − 2) = x + 2, "all real numbers" used to be accepted, but x = 2 doesn't work (it makes the bottom 0). Now the answer must leave out 2.
- **Decisions the owner approved, in plain words:**
  1. **After the x terms cancel**, a line must keep the gap between the two sides of the line before (swapping the sides is fine, so "0 = 1" is accepted after 2x + 6 = 2x + 5). Multiplying or dividing both sides is also fine when the student can see why: the line still shows x, or the step divides out a common factor, clears fractions or decimals, or divides by the x number in one step ("3 = 2.5" straight from 2x + 6 = 2x + 5). "6 = 4" and "12 = 10" straight from 2x + 6 = 2x + 5 are flagged. The same rule covers systems with no solution, and a false number line in a quadratic with no real solution ("9 − 40 = 31") is called a false statement.
  2. **Excluded values:** steps that cancel the bottom count as correct; the excluded number is checked only in the final answer. So for (x² − 4)/(x − 2) = 4, "x + 2 = 4" is fine, "x = 2" as the last line is flagged, and "x = 2" then "no solution" is complete. A bare "2 = 2" as the last line means keep going. "x ≠ 2" and "all real numbers except 2" (and English variants) are read; Spanish "excepto" is not read yet.
  3. **More ways to write the special answers:** "infinite solutions", "no real roots", and Spanish forms ("sin solución", "no hay solución real", "conjunto vacío", "infinitas soluciones", "todos los números reales"). The answer-leak guard also blocks hints that say "no real roots".
  4. **Square root of a negative:** the new question above shows only for quadratic equations with no real solution. Dropping the negative (±√(−4) → ±2, or x² = −4 straight to x = ±2) is named as a sign slip. Reading "x = ±2i" is not included.
  5. **Special-answer mix-ups** in single equations and inequalities use the existing special-case hint, unchanged (it doesn't mention systems). "x = 0" as the only line for an identity stays as it is.
- **New student sentences (English and Spanish), and no others:**
  - "Every step is correct so far. What does a negative number inside the square root tell you about the solutions?" / "Todos los pasos están bien hasta ahora. ¿Qué te dice un número negativo dentro de la raíz cuadrada sobre las soluciones?"
  - "Line {n} includes a number that doesn’t work in the original problem." / "La línea {n} incluye un número que no funciona en el problema original."
  - "Every step is correct, and your last line shows which numbers work. You solved it." / "Todos los pasos están bien, y tu última línea muestra qué números funcionan. ¡Lo resolviste!"
- **Tests now (end of step 9a):**
  - 323 step cases (148 before), with 121 mistake-type checks (44 before)
  - 87 leak cases (56 before)
  - 117 browser checks (104 before)
  - 80 coach-server checks, 29 skill-map checks, 335 Spanish strings, 9 example checks, 51 practice problems (unchanged apart from the strings)
  - Every old test case and every practice problem gives exactly the same result as before.
- **Example lines to try by hand** (open the "Your own" tab and type the problem):
  - Solve 2(x + 3) = 2x + 5, then 2x + 6 = 2x + 5 and 6 = 4: line 2 "doesn't follow".
  - Solve x^2 + 4 = 0, then x^2 = -4 and x = ±√(-4): the new question about the negative under the square root.
  - Solve (x^2 - 4)/(x - 2) = x + 2, then x + 2 = x + 2 and all real numbers: line 2 "includes a number that doesn't work". Change the last line to "all real numbers except 2" to finish.

## Where things stand

- **Live app:** still the step 8 version. It's being sent to one teacher, a friend, for informal feedback on made-up work only. Step 9a is merged and can be republished whenever the owner chooses.
- **Teacher dashboard:** built but not deployed. It needs a hosted server, an Anthropic API key (a cost), HTTPS, and a signed data-privacy agreement with the school before real students use it.
- **The Artifact version:**
  - Has the AI coach. It runs on the viewer's own Claude account.
  - Has no class dashboard.
  - The viewer needs a Claude account to open it.

## Planned next work (from `docs/starter-issues.md`)

- **#11 Engine gaps, step 9b** (in progress on branch `step-9b-engine-gaps`):
  - Exponential equations with a base near 1 are judged to have no solution.
  - "Prime" can't be read as the answer to a Factor problem.
  - Lines like "a = 2, b = 5, c = −3" can't be read in quadratic formula work.
  - "0x = −1" can't be read (the most common way to write the line where the x terms cancel).
  - Rounded answers are marked wrong. This needs a decision on how close counts as correct.
  - Smaller gaps found during 9a are listed under #11 in `docs/starter-issues.md`.
- **#8 Mastery estimates by skill, with the AI tutor.** A per-visit, in-page estimate (nothing stored), shown in the teacher view and used to suggest the next problem. The owner deferred the AI tutor to later.
- **#9 Skills for problems a student types.** Map a typed problem's shape to skill ids.
- **#10 Real-work test set by skill.** Agreement numbers broken down per skill.
- **#12 Spanish skill descriptions** before any page shows skill descriptions to students.
- **#13 Practice problems for the 52 partial skills.**

**Also waiting:**
- The teacher's feedback on the app.
- A teacher review of `docs/skill-map-review.md`.
- More real (anonymized) student work for `test/real/`.

## Suggested prompt for the next session

> I'm continuing the Algebra Step Checker project (repo: samuelklubok-star/Algebra-1-Student-Helper-Prototype). Read `CLAUDE.md`, `README.md`, `docs/handoff.md` and `docs/starter-issues.md` first, and follow every rule in `CLAUDE.md`. Steps 0-9a are merged, and step 9b (engine gaps, part 2) is on branch `step-9b-engine-gaps`. [Say whether the step 9b pull request is merged, and paste the teacher's feedback here, if any.] If 9b is merged, propose the next step from `docs/starter-issues.md`: what it covers, and any decision you need from me. Wait for my OK before building. Then work on one branch with one pull request, run `npm run check` before opening it, and write the PR description in plain words.
