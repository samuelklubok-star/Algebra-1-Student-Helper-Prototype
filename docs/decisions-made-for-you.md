# Decisions I made for you

One line each: what I decided and why. Newest last.

- **The look: mockup C, "Trail".** It answers all four complaints best: the page is full and colorful, the work has a visible path down the lines, the next action is one obvious button (pinned on a phone), and the help sits right under or beside the flagged line. It held up at 1366 px and 390 px in light and dark. B ("Studio") was the close second and is calmer; A ("Notebook, warmed up") kept too much of the look you disliked.
- **Order of work: the visual rebuild (Part 2) goes before the look-independent fixes (Part 1).** You said to start building the look at once, and the look is your main complaint. The one exception is the XP change (D2), which stays before the step that draws the XP ledger (R5).
- **Where the brief and its evidence live: `docs/`.** The brief is `docs/next-steps-prompt.md`; the audit is `docs/quality-audit.md`; the plan is `docs/quality-steps.md`; the three mockups are in `docs/design-mockups/`. Nothing the steps need is outside the repo any more.
- **The mockup screenshots were made smaller.** Each folder keeps 12 shots (1366 px and 390 px, light and dark); the 1366 px ones are at half size and all use 256 colors, and the long "-full" shots and the helper scripts were left out, to keep the repo small (about 3 MB in all). The pages themselves are unchanged, so you can open them and see the real thing.
- **The design documents are rewritten in step R1, not in the docs-only step.** They describe the color tokens, and a test checks the two against each other, so they change in the same pull request.
- **The look questions (12) are answered from mockup C and the safer option:** no serif (Bricolage Grotesque for headings, already installed, so no new dependency); small drawings come back, at most one per screen; the left rail goes; long help opens full width under Check; the tree map becomes rows of cards; XP, streak and rocket show on the tree tab only; the session's closing sentence stays one sentence with no count; the five pen colors stay; the mockup's made-up wording is used only where no string exists today.
- **Step D3 (earlier help) moved to the end of the fix steps.** It changes behavior only and needs just R4 before it.

Decided in the brief, for the steps still to come (each takes effect when its step merges):
- **R2: the first Practice screen aims for at most 14 controls and 110 words.** The earlier "calmer page" step had no number to hold it to.
- **R3: the "You are here" card on Practice shows the skill and "n of 3", not XP or streak.** The calmer of the two; the game numbers stay on the tree tab.
- **R4: one help ladder, and what counts as help does not change.** The lost-line mark shows at rest only on touch screens, so the last redesign's choice stands for mouse users.
- **D2: the XP for fixing a slip is removed; the XP for trying stays.** A slip fixed alone then earns the same 12 XP as a clean solve, never more, and no XP kind is set to zero.
- **R5: no reward comes sooner than the done rule allows.** A first visit sees its progress as pips instead.
- **R7: Regents practice keeps its one way in,** in a card of its own near the top of the tree tab.
- **R9: the two link makers stay apart; no button opens the student page with the teacher view on; no list of read cards.** Each would reverse an earlier rule or keep data about students, so three findings stay partly open for you.
- **Q1: the opening sample stays, and Check never writes a grid line for the student.** The student's work stays the student's.
- **Q2: naming and explaining fold behind one closed line,** but it opens by itself while the explanation is the only thing a skill still needs.
- **Q3: the AI coach's hint is refused when it holds a corrected line,** and a sign slip with negative terms gets no picture. Both are the stricter reading of "never give the answer".
- **A1: the exact answer (10/3) no longer finishes a "Round to …" problem.** It is never flagged; the app says "now round". One switch puts it back.
- **Q4: your outlined Save button stays as you chose.** The closing screen shows the code without a press instead.
- **C: the answer alone stops counting toward "done", behind a switch.** This reverses your December 20–21 choice, so the old counting is one setting away (`progress.answerOnlyCounts`).
- **C: the explanation becomes naming one step on the tree,** an existing feature, in place of any three words.
- **C: a clean session finishes its skill as "done today", and a later day confirms it.** "Done today" still opens the next skills and pays its XP at once, so nothing is delayed or taken away. No link ever carries the save code.
- **Q6: a skipped last question with lines typed is checked.** The engine's verdict on real work is truer than "skipped".
- **Q7: hints stay on screen after an edit, behind a switch.** The verdict and line marks are still withdrawn at the first keystroke.
- **Q9: the check-up's accuracy bars are not lowered.** It may end early only after an answer, never by a skip.
- **Q10: sound starts off, and the AI coach's limit is not raised.** A classroom is the safer default, and the limit sets the cost.
- **Q12: no second way into Regents practice.** `CLAUDE.md` says there is one.
- **Q13: a teacher's link may open a locked skill's "Find the mistake" rounds,** as a teacher's link already opens the teacher's problems.
- **Q14: the card is "Card for your teacher" everywhere,** and Spanish terms follow the teacher's picks in `docs/spanish-terms.md` where filled in. Every changed Spanish string is listed for a Spanish-speaking teacher to read.
- **Q15: the browser is never asked to save the teacher key.** Nothing stored, on a shared machine least of all.
- **Q16: I draft the 141 short skill names in both languages,** marked "not yet read by a teacher", with a switch back to the long names.
- **B: a picked winter look gets two still strips, above the top bar and under the footer.** Without them it would show nothing on a phone, and you asked for a snowy whole page.
- **Steps F and G (per-student records) are not run.** Step E's decision document is written, and they wait for written privacy approval.
- **No dependency is added, in any step.** Where a step seemed to need one, it is noted here and skipped.


- **R1, type sizes: the five sizes of the mockup, exactly (14, 16, 18, 22, 30, and 26 for the problem statement).** Reading text is now 18 px and the student's lines 22 px. Because reading text grew, "Large" and "Extra large" in the Display panel now scale by 112.5% and 125% (were 118.75% and 137.5%), which gives about the same real sizes as before (20 and 22.5 px reading text) and keeps a 320 px phone from overflowing.
- **R1, the slashed zero stays in math, because the face has no other zero.** I removed the `slashed-zero` setting from math and counts and kept it only on the save-code and class-code boxes, as the brief says. But Atkinson Hyperlegible Next has one zero glyph, drawn with a slash, and no plain alternate (I read the font's feature list), so a 0 in math still shows its slash. Finding first-run-12 stays open; closing it would mean a different math face, which is your call.
- **R1, pen colors: all five kept, default is Trail's indigo.** A pen now colors only the student's own lines; buttons and links are always the "go" violet. "Blue-black" is renamed "Indigo" (Índigo). Brown moved to a true brown (#76382d) because the old plum sat on the pink's hue; Teal was darkened (#005356) so it stays apart from the pink under red-blind color vision; Purple and Blue were retuned for the white sheet. All pass 4.5:1 and the hue checks.
- **R1, the keyboard focus ring is the pink, in every pen.** The mockup draws it pink; a ring in the pen's color would vanish on the violet button. Pink still means "where you are": on the trail, or on the keyboard.
- **R1, the number tile in the pictures is now yellow-green, not amber.** Amber means "look again" and nothing else. Blue, green and purple were taken by the other tile kinds, and pink is "you are here".
- **R1, small things that used amber as a general highlight now use the right role:** "your starting point" and "next on your path" are pink (position), the rocket's flame and stars are the sun yellow, quiet side rules are violet or grey.
- **R1, no borrowing from mockup B.** I looked at the tree tab, empty desk and dark mode screenshots; the lavender holds, so C's surfaces are used as designed. Dark mode's sheet is one step lighter than the mockup (#232150) so it clears the brief's 1.25:1 against the desk.
- **R1, the "exercise book" decorations are gone:** the graph-paper ruling, the red margin line and all italics (the new heading face has no italic). Lines keep a plain divider. The trail in the gutter comes with the sheet in R3.
- **R1, the "Ground work" region's color is a dark slate, not the old warm grey-brown.** The warm grey belonged to the beige look. A mid grey-violet could not be told from two other regions under red-green color vision, so it is dark. In dark mode it stays a light warm grey for the same reason.
- **R1, the margin column on Practice is at most 31rem wide (was 32).** With the new text sizes a written line lost its 28rem at Extra large text; one rem from the margin gives it back. The mockup's right column is narrower still.
- **R2, "Check my work" is always the filled button while a problem is open, on the opening view too.** So "Start today's session" in the strip above it is outlined whenever the sheet is on screen (it was filled until the first key). The audit asked which should win; the mockup says Check. Step R3's "You are here" card gives the session its filled Start back.
- **R2, after a solve "Check my work" goes away and "Next problem" sits in its place.** There is nothing left to check, and the next action is where the hand already is. Change any line and Check comes back. The finished problem's notes now sit under that button instead of above it.
- **R2, what waits until the first Check on the opening sample:** each line's delete button, "+ Add a line", "Math keys", "More", "What's next?", the "line 1" shortcut in the heading, and the three links under the sheet ("Find where I start", "Check work I already did", "Have a save code?"; the check-up's first card and the tree tab still offer the save code). "See an example", the hint button and the sample's "Clear" stay. This brings the first screen from 22 controls to 14 on a laptop and from 16 to 12 on a phone. Everything comes back at the first Check or the first key typed in a line, and Enter still adds a line.
- **R2, on a phone "Check my work" is pinned to the bottom of the window.** The target said Check must be inside the first window on a phone, and with the help shown under the lines it never was. This is the simple version; the phone step (Q8) still owns typing with the on-screen keyboard open.
- **R2, "look again" keeps its magnifier, now white on an amber disc.** The brief said both "always has its magnifier" and "a non-search mark". The disc makes it a mark on the line, not a search button, and it matches the mockup.
- **R2, the "Read ... aloud" buttons show their words** ("Read the problem aloud") next to the speaker, always at the left of their own row. I used the words the buttons already had, so nothing a screen reader hears changed and no new text needed translating.
- **R2, headings: section 22 px, box or card 18 px, small 16 px, and 30 px for a sheet's own title.** "Today's session" is now a 22 px heading on both tabs.
- **R2, "New to me" on the check-up card has its sparkle icon back,** so all three answers have one. "I can do this" stays the filled answer until step R6 makes the three equal.
- **R2, two changes to how the older browser checks run, both on purpose:** they open the page with the calm sample off (they press the held-back buttons right away), and a check that presses Check on finished work a second time first re-enters the last line, because that is now the only way a student can check again.
- **R2, a double click on "Check my work" does not skip the solved problem.** "Next problem" now appears exactly where Check was, so the second click of a double click would have pressed it; that click is ignored.
