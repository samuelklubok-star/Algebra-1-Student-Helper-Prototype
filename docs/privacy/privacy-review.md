# Privacy review: teacher dashboard (class totals)

**Status:** built in Step 7 as a prototype. No school or district has reviewed it yet. Don't use it with real students until the checklist at the end is done.

This is a plain-language review, not legal advice. A district's data protection officer and attorney should check it.

A proposal to keep a student's progress without a save code, and to keep records by class number, is in [`student-progress-decision.md`](student-progress-decision.md). It is a proposal only: nothing in it is built, and it changes nothing in this review.

## What the dashboard does

1. A teacher opens the Teacher app (`/teacher` on the coach server) and presses **Make a class code**. They get a 6-character class code (like `K7M2QX`), a teacher key to sign in with, a link for students, and an optional private sign-in link (since December 2026, "The Teacher app" below).
2. A student opens the teacher's link, or presses **Join a class** and types the code. A bar at the top of the page says: "Your teacher sees totals for the whole class, not your name or your work." The student can press **Leave class** at any time.
3. For each problem, the student's page sends the server a small message at the first Check of the student's own work ("not finished yet") and another when the problem is finished; a first Check that finishes the problem sends only the second. If the student leaves it unfinished after new mistake types came up, one more says so. A message says which practice problem it was, whether it is finished, which mistake types the math checker found and, for a finished problem since trial step 6, how it was finished (one of five words: "How a finished problem was finished" below).
4. The teacher's dashboard shows totals for the last 7 or 30 days: problems finished, problems started but not finished, and how often each mistake type came up. From the same counts, "What to reteach tomorrow" names the three mistake types that came up most in the last 7 days, with built-in questions and warm-up problems for the board (ideas step 4, below).

The class feature only exists on the coach server (`server/index.js`). The Claude Artifact version and the page opened as a file have no class feature and send nothing.

## What the server keeps

All of it is in one file on the server (`server/.data/classes.json`, or `CLASS_DATA_FILE`). Only the account that runs the server can read the file.

| What | Example | Why |
| --- | --- | --- |
| Class code | `K7M2QX` | Names the class. Random; it says nothing about the teacher or school. |
| A hash of the dashboard key | `3f9a…` (SHA-256) | Checks the teacher's private link. The key itself is never stored. |
| The day the class was made | `2026-10-05` | Lets an unused class be deleted after 30 days. |
| For each day: finished problems, by problem id | `{"lin-1": 4}` | The dashboard's "Problems finished". |
| For each day: unfinished problems, by problem id | `{"quad-6": 2}` | "Started, not finished". |
| For each day: mistake types | `{"distribute-partial": 3}` | "Mistakes that came up most", and the three biggest of the last 7 days in "What to reteach tomorrow". Each type counts once per problem. |
| For each day: mistake types per problem (since Classroom-ready version 1; `CLASS_SLIPS=off` keeps none) | `{"lin-1 distribute-partial": 2}` | A problem's top slip on the dashboard, shown only once that slip came up 3 times. At most 3,000 pairs a day. |
| For each day: how finished problems were finished (since trial step 6) | `{"alone": 2, "help": 1}` | "How students finished", with how many problems with a mistake or help were fixed alone. Five words only: `clean`, `alone`, `help`, `shown`, `answer`. |

A problem a student typed in themselves is counted as `custom`. Its text is never sent. A "Regents practice" question (six improvements, Part 3) is counted as `custom` too, never under an id of its own, so the totals cannot tell which question it was.

## What it never keeps or sends

- No names, emails, student IDs, accounts or logins.
- No student work: not the lines, not the text of a problem a student typed, not photos, explanations or hints.
- Nothing that tells students apart. There is no device ID, cookie, session ID or per-student record. Dates are kept by the day only, never the time.
- No IP addresses in the data file or the logs. IP addresses stay in memory only for the rate limits, and are dropped when the window ends.
- The browser stores nothing new. The class code lives only in the page address (`?class=K7M2QX`). While the page is open, the address bar and the browser's Back history also hold which part of the skill tree is shown (`#map`, `#branch-…` or a skill's id in `#skill-…`), never anything about the student's work, and the app itself stores nothing.
- "Explore with pictures" (V2) adds nothing to this list. Its record (taps, guesses, quick checks, the why question) lives only in the open page and shows only in the in-page teacher view; it is never stored or sent. A problem finished with the pictures is counted as finished, with the same fields as any finished problem. The optional "say it in your own words" box goes to the AI coach like the existing explain-a-step box, and its answer isn't kept.
- "Like terms practice" and the "did it click" record (V4) add nothing either. The practice problems are made in the open page from a seed picked for that visit; which level and stage the student reached, the kinds of help each problem had, the why question and the quick checks live only in the open page's teacher view (the record keeps a practice problem's id or the words "custom" / "path" and a number made from a typed problem, never the problem text or any line of work), and nothing is stored or sent. Watch problems are never counted; Finish and On your own problems are counted as "custom" with the same fields as any other problem. There is no later-day check in the app (it would need the app to remember students between visits): the teacher rechecks on paper another day from the "Recheck on paper another day" list on the card for the teacher, which lives in the open page only (memory only, nothing stored or sent).
- The display choices (the accent color, light or dark, the text size, sound on or off, and the teacher notes' "Sounds off for everyone on this device") live only in the open page's memory for the visit: never stored or sent, never on the card for the teacher or in the class totals, and gone when the page closes.
- The picture cards for mistakes (V3) add nothing either: which picture showed, whether the flip or a hint was pressed and whether the line was fixed live only in the open page's teacher view (never stored or sent), the class totals get no new field, and the only request a card leads to is the hint the student asks the AI coach for, which carries the card's caption and no new student text.

The server refuses any message with a field other than the six allowed ones (`code`, `problem`, `outcome`, `was`, `mistakes`, and since trial step 6 `path` on a finished problem). It also checks every problem id and mistake id against fixed lists. So even a bug in the page can't send student work into the file.

## The skill tree's save code (T4)

The skill tree (the "Skill tree" tab) keeps a student's progress only while the page is open. To carry it to the next visit, the page shows a **save code**, like `11CA-4W9C-R006-H80G-E9HV-0FCC-1`. The student writes it down or takes a photo, and types it back in next time. **Nothing is stored or sent:** not on a server, not in the browser. The code is only shown on the screen, and copied to the clipboard if the student presses **Copy code**.

**Exactly what the code holds** (version 2, since step C2, December 2026; `src/savecode.js`). Each number takes the shortest room it fits in, so the sizes below are the most it can take:

| What | Size | Example |
| --- | --- | --- |
| The code's format version | 6 bits | 2 |
| The day the code was made | 12 bits (days since January 1, 2026) | 2026-10-26 |
| XP | 2 to 22 bits (at most 1,048,575) | 1,250 |
| Streak, in days | 2 to 12 bits (at most 1,023) | 6 |
| Freeze days left | 3 bits | 2 |
| Abilities earned and mission launches | 1 bit when there is none, else 17: one per ability or launch (8 abilities, 6 launches today) | Zero pairs, Flip the group, Linear-equations launch |
| Which skills are done | 2 bits when there is none, else at most one bit per skill of the skill map (or the same, shorter, as places or runs) | 24 of 141 |
| How each done skill stands | at most 2 bits per done skill: done for good and how fresh it is (this week, last week, or two weeks ago or more, for the "ready for a refresh" glow), or **still to be solved once on a later day** (new in version 2) | "Done today. Check again another day." |
| For each skill still to be solved on a later day: was it done on the day the code was made, or before | 1 bit per such skill (new in version 2). The day itself is not in the code | on that day |
| Problems solved (a count, for the rocket's upgrades; part 2, section 7) | a few bits (shorter for small counts; at most 4,095) | 14 |
| Daily quests finished (a count, for the rocket's decorations) | a few bits (at most 1,023) | 2 |
| A check against typos | 2 characters | |

The two counts (part 2) are totals only: not which problems, not when, not whether help was used. A code from before part 2 still loads; its counts read as 0.

**What is new in version 2 is one thing:** for a done skill, whether it is still to be solved once on a later day (and, for such a skill, whether it was done on the code's own day). Everything else is what version 1 held, in less room: a new student's code is 8 characters long (20 before), about 15 after a first session (24 before). A version 1 code still loads, and its skills count as done with no later day asked for. A skill that is only started is not in the code, in either version: the page says "finished skills and XP" beside the code, not "progress".

**What it never holds:** no name, no student number, no school or class, no problem text, no work, no answers, no explanations, no hints, no times of day, nothing about the device. The same progress makes the same code for any student, so a code can't identify who it belongs to. Someone who sees a code learns only which skills are done, which missions were launched and those numbers.

**If a code is lost,** the quick check-up (about 5 minutes) and a region check or two rebuild most of the tree; the full
check-up in the teacher notes (17 questions, about 10 minutes) is still there.

## The quick check-up (step N, November 2026)

The skill tree's check-up is now short by default: at most 6 typed questions and 10 cards, shown as "about 5 minutes"
(6 × 35 seconds + 10 × 8 seconds). Each card names a skill in one sentence with one sample problem and three buttons
("I can do this", "Not sure", "New to me"); "I can do this" opens one question, answered on paper with only the final
answer typed and checked by the math engine in the page. A region check (a quiet offer in a region's header, or "Check
this region" in a skill's panel) runs the same cards along one region, at most 4 questions. The 17-question check-up is
kept behind "Full check-up" in the teacher notes.

**What it keeps, and where:** only in the open page's memory, for the visit: skill ids, true or false for each answer,
the self-rating tapped on each card, the item keys asked (so a question answered is never asked again), and the "Start
here" list (skill ids with a reason: missed, not sure or new; the student reads "Your starting point" on these skills).
Nothing is stored in the browser and nothing is sent. The save code is unchanged: it does not carry the Start here list,
the self-ratings or the answers (after a code is loaded, the Start here list is empty). The class totals are unchanged:
the check-up sends nothing, and practice afterwards sends the same fields as before.

**What it shows the teacher:** the card for the teacher ("Card for your teacher", also on the check-up's done screen before any
problem is finished) gets a check-up row (since the short card of Part 1: under "Details", with the first Start here
skill among the card's five items when no other skill is flagged), kept neutral because the student is the one showing it: the skills checked
and answered right, the skills credited from a right answer, and where to start, each with its reason and one suggested
teacher move, ending with one line the teacher can copy onto a group sheet. No score and no count of misses is shown
anywhere. Which skills the student rated "I can do this" and then started at, and which they rated "New to me", show only
in the teacher notes on the student's own device, never on the card. Every skill the check-up marks done is listed under
"Recheck on paper another day" (checked once). The card is in the open page only; it is never stored or sent.

## Who can see the class totals

- **The teacher with the class code and the teacher key**, typed into the Teacher app's sign-in, or with the optional private sign-in link. In the link the key is after the `#`, so browsers don't send it with the page request; a typed key goes only in the `Authorization` header of the totals request. Neither ever shows up in server logs.
- **The person who runs the server** can open the data file. It holds counts only.
- **Students** see nothing from the totals.
- **Anyone with the class code** can add counts, but can't read them. Another website can't add them through a visitor's
  browser: the server refuses a POST or DELETE that the browser marks as sent from another site (`Sec-Fetch-Site`). Such a
  refusal is logged as the usual line (route and status 403), never with the other site's address.

## "Find the mistake" (six improvements, Part 1, November 2026)

A student looks at a sample of work from the app's own problem bank (never another student's real work), taps the line
with the first slip, chooses what happened from three choices, says in their own words what the line should have done,
and writes the corrected line. The math engine in the page checks the tap and the corrected line.

**What stays in memory, for the visit only:** which bank problem was shown (its id), the skill, the mistake's id, counts
(taps on other lines, tries at the fix, the number of words written) and yes or no for each step (spotted on the first
tap, the line marked for them, the hint asked, fixed or shown, and whether the same problem had already been shown in
this visit: then the round is practice only and is left out of the counts). The student's own words stay in the open page until the
round ends and are then dropped: they are never graded, never kept in the record (only how many words there were) and
never shown to the teacher. The typed corrected line is checked, shown beside the slip line until
the round ends, and then dropped: it is never in the record and never shown to the teacher. Nothing is stored in the browser.

**What is sent:** nothing. A round is not a problem attempt, so the class totals hear nothing from it; the fresh problem
the student solves afterwards sends the same fields as any other problem. The AI coach is not used: the hint is
the built-in question for that mistake. The save code is unchanged apart from the XP total it already carries.

**What it shows the teacher:** one clause under "Details" on the card for the teacher ("Find the mistake: spotted n of m; fixed
k") and, in the teacher notes on the student's own device, one row per round (the skill, the mistake by its label, spotted
or marked for them, fixed or shown, how many words). In the open page only; never stored or sent.

## "Read aloud" (six improvements, Part 1, November 2026)

A "Read aloud" button on the problem, the coach box, a worked example, the check-up card and the "Find the mistake"
sheet reads the words that card shows, with the browser's own built-in speech (`speechSynthesis`). Math is turned into
words in the page first ("3x² − 5 ≤ 7" becomes "3 x squared minus 5 is less than or equal to 7"). There is no button on
the student's own lines, and nothing is ever read without a press.

**Voices on the device only.** Some browsers offer voices that run on a company's server: with one of those, the words
would leave the device. The app never uses one. It speaks only with a voice the browser reports as being on the device
(`localService` is true), sets that voice on every piece it speaks, and checks it again right before speaking; it never
lets the browser pick its default voice. When the device has no such voice for the page's language there is no button at
all, and one line under the problem says so ("Read aloud needs a voice on this device. Your teacher can add one in
settings."); the help text explains why. English uses a U.S. English voice when the device has one, otherwise another
English voice on the device; Spanish uses a U.S. Spanish voice, then a Mexican Spanish one, then any Spanish voice on
the device. One caution: `localService` is only the browser's own report about a voice. The app cannot check it from
the outside, so it trusts nothing looser than an exact "true". Before real students use Read aloud, a person should
check on the school's own devices which voices the browser lists as on the device.

**What stays in memory, for the visit only:** whether the headphones reminder was shown yet, and which card is being
read right now. Nothing about what was read is kept, and nothing is stored in the browser.

**What is sent:** nothing. Read aloud makes no request, adds nothing to the class totals and does not use the AI coach.
The reading stops when the card changes, when Check runs, when the tab or the language switches, and when the page is
hidden or closed.

**What it shows the teacher:** nothing.

## "Math words you can tap" (six improvements, Part 1, November 2026)

A math word with a dotted underline (in a problem, a story, a hint, a check-up question or a skill's description) opens
a small card with the word, its meaning and a tiny example. The words, meanings and examples are a fixed list inside the
page (46 words, English and Spanish): the same for every student, written ahead of time, with nothing about a student.

**What stays in memory, for the visit only:** which card is open right now. Which words a student tapped is not counted
or kept anywhere, and nothing is stored in the browser.

**What is sent:** nothing. Opening a card makes no request, adds nothing to the class totals and does not use the AI
coach (the AI coach's hints get dotted words too, but the page finds them itself in the text it already has).

**What it shows the teacher:** nothing.

## The short card for the teacher (six improvements, Part 1, November 2026)

The card a student opens with "Card for your teacher" is shorter. Closed, it shows at most five items: problems finished
alone and with help; the exit question's result (filled by "Today's session" since Part 2, below); the one skill that most
needs the teacher, with why and one move to try; mistakes that came up twice or more; and the first skills to recheck
on paper another day. Everything the card showed before (one row per skill, the check-up row, the line to copy onto a
group sheet) is under "Details", which starts closed. It is the same information as before, rearranged: the card
collects nothing new.

**What stays in memory, for the visit only:** nothing new. The five items are worked out from the visit's progress
record each time the card is opened (skill ids, mistake ids, counts, yes or no), and the page remembers whether
"Details" is open so a redraw keeps it. Nothing is stored in the browser.

**What is sent:** nothing. The card is never sent anywhere; the student shows the screen.

**What it shows the teacher:** skill names, mistake labels, counts and one suggested move from a fixed table. No name,
no problem text, no work, no typed words, no score and no times. A new feature may add one clause under "Details"
("Find the mistake: spotted 2 of 3; fixed 1."); its full rows show only in the teacher notes on the student's own device.

**"Started, not finished: n" (step Q15, December 2026).** When the student checked a problem and has not finished it, the
card says so first, with the mistake that came up in most of these problems ("Started, not finished: 1. Came up: Sign
error with a negative and parentheses."). It is a count and a mistake id from the catalog, like the lines beside it,
worked out from the record of this visit the page already keeps in memory. It never says which problem, and never holds
the problem's words or the student's lines. Finishing the problem takes the line away. Nothing new is stored or sent: the
class message keeps its six fields. The rows under Details hold the same facts as before, now one short line each.

## The "Quick review" (six improvements, Part 2, November 2026)

After a save code from an earlier day is loaded, the page may offer "Quick review: 3 questions" on skills that are
already done (as a card beside the code, or as the first step of "Today's session", which asks 2). The student types a
final answer; the math engine on the page checks it.

**What stays in memory, for the visit only:** which skills were reviewed and whether each answer was right (skill ids and
yes / no), which problems were asked, opened on the Practice tab or shown with their worked lines (problem ids), whether
the student said "Not today", the day the loaded save code was made, and what is typed while it is on screen: the text
in the answer box of the open question, and after a miss the answer, shown back once beside the worked lines ("Your
answer: …") and dropped when the next question comes. No typed answer is kept in any record (a browser check reads the
page's memory after a right answer, after a miss and at the end of a review: a right answer is not kept at all, and
nothing typed is left once the review is over).

**What is sent:** nothing. A review question never reaches the class totals (a browser check runs a whole review on the
class server and sees no request), and the AI coach is not used.

**What is stored:** nothing. The save code already carried how fresh each done skill is, by week; after a review it
carries the new week for the skills answered right. It holds nothing new: no answers, no questions, no review results.

**What it shows the teacher:** one clause under "Details" on the card for the teacher ("Quick review: still got it: …. Needs a
refresh: …." or "Quick review: review declined."), and in the teacher notes a row per skill reviewed. Skill names and yes /
no only, on the student's own screen, for this visit.

## "Today's session" (six improvements, Part 2, November 2026)

One button starts a ready-made session on one skill: a short review (when something is due), one worked example, a few
practice problems, and one last problem "on your own" with the question "How sure are you about this answer?".

**What stays in memory, for the visit only:** the session's skill (its id), the ids of the problems it planned, for
each one whether it was finished alone or with help (and whether line 1 was done by the app), its review's results
(skill ids and yes / no), the last problem's result as first checked (yes / no) and whether it was fixed afterwards,
which of the three "how sure" buttons was pressed (one of three words), and whether the session was stopped. The same
is kept for a session that was closed earlier in the visit, for the teacher notes. No problem text, no work, no words the
student wrote. The one exception is short-lived: the lines typed on the last problem are kept while the session is
stopped ("Stop for now", or another problem opened), so "Keep going" can put them back, and then dropped (also when
the last problem is left out at "Keep going"; a browser check reads the page's memory to see it).

**What is sent:** nothing new. A session problem sends the same class message it would send outside a
session (a browser check solves the same problems both ways on the class server and compares the messages one by
one). The session's own steps (the review, the example, the "how sure" pick, the closing screen, the card for the teacher)
send nothing. On the practice problems the AI coach works as it does outside a session. While the last problem waits
for its first check, the AI coach is not called at all, and the photo reader, which uses it, is off.

**What is stored:** nothing. The save code holds nothing about a session.

**Step Q6 (December 2026):** the page also keeps, in memory only, the date on which a session was finished in this visit,
so the card can say "You finished today's session. Come back tomorrow for the next one." It is gone when the page closes
or when a save code from another visit is loaded. "Come back tomorrow" is only a sentence: nothing reminds the student,
and nothing knows whether they did. "I'd like hints" over typed lines is now the last problem's first check, so it sends
the same class message that Check sends. The class's unit on the check-up's last screen and on the lesson comes from the
link the teacher shared, as before; nothing about it is sent or kept.

The closing screen shows the visit's save code (step Q4, December 2026; before it the code waited behind a **Save my
progress** button there): the same code the "Skill tree" tab shows, made the same way, one line saying to write it down
or copy it and what to press next time, and a **Copy code** button. It stores and sends nothing new: the code is copied
to the clipboard only when **Copy code** is pressed. The save-code box itself stays on the "Skill tree" tab, under
"Missions and tools" (once "My rocket and tools").

**What it shows the teacher:** on the card for the teacher, the last problem's result as first checked ("Exit question on …:
solved on the first check." or "not yet on the first check.") and the session's skill under "Recheck on paper another
day"; one clause under "Details" (the skill, "first seen in the app today", the review, practice alone and with help,
how sure the student felt). "First seen in the app today" only means that the page has no try on record this visit, so
it is left out whenever a save code was loaded (a code carries finished skills, never tries, and the page cannot know
about earlier days). In the teacher notes, the full rows and one private line when the student felt very sure and
the last problem was not right. That line is only in the teacher notes: it is never on the card the student shows and the
student never sees it. The two facts behind it are on the card, though: the result is item 2 and "felt very sure" is
in the clause under "Details", so a teacher reading the card can put them together. Only the sentence that does so is
kept to the teacher notes (the "how sure" words can move to the teacher notes too, if the owner prefers). Skill names,
counts and yes / no only, on the student's own screen, for this visit.

## "Regents practice" (six improvements, Part 3, November 2026)

Once 8 skills are done, a button under the "Regents ready" bar starts a short set of our own questions in the format of
the Regents Examination in Algebra I: multiple choice, and questions where the student shows work on the usual sheet.
The questions, the formula sheet and the credit rules are all inside the page; the math engine on the page checks
every answer.

**What stays in memory, for the visit only:** which questions the set holds and, for each, how many tries, the credits
it would likely earn (with the numbers of the lines that had a slip), whether the first pick was right, which of the
four choices were tried (so a tried one stays off), and the catalog ids of the mistakes that came up (ids, counts and
yes / no); the lines typed for a question the student left ("Stop for now", "Next question", or another problem
opened), so they are there when she comes back to it this visit; how many sets were started, the number the visit's
sets are drawn from, and whether "Mix in every topic" and the formula sheet are on. The same record is kept for
earlier sets of the visit, for the teacher notes. No question text and no choice text is in any record: the questions
are data inside the page. Closing or reloading the page clears all of it.

**What is sent:** only what any problem sends, and only when the student has joined a class: the usual class
messages for each question, with the allowed fields only (`code, problem, outcome, was, mistakes`, and `path` on a
finished shown-work question; a multiple-choice question never carries `path`). The problem is always `custom`, never the
question's id, so a teacher's totals cannot tell which question it was; the mistake types are catalog ids. No question,
choice, line of work or credit is sent (a browser check runs a set on the class server and reads every message: the
allowed fields only, `custom`, and mistake ids from the fixed list). The AI coach is used only if the student asks for a hint on a
shown-work question, exactly as on any problem; a multiple-choice question never calls it. "Read aloud" is not on a
multiple-choice question. Starting a set, opening the formula sheet and the end screen send nothing.

**Words a student may type:** some questions ask for an explanation that the app cannot check ("your teacher checks
this"). It is meant for paper or for the teacher. If a student types it on the sheet, it is treated like any other
typed line: read by the math engine in the page, kept only as long as the sheet's lines are, never stored, and sent
to the AI coach only as part of a hint request the student makes (as the laws section below says of any typed line).

**What is stored:** nothing. The save code is unchanged: it carries done skills, and a right first pick or a solved
question counts toward a skill the same way a practice problem does.

**What it shows the teacher:** nothing new on the short card for the teacher; one clause under "Details" (questions tried by
part, credits, the set's share next to about 35% labeled "rough guide from one short set", the skills behind the missed
credits); in the teacher notes a row per question. Skill names, catalog labels and counts only, on the student's own
screen, for this visit. No scale score is ever worked out or shown: the page has no conversion chart in it, only the
six published numbers of raw credits that converted to 65 (the pass line). The percent on the card counts only the
questions the student tried, and is labeled a rough guide.

**Links out:** the formula sheet has one link to NYSED's own Algebra I page (nysedregents.org). It opens in a new tab
only when pressed; the page asks nothing of that site by itself.

## How long it is kept, and how to delete it

- Day counts older than 30 days are deleted automatically. The server checks every hour and whenever the class is used.
- A class with no practice for 30 days is deleted along with its code.
- The teacher's **Delete all class data** button deletes the class and every count at once, both in memory and on disk.
- The person running the server can delete everything by stopping the server and deleting the data file. They can turn the feature off with `CLASSES=off`.
- **Backups:** if the host backs up the server's disk, the backups can keep data longer than 30 days. Keep backups for 30 days at most, or leave the data file out of backups.

## Logs

Each request logs one line: the time, the path (with any class code replaced by `:code`, and a path the server doesn't know as `(unknown)`, never as typed), for an AI coach request the task the request names and the model that answered, the status and how long it took. Since the November 2026 review (finding 14c-4) every answer has its line, the status request and refused methods included, with the status it was answered with. Logs hold no class codes, keys, counts, student text or IP addresses.

A request that fails inside the server (November 2026 review, finding 7-4) logs the same line with status 500: never
the error's message or stack, which could hold a student's words. A rejection nothing caught logs one line with the
error's kind only ("unhandled error: TypeError"), and the server keeps running. When the data file holds a damaged
day, that day is dropped on load and one line says how many days were dropped (no code, no counts).

## The AI coach quality check (six improvements, Part 4, November 2026)

`scripts/coach-eval.js` is a check the owner runs by hand on their own computer, with their own API key. No student
ever uses it and the page does not contain it. It sends the model only the 60 slips of `scripts/coach-eval-slips.json`,
which were written by hand for this check: no student's work, no names, and nothing from `test/real/` or the project's
documents (a test compares every slip with the real-work set). They go through the same server and the same prompt the
page uses, so nothing else is sent. Nothing is stored but the report, `docs/coach-eval.md`, which holds those slips'
labels (each named by its math) and the coach's replies to them. The script only looks at whether the key is set: it
never prints the key or writes it to a file, and a test runs it with a made-up value and searches everything it prints
and writes for that value. The key goes only to the coach server the script starts on the owner's computer: the
browser it opens is started without the key in its environment, and the same test looks for the made-up value in the
environment of every process the script starts. With no key it runs nothing and writes nothing.

**What the report can hold.** `docs/coach-eval.md` does not exist until the owner runs the check and commits it. It
then holds, for each of the 60 hand-written slips, its label and the coach's reply, the pass rates, and how many
tokens the run took. It never holds the key, a student's work or a name, because none of those is ever given to the
script. A run that is stopped halfway, or whose key is refused, writes nothing and leaves the last report as it was.

## The smaller page (six improvements, Part 4, November 2026)

The student page is still one file plus the math.js line. Its data (practice problems, check-up items, worked
examples, the Regents-format questions, the skill map) is now packed inside that file and unpacked by the browser's
own built-in tool when the page opens.

**What stays in memory, for the visit only:** the unpacked data, which is the same data the page always carried. It
is the project's own problems and words and holds nothing about a student.

**What is sent:** nothing new. No data file is fetched, because the data is already in the file: the page asks for
nothing it did not ask for before. A browser check watches every request the page makes while it starts and while a
problem is worked.

**What is stored:** nothing. The page keeps no copy of itself or of its data in the browser and sets no cookie. The
message for a browser that is too old is words on the screen only: the page does not report which browser could not
open it.

**The server** (`server/index.js`) now sends the page compressed (gzip) to a browser that reads gzip. After the
browser unpacks it, it is the same page byte for byte. To decide, the server reads one more line of the request
(whether the browser reads gzip) and does not log it. Its log lines are the same as before.

**The load timer and the size report** (`scripts/load-time.js`, `scripts/size-report.js`) run on the owner's own
computer. The timer starts two servers that listen on that computer only (127.0.0.1), opens the page in a test
browser, and closes both at the end. It uses no API key, stores nothing and sends nothing anywhere else.

## The screen-reader checks (six improvements, Part 4, November 2026)

**The recorded snapshots** (`test/aria/`, 22 files) list what the page gives a screen reader on 8 screens: each
thing's kind, name and state. They were recorded from a test browser working fixed practice problems, with the work
typed by the test. No student used that page, and the files hold no student's work, no name and no class code.

**The checklist for a person** (`docs/screen-reader-checklist.md`) asks a teacher or a tester, not a student, to use
the page with a screen reader and write down what they heard. What they send back is about the page and their device
(the screen reader, the browser, what was read), never about a student. The save code printed on the sheet was made
up for it: it holds 10 done skills and nothing about any person.

**What changed on the page for a screen reader** (a line's text box now says its status; a status is not read twice)
uses only words already on the screen. Nothing is kept, stored or sent for it, and the page cannot tell whether a
screen reader is in use.

## The December 2026 feel changes (29 small proposals, December 2026)

These changes (`docs/review-2026-12-feel.md`) change words, layout and pictures only. Some of them need the page to
remember a little during one visit, and all of it stays in the page's memory and is gone when the tab closes: which
worked examples and pictures were already shown this visit (so the same help is not shown twice), whether a warm-up
answer was on screen before a solve (for the honest "with a look at an example" line), whether hints were shown for
the problem on screen (for "the hints start again"), which lines the grid wrote, the typed points it reads again from
the lines on screen, the order of the number cards, a session's change of pace (whether it was taken, how many flagged
checks in a row, the lines of a problem left in the middle), the one finished step a celebration names, and whether
each new fold ("Or pick a problem myself", "More", "Math keys", "Earlier help", "For teachers", "Missions and tools" (once "My rocket and tools"),
"What the marks mean", "More for this problem") is open. Nothing new is stored in the browser (the teacher-view
toggle was still kept then; since K10 nothing is), nothing new is sent, and the class totals have no new field. Moving the teacher
switches into a closed "For teachers" box folds them away; it does not lock the teacher view.

**The teacher's link (December 2026, the owner's decision on the feel review's first open question).** The teacher view
(it shows answers) is offered only when the page's address carries `?teacher=1`. The page reads that from the address
once as it starts; it stores nothing new and sends nothing new. With the link, the teacher-view toggle was stored in the
browser at first; since K10 it is not stored either (the view starts off on every load), so the page keeps nothing. Without it the switch is taken out of the page and a stored toggle is
neither read nor changed. A page whose address can't carry the link (a Claude Artifact) has a "Teacher word" box in
"For teachers" instead: the word set in `src/look-config.js` shows the switch for that visit, the same way. What is
typed in the box is compared in the page and never stored or sent (the box has autocomplete off, so the browser keeps
no list of it either); a later visit with neither the link nor the word does not read the stored toggle. The link and
the word keep students from finding the answers by accident; they are not a password or an account (the word is in the
page's code), and the page has no way to tell who opened it.

A worked example as help (the owner's decision on the feel review's item 3): a worked example that "See an example" or
"What's next?" level 4 shows on the problem now counts as help, as the hint ladder's example already did. The page
records it as one more help kind (`example`, `next-4`) in the same visit-only progress record (ids, keys and counts, in
memory); the card for the teacher and the teacher notes count that solve as "with help". Nothing new is stored or sent, and the class
totals have no new field.

## Classroom-ready version 1, the teacher's side (prototype, December 2026)

Built for the Simplify review's proof track (clusters K09, K10, K17, K23 to K26). Nothing new is stored in the browser and
no new field is sent; what changes is listed here.

- **Assignment links (K23).** The core page reads a teacher's link once at load, from the address and from after the `#`
  (since the merge with main, through main's `src/links.js`, the same keys plus `standard=`; the full page reads the
  query only, as main's "From your teacher"):
  `skill=`, `set=` (bank ids, checked against the bank), `p=` (the teacher's own problem text, refused when it holds
  markup, a web address, or a word that is not a math word, so a sentence or a name never rides in), `from=`,
  `example=1`, `lang=`, `text=`. A link holds problem ids or the teacher's own problems only, never anything about a
  student. The page never writes the student's place back into the address or into storage; the set lives in the
  page's memory and is gone when the tab closes. A link with `set`, `skill` or `p` never turns the teacher view on, so
  a teacher's own address with `teacher=1` passed on by mistake shows no answers. The page asks the browser to send no
  referrer (`<meta name="referrer" content="no-referrer">`). `class=` is read only from the address, as before.
- **The per-problem card (K17).** "Card for your teacher" shows one line per problem the student checked this visit: its
  number, its words (a bank problem's words, a story's title, a meaning question without its key, the teacher's own
  link problem; a problem the student typed is "their own problem", never its text), and a status from the checker
  and the help record. Never a student's line, explanation, naming pick or meaning words. Print prints that one card;
  Copy puts its text on the clipboard. Both stay on the device; the app sends nothing. The card says: "Show this to
  your teacher now, or print or copy it. The app does not keep it or send it." A printout can carry the browser's own
  header with the page's address (a class code is not a secret within the class).
- **Teacher tools (K10).** The teacher view, Teacher notes and Map review sit behind `?teacher=1` or the teacher word.
  The teacher view turns itself off when the problem changes and is no longer remembered in the browser: with it,
  **nothing** is stored in the browser (the old `stepcheck-teacher` key is neither read nor written). The teacher word
  is printed on no page.
- **"Make a link for my class" (K24).** On the student page (For teachers) and on `/teacher`. It holds the teacher's
  picks in the page's memory only and makes a link from them; it never makes a link from a student's record. The open
  `/teacher` shows no answers; "Show answers" and the printable answer list show only on the private dashboard link
  after the server accepted its key (an accident guard, not a lock: the answers are in the page's source, as they are
  in the student page's today). The answer list prints from an address with no key. `dist/teacher.html` no longer
  carries `src/problems.js`: only names, levels and the checker's own answers.
- **The dashboard (K25, K26).** It refreshes itself every 45 seconds while its tab is visible ("Pause updates" stops
  it). The page sends "not finished" at a problem's first counted Check (the same fields, sent earlier, not
  differently); a message the server did not take is sent again later. The server now keeps, per class code and per
  day, how many problems of each id each mistake type came up in (`slips`, made from the same fields; `CLASS_SLIPS=off`
  turns it off; deleted with the day after 30 days and by "Delete all class data"). A problem's top slip is shown only
  after 3 tries in the period (`CLASS_SLIP_MIN`), so a cell never names one student's slip; the class-wide mistakes table
  is unchanged. Days are the school's days (`CLASS_TZ`), still the date only, never a time. "Yesterday" is the last day
  with practice before today. "Make a warm-up link" uses the server's counts only and stores nothing. The dashboard says
  "This page is for your screen, not the board", and Yesterday says "In a small group these numbers can point to one
  student". Limits: messages are counted per address and class code, with an outer per-address guard; the dashboard has
  its own budget.
## The checker's fixes from the Simplify review (December 2026)

The engine's fixes for the Simplify review (the story line the grey text asks for, more common slips named, side lines,
comma chains, swapped sides and the "look again" mark, and the side paths judging like the engine: the warm-up, the
questions that unlock a skill, the check-ups and the Quick review) store and send nothing new. Mistake ids stay catalog ids (the one new
mistake, `divided-other-order`, is a catalog id), which `server/classes.js` checks before it counts a message, and the
class totals have no new field. The warm-up's note on an unfinished answer and the record of the questions that unlock a skill live in the
page's memory for the visit, as before.

## Reading messy work (build step 1, December 2026)

The engine now takes step numbers, labels, short notes and "is the answer" off a line before it checks the math, and
reads a line that is only words as a note about the step. This happens in the page, on the lines on screen, during the
check. The cleaned text of a line lives only in that check's result in the page's memory, like the check itself.
Nothing new is stored in the browser and nothing new is sent. The class totals have no new field, and a note line
counts as nothing. `test/messy.js` and `docs/messy-work.md` use only the bank's own worked solutions, never student work.

## "Answer only" and answers tried without work (build step 2, December 2026)

When a bank problem is finished with only the answer line, the page's visit-only progress record keeps that problem's key
(a practice id) on the skill, so the card for the teacher can say "1 with the answer only". When different answers are tried on
one problem with no work, the page keeps the engine's reading of each answer for that problem while the tab is open, so it
can show one kind line asking for a step, and it counts, per skill, how many problems reached that line, for the card's
flag. All of it is in the page's memory and gone when the tab closes. Nothing new is stored in the browser or put in the
save code, nothing new is sent, and the class totals have no new field.

## "Check my work" (build step 3, December 2026)

The steps a student pastes or types into "Your steps, one per line" stay in the page's memory, like the lines typed on
the sheet, and go onto the sheet when the problem is used. They are checked in the page by the engine. Nothing new is
stored in the browser or sent: the check is the same as a press of Check, so the class totals get the same fields
as before ("custom" for a typed problem) and no line of the work.

## School mode (build step 4, December 2026)

School mode sends less, never more. With it on (`SCHOOL_MODE=on` on the server, or the page written by
`scripts/school-page.js`), the page makes no call to the AI coach: no hint, worked example, explanation feedback or photo
goes to Anthropic or to any host, and the server refuses `POST /api/coach` for everyone. The teacher view, which shows
answers, is not in the page. The page reads the school line from its own head; it reads nothing from the browser's
storage for it and stores nothing. Class totals are unchanged: the same fields, counts only, deleted after 30 days.

## No third party: fonts and math.js from the host (trial step 1, December 2026)

Until this step every student page load asked two other hosts for files: Google Fonts (the page's three faces) and the
jsDelivr CDN (math.js 15.2.0). Each request told that host the student's IP address and browser, and the page's
address was kept out only by the `no-referrer` rule. The pages a school trial uses now ask no other host for anything:
the folder `dist/school/` holds the student page, math.js and the font files side by side; the teacher's copy
`dist/school-teacher.html` holds them inside the one file; and `server/index.js` sends its student and teacher pages
with `/math.js` and `/fonts/…` served from its own folder. So the only host that sees a student is the one the school
chose, and that host's own logs are the one thing to name in the data-privacy agreement (whether it keeps IP
addresses, and for how long). The Claude Artifact (`dist/algebra-step-checker.html`), `dist/standalone.html` opened as a
file and `dist/school.html` still load from Google Fonts and jsDelivr; none of them is the trial's page. The teacher's
copy keeps the teacher view's switch (it shows answers), so it stays on the teacher's own device: it is not uploaded
and no link reaches it. Nothing new is stored or sent.

## Guessed answers (trial step 3, December 2026)

A bare answer flagged on a problem with steps is no longer named as a slip, so the class totals hear "other" for it in
place of a catalog mistake the student did not make: the same fields, less said. Which answers were tried stays in
the page's memory for that problem only (as in build step 2). Nothing new is stored or sent.

## Keeping progress: "Have a save code?" and the leave warning (trial step 4, December 2026)

The save code is still the only way progress crosses visits. "Have a save code?" on the Practice tab uses the tree tab's
own loader: what is typed stays in the page's memory until it is loaded or the page closes. The leave warning is the
browser's own "Leave this page?" question; the page decides to ask from the number of done skills it already holds in
memory, and from whether the student copied or saved a code, which it keeps in memory too. Nothing is stored or sent.

## Leaving, going back and coming back (step Q4, December 2026)

The browser's own "Leave this page?" question now also comes for XP or a solved problem since the save code was last
shown, for a check-up or a session under way, and for lines the student typed. The page decides this from what it holds
in memory already: three counts (skills done, XP, problems solved) as they were when the code was last shown or loaded,
and whether a check-up, a session or a line is open. The page never stops anyone from leaving.

In the check-up the browser's own Back button now shows the card before. For that each card after the first is an entry
in the tab's history. The entry holds which check-up it belongs to (the moment that check-up began, so an old one is
never mistaken for the one on screen), how many cards deep it is and how many of its entries are under it. It holds no
skill, no answer and nothing about who the student is. The address does not change, so the browser's history list shows
the page's name and nothing more. The entries go when the tab is closed.

"Welcome back", after a save code loads, shows what the code brought: how many skills are done, the XP and the streak.
The code holds nothing new and its format is the same. What is remembered (that "Welcome back" is showing) is in memory
and is gone with the next thing the student does. Nothing is stored or sent, and the class totals hear nothing.

## Hosting: the page's ETag and the slip cap (trial step 7, December 2026)

The server now sends each page with an ETag: a hash of the page itself, the same for every student and every visit
until the page changes, so it tells nothing about who asked. A browser that already has the page asks whether it
changed and gets "not changed" instead of the page again; the browser's own cache keeps the page as it always could.
The slip cap keeps at most 3,000 problem-and-mistake pairs per class per day, which only limits what the file can grow
to. Nothing new is stored or sent. `docs/hosting.md` says what to ask of a host, its own logs included.

## How a finished problem was finished (trial step 6, December 2026)

A finished problem's class message carries one more word, `path`: how it was finished (`clean`: no line flagged and no
help; `alone`: a line flagged and fixed with no help; `help`: with help; `shown`: the full worked solution came up;
`answer`: the answer alone on a problem with steps). The server refuses any other value and refuses it on an unfinished
problem. It is counted like the rest, per class code per day, with no name, no id of a student and no order, and deleted
after 30 days. (Until the fix step of December 2026 the server dropped these counts each time it restarted, so it kept
less than this says; it now keeps them like the other counts. Nothing new is stored or sent.) The dashboard sums it for
the view on screen ("How students finished", with how many problems with a mistake or help were fixed alone). It is the
trial's measure of "students fix their own slips". "Download these totals (CSV)" makes a
file of the view's numbers in the teacher's browser: problem names, mistake types, the five words and counts, no class
code, key, name or student work; nothing is sent to make it. As with every count, a small class's numbers can point at
one student, which the dashboard already says.

## The Regents link (trial step 5, December 2026)

`?regents=1` (and `&day=1`) in the address carries no student data; the page reads it once and keeps it in memory. A set
it opens is a set the button would open: the same class messages when a class code is in use, nothing else.

## Teacher links (build step 5, December 2026)

A teacher link (`?skill=`, `?standard=` or `?set=`) carries only skill ids, a standard's code or problem ids, chosen
by the teacher. The page reads it from its own address, works out the problems in the browser and keeps nothing: no
list of who opened it, no record that a set was assigned or finished. Nothing new is sent: the problems are bank
problems, so class totals get the same fields as before. A link names no student and holds no student work.

## Typed problems in a link and the link maker (ideas step 2, December 2026)

A link may now carry the teacher's own typed problems (`?p=`, up to 12). The link holds problems, never student data:
the problems' words, and the class code when the teacher adds one, chosen by the teacher. The student page reads them
from its own address with the engine, in the browser, and keeps nothing; the words are shown under "From your teacher"
and never sent. A problem with a web or mail address in it is left out, so a link can't put an address in front of a
student. A typed problem counts in class totals as "custom", exactly as a problem a student types: the same
fields, no problem text. The page writes nothing new to the address or the browser's storage.

"Make a link to a standard, a worksheet or a unit" in the Teacher app builds the link in the teacher's browser. What the teacher types (the
worksheet, the ids, the class code) stays in that page's memory: it is read by the engine there, never sent to the class
server or anywhere else, and gone when the page closes. The link is copied with the browser's clipboard, or selected for
the teacher to copy; nothing is stored. To read the worksheet, the Teacher app loads math.js from the same CDN
(jsDelivr) the student page loads it from; that request carries no class code and no typed words. It loads it only when
the teacher picks "My own worksheet", so the dashboard (whose address holds the class's key) runs no code from the CDN
otherwise, and its totals never wait for that download; the script carries the file's SRI hash (`integrity`, worked out
by `build.js` from the pinned copy), so the browser runs it only if it is exactly math.js 15.2.0. When the student page
writes the class code into its address, it changes only the `class=` piece; the typed problems stay as they were.

## Print pack (build step 6, December 2026)

A printed sheet holds bank problems and, from the teacher view only, their answers: no name, no student work, no
result. The page builds it in its own memory and hands it to the browser's print dialog; nothing is stored or sent. To
print fresh problems the page remembers which problems were opened in this visit (memory only, gone when the page
closes). Which skills a recheck sheet covers comes from the card for the teacher the student is already showing.

## Exit ticket and "Find the mistake" worksheet (ideas step 3, December 2026)

Two more sheets of the same kind. The exit ticket holds fresh bank problems on the skills of the card for the teacher (the
skills worked on in this visit, ids the page already keeps in memory), twice on one page; the worksheet holds planted
sample work from the bank ("a student's work" is the bank's made-up sample, never the student's own lines) with three
choices from the built-in catalog. Neither holds a name, the student's work or a result. Each copy of the exit ticket has
a blank line for a name and a date (step Q15): **a name is written on paper only, by hand, and never typed into the
app.** The page has no box for one, and the line is two empty rules drawn when the sheet is printed. The paper belongs to
the teacher, like any exit ticket. To keep the sheets fresh
the page leaves out every problem the student saw in this visit, using only lists it already keeps in memory for its own
features: the problems opened, the warm-up questions asked, the Quick review's questions and the worked lines it showed,
the check-up and unlock questions, Today's session's planned problems and the "Find the mistake" rounds shown. It also
remembers which problems it put on a sheet in this visit and how many worksheets it printed, so the next sheet is
another set (ids and a count, memory only, gone when the page closes). Since step Q15 it also keeps the last sheet of
each kind for the visit (its problem ids, its skill ids and which of its problems had been seen by then), so the answer
key and a second copy are for that same sheet; that too is memory only. The answer keys print only from the teacher view;
a key names the skills the sheet covers. Everything is built in the page's memory and handed to the browser's print
dialog; nothing is stored or sent, and no AI is called. The Teacher app's link maker only says in words how to reach
these sheets; it adds nothing to a link.

## "What to reteach tomorrow" (ideas step 4, December 2026)

The teacher dashboard's new box shows only counts the dashboard already showed: the 7-day number of problems in which
each mistake type came up, the same numbers as the "Mistakes that came up most" table. It picks the three biggest in the
teacher's browser and puts beside each the built-in catalog's name and guiding question and three warm-up problems from
the problems in the app, with their answers worked out when the page was built. The server is unchanged: no new field in the
totals, no new route, nothing new kept in the data file. "Print for the board" builds the sheet in the page's memory and
hands it to the browser's print dialog; the sheet holds the mistake names, the questions, the warm-ups and their answers,
and no class code, name, date or count. Most browsers add a header and footer to a printout by default: the date, the
page's title and its address, and the dashboard's own title has the class code and its address the code and the key
that can delete the class. So while the sheet prints, the title is "Warm-ups" and the address has no # part (changed in
place, nothing loaded or sent); both go back when printing ends (the review of ideas step 4). Printing the dashboard
itself with Ctrl+P or Command+P does the same: the page catches the key, changes the title to "Teacher app ·
Algebra Step Checker" (once "Teacher dashboard · …") and drops the # part of the address, then prints, and both come back after. The browser's own
Print menu changes only the title: Chromium reads the address for the footer before the page is told printing starts,
so docs/for-teachers.md says to use Ctrl+P or turn off the print dialog's headers and footers. Nothing is stored in the
browser or sent, and no AI is called. As with the table, a small class's counts can be one student's: the box adds
nothing to what the totals already say about them.

## Adult brief (build step 7, December 2026)

The brief in the teacher view is worked out in the page's memory from the line on the screen (the slip the checker
named, the student's own text where it went wrong, a question from the built-in catalog and a worked example with other
numbers). It is shown only while the teacher view is on and goes when the line changes or the page closes. Nothing is
stored or sent, and no AI is called for it.

## Regents practice "Like the real day" (build step 8, December 2026)

The switch and which sets were started with it on stay in the page's memory for the visit. A handed-in question is
checked and counted exactly as a Check is (the class totals get the same fields); nothing new is stored or sent.

## Projector view and the first hint switch (build step 10, December 2026)

Whether a "Find the mistake" round is shown in projector view stays in the page's memory for the visit and is
offered only with the teacher view on; it changes how the round looks, nothing else. The first hint switch is a
line in the page's own code, off, read from no address or storage. Nothing new is stored or sent.

## Natural work: story side work and the decimal comma (ideas step 1, December 2026)

The engine now reads more of what students write on paper: a true number line worked out on the side of a story
("5 + 1 + 13 + 9 + 12 = 40" before "40/5 = 8"), a sentence answer after the work and a decimal comma ("x = 2,5", read
both ways when it could be a list). All are read in the page, on the lines on screen, during the check; the results of
the side lines and which reading of a comma stood live only in that check's result in the page's memory, like the check
itself (the teacher view's Notes may say "read as x = 2.5"). The page does not ask for or keep the student's language
for this (the comma is read the same way in every language). Nothing new is stored in the browser or sent, and the class
totals have no new field.

## Class pacing: the unit in a link (ideas step 5, December 2026)

A link may now carry the unit the class is on (`?unit=quadratics`): a skill tree region the teacher picks, the same
for every student who opens the link, and never anything about a student. The student page reads it once from its own
address and keeps it in memory for the visit; it changes which skills "Next on your path", today's quest and "Today's
session" pick, which region the skill tree tab opens on, and adds the words "Your class is on …" to other regions.
Which skills it picks is worked out in the page from the visit's own progress record, as before; nothing is stored in the
browser, nothing new is written to the address (the teacher view's "Copy a link" keeps the unit, as it keeps the class
code), and nothing is sent: the class totals have no new field, and no AI is called. The Teacher app's "Unit" picker
only adds `unit=` to the link it builds in the teacher's browser; nothing is sent to the class server for it.

## Card codes: reading a student's card from a distance (ideas step 6, December 2026)

The closed card behind "Card for your teacher" now ends with one line, "Card code: 5D5S-02GG-80ZB-D". The code is
worked out in the page's memory from the card already on the screen and holds only what that card shows, as ids and
counts: problems finished alone, with help and with the answer only; the exit question's skill and whether it was solved
on the first check; the one skill that most needs the teacher (its id, its flags as codes, the suggested move as a code,
how many times the same mistake came up, the foundation skills behind a prerequisite gap, or the check-up's reason and
the skill it stepped down from); the mistake types that came up twice or more (catalog ids with two counts each); how
many problems were started and not finished, with the one mistake type that came up in most of them (a count and a catalog
id, step Q15); up to
three skills to recheck on paper (ids, and whether the check-up credited each one without asking); and how many more
mistakes or skills sit under Details. It never holds a name, problem text, work, an answer, a date, a class code or the
rows under Details (`src/cardcode.js`; `test/cardcode.js` checks this with names, problem text, work, dates and class
codes added to 3,000 cards). The student shows the code or reads it out; nothing is stored in the browser or sent, and
the class totals have no new field. The teacher types it into "Read a card code" in the Teacher app (`/teacher`, any
screen but the one that shows a new class code) or in the student page's teacher view; it is read there, in the
teacher's browser, and drawn as the same card. Nothing typed into the box is stored or sent (no request is made), and the
card goes when the page closes. A card code typed into the student's own save box by mistake is read the same way, in the
page's memory, only to say which code it is; nothing is stored or sent there either. A code read by someone else tells them only what the student's screen showed the
teacher; like the card, it says nothing about who the student is. No AI is called.

## The save code under "You finished …!" (ideas step 7, December 2026)

When a skill becomes done through the student's own work (a solve, the step explained after it, or the skills named after
it), the "You finished …!" line in the feedback now has one more line under it: "Your save code: 0H74-…. Write it down.
Next time, press “I have a save code”." (Regents practice's multiple-choice panel says "You finished …!" in its own
words with no code line.) The code is the same save code the Skill tree tab's box shows, worked out in the page's memory
from the visit's progress when the line is drawn (and again when the student comes back to the Practice tab or a "Quick
review" answer changes the progress), so it holds exactly what the save code holds (the section on the skill tree's save
code above) and nothing more; the save code's format is unchanged. The page scrolls just enough to show the line; the
focus does not move. It shows once per finished skill per visit and goes with the next check. Nothing is stored in the
browser (no storage, no cookie), nothing is sent, the class totals have no new field, and there is no pop-up (the browser's own
question on leaving is under "Leaving, going back and coming back"). The code is on the student's screen, as it already was on the tree tab and on the
closing screen of "Today's session"; it says nothing about who the student is. No AI is called.

## The Learn lines of "Today's session" (ideas step 8, December 2026)

The Learn step of "Today's session" now shows two or three short lines on the idea of the skill above its worked
example ("Like terms have the same letter with the same power."), in English or Spanish. The lines are fixed text written
for each skill in `data/learn.json` and carried inside the page, like the worked examples; nothing is fetched to show
them. The page only picks the lines of the session's skill in the page's language, and leaves them out when one of them
could give away a problem of the session (the leak guard, worked out in the page's memory). The student types nothing
there and nothing about her is used to choose them. "Read aloud" reads them with the device's own voice, as it reads the
example, and the math words in them open the same glossary card as elsewhere. Nothing is stored in the browser (no
storage, no cookie), nothing is sent, the class totals and the card for the teacher have no new field, and no AI is called.

## The hand-over docs (ideas step 9, December 2026)

No stored value or sent field changed. Three documents and one script were added or rewritten; the review's fixes to
the app change only what the page shows (the picker stays open on a teacher link, the "explain one step" line, which
problem "Practice this skill" opens, the welcome line of a code with no done skill, a practice problem's name on the
dashboard, the key button's words), all from what the page already had in memory. The tryout guide (`docs/tryout-guide.md`) asks a teacher to keep notes on paper with no names, to have
students copy card codes onto slips with a number in place of a name when the slips leave the classroom, and to send the
owner only those notes, the card codes' lines by slip number, the lines where the teacher and the checker disagreed, the
dashboard's counts and the answers to its questions: never names, photos of student work, or a save code or card code
next to a name. It also asks the teacher to do their own practice on a link with no class code (or to press "Leave
class"), so the class totals count only students' work. Real student work goes into `test/real/` only with the district's written OK, typed by the owner from the teacher's notes, under a
number, with no names, initials, IDs, class periods, school or teacher names or dates (the rules of
`test/real/README.md`, which the runner enforces by refusing any other field), and only where the district agrees the
files may be kept, since a committed file stays in the project's history. The screen-reader checklist adds steps a tester follows
on the page with made-up problems; the save code it hears is the tester's own. `scripts/spanish-terms.js` reads only the
app's own Spanish words in the project's files and writes `docs/spanish-terms.md`; it reads no student data and sends
nothing. The README's steps for the AI coach quality check say how to keep the API key out of the screen, the shell's
history and every commit; the check still sends the model only the 60 hand-written slips.

## Version 1 merged with main (December 2026)

Merging the Simplify review's version 1 prototype with main stores and sends nothing new. The core page reads a
teacher's link through main's `src/links.js` (the same keys, plus `standard=`, which only picks bank problems); what
it reads stays in the page's memory, and `src/link.js` is gone. The card code (ideas step 6) is now format 2 (format 3 for a card with a problem left unfinished, step Q15, above): besides
format 1's ids and counts it carries one more flag bit (slips the checker could not name came up again and again) and
one bit for a focus skill that was cleared by the end of the visit; still no name, problem text, work, answer, date or
class code, and a format-1 code still reads. The Teacher app carries both link makers (version 1's, with "Show
answers" only on the private dashboard link, and main's, whose worksheet is read in the browser and never sent), the
reteach box, the card code reader and version 1's warm-up link; it still carries no copy of `src/problems.js`, only the
names, levels and engine answers of `scripts/teacher-data.js`, and main's warm-up answers on the reteach sheet's key.
The totals answer is version 1's (Today, the last practice day and the top slip per problem from 3 tries), which the
reteach box reads in its 7-day view.

## "What is it asking?" (step-asking, December 2026)

Before the work box of a word problem and before the answer box of a quick check-up question, the student types what
the question wants in their own words, picks what the answer will be from three choices and sees "Find: …" over the
work; in the check-up a right answer also needs one step of the student's own. Since December 19, 2026, a plain
check-up question (a Simplify, an Evaluate, a Factor, one equation or inequality, no story) skips the own words and the
pick, so nothing is typed there but the work, and its teacher row says the pick was not asked ("not asked (a plain
question)", counted out of "Read the question"). What the student types in "In your own
words" is never graded, never sent (not to the class server, not to the AI coach, which never sees it), never stored in
the browser and never put in the save code: it stays in the page's memory only while that problem or question shows, as
the student's own note over the work, and it is dropped as soon as another problem or question opens (the browser
checks read the page's memory to confirm it). The pick and the step proof are worked out in the browser by
`src/asking.js` and the engine. For the teacher, the page keeps, for the visit only, one row per problem or check-up
question: where it was (word problem or check-up), the skill id, the kind of goal, whether words were typed or skipped,
how the pick went and, in the check-up, whether a step was shown; never the words, the choices picked or the lines
typed. The card for the teacher shows one clause ("Read the question: n of m right first time") and the teacher notes the rows,
in English. Nothing new is stored or sent, and the class totals have no new field. Since December 20,
2026 the quick check-up has none of these steps (word problems keep them), so a check-up question records no words,
pick or step.

## The opening check-up and practice on open skills (December 20, 2026)

The full page now opens on the quick check-up (the owner's decision), and practice offers only skills that are open on
the tree. Whether the opening check-up is running, finished or ended by a save code lives in the page's memory only
(`OPEN` in `src/app.js`): it is never stored in the browser, never sent and never put in the save code, so a reload
opens the check-up again and the app still keeps nothing between visits. The check-up itself is the quick check-up as
before (its answers are checked in the browser by the engine; ids and true / false only, memory only); its done screen
marks skills done for the visit as before. A save code typed on the first card goes through the same code as the tree's
save box (`saveLoadBox`, `loadCode`): read in the browser, never stored or sent, and the typed text is dropped when the
box closes. Which problems the picker lists is worked out in the browser from the tree's record for the visit; nothing
about it is kept. A teacher's link is read from the address as before. Nothing is stored in the browser, nothing new is
sent, and the class totals have no new field. The browser checks
(`E2E_ONLY=open-checkup`, `E2E_ONLY=open-only`) confirm that nothing is stored or sent.

## The Teacher app: class code sign-in (December 2026)

The teacher page became the Teacher app (the owner's decision, December 20, 2026): the teacher signs in with the class
code and its teacher key, with no password and no account, and students use the student app at home on their own (no
code, nothing counted) or join the class for a class activity. **Nothing new is stored or sent.** The server keeps what
it kept before (codes, key hashes, dates and counts) and has no new route: a typed sign-in is the dashboard's own totals
request (`GET /api/class/:code/totals`) with the key in its `Authorization` header, so it is logged as
`/api/class/:code/totals` with its status, never with the code or the key, and it counts against the dashboard's budget
per address and class. `/teacher/` and `/teachers` only redirect to `/teacher`. In the browser, the key lives in the
Teacher app's memory while the tab is open: never in localStorage, sessionStorage, a cookie or IndexedDB, never in the
address after a typed sign-in or "Open my dashboard" (no new history entry), and the sign-in fields are emptied once the
sign-in worked (the browser checks read the address, the history, the storage, the page's markup and every field for
it). The sign-in form has no action and no field names, so nothing typed can go into an address. The new class's screen
shows the key once; **Copy the code and key** puts it on the teacher's clipboard and **Print** sends a sheet to the
browser's print dialog, both only when the teacher presses them. The old private link (`#c=…&k=…`) still signs in in
one step, and is offered as an option whose words say it carries the key. **Sign out** forgets the code, the key and the
totals and takes the `#` part out of the address. A wrong code and a wrong key get the same line, so the app does not
say which part was wrong (the server's own answers, 404 and 403, still differ, as the student page's code check already
tells whether a code exists). On the class server, the student app's closed "For teachers" box ends with one plain link
to `/teacher`; the student page sends nothing new and stores nothing new.

## "I get lost here" in worked examples (December 21, 2026)

In a worked example (the app's own example, never a student's work), each line is a button. A student presses the line
where it stops making sense, and a small panel opens under it: the line before and this line with the part that
changed marked, the move said another way, a picture of that step and the same move on other numbers. It ends with
"That helps", "I'm still lost" and Close. Everything in the panel is worked out in the page from the example itself; the
math engine checks the short example, and every word goes through the page's leak guard against the student's own
problems, so nothing in it gives away an answer.

**What stays in memory, for the visit only:** one row per example line pressed: the move's id (for example
"distribute"), where the example was (See an example, a hint, Today's session, ...) and yes or no for "That helps" and
"I'm still lost". The page also keeps which example and line it was, to count each line once; that never leaves the
page's memory and is never shown. Nothing the student types is involved, and nothing is stored in the browser.

**What is sent:** nothing. Pressing a line is not a problem attempt and not help: the class totals hear nothing, the
progress record and the save code are unchanged, and the AI coach is not used.

**What it shows the teacher:** one clause under "Details" on the card for the teacher ("Got lost in a worked example at:
Distribute (2); “That helps” 1, “I’m still lost” 1.") and, in the teacher notes on the student's own device, one row per
move (lines pressed, the two answers, where). Move names and counts only; in the open page only, never stored or sent.

## The solved band, a finished skill's block and the closing screen (step R5, December 2026)

A solved problem now shows its XP as a small chip and the skill's "n of 3 on your own" as pips; a finished skill shows
a small list of the XP that problem added, and the save code with a Copy button; the session's last screen shows the
skill's pips and the save code in a box of its own. These are new pictures of numbers the page already had.

**What stays in memory, for the visit only:** for the problem just solved, which XP amounts were added and for what
(the first check, the solve, a finished skill, today's quest, a mission), as numbers. They are dropped with the next
problem. Nothing the student types is involved, and nothing is stored in the browser.

**What is sent:** nothing new. "Copy code" puts the save code on the clipboard only when the student presses it, as
the Copy button on the Skill tree tab does; the code holds what it always held (see "The skill tree's save code" above).

**What it shows the teacher:** nothing new.

## The Skill tree tab's new look (step R7, December 2026)

The tab was drawn again: a "You are here" strip over the map, the world map as rows of cards, the path so far beside
a region's rows, a shorter drawer, a card for "Regents ready". These are new pictures of what the page already had:
the skill the student is on, XP, the streak, the rocket, today's quest, which skills are done.

**What stays in memory, for the visit only:** one short list, the ids of the skills whose problems were checked this
visit, the last one first, so the tab can say where the student is (it is emptied when a save code is loaded, is not in
the save code, and is never shown to a teacher as a list). The strip, the cards and the rail are drawn from the
visit's progress record and the game's numbers, as the old bar and map were. Whether "Today's quest" or "What the
marks mean" is open is the page's own state and is gone with the visit. Nothing is stored in the browser.

**What is sent:** nothing new. The tab still sends nothing by itself; the save code is shown and copied only when
the student asks, as before.

**What it shows the teacher:** nothing new. The teacher notes and the map review are as they were, in English.

## The Teacher app's new layout (step R9, December 2026)

The Teacher app was laid out again in the app's look ("Trail"). It collects, stores and sends nothing new. What a
teacher sees about a class changed in three small ways, all from the counts the server already sent:

**What is shown differently.** "Plan the next class" is now on the dashboard whatever days the tables show. Its
first part, "What to reteach tomorrow", reads the last 7 days, as before (it used to show in the 7-day view only). Its
second part, the warm-up link, reads the last day with practice before today, as before (it used to show under "Last
practice day" only). Both come from the one answer of `GET /api/class/:code/totals`, which always held all four
periods; no new request is made and no new count is kept. A problem's top slip still shows only at the server's
minimum count, and "Other or unclear" is still left out of the reteach list. The totals are now one row under the
class's band in every state, and "Read a card code" sits right under them.

**The class code on screen.** The dashboard's band shows the class code in large letters beside the students' link.
The code was on that screen before (in the heading and in the link). It is as large as the totals, and the link is in
large letters, so a class can read both from the back of the room; "For your screen, not the board." stands in the
same band, beside the time of the last update. The foot of the dashboard says it in full and once: the page is for the
teacher's screen, no names, accounts or student work are kept, and in a small group the numbers can still point to one
student. (An earlier line there said "nothing tells one student from another"; it read as the opposite, so it is
gone.) The teacher key is never on the dashboard. Neither the code nor the key is in a printed title or address, and
since the review the printed sheet itself is headed "Class totals" with the day and holds no class code.

**What was decided not to build, for privacy.** No list of the card codes a teacher read is kept, not even in the
tab's memory: a card is on screen until the next one is typed, as before, or until the teacher presses "Clear card",
which takes the card and its code off the page. Signing out does the same. No button opens the student page with the
teacher view on: an address with `teacher=1` in it would be one press from being shared. The print sheets did not
join the Teacher app: they need the whole problem bank with its answers, and the Teacher app, which anyone can open
without a key, carries none of it (only each problem's name and the answers shown after sign-in, as before).

**"Start at problem".** In "Make a link to one skill" a teacher can pick the problem a link starts at. The link then
holds the problems from that one on (on the core page: the same list with `from=`). A link still holds problems and
the class code only, never anything about a student. Nothing is stored in the browser, as before.

## Slips named as what the student did (step Q3, December 2026)

The checker names one more kind of slip (the plain numbers of one side put together to another total), the page says
"Look at: …" where it said "The slip: …", some pictures and hints changed, and the AI coach's hints get one more check.

**What stays in memory, for the visit only:** nothing new. The new name is one more id in the list of mistake types the
page already keeps for the visit (the teacher view, the card for the teacher). The check of an AI hint runs in the page: the
hint's text is given to the math checker next to the student's own lines, and nothing of it is kept beyond the guard
log the teacher view already had.

**What is sent:** nothing new. With class totals on, the new mistake type can be one of the ids in the same message
as every other type, with no new field. A hint the page refuses is not sent anywhere.

**What it shows the teacher:** the new name in the same places as every other mistake type, and one more reason in the
guard log ("it wrote out a line that works in place of line n").

## Help that stays on screen (step Q7, December 2026)

The hints and the picture a student has open stay on screen while they change their work, until the next Check. The
"See an example" and "What's next?" panels open where they can be seen, and a request to the AI coach has a time limit.

**What stays in memory, for the visit only:** nothing new. The hints were already kept in the page until the next Check
or the next problem; they were only taken off the screen at the first key. The page now also remembers which line the
note stood beside. All of it goes with Clear, another problem or a reload.

**What is sent:** nothing new. A hint that stays is not asked for again and is not counted again in the class totals. The
check that a kept hint does not say the answer to a changed line runs in the page. A coach request that takes longer
than the limit is dropped, and the built-in hint shows.

## Typing and checking on a phone (step Q8, December 2026)

On a phone a row of math keys with Check sits over the keyboard while a line is being written. A deleted line can be put
back for ten seconds. A long line gets smaller, and fades where it is cut.

**What stays in memory:** the text of the last deleted line and its place, for ten seconds, in the page only. A Check,
another delete, Clear, another problem or a reload ends it sooner. Nothing is written to the browser's storage.

**What is sent:** nothing new. A deleted line is not sent anywhere, and the row of keys writes into the line like the
math keys that were there. The page's size and the keyboard's height are read in the page and are not sent. When a school
runs the app's own server with class totals on, that server now says so in the page's head. The line is the same for
everyone.

## The check-up, the first run and the session screens (step R6, December 2026)

New layout and drawings only. The trail, the pin's place on it, the stops of a session or a Regents set and the picture
beside a lesson's idea are drawn on the page from what it already keeps in memory for the visit (which card or problem
comes next, which are finished) and from the app's own worked examples. Nothing new is kept, stored or sent, and a reload
clears it. "Card for your teacher" shows the same rows as before; it is shown at the end of a session, or once the
session is stopped, instead of during it.

## Twelve skills that ask their own question (step A2, December 2026)

99 new practice problems and new check-up questions for twelve skills, and a mark on the older problems of bare
arithmetic: a warm-up is practice that does not count toward finishing a skill.

**What stays in memory, for the visit only:** nothing new. The record of a try on a warm-up says that it was one, so the
tree does not count it. The stories are made up; no name in them is a student's.

**What is sent:** nothing new. The new problems have ids like the older ones (`pool-stat-two-way-table-12`), and with
class totals on such an id goes in the same message with the same six fields. A warm-up is counted there like any other
problem: finished or not finished yet. Nothing says that it was a warm-up.

**What it shows the teacher:** the new problems in the same lists and counts. In the teacher's own problem list a
warm-up's name ends in "(practice only)".

## Loading, sound and the coach's limit (step Q10, December 2026)

The page starts faster, sound starts off, and each class has its own share of the AI coach.

**What stays in memory, for the visit only:** whether a link said "sound off" (`sound=off` in the teacher's link). It is
read from the address each time, like the rest of a teacher's link, and says nothing about a student.

**What is sent:** the coach request now carries the class code, in a header (`x-class-code`), when the student is in a
class: it is used only for the limit and never logged. It is not in what goes to the model, and it is not kept: the
count for an address and a class is in memory only and is dropped when its 5 minutes end. Nothing else is new.

**What it shows the teacher:** nothing new. The link maker has one more box, "Keep sound off".

## No dead ends in the first ten minutes (step Q1, December 2026)

Next, Check, the check-up's answer box and "My own problem" now always show the way on.

**What stays in memory, for the visit only:** which skill "Next problem" went to (one skill id, for the line under the
problem; gone with the next problem), and which points on the grid the page has already asked about, so it asks once. A
reload clears both. What a student types into "My own problem" is read on the page to choose one of two fixed notes; it is
not kept anywhere new.

**What is sent:** nothing new. When Check only points at "Write this line", nothing is checked, so no class total is sent.

**What it shows the teacher:** nothing new.

## Short names for the skills (step Q16, December 2026)

Every skill has a short name for students beside its long one. Both are words in the page, the same for every student.

**What stays in memory, for the visit only:** nothing new. **What is sent:** nothing new. The save code, the card code and
the class totals hold skill numbers, ids and counts as before, never a name, so older codes still load.

**What it shows the teacher:** the long names, as before.

## "Find a skill" reads what students type (step Q11, December 2026)

The search box on the skill tree now understands a student's own words, in English and Spanish.

**What stays in memory, for the visit only:** what is typed stays in the box and is gone when a result is pressed, the box is
cleared or the page is reloaded. It is compared with the skill names, their descriptions and a short list of other words,
all of them inside the page. No list of past searches is made.

**What is sent:** nothing. The words are not in the page's address either (that names only the skill or region opened).

**What it shows the teacher:** nothing. A student may type anything into the box, a name too, so searches are never counted
or shown.

## Gaps the check-up found (step Q9, December 2026)

The check-up now says which skills it asked and the student missed, when they are not the starting point.

**What stays in memory, for the visit only:** those skill ids, in one list (at most as many as the check-up asked, so six).
A save code that is loaded empties it. No answer and no words the student typed are kept.

**What is sent or stored:** nothing. The save code, the class totals and the card's code are as before.

**What it shows:** the student sees at most two of them by name on the check-up's last screen ("Also worth practicing:
…") and a mark, "Worth practicing", on the skill tree. The card for the teacher, on the student's own screen, lists them in the
check-up's row ("Asked and missed: …") and in the line to copy onto a group sheet. There is still no score and no count.

## The way on after a solved problem (step Q2, December 2026)

After a solve the page shows the verdict and one Next. Naming the skills, explaining one step and "What you just practiced"
are in one closed box under it.

**What stays in memory, for the visit only:** whether that box is open for the problem on the sheet, and whether it opened
by itself because explaining a step was the last thing a skill needed. Both are gone with the next problem. What a student
writes in it is kept as before: on the page, until the next problem or the tab closes.

**What is sent:** nothing new. Opening or closing the box sends nothing and counts as nothing: not as help, not as a try, and
it gives or takes no XP. The class totals have the same six fields.

**What it shows the teacher:** nothing new. The card for the teacher and the teacher notes say the same whether the box was opened or not.

## The picker folded to one line, and Regents practice's row and sheet (step Q12, December 2026)

While a way to practice is open, the topics fold to one line, "Pick something else". In a Regents set the credit, "Next
question" and the formula sheet stand under the work.

**What stays in memory, for the visit only:** whether the two folds are open, which way or round folded them last, and
whether the formula sheet is open in this set. None of it holds an answer or what the student typed.

**What is sent or stored:** nothing. The class totals, the save code and the card for the teacher are as before.

## The winter looks (step B, December 2026)

A student can pick a winter look, Holiday or Winter, in the Display panel, and turn on "Let it snow". Everyone starts with
neither.

**What stays in memory, for the visit only:** which look was picked and whether the snow is on, beside the pen color and
the text size. It is gone when the page is closed.

**What is stored or sent:** nothing. The look is not in the save code, the class totals, the "Card for your teacher" or a request to
the AI coach. No link and no teacher's switch can set it, so it says nothing about the student to anyone. The pictures are
drawn by the page itself; none is loaded from another site.

**Why it asks and is not on by itself:** not every student keeps the same holidays. "Holiday" is a choice a student makes
for their own screen, "Winter" has no holiday in it, and the check-up, Regents practice and print never show either.

## "Find the mistake" from a link, and a short list (step Q13, December 2026)

A teacher's link can open "Find the mistake" on a skill (`?find=<skill>`), and the list of skills starts with a few good
ones.

**What stays in memory, for the visit only:** which skills were practiced this visit and in what order (the skill tree
already kept that), whether "More skills" is open, and what is typed in the search box over the list. The words a student
writes about a line are kept as before, on that round only; now the student may skip them, and the
round's row in the teacher notes then says "skipped" under "Own words".

**What is sent or stored:** nothing new. The link holds skill ids only, never anything about a student, and nothing about
who opened it is kept. A round still sends nothing to the class totals. A photo of a whole page under "My own problem" goes
to the AI coach with the same words and for the same reading as a photo of the work always did, only after the student
presses "Read my work"; it is kept on the page until the problem is used and stored nowhere.

**What it shows:** the projector view shows the round and nothing else, so a save code or a student's card on the same page is
never on the wall.

## What counts toward "done" (step C1, December 2026)

A skill is done when the work shows it: the steps are written down, one step is named on the skill tree, and a skill whose
questions can be guessed asks for right first tries.

**What stays in memory, for the visit only:** for each skill whose questions can be guessed, which questions were tried, in
what order, and whether each first try was right or missed (question ids, yes or no, never the pick or a word the student
wrote); which problems were finished with the answer only (ids, as before); and whether a step was named as the checker saw
it.

**What is sent or stored:** nothing new. **The save code does not carry misses.** It holds what it held before: the skills
that are done, the XP, the streak. So a student who comes back with a code starts these questions fresh, and a miss from
another day is known to nobody. The class totals get the same counts per problem as before.

**What a teacher sees:** the card a student shows still says "Finished alone: 3 (1 with the answer only)", and the teacher
notes say how the skill counts. Both are gone when the page closes.

## Help that comes earlier (step D3, December 2026)

When the same kind of slip came up on two problems in a row, its first time on the next problem opens the short warm-up at
once.

**What stays in memory, for the visit only:** the order in which the problems were checked, as the keys the page already
used for them (a practice problem's id, or a hash of a typed one, never its text), and with each slip that came up the
kinds it was named as. A reload clears both.

**What is sent or stored:** nothing new. The warm-up's questions come from the page's own files, its answers are checked
on the page, and the class totals hear nothing about it, as before.

**What it shows the teacher:** the slip's row in the teacher notes says that a warm-up opened, as it did at the third try.

## "Done today" and a later day (step C2, December 2026)

A skill finished in one visit says "Done today. Check again another day." One more solve on the student's own on a later
day, or a right answer in the Quick review, finishes it for good. The session's last screen says where today's skill
stands: done today, done, or what is still to do.

**What stays in memory, for the visit only:** for each skill, the day it was done, whether a later day is still to come,
and the day of the last solve with no help (dates only, from the device's own clock; no times of day). They sit in the
same record as the counts the tree already keeps and are gone when the page closes.

**What the save code holds about it:** the one mark in the table above ("The skill tree's save code"). The student
carries it, on paper or as a photo.

**What is stored or sent:** nothing. The class totals have no new field and hear nothing about it.

## Risks and what was done about them

| Risk | What the prototype does | What is left |
| --- | --- | --- |
| **A small class.** If only one student practiced, the totals are that student's. | The dashboard says so, and asks teachers to keep the link inside the school. | The teacher can still tell. The teacher is a school official who already sees that student's work in class. |
| **A lost or shared teacher key or private sign-in link.** Anyone with the code and the key can see the totals and delete the class. | The key is long and random (144 bits), stored only as a hash, and never logged. Sign-in tries share the dashboard's budget per address and class (`CLASS_DASH_LIMIT`). The Teacher app keeps the key in memory only, and **Sign out** forgets it. The teacher can delete the class at any time. | There is no way yet to get a new key for the same class. The teacher has to delete the class and make a new one. |
| **Fake counts.** Someone who has the code can make the totals wrong. | Codes come from 887 million possibilities, which makes guessing slow. Each network address may send 300 messages per 5 minutes and make 5 classes per hour. Counts can be added, but not read. | A student who knows the code can still add made-up counts. The dashboard says to treat totals as a guide, not a grade. |
| **Too many classes fill the server.** | At most 500 classes (`CLASS_MAX`), and at most 5 new classes per hour from one address. | – |
| **The data file is stolen.** | It holds only codes, key hashes, dates and counts. | Real use needs HTTPS and an encrypted disk (see the checklist). |
| **Another site tricks a teacher into pressing Delete.** | Other sites can't put the Teacher app inside a frame. | – |
| **A whole school shares one internet address.** | The class message limit (300 per 5 minutes) fits a full class. | The AI coach limit counts each class apart (30 requests per 5 minutes per class at an address, and five times that for the whole address), so one class can't use up another's; it may still be low for a whole class. Raise `COACH_RATE_LIMIT` ([`docs/hosting.md`](../hosting.md)), and set `COACH_TRUST_PROXY=1` behind a proxy you run. |

## The class plan and its sample class (January 2027)

"See a sample class" in the Teacher app shows a week's plan for 24 made-up students. The names and the work are invented by a script (`scripts/sample-class.js`) and are part of the page. Opening it needs no sign-in and asks the server for nothing. Its other screens, the skills table, one student's page with graphs by week (step T3) and "Did it work?" (step T4), are drawn from the same made-up class; the address of a student's page holds only a made-up class number. The changes a teacher makes stay in that tab's memory and are gone when it closes; nothing is stored or sent. A teacher can save the plan and the numbers as files. The page makes them on the teacher's own computer and sends nothing. They hold class numbers; names go into the two spreadsheets only when "Include names" is ticked, and never into the saved plan. A lesson written down for "Did it work?" is picked from lists, so no words about a student can be typed. What is printed is the teacher's own paper: the plan names the made-up students, and the sheets for students name no one. No real class can open a plan. That would need a record of each student, which is a separate decision ([`student-progress-decision.md`](student-progress-decision.md)).

## The record by class number, switched off (step T5, January 2027)

A record by class number is built and **off**. Off means: no number box, no check-in, no new message, and the class totals above are all a server keeps. Turning it on needs the signatures and the steps in [the decision page](student-progress-decision.md), section 1.12. What follows is true only on a server where it is on.

- **In the page's memory, for the visit:** the class number. It is asked each visit and never goes in the address, the history or the browser's storage. A check-in's typed answers stay on the page.
- **Sent:** one message per press of Check, with the fields of the decision page's section 1.5 and no others; and one message per weekly check-in, with each question's skill and right or not. No name, no work, no answer, no time of day.
- **Kept:** those rows by number and day, one file per class, for 30 days or until the end date the school chose (at most 180 days ahead).
- **Who can see it:** the teacher with the class code and key, and the person who runs the server. Names come from a list the teacher pastes into their own tab; they are never sent or stored.
- **Deleting:** one day, one number, or the whole class, at once.

## The laws, in plain words

- **NY Education Law § 2-d and Part 121 of the Commissioner's regulations.** These protect personally identifiable information (PII) from student records. They require a data-privacy agreement with any outside company that receives that information, and breach notices. The dashboard is designed to keep no PII. A district may still treat class data as covered, or require an agreement anyway. A template is in [`data-privacy-agreement-template.md`](data-privacy-agreement-template.md).
- **FERPA.** This covers education records directly related to a student. Class totals with no student identifiers are meant to be de-identified. In a very small class, though, totals can point to one student, so the dashboard link should stay with school staff.
- **COPPA.** This covers personal information collected online from children under 13, including persistent identifiers like cookies or device IDs. The page collects none. IP addresses are used only in memory, for rate limits.
- **The AI coach** (Step 5) is separate from the class totals. When it's on, a hint request sends the problem and the student's typed lines (or a photo) to Anthropic's API; a photo of a problem for "My own problem" (Part B) goes the same way, through the same request. Naming the skills of a problem stays on the page (memory only) and sends nothing. Nothing is stored on this server. A district should list Anthropic as a subcontractor and review its terms before turning the coach on for real students.

## Before any real student uses it

- [ ] The school or district reads this review. It signs a data-privacy agreement with whoever hosts the server (starting from the template in this folder), with its Parents' Bill of Rights attached.
- [ ] The server is reachable only over HTTPS, and its disk is encrypted. It is stored where the district requires.
- [ ] Backups of the data file are kept for 30 days at most, or the file is left out of backups.
- [ ] A named person runs the server. That person handles deletion requests and breach notices within the agreement's deadline. (Part 121 gives an outside company no more than seven calendar days to tell the district; confirm with counsel.)
- [ ] The rate limits are checked against the school's network, since a whole school often shares one address.
- [ ] Teachers know to share the student link only with the class, keep the teacher key and any private sign-in link private, sign out of the Teacher app on a shared computer, and delete the class at the end of a unit or school year.
- [ ] The privacy notice students see (the class bar) is checked by the school, in English and Spanish.
- [ ] Student work collected for `test/real/` (the tryout guide's last part) has the district's written OK first, and the district agrees where the typed files are kept.
