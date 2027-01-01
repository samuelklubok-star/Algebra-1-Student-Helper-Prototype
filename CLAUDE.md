# Algebra Step Checker

A prototype for high school students who struggle with Algebra 1 (NY Algebra I
Regents). A student types or photographs their work one step per line. A math
engine finds the first wrong step, and an AI coach asks a guiding question so
the student fixes it themselves. See `README.md` for the full picture and
`docs/starter-issues.md` for planned features. This file and
`.github/copilot-instructions.md` (the copy GitHub Copilot reads) hold the same rules;
this one describes the layout at more length, file by file. If they disagree, that file wins.

## Rules that must never break

1. **The math engine decides right and wrong.** `src/engine.js` decides every
   line's status by exact computation. AI output never changes a line's status.
2. **Hints never give away the answer.** Every AI hint passes
   `StepCheck.leakCheck()`; every AI worked example passes
   `StepCheck.verifyExample()`. If either fails, fall back to the built-in hint
   from `src/problems.js`. Hint levels 1–4 follow this rule. The one exception
   is level 5, the full worked solution of a bank problem: built-in only, shown
   only after every other level, and it counts as help (the solve never counts
   toward "done"). A one-word classification (Part 3, extension 7) shows worked examples only as a balanced set chosen
   without the student's answer (`src/examples.js` `pick`; a set that can't be balanced shows none); only such a set may
   name an answer word, and `verifyExample` refuses a classify example only for the same item, never for its word.
3. **All AI calls go through the `AI` object in `src/app.js`.** No model calls
   anywhere else.
4. **No student personal data.** No accounts, tracking, per-student records, or
   stored student work. Nothing is stored in the browser (the teacher-view toggle
   neither, since K10). The only thing the server keeps is class totals: counts per class
   code, no names or student work, deleted after 30 days
   (`docs/privacy/privacy-review.md`). Any server must follow NY Education Law
   2-d, FERPA, and COPPA.
5. **Student-facing words are short and kind.** About a grade 6 reading level,
   at most two sentences per hint, no "wrong" or "incorrect", refer to lines by
   number ("line 2").
6. **Accessible by default.** Every control works by keyboard, has a label, and
   shows status with an icon or text as well as color.

## Layout

- `src/engine.js` – math engine. UMD (Node `require` / `window.StepCheck`),
  depends on math.js and reads `src/steps-config.js` through a lazy getter (its `data`, `graph` and `rounding` sections), no DOM
  code. `StepCheck.terms(line)` lists a line's terms as
  written (exact numbers, never combined) for the pictures; `check()` never uses it.
  `StepCheck.rewrite(T, op)` writes the next line after one picture action (a zero pair,
  putting a kind together, grouping), keeps the student's written form, checks itself and
  refuses with a reason as data; `check()` never uses it either. The like-terms slip detectors added in V3 (tags
  `minus-dropped`, two more `distribute-partial` shapes, `combine-sign`, `combine-added`, `like-terms-exponent`, and the
  facts `group` / `merged` / `picture` that name the written terms a picture may outline; a `_SECRET` sibling holds
  what was missed or flipped and never reaches a scene) name slips on Simplify problems only (`exprOnly` variants):
  equations keep the tags and hints they had in 0.10.0 (the Algebra 1 plan's Part 1 adds `inverse-inside-side`, a term
  taken away inside one side instead of combined, and `combine-added` on equations for the signs-ignored shape;
  `variable-canceled-to-zero` for x = 0 written on an identity; `slope-flipped` / `rate-ignores-x-step` on slope lines;
  and a one-side-only variant for a term of the other side taken off one side only: each matched to the written line
  only). `check()`'s status and reason changed for no old case or
  practice problem; only tags and facts grew. V5 (0.12.0): `analyzeProblem` reads "Subtract A from B" / "Resta A de B"
  as the Simplify problem B − (A) (`P.subtractFrom`), and the tag `subtract-order` (mistake `setup-reversed-order`)
  names a line equal to A − B; `forMistake` gives it no picture. Part 3 adds the kinds `expwrite` (an exponential
  function or a geometric sequence's formula: `checkExpWrite`, `expWriteLeak`) and `func` (function notation: evaluate,
  solve, write, find k, and the graph phrase "left 2": `checkFunc`, `funcLeak`, the tag `shift-direction`;
  `funcPhrase(text, lang)` gives a graph phrase in English or Spanish words).
- `src/problems.js` – practice problems (planted-mistake `sample` + correct
  `solution`) and the mistake catalog with built-in hints. UMD
  (`window.StepCheckData`). The V5 like-terms pilot (expr-16 to expr-25) adds `pilot` (its number) and `likely`
  (likely mistakes: lines, the mistake id, the V3 picture `kind/model` or null); `test/pilot.js` checks every one and
  `scripts/pilot-review.js` writes `docs/like-terms-pilot.md` from them (run it after editing them: `npm test` fails
  while it is out of date). The pilot problems the path can work are the `fading` levels' `anchors`. `skillsFor(text, S, {prereqs})` (Step 10) gives a typed
  problem's skill ids from its shape (`[]` when not sure) for the teacher view and the click record; `check()` never
  uses it. Tested by `test/typed-skills.js`. Six improvements, Part 3: every mistake in the catalog carries `errorType`
  (`computational`, `conceptual`, `rounding` or `graphing`: how a Regents rater would count it, read by
  `src/regents.js`). `docs/regents-practice.md` lists each mistake with its type for a teacher to confirm, and
  `test/regents.js` fails when the catalog and that table disagree. `check()` never uses it.
- `src/strings.js` – every student-facing word in English and Spanish, plus Spanish
  engine messages, mistake hints and word-problem stories. UMD (`window.StepCheckStrings`).
  The language comes from `?lang=` or the browser and is not stored. The AI coach
  answers in the chosen language; the teacher view stays in English. The six improvements' words (Part 1): the `find-`
  keys ("Find the mistake"), the `speak-` keys and `how-speak` ("Read aloud") and the `gl-` keys (math words you can
  tap); the glossary's own words, meanings and examples are data (`data/glossary.json`), checked by the same wording test.
  Part 2: the `rv-` keys (the "Quick review") and the `ss-` keys ("Today's session"); the check-up's markers say "Your
  starting point" (`qc-tag`, `qc-start-here`, `qc-others`) and `quest-title` carries no minutes.
- `src/app.js` – page logic and the `AI` adapter. Vanilla JS; build DOM with
  `h()` and `textContent`. Never put student input or AI output in `innerHTML`. Its explore
  section shows the "Explore with pictures" panel in step 2 and carries out `src/explore.js`'s
  effects: `insertModelLine()` checks a line with `S.check` before it goes on the sheet, then
  `runCheck({byModel: true})`; `state.fromModel` drives the "Written with the pictures" badge;
  records stay in `state.explore` (memory only, English rows in the teacher view). Its "pictures for
  mistakes" section (V3) shows `StepCheckExplore.forMistake`'s card in the coach box on Check (`state.hint.picture`;
  hint 1 waits behind "I'd like a hint" with `mistakes.offer: 'first'`), the flip demo, the read-only card while
  the line is edited, the "Yes" after a fix (`state.confirm`, only when the fixed line has no parentheses left:
  `StepCheckExplore.confirmFits`), the in-place redraw of the coach box's tail on a hint request (`pmUpdateCoach`:
  the verdict, the card and the hints already shown stay the same nodes; focus moves to the thinking row, then to the new hint), and
  `state.session.pictures` (memory only) for the teacher view's "Pictures for mistakes" rows; the AI coach gets
  the caption in `hints_already_given`. Its "Like terms practice" section (V4) shows the path tab (`state.path`,
  `state.pathSet`; Watch hides steps 2 and 3 and shows the picture of the last line's move, plus, once the work is
  finished, a second picture of the result so it matches the finished line (`fd-pic-move` / `fd-pic-after`);
  `state.prefilled` drives the "Done for you" badge; hint 1 always waits behind "I'd like a hint";
  `pathNoCards()`, `pathPictures()` switch the cards and explore button by stage) and its "did it click"
  section feeds `state.clicked` (`ckHelp`, `ckCheck`, the why question `state.ckWhy`) and the teacher view's "Did it
  click?" tables. Path problems count as "custom" in class totals; Watch problems never count.
  Part B ("My own problem" and naming the skills): the custom topic is "My own problem" (its tab on Practice; since the
  December 2026 feel review, 4.9, no longer a button on the tree tab): typed text goes through `S.analyzeProblem`; one it can't read gets a kind note, three
  forms it reads (`own-ex-*`, each a button that fills the box) and the engine's tip (`renderOwnBox`, `useCustom`); a photo
  of the problem is read through the `AI` object on the existing `transcribe` task (`ownReadPhoto`, `ownPhotoPrompt`;
  only while `AI.images()`) into the same box as "Is this your problem?", and the button is always the student's yes
  (the AI not sure: the student types it). A typed problem the engine reads first shows how it read it (`#own-reading`,
  `O.source = 'typed'`) under "Is this your problem?" and starts only on "Yes, use this problem"; a boss or a problem the
  tree opens sets `state.custom` and skips it. After a finished problem (not the path, a meaning question, a classification
  or a graph), "Which skills did you use?" (`nmOfferBox`) opens a bar over the tree (`#tree-name`, `renderNameBar`), one
  line pair at a time (both lines as written, nothing marked), then the whole problem: the tree is the picker
  (`tree.x.pick` with `details: nmDetails`: the skill's description, a short example of the skill from `src/examples.js`
  `pick`, never this problem, and "Use this skill for line n"); it opens on the world map or the region the student last
  picked from (`tree.nameLastUnit`), never the one the checker expects; "I'm not sure", "Add another" (`naming.maxPicks`
  in `src/steps-config.js`), "Used again". "Check my skills" (`nmCheck`) compares with `src/steps.js` `skillsUsed` /
  `compareSkills`, sends `named` events (one per skill a step saw; a whole-problem pick only for a skill no step named,
  or a match that upgrades a step's close or different pick), shows counts that are those events (so they agree with the
  hand-off card), adds `GM.namedXp` (capped per problem by `tree.nmXp`, given once per problem and step by
  `tree.nmXpKeys`), ends when the finished work changes (`nmEndIfStale`), lights matched skills on the tree (`treeDecorate`: "Named on your own") and in "What you just
  practiced" (`state.strip.named`), and the drawer says "Named it on your own: n". "Different" names the student's own
  terms for combine like terms (`nmCombined`, from `StepCheck.terms`). The hand-off rows add "named it: matched / close /
  different / not sure" and each different pick (English, ids and labels only). `NM` lives in memory only.
  Used skills light up (branch `step-h-used-skills`): after a finished problem "What you just practiced" lights every skill
  the problem used, `src/steps.js` `skillsUsed` on the student's own lines through the naming's own call (`nmUsed`, kept for
  the last work), recorded on the strip by `stripRecord` (`used`, the main skill first; `steps`; `nameable`). The main
  skill is starred and "(main)", the others are diamonds on the mini-maps and "◆" buttons in "This problem used: …."
  (`usLine`; each opens the skill on the tree); the main skill's region gets the card's map, up to `usedSkills.maxRegions`
  other regions a small one each ("Also used in:"). While naming is offered for the problem and not yet done
  (`stripHidden`: `nameable`, no `tree.nmXpKeys[key|all]`, no `tree.nmShown[key]`), only the main skill lights, with "Name
  the skills to see every skill this problem used." and "Show the skills it used" (`usReveal`: the full set, and the
  naming of that problem ends with no naming XP). The load-bearing guard is `nmOffered` checking `nmShownNow()`:
  `tree.nmShown` by the problem's key (`nmShownFor`) or any problem revealed this visit (`tree.nmRevealed`: its
  key and its reading, `src/steps.js` `readProblem`, kept per text) that `src/steps.js` `sameProblem(P1, P2)` calls the
  same problem. The engine reads both: the same kind, verb, letter solved for (a system's letters), Evaluate letter and
  value (as numbers), rounding place, method named, function asks (every rule and point) and data asks (values as a
  multiset); the same math: an equation's or inequality's L − R equal to ±(L − R) of the other (flipped with its sides)
  by `StepCheck.sameExpr` (several letters: each put on its own line in one letter first), a system equation by
  equation in any order, an expression as itself, and each side written the same way (`spForm`: the engine's math.js tree
  in a canonical form, sums and products as sorted lists, the sign in front of each term and group kept, a coefficient 1
  with its sign, division and powers in their places). So swapped sides, terms in another order, redundant parentheses, "*" or not, x·x and x², 20.0
  and 20, "x = +4", "," / ";" / "and" in a system, "Subtract A from B" and B − (A), and a bank word problem and its
  target typed in are each one problem; a step already done (8x + 4 = 20 for 3x + 5x + 4 = 20), a Simplify problem and
  its own answer, mean and mode of one list, x/2*(x + 4) and x/2(x + 4), another f with the same g, 2(x + 1) − (x + 3)
  and 3x − (2x + 1), 2(x + 4) + 1x and 4(x + 2) − 1x, 12/3·2 and 12·2/3, and (x³)² and (x²)³ are not. Not caught:
  problems the engine can't read are the same only with the same text ("Find x: …"); ½x and 0.5x, a retype padded
  with arithmetic (10 + 10 for 20), and a step's worth of rewriting, read as other problems. Two bank problems block each other only when `sameProblem` says
  so (none of the 1,450 today, `test/steps.js`). The spent XP keys and `nmCheck`'s refusal are
  defense in depth. A one-skill problem waits too (hiding the note would tell that no other skill was used); after a
  reveal the line always shows, even with the main skill alone, and takes focus (the title, `tabindex="-1"`, is the
  fallback); the redraw is quiet (`liveQuiet`: the card and the feedback box are `aria-live="off"` for a moment), so it is
  read once. The used set belongs to the work it came from (`sig`, `stripFresh`): after a later check that flags a line
  or leaves the work unfinished, the card is as before (the main skill alone, no note, no button). The card's `data-sig`
  holds everything it is drawn from, the line included. The named skills (`named`) follow the finished work:
  `tree.nmNamedSig[nmSig]` (memory only) holds what was named for those lines, so the same lines checked again, fixed, or
  written again after Clear bring the "Named on your own" row back, while other lines for the same problem, a flagged
  check or a skill not lit now show none. The naming box agrees: a checked naming is kept by its sig too
  (`tree.nmDone`, `nmDoneFor`, memory only), so that work's box shows its counts and "See your skills" (its results, no
  naming XP again) even after another problem's naming replaced `NM`; other lines for a problem already named keep the
  offer, and the box says naming them is just for practice (`nm-open-again`).
  On the tree the lit skills carry "◆ Just used" (`treeDecorate`, `usedOnTree`; none while the tree is the naming's
  picker); it goes with the strip. The switches are `usedSkills` in `src/tree-config.js` (`light: false` brings back the
  main skill alone); the words are the `us-` keys. Since step K the used skills also count toward finishing them
  (`progress.done.credit: 'used'`, below under `src/progress.js`; `'all'` brings back the problem's own skills only).
- `src/style.css`, `src/shell.html` – styles (light/dark CSS variables) and markup. The look is "Trail"
  (`docs/design-direction.md`, `docs/design-system.md`, the mockup `docs/design-mockups/c/`): a lavender desk, a white
  sheet, a night top bar, the go violet for the one filled action, green for follows, amber for "look again" only, pink
  for "you are here" only; Bricolage Grotesque for headings and names, Atkinson Hyperlegible Next for everything else
  (size-adjusted device fallbacks). Step R1 set its tokens and type (the last block of `src/style.css`); steps R2 to R9
  rebuild the screens. Step R2 set the controls (the "Trail, step R2" block of `src/style.css`; `docs/design-system.md`, "Buttons"): five written looks and no other (primary `.btn--primary`, secondary `.btn--ghost`, quiet link `.btn--quiet`, a choice, a disclosure), one selected and one "tried" style, hover / pressed / tap states. A new control takes one of the five classes; never style a button by its id. "Check my work" (`#btn-check`) is always `.btn--primary` and no script restyles it: `checkLook` in `src/app.js` outlines the tab's OTHER filled buttons while Check is on the page (marked `data-look-out`, filled again when Check goes). After a solve `checkRowNext` hides Check (`#work.is-solved`) and moves the filled "Next problem" (`#next-win`, or the session's `#ss-next-fb`) into `.check-row`, first, where Check was; the end note follows the check row, on screen and in the page (since step R3 `#feedback` is the last part of `#work`). On a phone the row's filled button is pinned to the bottom of the window. The calm sample (`calmSync`, `practice.calmSample` in `src/look-config.js`, the full page only): while a sample is on the sheet untouched, until the first Check or the first change to a line, `#work.is-calm` holds back "Delete step n", "+ Add a line", "Math keys", "More" and "What's next?", and "line n" in the verdict's heading is words; `test/calm-budget.json` `full` (14 controls, 110 words, Check in the window at 390 x 844 and 1366 x 768) is checked by `test/core.js` (`CORE_ONLY=calm-full`). The older browser checks run with it off (`NO_CALM` in `test/e2e.js`); `E2E_ONLY=controls` checks the looks, Check's fixed look, the states, the heading scale (h2 22, h3 18, h4 16 px; a sheet's own title 30), the icons by role (`StepCheckIcons.role`) and the calm sample. Until then the composition is the older one, the
  "Marked Work" layers at the end of `src/style.css` (scoped to `.page--app`; the stylesheet is shared with the teacher,
  pictures-dev and tree-explorer pages) and of `src/tree-explorer.css` (student mode only, `.te-student`). They change
  looks, never hooks. Step R3 rebuilt the practice sheet (the "Trail, step R3" block of `src/style.css`;
  `docs/design-system.md`, "The opening Practice view" and "The practice sheet"): the two main tabs are a pill switch
  in the top bar (`#view-tabs` is in the `<header>`); the session's box `#ss-box` has two forms (`data-form`, `ssForm` /
  `ssFormSync`): the "You are here" card at the opening (`openingNow()`: the sample the page opened with, not yet
  checked, cleared or left; part of `practice.calmSample`) and a one-row strip after; `#here` (`hereRender`: the open
  problem's main skill and "n of 3 on your own", never XP or a streak) and `#pick-panel` are the right column from
  62rem of room (floated; under the sheet on a phone); there is no left rail. At the opening `#work.is-opening` keeps
  Check my work off the page until a line changes (never restyle Check). `#feedback`, the coach's card, is the LAST
  part of `#work` in the page (the lines, the tools, the check row, `#help-panel`, then the card; the live region is
  never moved by script) and `src/app.js` `marginPlace()` only says where it is drawn: `#work.note-side` (the right
  column, level with its line: `--flag-y`; `--side-push` on `#view-practice` moves the right column's cards under it
  when the line is beside them; `--side-min` keeps the page as tall as the card; `.note-elbow` / `--conn-y` at the
  opening), `#work.note-under` (a narrow page: directly under its line, the row `.has-note` keeps `--note-h` of room;
  that room follows the card's height a frame or two late, and `marginRoom()` turns the browser's scroll anchoring off
  for that one change while the student is in the card: with something under the card as the anchor the page scrolled by
  the card's growth and the card jumped up by as much, so a math word's card left the screen. It stays on when the focus
  is elsewhere (a line under the card being typed keeps its place), when the card is above the window and when the width
  changed; `E2E_ONLY=gloss` and `E2E_ONLY=margin` check each),
  or neither (after the check row: finished work, a message, the opening on a narrow page). Long help ("What's next?",
  "See an example") is drawn into `#help-panel` (`helpHost()`; the core page keeps it in the feedback box). A press
  that changes what is above the pressed control holds that control's place itself (`ssFormSync`, `gdHold`), never
  the browser's scroll anchoring. Step R4 made the help one ladder per moment
  (`docs/design-system.md`, "The help ladder"): `ladderOnLine()` says the coach's ladder is on a flagged line; then
  `examplePress` goes to the ladder's example rung (`exampleOnLadder`: `requestHint(3, { noAI })`, or the rung opened
  and focused) and `nextQuiet` draws "What's next?" as a quiet link. A hint's node is known by its level
  (`data-fk="hint-" + level`, `data-level`), says its kind (`.hint-kind`, the `hint-kind-` strings) and is never folded
  while it is the newest (`coachTail`; `helpTakeOver` only closes the other panel); the fold names its rungs
  (`earlierWords`). The meter is `.ladder-row` (words, then `.ladder`). Hint 4's sentence is cut around the move's name
  from `t('guided')` itself (`guidedParts`, `guidedLine`). `helpCountsDue` shows `#help-counts` once; never change what
  counts there (`progress.done.help`). The coach's visual hint and an example's picture are laid out for their box
  (`vzSceneAt`, `exPicWidth`, `pmRedraw`). Steps R5 and R5b (`docs/design-system.md`, "Solved,
  finished and closing"): on the full page (`bandOn()`) finished work is a band right under the lines (`solvedBand`:
  the verdict `.solved-band`; `.band-meta` with the XP chip `.xp-chip` beside its label, made by `xpChipLine` from
  D2's own sentence, and the streak's line `#band-streak`; `bandPips`: "n of 3 for this skill", or, when the solve did
  not count, `state.treeNote.whyNot` (`given`, `help`, `guess`) as one kind sentence, `band-why-*`). The one filled
  Next is moved directly under it (`.band-next`; the core page keeps `checkRowNext`'s check-row place), and while it
  is there the session bar draws no `#ss-next`. `sheetOrder(solved)` moves `.sheet-tools`, `.check-row`,
  `#next-offer` and `#help-panel` after `#feedback` in `#work` while the work is solved and back when it is not: the
  card itself is never moved. `nextWinFocus` / `solvedLanding` hold where the page lands; on a phone `pinReach` sets
  `--pin-reach` on `.band-next` so its sticky button can stay at the window's bottom (`#work.is-pinned`, `pinSync`).
  `xpWords(Gn)` is the one place the XP sentences are made. A finished skill's block is `skillBlock` (`#skill-block`,
  also `.tree-note`; between the band and Next): `.skill-block__head` (the stamp, the heading `.tree-note__done`,
  `#skill-xp`), `.skill-block__open` buttons, `#ledger` (its last row `#ledger-total`), and last the save code's box
  (`saveBoxEl`: `#save-line.save-box`, `#save-line-code`, `#sb-copy`; `codeGroups` keeps each group whole; the core
  page keeps the one-line `saveLineEl`). The ledger's rows are `gameSolved`'s `parts`, recorded as each XP is earned
  (`earn`), plus `pre`: NEVER show an XP number that is not what `tree.meta.xp` grew by (`E2E_ONLY=win` compares them
  with `#hud-xp`). `foundRefit` lays "See what you found" out for the column it gets. The session's closing screen
  (`.ss-close__head`, the sentence of `SS.closing()` right under it, `#ss-close-progress` with the skill's pips,
  `#ss-code` as a card named `save-title` with the code in it (step Q4), `#ss-close` before `#ss-teacher`, and last, since
  step Q4, `#ss-practiced`, so the code and the filled button are in the first window at every size; `practicedMap`'s
  `role` draws the skill green with a tick or pink with the pin) shows no XP or streak number. Two more things are
  measured, never guessed: `headPlace` puts "Read the problem
  aloud" at the end of the head's row or under the problem (`#work.speak-under`), and `pinSync` says whether the
  phone's pinned button is really stuck to the window's bottom (`#work.is-pinned`: only then is the strip behind it
  drawn). `lookMirrorFit()` draws the look-again copy of a line
  behind its own text box (`look-line--mirror`), or under it when it can't line up (`look-line--below`). The header's
  "Your code" (`#code-toggle`, `#code-panel`, the `code-` keys) is the save code's home: shown once there is something to keep (XP or a skill done, `codeWorth`); not on the core page.
  `build.js` puts the stylesheets in the pages without their comments (`scripts/strip-css.js`, a tokenizer that leaves
  strings and `url()` alone; `test/build.js` part 5 checks the tokens are the same). `scripts/design-shots.js` shoots
  the review scenarios; `DESIGN_FONTS=<folder with the @fontsource packages unpacked>` serves the real faces.
- `src/pictures.js` – visual models (algebra tiles, term groups, number line, symbol
  chips, labeled shapes), all drawn from `StepCheck.terms()`. Tiles and term groups draw a number only as written: a
  term whose number comes from a product, a quotient or a power (3 · 4, −28 ÷ (−7), 2³, x · x, 6x/2) is refused
  (`worked-out`), and for tiles a group whose copies do (2 · 3(x + 1)); term groups keep a fraction written as its own
  numbers (x/2 is the chip (1/2)x) and a group waiting in parentheses as written. So neither picture at "What's next?"
  level 3 draws a worked-out number or answer (the Simplify review's measure M3); `nextPictureOf` in `src/app.js` also
  runs the leak guard on term groups, against the problem on the sheet even before its first Check (`sheetProblem()`). The number line scene still works numbers out: the page draws it only from plain
  numbers (`nlAsWritten`). UMD (`window.StepCheckPictures`),
  plain ES5. Scene functions and `targets()` (tap boxes) return plain data (tested in Node by
  `test/pictures.js`); only `draw()` and `mark()` touch the DOM (SVG via `createElementNS` +
  `textContent`; explore mode's `draw(..., {interactive: true})` adds an HTML frame the same way). `src/pictures-config.js`
  is the one config file for their limits; its `explore` section is the one place for explore mode's
  thresholds and switching rules (wait times, misses, quick-check limits, which picture comes next, whether
  parentheses are opened first) and its `mistakes` section for the picture cards for mistakes (V3: when a card shows,
  which picture for which slip and its fallback, the demo, the limit per problem); V4 adds `fading` (levels,
  templates, the moves between Watch, Finish and On your own) and `clicked` (what "did it click" needs). Never
  hard-code one in `src/explore.js`, `src/fading.js`, `src/clicked.js` or `src/app.js`. `src/pictures.css` holds their
  colors. On the student page through the explore panel (V2). `src/pictures-dev.html` + `src/pictures-dev.js` also build the hidden
  dev page `dist/pictures-dev.html` for review (noindex, linked from no page, not served;
  English chrome, picture labels from `src/strings.js`, `?lang=es` for Spanish).
- `src/explore.js` – the like-terms explore mode (V2): `eligible()` and a pure state machine
  `step(state, event) → { state, effects }` (plus `view()`, `teacherSummary()`). UMD
  (`window.StepCheckExplore`), plain ES5, no DOM, clock, storage or network. Every line it
  writes is checked with `StepCheck.check` first; no total is said before its line is on the
  sheet. Thresholds: the `explore` section of `src/pictures-config.js`. Tested by `test/explore.js`;
  the panel by `test/e2e.js`. Also `forMistake(checkResult, {config})` (V3): the picture card for a
  like-terms slip as plain data (which picture, the line before as written, the terms to outline, the
  caption key, the flip demo on other numbers, neither the student's written numbers nor their kind totals,
  that the engine vouches for; group-sign only) and `confirmFits(card, line)`; its switches are the
  `mistakes` section of `src/pictures-config.js`. A card never shows the corrected line, a kind's
  total or the answer: `test/explore.js` scans every word, label and DOM text of every card, EN and ES. V4 adds
  the flip phase: with `explore.eligible.parentheses: 'opens'` a line whose parentheses have +1 or −1 in front
  starts at "Open the frame", which writes the opened line (checked first).
- `src/fading.js` – "Like terms practice" (V4): `generate(levelId, seed, avoid)` makes a level's problem from the
  `fading` templates (anchors first), `worked(text)` plans the Watch lines (open the parentheses, group, one line
  per kind; each checked with `StepCheck.check`), and a pure `step(state, event)` decides the path (Watch → Finish
  with line 1 done → On your own; moves only on "Next problem"), plus `view()` and `teacherSummary()`. UMD
  (`window.StepCheckFading`), plain ES5, no DOM, clock, storage or network (the page picks the seed). A Finish line
  is never the answer and never puts a kind together; no Watch line is a kind total of a later problem at its
  level. Tested by `test/fading.js`.
- `src/clicked.js` – the "did it click" record of one visit (V4) for the teacher view: `inScope()`, `step()`,
  `whyDue()`, `summary()`. Keeps a practice id or "custom" / "path" and a hash, never problem text or work; the
  later-day check is the teacher's, on paper, from the hand-off card's "Recheck on paper another day" list (the app
  never remembers students between visits). Thresholds: the `clicked` section. UMD (`window.StepCheckClicked`), plain
  ES5. Tested by `test/clicked.js`.
- `src/tree-config.js` – the one config file for the skill tree tab (T1, the page's second tab, "Practice" / "Skill tree"):
  the switch for the short student names (`tree.shortNames`, step Q16), the grade bands only teachers read (`branchBands`, step Q14),
  the branch order (the explorer's regions follow it), the progress rules (T2), the check-up, the unlock check, the game
  layer. UMD (`window.StepCheckTreeConfig`), plain ES5. Part A: the tab is the explorer's student mode (below); the old
  canvas `src/tree.js` and `test/tree.js` were removed (nothing used them; their checks live on in `test/tree-explorer.js`
  and `test/e2e.js`). `src/app.js`'s skill-tree section mounts it (`treeMount`, switching tabs only hides and shows, so work
  is never lost), fills the drawer with the page's own panel (`renderTreeDetails`), adds its marks to each skill
  (`treeDecorate`) and the missions and today's quest as markers (`treeMarkers`), and keeps the English-only map review.
  Six improvements, Part 1: `game.xp.find` (the XP for a slip line found on the first tap), `progress.findCountsAsSolve`
  (false: a "Find the mistake" round never counts toward done) and `handoff.short` (the short teacher card: how often a
  mistake must come up to be named, how many are named, how many skills to recheck are named, and since Step Q15
  `unfinished`, the line for problems started and not finished). Part 2: the `review`
  section (the "Quick review": `minDays` 1, `count` 3, `laterDaySlots` 1, `xp` 2, `redo`, `minLines` 2, `preferLines` 3,
  `retries` 1, `levels`, `skipKinds`); never hard-code one of these in `src/review.js` or `src/app.js`.
- `src/tree-explorer.js`, `src/tree-explorer-config.js`, `src/tree-explorer.html`, `src/tree-explorer.css` – the skill tree
  explorer (`dist/tree-explorer.html`): a clickable audit mockup of a redesigned skill tree from the real map, everything
  open. Not the student app and linked from no page (noindex; the owner publishes it for teachers). `model(data)` (plain
  data: regions in the config's tiers, each branch's climb by same-branch depth then `order`, same-branch lines,
  cross-branch chips, roads from the cross-branch counts (main roads at `roads.main` links, else a region's strongest,
  ties by the branch order; none from Ground work) laid out with a lane wherever a road passes a tier, so no road crosses
  another or runs under a card), `light()` (a skill's needs and opens, a goal's `route()`, a problem's skills and the
  route under them, a standard's skills), the audit flags (`off-branch`, `mistake-not-listed`, the note
  `mistake-from-below`, `no-main-problem`), standards coverage, `filter()`, `search()` / `find()` (the student's
  "Find a skill", step Q11, below) and `searchNames()` (the audit page's own search, by names and ids), `miniMap()` ("What you just
  practiced"), `studentStates()` (labeled example progress through the real `src/progress.js` rules and `src/game.js`
  `path()`), `notesText()`, `parseHash()` (#map, #branch-…, #skill-…, #problem-…, #standard-…), and `mount(doc, data)`,
  the only DOM code. Notes live in memory and are copied only on request; nothing is stored or sent; no clock. Every number,
  tier, color token and state word is in `src/tree-explorer-config.js`. UMD (`window.StepCheckTreeExplorer`), plain ES5.
  Part A, student mode (the student page's tree tab; audit mode in `dist/tree-explorer.html` is unchanged and the student
  tab never shows it): `mount(doc, null, { mode: 'student', root, model, lang, t, states, details, decorate, markers, onShow,
  onSelect, start })`: the world map (each region's "n of m done", the rocket's "You are here" on the region of the skill
  being worked on or next on the path, mission and quest markers; on a phone a list from Ground work up), the climbs with
  chips, the drawer (the page's panel, then "Set as goal" and its route), search, coming soon behind its switch
  (`studentRegion()`), and hash links `#map`, `#branch-…`, `#skill-…` applied at once (`history.pushState`; a link opens the tree tab,
  Back to an entry with no tree link shows Practice, and a broken tree link is left alone). Every word is a `tx-` key (or an older tree key) in `src/strings.js`. The page
  builds the model in the browser with `pageData()` (no second copy of the map or the problems is inlined) and the states
  with `realStates()` (the visit's `src/progress.js` record, `src/game.js` `path()`). The api: `render`, `show(hash)`,
  `select(id)`, `focusSkill(id)`, `close`, `setModel` (language) and `pick({ onPick, used, usedText, picked })`, the hook a
  later caller (Part B) uses to open the tree as a skill picker (taps call onPick, "used again" chips, and `details(el, id)`
  fills the drawer while picking in place of the page's panel and the goal box; the picker UI is `src/app.js`'s).
  "What you just practiced" on the Practice tab (`renderStrip` in `src/app.js`, `#tree-strip`) draws `miniMap()` with the
  skill lit, its region and Part 1's strip words (and, since "Used skills light up", every skill the problem used).
  "Trail", step R7 (the tab's look; student mode only, the audit page is as it was): the student's view is drawn into
  one frame that stays (`#te-view` > one `section`, `te-map` or `te-branch`, with `.te-top` (the way back and the
  tools: the page's `tools()` node, then the search), `.te-zone` (a region's head, its note, the light note's slot)
  and `.te-body` (`.te-stage`, the drawer `#te-panel`)); `renderView` holds the section's height while it is drawn
  again, so the page never gets shorter for a moment (never rely on scroll anchoring: the browser checks turn it off).
  Step Q11: `find(M, text, max)` reads what a student types word by word → `{ ids, regions, near }`: each word against the
  names (long and short, both languages), the description, the region's name and the list of other words
  (`find.synonyms` in `src/tree-explorer-config.js`: `say` / `skills`, real ids or `#region`, one list for both languages), by the
  word itself, another form of it (a small stemmer for each language), its start, a longer relative or one letter off;
  math by its shape ("2x+3=11"). `near: true` means no skill has every word, and the ids are only the closest ones: the
  box says so (`tx-search-near`), and Enter then goes to the first of them and opens nothing. `search()` is `find().ids`,
  empty when only near. Every weight and limit is in `find`. `test/tree-explorer.js` holds the table of real searches (115
  English, 112 Spanish: each must show its skill among the first three) and fails for a line of the list that is not needed:
  add a search to the table before adding a word to the list. Under 600 px tall and 1000 px wide the student's drawer
  covers the window (`src/tree-explorer.css`: only the Close row sticks) and is a dialog while it does (`coversAll`,
  `drawerRole`, `drawerTab` in `mount`: Tab goes round inside it). "Line 1" in the note and the lines of a worked example take a
  44 px tap through a see-through `::before` (`.go-line`, `.lost-line` in `src/style.css`). Tested by `test/e2e.js`
  (`E2E_ONLY=access`).
  The world map is tier rows of cards at every width (`studentMap`, `studentCard`: `.te-tier.te-trail` with an `h4`,
  `button.te-card[data-unit][data-state]`, its bar, count and chips; no roads and no second list for phones), a
  skill is `studentNode` (`.te-node` > `button.te-skill.tree-node` with `.te-skill__disc`, `__name`, `__state`,
  `__flags`, `__marks`; then `div.te-needs`, "Needs:" once and one list, shown on a one-column climb only and the
  button's `aria-describedby` at every width), a climb lists its first row at the TOP (one direction, down from "Start
  here"; the audit page keeps its rows from the bottom up), its rows are groups named "Row n" (for a screen reader
  only) beside the trail's rail, and the arrow keys go to the card drawn right above or below. A pick lights its direct
  needs and openings only (`light(M, 'pick', id)`; the audit page's `'skill'` is everything under and over), and
  `drawLinks` draws one link each through the empty bands and column gaps (never over a card, a word or a flag;
  `te-line--walked` / `--here` / `--ahead`); the marks go when the drawer closes, a goal's route stays until cleared.
  The drawer beside the climb: `fitDrawer` (as tall as the room to the window's end or the climb's), `placePick` (its
  title and button and the picked card in the window), `keepCard` (a card keeps its place while the climb is drawn
  again). `fitNames` cuts a long name between words (`student.nameLines`), never two the same in a region; the words
  cut stay in the DOM for a screen reader. Plain data for all of it, tested in Node: `regionState()` (done, open or
  locked; here), `nearCount()` (a locked skill one step away), `wayIn()` (what opens a locked region, and the skill to
  start with: its header's line), `trail()` and `trailLead()` (the rail: walked, here, ahead), `linkState()`,
  `firstOf()`, `realStates()`'s `here` and `calm` from the page; the ONE chip a region card shows (a done region always
  "Done", with one line more under it: `doneLine`) and the ONE flag and mark a skill card shows follow the `student`
  section of `src/tree-explorer-config.js` (`chips`, `doneLine`, `flags`, `marks`, `pageFlags`, `pageMarks`: never
  hard-code an order in `src/tree-explorer.js` or `src/app.js`). Its styles are the last section
  of `src/tree-explorer.css` ("the student's Skill tree tab"): the page's tokens, layout by the page's column
  (`@container app`, in rem). `src/app.js`: the "You are here" strip over the map (`#tree-you` in `src/shell.html`:
  `#tree-hud` filled by `renderGame` with the rocket, `#you-skill`, the chips, today's quest as the disclosure
  `#tree-quest` and the near goal `#hud-rocket-next`; `#ss-tree`, the session's box with the tab's one filled button;
  `#tree-you-checkup`, where `renderQuick` draws the quick check-up's resting button through `youCheckupSlot` (its
  card `#tree-diag` shows only while a check-up screen is open; the full check-up keeps its resting card);
  `#tree-you-path`, "Next on your path: <skill>" as the one button `#you-next`), the Regents card
  `#tree-ready` under the map ("Regents ready", `rgEntry`'s button and switches), "What the marks mean" in the
  sheet's top row (`treeLegendBox`, mounted through `tools`), and the drawer's order in `renderTreeDetails` (the
  skill's sentence first, `#tree-marks`, "To finish this skill:" and the list `.tree-checks` of `.tree-check` items
  (`data-todo` own / varied / spaced / explain: the done rule as things to do), the words' meaning behind
  `details.tree-key`). `youNow()` in `src/app.js` is the ONE answer to "where is the student" (the running session's
  skill; the check-up's first starting point not done; the skill last worked on this visit, `tree.worked`, while open;
  the first on the path): the strip, the map, `ssTarget`, `questNow` (asked for before the map is drawn), `nextNow`
  (`src/game.js` `nextUp`) and Practice's cards (`hereRender`, and the session card's `ssKicker`) all read it; never work it out a second time. With nothing
  this visit to show it (`sure` false: a blank first visit, right after a save code) they say "Start here today" in the
  calm look, never the pink "You are here". `rocketSvg` draws built parts solid, the next as a dashed outline and
  nothing else (`ROCKET_PARTS`, 100 x 100 units; its colors are in `src/tree-explorer.css`). Tested by
  `test/tree-explorer.js` and `test/e2e.js` (`E2E_ONLY=tree-review`: each fix of the design review; `E2E_ONLY=tree-trail`:
  the strip, the map from 320 to 1440 px, the rail, the cards, links for the pick only, the columns kept when the
  drawer opens, the drawer, the Regents card, a phone's words, Spanish, Extra large text, wide letter spacing with a
  very long name, dark, forced colors, reduced motion, nothing stored or sent). `docs/design-system.md`, "The skill
  tree tab", has the rules.
- `scripts/tree-explorer-data.js` – builds the explorer's one data blob from the real files (read only): the map, Spanish
  names, branch names, every bank and pool problem with its skills and planted mistake (a hand-written problem's is the
  one the engine names on its sample, worked out here so the page needs no math.js), the catalog labels, per-skill counts
  of check-up items, worked examples and warm-ups, `typedSkillIds`, `docs/content-report.md`'s "Dropped" reasons and
  extensions, and `data/nys-algebra1-standards.json` (the 51 Algebra I standards, scope notes, the A.REI.4b methods).
  `scripts/tree-audit.js` writes `docs/tree-audit.md` from the same model (per branch, per standard, every flag, coming
  soon, odd links); `scripts/check-skills.js` fails while it is out of date (run `node scripts/tree-audit.js`).
  Tested by `test/tree-explorer.js` (in `npm test`) and `test/e2e.js` (`E2E_ONLY=explorer` runs those checks alone).
- `src/progress.js` – progress on the skill tree for one visit (T2): `catalog()` (which skills can be finished now;
  the rest are "coming soon" and never block), a pure `step(cat, state, ev)` (solved, flagged, help, explained, the
  tutor's unlock and relock, mark-done), `status()` (locked, open, working on it, done, ready for a refresh, coming
  soon), `view()` and `tutor()`. Keeps ids, problem keys (a practice id or a hash), counts and dates, never problem text,
  work or explanations; memory only. Its rules (the done rule, what counts as help, the refresh glow) are the
  `progress` section of `src/tree-config.js`. UMD (`window.StepCheckProgress`), plain ES5. `src/app.js` feeds it from
  the Practice tab (`noteHelp`, `progressCheck`, the explanation; the sample the page opens with is not help) and opens
  a skill's problems from the tree ("Practice this skill"; none left: "Your own" with an example). The tutor view
  (English only) shows gaps and help and can unlock a skill for the visit. Tested by `test/progress.js`.
  Step C1, what counts toward done: (item 1) `progress.answerOnlyCounts` (false; true is the counting before it, exactly:
  `test/progress.js` compares a record of the old code): the answer alone on a problem with steps goes to `helped` and
  `answerOnly`, never `clean`, and a `work-shown` event counts it as a solve; it neither clears nor feeds the stuck guard.
  (item 2) The miss rule, for a skill whose every counting problem a guess can answer (`rowRule`, `rowNow`, `firsts`:
  problem keys, right or missed, memory only, never in the save code): meaning questions need `interpret.firstTryRight` 5
  of the last `window` 7 first tries, one-word questions `done.problems` in a row with `guess.reason` (the word and its
  first reason together; a first reason that does not fit sends `missed`); `guessable(cat, state, id, { seen })` says where
  it stands (left, back, wait, over): with every question used, one missed question comes back after `comeBack.after` 5
  other problems. A skill with both kinds and no naming (func-compare, func-graph-story) needs `guess.worked` 1 solve a
  guess can't give. `test/progress.js` works out the chances on the real questions and prints them: a guesser under 5%, a
  student right 80% of the time over 85%; `stat-scatter-association` can't meet both and is listed there. (item 3) The
  explanation is a step named on the tree (`identifyCountsAsExplained` true, an `explained` event with `named: true`);
  the free-text box never counts (`done.explanation.written` false), and a skill whose problems never offer naming
  (`done.explanation.noNaming`, which `nmOffered` reads too) needs none. The older rule in full is the four switches in
  the comment of `src/tree-config.js`. A done skill never goes back.
  Step C2, a later day (`progress.done.laterDay`, true): a skill that meets the rule in one visit is `'today'` ("Done today.
  Check again another day."), kept as `done` with `again: true` and the day (`doneOn`); from the next day it is `'refresh'`
  (`view().again`, and `againNow`: the panel says what is left), and one solve with no help on a later day (`solvedOn`), or a
  `reviewed` event that is right, takes `again` away: `'done'`, for good. `isDone(status)` is the one test for "done
  whatever the day" (`today`, `refresh`, `done`): use it, never `=== 'done'`. A skill done today opens the skills over it
  and pays its XP then. The check-up, the unlock check, the tutor and a version 1 save code set no `again`. False: the
  older rule exactly (`test/progress.js` compares a fingerprint of the older code's record, event for event).
  Credit (step K, `progress.done.credit`): `'used'` (the default) counts a solve, and the step explained after it, for
  the skills the problem lists and the step skills the page sends (`used`: `src/steps.js` `skillsUsed` on the student's
  own correct lines, the set "What you just practiced" lights, never a step it wasn't sure of); `'all'` the listed
  skills only, `'main'` the first. The same help rule (a solve with help counts for none), problem key and done rule;
  attempts, flagged checks and help events stay with the listed skills. Locked and coming-soon step skills keep the work
  and finish only once open, as a listed skill does. While "Which skills did you use?" is offered and not done
  (`usHold` in `src/app.js`), the page holds the step skills (`tree.usHeld` by problem key, memory only) and sends them
  as a `'used'` event (counted as the solve was, varied against the move before it, `prevMove`) when the student checks
  the naming, presses "Show the skills it used", or moves on to another problem (`usLeave`; that problem's naming then
  ends like a reveal; a naming the student opened and left keeps them waiting for it). Until then nothing on the page
  differs from `'all'` (`test/e2e.js` section 4u, `E2E_ONLY=usedcredit`).
  Algebra 1 plan, Part 2: (item 1) a pure `handoff(cat, state, extra, {today, config})` beside `tutor()` gives the
  teacher hand-off card as data (one row per node touched this visit: solved alone, with help, the mistakes that
  came up and how many were fixed alone, the deepest hint rung, full solutions, flags and one suggested teacher move
  from the `handoff` table of `src/tree-config.js`; `recheck`, the skills done today, for the teacher's paper check
  another day); the page shows it behind "Card for your teacher" in the session summary and always in the tutor view
  (English, memory only). The card behind "Card for your teacher" stays short: `handoff().short` gives at most five items
  (`unfinished`, the problems checked and not finished with the mistake most of them had, "Started, not finished: n", first
  when there are any and in one item with finished alone and with help (Step Q15: `extra.unfinished`, one `{ skill,
  mistakes }` per such problem, from `hoExtra` in `src/app.js` and its `HP` record; `handoff.short.unfinished`: `last`
  names the mistakes named only when nothing else came up); `exit`, the exit question's result, a slot "Today's session" fills through
  `extra.exit`; `focus`, the one skill that most needs the teacher with its move, the top flagged row or else the
  check-up's first Start here skill; mistakes that came up twice or more; the first skills to recheck; the numbers are
  `handoff.short` in `src/tree-config.js`), and `hoCard` puts the rows by skill, the full check-up row and the line to
  copy under "Details", a native `<details>` that starts closed. A row is short lines with bold labels (`hoRowLines`,
  `hoRowFacts`: "Solved:", "Came up:", "Help used:", "Try:"), never one run-on line. A new feature adds at most one clause under Details;
  full rows go only in the tutor view (`hoCard({ full: true })`). `test/e2e.js` `E2E_ONLY=handoff` checks it at 320 px.
  (item 3) The done rule also needs one clean solve that is *varied* (from the mixed set of
  "Which move comes first?", or a first move unlike the one of the last problem solved, any skill:
  `StepCheckWhich.firstMoveOf`, the student's move else the problem's own from the "What's next?" plan, so every bank
  problem has one and all 141 skills can be done by practice, which `test/progress.js` walks) and one that is
  *spaced* (after `spaced.others` problems of other skills since the skill's latest check of any of its problems); the
  node panel reads "{n} of {need} on your own · {m} mixed · {k} later in this visit". A new `attempt` event on a
  problem's first check feeds the wheel-spinning guard (`progress.stuck`: `attempts` problems tried, or
  `fullSolutions` problems with hint 5, since the last clean solve): a stuck skill is never a status or a lockout; the path, the quest and
  "next on your path" skip it (`GM.path`'s `isStuck`), the node panel offers `suggest()`'s prerequisite and sibling
  (both marked on the tree), the coach box offers the warm-up first, and the teacher card flags it. A clean solve
  clears it. The save code and `snapshot()` are unchanged.
  Naming the skills (Part B): a `named` event (`id`, `result`: match / close / different / notsure, `scope`, `key`,
  `step`, and for different `picked`, `move`, `seen`, ids only) counts "Named it on your own" per node for the visit
  (`view().named`, a close pick half; once per key and step); with `progress.identifyCountsAsExplained` (true since step C1) a
  step's match is the done rule's explanation, for the skills of that problem; a named node's hand-off row carries `named`
  (the counts and the different picks as id pairs). `src/game.js` `namedXp(meta, comparisons, given)`: `game.xp.named`
  per match, `game.xp.namedClose` per close pick, at most `game.namedCap` per problem. The save code is unchanged.
  Six improvements, Part 2: a `reviewed` event (`id`, `ok`, `today`; the "Quick review") on a done skill only: ok makes
  it fresh today and clears "ready for a refresh", not ok sets "ready for a refresh" (the day it was last fresh stays);
  done never goes back and nothing else in the record moves. `handoff()` takes `extra.exit` (the short card's item 2)
  and `extra.recheck` (ids put in front of "Recheck on paper another day"), both from "Today's session". The save code
  is unchanged (it already carried freshness).
- `src/diagnostic.js` – the check-up (T3) in the tree tab: `plan()` (one non-word practice problem for each skill that
  can be finished now and has a plain problem or a check-up item a guess can't answer: 125 of the 141; a question a guess can answer is never asked: `guessKinds` in
  the config (the classify kind, an association asked alone, a meaning question, a graph pick by letter or by f or g)
  and `guessable()`, which reads the engine's `guessAs`), `next()` (the question
  that splits the undecided skills best), `answer()` (right: it and
  its direct prerequisites known, then one easy probe question in that branch whose right answer credits the rest under
  it and whose miss leaves them to be asked; "not yet": it and everything over it not yet: Part 2, item 3b, the `credit`
  part of the config; `confirm: false` brings back the older whole-closure rule), `result()`. At most 17 questions, about 10
  minutes (the `diagnostic` section of `src/tree-config.js`); a skill it doesn't reach is never marked done. The page
  checks the typed final answer with `StepCheck.check` (finished = knows), never shows a verdict, and marks the known
  skills done with source 'diagnostic'. Ids and true / false only; memory only. UMD (`window.StepCheckDiagnostic`),
  plain ES5. Tested by `test/diagnostic.js`.
- Step N, the quick check-up (the default, `diagnostic.mode: 'quick'`; 'full' is the check-up above, unchanged, behind
  "Full check-up" in the tutor view): `src/diagnostic.js` `quick` (`plan`, `init`, `act`, `result`, `minutes`, `route`).
  One card per skill along short chains (`diagnostic.quick.spine`, each skill a prerequisite of the next; `branches`,
  `entry`, `perBranch`): an easy warm-up card, then the entry about the middle; "I can do this" opens one typed question
  (`StepCheck.check`: finished = right); a first miss asks a second item at the same level, a second miss marks only that
  skill "not yet" and steps down once; "Not sure" / "New to me" step down a card; at the bottom "Want to try one
  anyway?" (Yes / Skip) after "Not sure" (step Q9, below). Credit in quick mode: the skill asked; the level below only after a second right answer
  confirms it (higher in the chain, a gate question or a probe). A gate question (no card) asks about the prerequisite
  that keeps a Start here skill locked, unless a Start here from an earlier region sits under it. `result()` gives what
  to mark done and `startHere` (never locked; a locked skill missed or rated moves to the nearest open skill under it
  that is not done: not under a done skill first, then its own branch, then fewest links, `diagnostic.quick.start`
  `{ rule: 'near', sameBranch: true }`, `'low'` the older lowest-on-the-route rule, the owner's decision 7 of December
  2026; the list lowest first; the done screen's `#qc-why` names the region a moved start leads to, `qc-why-under`). At most 6 questions and 10 cards; region checks
  (`diagnostic.region`) run the same rules on one region's chain. `src/app.js` (`renderQuick`, `qc…`) shows the cards in
  `#tree-diag`, the shared line `qc-end` ("Got it. We try a little of each topic.", under the topic's name) at every region's end, the done screen ("Your
  starting point: {skill}", then one sentence on why, `#qc-why` over "Start today's session" since the six improvements' Part 2, "Card for your teacher" before
  any problem, Keep going), `tree.startHere` (memory only, at most 3 shown, on the tree
  and first on the path via `game.path`'s fifth argument, "You are here" follows it; emptied by a save code), the region
  check's quiet offer in a region's header (`tree-explorer.js` `regionNote` / `onRegionTap`: only after a world-map tap,
  once a visit, "Not now") and "Check this region" in the region's header (`#qc-region-go`, feel review 4.10; no longer in the
  skill's drawer). The hand-off card's check-up row is `src/progress.js`
  `handoff().checkup`. `test/quick-sim.js` holds the simulation (settings A to E); `scripts/quick-checkup-sim.js` prints
  their tables; `test/diagnostic.js` checks the bars (the misses it allows are listed in it and in the PR).
  Step Q9 (asks less, places better, shows gaps):
  (1) "New to me" at the bottom of a chain ends the region with nothing more asked, and two of them in a row end the check-up (`quick.endAfterNew` 2: the easiest skill every region left needs is new too; 0 is off; "Not sure" and Skip never end it);
  (2) "Want to try one anyway?" comes after "Not sure" only, and not again after one Skip (`quick.anyway` `'until-skip'`);
  (3) a skill asked and missed is never credited from another answer (`qInfer`);
  (4) with nothing left to start on under what was asked, `result().above` is the open skill one step over the highest one answered right in the chain walked furthest (reason `above`: the starting point only, never marked done, never "Needs you most" on the teacher's card);
  (5) `result().missed` is every skill asked and missed that is not a starting point (gate and probe questions too): the done screen names at most `quick.maxMissed` open ones of `quick.missedUnit` (`#qc-also`), the tree marks each open one (`.tree-node__gap`, `qcGaps`, `tree.qcMissed`, memory only), the hand-off card's check-up row lists them all (`handoff().checkup.missed`);
  (6) the line over the card is `qcLine` (a new topic with its name, a gate or probe question, after a typed answer, else "Take your time."), never a verdict;
  (7) `quick.along` is the pin's place (what is answered, not what is shown).
  An answer that can't be read gets the amber field (`aria-invalid`, `.field-error`); a question of whole numbers has a
  whole number in its box (`answerLike.int`), an inequality all four signs in its first keys (`keyboard.checkupIneq`,
  by `StepCheckSteps.answerKind`). The accuracy bars were not lowered, and without "Want to try one anyway?" a student
  who says too little of themselves would start 1.7 levels too low instead of 1.0, so that question stays. Tested by
  `test/diagnostic.js` and `E2E_ONLY=quick` (`quickQ9`).
  The language button on a question (step Q14's last look): `renderTreeRest` leaves a question on screen as it is, except when
  the page's language is no longer the one it was drawn in (`tree.diagLang`, set by `renderQuick` and `renderDiagFull`): then
  `checkupTurn` draws the same question again with what was typed and the focus kept, nothing checked, no card counted (the
  quick, the region and the full check-up, also when the switch was pressed on Practice). `treeTurn` keeps an unlock
  question's typed text the same way. A note under an answer box is a key or `{ say }`, a function, never ready words. Each
  renderer names `#tree-diag` (`qc-aria`, `diag-aria`). Tested by `test/e2e.js` `langQuestionChecks` (`E2E_ONLY=lang-question`).
- The opening check-up and practice on open skills (branch `step-open-checkup`; the owner's decisions of December 20,
  2026, which reverse the November 2026 rule that the check-up is optional and never the way in). (1) `diagnostic.openOnLoad`
  in `src/tree-config.js` (true; false brings back the older start): on the full page (core off; the core page, version 1,
  opens as it did) a fresh load opens on the quick check-up's first card on the Skill tree tab, in focus mode, with no
  history entry (`showView`'s `noHistory`), the focus on one heading `#qc-open-title` (h3: `qc-title` and `qc-open-why`,
  "Welcome! Let’s find where you start."; the card's own heading is an h4 under it, "Can you do this?" an h5). No skip:
  while it runs (`qcOpenHolds`) the tabs are away (`.page.is-opening`), `showView('practice')` returns, and it has no
  "Stop for now"; its done screen is the usual one ("Your starting point: …", "Start today's session"). The first card's
  foot is "I have a save code" (`qcOpenFoot`, `OPEN.code`): the tree's save box logic, now `saveLoadBox` (the tree's box
  and this one), and `loadCode(text, 'open')`: a code that does not read gets the box's own kind line (`#qc-open-note`),
  one that loads ends the check-up (`qcOpenEnd('code')`) and shows the world map under "Welcome back" (step Q4, below). `diagnostic.openSkip` (`set`, `p`,
  `skill`, `standard`: a teacher's link that chooses problems, as query keys) skips it; `?unit=`, `?class=`, `?lang=`,
  `?teacher=1` and a tree hash link do not. `OPEN` (state null / 'open' / 'code' / 'finished') is memory only: never
  again this visit, again after a reload. Quick mode only (`qcMode() === 'quick'`). `qcOpenInit` runs in `boot` after
  `openTreeLink`; it builds the quick plan on load (about half a second of the page's start on this machine).
  (2) The check-up does not feel like a standardized test: no count or minutes (`qcDots`: step R6's trail, a pin walking
  toward a flag, `aria-hidden`, with no word or number in it, and one quiet `qc-dots-` line for a screen reader;
  `#qc-count` keeps the id, with `data-at` and `data-card` for the checks), "Try this one"
  (`qc-turn`), `qc-prompt` and the box "Your answer" (`qc-answer-aria`; the full check-up and the unlock check keep their
  `diag-` words), `qc-optional-note` and `qc-region-offer` without minutes, and no asking steps or proof
  (`src/steps-config.js` `asking.where: ['word']`, `asking.proof.on: false`; word problems keep theirs).
  (3) `progress.practiceOpenOnly` (true; false brings back the older picker): on the full page practice comes only from
  skills open on the tree (`skillOpenNow`: open, working, done, refresh; `problemOpen` by the main skill): `topicList`
  (non-link) filters, `openTopics` drops a kind with none open (the picker then opens on another kind, step Q1 below),
  `#pk-waiting` (`pk-waiting`, `pk-waiting-none`) says more open later, `walkList` never walks a locked skill and
  `nextProblem` goes to the path (step Q1), `practiceSkill` on a locked skill selects it on the tree, `fmOffered`, `whichOffered` /
  `whichUnlocked` (`whichClosedSkill`, `wm-locked-tree`), `pathOffered` / `pathLevelsOpen` (the path's levels when it
  starts), `exploreEligible` and the Regents set's items (`rgPreview`, so "Mix in every topic" never pulls a locked skill)
  follow it; `pickerFresh` draws the picker again when the open skills change (Practice's tab, a skill finished). A
  teacher's link, "My own problem", "Check my work" and the opening sample on the sheet are as before. Tested by
  `test/e2e.js` `E2E_ONLY=open-checkup` and `E2E_ONLY=open-only`; every older browser check runs with both off
  (`NO_OPEN_CHECKUP`, `NO_OPEN_ONLY`, chained like `NO_ASKING`, through `openOptOuts` in every page opener and in
  `test/core.js`'s; `{ openCheckup: true }` / `E2E_OPEN_CHECKUP=1`, `{ openOnly: true }` / `E2E_OPEN_ONLY=1` turn them on;
  `scripts/coach-eval.js` turns `openOnLoad` off for its own visits, which start on "My own problem").
  `test/asking.js` checks the asking rules on the older switches and the shipped ones; `test/diagnostic.js` lists the quick
  start's false credit with noise (2.1%, the proof off) with the known misses. `docs/privacy/privacy-review.md` has its
  paragraph; `docs/screen-reader-checklist.md` starts with flow 0.
  "Trail", step R6 (`docs/design-system.md`, "The check-up, the first run and the session"): while the check-up or a
  session has the page there is one centred column of 46rem (`#tree-diag.qc--run`; `.page.is-session`, toggled by
  `ssRender`), and on a phone a session's words start 16 px from the edge, as the sheet's do. The trail is the ONE
  progress component: `qcDots` / `QC_TRAIL` (the check-up's scene, never a number), `ssLine` with `trailMark` (a session:
  a stop per practice problem, the pin on the one being done) and `#rg-trail` (a Regents set: no colour or word on how a
  question went). The card's three answers (`qcChoice`) are drawn the same, none filled: never tint or fill one of them,
  and never add a number, a count, minutes or a verdict to a check-up screen. `qcFigs` lays a figure out for its column
  (`givenScenes`' `maxHeight`: 40% of the window, about a third with extra large text, a quarter on a phone); `qcLand`,
  `ssLand`, `noteBetween` and `solvedLanding` decide where the page lands with `topCover()` (the bar or the trail at the window's top) and
  `footCover()` (the pinned Check): use those in any new landing, and `stickSync()` (`--stick-top`, the root's
  `scroll-padding-top`) after drawing something that sticks. The session's bar is one row (`ssHeadRun`, `#ss-bar`: the
  heading, the trail, "Stop for now"); what a step says about its problem goes in `#ss-notes` at the top of the sheet,
  never in the bar. "Card for your teacher" is not on the page while a session runs (`hoSessionPart`): it is on the
  closing screen, and back under the work once the session is stopped. The lesson draws the picture its idea names
  (`ssIdeaModel`, `IDEA_WORDS`; in the example, else `ssIdeaPicture` beside the idea), always through the leak guard
  against every problem of the session. `E2E_ONLY=trail` runs its checks.
  After R6's review: `qcGuard` / `qcPress` (one press answers one card: `diagnostic.quick.pressGuardMs`; give every new
  check-up button its handler through `qcPress`), the two lines over every card and `qcHold` (the answers stay in one
  place: never put anything of its own height over the card), `s.warm` decides the quiet line of "I can do this";
  `quietStart` / `quietReady` (no coach's card before the student's own first Check on a Finish problem, no "One step per
  line" on the last question); `marginRow` gives a line only while it is on the page; `landClean(must)` after any
  landing in a session (nothing cut by the bar or the pinned Check); `#work.is-exit-open` (Check not pinned on the last
  question); `ssExitSolved` (the last question's line and "Finish today's session" in the green band). A given graph
  (`givenGraph`, the engine's `named` points and `graph.window.named`) numbers every line and marks only points the
  problem's words name; `numberLine`'s `lesson`. The session's and the check-up's walk is checked and photographed with NO
  opt-out: `E2E_ONLY=shipped` (part of `trail`), `checkup-…` / `session-…` of `scripts/design-shots.js`.
- "Trail", step R8 (`docs/design-system.md`, "The other ways to practice"): Find the mistake, "Which move comes first?",
  Regents practice, My own problem, Like terms practice and a word problem's asking steps share one frame, `src/app.js`'s
  section "one frame for the other ways to practice". Build every screen of theirs from its parts and never from boxes of
  its own: `modeHead` (the label naming the way, the one title; `links`: small quiet links at the end of the name's row), `modeChoice` (the one choice list: `is-tried` calm with
  "Not this one", `is-right` green with "Yes", the same two words in every way; `is-picked` for "Like the real day"), `modeNote` (yes, again, hint,
  note), `modeYours`, `modeActs` (one row, the filled button first). `modePlace()` puts the card in the practice sheet's
  place (`#view-practice[data-way]`: `find`, `which`, `custom`, `path`, `regents`) and joins it to the sheet when the work
  goes on there; every part starts at `--text-edge`. Landings go through `modeLand(from, to, { top, lead })` or
  `modeLandFit(firsts, lasts, { next })`, the first pair that fits (never the browser's scroll; `landClean` after it), and it
  calls `modeTurn()`: for `diagnostic.quick.pressGuardMs` after a step changes, nothing on the page takes the pointer
  (`html.is-turning`: the footer's folds and the text boxes too), so a double press never answers the step it opened. A new step that
  does not land has to call `modeTurn()` itself. `rgWayPlace` moves a Regents question's credit and "Next question" (one
  block) under the green band after a solve; `ownNoSheet()` keeps the whole sheet, its tools and Check away on My own
  problem until a problem is in use (step Q13). A session's Start stays outlined while a way has the tab (`checkLook`). The review's rules: an end says only what the student did (`src/which.js` `tally`,
  `mixedLeft`; the green closing words only when every equation was picked and solved); one "Next problem", after a solve,
  and "Skip this problem" (`.mode__skip`) before it; My own problem's form is away behind "Change the problem" once a problem
  is in use (`#own-form`, `ownChange`, `ownKeep`), its steps box behind `#own-steps`; Find the mistake's keys wait behind
  "Math keys" (`FMS.keysShown`, folded at each round). A check that types into `#custom-problem` or presses Check goes through
  `patchCheckPress` (`test/e2e.js`). `E2E_ONLY=frame-press` reads the page right after each press in all six modes (a part
  alone: `E2E_PART="Like terms"`). `E2E_ONLY=frame` walks every
  way with no opt-out; `find-…`, `which-…`, `regents-…`, `own-…`, `path-…` and `ask-…` of `scripts/design-shots.js`.
- Step Q13, Find the mistake, "Which move comes first?" and My own problem (`docs/quality-audit.md` teacher-persona-2 and
  -3, other-modes-6, -7, -8, -11). **Ways in:** `fmGiven(id)` is true for a skill of a teacher's link that chooses problems
  (`?skill=`, `?standard=`, `?set=`, `?find=`) and, with the teacher view on, for every skill; `src/find.js`
  `offered(status, solves, { given })` then opens its rounds while it is locked. Nothing else does. `?find=<skill>`
  (`src/links.js` kind `find`, the last kind when a link has several; `linkFindOn()`) opens the page on a round at once, with no check-up
  (`diagnostic.openSkip`); a skill with no round gives the usual `#link-none` line. `#link-copy-find` in the teacher view
  copies one, the Teacher app's link maker has the kind "Find the mistake, on one skill" (`#lk-find`), and no address the app
  writes holds `teacher=1`. Opening the topic keeps the teacher view on; the next problem turns it off as always.
  **The list:** `find.listFirst` (6) skills in `FM.order`'s order (the link's, practiced this visit, working on it, ready
  for a refresh, done), the rest by region behind "More skills" (`#find-more`, `FMS.listOpen`) with the tree's search from
  `find.searchFrom` skills on (`FMS.listTyped`, memory only); with none offered it names one open skill that has rounds
  and `find.nameNext` more. **The round:** `#find-msg` stands right under `#find-step` when it is about the question on
  screen, over it when it is about the step just done (`FM_GOOD`); `#find-say-skip` passes the own-words step
  (event `skip`; the tutor row says "skipped"); the end names the move once (`#find-move`). **Projector:**
  `.is-projector` in `src/style.css` takes away everything beside `#find` by where it stands and sets every size from
  `--pj` (2rem at least). **Which move:** `#wm-go-<item>` ("Next equation", the next one not sorted; "Finish the sort"
  after the tenth opens the end, `WMS.ended`), filled when the pick works and outlined after "Not this one";
  `which.reasonAfter` (`['legal', 'none']`) asks the reason only after a pick that is not the recommended one (`askReason`).
  **My own problem:** until a problem is in use there is one text box and one filled button (`#own-use`), the can't-read
  note right under the row, and `#own-steps` a quiet button. With the steps box open (`ownWhole()`) the form's photo is of
  the whole page: `transcribePrompt(true)` reads it, the problem waits as "Is this your problem?", the steps go in
  `#own-work` after what is typed there, and `#own-work-note` asks to check them (`ownStepsSay` names the hard ones). Checks: `E2E_ONLY=find` (part G), `own`, `links`, `small`
  (the projector's font sizes) and the "Which move" section of the whole run.
- Step Q1, no dead ends in the first ten minutes (`docs/quality-audit.md` states-feedback-1, first-run-3, first-run-10,
  states-feedback-6, other-modes-3, other-modes-9, student-persona-12; all in `src/app.js` unless said). Rules: Next
  always goes somewhere, Check never writes a line for the student, and the focus is where the next key press belongs.
  (1) Next: with no open problem of its kind left (the opening sample), or every problem of the skill done,
  `nextProblem` calls `pathOpen(key)`: `pathNext1()` (the skill `youNow()` names, then `gamePath()`, then any open one;
  its problem from `skillProblem(id, {plain, skip})`, which `practiceSkill` uses too: a plain problem before a story
  while the skill has no solve yet), opened by `coreOpen(id, { went })`. `state.went` is the one line `#went-note` under
  the problem (`pk-went`, `pk-went-on`), part of line 1's description, gone with the next new work. `pickTopic()` is the
  kind of problem the PICKER shows, never the one on the sheet (`state.topic`): use it for anything drawn in the picker;
  `selectProblem(id, topic)` moves the sheet. A kind with only pool problems open shows its first `picker.poolFirst`.
  (2) The grid: `gdAsk()` runs before anything else in `runCheck`: points no line has yet get `gd-unwritten…` in the
  grid's status, as the description of "Write this line", which takes the focus; nothing is checked and no try is counted.
  With lines on the sheet it is said once for the same points (`grid.askAgainMs` guards the double click). A table told in
  words is drawn: `tableIn(text)` and `textTable(T, opts)` in `src/visuals.js` (the numbers as the problem writes them),
  `gdTable` on Practice, `gdGivenFigs` in the check-up.
  (3) A check-up question's focus is in `#qc-answer`, whose description is the whole screen in order (`qc-end-note`,
  `qc-head`, `qc-problem`, `qc-prompt`): put a new line of that screen in it too. Cards keep the focus on their heading.
  (4) After the student's own Check with every line right and more to do, `nextLineFor(r)` puts the empty next line there
  (not on the core page, and not while the picture helper is open), `nextLineFocus(i)` gives it the focus with the card in
  the same window, and `nextLineWords(r)` says `incomplete-next`, or `incomplete-line` and what the engine says is missing. An empty line is no change to the work:
  `lastWritten()` is the line everything else goes by (`marginRow`). The page's own check of a line done for the student
  (`state.pageCheck`: Like terms practice, a Finish problem) keeps its card under the line to write and the engine's
  words. On a session's last question `ssExitCheck` adds the
  line too when the work is right and not finished; the focus stays on the note that says so and nothing is marked.
  (5) `ownNote(P, text)`: `ownShape` tells a story (`own.storyWords` words, no math) and "find x: …" from a slip in the
  math; only the first two get the fixed notes `own-note-story` / `own-note-verb`. (6) `placeholder-word` says "The story
  as math, with {v}"; on a phone (`narrowSheet`) `placeholder-word-short`, so the letter is never cut off.
  (7) `session.plainFirst` (`src/steps-config.js`): `src/session.js` `plan()` asks a skill's plain problems before its stories, the Finish problem too when a plain one is long enough. Tested by `test/session.js`,
  `test/visuals.js` and `test/e2e.js` (`E2E_ONLY=dead-ends`, `open-only`, `quick`, `own`, and the walk with no opt-out in `trail`).
- `scripts/live-page.js` – the page to publish at the live link: `dist/algebra-step-checker.html` with the outer HTML around
  it (`wrap()`), written to a file outside the repository. Node only; it publishes nothing. The steps are in
  `docs/handoff.md`, "How the live page is published". Tested by `test/build.js`.
- `src/unlock.js` – the unlock check for a locked skill (small steps, part 2, section 6): `plan(cat, state, id, {items, used,
  problems})` (the target, then its prerequisites not done, nearest first; questions from the check-up item pool, the keys
  asked skipped on a retake), `next()`, `question()`, `answer()`, `stop()`, `result()` (passed when every target question
  is right and at most `maxMisses` are missed; else `gap`, the prerequisite to practice; `covered`, the prerequisites
  answered right). Never a question a guess can answer (the check-up's `guessKinds`); `available()` is false for a skill
  whose every question is one, and the page offers no check there. The numbers are the `unlock` section of
  `src/tree-config.js`. The page (`renderUnlockCheck` in
  `src/app.js`) checks each typed answer with `StepCheck.check`, sends `unlock-check` and `mark-done` to `src/progress.js`
  on a pass, and keeps the record in memory only. UMD (`window.StepCheckUnlock`), plain ES5. Tested by `test/unlock.js`
  and `test/e2e.js` (4p).
- `src/savecode.js` – the save code (T4): `encode(snapshot)` / `decode(code)`. The code holds the format version, the
  day it was made, XP, streak, freeze days, abilities, which skills are done and how fresh each is (by week), and (part 2,
  section 7) two counts, problems solved and quests finished, for the rocket (an older code reads them as 0), in
  Crockford base32 groups of 4 with 2 check characters (any one typo or swap is caught). `encode()` writes version 2
  (step C2: the same frozen skill list, one more state per done skill, "still to be solved once on a later day",
  `snapshot.again`, and every number in the shortest length it fits in, so it is shorter than version 1 for nearly every
  student: 8 characters for a new one, 15 after a first session); `decode()` reads both, and a version 1 code's skills are
  done for good. The skill list (`V1`) is frozen: a new skill map adds a version with a list of its own (`LISTS`).
  Nothing is stored: the code is shown, copied on request and typed back in
  (`docs/privacy/privacy-review.md` lists exactly what it holds). `src/progress.js` gives `snapshot()` and takes
  `restore` events. UMD (`window.StepCheckSaveCode`), plain ES5. Tested by `test/savecode.js`. Shown in three places: the
  tree tab's box, the closing screen of "Today's session" (owner's decision 6, step Q4) and, since ideas step 7,
  one line under "You finished …!" (below under `src/look-config.js`).
- Trial step 2, three engine fixes (cases `TR2-…` in `test/cases.js`): statistics (`checkData`): once every asked
  value is found, a later line of bare numbers that answers none of them (the count, the sum, the largest value) is
  flagged, reason `data-after-answer`, message `err-data-after`, so finished work ends on its answer; a value on the way
  is still fine. Rounding on a problem that does not ask for it: `check()` reads "≈" as "=" (`x ≈ 0.43` is read and
  named `exact-needed`; it was unreadable, RD11), and a value rounded the usual way (`roundedRight`, within half a place)
  right after the exact answer is a side line with note `rounded value` (the page's `note-rounded`), so the exact answer
  stands; a value cut short is still flagged.
- Step A1, rounding (`checkRounded` in `src/engine.js`; cases `A1-…` in `test/cases.js`, and RD4, RD15, RD18, RD22
  changed on purpose): on a problem that says "Round to …" the LAST line finishes the work only when it is written to
  the place, with no digit past it (3.3 to the nearest tenth, 50 to the nearest ten; a zero at the end may be left off:
  `rdWritten`). A last line that is the right value with more places (3.33, 3.333), padded (3.30) or, when rounding
  changes it, exact (10/3) is NEVER flagged: every line stays ok, the state is `incomplete` with the existing message
  `fin-round` ("Now round the answer to the place the problem asks for", Spanish in `src/strings.js`), and the result
  carries `unrounded: true`. Lines before the last keep their rule (the calculator's value, then the answer: each
  within half of the place), a value off in the last place (3.4) is still the slip `rounding`, "Round 62.1504 to the
  nearest tenth" still flags 62.15, and exactly halfway the lower neighbour written to the place is accepted as before.
  The note "rounded to …" (teacher view) is only on a line written to the place. The switches are the `rounding`
  section of `src/steps-config.js`: `strictLast: true`, `exactFinishes: false`; `strictLast: false` with
  `exactFinishes: true` gives every verdict as it was before the step (`test/run.js` checks every case of the rounding
  group against its `was` copy, each switch alone, and no config). A data list's statistic (`checkData`) has rounded
  this way since Part 4 and is unchanged. Who reads the new verdict: `src/regents.js` `credit()` counts an `unrounded`
  result as finished work with one rounding error, exactly as before (`unrounded()`; `test/regents.js`);
  `src/steps.js` `plan()` answers `{ ok: false, reason: 'round' }` when only the rounding is left, so "What's next?"
  says the engine's sentence and never names a move from the line's shape (`test/steps.js`); the last question of
  "Today's session" shows the engine's sentence by Check (`data-note="fin-round"`), as it does for a story's missing
  equation; the check-up, the unlock check and the Quick review give one more try, as for any step on the way. Browser
  checks: `E2E_ONLY=fixes-engine2` (English and Spanish) and `E2E_ONLY=session` (J2).
- Step A1b, two rounding follow-ups (cases `A1b-…` in `test/cases.js`). (1) Engine: on a "Round to …" problem "the
  last line" is the last line of ROUNDED NUMBERS (`end` in `checkRounded`), not the last line of anything. A line
  written after the rounded answer that is no line of numbers (words such as "so x is about 3.3", a check such as
  `3(3.3) = 9.9`, side work) used to end the rounded reading, and the answer above it was judged as a decimal rounded in
  the middle of the work: flagged, tag `rounded-early`. Such lines are the tail now (`rdTail`): each gets the verdict
  the exact check gives that line after an answer (the same work with the rounded lines left blank): a note, side work,
  a kind "I can't read this line" (state `unreadable`), or, when the line is not true, a flag on its own line. The
  lines above the tail read exactly as they do without it, so 3.4 followed by words is still the slip `rounding`. One
  thing is no tail: a line the exact check takes as a correct step (`x = 10/3` after `x = 3.3`): the value was rounded
  early, as before (RD21). Another number line after the answer is read with it as before (A1-9: `x = 3.3` then
  `x = 3.33` is "now round"; by `follows` it keeps the line before). A story's answer in a sentence after the rounded
  answer is a note now (`sentenceAnswer` in `check()` runs once nothing is flagged). (2) Regents credit
  (`src/regents.js`): a correctly rounded answer never costs the rounding credit, whatever else its line holds
  (`x ≈ ±2.2`, the one-line `2.5 ÷ 3 ≈ 0.83`, `5500(1.02)^6 ≈ 6194`, `s = √(118/5) ≈ 4.9`). `credit()` takes the engine's
  own word first (`unrounded` on the result; `rounded` on the answer line, which is the last line that checks out, not a
  check or a note under it) and only then `notRounded()`, which reads the value(s) the line ENDS WITH (each root, the
  right side of the last = or ≈): a number written to the place is rounded; a number with a digit past it, or a root, a
  fraction or a power left as the value (`x = 11/3`, `x = ±√5`), is still one rounding error. Tested by `test/regents.js`
  (the "(Step A1b)" block) and `E2E_ONLY=fixes-engine2`.
- Step Q3, slips named, pictured and hinted as what the student did (`docs/quality-audit.md` help-1, help-2, help-3,
  student-persona-6; cases `CN…` in `test/cases.js`). `check()`'s status and reason are the same for every case, bank
  line and generated line; only tags, facts and names on flagged lines moved.
  (1) Engine, `mistakeRules`: the tag `combine-numbers` (mistake `combine-numbers`, "Got a different total for the
  plain numbers on one side", home `lin-combine-first`, `computational`) on two lines that are each one equation or
  inequality in one letter with the same symbol (`numbersCombined`): one side worth what it was, and on the other
  side the letter terms still add up while the plain numbers do not (4x − 4 − 2x − 6 = 0 as 2x − 2 = 0). That side of
  the line before is written with no parentheses and two or more plain numbers, and the line still has a number
  there. The sides of an equation may be swapped. It goes behind a rule that is the student's line as written (a
  number term taken off one side stays `one-side-only`) and ahead of rules that only share the line's solutions;
  `move-term-sign` is taken out of such a line's tags (no term changed sides). The fact `sideKept: true` says one
  whole side is worth what it was (`sideKept`), a yes or no and nothing else. Formulas with several letters, systems
  and Simplify problems are left as they were.
  (2) The page's name for a slip is `slipId(r)` in `src/app.js`, never `D.pickMistake` directly: `move-term-sign` with
  `sideKept` is `'other'` (no name, no picture of moving a term, the pointed hints of an unnamed slip). The verdict's
  frame is a pointer (`look-named`: "Look at: {what}." / "Mira: {what}."), and every `mt-` phrase is read after it.
  (3) Pictures in the coach box (`vzAllowed`, also for "Find the mistake"'s picture): the area model draws the group
  of the line before that the marked part came from (`StepCheckVisuals.areaPart(prevLine, line, span)`: term by term,
  by kind, or the whole side; `{ part }`, `{ none }` or `{ any }`), or is left out; a model of
  `visuals.coachNoNegative` (the balance) is never drawn from a line with a minus in front of a term or a group
  (`hasNegative`), the example rung's own picture included. `visuals.byMistake['combine-numbers']` is `[]`.
  (4) Hints: on a flagged line an example never opens on the harder one (`exampleCap`, `src/examples.js` `pick`
  `opts.cap`), and is chosen by the shape of the line the flagged step started from as well as the problem's
  (`exampleShape`; `shapeOf` reads `takeMore`, `subNeg`, `negStart` from a number-only line of two numbers; one extra
  example in `data/examples.json` `extra`, shown only for its shape); `steps-config.js` `slipMoves` names the move an
  example for a slip must show. Hint 1 on a number-only sign slip asks about the number written (`numberQuestion`,
  `kh-number-sign-q`), only when that number is the right one with the other sign (`otherSign`, step A2: −15 − 2 written
  as −13 keeps the catalog's question), and never quotes a lone sign. Hint 4: `guided` ends with the move's name; the sentence after it is the move's description,
  nothing for a move in `guided.nameOnly`, or on a number-only line of two numbers one sentence built from the line
  (`StepCheckSteps.numberStep`, `guided-from-left` / `guided-from-right`), through the leak guard.
  (5) The AI coach: `aiHint` also asks `src/brief.js` `fixIn` (`aiFix`), and a hint that writes out a line the engine
  accepts in place of the flagged line is replaced by the built-in hint (the guard log says so); an AI example's one
  sentence is left off for the same reason. It only ever makes the coach stricter.
  A new mistake also needs: its number at the end of `MISTAKES` in `src/cardcode.js`, warm-ups in
  `data/warmups.json`, a board question in `scripts/reteach-data.js` when its question names a line, Spanish words in
  `es.mistakes` and an `mt-` phrase in both languages, and `find.notChoices` when its label is wide. Tested by
  `test/run.js`, `test/visuals.js`, `test/examples.js`, `test/steps.js`, `test/brief.js`, `test/slip-families.js`
  (two more families) and `E2E_ONLY=fixes-slips` (the "Step Q3" block).
- Step Q2, after any solve the way forward is on screen (`docs/quality-audit.md` first-run-1, session-1, practice-laptop-4,
  student-persona-4; the full page only, the core page keeps its solved look). Under the solved band is the one filled Next
  (`#next-win`, `#ss-next-fb`, on the last question `#ss-finish`), then the picture of what was found, then ONE closed box,
  `#more-fold` "More for this problem" (`more-fold`), with the naming, the explaining (`#more-body`, drawn by `moreRender`)
  and "What you just practiced" (`#tree-strip`). A new thing to offer after a solve goes in that box, never loose under Next.
  (1) The box: closed for each newly finished work, away while the work is edited, flagged or not finished; `MORE` (memory
  only) keeps it as the student left it. A solve of fewer than `more.minLines` lines (`src/steps-config.js`) offers neither
  naming nor explaining. The one exception: `explainLeft()` (naming a step, step C1, is all the skill still lacks and this
  problem offers it: `explainWay()`, 'name' or, with the older rule, 'words') opens it with one line, `#more-need` ("One
  more thing to finish this skill."), the naming first with its own note (`nm-open-need`). Where a problem offers no naming
  nothing is said to be missing. A naming that finishes the skill says so in its results, and "Back to my work" lands on
  the finished skill's block (`nmBack`), with a ledger row for the naming (`lg-named`). Opening or closing the box is no reveal, no help and no naming left open: `usHold`, `usLeave` and
  the naming XP never look at it.
  (2) The focus: `nextWinFocus(r)` puts it on the filled Next after every student Check that solves, without the browser's
  scroll, then `solvedLanding` puts the band's top and Next in the window (`saveLineIntoView` and `landClean` never take
  Next out of it again). While a reason or a meaning is still to give the focus is on that box's first control (on a touch
  screen its label, so no keyboard opens); once given, `reasonLand` puts it on Next with those words as its description.
  `#link-done` has it where a teacher's link ends. `nextGuard`: a double click or a held Enter on Check never presses Next.
  (3) The tools: `#work.is-finished` (set in `checkRowNext`) hides `.sheet-tools`, the check row and the idle offer; the
  first change of a line takes it off, and nothing above the tools moves.
  (4) Pinned rows: Next's row on a laptop while a finished skill's block is over it (`pinRow`), and on a session's last
  question "How sure are you" over the check row (`sureCover`); `footCover()` is what covers the window's bottom.
  Tested by `test/e2e.js` (`moreChecks`, `E2E_ONLY=q2`; the closed box and the held credit in `usedcredit`). The older
  checks reach a control in the closed box, or a tool of finished work, through `ensureReach` (a real press on the box's
  line, a touch of the last line): a check that means the box is closed must read the page itself.
- Step Q7, help opens where the student can see it and survives an edit (`docs/quality-audit.md` practice-laptop-2,
  help-4, practice-phone-4, accessibility-2, accessibility-5, practice-laptop-8, help-9, robustness-7,
  states-feedback-11). The full page only; the core page (`coreOn()`) keeps what it did.
  (1) Kept help (`help.keepAfterEdit` in `src/steps-config.js`, default true; false is the clearing of before): the first
  edit after a check withdraws the verdict and every line mark, as it always did, and what the coach had shown stays,
  read only, under "Help from your last check" (`help-from-last`) until the next Check. `helpStays()` says what may
  stay, `helpKeepWhileEditing` arranges the box without making the hints again (so nothing is read twice), and
  `helpKeptSync` asks again at every edit. No ladder, no hint button, no flip, no thinking row in it. A hint stays only
  while its words are still no line's answer: `src/brief.js` `fixEdited(S, text, r, lines, opts)` is `fixIn` for the
  sheet as it is now, at the first line that changed (a hint that quoted line 1 goes once line 1 is changed or taken
  away, and comes back with it). `onSheet` in `tellsFix` reads a quote as math of its own ("8x + 4 = 20" is not in
  "18x + 4 = 20"). Hint 5 is put away at the first key (`help-put-away`) and is back with the next Check; a picture
  stays while the line it was drawn from is as it was (`pictureStays`). A kept hint records nothing: no help event, no
  class message, no new `hints_already_given`. The session's hide list (`ssHides`) wins over it. `state.noteAt` is the
  line the note stays beside.
  (2) In view: `exampleLand` / `panelInView` put a help panel's top at 16 px when it does not fit; `picFold` makes the
  coach's picture one line (`.pic-fold`, a button) while an example or "What's next?" is open or an example rung is in
  the ladder; `pmLand` runs `hintBesideLines` after every hint, and hints 3 and 4 start with `hintQuote` (the line before
  and the flagged line) when the two lines cannot share the window with the hint; `noteFit` / `checkPlace` do the sums
  with the pinned Check in them. An `is-after` row says `note-after` ("look here next"). "See an example" and "What's
  next?" open on edited work too ("What's next?" goes when the line it starts from is changed: `nextStays`).
  (3) Keyboard: Ctrl+Enter or Cmd+Enter in a line is Check (`onLineKey`; the tip `check-hint-key` shows from 40rem up);
  after a Check of the student's own that flags a line the focus is on the "Line n" button in the note's heading
  (`slipFocus`); `.row-del` has `tabindex="-1"` and keeps its name, and the keyboard way to take a line away is
  Backspace in an empty line, said once in `#how-keys`. The check row is sticky from 40rem up while the sheet is taller
  than the window (not in a session, which has its own rule).
  (4) The AI example is drawn by `exampleCard`, like every other one; `slipStep` marks the step whose move is the slip's
  ("Look at this step", `ex-here`) and the picture, if any, is of the line that step starts from.
  (5) `AI.json` gives every coach request a time limit of the page's own (`ai.waitMs`, by task; `aiTimed`); past it the
  caller gets `{ code: 'timeout' }`, the fallback that was there. Stop still answers at once.
  Tested by `E2E_ONLY=inview`, `test/brief.js` (the "Q7" checks) and `test/examples.js`.
- Step Q8, typing and checking on a phone (`docs/quality-audit.md` practice-phone-2, -3, -5, -10, -12, help-8,
  robustness-9). The styles are the "step Q8" block of `src/style.css`.
  (1) The key strip (`STRIP`, `stripInit`, `stripSync`, `stripPlace`, `stripKeep` in `src/app.js`, after
  `insertAtCaret`): while a line of the sheet has the focus on a touch screen (`pointer: coarse`), `#key-strip` (the keys
  of `keyboard.strip` in `src/steps-config.js`) is fixed over the keyboard and `#btn-check` stands at its end. It is the
  same button, moved by CSS alone (`:root.is-strip`), so the order in the page and for Tab stays; its place in the sheet
  is kept. `--kb` is the part of the window the keyboard covers, read from `window.visualViewport`. The keys are no Tab
  stops and never take the focus. `footCover()` answers for the strip while it is there, so every landing leaves room for
  it: there is one pin, not two. `is-strip-apart` is for a browser that keeps a fixed box inside `#main` (Check stays
  pinned over the strip). A press on Check takes the strip away first, then checks. On a session's last question
  `sureIntoView()` then brings the picks and Check into the window. `enterkeyhint` is on every one-line box: what Enter does there.
  (2) Lines: `lineFit()` sets a row's `--line-k` from `sheet.lineScale` (never under `sheet.lineMinPx`; the marked copy
  takes it too), `lineCut()` sets `cut-start` / `cut-end`, which fade the edge the words go past.
  (3) Delete: `lineGone` / `lineGoneShow` / `lineBack` offer "Line n removed. Put it back" in `#line-back` for
  `sheet.putBackMs` (it waits while the focus or the pointer is on it; not for an empty line). Memory only; a Check, a
  new problem, another delete or the other language ends it.
  (4) The header at 480 px and narrower has fixed places, so "Your code" moves nothing. `server/index.js` `classesPage`
  puts `<meta name="stepcheck-classes" content="on">` in the page's head when class totals are on, and
  `initClasses` reads it, so "Join a class" is there from the start. While the page loads its title is in the page's
  language (`titleIn` in `src/boot.js`). Look at the bar with the real fonts (`dist/school/fonts`): the browser tests
  run with a stand-in, whose words are narrower.
  Tested by `E2E_ONLY=phone` (a keyboard is a shorter visual viewport there: `PHONE_KB`) and `test/server.js`.
- Keeping progress (trial step 4, `src/app.js` near the save code): "Have a save code?" on the Practice tab (`#pr-save`,
  `prSaveRender`, `prSaveLoad` through the tree box's `loadCode`; a closed `details` above "Pick a problem", until a code
  is loaded (it stays through the visit, so a Check moves nothing above line 1); the `prs-sum` key and the save box's words) and the
  browser's own leave warning (`beforeunload`, `leaveLoses()`; what it covers is under step Q4, below). Nothing is stored
  or sent. `test/e2e.js` `E2E_ONLY=keep`.
- The teacher's Regents link and the trial's guide (trial step 5): `?regents=1` (`REGENTS_LINK` in `src/app.js`, read
  once) opens a Regents practice set at once, every topic mixed in, whatever is done (`RGS.link`, which `rgOffered`
  reads); `&day=1` (`REGENTS_DAY`) starts it "Like the real day". `docs/trial-teacher-guide.md` is the one-page guide for
  the spring trial's setup (the class's page from `dist/school/`, the teacher's copy, the links, save and card codes,
  paper, the projector, what to keep). `test/e2e.js` `E2E_ONLY=regents-link` (`newPage` waits for `#row-0` attached on a
  Regents link).
- Hosting (trial step 7): `docs/hosting.md` (the no-server setup: `dist/school/` on a static host, the teacher's copy
  kept off it; the server setup: one process, a persistent disk, `SCHOOL_MODE=on`, `CLASS_DATA_FILE`, `CLASS_MAX=1` once
  the class code is made, the host's own logs). `server/index.js` sends each page with an ETag (a hash of the page as
  sent) and answers a matching `If-None-Match` with 304; `server/classes.js` keeps at most `SLIP_KEYS_MAX` (3,000)
  problem-and-mistake pairs per class per day (past it the mistake counts still grow). `test/server.js`.
- `docs/trial-plan.md` (trial step 8): the spring trial's plan for the owner: readiness, what steps 1 to 8 built, the
  approval path (NYCPS's ERMA, the static setup first), the timeline, how the four goals are measured with no names,
  what is still open, who does what. Keep it in step with `docs/trial-teacher-guide.md` and `docs/hosting.md`.
- `src/cardcode.js` – the card code (ideas step 6): the closed hand-off card behind "Card for your teacher" as a short code a
  teacher types on their own screen. `card(d, { times, gaps })` (the card as plain data from `src/progress.js`
  `handoff()`'s result: `d.short`, the focus row's most repeated mistake for "the same mistake n times", the foundation
  skills behind a prerequisite gap, the check-up's credited skills), `normalize(card)`, `encode(card)` / `decode(code)`
  (`{ ok, card }` or `{ ok: false, reason: 'empty' | 'short' | 'letters' | 'typo' | 'savecode' | 'newer' }`), `items(card,
  ctx)` / `draw(doc, card, ctx)` (the closed card's at most five items in words, teacher text, English, and as
  `ul.ho-short`: the ONE renderer of the student's short card and of a decoded card; `ctx.details` false says the rest is
  "under Details on the student’s card"), `reader(doc, { id, level, name, label, intro })` (the "Read a card code" box:
  a labeled text box with the example "Like 5D5S-02GG-80ZB-D", "Show the card", one kind line per reason (`notes`, never
  "the student's screen": "check it with the student", a typo "Ask the student to read it again, one letter at a time.";
  `role="alert"`, the box `aria-invalid` and described by it), the card under "The student’s card" with "From card code …"
  read letter by letter, the focus on its title; back in the box, a code whose card is on show is selected, so the next
  code typed replaces it, while words not read yet keep their caret), `spell()`, and `words` (the English words of the hand-off codes: moves, reasons, flags; `src/app.js` reads them
  from here). The card holds ids and counts only (totals; the exit question's skill and result; the focus skill with its
  flags, move, count and gap skills, or its check-up reason and the skill it stepped down from; mistake ids that came up
  twice or more with two counts; up to three skills to recheck and whether each was credited; how many more of each sit
  under Details; since Step Q15 how many problems were started and not finished, with one mistake id), never a name, text,
  work, answer, date or class code. Format version 3 is version 2 with that last field at its end, written only for a card
  that has one (`encode`), so every other card has the code it always had and an older page still reads it; versions 1 and
  2 read as before, and a newer code says so. A new field goes at the end of the format with a new version, a new move at the end of `MOVES`. Format version 1: 3 bits of version, counts in
  Elias gamma, skills 8 bits by the save code's frozen version 1 list (`SC.lists[1]`), mistakes 7 bits by `MISTAKES`
  (append only), `FLAGS` (in `handoff()`'s order), `MOVES` (0 is none) and `REASONS`; Crockford base32 in groups of 4
  with 2 check characters (a weighted sum mod 1021 from a salt of its own: any one typo or swap is caught, and a save code
  never reads as a card code nor the other way round); a code with more than its padding, a 1 in it, or a card no page
  could make does not read; a "Card code:" label copied in front is taken off (`clean()`). 4 characters for an empty card, 13 to 19 for a typical one, at most about 40. UMD
  (`window.StepCheckCardCode`, after `src/savecode.js`, which it reads), plain ES5; the DOM only in `draw()` and `reader()`.
  `src/app.js`: `hoCardOf(d)` (the card, once per drawing), `hoShortList(c)` (`CC.draw`), `hoCodeLine(c, pre)` (the one
  new line on the student's screen: `p.ho-code#<card>-code`, "Card code: " and `code.ho-code__code` for the eye
  (`aria-hidden`; each group of 4 a `span.ho-code__g` that never breaks, a `<wbr>` after each dash, so a long code wraps
  between groups and a 320 px page never scrolls sideways), a space, then "Card code: 5 D 5 S - …" in `.sr-only` (not
  selectable, so a copied line is the label and the code); under the five items, before Details, on every short card:
  `ho-card`, `ho-card-qc`, `ho-card-ss`; never on the tutor view's full card; below 30rem the card's privacy note shares
  its row with Close, so the closed card of review finding 12-17 still fits 320 x 568 with a 37-character code), the save
  box's `save-is-card` line (a card code typed into "Have a save code?" is named as the card code for the teacher), and
  the teacher view's last part "Read a card code" (`div.tv-cc` under its own h3, the whole width, after every row about
  the problem on screen; `tvCardReader`, `TVCC`: built once and moved back on every redraw, the focus kept; ids `tv-cc-…`,
  the card's title an h4). The teacher page: `ccPlace` in `src/teacher.js` (the panel `#cc-panel`, built once: on a class
  dashboard right under the totals (the first thing in `#t-cols`, before the tables and "Plan the next class"; step R9), and not dimmed
  while the totals refresh; on the first screen after the links for students; ids `cc-…`, the card's title an h3). There a shown card has "Clear card"
  beside its heading (`ccDress`, `ccClear` in `src/teacher.js`, added to the card the shared reader drew, so the student
  page's module is as it was): the card and the code leave the page and the focus goes back to the field; Sign out does it too.
  Words: English, in `src/cardcode.js`.
  Nothing typed is stored or sent. Tested by `test/cardcode.js` and `test/e2e.js` (`E2E_ONLY=cardcode`: also a copied
  line, the save box, the box selecting a code read, long codes of 26 to 34 characters on the check-up's card and the
  card behind "Card for your teacher" at 320 x 568, the panel's place on /teacher and the box's width on a phone; the handoff
  section and the aria snapshots `8-hand-off-card.yml` and `8-hand-off-card-details.yml` carry the line).
- `src/game.js` – the game layer (T5): Regents weights (`weights()`, `regentsReady()`: each category's share is the middle
  of the NYSED range in the `game.regents` section of `src/tree-config.js`, split over its Algebra I skills), `path()`
  (next on the path), `xp()`, `dayDone()` / `streakNow()` (streaks with freeze days), `abilitiesFor()`, `rocketParts()`,
  `bosses()` (one original boss problem per branch; solved with no help = a launch) and `quest()`. The page keeps
  `tree.meta` (XP, streak, freeze days, abilities, launches, and from part 2 the counts of problems solved and quests
  finished), which the save code carries. `rocket(meta, doneCount, launches, streak)` (part 2, section 7) gives the
  rocket's state as plain data: a part per skill done (12, then stars), a small upgrade every few problems solved, a
  trail flame per streak days, a decoration per quest, the stop on the journey per launch, and what is next (the nearest
  small upgrade, the next part, the next trip); the page draws it as SVG (`rocketSvg`, `rocketMap` in `src/app.js`,
  `role="img"` with the words as its label, no motion under reduced motion). Every number and every list of ids is the
  `game.rocket` section of `src/tree-config.js`. UMD (`window.StepCheckGame`), plain ES5. Tested by `test/game.js`.
  Algebra 1 plan, Part 2, item 5: XP kinds `solvedAlone` (10) and `solvedWithHelp` (4), never zero and nothing ever
  taken away; the line under "You solved it" says which, the bar under the tree says both amounts; the rocket's
  upgrades count a helped solve at `upgrades.helpedWeight` (0.5) through `meta.helped`, a per-visit count the save
  code does not carry (a loaded code's solves count fully). `path(ids, w, statusOf, isStuck)` skips stuck skills.
  Step R7: `nextUp(cur, { cat, statusOf, path, steer })` gives "Next on your path" for the skill the student is on, as
  `{ id, kind }`: `opens` (the first skill it opens, locked or not), else `region` (the next open one of its region), else
  `also` ("Also open"), or null.
  Step D2 (the grading audit's B.5): the `fixed` kind (a flagged line fixed with no help, once 10 XP) is deleted from
  `game.xp`, with its `gameXp('fixed')` call and the string `game-xp-with-fix`; `attempt` (2, a problem's first check)
  stays. A slip fixed alone and then solved earns 2 + 10 = 12, what a clean solve earns and never more. A kind that is
  not wanted is deleted, never set to 0 (`test/game.js` checks that no kind is zero). The total line under "You
  solved it" (`game-xp-with-check`, only when more than the solve's own XP came with it) names the first check's XP
  and nothing else, so it is what `tree.meta.xp` grew by over the problem. The save code is unchanged. Tested by
  `test/game.js` and `test/e2e.js` (`E2E_ONLY=guess`, the "xp fix" checks).
  Ideas step 5: `pace(pathIds, { unit, cat, statusOf })` steers the path to the class's unit and names the skills that
  lead into it (`under`; under Class pacing below).
- `src/which.js`, `data/which-move.json` – "Which move comes first?" (Algebra 1 plan, Part 2, item 2), its own topic
  on the Practice tab and a box on the node panels of `lin-combine-first`, `lin-vars-both-sides` and `lin-distribute`:
  `legalMoves(text)` / `recommendedMove(text)` over three bins (distribute, combine on one side, the same thing to
  both sides), the ten sort items S1–S10 (each with the bins it allows, its solution and one example first line per
  bin that the test checks and the page never shows), a pure `step(state, event)` for the sort (any legal pick
  accepted, the recommended one marked, a two-option reason) and the mixed set (2 to 4 bank equations across the
  three skills, drawn from the visit's seed; the student picks the move before line 1, which is never help; the
  solved event carries `mixed: true` and `firstMove`), `unlocked(prog, cat)` (one solve of each of `unlockAfter` this
  visit, or both done), `moveTaken(problemText, line, prevLine)` and `firstMoveOf(problemText, lines, {word})` for the
  mastery rule, `view()` and `teacherSummary()`.
  Numbers: the `which` section of `src/steps-config.js`. UMD (`window.StepCheckWhich`), plain ES5. Tested by
  `test/which.js` and `test/e2e.js`.
- `src/find.js` – "Find the mistake" (six improvements, Part 1, item 3): a bank problem's planted sample shown as "a
  student's work". `item(problem, opts)` says whether a problem is offered and why not (the engine names the planted
  mistake, never "other" or "arithmetic"; the first flagged line is the planted line; at least `minLines` lines; every
  line before the slip checks out; two other catalog labels from the main skill's `commonMistakes`, or failing that the
  skills directly under it, that are fair: not mapped from the flagged line's tags, not on the hand-checked
  `find.confusable` lists, not in `find.notChoices`; labels, hint and line numbers pass the leak guard in English and,
  with `opts.es`, Spanish; a corrected line the engine accepts): 510 items in 90 skills today (`node test/find.js`
  prints the table). `find.loose` may also name one problem by its id. `has()`, `pick()`, `choices()`, `checkFix()` (the
  typed line after the lines before the slip, by `StepCheck.check`; a line that only says an earlier line or the problem
  again, as written or with the sides of its equation swapped, is "same": not a fix and not a try), `fresh()` (a bank problem of the same skill whose worked solution uses the same move),
  `offered(status, solves, { given })` (working, done or ready for a refresh, one solve this visit, or `given` by a
  teacher), `order(list, ctx)` (which skills the list starts with), and a pure
  `init / step / view / record` flow: tap the line (two taps on other lines: the slip line is marked), pick what
  happened (one more try, then shown), "What should line n have done?" (the page counts the words; the words never
  reach the module), the fix (`fixTries` tries or "Show me how": the slip line and the corrected line side by side with
  their move name: `item.moveName`, the hand-checked `find.moveNames` entry where the planner's reading does not fit the
  step, else `item.move`, which always finds the fresh problem), then one fresh problem. `init(item, { again: true })`
  is a round on an item the page showed earlier in the visit: finding its line is not "spotted" (no effect, no XP) and
  `teacherSummary()` leaves the row out of its counts ("seen before this visit"). `view()` holds the corrected line only once the fix step is over: the page
  draws from it and never from `state.item`. Numbers and the hand-checked lists: the `find` section of
  `src/steps-config.js`. UMD (`window.StepCheckFind`), plain ES5. `src/app.js`'s "Find the mistake" section (`FM`,
  `FMS`) shows its Practice topic (the skills offered, filled a few per turn; the round in place of the sheet) and the
  box in a skill's drawer (`findTreeBox`: the button, or a kind line before the skill is practiced; "Spotted it: n"),
  runs every word shown before the fix through `StepCheck.leakCheck` again (`fmSafe`), gives `game.xp.find` XP and
  "Spotted it" only when the first tap was the slip line of an item not played before this visit (`FMS.played`: an
  item that comes round again is practice only, and never a solve), shows the mistake's picture card or the skill's picture after
  the fix (`fmPicture`), opens the fresh problem on an empty sheet, and never counts a round toward done unless
  `progress.findCountsAsSolve` (`src/tree-config.js`, default false) is true. A round runs no check of the sheet, so
  the class totals hear nothing. Teacher text: one clause under the hand-off card's Details (`findTeacherClause`) and a
  row per round in the tutor view (`findTutorRows`); ids, catalog labels and counts, memory only. Tested by
  `test/find.js` and `test/e2e.js` (4w, `E2E_ONLY=find`).
- `src/lost.js` – "I get lost here" (the owner's request of December 21, 2026: "when a student looks for sample work,
  they can click on the line where they get lost"): every step line of a worked example card (`exampleCard` in
  `src/app.js`, its `opts.where`: 'example' "See an example", 'hint' the hint ladder's example, 'door' the help door's
  example, 'next' "What's next?" level 4, 'learn' the Learn step of "Today's session", 'link' a teacher link's example;
  the level-5 full solution is drawn elsewhere and has none) is a real button ("Line 2: 3 x equals 12. I get lost here.",
  the line in words by `src/speak.js` `say`, `aria-expanded`), with one note over the steps (`lost-note`). Pressing a line
  opens ONE panel under it (one per card; the line again or Close shuts it, the focus back on the line; open, the focus
  is on the panel's title, "From line 1 to line 2"). The module gives the panel as plain data: `tokens()` / `diff(a, b)`
  (a pure token diff of the two lines as written: the terms that are not in the next line and the ones that are new,
  pieces that join back to `display()` of each line), `problemMath()` (a problem's math as written, none for one in
  words), `wordy()`, `stepsOf()` (a template example's plain lines get the move `src/steps.js` `moveTaken` is sure of),
  `plainOf(move, lang)` (the move said another way: `plain` / `plainEs` of `data/moves.json`, every move, two sentences
  at most, no digit) and `parts(ex, i, { lang, against, words })`: in the `lost.parts` order, only what applies, (a)
  'from' the line before and this line with the changed part marked (math lines only), (b) 'plain', (c) 'picture'
  (`src/steps.js` `visual()` of the move on the example's own line before; the page draws it at the panel's width and
  runs `vzSafe` on it; not the picture the card already shows of its problem), (d) 'same' (`src/steps.js` `example()` of
  the move with other numbers, finished by the engine, at most `same.maxSteps` lines, never the student's answer).
  Every word goes through `StepCheck.leakCheck` against EVERY student problem open now (the sheet's, with a story's
  model, and the caller's `opts.against`), English and Spanish; a part that fails is left out, never changed. Then
  "That helps" (closes), "I'm still lost" (one line with the next help there is: "Show an easier one" when the caller
  passes `opts.easier`, else the coach's next rung for a flagged line or "What's next?" as the page shows them, never
  "Show the full solution"; in the Learn step and on a link's page "Show line n of this example to your teacher") and
  Close. A Read aloud button reads the open panel (`RA_TEXT.lost`); the example's own Read aloud leaves the note and the
  panel out. The marked part is a straight underline and a tint (`.lost-mark`; the "look again" mark is the wavy one),
  the rows are `aria-hidden` and one sentence says the change for a screen reader (`lost-sr-…`). Pressing a line is never
  help and never progress (the example on screen already counted). The visit's record (`step()`: one row per example
  line, its move id, the place and two yes / no answers; `LS.st` in `src/app.js`, memory only) gives one clause under the
  hand-off card's Details (`lostTeacherClause`: "Got lost in a worked example at: Distribute (2); …") and a table in the
  tutor view (`lostTutorRows`); move names, places and counts only. Nothing is stored or sent; the class totals hear
  nothing. Switches and numbers: the `lost` section of `src/steps-config.js` (`on`, `where`, `parts`, `maxTokens`,
  `same`). Words: the `lost-` keys and `speak-lost`. UMD (`window.StepCheckLost`), plain ES5, no DOM, storage, clock or
  network; inlined after `src/find.js`. Tested by `test/lost.js` (in `npm test`, about 20 seconds: the diff's hand
  cases, every step of every worked example in both languages beside a student problem it is really shown for and a
  random bank problem, every word through the guard, every short example finished by the engine, template examples,
  the moves' sentences, the record, the config, ES5) and `test/e2e.js` (`E2E_ONLY=lost`).
- `src/speak.js` – "Read aloud" (six improvements, Part 1, item 1): the words to speak and the choice of a voice, as a
  pure module. `say(text, lang)` turns a text with math into words in English or Spanish ("3x² − 5 ≤ 7" → "3 x squared
  minus 5 is less than or equal to 7"; the reading choices are one line each in `WORDS` at the top), adding only words
  from its own short list, so it can say nothing that is not in the text; `parts()` cuts a long text at sentence ends;
  `pickVoice(voices, lang)` returns only a voice whose `localService` is exactly `true`, of the page's language (the
  `speech.prefer` order), or null; `canSpeak()`, `isLocal()`, `plan(text, lang, voices)` (voice, tag, rate, pieces, or
  null: stay silent). Its numbers are the `speech` section of `src/steps-config.js` (rate 0.9, `voiceWaitMs`,
  `maxChars`, `prefer`). UMD (`window.StepCheckSpeak`), plain ES5, no DOM, speech, storage, clock or network.
  `src/app.js`'s "Read aloud" section (`RA`, `raPress`, `raSlot`) is the only code that touches `speechSynthesis`: one
  button per card (the problem line, the coach box's newest hint or message, the example panel, the check-up card, the
  "Find the mistake" sheet: the problem, the numbered lines, the step's question, the three choices while one is
  picked and the hint once it is open; none in the problem list or on the student's lines; the warm-up and the unlock
  check have no button), each with its own words
  (`speak-` keys); a press reads `say()` of the words the card shows, taken from the page itself (`RA_TEXT`), a second
  press stops. The privacy rules are rules: never `speak()` without an explicit voice whose `localService` is true,
  checked again right before speaking; voices looked at on `voiceschanged`, after `speech.voiceWaitMs` and on every
  press; with no device voice no button and one line under the problem (`speak-no-voice`), plus `how-speak` in the help
  text; `cancel()` before every speak and when the card changes (`raWatch`), the tab or the language switches, Check
  runs or the page is hidden. Nothing is stored or sent. Tested by `test/speak.js` and `test/e2e.js` (4x,
  `E2E_ONLY=speak`, with a mocked `speechSynthesis`: headless Chromium has no voices; every other browser check runs
  with no speech in the browser, `NO_SPEECH` in `newPage`, so the "needs a voice" line is there from the start and
  never appears in the middle of a check).
- `src/look-icons.js` – the friendly look's one line-icon set (`window.StepCheckIcons`: `names()`, `svg(name)` as plain
  data, `draw(name, doc)`): 24 px grid, 2 px round stroke in `currentColor`, always `aria-hidden` beside words. The
  page's `icon()` and the main tabs' icons (`{{icon:name}}` in `src/shell.html`, filled in by `build.js`) draw from it.
  UMD, plain ES5, no DOM at load. Tested by `test/look-pieces.js`.
- `src/look-art.js` – the small decorative pictures (`window.StepCheckArt`: stars, plane, notebook, burst, sparkle) as
  plain data and `draw()`: no faces, no digits or words, colors from the page's tokens, `aria-hidden`, at most one per
  screen (`docs/design-system.md`). UMD, plain ES5. Tested by `test/look-pieces.js`.
  Step B adds `tree`, `pine`, `flake` and `drift` for the winter looks: colors from the `--season-*` tokens only, never a
  status color, the sun or the pen, and never in an `.art-slot`, the sheet or the top bar.
- `src/sound.js` – soft sounds made with Web Audio oscillators (`window.StepCheckSound.create()`: cues `solve`, `skill`,
  `tick`, never one for a mistake; nothing before the first press, muted, class-off, while Read aloud speaks or the page
  is hidden). Played by `src/app.js`'s celebrations and sound section (`sndInit`, `sndPlay`). UMD, plain ES5, no
  files, storage or network. Tested by `test/look-pieces.js`.
- `src/look-config.js` – the one config file for the friendly look (`window.StepCheckLookConfig`): `celebrate` (on,
  `solveMs` / `skillMs`, equal to the `--dur-solve` / `--dur-skill` tokens) and `sound` (on, volume, the three cues'
  notes, passed to `StepCheckSound.create`) and `display` (the Display panel's accents, themes and text sizes: `choices`,
  `start` = the look with nothing picked, `plain` = the stylesheet's own, no attribute). Never hard-code these in
  `src/app.js`. `boot.mathWaitMs` (step Q10) is how long `src/boot.js` waits for math.js. Sound starts OFF
  (`sound.on: false`, step Q10: how a visit starts, no longer a switch that takes the choice away): one press in the
  Display panel turns it on. `sound=off` in a link (`src/links.js` `soundOff`; the Teacher app's link maker has the box
  "Keep sound off", `#lk-quiet`) keeps it off for the visit: the Sound group is disabled with `dp-sound-link`
  (`LOOK.linkSound`), and the tutor view's switch goes over it. The header's Display button and its panel (`dpInit`, `dpRender`, `dpPick`: radio groups for the accent,
  light or dark, the text size and sound, applied as `data-accent` / `data-theme` / `data-text` on `<html>`; sound is on or off
  only here since feel review 4.5 (the header's sound button is gone); `picRelayout` redraws the pictures on screen at a new text size) keep the choices in
  `LOOK.display`, memory only, never stored or sent. Tested by `test/look-pieces.js` and `test/e2e.js` (`look-display`). The page's
  celebrations (`celebrateSolve`, `celebrateSkills`: a solve's kind line `cele-alone` / `cele-help` / `cele-given` and the
  finished line's sparkle, once per finished work; a finished skill's "You finished …!" with the burst and the rocket's
  new part, once per skill per visit; under it, ideas step 7 (review item 254), the save code's ONE line in the tree note
  (`saveLineFor` / `saveLineEl`: `p.save-line#save-line`, "Your save code: " (`save-title`) and `code.save-line__code#save-line-code`,
  the tree box's code from `saveCode()` in groups of 4 (`span.save-line__g`, a `<wbr>` after each dash), `aria-hidden`, then
  its letters spelled in `.sr-only` by `spellCode()` (group by group, ", " between them; the tree box's label too), not
  selectable, then `save-line` "Write it down. Next time, press “I have a save code”."), only with
  the feedback of the work that finished the skill (`LOOK.saveLine`, set by `celebrateSkills` with the celebrations on or
  off; a later check drops it; not in Regents practice's multiple-choice panel), `saveLineSync()` bringing the code up to
  date as the Practice tab comes back (still hidden, so nothing is read again) and `saveLineResync()` (the same, the
  feedback quiet through `liveQuiet`) when a "Quick review" answer under the feedback changes the record (`rvSend`);
  `saveLineIntoView()` scrolls just enough to show the tree note's top to the line's bottom after the student's own Check
  (never taking the verdict off the top) and after the named step that finished the skill (`nmBack`; with the older rule
  the written explanation, `progressExplained` returns true); not a control, no focus move, no pop-up or leave prompt, nothing stored or sent
  (`E2E_ONLY=save-line`); the help notion is `solveHelp()`, the tree's own; a clean solve after a warm-up answer on screen says `cele-example`,
  feel review 1.3; an example from "See an example" or "What's next?" level 4 is help since owner decision 3) and the tutor view's "Sounds off for everyone on this device" switch (memory only) are in `src/app.js`. UMD, plain ES5.
  Tested by `test/look-pieces.js` and `test/e2e.js` (`E2E_ONLY=look-celebrate`, Web Audio replaced by a recorder).
- The winter looks (step B, `docs/design-system.md` "Winter looks"): Holiday and Winter, picked by the student in the Display
  panel for the visit (`display.season` in `src/look-config.js`, `data-season` on `<html>`), with "Let it snow"
  (`LOOK.snow`, `html.is-snowing`) under it while one is picked. Off for everyone; memory only; `dpInit` takes a
  `data-season` already on the page off, and no link, address key or teacher switch may ever set it. `seasonDraw` in
  `src/app.js` puts the pieces beside `.page--app`, never in it: `.season-strip--top`, `.season-strip--foot` and
  `.season-layer` (z-index -1); what stands where is the `season` section of `src/look-config.js`. The last block of
  `src/style.css` says where they show: ONE rule sets `--season-show: none` for the check-up, a Regents set, a session's last
  question and the projector (a new screen that must stay plain goes in that rule); print and forced colors have none;
  `--season-col` is the page's own column, so flakes (3rem of empty desk) and trees (6rem) never stand beside less.
  A season changes no token but the four `--season-*`. Feature id `season` (off in core mode). Words: `dp-season*`,
  `dp-snow*`. Tested by `test/tokens.js`, `test/look-pieces.js` and `test/e2e.js` (`E2E_ONLY=look-season`).
- `server/index.js` – AI coach server: serves `dist/standalone.html` and `POST /api/coach`
  (Anthropic SDK; key from `ANTHROPIC_API_KEY`). Logs no student text. `test/server.js`
  tests it with the API mocked. Also serves `/teacher` (the Teacher app; `/teacher/` and `/teachers` answer 302 to it)
  and the `/api/class` routes. Since Part 4 of the six
  improvements it sends its pages gzipped (Node's own `zlib`) to a client whose `Accept-Encoding` takes gzip
  (`readsGzip`: "gzip;q=0" refuses it) and plain to any other; the page is the same after unzipping.
  The coach's limit (step Q10) counts each class at an address apart (`coachKey`: the address and the class code of the
  request's `x-class-code` header, only for a class this server has; else the address), `COACH_RATE_LIMIT` (30) each per 5
  minutes, with `COACH_ADDRESS_LIMIT` (five times that) for the address as a whole. The code is read for the limit only:
  never logged, never sent to the model.
- `server/classes.js` – class totals for the teacher dashboard: counts per class code
  per day in one JSON file, deleted after 30 days, dashboard key stored as a hash.
  A day holds five kinds of count and no other key (`DAY_KEYS`: `finished`, `unfinished`, `mistakes`, `slips`,
  `paths`): the loader keeps exactly these, and checks `slips` and `paths` against the known ids and words (a damaged
  map is dropped alone, with one log line; until the fix step of December 2026 `paths` was not kept, so a restart
  lost it). A new kind of count goes in `DAY_KEYS` with its own check, and `test/server.js` restarts a store on it.
  Messages with any field beyond `code, problem, outcome, was, mistakes, path` are refused. Trial step 6: `path` (with
  `finished` only, one of `PATHS`: `clean`, `alone`, `help`, `shown`, `answer`; `attemptPath` in `src/app.js` from the
  attempt's help and slips, the tree's own `solveHelp`) is counted per day (`day.paths`) and summed in each period's
  `paths`; the dashboard shows "How students finished" (`pathsPanel` in `src/teacher.js`: the counts, `pathsGap`'s line
  when some finished problems carry no `path`, and `pathsLast`'s plain count of alone out of alone + help + shown, true
  for each case) and "Download these totals (CSV)" (`csvOf`, `csvSave`: the view on screen as a file made in the browser,
  names and counts only; its words for each way of finishing did not change when the page's did, `PATH_WORDS`). `test/server.js` and `test/e2e.js`
  (`E2E_ONLY=measure`).
- `scripts/coach-eval.js`, `scripts/coach-eval-score.js`, `scripts/coach-eval-slips.json`, `scripts/coach-eval-mock.json`
  – the AI coach quality check (six improvements, Part 4, item 7c). The owner runs `node scripts/coach-eval.js` with
  `ANTHROPIC_API_KEY` set (with none: one line, exit 0, nothing run or written; the script only tests whether the key
  is set and never prints or writes it). It starts `server/index.js` on a free port, opens `dist/standalone.html` in
  Chromium and, for each of the 60 hand-written slips of the fixture (all 11 units, 30 English and 30 Spanish, never
  from `test/real/` or the docs, labeled by their math, no names), does what a student does: "My own problem", the
  lines, Check, "I'd like a hint". It reads hint 1 from the page's own `POST /api/coach` and whether the page showed it
  (`.hint-src`; a reply the page's leak guard refused is "guard refused"). The scorer (pure: `score()`, `noReply()`,
  `summary()`) runs seven checks: `leak` (the page's own call, `StepCheck.leakCheck(message, problem, undefined)`, and
  at most `ai.hintMaxChars` characters, 600, of `src/steps-config.js`, which `aiHint()` reads too), `sentences` (at most two), `banned`, `language`,
  `lines` (by number; "that line" is fine once a line is named by its number), `question` (rough: a question mark that
  ends a sentence, last or not) and `mistake` (rough: a word list per mistake, `KEYWORDS`; the coach's own pick of
  another named mistake is a miss whatever the words). For information, not checks: `tellsFix` (a piece of math in the
  hint that the engine accepts in place of the flagged line: the corrected line handed over) and `pointed` (the hint
  pointed at a line). `summary().hints` is the pass rate over the hints that exist (slips with no reply left out): the
  report's headline. Only a real
  run writes `docs/coach-eval.md` (pass rates, every failure, tokens counted at 3.5 characters each; the price is not in
  the repo: `--price-in` / `--price-out`). Nothing is written, and the exit code is 1, when the browser goes away before
  the end (Ctrl-C, a crash: `browser.on('disconnected')`) or when no slip got a reply (a refused key). The browser is
  launched without `ANTHROPIC_API_KEY` in its environment. `--dry-run` uses the made-up replies of `scripts/coach-eval-mock.json` in
  place of the model's client and refuses to write that file. If the page's ids for the own-problem box, the lines,
  Check, the hint button (`[data-fk="pm-hint"]`, `[data-fk="look-hint"]`), `[data-fk="hint-1"]` or the teacher view's
  "Mistake (checker)" row change, fix `runSlip()`. Tested by `test/coach-eval.js` (in `npm test`, about 30 seconds: the
  fixture proved by the engine, the scorer on the recorded replies, the report, and the whole dry run through the built
  page with a made-up key value that must appear nowhere, not even in the environment of the browser's processes
  (`/proc`, Linux); then a dry run stopped with SIGINT after its first slip and a "real" run against a stand-in API on
  127.0.0.1 that answers 401 (through `ANTHROPIC_BASE_URL`), both of which must write nothing; the browser part is left out with a line saying so when
  `dist/standalone.html` or Chromium is missing, or with `COACH_EVAL_NO_BROWSER=1`).
- `src/teacher.html`, `src/teacher.js`, `src/teacher.css` – the teacher page (make a
  class code, 7/30-day totals, delete all, and "Make a link to a standard, a worksheet or a unit", ideas step 2, under Teacher links below, with
  its "Unit" picker, ideas step 5, under Class pacing below; "What to reteach tomorrow", ideas step 4, below; "Read a
  card code", ideas step 6, under `src/cardcode.js` above). English only, like the teacher view.
  The Teacher app (the owner's decision, December 20, 2026): the page is its own app ("Teacher app", a header line
  saying it is for teachers and where students go), signed in to with a class code and its teacher key, no password and
  no account; students use the student app at home with no code or join for a class activity. The first screen (no
  valid `#c=…&k=…`) is `#t-gate`: "Sign in to your class" (`#si-code`, `#si-key` a password field with `#si-show`,
  `#si-go`; one panel built once, `si.node`, a form with no action or field names) beside "Make a new class"
  (`#btn-make`), then the card code reader and both link makers as before. A typed sign-in (`signIn`) is the existing
  `GET /api/class/:code/totals` with a Bearer key, no new route: a wrong code or key, or one in the wrong shape, gets one
  line (`SI_BAD`) that never says which part; a 429 says how long to wait from Retry-After. The key then lives in memory
  only (`openClass(…, 'memory')`): never in storage, a cookie or the address, the fields emptied. The new class's screen
  (`renderMade`) shows the code and key once (`#made-code`, `#made-key` in groups of four; "Save these. You need them to
  sign in. We can't show the key again."), `#made-copy` (the one filled button until the copy worked, then
  `#open-dashboard` is, `madeNext`; a copy that fails is said on screen), `#made-print`, the class code large again
  with the students' link (`#made-code-students`), the private link as the optional
  `#private-link` ("Copy my private sign-in link", its words say it carries the key), and `#open-dashboard` signs in
  from memory. The private link still signs in in one step (`state.via = 'link'`). "Sign out" (`#t-signout`, in the
  header on a dashboard) forgets the code, key and totals and takes the # part out of the address without a history
  entry; a generation counter (`gen`) drops answers for an earlier sign-in. The plain print title is "Teacher app ·
  Algebra Step Checker". On the class server the student page's closed "For teachers" box ends with one link to it
  (`teacherAppLink` in `src/app.js`, `ft-teacher-app`; none in a Claude Artifact); the join box says "Doing this in
  class? Type your class code, or press Cancel to practice on your own." (`class-form-note`, EN and ES). Tested by
  `test/server.js` and `test/e2e.js` (`E2E_ONLY=teacher-app`).
  "Trail", step R9 (the Teacher app's look and layout; `docs/design-system.md`, "The Teacher app"): the page is
  `.page--teacher` (never `.page--app`: `src/teacher.css` writes Trail's five button looks again for it, so a change to
  the student page's rules never moves the teacher's, and declares no color of its own). The header is the night top
  bar with the page's name in it (`#t-title`: "Teacher app", or "Class <code>" on a dashboard, where the bar also shows
  "· Teacher app", `#t-brand-app`); the two lines about the app (`#t-intro`: `#t-lede`, `#t-for`) sit under the bar on
  the first screens and step aside on a dashboard (`heads()`, `.is-dash`). ONE filled button on a screen: "Sign in",
  "Copy the code and key" then "Open my dashboard", and on a dashboard "Copy link" (so "Make the link" and "Print for the board" are outlined, and
  "Yes, delete everything" is filled in the reading ink, `.t-btn-danger`: Trail has no red and amber means "look
  again"; Cancel comes first with the focus, and a click that is the second of a double click, `event.detail` above 1,
  deletes nothing, because the question opens where the first button was). The dashboard (`renderDashboard`): one compact band `#t-band` (`joinRow`: the class code
  at the size of the totals, `#t-class-code`, and the students' link at 22 px, `#student-link`, plain words that wrap at a
  dot or a slash with "?class=CODE" kept whole, never an input, with `#student-link-copy`; the host's caution; `periodRow`:
  the days as choices with a tick on the chosen one, the last practice day's date a second line on a phone, Refresh,
  Pause, "Updated …" and "For your screen, not the board.", `#t-screen-note`); with nothing counted for the days shown
  the band leads with `#t-lead` (`#empty-title` "No practice counted today yet" and one line) over the code and the
  link. Then `#t-body`: the totals `#t-tiles` in one full-width row in every state (the number, then its words), and
  `#t-cols`, in the page's order "Read a card code" (`#cc-panel`, right under the totals), the tables of the days
  shown (`#t-data`: mistakes, the problems with "Download these totals (CSV)", how students finished) and "Plan
  the next class" (`planSection`, `#t-plan`, an h2, ALWAYS there: `rtBox` on the config's period, the last 7 days,
  whatever days the tables show, an h3 with each mistake an h4; `warmBox`, `#warm`, an h3: one line and "Make a warm-up
  link" from the last practice day, or one line saying there is none yet). From 64rem the tables are the left column
  and the two tools the right one (22rem, from 80rem `--side-w`; a grid whose columns run on by themselves, so neither
  leaves a hole), so "Plan the next class" is beside the tables there and after them on a phone;
  with nothing counted there are no tables and the two tools sit side by side (`.t-cols--empty`). Then
  "Links for students" (an h2 with the two makers as h3 parts, side by side from 75rem, `.t-links-pair`, the second with
  its fields in two columns so they end near each other; with a topic picked the first takes the whole row,
  `.is-picking`; they stay apart by name; the closed `#lk-print` under them), "How these totals are counted", "Delete all
  class data", and at the foot the note that says once what is kept and who should see the screen (`boardNote`,
  `#t-board`; the footer's own line `#t-foot-line` steps aside there). The rest of the footer is behind a closed fold (`#t-foot-more`).
  The Problems table (`problemsTable`) follows the width of its own card (container rules in `src/teacher.css`): under
  44rem the share column steps aside, under 32rem (a phone, large text) each problem is lines, "3 finished · 1 not
  finished yet", its share, then the mistake that came up most when there is one; it stays one table for a screen reader
  (the roles are written out, and the words beside the numbers, `.t-row-word`, are never read out). The page says "mistake"
  and "problems started", never "slip" or "tries" beside them. One disclosure mark on the whole page (`.page--teacher
  summary`). On paper the sheet is headed "Class totals" with the day (`#t-paper-title`), never the class code, and
  closed warm-ups and words about the screen are left out. Since Step Q15 a heading, its small line and a table's head
  stay with what follows on paper, a table leaves neither its first nor its last row alone on a page (`break-after: avoid`
  in the print rules, with "Plan the next class" as blocks there, because a flex column ignores it), and the count of each
  mistake is a right-aligned column before its bar (`.t-bar-value`). "Share finished" is not on Letter paper: the table
  follows its own width, and both of its counts are there.
  "Start at problem" (`#t-from` in `makerPanel`, a list of the numbers; `linkList`, `pickFrom`, `pickSent`, `fromWords`)
  replaces the hand-edited `&from=`: on the full student page, which reads no `from=`, the link holds the problems from
  that one on (as many as a link holds); on the core page (`CORE_KEYS`, from `window.StepCheckStudentPage.core`) the
  whole list with `from=n`. "Large text" and "A worked example first" are offered only where the student page reads
  `text=` and `example=1` (the core page). The print sheets did not join the page (they need the whole problem bank
  with its answers: about 365 KB for one kind of sheet, about 560 KB for all three, in a page anyone can open), so
  `#lk-print`, a closed "Print sheets for a skill", says in three steps how to reach them (`printHow`: no button, and the
  words keep that address on the teacher's own screen). A quiet refresh keeps working through the nested layout (the
  stand-ins of `keepIn` are found at any depth). Tested by `test/e2e.js` (`E2E_ONLY=teacher-look`: the bar, the band,
  the totals row in every state at 1366, 1024 and 390 px, the first window's data, the card reader under the totals,
  "Plan the next class" in every view, the empty class, "Start at problem" with the student page opening the link, the
  foot, headings, 44 px targets, contrast in light and dark, 320 px with letters 8% wider and Extra large text, the
  quiet 45 s refresh with the browser's clock moved, one filled button on every screen; and `teacherReviewChecks` in
  `E2E_ONLY=teacher-app`, each fix of the design review, on a made-up https address) and `test/core.js` (the core
  build's `from=`).
- `docs/privacy/` – privacy review of the dashboard and a data-privacy agreement
  template (ideas step 2 adds the paragraph on typed problems in a link and the link maker, ideas step 4 the one on "What
  to reteach tomorrow", ideas step 5 the one on class pacing, ideas step 6 the one on card codes, ideas step 7 the one on
  the save code's line under "You finished …!", ideas step 8 the one on the Learn lines of "Today's session", ideas step 9
  the one on the hand-over docs: what the tryout collects, real work for `test/real/`, the Spanish terms script; step-asking
  the one on "What is it asking?": the own words stay in memory with their problem only; "I get lost here" the one on
  the lines pressed in a worked example: move ids, places and two yes / no answers, memory only). Update the review when the dashboard collects or shows anything new, and for every new feature: one
  paragraph on what stays in the page's memory and what is sent (the six improvements' Part 1 has one each for "Find the
  mistake", "Read aloud", the math words you can tap and the short hand-off card; Part 2 one each for the "Quick
  review" and "Today's session"; Part 3 one for "Regents practice"; Part 4 one each for the AI coach quality check,
  the smaller page and the screen-reader checks).
- The six improvements' Part 4 in three docs for the owner: `docs/page-size.md` (what the page is made of, the sizes
  and the load times before and after, the two targets, neither met, and what each next step would cost),
  `docs/screen-reader-checklist.md` (the script of about 35 minutes a person runs with NVDA and VoiceOver, 9 flows since
  ideas step 9; nobody has run it yet) and `docs/coach-eval.md` (written only by the owner's real run of `scripts/coach-eval.js`; not in the repo until
  then: never write it by hand or from a dry run).
- `build.js` – builds `dist/algebra-step-checker.html` (Claude Artifact; with the pictures, explore, fading and
  click-record code inline, each skill's prerequisites as `window.StepCheckSkillPrereqs`, and the skill tree with the
  whole skill map as `window.StepCheckSkillMap`, drawn by `src/tree-explorer*.js`/`.css` in student mode), `dist/standalone.html`, `dist/teacher.html` (since ideas step 2 with
  the engine, `src/steps-config.js`, `src/links.js` and `scripts/link-maker-data.js`'s lists, and the address and SRI hash
  of `src/shell.html`'s math.js line, loaded only for a worksheet; since ideas step 4 with `src/reteach.js` and
  `scripts/reteach-data.js`'s warm-ups as `window.StepCheckReteachData`; since ideas step 6 with `src/savecode.js`,
  `src/cardcode.js` (the student page's copies, comments out) and every skill's English name as `window.StepCheckSkills`),
  `dist/pictures-dev.html` (it copies
  the math.js `<script>` line from `src/shell.html`) and `dist/tree-explorer.html` (no math.js). `dist/` is committed; rebuild
  before committing. Six improvements, Part 1: the student page also carries `src/speak.js`, `src/glossary.js` and
  `src/find.js` inline (after `src/steps-config.js` and `src/steps.js`, which they read) and `data/glossary.json` as
  `window.StepCheckGlossaryData` (without the file's `about` note). `test/size.js` then checks the page's size against
  `test/size-budget.json`: a commit that grows the page on purpose re-records it (`node test/size.js --record`).
  Part 2: `src/review.js` (after `src/tree-config.js`, the engine, `src/diagnostic.js` and `src/steps.js`, which it
  reads) and `src/session.js` (after `src/steps-config.js`) are inline too.
  Page size and speed (six improvements, Part 4, item 7a; the numbers are in `docs/page-size.md`): the student page is
  built in three ways the other pages are not. (1) Its data is packed: `scripts/page-data.js` is the one list of the
  data pieces (the global, the file in `data/`, the part of the file the page needs); `build.js` gzips each with Node's
  own `zlib` and writes it as base64 text (`StepCheckBoot.data({...})`). A new data file for the page goes in that
  list, never as plain text in a `<script>`. (2) The page starts when the data is ready: `src/boot.js` is the page's
  first script (before the math.js line). It unpacks the data with the browser's `DecompressionStream`, puts each piece
  on its global, and then runs the modules, which `build.js` wraps as `StepCheckBoot.add("name", (function () {...}))`
  in the order of the `<script>` blocks of `src/shell.html` (the order in `build.js` must match it: the build throws
  when it does not). `StepCheckBoot.ready` is true once every module has run; a browser test that opens the page waits
  for the first row (`#row-0`), as `newPage` does. A browser without `DecompressionStream`, or data that does not
  unpack, gets the plain message `boot-old` / `boot-load` of `src/strings.js` in English or Spanish (`build.js` writes
  the words into the start script), never a blank page. Until the first screen is drawn the page shows its title and one
  centred "Loading…" line and nothing else (step Q10: `is-booting` on `<html>`, the `boot-css` block of `build.js`;
  `StepCheckBoot.shown()`, called by `src/app.js` at the start of its own start, takes it away in the same paint as the
  first screen). The web fonts' stylesheet never holds the page up (`media="print"` until it is there). With no math.js
  after `boot.mathWaitMs` (`src/look-config.js`, 15 s) the page says "The math checker didn't load" with a Reload
  button; a math.js that comes later still starts the page. A problem's `kind` (what the engine reads it as) is written
  at build time by `scripts/content-gen.js` only: on each check-up item and pool problem, and in `data/bank-kinds.json`
  for the hand-written ones, so the start asks the engine about none of them (`src/diagnostic.js` `kindOf`; a problem
  with no stored kind is read by the engine, as before; `test/content.js` compares every one with the engine). (3) The comments are taken out of the page's own code by
  `scripts/strip-comments.js`, which never trusts its own reading of the code: V8 must compile the code with the
  comments blanked to the very same program, file by file, or the file goes into the page as it is (the build prints a
  warning). The code is not compressed or minified. `scripts/size-report.js` prints what the page is made of;
  `scripts/load-time.js` times a cold load on a slow phone connection (the first words, the first screen usable, the
  longest single piece of work). `dist/teacher.html`, `dist/pictures-dev.html` and
  `dist/tree-explorer.html` are built as before.
- No third party (trial step 1): `scripts/self-host.js` turns a built page into one that loads nothing from another host:
  `page(html, { fonts, mathjs })` puts the @fontsource packages' faces (Atkinson Hyperlegible Next, Lexend, Nunito; the
  same weights as `src/shell.html`'s Google Fonts line, `FACES`, which `build.js` checks; latin and latin-ext) and math.js
  beside the page, `page(html, { inline: true })` inside it, `assets()` lists the files, `fontCss()` the rules,
  `teacherCopy(html)` adds `<meta name="stepcheck-teacher-page" content="on">` (and noindex), and `served(html, css)` is
  the server's plain string change. `build.js` writes `dist/school/` (the static-host folder: `index.html` in school mode,
  `math.js`, `fonts/*.woff2`, `fonts.css`) and `dist/school-teacher.html` (the teacher's copy: one file, school mode, the
  teacher view's switch kept: `TEACHER_PAGE` in `src/app.js`, read once from the head like `SCHOOL`; `teacherInit` keeps
  the switch and opens "For teachers"). `server/index.js` sends `/` and `/teacher` through `served()` and serves `/math.js`
  and `/fonts/<name>.woff2` from `dist/school/` (`serveAsset`; `selfHost: false` sends the pages as built). Tested by
  `test/selfhost.js`, `test/server.js` and `test/e2e.js` (`E2E_ONLY=selfhost`, every outside request refused).
- `src/boot.js` – the start of the student page (above). UMD (`window.StepCheckBoot`; in Node the factory, for
  `test/build.js`), plain ES5, no storage, no network, never turns text into code.
- `test/build.js` – the build in Node (in `npm test`): each data piece packs and unpacks to the same value and is its
  file; the built pages hold every piece once, packed, and the modules in the order they always ran in; the start
  script run with Node's own `DecompressionStream` (data before the first module, the two messages, nothing uncaught);
  the comment stripper on hard cases (`//` in strings, URLs, regular expressions, template text) and V8's check
  noticing one changed character in a string, a regular expression and template text of the real files.
- Print pack (build step 6): `src/printpack.js` (UMD `window.StepCheckPrint`, plain ES5, after `src/links.js`):
  `pick(skills, problems, { n, avoid, seed, kindOf })` gives each skill's own problems for paper (the pool first, shuffled
  by the page's seed, a problem seen this visit only when nothing else is left and last, the kinds in `print.skipKinds`
  left out: graphs, classify, meaning questions, word answers) and `answer(p)` the last worked line for the key. The
  numbers are `print` in `src/steps-config.js` (109 of 141 skills can be printed today; `node test/printpack.js` lists
  the others). `src/app.js` "Print pack" (`PRN`, `prnPick`, `prnSheet`, `prnRecheck`, `prnSkill`): `prnSheet` draws
  `#print-sheet` (`.print-sheet`, `aria-hidden`, not drawn on screen) at the end of the body in the page's language (the
  `pr-` keys), sets `html.is-printing` (the print styles hide everything else) and calls `window.print()`; `afterprint`
  takes the class off. `PRN.seen` (memory only) holds the problems opened this visit. Two ways in: one button under the
  hand-off card's Details, "Print a recheck sheet (no answers)" (`perSkill` problems for each skill of "Recheck on paper
  another day"), and the teacher view's "Print" row (`#prn-skill`: `skillProblems` fresh problems of the open problem's
  main skill). The answer key (`.print-key`, English, a page of its own) is printed only from the teacher view
  (`#prn-skill-key`, and `-print-key` on the card while the teacher view is on). The key is for the sheet just printed
  (Step Q15): `PRN.kept` holds the last sheet of each kind (ids and skills, memory only), and `again(last, now)` in
  `src/printpack.js` says whether a press prints it again: with the key while its skills are still the ones asked for,
  without the key also only while none of its problems was opened or shown since (`prnKept`, `prnKeep`). "New problems"
  is its own button (`#prn-skill-new`, `#prn-exit-new`, `#prn-find-new`, `-print-new` on the card with the teacher view
  on; its label names the sheet) and one line under the last row says it (`#prn-note`). Tested by `test/printpack.js` and
  `test/e2e.js` (`E2E_ONLY=print`, with `window.print` replaced by a counter and print media emulated).
  Ideas step 3, two more sheets. `exitPick(skills, problems, opts)` (the exit ticket: `print.exit.problems` (3) fresh
  problems, one skill after another over the first `exit.maxSkills` skills that have a problem to print (a screen-only
  skill takes no place), only problems whose words are at most `maxChars` and whose worked solution has at most
  `maxLines` lines; a problem in `opts.avoid` never, even when none is left; one in `opts.later` (already on a sheet this
  visit) only when no other is left) and `findPick(skills, F, opts)` (the "Find the mistake" worksheet: up to
  `print.find.items` (4) items from `src/find.js`, `F.pick` so only offered items, never one whose problem's kind is in
  `print.skipKinds` (`opts.kindOf(item)`: no graph item on paper, so the "graphs are never printed" rule holds on every
  sheet), never a problem in `opts.avoid`, one skill after another, then, only while fewer than `find.minItems` (3), the
  skills `find.under` links below (`opts.prereqs`); items in `opts.later` only to fill a sheet that would be shorter than
  `minItems`; each with `F.choices`: the planted mistake and two fair others). `pick()` (build step 6) takes `opts.later`
  too: after the fresh problems, before the seen ones. Fresh (`prnAvoid` in `src/app.js`): every problem the student saw
  this visit, from what the page already keeps (`warmAvoid`: `rvUsed()`, so the check-ups' and unlock checks' questions,
  the Quick review's questions and the worked lines or answers it showed, the problems solved, `FMS.seen`, and "Today's
  session"'s problems and review questions; `PRN.seen`; every `state.session.warmSeen` "problem:" id; `ssPlanKeys()`);
  `PRN.printed` (the ids put on any sheet this visit, each with the number of its last sheet: the oldest come back first, step Q2, read from the sheet's `[data-id]` in `prnOut`) is every picker's
  `later`, so a ticket and a worksheet printed one after the other share no problem while others are left. The skills
  (`prnPracticed`): the hand-off card's rows, the main skill of the problem opened last first (`PRN.seen` keeps the
  order of opening), else the open problem's main skill. `prnExit` draws the ticket twice on one page (`.print-exit`,
  two `.print-copy` of at least 4.7 in with a dashed `.print-cut`; each copy a flex column whose problems share the half
  page, each problem's `.print-work` taking what its words leave, at least .5 in, numbered by a CSS counter on `.print-q`;
  no `overflow: hidden`: a copy that needs more grows rather than cut a problem off); `prnFind` draws each item (the
  problem, a story by its words and never its equation, "Here is a student’s work.", "Line n:" and the sample's lines as
  written, then `pr-find-which` with a blank, `pr-find-what` with the three choices A to C, each a box and its words: the
  `find-ch-` plain words when they pass the leak guard next to the item's problem, else the catalog label, as on screen,
  and `pr-find-write` with a line to write on); a new sheet moves on to another set (`PRN.findN`). The worksheet's plan is
  worked out once per skills, visit's problems, printed problems and print (`prnFindPlan`; `PRN.kinds` keeps each
  problem's kind), and its button shows only with at least `minItems` items. Ways in (`prnMoreButtons`): the same
  paragraph under the hand-off card's Details, with no answers only ("Print an exit ticket (no answers)", "Print a
  “Find the mistake” sheet (no answers)", ids `-print-exit` / `-print-find`), and the teacher view's "More to print" row
  (`#prn-exit`, `#prn-find`, and with `words.keys` the keys `#prn-exit-key`, `#prn-find-key`: the one place for them),
  with `#prn-on` under it naming the skills each sheet would be on (`prnOnWords`, English). A key (English, on a page of
  its own) starts with "Skills: …" (`prnKeySkills`), then the ticket's answers in order, or per item "Slip on line n · B
  (the English words of the sheet's choice, `prnFindLabelEn`) · Should be: <corrected line>". The link maker on
  `/teacher` (`#lk-print` in `src/teacher.js`) says in one sentence how to reach "More to print" for a skill. Nothing
  about the student is on a sheet. Each copy of the exit ticket has a blank "Name ____  Date ____" on its title's row
  (`.print-name`, `pr-name` / `pr-date`; Step Q15, decided for the owner): written on paper only, never typed into the app;
  no other sheet has one. The sheets print dark ink on white whatever
  the screen's theme (`color-scheme: light; color: CanvasText` in the print styles), with no desk color under them
  (`html.is-printing body { background: none }`). Words: `pr-exit-title`, `pr-find-note`, `pr-line`, `pr-find-which`,
  `pr-find-what`, `pr-find-write` (and the `find-` keys). Tested by `test/printpack.js` (every skill's ticket and sheet,
  fresh, offered, on paper, fair choices whose words pass the leak guard in both languages, the fill rule, `later`, a
  screen-only skill first) and `test/e2e.js` (`E2E_ONLY=print-more`: both sheets with and without the key, the page
  count of a PDF Chromium prints with its default margins, the copies measured at the printable width of Letter (739 px)
  and A4 (717 px) with long English and Spanish stories, a warm-up's problems on no sheet, a ticket and the next
  worksheet sharing nothing, Spanish at 320 px in the dark theme, nothing stored); the snapshot
  `8-hand-off-card-details.yml` carries the two new buttons.
- Adult brief (build step 7): `src/brief.js` (UMD `window.StepCheckBrief`, plain ES5, after `src/printpack.js`; it reads
  the engine, `src/problems.js` and `src/steps.js` only when called). `make(r, ctx)` gives, for a check's first flagged
  line, the slip the engine named (`mistake`, never the AI coach's pick; `safe: false` when its name says the answer, and
  then it is not named), where to look (`where`: `StepCheck.locate`'s part, mapped back to the student's own typed text,
  a sign with its term), one question to ask (the catalog's `question`, its `{n}` / `{p}` filled), the move from the last
  line that works out (`StepCheckSteps.plan`, its name and description from `data/moves.json`) and that move with other
  numbers (`StepCheckSteps.example`); `words(b)` the rows. Every piece of text passes `StepCheck.leakCheck` and
  `tellsFix` (each piece of math in it given to the engine in place of the flagged line: a piece the engine accepts is
  the corrected line, and its part is left out; the example is dropped whole). `src/app.js` (`adultBrief`, `renderBrief`)
  shows `#adult-brief` ("Helping with line n", `lang="en"`) in the teacher view under a flagged line only, worked out once
  per flagged line (`state.hint.brief`, memory only). Tested by `test/brief.js` (every flagged sample of the bank, the
  corrected line checked again with `scripts/coach-eval-score.js`'s own `tellsFix`) and `test/e2e.js` (`E2E_ONLY=brief`).
- "Like the real day" (build step 8): a switch under "Regents practice"'s button (`#rg-day`, `RGS.day`, memory only); a set
  started with it on (`RGS.daySets` by set number, `rgDaySet()`; `rgDay()` while one of its questions is on) is taken as on
  the exam day: bigger text (`html.is-rg-day` in `src/style.css`), the formula sheet open from the start, the tools line
  on question 1 (`rg-day-tools`), Read aloud for a multiple-choice question and its choices (`RA_TEXT.regents`), and the
  help of `regents.day.hide` in `src/tree-config.js` off the page (`rgDayHides`, read by `ssHides`, so every guard of
  "Today's session"'s hide list holds for it too). A choice is picked once and only "saved" is said; a shown-work question
  has "Hand in" (`#rg-hand-in`, `rgDayHandIn`) in place of Check: the lines are checked once as a Check would (class
  totals, the tree, no celebration, no mark on the sheet) and the credit is kept; a Check pressed anyway hands it in. How
  each question went is said on the end screen only (`rgDayReview`, `#rg-day-review`), and the teacher clause says the set
  was taken like the real day. Words: the `rg-day-` keys and `speak-regents`. Tested by `test/e2e.js`
  (`E2E_ONLY=regents-day`).
- Readability (build step 9): `scripts/readability.js` scores everything a student reads (`texts()`: the same sources
  as `test/wording.js`, plus the Regents practice questions' stories and the glossary) with a grade-level formula
  (`grade(text, lang)`: Flesch-Kincaid in English, Crawford in Spanish; math reads as one short word, the course's own
  math words count as short). `test/readability.js` (in `npm test`) holds every text of `LIMITS.minWords` (8) words or
  more to grade `LIMITS.maxGrade` (8) and each kind's word-weighted average to `LIMITS.meanGrade` (6), in both
  languages, and fails while `docs/readability.md` is out of date (`node scripts/readability.js --md`). A new text over
  the limit is rewritten (shorter sentences, everyday words), never listed as an exception.
- Small items (build step 10). The first hint on its own: `hints.autoFirst` in `src/steps-config.js` (false, the
  default, and it stays off; true shows hint 1 on the student's own Check that opens the coach box on a new slip, as
  help not asked for: `autoFirstHint(opts)` in `src/app.js`; never in the practice path or where `ssHides('hint')`).
  Projector view of "Find the mistake": with the teacher view on, a round shows `#find-proj` ("Show on a projector" /
  "Leave projector view", `aria-pressed`, `find-proj-` keys); on, `html.is-projector` (`fmProjectorApply`) hides
  everything but the round and sets it in big text over the whole width (`src/style.css`; step Q13). `FMS.projector`
  is memory only; Escape, the button, the teacher view turned off or leaving the topic ends it (`renderTopicBody` takes
  the class off first), and so does leaving the Practice tab in any way (the browser's Back, a tree link in the address:
  `showView`), since the class hides the bar, the tabs and the tree. The Spanish "My own problem" placeholder lost its
  "Como:" so it fits 320 px. Tested by `test/e2e.js` (`E2E_ONLY=small`).
- Core mode (the Simplify review's version 1, `proto/v1`, merged with main; `docs/review-2026-12-simplify.md` parts 3.8
  and 10): one switch, `core` in `src/look-config.js` (off since December 18, 2026, the owner's choice: `dist/standalone.html` and the artifact are the full app with every
  update of the last two weeks; `on: true` brings version 1 back, and `test/core.js` and `E2E_CORE=1` turn it on to check it;
  always off for
  `dist/full.html`, which `build.js` writes one line apart), read through `featureOn(id)` in `src/app.js`; `test/core.js`
  checks it. Main's features added after the proof each have an id (50 in `CORE_IDS`: version 1's 32, these 17 and step B's `season`) and a
  core choice by the review's rule (core = one sheet, one help button, the teacher link and the short card; the teacher's
  things stay on the teacher's side, the teacher view behind the teacher link or word; everything else off); the full
  page shows every one as main does. Kept on the core page (`core.keep`):
  - `print-skill` – the teacher view's "Print" row (fresh problems of this skill, with or without the key): the teacher's side.
  - `print-exit` – the exit ticket, from the teacher view's "More to print" row: the teacher's side.
  - `print-find` – the "Find the mistake" worksheet, from the same row: the teacher's side (paper only; the screen round stays off).
  - `link-maker` – "Make a link for my class" under "For teachers" (K24): the teacher's side, behind the teacher link or word.
  - `school` – the school-mode note: a host's switch holds on both pages; `SCHOOL` itself is never switchable (the coach
    and the teacher switch stay away under it whatever `keep` says), the id shows only its note.
  - `brief` – the adult brief in the teacher view under a flagged line: the teacher's side.
  - `note-words` – the mark and words of a line that is a note about the step (messy work): a line's status in words and
    an icon (rule 6), as the marks are.
  - `tree`, `explain`, `game` – the owner's choice of December 17, 2026 ("I still want the skill tree"): the Skill tree
    tab (world map, marks, locks, "What you just practiced", "Practice this skill"), "Explain one step" (the tree's done
    rule needed it until step C1; now it is optional writing, and naming a step is what counts) and the game layer (XP, streak, rocket, quests, missions, the Regents-ready bar), with the Practice /
    Skill tree tabs at the top.
  - `checkup`, `savecode`, `unlock`, `session`, `skill-moment` – the owner's choice of December 18, 2026 (the tree and the
    check-up are crucial parts of the app): the quick check-up, the save code, the unlock check, Today's session and
    "You finished …!", laid out as in the full app (Today's session and the check-up's button first on Practice). So
    `test/calm-budget.json` allows 11 controls since "Marked Work" and main's "Have a save code?" box (8 before, 10 for the redesign alone) and 110 words and no longer needs Check in the first window
    (`checkInView: false`). Still off: Regents practice, Find the mistake, naming, the save-code line, Learn lines.
  Off on the core page (each comes back when `keep` lists it with its `needs`):
  - `cardcode` – the card code line on the full card and the teacher view's "Read a card code": the core card (K17) makes
    no code, and the teacher page keeps its own reader.
  - `save-line` – the save code's line under "You finished …!" (needs `savecode`, `skill-moment`): the save code leaves the
    student page (O7).
  - `learn` – the Learn lines of "Today's session" (needs `session`): off with the session.
  - `pacing` – `?unit=` class pacing (needs `tree`): it steers the tree's path, the session's target and "You are here";
    on the core page a teacher's set or skill link picks the problems instead (`paceUnit()` is null and no
    `#unit-none` line).
  - `print-recheck` – "Print a recheck sheet" under the full card's Details (needs `tree`): its skills are the done rule's,
    and the core card prints itself.
  - `answer-only` – the "Try writing one step before your answer" line: a second line over the verdict; the core card already
    says "right answer in one line" (K17), and the record still runs.
  - `check-work` – "Paste work from paper" and the steps box in "My own problem": core has one sheet for the lines.
  - `regents-day` – "Like the real day" (needs `regents`): off with Regents practice.
  - `projector` – the projector view of "Find the mistake" (needs `find`): off with Find the mistake.
  - `auto-first` – hint 1 on its own on a new slip: nothing opens by itself but the rung-0 picture (it also needs
    `hints.autoFirst`, false by default on both pages).
  - `season` – the winter looks and their group in the Display panel (step B), as with `accents`.
  On the teacher page only (`core.teacherPage`; `dist/teacher.html` has no core switch, so on for every host): `reteach`,
  "What to reteach tomorrow" (nothing of it is on the student page). The teacher page knows what the student page at /
  does: `build.js` writes `window.StepCheckStudentPage` (`{ core, cardcode, pacing }`, by `featureOn`'s rule from
  `src/look-config.js`), and `src/teacher.js` (`SP`) leaves out "Read a card code" while `cardcode` is off and the
  maker's Unit while `pacing` is off, and words its maker's intro for the core page (no "Practice tab", no unit). Its
  first maker (version 1's K24) is "Make a link to one skill", so it reads apart from main's "Make a link to a standard, a worksheet or a unit"
  (one maker for both is still open). `test/e2e.js`'s `CORE_OFF` gives the teacher page the full page's values.
  `other-ways` now needs `topic-pills` (its fold is the pills' picker; review part 10.5 (h)). `note-words` is a line
  mark (rule 6): kept on every page, never off as shipped (`test/core.js` fails without it in `keep`).
  The switch matrix (`test/core.js`, `CORE_ONLY=matrix`) runs core off, core on as shipped, all off, every id kept with
  its needs (each row turns its id on, and the page's `featureOn` matches the rule for every id), every id off alone (it
  goes off with what needs it, every other id stays on) and a few bundles; each row also checks 0 page errors, a flagged
  Check and the first hint. "All off" is the one row that turns nothing on, by design. `CORE_ONLY=new` checks the new ids
  on both pages, and that each off id comes back on screen when kept (the card code reader, the answer-only line, the
  unknown-unit line, the steps box); `CORE_ONLY=flows` the review's flows and the door's last rung (V1-05);
  `CORE_ONLY=fixer` the fixer's review after the merge (below); `CORE_ONLY=aria` the core page's own screen-reader
  snapshots in `test/aria-core/` (the door's rung 1 that can't name a move, its example rung, hint 2 with the door again,
  K17's card), re-recorded on purpose with `CORE_ARIA_UPDATE=1 CORE_ONLY=aria node test/core.js` (say so in the commit).
  `test/e2e.js` runs on the full page; with `E2E_CORE=1` it runs only the sections in its `CORE_RUNS` (the teacher page's
  `reteach`) and names every other one as left out, since they press controls only the full page has. The one help door
  (K18; `coreNextPress`, `doorRungs`, `doorExample` in `src/app.js`):
  ladders A′ (a slip with no name) and B (no slip yet) end on K07's shared example choice, as ladder A's rung 3
  (`builtInHint(3)`) and "See an example" do: when rung 1 named a move, first an example that shows that move (the
  examples file's for the problem's own skills with a step of it, `exampleShowing`, then the move's own template), then
  the examples file for the problem's own skills, then the move's template only of the student's family and never on a
  story (`templateExample`); none on a special line (`templateLineOk`) or a special-case problem (`next.neverEnter`,
  O13). A lone letter over a fraction not in lowest terms (x = 18/9) is `simplify-number` (`src/steps.js` step 1b,
  `reducible`), and its template is an equation that ends the same way (`simplify-number-statement`: Solve 4x = 12,
  x = 12/4, x = 3, `why-simplify-fraction`). The example is chosen also when "What's next?" can't plan the line: rung 1
  then says `door-unknown` ("I can’t name the next move for this line yet. A similar example can help."), or on an empty
  sheet `door-unknown-problem` ("… the first move for this problem …"), and the example is rung 2, so no ladder is "1 of
  1" with an example to show (the Simplify review's part 10.5 (b), V1-05 and V1-03; `doorExampleLevel` draws it with
  `exampleCard`). The fixer's review after the merge: the leak guard's second lock on pictures and the example card's
  guard check against the problem on the sheet before its first Check too (`sheetProblem()`: the last Check's problem,
  else the engine's reading of its text); the door has a copy under the newest rung (`#door-again`, `#btn-hint-again`,
  the door's words and count, drawn by `doorRender`) that shows while the door's own row is out of the window (an
  `IntersectionObserver`, `DOOR.rowInView`) and is out of sight until the keyboard reaches it while that row is in view,
  so the window holds one door; on a phone the math keys step aside on the student's own Check (`.keys-tucked`) and
  come back when a line takes the focus; Check and the door sit right under the lines on a graph problem too
  (`coreCheckRowPlace`; the grid's "Write this line" checks the line itself); a solve's move sentence names the line on
  screen when a note line came before it (`celeMove` maps `doneStep`'s line through `nmLineIdx`); the header's buttons
  stay at the left while working (core has no eyebrow); `prnOnWords` names only the sheets whose buttons are on. `core.setLinkOn` (version 1's G6, a set link turning core on for the
  visit on any page) is false. Teacher links on the core page go through the same `src/links.js` (`where`, `items`,
  `extras`, `pSafe`, the `links.core` numbers in `src/steps-config.js`) into version 1's set bar (K23); the full page keeps
  "From your teacher" below. `docs/teacher-links.md` ("On the core page") lists every place the two read a link
  differently. The hand-off card is `teacherCard()`: version 1's per-problem card (`hpCard`, K17) on the core page, main's
  closed card with its card code (`hoCard`; the card code is format 2, which also carries `unnamed-repeat` and a focus
  "cleared by the end", and still reads format 1; format 3 since Step Q15 for a card with a problem left unfinished) on the full page. On the full card the face's words are
  `src/cardcode.js`'s (main's: "a prerequisite gap (a foundation skill)", "fixed alone"), and the rows under Details are
  `src/app.js`'s in K09's words ("the same foundation slip came up more than once"); the browser checks hold both (an open
  wording choice). The teacher page carries every practice problem, so its dashboard names a generated one by its own
  words, never "pool-…" (main's names it by its skill). `src/link.js` and `test/link.js` are gone (their checks
  are in `test/links.js`).
- Teacher links (build step 5): `src/links.js` (UMD `window.StepCheckLinks`, plain ES5, after `src/session.js`) reads
  `?skill=<id>` (up to `links.maxSkills` skills), `?standard=<code>` (`A.REI.3`, `AI-A.REI.3`, `a-rei.3`: `standardKey`)
  or `?set=<id>,<id>` (in that order, up to `links.maxSet`) from the address (`parse`; set, then skill, then standard, then
  `?find=<id>`, which gives skills with a round and no problems: step Q13)
  and gives bank problem ids (`resolve`: a skill's own problems, hand-written before the pool; a standard's skills taken
  in turn; at most `links.maxProblems`). The numbers are `links` in `src/steps-config.js`. `src/app.js` (`linkSet`,
  `linkOn`, `topicList`, `linkTopics`, `linkNone`) works the set out once, never stores it, and opens Practice on the
  topic `'link'` ("From your teacher", the first pill, `#link-intro`) with its first problem on an empty sheet; "Next
  problem" follows the set; the problems are bank problems in every other way (progress, class totals by their id). A
  link it can't use opens the page as usual with `#link-none` (role status). The teacher view's "Teacher link" row copies a
  link (`?set=` for the open problem, `?skill=` for its main skill; `linkCopyRow`, `linkUrl`, keeping `class=`) and shows
  no problem id (review 12-6). `sound=off` anywhere in the address keeps the page's soft sounds off (`soundOff`, step Q10;
  it opens nothing by itself). `scripts/teacher-links.js` writes
  `docs/teacher-links.md` (every standard and skill with its link and problem count); `test/links.js` (in `npm test`)
  fails while it is out of date. Words: `tab-link` and the `link-` keys. Tested by `test/links.js` and `test/e2e.js`
  (`E2E_ONLY=links`).
  Ideas step 2, typed problems: `?p=<problem>`, one `p=` per problem (up to `links.maxTyped`, 12, each at most
  `maxTypedChars`, 200; written with `encodeURIComponent`; the order set, p, skill, standard). `parse` keeps a hand-typed
  "+" a plus and reads an address a form or `URLSearchParams` wrote again (a space as "+": `readings()`, a space first
  after a word or around a sign, "4+-+x", "2x+%3D+10"). The page's own `setClassInUrl` writes only the `class=` piece of
  the query, as text, so it never writes the typed problems again (review: "4x - 2 (x - 1)" came back as another
  problem after a reload). `resolve(link, { analyze })` reads each with the engine (`typedCheck`: not empty, not too
  long, no control character, no web or mail address, `analyze(text).ok`, not a meaning question, whose key would be in
  the address; a problem with no verb gets "Solve " or "Simplify " in front, `withVerb`, only when the engine reads it
  the same) and gives each an id of its own (`link:1`, never a bank id), its words in `typed` and the rest in
  `skipped`; the same problem twice (as the engine reads it, `problemKey`: "Solve: 3x+5=20" and "3x + 5 = 20") once.
  `src/app.js`: `linkTypedText`, `linkTypedNow()`
  (the sheet holds one), `ownTopic()` (`'custom'` or a typed link problem: what the "custom" checks of the teacher view,
  the picture-card record, the click record and `attemptSkills` read), `bankTopic()` false for it, `problemText()` its
  words, `problemKey()` `custom:…`, so it is a typed problem everywhere (class totals `custom`, a hash in the tree's
  record, no skill guessed). The list shows it as a problem button; `#link-skipped` (`link-skipped-1` / `link-skipped`,
  one short line) says how many could not open; none readable is `#link-none`. Every link (any kind): the picker fold
  stays open while the topic is `'link'` (`pfSync`), the session's card and `#ss-opt` wait while it is (`ssLinkQuiet`;
  the tree tab still offers the session), and the set's last problem, finished, shows `#link-done` (`link-done`,
  `linkAtEnd`) in place of "Next problem". The teacher view's "Teacher link" row on a typed problem
  (`ownTopic()`, also "My own problem") copies `?p=` (`linkCopyRow(null, null, text)`, `linkTypedOk`).
  "Make a link to a standard, a worksheet or a unit" on the teacher page (`LK_TITLE`; "Make a link for my class" until step
  R9's review, which is still the name of the student page's own maker; `src/teacher.js` `lk…`, English only; the panel is
  built once and moved into `#t-main` on every render, above "Delete all class data" on the dashboard): A standard (picked
  at first), One skill (last: only for a unit or another class's code, which the first maker does not add) (selects from
  `window.StepCheckLinkMaker`, `scripts/link-maker-data.js`: units, skills and standards with their counts by the rule,
  every problem id), A unit only (`lkUnitOnly`), Problems from the app (`idsFrom`: ids or pasted `?set=` links; unknown ids named), My own worksheet
  (`worksheet(text, analyze)`: one problem per line, a "1." / "2)" / "a)" in front left out, each line it can't read named
  by its number in the teacher's words (`lkLineNote`: a line with no math is "a heading or directions", a common wording
  like "Find the value of x: …" or "… (show your work)" gets words the engine reads, `suggest()`, never applied by
  itself; then `#lk-tip`, "Start each problem with Solve, Simplify, Factor or Evaluate, then the math."), the same
  problem or past 12 named too), the class code (`classCode`; follows the dashboard's code until the teacher types in
  the box, and again for another class, `lkSyncCode`, which takes away a link made without it; a wrong shape is an
  error). The panel is on the first screen and the dashboard, not on the screen with a new class code (`renderMade`). `write()` gives the query; the base is
  `studentBase()` (`/` beside `/teacher`, `standalone.html` beside `teacher.html`). "Copy link": the clipboard, else the
  older copy command, else the link selected and one line saying Ctrl+C (inside a frame too; never `window.open`).
  `dist/teacher.html` carries the engine (as `window.StepCheckTeacherEngine`, run once math.js loaded), its config and
  `src/links.js` (the student page's copies, comments out), and `window.StepCheckMathJs` (`build.js`: the address of
  `src/shell.html`'s math.js line and the SRI hash of node_modules' copy, which must be that version). `lkLoadEngine`
  adds the math.js `<script>` (`integrity`, `crossorigin="anonymous"`) only when "My own worksheet" is picked, so the
  dashboard runs no code from the CDN; a "Make the link" pressed while it loads runs once it is ready. The worksheet is
  read in the browser and never sent. Tested by `test/links.js` and `test/e2e.js` (`E2E_ONLY=links-plus`: the typed set
  in English and at 320 px in Spanish, the skipped line, Next, the last problem's line, the fold on at 1280 and 390 px,
  the teacher view's `?p=`, class totals `custom` with the six fields, typed problems with spaces kept in the address and
  read the same after a reload, the maker for each kind by mouse and keyboard, no CDN code before a worksheet, the SRI
  hash, a failed copy, a class code made after a link, the dashboard at 320 px dark, and the maker inside another site's
  frame; the e2e math.js mocks send the CDN's `access-control-allow-origin`).
- "What to reteach tomorrow" (ideas step 4; the teacher page only, nothing new on the student's screen or on the server):
  on the dashboard, in "Plan the next class", whatever days the tables show (step R9; until then in the 7-day view
  only), from the last 7 days (`reteach.period`), `#rt` (`.t-reteach`, h3 `#rt-title`) shows
  the top `reteach.top` (3) mistake types of the totals the server already sends (`periods['7'].mistakes`: problems per
  type), each a card `.rt-item` (`data-mistake`): the catalog's `label` (h4) and "Came up in n problems." on one line
  (`.rt-head`), "Ask:" and the type's question as asked at the board, and a closed native `<details>` "Warm-ups (3)"
  (`.rt-warm-box`, summary `#rt-n-warm`) with `reteach.warmups` (3) warm-ups easiest first (`.rt-warm`). No answer is on
  the screen. "Print for the board" (`#rt-print`, `rtPrint`; its note `#rt-print-note` promises no number of pages) draws
  `#print-sheet` (`.print-sheet.rt-sheet`, `data-kind="reteach"`, `aria-hidden`, English) at the end of the body with the
  student page's print styles (`.print-sheet`, `html.is-printing`, `afterprint`) from `src/style.css`, which the teacher
  page carries. The board's part is for students: titled "Warm-ups" (`RT_SHEET`), each type numbered by its `name` (the
  student page's `mt-<id>` words), its question with no "Ask:" and its warm-ups; no catalog label, count, class code or
  name. Then `.print-key` (a page of its own, for the teacher): "Answer key", each type numbered by its catalog label,
  "Ask:" and its question, its answers (a story's "(or an equivalent equation)", "(… inequality)" for an inequality).
  While it prints, `document.title` is "Warm-ups" and the address has no `#` part (`rtAddress`: `history.replaceState`,
  no new entry, no hashchange), since browsers print both in their header and footer and the dashboard's carry the class
  code and the key; both go back on `afterprint`, or on the next press or key where a browser never fires it.
  The dashboard printed as it is (`printPlainStart` / `printPlainEnd` in `src/teacher.js`): Ctrl+P or Command+P is
  caught on `keydown`, the title becomes "Teacher dashboard · Algebra Step Checker" and the address loses its `#` part, then
  `window.print()` runs on the next turn; `beforeprint` does the title for the browser's menu Print, whose footer address
  Chromium reads before the page hears the event; both go back on `afterprint` or the next tap.
  `src/teacher.css` prints it at 15 pt for a document camera: a type may run on to the next page (each warm-up whole,
  headings and questions kept with what follows; a stats week takes up to 3 pages for the board). Fewer than
  `reteach.minSlips` (5) slips of the types it names, only "Other or unclear", or no type in `reteach.minEach` (2) problems:
  one line each (`#rt-few`, naming what is not counted), no list and no button. `src/reteach.js` (UMD
  `window.StepCheckReteach`, plain ES5, the teacher page only): `pick(mistakes, config, { label, has })` → `{ total, need,
  each, enough, rows: [{ id, n }] }` (most first, ties by label as the table sorts them; a type under `minEach` is not a
  row but counts toward the total; `reteach.skip`, `['other']`, and types with no warm-ups left out of the rows and the
  total; counts that are not whole numbers above 0 ignored) and `ask(question, board)` (a catalog question with "{n}" or
  "{p}", which points at a student's own line, is replaced by `board`; any other is itself; a capital first).
  `scripts/reteach-data.js` (`build()`, read by `build.js`) gives each type but the skipped `{ name, ask, items }`: `name`
  from `mt-<id>` of `src/strings.js` (English) or its `NAME` map for the six types the student page has no words for;
  `ask` with its `ASK` map, a board question for each of the 15 catalog questions that point at a line (the build throws
  when one is missing or unused); `items`, the type's first warm-ups of `data/warmups.json` by level with their answers
  worked out by the engine at build time (an item's `answer`, a story's equation, a meaning question's key letter with its
  English words, else `answerText`; the text shown is the problem, a story's words or a meaning question's English stem
  and choices, never the engine markup), except the two slope slips (`slope-flipped`, `rate-ignores-x-step`), whose board
  warm-ups start from two points (`POINTS`; the answer is the engine's for `slopeCheck`, (y2 − y1)/(x2 − x1), since the
  engine can't read "the slope through two points"; the student page's warm-ups for them are unchanged). So the dashboard
  needs no math.js for it. The numbers are `reteach` in `src/steps-config.js` (the student page carries the line, 0.1
  KB). Words: English, in `src/teacher.js` (`rt…`) and the two maps. Tested by `test/reteach.js` (in `npm test`: `pick`
  hand cases with `minEach`, every question as asked at the board (never "the new line" or "the line before", one or two
  sentences, kind words, the leak guard against its warm-ups), every board name, every warm-up's answer finished by the
  engine, the slope questions, the built page up to date, ES5), `test/server.js` (the totals answer unchanged, the page's
  rules on the server's own totals, no route of its own, the served page carrying the box) and `test/e2e.js`
  (`E2E_ONLY=reteach`: the box above the table, the top 3 with older slips and "Other or unclear" left out, the tie by
  label, each card's and the box's exact text (so no answer), the warm-ups closed and opened by keyboard, print by
  keyboard, the title and address at print time (`PRINT_STUB` keeps them) and back after, a PDF with the browser's header
  and footer read back by pdftotext where installed, the board's page and the key exactly, print media, two PDF pages on
  Letter, a stats week's pages, the key's inequality words, the 30-day view with no box, Refresh, 320 px dark, forced
  colors, the four one-line cases, nothing stored, only the totals asked for; and `classTotalsChecks`, `E2E_ONLY=classes`,
  with a too-few line and a phone box).
- `src/teacher-plan.js`, `scripts/checkin-data.js` – the class plan's screen on the Teacher app (step T2): "See a sample class"
  on the first screen (or `teacher.html#sample`) opens "This week" for the made-up class: no sign-in, no server call,
  nothing stored or sent; the screen and every printed sheet say "Sample class: made-up students". `create(kit)` (the kit
  is `src/teacher.js`'s own helpers, links and printing) draws `TP.plan(model, edits)`: the class's skill and why, three
  groups (press a name: why, in counts, and "Move to …"), Monday to Friday ("Change": trade two days, leave a piece out),
  the unit skill by skill. Every change goes on one list; Undo takes the last off, "Start over" all. `words` holds every
  sentence as a function of the plan (what was counted; never a cause, never the AI). "Print this plan" (the teacher's),
  "Print warm-ups and check-in" (no student's name, no group, the key on its own page), a group's 3 warm-ups (the reteach
  sheet). `scripts/checkin-data.js` picks the printed questions from `data/diagnostic-items.json` (never a practice problem; a
  check-in's are never a warm-up's). build.js writes `StepCheckSampleClass`, `StepCheckTeacherRules` (from
  `src/tree-config.js`) and `StepCheckCheckinData` into `dist/teacher.html`. Tested by `test/teacher-plan.js` (in `npm test`) and
  `test/e2e.js` (`E2E_ONLY=teacher-plan`).
- `src/teacher-views.js`, `src/teacher-charts.js` – the class plan's three other screens (steps T3 and T4), opened from the tabs "This
  week", "Skills", "One student", "Did it work?" (`go()` and `show()` in `src/teacher-plan.js`; each has its own address: `#sample`,
  `#sample-skills`, `#sample-student-6`, `#sample-worked`, so Back works). "Skills": every student on every skill of a unit (`TP.grid`), an icon
  and a word per box, never color alone; one Tab stop and the arrow keys (the ARIA grid pattern); pressing a box says what
  was counted (`words.facts`); then the class's three charts. "One student": the group and why, "Time to try something
  different" (`student.underAim` check-ins in a row under `student.aim`), three charts by week, the next 3 skills with a
  reason each (`words.NEXT`), the mistakes that repeat (their questions from `scripts/reteach-data.js`), every skill so far. `StepCheckTeacherCharts.make(h, o)`
  draws one measure by week with plain HTML and one SVG line, no library: one axis, one color (parts are told apart by
  their fill: solid, striped, empty), a sentence that says what it shows, and the same numbers as a table under it. A week
  with no check-in is a gap. Practice is called practice; only check-ins are called results. `window.StepCheckTeacherViews`
  / `StepCheckTeacherCharts`, plain ES5. "Did it work?" (`worked`): a lesson the teacher writes down is a kind from a list
  (`TP.LESSONS`), a skill, class numbers and a day, never typed words (`TP.lessonOk`); `TP.compare` puts check-ins before and
  after side by side: "Too early to tell" until `compare.after` check-ins after, "Too few" under `compare.questions` a side,
  and never a cause (`words.CAREFUL`). "Keep it" (`keep`): the plan as a JSON file and back (`packPlan` / `readPlan`, which
  leaves out anything it doesn't know), two spreadsheets (`skillRows`, `weekRows`; names only when "Include names" is
  ticked); files are made in the page, nothing is sent. The research behind it, each source marked with how far it was
  checked: `docs/research/individualized-instruction.md`. Tested by `test/teacher-plan.js` and `test/e2e.js` (`E2E_ONLY=teacher-plan`, G to K).
- `src/teacher-progress.js`, `src/teacher-progress-config.js`, `scripts/sample-class.js` – the class plan, the groups and
  each student's progress for the Teacher app (the owner's plan of January 1, 2027, steps T1 to T5). Step T1 is the rules
  and a made-up class; the screens are `src/teacher-plan.js` and `src/teacher-views.js`. Rule 4 stands: nothing here reads, stores or sends a real student's data.
- `server/study.js`, `src/study.js` – the record by class number (step T5, January 2027), OFF unless `CLASS_STUDY=on` (never in school mode).
  Turning it on needs the school's written yes (`docs/privacy/student-progress-decision.md`, 1.12); rule 4 stands. Off = today's behavior: no
  number box, no new message, `/api/study` is "not found". The server part: `createStudyStore` (one file per class, rows by number 1 to 40 and
  day, pruned by `CLASS_STUDY_KEEP`), `validateStudy` / `validateCheckin` (any other field refused), move, delete a day, a number, a class. The
  page part (pure, ES5, `window.StepCheckStudy`): `numberOf`, `row()` (the one message per press of Check, sent by `studyCheck` in `src/app.js`
  after `countCheck`), `readLink` / `questions` (`?checkin=<skill>.3,<skill>.2`, held-out check-up items, never one a guess can answer; the
  skills with none are `checkin.paperOnly` in `src/teacher-progress-config.js`) and the check-in's `init` / `step` / `view` (no hints, never a note on a right step, never
  says whether an answer was right, one message at the end). `src/app.js`: `numBar`, `wk…`; the number lives in `Classes.num`, memory only,
  never in the address. `src/teacher.js` (`ST`, `st…`) opens `src/teacher-plan.js` on the real rows (`S.tools` is set only then; `S.sample`
  only for the sample): names pasted in the tab and never sent, the check-in link, fix or delete, one number's record as a file. Words: `num-`,
  `wk-`. Tested by `test/study.js`, `test/server.js` and `test/e2e.js` (`E2E_ONLY=checkin`).
  A record is `{ today, unit?, students: [{ num 1-40, name? }], rows, checkins }`: one row per check and one per check-in
  question, with ids, counts, days and yes / no only (`FIELDS`; `check()` refuses any other field). `model()` reads it
  once; `state()` gives one student's state on a skill ("got" is 3 solved alone on 2 days or 2 check-ins passed;
  "recheck", "help", "working", "little", "none"); `gaps()` the earlier skills that hold a student back (a skill with no
  data is `unknown`, never a gap); `classSkill()` the first skill of the unit most are ready for and most have not
  finished; `plan(m, edits)` the week, its three groups (`earlier`, `track`, `more`) and the skills after it, worked out
  again from the teacher's list of edits, so undo is taking the last one off; `grid()`, `weeks()`, `trend()`, `student()`,
  `nextFor()`; `compare()` ("Did it work?": check-ins before and after, "too early" until three after, never a cause).
  Every suggestion carries a reason code, and none comes from the AI. The stuck / same-mistake / answers-only thresholds
  are src/tree-config.js's, passed in as `rules`; every other number is in the config. `scripts/sample-class.js` builds
  the made-up class (24 first names, ten weeks) from a fixed seed (`node scripts/sample-class.js` prints it). Tested by
  `test/teacher-progress.js` (in `npm test`: hand-made classes, every edit undone, 250 random classes, the sample).
- Class pacing (ideas step 5): `?unit=<region>` in the student page's address names the skill tree's region (the
  `unit` of `data/skills.json`) the class is on; `src/links.js` `unit(search, units, config)` reads it (`{ raw, id }`; an
  empty `unit=` is none; the first `unit=` of the address; a value that does not decode is `{ raw: '', id: '' }`, an
  unknown unit) and `unitKey(text, units, config)` gives the region id from the id itself or a word of
  `links.unitAliases` in `src/steps-config.js` (capitals do not matter and every run of characters that are not letters
  or digits is one "-", so every region's English name works, the older "Ground work (grades 6–8)" through the alias
  `ground-work-grades-6-8`: `test/links.js` reads each name, and the link maker's; never a word two units could mean:
  `test/links.js` checks "linear", "exponents", "roots", "graphs" are not aliases), '' when the map does not have it. It
  goes with `class=` and any teacher link: the link's set (set, p, skill, standard) is the Practice list and the
  session's card waits for it as before (`ssLinkQuiet`), the unit steers the path. `src/game.js` `pace(pathIds, { unit,
  cat, statusOf })` -> `{ ids, from, unit, under }`: `under` is the skills of other units that lead into the unit (not
  done, under a skill of the unit that is not done through skills that are not done: a done skill is in place, so an
  open skill only under it opens nothing more in the unit; each with its fewest links up); 'unit' when a skill of the
  unit on the path is open or working (ids: the path's skills of the unit, in its order); else 'route' (ids: the path's
  open or working skills of `under`, the fewest links up first, then the path's order, then the unit's own skills); else
  'none' (the path as given); `from: null` with no unit. `src/app.js` (read once, memory only: `UNIT`, `unitLink()`,
  `paceUnit()`): `gamePathAll()` is the old path, `gamePace()` steers it, and `gamePath()` (next on the path, the quest,
  the session's target, "You are here", the check-up's done screen) is the steered one; `paceStart(list)` keeps only the
  check-up's starting points the steered path holds (in 'unit' and 'route'; all of them in 'none'), for `ssTarget()` and
  the tree's "You are here"; `leastFresh()` (the quest's refresh) prefers the unit's least fresh done skill. In 'route'
  and 'none' one line says why (`paceWords`, `paceLine`, class `unit-pace`, never `.ss-pace`, the session's "change of
  pace" box): `#ss-unit` under the Practice session card's note (and in the start button's `aria-describedby`),
  `#ss-tree-unit` on the world map's session box, `#qc-unit` on the check-up's done screen (under `#qc-why`, in `#qc-go`'s
  description) and `#ss-learn-unit` on the lesson (step Q6), and `#hud-unit` under "Next on your path" when no session is offered;
  not on the session's other steps. The words: 'route' "Your class is on {unit}. This skill comes first." (the skill named just
  above is one of the route's), 'none' "You are done with {unit} for now, so this skill comes next."; the unit is named
  (`branchName`: "Ground work"; no student reads a grade band, step Q14). The tree tab's first mount opens on `#branch-<unit>` only when the
  student can practice a skill of the unit now and "You are here" is in it (`paceOpensRegion`, `treeMount`; `treeStateFns`
  is what `TE.realStates` reads), unless something asked for another view (a tree link in the address, naming the
  skills, a skill opened from Practice); else the world map, as with no unit (a region of locked skills is no place to
  land). Regions off the way carry `#pace-region` ("Your class is on {unit}.", `.te-pace`, an icon and words) through
  `treeRegionNote` (before the region check's offer, `qcRegionNote`), in 'unit' and 'route' only, never on a region with
  a skill of `under` (the student climbs through it), and never while the tree is the picker for "Which skills did you
  use?" (`NM` active, as `qcOfferOk`); nothing is ever locked by it. A unit the map does not have: `#unit-none`
  (`link-none` style, `role="status"`, `data-i18n`: "This link names a unit the app doesn’t have. You can practice as
  usual.") over "Pick a problem", and the page as usual. The teacher view's "Copy a link" keeps `unit=` (`linkUrl`). The
  link maker on `/teacher` has "Unit (optional)" (`#lk-unit`, `lk.unit`; `LM.units` from `scripts/link-maker-data.js`):
  with a kind's value the summary adds "Students’ suggested practice follows the unit …"; with the default kind ("A
  skill") and no skill picked (`lkUnitOnly`) it makes a link that only sets the unit (any other kind with nothing picked
  or typed keeps its "Pick … first" line); with a unit the summary also says only students who open the link follow it
  (on a class's dashboard: share it in place of the join link at the top). `write()` puts `unit=` last (an id of
  letters, digits and "-" only). `docs/teacher-links.md` has a "By unit" table (`scripts/teacher-links.js`). Words:
  `pace-route`, `pace-none`, `pace-region`, `unit-none` (EN and ES). Tested by `test/game.js` (section 9: an oracle of
  its own that stops at done skills, a done skill in the middle of a chain, the review's record), `test/session.js` (the
  target for every unit and three records, and 120 random records: every route skill and the target lead into the unit),
  `test/links.js` (7e) and `test/e2e.js` (`E2E_ONLY=pacing`: a new student's route with its line, the tree on the world
  map with the focus on the tab, no note on the regions on the way, none while naming, a new student's Ground work
  opening at "You are here", a save code where the unit changes the pick and every skill keeps its status, nothing left
  in the unit, an unknown unit and one that does not decode, Spanish at 320 px in dark with the language switch, a set
  with a class code and a unit, the link maker's picker, its words, the kinds that keep their line and the dashboard's
  summary, and its link opened).
- School mode (build step 4): one switch set by whoever hosts the page, never by a student's link. The page reads
  `<meta name="stepcheck-school" content="on">` in its head once as it starts (`SCHOOL` in `src/app.js`): `AI.init` makes
  no call and `AI.usable()` is false (no coach, no photo reader, the AI pill away), `teacherInit` takes the teacher switch
  and the "Teacher word" box out of the page (even with `?teacher=1`; a stored toggle is not read), and `schoolInit` shows
  `#school-note` (`school-note`: the coach is off, the checker and the built-in hints still work). `server/index.js` with
  `SCHOOL_MODE=on` adds the line to the page it sends (`schoolHtml`, `SCHOOL_META`; gzipped or not), says `school: true`
  and `configured: false` on `/api/coach/status` and answers `POST /api/coach` with 403 `school_mode`; the teacher
  dashboard and class totals are unchanged. For a static host `node scripts/school-page.js` writes `dist/school.html`
  (not committed). Nothing in the address or the storage turns it on or off; a meta line that says anything but "on" is
  not school mode. Tested by `test/server.js` and `test/e2e.js` (`E2E_ONLY=school`).
- "Check my work" (build step 3), the second way in: a quiet "Paste work from paper" button (`#cw-open`, `cwOpen`,
  `cwOffered`) sits in `#ss-opt` under the session card (after the optional check-up's button; not on "My own problem"
  itself) and opens "My own problem" with a steps box (`#own-work`, `O.work`, memory only; shown before a problem is used,
  under "Is this your problem?" and after the button). "Yes, use this problem" puts the pasted lines on the sheet
  (`cwLines`: trimmed, empty lines out, at most 30) and checks them at once as the student's own Check (`cwCheck`: the class
  totals, the tree and the look-again mark as for any check); the focus lands on the first line to look at, else on the
  verdict. Words: the `cw-` keys. Tested by `test/e2e.js` (`E2E_ONLY=check-work`); the snapshot `1-type-a-problem.yml`
  carries the box.
- "Answer only" and answers tried without work (build step 2): `src/steps.js` `ownLines(r)` (the student's own lines of a
  check: not empty, not a note, not a copy of the problem), `answerOnly(r, solution)` (finished with one own line, on a
  problem whose worked solution has `answerOnly.minSolutionLines` lines or more) and `guessTried(r)` (a flagged answer
  alone, "x = 7" or "7", as the engine read it). The numbers are `answerOnly` in `src/steps-config.js` (`guessTries` 2,
  before the warm-up's third try; `kinds`). Since step C1 a bank solve that is answer only is practice
  (`progress.answerOnlyCounts` false; the page says `strip-answer`, `band-why-answer` and `tree-do-answer`), and
  `noStep(r, solution)` holds back a problem said again in other words after answers were tried with no work (`guessSaid`,
  `saidAgain`): a step is a line the checker is sure is a move (`sureMove`, the line before read either way round), an
  equation with a side that is new math (`newSide`, "8 = 2x"; never the answer in other words) or numbers worked out
  (`workedOut`), and nobody is asked for one on a problem where the checker is sure of none in the worked solution;
  `test/answer-only.js` tries every worked line of the bank. The solved event carries `answerOnly`, `src/progress.js` keeps the key on the skill (`r.answerOnly`, memory only, not in the save
  code), and a later check of the same problem with work sends `work-shown`, which takes it off. `handoff()` gives
  `totals.answerOnly` and a row's `answerOnly`; the card reads "Finished alone: 3 (1 with the answer only)". Two different
  answers tried with no work on one problem (`state.aoTried`, memory only) show the `ao-nudge` line over the feedback;
  `tree.aoNudged` counts those problems per skill for the flag `answer-guessing` (move `show-one-step`; `handoff.answerGuessing`
  in `src/tree-config.js`). Tested by `test/answer-only.js` (in `npm test`) and `test/e2e.js` (`E2E_ONLY=answer-only`).
  Trial step 3, guessing: `aoBare(r)` (a bank problem with steps, one own line) and `aoGuess(r)` (that line a flagged bare
  answer, `guessTried`) in `src/app.js`. A guess names no slip: `D.pickMistake` is replaced by `'other'` for the look, the
  coach box and the class totals, and the verdict says `look-guess` ("Line 1 doesn’t work yet. Write one step first,
  then check."); the answer alone (`answerOnly`) earns the with-help
  amount (`gameSolved(skills, clean && !ao, …)`, `why: 'answer'`, the line `game-xp-answer`) and counts on the
  tree once a step is shown (step C1; no second solve XP; no fix earns XP of its own since step D2, a bare answer after a guess included). `test/e2e.js` `E2E_ONLY=guess` (the review's 5x − 7 = 3x + 9 with x = 2, 4, 8, in English and
  Spanish, on a class server).
- "What is it asking?" (step-asking; the owner: "make the questions and diagnostic ensure that the kid truly knows what
  the question is asking"; the quick check-up and word problems only, a plain equation stays as it is): `src/asking.js`
  (UMD `window.StepCheckAsking`, plain ES5, after `src/steps.js`; reads the engine, `src/strings.js`, `src/steps.js` and
  the `asking` section of `src/steps-config.js`, the one place for its switches and numbers: `on`, `where` ('checkup',
  'word'), `skipKinds` (interpret, classify: already a pick), `ownWords` (`minChars` 3, `maxChars`, `skipBoth`: step Q6), `pick` (`tries` 2),
  `findLine`, `proof` (`minSteps` 1); `on: false` is the page as it was). In the quick check-up and its region checks a
  plain question skips own words and the pick (the owner's choice of December 19, 2026, to keep the check-up short, the
  minutes unchanged): `plainCheckup(P, cfg, { story })` is true when its engine kind is in `checkupPlain` ('expr',
  'statement'), it has no story and `checkupPlainSteps` is false; `askQc` then makes its record with both off (`askFresh`'s
  `plain`: the answer box at once, no Find line, the step proof as before, logged `words: 'off'`, `pick: 'plain'`, left out
  of "Read the question"), so 44 of the 159 questions the check-up can ask keep the two steps. `build({ text, story, storyEs, where })`: the
  goal from the engine's reading (`formGoal`: kind, verb, letter, solution set; a Simplify whose letter group is
  multiplied is "multiplied out", never "shorter"), on a story its "Let w be …" words in both languages (`letOf`, the
  same letter, no math or kept-away word) or the unit its question asks for (`askedUnit`, `UNITS`), two misreadings in
  the order of each goal's list (`GOALS`, `STATS`; another quantity of the story, an equation for the story, x for y, a
  shorter expression for a value ...), every choice, the hint and the Find line through `StepCheck.leakCheck` in English
  and Spanish (a story's with its target as the model), different in both languages, in an order from the problem's own
  text; else `ok: false` with `why` ('kind', 'goal', 'choices'). `pickInit` / `pickStep` / `pickView` (a miss: one hint
  sentence, that choice off; after `tries`, the right one with an "Answer" tag; never a loop; a miss is never help),
  `ownWordsOk`, `proof(r, { lines })` ('proven' / 'answer-only' / 'not-done': finished work counts with a step of the
  student's own the engine accepts before the answer, `ownLines`' rule plus no swapped copy of the question and no
  answer twice, unless the question's worked solution has one line), `teacherSummary(rows)`. Words: the `ask-` keys
  (`ask-g-…` goals, `ask-stat-…`, `ask-q-…` quantities). `src/app.js`'s "What is it asking?" section: `ASK` (memory only:
  `ASK.word` for the bank story on the sheet, `ASK.qc` for the check-up question on screen, each dropped with its typed
  words when another opens; `ASK.log`, the teacher's rows, never the words), `askWord`, `askHold` (`#work.is-asking` keeps
  the sheet, its tools and Check away while the first two steps show; `focusLine` and `pageFocusLine0` go to the box),
  `askDraw` (the own-words box, the three choices, then "Your words: …" and "Find: …" over the work; ids `ask-…` on the
  Practice tab in `#ask`, `qc-ask-…` in the check-up's `#qc-ask`), `askRender` (from `renderProblemLine`), the check-up's
  question screen in `renderQuick` (the answer box after the two steps; a question whose item has `lines` over 1 takes a
  textarea, "Show one step, then your answer.", Enter for a new line, Ctrl+Enter to send) and `qcAnswer` (an answer alone
  is asked once, `ask-proof-once`; a second one sends `{ type: 'answer', right: false, unproven: true }`, a miss like any
  other, so a second question at the same level). Not in Regents practice, the path, Which, Find the mistake or the core
  page (`coreOn()`, version 1 keeps its calm sheet). Each check-up item carries `lines` (its worked solution's length,
  written by `scripts/content-gen.js`); `src/diagnostic.js` passes it to the question screen and keeps `unproven` in
  `quickResult`. `test/quick-sim.js` models the proof (`PROOF_MODEL`, its own random stream: no change with no noise;
  with noise false credit 2.1% → 1.1% in the quick start, 5.5% → 2.3% with region checks; `test/diagnostic.js` prints
  the table off → on). Since December 20, 2026 the check-up has neither the two steps nor the proof (`where: ['word']`,
  `proof.on: false`: "The opening check-up" above), so the simulation runs with the proof off and the quick start's 2.1%
  is a listed miss. Teacher (English, ids and counts): one clause under the hand-off card's Details ("Read the
  question: n of m right first time", `askTeacherClause`, `#…-ask`) and a row per problem in the tutor view
  (`askTutorRows`, `#ask-tutor-table`). Tested by `test/asking.js` (in `npm test`: every word problem and check-up item,
  the counts printed, scripted students, the proof's hand cases, the switches, ES5) and `test/e2e.js`
  (`E2E_ONLY=asking`); every older browser check runs with it off (`NO_ASKING` in the page openers; `{ asking: true }`
  or `E2E_ASKING=1` turns it on). `docs/privacy/privacy-review.md` has its paragraph.
- Natural work (ideas step 1; the engine, and nothing new on the screen). Story side work (review item 246): in word
  mode on a story whose answer is one number (`P.numeric`: a Simplify or Evaluate target), a line with no letter and
  only "=" whose worked-out sides use only the target's numbers (or an earlier side line's result) and are worth a part
  of the target (any piece of it, one signed term of one of its sums, or the sum or product of two or more terms or
  factors of one of its sums or products, in any order: `storySide(P, L, trees, known)` in `src/engine.js`) is
  `status: 'side'` when true ("5 + 1 + 13 + 9 + 12 = 40" then "40/5 = 8" on a mean; "3 · 7 = 21" on "Evaluate 5 + 3m for
  m = 7"; "−3 · −2 = 6" on 2x² − 3x for x = −2); with its result off, where it would be the student's equation, it is
  `false-arithmetic` and not the model line. Before any line checks out, a sum or product of the story's numbers with no
  "=" ("5 + 1 + 13 + 9 + 12") is side work too (never one with a division, a root or a power: "9√3/9" on 9/√3 is a try
  at the whole problem). Side work alone is `state: 'incomplete'` with `fin-side-work` ("Your side work is correct. Keep
  going until a line answers the question."), never `no-steps`. A line worth no part of the target, or with other
  numbers, keeps `model-mismatch`; a plain Simplify problem (no story) is judged as before, while Regents practice's
  word items (`checkOpts` in `src/regents.js`, `word: true`) get side lines too. On a problem with no letter at all
  (`letterFree(P)`) an "x" between two numbers is read as × ("2 x 9 = 18": the phone's first keys have x), in `check()`,
  `locate()`, `follows()` and `normalizeMap(raw, P)` alike (`timesX`). On a story, a last line of words with one number,
  the value of the last line that checked out ("The mean is 8 goals"), is a note about the step (`sentenceAnswer`; a
  story with one unknown, never with "not", "at least", "or", "equals" ...), and a word label in front of a chain of number work ("mean = 40/5 = 8") is read like
  "mean = 8" (`NUMBER_LABEL_CHAIN`). The page starts an empty line, not a copy, after a story's number line with "=" or a
  line the last check called side work (`sideWorkAt` in `src/app.js`), and a side line's mark is read once ("Side work,
  set apart from your steps"). The decimal comma (review item 248; the owner: a decimal wherever it is clear, in any
  language): `normalize()` and `normalizeMap()` read a comma between digits with no space after it as a decimal point
  (`DECIMAL_COMMA`, `decimalComma`: "x = 2,5" is 2.5, "x ≈ 3,33", "√6,25", "2,4x", "4(2,5) + 8", "(−2,5)^2"), the rule
  the data kind reads "r ≈ 0,85" by; never a thousands comma (three digits after it unless the whole part is 0: "1,000"
  is 1000, "0,125" is 0.125), a list ("1,2,3": a comma right before or after the number), a point alone in its
  parentheses ("(2,5)", "(-2,5)"; not after a number, a letter or ")" and not before a power or "("), the comma between
  two equations ("2x+y=5,3x-y=10", a system) or a comma with a space ("x = 2, 5" and "x = 2 or x = 5" stay two answers).
  A comma that may mean either is read both ways (`commaRead` in `check()`, by the comma's digits through `COMMA_READ`):
  when the decimal reading leaves the line needing another look and the list reading checks out ("x=4,5" on a quadratic
  with roots 4 and 5, "x=-3,3"), or a thousands comma does and the decimal does not ("x = 2,625" on 4x = 10,5), the
  other reading stands; else the decimal. A line with a comma read as a decimal carries `readAs` ("x = -3.3": the
  teacher view's Notes say "read as …"), "See what you found" labels the student's own "2,5", and on a system two
  numbers alone ("2,5", "2, 5") are the point (`BARE_PAIR`). The leak guard reads a decimal comma the same way
  (`answerSpellings`: "0,125", "x ≈ 0,333"; also "1,125" as 1.125 and "2,000" as 2000, to stay on the safe side).
  "What's next?" on a story whose answer is a number plans its first piece of number work (or substituting on an
  Evaluate story), not "Write the equation from the words". Tested by `test/cases.js` (NW1 to NW25, DC1 to DC31, the
  leak cases DCL1 to DCL7; RV144 and RV146 read "2,5" as 2.5; a case's `expect.readAs` checks each line's reading) and
  `test/e2e.js` (`E2E_ONLY=natural`: the words, marks, Enter, "What's next?", the picture and the teacher's Notes).
- Messy lines (build step 1): before checking a Solve, Simplify, Factor, Evaluate, system or literal-equation problem
  (`cleanable(P)`), `check()` reads each line through `StepCheck.lineSpan(raw)` / `cleanLine(raw)`: step numbers,
  "Step 2:", bullets and a label before a colon in front; check marks, "!", smileys, "<-- answer", a note in
  parentheses and a tail of words ("x = 4 is the answer", "x = 4 hours", "8x − 2  combine like terms") at the end; two
  steps joined by an arrow ("2x = 8 → x = 4", read as the last one). A line that is only a note ("subtract 3 from both
  sides", "/2 /2") is `status: 'empty'` with `note: 'words'` (the page shows "a note about the step"); a changed line
  carries `tidy` (what was checked) and keeps `raw`. Words that change the meaning stay and the line is not read
  (`not`, `extraneous`, `isn't`, `prime`, `and`, `or`, `when` ...: `MS_REFUSE`, `MS_KEEP`), so a turned-down answer is
  never taken as the answer. `locate`, `follows` and `normalizeMap(raw, P)` read the same span; the page passes the
  problem (`lookRange`) and uses `lineMath(line)` wherever it reads a line's math. `test/messy.js` (in `npm test`)
  writes the bank's right work in 18 messy ways and fails on any false flag, unread line or lost planted slip;
  trial step 2 adds `stepTail(text)`: a line that does not work out as written, ending in a step note of a sign that
  touches its number after a space ("2x+6=14 -6", "2x=8 (-6)", "x=4 /2"; "both sides" is a word tail already cut), is
  read without it only when it then checks out (`check()`), so a slip is never hidden ("x + 2 = x + 5", spaces around
  the sign, is math);
  `node test/messy.js --write` rewrites `docs/messy-work.md`, which `npm test` checks is up to date.
- `test/check.js`, `test/e2e-part.js`, `test/check-selftest.js` – `npm run check` in parts (December 2026): every file of
  `test/all.js` and every part of `test/e2e.js`, one less than the cores at a time (at most 4), the longest first. A browser
  part is one section function the whole run calls on a line of its own (`await usedChecks(browser);`), read from the file,
  so a new section is a part by itself (a section that only calls other sections, like `fixes2026Checks`, gives each of
  them); everything else is the part "main". A part that fails runs once more alone to help
  find the cause and still counts as a failure. One after another they no longer fit in GitHub's 60 minutes. A new long
  section can go in the `LONG` list, so it starts early. `test/check-selftest.js` proves the parts are the whole.
- `test/cases.js`, `test/run.js`, `test/terms-check.js` – engine tests (terms-check.js
  holds the rules every `StepCheck.terms()` result must keep; `cases.js` also holds the
  `rewrite` hand cases, and `run.js` fuzzes `StepCheck.rewrite`); writes `test/REPORT.md`. A case's
  `expect.facts` checks the V3 facts, and `run.js` guards that every public fact holds ids and written terms
  only, never the corrected line or the answer.
- `test/explore.js` – explore mode in Node (in `npm test`): eligibility, scripted and
  random students, every written line ok in `check()`, no total before its line, timers,
  quick-check limits, config overrides, teacher summary. Also the picture cards for mistakes (V3): the
  chooser table (owner examples, practice samples, the 98-line slip corpus), the picture leak tests on every
  card in English and Spanish (scene drawn as written with no group open, number line with no landing spot,
  every word, label, DOM text and aria label against the corrected line, each kind's total and the answer),
  the flip demo (other numbers, engine-checked), a 300-slip fuzz and the `mistakes` config switches.
- `test/pilot.js` – the V5 like-terms pilot (in `npm test`): each solution complete, each sample's planted mistake,
  each likely mistake named and given its listed picture card, the cards' words through the leak guard in English and
  Spanish, and the review sheet up to date.
- `test/fading.js`, `test/clicked.js` – the practice path (1200 generated problems, worked lines, Finish lines,
  leaks across a visit, scripted and random students, config overrides) and the click record (scope, help kinds,
  the why question, config, a privacy fuzz). Both in `npm test`.
- `test/progress.js` – the skill tree's progress rules in Node (in `npm test`): the catalog (all 141 can be finished
  now since Part 4, none coming soon, 4 open at the start; coming soon is tested on a trimmed catalog; the numbers move with the content and are printed by the test), the done rule and its config, locks, the tutor's unlock, working on it, the
  refresh glow, a student who finishes everything in order, a 4,000-event fuzz, privacy, ES5; Part 2 adds the
  hand-off card at every flag's threshold, the varied and spaced conditions, the wheel-spinning guard and `suggest()`;
  the six improvements' Part 2 adds the `reviewed` event (section 4r, with the save code round trip) and
  `handoff()`'s `extra.recheck`.
- `test/diagnostic.js` – the check-up in Node (in `npm test`): the plan, each question's final answer accepted by the
  engine, never a question a guess can answer, 600 simulated students on the page's plan (with the check-up items) and on
  the bank-only plan (no false credit; all decided with no cap; at least 80% right with the cap of 17 on the page's plan:
  81.3% over 125 skills at Part 4, 80.9% over 104 at Part 3, 83% over 79 at Part 2; a student who knows everything
  gets at least 40% of the page's plan known since Part 4, 50% before; the test's own output carries the live numbers), the credit
  rule's probes.
- `test/savecode.js` – the save code in Node (in `npm test`): round trips, every typo and swap caught, forgiving input,
  versions, lengths, what a code holds, save and load with the progress record, ES5.
- `test/cardcode.js` – the card code in Node (in `npm test`, about 2 seconds): the lists (every skill and catalog mistake
  numbered, every handoff flag and move placed and worded, the flags in `handoff()`'s order), 12 codes made by the page
  before Step Q15 that still read the same, 20,000 random cards and the
  cards of 3,000 random visits through `handoff()` round-trip (their items are `short.items`), every typo and swap
  caught on 400 codes (dropped or added characters printed), forgiving input (a copied "Card code:" label too) and every
  reason (the kind lines send the teacher to the student, never to the student's screen), a save code never read as
  a card code nor the other way, a privacy fuzz (names, text, work, dates and class codes added never come back), the
  words of every item and `draw()` on a stand-in DOM, the lengths (printed), ES5, the built pages.
- `test/game.js` – the game layer in Node (in `npm test`): the Regents weights and their source, the path, XP, streaks
  and freeze days, abilities, the rocket (helped solves at half weight), bosses (original, finished by the engine), the
  quest, the XP kinds (never zero, never taken away), class pacing (`pace()` on four records and every unit, the
  nearest first, the session's target and the quest from the paced path), ES5. `test/which.js` – "Which move comes first?" in Node (in
  `npm test`): S1–S10 verified by the engine, the bins, the state machine, the unlock rule, mixed sets, `moveTaken`, `firstMoveOf`.
- `test/find.js` – "Find the mistake" in Node (in `npm test`, about 25 seconds): every offered item checked again
  without the module (first flagged line = the planted line, the planted mistake named, the choices real, different and
  fair), every fix path through the engine, the fresh problem's move, scripted and random rounds, the leak guard on
  every message, label, hint and page word in English and Spanish, the teacher rows (ids and counts only), the words
  (every `find-` key of `src/strings.js`), ES5. Prints the per-skill table.
- `test/speak.js` – reading math as words in Node (in `npm test`, about 4 seconds): 164 English and 152 Spanish table
  cases, every spelling the engine reads and every key of the math keyboard, every text of the app read in its
  language (never thrown, empty or with a raw symbol; only words and digits from the text), 20,000 random strings,
  and the voice choice (never a voice that is not on the device, never another language), ES5.
- `test/review.js` – the "Quick review" in Node (in `npm test`, about 15 seconds): which skills are due, the picks on
  hand-made and random records (oldest first, the later-day slot, branches interleaved, never two from a skill, never a
  guessable or used problem, the three-line preference), every problem that can be asked finished by the engine and
  each worked line checked, scripted and random students through the flow (the redo, "Not today" and the second offer,
  the `opened` swap), the save code round trip, the teacher summary (ids and yes / no only), ES5. Prints how many
  skills can be reviewed (122 of 141 today) and why the others cannot.
- `test/session.js` – "Today's session" in Node (in `npm test`, about 7 seconds): the target and the one start button,
  the plan for every skill of the real bank (the steps, every skip rule, the Finish problem checked by the engine, the
  two mixed problems right before the last question, never a problem the review asks), a clean session for every
  skill (step C2: all 141 are done today after it), the flow (the last question decided
  on its first Check, the hide list, a story's answer with no equation, Stop and Keep going, the last question left
  out), the closing data (one sentence, never a count), the teacher's data and words (the tutor-only line), the quest
  counts, scripted and random students, the `ss-` words in both languages, ES5. Prints the table of full, shortened
  and no sessions per kind of student.
- `src/glossary.js`, `data/glossary.json` – "Math words you can tap" (six improvements, Part 1, item 2): 48 terms in
  English and Spanish, each with the forms that match, a one-sentence meaning and a tiny example ("range" has two
  entries: the data meaning and the function meaning). `mark(text, lang, {data, seen})` cuts one block of text into
  pieces, `{text}` or `{text, term}`, that always join back to the text: whole words only, the longest term first, the
  first time a term is written, at most `glossary.perBlock` (2) a block, never against math, and a word that is also
  everyday language only when the words around it fit (the `near` / `avoid` / `needs` / `skip` lists are data in the
  file). `safeEntry(id, lang, problem, {leak, shown})` gives the card's words with the example only when it is safe next
  to the problem: it passes `StepCheck.leakCheck` (also with its letter changed to the problem's), does not look like the
  problem (`glossary.alike`), does not state a result that is the problem's whole answer (the term's `gives` list in the
  data file, `alike.answer`: "crosses the x-axis at (2, 0)" is held back next to a problem whose answer is x = 2), and
  the problem is not answered with a word or a choice (then no example for any term, so
  a missing example never points at the answer). `dataProblem()` / `dataSkill()` say when "range" is the data meaning.
  The numbers are the `glossary` section of `src/steps-config.js`. UMD (`window.StepCheckGlossary`, the data as
  `window.StepCheckGlossaryData`, inlined by `build.js` without the file's `about` note), plain ES5, no DOM, storage,
  clock or network. `src/app.js`'s "math words you can tap" section: `glMark(el, data)` turns the math words of a block
  already on the page into buttons (`.gl-term`, with the mark right after it in `.gl-keep` so the two stay on one line: the name is the word as written, so the sentence reads the same and
  "Read aloud" reads it whole) in the problem line, a story, a hint (the AI coach's too, as text pieces), the coach's
  message over the box, the check-up's and the unlock check's question, the warm-up, the "Find the mistake" problem and
  the skill's description in the tree's drawer; never in another button, a choice, a title or the student's lines.
  `glOpen` shows one card (`#gl-pop`, a labeled dialog in the page's flow right under the block, so it covers no line
  and fits 320 px), `glEntry` checks the example against every problem open right now (`glProblems`: the Practice tab's,
  a warm-up's, the check-up's, an unlock question's), and Close, Escape, a tap outside, a second press, Check, a new
  problem, the tab or the language close it, with the focus back on the word. Words: `gl-` keys. Nothing is stored or
  sent. `scripts/glossary-count.js` counts the math words in everything students read (the list was chosen from it).
  Tested by `test/glossary.js` and `test/e2e.js` (4y, `E2E_ONLY=gloss`); the older browser checks step over the dotted
  words when they press Tab (`tabKey`).
- `src/review.js` – the "Quick review" (six improvements, Part 2, item 4): retrieval practice on skills that are
  already done. `due(cat, state, today)` (done skills last fresh `review.minDays` or more days ago, oldest first),
  `pick(cat, state, today, { problems, seed, count, codeDay, used, skip })` (`review.count` questions, never two from a
  skill, one slot for the later-day check: a skill done on one day only first (step C2, `again`), else one whose
  freshness is the save code's day, the rest oldest first, branches interleaved; a
  question is a bank or pool problem of that main skill with a worked solution of `minLines` lines, never one a guess
  can answer, a plain one before a story, then one with `preferLines` (3) worked lines or more when the skill has such
  a one left, never a used key, its final answer finished by the engine), `judge(question, typed)` (`StepCheck.check`:
  finished = right; unreadable or a step on the way = one more try) and a pure `init` / `step` / `view` / `offerAgain`
  / `teacherSummary`. Right: "Still got it", a `reviewed` event to `src/progress.js` (fresh today, "ready for a refresh"
  cleared; done never goes back) and `review.xp`. Not right: the problem's own worked lines with their move names,
  `reviewed` not ok ("ready for a refresh"), "Practice this skill" and one redo of the same skill as the last question
  (one try; it never changes freshness or XP; step Q4: "Question n of m" never changes its m, the redo is not counted
  in it and is named "One more try on this skill", `rv-redo-title`). An `opened` event (a question's problem was opened on the Practice tab,
  where every help is: `rvOpened` in `src/app.js`) swaps a question still to come for another problem of its skill, or
  leaves it out with no result. Ids and true / false only; every number is the `review` section of
  `src/tree-config.js`. UMD (`window.StepCheckReview`), plain ES5, no DOM, storage, clock or network. `src/app.js`'s
  "Quick review" section draws one box (`#rv-box`) in one of three places: under "Welcome back" and over the map after a
  save code loads on the tree tab (`reviewOnCode`, `#rv-slot-tree`; step Q4), under the feedback of the first problem solved after "Not today" (`reviewSolved`; a second
  "Not today" ends it for the visit), and at the top of Practice when "Today's session" asks
  (`reviewOfferOnPractice(focus)`); `reviewRunInSession(host, { count, questions, onDone, stop, practice })` runs it
  as the session's first step (not when the stand-alone review was taken, or declined twice, this visit:
  `reviewHadCard`). What was typed is kept only while it is on screen (`run.typed`, `run.yours`). No hint, example or coach on a question; "Read aloud" and the math words stay
  (`reviewOpenProblem` is one of `glProblems`). A problem whose worked lines were shown counts as solved with help if
  it is solved later this visit, and "Practice this skill" opens another one. A review answer is not a solved problem
  (no streak, quest or count) and the class totals hear nothing. Teacher: one clause under the hand-off card's Details
  (`reviewTeacherClause`), the rows in the tutor view (`reviewTutorRows`). Words: `rv-` keys. Memory only; nothing is
  stored or sent. Tested by `test/review.js` (in `npm test`, about 15 seconds) and `test/e2e.js` (4z,
  `E2E_ONLY=review`).
- `src/session.js` – "Today's session" (six improvements, Part 2, item 5): one ready-made session on ONE target skill.
  `target({ startHere, worked, path, statusOf })` (the check-up's first starting-point skill that is not done, else the
  skill last worked on this visit while it is open (step R7, `youNow` in `src/app.js`), else the next on
  the path), `primary()` (the ONE primary start button of a tab: the session, for a new student too; the quick check-up is optional
  and never a tab's start button, since November 2026; since December 20, 2026 the full page opens on it first, below
  under "The opening check-up"),
  `reviewCard()` (the stand-alone "Quick review" card only after "Not today" on the session, or on the tree tab beside a
  just-loaded code), `gather()` / `plan()` (the steps that will really happen: Review, Learn, Practice with a "Finish"
  problem 1 when the skill has no attempts yet, two short problems of other skills right before the last
  question, "One more on your own", Done; a progress line, no timer), a pure `step(state, event)` with `view()`
  (`view().hide`: what the page takes away until the first Check of the last question), `closing()` (ONE sentence about
  the last question, never a count), `teacherSummary()` / `teacherWords()` (ids, counts, yes / no; the `tutorOnly` part
  never reaches the card or the student), `questCounts()`, `exitVerdict()`, `finishLine()`. UMD
  (`window.StepCheckSession`), plain ES5, reads only the `session` section of `src/steps-config.js`. `src/app.js`'s
  "Today's session" section shows it: `ssWay()` (the one start button; `#ss-box` on Practice, `#ss-tree` on the world
  map, right after the check-up card; `ssOptRender` draws the optional check-up's outlined button and its note in `#ss-opt`
  under `#ss-box`; since feel review 4.9 the quest box and "Next on your path" name the skill with no button of their own), `ssSend` / `ssEffect` (the effects), session problems on
  the usual sheet (`ssOpen`; they go through `runCheck`, `progressCheck` and the class totals like any problem; a
  Finish problem counts as help `partial`), the last question (`ssExitPending` sends the student's Check through
  `ssExitCheck`; `ssHides(what)` guards the hint ladder, "See an example", "What's next?" and its idle offer, Explore,
  picture cards, every `AI.json` call and Find the mistake; `#ss-sure` holds "How sure are you about this answer?" by
  the Check button; a Check that does not count, which includes a story's answer written with no equation yet, puts
  the focus on the one line that says why), "Stop for now" / "Keep going" (a problem opened outside the session stops
  it for now: `ssLeft`; the last question worked on meanwhile, from its topic list or as a typed copy under "My own
  problem", is left out: `ssOutside`), the plan's problems (never a problem the review step asks or its redo:
  `ssGather` picks the review's questions with the plan; a problem shown in "Find the mistake" is never the last
  question),
  the closing screen, and the teacher text (`ssTeacherExtra` for the card's item 2 and the recheck list through
  `handoff()`'s `extra.exit` / `extra.recheck`, `ssTeacherClause` under Details, `ssTutorRows` with the private line;
  "first seen in the app today" is said only when no save code was loaded this visit).
  The session is today's quest (done when it ends or by the quest's old rule). The check-up's student-facing markers
  say "Your starting point" (`qc-tag`, `qc-start-here`; `tx-tier-0` keeps "Start here"). Words: `ss-` keys. Memory
  only; nothing is stored or sent. Tested by `test/session.js` (in `npm test`, about 7 seconds) and `test/e2e.js`
  (4zb, `E2E_ONLY=session`).
- Step C2, one clean session finishes a skill, for a brand-new student too. `session.interleave` is 2 and
  `session.levels.mixed` 1: two short problems of two other skills (`related()`: done skills first, else skills that are
  open, `session.related.open`, the target's own region first; `mixable()`: level 1, never a warm-up item, never a
  problem that lists or uses the target, `usesTarget`, never a stuck skill, `avoid`; a pick-one question only when nothing
  else is left; of a skill's short problems first the one beside which the Learn step keeps its lines and its picture,
  `learnClear`, since the leak guard holds back a picture whose words could give a later problem away) come right before "One more on your
  own", which is then the spaced solve; it is also the varied one (`exitMixed()`: every mixed problem was finished right
  before it, so `src/app.js` `msSolvedEvent` sends the solve with `mixed: true`). A Finish problem counts as help and is
  never among the solves. Naming a step is asked once, after the last question (`explainLeft`). The closing screen says
  where the skill stands (`ssCloseState`, `#ss-close-state`: done today, done, the one thing left
  with "Name a step" when it is the naming, else "One more session with no hints can finish it."), over the code, and the code and "Done for today" stay in the window
  a student lands on from 320 px up. `src/app.js` `finishedBy` / `finishedNew` / `fullyBy` say what a check did to a
  skill: "You finished …!", its 100 XP and the save-code line come once, when it is done for the first time; a later
  day's solve says "fully done" (`tree-fb-again`, `rv-fully`) and pays nothing twice. `test/session.js` plays a clean
  session for every skill that gets a full one and prints any that can't finish (none of 141 today); `test/e2e.js`
  `E2E_ONLY=clean` (part of `session`) does it on the page: the session, the tree, the code the same day and the next.
- Step Q6, the session's steps say true things and ask less. (1) Line 1 done for the student brings no asking steps
  (`asking.whenGiven` false; `src/asking.js` `firstStage` / `nextStage`, `askFresh`'s `given`; the "Find: …" line stays),
  one Skip skips both (`asking.ownWords.skipBoth`), and the feedback box is empty while they show (`quietReady` asks
  `askHold`); `askRender` draws the feedback and the step's notes again when the sheet opens. A story is still a skill's
  Finish problem when it has no plain one (`session.plainFirst`). `teacherSummary` says 'given' ("not asked (line 1 was
  done by the app)") and 'skipped', out of the count. (2) `session.exit.ask` is 'optional': the first Check of the last
  question counts with "How sure are you?" blank. `ssExitSkip` ("I'd like hints") over typed lines sends the engine's
  verdict with `exit-skip` and runs that Check (`ssExitRan`, shared with `ssExitCheck`); with nothing typed the result is
  "not yet (the student asked for hints first)"; "Write your work first …" goes once something is written
  (`ssExitTyped`). (3) `SSN.doneDay` (memory only; the day a session was finished, dropped
  when a code from another visit is loaded) and `ssDoneToday()`: the strip and the tree's box say `ss-done-today` with an
  outlined "Do one more session" (`ss-more`, `ssStartWords`; never in `LOOK_START`'s filling), no "Not today", stops,
  pips or pace line; `ssCleanSheet` puts a fresh plain problem of the "You are here" skill on empty lines, and
  `ssClose` lands at the page's top with the focus on `#ss-note`. (4) `ssDrawLearn` starts with the skill's name
  (`h3#ss-learn-skill`, the step title's description; "The idea" and "An example" are h4). (5) `paceLine` on the
  check-up's done screen and the lesson. Tests: `test/session.js`, `test/asking.js`, and in `test/e2e.js`
  `sessionTruthChecks` (in `E2E_ONLY=session`: whole sessions with no opt-outs; every button and line a session note
  names is on the page while the note is), with checks in `asking`, `learn` and `pacing`.
- Step Q4, the save code is offered, coming back works, leaving asks first (`src/app.js`; memory only; the code format
  is unchanged). (1) The closing screen shows the code (decision 6, above). (2) Leaving: `leaveLoses()` is true while
  `saveUnseen()` (done skills, XP or solves over `tree.seen`, which `saveSeen()` sets whenever the code is copied, loaded,
  or shown by the closing screen or the "Your code" panel; the box under "You finished …!" does not count),
  `checkupLoses()` (a check-up with a card answered or an answer typed, until its done screen is left; not a stopped one),
  `sessionLoses()` (a session under way, not a stopped one) or `linesLose()` (lines the student typed and has not
  finished; never the sample or a line done for them). The page never blocks leaving. (3) Back inside the check-up: `QH`,
  `qhSync()` (called by `renderQuick`) gives each card after the first a history entry with the same address and the
  state `{ qc, n, r }` (which run, how deep, how many entries of the run are under it; nothing about the student), and
  `qhPop()` turns the browser's Back into the check-up's own `back`; the card's "Go back" steps the history back too, a
  check-up that ends goes back to the entry it began on, and Forward shows the card that is there. From the first card
  Back leaves the page. The full check-up has no entries. A new `pushState` or `replaceState` must keep the state of a
  check-up card's entry (`qhState()`, `setClassInUrl`). (4) After a code loads: `tree.back`, `backRender()` (`#tree-back`,
  the first thing in the strip `#tree-you`: the heading `#tree-back-title` with the focus, `#tree-back-line`, the strip's
  own XP, streak and "Start today's session", then `#tree-back-see` "See my tree", which lands on the map's heading; while
  it shows, `.is-back` hides the quest, the goals and the path line, and after a code the check-up's button is a quiet
  one) and on Practice `prBackRender()` (`#pr-back`, in the box's place, both buttons outlined; then only its line stays).
  `backDone()` puts it away at the first thing the student does next. (5) `hoCard`'s closed card has its code first
  (`hoCodeLine` right under the title) and `hoLand(card)` puts it at the window's top with the focus on its title.
  (6) `saveAgain(id)`: a code that does not read keeps the focus in its box with the code selected; joining a class puts
  the focus on `#class-text`, not on "Leave class". `E2E_ONLY=comeback`.
- The Learn lines (ideas step 8): `data/learn.json` holds, for every skill, 2 or 3 short lines in English and Spanish
  that explain the idea of the skill before its worked example (`skills: { id: { en: [...], es: [...] } }`, the
  writers' rules in its `about`: at most 12 words a line, a piece of math counting as one, one sentence, grade 6, no
  "wrong" / "incorrect" / "failed" / "test" / "score", math between backticks written so the engine reads it, line n in
  Spanish with the same math as line n in English, never an answer of a bank or pool problem of the skill, a rational /
  irrational line naming both words or neither). Shown ONLY in the Learn step of "Today's session", above the worked
  example: `scripts/page-data.js` packs the `skills` part as `window.StepCheckLearn`; `src/session.js`
  `learnLines(data, skill, lang)` cuts a skill's lines into pieces `{ text, math }` ([] for a language with none, never
  the other language's), and `plan()` takes `learnLines` (how many; `gather()` passes it on): the Learn step happens with
  lines or an example (`{ id: 'learn', skill, example, lines }`; `kind: 'full'` still needs the example). `src/app.js`:
  `ssIdeaFor(skill, keys)` (the lines in the page's language, none at all when one of them, or all of them together,
  fails `StepCheck.leakCheck` against a problem of the session), `ssDrawLearn` (`ul.ss-idea#ss-idea`, one
  `li.ss-idea__line` a line holding one `p.ss-idea__text`, so a word's card opens inside the item and the list holds
  list items only; each piece of math in `span.ss-idea__math` through `mathNodes`, in the math face, an inline block
  that stays whole when it fits and wraps only when it is longer than the line (the quadratic formula at 320 px with the
  largest text); the lines at the body's size; `glMark(p, data, seen)` on each line with one `seen` for the list, so
  each math word is dotted once; above the example card; the Read aloud slot `session` says `speak-learn`, `speak-idea`
  with no example or `speak-example` with no lines, and `RA_TEXT.session` reads `.ss-idea` then the example), the
  heading `ss-learn-title` "Learn the idea" (it can come after Review). While a session runs, `glProblems()` holds every
  problem of the session (`ssPlanKeys`), so a word's card in the Learn step (or on problem 1) holds back an example that
  gives away a problem coming later. `test/learn.js` (in `npm test`, about a second): every skill covered in both
  languages (the coverage failures come last, one per skill), each rule above, `StepCheck.leakCheck` of each line and
  of a skill's lines together against every bank and pool problem of that skill (`D.base`, `D.pool`) in both languages
  (and the guard itself noticing a line that tells), no line saying such a problem's one-number answer (0 to 12, or 100)
  as a word after "is" / "es" / "=" / "equals" / "vale" (the leak guard reads digits only), the reading level
  (`scripts/readability.js`), `learnLines()`, the packed data piece, and `docs/learn-review.md` up to date:
  `node scripts/learn-review.js` writes it (every skill's lines by unit, English with its Spanish under it, then the
  math words a student can tap in them as `src/glossary.js` marks them, for a teacher to skim and to check that each
  word's card fits the line; a teacher reads the lines there, nowhere in the app). The lines are also read by `test/wording.js`
  (`learn ` in `NEW_KEYS`), `test/speak.js` and `scripts/readability.js` (the kind `learn lines`; run
  `node scripts/readability.js --md` after an edit). Browser checks: `E2E_ONLY=learn` (the lines above the example by
  keyboard, each a paragraph in its item, each math word dotted once, a math word opened and closed with its card inside
  the item, Read aloud reading the lines then the example, Spanish at 320 px with each piece of math whole and in the
  math face, the lines alone with no example, the example alone with no lines, a line that names a session problem's
  answer held back, the "x-intercept" card holding back its example next to a later session problem, the quadratic
  formula at 320 px with the largest text and no sideways scroll, nothing stored or sent). Memory only; nothing is
  stored or sent. `data/glossary.json` skips "zero power" (as "zero exponent"), so "zero" there is not a function's
  zero.
- The hand-over docs (ideas step 9; docs and one script, nothing new on the student's screen; the review's app fixes are below). `docs/tryout-guide.md`: a one-week
  tryout of today's app for one or two teachers (before the week: the host or the Artifact link (adults only), the class
  code, the link maker with its class code and unit, the pacing link, print sheets from the teacher view; each day what
  to do and one board line; the end of the week: the reteach box, card codes, what to collect and never to collect; real
  work into `test/real/` by its README's rules). Its button names are the page's; keep them so when a label changes.
  `docs/screen-reader-checklist.md` brought up to date (flow 1's steps box, 7.2's "Like the real day" switch, 8.4's print
  buttons and 8.5 pressing one, flow 9 above under `test/aria/`). `scripts/spanish-terms.js` (not in `npm test`): `TERMS`,
  each English classroom term with its Spanish spellings as patterns (a `catch` pattern finds spellings not listed yet),
  over every Spanish word a student can see (`corpus()`: `src/strings.js` `es`, the glossary (its `forms` counted apart,
  "the glossary taps it too"), the worked examples, the Learn lines, the warm-ups, the move names, the skill names, the
  practice pool, the check-up items, Regents practice, the formula sheet and the engine's `es ? '…'` graph words); per
  text the longer of two overlapping matches wins; writes `docs/spanish-terms.md` (a term with two or more spellings: each
  spelling, how often, where by id, a blank "Teacher's pick" column; then the terms checked and spelled one way). Run it
  after a Spanish wording change. The README's "Checking the AI coach" has the owner's steps for the real run, with the
  key kept off the screen, out of the shell's history and out of every commit.
  The review's fixes (ideas step 9): `TERMS` read "rango intercuartil", "igual" and "similar" in the singular, the
  "dashed line" catch finds an adjective with no word before it ("Punteada …"), an intercept's word never counts the form
  name "forma pendiente-intersección", and a term's `notMath` page words (the counters "Tarjeta 1 de 10 como máximo",
  the nickname "Rango seguro") are left out of its count and named under the tables; `corpus()` also reads the Spanish
  column of the engine's `GR_PHRASES`, `GR_LABEL_TEXT` and `FN_DIR_TEXT` (each engine text once). In the app: the picker
  fold (`pfSync`) stays open once the student pressed a pill or another way to practice (`PF.userTopic`), and never
  closes on a way to practice, when the session's card comes back (it hid "My own problem", "Find the mistake" or a
  topic opened on a teacher link: `E2E_ONLY=links-plus` 1c); "To finish …, explain one step below." (`tree-fb-explain`)
  shows only when explaining is the last thing left (`TE.leftToDo(v)` is `['explain']`; since step Q2 the full page says
  it over the open box instead, `more-need`; since step C1 only the older rule, `explanation.written`, asks for words); "Practice this skill"
  (`practiceSkill`) skips a problem finished this visit (`state.session.finished`), whose repeat would not count; a save
  code with no done skill says `save-loaded-none` ("Your XP and streak are loaded."); the teacher
  dashboard names a generated problem "A practice problem: <skill name>" (`problemName` in `src/teacher.js`, from
  `pool-<skill>-<n>` and `window.StepCheckSkills`); the teacher view's key button is "Problems with the answer key"
  (the key of the sheet just printed since Step Q15; "New problems" is its own button). `test/aria/` runs with the fold on, and its flow 9 checks step 9.0 (the pacing line
  read with "Start today’s session") and the steps that open a fold first (1.2, 1.9, 5.1, 6.4, 6.6).
- `src/regents.js`, `data/regents-items.json`, `data/regents-reference.json` – "Regents practice" (six improvements,
  Part 3, item 6): a short mixed set in the format of the Regents Examination in Algebra I, original questions only.
  The rules, as a pure module: `offered(doneCount)` (from `regents.minDone`, 8, done skills), `set({ items, seed,
  statusOf, mixAll, setNumber })` (6 multiple choice, 2 two-credit, 1 four-credit; every third set a six-credit Part
  IV item in its place; each slot's category by the `game.regents` midpoints, then a skill, then an item; at least one
  grid item: when the draw gave none, a grid skill picked evenly among the grid items of the set's kinds takes the
  place of one slot of its kind, so the grid question is not always the four-credit one; done and working skills only
  unless "Mix in every topic"; fewer than `set.minItems`, 5, questions and the set mixes in every topic by itself,
  `autoMix`), `choiceOrder(item, seed)`, `mc(item, choice, isFirstTry)` (a right first pick earns the 2 credits and is
  a guessable problem's solve; another pick names the catalog mistake behind that choice), `credit(item, checkResult,
  lines)` (modeled on the June 2026 Rating Guide's General Rules: full credit; 1 off for each computational, rounding
  or graphing error, at most 2 on 4 credits and 3 on 6; half for one conceptual error; 1 for the answer with no work;
  a rubric step for correct work that stops early; when `StepCheck.follows` cannot compare, the step the correct lines
  reached before the slip, and no partial credit, "a teacher would decide", only when they reached none; the pieces in
  `teacherChecks` reported apart, never earned or lost; the answer line alone is enough on a `calculator` item. From
  the skeptic review: a line that only copies the question as shown (`givenOf`: one equation or expression, or a
  system's equations; never a story, a data list or the engine's own rewriting) or repeats a line is not work; "Round
  to ..." with a right answer left unrounded is one rounding error (`notRounded`, `credit.roundMistake`, the sentence
  `rg-msg-round`; since Step A1 the engine says so itself, `incomplete` with `fin-round` and `unrounded: true`, and
  `unrounded()` reads that; since Step A1b a line the engine marks `rounded` never costs the credit, and `notRounded`,
  for a line with no word from the engine, reads the value the line ends with); on an item with `teacherChecks`, when the lines above the first flagged or unreadable line are
  finished work by themselves, those lines are scored alone and `after` names the line left to the teacher
  (`rg-msg-full-above`)), `message()` / `teacherLine()` (which sentence), a pure `init` / `step` / `view` flow (pick,
  checked, next, stop, keep-going; nothing is ever taken away), `ending()` (the page shows how it went first, then what earned credit, the skills to
  practice, credits by part, the pass-line sentence's numbers; never a scale score), `teacherSummary()` and
  `validate(item)`. Every mistake in the catalog carries `errorType` (`src/problems.js`). Every number, the pass
  line's six conversion charts included, is the `regents` section of `src/tree-config.js`. UMD
  (`window.StepCheckRegents`), plain ES5, no DOM, storage, clock or network. `build.js` inlines the items minified
  (without each item's `template` and `seed`) as `window.StepCheckRegentsItems` and the sheet as
  `window.StepCheckRegentsReference`. `src/app.js`'s "Regents practice" section (`RGS`, `rg…`): the one way in is the
  button under the "Regents ready" bar (`rgEntry` in `renderGame`: the real number of questions, never minutes, and
  the "Mix in every topic" switch; never a tab or a pill); a set runs on the Practice tab in its own panel
  (`#regents`, in place of "Pick a problem"; `state.topic` is `'regents'`). A multiple-choice question is the panel
  itself: its `story` and four choice buttons in the place the visit's seed gives each; after a pick that is not
  right, that mistake's built-in question (through the leak guard; Spanish "de el" reads "del"; a choice the template
  marks `plain` names the slip and asks nothing, because no catalog question fits it), and only that choice goes off.
  A question, choice or feedback line with a power is drawn through `rgMath`: the raised power for the eye
  (`aria-hidden`) and the same text in words from `StepCheckSpeak.say` for a screen reader, made from the item's own
  text. NEVER show `item.text` of an item with a story (it is engine markup and can hold the key), and put no key,
  mistake id or item id in the DOM, a label or an attribute: a browser check scans for them. A shown-work question is
  the usual sheet (`practice()` answers with it through `rgBank`, so the checking, the hints, the grid and the
  progress key work as for a bank problem; `checkOpts()` follows the item's `word`), with "How this would earn credit"
  after each of the student's checks (`rgChecked` from `runCheck`, `#rg-after`), the numbered tasks of a Part IV item
  (`#rg-tasks`) and "Next question" / "Stop for now" (the place and the lines typed are kept for the visit:
  `rgKeepLines`). The end screen says how the set went first, then `ending()`'s lists in its order, credits by part in a closed `<details>`; a row of shown
  work that earned part of its credits is "Question 8:" and the looking-back sentence, so the credits are said once. A
  grid question with two lines that cross says how to show them (`rg-grid-cross`: the grid marks points and draws no
  line). The formula sheet (`rgSheet`: our own layout, a list under headings, each formula with its words) is a toggle
  under every question and its work, closed at every width at the start of a set (`regents.sheetStartsOpen`; open in "Like
  the real day") and then as the student leaves it (`RGS.sheetOpen`), and in the toolbox. Step Q12: `#rg-after` (the
  credit, "Next question" / "Stop for now", the sheet) is the last part of `#work`, under the Check row and outside
  `#feedback`, so the coach's card holds the note and its hints alone and the sheet is as wide as the work; "Next question"
  is `btn--ghost` until `credit().key` is `full`. Counting: a right first pick
  sends the `solved` event with `guess`, a miss `flagged` and a `stumble`; shown work goes through `progressCheck`;
  the class totals hear `regents.classProblem` (`custom`) with the usual fields (at most the six of `server/classes.js`). Teacher (English): one clause under
  the hand-off card's Details (`regentsTeacherClause`), the rows in the tutor view (`regentsTutorRows`). Words: `rg-`
  keys. Memory only; nothing is stored. Tested by `test/regents.js` (the rules, every item through `validate`, 1,984
  checks), `test/regents-items.js` and `test/e2e.js` (4aa, `E2E_ONLY=regents`). `docs/regents-practice.md` is the page
  for a teacher (sources, the error-type table to confirm, the pass line, what to check by hand).
  Beside "Today's session" (the two share the Practice tab): a set opened while a session runs stops the session for
  now (`ssLeft()` in `rgShow`, before the topic changes, so the lines of "One more on your own" are kept); a session
  started or picked up while a set is open leaves the set for later at its question (`ssLeaveRegents`); "Pick a
  problem" is away while either has the tab (`ssHasTab() || rgOn()`, in `ssRender` and `rgRender` alike). Tested by
  `test/e2e.js` (4ab, `E2E_ONLY=both`).
- `scripts/regents-gen.js`, `scripts/regents-templates*.js` – the Regents practice items: 177 templates by category
  (Part I multiple choice in `-algebra`, `-functions`, `-number-stats`; shown work in `-work`), a seeded generator
  that keeps a candidate only when the engine agrees (the right choice finished; each other choice flagged at line 1
  and named as its catalog mistake, at least three; the solution finished line by line; each planted slip earning the
  credit the template states; never the same words and the same four choices as an earlier item, in any order) and
  writes `data/regents-items.json` (538 items). Each item is made from its template and seed alone, so adding a
  template never changes an item. Original questions only: `scripts/regents-exam-fingerprint.js` writes hashes of a
  released exam's runs of words (`test/regents-exam-fingerprint.json`) and `test/regents-items.js` fails when an item
  shares one. Run `node scripts/regents-gen.js` after editing a template, the engine, the mistake catalog or
  `src/regents.js`: `npm test` fails while the file, or the numbers in `docs/regents-practice.md`, are out of date.
  Never edit the items by hand.
- `test/regents.js` – the rules of "Regents practice" in Node (in `npm test`, about 5 seconds): the config (the set's
  numbers, no timer, the pass line's six charts), `errorType` on every mistake and its row in
  `docs/regents-practice.md`, the item format on hand-made items and on every item of the file (`validate`),
  `credit()` on hand cases at every level of 2-, 4- and 6-credit items with the sentence chosen for each, `mc()` and
  `choiceOrder()`, the set's mix on 500 seeds, a scripted and 400 random students through the flow (credits never go
  down; ids, counts and booleans only), the formula sheet against NYSED's list, the review's fixes, ES5.
- `test/regents-items.js` – the Regents practice items in Node (in `npm test`, about 9 seconds): the committed file
  is what the generator writes; every right choice finished by the engine and every other choice flagged at line 1
  and named as its mistake; every `proof` run again; every solution finished line by line; every planted slip earning
  the credit its template states; the words in both languages; at least three multiple-choice items for each skill
  listed as covered; `set()` on the real file; no run of words shared with the released exam's fingerprint; and the
  numbers `docs/regents-practice.md` states (the counts table, the clusters with no template, the "not yet checked
  against NYSED" note). Prints the tables by part and category, by skill, and what the generator dropped and why.
- `test/e2e.js`, six improvements, Part 3: "Regents practice" (section 4aa, `E2E_ONLY=regents`, 192 checks: the
  button from 8 done skills with the real count and the switch, a right first pick and a pick that is not right,
  shown work at each credit level with "How this would earn credit", a grid item, a calculator item, the teacher's
  piece, the formula sheet above a question and in the toolbox, Stop for now and Keep going, the end screen and its
  pass-line sentences, the six-credit item in the third set, the short-set rule, no key, markup, mistake id or item
  id anywhere on the page before a pick, a power heard in words, the closed teacher card at 320 px after every
  feature was used once in one visit, six-field `custom` class bodies, keyboard only, Spanish, 320 px, dark, forced
  colors, nothing stored) and a set beside "Today's session" (section 4ab, `E2E_ONLY=both`, 14 checks). Each set on
  the page is worked out again in Node with the same rules and seed (`regents.seed`), so a check knows which question
  is on the page without the page saying so. `test/wording.js` holds the `rg-` keys to the new strings' rules
  (`NEW_KEYS`: never "test" or "score"; the word "Regents" is fine) and reads the formula sheet's words and every
  question's story, tasks and worded choices; `test/size-budget.json` was re-recorded for the questions.
- `test/glossary.js` – the glossary in Node (in `npm test`, about 20 seconds): the list against the count, every form
  found, `mark()` over every text of the app (pieces join back, at most two a block, never in math), the context rules,
  the two meanings of "range", every bank problem × every term for the examples (leak guard, look-alike, word answers),
  the wording rules on every meaning and example in both languages, ES5.
- `test/e2e.js` – Playwright browser tests with a mock of Claude's `sample` capability;
  also the teacher page, the pictures dev page (counts, labels, contrast, forced colors) and the
  explore panel (mouse, keyboard only, Spanish, phone, nothing stored or sent) and the picture cards for
  mistakes (the card before any hint, "I'd like a hint" and the ladder by keyboard with focus on each new
  hint, the flip demo, the "Yes" after a fix, a leak scan of the box text and every aria label, nothing read
  twice, Spanish, phone width and rotation, dark and forced colors, six-field class bodies only) and "Like terms
  practice" (V4: the path by keyboard only, Watch, Finish's "Done for you", On your own with the hint waiting and
  no card or explore button, the why question, "Open the frame", Spanish, phone, dark, forced colors, the teacher
  rows, nothing stored or sent, six-field "custom" class bodies and nothing for Watch) and the skill tree tab (T1, Part A:
  the world map, every skill and link once across the climbs (a line or a chip), keyboard, the drawer, hash links and
  Back, search, "Set as goal", the picker hook, no audit pieces, work kept across tabs, no page scroll sideways at 320 to
  1280 px, Spanish, dark, forced colors, `dist/standalone.html`; "What you just practiced" with its mini-map; the helpers
  `treeShow`/`treeOpen`/`treeStatus` show a skill's region through its hash link first), "My own problem" and naming the skills (Part B,
  section 4s, `E2E_ONLY=own`: the box, the kind note and its forms, the photo path with the mock and hidden with the AI off, type → solve
  → each step named on the tree → the whole → check, the picker never opening on the checker's region, the feedback, counts, XP, the lit
  skill, the named step as the explained one, the teacher card rows, keyboard only, Spanish, 320 and 390 px, dark, forced colors, nothing stored or
  sent, six-field "custom" class bodies), used skills on "What you just practiced" (section 4t, `E2E_ONLY=used`: the main skill
  alone and the note while naming is offered, the full set after "Check my skills", "Show the skills it used" ending the naming
  with no XP even after Clear, a bank problem named before, "Just used" on the tree and cleared with the card, the progress
  record the same with `usedSkills.light` off, keyboard only, Spanish, 320 / 390 px, dark, forced colors, nothing stored or sent;
  the review fixes: a one-skill reveal, the card after a later check, the problem retyped, read once, a named diamond's
  color, the forced colors against system-color references, `usedSkills.maxRegions` at 0 and 1, the card redrawn when only
  its line changes, the same problem typed again (`sameProblem`: twelve bypasses blocked, four different problems still
  offered), the named skills following the finished work, the naming box agreeing with the card), the used skills counting
  toward finishing them (section 4u, `E2E_ONLY=usedcredit`: with naming offered every word, label, live region, status, the
  teacher card, tutor view, XP and save code the same as credit `'all'`, also with a step written about and with the tree as
  the picker, in English and Spanish; the credit landing on "Check my skills", "Show the skills it used" and moving on;
  a naming left open keeping it; at once when naming isn't offered; help counting for none; nothing stored or sent)
  and the skill tree explorer (the map and each branch against the model,
  keyboard only, problems, standards, the student preview, notes, 320 to 1280 px, dark, forced colors, Spanish).
  Six improvements, Part 1: the short teacher card (`E2E_ONLY=handoff`: five items or fewer at 320 px, "Details" by
  keyboard, nothing stored or sent), "Find the mistake" (section 4w, `E2E_ONLY=find`: a round by keyboard only, in
  Spanish at 320 px, dark and forced colors, the line numbers' contrast, an item that comes round again, a line typed
  again, nothing on screen holding the corrected line before the fix, the teacher clause and tutor rows, nothing stored
  or sent), "Read aloud" (section 4x, `E2E_ONLY=speak`: a mocked `speechSynthesis` whose default voice is remote, every
  utterance with a device voice, no button and one line with remote voices only, a second press stops, cancel on Check,
  a new card, the tab and the language, Spanish at 320 px) and the math words (section 4y, `E2E_ONLY=gloss`: open and
  close by keyboard, mouse, Escape and a tap outside, the example held back, words on neighbouring lines, never in
  another button or the student's lines, Spanish, 320 px, forced colors). Every other check runs with no speech in the
  browser (`NO_SPEECH`) and presses Tab through `tabKey`, which steps over the dotted words.
  Six improvements, Part 2: the "Quick review" (section 4z, `E2E_ONLY=review`: the card beside a loaded save code, a
  right answer, a miss with its worked lines and the redo, "Not today" and the second offer, a question whose problem
  was opened on Practice, nothing typed left in the page's memory (`pageMemory`, read from outside the page), Spanish
  at 320 px, the teacher clause and tutor rows, a whole review on the class server sending nothing) and "Today's
  session" (section 4zb, `E2E_ONLY=session`: the one start button on each tab, a whole session by keyboard only, the
  last question with everything on the hide list off the page until its first Check and the result kept as first
  checked, Check with no "how sure" pick, a story's answer with no equation, Stop for now and Keep going, the last
  question left out, the closing screen, the card's item 2 and recheck list, the private line in the tutor view only,
  the same solves inside and outside a session giving the same save code, XP, teacher rows and six-field class
  messages, Spanish, 320 px, dark, forced colors, nothing stored or sent).
- `test/aria/`, screen readers (six improvements, Part 4, item 7b; `test/e2e.js` section 4ac, `E2E_ONLY=aria`, about 15
  seconds): 31 YAML files (step Q6 added `6-session-learn`, the lesson with its skill's name first, and `6-session-done-today`, the card after "Done for today"; step Q2 added `1-solved-more`, the box "More for this problem" opened; step Q1 added `1-so-far`, the empty next line after "So far, so good"; step R5 added `1-solved`, the solved band, and `6-session-closing`; step R6 the notes at the top of a session's sheet, `6-session-practice-note` and `6-session-one-more-notes`; step R7 added `3-you-are-here`, the strip over the map, and recorded flow 3 again), one per snapshot, named for its flow (1 type a problem and check it, 2 the hint ladder, 3 the
  tree's world map and one region, 4 a quick check-up card and its question, 5 "Find the mistake", 6 "Today's
  session", 7 a Regents-format question, 8 the teacher's card). Each is `locator.ariaSnapshot()` of the smallest region
  that holds the flow (plain Playwright; no `@playwright/test`), on a page with a fixed run of random numbers and a
  fixed date (`ARIA_FIX`, an init script), fixed problems, English, 1280 px, the picker folded as it ships (`fold: true`,
  since ideas step 9; no snapshot changed), the built-in hints, and a mocked device
  voice (`speakMock('mixed')`: a screen-reader user's device has voices, so the "Read … aloud" buttons are in the
  snapshots; the page with no voice is section 4x's). A snapshot that
  differs prints the first lines that differ, expected and got. A commit that changes what a screen reader hears ON
  PURPOSE re-records them with `ARIA_UPDATE=1 E2E_ONLY=aria node test/e2e.js`, reads the changed files, and says so in
  its message; never re-record to make a failure go away. The section also fails when a YAML file is used by no flow,
  when the page's headings skip a level at any snapshot, and when `docs/screen-reader-checklist.md` (the script of
  about 35 minutes a person runs with NVDA and VoiceOver; nobody has run it yet) names a snapshot that is not there, quotes
  words in bold that are in no snapshot and in no string of `src/strings.js`, or holds a save code that no longer
  loads, or when a step the review found unfollowable no longer says what the page does (4.5 and R.6 are driven on the
  page as written; 2.6 and the two key tables are read). Flow 9 (ideas step 9: a `?p=` link from a teacher, five easy
  problems and a named step that finish "Add and subtract integers", so the tester hears "That was the last problem
  from your teacher." and the save code under "You finished …!") has no snapshot: the section drives it on a fresh page
  from the sheet's own code spans (the address, the lines) and the buttons it names, and checks the page says the sheet's bold
  words in the sheet's order. A change that moves those words, the done rule or the problems' skills updates flow 9. What the first reading fixed in `src/app.js` (each with its own check there): a line's text box is described
  by its status (`aria-describedby`: the mark, then a note of its own, the copy note, the badge; once the work is
  edited after a check, `state.stale`, every mark's words are `sr-unchecked`, "Not checked yet", because the old verdict
  is withdrawn on screen too), "look again" is not
  read a second time (`aria-hidden` on that note only), the math keys under the check-up's and the review's answer box
  are a group named `aria-keys`, the teacher card's "Starting at" list has no name of its own, the session box's
  headings on the Practice tab are `h2` (the box comes before "Pick a problem"), and the triangle of "See credits by
  part" has no words (`content: '▸' / ''` in `src/style.css`). A new control needs a name in words, a new status needs
  words, and a new heading must not skip a level.
- `docs/design-system.md`, `scripts/design-tokens.js`, `test/tokens.js` – the design system ("Trail", step R1): every color is a custom property declared only in the token blocks of `src/style.css` (light; the dark media block and the `[data-theme="dark"]` block, identical; the pens `data-accent="coral|violet|blue|green"`, indigo the default under the old id teal, which change only `--pen`, `--pen-ink` and `--pen-soft`: a pen colors the student's own lines, actions are `--go`, position and the focus ring are `--here`; `prefers-contrast: more`; reduced motion zeroes `--dur-*`), `src/pictures.css` (tile kinds) and `src/tree-explorer.css` (region colors). Every `font-size` is one of the type tokens (`--t-xs` 14, `--t-sm` 16, `--t-md` 18, `--t-lg` 22, `--t-xl` 30, `--t-problem` 26, and the relative `--t-sup` / `--t-rel-*`): never write a size in rem or px in a rule. `test/tokens.js` (in `npm test`) parses them and checks every text pair at 4.5:1 and border / icon pair at 3:1 in all ten pen x theme combinations, the pens (30 degrees of hue from the green, the amber and the pink; a lightness away from the ink), the pink apart from the amber and every pen under simulated color vision differences, no tile on the "look again" amber, region colors and tile kinds apart (CIEDE2000), no color literal outside a token, every font-size on a token, and that the doc's generated part is up to date (run `node scripts/design-tokens.js --md` after changing a token).
- `test/wording.js` – every student-facing string in both languages (strings, hints, stories, examples, warm-ups,
  engine messages): at most two sentences (a story at most three plus the question), never "wrong", "incorrect" or
  "failed", a line pointed at is named by its number; the new features' keys (`NEW_KEYS`: `find-`, `speak-`, `gl-`, `how-speak`,
  `rv-`, `ss-`, `save-line` (ideas step 7), the Learn lines of `data/learn.json` (ideas step 8), and the meanings and examples in `data/glossary.json`) never say "test"
  or "score" either. Part 2: no session or quest button or title carries minutes, and the closing sentences about the
  last question say "today". In `npm test`.
- `test/size.js`, `test/size-budget.json` – the size budget (in `npm test`): prints `dist/standalone.html`'s raw and
  gzipped size and fails when the raw size is more than `allowKB` (50) over the recorded one. A commit that grows the
  page on purpose runs `node test/size.js --record` after the build and says so in its message.
  It also prints the target (`targetKB`, 1,800): "target 1,800 KB: met" or "not met by N KB", never a failure.
  It fails when `docs/page-size.md` or the README's line on page size no longer quotes the recorded sizes: after
  `--record`, put the new sizes in both (`docs/page-size.md` says how).
- `test/real/` – real-work test set: anonymized student work in `work/*.json`
  (format and privacy rules in its `README.md`); `run.js` writes `REPORT.md`.
  No names or personal details in these files, ever.
- One name for one thing (step Q14): a thing has the same name on every screen, in the guides, the Teacher app, the prints and a
  screen reader's words, in each language. The names: "Card for your teacher" ("Tarjeta para tu maestra o maestro": the button,
  the heading, the copied text and the prints; the card itself stays in English and, on a Spanish page, starts with the one
  Spanish line `hp-top-lang`), "save code" ("código de progreso"; its way in is "I have a save code" / "Ya tengo un código de
  progreso"), "quick check-up" and "full check-up" ("chequeo rápido", "chequeo completo"; the button is "Take the quick check-up" /
  "Hacer el chequeo rápido"), "questions" that unlock a skill (never a "check"; the code still says `unlock`), "built-in hints"
  ("pistas incluidas"), "Paste work from paper", "Check my work" in full, "Teacher notes" (this file's "tutor view", the
  code's `tutor`; this file's "hand-off card" is the card for the teacher, the code's `handoff`). In Spanish a skill is "la
  habilidad" ("Hecha", "Hecha hoy", "Compruébala otro día"), the teacher "tu maestra o maestro", you divide "entre", and quotes
  are « » (the answer guard in `src/engine.js` cuts a text at « » ‹ › as at “ ”, so an answer inside them is seen). The first region is "Ground work" / "Bases" to a student; a teacher's list adds the grades from `branchBands` in
  `src/tree-config.js` through `scripts/region-names.js` (`regionName(unit, lang)`) (the Teacher app, the link maker, the audit page,
  `docs/teacher-links.md`). A solved one-word or meaning question says what is finished (`done-classify-why`,
  `done-interpret-words`), not what to do next. The checks are the "step Q14" block of `test/wording.js` (every text, the data files,
  the teacher's code, the guides) and `test/e2e.js` `oneNameChecks` (`E2E_ONLY=one-name`). After changing a Spanish name run
  `node scripts/spanish-terms.js`.
- Short student names (step Q16): each skill of `data/skills.json` has a `shortName` beside its `name` (Spanish: `shortName`
  in `data/skills-es.json`), and `tree.shortNames` in `src/tree-config.js` (default true) shows it to students. In
  `src/app.js`, `skillName(id)` is the name a student reads (every card, button, list and sentence), `skillLong(id)` the
  long one in the page's language (the drawer's "Full name" line, `skillLongLine`, none when both names are equal; the
  picker of "Make a link for my class") and `skillNameEn(id)` the long English one, for everything a teacher reads (the
  teacher's card, the tutor view, the teacher view, print keys). `src/tree-explorer.js` `model()` gives `plain` (what the card
  says) and `name` (long, the audit page's); its search reads both names. The Teacher app keeps the long names; only its pick
  path ("Pick what to practice → …") quotes the short ones (`pickNames`, `scripts/teacher-data.js`). The rules a short name
  keeps are `checkShortNames` in `scripts/check-skills.js` (at most 34 characters in English and 40 in Spanish, no
  punctuation, no teacher words, one of a kind in the whole map, never a near-twin in its region, the same math in both
  languages); `test/skills-selftest.js` also checks that every word is one the app already uses with students and that no
  name gives away an answer of its own problems, `test/wording.js` and `test/strings-selftest.js` the wording, and
  `test/e2e.js` `shortNamesChecks` (`E2E_ONLY=short-names`) the page. A sentence with a skill's name in the middle puts it
  in quotes. All pairs are the first table of `docs/skill-map-review.md`, not yet read by a teacher.
- `data/skills-es.json` – every skill's names and student description in Spanish (T6), shown in the skill tree tab
  when the page is in Spanish (`window.StepCheckSkillMapEs`, from `build.js`); `test/strings-selftest.js` checks every
  skill is there, the math matches the English, and no banned words. The tutor view and map review stay English.
- Small steps, part 1, section 1 (show where, then what, then practice): `StepCheck.locate(P, prevText, lineText, {fromPrev})`
  gives the smallest part of a wrong line that went wrong (symbol, sign, number, term, terms, side, line) as a span of
  the normalized line, `StepCheck.normalizeMap(raw)` maps it back to the typed characters, and `StepCheck.follows(a, b)`
  says whether a later line keeps the line before it (so a line that continues a slip correctly is not a new slip).
  `src/app.js` marks the line (`lookLine`: a wavy underline under the part, the "look again" marker, screen-reader
  words) and counts tries (`state.look`): at `tries.name` tries (`src/steps-config.js`; 1 since October 27, 2026, so
  right away, the opening sample included) the slip is named (`look-named`, "Look at: …" since step Q3, the `mt-` phrases) with the engine's reason
  sentence when it says more than the general "Line n doesn't follow from line m" (since the redesign's second pass the
  heading already names the line, so that one is not said again), and the coach box opens with the picture card and the hint ladder behind "I'd like a hint"; with `tries.name`
  at 2 the first check only marks; at `tries.warm` (3) a try that doesn't work opens
  the warm-up (`state.warm`: at most `warm.questions` (3) questions on that mistake type from `data/warmups.json`, easier to harder, none seen
  this visit, the engine checks each answer; a miss gets the mistake's question as a hint and one more try ("Check
  again" / "Show me how"); a second miss, a skip or "Show me how" shows the item's own answer under an "Answer" tag
  (`item.answer`, else the engine's `answerText`), then the student moves on, never a loop; then back to the student's
  work). A mistake's home skill gets a `stumble`
  (`src/progress.js`: "working on it", or "ready for a refresh" when done). The tutor view logs type, skill, tries and
  the warm-up (memory only). Tested by `test/locate.js`, `test/warmups.js` and `test/e2e.js`.
  Step D3 (help that comes earlier): the same named slip on the last `tries.repeatWarm` (2; 0 turns it off) problems
  checked, one after the other, opens its warm-up at the first slip of that kind on the next problem (`lookCheck`,
  `warmRepeatDue`; the rule is `src/steps.js` `slipRepeats({ type, times, key, checked, cameUp })`, read from the "came
  up" rows, `cameUpLog`, whose `types` keep every kind that came up on a spot, and `tree.checked`, the keys of the
  problems the student checked in order, `checkedNote`; memory only). A problem between them without that slip starts
  the count again. Never for `other` (a bare guess, a slip the engine can't name), never on the core page
  (`featureOn('warmup')`), never twice on a spot (`L.warmed`), never on the last question of "Today's session"; it asks
  only questions not asked yet this visit (`fresh`), and its first words say why (`warm-intro-repeat`). Every warm-up's
  questions come from `src/steps.js` `warmSet()` (called by `warmItems`): the type's own set, or for a catch-all slip
  (`WARM_OWN`) the bank's problems of the open problem's main skill when they give at least as many; the easiest first
  and NONE above the open problem's level (`problemLevel`: its `level`, else by the length of its solution, so the 64
  hand-written problems need none in the bank), so an easy problem has one question. A problem with no level (typed, or
  from "Like terms practice") gets the level 1 questions, and a harder one only with no more signs than it has
  (`signCount`). `[]` when nothing is easy enough or the answer guard refuses it: then no warm-up opens (`warmStart`
  gives false) and the hint ladder is there as always; `msWarmOffered` offers no button either. The number of questions
  is said in words (`warm-n-1` to `warm-n-3`). `test/warmups.js` checks every mistake type on every bank problem;
  `E2E_ONLY=repeat-warm` the page.
- `src/steps.js`, `src/steps-config.js` – "What's next?" (small steps, part 1, section 2): `plan(P, fromText, {word, lines})`
  names the next move from the last correct line by its shape (never the next line), `menu()` the 3–4 moves to pick
  from, `visual()` the picture kind for the move, `example()` a worked example of the move with other numbers (built
  from templates, checked by `StepCheck.verifyExample` and the leak guard). `src/steps-config.js` holds every number of
  sections 1 and 2 (the tries, the warm-up length, the levels, the menu size, the 45 s idle offer, the phone keys).
  `src/app.js`'s "What's next?" section shows the four levels (`state.next`, `renderNextPanel`), the gentle offer
  (`nextIdleArm`), copy-down lines (`addCopiedLine`; an unchanged copy isn't checked), the phone keyboard ("More keys")
  and graded practice sets (`gradedProblems`). UMD (`window.StepCheckSteps`, `window.StepCheckStepsConfig`), plain ES5.
  `src/steps-config.js` is also the one config file for the six improvements' Part 1: its `find` section ("Find the
  mistake": the tries, when it is offered, the hand-checked lists `confusable`, `notChoices`, `loose` and `moveNames`,
  which a teacher should confirm), its `speech` section ("Read aloud": the rate, the wait for voices, the piece length,
  the voice order) and its `glossary` section (dotted words per block, the data meaning of "range", when an example is
  held back). Never hard-code one of these in `src/find.js`, `src/speak.js`, `src/glossary.js` or `src/app.js`.
  Part 2: its `session` section ("Today's session": the steps and their order, `review` 2, `practice` 4, `interleave` 2,
  the progress line, `targetStatuses`, the problem `levels`, `finish.minLines`, the last question's rules `exit` (`ask`,
  `unfinishedTries`, `guessable`, the `hide` and `keep` lists), the three `confidence` picks, `related`); never
  hard-code one in `src/session.js` or `src/app.js`.
  The owner's review (October 2026): a letter in an exponent is never the quadratic formula (undo the number in front,
  then `rewrite-form` or `read-table`; finished when the letter is alone); an Evaluate problem starts with `substitute`
  on the expression alone, the letter marked (the page drops "for x = …" from the marked line), with multiply-signed,
  power and add-signed as the menu's other choices; a system line with one letter left goes through `statementPlan`;
  substitute in a system gets its own example (`BUILD['substitute-system']`, `why-substitute-system`); one fraction with
  a bar is `simplify-number`, two fractions added or subtracted are `add-signed` (same bottom) or `rewrite-form`; a
  filled-in quadratic formula is `simplify-number`. Tested by `test/steps.js` (every bank problem, every level, leak tests
  in both languages, the hand cases, and a printed measurement of how often the plan matches each worked example's
  labeled move, which never fails) and `test/e2e.js` (4l).
  Naming the skills (Part B; the page is `src/app.js`'s naming section): `moveTaken(P, prevText, lineText, {word})` names the move between
  two correct lines as `data/moves.json` ids (`{ moves, sure }`, read exactly with `StepCheck.terms` or parsed sides;
  two moves only when both are clear; else not sure with a reason; unrelated to `src/which.js`'s bins),
  `skillForMove(move, problemSkills, map, {inequality})` (only the problem's skills and the skills under them: an own skill
  that lists the move keeps it, except a `naming.genericMoves` move it borrowed, which goes to the move's simplest home:
  fewest skills under it, then fewest moves, then nearest; `naming.notHome` never; an inequality's step to an inequality
  skill when one fits; null, never a guess), `skillsUsed(P, lines, {skills, map})` (the problem's skills plus the sure
  steps' skills, each with where it came from and `also`) and `compareSkills(picks, seen, map, {problem})` (match: the
  seen skill or its `also`; close: lists a seen move and sits under the problem's skills or the seen skill, or within
  `naming.closeDepth` links of the problem's skills; different / extra / notsure, and missed). Their switches are the
  `naming` section of `src/steps-config.js`; `test/steps.js` prints the realistic-picks table (no natural pick Different). Words: the `nm-` keys of `src/strings.js`.
  `test/steps.js` runs `moveTaken` on every labeled step of the merged worked examples: when sure it must agree with the
  label at least 95% of the time (it prints how often it is sure, per unit).
  `readProblem(text)` (`StepCheck.analyzeProblem`, keeping the text when the engine can't read it) and
  `sameProblem(P1, P2)` (true only for the same problem: the same instruction and the same math read by the engine, each
  side written the same way, `spForm`'s canonical tree; the rules are in its comment and under "Used skills" above) are
  what `src/app.js`'s `nmShownNow` uses after "Show the skills it used". `test/steps.js` checks 104 hand pairs both ways
  (the old text key's bypasses and collisions, and the sign, coefficient-1, division and power pairs among them), the
  bank word problem and its target, every bank problem against itself, all 190,311 pairs of bank problems of one kind and
  verb (none the same problem), and a template check (generated linear and polynomial expressions the engine calls
  equivalent: the same problem only when the trees differ by order, spaces and "*" alone).
- `src/visuals.js` – the visual hints (small steps, part 1, section 3): seven more pictures drawn by code from one line
  (balance scale, area model, tape diagram, function machine, table + graph, parabola sketch, dot plot), each a plain-data
  `scene(vis, opts)` or a refusal with a reason; only `draw()` touches the DOM (SVG, `role="img"`, the words as its label).
  A picture shows the student's line as written and "?" where a value would be worked out, never a total, a product, a
  root, a vertex, a mean or the next line; `leakTexts()` gives the words with the student's own pieces stripped for the
  leak guard (`vzSafe` in `src/app.js` runs it before any picture shows). `data/skill-visuals.json` maps every skill to
  one or two models (or a stated reason and "color-coding plus a worked example"). The limits are the `visuals` section
  of `src/pictures-config.js`, the words `vz-` keys in `src/strings.js`, the styles in `src/pictures.css`. Shown at
  "What's next?" level 3 (`nextPicture`) and in the named-slip coach box when no V3 card fits (`vzAttach`, drawn from the
  line before the flagged line). UMD (`window.StepCheckVisuals`), plain ES5. Tested by `test/visuals.js` (each renderer
  with a negative, a coefficient of 1 and x², the bank through the picture leak tests in both languages, the map, and
  level 3's algebra tiles and term groups from `src/pictures.js` on every bank and pool problem's correct states, and on
  those lines written another correct way (products written out, a number as a product or a quotient left whole),
  against its answer).
  Algebra 1 plan, Part 2, item 4: the `contrast` scene, the "same pan vs both pans" balance in two still frames
  (before, and after one move: same pan, the like terms slide together inside one ring with no total written and the
  beam stays level; both pans, the same chip leaves each pan, level; one pan only, the student's own line, the beam
  tips and the pan that lost a term goes up, decided from the written terms alone). Positive quantities and a positive
  solution only, else a refusal with a reason and the page falls back. Shown in the coach box for
  `inverse-inside-side` (`visuals.byMistake`; by itself `contrast.autoShowPerVisit` times a visit, then behind "Show
  me the balance"), under the node panels of `lin-combine-first` and `lin-vars-both-sides` for the config examples,
  and at "What's next?" level 3 for `combine-like-terms` and `undo-add-sub` on plain equations (`steps.visual()`
  gives `{model: 'contrast', mode, fallback: 'balance'}`). Its limits are `visuals.contrast` in
  `src/pictures-config.js`.
- `src/examples.js`, `data/examples.json` – worked examples (small steps, part 1, section 4): three per skill (easy,
  typical, harder) for the foundations and linear-equations units, every step a line with its move and a short why in
  English and Spanish, a story for the word ones; `pick(skills, P, opts)` gives the examples that fit a student's problem
  (the engine finishes every step with `StepCheck.verifyExample`, never the student's problem or one of its practice set,
  every word through the leak guard). The page's "See an example" button (`examplePress`, always next to Check) shows the
  typical one first with "Show an easier one" / "Show a harder one"; the hint ladder's built-in level 3 shows the same
  kind of example; a skill with none falls back to the template example of the next move (`src/steps.js`), then a kind
  note. `preferSkill(skills, problemSkill, prereqsOf)` (plan item 10) puts the problem's own skill first when the slip's
  home skill is a prerequisite of it, direct or through the map, so a slip on a foundation step of a multi-step problem
  gets a multi-step example when one fits (`exampleFor` in `src/app.js`, for the button and level 3 alike). Examples with
  letters the engine can't read (`check: 'second'`) are checked by `test/examples.js` with random
  numbers instead and never shown for a problem the engine reads. `dropped` lists the skills with no verifiable example.
  UMD (`window.StepCheckExamples`), plain ES5. Tested by `test/examples.js` and `test/e2e.js` (4n).
- Algebra 1 plan, Part 4 (three more problem kinds in `src/engine.js`, every verdict by exact computation): `data`
  (extension 13: a list or (x, y) pairs; mean, median, mode, range, quartiles by the TI-84 rule, IQR, the five-number
  summary, sample or population standard deviation, r and the association; `StepCheck.dataStats`, `dataPhrase`; its
  numbers are the `data` section of `src/steps-config.js`, which the engine reads through a lazy getter; the plots are
  `StepCheckVisuals.dataScene`: a plot that would show the asked value waits until the work checks out (`visuals.dataWaits`
  in `src/pictures-config.js`, owner decisions 9 and 10: a dot plot waits for the median, quartiles, IQR, min, max, range,
  mode and a count and shows at once for the mean and standard deviation; a scatter plot and the coach box's table and
  grid of points wait for r and the association; `V.scene` refuses `dataPlot` / `tableGraph` with reason `waits` unless
  `opts.done` or `opts.example`; a waiting plot shows one `dp-wait-<plot>` line), a scatter plot never shows a fit line or r), `interpret` (extension 9: a meaning question with 3 or 4 written
  choices; the problem text carries its key in markup the page never shows; after the right pick the student writes
  the meaning in their own words, kept on the page only, never graded or sent; done rule `progress.interpret`, the miss rule of step C1) and
  `graph` (extension 6: plot, line, number line, inequality, crossing, curve, read, compare, choose and move problems;
  `StepCheck.graphPhrase`; the `graph` section of `src/steps-config.js`). The grid on the page (`StepCheckVisuals.grid*`,
  the `grid` section of `src/pictures-config.js`, the "4q grid" checks in `test/e2e.js`) writes the student's own line
  by keyboard or mouse; its window and square size come only from what the problem states, never from the answer. A
  solve of a guessable problem (`guessKinds`) counts toward done only when the first check of it this visit was right.
- `scripts/content-gen.js`, `scripts/content-templates.js`, `scripts/content-templates-part2*.js` – the content pipeline
  (small steps, section 5; the rules are `docs/content-prompts.md`): templates per skill and level for every unit (part 1:
  foundations and linear equations; part 2: the rest, where a skill the engine reads only as arithmetic is a story with a
  hidden numeric target), a seeded generator that verifies every candidate with the engine (the solution finishes step
  by step, the sample is flagged exactly at its planted line, the text is new) and writes `data/problems-pool.json`
  (practice problems, `pool: true`, each with `mistake`, `plant` and `named`), `data/diagnostic-items.json` (check-up
  items, at least 8 per skill), `data/examples-pool.json` (three generated worked examples per skill `data/examples.json`
  does not cover, merged by `src/examples.js`; the page gets it as `window.StepCheckExamplesPool`),
  `docs/content-report.md` (per skill: counts, naming rate, where step checking works, what was dropped and why, 13
  proposed engine extensions) and `content/REPORT.md` (part 2: kept / dropped / regenerated counts, the unverifiable
  skills, the coverage table, a random sample, every hint and example text). Part 1's units are drawn first so their
  problems never change. `src/problems.js` appends the pool after the hand-written bank (`D.base`, `D.pool`;
  the page gets it as `window.StepCheckProblemPool`); the topic lists keep it behind "More practice". The check-up
  plans from the items (`plan(cat, problems, { items, used })`; the page keeps the used keys in memory so a retake gets
  new questions); `game.bosses` holds two missions for the foundations and linear-equations branches. Run
  `node scripts/content-gen.js` after editing a template: `npm test` (`test/content.js`) fails while the committed
  files differ from what it writes. Never edit the pool by hand. A template's `steps` (an array, or a function of the
  candidate) names the move of each solution line, setup line included, for its worked example; without it the
  template's `moves` are spread over the lines in order (a guess past the list).
  A worked line never pads the work (`test/content.js`: no added 0, no 0 or 1 to multiply by that the question does not
  hold, no line said twice). A bank line whose answer is words ("median = 13", "geometric") is English data; the page
  writes it through `mathLine(line, problemText)` / `pageLine` (`src/app.js`), which on the Spanish page gives
  `src/examples.js` `esLine`'s words, the ones the engine reads the same way (`test/examples.js`, `E2E_ONLY=es-lines`).
  The skill's own question (step A2; rule 11 of `docs/content-prompts.md`): `scripts/content-templates-a2.js` holds the
  templates of twelve skills whose older problems were often bare arithmetic ("Simplify 14 − 5" for "arithmetic or
  geometric"): `seq-identify-type`, `stat-two-way-table`, `stat-conditional-association`, `stat-mean-median`,
  `func-avg-rate`, `linf-slope-points`, `linf-horizontal-vertical`, `linf-point-on-line`, `exp-interpret-params`,
  `exp-evaluate`, `quad-discriminant`, `quad-axis-vertex`. They are drawn after every older template, each skill from its
  own stream (`own: true`), so no older problem's number or text moved. A template that only hands over arithmetic is
  marked `warmOnly: true` (never by a text pattern): its pool problems carry the flag, it writes no check-up item, and
  the problem is a warm-up. A warm-up is practice that counts toward nothing: `src/app.js` (`warmUpNow`) sends `warmOnly`
  on its events, `src/progress.js` then keeps only the flagged check and the order, credits no skill of its steps, and
  `catalog()` lists it in `warm` and leaves it out of `canFinish`; it is no step of today's quest; the band says why beside its pips (`band-why-warm`)
  and the strip's line is `strip-warm`; naming its skills is not offered; "Practice this skill", "Next problem" and
  the teacher's list put it after the problems that count. No plan asks one: the check-up and its quick form, the unlock check, the Quick
  review, "Today's session", a teacher's link to a skill (`src/links.js`), the teacher's warm-up link (`src/warmup.js`; its
  name in the teacher's list ends "(practice only)") and the print pack. `practiceOnly: true` keeps a guessable form
  out of the check-up items; `ask: true` on an item lets the quick check-up ask it in words (`qcWords`, on step R6's cards too: the example, the question and "Want to try one anyway?"; `qcLong` measures those words); a question in words never puts its hidden arithmetic on the page. The
  engine reads "arithmetic or geometric?" (the classify type `sequence`, `clSequence`; a catch-all slip there has hint words
  of its own, the `kh-seq-` keys, which never say "arithmetic"; `slipName` gives a slip in the setup of a question answered
  with a number the name `mt-word-setup-number`, "the numbers the question needs": it has no equation to match) and, on a word problem, more of a
  student's own side work: values and parts the target names in `[uses …]` markup (`readUses`), "f(4) = 18", and
  a, b, c read off a quadratic (`storyGivens`). `test/content.js` fails when a problem of numbers alone counts for a skill
  that is not on its short list, or when one of the twelve has fewer than three problems that count.
- `data/moves.json` – the moves (small steps, part 1): one name for each kind of change from one line to the next
  (distribute, combine like terms, undo adding or subtracting, ...), English and Spanish, used by hints, menus, examples
  and the tree. Each skill lists its moves (`moves` in `data/skills.json`, written by `scripts/skill-moves.js`). Every
  mistake in the catalog names one home skill (`skill`), checked by `scripts/check-skills.js`. Each move also has
  `plain` / `plainEs`, the move said another way for "I get lost here" (`src/lost.js`; at most two sentences, no digit,
  checked by `test/lost.js`, `test/wording.js` and `test/readability.js`).
- `data/skills.json` – skill map (141 skills, NY standards, prerequisites, common
  mistakes, moves, how well the engine checks each one). Every practice problem in
  `src/problems.js` is tagged with its skill ids, and the teacher view shows them.
  Explanations and mastery estimates must carry skill ids when they are built (not
  yet). `data/skill-engine-notes.json` holds what the engine does with each skill.
- `scripts/check-skills.js` validates the map and the problem tags (in `npm test`);
  `scripts/skill-map-review.js` regenerates `docs/skill-map-review.md` (the short names, then the teacher review)
  and `docs/skill-map-engine-notes.md`. Run it after editing either data file or
  `src/problems.js`: `npm test` fails while those docs are out of date.
- The December 2026 feel review (`docs/review-2026-12-feel.md`; 29 stacked branches `feel-1-1-…` to `feel-4-15-…`, one
  per proposal). Words, layout and pictures only: no rule, done rule, credit, XP amount, save code or class-total field
  changed, and nothing new is stored or sent. Each proposal has its own browser section, `E2E_ONLY=feel-<n>` (for example
  `feel-4-10`; most also run in the default run). What a later change must know:
  - Words (1.1 to 1.5, 4.15). `src/tree-explorer.js` `TE.leftToDo(view)` (what a skill with its count met still needs:
    `explain`, `varied`, `spaced`, matching `src/progress.js` `meetsRule`; empty when done or short) drawn as the card's
    "+ …" line (`.te-skill__left`, "Still to do: …" in its label) and `TE.startedOn(view)` (any work this visit) choosing
    `tree-note-locked-started` in a locked skill's drawer. Kinder help lines (`strip-help`, `us-show-note`, the explain
    line names the skill, `game-quest-session` "Your session keeps going" mid-session only). `cele-example`: a clean solve
    after a warm-up answer was on screen (`A.lookedExample` on the attempt, set only by the warm-up since owner decision 3, memory only, never read by `src/progress.js`;
    same XP kind and style). The check-up's `qc-end` "Got it. We try a little of each topic." (step Q9), `qc-turn-again` "One more like this"
    and the done screen's `#qc-why` (`qc-why-answers` / `qc-why-path`, described-by on `#qc-go`). `src/game.js`
    `readyView(weights, isDone, opts)` → `{ bar, n, from, percent }`: "Regents ready" is a count of done Regents-weighted
    skills (`hud-ready-*` keys) until `game.readyFrom` (8, `src/tree-config.js`) are done, then the bar. Spanish: the
    check-up is a "chequeo" (`Chequeo rápido`, `Chequeo completo`), the Quick review a "repaso"; `test/wording.js`
    holds it.
  - Pictures (2.1 to 2.5, 3.2). The parabola sketch has no ticks, reaches the same distance each side of the y axis and
    is refused (`asks-vertex`) when the problem asks for the vertex, vertex form, a maximum or minimum or the axis of
    symmetry (`vis.problem`, `opts.asks`, `opts.problem`). `StepCheckVisuals.gridTyped(F, line)` → `{ ok, pts, off }`:
    the plain points typed on the newest line, drawn by `gridScene`'s `opts.typed` as outlined diamonds (`gd-typed`,
    `#gd-typed-note`; `gdTyped` / `gdTypedSync` in `src/app.js`; `grid.typedMax` 12); `gdDrawBoard` decides plain window
    words without them, and a typed scene that fails the guard is drawn without them. The student's own grid and number
    line keep each square or mark gap at least `grid.minSquare` (24 px) both ways; a wider one slides in `#gd-board`
    (`#gd-wide`), a taller one lengthens the page and `gdCursorInView` keeps the cursor in sight; pictures given with a
    problem are unchanged. `exampleModels(line, models)` (area model first for parentheses, never for a group something is divided by, as in 4x⁶/(2x⁴); tape first for ax + b = c; every whole-number power in a picture's labels raised by `pretty`)
    and `plotExample({ line, problem })` (`visuals.plotExample`, `vz-plot` keys) draw worked examples' own numbers;
    `exampleCard` checks them against `opts.against` (every session problem in the Learn step). Seven later models,
    `V.laterModels`: `twoTables`, `timesChain`, `slopeTriangle` (only (y2 − y1)/(x2 − x1) as written, always leaning the
    same way: which way two points go is the sign of the answer), `squareTiles`, `fractionStrips`, `percentBar`,
    `numberCards` (swapped by keyboard or mouse, order in `state.hint.visual.order`, status words with no numbers); a
    skill in `data/skill-visuals.json` may list one to three models; `vzAttach` falls back to the problem's main skill
    for a catch-all slip. `found(P, opts)` ("See what you found", `visuals.found`): one picture of the answer (balance,
    cross, roots, median) under the verdict of finished work in the sparkle's place (`foundScene` / `foundFigure`), never
    in Regents practice, with the picture helper open, or as lines for a story's hidden equation.
  - Never the same help twice (3.1). `src/examples.js` `pick()` takes `opts.seen` (only which example shows first; a
    balanced classify set moves its first card on without the answer). `src/app.js` `EX_SEEN`, `EX_KEEP`, `PIC_SEEN`
    (memory only); the coach box and "What's next?" level 3 avoid each other's picture of the same problem
    (`nextPicture`, `nextPictureAlts`, `picFreshFirst`, `N.pic3`; `vzAttach` tries the problem's own skills' pictures
    when level 3 drew every one of the slip's).
  - The finished move (3.3). `src/steps.js` `doneStep(P, lines, { word, from, skip, config })` picks one sure step of
    finished work by the `celebrate.moves` order of `src/steps-config.js` → `{ line, move, detail }` (a term only as
    written); `celeMove` skips lines that match the sample work and starts at line 2 when line 1 was done for the student;
    `celeMoveWords` shows it as `.cele__move` (the `cm-` keys). Tested by `test/celebrate-move.js`.
  - A change of pace (3.4). Between practice problems of "Today's session", or after two flagged checks in a row, never
    on "One more on your own" or the problem before it, once a session: "Find the mistake" on the session's skill, else
    "Which move comes first?" (`ssPaceOffer`, `ssPaceGo`, `ssSlipCount`, `ssPlanKeys`, `fmPaceOn`, `fmPaceBack`;
    `SSN.paceKeep` brings back the lines and the attempt; `ss-pace-` keys). Find rounds and Which mixed problems never use
    a session problem.
  - Practice tab (4.1 to 4.4, 4.7). The picker folds (`PF`: `pfMake`, `pfSync`, `pfReveal`, `#pick-fold`, `#mode-fold`,
    `#mode-tabs`; `practice.fold` in `src/look-config.js`; `pk-` keys): closed under "Or pick a problem myself" while the
    session card shows, "Pick another problem" once a problem is open; anything that focuses inside it calls `pfReveal`.
    Step Q12, while a way to practice is on (`find`, `which`, `custom`, `path`): `pfSync` folds both folds each time a way, a
    round or a problem of it starts (`pfWay`), so the picker is one quiet line, "Pick something else" (`pk-else`), and one
    press opens both with the focus on the line. It stays open while the way has nothing to work on (`pfWork`, `pfBack`:
    "Find the mistake" for a new student). A new way in calls `modeOpened()` or `wayLand(to)`: the card starts at the top of
    the window (under the line on one column), and the focus goes to its title. `E2E_ONLY=pick-else`.
    Older browser checks run with the fold off (`NO_FOLD` in `newPage`, `serverPage` and the hand-made student pages;
    `{ fold: true }` or `E2E_FOLD=1` turns it on). After a finished problem one filled "Next problem" (`#next-win`,
    `nextWinBox` / `nextWinFocus`) takes the focus after the student's own Check, waits under a classification's reason
    or a meaning's words, and is not shown in a session, Regents practice, Find the mistake or at the explore panel's
    end; the explain box has no "Try another problem". "What you just practiced" (one line, its maps, used-skills line
    and naming reveal) is in the closed box "More for this problem" (step Q2); the "This visit:" counts
    (`#session-chips`) show only under the open teacher card (`visitCounts` in the tests). Help replaces: `coachTail`
    folds hints before the newest into `details.help-earlier` ("Earlier help (n)", moved, never redrawn);
    `renderNextPanel` folds earlier levels; `helpTakeOver(which)` closes the other panel and folds every coach hint
    (`H.foldAll`), `requestHint` closes both, a panel's own Close or a Check that closes "What's next?" unfolds the newest
    (`helpUnfold`; `H.earlierOpen`, `N.earlierOpen`). Graph, data and func-compare catch-all slips get hints from the
    `kh-<shape>-<mistake>-q/n` keys through the leak guard (`hintShape(P, line)`, `shapeHint`; an equation-shaped graph
    line keeps the catalog words), `catchNudge` uses `kh-part`, line 1's grey text from `shapePlaceholder` /
    `firstPlaceholder` (`placeholder-*` keys), and "What's next?" level 1 on a graph problem marks one part of the problem
    (`graphFocus`, `mathRuns`, keeping `abs(` / `sqrt(` inside; `lookLine(raw, span, trim)`). The sheet's "More" list
    (`#sheet-more`, a native `<details>`: sample work, Explore, Clear, the photo reader, a session's "Skip this one",
    `ssSkipSlot` / `ssSkipInMore`, id still `ss-next`; `moreClick` in the tests); "Math keys" (`#keys-show`,
    `state.keysShown`) closed only on a wide fine-pointer screen; `#work.is-warm` hides the check row during the warm-up;
    the no-voice line once a visit (`RA.noneAt` / `RA.noneGone`).
  - Header and top (4.5, 4.6). The AI pill is hidden while the coach is off (`#how-ai` under "How it works" says so);
    sound is only the Display panel's Sound group (the `snd-` keys are gone); the teacher view, Teacher notes, Map review
    and the class link sit in the footer's closed "For teachers" (`#for-teachers`, open when the teacher view is on;
    folded, not locked; `teacherSwitch` / `openTeachers` in the tests); Teacher notes or Map review from Practice open
    the tree tab. Escape closes the drawer from the tree tab and the footer only (`treeEscapeRoot()`, passed as
    `opts.escapeRoot`, an object with `contains()`). `topUpdate()` / `topWorking()` set `.masthead.is-short` while working
    (a problem, a session step, a Regents question, a check-up card or question; on the opening sample only after the
    student wrote and pressed Check: `topWrote`, `topChecked`), hiding the eyebrow, the lede and the AI pill (`TOP`).
  - Skill tree (4.8 to 4.11). Check-up focus mode (`qcFocusSet`, `.tree-panel.is-qc-focus`; not on the done screen,
    while naming or in the full check-up); its final-answer keys are `keyboard.checkupFirst` (x, −, /; on an inequality `checkupIneq` too) then More keys
    (`mathKeys`' `o.first`); "Go back" is a text link (`.qc-link`). The world map first: `#ss-tree` is the tab's only
    session button (`ss-quest-go` / `ss-path-go` are gone), no "My own problem" on the tree, the legend in
    `#tree-legend-box` ("What the marks mean") and the missions and toolbox in `#tree-more` ("My rocket and tools"),
    both closed native `<details>`; a student-mode skill card's cross-region chips are plain `li.te-chip.te-chip--text`
    (no tab stop; a lit one a thicker left edge, no box; the audit page keeps its buttons). The drawer:
    `renderTreeDetails(el, id, { close })` builds a sticky title bar (`.te-panel__top.tree-head`: name, Close, status
    in words, the one main button `tree-practice` or `unl-offer`); `renderUnlockCheck(n, v, inHead)`; "Opens up (n)" is
    a closed `details.tree-opens`; in student mode `opts.details` gets `{ close }` and no region bar is drawn (the picker
    keeps it); under 1000 px the sheet is `min(80vh, 100vh - 10rem)`. A region opens at "You are here" (`focusHere`);
    on a touch screen its help line is `tx-climb-help-touch` (`data-help`); a locked mission shows in the climb only when
    `treeMarkers`' `near` (`game.missionNear`, 3 skills left).
  - The line and the student's place (4.12 to 4.14). `StepCheck.locate` breaks a tie toward a fix whose number the line
    before had (`fromNowhere`; a `test/run.js` case may carry `expect.look { level, part }`); the "Look again" mark has no
    "▸" (only `.next-mark` keeps it); `hint-restart` ("This is a new slip, so the hints start again.",
    `state.hint.restart`, `state.hintsWere`). `feedbackIntoView` brings the verdict and coach box into view on a slip;
    `nextProblem` lands on the problem line (`landOnProblem`). The grid's "Write this line" replaces a flagged line only
    when the grid wrote it (`state.grid.wrote`), it is unchanged and nothing is written after it (`gdFlaggedLine`); a
    number line's Clear and words say "number line" (`gd-btn-clear-line`, `gd-cleared-line`, `gd-need-empty-line`).
    "Find the mistake": plain choice labels (`find-ch-<mistake id>`, shown only when they pass `fmSafe`, else the catalog
    label; teacher text keeps the catalog labels; `test/find.js` leak-checks both), praise for the step just done drawn
    above the next heading, `fmBoxInView`, and "Pick a problem" on the none-yet note (`find-pick-btn`, `fmPickProblem`).
  - Snapshots the stack changes on purpose and the owner re-records (`ARIA_UPDATE=1 E2E_ONLY=aria node test/e2e.js`):
    `2-hint-2.yml` (4.3), `1-sheet-flagged-line.yml` and `6-session-practice.yml` (4.7), `4-check-up-question.yml` (4.8),
    `3-region-equations.yml` (4.9, 4.11) and `5-find-the-mistake-choices.yml` (4.14).
- The owner's decisions on the December 2026 feel review (its "Needs the owner's decision" list, all 12 decided; stacked
  branches `owner-1-teacher-link`, `owner-3-examples-help`, `owner-9-plots-wait`, `owner-6-save-progress`,
  `owner-7-checkup-start`, `owner-z-docs`). Built:
  - 1, the teacher's link: the teacher view's switch is in the page only with `?teacher=1` in the address (read once from
    `location.search` as `TEACHER_LINK`, never the hash), or after the teacher word is typed in the "Teacher word" box of
    "For teachers" (`teachers.word` in `src/look-config.js`, for that visit only; any other word gives the `tw-no` line;
    `tw-` keys). Until then `teacherInit()` keeps `#teacher-toggle-row` out of the page, the view stays off and a stored
    `stepcheck-teacher` is not read; the box is gone with the link. What is typed is never stored or sent. It keeps
    students from finding the answers by accident; it is not a password. Teacher notes and Map review show no answers and
    stay as they were. `test/e2e.js`'s `newPage` and `serverPage` add `teacher=1` by default (`teacher: false` opts out);
    `scripts/coach-eval.js` opens `/?lang=xx&teacher=1`. `E2E_ONLY=dec-1`.
  - 3, a worked example on the problem is help: `progress.done.help` (and `clicked.helpKinds`) also hold `example` ("See an
    example" when it showed one) and `next-4` ("What's next?" level 4 when it showed one), named apart from `hint-3` so the
    card's deepest hint rung stays true; `example-none`, `next-4-none`, levels 1 to 3 and the warm-up are not help.
    `E2E_ONLY=dec-3`.
  - 6, the save code on the closing screen of "Today's session": `#ss-code` holds `#ss-code-line` (`ss-close-code`) and
    `saveCodeRow(code, ids, done)`, the same code-and-Copy row as the tree's box, from `saveCode()`. It was behind an
    outlined "Save my progress"; since step Q4 it is there without a press. The box stays on the tree tab. In that row the
    `<code>` is `aria-hidden` and an `.sr-only` copy beside it spells the code (a label on a `<code>` is not read).
    `E2E_ONLY=dec-6`.
  - 7, the check-up's starting point moves to the nearest open skill under a miss (under `src/diagnostic.js` above).
    `test/quick-sim.js` and `scripts/quick-checkup-sim.js` print `missBranch` and `plotFromIneq`; `START=low` prints the
    older rule. `E2E_ONLY=dec-7`.
  - 9 and 10, data plots that would show the answer wait (under Part 4 above). `E2E_ONLY=dec-9`.
  Not built, on purpose: 2 (one help button), 4 ("Bonus" fold), 5 (no planted sample), 8 (a story bar), 11 (exponent chips),
  12 ("Card for your teacher" only at the end); `docs/review-2026-12-feel.md` says why for each.
- `.github/` – Copilot instructions, Copilot setup steps, CI.

## Conventions

- Every engine change needs a new case in `test/cases.js` that fails before the
  change and passes after. All existing cases keep passing.
- New practice problem: add to `src/problems.js` with `sample`, `solution` and
  `skills`: 1 to 4 ids from `data/skills.json`, main skill first (not "not-yet"),
  then only skills the solution uses that aren't already prerequisites of the main
  skill. If the engine names the planted mistake, it must be a `commonMistakes` id
  of those skills or the skills under them. Then run `node scripts/skill-map-review.js`.
- New or changed skill: give it a `shortName` in both data files (see "Short student names"), then run
  `node scripts/skill-map-review.js` and `node scripts/tree-audit.js`.
- New Regents practice question: add or edit a template in `scripts/regents-templates*.js` (never the JSON), in
  English and Spanish, original (never a released exam's wording, numbers, names or context). A multiple-choice
  template lists each other choice with the catalog mistake it comes from; shown work carries its `solution`, its
  `rubric` data and planted slips with the credit each earns. Then run `node scripts/regents-gen.js`, update the
  numbers `docs/regents-practice.md` states, and run `node test/regents-items.js`. NEVER show an item's `text` when it
  has a `story`: it is engine markup and can hold the key.
- New mistake type: catalog entry with its `errorType` (and its row in `docs/regents-practice.md`) + `tagToMistake` mapping in `src/problems.js`,
  and where possible a detector in `mistakeRules()` in `src/engine.js`. Add the id
  to the `commonMistakes` of the skills it belongs to, drop any matching
  `proposedMistakes` entry, and run `node scripts/skill-map-review.js`.
- `src/engine.js`, `src/problems.js`, `src/pictures*.js`, `src/explore.js`, `src/fading.js`, `src/clicked.js`,
  `src/tree*.js`, `src/progress.js`, `src/diagnostic.js`, `src/savecode.js`, `src/cardcode.js`, `src/game.js`, `src/steps*.js`, `src/asking.js`, `src/visuals.js`, `src/examples.js`, `src/find.js`, `src/lost.js`, `src/speak.js`, `src/glossary.js`, `src/review.js`, `src/session.js`, `src/links.js`, `src/printpack.js`, `src/brief.js`, `src/reteach.js`, `src/study.js`, `src/teacher-progress.js`, `src/teacher-progress-config.js`, `src/teacher-plan.js`, `src/teacher-views.js`, `src/teacher-charts.js`, `src/regents.js`, `src/look-config.js`, `src/look-icons.js`, `src/look-art.js`, `src/sound.js` and `src/boot.js` stay plain ES5 (`var`, `function`).
- math.js is pinned to 15.2.0 in `package.json`, `src/shell.html`, and
  `test/e2e.js`. Change all three together.
- Don't add dependencies unless they remove real work, and ask the user first.
- The page must stay a single self-contained file plus the math.js script. Its data is packed inside it (gzip in
  base64 text) and unpacked by the browser itself; nothing is fetched.

## Commands

```bash
npm ci
npm run build        # writes dist/
npm test             # every Node test file through test/all.js (the engine, every module, the build, the server), about 15 minutes;
                     # it keeps going after a failure and lists the files that failed; `node test/all.js find steps` runs the matching files
npm run check        # build + every Node test file + every browser check, in parts, several at a time (test/check.js; CHECK_WORKERS=1:
                     # one after another; --out <folder> after `node test/check.js` keeps every part's output)
                     # (first: npx playwright install --with-deps chromium)
npm run test:e2e                               # build + browser tests only (about 15 minutes)
E2E_ONLY=find node test/e2e.js                 # one browser section alone, after a build. The names: aria, both, checkin, clean,
                     # asking, cardcode, comeback, counting (step C1: what counts toward done), es-lines, classes, explorer, find, frame, frame-press, pick-else, lang-question, lost, gloss, handoff, inview, natural, own, pacing, phone, q2, quick, regents, repeat-warm, review, school, links, links-plus, dead-ends, access, print, print-more, reteach, brief, regents-day, save-line, learn, small, selfhost, guess, keep, regents-link, measure, session, shipped, size, speak, teacher-app, teacher-look, trail, used, win,
                     # usedcredit, tree-trail, tree-review, fixes and fixes-…, look-…, feel-1-1 to feel-1-5, feel-2-1 to feel-2-5, feel-3-1
                     # to feel-3-4, feel-4-1 to feel-4-15, dec-1, dec-3, dec-6, dec-7, dec-9 (the E2E_ONLY === lines near the end of
                     # test/e2e.js are the list; look-season is the winter looks)
E2E_ONLY=aria node test/e2e.js                 # the screen-reader snapshots alone (test/aria/)
ARIA_UPDATE=1 E2E_ONLY=aria node test/e2e.js   # re-record them after a change made on purpose; say so in the commit
node scripts/size-report.js                    # what dist/standalone.html is made of, raw and gzipped
node scripts/load-time.js                      # five cold loads each way on a slow phone connection (about 2 minutes; quiet machine)
node scripts/coach-eval.js --dry-run           # the AI coach quality check with made-up replies (no key, writes no doc)
node scripts/spanish-terms.js                  # docs/spanish-terms.md: Spanish math terms spelled two or more ways (not in npm test)
```

## How to work

- One step = one branch = one pull request into `main`. Name branches by step
  (`step-1-real-work`, `step-2-systems`, ...). After opening a PR, stop and
  wait for the user to merge it before starting the next step.
- Run `npm run check` before opening every PR. All existing tests keep passing.
- Ask the user before adding dependencies, changing the math.js version, or
  touching `.github/workflows`.
- No `ANTHROPIC_API_KEY` is available. AI-related tests use the mock.
- Each PR description says in plain words what changed, the test results, and
  anything the user should check by hand.
- If a step needs a decision from the user (a cost, a privacy choice, an
  account), stop and ask instead of guessing.
