# Page size and speed

*Six improvements, Part 4, item 7a. Measured November 13, 2026. The start was measured again on December 23, 2026 (step
Q10: "The start today", next).*

The student page is one file, `dist/standalone.html`. A student on a slow phone connection waits for the whole file
before **Check my work** can be used. This step made the file smaller and the wait shorter without taking any feature
out, without a new dependency, and still as one file plus the math.js line.

## The start today (step Q10, December 2026)

The page has grown since November (more questions, more screens), and its first screen is now the quick check-up, not
the work sheet. So these are new numbers, not a comparison with the table under them. "Before" is the page as step Q10
found it (commit `c790233`), "after" is the page with step Q10, measured one right after the other.

| On the slow phone profile | Before | After |
|---|---:|---:|
| Until the first words ("Loading…") are on screen | 0.7 s | 0.7 s |
| Until the check-up's first card can be used, from our own server | 13.2 s (11.4 to 13.9) | **9.7 s** (9.3 to 10.0) |
| The same from a host that does not compress | 29.2 s (28.6 to 31.2) | 25.6 s (25.5 to 27.6) |
| The longest time the page can't answer a tap while it starts | 5.0 s (3.5 to 5.6) | **1.6 s** (1.4 to 1.9) |
| Problems the math engine reads before the first card | 1,151 | 20 |

Of the 9.7 s, 7.7 s is the download itself (1,193 KB on this connection); a step like this one can't shorten that part.
The target of 3 seconds is **not met by 6.7 s**. What changed is the time after the page has arrived: it used to work
for about 5 seconds with the screen standing still, and now for about 2.

- **Where the 5 seconds went.** To plan the check-up the page asked the math engine what kind of problem each of its
  1,135 check-up items and its practice problems is, one by one, every time it opened. The answers never change, so
  they are now written next to each problem when the questions are made (`scripts/content-gen.js`), and `npm test`
  compares every one with the engine.
- **The web fonts no longer hold the page up.** The page shows with the device's own letters and changes when the fonts
  come; a school filter that blocks the font host no longer leaves the page empty while it waits.
- **If math.js never comes** (a filter, a dead connection), the page says so after 15 seconds and offers to load again.
  It used to keep waiting with nothing on the screen but an empty sheet.

How it was measured: `node scripts/load-time.js`, and the same with `--page` on the older page, five cold loads each,
medians with the range in brackets, the same slow profile as below. **The machine was not quiet:** other work was
running on it (a load of 8 to 16 on 4 processors), so the waits here are on the slow side, for both pages, and a quiet
machine will show smaller ones. The download part (7.7 s) does not depend on the machine.

## The numbers in November 2026

| | Before | After | Target |
|---|---:|---:|---:|
| The file on disk ("raw") | 4,633.7 KB | 2,694.7 KB | 1,800 KB: **not met by 895 KB** |
| The file gzipped (what a web server that compresses sends) | 1,113.0 KB | 889.7 KB | |
| Wait until Check is usable, from our own server (`server/index.js`) | 25.8 s (25.7 to 25.8) | 6.6 s (6.6 to 6.7) | 3 s: **not met by 3.6 s** |
| The same wait from a host that compresses (gzip) | 7.7 s (7.7 to 7.7) | 6.6 s | |
| The same wait from a host that does not compress | 25.8 s | 15.9 s (15.8 to 15.9) | |
| Until the page's frame is on screen (title, tabs, the work panel), from our own server | 1.4 s | 1.2 s | |

After the review fixes of November 2026 (the stacked pull requests that fixed the review's findings: new slip detectors,
a stricter leak guard, new words in both languages, clearer screens) the page was 2,804.7 KB raw and 920.2 KB gzipped.
(Part way through those fixes it was 2,751.5 KB raw and 905.2 KB gzipped.) The friendly look (a new design system on
every student screen: the tokens, three web fonts by link, line icons and small drawings in code, the restyled
components, and the fixes from its review before the pull request) brought it to 2,888.9 KB raw (2958284 bytes) and
941.3 KB gzipped (963902 bytes). The December 2026 feel review's proposals up to 4.7 brought it to 2,992.2 KB raw (3064049 bytes) and 968.6 KB gzipped (991830 bytes). Build steps 1 to 6 of December 2026 (messy lines, answer only, "Check my work", school mode, teacher links, the print pack) brought it to 3,042.3 KB raw (3115344 bytes) and 982.1 KB gzipped (1005698 bytes). Build steps 7 to 10 and ideas steps 1 and 2 (the adult brief, "Like the real day", readability, the small items, natural work, the teacher's typed problems in a link) brought it to 3,078.7 KB raw (3152613 bytes) and 992.2 KB gzipped (1016006 bytes). Ideas step 3 (the exit ticket and the "Find the mistake" worksheet, with the fixes from its review) brought it to 3,099.1 KB raw (3173518 bytes) and 997.5 KB gzipped (1021426 bytes). Ideas steps 4 and 5 ("What to reteach tomorrow", on the teacher page only, and class pacing, the ?unit= link key) brought it to 3,106.4 KB raw (3180945 bytes) and 999.4 KB gzipped (1023338 bytes). Ideas step 6 (card codes: `src/cardcode.js`, the closed hand-off card as a short code, its renderer and the "Read a card code" box, with the fixes from its review) brought it to 3,128.5 KB raw (3203612 bytes). Ideas step 7 (the save code's line under "You finished …!", with the fixes from its review) brought it to 3,131.4 KB raw (3206538 bytes) and 1,006.2 KB gzipped (1030360 bytes). Ideas step 8 (the Learn lines of "Today's session": `data/learn.json`, packed as `StepCheckLearn`, and the page code that shows them) brought it to 3,142.0 KB raw (3217385 bytes) and 1,012.3 KB gzipped (1036552 bytes) with the lines of 44 of the 141 skills; with the lines of all 141 skills and the fixes from its review it was 3,157.8 KB raw (3233609 bytes) and 1,024.2 KB gzipped (1048747 bytes). The Simplify review's version 1 prototype (branch `proto/v1`: the core switch with `dist/full.html`, the teacher's links and card, the hint and engine fixes; 3,210.5 KB raw and 1,026.5 KB gzipped on its own) merged with all of the above brought it to 3,362.0 KB raw (3442645 bytes) and 1,077.9 KB gzipped (1103728 bytes). Main's later changes of December 18, 2026 and "What is it asking?" (step-asking: `src/asking.js`, its `ask-` words in both languages, the page's section and styles, and the `lines` of each check-up item) brought it to 3,423.2 KB raw (3505307 bytes) and 1,094.3 KB gzipped (1120532 bytes); the student-side polish of the same day (the tape picture, the climb lines, the grey examples, the rocket and the other fixes of its review) brought it to 3,445.8 KB raw (3528524 bytes) and 1,101.7 KB gzipped (1128108 bytes). The opening check-up, the Teacher app's sign-in (December 20, 2026) and "I get lost here" (December 21, 2026: `src/lost.js`, the panel's code, words and styles in `src/app.js`, `src/strings.js` and `src/style.css`, and each move's second sentence in `data/moves.json`) bring it to 3,497.4 KB raw (3581357 bytes) and 1,118.3 KB gzipped (1145164 bytes). The "Marked Work" redesign's second pass (the layout by the room the lines need, one sheet for every task screen, the printed chart of the tree, the compacted game layer, the Teacher app's "More tools", and the words) brought it to 3,541.6 KB raw (3626563 bytes) and 1,114.0 KB gzipped (1140745 bytes). The "Trail" rebuild's steps R1 to R5 (December 2026: the tokens and type, the controls, the practice sheet, the help ladder, and the solved, finished and closing moments; mostly styles and the page code for the new layouts), with the rounding step A1 (about 2.5 KB in the engine), brought it to 3,603.1 KB raw (3689528 bytes) and 1,126.9 KB gzipped (1153969 bytes). Step R7 of the "Trail" rebuild (the Skill tree tab: the "You are here" strip, the map's cards, the climb's rail and links, the drawer; styles and drawing code, with the tab's older rules still in `src/style.css`; about 45 KB, and about 28 KB more with its design review's fixes: the filled rocket, the links of a pick, names cut between words, the drawer kept in the window), with step R5b (the win moments after their review, about 15 KB, which main had left inside the allowance), brought it to 3,689.6 KB raw (3778146 bytes) and 1,146.2 KB gzipped (1173726 bytes): the target of 1,800 KB is not met by 1,890 KB. Step R6 of the rebuild (the check-up's trail and card, the session's bar, the lesson's pictures; about 50 KB) and step Q3 (slips named as what the student did, with the pictures and hints that go with it; about 17 KB) brought it to 3,757.8 KB raw (3847984 bytes) and 1,164.2 KB gzipped (1192111 bytes). Step A2 (99 new practice problems in two languages, so that twelve skills ask their own question, their check-up questions and worked examples, and what the engine learned to read for them; about 44 KB) brought it to 3,801.7 KB raw (3892978 bytes) and 1,190.2 KB gzipped (1218815 bytes). Steps Q10, Q1, Q7, Q16 and Q11 (loading and a coach that waits for the student, no dead ends, help that stays in view, short student names for the skills, accessibility repairs and a search that finds skills by a student's own words; about 12, 12, 20, 4 and 20 KB, mostly page code) brought it to 3,869.8 KB raw (3962629 bytes) and 1,211.8 KB gzipped (1240895 bytes). Four steps of the December 2026 brief (Q2, Next in view; Q12, Regents and the picker; Q6, the session's steps; Q13, Find the mistake, Which move comes first and My own problem) brought it to 3,930.6 KB raw (4024884 bytes) and 1,229.0 KB gzipped (1258464 bytes). Steps Q8, Q4 and C1 of December 2026 (typing on a phone, the save code and coming back, what counts toward done) brought it to 3,984.0 KB raw (4079627 bytes) and 1,241.5 KB gzipped (1271337 bytes). Steps D3, C2, Q14 and B of December 2026 (earlier help, a later day, one name for one thing, the winter looks; about 43 KB) and step T5 of January 2027 (the record by class number, switched off; about 18 KB) brought it to 4,044.7 KB raw (4141749 bytes) and 1,257.2 KB gzipped (1287376 bytes): the target of 1,800 KB is not met by 2,245 KB. The recorded size
(`test/size-budget.json`) is that one; the table of pieces below is for that page. The waits were not measured again.

"After" is the page as it stands at the end of Part 4, with Regents practice (Part 3), the screen-reader step and
the fixes from the review merged in: the sizes and the waits are for that same page. "Before" is the page as this
step found it (commit `44bc017`). Part 3's own review fixes were merged in afterwards, so Part 3's finished page is a
little bigger than "Before": 4,662.1 KB raw and 1,119.1 KB gzipped. `npm test` fails when this file's sizes are not
the recorded ones (`test/size.js`).

1 KB is 1,024 bytes. Each wait is the median of five cold loads (nothing cached), with the range in brackets, in
Chromium with the network held to 1.6 Mbps down, 750 kbps up and 563 ms of delay per request ("Slow 4G") and the
processor slowed 4 times. math.js (172 KB gzipped) came through the same slow network. This is the profile the plan
names: the page from the local server, slowed by the browser's own settings.

The waits were measured on November 13, 2026 on a machine doing nothing else, the "before" page and the "after" page
in the same sitting (`node scripts/load-time.js`, and the same with `--page` on a build of `44bc017`). A second
sitting right after gave the same medians to within 0.1 s. The times barely move between runs because almost all of
the wait is the download. The frame is on screen after 1.2 s from any host that compresses, before and after.

Why the first row of waits changed so much: until this step `server/index.js` sent the page uncompressed, all
4,633.7 KB of it. It now gzips the page for every browser that reads gzip (all of them do), so 890 KB cross the network
instead.

## What changed

1. **The data is packed.** The practice problems, check-up items, worked examples, Regents-format questions, the skill
   map and the rest (13 pieces, 1,713.2 KB as plain text) are gzipped when the page is built and written into the page
   as text (377.3 KB). The browser unpacks them itself with a built-in tool (`DecompressionStream`). Nothing is fetched,
   stored or sent: the data is still inside the one file.
2. **The page's own code goes in without its comments** (620 KB of notes for programmers). The source files keep
   every comment. The tool that takes them out does not trust itself: for every file, the JavaScript engine (V8, the
   one in Chrome) must compile the code with the comments blanked into exactly the same program, byte for byte, or
   that file goes into the page untouched. All 29 files (`src/boot.js` and the 28 modules) pass
   today, and so does the small piece of skill names the build makes from the skill map.
3. **Two small lists were in the page twice** (each skill's name and its prerequisites, 19.3 KB, also inside the
   skill map). The page now builds them from the skill map.
4. **The server gzips the page** (`server/index.js`, a few lines with Node's own `zlib`).
5. **The code is not compressed and not minified.** It is still readable in the page, and an error message still
   points at real code.

## What a student sees

- "Loading…" ("Cargando…") in the middle of the page's own color is on screen after about 0.7 s on the slow connection,
  and the page's title joins it at the top. Nothing else shows until the first screen is ready: no empty sheet, no tab
  that does nothing yet. Then the first screen comes in one step, and the title does not move. (Until step Q10 the
  empty Practice sheet showed first, then changed into the check-up.)
- With no math.js after 15 seconds (`boot.mathWaitMs` in `src/look-config.js`): "The math checker didn't load. Check
  your internet connection and reload the page." with a button, in English or Spanish. If math.js comes after all, the
  page starts by itself.
- On a browser too old to unpack the data, the page shows its title and one plain message, in English or Spanish:
  "This browser is too old for this page. Please open the page in a newer Chrome, Edge, Firefox or Safari." /
  "Este navegador es muy antiguo para esta página. Abre la página en un Chrome, Edge, Firefox o Safari más nuevo."
  If the data does not unpack for any other reason: "The page did not finish loading. Please load it again." /
  "La página no terminó de cargar. Vuelve a cargarla." Never a blank page. The versions are in the README under
  "Browser support" (in short: Chrome and Edge 80, Firefox 113, Safari and iPhone / iPad 16.4).

## Where the bytes are now

`node scripts/size-report.js` prints this table for any built page ("gzipped alone" is each piece compressed by
itself, about what it adds to the download; "unpacked" is a data piece's size as plain text).

| Piece | Kind | In the file (KB) | Gzipped alone (KB) | Unpacked (KB) | Share of the file |
|---|---|---:|---:|---:|---:|
| app.js | code | 980.5 | 261.4 |  | 24.2% |
| engine.js | code | 706.2 | 190.8 |  | 17.5% |
| styles (other) | styles | 391.5 | 61.6 |  | 9.7% |
| strings.js | code | 344.3 | 95.0 |  | 8.5% |
| StepCheckProblemPool (packed) | data | 153.5 | 115.6 | 693.1 | 3.8% |
| tree-explorer.js | code | 152.2 | 40.7 |  | 3.8% |
| visuals.js | code | 141.6 | 38.4 |  | 3.5% |
| steps.js | code | 100.5 | 26.0 |  | 2.5% |
| explore.js | code | 78.7 | 21.1 |  | 1.9% |
| problems.js | code | 74.7 | 18.5 |  | 1.8% |
| StepCheckRegentsItems (packed) | data | 70.2 | 52.9 | 445.4 | 1.7% |
| pictures.js | code | 62.3 | 17.6 |  | 1.5% |
| StepCheckDiagnosticItems (packed) | data | 56.3 | 42.4 | 256.5 | 1.4% |
| speak.js | code | 45.4 | 13.0 |  | 1.1% |
| progress.js | code | 41.7 | 11.1 |  | 1.0% |
| regents.js | code | 39.4 | 11.2 |  | 1.0% |
| session.js | code | 37.7 | 10.4 |  | 0.9% |
| StepCheckExamplesPool (packed) | data | 34.5 | 26.1 | 179.6 | 0.9% |
| diagnostic.js | code | 34.0 | 8.8 |  | 0.8% |
| examples.js | code | 33.9 | 9.5 |  | 0.8% |
| StepCheckSkillMap (packed) | data | 33.3 | 25.1 | 104.6 | 0.8% |
| find.js | code | 26.5 | 7.7 |  | 0.7% |
| fading.js | code | 23.4 | 6.8 |  | 0.6% |
| cardcode.js | code | 23.1 | 7.5 |  | 0.6% |
| StepCheckLearn (packed) | data | 22.9 | 17.2 | 53.7 | 0.6% |
| asking.js | code | 20.9 | 6.6 |  | 0.5% |
| the page's own HTML (frame, tags) | html | 19.8 | 5.0 |  | 0.5% |
| StepCheckExamplesData (packed) | data | 19.5 | 14.7 | 54.6 | 0.5% |
| links.js | code | 19.3 | 6.1 |  | 0.5% |
| which.js | code | 18.2 | 5.3 |  | 0.5% |
| review.js | code | 17.5 | 5.1 |  | 0.4% |
| lost.js | code | 16.1 | 5.3 |  | 0.4% |
| StepCheckWarmups (packed) | data | 14.9 | 11.3 | 40.5 | 0.4% |
| StepCheckSkillMapEs (packed) | data | 14.0 | 10.5 | 40.0 | 0.3% |
| savecode.js | code | 13.1 | 4.3 |  | 0.3% |
| glossary.js | code | 12.4 | 3.8 |  | 0.3% |
| game.js | code | 12.4 | 3.8 |  | 0.3% |
| clicked.js | code | 12.0 | 4.1 |  | 0.3% |
| tree-config.js | code | 11.1 | 3.9 |  | 0.3% |
| steps-config.js | code | 10.6 | 3.5 |  | 0.3% |
| look-art.js | code | 9.6 | 3.0 |  | 0.2% |
| tree-explorer-config.js | code | 9.5 | 3.3 |  | 0.2% |
| StepCheckGlossaryData (packed) | data | 9.0 | 6.8 | 23.8 | 0.2% |
| pictures-config.js | code | 9.0 | 3.1 |  | 0.2% |
| unlock.js | code | 8.1 | 2.4 |  | 0.2% |
| look-icons.js | code | 8.0 | 3.1 |  | 0.2% |
| printpack.js | code | 7.8 | 2.5 |  | 0.2% |
| brief.js | code | 7.6 | 2.7 |  | 0.2% |
| boot.js | code | 6.2 | 2.3 |  | 0.2% |
| StepCheckMoves (packed) | data | 6.2 | 4.7 | 14.1 | 0.2% |
| sound.js | code | 5.2 | 1.8 |  | 0.1% |
| StepCheckSkillVisuals (packed) | data | 5.1 | 3.9 | 29.8 | 0.1% |
| study.js | code | 4.7 | 1.8 |  | 0.1% |
| look-config.js | code | 3.5 | 1.4 |  | 0.1% |
| StepCheckRegentsReference (packed) | data | 2.7 | 2.1 | 6.5 | 0.1% |
| styles (other) | styles | 0.8 | 0.4 |  | 0.0% |
| StepCheckWhichItems (packed) | data | 0.4 | 0.3 | 1.1 | 0.0% |
| skills (built from the skill map) | code | 0.4 | 0.2 |  | 0.0% |
| StepCheckBankKinds (packed) | data | 0.3 | 0.3 | 1.2 | 0.0% |
| script 1 | code | 0.1 | 0.1 |  | 0.0% |
| styles (other) | styles | 0.0 | 0.0 |  | 0.0% |
| start (one line) | code | 0.0 | 0.0 |  | 0.0% |

- code: 3189.3 KB in the file in 43 pieces (78.9%), 875.4 KB gzipped piece by piece
- data: 442.7 KB in the file in 15 pieces (10.9%), 333.9 KB gzipped piece by piece
- styles: 392.4 KB in the file in 3 pieces (9.7%), 62.0 KB gzipped piece by piece
- html: 19.8 KB in the file in 1 piece (0.5%), 5.0 KB gzipped piece by piece
- total: 4044.7 KB raw (4141749 bytes), 1257.2 KB gzipped as one file (1287376 bytes)
- not counted in a piece: 387 bytes

Before this step the same four kinds were: code 2,758.3 KB, data 1,721.7 KB, styles 139.9 KB, HTML 13.7 KB.

## Why the targets are not met, and what the next step would cost

**1,800 KB.** The page's own code is now 2,165 KB of the 2,695 KB. Everything that could be done without touching
the code's form is done. Left in on purpose: 14 KB of comments in the style sheets. The ways down from here, each
one the owner's call:

| Next step | The page would be about | Wait on Slow 4G | What it costs |
|---|---:|---:|---|
| Pack the code the same way as the data (no dependency) | 1,290 KB | the same 6.6 s from a server that compresses; about 8 s instead of 15.9 s from one that does not | The browser would have to turn text into code. Hosts with a strict security policy forbid that, and an error would point into unreadable text. The engineering review of this plan said not to. |
| A minifier at build time (shorter names, no blanks) | 1,650 to 1,750 KB | about 5.5 s | A new build-time dependency (the rules say to ask first), and the code in the page stops being readable. |
| Move the page's words (`src/strings.js`, 235 KB) into the packed data, and drop the code's leading blanks | 2,380 KB | about the same | A day of careful work on how every module reads its words; still short of the target. |

These three sizes and times are estimates worked out from the measured pieces, not measurements.

**3 seconds.** On this connection 3 seconds is room for about 390 KB in all, and math.js alone is 172 KB of it. The
page would have to arrive as about 220 KB, a quarter of what it is, and no way of packing gets there. What would
actually shorten the wait:

- **Let the browser keep the page between visits.** Done since (trial step 7): `server/index.js` sends an `ETag`, so a
  browser that has the page asks "has it changed?" and gets a one-line answer instead of the whole page.
- **Start the app before all the data has arrived.** The big pieces (the practice pool, the Regents questions, the
  check-up items) could sit at the end of the file and be added once they arrive. The hand-written problems would be
  usable after about 5 s (an estimate). This changes how four modules read their data: several days, with care.
- **Host the page somewhere that compresses better.** A host that serves Brotli would send roughly 700 KB instead of
  890 KB (an estimate; Brotli is not in the browser's unpacking tool, so it cannot be used inside the file).

## How to measure again

```bash
npm run build
node scripts/size-report.js          # what the page is made of
node test/size.js                    # the size against the recorded size, and the target line
node scripts/load-time.js            # five cold loads each way on the slow profile (about 2 minutes)
node scripts/load-time.js --page path/to/an/older/standalone.html   # the same for an older build
```

`test/size.js` fails when the page grows more than 50 KB past the recorded size (4,044.7 KB now). It prints the target
line ("target 1,800 KB: not met by N KB") and never fails on it. It also fails when this file or the README's line
on page size no longer quotes the recorded sizes, so a re-recorded size cannot leave these numbers behind: after
`node test/size.js --record`, put the new sizes in the table at the top, paste the output of
`node scripts/size-report.js --md` over the table of pieces, and change the README's line.

## What was checked

- `test/build.js` (237 checks then, 359 since step Q10, in `npm test`): each data piece packs and unpacks to the same value and is its file; the
  built pages hold each piece once; the modules stand in the order they always ran in; the start of the page with
  data that arrives, a browser too old, and data that does not unpack (not gzip, not JSON, or damaged so that it is not even base64: each gets "load it
  again", never "too old"); the comment tool on 17 hard cases (`//` inside
  strings, web addresses, regular expressions, template text) and V8's check noticing one changed character.
- Browser checks (`E2E_ONLY=size node test/e2e.js`, 99 checks since step Q10): the page works after its start (type and
  check a problem, the tree tab, a Regents question, Spanish); "Loading…" and the title alone are on screen until the
  first screen, frame by frame; the math engine reads at most 60 problems before the first card, and the longest task
  of the start is shorter than reading every item would be on the same machine; fonts that never come, and math.js that
  never comes or comes late; with
  `DecompressionStream` taken away the message shows in English and Spanish, at 320 px, dark and forced colors, with no
  error; every data piece unpacked in the browser has the same fingerprint (SHA-256) as its file in `data/`; the server
  sends the page gzipped; nothing is stored or sent.
- `test/server.js`: the page is gzipped only for a client that asks (one that names gzip only to refuse it,
  `gzip;q=0`, gets the plain page), is the same page after unzipping, and a rebuilt page is never served from the old
  copy.

## For a person to check

1. Open the page on a real phone on a weak connection: does "Loading…" appear quickly, and does the first screen come in
   one step, without a jump?
2. Open it on the oldest device a student might use (an iPad or iPhone that stopped at iOS 15, an old Chromebook): do
   you get the app, or the plain message?
3. The versions in the README's "Browser support" table are from memory: check them against MDN.
