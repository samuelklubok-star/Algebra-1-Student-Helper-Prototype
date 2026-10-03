# Starter issues for GitHub Copilot

Copy each one into a new GitHub issue and assign it to **@copilot**. Each issue is sized to one pull request. Rules that apply to all of them are in `.github/copilot-instructions.md`.

---

## 1. Move the AI coach to a server endpoint

**Why:** The Artifact version uses each viewer's Claude account. A version for a classroom needs one server that holds the API key, applies rate limits, and keeps a log teachers can review.

**What to build**
- A small Node server (`server/`) with `POST /api/coach` that accepts `{ task: "hint" | "example" | "transcribe" | "explain", prompt, image? }` and calls the Anthropic Messages API with a key from an environment variable.
- In `src/app.js`, give the `AI` object a second mode that calls `/api/coach` when the page is served by this server. Keep the Claude `sample` mode working.
- Per-IP rate limit and a 10-second timeout. Never log student text with names.

**Done when:** `npm run check` passes, both modes work, and the README explains how to run the server.

---

## 2. Systems of two linear equations

**Why:** Systems are a large part of the Algebra I Regents.

**What to build**
- Teach `src/engine.js` to accept a problem made of two equations in x and y (one per line, or joined with "and").
- A step is correct if the system's solution set (a point, a line, or nothing) is unchanged. Compare by solving each system exactly.
- Detectors for: adding equations without lining up like terms, and substituting into the same equation the expression came from.
- At least 15 new test cases and 4 practice problems with planted-mistake samples.

**Done when:** all old and new tests pass.

---

## 3. Quadratic formula and completing the square

**What to build**
- Accept steps with square roots and ± (for example `x = (-3 ± sqrt(29))/2`) and show irrational answers in exact form in the teacher view.
- Finished-work check: accept a simplified radical as finished.
- Detectors for: forgetting the ± , using −b² instead of b², and dividing only part of the numerator by 2a.
- 12 new test cases, 3 practice problems.

---

## 4. Word-problem decoder

**What to build**
- A new "Word problems" topic. Each problem has a short story and a target equation or inequality.
- The student first writes the equation; the engine checks it against the target (same solution set), then the usual step checking continues.
- Built-in hints: "What is the starting amount?", "What changes each time?", "Is the change added or multiplied?"
- 8 Regents-style word problems written from scratch.

---

## 5. Spanish

**What to build**
- Move every student-facing string in `src/app.js` and `src/problems.js` into one table, add Spanish, and add a language switch.
- Ask the AI coach to answer in the selected language; the answer-leak guard stays the same.

**Done when:** a browser test switches to Spanish and checks a full flow.

---

## 6. Real-work test set

**What to build**
- `test/real/` with a format for anonymized student work collected with a teacher: the problem, the lines as the student wrote them, and the teacher's mark of the first wrong line and mistake type.
- A runner that reports agreement between the engine and the teacher, and lists every disagreement.

**Done when:** the report is generated in CI and linked from `test/REPORT.md`.

---

## 7. Teacher dashboard (needs a privacy review first)

**What to build**
- Requires issue 1. Class codes instead of student names; counts of mistake types per class; the problems students finish and the ones they abandon.
- Data-privacy agreement template, data retention limits, and a delete-all button before any real student uses it.
