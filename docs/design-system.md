# Design system: "Trail"

The reference for every color, size and component on the student pages (`dist/standalone.html`, the Claude Artifact
`dist/algebra-step-checker.html`, and the skill tree drawn by `src/tree-explorer*.js` in student mode). The Teacher app
uses the same tokens and stays English only ("The Teacher app", below). The direction, and why it replaced "Marked Work", is
`docs/design-direction.md`; the mockup it builds to is `docs/design-mockups/c/`.

**Who it is for.** Teenagers (15 to 18) who have taken Algebra 1 before and did not pass. The look says where you are
and what the next step is: a lavender desk, a white sheet with a visible edge, a dark "night" top bar, one filled
action in the "go" violet, green for a line that follows, amber for the line to look at again, pink only for "you are
here". Full and colorful, never childish: no mascot, no character, no red.

**Where this document stands (step R1).** The tokens and the type below are Trail's. The screens are rebuilt one at a
time in steps R2 to R9 (`docs/next-steps-prompt.md`); each step rewrites the component section it touches. Until then
a component section below describes the page as it is: Trail's colors, sizes and faces on the earlier composition.

**Where the tokens live.** Every color is a custom property, declared only in these token blocks:

- `src/style.css`: the page tokens (`:root`), the dark blocks, the pens, `prefers-contrast: more`, `prefers-reduced-motion`.
- `src/pictures.css`: the tile kinds of the pictures.
- `src/tree-explorer.css`: the 11 region colors of the skill tree, the phone drawer's shadow (the roads take `--edge`
  and `--sheet`).

No rule anywhere else writes a hex, `rgb()` or `hsl()` color: it uses a token (`test/tokens.js` fails otherwise). A new
role gets a new token here, with a light and a dark value, and a row in this doc. `src/teacher.css` declares no color
of its own.

**Themes.** Light is the default. Dark follows the device (`@media (prefers-color-scheme: dark)` on
`:root:not([data-theme="light"])`) and `data-theme="dark"` on `<html>` forces it; `data-theme="light"` forces light.
The media block and the `[data-theme="dark"]` block hold the same values in the same order (checked). Dark is a night
sky, not an inversion: a near-black violet desk, the sheet a step lighter with its edge and shadow, light inks, and
lighter, softer role colors.

**Pens (the Display panel's "Pen color").** `data-accent` on `<html>` is the colour of the student's own pen: indigo
is the default (no attribute, or the slot's old id `teal`), then `coral` = brown, `violet` = purple, `blue` = blue,
`green` = teal ink (the ids are kept as hooks). A pen colors the student's own lines and nothing else. It changes only
`--pen`, `--pen-ink` and `--pen-soft`: the go violet, the green, the amber, the pink, the focus ring, picture colors
and region colors never change. Each pen clears 4.5:1 on the sheet, the desk and the bands a line can sit on, reads as
a color (its lightness differs from `--ink`'s, with real chroma), stays at least 30 degrees of OKLCH hue from the
green, the amber and the pink, and is told from the pink under simulated protanopia, deuteranopia and tritanopia
(all checked). Each pen has a light and a dark set; the dark set's selectors carry one more attribute so it wins in
dark mode. The Display panel sets `data-accent` (and `data-theme`, `data-text`, `data-season`) for the visit only ("Display settings"
below).

**Device settings, followed by default.**

- `prefers-contrast: more`: `--rule` becomes a 3:1 border, `--ink-2` and `--ink-3` reach 7:1.
- `forced-colors: active`: every component keeps its own forced-colors rules (system colors `Canvas`, `CanvasText`,
  `Highlight`, `GrayText`); SVG parts are mapped by hand because browsers do not recolor SVG. Status still shows by icon
  and words. The night top bar becomes the system's canvas with a line under it.
- `prefers-reduced-motion: reduce`: every `--dur-*` token is `0ms`, and every animation shows its end state at once.

**How it is checked.** `scripts/design-tokens.js` parses the blocks and does the math (WCAG 2 contrast, HSL and OKLCH hue,
CIEDE2000, color vision simulation). `test/tokens.js` (in `npm test`) checks every pair below and fails while the generated
part of this doc is out of date: after changing a token, run `node scripts/design-tokens.js --md`. The browser tests
(`test/e2e.js`) and `test/pictures.js` check the computed colors on the page as well.

## Color roles

- **Desk and sheet.** `--desk` is the page: lavender. `--sheet` is the sheet and every card: white, with an `--edge`
  border and `--shadow-1`. The two are 1.28:1 apart, so the edge and the shadow are part of the sheet, not decoration
  on it. `--desk-2` is a band on the desk (the session bar); `--sheet-2` a quiet box inside the sheet.
- **Ink.** `--ink` is reading text. `--ink-2` is true secondary text (ledes, notes). `--ink-3` is for labels, line
  numbers, "not checked yet" and locked things. Each clears 4.5:1 on the desk, the sheet and every soft tint it can sit
  on (`--pen-soft` in every pen, `--go-soft`, `--mark-soft`, `--ok-soft`, `--warn-soft`, `--neutral-soft`,
  `--here-soft`, `--teacher-soft`, every region's soft fill). Every placeholder in a box is `--ink-3` at full strength
  (never faded and never the browser's grey; the `look-display` browser checks measure it on every box in light and dark).
- **The pen** (`--pen`, indigo by default) is the student's own writing: their lines on the sheet and those lines shown
  back. `--pen-soft` tints the line being written. It is not an action color.
- **Go** (`--go`, violet) is the action color: the one filled button of a screen (`--on-go` words), the edge of an
  outlined one, the selected thing of a group. `--go-ink` is words in that color (links, outlined and quiet actions);
  `--go-soft` is hover and the chosen one of a group.
- **You are here** (`--here`, pink) is position and nothing else: the pin, the current skill and region, "your starting
  point", "next on your path", and the keyboard's place (`--focus`, the 3 px focus ring, in every pen). `--here-ink`
  is words in it, `--here-soft` its tint, `--on-here` words on it.
- **Status** is never shown by color alone (each status has its icon and its words):
  - `--ok` green, "follows" and done: the tick, the word; `--ok-soft` its fill. `--celebrate` (a finished thing's
    stamp) is the same green.
  - "Look again" is amber, never red: `--mark-soft` is the band behind the line, `--mark` the mark itself (the
    magnifier's disc, the band's edge; `--on-mark` on it), `--warn` its words and the wavy underline, `--warn-soft` the
    coach's surface. Amber means this and nothing else: no tile, highlight or decoration uses it.
  - `--neutral` (= `--ink-3`) "not checked yet" and locked; `--neutral-soft` its fill.
- **The top bar** is `--night` with `--on-night` words, `--on-night-2` for quieter words and icons, `--night-pill` for
  a pressed or hovered thing on it.
- **The teacher's side** has one tinted surface, `--teacher-soft` (the teacher view, the card for the teacher, the
  tree's teacher notes), so a student sees at a glance that a box is for the teacher.
- **Borders.** `--rule` divides parts inside a sheet; `--edge` is the edge of the sheet and of a card. Neither is ever
  the only thing that shows where a control is, so they do not need 3:1. `--rule-strong` (3:1 on the sheet and the
  desk) is the boundary of an input. Under `prefers-contrast: more`, `--rule` itself reaches 3:1.
- **Pictures only.** `--sun`, `--hill-1` to `--hill-3` and `--sky` are for the small drawings ("Illustrations" below).
  They are not in the contrast table: a drawing carries no meaning.
- **Region colors** (skill tree): one strong color (borders, icons, lit marks; 3:1 on the sheet, the desk and its own soft
  fill) and one soft fill (under text) per region. A region icon's words ("±", "1,2,3") are text, so they are `--ink`
  on the soft fill (4.5:1), with the strong color on the icon's border. Each region also shows its name and its icon, so color is never the
  only signal. **Tile kinds** (pictures): one face and one edge per kind (x², x, 1, other); a negative tile has the same
  colors as a positive one and shows its sign by stripes and a minus sign. The number tile is a yellow-green, never
  amber (every tile is 30 degrees of hue from the "look again" amber, checked). Both sets stay apart from each other with
  typical color vision and under simulated protanopia, deuteranopia and tritanopia (table below).

<!-- tokens:start (generated by node scripts/design-tokens.js --md; do not edit by hand) -->
### Color tokens

Light is the default; dark follows `prefers-color-scheme: dark` unless `data-theme="light"`, or `data-theme="dark"` on `<html>`. Contrast is each token against the background it sits on (WCAG 2 ratio).

| Token | Role | Light | Dark | Contrast (light / dark) |
|---|---|---|---|---|
| `--desk` | The desk behind the sheet (lavender; deep night blue in dark) | `#e4e1f5` | `#0e0d22` | a background |
| `--desk-2` | A band on the desk (the session bar) | `#d7d3f0` | `#181634` | 1.13 / 1.09 on `--desk` |
| `--sheet` | The sheet and every card | `#ffffff` | `#232150` | 1.28 / 1.28 on `--desk` |
| `--sheet-2` | A quiet part of the sheet (a nested box) | `#f6f5fd` | `#292656` | 1.08 / 1.07 on `--sheet` |
| `--ink` | Reading text | `#1a1840` | `#efeefc` | 16.82 / 13.03 on `--sheet` |
| `--ink-2` | True secondary text: ledes, notes | `#514d7a` | `#bdbae0` | 7.80 / 8.02 on `--sheet` |
| `--ink-3` | Labels, line numbers, "not checked yet", locked (still 4.5:1) | `#5a5780` | `#a6a3cb` | 6.75 / 6.21 on `--sheet` |
| `--pen` | The student's own pen: their lines and nothing else (the Display panel's pen colour) | `#2b22b5` | `#c9c4ff` | 10.51 / 9.13 on `--sheet` |
| `--pen-ink` | Text on a fill of the pen (changes with the pen) | `#ffffff` | `#14123a` | 10.51 / 10.89 on `--pen` |
| `--pen-soft` | Soft tint of the pen: the line being written (changes with the pen) | `#eceafb` | `#2a2760` | a background |
| `--go` | The one filled action; the edge of an outlined one; selected things | `#4a3ae8` | `#a69eff` | 6.86 / 6.38 on `--sheet` |
| `--on-go` | Text on the filled action | `#ffffff` | `#14123a` | 6.86 / 7.61 on `--go` |
| `--go-ink` | Words in the go colour: links, the words of an outlined or quiet action | `#3a2bcb` | `#bab4ff` | 8.79 / 7.87 on `--sheet` |
| `--go-soft` | Soft tint of go: hover, the chosen one of a group | `#e6e3ff` | `#2d2970` | a background |
| `--go-edge` | The hard edge under the filled button (decorative: it goes when the button is pressed) | `#2c1fb0` | `#6f66d9` | 10.88 / 3.26 on `--sheet` |
| `--here` | "You are here": position only (the pin, the current skill and region) | `#cf2a70` | `#ff82b6` | 4.98 / 6.49 on `--sheet` |
| `--here-ink` | Words in the "you are here" pink | `#a81a58` | `#ff9cc5` | 7.11 / 7.70 on `--sheet` |
| `--here-soft` | Soft pink: behind a "you are here" chip | `#ffe2ee` | `#4a1b3c` | a background |
| `--on-here` | Text on the pink | `#ffffff` | `#3a0a22` | 4.98 / 7.32 on `--here` |
| `--focus` | Keyboard focus ring, 3 px (= --here: the keyboard's place) | `var(--here)` (#cf2a70) | `#ff82b6` | 4.98 / 6.49 on `--sheet` |
| `--mark` | "Look again": the mark itself (the magnifier's disc, a band's edge) | `#a85f00` | `#f2a93b` | 4.88 / 7.48 on `--sheet` |
| `--mark-soft` | The amber band behind the line to look at again | `#ffebc2` | `#43320b` | a background |
| `--on-mark` | Text and icons on the amber mark | `#ffffff` | `#2c2410` | 4.88 / 7.69 on `--mark` |
| `--celebrate` | A finished thing's stamp (the green of "follows"): decoration, never a status by itself | `#09704f` | `#5ad6a8` | 6.10 / 8.27 on `--sheet` |
| `--celebrate-soft` | Soft green: behind a stamp | `#d9f4e8` | `#143b31` | a background |
| `--on-celebrate` | Text on the stamp's green | `#ffffff` | `#0b2a20` | 6.10 / 8.50 on `--celebrate` |
| `--ok` | Follows, done: the tick on a line that checks out, with its word | `#09704f` | `#5ad6a8` | 6.10 / 8.27 on `--sheet` |
| `--ok-soft` | Soft green: a solved problem's note | `#d9f4e8` | `#143b31` | a background |
| `--warn` | "Look again": its words (amber, never red) | `#6f4300` | `#ffdc92` | 8.47 / 11.32 on `--sheet` |
| `--warn-soft` | Soft amber: the coach's box, an unreadable line | `#fff6e1` | `#2c2410` | a background |
| `--neutral` | Status "not checked yet", locked: icon and words | `var(--ink-3)` (#5a5780) | `#a6a3cb` | 6.75 / 6.21 on `--sheet` |
| `--neutral-soft` | Soft grey-violet: quiet fills | `#eeedf6` | `#262351` | a background |
| `--rule` | Dividers between parts (decorative: never the only boundary of a control) | `#d5d1ec` | `#3d3a6b` | 1.48 / 1.43 on `--sheet` |
| `--edge` | The edge of the sheet and of a card (decorative, with the shadow) | `#bdb8e2` | `#4a4680` | 1.89 / 1.76 on `--sheet` |
| `--rule-strong` | Borders that are the boundary of a control: outlined inputs (3:1) | `#766fae` | `#827ebc` | 4.51 / 4.03 on `--sheet` |
| `--night` | The top bar | `#1e1a56` | `#0a0919` | a background |
| `--on-night` | Words on the top bar | `#ffffff` | `#f1f0ff` | 15.70 / 17.49 on `--night` |
| `--on-night-2` | Quieter words and icons on the top bar | `#cfcbf5` | `#b9b6dd` | 10.11 / 10.13 on `--night` |
| `--night-pill` | A pressed or hovered thing on the top bar | `#35308a` | `#2b2768` | 1.45 / 1.49 on `--night` |
| `--teacher-soft` | The one tinted surface of the teacher's side | `#e3f0f2` | `#14303a` | a background |
| `--swatch-teal` | The Display panel's indigo pen dot: that pen's ink (beside the word "Indigo"; the accent id stays teal) | `#2b22b5` | `#c9c4ff` | 10.51 / 9.13 on `--sheet` |
| `--swatch-coral` | The Display panel's brown pen dot: that pen's ink (beside the word "Brown"; the accent id stays coral) | `#76382d` | `#eeb4a7` | 8.85 / 8.34 on `--sheet` |
| `--swatch-violet` | The Display panel's purple pen dot: that pen's ink (beside the word "Purple") | `#7b1fa2` | `#e3b5ff` | 8.20 / 8.77 on `--sheet` |
| `--swatch-blue` | The Display panel's blue pen dot: that pen's ink (beside the word "Blue") | `#0b5cad` | `#8fc0ff` | 6.67 / 7.94 on `--sheet` |
| `--swatch-green` | The Display panel's teal pen dot: that pen's ink (beside the word "Teal") | `#005356` | `#7fd0d4` | 8.85 / 8.45 on `--sheet` |

### Accents

An accent (`data-accent` on `<html>`) is the colour of the student's own pen and changes only `--pen`, `--pen-ink` and `--pen-soft`. Indigo is the default (no attribute, or `data-accent="teal"`, the slot's old name). The go violet, status, position, picture and region colors never change with the accent.

| Accent | Theme | --pen | --pen-ink | --pen-soft | pen-ink on pen | pen on sheet | pen on desk | pen on pen-soft | ink-2/3 on pen-soft |
|---|---|---|---|---|---|---|---|---|---|
| teal | light | `#2b22b5` | `#ffffff` | `#eceafb` | 10.51 | 10.51 | 8.20 | 8.87 | 5.70 |
| teal | dark | `#c9c4ff` | `#14123a` | `#2a2760` | 10.89 | 9.13 | 11.66 | 8.23 | 5.60 |
| coral | light | `#76382d` | `#ffffff` | `#f6ebe8` | 8.85 | 8.85 | 6.90 | 7.57 | 5.78 |
| coral | dark | `#eeb4a7` | `#14123a` | `#3c2a3e` | 9.96 | 8.34 | 10.66 | 7.36 | 5.48 |
| violet | light | `#7b1fa2` | `#ffffff` | `#f3e6f8` | 8.20 | 8.20 | 6.40 | 6.83 | 5.62 |
| violet | dark | `#e3b5ff` | `#14123a` | `#35265c` | 10.46 | 8.77 | 11.21 | 7.78 | 5.51 |
| blue | light | `#0b5cad` | `#ffffff` | `#e2edf9` | 6.67 | 6.67 | 5.20 | 5.63 | 5.70 |
| blue | dark | `#8fc0ff` | `#14123a` | `#1f2d5c` | 9.47 | 7.94 | 10.14 | 7.02 | 5.49 |
| green | light | `#005356` | `#ffffff` | `#e0eeee` | 8.85 | 8.85 | 6.91 | 7.44 | 5.67 |
| green | dark | `#7fd0d4` | `#14123a` | `#1c3350` | 10.09 | 8.45 | 10.80 | 7.25 | 5.32 |

### Winter looks

A winter look (`data-season` on `<html>`, the Display panel's "Winter look") changes none of the tokens above. It has four picture colors of its own, used only by the winter pieces outside the page. Each clears 3:1 on the desk (white snow in light: on the trees and the night bar), sits at least 30° of hue from "look again" and "you are here", and stays at least 9 (CIEDE2000) from every status color in every simulated vision.

| Look | Theme | Token | Color | Contrast | Nearest warned hue | Nearest status color |
|---|---|---|---|---|---|---|
| holiday | light | `--season-a` | `#2a4c32` | 7.52 on `--desk` | 82° | 9.7 (`--ok`, deuteranopia) |
| holiday | light | `--season-b` | `#14361d` | 10.40 on `--desk` | 82° | 13.0 (`--warn`, protanopia) |
| holiday | light | `--season-c` | `#a75eac` | 3.39 on `--desk` | 36° | 10.4 (`--neutral`, protanopia) |
| holiday | light | `--season-snow` | `#ffffff` | 9.64 on `--season-a`, `--season-b`, `--night` | no hue | 35.9 (`--here`, deuteranopia) |
| holiday | dark | `--season-a` | `#4b916e` | 5.07 on `--desk` | 75° | 18.1 (`--here`, deuteranopia) |
| holiday | dark | `--season-b` | `#376a50` | 3.04 on `--desk` | 75° | 31.3 (`--neutral`, tritanopia) |
| holiday | dark | `--season-c` | `#ad6fb2` | 5.18 on `--desk` | 31° | 9.8 (`--neutral`, deuteranopia) |
| holiday | dark | `--season-snow` | `#bccaf4` | 11.73 on `--desk` | 85° | 9.5 (`--neutral`, deuteranopia) |
| winter | light | `--season-a` | `#4d7ca4` | 3.46 on `--desk` | 116° | 10.1 (`--neutral`, deuteranopia) |
| winter | light | `--season-b` | `#173852` | 9.51 on `--desk` | 116° | 11.9 (`--here`, protanopia) |
| winter | light | `--season-c` | `#2d86ab` | 3.21 on `--desk` | 131° | 11.9 (`--neutral`, deuteranopia) |
| winter | light | `--season-snow` | `#ffffff` | 4.44 on `--season-a`, `--season-b`, `--night` | no hue | 35.9 (`--here`, deuteranopia) |
| winter | dark | `--season-a` | `#5a81a4` | 4.65 on `--desk` | 109° | 10.0 (`--here`, protanopia) |
| winter | dark | `--season-b` | `#426a8c` | 3.34 on `--desk` | 110° | 18.7 (`--here`, protanopia) |
| winter | dark | `--season-c` | `#a5defa` | 13.12 on `--desk` | 126° | 9.6 (`--ok`, tritanopia) |
| winter | dark | `--season-snow` | `#bccaf4` | 11.73 on `--desk` | 85° | 9.5 (`--neutral`, deuteranopia) |

### Every pair the test checks

The lowest ratio over the five accents, in light and dark. Text needs 4.5:1; borders and icons 3:1; under `prefers-contrast: more` the softer inks need 7:1 and `--rule` 3:1.

| Kind | Foreground | Background | Needs | Light | Dark |
|---|---|---|---|---|---|
| text | `--ink` | `--desk` | 4.5:1 | 13.12 | 16.65 |
| text | `--ink` | `--sheet` | 4.5:1 | 16.82 | 13.03 |
| text | `--ink` | `--sheet-2` | 4.5:1 | 15.54 | 12.16 |
| text | `--ink` | `--pen-soft` | 4.5:1 | 14.00 | 11.17 |
| text | `--ink` | `--go-soft` | 4.5:1 | 13.45 | 11.01 |
| text | `--ink` | `--mark-soft` | 4.5:1 | 14.35 | 10.77 |
| text | `--ink` | `--ok-soft` | 4.5:1 | 14.46 | 10.77 |
| text | `--ink` | `--warn-soft` | 4.5:1 | 15.63 | 13.39 |
| text | `--ink` | `--neutral-soft` | 4.5:1 | 14.48 | 12.70 |
| text | `--ink` | `--celebrate-soft` | 4.5:1 | 14.46 | 10.77 |
| text | `--ink` | `--here-soft` | 4.5:1 | 13.91 | 12.10 |
| text | `--ink` | `--teacher-soft` | 4.5:1 | 14.43 | 12.09 |
| text | `--ink-2` | `--desk` | 4.5:1 | 6.09 | 10.25 |
| text | `--ink-2` | `--sheet` | 4.5:1 | 7.80 | 8.02 |
| text | `--ink-2` | `--sheet-2` | 4.5:1 | 7.20 | 7.48 |
| text | `--ink-2` | `--pen-soft` | 4.5:1 | 6.49 | 6.87 |
| text | `--ink-2` | `--go-soft` | 4.5:1 | 6.24 | 6.77 |
| text | `--ink-2` | `--mark-soft` | 4.5:1 | 6.65 | 6.63 |
| text | `--ink-2` | `--ok-soft` | 4.5:1 | 6.71 | 6.63 |
| text | `--ink-2` | `--warn-soft` | 4.5:1 | 7.25 | 8.24 |
| text | `--ink-2` | `--neutral-soft` | 4.5:1 | 6.72 | 7.81 |
| text | `--ink-2` | `--celebrate-soft` | 4.5:1 | 6.71 | 6.63 |
| text | `--ink-2` | `--here-soft` | 4.5:1 | 6.45 | 7.44 |
| text | `--ink-2` | `--teacher-soft` | 4.5:1 | 6.69 | 7.44 |
| text | `--ink-3` | `--desk` | 4.5:1 | 5.27 | 7.93 |
| text | `--ink-3` | `--sheet` | 4.5:1 | 6.75 | 6.21 |
| text | `--ink-3` | `--sheet-2` | 4.5:1 | 6.24 | 5.79 |
| text | `--ink-3` | `--pen-soft` | 4.5:1 | 5.62 | 5.32 |
| text | `--ink-3` | `--go-soft` | 4.5:1 | 5.40 | 5.25 |
| text | `--ink-3` | `--mark-soft` | 4.5:1 | 5.76 | 5.13 |
| text | `--ink-3` | `--ok-soft` | 4.5:1 | 5.81 | 5.13 |
| text | `--ink-3` | `--warn-soft` | 4.5:1 | 6.28 | 6.38 |
| text | `--ink-3` | `--neutral-soft` | 4.5:1 | 5.81 | 6.05 |
| text | `--ink-3` | `--celebrate-soft` | 4.5:1 | 5.81 | 5.13 |
| text | `--ink-3` | `--here-soft` | 4.5:1 | 5.58 | 5.76 |
| text | `--ink-3` | `--teacher-soft` | 4.5:1 | 5.79 | 5.76 |
| text | `--ink` | `--desk-2` | 4.5:1 | 11.59 | 15.21 |
| text | `--ink-2` | `--desk-2` | 4.5:1 | 5.37 | 9.36 |
| text | `--sheet` | `--ink` | 4.5:1 | 16.82 | 13.03 |
| text | `--pen-ink` | `--pen` | 4.5:1 | 6.67 | 9.47 |
| text | `--on-go` | `--go` | 4.5:1 | 6.86 | 7.61 |
| text | `--on-mark` | `--mark` | 4.5:1 | 4.88 | 7.69 |
| text | `--on-celebrate` | `--celebrate` | 4.5:1 | 6.10 | 8.50 |
| text | `--on-here` | `--here` | 4.5:1 | 4.98 | 7.32 |
| text | `--ok` | `--sheet` | 4.5:1 | 6.10 | 8.27 |
| text | `--ok` | `--sheet-2` | 4.5:1 | 5.64 | 7.72 |
| text | `--ok` | `--desk` | 4.5:1 | 4.76 | 10.57 |
| text | `--ok` | `--ok-soft` | 4.5:1 | 5.25 | 6.84 |
| text | `--on-celebrate` | `--ok` | 4.5:1 | 6.10 | 8.50 |
| text | `--neutral` | `--sheet-2` | 4.5:1 | 6.24 | 5.79 |
| text | `--ok` | `--go-soft` | 4.5:1 | 4.88 | 6.99 |
| text | `--ok` | `--here-soft` | 4.5:1 | 5.04 | 7.68 |
| text | `--go-ink` | `--ok-soft` | 4.5:1 | 7.56 | 6.51 |
| text | `--go-ink` | `--here-soft` | 4.5:1 | 7.27 | 7.31 |
| text | `--here-ink` | `--ok-soft` | 4.5:1 | 6.11 | 6.36 |
| text | `--warn` | `--sheet` | 4.5:1 | 8.47 | 11.32 |
| text | `--warn` | `--desk` | 4.5:1 | 6.61 | 14.47 |
| text | `--warn` | `--warn-soft` | 4.5:1 | 7.88 | 11.64 |
| text | `--warn` | `--mark-soft` | 4.5:1 | 7.23 | 9.36 |
| text | `--neutral` | `--sheet` | 4.5:1 | 6.75 | 6.21 |
| text | `--neutral` | `--neutral-soft` | 4.5:1 | 5.81 | 6.05 |
| text | `--pen` | `--sheet` | 4.5:1 | 6.67 | 7.94 |
| text | `--pen` | `--sheet-2` | 4.5:1 | 6.16 | 7.41 |
| text | `--pen` | `--desk` | 4.5:1 | 5.20 | 10.14 |
| text | `--pen` | `--pen-soft` | 4.5:1 | 5.63 | 7.02 |
| text | `--pen` | `--mark-soft` | 4.5:1 | 5.69 | 6.56 |
| text | `--pen` | `--ok-soft` | 4.5:1 | 5.73 | 6.56 |
| text | `--pen` | `--warn-soft` | 4.5:1 | 6.20 | 8.16 |
| text | `--go` | `--sheet` | 4.5:1 | 6.86 | 6.38 |
| text | `--go` | `--desk` | 4.5:1 | 5.35 | 8.15 |
| text | `--go` | `--go-soft` | 4.5:1 | 5.49 | 5.39 |
| text | `--go-ink` | `--sheet` | 4.5:1 | 8.79 | 7.87 |
| text | `--go-ink` | `--sheet-2` | 4.5:1 | 8.12 | 7.34 |
| text | `--go-ink` | `--desk` | 4.5:1 | 6.86 | 10.06 |
| text | `--go-ink` | `--desk-2` | 4.5:1 | 6.06 | 9.19 |
| text | `--go-ink` | `--go-soft` | 4.5:1 | 7.03 | 6.65 |
| text | `--go-ink` | `--warn-soft` | 4.5:1 | 8.18 | 8.09 |
| text | `--here-ink` | `--sheet` | 4.5:1 | 7.11 | 7.70 |
| text | `--here-ink` | `--desk` | 4.5:1 | 5.55 | 9.84 |
| text | `--here-ink` | `--here-soft` | 4.5:1 | 5.88 | 7.15 |
| text | `--on-night` | `--night` | 4.5:1 | 15.70 | 17.49 |
| text | `--on-night-2` | `--night` | 4.5:1 | 10.11 | 10.13 |
| text | `--on-night` | `--night-pill` | 4.5:1 | 10.82 | 11.71 |
| text | `--night` | `--on-night` | 4.5:1 | 15.70 | 17.49 |
| border / icon | `--pen` | `--sheet` | 3:1 | 6.67 | 7.94 |
| border / icon | `--pen` | `--desk` | 3:1 | 5.20 | 10.14 |
| border / icon | `--go` | `--sheet` | 3:1 | 6.86 | 6.38 |
| border / icon | `--go` | `--desk` | 3:1 | 5.35 | 8.15 |
| border / icon | `--focus` | `--sheet` | 3:1 | 4.98 | 6.49 |
| border / icon | `--focus` | `--desk` | 3:1 | 3.88 | 8.30 |
| border / icon | `--focus` | `--night` | 3:1 | 3.15 | 8.56 |
| border / icon | `--focus` | `--mark-soft` | 3:1 | 4.25 | 5.37 |
| border / icon | `--focus` | `--go-soft` | 3:1 | 3.98 | 5.49 |
| border / icon | `--here` | `--sheet` | 3:1 | 4.98 | 6.49 |
| border / icon | `--here` | `--desk` | 3:1 | 3.88 | 8.30 |
| border / icon | `--ok` | `--sheet` | 3:1 | 6.10 | 8.27 |
| border / icon | `--ok` | `--desk` | 3:1 | 4.76 | 10.57 |
| border / icon | `--warn` | `--sheet` | 3:1 | 8.47 | 11.32 |
| border / icon | `--warn` | `--desk` | 3:1 | 6.61 | 14.47 |
| border / icon | `--mark` | `--sheet` | 3:1 | 4.88 | 7.48 |
| border / icon | `--mark` | `--desk` | 3:1 | 3.81 | 9.56 |
| border / icon | `--mark` | `--mark-soft` | 3:1 | 4.16 | 6.19 |
| border / icon | `--mark` | `--warn-soft` | 3:1 | 4.54 | 7.69 |
| border / icon | `--neutral` | `--sheet` | 3:1 | 6.75 | 6.21 |
| border / icon | `--rule-strong` | `--sheet` | 3:1 | 4.51 | 4.03 |
| border / icon | `--rule-strong` | `--desk` | 3:1 | 3.52 | 5.15 |
| border / icon | `--celebrate` | `--sheet` | 3:1 | 6.10 | 8.27 |
| border / icon | `--celebrate` | `--desk` | 3:1 | 4.76 | 10.57 |
| border / icon | `--rule-strong` | `--sheet-2` | 3:1 | 4.17 | 3.76 |
| border / icon | `--go` | `--sheet-2` | 3:1 | 6.34 | 5.95 |
| border / icon | `--go` | `--go-soft` | 3:1 | 5.49 | 5.39 |
| border / icon | `--ok` | `--ok-soft` | 3:1 | 5.25 | 6.84 |
| border / icon | `--here` | `--here-soft` | 3:1 | 4.12 | 6.03 |
| border / icon | `--swatch-teal` | `--sheet` | 3:1 | 10.51 | 9.13 |
| border / icon | `--swatch-coral` | `--sheet` | 3:1 | 8.85 | 8.34 |
| border / icon | `--swatch-violet` | `--sheet` | 3:1 | 8.20 | 8.77 |
| border / icon | `--swatch-blue` | `--sheet` | 3:1 | 6.67 | 7.94 |
| border / icon | `--swatch-green` | `--sheet` | 3:1 | 8.85 | 8.45 |
| contrast: more | `--rule` | `--sheet` | 3:1 | 4.51 | 4.75 |
| contrast: more | `--rule` | `--desk` | 3:1 | 3.52 | 6.07 |
| contrast: more | `--ink-2` | `--sheet` | 7:1 | 10.95 | 11.55 |
| contrast: more | `--ink-3` | `--sheet` | 7:1 | 9.73 | 10.28 |
| contrast: more | `--ink-2` | `--desk` | 7:1 | 8.54 | 14.76 |
| contrast: more | `--ink-3` | `--desk` | 7:1 | 7.59 | 13.13 |

### "Look again" and the stamp

| Theme | --warn | --celebrate | HSL hue apart | OKLCH hue apart |
|---|---|---|---|---|
| light | `#6f4300` (36°) | `#09704f` (161°) | 125° | 96° |
| dark | `#ffdc92` (41°) | `#5ad6a8` (158°) | 117° | 81° |

Both need at least 30°.

### Region colors (skill tree)

Strong: borders, icons, lit marks (3:1 on sheet, desk and its own soft fill). Soft: fills under text (ink, ink-2 and ink-3 at 4.5:1). A region icon's words (`.te-icon__text`, bold .85rem: text, so 4.5:1) are `--ink` on the soft fill; the strong color stays on its border and on the drawn icons.

| Region | Light strong / soft | Dark strong / soft | Strong on sheet (L / D) | ink-3 on soft (L / D) | Icon words on soft (L / D) |
|---|---|---|---|---|---|
| foundations | `#343344` / `#efeef6` | `#dbd4c7` / `#2e2c4f` | 12.33 / 10.15 | 5.86 / 5.49 | 14.60 / 11.52 |
| number | `#8c5d0a` / `#ffedd7` | `#f8c658` / `#3b2e14` | 5.70 / 9.40 | 5.90 / 5.50 | 14.69 / 11.54 |
| expressions | `#036357` / `#d8f8f1` | `#67af99` / `#19372e` | 7.18 / 5.81 | 5.99 / 5.36 | 14.91 / 11.25 |
| linear-equations | `#3363e0` / `#e9f0fe` | `#91b8fe` / `#243047` | 5.25 / 7.47 | 5.90 / 5.49 | 14.70 / 11.52 |
| systems | `#5031b7` / `#eeeffd` | `#988bff` / `#2e2d46` | 8.52 / 5.32 | 5.92 / 5.52 | 14.74 / 11.59 |
| functions | `#76376f` / `#ffe8fb` | `#c087c6` / `#3b283d` | 8.25 / 5.35 | 5.85 / 5.60 | 14.57 / 11.76 |
| linear-functions | `#268246` / `#e0f7e4` | `#addc9e` / `#25361f` | 4.81 / 9.62 | 5.98 / 5.36 | 14.89 / 11.26 |
| exponential | `#873426` / `#fdece8` | `#d38c57` / `#422a19` | 8.24 / 5.45 | 5.90 / 5.53 | 14.69 / 11.61 |
| sequences | `#c25098` / `#feeaf4` | `#fca2ca` / `#422733` | 4.29 / 7.94 | 5.88 / 5.56 | 14.65 / 11.66 |
| quadratics | `#dc3b45` / `#feebea` | `#fb608a` / `#44262c` | 4.42 / 5.08 | 5.88 / 5.59 | 14.64 / 11.74 |
| statistics | `#2088b3` / `#e0f4ff` | `#89e3f7` / `#10363e` | 4.01 / 10.25 | 5.97 / 5.39 | 14.86 / 11.30 |
| other | `#5f5c7a` / `#f0eff5` | `#bdb9d6` / `#302e4c` | 6.37 / 7.88 | 5.91 / 5.38 | 14.71 / 11.29 |

### Tile kinds (pictures)

| Kind | Light face / edge | Dark face / edge | Edge on sheet (L / D) | Edge on face (L / D) | Ink on face (L / D) |
|---|---|---|---|---|---|
| x2 | `#edf0fe` / `#335cbb` | `#004479` / `#ccd1fc` | 6.20 / 10.03 | 5.46 / 6.70 | 14.81 / 8.70 |
| x | `#b6eed5` / `#1f7e61` | `#2d362c` / `#80b29f` | 4.98 / 6.25 | 3.84 / 5.24 | 12.96 / 10.92 |
| 1 | `#cddc74` / `#535b06` | `#515727` / `#c9d871` | 7.33 / 9.64 | 4.91 / 4.94 | 11.28 / 6.67 |
| other | `#e7caff` / `#806a8d` | `#2f1f36` / `#cd7ff5` | 4.81 / 5.66 | 3.27 / 5.80 | 11.44 / 13.36 |

### Telling colors apart

The closest two colors of each set (CIEDE2000; about 2 is a just-noticeable difference), as seen with typical color vision and simulated protanopia, deuteranopia and tritanopia (Machado, Oliveira and Fernandes 2009, severity 1, in linear RGB). Region fills are reported, not required: a fill always comes with its strong border, the region's name and its icon.

| Theme | Set | Needs | Typical | Protanopia | Deuteranopia | Tritanopia |
|---|---|---|---|---|---|---|
| light | Region colors (strong) | ≥ 9 | 16.4 (linear-equations / systems) | 9.5 (sequences / statistics) | 10.1 (linear-equations / statistics) | 9.6 (expressions / linear-functions) |
| light | Region fills (soft) | reported | 1.8 (exponential / quadratics) | 0.5 (linear-equations / systems) | 0.4 (linear-equations / statistics) | 0.6 (sequences / quadratics) |
| light | Tile faces | ≥ 10 | 16.2 (x2 / other) | 11.6 (x2 / other) | 10.5 (x2 / other) | 10.9 (x2 / 1) |
| light | Tile edges | ≥ 10 | 21.1 (x2 / other) | 13.0 (x2 / other) | 16.3 (x2 / other) | 11.6 (x2 / x) |
| dark | Region colors (strong) | ≥ 9 | 14.1 (functions / sequences) | 9.4 (systems / functions) | 9.3 (linear-equations / systems) | 9.4 (number / sequences) |
| dark | Region fills (soft) | reported | 3.2 (sequences / quadratics) | 0.8 (linear-equations / systems) | 1.0 (functions / statistics) | 1.5 (exponential / quadratics) |
| dark | Tile faces | ≥ 10 | 16.5 (x / 1) | 14.9 (x2 / other) | 14.8 (x2 / other) | 12.8 (x / 1) |
| dark | Tile edges | ≥ 10 | 22.4 (x2 / other) | 19.0 (x2 / other) | 15.5 (x2 / other) | 13.4 (x2 / 1) |

### Type, space, shape and motion tokens

| Token | Value |
|---|---|
| `--font-heading` | `'Bricolage Grotesque', 'Bricolage Fallback', 'Atkinson Hyperlegible Next', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--font-body` | `'Atkinson Hyperlegible Next', 'Atkinson Fallback', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--font-math` | `'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--t-xs` | `.875rem` |
| `--t-sm` | `1rem` |
| `--t-md` | `1.125rem` |
| `--t-lg` | `1.375rem` |
| `--t-xl` | `1.875rem` |
| `--t-problem` | `1.625rem` |
| `--t-sup` | `.72em` |
| `--t-rel-sm` | `.85em` |
| `--t-rel-md` | `1.15em` |
| `--t-rel-lg` | `1.3em` |
| `--t-rel-xl` | `1.6em` |
| `--t-line-hint` | `clamp(.875rem, (100vw - 8.75rem) / 11.8, .85em)` |
| `--t-display` | `clamp(2.2rem, 10vw, 3.2rem)` |
| `--space-1` | `.25rem` |
| `--space-2` | `.5rem` |
| `--space-3` | `.75rem` |
| `--space-4` | `1rem` |
| `--space-5` | `1.5rem` |
| `--space-6` | `2rem` |
| `--space-7` | `3rem` |
| `--space-8` | `4rem` |
| `--gap-1` | `.5rem` |
| `--gap-2` | `1rem` |
| `--gap-3` | `1.5rem` |
| `--radius-sm` | `8px` |
| `--radius` | `14px` |
| `--radius-lg` | `22px` |
| `--radius-pill` | `999px` |
| `--shadow-1` | `0 1px 0 rgba(30, 26, 86, .06), 0 8px 24px -12px rgba(30, 26, 86, .28)` |
| `--shadow-2` | `0 2px 4px rgba(30, 26, 86, .10), 0 14px 36px -8px rgba(30, 26, 86, .32)` |
| `--dur-quick` | `160ms` |
| `--dur-solve` | `600ms` |
| `--dur-skill` | `1400ms` |
| `--dur-snow` | `16000ms` |
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` |

Dark shadows: `--shadow-1` `0 1px 0 rgba(0, 0, 0, .3), 0 10px 28px -12px rgba(0, 0, 0, .7)`, `--shadow-2` `0 2px 4px rgba(0, 0, 0, .4), 0 14px 36px -8px rgba(0, 0, 0, .75)`. Under `prefers-reduced-motion: reduce` every `--dur-*` is `0ms`.
<!-- tokens:end -->

## Type

### Faces

Two families come through the one Google Fonts `<link>` in `src/shell.html` (`display=swap`, only the weights used);
the Teacher app, the skill tree explorer and the pictures dev page get a copy of that line from `build.js`, and the
school build (`scripts/self-host.js`) carries the same faces as files from the two `@fontsource` packages. When Google
Fonts can't be reached, each falls back to a device face sized to match (`size-adjust` in the `@font-face` rules of
`src/style.css`), so a line keeps its length when the web face arrives or never does. The browser tests measure those
fallbacks; `scripts/design-shots.js` serves the real faces when `DESIGN_FONTS` is set.

| Token | Face and weights | Fallbacks | Used for |
|---|---|---|---|
| `--font-heading` | Bricolage Grotesque 600, 700 | `'Bricolage Fallback'` (Arial, Helvetica, Liberation Sans, DejaVu Sans, size-adjusted), then the body face, `sans-serif` | headings and names only: page and card titles, a skill's name, the verb of a problem |
| `--font-body` | Atkinson Hyperlegible Next 400, 600, 700 | `'Atkinson Fallback'` (Arial, Helvetica, Liberation Sans, DejaVu Sans, size-adjusted), `Verdana`, `system-ui`, `sans-serif` | everything else: reading text, hints, labels, buttons |
| `--font-math` | Atkinson Hyperlegible Next | `'Atkinson Hyperlegible'`, `Verdana`, `system-ui`, `sans-serif` | the student's lines and all math: the problem, the lines, the keys, worked examples, the check-up |

- **Why Bricolage Grotesque.** A display grotesque with some character at large sizes: it makes a title look like a
  title without a second color, and it is plainly not the reading face. It is used at 600 and 700 only, and never for
  a sentence. Its package was already a devDependency, so it added none.
- **Why Atkinson Hyperlegible Next.** Drawn so look-alike characters can't be mixed up (`1` / `l` / `I`, a slashed zero),
  with tabular digits so lines of math line up. Proportional, not monospaced, so a long line still fits a phone.
- **No serif, no italics, no handwriting face.** Bricolage Grotesque has no italic and Atkinson's is not loaded; no rule
  asks for one (`test/tokens.js`). A note is told from its line by size and ink, not by slant.
- **The zero.** Atkinson Hyperlegible Next has one zero glyph, drawn with a slash, and no plain alternate (its feature
  list is `ccmp`, `frac`, `locl`, `pnum`, `tnum`). So a 0 in math shows its slash whatever the stylesheet says. The
  `slashed-zero` setting is asked for only in the save-code and class-code boxes, where it also holds when a fallback
  face draws the code.
- **Weight carries meaning:** 400 for reading, 600 for labels, 700 for headings, buttons and the problem.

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

Five sizes by role, in rem so they follow the text size. Every `font-size` in `src/style.css`, `src/teacher.css` and
`src/tree-explorer.css` is one of these tokens (`test/tokens.js`; the exceptions are the two root sizes below, `pt` in
print, and SVG text in a picture's own units).

| Token | Size (at 16 px) | Role |
|---|---|---|
| `--t-xs` | 14 px | labels and status words; nothing a student reads is smaller |
| `--t-sm` | 16 px | buttons, secondary reading, a typed answer box |
| `--t-md` | 18 px | reading text and hints (the page's own size) |
| `--t-lg` | 22 px | the student's lines, lines of math, card titles |
| `--t-xl` | 30 px | page titles |
| `--t-problem` | 26 px | the problem statement |

**Headings** (step R2): one scale in the heading face at 700. A sheet's own title (the check-up card, "Find the
mistake", a session step, a Regents question, the tree's region) is the page-title size, 30 px; the problem statement
is 26 px. Then three styles by level: `h2` a section, 22 px; `h3` a box or a card, 18 px; `h4` a small heading, 16 px.
A heading with no rule of its own takes its level's style, never the browser's; a lower level is never bigger than the
level above it, and headings never skip a level.

`--t-sup`, `--t-rel-sm`, `--t-rel-md`, `--t-rel-lg` and `--t-rel-xl` are sizes relative to the words around them (a
raised power, a small glyph inside a line, the projector view). `--t-display` is a number shown large on the teacher
page. `--t-bar` and `--t-bar-name` are the words of one row across a phone (the top bar, step Q8): the button and reading
sizes, but never wider than the window has room for. `--t-line` is a student's line: `--t-lg` times the step
`sheet.lineScale` gives a long one (at most a fifth smaller), never under 16 px. At Extra large the smallest step is the full
size of the usual text. Body line height 1.45; headings 1.2.

### Text sizes

Three sizes, set by `data-text` on `<html>` (the display panel, step 5, sets it for the visit only; nothing is stored):

| Size | Attribute | Root font size | 1 rem (browser default 16 px) |
|---|---|---|---|
| Default | none | 100% (the browser's own size, so a reader's browser setting still counts) | 16 px (reading text 18 px) |
| Large | `data-text="large"` | 112.5% | 18 px (reading text about 20 px) |
| Extra large | `data-text="xl"` | 125% | 20 px (reading text 22.5 px) |

Since "Trail" the default reading text is 18 px (it was 16), so Large and Extra large scale by less than they did
(118.75% and 137.5% before) and reach about the same real sizes.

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

`--space-1` (0.25rem) to `--space-8` (4rem): 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4 rem, a 4 px base. Three vertical gaps
are named for their job: `--gap-1` (8 px) inside a group, `--gap-2` (16 px) between groups, `--gap-3` (24 px) between
sections; the page, its views and its panels use them, and each rebuilt screen moves its own gaps onto them. A written
line is `--row` (3rem). Related things sit close, unrelated things far apart. The page keeps a 16 px side gutter and
never scrolls sideways at 320 px with default and large text, or at 360 px with extra large text. Touch targets are at
least 44 by 44 px. Two controls that look as small as the words they are ("Line 1" in the note, a line of a worked
example) get that room from a see-through `::before` 44 px tall; it may lie over plain words, never over another control's
letters, and the lines of an example keep 44 px each and a gap (step Q11, `E2E_ONLY=access`).

## Shape

- Buttons and chips are pills (`--radius-pill`). Small things take `--radius-sm` (8 px), controls and boxes `--radius`
  (14 px), the sheet and cards `--radius-lg` (22 px).
- **Shadows.** `--shadow-1` is the sheet's and the cards' on the desk, always with their `--edge`. `--shadow-2` is for
  things that float over the page: the phone drawer, the glossary card, the Display panel, the "Your code" panel and
  the "More" list. Both are soft and tinted with the night violet.
- **Focus** is always visible: a `--focus` outline (the pink of position) at least 3 px wide, 2 px outside the control.
  A heading or a line the page moves the focus to (`tabindex="-1"`) gets a short `--focus` bar in its left margin
  instead of a box around it.

## Motion

`--dur-quick` (160 ms): a margin note slides in 8 px from the margin as it fades, the hint ladder's strokes fill.
`--dur-solve` and `--dur-skill` time the celebrations. Under `prefers-reduced-motion: reduce` every duration is `0ms`.
Nothing moves on its own except a celebration the student caused.

## Components

### Buttons

Five written looks (step R2). Every control on the student pages is one of them, a tool of the top bar, one of the two
main tabs, or one of the page's own small parts (a line, a skill, a math word). Nothing that can be pressed looks like
plain bold body text: each has a fill, an edge, an underline or an icon (`test/e2e.js`, `E2E_ONLY=controls`, reads
every control on the main screens and fails on one that does not, and holds the number of different drawings).

| Look | Class | Drawn as | Used for |
|---|---|---|---|
| **Primary** | `.btn--primary` | filled in `--go` with `--on-go` words, a pill, a 3 px `--go-edge` under it | the one thing to do next; one on a screen |
| **Secondary** | `.btn--ghost` | `--sheet` with a 2 px `--go` edge and `--go-ink` words, a pill | a real action that is not the next one: "See an example", "What's next?", "I'd like a hint" |
| **Quiet link** | `.btn--quiet` | `--go-ink` words with a 2 px underline at rest, no edge | a small action: "Clear", "+ Add a line", "Not today", "Stop for now" |
| **Choice** | `.choice` in every other way to practice and in the asking steps (`modeChoice`, step R8); elsewhere the group's own class (`.ss-sure__btn`, `.dp-opt__face`, `.tab`, `.problem-btn`) | a box with a 1 px `--rule-strong` edge | one of several to pick from |
| | the check-up card's three answers (`.qc-choice`) | the same box, larger: a 2 px edge and a hard `--edge` under it, a mark on a `--go-soft` disc, the words over a quiet line, a chevron; all three drawn the same | "I can do this", "Not sure", "New to me" |
| **Disclosure** | `summary`, `.keys-show` | `--go-ink` bold words and a triangle that turns | opens more of the page in place |

- **One selected style** for a choice: a 2 px `--go` edge on the `--go-soft` fill, bold, with its tick where the group
  has one. **One "tried" style** (`.is-tried`): a dashed edge on the quiet `--neutral-soft` fill with softer words, the
  `aside` icon (a ring with a bar) and "Not this one". It is calm on purpose: never red, and never amber, which asks the
  student to look again. **One "right" style** (`.is-right`): a 2 px green edge on the green fill, the tick and its
  words ("this one matches", "Your answer", "Answer"). A pick that can change ("Which move comes first?") is a radio with
  its own round mark, drawn from the tokens in both themes.
- **States.** Hover: the filled button steps to `--go-ink`; the outlined and quiet ones take the `--go-soft` fill.
  Pressed: every button darkens by one clear step, and the filled one sinks 2 px onto its edge when motion is allowed.
  Touch: a `--go-soft` tap highlight. Focus: the page's 3 px `--focus` ring. Disabled: faded to 55% with a not-allowed
  cursor, and the reason in words nearby. Busy: the button keeps its place and look; the thinking row beside it has
  the words. Empty: a box with nothing in it yet says so in a sentence (`--ink-2`), never a blank space.
- **Check my work has one fixed look: filled.** No script restyles it (finding visual-system-3). While it is on the
  page it is the tab's one filled button: any other filled button of the Practice tab (the start button of "Today's
  session", a helper's own action, the "Quick review" card's start) is drawn outlined, with the same words, place and
  job, and is filled again when Check goes (`checkLook` in `src/app.js` outlines the others; it never touches Check).
  At the opening (below) Check is not on the page yet, so the "You are here" card's Start is the filled button.
- **One middle line.** The controls of one row share one middle line, whatever their heights: "+ Add a line" with
  "Math keys" and "More", Check my work with "What's next?" and "See an example" (outlined or underlined).
- **After a solve, Next takes Check's place.** While the work is solved (the verdict is "checks out" and no line has
  changed since), Check is away (`#work.is-solved`: there is nothing to check) and the filled "Next problem" (in a
  session, its "Next") has the focus, directly under the solved band (steps R5 and Q2). The whole check row and the sheet's
  tools are away too. A changed line brings them back and takes Next away.
- **Check is away** also while another step has the sheet (the warm-up, "Find the mistake", "Which move", "Like terms
  practice", a session step with no sheet, a Regents multiple-choice question): then that step's button is the filled
  one. The start button of "Today's session" is filled only when neither Check nor another filled button is on the tab.
- **On a phone** Check my work (or Next in its place) stays at the bottom of the window while its own place in the
  sheet is further down. Behind it is a strip of the sheet with an edge at its top, only while it is really stuck there
  (`#work.is-pinned`, `pinSync` in `src/app.js`, read on scroll and resize): at its own place the button has no strip, and
  the control under it is in full view. Lines the page scrolls to stop above it. (A strip that faded in made the controls
  under it look cut in two; the edge says "this is pinned", as at the foot of the lesson.)
- **Skill tree**: the tab's start button ("Start today's session", or "Practice this skill" under the path when there
  is no session to offer), in the "You are here" strip over the map, is the filled one; the check-up's button beside
  it is outlined. While the drawer shows a filled button ("Practice this skill", "Unlock with a few questions") the
  tab's other filled buttons are outlined until the drawer closes (`treeLook`). "Try the launch" (missions) and
  "Regents practice" are always outlined.
- **The first screen is the quick check-up** (the owner's decision of December 20, 2026): its first card on the Skill
  tree tab, three equal answers and no filled button, no skip and no tabs until its done screen, whose filled button
  is "Start today's session" ("The check-up, the first run and the session", below).
- The browser tests check the rule (`twoFilled` in `test/e2e.js`): at 1280 px and 390 px, through the main states of
  both tabs, the page is scrolled from top to bottom and no stop shows two filled buttons in the window.
- **"Read … aloud"** is the speaker and its words ("Read the problem aloud"), a quiet link at the start of its card's
  own row, always in the same place; while it reads, its words are "Stop reading".
- Every button has words (visible text; an icon-only button where space is short gets an `aria-label`).

### The opening Practice view (the calm sample)

The first Practice screen had 22 controls in its first window on a laptop and 16 on a phone, with Check my work below
the window on the phone. The budget (`test/calm-budget.json` `full`, checked by `test/core.js`): at most 14 controls
and 95 words in the first window at 1366 x 768 and at 390 x 844. Step R3 measures 8 to 13 controls and 57 to 82 words.

**The session's card leads** (step R3; `ssForm`, `ssFormSync`, `openingNow` in `src/app.js`). While the sample
the page opened with is on the sheet and the student has not checked it, cleared it or opened another problem, the
session's box is a card: "Start here today" or "You are here" (`ssKicker`: the words and the color of the skill tree's
strip, by the same `youNow`), "Today's session", the skill, the plan's steps as a row of stops
(`src/session.js` `plan().line`), "n of 3 on your own" as pips, one Start, "Not today"; under it, as one card with it,
"Or pick a problem myself". Never XP, a streak or the rocket: they are on the tree tab. On a laptop the card is the
top of the right column; on a narrower page it is over the sheet. Three states:

1. **The sample untouched.** The card's Start is the one filled button, inside the first window. Check my work is not
   on the page (`#work.is-opening`): there is nothing to check yet.
2. **A line changed.** Check my work is on the page, filled as always; Start is outlined. The card stays a card and
   stays where it is, so nothing jumps while she types.
3. **Her first Check, Clear, or another problem.** The card shrinks to the one-row strip over the sheet (its name
   over its skill, the plan's stops when there is room, Start outlined, "Not today"), and the right column shows the
   open problem's own "You are here" card (its main skill and pips, `hereRender`) over "Pick another problem". The
   page holds the pressed control's place on screen itself when the strip appears (never the browser's scroll
   anchoring).

It is part of the calm sample (`practice.calmSample` in `src/look-config.js`): with that off the session's box is the
strip from the start and Check leads, as in step R2.

While the sample is untouched, these wait until the student's first Check or first change to a line (`calmSync`):

- each line's "Delete step n" (it keeps its place, unseen);
- "+ Add a line" (Enter in a line still adds one) and "Math keys";
- "More" (the sample's own "Clear" stays on its note);
- "What's next?" ("See an example" stays in the check row, and the hint door stays);
- "line n" in the verdict's heading is words, not a button, on the page's own check of the sample.
- under the sheet: the optional check-up's link, "Paste work from paper" and "Have a save code?" (the check-up's
  first card and the tree tab offer the save code from the start).

Everything is back at the first Check, the first key in a line, Clear or a new problem. It is not a `featureOn`
switch: it follows what the student has done.

### The practice sheet (step R3)

The frame of `docs/design-mockups/c/practice.html`. The left rail of problems is gone.

- **The top bar** holds the app's name, the two tabs as a pill switch (first in the bar for Tab), and the tools; on a
  phone the tabs are the bar's second row.
- **The page** (`#view-practice`): one column; from 62rem of room (about 1024 px at the default text size) the sheet
  and a right column, 22rem wide and growing to 27.5rem (440 px at 1366 px). The right column is floated, so what
  follows the sheet in its own column never waits for the right column's height. Order in the right column: the
  session's card (the opening only), "You are here", "Pick another problem". Without the right column (a phone, a tablet, large text on a small laptop) "You are here" and
  "Pick another problem" are one joined card under the sheet, so the sheet stays first.
- **The sheet** (`#work`): the head (the verb as a small label over the math; the math breaks only before "=" or a
  sign that is not inside parentheses, `mathBreaks`; "Read the problem aloud" at the end of the head's own row while
  the problem's text leaves it room, else right under the problem, so the math is cut only when it alone does not fit:
  `headPlace` measures it), the lines, the line tools ("+ Add a line", "Math keys",
  "More"), the check row, the help panel, the coach's card. One left edge (`--text-edge`): the head, a line's own
  text, the tools and the check row start at the same x.
- **A line** is 56 px (`--row`). Its gutter is the trail: the number, then a node (a green disc with a tick: checks
  out; an amber disc with the look mark: look again; a dashed ring: not checked yet), joined by a solid green path
  through the lines that follow, up to the amber stop, and a dashed path through the lines not checked yet. Each
  state keeps its icon and its words: a screen reader hears the node's words, and where the sheet is at least 48rem
  wide the words also show at the line's end ("checks out", "not checked yet"). The line with the focus is tinted
  with `--pen-soft` and its number takes the pen's color. "look again" is a pill on the amber band.
- **Long help** ("What's next?", "See an example") opens in `#help-panel`, across the sheet under the check row. The
  coach's card holds only the verdict, the picture and the newest hint (earlier hints fold under "Earlier help").
  A panel that does not fit under the check row opens with its top 16 px under the window's top (step Q7), and the
  coach's picture is one line, a button with its name ("Picture of line 1", `.pic-fold`), while a panel is open.

**Where the coach's card is drawn** (`marginPlace` in `src/app.js`; the card, `#feedback`, is the last part of the
sheet in the page and no script moves it):

- *Beside its line* (the right column is there): the card's top is level with the line it is about, whichever line
  that is, and a short amber connector ties the two. The right column's cards stay over it when they end above that
  line; when the line is beside them (line 1 or 2) they sit under the card instead. **Nine or more lines:** the
  card of a late line hangs past the sheet's end, and the page is made as tall as the card, so nothing is ever under
  it. **Growing hints:** the card grows downward from the same top; the cards under it move down with it.
- *Under its line* (a narrower page): the card is drawn directly under its line, inside the list, with 1rem of side
  padding and an amber edge; the line keeps the card's height as room under it, so the next line starts under the
  card. **Growing hints:** here too the card grows downward from the same top and the lines under it move down. While
  the student is in the card, the page turns the browser's scroll anchoring off for that change (`marginRoom` in
  `src/app.js`): with something under the card as the anchor, the page scrolled by the card's growth and the card jumped
  up (a math word's card, opened inside a hint, left the screen with its word). A line under the card that is being
  typed keeps its place, as before.
- *After the check row*: finished work (the end note, in two columns when there is room), a message with no line of
  its own, and the opening's sample on a narrow page, where the note waits under the check row until a check of the
  student's own has run. At the opening on a laptop the note sits under the "You are here" card and the connector
  runs down the gap to it.
- At 640 px and narrower the check row is pinned to the bottom of the window (`position: sticky`, so the order in the
  page and for Tab stays), with Check as the filled button. On a wider screen the whole row is pinned while the sheet is
  taller than the window (step Q7): square corners and a line on top while it is pinned, the sheet's own round corners
  when it is at its place. Focus and jumps leave room for it (`scroll-padding-bottom`).
- *While a line is being written on a touch screen* (step Q8): Check leaves its pinned place for the end of the key strip
  (`.key-strip`), one row over the keyboard: eight soft keys (the ink at 9 % over the sheet, no border) and Check with
  its short word, the only filled thing in the row. Its place in the sheet is kept, so nothing moves. The strip is there
  only while a line has the focus; a mouse never sees it.
- *A long line* (step Q8): its words get smaller in steps (`sheet.lineScale`), at most a fifth, never under 16 px, then fade over 1.75rem
  at the edge they go past. A cut line never ends in a clean letter.
- *A deleted line* (step Q8): one row under the lines, "Line 2 removed." and the quiet link "Put it back". On a touch
  screen the delete button shows on the line being written only.
- *Work changed after a check* (step Q7): the card stays where it was. Its heading is "You changed your work", and
  under the label "Help from your last check" the hints and the picture stay to be read, with no button of the ladder.
  The marks, the notes and the underline on the lines are gone at the first key.

### The help ladder (step R4)

One ladder per moment. Which one depends on the work:

- **A line is flagged:** the ladder is the coach's, in the coach's card. The picture comes first, with no press; hint
  1 waits behind "I'd like a hint"; then "I'm still stuck" (hint 2), "Show me a similar example" (hint 3), "Guide me
  through this step" (hint 4) and "Show the full solution" (hint 5: built in only, a bank problem only, always last).
  "See an example" in the check row is this ladder's example rung: it goes straight to hint 3 (the built-in example,
  never the AI's), or opens and lands on it when it is already there. "What's next?" is a quiet link meanwhile.
- **No line is flagged:** "What's next?" (four levels, each named "Hint k of 4") and "See an example" open in the
  help panel under the check row, one at a time.
- A one-word classification, an association asked alone and a meaning question keep "See an example" as its own
  panel: their examples are a balanced set, or the skill's own, under their own rule.

Rules of the coach's ladder:

- **One name per rung: "Hint n".** The tag, the fold ("Hint 1", "Hints 1–3", "Hints 1, 3"), the meter ("Hint 2 of
  5"), "Read hint 2 aloud" and "What's next?"'s levels all use it. Under its name each hint says its kind in words:
  a question, a nudge, a worked example, the move to make, the full solution.
- **The meter** is a row of its own over the buttons: the count in words ("No hint yet", "Hint 2 of 5") beside marks
  1.75rem by .375rem. The marks' own label says it to a screen reader ("Picture, then hint 2 of 5").
- **The newest hint is never folded**: not while the next one is on its way, not while a help panel is open, not
  when the same slip is checked again. Earlier hints fold under their names.
- **Hint 4** puts the move's name on its own bold line; the sentence is the same sentence.
- **A hint shares the window with its two lines** when they fit together; hints 3 and 4 start with a quote of the two
  lines (`.hint-quote`: the line's name and the line as written) when they do not (step Q7).
- **The step to look at** in an example for a slip carries the words "Look at this step" (`.ex-here`), and the picture is
  of the line that step starts from, right under it.
- **Which help counts** is said once, before the first hint of a problem that has no help yet: a hint or an example
  counts, the picture alone does not. The words follow `progress.done.help` in `src/tree-config.js`, which this step
  does not change; a browser check compares the two.
- **Example lines** are buttons ("I get lost here"): a dotted underline at rest at every width; the "?" mark shows at
  rest only where there is no hover (a touch screen). One Close on screen: inside "See an example" and "What's
  next?" the lost-line panel has none of its own.
- **Pictures** are laid out for the box they get, in the page's text size: at 320 px they use the whole width, and
  Extra large text grows their units and labels (15 px at the default size, 18.75 px at Extra large) instead of
  shrinking them to fit.
- Unchanged: every AI hint passes `leakCheck`, every example `verifyExample`, and the session's last question hides
  all of it until its first Check.

### Solved, finished and closing (steps R5 and R5b)

- **After a solve the page's order is: the lines, the band, Next, the rest of the end note, then the line tools and
  the two help doors.** On screen and in the page (reading, Tab and screen-reader order). The coach's card keeps its
  place and its live region; the tools and the check row are what moves (`sheetOrder` in `src/app.js`), and they go
  back when the work is changed. Nothing is taken away.
- **A solved problem is one band** right under the last line (`solvedBand`): a 2.75rem green disc with the tick, the
  heading, the kind line, then one row with the solve's XP as a chip beside its label ("Solved on your own: +10 XP";
  the label's last word and the chip never part, and no full stop is drawn after the pill) and the streak's line when
  there is one, then the skill's pips. The tick is the band's one mark: it pops once with the solve; no sparkle in
  the band.
- **The pips never stand with a bare count.** A solve that counted: "1 of 3 for this skill". A solve that did not
  count toward done says why in one kind sentence, true to `progress.done.help`: "Line 1 was done for you, so this
  one is practice. The next ones can count." (also: help was used; a later try on a problem a guess can answer).
  "On your own" is said at most twice in the band.
- **The one filled Next is directly under the band** (the existing button, moved: the session's Next in a session,
  "Next problem" in free practice, "Finish today's session" on the last question). It has the focus after the student's
  own Check, by mouse and by keyboard (step Q2). While it is on the page the session bar shows no Next of its own. On a
  phone it stays pinned to the window's bottom while its own place is below the window, as Check does (`pinReach`); on a
  wider screen its row does so under a finished skill's block: square corners and a line on top while it is pinned.
- **One success, one next press** (step Q2). Under Next is the picture of what was found, then one closed box, "More
  for this problem" (`.more-fold`: a native `<details>` under a 1 px rule, its name a 44 px line in `--go-ink` with a small triangle): the naming, the
  explaining and "What you just practiced", side by side when there is room. Nothing else is offered under a finished
  problem. It opens by itself only when naming one step is all the skill still needs (step C1), with one bold line that says so
  and the naming first in it.
- **The tools step aside.** While the work is finished and not changed, "+ Add a line", "Math keys", "What's next?",
  "See an example" and the check row are not drawn. The first key in a line brings them back under the lines; the line
  being typed does not move.
- **Where the page lands** after the Check that solves (`solvedLanding`), by the page's own arithmetic, never scroll
  anchoring: the band's top and the whole Next inside the window; with a finished skill, the band's top and the
  block's head. Checked at 1366x768 and 390x844, in a session too.
- **Every XP number shown is what the tree's XP grew by.** The chip is the solve's own XP (10 on your own, 4 with
  help, never zero). The total sentence ("+62 XP in all, with +2 for checking your work.") follows step D2's rule: it
  is said only when more than the check came with the solve. A finished skill's ledger says it row by row, ending in
  a "Total" row. The rows are recorded as each XP is earned (`gameSolved`'s `parts`), and the ledger shows only when
  they add up to what the problem added. A browser check compares every number with the XP on the tree tab, in
  English and Spanish (`E2E_ONLY=win`).
- **A finished skill is the bigger moment** (`skillBlock`): between the band and Next, a block with a filled green
  head (a large "Done" stamp, "You finished …!" as an `h4`, "+100 XP" as a chip), then each newly open skill as a
  button that shows it on the tree, the ledger, and last the save code's box. On a narrow screen the stamp sits above
  the heading. No reward comes sooner than the done rule allows: a first visit sees pips, not this block.
- **The save code's box** is the one look of a save code: its name, the code on a line of its own in a 1 px box
  (it breaks only after a dash, never inside a group) with "Copy code" beside it, then what to do with it.
- **Under Next the end note holds one thing,** the picture (step Q2; the naming and the explaining were its second column).
  "See what you found" is laid out for the column it gets, at the page's text size (chips 28 px tall, 15 px labels).
- **The session's closing screen**: a real heading with the larger tick, the ONE closing sentence of
  `src/session.js` `closing()` right under it (unchanged), the save code in a card named for what is in it ("Your
  save code": what to do with it, the code and an outlined "Copy code", no press needed since step Q4), then the filled
  "Done for today" first, inside the first window, on a phone and with Extra large text too, and last (step Q4) "What you
  just practiced" with the session's skill as a secondary button and its pips under its name. On the small map the skill is green with a tick once done, pink "you are here" until then; the last
  stop, "Done", has its tick. Never an XP or streak number there.
- **"Welcome back"** (step Q4) is the strip itself, not a card more: its heading and one line on top, then the strip's own
  XP and streak, the filled "Start today's session" and an outlined "See my tree". While it shows, the quest, the goals
  and the path line wait, the check-up is a quiet button and the Quick review stands between the strip and the map. A code
  typed on Practice shows the same words where the student typed it, with both buttons outlined (the session's card
  there has the filled one).
- **A code that does not read** leaves the focus in its box with the typed code selected and the kind line under it in
  the window, in all three boxes.
- **The card for the teacher** opens at the top of the window, its code first and at the lead size, so a teacher copies it
  without scrolling.
- **Heard as seen**: the band's XP sentence is one sentence with the chip inside it; the stamp and the tick are
  decoration (`aria-hidden`); the ledger is a description list named "XP from this problem"; `test/aria/1-solved.yml`
  and `6-session-closing.yml` record both screens.
- Green is the only celebration color; nothing here moves under reduced motion; a mistake never gets a sound or a
  mark; a solve's celebration shows once per finished work and a skill's once per visit (unchanged).

### The check-up, the first run and the session (step R6)

**One column.** While the check-up or a session has the page there is one centred column, 46rem wide
(`#tree-diag.qc--run`, `.page.is-session`, set by `src/app.js`), the same for every card and every step, and the page's
footer keeps to it. On a phone the session's bar, the lesson, the sheet, the review and the closing screen run edge to
edge with their words 16 px from the screen's edge, as on the practice sheet; the check-up's card stands in the desk
with its edge at 16 px. The step's heading in the bar, the lesson's words and the closing screen's start at one left
edge. In a session the sheet is laid out as on a tablet: the coach's card is directly under the line it is about, "You
are here" under the sheet. The Quick review by itself has the same column.

**The trail** is the one progress component. Three forms, one language (what was walked is solid, the way ahead is
dashed, a pink pin is where the student is, a flag is the end), always for the eye only, always with words beside it:

| Where | Drawn as | Words |
|---|---|---|
| The check-up (`qcDots`, `QC_TRAIL`) | a scene with hills and a sun (a lower one on a phone's card with a graph, or with large text); the pin walks along the path and reaches the flag on the done screen. No number, count, minutes or verdict | "Just getting started." / "You're partway through." / "Almost done.", for a screen reader |
| A session (`ssLine`, `.trail`) | a stop for each step; Practice has a stop for each problem, so the pin walks from problem to problem and turns into that problem's tick when it is solved; a walked stop is a green disc with a tick | the heading: "Practice: Problem 2 of 4" |
| A Regents set (`#rg-trail`) | a stop for each question; the walked ones in the go violet, never green: nothing says how a question went | "Question 2 of 9" |

It stays in view: the session's bar and the check-up's trail stick to the window's top (in a window at least 30rem and
40rem tall), and so does a multiple-choice Regents question's row. `--stick-top` on `<html>` (`stickSync`) is what
covers the top, so the browser's own scrolling stops under it; `topCover()` and `footCover()` say the same to the
page's own arithmetic.

**The check-up's card** (`renderQuick`): two lines, the trail, then one card. The two lines are there on every screen (the
check-up's name as a small label, and under it the first card's welcome, a short line on what came before, or "Take your
time."), so the card never moves up or down. The line (`qcLine`, step Q9) never says how an answer went: "Got it. Next
one." after a typed answer, "Got it. This one helps find your start." on a question with no card before it, and on a new
topic the topic's name in the label's place with "Got it. We try a little of each topic." It is one line at 390 px, two at 320 px, as the welcome is.
An answer that can't be read gets the amber field: a 2 px `--warn` edge with `aria-invalid`, and the note as a field
error; typing clears the edge. Left, the skill's sentence at reading size as support
and the example, large, in a quiet box that hugs it. Right, "Can you do this?" as the heading
and three equal answers; on a phone, or with large text, the right side goes under the left. No answer is filled or
tinted apart from the others, so none looks like the right one. A figure is laid out for its column, at most 40% of the
window's height (about a third with extra large text, a quarter on a phone), never shrunk, so its numbers stay readable (`qcFigs`, `givenScenes`
`maxHeight`). A question is the same card with its answer under it, or beside its figure. "Want to try one anyway?" is
the card just answered with two equal answers in the place of the three. The quiet line of "I can do this" is "You'll try
one." only where a question follows; a warm-up card says "Good. Next card." The first card adds "No grades here. You just
find your first skill." by the answers, and "Been here before?" with "I have a save code" under the card.

**A question's focus is in its answer box** (step Q1), so what a student types lands there; a card's focus is on its
heading. On a phone the box may bring up the on-screen keyboard: the problem and the box are at the top of the screen, above it.

**One press answers one card.** The answers are at one place from card to card (on a phone the card is as tall as the
window leaves, `qcHold`, with the answers at its bottom), so a double click would answer the next card too: for
`diagnostic.quick.pressGuardMs` (400 ms) after a screen changes its buttons take no pointer (`.is-fresh`) and a key held
down is not a press, and no button looks pointed at until the pointer moves (`.is-still`; `qcGuard`).

**A graph the problem tells of** (`givenGraph` in `src/visuals.js`; the check-up, and "The graph in the problem" on
Practice). A student counts squares on it, so every line but the frame's own has its number, none is skipped, and a
square is worth more when the numbers would not fit. The window holds every point the problem names with a square to
spare, and those points have a dot: only a point the problem's own words give, never one the student has to find
(`P.graph.draw.fns[].named` in `src/engine.js`). The numbers have a halo of the sheet and lie over the curve.

**Landing** (`qcLand`): the trail and every answer inside the window when they fit, else the trail's top, else just far
enough down for the first answer.

**The session's bar** (`ssHeadRun`, `#ss-bar`): one row: the step's heading, the trail, "Stop for now". Narrow, the
heading says the count alone and the button shows "Stop" (its name stays whole); narrower than one row (320 px, or
large text on a phone) the trail takes a row of its own. It is the same on every step, the lesson too, so "Stop for now"
is always at the bar's end; the closing screen names its stops where there is room. What a step has to say about its problem (line 1 is done for you, a problem from another skill, the last
question's one line, a change of pace) is at the top of the sheet (`#ss-notes`). Check my work stays in the window: a
phone pins the button, a wider screen the whole check row. After a slip the flagged line, its note with the hint button
and Check are between the bar and the pinned Check (`noteBetween`), the line before still beside it when it fits, and
the page holds the line's place itself while the note grows (`overflow-anchor: none`). No landing leaves a control, a
line of work or a line of words cut by the bar or by the pinned Check (`landClean`: up to 125 px, the least that clears
both edges). A new step lands with its card
right under the bar (`ssLand`). "Card for your teacher" waits for the closing screen.

**"So far, so good" and the next line** (step Q1). After a Check with every line right and more to do, the empty next line
is there with the focus in it, and the card beside the last checked line says both numbers ("Line 1 checks out. Write your
next step on line 2."). The two are in one window (`nextLineFocus`). Points on the grid that no line has yet are asked
about the same way: the grid's own status line says how many, and "Write this line" has the focus ring, after a mouse
press too. A table the problem tells in words is drawn over the sheet as a table.

**What the coach does not say yet.** A problem whose line 1 is done for the student has no card ("So far, so good") until
a Check of their own (`quietStart`): the note at the top and the line's "Done for you" are enough. A card has a place only
beside a line that is on the page (`marginRow`): while "What is it asking?" or a warm-up holds the sheet back there is
none. On the sheet a plain note's words start where the problem's and the lines' do; the amber card keeps its width.

**After "Done for today"** (step Q6) the box is the same strip with other words: a tick and "You finished today's session.
Come back tomorrow for the next one." in ink (`.ss-note--done`), and one outlined "Do one more session"; no stops, no
pips, no "Not today". The sheet under it is clean: another problem of the skill, nothing on its lines, Check my work
filled. The page is at its top and the focus is on that sentence. The skill tree's strip says the same, the
sentence before its button, which is outlined too. The next day the session is offered as usual.

**The last question** has one line before it ("Try this one without hints first. They come back after you check.") and no
rule of the sheet under it. Until its first Check, Check my work is at its own place under "How sure are you about this
answer?", never pinned over the three picks (`#work.is-exit-open`); the way to help beside it is "I'd like hints". The three
picks are up to the student: Check never asks for one (step Q6). Once the
work checks out the green band says what happened ("You solved it on your first check.", "You fixed it.", "You solved it.")
and "Finish today's session" is right under the band, where Next always is.

**The lesson** (`ssDrawLearn`): the skill's name first, in the same type as on the "You are here" card (`.ss-learn__skill`,
step Q6: the bar says only "Learn the idea"), and under it the class's line when a teacher's unit link steers the session.
"The idea" and "An example" are headings over their parts. When the idea talks about a
picture the skill has (`IDEA_WORDS`, `data/skill-visuals.json`: the number line, the balance) that picture is drawn:
in the example when it draws the example, else beside the idea, of another worked example's line that gives nothing
away about any problem of the session (`ssIdeaPicture`, the same leak guard as every picture). A lesson's number line
(`numberLine`'s `lesson`) has the number at both ends of every arrow, its arrows over the line, and no title. A one-line example has no
"Get lost?" note (its line is still a button). The way on sticks to the bottom of the window.

`test/e2e.js` `E2E_ONLY=trail` walks all of it at 1366x768 and 390x844 and holds it at 320 px with letters 8% wider at
every text size. Its second half (`E2E_ONLY=shipped` by itself) has no opt-out at all: the page as a student gets it, the
asking steps on, from the opening card to the closing screen in both languages, with every stop looked at for things that
lie over or cut one another. Take pictures of these screens the same way.

### The other ways to practice (step R8)

Find the mistake, "Which move comes first?", Regents practice, My own problem, Like terms practice, and a word problem's
asking steps are one frame. What sets each apart is its words, never its boxes.

**The place.** Each takes the practice sheet's place: the same left edge and the same width at every size (854 px beside
the right column on a laptop, edge to edge on a phone), so nothing jumps when a student goes from one to another or
back to the sheet. "You are here" stays in the right column; on a narrower page it is over the card. So does the picker,
as one quiet line.

**"Pick something else"** (step Q12). While a way is on, the picker is one line of quiet words with a small triangle, no
frame and no card of its own: at the top of the right column, level with the way's label, or right over the card on a
narrower page. Starting a way, a round or a problem of it folds it there. One press brings back every pill at once (both
folds), the picker's card is drawn around the line, and the line and the focus stay where they were. It is not folded
while the way has nothing to work on yet. In the open picker "Other ways to practice" is a quiet line too, so the pills
are the only things with a frame.
When the work itself goes on the sheet (My own problem, Regents shown work, a mixed problem, "On your own"), the card
and the sheet under it are joined into one. `modePlace()` moves the card there and sets `data-way` on `#view-practice`;
the style rules hang on that.

**The parts**, in this order (`src/app.js`, "one frame for the other ways to practice"):

| Part | Function | Drawn as |
|---|---|---|
| The label and the title | `modeHead` | the way's name, small, in capitals (`.mode__name`); one title (`.mode__title`, 22 px), with a small control or the set's trail at its end. `links`: small quiet links at the end of the name's own row ("Skip this problem", "Back to the sort", "Change the problem"), so the head is as tall with them as without |
| The problem | `.mode__problem` | one size and face, as on the sheet; a story in the body face |
| The step | `.mode__step` | what to do now, bold |
| The choices | `modeChoice` | the one choice list ("Buttons", above) |
| A word of feedback | `modeNote` | a tinted box with an icon: green and the tick for yes, the amber mark when it asks to look again, the bulb for a hint, plain for a note |
| The student's own words | `modeYours` | "Your words:" and what was typed |
| The actions | `modeActs` | one row: the filled button first, then outlined ones, then quiet links |

What was said about a pick stands over the choices, right under the question, in every way. In Find the mistake, words
about the line just tapped stand right under the question; words about a step that is done ("Yes: line 2.") stand over the
next question, so nobody reads them as its answer. A pick says "Yes" (`choice-yes`) or
"Not this one" (`choice-tried`), and nothing else. No radio circle is drawn: in the sort the radio covers its choice unseen,
so the keys work as in any radio group. A student's lines look the same in Find the mistake and in Like terms' Watch
(`.find-line`).

**What is done steps back.** In Find the mistake the right choice alone stays after the pick, then goes into its line; the
math keys wait behind "Math keys"; on a phone the thanks and "Your words" are away while the line is fixed, and in a window
under 40rem tall the lines after the slip too. On My own problem the form is one link, "Change the problem", once a problem
is on the sheet (`#own-box[data-form="away"]`). A sort's equation is as tall as what it holds (`--item-h`).

**An end says what was done.** The sort ends with "You sorted all 10 equations", a mixed set with how many were solved, a
Regents set with the credits, first. Words of praise are only for what the student did.
Every one of them starts at one left edge, the sheet's own text edge (`--text-edge`; 16 px on a phone). A word problem's
label ("Word problem") is over its story.

**One filled button.** None while there are equal answers to pick from; then the way on. In the sort that is "Next
equation" under the words about the pick ("Finish the sort" after the tenth); it is outlined while the pick is "Not this
one", because another pick is worth a try. The session's start button is
outlined while another way has the tab. On My own problem the sheet, its tools and Check my work are not on the page until
a problem is in use (`ownNoSheet()`), so there is one box to type in and "Use this problem" is the
filled one.

**A list that starts short.** Find the mistake's skills are a list of six at most (`find.listFirst`), the best ones first:
a teacher's link, then what was practiced this visit, then the skills being worked on, ready for a refresh, and done.
"More skills" opens the rest by region, with the tree's own search over them from `find.searchFrom` skills on.

**Where the page lands** (`modeLand`, `modeLandFit`, `wayLand`): opening a way brings its card to the top of the window (under "Pick
something else" where that line is over it) and puts the focus on its title; the page is as tall as it takes for a short card. After a pick
the page moves only as far as it takes to show the feedback and the way on, by its own arithmetic. `modeLandFit(firsts, lasts, { next })`
takes the first pair that fits: the title with the last button, else the problem, else the line before the slip, else the
slip line, and at last the step with its main button. When the work opens on
the sheet (`sheetLand`), the problem, the empty line and Check my work are in the window. At a slip the line before stays
over the flagged one. No landing cuts the top bar, a line of words or a control at the window's edge or under a pinned
row (`landClean`): it may move the page up to 200 px further for that, never so far that the step or its button leaves
the window. A thing with no frame of its own (a line of the work, a quiet button) is cut only when its words are. On a
phone the box for a few words is two rows tall and grows with them, which leaves room for the line it asks about.

**A long line stays in its box.** A line of a student's work, on the sheet and in "As written" / "Fixed", breaks inside a
run of math before it runs over the edge, also in projector view. The grey words of an empty line on a phone get smaller
before they lose a digit, and end with "…" on the smallest.

**One press answers one step** (`modeTurn`). What a press opens often has something else to press at the same place, so
for `diagnostic.quick.pressGuardMs` nothing on the page takes the pointer, the footer's folds and the text boxes neither
(`.is-turning` on `<html>`), and no choice looks pointed at until the pointer moves (`.is-still`). On a Regents set this matters: the first pick is the one that counts. Keys are
never held back.

**Regents practice** has two things of its own. The line about the calculator is in "You are here", beside the set. On
shown work, "How this would earn credit" and "Next question" are one block (`rgWayPlace`): right under the green band
after a solve (on a phone "Next question" then stays at the window's bottom, as "Next problem" does), else under Check my
work and its helpers at every width (step Q12), never in the coach's card. "Next question" is outlined until the work
would earn every credit, then filled. The formula sheet is the last thing of the work's card, as wide as the work: one
outlined button, closed at the start of a set, then as the student leaves it. "Like the real day" puts "Hand in" in Check's place, in the pinned row, and starts with the sheet open. That view
makes the whole card larger by scaling the type tokens, so nothing in it keeps the old size.

**The projector view** (Find the mistake, with the teacher view on) is read from the back of a room. What is left is the
problem, the lines, the question, the choices and the words about a tap, over the whole width; the bar, the footer, the
picker, the folds, the save box, the card button, the way's name and Read aloud are away, and a small "Leave projector
view" is in the corner. One size drives it, `--pj`: 2rem at least, more on a larger screen (2.6% of the width, 4.6% of
the height, the smaller of the two). `E2E_ONLY=small` measures it.

`test/e2e.js` `E2E_ONLY=frame` walks every way with no opt-out at 1366x768, 390x844, 768 px and 320 px (Spanish, letters 8%
wider), eight "Find the mistake" problems with long lines and choices to their end, and the pictures of Like terms practice
with Extra large text, and holds all of this. `E2E_ONLY=frame-press` reads the page right after each press, also at 320x568
and with Extra large text: what the step is about is in the window with its button, the page says only what was done, and
the second of two presses 120 or 300 ms apart reaches nothing.

### The skill tree tab (step R7)

The tab is one column of sheets on the desk, like Practice: the "You are here" strip, the map's sheet, the Regents
card, "Missions and tools", the save code. Its rules are in `src/tree-explorer.css` (the section "the student's Skill
tree tab"), which uses the page's tokens and the region colors; the layout follows the page's column (`@container
app`, in rem), so larger text gets fewer columns.

- **One answer to "where is the student"** (`youNow` in `src/app.js`): the running session's skill; else the check-up's
  first starting point that is not done; else the skill last worked on this visit, while it is open and not done; else
  the first on the path. The strip's heading, the pin on the map and in the climb, the session's button, today's quest,
  "Next on your path" and Practice's card all read it, so the filled button always starts the skill the strip names.
- **The pink says "You are here" only with something this visit to show it**: a session, a check-up, a problem checked.
  On a blank first visit, and right after a save code, the same places say **"Start here today"** in the go violet's
  soft look (`data-calm` on the strip and on the map's section). On Practice, the session's card says the same two
  (`#ss-kicker`, `data-calm`: violet with a star, or pink with a pin), and a problem of another skill than that one
  says "This problem practices", also calm. The pink pin of a session's bar is on the session's skill, which is what
  `youNow` answers while it runs.
- **The strip** (`#tree-you`) sits over the map: the rocket in its tile, that chip beside the skill's name (a heading;
  it breaks between words, and takes the whole width on the narrowest page), chips (XP always; the streak, freeze days
  and the rocket's parts once there is one; "Today's quest (n of m)", a chip that opens in place), and one near goal in
  words. Its right side has **one left edge**: the tab's **one filled button**, "Start today's session", with the
  check-up's outlined one beside it in the same row; a note under its own button, never over it; then "Next on your
  path: <skill>", one button whose label and skill are one flow of text. It names a skill that this one opens (this one
  is all it still needs), else the next open skill of its region; with neither it says "Also open:" (`nextUp` in
  `src/game.js`).
- **The rocket** (`rocketSvg`) is a small scene that fills its tile: the moon, a few stars, the ground. Built parts are
  solid, each kind in its own color (`--go`, `--sun`, `--on-night`, `--hill-3`, `--rule-strong`) with a `--night` line
  round it; the next part is a dashed outline; nothing else is drawn. With nothing built there is the pad's outline and
  a dotted way up to the moon. An upgrade whose part is not built yet waits as a small crate. Never pink (position
  only) and never the green of "done".
- **The world map is tier rows of real cards at every width**, the start row first: "Start here", "First level",
  "Second level", "Top level". One column on a phone, two from a 36rem page column, four from 62rem; from 75rem a
  tier's name sits beside its row. No roads. **Every card is white with its region's tint on the glyph's tile only**, so
  the one green on the map is what is done. A card has an edge, its name, a progress bar with "n of m done", and one
  chip: the first that applies of lit, where the student is, today's quest, "Locked" (a lock; a region with nothing
  open yet has the quiet paper and a dashed edge, like a locked skill). **A region that is done** is the green card with
  the tick on its disc and "Done", always, and its mission on one line more. The order is `student.chips` and
  `student.doneLine` in `src/tree-explorer-config.js`; every word stays in the card's name.
- **One direction: down.** The map runs down from "Start here", and a region lists its first row at the top too. **The
  trail** is the rail beside the tiers and beside a climb's rows: a green node and a solid green line where the way is
  walked (every row before it is done too), the filled node where the student is and a solid line into it, a ring and a
  dotted line ahead. A row's number is for a screen reader. Words on every card say the same, so the rail is for the
  eye only.
- **A skill card** is drawn for long names: up to three lines, four at Extra large (`student.nameLines`). A longer name
  is cut between two words, never inside one, and two cards of a region never read the same (`fitNames`); the whole
  name stays in the card for a screen reader and is the drawer's title. It shows one state (an icon in a disc and the
  word), **from the first solve that counts the same pips and "1 of 3 on your own" as Practice's card**, at most one
  flag and one mark. Open skills stand out: a solid violet edge and an arrow in a violet disc (never a padlock); done is
  green with a tick; locked is grey and dashed; a locked skill one step away is dashed violet and says "1 skill to go";
  where the student is, pink. The check-up's other starting points are open skills with a violet tag; a skill the
  check-up asked and the student missed says "Worth practicing" with a sprout (`.tree-node__gap`, step Q9), in the quiet
  ink, never amber: it is not a mistake to look at.
- **A region** is one column on a phone, two from 36rem, three from 75rem (where they stay wide enough with the drawer
  beside them), and **the columns stay when the drawer opens**. A region where nothing can be practiced yet says what
  opens it, with a link to a skill to work on now ("Opens after 4 skills. Start with: ...").
- **A pick marks and links only what the drawer lists**: the skills it needs directly ("Needed first") and the ones it
  opens directly ("Opens up"). A link runs from disc to disc through the empty band under a line of cards and the gap
  between two columns (`drawLinks`), so it never crosses a card, a word or a flag; links that share a way are one line.
  Solid green between two done skills, solid into the skill the student is on, dotted ahead. The other cards step back,
  never the one that says where the student is. The marks go when the drawer closes; a goal's route stays until "Clear
  the highlight". A one-column climb draws no line: every card that is not done says "Needs:" once, then its list.
- **The drawer** beside the climb is as tall as the room there is (`fitDrawer`): from the window's top to the window's
  end or the climb's end, and it scrolls inside. After a pick at least `student.drawer.room` rem of it are in the
  window (`placePick`: the page scrolls by what is missing and the picked card stays in view), so its title and its
  button always are. Nothing here leans on scroll anchoring: the page measures the card and keeps it in place
  (`keepCard`). It leads with the skill's whole name, its state (said once) and its button, then the skill's sentence;
  then "To finish this skill:" and a short list of things to do, true to the done rule, each with a drawn mark, with
  what the words mean behind "What these mean"; then what it needs and what it opens. A locked skill's drawer says what
  opens it once and shows nothing that cannot be used yet.
- **The Regents card** (`#tree-ready`) holds "Regents ready" with its bar, the "Regents practice" button under the
  bar (still the one way in) and its two switches, together.
- **Checks**: `test/e2e.js` `E2E_ONLY=tree-trail` (the strip, the map from 320 to 1440 px, the rail, the cards, the
  links, the drawer, the Regents card, Spanish, Extra large text, wide letter spacing with a very long name, dark,
  forced colors, reduced motion) and `E2E_ONLY=tree-review` (the design review's fixes: the drawer at every row of two
  regions, one answer to "where is the student" in every state, all 141 picks and their links, every name in both
  languages, the rocket at 0, 3, 10 and 12 parts, and the rest), `test/tree-explorer.js` for the data the tab is drawn
  from, `test/session.js` and `test/game.js` for the order of `youNow` and `nextUp`.

### Surfaces: the sheet, asides and notes (no cards)

- **The sheet** is white (`--sheet`) on the lavender desk, with an `--edge` border, 22 px corners and `--shadow-1`;
  on a phone it runs edge to edge with an edge line above and below. Practice's composition is "The practice sheet"
  above.
  The other ways to practice, the check-up's card, a session step with no sheet, the Quick review and the skill tree's
  chart are sheets too.
- **Asides** inside a sheet (the worked example, "How sure are you?", the lost-line panel, the drawer's state, the
  unlock questions, a picture card's frame): no fill, a 1 to 3 px rule on the left (`--rule-strong`, the go violet, the
  amber of "look again", the green or the pink, by meaning).
- **Strips** for "Today" (the session, the check-up's link, the review): a divider above and below, one line.
- **Tags** are quiet words in the body face, never chips; hint numbers hang as numerals in green.
- **The save code** is the code in the math face (with `slashed-zero`) inside a 1 px edge; "Your code" in the top bar
  opens it with Copy, once there is something to keep (XP earned or a skill done).
- **The card for the teacher** ("Card for your teacher") sits on the teacher's tint, `--teacher-soft`, as does the teacher view.

### The Teacher app (step R9)

`dist/teacher.html` takes Trail's tokens, faces, sizes, shapes and button looks, and none of its drawings. Its rules
are in `src/teacher.css`, scoped to `.page--teacher` (the student page's are scoped to `.page--app`), so a change to
one page never moves the other. `src/teacher.css` declares no color of its own.

- **The bar.** The night top bar, edge to edge: the app's name small, then the page's name in the heading face at
  22 px ("Teacher app"; on a dashboard "Class K7M2QX" at 18 px, because the band under it shows the code large), then
  the two tools at the right ("Student app", "Sign out"). On a phone the page's name takes a row of its own under the tools.
- **Cards.** Every panel is the sheet on the desk: an `--edge` border, 22 px corners, `--shadow-1`, 24 px padding
  (16 px on a phone). A box inside a card has a plain `--rule` edge; a box that is only for the teacher (the key, the
  answers, a private link) and a student's card read from a code sit on the teacher's tint, `--teacher-soft`.
- **One filled button on a screen:** "Sign in" on the first screen; on the new class's screen "Copy the code and key"
  until they are copied, then "Open my dashboard"; "Copy link" on a dashboard. Every other action is outlined (`.btn--ghost`) or a quiet link (`.btn--quiet`). "Delete
  all class data" is outlined in the reading ink and its "Yes, delete everything" is filled in it: Trail has no red,
  amber means "look again" and nothing else, and the go violet means "this is the next thing to do".
- **Choices.** The days to show, a topic and a skill are pills with a 1 px `--rule-strong` edge; the chosen one has a
  doubled `--go` edge on `--go-soft`, bold words and a tick (the days) or "✓" in its words (a topic, a skill).
- **Headings.** The page's name is the h1. A section is an h2 at 22 px, a part of a section an h3 at 18 px ("What to
  reteach tomorrow" and "A warm-up for the next class" in "Plan the next class"; the two link makers in "Links for
  students"), a mistake in the reteach list an h4 at 16 px. No level is skipped.
- **The dashboard.** One compact band, read from the back of the room: the class code in the math face at the display
  size of the totals with `slashed-zero`; the students' link at 22 px (16 px on a phone) as plain words in a box as wide
  as they are, 560 px at most, wrapping at a dot or a slash with "?class=CODE" kept whole; the filled "Copy link"; then
  the days, with "Updated …" and "For your screen, not the board." small at the right. And, right under it in every state, the totals in one full-width
  row: each number in the heading face at the display size with its words beside it (under it on a phone). Then, in
  the page's order, "Read a card code", the tables of the days shown and "Plan the next class". From 64rem the tables
  are the left column and the two tools the right one (22rem; from 80rem 440 px, like the student page's right
  column); each column runs on by itself. On a phone the choices of days fill their rows, and the last practice
  day is two set lines (its name, its date) with the tick in a place of its own. With nothing counted, the band leads with that in words and the two tools sit side by side.
- **The Problems table** follows the width of its own card (`@container problems`): under 44rem the share column steps
  aside; under 32rem each problem is lines: its name in bold, "3 finished · 1 not finished yet", the meter with its
  number, then "Came up most: …" when there is one. No table scrolls sideways at any width.
- **Folds.** One disclosure mark on the page, the student page's drawn triangle; a closed fold that is a card of its own
  has the same room above and below its line. **Unticked boxes and radio buttons** are the sheet with a 2 px
  `--rule-strong` edge, in light and dark. "Needs you most" on a student's card is a plain box with that edge: the go
  fill is a chosen button's.
- **The two link makers** sit side by side from 75rem, 2 to 3, the second with its fields in two columns, so they end
  near each other; with a topic picked the first takes the row and its problems and its link sit side by side.
- **Paper.** Headed "Class totals" with the day, never the class code; the totals and the tables; no controls, no closed
  folds, nothing about the screen.
- **Charts.** A bar that counts mistakes is the quiet grey-violet (`--neutral`): a count of mistakes is neither
  "done" nor "look again". The share-finished meter is green (`--ok`) and always has its number beside it.
- **The foot.** One sentence or two, said once: on a dashboard who should see the screen and what is kept; on the other
  screens what is kept. Then a closed fold with the rest.
- Checked in the browser by `E2E_ONLY=teacher-app` (each fix of the design review) and `E2E_ONLY=teacher-look` (one filled button on every screen, the band and the totals row
  at 1366, 1024 and 390 px, heading levels and sizes, 44 px targets, 4.5:1 text in light and dark, 320 px with letters
  8% wider, Extra large text).

### Line marks

One mark per line, in the gutter beside the line's number:
- **Follows**: a tick in green (`--ok`).
- **Look again**: the amber mark (`--warn`), the amber band (`--mark-soft`) behind the line with a `--mark` edge,
  the wavy underline under the exact part (drawn once: a copy behind the line's own text box, letter for letter), and
  "look again" as a note at the line's end (under it on a narrow sheet).
- **Not checked yet**: nothing drawn.
- The words of every mark are the line's accessible description; nothing is said twice. Never red, never "wrong".
- (Step R3 draws the gutter as a trail: a green path through the lines that follow, an amber stop, a dashed path ahead.)

### Coach box

The coach's notes are reading text (the body face, 18 px, `--ink`), each hint's number hanging as a green numeral,
the source signed with one small word ("— coach", "— checker") whose full sentence stays for a screen reader. No
speech tail, no avatar, no name. (Step R4 gives it one ladder and its amber-edged card on `--warn-soft`.)

### Illustrations

Small original drawings are part of Trail: the trail scene on the check-up, the hill card, the rocket. The rules: at
most one per screen; never a face, a character, a digit or a word; never inside the sheet; `aria-hidden`; colors from
the picture-only tokens (`--sun`, `--hill-1` to `--hill-3`, `--sky`) and `--here` for a pin or a flag, never the amber
of "look again" and never the student's pen. They are placed in steps R5 (the solved and finished moments), R6 (the
check-up's trail, the one drawing of its screens, its done screen too) and R7 (the tree); the `.art-slot` places stay as they are, and the
five older pieces of `src/look-art.js` take `--sun` and `--go` where they took the highlighter and the pen. The
pictures drawn from the student's own line (`src/pictures.js`, `src/visuals.js`) are not decoration: they show the
math, with "?" where a value would be worked out.

A winter look the student picked in the Display panel is the one exception to "at most one drawing per screen", and it
stands outside the page, never on it ("Winter looks" below).

### Winter looks

Two looks for the season, Holiday and Winter (step B). Off for everyone until a student picks one in the Display panel,
for that visit only. They add to the desk around the page and change nothing of the page: no token of Trail changes, and
no element of the page changes its color or its place (checked in the browser, element by element).

**The pieces** (`src/look-art.js`: `tree`, `pine`, `flake`, `drift`; what stands where is `season` in `src/look-config.js`):
- **Two still strips**, at every width: snow and trees above the top bar (2.5 units high) and under the footer (3 units).
  A unit is 1rem, .85rem below 40rem, so a strip is never taller than 3rem. They are boxes of their own outside
  `.page--app`, in the page's normal flow, so nothing pinned or fixed can meet them; the one under the footer is away
  while the row of keys stands over a phone's keyboard.
- **The layer behind the page**, from 40rem up: a soft white at the foot of the desk (a gradient), and in the empty desk
  beside the page's own column a bank of snow with two or three trees where there is 6rem or more on each side, a few
  more from 12rem. The column is measured as it is on that screen (`--season-col`: 46rem below 64rem and in "Today's
  session", else 82.5rem), so a laptop at 1366 px has trees beside a session and only the strips beside the usual page.
- **"Let it snow"**, a switch of its own, off at first: ten flakes where the empty desk is 3rem or wider, each falling for
  `--dur-snow` (16 s) or longer, .75rem clear of the column. CSS only.

**The drawing.** The same language as the check-up's hills: flat shapes, straight edges, no outline, no gloss. A tree is
three or four tiers, each a lit half and a shaded half (`--season-a`, `--season-b`); trees farther off are the same
piece, smaller and paler. Snow lies in patches inside a tier, not as a rim around it. A flake is six thin arms. The
Holiday look's star and baubles are orchid, not red or gold: red sits on the hue of "you are here", gold on the hue of
"look again" and on the sun of a solved problem.

**Where none of it shows**, by one rule in `src/style.css` (it sets `--season-show: none`): the check-up (the opening one,
the quick one, the full one), an open Regents set and "Like the real day", the last question of "Today's session", the
projector. Also print (every way), forced colors, the teacher's page, and version 1 of the page (core mode). While a
screen holds it back, the panel says "You will see this look when you are done here." Under reduced motion no flake
falls (`--dur-snow` is 0) and "Let it snow" is not offered; the still pieces stay.

**Contrast.** The pieces are decoration (`aria-hidden`, no press), but they still keep 3:1 on the desk, so they read as
drawings and not as dirt. White snow in light cannot (1.28:1 on the lavender): the trees it lies on and the night bar
under it hold it instead. The words that sit on the whitest desk keep 4.5:1. The numbers are in "Winter looks" of the
generated part, checked by `test/tokens.js`; the browser checks are `E2E_ONLY=look-season`.

### Icons

**Icons by role** (step R2; `StepCheckIcons.role(name)`): what a control or a mark does decides its icon, so one job
never gets two drawings: go on → `next`; go back → `back`; add → `plus`; stop for now → `pause`; follows → `check`;
look again → `look`; read aloud → `read-aloud` (reading → `stop`); a hint → `hint`; an example → `example`; "What's
next?" → `compass`; a choice that was tried → `aside`; "Math keys" → `keys`; pick from a list → `list`; Display → `settings`; "I can do this" → `check`;
"Not sure" → `wave`; "New to me" → `sprout`; a save code → `key`; the end of a trail → `flag`; locked → `lock`; you are here → `pin`. A control with no role in the
table has no icon (Check my work, a plain choice). **"Look again" is a mark, not a search glass:** the glass with its
dot in white on an amber disc (`--mark`), in the line's gutter and beside the verdict, always with its words and the
wavy underline.

One rounded line set (`src/look-icons.js`): a 24 px grid, a 2 px stroke with round caps and joins, `stroke="currentColor"`,
no fill unless the shape needs one. Besides the header's and the sheet's icons, the tree tab and the screens around it
use: `next` (start, go on, check an answer), `back`, `pause` ("Stop for now"), `check`, `question` ("Not sure yet"),
`wave` ("Not sure"), `sprout` ("New to me"), `chevron` (an answer that goes on when pressed), `key` (a save code), `flag` (the end of a trail), `current` and `pending` (the "How sure" pick),
`refresh`, `day` (a calendar page with a tick: a skill "Done today", never the plain tick of "Done"), `lock` / `unlock` / `practice` (a skill locked, open, working on it), `pin` ("Your starting point"), `map`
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

### While the page loads (step Q10)

From the first bytes until the first screen is drawn the page shows two things: its title in the top bar and one line in
the middle of the window, "Loading…" ("Cargando…"; both until the language is known), in `--ink` on `--desk`. No
tab, panel, sheet, button or footer shows before the page knows its first screen, so nothing can be pressed that does
nothing yet and nothing jumps. The rules are the small `boot-css` block `build.js` writes at the top of the page (it
takes the values of those tokens, light and dark, from `src/style.css` when the page is built); the class `is-booting` on
`<html>` goes when `src/app.js` has drawn the screen. On a phone the top bar's buttons wait too, so the title stands
still. With no math.js after `boot.mathWaitMs` (15 s, `src/look-config.js`) the message card "The math checker didn't
load" with a Reload button takes the line's place (`.boot-msg`: the reading column, 46rem at most, the button at its own
width from 40rem up).

### Celebrations and sound

**"Marked Work" (December 2026):** one mark only. A solve's kind line keeps its small tick in the teacher's green (no
badge, no passing sparkle); a finished skill gets a stamped "Done" ("Hecha": "la habilidad") in the teacher's green, drawn by CSS in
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
  "You finished the rest on your own." (`cele-given`; the sentence beside the pips says that line 1 was done, once). Never
  a penalty and never a sad tone.
- At most `celebrate.solveMs` (600 ms, the `--dur-solve` token). It never moves focus and never blocks typing. The same
  finished work checked again gets nothing (a hash of the problem and the lines, memory only); different finished work
  on the same problem is a new solve.

**A finished skill** (it becomes done by the student's work: a solve, the explanation after it, or naming the skills it
used), once per skill per visit: "You finished “{skill}”!" (`tree-fb-done`, in heading type) with a coral-and-yellow
`burst` that opens around a soft round badge beside the name (`.tree-note__done`), and on the tree tab, the first time
the rocket is on screen after it, the rocket's new part grows in (`.rocket__part.is-new`). At most `celebrate.skillMs`
(1400 ms, `--dur-skill`, never over 1.5 s). The kind line of the solve stays under the verdict. "What you just practiced"
says the skill is "done." with a full stop, so the screen has one exclamation mark.

**Never**: a flagged line or any mistake (no shake, no buzzer, no red flash), the check-up and the unlock questions, the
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
`sound.on` says how a visit starts: `false`, so a page is quiet until the student turns sound on (step Q10; it was `true`).

- Nothing plays before the student's first real press on a control (browsers' autoplay rule), while Read aloud speaks,
  or while the page is hidden.
- **Sound is a choice in the Display panel** (the header's own sound button is gone since the feel review, 4.5): "On" /
  "Off", for the visit (memory only). A visit starts with it off (`sound.on`, step Q10).
- **The teacher's switch** in the teacher notes (English only): "Sounds off for everyone on this device", for the visit,
  memory only. While it is on, the panel's Sound group shows Off, is disabled and says so in words. A teacher's link with
  `sound=off` does the same with its own sentence (`dp-sound-link`); the teacher's switch goes over it.
- Nothing is stored or sent: no storage, no network.

| Config key | Default | What it does |
| --- | --- | --- |
| `celebrate.on` | `true` | the celebrations (the verdict's words stay either way) |
| `celebrate.solveMs` | `600` | how long a solve moves; equals `--dur-solve` |
| `celebrate.skillMs` | `1400` | how long a finished skill moves; equals `--dur-skill` |
| `sound.on` | `false` | whether a visit starts with the soft sounds on; the student turns them on in one press either way |
| `sound.volume` | `0.12` | the peak of every note (0..1) |
| `sound.attackMs` | `10` | each note's quick start |
| `sound.cues.solve` / `.skill` / `.tick` | notes, `noteMs`, `gapMs`, `type`, `level` | each cue's notes |

`test/look-pieces.js` checks the durations against the tokens and the cues' lengths; the browser checks are the
`look-celebrate` group of `test/e2e.js`.

### Display settings

Each student can pick a pen color (indigo, brown, purple, blue, teal; the ids are teal, coral, violet, blue, green), light or dark, a text size, and sound on or off. With
nothing picked everyone gets the same default look (the indigo pen, the device's light or dark, the default text size, sound off).

- **The Display button** sits in the header on every tab and screen: a quiet outlined
  pill (never filled, so it never counts against the "one way in" rule), 44 px, the `settings` icon and the word
  "Display" ("Pantalla"), `aria-expanded` and `aria-controls="display-panel"`. While the panel is open it has the
  `--night-pill` fill.
- **The panel** is a disclosure, not a dialog: it sits right after its button in the page (so Tab goes from the button
  into it) and is drawn under the header's top row at the right, `--sheet` with a `--rule-strong` edge, a 4 px pen edge
  on top, `--radius` and `--shadow-2`, never wider than the page (`min(30rem, 100%)`). It holds a title, a Close button
  (the `close` icon and the word), one line saying the choices last until the page is closed, and five groups, each a
  `fieldset` with a `legend` and native radio buttons (the arrow keys move between them):
  - **Color**: five pills, each a dot of that accent's own pen (`--swatch-teal` ... `--swatch-green`, each equal to its
    accent's `--pen` in light and dark, checked by `test/tokens.js`) and its name in words.
  - **Light or dark**: "Same as my device" (no `data-theme`), "Light", "Dark".
  - **Text size**: "Default" (no `data-text`), "Large", "Extra large".
  - **Winter look** (step B): "None" (no `data-season`), "Holiday", "Winter". While one is picked, **Let it snow**
    ("On", "Off", Off at first; `html.is-snowing`) stands right under it; picking None takes it away again. "Let it snow" is
    not there in a window under 52rem (832 px) or under reduced motion, and neither group is there in forced colors: they
    could do nothing.
  - **Sound**: "On", "Off" (Off at the start). While the teacher's switch is on, the group shows Off, is disabled and
    says "Your teacher turned sound off on this device." (`aria-describedby`); with a link that says `sound=off`, "Your
    teacher’s link keeps sound off."
- **Pills.** A choice is a soft pill (44 px, `--rule-strong` edge). The checked one shows a check icon, bold words, a 2 px
  `--ink` edge and the `--pen-soft` fill: never color alone. Keyboard focus is the page's 3 px `--focus` ring around the
  pill. In forced colors the edges are `ButtonText`, the checked edge `Highlight`, a disabled group `GrayText`; the dots
  keep their color with a `CanvasText` edge (the word beside each says its name).
- **Each choice applies at once**: `data-accent`, `data-theme`, `data-text` or `data-season` on `<html>` (the stylesheet's own look,
  `plain` in the config, has no attribute), and a picture on screen is drawn again at the new text size (`picRelayout`).
  The radio itself says the choice as it is picked, so nothing else is announced (nothing is read twice).
- **Closing**: Close and Escape close the panel and put focus back on the Display button; a press outside it, or Tab
  out of it, closes it and leaves focus where it went (nothing it covers can take focus behind it).
- **Memory only.** The choices are a plain object in the page's memory (`LOOK.display` in `src/app.js`) for the visit:
  nothing is stored or sent (the only thing stored in the browser stays the teacher-view toggle), and the card for the
  teacher ("Card for your teacher"), the teacher notes and the class totals never mention them. A new visit starts from the default look.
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
| `season.choices` | `none, holiday, winter` | the winter looks (step B) |
| `season.start` / `season.plain` | `none` / `none` | nothing but the student's own pick changes it: a `data-season` already on the page is taken off, and no link or teacher switch sets it |

Sound on / off has no key of its own: it starts as `sound.on` says. `test/look-pieces.js` checks that every
choice has its rules in `src/style.css` and its words in both languages; the browser checks are the `look-display` group
of `test/e2e.js` (`E2E_ONLY=look-display`): each choice applies (the attribute and a computed color or size), keyboard
only, Close and Escape, a press outside, nothing stored or sent, the card for the teacher and the class totals unchanged,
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
