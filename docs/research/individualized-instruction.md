# The research behind the class plan

For a teacher, or the owner. It covers the Teacher app's class plan: a class skill for the week chosen by fixed rules,
three groups (needs an earlier skill first, on track, ready for more), one student's check-ins week by week, and "Did it
work?". Written January 1, 2027. The wider research on Algebra 1 is in
[the research report](../ALGEBRA1_RESEARCH_AND_RECOMMENDATIONS.md) and is not repeated here.

## Read this first

- **None of this shows that this app works.** These are studies of other programs, with other students. They are reasons
  to try the plan, not proof of it.
- **Most of it was checked only lightly.** All but one of the links on the original list could not be opened from where
  this was written. For those, we saw search results that quote or describe the page, not the page. Open a source before
  you quote its number to anyone.

Three labels are used:

- **Checked:** we read the source itself or its official abstract.
- **Checked from a search result only:** we saw a short piece of the source, or a description of it.
- **Not verified:** we could not confirm it.

Some results are in "standard deviations" (SD), a way to compare results from different tests. In the Cognitive Tutor
study below, about 0.2 SD would move a student in the middle of the class up about 8 places out of 100.

## What each part of the plan rests on

**The weekly cycle: check, look at the mistakes, change the teaching, check again.** Special education has a name for
this: data-based individualization. Its five steps are a tested program, regular progress checks, a close look at the
student's work to find the trouble, a change to the teaching, and more checks. It is meant for students who have not
done well with good regular teaching, not for everyone. We borrow the cycle for a whole class, which is a stretch. A
common rule there is to change the teaching when the last **four** checks are all under the goal line. Our plan says so
after three. [1]

**An earlier skill first, and small groups.** A review of 89 tutoring experiments found an average gain of about 0.29 SD,
and about 0.27 SD in math. Gains tended to be larger with teachers or trained aides as tutors, at least 3 days a week,
during school, **and in earlier grades**. One group day a week is not tutoring, so do not expect gains of that size. [2]

**Clear steps, clear math words, and pictures.** A federal guide for students who struggle with math recommends
step-by-step teaching, clear math language, objects and drawings, number lines, and direct teaching of word problems. It
is for **kindergarten to grade 6**, so it applies to high school only with care. [3]

- Its sixth recommendation is **timed activities** to build speed. **We leave these out on purpose.** Timing can
  worry a student who is anxious about math, and the app has a no-timer rule.
- To be fair, the research on timing and anxiety is mixed. One 2024 study found no clear difference in anxiety between
  tasks with an open timer and a hidden one. [4] Leaving timers out is our choice, not a proven result.

**Solved problems, and mistakes to study.** A federal guide to algebra for grades 6 to 12 recommends studying solved
problems, using the structure of an expression, and choosing among strategies. It suggests showing a problem solved with a
mistake once students know the correct way. This is the idea behind "Find the mistake", the worked examples and "Which
move comes first?". The guide's own evidence ratings are modest: minimal, minimal and moderate. (Those ratings come from
our research report. We did not see them again this time.) [5]

**Mixed practice and the older-skill warm-up.** In 54 grade 7 classes, students who did mostly mixed practice scored 61%
on a surprise test at least a month later. Students who did little mixed practice scored 38% (d = 0.83, a large
difference). [6] A review of ten study methods gave its top rating to two: practice testing (recalling from memory) and
practice spread over time. [7]

**Practice with feedback, plus a report for the teacher.**

- **ASSISTments**, an online homework tool: in a Maine trial with 2,850 grade 7 students, math scores rose 0.18 SD.
  Students who started lowest gained the most. A later trial in North Carolina found about 0.10 SD a year after the
  program ended. [8]
- **Cognitive Tutor Algebra I**, a full course with software, in 147 schools: **no effect in the first year.** In the
  second year, high school students gained about 8 percentile points. Middle schools had a similar result, but it could
  have been chance. A federal review did not count the second-year result it looked at as statistically significant. [9]

The lesson is that **putting a program in place takes time.** One spring may show little, even if the idea is good.

**A screen that shows the teacher who needs help.** In one study, teachers wore glasses that showed live information about
each student, in 18 middle school classrooms. Students learned more than in classes without it. The authors say the gain
could fade once the glasses stop being new. The claim that it narrowed the gap between stronger and
weaker students is **not verified**. [10]

**Dashboards alone are not proven.** A 2023 review of 38 studies found no evidence that learning dashboards had delivered
on the promise of raising achievement. Most effects were very small or none. [11] What may help is what a teacher does
next, which is why every view here ends in a suggested move.

## The numbers in the rules are starting choices

These come from `src/teacher-progress-config.js` on the day this was written. **No study gave us these values.** A teacher
should adjust them.

| Rule | Starting number |
| --- | --- |
| "Got it" on a skill | 3 different problems alone, on at least 2 different days; or 2 check-in days in a row passed (at least 60% right) |
| The class skill | the first skill of the unit that at least half the class is ready for and at least half has not finished |
| The goal line on a student's page | 80% right on check-ins |
| "Time to try something different" | 3 check-ins in a row under the goal line |
| A trend (going up or down) | needs at least 4 weeks with check-ins |
| The Friday check-in | 3 questions on the week's skill and 2 on an older one |
| "Did it work?" | up to 3 check-in days before, 3 after, at least 6 questions on each side, and a change of 10 points or more |

## How we will know if it helps

**What counts** is check-ins done alone, with no hints or examples, on questions the student has not practiced:

- **About 1 week later, and again at 3 to 4 weeks.** A right answer the same day may not last. The Friday check-in on the
  week's own skill is too soon to show that, so plan the later ones.
- **Near transfer:** the same type of problem with new numbers.
- **Far transfer:** word problems that need the same skill.

**For the spring 2027 trial,** the measure is the paper pre-check in February and the paper post-check in April, as in
[the trial plan](../trial-plan.md).

**What is not evidence of learning:** accuracy while practicing in the app, time on task, streaks, and the number of
problems completed. Students can have help there, and a busy student is not always a learning student.

**"Did it work?" compares. It does not prove.** It has no second class to compare with. Scores can also move because of
other lessons, easier questions, absences or luck, and a few questions from a small group can swing a lot.

## Privacy sources

These two are about the law, not about learning. A lawyer or the school's privacy contact should confirm them. The
project's own decision page is [here](../privacy/student-progress-decision.md).

- **New York Education Law 2-d.** The link on our list is **not general guidance**. It is an August 9, 2022 memo about
  student teachers, and it says they do not need a 2-d agreement. Do not use it to decide what an app needs. The rules
  for outside companies are in Part 121 of the state regulations: the contract must include a data security and privacy
  plan, and the company must follow the school's privacy policy. [12]
- **FERPA's "school official" exception.** A school may share records with an outside party that does a job school staff
  would otherwise do, is under the school's direct control for those records, follows the limits on using and sharing
  them, and meets the school's own published rule for who counts as a school official. [13]

## Sources

Only the state memo in [12] opened for us. The other addresses came up in search results, but we could not open them.

| | Source | How far we checked |
| --- | --- | --- |
| 1 | IRIS Center, Vanderbilt: [data-based individualization](https://iris.peabody.vanderbilt.edu/module/dbi2/cresource/q1/p01/), [who it is for](https://my.vanderbilt.edu/spedteacherresources/what-is-data-based-individualization/), [the four-point rule](https://iris.peabody.vanderbilt.edu/module/pmm/cresource/q2/p07/) | Checked from a search result only |
| | National Center on Intensive Intervention: [home page](https://www.air.org/center/national-center-intensive-intervention) | Not verified; nothing here rests on it |
| 2 | Nickow, Oreopoulos and Quan (2024), *American Educational Research Journal*: [article](https://journals.sagepub.com/doi/10.3102/00028312231208687), [Stanford summary with the numbers](https://nssa.stanford.edu/studies/promise-tutoring-prek-12-learning-systematic-review-and-metaanalysis-experimental-evidence). The 0.37 in our research report is from the 2020 draft. | Checked from a search result only |
| 3 | What Works Clearinghouse (2021), [Assisting Students Struggling with Mathematics](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC2021006-Math-PG.pdf), grades K–6 | Checked from a search result only |
| 4 | Education Week (August 2024), [Do timed tasks really worsen math anxiety?](https://www.edweek.org/teaching-learning/do-timed-tasks-really-worsen-math-anxiety/2024/08), a news report on the study | Checked from a search result only |
| 5 | What Works Clearinghouse (2015), [Teaching Strategies for Improving Algebra Knowledge](https://ies.ed.gov/ncee/wwc/Docs/practiceguide/wwc_algebra_summary_072115.pdf), grades 6–12; [the part on solved problems](https://www.education.ne.gov/wp-content/uploads/2020/05/Teaching-Strategies-for-Improving-Algebra-Knowledge-in-Middle-and-High-School-Students-Recommendation-1.pdf) | Checked from a search result only; the ratings were not seen this time |
| 6 | Rohrer, Dedrick, Hartwig and Cheung (2020), *Journal of Educational Psychology*: [federal grant page with the numbers](https://ies.ed.gov/use-work/awards/efficacy-study-interleaved-mathematics-practice) ("at least a month" is from [a reader's notes](https://notes.andymatuschak.org/zRY97sYVywAXpocmqGiv6aL6TM7aA6ZK49Y2)) | Checked from a search result only |
| 7 | Dunlosky (2013), [Strengthening the Student Toolbox](https://www.aft.org/ae/fall2013/dunlosky) | Checked from a search result only |
| 8 | Roschelle, Feng, Murphy and Mason (2016), *AERA Open*: [abstract](https://doaj.org/article/dc037532ddfe4002a568a5f14411e4f1), [SRI report with the 0.18](https://sri.com/?p=9498). North Carolina: [WestEd](https://www.wested.org/support/efficacy-of-assistments-online-homework-support-for-middle-school-mathematics-learning/) | Checked from a search result only |
| 9 | Pane and others (2014), *Educational Evaluation and Policy Analysis*: [RAND page](https://www.rand.org/pubs/external_publications/EP50410.html), [RAND brief](https://www.rand.org/pubs/research_briefs/RB9746.html), [federal review](https://ies.ed.gov/ncee/wwc/Study/82197) | Checked from a search result only |
| 10 | Holstein, McLaren and Aleven (2018): [paper](https://par.nsf.gov/servlets/purl/10113028), [later paper by Holstein and Aleven](https://arxiv.org/abs/2104.01266), [news report with the class count](https://boldscience.org/augmented-reality-smart-glasses-to-boost-learning-in-the-classroom) | Checked from a search result only; the narrower gap is not verified |
| 11 | Kaliisa, Saqr and others (2023), [review of 38 dashboard studies](https://arxiv.org/abs/2312.15042) | Checked from a search result only |
| 12 | New York State Education Department, [memo of August 9, 2022](https://www.nysed.gov/sites/default/files/programs/data-privacy-security/education-law-2-d-guidance.pdf) | Checked (read in full) |
| | Part 121 of the regulations: [section 121.6](https://regulations.justia.com/states/new-york/title-8/chapter-ii/subchapter-e/part-121/section-121-6/), [section 121.9](https://regulations.justia.com/states/new-york/title-8/chapter-ii/subchapter-e/part-121/section-121-9/) | Checked from a search result only |
| 13 | The four conditions, as listed in the same state memo (page 2); the rule itself is [34 CFR 99.31](https://www.law.cornell.edu/cfr/text/34/99.31) | Checked in the memo; the rule from a search result only |
| | Future of Privacy Forum (2016), [Who exactly is a "school official" anyway?](https://fpf.org/blog/who-exactly-is-a-school-official-anyway/) | Checked from a search result only |
