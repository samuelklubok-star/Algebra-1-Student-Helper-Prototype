# Senior Frontend Engineer review (before), condensed faithfully

Measurements are in /tmp/claude-0/s/238035256457/scratchpad/redesign/review-fe/ (measure.json, style-only-classes.txt).
No test suites were run.

## Findings
1. **The CSS is organised by feature, not by component.**
   - 1,934 selectors, grouped by prefix: tree 177, rg 142, nm 82, explore 78, ss 74, find 72, which 56, rv 49, qc 47.
   - The same recipes are rebuilt by hand: 54 white rounded cards, 75 min-height:44px, 25 pills, 20 round badges, 16
     uppercase tags, 23 left edges, 5 top pen edges, and 107 tinted backgrounds (`--pen-soft` 44).
   - At 1440 the Practice screen shows 18 button styles, 12–13 box styles, 20 font combinations and 12 sizes from 12 to
     36px.
   - There is almost no dead CSS (runtime class names). 18% of style.css is comments, which the build does not strip.
2. **The coach is far from the line.** The gap from the flagged row to the verdict is 418px at 1440, 579px at 390 and
   865px at 320 with xl text. At 1440×900 they are never on screen together. `feedbackIntoView` (app.js:1810) scrolls
   to work around this.
3. **The tests lock in the current taste.** Edit these on purpose:
   - tokens.js:114 (`--radius` 16px), :141 (`.btn` pills, `.panel` `--radius`), :137 (warm shadows);
   - tokens.js:118 (the exact Nunito/Lexend/Atkinson strings), :104 (at least 19 forced-colors blocks);
   - e2e.js:12392–12399 (face names and the Google Fonts URL);
   - e2e hard-coded `rgb(39, 35, 32)` (dark `--sheet`, 6 times) and `rgb(28, 25, 22)` (twice).
4. **The screenshots don't show the real type.** Only Lexend is served locally in e2e and design-shots; Nunito and
   Atkinson fall back.
   - Production loads 9 weights through a render-blocking Google Fonts `<link>`.
   - build.js:132 matches the `<link>` block with an exact regex.
   - New faces would need local woff2 files for true-metric tests, which means asking the owner for a devDependency.
     `bricolage-grotesque` and `caveat` are installed but unused.
5. **Wide screens are wasted.** Practice is a 46rem column in a 90rem frame (style.css:810–811); the tree is full
   width.
6. **Tree text is too small:** .78rem and .82rem (tree-explorer.css:367–368), 12.48px.
7. **Load:** 0.6–0.8s locally. 6.6s on slow 4G (docs/page-size.md, target 3s, not met). CSS is 5.4% of the page.
8. **Minor:** at 320 xl, `.row-status--unchecked` runs to 335px (clipped). style.css is shared by four pages (student,
   teacher, pictures-dev, tree-explorer).

## Hooks
**Keep:**
- every id in shell.html and the runtime ids: `#row-N`, `#line-N`, `#mark-N`, `#feedback-body` (435 e2e refs),
  `#btn-check`, `#view-tab-*`, `#tree-explorer`, `#gl-pop`, `#rg-*`, `#own-box`, `#save-input`;
- the 60 `data-fk` values (focus restore after a redraw);
- the `data-state/stage/item/unit/key/card/speak/group/flags/sig` attributes, and `data-accent/theme/text` on
  `<html>`;
- roles and tablists, `aria-live` (`#feedback-body`, `#path-status`, `#explore-status`), `aria-describedby` on the
  inputs, and heading levels;
- the classes code or tests use (672 at most): `.problem-btn`, `.tree-node`, `.verdict`, `.gl-term`, `.row`,
  `.line-input`, `.exm`, `.te-*`, `.coach`, the `is-*` states and `.btn--primary` (the "two filled buttons in view"
  rule, e2e.js:141);
- print: `.print-sheet` as a direct child of `<body>`, and the light-token copy in the print block (style.css:2128).

**Free:** 578 style-only classes (style-only-classes.txt). Rule: keep every class name the code emits and change its
look; add new component classes beside the old ones.

## Stages
0. Baseline counts. Also run the shipped flow with `E2E_FOLD=1 E2E_ASKING=1 E2E_OPEN_CHECKUP=1`.
1. **Token values and faces** (same token names):
   - the light block, the dark media block and `[data-theme=dark]` (identical);
   - accents set only `--pen`, `--pen-ink`, `--pen-soft`, with `--swatch-*` equal to the accent's pen;
   - the `--r-*` tokens in tree-explorer.css, the pictures.css tiles and the print copy.
   - Fonts: the link, the build.js:132 regex, tokens.js:115/118, e2e.js:12392–12399, `fontCss`.
   - Then `node scripts/design-tokens.js --md`.
   - Tests: tokens, build, `look-sizes`, `look-display`, and a grep for `rgb(`.
2. **A component layer:**
   - one button family, one surface, one tag, one status mark and one disclosure, applied through selector lists;
   - rem only; `:focus-visible` 3px kept;
   - forced colours mapped (tokens.js:104 changes on purpose if the block count drops).
   - Tests: tokens, `fixes-look`, `feel-4-*`, `aria` (CSS alone should not change snapshots).
3. **Composition:** the masthead, the wide Practice grid and the coach placement.
   - Tests: `feel-4-6/7/13`, `handoff`, `look-sizes`, `aria`, `test/core.js` (calm budget: 8 controls and 110 words at
     390 and 1366), `size`.
4. **The tree:** tree-explorer.css only (the audit page shares it).
   - Tests: `test/tree-explorer.js`, `explorer`, `quick`, `open-checkup`, `used`.
5. **The teacher page.** Tests: `teacher-app`, `classes`, `reteach`, `print`, `print-more`.
6. **Finish:** `npm run check`, a size re-record if needed, and an ARIA re-record on purpose only.

## The coach beside the line
- `renderSheet` rebuilds `#lines` (app.js:1226–1243), so never put the coach inside a row.
- `#feedback-body` is the live region. The snapshots `1-feedback` and `2-hint-*` are scoped to `#feedback`;
  `1-sheet-flagged-line` to `#work`.
- **Safest:** at 64rem or more, put `#work` and `#feedback` (already siblings) in a two-column grid. Align the coach to
  the row with `--flag-y` set in `renderFeedback` from `$('row-'+k)`, clamped, with `position: sticky` as a fallback.
  Don't use CSS anchor positioning alone.
- **Phones:**
  - Never use CSS `order`.
  - Pull the keys and the action row closer, or move the `<section id="feedback">` (id, h2, aria-labelledby)
    directly after the sheet controls.
  - Moving it changes the `#work` snapshot, `feedbackIntoView` and the feel-4-13 geometry checks.

## The tree
- **Free to restyle:** student mode is mounted into `#tree-explorer` (API `render`, `show`, `select`, `focusSkill`,
  `close`, `setModel`, `pick`, plus the `decorate`, `markers` and `details` hooks).
- **Geometry is fixed by the model:** cards are absolutely positioned with inline percentages from `model()`
  (tree-explorer.js:1043); the roads are an aria-hidden SVG.
- **Phones:** below 1000px it is the `.te-list` tier list, and the drawer is a bottom sheet.
- **Colour:** region colours come through inline `--r-*` values.
- **Changing the shape** means changing tree-explorer-config/model and test/tree-explorer.js (no crossings).

## Risks
- Chain init-script overrides.
- CI is slower: e2e has 95 waitForTimeout calls and 253 bounding-box checks. Wait for state, and tie transitions to the
  `--dur-*` tokens (0 under reduced motion); entry animations break geometry checks.
- Add `size-adjust` fallbacks for the fonts.
- Scope student-only rules under `.page--app` (shared stylesheet).
- rem sizing; test 320 and 360 at xl; `picRelayout`.
- Test the shipped switches (core, fold, asking, opening check-up), not only the test defaults.
