# UX Researcher review (before), condensed faithfully

Scripts and shots are in /tmp/claude-0/s/238035256457/scratchpad/redesign/review-ux/. Run at 1440×900 and 390×844,
with no voice and no AI. Not tested: 768px, a real screen reader, Spanish journeys end to end.

## Findings
1. **Help is far from the line.**
   - lin-5, 11 lines, line 9 flagged: at 1440 the row is at y=1231 and hint 1 at y=2060 (829px; fits in 900 only by
     7px); 887px by hint 4. At 390 the gap is 1,119px and 1,177px, and they never fit on one screen.
   - After Check, scrollY is 1692, so line 9 is 332px above the window: "Let's look at line 9" shows, but not line 9.
   - Between them: Add a line, 9 math keys, Check, What's next?, See an example, the Feedback heading, the verdict, the
     Coach label and a picture. That is 16 tab stops from line 9 to Check at 390, 8 at 1440.
   - The flagged line is drawn twice.
2. **The first-time journey is long.**
   - The check-up took 20 presses over 21 screens (5 "Thanks. On to the next one." with only Next, 5 "Want to try one
     anyway?"), and 66 Tabs by keyboard.
   - Then 7 presses to the first solve: Start, "I read it", own words, "What is it asking?", type, Check, hint, fix,
     Check.
   - The first problem was a word problem behind two asking steps. "Line 1 is done for you" showed with no lines
     visible, and "Feedback: So far, so good" showed before any writing.
   - The done screen leads with "You already know 1 skill… you can skip it", then the starting point, then jargon.
3. **The solved state has about 8 calls to action, two of them "Next"** (`#ss-next` at y=300 and `#ss-next-fb` at
   y=1786), plus Name the skills, explain, Open on your tree, More about this problem, `#us-show`, `#ho-show` and three
   lines of XP sums. That is 33 controls, 41 at 390.
4. **Progress is easy to lose; the save code is buried.**
   - Nothing is stored and there is no beforeunload guard.
   - The new code sits at y=2572 (1440) and y=4352 (390).
   - On the closing screen "Save my progress" is outlined above the filled "Done for today", and `ssClose` doesn't show
     the code (app.js ~10506).
   - The code is 31 characters to type daily. Its typo handling is good.
5. **Returning student:** after a code loads, focus goes to "Welcome back…", then "Check what I already know
   (optional)" sits ABOVE the primary "Start today's session" (below the fold at 390). The Quick review is at the
   bottom. The first session question was a graphing question asking for a typed answer.
6. **The Practice tab is a stack:** 2,162px at 1440, 35 tab stops, 17 before the first line. It holds the session card,
   "Check what I already know (optional)" and "Check work I already did" (contradicting the compulsory check-up), the
   1/2/3 wizard (the "1" vanishes in a session), Show your teacher, How it works, For teachers and the teacher-word
   input.
7. **The tree is a status page:**
   - 2,683px at 1440 and 4,380px at 390 (6,641px with the drawer).
   - On a phone the drawer sheet overlaps the list.
   - The tree card is twice the header width.
   - "Your skill tree" heads the check-up.
   - The focused heading's ring looks like a text box.
8. **Reading level:** raw skill names ("Graph a system of linear inequalities and identify its solution region")
   break the grade-6 target.
9. **Teacher app:**
   - The landing page has 6 H2 tasks and is 2,986px tall; "Make a class code" is 7 Tabs in.
   - The dashboard (2,800px) has three different student links; the pacing link is third, at y=1519.
   - Making the pacing link takes 5 clicks.

## Keep
- the icon plus words per line;
- no target under 24px; no sideways scroll at 390 in EN or ES;
- `button.go-line`;
- focus moving to each new hint, the `#feedback-body` live region and the `aria-describedby` statuses;
- the hint ladder (question, then nudge, then example, then named move), and "Earlier help (3)";
- the check-up's no grades, "New to me" and "Not sure yet";
- one filled button per window;
- the save-code typo checks;
- the session progress line (Learn › Practice › One more on your own › Done) and "Stop for now";
- Spanish parity.

## Recommended structure
- **Primary: the worksheet.**
  - The problem, the lines and the coach's question attached to the flagged line: inline under or beside the row on
    desktop, directly under the row on a phone (pushing later lines down).
  - Check pinned to the sheet.
  - Help, example and What's next as one Help control by the flagged line.
- **Secondary: "Today", one strip per day:**
  - the session, the quest, the Quick review and "Next on your path" merged, with one button;
  - the check-up as the first step of Today for a new student;
  - the region-end line shown inline on the next card instead of its own screen.
- **Tertiary: the map,** visited on purpose. XP, streak, freeze days, rocket and missions go into one compact Progress
  panel.
- **The save code gets a fixed home in the header** ("Your code", tap to show or copy) and is shown automatically on
  "Done for today" and "Stop for now".
- **After a solve:** one primary ("Next problem"), an optional "Explain a step" in place, and everything else under one
  "More". The XP sums become one line.
- **Remove:**
  - the 1/2/3 wizard;
  - "Check what I already know (optional)" right after the compulsory check-up;
  - the duplicate drawn line;
  - the second Next;
  - "Show your teacher" on the sheet (keep it on the closing screen and in a menu);
  - the teacher-word input in the student footer (keep it behind `?teacher=1`).
- **Teacher app:**
  - The landing page has two tasks.
  - The dashboard leads with "Your class link" and one link maker (unit as an option), then totals and reteach.
  - Read a card code and Delete go lower.

## Accessibility risks to avoid
- Status by colour alone.
- The coach as a popover or tooltip. It must stay in reading order after its line, in a live region, with focus on
  each new hint, and never be a trap.
- A sticky header or footer covering the focused line at 390 with the keyboard up.
- Losing the `aria-describedby` statuses, `go-line`, `aria-invalid`, the `role=img` labels or the heading order.
- Motion without the `--dur-*` zeroing; celebration on every solve.
- Targets under 44px or text under 14px (two captions are 12–12.8px now).
- Longer Spanish: wrap, never truncate.
- More tab stops before line 1 (17 today).
- Programmatic focus rings that look like inputs.
