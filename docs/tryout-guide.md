# Tryout guide: one week with the app

For one or two teachers who try the app with a class for one week. It says what to set up before the week, what to do
each day, and what to collect at the end. It is written for the app as it is in December 2026. Nobody has run this
week yet. Where each button is, and what the card for the teacher means, is in [`for-teachers.md`](for-teachers.md).

**Two things first.**

- The app keeps nothing about a student. What you want to keep, write on paper while the page is open.
- Real students need your school's yes and a signed data-privacy agreement first (NY Education Law 2-d; the template is
  in [`privacy/`](privacy/)). Real student work leaves your classroom only with your district's written OK.

## Before the week

Do this two or three days ahead. It takes about an hour.

### 1. Pick how students open the app

| Way | What students need | What you get |
|---|---|---|
| The class server (`npm run serve`; the README's "AI coach server" says how to run it) | A link. No account. | Everything in this guide, with a class code and your class dashboard in the Teacher app (`/teacher`). |
| Any web host, with `dist/standalone.html` and `dist/teacher.html` side by side | A link. No account. | Links, pacing, print sheets and card codes. No class code and no dashboard, so no reteach box. |
| The Claude Artifact link | A Claude account | A way for you and other adults to try the app first. Not for students. |

On the class server, start it **with no API key** for the tryout. The AI coach then stays off, and the checker and the
built-in hints still work. The coach's hints have not been through their quality check yet (the owner runs it with a key:
the README's "Checking the AI coach"). School mode (`SCHOOL_MODE=on`) also turns the coach off, but it takes away your
teacher view too, and the answer keys print only from the teacher view. Use it only if your school asks for it.

`npm run serve` also reads a `.env` file at the top of the project by itself. If the owner put a key there (the
README's "Checking the AI coach" says to), start the server with `ANTHROPIC_API_KEY= npm run serve` instead: the empty
value typed there wins over the file. Then open the page and check that "How it works" says **The AI coach is off right
now, so you get the built-in hints.**

### 2. Make a class code (class server only)

Open the Teacher app at `/teacher` and press **Make a class code** under **Make a new class**. Save the class code and
the teacher key it shows right away (**Copy the code and key**, or **Print**): you sign in with them, and a lost key
can't be recovered. The private sign-in link on that screen is optional (one click to sign in; it carries the key, so
keep it private). The class code counts problems for the whole class. It never holds a name. One school network can make
**5 class codes an hour** (they all count as one internet address). If the page says too many were made, wait an hour, or
ask the person who runs the server to raise `CLASS_CREATE_LIMIT` for the day the codes are made. Next time, open
`/teacher` and sign in under **Sign in to your class**; **Sign out** (top right) when you leave a shared computer.

### 3. Make the week's link

Sign in to your class in the Teacher app (or open `dist/teacher.html` with no server) and go to **Make a link to a
standard, a worksheet or a unit**, under **Links for students** (on a laptop it is the right one of the two link
makers). It is not on the screen that shows a new class code.

1. Check that your class code is in **Class code (optional)**. On your dashboard it is there already.
2. Under **What the link opens**, choose **A unit only** and pick the unit you are teaching. This is the pacing link.
   Each student's "Today's session" then picks skills from that unit, or the skills that lead into it first.
3. Press **Make the link**, then **Copy link**. Post it where students will find it, like your class page or class
   chat.

**Keep your own work out of the class totals.** Every problem done on a link with your class code counts for your class,
and the dashboard and "What to reteach tomorrow" read those counts. For your own devices (steps 4 to 6, and Day 3),
make one more link the same way with **Class code (optional)** left empty, or press **Leave class** on the page.

For Day 4 you need a second link with your own problems. Choose **My own worksheet**, pick the unit in **Unit
(optional)**, and type one problem per line, as
on the board ("Solve 3x + 5 = 20"), up to 12. The checker names any line it can't read before you share. Keep the
class code and the unit in this link too.

### 4. Turn on your teacher view

On your own device, open the student page (your link with no class code) with `?teacher=1` added to its address (or
`&teacher=1` after another setting). Open "For teachers" at the bottom and tick **Teacher view (shows answers)**. Keep it off on student devices.

### 5. Print the week's sheets

In the Teacher app, open **Print sheets for a skill** (under the two link makers) and follow its three steps: pick the
skill in **Make a link to one skill** and press **Open it as a student**; in the new tab, add `&teacher=1` at the end of
the address and press Enter; turn on the teacher view in "For teachers" at the bottom. That tab has no class code, so
nothing you do there is counted. Its first problem is on the sheet. Then, in the teacher view:

- the **Print** row: **Print fresh problems of this skill** (six problems), then **Problems with the answer key**;
- the **More to print** row: **Print an exit ticket** (three short problems, printed twice on one page to cut in half)
  and **Print a “Find the mistake” sheet** (three or four items), each also with its answer key.

**The answer key is for the sheet you printed last.** Print the sheet for the class, then press the button beside it for
the same sheet with its key: the same problems, in the same order. (Printing only the version with the key works too.)
The sheet comes first and the key last, on a page of its own (in English): copy the sheet's pages for students and keep
the key. **New problems** makes a new sheet, and the key after that is for the new one. Print a "Find the mistake" sheet
for Day 3 and an exit ticket for Day 5. Each copy of the exit ticket has a line for a name and a date; the other sheets
have none.

### 6. Try it on your devices

Open your link with no class code on a school laptop and on a phone, and do one problem on each. A Spanish-speaking
student can press **Español** at the top of the page, or you can add `&lang=es` to the link. "Read aloud" shows only on
a device that has a voice of its own.

### 7. Get your paper ready

- The notes sheet at the end of this guide, one copy for each day. No student names on it.
- Slips of paper for card codes (Day 2 and Day 5).

## Each day

One class period each day. Each day has what to do and one line to write on the board, with the Spanish button names
in parentheses.

**The first screen (since December 20, 2026).** The page opens on the quick check-up, and a student cannot skip it:
it comes before any practice. It is a few cards ("Can you do this?") with no count, no timer and no grade; **Not sure**
and **New to me** end it quickly. Its last screen names the student's starting point over **Start today's session**.
A student with a save code presses **I have a save code** on the first card instead and types it there. Your Day 4
worksheet link (your own problems) opens the problems with no check-up; the unit link does not skip it. Practice then
offers only skills that are open on the student's tree, level by level.

**Every day from Day 2:** at the start, each student presses **I have a save code** on the first screen and types their
newest save code (**Load my tree**). At the end, each student writes down the save code again. It changes every day, so they always bring the newest
one: a code from an earlier day does not have what came after it.

### Day 1: a first look

- Students open the week's link. On a shared device, start in a new tab.
- The quick check-up comes first (a few minutes). At its end they press **Start today's session**. It starts with "Learn the idea": two or three short lines and one worked
  example. Then come practice problems, one step per line.
- Walk around. When a line is marked to look at again, ask the student to read that line aloud before you help.
- On the pacing link, a new student may start below your unit, on a skill that leads into it. The check-up's last
  screen, the lesson and the session card say so: **Your class is on … This skill comes first.** A student who finished the check-up quickly can run it again later
  with **Take the quick check-up again**, which only adds done skills.
- After **Done for today** the page says **You finished today’s session. Come back tomorrow for the next one.** A
  student with time left can press **Do one more session**.
- One full session can finish a skill, for a new student too: no hints, the steps written down, and one step named when
  the page asks at the end ("Which skills did you use?"). The session has two short problems of other skills in it on
  purpose. The last screen says where the skill stands: **Done today. Check again another day.**, or what is still to
  do. The right answer alone is practice until a step is shown.
- **Done today** opens the skills over it. On a later day, one more problem solved without help, or a right answer in
  the quick review, finishes the skill for good. That only works when the student types in their save code.
- The save code keeps finished skills, XP and the streak, not the work on a skill that is not finished yet.
- Five minutes before the end, each student writes down their save code. Any time, it is in the **Your save code** box
  at the bottom of the Skill tree tab, under the closed **Missions and tools**. It also shows on the Practice tab under
  "You finished …!" when a skill is finished, and on the last screen of a session. Closing the page
  loses the place in a session; the browser asks first.
- Board: **Open the link. Do the quick check-up, then press "Start today's session" ("Empezar la sesión de hoy"). Write
  one step on each line. Write down your save code at the end.**

### Day 2: the card for you

- On the first screen students press **I have a save code** ("Ya tengo un código de progreso") and type their newest save code
  ("Have a save code? Type it here.", then **Load my tree**). The page says **Welcome back** and the tree
  comes back; a short "Quick review" may show under it; students do it, then start today's session.
- They work today's session.
- At the end, each student presses **Card for your teacher** and copies the **Card code** onto a slip. Use a number in
  place of a name if the slip will leave your classroom.
- Board: **On the first screen press "I have a save code" ("Ya tengo un código de progreso") and type your newest save code. At the end, press "Card for
  your teacher" ("Tarjeta para tu maestra o maestro"), copy your card code, and write down your new save code.**

### Day 3: find the mistake

- With the whole class: on your device (the link with no class code), turn on the teacher view. Then go to Pick a
  problem → **Or pick a problem myself** (or **Pick another problem**) → **Other ways to practice** → **Find the
  mistake**. With the teacher view on, every skill that has a round is there: press **More skills** and search for
  yours. Press **F11** (full screen) before you project, so the address with `teacher=1` is not on the screen, then
  press **Show on a projector**: the problem, the lines, the question and the choices fill the screen, and nothing else
  is on it. Talk through one round together. Escape leaves the big view.
- Give students the skill's own link. In the Teacher app, under **Links for students**, open **Make a link to a
  standard, a worksheet or a unit**, choose **Find the mistake, on one skill**, pick the skill, keep the class code, and
  press **Make the link**. It opens on a round, also when the skill is still locked for a student. (With the week's usual
  link, "Find the mistake" offers the skills a student has practiced.)
- Students do two or three rounds on their own, then today's session.
- Hand out the "Find the mistake" sheet as the exit ticket.
- Board: **Open today's link. Find the first slip. Say what happened. Then write the line it should be. Then type your
  save code (Skill tree tab) and start today's session. Write down your save code at the end.**

### Day 4: your own problems

- Share your worksheet link. The problems are under "From your teacher", the first one ready.
- A student who already did a problem on paper goes to Pick a problem → **Other ways to practice** → **My own
  problem** (on the plain class link, open **Or pick a problem myself** first), types the problem, and types or pastes
  the steps in the box under it. **Yes, use this problem** checks the lines at once. **Paste work from paper** under
  the session card opens the same box (it waits while the worksheet's problems are on the screen).
- Board: **Type your save code first. Write one step per line, like on paper. Press "Check my work" ("Revisar mi
  trabajo"). Fix the line it marks. Did it on paper already? Pick a problem → Other ways to practice → My own problem
  ("Mi propio problema"). Write down your save code at the end.**

### Day 5: recheck and wrap up

- Students load their newest save code, then work today's session.
- Hand out the exit ticket you printed. Students do it on paper, on their own.
- At the end, each student copies a new card code onto a slip.
- Ask the questions at the end of this guide, out loud or on paper.
- Board: **Press "I have a save code" on the first screen and type your newest save code. Finish one session. Then do the paper exit ticket on
  your own.**

## At the end of the week

### The reteach box (class server)

Sign in to your class in the Teacher app. **Plan the next class** is on the dashboard whatever days you picked: on a
laptop it is on the right, on a phone under the tables. In it, **What to reteach tomorrow** shows the three
mistakes that came up most in the last 7 days. Each has one question to ask the class and three warm-ups, easiest first
(open **Warm-ups (3)**). **Print for the board** prints them for Monday; the answers come last, on a page of their own.
With fewer than 5 mistakes in the week, the box says so in one line. Under it, **Make a warm-up link** gives a link to
three fresh problems for the start of the next class, picked from the last day with practice.

### Card codes

Type each card code into **Read a card code** on `/teacher` (on your dashboard it is right under the totals; or use
the one at the end of your teacher view). The student's card
comes back: problems finished alone and with help, the skill that needs you most, and mistakes that came up twice or
more. Capitals, spaces and dashes don't matter. If a character is off, the box says so: ask the student to read it
again, one letter at a time. Press **Clear card** when you are done with a card. Write down, by slip number, the "Needs you most" skill and anything that "came up twice or
more". Compare a student's Day 2 and Day 5 cards.

### What to collect

Send the owner:

- your notes sheets, with no names;
- what the card codes said, by slip number;
- each line where you and the checker did not agree, on the notes sheet: the problem, the student's lines as written,
  the first line you marked, what the checker said and what you would say (these notes help the most);
- the dashboard's 7-day totals (counts only; "A practice problem: …" is one of the app's own practice problems, named
  by its skill);
- your answers to the questions below.

Never send names, photos of student work, a save code or a card code next to a name, or anything else that tells one
student from another.

### Questions for the week

1. Did students write one step per line, or jump to the answer?
2. When a line was marked, did students look at their own line first, or ask for a hint right away?
3. Which help did students use: a hint, "See an example", "What's next?", the pictures?
4. Did the save code carry progress from day to day? Did any student finish a skill in one period? How many students
   lost their code?
5. Did the card codes show you who needed you, without walking over?
6. Which words confused students, in English or in Spanish?
7. Ask two or three students quietly: what is this app for?

## For the owner: turning real student work into test files

Teachers do not do this part. A teacher writes each disagreement on the notes sheet (the problem, the lines as written,
the first line they marked, what they would say); the owner types those notes into test files.

The checker gets better when it is tried on real work a teacher has marked. That work goes in `test/real/work/`, in
the format of [`test/real/README.md`](../test/real/README.md). Do this only with the district's written OK: anything
committed to the project stays in its history for good.

1. Take one disagreement from a notes sheet. Type it. Never a photo or a scan.
2. Make a file in `test/real/work/` named by a number only: `0001.json`, `0002.json`, …
3. Write the problem as it was given, and each line exactly as the student wrote it, slips included. Leave out
   crossed-out work. Type math the way the page takes it: `x^2`, `<=`, `sqrt(5)`.
4. Write the number of the first line you marked (counting from 1; `null` if every line is right) and, if you named
   the mistake, its id. `node -e 'require("./src/problems.js").mistakes.forEach(m => console.log(m.id, "-", m.label))'`
   prints the ids. Use `other` and a short note when none fits.
5. No names, initials, student IDs, class periods, school names, teacher names or dates: not in the file name, the
   lines or the note.
6. Run `node test/real/run.js`. It writes `test/real/REPORT.md`, with every place where the checker and you disagree.

One file looks like this:

```json
{
  "format": 1,
  "made_up": false,
  "problem": "Solve 2(x + 3) = 14",
  "lines": ["2x + 3 = 14", "2x = 11", "x = 5.5"],
  "teacher": {
    "first_wrong_line": 1,
    "mistake": "distribute-partial",
    "note": "The 2 only multiplied the x."
  }
}
```

## Notes sheet (one copy for each day)

Day: ____

| What happened | Where the checker and I disagreed (the problem, the lines as written, the first line I marked, what each of us said) | Words that confused students |
|---|---|---|
| | | |
| | | |
| | | |
