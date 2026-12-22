# What changed from the owner's original brief to `docs/next-steps-prompt.md`, and why

The owner's original brief (December 2026) had an audit section and Steps A to G. This file lists what the finished brief changed, in two rounds:
1. **Round 1** (the sections "Changes to the house rules" to "Left out on purpose"): the original was checked line by line against `main` at 8b48cda, and joined with the quality audit (`docs/quality-audit.md`, 158 verified findings) and its plan (`docs/quality-steps.md`).
2. **Round 2** (the last three sections): a completeness check of that draft, the owner's standing instruction of December 22, the chosen look, and probes re-run the same day.

Line numbers in the brief come from the checks and are written "about L…".

## Round 1: changes to the house rules
- Added: `npm run check` takes about 30 minutes; the readability script after long strings; numbers only in the four config files; never re-record test/aria/ to hide a failure; the page opens on the check-up (opt-out init scripts); update CLAUDE.md and .github/copilot-instructions.md together; new modules join the ES5 list and build.js. Reason: all true on main now and each caused a conflict in v1.
- Added the six never-break rules in one paragraph and a "(new)" mark for names that do not exist yet.

## Round 1: changes to "Why"
- Added the owner's four complaints about the look, each with the quality audit's measurement.
- Added the quality audit's main findings (the four severity-1 ones first).
- Corrected the grading audit to today's code:
  - Guessing: trial step 3 already removed the slip name, the fixing XP and the "on your own" pay for an answer alone; it still counts on the tree by the owner's December 20-21 choice.
  - Lucky picks: "unlimited new problems" became "6 meaning questions, misses never recorded".
  - Explanations: dropped the "idk lol" example (2 words; it did not count).
  - Off-skill items: "20 skills" became "about 12", listed by id; 7 others are on-skill.
  - Rounding: 3.4 is already flagged; the lenient ones are 3.33, 3.30, 3.333 and 10/3.
  - Repeated errors: added the cause of the harder warm-up (warmOwn, bank problems with no level).
  - The busy first screen (43 controls, 282 words): removed as stale; today's numbers given.
  - The check-up gap: now confirmed with the real module, so "confirm first" became "write the two personas as tests first".
  - "No way to tell if it works": now names the `path` field, the CSV and docs/trial-plan.md.
  - AI items: fixed the references (hintPrompt L3238-3248; server L78, L210, L435); noted tellsFix exists and the trial runs with the AI off.
  - "No personal data": five fields became six.

## Round 1: changes to the steps
- New Step LOOK first: the owner picks mockup A, B or C (placeholder line "CHOSEN LOOK: …"), answers twelve look questions, then a docs-only PR. No R step and no part of Step B starts before it.
- New fix steps from the quality audit, before the rebuild: Q1 to Q4, Q6 to Q16 (Q5 is merged into Step C).
- New rebuild steps after the pick: R1 to R9.
- Step A split into A1 (rounding) and A2 (off-skill items), two PRs.
  - A1: an unrounded right answer is "incomplete" with the existing fin-round message, not flagged; RD15 and RD22 change on purpose ("all existing cases pass" could not hold); src/regents.js credit() updated; a new `rounding` config part.
  - A2: `warmOnly` set by an explicit template flag for 12 named skills, not by a text pattern; the flag travels on the event because progress.js never sees problems; arithmetic/geometric is a new classify word pair in the engine; prefer non-guessable forms; report check-up and review counts.
- Step C merged with the finding "a clean session never finishes its skill" (plan step Q5). One owner decision up front; may split into two PRs. C.1 no longer redoes what trial step 3 did. C.2 says progress.js must start recording misses. C.3 builds on the existing naming feature and its switch. C.4 spells out save code version 2 and the questions a new status raises.
- Step D taken apart:
  - D.1's hide list dropped: already on main (closed folds, Regents waits for 8 skills). What remains, the control count, is held in R2 and R3 with full-page rows in test/core.js. featureOn is not to be used for progress-dependent hiding.
  - D.2 became Step D2 (before R5), with the smaller option offered and the exact deletions listed.
  - D.3 became Step D3 (after R4), using tree.cameUp, both warm-up sources, and a level for the 64 hand-written bank problems.
  - D.4 merged into Q9, with a new `missed` list in quick.result() (the old condition "a Ground work skill is not yet" would not have caught the gap).
- Step B moved after the rebuild and rewritten:
  - builds only on the chosen look's tokens; changes none of them; every number to be re-measured against the chosen look;
  - no look pen (evergreen was 1 degree from the teacher's green); gold and green kept away from "look again" and the teacher's marks;
  - id `season` in place of `look` / "Theme" (both names are taken);
  - the group never keeps a pre-set attribute, so nothing can force it;
  - snow only in gutters of 3rem or more, behind the page; still at 1366 px and below today;
  - the corrected list of states where it is hidden (check-up classes are not on <html>; two print paths; 40rem, not 30rem);
  - scoped to the student page; the token parser must be taught the new blocks or they go unchecked;
  - two reversals of the redesign need the owner's yes first.
- Step E: as firm as before (docs only, then stop for written approval; F and G do not start without it). Added: the relation to docs/trial-plan.md, what exists already, the 30-day retention and every place that promises it, COPPA, NYCPS research review, the template sentence to replace, where the number is typed, fixing a wrong number.
- Step F: a second route, validator and store, not a wider EVENT_FIELDS; an env switch like CLASS_SLIPS; no client-sent date; check-ins built on src/review.js and data/diagnostic-items.json; "once a week" decided by the server or the teacher.
- Step G: 45 s refresh (not 30); flags read from config; reuse of rtBox / rtSheet / rtPrint and RT.pick; a new pure module; action log by picks; per-student delete marked new.
- Research section: kept, with the instruction to verify every number against its source first (none could be opened in the check).
- "Each PR description": added on-purpose test changes and a fixed hand-check list.

## Round 1: left out on purpose
- Replacing the phone keyboard with the app's own pad; splitting the page into separate files; remembering Display choices on the device; math.js inside the page; a bookmark link carrying the save code; renaming "movimiento" everywhere. Each breaks a stated rule or is a bigger build; each is named as an owner question only.
- "desliz" for slip: a native speaker's call, asked in Q14.

## Round 2: the owner's decisions and the standing instruction

- **The look is chosen: C, "Trail".** Step LOOK no longer asks; it records the pick, the reason, what to borrow from B, and twelve answers the rebuild steps use. The three mockups are in `docs/design-mockups/`.
- **The order changed.** The visual rebuild (Part 2, R1 to R9) now runs before the fixes that do not depend on the look (Part 1). Nothing was renumbered. The XP change (D2) stays right before R5. Every sentence that leaned on the old order was rewritten, and no rebuild step waits for a later fix step:
  - R3 now pins the Check row on a phone itself (it was Q8's); Q8 keeps the key strip and the on-screen keyboard.
  - R5 now puts Next under the solved band itself; Q2 keeps the focus, the scroll and the disclosure.
  - R7 draws the cards for today's long names; Q16 swaps in short names later.
  - R5's finished-skill block is told that Step C adds "done today" later.
  - D3 moved to the end of Part 1 (it is pure behavior and only needs R4 before it).
- **The design documents are rewritten in R1, not in the docs-only step.** The docs-only pull request carries this brief, the audit and the mockups; the rewrite of `docs/design-direction.md` and `docs/design-system.md` goes with the tokens it describes, so the document's generated part and the token test never disagree with the stylesheet.
- **A new section, "How this brief is being run".** The engineer works without asking, merges its own pull request when GitHub's tests pass, checks the built page and updates the live link after each merge, decides owner decisions with the safest option and logs them in `docs/decisions-made-for-you.md`, never does Steps F and G, never breaks the six rules and never adds a dependency.
- **Every "Ask the owner first" became a decision, with the safest option named.** The ones that reverse or hold an earlier owner choice:
  - Step C: the answer alone stops counting on the tree, behind `progress.answerOnlyCounts` (default: the new, stricter rule). The explanation becomes naming a step (an existing switch). A later day is added behind `progress.done.laterDay`.
  - Step A1: the exact answer (10/3) no longer finishes a "Round to …" problem, behind `rounding.exactFinishes`.
  - Step Q7: hints survive an edit, behind `help.keepAfterEdit`.
  - Step Q4: the outlined Save button is not reversed; the code is shown without a press instead.
  - Step Q12: no second way into Regents practice. Step R9: the link makers stay apart, no button opens the student page with the teacher view on, no list of read cards. Step Q15: the browser never saves the teacher key. These leave four findings partly open for the owner (other-modes-12, teacher-app-8, teacher-persona-10, teacher-app-6).
  - Step D2: the `fixed` XP kind is removed and `attempt` stays, so a slip fixed alone earns the same 12 XP as a clean solve.
  - Step Q10: sound starts off; the coach limit's number is not raised.
  - Step B: two static strips are added so a picked winter look shows on a phone (the owner asked for a snowy whole page).
- **Steps F and G are written out but marked NOT RUN.** Step E's document is the last step that runs.

## Round 2: what the completeness check corrected

Must fix:
- **The evidence was outside the repo.** The audit, the plan and the mockups are now under `docs/`, every Q and R step has a "Closes:" line of finding ids, and items that could not be built from the brief's words alone name their finding.
- **Step A2 left the check-up items alone.** For 8 of the 12 off-skill skills every check-up item is bare arithmetic. A2 now replaces them too, keeps `warmOnly` problems out of every plan (check-up, unlock check, review, session), says what the student sees, and has a general test so a 13th skill cannot bring the hole back. Step F's check-ins wait for it.
- **Step C's guessing rule could not pass its own test** (about 41% for a pure guesser against a 5% bar). The rule's numbers are now chosen by enumeration before coding, with a stated fallback.

Should fix:
- Step B: the phone and Chromebook case (above); the pen wording no longer needs a Pen color group that R1 may have changed; which pieces sit in which layer, and what is hidden when.
- Step C: how the varied solve is met in a session, where the interleaved problems come from for a new student, a test that a clean session finishes its skill, and the open path "guesses, a restated line, then the answer".
- Step Q2: the explanation stays reachable until Step C settles it (the disclosure opens when only the explanation is missing).
- Step Q7: removing the row Delete buttons from the Tab order now names and tests the keyboard path (Backspace on an empty line).
- Steps Q1, Q4, Q9, R6: "the page opens on the check-up, with I have a save code and no skip, and no counts" is a must-hold.
- Step F: the student page's half (how the page learns study is on, the number box, its words and checks).
- Step R2: the control count has a target (14 controls, 110 words).
- Step Q3 and audit item B.8: both leaked sentences and the true corrected line are named.
- Step Q14: `docs/spanish-terms.md`, the exact save-code wording and the Day 5 board line.
- Step Q10: a test that a stored kind equals what the engine says; a privacy line for the class code on coach requests.

Minor: `gdWrite` is at about L11834; three header comments in Step B; new event fields and new keys marked **(new)**; `feel-` and `dec-` are prefixes of section names.

Restored from the original brief: the playthrough example (x = 2, 5, 8, 7, then 4 got "1 of 3 solved on your own"); "a guessed answer earns the same 4 XP as copying the full solution"; the check-up run where both integer questions were missed; the second leaked AI sentence; the general "no bare arithmetic for a skill that is not a found- skill" test.

Still dropped, with the reason:
- The winter look setting the pen (evergreen measured 1 degree of hue from the teacher's green), the gold star (9 degrees from "look again"), decoration inside the top bar (it holds the tabs and Display) and in empty states (no picture slot there).
- Showing features only after 3 done skills (already folded on main; `featureOn` is a static switch).
- The `day` field of a study event (the server sets the day).
- The old first-screen numbers (43 controls, 282 words): stale.

Checked against the second half of the line-by-line check (Steps B.5 to G), which the completeness check could not see: everything it asked for was already in the draft, except four small things now added (the self-hosted variants in the house rules, the template's section 3.4, the names `linkUrl` and `printPlainStart` / `printPlainEnd`, and the reteach minimums 5 and 2).

## Round 2: probes re-run on December 22, 2026

The brief's audit section now states today's facts with the evidence (its "Probes" table, P1 to P5):
- Rounding: 3.33, 3.30, 3.333 and 10/3 finish "Round to the nearest tenth"; three of them with the false note "rounded to the nearest tenth". 3.3 finishes; 3.4 is flagged.
- An answer alone counts as "on your own" on the tree. Three answer-only solves and three words finish a skill.
- "idk lol" is refused (two words); "idk lol whatever" is accepted.
- XP: attempt 2, fixed 10, solvedAlone 10, solvedWithHelp 4.
- 92 plain pool items in 18 skills that are not `found-` skills are bare arithmetic; 56 of them in the 12 off-skill skills. The original brief said 20 skills and the draft 95 items in 19; the pattern used is written beside the numbers.

Not verified by anyone yet: the research numbers and links in the last section (no outbound network during the checks), and the mockup under Spanish, Extra large text, forced colors and 320 px.
