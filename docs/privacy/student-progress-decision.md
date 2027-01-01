# Keeping a student's progress without a save code: a decision for the owner and the school

This is Step E of [`docs/next-steps-prompt.md`](../next-steps-prompt.md): the privacy decision that comes before any
record about one student. It also answers two questions the owner asked on December 22, 2026.

> **A proposal. Nothing in it is built.** This document changes no code, no rule and no privacy promise. Steps F and
> G of the plan, and any store that keeps something about one student, do not start, in any part, until the owner
> and the school's data privacy contact approve in writing. If the answer is no, nothing changes and the save code
> stays.

> **Changed on January 1, 2027, by the owner: building is allowed, turning on is not.** The owner asked for the
> teacher's plan and progress views to be built and shown with a made-up class (`scripts/sample-class.js`), which holds
> no real student. The record for real students may be built too, switched off. Turning it on for any class still needs
> both signatures at the end of this page, a signed data privacy agreement and a host. Where this page says nothing is
> "started" or "built" before approval, read "turned on". Rule 4 of the project is unchanged.

> **Not legal advice.** The project's coding assistant wrote this, not a lawyer. A school attorney or the district's
> Data Protection Officer must review it before anyone acts on it. Where a statement about the law could not be
> checked against its source, it says **to be confirmed in legal review**. Part 6 lists what was read and what was
> not.

What the app does today was checked in the code on `main` on December 22 and 23, 2026, and what a save code holds again
on December 25 (step C2). The file and the line are given, so a reader can look.

## Summary

**What was asked.**

1. "Let's create a database on Vercel in order to remove the need for a save code. Should we do it?"
2. "With my account I get monthly API credits. Can you also employ them for the app?"

**The short answers.**

1. **Not now, and not only for that.**
   - A database that remembers each student is a record about one student. Rule 4 of the project forbids that today.
     New York's student privacy law puts real duties on the school, and on you, once a server holds it.
   - The spring trial is planned around "the app keeps nothing". A student database would put that approval at risk,
     and the review it needs can take months.
   - So: **keep the save code for the trial.**
   - If you want less typing soon, the smallest step is **"Remember me on this device"** (Option 2 in Part 2). It
     sends nothing and puts nothing on a server. It needs your yes, because it changes rule 4, and two answers from
     the school.
   - **Progress kept on the server** (Option 3) is worth building only together with the teacher's progress views
     (Steps F and G), after the school approves records by class number in writing. Then it is a small addition to
     something already approved. Alone, it takes on all of the legal work for one convenience.
   - **About Vercel.** Today's server needs a program that keeps running and a disk that lasts. A host without
     those would need a database and a new library, which is a rewrite and a new dependency for you to approve.
     Part 3 has a checklist for any host. This document states nothing about Vercel's own products.
2. **Yes for the bill. No change for privacy.**
   - The AI coach already runs on a key from your developer account. Credits in that account pay for it.
   - Whether your subscription's monthly credits can be used there is something you confirm in your own account
     (Part 4 says where to look).
   - How the coach is paid for changes nothing about approval. With the coach on, a student's typed work goes to an
     AI company. The school must know that and agree in writing. The trial runs with the coach off.

**Who must say yes to what.**

| To do this | The owner | The school's data privacy contact | Also needed |
| --- | --- | --- | --- |
| Keep the save code (today) | nothing | nothing new | nothing |
| "Remember me on this device" (Option 2) | yes: rule 4 changes | yes: how devices are shared, and that the school agrees no vendor receives anything | nothing |
| Records by class number: Steps F and G, and progress on the server (Option 3) | yes, in writing | yes, in writing, with a signed data privacy agreement | NYC Public Schools' own review (ERMA); maybe its research review; legal review |
| The AI coach on for students | yes: your key and your bill | yes, in writing, with the AI company named as a subcontractor | the AI company's terms for use by students, to confirm |
| School sign-in (Option 4) | not proposed | not proposed | |

**If the answer is no:** nothing changes. Students keep the save code. The trial runs as
[`docs/trial-plan.md`](../trial-plan.md) says. Steps F and G are not started.

**What is in the rest of this document.**

- Where things stand today.
- Part 1. The design in Steps F and G: a class number on paper. What would be stored, for how long, and the law.
- Part 2. Progress without a save code: four options, a recommendation, and questions for the school.
- Part 3. Where it would run: what the server needs, and a checklist for any host.
- Part 4. The AI coach and the owner's API credits.
- Part 5. What approval unlocks, and what it does not.
- Part 6. What was read, and what could not be checked. Then the sign-off block.

## Where things stand today

- **The page stores nothing in the browser.** No code in `src/` writes to the browser's storage or sets a cookie.
  Rule 4 says so in `CLAUDE.md` (lines 26 to 31) and in `.github/copilot-instructions.md` (line 10): "Nothing
  is stored in the browser (the teacher-view toggle neither, since K10)."
- **Progress lives in the open page and is gone when the tab closes.** The **save code** carries it to the next
  visit. The student copies it at the end and types it at the start. It is 8 characters for a new student, about 15
  after a first session, and 25 to 28 with 10 skills done. It changes as the student works, so the newest one is the
  one to keep.
- **What a save code holds** (the top of `src/savecode.js`; `snapshot()` in `src/progress.js`; the full list is
  "Exactly what the code holds" in `docs/privacy/privacy-review.md`): the format's version, the day it was made, XP,
  the streak, freeze days, the abilities and launches earned, which skills are done, how fresh each done skill is (by
  week) and, for a skill finished on one day only, that it is still to be solved once on a later day (step C2,
  December 2026), and two counts (problems solved, quests finished). No name, no class, no work, no answers, no time
  of day.
- **The server keeps one thing: class totals** (`server/classes.js`). They are counts per class code per day, in one
  file, deleted after 30 days (`RETENTION_DAYS`). A student's page sends small messages about each problem,
  with six allowed fields (`EVENT_FIELDS`). The server refuses any other field (`validateEvent`).
- **Nothing tells students apart.** There is no number, device ID, cookie or session.

## Part 1. The design in Steps F and G: a class number on paper

Steps F and G would give the teacher views of one student over time: who needs help now, weekly check-ins, an error
profile, small groups. That needs a record per student. This part says what the smallest such record would be.

### 1.1 How it would work

- **A number on paper.** The teacher hands each student a number from 1 to 40 on paper. The student types the class
  code and that number in the class bar at the top of the page. The number is never in a link.
- **Asked again each visit.** The page keeps the number in its memory only. It is never in the browser's storage,
  the address or the history. "Change my number" is always there.
- **Names stay with the teacher.** Names exist only in the teacher's own browser tab. The teacher loads a roster
  file (number, name) each visit. It is never sent and never stored.
- **The server keeps rows by number only.** No name ever reaches it.
- **Off unless switched on.** A new server switch (the plan suggests `CLASS_STUDY=on`) turns this on. With it off,
  the server behaves exactly as today: the new route answers "not found" and a message with a number is refused.
- **The notice students see must change.** Today the class bar says: "Your teacher sees totals for the whole class,
  not your name or your work." (`src/strings.js`, lines 78 and 1865). With a number, the teacher sees one row per
  number. The sentence must be rewritten in both languages and approved by the school before it ships.

### 1.2 A wrong number: how it is corrected or deleted

A typed number can go wrong in three ways: a slip (21 for 12), a borrowed number, or two students using one number.
The app cannot know who is typing. With no names on the server, it cannot greet a student by name to check.

What the page would do:

- Show "You are number 12" for the whole visit, and ask once: "Is 12 the number on your paper?"
- Keep "Change my number" in view. A change affects only what is sent after it.

What the teacher could do, signed in with the class code and teacher key:

- **Move** one day's rows from one number to another (a slip caught the same day).
- **Delete one day** of one number.
- **Delete everything under one number** (new). This is also "delete one student's data".
- **Delete all class data** (exists today).

One optional safeguard, for the school to choose: **two check letters** printed on each paper slip beside the
number. The server would work them out from the class's own secret, so it would store nothing new. A mistyped or
borrowed number then fails unless the student also has that slip. It makes the slip a little like a password. It
must never become an account.

### 1.3 How this relates to the spring trial

- The February to April 2027 trial starts with **no server**. It measures its four goals with no names and no
  per-student records, and it uses a paper pre-check and post-check ([`docs/trial-plan.md`](../trial-plan.md)).
- **The trial runs without Steps F and G.**
- Nothing in this document ships to the trial class unless the school approves in writing before a date the owner
  names: `[date]`.
- The static setup `dist/school/` never carries any of it. It has no server to send to.

### 1.4 What exists already, and what the number adds

| What exists | What it gives the teacher | What it cannot do |
| --- | --- | --- |
| Class totals, with how each problem was finished, and their CSV (trial step 6) | counts for the whole class, by day | say which student; follow one student |
| The card code under "Card for your teacher" | one student's card for one visit, read in the teacher's browser | anything over time, unless the teacher keeps notes |
| The save code | nothing: it is the student's own | show the teacher anything |
| Paper slips with "a number in place of a name" ([`docs/tryout-guide.md`](../tryout-guide.md), lines 135 and 136) | the teacher's own notes by slip number | anything without the teacher copying it by hand |

The number adds what none of these can: rows for one student that build up by themselves over weeks. From them come
the views of Step G, and, for the owner's question, progress with no save code (Option 3 in Part 2).

An earlier report looked at the same idea as "seat numbers per class code" and did not recommend it then
([`docs/COMPETITIVE_STRATEGY.md`](../COMPETITIVE_STRATEGY.md), section 8, Decision 1, option (c)).

### 1.5 What would be stored, field by field

**Kept today, and unchanged: class totals.**

- the class code, a hash of the teacher key, and the day the class was made;
- for each day, counts of finished and of unfinished problems, by problem id;
- for each day, counts of mistake types, for the class and per problem;
- for each day, counts of how finished problems were finished.

**New, only with the switch on: study records.** The page would send one row per press of Check, while the student
is in a class and has typed a number.

| Field | What it holds | Example | What needs it |
| --- | --- | --- | --- |
| `code` | the class code | `K7M2QX` | everything |
| `num` | the class number, 1 to 40 | `12` | everything |
| `problem` | a practice problem's id, or the word `custom` for a problem the student typed | `lin-4` | one student over time |
| `skill` | a skill id from the skill map | `lin-two-step` | every view |
| `firstCheckRight` | yes or no: the first check of this problem flagged no line | no | first-try accuracy |
| `attempt` | which check of this problem this is: 1, 2, 3 | `2` | "stuck" |
| `hintTop` | the deepest hint asked for on this problem, 0 to 5 | `2` | how much help was needed |
| `assisted` | yes or no: help that the done rule counts was used | yes | "with help" |
| `mistakes` | the catalog ids of the mistake types the checker named on this check | `distribute-partial` | the same mistake three times; the error profile; small groups |
| `outcome`, `path` | finished or not, and how (clean, alone, help, shown, answer): the words class totals already use | finished, alone | the share of slips fixed alone |
| `answerOnly` | yes or no: the page asked for "one step first" on this problem | no | "guessing bare answers" |

The first eight fields are the ones the plan lists (Step F). The last three rows are added here, because Step G's views
cannot be built without them. The server adds the day, in the school's time zone. It never adds the time of day.
Rows are kept in the order they arrive.

**The weekly check-in** (Step F) would send, for each of its five questions: `code`, `num`, `skill`, and right or
not. The server adds the day.

**Only if Option 3 of Part 2 is also approved: saved progress.** One record per class code and number: the save code
as text (so it holds exactly what a save code holds, listed above) and the day it was saved. The record before it is
kept too, so a teacher can undo an overwrite.

**Not proposed, and refused by the server if sent:**

- a name, an email or a student ID;
- any text: a problem's words, a line of work, an answer, an explanation, a photo;
- the time of day, or how long anything took;
- a device or browser ID, a cookie or an IP address.

Two things follow from "no timing":

- The flag "asking for hints rapidly" cannot appear in "Who needs me now". It needs the seconds between hints.
- The other flags (stuck, the same mistake three times, guessing bare answers) are worked out on the server from
  the rows above. The page sends no flag of its own.

The teacher's log of actions (Step G, "Did it work?") would live in the teacher's browser tab only and be exported
as a file. The server would keep none of it.

### 1.6 Deleting and exporting

- **One student:** "Delete everything under number 12" removes that number's study rows, check-ins and saved
  progress, from memory and from the file at once.
- **The class:** "Delete all class data" removes the class code and everything under it, as it does today.
- **Export:** a CSV built in the teacher's browser, like today's class CSV. It has no class code and no key. It has
  no roster name unless the teacher ticks "include names". A file with names is then the school's own record, on
  the teacher's device, under the school's own rules.
- **One student's rows on request:** a parent may ask to see what is held about their child (Part 1.9). The teacher
  exports that one number's rows and hands them over through the school.

### 1.7 How long it is kept

Class totals keep their 30 days either way. For study records there are two choices.

| Choice | What it means | What it costs |
| --- | --- | --- |
| **A. 30 days** (recommended for a first approval) | a row is deleted 30 days after its day; saved progress is deleted 30 days after that number's last visit | "over time" views cover about one month, or four weekly check-ins. A longer record is a CSV the teacher exports. |
| B. Until the class's end date | the teacher sets an end date when making the class, at most 180 days ahead; everything is deleted on that date | every promise of "30 days" must be reworded; data lives up to six times longer |

Choice A is recommended because it is the smallest thing to ask the school for, and every promise made so far
stays true. If the school wants a term-long view, it can choose B in writing.

One thing reaches back further under either choice: saved progress (Option 3). Like a save code, it says which
skills are done, however long ago they were finished. It is deleted 30 days after that number's last visit.

**Every place that promises 30 days today.** With Choice A each one gains "and study records"; with Choice B each
one must be reworded.

| Where | Lines |
| --- | --- |
| `server/classes.js` | 10 (header), 20 (`RETENTION_DAYS`), 143 to 148 (the deletion) |
| `server/index.js` | 82 (comment), 327 and 419 (`retentionDays` in two replies), 475 (the start line: "deleted after 30 days") |
| `test/server.js` | 379, 387, 395, 461, 464 |
| `test/e2e.js` | 14680 (checks that the Teacher app says "30 days") |
| `src/teacher.html`, and the built `dist/teacher.html` | 35 |
| `src/teacher.js` | 1000, 1228 |
| `README.md` | 293, 723, 802 |
| `CLAUDE.md` | 29, 723 |
| `.github/copilot-instructions.md` | 10, 54 |
| `docs/for-teachers.md` | 161 to 163 |
| `docs/handoff.md` | 55 |
| `docs/privacy/data-privacy-agreement-template.md` | 53, 58, 93 |
| `docs/privacy/privacy-review.md` | 26, 300, 301, 304, 440, 486, 529, 838 |

Promises that there is nothing per student, which must also be reworded if study records are approved:
`src/strings.js` lines 78 and 1865 (the class bar), `src/teacher.html` line 35, `src/teacher.js` line 999,
`server/classes.js` line 9, `README.md` line 802, `docs/for-teachers.md` lines 161 and 162,
`docs/privacy/privacy-review.md` line 37, and rule 4 itself.

### 1.8 Where it is stored, and backups

- **A second file**, not the class-totals file. It sits beside it on the server's disk, readable only by the
  account that runs the server, as the totals file is today.
- **On the host's disk or in its database**, depending on where the server runs (Part 3).
- **Backups are held to the same date.** Leave both files out of the host's backups. If the host cannot do that,
  its backups must not be kept longer than the retention choice above, and the agreement must say so.
- **Encryption.** The server writes plain files. Encryption at rest has to come from the host's disk or database.
  For records by class number, the school should treat that as a must (Part 1.9).

### 1.9 The law, in plain words

What follows was read on the New York State Education Department's own website on December 22, 2026. The numbers
in brackets are the sources in Part 6. It is a reader's summary, not legal advice. **Legal review is required.**

**New York Education Law 2-d and Part 121 of the Commissioner's regulations**

- **What the law protects.** NYSED's FAQ says: "The law applies to personally identifiable information contained in
  student records of an educational agency". It says that "personally identifiable information" uses the federal
  FERPA definition. Its list includes "A personal identifier, such as the student's social security number, student
  number, or biometric record" and "Other information that, alone or in combination, is linked or linkable to a
  specific student". [3]
- **What it does not cover.** The same FAQ says: "de-identified data (e.g., data regarding students that uses random
  identifiers), aggregated data (e.g., data reported at the school district level) or anonymized data that could not
  be used to identify a particular student is not considered to be PII and is not within the purview of Education
  Law §2-d." [3]
- **What that means for a class number.** Today's class totals are counts for a whole class. A class number is
  harder to place.
  - It may be personally identifiable: the teacher holds the list that links each number to a student, the number
    is handed to the student much like a student number, and the rows describe one student for weeks.
  - It may not be: the server holds no name, and the number is not the school's own student ID.
  - **This document recommends planning as if it is personally identifiable.** The school decides.
- **Who is a "third-party contractor".** A NYSED memo quotes the law: "any person or entity other than an
  educational agency, that receives student data or principal or teacher data from an educational agency pursuant to
  a contract or other written agreement for purposes of providing services to such educational agency". [5] If the
  rows are student data, whoever runs the server for the school would be one. That would be you, or a company you
  set up.
- **What is then required.** NYSED's quick reference for superintendents says: "Districts must enter into a data
  protection agreement (DPA) when sharing student data with third party contractors (includes studies, research,
  and audits (but not OSC audits))". It adds: "Districts must post supplemental information for such contracts on
  their website". [7] A NYSED answer to vendors says: "If it is determined that your company will receive PII, you
  must execute a contract with the educational agency (school district) that complies with the requirements of
  Education Law §2-d." [4]
- **A click-through "I agree" is not a way around it.** "Click wrap agreements and other similar agreements in which
  a user must agree to terms and conditions prior to using the product or service are subject to Education Law 2-d
  requirements." [4]
- **What the agreement must cover.** NYSED's guidance lists four things. [2]
  - Share only the data that is needed.
  - Keep it confidential.
  - Say how long the agreement lasts, and what happens to the data when it ends.
  - Post "supplemental information" on the school's website. It says the purpose of the contract, how the
    contractor will follow the law, the end date, how a parent can challenge the data, where the data is stored,
    and how it is encrypted.

  The contractor also gives the school a written data security and privacy plan. [6]
- **No selling, and no use to build products.** The guidance defines a forbidden "Commercial or Marketing Purpose"
  as "the sale of student data; its use or disclosure for purposes of receiving compensation, whether directly or
  indirectly; or the use of student data for advertising purposes, or to develop, improve or market products or
  services to students." [2] If study records are personal data, this may mean you could not use them to improve the
  app, and an AI company could not use student work to improve its products. **To be confirmed in legal review.**
- **Encryption.** "Encryption is required to protect student data at rest and in transit." and "Schools must
  require third party contractors to use encryption at rest and in transit." [2]
- **A breach.** The school must tell parents "no more than 60 calendar days after the discovery", and must tell
  NYSED "no more than 10 calendar days after it receives notice from a third-party contractor". [2] NYSED's model
  agreement has the contractor tell the school "no later than seven (7) business days after discovery". [6] This
  project's own template says seven calendar days, from Part 121, which could not be opened. The exact deadline is
  **to be confirmed in legal review**.
- **Parents.** "Parents and eligible students also have the right to inspect and review any personal data collected
  or stored by a third-party contractor of the educational agency and to challenge its accuracy." [2] This is why
  Part 1.6 has "one student's rows on request".
- **What it would ask of you.** In NYSED's model agreement the contractor: [6]
  - gives a written security plan in line with a federal standard (the NIST Cybersecurity Framework);
  - trains everyone who has access;
  - signs a written agreement with each company it uses;
  - certifies in writing that the data was destroyed;
  - after a breach that is its fault, "shall pay for or promptly reimburse the EA for the full cost of the EA's
    notification".

  That is a real duty for one person to carry.
- **The State does not approve tools.** NYSED "does not certify whether any product or service offered by
  third-party contractors is compliant" and "does not maintain a list of approved vendors". "Decisions on whether to
  use any technology tool, content, or service are made at the local level." [4]

**FERPA (the federal law on student records)**

A NYSED memo lists what lets a school share records with an outside party as a "school official". The outside party:
"Performs an institutional service or function for which the educational agency would otherwise use employees"; "Is
under the direct control of the educational agency with respect to the use and maintenance of education records";
is subject to the federal limits on using and passing on the data; and meets the school's own published criteria.
[5] This document reads "direct control" as: the school can see, correct and delete the rows, and the server uses
them for nothing but the teacher's views. FERPA's own text could not be opened: **to be confirmed in legal review**.

**COPPA (the federal law on children under 13 online)**

NYSED's FAQ describes it as a rule that "imposes certain requirements on operators of websites, games, mobile apps
or online services directed to children under 13 years of age, and on operators of other websites or online services
that have actual knowledge that they are collecting personal information online from a child under 13 years of
age." [3] Some students take Algebra I in grade 8 or earlier, so a student under 13 is possible. The plan's outline
says a class number tied to events is a "persistent identifier" under COPPA when the student is under 13. COPPA's
own text could not be opened: **to be confirmed in legal review**.

**The Parents' Bill of Rights**

Each school must publish one and attach it to every contract with a contractor who receives student data. [2]
NYSED's own begins: "Your child's data is prohibited from being sold. It cannot be used for any commercial or
marketing purpose. It cannot be shared with an unauthorized person." [1] The school attaches **its own** bill of
rights to the agreement, and posts the supplemental information for the contract on its website. Appendix A of this
project's template has those rows.

**New York City Public Schools**

[`docs/trial-plan.md`](../trial-plan.md) says the city reviews online tools through a request only the school can
start (ERMA), and that it can take months. It also says that if the owner, from outside the school, collects
anything to judge the trial, the city's research review may have to approve it first. Reading weekly check-in
results would be that. Neither was checked against the city's own pages, which could not be opened.

**The data privacy agreement**

[`data-privacy-agreement-template.md`](data-privacy-agreement-template.md) would need an addendum. Its section 3.4
says today: "The service is designed to keep no personally identifiable information from student records." That
sentence must be replaced. Proposed, not applied:

> **3.4 Student data under Education Law § 2-d.** Class totals (3.1) are designed to hold no personally identifiable
> information. Study records by class number (3.5) are kept for one student at a time, under a number the teacher
> can link to that student. The Parties treat them as student data under Education Law § 2-d, and the Provider
> protects them as Sections 4 to 8 describe.

The addendum would also:

- add a section 3.5 with the fields of Part 1.5;
- change section 5: how long records are kept, and deleting one student;
- change section 8, which says "Class totals hold no data about any one student";
- update Appendix A.

The template itself says most New York districts have their own form. NYSED publishes a model one. [6] Use the
school's.

### 1.10 The proposed rewording of rule 4 (proposed, not applied)

Nothing below is in force. It would be applied to `CLAUDE.md`, `.github/copilot-instructions.md` and
`docs/privacy/privacy-review.md` in one pull request, only after written approval.

**Rule 4 today** (`CLAUDE.md`, lines 26 to 31; `.github/copilot-instructions.md`, line 10, says the same at more
length and adds "nothing that tells students apart"):

> 4. **No student personal data.** No accounts, tracking, per-student records, or stored student work. Nothing is
> stored in the browser (the teacher-view toggle neither, since K10). The only thing the server keeps is class
> totals: counts per class code, no names or student work, deleted after 30 days (`docs/privacy/privacy-review.md`).
> Any server must follow NY Education Law 2-d, FERPA, and COPPA.

**Rule 4 as proposed, if study records are approved** (for both files):

> 4. **No student names and no student work.** No accounts, no names, no stored student work, and no tracking across
> sites or devices. Nothing is stored in the browser. The server keeps two things. The first is class totals: counts
> per class code, with nothing that tells students apart, deleted after 30 days. The second exists only on a server
> whose school approved it in writing and set `CLASS_STUDY=on`: study records under a class code and a class number
> from 1 to 40. They hold ids, counts and yes or no. They never hold a name, any text, a line of work, an answer or
> a time of day. They are deleted after `[30 days, or the approved date]`, and a teacher can delete one number's
> rows at any time. Names exist only in the teacher's browser tab, from a roster the teacher loads each visit. They
> are never sent or stored. With the switch off, the server keeps class totals only. See
> `docs/privacy/student-progress-decision.md` and `docs/privacy/privacy-review.md`. Any server must follow NY
> Education Law 2-d, FERPA, and COPPA.

**One more sentence, only if Option 3 of Part 2 is approved:** "With the same switch, the server also keeps each
number's save code, which holds what a save code holds and nothing more."

**In place of "Nothing is stored in the browser", only if Option 2 of Part 2 is approved:** "The browser stores one
thing, and only after the student presses 'Remember me on this device': the student's save code. 'Forget this
device' removes it."

**The privacy review's paragraph today** (`docs/privacy/privacy-review.md`, line 37):

> Nothing that tells students apart. There is no device ID, cookie, session ID or per-student record. Dates are kept
> by the day only, never the time.

**As proposed:**

> Class totals hold nothing that tells students apart: no device ID, cookie, session ID or per-student record. Dates
> are kept by the day only, never the time. A server whose school approved it can also keep study records by class
> number (see "Study records by class number" below). Those rows are told apart by a number from 1 to 40 that the
> teacher hands out on paper. They still hold no name, no device ID, no cookie, no session ID and no time of day.

### 1.11 The new paragraph for the privacy review (proposed, not applied)

> ## Study records by class number (Step F)
>
> On a server whose school approved it in writing, a student who joins a class also types a class number from 1 to
> 40 that the teacher handed out on paper. The class bar then says that the teacher sees how that number is doing.
>
> **What stays in memory, for the visit only:** the number. It is never in the address, the history or the browser's
> storage, and it is asked again each visit.
>
> **What is sent:** one small message per press of Check, with only these fields: the class code, the number, the
> problem's id (or `custom`), the skill's id, whether the first check was right, which check it was, the deepest
> hint asked for, whether help was used, the mistake types the checker named, how the problem was finished, and
> whether the page asked for one step first. The server refuses a message with any other field. No name, no text, no
> line of work, no answer and no time is ever sent.
>
> **What is stored:** those rows, by class code, number and day, in a file of their own. They are deleted after
> `[30 days, or the approved date]`. A teacher can delete one number's rows, or the whole class, at any time.
>
> **Who can see it:** the teacher with the class code and the teacher key, and the person who runs the server. Names
> appear only in the teacher's own browser tab, from a roster file the teacher loads each visit. The roster is never
> sent or stored.
>
> **With the switch off** (the default), none of this exists: the route answers "not found" and a message that
> carries a number is refused.

### 1.12 What was built on January 1, 2027, switched off (step T5)

Everything in 1.1 to 1.6 is in the code and off: `server/study.js`, `server/index.js`, `src/study.js`, the class bar in
`src/app.js` and the class plan in `src/teacher.js`. The switch is `CLASS_STUDY=on` on the server. It does nothing in the
school version (`SCHOOL_MODE`), and with it off the new addresses answer "not found" and a message with a number is refused.

Where the code is more exact than the text above:

- **The weekly check-in is one message** with the code, the number and the questions (a skill and right or not for each),
  sent at the end. The server takes one check-in a week from a number. It opens only from a link the teacher copies.
- **One file per class** (`study-<code>.json`), beside the class totals, readable only by the program's own user.
- **How long** is `CLASS_STUDY_KEEP`: 30 days, or an end date at most 180 days ahead. Anything else keeps the record off.
- **Switched off again,** rows already kept are still deleted on time, as long as `CLASS_STUDY_KEEP` and `CLASS_STUDY_DIR`
  stay as they were. A length it can't read keeps old rows at most 180 days and takes in no new ones.
- **The log:** while it is on, the server logs a student's messages by day, with no time. Rows are in the order they came, so
  a time in the log would be a time for one student's check.
- **A number typed late** still has the problem's real first check. After a change of number, the open problem is sent no
  more, so no student is given another's hints.
- **The teacher can** move or delete one day, delete one number, and save one number's whole record as a file.
- **Not built:** the two check letters of 1.2, and saved progress on the server (Option 3).

**Before the switch is turned on for a class:** both signatures below, the signed agreement with its study-record part, a
host, the school's choice of how long, the words in 1.7 that promise "30 days" or "nothing per student", rule 4's new
wording (1.10), and the school's approval of the two new sentences students read (`num-note` and `wk-done-body` in
`src/strings.js`, English and Spanish).

## Part 2. Progress without a save code

This part answers the owner's first question. There are four ways to bring a student's progress back. Only the
first exists today.

| | 1. The save code (today) | 2. Remember on this device | 3. On the server, by class code and number | 4. School sign-in |
| --- | --- | --- | --- | --- |
| **When the student comes back** | types the newest save code | opens the page on the same device; the tree is there | types the class code and their number | presses "Sign in with your school account" |
| **What is stored, and where** | nothing, anywhere; the code is on paper or in a photo | what a save code holds, in that browser's storage on that device; nothing is sent | what a save code holds, per class code and number, in a file or database at the host | an account ID for each student, and progress under it, at the host |
| **Who can see it** | whoever sees the paper; a code does not say whose it is | anyone who opens the page on that device under the same sign-in | the teacher, whoever runs the server, the host company, and a classmate who types that number | the same as 3, and the sign-in company sees each sign-in |
| **What the school must approve** | nothing new | how its devices are shared, and that no vendor receives anything | everything in Part 1.9: a written yes, a signed agreement, the city's review, legal review | the largest review: accounts, and names on a server |
| **Cost to build** | built | small | medium | large |
| **Cost to run** | none | none | a server all school year, under a signed agreement | the same, plus an account system to keep safe |
| **What can go wrong** | a lost or old code; minutes at the start and end of class | another device has nothing; a shared sign-in shows the last student's tree; cleared browser data loses it | a wrong or borrowed number loads or overwrites another student's tree; a breach would expose records about single students | everything in 3 but the wrong number; names are now on a server |

**1. Today: the save code.** Nothing is stored anywhere. The student types the code on the first screen ("I have a
save code") and writes down the new one at the end, because it changes as they work. A typo is caught: the code ends
in two check characters. A lost code is not a disaster: the quick check-up, about 5 minutes, rebuilds most of the
tree. The cost is class time and lost slips of paper. No approval is needed, and nothing has to be run.

**2. Remember on the student's own device.** The page would keep the save code in the browser's storage on that
device, and only after the student presses "Remember me on this device". Nothing is sent to any server. "Forget
this device" would remove it, and the first screen would say whose tree it is opening ("Not you? Start fresh").

- **It changes rule 4.** Today the rule says: "Nothing is stored in the browser (the teacher-view toggle neither,
  since K10)." Until December 21, 2026 it read: "The only thing stored in the browser is the teacher-view toggle."
  The project removed even that one item this month. Option 2 would put one item back, on purpose. That is the
  owner's decision. The browser tests read the browser's storage in more than a hundred places to prove nothing is
  there, and each would be pointed at the new rule.
- **Shared and loaner devices.** A browser's storage belongs to one browser on one device (on a Chromebook, to one
  sign-in). If two students use the same device under the same sign-in, the second sees the first one's tree. Do
  your school's Chromebooks give each student their own sign-in? Do they keep browser data between sign-ins, or
  wipe it? Those are settings the school's tech contact controls. Ask before building.
- **A cleared browser.** Clearing browsing data, a private window, or another browser on the same device: the tree
  is gone.
- **The save code stays.** Storage does not follow a student from a school Chromebook to a phone at home. The trial
  plan has students on both. So the save code remains the way to switch devices, and the backup when storage is
  lost.
- **The law.** Nothing reaches you or a host, so the school may decide that no vendor receives student data. That is
  the school's call, not this document's (Part 1.9).

**3. On the server, by class code and class number.** This is the design of Part 1, taken one step further. The
server would keep what a save code holds, under the class code and the number. The student types two short things
and never copies a code. It works at school and at home.

- **Said plainly: this is a record about one student, on a server.** It needs the same written approval as Steps F
  and G: the school's yes, a signed agreement, and the reviews in Part 1.9.
- **A wrong number matters more here.** With study records, a borrowed number spoils a row. Here it shows a
  classmate's finished skills and can overwrite them. That is why Part 1.5 keeps the record before the last one, and
  why the two check letters of Part 1.2 are recommended if this option is chosen.
- **It must live longer than a class total.** Saved progress is no use if it is gone after a short break. Part 1.7
  proposes deleting it 30 days after that number's last visit. The student's own save code stays as the long-term
  keeper, over the summer for example.
- **A variant, for completeness.** The server could keep the save code under a fixed random key that the page shows
  each student once, with no class number. Nobody at the school would hold a list of keys. It is still a code to
  keep, it cannot feed the teacher's views, and it is still a record about one student on a server. It is not
  proposed.

**4. School sign-in.** For example, the school's Google accounts, if the school uses them. It adds one thing: there
is no number to mistype or borrow. It costs a great deal:

- an account system, with sign-in, sign-out and sessions;
- most likely a new library;
- the school's administrator allowing the app for its accounts (to confirm with the school);
- an account ID for each student on the server, which is plainly personal data.

It is the opposite of rule 4's "No accounts". **It is not proposed.**

### Recommendation

1. **For the spring trial, change nothing.** Keep the save code. The trial's approval rests on "no data", and it
   starts in February.
2. **If you want one step toward less typing, choose Option 2,** as a switch that is off until you and the school
   say yes. It is the only new option that adds no server data and no vendor. Be honest with teachers about its limit:
   it helps a student who uses the same device every day, and nobody else.
3. **Build Option 3 only with Steps F and G,** after the school approves records by class number in writing. At
   that point the server already holds more about each number than a save code does, so saved progress adds little
   new risk and saves the most class time.
4. **Do not build Option 4.**

### Questions to send the school's data privacy contact

Copy these into an email. New York's rules call this person the Data Protection Officer.

1. Our Algebra practice page keeps nothing about students today: no accounts, nothing stored, and progress is a code
   the student writes down. Does it need an ERMA request to be used in one class, from a web host that only keeps
   its usual request logs?
2. Would the school allow the page to remember a student's progress in the browser of the device they use? Nothing
   would be sent to us or to any server.
3. On the school's Chromebooks, does each student sign in with their own account? Does a student get the same device
   each day? Is browser data kept between sign-ins, or wiped?
4. Suppose a server kept, for a class code and a class number from 1 to 40 handed out on paper, which skills a
   student finished and which kinds of mistakes came up, with no names. Would the school treat that as student data
   under Education Law 2-d? We would plan as if yes.
5. If yes: which agreement form does the school use? Who signs it? Is an ERMA request needed first, and how long
   does it take?
6. Must such data be stored in the United States? Are there other rules for the host, such as encryption and
   backups?
7. How long may such records be kept: 30 days, or until the end of the term?
8. If the app's author, who is outside the school, reads weekly results with no names to judge whether the app
   helps, does that need the city's research review?
9. Are any students in the class under 13?
10. If the AI coach were turned on later, the work a student types would be sent to an AI company to write a hint.
    Would the school consider that at all? What would it need from that company?

## Part 3. Where it would run

The owner named Vercel. This machine could not open Vercel's website, or any other hosting company's. So this part
states **nothing** about any company's products, prices, regions, limits or contracts. It says what the app needs,
and gives a checklist to confirm from the provider's own documentation and data processing agreement.

### What the server needs today (read from the code)

- **One program that keeps running.** `server/index.js` starts one Node server and leaves it running
  (`npm run serve`). [`docs/hosting.md`](../hosting.md) asks for Node 20 or newer and exactly one copy.
- **One file on a disk that lasts.** Class totals live in the program's memory and in one JSON file
  (`server/.data/classes.json`, or the path in `CLASS_DATA_FILE`). The whole file is rewritten when counts change
  (`server/classes.js`, lines 125 to 141).
- **Counters in memory.** The limits on how many requests one address may make are counted in the program's memory
  (`server/index.js`, lines 136 to 148). They work only while one copy keeps running.
- **The API key in its settings.** `ANTHROPIC_API_KEY`, read from the host's settings or a `.env` file that is never
  committed. With no key, the coach is off.
- **Three libraries.** `package.json` lists three: the AI company's client, `dotenv` and `mathjs`.

One defect was found while reading this code. It is **not fixed here**, because this step changes no code. When the
server restarts, it drops one kind of count for earlier days: how finished problems were finished. On load,
`server/classes.js` line 114 keeps four kinds of count, and this fifth kind is not on its list. The other counts
survive. It matters for the trial's measure, "Slips fixed alone". Fix it before a server is used.

### Two kinds of host

- **A host with an always-on program and a lasting disk** runs today's server unchanged. Only settings change.
- **A host without a lasting disk cannot keep that file.** Some hosts start your code fresh for each request, or run
  several copies at once, and give it no disk that survives. On such a host:
  - class totals, and any record by class number, must move into a **managed database**;
  - that needs a **database library**, which is a new dependency. The project's rule is to ask you first;
  - the in-memory counters need a new home too, or the limits stop working. The coach's limit is what caps your
    bill;
  - this is a rewrite of the storage code and its tests, not a setting.

Which kind Vercel is, on which plan, is the first thing to confirm.

### Which companies would hold or process data

NYSED says a district must enter into an agreement when it shares student data with a contractor. Its model
agreement has the contractor bind, in writing, each company it uses that can reach the data (Part 1.9). So every
company on a row below is one the school would need to know about. Whether a given company counts is the school's
decision.

| Choice | What runs there | Companies that would hold or process data | What must change in the app |
| --- | --- | --- | --- |
| A. A static host (the trial's start) | the folder `dist/school/`; no server | the static host, through its own request logs | nothing |
| B. A host with an always-on program and a lasting disk | today's server | that host; you, as the one who runs the server; the AI company, only if the coach is on | settings only |
| C. A host with no lasting disk, plus a managed database | the same routes, rewritten | that host; the database company, which may be another company behind the host; you; the AI company, only if the coach is on | the storage and the counters move; a new dependency |
| D. The school's or district's own server | today's server | no outside host; you only if you are given a login | nothing; the district's tech team runs it |

For records by class number, Choice D keeps the data inside the school: no outside company holds it. It is also
the most work for the school. Whether it removes the need for an agreement with you is a question for legal
review. With no server at all (Choice A), there are no class totals and no records of any kind.

### Checklist to confirm with any host

Tick each one from the provider's own documentation and its data processing agreement. Write down the page and the
date you read it.

- [ ] Does it run one long-lived Node program (Node 20 or newer), or only short-lived functions?
- [ ] Is there a disk that survives a restart and a new deploy? If not, which database goes with it?
- [ ] Can you be sure exactly one copy of the server runs?
- [ ] **Where is the data stored?** Which country and region? Can it be fixed to the United States?
- [ ] **Encryption at rest and in transit:** is the disk or database encrypted, and is every connection HTTPS?
- [ ] **Who at the company can read the data,** and under what controls?
- [ ] **Deletion on request:** how fast, and from backups too? How long are backups kept? Can one file be left out?
- [ ] **Its own logs:** what do they keep (IP addresses, full addresses with `?class=`), for how long, and can they
      be turned off? ([`docs/hosting.md`](../hosting.md), step 6 of the second setup.)
- [ ] **Breach notice:** will the company tell you, and how fast? You would have only days to tell the school.
- [ ] **Sub-processors:** which other companies handle the data for it? Get the list.
- [ ] **A school data privacy agreement:** will it sign one that meets Education Law 2-d, or does its standard
      agreement protect the data at least as well? On which plan?
- [ ] Do its terms allow records about K-12 students at all? Is there an age limit?
- [ ] Does it use customer data for anything else: analytics, improving its products, advertising?
- [ ] What happens to the data when the account is closed or a bill is not paid?
- [ ] The price of the plan that gives all of the above.

## Part 4. The AI coach and the owner's API credits

This part answers the owner's second question.

### What the coach sends, and what it never sends

When the coach is on, the page sends the coach server exactly three things: the kind of request, one block of text
(the "prompt") and, for a photo, the picture (`src/app.js`, `serverJson`, lines 555 to 568). The server adds its own
fixed instruction and passes the text and picture to the AI company (`server/index.js`, lines 337 to 343).

| Kind of request | What is in it | Read in |
| --- | --- | --- |
| A hint (levels 1 and 2) | the problem's words (for a problem the student typed, their own words); the student's lines as typed; which line the checker flagged first; the mistake the checker named; the right answer, marked secret, so the coach can avoid saying it; the hints already given; the list of mistake types | `src/app.js`, `hintData` and `hintPrompt`, lines 3425 to 3486 |
| A worked example (level 3) | the same data, with the rules for an example | `examplePrompt`, line 3488 |
| Feedback on the student's own words | the problem, one step or one question, and up to 300 characters the student wrote (an explanation of a step, or a reason in "Explore with pictures") | `submitExplain`, line 4506; the explore panel, line 6000 |
| Reading a photo | a photo of handwritten work, or of one problem | `transcribePrompt`, line 5415; `ownPhotoPrompt`, line 12506 |

**Never sent to the AI company:**

- a name: the app has none;
- the class code, a class number, the save code or the student's progress: none is part of the request;
- the student's network address: the request comes from the server, so the company sees the server's address.

**The honest limit.** The page cannot stop a student from typing a name into a line, or from photographing a page
that shows a name or a face. Those would go along. A photo is the riskiest input.

### What the server logs, and which model answers

- **The log.** One line per request: the time, the path, the kind of request, the model's name, the status and
  how long it took (`server/index.js`, line 377). Never the text, the photo, the reply or an address.
- **Nothing is stored.** The server keeps no copy of a request or a reply.
- **Which model.** Hints and feedback on explanations use the "quick" model. Worked examples and photo reading use
  the "default" model (`TASKS`, `server/index.js`, lines 63 to 68). Which two models those are is a setting:
  `COACH_MODEL_QUICK` and `COACH_MODEL_DEFAULT` (line 76; the README's settings table shows today's values). For the
  default model, the request also lets the AI company answer with another of its models when its safety check
  declines (lines 349 to 353).
- **The key.** It lives in the server's settings only. It is never in the page or in a link. The `.env` file that can
  hold it is listed in `.gitignore`, so it is never committed to the repository. The page learns only whether a key
  is set, as yes or no (`server/index.js`, line 419).
- **A cap.** One address may make 30 coach requests in 5 minutes (`COACH_RATE_LIMIT`). That limit is what caps the
  bill. A whole school often shares one address, so a class can reach it.

### Paying for it: your developer account, and your subscription's credits

- **The coach on the server is billed to the developer account whose key is in the server's settings.** That account
  (the provider's Console) is separate from a chat subscription and has its own billing. The README's "Add your own
  API key later" says where the key is made.
- **Monthly credits.** The reference notes that came with the coding assistant's tools say this, and they could not
  be checked against the live page from this machine:
  - some chat plans include monthly API credits (the notes name the Max, Ultra and Team plans);
  - the subscriber claims them by linking the plan to one Console organization, in the chat product's billing
    settings;
  - a plan links to only one organization, and only the provider's support can change it later. So pick the one
    whose key the server uses;
  - the credits arrive each month and do not carry over.
- **Confirm it yourself.** Open your own account and the provider's page "API credits for subscribers"
  (`https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers`). Check that your plan has the
  credits, that they are claimed, and that they sit in the organization whose key the server holds. Nobody but you
  can see that.
- **When credits run out,** coach requests fail. The page then shows its built-in hint instead, as it does for any
  coach error (`src/app.js`, `requestHint`, line 3568). Students are not stuck.
- **The cost.** This document gives no dollar figure. `scripts/coach-eval.js` estimates the tokens of 60 sample
  hints when you run it with your key, so you can price a hint yourself from the provider's current price list.
- **The other way the coach can run.** In the Claude Artifact copy of the page, the coach uses each viewer's own
  account, not yours (`src/app.js`, lines 502 to 504). That is not a way to serve a class.

### What the school must know

- **With the coach on, student work goes to an AI company.** The privacy review already says so: "a hint request
  sends the problem and the student's typed lines (or a photo) to Anthropic's API", and "A district should list
  Anthropic as a subcontractor and review its terms before turning the coach on for real students."
  ([`privacy-review.md`](privacy-review.md), "The laws, in plain words"). The agreement template has the same in its
  sections 3.2 and 6.
- **Credits change none of that.** Who pays is not a privacy question. What is sent, and to whom, is.
- **To confirm with the AI company before any student uses the coach:**
  - [ ] Is what the server sends used to train or improve its models? (Part 1.9: NYSED's guidance bars using
        student data to improve products.)
  - [ ] How long are requests and replies kept? Is a no-retention setup offered for the models the coach uses?
  - [ ] Do its terms allow an app used by students under 18? Under 13? On what conditions?
  - [ ] Will it sign, or does its standard agreement meet, what Education Law 2-d asks of a subcontractor?
  - [ ] Where is the data processed?
  - [ ] Do the same terms cover requests paid for with subscription credits?
- **The coach can stay off.** The checker, its built-in hints, the pictures and the worked examples all work
  without it. With `SCHOOL_MODE=on`, or the folder `dist/school/`, the page makes no call to the coach and the
  server refuses the coach route for everyone. The trial is planned that way.

**The recommendation:** keep the coach off for the trial. Use your credits for your own testing and for the quality
check (`scripts/coach-eval.js`), which sends only hand-written sample work. Ask the school about the coach as its
own question, after the trial has started.

## Part 5. What approval unlocks, and what it does not

Neither step below has been started, in any part. Neither will be, until the owner and the school's data privacy
contact have both signed the block at the end of this page.

### Step F: the study log

A second route, a second check of the fields and a second file on the server, behind a switch that is off by
default. One row per check, with the fields approved in Part 1.5 and nothing else. With the switch off, the server
is exactly today's. On the page, a student who joins a class on such a server is asked for "Your number (1 to 40)".
The number stays in the page's memory, and "Change my number" is always there.

A weekly check-in: once a week, five questions with no hints, no examples, no coach and no pictures. They come from
questions held back from practice. There is no timer, and no question a guess can answer. The words never say
"test" or "score". Only check-ins are ever called progress; practice accuracy in the app never is. The trial's
measure stays the paper pre-check and post-check.

### Step G: the teacher's progress views

Five views on the Teacher app, after the usual sign-in:

- who needs me now;
- one student over time: check-ins with an aim line, first-try accuracy labeled "practice", the error profile, how
  much help was needed, and skills done;
- next steps for that student;
- small groups for tomorrow;
- "Did it work?".

Every suggestion comes from fixed rules over the checker's mistake types, never from the AI.

Its privacy rules: the roster is loaded each visit and held in the tab's memory only. The teacher can delete one
student or the whole class. The export is built in the browser and has no names unless the teacher ticks "include
names". Nothing about a student appears on the student's page. "Did it work?" says "Too early to tell" until there
are three check-ins after an action, and it never claims the action caused the change.

### What approval does not unlock

- **Names, accounts, student work or times of day on the server.** None is proposed anywhere in this document.
- **The AI coach for students.** That is its own question (Part 4).
- **Anything in the trial class** before the date the owner names in Part 1.3. The static setup never carries it.
- **Using the records to improve the app, or for research,** unless the agreement and the city's research review
  allow it (Part 1.9).
- **Keeping records longer** than the choice ticked below.
- **A start on a partial yes.** One signature is not two.

## Part 6. What was read, and what could not be checked

**Read on the New York State Education Department's website (`www.nysed.gov`) on December 22, 2026:**

1. "Parents Bill of Rights for Data Security and Privacy" (PDF; the file's name says 2026):
   `https://www.nysed.gov/sites/default/files/programs/data-privacy-security/pbor-2026.pdf`
2. "Guidance for Schools on Parents Bill of Rights Implementation" (PDF, 2026):
   `https://www.nysed.gov/sites/default/files/programs/data-privacy-security/pbor-guidance-for-schools-2026.pdf`
3. "Frequently Asked Questions about Data Privacy and Security" (web page; NYSED's list dates it May 7, 2021, and
   one answer still says the regulations were not yet issued, so parts of it are old):
   `https://www.nysed.gov/data-privacy-security/frequently-asked-questions-about-data-privacy-and-security`
4. "FAQs for DPOs" (web page): `https://www.nysed.gov/data-privacy-security/frequently-asked-questions-dpos`
5. Chief Privacy Officer, memo of August 9, 2022, "Applicability of Education Law 2-d to the clinical experiences
   required in New York State registered educator preparation programs" (PDF):
   `https://www.nysed.gov/sites/default/files/programs/data-privacy-security/education-law-2-d-guidance.pdf`
6. "New York State Model Data Privacy Agreement for Educational Agencies" and its instructions (two Word files),
   linked from `https://www.nysed.gov/data-privacy-security/model-data-privacy-agreement-information`
7. "Data Privacy and Security Quick Reference For Superintendents" (PDF, 2026):
   `https://www.nysed.gov/sites/default/files/programs/data-privacy-security/2026-data-privacy-and-security-quick-reference.pdf`
8. "Legal Resources, Policies, and Guidance" (web page, for its links only):
   `https://www.nysed.gov/data-privacy-security/legal-resources-policies-and-guidance`

The PDFs and Word files were read in full. The two FAQ pages (3 and 4) were read through a tool that returns short
quotes. Check their wording on the page before quoting them onward.

**One correction to the plan.** The plan lists source 5 as "NYSED Education Law 2-d guidance". It is a 2022 memo
about student teachers. It is still useful here: it quotes the law's definition of a third-party contractor and
lists FERPA's conditions for a school official.

**Could not be opened from this machine,** so nothing here rests on them:

- the text of Education Law 2-d, of Part 121, of FERPA's regulations and of COPPA's rule. Section numbers appear
  in this document only inside NYSED's own words;
- New York City Public Schools' pages on ERMA and on research review;
- Vercel's website, and every other hosting company's;
- the AI company's terms, and its page on API credits for subscribers;
- the Future of Privacy Forum page the plan cites for FERPA's school-official exception.

**Read in the code, and not changed:** `server/index.js`, `server/classes.js`, `src/savecode.js`, `src/progress.js`
(`snapshot()`), the `AI` object and the prompt builders in `src/app.js`, `src/tree-config.js` (the hand-off table,
from line 412), `package.json`, and the documents this page links to.

## Sign-off

Nothing in Steps F and G, and no record about one student, is started until both lines are signed.

| | The owner | The school's data privacy contact |
| --- | --- | --- |
| Name | | |
| Title | | |
| Signature | | |
| Date | | |

**Which option** (tick one):

- [ ] None. Keep the save code. Nothing changes.
- [ ] Option 2: "Remember me on this device". Rule 4's one sentence changes as Part 1.10 says.
- [ ] Records by class number: Steps F and G, with the fields of Part 1.5.
- [ ] Records by class number, and also saved progress on the server (Option 3).

**If records by class number are ticked:**

- How long they are kept: [ ] 30 days   [ ] until the class's end date, at most 180 days
- Check letters on the paper slips: [ ] yes   [ ] no
- May the owner read results with no names to judge the app? [ ] no   [ ] yes, under this review: `____________`
- The agreement that covers it (name and date): `____________`
- Not in the trial class before this date: `____________`

**The AI coach** (a separate decision): [ ] stays off   [ ] on for students, under this agreement: `____________`
