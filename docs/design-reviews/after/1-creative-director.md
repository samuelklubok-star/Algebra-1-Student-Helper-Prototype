**Creative director review: the "Marked Work" redesign**

I looked at these AFTER shots (`m2/`), with BEFORE for the same scenario where noted:
- practice: sample, flagged, solved and word problem at 1440; sample, flagged and Display at 390; flagged in dark
- check-up: first card at 1440 and 390, the question at 1440
- tree: map at 1440 and 390 dark, a region at 1440, the drawer at 1440
- the session's Learn step, Find the mistake, Regents, glossary at 390, save code at 390, hand-off at 390
- the teacher sign-in page and dashboard

I did not open the 768 shots, the Spanish shots, or session-closing. I did not run `design-shots.js` myself.

## 1. Verdict

It no longer reads as 2023 AI edtech. It now reads as 2025–26 AI "tasteful editorial": cream paper (#EFEBE1 / #FBF9F4), a serif heading, a navy filled button, hairlines and lots of air. That is today's default look for a model that has been told "make it look less AI". The owner may well feel the same thing again.

What saves it is one screen. On Practice, the flagged line sits on graph paper with the amber band and the wavy mark, and the coach's note sits level with it in the margin. Nobody else looks like that. Everywhere the sheet is missing (check-up, session, Regents, the tree, the teacher pages) the app falls back to generic: a pale box on a beige page.

**The six tests:**
- **Logo test:** with the name covered, Practice is recognisable from the ruled grid and the coral margin rule. The other screens are not. The header (serif name and text links) has no mark at all.
- **Interchangeability:** swap the words on the check-up card, the session's Learn step or the teacher sign-in page and they could belong to any Notion-style product.
- **Five-second:** Practice passes once a line is flagged. With no note (sample state, word problem), the right half of the sheet is empty paper and the eye has nowhere to go. The check-up passes. The tree map fails: the check-up, session, "What the marks mean", search, map, ledger, quest, missions and save code are stacked with equal weight.
- **Removal:** most of the "Today" area can go. It is three rows of controls above the sheet.
- **Craftsmanship** and **coherence** are covered in section 2.

## 2. Strongest criticisms, ranked

**1. The sheet is the idea, but only Practice and Find the mistake have it.**
- The check-up (`checkup-first--1440`), session Learn (`session-learn--1440`) and Regents (`regents--1440`) are plain bordered boxes.
- Those boxes have three different widths and left edges: about 735 px at x=80, 1055 px at x=80, and the Practice sheet at x=320.
- **Fix:** one sheet component with a margin rule and one fixed width and left edge. Every task screen is a page in the same book. The check-up and the Regents question go on ruled paper with numerals hanging in the margin.

**2. The old template signs survive off the main screen.**
- The region climb and drawer (`tree-region--1440`, `tree-drawer--1440--view`) are a grid of boxed cards, each with:
  - a coloured left stripe;
  - icons in tinted squares (±, √, x²);
  - amber "Opens up" chips and a filled "Picked" chip;
  - dashed borders and 11 px wrapped labels.
- "Mission: Locked" is still on 6 regions.
- Other surviving signs:
  - "New to me" uses a sparkle icon, the best-known AI glyph there is (`checkup-first`).
  - The hand-off card's "This visit:" chips (`handoff--390--view`).
  - Coloured left bars on headings: "Quick check-up", "What is it asking?" (`word-problem--1440--view`).
  - The Regents formula sheet is a grid of boxed cards inside a box inside the sheet.
- **Fix:** set the climb as a printed chart. Skill names go in plain text, with a tick or lock mark hanging in the margin. Drop the stripes and the icon squares. Write the state as a word, not a chip. Remove the sparkle. Render the formula sheet as a two-column list with no boxes.

**3. The primary action wanders.**
- In `practice-sample--1440`, "Start today's session" is the only filled button and "Check my work" is outlined. After a flag, Check becomes filled and the session button goes outlined.
- The direction says Check is "the only filled button". The product's verb loses to a promo strip on first load.
- **Fix:** Check my work is always the filled button on Practice. "Today" becomes a one-line quiet link.

**4. The desktop composition leaves big holes.**
- The left "contents" column at 1440 is a single collapsed disclosure ("Or pick a problem myself") over about 1,300 px of empty desk.
- The margin column is empty above the note, with a lone "More ▸" at the top (`practice-sample`, `word-problem`).
- In `practice-flagged--1440`, the note sits about 500 px below the problem title on blank paper.
- **Fix:** build the contents column as promised (kinds as small headings, problems as lines, the current one marked). When nothing is flagged, put the problem's "Today" / hint ladder status in the margin, or narrow the sheet.

**5. The mobile rhythm is loose.**
In `practice-sample--390`:
- Left edges don't line up: the keys sit at 16 px, while "+ Add a line" and "See an example" sit at about 25 px.
- "See an example" wraps onto its own row.
- The speaker icon sits alone on its own row twice.
- The margin rule breaks across the amber band on line 1.

**Fix:** use one 16 px gutter. Put the speaker inline at the end of the title and the note's heading. Keep the margin rule running through the flag band.

**6. The tree page has no hierarchy.**
- `tree-map--1440` runs to 2,216 px with about nine equal sections.
- The ledger's rocket is 40 px of grey line art next to four paragraphs of rules.
- "Today's quest" was meant to join "Today" but is still a separate section.
- The save code is still a full section here, although the header now has "Your code".
- **Fix:** the map first and full-bleed, then the ledger as one line. Move the quest into Today, and the save code behind the header link only.

**7. The Teacher app is half done.**
- The sign-in page still has six blocks; the plan was two tasks.
- The dashboard still has two link makers. The card-code reader sits above the data.
- It does not lead with "Your class link".
- **Fix:** do what the direction says.

**8. Dark mode and the pen picker.**
- In dark, the primary button turns pale periwinkle with dark text (`practice-flagged--1440-dark`, `tree-map--390-dark`). It reads like Material's default rather than ink.
- The Display panel offers a **Red** pen. Red is the teacher's correction colour, and it sits next to a coral margin rule and the "look again" marks.
- **Fix:** a deeper, more saturated pen in dark with light text. Drop red from the pen choices.

**9. Smaller craft points.**
- In the Regents question, the math (y = 2x − 6) is set in Literata. The rule is all math in Atkinson.
- The hanging "1" duplicates "Question 1 of 9".
- The drawer's sticky header clips "Nickname: Open the Hatch" (`tree-drawer--1440--view`).
- The picture tiles keep the old mint and butter colours, the one remaining trace of the "friendly" palette.

## 3. What got clearly better

- **Help sits next to the work.** The note is level with line 9 at 1440. At 390 it follows the lines straight away, compared with the old Feedback card under the sheet.
- **The flagged line is drawn once**, and "look again" is set in italic Literata inside the band.
- **The old signs are gone from the main screens:** numbered yellow circles, pills, tracked eyebrows, the highlighter swoosh, the clip-art stars and plane, and the Nunito/Lexend pair.
- **Typography has a real idea.** Literata is the book and the teacher's voice; Atkinson is the student's hand. The problem is the page's title. The word-problem story set large in Literata is the best type moment in the app.
- **The hint ladder** has a hanging green numeral and a five-dash progress line, with no "HINT 1" chip.
- **The world map at 390** is a calm list grouped by tier.
- **The dashboard** shows its totals as one line of large numerals and its bars in the teacher's green, with no KPI cards.
- **Find the mistake** is the most coherent second screen. Another student's lines are in graphite on the same paper, with "first slip" in the band.

## 4. Where it fell short of its own direction

| Direction says | Built |
|---|---|
| Contents column with kinds and problems | One disclosure |
| "Today": one strip, one line, one button | Three rows: session, Find where I start / Check work, Have a save code? |
| Check my work is the only filled button | Not on first load |
| After a solve, everything else goes under one "More" | Name the skills, Explain, Open it on your tree, More about this problem and Card for your teacher are all visible (`practice-solved`) |
| Tree regions are text on paper; no stripes or chips; text ≥ 0.875rem | The region climb is stripes, chips and small text |
| No coloured edge stripes | Several remain |
| The quest joins "Today" | Still a separate section |
| Save code lives in the header | Still a section on the tree |
| Teacher landing: two tasks | Six blocks |
| Teacher dashboard leads with class link and one link maker | Card reader up top, two link makers |
| All math in Atkinson | Literata in Regents question text |

The direction was right. Practice carries it out; the rest of the app has been recoloured, not re-composed.