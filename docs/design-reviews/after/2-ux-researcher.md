The redesign fixes the core loop: line 9 and its hint now share one screen at every width. But two header popovers are broken, and most of the old journey problems are still there. I ran everything below myself on `dist/standalone.html` in Chromium, using the old review's selectors and inputs. Scripts and shots are in `/tmp/claude-0/s/238035256457/scratchpad/redesign/after-ux/`. Web fonts were not loaded, so the size-adjusted fallback faces were measured.

## 1. Before and after

| Measure | Before | After |
|---|---|---|
| Line 9 to hint 1 (top to top), 1440 | 829 px | **280 px**, in the margin beside the line; the note's top is level with row 9 (848 / 849) |
| Line 9 to hint 1, 390 | 1,119 px | **476 px** |
| Line 9 to hint 1, 768 (not measured before) | — | 402 px |
| Line 9 to hint 4, 1440 / 390 | 887 / 1,177 | **338 / 534** |
| Line 9 and hint on one screen | 1440: fit by 7 px; 390: never | **Yes at 1440, 768 and 390**, both visible with no scrolling |
| Line 9 on screen after Check | No (332 px above the window) | **Yes** (at 390 the page scrolls so the row is at y=75) |
| Tab stops from line 9 to Check, before the hint | 8 (1440) / 16 (390) | 11 / 19 |
| Real Tab presses from line 9 to Check, after hint 1 | — | 13 / 21; at hint 4: 18 / 26 |
| Tab stops before line 1 (old script) | 17 | **21**; 14 real Tab presses; the new skip link gets there in 1 Tab + Enter |
| Practice page height, 1440 | 2,162 | 1,110 |
| Check-up (struggling student) | 20 presses, 21 screens, 66 Tabs | **the same: 20, 21, 66** |
| End of check-up to first solve | 7 presses (with one slip) | 5 presses (no slip); the same steps |
| Controls on the solved screen | 33 | 34 |
| Teacher landing | 6 tasks, 2,986 px, Make a class 7 Tabs in | 6 tasks, 2,522 px, 7 Tabs |
| Teacher dashboard; the class link maker | 2,800 px; at y=1519, 5 clicks | 2,490 px; at y=1381, 5 clicks |
| Tree with drawer open, 390 | 6,641 px | 6,509 px |
| Sideways scroll at 390 / 768 / 1440, English and Spanish | none | none |

## 2. Regressions and remaining problems, ranked

1. **The Display and "Your code" panels open below the fold (new regression).** Each `.dp` panel's top lands at the window height plus 8 px: y=852 at 390, y=908 at 768 and 1440. Focus stays on the button, so a tap seems to do nothing.
   - Before, Display opened right under its button.
   - The project's own `m2/display--390-light-en.png` shows it, but the index marks it "ok" because the shot is full-page.
   - **Fix:** anchor `.dp` to the masthead (its positioned ancestor is gone, so `top: 100%` is measured against the window). Move focus to the panel's title when it opens.
2. **The check-up is unchanged.** The 5 "Thanks. On to the next one." screens are still there. The direction's "region-end line on the next card" (about 5 presses saved) was not built. The done screen still leads with "You already know 1 skill… you can skip it" under the H2 "Your skill tree". **Fix:** build the merge, and lead with "Your starting point".
3. **The solved state was not simplified.**
   - There are still two "Next" buttons: an outlined one at y≈228 and the filled one at y=1065.
   - "Explain one step" is fully open (a dropdown, a text box and "Done explaining"), not "opens in place".
   - "Name the skills", "Open it on your tree", "More about this problem" and "Card for your teacher" all stay out of a single "More".
   - Check my work, What's next and See an example still show after the solve.

   **Fix:** apply the direction's "After a solve" list as written.
4. **There are more tab stops around the flagged line.**
   - Every row now has a "Delete step n" button, which adds 3 stops.
   - Each glossary word in a hint is a stop: "term", "term", "sign".
   - At 390 the 8 math keys sit between the note and Check.

   **Fix:** show delete only on the focused row (or put it in a row menu), keep math keys behind "Math keys" at 390 as at 1440, and mark at most one glossary word per note.
5. **There are more stops before line 1 (17 → 21).** The strip adds Not today, Find where I start, Check work I already did and the save-code fold. The skip link softens this. **Fix:** move the secondary links after the sheet.
6. **On a phone the note comes after the last line, not after line 9.** The gap grows with every line written after the slip. **Fix:** place the note right under the flagged row below 64rem, as the old review recommended.
7. **The first session problem is unchanged.** It is still a word problem behind two asking steps. "Line 1 is done for you" shows while no lines are visible. "So far, so good / Every step is correct so far" now sits as a margin heading before anything is written. **Fix:** hide the verdict until the first Check, and don't open with a story.
8. **The returning student's screen is unchanged.**
   - "Find where I start" is still above "Start today's session": y=258 vs 450 at 1440, y=299 vs 529 at 390.
   - The Quick review is still at the bottom (y=2290 / 3596).
   - The first question still asks for a typed answer to a graphing problem.
   - The full skill name still shows ("Graph a system of linear inequalities and identify its solution region").
9. **The Teacher app is only partly done.** The landing still has 6 tasks. "Read a card code" is still the second section of the dashboard.
10. **Smaller issues:**
    - "Card for your teacher" still sits under the practice sheet.
    - The caption "Picture from the math checker" is 12.8 px (13.6 at 390), under the 0.875rem minimum.
    - The 390 tree drawer is a sheet over the climb (from y=169) and still uses a "Picked" pill.
    - In Spanish the verdict has no "Línea 9" jump button, while English has one. This is from the tab list only; I didn't look further.

## 3. What improved

- **Help is next to the work.** The note sits in the margin, level with the line at 1440, and line and hint fit one screen everywhere.
- **The flagged line is drawn once,** with the wavy underline on the line itself.
- **The page no longer scrolls past the line after Check.**
- **"Check my work" is the filled button once there is work.**
- **The Practice page is about half the height** at 1440.
- **There is a skip link,** "Skip to my work", straight to line 1.
- **"Your code" is in the header,** with the code and Copy (but see item 1).
- **Focus is visible:** a 3 px pen-colour ring on every control I tabbed through, nothing covered, no trap (focus ends on the page after 30 to 38 stops).
- **Spanish holds up at 390,** with the same distances.
- **The save-code typo handling is kept:** `aria-invalid` and a clear note.
- **Teacher pages are shorter,** and the class link now leads the dashboard.

## 4. Lost functionality or extra steps

Nothing is lost. Each of these was reached and used:

- the hint ladder up to hint 4, with focus moving to each new hint;
- See an example, with "Show an easier one" and "Show a harder one";
- "I get lost here" (it expands);
- What's next;
- the picture in the coach box;
- the tree drawer at 1440 and 390;
- loading a save code from the Practice fold, and showing and copying it from the header;
- Find the mistake (after loading a code: "Here is a student's work");
- Regents practice (9 questions, opened);
- the Display panel (picking dark worked, arrow keys work, Escape returns focus);
- read aloud with a mocked device voice (it speaks with the local voice);
- the glossary card (opens; Escape closes it and returns focus);
- Check work I already did;
- My own problem.

"Explore with pictures" is hidden on these problems, as designed; I didn't test a like-terms problem.

The only extra step is item 1: a scroll before you can see the Display or "Your code" panel.

**Not tested:** a real screen reader, the AI coach turned on, answering Regents questions, the save code on "Stop for now" or "Done for today", the loading and old-browser messages, 320 px, and dark mode beyond the toggle.