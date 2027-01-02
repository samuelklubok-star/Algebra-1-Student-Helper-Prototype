# Using the Algebra Step Checker with a class

One page for a teacher or tutor. It says where things are on the page and what they mean. Nothing here needs any
setup beyond opening the page. The words on the page in **bold** below are the words of the buttons and switches.

## The one thing to know first

The app keeps nothing about a student after the page is closed. No names, no accounts, no saved work. What you want
to keep, you write down on paper while the page is open, or the student writes down their **save code** (below).

## Before class

- **Open the page once yourself.** It has two tabs at the top: **Practice** (one problem at a time, one step per line)
  and **Skill tree** (every Algebra I skill on a map, with the student's progress).
- **Spanish.** The **Español / English** button at the top switches the student's words. Everything meant for you
  (the card for the teacher, the teacher notes) stays in English.
- **Class totals (optional): the Teacher app.** If the page runs on the class server, open the Teacher app at
  `/teacher` (or the last link in the closed **For teachers** box at the bottom of the student page) and press **Make a
  class code** under **Make a new class**. Save the class code and the teacher key it shows (**Copy the code and key**
  or **Print**): you sign in with them under **Sign in to your class** next time, and the key can't be shown again.
  The private sign-in link is optional (one click to sign in; it carries the key, so keep it private). Give students
  the link it shows, or the class code, which is large on that screen and at the top of your dashboard. **Sign out**, top right, forgets the code and key on that computer. Students can use the app at
  home with no code; in class they join with yours. The README's "Two apps: Student and Teacher" and "Teacher
  dashboard (class totals)" sections have the details.

## Sending a class to the same problems: a link

In the Teacher app (`/teacher` on the class server; without a server, `dist/teacher.html` next to
`dist/standalone.html`), under **Links for students**, there are two link makers. **Make a link to one skill** is for
one skill (see "Starting a class partway through a list" below). **Make a link to a standard, a worksheet or a unit**
makes every other link to the student page. Pick what it opens:

- **A standard** (NYS Algebra I): up to 10 problems of it from the app.
- **Problems from the app (ids or links)**: paste the links that "Copy a link to this problem" gives in the teacher
  view, one per line. Up to 12, in your order.
- **A unit only**: no problems. The link sets the unit, so students' suggested practice follows it. (**Unit (optional)**
  adds a unit to any of the other links.)
- **One skill**: up to 10 problems of it, with a unit or another class's code. To tick the problems or choose where to
  start, use the other link maker.
- **My own worksheet**: type your problems one per line, as you would write them on the board ("Solve 3x + 5 = 20").
  Up to 12. Numbers in front ("1.", "2)") are fine, and a line with no verb gets "Solve" or "Simplify" in front, as
  students see every problem. The checker reads them right there, in your browser, and names each line it can't read
  yet before you share anything (a heading is left out; for wording like "Find the value of x: …" it offers words it
  can read); the others go in the link.

Add your class code if you made one (the problems then count in your class totals), press **Make the link**, then
**Copy link**. If the browser does not copy (some school systems show the page inside a frame), the link is selected:
press Ctrl+C (Command+C on a Mac). A student who opens the link finds the problems under **From your teacher** on
Practice, the first one ready, and after the last one a line says it was the last problem from you. If a problem in
the link can't open, one short line tells the student how many. The link holds the problems only, never anything about
a student, and nothing about who opened it is kept. The link maker is on the first screen and on your dashboard (not
on the screen that shows a new class code, so the code and the key are the things to save there).

**"Find the mistake" on one skill.** In the same place, **Find the mistake, on one skill** makes a link that opens on a
student's work with a slip in it. Only the skills that have a round are listed. The link opens the round even when the
skill is still locked for a student, as your other links open your problems. On its own the page offers "Find the
mistake" for the skills a student has practiced; with your teacher view on, it offers every skill that has a round.

**Starting a class partway through a list.** Beside it, **Make a link to one skill** lists one skill's problems with
their numbers. Tick the ones you want (or none, for the whole list) and pick a number under **Start at problem**: the
link then opens that problem and the ones after it, and one line under the box says which problems it holds. Use it
the day after a class stopped at problem 4: the same ticks, **Start at problem** 5. You never need to change a link by
hand for this.

**Printing sheets on a skill.** The exit ticket and the "Find the mistake" sheet print from the student page's teacher
view, not from the Teacher app. The steps are on the Teacher app too, in the closed **Print sheets for a skill** under
the link makers:

1. In **Make a link to one skill**, pick the skill and press **Open it as a student**. It opens in a new tab.
2. In that tab, click at the end of the address, type `&teacher=1` and press Enter.
3. At the bottom of that page, open "For teachers" and turn on the teacher view. The sheets are under **More to print**.

Each sheet has three buttons. The first prints the sheet for the class. The one with the answer key prints **the same
sheet again with its key**, so press it after the first, with the class set already in your hand. **New problems** makes a
new sheet (and the key after it is for the new one). Each copy of the exit ticket has a line for a name and a date, to
fill in by hand: the app never asks for a name.

Keep that tab to yourself and close it when you have printed; students get the plain link. The Teacher app has no button for this on purpose: it would put an address
with `teacher=1` in it one press from a share, and the print sheets need the whole problem bank with its answers,
which the Teacher app does not carry (anyone can open it).

## The first visit of a student

- Since December 20, 2026 the page opens on the quick check-up, and a student cannot skip it: it comes before any
  practice. One card per skill with **I can do this**, **Not sure** and **New to me**; "I can do this" asks one typed
  question (at most 6 questions and 10 cards). It shows no count, no timer and no grade, and never says right or wrong
  to the student; **New to me** on two topics in a row ends it. A returning student presses **I have a save code** on
  its first card instead. A link of yours that picks problems (one skill, a standard, problems from the app, your own
  worksheet) opens those problems with no check-up; a link that only names the unit does not skip it.
- After it, practice follows the tree, level by level: "Pick a problem" lists only problems of skills that are open on
  the student's tree, and **Start today's session** (on both tabs) begins at the starting point. **Take
  the quick check-up again** (under the session on Practice and on the Skill tree tab) only adds done skills.
- At the end of the check-up the student sees "Your starting point: …" and a big **Start today's session** button. A
  basic skill they were asked and missed can be named there too ("Also worth practicing: …"); the tree marks it "Worth
  practicing".
- Ask the student to press **Card for your teacher** on that screen before they start (see "The card for you" below).

## During class

- **Today's session** is one ready-made lesson on one skill: a short review when there is something to review, one
  worked example, 4 practice problems from easy to harder, two short problems from other skills, and **One more on
  your own** (no hints until the first Check). A student who solves them with no hints, writes the steps and names one
  step finishes the skill in that one session: "Done today. Check again another day." There is no timer. **Stop for now** keeps the place for the visit.
- **Practice** has every problem by topic, **My own problem** (the student types or photographs a problem from their
  worksheet), **Find the mistake** and, once it opens, **Which move comes first?**.
- **Regents practice** appears under the "Regents ready" bar on the Skill tree tab once 8 skills are done: a short set
  in the Regents format, untimed. How it gives credit is in [`regents-practice.md`](regents-practice.md).
- The help a student gets: a mark on the line to look at again, then a guiding question, an example with other
  numbers, pictures, and at the very end a full worked solution. Help never gives the answer before the last step of
  the ladder, and a problem solved with help does not count toward finishing a skill.

## The card for you: "Card for your teacher"

The student presses **Card for your teacher** (in the summary under the problem once they have checked their own work,
and on the check-up's last screen). The card is short and shows only what there is to say:

- **Started, not finished** (only when there are some): problems the student checked and has not finished, with the
  mistake that came up in most of them. It comes first, because it is who to walk over to.
- **Finished alone / With help**: problems finished this visit.
- **Exit question**: how the last problem of today's session went on its first check.
- **Needs you most**: the one skill to look at, why, and one move to try with the student.
- **Came up twice or more**: mistakes that kept coming back.
- **Recheck on paper another day**: the skills finished today. The app can check them on a later day only when the
  student types their save code in, and it does not tell you the result, so a short paper question next week is yours
  to give. A skill marked "(credited, not asked)" was given by the check-up from a
  right answer on a harder skill; the student was not asked it.

**Details** (closed at first) has one block per skill touched, in short lines ("Solved:", "Came up:", "Help used:",
"Try:"), the check-up's results ("Answered right", "Asked and missed" and "Credited from a right answer"), and one line to copy
onto a group sheet.

**Two names for each skill.** Your card and the teacher notes use a skill's full name ("Solve a linear equation with variables
on both sides"). Your students read a short one ("Equations with x on both sides"). When a student opens a skill on the
tree, both names are there, so you can tell that you are talking about the same skill. The whole list, in English and
Spanish, is the first table of `docs/skill-map-review.md`. The short names are drafts, and we would like you to correct them.

**Reading a card without walking over.** Under those lines the card shows one more: **Card code: 5D5S-02GG-80ZB-D**
(about 13 to 19 letters and numbers for a typical card). The student can read it out, hold it up, write it down or copy
it into the class chat. Type or paste it into **Read a card code** in the Teacher app (`/teacher`: on your class
dashboard right under the totals, on the first screen under the link makers) or at the end of the teacher view, and
the same lines appear on your screen. Capitals, spaces and dashes don't matter, a copied "Card code:" in front is
fine, and O reads as 0, I and L as 1. If one character is mistyped or two are swapped, the box says so instead of showing
a wrong card: ask the student to read it again, one letter at a time (letters like B, D, E and P sound alike). If it is
the student's save code instead, the box says that too. **Clear card**, beside the card's heading, puts the card away and
empties the box, so no student's card stays on your screen. For the next student, click back in the box: the last code is
selected, so you just type the new one. The code holds only what those lines show (skill
and mistake ids and counts: no name, problem, work, answer or date), so it carries no rows from Details. It is read in
your browser and kept nowhere.

## The teacher notes

Open the page with your own link (`?teacher=1`, see below) or type the teacher word. The closed "For teachers" box at the
very bottom then has a switch, **Teacher notes**. Ticking it opens the **Skill tree** tab with "Teacher notes: this
visit": the gaps, the help each skill needed, the same card with every row open, and a way to unlock a skill for this
visit.
It is meant for you, not for the student. Untick it before handing the device back.

The **Teacher view (shows answers)** switch is in the same box and needs the same link or word. It shows the answer and
the mistake the checker found for the problem on screen. To use your own link, add `?teacher=1` to the page's
address (`…/?teacher=1`, or `&teacher=1` after another setting, as in `…/?lang=es&teacher=1`). Both switches are then in
"For teachers" at the very bottom of the page. Without the link or the word neither switch is in the page and the teacher
view stays off. When the address can't be changed (for example, the page shared as a Claude Artifact inside claude.ai),
open "For teachers" and type the teacher word in the "Teacher word" box, then press **Show the teacher tools**. The
word is set in `src/look-config.js` (`teachers.word`), and these docs do not print it; ask the person who runs your
copy. The tools (the teacher view, Teacher notes, Map review and "Make a link for my class") appear for this visit
only; the next visit needs the link or the word again. Capitals don't matter. The link and the word keep students from
finding the answers by accident; they are not a password, so anyone who knows them (or reads the page's code) can use
them. The teacher view starts off on every visit and turns off by itself when the problem changes (opening "Find the
mistake" keeps it on, so you can choose a skill and press **Show on a projector**). Never share an
address that has `teacher=1` in it; an assignment link (`set=`, `skill=`, `find=` or `p=`) never turns the view on. Nothing
about it is stored in the browser, and what is typed in the box is never stored or sent.

## Between days: the save code

The Skill tree tab and the last screen of a session show a short **save code** (like `11CN-ECJ1-G0GG-G5X`). The
student writes it down or takes a photo. Next time they press "I have a save code", type it, and their tree comes back.
It holds only which skills are done and how fresh, which of them still need another day, the day, XP, the streak and
the rewards: no name and no work. It does not hold a skill that is only started. A typo
is caught. A lost code is not a disaster: the check-up rebuilds most of it.

**"Done today" and another day.** A skill finished in one visit says "Done today. Check again another day." The skills
over it open right away. When the student comes back on a later day with their code, one more problem solved on their
own with a step shown, or a right answer in the Quick review, finishes it for good. A student who never types a code in loses nothing
that they saw. A skill the check-up marked done needs no second day.

## After class

- Read the cards you were shown, or the notes you copied. That is the whole record of the visit.
- On the class dashboard (if you made a class code): at the top, one band with the class code and the students' link
  in letters the class can read from the back of the room, **Copy link**, and the days to show (**Today**, **Last
  practice day**, **Last 7 days**, **Last 30 days**). Put the band on the board while students join, then take the
  page off it: it says "For your screen, not the board", because in a small group the numbers can point to one
  student. Right under it, in one row: problems finished, problems started but not finished, and the share
  finished. Then **Read a card code**, the tables for the days you picked (the mistakes that came up most, each
  problem, and **How students finished**), and **Plan the next class**. On a laptop the tables are on the
  left and the two tools on the right; on a phone they come one under another in that order, and each problem is a few
  lines instead of a table row. No names and no work, only counts.
- **How students finished** counts the finished problems the app could tell about: right the first time, a mistake
  fixed alone, with help, after the full solution, or the answer with no steps. When it adds up to fewer than
  "Problems finished", one line says how many it could not tell. **Delete all class data**, near the
  bottom, removes everything at once. A class with nothing counted yet says so in the band, over the code and the
  link to share.
- **Plan the next class** is always on the dashboard, whatever days the tables show. It has two parts. **What to
  reteach tomorrow** reads the last 7 days. **A warm-up for the next class** reads the last day with practice before
  today: **Make a warm-up link** picks three fresh, easy problems on the mistake that came up most that day and gives you
  a link with your class code (you can pick another skill). Each part says which days it reads, and says so in one
  line when there is nothing to go on yet.
- **What to reteach tomorrow** (in **Plan the next class**, from the last 7 days whatever days the tables show): the three
  mistake types that came up most in the last 7 days. Each has its name, how many problems it came up in over those days, one question
  to ask the class (the same guiding question the app asks a student first, said without a line number) and, under
  **Warm-ups (3)**, three warm-up problems on that mistake, easiest first. **Print for the board** prints a sheet for
  the board or a document camera, titled "Warm-ups": each type in the words the app uses with students ("A minus sign
  in front of parentheses"), its question and its warm-ups, with no class code, names, counts or mistake labels. A set
  of long questions (about data, with choices) can take more than one page. The answers start on a new page, with the
  labels and the questions (the key comes last: leave it out in the print dialog if you don't want it). While the sheet
  prints, the page's title is "Warm-ups" and its address leaves out your private link's code and key, so the header and
  footer your browser adds show neither; both come back after printing. The sheet is in English only for now.
  To print the dashboard itself, press Ctrl+P (Command+P on a Mac): the page catches it, so the printout's header and
  footer show "Teacher app" and the address without your code and key. The sheet itself is headed "Class totals" with
  the day, not the class code (write the class on it by hand if you keep it), and closed warm-ups are left out. Your browser's own Print menu still puts
  the full address in the footer, so use Ctrl+P, or turn off "Headers and footers" in the print dialog.
  "Other or unclear" is left out, since it is not one thing to reteach, and so is a type that came up in only one
  problem. Until at least 5 mistakes of the other kinds came up in the last 7 days, the box says so in one line instead.
  It uses the same counts as the table: nothing new is collected.

## Planning a week for the whole class: the sample class

On the Teacher app's first screen, **See a sample class** opens a class of 24 **made-up** students with ten weeks of
invented work. It shows what the app can do with a class's record. **Your own class can't be opened this way yet.** That
needs a record of each student, and the school has to agree to it first
([the decision page](privacy/student-progress-decision.md)). Until then, use it to see if this kind of plan would help you.

- **This week.** One skill for the class, with the reason in numbers, and three groups: **Needs an earlier skill first**,
  **On track** and **Ready for more**. Below is Monday to Friday. Press a name to see why the student is there. You can
  move a student, trade two days, leave a piece out or pick another skill. **Undo the last change** takes it back.
- **Skills.** Every student on every skill of a unit. Press a box to see what was counted. "Not enough yet" means the app
  has too little to say.
- **One student.** Check-ins, skills and practice by week, each with its numbers under **See the numbers**. Then the next
  3 skills, each with a reason, and the mistakes that repeat. **Print this page** fits on one sheet.
- **Did it work?** Write down what you did, for whom and when. The page puts the check-ins before it beside the ones after.
  It says "Too early to tell" until the skill has come up on 3 check-ins after. It can't show that your lesson was the
  reason.

**Practice and check-ins are not the same.** Hints are allowed in practice, so it does not show what a student can do
alone. Only check-ins (a few questions, no hints) are treated as results.

**Keep it.** The page forgets your changes when you close it. At the bottom of **This week**, **Save my plan** makes a file
on your computer and **Open a saved plan** reads it back. **Save skills (CSV)** and **Save weeks (CSV)** open in a
spreadsheet. The files hold class numbers; names go in only if you tick **Include names**.

The app suggests by fixed rules, never by AI, and you can change all of it. The numbers in the rules are starting choices.
[The research page](research/individualized-instruction.md) lists them and says what each part rests on.

## Your own class, by number (only if your school switched it on)

This part is **off** until the school agrees in writing ([the decision page](privacy/student-progress-decision.md)). If your
class totals don't show **Open the class plan**, it is off, and nothing here applies.

- **Give each student a number** from 1 to 40, on paper. They type it under the class code, each visit.
- **Open the class plan** shows the four screens above for your class. Paste your list under **Student names** (number, then
  name). Names stay in that tab, so paste them again next time.
- **Friday's check-in on devices:** **Copy the check-in link** and share it. Students get five questions with no hints. They
  are not told which were right; you see it by skill. Each number can do one a week.
- **Wrong number?** Under **Fix or delete a student's record**, pick the day and move it. You can also delete a day or a
  student, or save one student's record as a file.

## What is kept, and where

- **In the open page only (gone when it is closed):** the work on screen, the progress on the tree, the
  card for you, the teacher notes, and in the Teacher app the worksheet you typed into its link maker, a student's card
  read from a card code (until you press **Clear card**), and the class code and teacher key you signed in with
  (**Sign out** forgets the card, the code and the key; closing the tab does too).
- **In a link you share:** the problems (skill or standard codes, problem ids, or your typed problems) and the class
  code if you add it. Nothing about a student.
- **In the browser:** nothing.
- **On the class server (only with a class code):** counts per class code per day, no names, no work, nothing that
  tells students apart. Days older than 30 are deleted, and a class with no practice for 30 days is deleted with its
  code.
- **With the student:** the save code, on paper or a photo.

The full privacy review is [`privacy/privacy-review.md`](privacy/privacy-review.md). Real use with students needs a
data-privacy agreement under NY Education Law 2-d (template in [`privacy/`](privacy/)), plus FERPA and COPPA.
