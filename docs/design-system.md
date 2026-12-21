# Design system: the friendly look

The reference for every color, size and component on the student pages (`dist/standalone.html`, the Claude Artifact
`dist/algebra-step-checker.html`, and the skill tree drawn by `src/tree-explorer*.js` in student mode). The teacher page
uses the same stylesheet and stays English only.

**Who it is for.** Teenagers (15 to 18) who have taken Algebra 1 before and did not pass. The look is warm, cozy and
encouraging, never childish: nothing a 16-year-old would mind having on screen in class. It is a friendlier take on the
notebook-on-a-desk look: a warm desk, white sheets with soft warm shadows, soft graph-paper lines, a coral margin line,
a teal pen, a sunny highlighter. There is no mascot or character: the friendliness comes from shapes, color, small
illustrations and words.

**Where the tokens live.** Every color is a custom property, declared only in these token blocks:

- `src/style.css`: the page tokens (`:root`), the dark blocks, the accents, `prefers-contrast: more`, `prefers-reduced-motion`.
- `src/pictures.css`: the tile kinds of the pictures.
- `src/tree-explorer.css`: the 11 region colors of the skill tree, the roads, the phone drawer's shadow.

No rule anywhere else writes a hex, `rgb()` or `hsl()` color: it uses a token (`test/tokens.js` fails otherwise). A new
role gets a new token here, with a light and a dark value, and a row in this doc.

**Themes.** Light is the default. Dark follows the device (`@media (prefers-color-scheme: dark)` on
`:root:not([data-theme="light"])`) and `data-theme="dark"` on `<html>` forces it; `data-theme="light"` forces light.
The media block and the `[data-theme="dark"]` block hold the same values in the same order (checked). Dark is cozy, not
blue-black: a warm charcoal desk, warm off-white ink, a brighter teal, coral and yellow.

**Accents.** `data-accent="coral" | "violet" | "blue" | "green"` on `<html>` (teal is the default, with no attribute or
`data-accent="teal"`). An accent changes only `--pen`, `--pen-ink`, `--pen-soft`, and `--focus` through `--pen`. Status
colors (`--ok`, `--warn`, `--neutral`), the highlighter, the coral, picture colors and region colors never change with the
accent. Each accent has a light and a dark set; the dark set's selectors carry one more attribute
(`:root:not([data-theme="light"])[data-accent="coral"]`, `:root[data-theme="dark"][data-accent="coral"]`) so it wins over
the light set in dark mode. Every accent passes every contrast check in light and dark (the tables below). The Display
panel sets `data-accent` (and `data-theme`, `data-text`) for the visit only ("Display settings" below).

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
| `--desk` | Page background, the "desk" (warm off-white; warm charcoal in dark) | `#fff7ef` | `#1c1916` | a background |
| `--sheet` | Cards and panels, the "sheet" | `#ffffff` | `#272320` | 1.06 / 1.12 on `--desk` |
| `--grid` | Graph-paper lines on the work sheet (decorative) | `#f1e7dc` | `#332d29` | 1.22 / 1.15 on `--sheet` |
| `--margin-rule` | The notebook margin line on the work sheet (decorative) | `#f3c0b6` | `#5e3a33` | 1.61 / 1.58 on `--sheet` |
| `--ink` | Main text | `#1f2430` | `#f6eee5` | 15.52 / 13.57 on `--sheet` |
| `--ink-2` | Softer text: ledes, notes, secondary labels | `#4a4553` | `#d6cabd` | 9.26 / 9.68 on `--sheet` |
| `--ink-3` | Softest text: line numbers, small notes, tags (still 4.5:1) | `#655d68` | `#b3a698` | 6.33 / 6.55 on `--sheet` |
| `--pen` | Main action, "the pen": filled buttons, links, selected things (changes with the accent) | `#0f766e` | `#4fd1c1` | 5.47 / 8.33 on `--sheet` |
| `--pen-ink` | Text on a filled pen button (changes with the accent) | `#ffffff` | `#1c1916` | 5.47 / 9.35 on `--pen` |
| `--pen-soft` | Soft tint of the pen: hover, selected rows, tinted boxes (changes with the accent) | `#ddf3ef` | `#173a36` | a background |
| `--focus` | Keyboard focus ring, 3 px (= the pen) | `var(--pen)` (#0f766e) | `#4fd1c1` | 5.47 / 8.33 on `--sheet` |
| `--mark` | Highlighter yellow: marks and the mark role | `#ffc93c` | `#ffc93c` | a background |
| `--mark-soft` | Soft highlighter: example notes, the heading underline | `#fff1c4` | `#3d3218` | a background |
| `--on-mark` | Text on the yellow highlighter | `#1f2430` | `#1f2430` | 10.10 / 10.10 on `--mark` |
| `--celebrate` | Coral: decoration and celebration only, never status | `#ee5f53` | `#ff8a7a` | 3.28 / 6.80 on `--sheet` |
| `--celebrate-soft` | Soft coral: celebration backgrounds | `#ffe5e0` | `#45261f` | a background |
| `--on-celebrate` | Text on coral | `#1f2430` | `#1c1916` | 4.73 / 7.64 on `--celebrate` |
| `--ok` | Status "checks out" (green): icons, words, badge edges | `#1d7543` | `#74d69c` | 5.71 / 8.79 on `--sheet` |
| `--ok-soft` | Soft green: the "checks out" badge and box | `#e2f3e7` | `#1a3326` | a background |
| `--warn` | Status "look again" (berry plum, never red): icons, words, badge edges | `#9c3770` | `#f09ccc` | 6.57 / 7.67 on `--sheet` |
| `--warn-soft` | Soft plum: the "look again" badge and box | `#f9e6f0` | `#40222f` | a background |
| `--neutral` | Status "not checked yet": icon and words | `var(--ink-3)` (#655d68) | `#b3a698` | 6.33 / 6.55 on `--sheet` |
| `--neutral-soft` | Soft neutral: the "not checked yet" badge | `#f3eee8` | `#332e2a` | a background |
| `--rule` | Hairline borders of cards, panels and dividers (decorative: never the only boundary of a control) | `#ecdfd2` | `#3d3631` | 1.31 / 1.31 on `--sheet` |
| `--rule-strong` | Borders that are the boundary of a control: outlined buttons, inputs (3:1) | `#8f8378` | `#8a7e72` | 3.69 / 3.94 on `--sheet` |
| `--swatch-teal` | The Display panel's teal dot: the teal accent's pen (beside the word "Teal") | `#0f766e` | `#4fd1c1` | 5.47 / 8.33 on `--sheet` |
| `--swatch-coral` | The Display panel's coral dot: the coral accent's pen (beside the word "Coral") | `#b8432f` | `#ff977f` | 5.41 / 7.41 on `--sheet` |
| `--swatch-violet` | The Display panel's violet dot: the violet accent's pen (beside the word "Violet") | `#6a45c4` | `#b9a4ff` | 6.44 / 7.29 on `--sheet` |
| `--swatch-blue` | The Display panel's blue dot: the blue accent's pen (beside the word "Blue") | `#2457c5` | `#8fb0ff` | 6.47 / 7.29 on `--sheet` |
| `--swatch-green` | The Display panel's green dot: the green accent's pen (beside the word "Green") | `#4a7a0f` | `#a6d85e` | 5.14 / 9.35 on `--sheet` |

### Accents

An accent (`data-accent` on `<html>`) changes only `--pen`, `--pen-ink`, `--pen-soft` and, through `--pen`, `--focus`. Teal is the default (no attribute, or `data-accent="teal"`). Status, picture and region colors never change with the accent.

| Accent | Theme | --pen | --pen-ink | --pen-soft | pen-ink on pen | pen on sheet | pen on desk | pen on pen-soft | ink-2/3 on pen-soft |
|---|---|---|---|---|---|---|---|---|---|
| teal | light | `#0f766e` | `#ffffff` | `#ddf3ef` | 5.47 | 5.47 | 5.16 | 4.73 | 5.47 |
| teal | dark | `#4fd1c1` | `#1c1916` | `#173a36` | 9.35 | 8.33 | 9.35 | 6.62 | 5.21 |
| coral | light | `#b8432f` | `#ffffff` | `#fde7e2` | 5.41 | 5.41 | 5.10 | 4.56 | 5.33 |
| coral | dark | `#ff977f` | `#1c1916` | `#432620` | 8.32 | 7.41 | 8.32 | 6.50 | 5.74 |
| violet | light | `#6a45c4` | `#ffffff` | `#ece6fb` | 6.44 | 6.44 | 6.07 | 5.30 | 5.21 |
| violet | dark | `#b9a4ff` | `#1c1916` | `#2f2847` | 8.18 | 7.29 | 8.18 | 6.48 | 5.82 |
| blue | light | `#2457c5` | `#ffffff` | `#e3ebfc` | 6.47 | 6.47 | 6.10 | 5.41 | 5.29 |
| blue | dark | `#8fb0ff` | `#1c1916` | `#1d2a45` | 8.18 | 7.29 | 8.18 | 6.68 | 6.01 |
| green | light | `#4a7a0f` | `#ffffff` | `#edf5e0` | 5.14 | 5.14 | 4.85 | 4.59 | 5.65 |
| green | dark | `#a6d85e` | `#1c1916` | `#26331a` | 10.50 | 9.35 | 10.50 | 8.02 | 5.62 |

### Every pair the test checks

The lowest ratio over the five accents, in light and dark. Text needs 4.5:1; borders and icons 3:1; under `prefers-contrast: more` the softer inks need 7:1 and `--rule` 3:1.

| Kind | Foreground | Background | Needs | Light | Dark |
|---|---|---|---|---|---|
| text | `--ink` | `--desk` | 4.5:1 | 14.63 | 15.23 |
| text | `--ink` | `--sheet` | 4.5:1 | 15.52 | 13.57 |
| text | `--ink` | `--pen-soft` | 4.5:1 | 12.77 | 10.79 |
| text | `--ink` | `--mark-soft` | 4.5:1 | 13.77 | 10.96 |
| text | `--ink` | `--ok-soft` | 4.5:1 | 13.45 | 11.83 |
| text | `--ink` | `--warn-soft` | 4.5:1 | 13.01 | 12.29 |
| text | `--ink` | `--neutral-soft` | 4.5:1 | 13.45 | 11.68 |
| text | `--ink` | `--celebrate-soft` | 4.5:1 | 12.96 | 11.79 |
| text | `--ink-2` | `--desk` | 4.5:1 | 8.73 | 10.87 |
| text | `--ink-2` | `--sheet` | 4.5:1 | 9.26 | 9.68 |
| text | `--ink-2` | `--pen-soft` | 4.5:1 | 7.62 | 7.69 |
| text | `--ink-2` | `--mark-soft` | 4.5:1 | 8.22 | 7.82 |
| text | `--ink-2` | `--ok-soft` | 4.5:1 | 8.03 | 8.44 |
| text | `--ink-2` | `--warn-soft` | 4.5:1 | 7.76 | 8.77 |
| text | `--ink-2` | `--neutral-soft` | 4.5:1 | 8.03 | 8.33 |
| text | `--ink-2` | `--celebrate-soft` | 4.5:1 | 7.73 | 8.41 |
| text | `--ink-3` | `--desk` | 4.5:1 | 5.97 | 7.35 |
| text | `--ink-3` | `--sheet` | 4.5:1 | 6.33 | 6.55 |
| text | `--ink-3` | `--pen-soft` | 4.5:1 | 5.21 | 5.21 |
| text | `--ink-3` | `--mark-soft` | 4.5:1 | 5.61 | 5.29 |
| text | `--ink-3` | `--ok-soft` | 4.5:1 | 5.49 | 5.71 |
| text | `--ink-3` | `--warn-soft` | 4.5:1 | 5.30 | 5.93 |
| text | `--ink-3` | `--neutral-soft` | 4.5:1 | 5.49 | 5.64 |
| text | `--ink-3` | `--celebrate-soft` | 4.5:1 | 5.28 | 5.69 |
| text | `--sheet` | `--ink` | 4.5:1 | 15.52 | 13.57 |
| text | `--pen-ink` | `--pen` | 4.5:1 | 5.14 | 8.18 |
| text | `--on-mark` | `--mark` | 4.5:1 | 10.10 | 10.10 |
| text | `--on-celebrate` | `--celebrate` | 4.5:1 | 4.73 | 7.64 |
| text | `--ok` | `--sheet` | 4.5:1 | 5.71 | 8.79 |
| text | `--ok` | `--desk` | 4.5:1 | 5.38 | 9.87 |
| text | `--ok` | `--ok-soft` | 4.5:1 | 4.95 | 7.66 |
| text | `--warn` | `--sheet` | 4.5:1 | 6.57 | 7.67 |
| text | `--warn` | `--desk` | 4.5:1 | 6.20 | 8.61 |
| text | `--warn` | `--warn-soft` | 4.5:1 | 5.51 | 6.94 |
| text | `--warn` | `--mark-soft` | 4.5:1 | 5.83 | 6.20 |
| text | `--neutral` | `--sheet` | 4.5:1 | 6.33 | 6.55 |
| text | `--neutral` | `--neutral-soft` | 4.5:1 | 5.49 | 5.64 |
| text | `--pen` | `--sheet` | 4.5:1 | 5.14 | 7.29 |
| text | `--pen` | `--desk` | 4.5:1 | 4.85 | 8.18 |
| text | `--pen` | `--pen-soft` | 4.5:1 | 4.56 | 6.48 |
| border / icon | `--pen` | `--sheet` | 3:1 | 5.14 | 7.29 |
| border / icon | `--pen` | `--desk` | 3:1 | 4.85 | 8.18 |
| border / icon | `--focus` | `--sheet` | 3:1 | 5.14 | 7.29 |
| border / icon | `--focus` | `--desk` | 3:1 | 4.85 | 8.18 |
| border / icon | `--ok` | `--sheet` | 3:1 | 5.71 | 8.79 |
| border / icon | `--ok` | `--desk` | 3:1 | 5.38 | 9.87 |
| border / icon | `--warn` | `--sheet` | 3:1 | 6.57 | 7.67 |
| border / icon | `--warn` | `--desk` | 3:1 | 6.20 | 8.61 |
| border / icon | `--neutral` | `--sheet` | 3:1 | 6.33 | 6.55 |
| border / icon | `--rule-strong` | `--sheet` | 3:1 | 3.69 | 3.94 |
| border / icon | `--rule-strong` | `--desk` | 3:1 | 3.48 | 4.42 |
| border / icon | `--celebrate` | `--sheet` | 3:1 | 3.28 | 6.80 |
| border / icon | `--celebrate` | `--desk` | 3:1 | 3.10 | 7.64 |
| border / icon | `--swatch-teal` | `--sheet` | 3:1 | 5.47 | 8.33 |
| border / icon | `--swatch-coral` | `--sheet` | 3:1 | 5.41 | 7.41 |
| border / icon | `--swatch-violet` | `--sheet` | 3:1 | 6.44 | 7.29 |
| border / icon | `--swatch-blue` | `--sheet` | 3:1 | 6.47 | 7.29 |
| border / icon | `--swatch-green` | `--sheet` | 3:1 | 5.14 | 9.35 |
| contrast: more | `--rule` | `--sheet` | 3:1 | 4.69 | 4.87 |
| contrast: more | `--rule` | `--desk` | 3:1 | 4.42 | 5.47 |
| contrast: more | `--ink-2` | `--sheet` | 7:1 | 11.60 | 12.28 |
| contrast: more | `--ink-3` | `--sheet` | 7:1 | 10.04 | 10.46 |
| contrast: more | `--ink-2` | `--desk` | 7:1 | 10.93 | 13.79 |
| contrast: more | `--ink-3` | `--desk` | 7:1 | 9.47 | 11.75 |

### "Look again" and coral

| Theme | --warn | --celebrate | HSL hue apart | OKLCH hue apart |
|---|---|---|---|---|
| light | `#9c3770` (326°) | `#ee5f53` (5°) | 39° | 39° |
| dark | `#f09ccc` (326°) | `#ff8a7a` (7°) | 42° | 44° |

Both need at least 30°.

### Region colors (skill tree)

Strong: borders, icons, lit marks (3:1 on sheet, desk and its own soft fill). Soft: fills under text (ink, ink-2 and ink-3 at 4.5:1). A region icon's words (`.te-icon__text`, bold .85rem: text, so 4.5:1) are `--ink` on the soft fill; the strong color stays on its border and on the drawn icons.

| Region | Light strong / soft | Dark strong / soft | Strong on sheet (L / D) | ink-3 on soft (L / D) | Icon words on soft (L / D) |
|---|---|---|---|---|---|
| foundations | `#827d74` / `#f5efe6` | `#dbd4c7` / `#343027` | 4.09 / 10.58 | 5.54 / 5.52 | 13.58 / 11.44 |
| number | `#8c5d0a` / `#ffedd7` | `#f8c658` / `#3b2e14` | 5.70 / 9.80 | 5.53 / 5.56 | 13.56 / 11.52 |
| expressions | `#036357` / `#d8f8f1` | `#67af99` / `#19372e` | 7.18 / 6.06 | 5.61 / 5.42 | 13.76 / 11.23 |
| linear-equations | `#3363e0` / `#e9f0fe` | `#91b8fe` / `#243047` | 5.25 / 7.79 | 5.53 / 5.55 | 13.57 / 11.51 |
| systems | `#5031b7` / `#eeeffd` | `#988bff` / `#2e2d46` | 8.52 / 5.55 | 5.54 / 5.59 | 13.60 / 11.57 |
| functions | `#76376f` / `#ffe8fb` | `#c087c6` / `#3b283d` | 8.25 / 5.58 | 5.48 / 5.67 | 13.44 / 11.74 |
| linear-functions | `#2a8549` / `#e0f7e4` | `#addc9e` / `#25361f` | 4.62 / 10.02 | 5.60 / 5.43 | 13.74 / 11.24 |
| exponential | `#873426` / `#fdece8` | `#d38c57` / `#422a19` | 8.24 / 5.68 | 5.53 / 5.60 | 13.55 / 11.59 |
| sequences | `#c25098` / `#feeaf4` | `#fca2ca` / `#422733` | 4.29 / 8.28 | 5.51 / 5.62 | 13.51 / 11.65 |
| quadratics | `#dc3b45` / `#feebea` | `#fb608a` / `#44262c` | 4.42 / 5.30 | 5.51 / 5.66 | 13.51 / 11.72 |
| statistics | `#138cba` / `#e0f4ff` | `#89e3f7` / `#10363e` | 3.83 / 10.68 | 5.59 / 5.45 | 13.71 / 11.29 |
| other | `#6e665f` / `#f7eee7` | `#c9bfb2` / `#352f27` | 5.63 / 8.59 | 5.53 / 5.56 | 13.55 / 11.52 |

### Tile kinds (pictures)

| Kind | Light face / edge | Dark face / edge | Edge on sheet (L / D) | Edge on face (L / D) | Ink on face (L / D) |
|---|---|---|---|---|---|
| x2 | `#edf0fe` / `#335cbb` | `#004479` / `#ccd1fc` | 6.20 / 10.46 | 5.46 / 6.70 | 13.67 / 8.69 |
| x | `#b6eed5` / `#1f7e61` | `#2d362c` / `#80b29f` | 4.98 / 6.52 | 3.84 / 5.24 | 11.96 / 10.91 |
| 1 | `#f7d391` / `#775e0c` | `#5c3a01` / `#e2ab42` | 6.19 / 7.52 | 4.33 / 4.92 | 10.85 / 8.87 |
| other | `#e7caff` / `#806a8d` | `#2f1f36` / `#cd7ff5` | 4.81 / 5.90 | 3.27 / 5.80 | 10.56 / 13.34 |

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
| `--font-heading` | `'Nunito', ui-rounded, 'SF Pro Rounded', 'Segoe UI', system-ui, sans-serif` |
| `--font-body` | `'Lexend', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--font-math` | `'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--step--1` | `.875rem` |
| `--step-0` | `1rem` |
| `--step-1` | `1.2rem` |
| `--step-2` | `1.44rem` |
| `--step-3` | `1.75rem` |
| `--step-4` | `2.25rem` |
| `--space-1` | `.25rem` |
| `--space-2` | `.5rem` |
| `--space-3` | `.75rem` |
| `--space-4` | `1rem` |
| `--space-5` | `1.5rem` |
| `--space-6` | `2rem` |
| `--space-7` | `3rem` |
| `--space-8` | `4rem` |
| `--radius-sm` | `10px` |
| `--radius` | `16px` |
| `--radius-pill` | `999px` |
| `--shadow-1` | `0 1px 2px rgba(92, 56, 28, .06), 0 4px 14px rgba(92, 56, 28, .07)` |
| `--shadow-2` | `0 2px 4px rgba(92, 56, 28, .07), 0 12px 32px rgba(92, 56, 28, .12)` |
| `--dur-quick` | `150ms` |
| `--dur-solve` | `600ms` |
| `--dur-skill` | `1400ms` |
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` |

Dark shadows: `--shadow-1` `0 1px 2px rgba(8, 4, 0, .35), 0 4px 14px rgba(8, 4, 0, .3)`, `--shadow-2` `0 2px 4px rgba(8, 4, 0, .4), 0 12px 32px rgba(8, 4, 0, .45)`. Under `prefers-reduced-motion: reduce` every `--dur-*` is `0ms`.
<!-- tokens:end -->

## Type

### Faces

All three come through the one Google Fonts `<link>` in `src/shell.html` (`display=swap`, only the weights used); the
teacher page, the skill tree explorer and the pictures dev page get a copy of that line from `build.js` (their
`<!--@@FONTS@@-->` line), so every page asks for the same faces. No font files: when Google Fonts can't be reached, each
face falls back to faces already on the device.

| Token | Face and weights | Fallbacks | Used for |
|---|---|---|---|
| `--font-heading` | Nunito 700, 800 | `ui-rounded`, `'SF Pro Rounded'`, `'Segoe UI'`, `system-ui`, `sans-serif` | `h1`-`h3` (700; the page title 800), the coach's label, card and section titles |
| `--font-body` | Lexend 400, 600, 700 | `Verdana`, `'Segoe UI'`, `system-ui`, `sans-serif` | every word: instructions, hints, buttons, stories, notes |
| `--font-math` | Atkinson Hyperlegible Next 400, 500, 600, 700 | `'Atkinson Hyperlegible'`, `Verdana`, `'Segoe UI'`, `system-ui`, `sans-serif` | math: the problem, the student's lines, the math keys, worked examples' lines, the check-up's problem and answer, Regents choices and the reference sheet, glossary examples, review and path lines, the line numbers of "Find the mistake" |

- **Why Nunito.** Rounded terminals make it friendly; its proportions and weights are those of a plain sans, so a heading
  in it reads as grown-up, not as a children's book. 700 for headings, 800 for the page title and the coach's label.
- **Why Atkinson Hyperlegible Next for math.** It was drawn (by the Braille Institute) so that look-alike characters
  can't be mixed up: `1`, `l` and `I` all differ (a flag and a foot on the 1, a tail on the l, bars on the I) and the
  zero is slashed by default, so `0` and `O` differ too. Its digits have a tabular form (`tnum`: every digit the same
  width, measured), so lines of math line up. It is proportional, not monospaced: a monospaced face makes
  `2(x + 3) − 4(x − 1) = 14` about a third wider, which a 320 px phone at extra large text can't afford. Lexend, the
  body face, has no tabular digits at all (measured: `tnum` changes nothing), which is why math moved off it.
  `.problem-btn` and the other math rules set `font-variant-numeric: tabular-nums slashed-zero` (slashed-zero is for a
  fallback face that has the feature; Atkinson's zero is slashed already). The words around the math (a story, a tag,
  a skill name, the "More keys" toggle) stay in `--font-body`.
- **Fallbacks.** Headings: `ui-rounded` is SF Pro Rounded on Apple devices, then Segoe UI on Windows, the system face
  elsewhere. Math: Verdana (Windows and macOS) keeps the hyperlegible traits that matter here (a serifed `I`, a 1 with a
  foot, a narrow 0) and has tabular digits; then Segoe UI and the system face.
- **No handwriting face.** Caveat is gone. Its x-height is 0.37 em against Lexend's 0.53 em (measured in the browser), so
  the margin notes at 1.2 to 1.3 rem read like Lexend at 0.84 to 0.91 rem: below the about-1.1 rem we want for words a
  student has to read, and a thin pen stroke in `--ink-3` on top. It would need about 1.6 rem to get there, louder than
  the line it is about. So the notes on a flagged line ("look again") and on the lines after it are `--font-body` in
  italic at `--step-0` (600 and `--warn` on a flagged line, 400 and `--ink-3` after it; both clear 4.5:1 on the row's
  tint, see the tables). Lexend has no italic on Google Fonts, so the browser slants it: no extra file. The coach's
  label is `--font-heading` 800 at `--step-1` in `--pen`; the line numbers of "Find the mistake" are `--font-math` 700.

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

`--space-1` (0.25rem) to `--space-8` (4rem): 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4 rem. Gaps inside a card are `--space-2` to
`--space-4`; between cards `--space-5`; a panel's padding 1.25rem (`--panel-pad`, between `--space-4` and `--space-5`). The page keeps a 16 px side gutter and never scrolls sideways at 320 px with default and large text, or at 360 px
with extra large text. Touch targets are at least 44 by 44 px.

## Shape

- `--radius` 16 px: cards, panels, the coach box, dialogs. `--radius-sm` 10 px: inputs, small tiles, chips inside cards.
  `--radius-pill` 999 px: every button, tags, badges, toggles.
- **Shadows** are soft and warm-tinted (brown, not grey-blue): `--shadow-1` for resting cards, `--shadow-2` for things that
  float (an open drawer, a dialog, a celebration card). Dark mode uses deeper, nearly black shadows. `--shadow` is kept as
  `--shadow-1` for the rules that already use it.
- **Focus** is always visible: a `--focus` outline at least 3 px wide, 2 px outside the control (an outline, so it still
  shows in forced colors). On a filled pen button the ring is `--ink`, so it is never the button's own color. The work
  lines keep their 2 px inset ring (checked by the browser tests).

## Motion

`--dur-quick` (150 ms) for hovers and presses; `--dur-solve` (600 ms at most) for the small celebration on a solve;
`--dur-skill` (1.5 s at most) for the bigger moment when a skill is finished; `--ease-out` for everything that settles.
Under `prefers-reduced-motion: reduce` every duration is `0ms` and every animation is replaced by its still end state
(no movement, no flashing). Nothing moves on its own except a celebration the student caused.

## Components

### Buttons

- **Primary**: a filled pill, `--pen` with `--pen-ink` text, bold, at least 44 px tall. A tab never shows two primary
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
- **Secondary**: an outlined pill, transparent with a `--rule-strong` border and `--ink` text; hover darkens the border.
- **Quiet**: a text button, no border, `--ink-2` text, `--pen-soft` behind it on hover.
- Every button has words (visible text; an icon-only button where space is short gets an `aria-label`), a
  `--focus` ring, and a pressed state (a slight darkening; a 1 px nudge only when motion is allowed). Disabled buttons are
  faded and say why nearby in words.

### Cards on the tree tab and the screens around it

- **A card the student works through** (the check-up's cards and done screen, the unlock check, the region check, the
  "Quick review", "Today's session"): `--sheet`, a 1 px `--rule` edge, `--radius`, `--shadow-1`, and a 4 px `--pen` edge
  along its top (the same top edge the region cards and climbs have in their region's color). Its heading is
  `--font-heading` 800 at `--step-1`. Inside a running session, the step it holds (the review, the worked example) loses
  its own card edge, so cards never stack. Regents practice is the page's panel with the same pen top edge.
- **A card that shows** (the rocket and the stats, today's quest, the missions, the toolbox, the save code, the skill's
  panel in the drawer): `--sheet`, a 1 px `--rule` edge, `--radius`, `--shadow-1`; a heading with its icon on a soft round
  `--pen-soft` badge.
- **Soft notes inside a card** sit on the desk (`--desk`) or a soft tint with a 4 px edge on the left: the check-up's
  "For example" (a sunny `--mark` edge), "Your starting point" (`--mark-soft`, a map pin), "Ready for a refresh"
  (`--mark-soft`), the "How sure are you?" box (`--desk`, a pen edge), the skill's state in the drawer (its state's soft
  color: `--pen-soft` open or working, `--ok-soft` done, `--neutral-soft` locked), the worked lines of a review.
- **Steps and states as pills**: the session's progress line is one soft pill per step (done: `--ok-soft` and a check,
  now: `--pen-soft`, a 2 px pen edge, bold words and a filled ring, coming up: an empty ring); the tree's key is one pill
  per state, its icon on a round badge of the state's color; XP, the streak and the freeze days are soft chips, the
  number in the heading face. A mission's or a tool's icon sits on a round badge (`--ok-soft` launched or earned,
  `--pen-soft` ready, `--neutral-soft` still to come).
- **Controls inside cards**: an answer box or the save-code box is a control (`--rule-strong` edge, `--radius-sm`, 44 px);
  a Regents choice is a rounded card with a 2 px `--rule-strong` edge (pen on hover, a dashed edge on `--mark-soft` when
  tried, `--ok` when right); a skill to go to in the drawer is a 44 px row with a pen arrow; "Read aloud" is a soft
  `--pen-soft` pill with its speaker icon and its own words; a math word's card floats a little (`--shadow-2`) with a pen
  edge on its left.
- **The save code** is a ticket: the code in the math face (no 0 / O, 1 / I mix-ups) on `--mark-soft` inside a dashed
  `--rule-strong` edge.
- **The hand-off card** ("Show your teacher") is a clean `--sheet` card with a solid `--rule-strong` edge, held up to a
  teacher; the tutor's own notes are a dashed card on the desk, so they read as the tutor's, not the student's.

### Line marks

- **"Checks out"**: a soft green badge (`--ok-soft` fill, `--ok` check icon and words) at the end of the line.
- **"Look again"**: a soft plum badge (`--warn-soft` fill, `--warn` icon and words "Look again"), plus the wavy underline
  under the part of the line to look at. Never red, never the words "wrong", "incorrect" or "failed".
- **"Not checked yet"**: a neutral badge (`--neutral-soft` fill, `--neutral` icon and words).
- Where they sit: the icon on a soft round badge in the margin, next to the line number, on every sheet; the words badge
  at the end of the line when the sheet is at least 30 rem wide (a container query), and on a narrower sheet the "look
  again" badge drops under the line while "checks out" and "not checked yet" keep the margin badge alone. The words of
  every badge are `aria-hidden`: the margin's own words are what a screen reader hears, once.
- Every mark has its icon and its words, so it reads the same in grayscale, in forced colors and with a screen reader.

### Coach box

A warm card (`--sheet`, `--radius`, `--shadow-1`) with a small rounded speech tail toward the line it talks about. It
is a voice, not a character: no face, no avatar, no name. Hints sit inside in `--ink`; the hint tags in `--ink-3`; the
picture cards for mistakes keep their own frame inside it.

### Illustrations

Simple, geometric and warm (rounded shapes in coral, yellow, teal and the soft tints), never cute, never a character. At
most one per screen. Where they are: the notebook on the empty feedback box; the paper plane at the end of a "Find the
mistake" round and beside the heading of a finished "Today's session"; a few stars beside the heading of the check-up's
done screen and of a Regents set's end screen (`.look-done` in `src/style.css`). The celebrations' small badges (the `sparkle` of a
solve, the `burst` of a finished skill) are part of their words, not illustrations of the screen (see "Celebrations and
sound"). Always `aria-hidden="true"` (the words around them carry the meaning), drawn in code as inline SVG,
and they never show numbers or math (they can never give an answer away). They use tokens, so they follow dark mode and
forced colors (in forced colors they become `CanvasText` outlines or disappear).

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
