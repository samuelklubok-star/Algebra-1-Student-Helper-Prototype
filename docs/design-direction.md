# Design direction: "Marked Work"

December 2026. The owner said the app "looks way too AI-generated". Four independent reviews looked at the app before
any change: a creative director, a UX researcher, a frontend engineer and a design critic. Each worked from the same
195 "before" screenshots (`scripts/design-shots.js`) and their own runs of the app. This page is what they agreed on,
how their disagreements were settled, and the rules the redesign follows. One design owner applies it everywhere.

## What the reviews found (all four, independently)

- **The work and the help are far apart.** The coach's question is in a separate "Feedback" card below the sheet:
  - 418 to 887 px from the flagged line at 1440 px, and 579 to 1,177 px at 390 px (865 px at 320 px with extra-large
    text);
  - at 390 px the line and its hint are never on one screen; after Check the page had scrolled past the line;
  - between them sit 16 tab stops at 390 px and 8 at 1440 px.

  The product's core idea, "the first line that doesn't follow", is about a place on the page, and the layout throws
  that place away.
- **No composition, only containers.** Every surface is the same 16 px rounded white card with a warm shadow, nested
  up to four deep:
  - the stylesheet has 179 border radii, 55 shadows and 45 coloured edge stripes;
  - the Practice screen shows 18 button styles, 12 box styles and 12 font sizes;
  - the CSS is organised by feature (`rg`, `nm`, `ss`, `find`, …), so each feature rebuilt the same card, pill and tag
    by hand.
- **The template signs:**
  - numbered yellow circles (1 Pick a problem, 2 Show your work, 3 Feedback);
  - tracked uppercase eyebrows and tag chips (PICTURE, HINT 1);
  - a highlighter swoosh in the title, clip-art stars and a paper plane, icons in tinted squares;
  - a rainbow of region colours;
  - Nunito and Lexend (the usual "friendly edtech" pair);
  - a pill for every button, tab, status and label.
- **The product's one verb has no priority.** "Check my work" is an outlined pill, exactly like "See an example". A
  teal "Read … aloud" pill is the loudest thing in most blocks.
- **Things are said twice:**
  - the line status as an icon and a pill;
  - the flagged line drawn twice;
  - the check-up offered three ways, right after it was compulsory;
  - "Show your teacher" in three places;
  - two "Next" buttons after a solve;
  - AI and source labels on every hint.
- **The skill tree reads as a dashboard kit:** rocket, XP, streak, freeze days and quest stacked under the map, with
  rail-track roads, "Mission: Locked" on 6 of 11 regions and 12 px captions.
- **The Teacher app is a stock dashboard:** KPI cards, royal-blue bars, a pill filter, six tasks on the landing page.

## What only this product has (keep and build on)

- The ruled graph-paper sheet with a margin rule and line numbers.
- The wavy underline under the exact part of a line that went wrong. Every reviewer named this as the best detail.
- The pictures drawn from the student's own line, with "?" where a value would go.
- Atkinson Hyperlegible Next for math, with tabular figures and a slashed zero.
- The dotted math words you can tap.
- The save code as something you write down.
- The Regents (1)–(4) numbering.
- The honest stances: "There are no grades here", "Nothing is ever taken away".
- What already works: the hint ladder (question, nudge, example, named move), focus moving to each new hint, status
  as an icon plus words, and Spanish parity.

## Three directions, and the choice

| | A. Marked Work | B. The Booklet | C. Trail Map |
|---|---|---|---|
| Idea | An exercise book a teacher has read: the student's lines, the teacher's notes in the margin | The Regents exam booklet: running heads, Part I / II, hanging numerals, contents page | A transit map: regions are lines, skills are stations |
| Centre of gravity | The student's written solution | The exam | The map of 141 skills |
| Density | Medium: ruled, generous lines | High, tabular | Low on the map |
| Type | Literata (the printed book) + Atkinson Hyperlegible Next (the student's hand) | Source Serif + IBM Plex | Overpass |
| Character | Calm, adult, someone is reading your work | Official, serious | Adventurous, game-like |
| Verdict | **Chosen** | Dresses the whole app as the exam these students already struggled with; a red rubric clashes with "never wrong" | Moves attention from line 3 of a solution to navigation |

**A, "Marked Work"** is the only direction whose idea comes from how the product works: a written solution read line
by line, with a note in the margin beside the line it is about. It turns what the app already has (the sheet, the
margin rule, the wavy underline, the pictures) into the system, instead of decoration.
- From B, Regents practice keeps hanging question numerals and the "Part I / Part II" running head.
- From C, the skill tree keeps one quiet idea: hairline roads on a printed chart.

## How disagreements were settled

- **The check-up's progress.** The creative director wanted "Card 1 of 5". The owner asked for no counts (December
  20), so the dots stay, drawn as five small ruled marks.
- **The accent picker.** The critic wanted it dropped, because the brand should not be a setting. The owner's Display
  panel is a feature, so it stays but means one thing: **the colour of the student's own pen**. Paper, graphite, the
  teacher's green and the amber highlighter never change. Each pen ink must stay clearly apart from the marking green
  and the amber (`test/tokens.js` checks the hue distance).
- **XP, streak, rocket, quest.** The owner asked for the game layer back (December), so it stays. It moves into one
  quiet "Progress" ledger on the tree (a line of numbers and the rocket drawing at a smaller size), and today's quest
  joins "Today".
- **AI labels.** The rule that AI output is marked stays honest, at a lower volume. The coach's note is signed in the
  margin with a small "coach" or "checker" mark, and the full sentence ("Written by the AI coach and checked so it
  doesn't give the answer") is its accessible description. The teacher view keeps the source column.
- **Fonts and tests.** New faces load from Google Fonts like today; no new package (adding one needs the owner).
  - Tests measure fallback faces as they already do for two of today's three.
  - The fallbacks get `size-adjust` so text doesn't jump when a face loads.
- **"Read aloud".** Each one becomes a small speaker button. Its accessible name keeps the exact words it has now
  ("Read hint 1 aloud"), so screen-reader users and the snapshots hear the same thing. Only its look changes.
- **The teacher word box** stays in the student footer, because a Claude Artifact can't take `?teacher=1`. It sits in a
  quieter footer line, not a card.

## The system

### Composition

- **The sheet is the page.** On a phone there is no card around it: paper to the edges, with a margin rule. On wider
  screens the sheet sits on the desk as one sheet of paper, never a card inside a card.
- **Practice, 64rem and wider:** three zones, with unequal weight.
  - A narrow **contents** column on the left: the problem picker as a book's contents. Kinds are set as small headings,
    problems as lines, and the current one marked in the margin.
  - The **sheet** in the middle, holding:
    - the problem as the page's title, large, in Literata;
    - the numbered lines, ruled;
    - under them, one row of line tools (Add a line, Math keys, Help);
    - **Check my work**, the only filled button.
  - The **margin** on the right: the coach's note sits level with the flagged line.
    - `src/app.js` `marginPlace()` sets `--flag-y` from the flagged row's position after each render (and on resize,
      fonts loaded and a ResizeObserver), with `--work-min` keeping the paper long enough for the whole note.
    - The lines column is narrow (algebra lines are short) and the margin takes the rest, so a note reads at about 55
      to 65 characters a line.
    - When the work is finished (no flagged or unreadable line) the note leaves the margin and runs as an end note
      under the sheet, across the lines and the margin, in two columns.
    - Never use CSS `order`.
- **`#feedback` lives inside `#work`, right after the lines, at every width** (decided after milestone 1; the first
  plan kept the two as siblings from 64rem). The whole section moved in `src/shell.html`, id, h2, label and live
  region included, before the line tools and Check. Why one place at every width:
  - the Tab order is the same everywhere: the flagged line, then its note (its hint button), then the tools, then Check;
  - the live region is never moved by script (moving it at a breakpoint could read it again);
  - from 64rem the note is drawn in the margin by position alone, so where it shows never changes where it is.
- **Practice, under 64rem:** one column.
  - The picker becomes a "Problems" disclosure above the sheet.
  - The note follows the lines in the page's flow, hung off the margin rule.
- **The flagged line is drawn once.** Put a mirror layer behind the line's input (same font, padding and letter
  positions, `aria-hidden`) to carry the wavy underline under the exact characters, with the input's text over it. The
  screen-reader words that name the part stay as they are. If the mirror can't line up at every text size, keep the
  second drawn line, styled as the teacher's correction under the line.
- **"Today", one strip** at the top of the sheet: today's session, the quest, the Quick review and "Next on your path"
  in one line with one button. The existing hooks (`#ss-box`, `#rv-box`, …) stay; they render into the strip. For a
  new student the check-up is "Today"'s first step.
- **After a solve:**
  - one primary, "Next problem";
  - "Explain a step" opens in place;
  - naming the skills, "Open it on your tree", the teacher card and "More about this problem" go under one "More";
  - one line of XP, not three;
  - no second "Next".
- **The skill tree** is a printed course chart.
  - Regions are blocks of text on paper with a thin rule in the region's muted ink, not filled cards. The colours stay
    (they are wayfinding and are tested apart) but appear only as a short rule and the progress tick.
  - Roads are single hairlines.
  - "You are here" is a margin mark.
  - Text is never under 0.875rem.
  - The Progress ledger sits under the chart.
  - The drawer is the margin of the chart on desktop, and a full sheet on phones that doesn't overlap a visible list.
- **The check-up** is one card on the sheet, not a card in a card. Its heading is "Quick check-up", never "Your skill
  tree". The region-end line shows on the next card instead of a separate screen with only "Next", which saves about
  five presses.
- **The save code has a home in the header:** "Your code" opens it (show and Copy), once there is something to keep.
  The session's closing keeps its own "Save my progress"; showing the code by itself on "Stop for now" is planned,
  not built.
- **The Teacher app:**
  - The landing page has two tasks: Sign in, or Make a class.
  - The dashboard is about 70rem wide in two columns. It leads with "Your class link" and one link maker (unit as an
    option), then "Mistakes that came up most", then the totals.
  - Totals are one line of large tabular numerals, not KPI cards.
  - Bars are drawn in the teacher's green.
  - Repeated "None" rows become "—".
  - The card code reader and Delete go to a lower section.

### Typography

- **Two families:**
  - **Literata**: problems, headings and the coach's notes (the printed book and the teacher's voice).
  - **Atkinson Hyperlegible Next**: the student's lines, all math, and interface text.
  - Nunito and Lexend go.
- **Scale:** a 1.25 ratio on small screens and 1.333 from 64rem.
  - The problem title is the largest text on the Practice page, never the app's name.
  - The student's lines are at least 1.25rem.
- **Weight carries meaning:** 400 for reading, 600 for labels, 700 only for the primary action and the problem. No
  letter-spaced uppercase.
- **Margin notes and hint numbers** are hanging numerals in Literata, not chips.
- **Sizes are in rem everywhere** (the Display panel's text sizes depend on it), with a 0.875rem minimum.

### Colour

| Role | Light (start values; tune to pass `test/tokens.js`) | Meaning |
|---|---|---|
| Paper | `#FBF9F4` | The sheet and the page |
| Desk | `#EFEBE1` | Behind the sheet on wide screens |
| Rule / grid | `#E4DED0` | Ruling, hairlines |
| Graphite | `#23262C` / `#4B4F57` / `#62666E` | Text, quieter text |
| Pen (accent) | blue-black `#1E3A6E` (default) | The student's own lines and the primary action. Display changes only this |
| Teacher's green | `#2E6B4A` | Ticks on lines that follow, the coach's notes, the teacher bars |
| Highlighter | amber `#F2C94C` (fill), `#8A5A00` (text) | "Look again": the wavy underline and the band behind the line |
| Margin rule | `#D98C7A` | The exercise book's margin line, decoration only |

- No other colours, except the tile kinds of the pictures and the regions' muted inks.
- Teachers commonly mark in green so marks read as help, not judgement. That is why ticks and notes share it: the
  marks on the page are all the teacher's.
- **Dark ("lamplight"):** a warm charcoal desk, the paper a step lighter, light graphite ink, a softer grid, and the
  same roles. It is not an inversion.
- **Contrast:** 4.5:1 for text and 3:1 for marks and borders in every pen × theme combination. Forced colours map the
  marks to system colours.

### Shape, space and components

- **Corners:** 4 px for controls and 0 for the sheet. Shadows appear only on things that float (the drawer, the
  glossary card, the Display panel, the save code card).
- **One button family:**
  - primary: filled pen ink, one per screen;
  - secondary: an outlined 1 px rule;
  - quiet: text with an underline on hover and focus.
  - No pills.
  - The height stays at least 44 px.
- **One status mark per line:** in the margin, a tick (follows), the amber mark (look again), or nothing (not checked
  yet). The words stay in the line's accessible description. No pill per line.
- **One disclosure, one surface, one tag** style. Build them as shared classes and point the existing feature
  selectors at them, rather than renaming hooks.
- **Spacing:** a 4 px base, with lines on an 8 px rhythm. Related things are close, unrelated things far apart, never
  the same gap everywhere.

### Icons and decoration

- Keep the one line-icon family (`src/look-icons.js`). Use an icon only where it carries meaning beside the word: the
  speaker, the tick, the look-again mark, the disclosure arrow.
- No clip-art. A finished skill gets one mark: a stamped "Done" in the margin, once per skill per visit.

### Motion

- A margin note slides in 8 px from the margin as it fades (`--dur` about 160 ms).
- A tick draws its stroke on Check.
- The hint ladder's progress fills.
- All of it sits on the `--dur-*` tokens, which drop to 0 under reduced motion.
- No entry animation on things the tests measure mid-motion. Wait for the state.

### Words

The voice is a good teacher's margin: short, specific, and it names the line. No chatbot warmth ("Ready when you
are"), no "Nice …" before the fact, no repeated reassurance. The wording rules still hold: grade 6, at most two
sentences, never "wrong", lines named by number. Specific changes, English and Spanish together:
- **The tagline:** cut. The first-visit explanation lives in "How it works".
- **"Let's look at line {n} together"** → "Line {n}: look again." (plus the slip's name, as the engine gives it).
- **"Check what I already know (optional)" + "A few quick cards. Skip it if you like."** → "Find where I start" (shown
  only when the check-up wasn't done this visit).
- **The check-up's "Work it out on paper. Then type your answer here."** → "Type just the answer."
- **The sample note** → "Sample work with one slip on purpose.", with a visible "Clear".
- **The tree's intro paragraphs** → cut.
- **The XP explanation** → moves to How it works.
- **"Muéstraselo a tu maestra o maestro"** → "Tarjeta para tu docente"; English "Card for your teacher".
- **The check-up's done screen** leads with the starting point ("Start with: {skill}.").

## Not in this redesign

- Skill names come from the skill map, and some are above a grade 6 reading level ("Graph a system of linear
  inequalities and identify its solution region"). Shorter student names are a content change for the map, listed for
  the owner.
- The page's load time (6.6 s on slow 4G) is about data size, not CSS. It is unchanged here.
