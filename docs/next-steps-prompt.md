# Next steps for the Algebra Step Checker: a new look ("Trail"), quality fixes, grading fixes, two winter looks, and a teacher progress interface

You are working in the repo `Algebra-1-Student-Helper-Prototype`. Read `CLAUDE.md` first and follow it, except where "How this brief is being run" below says otherwise. In particular:
- one step = one branch = one pull request into `main`;
- run `npm run check` before every PR (build + every Node test + every browser test, about 30 minutes);
- keep the listed modules plain ES5; a new module joins the plain-ES5 list in `CLAUDE.md` and is added to `build.js` in the order of the `<script>` blocks of `src/shell.html`;
- every student-facing word goes in `src/strings.js` in English and Spanish and passes `test/wording.js` and `test/readability.js`; after a new string of 8 words or more run `node scripts/readability.js --md`;
- never put student input or AI output in `innerHTML`;
- do not add a dependency, change the math.js version, or touch `.github/workflows`. Where a step seems to need one of these, do not do it, note it in `docs/decisions-made-for-you.md`, and move on;
- rebuild `dist/` before committing; when the page grows on purpose run `node test/size.js --record`, say so in the commit, and put the new sizes in `docs/page-size.md` and the README;
- "one self-contained file" has self-hosted variants now (`dist/school/`, `dist/school-teacher.html`, `dist/full.html`, written by `scripts/self-host.js`). A change to the fonts or to what the page is made of must keep them working (`test/selfhost.js`; `E2E_ONLY=selfhost`, `school`);
- numbers live only in `src/steps-config.js`, `src/tree-config.js`, `src/look-config.js` and `src/pictures-config.js`;
- never re-record `test/aria/` to make a failure go away. Re-record only on purpose (`ARIA_UPDATE=1 E2E_ONLY=aria node test/e2e.js`), read the changed files, and say so in the commit;
- the page now OPENS ON THE CHECK-UP (`diagnostic.openOnLoad: true`). A new browser check uses the opt-out init scripts at the top of `test/e2e.js` (`NO_OPEN_CHECKUP`, `NO_OPEN_ONLY`, `NO_ASKING`, `NO_FOLD`, `NO_SPEECH`);
- when a rule or a file's job changes, update `CLAUDE.md` and `.github/copilot-instructions.md` in the same PR (the Copilot file wins on a disagreement), and add one paragraph per new feature to `docs/privacy/privacy-review.md`;
- no `ANTHROPIC_API_KEY` is available. AI-related tests use the mock.

The rules that must never break, in every step: the math engine alone decides right and wrong; no hint, picture or message gives the answer; AI calls go only through the `AI` object in `src/app.js`; no student personal data, and nothing stored in the browser; student words are short and kind (about grade 6, at most two sentences a hint, never "wrong" or "incorrect", lines named by number); every control works by keyboard, has a name in words, and shows status with more than color.

`main` now includes the "Marked Work" redesign (PR #158), "I get lost here" (PR #157, `src/lost.js`) and trial steps 1 to 8 (PRs #149 to #156). Read `docs/design-direction.md`, `docs/design-system.md` and `docs/trial-plan.md` before the look steps and before Step E. Names marked **(new)** below do not exist yet; do not search for them.

## How this brief is being run

The owner gave a standing instruction on December 22, 2026, in force until they say otherwise. Where it and `CLAUDE.md`'s "How to work" disagree (waiting for the merge, asking first), it is the newer instruction and it wins. The six rules above never bend.

1. **Work without asking.** No questions, no "should I proceed", no waiting for approval.
2. **Work through the steps in the order given below**, one after another. One step = one branch = one pull request; `npm run check` first.
3. **Merge your own pull request** into `main` when GitHub's tests pass and it is clean, then start the next step at once. If tests fail, find the root cause, fix it and carry on. Never skip or disable a test.
4. **After each merge**, check the built page in a browser (the changed screens at 1366x768 and 390x844, light and dark, English and Spanish, by keyboard) and update the live app link from `main`'s `dist/algebra-step-checker.html` (the link is in `docs/handoff.md`).
5. **Decide owner decisions yourself with the safest reasonable option**, and add one line to `docs/decisions-made-for-you.md`: what you decided and why. Never stop for one. What "safest" means here:
   - a reversal of an earlier owner choice becomes a config switch, set to the new behavior only where this brief says so, with the old behavior one value away; or it is not done;
   - a privacy choice is answered "do not collect, do not store, do not send";
   - a cost is not raised;
   - where the safest option is to not do something, do not do it, note it, and move on.
   Each step below already names the decisions this brief made for it, and they are in the list. Decide the same way anything a step did not foresee, and add a line.
6. **Never do Steps F and G** (anything that stores per-student data). Write Step E's decision document, then stop there: F and G wait for written privacy approval.
7. **Never break the six rules** above, whatever a step says.
8. **Never add a dependency.** Note it and move on.
9. **Send a short update only when a step merges:** what changed, the test results, and the "Decisions I made for you" list. If the session restarts, pick up where the work left off without asking.

The evidence and the earlier documents are in the repo, so nothing here points outside it:
- `docs/quality-audit.md`: the 158 verified findings. Each step below has a "Closes:" line of finding ids. Read each closed finding before coding; its Finder and Verifier lines are the reproduction, and its Fix line holds detail this brief shortens.
- `docs/quality-steps.md`: the plan the Q and R steps came from. Where it and this brief disagree (the order, above all), this brief wins.
- `docs/design-mockups/`: the three looks, with C chosen.
- `docs/next-steps-prompt-changes.md`: what changed from the owner's original brief, and why.
- `docs/decisions-made-for-you.md`: the running list.

## Why: what two audits found (December 2026)

Two audits, both against `main` at 8b48cda. The evidence is in the repo: `docs/quality-audit.md` holds the quality audit's 158 verified findings (each with an id such as `first-run-1`, the Finder and Verifier lines that reproduce it, and its fix), and `docs/quality-steps.md` holds the plan the Q and R steps came from. The first (the grading audit) used the engine in Node, the built pages in Playwright, and a fake struggling student driven by an agent; it was checked again against today's code on December 22. The second (the quality audit, December 22) had sixteen reviewers look at every main screen at 390, 768, 1366 and 1440 px, light and dark, English and Spanish, and a second person reproduce each finding: 158 findings kept (4 at severity 1, 53 at severity 2), 22 duplicates, none refuted. No real students took part in either, so none of this is evidence of learning.

### The owner's complaint about the look

The owner calls the current UI ("Marked Work", live now) "a bit abysmal", on four counts. The quality audit measured each:
1. **Too plain or empty, like a wireframe.** The opening Practice screen is 91% bare desk and sheet; the check-up card 97%. Desk `#efebe1` against sheet `#fbf9f4` is 1.13:1, and the soft tints are within 1.14:1 of the sheet. The desktop world map is ten borderless boxes joined by 1 px grey roads. The session's closing screen has a 21 px heading and one sentence.
2. **Layout and spacing feel off.** At 1366 px with hints open, about 36% of the work card is an L-shaped blank while all help is squeezed into a 462 px margin. A 240 px left rail holds one label. On a phone the hint sits about 500 px under the flagged line.
3. **The fonts and colors (a book serif, beige paper, dark blue) don't feel right.** `src/style.css` has 295 font-size declarations, 43 distinct sizes, 163 on a token; `src/tree-explorer.css` has 72, none on a token. The most common text on the opening screen is 14 px grey.
4. **Hard to use: unclear what to press next, too many steps.** About half the controls are bare bold grey words with no button shape. "Check my work" flips between filled and outlined. At 1366x768 the only filled button on the first Practice view starts a session about a different skill than the sheet shows. After every solved session problem, Next is below the window behind two optional tasks.

### What works and must not regress

- No right answer was marked wrong in 56 engine probes or the playthrough. Accepted forms included 1/2, 0.5, .5, 0,5, "1/2 = x", "X = 4", ±7 and swapped sides (spot-checked again on December 22). Trial step 2 (PR #150) also reads a step note after a line (`2x=8 (-6)`) and ≈ on a problem that does not ask to round; do not regress the `TR2-` cases in `test/cases.js`.
- The 24 bank answer keys checked by hand were all correct.
- Built-in hints never gave the answer before rung 5.
- The mock AI hint "So x = 4." was replaced by the built-in hint.
- No harsh wording, red X or timers.
- No personal data on the server. Class events carry six fields since trial step 6: `code, problem, outcome, was, mistakes, path` (`server/classes.js` `EVENT_FIELDS`). `CLAUDE.md` still says five in places; fix that wording when a step touches it.
- What the quality reviewers said to keep, in every step: the after-Check scroll that puts the flagged line and its note in one view at 1366x768; the amber band, the wavy underline and "Line n: look again."; the ruled sheet with numbered lines; the hint ladder's order (picture, then hint 1 behind a press); focus moving to each new hint and each new step heading; "Stop for now" / "Keep going"; no sideways scroll from 320 to 1366 px; 44 px targets; the forgiving reading of answers and save codes; the kind error words; dark mode as a designed theme; the color-token discipline and `test/tokens.js`.

### What the audits found wrong

**A. Flow (quality audit; the four severity-1 findings first)**
1. **After a solved session problem, the way forward is off screen.** At 1366x768 the filled Next sits at y 829 of 768 (1495 on a 390x844 phone), after "Name the skills" and "Explain one step"; focus stays on Check; reaching Next takes about 24 Tab presses.
2. **"Next problem" after a new student's first solve changes nothing.** The open topic has no open problem (`progress.practiceOpenOnly`), and the page does not say so.
3. **A clean "Today's session" never finishes its skill.** The done rule needs a varied solve, a spaced solve and an explanation that the session does not supply, so the save code restores nothing and the next day offers the same session.
4. **A combining slip in an equation is named, pictured and hinted as "moving a term over".** Example: bank problem lin-5, "4x - 4 - 2x - 6 = 0" then "2x - 2 = 0".
5. Also severity 2: points plotted on the grid are ignored by Check with no word about "Write this line"; a check-up question needs a click before typing lands; the Back button throws away a check-up or typed work without asking; the save code hides behind an outlined button on the closing screen; one keystroke in a flagged line deletes the hint, the picture and the slip's name; "See an example" and "What's next?" open mostly below the fold at 1366x768; on a phone the keyboard has no "=" or "+" in the first math keys and Check is one to two screens below the line; the page freezes about 0.8 s (3.6 s on a 4x slower CPU) right after loading while the check-up plan runs the engine over 1,134 items.

**B. Grading and "done" (grading audit, corrected to today's code)**
1. **"Done" doesn't mean retained.** The done rule (`src/tree-config.js` `progress.done`, L37–69; `src/progress.js` `meetsRule`, L152–157) is 3 clean solves + 1 explanation + 1 "varied" + 1 "spaced". "Spaced" means 2 problems of other skills in between, not another day. Everything can be met in one visit. The app rechecks later only through the Quick review, and only when the student loads a save code (`review.minDays: 1`); a done skill never goes back.
2. **"Done" can be earned without the skill:**
   - **Guessing:** answer-only solves still count as a clean solve for the done rule (`src/progress.js` L261–268). In the first audit's playthrough, x = 2, 5, 8, 7, then 4 on "Solve 2(x + 3) = 14" got "1 of 3 solved on your own". Probe P2 below shows it still counts: three answer-only solves plus a three-word explanation finish a skill. Since trial step 3 (PR #151) a bare guess names no slip, earns no fixing XP, and the answer alone earns the with-help 4 XP and says so; the owner chose on December 20–21, 2026 to keep counting it on the tree.
   - **Lucky picks:** the 9 meaning skills need 2 first-try-right picks (`progress.interpret.firstTryRight: 2`) over the skill's 6 meaning questions, and a first-try miss is recorded nowhere (`src/progress.js` L246–252). The chance a pure guesser finishes is about 0.47 (an estimate for 6 four-choice items).
   - **Explanations:** any three words count, sensible or not (`explanation.minWords: 3`, `src/progress.js` L289–290). "idk lol" (two words) is refused; "idk lol whatever" is accepted (probe P3).
   - **Off-skill items:** 12 skills credit bare-arithmetic pool items. Probe P5: 92 plain pool items in 18 skills whose main skill is not a `found-` skill are "Simplify" plus numbers only; 56 of them sit in the 12 skills below, and the other 36 are the radical, exponent-rewrite and unit-conversion skills, where that is the skill itself. The 12: `seq-identify-type`, `stat-two-way-table`, `stat-conditional-association`, `stat-mean-median`, `func-avg-rate`, `linf-slope-points`, `linf-horizontal-vertical`, `linf-point-on-line`, `exp-interpret-params`, `exp-evaluate`, `quad-discriminant`, `quad-axis-vertex`. Examples: `pool-seq-identify-type-2` is "Simplify 14 − 5"; `pool-stat-two-way-table-2` is "Simplify 24/80". Even their story items hand over the procedure: "Find the common difference, the second term minus the first." The check-up items have the same hole (probe P5): in `data/diagnostic-items.json` every one of the 8 items is bare arithmetic for 8 of the 12 skills (`seq-identify-type`, for example, is asked "Simplify 15 − 7"), so the opening check-up and the unlock check can mark these skills done from arithmetic.
3. **Rounding is too lenient.** "Solve 3x = 10. Round to the nearest tenth." with `x = 3.33`, `3.30` or `3.333` is complete with the note "rounded to the nearest tenth", which is false; the exact `10/3` is complete with no note. `x = 3.4` is already flagged (reason rounding). Probe P1 below gives each verdict as of December 22. On the Regents the unrounded answer loses a credit. The cause is `rdVerdict` (`src/engine.js` L8984) and `checkRounded` (L9039–9102): a value within half the place passes unless `RD.required` (L9063).
4. **Repeated errors don't change what the student sees.** Within a problem the warm-up opens at try 3 (`src/steps-config.js` `tries: { name: 1, warm: 3 }`). Across problems nothing on the student side carries over (`state.look` is per problem and line); the prerequisite suggestion needs `stuck` after 8 problems (`src/tree-config.js` L77); only the teacher card escalates (`sameMistake.times: 3`). The warm-up for a guessed 2(x + 3) = 14 opened on "−3(x − 4) + 2x = 10", which is harder: for the mistakes arithmetic, sign-slip and other the warm-up draws bank problems through `warmOwn` (`src/app.js` about L2088), and the 64 hand-written bank problems carry no level and sort first.
5. **Rewards pay for volume and slips.** XP is `attempt: 2, fixed: 10, solvedAlone: 10, solvedWithHelp: 4` (`src/tree-config.js` L250). A slip fixed alone earns 22 XP and a clean solve 12, and a guessed answer (the answer alone) earns the same 4 XP as a solve after copying the full solution (probe P4).
6. **The check-up can hide a gap.** Confirmed with the real quick module: a skill missed twice as a gate or probe question (`found-integer-add-sub`) appears in neither `result().notYet` nor `startHere`. (In the first audit's run both integer-subtraction questions were missed and the student was started on an inequality skill; the integer gap showed nowhere.)
7. **There is no way to tell if it works, by design.** The app holds no per-student or delayed data. Since trial step 6 the dashboard and a CSV show how finished problems were finished (the `path` field), and `docs/trial-plan.md` plans a paper pre-check and post-check for the February to April 2027 trial. The 5 entries in `test/real/` are made up.
8. **AI mode only** (the spring trial runs with the AI coach off, so this is not on the trial's path):
   - **Fixes get through:** `S.leakCheck` stops final answers but lets "Line 1 should be -3x + 12 = 6." and "Then -3x = -6, so divide by -3." through. The no-corrected-line rule is only in the prompt (`src/app.js` `hintPrompt`, about L3238–3248). `src/brief.js` `tellsFix` already detects a corrected line; `aiHint` does not call it.
   - **Rate limit:** the coach allows 30 calls per address per 5 minutes (`server/index.js` L78; the limiter L210, applied L435), which a class behind one school address shares. Class events already count per address and class code; the coach does not.
   - **Unrun check:** `docs/coach-eval.md` does not exist (only the owner's real run writes it); the coach quality check has never been run for real.

**No longer true, removed from the earlier brief:** "the first screen shows 43 controls and 282 words". The first screen is now the check-up card (8 controls, 59 words). Practice with the check-up off shows 25 controls in the first window at 1280x900 and about 150 words; the calm budget for the core page is 11 controls and 110 words (`test/calm-budget.json`), and core is off (`src/look-config.js` `core.on: false`). The rocket, quests and missions already sit in a closed fold on the Skill tree tab; "Find the mistake" and "Which move" are two closed folds down; the Regents button already waits for 8 done skills.

### Probes re-run on December 22, 2026 (`main` at 8b48cda)

Read-only Node probes against `src/engine.js`, `src/progress.js`, `src/steps.js`, `src/tree-config.js`, `src/problems.js` and `data/diagnostic-items.json`. Run each again before the step that fixes it, and put the before and after in that step's PR.

**P1. Rounding** (Step A1). `StepCheck.check('Solve 3x = 10. Round to the nearest tenth.', [line])`:

| Last line | State | Line status | Note the engine writes |
|---|---|---|---|
| `x = 3.33` | complete | ok | "rounded to the nearest tenth" (false) |
| `x = 3.3` | complete | ok | "rounded to the nearest tenth" (true) |
| `x = 3.4` | wrong | wrong, reason `rounding` | none |
| `x = 3.30` | complete | ok | "rounded to the nearest tenth" (false) |
| `x = 3.333` | complete | ok | "rounded to the nearest tenth" (false) |
| `x = 10/3` | complete | ok | none |

**P2. Does an answer alone, or a bare guess, count as "on your own"?** (Step C). Yes, on the tree.
- `StepCheckSteps.answerOnly()` is true for `x = 8` alone on "Solve 5x − 7 = 3x + 9", and still true when a copy of the problem is written above it. `guessTried()` reads a flagged `x = 7` as an answer tried.
- A `solved` event with `answerOnly: true` goes to `clean`, not `helped`: after one such solve `view().clean` is 1 of 3, `helped` is 0, and the key is kept in `answerOnly` for the teacher card only.
- Three answer-only solves of an open skill (`found-integer-add-sub`), with two problems of another skill between them and different first moves, plus a three-word explanation: status `done`.
- A wrong bare answer is a `flagged` check and counts toward nothing; the right bare answer after it is the same answer-only solve, so guesses followed by the answer still count as one clean solve. What changed in trial step 3 is the XP (4, the with-help amount) and the words, not the tree.
- A meaning question: a first pick that is not the key, then the right pick, leaves `clean` at 0 and records no miss anywhere; two first-try-right picks then finish the skill.

**P3. The explanation** (Step C). The page counts words with `trim().split(/\s+/)` (`progressExplained`, `src/app.js` about L7168) and `src/progress.js` compares with `explanation.minWords: 3`. "idk lol" is 2 words: `explained` stays false. "idk lol whatever" is 3 words: `explained` is true and the skill above became done. Nothing reads the words.

**P4. The XP table** (Step D2). `src/tree-config.js` `game.xp`: `{ attempt: 2, fixed: 10, solvedAlone: 10, solvedWithHelp: 4, skillDone: 100, quest: 50, launch: 200, named: 2, namedClose: 1, find: 3 }`, with `namedCap: 6`. So a slip fixed alone earns 2 + 10 + 10 = 22 and a clean solve 2 + 10 = 12.

**P5. Bare-arithmetic items that credit a skill that is not a `found-` skill** (Step A2). Pattern: the text is "Simplify" followed by no letters (digits, signs, brackets, powers, roots).
- Pool, plain items: 92 in 18 skills. The 12 off-skill skills hold 56: `seq-identify-type` 6, `stat-two-way-table` 6, `stat-conditional-association` 6, `stat-mean-median` 6, `exp-interpret-params` 6, `linf-horizontal-vertical` 6, `quad-discriminant` 6, `func-avg-rate` 4, `quad-axis-vertex` 4, `linf-slope-points` 2, `linf-point-on-line` 2, `exp-evaluate` 2. The other 36 are on-skill: `num-unit-conversion`, `num-simplify-sqrt`, `num-add-sub-radicals`, `num-mult-div-radicals`, `num-rationalize`, `expr-exp-rewrite`, 6 each.
- Pool, counting story items whose hidden target is bare arithmetic too: 157 in 21 skills (adds `func-piecewise`, `seq-arith-term`, `seq-geom-term`).
- Check-up items (`data/diagnostic-items.json`, 1,134 items), bare arithmetic out of all items for the skill: `seq-identify-type` 8/8, `stat-two-way-table` 8/8, `stat-conditional-association` 8/8, `func-avg-rate` 8/8, `linf-slope-points` 8/8, `linf-horizontal-vertical` 8/8, `exp-interpret-params` 8/8, `quad-discriminant` 8/8, `stat-mean-median` 8/12, `quad-axis-vertex` 6/8, `exp-evaluate` 3/8, `linf-point-on-line` 2/8.
- Examples: `pool-seq-identify-type-2` "Simplify 14 − 5"; `pool-stat-two-way-table-2` "Simplify 24/80"; `pool-quad-axis-vertex-2` "Simplify −(18)/(2 · 3)".

Not re-run here: every screen measurement (they are in `docs/quality-audit.md`, each reproduced by a second reviewer on December 22), the check-up gap of B.6, and the AI items of B.8.

---

## The steps, in order (one PR each)

The look comes first, because it is the owner's main complaint: the visual rebuild (Part 2, R1 to R9), then the fixes that do not depend on the look (Part 1, the Q steps with the owner's Steps A, C and D3 folded in), then the winter looks (Step B), then Step E. The parts keep their numbers; only their order changed. One exception: the XP change (Step D2) runs right before R5, which draws the XP chip.

| # | Step | Branch | What it does |
|---|---|---|---|
| 1 | LOOK | `step-look-direction` | Docs only: this brief, the audit, the three mockups, the chosen look. Done by the PR that added this file. |
| 2 | R1 | `step-r1-tokens-type` | Trail's color tokens and type; the design documents rewritten. |
| 3 | R2 | `step-r2-controls` | Buttons, headings, icons, states; the control count. |
| 4 | R3 | `step-r3-practice-sheet` | The practice sheet: the trail gutter, the right column, the phone layout. |
| 5 | R4 | `step-r4-help-ladder` | One help ladder. |
| 6 | D2 | `step-d2-xp` | XP no longer pays more for a slip than for a clean solve. |
| 7 | R5 | `step-r5-win-moments` | Solved, finished and closing moments. |
| 8 | R6 | `step-r6-check-up-session` | The check-up, the first run and the session screens. |
| 9 | R7 | `step-r7-skill-tree` | The skill tree as a climb. |
| 10 | R8 | `step-r8-mode-frame` | The other modes on one frame. |
| 11 | R9 | `step-r9-teacher-app` | The teacher app. |
| 12 | Q1 | `step-q1-dead-ends` | Dead ends in the first ten minutes. |
| 13 | Q2 | `step-q2-next-in-view` | After any solve, the way forward has focus and is on screen. |
| 14 | Q3 | `step-q3-slip-names` | Slips named, pictured and hinted as what the student did. |
| 15 | A1 | `step-a1-rounding` | Rounding. |
| 16 | A2 | `step-a2-off-skill` | Off-skill pool and check-up items. |
| 17 | Q4 | `step-q4-save-and-return` | The save code is offered; coming back works; leaving asks first. |
| 18 | C | `step-c-done-rule` | A "done" that means something, and a session that can earn it (may split into `step-c1-done-counting` and `step-c2-later-day`). |
| 19 | Q6 | `step-q6-session-steps` | The session's steps say true things and ask less. |
| 20 | Q7 | `step-q7-help-in-view` | Help opens in view and survives an edit. |
| 21 | Q8 | `step-q8-phone-sheet` | Typing and checking on a phone. |
| 22 | Q9 | `step-q9-check-up-flow` | The check-up asks less, places better, shows gaps. |
| 23 | Q10 | `step-q10-load` | Loading, speed and sound. |
| 24 | Q11 | `step-q11-access` | Accessibility repairs and a search that finds things. |
| 25 | Q12 | `step-q12-regents-picker` | Regents practice and the picker. |
| 26 | Q13 | `step-q13-find-which-own` | Find the mistake, Which move, My own problem. |
| 27 | Q14 | `step-q14-words` | One name per thing, in English and Spanish. |
| 28 | Q15 | `step-q15-teacher-fixes` | The card, the prints, the sign-in. |
| 29 | Q16 | `step-q16-short-skill-names` | Short student names for the 141 skills. |
| 30 | D3 | `step-d3-earlier-help` | Earlier help across problems. |
| 31 | B | `step-b-winter-looks` | Two winter looks the student picks. |
| 32 | E | `step-e-privacy-decision` | Docs only: the per-student progress decision document. The last step that runs. |
| – | F, G | – | Not run. They wait for written privacy approval. |

There is no Q5: the plan's Q5 is carried by Step C.

Where the owner's original steps went:

| Original step | Where it is now |
|---|---|
| A (rounding, off-skill items) | Steps A1 and A2 |
| B (winter looks) | Step B, after Parts 1 and 2 |
| C (done rule) | Step C, merged with the finding "a clean session never finishes its skill" |
| D.1 (calmer page) | Its hide list is already on main; what is left, the control count, has a target in R2 and is held by R3 |
| D.2 (XP) | Step D2, right before R5 |
| D.3 (earlier help) | Step D3, at the end of Part 1 |
| D.4 (check-up gaps) | Merged into Q9 |
| E | Unchanged: docs only |
| F, G | Written out below, never run under the standing instruction |

How the two parts fit, now that the rebuild comes first:
- An R step changes the look and the layout, not behavior. Where the chosen look needs a control in a new place (the pinned Check row on a phone in R3, Next under the solved band in R5), the R step moves it and says so, and the matching Q step later adds only what is left.
- No R step waits for a Q step. Where v2 of this brief had an R step lean on an earlier Q step (Q2, Q7, Q8, Q16, Step C), the sentence now says what the R step does by itself.
- A Q step builds on the rebuilt screens with the rebuild's classes and tokens. It does not restyle them.

### Step LOOK — `step-look-direction`: the look is chosen (docs only; done)

CHOSEN LOOK: C, "Trail"

Why (from `docs/decisions-made-for-you.md`): it answers all four complaints best. The page is full and colorful; the work has a visible path down the lines; the next action is one obvious button, pinned on a phone; and the help sits right under or beside the flagged line. It held up at 1366 px and 390 px in light and dark. B ("Studio") was the close second and is calmer; A ("Notebook, warmed up") kept too much of the look the owner disliked.

What to borrow from B: its calmer neutral surfaces (`docs/design-mockups/b/styles.css`: the canvas, panel and panel-2 values) where C's lavender gets heavy, if the builder finds that at build time. Log it when you do.

The three mockups are static pages in `docs/design-mockups/` (`README.md` there says how to open them). Each folder has `practice.html`, `checkup.html`, `tree.html`, `styles.css`, `NOTE.md` and `shots/` (1366 px and 390 px, light and dark):
- **A, "Notebook, warmed up"**: `docs/design-mockups/a/`. An open exercise book on a colored desk; the coach's page across a spiral binding with the help as a sticky note level with the flagged line.
- **B, "Studio"**: `docs/design-mockups/b/`. Cool-grey desk, white panels with real edges, one violet for "press this"; a coach panel joined to the flagged line by a notch.
- **C, "Trail"** (chosen): `docs/design-mockups/c/`. The line gutter is a trail (green through lines that follow, an amber stop, dashed ahead); a "You are here" card; the check-up's progress as a pin walking to a flag; the tree as a climb.

**Every R step builds toward `docs/design-mockups/c/`:** its `NOTE.md` (idea, type, palette, layout), the tokens in its `styles.css`, and its screenshots. The mockup is a picture of three states, not a specification of behavior: where it and a rule of this brief or of `CLAUDE.md` disagree, the rule wins.

The twelve look questions, answered from the mockup and the safest option. Each answer is used by the R step named:
1. **Paper and pen (R1).** No beige: a lavender desk, a white sheet with an edge and a shadow, a dark "night" top bar. The default pen is Trail's indigo.
2. **Type (R1).** Five sizes by role: 14, 16, 18, 22, 30 (26 for the problem statement). No serif: Bricolage Grotesque for headings and names, Atkinson Hyperlegible Next for everything else. It replaces Literata in the one font link, and its package is already a devDependency, so it adds no dependency.
3. **The slashed zero (R1)** goes outside the save-code and class-code boxes, if the face allows it: the mockup's screenshots show a slashed 0 with no `slashed-zero` rule, so Atkinson Hyperlegible Next may draw one by default. R1 checks, and logs it if finding first-run-12 has to stay open.
4. **Pictures (R1, R5, R6, R7).** Small original drawings come back (the trail scene on the check-up, the hill card, the rocket): at most one per screen, no faces, digits or words, never inside the sheet, `aria-hidden`. This replaces "no illustrations on the student pages" in `docs/design-system.md`.
5. **The filled button (R2, R3).** With a problem open, Check my work is the one filled button. The opening Practice view leads with the "You are here" card, whose Start is the filled button until a problem is open.
6. **Long help (R3).** The right column holds only the verdict, the picture and the newest hint; long help (a worked example, "What's next?", hints with pictures) opens as a full-width panel under the check row. On a phone the coach box sits directly under the flagged line.
7. **The left rail (R3)** is dropped.
8. **The tree (R7).** The world map is tier rows of real cards and the roads go. Game numbers (XP, streak, rocket) show in the tree tab's "You are here" strip, not on Practice.
9. **Help (R4).** One ladder in place of three doors. What counts as help does not change.
10. **The closing screen and the check-up (R5, R6).** The session's closing sentence stays one sentence with no count; the screen around it shows the skill's pips and the save code, and no XP or streak number. The check-up card has three equal answers and no filled button.
11. **Pen colors (R1).** The Display panel's Pen color group stays. A pen changes only the pen tokens; a pen that cannot pass the hue rules against Trail's colors is moved or dropped, and logged.
12. **Copy the mockup invented.** The mockup's own words ("You'll try one." / "That's okay." / "Good to know.", "Been here before?", "Fix line 4, then press Check my work.", "Keep going", the row words "follows" / "not checked yet", the tier labels) are sketches. Keep today's strings wherever one exists ("I have a save code", "Not checked yet", "Start here"). Use a mockup string only for a new element, in both languages, through `test/wording.js` and `test/readability.js`, and list each in the PR. The mockup's region progress numbers are made up.

What the mockup did not test, and each R step must: Spanish; Extra large text; forced colors; reduced motion; 320 px, 768 px and 400% zoom; the keyboard walk and the focus ring; 9 or more lines; long help; a flagged line that is not line 4; the opened Math keys; a solved state; the skill drawer; a running session; a region with 15 skills and cross-region needs; the on-screen keyboard open on a phone; the pink "you are here" under simulated color-vision differences.

This step's pull request added this brief, `docs/next-steps-prompt-changes.md`, `docs/quality-audit.md`, `docs/quality-steps.md`, `docs/design-mockups/` and `docs/decisions-made-for-you.md`, and changed no code. The design documents themselves (`docs/design-direction.md`, the hand-written part of `docs/design-system.md`) are rewritten in R1, in the same PR as the tokens they describe, so the generated part of the document and `test/tokens.js` never disagree with the stylesheet.

---

## Part 2: the visual rebuild (runs first)

Each R step changes the look and the layout of screens; behavior stays as it is unless an item says so. Each one re-records the `aria` snapshots only where the heard words change, re-records the size on purpose, runs `node scripts/design-tokens.js --md`, and re-checks what the mockup did not (the list under Step LOOK). Build to Trail as `docs/design-mockups/c/` shows it and, from R1 on, as `docs/design-direction.md` writes it; where this brief's wording and that document disagree on a visual detail, the document wins.

### Step R1 — `step-r1-tokens-type`: tokens and type

Closes: visual-system-1, visual-system-4, visual-system-7, visual-system-6, visual-system-8, first-run-12, practice-laptop-6, benchmark-12 (the decision; pictures are placed in R5 and R6), visual-system-10 (the tokens half).

0. Docs first, in this PR: rewrite `docs/design-direction.md` and the hand-written part of `docs/design-system.md` to "Trail", from `docs/design-mockups/c/NOTE.md`, the twelve answers under Step LOOK, and the list of what the mockup did not test. From then on those two documents are the written reference for R2 to R9.
1. Trail's color tokens (take the values from the `:root` and `[data-theme="dark"]` blocks of `docs/design-mockups/c/styles.css`; the designer's contrast figures are in `NOTE.md`, and every pair is measured again by `test/tokens.js`) in the token blocks of `src/style.css` (light; the dark media block and the `[data-theme="dark"]` block, identical): the lavender desk and white sheet (1.28:1 in light; 1.21:1 in dark, so the sheet keeps its edge and shadow there), the dark "night" top bar, one "go" color for the filled action and links, the green for "follows" and done, the amber set for "look again" (never red), the pink used only for "you are here", the grey-violet for locked, one tinted coach surface, stronger dividers, `--ink` for reading text and `--ink-2` for true secondary text. Where the lavender gets heavy on a real screen (large empty desk, the tree tab, dark mode), borrow B's calmer neutral surfaces (`docs/design-mockups/b/styles.css`: its canvas, panel and panel-2 values) and log it. Move `src/tree-explorer.css` and `src/teacher.css` onto the shared tokens; `src/pictures.css` keeps the tile kinds but moves the number tile off the "look again" amber.
2. Five type sizes by role (14 labels and status words, 16 buttons, 18 reading text and hints, 22 the student's lines and card titles, 30 page titles, with 26 for the problem statement), every `font-size` on a token (295 declarations in `src/style.css`, 72 in `src/tree-explorer.css`). The serif goes: Bricolage Grotesque (600, 700) for headings and names only, Atkinson Hyperlegible Next for everything else, math and the student's lines included. Swap Literata for Bricolage Grotesque in the one font link of `src/shell.html` and in `scripts/self-host.js`; `@fontsource/bricolage-grotesque` is already a devDependency in `package.json`, so this adds no dependency. Report the font bytes before and after. Math inside sentences is in the math face. The `slashed-zero` setting (19 rules in `src/style.css`) is removed from math and count rules and kept only in the save-code and class-code boxes (finding first-run-12). Then look at a rendered "0": the mockup shows a slashed one with no such rule, so the face may draw it by default. If it does, try the face's own plain-zero alternate through `font-feature-settings`; if it has none, keep the face, and log that first-run-12 stays open.
3. Three vertical gaps on tokens.
4. The pen colors (LOOK answer 11): the Pen color group stays, and its default is Trail's pen. A pen changes only the four pen tokens, as today; the "go" color, the green, the amber and the pink never change with it. Each pen must pass the hue rules of `test/tokens.js` against Trail's status colors, the pink included; a pen that cannot pass is moved to the nearest hue that does, or dropped, and logged. Update `src/look-config.js` `display` and its checks to match.
5. The decision on pictures (LOOK answer 4: small original drawings are back, at most one per screen, never a face, a digit or a word, never inside the sheet) written into `src/look-art.js`'s header and the doc (pictures are placed in R5, R6 and R7).
6. Tests: `test/tokens.js` (add: every font-size on a token; pens differ from ink in lightness; tiles away from `--mark`; every pen x theme combination passes 4.5:1 for text and 3:1 for borders and icons; the pink "you are here" stays apart from the amber and from every pen under the four simulated color visions, which the mockup did not check), `scripts/design-tokens.js`, `test/look-pieces.js`, `test/pictures.js`, `test/visuals.js`, `test/size.js`; the full browser run (contrast and forced-colors checks sit in many sections).
7. Changes on purpose: `look-display`, `look-sizes`, any check that pins a font size or color.
8. Must hold: "look again" is never red and always has its magnifier, its words and the wavy underline; green always has a tick and a word; no color literal outside a token; the two dark blocks identical; forced colors; reduced motion; the teacher, pictures-dev and tree-explorer pages share `src/style.css` and must still pass.

### Step R2 — `step-r2-controls`: buttons, headings, icons, states

Closes: visual-system-2, visual-system-3, visual-system-5, visual-system-11, visual-system-12, states-feedback-5.

1. Five written button classes (primary, secondary, quiet link, choice, disclosure) used everywhere; quiet actions look pressable at rest; one selected style and one "tried" style; visible hover, pressed and tap states.
2. Check my work gets one fixed filled look; the script that restyles it (`checkLook` about L13684, `setFilled`) goes; after a solve Next takes Check's place in the same position.
3. Three heading styles mapped onto h2 to h4; icons by role (`src/look-icons.js`), the speaker with a fixed place and a visible word, a non-search mark for "look again".
4. **The control count (what is left of the earlier D.1).** The first Practice screen (check-up off) has 25 controls in the first window at 1280x900 and about 150 words; the opening sample shows 3 step rows with 3 delete buttons, a named slip, a picture, "What's next?", "See an example" and two links at once. Target: at most 14 controls and 110 words in the first window of the opening Practice view at 1366x768 and at 390x844, with Check my work inside the window at both. Choose what waits until the first Check by least harm (the row delete buttons and the two links first; "See an example" stays next to Check, as `CLAUDE.md` says), and log the list. Do not use `featureOn` for anything that depends on progress: it is a static switch. Report the `test/core.js` counts before and after at 390x844 and 1366x768.
5. Tests: `test/look-pieces.js`, `test/tokens.js`, `test/core.js`; a new browser check that counts distinct button looks and fails when a control equals plain bold body text; the heading-level check in `E2E_ONLY=aria`; `E2E_ONLY=look-display`, `session`, `regents`, `find`.
6. Changes on purpose: every check that asserts `btn--primary` or `btn--ghost` on `#btn-check` (search `test/e2e.js` for both; the sections whose names start with `feel-` and `dec-`, and `session`, `regents` and `margin`, hold some).
7. Must hold: one filled button per screen (except the check-up card, whose three answers are equal and none is filled); headings never skip a level; 44 px targets; a visible focus ring.

### Step R3 — `step-r3-practice-sheet`: the practice sheet

Closes: practice-laptop-1, practice-laptop-3, practice-laptop-5, practice-laptop-9, practice-laptop-10, practice-phone-1, practice-phone-6, practice-phone-7, practice-phone-8, spanish-wording-10, help-12, benchmark-11, benchmark-3, visual-system-10 (the layout half), practice-phone-3 and first-run-4 (the pinned Check row and the phone feedback panel).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the "You are here" card on Practice shows the skill, the plan's steps and "n of 3 on your own"; XP, the streak and the rocket stay on the tree tab's strip (the calmer of the two); (b) on a phone the coach box goes inside the list, directly under the flagged line, as in `docs/design-mockups/c/shots/practice-390-light.png`; no line is folded away.

1. The frame of `docs/design-mockups/c/practice.html`: the dark top bar with the tabs as a pill switch, a one-row session bar, the sheet, and a right column at 1366 px. The line gutter is the trail: a solid green path through lines that follow, an amber stop at the first line to look at, a dashed path through lines not checked yet; each state keeps its icon and words. The opening Practice view leads with the "You are here" card (the skill, the plan's steps from `src/session.js` `plan`, one Start) and shrinks to a one-row strip once a problem is open (`ssWay`, `ssRender`, `ssOptRender`).
2. The left rail goes. "Pick another problem" sits in the card under the sheet on a phone and in the right column on a laptop.
3. The margin holds only the verdict, the picture and the newest hint; long help opens as a full-width panel under the check row (`marginPlace`). The card ends where its content ends. The coach card sits level with the flagged line whichever line that is, tied to it by the short amber connector; the mockup fixes it at line 4, so position it by layout or script and write the rule for 9 or more lines and for growing hints, which no mockup shows.
4. On a phone the coach box sits directly under the flagged line with 1rem side padding, and the feedback panel stays below the check row until a check has run. At 640 px and narrower the check row is pinned to the bottom of the window (`position: sticky` at the end of `#work`, so DOM and Tab order stay), with Check as the filled button. Q8 later adds the key strip above the keyboard.
5. Read-aloud buttons sit on the line they read (`raSlot`); the verb is a small label above the math and the math breaks only at "=" or a top-level sign; "More" leaves the heading row on a phone; one left edge; the ruling covers the whole work area; the active row is tinted with its number in the pen color; the note has a surface that ties it to its line.
6. Tests: `test/core.js` with new full-page rows (core off, the opening check-up off) at 390x844 and 1366x768 and their own recorded budget in `test/calm-budget.json`, so the new counts are held; `test/session.js`; `E2E_ONLY=margin`, `session`, `open-only`, `speak`, `gloss`, `small`, `look-sizes`, `natural`.
7. Changes on purpose: `margin`, `session` (the one start button on each tab), `aria` (1, 2, 6), `speak`.
8. Must hold: the after-Check view at 1366x768 (the flagged line, the whole first hint and Check my work in one window, as the mockup measures); behavior unchanged except where an item above says so (Q7 and Q8 come later and build on this layout); the session stays the one primary way in; the check-up stays optional after the opening.

### Step R4 — `step-r4-help-ladder`: one ladder

Closes: help-6, help-7, help-10 (the look), student-persona-8, practice-phone-9, benchmark-7 (the ladder).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) one ladder, and what counts as help does not change (`progress.done.help` stays as it is); (b) the lost-line mark is shown at rest only on touch screens, where there is no hover to reveal it; with a mouse it stays as the last redesign chose. Example lines get a dotted underline at rest at every width.

1. One ladder per moment. The newest hint is never folded; rungs have one name everywhere; "See an example" lands on the ladder's example rung; "What's next?" is hidden or quiet while a line is flagged.
2. A visible "Hint n of 5" with larger marks; each level says its kind in words; hint 4's move name on its own bold line. The box says once which help counts (`noteHelp`; `progress.done.help` is not changed).
3. Example lines look pressable at rest and the lost panel has one Close (`lostLine`, `lostPanel`).
4. Pictures and their labels are sized in rem, so Extra large text grows them, and use the full width at 320 px (`src/pictures.js`, `src/visuals.js`, `src/pictures.css`).
5. Tests: `test/steps.js`, `test/lost.js`, `test/pictures.js`, `test/visuals.js`, `test/explore.js`, `test/progress.js`; `E2E_ONLY=lost`, `margin`, `fixes-hints`, `look-sizes`, `session`, `guess`. Changes on purpose: `aria` (2), `lost`, `fixes-hints`, the picture-card checks.
6. Must hold: the picture comes before any hint; hint 1 waits behind a press; the full solution stays last and built-in only; every AI hint passes `leakCheck` and every example `verifyExample`; the session's last question hides all of it until the first Check.

### Step D2 — `step-d2-xp`: XP (right before R5, which draws an XP chip and a ledger)

Closes: the grading audit's item B.5 (probe P4).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): the comment at `src/tree-config.js` L243 says "no kind is zero or negative" and `test/game.js` L247–254 assert it, so no kind is set to 0. The `fixed` kind is removed; `attempt` stays. A slip fixed alone then earns 2 + 10 = 12, the same as a clean solve and never more, and "every try" still earns its 2. XP already earned is never taken away.

1. Delete `fixed` from `game.xp` (do not set it to 0, which `test/game.js` forbids), the `gameXp('fixed')` call (`src/app.js` about L1731), the string `game-xp-with-fix` in both languages, and the checks in `test/game.js` and `test/e2e.js` (`E2E_ONLY=guess`) that expect it. Leave `attempt`, its call (about L6790) and `game-xp-with-check` as they are.
2. Keep `solvedAlone` above `solvedWithHelp`. Nothing is ever taken away. Already on main since trial step 3: no fixing XP after a bare guess, and the answer alone earns the with-help 4 XP on purpose.
3. Also check the unverified report "the answer alone: +4 XP on a one-line problem" (a one-line problem has no steps to show); if it reproduces, fix it as a bug: a problem whose worked solution is one line is never answer only (`answerOnly.minSolutionLines: 2` in `src/steps-config.js`), so it earns `solvedAlone`.
4. Tests: `test/game.js`, `test/answer-only.js`; `E2E_ONLY=guess`, `answer-only`, `look-celebrate`.
5. Must hold: `solvedAlone` above `solvedWithHelp`; no kind zero or negative; nothing taken away; the save code unchanged.

### Step R5 — `step-r5-win-moments`: solved, finished and closing moments

Closes: states-feedback-2, states-feedback-3, student-persona-7, session-5, practice-laptop-4 (the look, and Next under the band).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) no reward comes sooner than the done rule allows: a first visit sees its progress as pips ("n of 3 on your own"), not as a finished skill; (b) the session's closing sentence stays one sentence with no count (`src/session.js` `closing()`, asserted by `test/session.js`); the closing screen adds a heading, the skill's pips and the save code around it, and no XP or streak number; (c) at most one small drawing on the closing screen.

1. A solved problem gets one band: a larger check, the heading, an XP chip and "n of 3 on your own" pips, with the one filled Next directly under it, in a session and in free practice (`celebrateSolve`; move the existing button, do not add one). Q2 later adds focus, the scroll into view and the disclosure for the extras.
2. A finished skill gets its own block: the Done stamp, the heading, "New skill open" as a button, a small ledger, the save code with Copy (`celebrateSkills`). Step C later adds "done today" to this block.
3. The session's closing screen gets a real heading, the skill's progress, the unchanged closing sentence (`src/session.js` `closing()`), the save-code box in a card of its own (how the code is offered does not change here; that is Q4), and at most one small picture.
4. Tests: `test/look-pieces.js`, `test/celebrate-move.js`, `test/session.js`, `test/game.js`; `E2E_ONLY=look-celebrate`, `session`, `save-line`, `used`. Changes on purpose: `look-celebrate`, `session`, `aria` (1, 6).
5. Must hold: D2's XP table (the chip shows what D2 left); never a sound or mark for a mistake; a solve's celebration once per finished work, a skill's once per visit; reduced motion stops all of it; XP is never taken away.

### Step R6 — `step-r6-check-up-session`: the check-up, the first run and the session screens

Closes: first-run-4, first-run-8, first-run-9, benchmark-9, benchmark-7 (check-up, session, Regents), session-7, session-8, session-9, first-run-7 (the picture), student-persona-12 (the Learn picture).

1. While the check-up or a session has the page, one centred column (about 44 to 46rem for cards and Learn).
2. The first card: a small eyebrow, "Can you do this?" as the heading, the example large, the skill sentence as support, one welcome line, three equal answers with none filled (stacked on a phone), a line that says there are no grades. The check-up's progress is the pin walking toward the flag of `docs/design-mockups/c/checkup.html`, with no numbers. Figures capped at about 40% of the window height with the choices beside them when wide.
3. One progress component, the trail with its stops (check-up, session with its practice count, Regents), that stays in view; the session gets the one-row session bar. No numbers or minutes on the check-up.
4. Learn labels "The idea" and "An example", draws the skill's picture when the idea names it (`data/skill-visuals.json`), and gives the plot grid ticks and axis names (`src/visuals.js`).
5. One left edge across session steps; "Card for your teacher" appears only at the end.
6. Verify the reported "508 px grid in a 452 px box" before changing the sheet column (the audit did not re-check it).
7. Tests: `test/diagnostic.js`, `test/session.js`, `test/learn.js`, `test/visuals.js`; `E2E_ONLY=quick`, `open-checkup`, `session`, `learn`, `regents`. New browser checks: at 1366x768 and 390x844 the primary button of every check-up card (a graph card included), Learn step and session sheet is inside the window. Changes on purpose: `aria` (4, 6, 7), `quick`, `open-checkup`, `session`.
8. Must hold: the page still opens on the check-up, with "I have a save code" under the first card and no skip (the owner's rule of December 20, 2026); the check-up shows no counts, numbers, minutes or verdicts; the check-up card pattern (one skill sentence, one example, plain choices, no verdicts); the done screen's one primary button; a picture never shows a value the student must find.

### Step R7 — `step-r7-skill-tree`: the skill tree

Closes: skill-tree-1, skill-tree-2, skill-tree-3, skill-tree-4, skill-tree-5, skill-tree-6, skill-tree-8, skill-tree-9, visual-system-9, benchmark-10.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the world map is tier rows of real cards and the roads go (LOOK answer 8); (b) the Regents practice button stays the one way in, under the "Regents ready" bar as `CLAUDE.md` says, and the bar, the button and its switches move together into one card of their own.

1. The tab sits on one sheet like Practice and its stylesheet uses the shared tokens.
2. One compact "You are here" strip above the map, as in `docs/design-mockups/c/tree.html`: the rocket, XP, the streak, the quest count, one filled button (Start today's session, or "Keep going" once a session is under way) and a small check-up button.
3. The world map at every width is labelled tier rows of real cards (border, region tint, glyph, progress, one state chip), start row first; roads go or become one arrow between rows. "You are here" is a filled chip; "Next on your path" is a button.
4. Skill names: the cards are drawn for today's long names (two lines, then an ellipsis with the full name in the drawer); Q16 later swaps in short names.
5. Region views: a climb with tier labels and the path so far (solid green = walked, pink = where you are, dotted = not yet), columns kept when the drawer opens, and links drawn only for the selected skill (the mockup's hand-placed connectors do not scale). At phone width the climb is one column and each card names what it needs in words. Build for the real regions: up to 15 skills and cross-region needs. A skill card shows one status chip; open skills stand out.
6. The drawer leads with the skill's sentence and the button, then a short checklist.
7. The rocket shows a near goal inside the strip; the "Regents ready" bar, the Regents practice button and its switches get one card of their own.
8. Tests: `test/tree-explorer.js`, `test/game.js`, `test/progress.js`, `node scripts/tree-audit.js`; `E2E_ONLY=explorer`, `used`, `own`, `regents`, `quick`, `session`. Changes on purpose: `aria` (3), `explorer`, the tree-tab check "every skill and link once across the climbs" (it changes if links are drawn only for the selected skill), `regents`.
9. Must hold: the 768 and 390 px tier list that already works; "See my tree" landing on the starting skill with focus; hash links and Back; progress shown as an icon plus a word; the audit page `dist/tree-explorer.html` unchanged in behavior; the picker hook for naming.

### Step R8 — `step-r8-mode-frame`: the other modes on one frame

Closes: other-modes-10.

1. Find the mistake, Which move, Regents practice, My own problem and the word-problem asking steps share one frame (card, eyebrow, title, problem style, one action row), one choice-list component with one "tried" and one "right" style, and one card width (`renderFindRound`, `renderWhich`, `rgRenderItem`, `renderOwnBox`, `askDraw`).
2. Tests: `test/find.js`, `test/which.js`, `test/regents.js`, `test/asking.js`; `E2E_ONLY=find`, `regents`, `regents-day`, `own`, `asking`, `both`. Changes on purpose: `aria` (5, 7) where the tried mark's words change.
3. Must hold: each mode's leak rules; the asking steps' "Nobody checks this, and it is not saved".

### Step R9 — `step-r9-teacher-app`: the teacher app

Closes: teacher-app-2, teacher-app-3, teacher-app-7, teacher-app-8, teacher-app-10, teacher-persona-10.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the two link makers stay apart, as earlier rounds asked; (b) no button opens the student page with the teacher view on (the rule "never share an address that has teacher=1 in it"): printing from the Teacher app comes only through item 4, and without it the hand-edited address stays, explained in one line; (c) no list of read cards is kept, not even in the tab's memory (a privacy choice; the safest answer is no). Findings teacher-app-8 and teacher-persona-10 stay partly open for the owner.

1. One compact top band (class code, copy link, period buttons) with totals in one full-width row under it in every state (`renderDashboard`).
2. An always-present "Plan the next class" section with the reteach list (`rtBox`) and the warm-up link (`warmBox`); "Read a card code" right under the totals; a "Start at problem n" field in the link maker in place of a hand-edited address; "Print sheets for this skill" only if item 4 is done.
3. A one-line footer; the empty class leads with "No practice counted yet" and the student link.
4. If `src/printpack.js` can join the teacher page with no new dependency, add it and the data it needs to `build.js`'s teacher template and report the size added to `dist/teacher.html`; if the size or the data it needs makes that unwise, leave it out and log it.
5. Tests: `test/server.js`, `test/reteach.js`, `test/links.js`, `test/printpack.js`, `test/cardcode.js`; `E2E_ONLY=teacher-app`, `classes`, `measure`, `reteach`, `links`, `links-plus`, `print-more`. Update `docs/for-teachers.md` and `docs/tryout-guide.md`.
6. Must hold: the sign-in and new-class screens; the quiet 45 s refresh; nothing stored in the browser; the class code and key out of printed titles and addresses. The teacher pages stay English. The teacher side takes Trail's tokens and type but none of its drawings.

---

## Part 1: fixes that do not depend on the look (runs after Part 2)

Each fix is built on the rebuilt screens, with the rebuild's classes and tokens. It changes behavior, flow, words and bugs, and does not restyle.

### Step Q1 — `step-q1-dead-ends`: dead ends in the first ten minutes

Closes: states-feedback-1, first-run-3, first-run-10, states-feedback-6, other-modes-3, other-modes-9, student-persona-12 (the plain-first part; R6 did its Learn picture).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the opening sample stays, and Next leaves its topic for the path (item 1); (b) Check never writes a line for the student: it points to "Write this line" and focuses that button.

1. "Next problem" always goes somewhere (`nextProblem`, `src/app.js` about L4313–4338). When the open topic has no open problem it opens the first problem of the next open skill on the path and says where it went (new string). The picker opens on a topic that has open problems.
2. Check with unwritten grid points (`gdWrite`, about L11834): show "You put 2 points on the grid. Press Write this line to add them." (with the real count) and focus that button; nothing is written for the student. A given table is drawn as a table.
3. A check-up question opens with focus in the answer box (`renderQuick`).
4. "So far, so good" adds an empty next line, focuses it, and says "Line 1 checks out. Write your next step on line 2." (with the real numbers).
5. "My own problem" (`ownNote`, about L1133): a typed story gets one fixed note that says to write the equation from the story; "find x: ..." gets "Start with Solve, Simplify or Factor."
6. The word-problem placeholder (`firstPlaceholder`, about L1228) becomes "The story as math, with {v}".
7. "Practice this skill" (`practiceSkill`, about L7240) on a skill with no solve yet opens a plain problem before a story.
8. Tests: `test/wording.js`, `test/readability.js`, `test/diagnostic.js`, `test/session.js`; `E2E_ONLY=open-only`, `open-checkup`, `quick`, `own`, `asking`, `natural`. New browser checks: Next after the sample changes the problem; Check with unwritten points; typing on a check-up question lands in the box.
9. Changes on purpose: `aria` (snapshot 4, the check-up question; snapshot 1, the new line after "so far, so good"), `open-only`, `quick`.
10. Must hold: the "open skills only" rule; the sample is never counted as help; a check-up question still shows no verdict; the page still opens on the check-up, with "I have a save code" under the first card and no skip (the owner's rule of December 20, 2026, `src/tree-config.js` `diagnostic.openOnLoad`); the check-up shows no counts, numbers, minutes or verdicts.

### Step Q2 — `step-q2-next-in-view`: after any solve, the way forward is on screen

Closes: first-run-1, session-1, practice-laptop-4 (the structure; R5 did its look), student-persona-4 (the after-solve half; the rest is Q6).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): "Which skills did you use?" and "Explain one step" are folded behind one closed disclosure, with one exception. Explaining is part of the done rule until Step C merges, so until then a skill that lacks only its explanation shows the disclosure open, with one line: "One more thing to finish this skill." / "Una cosa más para terminar esta habilidad." Step C then settles what the explanation is and removes the exception if it no longer applies.

1. R5 already put one filled Next directly under the solved band. This step adds the behavior: focus lands on that Next, and the verdict and Next are scrolled into view (`ssFeedbackNext` about L10956, `feedbackIntoView` about L1858). The outlined Next in the session header goes, if R6 left it.
2. Naming and explaining sit under Next behind one closed disclosure, "More for this problem" / "Más sobre este problema" (`nmOfferBox`, `renderExplain` about L4197). A one-line solve does not offer them. This holds in a session and in free practice, at laptop and phone width.
3. While the work is finished and unedited, the sheet tools (Add a line, Math keys, What's next?, See an example) and the check row are hidden.
4. On the session's last question the verdict and "Finish today's session" sit in the same place. The Finish-problem credit is said once.
5. Check my work and Finish stay inside a 1366x768 window on a session sheet (R6 gave the session a one-line header; if Check or Finish is still outside the window on any session sheet, fix it here with the rebuild's classes).
6. Tests: `test/session.js`, `test/progress.js`; `E2E_ONLY=session`, `used`, `usedcredit`, `own`, `look-celebrate`, `margin`, `both`. New browser check: after each solved session problem at 1366x768 and 390x844, Next is inside the window and has focus.
7. Changes on purpose: `aria` (1, 6), `session`, `used`, `usedcredit`, `own`, `look-celebrate`.
8. Must hold: in free practice Next problem already takes focus (keep it); the used-skills hold rules (`usHold`, `usLeave`) and naming XP; the last question's hide list; the done rule itself.

### Step Q3 — `step-q3-slip-names`: slips are named, pictured and hinted as what the student did

Closes: help-1, help-2, help-3, student-persona-6.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) write the new slip's name and built-in hint to the wording rules in both languages and list them in the PR for the owner and a Spanish-speaking teacher to read; (b) a sign slip with negative terms gets no picture (the hint ladder only), not a new drawing; (c) `aiHint` refuses a corrected line in this PR (item 6): it is the stricter reading of rule 2 and it only ever falls back to the built-in hint.

1. Engine (`mistakeRules` in `src/engine.js`): a detector for an equation side whose letter terms still add up but whose plain numbers do not, with the other side unchanged, named as a combining slip. First add the failing case to `test/cases.js` (lin-5: "4x - 4 - 2x - 6 = 0" then "2x - 2 = 0"). `check()`'s status and reason must not change for any existing case. When `move-term-sign` fires and no term changed sides, the page shows no slip name and no balance.
2. Catalog: the entry with its `errorType`, the `tagToMistake` mapping (`src/problems.js`), `commonMistakes` in `data/skills.json`, and its row in `docs/regents-practice.md`.
3. Words: the frame "The slip: {what}." becomes a pointer, "Look at: {what}." / "Mira: {what}." (`look-named`); re-read every `mt-` phrase in both languages so none names the right action as the slip.
4. Pictures (`vzAttach`, `visuals.byMistake` in `src/pictures-config.js`, `src/visuals.js`): draw the group that holds the located span, or no picture; no balance in the coach box when any term is negative.
5. Hints: "See an example" on a flagged line never opens on the harder example (`exampleFor`); the hint-4 template no longer joins a move's name and description; number-only lines get a hint built from the written line; integer examples are picked by shape (`src/examples.js`, `data/examples.json`). Finding student-persona-6 in `docs/quality-audit.md` gives the case behind each of these four (its Verifier line: "Simplify 22 − 62" answered "40").
6. `aiHint` (`src/app.js` about L3292–3305) also calls `src/brief.js` `tellsFix` and falls back to the built-in hint when the AI text holds a line the engine accepts in place of the flagged line. Add as mock replies in a browser check the two audit sentences, "Line 1 should be -3x + 12 = 6." and "Then -3x = -6, so divide by -3.", and the true corrected line "Line 1 should be -3x + 12 + 2x = 10."; each must be replaced by the built-in hint.
7. Tests: `test/cases.js` and `node test/run.js` (it writes `test/REPORT.md`; commit it), `test/locate.js`, `test/visuals.js`, `test/explore.js`, `test/examples.js`, `test/hint-words.js`, `test/slip-families.js`, `test/find.js`, `test/wording.js`; `node scripts/regents-gen.js` then `test/regents.js` and `test/regents-items.js` (the catalog changed); `node scripts/skill-map-review.js`; `node scripts/tree-audit.js`; `E2E_ONLY=fixes-slips`, `fixes-hints`, `fixes-look`, `fixes-verdicts`, `margin`, `find`.
8. Changes on purpose: `aria` (1, 2: the verdict words), `fixes-slips`, `fixes-look`, `fixes-verdicts`; `test/coach-eval.js` keywords if the mistake list grows.
9. Must hold: equations keep their old tags where the old tag was right; every picture and hint passes the leak guard; a card never shows the corrected line.

### Step A1 — `step-a1-rounding`: rounding

Closes: the grading audit's item B.3 (probe P1).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): an exact answer (10/3) on a problem that says "Round to …" is treated like 3.33: never flagged, the work is `incomplete` with `fin-round`. Cases RD4 and RD18 change on purpose. It has its own key, `rounding.exactFinishes: false` **(new)**, so it can be put back alone.

1. On a problem that says "Round to …", the LAST line finishes the work only when its value is written to exactly that place (3.3). A last line that is the right value with more places (3.33, 3.333) or padded (3.30), and the exact value (10/3) while `rounding.exactFinishes` is false, is not flagged: the work is `incomplete` with the existing `fin-round` message ("now round to the nearest tenth"), as case RD30 already does for "Round 62.1504 …" (`src/engine.js` L9098–9100). Lines before the last keep today's rule (RD45, RD46). 3.4 stays flagged as now.
2. The note "rounded to …" is written only on a line that is rounded to the place.
3. Put the rule behind a switch: a new `rounding` part of `src/steps-config.js` **(new)**, with `rounding.strictLast: true` **(new)** and `rounding.exactFinishes: false` **(new)**, read through the engine's lazy getter (the engine reads only the `data` and `graph` sections today). `strictLast: false` with `exactFinishes: true` brings back today's verdicts exactly.
4. `test/cases.js`. Failing-first: 3.33, 3.30 and 3.333 (tenth) and 62.150 for "Round 62.1504 to the nearest hundredth". Guards that pass today: 3.3 and 3.4. Change RD15 (0.833 to the hundredth), RD22 ("x ≈ 3.66" to the tenth), RD4 and RD18 (the exact value) on purpose and say so in the PR, as RD11 was changed in trial step 2. Every other case keeps passing, the `TR2-` cases included.
5. Regents: `src/regents.js` `credit()` (about L269–276) gives "one rounding error" only when the engine says complete and `notRounded()` is true. Update it so an unrounded right answer on a rounded item still earns exactly that (`credit.roundMistake`, `rg-msg-round`) when the engine now says incomplete. Run `node test/regents.js` and `node test/regents-items.js`; if items change, regenerate with `node scripts/regents-gen.js`, never by hand.
6. Tests: `node test/run.js` (commit `test/REPORT.md`), `test/review.js`, `test/diagnostic.js`, `test/session.js` (they judge typed final answers with `StepCheck.check`); `E2E_ONLY=regents`, `fixes-engine2`.

### Step A2 — `step-a2-off-skill`: off-skill pool items

Closes: the grading audit's item B.2, off-skill items (probe P5).

1. In `scripts/content-templates-part2.js`, `-part2-quad.js` and `-part2-rest.js`, mark the off-skill templates with an explicit flag, `warmOnly: true` **(new)**, for the 12 skills listed in audit item B.2. Never mark by a text pattern; leave the radical, exponent-rewrite, accuracy and unit-conversion skills alone. `scripts/content-gen.js` writes the flag into `data/problems-pool.json`. A `warmOnly` template writes no check-up item.
2. Counting: the page must not send a counting `solved` event for a `warmOnly` problem (`progressCheck` in `src/app.js`), and `catalog()` in `src/progress.js` must not count it for `canFinish` (which needs 3 problems, `src/tree-config.js` L85). `src/progress.js` never sees problem objects, so the flag travels on the event and through the catalog's inputs. The items are still shown as practice. After a solve of one, the "n of 3 on your own" line does not move, so say why in one kind line (a new string, both languages), for example "Good warm-up. This one does not count for the skill yet." / "Buen calentamiento. Este todavía no cuenta para la habilidad."
   - No plan serves a `warmOnly` problem as a question: `src/diagnostic.js` `plan` and `quick.plan`, `src/unlock.js` `plan`, `src/review.js` `pick`, and `src/session.js` `gather` / `plan` (as a counting practice problem or the last question).
3. New templates so each of the 12 skills asks and grades its own decision, with no procedure in the story. The same templates must also produce those skills' check-up items: today 8 of 8 check-up items are bare arithmetic for most of the 12 (probe P5). Prefer forms a guess cannot answer where the engine has them: a two-way table's frequency from the table's numbers, the discriminant from the equation, slope from two points, a point tested on a line.
4. "Is it arithmetic or geometric?" is a new word pair for the engine's `classify` kind (`src/engine.js` about L7846–7856; today's pairs are rational / irrational, linear / exponential, function / not a function, mean / median, IQR / standard deviation). Add it with failing-first cases in `test/cases.js` and its "Why?" reasons in `src/strings.js` in both languages. `classify` is a `diagnostic.guessKinds` kind, so such items are never asked in the check-up or the Quick review.
5. Before marking, check each of the 12 skills keeps at least 3 counting problems after the new templates.
6. Run `node scripts/content-gen.js` (never edit the pool, `data/diagnostic-items.json` or `data/examples-pool.json` by hand; part 1's units must not change), `node scripts/tree-audit.js`, `node scripts/skill-map-review.js`.
7. Tests:
   - `test/content.js`: (a) every pool item whose text is "Simplify" plus numbers only and whose main skill is not a `found-` skill is either `warmOnly` or on an allow-list of on-skill ids written in the test (`num-simplify-sqrt`, `num-add-sub-radicals`, `num-mult-div-radicals`, `num-rationalize`, `expr-exp-rewrite`, `num-accuracy`, `num-unit-conversion`), so a later template cannot bring the hole back for a 13th skill; (b) no check-up item of the 12 skills is bare arithmetic; (c) each of the 12 skills has at least 3 counting problems.
   - `test/progress.js`: a `solved` event for a `warmOnly` problem leaves `clean` unchanged; the reachability walk still finishes all 141 skills.
   - `test/diagnostic.js`, `test/unlock.js`, `test/review.js`, `test/session.js`: no plan holds a `warmOnly` key.
   - Expect the printed counts of `test/find.js`, `test/review.js`, `test/session.js` and `test/diagnostic.js` to move; report the check-up's 125 of 141 and the review's 122 of 141 before and after, and update the numbers `CLAUDE.md` states.

### Step Q4 — `step-q4-save-and-return`: the save code is offered, coming back works, leaving asks first

Closes: session-4, robustness-4, states-feedback-7, states-feedback-12, teacher-persona-7, skill-tree-12, session-10, teacher-persona-8, student-persona-3 (how the code is offered; what it holds is Step C).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the December choice of an outlined Save is not reversed (comment near `src/app.js` L11040); item 1 is met the other way, by showing the code without a press; (b) Back stays inside the page for check-up cards, and the browser's own leave warning covers the cases of item 2; the page never blocks leaving (`src/app.js` about L7989 says leaving the opening check-up was on purpose: keep that Back leaves the page from the first card); (c) the code is offered as today, with no hiding from a new student; (d) the stand-alone Quick review card on the tree tab stays.

1. The session's closing screen shows the code with Copy without a press (`ssDrawClosing`, `ssSaveShow`). No button changes its look for this.
2. The leave warning (the `beforeunload` handler about L15769, `saveUnseen` about L8224) also covers XP or a solve since the code was last shown, a check-up in progress, a session in progress and typed lines. Each check-up card after the first gets a history entry so Back shows the previous card.
3. After a code loads: a welcome-back block (skills, XP, streak; "Start today's session", "See my tree") above the map with focus on it; Today's session first and the check-up reduced to one quiet line; the Quick review offer above the map (`reviewOnCode`).
4. The review's counter never changes its total (the redo is counted apart; `src/review.js`).
5. "Card for your teacher" scrolls into view when it opens, with the card code first (`hoCard`).
6. Focus: after a mistyped code it stays in the box with the text selected; after joining a class it is not on "Leave class". The "Your code" panel's sentence matches what is on screen.
7. Tests: `test/savecode.js`, `test/review.js`, `test/session.js`; `E2E_ONLY=session`, `review`, `save-line`, `keep`, `handoff`, `open-checkup`, `classes`. New browser checks: Back inside the check-up; the leave dialog with typed lines; the code visible on the closing screen.
8. Changes on purpose: `aria` (6, 8), `session`, `review`, `save-line`, `open-checkup`.
9. Must hold: nothing is stored; the code format stays version 1 in this step; the hand-off card stays five items or fewer at 320 px; hash links and Back on the tree tab; the page still opens on the check-up, with "I have a save code" under the first card and no skip (the owner's rule of December 20, 2026); the check-up shows no counts, numbers, minutes or verdicts.

### Step C — `step-c-done-rule`: a "done" that means something, and a session that can earn it

Closes: teacher-persona-1, student-persona-2, student-persona-3 (what the code holds), and the grading audit's items B.1 and B.2 (probes P2 and P3). It carries the plan's step Q5.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): 
- **(C.1) The answer alone stops counting as a clean solve.** This reverses the owner's choice of December 20–21, 2026 (trial step 3, PR #151), so it is a switch: `progress.answerOnlyCounts` **(new)**, default false (the new, stricter rule); true brings back today's counting exactly. Say this first in the PR.
- **(C.3) The explanation is option (a):** turn on the existing `progress.identifyCountsAsExplained`, so a matched step in "Which skills did you use?" counts, and stop counting the free-text box. No new screen is built (option (b), a move menu in `renderExplain`, is not built).
- **(C.4) Option 1, with the later day on top.** A clean session meets today's rule in one visit, and "done today" then becomes fully done on a later day (item 5). Option 2 (the save code carrying a skill's in-progress counts) is not built.
- **The later day:** "done today" unlocks the skills above it (otherwise a student with no save code could never advance); skills the check-up marked done do not need the later day; the 100 XP (`skillDone`) is paid at "done today", as now, so nothing is delayed or taken away; a student who never loads a code sees "Done today. Check again another day." and loses nothing; no link carries the code after "#" (a privacy choice; the safest answer is no).

If this is too large for one PR, split it: `step-c1-done-counting` (items 1 to 3) then `step-c2-later-day` (items 4 to 6).

1. **Answer-only.** While `progress.answerOnlyCounts` is false, in `src/progress.js` a `solved` event with `answerOnly: true` goes to `r.helped`, not `r.clean` (L261–268); a later clean solve of the same problem with work (the existing work-shown path) moves it to clean. Already on main since trial step 3: the 4 XP, the line `game-xp-answer`, `cele-answer-only`, the `ao-nudge` line and the teacher flag `answer-guessing`. Do not redo them. A right bare answer after guesses is already `answerOnly`, and so is the answer under a copy of the problem (probe P2). One path is still open: test first what the page sends for four flagged bare answers, then a line that only restates the problem in other words, then the answer. If that `solved` event is not `answerOnly`, a solve of a problem that had an `aoGuess` this visit goes to `r.helped` unless the lines hold at least one step the engine reads as a move (`src/steps.js` `moveTaken`, sure). Add the case to `test/answer-only.js` and `E2E_ONLY=guess`.
2. **Guessable skills count misses.** `src/progress.js` starts recording first-try misses per skill (problem keys only) from the `solved` event's `guess` / `interpret` fields and from the `flagged` event of a guessable problem. The rule's numbers go in `progress.interpret` (rights needed, the window, misses allowed). Do not use "2 rights, misses no more than rights over the last 4": by enumeration a pure guesser on 6 four-choice questions finishes about 41% of the time under it.
   - Before coding, compute by enumeration, as `test/progress.js` will, two chances on the real number of questions and choices of each skill: that a pure guesser finishes, and that a student who is right 80% of the time finishes. Pick the smallest numbers that give under 5% and at least 85%. For comparison, 4 first-try-right of a skill's 6 questions gives 3.8% and 90% with four choices, but 10% with three.
   - If no rule over the existing questions meets both, do not relax the 5%: add meaning questions for that skill through the templates (`node scripts/content-gen.js`), or, if that does not fit this PR, leave that skill on today's rule, list it in the PR and log it.
   - The rule covers the 9 skills in `progress.interpret.skills`. Skills whose counting problems are all another `guessKinds` kind keep needing 3 and gain the same miss rule.
   - Say what happens when every question of a skill was used without meeting the rule: a missed question may come back after a number of other problems (a config number), and until then the skill stays "working on it" with one kind line.
   - The save code does not carry misses: a loaded code starts the window empty; say so in the privacy review.
3. **The explanation**, option (a) above. The free-text box stays as optional writing that never counts, and skills where naming is never offered (the path, meaning questions, classification, graphs) need no explanation. Update `test/progress.js` L298 (it asserts `r.explained` in the walk) on purpose.
4. **The session (Option 1).** Inside a session the naming of one step is asked once (the explanation under C.3); "One more on your own" counts as the spaced solve; two short problems of other skills come before it (`src/session.js` `plan`, `session.interleave` in `src/steps-config.js`), so one clean session meets the rule. Say in the code how the varied solve is met: the two other-skill problems before the last question make its first move differ from the problem before it, or the session's mixed problem counts as mixed. The interleaved problems come from open skills when no related skill is done (a new student has none): change `session.related` to say so. A2's `warmOnly` items and a Finish problem (it counts as help) are never among the solves the rule needs. The closing screen and the session card stop promising what the code does not hold, and after a finished session the tree shows the skill's real state.
5. **A later day.** A skill that meets the rule in one visit shows "Done today. Check again another day." / "Hecho hoy. Compruébalo otro día." It is fully done after one clean solve on a later day; the Quick review (`reviewed` event) counts as that solve. Save code version 2 **(new)** in `src/savecode.js` (today `VERSION = 1`, L71) reuses version 1's frozen skill list and adds one bit per done skill (confirmed on a later day); version 1 codes still load and their done skills stay done. Update the comment in `src/savecode.js` that ties a new version to a new map. A new status touches `src/tree-explorer.js` states, `src/game.js` `rocket` and `path`, `src/session.js` `target`, `src/regents.js` `offered()`, the `tx-` words, `test/aria/`, and R5's finished-skill block, which must say which state it is.
6. **Switches** in `src/tree-config.js`: `progress.done.laterDay` **(new)**, default true, and `progress.answerOnlyCounts` **(new)**, default false. Set the other way, they bring back today's rules exactly.
7. Tests:
   - `test/progress.js`: hand cases for each path; a simulated pure guesser on the real bank whose chance of finishing any guessable skill is under 5%; the 141-skill walk passes under the new defaults (it needs a second day in the walk).
   - `test/savecode.js`: v1 → v2 round trips, every typo and swap still caught; `test/game.js`; `test/answer-only.js`.
   - `test/session.js`: for every skill that gets a full session, a scripted clean session ends with the skill meeting `meetsRule` ("done today"); print the skills where it cannot and why. Browser (`E2E_ONLY=session`): a clean first session, then the tree shows the skill finished and the code restores it.
   - Changes on purpose: `E2E_ONLY=guess` and `answer-only` (they assert today's counting), `session` (the check "the same solves inside and outside a session give the same save code" changes), `usedcredit`, `review`, `save-line`, `aria` (6 and any snapshot that names the new status). Say each in the PR.
8. Must hold: a done skill never goes back; help still counts for none; `docs/privacy/privacy-review.md` lists exactly what a version 2 code holds.

### Step Q6 — `step-q6-session-steps`: the session's steps say true things and ask less

Closes: session-2, session-3, session-11, session-6, student-persona-4 (the before-the-problem half and "how sure"), first-run-7 (the name; R6 did its picture), teacher-persona-9.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the Finish problem is a plain problem when the skill has one, and both asking screens are skipped when line 1 is prefilled; (b) a skip with lines typed runs the first check, because the engine's verdict on real work is truer than "skipped" (the teacher card's line changes; say so in the PR); (c) nothing else about the asking steps or the "how sure" pick is cut.

1. Problem 1 of a first session: prefer a plain problem for the Finish step (`src/session.js`, the Finish pick about L355–368); when line 1 is prefilled skip both asking screens; Skip skips both; the Feedback pane is empty and silent until the sheet is on screen. Add a browser check that any control a step note names is visible.
2. The last question: rename the skip ("Not sure yet") and move it so it is not read as a fourth "how sure" pick (`ssRenderSure` about L10923, `ssExitSkip` about L10534); a skip with lines typed runs the first check; the first Check counts with "how sure" blank; after a miss Check stays filled until the work checks out, then Finish is filled.
3. After "Done for today": the card says the session is done and when to come back, with a quiet "Do one more session"; the sheet is cleared; "The steps are listed below." is removed in both languages.
4. The Learn step names the skill (`ssDrawLearn`); "Get lost?" is hidden on a one-line example.
5. The class pace line ("Your class is on ...") shows on the check-up done screen and the Learn step.
6. Tests: `test/session.js`, `test/asking.js`, `test/learn.js`, `test/wording.js`; `E2E_ONLY=session`, `asking`, `learn`, `pacing`, `handoff`. Changes on purpose: `session`, `asking`, `aria` (6).
7. Must hold: the last question's result is decided on its first Check and kept; the hide list until that Check; a Finish line is never the answer; the private tutor-only line never reaches the card.

### Step Q7 — `step-q7-help-in-view`: help opens where the student can see it, and survives an edit

Closes: practice-laptop-2, help-4, practice-phone-4, accessibility-2, accessibility-5, practice-laptop-8, help-9, robustness-7, states-feedback-11.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): hints stay after an edit (item 4), behind a switch because the stale rule was deliberate: `help.keepAfterEdit` **(new)** in `src/steps-config.js`, default true; false brings back today's clearing exactly. The verdict and every line mark are still withdrawn at the first keystroke. The row Delete buttons leave the Tab order only with the keyboard path of item 5 tested.

1. A help panel taller than the room left scrolls its top to about 16 px under the window top, focus on its header (`examplePress`, `renderNextPanel`); the picture card folds to one line while an example or "What's next?" is open.
2. After every hint lands (`pmLand` about L3400) the after-Check fit rule runs again; when the lines cannot fit, hints 3 and 4 start with a quote of the two lines they talk about.
3. After Check the flagged row is never cut; an `is-after` row gets its own words, not a second "look again".
4. The first edit after a check (`markStale` about L1446) withdraws only the verdict and the line mark. Hints and the picture already shown stay, read-only, under "Help from your last check" / "Ayuda de tu última revisión" until the next Check.
5. Keyboard: Ctrl+Enter / Cmd+Enter runs Check and the note says so (`onLineKey`); after a flagged check focus goes to the feedback heading's "Line n" button; the row Delete buttons leave the Tab order (`tabindex="-1"`, never `aria-hidden`: each keeps its name for screen readers), and the keyboard way to remove a line stays Backspace on an empty line (`onLineKey`, about L1481), said once in the help text (a new string, both languages); the check row is sticky while the sheet is taller than the window.
6. The AI example is drawn through `exampleCard`; the built-in example's picture is for the step whose move matches the slip, or none.
7. Each coach request has a page-side time limit (a number in `src/steps-config.js` `ai`) that falls into the existing "timeout" fallback (`serverJson`). The blocked-library message adds "tell your teacher".
8. Tests: `test/steps.js`, `test/examples.js`, `test/lost.js`, `test/server.js`; `E2E_ONLY=margin`, `lost`, `fixes-hints`, `fixes-a11y`, `fixes-errors`, `speak`, `gloss`. New browser checks at 1366x768 and 390x844: the example's header and the flagged row are in the window after each press; one Backspace keeps hint 1; by keyboard only, clear line 2 and press Backspace: the line is removed and focus is on line 1.
9. Changes on purpose: `aria` (1, 2), `margin`, the picture-card checks that expect the coach box to empty on an edit.
10. Must hold: rule 6 (every control works by keyboard: removing a line included); the after-Check view at 1366x768; once work is edited every mark still reads "Not checked yet" on screen and for screen readers; the leak guard on every AI example.

### Step Q8 — `step-q8-phone-sheet`: typing and checking on a phone

Closes: practice-phone-5, practice-phone-3, help-8, practice-phone-10, practice-phone-2, practice-phone-12, robustness-9.

Decisions: none left. The pinned Check bar on phones is part of the chosen look, and R3 built it (R1 rewrote the design direction to say so).

1. While a line has focus on a touch device, a one-row key strip (x, x², (, ), −, +, =, /) sits above the keyboard with Check at its end; the inputs get `enterkeyhint`; "=" and "+" join the first key set (`src/steps-config.js` `keyboard`, L43; `renderKeys`).
2. R3 pinned the check row at 640 px and narrower (`position: sticky`, so DOM and Tab order stay). Here, make it hold with the key strip of item 1 and with the on-screen keyboard open: the strip, the focused line and Check are all in the visible part of the window.
3. On touch the delete button shows only on the focused row, and a delete offers "Line n removed. Put it back" for a few seconds (memory only; `removeLine`).
4. A line that overflows steps its font down or wraps and always shows a fade where text is hidden; the number gutter is narrower at phone width.
5. The header keeps one layout from the start at 480 px and narrower, so "Your code" and "Join a class" appearing later move nothing.
6. Tests: `test/core.js`, `test/speak.js` (every math key is read); `E2E_ONLY=small`, `look-sizes`, `natural`, `messy`, `classes`. New browser checks at 320 and 390 px, normal and Extra large: no bank solution line is hidden without a fade; Check is inside the window with hint 1 open; the header height is the same before and after the first Check.
7. Changes on purpose: `small`, `look-sizes`, `aria` (the `aria-keys` group gains keys).
8. Must hold: tapping a math key keeps focus in the line; no sideways scroll at 320 px; pinch zoom allowed. Not in this step: replacing the phone keyboard with the app's own pad.

### Step Q9 — `step-q9-check-up-flow`: the check-up asks less, places better, and shows gaps (holds the earlier D.4)

Closes: first-run-5, student-persona-5, first-run-6, first-run-11, states-feedback-8, and the grading audit's item B.6.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the check-up may end when the lowest card is "new", but only after an answer; it is never a skip button; (b) gate questions stay, and no lower accuracy figure is accepted: the bars of `test/diagnostic.js` and `test/quick-sim.js` must pass as they are, and if they fail without "Want to try one anyway?", keep that question and log it; (c) a strong result moves only the starting point (item 5) and never marks a skill done that was not asked.

1. "New to me" steps down with no "Want to try one anyway?"; the check-up can end when the lowest card is new (`src/diagnostic.js` `quick.act`).
2. A typed answer gets a short neutral "Got it. Next one." / "Listo. La siguiente."; a change of topic says why (finding student-persona-5 has the case); integer questions get an integer placeholder; `qc-why-under` loses the long skill title.
3. "Plot ..." items that want a typed point are reworded in the templates (`scripts/content-templates*.js`, then `node scripts/content-gen.js`); inequality questions show "<" and "≤" in the first keys; the progress marks match the real length.
4. An unreadable answer gets the amber field-error style with `aria-invalid`.
5. A student who answers everything right starts one step above the highest skill answered right in the chain they got furthest in, with the reason.
6. **Gaps (earlier D.4).** In `src/diagnostic.js` `quick.result()`, report every skill that was asked and missed (gate and probe questions included) and is not the starting point, as a new list, `missed` **(new)**. The done screen lists at most 2 of them that sit under Ground work beside the starting point: "Also worth practicing: {skills}." / "También vale la pena practicar: {skills}." (a new `qc-` key). The tree marks them, and `src/progress.js` `handoff().checkup` names them on the teacher card.
7. Tests: first add the two personas to `test/diagnostic.js` (A: "I can" on every card, misses only `found-integer-add-sub`; B: also misses `lin-ineq-flip` and `lin-ineq-compound`); they fail before item 6 and pass after. `test/quick-sim.js` and `node scripts/quick-checkup-sim.js` (the accuracy bars), `test/content.js`, `test/session.js`, `test/unlock.js`; `E2E_ONLY=quick`, `open-checkup`, `handoff`.
8. Changes on purpose: `quick`, `open-checkup`, `aria` (4).
9. Must hold: the page still opens on the check-up, with "I have a save code" under the first card and no skip (the owner's rule of December 20, 2026); no counts, numbers or minutes on it; never a question a guess can answer; no verdict shown; at most 6 questions and 10 cards; a skill the check-up does not reach is never marked done. Check the "Simplify −5²" gate case before touching gate selection (the audit did not reproduce it).

### Step Q10 — `step-q10-load`: loading, speed and sound

Closes: robustness-3, states-feedback-4, robustness-8, robustness-6 (the doc only), states-feedback-9, teacher-persona-11.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) sound starts off (a classroom is the safer default; one press turns it on); (b) the coach limit is keyed by address and class code but its default number stays 30 per 5 minutes, so no key can spend more than today; the owner raises `COACH_RATE_LIMIT` when they accept the cost (the spring trial runs with the coach off). Not done, in any step: remembering Display choices on the device (rule 4), sending data as separate files (the single-file rule), putting math.js inside the page.

1. Store each check-up item's and bank problem's kind at build time (`scripts/content-gen.js`, `scripts/page-data.js`, `build.js`) so `kindOf` / `quickPlan` in `src/diagnostic.js` do not run the engine over 1,134 items at start; "Loading…" stays until the first screen is drawn; a test holds the longest task after start. `test/content.js` and `test/build.js`: for every check-up item and bank problem the stored kind equals what the engine says (`kindOf(text)`), so a stale kind can never put a guessable question in the check-up; only `node scripts/content-gen.js` writes it.
2. The loading frame shows only the title and one centred line in the page's colors; tabs, sheet and footer folds stay hidden until boot decides the first screen (`src/shell.html`, `src/boot.js`).
3. The font stylesheet no longer blocks rendering; a watchdog in `src/boot.js` (about 15 s, a config number) shows the existing "The math checker didn't load" message.
4. Sound starts off (`src/look-config.js` `sound.on: false`); a class link can carry "sound off" (`src/links.js`).
5. The coach rate limit (`server/index.js` L78, L210, L435) is keyed by address and class code, with the default number unchanged; document `COACH_RATE_LIMIT` in `docs/hosting.md`. One line in `docs/privacy/privacy-review.md`: the coach request now carries the class code, used only for the limit and never logged.
6. `docs/page-size.md` gets fresh numbers from `node scripts/load-time.js` (quiet machine).
7. Tests: `test/build.js`, `test/size.js`, `test/diagnostic.js`, `test/content.js`, `test/server.js`, `test/look-pieces.js`, `test/links.js`, `test/selfhost.js`; `E2E_ONLY=size`, `open-checkup`, `look-celebrate`, `school`, `selfhost`, `links`. Changes on purpose: `look-celebrate` (sound starts off), `size`.
8. Must hold: one self-contained file plus math.js (pinned at 15.2.0 in three places); the two plain boot messages; no student text logged; class-event limits unchanged.

### Step Q11 — `step-q11-access`: accessibility repairs and a search that finds things

Closes: accessibility-3, accessibility-7, accessibility-6, accessibility-8, skill-tree-11, help-10 (the 44 px half; R4 did its look).

1. Under 600 px tall and 1000 px wide the skill drawer is a full-screen sheet with only its Close row sticky; browser checks at 342x192 and 683x384.
2. The tree's student view is a `div` or labelled section, not a second `main` (`src/tree-explorer.js`). `dist/tree-explorer.html` keeps its `main`.
3. Forced colors (finding accessibility-6): in the forced-colors block the unselected tab's `border-bottom-color` is Canvas and the selected tab is weight 700. Re-check it against the tabs R2 drew.
4. The "Line n" link and the worked example's lines get a 44 px hit area.
5. "Find a skill" (`search` in `src/tree-explorer.js`) matches per word with simple stemming, searches descriptions and region names, has a short synonym list in both languages (`src/tree-explorer-config.js`), and shows the nearest skills when nothing matches.
6. Tests: `test/tree-explorer.js`; `E2E_ONLY=explorer`, `fixes-a11y`, `small`, `lost`. Changes on purpose: `aria` (3: the nested main goes), `explorer`.
7. Must hold: every control works by keyboard and has a name in words; the audit page `dist/tree-explorer.html` unchanged in behavior.

### Step Q12 — `step-q12-regents-picker`: Regents practice and the picker

Closes: other-modes-1, other-modes-2, other-modes-4, other-modes-5, other-modes-12 (only its missing space; see the decision).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the formula sheet starts closed at every width; one press opens it; (b) no second way into Regents practice is added: `CLAUDE.md` says the button under the "Regents ready" bar is the one way in, and R7 already gave that button its own card near the top of the tree tab. Finding other-modes-12 stays open for the owner.

1. On a shown-work question "Next question" is outlined until the question has full credit, and on narrow screens the sheet's action row comes before the credit box (`rgAfterRender`).
2. The formula sheet starts closed at every width (open only in "Like the real day") and is drawn full width under the work panel, outside `#feedback` (`rgSheetBox`; `regents.sheetClosedBelowPx`, `src/tree-config.js` L337).
3. A multiple-choice pick does not move the page; feedback and "Next question" end inside the window at 1366x768.
4. Starting any round or mode closes the picker and the mode fold and scrolls the panel to the top, leaving one quiet "Pick something else" line.
5. Fix the missing space in "Part I · Multiple choice".
6. Tests: `test/regents.js`, `test/regents-items.js`; `E2E_ONLY=regents`, `regents-day`, `regents-link`, `both`, `find`, `own`. Changes on purpose: `regents`, `aria` (5, 7).
7. Must hold: no key, mistake id or item id in the DOM before a pick; never show an item's `text` when it has a story.

### Step Q13 — `step-q13-find-which-own`: Find the mistake, Which move, My own problem

Closes: teacher-persona-2, teacher-persona-3, other-modes-8, other-modes-11, other-modes-6, other-modes-7.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) a teacher's link opens a locked skill's rounds, as a teacher's link already opens exactly the teacher's problems (`progress.practiceOpenOnly`'s own exception); (b) the own-words step gets a quiet Skip (those words are never graded or sent); (c) mixed practice still waits until the ten equations are sorted (`which.passSort`), unchanged.

1. Find the mistake is offered for the link's skill on `?skill=` and with the teacher view on; a `?find=<skill>` link **(new)** exists (`src/links.js`, `src/find.js` `offered`, `fmOffered`); the empty message names skills that do have rounds.
2. Projector view (`html.is-projector`) enlarges the problem, lines, step sentence and choices to at least 2rem, hides the folds, the save box and the card button, and uses the full width; the test measures a line's font size.
3. Find: the message after a tap sits right under the step heading; the last screen drops its repeated sentence; the own-words step has a quiet Skip.
4. Which move: a filled "Next equation" under the feedback; the reason question only after a non-recommended pick; one instruction and one Next in mixed practice.
5. My own problem (`renderOwnBox`): the sheet is hidden until a problem is in use; "Use this problem" is the filled button; the can't-read message sits right under the problem row; the steps box waits behind "I already have my steps".
6. Tests: `test/find.js`, `test/which.js`, `test/links.js`; `E2E_ONLY=find`, `own`, `links`, `links-plus`, `small`, `teacher-app`. Changes on purpose: `find`, `own`, `aria` (5), `small`. Update `docs/tryout-guide.md` and `docs/trial-teacher-guide.md`.
7. Must hold: nothing on screen holds the corrected line before the fix; a round never counts toward done unless `progress.findCountsAsSolve`; a typed problem still starts only on "Yes, use this problem"; never share an address with `teacher=1` in it.

### Step Q14 — `step-q14-words`: one name per thing, in English and Spanish

Closes: teacher-persona-4, spanish-wording-2, spanish-wording-1, spanish-wording-3, spanish-wording-4, spanish-wording-6 (the one key), spanish-wording-7, spanish-wording-8, spanish-wording-9, spanish-wording-12, skill-tree-10.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the card is "Card for your teacher" everywhere (it is what the button `ho-show` says today); (b) for each Spanish term take the teacher's pick from `docs/spanish-terms.md` where one is filled in, else the term most keys already use ("docente", as in `ho-show`; "habilidad"), and list every changed Spanish string in the PR for a Spanish-speaking teacher to read; (c) the grade band is hidden from students and kept in the teacher view. "desliz" for slip is not changed (a native speaker's call).

Read `docs/spanish-terms.md` first (written by `scripts/spanish-terms.js`, with a "Teacher's pick" column for exactly these choices). After the changes run `node scripts/spanish-terms.js` and commit the doc.

1. One name for the teacher's card everywhere (page, guides, README, Teacher app); the save-code strings (`save-line`, `ss-close-code`) say where the code is really typed: "on the first screen, press I have a save code" (and Spanish); the Teacher app's "They start on problem 1" and the Day 5 board line in `docs/trial-teacher-guide.md` are corrected (finding teacher-persona-4).
2. On a Spanish page the teacher card starts with the existing line that says the card is in English for the teacher.
3. Spanish: one term for teacher, one for the save code, "habilidad" in the seven "destreza" keys (search `src/strings.js` for "destreza"; finding spanish-wording-7 lists them), one name for the unlock check and for "ready for a refresh", the door-move key says "movimiento", one quote style, "presiona", one name for built-in hints, "dividir entre", the missing spaces.
4. English: "Find where I start" becomes "Take the quick check-up" with a clearer note; "Check work I already did" becomes "Paste work from paper"; "press Check" names the button in full; the unlock check is not called "quick check".
5. "Ground work (grades 6–8)" loses the grade band for students; "Working on it." is followed only by "Every try helps."
6. Tests: `test/wording.js`, `test/readability.js` (`node scripts/readability.js --md`), `test/strings-selftest.js`, `test/hint-words.js`, `test/trust.js`; `E2E_ONLY=fixes-words`, `handoff`, `teacher-app`, `quick`, `check-work`. Changes on purpose: `aria` (3, 4, 8 where a renamed button is heard) and `docs/screen-reader-checklist.md` (it quotes button words in bold).

### Step Q15 — `step-q15-teacher-fixes`: the card, the prints, the sign-in

Closes: teacher-app-1, teacher-app-5, teacher-app-11, teacher-app-9, teacher-app-4, teacher-app-6, teacher-app-12.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): (a) the new field is added: it is a count and a catalog mistake id, like the fields beside it, with its line in `docs/privacy/privacy-review.md`; (b) the browser is never asked to save the teacher key (nothing stored; keep `autocomplete` off), so finding teacher-app-6 stays open for the owner; (c) the printed exit ticket gets its name line, and the privacy review says that a name is written on paper only and never typed into the app.

1. The closed hand-off card and the card code carry "Started, not finished: n" with its mistake, first when not zero (`src/progress.js` `handoff().short`, `handoff.short` in `src/tree-config.js`, `src/cardcode.js`: a new field at the end of the format, a new move code only at the end of `MOVES`). Details rows are short labelled lines.
2. "Exit ticket with the answer key" (and the Find and fresh-problem sheets) prints the key for the sheet just printed; "New problems" is its own button. The exit ticket has "Name ____  Date ____" on each copy.
3. The dashboard prints its bars; a heading stays with its table. At 390 px each row of the Problems table stacks as lines.
4. Small repairs (finding teacher-app-12): a disclosure marker on the "Show answers" summary (`src/teacher.css`), a style rule for the Teacher app link so it is in the page's ink, and every `summary` at least 44 px tall at 390 px.
5. Tests: `test/progress.js`, `test/cardcode.js`, `test/printpack.js`, `test/server.js`; `E2E_ONLY=handoff`, `cardcode`, `print`, `print-more`, `teacher-app`, `classes`, `measure`. Changes on purpose: `handoff` (the five-item cap at 320 px must still hold), `cardcode`, `aria` (8), `print`.
6. Must hold: old card codes still read; the card holds ids, labels and counts only; class messages keep their six fields; the class code and key stay out of printed titles and addresses.

### Step Q16 — `step-q16-short-skill-names`: short student names for the 141 skills

Closes: skill-tree-7, spanish-wording-11.

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): the engineer drafts the 141 short names in both languages from the long names, the tests hold them to the wording rules, and the PR and `docs/skill-map-review.md` list every pair, marked "not yet read by a teacher", for a teacher and a Spanish-speaking teacher to correct. A switch, `tree.shortNames` **(new)** in `src/tree-config.js`, default true, brings the long names back everywhere. R7 drew the cards for the long names; this step swaps the words only.

1. Each skill gets a short student name in English (`data/skills.json`) and Spanish (`data/skills-es.json`), a new field. Tree cards, Today's session, Today's quest and "Next on your path" use it; the drawer and the teacher view keep the long name and the standards wording.
2. Update `scripts/check-skills.js`, `scripts/skill-map-review.js`, `scripts/tree-explorer-data.js`; run `node scripts/skill-map-review.js` and `node scripts/tree-audit.js`.
3. Tests: `test/strings-selftest.js`, `test/skills-selftest.js`, `test/tree-explorer.js`, `test/wording.js`, `test/size.js`; `E2E_ONLY=explorer`, `session`, `quick`. Changes on purpose: `aria` (3, 4, 6, 8), `explorer`.
4. Must hold: skill ids; the save code's frozen skill list.

### Step D3 — `step-d3-earlier-help`: earlier help across problems

Closes: the grading audit's item B.4. Pure behavior: it needs nothing from the look, and R4 (done earlier) must keep working.

1. When the same named mistake type comes up on 2 problems in a row, the next problem's first slip of that type opens its warm-up at once. Use `tree.cameUp` (`cameUpLog`, `src/app.js` about L2002–2030) for the count. Put the "2" in `src/steps-config.js` beside `tries.warm` (for example `tries.repeatWarm: 2` **(new)**). An `other` slip (a bare guess) never triggers it. The warm-up is off on the core page (`featureOn('warmup')`) and opens once per spot; keep both.
2. The warm-up starts at the easiest item and is never harder than the student's problem. Pick by level in both sources: `data/warmups.json` (`warmItems`) and `warmOwn` (`src/app.js` about L2088). Give the 64 hand-written bank problems a level in `src/problems.js` (or treat a missing level as what `src/progress.js` `problemLevel` returns) so lin-3 no longer sorts first, and never serve an item whose level is above the open problem's. If the bank changes run `node scripts/skill-map-review.js`.
3. Tests: `test/warmups.js`, `test/progress.js`; a new browser section, `E2E_ONLY=repeat-warm` **(new)**, added to the `E2E_ONLY` list in `CLAUDE.md`: the same sign slip on two problems, then the third problem's first slip opens the warm-up on an item no harder than the problem; a guess does not.
4. Must hold: R4's one ladder (the warm-up opens in the place R4 gave it); the warm-up never counts as help; a warm-up answer is checked by the engine.

---

## Part 3: the winter looks

### Step B — `step-b-winter-looks`: two winter looks the student picks (after Parts 1 and 2, on Trail's tokens)

Two optional looks, chosen only by the student in the Display panel, for the visit only. Nothing is stored or sent. Neither is ever on by default, and no teacher, link, class code or wrapper page can force one.

**Holiday:** a snowy desk with Christmas trees. **Winter:** the same snowy desk with snowy pines in ice blue and slate, for students who prefer a non-holiday winter look.

The earlier version of this step was written before "Marked Work" and before the look was chosen. It conflicted with the code in six places (measured December 22): a green pen is 1 degree of hue from the teacher's green; gold is 9 degrees from the "look again" amber; decoration is banned on student pages; there is no empty gutter to snow in at 1366 px (43 px each side) or on phones (the sheet is the full width); `--desk` also fills about 15 inner boxes that hold math; and several tests pin today's shape. The rules below resolve them. **Build on the tokens R1 wrote, never on tokens of your own, and re-measure every number below against the chosen look before coding** (Trail has a dark top bar, a lavender desk, a pink "you are here" and another pen, so none of the numbers above can be taken as measured).

Decisions (made with the safest option and already listed in `docs/decisions-made-for-you.md`; add a line there if the step decides anything else, or differently): 
- **Decoration on the student page.** The chosen look already brought small drawings back (LOOK answer 4), and the owner asked for these looks in the original brief, so this is not a new reversal. The winter pieces are the one case where a drawing may repeat down the page.
- **A look that changes more than the pen.** As written below, a season changes no token of Trail at all; it only adds a decorative layer and strips. `docs/design-direction.md` (as R1 rewrote it) gets one sentence saying so.
- **Where it shows.** The owner asked that "the whole page is snowy, with Christmas trees". With gutters alone a picked look would show nothing on a phone and only a thin texture on a 1366 px Chromebook. So add two static decorative strips on `.page--app` at every width: one above the top bar and one under `.foot`, `aria-hidden`, never over a control, never taller than 3rem. The strips hold `drift` and `tree` or `pine`; the gutter layer holds the flakes and, where a gutter is at least 6rem wide, a tree or pine. Below 40rem only the strips show.
- **The core page** (`core.on: true`) does not show the group; add a feature id beside `accents`.

1. **Settings.**
   - Use the id `season` **(new)**, not `look` and not "theme": `dp-theme` already means "Light or dark", and `look` already means "look again" in code (`.look-mark`, `state.look`, `data-look-out`). In `src/look-config.js` `display`, add `season: { choices: ['none', 'holiday', 'winter'], start: 'none', plain: 'none' }`.
   - In `src/app.js`, add `season` to `DP_GROUPS` and `DP_ATTR` (`data-season` **(new)**, about L3787); `dpGroup` and `dpApply` then handle it. Name no choice ("holiday", "winter") in `src/app.js` (`test/look-pieces.js` L377 forbids it).
   - Unlike the other groups, `dpInit` does not keep a pre-set attribute: it always starts the group at none and removes any `data-season` found on `<html>`. No address key, set link or teacher switch sets it.
   - A "Let it snow" switch, off by default, drawn only while a season is picked, built like the Sound group (`dpGroup('snow', ['on', 'off'])`, handled in `dpPick`, state in `LOOK`, memory only). It sets `html.is-snowing` **(new)**; picking none removes it. Move focus sensibly when the group appears or goes.
   - Words, English / Spanish: all **(new)** keys: `dp-season` ("Winter look" / "Estilo de invierno"), `dp-season-none` ("None" / "Ninguno"), `dp-season-holiday` ("Holiday" / "Fiestas"), `dp-season-winter` ("Winter" / "Invierno"), `dp-snow` ("Let it snow" / "Que nieve"), `dp-snow-on` ("On" / "Sí"), `dp-snow-off` ("Off" / "No").
2. **Colors.**
   - A season changes none of the chosen look's own tokens: not the desk, the sheet, the inks, the rules, the status colors, or the pen. The student's pen stays whatever R1 left: the Pen color group's choice if the group survived, else the one pen. A season never sets `--pen`. (The earlier brief had the look set the pen, evergreen or slate blue; that is dropped because evergreen measured 1 degree of hue from the teacher's green.)
   - Add new tokens only, all four **(new)**: `--season-a`, `--season-b`, `--season-c`, `--season-snow`, in `:root[data-season="holiday"]` and `:root[data-season="winter"]` blocks, each with a light block, a dark media block and an identical `[data-theme="dark"]` block.
   - The snowy texture is a `background-image` of CSS gradients built from those tokens (no image files), on `body:has(> .page--app)` only and only where the desk shows (from 40rem up today), and on the two strips at every width. Nothing that holds math, a hint or a control changes its background.
   - Every `--season-*` color is at least 30 degrees of OKLCH hue from the chosen look's "look again" colors (`--warn`, `--mark` today), and from its pink "you are here", and is used only as decoration outside the sheet. A `--season-*` green never appears inside `#work`, the coach's note, a line mark or the Done stamp, because green is the teacher's mark (`--ok`). Prefer white and ice blue to gold for the star; cranberry must also clear the margin rule's hue.
   - `scripts/design-tokens.js`: teach `blocksOf()` the `[data-season="..."]` selector (today any such block is dropped silently, so it would go unchecked while tests pass), add the list of seasons, and a season argument to `theme()`. `test/tokens.js`: a season block sets only `--season-*` tokens; its two dark blocks are identical; each `--season-*` color clears 3:1 on the desk; the hue rules above hold in light and dark; under the four visions of `K.VISION` the season colors stay apart from the status colors. Then run `node scripts/design-tokens.js --md`.
3. **Pictures.**
   - Add four pieces to `src/look-art.js` **(new)**, plain ES5 data plus `draw()`, `aria-hidden`, no faces, digits or words: `tree` (a Christmas tree with a star and baubles), `pine` (a snowy pine), `flake`, `drift` (a low snowdrift edge). Holiday uses `tree`; winter uses `pine`; both use `flake` and `drift`.
   - Colors come from the season tokens through new classes; never `var(--mark)`, `var(--celebrate)` or `var(--pen)` in these pieces. No animation inside the SVG.
   - They are drawn in a layer of their own behind the page and in the two strips, never in an `.art-slot` and never inside the sheet. Places: the desk beside the sheet where a gutter exists, the strip above the top bar and the strip under `.foot`. Not inside the top bar (it holds the tabs and Display) and not in empty states (they have no picture slot, and a second drawing there would break "one per screen").
   - Add one sentence to `docs/design-system.md` "Illustrations": a winter look the student picked is the one exception to "at most one drawing per screen".
4. **Snow motion.**
   - One fixed layer behind the page (z-index under `.page--app`), `pointer-events: none`, CSS animation only (no JavaScript loop). The page's own boxes keep their opaque backgrounds, so no flake is ever drawn over the sheet, a line, a hint, a picture or a control.
   - Flakes fall only in the side gutters and only when a gutter is at least 3rem wide. At most 12 flakes, each fall 12 s or longer, on a new `--dur-snow` token **(new)** that reduced motion sets to 0. Where there is no gutter (today: 1366 px and below), the look is still: the texture and the two strips.
   - Still, with the layer hidden, when any of these hold: `prefers-reduced-motion: reduce`; the switch is off; any print (both `html.is-printing` and `body.hp-printing`); `html.is-projector`; `html.is-rg-day` and any open Regents set; the check-up (`.tree-panel.is-qc-focus` or `.page.is-opening`; neither is a class on `<html>`, so use `:has()` or one class set by the code that already toggles them); the last question of Today's session; forced colors; below 40rem (there the gutter layer is hidden and only the two strips show). The strips never move. They are hidden in print, in forced colors, in projector view, in a Regents set, during the check-up and on the last question of Today's session; reduced motion, the snow switch and the width do not hide them.
5. **Never decorated.** Both print paths stay dark ink on white and show neither the layer nor the strips. Forced colors sets the layer and the strips to `display: none`. Scope every rule to the student page, because `src/style.css` is inlined into `dist/teacher.html`, `dist/pictures-dev.html` and `dist/tree-explorer.html`. The teacher view inside the student page (`#teacher`, the tutor view, the hand-off card) is never decorated.
6. **Housekeeping.** One paragraph in `docs/privacy/privacy-review.md` (the look lasts for the visit; nothing stored or sent). Update `docs/design-system.md` "Display settings" and "Illustrations", the `look-config` and `look-art` entries of `CLAUDE.md`, and `.github/copilot-instructions.md`. Update three header comments that count the groups or combinations: `src/look-config.js` (about L39–46), `src/app.js` (about L3778–3786) and `test/tokens.js` ("ten accent x theme combinations"). Re-record the size and report how many KB the looks add (the page is already over its 1,800 KB target).
7. **Tests.**
   - `test/look-pieces.js`, updated on purpose: the display groups list (L361–364: one more group), the art piece names (L83), colors (L85) and class pattern (L91); its loop at L366–370 then covers the season words and CSS blocks.
   - A new browser section, `E2E_ONLY=look-season` **(new)**, added to the list in `CLAUDE.md`: each season picked by keyboard sets `data-season`, and "None" removes it; a page opened with `data-season` already on `<html>` starts with none; at 1366x768, 1280, 768, 640, 390 and 320 px no flake's box intersects `.page--app`'s box and no strip overlaps a control; at 390 px with a season picked the two strips are visible; the gutter layer is `display: none` below 40rem, and the layer and the strips are `display: none` in print media (both paths), in forced colors, during the opening check-up, in a Regents set and in projector view; `getAnimations()` is empty under reduced motion and with the switch off; if the Pen color group exists it still works with a season on, and `--pen` has the same computed value with and without a season; every line mark and the coach note have the same computed colors with and without a season; no sideways scroll at 320 px; dark mode; nothing in local or session storage.
   - Update `E2E_ONLY=look-display` on purpose (it asserts the group count). The `test/aria/` snapshots stay unchanged (the open Display panel is in none); every older browser check still passes with no season picked.

---

## Part 4: per-student progress (a privacy decision first; only Step E runs)

### Step E — `step-e-privacy-decision`: docs only, and the last step that runs

Steps F and G need per-student records over time. That breaks rule 4 in `CLAUDE.md` ("No accounts, tracking, per-student records, or stored student work…") and the phrase "nothing that tells students apart" in `.github/copilot-instructions.md`, which wins on a disagreement. Write the decision document; do not write code. Merge it like any docs-only step. Then the work ends: Steps F and G are never started, in any part, under the standing instruction. They wait for the owner's and the school's data privacy contact's approval in writing, and the last line of `docs/decisions-made-for-you.md` says so.

Write `docs/privacy/student-progress-decision.md` **(new)** covering:
- **The design:**
  - each student enters the class code and a number from 1 to 40 that the teacher hands out on paper, beside the class code in the class bar, never in a link; the page keeps it in memory only and asks again each visit;
  - names exist only in the teacher's browser tab, from a roster file the teacher loads each visit, never sent or stored;
  - the server keeps number-keyed events only;
  - a number typed by a student can be mistyped or borrowed: say how a wrong number is corrected or deleted.
- **How this relates to `docs/trial-plan.md`:** the February to April 2027 trial starts with no server, measures its goals with no names and no per-student records, and uses a paper pre-check and post-check. The trial runs without Steps F and G. Nothing here ships to the trial class unless the school approves in writing before a date the owner names; the static `dist/school/` setup never carries it.
- **What exists already, and what the number adds that these cannot:** class totals with `path` and their CSV (trial step 6), card codes, save codes, and the paper slips "with a number in place of a name" of `docs/tryout-guide.md`.
- **What is stored, field by field**, with deletion of one student's data, deletion of the class, and a CSV export. State the retention against today's 30 days (`server/classes.js` `RETENTION_DAYS`, L20): either keep 30 days for per-student events too (then "over time" views cover one month) or propose a longer date, and list every place that promises 30 days (`server/classes.js`, `test/server.js` L387 and L464, `docs/privacy/privacy-review.md`, the agreement template, the server's start line). Class totals keep their 30 days either way. Say where per-student events are stored (a second file, not the class-totals file) and how backups are held to the same date.
- **The law:**
  - NY Education Law 2-d applies to personally identifiable information from education records, and a number the teacher can link to a student may be PII;
  - the FERPA school-official conditions (direct control, purpose limitation);
  - COPPA (a class number tied to events is a persistent identifier if a student is under 13);
  - the Parents' Bill of Rights supplement;
  - NYCPS's ERMA review, which `docs/trial-plan.md` says can take months, and NYCPS's research review (weekly check-in results read by the owner to judge the trial may need it);
  - a data-privacy agreement addendum to `docs/privacy/data-privacy-agreement-template.md`, which must replace the sentence in the template's section 3.4 that the service keeps no personally identifiable information.
  - Say that legal review is required.
- **The rule-4 rewording** proposed for `.github/copilot-instructions.md` and `CLAUDE.md`, and for the "nothing that tells students apart" paragraph of `docs/privacy/privacy-review.md`, applied only after approval.
- **The new paragraph** for `docs/privacy/privacy-review.md`.

### Step F — `step-f-study-log` (NOT RUN: only after Step E is approved in writing)

1. **Events.** Behind a server switch named like the existing `CLASS_SLIPS`, for example `CLASS_STUDY=on` **(new)**, off by default. Off means byte-for-byte today's behavior: the new route answers 404 and `validateEvent` refuses `num` as an unknown field, as now.
   - Today's class message has six fields and is sent once per problem outcome. Do not widen it. Add a second route, a second validator and a second store file for study events.
   - One event per check: `{ code, num, problem, skill, firstCheckRight, attempt, hintTop, assisted }`, plus only the fields Step E approved. Every field except `code` and `problem` is **(new)**, and so is `secs10` below. The client never sends a date (the server sets the day in the school's time zone); `secs10` is included only if Step E allowed any timing, given "dates by the day only, never the time". `skill` must be a `data/skills.json` id and `problem` a bank id or "custom". Never send text, lines, answers or names.
   - Resize the event limit (600 per 5 minutes per address today, sized for one event per problem) for one event per check.
   - Retention and deletion as decided in Step E.
   - **The page.** After a student joins a class, the class status reply says whether study is on. Only then the class bar shows "Your number (1 to 40)" (new strings, both languages; anything else gets the amber field-error style with `aria-invalid`). The number is held in memory only, never in a link, storage or history, and is asked again each visit; "Change my number" is always there.
2. **Weekly check-in** (the honest measure of "how much better"): once a week, 5 unassisted questions, with no hints, examples, coach or pictures. Build it only after Step A2 has replaced the off-skill check-up items (probe P5), because the forms are drawn from the same file.
   - Build it on `src/review.js`'s flow and `judge()` and on the session's `hide` list. Draw forms from `data/diagnostic-items.json` first (held-out items, at least 8 per skill); add `probe: true` **(new)** in `scripts/content-gen.js` only for skills with too few items (run the generator; never edit the pool), and assert in `test/content.js` that a probe item is in no practice list, warm-up, example or Regents set.
   - Mix the student's current unit (class pacing, `?unit=`) with one earlier done skill (spaced). Never a guessable kind (`diagnostic.guessKinds`). No timer.
   - "Once a week" is decided by the server from the number's last check-in day, or by the teacher opening it for the class with a link (like `?regents=1` of trial step 5); the page remembers nothing.
   - Words must not say "test" or "score": add the key prefix to `NEW_KEYS` in `test/wording.js`.
   - In-app practice accuracy is never called progress anywhere; only check-ins are. The paper pre-check and post-check of `docs/trial-plan.md` stay the trial's measure.
3. **Tests:**
   - `test/server.js`: only the listed fields pass; switch off refuses `num` and the existing field-refusal checks pass unchanged; retention deletes; a privacy fuzz checks names and text never reach the store.
   - A new browser section, `E2E_ONLY=checkin` **(new)**, added to `CLAUDE.md`'s list. With the switch off, no number box exists, no request carries `num`, and a whole visit's class messages are byte-for-byte today's six-field bodies (compare with `E2E_ONLY=classes` and `measure`). With it on: the number box by keyboard only, at 320 px, in Spanish, with nothing in storage.

### Step G — `step-g-teacher-progress` (NOT RUN: only after Step E is approved in writing)

A teacher interface in `src/teacher.js`, `src/teacher.html` and `src/teacher.css` (English, like the rest of the teacher side), on the page as R9 left it. It is built on the existing sign-in (class code + teacher key, memory only; the roster and names follow the same rule) and reuses:
- `src/reteach.js` (`pick()` takes any `{ mistakeId: count }` map, so pass a student's or group's counts; reuse `rtBox` / `rtSheet` / `rtPrint` for the card and the board sheet, and the page's link maker (`linkUrl`) for practice links; do not rebuild them);
- the `handoff` table in `src/tree-config.js` (L409–452: the flags, thresholds and moves);
- `src/printpack.js` (exit tickets; it is not on the teacher page unless R9 added it);
- `src/links.js` (`?skill=` links);
- `src/cardcode.js`'s `words` (a new move code goes only at the end of `MOVES`).

Put the pure functions in a new plain-ES5 UMD module, for example `src/teacher-progress.js` **(new)**, added to `CLAUDE.md`'s ES5 list and to `build.js`'s teacher template. Every suggestion comes from rules over the engine's mistake ids, never from the AI. These are the views:

1. **Who needs me now.** Use the page's existing quiet refresh (`REFRESH_MS`, 45 s, with "Pause updates"; do not add a second timer). Students who right now are stuck, have the same named mistake 3 or more times today, are asking for hints rapidly, or are guessing bare answers: the hand-off flags `stuck`, `same-mistake`, `rapid-hints`, `answer-guessing`, read by name and threshold from config, never hard-coded. Say how the server learns a flag: computed on the server from study events, or sent by the page as one flag id per event (then it is a field Step E must have listed). `rapid-hints` needs seconds between hints: it is shown only if Step E allowed that timing to leave the page. Each row shows the student's number (or the roster name in this tab only), the skill, the mistake in teacher words and one suggested move.
2. **One student over time:**
   - weekly check-in results with an aim line and a trend line;
   - first-try accuracy by skill per week, labeled "practice";
   - the error profile: top mistake types per week and the share fixed alone;
   - hint dependence (average deepest hint rung);
   - skills done, and which were confirmed on a later day (if Step C added it).
3. **Next steps for this student:**
   - a repeated mistake type gets its catalog question to ask, the board warm-ups and a practice link for the skill;
   - a prerequisite gap gets the prerequisite skill's link and an exit ticket;
   - 3 check-ins in a row under the aim line get "Change the plan": smaller steps, worked examples, a small group, or the teacher's own choice.
4. **Small groups for tomorrow:** students who share a top mistake type this week, each group with a reteach card and board warm-ups to print. The class-level "What to reteach tomorrow" box stays as it is. The minimum counts (`reteach.minSlips`: 5, `minEach`: 2) apply to a group too; state the minimum group size.
5. **Did it work?**
   - The teacher logs an action (what, which students or group, the date) by picks, not a text box (free text can hold a name). Say where the log lives: the tab's memory only (lost on sign-out, exported by CSV), or the server (then Step E must have listed its fields and retention).
   - The page shows that group's check-ins on that skill before and after.
   - It says "Too early to tell" until there are at least 3 check-ins after.
   - It never claims the action caused the change.
6. **Privacy:**
   - The roster CSV is loaded each visit and held in memory only.
   - Delete one student (new) or the class (exists: "Delete all class data").
   - Export CSV, built in the browser like the existing class CSV: no class code, key or roster name unless the teacher ticks "include names".
   - Nothing about a student appears on the student page.
7. **Tests:**
   - `test/teacher-progress.js` **(new)** covers the pure functions: aim line, trend, groups, "too early", and next-step rules over every catalog mistake.
   - `test/server.js`.
   - `E2E_ONLY=teacher-progress` **(new)**, added to `CLAUDE.md`'s list: keyboard only, 320 px, dark, print (through the page's existing plain-print path, `printPlainStart` / `printPlainEnd`, which keeps the class code and key out of the title and address), forced colors; no roster name in the address, history, storage, markup after sign-out or any request body.

## Research behind steps F and G (NOT RUN with them; summarize it in `docs/research/individualized-instruction.md` **(new)** in Step G's PR)

Before writing, open each URL and confirm each number and sample against the source; mark any you could not open as unverified, never from memory. (The December check could not open any of them: outbound network was blocked, so every number below is unverified until you do.) Read `docs/ALGEBRA1_RESEARCH_AND_RECOMMENDATIONS.md` first and cite, not repeat, what it already covers.

- **Data-based individualization (NCII):** a cycle of a validated program, progress monitoring, diagnostic assessment from work samples, adapting the instruction, and monitoring again. This is the whole loop of Step G: check-ins, error profile, "Change the plan", "Did it work?". https://www.air.org/center/national-center-intensive-intervention and https://iris.peabody.vanderbilt.edu/module/dbi2/cresource/q1/p01/
- **WWC, Assisting Students Struggling with Mathematics (2021, grades K–6, so apply with care):**
  - Its recommendations: systematic instruction, clear math language, representations, the number line, deliberate word-problem instruction and timed fluency activities.
  - **Timed activities are deliberately left out here:** the math-anxiety group and the app's no-timer rule come first. Say so.
  - https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC2021006-Math-PG.pdf
- **WWC, Teaching Strategies for Improving Algebra Knowledge (2015):** solved problems, including incorrect ones; the structure of representations; choosing among strategies. This supports "Find the mistake", worked examples and "Which move comes first?". https://ies.ed.gov/ncee/wwc/Docs/practiceguide/wwc_algebra_summary_072115.pdf
- **ASSISTments (Roschelle et al., 2016, RCT, 2,850 grade-7 students):** g = 0.18, largest for low prior achievers. Immediate feedback on practice plus teacher reports. https://doaj.org/article/dc037532ddfe4002a568a5f14411e4f1
- **Cognitive Tutor Algebra I at scale (Pane et al., 2014):** no effect in year 1, about +8 percentile points in year 2. Implementation takes time; set expectations. https://www.rand.org/pubs/external_publications/EP50410.html
- **Interleaved practice (Rohrer et al., 2020, 54 grade-7 classes):** d = 0.83 on a surprise delayed test. https://ies.ed.gov/use-work/awards/efficacy-study-interleaved-mathematics-practice
- **Dunlosky et al. (2013):** practice testing and distributed practice have the highest utility. This supports the later-day "done" and the weekly check-ins. https://www.aft.org/ae/fall2013/dunlosky
- **Tutoring meta-analysis (Nickow, Oreopoulos and Quan, AERJ 2024):** pooled 0.29 SD, math 0.27. Effects are larger with teachers or paraprofessionals as tutors, 3 or more days a week, during school. This supports "Small groups for tomorrow". https://journals.sagepub.com/doi/10.3102/00028312231208687
- **Real-time teacher analytics (Holstein et al., Lumilo, 2018):**
  - The first experimental evidence that such analytics can improve learning and narrow gaps across prior ability.
  - The evidence base is small. Dashboards alone are not proven; say so.
  - https://par.nsf.gov/servlets/purl/10113028
- **NYSED Education Law 2-d guidance:** https://www.nysed.gov/sites/default/files/programs/data-privacy-security/education-law-2-d-guidance.pdf
- **FERPA's school-official exception:** https://fpf.org/?p=13665

State plainly in the document:
- None of this shows this app works.
- The success measure is unassisted, held-out check-ins at 1 week and at 3–4 weeks, near transfer (same type, new numbers) and far transfer (word problems). For the spring 2027 trial it is the paper pre-check and post-check of `docs/trial-plan.md`.
- In-app accuracy, time on task, streaks and items completed are not evidence of learning.

## Each PR description

In plain words:
- what changed;
- the test results (`npm run check`, and any printed counts that moved);
- every test, snapshot or recorded size changed on purpose, and why;
- what the owner should check by hand (always: the changed screens at 1366x768 and on a phone, in Spanish, and by keyboard);
- "Decisions I made for you": every decision this step took, each also added as one line to `docs/decisions-made-for-you.md` in the same PR.

Then merge it yourself when GitHub's tests pass and it is clean, check the built page in a browser, update the live link, and start the next step (see "How this brief is being run").
