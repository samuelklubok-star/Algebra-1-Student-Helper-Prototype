# Verified findings: Algebra Step Checker quality audit

Code checked: `main` at 8b48cda (PR #158, "Marked Work", merged). Date: December 22, 2026.

How to read this file. Every kept finding is one entry, grouped by area, most severe first inside each area. Severity 1 is the worst (a student is blocked or misled), 4 is polish. "Status" is the verifier's judgment: confirmed, partly (part reproduced, part not), or not-checkable. "Finder" is what the first reviewer saw; "Verifier" is what the second person reproduced on their own run. "Step" names the step in `docs/quality-steps.md` that closes it; `docs/next-steps-prompt.md` is the brief being run, and its "Closes:" lines point back here (its Step C carries the plan's Q5). The screenshots and scripts a finding names (under find-<lens>/ and verify-1 to verify-4/) were the reviewers' working files and are not kept in the repo; the Finder and Verifier lines say how to reproduce each one.

I did not re-run any of these myself. I read the two reports and planned from them.

Counts: 158 kept findings (4 at severity 1, 53 at severity 2, 81 at severity 3, 20 at severity 4) and 22 duplicates folded into kept ones. None was refuted.

---

## Area: session (Today's session)

### first-run-1: After a solved session problem, Next is below the window and sits after two optional tasks
Severity 1 · confirmed · effort M · step Q2
- Finder: 1366x768, weakest student, problem 1 solved. Neither Next is visible: top #ss-next at page y 212, primary #ss-next-fb at y 1171, window 342 to 1110. At 390x844 the primary Next is at y 1495. "Name the skills" and "Explain one step" (select, textarea, Done explaining) sit between the verdict and Next. 29 controls, 234 words. Focus stays on #btn-check (tab stop 26; Next is stop 20). The first success is hedged three times.
- Verifier: reproduced (verify-2/c.js, c1366-solved0.png). #ss-next-fb at viewport y 829 of 768; problems 2 to 4 at 785, 980, 833. Check itself is at y 795 when problem 1's sheet appears and "Finish today's session" at y 776. 390 px not re-run.
- Fix: primary Next directly under the verdict, focus moved to it, verdict and Next scrolled into view, the optional tasks in one closed disclosure under it, one Next only, the Finish-problem credit said once. Keep Check and Finish inside a 1366x768 window. Code: src/app.js ssFeedbackNext (10956), feedbackIntoView (1858).
- Owner decision: may "Name the skills" and "Explain one step" be folded away during a session (explaining is part of the done rule)?

### session-1: After every solved session problem, the way forward is below the fold and focus is stranded
Severity 2 · confirmed · effort M · step Q2 (same fix as first-run-1)
- Finder: filled Next out of view after 4 of 4 practice problems at 1366x768 (y 785 to 1072) and 390x844 (y 1056 to 1300); Finish at y 776 / 852. Reaching #ss-next-fb by keyboard took 23 Tabs. On the last question the verdict and Finish sit between "+ Add a line" and "Check my work".
- Verifier: reproduced (verify-3/c.js). Next at y 1058, 785, 952, 833 (1366) and 1044, 996, 1244, 1128 (390); 24 Tabs; focus stays on #btn-check off screen.
- Fix: one filled Next on the verdict row; naming and explaining folded to one closed line; on the last question the verdict and Finish in the same place with the sheet tools hidden; focus the verdict.
- Owner decision: folding makes naming and explaining less used. Acceptable?

### session-2: "Not sure yet" beside "Not very sure" records a skipped last question, even with right work typed
Severity 2 · confirmed · effort M · step Q6
- Finder: with full correct work typed, "Not sure yet" set "That is okay. Now you can use hints and work on it."; a later Check said "Every step checks out" but the closing said "Today's last problem is a good place to start next time." and the teacher card said "not yet on the first check". Check with no "how sure" pick only says "First pick how sure you are."
- Verifier: reproduced both (verify-3/c.js MODE=skip).
- Fix: rename the skip so it cannot be read as a fourth confidence pick and move it away from the picks; a skip with lines typed runs the first check; the first Check counts with "how sure" blank. Code: src/app.js ssRenderSure (10923), ssExitSkip (10534); strings ss-exit-skip, ss-sure-not-very.
- Owner decision: should a skip with lines already typed run the first check (it changes what the teacher card reports)?

### session-3: A new student's first practice problem is a story with a hidden "line 1 done for you" and praise before any work
Severity 2 · confirmed · effort M · step Q6
- Finder: 6 of 6 seeds gave the same story (pool-found-integer-add-sub-1). The header says "Line 1 is done for you... press Check my work" with no line or Check on screen; the feedback pane says "So far, so good" before any typing; two asking screens come first; the only work is typing −40. Rough count: for about 50 of 141 skills the easiest 2-line problems are all stories.
- Verifier: reproduced with the fixed seed (a-p1.png, c1366-solved0.png). The 6 seeds and the 50-of-141 count were not re-run.
- Fix: prefer a plain problem for the Finish step, or skip the asking steps when line 1 is prefilled; keep the Feedback pane empty and silent while the asking steps show; add a browser check that any control a step note names is visible. Code: src/session.js finishLine (209), Finish pick (355-368); src/app.js ssHeadRun (10845).
- Owner decision: may the Finish problem be a plain one-step-shorter problem, or the asking steps be skipped on it?

### session-4: The save code hides behind an outlined button while "Done for today" is the filled one
Severity 2 · confirmed · effort S · step Q4
- Finder: on the closing screen #ss-save is btn--ghost, #ss-close is btn--primary; the code shows only after Save; "Done for today" gives no reminder. There are no accounts, so the visit is lost.
- Verifier: reproduced. The beforeunload guard (src/app.js:15769, saveUnseen) fires only when done skills grew; a first session finishes none (code read).
- Fix: show the code on the closing screen without a press (or make Save filled until the code was shown, and show it when Done is pressed without it); extend the leave warning to any XP or solve since the code was last shown.
- Owner decision: the outlined Save was the owner's December choice (comment near src/app.js:11040). Reverse it?

### student-persona-2: After a clean session the skill is still not done and the same session is offered again
Severity 2 · confirmed · effort M · step Q5 (same root as teacher-persona-1)
- Finder: six clean problems, then "Today's session... The steps are listed below" (none are listed); the tree says "Working on it... + explain one step, + one more later in this visit, after 2 problems of other skills".
- Verifier: reproduced with 5 problems. Config: varied need 1, spaced need 1 after 2 others (src/tree-config.js:62-69); session interleave 1; a new student got no other-skill problem at all.
- Fix: let one clean session finish its skill, or say plainly "this skill is not finished yet".
- Owner decision: may a clean session alone finish its target skill (changes the done rule)?

### benchmark-3: "Today" is a 74 px text strip: no home moment that shows progress and one next step
Severity 2 · confirmed · effort L · step R3
- Finder: #ss-box is a 1040x74 px strip of 16 px text above a sample with a planted slip; on the tree the same offer is plain text; a returning student with 10 skills sees the same strip, with XP and the rocket 1,300 px down.
- Verifier: #ss-box 1040x74 at y 124 (d-practice-1366.png); the optional check-up row at y 796, off screen.
- Fix: a real Today card (skill, the plan's steps, progress, one Start) as the opening Practice view.
- Owner decision: may the Today card show the plan's steps and XP, streak and rocket up front?

### first-run-7: The Learn step never names the skill; the plot picture has no numbers or axis names
Severity 3 · confirmed · effort M · step Q6 (name), R6 (picture)
- Finder: after "Start today's session" the only title is "Learn the idea". For plot-points the picture is a cropped grid with no tick numbers, no x or y, "down 6" over the right edge. "Get lost?" shows under a one-line example.
- Verifier: no skill name in #ss-box at 1366 or 390. The plot picture was not reproduced; the finder's crop (find-first-run/sessA/learn-pic-crop.png) shows it.
- Fix: name the skill in the Learn heading; give the grid ticks, axis names and a fitted label; hide "Get lost?" on a one-line example.
- Owner decision: none.

### session-5: The closing screen is the flattest screen in the session
Severity 3 · confirmed · effort M · step R5
- Finder: heading 21.3 px (Learn is 28.4 px); the paper plane is in the DOM but display none (src/style.css:2803); one grey dot map; one sentence; no XP, streak or skill progress although the tree says "Quest done. You earned 50 XP today."
- Verifier: reproduced (c1366-closing.png).
- Fix: a designed closing moment: bigger heading, the skill's progress, what was earned, the save code.
- Owner decision: may counts (XP, streak) appear here? session.closing() is specified as one sentence, never a count.

### session-6: "Done for today" leads back to the same session offer, a false line, and a tree that shows 0 done
Severity 3 · confirmed · effort S · step Q6
- Finder and verifier: after #ss-close the card reads "Today's skill: Add and subtract integers. The steps are listed below. Start today's session / Not today" with no steps listed; the last problem's feedback still shows; the tree shows "Ground work 0 of 21 done". Strings: src/strings.js:1429 and 3278.
- Fix: after a finished session say it is done and when to come back, with a quiet "Do one more session"; clear the sheet; remove "The steps are listed below." in both languages; show the skill's progress on the tree.
- Owner decision: none.

### session-7: Session layout: empty left column, heading that jumps sideways, loose teacher-card button
Severity 3 · confirmed · effort M · step R6
- Finder: the grid stays 208px + 1040px with the 208 px column empty; the step heading starts at x 356, 283, 356 across steps (390: 60, then 16); the header floats above the sheet (181 px); the Review step is a card in a card; "Card for your teacher" hangs under the sheet all session.
- Verifier: measured the grid, the x positions and #ho-show at y 708 on the last question. The Review frame was not checked.
- Fix: one centred column in a session, one left edge for every step, the teacher card off the session screens until the end.
- Owner decision: none.

### session-8: "Learn the idea" reads like a plain document and can show no picture
Severity 3 · confirmed · effort M · step R6
- Finder: three dash sentences, a 16 px bold problem, 14 px grey Move and Why; nothing labels idea against example; the idea talks about a number line that is drawn in 3 of 6 seeds.
- Verifier: reproduced one Learn step with no picture (a-learn.png). The 6-seed count and the 14 px were not re-measured.
- Fix: label "The idea" and "An example"; draw the skill's mapped picture whenever the idea names it; Move and Why at reading size.
- Owner decision: none.

### session-9: The progress line is small text that scrolls away and does not show the 4 practice problems
Severity 3 · partly · effort M · step R6
- Finder: 14 px serif breadcrumbs, the current step marked by a 2 px underline; Practice is one word for 4 problems; "Done" wraps alone at 390; the line scrolls off after problem 1.
- Verifier: 14 px, underline, scrolled off from problem 2. Not italic. The wrap shows only with the real fonts (now/session-learn--390-light-en.png).
- Fix: a real stepper with the practice count, short phone labels, kept in view.
- Owner decision: none.

### session-10: Quick review offer is far below the fold after a loaded code, and the question count changes mid-review
Severity 3 · confirmed · effort S · step Q4
- Finder: after a code load the "Quick review" card is at page y 1730 in a 768 px window; its Start is outlined; after a miss "Question 1 of 3" becomes "Question 2 of 4".
- Verifier: #rv-box at y 2027, #rv-start btn--ghost, counter "2 of 4" reproduced.
- Fix: put the offer above the map after a load; count the redo apart ("One more try on this skill"), so the total never changes.
- Owner decision: remove the stand-alone review card on the tree tab and keep the review only as the session's first step (and after "Not today")?

### session-11: After a miss on the last question, "Finish today's session" is the filled button under "now you can fix it"
Severity 3 · confirmed · effort S · step Q6
- Finder and verifier: after a missed first check #ss-finish is btn--primary and #btn-check is btn--ghost; after the fix the line still shows the first message.
- Fix: keep Check filled until the work checks out; then update the line ("You fixed it.") and fill Finish.
- Owner decision: none.

### benchmark-7: Progress inside a task is drawn at hairline size or as plain text
Severity 3 · confirmed · effort M · step R6 (check-up, session, Regents), R4 (hint ladder)
- Finder: check-up marks 20x4 and 20x3 px; hint ladder 96x2 px; session steps a 14 px text line; Regents "Question 1 of 9" as words only; "Regents ready" a 448x6 px bar.
- Verifier: the check-up mark and the session line measured. The ladder and Regents bar were not (src/style.css:642-643 gives ladder rungs 1.5rem x .45rem, so the 96x2 figure is unverified).
- Fix: one progress component, large enough to read at a glance, with the count in words beside it.
- Owner decision: none.

### teacher-persona-9: The "Your class is on ..." line is missing on the check-up done screen and Learn step
Severity 3 · confirmed · effort S · step Q6
- Finder and verifier: paceLine() is called only at src/app.js:8650, 10819, 11082; the done screen and the Learn step never show it, though docs/tryout-guide.md:116 promises it. A unit link was not loaded by the verifier.
- Fix: show the pace line on the check-up done screen and the Learn step.
- Owner decision: none.

---

## Area: flow (moving through a visit)

### states-feedback-1: "Next problem" after a new student's first solve changes nothing
Severity 1 · confirmed · effort S · step Q1
- Finder: check-up walked with "New to me", the sample (Solve 2(x + 3) = 14) solved, #next-win pressed: the problem and lines stay; focus moves to a 14 px grey note "These problems open as you finish skills on your skill tree." A second press does the same. Same root after "Not today": the picker opens on Equations with no problems.
- Verifier: reproduced with the check-up on and off (verify-3/c.js, c-next-1366.png). Code: src/app.js:4327-4334. A new student has 1 open problem each under Numbers, Simplify & factor and Word problems, none under Equations.
- Fix: when the open topic has no open problem, Next opens the first problem of the next open skill on the path and says where it goes; never leave a primary button whose only effect is a note; open the picker on a topic with open problems; load the opening sample from an open skill.
- Owner decision: the "open skills only" rule (December 20) and the opening sample now conflict. Choose: the first Practice problem comes from an open skill, or the sample stays and Next leaves its topic for the path.

### teacher-persona-1: A clean "Today's session" never finishes its skill, so the save code restores nothing and the next day offers the same skill
Severity 1 · confirmed · effort M · step Q5
- Finder: two whole clean sessions (10 problems, all right first time) left the skill at "3 of 3 solved on your own · 0 solved a new way · 0 solved later in this visit". The code from that visit, loaded on a fresh page, showed "Ground work 0 of 21 done" and the same session. The closing screen says the code gets "your progress back".
- Verifier: one clean session reproduced the panel text and the tree. Every session problem was of the one skill, so the varied and spaced rules cannot be met in a session, and the code carries only done skills. The code was not re-loaded.
- Fix: make one clean session able to finish its skill (the explanation asked inside the session, "One more on your own" counted as the later solve, two short problems of other open skills before it), or carry unfinished counts in the code and say "this skill is not finished yet".
- Owner decision: relax the varied and spaced parts inside a session, or carry in-progress counts in the save code?

### student-persona-3: Tomorrow the app remembers nothing, and yesterday's session is not in the code
Severity 2 · confirmed · effort L · step Q5 (code contents), Q4 (how it is offered)
- Finder: storage empty after a visit (by rule); the only way back is a 24-character code; "Done for today" never showed it; the loaded code had lost the six integer problems.
- Verifier: storage empty, button styles, no code after Done. The reload after a session was not re-run.
- Fix: show the code on the closing screen with Copy; a version 2 code that carries the target skill's in-progress counts; optionally a bookmark link carrying the code after "#".
- Owner decision: privacy and format: may a new code version carry in-progress counts, and may a link carry the code after "#"?

### first-run-4: Primary buttons fall below the fold on a 768 px Chromebook and on a phone
Severity 2 · confirmed · effort M · step R6
- Finder: check-up card with a graph: #qc-can at y 800 of 768 (877 of 844 on a phone); graph question #qc-submit at 825; Learn with a picture: button at 837; session sheet with one prefilled line: Check at 823 of 768 and 957 of 844.
- Verifier: the session sheet numbers reproduced. The graph card and Learn-with-picture states did not come up; the finder's shots show them.
- Fix: cap check-up figures at about 40% of the window height with the choices beside the figure when wide; a one-line session header; on a phone keep the feedback panel below the Check row until a check has run; a sticky Check row.
- Owner decision: none.

### robustness-4: The browser's Back button throws away the check-up or typed work without asking
Severity 2 · confirmed · effort S · step Q4
- Finder and verifier: after two check-up cards, Back lands on about:blank with no dialog; the same after typing two lines. The guard fires only for a finished skill in no code (src/app.js:15769-15773). Headless Chromium only; a real browser's back/forward cache was not tested.
- Fix: a history entry per check-up card so Back shows the previous card; extend the leave guard to a check-up in progress, a session in progress and typed lines.
- Owner decision: Back leaving the page from the first screen was chosen on purpose (src/app.js:7989). Confirm the change, and whether the warning may show for typed work.

### spanish-wording-4: Two links under the sheet are vague: "Find where I start" and "Check work I already did"
Severity 3 · partly · effort S · step Q14
- Verifier: the links and their Spanish twins ("Revisar mi trabajo" near "Revisar trabajo que ya hice") reproduced. The button-fill half is visual-system-3.
- Fix: qc-start becomes "Take the quick check-up" / "Hacer el chequeo rápido" with the note "A few cards to find your starting skill."; cw-open becomes "Paste work from paper" / "Pegar trabajo que hice en papel".
- Owner decision: none for the words (the fill is visual-system-3's decision).

### first-run-11: A student who proves 20 skills, factoring included, is started on rounding
Severity 3 · confirmed · effort M · step Q9
- Finder and verifier: every card "I can do this", all six answers right: "Your starting point: Choose a sensible level of accuracy when reporting an answer. You already know 20 skills." The session opens on rounding.
- Fix: with no "not yet" skill, start one step above the highest skill answered right in the chain the student got furthest in, and say why. Code: src/session.js target(), src/game.js path().
- Owner decision: should a strong check-up result override the Ground-work-first path order?

### student-persona-12: "Practice this skill" for a new equation skill opens on a word problem; Learn for integers names a number line it does not draw
Severity 3 · partly · effort S · step Q1 (plain first), R6 (Learn picture)
- Verifier: with a 1-skill code, "Practice this skill" on "Solve a two-step linear equation" opened "A gym charges $10..." with the own-words prompt. Code: practiceSkill takes the first graded candidate unless opts.plain (src/app.js:7240-7241). The cut-off first line was not reproduced.
- Fix: for a skill with no solve yet open a plain problem first; order session practice plain before story; in Learn draw the mapped picture when the idea names it.
- Owner decision: none.

### teacher-persona-7: "Card for your teacher" opens at the bottom edge of the window, mostly below the fold
Severity 3 · confirmed · effort S · step Q4
- Verifier: #ho-card-ss spans y 631-888 in a 768 px window (776-1038 on a phone); focus moves but the page does not scroll; the card code is in the cut-off part.
- Fix: scroll the card into view when it opens and put the card code first in large type.
- Owner decision: none.

### other-modes-12: Regents practice is two screens down the Skill tree tab, not with the other ways to practice
Severity 3 · confirmed · effort S · step Q12
- Verifier: with a 10-skill code #rg-entry is at page y 1420 (1366x768) and 2186 (390x844); "Regents" appears nowhere on the Practice tab.
- Fix: once offered (8 done skills), add "Regents practice" to "Other ways to practice", opening the same entry box.
- Owner decision: CLAUDE.md says the button under the "Regents ready" bar is the one way in. Allow a second?

---

## Area: help and hints

### help-1: A combining slip in an equation is named, pictured and hinted as "moving a term over"
Severity 1 · confirmed · effort M · step Q3
- Finder: lin-5, line 1 "4x - 4 - 2x - 6 = 0", line 2 "2x - 2 = 0" (the slip is −4 − 6 = −2). The page says "The slip: moving a term over.", draws a balance, and hint 1 asks about moving a term. No term moved. StepCheck.check returns tags ["move-term-sign"]. The underline is under the right spot, so the mark and the words disagree.
- Verifier: reproduced on the built page and in Node (verify-4/h1.js, C-combine-1366.png).
- Fix: an equation detector for a side whose letter terms still add up but whose plain numbers do not, with the other side unchanged; name it as a combining slip. Until then, when move-term-sign fires and no term changed sides, show no slip name and no balance, only the pointed hint. A failing case in test/cases.js first. Code: src/engine.js mistakeRules(), src/problems.js tagToMistake.
- Owner decision: the slip's name and built-in hint wording, English and Spanish.

### practice-laptop-2: See an example and What's next? open mostly below the fold at 1366x768
Severity 2 · confirmed · effort S · step Q7
- Verifier: #btn-example pressed with no scrolling: 82 px of a 691 px card shows, Close at y 1320. #btn-next: the panel sits on the bottom edge (verify-4/A-example-1366.png, B-next-1366.png).
- Fix: when a help panel is taller than the room left, scroll its top to about 16 px under the window top, focus on its header; fold the picture card to one line while an example or What's next panel is open.
- Owner decision: none.

### help-2: "The slip: ..." names the right action as the slip
Severity 2 · confirmed · effort S · step Q3
- Verifier: "The slip: dividing every term." (the slip is that not every term was divided); "The slip: doing the same to both sides."; the sample reads "The slip: the distributive property." Frame at src/strings.js:1023 and 2754; phrases at 1026-1039.
- Fix: reframe as a topic ("Look at: ..."), re-read every mt- phrase in both languages, re-record aria snapshots on purpose.
- Owner decision: none (the new frame's words go to the owner in the PR).

### help-3: Some pictures show a part the student got right, or a balance with negative weights
Severity 2 · confirmed · effort M · step Q3
- Verifier: (a) lin-5 with "4x - 4 - 2x + 6 = 0": the mark is on "+", but the picture is the area model of 4(x − 1), the group done right. (b) the combine case draws a level balance with −4, −2x, −6 chips.
- Fix: (a) in vzAttach draw the group that holds the located span, or no picture when that cannot be decided; (b) no balance in the coach box when any term is negative.
- Owner decision: sign slips with negative terms get no picture, or a new "two marked lines" drawing?

### help-4: Hints push the work off screen; hint 4 talks about lines 8 and 9 that are scrolled away
Severity 2 · confirmed · effort M · step Q7
- Verifier: 1366x768, 11-line work: after hint 3 the flagged row is at y −35; after hint 4 rows 8 and 9 are at −117 and −69 while the box is 558 px. 390x844: −222 and −321 (verify-4/h2.js, D-hint4-1366.png). pmLand (src/app.js:3400) only focuses the new hint.
- Fix: after every hint lands apply the after-Check fit rule; when it cannot fit, start hints 3 and 4 with a quote of the two lines they talk about.
- Owner decision: none.

### help-6: Two ladders and three help doors in one column; opening one hides the hint being read
Severity 2 · confirmed · effort L · step R4
- Verifier: after "I'd like a hint" then "See an example", hint 1 sits in a closed details; controls in #work go 22, 24, 32; after "What's next?" the box shows "I'm still stuck" and under it "Help 1 of 4 ... More help / Close". Strings nx-level "Help {k} of {n}" against help-earlier "Hints 1–{n}".
- Fix: one ladder per moment: never fold the newest hint, one name for rungs, "See an example" lands on the ladder's example rung; while a line is flagged hide or demote "What's next?".
- Owner decision: merging the doors changes which help counts toward "solved with help" (progress.done.help, decided December 2026).

### accessibility-2: One keystroke in the flagged line deletes the hint, the picture and the slip's name
Severity 2 · confirmed · effort M · step Q7
- Verifier: one Backspace in #line-8: hint 1 gone, body 442 px to 56 px; typing the character back does not restore it. Cause: markStale() (src/app.js:1446) re-renders the whole box.
- Fix: on the first edit withdraw only the verdict and the line mark; keep the hints and picture already shown, read-only, under "Help from your last check" until the next Check.
- Owner decision: the stale rule is deliberate; keeping the hints needs the owner's OK and re-recorded aria snapshots.

### student-persona-6: Hints and examples for a simple sign slip do not match what the student did
Severity 2 · confirmed · effort M · step Q3
- Verifier: "Simplify 22 − 62" with "40" gives tags combine-sign, sign; the built-in question is "Which signs changed...?" (src/problems.js:371). Hint 4 joins the move's name and description (src/strings.js:592). The finder's shot shows "See an example" on a flagged line opening on "A harder one". The "I get lost here" claims were not re-run.
- Fix: never open on the harder example for a flagged line; rewrite "guided" so it does not join name and description; for number-only lines build the hint from the written line; pick integer examples by shape.
- Owner decision: none beyond the leak guard and wording tests.

### help-7: Hint levels 1, 2 and 4 look the same; the progress meter is 96 x 3 px with no words
Severity 3 · confirmed · effort S · step R4
- Verifier: .ladder is 96x3 px, each dash 16x3, meaning only in aria-label; every hint is Literata 16/400.
- Fix: visible "Hint n of 5" beside larger dashes, each level's kind in words, hint 4's move name on its own bold line.
- Owner decision: none.

### help-8: Phone: with a long hint open, Check my work is a full screen below the flagged line
Severity 3 · partly · effort S · step Q8
- Verifier: 390x844 with the mocked long AI hint: flagged row at y 0-76, #btn-check at y 899. The indent half is practice-phone-8.
- Fix: while a line is flagged on a phone, position: sticky; bottom: 0 on .check-row, so DOM and Tab order stay.
- Owner decision: a sticky Check bar on phones changes where Check shows. OK?

### help-9: The level-3 example has two different designs, and the built-in one is not aimed at the slip
Severity 3 · confirmed · effort M · step Q7
- Verifier: AI mocked on: a plain ol of 3 lines, no picture, no lost-line buttons, no Move or Why. AI off: the full card, but "Solve 2(3x − 4) = 10" led by the distributing picture for a move-a-term slip (verify-4/H3-ai.png, H3-off.png).
- Fix: draw the AI example through exampleCard; in the built-in card draw the picture for the step whose move matches the slip, or none, and tag that step.
- Owner decision: none.

### help-10: Example lines do not look pressable; "I get lost here" is easy to miss on touch
Severity 3 · confirmed · effort S · step R4 (look), Q11 (44 px height, with accessibility-8)
- Verifier: .lost-line 124x33, 91x33, 68x33 px, transparent, icon opacity 0 at rest (src/style.css:2888-2890); two Close buttons with a panel open.
- Fix: show the icon at rest with a dotted underline, min-height 44 px, drop or rename the panel's own Close.
- Owner decision: showing the mark at rest reverses a choice of the last redesign.

### practice-phone-8: The coach box keeps an 18vw left margin on phones and gives the speaker button a row of its own
Severity 3 · confirmed · effort S · step R3
- Verifier: #feedback padding-left 64 px at 390 and 57.6 at 320 (src/style.css:2405); body 310 of 390, 246 of 320; the speaker alone on a 44 px row.
- Fix: at 480 px and narrower padding-inline 1rem; the speaker at the right end of the heading row at every width.
- Owner decision: none.

### practice-phone-9: Pictures do not grow with the Extra large text setting and shrink at 320 px
Severity 3 · confirmed · effort M · step R4
- Verifier: svg.pic 310x75 with 19 px labels at 390; 246x59 with 15 px labels at 320; slightly smaller at Extra large while text grows 1.375 times.
- Fix: size picture units and labels from rem; a min-height in rem; full content width at 320.
- Owner decision: none.

### visual-system-8: Amber means two things: "look again" and "a number tile" in the picture beside it
Severity 3 · confirmed · effort S · step R1
- Verifier: --mark #f2c94c / --mark-soft #f9ecc4 against --tile-1 #f7d391; in C-combine-1366.png the amber band sits beside amber −6, −4 and 0 chips. test/tokens.js does not compare tiles with --mark.
- Fix: move the number tile to a neutral or soft pen tint; add a tokens test that keeps every tile fill away from --mark and --mark-soft.
- Owner decision: the new tile color must pass test/tokens.js and be approved.

### student-persona-8: What's next levels 1-3 keep "solved on your own"; See an example does not, and the box never says which help counts
Severity 3 · partly · effort S · step R4
- Verifier: by design: src/tree-config.js:48 lists "example" and "next-4" as help but not next-1 to next-3. The two solves were not re-run.
- Fix: state once in the coach box which help counts; name folded rungs by what they are.
- Owner decision: which rungs count is the owner's December 2026 decision.

### robustness-7: The AI coach request has no time limit on the page
Severity 3 · confirmed · effort S · step Q7
- Verifier: serverJson (src/app.js:515-529) calls fetch with only the caller's signal; no timer anywhere. The hanging-request run was the finder's (still spinning at 35 s; Stop works).
- Fix: a timer per coach request (about 10 s for a hint, 30 s for an example or photo) that aborts into the existing "timeout" fallback.
- Owner decision: none.

### help-12: A lone speaker icon holds its own empty row in the coach note
Severity 4 · confirmed · effort S · step R3
- Verifier: the "Read aloud" button is a 44x44 box at x 1254, y 487, alone between the slip line and the picture.
- Fix: put the speaker at the right end of the verdict line.
- Owner decision: none.

---

## Area: practice sheet

### practice-laptop-1: The sheet's two columns leave an L-shaped blank while all help is squeezed into a 462 px margin
Severity 2 · confirmed · effort M · step R3
- Finder: 1366 px, 11 lines, hints to level 4: the card is 1040x1178; the margin column is blank for 462x574 px above the note and the lines column for 574x310 px below the check row (about 36% of the card). With the example open the lines column is blank for 574x790 px.
- Verifier: reproduced with the real fonts (verify-3/a-hints4-1366-full.png): #work 1040x1179; #feedback absolute at x 860-1322, y 796-1354.
- Fix: keep only the verdict, picture and newest hint in the margin; open long help as a full-width panel under the check row; a sticky margin note; end the card where its content ends.
- Owner decision: the margin note was the core idea of Marked Work. Confirm moving long help out of it.

### practice-laptop-3: The first view has three focal points and the only filled button is not about the work on screen
Severity 2 · confirmed · effort M · step R3
- Verifier: at 1366x768 the only .btn--primary is #ss-start at y 139; #btn-check is btn--ghost with grey text; the session names "Add and subtract integers" while the sheet shows "Solve 2(x + 3) = 14". The finder counted 17 pressable things in the first 768 px; the verifier did not recount.
- Fix: make the session the content of the first view with the sample sheet folded under it; once a problem is open shrink it to a strip and keep Check filled.
- Owner decision: should the opening Practice view lead with Today's session alone?

### practice-laptop-4: The solved moment is quiet, then crowded: extras beside Next, and an orphaned strip of sheet tools under it
Severity 2 · confirmed · effort M · step Q2 (structure), R5 (look)
- Verifier: #feedback spans y 534-1161 at 1366x768 with 7 controls; under it Add a line, Math keys, Check, What's next?, See an example are still enabled; the left half under the XP line is blank. At 390 #feedback is 1,137 px tall and the page 2,307 px.
- Fix: one verdict line and Next problem; naming and explaining behind one outlined disclosure; hide the sheet tools and check row while the work is finished and unedited; the same at phone width.
- Owner decision: explaining one step is part of the done rule. May it sit behind a disclosure?

### practice-phone-1: On a phone the hint sits under the whole sheet, about 500 px from the flagged line
Severity 2 · confirmed · effort M · step R3
- Verifier: lin-5, slip at line 9, hint 1 open: 494 px apart at 390, 525 at 320; at 320 the flagged row is at −94 after "I'd like a hint". No on-screen keyboard was emulated.
- Fix: at 640 px and narrower draw the coach box directly under the flagged row (or fold the lines after it into one row), newest hint first, picture after.
- Owner decision: fold the student's later lines, or move the coach box inside the list?

### practice-phone-3: On a phone Check my work is one to two screens below the line being fixed
Severity 2 · confirmed · effort M · step Q8
- Verifier: flagged row to #btn-check: 725 px at 390, 806 at 320; with an example open on the sample, 1,352 px. The check row is position: static.
- Fix: at 640 px and narrower pin a bottom bar in #work with Check as the filled button; offer "Check again" in the flagged row once it is edited.
- Owner decision: none (see help-8 for the sticky question).

### practice-phone-4: After Check the flagged line can be off-screen while a grey "look again" sits in the middle
Severity 2 · confirmed · effort S · step Q7
- Verifier: slip on line 2 of 11 at 390x844: flagged row at viewport top −88; row 9 (is-after) shows a grey "look again"; at 320x568 the flagged row is at −389. Cause: feedbackIntoView (src/app.js:1858-1873) scrolls the end of the coach box into view.
- Fix: never leave the flagged row cut (scroll it to the top with one row of margin); give the is-after row different words.
- Owner decision: none.

### practice-phone-5: Typing math on a phone: plain text keyboard, Math keys closed and far away, no = or +
Severity 2 · confirmed · effort M · step Q8
- Verifier: #line-0 is type=text, inputmode null, enterkeyhint null; the Math keys row is at y 1054 under the feedback box; the first set is x, x², (, ), −, /, ≤, ≥ (src/steps-config.js:43).
- Fix: a one-row key strip above the keyboard while a line has focus (x, x², (, ), −, +, =, /) with Check at its end; enterkeyhint on the inputs; "=" and "+" in the first set.
- Owner decision: go further and replace the phone keyboard with the app's own pad (inputmode="none")?

### practice-phone-6: About 40% of the first phone screen is header, tabs and the session card
Severity 2 · confirmed · effort S · step R3
- Verifier: 320x568: header 71 px in two rows, session card y 151-324, problem at 400, line 1 at 635 (below the fold), Check at 1229. 390x844: problem 352, line 1 533, Check 1118.
- Fix: a one-row 44 px session card once a problem is being worked; a one-row header at 480 px and narrower; Clear beside More.
- Owner decision: none.

### first-run-3: Points plotted on the grid are ignored by Check, and nothing says to press "Write this line"
Severity 2 · confirmed · effort S · step Q1
- Verifier: on pool-found-plot-points-6, two points placed by keyboard (grid label "Your points: (−1, 4), (−3, −2)"); Check answered "So far, so good... Keep going until you give every point" and the lines stayed ["(1, 4)"]. After "Write this line" Check said "Every step checks out". The table is one 37.9 px sentence.
- Fix: on Check with unwritten grid points, write them as the next line first (the engine still checks it) or say "You put 2 points on the grid. Press Write this line to add them." and focus that button; show the given table as a table.
- Owner decision: should Check write the points itself, or only point to the button?

### visual-system-3: "Check my work" flips between filled and outlined, so the main action has no fixed look
Severity 2 · confirmed · effort M · step R2
- Verifier: ghost on the opening sample, primary after typing, ghost again under a filled Next problem. Code: checkLook() at src/app.js:13684-13697 calls setFilled(b, !other).
- Fix: one fixed filled look for Check; the session strip's Start is secondary whenever the sheet holds work; Next problem replaces Check in the same position after a solve; no restyling by script.
- Owner decision: on the opening view, which wins: a filled "Start today's session" or a filled "Check my work"?

### states-feedback-2: The finished-skill moment is squeezed into one run-on grey sentence
Severity 2 · confirmed (code and the finder's shot; the verifier did not reach the state) · effort S · step R5
- Evidence: src/style.css:2482-2485 sets every paragraph of .tree-note inline with a middle dot, which outranks .tree-note__done at 2015. The finder's g-skill-1366-1600ms.png shows "Done", "You finished ...!", the save code, the new skill, the streak and XP as one line of 13 px grey.
- Fix: exclude .tree-note__done from the inline rule; give the moment its own block (stamp, heading, "New skill open" as a button, a small XP ledger, the save code with Copy).
- Owner decision: none.

### states-feedback-3: A solved problem is barely marked, and the reward sits under a pile of chores
Severity 2 · confirmed · effort M · step R5
- Verifier: the verdict is a small green heading with a small tick; "Streak started: 1 day. · Solved on your own: +10 XP." is 14 px grey at page y 889, below a 768 px window; no art in the DOM. Animations were not timed.
- Fix: one --ok-soft band with a larger check, the heading, an XP chip and "n of 3 on your own" pips; Next directly under it; extras behind one disclosure.
- Owner decision: may naming sit behind a disclosure, and should a first visit reach a skill-level reward sooner than the full done rule allows?

### student-persona-4: Every session problem is wrapped in extra asks: two screens before a story, two chores after each solve
Severity 2 · confirmed · effort M · step Q6 (before), Q2 (after)
- Verifier: problem 1 opened on the own-words box with line 1 already prefilled; Skip led to a second screen with no skip (src/app.js:7474-7476); after every solve, even a one-line one, naming and explaining showed above Next; the last question's first Check asked for "how sure" first.
- Fix: skip both asking screens when line 1 is prefilled and let Skip skip both; no verdict before the sheet shows; after a solve show verdict, XP and Next with naming and explaining folded (never on a one-line solve); let the first Check on the last question count with "how sure" blank.
- Owner decision: the asking steps and the "how sure" pick are deliberate teaching features. How far may they be cut inside a session?

### practice-laptop-5: A 240 px left rail holds one wrapped label and nothing else
Severity 3 · confirmed · effort M · step R3
- Verifier: grid "208px 1040px"; #pick-fold 200x64 with a wrapped label; the rail is empty for the whole page under it.
- Fix: drop the rail while the fold is closed; "Pick a problem" in the tab row as an outlined button that opens the list as a panel.
- Owner decision: or keep the rail and open the list by default (it was folded on purpose to cut choices).

### practice-laptop-8: With nine or more lines Check my work is below the fold and no key reaches it
Severity 3 · confirmed · effort S · step Q7
- Verifier: lin-5, 11 lines typed by Enter: #btn-check at viewport y 821; Ctrl+Enter added a twelfth line and ran no check (src/app.js:1478-1481).
- Fix: Ctrl+Enter / Cmd+Enter runs the check and the note says so; a sticky check row while the sheet is taller than the window.
- Owner decision: none.

### practice-laptop-9: Lone speaker icons and stacked 44 px rows push the work down
Severity 3 · confirmed · effort S · step R3
- Verifier: problem line y 247-296, a 44 px row with one icon, a 44 px row with one sentence, lines from y 420; #work ends at 799, past a 768 px window.
- Fix: each read-aloud button on the line it reads; the sample note next to line 1.
- Owner decision: none.

### practice-phone-2: Typed lines are cut off at the right edge with no sign, badly so with extra-large text
Severity 3 · confirmed · effort M · step Q8
- Verifier: #line-0 is 270 px wide at 390 and 200 at 320 (225 and 155 at Extra large). Of 178 bank solution lines: 1 clips at 390, 7 at 320, 22 at 390 XL, 73 at 320 XL. The pool lines were not re-run.
- Fix: a narrower gutter and the delete button only on the focused row at phone width; step the font down or wrap when a line overflows; always a fade where text is hidden.
- Owner decision: none.

### practice-phone-7: The problem statement breaks in the middle of an expression because "More" shares its row
Severity 3 · confirmed · effort S · step R3
- Verifier: "Solve 2(x" / "+ 3) = 14" at 320 with #sheet-more 70 px wide on the same row (verify-3/b-open-320.png).
- Fix: "More" out of the heading row at phone width, the speaker at the end of the heading, breaks only before "=" or a top-level + or −.
- Owner decision: none.

### practice-phone-10: The delete button on every line removes the line at once, with no undo
Severity 3 · confirmed · effort S · step Q8
- Verifier: one tap on #row-1 .row-del took 11 lines to 10; no undo. removeLine splices at once (src/app.js:1511-1521); the button shows at 55% opacity on every row on touch (src/style.css:3009).
- Fix: on touch show delete only on the focused row; after a delete show "Line n removed. Put it back" for a few seconds (memory only).
- Owner decision: none.

### states-feedback-6: "So far, so good" leaves the student without a next move
Severity 3 · confirmed · effort S · step Q1
- Verifier: one right line, Check: the sheet still has 1 row and focus is on #btn-check (verify-3/a-sofar-1366.png).
- Fix: add an empty next line and focus it; say "Line 1 checks out. Write your next step on line 2." in the live region.
- Owner decision: none (aria snapshots change on purpose).

### accessibility-5: The check-and-fix loop costs a keyboard user many Tab presses, and focus stays on Check after a flag
Severity 3 · confirmed · effort S · step Q7
- Verifier: last line to Check is 4 Tabs; after a flag "I'd like a hint" is 3 Shift+Tabs back and 46 Tabs forward; every row adds a Delete stop though Backspace on an empty line already deletes (src/app.js:1482).
- Fix: Ctrl+Enter runs Check; after a flagged check focus the feedback heading's "Line n" button; take the row Delete buttons out of the Tab order.
- Owner decision: none.

### spanish-wording-10: With the real fonts, the Spanish verb pushes the problem onto a second line at 1366 px
Severity 3 · confirmed · effort S · step R3
- Verifier: with Literata loaded #problem-line is 49 px in English and 95 px in Spanish; Check moves from y 642 to 688. English lin-5 also wraps after "Solve".
- Fix: the verb as its own smaller label line in both languages; the math unbreakable except at " = " or between top-level terms.
- Owner decision: none.

### benchmark-11: The worksheet is static: no active-line mark, a grid only behind the rows, a note with no surface
Severity 3 · partly · effort M · step R3
- Verifier: the focused row keeps a transparent background and a grey 14 px number; #feedback-body has no background, border or shadow; the tick is 18x18. One claim is not right: empty lines do carry prompts (src/app.js:1262).
- Fix: ruling over the whole work area, a tinted active row with its number in the pen colour, a surface and edge on the note that ties it to its line, drawn ticks. Drop the ghost-prompt item.
- Owner decision: none.

### visual-system-10: Large voids beside tight clusters
Severity 3 · partly · effort M · step R3 (layout), R1 (space tokens)
- Verifier: the margin above the note is empty from about y 270 to 420; the left 240 px holds one 200x44 control; after a solve Add a line and Check sit about 740 px below the last line. The 1,038 spacing declarations were not recounted.
- Fix: three vertical gaps (8 / 24 / 48 px) on tokens; start the margin note at the top when the flagged line is line 1 to 3; keep the line tools and Check directly under the lines after a solve.
- Owner decision: none.

### practice-laptop-10: Left edges and column lines do not line up
Severity 4 · confirmed · effort S · step R3
- Verifier: text left edges 352, 356, 365, 368, 373 in the lines column; the solved note's right column starts left of the sheet's column rule; a grid line runs through the "0" of line 10.
- Fix: one left edge (352); borderless buttons pulled left by their padding; the ruling starts at the margin rule.
- Owner decision: none.

### practice-phone-12: The header grows a second row mid-visit at 390 px
Severity 4 · partly · effort S · step Q8
- Verifier: header 44 px on load and 71 px after the first Check; #problem-line moves from y 352 to 379. The small-target half is accessibility-8.
- Fix: reserve the header's layout from the start at 480 px and narrower.
- Owner decision: none.

---

## Area: check-up

### first-run-5: "New to me" costs two presses per card, and the check-up walks four harder regions after the easiest card is new
Severity 2 · confirmed · effort S · step Q9
- Verifier: all "New to me": 11 screens, 10 presses, every card followed by "Want to try one anyway? Yes / Skip"; after the integers card it still showed 2x − 3 = 9, (2x)(5x³), slope from a graph and Evaluate 4x + 3. All "Not sure" gave the same 11 screens and result.
- Fix: "New to me" steps down with no second question (keep "anyway" for "Not sure" only, or once); end the check-up when the lowest card is new. Code: src/diagnostic.js:537, src/tree-config.js:173-190.
- Owner decision: may the check-up end after the lowest card is "new" (less placement information)?

### first-run-10: On a check-up question, typing does nothing until the box is clicked
Severity 2 · confirmed · effort S · step Q1
- Verifier: on the question screen focus is on #qc-head; typing "x=3" left #qc-answer empty; 3 Tabs to reach the box.
- Fix: focus the answer box when a question opens, with the question as its label and description.
- Owner decision: this changes what a screen reader hears first; test/aria snapshots are re-recorded on purpose.

### student-persona-5: The check-up runs up to 18 screens, with a decimal placeholder on integer questions and no acknowledgment of a typed answer
Severity 2 · partly (overlaps first-run-5 and first-run-10) · effort M · step Q9
- Verifier: mixed runs took 14 and 18 screens against 5 marks; a harder card follows a "Not sure"; placeholder "Like 2.75" on "Simplify −5 − 6"; no acknowledgment before "One more like this"; qc-why-under at src/strings.js:218. Three gate questions after a skipped card were not reproduced.
- Fix: an integer placeholder for integer answers; a brief neutral "Got it. Next one."; say why when the topic changes; rewrite qc-why-under without the long skill title.
- Owner decision: dropping gate questions after a skip lowers the accuracy bars in test/diagnostic.js.

### first-run-6: Check-up questions that contradict what the student just read
Severity 3 · partly · effort S · step Q9
- Verifier: 7 items start "Plot ..." while the prompt is "Type just the answer."; inequality questions show only "x − / More keys" first; the marks were 5 of 5 lit with screens still to come. The "Simplify −5²" gate question after a skip was not reproduced.
- Fix: reword the Plot items ("Write the point ..."); "<" and "≤" in the first keys on an inequality; marks that match the real length. Check the −5² case before touching gate selection.
- Owner decision: none.

### first-run-9: The first card stacks three serif headings and the real question is the smallest
Severity 3 · confirmed · effort M · step R6
- Verifier: "Quick check-up" 37.9 px, the skill sentence 28.4 px (an h4), "Can you do this?" 21.3 px, the example 21.3 px; the card is 1.1:1 against the page; marks 20x3 to 20x4 px.
- Fix: a small eyebrow "Quick check-up", "Can you do this?" as the heading, the example as the large item, the skill sentence as support; thicker marks; a card that separates from the page.
- Owner decision: depends on the look the owner picks.

### states-feedback-8: The check-up's answer error looks like helper text
Severity 3 · confirmed · effort S · step Q9
- Verifier: after "2x +" and Enter, #qc-note is 14 px, weight 400, grey, the same as the helper line; border unchanged; aria-invalid null.
- Fix: the amber field-error style used elsewhere, aria-invalid and aria-describedby.
- Owner decision: none.

### benchmark-9: The first screen has no welcome, no picture, and a pre-chosen answer
Severity 3 · confirmed · effort M · step R6
- Verifier: #qc-can is btn--primary, the other two are btn--ghost; no welcome line, no picture, nothing about what comes next.
- Fix: one welcome sentence, three equal answers, a line that says there are no grades and what comes after.
- Owner decision: should the three self-report answers be visually equal?

### teacher-persona-8: After a save code, the check-up block still sits above Today's session
Severity 4 · partly · effort S · step Q4
- Verifier: after a 10-skill code the tree tab's first block is "Quick check-up" at y 210 above "Today's session" at 315; but its button is outlined and the session's Start is the filled one.
- Fix: after a code loads put Today's session first and reduce the check-up to one quiet line.
- Owner decision: none.

### robustness-9: On a phone the first check-up card drops 27 px just after it appears
Severity 4 · confirmed · effort S · step Q8
- Verifier: from the class server at 390x844, #qc-can top 441 px at 1230 ms and 468 px at 1265 ms when "Join a class" joins the header; layout shift 0.14.
- Fix: reserve the header's space for the class button from the start.
- Owner decision: none.

---

## Area: skill tree

### skill-tree-1: The map is below the fold: the first screen of the tab is five other boxes
Severity 2 · confirmed · effort M · step R7
- Verifier: new student, 1366x768: #tree-diag top 124 (h 142), #ss-tree 282 (h 123), quest 409, legend 463, search 548, the map from y 605, so 163 px of a 655 px map show. "You are here" is at y 1206. The same stack repeats above every region.
- Fix: one compact strip above the map (You are here + Start today's session, check-up as a small button, quest count folded in); legend and search in the map's own header row; the start region at the top, or a map that fits 768 px.
- Owner decision: the card order on the tree tab was set on purpose; moving it needs the owner.

### skill-tree-2: The desktop world map reads as a wireframe and its roads cannot be decoded
Severity 2 · confirmed · effort L · step R7
- Verifier: ten region buttons 224x134 px with no border and the board's own background; .te-icon display none; Ground work a 1278x72 strip at the bottom with padding-left 0; roads 1 px grey strokes, one of them 13 px long. This is the stated intent of docs/design-direction.md.
- Fix: labelled tier rows at every width with real cards (border, region tint, glyph, progress bar, one state chip), start row first; drop the roads or use one arrow between rows; a card-level hover and focus change.
- Owner decision: reverses the last redesign's direction for the map.

### skill-tree-3: "You are here" and "Next on your path" are the quietest things on the tab
Severity 2 · confirmed · effort S · step R7
- Verifier: .te-badge--here is 14 px grey with no background and its svg hidden; #tree-hud holds no button or link for a new student; "Add and subtract integers" appears 3 times in the tab's text.
- Fix: a filled "You are here" chip with the rocket icon and an accent border on that region; the skill in "Next on your path" as a button that opens it on the map; name the skill once.
- Owner decision: none.

### skill-tree-4: A region view is two thirds grey "Needs:" notes and it reshuffles when a skill is opened
Severity 2 · confirmed · effort M · step R7
- Verifier: skill names are 6,587 of 19,252 characters of climb text; climbs 740 to 1,553 px tall; opening lin-distribute's drawer moved 15 of 15 skills and grew the climb from 1,036 to 1,432 px; the header note is three sentences at 14 px.
- Fix: Needs notes off the cards (the drawer lists them); fixed columns when the drawer opens; links drawn only for the selected skill; a one-sentence header note.
- Owner decision: none.

### accessibility-3: Skill drawer collapses to a 33 px strip at 400% zoom and hides its own buttons
Severity 2 · confirmed · effort S · step Q11
- Verifier: at 342x192 #te-panel is 33 px tall with a 211 px sticky head; Close at y 171-215 and "Unlock with a quick check" at 315-359 in a 192 px window. 96 px at 455x256; 224 px at 683x384. Rule: src/tree-explorer.css:115.
- Fix: under max-height 600px and max-width 999.98px make .te-panel a full-screen sheet with a non-sticky head (except the Close row); a browser check at 342x192 and 683x384.
- Owner decision: none.

### skill-tree-5: A new student sees 137 locks and no near goal: the rocket's next-upgrade line is hidden
Severity 3 · confirmed · effort M · step R7
- Verifier: 137 locked, 4 open; #hud-rocket-next and #hud-rocket-part are display none (src/style.css:2919); the six "Finish n more skills" missions sit in a closed fold.
- Fix: one near goal beside the rocket from the line the page already computes; skills one step from opening look different from deep-locked ones; no padlock on every row.
- Owner decision: the one-line ledger was a deliberate choice.

### skill-tree-6: With progress, the rocket line turns into a Regents settings panel
Severity 3 · confirmed · effort M · step R7
- Verifier: with a 10-skill code #tree-hud is 411 px tall; the right column stacks XP, Regents ready, Regents practice, two switches each with a note, then "Next on your path".
- Fix: one row (rocket, parts, XP, Regents-ready bar, Next on your path first); Regents practice and its switches in their own card or start screen.
- Owner decision: CLAUDE.md says the one way into Regents practice is the button under the bar.

### skill-tree-8: The drawer explains the finish rule in dense text before it says what the skill is
Severity 3 · confirmed · effort S · step R7
- Verifier: the counts line, two definitions and "Still to do" come before the skill's sentence; a locked skill's drawer holds "Nickname:", "Needs first: The skills still to do are listed above." and an unusable Find the mistake box.
- Fix: the skill's sentence, the primary button, a short checklist with ticks, definitions behind a toggle; drop the two dead items on a locked skill.
- Owner decision: none.

### skill-tree-9: A skill card stacks up to four status lines, and open skills barely stand out from locked ones
Severity 3 · confirmed · effort S · step R7
- Verifier: the starting skill shows "Open", "Next on your path", "Today's quest", "Your starting point"; a locked card is the name plus one 15x15 icon, with "Locked" only for screen readers.
- Fix: one status chip per skill by priority; a tinted background and region-colour edge for open skills; the other markers in the drawer and the aria-label.
- Owner decision: none.

### skill-tree-11: "Find a skill" misses the words students type
Severity 3 · confirmed · effort M · step Q11
- Verifier: "adding", "negative numbers", "percents", "solve for x", "exponents", "word problem", "parabola" each give "No skill matches that."; search matches the whole text as a substring of the name or id (src/tree-explorer.js:506-519).
- Fix: match per word with simple stemming, search the description and region name, a short synonym list in both languages, nearest skills when nothing matches.
- Owner decision: none.

### spanish-wording-11: Spanish skill names wrap to 4 or 5 lines in the 180 px tree cards
Severity 3 · confirmed · effort M · step Q16
- Verifier: at ?lang=es, 1366, all 15 skill buttons in the equations region wrap to 3 to 5 lines (74 to 113 px tall, names of 41 to 81 characters).
- Fix: a short display name per skill for the cards (long name in the drawer).
- Owner decision: short names for 141 skills need a Spanish-speaking teacher's review.

### visual-system-9: The skill tree tab is on a different layout system and its stylesheet uses none of the shared tokens
Severity 3 · partly · effort L · step R7
- Verifier: the session block, search, ledger, missions and save code sit on the desk with the map as the only sheet; src/tree-explorer.css has 1 token use against 72 raw font sizes. Pixel percentages were not re-measured.
- Fix: put the tree tab on one sheet like Practice; convert tree-explorer.css to the shared type and space tokens.
- Owner decision: none.

### benchmark-10: XP, streak and the rocket are far down the tree tab and too small to motivate
Severity 3 · confirmed · effort M · step R7
- Verifier: with a 10-skill code #tree-hud starts at y 1276; rocket 64x96; "streak" appears nowhere on the tab. A longer streak was not tested.
- Fix: streak, XP and rocket parts as compact chips where the student already looks; a larger rocket with the next part ghosted and the near goal in words.
- Owner decision: the ledger was made quiet on purpose; game numbers in the header are the owner's call.

### skill-tree-12: The save code is the heaviest box for a new student, and loading one leaves you at the bottom
Severity 4 · confirmed · effort S · step Q4
- Verifier: a new student's code shows at 21.3 px, weight 600; after a load at 1366x768 scrollY is 1604 with focus on #save-note, the map at y 605 and the review box at 2026; the note's bar hangs at x 31 against content at 43.
- Fix: a quiet line until something is earned; after a load the welcome note and review offer above the map with focus there; align the bar.
- Owner decision: hiding the code until the first solve changes when a student can first write it down.

---

## Area: other modes (Regents practice, Find the mistake, Which move, My own problem, word problems)

### other-modes-1: Regents shown-work question: "Next question" is the filled button, "Check my work" is outlined
Severity 2 · confirmed · effort S · step Q12
- Verifier: on an untouched shown-work question #rg-next is btn--primary and #btn-check btn--ghost; at 390 Next is at y 488 above Check at 676. Code: src/app.js:12780, checkLook at 13694.
- Fix: build #rg-next as btn--ghost until the question has full credit; on narrow screens the sheet's action row before #rg-after.
- Owner decision: none.

### other-modes-3: My own problem: a typed story gets a typo tip and no way forward
Severity 2 · confirmed · effort S · step Q1
- Verifier: "A train leaves at 3 pm going 40 mph. When does it get there?" gets the three example forms and "Check for a missing number, sign, or parenthesis."; "find x: 2x = 8" gets "I can't check this kind of line yet." ownNote() prints the engine's tip as is (src/app.js:1133).
- Fix: in ownNote detect a story by shape and show one fixed note ("The checker can't read stories yet. Write the equation from your story...") in both languages; for "find" / "what is" say "Start with Solve, Simplify or Factor."
- Owner decision: none.

### other-modes-4: The problem picker stays open above every mode; on a phone the task starts 700-800 px down
Severity 2 · confirmed · effort S · step Q12
- Verifier: after starting a Find round #pick-fold and #mode-fold stay open; the round's top is at page y 440 (1366) and 711 (390). Code: src/app.js:950 closes the fold only when !mode.
- Fix: close both folds when a round or mode starts and scroll its panel to the top; one quiet "Pick something else" line.
- Owner decision: none.

### other-modes-5: Regents: the open formula sheet stretches a question to 2,400 px and sits in the narrow feedback column
Severity 2 · confirmed · effort S · step Q12
- Verifier: multiple choice page 2,409 px with the sheet 1,379 px tall; on shown work the sheet is inside #feedback, 414 px wide and 1,504 px tall. sheetClosedBelowPx: 600 (src/tree-config.js:337).
- Fix: start the sheet closed at every width (open only in "Like the real day"); draw it full width under the work panel, outside #feedback.
- Owner decision: sheet closed by default on laptops?

### teacher-persona-2: "Find the mistake" cannot start on a new tree, for students or for a teacher's skill link
Severity 2 · confirmed · effort M · step Q13
- Verifier: a new student sees "Find the mistake opens after you practice a skill." with 0 skills; on /?skill=lin-distribute&teacher=1 after solving the link's problem the same message shows. fmOffered needs skillOpenNow(id) (src/app.js:9381). The save-code path, dist/school-teacher.html and the unlock workaround were not checked.
- Fix: offer Find the mistake for the link's skill on ?skill= or with the teacher view on; a ?find=<skill> link; a true empty message that names skills with rounds; the unlock step in both guides until then.
- Owner decision: may a teacher link open a locked skill's rounds for students?

### teacher-persona-3: Projector view enlarges the buttons but not the work the class must read
Severity 2 · confirmed · effort S · step Q13
- Verifier: in projector view the lines stay 17.92 px, the problem 21.33 px; the two buttons grow to 25.6 px; the folds and save box stay visible. src/style.css:1420 scales #find in em while the lines use rem.
- Fix: in .is-projector set the problem, lines, step sentence and choices to at least 2rem, hide the folds, save box and card button, use the full width; the test measures a line's font size.
- Owner decision: none.

### other-modes-2: Regents multiple choice at 1366x768: the page jumps on a pick and "Next question" lands at or below the fold
Severity 3 · partly · effort S · step Q12
- Verifier: a pick moved scrollY from 218 to 57; with the sheet closed Next sat at y 784-828, below the fold. Not reproduced on the phone.
- Fix: hold the panel's height during the redraw (or update in place), then scrollIntoView nearest on the feedback and #rg-nav; a browser check at 1366x768.
- Owner decision: none.

### other-modes-6: Which move comes first?: 19 to 29 presses before any solving, and Next sits above the card
Severity 3 · partly (code read only; the sort could not be opened on a new tree) · effort M · step Q13
- Verifier: ready needs a pick on all ten items (src/which.js:358); Previous / Next sit above the items (src/app.js:9229); "wm-mixed-intro" is printed twice (9280, 9307). The minimum is 19 presses.
- Fix: a filled "Next equation" under the feedback after a pick; the reason question only after a non-recommended pick; mixed practice as soon as passSort picks work; one instruction and one Next in mixed practice.
- Owner decision: may mixed practice open before all ten are sorted?

### other-modes-7: My own problem opens with three places to type, a live empty sheet, and its message far from the box
Severity 3 · confirmed · effort S · step Q13
- Verifier: #own-use is btn--ghost while #btn-check is the enabled primary over an empty sheet titled "Type your own problem above."; #own-msg starts 252 px below the problem box with the steps box between.
- Fix: hide #work until a problem is in use; "Use this problem" filled; #own-msg directly under the problem row; the steps box behind "I already have my steps".
- Owner decision: none.

### other-modes-8: Find the mistake: after a tap on another line, the message is below the fold
Severity 3 · confirmed · effort S · step Q13
- Verifier: #find-msg "Line 1 checks out. Look at the line after it." at window y 779-819 of 768 (1366) and 948-988 of 844 (390). The last screen's repeated sentence was not checked.
- Fix: #find-msg right under the step heading, above the lines; drop the sentence that repeats the heading and print the move once.
- Owner decision: none.

### other-modes-9: Word problem with an inequality: line 1 asks for "An equation with g" right after "an equation" was marked not it
Severity 3 · confirmed · effort S · step Q1
- Verifier: reproduced on word-4; strings at src/strings.js:532 and 2285.
- Fix: placeholder-word becomes "The story as math, with {v}" / "La historia en matemáticas, con {v}".
- Owner decision: none.

### other-modes-10: Each mode has its own frame and its own mark for a choice that was tried
Severity 3 · partly · effort L · step R8
- Verifier: "Part I ·Multiple choice" lacks a space; a tried choice has three different treatments; the word problem's card grows from 704 to 1,040 px; My own problem has no card. Typeface per mode and button weights were not re-measured.
- Fix: one mode frame (card, eyebrow, title, problem style, one action row), one choice-list component, one card width for word problems, the missing space.
- Owner decision: none.

### other-modes-11: Find the mistake: the own-words step cannot be skipped
Severity 3 · confirmed · effort S · step Q13
- Verifier: only "Go on" and "Stop for now"; an empty box answers "Write a few words about line 3 first." find.sayMinWords is 1 (src/steps-config.js:154).
- Fix: a quiet "Skip" beside "Go on" (or sayMinWords 0) and "A few words are enough. Nobody checks this."
- Owner decision: Skip allowed here as on word problems?

### states-feedback-7: Loading a save code succeeds with one small grey line; the code panel says "type it below" with no box below
Severity 3 · confirmed · effort S · step Q4
- Verifier: after a valid code on Practice the only response is a 14 px grey "Welcome back. Your tree is loaded with 10 done skills." while the sheet still shows the flagged sample; the header panel says "type it below" and has no input.
- Fix: a short welcome-back block with skills, XP and streak and two buttons (Start today's session, See my tree); fix the panel's sentence.
- Owner decision: none.

---

## Area: teacher app and teacher tools

### teacher-app-1: Hand-off card and card code leave out the problem the student got stuck on
Severity 2 · confirmed · effort M · step Q15
- Verifier: two solved, a third flagged twice and left: the closed card reads "Finished alone: 2. With help: 0. Recheck on paper another day: none yet. Card code: 9WRM-C"; the stuck problem is only under Details as one run-on line. src/cardcode.js:155 carries no unfinished count; a mistake needs 2 times (src/tree-config.js:433) to be named.
- Fix: "Started, not finished: n" with its mistake on the closed card and in the card code, first when not zero; Details rows as short labelled lines.
- Owner decision: the closed card is capped at five items and the card code has a fixed format; a new field needs the owner and a privacy-review line.

### teacher-app-5: An answer key printed after the sheet is for different problems
Severity 2 · confirmed (code read; the finder's two PDFs show it) · effort S · step Q15
- Evidence: both pickers draw a new random seed on every press and push printed problems to the back (src/app.js:14724, 14797).
- Fix: keep the last sheet of each kind for the visit; the key button prints the key for that sheet; a separate "New problems" button.
- Owner decision: none.

### teacher-app-2: Dashboard's first screen shows almost no data on a Chromebook or a phone
Severity 3 · confirmed · effort M · step R9
- Verifier: #t-body starts at y 506 of 768 (1366) and 767 of 844 (390); the Problems table at 1106 and 1753.
- Fix: one compact top band (class code, a small copy-link button, period buttons), notes in the footer, totals in one row right under it.
- Owner decision: none.

### teacher-app-3: "What to reteach tomorrow" and the warm-up link are hidden behind two different period buttons
Severity 3 · confirmed · effort M · step R9
- Verifier: reteach shows only in "Last 7 days" (src/teacher.js:519); the warm-up box only under "yesterday" (1302-1304); Today shows neither.
- Fix: an always-present "Plan the next class" section after the totals with the two actions, each saying which days it uses.
- Owner decision: none.

### teacher-app-4: On a phone the Problems table cuts off the "Slip that came up most" column
Severity 3 · confirmed · effort S · step Q15
- Verifier: at 390 the wrapper is 326 px wide with 401 px of content.
- Fix: below 30rem stack each problem as lines with CSS, keeping the table markup.
- Owner decision: none.

### teacher-app-6: A teacher must retype a 24-character key on every visit and after every reload
Severity 3 · confirmed · effort S · step Q15
- Verifier: a reload after sign-in shows the sign-in form; both fields have autocomplete="off" and no name (src/teacher.js:1038-1049).
- Fix: autocomplete username / current-password with names so a password manager can save them; optionally keep the signed-in state for the open tab.
- Owner decision: privacy: letting the browser save the key, or sessionStorage, changes what is stored on a shared school machine.

### teacher-app-7: Two overlapping link makers in a very long stack
Severity 3 · confirmed · effort M · step R9
- Verifier: "Make a link to one skill for class" at y 1845 and "Make a link for my class" at 2097, whose first choice is also "One skill". Panel heights with a skill picked were not re-measured.
- Fix: one "Make a link" tool: what should it open, the picker for that choice only, one result box, extras behind "More".
- Owner decision: earlier review rounds asked to keep the one-skill tool apart by name. Confirm the merge.

### teacher-app-8: Print sheets and other tasks need the teacher to edit a web address by hand
Severity 3 · confirmed · effort M · step R9
- Verifier: strings at src/teacher.js:845 ("&teacher=1 added at the end"), :499 ("&from=") and the footer paragraph at src/teacher.html:34.
- Fix: a "Print sheets for this skill" button that builds the address itself, a "Start at problem n" field, a one-line footer with a disclosure.
- Owner decision: a button that opens the student page with the teacher view on touches the rule "never share an address that has teacher=1 in it".

### teacher-app-10: The two-column grid leaves large holes, worst on an empty class
Severity 3 · confirmed · effort S · step R9
- Verifier: on an empty class the totals sit in column 2 with nothing in column 1 and the "No practice counted today yet" panel starts at y 796, below the fold. Rule: src/teacher.css:251.
- Fix: totals in one full-width row in every state; in the empty state the "No practice counted yet" panel first, with the student link in it.
- Owner decision: none.

### teacher-persona-10: Teacher app shows the bare join link first and buries "Read a card code"
Severity 3 · confirmed · effort M · step R9
- Verifier: "Make the link" at y 2705 and "Read a card code" at 2868 of a 3,511 px page; docs/for-teachers.md:93-94 says it is "right under the totals".
- Fix: "Read a card code" right under the totals (or correct the guide); a unit or skill picker beside the join link; this sitting's cards in a list in memory, cleared on Sign out.
- Owner decision: a list of read cards with teacher-typed slip numbers needs a privacy decision even though it is memory only.

### teacher-app-9: A printed dashboard loses its bars, and a heading is split from its table
Severity 4 · confirmed (code read; the finder's PDF shows it) · effort S · step Q15
- Evidence: the bars are background colours (src/teacher.css:57, 62); no print-color-adjust; no break-after on panel headings.
- Fix: print-color-adjust: exact on bars and meters or borders in print; break-after: avoid on panel headings; the count in its own right-aligned column.
- Owner decision: none.

### teacher-app-11: The exit ticket has no line for a name
Severity 4 · confirmed (code read) · effort S · step Q15
- Evidence: each copy is a title, one note and the problems (src/app.js:14835-14840).
- Fix: "Name ____  Date ____" at the top of each copy, English and Spanish; paper only.
- Owner decision: state it in the privacy review?

### teacher-app-12: Small rough edges: a hidden control, an unstyled link, small targets
Severity 4 · confirmed · effort S · step Q15
- Verifier: "Show answers" summary is display: flex with no marker (src/teacher.css:145); the "How these totals are counted" summary is 24 px tall at 390; the Teacher app link is a bare <a> with no style rule (code read).
- Fix: a marker on the summary, the page's ink on the link, min-height 44 px, larger helper text.
- Owner decision: none.

---

## Area: global visual system

### visual-system-1: Screens are 91-97% blank paper; the sheet and every tint sit within 1.14:1 of each other
Severity 2 · confirmed · effort M · step R1
- Verifier: Practice as it opens is 91.2% bare desk and sheet with 1.56% saturated pixels; the check-up card 96.7% and 0.72%. Desk #efebe1 against sheet #fbf9f4 is 1.13:1; --rule on the sheet 1.39:1; the soft tints 1.12 to 1.14:1. No physical Chromebook panel was tested.
- Fix: a visible sheet edge and a desk/sheet difference of at least 1.25:1, one tinted "teacher side" surface, stronger dividers, colour on finished states.
- Owner decision: how far to move from the beige paper look (the centre of complaints 1 and 3).

### visual-system-2: About half of the controls are bare bold grey words with no button shape, underline or icon
Severity 2 · confirmed · effort M · step R2
- Verifier: on the opening Practice screen Not today, Or pick a problem myself, More, Clear, + Add a line, Math keys, What's next?, See an example, Español, Display are transparent, borderless, not underlined, weight 600 grey; hover adds an underline only.
- Fix: outline "What's next?" and "See an example"; quiet actions in the pen colour with a resting underline or icon; bold grey for labels only; a look check that no control equals plain bold body text.
- Owner decision: none.

### visual-system-4: Six type steps in the tokens but many more sizes on screen, with most text at 14 px
Severity 2 · confirmed · effort L · step R1
- Verifier: src/style.css has 295 font-size declarations, 43 distinct, 163 on a token; src/tree-explorer.css 72, 21 distinct, 0 on a token; weights 500 and 800 are declared; the most common style on the opening screen is Atkinson 14/400 grey. The 16-state recount was not repeated.
- Fix: five sizes by role, reading text at 18 px, every font-size on a token with a test in test/tokens.js.
- Owner decision: approve the type scale (one decision with practice-laptop-6 and visual-system-6).

### visual-system-7: Nearly all text is grey and the default pen is nearly black, so colour carries almost no meaning
Severity 2 · confirmed · effort M · step R1
- Verifier: on the opening screen --ink-2 carries 1,612 characters against 326 for --ink; --pen #1e3a6e is 1.36:1 from --ink #23262c. The Brown and Teal ratios were not recomputed.
- Fix: --ink for reading text, --ink-2 for true secondary text only, a visibly blue default pen used for links and quiet buttons, a lightness check for the pens in test/tokens.js.
- Owner decision: change the default pen colour (and replace "Brown").

### states-feedback-4: The loading frame shows the Practice sheet, then swaps to the check-up; the loading bar is unstyled
Severity 2 · confirmed · effort S · step Q10
- Verifier: with math.js held back 6 s the tabs, sheet, a disabled Check and the footer show, and #boot-line is system-ui 16 px black on white; after load the same page shows the check-up only. Code: build.js:66.
- Fix: while loading show only the title and one centred line in the page's own colours; hide tabs, sheet and footer folds until boot decides the first screen; keep role=status.
- Owner decision: none.

### first-run-8: A 240 px empty left rail and half-empty cards make the check-up and session look off-centre
Severity 3 · partly · effort M · step R6
- Verifier: #tree-diag at x 283, width 1040, margin-left 240 px; its buttons end at x 776. The 508 px grid in a 452 px box was not checked.
- Fix: while the check-up or a session has the page drop the 13rem offset and centre one column (about 44 to 46rem for check-up and Learn). Check the grid width claim separately.
- Owner decision: centre the single column, or give the left rail a permanent job.

### first-run-12: Slashed zeros in math and counts differ from what the exam and textbooks print
Severity 3 · confirmed · effort S · step R1
- Verifier: "0 of 14 done", "(0 of 2)" and a typed "0" all show slashed; 19 rules with slashed-zero in src/style.css.
- Fix: remove slashed-zero from math and count rules; keep it only in the save code and class code boxes.
- Owner decision: confirm dropping it (docs/design-direction.md:49 chose it on purpose).

### practice-laptop-6: Too many text sizes and two families in one panel; the Move / Why lines are the smallest, palest text
Severity 3 · confirmed · effort M · step R1
- Verifier: #work with an example open holds 14, 16, 18.4, 20, 21.3 and 37.9 px in two families; Move and Why are 14 px grey; the example's problem (16 px) is smaller than its steps (18.4) and the student's lines (20); "Solve" is Literata and the math Atkinson in one headline.
- Fix: five sizes by role, Move and Why at 16 px in the main ink, the example's math at the student's line size, one face per problem line and per running sentence.
- Owner decision: the type scale and whether any face keeps the serif.

### visual-system-5: Heading size has no link to heading level or importance
Severity 3 · confirmed · effort M · step R2
- Verifier: h1 21.3 px, "Today's session" h2 16 px, the check-up's skill sentence an h4 at 28.4 px; "Which skills did you use?" is 16/600, the size of the body text under it.
- Fix: three heading styles by role mapped onto h2 to h4; one presentation of "Today's session" on both tabs.
- Owner decision: none.

### visual-system-6: The two faces alternate line by line with no rule a reader can see
Severity 3 · confirmed · effort M · step R1
- Verifier: the solved end note switches between Literata and Atkinson eight times in twelve blocks; math inside the check-up heading is Literata while the example below is Atkinson.
- Fix: give the serif one job (the coach's voice only) or drop it; math inside serif sentences in the math face.
- Owner decision: Option A (serif for the coach's voice only) or Option B (one sans throughout).

### visual-system-11: The same button roles are drawn differently in different places
Severity 3 · partly · effort L · step R2
- Verifier: examples confirmed (Check outlined, filled, outlined; quiet buttons at 14/600 and 16/600; three "tried" styles; Regents Next 600 against Check 700). The count of 49 signatures was not repeated.
- Fix: five written button classes (primary, secondary, quiet link, choice, disclosure), one selected style, a browser check on the number of distinct button looks.
- Owner decision: none.

### states-feedback-5: Hover and pressed states are nearly invisible
Severity 3 · partly · effort S · step R2
- Verifier: primary hover goes from rgb(30,58,110) to about rgb(31,56,102); pressed is a 1 px move; quiet buttons show nothing on press.
- Fix: one visible pressed state for all buttons, a visible hover step on the primary, a tap highlight colour for touch.
- Owner decision: none.

### states-feedback-9: Sound starts on, and Display choices are forgotten every visit
Severity 3 · confirmed · effort S · step Q10
- Verifier: StepCheckLookConfig.sound.on is true; no sound button in the header; the panel says "Your choices last until you close this page." Audio was not recorded by the verifier.
- Fix: start sound off (or a one-press mute beside Display) and let the class link carry "sound off".
- Owner decision: storing Display choices in the browser changes rule 4 and the privacy review. Allowed? And does sound start on or off?

### student-persona-7: The win moments are small and grey; the tree shows a wall of zeros
Severity 3 · partly · effort M · step R5
- Verifier: the closing screen has no XP, streak or rocket; "Solved on your own: +10 XP." is 14 px grey at y 887, below the fold; the map is all "0 of n done". The "answer alone: +4 XP" line on a one-line problem was not reproduced.
- Fix: the closing screen, the verdict line and the tree's top get a designed reward; check the one-line-answer XP case before changing any XP rule.
- Owner decision: should a one-line answer on a one-step problem earn full XP (a game rule)?

### visual-system-12: Icons are sparse and uneven
Severity 4 · confirmed · effort M · step R2
- Verifier: "I can do this" has a tick, "Not sure" a question mark, "New to me" nothing visible; Start has an arrow, Check and the hint button none; the speaker is a label-less icon on the left in one place and the right in another; a magnifier marks "look again".
- Fix: decide icon use by role; an icon for "New to me"; one fixed place and a visible word for the speaker; a non-search mark for "look again".
- Owner decision: none.

### benchmark-12: Illustration is switched off everywhere
Severity 4 · confirmed · effort M · step R1 (decision), R5 and R6 (use)
- Verifier: src/style.css:2803 hides .art-slot and the burst, 2806 hides .cele-spark; the closing screen's only image is a grey mini-map. The region-icon rules were not checked.
- Fix: a small set of spot pictures drawn from the product's own tiles, balance, number line and rocket, one per screen, no faces or digits, aria-hidden, in src/look-art.js and the size budget.
- Owner decision: bring pictures back at all? The last redesign removed them on purpose.

---

## Area: wording (English and Spanish)

### spanish-wording-2: The teacher card opens in English on the Spanish page with no Spanish line explaining it
Severity 2 · confirmed · effort S · step Q14
- Verifier: at ?lang=es the card reads "For your teacher Finished alone: 0..." with a Spanish "Cerrar"; hpLangNote() is used only at src/app.js:13929 and 13975; hoCard (8926) sets lang="en".
- Fix: show hp-top-lang ("Lo de abajo está en inglés para tu maestra o maestro.") at the top of the card on a Spanish page.
- Owner decision: none.

### teacher-persona-4: Guides, board lines and the Teacher app name buttons that are not on the page
Severity 2 · confirmed · effort S · step Q14
- Verifier: "Show your teacher" is in docs/tryout-guide.md (1), docs/for-teachers.md (3), docs/trial-teacher-guide.md (1), README.md (7), src/teacher.js (4); the page says "Card for your teacher". save-line and ss-close-code say "type it on the Skill tree tab" while the page opens on the check-up; src/teacher.js:1016 says "They start on problem 1".
- Fix: one name everywhere; the save-code strings say "on the first screen, press I have a save code"; correct the Teacher app's sentence and the Day 5 board line.
- Owner decision: which name wins: "Show your teacher" or "Card for your teacher"?

### skill-tree-7: Skill names are standards language and fill the map, the quest and the session line
Severity 3 · confirmed · effort L · step Q16
- Verifier: 141 names, median 54 characters and 9 words, 50 over 60, longest 104; no short-name field.
- Fix: a short student name per skill for cards and lines; the long name in the drawer.
- Owner decision: 141 short names in two languages need writing and a teacher's review.

### skill-tree-10: "Ground work (grades 6–8)" tells a high-school student their start is middle-school work
Severity 3 · confirmed · effort S · step Q14
- Verifier: src/strings.js:519 and 2272 ("Bases (grados 6–8)").
- Fix: drop the grade band from the student's label; also cut "You're working on this one. Every try helps." after "Working on it." to "Every try helps."
- Owner decision: may the grade band be hidden from students?

### spanish-wording-1: The teacher is "docente" in 8 keys and "maestra o maestro" elsewhere
Severity 3 · confirmed · effort S · step Q14
- Verifier: 8 keys with "docente", 46 with "maestr", some masculine only ("Vista del maestro").
- Fix: one term in every student-facing key.
- Owner decision: which Spanish term for teacher.

### spanish-wording-3: "Save code" has several Spanish names
Severity 3 · confirmed · effort S · step Q14
- Verifier: prs-sum "¿Tienes un código para guardar?" reads as "Do you have a code to save?"; four other names in use.
- Fix: one name ("código de progreso") in every key.
- Owner decision: a Spanish-speaking teacher should confirm the term.

### states-feedback-11: Blocked-library message only says "check your internet"; the coach request has no client-side time limit
Severity 3 · partly · effort S · step Q7 (with robustness-7)
- Verifier: the message reproduced with cdn.jsdelivr.net blocked; serverJson has no timer (code read). The 45 s wait was not run.
- Fix: add "If it keeps happening, tell your teacher: the school network may be blocking it."; the timeout is robustness-7.
- Owner decision: putting math.js inside the page would remove this failure but adds about 172 KB gzipped and changes the "single file plus the math.js script" rule.

### spanish-wording-5: "Desliz" for slip may read as literary
Severity 4 · not-checkable · effort S · not in a step
- Verifier: 26 lines use "desliz"; fixed-n says "errores". Whether the word carries the wrong sense for NY Spanish-speaking teens is a native speaker's call.
- Fix: ask one Spanish-speaking teacher; if changed, mirror the English mistake / slip split.
- Owner decision: word choice.

### spanish-wording-6: "Move" is "movimiento" everywhere and "paso" in door-move
Severity 4 · not-checkable (the one-key mismatch is real) · effort S · step Q14 (door-move only)
- Verifier: 48 uses of "movimiento"; door-move says "El siguiente paso es: {move}." (src/strings.js:2886).
- Fix: door-move becomes "El siguiente movimiento es: {move}."; leave any wider rename to a teacher.
- Owner decision: word choice for the wider rename.

### spanish-wording-7: Skill is "habilidad" everywhere except seven keys that say "destreza"
Severity 4 · partly · effort S · step Q14
- Verifier: seven keys (next-end-skill, core-skills-aria, core-list-aria, mk-intro, mk-skill, mk-pick-skill, mk-none). "Tema" matches the English "Topic" and stays.
- Fix: "habilidad" in the seven keys.
- Owner decision: none.

### spanish-wording-8: The unlock check has two names in one flow, and "ready for a refresh" has two
Severity 4 · confirmed · effort S · step Q14
- Verifier: "preguntas" in unl-offer and unl-title, "revisión" in unl-again, unl-stopped, unl-failed-target, unl-aria; "refrescar" against "repasar"; English mixes "quick check" with the different "Quick check-up".
- Fix: one name per feature in each language.
- Owner decision: none.

### spanish-wording-9: The intro says "el primer paso que no sigue", and lede-core names a button that is not on the page
Severity 4 · confirmed · effort S · step Q14
- Verifier: src/strings.js:1809, 2871; English 1144 says "press Check" while the button is "Check my work".
- Fix: reword the Spanish lede; name the button in full in both languages.
- Owner decision: none.

### spanish-wording-12: Small Spanish polish: mixed quote marks, "toca" vs "presiona", three names for built-in hints, a missing space
Severity 4 · confirmed · effort S · step Q14
- Verifier: 47 "«" and 33 curly quotes in the Spanish block; nx-offer "toca"; three names for built-in hints; "dividir por" and "dividir entre"; "Parte I ·Opción múltiple".
- Fix: one quote style, "presiona", one name for built-in hints, "dividir entre", the space.
- Owner decision: none.

---

## Area: accessibility

### accessibility-7: A main landmark is nested inside the page's main landmark on the Skill tree tab
Severity 3 · confirmed · effort S · step Q11
- Verifier: main#main contains main#te-view (src/tree-explorer.js:842); test/aria/3-world-map.yml records it.
- Fix: build the student-mode view as a div or labelled section; keep main for the stand-alone explorer; re-record the 3-* snapshots on purpose.
- Owner decision: none.

### states-feedback-12: Focus lands on the wrong thing after joining a class and after a mistyped save code
Severity 4 · confirmed (the class half by code only) · effort S · step Q4
- Verifier: after a mistyped code focus moves to #pr-save-note (src/app.js:8260); src/app.js:680 focuses #class-leave after a join.
- Fix: after a join focus the class bar's sentence or line 1; after a code error keep focus in the input with the text selected.
- Owner decision: none.

### accessibility-6: Forced colors: both main tabs are underlined, so the open tab differs by hue only
Severity 4 · confirmed · effort S · step Q11
- Verifier: both tabs have a 3 px bottom border, same weight and text colour (src/style.css:2249-2253).
- Fix: in the forced-colors block the unselected tab's border-bottom-color is Canvas and the selected tab is weight 700.
- Owner decision: none.

### accessibility-8: Two touch targets fall under the app's own 44 px rule
Severity 4 · confirmed · effort S · step Q11
- Verifier: .go-line "Line 9" is 59x26 px; .lost-line buttons 33 px tall.
- Fix: a 44 px hit area for .go-line and min-height 44 px for .lost-line.
- Owner decision: none.

---

## Area: performance and robustness

### robustness-3: The page freezes about 0.8 s (3.6 s on a 4x slower CPU) right after loading, building the check-up plan
Severity 2 · confirmed · effort M · step Q10
- Verifier: unthrottled, one long task of 770 ms and the first card at 1,203 ms; CPU slowed 4 times, 3,596 ms and about 5.0 s. Profile: qcOpenInit 663 ms, quickPlan 599, kindOf 595, analyzeProblem 644. Slow 4G was not tested by the verifier (the finder saw the first card at about 11.1 s).
- Fix: store each check-up item's and bank problem's kind at build time so kindOf does not call the engine; keep "Loading…" until boot() has drawn the first screen; a test on the task length after start.
- Owner decision: none.

### robustness-6: The documented load time is out of date
Severity 3 · partly · effort M · step Q10
- Verifier: docs/page-size.md:15 quotes 6.6 s and a 3 s target, :26 says the waits were not measured again; the page is now 1,114 KB gzipped. The 11 s figure is the finder's.
- Fix: run scripts/load-time.js and update docs/page-size.md; then decide about sending rarely used data as separate cached files from the class server.
- Owner decision: splitting data out of the single file for the class server.

### robustness-8: Opened as a plain file, the page waits on Google Fonts and jsDelivr with no way out
Severity 3 · confirmed · effort S · step Q10
- Verifier: with the fonts stylesheet never answered the page is "Loading… · Cargando…" at 8 s; with math.js never answered, still loading at 16 s with no message. The blocking link is src/shell.html:7. The class server was not tested (it serves both itself).
- Fix: load the font stylesheet without blocking; a watchdog in src/boot.js (about 15 s) that shows the existing "The math checker didn't load" message.
- Owner decision: how will students get the page: only from the class server, or also as a file or Artifact?

### teacher-persona-11: With the AI coach on, one class behind one school address shares 30 coach requests per 5 minutes
Severity 3 · confirmed (code read; no key to run it) · effort S · step Q10
- Verifier: server/index.js:78 (30 per 5 minutes), :210, :435 keyed by address alone; class events are keyed by address and class code (:313).
- Fix: key the coach limit by address and class code, size the default for a class, document COACH_RATE_LIMIT in docs/hosting.md and the 5-codes-an-hour limit in the tryout guide.
- Owner decision: the per-class coach budget (it sets the API cost ceiling).

---

## Duplicates folded into kept findings (22)

None of these was refuted. Each is real and is closed by the finding named.

| Key | Title | Folded into |
|---|---|---|
| practice-laptop-7 | Borderless grey text actions on a sheet that barely differs from the page | visual-system-2 and visual-system-1 |
| practice-phone-11 | After a solve on a phone, 1,100 px of extras follow "Next problem" | practice-laptop-4 (its fix applies at phone width) |
| first-run-2 | Session problem 1 says "press Check my work" before any line or Check exists | session-3 |
| help-5 | "See an example" opens below the fold at 1366x768 | practice-laptop-2 |
| help-11 | Many text styles in the help column | practice-laptop-6 |
| states-feedback-10 | The end of Today's session is a plain heading and a grey diagram | session-5 |
| accessibility-1 | Session's first practice problem names a button that is not on screen | session-3 (its extra fix, a silent feedback pane and a browser check, is carried there) |
| accessibility-4 | Most buttons look like plain grey text | visual-system-2 |
| student-persona-1 | In a session the button I am told to press is below the screen edge | first-run-1 (Check and Finish off screen are carried there) |
| student-persona-9 | Empty left column and blank right pane | first-run-8 |
| student-persona-10 | "Ground work (grades 6–8)" tells a 9th grader where they rank | skill-tree-10 |
| student-persona-11 | A lone slashed 0 with the wavy underline looks crossed out | first-run-12 |
| teacher-persona-5 | First practice problem shows instructions for a sheet that is not on screen | session-3 |
| teacher-persona-6 | The closing screen's main button skips the save code | session-4 |
| robustness-2 | "Next problem" does nothing after the opening sample | states-feedback-1 |
| robustness-5 | During load the student sees an empty worksheet | states-feedback-4 |
| benchmark-1 | Colour carries almost nothing | visual-system-1 and visual-system-7 |
| benchmark-2 | The main action is not stable | visual-system-3, practice-laptop-8, practice-phone-3 (its fix pattern, one action bar whose primary only changes its label, is carried into R2 and Q8) |
| benchmark-4 | The world map is text on blank paper | skill-tree-2 and skill-tree-5 |
| benchmark-5 | Two type voices at the same size | visual-system-6 |
| benchmark-6 | The solve moment looks the same as any other screen | states-feedback-3 |
| benchmark-8 | Wide screens: an empty left column and a mostly empty margin | first-run-8 and practice-laptop-5 |
