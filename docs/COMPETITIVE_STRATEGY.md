# Competitive strategy: where the Algebra Step Checker fits

December 9, 2026 (2026-12-09). Revised the same day after three red-team reviews (section 9).

Research report and proposed roadmap. Nothing here is built yet, except part of roadmap step 2: since December 9 the
Teacher view needs the teacher's link (`?teacher=1`) or a teacher word (section 4.7). The owner decides.

---

## 1. Summary (page 1)

### The niche

For an adult in New York who works with one to eight students who struggle with Algebra 1 (an AIS period, a tutor, a
small ICT or ENL group, a transfer school), a free page with no accounts that gets each student started, checks every
line they write with an exact engine, points to the first line to look at without giving the answer or taking points
away, and hands the adult a short card of what happened.

- **The students:** those repeating the course, in AIS, double-period or 18-month classes, in ICT classes,
  Spanish-speaking English learners, and over-age students in transfer schools.
- **The goal is passing the course.** NY plans that, from the class of 2028, no set of Regents exams is needed to
  graduate (authorized; regulations not yet adopted) [P, 119, 120]. The Regents goes on, so it stays one measure, not
  the reason to use the app.
- **Two jobs, in this order:**
  1. "Get me started and keep me going," for a student who leaves the page blank: "Today's session", "What's next?" and
     the warm-up.
  2. "Check the lines I wrote": every line, the first one to look at again, nothing taken away.
- **Use will be adult-driven.** Struggling students seldom reach for help on their own [P, 23; P vendor, 131].
- **It is not ready for real students yet.** The false-flag rate on real work is unmeasured, the Spanish is unreviewed,
  the Teacher view (it shows answers) is behind a teacher link or word that is not a password, and a bare answer counts
  as a clean solve (repo, section 4.7).

It sits next to the paper, JMAP and eMATHinstruction many NY classrooms use [U]. It is not a better DeltaMath. It does
not roster, assign, grade or report on 30 students; a class view waits until a pilot shows a teacher wants it.

### The top 5 moves

1. **Check with ten teachers, then pass a readiness gate.** Ten calls with NY AIS, ICT and ENL teachers and tutors
   before building more. Then a teacher-written set of 300 or more lines with a published false-flag rate, a review of
   the Spanish by a bilingual math teacher, and one run of the screen-reader checklist.
2. **Make it safe in front of a class.** A school mode with the AI coach, the photo reader and the Teacher view (which
   shows answers) off the student page. Part is done: since December 9 the Teacher view shows only with `?teacher=1`
   or a teacher word, which keeps students from finding it by accident but is not a lock (repo). Left: the coach and
   the photo reader off, and no way to the Teacher view on a school's student page. A solve with no work shows as
   "answer only", never "alone".
3. **Make it allowed, with the district holding the file.** A privacy packet whose first ask is that the district hosts
   the single file itself, with a "who says yes" table, the web-filter allowlist request, and the questions a principal
   and a privacy officer will ask.
4. **Serve the adult with a small group first.** "Today's session" stays the front door and "Check my work" is the
   second. Add the adult's brief, a card to copy and print, a paper recheck sheet, and links by skill and NY standard.
   Class totals wait for the pilot, and then only for classes of 10 or more.
5. **Run a feasibility pilot, and choose the research path now.** NYC in fall 2027 (file ERMA by March 2027); outside
   NYC or with a tutoring partner in spring 2027. Use a static host and measures that are already classwork. Find one
   champion to show the tool, not results, at AMTNYS (November 5–6, 2027) [P, 124].

### Owner decisions needed

1. **Teacher data.** Stay at zero data (a). The work receipt (b) now needs rule 4 reworded, so it left the roadmap. Seat
   numbers (c) and accounts (d) would break rule 4.
2. **Money.** Free forever (with a pledge, grants and paid district services), or a paid district tier; and whether
   pilot teachers get a stipend.
3. **Scope.** New York only, anchored on passing the course, with a plan for the Regents no longer gating graduation.
4. **Languages.** Which language comes after Spanish, once the Spanish itself is reviewed.
5. **Rules, conventions and hosting.** Who hosts the page; math.js and the fonts inside a school build; whether
   answer-only solves count toward done; the auto-hint default; the 8-skill gate on Regents practice; the AI coach; a
   legal entity; a maintenance rule in CLAUDE.md.
6. **Research path (new).** No research, a teacher-only study, or a university partner with an IRB.

**Do first, this month:** roadmap steps 0 to 3 (ten teacher calls, the readiness set, school mode, "answer only"), and
decisions 5 (hosting and the school build) and 6 (research). Also find the adults for the pilot.

**How claims were checked.** Every outside claim comes from domain-limited web searches run on 2026-12-09, from a
container that could not open pages directly. Pages were read through search quotes. Later that day, two fact-check red
teams matched every claim against those quotes and the repo; they had no searches left, so no page was re-opened. The
marks mean:

- **[P]**: a primary source (the vendor's, the agency's, the rater's or the study's own page) says it, as the same-day
  search quoted it.
- **[S]**: a secondary source, a source named but not opened, or a fact recorded in this repo and not checked again.
- **[U]**: not confirmed, or our own inference.
- **(repo)**: read or run in this checkout (commit a58d967). On 2026-12-10 the repo facts were checked again at commit
  e4fff63, after the owner's changes of December 9 (the Teacher view's link and word, examples counted as help, "Save my
  progress", the check-up's start, plots that wait). The facts that changed are updated.

A number in brackets points to section 11. Two of the five research tracks (teachers and students) had no searches left,
so they lean on [S] and [U]. After the red team, sections 1 to 8 carry 235 marks of P, 50 of S and 111 of U (before:
192, 53 and 71); a claim can carry more than one. The source list holds 169 P, 19 S and 3 U.

---

## 2. Where we can't or shouldn't compete, and why

| Don't compete on | Why |
|---|---|
| Rosters, gradebooks, assigning work to 30 students, dashboards per student | Every school platform does this, with LMS sync and rostering [P, 2, 15, 144, 147, 155, 161]. Rostering would likely make the app a contractor that needs a DPA [U, from P 80, 104]. Per-student records break rule 4. A general-education teacher with 30 students will keep their platform [U]. |
| Breadth and videos | DeltaMath has 2,500+ problem types in its free teacher account [P, 1]. eMATHinstruction has a free video for every lesson [P, 143]. The app has 141 skills and no videos (repo). |
| The speed and scope of answer apps | Photomath, Gauth and Mathway solve the problem a student photographs or types [P, 165, 167, 170]. Gauth says it covers any subject [P vendor, 167]. A student who only wants tonight's homework done will use them [U]. The app should win only where shown work counts: a quiz next week, a course grade, a Regents question with partial credit. |
| The general AI tutor the district already has | ChatGPT's study mode and Gemini's Guided Learning (both 2025) read a photo of work and give hints first; Gemini sits inside Google Workspace for Education [U, not researched]. Compete on exact checking and a school mode with no AI, not on chat. |
| Real Regents questions | JMAP has 10,212 Regents questions in all, with the Algebra I ones sorted by standard, and every past exam [P, 48, 182]. The app's 538 questions are original, and a test checks them against a released exam (repo). Never copy JMAP's or NYSED's wording. Link beside them instead. |
| A full AI tutor | Khanmigo for Teachers is free and Flexi is free [P, 21, 14]. In a two-year trial in 18 Tennessee middle schools, the median student messaged Khanmigo in only 17% of the sessions with a mistake, and gains were similar to Khan practice without AI [P, 23]. NYC bars student-facing generative AI in 3-K to 8 in 2026–27; high schools may join one of five approved pilot programs [P, 92]. The app's coach has never been quality-checked: `docs/coach-eval.md` does not exist (repo). |
| Being a CSI, ATSI or TSI school's required intervention | In NY, those schools must pick a Tier 1 to 3 evidence-based intervention, and Tier 4 does not count for it [P, 107]. IXL and ASSISTments hold "Strong" ratings [P, 32, 111]. A first Tier 3 study is about 18 to 24 months away [U]. Don't sell the app as their required intervention until then. Those schools may still use it beside one, and other federal money can use Tier 4 [P, 188]. |
| Many languages through machine translation | IXL has Spanish audio on every math skill [P, 30]. MATHia has Spanish workspaces and a glossary, plus Google Translate [P, 157]. Mathspace relies on Chrome translate [P, 46]. Compete on Spanish written into the page and reviewed by a math teacher, not on the count of languages. The review has not happened yet (repo). |
| Grades and mastery scores | NYC's AI guidance bars AI from grading, placement and behavior monitoring [P, 92, 184]. Grades would need records. The card is a practice record the student reports, not a score [U]. |

---

## 3. Feature matrix

There is one row per feature that matters to struggling students or their teachers. The matrix is in two parts with the
same rows, so it fits on a page. A cell is [P] unless it is marked; "not found" means no source was found. The
source numbers for each product are in the note under Part B. Not in the matrix, because nobody researched them: general
AI tutors (ChatGPT study mode, Gemini Guided Learning), Google Classroom practice sets, Edia (one of NYC's 2026–27
pilots) and Amplify Classroom (Desmos) [U]. Section 10 lists them.

### Part A: school platforms and step tutors

| Feature | DeltaMath | CK-12 / Flexi | Khan / Khanmigo | IXL | MATHia | Mathspace | This app (repo) |
|---|---|---|---|---|---|---|---|
| Who pays | Teacher, school, district; families | Nobody (nonprofit) | Districts; families for Khanmigo | District, school, class, families | District or school | School (one free class) | Nobody yet |
| Price found | Free tier; paid tiers "site dependent"; $95 / $145 [S]; Home $9.95/mo | Free | $10/student under 1,000 licences, custom above; Khanmigo $4/mo; free for teachers | From $349/yr per class of 25 | $18.56–$30.64/student [S] | $8 / $15 / $23 per student/yr | Free; the AI coach needs a paid key |
| Student account | Yes | Yes | Yes | Yes | Yes | Yes | No (save code) |
| Checks the student's own lines | One answer; its own boxed steps in guided skills | One answer | One answer; Khanmigo reads steps by AI | One answer | Each step, in its own interface | Every line of its own questions, as entered; method not found | Every line of any problem, exact engine; a bare answer also counts as finished |
| Finds the line that went wrong | Guided skills only | No (Flexi: AI guess) | No (Khanmigo: AI, can misjudge) | No | Yes, the step just entered | Yes, the line just entered | Yes, first line, part underlined |
| Names the mistake | No catalog found | No | AI may describe it | No | Just-in-time hint | Not found | Yes, 81-entry catalog |
| What a miss or hint costs | Teacher setting: 1 point by default, up to "Back to Zero", or none | Not found | A hint marked it wrong (about 2020); a bonus question can erase one miss (2025) | SmartScore −3 to −8 near mastery | Lowers the mastery estimate | Marks lost | Nothing taken away |
| Full solution | Teacher setting | Yes | Hints step by step | Answer + explanation | Fills the step after 2 misses | Next Step, worked solution | Last rung only, bank problems, counts as help |
| AI tutor | Not found | Flexi; can't be turned off | Khanmigo | Not found | LiveHint AI (beta, page about Feb 2025) | Milo | Optional, hints only, leak-checked |
| Photo input | Not found | Yes | Not confirmed | Not found | Not found | iPad handwriting | Only when the AI is on |
| Teacher assigns work | Yes | Yes | Yes | Suggests skills, quizzes | Pre-built path | Yes | No |
| Rosters / LMS | Google; Clever, ClassLink, LMS on top tier | Google Classroom, Canvas, Schoology (free) | Clever, ClassLink; LMS sync | Clever, ClassLink, Google, LMSs | Clever, ClassLink | Clever, ClassLink, Canvas | None, by design |
| Per-student report | Per question | Score, skill level | Skills, scores | Trouble Spots, Diagnostic | Session reports, APLSE | Insights, Skills | A card the student shows |
| Class report | Assignment view | Insights | Several reports | Many, live | LiveLab | Insights, Live mode | Class totals by code (counts only; not deployed) |
| NY Regents fit | Algebra 1 course; no Regents set found | No NY map found | "Algebra 1 (NY Next Gen)" course | NY Regents Algebra 1 skill plan | Not stated | NY NGLS Algebra I text | 141 skills; 538 original Regents-format items with a likely-credit sentence |
| Spanish | No (Chrome translate) | Spanish FlexBooks | Spanish site; Khanmigo | Every math skill, with audio | Spanish workspaces, glossary, read aloud + Google Translate | Chrome translate; Milo answers in Spanish [P vendor] | Every student word, in the page; not yet reviewed by a Spanish-speaking teacher |
| Read aloud | Not found | Not found | Not on the site | Yes; high school unclear | Yes | Beta | Device voice only; no listener yet |
| NY Ed Law 2-d papers found | NYC DOE, 1/2022–6/2025; renewal not found | Greater Southern Tier BOCES, 2025 | NYC DOE, districts | NYC DOE, districts | Orange-Ulster BOCES, 2024–2027 | Not found | None |
| Common Sense privacy | Pass | Not found | Warning, 78% | Not found | Not rated | "Meets minimum" (old page) | Not rated |
| Independent evidence | Not found | None qualified | NBER 2026, Tennessee middle schools: 0.06–0.08 SD/yr, similar to without AI | "Strong", one grades 3–5 trial | Ancestor (blended course): +0.20 SD in year 2, high schools; alone: no result | No qualifying study; vendor claims Tier III | None yet |

### Part B: New York teacher tools and answer apps

| Feature | JMAP / JumblED | eMATHinstruction | Photomath | Gauth | Mathway | This app (repo) |
|---|---|---|---|---|---|---|
| Who pays | Free (donations) | Teacher membership; school workbooks | Families (Plus) | Families (Plus) | Families | Nobody yet |
| Price found | Free | $150–$175 per teacher/yr (answer keys) | Not found | About $11.99/mo [S] | $9.99/mo, $39.99/yr (about 2021) | Free |
| Student account | No (JumblED: class code or Google Classroom) | No | Optional | Optional | Optional | No |
| Checks the student's own lines | No | No; AI tutor beta "where off track" | No; the student compares | No | No | Every line of any problem |
| Finds the line that went wrong | No | AI tutor claims to | No | No | No | Yes |
| Names the mistake | No | Not found | No | No | No | Yes |
| What a miss or hint costs | n/a | n/a | n/a | n/a | n/a | Nothing taken away |
| Full solution | Teacher answer keys | Teacher answer keys | Yes | Yes | Yes (paid) | Last rung only |
| AI tutor | No | AI Regents Tutor (beta) | Tutor Chat | AI + live humans | AI, 18+ only | Optional, hints only |
| Photo input | No | No | Yes | Yes | Yes | Only when the AI is on |
| Teacher assigns work | JumblED | Through Google Classroom | No | No | No | No |
| Rosters / LMS | JumblED: Google Classroom | ClassLink (teachers only) | No | No | No | None |
| Per-student report | JumblED mastery | No | No | No | No | A card the student shows |
| Class report | JumblED | No | No | No | No | Class totals (not deployed) |
| NY Regents fit | Total: real questions by standard | Total: a whole NY course | No | No | No | NY skills; original Regents-format items |
| Spanish | Archived exams only | Spanish workbooks (NYC) | Yes (32 languages) | Yes | 13 languages (2020) | In the page; not yet reviewed |
| Read aloud | No | Videos | Not found | Not found | Not found | Device voice only |
| NY Ed Law 2-d papers found | Not found | Central Islip, Medina | Not found | Not found | Not found | None |
| Common Sense privacy | n/a | n/a | Warning, 41% (2022) | Warning, 31% (about 2021) | Warning, 31% (undated) | Not rated |
| Age limit | n/a | n/a | 13+ | 13+ (older policy) [S] | 13+; AI 18+ | None needed (no data) |
| Independent evidence | None | None | Small, mixed studies [S] | None | None | None yet |

**When each product's cells were true, and their sources.** Pages were seen on 2026-12-09 unless a date is given.

- **DeltaMath** [1–11, 150]: Common Sense rating October 17, 2025; NYC agreement 1/26/2022 to 6/30/2025, renewal not
  found; third-party prices as of December 2023 [S]; scale and "since 2009" from its 2026 about page.
- **CK-12** [12–18, 151, 152]: BOCES agreement May 23, 2025.
- **Khan / Khanmigo** [19–27, 34, 142, 144–146, 172, 178, 179]: pricing pages 2026; Khanmigo for Teachers free since
  about May 2024 [U]; the hint thread about 2020 and the bonus question since summer 2025; NBER paper August 2026;
  Common Sense rating November 22, 2024.
- **IXL** [28–33, 34, 147–149]: its trial was in spring 2023; Spanish audio blog June 12, 2023; whether read aloud
  covers high school is unclear [149].
- **MATHia** [35–43, 153–159]: BOCES approval 11/12/2024 to 2027; RAND 2014; WWC June 2016; Evidence for ESSA page about
  June 2023; LiveHint AI page about February 2025; the price page shows no date [S].
- **Mathspace** [44–47, 160–164, 180, 181]: the Common Sense page is about six years old; Milo in Spanish about August
  2025.
- **JMAP** [48–52, 182]: every 2026 exam is posted.
- **eMATHinstruction** [53–57, 143, 173–176]: price from the membership page; the AI Regents Tutor is a beta announced
  about June 2026; privacy policy about March 2025.
- **Photomath** [58, 59, 63, 165, 166, 177]: Common Sense rating May 31, 2022; the study is secondary [S, 177].
- **Gauth** [60, 167–169]: the price is secondary [S, 169] and undated; the Common Sense rating is about 2021; "any
  subject" is the vendor's claim [167].
- **Mathway** [61, 62, 64, 170, 171]: price from a page of about 2021; languages as of 2020.
- **This app** [137]: main at commit a58d967, December 9, 2026.

---

## 4. Findings by track

Only the findings that drive a decision are here. The track notes hold the rest.

### 4.1 Competitors

1. **No competitor was found that checks lines a student already wrote for any problem, names the slip and takes
   nothing away.**
   - Mathspace marks every typed or handwritten line of its own questions as it is entered, accepts other methods, and
     takes marks [P, 45, 181]. How it checks (a computer algebra system or not) was not found.
   - MATHia checks each step inside its own interface [P, 35]. DeltaMath checks steps only in its own guided boxes [P,
     5].
   - Khanmigo and Flexi read steps by AI, and both vendors say the AI can be wrong [P, 13; P vendor, 142].
   - So the open space is narrower than "free lines with exact math": the teacher's own problem, the slip named,
     nothing taken away [U].
2. **Mistakes and help cost points almost everywhere.**
   - IXL's SmartScore drops 3 to 8 points near mastery [P, 29]. A Khan hint marked the question wrong (a thread from
     about 2020) [P, 22]; since summer 2025 a bonus question can erase one miss [P vendor, 179].
   - DeltaMath's penalty is a teacher setting: 1 point by default, up to "Back to Zero", or none [P, 6]. Mathspace takes
     marks for a cross or a Next Step [P, 45].
   - Teacher reviews of DeltaMath mostly complain about redoing problems to reach 100, a strict answer format and right
     answers marked wrong; IXL reviews name the SmartScore drop [S, 11].
   - The app takes nothing away (repo).
3. **Teacher AI tools are free now, but students don't use AI tutors much on their own.**
   - Khanmigo for Teachers is free [P, 21]. Flexi is free and can't be turned off [P, 14]. Khanmigo for students needs a
     district licence or $4 a month [P, 19, 20].
   - The NBER trial ran in 18 middle schools in Hamilton County, Tennessee, in a daily remedial math block [P, 23].
   - The median student messaged Khanmigo in 17% of the sessions where they made a mistake [P, 23].
   - Only 14.5% of their messages held a math question or a reasoning step [P, 23].
   - Gains were 0.06 to 0.08 SD a year, similar to Khan practice without AI [P, 23].
   - Help may have to come to the slip [U]. The evidence is about AI chat with middle schoolers, not this app.
4. **NY districts post Ed Law 2-d papers for most school tools checked, free ones too.** Papers were found for 6 of the
   11 tools: DeltaMath, Khan and IXL in NYC [P, 9, 34], CK-12 through a BOCES [P, 17], Carnegie through a BOCES [P, 37]
   and eMATHinstruction through two districts [P, 57]. None were found for Mathspace, JMAP / JumblED, Photomath, Gauth
   or Mathway. DeltaMath's NYC term ended 6/30/2025, and a renewal was not found [P, 9]. The packet is the price of
   entry for a school tool [U].
5. **The New York tools are the spine, not rivals.**
   - JMAP is free and donation-run [P, 48, 49]. JumblED reaches students by class code or Google Classroom, with "no
     student emails", and tracks mastery per student [P, 50].
   - eMATHinstruction's answer-key membership costs $150 to $175 per teacher a year [P, 54]; it argues for paper [P
     vendor, 56].
   - Neither checks a student's lines.
6. **A new entrant is near our niche.**
   - eMATHinstruction's AI Regents Tutor (beta, about June 2026) says it "identifies where the student went off track".
   - It is shared by a link with "no roster uploads", and the vendor says it stores no PII [P vendor, 53].
   - How it decides "off track" (an engine or the model's judgment) was not found.
   - It is the closest competitor found [U]. Edia, one of NYC's five 2026–27 AI pilot programs [P, 92], was not
     researched; it may be a math tutor [U].
7. **Answer apps don't check a student's own steps.**
   - Photomath leaves the comparing to the student [P, 58]. Photomath and Mathway are 13+ [P, 63, 64]; Gauth's 13+ comes
     from an older copy of its policy [S, 168].
   - All three carry a Common Sense "Warning": 41% (2022), 31% (about 2021) and 31% (undated) [P, 59, 60, 61].
8. **Students already ask AI to check their work.**
   - Among teens who use AI, 43% use it to check a finished answer and 40% to get feedback on their own work (a survey
     of April–May 2026) [P, 66].
   - AI use for homework rose from 48% to 62% from May to December 2025 [P, 65].
   - In a trial with about 1,000 high school students in Turkey, open GPT-4 cut later exam grades by 17%. A hint-only
     tutor largely removed the harm [P, 68]. A correction was published and nobody read it [U, 189].
   - These numbers are about general AI chatbots, which school mode turns off [U].
9. **Evidence is thin everywhere.**
   - IXL's "Strong" rests on one grades 3–5 trial: +0.13 on Star Math, and +0.03 on the state test, which was not
     significant [P, 32].
   - MATHia on its own has no significant result [P, 42]. Its ancestor, a blended course of text and software, showed no
     effect in year 1 and about +0.20 SD in year 2, in high schools [P, 38].
   - CK-12, Khanmigo and Mathspace have no study that met inclusion [P, 18, 27, 47]. No study of DeltaMath was found
     [U].
10. **Spanish is a gap for some step tutors.** DeltaMath has no translation [P, 1]. Mathspace relies on Chrome
    translate, though Milo's answers can be read in Spanish [P, 46; P vendor, 180]. MATHia has Spanish workspaces, a
    glossary and Google Translate [P, 157]. IXL is strongest [P, 30]. The app has every student word in Spanish (repo),
    but no Spanish-speaking teacher has read it yet (repo). It becomes an advantage after that review.
11. **The general AI tutors were not researched.** The 43% and 40% most likely go to general chatbots with hint-first
    modes: ChatGPT's study mode and Gemini's Guided Learning (2025). Gemini sits inside Google Workspace for Education,
    under agreements many NY districts already hold [U]. The honest risk is "the district already has Gemini". The
    honest edge is exact checking and a mode with no AI [U].

### 4.2 Teachers

Track 2 could not run a single search. Its claims come from the other tracks, from the repo or from memory. Step 0 of
the roadmap tests them with real teachers.

1. **The Regents is still a gate, for now.**
   - It is given in January, June and August [S, 51; repo].
   - On the 2025 and 2026 charts, 28 or 29 raw credits of 82 converted to 65 [S, 70, repo].
   - So a pass often turns on two or three credits [U].
   - **But the gate is planned to go.** NYSED's Board authorized that, from the class of 2028, no set of Regents exams
     is needed to graduate; regulatory work starts in February 2027 [P, 119, 120]. The exams go on as statewide measures
     and toward seals [P, 119]. If the regulation passes, a 15-year-old's reason to practice for a retake mostly goes;
     the course grade, credit recovery and the school's results remain [U]. That is why the niche is anchored on passing
     the course.
2. **Safety nets make 55 to 64 matter too.** These are a local diploma at 55 to 64 for students with disabilities, and
   an appeal at 60 to 64 [U]. Check NYSED's pages before any teacher document uses them.
3. **Regents prep runs on paper, JMAP and eMATHinstruction in many classrooms** [U]. The tools exist [P, 48, 54] and
   eMATHinstruction argues for paper [P vendor, 56]. 43% of educators favored pencil and paper in a 2023 survey [S, 69].
   No source measures the share.
4. **The app fits some adults far better than others** [U]:
   - best: the tutor, and the adult with a small group (an AIS period, a transfer school, District 79 or a Young Adult
     Borough Center);
   - good: the ICT teacher, special education teachers (12:1:1, 15:1) and paraprofessionals, and the ENL teacher for
     Spanish only, after the Spanish is reviewed;
   - good: grade 8 accelerated Algebra I, where NYC's 3-K to 8 AI rule makes a mode with no AI a fit [P, 92; U];
   - medium: the summer or retake teacher, because Regents practice opens only after 8 done skills (repo) and the gate
     is planned to go;
   - medium: library and community homework help, and Spanish-speaking parents;
   - low: the general-education teacher with 30 students.
5. **Teachers drop tools for a few reasons:**
   - no signed privacy agreement [U, from P 9, 34];
   - penalties [P, 29, 22, 6];
   - marking right answers wrong [S, 11];
   - no class view [U];
   - setup that takes more than one planning period [U].
6. **The top five teacher pains** (ranked by judgment [U]; step 0 checks them):
   1. "I can't see, in time to act, which line of each student's work went wrong."
   2. "Struggling students throw away partial credit." Many leave blanks or write only an answer.
   3. "I don't know which few skills each failing student is missing."
   4. "Language hides the math, and help exists only in Spanish if at all."
   5. "Students copy answers from apps."

   IEP and AIS evidence comes 6th, the tutor–teacher gap 7th and district approval 8th.
7. **The privacy gate comes first, even for a tool that keeps nothing** [U, from P 9, 34, 90].

### 4.3 Struggling students

Track 3 had almost no searches. Most of its sources are [S] (named, not opened) or [U].

1. **Time and an adult matter most.**
   - Double-period algebra in Chicago: freshman algebra GPA +0.43 and five-year graduation +12.1 points, with gains
     concentrated among weak readers. It is a local effect for 9th graders near the cutoff, and test-score effects were
     small [S, 71].
   - Saga tutoring: daily two-to-one tutoring by paid tutors, Chicago grades 9 and 10: +0.18 to +0.40 SD, at $3,500 to
     $4,300 per student [S, 72].
   - Tutoring overall: +0.37 SD on average, mostly in younger grades [S, 73].
   - The app can make an adult's minutes count, not replace them [U].
2. **Software alone helps a little, and only with use.**
   - ASSISTments in Maine: g = 0.18, and 0.29 for students at or below the median [P, 132]. That was grade 7 nightly
     homework with instant feedback, and the teacher read per-student reports the next day. Evidence for ESSA rates it
     "Strong", +0.13 [P, 111].
   - The step-tutor ancestor had no effect in year 1 [P, 38].
   - Expect about 0.06 to 0.20 SD. The studies are [P, 23, 111, 32]; the range is track 4b's reading of them [U].
3. **Students seldom ask for help, but some abuse it.**
   - The median student messaged the AI in 17% of sessions with a mistake (Tennessee middle schools, AI chat) [P, 23].
   - Hint abuse made up 36% of actions in one tutor, or 14% with rapid repeats collapsed (Aleven et al. 2006, as cited
     in the repo's research doc) [S, 138]. Bottom-out hints predict wheel-spinning (Kai et al. 2018) [S, 138].
   - So a hint that opens by itself should come once, at rung 1 only, and be tried in the pilot first [U].
4. **Students won't choose it alone, and it can be gamed.**
   - Khan's grades 7–8 practiced about 4 minutes a week [P vendor, 131]. Use will be driven by an adult [U].
   - A bare answer counts as finished work, so a student can guess until no line is marked, or copy an answer app's
     answer and get a clean solve (repo, section 4.7).
5. **Language.**
   - Teaching academic vocabulary intensively is rated Strong for grades K–8 [S, 76]. That guide does not test bilingual
     display or translated glossaries, so it does not back ideas E1 or F6.
   - Simplified wording on grade 8 test items raised scores about 6.6% to 6.7% in low-level and average math classes,
     and 0.7% in algebra classes [S, 77].
   - English learners may use translated Regents editions and glossaries [U]. JMAP keeps older translated exams [P, 52].
6. **The exam is paper, with a graphing calculator** [S, 70].
   - Online tests scored about 0.10 SD lower than paper in math in one study (Backes and Cowan 2019, Massachusetts,
     first year) [U].
   - The app has no print path (repo).
7. **Feelings.**
   - Study-skills training built on self-testing may help math-anxious high school students; the study was not opened
     [U, 78].
   - Growth-mindset effects are small [S, 79].
   - The app's "nothing taken away" design is on the right side [U].
8. **Calculator slips are common but unstudied for this group.**
   - The meta-analyses were not verified [U].
   - The regression line is "not checked" by the engine today (repo).

### 4.4 Law, privacy and procurement

This is not legal advice. **LAWYER** marks the points the privacy track says need counsel.

1. **Ed Law 2-d applies when a contractor *receives* student PII.**
   - If the district decides no PII reaches the vendor, NYSED says 2-d "generally will not apply" [P, 80]. The district
     makes that call.
   - A click-through agreement counts as a contract [P, 83, 84]. A name is always PII [P, 80].
   - Random identifiers and aggregates are not PII [P, 81], but FERPA's small-group test still applies [P, 95].
2. **NYC reviews all software, free tools included, through ERMA.**
   - A principal, a superintendent, a school's single point of contact or a central division executive can start a
     review; a vendor cannot [P, 91]. A tool can't be used until its review is "Completed" [P, 90].
   - It takes about 3 months after the vendor's documents arrive [P, 90]. Only one track found this; re-check it.
   - The AI terms: disclose AI features and don't train on student data (ERMA terms since December 2024); AI never
     grades, places students or monitors behavior (guidance of March 24, 2026) [P, 92, 184].
   - In 2026–27, no student-facing generative AI in 3-K to 8. High schools may join one of five approved pilot programs
     (Quill, Edia, Brisk Teaching, Playlab, Intel AI-Ready Schools), plus CTE settings. Assistive technology in IEPs and
     504 plans, and language-access tools, are exempt [P, 92, 185].
3. **Outside NYC, one agreement can serve many districts.** RIC One's Risk Operations Center negotiates the national
   DPA with NY terms, and other districts join through Exhibit E. Exhibit E carries privacy terms only, not price, and
   the vendor may withdraw it after three years [P, 93]. The NY alliance page lists 353 districts and 10,088 agreements;
   it is undated [P, 94].
4. **Federal and state law for children.**
   - COPPA's 2025 changes took effect June 23, 2025, and most duties applied from April 22, 2026 [P, 97].
   - School consent is still governed by the FTC's FAQ; the FTC declined to write it into the rule. It covers only the
     school's educational purpose [P, 98, 192].
   - Some Algebra I students are in grades 6 to 8 [P, 89], so some are 11 or 12 [U].
   - The NY Child Data Protection Act was signed June 20, 2024 and took effect June 20, 2025. It covers minors under 18,
     defers to 2-d and FERPA, and carries up to $5,000 per violation [P, 99].
   - A NY AI-companion law (S.9051B / A.10379C) was signed October 28, 2026 and takes effect "in the coming months",
     with penalties up to $25,000 per violation [P, 100]. Whether it covers the coach: **LAWYER**.
5. **The stakes for a vendor that holds data are real.**
   - For a breach or unauthorized release: the greater of $5,000 or up to $10 per student, teacher and principal whose
     data was released, capped at a state maximum [P, 83, 186]. The cap's amount was not checked [U].
   - Other 2-d violations: up to $1,000, then $5,000, then $10,000 each, and a contractor can be barred for up to five
     years [P, 186].
   - Raptor was ordered to pay $167,000 (an order on consent, August 8, 2024) [P, 86]. Illuminate: $5.1 million secured
     in November 2025 [P, 87, 88]; whether that is New York's share or a total was not checked [U].
   - A contractor must notify the district of a breach within 7 days [P, 83].
6. **A gap in the repo.**
   - The student page loads fonts from Google and math.js from jsDelivr (repo, `src/shell.html` lines 2–4 and 213).
   - Each load sends the student's IP address to those hosts [P, 101, 102].
   - `docs/privacy/privacy-review.md` does not mention them (repo).
   - Whether this needs notice or an agreement: **LAWYER**.
7. **Rostering would likely make the app a contractor that needs its own DPA** [U, from P 80, 104]. Clever does not sign
   DPAs for district apps [P, 104]. Google blocks under-18 users from apps the district has not set up [P, 105].
8. **The four teacher-data options** (the track's reading [U]):
   - (a) zero data, as now;
   - (b) a "work receipt" the student holds, decoded in the teacher's browser. It gives most of what teachers ask for,
     but it is unproven in law (**LAWYER**), and the skeptic red team found it needs rule 4 reworded (section 8);
   - (c) seat numbers per class code, which bring the legal questions of (d) without its benefits;
   - (d) full accounts, which need an entity, money and counsel.

   Only (a) fits rule 4 as written. Section 8, decision 1, has the options.

### 4.5 Evidence, funding and reach

1. **What schools are asked for.** CSI, ATSI and TSI schools must pick a Tier 1 to 3 intervention for their required
   evidence-based intervention; Tier 4 does not fulfill it [P, 107]. Federally, Tier 1 to 3 is needed for Title I § 1003
   school-improvement money; other Title money can use Tier 4 [P, 188]. That districts in general ask for a tier is
   our reading [U, from P 107, 130].
2. **The cheapest path to evidence.**
   - **A logic model** costs nothing and meets Tier 4 when it is informed by research and comes with an ongoing effort
     to examine effects. No agency certifies it [P, 106]. There is a free template [P, 139].
   - **Digital Promise's Tier 4 badge** cost $650 in an April 2024 listing. It needs one qualitative study (it can be of
     teachers only), a logic model with at least five empirical citations, an annotated bibliography and a signed FERPA
     letter. It lasts two years and is not an endorsement [P, 109].
   - **A Tier 3 study** costs $15,000 to $80,000 from a vendor; another page of the same vendor says $70,000 to $90,000
     [S, 110].
   - **Evidence for ESSA v3** (for submissions from June 2026) needs at least 10 weeks of use, and at least 2 teachers
     and 30 students in each condition for "Promising" [P, 108].
   - **Rule 4** means the district must hold every link to a student [U]. FERPA guidance keeps a linking key inside the
     school [P, 96].
   - **NYC's research review** needs the researcher's IRB first, takes 2 to 3 months at minimum, and should be in by the
     January before the school year. Approval doesn't guarantee access: principals must agree [P, 121].
   - **A first Tier 3 result** is about 18 to 24 months away [U].
3. **Use is the bottleneck.**
   - In Khan's trial, grades 7–8 practiced about 4 minutes a week and showed no effect [P vendor, 131].
   - ASSISTments students used it 14 hours against an expected 18 to 24 [P, 132]; no quote was recorded for this, so
     re-check it before it becomes a headline.
   - A pilot needs a dose target [U].
4. **Money.**
   - SBIR lapsed on September 30, 2025 and was reauthorized through 2031 on April 13, 2026. From FY2027, agencies cap
     proposals per company [P, 113].
   - IES SBIR is for-profit only; Phase I is up to $250,000 for 9 months. FY2027 was not posted as of December 2026
     [P, 114].
   - NSF STEM K-12 gives $350,000 to $750,000 and takes proposals at any time [P, 115]. The applicant is usually a
     university or a nonprofit, not a person [U].
   - The Tools Competition gives Catalyst $50,000, Growth $150,000 and Transform $300,000 [P, 116]. Phase I abstracts
     were due October 13, 2026, and Phase II is only for Phase I applicants, so this cycle is closed to the owner. The
     next one likely opens in summer or fall 2027 [U].
   - NewSchools plans a math call for early 2027 [P, 117].
   - Overdeck takes letters of interest, not unsolicited proposals, and since 2026 funds birth to grade 8 only, so only
     grade 8 Algebra would fit [P, 118, 190].
5. **Reach in New York.**
   - NYC Solves (Illustrative Mathematics) ran in 420 high schools and 93 middle schools in 2024 [P, 122], and in
     "nearly 600" schools in 2025–26 [P, 183].
   - New Visions gives away an Algebra I course with Regents Readiness [P, 123].
   - AMTNYS meets November 5–6, 2027 in Rochester [P, 124].
   - Math for America ran 1,019 workshops in 2025–26, 75% designed and led by its teachers [P, 125].
   - The NYS Master Teacher Program named 188 new teachers, in a network of more than 1,900 [P, 126].
6. **How the free NY tools spread.**
   - DeltaMath began with about 100 teachers and 5,000 students in its first full year [P, 4] (a teacher's blog says 137
     accounts in 2010–11 [S, 127]). Its 2026 page claims 180,000 teachers [P, 4].
   - JMAP was built by two NYC teachers and runs on donations [P, 49, 128].
   - Neither shows an evidence tier [P, 4; U].
7. **How free tools pay for themselves.**
   - Khan is free, with paid district tiers [P, 133, 19]. CK-12 runs on philanthropy [P, 134].
   - ASSISTments is free for teachers and sells district services [P, 135]. PhET moved toward an open core [P, 136].
   - Edmodo shut down on September 22, 2022 and deleted everything [S, 129].
8. **Market norm.** 52.5% of the 40 most-used LTI tools in Instructure's data carry at least a Level IV evidence claim
   [P vendor data, 130]. Without a logic model the app is below that bar [U].

### 4.6 Where tracks disagree

- **When the graduation change starts.** Tracks 2 and 3 recalled "students entering grade 9 in fall 2027" [U]. Track
  4b found NYSED's own page: from the class of 2028, no set of Regents exams is needed to graduate, and the exams go on
  as statewide measures and toward seals [P, 119, 120]. **Use 4b**, and say "planned": the regulations are not adopted.
- **How long ERMA takes.** Track 4a: not found. Track 4b: about 3 months [P, 90]. **Use 4b**, and re-check it.
- **Parent breach notice.** NYSED's guidance says 60 days [P, 85]. One search excerpt said 14 days, with no support
  [U]. **Use 60** until a lawyer reads the current Part 121.
- **Khan's trial.** The NBER paper reports 0.06 to 0.08 SD a year, similar to Khan practice without AI [P, 23]. Khan's
  blog reports +0.06 over two years, and 0.14 for students who stayed all of year 2 (a secondary analysis) [P vendor,
  131]. The two were not reconciled. **The paper is stronger** than the vendor's summary.
- **MATHia.** Carnegie's bundled Algebra I course is "Strong" on one RAND cohort (+0.21), but its weighted effect over
  two or three studies is +0.04, and MATHia alone has no significant result [P, 43, 42]. Carnegie's own 2023 report
  claims Tier 2 for MATHia alone [U, not seen]. The rater is stronger than the vendor, but its page is about three years
  old.
- **NYC's AI rule.** One summary line says "K–8". The NYCPS page says 3-K to 8 [P, 92]. **Use the page.**
- **When JMAP started.** Its editor began collecting after his first Math A exam in January 2004; the first version came
  after the January 2005 exam [P, 48, 128]. Not a conflict.
- **Vendor pages that disagree with themselves.**
  - DeltaMath's grade range: 4–12 or 6–12 [P, 1]. Third-party price figures disagree with each other [S, 10].
  - CK-12's user counts: 218M or 150M [P].
  - Whether IXL read aloud covers high school [P, conflicting].
  - Common Sense pages for Mathspace and Photomath: one page rates each, another says "not yet rated" [P, 59].

### 4.7 What the repo shows about readiness

The skeptic red team checked these in the repo; they were checked again on 2026-12-09, and at commit e4fff63 on 2026-12-10.

- **Answers sit behind a teacher link or word, not a lock.** Since the owner's decision of December 9, the switch
  "Teacher view (shows answers)" is in the page only with `?teacher=1` in the address, or after the teacher word is typed
  in a box under "For teachers" (repo, `src/shell.html` line 204, `teacherInit` in `src/app.js` near 11317,
  `teachers.word` in `src/look-config.js`). Without one of them a toggle left on in `localStorage` is not read, so on a
  shared Chromebook it no longer stays on for the next student (repo, `src/app.js` near 11308). What is left: the word
  is in the page's code and in `README.md`, the live Artifact shows its box to anyone (repo, `docs/handoff.md`), and the
  repo says the link and the word are "not a password" (repo, `README.md`). Once on, the view still shows the answer to
  the current problem (repo, `renderTeacher` near 3207).
- **A bare answer counts as finished work.** `StepCheck.check('Solve 2x + 3 = 11', ['x = 4'])` returns ok and
  "complete"; `['x = 3']` flags line 1 (repo, run 2026-12-09). The card then shows a clean solve. Only Regents practice
  tells answer-only work apart (`workLines`, `answerOnly` in `src/tree-config.js`) (repo).
- **The engine has never been measured on real student lines.** `test/real/` holds 5 made-up examples (repo).
- **The Spanish is complete but unreviewed.** `docs/handoff.md` asks for a Spanish-speaking teacher's read "before
  students see it" (repo).
- **Other checks wait for a person.** The screen-reader checklist is unrun, and 23 rows of the Regents error-type table
  (`docs/regents-practice.md`) and the skill-map review wait for a teacher (repo).
- **One owner, a large code base.** `src/` holds 47,201 lines of JavaScript (`app.js` 11,415, `engine.js` 13,055). 670
  of 764 commits are by an AI agent. `npm test` takes about 15 minutes, and the browser tests about 15 more (repo).

---

## 5. Opportunity table

Each idea is scored from 1 to 3 on each column (3 is best):

- **Students**: help to struggling students. 3 = a primary source on a similar population (struggling high school
  Algebra 1 students) and a similar tool; 2 = a primary source on another population or tool, or a secondary source;
  1 = no direct effect, or inference only. No idea scores 3 today: no study tests an exact-engine line checker with
  struggling high school students.
- **Teachers**: value to teachers. 3 = removes a top-5 teacher pain or a gate; 2 = helps a named pain; 1 = small.
- **Rules**: fit with the six rules. 3 = safe as designed; 2 = safe if a named point holds; 1 = needs a rule changed.
- **Effort**: 3 = least (one PR or docs); 2 = two or three PRs; 1 = four or more PRs, or outside people.
- **Copy**: how hard a competitor would find it to copy. 3 = rests on the exact engine or the zero-data design;
  1 = easy to copy.

F1 to F15 are the 15 features from the codebase-fit track. E1 to E13 are the other ideas in the tracks. N1 to N6 are
ideas the skeptic red team added. The roadmap's order follows dependencies and the beachhead, not only the score.

| # | Idea | Students | Teachers | Rules | Effort | Copy | Total | Why |
|---|---|---|---|---|---|---|---|---|
| N2 | Readiness gate: a teacher-written set, false-flag and can't-read rates, a Spanish review, the screen-reader run | 2: a wrong label harms (repo research doc) [S] | 3: right answers marked wrong drive teachers away [S, 11] | 3 | 2: people | 3 | **13** | Nothing else should reach students before it (section 4.7). |
| F9 + E5 | District privacy packet, built on the district hosting the file | 1: none direct | 3 | 3 | 3 | 3 | **13** | Unlocks classrooms [P, 80, 90]. If the district hosts, the owner receives nothing [U]. |
| N3 | "Answer only" on the card | 1: none direct | 3: pain 5 | 3 | 3 | 2 | **12** | Today a copied answer shows as a solve "alone" (repo). |
| F8a | School mode: coach, photo reader and Teacher view off the student page | 1 | 3: NYC AI rules [P, 92] | 3: protects rule 2 | 3 | 2 | **12** | Answers need only `?teacher=1` or a teacher word, and neither is a lock (repo). |
| F12 | Teacher use guide, logic model, projector routine | 2: use is the bottleneck [P, 131, 132], other populations | 3 | 3 | 3 | 1 | **12** | The dose and Tier 4 [P, 106] in one step, at no cost. |
| F14 | "Check my work" as the second door | 2: 43% / 40% check with AI [P, 66], but general chatbots | 2 | 2: photos need care | 3 | 3 | **12** | Uses the engine no answer app has. Many niche students write nothing, so the session stays first. |
| N1 | Ten teacher calls before building | 1 | 3: tests every [U] pain | 3 | 3 | 1 | **11** | No ERMA and no data needed. |
| F11 | "Adult beside you" brief | 2: tutoring [S, 72, 73], people not software | 3: the beachhead | 2: never the corrected line | 2 | 2 | **11** | Makes a tutor's minutes count. |
| F1a | Card to copy and print | 2: next-day teacher review [P, 132], other population | 3 | 2: owner confirms it fits rule 4 | 2 | 2 | **11** | Per-student evidence in the teacher's own notes, made on request. |
| F4 | Print pack + paper recheck | 2: paper exam [S, 70]; later-day check [S, 137] | 3 | 2: keys never on the student's screen | 2 | 2 | **11** | Fits paper habits [P vendor, 56] and does plan item 4b with no data. |
| F15 | Three Reads + readability test | 2: [S, 77]; weak readers [S, 71] | 2 | 3 | 2 | 2 | **11** | Holds the app's own stories to rule 5. |
| E3 | One NYC teacher champion; AMTNYS 2027; MfA | 1 | 3: how DeltaMath and JMAP spread [P, 4, 49] | 3 | 2 | 2 | **11** | Teachers spread teacher tools [P, 125]. Show the tool, not results. |
| E4 | Free-forever pledge, open license, fiscal sponsor | 1 | 2: the Edmodo fear [S, 129] | 3 | 3 | 2 | **11** | Answers "what if you stop?" Decision 2. |
| F1b | Work receipt + "Read receipts" | 2: as F1a | 3 | 1: needs rule 4 reworded | 1 | 3 | **10** | Moved to decision 1. Legal footing unproven [U, LAWYER]. |
| F8b | School build with no outside hosts | 1 | 3 | 2: math.js convention | 2 | 2 | **10** | The district hosts one file. Decision 5. |
| F10 | Help comes to the slip, once, as a pilot switch | 2: 17% of mistake sessions [P, 23], middle schools, AI chat | 2 | 2: "with a nudge", not "alone"; rule 6 focus | 3 | 1 | **10** | Cheap, but the evidence is about other tools. |
| F5 | Regents credit for retakers ("Would this earn credit?") | 1: the gate is planned to go [P, 119] | 2 | 2: words; "AI never grades" [P, 92], but it is rules, not AI | 2 | 3 | **10** | No competitor was found giving a likely-credit sentence [U]. Lower while NY Inspires stands. |
| E1 | Both languages on screen at once | 1: no direct evidence [S, 76 does not apply] | 2 | 3 | 2 | 2 | **10** | Like test day with a translated edition [U]. |
| E2 | Regents-day accommodations mode | 1: [U] | 2 | 3 | 3 | 1 | **10** | Read aloud, large text, one question at a time [U]. |
| N5 | Projector routine ("Find the mistake" on the board) | 1 | 2 | 3 | 3 | 1 | **10** | No student device or data; still ask about ERMA [P, 90]. Part of F12. |
| E6 | Tier 3 study, the district holds the link | 1 | 3: CSI/TSI need it [P, 107] | 2 | 1 | 3 | **10** | 18–24 months [U]; submit by January [P, 121]. |
| E7 | Sign the NDPA with Exhibit E through a RIC | 1 | 3 | 3 | 1: an entity and a lawyer [U] | 2 | **10** | One signature, many districts [P, 93, 94]. |
| E8 | Reframe Regents practice for NY Inspires | 1 | 2 | 3 | 3 | 1 | **10** | Planned: exams stay, but stop gating graduation from the class of 2028 [P, 119]. |
| E9 | Teacher-only safety-net line | 1 | 2 | 3 | 3 | 1 | **10** | Policy is [U]; verify at NYSED first. |
| F3 | Assignment links (skill, NY code, set) | 1: students come when asked [U] | 3: eMATHinstruction's tutor reaches by link [P vendor, 53] | 2 | 2 | 1 | **9** | Sits beside JMAP and Google Classroom. |
| F7 | Page speed | 1: phones on day one [U] | 1: no host serves it yet | 3 | 3 | 1 | **9** | 6.6 s on a slow phone today (repo). Helps only where `server/index.js` serves the page. |
| F2 | Class totals by skill + "Reteach tomorrow" | 1: ASSISTments' loop used per-student reports, a different mechanism [P, 132] | 2: low for small groups | 2: small groups [P, 95]; anyone with the code can add counts (repo) | 2 | 2 | **9** | After the pilot, classes of 10 or more only. |
| F6 | More home languages | 1: [S, 76 does not apply] | 3 | 2 | 1: reviewers | 2 | **9** | Others rely on machine translation [P, 46, 157]. Decision 4. |
| F13 | Calculator reading trainer + regression checks | 1: [U] | 2 | 2 | 1 | 3 | **9** | Engine work; a teacher must check the calculator rules. |
| N6 | A university partner with an IRB | 1 | 2 | 3 | 1: outside people | 2 | **9** | Honest evidence at no cost to the owner [U]. Decision 6. |
| E10 | Teacher-only study + Tier 4 badge ($650 in 2024) | 1 | 2 | 3 | 2 | 1 | **9** | Needs no student data, but a signed FERPA letter [P, 109]. |
| E11 | Real-work collection protocol | 1 | 1 | 3 | 3 | 1 | **9** | Needed before any real work enters `test/real/` [U, from P 83, 98]. |
| E12 | Seat numbers per class code, option (c) | 1 | 3 | 1: breaks rule 4 | 2 | 1 | **8** | Legal questions of (d) without its benefits [U, 4a]. |
| E13 | Full accounts under a DPA, option (d) | 1 | 3 | 1: breaks rule 4 | 1 | 1 | **7** | Turns the app into what the platforms already are. |

Left out on purpose:

- **"One plan card".** It overlaps "What's next?" and the hint ladder.
- **A credits-first check-up.** It waits on F5.
- **The IM Algebra 1 map.** It is part of F12.

---

## 6. Roadmap

There are 13 steps, 0 to 12, in order. Each is one branch and one pull request, as CLAUDE.md asks (step 0 is calls, not
code). Sizes: S is under a day of review, M is one ordinary PR, and L would need splitting. None of these steps needs a
CLAUDE.md rule changed. Step 5 waits on decision 5. The pilot needs steps 0 to 4, 6 and 8, and step 5 if decision 5
allows it; the others help but are optional.

Every measure below can be taken without storing student data. It uses paper the teacher keeps, exit slips students
fill in from their card with no names, tallies the teacher keeps and interviews.

### Step 0. Ten teacher calls before building more (N1)

- **For a student:** nothing yet.
- **For a teacher:** a 30-minute call. The owner shows the page with no students and asks about their week, the card and
  the five teacher pains.
- **Who:** AIS, ICT and ENL teachers, tutors, a transfer-school teacher and a special education teacher. Reach them
  through Math for America [P, 125], AMTNYS sections and BOCES math coordinators [U].
- **Evidence:** the teacher pains are judgment from a track that ran no searches [U]. Use is the bottleneck [P vendor,
  131; P, 132].
- **How we will know:** notes per call with no student names; how they rank the pains; which steps they would use;
  whether they would join the pilot.
- **Depends on:** nothing. No ERMA and no student data are needed.
- **Files:** a short summary with no names in `docs/`.
- **Size:** S. Reorder steps 6 to 12 by what the teachers say.

### Step 1. A readiness gate (N2)

- **For a student:** fewer wrong flags reach them, and the Spanish has been read by a math teacher.
- **For a teacher:** two published rates: how often the app marks a right line, and how often it can't read a line.
- **What it holds:**
  - teachers write a set of realistic work, 300 lines or more, with arrows, "so", units, a missing "x =" and checks; no
    student work;
  - the owner runs it and publishes the false-flag and can't-read rates;
  - a NY bilingual math teacher reviews the Spanish before any ENL class uses it;
  - one person runs `docs/screen-reader-checklist.md`.
- **Evidence:** right answers marked wrong is a common complaint [S, 11]; `test/real/` holds 5 made-up examples, the
  Spanish is unreviewed and the checklist is unrun (repo, section 4.7).
- **How we will know:** the two rates, against targets the owner sets before the pilot.
- **Depends on:** step 0, for the teachers.
- **Files:** a teacher-written set beside `test/real/` (its README's privacy rules still apply); `test/real/run.js`
  (the rates in `REPORT.md`); Spanish fixes in `src/strings.js` and `data/skills-es.json`.
- **Size:** M, plus people. Until it is done, call the Spanish "complete, not yet reviewed".

### Step 2. School mode: the AI coach, the photo reader and the Teacher view stay off (F8a)

- **For a student:** the engine, built-in hints, pictures and examples work as now. There is no photo button, and one
  line says the coach is off. There is no "Teacher view (shows answers)" switch and no
  "Teacher word" box, whatever the address says (today a student can reach the switch with either one). The tutor view
  stays, without its unlock: it shows no answers, and the adult with a small group needs it.
- **For a teacher:** a mode they can promise their privacy officer. It meets NYC's 2026–27 AI rule [P, 92], and answers stay off
  even for a student who adds `?teacher=1` or knows the teacher word. (Since December 9 the plain page no longer turns a
  stored Teacher view on for the next student on a shared Chromebook; only the link or the word does: section 4.7.)
- **How it is set:** by the host (a server switch or the school build), never by a link a student can edit [U].
- **Already done (repo, December 9):** the Teacher view's switch is in the page only with `?teacher=1` in the address,
  or after the teacher word (`teachers.word` in `src/look-config.js`) is typed under "For teachers", for that visit.
  Without one of them a stored toggle is not read, so the plain page on a shared Chromebook no longer turns answers on
  for the next student. Neither is a lock: anyone can add `?teacher=1`, and the word is in the page's code and the
  README. Left for this step: school mode takes away the switch and the word box whatever the address says, and turns
  off the coach and the photo reader.
- **Evidence:**
  - NYC bars student-facing generative AI in 3-K to 8 and limits high schools to five approved programs [P, 92].
  - The coach has never been quality-checked (repo).
  - A photo with a child's face is personal information under COPPA, for children under 13 [P, 141].
  - The Teacher view shows answers. Since December 9 it needs `?teacher=1` or the teacher word, which a student
    can find; it is hidden, not locked (repo, section 4.7).
- **How we will know:** a browser check in school mode: no request to `/api/coach`, no Teacher view switch, no answer
  anywhere on the page. In the pilot, the teacher confirms the line on screen.
- **Depends on:** nothing.
- **Files:**
  - `src/app.js`: `AI` (near 277), `serverStatus` (near 261), `transcribePrompt` (3661 / 3685), `ownReadPhoto` (near
    9632), `renderTeacher` (near 3207), the teacher switch (`TEACHER_LINK` near 77, `teacherInit` near 11317),
    `tree-tutor` (near 10739).
  - `src/shell.html` (lines 204–212: the switch and the teacher word box), `src/look-config.js` (`teachers.word`),
    `server/index.js` (`apiKey`, near 66).
  - `test/e2e.js`, `test/server.js`, and the screen-reader snapshots in `test/aria/` if they change (re-recorded on
    purpose).
- **Size:** M.
- **Not in this step:** putting math.js and the fonts inside the page (step 5, decision 5).

### Step 3. "Answer only" on the card (N3)

- **For a student:** the card says how many lines of work they wrote. A solve with fewer than two work lines shows
  "answer only", never "alone".
- **For a teacher:** a copied answer no longer looks like work done alone.
- **Evidence:** a bare answer counts as finished work (repo, section 4.7). Regents practice already tells answer-only
  work apart (repo). Answer apps solve a photographed problem [P, 165, 167, 170].
- **How we will know:** a browser check; in the pilot, the count of "answer only" on exit slips, and the interview.
- **Depends on:** nothing. Whether answer-only solves count toward a skill being done is decision 5 (a config, not a
  rule).
- **Files:** `src/progress.js` (`handoff()` near 425, `shortCard` near 511); `src/app.js` (`hoCard` near 6772, the
  solve's kind line in `celebrateSolve`); `src/tree-config.js` (a work-lines number, like `regents.credit.workLines`);
  `src/strings.js`; `test/progress.js`; `test/e2e.js` (handoff).
- **Size:** S to M.

### Step 4. A privacy packet built on the district hosting the file (F9 + E5)

- **For a student:** nothing changes on screen.
- **For a teacher:** a folder for the principal, the privacy officer and the director of technology:
  - the first ask: the district hosts the single file itself, with no class-totals server, so the owner receives
    nothing [U, from P 80, 82]; if the owner hosts (GitHub Pages, as the README suggests), name the host and its logs;
  - what leaves the device, with the AI on and off, including the font and CDN hosts until step 5;
  - a data-flow picture and the draft supplemental information;
  - a short NIST CSF self-check;
  - a "no PII" determination the district can sign [P, 80];
  - the "who says yes" table and the questions a principal and a privacy officer ask, with answers (section 7);
  - the web-filter and Chromebook allowlist request;
  - an incident plan and a named backup maintainer (decision 5);
  - a one-page ERMA path for NYC.

  Bring `docs/privacy/privacy-review.md` up to date as well: the font and CDN hosts, the COPPA dates, the Child Data
  Protection Act, the AI-companion law and ERMA.
- **Evidence:**
  - The district makes the "no PII" call [P, 80]. NYC reviews all tools, free ones too [P, 90].
  - Papers are posted for most school tools checked [P, 9, 17, 34, 37, 57].
  - A privacy officer asked to sign for a one-person project with no entity, insurance or breach contact will likely
    send it down the standard NDPA path, which needs an entity [U]. Hosting by the district avoids that.
  - The review misses the outside hosts [P, 101, 102; repo].
- **How we will know:** how many privacy officers or principals reply, the days to a yes or no, whether one signs, and
  what they ask (notes only).
- **Depends on:** steps 2 and 3, which it describes. A lawyer should read it before a district signs (a cost for the
  owner).
- **Files:** `docs/privacy/privacy-review.md`, a new `docs/privacy/district-packet.md`, and the existing agreement
  template in `docs/privacy/`.
- **Size:** S (docs).

### Step 5. A school build the district can host (F8b). Waits on decision 5.

- **For a student:** the same as school mode, and the page talks only to its own host.
- **For a teacher:** one file the district hosts, with no Google Fonts or jsDelivr, and one line on the allowlist.
- **Evidence:** each font and math.js load sends the IP address to those hosts [P, 101, 102].
- **How we will know:** a browser check that lists every host the page contacts.
- **Depends on:** decision 5 and step 2.
- **Files:** `build.js`, `src/shell.html` (the font links and the math.js line), `test/build.js`, `test/size.js` (a
  budget for the school file, about 3.7 MB [U, codebase-fit]).
- **Size:** M.

### Step 6. "Today's session" stays the front door; "Check my work" is the second (F14)

- **For a student:** "Today's session" is already the one start button (repo, `src/session.js` `primary()`). Beside it,
  "Check my work": they type or paste the problem and the lines already on paper, and the engine points to the first
  line to look at. A photo works only if the host turned the AI on. Then the photo button says "Cover your name", and
  the student draws a box around the work on the device before it is sent.
- **For a teacher:** a homework routine: "Fix it until no line is marked, then show me the card." With step 3, a copied
  answer shows as "answer only".
- **Evidence:**
  - Many struggling students leave blanks (teacher pain 2 [U]), so the session comes first.
  - Among teens who use AI, 43% check a finished answer with it and 40% get feedback on their own work [P, 66]. Those
    are general chatbots, which school mode turns off.
  - A hint-only tutor avoided the harm of an answer-giving one [P, 68].
  - Photomath leaves the comparing to the student [P, 58].
- **How we will know:** exit slips (how many homework checks, how many "answer only") and the teacher interview: did
  homework come back with a card?
- **Depends on:** steps 2 and 3.
- **Files:** `src/app.js` (`useCustom` near 866, `renderOwnBox` near 9562, `onLinePaste` near 1121, `ownReadPhoto` and
  the `transcribe` task), new keys in `src/strings.js`, `test/e2e.js`.
- **Size:** S to M; the photo box is a second PR.

### Step 7. The "adult beside you" brief (F11)

- **For a student:** nothing changes.
- **For the adult:** in the tutor view, for the line that is flagged now: the slip's name, the one question to ask, and
  the move to model with other numbers. Never the corrected line or the answer.
- **Evidence:** tutoring works [S, 72, 73]; it is the adult's time, not the software, that helps. The adult with a small
  group is the beachhead.
- **How we will know:** the interview: did it change what the adult said?
- **Depends on:** step 2 (the tutor view stays in school mode).
- **Files:** `src/app.js` (`renderTutorMistakes` near 11049, `HO_MOVES` near 6628), `src/steps.js` `plan()`,
  `src/examples.js` `pick()`, the catalog in `src/problems.js`, `data/moves.json`.
- **Size:** M (1–2 PRs).

### Step 8. A teacher use guide, a one-page logic model and a projector routine (F12, N5; docs)

- **For a student:** more likely to get the dose.
- **For a teacher:**
  - routines: a small-group session, an AIS station, a tutor's session guide and a homework check with the card;
  - a projector routine: "Find the mistake" and "Which move comes first?" on the board, with no student device;
  - the dose: "Today's session" at least twice a week for 10 weeks;
  - what the app never does, and that the card is self-reported and unsupervised, so it is not IEP evidence by itself;
  - a map from Illustrative Mathematics Algebra 1 units to the app's skills.
- **Evidence:**
  - A logic model informed by research, with a plan to examine effects, meets Tier 4 [P, 106]. A free template exists
    [P, 139].
  - Evidence for ESSA needs at least 10 weeks [P, 108].
  - Use is the bottleneck [P vendor, 131; P, 132].
  - IM ran in 420 NYC high schools in 2024 [P, 122].
  - Double dose helps [S, 71].
- **How we will know:** in the pilot, sessions held against sessions planned (teacher tally), and whether each adult
  could start within one planning period (interview).
- **Depends on:** steps 2, 3, 6 and 7, which the guide describes.
- **Files:** `docs/for-teachers.md`, a new `docs/logic-model.md`, a new `docs/im-algebra1-map.md`.
- **Size:** S (docs).

### Step 9. Copy and print the card (groundwork G1 and G4; F1a; F4 part 1)

- **For a student:** "Show your teacher" gains "Copy" and "Print". Nothing is kept. The copied text carries the
  work-line count and "answer only".
- **For a teacher:** plain text for IEP notes, AIS logs or a tutor's note, and a clean print view.
- **Rule 4:** the owner confirms in decision 1 that a card the student copies or prints on request fits rule 4, as the
  save code does.
- **Evidence:**
  - Teacher pains 6 and 7 [U].
  - Paper-first teaching [P vendor, 56; S, 69].
  - Tutoring works best tied to the class [S, 72].
- **How we will know:** the teacher tallies the cards received per week, and says in the interview whether they used
  them in IEP or AIS notes.
- **Depends on:** G1, moving the teacher words out of `src/app.js`; step 3.
- **Files:**
  - `src/app.js`: `hoCard` (6789), `hoShortList` (6759), the group-sheet line (6823–24), the copy helper `saveCodeRow`
    (6326; since December 9 the save-code box and "Save my progress" share it), and `HO_MOVES` / `HO_REASONS` /
    `HO_FLAGS` (near 6645), which move to `src/tree-config.js`.
  - `src/progress.js` (`handoff()` 425, `shortCard` 511).
  - A print block in `src/style.css` that uses only tokens (`test/tokens.js`).
  - `test/e2e.js` (handoff).
- **Size:** M.

### Step 10. A paper recheck sheet (F4, part 2)

- **For a student:** "Print my recheck" gives 2 or 3 fresh problems from the skills done today, to do on paper another
  day. There is no answer on the student's sheet.
- **For a teacher:** the later-day check (research plan item 4b) on paper. The key prints only on the teacher's own
  device, from a page that is not in school mode; never on the student's page.
- **Evidence:**
  - Mastery needs a later check [S, 137, research doc].
  - The exam is on paper [S, 70].
  - Next-day teacher review was part of ASSISTments' result [P, 132].
- **How we will know:** the teacher grades the sheets and keeps class-level counts (how many right per problem). No
  names go anywhere new.
- **Depends on:** step 9.
- **Files:** `src/review.js` (`pick()`), `src/find.js` (`fresh()`), `data/warmups.json`, `src/visuals.js` (the paper
  grid), `src/style.css` (print), new `pr-` keys in `src/strings.js`.
- **Size:** M.
- **Rule 2 point:** the key never reaches the student's screen.
- **Rule 6 point:** the sheet has a large-print option.

### Step 11. Links that open a skill, a NY standard or a short set (groundwork G3; F3 part 1)

- **For a student:** a link from the adult opens straight to the skill or the set, with no sign-in.
- **For a teacher:** a link to post in Google Classroom next to a JMAP worksheet, by NY code. NY's Next Generation code
  is AI-A.REI.3 (the repo stores A.REI.3); JMAP writes A.REI.B.3 [P, 191; repo].
- **Evidence:**
  - eMATHinstruction's tutor reaches students by a link with "no roster uploads" [P vendor, 53]. JumblED uses a class
    code or Google Classroom [P, 50].
  - Students come when the teacher asks [U, 1b].
- **How we will know:** the teacher interview and the exit slips.
- **Depends on:** a teacher checking the NY-code map, because JMAP's codes and the NY codes need a hand-made match [U].
- **Files:**
  - `src/tree-explorer.js` (`parseHash`, near 668).
  - `src/app.js`: `startLang()` (67), `initClasses()` (507–513), `treeHash` / `tree.start` (near 10692–10760),
    `bankTopic()` (595), `ssTarget()` (8125).
  - `src/session.js` (`target()`), `data/nys-algebra1-standards.json`, new `as-` keys.
- **Size:** M. The teacher's link builder is a later PR.
- **Limit:** class links do not work in the Claude Artifact copy (repo).

### Step 12. The first hint comes to the slip, once, as a pilot switch (F10)

- **For a student:** when the switch is on, after a second flagged check on the same line with no help asked, hint 1 (a
  question) opens by itself. It comes once per line and only at rung 1. It never opens on "Today's session"'s last
  question, the path's "On your own" or Regents practice. It must not move the focus mid-line or interrupt a screen
  reader (rule 6).
- **For a teacher:** the card shows a solve after an auto-opened hint as "with a nudge", not "alone". Today an opened
  hint is not help (`autoHelpCounts: false`, repo).
- **Evidence:**
  - The median student asked the AI in 17% of sessions with a mistake, in Tennessee middle schools, with AI chat [P,
    23].
  - Hint abuse is real [S, 138], which is why it comes once and only at rung 1.
  - Hint 1 waiting behind "I'd like a hint" was a deliberate choice (V3, V4; repo).
- **How we will know:** the switch is on in some pilot classes and off in others, chosen before week 1; exit-slip
  tallies of "alone", "with a nudge" and "with help"; the teacher's tally of students seen stuck with no help.
- **Depends on:** step 3 (the card's labels).
- **Files:**
  - `src/steps-config.js` (`tries`).
  - `src/app.js`: near line 3097, `lookAskHint` (1414), `requestHint` (2343), `noteHelp` (5256).
  - `src/tree-config.js` (`autoHelpCounts`, line 34).
  - `test/e2e.js`: many checks assume hint 1 waits.
- **Size:** S to M. The default stays off (decision 5).

### After the pilot (in this order, and only what the pilot shows adults want)

1. **Class totals by skill** (groundwork G2; F2 part 1), for classes of 10 or more: problem names and skills on the
   dashboard, a daily cap per code that the teacher sets, a flag on spikes, a weekly view by default and weekly storage
   for low-volume codes. No class codes for tutor groups or groups under about 10, because the server counts problems,
   not students. It needs a hosted class server (the owner's cost). Files: `build.js` (line 113), `src/teacher.js`,
   `src/teacher.css`, `server/classes.js`, and a size test for the teacher page.
2. **"Reteach tomorrow"** (F2 part 2). ASSISTments' next-day loop used per-student reports [P, 132], which this would
   not have, so treat it as untested.
3. **Faster repeat visits** (F7 part a), once `server/index.js` serves the page somewhere (the `no-cache` header near
   line 214). About 1 s for a repeat visit is an estimate [U].
4. **"Would this earn credit?"** on "My own problem" (F5): 2 PRs. Opening Regents practice before 8 skills is decision
   5, and both matter only while the Regents gates graduation for the students in front of us.
5. **The teacher's link builder** (F3, the rest): 1–2 PRs.
6. **Pack the words** (F7, part b), then math words and move names in more languages (F6): 2 PRs, then 1 per language.
   This needs reviewers and decision 4.
7. **Three Reads and a readability test** for the app's own stories (F15): 2 PRs.
8. **A calculator reading trainer and regression checks** (F13): 3–4 PRs, with a teacher checking the rules.

**Moved to decision 1, because they need rule 4 reworded:** the work receipt and "Read receipts" (F1b, formerly steps 12
and 13).

---

## 7. A 6-week feasibility pilot an owner with no budget can run in 2 to 4 NY settings

This builds on the four-week pilot in `docs/ALGEBRA1_RESEARCH_AND_RECOMMENDATIONS.md` (repo). It keeps that design:

- Forms A and B, given in counterbalanced order;
- a control skill that is not practiced;
- a staggered start;
- a delayed check at least 7 days after the last practice;
- success criteria written before week 1.

It is a **feasibility pilot**: does the dose happen, do adults use the card, does the engine hold up on real work, and
does nothing leak. It **cannot establish causal impact**. A few groups, no random assignment and adults who chose to
join all compete with the app as explanations. It runs with the **AI coach off** (school mode, roadmap step 2), after
the readiness gate (step 1).

### When

- **In NYC: fall 2027**, September to early December, before the January Regents. File ERMA by March 2027, since a
  review takes about 3 months [P, 90] and only "Completed" tools may be used.
- **Outside NYC, or with a tutoring partner: spring 2027**, before May, once the readiness gate is passed.
- **Avoid April to June** in NYC: spring recess, AP exams and Regents review, when teachers switch to released exams
  [U].

### Who takes part

- **2 to 4 adults who volunteer**, from the beachhead: an AIS period, a tutor's group, a small ICT or ENL group (ENL
  only after the Spanish review), or a transfer-school class. Each runs the app as normal classwork.
- **The owner** answers questions and fixes bugs. The owner never sees student work or names.
- **No student is asked for anything** beyond normal classwork.
- **No class totals** in the pilot: the groups are small, and a small group's counts can point to one student [P, 95].

### Who says yes

| Role | What they need | The page for them |
|---|---|---|
| Assistant principal for math or department chair | Fit with the curriculum (NYC Solves), the class time it takes | The use guide and the IM map (step 8) |
| AIS coordinator | Which students, and when | The use guide's AIS routine |
| Principal (in NYC, or a superintendent or the school's contact) | ERMA "Completed" [P, 90, 91]; who the vendor is; no class time in May | The one-page ERMA path; the packet's summary |
| Privacy officer | Who receives what; a security plan; a breach contact | The packet (step 4) |
| Director of technology | The web filter and the Chromebook allowlist | The allowlist request |
| BOCES (outside NYC) | A service path and the NDPA | The packet; decision 5's entity |

Except for the principal's row, this table is our reading [U].

**What they will ask** (answers go in the packet):

- **A principal:** "Is ERMA Completed? Who is the vendor? Will it take class time in May? Does it fit NYC Solves?"
- **A privacy officer:** "Who receives what: you, the host, Google Fonts, jsDelivr? IP addresses with times and class
  codes? Your security plan, entity and breach contact? Does the student page show answers? Do teachers name class
  codes after students?"

### What needs a school's permission first

1. **The district's privacy decision.**
   - Either a "no PII" determination by the privacy officer [P, 80], or a signed agreement.
   - In NYC, a principal, superintendent or the school's contact files an ERMA request [P, 91]. Only a tool marked
     "Completed" may be used [P, 90].
   - Outside NYC, ask the district's privacy officer or the BOCES.
2. **The principal's approval** of the classroom use.
3. **Whether it is research: decision 6, decided before anyone is asked.**
   - (a) No research: the teachers' own review of their teaching, kept inside the school. No AMTNYS results and no
     badge.
   - (b) A teacher-only study: interviews about the teachers' own use. Ask the district whether it still needs research
     review [U].
   - (c) A university partner whose IRB covers it. In NYC, research review needs the IRB first, takes 2 to 3 months at
     minimum, and is submitted by the January before the school year [P, 121].
   - Don't promise results at AMTNYS from a pilot that was not approved as research.
4. **No student work leaves the classroom.** Nothing enters `test/real/` without the district's written permission
   [U, from P 83, 98].
5. **Hosting.** The pilot needs a static host: the district's own (step 4's first ask) or a free one such as GitHub
   Pages, named in the packet with its logs. Thirty students on managed Chromebooks can't easily open a local HTML file,
   and the Claude Artifact copy needs accounts minors can't hold [U].

### Teacher time

About 8 to 12 unpaid hours per teacher: setup, paper forms, grading, tallies, agreement checks, three interviews and a
write-up [U, estimate]. In NYC, extra work is usually paid per session [U]. So the measures below use what is already
classwork, and a stipend comes only from a grant (decision 2). The Tools Competition's current cycle is closed to the
owner [P, 116].

### Week by week

| Week | What happens | Measures |
|---|---|---|
| Before week 1 | The readiness gate is passed (step 1). Permissions. A 30-minute setup per adult with the use guide (step 8). Each adult writes the success criteria, with false-flag and can't-read targets, picks the control skill and decides whether the hint switch is on (step 12). Print Forms A and B and the exit slips. Split the settings into two groups for the staggered start. | Success criteria on paper, dated |
| 1 | **Baseline on paper** (20 minutes): Form A or B, made of released-style Regents items on 2–3 practiced skills plus the control skill. Teachers may draw on JMAP's sorted released questions [P, 48]; the app never copies them. **Group 1 starts**: "Today's session" twice a week, and "Check my work" on homework. Group 2 teaches as usual. First interview (20 minutes). | Teacher grades by the Rating Guide's rules; class-level counts only (full, partial or no credit per item), reported as description |
| 2 | Group 1 continues. After each session, each student fills in a one-line exit slip from their card, with no name: solved alone, with a nudge, with help, answer only, a mistake that came twice. The teacher keeps two tallies: "the app marked a line that was right" and "the app couldn't read a line". Group 2 takes a short second baseline. | Exit-slip counts; the two tallies; sessions held against planned |
| 3 | **Group 2 starts.** Both groups practice. The first agreement check: the teacher copies 10 flagged lines by hand from what students show (or writes 10 of their own), labels them, then compares with the app's label. Mid-point interview. | Agreement count out of 10; the two tallies; sessions held |
| 4 | Both groups practice. Use the paper recheck sheet (step 10). | Recheck sheet results (counts) |
| 5 | Practice ends early in the week. **Final paper task**: the other form, new items of the same kind, never seen in the app. Second agreement check. | Same grading and counts as week 1 |
| 6 | **Delayed check**, at least 7 days after the last practice: a short Form C, one transfer item and the control skill again. Exit interview. Each adult writes one "keep, change, add" page. | Retention, transfer and control-skill counts; interview notes |

### What is measured, and how no student data is stored

- **Paper tasks:** graded by the teacher as ordinary classwork. The pilot uses only counts per group per item, never
  names or copies of work, and reports them as description only.
- **Exit slips:** the student copies the card's counts onto a slip with no name. The app keeps nothing (rule 4).
- **The two tallies:** lines marked that were right, and lines the app couldn't read.
- **Dose:** sessions held against sessions planned, tallied by the teacher.
- **Agreement:** the teacher's label against the app's label for 10 flagged lines, twice, on paper.
- **Interviews:** 20 minutes with each adult in weeks 1, 3 and 6, using track 2's questions. Notes hold no student
  names.

### What counts as success or failure

These are proposals. Each adult fixes the numbers in writing before week 1.

**Success**, all of these:

1. The dose happens: two sessions a week in at least 3 of the 4 practice weeks in most settings.
2. Each adult names at least one concrete use of the card (an IEP note, a reteach, a tutor's plan).
3. The false-flag and can't-read rates stay under the numbers set before week 1.
4. Teachers agree with the app's label on most flagged lines; the number is set before week 1.
5. Nothing is sent beyond what the packet says, and no privacy issue comes up.

The paper forms are not a success test. If the counts on practiced skills improve more than on the control skill, and
group 2 improves after it starts and not before, that is "consistent with the app helping", no more.

**Failure signals**, any one of these:

- Sessions don't happen. Use is the bottleneck [P vendor, 131; P, 132].
- Adults stop using the card by week 3.
- The false-flag or can't-read rate is over its target, or agreement on labels is low.
- Many solves are "answer only", or adults report students treating it as an answer app or feeling worse after using it.

---

## 8. Owner decisions

Each decision gives options, trade-offs and a recommendation. **None is decided here.** Anything that would change a
CLAUDE.md rule is here and not in the roadmap.

### Decision 1. Teacher data (the four options from track 4a)

| Option | What the teacher gets | Trade-offs | Rule 4 |
|---|---|---|---|
| (a) Zero data, as now | The card on screen; class totals by code (counts, 30 days) | Shortest path to a classroom. Little per-student evidence, so teachers may drift to tools that collect much more [U]. A class of one or two can point to a student [P, 95]. Anyone with the code can add counts (repo). | Fits |
| (a+) The card copied or printed on request (roadmap step 9) | Per-student text the teacher keeps | Like the save code, a code or text shown and copied only on request; the app stores and sends nothing. The teacher holds a per-student record outside the app. | Fits as written, if the owner agrees it is like the save code |
| (b) A receipt the student holds, with "Read receipts" | Per-student evidence in the teacher's own LMS, decoded in the teacher's browser | Arguably no agreement with the owner, because the owner never *receives* it [P, 82, 80]; **unproven in law, LAWYER**. That the LMS agreement covers the pasted text was shown only for Google Workspace for Education [P, 140, 187], not for other LMSs or NYC's own agreement [U]. Anyone who reads the code can forge a receipt [U]. A teacher may read help counts as a grade [U]. If the reader is served from the owner's host, "nothing reaches the vendor" rests on code the vendor can change. | **Needs rule 4 reworded**: rule 4 bars per-student records and tracking, and a receipt is made to sit under a named student, week after week |
| (c) Seat numbers per class code | Per-seat views over time | A per-student record on a server. Seats can be spoofed or mixed up, and small classes can be re-identified [U]. It may still need a DPA [U]. | **Breaks rule 4** |
| (d) Full accounts under a DPA | Everything the platforms have | Needs an entity, a DPA with each district, a security plan and insurance. A breach can cost the greater of $5,000 or $10 per person, up to a cap, and other violations up to $10,000 each [P, 83, 186]. The app becomes what the platforms already are. | **Breaks rule 4** |

**Recommendation:** (a) now, and confirm that (a+) fits rule 4 as written. Add (b) only after a lawyer reads the design
and rule 4 is reworded, for example: "the app can show a code the student chooses to hand over; the app never stores,
sends or reads it back". Then ship the reader only as a file the district hosts. Do not choose (c) or (d) without first
rewriting rule 4, and this report does not recommend that now.

### Decision 2. Free forever, or a paid district tier

| Option | Trade-offs |
|---|---|
| Free forever, donations only (like JMAP, CK-12) [P, 49, 134] | Teachers trust it and it spreads with no purchase order [P, 4, 49]. It depends on the owner's time, and districts ask "what if you stop?" (Edmodo [S, 129]). |
| A free student tool, plus grant-funded or paid district services (like ASSISTments, Illustrative Mathematics) [P, 135] | Services are things like hosting the class server, a signed NDPA, workshops and help with a district-run study. It keeps rule 4, but likely needs a fiscal sponsor or nonprofit to take grants [U]. |
| A paid district tier (like Khan's districts, IXL) [P, 19, 28] | It brings revenue for studies and support. It pulls toward rosters and per-student reports, which needs decision 1 (d). IES SBIR money needs a for-profit [P, 114], and from FY2027 agencies cap proposals per company [P, 113]. |

**Also decide:** whether pilot teachers get a stipend, and from what money (section 7).

**Recommendation:** the middle option. Add a written free-forever pledge for the student tool, an open license so the
single file outlives the owner, and a fiscal sponsor. Apply to NewSchools' 2027 math call first [P, 117]. Look for NSF
STEM K-12 through a university partner [P, 115; U]. The Tools Competition's current cycle is closed to the owner
[P, 116], and Overdeck funds birth to grade 8 only [P, 190]. Pay pilot stipends from the first grant; until then the
pilot measures only classwork. An open license alone won't make a fork likely, given one owner and 47,201 lines of code
(repo); a named backup maintainer matters more (decision 5).

### Decision 3. New York only, or other states' Algebra 1 exams

| Option | Trade-offs |
|---|---|
| NY only, anchored on passing the course | The NY standards, Spanish, the 2-d packet and the Regents items are NY assets (repo; P, 80). It is a small, clear market where teachers know each other [P, 124, 125]. The Regents is planned to stop gating graduation from the class of 2028, but it goes on [P, 119]. |
| NY first, other end-of-course exams later | The engine and the skill map are general (repo). Other states' exams, formats and privacy laws were **not researched**: not found. |
| General Algebra 1, no exam | Widest reach, but it meets Khan, IXL and DeltaMath head-on (section 2). |

**A scenario to plan for: the regulation passes in 2027** (the plan: [P, 119, 120]). Then, from the 2027–28 school
year, almost every student in school is in the class of 2028 or later and no longer needs to pass Algebra I to
graduate, and the retake segment shrinks [U]. F5 ("Would this earn
credit?") and opening Regents practice for retakers lose most of their value. The course grade, credit recovery, seals
and the school's results remain [U]. E8 reframes the teacher-facing words.

**Recommendation:** NY first, anchored on passing the course, with the engine kept exam-neutral. Look again after the
February 2027 Board discussion and after the pilot.

### Decision 4. Which more languages

- **What is known:**
  - NY gives the Algebra I Regents in translated editions. The list (Arabic, Bengali, Chinese (Traditional), Haitian
    Creole, Korean, Russian, Spanish) is from memory and **not confirmed** [U].
  - JMAP's archives confirm older translated exams in Spanish, Chinese, Haitian Creole, Korean and Russian [P, 52].
  - No study backs showing two languages or translated glossaries; the vocabulary guide rates teaching vocabulary [S,
    76].
- **The options:**
  - (a) the 46 math words and the move names in one or two more languages;
  - (b) English and Spanish side by side;
  - (c) a whole page per language, about 60 KB packed each and 3–4 PRs (codebase-fit);
  - (d) Regents stories.
- **The trade-offs:**
  - Every language needs a math teacher who speaks it to review it (rule 5). The Spanish has not had that review yet
    (repo).
  - A missing device voice turns Read aloud off for that language [U].
  - The page is already over its size target (repo).

**Recommendation:** first get the Spanish reviewed (roadmap step 1). Then confirm NYSED's list, ask the pilot's ENL
teachers which languages their students need, and start with the first one that has a reviewer. Do (b) for Spanish
before any new language.

### Decision 5. Rules, conventions and hosting

| Item | Options | Trade-offs | Recommendation |
|---|---|---|---|
| Where the student page lives | The district's own host; the owner's static host (GitHub Pages, as the README suggests); the coach server | If the district hosts, the owner receives nothing [U, from P 80, 82]. If the owner hosts, the packet must name the host and its logs. The coach server costs money and needs the owner to run it. | The district's host first; GitHub Pages for a tutoring partner |
| math.js inside the page for a school build (the convention: one file plus the pinned math.js script) | Keep as is; a separate school build with math.js and the fonts inside; serve math.js from the page's own host | The IP-address question [P, 101, 102] goes away. The school file grows by about 635 KB raw, to about 3.7 MB [U, codebase-fit]. The pin lives in three places (repo). | A separate school build (roadmap step 5), leaving the default page as it is |
| The fonts from Google (a design choice, not a rule) | Keep; self-host; system fonts in school mode | Same IP question; font licenses not checked [U] | Decide with the item above |
| Answer-only solves and the done rule (a config, not a rule) | Count as now; count as help; don't count | Today a bare answer counts as a solve toward done (repo, `progressCheck` in `src/app.js`). Not counting it may slow a student who works in their head [U]. | Don't count toward done; show "answer only" (roadmap step 3) |
| The auto-opened hint (roadmap step 12) | Off by default; on by default | It reverses a deliberate choice, on evidence from AI chat in middle schools [P, 23]. | Off by default; try it in the pilot |
| The 8-skill gate on Regents practice (`regents.minDone`, a config, not a rule) | Keep; open for students who say they are retaking; a short mixed set first | Retake teachers meet a "wrong door" today [U, track 2]. Opening early shows credit before the skills. The gate is planned to go [P, 119]. | Keep for now; open for retakers only while the Regents gates their graduation, after the pilot asks retake teachers |
| The AI coach | Keep optional; off in school mode; retire | Never quality-checked; a real run of `scripts/coach-eval.js` needs a paid key (repo). NYC limits it [P, 92]. Coverage under the AI-companion law is open (LAWYER). | Off in school mode (step 2). Run the quality check before any school turns it on. |
| A maintenance rule in CLAUDE.md | None; "each new step hides or removes something in school mode"; school mode as the session, the checker, hints and the card only | One owner, 47,201 lines of JavaScript, 670 of 764 commits by an AI agent (repo). A dozen modes for a struggling student to find a way through. | Adopt it, name a backup maintainer, and put an incident plan in the packet |
| Rule 4, the receipt | Confirm the receipt fits as written; or reword rule 4 to name it | See decision 1 (b): the skeptic red team found it needs rewording | Reword only if (b) is chosen and a lawyer agrees |
| Rule 4, seats or accounts | See decision 1 (c), (d) | See decision 1 | Not now |
| A legal entity or fiscal sponsor | None; a fiscal sponsor; a nonprofit; a company | Likely needed to sign an NDPA, take most grants or hold insurance [U]; IES SBIR needs a for-profit [P, 114] | A fiscal sponsor first |
| Regents framing after NY Inspires (words only) | Keep "Regents practice"; frame as course grades and seals | The exam goes on, but is planned to stop gating graduation from the class of 2028 [P, 119] | Reframe the teacher-facing words; keep the student feature |

### Decision 6. The research path (new)

| Option | What it gives | Trade-offs |
|---|---|---|
| (a) No research | The teachers' own review of their teaching, kept inside the school | Fastest. No published results, no AMTNYS results, no badge. |
| (b) A teacher-only study | Interviews about the teachers' own use; maybe Digital Promise's badge later | Needs no student data [P, 109], but the badge needs a signed FERPA letter [P, 109]. Whether the district calls it research is open [U]. |
| (c) A university partner with an IRB (for example CUNY, Teachers College or NYU [U]) | Honest evidence at no cost to the owner; a path to Tier 3 | In NYC, submit by the January before the school year [P, 121]: January 2027 for a fall 2027 study is too soon, so January 2028 for 2028–29. |

**Recommendation:** run the 2027 pilot as (a) or (b), whichever the district agrees is not research. Start talking to a
university partner now for (c) in 2028–29.

---

## 9. What the red team changed

Three red teams reviewed this report on 2026-12-09: two fact-checkers (products and the Regents; law, evidence and
funding) and a skeptic. Each change is one line.

**The niche and page 1**

- The niche narrowed to the adult with one to eight students; class-of-30 features wait for the pilot (skeptic 1.3).
- Two jobs, ranked: "get me started" first, "check my lines" second (skeptic 1.1).
- The niche is anchored on passing the course, not the Regents graduation gate (skeptic 1.2).
- Page 1 says use will be adult-driven and that the app is not ready for real students yet (skeptic 1.5, 4.5).
- The top 5 moves were rewritten; decision 6 (research path) was added.

**The roadmap**

- Step 0, ten teacher calls, comes first (skeptic 4.4).
- Step 1, a readiness gate with a false-flag rate, a Spanish review and the screen-reader run (skeptic 4.5).
- School mode now also takes the Teacher view off the student page (skeptic 3.1). Since then the owner has made its
  switch show only with `?teacher=1` or a teacher word typed under "For teachers" (a stored toggle is not read
  without one). The word is in the page's code, so school mode still takes the switch out (repo).
- Step 3, "answer only" on the card, is new (skeptic 1.5).
- The packet's first ask is that the district hosts the file; it adds the who-says-yes table, the allowlist request, the
  principal's and privacy officer's questions and an incident plan (skeptic 2.2, 1.4, 5.5, 4.3).
- The school build moved from "after step 13" to step 5 (skeptic 2.2).
- "Today's session" stays the front door and "Check my work" became the second; photos get "Cover your name" and a box
  drawn on the device (skeptic 1.1, 3.4).
- The adult's brief moved from "after step 13" to step 7 (skeptic 1.3).
- The use guide gained a projector routine and says the card is self-reported (skeptic 4.6, 3.2).
- The auto-opened hint became a pilot switch, shown as "with a nudge" (skeptic 2.3).
- Faster repeat visits left "do first" and moved after the pilot (skeptic 2.1).
- Class totals and "Reteach tomorrow" moved after the pilot, for classes of 10 or more, with a cap, a spike flag and a
  weekly view (skeptic 2.4, 3.3).
- The work receipt and "Read receipts" left the roadmap for decision 1, as a rule 4 change (skeptic 3.2).
- "Would this earn credit?" moved down, under the NY Inspires scenario (skeptic 1.2).

**The scoring**

- A Students score of 3 now needs a study on a similar population and tool; every row was rescored (skeptic 2.7).
- Six ideas were added (N1 to N6), and E5 was merged into the packet.

**The pilot**

- It is a feasibility pilot, with success criteria about dose, use, error rates and privacy (skeptic 5.4).
- NYC moves to fall 2027 with ERMA filed by March 2027; spring 2027 is for outside NYC or a tutoring partner (skeptic
  2.6).
- It needs a static host; the single-file path was dropped (skeptic 5.1).
- The research question is decided before the pilot (decision 6) (skeptic 5.2).
- Exit slips replace the teacher copying every card (skeptic 2.5).
- Two tallies (right lines marked, lines not read) and an agreement check on hand-copied lines (skeptic 2.8).
- Teacher time is named, with a stipend only from a grant (skeptic 5.3).
- No class totals in the pilot (skeptic 3.3).

**Competitors and teachers**

- General AI tutors in the district's suite, Edia, Google Classroom practice sets and Amplify are named as not
  researched (skeptic 4.1).
- More adult types were added to the fit list (skeptic 4.2).
- A maintenance rule for CLAUDE.md went to decision 5 (skeptic 4.3).
- Section 4.7 lists what the repo shows about readiness (skeptic checks, run again). The table that waits for a teacher
  has 23 rows marked "please confirm", not 16 (repo, `docs/regents-practice.md`).

**Skeptic points taken only in part, and why**

- School mode keeps the tutor view without its unlock, rather than removing it: it shows no answers, and the small-group
  adult needs it (3.1).
- Step 9's "Copy" stays in the roadmap: like the save code, the card is shown and copied only on request, and the owner
  confirms this in decision 1 (3.2).
- The general AI tutors are a row in section 2 and a finding, not a matrix column: nobody has researched them yet (4.1).
- No market sizing was added: no searches were left, so it is open question 10 (1.3).
- The open license stays in decision 2, but a backup maintainer is named as the bigger need (4.3).
- The "transfer school" setting joined the beachhead rather than becoming the whole of it, until step 0's calls say more
  (4.2).

**Facts corrected**

- "No competitor checks free lines with exact math" was narrowed: Mathspace marks every line of its own questions.
- "2-d papers for every tool" became 6 of the 11 tools checked.
- The Khanmigo trial: sessions, not mistakes; the median student; Tennessee middle schools; gains "similar to".
- "AI tutors are free" became "teacher AI tools are free"; Khanmigo for students is paid.
- NYC's "five high school pilots" are five approved programs, plus CTE, with IEP, 504 and language-access tools exempt.
- The class-of-2028 change is planned, not adopted.
- The 2-d penalty of $5,000 or $10 per student is for breaches, with a cap; other violations and a five-year bar added.
- "Rostering always makes a contractor", "the LMS covers pasted text", the `test/real/` permission rule and "an entity
  is needed" are now [U].
- CSI, ATSI and TSI: don't sell the app as the required intervention; the schools can still use it.
- "Districts ask for an ESSA tier" now cites NYSED and Instructure, and is [U].
- ASSISTments' result is grade 7 homework with per-student reports; it is now cited to the study [P, 132].
- The vocabulary guide no longer backs E1 or F6.
- Simplified wording: average classes gained as much as low-level ones.
- Hint abuse: 36%, or 14% with rapid repeats collapsed, from Aleven et al. alone.
- Kulik and Fletcher's "−0.01" was dropped; the effect range is 0.06 to 0.20.
- The PNAS trial was in Turkey and has an unread correction.
- The Tools Competition's cycle is closed to the owner; Overdeck funds birth to grade 8; NSF applicants are usually
  institutions.
- The Spanish is "not yet reviewed"; MATHia and Mathspace have more Spanish than the report said.
- Smaller fixes: dates on old pages, JMAP's 10,212 is the whole bank, AI-A.REI.3, JumblED's class code, Khan's and IXL's
  prices, DeltaMath's penalty and its "100 teachers", ERMA requesters, Raptor "ordered to pay", LTI tools, Digital
  Promise's requirements, the Regents calendar cited as secondary.
- The marks: [P] now means "a primary source, as quoted by the same-day search"; nothing was re-opened.

---

## 10. Open questions

What could not be confirmed. The first eight are the ones to re-check first when searches are available.

1. **ERMA's length.** "About 3 months" was found by one track only [P, 90]; the pilot's timing rests on it.
2. **Safety nets.** The 55–64 local diploma and the 60–64 appeal are from memory [U].
3. **Translated editions.** Which languages NYSED translates the Algebra I Regents into [U].
4. **The Khanmigo trial.** 0.06 to 0.08 SD a year in the paper, or +0.06 over two years in Khan's blog [P, 23; P vendor,
   131].
5. **The PNAS correction.** Whether it changes the 17% [U, 189].
6. **ASSISTments' hours.** 14 hours against 18 to 24: no quote was recorded [P, 132].
7. **Illuminate.** Whether $5.1 million is New York's share or a total [U].
8. **The 2-d breach cap.** The amount of the General Business Law maximum [U].
9. **Competitors nobody researched:** ChatGPT study mode, Gemini Guided Learning and Gemini in Google Workspace for
   Education, Google Classroom practice sets, Edia, Amplify Classroom (Desmos). How Mathspace and eMATHinstruction's
   tutor decide a line is off track.
10. **Market size.** How many NY students take Algebra I, how many score below 65, and how many are English learners.
    NYSED publishes this; nobody looked [U].
11. **The engine on real work.** The false-flag and can't-read rates (roadmap step 1).
12. **School IT.** Whether web filters block a new domain, and whether managed Chromebooks can open a local HTML file
    [U].
13. **Research or not.** Whether a district calls a teacher-only study research [U].
14. **The law.** Whether the receipt (b) works under 2-d and FERPA; whether the AI-companion law covers a hint-only
    coach; whether the font and CDN hosts need notice; NYC's own agreement with Google (all **LAWYER**).
15. **NY Inspires.** Whether the regulation passes, and when [P, 119, 120].
16. **Smaller points.** Khan's count of teacher reports; Gauth's age limit today; the Digital Promise price in 2026;
    whether NSF lets a fiscal sponsor apply; NYC's pay rules for teachers' extra work [U].

---

## 11. Sources

Each source was found on **2026-12-09** through domain-limited search quotes, unless the entry says "not opened". On the
same day the red team matched each one against those quotes; "Checked" is that date, and no page was re-opened. The mark
at the end of each entry is the red team's verdict. A vendor's own page is [P] for what the vendor *says*, not proof
that it is true.

**Competitors: school platforms (track 1a)**

1. DeltaMath FAQ. https://help.deltamath.com/en_US/deltamath/faq. Free teacher account with 2,500+ problem types; no translation (Chrome translate suggested); grade range. [P]. Checked 2026-12-09.
2. DeltaMath, Teachers and schools. https://www.deltamath.com/teachers-schools/. Paid tiers "site dependent"; integrations. [P]. Checked 2026-12-09.
3. DeltaMath Home. https://www.deltamath.com/home. Family price. [P]. Checked 2026-12-09.
4. DeltaMath, About. https://www.deltamath.com/about/. 180,000 teachers and 10 million students (self-reported); about 100 teachers and 5,000 students in the first full year; no evidence tier. [P]. Checked 2026-12-09.
5. DeltaMath help, content overview. https://help.deltamath.com/en_US/getting-started-cc/content-overview-clever. Guided skills check boxed steps. [P]. Checked 2026-12-09.
6. DeltaMath help, assignment skill settings. https://help.deltamath.com/assignment-skill-settings. "Back to Zero" is one penalty setting; the default is 1 point off and "no penalty" is an option. [P]. Checked 2026-12-09.
7. DeltaMath accessibility. https://help.deltamath.com/accessibility. WCAG 2.2 statement with gaps. [P]. Checked 2026-12-09.
8. Common Sense Privacy, DeltaMath. https://privacy.commonsense.org/evaluation/DeltaMath. Pass, October 17, 2025. [P]. Checked 2026-12-09.
9. NYC DOE supplemental information, vendors A–H. https://www.schools.nyc.gov/about-us/policies/data-privacy-and-security-policies/supplemental-information-for-parents-about-doe-agreements-with-outside-entities/vendors-a-h. DeltaMath 2-d papers, 1/26/2022 to 6/30/2025; a renewal was not found. [P]. Checked 2026-12-09.
10. Hoff Math, using DeltaMath. https://www.hoffmath.com/2021/02/useDeltaMath.html. Third-party prices. [S]. Checked 2026-12-09.
11. Common Sense Education teacher reviews, DeltaMath. https://www.commonsense.org/education/reviews/5095163/teacher-reviews. Teacher complaints: redoing problems to reach 100, a strict answer format, right answers marked wrong. [S]. Checked 2026-12-09.
12. CK-12, Donate. https://www.ck12.org/pages/donate/. Free nonprofit. [P]. Checked 2026-12-09.
13. CK-12 help, The limitations of Flexi's generative AI. https://help.ck12.org/hc/en-us/articles/18005531406875-The-Limitations-of-Flexi-s-Generative-AI. AI can be wrong. [P]. Checked 2026-12-09.
14. CK-12 help, How do I disable Flexi. https://help.ck12.org/hc/en-us/articles/53034312055707-How-Do-I-Disable-Flexi. Flexi free; can't be turned off. [P]. Checked 2026-12-09.
15. CK-12 and Google Classroom. https://www.ck12.org/google-classroom/. Free LMS sync. [P]. Checked 2026-12-09.
16. CK-12 Spanish FlexBooks. https://www.ck12.org/fbbrowse/list/?Grade=All+Grades&Language=Spanish&Subject=All+Subjects. Spanish. [P]. Checked 2026-12-09.
17. SDPC, CK-12 supplemental information (Greater Southern Tier BOCES). https://sdpc.a4l.org/supplemental_info/860350_12998_1047supplemental_info.pdf. 2-d agreement, May 23, 2025. [P]. Checked 2026-12-09.
18. Evidence for ESSA, CK-12. https://www.evidenceforessa.org/program/ck-12-series/. No study met inclusion. [P]. Checked 2026-12-09.
19. Khan Academy, Pricing for schools. https://www.khanacademy.org/schools/pricing. $10 per student under 1,000 licences (Enterprise Starter, Khanmigo included); a custom quote above that. [P]. Checked 2026-12-09.
20. Khanmigo pricing. https://www.khanmigo.ai/pricing. $4 a month or $44 a year for US families. [P]. Checked 2026-12-09.
21. Khan blog, Khanmigo for Teachers is free. https://blog.khanacademy.org/khanmigo-for-teachers-is-free-for-all-us-teachers-thanks-to-support-from-microsoft/. Free for US teachers. [P]. Checked 2026-12-09.
22. Khan support community, "Make hints non-punitive". https://support.khanacademy.org/hc/en-us/community/posts/360077289531-Make-hints-non-punitive-It-s-discouraging-to-get-incorrect-questions-just-by-using-them. A hint marks the question wrong (a thread from about 2020). [P, staff answers, old]. Checked 2026-12-09.
23. NBER w35620, "One Click Away: AI Tutoring with Khanmigo in a Two-Year School Experiment". https://www.nber.org/papers/w35620. Oreopoulos and Low, August 2026. 18 middle schools in Hamilton County, Tennessee, daily remedial math. The median student messaged in 17% of sessions with a mistake; 14.5% of messages held a math question or a reasoning step; 0.06–0.08 SD a year, similar to practice without AI. [P]. Checked 2026-12-09.
24. Common Sense Privacy, Khan Academy. https://privacy.commonsense.org/evaluation/khan-academy. Warning, 78%, November 22, 2024. [P]. Checked 2026-12-09.
25. Khan Academy, Algebra 1 (NY Next Gen). https://en.khanacademy.org/math/algebra-1-ny-next-gen. NY course. [P]. Checked 2026-12-09.
26. Khan Academy accessibility statement. https://www.khanacademy.org/about/accessibility-statement. WCAG 2.1 AA; yearly VPAT (not seen). [P]. Checked 2026-12-09.
27. Evidence for ESSA, Khanmigo. https://evidenceforessa.org/program/khanmigo/. No study met inclusion. [P]. Checked 2026-12-09.
28. IXL school membership. https://www.ixl.com/membership/school/subscribe. From $349 a year per class of 25 (a starting price). [P]. Checked 2026-12-09.
29. IXL help, How does the SmartScore work. https://www.ixl.com/help-center/article/1272663/how_does_the_smartscore_work. −3 to −8 near mastery. [P]. Checked 2026-12-09.
30. IXL blog, Resources for Spanish-speaking students. https://blog.ixl.com/2023/06/12/ixl-resources-for-spanish-speaking-students/. Spanish audio on every math skill. [P]. Checked 2026-12-09.
31. IXL, NY Regents Exams: Algebra 1 skill plan. https://www.ixl.com/math/skill-plans/new-york-regents-exams-algebra-1. Regents fit. [P]. Checked 2026-12-09.
32. Evidence for ESSA, IXL Math. https://evidenceforessa.org/program/ixl-math/. "Strong" from one grades 3–5 trial. [P]. Checked 2026-12-09.
33. K-12 Dive, IXL class action. https://www.k12dive.com/news/ixl-learning-class-action-lawsuit-student-data-privacy/733335/. A proposed class action. [S]. Checked 2026-12-09.
34. NYC DOE supplemental information, vendors I–Q. https://www.schools.nyc.gov/about-us/policies/data-privacy-and-security-policies/supplemental-information-for-parents-about-doe-agreements-with-outside-entities/vendors-i-q. Khan and IXL 2-d papers. [P]. Checked 2026-12-09.

**Competitors: step tutors, NY teacher tools, answer apps (track 1b)**

35. Carnegie Learning, Ways to get support in MATHia. https://support.carnegielearning.com/help-center/math/home-connection/mathia-support22/accessing-help-in-mathia/article/ways-to-get-support-when-working-in-mathia/. Step checking, hints, the step filled in after two wrong entries. (Not the translate page: that is 157.). [P]. Checked 2026-12-09.
36. The Learning Standard, MATHia. https://thelearningstandard.org/apps/mathia. Price per student. [S]. Checked 2026-12-09.
37. SDPC district listing, Orange-Ulster BOCES. https://sdpc.a4l.org/district_listing.php?districtID=12538. Carnegie approved 2024–2027. [P]. Checked 2026-12-09.
38. RAND research brief RB9746. https://www.rand.org/pubs/research_briefs/RB9746.html. Cognitive Tutor, a blended course of text and software: no effect in year 1; about +0.20 SD in year 2 in high schools (middle schools similar, not significant). [P]. Checked 2026-12-09.
39. RAND EP50410 (Pane et al. 2014). https://www.rand.org/pubs/external_publications/EP50410.html. Same trial. [P]. Checked 2026-12-09.
40. RAND WR1050. https://www.rand.org/pubs/working_papers/WR1050.html. Addendum, +0.21. [P]. Checked 2026-12-09.
41. What Works Clearinghouse, Cognitive Tutor (June 2016). https://ies.ed.gov/ncee/wwc/Docs/InterventionReports/wwc_cognitivetutor_062116.pdf. "Mixed effects" for algebra. [P]. Checked 2026-12-09.
42. Evidence for ESSA, MATHia. https://evidenceforessa.org/program/mathia/. MATHia alone: no significant result (page about June 2023). Carnegie's own 2023 report claims Tier 2 (vendor; not seen). [P]. Checked 2026-12-09.
43. Evidence for ESSA, Carnegie Learning High School Math Solution. https://www.evidenceforessa.org/program/carnegie-learning-high-school-math-solution/. Bundled course "Strong" on one RAND cohort (+0.21); weighted +0.04 over two or three studies. [P]. Checked 2026-12-09.
44. Mathspace, About Premium. https://mathspace.co/us/about-premium. Prices; free class of 30. [P]. Checked 2026-12-09.
45. Mathspace help, Score on custom tasks. https://help.mathspace.co/en/articles/417670-score-on-custom-tasks-marking. Marks lost for a cross or a Next Step. [P]. Checked 2026-12-09.
46. Mathspace help, Using Mathspace in Spanish. https://help.mathspace.co/en/articles/4487089-using-mathspace-in-spanish-or-other-languages. Chrome translate. [P]. Checked 2026-12-09.
47. Evidence for ESSA, Mathspace. https://evidenceforessa.org/program/mathspace/. No qualifying study (page about June 2023). The vendor cites a 2022 Tier III study by Empirical Education. [P]. Checked 2026-12-09.
48. JMAP. https://www.jmap.org/. 10,212 questions in JMAP's whole bank, all courses; the Algebra I ones sorted by standard; every exam; first version after January 2005. [P]. Checked 2026-12-09.
49. JMAP donations. https://www.jmap.org/htmlsupport/JMAP_DONATIONS.htm. Nonprofit, donation-funded. [P]. Checked 2026-12-09.
50. JMAP on JumblED. https://www.jmap.org/JMAP_ON_JUMBLED-RESOURCES.htm. Free, "no student emails", Google Classroom. [P]. Checked 2026-12-09.
51. JMAP Regents exams. https://www.jmap.org/JMAP_REGENTS_EXAMS.htm. January, June and August exams posted. Primary for what JMAP posts; secondary for NYSED's exam calendar. [P for JMAP; S for the calendar]. Checked 2026-12-09.
52. JMAP Math A/B archives. https://www.jmap.org/htmlsupport/JMAP_MATH_AB_ARCHIVES.htm. Archived translated exams. [P]. Checked 2026-12-09.
53. eMATHinstruction, AI Regents Tutor. https://www.emathinstruction.com/blog/ai-regents-tutor-emathinstruction/. Beta; "where the student went off track"; link, no roster; no PII stored. [P, vendor]. Checked 2026-12-09.
54. eMATHinstruction, Algebra I answer-key membership. https://www.emathinstruction.com/shop/memberships/common-core-algebra-i-answer-keys/. $150–$175 per teacher a year. [P]. Checked 2026-12-09.
55. eMATHinstruction privacy policy. https://www.emathinstruction.com/privacy-policy/. Collects no student data. [P]. Checked 2026-12-09.
56. eMATHinstruction, "Math must be written out". https://www.emathinstruction.com/blog/math-must-be-written-out/. Paper-first. [P, vendor position]. Checked 2026-12-09.
57. Central Islip UFSD, eMATHinstruction DPA. https://resources.finalsite.net/images/v1788272661/centralislipk12nyus/l5vz73qqfx3m7ma5bztl/eMathInstructionDPA.pdf. A NY district's 2-d agreement. [P]. Checked 2026-12-09.
58. Photomath help (Google). https://support.google.com/photomath/answer/14327895?hl=en. The student compares their own work. [P]. Checked 2026-12-09.
59. Common Sense Education, Photomath. https://www.commonsense.org/education/app/photomath. Privacy Warning, 41%, May 31, 2022; another page says not yet rated. [P]. Checked 2026-12-09.
60. Common Sense Privacy, Gauthmath. https://privacy.commonsense.org/evaluation/Gauthmath. Warning, 31% (an evaluation from about 2021). [P]. Checked 2026-12-09.
61. Common Sense Privacy, Mathway. https://privacy.commonsense.org/evaluation/Mathway. Warning, 31% (undated). [P]. Checked 2026-12-09.
62. Chegg acquires Mathway (2020). https://investor.chegg.com/Press-Releases/press-release-details/2020/Chegg-Acquires-Mathway-to-Expand-Its-Math-Offerings-Globally/default.aspx. Ownership. [P]. Checked 2026-12-09.
63. Photomath terms. https://photomath.com/terms/. 13 and over (Photomath). [P]. Checked 2026-12-09.
64. Mathway terms. https://mathway.com/Terms. 13 and over (Mathway); AI features 18+. [P]. Checked 2026-12-09.

**Students and AI use**

65. RAND, student use of AI for homework (RRA4742-1). https://www.rand.org/pubs/research_reports/RRA4742-1.html. 48% to 62%; 45% think direct answers are cheating. [P]. Checked 2026-12-09.
66. Common Sense Media, Teens, AI and schoolwork skills (2026). https://www.commonsensemedia.org/sites/default/files/research/report/commonsensemedia_teensaischoolworkskills_2026.pdf. 70% use AI; 43% check answers; 40% get feedback. [P]. Checked 2026-12-09.
67. Common Sense Media, AI use by tweens and teens (2026). https://www.commonsensemedia.org/sites/default/files/research/report/2026-ai-use-by-tweens-and-teens.pdf. 55% against 46% for kids who find math hard. [P]. Checked 2026-12-09.
68. PNAS (2025), generative AI and learning, a randomized trial. https://www.pnas.org/doi/10.1073/pnas.2422633122. About 1,000 high school students in Turkey: open GPT-4 cut later exam grades by 17%; a hint-only tutor largely avoided the harm. A correction was published (189) and not read. [P]. Checked 2026-12-09.
69. Education Week (2023), Teachers turn to pen and paper. https://www.edweek.org/technology/teachers-turn-to-pen-and-paper-amid-ai-cheating-fears-survey-finds/2023/10. 43% of educators. [S]. Checked 2026-12-09.

**The exam**

70. NYSED, Regents Examination in Algebra I. https://www.nysedregents.org/algebraone/. Conversion charts (65 = 28–29 of 82) and rating rules, as recorded in `docs/regents-practice.md`. [S, repo; not opened]. Checked 2026-12-09.

**Struggling students (track 3; named in the notes, not opened)**

71. Cortes, Goodman and Nomi, NBER w20211 (double-dose algebra). https://www.nber.org/papers/w20211. Regression discontinuity: Chicago 9th graders near the cutoff. GPA +0.43; graduation +12.1 points; weak readers; test-score effects small. [S, not opened]. Checked 2026-12-09.
72. Guryan et al. (2023), American Economic Review (Saga tutoring). https://doi.org/10.1257/aer.20210434. Daily 2-to-1 in-school tutoring by paid tutors, Chicago grades 9 and 10: +0.18 to +0.40 SD; cost per student. [S, not opened]. Checked 2026-12-09.
73. Nickow, Oreopoulos and Quan, NBER w27476 (tutoring meta-analysis). https://www.nber.org/papers/w27476. +0.37 SD on average, PreK–12, mostly younger grades. [S, not opened]. Checked 2026-12-09.
74. Roschelle et al. (2016), ASSISTments in Maine. https://core.ac.uk/download/217066368.pdf. Grade 7 in Maine; the same trial as 132. g = 0.18; 0.29 at or below the median. [S, not opened; see 132]. Checked 2026-12-09.
75. Kulik and Fletcher (2016), intelligent tutors. https://apps.dtic.mil/sti/pdfs/AD1030353.pdf. Named in the notes, not opened. The "weak implementations, median −0.01" figure could not be matched to the paper, so this report no longer uses it. [U]. Checked 2026-12-09.
76. WWC Practice Guide 19, English learners. https://ies.ed.gov/ncee/wwc/PracticeGuide/19. Rates teaching academic vocabulary intensively, K–8, as Strong. It does not test bilingual display or translated glossaries. [S, not opened]. Checked 2026-12-09.
77. Abedi and Lord (2001), the language factor in math tests. https://scispace.com/pdf/the-language-factor-in-mathematics-tests-1o16uxplej.pdf. Simplified wording on grade 8 NAEP items: about 6.6–6.7% in low-level and average classes, 0.7% in algebra classes. [S, not opened]. Checked 2026-12-09.
78. Pizzie and Kraemer (2023), npj Science of Learning. https://doi.org/10.1038/s41539-023-00188-5. Study skills and math anxiety. Named, not opened; design and population not confirmed. [U]. Checked 2026-12-09.
79. Macnamara and Burgoyne (2023), Psychological Bulletin. https://doi.org/10.1037/bul0000352. Growth-mindset effects small. [S, not opened]. Checked 2026-12-09.

**Law, privacy and procurement (track 4a)**

80. NYSED, FAQ for data protection officers. https://www.nysed.gov/data-privacy-security/frequently-asked-questions-dpos. District decides "no PII"; click-wrap; names are PII. [P]. Checked 2026-12-09.
81. NYSED, FAQ about data privacy and security. https://www.nysed.gov/data-privacy-security/frequently-asked-questions-about-data-privacy-and-security. Random identifiers and aggregates are not PII. [P]. Checked 2026-12-09.
82. NYSED, Education Law 2-d definitions. https://www.nysed.gov/data-privacy-security/education-law-section-2-d-definitions. "Third-party contractor" receives student data. [P]. Checked 2026-12-09.
83. 8 NYCRR Part 121. https://www.counsel.nysed.gov/sites/counsel/files/rulesandregs/part-121-terms.pdf. Security plan, NIST CSF, 7-day notice to the district, use only as the contract authorizes, the penalty for a breach. [P]. Checked 2026-12-09.
84. Board of Regents item on Part 121 (click-wrap). https://www.regents.nysed.gov/sites/regents/files/719p12d1-%20REVISED.pdf. Click-wrap terms are contracts. [P]. Checked 2026-12-09.
85. NYSED, Parents' Bill of Rights guidance for schools. https://www.nysed.gov/sites/default/files/programs/data-privacy-security/final-pbor-guidance-for-schools-on-2.24.25.pdf. 60-day parent notice. [P]. Checked 2026-12-09.
86. NYSED, Raptor Technologies order. https://www.nysed.gov/sites/default/files/programs/data-privacy-security/raptor-technologies-ooc.pdf. An order on consent, August 8, 2024: a $167,000 civil penalty. [P]. Checked 2026-12-09.
87. NYSED, Illuminate assurance. https://www.nysed.gov/sites/default/files/programs/data-privacy-security/illuminate-aod-signed.pdf. Enforcement. [P]. Checked 2026-12-09.
88. NY Attorney General, 2025 year in review. https://ag.ny.gov/2025-year-review. Illuminate: $5.1 million secured in November 2025 (whether New York's share or a total was not checked). [P]. Checked 2026-12-09.
89. NYSED accountability FAQ (2023). https://www.nysed.gov/sites/default/files/programs/accountability/indicator-info-session-faqs-final-2023.pdf. Algebra I taken in grades 6–8. [P]. Checked 2026-12-09.
90. NYCPS, Data privacy and security compliance process. https://infohub.nyced.org/in-our-schools/policies/data-privacy-and-security-compliance-process. ERMA scope; about 3 months; "Completed" only. [P]. Checked 2026-12-09.
91. NYCPS, ERMA user guide. https://infohub.nyced.org/docs/default-source/default-document-library/erma-user-guide.pdf. Principals, superintendents, a school's single point of contact or central division executives can start a request; vendors cannot. [P]. Checked 2026-12-09.
92. NYCPS, Guidance on artificial intelligence. https://www.schools.nyc.gov/about-us/policies/guidance-on-artificial-intelligence. AI disclosure and no training on student data; no AI grading, placement or behavior monitoring; 2026–27: no student-facing generative AI in 3-K to 8, and five approved pilot programs high schools can join, plus CTE; IEP and 504 tools and language-access tools exempt. [P]. Checked 2026-12-09.
93. RIC One Risk Operations Center, DPA structures Q&A. https://roc.ricone.org/dpa-resources/dpa-structures-qa. NDPA with NY terms; Exhibit E (privacy terms only, not price; the vendor may withdraw it after three years or a material change). [P]. Checked 2026-12-09.
94. SDPC, New York Student Privacy Alliance. https://sdpc.a4l.org/view_alliance.php?state=NY. 353 districts, 10,088 agreements (the page is undated; the figures may be old). [P]. Checked 2026-12-09.
95. US Department of Education, FAQs on disclosure avoidance. https://studentprivacy.ed.gov/sites/default/files/resource_document/file/FAQs_disclosure_avoidance_0.pdf. Small groups can identify a student. [P]. Checked 2026-12-09.
96. US Department of Education, data de-identification guidance. https://studentprivacy.ed.gov/sites/default/files/resource_document/file/2011601.pdf. A linking key stays inside the school. [P]. Checked 2026-12-09.
97. Federal Register, COPPA rule (April 22, 2025). https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule. Effective and compliance dates. [P]. Checked 2026-12-09.
98. FTC, Complying with COPPA: FAQ. https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions. School consent covers only the school's educational purpose. [P]. Checked 2026-12-09.
99. NY Attorney General, Child Data Protection Act guidance. https://ag.ny.gov/child-data-protection-act-guidance. Signed June 20, 2024; effective June 20, 2025; covers minors; defers to 2-d and FERPA; up to $5,000 per violation. [P]. Checked 2026-12-09.
100. NY Governor, AI companion law signed. https://www.governor.ny.gov/news/governor-hochul-signs-nation-leading-legislation-protect-kids-ai-chatbots-and-ensure-baby. S.9051B / A.10379C, signed October 28, 2026; takes effect "in the coming months"; up to $25,000 per violation; an age-check duty. [P]. Checked 2026-12-09.
101. Google Fonts privacy FAQ. https://developers.google.com/fonts/faq/privacy. Each request carries the IP address. [P]. Checked 2026-12-09.
102. jsDelivr privacy policy. https://www.jsdelivr.com/terms/privacy-policy. Usage data may include IP addresses. [P]. Checked 2026-12-09.
103. Anthropic, guidelines for organizations serving minors. https://support.anthropic.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors. What applies if the coach is on. [P]. Checked 2026-12-09.
104. Clever support article 000001687. https://support.clever.com/s/articles/000001687?language=en_US. Clever does not sign DPAs for district apps. [P]. Checked 2026-12-09.
105. Google Workspace admin help, third-party apps for users under 18. https://support.google.com/a/answer/13288950?hl=en. Under-18 users blocked from apps the district has not set up. [P]. Checked 2026-12-09.

**Evidence, funding and reach (track 4b)**

106. US Department of Education, Non-regulatory guidance on evidence (2023). https://www.ed.gov/media/document/non-regulatory-guidance-using-evidence-strengthen-education-investments-2023-46305.pdf. The four tiers; Tier 4 by a logic model informed by research, with an ongoing effort to examine effects. Not evidence of what districts ask. [P]. Checked 2026-12-09.
107. NYSED, Evidence-based interventions. https://www.nysed.gov/accountability/evidence-based-interventions. Tier 4 does not count for CSI, ATSI, TSI. [P]. Checked 2026-12-09.
108. Evidence for ESSA, Standards and procedures v3. https://www.evidenceforessa.org/wp-content/uploads/2026/08/Standards-and-Procedures-Update-FINAL-08-26-26.pdf. Version 3, for submissions from June 2026: at least 10 weeks (12 before); sample sizes. [P]. Checked 2026-12-09.
109. Digital Promise, Research-Based Design certification. https://productcertifications.digitalpromise.org/research-based-design-certification/. Tier 4 badge, $650 (April 2024 listing; the 2026 price not confirmed); one qualitative study; a logic model with five empirical citations; an annotated bibliography; a signed FERPA letter; lasts two years; not an endorsement. [P]. Checked 2026-12-09.
110. LXD Research, ESSA certification cost. https://lxdresearch.com/essa-certification-cost. Vendor study prices, $15,000–$80,000; another LXD page gives $70,000–$90,000. [S]. Checked 2026-12-09.
111. Evidence for ESSA, ASSISTments. https://www.evidenceforessa.org/program/assistments/. "Strong", +0.13; two randomized studies, 8,841 students; North Carolina replication 0.10 on the grade 8 state test. [P]. Checked 2026-12-09.
112. IES, Reimagining IES (February 2026). https://ies.ed.gov/ies/2026/02/reimagining-ies. The WWC's future is uncertain. [P]. Checked 2026-12-09.
113. Congressional Research Service, IN12705. https://www.congress.gov/crs-product/IN12705. SBIR lapse; reauthorized through September 30, 2031 (P.L. 119-83); proposal caps per company from FY2027. [P]. Checked 2026-12-09.
114. IES SBIR, program applicant information. https://ies.ed.gov/funding/research/programs/small-business-innovation-research-sbir/program-applicant-information. For-profit only; Phase I up to $250,000 for 9 months; FY2027 not posted as of December 2026. [P]. Checked 2026-12-09.
115. NSF STEM K-12 (NSF 25-545). https://www.nsf.gov/funding/opportunities/stem-k-12-nsf-stem-k-12/nsf25-545/solicitation. $350,000–$750,000; proposals at any time. [P]. Checked 2026-12-09.
116. Tools Competition, 2027 official rules. https://tools-competition.org/27-official-rules/. Prize sizes and dates. Phase I abstracts were due October 13, 2026; Phase II is only for Phase I applicants. [P]. Checked 2026-12-09.
117. NewSchools, GenAI math funding. https://www.newschools.org/apply-for-funding/genai-math-funding/. A math call planned for early 2027 (stated November 17, 2026); the last one gave up to $300,000. [P]. Checked 2026-12-09.
118. Overdeck Family Foundation, funding approach. https://overdeck.org/grantmaking/funding-approach/. Letters of interest; no unsolicited proposals; research funding is rare. [P]. Checked 2026-12-09.
119. NYSED, Next phase of NY Inspires. https://www.nysed.gov/news/2026/nysed-advances-next-phase-ny-inspires-education-transformation. The Board authorized it: from the class of 2028, no set of Regents exams to graduate. Planned; regulations not yet adopted. [P]. Checked 2026-12-09.
120. NYSED, NY Inspires transformation timeline. https://www.nysed.gov/ny-inspires/transformation-timeline. Regulatory work starts with a discussion item in February 2027. [P]. Checked 2026-12-09.
121. NYCPS, Doing research in NYC public schools. https://infohub.nyced.org/in-our-schools/working-with-nycps/research-irb/doing-research-in-new-york-city-public-schools. IRB first; 2–3 months; submit by the January before the school year; one combined form since summer 2026; principals must agree. [P]. Checked 2026-12-09.
122. NYCPS, NYC Solves. https://www.schools.nyc.gov/learning/subjects/math/nyc-solves. 420 high schools and 93 middle schools (2024). [P]. Checked 2026-12-09.
123. New Visions, Algebra I stations (Regents Readiness). https://curriculum.newvisions.org/math/course/regents-readiness/resource-math-stations/algebra-i-stations/. A free Algebra I course. [P]. Checked 2026-12-09.
124. AMTNYS, Annual fall conference. https://sites.google.com/amtnys.org/main/conferences/annual-fall-conference. November 5–6, 2027, Rochester. [P]. Checked 2026-12-09.
125. Math for America, Annual report 2025–2026. https://www.mathforamerica.org/media-insights/blog/mfa-annual-report-2025-2026. 1,019 workshops, 75% designed and led by its teachers. [P]. Checked 2026-12-09.
126. SUNY, NYS Master Teacher Program (November 3, 2026). https://www.suny.edu/suny-news/press-releases/11-26/11-3-26/mtp.html. 188 new; a network of 1,900+. [P]. Checked 2026-12-09.
127. Hoff Math, DeltaMath history. https://www.hoffmath.com/2021/02/deltamath.html. 137 teacher accounts in 2010–11 (a teacher's blog, February 2021; the vendor's own page, 4, gives about 100). [S]. Checked 2026-12-09.
128. JMAP, about its editor. https://www.jmap.org/htmlsupport/STEVE_SIBOL.htm. How JMAP spread. [P]. Checked 2026-12-09.
129. EdSurge, Edmodo shuts down (2022). https://www.edsurge.com/news/2022-08-16-popular-k-12-tool-edmodo-shuts-down. Closed September 22, 2022. [S]. Checked 2026-12-09.
130. Instructure, EdTech Top 40 (June 2026). https://www.instructure.com/press-release/new-instructure-data-shows-k-12-districts-are-demanding-evidence-not-just-access. 52.5% of the 40 most-used LTI tools in its own data have Level IV evidence or better (June 2026). [P, vendor data]. Checked 2026-12-09.
131. Khan blog, a randomized trial of Khan Academy in math intervention. https://blog.khanacademy.org/what-i-found-compelling-in-a-new-randomized-trial-of-khan-academy-in-math-intervention/. +0.06 over two years; about 4 minutes a week in grades 7–8. [P, vendor]. Checked 2026-12-09.
132. AERA Open (2016), ASSISTments. https://journals.sagepub.com/doi/10.1177/2332858416673968. AERA Open (2016), Roschelle et al.: ASSISTments in 43 Maine schools, grade 7, nightly homework. g = 0.18; 0.29 at or below the median; 14 hours of use against 18–24 expected (no quote recorded for the hours). [P]. Checked 2026-12-09.
133. Khan Academy annual report. https://annualreport.khanacademy.org/. How Khan is funded. [P]. Checked 2026-12-09.
134. CK-12 help, How is CK-12 funded. https://help.ck12.org/hc/en-us/articles/200344675-How-Is-CK-12-Funded. Philanthropy, no school licensing. [P]. Checked 2026-12-09.
135. ASSISTments, ASSISTments Foundation. https://www.assistments.org/blog-posts/assistments-foundation. Free for teachers plus district services. [P]. Checked 2026-12-09.
136. PhET Impact Report 2025. https://phet.colorado.edu/publications/PhET_Impact_Report_2025.pdf. Grants and an open core. [P]. Checked 2026-12-09.

**This repository and added sources**

137. This repository at commit a58d967, including `docs/ALGEBRA1_RESEARCH_AND_RECOMMENDATIONS.md`, `docs/page-size.md`,
     `docs/handoff.md`, `test/size-budget.json`, `test/real/`, `src/shell.html`, `src/app.js`, `src/engine.js`,
     `server/classes.js` and `src/tree-config.js`. Inventory facts and file locations; the red team re-ran one engine
     check and counted lines and commits the same day. Facts that changed were checked again at commit e4fff63 (the
     owner's decisions on the December 2026 feel review), with `src/look-config.js`, `README.md`,
     `docs/for-teachers.md` and `docs/privacy/privacy-review.md`. (repo). Read 2026-12-09; checked again 2026-12-10.
138. Aleven et al. (2006) and Kai et al. (2018), as cited in `docs/ALGEBRA1_RESEARCH_AND_RECOMMENDATIONS.md` (line 145).
     No link in the notes. Hint abuse: 36% of actions in one tutor, or 14% with rapid repeats collapsed (Aleven et al.
     2006 alone); Kai et al. (2018) is about wheel-spinning. [S]. Checked 2026-12-09, not opened.
139. IES, Logic models workshop toolkit (REL Northeast and Islands). https://ies.ed.gov/use-work/resource-library/resource/other-resource/logic-models-program-design-implementation-and-evaluation-workshop-toolkit. A free logic-model template. [P]. Checked 2026-12-09.
140. Google Workspace for Education privacy notice. https://workspace.google.com/terms/education_privacy/. For Google Workspace for Education, text students paste is the district's Customer Data. Not checked for other LMSs or for NYC's own Google agreement. [P]. Checked 2026-12-09.
141. eCFR, 16 CFR 312.2 (COPPA definitions). https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312/section-312.2. A photo with a child's face is personal information (children under 13). [P]. Checked 2026-12-09.

**More product sources for the feature matrix**

142. Khan blog, Khanmigo math computation and tutoring updates. https://blog.khanacademy.org/khanmigo-math-computation-and-tutoring-updates/. Khanmigo follows steps by AI and "sometimes … makes mistakes" judging right or wrong. [P, vendor]. Checked 2026-12-09.
143. eMATHinstruction, Membership benefits. https://www.emathinstruction.com/membership-benefits/. A free video for every lesson. [P]. Checked 2026-12-09.
144. Khan support, automated rostering for districts. https://support.khanacademy.org/hc/en-us/articles/360031158952-How-does-automated-rostering-work-for-Khan-Academy-Districts-accounts. Clever and ClassLink. [P]. Checked 2026-12-09.
145. Khan support, teacher reports on Khan Academy Reimagined. https://support.khanacademy.org/hc/en-us/articles/38554738905997-What-teacher-reports-are-available-on-Khan-Academy-Reimagined. Teacher reports. [P]. Checked 2026-12-09.
146. Khan Academy en español, Álgebra. https://es.khanacademy.org/math/algebra. Spanish site. [P]. Checked 2026-12-09.
147. IXL help, import students from Google Classroom. https://www.ixl.com/help-center/article/7623108/can_i_import_students_from_google_classroom_to_my_ixl_roster. Rosters. [P]. Checked 2026-12-09.
148. IXL Teacher Analytics (PDF). https://www.ixl.com/materials/us/IXL_Teacher_Analytics.pdf. Trouble Spots and other reports. [P]. Checked 2026-12-09.
149. IXL Accommodations (PDF). https://www.ixl.com/materials/us/IXL_Accommodations.pdf. Read aloud; whether it covers high school is unclear. [P, conflicting]. Checked 2026-12-09.
150. DeltaMath help, student data view. https://help.deltamath.com/student-data-view. Per-question data. [P]. Checked 2026-12-09.
151. CK-12 help, How to access reports. https://help.ck12.org/hc/en-us/articles/202534394-How-to-Access-Reports. Reports. [P]. Checked 2026-12-09.
152. CK-12, Flexi overview. https://info.ck12.org/flexi-overview. Flexi, photo input. [P]. Checked 2026-12-09.
153. Carnegie Learning, Getting started in MATHia (students). https://support.carnegielearning.com/help-center/math/home-connection/mathia-support22/mathia-for-students/article/getting-started-mathia-students/. Just-in-time and on-demand hints. [P]. Checked 2026-12-09.
154. Carnegie Learning, When and why do skills move. https://support.carnegielearning.com/help-center/math/mathia/mathia-faqs/article/when-and-why-do-skills-move/. Wrong entries and hints lower the mastery estimate. [P]. Checked 2026-12-09.
155. Carnegie Learning, Getting started with a learning management system (PDF). https://cdn.carnegielearning.com/assets/page-images/Getting_Started_with_a_Learning_Management_System.pdf. Clever and ClassLink rosters. [P]. Checked 2026-12-09.
156. Carnegie Learning, Who's using MATHia reports and how. https://support.carnegielearning.com/help-center/math/mathia-reports/general/article/whos-using-mathia-reports-and-how/. LiveLab, APLSE, Session reports. [P]. Checked 2026-12-09.
157. Carnegie Learning, Using Google Translate in MATHia. https://support.carnegielearning.com/help-center/math/home-connection/mathia-support22/key-features-of-the-student-mathia-software/article/using-google-translate-in-mathiaTTK/. Spanish workspaces, an English–Spanish glossary and Google Translate. [P]. Checked 2026-12-09.
158. Carnegie Learning, Text-to-speech in MATHia. https://support.carnegielearning.com/help-center/math/home-connection/mathia-support22/article/text-to-speech-in-mathia/. Read aloud. [P]. Checked 2026-12-09.
159. Carnegie Learning, LiveHint AI. https://discover.carnegielearning.com/livehint-ai. A generative tutor in beta (page last updated about February 2025). [P]. Checked 2026-12-09.
160. Mathspace help, Personal tutor. https://help.mathspace.co/mathspace-personal-tutor. Milo Chat. [P]. Checked 2026-12-09.
161. Mathspace help, Clever integration. https://help.mathspace.co/clever-integration. Rosters. [P]. Checked 2026-12-09.
162. Mathspace help, Class reports: Insights. https://help.mathspace.co/class-reports-insights. Reports. [P]. Checked 2026-12-09.
163. Mathspace help, Beta read-aloud feature. https://help.mathspace.co/mathspaces-beta-read-aloud-feature. Read aloud (beta). [P]. Checked 2026-12-09.
164. Mathspace help, Handwriting on iPad. https://help.mathspace.co/en/articles/3624111-can-my-students-handwrite-their-answers-into-mathspace. Handwriting input. [P]. Checked 2026-12-09.
165. Photomath help (Google), what Photomath and Plus do. https://support.google.com/photomath/answer/14330572?hl=en. Solves the scanned problem; Plus. [P]. Checked 2026-12-09.
166. Photomath help (Google), languages. https://support.google.com/photomath/answer/14328126?hl=en. 32 interface languages. [P]. Checked 2026-12-09.
167. Gauthmath. https://www.gauthmath.com/. A photo of a problem in any subject; AI answers and live tutors. [P, vendor]. Checked 2026-12-09.
168. Gauth. https://www.gauth.com/. Interface languages including Spanish. Its 13+ age limit comes from an older copy of its policy. [P]. Checked 2026-12-09.
169. Techpilot, Gauthmath. https://techpilot.ai/tools/gauthmath/. Price. [S]. Checked 2026-12-09.
170. Mathway. https://www.mathway.com/. Type or photograph a problem; steps need a subscription. [P]. Checked 2026-12-09.
171. Mathway Premium Terms (about 2021). https://www.mathway.com/Premium-Terms. $9.99 a month or $39.99 a year (a page from about 2021). [P, old]. Checked 2026-12-09.
172. Khan support, screen readers and read-aloud tools. https://support.khanacademy.org/hc/en-us/articles/360015349472-Can-Khan-Academy-be-used-with-a-screen-reader-or-read-aloud-tools. No read aloud on the site. [P]. Checked 2026-12-09.
173. eMATHinstruction, Share on Google Classroom. https://www.emathinstruction.com/blog/share-emathinstruction-on-google-classroom/. Teachers share through Google Classroom. [P]. Checked 2026-12-09.
174. eMATHinstruction, ClassLink partner. https://www.emathinstruction.com/blog/emath-is-now-a-classlink-partner/. Teacher sign-in only. [P]. Checked 2026-12-09.
175. eMATHinstruction, NYC ShopDOE. https://www.emathinstruction.com/hey-n-y-c-shop-d-o-e/. Spanish workbooks. [P]. Checked 2026-12-09.
176. Medina CSD, Data privacy and cyber security. https://medinacsd.org/data-privacy-and-cyber-security-2. eMATHinstruction DPA. [P]. Checked 2026-12-09.
177. ERIC EJ1409630, a study of Photomath. https://files.eric.ed.gov/fulltext/EJ1409630.pdf. Small, mixed results. [S]. Checked 2026-12-09.
178. Khan support, Which languages can you use for Khanmigo. https://support.khanacademy.org/hc/en-us/articles/33322691603469-Which-languages-can-you-use-for-Khanmigo-activities. Khanmigo in Spanish. [P]. Checked 2026-12-09.

**Sources the red team added (December 9, 2026)**

179. Khan blog, Need to know, summer 2025: smarter assignments and bonus practice questions. https://blog.khanacademy.org/need-to-know-summer-2025-smarter-assignments-and-bonus-practice-questions/. A bonus question can erase a single miss. [P, vendor]. Checked 2026-12-09.
180. Mathspace blog, What's new with Milo AI. https://blog.mathspace.co/whats-new-with-miloai/. Milo's answers can be translated into Spanish and read aloud (about August 2025). [P, vendor]. Checked 2026-12-09.
181. Mathspace help, Basic workbook features. https://help.mathspace.co/basic-workbook-features. Every line marked as entered, typed or handwritten; other methods accepted. [P]. Checked 2026-12-09.
182. JMAP research databases. https://www.jmap.org/htmlsupport/JMAP_RESEARCH_DATABASES.htm. 10,212 is JMAP's whole bank across its courses. [P]. Checked 2026-12-09.
183. NYCPS, Chancellor's 2025 State of Our Schools remarks (September 29, 2025). https://www.schools.nyc.gov/home/2025/09/29/chancellor-melissa-aviles-ramos-delivers-2025-state-of-our-schools-remarks. NYC Solves in "nearly 600" schools. [P]. Checked 2026-12-09.
184. NYCPS, AI guidance released (March 24, 2026). https://www.schools.nyc.gov/home/2026/03/24/new-york-city-public-schools-announces-release-of-ai-guidance-for-educators-and-school-leaders. No AI grading, placement or behavior monitoring. [P]. Checked 2026-12-09.
185. NYCPS Morning Bell, NYC schools to remain distraction-free in 2026–27 (September 10, 2026). https://www.schools.nyc.gov/about-us/news/morning-bell/contentdetails/morning-bell/2026/09/10/nyc-schools-to-remain-distraction-free-in-2026-27. The 2026–27 AI rules. [P]. Checked 2026-12-09.
186. NY Senate, Education Law § 2-d. https://www.nysenate.gov/legislation/laws/EDN/2-D. Penalties: breach, other violations, a bar of up to five years. [P]. Checked 2026-12-09.
187. Google Resource Hub (RIC One), FAQ. https://googleresourcehub.ricone.org/frequently-asked-questions. The Erie 1 BOCES DPA covers Google for much of NY. [P]. Checked 2026-12-09.
188. US Department of Education, State Support Network, Selecting evidence-based practices for Tiers 1, 2 and 3. https://www.ed.gov/teaching-and-administration/lead-and-manage-my-school/state-support-network/ssn-resources/selecting-evidence-based-practices-for-tiers-1-2-and-3-navigating-clearinghouses-and-databases. Tier 1–3 for Title I § 1003 money; other Title money can use Tier 4. [P]. Checked 2026-12-09.
189. PNAS correction to source 68. https://www.pnas.org/doi/10.1073/pnas.2518204122. Published; not read. [U]. Checked 2026-12-09, not opened.
190. Overdeck Family Foundation, Updated mission and grantmaking strategies for 2026 and beyond. https://overdeck.org/blog/introducing-our-updated-mission-and-grantmaking-strategies-for-2026-and-beyond/. Birth to grade 8. [P]. Checked 2026-12-09.
191. JMAP, standard A.REI.B.3. https://www.jmap.org/htmlstandard/A.REI.B.3.htm. JMAP writes the code with the cluster letter. [P]. Checked 2026-12-09.
192. FTC, COPPA rule statement of basis and purpose (2025). https://www.ftc.gov/system/files/ftc_gov/pdf/coppa_sbp_1.16_0.pdf. The FTC declined to write school authorization into the rule. [P]. Checked 2026-12-09.
