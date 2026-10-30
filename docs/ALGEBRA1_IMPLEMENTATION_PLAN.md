# Algebra 1 Implementation Plan

> **Status: planning document (2026-10-29). It changes no code.** This is the brief's `docs/ALGEBRA1_IMPLEMENTATION_PLAN.md`, the companion to *Algebra 1 Research and Recommendations*, which holds the evidence behind each item. Every item is sized to become **one branch and one pull request**. "Current behavior" comes from code reading and read-only engine runs on `main` @ 43b8c19 (engine 0.13.0, math.js 15.2.0). No repo file was modified. All thresholds, timings and new ids are **proposals and adjustable**, and every number belongs in a config file, not in code. Items marked **OWNER DECISION** need the owner's answer before the PR is opened (CLAUDE.md: "If a step needs a decision from the user … stop and ask instead of guessing").

The repo's conventions (CLAUDE.md) apply to every item.

| Convention | What it means here |
|---|---|
| One step = one branch = one PR into `main` | Branch names below follow `step-…`; after opening a PR, stop and wait for merge |
| Every engine change needs a case in `test/cases.js` that fails before and passes after | Each engine item lists its failing-then-passing cases and its guard cases; all 545 existing cases keep passing |
| New mistake type | Catalog entry + `tagToMistake` in `src/problems.js` + detector in `mistakeRules()` (via `equationVariants()` or a clue function) in `src/engine.js` + the id in `commonMistakes` of its skills (drop any matching `proposedMistakes`) in `data/skills.json` + run `node scripts/skill-map-review.js` |
| Student-facing words | In `src/strings.js` in **EN and ES**; about grade 6, at most two sentences, no "wrong"/"incorrect", lines by number; enforced by `test/wording.js`. The teacher view stays English |
| Config numbers | In `src/steps-config.js`, `src/tree-config.js` or `src/pictures-config.js`; never hard-coded in `src/app.js`, `src/explore.js`, `src/fading.js`, `src/clicked.js` |
| Plain ES5 (`var`, `function`) | `src/engine.js`, `src/problems.js`, `src/pictures*.js`, `src/explore.js`, `src/fading.js`, `src/clicked.js`, `src/tree*.js`, `src/progress.js`, `src/diagnostic.js`, `src/savecode.js`, `src/game.js`, `src/steps*.js`, `src/visuals.js`, `src/examples.js`, and any new module in the same family |
| Checks | `npm run check` (build + engine tests + browser tests) before every PR; `npm test` also fails if `docs/skill-map-review.md` or `docs/like-terms-pilot.md` is stale |
| Dependencies | Ask the user before adding any. No item below needs one |
| Privacy | No student personal data, no stored work. **Update `docs/privacy/privacy-review.md` if anything new is collected, stored, sent or shown on the dashboard** |
| PR description | Plain words: what changed, test results, what to check by hand |

## Summary of items

| Rank | Item | Branch (proposal) | Owner decision? | Depends on | Size |
|---|---|---|---|---|---|
| 1 | `inverse-inside-side`: a new mistake type and detector for Dulce's error | `step-a1-inverse-inside-side` | No | — | M |
| 2 | Interleaved "Which move comes first?" practice | `step-a2-which-move-first` | Light (entry point) | 1 (for accurate feedback in mixed sets) | L |
| 3 | Teacher hand-off card with no personal data | `step-a3-handoff-card` | No (memory only); **yes** if ever sent to the server | 1 (labels) | M |
| 4 | Mastery with delayed checks and a wheel-spinning guard | `step-a4a-mastery-in-visit`, `step-a4b-later-day-check` | **4b yes**: save code v2. 4a check-up credit touches open item B1 | 3 (flags) | M + M |
| 5 | "Same pan vs both pans" balance visual, narrow and faded | `step-a5-same-pan-both-pans` | No | 1 | M |
| 6 | One-side-only lines that fall to `other` | `step-a6-one-side-only` | No | — | S |
| 7 | Slope mistakes named `arithmetic` → `slope-flipped`, `rate-ignores-x-step` | `step-a7-slope-mistakes` | No | — | M |
| 8 | Identity content: the boss mission, the teacher's equation, `variable-canceled-to-zero` | `step-a8-identities` | **Yes** (boss mission) | — | S–M |
| 9 | Stale README and CLAUDE.md counts | `step-a9-docs-counts` | No | after 1–8, or alone | XS |
| 10 | Level-3 example prefers the problem's own skill | `step-a10-example-choice` | No | — | S |
| 11 | Game-layer reweighting toward independent solves | `step-a11-game-weights` | **Yes** | 3, 4 | S |

---

## 1. `inverse-inside-side`: a new mistake type and detector for Dulce's error

**Rank and rationale.** *Evidence:* high-information feedback is the strongest feedback type (d = 0.99 vs 0.24 for reward or punishment feedback; Wisniewski et al. 2020, class B). Incorrect examples helped Algebra I students' conceptual knowledge of equation solving (Booth et al. 2013, class A). A misleading label is predicted to fall in feedback's negative tail (class C). *Benefit:* every downstream surface keys off the single `pickMistake` id, so one fix corrects about eight: the verdict, hints 1–3, the coach-box picture, the warm-up, the stumble skill, the tutor log, the class totals and the AI prompt's `checker_detected`. *Feasibility:* high. It follows the existing variant pattern in `equationVariants()`/`mistakeRules()`. *Teacher workload:* none, and dashboard counts become trustworthy. It ranks first because items 2, 3 and 5 all depend on accurate labels.

**Owner decision.** None.

**Files.** `src/engine.js` (`equationVariants()` ~L2872–2948; `mistakeRules()` ~L2950–3026), `src/problems.js` (catalog ~L348–478; `tagToMistake` ~L483–529; `pickMistake` precedence ~L532–559), `src/strings.js` (`mt-inverse-inside-side` EN ~L631–648 and ES ~L1337–1348; Spanish catalog hints), `data/skills.json` (`commonMistakes`), `data/warmups.json` (new key), `src/pictures-config.js` (optional per-mistake visual override, see below), `test/cases.js`; regenerate `docs/skill-map-review.md` with `node scripts/skill-map-review.js` and `test/REPORT.md` the way `npm test` does.

**Current behavior (read-only runs).**

```text
Solve 3x + 5x + 4 = 20   | 2x + 4 = 20    → wrong, reason changes-solutions, tags ['move-term-sign'],
                                             lineSolution x = 8 → move-term-sign
                                             "Moved a term to the other side without changing its sign"
                                             hint 2: "In {n}, find the term that changed sides. …"
                                             locate → {level: 'number', start: 0, end: 1}
Solve 6x + 3 − 2x = 19   | −8x + 3 = 19   → ['move-term-sign'] → move-term-sign
Solve 5x + 3x − 4 = 12   | −2x − 4 = 12   → ['move-term-sign'] → move-term-sign
Solve 2x + 7x + 1 = 19   | 5x + 1 = 19    → ['move-term-sign'] → move-term-sign
Solve 20 = 3x + 5x + 4   | 20 = 2x + 4    → move-term-sign
Solve 2x + 6x − 5 = 19   | 4x − 5 = 19    → ['move-term-sign'] → move-term-sign
Solve 7x − 2x + 6 = 26   | −9x + 6 = 26   → ['move-term-sign'] → move-term-sign
Solve 2x + 3x = 15       | x = 15         → ['move-term-sign','one-side-only','forgot-coefficient'] → move-term-sign
Solve 4x + 4x + 2 = 18   | 2 = 18         → reason false-arithmetic, tags ['move-term-sign'] → arithmetic
Solve 4x + 2x + 1 = 13   | 2x + 1 = 13    → ['move-term-sign','one-side-only'] → move-term-sign
-- ambiguous with "signs ignored":
Solve 7x − 2x + 6 = 26   | 9x + 6 = 26    → ['move-term-sign'] → move-term-sign
Solve 6x + 3 − 2x = 19   | 8x + 3 = 19    → ['move-term-sign'] → move-term-sign
pool-lin-combine-first-5  Solve 9x + 9 − 7x = 13, planted sign-slip 16x + 9 = 13 → engine names move-term-sign
-- guards (right today):
Solve 4x + 10 = 2x + 16  | 6x + 10 = 16   → ['move-term-sign'] → move-term-sign   (a term really changed sides)
Solve 2x + 4x + 1 = 3x + 10 | 2x + 4x + 3x + 1 = 10 → ['move-term-sign'] → move-term-sign
Solve 7x − 2x + 6 = 26   | −5x + 6 = 26   → ['sign'] → sign-slip
Simplify 3x + 5x + 4     | 2x + 4         → ['combine-sign'] → sign-slip + number-line card (Simplify path unchanged)
```

Downstream for Dulce's line today: the coach box draws the balance for home skill `found-one-step-equation` with the caption "Both pans must stay level. Whatever you do to one pan, do to the other." The level-3 example is `Solve 3x = 21 → x = 7`. The warm-up items are `Solve x + 5 = 12`, `Solve 3x − 4 = 11`, `Solve 4x + 3 = 2x + 15`, `Solve 7 − 2x = 3x − 8`. The stumble goes to `found-one-step-equation`. The cause is that the `move-term-sign` variant (`5x + 4 = 20 + 3x`) has the same solution set as `2x + 4 = 20`, and `mistakeRules()` accepts any candidate with `sameSet(S, W)`.

**Proposed change.**
1. *Detector (engine, ES5).* In `equationVariants()`, for each side with **two or more first-degree terms in the same variable**, and for each such term with coefficient cᵢ, build the variant where cᵢ·x is subtracted from *every* like term on that side and the other side is copied unchanged. The side's x-coefficient becomes (Σc) − n·cᵢ, where n is the number of like terms; for two terms that is cⱼ − cᵢ. Zero terms are dropped. Push it as `{ rule: 'inverse-inside-side', text: … }` so `mistakeRules()` tags it through the same `sameSet` (and strict `sameCancelled`) test as the other variants.
2. *Ambiguity rule.* When the variant's coefficient equals the **signs-ignored sum** Σ|cⱼ| (e.g., 7x − 2x → 9x; 9x − 7x → 16x), the line is equally explained by adding sizes and ignoring signs. Do **not** tag `inverse-inside-side` there. Tag `combine-added` on the equation side instead, so `pickMistake` returns `sign-slip`, as the Simplify path already does. This keeps `−9x` (Dulce subtracting 7x) as `inverse-inside-side` and `9x` as `sign-slip`.
3. *Naming precedence.* In `pickMistake`, prefer `inverse-inside-side` over `move-term-sign`, `one-side-only` and `forgot-coefficient`. Also prefer it over the `false-arithmetic → arithmetic` shortcut when the tag is present (`4x + 4x + 2 = 18 → 2 = 18`), because the false statement is a consequence of the move. When a = 2b (e.g., `4x + 2x → 2x`), Dulce's line equals "dropped the larger term" (`one-side-only`); prefer `inverse-inside-side` and document the choice in the test.
4. *Catalog entry* in `src/problems.js`: `{ id: 'inverse-inside-side', label: 'Took a term away inside one side instead of combining', skill: 'lin-combine-first', question, nudge }`, plus `tagToMistake['inverse-inside-side'] = 'inverse-inside-side'`. Home skill `lin-combine-first` routes the stumble to the right skill and makes the level-3 example the `lin-combine-first` example (`Solve 4x + 5 − x = 17 → 3x + 5 = 17 → 3x = 12 → x = 4`).
5. *Picture.* `lin-combine-first` maps to `[balance, termGroups]` in `data/skill-visuals.json`, so `vzAttach()` would draw the balance with the both-pans caption, which reinforces the confusion. Add a per-mistake visual override in `src/pictures-config.js` (`visuals.byMistake: { 'inverse-inside-side': 'termGroups' }`, proposal) and read it in `vzAttach()`. Verify that `termGroups` draws from an equation line. If it cannot, show no picture for this id until item 5 replaces it with the same-pan scene.
6. *Skill map.* Add the id to `commonMistakes` of `lin-combine-first`, `lin-distribute`, `lin-vars-both-sides`, `lin-special-cases` and `lin-two-step` (any skill whose problems the content test finds named this way). Run `node scripts/skill-map-review.js`.
7. *Warm-ups.* Add `data/warmups.json["inverse-inside-side"]`. All four items were checked in the engine (`complete` with the stated answer) and none is a bank problem: L1 `Solve 2x + 3x = 15` (x = 3); L1 `Solve x + 4x = 20` (x = 4); L2 `Solve 5x + 2x + 1 = 15` (x = 2); L3 `Solve 18 = 3x + 4x + 4` (x = 2). Avoid `4x + 2x` shapes, where a = 2b makes Dulce's line ambiguous.
8. *Optional facts.* If the detector records `{ term, side }` facts (as other detectors record facts, with any secret part kept in the `_SECRET` sibling), the nudge can use the specific form below. Otherwise use the generic one.

**Student-facing wording (EN; ES needed for every string).** Each line was copy-checked: two sentences at most, no banned words, grade 1.4–6.3 on a heuristic.
- `mt-inverse-inside-side` (verdict phrase): "combining terms on one side", giving "This looks like a slip with combining terms on one side."
- Hint 1 (`question`): "Are the two x-terms on the same side of the equals sign? If they are, putting them together only rewrites that side."
- Hint 2 (`nudge`, generic, `{n}` → "line 1"): "In line 1, one side lost a term and the other side stayed the same. Put the like terms on that side together instead, and leave the other side as it is."
- Hint 2 (specific, with facts): "Line 1 takes 3x away two times, both from the left side only, so the two sides are no longer equal. 3x and 5x are on the same side: what do they make when you put them together?"
- Optional side-value follow-up at a value that is **not** the solution (never reveals x): "Try x = 1 on the left side of the problem and of line 1. 3x + 5x + 4 gives 12, but 2x + 4 gives 6, and the right side is 20 in both."

**Tests to add.**
- `test/cases.js`, failing before and passing after, each expecting mistake id `inverse-inside-side`: `Solve 3x + 5x + 4 = 20 | 2x + 4 = 20`; `Solve 6x + 3 − 2x = 19 | −8x + 3 = 19`; `Solve 7x − 2x + 6 = 26 | −9x + 6 = 26`; `Solve 5x + 3x − 4 = 12 | −2x − 4 = 12`; `Solve 2x + 7x + 1 = 19 | 5x + 1 = 19`; `Solve 20 = 3x + 5x + 4 | 20 = 2x + 4`; `Solve 2x + 6x − 5 = 19 | 4x − 5 = 19`; `Solve 2x + 3x = 15 | x = 15`; `Solve 4x + 4x + 2 = 18 | 2 = 18`; `Solve 4x + 2x + 1 = 13 | 2x + 1 = 13` (the a = 2b decision); `Solve 2x + 3x + 4x = 18 | 3x = 18` (three like terms); continued work `['2x + 4 = 20', '2x = 16', 'x = 8']` (first wrong line stays 0, later lines `unchecked`).
- `test/cases.js`, ambiguity cases expecting `sign-slip`: `Solve 7x − 2x + 6 = 26 | 9x + 6 = 26`; `Solve 6x + 3 − 2x = 19 | 8x + 3 = 19`.
- `test/cases.js`, guards that must not change: `Solve 4x + 10 = 2x + 16 | 6x + 10 = 16` → `move-term-sign`; `Solve 2x + 4x + 1 = 3x + 10 | 2x + 4x + 3x + 1 = 10` → `move-term-sign`; `Solve 7x − 2x + 6 = 26 | −5x + 6 = 26` → `sign-slip`; `Simplify 3x + 5x + 4 | 2x + 4` → `sign-slip`; `Solve 3x + 5x + 4 = 20 | ['8x + 4 = 20', '8x = 16', 'x = 2']` → `complete`.
- `test/warmups.js` passes automatically for the new key (≥3 items, levels ordered, engine-complete, none a bank problem).
- `test/wording.js` passes for the EN and ES strings. `test/content.js` keeps 892/892 valid and 892/892 "planted mistake listed by its skills".
- A browser test in `test/e2e.js`: Dulce's line shows the new verdict phrase, and hint 3 shows the `lin-combine-first` example.

**Acceptance criteria.** All new cases pass and all existing 545 still pass. `pool-lin-combine-first-5` is now named `sign-slip`, matching its planted mistake. The PR lists every bank and pool sample whose engine-named id changed, with the before and after (the counts 617 / 132 / 79 are expected to move, and the listed changes are each reviewed). Dulce's line shows no "changed sides" wording anywhere. `npm run check` is green.

**Risks.** Solution-set coincidences can still occur with other buggy rules; the guard cases and the content diff catch regressions. The ambiguity rule means a real Dulce error on a mixed-sign pair (adding 2x to 7x and to −2x) is named `sign-slip`, which is acceptable but imperfect. Three or more like terms are covered by the general formula but should get one test. `Solve 2x + 3x + 4x = 18 | 3x = 18` (subtract 2x from each: 0 + x + 2x) is named `move-term-sign` today (verified) and should become `inverse-inside-side`. Avoid shapes like `x + 2x + 3x`, where Dulce's line equals "dropped a whole term" (`one-side-only`). The class dashboard gains a new possible mistake-id *value* (`MISTAKE_IDS` is built from the catalog), not a new field. If `docs/privacy/privacy-review.md` lists ids, update it.

**How to know it worked.** In the pilot, compare the app's label with the teacher's own label on anonymized flagged lines, and look for `inverse-inside-side` frequency falling across sessions. Locally, the teacher view's "Mistake (checker)" row should read the new label for Dulce-type lines.

---

## 2. Interleaved "Which move comes first?" practice

**Rank and rationale.** *Evidence:* "intentionally choose from alternative strategies" is the best-rated recommendation in the algebra guide (**Moderate**). Interleaved practice after separate teaching beat blocked practice on delayed tests in grade 7 (74% vs 42% at 30 days; 61% vs 38% about a month later; class A/B). Novices benefit from comparing problem *types*, not methods (class A/B). *Benefit:* it targets Dulce's exact goal of knowing when to simplify and when to use inverse operations. *Feasibility:* medium. It reuses the "What's next?" move menu and a pure state module in the style of `src/fading.js`. *Teacher workload:* low (assign it; read the result).

**Owner decision.** Light: where the entry point lives (a Practice-tab button, the `lin-combine-first` node on the skill tree, or one sort item inside the daily quest). Proposal: the skill-tree node, plus a 30-second sort as the warm-up in the quest once both moves are practiced.

**Files.** New `src/which.js` (pure `step(state, event) → {state, effects}`, `view()`, `teacherSummary()`; UMD `window.StepCheckWhich`; plain ES5; no DOM, clock, storage or network), a `which` section in `src/steps-config.js`, sort data `data/which-move.json` (hand-verified items S1–S10 now; later items from templates in `scripts/content-templates*.js` via `scripts/content-gen.js`, never hand-edited into the pool), `src/steps.js` (`menu`/`plan` reused for "pick the move before line 1"), `src/app.js` (panel wiring with `h()` and `textContent`), `src/strings.js` (EN/ES), `src/style.css`. Tests: new `test/which.js`, `test/steps.js`, `test/e2e.js`.

**Current behavior.** "What's next?" offers, on request only, a four-move menu for the current problem (for `Solve 3x + 5x + 4 = 20`: menu `[undo-add-sub, undo-mult-div, combine-like-terms, distribute]`, plan `combine-like-terms`). Nothing asks the student to choose the first move *before* solving or across a mixed set. Practice is chosen by skill, so it is blocked.

**Proposed change.**
1. **Sort.** Ten equations (S1–S10 from Lesson 2, all verified: one solution each) and three bins: *Distribute first*, *Combine like terms first (one side)*, *Same thing to both sides first*. Every item carries `recommended` and `legal` bins. Example: S1 `3x + 5x + 4 = 20` has recommended Combine and legal Both sides (subtract 4); S3 `2(x + 3) = 14` has recommended Distribute and legal Both sides (divide by 2); S2 `4x + 10 = 2x + 16` has only Both sides. Any legal pick is accepted, and the recommended one is marked "fewer terms to carry". Then a two-option reason: rewriting vs taking something new away.
2. **Accessible interaction.** No drag-only control (CLAUDE.md rule 6). Each equation has a labeled select or three buttons, works by keyboard, and shows status with text and icon as well as color.
3. **Mixed solving.** After the sort, 2–4 equations drawn across `lin-combine-first`, `lin-vars-both-sides` and `lin-distribute` in shuffled order. Before line 1 the student taps the move from the existing menu. This is not help: `menu` is not in `progress.done.help`.
4. **Unlock rule (proposal).** Available after the student has solved at least one problem of each of `lin-combine-first` and `lin-vars-both-sides` this visit (or has them done). This keeps mixing away from true beginners.
5. **Config (`src/steps-config.js`, all adjustable):** `which: { sortItems: 10, mixedItems: 4, passSort: 9, unlockAfter: ['lin-combine-first', 'lin-vars-both-sides'], askMoveBeforeLine1: true }`.
6. **Feedback** uses item 1's accurate labels on the solving lines.

**Student-facing wording (EN; ES needed).** All copy-checked.
- Intro: "Before you solve, pick the first move for each equation. You can change your pick after you see the reason."
- Recommended pick: "Your pick works. Putting 3x and 5x together first leaves fewer terms to carry."
- Legal, not recommended: "That move is allowed, and it is not the one with the fewest terms. Look for two terms of the same kind on one side."
- Not available: "There are no two terms of the same kind on one side here. Which move changes both sides the same way?"
- Reason prompt: "Does this move only rewrite one side, or does it take something new off both sides?"

**Tests to add.** `test/which.js`: every item's equation reaches `complete` with its stated solution and has exactly one solution. For each legal bin, a stored example first line is `ok` in `S.check`. The recommended bin is legal. The state machine accepts any legal bin, marks the recommended one, never reveals a line, and the pass rule reads config. `test/steps.js`: "move before line 1" does not count as help. `test/e2e.js`: keyboard-only sort, Spanish, phone width (no sideways scroll at 320 px), forced colors, nothing stored or sent, the unlock rule. `test/wording.js` covers the new strings.

**Acceptance criteria.** S1–S10 data verified by the test. Any legal first move accepted. Locked until the unlock rule is met. Works by keyboard and screen reader. No new data stored or sent. `npm run check` green.

**Risks.** In-session accuracy drops under interleaving (expected; Rohrer), which can feel discouraging, so the copy frames picks as choices, not scores. Overload if unlocked too early. Drag-and-drop accessibility (avoided). Sort items memorized (mitigated by template-generated items later).

**How to know it worked.** On the pilot's delayed paper items, "name the first move and solve" accuracy compared with the baseline, with no picture and no hints. In-session sort accuracy is *not* the success measure.

---

## 3. Teacher hand-off card with no personal data

**Rank and rationale.** *Evidence:* the largest effects for adolescents far behind come from adults (Guryan et al.: 0.18–0.40 SD published; 0.16 and 0.37 SD in the working paper). The EEF notes low attainers need extra support beyond self-paced work. Progress monitoring alone is rated **Minimal** (RtI guide), so the card's value depends on the teacher acting on it. *Benefit:* it turns 10–15 minutes of adult time into targeted re-teaching. *Feasibility:* high, because all inputs already exist in memory. *Teacher workload:* about 30 seconds of reading.

**Owner decision.** None while the card is **memory-only and on screen**. Sending any of it to the class server would add fields to `EVENT_FIELDS` in `server/classes.js`, needs a privacy-review update, and is an owner decision. It is **not** part of this PR.

**Files.** `src/progress.js` (a pure `handoff(session, cfg)` beside `tutor()`, returning plain data), `src/app.js` (a "Show your teacher" button in the session summary and a card in the Tutor view), `src/tree-config.js` (`handoff` thresholds), `src/strings.js` (teacher text EN only, as the teacher view stays English; the student button and student flag message in EN and ES), tests `test/progress.js`, `test/e2e.js`.

**Current behavior.** The in-page teacher view shows the problem, the checker and AI mistake, and a line table. The Tutor view (English) shows gaps, help per skill, mistakes this visit (type, skill, tries, warm-up), "What's next?" by move, and worked examples. Both vanish on close. The class dashboard shows five fields only (`code, problem, outcome, was, mistakes`) as counts per class code per day. No summary of independence, hint depth or "what to do next" exists.

**Proposed change.** A five-line card, computed from memory only.
1. Problems finished alone: n. With help: m.
2. Came up: the label of each mistake id (count; fixed alone k).
3. Deepest hint rung used: r of 5, and full solutions shown: s.
4. Flags (thresholds in config, proposals): the same mistake id 3 times on one skill; a warm-up that did not clear it; rapid hint clicks (< 5 s between rungs, ≥ 3 times); a prerequisite gap (a mistake whose home skill is a foundation skill); the wheel-spinning guard from item 4 (about 8 attempts without an independent solve, or 2 full solutions).
5. One suggested teacher move from a fixed table in config, for example `inverse-inside-side ×2 → "3-minute balance re-teach with real objects"`; `sign-slip on a foundation skill → "number-line repair with the same numbers"`; `rapid hints → "sit with the student for one line"`.

No names, no problem text or work, no timestamps beyond in-memory intervals. Not stored, not sent, gone on close.

**Wording.** Teacher card (EN, plain): "Finished alone: 3. With help: 1." / "Came up: Took a term away inside one side (2; fixed alone 1)." / "Deepest hint: 4 of 5." / "Flag: the same mistake 3 times on lin-combine-first." / "Try: a 3-minute balance re-teach with real objects." Student-facing (EN; ES needed; copy-checked): button label "Show your teacher"; flag message "The same kind of step has been hard three times now. Your teacher can show this one with real objects, so it's a good time to ask."

**Tests to add.** `test/progress.js`: `handoff()` on synthetic session data gives the expected lines and flags at each threshold boundary, reads thresholds from config, and contains no problem text or line text. `test/e2e.js`: the button appears at session end and in the Tutor view, works by keyboard, the card's text has no student input, and nothing is written to storage or sent over the network (the same pattern as the existing "nothing stored or sent" tests). Spanish for the student button. `test/wording.js` for the student strings.

**Acceptance criteria.** The card renders from memory, survives tab switches within the visit, and disappears on close. It contains no personal data or work. All thresholds are in config. `npm run check` green.

**Risks.** The teacher may read it as a grade (mitigate: the wording counts "alone/with help", never scores). The rapid-hint flag could mislabel careful readers (mitigate: a conservative threshold that is adjustable). Shoulder-surfing in a classroom (mitigate: the card shows only when opened).

**How to know it worked.** Pilot: the teacher records on paper, per session, whether the card changed what she did (yes/no plus a note), and whether flagged students' independent-solve share rises next session.

---

## 4. Mastery with delayed checks and a wheel-spinning guard

**Rank and rationale.** *Evidence:* mastery learning +3 months in secondary with **low** evidence strength, with self-paced versions much weaker (EEF). 5-in-a-row predicted transfer better than 3-in-a-row (about 73% vs 57%; Kelly et al. 2015, class B). Retention-based definitions separate productive persistence from wheel-spinning (Kai et al. 2018, class B). Cognitive Tutor promoted 13–15% of sections without mastery, so safeguards must be explicit. *Benefit:* it stops treating one sitting as mastery and stops endless loops. *Feasibility:* 4a is high. 4b depends on an owner decision. *Teacher workload:* low (flags arrive on the item-3 card).

**Owner decision.**
- **4b (required):** carry one bit per skill, "provisional" vs "kept", in a **save code version 2** (the version 1 skill list is frozen). The save code is held by the student and contains no identity or work, but `docs/privacy/privacy-review.md` ("The skill tree's save code") must be updated. Without a yes, 4b is not built and the later-day check stays "not yet".
- **4a (touches open item B1):** whether a check-up answer should mark a skill only "provisional" rather than done (and whether to credit one level down, as the owner suggested in `docs/handoff.md`). Ask before changing the check-up credit.

**Files.** `src/tree-config.js` (`progress.done`, `refresh`; new `confirm`, `stuck`), `src/progress.js` (`meetsRule`, `status`, `step`), `src/savecode.js` (v2), `docs/privacy/privacy-review.md`, `src/clicked.js` and the `clicked` section of `src/pictures-config.js` (`laterDay`), `src/game.js` (`quest()` refresh slot) and `gameQuest()` in `src/app.js`, `src/strings.js`. Tests `test/progress.js`, `test/savecode.js`, `test/clicked.js`, `test/game.js`, `test/e2e.js`.

**Current behavior.**

```text
progress.done: { problems: 3, …, credit: 'all', explanation: { need: true, minWords: 3 } }
  "problems different problems that use the skill, each solved with no help, plus one step explained …
   A done skill never goes back."
refresh: { days: 14 }   → status 'refresh' when stale (a stumble) or ≥14 days since freshOn; one clean solve resets it
clicked.laterDay: 'not-yet'
  summary row: "Later-day check: not yet (needs the app to remember students between visits;
                that is the owner's privacy decision)."
check-up: one right final answer marks the skill and every skill under it known (source 'diagnostic')
```

**Proposed change (all numbers adjustable, in config).**
- **4a, within a visit, no owner decision except the B1 note.**
  - Rename the state reached by today's rule to **"provisional"** (the same unlocking power, so progression is never blocked), and add one requirement: at least one of the 3 independent solves comes from a mixed set (item 2) or from a problem whose first move differs from the previous problem's.
  - An **in-visit delayed item**: one fresh problem of the skill after at least two other problems, labeled "later in this visit", no hints. It does not count as a later-day check.
  - A **wheel-spinning guard** `stuck: { attempts: 8, bottomOut: 2 }`. After 8 attempts on one skill without an independent solve, or 2 full solutions, stop serving that skill, offer a different skill or a break, switch the explanation (picture or prerequisite warm-up), and raise the item-3 flag. Never a lockout.
- **4b, across visits, OWNER DECISION.**
  - A skill becomes **"kept"** after a later-day check: 2 fresh items, no hints, at least 1 day after "provisional", delivered through the quest's refresh slot.
  - A miss returns the skill to practice with the picture. Two misses flag the teacher.
  - `clicked.laterDay` becomes real when the check passes.
  - The 14-day refresh glow stays for "kept" skills.

**Student-facing wording (EN; ES needed; copy-checked).**
- "This skill needs one more check on a different day. Bring your save code next time to finish it."
- "This problem is a check on a skill from an earlier day. Solve it with no hints, then press Check my work."
- "Your check from an earlier day: 2 of 2 solved with no hints. This skill is now marked as kept."

**Tests to add.** `test/progress.js`: provisional after 3 independent solves including a mixed one; hinted solves never count; the stuck guard fires at its thresholds and never locks; provisional unlocks dependents. `test/savecode.js` (4b): v2 round-trips provisional and kept; v1 codes still load (as provisional, a proposal); a typo is caught. `test/clicked.js` (4b): `laterDay` is met only after a passed later-day check. `test/game.js`: the quest's refresh slot picks a provisional skill due for its check. `test/e2e.js`: the messages, keyboard, Spanish, nothing stored beyond the save code the student copies.

**Acceptance criteria.** No skill is marked "kept" without a later-day check. No student is ever blocked from moving on: "provisional" unlocks the next skills. All thresholds are in config. The privacy review is updated in the same PR (4b). `npm run check` green.

**Risks.** Students who lose or never use save codes never reach "kept". That is acceptable because "kept" is information, not a gate, and the teacher can run the later-day check on paper. Students may see the "provisional" label as a downgrade (mitigate with wording). Save-code length grows by one bit per skill.

**How to know it worked.** Pilot: the share of provisional skills that pass the later-day check, compared with the week-4 delayed paper test. Agreement between "kept" and delayed paper accuracy is the validity check.

---

## 5. "Same pan vs both pans" balance visual, narrow and faded

**Rank and rationale.** *Evidence:* the teacher's observation and dual coding support a picture-to-symbol link (class B). The balance model is mixed-to-negative for grades 7–9 and breaks with negatives (Otten et al. 2019; Vlassis 2002). The contrast itself is untested (class C). *Benefit:* it makes the difference between the two moves visible for positive-term equations. *Feasibility:* medium (a new scene plus leak tests). *Teacher workload:* none, and the teacher can do the same physically. It ranks fifth because its evidence is the weakest of the five.

**Owner decision.** None.

**Files.** `src/visuals.js` (`balance()` ~L137–195: a new two-frame contrast scene as pure data, plus `draw()`), `src/pictures-config.js` (`visuals.balance` limits; new `contrast: { autoShowPerVisit: 2, positiveOnly: true }`), `src/strings.js` (`vz-` captions and text alternatives EN/ES), `src/pictures.css`, `src/steps.js` (`visual()` ~L270–276 for `combine-like-terms` and `undo-add-sub` on equations), `src/app.js` (`vzAttach()` ~L2007–2046 for `inverse-inside-side`, replacing item 1's override). Tests `test/visuals.js`, `test/e2e.js`.

**Current behavior.**

```text
balance('3x + 5x + 4 = 20') → "A balance scale. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level."
caption vz-cap-balance: "Both pans must stay level. Whatever you do to one pan, do to the other."
"One chip per term as written on each pan … Nothing is added up." Negative terms: hatched chip. maxChips: 8.
No before/after frame, no tip for a one-sided change, no same-pan regrouping. Tape diagram refuses 3x + 5x + 4 = 20.
```

**Proposed change.**
- **The scene.** Frame 1 is the line before. Frame 2 is after **one** action.
  - *Same pan:* the chips of like terms slide into one group with **no total shown** ("Nothing is added up" stays true), and the beam stays level.
  - *Both pans:* the same chips leave each pan, and the beam stays level.
  - *One pan only* (the student's own line, used for `inverse-inside-side`): the beam tips and the pan that lost weight rises. For positive-only equations with a positive solution, that direction is fixed without using the solution value. The solution is used only internally for eligibility and is never shown.
- **Eligibility.** All coefficients and constants positive, and the solution positive. Otherwise the scene returns `null` with a reason, and the app falls back to term groups or tiles (Lesson 2 Part B).
- **Where it appears.** The coach box for `inverse-inside-side`, "What's next?" level 3 for `combine-like-terms` and `undo-add-sub` on equations, and Lesson 2 Stage A.
- **Fading.** Offered automatically the first 2 times per visit (config), then only on request. Never offered first on problems in the "On your own" stage.
- **Accessibility.** Two static frames under reduced motion; a text alternative for each frame; forced colors; status by text as well as tilt.

**Student-facing wording (EN; ES needed; copy-checked).**
- "Same pan: putting 3x and 5x together does not change what this pan weighs. The other pan stays as it is."
- "Both pans: take the same thing off each pan. The scale stays level."
- "One pan only: taking something off just one pan makes the scale tip. The two sides are no longer equal."

**Tests to add.** `test/visuals.js`:
- scene data for the three modes on `3x + 5x + 4 = 20`, `4x + 10 = 2x + 16` and Dulce's line;
- `null` with a reason for any equation with a negative term or a non-positive solution;
- a leak scan (EN and ES) of every label, caption and aria text: no kind total (no "8x" for the student's own problem), no solution value, never the next line;
- the tip direction is computed without the solution.

`test/e2e.js`: keyboard, reduced motion (static frames), forced colors, dark mode, phone width, screen-reader text read once, the auto-show limit from config.

**Acceptance criteria.** The scene never shows a total, a solution or the next line. It is ineligible for signed equations. Auto-show respects the config limit. Accessibility checks pass. `npm run check` green.

**Risks.** The visual becomes a crutch (mitigated by the auto-show cap and symbol-only mastery checks). Students over-generalize the balance to negatives (blocked by eligibility; the teacher uses Part B tiles). Cognitive load from two frames (one action per frame only).

**How to know it worked.** On delayed, picture-free items, students name the move correctly. Picture requests per visit fall over the weeks (fading), not rise. The teacher's notes on whether students refer to "same pan / both pans" in their own reasoning sentences.

---

## Smaller items after the top five

### 6. One-side-only lines that fall to `other`

*Rank and rationale:* a feasible engine fix, and a neutral `other` is better than a wrong name but worse than the right one. *Files:* `src/engine.js` (`equationVariants()` ~L2895–2911, `mistakeRules()` strict branch ~L3005–3026), `test/cases.js`. *Current:* `Solve 4x + 10 = 2x + 16 | 2x + 10 = 2x + 16` → tags `[]` → `other`. The existing `one-side-only` variants only drop a *whole* term from one side or divide one side. They do not cover taking a term of the *other* side off one side only (4x − 2x on the left, right unchanged). The student's line also has no solution, so the strict branch additionally requires `sameCancelled`. *Proposed:* add a variant that subtracts each term of the opposite side from this side only, and make sure the strict comparison accepts it. *Wording (EN; ES needed):* the catalog's existing `one-side-only` hints, with an optional specific nudge: "Line 1 takes 2x off the left side but not the right side. To keep the two sides equal, what has to happen on the right side?" *Tests:* fail-then-pass `Solve 4x + 10 = 2x + 16 | 2x + 10 = 2x + 16` → `one-side-only`; guards (verified today): `| 6x + 10 = 16` stays `move-term-sign`; `Solve 2x + 6 = 14 | 2x = 14` stays `one-side-only`. *Acceptance:* 545 + new cases pass; content diff reviewed. *Risk:* new coincidences with no-solution lines (covered by the strict branch). *How to know:* fewer `other` labels on the dashboard for linear-equation problems.

### 7. Slope mistakes named `arithmetic`

*Rank and rationale:* a mislabel on Lesson 3's two key misconceptions; the ids are already proposed in the skill map. *Files:* `src/engine.js` (a clue function for `Simplify (y2 − y1)/(x2 − x1)` problems), `src/problems.js` (catalog + `tagToMistake`), `src/strings.js`, `data/skills.json` (move `slope-flipped` and `rate-ignores-x-step` from `proposedMistakes` to `commonMistakes` of `linf-slope-points`), `data/warmups.json`, `test/cases.js`. *Current:* `Simplify (13 − 5)/(6 − 2) | 4/8, 1/2` → line 1 `wrong`, reason `not-equivalent`, tags `[]` → `arithmetic` ("Arithmetic slip"); `Simplify (40 − 10)/(2 − 0) | 30` → `[]` → `arithmetic`. *Proposed:* tag `slope-flipped` when the line equals the reciprocal (x-difference over y-difference), and `rate-ignores-x-step` when it equals the y-difference alone with an x-difference ≠ 1. *Wording (EN; ES needed; copy-checked):* hint 1 for `slope-flipped`: "Which change goes on top when you find slope: the change in x, or the change in y?"; specific: "Line 1 puts the change in x on top. Slope is how much y changes for each 1 step in x, so which change goes on top?"; hint 1 for `rate-ignores-x-step`: "Look at how far x moved between the two points. Is it 1 step, or more than 1?"; specific: "In line 1, y went up 30 while x went up 2, not 1. How much does y go up for each single step in x?" *Tests:* the two cases above fail then pass; guards: `| 8/4, 2` stays `complete`; a genuine arithmetic slip (`| 8/4, 3`) stays `arithmetic`. *Acceptance:* `node scripts/skill-map-review.js` run; warm-ups ≥3 items each; `npm run check` green. *Risk:* when the y- and x-differences are equal or ±1, the reciprocal coincides with the correct value or the y-difference equals the slope; skip tagging in those cases. *How to know:* fewer `arithmetic` labels on slope problems; teacher agreement on slope lines.

### 8. Identity content: the boss mission, the teacher's equation and `variable-canceled-to-zero` — OWNER DECISION for the boss

*Rank and rationale:* content quality decides whether a "mission" is fair, and a mislabeled special case teaches the wrong idea. *Files:* `src/tree-config.js` (`game.bosses`, ~L123), `src/engine.js` and `src/problems.js` (the new id), `src/strings.js`, `data/skills.json` (move `variable-canceled-to-zero` from `proposedMistakes` of `lin-special-cases` to `commonMistakes`), `data/warmups.json`, `test/cases.js`, `test/game.js`.

*Current:*

```text
Linear-equations boss: problems ['Solve 2(3x − 4) − 5 = 4(x + 2) + 1', 'Solve 5(x − 2) + 3x = 2(4x − 7) + 4']
Solve 5(x − 2) + 3x = 2(4x − 7) + 4 | all real numbers → complete  (it is an identity; sympy: all reals)
Solve 5(x − 2) + 3x = 2(4x − 7) + 4 | x = 0 → tags ['move-term-sign','one-side-only','extra-solution'] → move-term-sign
Solve 5(x − 2) + 3x = 2(4x − 7) + 4 | 5x − 10 + 3x = 8x − 14 + 4, 8x − 10 = 8x − 10, 0 = 0, x = 0
      → line 4 wrong, tags ['extra-solution'] → "Added a value that doesn't work"
        nudge "Plug each value from {n} into the original problem and see which ones work."  (x = 0 does work)
Teacher's set (not in the repo): Solve 3(2x + 1) − 4x = 2(x − 5) + 13 → all real numbers (same behavior for x = 0)
```

*Proposed:*
- **Boss (OWNER DECISION):** either replace the second mission with the verified `Solve 5(x − 2) + 3x = 2(2x − 7) + 16` (one solution, x = 3; the engine reaches `complete` on the full path `5x − 10 + 3x = 4x − 14 + 16 → 8x − 10 = 4x + 2 → 4x − 10 = 2 → 4x = 12 → x = 3`), or keep it and label it a special-case mission that opens only after `lin-special-cases` is done.
- **Teacher's worksheet:** use `3(2x + 1) − 4x = 4(x − 5) + 13` (x = 5; engine `complete`) for one-solution practice, and keep the identity only as a labeled "what happened here?" item.
- **Engine:** add `variable-canceled-to-zero` ("Wrote x = 0 when the x terms canceled"). Tag it when the problem's set is all reals (or the previous line is a true statement with no variable) and the line is `x = 0`, ranked ahead of `extra-solution`, `move-term-sign` and `one-side-only`.

*Wording (EN; ES needed; copy-checked):* hint 1: "In line 3, the x-terms are gone and 0 = 0 is a true statement. What does a true statement with no x tell you about which numbers work?"; hint 2: "Try two different numbers for x in the problem. If both make it true, x = 0 is not the only answer." Both must pass `leakCheck`, so the phrase "all real numbers" does not appear.

*Tests:* fail-then-pass for the two `x = 0` cases above → `variable-canceled-to-zero`. Guards: `| all real numbers` and `| infinitely many solutions` stay `complete`; `| no solution` stays `special-case-mixup`. `test/game.js`: every boss problem has exactly one solution unless labeled special (a new invariant). *Acceptance:* no unlabeled identity or no-solution problem among the bosses or the bank (add the invariant to the content test). *Risk:* changing a boss alters existing browser tests of a launch; update them. *How to know:* boss "launch" attempts no longer end on "all real numbers" without the student having been taught special cases.

### 9. Stale README and CLAUDE.md counts

*Files:* `README.md`, `CLAUDE.md` (and `.github/copilot-instructions.md`, which wins if they disagree). *Current vs actual:*

| Where | Says | Actual (run) |
|---|---|---|
| README L59 | "37-entry mistake catalog" | 42 entries (`D.mistakes.length`) |
| README L104–107 | "Test results (v0.11)": 489/489 cases, 181/181 | `test/REPORT.md` (0.13.0): 545/545, mistake type 202/202, leak guard 116/116 |
| README L208 | "33 checkable, 53 partial, 55 not yet" | 33 / 62 / 46 |
| CLAUDE.md L207 (and README in places) | "39 … 102 coming soon" | 92 finishable now, 49 coming soon (39 with the 64 hand-written problems only) |

*Proposed:* update the numbers and, where possible, point to `test/REPORT.md` instead of copying counts. *Tests:* none beyond `npm run check`. *Acceptance:* no count in the docs contradicts a run.

### 10. Level-3 example prefers the problem's own skill

*Files:* `src/app.js` (`exampleFor()`/`exampleExclude()` ~L1162–1184, L1385). *Current:* `exampleFor([look.skill, skillOfMistake(m), …attemptSkills()])` takes the first skill with a fitting example, so a mistake whose home is a foundation skill yields a one-step example on a multi-step problem (`Solve 3x = 21 → x = 7` for Dulce today). *Proposed:* when the mistake's home skill is a prerequisite of the problem's own skill and the problem's skill has an example, prefer the problem's skill. *Tests:* `test/e2e.js` or a unit test replicating `exampleFor` for a sign slip on a `lin-combine-first` problem. *Acceptance:* hint 3 for multi-step problems shows a multi-step example. *Risk:* fewer prerequisite-level examples where they would help; the warm-up still covers those.

### 11. Game-layer reweighting toward independent solves — OWNER DECISION

*Files:* `src/tree-config.js` (`game.xp`, `streak`, `rocket`), `src/game.js`, `src/app.js` (`gameSolved()` ~L3761), `test/game.js`, `test/e2e.js`. *Current:* `xp: { attempt: 2, fixed: 10, solved: 10, skillDone: 100, quest: 50, launch: 200 }`; `solved` is paid on every completed problem, helped or not; a streak day is any day with one solve; the rocket upgrades every 2 problems solved, helped or not. *Proposed (adjustable):* a small fixed `solvedWithHelp` (never zero, so help is never penalized) and a larger `solvedAlone`; rocket upgrades tied to provisional or kept skills rather than problem counts; the streak counts days with ≥1 independent solve, framed as practice days per week; and before rung 5 after rapid clicks, one non-blocking line: "The full solution is still here if you need it. Try the guided step on line 2 first, then check it." *Tests:* XP and rocket unit tests at the new values; no path subtracts XP for a hint. *Acceptance:* the owner approves the values; no hint penalty anywhere. *Risk:* students who rely on help see slower visible progress (mitigate with the "then vs now" and goal messages). *How to know:* in the pilot, hint dependence and rapid-hint counts, kept separate from time in the app.

---

## Order of work and what to check by hand

Build 1 first, then 6, 7 and 8 (small engine items that reuse 1's test pattern), then 3, 2, 4a, 5, 4b (after the owner's decision), 9, 10 and 11 (after the owner's decision). By hand, after each visual or wording PR: read every new string aloud in English and Spanish; try each new control with a screen reader (VoiceOver or NVDA), which the repo lists as untested; check phone width and forced colors. Before any real student uses a changed build: a signed data-privacy agreement under NY Education Law 2-d and FERPA, a COPPA check by the district, Anthropic listed as a subcontractor if the AI coach is on, and only anonymized work used for review (`test/real/`).
