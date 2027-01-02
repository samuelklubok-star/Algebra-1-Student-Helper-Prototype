# Algebra Step Checker

A prototype for students who struggle with Algebra 1. A student writes their work one step per line, by typing or from a photo of their paper. A math engine finds the **first step that went wrong**, and an AI coach asks a guiding question so the student fixes it themselves. It never gives away the answer.

Built for a research grant on using AI to help kids learn, starting with the NY Algebra I Regents.

| Phone | Hint ladder |
| --- | --- |
| <img src="docs/screenshot-phone.png" width="260" alt="Phone view: sample work with line 1 flagged and a coach question"> | <img src="docs/screenshot-hint-ladder.png" width="420" alt="Desktop view: three hints, ending with a verified worked example"> |

**Contents:** [What a student does](#what-a-student-does) · [How it works](#how-it-works) · [Files](#files) ·
[Run it](#run-it) · [Test results](#test-results-engine-0130) · [Publish and share](#publish-and-share) ·
[AI coach server](#ai-coach-server) · [Checking the AI coach](#checking-the-ai-coach) ·
[Two apps: Student and Teacher](#two-apps-student-and-teacher) · [Teacher dashboard](#teacher-dashboard-class-totals) · [Skill map](#skill-map) ·
[Screen readers](#screen-readers) · [Browser support](#browser-support) ·
[Limits of this prototype](#limits-of-this-prototype) · [Privacy](#privacy). New to the project? Read
[`docs/handoff.md`](docs/handoff.md)'s "Where things stand" first.

## What a student does

1. Pick a practice problem (equations, inequalities, simplify and factor, quadratics, systems, word problems) or type their own. For a word problem, the first line is their own equation for the story.
2. Type each step on its own line, or upload a photo and confirm how it was read.
3. Press **Check my work**. Correct lines get a check mark, the first wrong line is highlighted, and later lines wait.
4. Read the coach's question. If still stuck: a more specific nudge, then a worked example of a *different* problem, then a guided step (the move to make, never the line). Last of all, on a built-in practice problem only, **Show the full solution** lists the problem's own solution, checked by the math engine; a problem finished after it counts as solved with help.
5. Fix the line and check again. When every step checks out, the page says so and **Next problem** is right there, inside the window. Under it one closed line, **More for this problem**, holds the extras: naming the skills the problem used, explaining one step in their own words, and what they just practiced. It opens by itself when naming one step is the last thing a skill needs.

**On a phone.** While a student writes a line, one row of math keys sits over the phone's keyboard with **Check** at its end. A line that is too long gets smaller, and fades at the edge where it goes on. Delete shows on the line being written, and a deleted line can be put back for ten seconds.

**I get lost here (worked examples).** In any worked example ("See an example", the hint ladder's example, "What's next?", Today's session), each line is a button. A student presses the line where it stops making sense, and a small panel opens under it: the line before and this line with what changed marked, the move said another way, a picture of that step, and the same move with other numbers. "That helps" closes it; "I'm still lost" offers an easier example or the next hint (never the full solution). Every word goes through the leak guard, pressing a line is not counted as help, and the teacher sees only which moves students got lost at; nothing is saved or sent.

**Explore with pictures (like terms).** On a "Simplify" or "Combine like terms" problem such as 3x + 5 − x + 2, a student who is stuck can press **Explore with pictures** in step 2. A picture helper opens under their own lines and starts with one small action: "Tap a term with an x." The student sorts the terms into groups, guesses how many tiles will be left, then takes away zero pairs one at a time. Each zero pair writes a new line on the sheet, marked "Written with the pictures", and the math engine checks it like a typed line. The pictures never show a total before the student's line with that total is on the sheet. Along the way there are algebra tiles, a number line, term groups and labeled shapes ("Show another way"), "Help me start", "Take a break", a quick check of a basic skill after repeated trouble, and a last "why do these go together?" question. Everything works by keyboard and in Spanish. The teacher view shows how it went; nothing is saved or sent.

**Like-terms pilot (V5).** Ten original problems for combining like terms, from simple combining and negatives to a minus before parentheses, −2(x − 4) and polynomial subtraction, including "Subtract (x² − 3x + 4) from (5x² + x − 2)". Each has sample work with a planted mistake and two or three likely mistakes, each mapped to the picture card it gets; the math engine now reads "Subtract A from B" (Spanish "Resta A de B") and names writing A − B as "Wrote a subtraction in reverse order", with its own hint and no picture. They are under "Simplify & factor" and are the first problems of each level of Like terms practice. `docs/like-terms-pilot.md` is the review sheet.

**Like terms practice (the help fades).** A tab of its own with four levels: x terms and numbers, x² terms too, a
minus sign before parentheses, and subtracting polynomials ("Simplify (A) − (B)"). Each level fades the help in three
stages: **Watch** (the pictures work a problem one line at a time; each **Next step** adds one line, its picture and a
caption), **Finish** (a new problem with line 1 done for the student, marked "Done for you", and the pictures there)
and **On your own** (no pictures; on a line that needs another look the hint waits behind **I'd like a hint**). The
student moves up or back only when they press **Next problem**: up after a problem finished with no hint, back after
hints or three checks that flagged a line, and after two moves back at a level one quick check. The problems are made
fresh each visit from templates and every line is checked by the math engine; a Watch problem never shows a later
answer. After a problem done on their own, a student gets one quick multiple-choice question about why two terms go
together. The teacher view adds "Did it click? (this visit)": each problem finished with or without help, by skill id,
the why question, and a later-day check line: there is no later-day check in the app (it never remembers students
between visits); the teacher rechecks on paper another day from the "Recheck on paper another day"
list on the card for the teacher (memory only, nothing stored or sent). Every threshold is in `src/pictures-config.js`; nothing is saved or sent.
The explore panel can now open parentheses with a minus or nothing in front (**Open the frame**).

**Pictures for mistakes (like terms).** When **Check my work** flags a like-terms slip on a "Simplify" problem, the
coach box opens with a picture instead of a text hint: the line the student got right (or the problem itself when line
1 is the slip) as algebra tiles with the taken-away group in a frame and every tile inside it outlined, as term
groups, as x and x² shapes, or as a number line of the jumps with the landing spot hidden, plus one or two short
sentences. The text hints wait behind **I'd like a hint**; after that the five-rung ladder works as before, and the AI
coach is told what the picture already said. A picture never shows the corrected line, a kind's total or the answer:
the student's own group is only ever drawn as written, **Show me the flip** shows the move on a different group with
other numbers that the math engine has checked, and only after the fixed line is checked does the student's own group
open as a "Yes". The card and the hints already open stay while the line is edited, under **Help from your last
check**, until the next Check. Expressions only; everything works by keyboard and in
Spanish; the teacher view shows which pictures came up; nothing is saved or sent.

**A warm-up that comes earlier.** When the same kind of slip came up on two problems in a row, its first time on the
next problem opens a short warm-up at once: one to three easier questions, then back to the student's own line. On any
problem the third try on one line opens it too. No warm-up question is harder than the open problem, a bare guess never
opens it, it never counts as help, and when nothing easy enough is left the hints stay as they are. The count is
`tries.repeatWarm` in `src/steps-config.js`; it lives in the page's memory only.

**The skill tree (new, T1).** A second tab next to **Practice**: **Skill tree**. It shows all 141 skills of the skill
map as a **world map** (since Part A; the first version drew one big canvas tree): one region card per branch, in rows
from Ground work down to the Regents units ("Equations and inequalities", "Quadratics", ...), each with "n
of m done", and "You are here" on the region being worked on ("Start here today" before any work). Opening a region
shows its skills in the order they build, the first ones at the top. Tapping a skill opens a drawer with what it needs
first and what it opens up, marks and links those skills on the region, and offers a button to go to each, and "Set as
goal" with its route. Search finds a skill by name, and links like
`#skill-…` open one directly. A **map review for teachers** switch (English only) adds each skill's id,
practice-problem count, standards, what the checker can do, common mistakes and review notes, for reviewing the skill
map. Switching tabs never loses the work in progress.

**Progress on the tree (T2).** Each skill shows its state with an icon and words: **Open**, **Working on it**,
**Done today**, **Done**, **Ready for a refresh**, **Locked** or **Coming soon**. A skill opens when the skills it needs are done. It
is done after three different problems solved with no hints and with their steps written down, and one step named on the
tree ("Which skills did you use?"; writing about a step is welcome and never counts). The right answer alone is practice
until a step is shown (`progress.answerOnlyCounts` in `src/tree-config.js` brings the older counting back). A skill whose
questions can be guessed asks for more: five of the last seven first picks right for the meaning questions, three in a
row for one-word questions, the word and its reason together. Since Algebra 1 plan Part 2, at least one of those solves varied (from the mixed set of "Which move comes first?", or
starting with a different first move than the problem before) and at least one spaced (after two or more problems of
other skills); the node reads "2 of 3 on your own · 1 mixed · 1 later in this visit" (the rule is in
`src/tree-config.js`), and it stays done. Finished in one visit it reads **Done today. Check again another day.**: the
skills over it open and its XP is paid at once, and one more solve on the student's own on a later day (or a right
answer in the Quick review) finishes it for good. Nothing is ever taken away, and a skill the check-up marked done
needs no later day. `progress.done.laterDay` in the same file, set to false, brings the older rule back. A skill tried 8 times with no solve alone, or with 2 full solutions shown,
is never locked but the path, the quest and "next on your path" stop serving it, its node suggests the prerequisite
and one sibling to mix in (both marked on the tree), the coach box offers a warm-up first, and the card for the teacher flags
it. Tapping an open skill shows its progress and **Practice this skill**, which opens its next problem on the Practice
tab; work there updates the tree, with a line under "You solved it". All 141 skills have enough practice to be
finished now (a skill without enough would show **Coming soon** and never block the skills after it). A **Teacher
notes** switch (in the closed "For teachers" box; English only) shows the gaps and the help each skill needed, and lets the teacher
unlock a skill for the visit.

**The check-up (T3).** The first check-up, now the **Full check-up** in the teacher notes (the page offers the quick
one below): about 10 minutes, at most 17 questions. Each question is a practice problem; the student works it on paper
and types only the final answer, which the math engine checks. A question a guess could answer (like "rational or
irrational") is never asked, here or in the questions that unlock a skill. It never says right or wrong. A right answer marks that
skill and the skills one level under it as known, and one easy question in that branch decides the deeper ones (Part
2: on the same 600 simulated students no skill is ever credited by mistake, and students with gaps under skills they
know get about a third fewer skills credited that they do not know); "Not sure yet" (or another answer) rules out the
skills over it, so each question decides many skills. At the end the known skills are marked done on the tree. It can
be taken again (it only adds done skills), for example when a save code is lost.

**What is it asking? (step-asking, December 2026).** Since December 20, 2026 this is on word problems only: the
quick check-up lost its two steps and its step proof, so it does not feel like a test (below). A word problem (and, as
first built, a quick check-up question) starts with
the question itself: the student says in a few words what it wants ("In your own words", never graded, with a quiet
**Skip** that skips both steps), then picks what the answer will be from three choices ("What is it asking?": the
right one comes from the math engine's reading of the problem, the other two are misreadings of the same problem; a
miss gets one hint and one more try, then the right one is shown). A story whose line 1 is done for the student has
neither step. The work then opens with the student's words and **Find: …** over it. In the
check-up a right answer counts only with one step of the student's own before it (a one-line question needs only the
answer); the answer alone is asked once for a step. To keep the check-up short (the owner's choice of December 19,
2026), a plain check-up question (a Simplify, an Evaluate, a Factor, one equation or inequality to solve) skips the
two steps and goes straight to the answer box, with the step proof as before; graphs, data, functions, systems and the
other kinds keep them (44 of the 159 questions the check-up can ask). A plain equation on the Practice tab is as before. The words typed
stay on screen only and are never stored or sent; the card for the teacher says "Read the question: n of m right first time".
Switches: `asking` in `src/steps-config.js`.

**The page starts with the quick check-up (December 20, 2026).** The owner's decision reverses the November rule
(the check-up optional, never the way in): a fresh load of the full page opens on the quick check-up's first card, on
the Skill tree tab, the focus on one heading, **Quick check-up: Welcome! Let’s find where you
start.** There is no skip: the tabs come back at its done screen, and **Not sure** and **New to me** end it quickly. A
returning student presses **I have a save code** on the first card (the tree's save box; a code that loads ends the
check-up and shows **Welcome back**: the skills, XP and streak the code brought, **Start today's session** and **See my
tree**, over the world map). The browser's Back button shows the card before, and leaves the page from the first card. A teacher's link that chooses problems (`?set=`, `?skill=`, `?standard=`, `?p=`:
`diagnostic.openSkip` in `src/tree-config.js`) opens them with no check-up; `?unit=`, `?class=`, `?lang=` and
`?teacher=1` do not skip it. The check-up shows no count and no minutes (a pin walks a trail toward a flag; one quiet line for a screen
reader), asks "Try this one" with a box named "Your answer", and has no own-words box, pick or written-step proof.
Nothing is stored: a reload opens it again. `diagnostic.openOnLoad: false` brings back the older start. The core page
(version 1) opens as before. After it, **practice follows the skill tree, level by level**
(`progress.practiceOpenOnly`): "Pick a problem", Next, "Practice this skill", Find the mistake, Which move comes
first?, the like-terms path, the pictures and Regents practice's "Mix in every topic" use only skills open on the tree;
a teacher's link, "My own problem" and "Check my work" are as before.

**The quick check-up (step N, now the default).** Until December 20, 2026 the check-up was optional (November 2026): a
new student's way in was **Start today's session**, and the check-up an outlined button, **Check what I already know
(optional)**, under the session on Practice and in its card on the Skill tree tab (both stay as the way to run it again). One card per screen names a skill in one sentence with a sample problem
and three buttons, **I can do this**, **Not sure** and **New to me**; "I can do this" opens one question (at most 6
questions and 10 cards), and **New to me** on two topics in a row ends it. Every topic ends with the same line, "Got it.
We try a little of each topic.", so nothing is given away. A student who gets everything right starts one step above it;
a skill asked and missed that is not the starting point is named beside it ("Also worth practicing: …"), marked on the
tree and listed on the card for the teacher (step Q9). The done screen marks the skills found as done, names the skill to begin with ("Your starting point:
…") over one big **Start today's session** button (at most 3 starting points are marked on the tree, each labeled
"Your starting point"; the first is "Next on your path"), plus **Card for your teacher**, which gets a check-up row
and one line to copy onto a group sheet. A region check (a quiet offer in a region's header, or "Check this region" in
a skill's panel) runs the same cards on one region. The 17-question check-up above stays in the teacher notes as "Full
check-up". In Spanish it is the "chequeo rápido".

**The save code (T4).** Nothing is saved anywhere, so the Skill tree tab shows a short **save code** the student writes down or photographs, like `11CA-4W9C-R006-H80G-E9HV-0FCC-1` (8 characters for a new student, 15 after a first session). Typing it in next time brings the tree back; codes from before step C2 still work. It holds only which skills are done, how fresh each one is or that it is still to be solved on another day, the day it was made, XP, the streak, freeze days, abilities and mission launches, and two counts (problems solved, quests finished): no name and no work (`docs/privacy/privacy-review.md`). A typo is caught, and a lost code can be rebuilt with the check-up. When the student's work finishes a skill, the code also shows once under the feedback's "You finished …!": "Your save code: 0H74-…. Write it down. Next time, press “I have a save code”." (the same code as the tree tab's, read letter by letter by a screen reader, a pause between the groups; the page scrolls just enough to show it; no pop-up and nothing stored). A right first pick in Regents practice that finishes a skill says "You finished …!" in its own panel with no code line: the code is on the Skill tree tab and comes with the next "You finished …!" in the feedback.

**The game layer (T5).** Under the tree (the check-up and the tree come first on the tab; the rocket bar, the quest,
the missions, the save code and the toolbox follow, in that order by keyboard too): XP, a day streak with freeze days,
**Regents ready** (the share of the Algebra 1 Regents the done skills cover, weighted by how much each topic counts on
the exam: NYSED's Educator Guide, Next Generation, October 2023), a rocket that gains a part as skills get done, and
**Next on your path**. A **daily quest** (two problems of the next skill and one refresh; since "Today's session"
exists, the session is today's quest and finishing it finishes the quest), **missions** (an original Regents-style
boss problem at the end of six of the eleven branches; solving it with no hints is a launch), and a **toolbox** of 8
abilities, each earned with one skill (like *Zero pairs* or *Check with a number*). XP comes from attempts (a
problem's first check, 2 XP), solved problems, finished skills, the quest and launches. A problem solved on your own
earns the full amount (10 XP) and one solved with help a smaller one (4 XP), never zero; the line under "You solved
it" says which ("Solved on your own: +10 XP."), the bar under the tree says the two amounts, and nothing is ever
taken away (Algebra 1 plan, Part 2, item 5). Fixing a slip earns no XP of its own (step D2): a slip fixed with no
help and then solved earns 12 XP, the same as a clean solve and never more. The rocket's small upgrades count a solve with help at half a problem
(`helpedWeight` in `src/tree-config.js`); the save code carries one count of problems solved, so after a code is
loaded its solves count fully and only this visit's helped solves are weighted. A skill that opens gets a short
animation (none with reduced motion, no sound). Solo only; everything is in `src/tree-config.js`.

**Short skill names (step Q16).** Students read a short name for every skill, like "Equations with x on both sides", on
the tree's cards and in every sentence, button and list that names a skill. When a student opens a skill, its long name
stands under the short one ("Full name: Solve a linear equation with variables on both sides"), and everything for
teachers keeps the long name. All 141 pairs, in English and Spanish, are the first table of `docs/skill-map-review.md`.
They are drafts: no teacher has read them yet. `tree.shortNames: false` in `src/tree-config.js` brings the long names back.

**In Spanish (T6)** the whole tab is in Spanish: every skill's names and description (`data/skills-es.json`), the branches, nicknames, abilities, the check-up, the save code and the game words. Only the teacher notes and the map review for teachers stay English, like the teacher view. Nothing is saved: progress lasts for the visit.

**Algebra 1 plan, Part 2 (the tree as the spine).** A **card for the teacher**, behind **Card for your teacher** in the
session summary (and always in the teacher notes): one English row per tree node touched this visit (solved alone and
with help, the mistakes that came up and how many were fixed alone, the deepest hint rung, full solutions, flags such
as the same mistake three times, rapid hint clicks, a foundation-skill slip on a later node or a stuck skill, and one
suggested teacher move from a table in `src/tree-config.js`), plus "Recheck on paper another day" for the skills
finished today by practice, the check-up or the questions that unlock it (never a skill loaded from a save code); no names, no
work, no dates, nothing stored or sent. **Which move comes first?**, its own topic on the Practice tab (and a box on
three node panels): ten equations sorted by their first move with three labelled choices, any legal first move
accepted and the recommended one marked, a two-option reason, then 2 to 4 mixed equations where the student picks the
move before line 1 (never help); it opens after one solve each of "Combine like terms first" and "Variables on both
sides" (a solve reached through the full worked solution doesn't count), or once both are done. The **same pan vs both
pans balance**: two still frames, before and after one move, for a term taken away inside one side (the student's own
line tips the scale; the like terms slid together keep it level, with no total written), under the two node panels and
at "What's next?" level 3; positive quantities only; shown by itself twice a visit, then behind a button. **Rewards**:
a solve on your own earns 10 XP and one with help 4, never zero and nothing ever taken away, the line under "You
solved it" says which, and the rocket counts a helped solve at half a problem.

**Reading help and "Find the mistake" (six improvements, Part 1).** **Find the mistake** is its own topic on the
Practice tab and a box in each skill's drawer on the tree, for a skill the student has practiced (a teacher's link opens
any skill's rounds, and `?find=<skill>` opens straight on one; with the teacher view on every skill is offered): "Here is a student's
work." (a practice problem's sample work with its planted slip, never a real student's) with numbered lines. The
student taps the line with the first slip, chooses what happened from three choices, says in their own words what the
line should have done (never graded, and **Skip** is fine), and writes the corrected line, which the math engine checks; then the slip line
and the corrected line show side by side with the name of the move, and **Try one like it** opens one fresh problem
with the same move. "Spotted it" and 3 XP come only when the first tap was the slip line; a round never counts toward
finishing a skill. 510 problems in 90 skills are offered today. **Read aloud**: one speaker button per card (the
problem, the coach box's newest hint, a worked example, the check-up card, the Find the mistake sheet) reads the words
that card shows, with math turned into words first ("3x² − 5 ≤ 7" is read "3 x squared minus 5 is less than or equal
to 7"), only on a press, and only with a voice that is on the device; with no such voice there is no button and one
line says why. **Math words you can tap**: a math word in a problem, a story, a hint or a skill's description has a
dotted underline the first time it is written; a tap opens a small card with its meaning and a tiny example (48 words,
English and Spanish), and the example is left off when it could give away the open problem's answer. The
card behind **Card for your teacher** is short now: at most five items (finished alone and with help, the exit question of "Today's
session", the one skill that most needs the teacher with a move to try, mistakes that came up twice or more, and what
to recheck on paper), with everything else under **Details**. Everything works by keyboard, at 320 px and in Spanish;
nothing is stored or sent.

**A short review and "Today's session" (six improvements, Part 2).** Each tab has one big start button: the check-up
for a new student, then **Start today's session** (at the top of Practice and on the tree's world map; the quest box
and "Next on your path" open it too). A session is ready-made, on one skill (the check-up's first starting point that
is not done, else the next skill on the path), with a progress line and no timer: a short **review** when a finished
skill is a day old or more, one **worked example**, **4 practice problems** from easy to harder with all the usual
help (for a skill never tried, line 1 of the first one is done for the student), two short problems **mixed in** from
two other skills (finished ones, or open ones for a new student), and then **One more on your own**: a new problem with "How sure are you about this
answer?" beside Check (picking is up to the student) and no hints, examples, pictures, coach or Find the mistake until
its first Check, which decides and stays as first checked. **I'd like hints** brings the help back; with lines typed it
is that first Check. The closing screen shows what was practiced, one sentence about the last problem, never a
count, where the skill stands now (**Done today. Check again another day.**, or what is still to do), and the save code with **Copy code**.
One session with no hints, every step written and one step named finishes a skill, for a brand-new student too. After **Done for today** the card says the session is done and to come back tomorrow, over a clean sheet, with a
quiet **Do one more session**. **Stop for now** keeps the place for the visit. Session problems count toward progress,
XP and class totals exactly like the same problems outside a session. The **Quick review** asks a few typed final answers on
skills finished before (in practice after a save code from an earlier day is loaded: as the session's first step, or
as a card over the map, under **Welcome back**): "Still got it." makes the skill fresh today and earns 2 XP; a miss shows the worked lines
with their move names, marks the skill "ready for a refresh" and brings one more problem of it back at the end. Done
never goes back, and "Not today" is always there. For the teacher, the short card's second item is the exit question's
result as first checked, the session's skill is on the recheck list, and one private line ("very sure, but the exit
question needs another look") shows in the teacher notes only. Every number is in the `session` section of
`src/steps-config.js` and the `review` section of `src/tree-config.js`; everything works by keyboard, at 320 px and in
Spanish; nothing is stored or sent.

**The Learn lines (ideas step 8).** The session's Learn step, under the heading "Learn the idea", now starts
with two or three short lines on the idea of the skill (what the move is and why it keeps things equal, or what the
words mean) above the worked example, in English or Spanish, with Read aloud and the math words you can tap working on
them. They are written for all 141 skills in `data/learn.json` and shown nowhere else. `test/learn.js` holds every line
to at most 12 words, kind words, math the engine reads (the same in both languages) and the leak guard against every
practice problem of its skill; a teacher can skim them all, with the math words a student can tap in them, in
[`docs/learn-review.md`](docs/learn-review.md).

**Regents practice (six improvements, Part 3).** Once 8 skills are done, a **Regents practice** button under the
"Regents ready" bar on the skill tree tab starts a short set of our own questions in the format of the Regents
Examination in Algebra I: 6 multiple-choice questions, 2 two-credit questions and 1 four-credit question where the
student shows work (every third set has a six-credit question instead), with at least one done on the grid and the
topics in the exam's own mix. The button shows the real number of questions ("9 questions"), never minutes, and
nothing is timed. A set draws from skills the student has finished or is working on; **Mix in every topic** adds the
rest. In a multiple-choice question each of the three other choices is the answer a real common mistake leads to,
checked by the math engine; after a pick that is not right the page names the slip and asks that mistake's guiding
question, and only a right first pick earns the credits, as on the exam. Shown work goes on the usual sheet with all
the usual checking, and after each Check one sentence says how the work would likely earn credit ("On the Regents,
this would earn 1 of 2 credits. Fix line 3 to earn both."), following the General Rules of NYSED's June 2026 Rating
Guide: 1 credit off for each computational, rounding or graphing error, half credit for one conceptual error, 1 credit
for an answer with no work, and each question's own rubric for correct work that stops early. An explanation the app
can't check is shown apart as "Your teacher checks this" and never counted as earned or lost. A **formula sheet** (our
own layout of the 23 formulas and facts on NYSED's reference sheet, in English and Spanish) is a toggle with every
question (after the choices and buttons, or under the work, so the question comes first) and in the toolbox, and one
line says a graphing calculator may be used. The end screen shows the questions that earned credit, the skills to
practice (each opens on the tree), "You earned 8 of 20 credits. On recent Regents, about 1 in 3 credits was enough to
pass." and credits by part behind **See credits by part**; never a scale score. The card for the teacher stays five items;
one clause under "Details" and the rows in the teacher notes carry the set. 538 questions from 177 templates, all original
(nothing is copied from a released exam). [`docs/regents-practice.md`](docs/regents-practice.md) is the page for a
teacher: the sources, the credit rules, the error-type table to confirm and what to check by hand.

The page works in English and Spanish. The **Español / English** button at the top switches languages. The page opens in the browser's language, or in the one named by `?lang=es` or `?lang=en`. The choice is not saved. The AI coach answers in the chosen language, and problems can be typed in Spanish ("Resuelve 3x − 7 = 11", "Combina los términos semejantes: 3x + 5 − x + 2"). The teacher view stays in English.

On the coach server, a student can also join their teacher's class with a link or a code. The teacher then sees class totals in the Teacher app: problems finished, problems left unfinished, and the mistakes that came up most. No names and no student work are kept (see "Two apps: Student and Teacher" and "Teacher dashboard" below).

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

- **The math engine is the authority.** Equations and inequalities are compared by their solution sets; expressions by
  their value at many x; in a system of two equations, each line must follow from the two equations (a combination of
  them). It recognizes common slips by re-applying known buggy rules to the previous line: distributing to only one
  term, sign errors with negatives, moving a term without changing its sign, dividing only one term, the wrong inverse
  operation, not flipping an inequality, squaring a sum term by term, factoring signs, losing a solution, forgetting
  the ±, quadratic-formula slips (−b² for b², b for −b, a sign slip in b² − 4ac, dividing only part of the top by 2a),
  adding to one side only when completing the square, and more. Radical answers must be in simplest radical form. In a
  word problem, the student's first line is checked against a hidden equation for the story (any equation with the
  same solutions counts), with its own slips: starting amount and rate swapped, adding instead of multiplying, the
  rate instead of the growth factor, the wrong operation, and "at least" / "at most". On a story whose answer is one
  number, a true line worked on the side with the story's numbers ("5 + 1 + 13 + 9 + 12 = 40" before "40/5 = 8") is
  side work, not a mismatch with the story, and an answer written as a sentence after the work ("The mean is 8 goals")
  is a note. A comma between digits with no space after it is a decimal point in every language ("x = 2,5" is 2.5);
  "1,000", "(2,5)", "x = 2, 5" and two equations joined by a comma keep their old meaning, and a line like "x=4,5" that
  could be two answers is read both ways: the reading that checks out stands.
- **The pictures follow the engine.** In explore mode every line the pictures write comes from `StepCheck.rewrite()`, is checked with `check()` before it goes on the sheet, and is then checked again like any typed line. Every picture is drawn from the engine's own reading of the line (`StepCheck.terms()`), so it can't show something different from what was written. A picture card for a flagged mistake draws only the line the student got right, as written; its flip demo is a different group with other numbers that `check()` and `leakCheck()` vouch for, like an AI worked example; and Node and browser tests scan every word, label and aria label of every card, in English and Spanish, against the corrected line, the totals and the answer.
- **The AI only works with words and pictures.** It reads photos and writes hints. Prompts mark the real answer as secret, every hint passes `leakCheck()`, and every example passes `verifyExample()`.
- **Built-in hints** cover every mistake type, so the page still works with no AI.

## Files

| Path | What it is |
| --- | --- |
| `src/engine.js` | Math engine (Node + browser). Parsing, solution sets, first wrong step, finished-or-not, mistake detectors, answer-leak guard, example verifier. `StepCheck.terms()` lists a line's terms as written, for the pictures, and `StepCheck.rewrite()` writes the next line after a picture action, such as one zero pair (neither is used by the checking). |
| `src/problems.js` | 64 practice problems (8 of them word problems, 3 like-terms problems for the pictures, and the 10-problem like-terms pilot of V5 with each one's likely mistakes) with planted-mistake samples, solutions and the skills each one practices; 81-entry mistake catalog with built-in hints (the per-type counts are in `test/REPORT.md`; the October 2026 review added `inverse-inside-side`, `slope-flipped`, `rate-ignores-x-step` and `variable-canceled-to-zero`) (V3 added `like-terms-exponent`, "Changed the exponent when adding like terms"; V5 added `setup-reversed-order`, "Wrote a subtraction in reverse order"). |
| `src/strings.js` | Every student-facing word in English and Spanish: page text, engine messages, mistake hints, word-problem stories. |
| `src/app.js` | Page logic and the `AI` adapter (all model calls go through it): Claude's in-page `sample` capability in an Artifact, or the coach server. Also the "Explore with pictures" panel (V2), which shows what `src/explore.js` decides and checks every line the pictures write before it goes on the sheet, and the picture cards for like-terms mistakes (V3): on Check, `src/explore.js`'s `forMistake` card opens in the coach box before any text hint, with "I'd like a hint" for the usual ladder and "Show me the flip" for a demo on other numbers. |
| `server/index.js` | AI coach server: serves the page and `POST /api/coach`, holding the Anthropic API key (see "AI coach server" below). Also serves the Teacher app at `/teacher` and the class routes under `/api/class`. |
| `server/classes.js` | Class totals for the teacher dashboard: counts per class code per day, deleted after 30 days, in one JSON file (see "Teacher dashboard" below). |
| `src/teacher.html`, `src/teacher.js`, `src/teacher.css` | The Teacher app (`/teacher`): sign in with a class code and its teacher key, or make a new class; see the totals and "What to reteach tomorrow", make links, read card codes, delete all class data, sign out. |
| `src/reteach.js`, `scripts/reteach-data.js` | "What to reteach tomorrow" in the Teacher app: which mistake types to show (`pick`, from the 7-day counts; the numbers are `reteach` in `src/steps-config.js`) and the catalog question as asked at the board (`ask`: a question that points at a student's line has a board question of its own); each type's words for the board, the warm-up problems and their answers, worked out with the engine when the page is built. Tested by `test/reteach.js`. |
| `src/teacher-progress.js`, `src/teacher-progress-config.js`, `scripts/sample-class.js` | The rules of the class plan, its groups and each student's progress, and a made-up class of 24 to show them with. They hold no real student's data. |
| `src/teacher-views.js`, `src/teacher-charts.js` | The sample class's other three screens: every student on every skill of a unit; one student week by week with graphs, tables, repeated mistakes and the next 3 skills; and "Did it work?", check-ins before and after a lesson. Also saving the plan and the numbers as files. |
| `server/study.js`, `src/study.js` | The record by class number (step T5), **off** unless `CLASS_STUDY=on`: the server's file per class, and the student page's number, messages and weekly check-in. |
| `src/teacher-plan.js`, `scripts/checkin-data.js` | The Teacher app's "See a sample class": this week's plan for the made-up class, which the teacher can change, undo and print, with warm-ups and a Friday check-in. |
| `src/style.css`, `src/shell.html` | Styles (light and dark) and markup. |
| `src/pictures.js`, `src/pictures-config.js`, `src/pictures.css` | Visual models for like terms (algebra tiles, term groups, number line, labeled shapes), all drawn from the engine's reading of a line (`StepCheck.terms()`). The config file holds every limit, its `explore` section holds every threshold and switching rule of explore mode (wait times, misses, quick-check limits, which picture comes next; from V4, fading too), and its `mistakes` section every rule of the picture cards for mistakes (when a card shows, which picture for which slip and its fallback, the flip demo's search, the limit per problem), so they can be changed after classroom tries. On the student page in the "Explore with pictures" panel and in the coach box. |
| `src/explore.js` | Explore mode ("Explore with pictures"): when it is offered, and the whole flow as a step-by-step state machine with no page code, clock, storage or network, so Node tests can play it like a student. Also `forMistake()`, which picks the picture card for a flagged like-terms slip (which picture, which written terms to outline, the caption, the engine-checked flip demo) as plain data, and `confirmFits()`. |
| `src/fading.js` | "Like terms practice" (V4): makes each level's problems from the config's templates and plans the worked lines (each checked by the engine), and decides the path (Watch, Finish, On your own; moves on Next problem) as a step-by-step state machine with no page code, clock, storage or network. |
| `src/tree-config.js` | The skill tree tab's config: the branch order, the progress rules, the check-up, the questions that unlock a skill, the game layer and (six improvements, Part 2) the `review` section for the Quick review. Since Part A the tab is the skill tree explorer's student mode (`src/tree-explorer.js`): a world map of the regions, a climb per region with chips for what a skill needs from another region, a side drawer with the skill's panel, search, "Set as goal" and hash links. No storage, clock or network. |
| `src/progress.js` | Progress on the skill tree for one visit (T2): which skills can be finished now, the done rule, locks, "working on it", the refresh glow, the tutor's unlock; ids, counts and dates only, never problem text or work. |
| `src/diagnostic.js` | The check-up (T3): the full mode picks each question so one answer decides many skills, at most 17 questions; the quick mode (step N, the default) walks short chains of cards, at most 6 questions, and finds where to start; ids and true / false only. |
| `src/unlock.js` | The questions that unlock a locked skill (part 2): a few typed questions on the skill and what it needs, checked by the engine; a pass opens the skill for the visit, otherwise it names the gap to practice. Ids and true / false only. |
| `src/savecode.js` | The save code (T4): turns the done skills, the game numbers and the rocket's two counts into a short code with a typo check, and back. |
| `src/cardcode.js` | The card code (ideas step 6): turns the closed card for the teacher ("Card for your teacher") into a short code with a typo check, and back, and draws the card's five lines, the one renderer of the student's card and of a card read in the Teacher app or in the teacher view. Skill and mistake ids and counts only. |
| `src/game.js` | The game layer (T5): Regents weights, the path, XP (a solve on your own 10, with help 4, never zero, never taken away), streaks and freeze days, abilities, the rocket (part 2: it grows with every problem, skill, streak, quest and launch; a solve with help counts half a problem toward an upgrade this visit, and the solves a save code carries count fully), boss problems, the quest. |
| `src/regents.js`, `data/regents-items.json`, `data/regents-reference.json` | "Regents practice" (six improvements, Part 3): the rules as a module with no page code, clock, storage or network. Which questions make a set (6 multiple choice, 2 two-credit, 1 four-credit, a six-credit one every third set, at least one on the grid, topics by the `game.regents` midpoints), what a multiple-choice pick earns and which mistake a choice comes from, how many credits a sheet of shown work would likely earn and which sentence says so, the set as a step-by-step state machine, the end screen's data and the teacher's rows (ids, counts and yes / no only). The data files are the 538 questions and our own layout of NYSED's reference sheet. Every number is the `regents` section of `src/tree-config.js`. |
| `scripts/regents-gen.js`, `scripts/regents-templates*.js` | The Regents practice questions as 177 templates and a seeded generator that keeps a question only when the math engine agrees (the right choice finished, each other choice flagged and named as its mistake, the solution finished line by line, each planted slip earning the credit its rubric states). Run `node scripts/regents-gen.js` after editing a template: `npm test` fails while `data/regents-items.json`, or the numbers in `docs/regents-practice.md`, are out of date. `scripts/regents-exam-fingerprint.js` makes the hashes that let a test show no question shares a run of words with a released exam. |
| `test/regents.js`, `test/regents-items.js` | The credit rules at every level of 2, 4 and 6 credits, the set's mix, the pass line and the error-type table; and every one of the 538 questions checked again by the engine (part of `npm test`). |
| `src/find.js` | "Find the mistake" (six improvements, Part 1): which practice problems are offered (the engine names the planted mistake at the planted line, and two fair other choices exist), the three choices, the engine's check of the corrected line, the fresh problem with the same move, and the whole round as a step-by-step state machine with no page code, clock, storage or network. Ids, counts and yes / no only; the student's words and typed lines never enter its record. |
| `src/speak.js` | "Read aloud": turns a text with math into words to speak, in English and Spanish, and picks a voice (only one the browser reports as being on the device, in the page's language). No page code and no speech of its own; `src/app.js` is the only code that touches the browser's `speechSynthesis`. |
| `src/glossary.js`, `data/glossary.json` | "Math words you can tap": 46 math words with a one-sentence meaning and a tiny example in English and Spanish, and the code that finds them in a block of text (first time only, at most two a block, never against math) and decides when an example is safe to show next to a problem. `scripts/glossary-count.js` prints the word count the list was chosen from. |
| `src/review.js` | The "Quick review" (six improvements, Part 2): which finished skills are due (a day old or more), which problems are asked (oldest first, one slot for a skill still to be solved on a later day, or one fresh on the save code's own day, units mixed, never a problem a guess can answer or one seen this visit), the engine's check of the typed final answer, and the flow (still got it, the worked lines after a miss, one redo, "Not today") as a step-by-step state machine with no page code, clock, storage or network. Ids and yes / no only. |
| `src/session.js` | "Today's session" (six improvements, Part 2): the session's skill, the one start button of each tab, the plan of one session from the real problem bank (review, example, practice, the mixed problem, the last question), the flow with Stop for now and Keep going, what is off the page until the last question's first Check, the closing sentence and the teacher's words, as a state machine with no page code, clock, storage or network. Ids, counts and yes / no only. |
| `src/steps.js`, `src/steps-config.js` | "What's next?" (the next move from the last correct line) and the config file for the small-steps features. Since Part 1 of the six improvements it also holds the `find` section (Find the mistake: tries, when it is offered, the hand-checked lists), the `speech` section (Read aloud: speed, the wait for voices, which voices to prefer) and the `glossary` section (dotted words per block, when an example is held back); since Part 2 the `session` section (Today's session: how many review, practice and mixed problems, their levels, the last question's rules). |
| `src/clicked.js` | The "did it click" record of one visit for the teacher view (V4): kinds of problem, help, the why question, quick checks and skill ids; never problem text or work. |
| `src/pictures-dev.html`, `src/pictures-dev.js` | The hidden dev page `dist/pictures-dev.html` for reviewing the pictures: type an expression or pick a test expression and see every picture with its text description (`?lang=es` for Spanish labels). No page links to it and the server doesn't serve it. |
| `build.js` | Builds `dist/algebra-step-checker.html` (Claude Artifact), `dist/standalone.html` (any web host), `dist/teacher.html` (the Teacher app) and `dist/pictures-dev.html` (the hidden dev page for the pictures). The student page is built for a slow phone connection (see [`docs/page-size.md`](docs/page-size.md)): its data is packed (gzip, as base64 text) and unpacked by the browser, its code goes in without comments, and it starts when the data is ready. Until its first screen is drawn it shows only its title and "Loading…"; the web fonts never hold it up, and if math.js has not come after 15 seconds it says so. |
| `src/boot.js`, `scripts/page-data.js`, `scripts/strip-comments.js` | The start of the student page (unpacks the data with the browser's `DecompressionStream`, then runs the modules in their usual order; a plain message in English or Spanish for a browser too old), the one list of the page's data pieces, and the comment stripper that only keeps a result V8 confirms is the same program. |
| `scripts/size-report.js`, `scripts/load-time.js` | What the built page is made of (every module and data piece, raw and gzipped), and how long a cold load takes on a slow phone connection (Playwright, the network at 1.6 Mbps with 563 ms of delay, the processor slowed 4 times): until the first words, until the first screen can be used, and the longest single piece of work. |
| `test/` | Engine tests (`run.js`, `cases.js`, `terms-check.js`, `REPORT.md`), coach server and class totals tests with the Anthropic API mocked (`server.js`), pictures tests (`pictures.js`), explore mode tests with scripted students (`explore.js`), the practice path and the "did it click" record (`fading.js`, `clicked.js`), Find the mistake, reading math as words and the glossary (`find.js`, `speak.js`, `glossary.js`), the Quick review and Today's session (`review.js`, `session.js`), the size budget (`size.js` with `size-budget.json`: `npm test` fails when `dist/standalone.html` grows more than 50 KB past the recorded size) and Playwright browser tests (`e2e.js`), with the recorded screen-reader snapshots in `aria/`. |
| `test/real/` | Real-work test set: anonymized student work with a teacher's marking, and a runner that reports how often the engine agrees (`REPORT.md`). |
| `.github/` | Copilot instructions, Copilot setup steps, CI. |
| `data/skills.json` | Skill map: 141 small skills (21 grade 6-8 foundations, 118 Algebra I, 2 enrichment) tagged with NY Next Generation standards, prerequisites, common and planned mistakes, and how well the engine can check each one. `data/skill-engine-notes.json` holds per-skill engine findings. See "Skill map" below. |
| `scripts/` | `check-skills.js` validates the skill map, the problems' skill tags and that the review docs are up to date (part of `npm test`); `skill-map-review.js` writes `docs/skill-map-review.md` (the short student names and the teacher review table) and `docs/skill-map-engine-notes.md`. |
| `docs/like-terms-pilot.md` | The V5 like-terms pilot for the owner's review: each problem, its answer and solution, the planted mistake, and each likely mistake with what the engine calls it, its first hint and its picture card. Written by `node scripts/pilot-review.js`; `npm test` fails while it is out of date. |
| `docs/regents-practice.md` | "Regents practice" for a teacher: what it is, each NYSED document used and for what, how credit is worked out with two worked examples, the error type of each of the 73 mistakes (16 rows to confirm), the pass line from six conversion charts, the questions by part and category, the clusters with no question yet, and what to check by hand. `npm test` fails when its numbers and the data disagree. |
| `scripts/coach-eval.js`, `scripts/coach-eval-score.js`, `scripts/coach-eval-slips.json`, `scripts/coach-eval-mock.json` | The AI coach quality check (six improvements, Part 4): the command the owner runs with a key, its scorer (seven checks on one hint), the 60 hand-written slips it sends, and 105 made-up replies for the tests and the dry run. See "Checking the AI coach". |
| `test/aria/` | 31 recorded snapshots of what the page gives a screen reader on 8 screens. The browser tests compare the page with them. See "Screen readers". |
| `docs/page-size.md` | The page's size and speed for the owner: what the page is made of, the sizes and load times before and after Part 4 of the six improvements, the two targets (neither met), and what each next step would cost. |
| `data/learn.json`, `docs/learn-review.md` | The Learn lines of "Today's session" (ideas step 8): 2 or 3 short lines per skill in English and Spanish, and the page that lists them all for a teacher to skim (written by `node scripts/learn-review.js`; `npm test` fails while it is out of date). |
| `docs/screen-reader-checklist.md` | A script of about 35 minutes a person runs with NVDA and VoiceOver, with what each step should announce. Nobody has run it yet. |
| `docs/tryout-guide.md` | A one-week tryout of the app for one or two teachers: what to set up before (the host, a class code, the link maker, a pacing link, print sheets), what to do each day with one line for the board, what to collect at the end, and how real student work becomes a `test/real/` file. Nobody has run it yet. |
| `scripts/spanish-terms.js`, `docs/spanish-terms.md` | The classroom math terms the Spanish words of the app spell two or more ways ("intercepto con el eje y" and "intercepto en y", "punto abierto" and "círculo abierto", …), each spelling with how often and where, and a blank "Teacher's pick" column. Run `node scripts/spanish-terms.js` after a Spanish wording change; not part of `npm test`. |
| `docs/coach-eval.md` | The AI coach quality check's report. **Not in the repo yet:** only the owner's real run of `scripts/coach-eval.js` writes it. |
| `docs/privacy/` | Privacy review of the teacher dashboard and of each newer feature, and a data-privacy agreement template for schools. |
| `docs/privacy/student-progress-decision.md` | A decision document for the owner and the school (Step E): four ways to keep a student's progress without a save code, records by class number (Steps F and G), where a server would run, and the AI coach on the owner's API credits. **A proposal only:** nothing in it is built, and nothing starts without written approval. |
| `docs/starter-issues.md` | Ready-to-paste GitHub issues for the next features. |
| `docs/handoff.md` | Plain-language project handoff: what is built, what is in progress, the owner's decisions and what comes next. |

## Run it

```bash
npm install
npm run build        # writes dist/
npm test             # math engine: the step cases (1,573 today, see test/REPORT.md), leak guard, example verifier, problem bank,
                     #   plus the real-work comparison (test/real/REPORT.md)
                     #   and the skill map check (data/skills.json)
                     #   and the pictures and explore mode tests
                     #   and the coach server tests (Anthropic API mocked, no key needed)
npm run serve        # the page plus the AI coach on http://127.0.0.1:3000 (see "AI coach server")
npm run check        # build + every Node test file + every browser check, several at a time (needs: npx playwright install chromium; about 30 min)
npm run test:e2e     # build + browser tests only
E2E_ONLY=find node test/e2e.js   # one browser section alone (seconds to a few minutes; build first)
```

`E2E_ONLY=<name>` runs one section of the browser tests. The sections are `aria`, `both`, `explorer`, `find`, `gloss`,
`handoff`, `own`, `quick`, `regents`, `review`, `session`, `size`, `speak`, `used` and `usedcredit`, plus `fixes`
(every fix of the November 2026 review) and its parts `fixes-…`. The list that counts is the `E2E_ONLY ===` lines
near the end of `test/e2e.js`. Checks with no section name of their own run only with the whole file.

Open `dist/standalone.html` in a browser to try it without the AI coach (it needs internet for math.js and fonts). Open `dist/pictures-dev.html` the same way to review the pictures for like terms (add `?lang=es` for Spanish labels).

## Test results (engine 0.13.0)

The live numbers are in [`test/REPORT.md`](test/REPORT.md), which `npm test` rewrites on every run; the counts below were taken again from each suite's own output on November 19, 2026, after the November 2026 review fixes (each suite prints its live count on its last line). The lines with a date of their own are history: the browser tests and the page size as they stood when that step was merged.

- First wrong step found in the right place: 1,573/1,573 cases
- Finished vs. unfinished work: 1,573/1,573
- Mistake type detected where specified: 518/518
- Answer-leak guard: 587/587 (including Spanish phrasings, "no solution" and "no real roots" answers, "every number except 2" answers, "prime" and "can't be factored" answers in English and Spanish, decimal answers to exponential equations, ± answers and answers written with superscripts); the facts the engine adds for the pictures (`group`, `merged`, `picture`) hold ids and written terms only, never the corrected line or the answer, on every case and practice sample
- Problem bank: 1,450/1,450 practice problems valid (64 hand-written, 1,386 generated), each planted mistake one of its skills' mistakes; the engine names the planted mistake in 1,332 of them
- Example verifier: 60/60
- Skill map: 141 skills valid, all 1,450 problems tagged; checker self-test 31/31
- Typed problem skills (Step 10): every practice problem with text gets one of its own skills back, the hand cases, Spanish wording gives the same skills, `check()` unchanged: 5,292 checks (`test/typed-skills.js`)
- Like-terms pilot (V5): 10 problems, 28 likely mistakes, each named and given its picture card as listed (`test/pilot.js`)
- Written terms for the pictures (`StepCheck.terms()`): 150/150 hand cases, 2000/2000 generated expressions, 300/300 shapes that must be refused, 7,020/7,020 practice and real-work lines (4,452 read, 2,568 refused with a known reason, none disagreeing with the engine)
- Lines the pictures write (`StepCheck.rewrite()`): 59/59 hand cases (every reason it can refuse), and a fuzz of 5,836 picture actions: 1,456 lines written and 163 full explore flows, every line checked ok by the engine, the same expression as before, and exactly 2 tiles gone per zero pair
- Pictures (`test/pictures.js`): 81 named expressions, every practice and real-work line and 300 generated expressions, in both states at phone and wider widths, with the end shown and hidden: 4,096,658 checks (counts, signs, slots, words in both languages, labels that never touch, chips the engine reads back as the number drawn, 117,646 tap targets of at least 24 px that never overlap, the sorting tray, 684 zero pairs, 8,026 shapes pictures, the group-in-focus option and marks by group id)
- Explore mode and the picture cards for mistakes (`test/explore.js`): 41 eligibility rows, 40 guesses classified, 55 scripted students and 122 random students on the practice problems and typed ones (every written line ok in the engine, one new line per zero pair, no total named before its line is on the sheet, hints at 30 and 60 seconds and none during a break, quick-check limits, config changes, the teacher summary); 414 picture cards through the picture leak tests in English and Spanish (the student's scene drawn as written with no group open, the number line with no landing spot, every word, label, DOM text and aria label checked against the corrected line, each kind's total and the answer), 46 flip demos vouched for by the engine, 300 generated slips: 134,909 checks
- Spanish strings: all 3,196 translated, with matching placeholders; each of the 588 picture, path and skill tree strings (`lab-`, `pm-`, `fd-`, `tree-`, `tx-`, `nm-`, `us-` and the like) has at most 2 sentences and no banned words (`test/strings-selftest.js`)
- Coach server and class totals: 128/128, with the Anthropic API mocked
- AI coach quality check (`test/coach-eval.js`, no key needed): the 60 hand-written slips each flagged and named by the engine, the scorer on 105 made-up practice replies (every one of the seven checks passed and missed at least three times in each language), the report and the cost line, and the whole dry run through the built page in a browser (60 of 60 slips typed, checked and hinted; a made-up key value never printed or written, and not in the environment of the browser's processes), a run stopped with Ctrl-C and a run whose key is refused by a stand-in for the model's service on this computer (both write nothing): 1,785 checks. The real check has not been run: it needs the owner's key (see "Checking the AI coach")
- Skill tree (T1): the old canvas test (`test/tree.js`) went with the canvas in Part A; the explorer's student mode is checked by `test/tree-explorer.js` (the same regions, climbs, lines, chips and map from the page's own data, real states, coming soon behind its switch, tree links only, the mini-map, branch names in both languages) and `test/e2e.js` (every skill and link once across the climbs, keyboard, no sideways scroll from 320 to 1280 px, Spanish, dark, forced colors, `dist/standalone.html`)
- Skill tree progress (T2): all 141 skills can be finished now, none coming soon, 4 open at the start (coming soon is tested on a trimmed catalog); the done rule, locks, the teacher's unlock and the unlock questions, a student who finishes all 141 in order, a 4,000-event fuzz, the card for the teacher at every flag's threshold, the varied and spaced conditions of the done rule, the wheel-spinning guard: 9,331 checks (`test/progress.js`)
- The check-up (T3): 125 skills to ask about (never a question a guess can answer: the classify skills, an association asked alone, the meaning questions and the graph picks are left to practice); 600 simulated students: no skill ever marked known that the student doesn't know, every skill decided with no cap, 81.3% decided right within the 17-question cap under the one-level credit rule (80.9% over Part 3's 104 skills, 83% over part 2's 79; a skill left undecided stays open), the credit rule's probes (`test/diagnostic.js`)
- The questions that unlock a skill (part 2): 137 locked skills planned (121 offer the check; 16 have only questions a guess could answer), the question order, pass, fail with the gap named, stop, retakes with new questions, 400 simulated students: 17,419 checks (`test/unlock.js`)
- The save code (T4): 500 round trips; every one of 7,440 typos and 211 swaps caught, in both versions; 8 characters for a new student, 15 after a first session, 25 to 28 with 10 skills (version 1: 20, 24 and 29); a version 1 code still loads with its skills done; the rocket's two counts round-trip (`test/savecode.js`)
- The card code (ideas step 6, `test/cardcode.js`): 20,000 random cards and the cards of 3,000 random visits through `handoff()` round-trip; every one of 281,356 typos and 8,373 swaps caught on 400 codes, and none of 9,076 dropped and 9,076 added characters read (the test allows 1 in 100); a save code is named as one; a line copied with its "Card code:" label reads; a privacy fuzz (names, problem text, work, dates and class codes added to 3,000 cards never come back); the words of every item; 4 characters for an empty card, 16 for a typical one, at most 34 seen: 51 checks
- The game layer (T5): Regents weights adding up to 100 from NYSED's ranges, streaks and freeze days, abilities, the rocket's parts, upgrades, trail, decorations and journey stops with a next upgrade always in view, 5 original boss problems the engine finishes, the XP kinds (10 alone, 4 with help, never zero, never taken away) and the rocket's half weight for helped solves, and class pacing (ideas step 5: `pace()` on four records and every unit, the session's target and the quest from the paced path): 1,101 checks (`test/game.js`)
- "Which move comes first?" (Algebra 1 plan, Part 2): the ten sort equations verified by the engine (one solution each, every example first line ok), the bins, the state machine (any legal pick accepted, the recommended one marked, never a line of work shown), the unlock rule, mixed sets from a seed, `moveTaken` on the first lines, the count of picked and solved problems that the end of a mixed set is said from: 776 checks (`test/which.js`)
- Generated content (parts 2 to 4): 1,386 practice problems and 1,135 check-up items over 141 skills regenerate byte for byte from one seed, 423 worked examples (303 generated) all finished by the engine (`test/content.js`, `test/examples.js`)
- Spanish: every skill's name and description, with the same math as the English (`test/strings-selftest.js`)
- Find the mistake (`test/find.js`): 510 items in 90 skills out of 1,450 practice problems, each checked again without the module (first flagged line = the planted line, the planted mistake named, three real and different choices), 510 corrected lines accepted and 510 planted lines not accepted by the engine, 2,550 scripted and 600 random rounds, 142,710 texts shown before the fix through the leak guard in English and Spanish: 442,811 checks
- Read aloud (`test/speak.js`): 164 English and 152 Spanish table cases of math read as words, every spelling the engine reads and every key of the math keyboard, 22,047 texts of the app read in their language (never thrown, empty or with a raw symbol left), 20,000 random strings, and the voice choice (never a voice that is not on the device): 178,020 checks
- Math words you can tap (`test/glossary.js`): 48 words, `mark()` over every text students read, every practice problem against every word's example (the leak guard, look-alikes, examples that state the answer), the wording rules on every meaning and example in both languages: 377,887 checks
- Page speed, December 23, 2026 (step Q10; `scripts/load-time.js`, on a machine that was also doing other work; details in [`docs/page-size.md`](docs/page-size.md)): on a slow phone connection the check-up's first card can be used after 9.7 s from `server/index.js` (13.2 s before this step, measured in the same sitting), 7.7 s of it the download; the longest time the page can't answer a tap while it starts went from 5.0 s to 1.6 s.
- Page size and speed, November 13, 2026 (`test/size.js`, `test/build.js`, `scripts/load-time.js`; details in [`docs/page-size.md`](docs/page-size.md)): `dist/standalone.html` went from 4,633.7 KB to 2,694.7 KB raw and from 1,113.0 KB to 889.7 KB gzipped; the target of 1,800 KB is not met by 895 KB. On a slow phone connection Check is usable after 6.6 s from `server/index.js` (25.8 s before this step; the median of five cold loads each, measured on a quiet machine); the target of 3 s is not met by 3.6 s. `test/build.js`: 237 checks (the packed data against the files, the order of the modules, the start script, the comment stripper). After the November 2026 review fixes the page was 2,804.7 KB raw and 920.2 KB gzipped; with the friendly look it was 2,888.9 KB raw and 941.3 KB gzipped; the December 2026 feel review's proposals up to 3.1 bring it to 2,940.5 KB raw and 955.2 KB gzipped, so the target of 1,800 KB is not met by 1,141 KB (load times not measured again)
- Quick review (`test/review.js`): 122 of the 141 skills can be reviewed (993 of 1,450 practice problems can be a question; 16 skills have only questions a guess could answer and 3 only one-line solutions), the picks on hand-made and random records (oldest first, the later-day slot, units mixed, never two from a skill), every question's final answer finished by the engine and every worked line checked, 12 scripted and 300 random students, the save code round trip: 77,888 checks
- Today's session (`test/session.js`): the plan for every one of the 141 skills from the real bank (all 141 get a full session at the start of a visit), every skip rule, the "line 1 done" problem checked by the engine, two short problems of other skills right before the last question, the last question decided on its first Check, a clean session for every skill (all 141 are "done today" after it, for a brand-new student too), 564 sessions played through and 17,461 random events: 106,911 checks
- The Learn lines (ideas step 8, December 13, 2026, `test/learn.js`): all 141 skills, 840 lines and 372 pieces of math, 10,936 leak checks against 2,748 practice problem readings and 1,246 checks that no line says a one-number answer as a word, every line within 12 words, kind, one sentence, its math read by the engine and the same in Spanish: 20,835 checks pass
- Page size after Part 2 of the six improvements, November 12, 2026 (`test/size.js`): `dist/standalone.html` was 4,092.3 KB raw and 1,030.3 KB gzipped (3,913.8 KB and 980.0 KB after Part 1; 3,678.7 KB and 912.4 KB before it); the test fails at more than 50 KB over the recorded size. Today's size is in "Limits of this prototype" below
- Browser tests, November 12, 2026 (six improvements, Part 2): 1,996 checks, with the Quick review (the card beside a loaded save code, a right answer, a miss with its worked lines and the redo, "Not today", nothing typed left in the page's memory, nothing sent) and Today's session (the one start button, a whole session by keyboard only, the last question with no help until its first Check, Stop for now and Keep going, the closing screen, the exit result on the card for the teacher, the same solves inside and outside a session giving the same progress and class messages, Spanish at 320 px, dark, forced colors)
- Browser tests, November 12, 2026 (six improvements, Part 1): 1,732/1,732, with Find the mistake (a round by keyboard only, in Spanish, at 320 px, dark and forced colors, the repeat rule, nothing stored or sent), Read aloud (a stand-in for the browser's speech whose default voice is not on the device: never used), the math words (open and close by keyboard and mouse, the example held back, words on neighbouring lines) and the short card for the teacher (five items or fewer at 320 px)
- Browser tests, October 31, 2026 (Algebra 1 plan, Part 2): 873/873, including the card for the teacher (open by
  keyboard, one row per node, no student input in its text, the teacher notes' copy and node marker), "Which move comes
  first?" (locked then unlocked, the sort by keyboard only, mixed practice with the move picked before line 1 and the
  solve counting as on your own, 320 px, forced colors), the check-up's probe question, the same-pan balance in the
  coach box and under a node (frames, no total, the fade to a button, reduced motion, forced colors), the XP words for
  a solve alone and with help, the done rule's progress line and notes, a stuck skill's smaller-step message, tree
  marks and warm-up offer with no lockout, Dulce's line named as combining terms on one side with the multi-step
  example at hint 3, the "On your tree" strip and "Came up this visit" on a node, the level-3 example of the problem's
  own skill, the five-level hint ladder by keyboard (the solve after it counts as with help), the warm-up's retry,
  answer and "Show me how" paths, the tree tab's order and no text under 12 px, the second Watch picture, the unlock
  check on a locked skill (pass, the gap named, a retake, Spanish on a phone), the rocket (its words, the journey map,
  the next upgrade, a launch), every skill shown in Spanish, the game layer (XP, the streak, a launch, the toolbox,
  the unlock animation), the save code (copy, a typo caught, loading it in a new visit), the check-up (by keyboard, an
  answer it can't read, every answer right, "Not sure yet", "Stop for now", Spanish, phone), progress on the skill
  tree (practice to tree and back, the done rule, working on it, the teacher notes and unlock), the skill tree tab (every
  skill and line once, keyboard only, the details panel, the map review, work and scroll position kept across tabs, no
  page scroll sideways at 320, 390 and 1280 px, Spanish, dark, forced colors, `dist/standalone.html`), the teacher
  view's skills for a typed problem (Step 10), a full flow in Spanish, a teacher making a class while students
  practice, the pictures dev page (every named expression typed in, contrast in light and dark, forced colors, label
  geometry with the real fonts), "Explore with pictures" (full flows by mouse and by keyboard only, a checked line per
  zero pair, guess feedback, hints and breaks with a fake clock, quick checks, the why question with the AI mock and
  offline, Spanish, teacher-view rows, nothing stored or sent, tap targets at phone width, contrast, forced colors,
  reduced motion) and the picture cards for mistakes (the card before any hint for each picture kind, "I'd like a
  hint" and the ladder by keyboard with focus moving to each new hint, the flip demo, the "Yes" after a real fix only,
  the read-only card while the line is edited, a leak scan of the box text and every aria label, nothing read twice,
  the AI mock told what the picture said, Spanish, phone width and rotation, dark, forced colors, reduced motion,
  class bodies with the allowed fields only). They run with no AI coach, a mock Claude page, and the coach server (API
  mocked), at phone and desktop widths
- Regents practice (`test/regents.js`, `test/regents-items.js`): 538 questions from 177 templates (370 multiple choice, 108 two-credit, 47 four-credit, 13 six-credit; 36 on the grid, 12 calculator questions), each finished by the engine; 1,110 wrong choices each flagged and named as its catalog mistake; 411 planted slips each earning the credit its rubric states; the credit rules on hand cases at every level of 2, 4 and 6 credits; 500 sets with 9 questions and one on the grid each, the six-credit question on every third; no question sharing a run of words with the June 2026 exam (hashes only); the pass line 29 / 29 / 29 / 28 / 29 / 29 of 82 from six conversion charts: 2,002 and 20,739 checks
- Page size after Part 3 of the six improvements, November 13, 2026 (`test/size.js`): `dist/standalone.html` was 4,653.0 KB raw and 1,116.0 KB gzipped (4,083.3 KB and 1,027.1 KB before it); the questions were 445 KB of it (54 KB gzipped)
- Browser tests, November 13, 2026 (six improvements, Part 4, screen readers): 2,333/2,333. 70 of them are the screen-reader section (`E2E_ONLY=aria`): 22 recorded snapshots over 8 flows, each one the same on five runs in a row; the page's headings never skip a level at any of them; one check for each of the six things the first reading fixed; and the checklist for a person (`docs/screen-reader-checklist.md`) names every snapshot, quotes only words the page says (207 phrases), and its save code still loads. After the review of this step: the snapshots are taken on a page with a device voice (mocked), so the "Read … aloud" buttons are in them; a line that is edited after a check says "Not checked yet" to a screen reader, as the dimmed mark says to the eye; and two steps of the checklist that could not be followed as written (4.5 and R.6) are now driven on the page the way the sheet says. Nobody has run the checklist with a real screen reader yet.
- Browser tests, November 13, 2026 (six improvements, Part 3): 2,156/2,156, with Regents practice (the button from 8 done skills with the real count and the switch, a right first pick and a pick that is not right, shown work at every credit level, the formula sheet, Stop for now and Keep going, the end screen, the six-credit question in the third set, the short-set rule, no key, markup, mistake id or question id on the page before a pick, a power heard in words, the closed card for the teacher at 320 px after every feature was used once, "custom" class messages with the allowed fields only, keyboard only, Spanish, 320 px, dark, forced colors, nothing stored) and a set beside "Today's session"

These cases were written alongside the engine, so they show it does what it was designed to do. They don't yet show how it handles real student work. `test/real/` is ready for that: add anonymized student work with a teacher's marking (format and privacy rules in [`test/real/README.md`](test/real/README.md)), and `npm test` reports how often the engine agrees and lists every disagreement in [`test/real/REPORT.md`](test/real/REPORT.md). It holds 5 made-up examples for now.

## Publish and share

- **As a Claude Artifact** (current prototype): put the outer HTML around `dist/algebra-step-checker.html` with `node scripts/live-page.js <file>`, check that file on a phone-sized window, and publish it with the `sample` capability (the steps are in `docs/handoff.md`, "How the live page is published"). Viewers sign in with their own Claude account, approve the page once, and their usage pays for the AI coach. Good for demos and teacher feedback; not for real students.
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
| `COACH_RATE_LIMIT`, `COACH_RATE_WINDOW_MS` | `30`, `300000` | Each class at an address may make 30 coach requests per 5 minutes; pages in no class share one count per address. Raise it for a whole class behind one address ([`docs/hosting.md`](docs/hosting.md)). |
| `COACH_ADDRESS_LIMIT` | 5 × `COACH_RATE_LIMIT` (150) | Coach requests per address in the same 5 minutes, all its classes together. |
| `PORT`, `HOST` | `3000`, `127.0.0.1` | Where the server listens. `127.0.0.1` means only this computer; use `0.0.0.0` to reach it from other devices on your network. |
| `COACH_TRUST_PROXY` | (off) | Set to `1` only behind a proxy you run, so the rate limit uses the real client address from `X-Forwarded-For`. The server reads the last entry, so the proxy must set or append the client's address itself (nginx: `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` or `$remote_addr`). |
| `CLASSES` | (on) | Set to `off` to turn off class codes and the Teacher app (`/teacher`). |
| `CLASS_DATA_FILE` | `server/.data/classes.json` | Where class totals are kept (already in `.gitignore`). |
| `CLASS_MAX` | `500` | Most classes the server holds at once. |
| `CLASS_CREATE_LIMIT` | `5` | New class codes per address per hour. |
| `CLASS_EVENT_LIMIT` | `600` | Student messages (a problem's first Check, finishing it, leaving it) per address and class code together per 5 minutes, above a fast class (about 450); also code checks and deletes per address. |
| `CLASS_STUDY` | (off) | `on` keeps a record by class number for the Teacher app's class plan. **Only after the school's written yes** ([the decision page](docs/privacy/student-progress-decision.md), section 1.12). Never in `SCHOOL_MODE`. |
| `CLASS_STUDY_KEEP` | `30` | How long those rows are kept: 30 days, or an end date like `2027-06-20`, at most 180 days ahead. |
| `CLASS_STUDY_DIR` | beside `CLASS_DATA_FILE` | Where each class's record file is kept. After you switch the record off, leave this and `CLASS_STUDY_KEEP` as they were until the rows are gone, so they are deleted on time. |
| `CLASS_STUDY_LIMIT` | `3000` | Messages with a class number per address and class code per 5 minutes. |
| `CLASS_FLOOD_LIMIT` | `1500` | All student messages from one address per 5 minutes, so two or three classes behind one school address fit. |
| `CLASS_DASH_LIMIT` | `120` | Dashboard loads per address and class code per 5 minutes (a dashboard open in class refreshes every 45 seconds, about 7). A sign-in try to the Teacher app counts here too, so a key can't be guessed quickly. |
| `CLASS_TZ` | `America/New_York` | The school's time zone: Today and Yesterday are the school's days (the date only is kept). |
| `CLASS_SLIPS`, `CLASS_SLIP_MIN` | (on), `3` | Keep each problem's slip counts and show its top slip once that slip came up 3 times or more in the period; `CLASS_SLIPS=off` keeps and shows none. |
| `SCHOOL_MODE` | (off) | Set to `on` for school mode: the page is sent with the AI coach, the photo reader and the teacher view turned off, and one line on it says the coach is off. The coach route answers no one. Class totals still work. |

### School mode

Some schools want the checker without any AI. Whoever hosts the page turns this on; a student's link can't.

- With this server: start it with `SCHOOL_MODE=on`. The page it sends has no AI coach, no photo reader and no teacher
  view, one line on it says "Your school turned off the AI coach. The checker and the built-in hints still work.", and
  `POST /api/coach` answers 403 even with an API key set.
- On a static host (no server at all): upload the folder `dist/school/` as it is. Its `index.html` is the student page in
  school mode, and it loads its fonts and math.js from the same folder (`fonts/`, `math.js`), so no other host (Google
  Fonts, the jsDelivr CDN) sees a student's address and a school's web filter can't block half the page. `npm run build`
  writes the folder; `dist/school-teacher.html` (below) is never uploaded.
- The teacher's copy: `dist/school-teacher.html` is the same page in one file, with the fonts and math.js inside, school
  mode on and the teacher view's switch kept (answer keys, the projector view, the adult brief). Give it to the teacher
  to keep on her own computer and open from there; it needs no network. Never put it on the class's host: it shows
  answers to anyone who opens it.
- `node scripts/school-page.js` still writes `dist/school.html` (the standalone page with the school line, loading its
  fonts and math.js from Google Fonts and jsDelivr) for a host that wants that one file.

A teacher's links work on the folder's page as on any copy (`?skill=`, `?standard=`, `?set=`, `?p=`, `&unit=`); `?regents=1`
opens a Regents-format practice set at once, every topic mixed in (`&day=1`: "Like the real day"). The one-page guide for
a teacher in a school trial is [`docs/trial-teacher-guide.md`](docs/trial-teacher-guide.md).

How to host either one for a school trial, step by step: [`docs/hosting.md`](docs/hosting.md).

The server sends every page the same way as the folder: `/math.js` and `/fonts/…` come from the server itself (from
`dist/school/`), never from another host.

The math engine, the built-in hints, the pictures, the skill tree and class totals work as before. Nothing in the
address (`?school=0`, `?teacher=1`) or the browser's storage turns school mode on or off.

### What it logs and keeps

Nothing a student types or uploads is stored or logged. Each request logs one line with its time, path (class codes replaced by `:code`, a path the server doesn't know by `(unknown)`), task, model, status and duration. Client addresses are kept in memory only for the rate limits and dropped when their window ends. Photos and prompts go to Anthropic's API to produce the answer, as they do in the Artifact version. The only thing the server keeps is class totals (next section). Before real students use a hosted copy, the school needs a data-privacy agreement under NY Education Law 2-d (see Privacy below).

## Checking the AI coach

`scripts/coach-eval.js` checks how good the AI coach's hints are. It needs your own API key, so it has never been run on a real model in this repo: you run it.

```bash
npm run build
node --env-file=.env scripts/coach-eval.js      # the key from the .env file `npm run serve` uses (Node 20.6 or newer)
```

Or with the key in the shell: `ANTHROPIC_API_KEY=sk-ant-... node scripts/coach-eval.js` (the key then stays in the shell's history; `.env`, or the `read -rs` line below, keeps it out). With no key it prints one line, runs nothing and writes nothing. The script only looks at whether the key is set; it never prints it or writes it anywhere.

**Step by step, for the owner** (about 10 minutes, a few minutes of it waiting):

1. Once on this computer: `npm ci`, then `npx playwright install chromium` (the check drives a real browser).
2. Put the key in a file named `.env` at the top of the project, as one line: `ANTHROPIC_API_KEY=` and then the key. Paste it in a text editor. `.env` is in `.gitignore`, so it is never committed. Or, in a bash shell, type `read -rs ANTHROPIC_API_KEY && export ANTHROPIC_API_KEY`, paste the key and press Enter: nothing shows and nothing goes into the shell's history.
3. `npm run build`, then `node --env-file=.env scripts/coach-eval.js` (`--env-file` needs Node 20.6 or newer: `node --version` says which you have; on Node 18, use the `read -rs` line of step 2, then `node scripts/coach-eval.js`). Add `--price-in X --price-out Y`, your model's price in dollars per million tokens, to get the cost in the report.
4. Read `docs/coach-eval.md`: the pass rate first, then every miss, and every hint that wrote out the corrected line for the student.
5. Commit `docs/coach-eval.md` alone. Before you commit, `git status` must not list `.env`.
6. **Never print the key.** Not with `echo`, `cat .env`, `env` or `printenv`, and never in a screenshot, an issue, a pull request, a commit message or a chat (with a person or an AI). If it was shown anywhere, delete it in the Anthropic Console and make a new one.

- **What it sends:** 60 slips written by hand for this check (`scripts/coach-eval-slips.json`): every unit, 30 in English and 30 in Spanish, each one a problem and a line of work with one mistake the math engine names. No student's work, no names, nothing from `test/real/`. One of them is `3x + 5x + 4 = 20 → 2x + 4 = 20`.
- **How:** it starts the coach server on your computer, opens the built page in a browser and does what a student does for each slip: types the problem and the lines, presses Check, presses "I'd like a hint". So the hint comes from the page's real prompt, and the page's own guard decides whether it is shown.
- **What it checks on each hint, seven things:** it does not give the answer away, at most two sentences, no banned words, the right language, lines named by number ("line 2"), it asks a question, and it is about the mistake the engine named. That last one is a rough check (it looks for a few expected words; a hint for which the coach itself picked another named mistake is a miss whatever its words), so read the misses before counting them. Three more are rough and the report says so: "asks a question" only looks for a question mark that ends a sentence (the question need not come last), the leak check is the page's own guard, which looks for the final answer only, and "names lines by number" passes a hint that points at no line.
- **Two counts beside the seven checks:** how many hints pointed at a line at all, and how many wrote out the corrected line for the student (the engine accepts a piece of math in the hint in place of the flagged line). A hint like "…and you get 8x + 4 = 20, ok?" passes all seven checks, so these replies are listed in full for you to read.
- **What it writes:** `docs/coach-eval.md` only: the pass rate of each check, by language and by unit, every miss with the slip and the coach's reply, how many replies the page's guard refused, and the size of the run. That file is not in the repo until you run the check and commit it.
- **When it writes nothing (exit code 1, the last report stays as it was):** when you stop it with Ctrl-C or the browser closes before the end, and when no slip got a reply from the coach (a mistyped or expired key, the model's service down). When only some slips got no reply, the report says how many under its first line and leaves them out of the pass rates.
- **Where the key goes:** to the coach server the script starts on your computer, and from there to the model's service. The browser the script opens is started without it.
- **What one run takes:** 60 calls to the model for hints (`COACH_MODEL_QUICK`), one per slip, a few minutes in all. About 114,000 tokens sent (about 1,900 per hint: the prompt carries the list of mistakes) and about 2,200 received, counted from the prompts the page writes at about 3.5 characters per token. No worked examples and no photos, so the larger model is never called.
- **The price is not in this repo.** The report gives the sum to do with your model's price per million tokens, or does it for you when you give both prices in dollars per million tokens: `--price-in X --price-out Y`.
- **To try it with no key:** `node scripts/coach-eval.js --dry-run` runs the same path with made-up practice replies in place of the model. It never writes `docs/coach-eval.md` and no call leaves your computer. `npm test` does this too (`test/coach-eval.js`, about 30 seconds), along with the checks of the scorer.

Other options: `--date 2026-11-12` (the date in the report; today when left out), `--only lin-1,lin-2`, `--limit 10`, `--workers 4` (four slips at a time), `--out some/file.md`.

## Two apps: Student and Teacher

The project has two apps. The class server (`server/index.js`, `npm run serve`) serves both:

| App | Where | For |
| --- | --- | --- |
| **Student app** | `/` on the class server (also `dist/standalone.html` on any web host, and the Claude Artifact) | Practice, one step per line. It works at home on its own: no class code, no sign-in. |
| **Teacher app** | `/teacher` on the class server (`/teacher/` and `/teachers` lead there too) | Sign in to your class with its class code and teacher key; class totals, "What to reteach tomorrow", links for your class, card codes. English only. |

**How a teacher starts:**

1. Someone hosts the class server, on the school's network over HTTPS (it is not hosted anywhere yet; the README's
   "AI coach server" says how to run it, and the privacy review's checklist says what a school needs first).
2. Open `/teacher` and press **Make a class code** under **Make a new class**.
3. Save the class code and the teacher key the screen shows (**Copy the code and key**, or **Print**). You sign in
   with them, and the key can't be shown again. The private sign-in link (`/teacher#c=…&k=…`, **Copy my private
   sign-in link**) is optional: it signs in with one click, and it carries the key, so keep it private.
4. Share the student link the screen shows (`/?class=K7M2QX`), or just the code.
5. Next time, open `/teacher`, type the class code and the teacher key under **Sign in to your class** and press
   **Sign in**. **Sign out** (top right) forgets them on that computer.

**How students use it:**

- **At home, on their own:** open the student app. No code and nothing to sign in to; nothing is counted.
- **As a class activity:** open the teacher's link, or press **Join a class** and type the code ("Doing this in class?
  Type your class code, or press Cancel to practice on your own."). A bar says the teacher sees totals for the whole
  class, not their name or work. **Leave class** stops the counting.

No accounts and no passwords. The class code is not a secret (students type it); the teacher key is long and random
(144 bits) and the server keeps only a hash of it. In the Teacher app the key lives in the page's memory while it is
open: never in the browser's storage, a cookie, or the address after a typed sign-in, and it is sent only in the
request's `Authorization` header. A wrong code or key gets one line that doesn't say which part was wrong, and too many
tries are refused for a while (the dashboard's own budget, `CLASS_DASH_LIMIT` below; the line says how long to wait).
On the class server the student app's closed **For teachers** box at the bottom ends with one link to the Teacher app;
the Claude Artifact, which has no server, has none.

## Teacher dashboard (class totals)

**New to the app?** [`docs/for-teachers.md`](docs/for-teachers.md) is one page on using it with a class: where the card for the teacher ("Card for your teacher") and the teacher notes are, what "Recheck on paper another day" and the check-up's credits mean, how save codes carry progress between days, how a session or a Regents practice set fits a period, and what is and is not kept.

Teachers can see how their class is doing without collecting names or student work. It works on the coach server, with or without an API key.

1. Open the Teacher app, `http://127.0.0.1:3000/teacher` (or the link at the end of the closed "For teachers" box at the bottom of the student page), and press **Make a class code**.
2. Give students the link (`/?class=K7M2QX`), or the code to type after pressing **Join a class**. The student page shows a bar: "Your teacher sees totals for the whole class, not your name or your work." Students can leave the class at any time.
3. Save the class code and the teacher key: you sign in with them (**Sign in to your class**), and the key can't be shown again. The dashboard shows the totals for today, the last practice day, the last 7 or 30 days: problems finished, problems started but not finished, and the mistake types that came up most. Anyone with the code and the key, or with the optional private sign-in link, can see the totals, and a lost key can't be recovered. Since trial step 6 it also shows **How students finished** (first try, a mistake fixed alone, with help, the solution shown, the answer alone, and how many problems with a mistake or help were fixed alone), and **Download these totals (CSV)** saves the view's numbers as a file, made in the browser, so a term's numbers can be kept past the 30 days.
   **Plan the next class** is always on the dashboard, whatever days the tables show (step R9; "What to reteach tomorrow" used to show in the 7-day view only, and the warm-up link under "Last practice day" only). In it, **What to reteach tomorrow** reads the last 7 days: the three mistake types that came up most (not "Other or unclear", and not a type that came up in only one problem), each with the app's own guiding question for it and three warm-up problems, easiest first, under **Warm-ups (3)**. **Print for the board** prints a sheet for the class titled "Warm-ups" (each type in the words the app uses with students, its question and its warm-ups; no class code, names or counts), then the answers starting on a new page. With fewer than 5 mistakes in the 7 days, not counting "Other or unclear", one line says there is too little to choose from. It reads the same counts as the table; the server sends nothing new for it.
4. **Delete all class data** deletes the class code and every total at once.

**Teacher links: send a class to one skill or standard.** No account is needed. Add one of these to the student
page's address and share it:

- `?skill=lin-distribute`: up to 10 problems of that skill.
- `?standard=A.REI.3`: up to 10 problems from the skills under that NYS Algebra I standard.
- `?set=lin-3,lin-4,expr-2`: exactly these problems, in this order (up to 12). In the teacher view, "Copy a link to
  this problem" and "Copy a link to this skill" copy a ready link for the problem on the sheet.
- `?p=Solve%203x%20%2B%205%20%3D%2020&p=Factor%20x%5E2%20-%209`: your own problems, one `p=` for each (up to 12, each
  written with `encodeURIComponent`). The page reads each one as "My own problem" does; one it can't read is left out,
  and one line tells the student how many. They count as "custom" in class totals.

The easiest way to make one is in the Teacher app (`/teacher`, English only), under **Links for students**: **Make a
link to one skill**, or **Make a link to a standard, a worksheet or a unit**, where you pick a standard, paste problem ids or the teacher view's links, or type a worksheet one problem per line (the
checker reads it there, in your browser, and names each line it can't read before you share the link), add your class
code if you like, and press **Copy link** (where the browser does not copy, the link is selected for Ctrl+C).
The page opens on Practice with the set under "From your teacher" and its first problem ready. Join a teacher link to a
class code with `&` (`/?class=K7M2QX&skill=lin-distribute`). Every link, with how many problems it opens, is in
[`docs/teacher-links.md`](docs/teacher-links.md). The set is in the address only: nothing is stored or sent, and the
link holds problems, never anything about a student.

**Class pacing: follow the unit you are teaching.** This works on the full page (`dist/full.html`) only: the core page
(`dist/standalone.html`, the one `/` serves) has no path for a unit to steer, opens as usual with `unit=` in its
address, and the Teacher app hides its **Unit** picker while it links to the core page. Which page your teachers get is
the owner's choice (`core` in `src/look-config.js`). Add `unit=` with a skill tree region to any student link, or use
it alone: `/?unit=quadratics`, `/?class=K7M2QX&unit=linear-equations`. Each region's name and a few plain words work
too (`equations`, `stats`, `Lines and graphs`; the list is in [`docs/teacher-links.md`](docs/teacher-links.md)). Each
student's "Next on your path", today's quest and "Today's session" then pick skills of that unit. When the unit's
skills still need others, they pick the skills that lead into it, nearest first, and one line says "This skill comes
first." (on the check-up's last screen, the session's card and the lesson); when nothing is left in the unit, the usual path comes back with one line. The skill tree tab opens on the
unit when the student has a skill there to practice now (else on the world map, as usual), and regions off the way say
"Your class is on …", but nothing is locked. With a set, typed problems, a skill or a standard in the same link, those
are the Practice list and the unit steers the path. A unit the page does not know shows one kind line, and the page
works as usual. **Make a link to a standard, a worksheet or a unit** has a **Unit** picker, and its choice **A unit
only** makes a link that only sets the unit. Only students who open a link with the unit follow it, so share that link in place of the plain join
link. Nothing about it is stored or sent.

**Card codes: read a student's card from your desk.** This works on the full page (`dist/full.html`) only: the core
page's card (`dist/standalone.html`, the one `/` serves) makes no code, so the Teacher app leaves out **Read a card
code** while it links to the core page. The card behind **Card for your teacher** on the full page ends with one line,
"Card code: 5D5S-02GG-80ZB-D" (4 characters for an empty card, 13 to 19 for a typical one). Type it into **Read a card
code** in the Teacher app (`/teacher`) or in the teacher view, and the same card (at most five items) appears on your screen, drawn by
the same code the student page uses. Any case, spaces and dashes are fine, and so is a line copied with its "Card code:"
label; one mistyped character or two swapped ones are caught, and a save code typed there by mistake is named as one (a
card code typed into the student's save box is named too). On a class dashboard the box sits right under the totals. The code holds only what those lines show (skill
and mistake ids and counts, "Started, not finished: n" with its mistake among them: no name, problem, work, answer or date) and is read in your browser; nothing is stored or
sent (`src/cardcode.js`, [`docs/for-teachers.md`](docs/for-teachers.md)).

**Print pack: fresh problems on paper.** These buttons print a sheet with the browser's own print (or save it as a PDF):

- Under "Details" on the card behind "Card for your teacher": **Print a recheck sheet (no answers)**. Two fresh problems
  for each skill on the card's "Recheck on paper another day" list, for the paper check another day.
- In the same place, **Print an exit ticket (no answers)**: up to three fresh, short problems on the skills worked on in
  this visit (the last problem's skill first), printed twice on one page so it can be cut in half. The problems share
  each half page, and each one's room to write takes what its words leave (at least half an inch).
- And **Print a "Find the mistake" sheet (no answers)**: three or four "Find the mistake" problems of those skills,
  each a student's work with a slip, its lines numbered, then "Which line has the slip? What happened? Write the line it
  should be." with three choices and room to write. Only problems the app offers in "Find the mistake" are used, with
  the same fair choices.
- In the teacher view, the **Print** row: six fresh problems of the open problem's skill; and the **More to print** row:
  the exit ticket and the "Find the mistake" sheet, and under them the skills each sheet is on. Each sheet has three
  buttons: print it, print the same sheet with its answer key, and **New problems**. The key is always for the sheet just
  printed; only "New problems" (or a problem of the sheet opened on screen since) makes another sheet. A key is printed
  only from the teacher view, in English, on a page of its own:
  first the skills the sheet covers, then the answers (for the worksheet: the slip's line, the letter with the words the
  sheet shows for it, and the line it should be). The link maker on `/teacher` says how to get there for one skill.

"Fresh" means problems the student has not opened, been asked or been shown in this visit (in a warm-up, the Quick
review, a check-up, Today's session or "Find the mistake"), from the generated practice pool first; a problem already
on a sheet in this visit comes back only when no other is left, so an exit ticket and a worksheet printed one after the
other share no problem while the skills have others. Graphs, meaning questions and sorting questions need the screen and are never printed, on
any sheet (so 109 of the 141 skills can be printed; 108 have an exit ticket and 96 a "Find the mistake" sheet). The
student sheets are in English or Spanish, like the page, and print dark ink on white paper even when the screen is
dark. Nothing about the student is on a sheet. Each copy of the exit ticket has a blank "Name ____  Date ____" to fill in
by hand (on paper only: the app never asks for a name); the other sheets have none. Nothing is stored or sent.

**Helping with a line: a brief for the adult.** With the teacher view on, a flagged line gets a short brief for the
adult sitting next to the student (a tutor, a parent, the teacher): what happened, where to look in the student's own
line, one question to ask, the move to make, and that move with other numbers. It never holds the corrected line or the
answer (the checker tries every piece of math in it in place of the flagged line, and leaves out any that would work),
and it ends with "Let the student write the line again." It is in English, like the rest of the teacher view.

**Regents practice "Like the real day".** A switch under the Regents practice button. A set started with it on is
taken as on the exam day: one question at a time with bigger text, the formula sheet open, Read aloud, and no hints,
examples or coach. A choice is picked once, and shown work is handed in instead of checked. How each question went is
shown only on the end screen. Nothing is timed.

**Reading level.** Every story, hint and button a student reads is scored for reading level in English and Spanish
(`docs/readability.md`), and `npm test` keeps each longer text at grade 8 or below and each kind of text at about
grade 6 on average (rule 5). Today every kind averages grade 3 or below.

**Projector view.** With the teacher view on, a "Find the mistake" round has a "Show on a projector" button: the
round alone across the whole screen, its problem, lines, question and choices at 32 px or more, for a class to read and
talk through together. Escape or "Leave projector view" ends it, and so does the browser's Back button when it goes to
the skill tree.

**The first hint on its own** is a switch that stays off (`hints.autoFirst` in `src/steps-config.js`): the first
hint waits behind "I'd like a hint", so the student tries first.

**The teacher view (shows answers)** is offered only with the teacher's link: open the student page with `?teacher=1`
added to its address (`/?teacher=1`, or `&teacher=1` after another setting, as in `/?lang=es&teacher=1`), and the
switch appears in "For teachers" at the bottom of the page, with Teacher notes, Map review and "Make a link for my
class". Without it none of these is in the page and the teacher view stays off. Where the address can't be changed (a
Claude Artifact inside claude.ai), type the teacher word in the "Teacher word" box under "For teachers" and press
**Show the teacher tools**: they appear for that visit only. The word is set in `src/look-config.js` (`teachers.word`)
and printed nowhere else; what is typed is never stored or sent. The view starts off on every visit, turns off by
itself when the problem changes, and nothing about it is stored in the browser. An assignment link (`set=`, `skill=`
or `p=`) never turns it on. The link and the word keep students from finding it by accident; they are not a
password.

How it counts:
- A problem counts as finished when every step checks out.
- It counts as not finished when the student checked at least once and then moved on or left the page. It moves to finished if the student comes back and finishes.
- Each mistake type counts once per problem.
- The untouched sample work and its planted mistakes are not counted.

What the server keeps is only counts per class code per day. Days older than 30 are deleted automatically, and a class with no practice for 30 days is deleted with its code. The full privacy review, with the risks and a checklist for real use, is in [`docs/privacy/privacy-review.md`](docs/privacy/privacy-review.md). A data-privacy agreement template for schools is in [`docs/privacy/data-privacy-agreement-template.md`](docs/privacy/data-privacy-agreement-template.md).

## Skill map

`data/skills.json` breaks NY Algebra I into 141 small skills, each one something a student can learn in 10-15 minutes: 21 grade 6-8 foundations, 118 Algebra I skills and 2 enrichment skills outside NY Algebra I (kept because practice problems use them). The Algebra I units are at the brief's cap of 120 skills. Each skill has its standards, prerequisites, common mistakes (ids from the catalog in `src/problems.js`), planned mistakes not yet in the catalog, and how well the checker handles it today: 67 checkable, 74 partial, none not yet (`docs/skill-map-engine-notes.md` has each one).

- **Every practice problem is tagged** with the skill it practices first, then any other skill its solution uses that isn't already a prerequisite. Every skill the checker handles step by step has at least one practice problem. The teacher view shows the current problem's skills.
- **Typed problems get skills too** (Step 10): `StepCheckData.skillsFor()` reads a typed problem's shape (a linear equation with parentheses, a trinomial to factor, a quadratic that factors or not, and so on) and gives skill ids the same way, main skill first. The teacher view shows them as "Skills (from the problem's shape)", or "Skills: not sure for this problem" when the shape is one it doesn't know (like x³ = 8). A quadratic that factors over the integers lists factoring first, and the formula second when the x² number isn't 1; one that doesn't factor lists the formula only; "by completing the square" always means completing the square. Every built-in practice problem, typed in, gets back one of its own skills (`test/typed-skills.js`). The checker never uses these skills to decide right and wrong.
- **The skill tree tab draws the whole map** (T1), and its **map review for teachers** switch shows each skill's id, problem count, standards, checker support and mistakes, so the map can be reviewed on the page too.
- **Teacher review:** [`docs/skill-map-review.md`](docs/skill-map-review.md) lists every skill with its mistakes and a blank "OK / change" column. 22 questions for a teacher each have a **Default** the map follows until a teacher changes it.
- **Engine notes:** [`docs/skill-map-engine-notes.md`](docs/skill-map-engine-notes.md) says what the checker does with each skill, found by running it.
- **Checks:** `npm test` fails if a skill or tag is malformed, a prerequisite loops or repeats, a planted mistake the engine names isn't one of its problem's skills' mistakes, or the review docs are out of date (run `node scripts/skill-map-review.js` after editing the map, the engine notes or `src/problems.js`).
- **Next:** mastery estimates by skill come with the AI tutor step. That and other follow-ups are starter issues 8 and 10 (11 is done except the small gaps listed under it) in [`docs/starter-issues.md`](docs/starter-issues.md).

## Build with GitHub Copilot in the cloud

1. Push this repo to GitHub (the Copilot files must be on the default branch).
2. `.github/copilot-instructions.md` tells Copilot the project's rules; `.github/workflows/copilot-setup-steps.yml` prepares its cloud workspace and runs the tests.
3. Create issues from `docs/starter-issues.md` and assign them to **@copilot**. It works in GitHub Actions and opens a pull request; CI runs every test on it. Review and merge.

## Screen readers

A blind student uses a screen reader: a program that reads the page aloud and is driven from the keyboard or by touch. Two things check the page for it.

- **By a person:** [`docs/screen-reader-checklist.md`](docs/screen-reader-checklist.md) is a script of about 35 minutes for a teacher or a tester who has never used a screen reader. It says how to turn on NVDA (Windows, free) and VoiceOver (iPhone or Mac), the few keys or gestures needed, and then walks through 9 flows step by step with what should be heard at each step, two of them in Spanish, plus how the page's own Read aloud button behaves next to a screen reader. Since December 2026 it also covers the steps box under "My own problem", the print buttons and the card code on the card for the teacher, the "Like the real day" switch, the Learn lines and (flow 9) a link from a teacher that ends with a finished skill and its save code. **Nobody has run it yet.** It has to be run by a person: only a person can say how the page sounds. The browser tests drive flow 9 on the page as the sheet writes it, so its steps stay true.
- **Automated:** `test/aria/` holds 22 recorded snapshots of those 8 flows (type a problem and check it, the hint ladder, the skill tree's map and one region, the quick check-up, Find the mistake, Today's session, a Regents-format question, the card for the teacher). A snapshot is what a screen reader is given: each thing's kind (button, heading, list), its name, its state, and the order. The browser tests compare the page with them, so a button that loses its name or a heading that moves fails a check. They prove names, kinds and order, not how it sounds. Run them alone with `E2E_ONLY=aria node test/e2e.js` (about 15 seconds). After a change that is meant to change what a screen reader hears, re-record with `ARIA_UPDATE=1 E2E_ONLY=aria node test/e2e.js`, look at the changed files, and say so in the commit message.

Reading the first snapshots found six things, now fixed: a line's text box did not say its status when it had the focus ("Take another look at line 1" was only beside it); "look again" was read a second time after it; the math keys under an answer box in the check-up and the review were a group named "Your turn" / "Your final answer"; "Starting at" was read twice on the card for the teacher; the heading of the box at the top of Practice skipped a level; and "See credits by part" was read with its triangle. Five more need a design decision and are listed at the end of the checklist.

## Browser support

The student page unpacks its own data with `DecompressionStream`, which every current browser has built in. The first versions that have it:

| Browser | First version | Released |
| --- | --- | --- |
| Chrome, and Chrome on Android and Chromebooks | 80 | February 2020 |
| Edge | 80 | February 2020 |
| Firefox | 113 | May 2023 |
| Safari on a Mac | 16.4 | March 2023 |
| Safari on iPhone and iPad (every browser there uses Safari's engine) | iOS / iPadOS 16.4 | March 2023 |
| Samsung Internet | 13 | 2020 |

These versions are from memory of MDN's compatibility table. MDN could not be reached from the machine this was written on, so check them against <https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream> before quoting them to a school. What was tested here: Chromium (Playwright's, a current version), and Chromium with `DecompressionStream` taken away.

An older browser does not get a blank page. It gets the page's title and one plain message, in English or Spanish: "This browser is too old for this page. Please open the page in a newer Chrome, Edge, Firefox or Safari." The devices most likely to see it are iPhones and iPads that cannot go past iOS 15 (iPhone 6s and 7, the iPad Air 2, the iPad mini 4), and school computers held on Firefox ESR 102. The Teacher app (`/teacher`) does not need `DecompressionStream`.

## Limits of this prototype

- One letter, or a system of two straight-line equations in two letters, plus function notation, exponential functions and geometric sequences, data lists, graph problems on the grid and meaning questions (Algebra 1 plan Parts 3 and 4). No linear-quadratic systems yet.
- Handwriting reading can misread messy work, which is why students confirm every line.
- Explore with pictures covers like terms with one letter, whole numbers, powers up to x², 2 to 8 terms and no parentheses left, or parentheses with a minus or nothing in front, which the panel opens first (**Open the frame**). Fractions, decimals, two letters, x³ and like terms inside equations come later. Its thresholds (wait times, misses, quick-check limits) are first guesses until classroom tries.
- Like terms practice starts each level with the V5 pilot problems (`anchors` in `src/pictures-config.js`), then generated ones. A negative number times parentheses like −2(x − 4) gets the picture cards for mistakes but not the explore panel or the practice tab yet. There is no later-day check in the app: the teacher rechecks on paper from the "Recheck on paper another day" list on the card for the teacher (memory only, nothing stored or sent). "Subtract A from B" (and "Resta A de B") is read as B − (A); "the difference of A and B" wording is not read yet.
- Pictures for mistakes cover like-terms slips on "Simplify" problems with one letter and whole numbers: a minus or a number outside the parentheses that reached only part of a group, a dropped minus, a number merged into an x term, x merged with x², a power raised when adding, a sign slip inside one kind, and sizes added. Equations, x³, two letters, fractions and decimals, a term left out, x·x written as a product and a reversed subtraction get the text hints exactly as before, and so does a fourth slip in one problem (at most 3 cards per problem). An arithmetic slip can look like a sign slip by chance (about 8% of random slips); the number line of the written jumps is still a fair nudge then.
- Read aloud depends on the device: it needs a voice the browser reports as its own (on the device) for the page's language, and shows no button without one. No test browser has voices, so nobody has heard it yet: listen to a few problems in each language on the school's devices before relying on it. It has no button on the warm-up, the questions that unlock a skill or the "What's next?" panel.
- Find the mistake offers 510 problems in 90 of the 141 skills. The other 51 skills have no problem with a named slip and two fair other choices yet. Its hand-checked lists (which choices could describe the same line) are a first pass for a teacher to confirm. 284 of the items show only two lines.
- The Quick review needs a save code from an earlier day (nothing is stored, so only a code tells the page what was finished before). It can ask about 122 of the 141 skills; the other 19 have only pick-one questions or one-line solutions. Its graph and data questions are typed answers with no grid on the card.
- Today's session picks its numbers from first guesses in the config (4 practice problems, 2 review questions, two mixed problems); no classroom has tried them yet. A stopped session can be picked up again for the rest of the visit, not given up.
- AI hints can take a few seconds; worked examples take longer because each one is verified. On the coach server, hints stop after 10 seconds and examples and photos after 30, then the page falls back to built-in hints.
- Regents practice gives a likely credit, not a rating: the sentence follows NYSED's General Rules as far as the math engine can see. It cannot check an explanation or a label ("your teacher checks this"), cannot see whether a required method was used, and on systems, graphs and data lists a slip keeps only the credit the work had already reached (or "a teacher would decide"). Which mistake counts as computational or conceptual is our reading of the Rating Guide, for a teacher to confirm (`docs/regents-practice.md`). The exam's figures from NYSED's Educator Guide are as quoted in the owner's prompt, not yet checked against NYSED. No question shows a picture to read, and the grid marks points without drawing lines.
- The page is 4,044.7 KB raw (1,257.2 KB gzipped; 3,984.0 KB and 1,241.5 KB before steps D3, C2, Q14, B and T5 (earlier help, a later day, one name for one thing, the winter looks, the record by class number, switched off), 3,930.6 KB and 1,229.0 KB before steps Q8, Q4 and C1 (typing on a phone, the save code and coming back, what counts toward done), 3,869.8 KB and 1,211.8 KB before steps Q2, Q12, Q6 and Q13 (Next in view, Regents and the picker, the session's steps, the other ways to practice), 3,801.7 KB and 1,190.2 KB before steps Q10, Q1, Q7, Q16 and Q11 (loading, no dead ends, help in view, short skill names, the skill search), 3,757.8 KB and 1,164.2 KB before step A2's new questions, 3,603.1 KB and 1,126.9 KB before steps R5b, R6 and R7 of the "Trail" rebuild (the win moments after their review, the check-up and session screens, the Skill tree tab) and step Q3 (slips named as what the student did), 3,541.6 KB and 1,114.0 KB before the "Trail" rebuild's steps R1 to R5 and the rounding step A1, 3,497.4 KB and 1,118.3 KB before the "Marked Work" redesign's second pass, 3,445.8 KB and 1,101.7 KB before the opening check-up, the Teacher app's sign-in and "I get lost here" of December 20 and 21, 2026, 3,423.2 KB and 1,094.3 KB before the student-side polish of December 18, 2026, 3,362.0 KB and 1,077.9 KB before main's changes of December 18, 2026 and "What is it asking?", 3,157.8 KB and 1,024.2 KB before the Simplify review's version 1 prototype was merged in, 3,131.4 KB and 1,006.2 KB before ideas step 8, 3,125.9 KB and 1,004.6 KB before ideas step 7, 3,106.4 KB and 999.4 KB before ideas step 6, 3,099.1 KB and 997.5 KB before ideas step 5, 3,078.7 KB and 992.2 KB before ideas step 3, 3,042.3 KB and 982.1 KB before build steps 7 to 10 and ideas steps 1 and 2 of December 2026, 2,992.2 KB and 968.6 KB before build steps 1 to 6, 2,888.9 KB and 941.3 KB before the December 2026 feel review's proposals up to 4.7, 2,804.7 KB and 920.2 KB before the friendly look, 2,694.7 KB and 889.7 KB before the November 2026 review fixes) and takes about 6.6 s on a slow phone connection before Check can be used. The targets of 1,800 KB and 3 s are not met (the size target not met by 2,245 KB); the ways to get there (packing or minifying the page's code, starting before all the data has arrived) are the owner's decision ([`docs/page-size.md`](docs/page-size.md)). A browser older than the versions under "Browser support" gets a plain message, not the app.
- Screen readers: nobody has listened to the page with one yet. The recorded snapshots prove names, kinds and order on 8 screens, in English, with the built-in hints; the checklist for a person has not been run, and five things it lists need a design decision.
- The AI coach's hints have never been through the quality check: it needs the owner's key. Four of its seven checks are rough, and it looks at the first hint only.
- Not ready for real students: the teacher dashboard and the privacy documents still need a school's review and a signed data-privacy agreement. Class totals are a guide: anyone with a class code can add counts.

## Privacy

The page stores no student work. Practice with made-up work only; don't upload names or personal details. Nothing is
stored in the browser. Explore with pictures keeps its record (taps, guesses, quick checks, the why
question) only in the open page for the in-page teacher view; nothing is stored or sent. The picture cards for
mistakes add nothing: which picture showed, whether the flip or a hint was pressed and whether the line was fixed live
only in the open page's teacher view. Find the mistake keeps ids, counts and yes / no for the visit (the student's own
words and typed line are dropped when the round ends) and sends nothing. Read aloud speaks only with a voice the
browser reports as being on the device, so the words stay on the device (that report is the browser's own; the app
cannot check it), and keeps no record. The math words keep no record of what was tapped. The Quick review and Today's
session keep skill and problem ids, counts and yes / no for the visit (a typed review answer only while it is on
screen) and send nothing of their own: a review question never reaches the class totals, and a session problem sends
the same message (at most six fields) it would send outside a session. The page's data is packed inside the one file and
unpacked by the browser itself: nothing is fetched, stored or sent for it. The AI coach quality check is run by the
owner and sends the model only hand-written slips, never a student's work. On the coach server, class totals are
counts per class code (no names, no student work, nothing that tells students apart), deleted after 30 days. See
[`docs/privacy/privacy-review.md`](docs/privacy/privacy-review.md). A version for real students needs a data-privacy
agreement under NY Education Law 2-d (template in [`docs/privacy/`](docs/privacy/)), plus FERPA and COPPA compliance.
