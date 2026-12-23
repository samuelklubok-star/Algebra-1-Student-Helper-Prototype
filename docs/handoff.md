# Algebra Step Checker: project handoff

Status as of November 19, 2026 (`main` at cfbf2c5: PR #57, Part 4 of the six improvements, is merged; the November
review's 14 stacked draft pull requests, #58 to #71, are open and wait for the owner to merge them in order). "Where things stand" below is the current state; every section after it is history, written as things
stood on its date (a line there that says "still version 5", "not republished yet", "paused" or "waits" was true then).

## Contents

**Start here:** [Where things stand](#where-things-stand) (the current state), then [Planned next work (from `docs/starter-issues.md`)](#planned-next-work-from-docsstarter-issuesmd) and [Suggested prompt for the next session](#suggested-prompt-for-the-next-session).

**Background:** [What the project is](#what-the-project-is) · [Rules that must never break](#rules-that-must-never-break) · [How the work is done](#how-the-work-is-done) · [What's been built (all merged)](#whats-been-built-all-merged) · [Step 9a, engine gaps (part 1): merged](#step-9a-engine-gaps-part-1-merged) · [Step 9b, engine gaps (part 2): merged](#step-9b-engine-gaps-part-2-merged).

**History, oldest first** (each section as things stood on its date; the newest is last):

- [In progress: visual models for like terms](#in-progress-visual-models-for-like-terms-new-track-october-22-2026) (October 22, 2026)
- [The skill tree track (October 26, 2026): complete](#the-skill-tree-track-october-26-2026-complete)
- [Small steps](#small-steps-october-27-2026-part-1-done-merged-as-pr-33-and-part-2-in-progress) (October 27, 2026)
- [Small steps, part 2](#small-steps-part-2-october-27-2026-branch-claudeaffectionate-meitner-e7dqo9-restarted-from-main-after-pr-33) (October 27, 2026)
- [Review fixes, Part A (October 28, 2026): merged as PR #35](#review-fixes-part-a-october-28-2026-merged-as-pr-35)
- [Algebra 1 plan, Part 1: accurate feedback, landing on the right node](#algebra-1-plan-part-1-accurate-feedback-landing-on-the-right-node-october-30-2026-merged-as-pr-38-from-step-a-feedback-tree) (October 30, 2026)
- [Algebra 1 plan, Part 2: the tree as the spine](#algebra-1-plan-part-2-the-tree-as-the-spine-october-31-2026-branch-step-b-tree-practice) (October 31, 2026)
- [Algebra 1 plan, Part 3: the engine reads more, the tree opens 18 skills](#algebra-1-plan-part-3-the-engine-reads-more-the-tree-opens-18-skills-november-2-2026-branch-step-c-tree-read-pr-40-sits-on-39) (November 2, 2026)
- [Algebra 1 plan, Part 4: data lists, meaning questions and the grid open the last 31 skills](#algebra-1-plan-part-4-data-lists-meaning-questions-and-the-grid-open-the-last-31-skills-november-4-2026-branch-step-d-tree-inputs-pr-41-sits-on-40-and-39) (November 4, 2026)
- [Skill tree explorer: an audit mockup of a redesigned tree](#skill-tree-explorer-an-audit-mockup-of-a-redesigned-tree-november-4-2026-branch-step-e-tree-explorer-pr-42) (November 4, 2026)
- [Algebra 1 plan, Part A: the explorer becomes the student tree tab](#algebra-1-plan-part-a-the-explorer-becomes-the-student-tree-tab-november-5-2026-branch-step-f-tree-tab-pr-43-part-b-stacks-on-it) (November 5, 2026)
- [Algebra 1 plan, Part B: "My own problem" and naming the skills](#algebra-1-plan-part-b-my-own-problem-and-naming-the-skills-november-5-2026-branch-step-g-own-problem-pr-44-stacked-on-part-as-pr-43) (November 5, 2026)
- [Used skills light up](#used-skills-light-up-november-7-2026-branch-step-h-used-skills-pr-46) (November 7, 2026)
- [Used skills count toward finishing them](#used-skills-count-toward-finishing-them-november-7-2026-branch-step-k-used-credit-pr-50) (November 7, 2026)
- [The quick check-up (November 11, 2026; branch `step-n-quick-checkup`)](#the-quick-check-up-november-11-2026-branch-step-n-quick-checkup)
- [Six improvements, Part 1: reading help and "Find the mistake"](#six-improvements-part-1-reading-help-and-find-the-mistake-november-12-2026-branch-step-o-reading-mistakes-on-main) (November 12, 2026)
- [Six improvements, Part 2: a short review and "Today's session"](#six-improvements-part-2-a-short-review-and-todays-session-november-12-2026-branch-step-p-review-session-on-part-1s-branch) (November 12, 2026)
- [Six improvements, Part 3: Regents practice](#six-improvements-part-3-regents-practice-november-13-2026-branch-step-q-regents-on-part-2s-branch) (November 13, 2026)
- [Six improvements, Part 4: a smaller page, screen readers and the coach check](#six-improvements-part-4-a-smaller-page-screen-readers-and-the-coach-check-november-13-2026-branch-step-r-quality-on-part-3s-branch) (November 13, 2026)
- [The November review and its fixes (November 18 and 19, 2026; 14 stacked pull requests #58 to #71)](#the-november-review-and-its-fixes-november-18-and-19-2026-14-stacked-pull-requests-58-to-71)
- [The friendly look](#the-friendly-look-november-25-2026-branch-step-t-friendly-look-one-pull-request) (November 25, 2026)
- [Optional check-up](#optional-check-up-branch-step-u-optional-checkup-on-73) (November 25, 2026)

## What the project is

A practice tool for high school students who struggle with Algebra 1 (NY Algebra I Regents). A student writes their work one step per line, by typing or uploading a photo. A math engine finds the first step that went wrong. An AI coach then asks a short guiding question, so the student fixes the step themselves instead of being given the answer.

- **Code:** https://github.com/samuelklubok-star/Algebra-1-Student-Helper-Prototype (branch `main`)
- **Apps (Claude Artifacts):**
  - **Presentation build, republished November 7, 2026 from `main` e841b87 (after PRs #49 and #50):** https://claude.ai/artifact/RiRuQSqBTRwnj1rTx6m75A. It has the skill tree world map, all 141 skills with practice, "My own problem", naming the skills and used-skill credit, and keeps the AI coach (the `sample` capability). Private: only the owner can open it until it is shared from its Share menu.
  - **Skill tree audit view, published November 7, 2026:** https://claude.ai/artifact/Vuvh2RvjWXUt7iQZJDDJVH (`dist/tree-explorer.html` from the same build): every skill open, with its problems, standards, audit flags and note boxes, for the teachers' audit of the tree. Private until shared.
  - **Live app (anyone with the link can open it; shared with one teacher):** https://claude.ai/artifact/7GJXisDNG3FU33XXviSfCo. Republished December 9, 2026 (version 8) from the build of `owner-z-docs` (the feel review and the owner's decisions; merged into `main` the same day), at the owner's request; before that it ran the November 7 build (`main` e841b87). The AI coach (`sample`) is kept. The teacher view there needs the teacher word (decision 1).
- **How the live page is published (December 2026):** the publishing tool serves a file exactly as it is given, and our build leaves out the outer HTML. Published bare, the page has no doctype and no viewport line, so a phone shows it tiny. So the wrapper goes on first:
  1. Take `main`, freshly pulled. `dist/` is committed, so `dist/algebra-step-checker.html` is the page to publish; there is nothing to build.
  2. `node scripts/live-page.js <a file outside the repository>` writes the page with the wrapper around it. The wrapper is the doctype, the character set, the viewport line (with the safe areas of a phone with rounded corners) and a few base styles: the page's own height and margins, a plain font until ours loads, pictures no wider than the page, and hidden things hidden. It changes nothing inside the page, and it stops when the file already has its outer HTML.
  3. Open **that exact file** in a browser at 390 px wide, in English and with `?lang=es`. The check-up opens, no part of the page slides sideways, and the first card's answers are in the window.
  4. Publish it to the **same link** as a new version (never a new page: teachers have the old link), and keep the AI coach switched on (the `sample` capability). Then open the link once on a phone.
- **No-account version:** `dist/standalone.html`. It opens in any browser and uses built-in hints only, with no AI coach and no photo reading.
- **Project rules:** `CLAUDE.md` in the repo (the full version, with every file of the layout) and `.github/copilot-instructions.md` (the version GitHub Copilot reads; it wins if they disagree). Planned work is in `docs/starter-issues.md`.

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
| 9b | Engine gaps, part 2: "prime" answers, a/b/c coefficient lines, "0x = −1", exponentials with a growth factor near 1 (engine 0.8.0) | #17 |
| V1 | Visual models: one expression, many pictures (engine 0.9.0; hidden review page only) | #18 |
| V2 | "Explore with pictures" for combining like terms (engine 0.10.0; the first picture step students can see) | #19 |
| V3 | A picture for each type of like-terms mistake, ahead of the text hint (engine 0.11.0) | #20 |
| V4 | "Like terms practice": the help fades (Watch, Finish, On your own), the "did it click" record, "Open the frame" (engine unchanged, 0.11.0) | #21 |
| V5 | Like-terms pilot: 10 problems with likely mistakes mapped to pictures, "Subtract A from B" (engine 0.12.0) | #22 |
| Tabs | The topic tabs wrap onto more lines, so every tab ("Like terms practice" too) shows on a narrow screen | #23 |
| 10 | Skills for problems a student types, from the problem's shape (teacher view and click record; engine unchanged) | #25 |
| Setup | The coach server reads the Anthropic API key from a `.env` file (never printed or set globally); `scripts/headless.sh`; worked examples and photo reading default to Claude Sonnet 5.5, which costs less (`COACH_MODEL_DEFAULT` still overrides) | #24 |

**Step 8 in detail:**
- **Skill map** (`data/skills.json`): 141 skills (21 grade 6-8 foundations, 118 Algebra I, 2 enrichment), each with NY standards, prerequisites, common mistakes and how well the engine checks it (33 checkable, 53 partial, 55 not-yet). V2 added `found-term-meaning` ("3x means 3 copies of x"), the skill of the picture helper's 3x quick check.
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

- **Merged** as PR #16 on October 17, 2026.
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

## Step 9b, engine gaps (part 2): merged

- **Merged** as PR #17 on October 22, 2026.
- **Engine version:** 0.8.0.
- **What it fixes** (the rest of starter issue #11, except rounding):
  - **"prime" as an answer.** For "Factor x^2 + 49", a student can now write "prime" (or "it's prime", "can't be factored", "does not factor", "es primo", "no se puede factorizar" and similar) and finish. Writing "prime" for something that does factor, like x² − 49, gets a new hint about common factors and factoring patterns.
  - **Naming a, b and c.** In quadratic formula work, a line like "a = 2, b = 5, c = −3" used to stop the check. Now it is a gray side calculation when the numbers are right, and the formula lines after it are checked. Wrong numbers are flagged with the existing sign hints or the general hint.
  - **"0x = −1".** The most common way to write the line where the x terms cancel used to be unreadable. Now it is read as 0 times x = −1 and follows the step 9a rule: after 2x + 6 = 2x + 5, "0x = −1" then "no solution" is complete, and "0x = −5" doesn't follow.
  - **Growth factors near 1.** For 1000(1.04)^t = 2000 the engine used to think there was no solution, so a student's "no solution" passed. Now it finds t ≈ 17.673, "no solution" needs another look, and an exact enough decimal answer is finished. The same goes for 5000(1.02)^t = 7000, 1000(0.98)^t = 800 and 100(1.01)^t = 200.
- **Decisions the owner approved, in plain words:**
  1. **Prime answers** are read only on Factor problems. Prime means "can't be factored with whole numbers": x² − 2 is prime, and (x + √2)(x − √2) is still accepted as a factoring. 2x² + 4 is not prime (it has the common factor 2). "prime" written after a product like 2(x² + 4) is a side note about the part left in parentheses. When the engine can't tell (4th powers and up, decimals), the line gets the existing "I can't check this kind of line yet." "not prime" and "none" are not read as "prime". The teacher view shows "prime" as the answer, and the answer-leak guard blocks hints that give it away, but not harmless ones like "Is 49 a prime number?".
  2. **a, b, c lines** are accepted with the terms moved to either side (2, 5, −3 or −2, −5, 3), or with a common factor divided out or fractions cleared, from the problem or the student's last correct equation. Commas, semicolons, spaces, "and", or one letter per line all work, and a line may name only some letters. Other multiples (a = 4, b = 10, c = −6) are flagged. These lines are read only in quadratic equations (not word problems, not Factor problems, not when the problem's letter is a, b or c). "b² − 4ac = 49", "d = 49" and the letter formula are still not read.
  3. **"0x = −1"** (also "0 x" and "0·x") is read with one small rule. Hex-looking typos like "0x2" now get "Did you mean x^2? Use ^ for powers.", like "2x2".
  4. **Growth factors near 1:** the engine looks for solutions out to t = ±1000. Rounding is not part of this step: a rounded answer like t = 17.67 is still marked as needing another look. Its hint changes from "Put each value you found back into the problem. Does it make the problem true?" to the general hint ("Compare line 2 with line 1. What changed, and was that change allowed?" when t = 17.67 comes right after (1.04)^t = 2).
- **New student sentences (English and Spanish), and no others:**
  - "Every step is correct, and your last line shows it can’t be factored. You solved it." / "Todos los pasos están bien, y tu última línea muestra que no se puede factorizar. ¡Lo resolviste!"
  - New hint "Said it can’t be factored when it can" / "Dijo que no se puede factorizar, pero sí se puede":
    - Question: "Do all the terms share a common factor? Does it match a pattern you know, like (x + a)(x + b) or a difference of two squares?" / "¿Todos los términos tienen un factor común? ¿Se parece a un patrón que conoces, como (x + a)(x + b) o una diferencia de dos cuadrados?"
    - Nudge: "In {n}, you said it can’t be factored. Check for a common factor first, then try the factoring patterns you know." / "En {n}, dijiste que no se puede factorizar. Busca primero un factor común y luego prueba los patrones de factorización que conoces."
- **Tests now (end of step 9b):**
  - 446 step cases (323 before), with 148 mistake-type checks (121 before)
  - 112 leak cases (87 before)
  - 11 example checks (9 before)
  - 132 browser checks (117 before)
  - 339 Spanish strings (335 before)
  - 80 coach-server checks, 29 skill-map checks, 51 practice problems (unchanged)
  - Every old test case and every practice problem gives exactly the same result as before.
- **Example lines to try by hand** (open the "Your own" tab and type the problem):
  - Factor x^2 + 49, then prime: finished, "your last line shows it can’t be factored". Try Factor x^2 - 49 with prime to see the new hint.
  - Solve 2x^2 + 5x - 3 = 0 using the quadratic formula, then a = 2, b = 5, c = -3 and x = (-5 ± √49)/4 and x = 1/2 or x = -3: line 1 is a gray side calculation, and the work is finished.
  - Solve 1000(1.04)^t = 2000, then no solution: it now needs another look.
  - Solve 2(x + 3) = 2x + 5, then 2x + 6 = 2x + 5 and 0x = -1 and no solution: finished.

## Where things stand

- **The friendly look (November 25, 2026; branch `step-t-friendly-look`, one pull request, not merged yet):** the whole student app gets a warmer look and voice for teens 15–18 who failed Algebra 1 before: warm tokens and five accent colors (`docs/design-system.md`), Nunito headings and a clear math face, three text sizes, every student screen restyled, small celebrations and soft sounds with a mute button, a Display panel (accent, light or dark, text size, sound; memory only) and warmer words in English and Spanish (`docs/look/strings-changed.md`). Screenshots before and after are in `docs/look/`. Its section is at the end of this file. Not republished.
- **Optional check-up (November 25, 2026; branch `step-u-optional-checkup`, on #73, not merged yet):** the quick check-up is optional: "Start today's session" is the one filled way in for a new student on both tabs, and the check-up is an outlined "Check what I already know (optional)" button with "About 5 minutes. Skip it if you like." under it. Its section is at the end of this file. Not republished.
- **The November review (November 18 and 19, 2026):** a full review of the app on `main` at cfbf2c5, written up in `docs/review-2026-11.md` (306 findings, each found by one reviewer and reproduced by a second: 245 to fix now, 52 for the owner to decide, 9 bigger ideas), followed by a round of fixes: 14 stacked draft pull requests, #58 to #71, to be merged in that order (the section at the end of this file lists them). Of the 245 fix-now items, 242 are fixed, 2 are set aside for a decision and 1 was already covered. Each pull request's description says what a student or teacher notices, the test numbers, what to check by hand, and any test whose expected result changed on purpose. Nothing was republished.
- **Apps:** the links are at the top of this file. On December 9, 2026 the live app (`7GJX…`) was republished from the build with the feel review and the owner's decisions (the presentation build and the audit view were not). On November 7, 2026 the presentation build (`RiRuQ…`, private) was republished from `main` e841b87 (it was last republished October 28, after PR #35) and the skill tree audit view was published (`Vuvh2…`, private). Both rebuilt byte for byte from `main` (`npm run build`), and a scan of both pages found no keys or emails and no outside resources but the pinned math.js and Google Fonts. The public live app (`7GJX…`) was republished the same day from the same build, with the owner's one-time approval (it had run step 9b, engine 0.8.0, since October 22).
- **Check-up:** the quick check-up is the default (November 11, merged as PR #52); the full one stays in the tutor view. Not republished yet.
- **Six improvements (November 12 and 13):** the owner's prompt for six improvements is built as four pull requests. **Part 1** ("Find the mistake", "Read aloud", math words you can tap, the short teacher card and a size budget for the page) is **merged** into `main` as PR #54. **Part 2** (one start button on each tab, "Today's session", the "Quick review" of skills finished before, and the exit question's line on the teacher card) was PR #55: it was merged into Part 1's branch, not into `main`, so it reached `main` with Part 3's pull request. **Part 3** ("Regents practice", branch `step-q-regents`) is **merged** into `main` as PR #56, which carried Part 2. **Part 4** (a smaller page, screen readers and the AI coach quality check, branch `step-r-quality`) is **merged** into `main` as PR #57; nothing from the six improvements is open. Each part has its own section near the end of this file. Nothing from them is republished: the apps above still run the November 7 build.
- **Before a classroom uses Today's session:** its numbers (4 practice problems, 2 review questions, one mixed problem) are first guesses that no class has tried. The Quick review shows only after a save code from an earlier day is loaded, because nothing is stored between visits.
- **Before a classroom uses Read aloud:** a person has to listen to it. The test browser has no voices, so the tests use a stand-in; which school devices have a voice of their own is not known yet.
- **Six improvements, Part 3 (November 13):** "Regents practice" (branch `step-q-regents`) is merged into `main` as PR #56: a short set of our own questions in the format of the Algebra I Regents, with a sentence on how each piece of work would likely earn credit, a formula sheet and an end screen with the pass line. It also brought Part 2 to `main`. Its section is near the end of this file, and `docs/regents-practice.md` is the page for a teacher. Not republished.
- **Before a classroom uses Regents practice:** a teacher should read the error-type table in `docs/regents-practice.md` (16 rows say "please confirm") and do one set to see whether the credit sentences match what they would give. The exam's figures from NYSED's Educator Guide are still as quoted in the owner's prompt: www.nysed.gov could not be reached from here.
- **Six improvements, Part 4 (November 13):** behind the scenes (branch `step-r-quality`), built, reviewed and merged into `main` as PR #57 (Parts 1 to 3 were merged before it). Students get the same page, smaller and faster: 4,633.7 KB down to 2,694.7 KB, and on a slow phone connection Check can be used after 6.6 s where it took 25.8 s from our own server. A browser that is too old gets a plain message, never a blank page. **Neither target is met** (1,800 KB and 3 seconds), and no feature was cut: the next steps and what each costs are the owner's call (`docs/page-size.md`). The page is also checked for screen readers (22 recorded snapshots of 8 screens), and there is one command to check the AI coach's hints. Its section is near the end of this file. Not republished.
- **Left for a person after Part 4** (no test can do these): (1) run `docs/screen-reader-checklist.md` with NVDA and VoiceOver, about 30 minutes: nobody has listened to the page with a screen reader yet; (2) run the AI coach quality check with a key (`node --env-file=.env scripts/coach-eval.js` after `npm run build`), read `docs/coach-eval.md` and commit it: that file does not exist until then, and the real coach has never been through the check; (3) open the page on the oldest device a student might use and on a real phone on a weak connection, and check the browser versions in the README against MDN.
- **CI (November 11, branch `step-o-ci-browser`):** Ubuntu's package mirrors were unreachable from GitHub's runner, so `playwright install --with-deps` failed before any test ran. The browser now installs from Playwright's own download, and its system packages (that day only nine optional font packages) are a separate step that warns instead of failing. A library that is really missing still fails the browser tests.
- **Teacher dashboard:** built but not deployed. It needs a hosted server, an Anthropic API key (a cost), HTTPS, and a signed data-privacy agreement with the school before real students use it.
- **The Artifact version:**
  - Has the AI coach. It runs on the viewer's own Claude account.
  - Has no class dashboard.
  - The viewer needs a Claude account to open it.

## In progress: visual models for like terms (new track, October 22, 2026)

The owner's students fail Algebra 1 repeatedly and don't understand like terms, but do understand x terms shown as a visual model. This track builds pictures (algebra tiles, term groups, a coefficient number line, x and x² shapes) that always match the symbols, in five steps, one pull request each:
- **V1: One expression, many pictures** (merged as PR #18 on October 23, 2026; engine 0.9.0).
  - **What it does, in plain words:** the engine can now list the terms of an expression exactly as they were written, without combining anything (`StepCheck.terms()`). The checking never uses it and gives exactly the same results as before. From that one list, `src/pictures.js` draws four pictures: symbol chips, algebra tiles (as written, and with the parentheses opened), term groups (which terms are the same kind) and a number line per kind of term (a jump for each term, in written order). Because every picture comes from the same list, and the list is checked against the engine's own math, a picture can't show something different from what was written. If the check fails, nothing is drawn. Every limit is in one file, `src/pictures-config.js`.
  - **Nothing new for students.** The pictures show only on the hidden review page `dist/pictures-dev.html` (open it in a browser; `?lang=es` for Spanish labels; no page links to it and the server doesn't serve it). Each picture has a written description, and when a picture can't be drawn the page says why.
  - **Approved choices:** negative tiles keep their kind's color and add a minus sign and stripes; tiles are drawn for up to 12 per term and 30 in total, and not for fractions, decimals, x³ or two letters (term groups and the number line still show); parentheses that aren't opened yet show as a frame marked with a big minus sign when taken away, and 3(…) as 3 copies marked "1 of 3", "2 of 3", "3 of 3"; term groups and number lines wait until the parentheses are opened. A minus before a negative (x − −3) asks to "work out the two signs first", not to open parentheses.
  - **Size:** the student page grew by about 35 KB (11%, about 10 KB gzipped): the engine's new reader and the 70 picture labels in `src/strings.js`, which the student page doesn't use yet.
  - **Tests now:** 446 step cases, 112 leak cases, 11 example checks, 51 practice problems, 80 coach-server checks and 29 skill-map checks (all unchanged); new: `StepCheck.terms()` 150 hand cases, 2000 generated expressions, 300 shapes that must be refused, 348 practice and real-work lines (none disagreeing with the engine); pictures 633,746 checks on 78 named expressions, every practice and real-work line and 300 generated expressions; 159 browser checks (132 before); 409 Spanish strings (339 before). `check()` gives exactly the same results as engine 0.8.0 on all 671 compared lines.
- **V2: Like-terms explore mode** (merged as PR #19 on October 23, 2026; engine 0.10.0).
  - **What it does, in plain words:** on a "Simplify" or "Combine like terms" problem, a student who is stuck presses **Explore with pictures** in step 2. A picture helper opens under their own lines and starts small: "Tap a term with an x." The student sorts the terms into groups, guesses how many tiles will be left (a number plus Positive / Negative / None left), then takes away zero pairs one at a time. Each zero pair writes a new line on the sheet, marked "Written with the pictures", and the math engine checks every one of those lines before it goes on the sheet and again like a typed line. Only after the line is there does the student get a short explanation tied to their guess. Then comes a last question, "Why do 3x and −x go together?". Along the way: algebra tiles, a number line (when tiles can't be drawn, like 13x, or after a sign slip), term groups and labeled shapes ("Show another way"), "Help me start", "Take a break", and a quick check of a basic skill after repeated trouble. The pictures never show a total before the student's line with that total is on the sheet. Everything works by keyboard and in Spanish. The teacher view (English) gets an "Explore with pictures" section; nothing is saved or sent.
  - **When the button shows:** one letter, whole numbers, powers up to x², 2 to 8 terms with at least two of one kind, no parentheses left, and no line that needs another look. It also shows from the student's own last correct line (for example after "2x + 6 + x" on "Simplify 2(x + 3) + x").
  - **The engine:** reads Spanish "Combina los términos semejantes", "combinar", "reduce" and "reducir" as Simplify, and has a new `StepCheck.rewrite()` that writes the next line after one picture action. `check()` gives exactly the same results as engine 0.9.0 on every old case and practice problem.
  - **Approved choices:**
    1. The button sits next to "Load sample work" in step 2, and in the feedback box when the sheet is empty or not finished; only on like-terms work.
    2. Three new practice problems under "Simplify & factor": 3x + 5 − x + 2, 2x − 5x + 4 − 6, and 4x − 2 + x² − x + 3x².
    3. "Help me start" is always there; text hints at 30 and 60 seconds (the second names one term); one quiet line offers the pictures after 60 seconds on an empty sheet. No popups, and nothing moves on by itself.
    4. **Each zero pair writes a new line** (one line per pair, so the student's own lines stay as they were). "Remove all pairs" shows only after the guess and 2 pairs by hand, and writes one line. A line written with the pictures is taken away like any line (the × at the end of the line); the pictures then go on from the line before, and the guess stays. There is no separate Undo button in the panel.
    5. The pictures may write the last line. It is marked "Written with the pictures", and the teacher view says "Finished with the pictures".
    6. The guess is a number plus Positive / Negative / None left, and the verdict waits until the tiles show the result.
    7. The why question is multiple choice, judged by the app with 2 tries (the result goes in the teacher view). An optional own-words box follows, answered by the AI coach when it's on; that answer is never recorded and changes nothing. Without the AI coach there is a short note instead.
    8. Quick checks: "What does 3x mean?", "What does x² mean?" (only with x²) and an "a − b" subtraction, after 2 slips of one kind, at most 1 per problem and 2 per visit. They are tagged with skill ids; a new grade 6 skill, `found-term-meaning` ("3x means 3 copies of x", NY-6.EE.2b), was added for the first one.
    9. Soft limits: after 3 explore problems or 15 minutes, a kind "good place to stop" note. No hard stop.
    10. The in-page teacher view only. No dashboard or class-total changes (a problem finished with the pictures counts as finished, with the same five fields). Nothing new is stored or sent, apart from the existing AI coach call for the optional own-words box.
  - **Every rule and number** (wait times, misses, quick-check limits, which picture comes next) is in one place, the `explore` section of `src/pictures-config.js`, so it can change after classroom tries.
  - **New sentences:** 136 new strings in English and Spanish: the 134 approved ones word for word, plus 2 added during the build ("You guessed {g}, and the jumps end at {k}." for a number line with no jump to the left, and "Now type the last line yourself." used only if the last line is switched to the student).
  - **Size:** the student page grew from 368 KB to 631 KB (104 KB to 179 KB gzipped), still one file plus math.js.
  - **Tests now:** 453 step cases (446 before), 150 mistake-type checks (148 before), 112 leak cases, 11 example checks, 54 practice problems (51 before), 141 skills (140 before), 80 coach-server checks and 29 skill-map checks; written terms 150 hand cases, 2000 generated, 300 refused, 362 practice and real-work lines (348 before); new: 59 `rewrite()` hand cases plus a fuzz of 5,836 picture actions (1,456 lines written, every one checked ok); pictures 1,014,327 checks (633,746 before); explore mode 108,272 checks with 55 scripted and 122 random students; 294 browser checks (159 before); 545 Spanish strings (409 before). `check()` gives exactly the same results as engine 0.9.0 on all 671 old compared lines; the 13 new lines are the Spanish verbs and the three new problems.
  - **To check by hand:** screen readers (VoiceOver, NVDA) and browser zoom; the Spanish wording ("fichas", "par cero", "dibujos") with a Spanish-speaking teacher; whether `found-term-meaning` should stay a prerequisite of combining like terms.
- **V3: Pictures for mistakes** (merged as PR #20 on October 24, 2026; engine 0.11.0).
  - **What it does, in plain words:** when Check flags a like-terms slip on a "Simplify" problem, the coach box opens with a picture of the line the student got right (or of the problem itself when line 1 is the slip) instead of a text hint: algebra tiles with the taken-away group in a frame and every tile inside it outlined, the term groups, the x and x² shapes, or a number line of the jumps with the landing spot hidden, plus one or two short sentences. The text hints wait behind a new button, "I'd like a hint"; after that the three-rung ladder works as before and the AI coach is told what the picture already said. Try it with the samples of expr-13 (9x), expr-14 (3x − 2), expr-15 (7x² − 2) and expr-7 (5x − 3x − 6), or type "Simplify (7x + 6) − (x + 2)" with "6x + 8" on line 1.
  - **The engine** names five more like-terms slips it called "other" before (a dropped minus, a number outside the parentheses reaching one term or every term but the last, a sign slip inside one kind, sizes added, a power raised when adding), with one new mistake id, `like-terms-exponent` ("Changed the exponent when adding like terms"), and the rest mapped to ids that already exist (`distribute-negative`, `distribute-partial`, `sign-slip`). `check()` gives exactly the same status and reason as 0.10.0 on every old case and practice problem; only tags and facts grew (X34 and the expr-14 sample gain `combine-sign` next to `sign`, same id). The new detectors apply to Simplify problems only: equations keep the tags and hints they had (checked against 1,200 random equation lines).
  - **Which picture for which slip** (the chooser in `src/explore.js`, rules in the `mistakes` section of `src/pictures-config.js`; the student's own line is always drawn as written, and the picture never shows the corrected line, a kind's total or the answer):

    | What the student did (examples) | Named as | Picture | Something to press |
    | --- | --- | --- | --- |
    | A minus reached only the first term of a group: (7x + 6) − (x + 2) → 6x + 8 or 7x + 6 − x + 2; 5x − 3(x − 2) → 5x − 3x − 6 | Sign error with a negative and parentheses (as before) | Algebra tiles of the line before, the taken-away group in a frame with a minus tab, every tile inside outlined: "The minus on the frame takes away every tile inside it. Which tiles did line 1 take away?" | "Show me the flip": the same move on a different group with other numbers, closed and then flipped; after the fix is checked, the student's own group opens as "Yes. Every tile in the frame flipped." |
    | The minus was dropped: (7x + 6) − (x + 2) → 7x + 6 + x + 2 or 8x + 8 | Sign error with a negative and parentheses (was "other") | The same tiles picture | The same flip demo and "Yes" |
    | A number outside reached only one term, or every term but the last: 3(x − 4) + 2x → 3x − 4 + 2x; 5x − 3(x − 2) → 5x − 3x − 2; 2(3x² − x + 5) → 6x² − 2x + 5 | Distributed to only part of the parentheses (the last two were "other") | Tiles with the group as 3 copies, every copy outlined: "Every copy has the same tiles. Count the tiles in all the copies." | Nothing (flipping is not its move) |
    | A number merged into the x term: 3x − x + 5 + 2 → 9x; 3x + 5 − x + 2 → 10x | Combined unlike terms (10x stays "other" but still gets the picture) | Term groups: "x terms: 3x, −x" and "Number terms: 5, 2", both kinds outlined: "These are two kinds of terms. Each kind keeps its own total." | Nothing |
    | x and x² merged: expr-15 → 7x² − 2; x² + 3x → 4x² | Combined unlike terms (the question now fits: "Are the terms you combined in line 2 the same kind? Which terms are like terms?") | Shapes: a big square for x², a long bar for x, a small square for a number, one per written term, the x and x² ones outlined: "An x² square and an x bar are different shapes. Which of these have the same shape?" | Nothing |
    | A power raised when adding: x + x → 2x²; 3x + 2x → 5x²; x² + x² → x⁴ | New: Changed the exponent when adding like terms (was "other", or the exponent-rules hint about multiplying) | Shapes, all the outlined terms the same shape: "The outlined terms are all x bars, the same shape. Does adding bars of the same shape make a new shape?" | Nothing |
    | A sign slip inside one kind: 3x − 5x → 2x; −4x + 7 − 2x → −2x + 7 | Lost or changed a negative sign (8 of 18 corpus lines were "other") | Number line of that kind's jumps from 0, the last jump an arrow off the line, no landing dot: "Follow each jump from 0. A jump to the left takes away." | Nothing |
    | Sizes added: 3x + 5 − x + 2 → 4x + 7; 5x − 3 − 2x + 7 → 3x − 10 | Lost or changed a negative sign (was "other") | The same number line | Nothing |
    | Equations, word problems, x³, two letters, fractions or decimals, a term left out, x·x written as a product, a reversed subtraction, a fourth slip in one problem | As before | No picture; the text hints exactly as today | — |

  - **Approved choices:** 1. picture first, hint 1 on request (`mistakes.offer: 'first'`, with `'with-hint'` and `'off'` for a classroom A/B); 2. the student's own group is never opened before their fixed line is on the sheet and checked: "Show me the flip" shows the move on a different group with other numbers, vouched for by the engine, and the "Yes" with their own group opened comes only after a fix that really opened it (a restated problem, or the group kept closed with a 1 in front, is right but opens nothing); 3. a static card in the coach box, not a hand-off to the explore panel; 4. one new mistake id and the reworded `combine-unlike` question ("Are the terms you combined in line 2 the same kind? Which terms are like terms?"); 5. only that one existing sentence changed; 6. the card stays, read-only, while the flagged line is edited; 7. expressions only, teacher view only ("Pictures for mistakes" rows, in the page only), class totals unchanged at five fields.
  - **Review fixes worth knowing:** the flip demo's numbers are neither the student's written numbers nor their kind totals; the copies picture (3(x − 4) as 3x − 4) has nothing to press and no "Yes" (flipping is not its move); a term written as a product (x·x) gets no card (its picture would spell x²); the shapes caption names an x² square and an x bar only when both are drawn, and speaks of "the outlined terms" when there is one shape; outlined tiles and shapes get a heavy ring in the ink color and an underlined label (the pen blue was invisible on x²); the flip button is a plain button with two labels and no pressed state; a hint request redraws only the hints and buttons (the verdict and the card are never read again) and moves keyboard focus to the thinking row and then to the new hint; the hint ladder's words reach screen readers ("Picture, no hint yet"); a phone turned redraws the picture at the new width; switching language while editing changes the whole box.
  - **New sentences:** the 21 pairs of plan section D word for word, plus 6 pairs added during the build (the fallback captions `pm-group-terms`, `pm-copies-terms`, `pm-tiles-signs`; the one-shape captions `pm-shapes-x`, `pm-shapes-x2`; the ladder's `pm-ladder-0`), one spelling variant (`pm-shapes-a`, "A y² square and a y bar"), and the article fixed in `pm-shapes` ("An x² square and an x bar"); all in `scratchpad`'s `extra-strings.md` of the session and in `src/strings.js`.
  - **Every rule and number** is in the `mistakes` section of `src/pictures-config.js` (when a card shows, which picture for which slip and its fallback, the demo's search, the limit per problem, the teacher flag).
  - **Size:** the student page grew from 631 KB to 683 KB (179 KB to 195 KB gzipped), still one file plus math.js.
  - **Tests now:** 479 step cases (453 before), 176 mistake-type checks (150 before), 112 leak cases, 11 example checks, 54 practice problems, 141 skills, 80 coach-server checks and 29 skill-map checks; pictures 1,014,336 checks; explore mode and the picture cards 114,873 checks (411 cards through the picture leak tests in English and Spanish, 46 demos, 300 generated slips); 371 browser checks (347 before); 573 Spanish strings.
  - **To check by hand:** screen readers (VoiceOver, NVDA) through Check → the flip → "I'd like a hint" → the ladder; the Spanish wording ("marco", "cambió de signo", "Dibujo", "términos marcados", "todavía sin pista") with a Spanish-speaking teacher; whether the one-shape caption ("The outlined terms are all x bars...") reads well to students; the pressed look of the flip button.
  - **After the merge:** the live app (still step 9b) can be republished from `dist/algebra-step-checker.html` (engine 0.11.0) whenever the owner chooses; students would then see both "Explore with pictures" (V2) and the picture cards for mistakes (V3). Nothing else is needed: no server change, no new storage, no new strings to approve.
- **V4: Fading and the "did it click" record** (merged as PR #21 on October 24, 2026; engine unchanged).
  - **What it does, in plain words:** a new tab, "Like terms practice", with four levels (x terms and numbers; x² terms too; a minus sign before parentheses; subtracting polynomials, written "Simplify (A) − (B)"). Each level fades the help: **Watch** (the pictures work a problem, one line per "Next step", with a picture and a caption; no sheet to type on), **Finish** (a new problem with line 1 done for the student, "Done for you", pictures on; levels 3 and 4 add a second Finish problem with nothing done so the student opens the parentheses), **On your own** (no pictures or cards; the hint waits behind "I'd like a hint", "No hint yet"). Moves happen only on "Next problem": up after a finish with no hint asked for (and in Finish no line written by the pictures), back after hints, 3 flagged checks or leaving a problem; after 2 moves back at a level, one quick check; after level 4, mixed practice. Problems are generated each visit from templates (a seed per visit, nothing stored) and every line is checked by the engine; a Finish line is never the answer and never adds up a kind, and no Watch line is a later answer's kind total at its level. After a problem done on one's own, one quick multiple-choice "why do these terms go together?" (Skip allowed, at most 2 asks a visit). The explore panel opens parentheses with a minus or nothing in front ("Open the frame"), so expr-5 now offers the pictures.
  - **"Did it click? (this visit)"** in the teacher view: the path position, one row per problem (kind, skill ids, with or without help, the help used), counts by skill with prerequisites and quick checks under them, the why question, and "Later-day check: not yet". It clicked when 3 different problems of at least 2 kinds are done without help, the why question is right on the first try, and the later-day check (not built: it needs the owner's privacy decision on remembering students). A line the student fixes alone still counts as without help; outside the practice tab hint 1 opens by itself on a flagged line, so only clean finishes count there.
  - **Approved choices:** a new tab; generated problems (V5's pilot problems go to each level's `anchors`); Finish fills the first step; levels 3 and 4 included with "Open the frame"; hint waits On your own; the why question counts on try 1 only; "varied" is 2 kinds with none required; up a level after 1 problem on one's own; class totals unchanged (Watch never sent; Finish and On your own as "custom", five fields).
  - **Every rule and number** is in the new `fading` and `clicked` sections of `src/pictures-config.js`.
  - **New sentences:** 48 strings in English and Spanish (`fd-`, `ck-`, `lab-flip-`), listed in PR #21.
  - **Review fixes worth knowing:** coming back to the tab keeps the problem's hints; only hints the student asks for move the path; hints in Finish still lead to the Finish with nothing done; Undo of the opened line goes back to "Open the frame"; the why question is asked once per problem and updates in place.
  - **Size:** the student page grew from 699 KB to about 790 KB, still one file plus math.js.
  - **Tests now:** 479 step cases (unchanged); explore and the picture cards 134,861 checks (114,873 before); new `test/fading.js` 97,723 checks (1,200 generated problems, 4,800 worked lines) and `test/clicked.js` 1,219 checks; 429 browser checks (371 before); 622 Spanish strings (573 before).
  - **To check by hand:** the whole path with a screen reader; whether the levels and moves feel right with real students; the Spanish wording ("Hecha para ti", "Me toca", "Abrir el marco").
- **V5: Practice content** (merged as PR #22 on October 24, 2026; engine 0.12.0).
  - **What it does, in plain words:** 10 original like-terms problems under "Simplify & factor" (expr-16 to expr-25): simple combining, negatives, x², a minus before parentheses, −2(x − 4), polynomial subtraction and "Subtract (x² − 3x + 4) from (5x² + x − 2)". Each has sample work with a planted mistake, a solution, skill ids and 2 or 3 likely mistakes, each mapped to the V3 picture card it gets (28 in all, 26 with a picture; `test/pilot.js` proves every one). They are the first problems of each level of "Like terms practice" (except −2(x − 4) + 3x, which the path can't open yet).
  - **The engine** reads "Subtract A from B" (Spanish "Resta A de B") as B − (A) and names A − B as a new mistake type, "Wrote a subtraction in reverse order" (`setup-reversed-order`), with its own hint and no picture. `check()` gives the same results as 0.11.0 on every old case and practice problem.
  - **The owner's review sheet:** `docs/like-terms-pilot.md` (written by `node scripts/pilot-review.js`), one section per problem with an "OK / change" line. **Not reviewed yet.**
  - **Approved choices:** the reversed-subtraction hint with no picture; −2(x − 4) in the pilot with picture cards but no explore panel or practice-tab support; the problems under "Simplify & factor" and as the practice tab's first problems.
  - **New sentences:** "Subtract" / "Resta", "from" / "de", the mistake's name and its two hints (listed in PR #22).
  - **Tests now:** 489 step cases (479 before), 181 mistake-type checks, 64 practice problems (54 before), `test/pilot.js` 314 checks, 439 browser checks (429 before), 627 Spanish strings.
- **The visual-models track (V1–V5) is complete.** Open items from it: the owner's review of the pilot sheet; explore and practice-tab support for a number times parentheses (−2(x − 4)); "the difference of A and B" wording; the later-day check (needs the privacy decision on remembering students).
- **Reference:** the owner's prototype `docs/prototypes/like-terms-lab.html` is still not in the repo, so V2 was built from the approved plan alone. If it is added, the differences can be listed then.
- Steps 10–13 below were paused behind this track and can resume.
- **Step 10: Skills for typed problems** (merged as PR #25 on October 26, 2026; engine unchanged, 0.12.0).
  - **What it does, in plain words:** when a student types their own problem, the teacher view now shows which skills it practices, worked out from the problem's shape ("Skills (from the problem's shape)"). If the shape is one it doesn't know (like x³ = 8), it says "Skills: not sure for this problem". The "did it click" record uses these skills for typed problems too.
  - **Choices (approved):** a quadratic that factors over the integers lists factoring first, and the quadratic formula second when the x² number isn't 1; one that doesn't factor lists the formula only; "by completing the square" always means completing the square. So quad-12 (tagged as the formula) gets factoring first and the formula second.
  - **New sentences:** none for students. Two teacher-view labels, English only like the rest of the teacher view.
  - **Tests now:** new `test/typed-skills.js` 735 checks (all 56 practice problems with text, 62 hand cases, Spanish wording, `check()` unchanged); 444 browser checks (442 before).

## The skill tree track (October 26, 2026): complete

A video-game-style skill tree for Algebra 1, as a second tab ("Skill tree") next to the step checker ("Practice"). It's for students who have failed Algebra 1 many times, mostly in one-on-one sessions with the owner as tutor, on phones and laptops. Theme: building a rocket. Six steps, one PR each:

| Step | What | Status |
| --- | --- | --- |
| T1 | The tab bar and the tree view: all 141 skills drawn from `data/skills.json`, no progress yet | merged (PR #26) |
| T2 | Progress for one visit: node states, hard locks, the done rule, "working on it", tutor unlock and tutor view; practice results update the tree | merged (PR #27) |
| T3 | Diagnostic (about 10 minutes) that walks down the prerequisites | merged (PR #28) |
| T4 | Save code (format proposed to the owner first), privacy docs | merged (PR #29) |
| T5 | Game layer: XP, abilities, boss problems, daily quest, streaks with freeze days, path to passing, rocket theme | merged (PR #30) |
| T6 | Spanish for every word in the tab, including skill names, nicknames and descriptions (starter issue #12) | merged (PR #31) |

**Working rule for this track (owner, October 26, 2026):** don't stop for plan OKs; use the recommended defaults and list every choice in the PR. Finish each step fully, then open its PR; the owner merges.

- **T1: the tab and the tree view** (merged as PR #26 on October 26, 2026).
  - **What it does, in plain words:** a "Practice" / "Skill tree" tab bar under the title. The tree tab draws every skill as a box, with a line from each skill to each skill it needs first. The grade 6–8 foundations are a band of roots at the bottom; each Regents unit is a branch (a column) above it, with a friendly name. The tree is drawn at full size (4080 × 2100 px) and scrolls inside its own box, starting at the roots. Tapping a skill shows what it needs first and what it opens up, with buttons to go to each. A "map review for teachers" switch adds each skill's id, practice-problem count, standards, checker support, common mistakes and review notes (English only). Switching tabs never loses work. Nothing is stored.
  - **Choices made (owner to review):** branch names "Ground work (grades 6–8)", "Numbers and roots", "Expressions and polynomials", "Equations and inequalities", "Systems", "Functions", "Lines and graphs", "Growth and decay", "Patterns and sequences", "Quadratics", "Data and statistics"; all 141 skills shown (the owner's brief said 140); the two enrichment skills are dashed "Bonus" boxes; at most 2 boxes side by side in a branch row; lines between branches are dashed and fainter; the arrow keys move to the nearest box that way (the tree is one Tab stop); skill names and descriptions stay English until T6, with a note in Spanish saying so; nicknames wait for T5.
  - **Layout and sizes:** `src/tree-config.js` (the one config file for the tree; T2 adds the done rule there).
  - **New sentences:** 29 strings in English and Spanish (`view-`, `tree-`, `branch-`), listed in the T1 PR. Skill names and descriptions stay English until T6.
  - **Tests now:** new `test/tree.js` 3,200 checks; 482 browser checks (444 before); 656 Spanish strings (627 before).
- **Found while planning T2:** only 40 of the 141 skills have a practice problem as their main skill, and almost none of the 21 foundations do. With strict hard locks, 136 skills could never open.
- **T2: progress for one visit** (merged as PR #27 on October 26, 2026).
  - **What it does, in plain words:** each box shows its state with an icon and words (Open, Working on it, Done, Ready for a refresh, Locked, Coming soon), with a legend. A skill opens when the skills it needs are done. It is done after 3 different problems solved with no hints plus one step explained in the student's own words, and never goes back. Tapping an open skill shows its progress and "Practice this skill", which opens its next problem on the Practice tab (none left: the "Your own" tab with a problem of the same shape to copy). Work on the Practice tab updates the tree, with a line under "You solved it" and "See it on the tree". A "Tutor view" switch (English only) lists the gaps this visit and the help each skill needed, and can unlock any locked skill for the session. Progress lasts for the visit only (the save code is T4).
  - **The blocking answer:** a skill can be finished now when it has 3 built-in problems, or 1 and typed problems reach it. That's 39 skills. The other 102 are "Coming soon": they never block, so the skills above them need only what is under them. At the start 4 skills are open (combine like terms, distribute, one-step equations, multiply monomials), 35 are locked. A scripted student can finish all 39.
  - **Choices made (owner to review):** help = a hint asked for, the example, a picture card's flip, the explore panel, lines the pictures wrote, sample work, a worked or half-done path problem; a hint 1 or picture card that opens by itself when a line is flagged is not help (config `autoHelpCounts`), and a flagged line fixed alone is "fixing your own mistake", allowed; the sample the page opens with is not help; a problem counts for every skill it lists; the explanation counts when the student writes at least 3 words and presses "Check my explanation" (AI coach on; its verdict is feedback only) or "Done explaining" (no AI coach; the tutor reads it); the refresh glow after 14 days (can't happen within one visit until T4 saves dates); tapping a skill shows its details with "Practice this skill" first instead of jumping straight to Practice, so a tap while scrolling a phone doesn't pull the student away; the tutor view is English only, like the teacher view; mastery estimates (#8) aren't built, so only the done rule is.
  - **Rules:** the `progress` section of `src/tree-config.js`.
- **T3: the check-up** (merged as PR #28 on October 27, 2026).
  - **What it does, in plain words:** a "New here? Start with a quick check-up" card at the top of the Skill tree tab. About 10 minutes, at most 15 questions. Each question is a practice problem: the student works it on paper and types only the final answer; the math engine checks it, and the page never shows right or wrong. A right answer marks that skill and everything under it known; "Not sure yet" or another answer rules out the skills over it. At the end the known skills are marked done on the tree (the tutor view shows each skill's check-up answer). It can be taken again; it only adds done skills.
  - **How it stays short:** it only asks about the 37 skills that can be finished now and have a non-word problem (coming-soon skills never block, and are marked done when a skill over them is known). Each question is the one that splits the undecided skills best, like guessing a number by halves. With no cap all 37 are decided in at most 20 questions; with the cap of 15, simulated students get 93% decided right, and a skill it doesn't reach is simply not marked done, never a false "done".
  - **Choices made (owner to review):** 15 questions × 40 seconds (config `diagnostic`); final answers only (systems as "x = 2, y = 5"); an answer that's a step on the way gets one "type your final answer" note; no verdict shown; known skills marked done skip the 3-problem rule (that's the point of the check-up); coming-soon skills under a known skill are marked done too.
  - **Later change:** Part 2 (item 3b) changed the credit rule: a right answer now credits the skill and its direct prerequisites only (one level), plus one easy probe question in that branch whose right answer credits the rest under it (`credit` in the `diagnostic` config; `confirm: false` brings back the whole-closure rule described above).
- **T4: the save code** (merged as PR #29 on October 27, 2026). A short code shown in the tree tab ("Write this code down or take a photo of it"), with "Copy code" and "Have a save code? Type it here". It holds the format version, the day it was made, XP, streak, freeze days, abilities, which skills are done and how fresh each one is by week; nothing else (`docs/privacy/privacy-review.md`). Crockford base32 in groups of 4 with 2 check characters: every single typo and swap is caught. 19 characters for a new student, about 40 after a check-up, at most 72. Version 1's skill list is frozen; a new map adds version 2. Loading merges (never removes). The format was built as proposed in the PR; the owner can change it in review.
- **Owner, October 26:** presenting at 3:45 pm; T4–T6 are built back to back, each on top of the one before.
- **T5: the game layer** (merged as PR #30 on October 27, 2026). The bar over the tree (since the owner's review of October 28, 2026, under it: the check-up and the tree come first on the tab, then the bar, the quest and missions, the save code and the toolbox, in the markup too so the keyboard order matches; XP, streak, freeze days, Regents ready, the rocket, next on the path), the daily quest, missions (5 original boss problems; a launch when solved with no hints), the toolbox (8 abilities), nicknames for the 39 skills that can be finished (proposed), XP under "You solved it", a short unlock animation. Regents weights: NYSED's Educator Guide to the Regents Examination in Algebra I (Next Generation, October 2023): Number & Quantity 4–10%, Algebra 48–61%, Functions 24–32%, Statistics & Probability 7–15%, the middle of each range, split over each category's Algebra I skills. The ranges were read from search results quoting the guide (the network here couldn't open nysed.gov). **Partly checked on November 13, 2026 (six improvements, Part 3):** on the standards maps printed in the June 2026 and August 2026 Rating Guides (read from nysedregents.org), the share of credits in each category is inside its range (June: Number 7.3%, Algebra 51.2%, Functions 29.3%, Statistics 12.2%; August: 7.3%, 53.7%, 26.8%, 12.2%). The Educator Guide itself still could not be reached (www.nysed.gov did not answer, tried again that day), so the ranges are not yet read from the guide: **owner to read them there once.**
- **T6: Spanish** (merged as PR #31 on October 27, 2026; GitHub merged #31 first, which carried T3–T5 with it, then closed #28–#30 as merged). Every skill's name and description in Spanish (`data/skills-es.json`, 141 of each), shown everywhere in the tab in Spanish; nicknames, abilities, the check-up, the save code and the game words were already in both. The tutor view and map review stay English. **The Spanish should be read by a Spanish-speaking teacher before students see it.**
- **Preview for the owner's presentation (October 26):** a private Artifact of the full build, https://claude.ai/artifact/HaRpnDpWzKWk9MnzbEqPPy (only the owner can open it until shared). The live student Artifact is still version 5 (step 9b); `dist/algebra-step-checker.html` on `main` now has the whole skill-tree track, ready to republish when the owner chooses.
- **Waiting on the owner:** read the Regents ranges in the NYSED Educator Guide once (`src/tree-config.js`, `game.regents`; the two 2026 Rating Guides' own standards maps fall inside the ranges, but the guide itself could not be reached: see T5 above and `docs/regents-practice.md`); a Spanish-speaking teacher's read of `data/skills-es.json` and the `nick-` and `ab-` strings; review of the nicknames, abilities, boss problems, the save-code format and the check-up length (15 questions).
- **Next for the track:** practice problems for the 102 coming-soon skills (starter issue #13) turn them into skills students can finish, and give the 5 branches without one a mission; a working "Check with a number" tool on the Practice tab.
- **Where it fits:** the visual-models track is done; mastery estimates (#8) are not built, so T2 builds only the done rule; the engine gap left (rounded answers) waits on the owner's decision and doesn't block the tree.

## Small steps (October 27, 2026), part 1 (done, merged as PR #33) and part 2 (in progress)

The owner's brief: going from one step to the next must be simple enough that a student never needs another app to do
it for them. Everything works with built-in help only (the engine plus pre-built content); the AI coach stays optional.
Part 1 (one branch, `claude/affectionate-meitner-e7dqo9`, one commit per feature, then one PR): the shared definitions, section 1
(mistakes: show where, then what, then practice), section 2 (small steps), section 3 (visual hints), section 4 (worked
examples), section 5 content for the foundations and linear-equations units only, then `docs/tryout-guide.md`. Part 2
waits for the owner's feedback from a tryout with students.

**Not in the repo:** the brief named `docs/content-prompts.md` and `docs/prototypes/like-terms-lab.html` as inputs.
Neither exists, so the content pipeline is written fresh as `docs/content-prompts.md` in section 5 and the pictures follow
the merged V1–V5 code.

- **Definitions (done, commit 1):**
  - **Moves:** `data/moves.json`, 30 moves (id, English and Spanish name, one-line description), on the page as
    `window.StepCheckMoves`. Every skill in `data/skills.json` lists its moves (`moves`); the table is
    `scripts/skill-moves.js` (run it to rewrite the JSON), and `scripts/check-skills.js` checks every id.
  - **Mistake catalog:** five new ids in `src/problems.js` with English and Spanish hints: `one-side-only` (a change made
    to one side only), `order-of-operations`, `dropped-variable` (5x − 3x as 2), `add-across-fractions`,
    `fraction-divide-flip`. The starter list's other items map to existing ids: distributing to one term
    `distribute-partial`, a minus applied to part of a group `distribute-negative`, combining unlike terms
    `combine-unlike`, x + x = x² `like-terms-exponent`, a signed-number sign slip `sign-slip`, dividing one term
    `divide-one-term`, forgetting to flip `inequality-flip`.
  - **One home skill per mistake:** every catalog entry (except "other") has `skill`, the skill to mark "working on it"
    and to warm up on; `StepCheckData.skillOfMistake(id)`. `scripts/check-skills.js` checks the skill exists and lists
    the mistake.
  - **Engine 0.13.0:** number-only problems are read ("Simplify 2 + 3 · 4", "−7 + 3", "1/2 + 1/3", "(−3)²", "√49";
    `P.numeric`), and so is "Evaluate 3x + 2 for x = 4" (also when / if / para / cuando / si; the letter is replaced
    first, `P.evaluate`). Their lines are checked like any expression's and must end in one simple number
    (`fin-number`). New detectors: `one-side-only`, `order-of-operations` (the line equals the value worked strictly
    left to right), `dropped-variable`, a sign flipped in a number-only sum (`sign`), (−3)² against −3²
    (`negative-square`), `added-across`, `no-reciprocal`. The leak guard blocks a number-only answer the problem
    doesn't write. `check()` gives the same result as 0.12.0 on every old case and practice problem.
  - **Typed problems:** `skillsFor` maps number-only problems to the foundations skills (integers, fractions, powers,
    roots, the order of operations, evaluating), so the tree counts them.
  - **Tests:** 524 step cases (489 before; 36 new `N` cases), 116 leak cases (112 before), 817 typed-skill checks (735
    before), 31 skill-checker checks (29 before); browser checks unchanged at 560.
- **Section 1, mistakes: show where, then what, then practice (done, commit 2 with section 2: the page code of the two
  sections shares the same functions, so one commit carries both):**
  - **Show where (1a):** on Check, the first flagged line is only marked: the look-again icon in the gutter, the word
    "look again", and under the input a copy of the line as typed with the part that went wrong under a wavy line
    (`StepCheck.locate`: the relation sign, a sign, a number, a term, a run of terms with their signs flipped, a side,
    or the whole line, tried from small to large; `StepCheck.normalizeMap` maps the span back to the typed
    characters). Screen readers hear "Take another look at line 3, at 5." No verdict, no hint, no "wrong". Every later
    line that doesn't follow from the line before it is marked too (`StepCheck.follows`), and a line that continues an
    earlier slip correctly is not. Photo lines are the same inputs, so they are marked the same way.
  - **Tries (1b–1d):** a try is an edit and a Check. The first try that doesn't work names the slip ("This looks like a
    slip with the distributive property."; one phrase per mistake type, `mt-` strings) and opens the coach box with the
    picture card where one fits (V3) and "I'd like a hint" (the ladder as before). The second try that doesn't work
    opens the warm-up: "Let's warm up on this move.", three questions on that mistake type from `data/warmups.json`
    (168 original questions over the 42 types, easier to harder, none seen already this visit), one typed answer each,
    checked by the engine with no verdict words; the same slip during the warm-up gets the step-c question once more
    and the warm-up moves on (never a loop); then "Back to your problem" with the work exactly as it was. A hint is
    still one button away at any stage.
  - **The tree (1e):** the mistake's home skill gets a `stumble`: "working on it" when open, and when done it stays done
    and glows "ready for a refresh" until it is solved again with no help (`src/progress.js`). The tutor view's summary
    lists "Mistakes this visit": type, skill, tries, whether the warm-up ran (memory only).
  - **How often the mark is one term or smaller:** over the 547 planted and test slips (the bank, the generated pool and
    the test slips), 69% mark a symbol, a sign, a number or a term; 9 mark a run of terms; the rest (quadratics in
    factored or formula form, special answers like "no solution", the first equation of a story) mark the side or the
    whole line (`test/locate.js` prints the breakdown).
  - **Choices made (owner to review):** the first check says nothing at all (only the mark and "Change the line, then
    check again." in the feedback box); a try is counted only when the sheet changed; retyping the same line counts as
    a try; the named slip uses the first try's type when the engine can't name the new line; the warm-up runs once per
    flagged spot; a hint asked for on a marked line opens the coach box as before section 1 (that counts as help).
  - **New sentences (English and Spanish):** "look again" / "mira otra vez"; "Take another look at line {n}." and
    "Take another look at line {n}, at {part}."; "Line {n} doesn't follow from the line before it. Take another look.";
    "Take another look at line {n}" (the box title); "This looks like a slip with {what}."; "Change the line, then
    check again."; the 42 `mt-` phrases; the warm-up: "Let's warm up on this move.", "Three quick questions, then back
    to your problem. Your work stays as it is.", "Question {i} of {n}", "Your answer to question {i}", "Type your
    answer", "Check", "Skip this one", "Nice.", "Not yet. Let's try the next one.", "That's the same slip. Here is the
    help once more.", "On to the next one.", "Back to your problem", "Warm-up done. Your work is just as you left it.",
    "Warm-up".
  - **Tests:** new `test/locate.js` (33 starter cases over the 10 types, 547 slips marked with the pool, 3,133 lines
    through `normalizeMap`) and `test/warmups.js` (902 checks); `test/progress.js` 3,563 checks (3,546 before); browser checks
    612 with section 2 (560 before), including the full flow by keyboard (4k).
- **Section 2, small steps (done, commit 2):**
  - **One change per line:** Enter (and "+ Add a line") starts the new line as a copy of the line above, marked as a
    copy (lighter text, "Copied from the line above. Change the part you're working on." for screen readers) until
    the student changes it. A copy left as it is isn't checked (it isn't a step).
  - **"What's next?"** (`src/steps.js`, `StepCheckSteps`): a button next to Check, always there. From the last correct
    line (or the problem) it plans the next move by shape (distribute, clear the fractions, combine like terms, undo
    adding or subtracting, undo multiplying or dividing, flip the inequality sign, take a square root, set each factor
    to 0, factor, the quadratic formula, complete the square, the order of operations, substitute, write the equation,
    add the equations...) and each press gives one more level: 1 the part to look at, marked in that line; 2 pick the
    move from a menu of 4 ("Yes, that's the move." / "That’s not the move this hint has in mind. Try another one."); 3 the picture for the move
    (`StepCheckSteps.visual` names the kind; the term groups, tiles and number line draw now, the balance, area, tape,
    machine and parabola kinds come with section 3); 4 a worked example of the same move with other numbers, built
    from templates, checked step by step by the engine, never sharing a number written in the student's problem and
    never passing a number the leak guard would flag, with the move's name and a one-line "why". None of it shows the
    next line. On a finished problem it says "You finished this one. Nice work."
  - **The gentle offer:** after 45 seconds with no change to the sheet (`next.idleSeconds` in `src/steps-config.js`), one
    quiet line under Check: "If you're stuck, press “What's next?” for one small step." Typing, checking or pressing
    the button takes it away; nothing is forced.
  - **The math keyboard on phones:** up to 640 px wide, the keys x, x², −, ( ), /, ≤ and ≥ show first and "More keys"
    opens the rest (`keyboard` in `src/steps-config.js`).
  - **Practice sets build up:** "Practice this skill" (and the warm-up) order problems by level: one move, two moves,
    full problems (`level` on a problem, or its solution's length).
  - **The tutor view** lists the moves "What's next?" was pressed for this visit.
  - **The config file** `src/steps-config.js` holds every number of sections 1 and 2 (the tries, the warm-up length,
    the levels, the menu size, the idle seconds, the phone keys).
  - **Choices made (owner to review):** the levels never reset while the last correct line stays the same (a new
    line, or a check that changes the last correct line, starts again at level 1); level 2's wrong picks are kept
    visible (struck through) so the student sees what they tried; the example's numbers avoid every number written in
    the student's problem (except 0, 1 and 2); the offer waits 45 s and shows once per quiet spell.
  - **New sentences (English and Spanish):** "What's next?", "What's next? One small step of help, never the next
    line.", "Look at this part of line {n}.", "Look at this part of the problem.", "Which move comes next?", "Yes,
    that's the move. Try it on your next line.", "That’s not the move this hint has in mind. Try another one." (softened
    in the owner's review of October 2026; it was "Not that one. Try another."), "Here is a picture for that move.", "No
    picture for this move yet. The next press shows an example.", "Here is the same move with other numbers.", "You
    finished this one. Nice work.", "I can't plan the next move for this line yet. A hint can still help.", "If you're
    stuck, press “What's next?” for one small step.", "Help {k} of {n}", "More help", "Close", "Move", "Why", "Step
    {k}", "Copied from the line above. Change the part you're working on.", "More keys", "Fewer keys", the example
    story "Ana has ${a}. She saves ${b} every week, for w weeks, until she has ${c}." and the 20 "why" sentences
    (`why-` keys, one per move with an example).
  - **Tests:** new `test/steps.js` (242 plans over the 64 bank problems, 177 examples finished by the engine, 6,496
    words through the leak guard in both languages); browser section 4l (levels by keyboard at 400 px, copy-down, the
    offer with a fake clock, the phone keyboard, graded sets, the tutor log, Spanish); 612 browser checks in all.
  - **Found while testing:** with the explore panel open, the feedback box now speaks after a Check that marked a line
    (before, the hint request did that); the named slip's title keeps the engine's name through the hint ladder, so the
    verdict is never read twice.
  - **The owner's review (October 2026, ported from the published page):** the planner never names the quadratic
    formula for a letter in an exponent (100(2)^h = 3200: undo the 100, then write 32 as a power of 2, `rewrite-form`,
    or read a table when the number is not a power; finished when the letter is alone); an Evaluate problem starts with
    "substitute" on the expression alone with the letter marked (the page drops "for x = …" from the marked line) and
    its menu offers multiply-signed, power and add-signed; a system line with one letter left (3x = 6, 2x + 4 = 10) is
    planned like any one-letter equation; substitution in a system has its own example (y = 2x and x + y = 6, "Put the
    expression for y into the other equation, so only x is left to solve for."); one fraction written with a bar is
    "simplify-number" (12 ÷ 18 stays a division), two fractions added or subtracted are "add-signed" with the same
    bottom and "rewrite-form" otherwise (each with a worked example the engine finishes); a filled-in quadratic formula
    (x = (5 ± √81)/2) is "simplify-number", not the formula again. `test/steps.js` holds the hand cases and prints a
    measurement that never fails the build: the plan against the labeled move of every worked-example step (602 steps):
    45% exact before these changes, 57% after (48% and 66% counting the arithmetic moves as one family); the owner
    measured 46% and 59% on the page. The generator's leak check uses the planner's words, so `node
    scripts/content-gen.js` redraws four `seq-identify-type` check-up items and shifts the sequences unit's later draws.

- **Section 3, visual hints (done, commit 3):**
  - **Seven more pictures** in `src/visuals.js` (`StepCheckVisuals`), all drawn by code from one line so they agree with
    the symbols: the **balance scale** (one chip per term as written on each pan, a group in parentheses as one chip,
    the beam level for "=" and tipped toward the heavier side for an inequality); the **area model** (k(a + b), a
    product of two groups, a square, or a trinomial to factor: the factors along the edges and a blank "?" box for
    every product); the **tape diagram** (ax + b = c: a boxes of x and the number over a bar of c, or the number
    taken away beside c); the **function machine** (in, the rule as written, out "?"; an Evaluate problem puts its
    number in); the **table + graph** (the points a line names in a table and on the grid, with the line through two
    of them; or a rule y = mx + b as a table of x with every y blank and, on the grid, the start (0, b) and one step
    of the slope as written); the **parabola sketch** (opens up or down, the y-intercept as written, unlabelled x
    ticks); the **dot plot** (the values as stacked dots). The algebra tiles, term groups and number line of V1–V5
    stay in `src/pictures.js`.
  - **No answers in pictures:** a picture repeats what the student wrote and puts "?" where a value would be worked
    out: no total, product, root, vertex, mean or next line. `test/visuals.js` runs every solution line of the bank
    and every "What's next?" level-3 pick through every renderer, in English and Spanish: no label is the answer or
    the next line, and every word with the student's own pieces stripped passes `StepCheck.leakCheck`. The page runs
    the same guard before any picture shows (`vzSafe`).
  - **Accessible:** every picture is an SVG with `role="img"` and its words as the label ("A balance scale. On the
    left pan: 2x, 3. On the right pan: 11. The pans are level."); a negative chip has stripes and its minus sign, never
    a color alone; forced-colors rules in `src/pictures.css`.
  - **Where they show:** "What's next?" level 3 (`nextPicture`) and the named-slip coach box when no like-terms card
    fits (`vzAttach`: the first picture mapped to the slip's home skill that draws the line before the flagged line,
    or the problem). The figure stays the same node through the hint ladder.
  - **The map:** `data/skill-visuals.json`, every one of the 141 skills: 101 mapped to one or two models (with why),
    40 with a stated reason for none and "color-coding plus a worked example" instead (fraction strips, percent bars,
    roots, exponent rules, two-way tables, story-reading skills, and skills whose picture would be the answer).
  - **Choices made (owner to review):** the parabola sketch does cross the x axis where the roots are (a sketch
    can't avoid that) but names nothing; the tape diagram draws up to 6 copies of x and whole numbers only; the table
    for a rule leaves every y blank; a picture that would repeat an answer line is still allowed when the student
    wrote that line.
  - **New sentences (English and Spanish):** the `vz-` keys: the words of each picture ("A balance scale.", "On the
    left pan: {items}.", "The pans are level.", "The right pan hangs lower: it holds more.", "An area model.", "It
    shows {part}.", "Each box inside is blank. What goes in each one?", "A tape diagram.", "The top bar: {a} boxes of
    x, then a box of {b}.", "The two bars are the same length.", "A function machine.", "In: {v}.", "The rule:
    {rule}.", "Out: {out}.", "A table with columns {x} and {y}, next to a grid.", "From the dot, one step: up {m},
    then 1 to the right.", "A sketch of {expr}.", "The curve opens up, like a cup.", "It crosses the y axis at {c}.
    The x axis has tick marks with no numbers.", "A dot plot of {n} values.", ...), the captions ("Both pans must stay
    level. Whatever you do to one pan, do to the other.", "Each box inside gets the product of its row and its
    column.", "Which two numbers multiply to the corner number and add to the middle term?", "The two bars are the
    same length. What is left for the x boxes?", "The number goes in, the rule works on it, and a number comes out.",
    "Each row of the table is one point on the grid.", "The sketch shows the shape. The numbers come from the
    algebra.", "Each dot is one value. Look at where the dots pile up."), the refusals ("No picture fits this line
    yet.", "Too much to draw here.", ...) and "Line {n} as a picture." / "The problem as a picture.".
  - **Tests:** new `test/visuals.js` (15,584 checks: 7 renderers × negatives, coefficient 1, x²; 306 bank lines drawn;
    6,360 words through the leak guard in both languages; the map); browser checks for the coach-box picture and
    level 3 (see the PR).

- **Section 4, worked examples (done, commit 4):**
  - **"See an example"** sits next to Check and "What's next?" and is always there. It opens a worked example of the
    problem's skill (a practice problem's first skill, a typed problem's skills from its shape, or the named slip's home
    skill) with other numbers: the story (for a word example), the problem, and every step as its line, its move
    (from `data/moves.json`) and a one-line why; the skill's picture (section 3, or the tiles, term groups and number
    line) when one draws; the typical example first, "Show an easier one" and "Show a harder one" by keyboard; Close
    puts focus back on the button. The hint ladder's built-in "Show me a similar example" (level 3) now shows the same
    kind of example instead of "look in your notes".
  - **Never the student's problem:** an example is skipped when it is the student's own problem or one from its
    practice set (same skills), when the engine can't finish its steps against the student's problem
    (`StepCheck.verifyExample`, which also refuses the same answer), or when any of its words trips the leak guard in
    either language. When no hand-written example fits, the template example of the next move (section 2's level 4)
    shows; when none, "No example for this one yet. A hint can still help."
  - **Content:** `data/examples.json`, 99 examples for 33 of the 36 skills of the foundations and linear-equations units
    (3 each: easy, typical, harder; 18 with a story in both languages). 93 are finished step by step by the engine; the 6
    with letters the engine can't read (rearranging formulas, letter coefficients) are checked in `test/examples.js` by
    substituting random numbers into every line and the original equation, and are never shown for a problem the
    engine reads. Three skills have no verifiable example and are listed in the file's `dropped` field with the
    reason: plotting a point, classifying rational numbers, and writing an expression from words (no step the engine
    can check).
  - **The tutor view** lists the worked examples seen this visit, by skill (memory only).
  - **Choices made (owner to review):** the typical example comes first; a "no solution" / "all real numbers" problem
    gets the template example instead (every special-case example would share its answer); the Spanish problem text
    is the English with the verb translated (Solve → Resuelve, Simplify → Simplifica, Evaluate → Evalúa, "for x =" →
    "para x ="); the example's picture is drawn from the example's problem and goes through the leak guard against the
    student's problem.
  - **New sentences (English and Spanish):** "See an example" / "Ver un ejemplo", "A worked example of this kind of
    problem, with other numbers. Never your own problem.", "A worked example", "Here is a problem like yours, worked
    out one move at a time.", "An easier one", "A typical one", "A harder one", "Show an easier one", "Show a harder
    one", "No example for this one yet. A hint can still help.", "Story", "Worked example, checked step by step by the
    math checker", and the 99 examples' whys (`data/examples.json`).
  - **Tests:** new `test/examples.js` (2,001 checks); browser section 4n (keyboard at 400 px, the levels, Close, the
    ladder's example, the template fallback, a word problem, the tutor log, Spanish).

- **Section 5, content for the foundations and linear-equations units (done, commit 5):**
  - **The pipeline** is `docs/content-prompts.md` (the brief named it; it didn't exist). `scripts/content-templates.js`
    holds a few shapes per level for every skill of the two units (stories included, with their Spanish);
    `scripts/content-gen.js` draws from them with one seed, verifies every candidate with the engine and writes
    `data/problems-pool.json`, `data/diagnostic-items.json` and `docs/content-report.md`. A candidate is kept only when
    the engine finishes its solution one move per line and flags its sample exactly at the planted line; the text must
    be new across the bank, the pool, the worked examples and the items. `test/content.js` reruns the generator and
    fails if the committed files differ.
  - **What the 36 skills got:** 31 skills have 9 generated practice problems each (3 easy, 3 typical, 3 harder; 3 stories
    each, 9 for the three story skills), 279 problems in all (111 stories), plus 8 check-up items each (248). With the
    hand-written bank, every one of them has at least 9. All 31 have their 3 worked examples, a visual mapping or a
    reason, hints and at least 3 warm-ups for each of their mistake types, and their moves (`test/content.js` checks
    every item of the list per skill). Five skills got nothing and are listed in the report with the reason and the
    engine extension that would unblock them: plotting points, classifying rational numbers, writing an expression
    from words, rearranging formulas, letter coefficients (the engine reads one letter and no words).
  - **Boss problems:** the foundations branch now has two original Regents-style missions and linear equations a
    second one; the page offers the second after a try that wasn't a launch (`tree.bossTries`, memory only). The save
    code gained the `launch-foundations` bit at the end of its list (version 1 still reads every old code).
  - **On the page:** the topic lists show the hand-written problems and a "More practice (n)" button (by keyboard,
    `aria-expanded`) that opens the generated ones; a new "Numbers" topic holds the number-only pool; a pool problem
    opened from the skill tree shows in its list. The check-up plans each run from the item pool and skips the items
    asked earlier this visit, so a retake gets new questions (a story item shows its story); its cap rose from 15 to 17
    questions at about 35 s each (about 10 minutes) because 52 skills can now be asked about (37 before). The skill
    tree: 56 skills can be finished now (39 before), 85 coming soon; the game path lists the open foundations first
    even though they carry no Regents weight.
  - **Where step checking works:** the report's table says, per skill, whether the engine checks every step
    (checkable), checks every line but judges the finished form loosely (partial: number-only and fraction problems),
    or checks the lines while the skill itself lives in the hints (justify each step, interpret the solution). It also
    gives the rate at which the engine names the planted mistake type (100% for most equation skills; 11–44% for
    compound inequalities, special cases, combining first, fractions, order of operations and percent change, where
    the hint stays general). Seven engine extensions are proposed, biggest gaps first.
  - **Choices made (owner to review):** stories are at most three short sentences plus the question; the generated
    problems stay behind "More practice" so the curated lists keep their size; every planted mistake is one the skill
    (or a skill it lists, `also`) names in its common mistakes; the typed-problem reader may see a pool problem as its
    shape's skill (a "justify each step" problem reads as a two-step equation), which `test/typed-skills.js` allows
    for the pool.
  - **New sentences (English and Spanish):** "More practice ({n})", "Fewer problems", "Read the story, then type the
    final answer.", the "Numbers" topic, and the stories of the pool (111, each with its Spanish, in
    `data/problems-pool.json`).
  - **Tests:** new `test/content.js` (3,766 checks); `test/progress.js`, `test/diagnostic.js`, `test/game.js`,
    `test/typed-skills.js`, `test/clicked.js`, `test/steps.js`, `test/visuals.js` and `test/examples.js` updated for
    the bigger bank (343 problems); browser section 4o.

- **The wording test and the tryout guide (done, commit 6):** `test/wording.js` (in `npm test`) reads every
  student-facing string in both languages (828 keys of `src/strings.js` less the teacher-view ones, the mistake hints,
  the stories of the bank and the pool, the worked examples' whys and stories, the warm-up questions, the engine
  messages: 2,650 strings) and checks at most two sentences (a story: the setting, the letter and the question; the
  page lead and the help panel's AI note are listed as longer), never "wrong", "incorrect" or "failed", and that a line
  pointed at is named by its number. It found and fixed a "wrong" in the page lead and five strings of three sentences.
  `docs/tryout-guide.md` gives five problems for the first tryout, what each tests and what to watch for.
- **Not done / for the owner:** the live Artifact still runs version 5; say when the new build should go up.
  The duplicate remote branch `feature-small-steps-part-1` (the same first commits) can be deleted on GitHub; the
  session could not delete it.

## Small steps, part 2 (October 27, 2026; branch `claude/affectionate-meitner-e7dqo9`, restarted from `main` after PR #33)

The owner merged part 1 with no feedback yet ("continue on to the next part"), so part 2 starts straight on the brief's
list: section 5 content for every other unit, section 6 (the unlock check), section 7 (the rocket), Spanish for every
new word, and `content/REPORT.md`. One commit per feature or content batch.

- **Section 5, content for the other nine units (done, commits 1–2):**
  - **What the engine can and cannot read decided the shape.** `data/skill-engine-notes.json` was read for every skill.
    The expressions and quadratics units read as they are (polynomials, factoring, every quadratic method; 29 skills).
    Where the engine reads only the arithmetic of a skill (a slope, an average rate, a mean, a term of a sequence, an
    intercept, a percent rate, a relative frequency, a prediction from a regression line), the problem is a story with
    a hidden numeric target: the story asks the question and names the arithmetic in words, the student writes that
    arithmetic as the first line (it must equal the target, so a wrong choice is a setup slip), and every line after it
    is checked. Documented as rule 9 of `docs/content-prompts.md`. Graphs, classifications, interpretations in words,
    two-letter equations and data lists cannot be read at all: those 44 skills (plus part 1's 5) are dropped and listed
    with the engine extension that would unblock each (13 proposed extensions now, in `docs/content-report.md`).
  - **Templates:** `scripts/content-templates-part2.js` (number, expressions), `-part2-quad.js` (quadratics),
    `-part2-rest.js` (systems, exponential, sequences, linear functions, functions, statistics): 61 skills, about 6
    templates each (3 plain, 3 stories, or 6 stories for story-only skills), merged into `scripts/content-templates.js`
    at its end. Every template guards the numbers for which its planted slip would give the right line anyway.
  - **The generator** (`scripts/content-gen.js`) now runs every unit (part 1's units first and in their old order, so
    their 279 problems are byte-identical to PR #33's), drops a candidate whose engine-named mistake the skill does not
    list (the bank rule `test/run.js` checks; "other" never counts), gives a system item both values as its answer, and
    writes three new outputs: `data/examples-pool.json` (three generated worked examples per skill `data/examples.json`
    does not cover: the line and the move from the template, the why from the move's one-line description in
    `data/moves.json`, verified by `StepCheck.verifyExample` in English and Spanish; `src/examples.js` merges it after
    the hand-written file, the page gets it as `window.StepCheckExamplesPool`), `content/REPORT.md` (kept / dropped /
    regenerated counts per skill, the unverifiable skills, the mistake ids used, the coverage table, a random sample of
    24 problems, every hint text and every generated example text) and the per-unit `docs/content-report.md`.
  - **Numbers:** 828 pool problems (370 stories), 736 check-up items, 183 generated examples; 92 of 141 skills complete
    (9 problems, 3 per level, 3 stories, 8 items, 3 examples, a visual mapping, hints, warm-ups and moves). A new topic
    "Exponentials" / "Exponenciales" holds the exponential problems; "Numbers" the radicals and conversions.
  - **Map changes:** 28 mistake ids added to skills' `commonMistakes` (mostly `word-setup` for the numeric-target
    stories; `distribute-partial`, `neg-b-dropped`, `zero-product`, `move-term-sign` where the engine names them); six
    not-yet skills whose arithmetic the engine checks are now `partial` with a review note (`seq-identify-type`,
    `linf-horizontal-vertical`, `linf-point-on-line`, `stat-two-way-table`, `stat-conditional-association`,
    `stat-regression-line`). Monomial exponents stay at 6 or under (the engine and the pictures stop at degree 6).
  - **Missions:** a second Regents-style mission for the expressions, systems, exponential and quadratics branches
    (`game.bosses` in `src/tree-config.js`).
  - **Tests:** `test/content.js` and `test/examples.js` cover every unit and both example files; `test/typed-skills.js`
    accepts a foundations shape for a part-2 skill practiced through one; `test/wording.js` adds the moves' names and
    one-line whys; `test/unlock.js` is new (below).

- **Section 6, the unlock check for a locked skill (done, commit 3):** `src/unlock.js` (UMD, ES5, pure data) plans
  "Unlock with a quick check" on any locked skill: the chain is the target then its prerequisites that are not done
  (nearest first, through coming-soon skills), with questions from the check-up item pool (the keys asked are kept in
  memory so a retake gets new ones; practice problems and then the used items are the fallbacks). The order: the target
  first, the target again after a right answer (`targetQuestions`), a step down to the nearest prerequisite not asked
  after a miss, then the rest; between `minQuestions` and `maxQuestions` questions. The pass mark (the `unlock` section
  of `src/tree-config.js`: 4 to 6 questions, 2 on the target, at most 1 miss): every target question right and at most
  one miss. A pass sends `unlock-check` to `src/progress.js` (the skill is open for the visit with its own note, "You
  opened this skill with a quick check today.") and `mark-done` (source `unlock-check`) for the prerequisites answered
  right; otherwise the gap is the first prerequisite missed (or the nearest one when only the target was missed), named
  kindly, with a "Practice {gap}" button and "Try the check again". Typed answers only, every one checked by the
  engine (finished = right); "Stop for now" never passes. The page: the panel sits under the locked skill's needs in the
  tree details (`#tree-unlock-check`, the check-up's styles), the tutor view shows an "Unlock check" row (passed / not
  yet, questions, misses, gap). Memory only. Tests: `test/unlock.js` (88 locked skills planned, the order, pass, fail,
  stop, retakes, config, 400 simulated students: no one who misses the target passes, every failed check names a gap;
  ES5) and browser section 4p (pass by keyboard, fail with the gap and practice there, retake with new questions, stop,
  Spanish on a phone, nothing stored).

- **Section 7, the rocket (done, commit 4):** the rocket over the tree grows with everything the student does.
  `src/game.js` `rocket(meta, doneCount, launches, streak)` gives its state as plain data from the `game.rocket` section
  of `src/tree-config.js`: a part for every skill done (12 in order: pad, engine, lower body, fins, middle body, window,
  upper body, nose cone, the two boosters, antenna, flag; after that every done skill adds a star), a small upgrade
  every 2 problems solved (paint stripe, fuel gauge, a ring around the window, solar panels, landing lights, painted
  fins, a hatch, a name plate; any problem, with or without help), one trail flame per 2 streak days (4 at most), a
  decoration per daily quest finished (6), and a stop on the journey map per launch (pad, orbit, the Moon, Mars, the
  asteroid belt, Jupiter, Saturn). There is always a visible next upgrade: `next` (the nearest small one among
  problems, quest and streak; ties rotate with the problems solved so it does not always say the same thing),
  `nextPart` (one more skill, or a star) and `nextTrip`; the page shows two lines under the picture (`#hud-rocket-next`,
  `#hud-rocket-part`). Drawn as SVG by `rocketSvg` and `rocketMap` in `src/app.js` (grown-up look: flat shapes, the
  page's own colors, forced-colors rules, `role="img"` with the words as its label, text glyphs for the decorations; the
  journey map has no words under its stops since the owner's review of October 28, 2026: at the map's size they were
  unreadable, and the current stop is named in the map's label and in the words above it), no
  motion under reduced motion (the one-off lift on a launch, `.rocket--launch`, is switched off). The page counts
  `tree.meta.solved` on every solved problem and `tree.meta.quests` on each quest done; `src/savecode.js` carries both as
  a short tail after the fresh section (a flag and two Elias-gamma counts, capped at 4,095 and 1,023; a code from before
  part 2 reads them as 0), and `docs/privacy/privacy-review.md` lists them (counts only). Tests: `test/game.js` (parts,
  upgrades, trail, decorations, stops, every kind of small next upgrade over 2,000 states, config), `test/savecode.js`
  (the counts round-trip, caps, older codes, lengths: a new student 20 characters, after a check-up 40, at most 73),
  browser 4j (the picture and map words, the next lines, one problem solved, every part built from a save code and the
  star, a launch moving the map to orbit, Spanish on a phone, reduced motion).

- **The kind of slip is named right away (October 27, 2026, owner's request after the part 2 PR went up):**
  `tries.name` in `src/steps-config.js` went from 2 to 1. The first Check (the opening sample's own check too) marks the
  line and says "Take another look at line 1" with "This looks like a slip with {kind}." followed by the engine's reason
  sentence ("Line 1 doesn't follow from the problem."); a slip the engine can't name gets the reason and "Fix that line"
  alone. The coach box opens at once with the picture card (or the section 3 picture) and hint 1 waits behind "I'd like
  a hint", as before. The warm-up still opens at the third try. Two small page fixes came with it: a check of the same
  line with only spacing changed is not a new slip (no new card, no "next check" counted), and the Spanish reason
  reads "del problema". The part 1 notes below this section describe the old two-step behavior; the config comment
  says which number gives which. Every browser check that encoded "the first check says nothing" was rewritten.
- **Factor answers must be factored completely (October 28, 2026, from the owner's review of the Artifact, version 3):**
  `finished()` in `src/engine.js` now asks, for a Factor problem, whether any factor in parentheses can still be factored
  over the integers (`sumFactors` + `isPrimeZ`): (x² − 9)(x² − 4), (4x + 4)(4x − 4) and 2x(2x² + 3x + 1) are correct
  but not finished, with the new message `fin-factor-more` ("Every step is correct so far. Can one of the factors in
  parentheses be factored again?" / "Todos los pasos están bien hasta ahora. ¿Se puede factorizar otra vez alguno de
  los factores entre paréntesis?"). When the engine can't tell (a fraction or decimal coefficient, a radical, degree 4
  and up with no rational root, like x⁴ + 1) it accepts as before, and so are (x² + 1)(x² + 5) and (x² − 2)(x² − 3),
  whose factors are prime. Cases E93 to E104. The templates moved with it (`scripts/content-templates-part2.js`): a
  difference of squares a²x² − k² with a common factor takes its square out first (16x² − 16 → 16(x² − 1) →
  16(x + 1)(x − 1); the "Two square fields" story then asks "Factor that area completely: take out the common factor
  first."), a GCF line whose trinomial still factors gets the factored line (2x(2x + 1)(x + 1)), and a quadratic in form
  whose second factor is a difference of squares opens it too ((x + 3)(x − 3)(x + 2)(x − 2)). Regenerating changed two
  pool problems (`pool-expr-factor-dos-4`, `-6`) and two check-up answers, nothing else; part 1's pool stayed
  byte-identical.
- **The hint ladder has five levels (October 28, 2026, ported from the owner's review of Artifact version 3):** after
  the example, "Guide me through this step" (level 4) names the planner's move for the flagged line from the last
  correct line (`src/steps.js` `plan`, the move's name and description from `data/moves.json`, "Use this move on
  line 2: Distribute. …") with the note to write only that one change, never the line itself; after that, on a
  built-in practice problem only, "Show the full solution" (level 5) lists the problem's own stored solution
  (`solutionFor` in `src/app.js`: only when `StepCheck.check` finishes it; a typed or path problem has no button)
  with "Solution checked step by step by the math checker" and "Read each line and ask what changed. Then clear
  your work and try it again without looking." Both levels are built in (`useAI` only for levels 1 to 3). Level 5
  is the one hint that shows the answer: rule 2 in `CLAUDE.md` and `.github/copilot-instructions.md` says so, and
  `hint-4` / `hint-5` are in `progress.done.help` of `src/tree-config.js` (a solve after them is "with help";
  `HELP_NAMES` and `src/clicked.js`'s `HELP_WORDS` call them "the guided step" and "the full solution"). The ladder
  reads "Hint {n} of 5" / "Picture, then hint {n} of 5". Browser block 4q climbs all five by keyboard, checks hint 4
  for the next line and the answer, the solve after level 5 (0 of 3 with no hints, the tutor view, the skill not
  done), a typed problem without the button, the AI mock asking nothing for 4 and 5, and Spanish.
- **Owner's review of the published page (October 28, 2026), ported from the Artifact:**
  - *The warm-up gives one more try, then shows the answer.* A first miss on a warm-up question gets a hint (the
    question for the slip the engine saw, else for the warm-up's mistake type: "Not yet. Read the hint, then try this
    one once more.", or "That's the same slip. Here is the help once more.") with "Check again" and "Show me how". A
    second miss, a skip or "Show me how" shows the item's own answer under an "Answer" tag ("Here is how it comes out.
    Compare it with your answer."; `item.answer`, else the engine's `answerText` for the item), and the only way is on
    ("On to the next one" / "Back to your problem"): help that ends, never a loop of guessing. A right answer clears the
    hint. `state.warm.retry` and `state.warm.shown` in `src/app.js`; the strings `warm-retry`, `warm-again`,
    `warm-show-btn`, `warm-show`, `warm-answer-tag` in both languages; browser checks in `test/e2e.js` (4k) for each path.
  - *Watch shows the result too.* Once the pictures finish a worked problem, the figure holds two pictures: "The move in
    line {n}: these terms join." (the last line's move, the terms still apart and outlined, as before) and "After line
    {n}: each kind of term is now one group." (the finished line itself, no terms outlined), so the picture matches the
    finished line; for the first Watch problem its words are "Algebra tiles. 8 x tiles. 8 unit tiles." (`fd-pic-move` /
    `fd-pic-after`; `test/fading.js` 1c and the path checks in `test/e2e.js`).
- **Fixes the new content forced, all in this part (so the next person knows why they are there):**
  - `src/steps.js`: a story from the start is "write the equation" even when its hidden target is a system (the test's
    rule; part 2 has system stories); the numeric plan works out an exponent still in parentheses first (`5(2)^(6 − 1)`),
    skips a group that is just a number (`(2)`), and names "multiply" for a number next to a number in parentheses
    (`5(32)`), so sequence and growth formulas get a next move at every step.
  - `data/skill-visuals.json`: nine skills the engine reads only as arithmetic (`func-avg-rate`, `linf-slope-points`,
    `linf-horizontal-vertical`, `linf-write-equation`, `exp-interpret-params`, `quad-discriminant`, `quad-axis-vertex`,
    `stat-mean-median`, `stat-regression-line`) are reason entries now (the picture that would fit is named, with the
    engine extension that would bring it back); 92 skills mapped, 49 with a reason.
  - The check-up over the bigger map: 79 askable skills in 29 separate tops, so 17 questions decide about 85% of them on
    average (90% before part 2); a skill left undecided is never marked done. `test/diagnostic.js` says so (80% and 60%
    floors); raising `diagnostic.maxQuestions` is the knob if the owner wants more coverage per check-up.
  - The generator: a part-2 candidate is dropped when any fixed "What's next?" word for it (the level sentences, the
    menu's move names and whys, the template example) would read as a leak to `StepCheck.leakCheck` (a small whole-number
    answer meets "like 3x and 2x" or "line 1"); a part-2 candidate with a warm-up's text is drawn again; a generated
    example must fit every hand-written problem of its skill. Part 1's units skip these rules so their pool stays
    byte-identical to PR #33's (checked by hand against `main` after every regeneration).
  - Templates guard the numbers for which a picture label, the "look here" mark or the problem's own line would spell the
    answer (an Evaluate whose value is its input, a term equal to a label, a sequence formula whose target was the
    simplified formula itself: the target is the unsimplified one now).
  - The engine names a Factor problem's polynomial as its answer text when the only factor to take out is a common one
    (`16x + 12`): listed as proposed extension 14 in `docs/content-report.md`; `test/visuals.js` does not count the
    problem as written as a leak. Practice buttons carry `data-id` (for the tests).
  - Test counts moved with the map: 92 skills can be finished now and 49 are coming soon (56 / 85 before), 88 locked at
    the start, 79 check-up skills, 13 story-only skills the check-up asks from the item pool.

## Review fixes, Part A (October 28, 2026): merged as PR #35

(Branch `claude/affectionate-meitner-e7dqo9`, restarted from `main` after PR #34; merged the same day. Part B follows on the
same branch name, restarted from `main` again. The Artifact is not republished yet: that waits until Part B is merged.)

The owner tested the published Artifact (version 3, built on the "slip named at the first check" build) as a teacher
and fixed what they found directly in the Artifact, then asked for every fix to go into the source so a rebuild keeps
them. **The spec file the brief names, `docs/review-fixes-for-repo.md`, was not in the repo on any branch**, so the
Artifact itself was the spec: its page was diffed against the build (the owner's inline code, strings and data edits),
and each item was ported into the source files with the owner's exact wording in both languages. The bullets above
("Factor answers must be factored completely", "The hint ladder has five levels", "Owner's review of the published
page") describe the items in detail; this is the map.

- **Commits, one per item, each with `npm run check` green before it landed:** A2 (templates fully factored, first so
  the engine rule lands on content that already passes), A1 (`finished()` refuses a product with a factor that still
  factors over the integers, `fin-factor-more`), A3 (17 quadratic stories say which value makes sense, three rewritten,
  a generator check for impossible lengths and times), A4 (parentheses on monomial divisions, "1 second" / "1 minute",
  the negative-square question), A5 (mixed numbers read by `normalize` and `normalizeMap`), A11 (check-up intro),
  A6 ("What's next?" planner: exponentials, Evaluate, systems, fractions, the filled-in formula, the softer miss
  wording, worked examples for rewrite-form plans, the agreement measurement), A7 (hint levels 4 and 5), A8 (warm-up
  retry), A9 (the second Watch picture), A10 (tree tab order, map labels, text sizes, the focus ring).
- **Generated data moved three times, all through the templates or the generator, never by hand:** A2 (two problems,
  two items), A3 (18 stories and five items), A4 (six problems, five items, two examples), A6 (the planner's words feed
  the generator's leak check, so four seq-identify-type items were dropped and the sequences unit's 28 later draws
  shifted). Part 1's pool stayed byte-identical except A4's "1 second" story.
- **Test counts, before → after:** engine cases 524 → 545 (12 factoring, 9 mixed numbers); locate 1,414 → 1,422;
  "What's next?" 192,114 → 193,904 (25 hand plans, the measurement 45% → 57% exact, 67% with near-synonyms); content
  11,318 → 11,792; worked examples 34,054 → 34,061; wording 10,248 → 10,380; fading 97,189 → 97,215; progress 3,909 →
  3,913; browser 673 → 699 (the five-level ladder by keyboard, every warm-up path, the tree order and the 12 px walk,
  the second Watch picture, the check-up intro).
- **Differences from the Artifact, all deliberate:** the story problem `pool-expr-factor-dos-4` keeps its restated
  first line (every story does); `pool-quad-sqrt-solve-4` (a falling time), `pool-quad-sqrt-solve-1` (a tile's side) and
  `pool-quad-factor-solve-4` (a number of boxes, with a new count sentence: "Then decide which value makes sense: a
  count can’t be negative." / "Luego decide qué valor tiene sentido: una cantidad no puede ser negativa.") also got the
  sentence (the rule's words now include side and "number of"); check-up stories never carry it, because the check-up
  takes one typed final answer that must hold every value (a student who kept only the sensible one would be graded a
  lost solution: the generator takes the sentence off item stories and `test/content.js` checks that); the number
  puzzle's title is "A number puzzle" / "Un acertijo de números" (the
  Artifact kept "An exact length"); `normalizeMap` learned mixed numbers too (the Artifact only taught `normalize`);
  rewrite-form plans have worked examples (the Artifact had none); level 5 is refused outright on typed and path
  problems (the Artifact relied on the engine check failing); the dead `.rocket-map__label` CSS is gone.
- **Found by the review of this port, left for the owner:** on the Practice page the engine and the new wording still
  disagree a little: a student who follows "decide which value makes sense" by writing "x = 7" under "x = 7 or x = −11"
  gets that line flagged as a lost solution (the same in the Artifact; the engine has no "which makes sense" line yet).
  Three price stories (`pool-quad-zero-product-4`, `pool-quad-factor-a-not-1-4`, `pool-quad-formula-rational-4`) have a
  negative root with x a price in dollars, outside the stated rule. Both are small Part B candidates.
- **Next: Part B (owner's list; each item is described to the owner in two or three sentences before it is built, and
  B1 waits for the owner's answer):** B1 the check-up's credit (one right answer marks everything under it: the
  owner suggests crediting one level down and the rest only after an easy foundation question in the same branch;
  propose and wait), B2 content for the 38 coming-soon tree skills, B3 "What's next?" on systems and statistics (list
  the 10 most common disagreements per unit, fix the real ones, let the menu accept valid alternatives), B4 re-flagged
  lines shown as "check this after you fix line 1", B5 level-1 marks the part on expression problems and "Show me how"
  shows a worked step for one-move warm-up items.

## Algebra 1 plan, Part 1: accurate feedback, landing on the right node (October 30, 2026; merged as PR #38 from `step-a-feedback-tree`)

The owner's October 29 brief builds `docs/ALGEBRA1_IMPLEMENTATION_PLAN.md` (merged as PR #37) in two parts with six
decisions: the skill tree is the spine of the app (every feature feeds it; no new skill nodes, the save code's skill
list is frozen); no later-day check in the app (item 4b is out; the teacher rechecks on paper from the hand-off card);
the boss identity is replaced; "Which move comes first?" is its own Practice-tab section with links from three nodes;
rewards: helped solves earn less, never zero, nothing is taken away; check-up credit one level down (the earlier B1).
Part 1 is this branch, one commit per item, `npm run check` green before each landed.

- **Item 1, `inverse-inside-side`:** Dulce's line `3x + 5x + 4 = 20 → 2x + 4 = 20` is "This looks like a slip with
  combining terms on one side." (home skill `lin-combine-first`, so the stumble, the five warm-ups and the level-3
  example land on "combine first"); the signs-ignored shape (7x − 2x as 9x) stays a sign slip; `visuals.byMistake` in
  `src/pictures-config.js` keeps the both-pans balance away from it (no picture until Part 2's same-pan scene). Cases
  II1–II22. Renamed sample: `pool-lin-combine-first-5` (move-term-sign → sign-slip, its planted slip).
- **Item 2, one-side-only:** a term of the other side taken off one side only (`4x + 10 = 2x + 16 → 2x + 10 =
  2x + 16`) is `one-side-only`, not "other"; the strict test also runs when the student's line's x terms cancel with a
  gap. Cases OS1–OS12. Renamed: `pool-linf-graph-intercepts-4` (other → one-side-only). Worth knowing: a bare "no
  solution" claim on a 2:1 problem is now named one-side-only too (like `2x + 6 = 14 | no solution` already was).
- **Item 3, slope slips:** `slope-flipped` ("Put the change in x over the change in y") and `rate-ignores-x-step` ("Used
  the change in y without dividing by the change in x") on `Simplify (y2 − y1)/(x2 − x1)` lines, skipped when the
  changes coincide (equal sizes, ±1, 0, the slope itself); home skill `linf-slope-points`, four warm-ups each. Cases
  SL1–SL12. Renamed: `pool-func-avg-rate-7`, `-8`, `pool-linf-slope-points-9` (arithmetic → slope-flipped; the first two
  are true flips that the "rate that is a fraction" template labels arithmetic: a one-line template follow-up).
- **Item 4, identities:** the second linear-equations mission is `Solve 5(x − 2) + 3x = 2(2x − 7) + 16` (x = 3);
  `variable-canceled-to-zero` ("Wrote x = 0 when the x terms canceled", home skill `lin-special-cases`, hints that never
  say "all real numbers", four warm-up identities); the invariant in `test/game.js` and `test/content.js`: no mission,
  bank or pool equation is an identity or has no solution unless labeled special (22 of 377 are, every one labeled).
  Cases VZ1–VZ12 and GVZ1–GVZ6. Renamed: `pool-lin-special-cases-4`, `-5` (move-term-sign → variable-canceled-to-zero).
- **Item 5, the level-3 example:** `preferSkill()` in `src/examples.js` (called from `exampleFor()` in `src/app.js`)
  prefers the problem's own skill when the slip's home skill is under it, so Dulce sees `Solve 4x + 5 − x = 17` worked
  in three steps, not `Solve 3x = 21`; 540 of the bank's samples change which skill's example they get.
- **Item 6, the tree:** "Came up this visit" on a node's details panel (mistake labels with counts and how many were
  fixed alone; `tree.cameUp`, memory only, ids and counts) and the "On your tree" strip on the Practice tab after a
  finishing Check ("Combine like terms first: 2 of 3 solved on your own." / "…: solved with help. Help is fine; this one
  just doesn’t count toward done." / "…: done!") with "Open it on your tree" (switches tabs, selects, scrolls and focuses
  the node); `role=status` outside the live feedback box; keyboard, Spanish, 390 px, forced colors. Three catalog labels
  that said "wrong" were reworded because students now see labels.
- **Item 7, docs:** README, CLAUDE.md and `.github/copilot-instructions.md` carry today's counts and point to
  `test/REPORT.md` and the tests' output for the live ones.
- **Counts, before → after:** engine cases 545 → 603 (mistake type 202 → 254, leak guard 116 → 122); catalog 42 → 46;
  warm-ups 168 → 185 over 46 types; wording 10,380 → 10,503 checks; worked examples 34,061 → 34,075; browser 701 → 739.
  Pool: 828 problems unchanged in text; five `named` fields moved (`pool-lin-combine-first-5`, `pool-lin-special-
  cases-4`, `-5`, `pool-func-avg-rate-7`, `-8`); part 1's pool byte-identical except those names. Engine cases end at
  611 after the review fixes.
- **Review fixes (found by a skeptic workflow over the branch, fixed before the PR):** the three new variants match the
  written line only, never a line that merely shares its solution (the continued work after Dulce's slip keeps the
  names it had; `3x = 6` for `3x − 3(0) = 3` and a bare "no solution" claim stay "other"); `variable-canceled-to-zero`
  needs the written line `x = 0` (a slip on an identity that merely solves to 0 keeps its own name); the slope flip is
  never claimed for a fraction written with the change in y still on top (`6/9` for `(17 − 11)/(9 − 5)` is arithmetic
  again; `pool-linf-slope-points-9` and `pool-linf-graph-intercepts-4` keep their names, so five pool names change
  against `main`, not seven), and a change in x of 1 no longer hides an unambiguous flip (`1/8`); the strip never says
  "done!" for a helped solve, comes back after Clear, and "fixed alone" counts the same help kinds as the done rule; a
  sample's planted slip is not listed as "came up"; the warm-up's word answers show in the page's language ("todos los
  números reales"); the three Spanish labels that said "equivocada" are reworded and `test/wording.js` now scans labels
  in both languages; the `variable-canceled-to-zero` nudge no longer hard-codes x. Left as notes: `inverse-inside-side`
  under `lin-two-step` in `commonMistakes` is harmless noise; the identity invariant treats a stored "no real
  solution" answer as the label (three no-real-root pool quadratics) and does not scan the warm-ups (three pre-existing
  special cases under `extra-solution`).
- **How it was built:** six draft agents in parallel worktrees (one per item) with a structured report each, applied in
  order with `git apply --3way` (insert-insert conflicts at the catalog's tail, the `tagToMistake` map, the `mt-`
  lines, the Spanish mistakes table and the warm-ups file, all resolved by keeping both sides and the comma; `'other'`
  stays the last catalog entry because `mistakeById` falls back to it), `npm run check` after each, then a skeptic
  workflow over the whole branch; its findings and the fixes are in the PR.

**Part 2 followed on branch `step-b-tree-practice` (the next section).**

## Algebra 1 plan, Part 2: the tree as the spine (October 31, 2026; branch `step-b-tree-practice`)

The five Part 2 items of the owner's October 29 brief, one commit each (item 3 in two commits, the check-up credit
first and the mastery rule second), `npm run check` green after each (browser checks 764, 799, 808, 827, 849, then 873).
Nothing new is stored or sent; no new skill; the save code is unchanged; no later-day check in the app.

- **Item 1, the teacher hand-off card by tree node:** a pure `handoff(cat, state, extra, {today, config})` in
  `src/progress.js` beside `tutor()` (one row per node touched this visit: solved alone, with help, the mistakes that
  came up and how many were fixed alone, the deepest hint rung, full solutions, flags and one suggested teacher move;
  `recheck`, the skills done today) with every threshold, the flag order and the move table in the `handoff` section of
  `src/tree-config.js` (same mistake 3 times, a warm-up that did not clear it, 3 hint rungs under 5 s apart, a
  foundation-skill slip on a later node, stuck). The page: "Show your teacher" in the session summary once a problem is
  finished (since the November 2026 review: once the student has checked her own work, finished or not) (an English region with Close; focus to the heading and back), the same card always at the end of the Tutor
  view, "⚑" markers and "Flags" / "Try" rows on the nodes in the tutor view, one kind student message when a node
  carries the same-mistake flag. `clicked.laterDay` now says the later-day check is the teacher's, on paper, from the
  card's recheck list. Rapid hints are counted from in-memory intervals only; the card holds ids, counts and codes.
- **Item 2, "Which move comes first?":** `src/which.js` (pure, ES5) and `data/which-move.json` (S1–S10 from the research
  note, each with its bins, solution and one example first line per legal bin, which `test/which.js` checks and
  `build.js` strips from the page). Its own topic on the Practice tab, before "Like terms practice" (an older browser
  check wants the path tab last): locked until one solve of `lin-combine-first` and one of `lin-vars-both-sides` this
  visit (clean or with help) or both done, with the rule and two tree links while locked; then the ten fieldsets with
  three radio buttons each (keyboard, ✓/○ with words), any legal pick accepted and the recommended one marked, the
  two-option reason, "Ready: n of 10", and mixed practice: 2 to 4 non-word bank equations across the three skills from
  the visit's seed, a move picker over the sheet before line 1 (never help), "Next problem", a closing line. The node
  panels of the three skills carry the box ("Try it", or the rule while locked); the tutor view gets the counts. The
  solved event of a mixed problem carries `mixed: true` and `firstMove` for item 3. Both-sides legality follows the
  research table strictly (S8 is distribute only), so on a bank problem like `4(x − 3) = x + 12` subtracting x is
  told "not a first move here" and the sheet still opens: worth an owner look.
- **Item 3, first half, the check-up's credit (decision 6):** `src/diagnostic.js` credits a right answer to the skill
  and its direct askable prerequisites only, then serves one easy probe in that branch (a foundations skill first); a
  right probe credits the rest under the root, a miss marks the probe and what is over it (never a known skill) not
  yet and leaves the deep skills to be asked. `diagnostic.credit: { levels: 1, confirm: true, probeUnit: 'foundations' }`
  (`confirm: false` brings the old whole-closure rule back; the test proves both). On the same 600 simulated students:
  no false credit before and after; questions with no cap 32.5 → 35.2 (most 45 → 50); decided right with the cap of 17:
  85.5% → 82.6% (2.7 probe questions per visit); on students with gaps under skills they know, false credit per student
  with the cap 1.52 → 1.01 (10% gaps) and 2.96 → 1.67 (20% gaps). The full table is in the PR. The owner may want
  `maxQuestions` 19 to buy the coverage back (a config change only).
- **Item 3, second half, mastery within a visit (4a):** `progress.done.varied: { need: 1 }` (a clean solve from the
  mixed set, or whose first move differs from the problem solved just before: `StepCheckWhich.moveTaken(problem,
  line1)` over the written terms, with 'other' for a change that is none of the three bins so expression skills can
  be done too) and `progress.done.spaced: { need: 1, others: 2 }` (a clean solve after two or more problems of other
  skills since the last try of the skill; a new `attempt` event on a problem's first check keeps the order). The node
  panel: "{n} of {need} on your own · {m} mixed · {k} later in this visit" with a note for the missing condition. The
  wheel-spinning guard `progress.stuck: { attempts: 8, fullSolutions: 2 }`: never a status or a lockout; the path, the
  quest and "next on your path" skip a stuck skill (`GM.path`'s `isStuck`), the node panel says "Let's try a smaller
  step first" with `suggest()`'s prerequisite and one sibling (both marked "Try this" on the tree), the coach box
  offers "Try a smaller step first" (the warm-up) before "I'd like a hint" and shows the balance at once, the teacher
  card flags it; a clean solve clears it. Done never goes back; the refresh, the check-up and the save code are
  unchanged. Worth knowing: a student who practices one skill from a cold start with the same first move every time
  needs the mixed set or one problem of another kind in between; the node note says so.
- **Item 4, the same-pan / both-pans balance:** the `contrast` scene in `src/visuals.js` (two still frames: before, and
  after one move; same pan keeps the beam level with the like terms in one ring and no total, both pans level with the
  same chip gone from each, one pan only tips with the pan that lost a term up, decided from the written terms alone;
  positive quantities and a positive solution only, else a refusal). In the coach box for `inverse-inside-side`
  (`visuals.byMistake`, by itself `contrast.autoShowPerVisit` = 2 times, then "Show me the balance"), under the node
  panels of `lin-combine-first` and `lin-vars-both-sides` for the config examples, and at "What's next?" level 3 for
  combine-like-terms and undo-add-sub on plain equations with the plain balance as the fallback. Leak tests in
  English and Spanish over every word, label and DOM text; reduced motion, forced colors, 390 px.
- **Item 5, rewards:** `game.xp.solvedAlone: 10`, `solvedWithHelp: 4` (never zero, nothing ever taken away), the line
  under "You solved it" says which ("Solved on your own: +10 XP." / "Solved with help: +4 XP. Help is never taken
  away."), the bar under the tree says both amounts; the rocket's upgrades count a helped solve at
  `rocket.upgrades.helpedWeight` 0.5 through `meta.helped`, a per-visit count the save code does not carry (a loaded
  code's solves count fully). The streak is unchanged.
- **Review fixes (nine skeptics, three fix commits):** the mastery rule could not be met for 33 skills (no readable first move): every problem now has a first move (the student's, else the "What's next?" plan's), and a walk over the real bank finishes all 92 skills; arithmetic is never read as "distribute"; a retry after other skills counts as spaced; the guard counts since the last solve alone; "same thing to both sides" is legal whenever the engine accepts it (S8 too); the recheck list never takes skills from a save code; the balance's one-pan frame refuses a pan that got heavier; smaller fixes to the card, the move picker, the unlock rule and the docs.
- **Counts, before → after (main 98127d8 → the branch):** engine cases 611 (unchanged); progress checks 3,913 → 5,490;
  check-up 284,244 → 215,665 (fewer per-answer spread checks under the one-level rule; 82.6% right with the cap);
  game 807 → 833; which 0 → 747; visual hints 141,757 → 156,916; wording 10,869 → 11,301 over 3,767 strings; Spanish
  1,872 → 1,942 translated; browser 739 → 901. Pool and bank unchanged.
- **How it was built:** five draft agents in parallel worktrees (items 1, 2, 3b, 4, 5) with a structured report each,
  applied in order with `git apply --3way` (insert-insert conflicts at the four new `src/app.js` sections before
  "// ---- the tabs", the ends of the EN and ES string tables, the CSS tail and the browser test's tail, resolved by
  keeping both sides and the closing brace or comma), `npm run check` on each commit in its own worktree, then the
  mastery half of item 3 drafted on the integrated branch (its contracts: `mixed` / `firstMove` on the solved event
  from item 2, `state.skills[id].stuck` read by item 1's `handoff()`), then a skeptic workflow over the whole branch.

**Still to do after Part 2:** content for the 49 "coming soon" skills (the engine extensions in
`docs/content-report.md`), a screen-reader check (VoiceOver, NVDA) of the new controls (the teacher card, the sort,
the move picker, the balance frames, the stuck links), and the earlier Part B items not in the October 29 brief
(re-flagged lines shown quietly, "What's next?" level 1 marking the part on expressions, a worked step in the warm-up's
"Show me how").

## Algebra 1 plan, Part 3: the engine reads more, the tree opens 18 skills (November 2, 2026; branch `step-c-tree-read`, PR #40, sits on #39)

Seven engine extensions from `docs/content-report.md`, one commit each with its content (items 6 to 12), then a
skeptic pass and review fixes. Every new problem kind is read by the math engine; nothing is graded by the AI.
Nothing new is stored or sent; no new skill node; the save code is unchanged (version 1's skill list is frozen).

- **Item 6, equations with more than one letter (extension 1, kind `literal`):** "Solve 3x + y = 12 for x", "Rewrite
  A = lw for w", letter coefficients, two-letter inequalities as a story's hidden target.
- **Item 7, expressions from words (extension 2, kind `words`):** a small grammar over fixed phrases ("five more than
  twice a number"); a reversed "less than" is `less-than-order`.
- **Item 8, one-word classifications (extension 7, kind `classify`):** rational or irrational, function or not,
  linear / exponential / neither, the best center or spread; the word is judged from the numbers, then the "Why?" box
  asks for the reason (radio buttons, both languages, never naming the answer). Only the right reason sends the solve
  to the tree; a reason that does not fit, then the right one picked alone, is not help (like a flagged line fixed
  alone), so the solve still counts as alone. Worked examples for a one-word answer
  are a balanced set chosen without the student's answer (see the owner decisions below).
- **Item 9, rounding (extension 8):** "round to the nearest …" (and the Spanish forms) accepts an answer within half
  of that place and reads ≈; `rounding-precision` names rounding too early or to the wrong place.
- **Item 10, vertex form (extension 10, kinds `vertex-form` and `vertex-point`):** "Find the vertex of …" and "Rewrite
  in vertex form"; new mistakes `vertex-sign` and `complete-square-half`.
- **Item 11, exponential answers (extension 11, kind `expwrite`):** "Write an exponential function through …", explicit
  and recursive geometric formulas; any correct form is accepted (judged by its values at the given points).
- **Item 12, function notation (extension 12, kind `func`):** f(x) = … with evaluate, solve, write (shifts and
  stretches), find-k and compare; a shift the wrong way is `shift-direction`.

**The 18 skills opened** (catalog diff against Part 2's head, 10f62d4; none lost): `found-classify-rational`,
`found-write-expression`, `num-accuracy`, `num-classify-sum-product`, `lin-formula-rearrange`, `lin-literal-coef`,
`sys-create-ineq`, `func-is-function`, `func-transform-vertical`, `func-transform-horizontal`, `func-transform-stretch`,
`exp-linear-or-exp-table`, `exp-linear-or-exp-context`, `exp-write-points`, `seq-geom-write`, `quad-vertex-form-read`,
`quad-vertex-form-convert`, `stat-shape-center`. Each has at least 9 pool problems (3 per level, 3 stories), 8 check-up
items and 3 worked examples, every one verified by the engine.

**Counts now** (printed by the tests): 110 skills can be finished, 31 coming soon, 5 open at the start; 1063 practice
problems (64 hand-written, 999 generated), 880 check-up items. The check-up asks about 104 skills on the page (90 from
the bank alone) and decides 80.9% of them right with its 17 questions on the simulated students (83% over Part 2's 79).

**Still coming soon (31), and why** (the engine extension each waits for, `docs/content-report.md`):
- a graph or a plot is the answer (extension 6, 16 skills): `found-plot-points`, `sys-graph-solve`, `sys-ineq-graph`,
  `sys-ineq-system-graph`, `sys-intersect-solve`, `func-domain-range`, `func-intercepts-sign`, `func-increase-decrease`,
  `func-graph-story`, `func-compare`, `func-graph-abs-sqrt`, `func-piecewise-graph`, `linf-slope-graph`,
  `linf-graph-slope-intercept` (two-letter equations read since extension 1, but its answer is the graph), `exp-graph`,
  `quad-graph-features`;
- a sentence in context is the answer (extension 9, 8 skills): `expr-interpret-context`, `func-interpret-notation`,
  `func-domain-context`, `linf-interpret`, `quad-interpret-context`, `stat-compare-distributions`,
  `stat-interpret-slope-intercept`, `stat-correlation-causation`; and `exp-compare-growth` (a graph or words: 6 and 9);
- the data comes as a list or a plot (extension 13, 6 skills): `stat-dot-plot-histogram`, `stat-five-number-iqr`,
  `stat-box-plot`, `stat-std-dev` (rounding reads since extension 8), `stat-scatter-association` and
  `stat-correlation-r` (one-word answers read since extension 7).
Part 4 (`step-d-tree-inputs`, PR #41) brings extensions 13, 9 and 6: all 31 opened (below).

**Owner decisions to confirm:**
- `num-accuracy` gains one prerequisite, `found-integer-mult-div` (it had none), so the check-up can decide it and it
  sits on the tree above a foundation instead of as a root. This is the only change to the skill map besides
  `engineSupport`, mistakes and notes.
- `func-is-function` has no prerequisite that can be finished (its only one, `found-plot-points`, is still coming soon),
  so it is open at the start beside the four foundations roots (5 open instead of 4) and heads "next on your path".
  Once Part 4 opens `found-plot-points`, it locks behind that skill like any other.
- Worked examples for a one-word answer are shown only as a balanced set (one ending on each answer word, chosen
  without the student's answer; a set that can't be balanced shows none), since an example ending only on the other
  word gives a two-word answer away by elimination. CLAUDE.md rule 2 says so.
- The check-up's bars: item 8 had lowered them to 75% and 45%, with a reason that was not true (the plan had 5 bottoms,
  skills with nothing under them, against 17 questions; the questions run out because the walk asks the skills that
  split the most first, and a bottom splits least). They are back at 80% (share decided right with the cap of 17) and 50% (a student
  who knows everything) on the page's plan, the one students get; the bank-only plan keeps a floor of 75% and 45%. The
  cap stays 17 questions, about 10 minutes. On Part 4's staging content (ec12f49, more askable skills) the same code
  decides 79.8% right, so Part 4 has to raise it (or the owner moves the bar or the cap).

**Review fixes** (the skeptic pass over items 6 to 12):
- A two-choice classify question is never a check-up or unlock-check question: a coin-flip "median" marked up to 7
  skills done. The engine's kind decides (`guessKinds: ['classify']` in the `diagnostic` section of
  `src/tree-config.js`; a multiple-choice kind added later joins the list). The 6 classify skills are learned and
  finished by practice, where the "Why?" reason counts too; one of them one level under a skill answered right is
  credited like a direct prerequisite, never walked through. A locked skill whose every question is a guess offers no
  unlock check (5 of the 105 locked at the start). Tested by `test/diagnostic.js`, `test/unlock.js` and `test/e2e.js`.
  `test/savecode.js` now measures a typical code after a check-up over 2,000 simulated check-ups (200 before, which
  moved by two characters with the plan's size): 41 characters (40 before the fix), under its limit of 42.
- The docs' counts (CLAUDE.md, README, the Copilot instructions) and the proposed-extensions list in
  `docs/content-report.md` (extensions 1, 2, 7, 8, 10, 11 and 12 marked done with what each opened).
- Not done here: the engine `VERSION` is still 0.13.0 after seven extensions (bump it once when the review fixes are
  merged, with the README's results header). The branch forked from 5f296bc; Part 2's head (10f62d4) is merged in, so
  the PR sits on #39 with Part 3's changes only.

## Algebra 1 plan, Part 4: data lists, meaning questions and the grid open the last 31 skills (November 4, 2026; branch `step-d-tree-inputs`, PR #41, sits on #40 and #39)

Three engine extensions from `docs/content-report.md`, one commit each with its content (items 13, 14, 15a and 15b),
then a skeptic pass and five review-fix commits. Every new kind is read by the math engine; nothing is graded by the
AI. Nothing new is stored or sent; no new skill node; the save code is unchanged. The first build of this part was
lost to a container restart before it was pushed; it was rebuilt from the Part 3 head, and every commit is now pushed
as soon as it passes.

- **Item 13, data lists (extension 13, kind `data`):** a list or (x, y) pairs; mean, median, mode, range, quartiles
  (TI-84 rule: the median left out of both halves), IQR, the five-number summary, sample or population standard
  deviation, r, and the association's direction and strength. The page draws the plot the problem names: a dot plot or
  scatter plot at once (never a fit line or r), a box plot or histogram only once the work checks out (a dot plot
  stands in until then). Nine new mistakes (`median-unsorted`, `mean-median-mixup`, `quartile-include-median`,
  `iqr-vs-range`, `population-sd`, `association-sign`, `r-sign-strength`, `freq-vs-value`, `histogram-bin-edge`).
- **Item 14, written explanations (extension 9, kind `interpret`):** a meaning question with 3 or 4 written choices in
  English and Spanish; the problem text carries its key in markup the page never shows. After the right pick the
  student writes what it means in their own words: kept on the page only, never graded, never sent to the AI coach.
  A wrong pick gets a nudge from the option's mistake tag, checked by the leak guard.
- **Item 15a, the grid's engine (extension 6, kind `graph`):** plot points, graph a line, a number line, an
  inequality or a system of inequalities, find where graphs cross, sketch a curve by its key points (vertex, zeros,
  y-intercept, a piecewise graph's ends), read a graph (domain, range, intercepts, where it goes up or down), compare
  two functions, choose a graph, describe or plot a move. Seven new mistakes (`coordinates-swapped`,
  `boundary-dashed-solid`, `shaded-wrong-side`, `interval-uses-y`, `compare-wrong-feature`, and `intercept-axis-swap`
  and `input-output-swap`, which the meaning questions share).
- **Item 15b, the grid on the page:** a grid or number line under the sheet for graph problems. Arrow keys move
  (Shift for half a square, Page Up and Down for five), Enter or Space places a point, Escape goes back; toggles for
  open or closed dots, dashed or solid lines and the side to shade; "Write this line" puts the student's own line on
  the sheet, checked by the engine like a typed one (not help). Read, compare and choose problems show the graph the
  problem gives.

**The 31 skills opened** (catalog diff against Part 3's head, 9933605; none lost): data lists (6)
`stat-dot-plot-histogram`, `stat-five-number-iqr`, `stat-box-plot`, `stat-std-dev`, `stat-scatter-association`,
`stat-correlation-r`; meaning questions (9) `expr-interpret-context`, `func-interpret-notation`, `func-domain-context`,
`linf-interpret`, `quad-interpret-context`, `stat-compare-distributions`, `stat-interpret-slope-intercept`,
`stat-correlation-causation`, `exp-compare-growth`; the grid (16) `found-plot-points`, `sys-graph-solve`,
`sys-ineq-graph`, `sys-ineq-system-graph`, `sys-intersect-solve`, `func-domain-range`, `func-intercepts-sign`,
`func-increase-decrease`, `func-graph-story`, `func-compare`, `func-graph-abs-sqrt`, `func-piecewise-graph`,
`linf-slope-graph`, `linf-graph-slope-intercept`, `exp-graph`, `quad-graph-features`. Each has at least 9 pool
problems (3 per level, 3 stories), 8 check-up items and 3 worked examples, every one verified by the engine.

**Counts now** (printed by the tests): all 141 skills can be finished, none coming soon, 4 open at the start; 1342
practice problems (64 hand-written, 1278 generated), 1128 check-up items, 423 worked examples. The check-up asks about
125 skills on the page (111 from the bank alone) and decides 81.3% of them right with its 17 questions.

**Nothing is left coming soon.** What remains is listed under "Not done here" below.

**Owner decisions to confirm:**
- The check-up's know-everything bar on the page plan is 40% (it was 50%); the cap stays 17 questions at 35 seconds,
  about 10 minutes, and the share decided right stays at 80% (81.3% now). With every skill open, 36 of the 125 skills
  asked have nothing over them and each needs its own question, so half known would take about 28 questions (16
  minutes). One number in `test/diagnostic.js` if you'd rather raise the cap instead.
- The start of the tree: 4 skills open (`found-gcf`, `found-integer-add-sub`, `found-plot-points`, `found-term-meaning`).
  `func-is-function`, `found-inequality-graph`, `stat-dot-plot-histogram` and `stat-scatter-association` lock behind
  `found-plot-points`, and `stat-correlation-causation` behind `stat-scatter-association`.
- Guessable questions: an association asked alone, a meaning question and a graph pick (a letter, or f or g) join the
  classify kind in `guessKinds`. The check-up and the unlock check never ask them, and in practice such a solve counts
  toward done only when the first check of that problem this visit was right (a later right answer is kind but counts
  toward nothing, and is never help). Meaning-question skills need 2 first-try-right solves with the student's own
  words (`progress.interpret`). `stat-scatter-association`, whose items all ask the association alone, has no unlock
  check (16 of the 137 locked skills have none).
- Data: "standard deviation" with no "sample" or "population" accepts either (`data.sdUnspecified: 'either'`); with no
  rounding phrase a standard deviation or r is accepted as a decimal correct to its places with at least 2 places;
  strength from r: at least 0.8 strong, 0.5 moderate, 0.2 weak. In a histogram, intervals that share an edge count a
  value on the edge in the upper one (the last one closed), the same rule the drawn histogram uses. Word problems that
  ask for a missing value, a new value or "each value doubled" are refused, not guessed at.
  `stat-mean-median` is now checkable as a data list, but its practice is still the mean stories.
- Graphs: two points finish "Graph y = …" (copying the equation does not); an interval where a graph goes up or down
  may include its ends or not (`graph.monotoneEnds: 'either'`); an exponential's asymptote is checked when written,
  not required; the key points each curve needs are `graph.curve` in `src/steps-config.js`; "Solve the system by
  graphing" is still read as a system of equations (algebra steps accepted).
- The grid's window and square size come only from what the problem states (given points, the table, a domain's
  ends, the y-intercept of "y = mx + b", how far the given graph reaches), never from a crossing, a vertex, a zero or a
  landing point; every grid takes half squares, so a half in the answer changes nothing the student sees or hears.
- The engine now reads the plain-data config `src/steps-config.js` through a lazy getter (CLAUDE.md said it depends
  only on math.js). `dist/teacher.html` and `dist/pictures-dev.html` don't load it; neither checks problems.

**Review fixes** (the skeptic pass over items 13 to 15b, six lenses, 34 findings; all fixed but the notes below):
1. Data lists: a true calculation ending at the wrong statistic is flagged with its slip; rounding is half-up and an
   unrounded value is fine but not finished; the histogram edge rule above; misread word problems refused; "Q1" and
   "Q3" in a problem read; the leak guard catches the direction said in other words; common labeled lines read.
2. Meaning questions: options that differ only by a minus sign are told apart; the first-pick rule survives leaving
   the problem and coming back; the guessable-solve rule above; the correlation-as-cause hint no longer names the key;
   a lone key letter in an AI hint is a leak; more single picks read ("I think a", "B, not C"); a worked example is
   never a bank question with its choices shuffled; the coach-prompt check is no longer vacuous.
3. The graph engine: the algebra toward a crossing, a vertex or the zeros is checked, not flagged; compare mode takes a
   line about the other function as a fact, not the pick; graph problems that ask to round use the rounding rule; the
   engine's own full answer always finishes (exact irrational zeros, the piecewise joint); "Graph the equation …",
   "Plot (2, 3).", systems joined by "and" read; the leak guard catches the vertex and zeros as "x = a".
4. The grid's window and squares never give the answer away (above); a test removes the answer's values from every
   grid problem and checks the grid is the same.
5. Spanish answers for data and graph warm-ups and level-5 solutions (`StepCheck.dataPhrase`, `graphPhrase`); one
   x-intercept is "el intercepto"; the coming-soon tests run on a trimmed catalog now that none is coming soon.

**Not done here:**
- The engine `VERSION` is still 0.13.0 after ten more extensions (bump it once Parts 3 and 4 are merged, with the
  README's results header).
- The data and graph readers refuse some phrasings rather than guess (a missing value, "mean absolute deviation", a
  compound number line); those problems get a kind "I can't read this" message.

## Skill tree explorer: an audit mockup of a redesigned tree (November 4, 2026; branch `step-e-tree-explorer`, PR #42)

A clickable mockup of a redesigned skill tree, `dist/tree-explorer.html`, made from the real skill map with
everything open, so the owner and teachers can audit the skills, the branches, the links, the standards and which
practice problems land where. It changes nothing in the student app (the tree tab, `src/app.js`, `src/tree.js` and the
rules in `src/progress.js` are untouched), adds no skill node, no dependency and no math.js, and stores or sends
nothing. It is noindex and linked from no page; the owner publishes it for the teachers.

- **Files:** `src/tree-explorer.js` (the model as plain data, plus `mount()`, the only DOM code),
  `src/tree-explorer-config.js` (tiers, the road threshold, map sizes, region color tokens and icons, the example
  progress, filters, state words), `src/tree-explorer.html` and `src/tree-explorer.css` (the app's tokens and fonts from
  `src/style.css` / `src/shell.html`, a light and a dark value for each region color), `scripts/tree-explorer-data.js`
  (the one inline data blob, built from the real files by `build.js`), `data/nys-algebra1-standards.json` (the 51 NYS
  Next Generation Algebra I standards, 2017, updated June 2019, with the scope notes and the A.REI.4b methods),
  `scripts/tree-audit.js` → `docs/tree-audit.md` (checked up to date by `scripts/check-skills.js`), `test/tree-explorer.js`
  (in `npm test`) and new checks in `test/e2e.js`.
- **World map:** 11 region cards, Ground work a wide base, the branches in three tiers above it (Numbers, Expressions,
  Equations, Functions; Systems, Lines and graphs, Growth and decay, Patterns; Quadratics and Data and statistics on top),
  each with its color, a code-drawn icon, its skill count, practice now vs. coming soon, problems and boss mission.
  Roads come from the cross-branch link counts: 7 main roads (3 or more links) plus the strongest road of Numbers
  (Quadratics, 2; a tie with Data and statistics goes to the branch order), Patterns (Functions, 2) and Data and
  statistics (Numbers, 2; a tie with Lines and graphs). A road that skips a tier keeps a lane in it, so no two roads
  cross and none runs under a card (`test/tree-explorer.js` checks the geometry). On a phone the map is a list by tier.
- **Branch view:** one branch as a climb (row = depth among same-branch prerequisites, then `order`), lines only inside
  the branch, chips for what a skill needs from other branches ("Needs: … · Ground work", tap to jump there), the boss
  at the top, previous / next region, arrow keys between skills.
- **Selecting a skill:** lights everything it needs (all the way down, across branches: chips and map regions too) and
  everything it opens; the side drawer (a bottom sheet on a phone) has the description, branch, standards, engine
  support, needs and opens, common mistakes with catalog labels, the content counts, the content report's notes, the
  map review note, flags and a note field; "Set as goal" numbers the route from the bottom of the map up.
- **Problems:** all 1342 bank and pool problems, searchable, by branch, "Audit flags only"; picking one lights its
  skills and the route under them and says "This problem practices: … (main), … (also)"; "Solve it (demo)" plays the
  "What you just practiced" preview (a mini-map of the branch with the skill lit, one line, "Open it on your tree").
- **Modes and filters:** audit mode by default (everything open); "See it as a student" with two labeled examples (a
  new student; a student midway: 18 of 21 Ground work skills done, `lin-combine-first` in progress at 2 of 3 on your own
  after an `inverse-inside-side` stumble), computed with the real `src/progress.js` rules and `src/game.js` `path()` for
  the recommended next; search; filters "Coming soon only", "Practice now", "No problems yet", "Has an audit flag".
- **Standards and notes:** every standard with its skills and whether any can be practiced now (tap to light them), the
  scope notes beside the skills they affect, the A.REI.4b methods table; a note on every skill and standard, kept in
  memory, "Copy all notes" as plain text (with a selectable fallback). One hash link per view (#map, #branch-quadratics,
  #skill-lin-combine-first, #problem-lin-4, #standard-A.REI.4b).

**Audit findings on this branch** (all recomputed by the model; `docs/tree-audit.md` has the details):
- 253 prerequisite links (the brief said 252), 111 between branches (the brief said 110).
- Every one of the 51 Algebra I standards is tagged, and since Part 4 every one has a skill students can practice now
  (on main before Part 3, 16 had none; after Part 3, 11). Coming soon: 0 in every branch.
- `quad-factor-a-not-1` carries the Algebra II code `AII-A.SSE.3a`; it is enrichment ("not on the Algebra I Regents"),
  as is `lin-ineq-compound`.
- Problem flags: 4. `pool-exp-evaluate-1`, `-5`, `-6` and `-7` plant `add-vs-multiply`, which `exp-evaluate` and the
  skills under it don't list (the engine names those samples `arithmetic`). No problem has a skill outside its main
  branch and the branches that branch builds on; every skill is the main skill of at least one problem. 109 notes: a
  planted mistake listed only by a skill under the problem's skills, which the convention allows.
- Things that look odd: Functions and Lines and graphs need each other (2 links one way, 3 the other); three skills need
  a skill from a region placed higher on the map (`sys-linquad-solve` → `quad-factor-rearrange`, `func-avg-rate` →
  `linf-slope-points`, `func-piecewise-graph` → `linf-graph-slope-intercept`); `stat-mean-median` needs
  `found-inequality-graph`, which looks like a stray prerequisite; Systems has no direct link into Ground work; the
  A.REI.4b "graphing" method's `quad-graph-features` is tagged F.IF.7a only.

**Proposed next step (not built here):** the same design replaces the student tree tab: the world map, the branch view,
chips instead of cross-branch lines, the side drawer, "Set as goal", coming soon hidden by default, bosses at the top of
their branches and the rocket traveling the map; after every solved problem the Practice tab shows the "What you just
practiced" mini-map, building on Part 1's "On your tree" strip. The save code and the progress rules don't change.

## Algebra 1 plan, Part A: the explorer becomes the student tree tab (November 5, 2026; branch `step-f-tree-tab`, PR #43; Part B stacks on it)

The "proposed next step" of the explorer handoff, built. The student page's "Skill tree" tab is now the explorer's design,
drawn by the same code (`src/tree-explorer.js`, `src/tree-explorer-config.js`, `src/tree-explorer.css`) in a new student
mode. Audit mode and `dist/tree-explorer.html` are unchanged (its 44 browser checks still pass). No skill node, link, done
rule or save code changed (save code v1 loads as before), no dependency, no math.js change, nothing new stored or sent.

- **What a student sees on the tree tab:** the check-up first, the legend, then the world map: 11 region cards with each
  region's "n of m done" ring, the rocket's "You are here" badge on the region of the skill being worked on (else next on
  the path, `src/game.js` `path()`), each branch's mission ("Mission: Locked / Ready for launch! / Launched") and
  "Today's quest" on the regions of the quest's skills. Roads join the regions as in the explorer, without the audit link
  counts. A region opens its climb: skills in rows from the bottom up with their state in words and an icon (Open, Working
  on it, Done, Ready for a refresh, Locked; "n of 3 on your own" with dots while working), "★ Next on your path", "Bonus"
  for the two enrichment skills, the quest tag, chips for what a skill needs from another region ("Needs: … · Ground work",
  tap to go there), the mission at the top with "Try the launch" when it is ready, and Before / Next region buttons. A tap
  opens the side drawer (a bottom sheet below 1000 px) with the page's own skill panel (status, "Practice this skill", the
  unlock check, needs and opens with "go to" buttons, came up this visit, which move comes first, the balance picture,
  the tutor view, the map review) and then "Set as goal" with the route listed and numbered on the climbs; what it needs
  and opens is lit. "Find a skill" searches names in either language (since step Q11: also descriptions, regions and other words for a topic, word by word). Coming soon stays hidden behind "Show coming soon"
  (none on the real map today). On a phone the map is a list from Ground work ("Start here") up. Below the tree: the
  rocket bar, the quest and the missions lists, the save code and the toolbox, then the tutor view and map review switches.
- **Hash links:** `#map`, `#branch-<region>`, `#skill-<id>` (the explorer's own format). A tap or a link draws at once and
  the address follows with `history.pushState`, so Back steps through the tree's views. A link (typed, shared, or Back) opens
  the tree tab, which only hides Practice, so work is never lost; a page opened with a tree link opens the tab after Practice
  is set up. Switching tabs adds a history entry too (review fixes): opening the tree from Practice pushes the tree's view,
  going back to Practice pushes an entry with no tree link, and Back or Forward to an entry with no tree link shows Practice
  (a broken tree link like `#branch-nowhere` is left alone).
- **"What you just practiced"** (Practice tab, `#tree-strip`, replaces Part 1's "On your tree" strip and keeps its
  `strip-` words and its rules): after every finished problem, a mini-map of the main skill's region with the skill lit
  and starred (`miniMap()`, a picture whose label is "Map of {branch}. {skill} is lit."), the region's name, the strip's
  line, and "Open it on your tree", which opens the tree tab at that skill with its panel focused. While it shows, the green
  box under "You solved it" leaves out its own progress line and "See it on the tree" (review fixes).
- **For Part B (the picker hook, no picker UI):** `StepCheckTreeExplorer.mounted` (and the page's `tree.x`) has
  `pick({ onPick(id), used: [ids], usedText, picked: [ids] })`: taps call `onPick` instead of opening the drawer, a skill in
  `used` carries a chip with `usedText`, picked skills are `aria-pressed`; `pick(null)` ends it. `show('#map' | '#branch-…')`
  opens it on the world map or a region. The words for the picker are Part B's to add.
- **How the page builds it (size):** no second copy of the map or the problems is inlined. `pageData()` makes the model's
  blob in the browser from `window.StepCheckSkillMap`, `StepCheckSkillMapEs`, `StepCheckData` (problem ids and skills only)
  and the branch names in `src/strings.js`; the model is built once per language (`treeModel()` in `src/app.js`) and shared
  with the mini-map. The page grew from about 3,309 KB to about 3,452 KB (the explorer's code and styles; `src/tree.js` left).
- **Files:** `src/tree-explorer.js` (student mode in `mount`, `pageData`, `realStates`, `studentRegion`, `parseHash` with
  `student`), `src/tree-explorer.css` (student styles; the explorer page's global rules scoped to `.te-page`),
  `src/app.js` (the skill-tree section: `treeModel`, `treeMount`, `treeStates`, `treeDecorate`, `treeMarkers`, `showView`,
  `treeHash`, `openTreeLink`, `selectSkill`, `focusSkill`, `renderTreeDetails(target)`, `renderStrip`/`practicedMap`,
  `msMarks`), `src/shell.html`, `src/style.css`, `src/strings.js` (the `tx-` keys; `tree-intro` and `tree-scroll` reworded),
  `src/tree-config.js` (the old canvas sizes removed), `build.js`, `test/tree-explorer.js`, `test/e2e.js`,
  `test/strings-selftest.js` (lints the `tx-` keys too).
- **`src/tree.js` and `test/tree.js`: removed.** After this change nothing on any page used the old canvas (`layout`,
  `move`, `draw`, `icon`, `plainName`); keeping it would ship dead code in the 3.4 MB page and keep a test of a drawing no
  student sees. Its checks moved to the new layout: every skill and link once, labels, keyboard, branch names in both
  languages and ES5 are in `test/tree-explorer.js` (student block) and the rewritten e2e section 4f.
- **Tests:** `npm test` all pass: `test/tree.js` 3,206 checks gone; `test/tree-explorer.js` 22,520 → 22,554; strings
  lint 396 → 446 keys (2,655 → 2,705 translated); wording 8,755 → 8,855 strings (30,335 → 30,635 checks). Browser checks
  1,068 → 1,091: section 4f rewritten for the new layout (65 tree-tab checks, 44 before), the old checks that tapped a
  canvas box now show the box's region first through its hash link (`treeShow`/`treeOpen`/`treeStatus`/`treeAllStatus` in
  `test/e2e.js`) and expect focus on the drawer's heading where they expected it on the box; the strip checks gained the
  mini-map. One explorer check reads a scroll position to within a pixel (`nodeTop >= -1`).
- **Check by hand:** the screenshots of this work (1280 and 390 px, light and dark, a new student and after a few solves,
  and "What you just practiced") are listed in the PR.
- **Review fixes** (11 commits, "Part A review fixes (n of 11)"):
  1. Back, Forward or a typed link that opens the tree tab draws the whole tab (`renderTreeRest()`: the rocket bar, the
     quest, the missions, the save code, the legend, the tutor summary, the check-up) and sets the explorer's model again
     after a language change; before, only the map was drawn and the rest kept old numbers and words.
  2. History: opening the tree from Practice pushes an entry (Back after "Open it on your tree" used to leave the page),
     leaving for Practice pushes one (it used to overwrite the region's entry), and an entry with no tree link shows Practice.
  3. A `#branch-…` link closes the skill drawer in student mode (Back to a region's entry left it open).
  4. Roving tabindex: each climb is one Tab stop (the skill last focused or picked, else the first at the bottom); the arrow
     keys move between skills, and Tab from a skill goes on to its own chips, then out. The climb's help line says so.
  5. Escape in a drawer field with words typed in it (the unlock check's answer) no longer closes the drawer.
  6. The toolbar's and the drawer's screen-reader names follow a language change.
  7. The "You solved it" box no longer repeats the card's progress line and button (the card says it once, as its status).
  8. A broken tree link on the tree tab is left alone (follow-up to 2).
  9. The student-only styles (`.te-badge--here`, `.te-boss` wrap, the pressed ring, the refresh glow) are scoped under
     `.te-student`; the explorer's phone bottom-sheet check is back to `nodeTop >= 0`.
  10. No period after "!" in a card's label ("Mission: Ready for launch!"); in Spanish today's quest is "Reto de hoy"
      (every `quest-` key, `game-quest`, `rk-next-quest`), so it no longer shares "Misión" with the missions; dead strings
      (`tree-aria`, `tree-node-aria`, `tree-node-aria-bonus`), `.tree-names` and goList's unused argument removed.
  11. `docs/privacy/privacy-review.md`: the address bar and Back history hold the tree view (a skill id) while the page is
      open, nothing about the student's work. The picker hook (`api.pick`, `StepCheckTreeExplorer.mounted`) is kept for Part B.
  Tests: browser checks 1,091 → 1,112 (21 new; the explorer page 44 → 45); strings lint 446 → 443 keys (2,705 → 2,702 translated); wording 8,855 → 8,849
  strings (30,635 → 30,617 checks).

## Algebra 1 plan, Part B: "My own problem" and naming the skills (November 5, 2026; branch `step-g-own-problem`, PR #44, stacked on Part A's PR #43)

The owner's brief for Part B, built on Part A's student tree. The logic core (`src/steps.js` `moveTaken`, `skillForMove`,
`skillsUsed`, `compareSkills`; the `named` event in `src/progress.js`; `src/game.js` `namedXp`; the `nm-` words) came first;
this part adds the page. No skill node, link, done rule or save code changed (save code v1 loads as before), no
dependency, no math.js change, no new AI channel or endpoint, nothing new stored or sent.

- **"My own problem"** (the owner's decision 1): the Practice tab's "Your own" topic is now **My own problem**, and the tree
  tab has a **My own problem** button above the world map that opens it with the box focused. Typed text goes through the
  engine's problem reader; one it can't read gets "The checker can't read that one yet. Try writing it like one of these:"
  and three forms it reads (each a button that fills the box), then the engine's own tip. Never "wrong". A **photo of the
  problem** is offered only while the AI coach can read images: it goes through the `AI` object on the existing
  `transcribe` task (a new prompt, no new endpoint), and its reading lands in the same editable box as **Is this your
  problem?** with **Yes, use this problem**. When the AI isn't sure (or the engine can't read its answer) the box asks the
  student to type it. Nothing is solved before the student presses the button (a problem read from a photo of work waits in
  the box the same way). Solving is as today (the engine, the hints, pictures, warm-ups); the class totals count it as
  "custom", five fields, as before.
- **Naming the skills** (decisions 2-4): after any finished problem (not the practice path, a meaning question, a one-word
  classification or a graph), the feedback box offers **Which skills did you use?** → **Name the skills**. The tree tab
  opens with a bar over the tree: "Step 1 of 3 · From the problem to line 1", both lines as written (nothing marked; a word
  problem shows its story, never its hidden equation), "Which skill did you use to write line 1? Tap it on the tree." The
  tree is the picker (Part A's `pick` hook, plus `details` for the drawer): it opens on the world map, or on the region the
  student last picked from, never on the region the checker expects. A tap opens the drawer with the skill's description,
  a short example of that skill (`src/examples.js` `pick`, never this problem, through the leak guard) and **Use this skill
  for line 2**. Search and the arrow keys work as on the tree. **I'm not sure** (always there, moves on), **Add another**
  (a line that does two things; up to `naming.maxPicks` in `src/steps-config.js`), **Used again** chips on the tree and a
  one-tap row in the bar for skills already picked, **Back a step**, **Back to my work**. Then **The whole problem**: the
  step picks in one list; the student takes some off or adds one used in their head on the tree, then **Check my skills**.
- **Feedback and counts** (decision 4, sections 5 and 6): per step and for the whole problem, each pick with an icon and its
  status in words: Match, Close ("Close: you named the right move. On the tree this step is …"), Different ("The checker
  saw "Combine like terms" on line 1: putting 3x and 5x together on one side." — the student's own terms from
  `StepCheck.terms` when the step put like terms together, else the move's own phrase), Extra (gently), Missed, Not sure
  (the pick stands); "I'm not sure" reads "You said "I'm not sure," and that's okay." with what the checker saw. Counts
  ("Match 2 · Close 1 · Different 1 · Not sure 1"), "Named on your own: +4 XP." and "A miss or "I'm not sure" never costs
  anything." Each pick sends a `named` event (a whole-problem pick only for a skill no step named, or a match that upgrades
  a step's close or different pick, so one act counts once); XP is `GM.namedXp` (2 a match, 1 a close pick, an upgrade the
  difference, at most 6 a problem, once per step for the visit; see the review fixes below). Matched skills light
  up on the tree ("★ Named on your own" on the button and in its label) and in "What you just practiced" ("Named on your
  own: …", a lit dot on the mini-map); each node's drawer says "Named it on your own: n" (close counts half). With
  `progress.identifyCountsAsExplained` off (the default) the done rule is exactly as before (checked in the browser: after a
  match the tutor row still says "no step explained yet"). The teacher hand-off card's row for a node adds "named it:
  matched 1 / close 0 / different 1 / not sure 0; picked "Solve a one-step linear equation" where the checker saw "Combine
  like terms"" (ids and labels only, never the problem or the lines; memory only).
- **Files:** `src/app.js` (the "My own problem" and naming section: `renderOwnBox`, `useCustom`, `ownReadPhoto`,
  `nmOfferBox`, `nmOpen`, `nmTree`, `nmDetails`, `renderNameBar`, `nmCheck`, `nmCombined`; hooks in `treeDecorate`,
  `renderTreeDetails`, `renderStrip`/`practicedMap`, `hoRowWords`, `setupPhoto`, `resetWork`, `setLang`),
  `src/tree-explorer.js` (two lines: `pick.details` fills the drawer while picking), `src/shell.html` (the tree tab's button,
  `#tree-name`), `src/style.css`, `src/strings.js` (`nm-` and `own-` keys, English and Spanish; `tab-custom` renamed),
  `src/steps-config.js` (`naming.maxPicks`), `test/strings-selftest.js` (lints `nm-`/`own-`), `test/e2e.js` (section 4s,
  `E2E_ONLY=own`; the mock answers the problem photo), `docs/privacy/privacy-review.md` (the photo of a problem goes the
  same way as a photo of work), CLAUDE.md, `.github/copilot-instructions.md`.
- **Tests:** `npm run check` all pass. Browser checks 1,091 (Part A's head) → 1,162: 71 new in section 4s (the box, the photo path, naming, feedback, keyboard only, Spanish, 320 / 390 px, dark, forced colors, a word problem, the class server) and the tree-order check now lists the tab's two new pieces after the check-up. Strings lint 446 → 560 keys (2,818 → 2,819 translated; it now lints `nm-` and `own-`), wording 8,953 → 9,083 strings (30,929 → 31,319 checks). The core's own tests (`test/steps.js`, `test/progress.js`, `test/game.js`) are unchanged by this part: `moveTaken` is sure on 38.8% of the 898 labeled worked-example steps and agrees with the label on 99.7% of those.
- **Check by hand:** the screenshots (the box, a step being named on the tree, the whole-problem list, the feedback; 1280 and
  390 px, light and dark, English and Spanish) are listed in the PR.
- **Review fixes (a reviewer's ten findings, after merging Part A's twelve review fixes and its PR #43 note into this branch):**
  1. *The comparison* (`src/steps.js`): a step's move goes to the problem's own skill that lists it, except a small move
     every later skill reuses (`naming.genericMoves`: undo adding, undo multiplying, adding and multiplying signed numbers,
     simplifying a number) when a skill under the problem's skill lists it too: then the move's simplest home under the
     problem (the fewest skills under it, then the fewest moves, then the nearest, then the map's order). `naming.notHome`
     (reading a term) is never a step's home, and an inequality's step goes to an inequality skill when one fits. Never a
     skill outside the problem's skills and the skills under them (the reviewer's system step on "needs the distributive
     property" is gone); null when none lists the move. A pick is **Match** when it is the skill the checker saw or one of
     its `also` (the same move at the same tier); **Close** when it lists a move the checker saw and sits under the
     problem's skills or under the seen skill (any depth), or, outside those, within `naming.closeDepth` (2) links of the
     problem's skills; **Different** otherwise. So in `3x + 5x + 4 = 20` line 1 is "Combine like terms first" and lines 2
     and 3 are "Solve a one-step linear equation"; picking "Combine like terms first" or "Solve a two-step linear
     equation" there is Close. `test/steps.js` prints a realistic-picks table: over the bank's 1,133 steps the checker is
     sure of (1,032 on a skill), every skill under the problem that lists the step's move, picked: match 1,047, close
     2,450, different 0 (the reviewer counted 662 Different); the problem's own skill: match 583, close 274, different 0.
  2. *XP once per step:* the XP for naming is given once per problem and step (and once for the whole problem) this visit
     (`tree.nmXpKeys`, memory only, the key + step rule `src/progress.js` uses); naming again after the feedback earns
     nothing and says "You named these steps before, so this time is just for practice."
  3. *The naming ends with the work:* when the finished work it names is no longer the work on the sheet (`nmEndIfStale`:
     on every check, when the bar is drawn, on "Use this skill" and "Check my skills").
  4. *A substitution with no parentheses* ("x + 2x = 9", "6 + y = 10", "2x − 3 = 1") reads as substitution
     (`sameShape`, read with math.js), never add-equations.
  5. *Counts agree with the card:* the student's counts are the events sent (each node and step once); a whole-problem row
     for a skill a step already counted says "Counted in a step.", and one line says "Each skill counts once, so a skill
     you named for a step isn’t counted again for the whole problem."
  6. *Only a step match covers a skill:* a whole-problem match of a skill a step named close or different counts as an
     upgrade (`GM.namedXp` pays the difference, still under the cap).
  7. *The student confirms a typed problem:* the button (or Enter) shows "The checker reads:" and the problem as the
     engine read it under "Is this your problem?" (the box still editable; a change is shown again); only "Yes, use this
     problem" starts it. Bosses and problems the tree opens skip it. The e2e helper `useTyped` does both presses.
  8. "Add another" moves the focus to its visible note; "Used again" lists only the earlier steps' picks.
  9. The keyboard-only check reaches the bar's buttons by real Tab presses; new browser checks for 2, 3, 5, 6 and 7.
  10. `nmShortName`, `state.customError` and the `custom-aria` string are gone.
  `moveTaken`'s accuracy on the labeled worked-example steps is unchanged (38.8% sure, 99.7% agree).
  Words added (English | Spanish): "The checker reads:" | "El revisor lee:"; "Each skill counts once, so a skill you named
  for a step isn’t counted again for the whole problem." | "Cada habilidad cuenta una vez, así que una que nombraste en un
  paso no se cuenta otra vez para todo el problema."; "Counted in a step." | "Ya contó en un paso."; "You named these steps
  before, so this time is just for practice." | "Ya nombraste estos pasos antes, así que esta vez es solo para practicar."
  Tests: "What's next?" (with the naming core) 253,857 → 254,930 checks, game 847 → 849, browser 1,183 (this branch after
  merging Part A's review fixes) → 1,197, and 1,198 with Part A's late-fonts check merged in.

## Used skills light up (November 7, 2026; branch `step-h-used-skills`, PR #46)

The owner asked that "What you just practiced" light every skill a problem used, not only its main skill. The checker
already knew them: `src/steps.js` `skillsUsed(P, lines, {skills, map, word})` gives the problem's own skills plus the
skills of the steps `moveTaken` was sure about. This step shows them. No skill node, link, done rule or save code changed
(save code v1 loads as before), no dependency, no math.js change, nothing new stored or sent, no new AI call.

- **What lights up:** after a finished problem, `skillsUsed` on the student's own correct lines, through the same call
  the naming uses (`nmUsed` in `src/app.js`, which `nmBuild` now calls too; it keeps the last answer by the work's
  signature, memory only). `stripRecord` puts it on the strip (`used`: the main skill first, then the problem's other
  skills, then the step skills; `steps`; `nameable`). Never a skill a step wasn't sure of (a line that doesn't follow
  adds nothing, and neither does any line after it).
- **What a student sees** (screenshots in the PR):
  - *Naming not offered* (the practice path, a meaning question, a classification, a graph, or a problem the student
    already named or asked to see): every used skill at once. The main skill's region gets the card's mini-map with the
    main skill starred and the other used skills there as diamonds; the line "This problem used: ★ {main} (main), ◆ {a},
    ◆ {b}." (each name a button that opens it on the tree); "Open it on your tree" still opens the main skill.
  - *Naming offered and not done yet*: only the main skill lights, as before, and the card says "Name the skills to see
    every skill this problem used." with **Show the skills it used** (its description: "This ends naming for this
    problem, with no naming XP."). After **Check my skills** the full set lights.
  - *Show the skills it used*: the full set at once, focus on the line of skills; "Which skills did you use?" goes away
    for that problem (`tree.nmShown`, so `nmOffered` is false for it), an open naming bar closes, and the problem's XP
    keys (`tree.nmXpKeys`, each step and the whole) are spent, so seeing the skills is never a way to name them for XP:
    Clear and solve it again and naming is still not offered. The load-bearing guard is `nmOffered` checking
    `nmShownNow()`: `tree.nmShown` by the problem's key (`nmShownFor`) or a revealed problem that `src/steps.js`
    `sameProblem` calls the same problem (see fix 5 below; fix 4's canonical key `nmCanon` is gone). The spent XP keys and `nmCheck`'s own refusal are defense in depth: with `nmOffered` off, an
    open naming ends as stale before `nmCheck` reaches its refusal, so neither is reached today.
  - *Several regions* (decision 2): one small map per extra region, at most `usedSkills.maxRegions` (3), under "Also used
    in:" below the main map, each with its region's name; the words name every used skill anyway. I chose small maps
    over region chips: at 320 px they stack under the main map (200 px wide at most) and still show where the skill sits
    in its region; the line of skill buttons carries the names. No bank problem uses more than two regions today, so in
    practice there is at most one extra map.
  - *On the tree*: the lit skills carry "◆ Just used" (words and an icon; in their button's label too) while the card
    shows; none while the tree is the naming's picker (a tag there would give the answers away), only the main skill while
    the card waits. It goes with the card (Clear, a new problem), memory only.
  - The mini-map's picture label lists every lit skill ("Map of Equations and inequalities. Lit: … (main), …."); a card
    with the main skill alone keeps the old label. The card is still one `role="status"` region, drawn again only when its
    words change.
- **Credit doesn't change** (decision 6): display only. A solve counts toward the problem's own skills, as before. I did
  not add a `usedSkillsCount` switch: it would change what a solve counts toward, so it is a follow-up for the owner to
  decide (`progressCheck` would send the step skills in the `solved` event; `test/progress.js` and the done rule's
  tests would need to cover it). The one switch added is `usedSkills.light` (default true; false brings back the main
  skill alone), which the browser test uses to show the progress record is the same either way.
- **Words added** (English | Spanish): "This problem used: {list}." | "Este problema usó: {list}."; "{skill} (main)" |
  "{skill} (principal)"; "Name the skills to see every skill this problem used." | "Nombra las habilidades para ver todas
  las que usó este problema."; "Show the skills it used" | "Mostrar las habilidades que usó"; "This ends naming for this
  problem, with no naming XP." | "Así terminas de nombrar en este problema, sin XP por nombrar."; "Map of {branch}. Lit:
  {list}." | "Mapa de {branch}. Habilidades iluminadas: {list}."; "Also used in:" | "También se usó en:"; "Just used" | "Recién usada". The
  skill buttons reuse "Open {skill} on your tree" | "Abrir {skill} en tu árbol". The `us-` keys are linted with the others.
- **Files:** `src/app.js` (`nmUsed`, `stripRecord`, `stripHidden`, `stripLit`, `usedOnTree`, `usReveal`, `usLine`,
  `practicedMap(id, named, used, unit)`, `renderStrip`, `treeDecorate`, `nmOffered`, `nmCheck`), `src/tree-config.js`
  (`usedSkills`), `src/strings.js` (`us-` keys), `src/style.css`, `test/steps.js` (the hand cases and the bank count),
  `test/strings-selftest.js` (lints `us-`), `test/e2e.js` (section 4t, `E2E_ONLY=used`; `newPage` takes `init`, a script run
  before the page's own), CLAUDE.md, `.github/copilot-instructions.md`.
- **How many problems light more than one skill:** 280 of the 1,342 bank problems on their own solutions (38 of the 64
  hand-written ones, 242 of the 1,278 pool ones); 238 of them across two regions (none across three). `test/steps.js`
  prints it.
- **Tests:** `npm run check` all pass. "What's next?" (with the naming core) 254,930 → 256,279 checks (the used-skills hand
  cases: `3x + 5x + 4 = 20`, `2(x + 3) = 14`, a system, two quadratics, a meaning question, a line that doesn't follow; and
  every bank problem's set starts with its main skill); strings lint 561 → 569 keys (2,819 → 2,827 translated); wording
  9,083 → 9,099 strings (31,319 → 31,367 checks); browser checks 1,198 → 1,244 (46 new in section 4t: naming offered before and
  after, "Show the skills it used" with no XP even after Clear, a bank problem named before, "Just used" on the tree and
  cleared, the progress record the same with the display off, Spanish, 320 / 390 px, dark, forced colors with reduced
  motion, keyboard only, nothing stored or sent, no page errors). One older check ("What you just practiced" in section 4f)
  now reads the card's "Open it on your tree" button by its class, since the card can also hold "Show the skills it used".
- **Check by hand:** the screenshots (naming offered before and after, naming not offered, two regions; 1280 and 390 px,
  light and dark; Spanish; "Just used" on the tree) are listed in the PR.
- **Review fixes** (after an independent review; each with a browser check in section 4t that failed before the fix):
  - *A one-skill problem:* it still waits with the note and the button (decision: hiding them would tell the student no
    other skill was used, a naming hint). After "Show the skills it used" the line always shows, even with the main skill
    alone ("This problem used: ★ {main} (main)."), and takes focus; the card's title (`#tree-strip-title`,
    `tabindex="-1"`) is the fallback, so focus never falls to the page.
  - *The card after a later check:* the strip keeps the finished work's signature (`sig`, from `nmSig`); the used set,
    the note and the button show only while the sheet's last check is that finished work (`stripFresh`). After a check
    that flags a line or leaves the work unfinished, the card is as before used skills: the main skill alone, no note, no
    button, and only the main skill "Just used" on the tree.
  - *The problem typed again:* the reveal also records the problem's canonical form (`nmCanon`), and `nmOffered` checks
    it, so "3x+5x+4=20", "Solve 3x + 5x + 4 = 20" and a bank problem's own text typed in "My own problem" (or the other
    way: a bank problem after its text was typed and revealed) offer no naming again. A bank problem is checked by the
    canonical form of its own text, so no table of the whole bank is built. `progressKey` is unchanged, so solve credit
    and the done rule are exactly as before. The key as of fix 4 is below.
  - *Read once:* the reveal redraws the card and the feedback box with `aria-live="off"` (`liveQuiet`; the feedback box
    through `feedbackLiveValue`) and lets them speak again two frames and 100 ms later; focus on the line is what is read.
    The first card after a finished problem still speaks. The check rebuilds each region's `aria-live` at every change
    with a MutationObserver.
  - *A named and used skill* keeps the "named" green on its diamond (Highlight in forced colors).
  - *Spanish:* "También se usó en:"; "Mapa de {branch}. Habilidades iluminadas: {list}." (a list label, right for one
    skill or several).
  - *The forced-colors check* compares the diamond's fill and the skill button's border with reference elements resolved
    from `CanvasText` / `ButtonText`. Removing the forced-colors rules makes it fail (the diamond's fill). Chromium forces
    a button's border color by itself, so removing only the `.us-skill { border-color: ButtonText }` line changes nothing
    on screen and can't fail it.
  - *`usedSkills.maxRegions`* is checked at 0 (no small map, no "Also used in:", both skill buttons) and 1; `usCfg`'s
    fallback holds no numbers, so the number lives only in `src/tree-config.js`.
  - *A note on `test/steps.js`:* its used-skills cases describe the existing `skillsUsed` (this branch doesn't change
    `src/steps.js`); they pin its order and results for the card.
  - *Tests after the fixes:* `npm run check` all pass; browser checks 1,244 → 1,279 (section 4t 46 → 81); the Node
    counts are unchanged (strings lint 569 keys, wording 9,099 strings / 31,367 checks).
  - *Fix 4 (a second review):*
    - *The card is redrawn when only its line changes.* The card's `data-sig` now holds whether the "This problem used"
      line is drawn (`line` in `renderStrip`: every lit skill, or after a reveal the main skill alone while the work is
      fresh) and `usedSkills.maxRegions`, besides the language, the main skill, the words, the named skills and the lit
      set. Before, a one-skill problem revealed and then flagged kept its line, and a revealed problem cut to "x = 2"
      alone after a flagged check showed none.
    - *The canonical key reads what the problem asks* (`nmCanon`): `S.analyzeProblem`'s `kind`, its `verb`, the letter
      it solves for (`target`, else `variable`), a system's `variables`, an Evaluate problem's letter, value and
      expression (`evaluate`), "Subtract A from B" (`subtractFrom`), a rounding place (`round.place`), a function
      question's `ask` (mode and name), a vertex question's `asks`, whether it is a story (a bank word problem), and its
      math: `normalized` with every space taken out, lowercased, and a "*" dropped between a number or ")" and a letter
      or "(" (never between two numbers, never after "^"), so "3*x" and "3·x" (read as "3*x") are "3x". A text the
      engine can't read keys on its normalized text. So "Solve for x:" and "Solve for y:" of one equation, "… for x" and
      "… for y", "Factor 6x + 9" and "Simplify 6x + 9", and pool-exp-evaluate-1 (a story, letter t) and
      pool-exp-evaluate-5 (letter x), all `60(1.5)^(3)` before, are now different problems; over the 1,342 bank problems
      no two different texts share a key.
    - *Two bank problems never block each other.* `tree.nmCanonShown[key]` records where each reveal of a form came
      from: `'typed'` for a typed (or made) problem, the bank id for a bank problem (`nmCanonSource`). A bank problem is
      blocked by its own id (`tree.nmShown`) or by its form revealed while typed (or by itself); a typed problem by its
      form whatever revealed it.
    - *Documented limits (unchanged):* the sides swapped ("20 = 3x + 5x + 4") and terms in another order
      ("5x + 3x + 4 = 20") read as other problems, so naming (and its XP) is offered for them after a reveal; catching
      them would need the engine to compare two problems, and such a problem is a little new work.
    - *The named skills stay.* After the student names the skills, checking the same work again (unchanged, or flagged
      and fixed) kept the used set but dropped "★ You named …" and the named color, since the strip was rebuilt without
      `named`; `progressCheck` now carries `named` over for the same problem key (a new problem's card starts without).
    - *Tests:* `npm run check` all pass; browser checks 1,279 → 1,309 (section 4t 81 → 111: the line redraw both ways, eight canonical-key pairs and a different problem
      that still earns naming XP, the named row kept); each failed before its fix.
  - *Fix 5 (a third review):*
    - *The same problem is read by the engine* (`src/steps.js` `sameProblem(P1, P2)`, with `readProblem(text)`; the
      text key `nmCanon` and `tree.nmCanonShown` are gone). Each reveal keeps its problem's reading in
      `tree.nmRevealed` (with its key; memory only, a reading kept per text), and `nmShownNow()` asks whether the problem
      on the sheet is `sameProblem` with any of them, after the bank-id check (`tree.nmShown`). Same problem means:
      - the same instruction: kind, verb, the letter solved for (a literal equation's target, a system's letters), an
        Evaluate problem's letter, value (as a number: "x = +4" and "x = 4.0" are 4) and expression, the rounding place,
        a method named ("by factoring", "using the quadratic formula", "by completing the square", substitution,
        elimination, graphing, square roots), a function question's mode, ask, shape, every rule (f's and g's) and
        every point given, a vertex question's asks (`y =` or `f(x) =` in front is the same), a data question's values
        or pairs (as a multiset), asks, plot and bins;
      - the same math by kind: an equation or inequality as L − R, equivalent to ±(L − R) of the other
        (`StepCheck.sameExpr`; an inequality with the relation flipped and its sides swapped; a chain such as
        1 < 2x + 3 < 7 side by side or read from the other end; "or" / "and" parts matched in any order); a system
        equation by equation in any order whatever separates them ("and", ",", ";"); an expression (Simplify, Factor,
        Expand, an Evaluate's expression) as itself. With more than one letter, each letter is first put on its own
        line in one letter (two sets of lines), since `StepCheck.sameExpr` puts every letter at one value, so 5x + y and
        x + 5y stay apart. Each side must also be written with the same numbers, letters and functions (`spAtoms`: any
        order, the minus written in front of each, a number as a number, an exponent marked, a 0 and a coefficient 1
        left out, x·x written x²). That keeps a step already done (8x + 4 = 20 for 3x + 5x + 4 = 20, 3x = 20 − 4 for
        3x + 4 = 20), a Simplify problem and its own answer (2x + 6 for 2(x + 3)), (x − 1)² for (x − 1)(x − 1), and
        −2x − 3 < −7 for 2x + 3 > 7 apart: without it every Simplify problem and its answer, and many bank pairs
        (x² = x + 20 and x² − x = 20, (x + 1)² = 2 and x² + 2x = 1, √2 · √8 and 8/2), would be "the same";
      - a word problem by its hidden target (the page reads it by `problemText()`), so word-1 and "25 + 8w = 89" typed
        in are one problem both ways; a "write an expression" sentence, a meaning question, a classification, a graph,
        an exponential-function question by its data, and text the engine can't read by equal normalized text only.
    - *The old key's bypasses, now blocked:* a system with "," or ";" (and its equations in the other order), word-1
      and its target typed in (both ways), redundant parentheses, "20.0" for "20", "x = +4", "x*x" for "x^2",
      "Subtract A from B" then B − (A), and the old documented limits: the sides swapped and terms in another order.
    - *The old key's collisions, now different problems:* the mode and the mean (or median) of one list,
      "x/2*(x + 4)" and "x/2(x + 4)" (math.js reads the second as x over 2(x + 4)), another f with the same g in a
      function-compare question. A genuinely different problem still offers naming and earns XP (section 4t).
    - *Two bank problems* block each other only when `sameProblem` calls them the same, which would mean the same math
      to do. `test/steps.js` compares all 188,544 pairs of bank problems of one kind and verb: none are the same
      problem, and every one is the same problem as itself.
    - *Still not caught (documented):* problems the engine can't read ("Find x: …", "Resuelve el sistema: … y …", a
      slope question) are the same only with the same normalized text; ½x and 0.5x, x/2 and (1/2)x, and a problem with
      a step's worth of rewriting (terms moved across the "=") read as other problems, so naming is offered for them. A
      method word is read from the text, so "by factoring" and no method are two problems.
    - *The named marks follow the finished work.* `progressCheck` no longer carries `state.strip.named` over by problem
      key. `nmCheck` records what was named in `tree.nmNamedSig[NM.sig]` (memory only), and `stripRecord` puts it on the
      strip only for that same work (`nmSig`: the problem key and the lines). The card shows the named row and the named
      color only while the card shows that finished work (`stripFresh`) and only for skills lit now. So after naming,
      changing the lines in place to "x = 2" alone shows no "Named on your own" row; the named lines back (in place, or
      after Clear) bring it back, so the naming box's "Match 3 …" and the card agree (before, after Clear the box said
      "Match 3" while the card had no row); a flagged check shows none.
    - *Tests:* `npm run check` all pass; "What's next?" (with the naming core) 256,279 → 257,774 checks (`sameProblem`:
      74 hand pairs both ways, word-1 and its target, every bank problem against itself and every pair of bank problems);
      browser checks 1,309 → 1,350 (section 4t 111 → 152: twelve bypasses blocked, four different problems offered, the
      page's own `sameProblem`, and six checks of the named marks following the work). All 19 checks of the bypasses,
      collisions and named marks that the old code got wrong failed before the fix (the different problem with a step
      already done and the other lines after Clear passed before too, as guards).
  - *Fix 6 (a fourth review):*
    - *`sameProblem` compares the engine's tree, not a bag of atoms.* `spAtoms` (each number, letter and function with
      the minus written right in front of it, in any order) lost the minus in front of a group ("− (x + 3)") and the sign
      of "− 1x" (the 1 was dropped and its minus with it), and knew nothing of grouping or order for division and
      powers, so `Simplify x(x + 2) + 3x` and `x(x + 3) + 2x`, `2(x + 1) − (x + 3) = 7` and `3x − (2x + 1) = 7`,
      `12 / 3 * 2` and `12 * 2 / 3`, `6/2/3` and `6/3/2`, `(x^3)^2` and `(x^2)^3`, `−3(x + 5) − x` and `5(−x − 3) + x`,
      and `2(x + 4) + 1x` and `4(x + 2) − 1x` were "the same problem" (about 500 such pairs over small linear
      templates). `spForm` replaces it: each side is read by the engine (`StepCheck.parseLine`, math.js) and written as
      a canonical tree: a sum is the sorted list of its terms, each with its sign; a group of terms stays one term with
      the sign in front of it (with + in front too: "(x + 1) − x" and "(−x + 1) + x" stay apart; parentheses around a
      whole side are no group); a product is the sorted list of its factors with their signs brought to the front;
      division, powers and functions keep their parts in place. Still the same: terms or factors in another order,
      swapped sides, spaces, `x*3` and `3x`, "+ 0" (a 0 written alone as a term), `1(…)` and `1x`, "/1", 20.0 and 020,
      x·x and x² (a letter times itself; (x − 1)(x − 1) and (x − 1)² stay apart), a trailing ".". "Subtract A from B"
      is compared as B − (A) as the student would write it (`spExprText`), so "Subtract 2x + 1 from 5x + 3" and
      "5x + 3 − (2x + 1)" stay one problem. 5x + 5(0) = 20 and 5x − 4(0) = 20 stay apart (a 0 is dropped only when
      written alone). The engine check (`spSame`) is unchanged.
    - *The naming box agrees with the card.* The card reads `tree.nmNamedSig` (by the work's sig); the box read only the
      last naming (`NM`), so after naming 3x + 5x + 4 = 20, opening the naming of 2x + 3 = 7 (which replaces `NM`), and
      writing the first work again, the card said "★ Named on your own" while the box offered a fresh "Name the skills".
      A checked naming is now kept by its sig as well (`tree.nmDone`, `nmDoneFor`, memory only): that work's box shows
      its counts and "See your skills", which opens its results (focus on the results title) and earns no naming XP
      again (no naming is redone, and the spent XP keys hold anyway). Other lines for a problem already named (8x = 16 /
      x = 2 after naming 8x + 4 = 20 / 8x = 16 / x = 2): the card lists every used skill (the problem's naming is done,
      `nmNamedAll`), and the box still offers naming, since those are other steps to name; decision: that is
      consistent once the box says so, so its note there is "You named the skills of this problem before. Naming these
      lines is just for practice." (`nm-open-again`, English and Spanish). Naming the new lines earns XP only for a step
      number not named before for that problem (the spent XP keys are per problem key and step number).
    - *Known limits (documented, not fixed):*
      - *Padding retypes:* a problem retyped with arithmetic padding (`3x + 5x + 4 = 10 + 10`, `2*10`, `20 + x − x`,
        `+ 0x`) reads as another problem after "Show the skills it used", so naming is offered for it (it is the same
        math written with more to do). `20*1`, `/1`, `1(…)` and `+ 0` are caught.
      - *Naming XP after a retype of a named problem:* `sameProblem` guards the reveal only. A problem named and then
        typed again another way (sides swapped, terms reordered) has another problem key, so naming it earns naming XP
        again, like the older solve XP on a retype. Whether either should count is an owner policy question.
      - *½x and 0.5x* (and x/2 and (1/2)x) read as different problems: the tree keeps ½ as 1/2.
      - *A method named:* "Solve … by factoring" and "Solve …" with no method are two problems (the method is read from
        the text).
    - *Tests:* `npm run check` all pass. "What's next?" (with the naming core) 257,774 → 257,836 checks: `sameProblem`
      74 → 104 hand pairs both ways (the seven reported pairs and more, as Simplify, "= 7" and "< 7"; the seven reported
      pairs and seven more different pairs failed before, as did one new same pair, `2(x + 4) − 1x` and `2(x+4) − x`;
      the rest are guards that passed before too), and a template
      check: 4,000 generated small linear and polynomial expression trees (terms, groups with either sign, products,
      division, powers, numbers 2, 3, 4, 6), bucketed by value, each written two random ways (terms and factors
      shuffled, spaces, "*" or not); every pair the engine calls equivalent must be the same problem exactly when the
      two trees differ by order alone. It prints: "template check: 13169 equivalent pairs the
      engine reads (875 values), as Simplify, "= 7" and "< 7": 4171 written differently (0 called the same), 34618 the
      same up to order, spaces and "*" (34618 called the same)". Before the fix the same check called 36 differently
      written pairs the same problem. The verifier's own template probe (1,459,844 non-trivial pairs over eight
      linear and quadratic templates) went from 336 pairs called the same, for each of Simplify, "= 7" and "< 7", to 0.
      Browser checks 1,350 → 1,358 (section 4t 152 → 160: the repro, the results with focus, no naming XP again, the other
      problem's own box, nothing stored or sent, and the practice note for other lines); each failed before its fix.

## Used skills count toward finishing them (November 7, 2026; branch `step-k-used-credit`, PR #50)

The owner decided that the skills a problem *used* should count toward finishing them, not only the problem's own listed
skills. A finished problem now counts toward its listed skills plus the skills of the steps `src/steps.js` `skillsUsed`
was sure of on the student's own correct lines: the same set "What you just practiced" lights (PR #46), never a step it
wasn't sure of. No skill node, link, done rule or save-code format changed, no dependency, no math.js change, nothing new
stored or sent, no new AI call, no new words.

- **The switch:** `progress.done.credit` in `src/tree-config.js` has a third value, `'used'`, now the default. `'all'`
  (the listed skills) and `'main'` (the first listed skill) give the old record exactly: `src/progress.js` ignores the
  step skills under them (`test/progress.js` and the browser test compare the records).
- **How it flows:** `progressCheck` (in `src/app.js`) adds `used` (the step skills: `nmUsed`'s skills that the problem
  doesn't list, ids the map knows) to the `solved` event; `src/progress.js` `credited(R, cat, ev)` counts them with the
  listed ones. The same help rule (a solve with help counts for none of them, as today), the same problem key for every
  skill, the same done rule (3 different problems with no help, one varied, one spaced, and an explanation). The credit
  comes from the first finished work of the problem, the one whose solve counted (a re-solve counts nothing new, as
  before).
- **No naming leak (decision):** while "Which skills did you use?" is offered and not done (`usHold`: `nmOffered` and
  no `tree.nmXpKeys[key|all]`), the page holds the step skills (`tree.usHeld` by the problem's key, memory only: ids,
  the key, the solve's help, first move and the move before it, and the words of an explanation given meanwhile) and
  sends them later as a `'used'` event:
  - on **"Check my skills"** (`nmCheck`) or **"Show the skills it used"** (`usReveal`): the student sees the skills then
    anyway; a skill finished by it is said under "You solved it" with its XP, as a skill finished by a solve is;
  - when the student **moves on to another problem** (`startAttempt` → `usLeave`). Since the tree then shows the step
    skills' counts, that problem's naming ends as a reveal ends it (`tree.nmShown`, `tree.nmRevealed`, its naming XP
    keys spent): back on it, naming is not offered and the card shows every used skill at once. I chose this over
    holding the credit until the student names the problem, which would lose it for every problem the student doesn't
    name, and over sending it while keeping the naming, which would leak on a return;
  - except when the student **opened the naming and left it** (`NM.pkey` is that problem): Part B fix 6 keeps such a
    naming there to finish, so the credit waits for it ("Check my skills" or "Show the skills it used" later). If the
    student never comes back to it, those step skills get nothing from that problem (documented limit; it needs the
    student to open the naming and walk away).
  Until the release, nothing on the page differs from credit `'all'`: the tree's statuses, every count, "working on it",
  the done celebration, the XP, the save code, the tutor view, the teacher card, every word, label and live region
  (browser section 4u compares the two pages whole, in English and Spanish, also after a step explained and with the
  tree as the naming's picker). A problem with no naming offered (the practice path, a meaning question, a
  classification, a graph, a problem already named or shown) counts its step skills at once.
- **The `'used'` event** (`src/progress.js`): `{ type: 'used', key, used, help, mixed, firstMove, prevMove, interpret,
  guess }` counts the step skills exactly as if they had come with the solve: the same help, guess and meaning-question
  rules; varied against `prevMove` (the first move of the problem solved before that solve; else the record's
  `lastPrev`, kept by key); spaced from the problem's latest sitting, whose entry gains the step skills; the last move
  and the order of tries stay. Sent before another problem is tried (every release but a naming left open and finished
  later), it gives the very record the solve would have given (`test/progress.js` compares them under the real rule).
  The record gains one field, `lastPrev: { key, prev }` (a key and a move word).
- **Interactions (decisions):**
  - *Locked and coming soon:* as `'all'` does for a listed skill: a locked step skill keeps the work and is done only
    once it opens (if it meets the rule then); a coming-soon skill stays coming soon. No new unlock path.
  - *The explanation:* a step skill is finishable the same way: the explanation after a solve counts for the skills that
    solve counted for, step skills included (`explained` carries `used`; one given while the step skills wait goes with
    them). Under `'all'` an explanation counts for the listed skills only, as before.
  - *The refresh glow:* a clean solve that used a done skill keeps it fresh and clears "ready for a refresh", as a listed
    skill's does; with help it stays ready for a refresh.
  - *Stumble and "working on it":* a stumble still goes to the mistake's home skill. A solve with help adds the problem to
    a step skill's helped list, so it shows "working on it" like a listed skill (the same help rule). Attempts, flagged
    checks and help events stay with the listed skills: the step skills are known only once the work is finished, so a
    step skill's wheel-spinning guard counts only finished problems that used it.
  - *The save code:* no change; it carries done skills, and a step skill done this way is one of them.
  - *The tutor view and the teacher card:* they read the record, so a step skill with credit shows its count, its helped
    solves among the gaps, and a teacher-card row; the card's totals count each problem once, as before.
  - *XP, launches, bosses, quests:* the solve's XP, launches and bosses are unchanged. A step skill that becomes done earns
    the "skill done" XP like any done skill, and what reads the done set follows it: abilities, rocket parts, "next on
    your path", the quest's choice of skill and "Regents ready". The quest's own progress still counts the problem's
    listed skills only (it doesn't read the done set), so a problem that only used the quest's skill as a step doesn't
    advance it: a follow-up for the owner if wanted.
  - *`canFinish`:* unchanged (by listed problems). All 141 skills could already be finished, so no skill became
    finishable and no skill's status at the start changed.
- **How many bank problems count toward more skills:** 266 of the 1,342 (27 hand-written, 239 from the pool) count
  toward at least one skill they don't list, on their own solutions, over 7 skills: `found-one-step-equation` (201
  problems), `found-distribute` (41), `found-combine-like-terms` (34), `found-evaluate-expression` (23),
  `lin-ineq-two-step` (21), `quad-zero-product` (9), `num-simplify-sqrt` (2). `test/steps.js` prints it.
- **Files:** `src/tree-config.js` (`progress.done.credit`), `src/progress.js` (`credited`, the `'used'` event,
  `noteTried` merging a sitting's skills, `spacedCount`'s latest sitting, `lastPrev`), `src/app.js` (`progressCheck`,
  `progressExplained`, `startAttempt`, `usCreditOn`, `usStepSkills`, `usHold`, `usHeldFor`, `usLeave`, `usRelease`,
  `usReveal`, `nmCheck`), `test/progress.js` (section 4u), `test/steps.js` (the printed count), `test/e2e.js` (section 4u,
  `E2E_ONLY=usedcredit`; section 4t's "the progress record is the same with the display off" now runs both pages under
  credit `'all'`, since with `'used'` "Show the skills it used" sends credit), CLAUDE.md, `.github/copilot-instructions.md`.
- **Tests:** `npm run check` all pass. Skill tree progress 7,165 → 9,238 checks (section 4u: a step skill done after 3
  different no-help problems that used it and the explanation, the same key once, help counting for none and "working on
  it", help that opened by itself, unknown ids, `'all'` and `'main'` giving the old record, a locked and a coming-soon step
  skill, the refresh glow, the tutor's gaps, the save code, a late `'used'` event the same record as sent with the solve
  under the real rule, one sent after other problems varied against `prevMove`, a 4,000-event fuzz with late events; the
  record-fields check now lists `lastPrev`); every new-behavior check failed before the change (18), the rest are guards.
  "What's next?" 257,836 checks (unchanged; it now also prints the credit count). Wording 9,101 strings / 31,373 checks
  and the strings lint unchanged (no new words). Browser checks 1,358 → 1,393 (section 4u, 35: with naming offered the
  whole page the same as credit `'all'`, also after a step explained and with the tree as the picker, English and
  Spanish; the credit on "Check my skills", "Show the skills it used" and moving on, then no naming for that problem; at
  once with no naming offered; a naming left open keeping it; help; the teacher card row; nothing stored or sent; no
  page errors). 9 of them failed on `main` (the credit landing); the leak comparisons pass there too (both pages are
  `'all'`) and fail when the page sends the step skills at once (checked by a mutation).
- **Check by hand:** solve "3x + 5x + 4 = 20" in "My own problem", leave naming alone and pick another problem: the tree's
  tutor view shows "Solve a one-step linear equation" with 1 solved with no help; back on the first problem, naming is not
  offered. With naming offered, nothing on the tree or the teacher card mentions the one-step equation until "Check my
  skills" or "Show the skills it used".

## The quick check-up (November 11, 2026; branch `step-n-quick-checkup`)

The skill tree's check-up is short now, and it finds where each student should start. The old 17-question check-up is
kept unchanged as the "full" mode (`diagnostic.mode: 'full'`), behind "Full check-up" in the tutor view; the default is
`'quick'`. No dependency, no math.js change, no workflow change, no new skill node, nothing new stored or sent, and the
save code is the same.

- **What a student sees:** "Show what you already know, so you can skip it. About 5 minutes." Then one card per screen
  ("Card 1 of up to 10"): the skill's first sentence, one sample problem, and three buttons: **I can do this**, **Not
  sure**, **New to me**. "I can do this" opens one question (work on paper, type only the final answer). Every region
  ends with the same line, "Got it. We'll work on this one together.", whatever happened, so nothing is given away. Go
  back, Stop for now and Keep going work on every card. The done screen says how many skills were found (or "Your tree is
  ready. We picked a good place to start."), names the skill to begin with ("Your starting point: {skill}") over one
  big **Start today's session** button, and has "Show your teacher". (Before Part 2 of the six improvements the button
  itself said "Start here"; the student-facing words are "Your starting point" now.)
- **The rules** (`src/diagnostic.js` `quick`, numbers in the `diagnostic.quick` and `diagnostic.region` sections of
  `src/tree-config.js`): chains of skills, each a prerequisite of the next; a warm-up card at the bottom, then the
  middle; right answers climb, a first miss gets a second item at the same level, a second miss marks only that skill
  "not yet" and steps down once; "Not sure" / "New to me" step down a card; "Want to try one anyway?" at the bottom.
  Self-ratings never credit anything. In quick mode a right answer credits the skill asked; the level below only after a
  second right answer confirms it. A gate question (no card) checks the prerequisite that keeps a Start here locked.
  At most 6 questions and 10 cards. Region checks run the same rules on one region (at most 4 questions).
- **The starting points** (the student reads "Your starting point" on each one; the code and the notes below still
  call the list Start here) live in `tree.startHere` (memory only): at most 3 shown on the tree, the first one is "Next
  on your path" and where "You are here" sits. A save code empties it.
- **The teacher card** gets a check-up row: checked (answered right), credited, starting at (with the reason and one
  move), and one line to copy onto a group sheet. The tutor view alone shows which "I can do this" ratings ended at a
  Start here and which skills were "New to me".
- **The setting:** setting D of five (A to E) measured in `scripts/quick-checkup-sim.js`; it meets 8 of 11 bars. The
  misses are listed in the PR: reaching Lines and graphs within 6 questions (about a quarter of students), and false
  credit with noise (2.1% in the quick start, 5.5% with every region check added, both for over-raters). The simulation
  is our model of students, not real students: it shows the rules work as designed. The pilot below is the real test.
- **A review before the PR** (five reviewers, each finding checked by a skeptic) found and fixed: a missed probe could
  set a Start here (it now decides nothing); "Keep going" skipped the rest of the region and ended a region check at once
  (it now goes on to the next card in the same region, and stays available after the done screen is closed or a region
  check runs); Go back used up an unanswered question's item; the items a quick check-up asked were not kept for the
  visit, so a region check could ask them again; the region offer stayed up when an unlock check opened; a tap on one
  region could make the offer appear later on a region reached by a link; the done count after Keep going; the full
  check-up switch left Start here marks on; and test gaps (a request log watched on the wrong page, a purity check that
  could not fail).
- **Spanish** calls it a "revisión rápida". Every string that said "prueba" (and "examen") was reworded, and
  `test/wording.js` now bans "prueba", "examen", "nota", "calificación" and "puntaje" outside problem statements.

### Pilot: the paper comparison (nothing is recorded by the app)

1. Before the check-up, the teacher picks 2 or 3 students and writes, on paper, where they think each one should start
   (one skill, in their own words).
2. Each student runs the quick check-up. At the end the student presses "Show your teacher".
3. The teacher compares the card's "Starting at" (and the line to copy, "Starting point: …") with their own guess and
   notes on the same paper: same skill, one step apart, or far apart, and why.
4. After the first problem or two at the starting point, the teacher notes whether the start felt right (too easy,
   about right, too hard).
5. The paper stays with the teacher. The app records nothing: no names, no guesses, no comparison. Bring the notes (with
   no student names) to the next planning session.

## Six improvements, Part 1: reading help and "Find the mistake" (November 12, 2026; branch `step-o-reading-mistakes`, on `main`)

The owner's "six improvements" prompt is built as four pull requests, each sitting on the one before: Part 1 (this one,
on `main`), Part 2 (a short review and "Today's session", `step-p-review-session`), Part 3 (Regents practice,
`step-q-regents`) and Part 4 (page size, screen readers, the coach check, `step-r-quality`). Part 1 has one commit per
item, so any item can be undone on its own. No dependency, no math.js change, no workflow change, no new skill node,
nothing new stored or sent, and the save code is the same.

**What a student sees**

- **"Find the mistake"**: a new Practice topic, and a box with the same name in each skill's drawer on the tree. It
  opens for a skill the student is working on or has finished, or has solved one problem of this visit; before that a
  kind line says to solve one problem first. The screen says "Here is a student's work." (a practice problem's sample
  work with its planted slip, never a real student's work), with numbered lines. Then, in order:
  1. tap the line with the first slip (a line that checks out says so; after two such taps the slip line is marked);
  2. choose what happened from three choices in student words (one more try after a choice that does not match, then
     the matching one is marked);
  3. "What should line 2 have done?" in the student's own words (never graded; the words stay on the page);
  4. write the corrected line, which the math engine checks. The mistake's built-in question waits behind "I'd like a
     hint". After two tries, or "Show me how", the slip line and the corrected line show side by side with the name of
     the move;
  5. the mistake's picture where one exists, and "Try one like it": one fresh problem with the same move, so the last
     thing on screen is correct work.
  "Spotted it: n" on the skill and 3 XP come only when the first tap was the slip line. A round never counts toward
  finishing a skill. In Spanish it is "Encuentra el desliz". Today 443 problems in 82 skills are offered; the other 59
  skills have nothing fair to offer yet and show no box.
- **"Read aloud"**: one speaker button per card, each with its own words ("Read the problem aloud", "Read hint 2
  aloud", "Read the example aloud", "Read the card aloud" on the check-up, "Read the work aloud" on Find the mistake).
  It reads the words that card shows, with math turned into words first ("3x² − 5 ≤ 7" is read "3 x squared minus 5 is
  less than or equal to 7"), a little slowly. The button turns into "Stop reading" while it reads. Nothing is read
  without a press, and there is no button on the student's own lines or in the problem list. The first press of a
  visit shows "Use headphones in class if you can." A device with no voice of its own for the page's language shows no
  button, and one line says why: "Read aloud needs a voice on this device. Your teacher can add one in settings."
- **Math words you can tap**: a math word in a problem, a story, a hint or a skill's description has a dotted
  underline the first time it is written there (at most two in one block of text). A tap, Enter or Space opens a small
  card under the sentence: "Math word: slope", a one-sentence meaning and a tiny example. Close, Escape, a tap outside
  or a second tap closes it. 46 words, in English and Spanish. The example is left off (the meaning stays) whenever it
  could give away the open problem's answer.

**What the teacher sees**

- **The card behind "Show your teacher" is short now.** Closed, it shows at most five items: (1) problems finished
  alone and with help; (2) the exit question's result (an empty slot until Part 2's "Today's session"); (3) "Needs you
  most": the one skill that most needs the teacher, with why and one move to try (the top flagged skill, or else the
  check-up's first Start here skill); (4) mistakes that came up twice or more; (5) "Recheck on paper another day" (the
  first three skills). Everything else (one row per skill, the full check-up row, the line to copy onto a group sheet)
  is under "Details", which starts closed. The tutor view still shows every row.
- **Find the mistake** adds one clause under Details ("Find the mistake: spotted 2 of 3; fixed 1.") and one row per
  round in the tutor view: the skill, the mistake by its label, spotted or marked for them, fixed or shown, and how
  many words the student wrote (never the words). A round on a problem already seen this visit is marked "seen before
  this visit" and left out of the counts.
- **Read aloud and the math words** show the teacher nothing: no count of presses or taps is kept.

**The rules**

- The math engine decides everything in Find the mistake: which problems are offered (its first flagged line is the
  planted line and it names the planted mistake), each tap, and the corrected line. Typing an earlier line again, or
  the problem itself, is not a fix.
- Nothing shown before the student writes the fix holds the corrected line: every label, hint and message goes through
  the leak guard, in the module's test and again on the page.
- The two other choices are never ones that could also describe the slip line (hand-checked lists in the config).
- Read aloud speaks only with a voice the browser reports as being on the device, set on every piece and checked again
  right before speaking; never the browser's default voice. It stops when the card changes, when Check runs, and when
  the tab, the language or the page's visibility changes. It reads only words already on the screen.
- A math word is never a button inside another button, a choice, a title or the student's own lines. "range" opens its
  data meaning only in a data problem.
- Nothing is stored and nothing is sent by any of the three. A Find the mistake round sends nothing to the class
  totals. `docs/privacy/privacy-review.md` has one paragraph per feature.
- Help is never penalized and nothing is ever taken away: a round with a marked line or "Show me how" just earns no
  "Spotted it".
- The page may not grow by accident: `npm test` fails when `dist/standalone.html` is more than 50 KB over the size
  recorded in `test/size-budget.json`. A commit that grows the page on purpose runs `node test/size.js --record` and
  says so in its message.

**Where the numbers live**

- `src/steps-config.js`, section `find`: lines a sample needs (2), taps before the slip line is marked (2), choices
  (3), tries at the label (2) and at the fix (2), words needed in "your own words" (1), when it is offered, and the
  hand-checked lists (`confusable`, `notChoices`, `loose`, `moveNames`).
- `src/steps-config.js`, section `speech`: the speed (0.9), how long the page waits for the browser's list of voices
  (1.5 seconds), the length of one spoken piece (about 220 characters), and which voices to prefer (English: en-US,
  then any English voice on the device; Spanish: es-US, es-MX, then any Spanish voice on the device).
- `src/steps-config.js`, section `glossary`: dotted words per block (2), when "range" is the data meaning, and the
  rules that hold an example back.
- `src/tree-config.js`: `game.xp.find` (3 XP), `progress.findCountsAsSolve` (false; true lets a round spotted on the
  first tap and fixed with no hint count as one solve) and `handoff.short` (the short card: a mistake counts from 2
  times, at most 3 named; at most 3 skills to recheck).
- `data/glossary.json`: the 46 words with their meanings and examples. `test/size-budget.json`: the recorded page size
  and the 50 KB allowance.

**The numbers**

- Find the mistake: 443 items in 82 skills, out of 1,342 practice problems (the reviewer's estimate was about 413 in
  77). `node test/find.js` prints the table per skill. Not offered, by the first rule that fails: the sample has one
  line (515), the engine does not name the planted mistake (155), too few fair other choices (100), the slip is "other"
  or "arithmetic" (100), the label would give away the answer (12), the label fits the line only loosely (10), a guess
  could fix it (5), a line number reads as the answer (2).
- Page size (`dist/standalone.html`): 3,678.7 KB → 3,913.8 KB raw (3,766,971 → 4,007,731 bytes), 912.4 KB → 980.0 KB
  gzipped. Part 4 is where the page gets smaller.
- Tests: `npm run check` all pass. Browser checks 1,465 → 1,732. New Node suites: `test/find.js` (381,579 checks),
  `test/speak.js` (174,810), `test/glossary.js` (373,206), `test/size.js` (5). Wording 37,578 → 39,179 checks (9,171 → 9,491 strings); skill
  tree progress 9,238 → 9,266.

**The review before the PR.** Three reviewers who did not build the part went through it, and a second reviewer tried
to refute each finding. 14 findings held up and all are fixed in one commit (`8053e59`): 13 with a check that fails
on the old code, and one that was itself a check that could not fail, now tightened (a fifteenth was that these notes
were missing). The ones a student would have met: two dotted words on neighbouring lines of a phone could open each
other's card; a word's example could state the open problem's answer ("crosses the x-axis at (2, 0)" beside "Find the
x-intercept of y = 5x − 10"); the same Find the mistake item coming round again paid XP each time; typing the problem
again was accepted as "You fixed it"; four items named the wrong move on the side-by-side; the line numbers were too
faint; 2^(x + 3) and 2^x + 3 were read the same way. Findings judged not to be defects and left alone: the long
glossary meanings for "factor" and "irrational" (a wording preference; both are one sentence under the 30-word limit),
and English falling back to another English voice on a device with no U.S. English one (the voice is still on the
device, and the other choice would be no Read aloud there).

**Set aside, and open for the owner or a teacher**

- **Nobody has heard Read aloud.** The test browser has no voices, so the tests use a stand-in. A person should listen
  to about ten problems in each language on a Chromebook and a phone ("i griega" for the letter y in Spanish, "menos 4",
  "más menos", decimals), and see which school devices report a voice of their own. On one that reports none there is
  no button. `localService` is only the browser's own report about a voice; the app cannot check it from outside.
- **Read aloud has no button** on the warm-up, the unlock check or the "What's next?" panel (the brief names the
  problem, the coach box, the example, the check-up card and the Find the mistake sheet). A product under a fraction
  bar, like 3/(2(2)), is not yet read as one quantity.
- **Find the mistake's hand-checked lists** (`find.confusable`, `find.notChoices`, `find.loose`, `find.moveNames`) are
  a first careful pass: a teacher should read them. The move names of the other 439 items come from the "What's next?"
  planner and were not read one by one.
- **Two-line items.** 257 of the 443 items show only two lines, so the first tap is close to a coin flip and still
  earns "Spotted it" and 3 XP. With `find.minLines` at 3 there would be about 186 items in 62 skills. The spec's 2 is
  kept: the owner's call.
- **59 skills offer nothing**, among them distributing and one-step equations, because their only choices describe the
  same line. Opening them needs another common mistake on those skills in the skill map (a map change, not made here).
  The 12 "no solution / infinitely many" items are left out because their label names the answer words.
- **A real move that is not the fix.** In "Solve 2(3x − 1) = 28", writing both sides doubled ("12x − 4 = 56") for the
  slip line is still accepted: it is true and it is not an earlier line, and no safe rule to refuse it was found.
- **The Spanish name** is "Encuentra el desliz" (the app's word for a slip); "Encuentra el error" is the more common
  phrase. The 92 Spanish glossary sentences should be read once by a Spanish-speaking teacher.
- **The glossary has 46 words**, not "about 40", and "Solve", "Simplify" and "Evaluate" are among them, so almost every
  plain problem line has one dotted word. Dotted words are not added in picture captions, the "What's next?" panel or
  worked examples. On a real phone, try tapping two dotted words on neighbouring lines, and a tap outside the card on
  an iPhone.
- **The exit question's slot** on the short card is empty until Part 2 fills it (it does: see the next section).
- Nothing hit a hard stop: no dependency, no math.js change, no workflow change, nothing stored or sent, no new skill.

**Files.** New: `src/find.js`, `src/speak.js`, `src/glossary.js`, `data/glossary.json`, `scripts/glossary-count.js`,
`test/find.js`, `test/speak.js`, `test/glossary.js`, `test/size.js`, `test/size-budget.json`. Changed: `src/app.js`
(the sections "Find the mistake", "Read aloud", "Math words you can tap" and the short card in `hoCard`),
`src/progress.js` (`handoff().short`), `src/steps-config.js`, `src/tree-config.js`, `src/strings.js` (68 new strings in
each language), `src/style.css`, `src/shell.html`, `build.js`, `package.json` (the `test` script only),
`test/e2e.js` (sections 4w `E2E_ONLY=find`, 4x `speak`, 4y `gloss`, and `handoff`), `test/progress.js`,
`test/wording.js`, the docs and `dist/`.

**Check by hand**

1. Finish the problem the page opens with ("Solve 2(x + 3) = 14"), open **Find the mistake** from the Practice topics,
   pick its skill and play a round: tap a line that is not the slip first, then the slip line; pick a choice; write a few
   words; fix the line.
2. On a phone or Chromebook with sound, press **Read the problem aloud** on a story problem, then again to stop. Try
   it in Spanish too. Is the voice clear, and is the math read the way a teacher would say it?
3. Tap a dotted word in a problem and in a hint. Close the card with Escape, with a tap outside, and with Close.
4. After a check-up and a problem or two, press **Show your teacher**: five items or fewer, then open **Details**.
5. At 320 px wide in Spanish, do a Find the mistake round with the keyboard only (arrow keys on the lines, Enter).

## Six improvements, Part 2: a short review and "Today's session" (November 12, 2026; branch `step-p-review-session`, on Part 1's branch)

The second of the four pull requests. It sits on Part 1's branch (`step-o-reading-mistakes`, PR #54), so that one is
merged first; Part 3 (Regents practice, `step-q-regents`) sits on this one. One commit per item (the review, the
session, the fixes from the review before the PR, these docs), so any item can be undone on its own. No dependency, no
math.js change, no workflow change, no new skill node, nothing new stored or sent, and the save code is the same.

**What a student sees**

- **One way in.** Each tab has one big start button. For a new student (no skill done, no save code, the check-up not
  done or stopped) it is the check-up's button. After that it is **Start today's session**, at the top of the Practice
  tab (with "Not today" beside it) and on the tree's world map. The quest box and "Next on your path" show a plain
  "Open today's session" button. No button or title names minutes, and the quest's title is just "Today's quest".
- **"Today's session"** is one ready-made session on one skill: the check-up's first starting point that is not done
  yet, else the next skill on the path. A progress line names only the steps that will really happen (Review, Learn,
  Practice, One more on your own, Done). There is no timer.
  1. **Review**: 2 questions of the "Quick review" below, when a finished skill is a day old or more.
  2. **Learn**: one worked example of the skill in the page's usual example card, with its picture where the page has
     one, then "I read it. Start practicing".
  3. **Practice**: 4 problems of the skill, easy to harder, on the usual sheet with all the usual hints, pictures and
     feedback. For a skill with no try yet this visit, line 1 of problem 1 is "Done for you" (and that solve counts as
     help). "Skip this one" leaves a problem. Then one problem from a related skill that is already done ("Here is one
     from a skill you already finished. Mixing skills helps you remember."), counted as "Problem 5 of 5".
  4. **"One more on your own"**: one new problem of the skill. "How sure are you about this answer?" (Very sure, Kind
     of sure, Not very sure) sits right by Check. Check is never switched off: a first press with no pick says "First
     pick how sure you are. Then press Check my work again." and checks nothing; the next press checks anyway. Until
     the first Check that counts there is no hint, example, sample work, "What's next?" (or its offer), Explore,
     picture card, AI coach, photo reader or Find the mistake. The math words, Read aloud and "Not sure yet" stay. The
     first Check decides, and the result stays as first checked even when she fixes the work afterwards; then all the
     usual help is back. A Check of work that is not finished yet (a story's answer with no equation written counts as
     that), of a line the checker can't read, or of an empty sheet does not count: one line says why.
  5. **The closing screen**: "That's today's session", what was practiced lit on the small map, one sentence ("You
     solved one more on your own today." or "Today's last problem needs another look next time."), one more line only
     for "You weren't sure, and you solved it on your own.", then "Show your teacher" and Close. Never a count.
  **Stop for now** keeps the place for the visit and gives the usual page back; **Keep going** picks it up at the same
  step. Opening any other problem stops the session for now in the same way.
- **Counting.** A session problem counts toward progress, XP, done and the class totals exactly like the same problem
  outside a session. The session is today's quest: the quest is done when the session ends, or by its old rule,
  whichever comes first.
- **The "Quick review"**: a few questions on skills finished before, to see what is still remembered. It needs a
  finished skill that is a day old or more, so in practice it comes after a save code from an earlier day is loaded.
  It is the session's first step (2 questions). On its own, as a card ("Quick review: 3 questions", **Start**, **Not
  today**), it shows in only two places: on the tree tab beside a save code that was just loaded, and at the top of
  Practice after "Not today" on the session. A question is like the check-up's: work on paper, type the final answer.
  No hint, example, picture or coach; Read aloud and the math words stay.
  - Right: "Still got it.", 2 XP, and the skill is fresh today (the next save code carries that).
  - Not right: "Here is how it comes out. Compare it with your answer.", her answer, the problem's worked lines each
    with the name of its move, and the skill becomes "ready for a refresh" with "Practice this skill". One more problem
    of that skill comes back as the last question (one try; it changes nothing either way).
  - An answer the checker can't read gets one more try. "Not today" on the card: it is offered once more under the
    feedback of her next solved problem; a second "Not today" ends it for the visit.
- **The check-up's markers** now say "Your starting point" (on the tree and on the check-up's done screen).

**What the teacher sees** (English only, on the student's own screen, for this visit)

- **The short card's item 2 is filled**: "Exit question on {skill}: solved on the first check." or "not yet on the
  first check." (the teacher's name for "One more on your own"). **Item 5**, "Recheck on paper another day", now also
  names the session's skill.
- **Under "Details"**, one clause each: "Today's session on {skill} (first seen in the app today): review: still got
  it 1, needs a refresh 1; practice alone 2, with help 2; before checking the exit question the student felt very
  sure." and "Quick review: still got it: …. Needs a refresh: …." (or "Quick review: review declined."). "First seen
  in the app today" is left out whenever a save code was loaded this visit (the page cannot know about earlier days).
- **The tutor view** has the full rows: "Today's session this visit" (the target skill, the review, practice alone and
  with help and whether line 1 was done by the app, the mixed problem, the exit question, how sure she felt, whether
  she fixed it afterwards) and "Quick review this visit" (one row per skill: still got it or needs a refresh, the
  later-day check, the redo). One line is in the tutor view only: "Private: very sure, but the exit question needs
  another look." It is never on the card the student shows, and the student never sees it.

**The rules**

- The math engine decides everything: each review answer, each session problem, the last question's first Check, and
  whether a problem's line 1 may be given ("right and not finished").
- Retrieval practice means no help before the answer: a review question and the last question show nothing that
  helps until they are answered. A question whose problem was opened on the Practice tab first (where every help is)
  is swapped for another problem of the same skill, or left out with no result. The last question is left out when it
  was worked on while the session was stopped, from its topic list or as a typed copy under "My own problem".
- No problem is asked twice: the session's problems are never ones the review asks (or the redo behind one), never
  ones solved this visit, and the last question is never one seen this visit, "Find the mistake" included.
- Never forced: the review and the session each have "Not today". After the stand-alone review was taken, or declined
  twice, the session has no Review step.
- Done never goes back, help is never penalized, and nothing is taken away. A miss in the review only sets "ready for
  a refresh". A review answer is not a solved problem (no streak, no quest, no count).
- The hand-off card stays short: five items or fewer closed, one clause per feature under Details, full rows only in
  the tutor view (checked at 320 px with every feature used).
- Nothing is stored and nothing new is sent. A review question sends nothing to the class totals; a session problem
  sends the same five-field message it would send outside a session. What is typed is kept only while it is on screen.
  `docs/privacy/privacy-review.md` has one paragraph for each of the two.

**Where the numbers live**

- `src/tree-config.js`, section `review`: a skill is due after 1 day (`minDays`); 3 questions in a stand-alone review
  (`count`); 1 slot for a skill that was fresh on the save code's own day (`laterDaySlots`); 2 XP per right answer
  (`xp`); the redo after a miss (`redo: true`); a question needs a worked solution of 2 lines or more (`minLines`) and
  one of 3 lines or more is asked first when the skill has one (`preferLines`); 1 more try for an answer that can't be
  read (`retries`); a typical problem first, then an easy one, then a harder one (`levels: [2, 1, 3]`); no kind of
  problem left out beyond the ones a guess can answer (`skipKinds: []`).
- `src/steps-config.js`, section `session`: 2 review questions (`review`); 4 practice problems (`practice`) at levels
  1, 2, 2, 3 (`levels.practice`); 1 mixed problem (`interleave`) at level 2; the last question at level 2; at most 5
  names on the progress line (`line.max`); a "Finish" problem needs a solution of 2 lines or more (`finish.minLines`);
  the last question asks "how sure" once (`exit.ask: 'once'`), gives 1 more try to work that is right so far but not
  finished (`exit.unfinishedTries`), uses a pick-one problem only when the skill has nothing else (`exit.guessable:
  'last'`), and lists what is hidden until the first Check (`exit.hide`) and what stays (`exit.keep`); the three
  "how sure" picks (`confidence`); a skill can be the session's skill only while open or being worked on
  (`targetStatuses`).

**The numbers**

- The review can ask about 122 of the 141 skills (988 of the 1,342 practice problems can be a question). 70 skills are
  asked with a worked solution of three lines or more, 52 with a two-line one. 19 skills are never reviewed: for 16,
  every problem can be answered by a guess (a pick or one word; the check-up never asks these either), and for 3
  every problem has a one-line solution, so there would be no worked lines to show after a miss.
- Every one of the 141 skills gets a full session at the start of a visit (a worked example, 4 practice problems and
  the last question; `node test/session.js` prints the table). Smaller print: 20 skills have no problem whose line 1
  can be given, 16 have only pick-one problems for the last question, and 4 have no finished related skill to mix in.
- Page size (`dist/standalone.html`): 3,913.8 KB → 4,092.3 KB raw, 980.0 KB → 1,030.3 KB gzipped. Part 4 is
  where the page gets smaller.
- Tests: every Node suite passes (`npm test`). New Node suites: `test/review.js` (77,852 checks) and
  `test/session.js` (104,971). Wording 39,179 → 40,204 checks (9,491 → 9,657 strings); skill tree progress
  9,266 → 9,331. Browser checks 1,732 → 1,996 (105 for the review, 159 for the session). Two of the session's
  browser checks depended on which problems the visit happened to draw and failed about one run in five; they were
  fixed in the tests before the PR opened (see "Set aside"), and the session's checks then passed 8 runs out of 8.

**The review before the PR.** Three reviewers who did not build the part went through it (the learning rules; the
words and accessibility; privacy and the spec), and a second reviewer tried to refute each finding. Of 15 findings, 12
held up and all 12 are fixed in one commit (`eae89c3`); two of them were the same defect, so 11 fixes. Each fix has a
check that fails on the old build. The ones a student would have met: on a story as the last question, the right
answer typed alone was decided "not yet" though nothing was flagged; a review question, and the last question, could
be answered after working the very same problem with every help (opened from its topic list, or typed in as a copy);
the mixed problem could be the problem the review had just asked; after "Not today" twice on the review card the
session asked the review anyway; a problem shown in "Find the mistake" could come back as the last question; a Check
that did not count was not reliably read to a screen-reader user; two grey instructions were at 3.5 to 1 contrast
(about 6 to 1 now); "First pick how sure you are…" stayed after she had picked. For the teacher: "first seen in the
app today" was printed for any skill after a save code was loaded. For privacy: typed text stayed in the page's memory
longer than the privacy review said (it was never stored or sent). Judged not to be defects and left alone: the card
shows both the exit result and how sure she felt (the spec's own design; see below); the "Teacher view (shows
answers)" checkbox still shows a problem's answer during the last question (an older control, not part of this
branch); and one number in `src/session.js` that only bounds a search.

**Set aside, and open for the owner or a teacher**

- **The card shows both halves of the private line.** Item 2 says "not yet on the first check" and the Details clause
  says "the student felt very sure". Only the sentence that puts them together is kept to the tutor view. That is what
  the spec asks for; if how sure she felt should be tutor-only too, it is one clause in `teacherWords()`.
- **A review question copied by hand** under "My own problem" is still asked (only opening the bank problem itself
  swaps it out). The last question's typed copy is caught.
- **Review questions with a graph or a table.** Graph and data problems are asked as typed questions with no grid on
  the card, as the check-up does. 46 of them come with a graph or table that the Practice tab draws; the review shows
  their words only, and some typed answers are long ("solid line y = 3x + 9, shaded above"). Worth a look on a phone.
- **Two-line worked solutions.** 52 skills are reviewed with a two-line solution, because the three-line preference
  sits below "a plain problem before a story". Ranked first, 32 skills would be asked as word problems.
- **19 skills are never reviewed** (above). They stay as fresh as the save code says.
- **The Learn step** shows one example with the picture the example card already draws. It has no "See it with
  pictures" button of its own and no "easier / harder" buttons.
- **A stopped session cannot be given up**: "Keep going" stays for the visit.
- **The teacher's words say "Exit question"**; the student reads "One more on your own".
- **Spanish**: "How sure are you about this answer?" is "¿Cuánto confías en esta respuesta?" with "Mucho / Más o menos
  / No mucho" (it avoids "seguro / segura"); "Still got it." is "Todavía lo sabes." A Spanish-speaking teacher should
  read the 83 new sentences once.
- **Numbers the build picked, not the owner**: 2 XP per review answer, the three-line preference, practice levels 1, 2,
  2, 3, one more try for unfinished work on the last question. All in the two config sections above.
- **Two browser checks of the session failed by chance, and are fixed** (`test/e2e.js`, section 4zb). The app was right
  in both cases; the checks asked too much. (1) "the math words and the read-aloud place stay" needed a dotted word in
  the last problem's line, but 3 of the 10 two-step problems are stories with no math word in them. It now compares
  the dotted words with what the glossary finds in that problem's line. (2) The line that types a miss for a review
  question picked from four made-up answers ("x = 987", …); for 63 of the review's problems the checker could not
  read any of them as an answer, and the run stopped there. The miss is now built from the problem's own answer with
  its numbers changed (`reviewMiss` in `test/e2e.js`), and a miss exists for all 995 problems the review can ask.
- **Older and untouched**: the same grey-on-tint contrast in the check-up's and the unlock check's prompts on `main`.
  "Explore with pictures" coming back after the last question's first Check has no check of its own.
- Nothing hit a hard stop: no dependency, no math.js change, no workflow change, nothing stored or sent, no new skill.

**Files.** New: `src/review.js`, `src/session.js`, `test/review.js`, `test/session.js`. Changed: `src/app.js` (the
sections "Quick review" and "Today's session", and their hooks in the check, the hand-off card, the tutor view, the
quest box and the check-up's done screen), `src/progress.js` (the `reviewed` event; `handoff()` takes
`extra.recheck`), `src/tree-config.js` (the `review` section), `src/steps-config.js` (the `session` section),
`src/strings.js` (83 new strings in each language, 4 changed), `src/style.css`, `src/shell.html`, `build.js`,
`package.json` (the `test` script only), `test/e2e.js` (sections 4z `E2E_ONLY=review` and 4zb `E2E_ONLY=session`),
`test/progress.js`, `test/wording.js`, `test/size-budget.json`, the docs and `dist/`.

**Check by hand**

1. Make a save code, then load it on a later day (or load one made on an earlier day). Take the **Quick review**
   beside the code: answer one right and miss one on purpose.
2. Run the check-up as a new student, then press **Start today's session** on its done screen and go through to the
   closing screen.
3. On **One more on your own**, press Check with no "how sure" pick. Then pick one and press Check again.
4. In the middle of a session press **Stop for now**, look around, then **Keep going**.
5. On the closing screen press **Show your teacher**: item 2 is the exit question, the skill is under "Recheck", and
   "Details" has one clause for the session.

## Six improvements, Part 3: Regents practice (November 13, 2026; branch `step-q-regents`, on Part 2's branch)

The third of the four pull requests. It sits on Part 2's branch (`step-p-review-session`), so merge Part 1 (PR #54),
then Part 2, then this one; Part 4 (page size, screen readers, the coach check, `step-r-quality`) sits on this one. The
commits: the build (`ff6d1ab`), a merge of Part 2 as it stood then (`44bc017`), the fixes from the review before the PR
(`8a64b83`) and these docs. Part 2's own last three commits (its review fixes, its docs and one steadier browser check)
are not in that merge, so they are not in this branch yet: they come in when Part 2's branch is merged in again. No
dependency, no math.js change, no workflow change, no new skill node, nothing new stored or sent, and the save code is
the same. `docs/regents-practice.md` is the page for a teacher: every rule, every number and where each comes from.

**What a student sees**

- **The way in.** Once 8 skills are done, a **Regents practice** button sits under the "Regents ready" bar on the
  skill tree tab. It shows the real number of questions ("9 questions", never minutes) and the line "Questions like the
  ones on the Regents. Nothing is timed." Beside it is a switch, **Mix in every topic**. Without it a set draws only
  from skills she has finished or is working on. When those give fewer than 5 questions the set mixes in every topic by
  itself and says so in one kind line; with 5 to 8 it stays her own and says how many there are.
- **The set** runs on the Practice tab in its own panel, in place of "Pick a problem": 6 multiple-choice questions (2
  credits each), 2 two-credit questions and 1 four-credit question where she shows work. That is 9 questions and 20
  credits. Every third set has a six-credit question in place of the four-credit one (22 credits). Every set has at
  least one question done on the grid. The topics follow the exam's own mix. There is no timer. Every question is our
  own; nothing is copied from a released exam.
- **Multiple choice**: the question and four choices as buttons. A right first pick says "That's it! On the Regents,
  this earns 2 credits." A pick that is not right names the slip behind that choice ("That choice comes from a slip
  with a negative sign."), asks that mistake's guiding question and says "Look again and choose another answer."; only
  that choice goes off. A right pick on a later try says that on the Regents only the first choice counts. The right
  choice is never marked before she picks it.
- **Shown work**: the usual sheet (or the grid), checked line by line as always, with every usual hint. After each
  Check a box, "How this would earn credit", says one sentence, for example "On the Regents, this would earn 1 of 2
  credits. Fix line 3 to earn both.", "On the Regents, an answer with no work earns 1 of 2 credits. Show your steps to
  earn more." or "On the Regents, your work before line 5 would earn 4 of 5 credits. Fix line 5 to earn more." It
  never says 0 ("Fix line 1 first. On the Regents, each correct step can earn credit."), and never a scale score.
- **"Your teacher checks this"**: an explanation, a "how you know" or a label is credit the app cannot check. It is
  shown apart ("Your teacher checks this: your explanation. Write it on paper; it is worth 1 more credit.") and is never counted as
  earned or lost, so a six-credit question reads "of 5 credits".
- **"A teacher would decide"**: when a line has a slip and the app cannot follow the rest of the work (two letters, a
  graph, a list of data), the work above that line keeps the credit it had reached. Only when it had reached none does
  she read "Line 2 has a slip. On the Regents, a teacher would decide the credit for the rest."
- **Calculator questions** (rounded roots, the correlation coefficient r, a sample standard deviation) say "This is a
  calculator question. The answer line alone earns full credit." Every question shows one line: "You can use a graphing
  calculator, like on the Regents. If you don't have one, ask your teacher."
- **The formula sheet**: a toggle above every question (closed at first on a screen narrower than 600 px) and in the
  toolbox on the tree tab. It is our own layout of the 23 formulas and facts on NYSED's reference sheet, in English and
  Spanish, with a link to NYSED's Algebra I page.
- **"Stop for now"** keeps her place and the lines she typed for the visit; the button under the bar then shows
  "Question 4 of 9" and takes her back. A "Today's session" started meanwhile leaves the set waiting at its question.
- **The end screen**, in this order: the questions that earned credit; the skills to practice, each opening on the
  tree; "You earned 8 of 20 credits. On recent Regents, about 1 in 3 credits was enough to pass." and "Partial work
  earns credits too. Write what you can on every part."; then credits by part behind **See credits by part**. Then
  "Try another set" or "Back to practice".
- **Counting.** A right first pick counts like a problem a guess could answer does today: toward finishing a skill
  only when the first check of the visit was right. Shown work counts like the same work on a practice problem, hints
  included. Credits are only words on the screen: nothing is ever taken away.

**What the teacher sees** (English only, on the student's own screen, for this visit)

- **The short card does not change**: still five items or fewer (checked at 320 px with a review, a solved problem,
  Find the mistake, a Regents set and a session all used in one visit).
- **Under "Details"**, one clause: "Regents practice, set 1: 9 of 9 questions tried (Part I: 6 of 6 tried, 8 of 12
  credits; Part II: 2 of 2 tried, 3 of 4 credits; Part III: 1 of 1 tried, 4 of 4 credits); 15 of 20 credits, 75% next
  to about 35% to pass (rough guide from one short set); skills behind the missed credits: ….".
- **The tutor view** has one line per set and one row per question: its part, skill, kind (multiple choice and whether
  the first pick was right; shown work, on the grid, calculator, a piece for the teacher, "a teacher would decide"),
  the tries, the credits and the mistakes named.
- **Class totals** count a Regents question as "custom", like a problem a student typed: finished or not, and which
  mistake types came up. Nothing else is sent.

**The rules**

- The math engine decides everything: the right choice, each other choice (kept only when the engine flags it and
  names the very mistake it is listed under), every line of shown work, and so every credit.
- Credit follows the General Rules of NYSED's June 2026 Rating Guide: full credit for correct, finished, shown work;
  1 credit off for each computational, rounding or graphing error (at most 2 off on 4 credits, 3 off on 6); half
  credit for one conceptual error; 1 credit for a right answer with no work; and each question's own rubric for correct
  work that stops early. Every mistake in the catalog carries one of the four error types (`errorType`).
- Copying the question is not work, and neither is writing a line twice. A right answer that the question says to
  round and that was left unrounded is one rounding error.
- Only a right FIRST pick earns a multiple-choice question's credits, as on the exam. A shown-work question keeps the
  most credits any of her checks showed.
- A question's hidden text is never on the page: for 174 multiple-choice questions it is engine markup that holds the
  key. A browser check looks through every word, label and attribute before each pick for a key, a mistake id or a
  question id.
- Never a scale score, never "0", never "wrong", and never minutes on a button or title.
- Nothing is stored and nothing new is sent. A set, its credits and the teacher rows live in the page's memory for the
  visit. `docs/privacy/privacy-review.md` has the paragraph.

**Where the numbers live**

- `src/tree-config.js`, section `regents`: when the button shows (`minDone` 8), the set (`set`: 6 multiple choice, 2
  two-credit, 1 four-credit, a six-credit one every 3rd set, at least 1 grid question, fewer than 5 questions mixes in
  every topic, which skill states a set draws from), `timer` (false), `examPaceMinutes` (45, for the teacher doc only),
  `sheetClosedBelowPx` (600), the credit rules (`credit`), the error types, the pieces a teacher checks, and the pass
  line with its six charts (`passLine`: 65 on the scale, of 82, the share 35, "about 1 in 3").
- `src/tree-config.js`, `game.regents` (unchanged): the category ranges whose midpoints a set's topics follow.
- `src/problems.js`: `errorType` on each of the 73 mistakes. `data/regents-items.json`: the 538 questions (written by
  `node scripts/regents-gen.js`; never edited by hand). `data/regents-reference.json`: the formula sheet.

**The numbers**

- **Questions: 538 from 177 templates.** By part, with Number / Algebra / Functions / Statistics: multiple choice 370
  (18 / 187 / 123 / 42), two-credit 108 (9 / 50 / 31 / 18), four-credit 47 (2 / 27 / 12 / 6), six-credit 13 (0 / 9 /
  4 / 0). 36 are done on the grid and 12 are calculator questions. 114 of the 118 Algebra I skills have at least three
  multiple-choice questions.
- **Wrong choices: 1,110, each named as a catalog mistake.** For 196 questions (588 choices) the engine's own
  detectors name the slip. For the other 174, "questions in words" (522 choices: "Which inequality models the
  story?"), the name is the template's. 150 of those also carry an ordinary problem the engine works behind the
  question; 24 are pure meaning questions. Whether these 174 stay is the owner's call.
- **Pass line**, read from the six conversion charts of 2025 and 2026: the fewest raw credits of 82 that convert to 65
  are 29, 29, 29, 28 (January 2026), 29, 29. The app says "about 1 in 3" and the teacher card says 35%.
- **Error types**: 20 computational, 48 conceptual, 1 rounding, 4 graphing; 16 rows are marked "please confirm".
- **A set's topics** over 3,000 sets (1,000 seeds, sets 1 to 3): Number 6.1%, Algebra 53.3%, Functions 30.5%,
  Statistics 10.0% of the questions, next to the midpoints 7.0 / 54.2 / 27.9 / 10.9. Every set had 9 questions and
  one on the grid.
- **Page size** (`dist/standalone.html`): 4,083.3 KB → 4,653.0 KB raw (4,181,255 → 4,764,641 bytes), 1,027.1 KB →
  1,116.0 KB gzipped. The questions are 445 KB of that (54 KB gzipped). Part 4 is where the page gets smaller.
- **Tests**: `npm run check` all pass. Browser checks 1,950 → 2,156 (the Regents section 192, the session and a set
  side by side 14). New Node suites: `test/regents.js` (1,984 checks) and `test/regents-items.js` (20,706). Wording
  40,204 → 45,439 checks (9,657 → 11,385 strings: the `rg-` words, the formula sheet and every question's words).

**Sources.** Read from www.nysedregents.org/algebraone: the June 2026 Rating Guide (the General Rules on page 3 and
every rubric), the August 2026 Rating Guide (the same patterns), the June 2026 exam booklet (the format and the
reference sheet only; no question was copied or adapted), the June 2026 scoring key, and the six conversion charts of
January, June and August 2025 and 2026. NYSED's 2023 Educator Guide (35 questions, 82 credits, the four parts, the
category ranges) is on www.nysed.gov, which could not be reached, so those figures are **as quoted in the owner's
prompt, not yet checked against NYSED**. What could be read agrees with them: the booklet says "four parts, with a
total of 35 questions" and prints 48 + 12 + 16 + 6 credits, every chart runs to 82, and both Rating Guides' standards
maps fall inside the category ranges.

**The review before the PR.** Three reviewers who did not build the part went through it, and a second reviewer tried
to refute each finding. Of 19 findings, 14 held up and all are fixed in one commit (`8a64b83`), each with checks that
fail on the old code; 47 of the 538 questions changed (2 replaced). The ones a student would have met: copying the
question and writing the answer read "all 4 credits"; a six-credit question's credit depended on how often "Write this
line" was pressed; typing "8 crates" under finished work lost credit; one slip on the last line of a system or a graph
threw away the credit already reached; a power in a question was announced as "52x" by a screen reader; 39 wrong
choices asked a guiding question that did not fit; Spanish said "de el problema"; the grid question was nearly always
the four-credit one, from the same few questions. Five findings were judged not to be defects and left alone: a slip
corrected on the next line counts as two errors (the documented rule; the Rating Guide does not settle it the other
way); three or four sentences at once after a pick (the page's usual pattern, and the pieces the spec asks for); some
guiding questions say "You added…" to a student who only picked a choice (wording taste); the set's small title line is
4.13 to 1 on white (the page's shared style, not Part 3's); and the teacher's percent counts only the questions tried
(on purpose, and labeled "rough guide from one short set").

**Set aside, and open for the owner or a teacher**

- **The Educator Guide** has not been read (www.nysed.gov unreachable, also on November 13). Its figures stay marked
  as quoted in the prompt. For the `game.regents` ranges this means: consistent with both 2026 Rating Guides' standards
  maps, not yet read from the guide itself.
- **The 174 questions in words** name their wrong choices by the template, not by the engine's detectors. Dropping
  them would leave 196 multiple-choice questions and about 45 skills without one. The owner's call.
- **The error-type table** is our reading of three examples in the Rating Guide; a teacher should confirm the 16
  marked rows (`errorType` in `src/problems.js`, one word each). The rubric steps of the 4- and 6-credit questions and
  the levels for "graphs with no equation written" (1, 2, 3) are our reading too.
- **The grid marks points and draws no lines**, so on a six-credit question a student does not see her two lines
  cross. The note says "Mark two points on each line, then the point where they cross." Drawing lines is a change to
  the grid tool, not made here.
- **Stricter than a rater** on systems, graphs, data lists, formulas with several letters and function notation: "one
  error, the rest following" cannot be counted there, so a slip keeps only the rubric step already reached. On a
  question with a teacher's piece, any line typed under finished work is left to the teacher, a mistaken conclusion
  included. The app cannot see whether "algebraically" was followed.
- **Hints on shown work**, the full worked solution included, are available in a set, and the credit sentence follows
  the sheet whatever help was used (progress toward done still counts it as help). The owner's call.
- **Who gets a full set.** A question's main skill is always an Algebra I skill, so a student whose 8 done skills are
  mostly Ground work gets the every-topic mix. Letting a set also draw from open skills is one word in the config.
- **Read aloud and the tappable math words** are not on multiple-choice questions (they are on shown-work ones).
- **No question yet** for explaining the steps of a solution (AI-A.REI.1a) or for "rational or irrational" (AI-N.RN.3b);
  no multiple choice for two-way tables; no "find the regression equation"; no question that shows a picture to read.
  The full list by standard is "Clusters with no template yet" in `docs/regents-practice.md`.
- **Topics lean a little toward Functions** in the shown-work places, because most grid questions are there. More grid
  templates in Algebra would even that out.
- **One of Part 2's browser checks** (the session's last question keeping its math words) can fail by chance on this
  branch, depending on which problem the visit draws. Part 2's branch already fixes it (`99140ef`); it comes in with the
  merge of Part 2.
- Nothing hit a hard stop: no dependency, no math.js change, no workflow change, nothing stored or sent, no new skill.

**Files.** New: `src/regents.js`, `data/regents-items.json`, `data/regents-reference.json`, `scripts/regents-gen.js`,
`scripts/regents-templates.js` and its four `-algebra`, `-functions`, `-number-stats`, `-work` files,
`scripts/regents-exam-fingerprint.js`, `test/regents.js`, `test/regents-items.js`,
`test/regents-exam-fingerprint.json`, `docs/regents-practice.md`. Changed: `src/app.js` (the section "Regents
practice" and one-line hooks), `src/problems.js` (`errorType`), `src/tree-config.js` (the `regents` section),
`src/strings.js` (77 new strings in each language), `src/style.css`, `src/shell.html`, `src/examples.js` (one Spanish
line), `build.js`, `package.json` (the `test` script only), `test/e2e.js` (sections 4aa `E2E_ONLY=regents` and 4ab
`both`), `test/wording.js`, `test/size-budget.json`, the docs and `dist/`.

**Check by hand**

1. Get 8 skills done. The quick way: on the skill tree tab, type the save code `0H7G-0050-0000-043T-6J24-1RGY-G8J8-FC`
   under "Have a save code? Type it here." and press **Load my tree** (it marks 8 Algebra I skills done). Then
   press **Regents practice** under the "Regents ready" bar.
2. On a multiple-choice question, pick a choice that is not right and read the question it shows. Does it fit?
3. On a two-credit question, write the work with one slip and the rest following from it, press Check and read "How
   this would earn credit".
4. On a phone, press **Show the formula sheet**. Does it fit, and can you still see the question?
5. Finish a set and open **See credits by part**. Then press "Show your teacher" and open **Details**.

## Six improvements, Part 4: a smaller page, screen readers and the coach check (November 13, 2026; branch `step-r-quality`, on Part 3's branch)

The last of the four pull requests. It was built on Part 3's branch (`step-q-regents`) and its pull request was opened
against `main` and merged as PR #57. Part 3 was merged as PR #56 before this pull request was opened, so it shows only Part 4. The commits: the coach check (`c278620`), the page size (`2b1d2b9`), two merges that bring in the
finished Part 3 (`b77d35c`, `c245b74`), the screen readers (`877d39b`), the fixes from the review before the PR
(`f5bf3f8`) and these docs. No dependency, no math.js change, no workflow change, no new skill node, nothing new stored
or sent, and the save code is the same. Three pages are written for the owner: `docs/page-size.md`,
`docs/screen-reader-checklist.md` and, after the owner's own run, `docs/coach-eval.md`.

**What a student sees**

- **The same page, smaller and faster.** No feature was taken out. The file went from 4,633.7 KB to 2,694.7 KB, and
  from 1,113.0 KB to 889.7 KB as a web server that compresses sends it. On a slow phone connection, **Check my work**
  can be used after 6.6 s from our own server, where it took 25.8 s before (the server used to send the page
  uncompressed). The page's frame (title, tabs, the work panel) is on screen after about 1.2 s (1.4 s before), and the
  app starts inside it when the rest of the file has arrived.
- **A plain message on a browser that is too old**, never a blank page: "This browser is too old for this page. Please
  open the page in a newer Chrome, Edge, Firefox or Safari." If the page's data does not unpack for any other reason:
  "The page did not finish loading. Please load it again." Both are in Spanish too. The devices most likely to see the
  first one are iPhones and iPads that cannot go past iOS 15 and school computers held on an old Firefox.
- **A student who listens to the page with a screen reader** now hears each line's status when its text box has the
  focus ("Take another look at line 1, at 2."), and "Not checked yet" on every line once the work is edited after a
  check, as the dimmed mark shows to the eye. A status is no longer read twice, the math keys under an answer box are
  named for what they do ("Insert a math symbol"), and no heading skips a level.

**What the owner can now run**

- **The AI coach quality check.** `npm run build`, then `node --env-file=.env scripts/coach-eval.js` (or with the key
  in the shell: `ANTHROPIC_API_KEY=... node scripts/coach-eval.js`). It sends 60 hand-written slips (all 11 units, 30
  in English and 30 in Spanish, no student's work) through the real page and the real coach, scores each first hint on
  seven checks and writes `docs/coach-eval.md`. With no key it prints one line and does nothing.
  `node scripts/coach-eval.js --dry-run` tries the whole path with made-up replies and never writes that file. The
  README's "Checking the AI coach" has every option.
- **What the page is made of and how fast it loads:** `node scripts/size-report.js` and `node scripts/load-time.js`
  (five cold loads each way on the slow profile, about 2 minutes; use a quiet computer).
- **The screen-reader snapshots alone:** `E2E_ONLY=aria node test/e2e.js` (about 15 seconds).

**What a person must do** (none of this can be done by a test)

1. **Run the screen-reader checklist** (`docs/screen-reader-checklist.md`, about 30 minutes): once with NVDA on Windows
   and once with VoiceOver on an iPhone or a Mac, and send back what its last section asks for. Nobody has run it. Its
   key and gesture tables were written from memory and not tried on a device.
2. **Run the coach check with a key**, read `docs/coach-eval.md` (the misses first: four of the seven checks are rough)
   and commit that file. The real coach has never been through this check. The cost of a run is not known here: the
   report gives the tokens and the sum to do with the model's price.
3. **Try an old device** (an iPad or iPhone that stopped at iOS 15, an old Chromebook): the app or the plain message,
   never a blank page. And open the page on a real phone on a weak connection. The browser versions in the README's
   "Browser support" table are from memory: check them against MDN before quoting them to a school.

**The rules** (for whoever changes the page next)

- **A new data file for the page** goes into the list in `scripts/page-data.js`, never into a `<script>` as plain
  text. The build packs it (gzip, as base64 text) and `src/boot.js` unpacks it in the browser before any module runs.
  Nothing is fetched: the page is still one file plus the math.js line.
- **The page's code is not compressed and not minified**, and nothing ever turns text into code. Only comments are
  taken out, and only when the JavaScript engine compiles the result to the very same program, file by file.
- **The size is recorded.** `npm test` fails when the page grows more than 50 KB past the recorded size, and when
  `docs/page-size.md` or the README no longer quotes the recorded size. A commit that grows the page on purpose runs
  `node test/size.js --record` and updates both.
- **What a screen reader hears is recorded.** A commit that changes it on purpose re-records the snapshots
  (`ARIA_UPDATE=1 E2E_ONLY=aria node test/e2e.js`), reads the changed files and says so in its message. Nobody
  re-records to make a failure go away. A new control needs a name in words, a new status needs words, and a new
  heading must not skip a level.
- **`docs/coach-eval.md` is written only by a real run.** A dry run refuses to write it, and a run that is stopped
  halfway or whose key is refused writes nothing. The check uses only its own hand-written slips, never `test/real/`.
  The script only looks at whether the key is set; the browser it opens is started without it.

**Where the numbers live**

- `test/size-budget.json`: the recorded size (2,759,368 bytes raw, 911,065 gzipped), the 50 KB allowance and the
  1,800 KB target.
- `scripts/load-time.js`, at its top: the slow profile (1.6 Mbps down, 750 kbps up, 563 ms of delay per request, the
  processor slowed 4 times) and five loads each way.
- `scripts/page-data.js`: the 13 data pieces the page carries.
- `scripts/coach-eval.js` and `scripts/coach-eval-score.js`, at their tops: a hint of at most 600 characters (the
  page's own limit in `aiHint()`: change both together) and two sentences, 3.5 characters per token for the size of a
  run, 20 seconds per step, at most 8 slips at a time; the banned words and the word list per mistake.
- `test/e2e.js`, `ARIA_FIX`: the fixed run of random numbers and the fixed date (November 10, 2026) the snapshots are
  recorded with.
- No number of Part 4 is in the page's config files: nothing in it changes how the app behaves for a student.

**The numbers**

- **Size** (`dist/standalone.html`, 1 KB = 1,024 bytes): 4,633.7 KB → 2,694.7 KB raw, 1,113.0 KB → 889.7 KB gzipped.
  The target of 1,800 KB is **not met**, by 895 KB. ("Before" is the page as Part 4's work found it. Part 3's review
  fixes came in afterwards: Part 3's finished page is 4,662.1 KB and 1,119.1 KB.)
- **Load time** (Chromium, the slow profile above, the median of five cold loads with the range, measured on
  November 13 on a computer doing nothing else): Check usable after 25.8 s (25.7 to 25.8) → 6.6 s (6.6 to 6.7)
  from our own server; from a host that compresses 7.7 s (7.7 to 7.7) → 6.6 s; from a host that does not
  25.8 s → 15.9 s (15.8 to 15.9). The target of 3 seconds is **not met**, by 3.6 s.
- **Where the bytes are now:** the page's own code 2,164.7 KB (80%), the packed data 377.3 KB (14%; 1,713.2 KB
  unpacked), styles 140.4 KB, the HTML frame 11.9 KB. The biggest pieces are `engine.js` 597.5 KB, `app.js` 490.3 KB
  and `strings.js` 236.0 KB.
- **Why the targets are missed:** the code alone is bigger than the size target, and on this connection 3 seconds is
  room for about 390 KB in all, of which math.js is 172 KB. `docs/page-size.md` lists the next steps with what each
  costs: packing the code too (about 1,290 KB, but the browser would have to turn text into code, which the
  engineering review said not to do), a minifier (about 1,650 to 1,750 KB, a new build dependency), starting the app
  before all the data has arrived (several days of work), and letting the browser keep the page between visits (a few
  lines in the server). Each is the owner's call.
- **Screen readers:** 22 snapshots over 8 flows, each the same on five runs in a row; 7 things fixed on the page while
  reading them; 5 left for a design decision; a checklist of about 70 steps with 207 quoted phrases, each checked
  against the page's own words.
- **The coach check:** 60 slips (foundations 8, number 4, expressions 7, linear equations 8, systems 5, functions 5,
  linear functions 4, exponential 4, sequences 3, quadratics 8, statistics 4; 30 English, 30 Spanish; 40 different
  mistakes), one of them `3x + 5x + 4 = 20 → 2x + 4 = 20`. The dry run through the built page (made-up replies, so
  it says nothing about the real coach): all 60 slips typed, checked and hinted; 46 of 60 hints passed all seven
  checks, and the other 14 are replies written to miss a check on purpose (one per check per language); the page's
  own guard refused 2; none was left without a reply. One real run is 60 calls to the model for hints, about 114,000
  tokens sent (about 1,900 per hint: the prompt carries the list of mistakes) and about 2,200 received, counted from
  the prompts the page wrote at 3.5 characters per token. The price is not in the repo.
- **Tests:** `npm run check` all pass. Browser checks 2,202 → 2,333 (the page's start and size 61, screen readers
  70). New Node suites: `test/build.js` (237 checks) and `test/coach-eval.js` (1,785). Coach server 80 → 96; the size
  test 5 → 9 checks; wording 45,439 → 45,455 checks (11,385 → 11,389 strings: the two messages in both languages);
  Spanish strings translated 3,091 → 3,093. "Before" is Part 3's finished branch.

**The review before the PR.** Three reviewers who did not build the part went through it, and a second reviewer tried
to refute each finding. Of 19 findings, 15 held up; two of those were the same one, and all are fixed in one commit
(`f5bf3f8`), each with a check that fails on the old code or the old docs. The ones a student or the owner would have
met: after a flagged line was edited, its text box still told a screen reader "Take another look at line 1, at 3" while
the eye saw the flag withdrawn; page data damaged in one particular way showed "This browser is too old" instead of
"load it again"; stopping the coach check with Ctrl-C still wrote a report that looked like a finished run, and a run
with a refused key wrote one whose headline counted missing replies as hints that did not pass; a hint that hands over
the corrected line and ends in "…, right?" passes all seven checks (the report now counts and lists these for a person
to read); good hints whose question was not the very last thing were marked as misses; the usual Spanish ways to say
"wrong" ("te equivocaste", "está mal") were not caught; the API key was in the environment of the browser the script
starts, which does not need it; no snapshot was taken on a page with a voice, so no "Read … aloud" button was in any
of them; four steps of the checklist could not be followed as written; and `docs/page-size.md` and the README quoted
sizes the page no longer had. Four findings were judged not to be defects of this part and left alone: pressing a
topic tab by keyboard drops the focus to the page body (true, older than Part 4), the Practice tab has no `main`
landmark (the same), the hint ladder is recorded for its first two rungs only, and snapshots that hold generated
content will need a re-record when that content changes (what recording them means).

**Set aside, and open for the owner or a teacher**

- **Neither target is met.** 2,694.7 KB against 1,800 KB, and 6.6 s against 3 seconds. No feature was cut to get
  closer, as the brief asked. The next steps and their costs are the table in `docs/page-size.md`.
- **Nobody has run the screen-reader checklist**, and the snapshots prove names, kinds and order, not how the page
  sounds. They are recorded with the built-in hints, not the AI coach's replies, in English at 1280 px.
- **Five things a screen reader hears need a design decision** (listed at the end of the checklist): a region on the
  skill tree reads its hardest skill first; a worked example reads its "Move" and "Why" tags into the sentence; in
  Regents practice and "Find the mistake" a piece of feedback can be heard twice when reading down the page; negative
  numbers in a skill's sentence are written with a hyphen; "Details" and "See credits by part" are announced each
  screen reader's own way. Also noted and not changed: check marks drawn by the styles on a few pressed buttons may be
  read as "check mark"; a topic tab pressed by keyboard loses the focus; the Practice tab has no `main` landmark.
- **The coach check has never met the real coach**, and four of its seven checks are rough: "is about the engine's
  mistake" looks for a few expected words; "asks a question" looks for a question mark that ends a sentence; "does not
  give the answer away" is the page's own guard, which looks for the final answer only; "names lines by number" passes
  a hint that points at no line and misses "your second step" and "this line". The report says so beside the numbers.
- **Banned words in the check are stricter than the coach's prompt.** "test", "score", "nota" and "prueba" are flagged
  in every sense ("test a point", "notice", "try"), and the prompt in `hintPrompt()` does not forbid them today. If the
  coach should be held to them, the prompt has to say so: the owner's call, and a change to `src/app.js` not made here.
- **Only hint 1 is checked**, one call per slip. The later hints, the worked examples and photo reading are not.
- **The server sends the whole page again on every visit.** A few lines (an `ETag`) would make a return visit take
  about a second. Not done: it was not in this step.
- **Left in on purpose:** 14 KB of comments in the style sheets and the code's leading blanks (about 159 KB). The
  teacher page, the pictures dev page and the tree explorer page are built as before.
- **A real run's error paths** (timeout, refused, rate limit from the model's service) are tested with a stand-in on
  this computer, never against the real service. The check that the browser does not carry the key runs on Linux only.
- Nothing hit a hard stop: no dependency, no math.js change, no workflow change, nothing stored or sent, no new skill.

**Files.** New: `src/boot.js`, `scripts/page-data.js`, `scripts/strip-comments.js`, `scripts/size-report.js`,
`scripts/load-time.js`, `scripts/coach-eval.js`, `scripts/coach-eval-score.js`, `scripts/coach-eval-slips.json`,
`scripts/coach-eval-mock.json`, `test/build.js`, `test/coach-eval.js`, `test/aria/` (22 files), `docs/page-size.md`,
`docs/screen-reader-checklist.md`. Changed: `build.js` (packs the data, wraps the modules, takes the comments out),
`server/index.js` (gzip), `src/app.js` (a line's status for a screen reader and the five other fixes), `src/shell.html`,
`src/strings.js` (2 new strings in each language), `src/style.css`, `package.json` (the `test` script only),
`test/e2e.js` (sections `E2E_ONLY=size` and 4ac `aria`), `test/server.js`, `test/size.js`, `test/size-budget.json`, the
docs and `dist/`.

**Check by hand**

1. Open the page on a phone on a weak connection. Does the frame appear quickly, and does the app start in it without
   a jump?
2. Open it on the oldest device around (an iPad or iPhone that stopped at iOS 15, an old Chromebook): the app, or the
   plain message, never a blank page.
3. Run the first two flows of `docs/screen-reader-checklist.md` (type a problem and check it; the hint ladder), about
   6 minutes with NVDA or VoiceOver.
4. Run `node scripts/coach-eval.js --dry-run` and open the report it names: this is what the real one will look like.
5. Run the real coach check with a key, read `docs/coach-eval.md` (the misses first) and commit it.

## Planned next work (from `docs/starter-issues.md`)

- **#11 Engine gaps:** done in steps 9a and 9b, and rounded answers since Algebra 1 plan Part 3:
  - Rounded answers: done in Algebra 1 plan Part 3, item 9 (a problem that says "round to the nearest …" accepts an answer within half of that place).
  - Smaller gaps found during 9a and 9b are listed under #11 in `docs/starter-issues.md`.
- **#8 Mastery estimates by skill, with the AI tutor.** A per-visit, in-page estimate (nothing stored), shown in the teacher view and used to suggest the next problem. The owner deferred the AI tutor to later.
- **#9 Skills for problems a student types.** Done in Step 10 (PR #25).
- **#10 Real-work test set by skill.** Agreement numbers broken down per skill.
- **#12 Spanish skill descriptions:** done in T6 (`data/skills-es.json`).
- **#13 Practice problems for the 52 partial skills:** done for every skill the engine can read (part 2, section 5); since Part 4 every one of the 141 skills has practice problems, check-up items and worked examples.

**Also waiting:**
- The teacher's feedback on the app.
- A teacher review of `docs/skill-map-review.md`.
- More real (anonymized) student work for `test/real/`.
- After Part 4 of the six improvements: a person's run of `docs/screen-reader-checklist.md`, the owner's run of the AI coach quality check (which writes `docs/coach-eval.md`), a try on an old device, and the owner's decision on the page's size and speed targets (`docs/page-size.md`).

## Suggested prompt for the next session

> I'm continuing the Algebra Step Checker project (repo: samuelklubok-star/Algebra-1-Student-Helper-Prototype). Read `CLAUDE.md`, `README.md`, `docs/handoff.md` and `docs/starter-issues.md` first, and follow every rule in `CLAUDE.md`. Steps 0-10, the visual-models track (V1-V5), the skill-tree track (T1-T6) and the quick check-up are merged; the "six improvements" are four pull requests (Part 1 is merged as PR #54; Parts 2 and 3 are merged as PR #56; Part 4 is merged as PR #57): the November review's fixes are merged (#58 to #72), and the friendly look is one pull request from `step-t-friendly-look` (see its section at the end of `docs/handoff.md`, with the owner's open questions); check what has been merged since before starting anything new, and whether the screen-reader checklist and the AI coach quality check have been run ("Left for a person after Part 4" in `docs/handoff.md`). [Paste any feedback from the presentation or the teacher here.] Propose the next step (the owner's open reviews in "The skill tree track", the checks only a person can do in "Left for a person after Part 4", or starter issues #8 and #10): what it covers and any decision you need from me. Work on one branch with one pull request, run `npm run check` before opening it, and write the PR description in plain words.

## The November review and its fixes (November 18 and 19, 2026; 14 stacked pull requests #58 to #71)

**What was asked:** review everything (16 areas, one reviewer each, on the code and the running page, every finding verified by a second reviewer or dropped), write the findings up for the owner in plain words, then fix every "Fix now" item without waiting, grouped into stacked pull requests by area, one commit per finding, with the hard stops set aside for the owner (a dependency, the math.js version, the workflows, a size or speed target, cutting a feature, anything stored or sent about a student, a test's expected result changed to make it pass, the done rule, the check-up rules, the Regents rules, Today's session's numbers, republishing, anything that needs a key, an account or a cost).

**What was done:**

- The baseline: a clean checkout of `main` at cfbf2c5 built and passed `npm run check` (every Node suite, 2,333 browser checks).
- The review: 306 findings after verification and dedup (areas 13, speed and size, and 15, test flakiness, were not reviewed on the shared machine; see below). `docs/review-2026-11.md` holds the ten that matter most and the ranked lists; the two `-details` files hold every item in full. Since the last pull request of the stack, each item carries its status (fixed in which pull request, or open with the reason).
- The fixes, as 14 stacked draft pull requests (each on the one before it; merge them in this order, oldest first):
  1. #58 `step-s-review-doc`: the review document (on `main`)
  2. #59 `step-t-verdicts`: verdicts the engine got wrong (on #58)
  3. #60 `step-u-slips`: slips the engine misnamed (on #59)
  4. #61 `step-v-engine2`: more engine fixes (reading problems, functions, data, graphs) (on #60)
  5. #62 `step-w-hints`: hints that gave the answer away (on #61)
  6. #64 `step-x-words`: the words students read, English and Spanish (on #62)
  7. #63 `step-y-a11y`: accessibility (on #64)
  8. #65 `step-z-look`: look and feel on phones and laptops (on #63)
  9. #66 `step-za-teachers`: the teacher's card, the tutor view and the class dashboard (on #65)
  10. #67 `step-zb-errors`: errors, edge cases and the server (on #66)
  11. #68 `step-zc-students`: how a student moves through the app (on #67)
  12. #69 `step-zd-content`: the problems, examples and Regents questions (on #68)
  13. #70 `step-ze-code`: code health and test gaps (on #69)
  14. #71 `step-zf-docs`: the docs, and the review's status (on #70)
- Every engine fix has a new case in `test/cases.js` that failed before it and passes after; every page fix has a check in `test/e2e.js` (one `E2E_ONLY=fixes-…` section per group) or a screen-reader snapshot re-recorded on purpose and named in its commit; content changed only through the generators. An independent skeptic read each group's whole diff and its confirmed issues were fixed before the pull request was opened. `npm run check` passed on the head of every pull request (not on every commit: 19 to 24 minutes a run).
- The AI coach's leak guard only got stricter (hundreds of new leak rows in `test/cases.js`; look-alike rows prove fair hints still pass).
- Tests whose expected result changed: only where a fix changed the behaviour on purpose, each named in its pull request under "Tests whose expected result changed on purpose" (the page's size budget was re-recorded twice, at #62 and #69, because the fixes grew the page past the 50 KB allowance; the 1,800 KB target is unchanged and still not met).

**Needs the owner's decision** (each is also at the end of its pull request):

1. **The page's size budget** was re-recorded at #62 (2,751.5 KB) and #69 (2,804.7 KB raw, 920.2 KB gzipped). The growth is the fixes themselves, nothing new inlined. Recommended: accept; or say which fixes to drop.
2. **Finding 5c-8** (#60): a flip of an inequality with no negative is still named "Didn't flip after multiplying or dividing by a negative". The fix would rename two Regents templates' planted slip and change one item's credit. Recommended: add a separate catalog mistake ("flipped with no negative", conceptual) so the page hint is fixed and the Regents credit stays.
3. **Finding 3-3** (#68): the XP under "You solved it" never adds up to the tree's number (+2 for the first Check and +10 per fixed line are paid in silence). The fix changes the rewards' tested words ("no total line" on a clean solve) and was taken back out; the patch is kept. Recommended: allow the changed expectation and apply the patch in a small follow-up.
4. **Explore mode's tap boxes** now have a 44 px minimum (#65, an existing `test/pictures.js` expectation changed, the old one kept as a case with the minimum at 0). Please confirm.
5. **The Regents formula sheet** now comes after the question and its buttons (#65); on a shown-work question it sits under the work and the feedback. You may prefer another place.
6. **The teacher's record** no longer gets a slip typed over the sample work without pressing Clear (#66, the rule the class totals already use). Say if you want those slips recorded.
7. **Finding 4b-3** (#68): a "solve for x" answer typed without "x =" gets one more try in the check-ups and the unlock check ("Almost there. Start with the letter, like x = and then your answer."). No question, cap, credit or done rule changed, but if you read the check-up rules broadly it is yours to confirm.

**Left for a person** (no test can do these): run `docs/screen-reader-checklist.md` with NVDA and VoiceOver; run the AI coach quality check with a key (`node scripts/coach-eval.js`, writes `docs/coach-eval.md`); a Spanish-speaking teacher reads the new Spanish lines (listed in #64); a teacher confirms the error types marked "please confirm" in `docs/regents-practice.md`; republish the apps after the merge.

**Open items** (small, each named in its pull request): Spanish "y y" (the conjunction before the letter y) in 28 pool problems and 17 check-up items (the templates need "e y" and a regeneration); "Find the mistake" lines show "o" but their screen-reader label still says "or"; a refused cross-site POST (403) logs the path as typed; the engine's `valueLeak` was not tightened ("x = ±3" in a system or vertex hint); the engine's VERSION stays 0.13.0; three example cards and the session's "same problem" test keep their own code (merging them would change what the page shows).

**Areas 13 and 15:** Area 13 (speed and size) was measured once on a quiet machine at the end of the stack, on the docs head: the student page is 2,799.0 KB raw and 919.2 KB gzipped (2,694.7 KB and 889.7 KB on `main` before the review; the growth is the fixes themselves, nothing new inlined). Five cold loads on a slow phone connection (1.6 Mbps, 563 ms delay, processor slowed 4 times) make Check usable after 6.9 s with gzip on (6.6 s before the review) and 16.5 s with no compression; the frame is on screen after 1.3 s either way. The 1,800 KB and 3 s targets are unchanged and not met (by 999 KB and 3.9 s); `docs/page-size.md` says what each next step would cost. No finding was written for it. Area 15 (test flakiness) was not reviewed as its own area; instead, over this round the full check (`npm run check`) ran 29 times on 14 heads and the whole browser suite 4 more times. Every failure had a cause that was fixed at its step (stale expectations after a deliberate change, two slips in rewritten checks, a merge that dropped a fixed wording). One check failed once without a cause in the code: `test/coach-eval.js`'s scan of the browser's processes for the key, while another test run shared the machine; it passed on every run on a quiet machine. Nothing was retried to make it pass.

**How the work was run:** the reviewers and fixers were Claude agents in workflows (one agent per area or per batch of findings; one skeptic per group), with the stack assembled and every full check run by hand. Where a check of the stack failed, the fix went to the step that caused it and was carried up by re-merging.

## The friendly look (November 25, 2026; branch `step-t-friendly-look`, one pull request)

**What was asked:** give the student app a warmer, friendlier look and voice, a fresh design system applied to every student screen at once, for teens 15–18 who have failed Algebra 1 before: warm and cozy, never childish. The owner's ten decisions: teens, not childish; warm and cozy, a friendlier notebook-on-a-desk; coral, sunny yellow and teal; no mascot; rounded headings and a readable body face; small warm celebrations and a bigger one only for a finished skill; soft sounds on by default with a mute button always in reach; the tone of a friendly tutor; each student can pick an accent, light or dark, and text size (memory only); the whole student app at once.

**What was built** (one commit per step, `npm run check` after each):

1. **Tokens** (`adc6433`): every color is a token in `src/style.css`, `src/pictures.css` and `src/tree-explorer.css`, in light, dark (the device setting and `data-theme`) and `prefers-contrast: more`. Page `#fff7ef`, cards white, ink `#1f2430`, the pen teal `#0f766e` (dark `#4fd1c1`), coral `--celebrate` for celebration only, yellow `--mark`, green `--ok`, and a berry plum `--warn` for "look again" (about 39° from the coral in hue, and still apart from the green for red-green color blindness; an amber would not be). Five accents (`data-accent`: teal, coral, violet, blue, green) change only the pen. The 11 region colors and the tile colors were redrawn so they stay apart in light, dark and three simulated color-vision types. `docs/design-system.md` is the reference; `scripts/design-tokens.js` writes its tables and `test/tokens.js` checks every contrast pair and that the doc is up to date.
2. **Fonts** (`88ee868`): Nunito for headings, Lexend kept for words, Atkinson Hyperlegible Next for math (tabular digits, slashed zero, 1 / l / I apart), with local fallbacks that draw every math sign the app uses. Caveat is gone (it read too small); margin notes are Lexend italic. Three text sizes (`data-text`: default, large 118.75%, extra large 137.5%); everything is in rem, and the pictures scale too. The `look-sizes` browser group checks no sideways scroll at 320 px (default, large) and 360 px (extra large).
3. **Components** (`74defcd`): every student screen restyled: pill buttons (one filled, one outlined, one quiet), soft line badges ("Checks out", "Look again" in plum, never red, "Not checked yet"), a warm coach card with a speech tail, one card shape for the check-up, review, session and Regents, the tree's cards, drawer, rocket and save code. One line-icon set in code (`src/look-icons.js`) replaces the glyph icons, words kept. Small drawings in code (`src/look-art.js`: stars, paper plane, notebook, burst, sparkle), at most one per screen, never with numbers. One filled button per tab on screen at a time (`checkLook` / `treeLook` in `src/app.js`; the start button leads until the student starts working, then "Check my work" leads); the `twoFilled` browser check scrolls both tabs to prove it.
4. **Celebrations and sound** (`ded91fb`): a solve gets a check-and-sparkle on the finished line (600 ms at most) and one kind line ("You did every step on your own." / "You got there with some help, and that counts as practice."); a finished skill gets "You finished “{skill}”!", a coral-and-yellow burst and the rocket's part (1.4 s, once per skill per visit). Never for a flagged line, the check-up, reviews, Find the mistake, Regents picks, warm-ups or Watch; never repeated for the same finished work; still under reduced motion. Soft Web Audio sounds (`src/sound.js`): a chime on a solve, a three-note rise for a skill, a tick on check-up and review answers (the same for any answer); none for a mistake, before the first press, while Read aloud speaks or on a hidden page. "Sound on / Sound off" in the header on every tab; the tutor view's "Sounds off for everyone on this device". Every number is in `src/look-config.js`.
5. **Display panel** (`6e4258d`): a "Display" button in the header opens Color (five named swatches), Light or dark (device, light, dark), Text size and Sound, as native radio buttons; each applies at once; Escape and Close return focus. Memory only, never stored or sent, never on the teacher card.
6. **Words** (`e250b91`): 114 strings in 58 keys, English and Spanish, warmer and still specific ("Let’s look at line 1 together", "Cuando quieras, empezamos"), at most one exclamation mark per screen, no empty praise. Mistake hints, engine messages and worked examples unchanged. Every change, old → new, is in `docs/look/strings-changed.md`.
7. **Review before the pull request** (`5bc5061`): an independent reviewer measured contrast on about 30 screens in 15 theme and accent combinations, forced colors, reduced motion, 320 / 360 px at all sizes in both languages, keyboard paths, celebrations and sounds against mistakes, the tone of every string, and storage and network. Fixed: the Spanish check-up end screen scrolled sideways at 320 px (large) and 360 px (extra large); two region icons' words were below 4.5:1; placeholder text was below 4.5:1 (it was before the branch too); leftover glyph icons on the tree tab; the page-size doc and the Copilot instructions. Each fix has a test that fails without it.

**Numbers:** `npm run check` before the branch: 37 Node suites and 3,219 browser checks; after: 39 Node suites and 3,470 browser checks, all passing. The page: 2,804.7 KB raw and 920.2 KB gzipped before, 2,888.9 KB and 941.3 KB after; the size budget was re-recorded on purpose (the restyle CSS, the icons and drawings in code), see `docs/page-size.md`. Screen-reader snapshots re-recorded on purpose: the delete buttons lose the "×", the region buttons lose their arrows, and the new words ("Let’s look at line 1 together", "Show me sample work", "This step checks out", "Check my answer", the session intro).

**Screenshots:** `docs/look/before/` and `docs/look/after/`: the Practice tab with a flagged line and after a solve, the tree's world map and a region, a check-up card, Today's session, and (after only) the Display panel; each at 1280 and 390 px, light and dark.

**Left for the owner:**
- **Remembering a display choice across visits** is a privacy decision and was not built. The suggestion: text size only, behind a "Remember on this device" checkbox that is off by default, plus a line in the privacy review; accent, theme and sound stay per visit.
- **"maestro"** in the new sound strings matches the app's other 30 uses; a gender-neutral word ("docente") would mean changing all of them together.
- **By hand:** listen to the sounds on a real device and in a classroom; try Dark and Extra large on a phone; compare a solve on your own with a solve with a hint; check the five accents on a projector.
- **Unused dev dependencies:** `@fontsource/bricolage-grotesque` and `@fontsource/caveat` in `package.json` are no longer used by the tests; removing them is a dependency change for the owner.
- Not republished.

## Optional check-up (branch step-u-optional-checkup, on #73)

**What was asked (November 25, 2026):** "On the diagnostic, make it a button that allows students to check if they know
it, it's optional." The owner clarified: make the quick check-up optional, with this design for a new student on the
Practice tab: a filled **Start today's session** (the way in), and under it an outlined **Check what I already know
(optional)** with "About 5 minutes. Skip it if you like." This branch starts from `step-t-friendly-look` (pull request
#73, not merged yet), so it is merged after it.

**What changed:**
- `src/session.js` `primary()`: "Today's session" is the one way in from the first visit on (it starts on the next
  skill of the path when there is no starting point yet); the check-up is never the way in. `test/session.js` asserts
  the new rule on the same cases.
- `src/app.js`: the Practice tab shows the optional check-up as one outlined button with its note right under the
  session's box (`ssOptRender`, `#ss-opt`; "Run the quick check-up again" only after the check-up was taken this visit,
  never just because a skill is done by practice or a save code; "Back to the quick check-up" while one is open or stopped for now; away while a session has the tab). On the tree tab the
  check-up card says "Quick check-up" and its button is always outlined with the same note; "Today's session" right
  after it on the world map is the filled one (the tab's order is unchanged). `checkLook` no longer counts the check-up's button as a start button. How the check-up
  itself works (cards, questions, results, starting points, region checks, the tutor's full check-up) is unchanged.
- Words, English and Spanish (`docs/look/strings-changed.md`, last section): `qc-title`, `qc-intro`, `qc-start`,
  `diag-title`, `diag-start` changed; `qc-optional-note`, `qc-optional-back`, `diag-optional-back` are new.
- The teacher card: a student who skips the check-up has no check-up row (nothing says "skipped"); the tutor view is
  unchanged.
- Docs: `docs/design-system.md` (the "one way in" rule), `README.md`, `docs/for-teachers.md`, `docs/tryout-guide.md`,
  `docs/screen-reader-checklist.md` (1.1, 4.1, S.6), `CLAUDE.md` and the Copilot instructions.

**Tests:** the browser checks that said the check-up was a new student's one filled start button now say "Start
today's session" is, and that the check-up's button is outlined and labelled optional (English and Spanish, 320 px).
New checks: a new student starts Today's session directly (an open skill of the first region; the quest names it;
the optional button is away during the session and back after "Stop for now"); the optional check-up starts from its
button on Practice and on the tree, runs and reaches its done screen (also after she started practicing); "Back to the
quick check-up" while one is open; never two filled buttons at 1280 and 390 px, with a new stop on Practice while the
check-up is open. The `look-sizes` group checks both new-student screens (English and Spanish) for no sideways scroll at 320 px (default,
large) and 360 px (extra large). The screen-reader snapshots did not change (none of them holds the offer). `npm run
check`: 39 of 39 Node files and 3,498 browser checks pass (3,470 before this branch on #73). One older browser check
changed with the design: the game test pressed "Practice this skill" under "Next on your path", which a new student no
longer has (that box opens today's session now), so it opens the same skill's "Practice this skill" in its drawer.

**Follow-up commit ("again" only after the check-up was taken):** the tree card and the Practice button used to say
"Run the quick check-up again" / "You can run it again." as soon as any skill was done, so a student who skipped the
check-up and finished a skill (or loaded a save code) was told to run it "again". In quick mode the "again" words now
follow only `tree.qcTaken` (the check-up was taken this visit); the tutor's full check-up is as it was. Browser checks:
a skill finished with no check-up and a loaded save code each keep "Check what I already know (optional)" and its
minutes note on both tabs (English, and the Spanish label once). `npm run check` after it: 39 of 39 Node files and
3,504 browser checks pass.

**By hand:** open the page as a new student on a phone in both languages and read the two buttons on each tab.

## The December 2026 feel review, built (December 2026; 29 stacked branches `feel-1-1-…` to `feel-4-15-…`, then `feel-z-docs`)

`docs/review-2026-12-feel.md` proposed 29 small changes to how the app feels to a student. Each one was built on its
own branch, stacked in order (`feel-1-1-locked-skill-words` first, `feel-4-15-spanish-names` last), reviewed by a
skeptic agent, and given its own browser section (`E2E_ONLY=feel-<n>`). `feel-z-docs` adds the docs: `CLAUDE.md` and
the Copilot instructions (one entry with every new function, key and config value), one paragraph in
`docs/privacy/privacy-review.md`, and a status line under each proposal in the review.

**What changed:** words, layout and pictures only. No rule, done rule, credit, XP amount, save code or class-total
field changed, and nothing new is stored or sent. In short: kinder and more honest words (1.1 to 1.5), fixed and new
pictures (2.1 to 2.5, 3.2), never the same help twice (3.1), a celebration that names the student's move (3.3), a
change of pace in a session (3.4), fewer controls on each screen (4.1 to 4.10), a phone-friendly region view (4.11), a
clearer "Look again" mark with one engine fix in `StepCheck.locate` (new case L06b, 4.12), the student's place kept
(4.13), a smoother "Find the mistake" (4.14) and Spanish check-up names (4.15).

**Partly built:** 2.4 (some worked examples still have no picture), 2.5 (no picture for the number unit; no two-point
slope triangle), 4.1 (the planted sample is not folded: decision 5), 4.2 (the visit chips are not on the session's
closing screen), 4.4 (the AI coach's prompt is unchanged) and 4.15 ("Encuentra el desliz" waits for a teacher). The
"Needs the owner's decision" list is untouched.

**Merged** into `main` on December 9, 2026 as PR #106 (merge commit a58d967), which carried the review (#76) and all
29 proposal branches (#77 to #105, closed with a note). The six screen-reader snapshots that change on purpose
(`2-hint-2.yml`, `1-sheet-flagged-line.yml`, `6-session-practice.yml`, `4-check-up-question.yml`,
`3-region-equations.yml`, `5-find-the-mistake-choices.yml`) were re-recorded while the stack was assembled, each in its
own branch. The full `npm run check` passed on the top of the stack before the merge.

**By hand:** each proposal's skeptic report lists what to look at on a real phone. The ones most worth a look: the
parabola sketch with no ticks (2.1), the tall grids now that a square is at least 24 px (2.3), the fraction strips and
percent bar (2.5, a teacher should confirm they give nothing away), the folded Practice tab (4.1), the "For teachers"
box (folded, not locked: any student can still open it, 4.5), the tree's "My rocket and tools" fold (4.9), and the 15
plain "Find the mistake" choice labels in both languages (4.14).

## The owner's decisions on the feel review, built (December 9, 2026; branches `owner-1-teacher-link` to `owner-z-docs`)

The review's "Needs the owner's decision" list had 12 items. The owner asked for the recommended choice on each one;
six were built and six were left as they are, on purpose. `docs/review-2026-12-feel.md` says what was decided for each
item and why. Each built decision has its own branch and browser section (`E2E_ONLY=dec-<n>`):

- **1, the teacher's link** (`owner-1-teacher-link`): the teacher view (it shows answers) is in the page only with
  `?teacher=1` in the address, or after the teacher word is typed under "For teachers" (`teachers.word` in
  `src/look-config.js`; the docs no longer print it; for that visit only). A stored toggle is not read without one of them. It
  keeps students from finding the answers by accident; it is not a password (the word is in the page's code). The
  Claude Artifact's address probably can't carry `?teacher=1`, which is why the word exists; whether it does is a
  check for a person. `README.md`, `docs/for-teachers.md` and the dashboard's footer tell teachers how.
- **3, an example on the problem is help** (`owner-3-examples-help`): "See an example" and "What's next?" level 4,
  when they show an example, count as help, as the hint ladder's example already did. The warm-up does not.
- **6, "Save my progress"** (`owner-6-save-progress`): the closing screen of "Today's session" shows the save code
  behind one button, with a line on how to use it; the box stays on the Skill tree tab.
- **7, the check-up's starting point** (`owner-7-checkup-start`): after a miss, the start is the nearest open skill
  under what was missed (its own branch first), not the lowest one on its route, and the done screen says which skill
  it leads to. In the reported case (inequalities missed) the start is two-step equations, not plotting points. The
  simulation's bars all hold; its tables now print how often the start is in the branch of the first miss.
- **9 and 10, plots that would give the answer wait** (`owner-9-plots-wait`): a scatter plot on an r or association
  problem and a dot plot on a median, quartile, range or mode problem wait until the work checks out, as a box plot
  already did (`visuals.dataWaits` in `src/pictures-config.js`). Mode and count waiting, and no picture before the
  answer on r problems, were the builder's calls; a teacher may want to look.

Not built, on purpose: 2 (one help button), 4 ("Explain one step" behind "Bonus"), 5 (no planted sample), 8 (a story
bar), 11 (exponent chips), 12 ("Show your teacher" only at the end).

**Tests:** each branch passed its own sections on the stack, and the full `npm run check` passed on `owner-z-docs`
before the merge. GitHub's CI could not run on these branches or on `main` at the time: GitHub refused to start the
job because of the account's billing ("recent account payments have failed or your spending limit needs to be
increased"), which only the owner can fix under Settings, Billing & plans.

**By hand:** the teacher word inside the live Claude Artifact (does the box show, does the word turn the view on, and
can `?teacher=1` reach the page there at all); the "Save my progress" line read by a screen reader; the done screen's
new sentence in Spanish ("La necesitas para «…», así que empiezas aquí."); a median and an r problem, to see the
waiting line.

