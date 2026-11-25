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
the light set in dark mode. Every accent passes every contrast check in light and dark (the tables below). Nothing sets
`data-accent` yet; the display panel (step 5) will, for the visit only.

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
  `--celebrate-soft`, every region's soft fill).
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
  fill) and one soft fill (under text) per region. Each region also shows its name and its icon, so color is never the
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

Strong: borders, icons, lit marks (3:1 on sheet, desk and its own soft fill). Soft: fills under text (ink, ink-2 and ink-3 at 4.5:1).

| Region | Light strong / soft | Dark strong / soft | Strong on sheet (L / D) | ink-3 on soft (L / D) |
|---|---|---|---|---|
| foundations | `#827d74` / `#f5efe6` | `#dbd4c7` / `#343027` | 4.09 / 10.58 | 5.54 / 5.52 |
| number | `#8c5d0a` / `#ffedd7` | `#f8c658` / `#3b2e14` | 5.70 / 9.80 | 5.53 / 5.56 |
| expressions | `#036357` / `#d8f8f1` | `#67af99` / `#19372e` | 7.18 / 6.06 | 5.61 / 5.42 |
| linear-equations | `#3363e0` / `#e9f0fe` | `#91b8fe` / `#243047` | 5.25 / 7.79 | 5.53 / 5.55 |
| systems | `#5031b7` / `#eeeffd` | `#988bff` / `#2e2d46` | 8.52 / 5.55 | 5.54 / 5.59 |
| functions | `#76376f` / `#ffe8fb` | `#c087c6` / `#3b283d` | 8.25 / 5.58 | 5.48 / 5.67 |
| linear-functions | `#2a8549` / `#e0f7e4` | `#addc9e` / `#25361f` | 4.62 / 10.02 | 5.60 / 5.43 |
| exponential | `#873426` / `#fdece8` | `#d38c57` / `#422a19` | 8.24 / 5.68 | 5.53 / 5.60 |
| sequences | `#c25098` / `#feeaf4` | `#fca2ca` / `#422733` | 4.29 / 8.28 | 5.51 / 5.62 |
| quadratics | `#dc3b45` / `#feebea` | `#fb608a` / `#44262c` | 4.42 / 5.30 | 5.51 / 5.66 |
| statistics | `#138cba` / `#e0f4ff` | `#89e3f7` / `#10363e` | 3.83 / 10.68 | 5.59 / 5.45 |
| other | `#6e665f` / `#f7eee7` | `#c9bfb2` / `#352f27` | 5.63 / 8.59 | 5.53 / 5.56 |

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
| `--font-heading` | `'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif` |
| `--font-body` | `'Lexend', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--font-math` | `'Lexend', Verdana, 'Segoe UI', system-ui, sans-serif` |
| `--font-hand` | `'Caveat', 'Segoe Print', 'Comic Sans MS', cursive` |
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

- **Faces.** `--font-heading` (rounded, friendly headings) and `--font-body` (a very readable body face) plus
  `--font-math` for problem lines and `--font-hand` for the handwritten touches. In step 1 they point at today's faces
  (Bricolage Grotesque, Lexend, Caveat, with system fallbacks); step 2 brings the new faces through the existing Google
  Fonts `<link>` in `src/shell.html`, with `ui-rounded` and system fallbacks. No font files.
- **Scale** (ratio about 1.2, in rem so it follows the text-size setting): `--step--1` small notes and tags, `--step-0`
  body, `--step-1` card titles, `--step-2` section headings, `--step-3` the page title on a phone, `--step-4` the page title
  on a wide screen. Body line height 1.5; headings 1.1 to 1.25. Never smaller than `--step--1` for words a student reads.
- **Numbers** use `font-variant-numeric: tabular-nums` wherever lines of math line up.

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

- **Primary**: a filled pill, `--pen` with `--pen-ink` text, bold, at least 44 px tall. At most one primary button visible
  per tab (the one thing to do next: "Check my work", "Next problem").
- **Secondary**: an outlined pill, transparent with a `--rule-strong` border and `--ink` text; hover darkens the border.
- **Quiet**: a text button, no border, `--ink-2` text, `--pen-soft` behind it on hover.
- Every button has words (visible text; an icon-only button where space is short gets an `aria-label`), a
  `--focus` ring, and a pressed state (a slight darkening; a 1 px nudge only when motion is allowed). Disabled buttons are
  faded and say why nearby in words.

### Line marks

- **"Checks out"**: a soft green badge (`--ok-soft` fill, `--ok` check icon and words) at the end of the line.
- **"Look again"**: a soft plum badge (`--warn-soft` fill, `--warn` icon and words "Look again"), plus the wavy underline
  under the part of the line to look at. Never red, never the words "wrong", "incorrect" or "failed".
- **"Not checked yet"**: a neutral badge (`--neutral-soft` fill, `--neutral` icon and words).
- Every mark has its icon and its words, so it reads the same in grayscale, in forced colors and with a screen reader.

### Coach box

A warm card (`--sheet`, `--radius`, `--shadow-1`) with a small rounded speech tail toward the line it talks about. It
is a voice, not a character: no face, no avatar, no name. Hints sit inside in `--ink`; the hint tags in `--ink-3`; the
picture cards for mistakes keep their own frame inside it.

### Illustrations

Simple, geometric and warm (rounded shapes in coral, yellow, teal and the soft tints), never cute, never a character. At
most one per screen. Always `aria-hidden="true"` (the words around them carry the meaning), drawn in code as inline SVG,
and they never show numbers or math (they can never give an answer away). They use tokens, so they follow dark mode and
forced colors (in forced colors they become `CanvasText` outlines or disappear).

### Icons

One rounded line set: a 24 px grid, a 2 px stroke with round caps and joins, `stroke="currentColor"`, no fill unless the
shape needs one. An icon always comes with words (visible, or as the button's name when space is short); `aria-hidden` on
the icon itself. Drawn in code as inline SVG.

### Celebrations and sound

Small and warm. A solve gets a quick coral-and-yellow burst (`--dur-solve`) and one kind, specific line; finishing a
skill gets a bigger moment (`--dur-skill`). Soft sounds are on by default with a mute button always in reach. Both are
built in later steps (celebrations step 4, sound and the mute button step 5); under reduced motion a celebration is a still
picture with the same words.

### Display settings

Each student can pick an accent (teal, coral, violet, blue, green), light or dark, and a text size. With nothing picked
everyone gets the same default look (teal, the device's light or dark, default text size). The choices last for the visit
only, in memory: nothing is stored or sent (the only thing stored in the browser stays the teacher-view toggle). The
display panel is built in step 5; this step only provides the CSS.

### Forced colors

Every component keeps working in forced colors (Windows high contrast and others): borders become `CanvasText`, the
selected and focused things `Highlight`, disabled things `GrayText`; SVG pictures map faces to `Canvas` and edges, stripes
and text to `CanvasText`. Status, selection and focus never rely on color there: icons, words, outlines and underlines
carry them. New components add their own `@media (forced-colors: active)` rules.

### Reduced motion

Every animation and transition uses the `--dur-*` tokens or sits in `@media (prefers-reduced-motion: no-preference)`, so
under reduced motion it shows its end state at once. Glows, bursts and slides become still states with the same words.
