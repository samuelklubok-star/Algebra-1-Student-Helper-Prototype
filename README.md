# Algebra Step Checker

A prototype for students who struggle with Algebra 1. A student writes their work one step per line, by typing or from a photo of their paper. A math engine finds the **first step that went wrong**, and an AI coach asks a guiding question so the student fixes it themselves. It never gives away the answer.

Built for a research grant on using AI to help kids learn, starting with the NY Algebra I Regents.

| Phone | Hint ladder |
| --- | --- |
| <img src="docs/screenshot-phone.png" width="260" alt="Phone view: sample work with line 1 flagged and a coach question"> | <img src="docs/screenshot-hint-ladder.png" width="420" alt="Desktop view: three hints, ending with a verified worked example"> |

## What a student does

1. Pick a practice problem (equations, inequalities, simplify and factor, quadratics, systems, word problems) or type their own. For a word problem, the first line is their own equation for the story.
2. Type each step on its own line, or upload a photo and confirm how it was read.
3. Press **Check my work**. Correct lines get a check mark, the first wrong line is highlighted, and later lines wait.
4. Read the coach's question. If still stuck: a more specific nudge, then a worked example of a *different* problem, then a guided step (the move to make, never the line). Last of all, on a built-in practice problem only, **Show the full solution** lists the problem's own solution, checked by the math engine; a problem finished after it counts as solved with help.
5. Fix the line and check again. When every step checks out, explain one step in their own words.

**Explore with pictures (like terms).** On a "Simplify" or "Combine like terms" problem such as 3x + 5 − x + 2, a student who is stuck can press **Explore with pictures** in step 2. A picture helper opens under their own lines and starts with one small action: "Tap a term with an x." The student sorts the terms into groups, guesses how many tiles will be left, then takes away zero pairs one at a time. Each zero pair writes a new line on the sheet, marked "Written with the pictures", and the math engine checks it like a typed line. The pictures never show a total before the student's line with that total is on the sheet. Along the way there are algebra tiles, a number line, term groups and labeled shapes ("Show another way"), "Help me start", "Take a break", a quick check of a basic skill after repeated trouble, and a last "why do these go together?" question. Everything works by keyboard and in Spanish. The teacher view shows how it went; nothing is saved or sent.

**Like-terms pilot (V5).** Ten original problems for combining like terms, from simple combining and negatives to a minus before parentheses, −2(x − 4) and polynomial subtraction, including "Subtract (x² − 3x + 4) from (5x² + x − 2)". Each has sample work with a planted mistake and two or three likely mistakes, each mapped to the picture card it gets; the math engine now reads "Subtract A from B" (Spanish "Resta A de B") and names writing A − B as "Wrote a subtraction in reverse order", with its own hint and no picture. They are under "Simplify & factor" and are the first problems of each level of Like terms practice. `docs/like-terms-pilot.md` is the review sheet.

**Like terms practice (the help fades).** A tab of its own with four levels: x terms and numbers, x² terms too, a minus sign before parentheses, and subtracting polynomials ("Simplify (A) − (B)"). Each level fades the help in three stages: **Watch** (the pictures work a problem one line at a time; each **Next step** adds one line, its picture and a caption), **Finish** (a new problem with line 1 done for the student, marked "Done for you", and the pictures there) and **On your own** (no pictures; on a line that needs another look the hint waits behind **I'd like a hint**). The student moves up or back only when they press **Next problem**: up after a problem finished with no hint, back after hints or three checks that flagged a line, and after two moves back at a level one quick check. The problems are made fresh each visit from templates and every line is checked by the math engine; a Watch problem never shows a later answer. After a problem done on their own, a student gets one quick multiple-choice question about why two terms go together. The teacher view adds "Did it click? (this visit)": each problem finished with or without help, by skill id, the why question, and "Later-day check: not yet" (that part needs the app to remember students between visits, which is the owner's decision). Every threshold is in `src/pictures-config.js`; nothing is saved or sent. The explore panel can now open parentheses with a minus or nothing in front (**Open the frame**).

**Pictures for mistakes (like terms).** When **Check my work** flags a like-terms slip on a "Simplify" problem, the coach box opens with a picture instead of a text hint: the line the student got right (or the problem itself when line 1 is the slip) as algebra tiles with the taken-away group in a frame and every tile inside it outlined, as term groups, as x and x² shapes, or as a number line of the jumps with the landing spot hidden, plus one or two short sentences. The text hints wait behind **I'd like a hint**; after that the five-rung ladder works as before, and the AI coach is told what the picture already said. A picture never shows the corrected line, a kind's total or the answer: the student's own group is only ever drawn as written, **Show me the flip** shows the move on a different group with other numbers that the math engine has checked, and only after the fixed line is checked does the student's own group open as a "Yes". The card stays while the line is edited. Expressions only; everything works by keyboard and in Spanish; the teacher view shows which pictures came up; nothing is saved or sent.

**The skill tree (new, T1).** A second tab next to **Practice**: **Skill tree**. It draws all 141 skills of the skill map as one big tree, like a strategy game's tech tree: the grade 6–8 foundations are the roots at the bottom, and each Regents unit is a branch above them ("Equations and inequalities", "Quadratics", ...). A line joins each skill to each skill it needs first. The tree is drawn at full size and scrolls inside its own box, on phones too, starting at the roots. Tapping a skill shows what it needs first and what it opens up, with a button to go to each. The arrow keys move from skill to skill. A **map review for teachers** switch (English only) adds each skill's id, practice-problem count, standards, what the checker can do, common mistakes and review notes, for reviewing the skill map. Switching tabs never loses the work in progress. **Progress on the tree (T2).** Each skill shows its state with an icon and words: **Open**, **Working on it**, **Done**, **Ready for a refresh**, **Locked** or **Coming soon**. A skill opens when the skills it needs are done. It is done after three different problems solved with no hints and one step explained in the student's own words, and, since Algebra 1 plan Part 2, at least one of those solves varied (from the mixed set of "Which move comes first?", or starting with a different first move than the problem before) and at least one spaced (after two or more problems of other skills); the node reads "2 of 3 on your own · 1 mixed · 1 later in this visit" (the rule is in `src/tree-config.js`), and it stays done. A skill tried 8 times with no solve alone, or with 2 full solutions shown, is never locked but the path, the quest and "next on your path" stop serving it, its node suggests the prerequisite and one sibling to mix in (both marked on the tree), the coach box offers a warm-up first, and the teacher card flags it. Tapping an open skill shows its progress and **Practice this skill**, which opens its next problem on the Practice tab; work there updates the tree, with a line under "You solved it". 92 skills have enough practice to be finished now; the other 49 are **Coming soon** and never block the skills after them. A **Tutor view** switch (English only) shows the gaps and the help each skill needed, and lets the tutor unlock a skill for the session. **The check-up (T3).** A new student starts with a short check-up at the top of the Skill tree tab: about 10 minutes, at most 15 questions. Each question is a practice problem; the student works it on paper and types only the final answer, which the math engine checks. It never says right or wrong. A right answer marks that skill and the skills one level under it as known, and one easy question in that branch decides the deeper ones (Part 2: on the same 600 simulated students no skill is ever credited by mistake, and students with gaps under skills they know get about a third fewer skills credited that they do not know); "Not sure yet" (or another answer) rules out the skills over it, so each question decides many skills. At the end the known skills are marked done on the tree. It can be taken again (it only adds done skills), for example when a save code is lost. **The save code (T4).** Nothing is saved anywhere, so the Skill tree tab shows a short **save code** the student writes down or photographs, like `0H58-04W8-0S00-1D2S-98TN`. Typing it in next time brings the tree back. It holds only which skills are done, how fresh each one is, the day it was made, XP, the streak, freeze days and abilities: no name and no work (`docs/privacy/privacy-review.md`). A typo is caught, and a lost code can be rebuilt with the check-up. **The game layer (T5).** Under the tree (the check-up and the tree come first on the tab; the rocket bar, the quest, the missions, the save code and the toolbox follow, in that order by keyboard too): XP, a day streak with freeze days, **Regents ready** (the share of the Algebra 1 Regents the done skills cover, weighted by how much each topic counts on the exam: NYSED's Educator Guide, Next Generation, October 2023), a rocket that gains a part as skills get done, and **Next on your path**. A **daily quest** (about 10 minutes: two problems of the next skill and one refresh), **missions** (an original Regents-style boss problem at the end of each branch; solving it with no hints is a launch), and a **toolbox** of 8 abilities, each earned with one skill (like *Zero pairs* or *Check with a number*). XP comes from attempts, fixing your own mistakes, solved problems, finished skills, the quest and launches. A problem solved on your own earns the full amount (10 XP) and one solved with help a smaller one (4 XP), never zero; the line under "You solved it" says which ("Solved on your own: +10 XP."), the bar under the tree says the two amounts, and nothing is ever taken away (Algebra 1 plan, Part 2, item 5). The rocket's small upgrades count a solve with help at half a problem (`helpedWeight` in `src/tree-config.js`); the save code carries one count of problems solved, so after a code is loaded its solves count fully and only this visit's helped solves are weighted. A skill that opens gets a short animation (none with reduced motion, no sound). Solo only; everything is in `src/tree-config.js`. **In Spanish (T6)** the whole tab is in Spanish: every skill's name and description (`data/skills-es.json`), the branches, nicknames, abilities, the check-up, the save code and the game words. Only the tutor view and the map review for teachers stay English, like the teacher view. Nothing is saved: progress lasts for the visit.

**Algebra 1 plan, Part 2 (the tree as the spine).** A **teacher hand-off card** behind **Show your teacher** in the session summary (and always in the Tutor view): one English row per tree node touched this visit (solved alone and with help, the mistakes that came up and how many were fixed alone, the deepest hint rung, full solutions, flags such as the same mistake three times, rapid hint clicks, a foundation-skill slip on a later node or a stuck skill, and one suggested teacher move from a table in `src/tree-config.js`), plus "Recheck on paper another day" for the skills finished today; no names, no work, no dates, nothing stored or sent. **Which move comes first?**, its own topic on the Practice tab (and a box on three node panels): ten equations sorted by their first move with three labelled choices, any legal first move accepted and the recommended one marked, a two-option reason, then 2 to 4 mixed equations where the student picks the move before line 1 (never help); it opens after one solve each of "Combine like terms first" and "Variables on both sides". The **same pan vs both pans balance**: two still frames, before and after one move, for a term taken away inside one side (the student's own line tips the scale; the like terms slid together keep it level, with no total written), under the two node panels and at "What's next?" level 3; positive quantities only; shown by itself twice a visit, then behind a button. **Rewards**: a solve on your own earns 10 XP and one with help 4, never zero and nothing ever taken away, the line under "You solved it" says which, and the rocket counts a helped solve at half a problem.

The page works in English and Spanish. The **Español / English** button at the top switches languages. The page opens in the browser's language, or in the one named by `?lang=es` or `?lang=en`. The choice is not saved. The AI coach answers in the chosen language, and problems can be typed in Spanish ("Resuelve 3x − 7 = 11", "Combina los términos semejantes: 3x + 5 − x + 2"). The teacher view stays in English.

On the coach server, a student can also join their teacher's class with a link or a code. The teacher then sees class totals: problems finished, problems left unfinished, and the mistakes that came up most. No names and no student work are kept (see "Teacher dashboard" below).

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

- **The math engine is the authority.** Equations and inequalities are compared by their solution sets; expressions by their value at many x; in a system of two equations, each line must follow from the two equations (a combination of them). It recognizes common slips by re-applying known buggy rules to the previous line: distributing to only one term, sign errors with negatives, moving a term without changing its sign, dividing only one term, the wrong inverse operation, not flipping an inequality, squaring a sum term by term, factoring signs, losing a solution, forgetting the ±, quadratic-formula slips (−b² for b², b for −b, a sign slip in b² − 4ac, dividing only part of the top by 2a), adding to one side only when completing the square, and more. Radical answers must be in simplest radical form. In a word problem, the student's first line is checked against a hidden equation for the story (any equation with the same solutions counts), with its own slips: starting amount and rate swapped, adding instead of multiplying, the rate instead of the growth factor, the wrong operation, and "at least" / "at most".
- **The pictures follow the engine.** In explore mode every line the pictures write comes from `StepCheck.rewrite()`, is checked with `check()` before it goes on the sheet, and is then checked again like any typed line. Every picture is drawn from the engine's own reading of the line (`StepCheck.terms()`), so it can't show something different from what was written. A picture card for a flagged mistake draws only the line the student got right, as written; its flip demo is a different group with other numbers that `check()` and `leakCheck()` vouch for, like an AI worked example; and Node and browser tests scan every word, label and aria label of every card, in English and Spanish, against the corrected line, the totals and the answer.
- **The AI only works with words and pictures.** It reads photos and writes hints. Prompts mark the real answer as secret, every hint passes `leakCheck()`, and every example passes `verifyExample()`.
- **Built-in hints** cover every mistake type, so the page still works with no AI.

## Files

| Path | What it is |
| --- | --- |
| `src/engine.js` | Math engine (Node + browser). Parsing, solution sets, first wrong step, finished-or-not, mistake detectors, answer-leak guard, example verifier. `StepCheck.terms()` lists a line's terms as written, for the pictures, and `StepCheck.rewrite()` writes the next line after a picture action, such as one zero pair (neither is used by the checking). |
| `src/problems.js` | 64 practice problems (8 of them word problems, 3 like-terms problems for the pictures, and the 10-problem like-terms pilot of V5 with each one's likely mistakes) with planted-mistake samples, solutions and the skills each one practices; 46-entry mistake catalog with built-in hints (the per-type counts are in `test/REPORT.md`; the October 2026 review added `inverse-inside-side`, `slope-flipped`, `rate-ignores-x-step` and `variable-canceled-to-zero`) (V3 added `like-terms-exponent`, "Changed the exponent when adding like terms"; V5 added `setup-reversed-order`, "Wrote a subtraction in reverse order"). |
| `src/strings.js` | Every student-facing word in English and Spanish: page text, engine messages, mistake hints, word-problem stories. |
| `src/app.js` | Page logic and the `AI` adapter (all model calls go through it): Claude's in-page `sample` capability in an Artifact, or the coach server. Also the "Explore with pictures" panel (V2), which shows what `src/explore.js` decides and checks every line the pictures write before it goes on the sheet, and the picture cards for like-terms mistakes (V3): on Check, `src/explore.js`'s `forMistake` card opens in the coach box before any text hint, with "I'd like a hint" for the usual ladder and "Show me the flip" for a demo on other numbers. |
| `server/index.js` | AI coach server: serves the page and `POST /api/coach`, holding the Anthropic API key (see "AI coach server" below). Also serves the teacher page at `/teacher` and the class routes under `/api/class`. |
| `server/classes.js` | Class totals for the teacher dashboard: counts per class code per day, deleted after 30 days, in one JSON file (see "Teacher dashboard" below). |
| `src/teacher.html`, `src/teacher.js`, `src/teacher.css` | The teacher page: make a class code, see the totals, delete all class data. |
| `src/style.css`, `src/shell.html` | Styles (light and dark) and markup. |
| `src/pictures.js`, `src/pictures-config.js`, `src/pictures.css` | Visual models for like terms (algebra tiles, term groups, number line, labeled shapes), all drawn from the engine's reading of a line (`StepCheck.terms()`). The config file holds every limit, its `explore` section holds every threshold and switching rule of explore mode (wait times, misses, quick-check limits, which picture comes next; from V4, fading too), and its `mistakes` section every rule of the picture cards for mistakes (when a card shows, which picture for which slip and its fallback, the flip demo's search, the limit per problem), so they can be changed after classroom tries. On the student page in the "Explore with pictures" panel and in the coach box. |
| `src/explore.js` | Explore mode ("Explore with pictures"): when it is offered, and the whole flow as a step-by-step state machine with no page code, clock, storage or network, so Node tests can play it like a student. Also `forMistake()`, which picks the picture card for a flagged like-terms slip (which picture, which written terms to outline, the caption, the engine-checked flip demo) as plain data, and `confirmFits()`. |
| `src/fading.js` | "Like terms practice" (V4): makes each level's problems from the config's templates and plans the worked lines (each checked by the engine), and decides the path (Watch, Finish, On your own; moves on Next problem) as a step-by-step state machine with no page code, clock, storage or network. |
| `src/tree.js`, `src/tree-config.js` | The skill tree tab (T1): lays out every skill from `data/skills.json` (roots at the bottom, a branch per unit, every line going up), moves between skills by arrow key, and draws the boxes and lines; `src/tree-config.js` holds its sizes and branch order. No page state, storage, clock or network. |
| `src/progress.js` | Progress on the skill tree for one visit (T2): which skills can be finished now, the done rule, locks, "working on it", the refresh glow, the tutor's unlock; ids, counts and dates only, never problem text or work. |
| `src/diagnostic.js` | The check-up (T3): picks each question so one answer decides many skills, at most 17 questions; ids and true / false only. |
| `src/unlock.js` | The unlock check for a locked skill (part 2): a few typed questions on the skill and what it needs, checked by the engine; a pass opens the skill for the visit, otherwise it names the gap to practice. Ids and true / false only. |
| `src/savecode.js` | The save code (T4): turns the done skills, the game numbers and the rocket's two counts into a short code with a typo check, and back. |
| `src/game.js` | The game layer (T5): Regents weights, the path, XP (a solve on your own 10, with help 4, never zero, never taken away), streaks and freeze days, abilities, the rocket (part 2: it grows with every problem, skill, streak, quest and launch; a solve with help counts half a problem toward an upgrade this visit, and the solves a save code carries count fully), boss problems, the quest. |
| `src/clicked.js` | The "did it click" record of one visit for the teacher view (V4): kinds of problem, help, the why question, quick checks and skill ids; never problem text or work. |
| `src/pictures-dev.html`, `src/pictures-dev.js` | The hidden dev page `dist/pictures-dev.html` for reviewing the pictures: type an expression or pick a test expression and see every picture with its text description (`?lang=es` for Spanish labels). No page links to it and the server doesn't serve it. |
| `build.js` | Builds `dist/algebra-step-checker.html` (Claude Artifact), `dist/standalone.html` (any web host), `dist/teacher.html` (the teacher page) and `dist/pictures-dev.html` (the hidden dev page for the pictures). |
| `test/` | Engine tests (`run.js`, `cases.js`, `terms-check.js`, `REPORT.md`), coach server and class totals tests with the Anthropic API mocked (`server.js`), pictures tests (`pictures.js`), explore mode tests with scripted students (`explore.js`), the practice path and the "did it click" record (`fading.js`, `clicked.js`) and Playwright browser tests (`e2e.js`). |
| `test/real/` | Real-work test set: anonymized student work with a teacher's marking, and a runner that reports how often the engine agrees (`REPORT.md`). |
| `.github/` | Copilot instructions, Copilot setup steps, CI. |
| `data/skills.json` | Skill map: 141 small skills (21 grade 6-8 foundations, 118 Algebra I, 2 enrichment) tagged with NY Next Generation standards, prerequisites, common and planned mistakes, and how well the engine can check each one. `data/skill-engine-notes.json` holds per-skill engine findings. See "Skill map" below. |
| `scripts/` | `check-skills.js` validates the skill map, the problems' skill tags and that the review docs are up to date (part of `npm test`); `skill-map-review.js` writes `docs/skill-map-review.md` (teacher review table) and `docs/skill-map-engine-notes.md`. |
| `docs/like-terms-pilot.md` | The V5 like-terms pilot for the owner's review: each problem, its answer and solution, the planted mistake, and each likely mistake with what the engine calls it, its first hint and its picture card. Written by `node scripts/pilot-review.js`; `npm test` fails while it is out of date. |
| `docs/privacy/` | Privacy review of the teacher dashboard and a data-privacy agreement template for schools. |
| `docs/starter-issues.md` | Ready-to-paste GitHub issues for the next features. |
| `docs/handoff.md` | Plain-language project handoff: what is built, what is in progress, the owner's decisions and what comes next. |

## Run it

```bash
npm install
npm run build        # writes dist/
npm test             # math engine: the step cases (603 today, see test/REPORT.md), leak guard, example verifier, problem bank,
                     #   plus the real-work comparison (test/real/REPORT.md)
                     #   and the skill map check (data/skills.json)
                     #   and the pictures and explore mode tests
                     #   and the coach server tests (Anthropic API mocked, no key needed)
npm run serve        # the page plus the AI coach on http://127.0.0.1:3000 (see "AI coach server")
npm run check        # build + engine tests + browser tests (needs: npx playwright install chromium)
```

Open `dist/standalone.html` in a browser to try it without the AI coach (it needs internet for math.js and fonts). Open `dist/pictures-dev.html` the same way to review the pictures for like terms (add `?lang=es` for Spanish labels).

## Test results (engine 0.13.0)

The live numbers are in [`test/REPORT.md`](test/REPORT.md), which `npm test` rewrites on every run; the list below is a snapshot from October 30, 2026.

- First wrong step found in the right place: 611/611 cases
- Finished vs. unfinished work: 611/611
- Mistake type detected where specified: 254/254
- Answer-leak guard: 122/122 (including Spanish phrasings, "no solution" and "no real roots" answers, "every number except 2" answers, "prime" and "can't be factored" answers in English and Spanish, decimal answers to exponential equations, ± answers and answers written with superscripts); the facts the engine adds for the pictures (`group`, `merged`, `picture`) hold ids and written terms only, never the corrected line or the answer, on every case and practice sample
- Problem bank: 892/892 practice problems valid (64 hand-written, 828 generated), each planted mistake one of its skills' mistakes; the engine names the planted mistake in 813 of them
- Skill map: 141 skills valid, all 892 problems tagged; checker self-test 31/31
- Typed problem skills (Step 10): all 56 practice problems with text get one of their own skills back, 62 hand cases, Spanish wording gives the same skills, `check()` unchanged: 735 checks (`test/typed-skills.js`)
- Like-terms pilot (V5): 10 problems, 28 likely mistakes, each named and given its picture card as listed (`test/pilot.js`)
- Written terms for the pictures (`StepCheck.terms()`): 150/150 hand cases, 2000/2000 generated expressions, 300/300 shapes that must be refused, 362/362 practice and real-work lines (274 read, 88 refused with a known reason, none disagreeing with the engine)
- Lines the pictures write (`StepCheck.rewrite()`): 59/59 hand cases (every reason it can refuse), and a fuzz of 5,836 picture actions: 1,456 lines written and 163 full explore flows, every line checked ok by the engine, the same expression as before, and exactly 2 tiles gone per zero pair
- Pictures (`test/pictures.js`): 81 named expressions, every practice and real-work line and 300 generated expressions, in both states at phone and wider widths, with the end shown and hidden: 1,014,336 checks (counts, signs, slots, words in both languages, labels that never touch, chips the engine reads back as the number drawn, 29,300 tap targets of at least 24 px that never overlap, the sorting tray, 364 zero pairs, 1,214 shapes pictures, the group-in-focus option and marks by group id)
- Explore mode and the picture cards for mistakes (`test/explore.js`): 41 eligibility rows, 40 guesses classified, 55 scripted students and 122 random students on the practice problems and typed ones (every written line ok in the engine, one new line per zero pair, no total named before its line is on the sheet, hints at 30 and 60 seconds and none during a break, quick-check limits, config changes, the teacher summary); 411 picture cards through the picture leak tests in English and Spanish (the student's scene drawn as written with no group open, the number line with no landing spot, every word, label, DOM text and aria label checked against the corrected line, each kind's total and the answer), 46 flip demos vouched for by the engine, 300 generated slips: 114,873 checks
- Spanish strings: all 1,942 translated, with matching placeholders; each of the 151 picture strings (`lab-`, `pm-`) has at most 2 sentences and no banned words; example verifier: 11/11
- Coach server and class totals: 80/80, with the Anthropic API mocked
- Skill tree (T1): 141 skills, 252 lines, 3,200 checks (every skill and line once, lines going up, no boxes touching, keyboard reach from every skill, the drawing, branch names in both languages) (`test/tree.js`)
- Skill tree progress (T2): 92 skills can be finished now, 49 coming soon; the done rule, locks, the tutor's unlock and the unlock check, a student who finishes all 92 in order, a 4,000-event fuzz, the teacher hand-off card at every flag's threshold, the varied and spaced conditions of the done rule, the wheel-spinning guard: 4,299 checks (`test/progress.js`)
- The check-up (T3): 79 skills to ask about; 600 simulated students: no skill ever marked known that the student doesn't know, every skill decided with no cap, about 83% decided right within the 17-question cap under the one-level credit rule (85.5% under the older whole-closure rule; a skill left undecided stays open), the credit rule's probes (`test/diagnostic.js`)
- The unlock check (part 2): 88 locked skills planned, the question order, pass, fail with the gap named, stop, retakes with new questions, 400 simulated students: 6,267 checks (`test/unlock.js`)
- The save code (T4): 500 round trips; every one of 2,852 typos and 76 swaps caught; 20 characters for a new student, about 40 after the check-up, at most 73; the rocket's two counts round-trip and an older code still loads (`test/savecode.js`)
- The game layer (T5): Regents weights adding up to 100 from NYSED's ranges, streaks and freeze days, abilities, the rocket's parts, upgrades, trail, decorations and journey stops with a next upgrade always in view, 5 original boss problems the engine finishes, the XP kinds (10 alone, 4 with help, never zero, never taken away) and the rocket's half weight for helped solves: 833 checks (`test/game.js`)
- "Which move comes first?" (Algebra 1 plan, Part 2): the ten sort equations verified by the engine (one solution each, every example first line ok), the bins, the state machine (any legal pick accepted, the recommended one marked, never a line of work shown), the unlock rule, mixed sets from a seed, `moveTaken` on the first lines: 686 checks (`test/which.js`)
- Generated content (part 2): 828 practice problems and 736 check-up items over 92 skills regenerate byte for byte from one seed, 282 worked examples (183 generated) all finished by the engine (`test/content.js`, `test/examples.js`)
- Spanish: every skill's name and description, with the same math as the English (`test/strings-selftest.js`)
- Browser tests: 873/873, including the teacher hand-off card (open by keyboard, one row per node, no student input in its text, the tutor view's copy and node marker), "Which move comes first?" (locked then unlocked, the sort by keyboard only, mixed practice with the move picked before line 1 and the solve counting as on your own, 320 px, forced colors), the check-up's probe question, the same-pan balance in the coach box and under a node (frames, no total, the fade to a button, reduced motion, forced colors), the XP words for a solve alone and with help, the done rule's progress line and notes, a stuck skill's smaller-step message, tree marks and warm-up offer with no lockout, Dulce's line named as combining terms on one side with the multi-step example at hint 3, the "On your tree" strip and "Came up this visit" on a node, the level-3 example of the problem's own skill, the five-level hint ladder by keyboard (the solve after it counts as with help), the warm-up's retry, answer and "Show me how" paths, the tree tab's order and no text under 12 px, the second Watch picture, the unlock check on a locked skill (pass, the gap named, a retake, Spanish on a phone), the rocket (its words, the journey map, the next upgrade, a launch), every skill shown in Spanish, the game layer (XP, the streak, a launch, the toolbox, the unlock animation), the save code (copy, a typo caught, loading it in a new visit), the check-up (by keyboard, an answer it can't read, every answer right, "Not sure yet", "Stop for now", Spanish, phone), progress on the skill tree (practice to tree and back, the done rule, working on it, the tutor view and unlock), the skill tree tab (every skill and line once, keyboard only, the details panel, the map review, work and scroll position kept across tabs, no page scroll sideways at 320, 390 and 1280 px, Spanish, dark, forced colors, `dist/standalone.html`), the teacher view's skills for a typed problem (Step 10), a full flow in Spanish, a teacher making a class while students practice, the pictures dev page (every named expression typed in, contrast in light and dark, forced colors, label geometry with the real fonts), "Explore with pictures" (full flows by mouse and by keyboard only, a checked line per zero pair, guess feedback, hints and breaks with a fake clock, quick checks, the why question with the AI mock and offline, Spanish, teacher-view rows, nothing stored or sent, tap targets at phone width, contrast, forced colors, reduced motion) and the picture cards for mistakes (the card before any hint for each picture kind, "I'd like a hint" and the ladder by keyboard with focus moving to each new hint, the flip demo, the "Yes" after a real fix only, the read-only card while the line is edited, a leak scan of the box text and every aria label, nothing read twice, the AI mock told what the picture said, Spanish, phone width and rotation, dark, forced colors, reduced motion, class bodies with five fields only). They run with no AI coach, a mock Claude page, and the coach server (API mocked), at phone and desktop widths

These cases were written alongside the engine, so they show it does what it was designed to do. They don't yet show how it handles real student work. `test/real/` is ready for that: add anonymized student work with a teacher's marking (format and privacy rules in [`test/real/README.md`](test/real/README.md)), and `npm test` reports how often the engine agrees and lists every disagreement in [`test/real/REPORT.md`](test/real/REPORT.md). It holds 5 made-up examples for now.

## Publish and share

- **As a Claude Artifact** (current prototype): publish `dist/algebra-step-checker.html` with the `sample` capability. Viewers sign in with their own Claude account, approve the page once, and their usage pays for the AI coach. Good for demos and teacher feedback; not for real students.
- **As a website without AI**: host `dist/standalone.html` (for example on GitHub Pages). It runs with built-in hints only.
- **With the AI coach server**: run `server/index.js` with your own Anthropic API key. It serves the page and the coach, so students don't need Claude accounts. See below.

## AI coach server

`server/index.js` serves `dist/standalone.html` and the AI coach at `POST /api/coach` (hints, worked examples, reading photos, and feedback on explanations). The page notices it is being served by this server and uses it; opened as a file or as an Artifact, it works as before. The math engine still decides right and wrong, and the page still runs every AI hint through `leakCheck()` and every AI example through `verifyExample()`.

### Run it on your computer

```bash
npm install
npm run build
npm run serve          # http://127.0.0.1:3000
```

With no API key the page works with built-in hints only, and the AI coach pill says "off".

**The API key in `.env`:** put `ANTHROPIC_API_KEY=...` in a `.env` file at the repo root (it is in `.gitignore`, so it is never committed). `npm run serve` reads it with `dotenv` into the server's own settings, without changing your shell's environment; a key set in the shell wins. The key is never printed or logged.

**Headless Claude Code tasks on your API credits:** `scripts/headless.sh "your prompt" [more claude -p options]` reads `ANTHROPIC_API_KEY` from `.env` and runs `claude -p` with it for that one run only (it is not exported to your shell).

### Add your own API key later

1. Create an API key in the Anthropic Console (console.anthropic.com → API Keys). Usage is billed to that account.
2. Give it to the server as an environment variable. Never put the key in the code or commit it.
   - Mac or Linux: `ANTHROPIC_API_KEY=sk-ant-... npm run serve`
   - Windows PowerShell: `$env:ANTHROPIC_API_KEY="sk-ant-..."; npm run serve`
   - Or put `ANTHROPIC_API_KEY=sk-ant-...` in a file named `.env` (already in `.gitignore`) and run `node --env-file=.env server/index.js` (Node 20.6 or newer).
3. Open http://127.0.0.1:3000. The pill should say "AI coach: on", and the teacher view says "on (coach server)".

To check that it really is using your key, ask for a hint and look at the server's log line for that request (`"task":"hint","status":200`).

### Settings (environment variables)

| Variable | Default | What it does |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | (none) | Your API key. Without it, the coach is off. |
| `COACH_MODEL_QUICK` | `claude-haiku-4-5` | Model for hints and explanation feedback. |
| `COACH_MODEL_DEFAULT` | `claude-sonnet-5-5` | Model for worked examples and reading photos (Sonnet 5.5: much cheaper per request than Opus; set `claude-opus-5-5` here for the strongest model). Requests to it use Anthropic's server-side refusal fallback (`fallbacks: "default"`), so a request a safety check declines is retried on another model instead of failing. |
| `COACH_TIMEOUT_MS` | `10000` | Time limit for hints and explanations (10 seconds). |
| `COACH_SLOW_TIMEOUT_MS` | `30000` | Time limit for worked examples and photos (30 seconds). |
| `COACH_RATE_LIMIT`, `COACH_RATE_WINDOW_MS` | `30`, `300000` | Each address may make 30 coach requests per 5 minutes. |
| `PORT`, `HOST` | `3000`, `127.0.0.1` | Where the server listens. `127.0.0.1` means only this computer; use `0.0.0.0` to reach it from other devices on your network. |
| `COACH_TRUST_PROXY` | (off) | Set to `1` only behind a proxy you run, so the rate limit uses the real client address from `X-Forwarded-For`. |
| `CLASSES` | (on) | Set to `off` to turn off class codes and the teacher dashboard. |
| `CLASS_DATA_FILE` | `server/.data/classes.json` | Where class totals are kept (already in `.gitignore`). |
| `CLASS_MAX` | `500` | Most classes the server holds at once. |
| `CLASS_CREATE_LIMIT` | `5` | New class codes per address per hour. |
| `CLASS_EVENT_LIMIT` | `300` | Class messages (a student finishing or leaving a problem, a code check, a dashboard load) per address per 5 minutes. |

### What it logs and keeps

Nothing a student types or uploads is stored or logged. Each request logs one line with its path (class codes replaced by `:code`), task, model, status and duration. Client addresses are kept in memory only for the rate limits and dropped when their window ends. Photos and prompts go to Anthropic's API to produce the answer, as they do in the Artifact version. The only thing the server keeps is class totals (next section). Before real students use a hosted copy, the school needs a data-privacy agreement under NY Education Law 2-d (see Privacy below).

## Teacher dashboard (class totals)

Teachers can see how their class is doing without collecting names or student work. It works on the coach server, with or without an API key.

1. Open `http://127.0.0.1:3000/teacher` (or the "For teachers" link at the bottom of the student page) and press **Make a class code**.
2. Give students the link (`/?class=K7M2QX`), or the code to type after pressing **Join a class**. The student page shows a bar: "Your teacher sees totals for the whole class, not your name or your work." Students can leave the class at any time.
3. Save the private dashboard link. It opens the totals for the last 7 or 30 days: problems finished, problems started but not finished, and the mistake types that came up most. Anyone with that link can see the totals, and a lost link can't be recovered.
4. **Delete all class data** deletes the class code and every total at once.

How it counts:
- A problem counts as finished when every step checks out.
- It counts as not finished when the student checked at least once and then moved on or left the page. It moves to finished if the student comes back and finishes.
- Each mistake type counts once per problem.
- The untouched sample work and its planted mistakes are not counted.

What the server keeps is only counts per class code per day. Days older than 30 are deleted automatically, and a class with no practice for 30 days is deleted with its code. The full privacy review, with the risks and a checklist for real use, is in [`docs/privacy/privacy-review.md`](docs/privacy/privacy-review.md). A data-privacy agreement template for schools is in [`docs/privacy/data-privacy-agreement-template.md`](docs/privacy/data-privacy-agreement-template.md).

## Skill map

`data/skills.json` breaks NY Algebra I into 141 small skills, each one something a student can learn in 10-15 minutes: 21 grade 6-8 foundations, 118 Algebra I skills and 2 enrichment skills outside NY Algebra I (kept because practice problems use them). The Algebra I units are at the brief's cap of 120 skills. Each skill has its standards, prerequisites, common mistakes (ids from the catalog in `src/problems.js`), planned mistakes not yet in the catalog, and how well the checker handles it today: 33 checkable, 62 partial, 46 not yet (`docs/skill-map-engine-notes.md` has each one).

- **Every practice problem is tagged** with the skill it practices first, then any other skill its solution uses that isn't already a prerequisite. Every skill the checker handles step by step has at least one practice problem. The teacher view shows the current problem's skills.
- **Typed problems get skills too** (Step 10): `StepCheckData.skillsFor()` reads a typed problem's shape (a linear equation with parentheses, a trinomial to factor, a quadratic that factors or not, and so on) and gives skill ids the same way, main skill first. The teacher view shows them as "Skills (from the problem's shape)", or "Skills: not sure for this problem" when the shape is one it doesn't know (like x³ = 8). A quadratic that factors over the integers lists factoring first, and the formula second when the x² number isn't 1; one that doesn't factor lists the formula only; "by completing the square" always means completing the square. Every built-in practice problem, typed in, gets back one of its own skills (`test/typed-skills.js`). The checker never uses these skills to decide right and wrong.
- **The skill tree tab draws the whole map** (T1), and its **map review for teachers** switch shows each skill's id, problem count, standards, checker support and mistakes, so the map can be reviewed on the page too.
- **Teacher review:** [`docs/skill-map-review.md`](docs/skill-map-review.md) lists every skill with its mistakes and a blank "OK / change" column. 22 questions for a teacher each have a **Default** the map follows until a teacher changes it.
- **Engine notes:** [`docs/skill-map-engine-notes.md`](docs/skill-map-engine-notes.md) says what the checker does with each skill, found by running it.
- **Checks:** `npm test` fails if a skill or tag is malformed, a prerequisite loops or repeats, a planted mistake the engine names isn't one of its problem's skills' mistakes, or the review docs are out of date (run `node scripts/skill-map-review.js` after editing the map, the engine notes or `src/problems.js`).
- **Next:** mastery estimates by skill come with the AI tutor step. That and other follow-ups are starter issues 8 and 10-13 in [`docs/starter-issues.md`](docs/starter-issues.md).

## Build with GitHub Copilot in the cloud

1. Push this repo to GitHub (the Copilot files must be on the default branch).
2. `.github/copilot-instructions.md` tells Copilot the project's rules; `.github/workflows/copilot-setup-steps.yml` prepares its cloud workspace and runs the tests.
3. Create issues from `docs/starter-issues.md` and assign them to **@copilot**. It works in GitHub Actions and opens a pull request; CI runs every test on it. Review and merge.

## Limits of this prototype

- One variable, or a system of two straight-line equations in two variables. No linear-quadratic systems, functions, graphs, or statistics yet.
- Handwriting reading can misread messy work, which is why students confirm every line.
- Explore with pictures covers like terms with one letter, whole numbers, powers up to x², 2 to 8 terms and no parentheses left, or parentheses with a minus or nothing in front, which the panel opens first (**Open the frame**). Fractions, decimals, two letters, x³ and like terms inside equations come later. Its thresholds (wait times, misses, quick-check limits) are first guesses until classroom tries.
- Like terms practice starts each level with the V5 pilot problems (`anchors` in `src/pictures-config.js`), then generated ones. A negative number times parentheses like −2(x − 4) gets the picture cards for mistakes but not the explore panel or the practice tab yet, and the later-day check is not built. "Subtract A from B" (and "Resta A de B") is read as B − (A); "the difference of A and B" wording is not read yet.
- Pictures for mistakes cover like-terms slips on "Simplify" problems with one letter and whole numbers: a minus or a number outside the parentheses that reached only part of a group, a dropped minus, a number merged into an x term, x merged with x², a power raised when adding, a sign slip inside one kind, and sizes added. Equations, x³, two letters, fractions and decimals, a term left out, x·x written as a product and a reversed subtraction get the text hints exactly as before, and so does a fourth slip in one problem (at most 3 cards per problem). An arithmetic slip can look like a sign slip by chance (about 8% of random slips); the number line of the written jumps is still a fair nudge then.
- AI hints can take a few seconds; worked examples take longer because each one is verified. On the coach server, hints stop after 10 seconds and examples and photos after 30, then the page falls back to built-in hints.
- Not ready for real students: the teacher dashboard and the privacy documents still need a school's review and a signed data-privacy agreement. Class totals are a guide: anyone with a class code can add counts.

## Privacy

The page stores no student work. Practice with made-up work only; don't upload names or personal details. The browser stores only the teacher-view toggle. Explore with pictures keeps its record (taps, guesses, quick checks, the why question) only in the open page for the in-page teacher view; nothing is stored or sent. The picture cards for mistakes add nothing: which picture showed, whether the flip or a hint was pressed and whether the line was fixed live only in the open page's teacher view. On the coach server, class totals are counts per class code (no names, no student work, nothing that tells students apart), deleted after 30 days. See [`docs/privacy/privacy-review.md`](docs/privacy/privacy-review.md). A version for real students needs a data-privacy agreement under NY Education Law 2-d (template in [`docs/privacy/`](docs/privacy/)), plus FERPA and COPPA compliance.
