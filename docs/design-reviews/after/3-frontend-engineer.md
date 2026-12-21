**Redesign review (`step-redesign` against `origin/main`)**

The redesign does what it set out to do for the student: the coach's note now sits level with the flagged line. But it adds a 650-line CSS layer on top of the old styles instead of consolidating them, and it breaks the layout at 1024 px with larger text. The new mechanism (`marginPlace()` and the mirror under the line) has no tests at all.

I diffed `origin/main..HEAD` rather than the merge base, because main already contains step-lost-line, so that diff is the redesign's own work. `dist/` is fresh: a rebuild in a scratch copy came out byte-identical. My probe scripts are in `/tmp/claude-0/s/238035256457/scratchpad/redesign/after-fe/` (`measure2.js`, `edge.js`, `narrow.js`, `ro.js`, `mirror.js`, `cssstat.js`); screenshots are in its `shots/` folder.

## 1. Defects and risks, worst first

1. **At 1024 px with Large text, the student's line box is 154 px wide; on main it is 639 px.** I typed a 29-character line (`3(x + 4) − 2(x − 1) = 5x + 14`). It needs 325 px, so it overflows and scrolls inside the box.
   - Other widths: 1024 default 286 px (main 532); 1024 with Extra large 352 px, also overflowing (main 745).
   - Cause: only Extra large drops the 13rem contents column (style.css:2294–2308), while the margin keeps its minimum of 21rem (style.css:2412). Large text keeps both.
   - Knock-on: whenever the line overflows, the mirror falls back to drawing the line a second time underneath it.

2. **The ResizeObserver feeds back into itself.** The observer watches `#work`, `#lines` and `#feedback`, and its callback writes `--work-min` (a min-height) onto `#work`, an ancestor of `#lines` (app.js:1883–1900).
   - The page then fires `ResizeObserver loop completed with undelivered notifications` as a window `error` event.
   - When: clear the sample, type lines, press Check at 1440 px. It does not happen at 390 px or on main (`ro.js`).
   - Playwright's `pageerror` never sees it, so every "no page errors" check in the suite misses it. Any error reporter on the host page would see it.
   - Also: `lookMirrorFit` runs twice per pass (app.js:1376–1377 and 1884), and toggles classes between `scrollWidth` reads, which forces extra layout work.

3. **Nothing tests the new mechanism.** Searching `test/` and `scripts/` for `flag-y`, `marginPlace`, `work-min` or `look-line--mirror` finds nothing. My own probes:
   - The note is level with the line: within 1 px at 1024 and 1440, including with Extra large text, after resizing back and forth 20 times, and with a flagged line 24.
   - The mirror is 1 px off at every size. The mirror has `border: 1px solid transparent` (style.css:2385); the input has no border.
   - If a line above the flag is deleted after Check, `firstWrong` points at a row that no longer exists, and the note falls back to the top of the lines. That is harmless only because the note then says "You changed your work".

4. **In forced colours, a box appears around the flagged line.** The mirror's transparent border is forced visible. With and without the mirror, the pixels differ (`shots/fc-true-with.png` vs `fc-true-without.png`).

5. **The CSS is a layer added on top, not consolidated.**
   - style.css:2220–2867 is appended; the old 2,200 lines are untouched apart from the tokens.
   - There are specificity fights: selectors like `:root:not([data-text="xl"]) #pick-panel:not([data-wide]) .problem-btn[aria-pressed="true"]::before`, and rules that target buttons by id to make outlined buttons look quiet (`#btn-add`, `#btn-next`, `#btn-example`, 2395–2401).
   - Five new `!important`. One is `.row-status{display:none!important}` (2366), which hides a pill that the JS still builds on every check.
   - Rules in the same layer that are dead or overridden:

     | First rule | Overridden or duplicated by |
     |---|---|
     | Header grid, 2236–2241 | Header flex, 2850–2852 |
     | Focus underline, 2537 | Focus bar, 2649 |
     | `.verb` colour, 2340 | 2603 |
     | Floating "More" list with shadow, 2631 | Never used: the open list is static at 2846 |
     | `.art-slot`, 2259 | 2814 |
     | `.rv`, 2508 | 2734 |
     | `.pm-demo` forced-colours block, 2826–2830 | Identical copy at 2837 |
     | `.pr-save__sum` gap, 2862 | 2867 |

   - Colour literals outside custom properties: 0, which is good. But:
     - The stamp's words "Done" and "Hecho" live in CSS (2816–2817), outside `src/strings.js` and its wording tests.
     - `--radius-pill` is now 4px, so its name is misleading.
     - `.rg-switch__track` still has a 999px radius (2792).
     - The 16 px phone gutter is hard-coded about nine times.

6. **Fonts.**
   - The e2e font list is empty (e2e.js:16–21), even though `@fontsource/atkinson-hyperlegible-next` is installed. The real Atkinson face could be served locally but isn't, so every geometry and alignment check runs on Verdana or DejaVu, and Literata is never measured.
   - The self-hosted school build ships no Literata. The face is marked optional and its package isn't installed, so headings fall back to the device's serif face. `test/selfhost.js` was relaxed to match.
   - One `size-adjust` value (104%) covers Georgia, Times New Roman, Liberation Serif and DejaVu Serif, which differ a lot in width. ChromeOS may have none of those faces; I did not check on a device.
   - `lexend`, `nunito`, `bricolage-grotesque` and `caveat` are now unused dev dependencies.
   - I could not measure the size of the Literata download with its optical-size axis (no network here).

7. **The verdict heading's accessible name now has a stray space:** "Line 1 : look again." It comes from the `go-line-wrap` span (app.js:3419–3423), and the snapshots recorded it as is.

8. **Minor.**
   - A `.field-note` on the tree tab is 12.8 px, below the 0.875rem minimum in the direction.
   - The page grew 19 KB raw but shrank 8 KB gzipped, thanks to the CSS comment stripping. `test/size.js` passes at 26.9 KB over the recorded size without a re-record, which silently uses up half of the 50 KB allowance.

## 2. Tests that were weakened

- **Calm budget:** raised from 8 to 11 controls (`test/calm-budget.json`). Every measured opening screen in `core.js` is exactly 11, so the budget was set to whatever the page now shows.
- **fix 1a-3:** was "the page does not scroll"; now "the button moves no more than 48 px".
- **feel 4.13, short window (568×320):** gained an extra way to pass (the help button is in view).
- **feel 4.13, new problem:** `pTop < 40` now also passes at 1024 px or wider if the page is scrolled to the end.
- **Glossary, mouse:** the `farAfter.wordGone` check was dropped.
- **Explore relayout:** `narrow < wide` became `!==`.
- **Session check-up:** the `(optional)` assertion was removed, but the test names still quote the old words.
- **ARIA "announced once":** now counts only the part of the snapshot before the Feedback region.
- **core.js door check:** now skips quiet copies of the button.

Most of these carry an honest inline reason tied to the new layout or wording. The contrast checks that now walk up to the first opaque background are legitimate, since the boxes lost their fills. The calm-budget change and the 1a-3 tolerance are real loosenings.

## 3. Before and after counts

**Static** (my script, comments stripped). On the merge base it gives 1,940 selectors, 180 radii and 53 shadows, which reproduces the baseline review's 1,934 / 179 / 55. The table compares `origin/main` with HEAD:

| | main | redesign |
|---|---|---|
| style.css selectors | 1,981 | 2,544 |
| border-radius declarations | 184 | 280 |
| box-shadow declarations | 54 | 98 |
| `!important` | 13 | 18 |
| font-size declarations (distinct values) | 233 (40) | 287 (42) |
| tree-explorer.css selectors / radii / shadows | 335 / 32 / 16 | 387 / 46 / 23 |
| teacher.css selectors / radii / shadows | 152 / 11 / 2 | 190 / 23 / 7 |

**Runtime** (the baseline review's own counting method, main's dist against this branch's dist, no web fonts):

| Practice at 1440 px | main | redesign |
|---|---|---|
| Button styles | 19 | 21 |
| Rounded box styles | 13 | 4 |
| Bordered or filled surfaces | 15 | 11 |
| Font sizes | 12 | 9 |
| Distinct radii | 6 | 3 |
| Distinct shadows | 6 | 2 |
| Page height | 2,209 px | 1,068 px |

- At 390 px, button styles went from 19 to 23. Button styles went up, not down. "Check my work" has the same outlined style as "I'd like a hint" until the student starts working, because of main's existing one-filled-button rule.
- Tree tab at 1440 px: button styles 18 → 11, boxes 24 → 4, font sizes 12 → 8.
- Gap from the flagged row to the verdict:

  | Width | main | redesign |
  |---|---|---|
  | 1440 / 1024 | 418 px | level (1 px apart) |
  | 390 | 579 px | 125 px |
  | 320 | 687 px | 125 px |
  | 320, Extra large text | 865 px | 172 px |

## 4. What is solid

- **Hooks kept:** the only new ids are `code-toggle` and `code-panel`. All 71 `data-fk` values and every aria attribute in `app.js` are unchanged. `#feedback` moved with its id, its heading and its live region. No CSS `order` is used.
- **Tokens:** no colour literal sits outside a custom property.
- **Reduced motion and print:** with reduced motion the note's slide-in drops to 0 s. The print preview renders as one column.
- **No sideways scroll:** none of the measured widths scrolls sideways (320–1440 px, Extra large included).
- **Margin alignment:** the note stays level with the line under resizing and text-size changes.
- **Checks I ran, all passing:**

  | Check | Result |
  |---|---|
  | `test/tokens.js` | 873 checks pass |
  | `test/build.js` | 306 checks pass |
  | `test/core.js` | 4,831 checks pass |
  | `E2E_ONLY=aria` | 76/76 pass |
  | `test/size.js` | 9 checks pass |
  | `scripts/size-report.js` | Styles are 258 KB, 7.3% of the page |

  I did not run the full e2e suite.