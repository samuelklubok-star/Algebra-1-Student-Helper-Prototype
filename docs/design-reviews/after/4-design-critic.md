**Verdict:** only the Practice sheet has been fully redesigned. That screen now passes the logo test: the paper, the margin rule, the serif problem title, the amber band, the wavy underline and the note in the margin level with the flagged line read as one product. Everywhere else the redesign mostly changed colours. The skill tree, the tree's drawer, "Today's session", the Teacher app and a lot of the wording still carry the old kit. A skeptical owner who opens the Skill tree tab will still say "AI-generated".

I looked at about 30 of the 195 after shots (every scenario family at one size or more, three in dark, five in Spanish, both Teacher pages), compared them with the before shots, and grepped `src/strings.js`.

## Findings, worst first

1. **The tree's region view and drawer are the old dashboard kit.** (`tree-region--1440-light-en`, `tree-drawer--1440-light-en--view`)
   - Each skill is a boxed card with a blue left stripe; "Locked" is printed 15 times.
   - "Needs:" sits beside icons in tinted squares (±, √, x²), and there are amber "↑ Opens up" chips, a filled "Picked" tag, dashed borders and heavy navy roads.
   - The drawer puts prerequisite cards inside a striped block, then adds a tinted "Find the mistake" box: cards in cards again.
   - "Nickname: Open the Hatch" is cut off under the drawer's sticky header.
   - **Fix:** each tier as plain lines of text, one margin mark for status, one key line for "Locked" and "Needs" as a sentence. The drawer is text separated by hairlines.

2. **The game layer was not cut back.** (`tree-map--1440`, `checkup-done--1440`)
   - A first visit still shows "0 XP · 0 day streak · 0 freeze days", the rocket with three paragraphs, "Mission: Locked" on 6 of 11 regions, a quest box with "+50 XP" and the XP rules.
   - "Tap a region to climb it. Every region builds on Ground work." is still there. The direction asked to cut the intros and move the XP note to How it works.
   - The world-map roads are still tangled curves, not hairlines.
   - **Fix:** one ledger line ("Next: Add and subtract integers"), with the numbers shown only once they are above zero.

3. **Entry points are still duplicated, and the main verb is still second.** (`practice-sample--1440`, `practice-sample--390-light-es`)
   - Practice stacks four rows before the problem: the session, then "Find where I start · A few quick cards.", then "Check work I already did", then "Have a save code?".
   - The Tree tab repeats the check-up card and the session. The save code lives in three places (the header's "Your code", the Practice disclosure, the tree section).
   - "Start today's session" is the only filled button while "Check my work" is outlined. The direction says "Check my work" is the only filled button on the sheet.
   - "Today" is three rows, not one line, and its Spanish text is cut off with an ellipsis ("uno más po…").

4. **The composition is empty in places.**
   - At 1440 the left contents column is one disclosure ("Or pick a problem myself") floating in about 240 px of nothing. It is not a contents list.
   - `word-problem--1440--view`: the whole margin half of the sheet is blank.
   - `practice-solved--1440--view` still offers "Name the skills", "Done explaining", "Open it on your tree" and "More about this problem" as separate items, instead of one "More".
   - In that same state the XP line says +10 and +12 together, and "Check my work" still shows under "Next problem".

5. **The coach's voice is robotic.**
   - The template "This looks like a slip with {what}." produces "a slip with moving a term over", which is not grammatical.
   - The state is said three times: the in-line tag "look again", the heading "Line 9: look again.", and "Line 9 doesn't follow from line 8."
   - Every AI hint ends with an italic "— coach" signature; in the hints-ai shot it appears three times in a row. It reads as a costume.
   - The AI hints run about 60–70 words in two long sentences.
   - The worked example is set in sans inside a striped block with its own "1. 2. 3." numbering, which does not match the sheet.
   - In Spanish the line says "mira otra vez" but the heading says "vuelve a mirar".

6. **Template signs remain.**
   - A rounded star pill in `session-closing--390-light-es`.
   - "☆ Spotted on the first tap: +3 XP." (`find-picked`).
   - The AI sparkle icon on "New to me" (`checkup-first`).
   - A pin icon on an amber stripe for "Your starting point".
   - Left pen stripes on headings: "Quick check-up", "What is it asking?", the Learn bullets.
   - A stock stepper with radio circles and chevrons (`session-learn`).
   - Chips in the hand-off card ("This visit: 1 check | 1 problem finished | …").
   - Dashed example chips in "My own problem".
   - The Regents formula sheet is bordered tiles in a box on the sheet.
   - The Regents question says its number three ways: "1", "Question 1 of 9" and "9 questions".

7. **"Learn the idea" looks broken.** The labels run straight into their text: "Move Add or subtract signed numbers", "Why Taking away…". Each line also sits in a bordered box with a "?".

8. **The Teacher app was only half done.**
   - Good: the KPI cards became numerals and the bars are green.
   - The landing page still has six stacked white cards plus two policy paragraphs. The direction says two tasks.
   - The dashboard is one column of cards, not two.
   - There are two link makers, and 11 topic buttons in a cloud.
   - The card-code reader sits above "Problems" instead of in a lower section.
   - The table's numbers fall back to a Courier-like monospace.

9. **Dark mode.** (`practice-flagged--1440-dark--view`)
   - Desk and paper are nearly the same value, so the sheet loses its edge.
   - The primary button is a pastel periwinkle, the stock dark-mode indigo, which breaks the "lamplight" idea.
   - **Fix:** a deeper ink-blue fill with paper-coloured text, and paper at least two steps lighter than the desk.

10. **Gimmick check.** There is no fake handwriting and no paper texture, which is good. But italic Literata is now used for captions everywhere: "Sample work with one slip on purpose.", "look again", "See what you found", "first slip", "— coach", "What you just practiced". That is close to costume. Keep the italic for the margin note only. Two more:
    - The Display panel offers a **Red** pen, which clashes with the "a teacher marked this" idea.
    - The speaker icons float in big empty gaps.

## The old review's findings

| # | Finding | Status |
|---|---|---|
| 1 | Work and verdict apart | **Fixed** (margin at 1440, in the flow at 390) |
| 2 | Pills, button looks, Check's weight | **Partly**: pills mostly gone; Check is still secondary in the sample state |
| 3 | AI provenance too loud | **Mostly**: "The problem as a picture." / "El problema como dibujo." remain; "— coach" on every hint |
| 4 | Read aloud loudest | **Fixed** (speaker icons) |
| 5 | Gamification | **Not fixed** |
| 6 | Duplicate entry points | **Partly**: the footer is quieter; the check-up, session and save code are still duplicated |
| 7 | Rainbow world map | **Partly** (short colour rules); the region view is not fixed |
| 8 | Seams | **Partly**: the flagged line is drawn once; new seams: the session and Regents sheets end at 1136 px while the header runs to 1360 px, and the drawer header clips its text |
| 9 | Containers four deep | **Fixed on Practice**, not in the drawer or Regents |
| 10 | Type and decoration | **Mostly** (two faces, no swoosh, no eyebrows, Find on graph paper); star and sparkle icons remain |
| 11 | Brand as a setting | Settled as the pen colour; drop Red |
| 12 | Teacher stock dashboard | **Partly** |

"Nice …" was **not fixed**: 8 in English, 7 "Buen trabajo" and 1 "Bien pensado" remain (`unl-passed`, `nx-done`, `wm-closing`, `wm-mixed-none`, `rv-offer-again`, `cl-why-yes`, `rg-end-practice-none`, `lab-session-soft`; `fb-good` is "Nice reasoning." / "Buen razonamiento."). `qc-done-none` is not fixed.

## Strings to rewrite

| Key | Now | English | Spanish |
|---|---|---|---|
| `look-named` | "This looks like a slip with {what}." | "The slip: {what}." | "El desliz: {what}." |
| — | "Line n doesn't follow from line m" after the `look-t` heading | drop it; the heading already names the line | same |
| `note-look` (ES) | "mira otra vez" | — | "vuelve a mirar" (to match `look-t`) |
| `qc-done-none` | "Your tree is ready. We picked a good place to start." | "Start with: {skill}." | "Empieza con: {skill}." |
| `qc-why-answers` | | "From your answers today." | "Según tus respuestas de hoy." |
| `qc-open-why` | "Let's find a good place to start. There are no grades here." | "A few cards to find where you start." (keep "no grades" once, in How it works) | "Unas tarjetas para ver dónde empiezas." |
| `qc-intro` | "Show what you already know, so you can skip ahead." | cut; the button says it | cut |
| `ex-intro` | "Here's a similar problem, worked correctly:" | "A problem like yours, worked out:" | "Un problema parecido, resuelto:" |
| `nx-done` | "You finished this one. Nice work." | "You finished this one." | "Terminaste este." |
| `cl-why-yes` | "Yes, that is the reason. Nice thinking." | "Yes, that is the reason." | "Sí, esa es la razón." |
| `rv-offer-again` | "Nice work on that problem. Want to try the quick review now?" | "Want a quick review now?" | "¿Quieres un repaso rápido ahora?" |
| `fb-good` | "Nice reasoning." | drop the prefix | drop the prefix |
| `unl-passed`, `wm-closing`, `wm-mixed-none`, `rg-end-practice-none`, `lab-session-soft` (ES) | end in "Nice work." / "Buen trabajo." | drop that sentence; `lab-session-soft` (ES) keeps "Puedes parar aquí o intentar uno más." | same |
| `find-spot-yes` | "You spotted it. The first slip is on line {n}." | "Yes: line {n}." and drop the ☆ XP line | "Sí: la línea {n}." |
| `help-earlier` | "Earlier help (3)" | "Hints 1–{n}" | "Pistas 1–{n}" |
| `vz-of-problem` | "The problem as a picture." | cut; keep it as the picture's accessible label | same |
| `ft-summary` (ES) | "Para maestros" | — | "Para docentes" (to match "Tarjeta para tu docente") |
| `hud-xp-note` | on the tree | move to How it works, as the direction says | same |
| `sign-coach` | under every hint | show once per note, not under each hint | same |