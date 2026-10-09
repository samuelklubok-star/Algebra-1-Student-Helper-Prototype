# Instructions for GitHub Copilot

This repo is **Algebra Step Checker**, a prototype for students who struggle with Algebra 1 (NY Algebra I Regents level). A student types or photographs their work one step per line. A math engine finds the first wrong step, and an AI coach asks a guiding question so the student fixes it themselves.

## Rules that must never break

1. **The math engine decides right and wrong.** `src/engine.js` compares each line with the problem by exact computation (solution sets for equations and inequalities, evaluation at many points for expressions). AI output must never change a line's status.
2. **Hints never give away the answer.** Every AI-written hint must pass `StepCheck.leakCheck()` before it is shown. Every AI-written worked example must pass `StepCheck.verifyExample()`. If either fails, fall back to the built-in hint from `src/problems.js`.
3. **All AI calls go through the `AI` object in `src/app.js`.** Do not call a model from anywhere else. This keeps the provider swappable (Claude's in-page `sample` capability today, a server endpoint later).
4. **No student personal data.** Do not add accounts, tracking, per-student records, or storage of student work. The only thing stored in the browser is the teacher-view toggle. The only thing the server keeps is class totals for the teacher dashboard: counts per class code, with no names, no student work and nothing that tells students apart, deleted after 30 days (see `docs/privacy/privacy-review.md`; update it when the dashboard collects or shows anything new). Any server must follow NY Education Law 2-d, FERPA, and COPPA.
5. **Student-facing words are short and kind.** About a grade 6 reading level, at most two sentences per hint, no "wrong" or "incorrect", refer to lines by number ("line 2").
6. **Accessible by default.** Every control works by keyboard, has a label, and status is shown with an icon or text as well as color.

## Layout

- `src/engine.js` – the math engine. UMD module: works in Node (`require`) and in the browser (`window.StepCheck`). Depends only on math.js. No DOM code here.
- `src/problems.js` – practice problems (each with planted-mistake `sample` work and a correct `solution`) and the common-mistake catalog with built-in hint text. UMD (`window.StepCheckData`).
- `src/strings.js` – every student-facing string in English and Spanish (UI text, engine messages, mistake hints, word-problem stories). UMD (`window.StepCheckStrings`). Language comes from `?lang=` or the browser and is never stored; the AI coach answers in that language; the teacher view stays in English. `test/strings-selftest.js` checks every string has a Spanish version.
- `src/app.js` – page logic: problem picker, line editor, photo reading, hint ladder, explain-a-step, teacher view. Vanilla JS; build DOM with the `h()` helper and `textContent`. Never put untrusted text (student input or AI output) into `innerHTML`.
- `src/style.css`, `src/shell.html` – styles and markup. Colors are CSS variables with light and dark values.
- `server/index.js` – AI coach server: serves `dist/standalone.html`, `POST /api/coach` (Anthropic SDK, key from `ANTHROPIC_API_KEY`), the teacher page at `/teacher` and the class routes under `/api/class`. Logs no student text, class codes or IP addresses. `test/server.js` tests it with the API mocked.
- `server/classes.js` – class totals: counts per class code per day in one JSON file, deleted after 30 days; the dashboard key is stored only as a SHA-256 hash; messages with any field beyond `code, problem, outcome, was, mistakes` are refused.
- `src/teacher.html`, `src/teacher.js`, `src/teacher.css` – the teacher page: make a class code, see 7/30-day totals, delete all class data. English only, like the teacher view.
- `docs/privacy/` – the dashboard's privacy review and a data-privacy agreement template.
- `build.js` – assembles `dist/algebra-step-checker.html` (Claude Artifact content), `dist/standalone.html` (complete page) and `dist/teacher.html` (teacher page).
- `test/cases.js`, `test/run.js` – engine tests; writes `test/REPORT.md`.
- `test/e2e.js` – Playwright browser tests, with a mock of Claude's `sample` capability.

## How to work in this repo

- Run `npm run build && npm test` after any change; run `npm run check` before opening a pull request (it adds the browser tests).
- Every engine change needs a new case in `test/cases.js` that fails before the change and passes after. Keep all existing cases passing.
- Adding a practice problem: add it to `src/problems.js` with `sample` (one planted mistake) and `solution`. `npm test` validates both.
- Adding a mistake type: add a catalog entry and a `tagToMistake` mapping in `src/problems.js`, and, where possible, a detector in `mistakeRules()` in `src/engine.js` (apply the buggy rule to the previous line and compare with the student's line).
- `src/engine.js` and `src/problems.js` use plain ES5-style code (`var`, `function`) so they run anywhere without a build step. Keep it that way.
- math.js is pinned to 15.2.0 in `package.json` **and** loaded from `https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js` in `src/shell.html` and `test/e2e.js`. Change all three together.
- Don't add dependencies unless they remove real work. The page must stay a single self-contained file plus the math.js script.
