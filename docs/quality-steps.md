# Quality steps: from the verified audit to pull requests

> **Read this first.** This is the plan as it was written on December 22, 2026, before the owner's decisions. The brief being run is `docs/next-steps-prompt.md`, and it wins wherever the two disagree. Three things changed after this plan: the look was chosen (mockup C, "Trail", `docs/design-mockups/c/`), so the decision step "D1" below is done; the rebuild steps R1 to R9 now run BEFORE the fix steps Q1 to Q16; and the engineer no longer stops to ask the owner (each "Owner decides first" line below was decided with the safest option in the brief). Step Q5 is carried by the brief's Step C. It is kept for its "Closes", "Files" and "Must not break" lines.

Code: `main` at 8b48cda (PR #158 merged). Findings: `docs/quality-audit.md` (158 kept, 22 duplicates, none refuted). The owner's earlier brief (Steps A to G) is summarized in `docs/next-steps-prompt-changes.md`.

I planned from the two reviewers' reports. I did not re-run the findings or see the three mockups.

## How the steps are ordered

1. Fix steps Q1 to Q16 come first. They change behaviour, flow, words and bugs, not the look. Each is written so the visual rebuild restyles it and does not redo it.
2. Step D1 is a decision, not code: the owner picks one of the three mockups. It can be answered at any time; nothing before R1 waits for it.
3. Rebuild steps R1 to R9 follow the pick: tokens and type, controls, the practice sheet, the help column, the solved moments, the check-up and session, the skill tree, the other modes, the teacher app.

Inside each group the order is harm to a real student first, then dependency. One step is one branch and one pull request into main. After each PR, stop and wait for the owner.

## Rules for every step

- Run `npm run check` before the PR (about 30 minutes). Rebuild dist/. If the page grows, run `node test/size.js --record` and put the new sizes in docs/page-size.md and the README.
- Never re-record test/aria/ to make a failure go away. Where a step says the snapshots change on purpose, re-record with `ARIA_UPDATE=1 E2E_ONLY=aria node test/e2e.js`, read the changed files, and say so in the commit.
- New words go in src/strings.js in English and Spanish and must pass test/wording.js and test/readability.js (run `node scripts/readability.js --md` after a new string of 8 words or more).
- Numbers go only in src/steps-config.js, src/tree-config.js, src/look-config.js or src/pictures-config.js.
- Update CLAUDE.md and .github/copilot-instructions.md in the same PR when a rule or a file's job changes, and docs/privacy/privacy-review.md with one paragraph per new feature.
- What must hold in every step: the engine alone decides right and wrong; no hint, picture or message gives the answer; AI calls only through the AI object; nothing stored in the browser; student words short and kind; every control works by keyboard and shows status with more than colour.
- What the reviewers said to keep, in every step: the after-Check scroll that puts the flagged line and its note in one view at 1366x768; the amber band, wavy underline and "Line n: look again."; the ruled sheet with numbered lines; the hint ladder's order (picture, then hint 1 behind a press, the door button naming the next level); focus moving to each new hint and each new step heading; "Stop for now" / "Keep going"; no sideways scroll at 320 to 1366 px; 44 px targets; the forgiving answer and save-code reading; the kind error words; dark mode; the colour-token discipline and test/tokens.js.

---

# Part 1: fixes that do not depend on the look

## Q1. Dead ends in the first ten minutes
- Branch: `step-q1-dead-ends`
- What changes:
  - "Next problem" always goes somewhere. When the open topic has no open problem it opens the first problem of the next open skill on the path and says where it went. The picker opens on a topic that has open problems. The opening sample comes from an open skill (or stays, by the owner's choice below).
  - Check with unwritten grid points either writes them as the next line first (the engine still checks that line) or says "You put 2 points on the grid. Press Write this line to add them." and focuses that button. A given table is drawn as a table.
  - A check-up question opens with focus in the answer box.
  - "So far, so good" adds an empty next line, focuses it, and says "Line 1 checks out. Write your next step on line 2."
  - "My own problem": a typed story gets one fixed note that says to write the equation from the story; "find x: ..." gets "Start with Solve, Simplify or Factor."
  - The word-problem placeholder becomes "The story as math, with {v}".
  - "Practice this skill" on a skill with no solve yet opens a plain problem before a story.
- Closes: states-feedback-1, first-run-3, first-run-10, states-feedback-6, other-modes-3, other-modes-9, student-persona-12 (the plain-first part; its Learn picture is R6).
- Files: src/app.js (nextProblem 4313-4338, the picker, gdWrite 11639-11650, runCheck, renderQuick, ownNote 1133, firstPlaceholder 1228, practiceSkill 7240), src/strings.js, src/tree-config.js (progress.practiceOpenOnly), src/shell.html if the table needs markup.
- Tests: test/wording.js, test/readability.js, test/diagnostic.js, test/session.js; `E2E_ONLY=open-only`, `open-checkup`, `quick`, `own`, `asking`, `natural`; new browser checks: Next after the sample changes the problem; Check with unwritten points; typing on a check-up question lands in the box.
- Browser sections that change on purpose: `aria` (4-check-up question: focus and what is heard first; 1-type and check: the new line after "so far, so good"), `open-only`, `quick`.
- Owner decides first: (1) the first Practice problem comes from an open skill, or the sample stays and Next leaves its topic for the path; (2) Check writes unwritten grid points itself, or only points to the button.
- Must not break: the engine checks any line the grid writes before it goes on the sheet; the "open skills only" rule; the sample is never counted as help; a check-up question still shows no verdict.
- Overlap with the brief: none.

## Q2. In a session and after any solve, the way forward is on screen
- Branch: `step-q2-next-in-view`
- What changes:
  - After a finishing Check there is one filled Next, directly under the verdict, with focus on it and the verdict and Next scrolled into view. The outlined Next in the session header goes.
  - "Which skills did you use?" and "Explain one step" sit under Next behind one closed disclosure ("More for this problem"). A one-line solve does not offer them. This holds in a session and in free practice, at laptop and phone width.
  - While the work is finished and unedited, the sheet tools (Add a line, Math keys, What's next?, See an example) and the check row are hidden.
  - On the session's last question the verdict and "Finish today's session" sit in the same place.
  - The Finish-problem credit is said once.
  - Check my work and Finish stay inside a 1366x768 window on a session sheet (a one-line session header is enough for this; the full header restyle is R6).
- Closes: first-run-1, session-1, practice-laptop-4 (structure; its look is R5), student-persona-4 (the after-solve half; the rest is Q6).
- Files: src/app.js (ssFeedbackNext 10956, ssHeadRun 10837, feedbackIntoView 1858, celebrateSolve, nmOfferBox, renderExplain 4197, renderStrip), src/shell.html (order of #feedback, #btn-add, #ss-sure, #btn-check), src/style.css, src/strings.js.
- Tests: test/session.js, test/progress.js; `E2E_ONLY=session`, `used`, `usedcredit`, `own`, `look-celebrate`, `margin`, `both`; new browser check: after each solved session problem at 1366x768 and 390x844, Next is inside the window and has focus.
- Browser sections that change on purpose: `aria` (1, 6), `session`, `used`, `usedcredit`, `own` (the naming box is now behind a disclosure), `look-celebrate`.
- Owner decides first: may naming and explaining be folded behind one disclosure (explaining is part of the done rule; Q5 proposes asking it inside the session so folding does not block finishing).
- Must not break: in free practice Next problem already takes focus and is in view (keep it); the used-skills hold rules of step K (`usHold`, `usLeave`) and naming XP; the last question's hide list; the done rule itself.
- Overlap with the brief: Step C.3 (the explanation becomes a move pick). Decide C.3 with this step's disclosure: if the free-text box stops counting, folding it costs nothing.

## Q3. Slips are named, pictured and hinted as what the student did
- Branch: `step-q3-slip-names`
- What changes:
  - Engine: a detector for an equation side whose letter terms still add up but whose plain numbers do not, with the other side unchanged. It is named as a combining slip. A failing case goes in test/cases.js first (lin-5: "4x - 4 - 2x - 6 = 0" then "2x - 2 = 0"). When move-term-sign fires and no term changed sides, the page shows no slip name and no balance.
  - The frame "The slip: {what}." becomes a pointer ("Look at: {what}."), and every mt- phrase is re-read in both languages so none names the right action as the slip.
  - Pictures: draw the group that holds the located span, or no picture; no balance in the coach box when any term is negative.
  - Hints: "See an example" on a flagged line never opens on the harder example; the hint-4 template no longer joins a move's name and description; number-only lines get a hint built from the written line; integer examples are picked by shape.
- Closes: help-1, help-2, help-3, student-persona-6.
- Files: src/engine.js (mistakeRules), src/problems.js (catalog entry with errorType, tagToMistake), data/skills.json (commonMistakes), docs/regents-practice.md (the new mistake's row), src/strings.js (look-named, mt- keys, guided), src/app.js (vzAttach, exampleFor), src/pictures-config.js (visuals.byMistake), src/visuals.js, src/examples.js, data/examples.json.
- Tests: test/cases.js and `node test/run.js` (it writes test/REPORT.md; commit it), test/locate.js, test/visuals.js, test/explore.js, test/examples.js, test/hint-words.js, test/slip-families.js, test/regents.js and test/regents-items.js (the catalog changed: run `node scripts/regents-gen.js`), test/find.js, `node scripts/skill-map-review.js`, `node scripts/tree-audit.js`, test/wording.js; `E2E_ONLY=fixes-slips`, `fixes-hints`, `fixes-look`, `fixes-verdicts`, `margin`, `find`.
- Browser sections that change on purpose: `aria` (1, 2: the verdict words), `fixes-slips`, `fixes-look`, `fixes-verdicts`; test/coach-eval.js keywords if the mistake list grows.
- Owner decides first: the new slip's name and built-in hint in English and Spanish; whether a sign slip with negative terms gets no picture or a new "two marked lines" drawing.
- Must not break: check()'s status and reason for every existing case; equations keep their old tags where the old tag was right; every picture and hint passes the leak guard; a card never shows the corrected line.
- Overlap with the brief: audit item 9 (a corrected line gets through the AI hint). src/brief.js tellsFix already detects it and aiHint does not call it; add that call here if the owner wants it in the same PR.

## Q4. The save code is offered, coming back works, and leaving asks first
- Branch: `step-q4-save-and-return`
- What changes:
  - The session's closing screen shows the code with Copy without a press (or Save is the filled button until the code was shown, and "Done for today" shows it once).
  - The leave warning also covers XP or a solve since the code was last shown, a check-up in progress, a session in progress and typed lines. Each check-up card gets a history entry so Back shows the previous card.
  - After a code loads: a welcome-back block (skills, XP, streak; "Start today's session", "See my tree") above the map with focus on it; Today's session first and the check-up reduced to one quiet line; the Quick review offer above the map; a new student sees a quiet save line until something is earned.
  - The review's counter never changes its total (the redo is counted apart).
  - "Card for your teacher" scrolls into view when it opens, with the card code first.
  - Focus: after a mistyped code it stays in the box with the text selected; after joining a class it is not on "Leave class". The "Your code" panel's sentence matches what is on screen.
- Closes: session-4, robustness-4, states-feedback-7, states-feedback-12, teacher-persona-7, skill-tree-12, session-10, teacher-persona-8, student-persona-3 (how the code is offered; what it holds is Q5).
- Files: src/app.js (ssDrawClosing 11040, ssSaveShow 11057, the beforeunload handler 15769, saveUnseen 8224, qcOpenInit, loadCode, renderSave, reviewOnCode 10217, rvDrawOffer, hoCard, class bar 670-705), src/review.js (the count), src/strings.js, src/style.css.
- Tests: test/savecode.js, test/review.js, test/session.js; `E2E_ONLY=session`, `review`, `save-line`, `keep`, `handoff`, `open-checkup`, `classes`; new browser checks: Back inside the check-up; the leave dialog with typed lines; the code visible on the closing screen.
- Browser sections that change on purpose: `aria` (6, 8), `session`, `review`, `save-line`, `open-checkup`.
- Owner decides first: reverse the December choice of an outlined Save (comment near src/app.js:11040); allow Back to stay in the page and the leave warning to show for typed work (src/app.js:7989 says leaving was on purpose); hide the code from a new student until the first solve; keep or remove the stand-alone Quick review card on the tree tab.
- Must not break: nothing is stored; the code format (version 1) is unchanged in this step; the hand-off card stays five items or fewer at 320 px (`E2E_ONLY=handoff`); hash links and Back on the tree tab.
- Overlap with the brief: Step C.4 (save code version 2) is Q5, not this step.

## Q5. A clean session can finish its skill, and the code carries the day's work
- Branch: `step-q5-session-finishes-skill`
- What changes (after the owner's choice):
  - Option 1: inside a session the explanation is asked once, "One more on your own" counts as the later solve, and two short problems of other open skills come before it, so one clean session finishes its skill under the existing rule's spirit.
  - Option 2: save code version 2 carries the target skill's in-progress counts, and the page says "this skill is not finished yet" where it now says "progress".
  - Either way the closing screen and the session card stop promising what the code does not hold, and after a finished session the tree shows the skill's real state.
- Closes: teacher-persona-1, student-persona-2, student-persona-3 (what the code holds).
- Files: src/session.js (plan, interleave), src/steps-config.js (session), src/tree-config.js (progress.done, spaced), src/progress.js (meetsRule 152, snapshot, restore), src/savecode.js (version 2 keeps version 1's skill list), src/app.js (ssGather, the closing screen), src/strings.js, docs/privacy/privacy-review.md (what a code holds).
- Tests: test/progress.js (the 141-skill walk and the done rule), test/session.js, test/savecode.js (version 1 codes still load; every typo caught), test/game.js; `E2E_ONLY=session`, `usedcredit`, `review`, `save-line`.
- Browser sections that change on purpose: `session` (the same solves inside and outside a session give the same save code: this check changes if Option 1 is taken), `usedcredit`, `aria` (6).
- Owner decides first: Option 1, Option 2 or both; whether a link may carry the code after "#" (a privacy choice); and the questions of brief Step C.
- Must not break: a done skill never goes back; version 1 codes load; the 141-skill walk in test/progress.js finishes every skill; help still counts for none.
- Overlap with the brief: this is Step C. Merge them into one decision and, if the owner agrees, one or two PRs: C.1 (answer-only counts as help; trial step 3 kept it counting on December 20-21, so this reverses a days-old decision), C.2 (guessable skills count misses), C.3 (the explanation), C.4 (a later day, code version 2). C.4's "done today, check again another day" and this step's "a session can finish its skill" pull in opposite directions; the owner must rule on both together.

## Q6. The session's steps say true things and ask less
- Branch: `step-q6-session-steps`
- What changes:
  - Problem 1 of a first session: prefer a plain problem for the Finish step; when line 1 is prefilled skip both asking screens; Skip skips both; the Feedback pane is empty and silent until the sheet is on screen; a browser check that any control a step note names is visible.
  - The last question: the skip is renamed and moved so it is not read as a fourth "how sure" pick; a skip with lines typed runs the first check; the first Check counts with "how sure" blank; after a miss Check stays filled until the work checks out, then the line updates and Finish is filled.
  - After "Done for today": the card says the session is done and when to come back, with a quiet "Do one more session"; the sheet is cleared; "The steps are listed below." is removed in both languages.
  - The Learn step names the skill; "Get lost?" is hidden on a one-line example.
  - The class pace line ("Your class is on ...") shows on the check-up done screen and the Learn step.
- Closes: session-2, session-3, session-11, session-6, student-persona-4 (the before-the-problem half and "how sure"), first-run-7 (the name; its picture is R6), teacher-persona-9.
- Files: src/session.js (finishLine 209, the Finish pick 355-368, exit-skip), src/steps-config.js (session.exit, asking), src/app.js (ssHeadRun, ssRenderSure 10923, ssExitSkip 10534, ssClose, ssHeadEntry 10808, ssDrawLearn, askDraw 7474, paceLine), src/strings.js (ss- keys).
- Tests: test/session.js, test/asking.js, test/learn.js, test/wording.js; `E2E_ONLY=session`, `asking`, `learn`, `pacing`, `handoff`.
- Browser sections that change on purpose: `session` (Check with no "how sure" pick; the skip; the closing card), `asking`, `aria` (6).
- Owner decides first: may the Finish problem be a plain one-step-shorter problem, or the asking steps be skipped on it; should a skip with lines typed run the first check (it changes the teacher card's line); how far the asking steps and the "how sure" pick may be cut inside a session.
- Must not break: the last question's result is decided on its first Check and kept; the hide list until that Check; a Finish line is never the answer; the private tutor-only line never reaches the card.
- Overlap with the brief: none.

## Q7. Help opens where the student can see it, and survives an edit
- Branch: `step-q7-help-in-view`
- What changes:
  - A help panel taller than the room left scrolls its top to about 16 px under the window top, focus on its header; the picture card folds to one line while an example or "What's next?" is open.
  - After every hint lands the after-Check fit rule runs again; when the lines cannot fit, hints 3 and 4 start with a quote of the two lines they talk about.
  - After Check the flagged row is never cut; an is-after row gets its own words, not a second "look again".
  - The first edit after a check withdraws only the verdict and the line mark. Hints and the picture already shown stay, read-only, under "Help from your last check" until the next Check.
  - Keyboard: Ctrl+Enter / Cmd+Enter runs Check and the note says so; after a flagged check focus goes to the feedback heading's "Line n" button; the row Delete buttons leave the Tab order; the check row is sticky while the sheet is taller than the window.
  - The AI example is drawn through exampleCard; the built-in example's picture is for the step whose move matches the slip, or none.
  - Each coach request has a page-side time limit that falls into the existing "timeout" fallback. The blocked-library message adds "tell your teacher".
- Closes: practice-laptop-2, help-4, practice-phone-4, accessibility-2, accessibility-5, practice-laptop-8, help-9, robustness-7, states-feedback-11.
- Files: src/app.js (examplePress, renderNextPanel, pmLand 3400, feedbackIntoView 1858-1873, markStale 1446, onLineKey 1478, exampleCard 2624, serverJson 515, noMath 13662), src/style.css (.check-row, .row.is-after), src/steps-config.js (the time limits), src/strings.js.
- Tests: test/steps.js, test/examples.js, test/lost.js, test/server.js; `E2E_ONLY=margin`, `lost`, `fixes-hints`, `fixes-a11y`, `fixes-errors`, `speak`, `gloss`; new browser checks at 1366x768 and 390x844: the example's header and the flagged row are in the window after each press; one Backspace keeps hint 1.
- Browser sections that change on purpose: `aria` (1, 2: the stale state and the focus after a flag), `margin`, picture-card checks that expect the coach box to empty on an edit.
- Owner decides first: keeping hints after an edit (the stale rule is deliberate).
- Must not break: the after-Check view at 1366x768 (line 9 at y 141-189, note at 210-485, Check at 362-406); once work is edited every mark still reads "Not checked yet" on screen and for screen readers; the leak guard on every AI example; Stop still works at once.
- Overlap with the brief: none.

## Q8. Typing and checking on a phone
- Branch: `step-q8-phone-sheet`
- What changes:
  - While a line has focus on a touch device a one-row key strip (x, x², (, ), −, +, =, /) sits above the keyboard with Check at its end; the inputs get enterkeyhint; "=" and "+" join the first key set.
  - At 640 px and narrower the check row is pinned to the bottom of #work (position: sticky, so DOM and Tab order stay), with Check as the filled button.
  - On touch the delete button shows only on the focused row, and a delete offers "Line n removed. Put it back" for a few seconds (memory only).
  - A line that overflows steps its font down or wraps and always shows a fade where text is hidden; the number gutter is narrower at phone width.
  - The header keeps one layout from the start at 480 px and narrower, so "Your code" and "Join a class" appearing later move nothing.
- Closes: practice-phone-5, practice-phone-3, help-8, practice-phone-10, practice-phone-2, practice-phone-12, robustness-9.
- Files: src/app.js (renderSheet 1258, renderKeys about 1650, removeLine 1511, renderClassBar), src/steps-config.js (keyboard, line 43), src/shell.html (masthead, .check-row), src/style.css (.row 327, .row-del 3009, the masthead rules).
- Tests: test/core.js (the calm budget counts controls), test/speak.js (every math key is read); `E2E_ONLY=small`, `look-sizes`, `natural`, `messy`, `classes`; new browser checks at 320 and 390 px, normal and Extra large: no bank solution line is hidden without a fade; Check is inside the window with hint 1 open; the header height is the same before and after the first Check.
- Browser sections that change on purpose: `small`, `look-sizes`, `aria` (the keys group named aria-keys gains keys).
- Owner decides first: a sticky Check bar on phones (the design direction places Check under the note at every width); whether to go further and replace the phone keyboard with the app's own pad (a bigger build; not in this step).
- Must not break: tapping a math key keeps focus in the line; 20 px inputs with autocapitalize and spellcheck off; no sideways scroll at 320 px; pinch zoom allowed.
- Overlap with the brief: none.

## Q9. The check-up asks less and places better
- Branch: `step-q9-check-up-flow`
- What changes:
  - "New to me" steps down with no "Want to try one anyway?"; the check-up can end when the lowest card is new.
  - A typed answer gets a short neutral "Got it. Next one."; a change of topic says why; integer questions get an integer placeholder; qc-why-under loses the long skill title.
  - "Plot ..." items that want a typed point are reworded; inequality questions show "<" and "≤" in the first keys; the progress marks match the real length.
  - An unreadable answer gets the amber field-error style with aria-invalid.
  - A student who answers everything right starts one step above the highest skill answered right in the chain they got furthest in, with the reason.
  - From the brief's Step D.4: quick.result() reports every skill asked and missed that is not the starting point (gate and probe questions included); the done screen lists at most 2 of them under Ground work, the tree marks them, and the teacher card's check-up row names them.
- Closes: first-run-5, student-persona-5, first-run-6, first-run-11, states-feedback-8.
- Files: src/diagnostic.js (quick.act, 537, result), src/tree-config.js (diagnostic.quick 153-190), scripts/content-templates*.js for the Plot items (then `node scripts/content-gen.js`; never edit data/diagnostic-items.json by hand), src/app.js (renderQuick 7789-7895, qcKeys, qcDots), src/session.js (target), src/game.js (path), src/progress.js (handoff().checkup), src/strings.js (qc- keys).
- Tests: test/diagnostic.js and test/quick-sim.js (the accuracy bars; add the two personas of the brief's audit item 7), `node scripts/quick-checkup-sim.js`, test/content.js, test/session.js, test/unlock.js; `E2E_ONLY=quick`, `open-checkup`, `handoff`.
- Browser sections that change on purpose: `quick`, `open-checkup`, `aria` (4), and the numbers printed by test/diagnostic.js if gate questions are dropped.
- Owner decides first: may the check-up end after the lowest card is "new"; accept a lower accuracy figure if gate questions after a skip go; should a strong result override the Ground-work-first path.
- Must not break: never a question a guess can answer; no verdict shown; at most 6 questions and 10 cards; a skill the check-up does not reach is never marked done. Check the "Simplify −5²" gate case before touching gate selection (the verifier did not reproduce it).
- Overlap with the brief: Step D.4 is merged here.

## Q10. Loading, speed and sound
- Branch: `step-q10-load`
- What changes:
  - Each check-up item's and bank problem's kind is stored at build time, so the opening plan does not run the engine over 1,134 items; "Loading…" stays until the first screen is drawn; a test holds the longest task after start.
  - The loading frame shows only the title and one centred line in the page's colours; tabs, sheet and footer folds stay hidden until boot decides the first screen.
  - The font stylesheet no longer blocks rendering; a watchdog in src/boot.js (about 15 s) shows the existing "The math checker didn't load" message.
  - docs/page-size.md gets fresh numbers from scripts/load-time.js.
  - Sound starts off (or a one-press mute sits beside Display), and a class link can carry "sound off".
  - The coach rate limit is keyed by address and class code and sized for a class; COACH_RATE_LIMIT and the 5-codes-an-hour limit are documented.
- Closes: robustness-3, states-feedback-4, robustness-8, robustness-6 (the doc; splitting the file is left to the owner), states-feedback-9, teacher-persona-11.
- Files: build.js, scripts/page-data.js, scripts/content-gen.js (the kind field), src/diagnostic.js (kindOf 52-56, quickPlan 266-272), src/boot.js, src/shell.html (lines 5-7, the boot-wait controls), src/look-config.js (sound.on), src/links.js, server/index.js (78, 210, 435), docs/page-size.md, docs/hosting.md, docs/tryout-guide.md, README.md.
- Tests: test/build.js, test/size.js (`--record` on purpose), test/diagnostic.js, test/content.js, test/server.js, test/look-pieces.js, test/links.js, test/selfhost.js; `E2E_ONLY=size`, `open-checkup`, `look-celebrate`, `school`, `selfhost`, `links`; `node scripts/load-time.js` on a quiet machine.
- Browser sections that change on purpose: `look-celebrate` (sound off at start), `size`.
- Owner decides first: sound on or off at start; may Display choices be remembered on the device (this changes rule 4; default answer: no, and this step does not do it); the per-class coach budget (a cost ceiling); how students get the page (class server only, or also a file or Artifact); whether the class server may send rarely used data as separate cached files (the single-file rule).
- Must not break: the page stays one self-contained file plus math.js; the two plain boot messages for old browsers; math.js pinned at 15.2.0 in three places; no student text logged by the server; class-event limits unchanged.
- Overlap with the brief: audit item 9's rate-limit note (30 per address per 5 minutes) is closed here.

## Q11. Accessibility repairs and a search that finds things
- Branch: `step-q11-access`
- What changes:
  - Under 600 px tall and 1000 px wide the skill drawer is a full-screen sheet with only its Close row sticky; browser checks at 342x192 and 683x384.
  - The tree's student view is a div or labelled section, not a second main.
  - Forced colors: the unselected tab's bottom border is Canvas and the selected tab is weight 700.
  - The "Line n" link and the worked example's lines get a 44 px hit area.
  - "Find a skill" matches per word with simple stemming, searches descriptions and region names, has a short synonym list in both languages, and shows the nearest skills when nothing matches.
- Closes: accessibility-3, accessibility-7, accessibility-6, accessibility-8, skill-tree-11, help-10 (the 44 px half; its look is R4).
- Files: src/tree-explorer.js (842, search 506-519), src/tree-explorer.css (110-120), src/tree-explorer-config.js (synonyms), src/style.css (185, 479, 2249-2253, 2568), src/strings.js.
- Tests: test/tree-explorer.js; `E2E_ONLY=explorer`, `fixes-a11y`, `small`, `lost`.
- Browser sections that change on purpose: `aria` (3-world-map and 3-region: the nested main goes), `explorer`.
- Owner decides first: nothing.
- Must not break: dist/tree-explorer.html keeps its main; hash links and Back; the drawer's focus return on Escape; no sideways scroll at 342 px.
- Overlap with the brief: none.

## Q12. Regents practice and the picker
- Branch: `step-q12-regents-picker`
- What changes:
  - On a shown-work question "Next question" is outlined until the question has full credit, and on narrow screens the sheet's action row comes before the credit box.
  - The formula sheet starts closed at every width (open only in "Like the real day") and is drawn full width under the work panel, outside #feedback.
  - A multiple-choice pick does not move the page; feedback and "Next question" end inside the window at 1366x768.
  - Starting any round or mode closes the picker and the mode fold and scrolls the panel to the top, leaving one quiet "Pick something else" line.
  - Once offered (8 done skills) "Regents practice" is also listed under "Other ways to practice", opening the same entry box. The missing space in "Part I · Multiple choice" is fixed.
- Closes: other-modes-1, other-modes-2, other-modes-4, other-modes-5, other-modes-12.
- Files: src/app.js (rgAfterRender 12747-12785, rgSheetBox 12839, rgRender 12854-12882, rgPick, checkLook 13684, the pick-fold rules 940-952, the mode list at 863), src/tree-config.js (regents.sheetClosedBelowPx 337), src/strings.js.
- Tests: test/regents.js (the config), test/regents-items.js; `E2E_ONLY=regents`, `regents-day`, `regents-link`, `both`, `find`, `own`.
- Browser sections that change on purpose: `regents` (the sheet's start state, the button fill), `aria` (5, 7).
- Owner decides first: the sheet closed by default on laptops; a second way into Regents practice (CLAUDE.md says the button under the "Regents ready" bar is the one way in).
- Must not break: no key, mistake id or item id in the DOM before a pick; never show an item's `text` when it has a story; "On the Regents, only your first choice counts"; a set beside a session (`E2E_ONLY=both`).
- Overlap with the brief: none. (Brief Step A.1's rounding change touches src/regents.js credit(); do Step A in its own PR, not here.)

## Q13. Find the mistake, Which move, My own problem
- Branch: `step-q13-find-which-own`
- What changes:
  - Find the mistake is offered for the link's skill on ?skill= and with the teacher view on; a ?find=<skill> link exists; the empty message names skills that do have rounds. Until then both guides carry the unlock step.
  - Projector view enlarges the problem, lines, step sentence and choices to at least 2rem, hides the folds, the save box and the card button, and uses the full width; the test measures a line's font size.
  - Find: the message after a tap sits right under the step heading; the last screen drops its repeated sentence; the own-words step has a quiet Skip.
  - Which move: a filled "Next equation" under the feedback; the reason question only after a non-recommended pick; one instruction and one Next in mixed practice.
  - My own problem: the sheet is hidden until a problem is in use; "Use this problem" is the filled button; the can't-read message sits right under the problem row; the steps box waits behind "I already have my steps".
- Closes: teacher-persona-2, teacher-persona-3, other-modes-8, other-modes-11, other-modes-6, other-modes-7.
- Files: src/app.js (fmOffered 9381, renderFindRound 9681-9760, renderWhich 9189-9312, renderOwnBox 11881-11931), src/find.js (offered), src/which.js (358), src/steps-config.js (find.sayMinWords 154, which), src/links.js, src/teacher.js (the link maker), src/style.css (.is-projector 1420), docs/tryout-guide.md, docs/trial-teacher-guide.md, src/strings.js.
- Tests: test/find.js, test/which.js, test/links.js; `E2E_ONLY=find`, `own`, `links`, `links-plus`, `small` (section B, the projector), `teacher-app`.
- Browser sections that change on purpose: `find`, `own`, `aria` (5), `small`.
- Owner decides first: may a teacher link open a locked skill's rounds for students; Skip on the own-words step; may mixed practice open before all ten equations are sorted.
- Must not break: nothing on screen holds the corrected line before the fix; a round never counts toward done unless progress.findCountsAsSolve; a typed problem the engine reads still starts only on "Yes, use this problem"; never share an address with teacher=1 in it.
- Overlap with the brief: Step D.1 named Find the mistake and Which move as things to hide; the reconcile found they are already two folds down, so nothing to merge.

## Q14. Words: one name per thing, in English and Spanish
- Branch: `step-q14-words`
- What changes:
  - One name for the teacher's card everywhere (page, guides, README, Teacher app); the save-code strings say where the code is really typed; the Teacher app's "They start on problem 1" is corrected.
  - On a Spanish page the teacher card starts with the existing line that says the card is in English for the teacher.
  - Spanish: one term for teacher, one for the save code, "habilidad" in the seven "destreza" keys, one name for the unlock check and for "ready for a refresh", door-move says "movimiento", the lede is reworded, one quote style, "presiona", one name for built-in hints, "dividir entre", the missing spaces.
  - English: "Find where I start" becomes "Take the quick check-up" with a clearer note; "Check work I already did" becomes "Paste work from paper"; "press Check" names the button in full; the unlock check is not called "quick check".
  - "Ground work (grades 6–8)" loses the grade band for students; "Working on it." is followed only by "Every try helps."
- Closes: teacher-persona-4, spanish-wording-2, spanish-wording-1, spanish-wording-3, spanish-wording-4, spanish-wording-6 (the one key), spanish-wording-7, spanish-wording-8, spanish-wording-9, spanish-wording-12, skill-tree-10.
- Files: src/strings.js, src/app.js (hoCard 8926, hpLangNote), src/teacher.js (1016 and the "Show your teacher" strings), docs/tryout-guide.md, docs/for-teachers.md, docs/trial-teacher-guide.md, README.md, src/tree-explorer-config.js or src/strings.js:519 (branch names).
- Tests: test/wording.js, test/readability.js (`node scripts/readability.js --md`), test/strings-selftest.js, test/hint-words.js, test/trust.js; `E2E_ONLY=fixes-words`, `handoff`, `teacher-app`, `quick`, `check-work`.
- Browser sections that change on purpose: `aria` (any snapshot that holds a renamed button: 3, 4, 8) and test/aria's checklist check (docs/screen-reader-checklist.md quotes button words in bold).
- Owner decides first: "Show your teacher" or "Card for your teacher"; the Spanish term for teacher; "código de progreso"; hide the grade band. A Spanish-speaking teacher should read the Spanish changes.
- Must not break: every English key keeps a Spanish value; the teacher view stays English; no "wrong", "incorrect", "test" or "score" in the new keys.
- Overlap with the brief: none.

## Q15. Teacher tools: the card, the prints, the sign-in
- Branch: `step-q15-teacher-fixes`
- What changes:
  - The closed hand-off card and the card code carry "Started, not finished: n" with its mistake, first when not zero; Details rows are short labelled lines.
  - "Exit ticket with the answer key" (and the Find and fresh-problem sheets) prints the key for the sheet just printed; "New problems" is its own button.
  - The exit ticket has "Name ____  Date ____" on each copy.
  - The dashboard prints its bars; a heading stays with its table.
  - At 390 px each row of the Problems table stacks as lines.
  - The sign-in fields can be saved by a password manager (if the owner agrees).
  - Small repairs: a marker on "Show answers", the Teacher app link in the page's ink, 44 px summaries.
- Closes: teacher-app-1, teacher-app-5, teacher-app-11, teacher-app-9, teacher-app-4, teacher-app-6, teacher-app-12.
- Files: src/progress.js (handoff().short), src/tree-config.js (handoff.short, 433), src/cardcode.js (a new field at the end of the format; a new move code at the end of MOVES), src/app.js (hoCard 8816-8926, prnExit, prnExitPick, prnPick, prnFind 14719-14950), src/printpack.js, src/teacher.js (1038-1049), src/teacher.css (57, 62, 121-158, 145), src/style.css, src/strings.js, docs/privacy/privacy-review.md.
- Tests: test/progress.js, test/cardcode.js, test/printpack.js, test/server.js; `E2E_ONLY=handoff`, `cardcode`, `print`, `print-more`, `teacher-app`, `classes`, `measure`.
- Browser sections that change on purpose: `handoff` (the five-item cap at 320 px must still hold with the new line), `cardcode`, `aria` (8-teacher card), `print`.
- Owner decides first: a new field on the closed card and in the card code (plus the privacy-review line); letting the browser save the teacher key on a shared machine; whether the name line needs a privacy note.
- Must not break: old card codes still read; the card holds ids, labels and counts only; class messages keep their six fields (code, problem, outcome, was, mistakes, path); the class code and key stay out of printed titles and addresses.
- Overlap with the brief: Step G reuses src/cardcode.js words and src/printpack.js. Do this step first so G builds on the fixed card. Note that the brief still says "five fields"; it is six since trial step 6.

## Q16. Short student names for the 141 skills
- Branch: `step-q16-short-skill-names`
- What changes: each skill gets a short student name in English and Spanish (a new field in data/skills.json and data/skills-es.json). Tree cards, Today's session, Today's quest and "Next on your path" use it; the drawer keeps the long name and the standards wording.
- Closes: skill-tree-7, spanish-wording-11.
- Files: data/skills.json, data/skills-es.json, scripts/check-skills.js, scripts/skill-map-review.js, scripts/tree-explorer-data.js, src/app.js (skillName), src/tree-explorer.js, docs/skill-map-review.md.
- Tests: `node scripts/check-skills.js`, `node scripts/skill-map-review.js`, `node scripts/tree-audit.js`, test/strings-selftest.js, test/skills-selftest.js, test/tree-explorer.js, test/wording.js, test/size.js; `E2E_ONLY=explorer`, `session`, `quick`.
- Browser sections that change on purpose: `aria` (3, 4, 6, 8 name skills), `explorer`.
- Owner decides first: who writes and reviews 141 names in two languages (a teacher, and a Spanish-speaking teacher). This step can run at any time once the names exist; R7 looks better with it done.
- Must not break: skill ids; the save code's frozen skill list; the teacher view keeps the full names.
- Overlap with the brief: none.

---

# Part 2: the owner picks a look

## D1. Decision step: pick one of three mockups
- Branch: none for the pick. Then `step-d1-design-direction`, a docs-only PR that rewrites docs/design-direction.md and the hand-written part of docs/design-system.md to the chosen look, so R1 to R9 have one written reference.
- The owner looks at `docs/design-mockups/a`, `b` and `c` and picks one. With the pick the owner also answers, once, the look questions the findings raise:
  1. How far to move from beige paper, and the default pen colour (visual-system-1, visual-system-7).
  2. The type scale, and the serif: coach's voice only, or one sans throughout (visual-system-4, visual-system-6, practice-laptop-6).
  3. Drop the slashed zero outside codes (first-run-12).
  4. Bring small pictures back, or keep "no illustrations" (benchmark-12).
  5. Which button is filled on the opening Practice view: Start today's session or Check my work, and whether that view leads with Today's session alone (visual-system-3, practice-laptop-3, benchmark-3).
  6. Long help leaves the margin note for a full-width panel (practice-laptop-1); on a phone the coach box moves under the flagged line (practice-phone-1).
  7. The left rail: dropped, or given a permanent job (practice-laptop-5, first-run-8).
  8. The world map as tier rows of real cards, with the roads gone (skill-tree-2); the tree tab's box order (skill-tree-1); game numbers shown up front (skill-tree-5, benchmark-10).
  9. One help ladder in place of three doors, and which help counts as help (help-6, student-persona-8).
  10. Counts on the closing screen (session-5); three equal check-up answers (benchmark-9).
- Must not break, whatever the pick: the things the reviewers said to keep (listed at the top), above all the ruled sheet, the amber "look again" with its wavy underline, Atkinson Hyperlegible Next for lines and math at 20 px, dark mode as a designed theme, and tested colour tokens.
- Overlap with the brief: Step B (the optional winter looks). The reconcile found Step B conflicts with Marked Work in six places (a green pen 1 degree of hue from the teacher's green, gold 9 degrees from the "look again" amber, decoration banned, no gutter to snow in at 1366 px, --desk used by inner boxes, tests that pin today's shape). Decide Step B after D1 and build it after R1, on the new tokens. Do not build it on today's tokens.

---

# Part 3: the visual rebuild (after D1)

Each R step restyles screens whose behaviour Part 1 already fixed. Each one re-records the `aria` snapshots only where the heard words change, re-records the size, and updates docs/design-system.md with `node scripts/design-tokens.js --md`.

## R1. Tokens and type
- Branch: `step-r1-tokens-type`
- What changes: the colour tokens of the chosen look (desk and sheet at least 1.25:1 apart, a visible sheet edge, one tinted teacher-side surface, stronger dividers, a pen that reads as a colour, --ink for reading text and --ink-2 for true secondary text); five type sizes by role with reading text at 18 px and every font-size on a token; the serif's one job (or none); math inside sentences in the math face; slashed zero only in code boxes; the number tile moved off the "look again" amber; three vertical gaps on tokens; the decision on pictures written into src/look-art.js and the doc.
- Closes: visual-system-1, visual-system-4, visual-system-7, visual-system-6, visual-system-8, first-run-12, practice-laptop-6, benchmark-12 (the decision; pictures are placed in R5 and R6), visual-system-10 (the tokens half).
- Files: src/style.css (token blocks 9-121, the .page--app rules from 2222), src/pictures.css, src/tree-explorer.css (onto the shared tokens), src/teacher.css, src/look-config.js (display accents), src/look-art.js, scripts/design-tokens.js, docs/design-system.md, docs/design-direction.md.
- Tests: test/tokens.js (add: every font-size on a token; pens differ from ink in lightness; tiles away from --mark; all ten pen x theme combinations still pass 4.5:1 and 3:1), test/look-pieces.js, test/pictures.js, test/visuals.js, test/size.js; `E2E_ONLY=look-display`, `look-sizes`, `explorer`, `teacher-app`, plus the full browser run (contrast and forced-colors checks sit in many sections).
- Browser sections that change on purpose: `look-display` (accent names if "Brown" goes), `look-sizes`, any check that pins a font size or colour.
- Owner decides first: D1 items 1 to 4.
- Must not break: no colour literal outside a token; the two dark blocks identical; forced colors; reduced motion; Extra large text; the teacher, pictures-dev and tree-explorer pages share src/style.css and must still pass.
- Overlap with the brief: Step B builds on this step's tokens.

## R2. Controls: buttons, headings, icons, states
- Branch: `step-r2-controls`
- What changes: five written button classes (primary, secondary, quiet link, choice, disclosure) used everywhere; quiet actions that look pressable at rest; one selected style and one "tried" style; visible hover, pressed and tap states; three heading styles mapped onto h2 to h4; icons by role, the speaker with a fixed place and a visible word, a non-search mark for "look again". Check my work gets one fixed filled look; the script that restyles it (checkLook, setFilled) goes; after a solve Next takes Check's place in the same position.
- Closes: visual-system-2, visual-system-3, visual-system-5, visual-system-11, visual-system-12, states-feedback-5.
- Files: src/style.css (.btn 547-562, the .page--app overrides 2243-2274, 2396-2401, heading rules), src/app.js (checkLook 13684-13697, setFilled, LOOK_START, icon() calls), src/look-icons.js, src/shell.html, src/tree-explorer.css, src/teacher.css.
- Tests: test/look-pieces.js (the icon set), test/tokens.js, test/core.js; a new browser check that counts distinct button looks and fails when a control equals plain bold body text; the heading-level check in `E2E_ONLY=aria`; `E2E_ONLY=look-display`, `session`, `regents`, `find`.
- Browser sections that change on purpose: every check that asserts btn--primary or btn--ghost on #btn-check (search test/e2e.js for both; `feel-*`, `dec-*`, `session`, `regents`, `margin` hold some).
- Owner decides first: D1 item 5.
- Must not break: one filled button per screen; headings never skip a level; every control keeps a name in words; 44 px targets; the 3 px focus ring.
- Overlap with the brief: Step D.1 (a calmer first screen). The reconcile measured 25 controls in the first Practice window against a calm budget of 11. Merge D.1's count into this step and R3: report the test/core.js counts before and after at 390x844 and 1366x768.

## R3. The practice sheet
- Branch: `step-r3-practice-sheet`
- What changes: the opening Practice view leads with a Today card (skill, the plan's steps, one Start) and shrinks to a one-row strip once a problem is open; the left rail goes or gets a job; the margin holds only the verdict, the picture and the newest hint, and long help opens as a full-width panel under the check row; the card ends where its content ends; on a phone the coach box sits directly under the flagged line with 1rem side padding; read-aloud buttons sit on the line they read; the verb is a small label above the math and the math breaks only at "=" or a top-level sign; "More" leaves the heading row on a phone; one left edge; the ruling covers the whole work area; the active row is tinted with its number in the pen colour; the note has a surface that ties it to its line.
- Closes: practice-laptop-1, practice-laptop-3, practice-laptop-5, practice-laptop-9, practice-laptop-10, practice-phone-1, practice-phone-6, practice-phone-7, practice-phone-8, spanish-wording-10, help-12, benchmark-11, benchmark-3, visual-system-10 (the layout half).
- Files: src/shell.html, src/style.css (#view-practice 2295-2308, #work 2327, #feedback 2405, .sheet-head 285-296, #ss-box 2607), src/app.js (marginPlace, ssWay, ssRender, ssOptRender, raSlot, renderFeedback, the pick fold), src/session.js (plan, for the card's steps), src/strings.js.
- Tests: test/core.js and test/calm-budget.json (add full-page rows with core off at 390x844 and 1366x768), test/session.js; `E2E_ONLY=margin`, `session`, `open-only`, `speak`, `gloss`, `small`, `look-sizes`, `natural`.
- Browser sections that change on purpose: `margin` (it asserts today's margin-note layout), `session` (the one start button on each tab), `aria` (1, 2, 6), `speak` (where the buttons sit).
- Owner decides first: D1 items 5, 6 and 7; whether the Today card may show XP, streak and the rocket; on a phone, fold the lines after the flagged one or put the coach box inside the list.
- Must not break: Q7's in-view rules and Q8's sticky Check (restyle them, do not rebuild them); the after-Check view at 1366x768; the note level with the flagged line for short notes; the session stays the one primary way in for a new student; the check-up stays optional.
- Overlap with the brief: Step D.1, as in R2.

## R4. The help column: one ladder
- Branch: `step-r4-help-ladder`
- What changes: one ladder per moment. The newest hint is never folded; rungs have one name everywhere; "See an example" lands on the ladder's example rung; "What's next?" is hidden or quiet while a line is flagged. A visible "Hint n of 5" with larger marks; each level says its kind in words; hint 4's move name on its own bold line. The box says once which help counts. Example lines look pressable at rest and the lost panel has one Close. Pictures and their labels are sized in rem, so Extra large text grows them, and use the full width at 320 px.
- Closes: help-6, help-7, help-10 (the look), student-persona-8, practice-phone-9, benchmark-7 (the ladder).
- Files: src/app.js (pmUpdateCoach, renderNextPanel, examplePress, the help-earlier fold 2278, lostLine, lostPanel, noteHelp), src/strings.js (nx-level 1095, help-earlier 1099, ladder 599), src/style.css (.ladder 2465, .lost-line 2888-2890), src/pictures.js, src/visuals.js, src/pictures.css, src/pictures-config.js, src/tree-config.js (progress.done.help, only if the owner changes what counts).
- Tests: test/steps.js, test/lost.js, test/pictures.js, test/visuals.js, test/explore.js, test/progress.js (what counts as help); `E2E_ONLY=lost`, `margin`, `fixes-hints`, `look-sizes`, `session` (the hide list), `guess`.
- Browser sections that change on purpose: `aria` (2-hint ladder), `lost`, `fixes-hints`, the picture-card checks (the ladder by keyboard with focus on each new hint).
- Owner decides first: D1 item 9; showing the lost-line mark at rest (it reverses a choice of the last redesign).
- Must not break: the picture comes before any hint; hint 1 waits behind a press; the full solution stays last and built-in only; every AI hint passes leakCheck and every example verifyExample; the session's last question hides all of it until the first Check.
- Overlap with the brief: Step D.3 (earlier help across problems: a warm-up when the same named mistake comes up on 2 problems in a row) changes when help opens, not how it looks. Build D.3 after this step, in its own PR.

## R5. Solved, finished and closing moments
- Branch: `step-r5-win-moments`
- What changes: a solved problem gets one band with a larger check, the heading, an XP chip and "n of 3 on your own" pips, with Next directly under it (Q2 already put the extras behind a disclosure). A finished skill gets its own block: the Done stamp, the heading, "New skill open" as a button, a small ledger, the save code with Copy. The session's closing screen gets a real heading, the skill's progress, what was earned if the owner allows counts, and at most one small picture.
- Closes: states-feedback-2, states-feedback-3, student-persona-7, session-5, practice-laptop-4 (the look).
- Files: src/app.js (celebrateSolve 3490-3620, celebrateSkills 3554-3670, saveLineEl, ssDrawClosing 11009-11056), src/style.css (2003-2043, 2482-2486, 2802-2806), src/look-config.js (celebrate), src/look-art.js, src/session.js (closing(), only if counts are allowed), src/strings.js.
- Tests: test/look-pieces.js, test/celebrate-move.js, test/session.js (the closing data: one sentence, never a count, unless the owner changes it), test/game.js; `E2E_ONLY=look-celebrate`, `session`, `save-line`, `used`.
- Browser sections that change on purpose: `look-celebrate`, `session` (the closing screen), `aria` (1, 6).
- Owner decides first: D1 items 4 and 10; should a first visit reach a skill-level reward sooner than the full done rule allows.
- Must not break: never a sound or mark for a mistake; a solve's celebration once per finished work, a skill's once per visit; reduced motion stops all of it; XP is never taken away.
- Overlap with the brief: Step D.2 (XP: remove the attempt and fixed kinds so a slip never earns more than a clean solve). student-persona-7's unverified "answer alone: +4 XP on a one-line problem" belongs to D.2, not here. Decide D.2 before this step draws an XP ledger.

## R6. The check-up, the first run and the session screens
- Branch: `step-r6-check-up-session`
- What changes: while the check-up or a session has the page, one centred column (about 44 to 46rem for cards and Learn). The first card: a small eyebrow, "Can you do this?" as the heading, the example large, the skill sentence as support, one welcome line, three equal answers, a line that says there are no grades. Figures capped at about 40% of the window height with the choices beside them when wide. One progress component (check-up, session with its practice count, Regents) that stays in view. Learn labels "The idea" and "An example", draws the skill's picture when the idea names it, and gives the plot grid ticks and axis names. One left edge across session steps; "Card for your teacher" appears only at the end.
- Closes: first-run-4, first-run-8, first-run-9, benchmark-9, benchmark-7 (check-up, session, Regents), session-7, session-8, session-9, first-run-7 (the picture), student-persona-12 (the Learn picture).
- Files: src/style.css (#tree-diag 2647, 2859-2870, #ss-box 2718, the stepper 1801-1812 and 2895-2902), src/pictures.css (.gd-board 250), src/app.js (renderQuick 7789-7797, qcDots 7704, ssLine 10828, ssDrawLearn 10977, ssHeadRun), src/visuals.js (the grid scene), data/skill-visuals.json, src/strings.js.
- Tests: test/diagnostic.js, test/session.js, test/learn.js, test/visuals.js; `E2E_ONLY=quick`, `open-checkup`, `session`, `learn`, `regents`; new browser checks: at 1366x768 and 390x844 the primary button of every check-up card, Learn step and session sheet is inside the window.
- Browser sections that change on purpose: `aria` (4, 6, 7), `quick`, `open-checkup`, `session`.
- Owner decides first: D1 items 7 and 10. Verify the "508 px grid in a 452 px box" claim before changing the sheet column (the verifier did not check it).
- Must not break: the check-up card pattern (one skill sentence, one example, three plain choices, no verdicts, no counts or minutes); the done screen's one primary button; the phone cards that already fit one screen; a picture never shows a value the student must find.
- Overlap with the brief: none.

## R7. The skill tree
- Branch: `step-r7-skill-tree`
- What changes: the tab sits on one sheet like Practice and its stylesheet uses the shared tokens. One compact strip above the map (You are here, Start today's session, a small check-up button, the quest count). The world map at every width is labelled tier rows of real cards (border, region tint, glyph, progress, one state chip), start row first; roads go or become one arrow between rows. "You are here" is a filled chip; "Next on your path" is a button. Region views lose the "Needs:" notes on cards, keep their columns when the drawer opens, draw links only for the selected skill. A skill card shows one status chip; open skills stand out. The drawer leads with the skill's sentence and the button, then a short checklist. The rocket row shows a near goal and, with progress, stays one row; Regents practice and its switches get their own card.
- Closes: skill-tree-1, skill-tree-2, skill-tree-3, skill-tree-4, skill-tree-5, skill-tree-6, skill-tree-8, skill-tree-9, visual-system-9, benchmark-10.
- Files: src/tree-explorer.js (model, roads, mount, chips), src/tree-explorer.css, src/tree-explorer-config.js, src/shell.html (order of #tree-diag, #ss-tree, #tree-quest, #tree-legend-box, #tree-explorer), src/app.js (renderGame 8644-8655, rocketSvg, treeDecorate, treeMarkers, renderTreeDetails, findTreeBox, rgEntry 12517), src/style.css (2913-2928), src/strings.js (tx- and tree- keys).
- Tests: test/tree-explorer.js, test/game.js, test/progress.js, `node scripts/tree-audit.js`; `E2E_ONLY=explorer`, `used`, `own` (the tree as the naming picker), `regents` (the entry button), `quick` (the region check's offer), `session`.
- Browser sections that change on purpose: `aria` (3-world-map, 3-region), `explorer`, the tree-tab checks (every skill and link once across the climbs: this changes if links are drawn only for the selected skill), `regents`.
- Owner decides first: D1 item 8; where the Regents practice button and its switches live (CLAUDE.md states one way in).
- Must not break: the 768 and 390 px tier list that already works; "See my tree" landing on the starting skill with focus; the drawer's sticky column on wide screens and bottom sheet on phones; hash links and Back; progress shown as an icon plus a word; the audit page dist/tree-explorer.html unchanged in behaviour; the picker hook for naming.
- Overlap with the brief: Step D.1's "hide the rocket, quests and missions until 3 skills are done" is stale (they already sit in a closed fold); this step replaces it.

## R8. The other modes on one frame
- Branch: `step-r8-mode-frame`
- What changes: Find the mistake, Which move, Regents practice, My own problem and the word-problem asking steps share one frame (card, eyebrow, title, problem style, one action row), one choice-list component with one "tried" and one "right" style, and one card width.
- Closes: other-modes-10.
- Files: src/style.css (.find-*, .which-*, .rg-*, .ask__*, .own), src/app.js (renderFindRound, renderWhich, rgRenderItem, renderOwnBox, askDraw).
- Tests: test/find.js, test/which.js, test/regents.js, test/asking.js; `E2E_ONLY=find`, `regents`, `regents-day`, `own`, `asking`, `both`.
- Browser sections that change on purpose: `aria` (5, 7), `find`, `regents`, `asking` where they assert the tried mark's words.
- Owner decides first: nothing beyond D1.
- Must not break: each mode's leak rules (no corrected line before the fix in Find; no key in the DOM in Regents); the asking steps' "Nobody checks this, and it is not saved".
- Overlap with the brief: none.

## R9. The teacher app
- Branch: `step-r9-teacher-app`
- What changes: one compact top band (class code, copy link, period buttons) with totals in one full-width row under it in every state; an always-present "Plan the next class" section with the reteach list and the warm-up link; "Read a card code" right under the totals; one "Make a link" tool; "Print sheets for this skill" and "Start at problem n" in place of hand-edited addresses; a one-line footer; the empty class leads with "No practice counted yet" and the student link.
- Closes: teacher-app-2, teacher-app-3, teacher-app-7, teacher-app-8, teacher-app-10, teacher-persona-10.
- Files: src/teacher.js (renderDashboard 1243-1310, rtBox 519, warmBox 455, makerPanel 241-300, lkRender 811-849), src/teacher.css (245-255), src/teacher.html (34), build.js (if src/printpack.js joins the teacher page; report the size added), docs/for-teachers.md, docs/tryout-guide.md, docs/privacy/privacy-review.md.
- Tests: test/server.js, test/reteach.js, test/links.js, test/printpack.js, test/cardcode.js; `E2E_ONLY=teacher-app`, `classes`, `measure`, `reteach`, `links`, `links-plus`, `print-more`.
- Browser sections that change on purpose: `teacher-app`, `reteach` (where the box shows), `links`.
- Owner decides first: merge the two link makers (earlier rounds asked to keep them apart by name); a print button that opens the student page with the teacher view on (the rule "never share an address that has teacher=1 in it"); a list of read cards in the tab's memory (a privacy decision).
- Must not break: the sign-in and new-class screens; the mistakes table in a teacher's words; "What to reteach tomorrow" and its board print; "My own worksheet"; the quiet 45 s refresh; nothing stored in the browser; the class code and key out of printed titles and addresses.
- Overlap with the brief: Step G (per-student teacher views) builds on this page. Do R9 first, and do Steps E to G only after the owner's privacy decision in Step E; the reconcile found they cannot serve the spring 2027 trial as planned in docs/trial-plan.md.

---

# Where the owner's brief (Steps A to G) fits

| Brief step | Where it goes | Note |
|---|---|---|
| A.1 rounding, A.2 off-skill pool items | Its own PRs, any time before the trial | No finding in this audit covers it. It changes existing cases RD15 and RD22 on purpose and touches src/regents.js credit(). |
| B winter looks | After D1 and R1 | Conflicts with Marked Work in six places; decide with the look. |
| C done rule (answer-only, guessable skills, explanation, later day, code version 2) | Merged with Q5; C.3 also decided with Q2 | One owner decision covers both. |
| D.1 calmer page | Merged into R2 and R3 | Its hide list is stale; the control count is what remains. |
| D.2 XP | Before R5 | Its own small PR. |
| D.3 earlier help across problems | After R4 | Its own PR. |
| D.4 check-up gaps | Merged into Q9 | |
| E, F, G per-student progress | After R9 | Needs the privacy decision document first. |
| Audit 9: coach leak guard passes corrected lines | Optional add to Q3 | src/brief.js tellsFix exists; aiHint does not call it. |
| Audit 9: coach rate limit | Q10 | |

# Findings left out of every step

- spanish-wording-5 ("desliz" for slip). Not checkable here: it is a native speaker's judgment. Ask one Spanish-speaking teacher; if the word changes, it is a string change that can ride with Q14 or any later step.
- The 22 duplicates (practice-laptop-7, practice-phone-11, first-run-2, help-5, help-11, states-feedback-10, accessibility-1, accessibility-4, student-persona-1, student-persona-9, student-persona-10, student-persona-11, teacher-persona-5, teacher-persona-6, robustness-2, robustness-5, benchmark-1, benchmark-2, benchmark-4, benchmark-5, benchmark-6, benchmark-8). Each is closed by the kept finding it was folded into; findings.md has the table.

Parts of kept findings that no step does, on purpose:
- practice-phone-5: replacing the phone keyboard with the app's own pad. A bigger build; Q8 does the key strip only.
- robustness-6: sending data as separate files from the class server. It breaks the single-file rule; Q10 only refreshes the numbers.
- states-feedback-9: remembering Display choices on the device. It breaks rule 4; Q10 only changes how sound starts.
- states-feedback-11: putting math.js inside the page. It adds about 172 KB gzipped and changes a stated rule.
- student-persona-3: a bookmark link that carries the save code after "#". A privacy choice; Q5 lists it as a question only.
- spanish-wording-6: renaming "movimiento" everywhere. Q14 fixes the one mismatched key only.
- first-run-6: the "Simplify −5²" gate question after a skip. Not reproduced; Q9 checks it before changing anything.
- student-persona-7: full XP for a one-line answer. Not reproduced, and it is a game rule that belongs to brief Step D.2.
