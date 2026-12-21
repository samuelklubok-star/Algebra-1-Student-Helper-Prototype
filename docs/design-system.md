# Design system: "Marked Work"

The reference for every color, size and component on the student pages (`dist/standalone.html`, the Claude Artifact
`dist/algebra-step-checker.html`, and the skill tree drawn by `src/tree-explorer*.js` in student mode). The teacher page
uses the same stylesheet and stays English only. The direction, and how it was chosen, is `docs/design-direction.md`.

**Who it is for.** Teenagers (15 to 18) who have taken Algebra 1 before and did not pass. The look is an exercise book a
teacher has read: calm and adult, never childish. The student's own lines are written in their pen on ruled graph paper
with a margin rule; the teacher's marks (a tick on a line that follows, the coach's notes in the margin) are in green;
the line to look at again gets the amber highlighter and a wavy underline under the exact part. Paper and graphite carry
everything else. There is no mascot, no clip-art and no character.

**Where the tokens live.** Every color is a custom property, declared only in these token blocks:

- `src/style.css`: the page tokens (`:root`), the dark blocks, the accents, `prefers-contrast: more`, `prefers-reduced-motion`.
- `src/pictures.css`: the tile kinds of the pictures.
- `src/tree-explorer.css`: the 11 region colors of the skill tree, the roads, the phone drawer's shadow.

No rule anywhere else writes a hex, `rgb()` or `hsl()` color: it uses a token (`test/tokens.js` fails otherwise). A new
role gets a new token here, with a light and a dark value, and a row in this doc.

**Themes.** Light is the default. Dark follows the device (`@media (prefers-color-scheme: dark)` on
`:root:not([data-theme="light"])`) and `data-theme="dark"` on `<html>` forces it; `data-theme="light"` forces light.
The media block and the `[data-theme="dark"]` block hold the same values in the same order (checked). Dark is
"lamplight", not an inversion: a warm charcoal desk, the paper a step lighter, light graphite ink, a softer grid.

**Pens (the Display panel's "Pen color").** `data-accent` on `<html>` is the colour of the student's own pen: blue-black
is the default (no attribute, or the slot's old id `teal`), then `coral` = brown (a plum-brown ink since the second pass: red is the teacher's colour), `violet` = purple, `blue` = blue, `green` =
teal ink (the ids are kept as hooks). A pen changes only `--pen`, `--pen-ink`, `--pen-soft`, and `--focus` through
`--pen`: paper, graphite, the teacher's green, the highlighter, picture colors and region colors never change. Each pen
stays at least 30 degrees of OKLCH hue from the green and the amber (checked). Each pen has a light and a dark set; the
dark set's selectors carry one more attribute so it wins in dark mode. The Display panel sets `data-accent` (and
`data-theme`, `data-text`) for the visit only ("Display settings" below).

**Device settings, followed by default.**

- `prefers-contrast: more`: `--rule` becomes a 3:1 border, `--ink-2` and `--ink-3` reach 7:1.
- `forced-colors: active`: every component keeps its own forced-colors rules (system colors `Canvas`, `CanvasText`,
  `Highlight`, `GrayText`); SVG parts are mapped by hand because browsers do not recolor SVG. Status still shows by icon
  and words.
- `prefers-reduced-motion: reduce`: every `--dur-*` token is `0ms`, and every animation shows its end state at once.

**How it is checked.** `scripts/design-tokens.js` parses the blocks and does the math (WCAG 2 contrast, HSL and OKLCH hue,
CIEDE2000, color vision simulation). `test/tokens.js` (in `npm test`) checks every pair below and fails while the generated
part of this doc is out of date: after changing a token, run `node scripts/design-tokens.js --md`. The browser tests
(`test/e2e.js`) and `test/pictures.js` check the computed colors on the page as well.

## Color roles

- **Desk and sheet.** `--desk` is the page: a warm off-white with a faint peach tint (`#fff7ef`). `--sheet` is every card
  and panel: white, with `--shadow-1`. Not cream-and-terracotta: the desk is barely tinted, the accents are bright.
- **Ink.** `--ink` is warm near-black; `--ink-2` and `--ink-3` are softer, and each clears 4.5:1 on the desk, the sheet and
  every soft tint it can sit on (`--pen-soft` in every accent, `--mark-soft`, `--ok-soft`, `--warn-soft`, `--neutral-soft`,
  `--celebrate-soft`, every region's soft fill). Every placeholder in a box is `--ink-3` at full strength (`input::placeholder, textarea::placeholder`,
  never faded and never the browser's grey; the `look-display` browser checks measure it on every box in light and dark).
- **The pen** (`--pen`, teal by default) is the main action: filled buttons, links, the selected thing, and the focus ring
  (`--focus`). `--pen-ink` is text on a filled pen button. `--pen-soft` is its tint (hover, selected rows, tinted boxes).
  The pen clears 4.5:1 on the sheet and the desk, so it also works as link text.
- **The highlighter** (`--mark`, sunny yellow) marks things; text on it is `--on-mark` (dark in light and dark mode, since
  the yellow stays light). `--mark-soft` is the soft highlight behind example notes and the heading underline.
- **Coral** (`--celebrate`) is for decoration and celebration only, never a status: a solved problem's small burst, a
  finished skill's moment, an illustration's warm shape. Text on it is `--on-celebrate` (dark).
- **Status** is separate from the accent and never shown by color alone (each status has its icon and its words):
  - `--ok` green, "Checks out": icon, words, badge edge; `--ok-soft` badge fill.
  - `--warn` berry plum, "Look again": icon, words, badge edge; `--warn-soft` badge fill. It reads as a calm "let's look
    together", not an alarm. Why plum and not amber-brown: plum is about 40 degrees of hue from the coral (amber-brown
    would be under 30), it stays well apart from the green "checks out" under red-green color vision differences (amber
    and green both turn olive there), and it is far from the yellow highlighter. There is no red anywhere in status.
  - `--neutral` (the softest ink) "Not checked yet"; `--neutral-soft` its badge fill.
- **Notebook details.** `--grid` (graph-paper squares) and `--margin-rule` (the coral margin line) are softer than before
  and purely decorative.
- **Borders.** `--rule` is a decorative hairline: cards, panels, dividers, list rows, the edges of tinted boxes. It is never
  the only thing that shows where a control is, so it does not need 3:1 (a card's edge is also its shadow and its fill).
  `--rule-strong` (3:1 on the sheet and the desk) is for borders that are a control's boundary: the outlined secondary
  button now, and text inputs and selects in step 3. Under `prefers-contrast: more`, `--rule` itself reaches 3:1.
- **Region colors** (skill tree): one strong color (borders, icons, lit marks; 3:1 on the sheet, the desk and its own soft
  fill) and one soft fill (under text) per region. A region icon's words ("±", "1,2,3") are text, so they are `--ink`
  on the soft fill (4.5:1), with the strong color on the icon's border. Each region also shows its name and its icon, so color is never the
  only signal. **Tile kinds** (pictures): one face and one edge per kind (x², x, 1, other); a negative tile has the same
  colors as a positive one and shows its sign by stripes and a minus sign. Both sets stay apart from each other with
  typical color vision and under simulated protanopia, deuteranopia and tritanopia (table below).

<!-- tokens:start (generated by node scripts/design-tokens.js --md; do not edit by hand) -->
### Color tokens

Light is the default; dark follows `prefers-color-scheme: dark` unless `data-theme="light"`, or `data-theme="dark"` on `<html>`. Contrast is each token against the background it sits on (WCAG 2 ratio).

| Token | Role | Light | Dark | Contrast (light / dark) |
|---|---|---|---|---|
| `--desk` | The desk behind the sheet on a wide screen (warm grey; warm charcoal in dark) | `#efebe1` | `#141311` | a background |
| `--sheet` | The paper: the sheet, and on a phone the whole page | `#fbf9f4` | `#2b2925` | 1.13 / 1.28 on `--desk` |
| `--grid` | The ruling: graph-paper lines on the sheet (decorative) | `#e4ded0` | `#3b3731` | 1.27 / 1.23 on `--sheet` |
| `--margin-rule` | The exercise book's margin line (decorative) | `#d98c7a` | `#8a5547` | 2.50 / 2.40 on `--sheet` |
| `--ink` | Graphite: main text | `#23262c` | `#eee8dc` | 14.41 / 11.90 on `--sheet` |
| `--ink-2` | Softer text: ledes, notes, secondary labels | `#4b4f57` | `#d1cabb` | 7.81 / 8.90 on `--sheet` |
| `--ink-3` | Softest text: line numbers, small notes, tags (still 4.5:1) | `#5d6169` | `#aea797` | 5.91 / 6.07 on `--sheet` |
| `--pen` | The student's own pen: their lines, the one filled button, selected things (the Display panel's pen colour) | `#1e3a6e` | `#a9c0ec` | 10.58 / 7.91 on `--sheet` |
| `--pen-ink` | Text on the filled pen button (changes with the pen) | `#ffffff` | `#1b1a17` | 11.14 / 9.48 on `--pen` |
| `--pen-soft` | Soft tint of the pen: hover, the line being written, the current problem (changes with the pen) | `#e7ebf2` | `#2b3140` | a background |
| `--focus` | Keyboard focus ring, 3 px (= the pen) | `var(--pen)` (#1e3a6e) | `#a9c0ec` | 10.58 / 7.91 on `--sheet` |
| `--mark` | The amber highlighter: the look-again mark in the margin | `#f2c94c` | `#f2c94c` | a background |
| `--mark-soft` | The highlighter band behind the line to look at again | `#f9ecc4` | `#433820` | a background |
| `--on-mark` | Graphite on the amber highlighter | `#23262c` | `#23262c` | 9.56 / 9.56 on `--mark` |
| `--celebrate` | The "Done" stamp (the teacher's green): decoration, never a status by itself | `#2e6b4a` | `#8fcda6` | 6.01 / 7.92 on `--sheet` |
| `--celebrate-soft` | Soft green: behind a stamp | `#e3ede5` | `#24342a` | a background |
| `--on-celebrate` | Text on the stamp's green | `#ffffff` | `#1b1a17` | 6.33 / 9.49 on `--celebrate` |
| `--ok` | The teacher's green: the tick on a line that checks out, the coach's notes | `#2e6b4a` | `#8fcda6` | 6.01 / 7.92 on `--sheet` |
| `--ok-soft` | Soft green: a solved problem's note | `#e3ede5` | `#24342a` | a background |
| `--warn` | Look again: the highlighter's amber ink (never red): the mark, its words | `#835400` | `#efc15e` | 6.17 / 8.61 on `--sheet` |
| `--warn-soft` | Soft amber: an unreadable line | `#f9ecc4` | `#433820` | a background |
| `--neutral` | Status "not checked yet": icon and words | `var(--ink-3)` (#5d6169) | `#aea797` | 5.91 / 6.07 on `--sheet` |
| `--neutral-soft` | Soft paper grey: quiet fills | `#ece8de` | `#33302b` | a background |
| `--rule` | Hairlines: rules between parts, the sheet's edge (decorative: never the only boundary of a control) | `#dcd5c5` | `#403b34` | 1.39 / 1.31 on `--sheet` |
| `--rule-strong` | Borders that are the boundary of a control: outlined buttons, inputs (3:1) | `#827c70` | `#8d8678` | 3.94 / 4.02 on `--sheet` |
| `--swatch-teal` | The Display panel's blue-black pen dot: that pen's ink (beside the word "Blue-black") | `#1e3a6e` | `#a9c0ec` | 10.58 / 7.91 on `--sheet` |
| `--swatch-coral` | The Display panel's brown pen dot: that pen's ink (beside the word "Brown"; the accent id stays coral) | `#5d3f4a` | `#d9b0c0` | 8.77 / 7.55 on `--sheet` |
| `--swatch-violet` | The Display panel's purple pen dot: that pen's ink (beside the word "Purple") | `#57399a` | `#c6b2f2` | 8.12 / 7.64 on `--sheet` |
| `--swatch-blue` | The Display panel's blue pen dot: that pen's ink (beside the word "Blue") | `#1d55b4` | `#92b6ff` | 6.63 / 7.16 on `--sheet` |
| `--swatch-green` | The Display panel's teal pen dot: that pen's ink (beside the word "Teal") | `#0c626c` | `#7fd0d4` | 6.70 / 8.21 on `--sheet` |

### Accents

An accent (`data-accent` on `<html>`) changes only `--pen`, `--pen-ink`, `--pen-soft` and, through `--pen`, `--focus`. Teal is the default (no attribute, or `data-accent="teal"`). Status, picture and region colors never change with the accent.

| Accent | Theme | --pen | --pen-ink | --pen-soft | pen-ink on pen | pen on sheet | pen on desk | pen on pen-soft | ink-2/3 on pen-soft |
|---|---|---|---|---|---|---|---|---|---|
| teal | light | `#1e3a6e` | `#ffffff` | `#e7ebf2` | 11.14 | 10.58 | 9.36 | 9.31 | 5.20 |
| teal | dark | `#a9c0ec` | `#1b1a17` | `#2b3140` | 9.48 | 7.91 | 10.11 | 7.08 | 5.43 |
| coral | light | `#5d3f4a` | `#ffffff` | `#f1e8ec` | 9.23 | 8.77 | 7.75 | 7.69 | 5.18 |
| coral | dark | `#d9b0c0` | `#1b1a17` | `#3a2c33` | 9.05 | 7.55 | 9.66 | 6.88 | 5.53 |
| violet | light | `#57399a` | `#ffffff` | `#ece7f5` | 8.55 | 8.12 | 7.18 | 7.05 | 5.12 |
| violet | dark | `#c6b2f2` | `#1b1a17` | `#322c41` | 9.16 | 7.64 | 9.77 | 7.03 | 5.58 |
| blue | light | `#1d55b4` | `#ffffff` | `#e4ebf7` | 6.98 | 6.63 | 5.86 | 5.82 | 5.19 |
| blue | dark | `#92b6ff` | `#1b1a17` | `#26314a` | 8.58 | 7.16 | 9.16 | 6.39 | 5.41 |
| green | light | `#0c626c` | `#ffffff` | `#e0eeee` | 7.05 | 6.70 | 5.92 | 5.92 | 5.22 |
| green | dark | `#7fd0d4` | `#1b1a17` | `#213a3b` | 9.84 | 8.21 | 10.50 | 6.85 | 5.06 |

### Every pair the test checks

The lowest ratio over the five accents, in light and dark. Text needs 4.5:1; borders and icons 3:1; under `prefers-contrast: more` the softer inks need 7:1 and `--rule` 3:1.

| Kind | Foreground | Background | Needs | Light | Dark |
|---|---|---|---|---|---|
| text | `--ink` | `--desk` | 4.5:1 | 12.74 | 15.22 |
| text | `--ink` | `--sheet` | 4.5:1 | 14.41 | 11.90 |
| text | `--ink` | `--pen-soft` | 4.5:1 | 12.50 | 9.93 |
| text | `--ink` | `--mark-soft` | 4.5:1 | 12.87 | 9.43 |
| text | `--ink` | `--ok-soft` | 4.5:1 | 12.64 | 10.76 |
| text | `--ink` | `--warn-soft` | 4.5:1 | 12.87 | 9.43 |
| text | `--ink` | `--neutral-soft` | 4.5:1 | 12.39 | 10.77 |
| text | `--ink` | `--celebrate-soft` | 4.5:1 | 12.64 | 10.76 |
| text | `--ink-2` | `--desk` | 4.5:1 | 6.90 | 11.39 |
| text | `--ink-2` | `--sheet` | 4.5:1 | 7.81 | 8.90 |
| text | `--ink-2` | `--pen-soft` | 4.5:1 | 6.78 | 7.43 |
| text | `--ink-2` | `--mark-soft` | 4.5:1 | 6.98 | 7.06 |
| text | `--ink-2` | `--ok-soft` | 4.5:1 | 6.85 | 8.05 |
| text | `--ink-2` | `--warn-soft` | 4.5:1 | 6.98 | 7.06 |
| text | `--ink-2` | `--neutral-soft` | 4.5:1 | 6.72 | 8.06 |
| text | `--ink-2` | `--celebrate-soft` | 4.5:1 | 6.85 | 8.05 |
| text | `--ink-3` | `--desk` | 4.5:1 | 5.22 | 7.76 |
| text | `--ink-3` | `--sheet` | 4.5:1 | 5.91 | 6.07 |
| text | `--ink-3` | `--pen-soft` | 4.5:1 | 5.12 | 5.06 |
| text | `--ink-3` | `--mark-soft` | 4.5:1 | 5.27 | 4.81 |
| text | `--ink-3` | `--ok-soft` | 4.5:1 | 5.18 | 5.49 |
| text | `--ink-3` | `--warn-soft` | 4.5:1 | 5.27 | 4.81 |
| text | `--ink-3` | `--neutral-soft` | 4.5:1 | 5.08 | 5.49 |
| text | `--ink-3` | `--celebrate-soft` | 4.5:1 | 5.18 | 5.49 |
| text | `--sheet` | `--ink` | 4.5:1 | 14.41 | 11.90 |
| text | `--pen-ink` | `--pen` | 4.5:1 | 6.98 | 8.58 |
| text | `--on-mark` | `--mark` | 4.5:1 | 9.56 | 9.56 |
| text | `--on-celebrate` | `--celebrate` | 4.5:1 | 6.33 | 9.49 |
| text | `--ok` | `--sheet` | 4.5:1 | 6.01 | 7.92 |
| text | `--ok` | `--desk` | 4.5:1 | 5.32 | 10.12 |
| text | `--ok` | `--ok-soft` | 4.5:1 | 5.28 | 7.16 |
| text | `--warn` | `--sheet` | 4.5:1 | 6.17 | 8.61 |
| text | `--warn` | `--desk` | 4.5:1 | 5.46 | 11.02 |
| text | `--warn` | `--warn-soft` | 4.5:1 | 5.51 | 6.83 |
| text | `--warn` | `--mark-soft` | 4.5:1 | 5.51 | 6.83 |
| text | `--neutral` | `--sheet` | 4.5:1 | 5.91 | 6.07 |
| text | `--neutral` | `--neutral-soft` | 4.5:1 | 5.08 | 5.49 |
| text | `--pen` | `--sheet` | 4.5:1 | 6.63 | 7.16 |
| text | `--pen` | `--desk` | 4.5:1 | 5.86 | 9.16 |
| text | `--pen` | `--pen-soft` | 4.5:1 | 5.82 | 6.39 |
| border / icon | `--pen` | `--sheet` | 3:1 | 6.63 | 7.16 |
| border / icon | `--pen` | `--desk` | 3:1 | 5.86 | 9.16 |
| border / icon | `--focus` | `--sheet` | 3:1 | 6.63 | 7.16 |
| border / icon | `--focus` | `--desk` | 3:1 | 5.86 | 9.16 |
| border / icon | `--ok` | `--sheet` | 3:1 | 6.01 | 7.92 |
| border / icon | `--ok` | `--desk` | 3:1 | 5.32 | 10.12 |
| border / icon | `--warn` | `--sheet` | 3:1 | 6.17 | 8.61 |
| border / icon | `--warn` | `--desk` | 3:1 | 5.46 | 11.02 |
| border / icon | `--neutral` | `--sheet` | 3:1 | 5.91 | 6.07 |
| border / icon | `--rule-strong` | `--sheet` | 3:1 | 3.94 | 4.02 |
| border / icon | `--rule-strong` | `--desk` | 3:1 | 3.48 | 5.14 |
| border / icon | `--celebrate` | `--sheet` | 3:1 | 6.01 | 7.92 |
| border / icon | `--celebrate` | `--desk` | 3:1 | 5.32 | 10.12 |
| border / icon | `--swatch-teal` | `--sheet` | 3:1 | 10.58 | 7.91 |
| border / icon | `--swatch-coral` | `--sheet` | 3:1 | 8.77 | 7.55 |
| border / icon | `--swatch-violet` | `--sheet` | 3:1 | 8.12 | 7.64 |
| border / icon | `--swatch-blue` | `--sheet` | 3:1 | 6.63 | 7.16 |
| border / icon | `--swatch-green` | `--sheet` | 3:1 | 6.70 | 8.21 |
| contrast: more | `--rule` | `--sheet` | 3:1 | 3.94 | 4.76 |
| contrast: more | `--rule` | `--desk` | 3:1 | 3.48 | 6.09 |
| contrast: more | `--ink-2` | `--sheet` | 7:1 | 10.50 | 11.57 |
| contrast: more | `--ink-3` | `--sheet` | 7:1 | 9.45 | 10.24 |
| contrast: more | `--ink-2` | `--desk` | 7:1 | 9.28 | 14.80 |
| contrast: more | `--ink-3` | `--desk` | 7:1 | 8.35 | 13.10 |

### "Look again" and the stamp

| Theme | --warn | --celebrate | HSL hue apart | OKLCH hue apart |
|---|---|---|---|---|
| light | `#835400` (38°) | `#2e6b4a` (148°) | 109° | 85° |
| dark | `#efc15e` (41°) | `#8fcda6` (142°) | 101° | 72° |

Both need at least 30°.

### Region colors (skill tree)

Strong: borders, icons, lit marks (3:1 on sheet, desk and its own soft fill). Soft: fills under text (ink, ink-2 and ink-3 at 4.5:1). A region icon's words (`.te-icon__text`, bold .85rem: text, so 4.5:1) are `--ink` on the soft fill; the strong color stays on its border and on the drawn icons.

| Region | Light strong / soft | Dark strong / soft | Strong on sheet (L / D) | ink-3 on soft (L / D) | Icon words on soft (L / D) |
|---|---|---|---|---|---|
| foundations | `#827d74` / `#f5efe6` | `#dbd4c7` / `#343027` | 3.89 / 9.85 | 5.44 / 5.49 | 13.26 / 10.77 |
| number | `#8c5d0a` / `#ffedd7` | `#f8c658` / `#3b2e14` | 5.42 / 9.13 | 5.43 / 5.53 | 13.25 / 10.85 |
| expressions | `#036357` / `#d8f8f1` | `#67af99` / `#19372e` | 6.82 / 5.65 | 5.51 / 5.39 | 13.44 / 10.58 |
| linear-equations | `#3363e0` / `#e9f0fe` | `#91b8fe` / `#243047` | 4.99 / 7.25 | 5.43 / 5.52 | 13.26 / 10.83 |
| systems | `#5031b7` / `#eeeffd` | `#988bff` / `#2e2d46` | 8.10 / 5.17 | 5.45 / 5.55 | 13.28 / 10.89 |
| functions | `#76376f` / `#ffe8fb` | `#c087c6` / `#3b283d` | 7.84 / 5.20 | 5.38 / 5.64 | 13.13 / 11.06 |
| linear-functions | `#2a8549` / `#e0f7e4` | `#addc9e` / `#25361f` | 4.39 / 9.34 | 5.50 / 5.40 | 13.42 / 10.58 |
| exponential | `#873426` / `#fdece8` | `#d38c57` / `#422a19` | 7.83 / 5.29 | 5.43 / 5.56 | 13.24 / 10.91 |
| sequences | `#c25098` / `#feeaf4` | `#fca2ca` / `#422733` | 4.08 / 7.71 | 5.41 / 5.59 | 13.20 / 10.97 |
| quadratics | `#dc3b45` / `#feebea` | `#fb608a` / `#44262c` | 4.20 / 4.94 | 5.41 / 5.63 | 13.20 / 11.04 |
| statistics | `#138cba` / `#e0f4ff` | `#89e3f7` / `#10363e` | 3.64 / 9.95 | 5.49 / 5.42 | 13.40 / 10.63 |
| other | `#6e665f` / `#f7eee7` | `#c9bfb2` / `#352f27` | 5.35 / 8.00 | 5.43 / 5.53 | 13.24 / 10.84 |

### Tile kinds (pictures)

| Kind | Light face / edge | Dark face / edge | Edge on sheet (L / D) | Edge on face (L / D) | Ink on face (L / D) |
|---|---|---|---|---|---|
| x2 | `#edf0fe` / `#335cbb` | `#004479` / `#ccd1fc` | 5.89 / 9.74 | 5.46 / 6.70 | 13.35 / 8.18 |
| x | `#b6eed5` / `#1f7e61` | `#2d362c` / `#80b29f` | 4.73 / 6.07 | 3.84 / 5.24 | 11.68 / 10.27 |
| 1 | `#f7d391` / `#775e0c` | `#5c3a01` / `#e2ab42` | 5.89 / 7.01 | 4.33 / 4.92 | 10.60 / 8.35 |
| other | `#e7caff` / `#806a8d` | `#2f1f36` / `#cd7ff5` | 4.57 / 5.50 | 3.27 / 5.80 | 10.32 / 12.56 |

### Telling colors apart

The closest two colors of each set (CIEDE2000; about 2 is a just-noticeable difference), as seen with typical color vision and simulated protanopia, deuteranopia and tritanopia (Machado, Oliveira and Fernandes 2009, severity 1, in linear RGB). Region fills are reported, not required: a fill always comes with its strong border, the region's name and its icon.

| Theme | Set | Needs | Typical | Protanopia | Deuteranopia | Tritanopia |
|---|---|---|---|---|---|---|
| light | Region colors (strong) | ≥ 9 | 16.4 (linear-equations / systems) | 10.4 (systems / functions) | 10.3 (linear-functions / quadratics) | 10.4 (linear-functions / statistics) |
| light | Region fills (soft) | reported | 1.8 (exponential / quadratics) | 0.5 (linear-equations / systems) | 0.4 (linear-equations / statistics) | 0.6 (sequences / quadratics) |
| light | Tile faces | ≥ 10 | 16.2 (x2 / other) | 11.6 (x2 / other) | 10.5 (x2 / other) | 11.8 (1 / other) |
| light | Tile edges | ≥ 10 | 21.1 (x2 / other) | 13.0 (x2 / other) | 16.3 (x2 / other) | 11.6 (x2 / x) |
| dark | Region colors (strong) | ≥ 9 | 14.1 (functions / sequences) | 9.4 (systems / functions) | 9.3 (linear-equations / systems) | 9.4 (number / sequences) |
| dark | Region fills (soft) | reported | 3.2 (sequences / quadratics) | 0.8 (linear-equations / systems) | 1.0 (functions / statistics) | 1.5 (exponential / quadratics) |
| dark | Tile faces | ≥ 10 | 22.6 (x2 / other) | 14.9 (x2 / other) | 14.8 (x2 / other) | 14.9 (x2 / x) |
| dark | Tile edges | ≥ 10 | 22.4 (x2 / other) | 19.0 (x2 / other) | 15.5 (x2 / other) | 16.0 (1 / other) |

### Type, space, shape and motion tokens

| Token | Value |
|---|---|
| `--font-heading` | `'Literata', 'Literata Fallback', Georgia, 'Times New Roman', serif` |
| `--font-body` | `'Atkinson Hyperlegible Next', 'Atkinson Fallback', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--font-math` | `'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--step--1` | `.875rem` |
| `--step-0` | `1rem` |
| `--step-1` | `1.25rem` |
| `--step-2` | `1.5625rem` |
| `--step-3` | `1.953rem` |
| `--step-4` | `2.441rem` |
| `--space-1` | `.25rem` |
| `--space-2` | `.5rem` |
| `--space-3` | `.75rem` |
| `--space-4` | `1rem` |
| `--space-5` | `1.5rem` |
| `--space-6` | `2rem` |
| `--space-7` | `3rem` |
| `--space-8` | `4rem` |
| `--radius-sm` | `3px` |
| `--radius` | `4px` |
| `--radius-pill` | `4px` |
| `--shadow-1` | `none` |
| `--shadow-2` | `0 1px 2px rgba(48, 36, 20, .08), 0 10px 28px rgba(48, 36, 20, .14)` |
| `--dur-quick` | `160ms` |
| `--dur-solve` | `600ms` |
| `--dur-skill` | `1400ms` |
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` |

Dark shadows: `--shadow-1` `none`, `--shadow-2` `0 1px 2px rgba(8, 6, 2, .4), 0 10px 28px rgba(8, 6, 2, .5)`. Under `prefers-reduced-motion: reduce` every `--dur-*` is `0ms`.
<!-- tokens:end -->

## Type

### Faces

Two families come through the one Google Fonts `<link>` in `src/shell.html` (`display=swap`, only the weights used);
the teacher page, the skill tree explorer and the pictures dev page get a copy of that line from `build.js`. When Google
Fonts can't be reached, each falls back to a device face sized to match (`size-adjust` in the `@font-face` rules of
`src/style.css`), so a line keeps its length when the web face arrives or never does. The browser tests measure those
fallbacks; `scripts/design-shots.js` can serve the real faces from a local folder (`DESIGN_FONTS`).

| Token | Face and weights | Fallbacks | Used for |
|---|---|---|---|
| `--font-heading` | Literata 400, 600, 700, italic 400 | `'Literata Fallback'` (Georgia, Times New Roman, Liberation Serif, DejaVu Serif, size-adjusted), `Georgia`, `serif` | the printed book and the teacher's voice: headings, the problem's verb and a story, the coach's notes and hints, margin notes ("look again"), hint numerals, quiet tags |
| `--font-body` | Atkinson Hyperlegible Next 400, 600, 700 | `'Atkinson Fallback'` (Arial, Helvetica, Liberation Sans, DejaVu Sans, size-adjusted), `Verdana`, `system-ui`, `sans-serif` | the interface: buttons, labels, notes |
| `--font-math` | Atkinson Hyperlegible Next | `'Atkinson Hyperlegible'`, `Verdana`, `system-ui`, `sans-serif` | the student's hand and all math: the problem, the lines, the keys, worked examples, the check-up's answers, Regents choices |

- **Why Literata.** A book face made for long reading on screens: it reads as printed, adult and calm, and it marks the
  difference between the page (the problem, the teacher's notes) and the student's own writing.
- **Why Atkinson Hyperlegible Next.** Drawn so look-alike characters can't be mixed up (`1` / `l` / `I`, a slashed zero),
  with tabular digits so lines of math line up. Proportional, not monospaced, so a long line still fits a phone.
- **Weight carries meaning:** 400 for reading, 600 for labels and headings, 700 only for the primary action and the
  problem. No letter-spaced uppercase anywhere.
- **No handwriting face.** The margin notes are Literata italic at body size.

### Glyph check

Every math sign the app shows: − × ÷ √ ² ³ ¹ ⁴ ⁵ ⁰ ⁿ ₁ ₂ ≤ ≥ ± ∓ ≠ ≈ · ⋅ π σ ° ½ ¼ ¾ ⅓ ⅔ ∞ → ∅ ℝ ∈ ∪ ⁄ ∕ (read from the
source and data files; a power is usually a raised `<sup>`, not a superscript character).

- **What the web faces cover.** Google Fonts serves Atkinson Hyperlegible Next (and Lexend and Nunito) as a `latin` and
  a `latin-ext` subset, each with a `unicode-range`; no math or symbols subset exists for any of the three. Loaded in a
  probe browser from the files Google serves, the math face draws: − × ÷ ² ³ ¹ ± · ° ½ ¼ ¾ ⁄ ∕ (and all of ASCII). The
  rest (√ ≤ ≥ ≠ ≈ ∓ ⋅ π σ ⁰ ⁴ ⁵ ⁿ ₁ ₂ ⅓ ⅔ ∞ → ∅ ℝ ∈ ∪) is outside those ranges, so the browser always takes it from
  the next face in the chain that has it, even when the web face loads. Lexend and Nunito cover exactly the same set.
- **What the fallbacks cover.** Verdana and Segoe UI have ≤ ≥ ≠ ≈ √ ∞ π and the arrows; the system face covers the
  rest. In the test browser (Linux, Google Fonts out of reach, so the whole chain falls back) every sign above is drawn
  by a real font: Inter (the system face there) for most, DejaVu Sans for ∓ ⋅ ℝ ∈ ∪, Liberation Sans for ∕. The
  `look-sizes` browser checks (`E2E_ONLY=look-sizes node test/e2e.js`) assert this for every sign, by the font Chromium
  reports for each one and by its pixels against the empty box (tofu); they print the font used for each.

### Scale

Ratio about 1.2, in rem so it follows the text size: `--step--1` small notes and tags, `--step-0` body, `--step-1` card
titles, `--step-2` section headings, `--step-3` the page title on a phone, `--step-4` the page title on a wide screen.
Body line height 1.5; headings 1.1 to 1.25. Never smaller than `--step--1` for words a student reads.

### Text sizes

Three sizes, set by `data-text` on `<html>` (the display panel, step 5, sets it for the visit only; nothing is stored):

| Size | Attribute | Root font size | 1 rem (browser default 16 px) |
|---|---|---|---|
| Default | none | 100% (the browser's own size, so a reader's browser setting still counts) | 16 px |
| Large | `data-text="large"` | 118.75% | 19 px |
| Extra large | `data-text="xl"` | 137.5% | 22 px |

- Everything a student reads is sized in rem (or em), so the whole page scales: text, buttons, the math keys, the work
  grid, the skill tree, the check-up. `test/tokens.js` fails on a px font size in `src/style.css`, `src/teacher.css` or
  `src/tree-explorer.css`. Borders, hairlines, the 16 px page gutter and the 44 px touch-target minimums stay in px.
- Grids whose columns have a rem minimum use `minmax(min(16rem, 100%), 1fr)`, so a column never gets wider than its box.
- **Pictures.** SVG labels are in the picture's own units (px in `src/pictures.css`, the skill tree's mini map), laid out
  with the shapes around them. So the page scales the whole picture instead: it lays a picture out for its box's width
  divided by the text scale (`picRoom` in `src/app.js`) and draws it that much bigger (`picZoom`, on every
  `StepCheckPictures.draw` and `StepCheckVisuals.draw`). The labels grow with the text and keep their places, and the
  picture still fits its box (`max-width: 100%`). A picture already shrunk to fit a narrow phone stays that size.
- **Changing the size while a picture is on screen** (the Display panel): every picture drawn through `picZoom` keeps the
  size it was drawn for (`svg.__pz`, a property, never an attribute), so `picRelayout` sizes each one again at once, then
  lays out again the pictures that fit their box's width, the same way as after a phone turns (the pictures for mistakes,
  the explore panel, Watch, a data plot, the graph grid: only the SVG changes, so words, buttons and focus stay put and
  nothing is read again).
- Checked in the browser (`look-sizes`): the root font size is 16, 19 and 22 px; with each size there is no sideways page
  scroll at 320 px (default and large) and 360 px (extra large) on the Practice tab (a flagged line, the coach box open,
  a long line typed), the skill tree (the world map and a region), the check-up card and its question, Today's session
  and Regents practice; on a wide screen a picture in the coach box is drawn bigger with each size.

## Space

`--space-1` (0.25rem) to `--space-8` (4rem): 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4 rem, a 4 px base; the written lines sit
on an 8 px rhythm (`--row` 3rem, two squares of the 1.5rem grid). Related things sit close, unrelated things far apart.
The page keeps a 16 px side gutter and never scrolls sideways at 320 px with default and large text, or at 360 px with
extra large text. Touch targets are at least 44 by 44 px. The type scale is 1.25 on small screens and 1.333 from 64rem.

## Shape

- `--radius` 4 px for controls; the sheet itself has square corners. `--radius-pill` is 4 px too: there are no pills
  (a dot or a ring is drawn with 50%).
- **Shadows** only on things that float over the page: `--shadow-1` is `none`; `--shadow-2` (soft, warm-tinted) is for
  the phone drawer, the glossary card, the Display panel, the "Your code" panel and the "More" list.
- **Focus** is always visible: a `--focus` outline at least 3 px wide, 2 px outside the control. A heading or a line the
  page moves the focus to (`tabindex="-1"`) gets a short `--focus` bar in its left margin instead of a box around it.

## Motion

`--dur-quick` (160 ms): a margin note slides in 8 px from the margin as it fades, the hint ladder's strokes fill.
`--dur-solve` and `--dur-skill` time the celebrations. Under `prefers-reduced-motion: reduce` every duration is `0ms`.
Nothing moves on its own except a celebration the student caused.

## Components

### Buttons

- **Primary**: filled in the pen, `--pen` with `--pen-ink` text, bold, 4 px corners, at least 44 px tall. A tab never shows two primary
  buttons at once (the owner's "one way in" rule): the one filled button is the one thing to do next. How each tab
  decides (`checkLook` and `treeLook` in `src/app.js`; the words, place and job of a button never change, only whether
  it is filled or outlined):
  - **The first screen is the quick check-up** (the owner's decision of December 20, 2026, which reverses the November
    rule below for a fresh load of the full page): its first card on the Skill tree tab, one heading that names it and
    says what it is for, "I can do this" the one filled button, no skip and no tabs until its done screen, whose filled
    button is "Start today's session". It shows soft dots, never a count or minutes.
  - **The way in is "Start today's session"**, for a new student too (the owner's choice, November 2026; since December
    20 after the opening check-up). The quick check-up is otherwise optional: an outlined button of its own, "Check what
    I already know (optional)" with "A few quick cards. Skip it if you like." under it, right under the session's box on Practice and in the check-up card on the
    tree tab (the card stays where it was, right before "Today's session"). It is there at any time ("Run the quick check-up again" only once it was taken
    this visit, never just because a skill is done; "Back to the quick check-up" while one is open or stopped for now)
    and is never filled.
  - **Practice, nothing worked on yet**: the start button of "Today's session" at the top of the tab is the filled one,
    and "Check my work" and the optional check-up are outlined.
  - **Practice, once the student starts on the work** (a key or a tap in the problem picker, on the sheet, in the
    feedback box or in a Regents set, outside a running session; remembered for the visit, in memory only): the start
    button turns outlined and "Check my work" is the filled one. Why this and not the other way round: the start button
    is the way in for someone who has not begun; once there is work on the sheet, checking it is what comes next, and
    the start button stays where it was, with the same words, one tap away.
  - **Practice, a step with a filled button of its own** (the warm-up, a picture helper's action, "Find the mistake",
    "Which move", "Like terms practice", a running session step, the "Quick review" card, a Regents set's end screen):
    that step's button is the filled one; the start button and Check are outlined until the step is over. A running
    session owns the page: when it is stopped, its "Keep going" leads again until the student turns to her own work.
  - **Skill tree**: the tab's start button ("Start today's session", or "Practice this skill" under the path when there
    is no session to offer) is the filled one (the check-up's buttons are always outlined; a check-up card's own choice
    and its done screen's "Start today's session" lead while that screen shows); while the drawer shows a filled button
    ("Practice this skill", "Unlock with a quick check") the tab's other filled buttons are outlined until the drawer
    closes. "Try the launch" (missions) and
    "Regents practice" are always outlined.
  - The browser tests check it (`twoFilled` in `test/e2e.js`): at 1280 px and 390 px, through the main states of both
    tabs, the page is scrolled from top to bottom and no stop shows two filled buttons in the window.
- **Secondary**: an outlined control, transparent with a 1 px `--rule-strong` border and `--ink` text, 4 px corners.
- **Quiet**: words only, `--ink-2`, underlined on hover and focus.
- **"Read … aloud"** is a 44 px speaker button; its words are its name (hidden from the eye only).
- Every button has words (visible text; an icon-only button where space is short gets an `aria-label`), a
  `--focus` ring, and a pressed state (a slight darkening; a 1 px nudge only when motion is allowed). Disabled buttons are
  faded and say why nearby in words.

### Surfaces: the sheet, asides and notes (no cards)

- **The sheet** is the page: paper (`--sheet`) to the edges on a phone; on a wider screen one sheet on the desk with a
  1 px `--rule` edge and square corners, never a card inside a card. Practice from 64rem: contents | sheet (the lines |
  the margin, past a hairline). The coach's note is drawn in the margin level with the line it is about
  (`marginPlace()` in `src/app.js` sets `--flag-y`); a finished problem's note runs as an end note across the sheet.
  Find the mistake's lines, the check-up's card, a session step with no sheet, the Quick review, Regents practice and
  the skill tree's chart are sheets too.
- **Asides** inside a sheet (the worked example, "How sure are you?", the lost-line panel, the drawer's state, the
  unlock check, a picture card's frame): no fill, a 1 to 3 px rule on the left (`--rule-strong`, the pen, the
  highlighter's amber, or the teacher's green by meaning).
- **Strips** for "Today" (the session, the check-up's link, the review): a hairline above and below, one line.
- **Tags** are quiet words in Literata italic, never chips; hint numbers hang as numerals in the teacher's green.
- **The save code** is a stamp: the code in the math face inside a 1 px graphite edge on paper; "Your code" in the
  header opens it with Copy, once there is something to keep (XP earned or a skill done).
- **The hand-off card** ("Card for your teacher") is a plain ruled card with a `--rule-strong` edge.

### Line marks

One mark per line, in the margin between the line's number and the margin rule:
- **Checks out**: a tick in the teacher's green (`--ok`).
- **Look again**: the amber mark (`--warn`), the highlighter band (`--mark-soft`) behind the line with an amber edge,
  the wavy underline under the exact part (drawn once: a copy behind the line's own text box, letter for letter), and
  "look again" as a Literata italic note at the line's end (under it on a narrow sheet).
- **Not checked yet**: nothing drawn.
- The words of every mark are the line's accessible description; nothing is said twice. Never red, never "wrong".

### Coach box

The coach's notes are the teacher's margin: Literata at body size in graphite, each hint's number hanging as a green
numeral, the source signed with one small word ("— coach", "— checker") whose full sentence stays for a screen reader.
No card, no speech tail, no avatar, no name.

### Illustrations

None on the student pages: no clip-art, no stars, no paper plane, no notebook (the `.art-slot` places stay empty). The
pictures drawn from the student's own line (`src/pictures.js`, `src/visuals.js`) are not decoration: they show the math,
with "?" where a value would be worked out.

### Icons

One rounded line set (`src/look-icons.js`): a 24 px grid, a 2 px stroke with round caps and joins, `stroke="currentColor"`,
no fill unless the shape needs one. Besides the header's and the sheet's icons, the tree tab and the screens around it
use: `next` (start, go on, check an answer), `back`, `pause` ("Stop for now"), `check`, `question` ("Not sure"),
`sparkle` ("New to me"), `current` and `pending` (the step she is on and the steps to come, the "How sure" pick),
`refresh`, `lock` / `unlock` / `practice` (a skill locked, open, working on it), `pin` ("Your starting point"), `map`
(check a region), `target` (today's quest), `rocket` (missions), `star` (XP, the next skill, a goal), `flame` (the
streak), `snow` (freeze days), `toolbox`, `scale` and `swap` (two tools), `practice` (Regents practice, a teacher's
note), `calculator`, `grid`, `sheet` (the formula sheet), `info`, `look`, `current` / `down` / `up` (a picked skill, what it
needs first and what it opens), `diamond` (a skill a problem used, the same diamond as on the small map), and for naming
the skills `check`, `approx` (close), `apart` (a different skill), `plus`, `pending`, `question`, `refresh` (used before).
The progress dots of a skill in progress are drawn (a ring for each to go, filled for each done on her own), and the
rocket's decorations and stars and the small map's star are drawn shapes, never a font's glyph. The glyphs they replace
(★ ✓ ▶ → ❚❚ ↶ ✦ ◆ ◇ ○ ● ↓ ↑ ↺ ↔ ≈ ☽ ▽ ◉ ☄ ◍ ↻ ♛ ➚ ❄ ✎ ▦ ✕ ☆) are gone from those screens; the words beside them stay
(the lit sentence's "(↓)" and "(↑)" are words). The `look-sizes` browser checks scan the tree tab, "What you just
practiced" and the naming box for them. The math signs a tool is named for (±, ×, √)
stay signs, in the math face. The skill tree's states take their icon from `svg` in `src/tree-explorer-config.js`; the
audit page (`dist/tree-explorer.html`) keeps its glyphs. An icon always comes with words (visible, or as the button's name when space is short); `aria-hidden` on
the icon itself. Drawn in code as inline SVG.

### Celebrations and sound

**"Marked Work" (December 2026):** one mark only. A solve's kind line keeps its small tick in the teacher's green (no
badge, no passing sparkle); a finished skill gets a stamped "Done" ("Hecho") in the teacher's green, drawn by CSS in
place of the burst, once per skill per visit. The words below are unchanged.

Small and warm, never in the way. Every number and switch below lives in `src/look-config.js`
(`window.StepCheckLookConfig`, the one config file for the look); `src/app.js` never holds one.

**A solve** (the engine says the work is finished, on the student's own Check; a one-word classification or a meaning
question once its reason or words count, as the tree counts them):

- the finished line's margin check pops once and a small `sparkle` passes by it (`.row.is-cele`, `.cele-spark`);
- ONE kind line in the verdict, after the engine's sentence, with a small sparkle on a soft coral badge (`.cele`):
  "You did every step on your own." (`cele-alone`). It sits inside the feedback box's live region, so it is read once,
  with the verdict, and never on its own.
- With help (the tree's own notion: `solveHelp()` in `src/app.js`, the done rule's `progress.done.help` list): the gentler
  version (`.cele--soft`): a smaller sunny badge that only fades in, the check fades in, no passing sparkle, and the line
  "You got there with some help. That counts as practice." (`cele-help`), or, when the only help was line 1 done for her,
  "You finished the steps after line 1 on your own." (`cele-given`). Never a penalty and never a sad tone.
- At most `celebrate.solveMs` (600 ms, the `--dur-solve` token). It never moves focus and never blocks typing. The same
  finished work checked again gets nothing (a hash of the problem and the lines, memory only); different finished work
  on the same problem is a new solve.

**A finished skill** (it becomes done by the student's work: a solve, the explanation after it, or naming the skills it
used), once per skill per visit: "You finished “{skill}”!" (`tree-fb-done`, in heading type) with a coral-and-yellow
`burst` that opens around a soft round badge beside the name (`.tree-note__done`), and on the tree tab, the first time
the rocket is on screen after it, the rocket's new part grows in (`.rocket__part.is-new`). At most `celebrate.skillMs`
(1400 ms, `--dur-skill`, never over 1.5 s). The kind line of the solve stays under the verdict. "What you just practiced"
says the skill is "done." with a full stop, so the screen has one exclamation mark.

**Never**: a flagged line or any mistake (no shake, no buzzer, no red flash), the check-up and the unlock check, the
"Quick review" and the session's review questions, "Find the mistake", Regents multiple-choice picks, the warm-up,
"Watch" on the path, a line the pictures wrote, the page's own check of the opening sample when it loads.

**Still states.** Under `prefers-reduced-motion: reduce` and in forced colors nothing moves (no animation at all): the
badge and the burst show still beside the same words, the passing sparkle is not drawn, and the rocket's part is simply
built. In forced colors the badges keep a 1 px `CanvasText` edge and the drawings become outlines. Every drawing is
`aria-hidden`.

**Sound** (`src/sound.js`, Web Audio oscillators, no files). Three cues, `sound.cues` in the config: `solve` (a gentle
two-note chime), `skill` (a warm three-note rise; it takes the place of the chime when a skill is finished) and `tick` (one
very short soft note when a check-up card or question, or a review question, is answered: the same tick for every answer,
so it never says right or wrong). There is no cue for a flagged line or any mistake. `sound.volume` is soft (0.12);
`sound.on` is the page's own switch.

- Nothing plays before the student's first real press on a control (browsers' autoplay rule), while Read aloud speaks,
  or while the page is hidden.
- **The sound button** sits in the header on every tab and screen: a quiet outlined pill (never filled, so it never
  counts against the "one way in" rule), 44 px, with the `speaker-on` / `speaker-off` icon and words that say the state:
  "Sound on" / "Sound off". Its name adds what a press does ("Sound on. Press to turn it off."). Muting lasts for the
  visit (memory only).
- **The teacher's switch** in the tutor view (English only): "Sounds off for everyone on this device", for the visit,
  memory only. While it is on, the header button says "Sound off (teacher)" in words, is dashed and `aria-disabled`, and
  its name says the teacher turned sound off.
- Nothing is stored or sent: no storage, no network.

| Config key | Default | What it does |
| --- | --- | --- |
| `celebrate.on` | `true` | the celebrations (the verdict's words stay either way) |
| `celebrate.solveMs` | `600` | how long a solve moves; equals `--dur-solve` |
| `celebrate.skillMs` | `1400` | how long a finished skill moves; equals `--dur-skill` |
| `sound.on` | `true` | the soft sounds |
| `sound.volume` | `0.12` | the peak of every note (0..1) |
| `sound.attackMs` | `10` | each note's quick start |
| `sound.cues.solve` / `.skill` / `.tick` | notes, `noteMs`, `gapMs`, `type`, `level` | each cue's notes |

`test/look-pieces.js` checks the durations against the tokens and the cues' lengths; the browser checks are the
`look-celebrate` group of `test/e2e.js`.

### Display settings

Each student can pick an accent (teal, coral, violet, blue, green), light or dark, a text size, and sound on or off. With
nothing picked everyone gets the same default look (teal, the device's light or dark, the default text size, sound on).

- **The Display button** sits in the header on every tab and screen, right before the sound button: a quiet outlined
  pill (never filled, so it never counts against the "one way in" rule), 44 px, the `settings` icon and the word
  "Display" ("Pantalla"), `aria-expanded` and `aria-controls="display-panel"`. While the panel is open it has the
  `--pen-soft` fill.
- **The panel** is a disclosure, not a dialog: it sits right after its button in the page (so Tab goes from the button
  into it) and is drawn under the header's top row at the right, `--sheet` with a `--rule-strong` edge, a 4 px pen edge
  on top, `--radius` and `--shadow-2`, never wider than the page (`min(30rem, 100%)`). It holds a title, a Close button
  (the `close` icon and the word), one line saying the choices last until the page is closed, and four groups, each a
  `fieldset` with a `legend` and native radio buttons (the arrow keys move between them):
  - **Color**: five pills, each a dot of that accent's own pen (`--swatch-teal` ... `--swatch-green`, each equal to its
    accent's `--pen` in light and dark, checked by `test/tokens.js`) and its name in words.
  - **Light or dark**: "Same as my device" (no `data-theme`), "Light", "Dark".
  - **Text size**: "Default" (no `data-text`), "Large", "Extra large".
  - **Sound**: "On", "Off": the header's sound button's own state, so the two always agree. While the teacher's switch is
    on, the group shows Off, is disabled and says "Your teacher turned sound off on this device." (`aria-describedby`).
- **Pills.** A choice is a soft pill (44 px, `--rule-strong` edge). The checked one shows a check icon, bold words, a 2 px
  `--ink` edge and the `--pen-soft` fill: never color alone. Keyboard focus is the page's 3 px `--focus` ring around the
  pill. In forced colors the edges are `ButtonText`, the checked edge `Highlight`, a disabled group `GrayText`; the dots
  keep their color with a `CanvasText` edge (the word beside each says its name).
- **Each choice applies at once**: `data-accent`, `data-theme` or `data-text` on `<html>` (the stylesheet's own look,
  `plain` in the config, has no attribute), and a picture on screen is drawn again at the new text size (`picRelayout`).
  The radio itself says the choice as it is picked, so nothing else is announced (nothing is read twice).
- **Closing**: Close and Escape close the panel and put focus back on the Display button; a press outside it, or Tab
  out of it, closes it and leaves focus where it went (nothing it covers can take focus behind it).
- **Memory only.** The choices are a plain object in the page's memory (`LOOK.display` in `src/app.js`) for the visit:
  nothing is stored or sent (the only thing stored in the browser stays the teacher-view toggle), and the hand-off card
  ("Show your teacher"), the tutor view and the class totals never mention them. A new visit starts from the default look.
- **Fits.** Everything is in rem, so the panel grows with the text; its pills wrap, and a long word wraps inside its pill.
  It fits at 320 px with extra large text. (A topic pill now wraps its name too, so a long Spanish name at large text no
  longer pushes the page sideways.)

| Config key (`src/look-config.js`, `display`) | Default | What it does |
| --- | --- | --- |
| `accent.choices` | `teal, coral, violet, blue, green` | the accents, in the panel's order |
| `accent.start` / `accent.plain` | `teal` / `teal` | the accent with nothing picked / the stylesheet's own (no attribute) |
| `theme.choices` | `device, light, dark` | light or dark |
| `theme.start` / `theme.plain` | `device` / `device` | |
| `text.choices` | `default, large, xl` | the three text sizes |
| `text.start` / `text.plain` | `default` / `default` | |

Sound on / off has no key of its own: it is `sound.on` and the header's button. `test/look-pieces.js` checks that every
choice has its rules in `src/style.css` and its words in both languages; the browser checks are the `look-display` group
of `test/e2e.js` (`E2E_ONLY=look-display`): each choice applies (the attribute and a computed color or size), keyboard
only, Close and Escape, a press outside, nothing stored or sent, the hand-off card and the class totals unchanged,
Spanish, all ten accent x theme combinations give the filled button 4.5:1 or more in the page, no sideways scroll with
the panel open, and a picture on screen drawn bigger after a switch to extra large.

### Forced colors

Every component keeps working in forced colors (Windows high contrast and others): borders become `CanvasText`, the
selected and focused things `Highlight`, disabled things `GrayText`; SVG pictures map faces to `Canvas` and edges, stripes
and text to `CanvasText`. Status, selection and focus never rely on color there: icons, words, outlines and underlines
carry them. New components add their own `@media (forced-colors: active)` rules.

### Reduced motion

Every animation and transition uses the `--dur-*` tokens or sits in `@media (prefers-reduced-motion: no-preference)`, so
under reduced motion it shows its end state at once. Glows, bursts and slides become still states with the same words.
