# The spring trial: plan and readiness

One Algebra 1 class in an NYC public school, one teacher the owner knows, February to April 2027. Students use the
app in class on school devices and at home on their own phones, from links posted in Google Classroom. The AI coach is
off. The trial starts with **no server**; class totals follow once the school approves them. Written from a review by
five reviewers in December 2026 (the student's experience, the teacher's week, privacy and the approval path, hosting,
the math and how to measure success) and the eight steps built after it.

## Is it ready?

**The app: ready for a one-class trial.**
- The math engine is accurate on the core spring topics: 203 pieces of typed student work, no correct line the engine
  could read flagged, and every planted slip outside statistics found on its line. The statistics slips it missed are
  fixed (step 2).
- The pages a student and the teacher use now load nothing from any other host.

**The trial: not until the school says yes.**
- NYC Public Schools reviews online tools through a request only the school can start (ERMA). It can take months.
- Whether a tool that collects no personal data needs that review at all is the school's data privacy contact's call.
  The review could not confirm it either way.

## What was built for the trial (steps 1 to 8)

1. **No third party:**
   - `dist/school/` is the class's page with its fonts and math.js beside it, for a static host.
   - `dist/school-teacher.html` is the teacher's own copy, in one file, with the teacher view.
   - The server sends its pages the same way.
2. **Engine fixes:**
   - Statistics: a number written after the answer is flagged.
   - A step note after a line ("2x=8 (-6)", "x=4 /2") is read as a note.
   - "≈" is read, and a correctly rounded value after the exact answer is fine.
3. **Guessing:**
   - A bare guessed answer names no slip and asks for one step first.
   - It earns no fixing XP, and the answer alone earns the with-help XP.
4. **Keeping progress:**
   - "Have a save code?" sits on the Practice tab.
   - The browser asks before leaving while a finished skill is in no save code the student kept.
5. **For the teacher:**
   - `?regents=1` (and `&day=1`) opens a Regents-format set at once.
   - [`trial-teacher-guide.md`](trial-teacher-guide.md) is the teacher's one-page guide.
6. **The measure:**
   - Each finished problem says how it was finished (clean, fixed alone, with help, solution shown, answer alone).
   - The dashboard's "How students finished" says how many problems with a mistake or help were fixed alone ("2 of the
     5 …"), and it downloads the totals as a CSV.
   - This applies once class totals are on.
7. **Hosting:**
   - [`hosting.md`](hosting.md) has both setups, step by step.
   - The server sends pages with an ETag and caps one day's slip pairs.
8. **This plan,** and the docs brought up to date (the page stores nothing in the browser).

## The approval path

1. **Now (December):** the teacher asks the principal, who asks the school's data privacy and security contact (or the
   borough's tech office) whether the app needs an ERMA request.
2. **Start with the setup that is easiest to approve:**
   - `dist/school/` on a static host: no account, no data, nothing sent, AI off.
   - The only thing to review is the host's own logs.
3. **Class totals in parallel, if wanted.** The school starts ERMA. Hand over:
   - [`privacy/privacy-review.md`](privacy/privacy-review.md);
   - the [data-privacy agreement template](privacy/data-privacy-agreement-template.md), filled in: the host, where the
     file is kept, how long the host's logs keep addresses, no subcontractors;
   - NYCPS's own Parents' Bill of Rights;
   - a one-page diagram of what goes where.
4. **Research rules:** if the owner, from outside the school, collects anything to judge the trial (surveys,
   interviews, student work for `test/real/`), NYCPS's research review may have to approve it first. The simplest
   trial keeps the judgment with the teacher; otherwise ask early.
5. **Phones:** at home only, unless the principal gives a written exception to the school-day device rule.
6. **Families:** a short note through Google Classroom. It's not required with no data collected, but it builds trust.

## Timeline

- **December to January:**
  - The principal and the privacy contact.
  - Host `dist/school/`.
  - Test the address on a school Chromebook on school Wi-Fi and on a phone on mobile data.
  - The owner and the teacher spend 30 minutes with the guide.
- **February, weeks 1 and 2:**
  - Teacher links only, save codes at the end of each class.
  - "Find the mistake" on the projector, an exit ticket on paper.
  - A short paper pre-check.
- **February to April:**
  - Each Friday the teacher writes down the week's numbers.
  - A 15-minute check-in with the owner each week.
  - Any line the checker got wrong, with no name.
- **April:** the paper post-check; the teacher says whether she would keep assigning it.

## How the four goals are measured (no names, no per-student records)

| Goal | With no server | With class totals |
| --- | --- | --- |
| Students fix their own slips | the cards students show ("finished alone" and "with help"), tallied by the teacher on a few days | the share fixed alone each week (fixed alone, out of fixed alone + with help + solution shown), from the CSV |
| The teacher keeps assigning it | her log: assignments a week, minutes | the problems finished each week |
| Better results | a paper pre-check in February and post-check in April; unit tests and the June pass rate against last year's class (a hint, not proof) | the same |
| Evidence to grow | the teacher's notes and her yes or no at the end; lines the checker got wrong | plus the weekly CSVs |

## Still open

- **"My own problem" phrasings it can't read yet:**
  - "Find the slope through…", "Find the zeros of…", "Find the axis of symmetry…".
  - A line and a parabola.
  - Two functions combined.
  - Problems with two letters.
  - Teacher links to bank problems avoid all of these.
- **Slope, sequences and line-and-parabola systems** are thin: the bank's stories give the setup.
- **Real student work:**
  - `test/real/` holds none yet.
  - Collecting about 30 teacher-marked pieces in the first weeks needs the district's OK.
- **Not yet done by a person:**
  - A Spanish read-through by a teacher ([`spanish-terms.md`](spanish-terms.md)).
  - The screen-reader script ([`screen-reader-checklist.md`](screen-reader-checklist.md)).
- **The first screen and the feedback after a solve still carry many choices.** Teacher links open straight on the
  sheet, which is the main way in for this trial.
- **"Today's session" picks its skill from the path.** For a new student that starts low (integers), unless a link
  names the class's unit (`&unit=…`).

## Who does what

- **The owner:**
  - Hosting and updates.
  - The approval papers.
  - The weekly check-in.
  - Fixing what the teacher reports.
- **The teacher:**
  - The links and the class.
  - The Friday numbers.
  - The paper checks.
  - Her notes.
- **The school:** the approval decision, the device exception if wanted, and allowing the address on its filter.
