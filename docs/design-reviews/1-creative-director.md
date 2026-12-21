# Creative Director review (before), condensed faithfully

Evidence is in /tmp/claude-0/s/238035256457/scratchpad/redesign/before/.

## Findings
1. **No composition, only containers.** Everything is the same white card: 16px radius, a soft warm shadow, on a peach
   desk. The stylesheet has 179 border-radius and 55 box-shadow declarations.
   - practice-solved--1440 holds about 14 boxed regions in one 704px column.
   - tree-map--1440 stacks 9 boxes under the map.
2. **The student's work is not the hero.**
   - At 390, line 1 starts at y≈1210 of 2694px.
   - The coach sits in a separate "3 Feedback" card: at 1440, line 1 is at y≈1078 and the coach at y≈1667.
3. **The action hierarchy is upside down.** "Check my work" is an outlined pill, the same as What's next, See an
   example and Add a line. The only filled button is "Start today's session". Everything is a 44px pill, status badges
   included.
4. **AI-template tells:**
   - letter-spaced uppercase eyebrows (ALGEBRA 1 · PROTOTYPE, WHAT YOU JUST PRACTICED, REGENTS PRACTICE · 9 QUESTIONS);
   - the PICTURE / HINT 1 tag pills;
   - teal top-stripe cards;
   - left accent bars (coral, blue);
   - yellow numbered circles;
   - the highlighter swoosh on "Step";
   - clip-art stars and plane;
   - icons in tinted squares.
5. **The type has no voice.**
   - Nunito with Lexend is the "friendly edtech" pairing; Atkinson is for math.
   - The scale is a timid 1.2 ratio.
   - The H1 is bigger than the problem (about 22px) and the lines (about 18px).
   - Bold is everywhere, so weight means nothing.
6. **Widths are inconsistent.**
   - The column is 704px, but the tree and check-up break out to full width with an orphaned header.
   - The Teacher app squeezes tables into 700px at 1440.
7. **Colour means nothing.**
   - Peach, teal, yellow, coral, 11 region colours, and a stray blue.
   - The teal Read-aloud pills are the most saturated things on the sheet.
   - The 5-accent picker makes the brand optional.
8. **The tree is generic gamification.** Doubled dashed rail roads tangle, region cards are 225×125, there's a wall of
   11px "Needs:" captions, and the rocket/XP/streak/quest is dashboard furniture.
9. **Dark mode is only an inversion.**

## Keep
- the graph-paper sheet: grid, coral margin rule, line numbers;
- the wavy underline on the slipped part;
- Atkinson Hyperlegible Next for math (tabular, slashed zero);
- the pictures drawn from the student's own line with "?";
- the dotted glossary underline;
- kind, short wording;
- the save code as a monospace stamp;
- the token and contrast discipline.

## Directions
**A. "Marked Work": the exercise book and the teacher's margin. RECOMMENDED.**
- **Layout:**
  - One sheet; the problem is the title.
  - The numbered lines run down the centre.
  - The coach writes in a right margin level with the flagged line; on phones the note drops under that line.
  - Tools sit in a quiet strip under the sheet.
  - Session progress is a running header ("Learn · Practice · One more · Done").
- **Header:** a slim header with text tabs (underline rule) and language/display as text links.
- **Type:**
  - Literata for headings and the problem, at about a 1.333 scale.
  - Atkinson Hyperlegible Next for UI and all math (drop Lexend and Nunito).
  - Margin notes in Atkinson italic in the note colour.
  - No handwriting fonts.
- **Colour:**
  - paper #FBF9F4, graphite, hairline grid;
  - one "blue pencil" (about #2B4FA8) for the coach and the primary action;
  - green ink plus ✓ for lines that check out;
  - highlighter yellow only behind the line to look at;
  - no region rainbow;
  - shadows only on floating things.
- **Character:** calm, adult, someone reading your work.

**B. "The Booklet": Regents exam paper.**
- Running head, Part I/II, hanging numerals, the tree as a table of contents with dot leaders.
- Source Serif 4, IBM Plex Sans and Plex Mono; rubric red.
- Rejected for the whole app (exam anxiety; red marks clash with the no-"wrong" rule). Borrow hanging numerals and the
  Part I structure for the Regents screen only.

**C. "Trail Map": transit lines and stations.**
- Overpass type, 11 line colours.
- Rejected: it moves the centre of gravity from the written solution to navigation. Borrow a quiet map with single
  hairline roads for the tree.

## Per screen
- **Practice:**
  - Focus: the lines, with the margin note level with the flagged line.
  - Primary: Check my work, the only filled button in the main flow, bound to the sheet's foot.
  - Remove: the 1/2/3 cards, the Feedback card, the intro after the first visit, the "Sample work" yellow banner (make
    it a margin note), the tag pills (use numbered margin notes), and the teal read-aloud pills (make them small ghost
    icon-plus-text). Move "How it works" and "For teachers" to a footer text line.
- **Check-up:**
  - Focus: the skill sentence and its example set large.
  - Primary: "I can do this"; Not sure and New to me as text buttons.
  - Remove the wrapper card, the double border and the width mismatch. Use "Card 1 of 5" instead of the dots.
    (Conflict: the owner asked for no counts; keep the dots.)
- **Tree:**
  - Focus: "You are here" and the next skill.
  - Primary: Start today's session.
  - Remove the region stripes and icon tiles and the doubled roads (use hairlines); fold the rocket/XP/quest into one
    ledger line; remove the tinted search container.
- **Session:**
  - Focus: the current step.
  - Primary: next.
  - Remove the card frame, the stripe and the clip-art. Use a running header.
- **Teacher app:**
  - Focus: "Mistakes that came up most".
  - Primary: the period switch.
  - Layout: high density, about 1100px, two columns, tabular figures, bars in the note colour.
  - Remove the KPI cards (use a one-line summary with big numerals), the topic pills (use a select or list) and the
    pink warning fill.
