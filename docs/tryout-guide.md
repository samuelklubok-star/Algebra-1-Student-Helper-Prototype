# Tryout guide: one week with the app

For one or two teachers who try the app with a class for one week. It says what to set up before the week, what to do
each day, and what to collect at the end. It is written for the app as it is in December 2026. Nobody has run this
week yet. Where each button is, and what the teacher's card means, is in [`for-teachers.md`](for-teachers.md).

**Two things first.**

- The app keeps nothing about a student. What you want to keep, write on paper while the page is open.
- Real students need your school's yes and a signed data-privacy agreement first (NY Education Law 2-d; the template is
  in [`privacy/`](privacy/)). Real student work leaves your classroom only with your district's written OK.

## Before the week

Do this two or three days ahead. It takes about an hour.

### 1. Pick how students open the app

| Way | What students need | What you get |
|---|---|---|
| The class server (`npm run serve`; the README's "AI coach server" says how to run it) | A link. No account. | Everything in this guide, with a class code and your class dashboard. |
| Any web host, with `dist/standalone.html` and `dist/teacher.html` side by side | A link. No account. | Links, pacing, print sheets and card codes. No class code and no dashboard, so no reteach box. |
| The Claude Artifact link | A Claude account | A way for you and other adults to try the app first. Not for students. |

On the class server, start it **with no API key** for the tryout. The AI coach then stays off, and the checker and its
own hints still work. The coach's hints have not been through their quality check yet (the owner runs it with a key:
the README's "Checking the AI coach"). School mode (`SCHOOL_MODE=on`) also turns the coach off, but it takes away your
teacher view too, and the answer keys print only from the teacher view. Use it only if your school asks for it.

### 2. Make a class code (class server only)

Open `/teacher` and press **Make a class code**. Save the private dashboard link right away: a lost link can't be
recovered. The class code counts problems for the whole class. It never holds a name.

### 3. Make the week's link

Open your private dashboard link (or `dist/teacher.html` with no server) and go to **Make a link for my class**. It is
not on the screen that shows a new class code.

1. Check that your class code is in **Class code (optional)**. On your dashboard it is there already.
2. Pick the unit you are teaching in **Unit (optional)**. This is the pacing link. Each student's "Today's session"
   then picks skills from that unit, or the skills that lead into it first. Leave the kind on **One skill** with no
   skill picked: the link then only sets the unit.
3. Press **Make the link**, then **Copy link**. Post it where students will find it, like your class page or class
   chat.

For Day 4 you need a second link with your own problems. Pick **My own worksheet** and type one problem per line, as
on the board ("Solve 3x + 5 = 20"), up to 12. The checker names any line it can't read before you share. Keep the
class code and the unit in this link too.

### 4. Turn on your teacher view

On your own device, open the student page with `?teacher=1` added to its address (or `&teacher=1` after another
setting). Open "For teachers" at the bottom and tick **Teacher view (shows answers)**. Keep it off on student devices.

### 5. Print the week's sheets

Make a **One skill** link for the skill you want on paper, open it with `&teacher=1` added at the end, and turn on the
teacher view. Its first problem is on the sheet. Then, in the teacher view:

- the **Print** row: **Fresh problems of this skill** (six problems), or **The same, with the answer key**;
- the **More to print** row: **Print an exit ticket** (three short problems, printed twice on one page to cut in half)
  and **Print a “Find the mistake” sheet** (three or four items), each also with its answer key.

Print a "Find the mistake" sheet for Day 3 and an exit ticket for Day 5. A key is in English, on a page of its own.
No sheet has a name line, so students write their name by hand if you want it.

### 6. Try it on your devices

Open your link on a school laptop and on a phone, and do one problem on each. For a Spanish-speaking student, add
`&lang=es` to the link. "Read aloud" shows only on a device that has a voice of its own.

### 7. Get your paper ready

- The notes sheet at the end of this guide, one copy for each day. No student names on it.
- Slips of paper for card codes (Day 2 and Day 5).

## Each day

One class period each day. Each day has what to do and one line to write on the board.

### Day 1: a first look

- Students open the week's link. On a shared device, start in a new tab.
- They press **Start today's session**. It starts with "Learn the idea": two or three short lines and one worked
  example. Then come practice problems, one step per line.
- Walk around. When a line is marked to look at again, ask the student to read that line aloud before you help.
- Five minutes before the end, each student writes down their save code. It is on the Skill tree tab, under "You
  finished …!" when a skill is finished, and behind **Save my progress** at the end of a session. Closing the page
  loses the place in a session, but the save code keeps the finished skills.
- Board: **Open the link. Press "Start today's session". Write one step on each line.**

### Day 2: the card for you

- Students type yesterday's save code on the Skill tree tab ("Have a save code? Type it here.", then **Load my
  tree**). A short "Quick review" may come first in the session.
- They work today's session.
- At the end, each student presses **Show your teacher** and copies the **Card code** onto a slip. Use a number in
  place of a name if the slip will leave your classroom.
- Board: **Type your save code first. At the end, press "Show your teacher" and copy your card code.**

### Day 3: find the mistake

- With the whole class: on your device, with the teacher view on, open **Find the mistake** on Practice (it offers
  skills you have practiced, so work one problem first), and press **Show on a projector**. Talk through one round
  together.
- Students do two or three rounds on their own, then today's session.
- Hand out the "Find the mistake" sheet as the exit ticket.
- Board: **Find the first slip. Say what happened. Then write the line it should be.**

### Day 4: your own problems

- Share your worksheet link. The problems are under "From your teacher", the first one ready.
- A student who already did a problem on paper opens **My own problem**, types the problem, and types or pastes the
  steps in the box under it. **Yes, use this problem** checks the lines at once. On a day with the pacing link,
  "Check work I already did" under the session card opens the same box.
- Board: **Write one step per line, like on paper. Press "Check my work". Fix the line it marks.**

### Day 5: recheck and wrap up

- Students load their save code, then work today's session.
- Hand out the exit ticket you printed. Students do it on paper, on their own.
- At the end, each student copies a new card code onto a slip.
- Ask the questions at the end of this guide, out loud or on paper.
- Board: **Load your save code. Finish one session. Then do the paper exit ticket on your own.**

## At the end of the week

### The reteach box (class server)

Open your dashboard link and pick **Last 7 days**. **What to reteach tomorrow** shows the three mistakes that came up
most. Each has one question to ask the class and three warm-ups, easiest first (open **Warm-ups (3)**). **Print for the
board** prints them for Monday; the answers come last, on a page of their own. With fewer than 5 slips in the week, the
box says so in one line.

### Card codes

Type each card code into **Read a card code** on `/teacher` (or at the end of your teacher view). The student's card
comes back: problems finished alone and with help, the skill that needs you most, and mistakes that came up twice or
more. Capitals, spaces and dashes don't matter. If a character is off, the box says so: ask the student to read it
again, one letter at a time. Write down, by slip number, the "Needs you most" skill and anything that "came up twice or
more". Compare a student's Day 2 and Day 5 cards.

### What to collect

Send the owner:

- your notes sheets, with no names;
- what the card codes said, by slip number;
- each line where you and the checker did not agree: the problem, the student's lines as written, what the checker
  said and what you would say (these notes help the most);
- the dashboard's 7-day totals (counts only);
- your answers to the questions below.

Never send names, photos of student work, a save code or a card code next to a name, or anything else that tells one
student from another.

### Questions for the week

1. Did students write one step per line, or jump to the answer?
2. When a line was marked, did students look at their own line first, or ask for a hint right away?
3. Which help did students use: a hint, "See an example", "What's next?", the pictures?
4. Did the save code carry progress from day to day? How many students lost theirs?
5. Did the card codes show you who needed you, without walking over?
6. Which words confused students, in English or in Spanish?
7. Ask two or three students quietly: what is this app for?

## Turning real student work into test files

The checker gets better when it is tried on real work a teacher has marked. That work goes in `test/real/work/`, in
the format of [`test/real/README.md`](../test/real/README.md). Do this only with your district's written OK. Ask the
owner where the files go first: anything committed to the project stays in its history for good.

1. Pick one piece of marked work. Type it. Never a photo or a scan.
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

| What happened | Where the checker and I disagreed (problem, lines, what each said) | Words that confused students |
|---|---|---|
| | | |
| | | |
| | | |
