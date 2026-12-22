# Designer A — "Notebook, warmed up"

## Idea
The student's work is a real exercise book lying open on a coloured desk. Left page: ruled paper with a coral margin line,
the student's lines in blue pen, one mark per line. Across the spiral binding, the right page is the coach's side (lilac tint):
the coach's help is a yellow sticky note taped level with the flagged line, and the amber band of that line runs across the
binding into the note. The teal notebook cover is the header; the two tabs are index tabs sticking out of it.
Colour always means something; nothing is beige-on-beige.

## Type (two families + Atkinson)
- Bricolage Grotesque (500-800): app name, headings, buttons, labels, chips. Friendly, modern, a little quirky.
- Atkinson Hyperlegible Next: all math, the student's lines, the problem, hints and every running sentence.
- Caveat 700: only the coach's pen marks of one to three words ("look again", "At the end"), 24 px or larger.
- Sizes by role: 14 small label / 16 UI / 18 reading / 20 math line / 26 title / 38 display (check-up title). Nothing under 14.

## Palette (light / dark) and roles
- Desk  #CBE0DA / #0B1615: the page behind the book (sheet vs desk 1.3:1 or more).
- Cover and primary  #0F5F5A / #5AD0C3: header, and the ONE filled button per screen.
- Paper #FFFDF6 / #202E30; coach's side #F3F1FC / #232740.
- Student pen #2346B5 / #A9C1FF: the student's lines, links, outlined buttons, "you are here".
- Follows green #1B7A4B / #7CD9A3 (always with a tick and the word).
- Look-again amber: text #8F4B00 / #FFCB6B, mark #C27700 / #F0B040, band #FFEDB8 / #46360F, sticky note #FFF3AE / #3A3312.
- Coach violet #5B3BA6 / #C8B8FF: coach headings, the hint counter and ladder.
- Locked grey #5C6577 on #ECEEF3, dashed border + lock + word. Margin line coral #EE8C80 (decoration only). No red anywhere.

## Layout
- 1366x768: header 64; one strip (session + Start outlined, XP, streak, Pick another problem); the open book: work page 3/5,
  spiral, coach page 2/5. Problem 88 px, lines 48 px each, tools, then Check my work (filled) / What's next? / See an example.
  Coach page: "You are practicing" card with pips, the marks key, then the note starting level with line 4. All in one window.
- 390x844: brand row + tabs, session in one row, the sheet full width, the note directly under line 4 (line 5 after it),
  Check my work pinned in a bottom bar with the math keys button.
- Check-up: one index card on a small stack (the stack is the "more cards" cue), a seed-to-pin trail with no numbers,
  three big answers (one filled), reassurance card and sticky note beside it (under it on a phone).
- Tree: one strip (rocket, XP, streak, Next on your path, filled Practice this skill); world map as tier rows from Top level
  down to Start here, one row per region with ring + "n of m done"; the open region as three tiers of cards bottom-up,
  each card with state word + icon and one "Needs:" line, stems between cards in a column; marks key; save code.

Files: practice.html, checkup.html, tree.html, styles.css (static; gen.js only wrote the three pages once), shots.js, shots/.
Dark theme: add ?theme=dark, or press Display.
