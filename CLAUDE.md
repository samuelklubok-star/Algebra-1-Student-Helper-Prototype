# Algebra Step Checker

A prototype for high school students who struggle with Algebra 1 (NY Algebra I
Regents). A student writes their work one step per line. A math engine finds the
first wrong step, and an AI coach asks a guiding question without giving away
the answer. See `README.md` for the full picture and `docs/starter-issues.md`
for planned features.

## Rules (non-negotiable)

- **The math engine (`src/engine.js`) decides right and wrong. AI never does.**
- **Hints never reveal the answer.** Every AI hint passes `leakCheck()`, and
  every AI worked example passes `verifyExample()`.
- **All AI calls go through the `AI` object in `src/app.js`.**
- **No student personal data is stored, logged, or tracked.**
- **Student-facing text:** about a grade 6 reading level, short, kind.
- Built-in hints must cover every mistake type, so the page works with no AI.
- Every engine change gets new test cases in `test/cases.js`. All old tests
  must still pass.

## Layout

| Path | What it is |
| --- | --- |
| `src/engine.js` | Math engine (Node + browser): parsing, solution sets, first wrong step, finished-or-not, mistake detectors, `leakCheck()`, `verifyExample()`. |
| `src/problems.js` | Practice problems with planted-mistake samples and solutions; mistake catalog with built-in hints. |
| `src/app.js` | Page logic and the `AI` adapter (all model calls go through it). |
| `src/style.css`, `src/shell.html` | Styles (light and dark) and markup. |
| `build.js` | Builds `dist/algebra-step-checker.html` (Claude Artifact) and `dist/standalone.html` (any web host). |
| `test/` | Engine tests (`run.js`, `cases.js`, `REPORT.md`) and Playwright browser tests (`e2e.js`). |
| `.github/` | Copilot instructions, Copilot setup steps, CI. |
| `docs/starter-issues.md` | Ready-to-paste GitHub issues for the next features. |

## Commands

```bash
npm ci
npm run build        # writes dist/
npm test             # math engine tests
npm run check        # build + engine tests + browser tests
                     # (first: npx playwright install --with-deps chromium)
```

## How to work

- One step per session, on its own branch.
- Start with `npm ci && npm run build && npm test` and report the results.
- Before finishing, run `npm run check` (or `npm test` if Chromium can't be
  installed, and say so).
- If a step needs a decision from the user (a cost, a privacy choice, an
  account), stop and ask instead of guessing.
