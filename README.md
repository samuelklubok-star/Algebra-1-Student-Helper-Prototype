# Algebra Step Checker

A prototype for students who struggle with Algebra 1. A student writes their work one step per line, by typing or from a photo of their paper. A math engine finds the **first step that went wrong**, and an AI coach asks a guiding question so the student fixes it themselves. It never gives away the answer.

Built for a research grant on using AI to help kids learn, starting with the NY Algebra I Regents.

| Phone | Hint ladder |
| --- | --- |
| <img src="docs/screenshot-phone.png" width="260" alt="Phone view: sample work with line 1 flagged and a coach question"> | <img src="docs/screenshot-hint-ladder.png" width="420" alt="Desktop view: three hints, ending with a verified worked example"> |

## What a student does

1. Pick a practice problem (equations, inequalities, simplify and factor, quadratics, systems) or type their own.
2. Type each step on its own line, or upload a photo and confirm how it was read.
3. Press **Check my work**. Correct lines get a check mark, the first wrong line is highlighted, and later lines wait.
4. Read the coach's question. If still stuck: a more specific nudge, then a worked example of a *different* problem.
5. Fix the line and check again. When every step checks out, explain one step in their own words.

## How it works

```
photo ─► AI reads handwriting ─► student confirms lines
typed lines ─────────────────────────────┐
                                         ▼
                  math engine checks every line against the problem
                  (no AI: exact solution sets / values for every x)
                                         │
                       first wrong line + detected mistake type
                                         ▼
          AI coach writes a question ─► answer-leak guard ─► shown
          (falls back to built-in hint text if AI is off or the guard blocks it)
          AI worked example ─► every step re-checked by the math engine ─► shown
```

- **The math engine is the authority.** Equations and inequalities are compared by their solution sets; expressions by their value at many x; in a system of two equations, each line must follow from the two equations (a combination of them). It recognizes common slips by re-applying known buggy rules to the previous line: distributing to only one term, sign errors with negatives, moving a term without changing its sign, dividing only one term, the wrong inverse operation, not flipping an inequality, squaring a sum term by term, factoring signs, losing a solution, forgetting the ±, quadratic-formula slips (−b² for b², b for −b, a sign slip in b² − 4ac, dividing only part of the top by 2a), adding to one side only when completing the square, and more. Radical answers must be in simplest radical form.
- **The AI only works with words and pictures.** It reads photos and writes hints. Prompts mark the real answer as secret, every hint passes `leakCheck()`, and every example passes `verifyExample()`.
- **Built-in hints** cover every mistake type, so the page still works with no AI.

## Files

| Path | What it is |
| --- | --- |
| `src/engine.js` | Math engine (Node + browser). Parsing, solution sets, first wrong step, finished-or-not, mistake detectors, answer-leak guard, example verifier. |
| `src/problems.js` | 29 practice problems with planted-mistake samples and solutions; 28-entry mistake catalog with built-in hints. |
| `src/app.js` | Page logic and the `AI` adapter (all model calls go through it). |
| `src/style.css`, `src/shell.html` | Styles (light and dark) and markup. |
| `build.js` | Builds `dist/algebra-step-checker.html` (Claude Artifact) and `dist/standalone.html` (any web host). |
| `test/` | Engine tests (`run.js`, `cases.js`, `REPORT.md`) and Playwright browser tests (`e2e.js`). |
| `test/real/` | Real-work test set: anonymized student work with a teacher's marking, and a runner that reports how often the engine agrees (`REPORT.md`). |
| `.github/` | Copilot instructions, Copilot setup steps, CI. |
| `data/skills.json` | Skill map: 140 small skills (20 grade 6-8 foundations, 120 Algebra I) tagged with NY Next Generation standards, prerequisites, common mistakes, and how well the engine can check each one. `data/skill-engine-notes.json` holds per-skill engine findings. |
| `scripts/` | `check-skills.js` validates the skill map (part of `npm test`); `skill-map-review.js` writes `docs/skill-map-review.md` (teacher review table) and `docs/skill-map-engine-notes.md`. |
| `docs/starter-issues.md` | Ready-to-paste GitHub issues for the next features. |

## Run it

```bash
npm install
npm run build        # writes dist/
npm test             # math engine: 117 step cases, leak guard, example verifier, problem bank,
                     #   plus the real-work comparison (test/real/REPORT.md)
                     #   and the skill map check (data/skills.json)
npm run check        # build + engine tests + browser tests (needs: npx playwright install chromium)
```

Open `dist/standalone.html` in a browser to try it without the AI coach (it needs internet for math.js and fonts).

## Test results (v0.3)

- First wrong step found in the right place: 117/117 cases
- Finished vs. unfinished work: 117/117
- Mistake type detected where specified: 35/35
- Answer-leak guard: 23/23; example verifier: 9/9
- Browser tests: 43/43, with and without a mock AI coach, at phone and desktop widths

These cases were written alongside the engine, so they show it does what it was designed to do. They don't yet show how it handles real student work. `test/real/` is ready for that: add anonymized student work with a teacher's marking (format and privacy rules in [`test/real/README.md`](test/real/README.md)), and `npm test` reports how often the engine agrees and lists every disagreement in [`test/real/REPORT.md`](test/real/REPORT.md). It holds 5 made-up examples for now.

## Publish and share

- **As a Claude Artifact** (current prototype): publish `dist/algebra-step-checker.html` with the `sample` capability. Viewers sign in with their own Claude account, approve the page once, and their usage pays for the AI coach. Good for demos and teacher feedback; not for real students.
- **As a website**: host `dist/standalone.html` (for example on GitHub Pages). It runs with built-in hints only. To turn the AI coach on, add a small server that holds the API key and change the `AI` object in `src/app.js` to call it (see `docs/starter-issues.md`, issue 1).

## Build with GitHub Copilot in the cloud

1. Push this repo to GitHub (the Copilot files must be on the default branch).
2. `.github/copilot-instructions.md` tells Copilot the project's rules; `.github/workflows/copilot-setup-steps.yml` prepares its cloud workspace and runs the tests.
3. Create issues from `docs/starter-issues.md` and assign them to **@copilot**. It works in GitHub Actions and opens a pull request; CI runs every test on it. Review and merge.

## Limits of this prototype

- One variable, or a system of two straight-line equations in two variables. No linear-quadratic systems, functions, graphs, or statistics yet.
- Handwriting reading can misread messy work, which is why students confirm every line.
- AI hints in the Artifact version can take a few seconds; worked examples take longer because each one is verified.
- Not ready for real students: no data-privacy agreement, accounts, or teacher dashboard yet.

## Privacy

The page stores no student work. Practice with made-up work only; don't upload names or personal details. A version for real students needs a data-privacy agreement under NY Education Law 2-d, plus FERPA and COPPA compliance.
