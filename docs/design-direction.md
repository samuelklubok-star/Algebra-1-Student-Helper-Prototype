# Design direction: "Trail"

December 2026. This page is the written reference for the look of the student app. It replaces "Marked Work" (the
exercise-book look of PR #158, which itself replaced the "Friendly look"). The steps of the visual rebuild (R1 to R9 in
`docs/next-steps-prompt.md`) build to this page and to the mockup it describes, `docs/design-mockups/c/` (its `NOTE.md`,
the tokens in its `styles.css`, its screenshots). Every color and size named here is a token in `src/style.css`;
`docs/design-system.md` lists each one with its measured contrast, and `test/tokens.js` checks them.

## Why "Marked Work" was replaced

The owner looked at "Marked Work" live and called it abysmal. Asked what was wrong, the owner picked all four:

- **Too plain or empty.** Beige paper, graphite and one hairline: a first screen with almost nothing on it, and nothing
  that said "start here".
- **Layout and spacing.** A wide empty left rail, a margin column that pushed the help far from the line it was about,
  long white gaps under a short problem.
- **Fonts and colors.** A book serif with italics for the coach's voice read as old and quiet; the one blue-black "pen"
  was both the student's ink and every button, so nothing looked pressable.
- **Hard to use.** Buttons were plain words, the next action did not stand out, and the help opened where a student
  on a small screen could not see it.

Three mockups answered those complaints (`docs/design-mockups/`: A "Notebook, warmed up", B "Studio", C "Trail"). C was
chosen (`docs/decisions-made-for-you.md`): the page is full and colorful, the work has a visible path down the lines,
the next action is one obvious button (pinned on a phone), and the help sits right under or beside the flagged line. It
held up at 1366 px and 390 px, in light and in dark. B was the close second and is calmer: its neutral surfaces may be
borrowed where C's lavender gets heavy (none were needed in step R1).

## What must not be lost

What works today stays, whatever the look: the math engine alone decides right and wrong; "look again" is never red and
always has its magnifier, its words and the wavy underline under the exact part; green always has a tick and a word;
every control works by keyboard and has a name in words; status is never shown by color alone; student words stay short
and kind. The mockup is a picture of three states, not a specification of behavior: where it and one of those rules
disagree, the rule wins.

## The idea

The student is always somewhere on a trail, and the screen says where and what the next step is. The work sheet stays
the centre; its line gutter is a trail (a green path through the lines that follow, an amber stop at the first line to
look at, a dashed path through lines not checked yet). The same trail language frames it: a one-line session bar with
its stops, a "You are here" card, a check-up whose progress is a pin walking toward a flag (no numbers), and a skill
tree drawn as a climb with the path so far in solid color.

## The system

### Color

Light and dark values, as the tokens hold them (dark follows the device or the Display panel):

| Role | Token | Light | Dark |
|---|---|---|---|
| The desk behind everything | `--desk` | lavender `#e4e1f5` | `#0e0d22` |
| The sheet and every card | `--sheet` | white | `#232150` |
| The top bar ("night") | `--night` | `#1e1a56` | `#0a0919` |
| Reading text; secondary text; labels | `--ink`, `--ink-2`, `--ink-3` | `#1a1840`, `#514d7a`, `#5a5780` | `#efeefc`, `#bdbae0`, `#a6a3cb` |
| The student's pen (their own lines only) | `--pen` | indigo `#2b22b5` | `#c9c4ff` |
| Go: the one filled action, links, selected | `--go`, `--go-ink`, `--go-soft` | violet `#4a3ae8` | `#a69eff` |
| Follows, done (with a tick and a word) | `--ok`, `--ok-soft` | green `#09704f` | `#5ad6a8` |
| Look again (magnifier, words, wavy line) | `--mark-soft` band, `--mark` mark, `--warn` words | `#ffebc2`, `#a85f00`, `#6f4300` | `#43320b`, `#f2a93b`, `#ffdc92` |
| You are here (position only) | `--here` | pink `#cf2a70` | `#ff82b6` |
| Locked, not checked yet | `--neutral` (= `--ink-3`) | grey-violet | grey-violet |
| The coach's surface | `--warn-soft` | `#fff6e1` | `#2c2410` |
| The teacher's side | `--teacher-soft` | `#e3f0f2` | `#14303a` |
| Pictures only | `--sun`, `--hill-1` to `--hill-3`, `--sky` | | |

Rules:

- **One filled action per screen**, in the go violet. An outlined action has a go edge and go words; a quiet one is go
  words, underlined.
- **Green** means a line follows or a thing is done. **Amber** means "look again" and nothing else: never red, never a
  general highlight, never a tile in a picture. **Pink** is only position: the pin, the current skill and region, "your
  starting point", and the keyboard's place (the focus ring).
- **The pen colors only the student's own lines.** The Display panel's five pens (indigo by default, brown, purple,
  blue, teal) change `--pen`, `--pen-ink` and `--pen-soft` and nothing else; each passes 4.5:1 on the sheet, reads as a
  color and not as the reading ink, and stays 30 degrees of hue from the green, the amber and the pink.
- **The sheet has an edge and a shadow** (`--edge`, `--shadow-1`): the sheet and the desk are 1.28:1 apart, which alone
  would not be enough. Dividers inside the sheet are `--rule`; the boundary of an input is `--rule-strong` (3:1).
- **No beige, no red, no grey-on-grey.** The mockup's values were measured again; four moved a little so every pair
  passes on every surface: the green and the amber mark are a step darker in light, the dark sheet a step lighter, and
  the control border darker.

### Type

Two faces. **Bricolage Grotesque** (600, 700) for headings and names only: page titles, card titles, the name of a
skill, the verb of a problem. **Atkinson Hyperlegible Next** for everything else: reading text, buttons, all math and
the student's lines. No serif and no italics.

Five sizes by role, each a token (`--t-xs` to `--t-xl`; every `font-size` in the stylesheets is one of them):

| Size | Token | Used for |
|---|---|---|
| 14 px | `--t-xs` | labels and status words |
| 16 px | `--t-sm` | buttons, secondary reading |
| 18 px | `--t-md` | reading text and hints |
| 22 px | `--t-lg` | the student's lines, lines of math, card titles |
| 30 px | `--t-xl` | page titles (the problem statement is 26 px, `--t-problem`) |

Atkinson Hyperlegible Next has one zero, drawn with a slash, and no plain alternate. So a 0 in math shows a slash; the
`slashed-zero` setting is asked for only in the save-code and class-code boxes, where it also holds on a fallback face.

### Shape and space

Buttons and chips are pills. Small things have 8 px corners, controls and boxes 14 px, the sheet and cards 22 px
(`--radius-sm`, `--radius`, `--radius-lg`, `--radius-pill`). Three vertical gaps: inside a group, between groups,
between sections (`--gap-1` 8 px, `--gap-2` 16 px, `--gap-3` 24 px). Touch targets are at least 44 px; a written line
is 48 px tall today and 56 px in the mockup (step R3).

### Layout (the mockup; built in steps R3 to R8)

- **1366 x 768:** the dark top bar (60 px) with the tabs as a pill switch; a one-line session bar (56 px); then the
  sheet (about 800 px) and a 440 px right column: the "You are here" card on top, the coach card under it, level with
  the flagged line and tied to it by a short amber connector. Check my work, the flagged line and the whole hint are in
  view with no scrolling. Long help opens as a full-width panel under the check row. There is no left rail.
- **390 x 844:** a two-row top bar, a one-row session bar, the sheet full width, the coach directly under the flagged
  line inside the sheet, Check my work pinned to the bottom of the window.
- **Check-up:** one card under an illustrated trail; the skill and an example on the left, three equal answers on the
  right (stacked on a phone), no filled button.
- **Tree:** a "You are here" strip with the rocket, XP, the streak and one filled "Keep going"; the world map as tier
  rows of real region cards (the roads go); an open region as a climb with tier labels and path lines (solid green =
  walked, pink = where you are, dotted = not yet).

### Pictures

Small original drawings are back: the trail scene on the check-up, the hill card, the rocket. At most one per screen;
never a face, a digit or a word; never inside the sheet; `aria-hidden`; drawn from the picture-only tokens (`--sun`,
the hills, `--sky`) and the pink for a pin or a flag. They are placed in steps R5, R6 and R7. The pictures drawn from
the student's own line (`src/pictures.js`, `src/visuals.js`) are not decoration and keep their rules. A winter look a
student picks in the Display panel (step B) changes no token of Trail: it only adds snow and trees around the page.

### Words

The mockup's own words are sketches. Today's strings stay wherever one exists ("I have a save code", "Not checked
yet", "Start here"); a mockup string is used only for a new element, in English and Spanish, through
`test/wording.js` and `test/readability.js`. The wording rules do not change: about grade 6, at most two sentences a
hint, never "wrong" or "incorrect", lines named by number.

## What step R1 did, and what waits

Step R1 changed tokens and type only: the palette, the roles (the pen and the go violet are now two things), the five
sizes, the faces, the corner and gap tokens, the night top bar, the sheet's edge. The composition was still the old
one: the tabs under the bar, the session as a strip, the coach's notes in the margin column, the tree's world map with
its roads. Those are rebuilt, one screen at a time: controls (R2), the practice sheet (R3), the help ladder
(R4), the solved and closing moments (R5), the check-up and the session (R6), the skill tree (R7), the other modes
(R8), the teacher app (R9).

Step R2 set the controls: five written button looks (primary, secondary, quiet link, choice, disclosure) and no
others, with hover, pressed and tap states; Check my work with one fixed filled look and "Next problem" in its place
after a solve; a calmer opening sample (14 controls in the first window on a laptop, 12 on a phone, with Check pinned
to the bottom of a phone's window); one heading scale; icons by role; "look again" as a mark on an amber disc; the
"Read ... aloud" buttons with their words, always in the same place. `docs/design-system.md`, "Buttons" and "The
opening Practice view", has the rules.

Step R3 rebuilt the practice sheet in the mockup's frame: the tabs as a pill switch in the top bar; the "You are here"
card that leads the opening and shrinks to a one-row strip once a problem is open; a right column on a laptop ("You
are here", "Pick another problem", the coach's card) in place of the left rail; the trail in the line gutter; the
coach's card level with its line and tied to it by an amber connector, or directly under its line on a narrow page;
long help in its own panel under the check row. `docs/design-system.md`, "The opening Practice view" and "The
practice sheet", has the rules, the rule for nine or more lines and for growing hints among them.

Step R4 made the help one ladder per moment: with a line flagged the ladder is the coach's ("See an example" lands on
its example rung and "What's next?" goes quiet); the newest hint is never folded; every rung is "Hint n" and says its
kind in words; the meter says "Hint n of 5" beside larger marks; hint 4's move has its own bold line; the card says
once which help counts; example lines look pressable at rest; pictures are laid out for their box in the page's text
size. `docs/design-system.md`, "The help ladder", has the rules.

Step R5 gave the win moments their shapes: a solved problem is one green band (a larger check, the heading, the
solve's XP as a chip, the skill's pips) with the one filled Next directly under it; a finished skill has its own block
(the Done stamp, its heading, "New skill open" as buttons, a small ledger that adds up, the save code with Copy); the
session's closing screen shows the skill's pips and keeps the save code in a card. `docs/design-system.md`, "Solved,
finished and closing", has the rules.

Step R5b, after a review of R5's screens: after a solve the band follows the work directly and Next is in the window
(the line tools and the help doors move under the end note); a solve that did not count says why beside its pips; a
finished skill's block is the bigger of the two cards, with Next under it; one Next in a session; one look for a save
code; the closing screen's filled button first and inside the first window.

Step R6 gave the check-up, the first run and the session one frame: a centred column of 46rem, one left edge from step
to step, and 16 px on a phone. The first card is the mockup's (the trail with its pin and flag, the example large, "Can
you do this?" over three equal answers, a line that says there are no grades, the save code under it), and every answer
is inside the first window at 1366x768 and 390x844, a graph card's too. One progress component, the trail, serves the
check-up (no numbers), the session's one-row bar (a stop for each problem) and Regents practice, and stays in view. The
lesson names "The idea" and "An example" and draws the picture its idea talks about; the plotting grid has its numbers
and axis names. `docs/design-system.md`, "The check-up, the first run and the session", has the rules.

Where it leaves the mockup, on purpose: the three answers share one tint (the mockup's green, amber and violet discs would
make "I can do this" look like the right answer, and amber is only for "look again"); the column is 46rem, not the
mockup's 64rem, so the check-up and the session have one width; the session's bar shows its stops' names only on the
closing screen, where they fit; a session's sheet has the coach's card under the line, not in a right
column.

Step R7 rebuilt the Skill tree tab (built beside the other steps, ahead of R6): a "You are here" strip over the map
(the rocket with a near goal, XP, today's quest as a chip, one filled button, the check-up's small button, "Next on
your path" as a button); the world map as labelled tier rows of real cards at every width, the start row first, with
no roads; a region as a climb with the path so far beside its rows, its columns kept when the drawer opens and links
drawn for the picked skill only; skill cards drawn for long names with one state, one flag and
one mark; a drawer that leads with the skill's sentence and a short checklist; "Regents ready" on a card with its
button and switches. Where it differs from the mockup: one view at a time (the map, then a region; the mockup showed
both side by side), the start row at the top, no lines at rest, the app's own rocket drawing, and headings on the
heading scale in place of small capital labels. After its design review: one answer to where the student is in every
place, in pink only once something shows it ("Start here today" before that); a drawer whose title and button never
leave the window; a pick that marks and links its direct needs and openings only; names cut between words; white cards,
so green means done; every region from its first row down, like the map; and the rocket as a small filled picture in
the mockup's style. `docs/design-system.md`, "The skill tree tab", has the rules.

Step R8 gave the other ways to practice one frame: Find the mistake, "Which move comes first?", Regents practice, My own
problem, Like terms practice and a word problem's asking steps. Each takes the practice sheet's place, so the left edge
and the width stay when a student goes from one to another, with one label, one title, one problem style, one choice
list and one row of actions with one filled button. A choice that was tried is calm ("Not this one"), and looks the
same everywhere; so does the right one. `docs/design-system.md`, "The other ways to practice", has the rules.

Where it leaves the mockup, on purpose: the mockup drew no other way to practice, so the practice sheet is the model.
They do not take the 46rem column of the check-up and the session, because a student opens them from practice, with
the picker still beside them.

## What the mockup did not test, and each step must

Spanish; Extra large text; forced colors; reduced motion; 320 px, 768 px and 400% zoom; the keyboard walk and the focus
ring; 9 or more lines; long help; a flagged line that is not line 4; the opened Math keys; a solved state; the skill
drawer; a running session; a region with 15 skills and cross-region needs; the on-screen keyboard open on a phone; the
pink "you are here" under simulated color-vision differences (checked for the tokens in `test/tokens.js`: the pink
stays apart from the amber and from every pen; it is weakest against the teal pen under protanopia and against the
green in dark mode under deuteranopia, which is one more reason pink always comes with a pin, a ring or words).
