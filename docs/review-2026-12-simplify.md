# Review: a simpler app a teacher can assign (December 2026)

This is the "Simplify" review. It asks one question: what is the smallest version of the Algebra Step Checker that a
teacher can assign, that a student can use alone, and that both trust? It changed no app code on main. The AI coach (an
optional helper that writes hints with Claude) was off in every run, so every hint quoted here is a built-in hint.
Every student and reviewer in it is an AI agent playing a written persona, not a real person (part 8). Nobody has run
version 1 on real students. A prototype of it was built on its own unpushed branch and run with the same simulated
students (part 10). A number marked "predicted" is a prediction, "measured" comes from that prototype, and "inferred"
marks a claim no run showed.

Contents:
1. [The plan on one page](#1-the-plan-on-one-page)
2. [The 11 criteria: now, predicted and measured](#2-the-11-criteria-now-predicted-and-measured)
3. [Classroom-ready version 1](#3-classroom-ready-version-1)
4. [The change list, in build order](#4-the-change-list-in-build-order)
5. [What was defended and kept](#5-what-was-defended-and-kept)
6. [Open decisions for the owner](#6-open-decisions-for-the-owner)
7. [Method](#7-method)
8. [The limits of simulated students](#8-the-limits-of-simulated-students)
9. [Screenshots](#9-screenshots)
10. [Proof: version 1 built and measured](#10-proof-version-1-built-and-measured)

---

## 1. The plan on one page

**What people said.** People who tried the app found it too complicated and overwhelming, and not ready to use as a
tool in a class. The last two reviews mostly added features. This one asks what can go.

**Where things stand.** On main, version 1 is a plan, not an app yet: this review changed no app code there (the
prototype below is on its own branch). Today's app is a prototype. Its README calls the claude.ai link "good for demos
and teacher feedback; not for real students", and says a class server needs a school's review and a signed
data-privacy agreement first (`README.md`, "Publish and share" and "Limits of this prototype"). So tomorrow a teacher
can try today's app with made-up work, or show it on a projector, but should not assign it yet. From the owner's go to
a first real class is about 2 to 5 weeks if the pull requests are merged in stacks (inferred, part 4 and O22). Review,
hosting and finding a class drive that time more than writing code.

**Measured on a prototype.** A working version 1 was built on an unpushed branch and run against today's app with the
same 25 simulated students, with today's app run twice to show the noise (part 10). Beyond that noise, version 1 made
the first Check sooner (visit-1 median 52 s against 82 and 109 s), slips named by their own name rose from 50% to 75%,
and 19 of 25 would come back (14 and 13); its first screen has 5 controls and 47 words, not 8 and 141. Endings did not
move. Fix first: a picture rung shows the answer on 44 problems (today's app too), and one regression ends the help
with no worked example when "What's next?" cannot plan the line (one student solved nothing in two visits).

**What we found.**

- **The core works, and students trust it.** A student writes one step per line and presses Check. The checker (the
  part of the app that does the math) finds the first step that slipped, marks where it slipped, names the slip in one
  kind sentence, and asks a question instead of giving the answer. We rewrote 4,934 correct lines on equation,
  inequality, expression, system and function problems the way a student might (sides swapped, terms in another
  order), and the checker flagged none of them. It also flagged no skipped middle step (0 of 512 problems). Two gaps
  remain: on graph, exponential and data problems 38 of 401 swapped lines were not read, and on 741 of 1,350 planted
  slips (55%) the mark covers the whole line, not one part (K14 fixes both). No simulated student quit because the app
  called wrong work right. The students who said they would come back named this part: the checker and the slip name.
- **Around the core there is too much.** A new student meets about 43 ideas in the first three minutes. (An idea is a
  name, rule or word the student must learn to use the app, not the math.) 36 of them are not needed to write work,
  check it and fix a slip. The first screen has 8 controls (buttons, boxes and links). Its biggest button, "Start
  today's session", starts a grade 6 to 8 lesson on adding integers, whatever the teacher wanted that day. "Check my
  work" is about two screens down on a phone. One flagged line offers 12 pieces of help through three different help
  buttons, and two sets of hints can be open at once, each with its own counter. A solve is followed by points (XP), a
  streak, "name the skills", "explain one step", a skill map and more: up to 14 controls under the verdict.
- **A few wrong verdicts hurt trust most.** Three stand out:
  - In a story (word) problem, the grey text in line 1 asks for "an equation using x", then the checker flags exactly
    that line. The integers lesson serves such stories: in 500 simulated first sessions, every one held at least one.
    This caused 2 of the 7 quits from confusion.
  - Pressing Enter starts the next line as a copy of the line above, so the student's typing is glued onto it. The
    checker then names a slip the student never made. That false slip reaches the teacher, on the card (the short
    summary a student shows the teacher at the end) and in the class totals (the counts a class server keeps). Every
    one of the 25 students met this.
  - On 4 problems the second hint states the answer. That breaks the rule that hints never give the answer away.
    (A later sweep counts 13, with 9 quadratics whose hint names x = 0, and finds a picture that draws the answer on
    44: part 10.)
- **The teacher cannot assign anything.** No link opens a chosen problem or skill. Every new student starts on the same
  integers lesson. The card over-claims (one slip, fixed alone, became "a prerequisite gap"), and nothing carries to
  the next day.

**Version 1, in one sentence.** It checks my algebra one line at a time, shows me where I slipped, and gives me a
hint, not the answer.

**What version 1 keeps.** The checker and its verdicts. The mark under the part that slipped. The one-sentence slip
name. Hints that say what to do. Pictures of the student's own numbers (number line, tiles, area boxes). Worked
examples of the same move, as the third hint. Math words you can tap for a meaning, Read aloud with a voice on the
device, and Spanish everywhere. The graph grid and the other tools some problem kinds need. On a class server, the
class totals, which count five things per class and nothing more: the class code, the problem, finished or not (with a
flag that turns an earlier "not finished" into "finished"), and the kinds of slip that came up. No names and no
student work.

**What it hides.** Everything else stays in the code, switched off on the student page (version 1). The owner also
publishes a second page from the same code, the full page, with everything on. A teacher hands out its address, the
full link, only on purpose: for tutoring, a class that runs on points, or Regents season. Nothing a student can press
turns the extras back on. Hidden on the student page (O1):
- the game: points, streaks, the rocket, quests and missions;
- the skill map and progress across visits: the skill tree and the save code (O7);
- the guided extras: Today's session, the check-ups, naming the skills, Regents practice, Find the mistake;
- the extra help: "What's next?", the "See an example" button, the guided step and the full solution (O1a).

**What it moves to the teacher.** The answers (the teacher view, a switch that shows each problem's answer) sit behind
the teacher's own link or the teacher word. The teacher word is a word from the teacher docs, typed under "For
teachers" (owner decision 1). It keeps students from finding answers by accident; it is not a password. A teacher page
makes the class link; on a class server it also prints the answers. Teacher notes (a log of the visit for a tutor) and
Map review (a teacher's page that reviews the skill map) stay on the full page, behind the same link or word (O14).

**What it cuts** (O10a, O10b). "Which move comes first?" (a sorting game no student used), the full check-up (the
quick one stays behind the switch), 8 toolbox "tools" that change nothing, nicknames for skills, a "Show coming soon"
bar that never shows, and "freeze days" that protect a streak. Two other modes no student used, Explore with pictures
and Like terms practice, wait one term behind their switch before the owner decides.

**What it fixes first, before another teacher sees it.** On every page, today's full app included: the story flag,
the Enter copy, the hint that states the answer, misleading words around verdicts (such as "Every step checks out" over
12 = 3), common slips with no name (dividing in the other order), hints that start over on the same slip, "Next
problem" wandering into hard special cases, the card's over-claims, the teacher view staying on after the teacher
walks away (a student saw the next answer), and a first load with no words in view.

**What a student sees.** One screen: the problem, line 1, "Check my work" and "I'd like a hint" (O1b). Nothing is
checked or opened before the student acts. After a slip: the mark, the slip name, at most one picture of their own
numbers, and one help button that gives up to three hints, one at a time (O1a). After a solve: "Every step checks
out", at most one line that is true for this solve, and "Next problem" (O1c). That line is "You did every step on your
own." with no slip and no help, or "You fixed the slip in line 2." after a slip fixed with no help asked; after hints
there is no line about help. Nothing is saved: closing the tab ends the visit, so the student shows, prints or copies
the card first.

**What a teacher does.** Make a link for the class in about 1 to 2 minutes once it is hosted (predicted; modeled on
the prototype's test server at about 4.5 to 5, part 10): pick a
skill, tick up to 8 of the app's problems, or type up to 8 problems from a worksheet. Say one thing: "Open this link."
Students work alone. If the school runs a class server (a small program someone must host, with HTTPS and a signed
data-privacy agreement), a dashboard updates itself and shows, for each problem, how many students are still working on
it and the slip that came up most. At the end each student shows (or prints, or copies) one short card: which problems
are done, which need the teacher, and where to start next time (an example is in part 3.6). Without a server there is
no class view: the teacher looks at each student's card on that student's device. The next day the teacher sends a
warm-up link (server only) or the same link from problem 4. All of this needs a place to host the link (O2): on
claude.ai we do not know yet whether a link reaches the app (measure 1).

**What it costs.** About 34 changes in about 56 pull requests (one reviewed piece of code each), in five phases: tests
and docs now; trust fixes on every page; the switch, built but off; the teacher side and the student page as the
default; then the cuts. About 2 to 5 weeks from the owner's go to a first real class (inferred). Nine of the 34 changes
wait on an owner answer, mostly because they reverse an earlier owner decision on the student page. Part 6 holds 29
questions in all; replying "as recommended" answers every one. A student who comes for points (one of 25) or for
Regents practice (one of 25) keeps those on the full link.

**What we still do not know.**
- Whether a link can open the teacher's problems on claude.ai. If not, the class link needs another host (measure 1,
  O2).
- How long the page takes to be ready on an old Chromebook on a school network. On an emulated slow phone, Check worked
  after about 6 to 8 s where the host compresses the page, and after about 17 to 18 s where it does not (measure 2).
- How real students do in a real class period, and whether the checker holds up on their real work (measures 5 and 6).

Part 6 lists the measures to run first.

**Words this review uses.**
- **Checker**: the math engine (`src/engine.js`), which decides right and wrong by exact computation. A **slip** is a
  step that went wrong. The **verdict** is the checker's word on a line ("checks out" or "Look again").
- **Student page**: version 1, the app with core mode on; the **student link** opens it. **Full page**: today's app with
  everything, built from the same code with core mode off; the **full link** opens it. **The artifact** is the app
  published on claude.ai; today's address there is the **live link**.
- **Help button** and **hints**: one button beside Check. Its hints come one at a time, like the rungs of a ladder.
- **The card** (the teacher card): the short summary a student shows the teacher ("Show your teacher").
- **Class server**: `server/index.js`, hosted by a school or the owner. It keeps the **class totals** and runs the
  teacher's **dashboard**.
- **Teacher view**: a switch that shows the answers. **Teacher word**: the word that opens it on a page with no teacher
  link.
- **Set link**: a teacher's link that opens chosen problems.
- **K01 to K30, F1-1, F1-3, F1-4, F3-2**: the 34 changes of part 4. **O1 to O23, O-F1a, O-F1-4, O-F3-2**: the owner's
  questions of part 6. **S01 to S25**: simulated students. **R01 to R12**: reviewer walkthroughs. **RP01 to RP12**:
  reproductions.

---

## 2. The 11 criteria: now, predicted and measured

A working prototype of version 1 was built and measured (part 10): branch `proto/v1` at commit `db07bad`, in the
owner's working copy, not pushed. So the tables now hold three kinds of numbers. "Now" is measured on today's app, with
simulated students and scripts (part 8 says what that can and cannot show). "Predicted" is what this review wrote before
the prototype existed, kept as written. "Measured" comes from the prototype, with the same scripts and the same 25
simulated students, and each measure was checked by a second agent whose corrections win. Where a measured number
disagrees with the prediction, its cell says so. What a prototype cannot show (a real class, real student work, whether
claude.ai passes a link into the page) says "Not measured" and why.

**At a glance.**

| # | Criterion | Now (today's app) | Version 1 (predicted) | Version 1 (measured on the prototype) | Met? (measured) |
|---|---|---|---|---|---|
| 1 | One clear job | Not met: 0 of 25 first Checks within 30 s | Met with a teacher's link on a laptop; 2 taps on a phone; partly met with no link | 5 of 25 first Checks within 30 s, median 52 s; 1 tap at 1366, 2 on a phone or in a frame | Not met (far better than now) |
| 2 | It helps them learn | Partly: 69% of slips named, 80% fixed | Likely met (about 85% named, 85% fixed); to check on real work | 85% named, 88% fixed as counted; 78% and 79% on today's slip mix | Met as counted; real work not measured |
| 3 | Few ideas | Not met: 43 ideas in 3 minutes | Met if the owner counts taught ideas (3); not met if every app word counts (about 22; O3) | 24-27 ideas in 3 minutes; taught ideas 3 (the spec's reading) or 4-5 (the judge's); 25 app words | Partly |
| 4 | Calm screens | Not met: 8 controls and 141 words above line 1 | Met for the page's own words in English; in Spanish after 2 fixes; not met if a story's words count (O3) | 5 controls; 43 own words in English, 48 in Spanish; over 60 when a story counts | Met (O3 reading A) |
| 5 | One way to get unstuck | Not met: 3 help buttons, up to 3 kinds of help at once | Met | 1 help button on the page; on a phone, out of the window after a flagged Check on 8 of 26 problems | Partly |
| 6 | It keeps them going | Partly: all 25 reached a Check and solved one; 7 quits from confusion | Likely met | 25 reached a Check, 24 solved one; 8 quits from confusion; 19 would come back | Not met |
| 7 | Everyone can use it | Not met: 3 students blocked | 0 or 1 blocked, if the host compresses the page | 1 of the 3 still blocked (S06, by story text); the decimal comma unchanged | Not met |
| 8 | Ready for a teacher | Not met: no class setup on claude.ai; a terminal and 2,527 words of guides on the server | Met on a hosted class server; partly elsewhere | On a test class server: 0 clicks in class, setup about 4.5-5 min (modeled); claude.ai not measured | Partly (met on a server) |
| 9 | Teacher and student together | Not met: no hand-off from teacher to student | Met on a class server; mostly elsewhere | Link read in 10 of 11 cases; card 2nd after a solve; 0 of 23 misleading readings; frame and home gaps | Partly (met on a server) |
| 10 | Trust | Not met: 10 families of wrong verdicts | Met for the known issues once O11 is built; real work may find more | Hint words leak on 0 problems, but a picture shows the answer on 44; a story family still flagged | Not met |
| 11 | Simple in the code | Not met: 2 of 24 extras can be switched off | Met | 1 switch, 32 ids, two pages one line apart, 0 code deleted; gaps in the matrix test and the O18 rule | Partly |

**Where the sources are.** The working files of this review are not in the repository. They stay in the owner's
working copy, in `.simplify-work/` (left out of git), so a "Source" cell below names a file the owner can open and
other readers cannot. The screenshots in part 9 are in the repository. "Workflow A" is the evidence pass: the panel
report (25 simulated students, two visits each), the 8 fact files, the 12 reviewer walkthroughs (R01 to R12), the
student files (S01 to S25) and the reproductions (RP01 to RP12). "Workflow B" is the decision pass: the trust census,
the core-mode map and the teacher-flow map (verification), the judges C1 to C11 (one per criterion), the designs, the
merged spec, the resolved changes (K01 to K30, F1-1, F1-3, F1-4, F3-2) and the critic rounds (G1-1 to G3-4). "Inferred"
marks a claim no run showed.

**The full table.**

| # | Criterion and target | Now (measured) | Source of "now" | Predicted under version 1 | Met? (predicted) | Measured on the prototype |
|---|---|---|---|---|---|---|
| 1 | **One clear job.** First Check in 30 s or less and 1 tap; can say what the app is for after a minute | 0 of 25 first Checks within 30 s on visit 1 (1 of 50 visits in all). Median 77 s on visit 1, 121 s on visit 2. The fastest route to a Check of one's own work takes 3 taps and a scroll. The biggest button starts an off-topic lesson | Workflow A: panel report §1. Workflow B: judge C1 | With a link, or on the opening problem: 1 tap (2 on a phone), about 20-30 s; line 1, Check and the help button in the first window at 390 and 1366 px. A topic named with no link: 4 taps, about 40-60 s. "Can say what it is for" is not measured until a real class (measure 5) | Met with a link on a laptop (inferred); 2 taps on a phone; partly without a link | Visit 1: 5 of 25 first Checks within 30 s (today 0 and 0 in two runs), 15 within 60 s (7 and 8), median 52 s (82 and 109 s); the 4 students with no link were faster too. Line 1, Check and the help button in the first window at 390 x 844 and 1366 x 768. 1 tap at 1366 and 2 at 390; inside a frame line 1 gets no focus, so 2 taps at 1366 too. In a 390 x 664 window the help button falls below on Spanish links and story sets. "Can say what it is for": not measured on real students (the 12 reviewers said yes or partly). Disagrees: the predicted 20-30 s held for 5 of 25. Panel comparison §2; M1, verified |
| 2 | **It helps them learn.** 80% or more of typed mistakes named right; 80% or more fixed after 2 hints or fewer, answer not shown | 103 of 150 named (69%); 120 of 150 fixed (80%). On the sheet only: 103 of 143 named (72%), 120 of 143 fixed (84%) | Workflow A: panel report §2 | Named about 85% (inferred, judge C2's estimate once dividing in the other order, exponent shapes and unreadable-line reasons are named, and the check-ups, which never name a slip, are off). Fixed about 85% (inferred). "Fixed" is still not "learned": the card names repeats for the teacher | Likely met; not yet checked on real work (measure 6) | 85.0% named (74.7% by the slip's own name; today 50%) and 88.4% fixed, as counted. On today's slip mix, paired by student: 78.3% named and 79.0% fixed, within noise of today; only "named by its own name" (67.1% against 49.7%) is beyond noise. Engine: judge C2's slip families 63.7% → 82.1%. Real work: not measured (measure 6). Agrees as counted; most of the gain is the slip mix the links chose. Panel comparison §0.2 and §2; M3, verified |
| 3 | **Few ideas.** 3 or fewer new ideas on the first visit | 43 ideas in the first 3 minutes, 36 not needed for the core loop; 11 on the first screen; 25 before any tap on a phone | Workflow A: ideas census | 3 taught ideas (one step per line; Check with its marks and slip name; the hint), plus "Show your teacher", which the teacher introduces. About 22 app words (labels and names a student reads) on the first-visit walk, kept as a watch number | Met if the owner counts taught ideas (O3); not met if every app word counts | Ideas met in 3 minutes: 24-27 (today 41-44 with the same coder); 8 on the first screen (11); 11 before any tap on a phone (25). Taught ideas: 3 on the spec's reading, 4-5 on judge C3's, which also counts the "Earlier help (n)" fold and the Move / Why tags. App words 25. Disagrees: about 22 app words were predicted, and "3" holds only if the fold counts as part of the hint (O3). M2, verified |
| 4 | **Calm screens.** First screen 5 or fewer controls in view; 60 or fewer words above the work lines, at 390 and 1366 px | First screen 8 controls at both widths, 141 words above line 1. 8 of 21 work screens at 60 words or fewer, all inside Today's session. After a solve: 128 words and 7 to 14 controls under the verdict | Workflow A: screen census. Workflow B: judge C4 | 5 controls with or without a link. The page's own words above line 1 as a sighted student sees them, measured on the proof-track prototype (a branch built from this plan, not main): 43 (no link) and 44 (set link) in English, 48 and 53 in Spanish (47, 48, 52 and 57 with the 4 words of the skip link, the census rule). Problem 1 of a story set before its first Check: at most 54 in English, at most 63 in Spanish (2 data-plot skills over until fixed). After a solve: 2 controls and about 31-43 words. The story's own words are printed apart and never capped | Met for the page's own words in English; Spanish once 2 screens are fixed; not met if the story counts (O3) | First screen 5 controls (today 8), every way in, English and Spanish, both widths. The page's own words above line 1: 43 English / 48 Spanish with no link, 40-41 / 47-48 with a link (44-47 / 51-52 with the 4-word skip link; today 141 / 152). Problem 1 of a story set: 44 / 53 own words; with the story 68-78, over 60 on 12 of 12 stories sampled. After a solve: 2 controls and 26-52 words (today 8-13 controls, 113-155 words). Agrees, Spanish included; the after-solve words run past the predicted 31-43 on 3 of 8 problems (51, 52 and 44 words). M1, verified |
| 5 | **One way to get unstuck.** One help entry point; 2 or fewer kinds of help on screen | 3 help buttons after every slip; up to 3 kinds at once; 12 pieces of help on one flagged line (16 by judge C5's count); 17 help-button labels in the code | Workflow A: inventory (practice), screen census. Workflow B: judge C5 | 1 help button in every state; at most 1 piece that shows by itself (a picture of the student's own numbers; the balance only when nothing else draws); at most 2 kinds at once; 3 labels | Met (inferred) | 1 help button on the page in each of 308 states (26 problems, 2 widths); at most 2 kinds of help at once; 1 counter; nothing starts by itself but the picture; 5 help labels reachable (18 in the code: today's published 17 was a miscount). In the window it is less: after a flagged Check on a phone, no help button in view on 8 of 26 problems (today 26 of 26 show one), and after hints 1 and 2 on a slip with a picture the button is above the window on 15 of 15. Disagrees: one button, but not always in view. M1, verified |
| 6 | **It keeps them going.** 80% reach a Check, 60% solve one, no quit from confusion alone, they would come back | 25 of 25 reached a Check and solved one. 7 quits from confusion by 6 students. Would come back: 15 yes (if assigned), 4 maybe, 6 only if made to | Workflow A: panel report §1, §3 | Each of the 12 quit-type endings (the 7 from confusion, 4 from patience, 1 from boredom) has a direct fix. Confusion quits 0-1; about 21 of 25 "yes" (inferred, not re-run). S09 still "only if made to"; S20 (points) loses XP on the student link | Likely met (inferred) | 25 of 25 reached a Check; 24 of 25 solved one on each visit (S05 solved none). Solve rate 94.3% (today 95.3% and 93.5%). Quits from confusion: 8 visits by 6 students (today 7 and 12: within noise). Patience quits 9 (6 and 7: worse). Would come back: 19 of 25 (14 and 13: better). S20 would come back only if made to. Disagrees: 0-1 confusion quits and about 21 "yes" were predicted. Panel comparison §2 and §3.4; funnel.md |
| 7 | **Everyone can use it.** No student blocked | 3 blocked (S06 reading level, S18 words in lines, S19 messy notation), 2 nearly or partly (S24 slow Chromebook, S08 Haitian Creole), 4 slowed. Plus R04's decimal comma flagged, RP10's slow first load (a 16 s blank screen in the helper, which hands over the file at once; on a host that streams the page, the frame shows at 1.0-2.1 s, K11), R10's IEP plans unmet | Workflow A: panel report §4. Workflow B: judge C7 | S18 unblocked and S19's day-1 block gone (real reasons for unreadable lines, K04); S19's day-2 quit is fixed by K03, K05 and K07. S06 unblocked (12-word hints, story fixes). R04 unblocked once the decimal comma is decided (O11). S24 and RP10 see "Loading…" while the page loads; on a host that does not compress, the first load still takes about 17 s on a slow phone profile before Check works (about 6-8 s where it compresses). S08 partly (no Creole; the student's own text is marked so a browser translator leaves it alone). The rewritten Spanish waits for a Spanish-speaking teacher's read | 0-1 blocked, 1 partly; met only if the host compresses the page | Blocked 3 → 1: S06 still quit on a story sentence over 12 words (237 of 542 stories have one, on both apps). S18 and S19 unblocked (10 of 10 of S19's notation lines get a message that names the issue). S24 still nearly (22.5-23.3 s on the helper's slow profile); S08 still partly; R04's decimal comma unchanged (O11 not built). A slow phone profile: Check works after 7.3 s compressed and 18.4 s plain (today 7.2 and 17.6). Inside the predicted 0-1, but the one left is S06, whom the plan expected to unblock. M6, verified; load-time.md |
| 8 | **Ready for a teacher.** Set up in 10 minutes or less from one page; no teacher clicks in class; one result view | On the artifact no class setup is possible. On the server: 2,527 words of guides (about 12.6 min) plus a terminal; the link it shows opens only on the teacher's own computer. 6 board instructions, 10 clicks during class, 4 result views | Workflow B: judge C8 (R06, R07 walkthroughs) | "Make a link for my class" in about 1-2 min once hosted (inferred); 1 board line; 0 clicks in class. End: 1 view on the server ("Today"); elsewhere the teacher looks at each student's card on that student's device. Whether claude.ai passes a link into the app is unknown (measure 1) | Met on the server once hosted (inferred); partly elsewhere | On version 1's own class server (a test host): 0 teacher clicks in class; the dashboard refreshed itself every 45 s and showed the stuck student from the first Check (today's showed nothing for 165 s). Setup about 4.5 min for a skill link and about 5 for a set (modeled from 737 instruction words and 6 to 12 clicks plus a paste; inferred); the reviewer walkthroughs took 0.3 to 6 min. Result views 2, counting the cards (today 4). The guides grew from 2,527 to 2,731 words. Inside a frame, "Make a link for my class" makes no link. Hosting and claude.ai: not measured. Disagrees: 1-2 min was predicted. M4, verified; R04-R11 |
| 9 | **Teacher and student together.** One clear hand-off each way, and a next-day follow-up | No teacher-to-student hand-off. 13 of 23 "Needs you most" readings were misleading and 2 more used a shaming word. Next day: 7 of 8 returning save codes showed "0 done skills" | Workflow B: judge C9. Workflow A: panel report §1 | In: the link or the pick path in words. Out: the card open on the end screen, with Print, Copy and a top line in the student's language; live counts on the server. Next day: "Redo next time", "Next time: start at problem n", "Last practice day" and a warm-up link. Misleading readings about 0-1 of 23 (inferred) | Met on the server (inferred); mostly elsewhere | The page reads its link in 10 of 11 address cases, a frame included (today 0 of 11; only a key on the outer page is not read). "Show your teacher" is the 2nd control after a solve (today 8th). Judge C9's 23 readings: 0 misleading or shaming (today 14). Next day: "Next time, start at problem n" with its `&from=n` link, and a warm-up link in 2 clicks. Open: from home the card cannot reach the teacher (15 students, V1-13); Print and Copy depend on the frame. claude.ai passing a link: not measured. Agrees on the server. M4, verified; panel comparison §4.4 |
| 10 | **Trust.** Zero wrong verdicts; nothing confusing or embarrassing | 10 families of wrong verdicts in the bank. 10 of 25 students saw a correct line called a slip. Rule 2 (hints never give the answer) broken on 4 problems. 9 of 25 embarrassed, 7 of them by the card | Workflow B: judge C10, trust census | No known wrong-verdict family on the student page once the decimal comma (O11) is built; until then a comma decimal stays flagged on one problem and unreadable on 26. Rule 2 holds on all 1,351 problems. The card's over-claims, "Locked" and "0 done skills" are off the student page. A trust test guards it on every commit. Unknown families from real students remain | Met for the known issues once O11 is built; not yet checked on real work | Hint words that state the answer: 0 problems (today 13). Shown statuses equal the engine's on 2,353 sheet checks. Enter glues lines on 0 of 101 (today 101 of 101). The trust test keeps 1 known row (the comma). But algebra tiles at a hint rung show the answer on 44 problems, the same on today's app and both version 1 pages. Panel: 3 correct lines flagged (S25, a quadratic story, V1-07; all 19 such stories) and 1 wrong method accepted (S15, V1-53). The comma: 4 flagged and 28 unreadable of 60 answers, unchanged. Disagrees: rule 2 was predicted to hold on all 1,351 problems. M3, verified; panel comparison §4.2-4.3 |
| 11 | **Simple in the code.** Every extra behind one switch; a core mode without deleting code | 14 of 571 config keys take a feature off the screen; 2 of 24 extras can be switched off (1 more in part); no master switch; 7 of 14 off states untested | Workflow A: code audit. Workflow B: judge C11 | One `core` switch; 33 feature ids; every feature reads one helper; two pages built from one commit; a switch matrix test; a project rule (O18). 0 code deleted to get core; cuts come last and depend on O10a and O10b | Met | One `core` switch with 32 feature ids (predicted 33: the link maker got none); 23 of 24 extras behind an id; with core on, 16 of the 17 extras a short flow reaches are gone ("See what you found" kept on purpose); every id read through one helper; two pages from one commit, one line apart; 0 lines of feature code deleted. Gaps: the switch-matrix test turns nothing on in 15 of its 30 keep-one rows; one dependency between ids is not declared; the O18 rule is not written. Disagrees in part: met in its main parts, with those gaps. M5, verified |

Sources for the predicted column: the merged spec §9, corrected by the critic rounds (G1-2 for row 10, G2-3 for row 4,
K11 for row 7, G3-2 and F3-2 for rows 1, 2 and 10). The proof-track numbers in row 4 come from critic G2-3, which
measured them on a prototype branch, not on main.

Sources for the measured column: the files part 10 names, all in `.simplify-work/raw/c/` (the panel comparison, the
measures M1 to M6 with their verifiers, and the load-time run). A verifier's correction always wins, and so do the
panel comparison's skeptic corrections. "Within noise" and "beyond noise" are defined in 10.2. Today's numbers in that
column come from a recount of today's runs from the raw logs, so a few differ from the published "Now" column: the
visit-1 median first Check is 82 s, not 77 s (the recount adds the opening read); no first Check within 30 s on either
visit (published 1 of 50); 14 would come back, not 15 (S10's "maybe"); 6 patience quits, not 4; 10 embarrassed, not
9; 9 students saw a correct line called a slip, not 10; and hint words state the answer on 13 problems, not 4 (M3's
sweep adds 9 quadratics whose hint 2 names x = 0).

---

## 3. Classroom-ready version 1

This is the merged spec of Workflow B, with every correction from the resolved changes and the three critic rounds.
Where a part waits on the owner, the recommended answer is shown and the question id is given (part 6).

### 3.1 One sentence

> "It checks my algebra one line at a time, shows me where I slipped, and gives me a hint, not the answer."

### 3.2 Two ways in

- **With the teacher's link**, the page opens on problem 1 of the teacher's set, on an empty sheet.
- **With no link** (a student alone, or a host that drops the link), it opens on `Solve 9x + 7 = 25`, problem 1 of
  "Solve a two-step linear equation" (O20, recommended A). Equations were the most common teacher topic in the panel
  (7 students; 2 of them named two-step equations).

Nothing is checked on load. Nothing opens by itself.

### 3.3 The first visit, screen by screen

**Screen A: the first screen** (K19, K21, K22, K23)

| Piece, top to bottom | No link | With a link |
|---|---|---|
| "Español" | yes | yes |
| Title "Algebra Step Checker" | yes | yes |
| Lede: "Write one step per line, then press Check. If a step slips, you get a question, not the answer." (19 words) | yes | yes (the lede stays until the first Check) |
| "Pick what to practice" | yes | no: "All problems" in its place |
| Line over the problem: "Solve a two-step linear equation · Problem 1 of 10" | yes | "Problem 1 of 5 from your teacher · Solve a two-step linear equation" |
| The problem (its verb, "Solve", is not a dotted word here) | yes | yes |
| Line 1, empty, with grey text in the problem's own shape (a story's text is one the checker accepts; a Simplify problem's is "Your first step") | yes | yes |
| The check row: "Check my work" (filled), "I'd like a hint" (outlined), "Press Enter for a new line." | yes | yes |
| "+ Add a line", "Math keys", "More": appear once line 1 has text | later | later |
| The coach box at rest: "Ready when you are", with two sentences that say the job | under the sheet | under the sheet |
| Footer: How it works (with "See how the checker works"), Display (text size first, then light or dark), For teachers, Join a class (server only) | below | below |

**Gone from the first screen:** the "Prototype" eyebrow, the long lede, Today's session and "Not today", the optional
check-up, the Skill tree tab, the numbered panels, the planted sample that is checked on load, the no-voice line (moves
into How it works), the AI pill while the coach is off, Display in the header, sound and the accent colors.

**Numbers.** 5 controls in the first window: Español, Pick what to practice (or All problems), line 1, Check, I'd like
a hint. The page's own words above line 1, as a sighted student sees them: 43 with no link and 44 with a set link in
English, 48 and 53 in Spanish (47, 48, 52 and 57 with the 4 words of the skip link; measured on the proof-track
prototype, Workflow B evidence: critic G2-3). A test (`E2E_ONLY=calm`, K19) fails above 5 controls or 60 of the
page's own words, and prints the problem's and the story's words apart. See
[shot 29](review-2026-12-simplify/29-probe-calm-first-screen-390.png) for an earlier probe of this layout.

**Update, December 17, 2026 (the owner's choice).** The Skill tree is back on the core page, with the game layer (XP,
streak, rocket, quests, the Regents-ready bar) and "Explain one step", which the tree's done rule needs: `core.keep`
lists `tree`, `explain` and `game`. Its two tabs, Practice and Skill tree, sit at the top, so the first window has 7
controls; the test now allows 7 (`test/calm-budget.json`). The page's own words above line 1 are still at most 58, under
60. The check-up, Today's session, the save code and the rest that hangs off the tree stay off.

**Update, December 18, 2026 (the owner's choice).** The check-up, the save code, the unlock check, Today's session and
"You finished …!" are back too (`checkup`, `savecode`, `unlock`, `session`, `skill-moment` in `core.keep`), laid out
as in the full app: Practice opens on Today's session and the check-up's button, above the problem. The first window
now has 8 controls and up to 103 words above line 1 (Spanish with a device voice), and Check is below it on a phone;
`test/calm-budget.json` allows 8 controls and 110 words and no longer needs Check in view.

**Keyboard and screen reader** (K22). The first Tab stop is "Skip to my work". The page has one main landmark. Line 1
gets the focus on load only on a wide screen with a fine pointer and an empty sheet, never on the class page.

**"See how the checker works"** (K19) shows one fixed demo, a slip on line 1 of a fixed problem, on a read-only card. It
is never the student's own problem, it changes nothing on the sheet, and it is not counted as help. The full link keeps
today's planted sample on load (O1b).

**The picker, "Pick what to practice"** (K21). One native fold, one level at a time, no tabs:
1. "Type a problem from your worksheet" first (today's "My own problem" box and its "Is this your problem?" read-back;
   no photo reader).
2. The 11 regions in the skill map's order: Ground work, Numbers and roots, Expressions and polynomials, Equations and
   inequalities, Systems, Functions, Lines and graphs, Growth and decay, Patterns and sequences, Quadratics, Data and
   statistics. Each carries a short line of 3 or 4 skills in plain words. Then "Word problems" (230 problems from the
   26 skills that are mostly stories, 10 at a time).
3. A region's skills by name, in map order. No lock, status or count.
4. A skill opens its first problem not finished this visit, easiest first, plain before story (K08's order).

While a problem is open, the fold reads "Pick another problem" and opens that list, numbered, with "open now" on the
current one. That is how a student finds "problem 4" on another day. There is no search box. Pressing the problem that
is already open keeps the student's lines (today it wipes them).

**Screen B: after a slip** (K04, K14, K18, K22)

- **The verdict:** the "Look again" mark with its icon and words, a wavy line under the one part that slipped (K14
  moves it off correct parts), and one sentence: "Let's look at line 2 together. This looks like a slip with the
  distributive property." The words "line 2" are a button that puts the focus in line 2.
- **At most one picture, with the verdict, no tap:** a picture of the student's own numbers (number line, tiles, term
  groups, area boxes, times chain, the flip). The balance draws only when no other picture fits. This is rung 0, not a
  help button.
- **One help button**, "I'd like a hint", beside Check. No warm-up, no idle offer, no "What's next?", no separate
  example button.
- **"Try a different problem"** after the second flagged Check on the same spot, and on every ladder's last line.
- **"…so it's a good time to ask"** after the same named slip 3 times (today's nudge), and after 3 slips the checker
  could not name ("This step has been hard {n} times now. Your teacher can help, so it's a good time to ask.", K09).
- **One "Show your teacher" button** under the feedback. There is no footer copy.

**Screen C: after a solve** (K04, K20)

- "Every step checks out" with its icon, and the kind sentence ("x is by itself, so you solved it."). A special case
  gets its own heading: "12 = 3 is never true, so there is no solution." (K04), never "checks out" over 12 = 3.
- At most one competence line, only when true: "You did every step on your own." (no slip, no help), "You fixed the
  slip in line 2." (a slip fixed with no help asked), or, for a right answer with no steps on a longer problem, "You got
  the right answer on your own. Next time, show your steps." After help: nothing about help.
- The move sentence ("Line 1 put the like terms together.").
- "Next problem" (filled, takes the focus; in a set "Next problem (2 of 5)"), then "Show your teacher".
- "See what you found" (one picture of the answer) when it fits. It adds no control.

Under the verdict: 2 controls and about 31-43 words, against 7 to 14 controls and 128 words today. No XP, streak,
quest, naming, "Explain one step", why question, skill-done moment, skill strip, tree link or sound. See
[shot 30](review-2026-12-simplify/30-probe-calm-after-solve-1366.png) for an earlier probe of this screen.

**When the student is stuck.** "Try a different problem" opens the next set problem, or with no link the next
unfinished problem of the same skill. The card marks the problem "not yet". On the class server the problem is counted
"working on it" at its first Check (K25).

**How the visit ends.** At the end of a set or a skill's list, or with "Finish for today" (in "All problems" and in
"Pick another problem"), the end screen shows the student's card, open and in view, with its heading focused: a top
line ("You finished all 5." / "You finished 4 of 5." / "You made a start."), Print, Copy and, when the set is finished,
"Keep practicing". Its last line: "Show this to your teacher now, or print or copy it. The app does not keep it or send
it." Nothing is kept: a reload starts over.

**Visit 2.** The same as visit 1. No code to type and no "0 done skills". The card said "Next time: start at problem
4", so the teacher's next link can carry `&from=4`; with no link, "Pick another problem" opens the numbered list.

### 3.4 The work loop and the one help ladder

**The loop.** Read the problem → write one step per line (Enter gives an empty new line, K01) → Check → each line gets a
mark with an icon and words → a slip is named in one sentence with the part underlined → fix it in place, or press the
help button → Check → "Every step checks out" → Next problem.

**The help button** (K18). One button beside Check, in every state. Its hints come one at a time, like the rungs of a
ladder; rung 0 is what shows with the verdict. Its labels stay today's three: "I'd like a hint", "I'm
still stuck", "Show me a similar example". The counter reads "Hint n of {max}", and its dots are drawn from the same
max, so the words and the dots agree (today they say "of 5" while a second "Help k of 4" ladder runs beside them).

**Ladder A: a line slipped and the engine named it.**

| Rung | What shows | Source |
|---|---|---|
| 0 (with the verdict) | The mark, the slip name, and one picture of the student's own numbers when one fits | today's verdict and picture cards; the balance last |
| 1 | The slip's question, at most 2 sentences of at most 12 words each | the mistake catalog (K12 shortens 66 of 81) |
| 2 | The slip's action ("Multiply every term inside, not only the first one.") | the catalog's nudge; never a number that is the answer (K03) |
| 3 | A worked example of the same move and the same shape, with other numbers | one shared choice (K07): the examples file first, preferring the problem's shape; then the move's template when it fits; else the rung is skipped ("Hint n of 2") |
| End | "Still stuck? Show your teacher line 2, or try a different problem." | new (K18) |

**Ladder A′: a line slipped and the engine could not name it** (the slip id is "other"; sign and arithmetic slips are
named, so they stay on ladder A). Rung 0: "In line {n}, look at {part}." (checked by the leak guard, not counted as
help). Rung 1: the move's name. Rung 2: K07's shared example choice (a classify problem gets a balanced set chosen
without the answer). The generic "Compare line 2 with line 1… was that change allowed?" goes: S05 met it six times and
it helped almost no one (Workflow A: panel report §7).

**Ladder B: no slip yet** (an empty sheet, or every line so far checks out).
- It never judges unchecked lines. If any line was typed or changed since the last Check, the help button says
  "Press Check my work first. Then a hint can help with the next step."
- Rung 1: where to look and the move's name, in one sentence, with the part marked on the problem line.
- Rung 2: the move's picture on the student's last correct line, with "?" where a value would be worked out; skipped
  when there is none.
- Rung 3: K07's shared example choice. A special line (the same letter terms on both sides, or no letter left) gets
  no "x = number" example.
- "What's next?" level 2's quiz goes: it helped 1 time in 9 uses (K18; levels 1 and 2 together helped 1 time in 18,
  judge C5).

**Special cases** (`0x = −9`, `12 = 3`). Rung 1 never says "undo multiplying or dividing" when x has 0 in front. It
says "Zero times any x is 0, so ask: can this line ever be true?" (K03). A system line with no letter left says "No
letter is left, so ask: can this line ever be true?" (critic G3-1). No worked example shows on these problems until the
owner decides (O13): rung 3 says "There is no example for this one yet. Show your teacher line n, or try a different
problem."

**Rules of the ladder.**
- **It keeps its place** on the same problem, the same line and the same slip (K05). A kept Check rebuilds the hints
  from the new line and says "Line {n} still needs a look. Your next hint is ready." It restarts, with "The hints
  start again for line {n}.", only when the flagged line moves or the slip becomes a different named slip. Today's
  restart line ("This is a new slip…") was on screen in 3 of the 7 confusion quits.
- **At most 2 kinds of help on screen:** the rung-0 picture and the newest rung. Earlier rungs fold into "Earlier help
  (n)".
- **It ends at rung 3 on the student page.** The guided step (rung 4) led S19 to divide by 0; the full solution (rung
  5) is what S09 copied. Both stay on the full link.
- **The help record is unchanged.** `hint-1` to `hint-3` and `next-4` count as help; `next-1`, `next-3`,
  `hint-3-none` and `next-4-none` do not. A worked example still counts as help (owner decision 3).
- **The AI coach** is off on the student link unless the owner keeps it (O1d). A real coach quality run is still owed
  (`scripts/coach-eval.js`; `docs/coach-eval.md` does not exist yet). Rule 3 is unchanged.
- **Nothing opens by itself** except the rung-0 picture.

### 3.5 The teacher flow

**Where it runs.**

| | The artifact (claude.ai) | Static host (`dist/standalone.html` on any web host) | Class server (`server/index.js`) |
|---|---|---|---|
| Who runs it | the owner publishes it on claude.ai | whoever runs the web host (for example GitHub Pages, `README.md`) | a named person the district agrees on, who also handles deletion requests (`docs/privacy/privacy-review.md`, "Before any real student uses it") |
| Who can open it | viewers with a Claude account (`README.md` calls it "not for real students") | anyone with the link | anyone with the link |
| The teacher's link reaches the page | unknown (measure 1) | yes (inferred) | yes |
| Class totals and a live view | no | no | yes |
| Answers for the teacher | `?teacher=1` or the teacher word (owner decision 1) | `?teacher=1` | the teacher page, behind "Show answers" on the private dashboard link |
| Fit | demos and the owner's presentation | a class with no paperwork: nothing leaves the device | a class with totals: needs HTTPS, a data agreement and a named person (`docs/privacy/privacy-review.md`) |

O2 picks the class host. The design works on all three, with less on the first two. This review did not price any
host.

**Set up** (K24, criterion 8).
- **"Make a link for my class"** sits under For teachers on the student page, and shows only after the teacher's link
  or word (decision 1's gate), never on a set link. The teacher picks a region and a skill, ticks up to 8 problems or
  types worksheet problems, and picks options (Spanish, large text, worked example first). It gives two things to copy:
  the link, and the pick path in words, in English and Spanish ("Pick what to practice → Equations and inequalities →
  Solve a two-step linear equation"), for a host that drops the link. It shows no answers.
- **On the server, `/teacher`** is the one teacher page: the same picker, the class code built into the link,
  "Open it as a student", the private dashboard link, a printable answer list behind "Show answers" (only on the private
  link), a warning when the page's own address is `127.0.0.1` or `localhost`, and one screen of setup words (about 250,
  against 2,527 today).
- **A stopgap** ships with K24's first PR: "Copy a link to this skill" in the tree explorer's audit drawer.
- Time once hosted: about 1-2 minutes (inferred; the prototype's model gives about 4.5 to 5, part 2 row 8).
  Hosting is the owner's work.

**Assign** (K23). The teacher says one thing: "Open this link." (or writes the pick path on the board). The link's keys
are read once at load, never written back, and (all but `class=`) also read after `#` for a host that passes only the
hash:

| Key | Meaning |
|---|---|
| `skill=<id>` | that skill's problems, easiest first, plain before story |
| `set=<id,id,…>` | these bank problems in this order (up to 10, each id checked against the 1,351 known ids) |
| `p=<problem>` | the teacher's own problem, read by the engine (up to 8; one it cannot read keeps its number as "do this one on paper") |
| `from=<n>` | start at problem n |
| `example=1` | a worked example of the set's skill before problem 1 (PR 3) |
| `lang=es`, `text=large` | Spanish; large text for this visit, nothing stored |
| `class=<code>` | server only, and only after `?`: counted in the class totals, as today |

A link with a set, a skill or a problem turns core on for that visit (O21, recommended A). The address holds problem
ids or the teacher's own problem text, never anything about a student. `teacher=1` is ignored on a set link.

**During class** (K25, K26; criterion 8: no teacher clicks). On the server the dashboard refreshes itself every 45 s
while its tab is visible (with "Pause updates"). A problem counts as "working on it" at its first Check, so a stuck
problem shows at once. Per problem: how many are working on it, how many finished, and (O4) the slip that came up most,
shown only after 3 or more tries. Who is stuck stays a raised hand (rule 4). On the artifact and a static host there is
nothing to click; the page's own nudge tells a student when to raise a hand.

**The result view at the end.** On the server: one view, "Today", every problem named (today 1,287 of 1,351 show as
raw ids). Elsewhere: each student's card on the end screen, with Print and Copy. That is one card per device, not one
class view, an honest limit.

**The next day.** On the server: "Last practice day" (the most recent school day with counts, by its date) and "Make a
warm-up link" (3 easy problems of the home skill of that day's top slip, not seen in the last 7 days). On every host:
the card's next-day line (O19) and "Next time: start at problem n"; the teacher's next link can carry `&from=n`. No save
code in the class flow (O7).

### 3.6 The hand-off each way

| Direction | When | What carries it | Where it works |
|---|---|---|---|
| Teacher → student | start of class or homework | the link, or the pick path in words | the link: static host and server (artifact unknown); the words: everywhere |
| Student → teacher | during class | the "good time to ask" nudge and a raised hand; live counts per problem | everywhere; counts on the server only |
| Student → teacher | end of the set or visit | the card, open on the end screen, with Print and Copy | everywhere (one card per device) |
| Teacher → class | after class | "Today": the slip that came up most on each problem | server |
| Teacher → student | next day | "Make a warm-up link", or the same link with `&from=` | server; `&from=` wherever links work |
| Student → self | next day | "Next time: start at problem 4" on the card (students already keep paper notes) | everywhere |
| Home → class | homework | the homework link with `&class=`, and the card the student brings | server; the card everywhere |

**The card** (K09, K17). English for the teacher, as today, with a top line in the page's language. It holds problem
numbers, problem words from the bank or the teacher's link, fixed status words and catalog slip names. Never the
student's lines. An illustrative closed card for a set of 5 (layout inferred from K17's rules, recommended answer A of
O19):

```
For your teacher
You finished 3 of 5. Next time, start at problem 5.            <- in the page's language
Problem 3 (2x − 6 = 6): not yet. Lost or changed a negative sign on 2 lines.
Problem 4 (13 = 2x − 1): right answer in one line, no steps shown.
Done with no help asked: problems 1 and 2.
Came up 3 times on 2 problems: Lost or changed a negative sign (fixed 2 with no help asked).
Redo next time: problems 3 and 4. Recheck on paper another day: one like problem 2.
Details ▸   (help used per problem, by kind; skills finished today)
Show this to your teacher now, or print or copy it. The app does not keep it or send it.
[Print the card]  [Copy the card]  [Close]
```

"Needs you most / Why / Try" stays when one of K09's flags holds (the same named slip 3 times, 3 unnamed slips, a
stuck skill, a real prerequisite gap). The card never says "prerequisite gap" after one slip, "rapid hint clicks"
(moved to Teacher notes in neutral words), "Needs you most" for a check-up start once practice began, or "watch one
problem start to finish" after a clean solve. A flag cleared by later work reads "Cleared by the end: {skill}. Why: the
same mistake 3 times, then a problem solved with no help asked." The "This visit" chips go: the card is the one count.

### 3.7 The five lists

Every one of the 353 rows of the four feature inventories lands in exactly one list and one change (Workflow B: the
spec's `lists.js` check, 0 missing, 0 twice). The counts below follow the critic's recount (G1-2, with "See what you
found" moved to CORE and the recommended answers to O10a and O10b) and F1-3 piece B (Teacher notes and Map review move
from MOVED TO THE TEACHER to BEHIND ONE SWITCH; the writer's sum, inferred, not re-run).

| CORE | FIX FIRST | BEHIND ONE SWITCH | MOVED TO THE TEACHER | CUT | Rows |
|---:|---:|---:|---:|---:|---:|
| 92 | 14 | 220 | 10 | 17 | 353 |

**CORE (on by default).**
- Page frame: title, the 19-word lede, Español, the top that shrinks while working; Display in the footer, text size
  first, with a sentence on the browser's own zoom (K19).
- Languages: English and Spanish, from `&lang=es`, the browser or the button (K30).
- Footer: How it works (with the no-voice line and "See how the checker works"); For teachers (the teacher word box,
  decision 1; "Make a link for my class" behind it) (K19, K24).
- Choosing the work: "Pick what to practice", with the worksheet box first (K21).
- The sheet: "Line n"; the check row right under the lines; "+ Add a line", Math keys and More once line 1 has text; no
  Delete for a lone line; More holds "Copy line n" first and Clear last (K01, K19).
- Verdict, mark and rung-0 picture (K18).
- The one help ladder (K18).
- Quiet supports: dotted math words (not "Solve" on the problem line), Read aloud with a device voice only (K19, K30).
- After a solve: the verdict, the kind sentence, one true competence line, the move sentence, Next, Show your teacher,
  and "See what you found" (K20).
- Problem-kind tools: grid, number line, data plots that wait (decisions 9 and 10), classify "Why?", meaning
  questions (K30).
- Silent records: the help and progress records run without the tree and feed only the card and the class totals (K16).
- The hand-off: one "Show your teacher" button, the per-problem card with Print and Copy, the nudge (K17).
- Class code and server: the same five fields; "working on it" at the first Check (K25).
- Teacher page and dashboard on the server: self-refresh, "Today", every problem named (K25, K26).
- Docs: `docs/for-teachers.md` as one screen; the tryout guide rewritten as one page; one privacy paragraph per change
  (K24).

**FIX FIRST (core, after its fix): 14 rows.** The Enter copy (K01); the story grey text (K02); the words around a
verdict (K04); slips not named (K06); the mark on a correct part (K14); hint 1 for an unnamed slip (K18); hint 2
stating the answer (K03); hint 3, "Look in your notes" (K07); the hint restart (K05); "Next problem" wandering (K08);
the card's over-claims (K09); the teacher word printed on the teacher page (K10); the first load with no words in view
and the header that jumps (K11, two rows).

**BEHIND ONE SWITCH (in the code, off on the student page, on in `dist/full.html`).**
- Skill tree tab, statuses, locks, the done rule, the practiced strip; Teacher notes and Map review (F1-3 B).
- Game layer: XP, streak, rocket, quests, missions, "Regents ready" (cut or keep after one term: O8).
- Save code (O7).
- Today's session.
- Quick check-up, region check, unlock check (K15 fixes their verdicts first).
- Naming the skills and the used-skill marks.
- Regents practice (K15 fixes its credit first).
- Find the mistake.
- Other help: "What's next?", "See an example", rungs 4-5, the warm-up, idle offers.
- AI coach (off until a real quality run passes).
- Sound and the accent colors.
- Per-feature teacher rows.
- The planted sample checked on load.
- The "Other ways to practice" fold.
- Until the owner decides (O10a, O10b): Explore with pictures, Like terms practice with "did it click", the Quick
  review, the photo readers.

**MOVED TO THE TEACHER: 10 rows.** The teacher view (answers) and the teacher word, which turn off when the problem
changes (K10); making a class code and a link (K24); the link from the map review to the audit page.

**CUT: 17 rows** (with the recommended answers). "Which move comes first?" (K28); the full check-up, the 8 toolbox
"tools", skill nicknames, the student "Show coming soon" bar and freeze days (K29); the eyebrow and step numbers (K19);
the "This visit" chips (K17); the separate log blocks of Teacher notes (their rows move into one closed fold, K10).

### 3.8 How core mode works in code

- **One key** in `src/look-config.js` (K16, K27): `core: { on: true, keep: ['copy-line', 'found', 'link-maker'], needs:
  { … } }`, plus whatever the owner's answers add (for example `'ai'`). `dist/full.html` is built from the same commit
  with `on: false`. Only a teacher's link may turn core on for a visit. No address, hash or storage key turns it off.
- **One helper**, `featureOn(id)`, in `src/app.js`. It is true when core is off, or the id is in `keep`, and every id
  in `needs[id]` is on, and the older key (`visuals.found.on`, `celebrate.on`, `sound.on`, `sheet.copyLine`) does not
  say off. It reads only the config, never storage or the address. An unknown id is true; a static test stops unknown
  ids from shipping.
- **33 feature ids** at K27: `tree`, `game`, `session`, `checkup`, `unlock`, `savecode`, `regents`, `find`, `naming`,
  `explain`, `whats-next`, `see-example`, `sample-on-load`, `warmup`, `rungs-4-5`, `found`, `skill-moment`,
  `balance-auto`, `idle-offers`, `sound`, `accents`, `ai`, `other-ways`, `topic-pills`, `explore`, `path`, `which`,
  `review`, `full-checkup`, `photo`, plus `copy-line` (K01), `solve-kind` (K20) and `link-maker` (K24). `which` and
  `full-checkup` leave with their cuts. Each id gets one comment line: what it hides, what it needs, its older key and
  the owner decision it touches.
- **17 more ids, added after the proof** (the step after version 1 was merged with main: main's features built since
  version 1, 49 ids in all). Each follows this part's rule: core is one sheet, one help button, the teacher link and the
  short card; the teacher's things stay on the teacher's side (the teacher view, behind the teacher link or word);
  everything else is off. The full page shows every one as main does.
  - `cardcode` (added after the proof): **off**. The core card (K17) makes no code; the teacher page keeps its own "Read
    a card code".
  - `save-line` (added after the proof): **off**, needs `savecode` and `skill-moment`. The save code leaves the student
    page (O7).
  - `learn` (added after the proof): **off**, needs `session`. The Learn lines live in "Today's session", which is off.
  - `pacing` (added after the proof): **off**, needs `tree`. `?unit=` steers the tree's path, the session's target and
    "You are here"; core shows none of them, and a teacher's set or skill link picks the problems.
  - `print-recheck` (added after the proof): **off**, needs `tree`. Its skills are the done rule's, and it sits under the
    full card's Details; the core card prints itself.
  - `print-skill` (added after the proof): **kept**. The teacher view's "Print" row: the teacher's side.
  - `print-exit` (added after the proof): **kept**. The exit ticket, from the teacher view's "More to print": the
    teacher's side.
  - `print-find` (added after the proof): **kept**. The "Find the mistake" worksheet on paper, from the same row: the
    teacher's side (the screen round stays off).
  - `link-maker` (added after the proof): **kept**. "Make a link for my class" under "For teachers" (K24, as planned
    above; the built proof had no id for it).
  - `answer-only` (added after the proof): **off**. The "Try writing one step before your answer" line is a second line
    over the verdict; the core card already says "right answer in one line" (K17), and the record still runs.
  - `check-work` (added after the proof): **off**. A second box for lines already done; core has one sheet.
  - `school` (added after the proof): **kept**. A host's switch holds on both pages: under it the coach and the teacher
    switch stay away whatever `keep` says; the id shows only its note.
  - `brief` (added after the proof): **kept**. The adult brief in the teacher view: the teacher's side.
  - `regents-day` (added after the proof): **off**, needs `regents`. Off with Regents practice.
  - `projector` (added after the proof): **off**, needs `find`. Off with Find the mistake.
  - `auto-first` (added after the proof): **off**. Nothing opens by itself but the rung-0 picture; it also needs
    `hints.autoFirst`, false by default on both pages.
  - `note-words` (added after the proof): **kept**. The mark of a line that is a note about the step is a line's status
    in words and an icon (rule 6), as the marks are.
  - `season` (added by step B, id 50): **off**. The winter looks and their group in the Display panel, as with `accents`:
    version 1 has no choice of colors or pictures.
  - `reteach` (added after the proof): **on**, on the teacher page only (`core.teacherPage`). `dist/teacher.html` has no
    core switch; nothing of "What to reteach tomorrow" is on the student page. The teacher page's own link maker and
    "Read a card code" are on there too.
  - One dependency is now declared: `other-ways` needs `topic-pills`, whose picker draws its fold (part 10.5 (h)).
- **What never gets an id:** Check and the marks, the leak guard and `verifyExample`, the help button and rungs 1-3, the
  count pictures, the class bar and its notice, the teacher-link gate, language, Read aloud, the math words, the
  teacher card, and labels.
- **`helpOff(what)`** sits beside the session's `ssHides(what)` (which keeps its name), so the session's hide list and
  the core switch use one guard.
- **The help record and the card run without the tree** (`recReady`), so the card works on the student page.
- **Tests** (K16, K19, K27, F1-4): with the switch off, every existing check and all 22 screen-reader snapshots pass
  unchanged. A `CORE_OFF` init script keeps today's browser checks on the full page, and a core pass runs by default.
  The switch matrix runs each id off alone, each id kept with its needs, and all off. The calm test holds the first
  screen at 5 controls and 60 of the page's own words. `test/trust.js` (K13) and `test/slip-families.js` (K06) run in
  `npm test`. `E2E_PART=full|core` splits the browser run so CI fits its 45-minute limit (F1-4).
- **The project rule** (O18), the same words in `CLAUDE.md` and `.github/copilot-instructions.md`: a new
  student-facing extra gets a feature id, reads `featureOn(id)`, is off on the student page unless the owner adds it to
  `keep`, gets a row in the switch matrix, and names its screen budget and the idea it adds. A change a never-broken
  rule requires (access, a label, status in words, a trust or privacy fix) is not an extra: it ships on both pages
  with no id.
- **Why no run-time toggle** (K27): a button would need a reload that loses the work, and a flag carried across the
  reload would be stored (rule 4). An address key would store nothing, but it would let a student undo what the
  teacher closed, the full solution included.

### 3.9 The six never-broken rules, checked

1. **The engine decides.** Every engine change in K02, K03, K04, K06 and K14 comes with a `test/cases.js` case that
   fails first. The two places a page verdict differs from the engine today, the warm-up and the unlock check, are
   fixed in K15 and are off on the student page.
2. **Hints never give the answer.** K03 stops hint 2 stating constant answers (4 problems today). K12 removes the
   lost-solution hints' "x = 0". No special-case example ships until O13; rule 2's text, `verifyExample` and
   `leakCheck` are unchanged. Rung 5 is off for students. `&example=1` is checked against every problem of the set.
   Measured on the prototype, hint words state the answer on 0 problems, but a picture rung (algebra tiles) still
   draws it on 44, as on today's app; no change in part 4 covers that yet (part 10.5 (a)).
3. **All AI calls go through `AI`.** Core turns the coach off; it does not move it.
4. **No student data stored or sent.** The link is read, never written. Print and Copy stay on the device. The page
   sends the same five fields; "not finished" is sent earlier, not differently. With O4, the server also counts the
   top slip per problem per class and day: still counts, no student data. The teacher view stops being remembered
   in the browser (O14). Text size uses the browser's own zoom.
5. **Short, kind words.** K12 caps hint sentences at 12 words. New labels avoid "wrong": the new slip is "Divided in
   the other order".
6. **Accessible.** Every new control is a labeled button or link. "Problem n of N", the card's statuses and the
   picker's lists are words, not color. K22 adds the skip link and "Go to line n".

### 3.10 What version 1 gives up, and who loses it

- **S20 and other point-chasers** lose XP, streaks and the rocket on the student link. A class that runs on points can
  use the full link. This is the clearest cost to criterion 6.
- **S25** loses Regents practice and Find the mistake on the student link, her reason to come on her own. They stay on
  the full link.
- **Students who used the guided step or the full solution** (rungs 4 and 5).
- **S24** loses the quick check-up that moved him off a repeated skill; with no session there is nothing to move off.
- **Everyone** loses the skill tree, the done rule on screen, progress across visits, the warm-up, the separate example
  button and the balance shown by itself. 12 students wished progress stayed; they get a paper line ("Next time: start
  at problem 4") instead.
- **Teachers** lose Teacher notes and Map review on the student page (the card is the one result view there), and the
  artifact gets no class view.
- **Work already done** that leaves the student link: Today's session, the check-ups, naming the skills, the tree and
  game layer, Regents practice and Find the mistake (behind the switch), and "Which move comes first?" and the full
  check-up (cut).

---

## 4. The change list, in build order

**Totals.** 34 changes: 30 from the synthesis (K01 to K30) and 4 from the completeness rounds (F1-1, F1-3, F1-4,
F3-2). 25 are adopt-amended and 9 need the owner (K17, K18, K19, K20, K21, K23, K27, K28, K29). Effort: 3 S, 21 M, 10 L
(S about a day with tests, M two to five days, L more than a week; inferred scale from the teacher-flow map). About 56
PRs (Workflow B: critic G2-4 counted 54 for the first 33 changes; F3-2 adds 2). Each resolved file splits its change
into PR-sized steps; "PRs: 1" below means the whole change is one PR-sized step.

**The phases.**
- **Phase 0, now (tests and docs only):** F1-4a, F3-2 PR 1.
- **Phase 1, trust (every page, the full link too):** K01, K13, F1-3 A, K02, K03, K04, K06, K07, K05, K08, K09, K10,
  K11, then K12, K14, K15 and F1-1. Another teacher who opens the app then sees the same app with the wrong verdicts,
  the leak, the misleading words and the card's over-claims gone.
- **Phase 2, core mode with the switch off:** K16 to K22. Nothing behind the switch changes for anyone; the core tests
  run with it on. K22 and K21's keep-the-lines fix ship on both pages.
- **Phase 3, the teacher side and the default:** K23, K24 (with F1-3 C and F3-2 PR 2), K25 and K26 when the server is
  hosted, F1-3 B, then K27a, K30 and K27b (the flip).
- **Phase 4, cuts:** K28, K29.

**Before another teacher sees the student link:** K01-K11, K13, K16-K24 and K27. That is 22 changes and 31 PRs (35 with
F1-4a, K30 and F1-3 A and B), gated by 11 owner answers (O1, O1a-O1d, O3, O7, O18, O19, O20, O21), and O2 too if the
class link is hosted. K12, K14 and K15 follow soon after; K15 must land before anyone turns on the check-up, unlock,
warm-up or Regents.

**Two roads to the first real class** (Workflow B: critic G2-4).
- **Road A**, the spec as written: everything above, then K27 makes core the default, then a class.
- **Road B**: a teacher's link already turns core on for the visit, so a first class on a link does not need K27.
  25-28 PRs and 5-7 owner answers. A student with no link still gets today's full page.
- Measure 1 (does claude.ai pass a query or a hash?) picks the road (O23 in part 6).
- A proof-track branch built most of the code for 29 of the 30 synthesis changes on December 10. It is one branch,
  not PR-shaped, lacks most docs and the teacher side's browser tests, picks the recommended owner answers, and had not
  passed the full browser run that day. The work left is splitting, testing, documenting and owner review, not
  building from scratch (inferred calendar: about 2 to 5 weeks with phase stacks, O22).

**Conflicts between changes.** The critic rounds found six. All are settled; none waits on the owner:
- K05 against K27 on when the ladder fix may ship: it ships with phase 1 on every page (critic G2-2).
- K24 against K23 on `<` and `>` in a teacher's problem: one check from K23, which accepts all 31 bank problems with
  `<` or `>` (G2-2).
- K14 against K22 on how a lone sign is read aloud: one function, built in K14 PR 2 (G2-2).
- K23 against K24 on the word box on a set link: K23 wins (the box stays until O6) (G1-2).
- K13 against K14 on swapped last lines of named-form problems: one joint rule with the form nudge (G1-2).
- K07, K18 and K03 on examples before a slip: ladder B uses K07's shared choice and the special-line read (G3-1).

### 4.1 Summary table

| Order | Id | Change | Phase | Effort | PRs | Status | Criteria |
|---:|---|---|---|---|---:|---|---|
| 1 | F1-4 | Keep CI inside its limit (part a now; part b needs the owner) | 0 | M | 2 | adopt-amended | 11, 10, 4, 7 |
| 2 | F3-2 | Check the checker on real student work | 0 and 3 | S | 2 | adopt-amended | 2, 10, 1, 7 |
| 3 | K01 | Enter gives an empty line | 1 | S | 1 | adopt-amended | 10, 1, 2, 6, 7, 9, 3, 11 |
| 4 | K13 | Guard trust on every commit | 1 | M | 1 | adopt-amended | 10, 2, 7 |
| 5 | F1-3 | Loose ends: Backspace never glues a line (A); Teacher notes stays on the full link (B); the class-code limit says who can raise it (C) | 1, 3 | M | 3 | adopt-amended | 10, 7, 6, 8, 9, 11 |
| 6 | K02 | Accept the story line the grey text asks for | 1 | M | 1 | adopt-amended | 10, 2, 6, 1, 9 |
| 7 | K03 | Hints never give the answer or lead into a slip | 1 | M | 1 | adopt-amended | 10, 2, 6 |
| 8 | K04 | The words around a verdict tell the truth | 1 | M | 1 | adopt-amended | 10, 2, 7, 5, 4 |
| 9 | K06 | Name the common slips the engine misses | 1 | L | 2 | adopt-amended | 2, 10, 9, 7 |
| 10 | K07 | Rung 3 shows a matching example, or says plainly that none fits | 1 | M | 1 | adopt-amended | 2, 10, 6, 5, 9 |
| 11 | K05 | The hint ladder keeps its place | 1 | M | 1 | adopt-amended | 2, 5, 6, 10, 7 |
| 12 | K08 | Next problem stays on the skill | 1 | M | 1 | adopt-amended | 6, 10, 1, 9, 7, 11 |
| 13 | K09 | The teacher card says only what the visit shows | 1 | M | 1 | adopt-amended | 9, 10, 6, 5 |
| 14 | K10 | Teacher tools off the student's path | 1 | M | 1 | adopt-amended | 10, 8, 3 |
| 15 | K11 | A fast, steady first load | 1 | S | 1 | adopt-amended | 7, 10, 6 |
| 16 | K12 | Short sentences and plain words in both languages | 1 | L | 2 | adopt-amended | 7, 2, 5, 10 |
| 17 | K14 | Engine edges: side lines, comma lists, swapped sides and the mark | 1 | L | 2 | adopt-amended | 10, 2, 7 |
| 18 | K15 | Side paths judge like the engine | 1 | L | 1 | adopt-amended | 10, 9, 7 |
| 19 | F1-1 | The full link keeps its promises: save code, done rule, session card | 1 | M | 1 | adopt-amended | 10, 6, 9, 7, 11, 4 |
| 20 | K16 | One core switch, per feature | 2 | L | 2 | adopt-amended | 11, 10, 3, 4, 5 |
| 21 | K17 | The per-problem teacher card | 2 | M | 1 | needs-owner (O19) | 9, 8, 10, 7, 4, 5 |
| 22 | K18 | One help button, three rungs | 2 | L | 2 | needs-owner (O1a) | 5, 2, 3, 6, 4, 7, 10, 9 |
| 23 | K19 | A calm first screen | 2 | M | 2 | needs-owner (O1b) | 4, 1, 3, 7, 10, 11 |
| 24 | K20 | After a solve: one line and Next | 2 | M | 1 | needs-owner (O1c) | 4, 3, 9, 10, 6, 7 |
| 25 | K21 | Pick what to practice | 2 | M | 1 | needs-owner (O20) | 1, 6, 8, 3, 7, 9, 10, 11 |
| 26 | K22 | A short keyboard, screen-reader and zoom path | 2 | M | 1 | adopt-amended | 7, 1, 5, 10 |
| 27 | K23 | Assign by link | 3 | L | 3 | needs-owner (O21) | 8, 9, 1, 6, 10, 7 |
| 28 | K24 | Make a link for my class | 3 | L | 3 | adopt-amended | 8, 9, 10, 7, 11 |
| 29 | K25 | The dashboard runs itself in class | 3 | M | 1 | adopt-amended | 8, 9, 10 |
| 30 | K26 | The next day: last practice day and a warm-up link | 3 | M | 3 | adopt-amended | 9, 8, 10, 7, 11 |
| 31 | K27 | Core on by default: two pages from one commit | 3 | L | 2 (+1 optional) | needs-owner (O1) | 11, 1, 3, 4, 5, 10, 7, 8, 9 |
| 32 | K30 | Keep what already works (lands between K27a and K27b) | 3 | M | 1 | adopt-amended | 10, 2, 7, 6 |
| 33 | K28 | Cut the practice modes no student used | 4 | L | 3 | needs-owner (O10a) | 11, 3, 4, 5 |
| 34 | K29 | Cut the full check-up, the toolbox, nicknames, "Show coming soon" and freeze days | 4 | M | 4 | needs-owner (O10b) | 11, 3, 10, 7 |

### 4.2 Each change

Each entry: what changes; why (criteria and evidence); effort and PRs; the code, tests and docs it touches. All
evidence is Workflow A or B evidence unless a repo path is given. Screenshots are in part 9.

#### Phase 0

**F1-4. Keep CI inside its limit.** M, 2 PRs; F1-4a is PR-sized and can land now.
- *What:* F1-4a (tests only): the browser run prints each section's time as it ends; `E2E_PART=full|core` runs one
  part; a run with 0 checks fails; each part has a floor of checks; `ARIA_UPDATE` is refused in CI; the AI coach
  check's browser dry run is required in CI. F1-4b (the owner's yes, O-F1-4): CI runs in three parallel parts (Node,
  full, core), each with the 45-minute limit; a newer push cancels a PR's older run (never on main); read-only
  permissions.
- *Why:* criteria 11, 10. CI runs of the December 8 code took 25.0 to 40.1 minutes and two hit the 45-minute limit;
  the planned tests add about 14 to 30 minutes on a slow runner; CI has not run since December 9 because of a billing
  stop (critic G1-4).
- *Code:* `.github/workflows/ci.yml` (F1-4b only), `package.json` (optional scripts). *Tests:* `test/e2e.js`, new
  `test/e2e-parts.json`, `test/coach-eval.js`. *Docs:* `CLAUDE.md` and `.github/copilot-instructions.md` together,
  `docs/handoff.md`.

**F3-2. Check the checker on real student work.** S, 2 PRs (PR 1 now, PR 2 after K24).
- *What:* PR 1: `test/real/run.js` takes an optional `practice` field (a bank id or "custom") and checks with the
  page's own options, so a story is read as the page reads it. The summary counts right lines flagged, slips let
  through and slips named right, with made-up entries apart. The README blocks real entries until the owner and the
  district give a written OK. PR 2: measure 6 (about 100 teacher-marked problems, typed by an adult with no names), the
  tryout page's questions (a paper copy-down of disputed lines, a first-slip tally from the cards, "What is this app
  for?" asked quietly, a paper exit slip), and one line on the teacher's one screen.
- *Why:* criteria 2, 10, 1. Every criterion-2 and criterion-10 number in this review comes from simulated students;
  R11 named the missing proof as a block. The runner today misreads stories: 193 of 542 answer-only entries get
  another verdict than the page gives (critic G3-2).
- *Code:* the teacher page's setup words (PR 2). *Tests:* `test/real/run.js`, `test/real/selftest.js`, new
  `test/real/work/example-06.json`, `test/real/REPORT.md`. *Docs:* `test/real/README.md`,
  `docs/privacy/privacy-review.md`, `README.md`, `CLAUDE.md` and Copilot copy, `docs/tryout-guide.md`,
  `docs/for-teachers.md`.

#### Phase 1: trust

**K01. Enter gives an empty line.** S, PRs: 1.
- *What:* Enter and "+ Add a line" give an empty line with the caret in it. "Copy line {n}" moves under the sheet's
  More, behind `sheet.copyLine`: it copies the focused line under itself, selects the whole copy (one key replaces
  it), and shows a visible "copied" badge. An unchanged copy is still not checked.
- *Why:* criteria 10, 1, 2, 6, 7, 9. Met by 25 of 25 students and 9 reproduction sessions (panel report §5, rank 1).
  In the bank a correct line 2 typed after Enter is flagged on 722 of 1,002 multi-line problems, 416 of them with a
  named slip that reaches the card and the class totals (trust census). 19 students wished for an empty line. Shots
  [04](review-2026-12-simplify/04-copy-down-glued-lines.png), [05](review-2026-12-simplify/05-copy-down-flagged-as-slip.png).
- *Code:* `src/app.js` (Enter, "+ Add a line", the copy action and badge), `src/shell.html`, `src/strings.js`,
  `src/steps-config.js`. *Tests:* `test/e2e.js` (the copy checks rewritten on purpose; new Enter and class-body
  checks; Control+A after Enter dropped), aria run without re-record. *Docs:*
  `docs/screen-reader-checklist.md` 1.5, `docs/handoff.md`, `docs/tryout-guide.md`, `CLAUDE.md`, one privacy sentence.

**K13. Guard trust on every commit.** M, PRs: 1 (plus one browser section).
- *What:* a new `test/trust.js` in `npm test`, with a KNOWN list of today's failures that may only shrink (each row
  names the change that fixes it). It rewrites every finished solution the way a student might (sides swapped, terms
  reordered, `*` written, no spaces, `x = n.0`, a middle line skipped) and asserts no line turns wrong or unreadable;
  checks every story family; checks the try-value sentence; sweeps every catalog hint through the leak guard; checks
  the decimal comma. A browser section types after Enter and "+ Add a line" by keyboard. A swapped last line on a
  named-form problem may end "ok, not finished" with the form nudge (critic G1-2).
- *Why:* criteria 10, 2, 7. The engine's solving core is sound (0 of 4,934 rewrites flagged, judge C10); the wrong
  verdicts come from layers around it that no test guards.
- *Code:* none. *Tests:* new `test/trust.js`, `test/all.js`, `test/e2e.js`. *Docs:* `CLAUDE.md`, Copilot copy,
  `README.md`.

**F1-3. Loose ends.** M, 3 PRs, each S, in three phases.
- *What:* A (phase 1): Backspace on an empty line no longer removes it and glues the next typing onto the line above;
  the × "Delete step n" is the only way to remove a line, with a spoken "Step n deleted."; Enter on an empty line adds
  no second blank; the × is more visible on touch; the naming code skips blank lines. B (phase 3, docs): Teacher notes
  and Map review are full-link tools; on the student page the card is the one result view and names every slip. C (with
  K24): the class-code limit's refusal gives the number and says the person who runs the server can raise it.
- *Why:* criteria 10, 7, 6, 8. The Backspace merge met 8 students. It glued S04's `4 + 9` and `13` into `4 + 913`,
  which was flagged (S04 v1/041). In a helper run, Backspace held past an emptied line went on to erase the line above
  (critic G1-3). The teacher page's refusal today names no one who can help.
- *Code:* `src/app.js`, `src/shell.html`, `src/strings.js`, `src/style.css`, `src/steps.js`, `server/index.js`,
  `src/teacher.js`. *Tests:* `test/e2e.js` (trust runs, feel-2-2, own, the all-off row, 3b), `test/steps.js`,
  `test/tokens.js`, `test/wording.js`, `test/server.js`. *Docs:* `docs/for-teachers.md`, `README.md`, privacy review,
  `CLAUDE.md` and Copilot copy, `docs/handoff.md`.

**K02. Accept the story line the grey text asks for.** M, PRs: 1.
- *What:* on a story with a number answer, `x = -8 + 10` and `-8 + 10 = x` are read as the story's work (never the
  Evaluate letter), and `x = 2` is complete. Line 1's grey text fits each family: "Your math for the story" for a number
  answer, "Your expression, using {v}" for a letter expression, the equation text only where an equation is the answer;
  on plain problems "Your first step" replaces "like 5x + 2 = 17" where line 1 is not an equation (380 problems,
  critic G3-4). A labeled letter-expression line gets "write just the expression". A flipped slope and "=" for "at
  least" get their own slip names. The 7 stories that print their equation stop saying "write the equation first".
- *Why:* criteria 10, 2, 6, 1, 9. The only wrong-verdict family the panel met: 100 number stories (32 skills) flag a
  correct `x = <line 1>`. On 91 more (27 Evaluate, 64 letter expressions) the engine is right, and only the grey text
  invites the refused line (K02, corrected evidence). Every one of 500 simulated first sessions holds such a story
  (trust census A1). It hit 7 students and 2 reproduction sessions and caused 2 of the 7 confusion quits (S01, both
  visits). Shot [06](review-2026-12-simplify/06-story-line-flagged.png).
- *Code:* `src/engine.js`, `src/problems.js`, `src/steps.js`, `src/app.js`, `src/strings.js`,
  `scripts/content-gen.js`, `data/problems-pool.json` (regenerated), `dist/`. *Tests:* `test/cases.js` (new cases that
  fail first), `test/run.js`, `test/steps.js`, `test/content.js`, `test/regents-items.js`, `test/e2e.js`,
  `test/wording.js`, `test/strings-selftest.js`. *Docs:* `test/REPORT.md`, one privacy sentence.

**K03. Hints never give the answer or lead into a slip.** M, PRs: 1.
- *What:* no "Try x = 2 in both…" sentence when the problem's value does not depend on its letter (tested at three
  values); the sentence names the problem's own letter; the leak guard refuses a constant answer after "comes out to",
  "is", "equals" and the like, and a bare answer number in AI text; the planner never says "divide" when x has 0 in
  front ("Zero times any x is 0, so ask: can this line ever be true?"); a system line with no letter left asks the same
  (critic G3-1), with one engine case for a true number line in an infinitely-many system; the balance picture refuses
  `0x` lines and no-solution lines.
- *Why:* criteria 10, 2, 6. Restores rule 2: hint 2 states the answer on 4 bank problems, reproduced in English and
  Spanish (trust census E14; RP03). The planner says "divide" on `0x = c` on all 19 linear special-case problems (10
  with one equation, 9 systems; trust census E15, corrected in K03); S19 followed it to divide by 0 and quit. Shots
  [09](review-2026-12-simplify/09-hint-2-states-the-answer.png), [10](review-2026-12-simplify/10-restart-line-on-0x.png).
- *Code:* `src/engine.js`, `src/app.js`, `src/strings.js`, `src/steps.js`, `src/visuals.js`, `dist/`. *Tests:*
  `test/cases.js`, `test/run.js`, `test/steps.js`, `test/visuals.js`, `test/e2e.js`, `test/wording.js`; no-diff runs
  of the generators and the find, review, content and coach-eval tests. *Docs:* `test/REPORT.md`.

**K04. The words around a verdict tell the truth.** M, PRs: 1 (part 6 after O11).
- *What:* a special-case heading ("12 = 3 is never true, so there is no solution."); a right answer with no steps on a
  longer problem says "You got the right answer on your own. Next time, show your steps."; a repeat Check with lines
  written under the flagged one says "Change line n itself. The lines under it wait until line n checks out.";
  `2x^0` and `3x^1` are not called finished; unreadable lines get their real reason ("Put each step on its own line.",
  "Did you mean 3*4? Use * for times."); part 6, a decimal written with a comma, waits for O11.
- *Why:* criteria 10, 2, 7, 5. "Every step checks out" over `12 = 3` on 13 problems (E16; S02); `2x^0` accepted as
  fully simplified (B6; RP03); 197 of 212 plain problems accept a bare answer as "every step on your own" (B8); "Use ^
  for powers" for lines with no powers blocked S18 and S19 (13 of the 47 unnamed slips); R04's correct `x = 2,75` is
  flagged. Shots [14](review-2026-12-simplify/14-checks-out-on-no-solution.png),
  [26](review-2026-12-simplify/26-decimal-comma-flagged.png).
- *Code:* `src/app.js`, `src/engine.js`, `src/steps.js`, `src/strings.js`, `src/style.css`. *Tests:* `test/cases.js`,
  `test/steps.js`, `test/run.js` (an ES5 scan), `test/wording.js`, `test/e2e.js` (fixes-verdicts), aria expected
  unchanged. *Docs:* `test/REPORT.md`, `CLAUDE.md`.

**K06. Name the common slips the engine misses.** L, 2 PRs.
- *What:* PR 1: a detector for dividing in the other order (x = 1/s after an equation whose answer is s), named by a
  new catalog entry "Divided in the other order", equations only, filling "other" only; `x = c/p` right after `(p/q)x
  = c` named as the inverse operation; a padded rounding value gets its real reason; exponent products and powers past
  degree 6 named; `a·b^n` written as `(a·b)^n` named order of operations; the leak guard reads ÷, "divided by" and
  "over"; warm-ups that would leak are skipped; 6 missing slip phrases added; a new `test/slip-families.js` whose named
  counts may not fall. PR 2: two more exponent names (power skipped the number in front; zero power is zero).
- *Why:* criteria 2, 10, 9. Dividing in the other order was named 0 of 77 times (trust census C10), 12 of S05's
  slips, 0 of 6 in Spanish (RP05; the card said "Other or unclear"). Two of S16's slips were called "arithmetic" and
  two exponent slips got no name (K06, corrected evidence). 0 of 426 pinned names and 0 of 1,351 planted samples
  change. Shot [20](review-2026-12-simplify/20-card-other-or-unclear.png).
- *Code:* `src/engine.js`, `src/problems.js`, `src/strings.js`, `src/app.js`, `src/steps-config.js`,
  `data/skills.json`, `data/warmups.json`, `scripts/content-templates*.js`, `scripts/coach-eval-slips.json`,
  regenerated data, `dist/`. *Tests:* `test/cases.js`, `test/run.js`, new `test/slip-families.js`,
  `test/strings-selftest.js`, `test/warmups.js`, `test/find.js`, `test/wording.js`, `test/regents.js`,
  `test/regents-items.js`, `test/content.js`, `scripts/check-skills.js`, `test/coach-eval.js` (60 slips to 62).
  *Docs:* `docs/regents-practice.md` (new rows marked "teacher to confirm"), skill-map review docs,
  `docs/tree-audit.md`, `docs/content-report.md`, `docs/for-teachers.md`, `CLAUDE.md` and Copilot copy.

**K07. Rung 3 shows a matching example, or says plainly that none fits.** M, PRs: 1.
- *What:* "Look in your notes … or ask your teacher" goes. When nothing fits, rung 3 says "There is no example for this
  one yet. Show your teacher line {n}, or try a different problem." (not counted as help), and the button before it
  reads "I'm still stuck". Rung 3 and "See an example" share one choice: the examples file first, preferring the
  problem's shape read from the words the student sees ((p/q)x, x/q; "at least", "at most"); then the move's template
  only when the student's line fits its family; else none. A special line is read first (critic G3-1); on a problem a
  guess can answer, an example shows only when showing it does not depend on the answer. Special-case problems get no
  example until O13.
- *Why:* criteria 2, 10, 6, 5. S19 quit after "Look in your notes" at home (panel report §3); examples of another
  shape misled S05 (0.5x for (2/3)x) and S06 (">" for "at least", a quit). Shot
  [11](review-2026-12-simplify/11-look-in-your-notes.png).
- *Code:* `src/app.js`, `src/examples.js`, `src/steps.js`, `src/strings.js`, `data/examples.json`. *Tests:*
  `test/examples.js`, `test/steps.js`, `test/e2e.js` (4n), `test/wording.js`. *Docs:* `CLAUDE.md` and Copilot copy,
  `docs/handoff.md`, one privacy sentence.

**K05. The hint ladder keeps its place.** M, PRs: 1 (after K03 and K07).
- *What:* one `sameSlip` test (the same problem, line and slip name; a retry the checker still cannot name keeps the
  rung). A kept Check rebuilds every hint from the new line, so nothing quotes the old line, folds the earlier hints,
  and says "Line {n} still needs a look. Your next hint is ready." The restart says "The hints start again for line
  {n}." only when the line moves or the slip becomes a different named slip. It ships with phase 1 on every page
  (critic G2-2).
- *Why:* criteria 2, 5, 6, 10. "This is a new slip, so the hints start again" met 10 students and 6 reproduction
  sessions and was on screen in 3 of the 7 confusion quits (S01, S05, S19). Shot
  [10](review-2026-12-simplify/10-restart-line-on-0x.png).
- *Code:* `src/app.js`, `src/strings.js`, `dist/`. *Tests:* `test/e2e.js` (feel-4-12), aria expected unchanged,
  `test/wording.js`. *Docs:* `CLAUDE.md`, Copilot copy, one line in `docs/review-2026-12-feel.md`.

**K08. Next problem stays on the skill.** M, PRs: 1.
- *What:* one order function in `src/progress.js` (the skill's own problems, by level, plain before story). Next walks
  the open problem's skill and skips problems finished this visit, problems whose full solution was shown, and review
  and Find items. At the end: "You did every problem in this skill today." and "Pick another problem". Next never
  enters a special-case skill unless the student picked it. "Practice this skill" now opens a plain problem first in 116
  skills that opened on a story.
- *Why:* criteria 6, 10, 1, 9. S08 reached a no-solution problem through Next with no warning and quit (panel report
  §3); Next cycled the whole topic list.
- *Code:* `src/progress.js`, `src/app.js`, `src/strings.js`. *Tests:* `test/progress.js`, `test/e2e.js` (feel-4-2 and
  new checks), `test/wording.js`. *Docs:* `CLAUDE.md`, Copilot copy, privacy review.

**K09. The teacher card says only what the visit shows.** M, PRs: 1.
- *What:* "a prerequisite gap" needs 2 or more slips from the same foundation skill, not fixed with no help; "the same
  mistake" skips "other"; 3 unnamed slips get their own flag ("slips the checker could not name"); "rapid hint clicks"
  leaves the closed card (a neutral count stays under Details and in Teacher notes); the check-up start is never "Needs
  you most" once practice began; no default "watch one problem" move after a clean row; a flag clears only after later
  clean work ("Cleared by the end"); "fixed alone" becomes "fixed with no help asked".
- *Why:* criteria 9, 10, 6, 5. 13 of 23 "Needs you most" readings were misleading and 2 used a shaming word (judge
  C9); 7 of the 9 students who felt embarrassed named the card (judge C10). One slip fixed with no hint became "a
  prerequisite gap". Shots [18](review-2026-12-simplify/18-card-prerequisite-gap.png),
  [19](review-2026-12-simplify/19-card-rapid-hint-clicks.png).
- *Code:* `src/tree-config.js`, `src/progress.js`, `src/app.js`, `src/strings.js`, `dist/`. *Tests:* `test/progress.js`
  (4c, changed on purpose), `test/e2e.js`, `test/aria/8-hand-off-card*.yml` (re-recorded on purpose),
  `test/wording.js`. *Docs:* `CLAUDE.md`, Copilot copy, `docs/for-teachers.md`, `README.md`, privacy review,
  `docs/handoff.md`.

**K10. Teacher tools off the student's path.** M, PRs: 1.
- *What:* the teacher word comes off the open teacher page and the front docs (the docs still say how to get it); the
  teacher view turns itself off when the problem changes and, with the owner's yes (O14), is no longer remembered in
  the browser; Teacher notes and Map review sit behind the same link or word (O14); Teacher notes leads with the full
  card and folds the rest; the footer link to the teacher page leaves the student page; one name, "Teacher notes".
- *Why:* criteria 10, 8, 3. In R07's class the teacher view, left on, showed the next problem's answer; the teacher
  word is printed one tap from every student page; one tool goes by 3 names. Shot
  [23](review-2026-12-simplify/23-teacher-view-left-on.png).
- *Code:* `src/teacher.html`, `src/app.js`, `src/shell.html`, `src/strings.js`, `src/look-config.js`, `dist/`.
  *Tests:* `test/e2e.js` (dec-1, a new auto-off section, Teacher notes), `test/build.js` (the word is not in the
  teacher page), `test/wording.js`; the card snapshots must stay unchanged. *Docs:* privacy review, `CLAUDE.md` and
  Copilot copy, `README.md`, `docs/for-teachers.md`, `docs/handoff.md`, `docs/tryout-guide.md`.

**K11. A fast, steady first load.** S, PRs: 1.
- *What:* a "Loading…" line in view from the first bytes, in both languages until the page knows its language, gone on
  ready or on failure; the AI pill stays hidden until the coach is on, without moving the header; the static lede
  matches the strings (a test); the hosts are measured (does it compress? stream?) and recorded in
  `docs/page-size.md`. It does not shorten the load.
- *Why:* criteria 7, 10, 6. S24's loads took 22.2 s and 23.1 s (panel report §4). RP10 saw 16 s of blank screen in the
  helper, which hands over the file at once; on a host that streams the page, the frame shows at 1.0 to 2.1 s (K11,
  corrected evidence). On a host that compresses, the page is usable in 5.8 to 7.6 s, against 17.0 to 17.9 s
  uncompressed. Shots [24](review-2026-12-simplify/24-slow-load-1s-blank.png),
  [25](review-2026-12-simplify/25-slow-load-18s-frame.png).
- *Code:* `src/shell.html`, `build.js`, `src/boot.js`, `src/app.js`. *Tests:* `test/build.js`, `test/e2e.js` (size,
  fixes-errors), aria expected unchanged. *Docs:* `docs/page-size.md`, `README.md`, `CLAUDE.md`, privacy review.

**K12. Short sentences and plain words in both languages.** L, 2 PRs (words, then marks).
- *What:* K12a: hints 1 and 2 at most 12 words a sentence and 2 sentences, in English and Spanish (66 of 81 mistakes
  today), keeping word for word the 8 phrases students credited; the lost-solution hints stop naming `x = 0`; a new
  `test/hint-leaks.js` runs every catalog hint through the leak guard; the slip sentence fits in 12 words; Spanish
  fixes ("calcular el signo", "Problema verbal", "tu maestra o maestro"); the hint's source label only while the coach
  is on; a "sign" word card. A Spanish word check (critic G3-3) and one batched read by a Spanish-speaking teacher
  (O16). K12b: the student's own text is marked so a browser translator leaves it alone.
- *Why:* criteria 7, 2, 5, 10. S06, a 4th-grade reader, skipped a 19-word hint 2 and quit at a 13-word "at least" hint
  (panel report §4); R04 found calques in the Spanish help words.
- *Code:* `src/problems.js`, `src/strings.js`, `data/glossary.json`, `src/app.js`, `src/speak.js` or
  `src/glossary.js`, `src/style.css`, `scripts/coach-eval-score.js`, `scripts/glossary-count.js`. *Tests:*
  `test/wording.js`, new `test/hint-leaks.js`, `test/glossary.js`, `test/coach-eval.js`, `test/e2e.js` (a new translate
  section), 5 aria files re-recorded on purpose. *Docs:* privacy review, `CLAUDE.md` and Copilot copy,
  `docs/handoff.md` (the Spanish read list), `docs/screen-reader-checklist.md`.

**K14. Engine edges: side lines, comma lists, swapped sides and the mark.** L, 2 PRs.
- *What:* PR 1: a true side line with a letter (`3x - 5x = -2x`) is a side calculation, under strict conditions; a
  comma list is read as a chain only when every piece has the whole answer (`x + 4 = 9, x = 5` is complete; guesses
  stay flagged); swapped sides on graph, exponential and data lines read as their unswapped twin, with "Now write it
  with {v} on the left." where a named form is asked. PR 2: the "look again" mark prefers the part a right step would
  change; a lone sign is read aloud as "minus" (critic G2-2). One piece waits for O12.
- *Why:* criteria 10, 2, 7. 43 of 49 true letter side lines are flagged (trust census A2; S18, RP01); comma chains get
  "keep going" (S19); 741 of 1,350 planted slips are marked over the whole line, and marks landed on correct parts for
  S02, S06, S18 and S22.
- *Code:* `src/engine.js`, `src/strings.js`, `src/app.js`, `src/regents.js`, `src/style.css`. *Tests:* `test/cases.js`,
  `test/run.js`, `test/locate.js`, `test/trust.js`, `test/regents.js`, `test/wording.js`, `test/e2e.js`. *Docs:*
  `test/REPORT.md`, `CLAUDE.md` and Copilot copy, `docs/review-2026-11.md` item 276.

**K15. Side paths judge like the engine.** L (M without the three held rules), PRs: 1.
- *What:* the warm-up uses one judge (finished is right, a flagged line is a miss, an unfinished or unreadable answer
  is never a miss); the unlock check shows the engine's finish sentence and never blames a skill answered right; the
  check-up's done screen counts skills, not answers, and only the first start is "Your starting point"; a locked card
  with work reads "{n} of {need} on your own · not open yet"; "Ground work" with no grade band. Held for the owner (O17): a
  confirm question after a missed prerequisite, Regents "First try" beside "After your fixes", and a one-line chain
  counting as work. It must land before anyone turns on the check-up, unlock, warm-up or Regents.
- *Why:* criteria 10, 9, 7. The warm-up treats a correct `x = 14/2` as a miss on 30 of 30 items (rule 1 bent, trust
  census A4); the unlock check passes after one missed prerequisite in all 121 locked skills and names a gap the
  student answered right in 265 of 2,102 failing patterns (B7); the check-up said "You already know 3 skills" after 2
  answers. Shot [16](review-2026-12-simplify/16-locked-after-a-solve.png).
- *Code:* `src/app.js`, `src/steps.js`, `src/review.js`, `src/unlock.js`, `src/tree-config.js`, `src/tree-explorer.js`,
  `src/strings.js`, `src/regents.js` (if yes). *Tests:* `test/trust.js`, `test/steps.js` or `test/warmups.js`,
  `test/review.js`, `test/unlock.js`, `test/regents.js`, `test/wording.js`, `test/e2e.js`, two tree snapshots
  re-recorded on purpose. *Docs:* `CLAUDE.md` and Copilot copy, `docs/screen-reader-checklist.md`, `README.md`,
  `docs/regents-practice.md` (if yes).

**F1-1. The full link keeps its promises.** M, PRs: 1 (four commits).
- *What:* on the full link only: a save code says what it does not keep ("Your work on 'X' is not in it yet."); loading
  a code with no finished skills says "Welcome back. Skills you had not finished start over." instead of "0 done
  skills"; an empty code is not shown; the done-rule line names everything still to do (not only "explain one step"),
  with "one more later in this visit, after 2 problems of other skills"; the session card names today's skill; after a
  finished session the box says it is done and offers one quiet "Another session" (O-F1a, November review item 257).
- *Why:* criteria 10, 6, 9. 7 of 8 returning save codes showed "0 done skills" (panel report §1); S11 explained a step
  to finish, was still told "one more later", and quit. Under K27's recommended answer the live link stays the full
  app, so these defects would stay without this change (critic G1-1). Shot
  [17](review-2026-12-simplify/17-save-code-zero-done.png).
- *Code:* `src/progress.js`, `src/tree-explorer.js`, `src/app.js`, `src/strings.js`. *Tests:* `test/progress.js`,
  `test/tree-explorer.js`, `test/wording.js`, `test/session.js`, `test/e2e.js`. *Docs:* `docs/for-teachers.md`,
  privacy review, `CLAUDE.md` and Copilot copy, `docs/review-2026-11.md` item 257.

#### Phase 2: core mode, switch off

**K16. One core switch, per feature.** L, 2 PRs (K16a the switch; K16b the matrix, which needs F1-4a).
- *What:* `core: { on: false, keep: ['copy-line'], needs: {…} }` in `src/look-config.js`; `featureOn(id)`; 31 ids (33
  by K27, with K20's and K24's ids); modules off only when their own id is off; the game's screens behind
  `gameShown()`; `helpOff` beside `ssHides`; the AI adapter reads `featureOn('ai')`; the help record and card run
  without the tree; the never-switchable list in a comment. A new `E2E_ONLY=core` section, and in K16b a matrix of 63
  rows (each id off alone, each id kept with its needs, all off). It ships with `core.on` false, so nobody sees any
  change.
- *Why:* criteria 11, 10, 3, 4, 5. Only 14 of 571 config keys take a feature off the screen, and only 2 of 24 extras
  can be switched off (code audit; judge C11). A scratch copy with one switch (32 edits) ran with 0 page errors and,
  with the switch off, matched the live build in all 11 fields measured (core-mode map).
- *Code:* `src/look-config.js`, `src/app.js`, `src/strings.js`, `dist/`. *Tests:* `test/look-pieces.js`, `test/e2e.js`
  (core, core-matrix), `test/wording.js`; the 22 snapshots must pass unchanged. *Docs:* `CLAUDE.md` and Copilot copy,
  privacy review.

**K17. The per-problem teacher card.** M, PRs: 1. Needs the owner (O19).
- *What:* the card runs without the tree. A memory-only record per problem starts at the student's own first Check
  (never the planted sample). The closed card keeps five items: problems that need the teacher (at most 5 lines, then
  "and n more"), "Done with no help asked: problems …", the exit question (full page), "Needs you most / Why / Try"
  (K09), "Came up n times on m problems: …", and the next-day line (O19). A top line in the page's language, a privacy
  line, Print (the card only) and Copy (plain text built from the same strings). One "Show your teacher" button. The
  "This visit" chips go.
- *Why:* criteria 9, 8, 10, 7, 4. 6 students wished the teacher could see their homework; the card could not be kept
  (R08 F3); the card, the chips and the dashboard gave 3, 2 and 2 for one mistake (R08 F5); the card is all English
  (S07).
- *Code:* `src/app.js`, `src/progress.js`, `src/tree-config.js`, `src/style.css`, `src/strings.js`. *Tests:*
  `test/progress.js`, a new Node scan of the card's problem words over all 1,351 problems, `test/e2e.js` (handoff at 320
  px, Print and Copy, clipboard leak scan), card snapshots re-recorded on purpose, `test/wording.js`, `test/tokens.js`.
  *Docs:* privacy review (a new section on Print and Copy), `docs/screen-reader-checklist.md`, `docs/for-teachers.md`,
  `CLAUDE.md` and Copilot copy, `README.md`.

**K18. One help button, three rungs.** L, 2 PRs (the button and ladders A and A′; then ladder B). Needs the owner
(O1a).
- *What:* on the student page only: one help button beside Check; "What's next?" and "See an example" are not drawn;
  ladders A, A′ and B as in part 3.4 (with critic G2-1's scope for A′ and G3-1's example rule for B); one counter
  whose words equal its dots; "Try a different problem" after the second flagged Check on one spot and on every last
  line; nothing opens by itself (warm-up, idle offers, "Try a smaller step first" off); the balance last; rungs 4 and
  5 only on the full page. The help ids and the done rule are unchanged.
- *Why:* criteria 5, 2, 3, 6. 3 help buttons after every slip, up to 3 kinds of help at once and 17 help labels (judge
  C5); "What's next?" levels 1-2 helped 1 time in 18 uses and the balance 0 in 8; 9 of 12 reviewers named the pile-up,
  and the IEP co-teacher asked for one help button. Shots [07](review-2026-12-simplify/07-three-help-doors.png),
  [08](review-2026-12-simplify/08-two-help-ladders-390.png).
- *Code:* `src/app.js`, `src/shell.html`, `src/pictures-config.js`, `src/steps-config.js`, `src/tree-config.js`
  (comment), `src/look-config.js` (comment), `src/strings.js`. *Tests:* `test/e2e.js` (a core help section), new core
  copies of three aria snapshots, `test/steps.js`, `test/progress.js`, `test/visuals.js`, `test/wording.js`,
  `test/coach-eval.js`. *Docs:* `CLAUDE.md` and Copilot copy, `docs/for-teachers.md`, `README.md`,
  `docs/screen-reader-checklist.md`, privacy review.

**K19. A calm first screen.** M, 2 PRs. Needs the owner (O1b).
- *What:* an empty sheet on load (the sample is not checked on load); "See how the checker works" under How it works
  shows one fixed demo; the check row right under the lines; "+ Add a line", Math keys and More appear once line 1 has
  text; "Solve" not dotted on the problem line; the eyebrow and step numbers go; a shorter lede; the coach box at rest
  says the job; Display moves to the footer and opens on text size with a sentence on browser zoom; no sound and no
  accent colors on the student page (the full page keeps both); the class bar stays in view; "Join a class" moves to
  the footer. A new `E2E_ONLY=calm` test with its budget file.
- *Why:* criteria 4, 1, 3, 7. The first screen has 8 controls and 141 words above line 1 (screen census); 25 ideas
  before any tap on a phone (ideas census); the planted sample confused 6 students and its feedback was read aloud to
  S13 on load. Shots [01](review-2026-12-simplify/01-first-screen-390.png),
  [02](review-2026-12-simplify/02-first-screen-1366.png), [03](review-2026-12-simplify/03-first-page-whole-1366.jpg).
- *Code:* `src/app.js`, `src/shell.html`, `src/style.css`, `src/strings.js`, `src/look-config.js`,
  `src/steps-config.js`. *Tests:* `test/e2e.js` (calm), new `test/calm-budget.json`, `test/look-pieces.js`,
  `test/wording.js`, new student-page aria copies. *Docs:* `README.md`, `docs/screen-reader-checklist.md`,
  `CLAUDE.md` and Copilot copy, privacy review, `docs/design-system.md`, `docs/for-teachers.md`.

**K20. After a solve: one line and Next.** M, PRs: 1. Needs the owner (O1c).
- *What:* the verdict, the kind sentence, at most one true competence line (one pure function shared with the card:
  "You did every step on your own.", "You fixed the slip in line {n}.", K04's answer-only words, or nothing after
  help), the move sentence, Next (focused), one "Show your teacher", and "See what you found" when it fits. XP, streak,
  quest, strip, tree link, naming, "Explain one step", the why question and the skill-done moment are off (a new
  `solve-kind` id).
- *Why:* criteria 4, 3, 9, 10. The after-solve stack hit 22 students and 4 reproduction sessions (panel report §5,
  rank 2); 7 to 14 controls and 128 words under the verdict (judge C4); a screen reader heard 618 to 927 characters
  per Check (R11); 18 students wished for only Next. Shots [12](review-2026-12-simplify/12-after-solve-stack-1366.jpg),
  [13](review-2026-12-simplify/13-after-solve-at-200-percent.png).
- *Code:* `src/progress.js`, `src/tree-config.js`, `src/look-config.js`, `src/app.js`, `src/strings.js`. *Tests:*
  `test/progress.js`, `test/e2e.js` (core-solved), a matrix row, `test/wording.js`, a new aria file. *Docs:* privacy
  review, `CLAUDE.md` and Copilot copy, `README.md`, `docs/screen-reader-checklist.md`.

**K21. Pick what to practice.** M, PRs: 1. Needs the owner (O20).
- *What:* on the student page the 8 topic pills give way to one fold: "Type a problem from your worksheet", the 11
  regions with a short line each, "Word problems" (230 problems, 10 at a time), then a region's skills, then the
  skill's first unfinished problem; the line "<skill> · Problem n of N" over the problem; "Pick another problem" opens
  the numbered list; no photo reader; pressing the open problem keeps the lines (both pages). The opening problem with
  no link waits for O20.
- *Why:* criteria 1, 6, 8, 3. 20 of 25 students wished the page opened on the teacher's topic (panel report §3); the
  problems of the Lines and graphs region sat under 4 pills (slope under 3) and S15 never found them; R12's parent
  spent about 40 s and 3 taps finding the box to type her child's problem (K21, corrected evidence).
- *Code:* `src/app.js`, `src/progress.js`, `src/strings.js`, `src/look-config.js`, `src/tree-config.js`,
  `scripts/coach-eval.js`, short skill names in `data/skills*.json` only where the calm test needs them. *Tests:*
  `test/progress.js`, `test/e2e.js` (pick, calm on problem 1 of every skill), a new aria file, `test/coach-eval.js`,
  `test/strings-selftest.js`. *Docs:* `CLAUDE.md` and Copilot copy, `README.md`, privacy review,
  `docs/screen-reader-checklist.md`.

**K22. A short keyboard, screen-reader and zoom path.** M, PRs: 1. On both pages, never switchable.
- *What:* a "Skip to my work" link and one main landmark; the line number in the verdict's title is a button that
  goes to that line; Next in a session drawn under the win, focused, and guarded against a held Enter; on a short
  window the hints come before the picture card; math words described as "math word"; focus on line 1 on load only on
  a wide fine-pointer screen with an empty sheet.
- *Why:* criteria 7, 1, 5. R05 (a screen-reader persona) needed 18 Tab stops to reach Check and 7 to 12 to get back to
  a flagged line; S13 needed 7 Tabs to Next inside a session; at 200% zoom S11's Next was 3 scrolls below the verdict.
- *Code:* `src/app.js`, `src/shell.html`, `src/style.css`, `src/strings.js`, `src/speak.js`, `src/look-config.js`.
  *Tests:* `test/e2e.js` (keyboard, skip link, 200% zoom), 4 aria files re-recorded on purpose plus core copies,
  `test/speak.js`, `test/wording.js`, `test/look-pieces.js`. *Docs:* `docs/screen-reader-checklist.md`, privacy review,
  `CLAUDE.md` and Copilot copy.

#### Phase 3: the teacher side and the default

**K23. Assign by link.** L, 3 PRs (`example=1` is the optional third). Needs the owner (O21).
- *What:* a new pure link reader, `src/link.js`, for `set`, `p`, `skill`, `from`, `lang`, `text` and `example`; read
  once, never written; the teacher view never comes from a link; core turns on for the visit; problem 1 on an empty
  sheet; the set line; "All problems" with each status in words and "Finish for today"; Next walks the set; the end
  screen is K17's card with its count line and "Keep practicing"; released problem ids frozen in
  `data/problem-ids.json`; a no-referrer meta tag; a teacher's own problem counts as "custom" in the same five fields.
  A link with `skill=` or `p=` turns core on too (critic G2-4).
- *Why:* criteria 8, 9, 1, 6. No address key picks a problem today (judge C8); every new student starts on integers;
  5 students never met their own gap in two visits (S07, S11, S13, S21, S24); R07 gave 6 board instructions, 3 of them
  about getting around the app.
- *Code:* new `src/link.js`, `src/look-config.js`, `src/app.js`, `src/examples.js`, `src/strings.js`, `src/shell.html`,
  `build.js`, `scripts/content-gen.js`, new `data/problem-ids.json`. *Tests:* new `test/link.js`, `test/e2e.js` (set),
  `test/server.js`, `test/examples.js`, `test/wording.js`, `test/build.js`, `test/content.js`, size re-record on
  purpose, new aria files. *Docs:* privacy review (a new "Assignment links" section), `docs/for-teachers.md`,
  `README.md`, `CLAUDE.md` and Copilot copy, `docs/screen-reader-checklist.md`, `docs/page-size.md`.

**K24. Make a link for my class.** L, 3 PRs.
- *What:* the link writer in K23's module (the link, the pick path in English and Spanish, a loopback test); the
  teacher page (`/teacher` on the server, or `dist/teacher.html` as a file): the picker, three options, a "For
  students" box with the link, Copy and "Open it as a student", an "Only for you" box on the server (class code,
  private dashboard link), answers only on the private link after the server accepts the key, a printable answer list
  without the key, a warning on a loopback address, one screen of setup words; the server's start line warns on a
  loopback address; "Make a link for my class" on the student page behind the teacher link or word, never on a set
  link, with no answers, keeping the student's lines; a stopgap "Copy a link to this skill" in the tree explorer.
- *Why:* criteria 8, 9, 10. On the artifact no setup is possible; on the server 2,527 words of guides (about 12.6
  minutes) plus a terminal, and the class link shown is `127.0.0.1` (judge C8; R06 F1). Shot
  [21](review-2026-12-simplify/21-dashboard-localhost-link.png).
- *Code:* K23's link module, `src/teacher.html`, `src/teacher.js`, `src/teacher.css`, `src/app.js`, `src/shell.html`,
  `src/strings.js`, `src/look-config.js`, `src/tree-explorer.js`, `src/tree-explorer-config.js`,
  `scripts/tree-explorer-data.js`, `build.js`, `server/index.js`. *Tests:* the link test extended, `test/build.js`
  (every answer equals the engine's), `test/server.js`, `test/e2e.js` (teacher page, maker), `test/tree-explorer.js`,
  `test/wording.js`, one new aria file, size re-record on purpose. *Docs:* `docs/for-teachers.md` (one screen), a new
  `docs/full-page.md`, `docs/tryout-guide.md` (rewritten as one page), `README.md`, privacy review,
  `docs/screen-reader-checklist.md`, `docs/handoff.md`, `docs/page-size.md`, `CLAUDE.md` and Copilot copy.

**K25. The dashboard runs itself in class.** M, PRs: 1 (when the server is hosted).
- *What:* a problem counts at its first Check ("working on it"); a refused message is sent again; a quiet refresh every
  45 s while the tab is visible, with "Pause updates"; a "Today" period in the school's time zone (`CLASS_TZ`); every
  problem named (a map built into the teacher page only); a separate read budget and a per-address-and-code event
  limit; truer words in "How these totals are counted", and "This page is for your screen, not the board."
- *Why:* criteria 8, 9, 10. R07 needed 10 clicks in class, 4 of them Refresh; a stuck problem reached the server only
  after the student moved on; 1,287 of 1,351 problems show as raw ids. Shot
  [22](review-2026-12-simplify/22-dashboard-raw-ids.png).
- *Code:* `src/app.js`, `src/teacher.js`, `src/teacher.html`, `src/teacher.css`, `server/classes.js`,
  `server/index.js`, `build.js`. *Tests:* `test/server.js`, `test/e2e.js` (3b and class bodies), `test/build.js`.
  *Docs:* privacy review, `README.md`, `docs/for-teachers.md`, `CLAUDE.md` and Copilot copy.

**K26. The next day: last practice day and a warm-up link.** M, 3 PRs (server only).
- *What:* PR 1: the school's day and a "Last practice day" period with its date. PR 2 (O4): the slip that came up most
  per problem, shown only from 3 tries, with `CLASS_SLIPS=off`. PR 3: "Make a warm-up link" on the dashboard: 3 easy
  problems of the home skill of the last practice day's top slip, not seen in the last 7 days, written by K24's link
  writer; no AI call.
- *Why:* criteria 9, 8. Today nothing carries to the next day except paper (judge C9); research names "who is stuck,
  and what is the most common mistake on each problem" as the report teachers act on (research point 10).
- *Code:* `server/classes.js`, `server/index.js`, `src/teacher.js`, `src/teacher.html`, `src/teacher.css`, new
  `src/warmup.js`, `build.js`. *Tests:* `test/server.js`, new `test/warmup.js`, `test/build.js`, `test/e2e.js`.
  *Docs:* privacy review, `docs/privacy/data-privacy-agreement-template.md` (PR 2 only), `docs/for-teachers.md`,
  `README.md`, `CLAUDE.md` and Copilot copy, `docs/handoff.md`.

**K27. Core on by default: two pages from one commit.** L, 2 PRs (+1 optional). Needs the owner (O1).
- *What:* K27a (guards, switch still off): a `CORE_OFF` init script keeps today's browser checks on the full page; a
  core pass runs in the default browser run; core copies of three aria flows; CI time measured. K27b (the flip):
  `core.on` true; `build.js` writes `dist/full.html` with core off from the same commit; `test/build.js` checks both;
  a new `E2E_ONLY=full-page`; the project rule (O18). The coach is on the student link only if the owner keeps it (O1d).
  K27c (optional, only if the host does not compress): a smaller student page, about 485 KB less.
- *Why:* criteria 11, 1, 3, 4, 5. Without it, criteria 1, 3, 4 and 5 stay unmet for every student who opens the page
  with no link.
- *Code:* `build.js`, `src/look-config.js`, `scripts/coach-eval.js` (`--page core|full`). *Tests:* `test/e2e.js`, new
  core aria copies, `test/build.js`, `test/coach-eval.js`, `test/calm-budget.json`. *Docs:* `CLAUDE.md` and Copilot
  copy, privacy review, the data agreement template (the full link turns the coach on), `docs/for-teachers.md`,
  `docs/full-page.md`, `docs/screen-reader-checklist.md`, `README.md`, `docs/handoff.md`, `docs/page-size.md`.

**K30. Keep what already works.** M, PRs: 1 (after K27a, before K27b).
- *What:* no kept piece changes. A new browser section, `E2E_ONLY=core-keeps`, checks every kept piece with core on, in
  English and Spanish at 390 px: a card that should show does show, "Show me the flip", the number-line card, a word
  card, Read aloud with device voices only, the grid by keyboard, a median plot waits and a mean plot shows, the
  classify "Why?", the meaning question's own-words box, "Write this line as a whole equation, with both sides.", icons
  and words, the nudge, and 0 storage keys and 0 outside requests. One words fix: the grid's Clear says "Your marks are
  cleared. The diamonds show the points you typed on line {n}." One rule line: a fix that restores a never-broken rule
  always wins over a keep.
- *Why:* criteria 10, 2, 7, 6. What helped students: the slip name (S20 fixed 8 of 8 with no hint), the number line
  (S12), action hints (S23, S02, S09), word cards (4 of 6 uses), "Write this line as a whole equation" (S18). Shots
  [27](review-2026-12-simplify/27-works-slip-name-and-number-line.png),
  [28](review-2026-12-simplify/28-works-hint-2-action.png).
- *Code:* `src/app.js` (the grid's Clear), `src/strings.js`, `dist/`. *Tests:* `test/e2e.js` (core-keeps; the grid's
  clear words). *Docs:* `CLAUDE.md` and Copilot copy.

#### Phase 4: cuts

**K28. Cut the practice modes no student used.** L for all three, M for "Which move" alone; 3 PRs. Needs the owner
(O10a).
- *What:* (c) "Which move comes first?": its first-move rule moves into `src/steps.js` first, proved identical by a
  fingerprint over all 1,351 problems, then the module, data, tests and words go. (b) Like terms practice and "did it
  click". (a) The Explore panel (the picture cards for mistakes stay). Recommended (B): cut "Which move" now; keep the
  other two behind their switches and cut them after one term and the owner's review of the like-terms pilot sheet.
- *Why:* criteria 11, 3. 0 of 25 students used any of the three (panel report §6). "Which move" is locked for every new
  student. Explore and the path are the only places a student works the tile model, and the pilot review is still open.
- *Code:* `src/app.js`, `src/which.js` and `data/which-move.json` (deleted), `src/steps.js`, `src/fading.js` and
  `src/clicked.js` (deleted later), `src/explore.js` (panel part only), `src/pictures-config.js`, `src/pictures.js`,
  `src/strings.js`, `src/shell.html`, `build.js`, `scripts/page-data.js`, `scripts/pilot-review.js`. *Tests:*
  `test/which.js` (deleted), `test/all.js`, `test/progress.js`, `test/steps.js`, `test/explore.js`, `test/pilot.js`,
  `test/pictures.js`, `test/build.js`, `test/wording.js`, `test/e2e.js`, size re-record; aria must stay unchanged.
  *Docs:* `CLAUDE.md` and Copilot copy, `README.md`, `docs/for-teachers.md`, privacy review, `docs/page-size.md`,
  `docs/like-terms-pilot.md`, `docs/handoff.md`.

**K29. Cut the full check-up, the toolbox, nicknames, "Show coming soon" and freeze days.** M, 4 PRs. Needs the owner
(O10b).
- *What (recommended A):* first a test-only PR that runs the quick check-up by default; then cut the full check-up
  (the quick one stays), the 8 toolbox "tools" (tip sentences that change nothing), skill nicknames, the student "Show
  coming soon" bar and freeze days, with a kind line when a streak lapses. The save code's format does not change (the
  bits are written as 0). The Quick review and the photo readers stay behind their switches until decided.
- *Why:* criteria 11, 3, 10. The full check-up was touched once in 50 visits, by a mis-tap; the toolbox changes no
  behavior; a first freeze day needs 7 streak days (inventory, tree). The Quick review never appeared in 50 visits and
  no student took a photo, so neither could be tested.
- *Code:* `src/app.js`, `src/diagnostic.js`, `src/tree-config.js`, `src/game.js`, `src/savecode.js` (comment),
  `src/tree-explorer.js`, `src/strings.js`, `src/shell.html`, `src/style.css`, `src/look-config.js`. *Tests:*
  `test/e2e.js`, `test/diagnostic.js`, `test/quick-sim.js`, `test/game.js`, `test/savecode.js` (a fixed old-code
  fixture), `test/strings-selftest.js`, `test/wording.js`, size re-record. *Docs:* `CLAUDE.md` and Copilot copy,
  privacy review, `README.md`, `docs/page-size.md`, `docs/tryout-guide.md`, `docs/review-2026-11.md`, `docs/handoff.md`.

---

## 5. What was defended and kept

**No change was dropped and none was kept with no change.** Each of the 34 changes went through three skeptics (a
defender of what the change takes away, an auditor of its evidence, and a guard of the six rules) and a resolver. All
34 came back adopt-amended (25) or needs-owner (9). What the skeptics defended shows up inside the changes, as pieces
kept or pieces dropped.

**Kept after a challenge, with the reason.**

| Piece | Kept where | Reason |
|---|---|---|
| The engine's solving core, the slip name, the mark, the action hints, the count pictures, word cards, Read aloud, Spanish, the grid and the other problem-kind tools | core (K30) | They are what worked: 0 of 4,934 rewritten correct lines flagged (judge C10); S20 fixed 8 of 8 slips from the name alone; S12's number line "saved me" (simulated student) |
| "Copy the line above" | under More, as "Copy line n" (K01) | It saves keys for a student who edits a long line (K01 defender) |
| The planted sample | on load on the full link; a fixed demo under How it works on the student page (K19) | Decision 5 stands on the full page; the demo still shows how the checker works without touching the student's own problem |
| "See what you found" | core (K20) | It was first planned to go. It adds 0 controls and about 12 words, and shows on 125 of 809 plain problems |
| "Needs you most / Why / Try" | on the card (K09, K17) | R08's teacher acted on it in under 20 s; the blanket "never name a skill solved alone" rule was dropped instead, so a real repeat is still named |
| The teacher word box | For teachers (decision 1) | The live link may not pass `?teacher=1`; cutting the box is O6 |
| The game layer, Today's session, the check-ups, the tree, naming, Regents practice, Find the mistake | behind the switch, on the full link | The research does not support the game layer as a learning feature for this population (research point 6), but S20 came for it, S25 came for Regents practice, and a points-based class would have nothing (spec conflict 3); cutting is O8 after one term |
| The quick check-up | behind the switch | It moved S24 off a repeated skill; only the full check-up is cut |
| "Explain one step", the skill-done moment, rungs 4 and 5, sound, the accent colors | the full link | Owner decision 4 and the friendly look's choices stand there; the student page reverses them only with the owner's yes (O1a-O1c) |
| The 8 topic pills | the full link | About 50 browser-test references name a pill (about 75 with the ones built from a variable); retiring them is a later cleanup |
| Explore and Like terms practice | behind their switches for one term (K28, recommended B) | They are the only places a student works the tile model, and the owner's pilot review is still open |
| The Quick review and the photo readers | behind their switches (K29, recommended A) | The panel could not test either (the review needs a later day; photos need the AI coach) |
| The class totals' five fields | server | Help as a sixth field changes the privacy rule (O5: not in version 1) |

**Dropped, with the reason.**

| Piece | Source of the drop | Reason |
|---|---|---|
| A cut worked example on special-case problems ("no solution", "all real numbers") | K07 | The example of the other kind can give the answer away; a balanced pair needs an engine change and a rule-2 sentence. Version 1 shows none (O13) |
| Rung 1's "Can any x make it true?" | K03, critic G1-2 | The leak guard refuses it on 7 of 10 special-case problems; the new words ("Zero times any x is 0…") on 0 of 10 |
| "The set line replaces the lede" (graft G1) | K23 | The lede says the job, which criterion 1 needs; three reviewers named the job from it |
| "The session can run without the game layer", and a session without the tree | K16 | The session needs the tree; a chunked session for IEP plans reaches the student page through teachers' sets instead |
| `help.doors` and `help.solution` config keys; "never the balance" | K18 | K16's feature ids already switch them; the balance helped R12's parent, so it draws last instead of never |
| "Read it like a number problem" as the leak fix | K03 | It caught 1 of 4 bank leaks |
| A rounding rule inside the rounding verdict; reusing the id `division-reversed` | K06 | The first moved statuses; the id already means something else |
| Opening the next skill by itself; a "step up" switch | K08 | Next never leaves the skill; the teacher's set decides what comes next |
| "K11 removes the blank time" | K11 | The 16 s blank came from the test helper handing over the file all at once; on a streaming host the frame shows at 1.0 to 2.1 s. K11 only shows words while the page loads |
| A "use a browser translator" line | K12 | Held until a browser check proves every piece of the student's own text is marked (O15) |
| A calendar "Yesterday"; picking the warm-up by finish share | K26 | On a Monday the last practice day is Friday, not Sunday; a finish share follows the bell, not the slip, because fixed slips read as finished (S14 fixed 11 of 11) |
| Marking prerequisites done after a failed unlock check | K15 | It would credit skills the student did not show |
| A run-time core toggle, or `?full=1` | K27 | A toggle needs a stored flag across a reload (rule 4); an address key lets a student undo the teacher's choice |

**Owner decisions kept on every page:** decision 1 (the teacher link and word, narrowed on set links), 3 (a worked
example counts as help), 7 (the check-up's start rule, full page), 8 to 11 (no story bar, plots that wait, no exponent
chips). **Reversed on the student page only, with the owner's yes:** 2, 4, 5, 6 and 12, plus the friendly look's sound
default and accent colors, the skill-done moment, Part 2 item 5 and README step 5, Today's session as the one way in,
the five-rung ladder and the coach on the live link (part 6, O1a to O1d and O21).

**Later, not in version 1:** a number-line card for number-only sign sums; an exit code for hosts with no server; help
as a sixth dashboard field; retiring the pills from the full page; a Regents set as a link type; a department view;
words for a parent at home; word cards in home languages beyond Spanish (they need a native speaker).

---

## 6. Open decisions for the owner

**How to answer.** If you accept every recommendation, reply "as recommended". Five questions need your own judgment
more than the rest: O1 (which link students get), O2 (where the class link is hosted), O23 (a first real class before
the student page becomes the default), O-F3-2 (collecting real student work) and O-F1-4 (how CI runs, and what it
costs).

**Why 29 questions, when part 1 says nine changes wait on you.** Nine of the 34 changes cannot reach students without
an answer: K17 (O19), K18 (O1a), K19 (O1b), K20 (O1c), K21 (O20), K23 (O21), K27 (O1, with O1d, O3, O7 and O18), K28
(O10a) and K29 (O10b). The other questions hold back one piece of a change that ships anyway, or the plan around the
changes: hosting, merging, CI and the first class. Each question has one id. "Blocks" says what waits for the answer.
Everything else can be built now with the switch off.

**Questions that gate the student link (K27) and the class link.**

| Id | Question | Options | Recommendation | Blocks |
|---|---|---|---|---|
| O1 | Should the student link open version 1 by default, and through which link? | A: publish the student page as a new link (the student link), and republish the live link from the full page, so it stays today's full app; B: switch the live link itself to the student page, and share the full page as a second link; C: the full page only as your private link; D: no default: the student page only through a teacher's set link | **A**. Nothing changes under the one real teacher who already uses the live link: it stays the full app, and save codes keep loading there. The new student link is the one on the board. The full link stays for tutoring, a class that runs on points, and Regents season | the student page as the default (K27b) |
| O1a | Decision 2 said "one help button: not built". Accept one help button on the student page? | A: yes; the full page keeps today's three; B: yes, and the teacher view also opens hints 4 and 5 (the guided step and the full solution); C: keep decision 2 | **A**. Feel review proposal 4.3 did not stop two sets of hints on one screen, and the extra buttons helped least | the student page as the default (K27); K18 can be built now with the switch off |
| O1b | Four answers about the student page's first screen. 1. Open on an empty sheet, with no planted sample checked on load (this reverses decision 5)? 2. "See how the checker works": a fixed demo (a slip on line 1 of `Solve 2(x + 3) = 14`, never the student's own problem), or this problem's own sample (counted as help; it shows a correct step of the student's own problem on 672 of 1,351 problems)? 3. No sound? 4. No accent colors? | 1, 3 and 4: yes or no. 2: the fixed demo or the problem's own sample | 1 yes; 2 the fixed demo; 3 yes; 4 yes. The full page keeps all four as today. The sample confused 6 students; no student used an accent or asked for sound | the student page as the default (K27) |
| O1c | May the student page's after-solve screen drop "Explain one step" (kept in view by decision 4), the "You finished a skill" moment, the line that says a solve had help, and XP? | A: yes; B: keep "Explain one step" under "Show your teacher"; C: keep today's stack | **A**; revisit B after a real class if a teacher asks for written reasons | the student page as the default (K27) |
| O1d | Three of your earlier choices: off on the student page, kept on the full page? 1. Today's session as the one way in (your November 25 request). 2. Hints 4 and 5, the guided step and the full solution (your October 28 edits). 3. The AI coach, kept on the live link on December 9 | off or keep, for each | Off, off, off. The coach stays on the full page until a quality run of the coach on the student page passes; say "keep the coach" to have it on the student page now | the student page as the default (K27b) |
| O2 | Which hosts carry the class link in version 1? Part 3.5 compares them: who runs each, the paperwork, and what each can show | the class server; a static host; the artifact (claude.ai) | All three, each for its own case: the class server for a class with totals (HTTPS, a named person to run it, and a signed data-privacy agreement); a static host for a class with no paperwork (nothing leaves the device, no totals); the artifact for demos. This review did not price hosting | the teacher page and dashboard going live (K24-K26); a host for the first class if claude.ai drops the link (O23) |
| O3 | How do criteria 3 and 4 count? Criterion 3: taught ideas, or every app word (the labels and names a student reads)? Criterion 4: A, the page's own words above line 1; B, every word, the story included; C, like A, but on a story problem the 19-word lede (the line under the title that says the job) is hidden from the start | Criterion 3: taught ideas give 3 (met); every app word gives about 22 (not met). Criterion 4: A is met in English (43-44 words, sighted) and in Spanish once 2 skills are fixed; B is not met on problem 1 of 485 of 542 English story sets (89%) and of all 542 Spanish ones, before the first Check; C brings English down to 83 of 542 (15%), but on a phone the sentence that says the job leaves the first window | Taught ideas, with app words as a watch number; **A** for criterion 4. The story is the task, and no story is shortened to pass | the idea and calm budgets (K27) |
| O7 | Does the save code leave the student page? | yes / no | Yes; the full page keeps it. On the student page nothing carries across days except the card's "Next time: start at problem n" and the teacher's next link. Today a code carries little anyway: 7 of 8 returning codes showed 0 done skills | the student page as the default (K27) |
| O18 | The project rule: a new student-facing extra gets a feature id and is off on the student page unless you keep it; a change a never-broken rule requires ships on both pages with no id. For example, a new badge is off; a fix that stops a hint giving the answer ships everywhere | yes / no | Yes, with the exception | the rule's paragraph in `CLAUDE.md` and the Copilot copy (K27b) |
| O19 | The card's next-day line | A: "Redo next time: problems 3 and 4" and "Recheck on paper another day: one like problem 2", in problem words; B: Redo only; C: today's Recheck by skill name, plus Redo | **A**. It keeps the October 29 brief's paper recheck and never prints "none yet" | the card's next-day line (K17) |
| O20 | With no link, which problem opens? | A: `Solve 9x + 7 = 25`, problem 1 of "Solve a two-step linear equation"; B: today's opening problem, `Solve 2(x + 3) = 14` (`lin-1`), on an empty sheet; C: `lin-1` with its planted sample checked | **A** (needs O1b) | the opening problem with no link (K21) |
| O21 | When a teacher's set link opens on the full page, does the set also turn off, for that visit, the tree, XP, the save code, "Explain one step" and naming the skills (kept in view by decision 4) and "Save my progress" (decision 6)? | A: a set always opens like the student page; B: the full page keeps itself; C: set links only on the student page | **A**. One behavior, one test section | the student page as the default (K27) |

**Questions that block one piece.**

| Id | Question | Options | Recommendation | Blocks |
|---|---|---|---|---|
| O4 | Show the slip that came up most on each problem on the dashboard, and from how many tries? A try is one count of a problem on the dashboard; the server cannot tell students apart, so in a small class 3 tries can come from one student | yes, from 3 tries; yes, from another number; no | Yes, from 3 tries; add a small-class line to the privacy review | the dashboard's top slip per problem (K26 PR 2) |
| O6 | Keep the teacher word box on student pages, set links included? | keep / cut | Keep it until we know whether the live link passes `?teacher=1` | whether K10 also removes the box (K10) |
| O9 | The class-code limit: 5 new codes an hour from one internet address. A whole school often shares one address (privacy review), so 5 an hour could stop a department on its first morning (inferred) | keep 5; raise the default to about 20 | Keep 5 on an open server; the refusal and the README tell a school's own server how to raise it | the number in the refusal's words (K24, F1-3 C) |
| O10a | When do Explore with pictures, Like terms practice and "Which move comes first?" leave the code? | A: all three now; B: "Which move" now, the other two after one term; C: keep all three | **B**. "Which move" is locked for every new student; the other two are the only places a student works the tile model, and your pilot review is still open | the cut of the three modes (K28) |
| O10b | Which of K29's seven pieces go now? They are the full check-up, the 8 toolbox "tools", skill nicknames, the student "Show coming soon" bar, freeze days, the Quick review and the photo readers | A: the first five now, the Quick review and the photo readers later; B: A plus the Quick review; C: all seven; D: none | **A**. The five teach no math, and two of them say untrue things; the panel could not test the other two | the cuts (K29) |
| O11 | A decimal written with a comma (`x = 2,75`) | a: only the Spanish page reads it as a decimal; b: read it as a decimal when it equals the one answer; c: unreadable, "Write 2,75 as 2.75, with a point." | **c**, and keep `2,750` as 2750. It never gives a wrong verdict and never says whether the number is right | the comma piece of K04; criterion 10's last known family |
| O12 | Where does the mark sit when a "same to both sides" move is done on one side only? For example, `3x = 12` → `x = 12`: the 3 was taken off the left side only | a: the side left as it was (here, the 12); b: today's mixed marks; c: the page moves the mark by the slip's name | **a**. It points at what the student must still do | one mark rule (K14 PR 2) |
| O13 | A worked example on "no solution" and "all real numbers" problems | 1: an example of the opposite kind (a no-solution example on an all-real-numbers problem, and the reverse), from which a student can read the answer; 2: a balanced pair, one of each kind (an engine change and one sentence added to rule 2); 3: none | **3** for version 1; later 2, never 1 | nothing: version 1 ships 3 either way (K07) |
| O14 | Teacher notes and Map review behind the teacher link or word, and the teacher view not remembered in the browser | A: both; B: lock both, keep remembering; C: keep both open; D: as today | **A**. It costs no student anything (0 of 25 used them to learn) and rule 4 tightens | the lock and the teacher view's memory (K10) |
| O15 | Tell anyone a browser translator can be used? | A: no line; B: one line for teachers; C: one line for students | **B**, and only after a browser check proves the student's own text is marked so a translator leaves it alone | that line only |
| O16 | Ship the new and rewritten Spanish (about 20 changes, not only K12) before a Spanish-speaking teacher reads it? | A: ship, with one batched read before the first class with a Spanish-reading student; B: wait for the read | **A**. The Spanish word for "slip" is decided later (November item 284) | merging the Spanish word fixes (K12a) |
| O17 | K15 holds three rule changes, all on the full page (the student page has no check-ups and no Regents practice). 1. The unlock check: a missed prerequisite gets one more question on that skill, and the skill opens only when that answer is right (today one miss anywhere still opens it, in all 121 locked skills). 2. Regents practice shows "First try" beside "After your fixes" (today it shows only the best check after any hints). 3. A one-line chain like `a = b = c` counts as shown work (today it earns less than the same lines split, on 44 of 44 such items) | A: all three; B: 1 and 2 now, 3 with the other open Regents credit items (November items 270 and 271); C: 1 only; D: none | **A** (or B to settle Regents credit in one pass) | the unlock pass mark and Regents credit (K15) |
| O22 | How should the build plan be merged? | A: in phase stacks: each pull request its own branch and description, the full check on each stack's top, as in the November and December reviews (like them, this departs from the project rule to wait for each merge); B: one pull request at a time, each waiting for its merge (about 5 to 7 weeks of merges alone, inferred) | **A** | the calendar only |
| O23 | Hold the first real class on a teacher's link before the student page becomes the default (K27)? This is "road B" of part 4: the teacher's link turns version 1 on for that visit, and a student with no link still gets today's full app | A: yes, on the live link if measure 1 shows a link reaches the app, else on a host (O2); B: wait for K27 ("road A") | **A** if a link reaches the app | when the first real class can run (measure 5) |
| O-F1a | After a finished Today's session (full page), what does the session box do? (November item 257) | a: change the session's numbers so a session can finish its own skill (a done-rule change); b: say it is done, with one quiet "Another session"; c: as today, the same session offered again at once | **b**. Words and flow only; no number changes | the full page's session box (F1-1) |
| O-F1-4 | When CI (the automatic test run on GitHub) is turned back on, how does it run? It has not run since December 9 (a billing stop), and two runs already hit the 45-minute limit | A: three parts at once (Node tests, full page, student page), each with the 45-minute limit; a newer push cancels a pull request's older run, never on main; a 5-minute limit on a setup step that sometimes stalls. About 60-78 billed minutes a run on a slow runner once K27b lands, 3-5 more than one job. B: one job with a 75-minute limit; a pull request waits 56-75 minutes on a slow runner. C: trim only; still about 48-62 minutes, over 45 | **A**. The cancel alone would have saved about 517 of December 8's 1,957 billed minutes. December used about 2,100 billed minutes by December 8, past the 2,000 a month that GitHub's Free plan includes for a private repository (which plan this repository is on is not known). Check the price per minute against your plan | turning CI back on (F1-4b) |
| O-F3-2 | Two answers about real student work for checking the checker. 1. May the tryout collect it: (a) a paper copy-down of disputed lines and "Other or unclear" slips, (b) a paper exit slip, (c) about 100 problems typed by an adult with no names, each only with the district's written OK? 2. Where do the typed entries live: in this repository while it is private (kept in its history for good, so making it public later would publish them, inferred), in a folder outside it (only counts committed), or nowhere? | 1: yes or no for (a), (b) and (c). 2: this repository, a folder outside it, or none | 1: yes to all three, with the district's written OK first; ask the district whether it treats the tryout as research. 2: this repository while it is private (it is today); a folder outside it if the repository may become public | real-work checks (F3-2 PR 2, measure 6) |

**Later, after one term:** O5 (help as a sixth dashboard field: not in version 1), O8 (cut the game layer and naming,
or keep them behind the switch), O-F1b (should the save code carry half-done work; decide with O8).

**Confirm in the PR, not blocking** (each default keeps today): K06's three (the error type of "Divided in the other
order"; dropping a proposed mistake only where the detector fires; renamed slips counted as conceptual on Regents
shown work); K14's list of 32 lone-sign marks on final answers; K12's hand checks of a browser translator.

**What to measure first** (in this order, with who runs each and about how long):
1. Does claude.ai pass a query or a hash into the artifact? This picks the road (O23). The owner can try it today, in a
   few minutes (inferred): open the live link with `?lang=es` added, then with `#map` added. Today's app reads both, so
   if the page opens in Spanish, or on the Skill tree tab, that part of the address arrives. (The teacher-flow map saw
   both arrive in the helper, which is not claude.ai.)
2. Does the class host compress the page? On a slow phone profile, Check works after 5.8 to 7.6 s on a host that
   compresses and after 17.0 to 17.9 s on one that does not (the prototype, timed later on a quiet machine: 7.3 s
   and 18.4 s, part 10.1). K11 measures each candidate host and records it in
   `docs/page-size.md`. If none compresses, consider K27c.
3. Print and Copy inside the artifact's frame and on managed Chromebooks (K17). A teacher on a school Chromebook, a few
   minutes, once K17 is built.
4. A real screen reader on the end screen. A person with NVDA and VoiceOver runs `docs/screen-reader-checklist.md`, a
   30-minute script nobody has run yet.
5. One real class period on the student link: time to first Check, quits, "would you use it again?", and "What is this
   app for?" asked of a few students (F3-2). One teacher and the owner, one class period.
6. About 100 teacher-marked problems of real work through `test/real/` (F3-2, measure 6), for criteria 2 and 10. An
   adult types them with no names, after the district's OK (O-F3-2); the time it takes was not measured.

---

## 7. Method

Main was at `e4fff63` for every run. The working files stay in `.simplify-work/` in the owner's working copy, left out
of git. The proof track, which built a version 1 prototype and measured it against today's app, has its own method in
10.2. The question ids follow the critic's renumbering (critic G1-2), with O22 and O23 from G2-4 and the O-F ids from
the follow-up changes F1-1, F1-4 and F3-2.

**Workflow A: evidence** (Workflow A evidence files).
- **8 fact agents** wrote the inventories and censuses: practice, tree, flows and edges inventories (353 feature rows
  in all), a screen census (controls and words on 21 work screens and more, at 390 and 1366 px), an idea census (91
  ideas), a code audit, and a research file (10 findings with sources).
- **12 reviewer walkthroughs** (R01 to R12): five students (a new phone student, a returning student, a strong Regents
  student, a Spanish speaker, a screen-reader user), four teachers (preparing a lesson, running a 42-minute class, the
  hand-off, an IEP co-teacher), a skeptical peer, a department head and a parent.
- **25 simulated students** (S01 to S25), each on two visits (50 visits), each with a written profile: a slip family,
  a reading level, a language, a device or an access need.
- **A panel analyst** read every report and ran **12 reproductions** (RP01 to RP12) of the findings that most needed
  checking. Its report holds the funnel, criterion 2, the checker issues A1 to E19, the quits, the blocked students,
  the ranked confusions, the features used and unused, and the help that worked.
- The helper drove the live build (`dist/algebra-step-checker.html`, like the artifact host). It saved 11,952
  screenshots in 157 sessions across both workflows, 10,082 of them from the students, walkthroughs and reproductions.
  There were 0 page errors in all 50 student visits.

**Workflow B: decisions** (Workflow B evidence files).
- **Verification**: three maps. A trust census reproduced every checker issue in Node or on the page and measured its
  size in the bank of 1,351 problems. A core-mode map built one switch in a scratch copy (32 edits, 0 page errors). A
  teacher-flow map tried link keys on the live build and read the server.
- **11 judges** (C1 to C11), one per criterion, each with a verdict, root causes and proposals.
- **4 designs** (bare core, teacher flow, evidence first, student panel) and **2 scorers** (the students' view and the
  teachers' view). The student-panel design won 97 of 110, the teacher-flow design 95.
- **The synthesizer** merged the winner with 16 grafts from the others, settled 18 conflicts, placed all 353 inventory
  rows in five lists (checked by a script) and broke the result into 30 changes.
- **3 skeptics per change** (a defender, an auditor and a rules guard: 102 reports) and **a resolver per change** (34
  resolved changes), each with a status, an amended final text, its code, tests and docs, and any owner question.
- **3 completeness rounds** compared every finding of Workflow A with the resolved changes. They raised 12 gaps: 4
  became new changes (F1-1, F1-3, F1-4, F3-2) and 8 corrected the spec and the changes.
- **Read-only.** No agent changed a project file, built the page or committed. Checks ran as read-only Node against the
  modules and through the helper.

---

## 8. The limits of simulated students

From the panel report §9, kept short.

- **One model, many masks.** All 25 students and the 12 reproduction testers are the same AI model playing written
  personas. They may read more carefully, or more strategically, than real 14-year-olds.
- **Mistakes on cue.** Each persona typed its own mistake whenever a problem touched it. Real students err less
  consistently and make slips nobody planned. The naming rates describe these personas' slip families, not a real
  class.
- **Self-reported numbers.** Seconds are the personas' own estimates. Frustration and "would I come back" are
  role-played feelings.
- **The helper is not a hand.** It reads text, numbered controls and screenshots. Its own artifacts (stale control
  numbers, grid taps at the center, a 300-character screen-reader capture, both visits on one date, no cache) were left
  out of the counts.
- **No real screen reader, no real slow phone.** The slow profile is an emulation, and whether the artifact host
  compresses the page is unknown.
- **AI coach off.** A live coach could change the words of some hints. It would not change the verdicts, slip names,
  menus, examples, pictures, the restart line or the card.
- **No real teacher or class.** "The bell rang" and "the phone was taken" are persona fiction. No teacher read the
  card.
- **A stressed, chosen panel.** All 25 are struggling students picked to cover needs. Its percentages describe this
  panel only.
- **The personas knew the review** and its 11 criteria.
- **One run each.** Workflow A has no variance estimate. The proof track ran today's app a second time (control), a
  single measure of the noise (part 10.2).

The firmest findings are the ones a script, an engine call or many runs confirm: the story flag, the Enter copy (34
sessions), the hint-2 leak, the unlock pass after a miss, the slow load, and "0 done skills" after loading a code.
That is why part 6 ends with real measures.

---

## 9. Screenshots

All are from the live build at `e4fff63` unless marked "probe". Quotes in captions come from simulated students. Shot
22 is cropped to the table.

**The first screen and the page around it**

![The first screen on a 390 px phone](review-2026-12-simplify/01-first-screen-390.png)

*Shot 01. The first screen at 390 px: the biggest button starts an integers session, an optional check-up follows, and
the sheet is below the fold.*

![The first screen at 1366 px](review-2026-12-simplify/02-first-screen-1366.png)

*Shot 02. The same at 1366 px: 8 controls in view, "Check my work" not in the window.*

![The whole first page at 1366 px](review-2026-12-simplify/03-first-page-whole-1366.jpg)

*Shot 03. The whole first page: the planted sample is already checked on load, with "Look again", a picture card and
three help buttons ("What's next?", "See an example", "I'd like a hint") before the student types anything.*

**Trust**

![Enter copies the line above](review-2026-12-simplify/04-copy-down-glued-lines.png)

*Shot 04. Enter starts each new line as a copy of the line above; the typing is glued on: "2x + 6 = 142x = 8".*

![The glued line flagged as a slip](review-2026-12-simplify/05-copy-down-flagged-as-slip.png)

*Shot 05. The glued line 2 (above the crop) is named a slip with doing the same thing to both sides; line 3 shows the
glue again: "2x − 3 = 92x = 6x = 3" (R09).*

![A story line flagged](review-2026-12-simplify/06-story-line-flagged.png)

*Shot 06. The temperature story: `x = -8 + 10`, written as the grey text asks, is flagged "doesn't match the story yet";
line 2 shows the Enter glue too.*

![Hint 2 states the answer](review-2026-12-simplify/09-hint-2-states-the-answer.png)

*Shot 09. On (8x⁴) ÷ (4x⁴), hint 2 says "line 1 comes out to 2", which is the answer (RP03).*

![Every step checks out on a no-solution problem](review-2026-12-simplify/14-checks-out-on-no-solution.png)

*Shot 14. "Every step checks out" as the heading of a no-solution problem whose last line was 12 = 3, above the crop
(S02, visit 2).*

![A decimal comma flagged](review-2026-12-simplify/26-decimal-comma-flagged.png)

*Shot 26. A Spanish-schooled student's correct `x = 2,75` gets "Mira otra vez" (R04).*

**Help**

![Three help buttons and a picture](review-2026-12-simplify/07-three-help-doors.png)

*Shot 07. One flagged line: "What's next?" and "See an example" beside Check, a balance picture, and "I'd like a hint"
in the coach box.*

![Two help ladders on a phone](review-2026-12-simplify/08-two-help-ladders-390.png)

*Shot 08. Two ladders at once on a phone: the coach's "I'd like a hint" (5 dots) and, under it, "What's next?" at "Help
1 of 4" (R01).*

![The restart line on 0x = −9](review-2026-12-simplify/10-restart-line-on-0x.png)

*Shot 10. After following hint 4 into `x = −9/0`: "This is a new slip, so the hints start again", under a level balance
drawn for 0·x and −9 (S19, a quit).*

![Look in your notes](review-2026-12-simplify/11-look-in-your-notes.png)

*Shot 11. Hint 3 with the AI coach off: "Look in your notes for a worked example… or ask your teacher". "I'm at home. I
quit." (S19, simulated student).*

**After a solve**

![The after-solve stack at 1366 px](review-2026-12-simplify/12-after-solve-stack-1366.jpg)

*Shot 12. After one solve: "See what you found", streak and XP, "Which skills did you use?", "Explain one step", a
worked example, "What you just practiced" and "Open it on your tree" under the verdict.*

![The after-solve stack at 200% zoom](review-2026-12-simplify/13-after-solve-at-200-percent.png)

*Shot 13. At 200% zoom the streak, XP and naming boxes fill the window under the verdict; "Next problem" is three
scrolls further down (S11).*

![A probe of a calm after-solve screen](review-2026-12-simplify/30-probe-calm-after-solve-1366.png)

*Shot 30 (probe). Judge C4's probe of a calm after-solve screen on a scratch copy: the verdict, one line, "Next
problem" and "Show your teacher". Not version 1 itself.*

**The skill tree and the next day**

![The Skill tree tab](review-2026-12-simplify/15-skill-tree-tab-1366.jpg)

*Shot 15. The Skill tree tab's first page: check-up, session, search, the world map with locked missions, the rocket, XP,
streak, freeze days, a quest and the save code.*

![Locked after a solve](review-2026-12-simplify/16-locked-after-a-solve.png)

*Shot 16. A skill the student had just solved 3 of 3 on their own shows "Locked" with "Unlock with a quick check"
(S03; the 3 solves are from S03's report, not in the shot).*

![Zero done skills after a save code](review-2026-12-simplify/17-save-code-zero-done.png)

*Shot 17. A returning student types yesterday's code: "Welcome back. Your tree is loaded with 0 done skills." (S02).*

**The teacher**

![The card says prerequisite gap](review-2026-12-simplify/18-card-prerequisite-gap.png)

*Shot 18. One slip, fixed with no hint, then "Needs you most … a prerequisite gap" on the card (judge C10's run).*

![The card says rapid hint clicks](review-2026-12-simplify/19-card-rapid-hint-clicks.png)

*Shot 19. "Needs you most: Add and subtract integers. Why: rapid hint clicks", after a session the student finished (S21).*

![The card in a Spanish session](review-2026-12-simplify/20-card-other-or-unclear.png)

*Shot 20. Dividing in the other order is never named: the card says "Other or unclear (1; fixed alone 0)" three times,
in English on a Spanish page (RP05).*

![The dashboard with a localhost link](review-2026-12-simplify/21-dashboard-localhost-link.png)

*Shot 21. The class dashboard: the student link is `http://127.0.0.1:…`, which opens only on the teacher's computer;
only "Last 7 days", "Last 30 days" and Refresh.*

![The dashboard with a raw problem id](review-2026-12-simplify/22-dashboard-raw-ids.png)

*Shot 22. A pool problem appears as its raw id, "pool-found-integer-add-sub-1" (cropped).*

![The teacher view left on](review-2026-12-simplify/23-teacher-view-left-on.png)

*Shot 23. The teacher view, left on after the teacher walked away, shows the next problem's answer (R07).*

**Loading and access**

![Blank screen at 1 s](review-2026-12-simplify/24-slow-load-1s-blank.png)

*Shot 24. A slow phone profile at 1 s: a blank screen with no words or spinner (RP10). The helper hands over the file
at once; on a host that streams the page, the frame shows at 1.0 to 2.1 s (K11).*

![The frame at 18 s](review-2026-12-simplify/25-slow-load-18s-frame.png)

*Shot 25. The same load at 18 s: a greyed frame and "AI coach: connecting…"; the page is not yet usable.*

**What already works, and a probe of the calm first screen**

![The slip name and the number line](review-2026-12-simplify/27-works-slip-name-and-number-line.png)

*Shot 27. A slip named in one sentence with a number line of the problem's own terms, here under a color-blindness
filter: status shows with icons and words. "The number line saved me." (S12, simulated student).*

![Hint 2 that gives an action](review-2026-12-simplify/28-works-hint-2-action.png)

*Shot 28. Hint 2 gives an action: "Write out what you added or subtracted on both sides." "I saw it… I got the next one
by myself." (S23, simulated student).*

![A probe of the calm first screen](review-2026-12-simplify/29-probe-calm-first-screen-390.png)

*Shot 29 (probe). Judge C4's probe of a calm first screen at 390 px on a scratch copy: the problem, line 1 and "Check
my work" in the first window. Not version 1 itself (it names the picker "Pick a problem", where version 1 says "Pick
what to practice").*

---

## 10. Proof: version 1 built and measured

Version 1 was built as a working prototype and measured against today's app with the same scripts and simulated
students (AI agents playing personas, part 8). A source below names a file in `.simplify-work/raw/c/`.

### 10.1 What was built

- **Where.** Branch `proto/v1` at commit `db07bad`, made from main `e4fff63` in the owner's working copy; not pushed,
  no pull request. Four builders (screens, teacher side, hints, engine) were merged in that order; two survival reviews
  then found 15 problems (one of them by both), 14 fixed and 1 (the help button leaving the window) in part
  (`merge/merge.md`, `fix.md`).
- **What.** K01 to K29, some in part. Not built: K04's decimal comma (it waits for O11), K12b, K13's browser trust
  check, K15 parts 3 to 5, the docs; K30 and the F changes are not in it (inferred from the merge log). Owner questions
  took the recommended answer: K10 A, K17's next-day A, K26's top slip from 3 tries, `unlock.confirmPrereq` off.
- **The switch.** One `core` switch in `src/look-config.js` with 32 feature ids: tree, game, session, checkup,
  full-checkup, unlock, savecode, review, regents, find, naming, explain, which, path, explore, whats-next, see-example,
  sample-on-load, warmup, rungs-4-5, found, skill-moment, balance-auto, idle-offers, sound, accents, ai, photo,
  other-ways, topic-pills, copy-line and solve-kind. Every feature reads one helper, `featureOn`. One commit builds two
  pages one line apart: the student page (`dist/standalone.html`, core on) and the full page (`dist/full.html`, core
  off). 0 lines of feature code were deleted (M5, verified).
- **Tests** (on the builders' machine; no CI ran, since nothing was pushed): all 46 Node test files pass
  (`node test/all.js`, on the merged code; after the survival fixes the files they touch were run again);
  `test/core.js` 4,082 checks, with a 38-row switch matrix; the browser run 4,490 of 4,490 on the full page;
  `test/steps.js` 262,668; `test/trust.js` 13,247, with 1 known row left (the decimal comma).
- **Size.** The page grew 6.6%: 3,012.5 to 3,210.3 KB raw, and 973.6 to 1,026.4 KB compressed (5.4%). `src/app.js`
  is 58% of the growth. The student page is no smaller than the full page: a switch at run time saves 0 bytes (M5,
  verified).
- **Load time** (`measure/load-time.md`: one sitting on a quiet machine, 5 cold loads each, a slow phone profile at
  1.6 Mbps with the processor slowed 4 times). Neither app meets the 3 s target. Version 1 shows its frame sooner and
  is ready a little later on a plain host.

| Slow phone profile | Today's app | Version 1 |
|---|---|---|
| Check works, host compresses the page | 7.2 s | 7.3 s |
| Check works, plain host | 17.6 s | 18.4 s |
| The page frame on screen | 1.2-1.7 s | 0.6 s |

![Version 1's first screen on a 390 px phone](review-2026-12-simplify/31-v1-first-screen-390.png)

*Shot 31 (prototype). Version 1's first screen at 390 x 844 with no link: the problem, line 1, "Check my work" and
"I'd like a hint" in the first window, 5 controls (measure M1).*

![Version 1 opened from a teacher's set link at 1366 px](review-2026-12-simplify/32-v1-set-link-1366.png)

*Shot 32 (prototype). A teacher's set link at 1366 x 768: "Problem 1 of 4 from your teacher", the cursor in line 1.
Its grey text ("like 5x + 2 = 17") does not fit this problem (M1, new problem 5).*

### 10.2 How it was measured

- **Read only.** Both checkouts (main `e4fff63`, `db07bad`) were only read. The AI coach was off in every run.
- **Six measures, each checked by a verifier.** M1 the screens (criteria 1, 4 and 5), M2 the ideas (3), M3 trust (10,
  and the engine side of 2), M4 the teacher side (8 and 9), M5 the code and the page size (11), M6 access (7). Each
  measure ran one script on both apps. Each verifier re-ran it, wrote probes of its own and widened the sample (for
  example 26 problems where M1 used one). A verifier's correction always wins. Load time was timed apart.
- **The 25-student panel on three arms**, two visits each, 50 visits an arm. **A** is today's app, the original
  evidence run. **Control** is today's app again with the same prompts, to show the noise between two runs of one app.
  **Version 1** is the prototype: 21 of 25 students opened a teacher's link to their own topic ("Open the link and do
  the problems") and 4 the plain page. In A and control everyone started on the start page.
- **12 reviewer walkthroughs** (R01 to R12, the personas of part 7) on version 1. They have no control run, so their
  counts are not tested against noise.
- **Reproductions.** The issue counter grouped 261 student confusions and 166 reviewer findings into 74 families and
  marked 57 to reproduce. 10 were re-run on both apps: V1-01 to V1-08, V1-38 and V1-53.
- **"Beyond noise".** Version 1 is better or worse only when its gap from A and its gap from control are both larger
  than the gap between A and control, in the same direction. Otherwise it is "within noise". For the mistake rates a
  paired bootstrap by student and a re-weighting to control's slip mix were run too. A skeptic re-counted the headlines
  from the raw logs; its corrections are used here (`compare/panel-comparison.md` §0).

### 10.3 The headline numbers

Rates, not raw counts: version 1 students typed more slips and solved more problems because the links sent them to
their own gap topic, in sets of 9 to 15 problems. Sources: `compare/panel-comparison.md` §2 (skeptic-corrected); the
screen rows `measure/M1.md` with `M1-verify.md`.

| Metric | Today's app (A) | Today's app repeated (control) | Version 1 | Beyond noise? |
|---|---:|---:|---:|---|
| First Check within 30 s, visit 1 | 0 of 25 | 0 | 5 | better |
| First Check within 60 s, visit 1 | 7 | 8 | 15 | better |
| Median first Check, visit 1 | 82 s | 109 s | 52 s | better |
| Solve rate (solved / attempted) | 95.3% | 93.5% | 94.3% | within noise |
| Visits ended done | 72% | 62% | 62% | within noise |
| Visits ended in a quit from confusion | 14% | 24% | 16% | within noise |
| Visits ended in a quit on patience | 12% | 14% | 18% | **worse** |
| Visits at frustration 4 or 5 | 60% | 68% | 46% | better |
| App confusions per visit | 7.14 | 6.84 | 5.22 | better |
| Slips named right (broad) | 71.8% | 73.5% | 85.0% | within noise, paired and on control's slip mix (78.3%) |
| Slips named by their own name | 50.0% | 49.7% | 74.7% | better (67.1% on control's slip mix) |
| Fixed after 2 hints or fewer, answer never shown | 84.5% | 80.3% | 88.4% | within noise (79.0% on control's slip mix) |
| Slips named wrongly, per 100 | 14.1 | 8.8 | 6.4 | within noise |
| Would come back (yes, or yes if assigned) | 56% | 52% | 76% | better |
| Embarrassed students | 10 | 6 | 7 | within noise |
| **Screens** (M1, verified: one script on both apps, so no noise band) | | | | |
| Controls on the first screen | 8 | – | 5 | – |
| Words above line 1 on the first screen, English / Spanish | 141 / 152 | – | 47 / 52 (43 / 48 without the skip link) | – |
| Line 1 and Check in the first window (390 x 844 and 1366 x 768) | no | – | yes | – |
| Taps to a Check of one's own line, 1366 / 390 | 3 + 1 scroll / 3 + 1 scroll | – | 1 / 2 (2 / 2 in a frame) | – |
| Tab presses from the top to Check, 1366 / 390 | 18 / 26 | – | 5 / 5 | – |
| Help buttons in view after a flagged Check (lin-1, 1366 px) | 3 | – | 1 | – |
| After a solve, verdict to footer: controls / words | 8-13 / 113-155 | – | 2 / 26-52 | – |

### 10.4 What the teacher link explains, and what the calmer page explains

21 of the 25 version 1 students came in by a teacher's link, so some changes come from the link and not from the page
(`compare/panel-comparison.md` §5).

- **The link chose the problems.** It decided which slips were typed: S11, S13, S21 and S24 met their gap only in
  version 1. So the fixed-rate gain goes away on control's slip mix. No version 1 student met the integer stories that
  flagged correct lines in A and control, and the links put integer slips inside equations, which showed the misname in
  (d). The links likely explain the "hard 3 times … ask your teacher" nudge reaching 14 students (2 and 4 before) and
  most of the extra patience quits (inferred).
- **The page made the start faster, the names better and the screens quieter.** The 4 students with no link also
  checked sooner than in both runs of today's app: 108 s against 187 and 158, 39 against 75 and 58, 112 against 328 and
  363, 27 against 55 and 55. Version 1 opens on problem 1 with the cursor in line 1, with or without a link. The engine
  fixes raised "named by its own name" for those 4 too: 58%, against 45% and 42%. Most of the confusions that went
  away are page features: the Enter copy, the stack after a solve, the done rule, three help buttons (inferred split).
- **Both** caused S05's 0 solves: ten division problems in a row (the link) and the regression in (b) (the page).
  **Neither** moved the endings, frustration 5, or the fix rate of the same slips.

### 10.5 Problems found, most serious first

"Reproduced" means re-run on both apps (`compare/repro/`). Every other item is the issue counter's reading
(`compare/issues.md`) or a measure's finding, and its fix is inferred.

**(a) Rule 2 broken by a picture (pre-existing, high: fix first).** At a hint rung, the algebra-tiles picture draws one
group of unit tiles whose count is the answer on 44 problems, the same on today's app and on both version 1 pages. On
21 of them the number is written nowhere on the sheet. Example: `pool-linf-slope-points-1`; after `(16 − 4)/(6 − 3)` and
`12/3`, the second help press draws 4 unit tiles, and the answer is 4. Who: the M3 verifier's sweep of 728 states (M3
found 31, because it never tested two correct lines); no simulated student reported it. Smallest fix (inferred): run
the leak guard on a picture's tile counts, refuse the tiles when a group's signed count equals the answer, and test
every correct-prefix state. Source: `measure/M3-verify.md` rows 1 and 1b. **Fixed after the proof** on main's draft
pull request #138 (`fix-tiles-answer-leak`), merged into `proto/v1`: tiles and term groups draw a number only as written,
and `test/visuals.js` sweeps every bank and pool problem's correct states against its answer. The page's own second
lock (the leak guard on a picture's words, `nextPictureOf`, and on a worked example's picture, `exampleCard`) now also
runs on an empty sheet, against the problem read from its text (`sheetProblem()`; before, it ran only after a Check).

**(b) The one regression: the help ends with no worked example (V1-05, with the matching part of V1-03; reproduced).**
When "What's next?" cannot plan the line (`x = 18/9`, a graph story, an empty quadratic sheet), the one help ladder
collapses to "Hint 1 of 1" with no worked example, and the help button goes away. With no slip yet, or a slip with no
name, the button shows the move's template example without K07's check ("Solve 5(x + 4) = 40" for Simplify 6(x + 2)).
Who: S05 (three presses on the empty rung, quit both visits, solved 0 problems, against 8 and 3 in A and 8 and 8 in
control), S15 (a graph); off-skill examples for S03, S04, S16, S21, S25 and R12. Cause: ladders B and A′ take their
example only from the planner's move template, where the spec says K07's shared choice, examples file first. Today's
app showed a fitting example on the same screens. Smallest fix: in `coreNextPress` and `doorRungs`, fill the last rung
from `exampleFor(attemptSkills())`, then `templateExample`, as `builtInHint(3)` already does, also when the plan is not
ok. Separately (pre-existing): `statementPlan` should return `simplify-number` for a lone fraction such as 18/9.
**Fixed after the proof** (`doorExample` in `src/app.js`): ladders A′ and B end on K07's shared choice, also when the plan
is not ok, so the four cases above end on a fitting example (lin-two-step's, a graph's, completing the square's, and
Simplify 3(2x − 4)); `test/core.js` (`CORE_ONLY=flows`) checks them in English and Spanish at 1366 and 390 px. The
pre-existing part is fixed too: `statementPlan` names `simplify-number` for a lone letter over a fraction not in lowest
terms, so on `x = 18/9` rung 1 says "Simplify a number" and the example works an equation to a fraction and simplifies
it (Solve 3x = 12: x = 12/3, x = 3); when rung 1 names a move, an example that shows that move comes first. An empty
sheet the plan can't read says "the first move for this problem", never "this line" (`CORE_ONLY=fixer`).

**(c) Wrong verdicts still there (pre-existing).** On a quadratic story that says to decide which value makes sense,
the correct final choice is flagged ("keeping both solutions", "the ± after a square root"). It happens on all 19 such
stories in both apps; hint 2 then says "Write ± to keep both", and the problem finishes only once the student deletes
the right answer. Who: S25 (3 lines), R03 (rated it blocks); V1-07, reproduced. Smallest fix: mark each such story with
its rule, pass it through `checkOpts()`, skip the roots it rules out, with a failing `test/cases.js` case first. The
decimal comma (O11, not built): `0,5x = 2,5` is not readable, and the advice sends the student away from a correct
step (R04, rated it blocks). Of 60 comma answers, 4 are flagged and 28 unreadable, the same on both apps (M3).
Smallest fix: build O11 (recommended: say "Write 2,75 as 2.75, with a point.").

**(d) A slip named wrongly (V1-04, reproduced, pre-existing).** An arithmetic slip inside an equation is named "moving
a term over". S01 wrote `x = −3 + 6`, then `x = −9`, and quit both visits; S23, R02 and R08 met it too. 13 of version
1's 15 misnames are this one. Today's engine gives the same tag; the links put more integer slips inside equations.
Smallest fix: in `mistakeRules`, drop a move-term match that holds only by the solution set when one side is unchanged
and the other is just a number, and tag it arithmetic. A smaller relative, not reproduced: the inequality-flip name
fires after dividing by a positive number (V1-51; S13, R11).

**(e) In a frame, as on claude.ai.** Line 1 gets the focus on load only when the page is the top frame. In a frame a
first Check takes 2 taps at 1366, and at 200% zoom Check sits below the window (M1 and M6 verifiers). Inside a frame,
the student page's "Make a link for my class" makes no link and, for a set, promises steps it does not show. Print
and Copy on the card depend on the frame's permissions (M4). 7 reviewers met line 1 with no focus on a class link or a
phone (V1-62). Smallest fix (inferred): measure claude.ai first (part 6, measures 1 and 3); then focus line 1 in a
frame where the host allows it, and show the link as text to copy when the clipboard is blocked.

**(f) On a 390 px phone the help button leaves the window.** After a flagged Check, no help button is in the window on
8 of 26 problems (today's app shows one on 26 of 26). After hints 1 and 2 on a slip with a picture, the button is above
the window on 15 of 15 such problems, at both widths. Cause: K18 put the one button beside Check, above the verdict
and the picture, and the page scrolls the verdict into view; the partial fix (`doorIntoView`) does not reach these
cases. Who: M1 and its verifier; 3 students and 5 reviewers (V1-29). Smallest fix: repeat the button under the newest
hint, or move the focus to it (the owner's call from K18). Source: `measure/M1-verify.md` corrections 1 and 2,
`merge/fix.md` item 5. **Fixed after the proof, the first way** (the owner can still pick the other): a copy of the door
sits under the newest rung (`#door-again`), with the door's own words and count; it shows while the door's row is out of
the window and stays out of sight until the keyboard reaches it while that row is in view, so the window holds one door
and one Tab past the newest hint reaches it. On a phone the math keys step aside on Check and come back when a line
takes the focus; on a graph problem Check and the door sit right under the lines, over the grid (`CORE_ONLY=fixer`).

**(g) Patience quits rose: 9 visits, against 6 and 7.** 5 of the 9 follow the longer linked sets with no "you
finished" line: S02, S10 (both visits), S11 and S13 (inferred). After the last problem, "Next problem" goes back to
problem 1 (V1-17, 10 students). Smallest fix: a "You finished the set" line with "Finish for today" after n of n. By
design, not a fix: S20 stopped with "nothing to earn".

**(h) Not yet done.** The teacher guides were not rewritten: they grew from 2,527 to 2,731 words, and the README and
`docs/for-teachers.md` still describe the old app (M4; V1-60, 10 reviewers). The O18 project rule is not written in
`CLAUDE.md` or the Copilot copy. `CLAUDE.md` rule 4 still says the teacher-view toggle is stored, and version 1 stores
nothing (M5). The switch-matrix test turns nothing on in 15 of its 30 keep-one rows (12 of the 32 ids are on in no core
row), has no row that turns one id off alone, and one dependency between ids (`topic-pills`) is not declared (M5,
verified; M5's own 67-row matrix showed 0 page errors). Smallest fix: one docs pull request; the O18 paragraph and rule
4's new wording once the owner agrees; matrix rows that keep each id with its needs, and one off-alone row per id.
**Matrix fixed after the proof:** each id kept with its needs (every such row turns its id on), each id off alone, all
off, and `other-ways` declared as needing `topic-pills` (`test/core.js`, `CORE_ONLY=matrix`).

### 10.6 Which criteria are met as measured

Met: 4 (the page's own words), and 2 as counted. Partly: 3, 5, 8, 9 and 11. Not met: 1, 6, 7 and 10. Not measured: a
real class, real student work, and whether claude.ai passes a link.

### 10.7 Limits

- **Simulated students.** One model played every persona in every arm, and the personas knew the review. Seconds are
  their own estimates. They planted their own slips, so a named slip turned into a fix 87-93% of the time in every
  arm. Real students may do that less, and version 1's learning gain runs through that step (inferred).
- **One run.** Each arm ran once, so A against control is a single measure of noise. With 25 students, endings cannot
  show an effect smaller than about a third of the visits. The link is tied to version 1: only 4 came in without one.
- **Reproduction.** Only 10 of the 57 families marked for reproduction were re-run on both apps, to save cost. The
  others rest on the issue counter's reading. The walkthroughs have no control run.
- **The harness incident** (S01's text typed into S04's session) changed no counted number: every S04 number comes
  from a clean restart. A second, smaller one (S15's note in S19's session) is already taken out of S19's numbers.
- **Stand-ins.** An iframe stood in for claude.ai's frame, a test host for a school's class server and an emulated
  profile for a slow phone; no real screen reader ran. About ten agents shared the machine, so no wall-clock time
  counts as a number except the load-time run, done on a quiet machine.

### 10.8 What the owner decides next

1. **Push `proto/v1` and open it as pull requests, or not.** It is one merged branch from four builders, not part 4's
   reviewed pull requests. A: push it as a reference and land the work as part 4's stacks, (a) and (b) fixed first;
   B: open it as it is, in a few large pull requests; C: keep it local and build again from part 4. Recommendation
   (inferred): **A**, which keeps the measured code and the merge plan of O22.
2. **The open decisions that matter most now.**
   - **O2** (where the class link is hosted). On a test class server the teacher side works as planned. Inside a frame
     the link maker makes no link and Print and Copy are uncertain, so claude.ai looks weaker for a class than predicted
     (inferred until measure 1).
   - **O4** (the top slip per problem, from 3 tries). Built at 3. In a test class of 4 it never showed.
   - **O7** (the save code leaves the student page). Built that way. The next day the set restarts at problem 1, which
     23 of 25 students met (V1-11).
   - **O11** (the decimal comma). The last known wrong-verdict family that version 1 left as it was.
   - **The K15 confirm question** (O17, item 1). `unlock.confirmPrereq` was built off, so on the full page a skill
     still opens after a missed prerequisite, in all 121 locked skills (M3).
   - **The `CLAUDE.md` rule 4 wording.** Version 1 stores nothing in the browser. The rule should say so once the owner
     agrees.
   - **K18** (one help button). Let the button sit above the window after a hint, add a pointer to it inside the coach
     box, or move the picture (`merge/fix.md` item 5).
