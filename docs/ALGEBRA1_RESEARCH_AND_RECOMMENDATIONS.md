# Algebra 1 Research and Recommendations

> **Status: research and planning document (2026-10-29). It changes no application code, tests or content files.** It is the brief's `docs/ALGEBRA1_RESEARCH_AND_RECOMMENDATIONS.md`. Its companion, *Algebra 1 implementation plan* (the brief's `docs/ALGEBRA1_IMPLEMENTATION_PLAN.md`), turns the ranked changes into one-pull-request items. Facts about the app come from code reading and read-only engine runs on `main` @ 43b8c19, engine 0.13.0. Every lesson item was checked with sympy and with the app's engine. Every threshold, timing and new mistake id in this report is a **proposal and adjustable**, not a tested setting.

Students who have failed Algebra 1, often more than once, are best helped by **explicit teaching of one move at a time, accurate error-specific feedback, practice that mixes problem types only after each type has been taught, delayed independent checks, and a human who acts on what the software sees**. They are not helped by more volume, speed, grade-based rewards or a repeat of the same course. The strongest causal evidence for this age group is human: daily in-school tutoring in Chicago raised math scores by **0.18–0.40 SD** in the published version (0.16 and 0.37 SD in the working paper) ([Guryan et al., AER](https://doi.org/10.1257/aer.20210434); [NBER w28531](https://www.nber.org/papers/w28531)). Step-based software alone shows small effects on standardized tests (**0.13** across nine studies versus 0.73 on local tests) ([Kulik & Fletcher](https://apps.dtic.mil/sti/pdfs/AD1030353.pdf)). So the Algebra Step Checker should be built as the practice-and-diagnosis half of a teacher-led intervention. The most important finding about the app is concrete. Its engine correctly flags Dulce's line `3x + 5x + 4 = 20 → 2x + 4 = 20`, then names it "Moved a term to the other side without changing its sign". No term changed sides. That one wrong name drives about eight downstream surfaces: the verdict, hints 1–3, the picture, the warm-up, the skill credited with the stumble, the tutor log, the class totals and the AI prompt. High-information feedback is the strongest feedback type in the research (d = 0.99 versus 0.24 for reward or punishment feedback; [Wisniewski et al. 2020](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full)), so fixing this diagnosis is the first change to build. The second is interleaved "which move comes first?" practice. Mixed practice beat blocked practice on a delayed test in grade 7, 74% vs 42% at 30 days ([Rohrer et al. 2015](https://gwern.net/doc/psychology/spaced-repetition/2014-rohrer-2.pdf)) and 61% vs 38% about a month later in a 787-student cluster RCT ([WWC review of Rohrer et al. 2020](https://ies.ed.gov/ncee/wwc/Study/88770)). That is exactly Dulce's "simplify or both sides?" decision. The teacher's observation that visual models help is plausible through dual coding and concrete-to-abstract fading, not "learning styles". Balance-model evidence for grades 7–9 is mixed, however ([Otten et al. 2019](https://doi.org/10.1186/s40594-019-0183-2)), so the proposed "same pan vs both pans" picture should be narrow, positive-only and faded. On incentives, the evidence favors short personal goals, private progress against one's own past, and specific process feedback. Paying for grades or test scores produced statistically zero test-score effects in the published field trials ([Fryer, QJE](https://ideas.repec.org/a/oup/qjecon/v126y2011i4p1755-1798.html)).

**How to read the evidence labels.** **(A)** marks direct evidence with struggling or low-achieving secondary students, ideally in Algebra I. **(B)** marks evidence from other ages, subjects or populations, which needs cautious adaptation. **(C)** marks a promising design idea, including every proposal of ours, that has not been tested. Outcomes are kept apart throughout: **achievement** (a posttest or grades), **retention** (a delayed test), **transfer** (a new format or context), **motivation** (self-report or free choice), **attendance/participation**, and **time in app**. Engagement is never treated as learning. An effect size is quoted only where a research note verified it, and the report says what it measures. Where only an abstract or a secondary summary was read, the report says so.

## 0. What the app does today: an exact checker whose names can mislead

### What it does well

The core loop is unusually sound for a prototype. A non-AI engine (`StepCheck.check` in `src/engine.js`) checks every line by exact computation: equations and inequalities by solution set, expressions by value at many x. It stops at the first line whose solution set changed and marks the smallest part that went wrong (`StepCheck.locate`). It never lets the AI decide right and wrong. A slip is named from a **42-entry mistake catalog**. The README's "37-entry" count is stale. Each entry carries a guiding question (hint 1) and a nudge (hint 2) (`src/problems.js`). The hint ladder has five rungs: guiding question, nudge, worked example of a *different* problem, a guided step that names the move but never the line, and a full solution. The full solution is shown only for bank problems, only after the other four rungs, and it counts as help. Every AI hint passes a leak guard and every AI example passes an engine check. "What's next?" offers a four-level planner: highlight the part, choose from a four-move menu, a picture for the move, an example with other numbers. It never gives the next line. Two picture families exist: algebra tiles, term groups, number line, symbol chips and labeled shapes for like terms, plus seven code-drawn visuals including a balance. A fading "Like terms practice" path moves from Watch to Finish to On your own. There is also a check-up, an unlock check, a **141-skill** map and bilingual (EN/ES) student text whose wording rules (two sentences at most, never "wrong" or "incorrect") are enforced by `test/wording.js`. The test record is strong for designed cases: **545/545** engine step cases, 202/202 mistake types where specified, 116/116 leak-guard cases, 892/892 bank problems valid, and **699/699** browser tests (`test/REPORT.md`, README). Privacy is built in: no accounts, no stored student work, and a class dashboard that keeps only five fields per event, as counts, deleted after 30 days.

### What it lacks

The brief expected missing rewards and progression. In fact both exist, but they reward **volume more than independence**. The XP table is `attempt: 2, fixed: 10, solved: 10, skillDone: 100, quest: 50, launch: 200` (`src/tree-config.js`). `solved` is paid on every completed problem, with or without help. The streak counts any day with one solve. The rocket gets an upgrade every two problems solved, helped or not. Independence is rewarded only through gates: "done", the daily quest, boss launches and fix XP all require no help. No speed reward exists. **Spaced review is passive.** A skill is "done" after **3 different problems solved with no help plus one step explained in at least 3 words**, all of which can happen in one sitting, and done never reverts. A "ready for a refresh" glow appears after **14 days** or a stumble. Nothing schedules a delayed check, and the click record's "later-day check" is **hard-coded "not yet"** because the app keeps nothing between visits except what a student re-enters in a save code. **Visual models** exist, but the balance (`src/visuals.js balance()`) is a static inventory of one line: "One chip per term as written on each pan … Nothing is added up." No scene contrasts regrouping inside one pan with removing from both pans, and picture cards for mistakes cover only like-terms slips on Simplify problems, never equations. **Teacher hand-off** is limited to an in-page teacher view and a tutor view that vanish when the page closes, plus a server dashboard of counts per class. There is no short summary a teacher can act on, and nothing at skill or misconception level reaches the dashboard. No real student has used it yet. `test/real/` has five made-up entries, and the artifact has been shared "with one teacher, a friend, for informal feedback on made-up work only".

### Where its feedback can mislead: Dulce's line, run through the app

Read-only runs of the engine on Dulce's case give the following.

```text
StepCheck.check('Solve 3x + 5x + 4 = 20', ['2x + 4 = 20'])
  state: 'wrong', firstWrong: 0, reason: 'changes-solutions'
  diag.tags: ['move-term-sign'], lineSolution: 'x = 8'   (correct: x = 2)
  pickMistake → 'move-term-sign'  "Moved a term to the other side without changing its sign"
  hint 1: "Moving a term to the other side really means adding or subtracting it on both sides.
           What does that do to its sign?"
  hint 2: "In {n}, find the term that changed sides. Write out what you added or subtracted on both sides."
  verdict: "Take another look at line 1 — This looks like a slip with moving a term to the other side.
            Line 1 doesn't follow from the problem."
```

The mechanism is a coincidence of solution sets. The engine names slips by re-applying buggy rules to the previous line and accepting any rule whose result has the same solution set as the student's line. Moving 3x across without a sign change gives `5x + 4 = 20 + 3x`, which also has x = 8. The misname then propagates. The coach box draws the balance for the mistake's home skill `found-one-step-equation` with the caption "Both pans must stay level. Whatever you do to one pan, do to the other." That caption reinforces the very both-sides gesture Dulce misapplied. The level-3 worked example becomes the one-step `Solve 3x = 21 → x = 7`, and the relevant `lin-combine-first` example is never reached. After three tries the warm-up serves one-step and variables-on-both-sides items, none with two like x-terms on one side. The stumble is credited to `found-one-step-equation`, and the class dashboard counts `move-term-sign`. Only level 4 is right, because it is planned from the last correct line: "Use this move on the problem: Combine like terms."

The same drift appears in variants. `6x + 3 − 2x = 19 → −8x + 3 = 19`, `5x + 3x − 4 = 12 → −2x − 4 = 12`, `2x + 7x + 1 = 19 → 5x + 1 = 19` and `20 = 3x + 5x + 4 → 20 = 2x + 4` are all named `move-term-sign`. `4x + 4x + 2 = 18 → 2 = 18` is named `arithmetic`. The same slip on a Simplify problem gets a more accurate sign-slip card, because the like-terms detectors run on Simplify problems only. Content quality shows the same pattern. The teacher's practice equation **`3(2x + 1) − 4x = 2(x − 5) + 13` is an identity** (all real numbers). Typing `x = 0` there is named `move-term-sign`. After `0 = 0`, `x = 0` is named "Added a value that doesn't work", even though x = 0 does work and what was lost is "every number". The **linear-equations boss mission `Solve 5(x − 2) + 3x = 2(4x − 7) + 4` is also an identity.** A one-side-only line (`4x + 10 = 2x + 16 → 2x + 10 = 2x + 16`) gets no tag and falls to `other`, although the catalog has `one-side-only`. Flipped slopes and an ignored x-step are named `arithmetic`. Across the 828 generated problems, the engine names 617 planted mistakes as planted, 132 differently and 79 as `other`.

These are not cosmetic issues. The feedback research below predicts that **a confident wrong label is worse than a neutral one**, because it sends a student looking for something that is not there. Over one-third of feedback interventions in the classic review *lowered* performance ([Kluger & DeNisi 1996](https://mrbartonmaths.com/resourcesnew/8.%20Research/Marking%20and%20Feedback/The%20effects%20of%20feedback%20interventions.pdf)). That prediction is class C and needs testing, but the theoretical case is strong.

## 1. Five different barriers need five different responses

Students who have repeatedly failed Algebra 1 do not share one problem, and a single "remediation" response fits none of them well. Repeating the course is weak for the lowest performers. In one California district, 44% of a cohort repeated Algebra I. Repeating raised grades by about half a letter and state test performance by a little under a third of a level ([Fong et al., REL West, via WestEd](https://www.wested.org/resource/whorepeatsalgebra/)). Press coverage of the same study reported that more than 80% of repeaters were still below proficient ([Hechinger Report](https://hechingerreport.org/california-study-finds-harm-repeating-algebra-questions-whether-benefits-anyone/)). That press account frames the results more harshly than the WestEd summary, and the study is descriptive, not causal. The five causes below call for different supports. **None of them is a diagnosis, and the app should never label a student.** It can only label a line.

**Missing knowledge** looks like misses on signed numbers, fractions or division that show up inside algebra lines. It also shows up as rapid guessing: in a middle-school Cognitive Tutor study, all eight heavy "gamers" had pretest scores of 17% or lower, and gaming correlated with lower posttests (r = −0.38) ([Baker et al. 2004](https://hci.rwth-aachen.de/materials/conferences/CHI2004/1p383.pdf)). Guessing is therefore a sign of a knowledge gap, not of character. The support is a short repair with the *same numbers*, inside the Algebra 1 task, followed by a return to the same problem. **Persistent misconceptions**, Dulce's among them, survive repetition. They need an accurate name, a contrast between the confused moves, and incorrect examples to explain. In the Algebra I Cognitive Tutor, incorrect worked examples with self-explanation improved conceptual knowledge of equation solving (A, abstract only) ([Booth et al. 2013](https://doi.org/10.1016/j.learninstruc.2012.11.002)). **Difficulty understanding instructions** responds to plain language. Linguistically simplified NAEP items raised scores most in low-level (6.7%) and average (6.6%) math classes, against 0.7% in algebra classes (B, grade 8, a testing study rather than an instruction study) ([Abedi & Lord 2001](https://scispace.com/pdf/the-language-factor-in-mathematics-tests-1o16uxplej.pdf)). Double-dose algebra's long-run gains were concentrated among weak readers ([Cortes, Goodman & Nomi](https://bpb-us-e2.wpmucdn.com/sites.uci.edu/dist/1/1159/files/2021/03/Cortes-Goodman-Double-Dose.pdf)). **Anxiety** acts like a second task that eats working memory, and it hurts most on the most demanding multi-step items. Anxious participants also rushed and traded accuracy for speed (B, mostly undergraduates) ([Ashcraft & Krause 2007](https://www.andrews.edu/ceis/gpc/faculty-research/montagano-research/working_memory_math.pdf)). That argues for one step at a time, no timers, and practice that builds actual success. Brief expressive writing before tests has mixed replications ([Scheibe et al. 2022](https://escholarship.org/content/qt7378s5s2/qt7378s5s2.pdf)), so it is optional at most. **Disengagement after repeated failure** responds best to short, attainable goals and private, self-referenced progress (Section 5). It does not respond to public comparison.

| Cause | What it looks like in the app | Support that fits (evidence class) | What the app does | When the teacher steps in |
|---|---|---|---|---|
| Missing knowledge (e.g., −3 − 5, fractions) | `sign-slip`, `arithmetic`, `add-across-fractions` on a foundation home skill; rapid guessing | Explicit instruction (RtI rec. 3, **Strong**, grades 1–8); number line (B); repair inside the task (C) | 2–3 repair items with the same numbers, then back to the same line | Repair misses twice → teacher decides whether a separate unit is needed |
| Persistent misconception (Dulce) | The same mistake id on the same move across problems | Accurate diagnosis + contrast + incorrect examples (A: Booth 2013); sequential then interleaved (A/B) | Correct name, substitution check, picture contrast, "which move first?" practice | Same id twice in a session → a 3-minute re-teach with objects (proposal) |
| Instructions / reading load | Stuck before line 1; hint opened with no attempt; misreads a story | Plain language (B: Abedi & Lord); explicit math vocabulary (**Strong**, K–6) | Two named moves used consistently; read-aloud via the screen reader; stories at about grade 6 | Teacher reads the problem aloud; checks key words |
| Anxiety | Long idle, then rapid changes; avoids "Check"; quits after a flag | Reduce working-memory load, no timers (B); study habits that counter avoidance (A/B: Pizzie & Kraemer 2023) | No timers; one step per line; neutral copy; hint 1 always available | Teacher notices quitting patterns; private conversation, not app messaging |
| Disengagement after failure | Few checks; skips; clicks to the bottom rung | Proximal goals (B: Bandura & Schunk); private progress; relevance written by the student (A/B: Hulleman & Harackiewicz) | Choose a 1-session goal; "then vs now" on the same skill; no leaderboards | The relationship lives with the teacher; the app supplies evidence of progress |

Documented learning disabilities and attention difficulties cut across all five. The best-supported components for students with LD are explicit instruction and taught heuristics. Effects in that meta-analysis ranged from 0.21 to 1.56, and the per-component values could not be verified ([Gersten et al. 2009](https://education-eng.macam.ac.il/print/1568)). The app's one-line-at-a-time format already limits working-memory load. Its job is to avoid adding load: one picture at a time, no decorative elements, captions next to the thing they label.

## 2. Evidence rules: what each rating and number actually means

The evidence base is thinner for this exact population than its reputation suggests, so ratings are preserved recommendation by recommendation.

| Source (year; population) | Recommendation | Official rating |
|---|---|---|
| WWC Practice Guide 20, *Teaching Strategies for Improving Algebra Knowledge* (2015, rev. 2019; grades 6–12, general classrooms) ([PG 20](https://ies.ed.gov/ncee/wwc/practiceguide/20)) | 1. Use solved problems to analyze algebraic reasoning | **Minimal** |
| | 2. Teach students to use the structure of algebraic representations | **Minimal** |
| | 3. Teach students to intentionally choose from alternative strategies | **Moderate** |
| WWC Practice Guide 2, *RtI for Elementary and Middle Schools* (2009; grades 1–8) ([PG 2](https://ies.ed.gov/ncee/wwc/PracticeGuide/2)) | 1. Universal screening | Moderate |
| | 2. Focus on whole numbers (K–5) and rational numbers (4–8) | Minimal |
| | 3. Explicit and systematic instruction | **Strong** |
| | 4. Word problems built on common underlying structures | **Strong** |
| | 5. Visual representations | Moderate |
| | 6. About 10 minutes per session on fluent fact retrieval | Moderate |
| | 7. Monitor progress | Minimal |
| | 8. Motivational strategies in tier 2/3 | **Minimal** |
| WWC Practice Guide 26, *Intervention in the Elementary Grades* (2021; **K–6 only**) ([summary](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC-PraxGuide-Elementary-Math-Summary-508c.pdf)) | 1. Systematic instruction; 2. Clear, concise math language; 3. Concrete and semi-concrete representations; 4. Number line; 5. Word problems; 6. Timed activities for fluency | The official summary rates **all six Strong**. None of its evidence comes from high school students. |
| WWC Practice Guide 19, *English Learners* (2014; K–8, not math-specific) ([PG 19](https://ies.ed.gov/ncee/wwc/PracticeGuide/19)) | 1. Intensive academic vocabulary; 2. Oral and written language in content; 3. Structured writing; 4. Small-group intervention | Strong; Strong; Minimal; Moderate |

The algebra guide has **no recommendation rated strong**. "Minimal" means the panel judged a practice sound but found thin causal evidence. It does not mean the practice fails. Strategy choice, the recommendation closest to Dulce's need, is the best-rated one (**Moderate**). The strongest ratings for struggling students come from younger grades, so applying them to teenagers who failed Algebra I is class B. The REL Central Algebra Toolkit is a professional-development resource built on PG 20, with PLC modules and a Plan-Do-Study-Act tool. It is not evidence of impact, though its tools fit a small pilot ([REL toolkit](https://ies.ed.gov/ncee/rel/algebra-middle-and-high-school/)).

Several numbers in the literature disagree between versions, and this report reconciles them as follows. **Guryan et al.** report 0.18–0.40 SD on the published AER page and +0.16 SD (RCT 1) and +0.37 SD (RCT 2) in the NBER working paper. The report cites the published range and notes the working-paper figures ([AER](https://www.aeaweb.org/articles?id=10.1257/aer.20210434); [NBER](https://www.nber.org/papers/w28531)). **Rohrer et al. 2020**: the raw delayed-test scores were 61–62% (interleaved) vs 37–38% (blocked), and the WWC lists an improvement index of +31 ([WWC](https://ies.ed.gov/ncee/wwc/Study/88770)). The commonly quoted **d ≈ 0.83 was not read in the primary text**. It is secondary-sourced through two summaries quoting the paper ([Matuschak notes](https://notes.andymatuschak.org/zRY97sYVywAXpocmqGiv6aL6TM7aA6ZK49Y2); [Structural Learning](https://www.structural-learning.com/research-briefings/mix-it-up)). **Ratinho et al.'s** gamification meta-analysis is dated **2026, *Educational Psychology Review* 38, article 16** on the publisher page; the brief cites 2025 ([Springer](https://doi.org/10.1007/s10648-025-10108-1)). **Fryer's** student-incentive trials: the *published QJE version* reports that the impact on state test scores "is statistically zero, in each city" ([IDEAS/RePEc](https://ideas.repec.org/a/oup/qjecon/v126y2011i4p1755-1798.html)). The familiar "input incentives worked, output incentives did not" framing comes from the *NBER working paper*, which also included a Washington DC site that the QJE version omits ([NBER w15898](https://www.nber.org/papers/w15898)). **Kluger & DeNisi** report a weighted mean d = 0.41, which Wisniewski et al. cite as 0.38. The report uses the original. Numbers the research notes marked NOT VERIFIED are not quoted: VanLehn's tutoring comparisons, Gersten's per-component effects, the Barroso pooled anxiety correlation, and the Witzel and Jitendra effect sizes, among others.

An effect size is a difference between groups in standard-deviation units. **d** and **g** compare group means. "SD on test scores" from the economics trials is the same idea on a standardized test. EEF "months of progress" is a translation of a pooled effect into school time. Each number below says which outcome it measured, because a d on free-choice motivation is not a d on achievement.

## 3. Explicit teaching, accurate feedback and later mixing outperform discovery and volume

### Explicit instruction is the default, and "explicit" includes when to use a move

For students with weak prior knowledge, explicit and systematic instruction (modeling with think-alouds, small steps, guided practice, then gradual release) is the best-supported starting point. The 2009 RtI guide rates it **Strong** for grades 1–8 ([PG 2](https://ies.ed.gov/ncee/wwc/PracticeGuide/2)). The LD meta-analysis singles out explicit instruction and taught heuristics as the components that raised effects most (A/B; [Gersten et al. 2009](https://education-eng.macam.ac.il/print/1568)). A heuristic in that sense is a general strategy plus the knowledge of *when* to apply it, which is exactly what Dulce lacks. Direct Instruction curricula show positive effects across 328 studies, though many studies were developer-linked and the abstract gives no math-specific effect (B; [Stockard et al. 2018](https://scholarsbank.uoregon.edu/items/9c5db747-52be-4bd8-8771-b05d0f7c0b01/full)). The cognitive-load argument against discovery-first teaching for novices is theoretical, not new data (B; [Kirschner, Sweller & Clark 2006](https://eric.ed.gov/?id=EJ736299)). The course's own slide frames the same cycle as assess → teach → practice with feedback → assess → apply, and the session in Section 6 follows it. The app's role in that cycle is the guided and independent practice. The teacher's role is the first model and the think-aloud.

### Worked and incorrect examples help, as long as they fade and novices study them one at a time

Worked examples with self-explanation prompts, added to Algebra I Cognitive Tutor practice on two-step equations, improved conceptual understanding. *Incorrect* examples, alone or paired with correct ones, "may be especially beneficial" for conceptual knowledge (A, abstract only; effect sizes not accessible) ([Booth et al. 2013](https://doi.org/10.1016/j.learninstruc.2012.11.002)). This directly supports showing a named incorrect step such as Dulce's "−3x under the 3x and the 5x" and asking why the equation changed. Comparison needs care. Comparing two *solution methods* side by side helped seventh graders' procedural knowledge and flexibility ([Rittle-Johnson & Star 2007](https://eric.ed.gov/?id=EJ772031)). But **students who could not attempt algebra at pretest learned more from studying examples one after another, or from comparing problem *types*, than from comparing methods** ([Rittle-Johnson, Star & Durkin 2009](https://eric.ed.gov/?id=EJ860917); [2017 chapter](https://cdn.vanderbilt.edu/t2-my/my-prd/wp-content/uploads/sites/3147/2020/01/RittleJohnson_Star_Durkin_2017_ComparisonChapter.pdf)). A year-long classroom trial of comparison materials in Algebra I was **null**, with light implementation (A; chapter summary). Guidance must also fade. The advantage of worked examples disappears and then reverses as expertise grows (the expertise reversal effect) (B; [Kalyuga et al. 2003](https://scispace.com/pdf/the-expertise-reversal-effect-5y3mqyx7oo.pdf)). One replication found reversal on transfer but not retention ([Rey & Fischer 2013](https://dx.doi.org/10.1007/s11251-012-9237-2)). The design consequence for Dulce is to teach "simplify one side" and "same to both sides" as two labeled moves first, then compare the two *problem types* (Section 4).

### Concrete and visual models work when they are guided, plain and faded

Across 55 studies, manipulatives beat symbols-only instruction by **d = 0.37**. Recall of what was taught gained 0.59, but **transfer gained only 0.13**. Effects were smaller for older, formal-operational learners (0.16), and high instructional guidance raised the benefit (0.46 vs 0.29), except on transfer (B; [Carbonneau et al. 2013](https://doi.org/10.1037/a0031084)). Bland materials beat rich ones for retention and problem solving. Explicit concrete-representational-abstract (CRA) teaching of algebraic transformations helped grade 6–7 students with or at risk for LD on a posttest and a follow-up. That study was quasi-experimental and its effect size was not verified (A; [Witzel et al. 2003](https://doi.org/10.1111/1540-5826.00068)). A review of algebra interventions for students with LD found g = 0.48 across 15 studies (A; [Watt et al. 2016](https://doi.org/10.1177/0022219414564220)). One small RCT of CRA fraction pre-teaching showed **no** effect on an algebra measure (A, null; [WWC review](https://ies.ed.gov/ncee/wwc/study/87461)). Concreteness fading moves deliberately from the physical to the pictorial to symbols. It is the recommended guard against a visual becoming a crutch (B; [Fyfe et al. 2014](https://doi.org/10.1007/s10648-014-9259-1)).

The **balance model** is the weakest link for this population. A systematic review of 34 studies found it "very difficult to draw unequivocal conclusions." Results were more often positive for young students new to equations and more often mixed or negative for **grades 7–9 with drawn balances used for every equation type**. The model breaks with negatives and subtraction (B; [Otten et al. 2019](https://doi.org/10.1186/s40594-019-0183-2)). In an eighth-grade teaching study the balance gave an "operative mental image" of doing the same to both sides, but negatives caused many errors (A, qualitative; [Vlassis 2002](https://doi.org/10.1023/A:1020229023965)). Thirteen-year-olds taught a balance method did no better on the posttest than those taught an inverse method (B, abstract only; [Ngu & Phan 2016](https://doi.org/10.1080/1554480X.2015.1047836)). The closest research to SolveMe Mobiles is a descriptive six-lesson study with fifth graders and no comparison group ([Otten et al. 2019, mobile](https://ipabo.nl/publicatie/developing-algebraic-reasoning-in-primary-school-using-a-hanging-mobile-as-a-learning-supportive-tool)). **No evaluation of SolveMe Mobiles itself was found.** What the balance does carry is the *relational* meaning of "=". Only 31% of eighth graders in one school defined "=" relationally, and relational understanding predicted correct equation solving even after controlling for math percentile. That evidence is correlational ([Knuth et al. 2006](https://alibali.psych.wisc.edu/wp-content/uploads/sites/371/2018/02/KnuthStephensMcNeilAlibali2006.pdf)). Among Algebra I students, equal-sign knowledge gains predicted procedural learning (added R² = .22), and negative-sign knowledge did the same (added R² = .12) (A, small correlational; [Booth & Koedinger 2008](https://pact.cs.cmu.edu/pubs/BoothKoedingerCogSci2008.pdf)).

The teacher's observation that students understand better with x-terms shown as tiles, boxes or a balance is consistent with **dual coding**: a symbol and a matching picture, placed next to each other, give two routes to the same meaning and reduce what must be held in working memory. It is also consistent with **concrete-to-abstract sequencing**. It is **not evidence for "visual learners."** The learning-styles hypothesis lacks the required interaction evidence ([Pashler et al. 2008](https://doi.org/10.1111/j.1539-6053.2009.01038.x)), and a direct test with adults found no meshing benefit ([Rogowsky et al. 2015](https://doi.org/10.1037/a0037478)). Every student should get the picture-to-symbol link, and then every student should get it faded. Multiple representations carry translation costs and often fail to deliver ([Ainsworth 2006](https://doi.org/10.1016/j.learninstruc.2006.03.001)), so the app should show **one model per move**, never the balance, tiles and a number line at once. Mayer's multimedia principles (coherence, signaling, contiguity) point the same way, but their effect sizes were not retrieved in this research ([Cambridge Handbook chapter](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/C98AB3A6CE760DD63C048936EA0B3B44)). The proposed "same pan vs both pans" contrast is therefore a **class C design proposal**, for positive-term equations only and faded quickly. Its value, if any, is in showing *the difference between two actions*, not in the scale itself.

### Feedback: high-information and task-focused, never person-focused

Feedback has a moderate average effect with a wide spread. Kluger & DeNisi found d = 0.41 across 607 effects, with **over one-third of interventions lowering performance**. Feedback that drew attention to the self did the harm (B; [Kluger & DeNisi 1996](https://mrbartonmaths.com/resourcesnew/8.%20Research/Marking%20and%20Feedback/The%20effects%20of%20feedback%20interventions.pdf)). In the 2020 re-analysis of 994 education effects, d = 0.48. **High-information feedback** (what, why, what next) reached d = 0.99, corrective feedback 0.46, and reward or punishment feedback 0.24. Seventeen percent of effects were negative, and most of the negative motivational effects came from uninformative rewards (B; [Wisniewski et al. 2020](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full)). The EEF puts feedback at **+6 months**, digital feedback at +4 and secondary at +5, and notes that low attainers benefit more from explicit feedback (B; [EEF Feedback](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/feedback)). At scale, step-based tutors that give error-specific feedback show modest Algebra I effects. Cognitive Tutor Algebra I had no effect in year 1 and about +0.2 SD in year-2 high schools ([Pane et al. via Israni et al.](https://arxiv.org/pdf/1802.08616)), while the WWC review of the same trial reports **no statistically significant positive findings** ([WWC 82197](https://ies.ed.gov/ncee/WWC/Study/82197)). ASSISTments homework raised grade-7 scores by g = 0.18, and by **0.29 for students at or below the median prior achievement**, with teacher training and coaching bundled in (A/B; [Roschelle et al. 2016](https://core.ac.uk/download/217066368.pdf)). Weak ITS implementations had a median effect of −0.01 ([Kulik & Fletcher](https://apps.dtic.mil/sti/pdfs/AD1030353.pdf)). **No study was found that compares misconception-specific labels with generic "check this line" feedback in Algebra I.** That comparison is a pilot question (C).

Measured against "identify the error, say why it matters, give a next step", the app's hint ladder does well on the next step and on not giving answers. It is fragile on identification.

| Rung (today) | Identifies the error? | Says why it matters? | Gives a next step? | Gap and proposal |
|---|---|---|---|---|
| Verdict on Check ("Take another look at line n… a slip with {what}. Line n doesn't follow from …") | Yes, by name, when the name is right | Partly: "doesn't follow" | No | When the name is a guess, it misleads. Add the substitution fact the engine already computes ("x = 2 gives 20 = 20 in the problem but 8 = 20 in line 1"), which needs no label (C) |
| 1 Guiding question (catalog `question`) | Via the catalog id | Sometimes | As a question | Inherits the misname; fix the diagnosis first |
| 2 Nudge (catalog `nudge`) | Points to a place | Rarely | Yes | Same dependency |
| 3 Worked example of a different problem | No | By model | Yes | Chosen by the mistake's home skill, so a misname gives an irrelevant example |
| 4 Guided step (move from the last correct line) | No | Names the move's purpose | **Yes, and robust** | Keep; it is independent of the label |
| 5 Full solution (bank only, counts as help) | No | No | Shows all | Gate it behind a try at rung 4 and send repeated use to the teacher; never penalize it (C) |

### Spacing, retrieval and interleaving: strong in principle, so measure them on delayed tests

Practice testing and distributed practice are rated **high utility**, and interleaving and self-explanation **moderate** (B; [Dunlosky et al. 2013](https://doi.org/10.1177/1529100612453266)). The moderate rating predates the classroom interleaving trials. In seventh-grade classrooms, interleaved practice beat blocked practice on delayed, unannounced tests. In Rohrer et al. 2015 the scores were 80% vs 64% at 1 day (d = 0.42) and **74% vs 42% at 30 days (d = 0.79)** ([PDF](https://gwern.net/doc/psychology/spaced-repetition/2014-rohrer-2.pdf)). In the 2020 preregistered cluster RCT of 787 students they were **61% vs 38%** about a month later, and the effect held for all 15 teachers ([WWC](https://ies.ed.gov/ncee/wwc/Study/88770)); the d ≈ 0.83 for that trial is secondary-sourced. In both trials **each skill was taught first, students got feedback, and mixed sheets took longer.** The authors' mechanism is the one Dulce needs: "Interleaved practice requires students to choose a strategy on the basis of the problem itself." Interleaving helps most when categories look alike (B; [Carvalho & Goldstone 2014](https://doi.org/10.3389/fpsyg.2014.00936)), and "combine on one side" versus "same to both sides" problems look very alike. Spacing math procedures has positive college evidence that carried into the next course ([Hopkins et al. 2016](https://doi.org/10.1007/s10648-015-9349-8)). It also has clear **nulls**: no 6-week benefit for third graders ([Barzagar Nazari & Ebersbach 2019](https://doi.org/10.1002/acp.3485)) and no robust effect for adults learning a procedure ([Ebersbach & Barzagar Nazari 2020](https://doi.org/10.3389/fpsyg.2020.00811)). Review intervals are therefore proposals to test with delayed checks, and mixing should come only after each move is secure, because a beginner faced with a mixed set before either move is learned has nothing to choose between.

### Mastery needs independence, a later check and an exit from endless remediation

Mastery learning averages **+5 months** but only **+3 in secondary**, with **low evidence strength**. The EEF advises a high success threshold (about 80–90%) and warns that **self-paced versions are much less effective** and that low attainers need extra support (B; [EEF Mastery learning](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/mastery-learning)). In ASSISTments data, 3 correct in a row predicted the next item well, but **5 in a row predicted a transfer item better (about 73% vs 57% accuracy)** (B, a short poster; [Kelly et al. 2015](https://www.educationaldatamining.org/EDM2015/proceedings/poster630-631.pdf)). "Wheel-spinning" (more than 10 problems without mastery) affected about 38% of student-skill attempts in Beck & Gong's data. Once a retention test was included, 9.1% of all pairs were unproductive. The strongest predictors were hint avoidance combined with repeated bottom-out hints, and massed practice (B, correlational; [Kai et al. 2018](https://jedm.educationaldatamining.org/index.php/JEDM/article/view/210)). Even Cognitive Tutor promoted 13–15% of sections without mastery after the problems ran out ([Israni et al.](https://arxiv.org/pdf/1802.08616)). The app's "done" rule (3 clean solves plus an explanation, possible in one sitting, never reverting) is massed mastery with no delayed check. Section 6 proposes adjustable criteria and a safeguard that switches the explanation and calls the teacher instead of serving more of the same.

### Vocabulary, schemas and metacognition: name the two moves, and ask one question

Clear, concise math language is rated **Strong** for K–6 ([PG 26 summary](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC-PraxGuide-Elementary-Math-Summary-508c.pdf)), and intensive academic vocabulary is **Strong** for English learners K–8 ([PG 19](https://ies.ed.gov/ncee/wwc/PracticeGuide/19)). For teenagers both are class B. The practical application is to use **two fixed move names** ("Combine like terms" on one side, "Undo adding or subtracting (on both sides)") in every hint, picture and lesson. Schema-based word-problem instruction improved proportional problem solving for 806 seventh graders with problem-solving difficulty, with gains held at 9 weeks (A, effect size not verified; [Jitendra et al. 2017](https://doi.org/10.1177/0022219416629646)). The EEF rates metacognition and self-regulation at **+7 months** (secondary +7). It recommends teaching planning, monitoring and evaluating explicitly and *subject-specifically* (B; [EEF Metacognition](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/metacognition-and-self-regulation)). The math-specific IMPROVE method outperformed controls in grade 7 ([Mevarech & Kramarski 1997](https://cris.biu.ac.il/en/publications/improve-a-multidimensional-method-for-teaching-mathematics-in-het/)). The course's plan → do → monitor → evaluate → adapt routine has no direct test. Its subject-specific form for Dulce is one self-check question asked before each line (C): **"Am I rewriting one side, or adding or taking away something new?"**

### What needs a human

The strongest direct evidence for adolescents far behind is human, daily and in school. Saga tutoring paired trained paraprofessionals 2-on-1 with students in a daily 45–50-minute class period. It raised math scores 0.18–0.40 SD and improved math and non-math grades, at **$3,500–$4,300 per student**, and the authors credit personalization rather than mentoring (A; [Guryan et al.](https://doi.org/10.1257/aer.20210434); [IPR](https://www.ipr.northwestern.edu/news/2021/study-high-dosage-tutoring.html)). Tutoring overall averages 0.37 SD, with teacher and paraprofessional tutors outperforming volunteers, and math effects tend to be larger in later grades (B; [Nickow et al. 2020](https://www.nber.org/papers/w27476)). Double-dose algebra in Chicago had small test effects but raised freshman algebra GPA (+0.43), five-year graduation (+12.1 points) and college enrollment (+10.8). The gains were concentrated among poor readers, and "test score effects under-predict attainment effects" (A, regression discontinuity; [Cortes, Goodman & Nomi](https://www.nber.org/papers/w20211)). An app cannot assume these effects. Scheduled dosage, a consistent adult, accountability and live adaptation are human ingredients. What the app can do is make the human's 10–15 minutes count: accurate diagnosis, practice that doesn't need the adult at every line, and a summary the adult can act on in 30 seconds.

### Anxiety, choice and mindset are supports, not substitutes

Choice raises intrinsic motivation (d ≈ 0.30–0.36), effort and perceived competence, but **not subsequent learning (d = 0.10, not significant)**. It works best with 2–4 options ([Patall et al. 2008](https://selfdeterminationtheory.org/wp-content/uploads/2019/10/2008_PatallCooperRobinson_PsychBulletin.pdf)). For highly math-anxious high-school students, a study-skills intervention built on self-testing and reducing avoidance was linked to higher grades. A cognitive-reappraisal intervention did less ([Pizzie & Kraemer 2023](https://doi.org/10.1038/s41539-023-00188-5)). Growth-mindset interventions average d = 0.05–0.08 ([Macnamara & Burgoyne 2023](https://doi.org/10.1037/bul0000352); [Sisk et al. 2018](https://englelab.gatech.edu/articles/2018/Sisk,%20Burgoyne%20et%20al.%20(2018)%20-%20Mindset%20and%20Academic%20Achievement.pdf)). The largest credible effect is +0.10 GPA points for lower-achieving ninth graders in supportive contexts ([Yeager et al. 2019](https://www.nature.com/articles/s41586-019-1466-y)), and the at-risk subgroup claims are actively disputed. Mindset messages are a minor add-on to effective teaching. Confidence that lasts comes from **actual success on hard-for-me items**, made visible.

### When methods backfire

| Backfire condition | Evidence | What the app and teacher should do |
|---|---|---|
| Too much discovery before foundational instruction | Theoretical argument for novices (B: Kirschner et al.); explicit instruction **Strong** in RtI guide | Teacher models first; the app's Explore mode follows the model, not the other way round |
| Too many representations or strategies at once | Comparing methods hurt novices (A/B: Rittle-Johnson et al. 2009); translation costs (B: Ainsworth) | One model per move; teach the two moves separately before mixing; compare problem *types* |
| Visuals that become a crutch | Transfer d = 0.13 for manipulatives, 0.00 under high guidance (B: Carbonneau); balance weakest for grades 7–9 (B: Otten) | Planned fading; mastery checks are symbol-only and include new formats |
| Guessing through multiple choice | **No source retrieved on multiple-choice guessing.** Rapid guessing marks low prior knowledge (A/B: Baker 2004) | Students type lines; the "which move first?" sort asks for a one-sentence reason; rapid changes trigger instruction, not a penalty |
| Repetitive drills without understanding | **No direct source retrieved.** Note: timed fluency activities are rated **Strong** for K–6, which cuts against a blanket anti-drill claim | Short practice after meaning is established; vary problem types; no timers for this population (anxiety, B) |
| Hints that reveal every answer | Hint abuse on 36% of actions (14% with rapid repeats collapsed) (A/B: Aleven et al. 2006); bottom-out patterns predict wheel-spinning (B: Kai et al.) | Keep the answer-safe rungs; gate rung 5; route repeated rung-5 use to the teacher |
| Comparison of methods for true novices | Novices learned less (A/B) | Sequential study first; comparison only with a teacher take-away |
| Worked examples for students who no longer need them | Expertise reversal (B) | Fade rung 3 as independent solves accumulate |
| Uninformative or self-focused feedback; inflated praise | Over one-third of effects negative (B); inflated praise lowered challenge-seeking in low-self-esteem children (B: Brummelman 2014, secondary summary) | Specific, line-referenced copy; no "you're great at this" |
| Self-paced mastery without support; endless remediation | EEF (B); wheel-spinning (B) | Attempt cap with a switch of explanation and a teacher flag |

## 4. Algebra 1 barriers and three lesson sequences

### Barrier map: the meanings of "=" and "−" carry the most weight

The best-supported Algebra 1 barriers are conceptual. Students read "=" as "do something", and they treat the negative sign as something that can drift away from its term. Both predict equation-solving *learning* in Algebra I, not only performance ([Booth & Koedinger 2008](https://pact.cs.cmu.edu/pubs/BoothKoedingerCogSci2008.pdf); [Knuth et al. 2006](https://alibali.psych.wisc.edu/wp-content/uploads/sites/371/2018/02/KnuthStephensMcNeilAlibali2006.pdf); [Kieran 1981](https://doi.org/10.1007/BF00311062)). For slope, students treat rise and run as two separate numbers rather than one rate, and they can run "rise over run" fluently without meaning ([DeJarnette & Hord 2019](https://par.nsf.gov/servlets/purl/10149116)). For systems, exponents, polynomials, factoring and quadratics, **no research sources were gathered in this pass**. The rows for those topics rely on the app's own mistake catalog and are labeled C.

| Topic | Common barrier | Evidence | Support (proposal unless rated) | App hook today |
|---|---|---|---|---|
| Signed numbers, fractions, order of operations | Negative sign detached from its term; adding tops and bottoms; −3² vs (−3)² | A: negative-sign knowledge predicts Algebra I learning (Booth & Koedinger); number line **Strong** K–6 | Number line and tile repair with the *same numbers* as the student's line | `sign-slip`, `add-across-fractions`, `fraction-divide-flip`, `order-of-operations`, `negative-square`; number-line card |
| Variables, expressions, meaning of "=", substitution | "=" read as "the answer comes next"; no habit of checking by substitution | A/B: Knuth 2006; Booth & Koedinger 2008; Lima & Tall 2008 (students "rarely checked by substitution") | Ask "is it still the same equation?" and check with a number | Engine already computes substitution facts but does not show them |
| Combining like terms, distributive property | Conjoining (3 + x → 3x); sizes added, signs ignored; partial distribution | Error categories coded in Algebra I (Booth & Koedinger); manipulatives with guidance (B) | Lesson 1: tiles with zero pairs, faded | `combine-unlike`, `sign-slip` (via `combine-added`/`combine-sign`), `distribute-partial`, `distribute-negative`; tiles, term groups |
| Linear equations and inequalities, variables on both sides; **simplify one side vs same to both sides** | Moving symbols as objects; "placing underneath" mal-rules; operating on one side only | A/B: 27 of 68 students made mal-rule errors (Lima & Tall); equality errors tied to weak "=" (r = −.30) | Lesson 2: two named moves, the one question, the same-pan/both-pans contrast, the interleaved sort | `move-term-sign`, `one-side-only` (no detector fires), `inverse-operation`; Dulce misnamed |
| Slope, intercepts, functions; tables, graphs, equations | Rise and run as two numbers; ignoring an x-step other than 1; flipped ratio | A/B: DeJarnette & Hord 2019 (students with LD) | Lesson 3: one rate per 1 step in x across three linked views | `tableGraph` picture; slope ids only *proposed* in `data/skills.json`; flipped slope named `arithmetic` |
| Systems, exponents, polynomials, factoring, intro quadratics | (C) Catalog slips: `elimination-alignment`, `exponent-rules`, `square-binomial`, `factoring`, `zero-product`, `forgot-plus-minus`, `lost-solution` | None gathered | Same pattern: name the move, show one picture (area model for products), fade | Catalog entries exist; `area` and `parabola` visuals |
| Word problems and transfer | Reading load; writing the equation from a story | A: schema-based instruction (Jitendra 2017); **Strong** for word-problem structure (grades 1–8 and K–6) | Short, plain stories; a schema sketch; student writes the equation | Word-problem targets; stories in `src/strings.js` |

### Repair prerequisites inside the Algebra 1 task

The best causal evidence for struggling ninth graders, double-dose algebra, *added* Algebra 1 time rather than pulling students back to earlier courses ([Cortes, Goodman & Nomi](https://www.nber.org/papers/w20211.pdf)). An observational analysis of grade 3–5 classrooms found that brief prerequisite reviews embedded in grade-level lessons went with 27% more grade-level topics mastered than reteaching earlier-grade lessons did. The reporter notes this "isn't proof" ([Hechinger Report on Zearn/TNTP](https://hechingerreport.org/proof-points-when-remedial-education-gets-woven-into-class-time/)). A small RCT of separate CRA fraction pre-teaching showed no transfer to an algebra measure ([WWC](https://ies.ed.gov/ncee/wwc/study/87461)). The proposed rule (C) follows from these. When a flagged line's mistake has a foundation home skill (for example `sign-slip` → `found-integer-add-sub`), the app gives 2–3 repair items using the *same numbers* as the line. For −3x − 5x, that means −3 − 5 on a number line. The student then returns to the same line. A separate earlier-grade unit happens only if the repair misses twice, and then the teacher decides. The app's warm-up mechanism already provides the frame. The change is to draw repair items from the student's own numbers.

### Why "move it across and change the sign" hides the reasoning, and how it may produce Dulce's error

Among 68 Brazilian students aged 15–16, solving was described as "pick up a number and put it to the other side of the equals sign changing its sign." "Not one student explicitly articulated any understanding of mathematical reasons," and 27 made systematic mal-rule errors, including placing a term "underneath" incorrectly ([Lima & Tall 2008](https://core.ac.uk/download/49008.pdf)). The authors call transposing "a fragile form of procedural embodiment" and recommend focusing on the *effect* of each action. Dulce's written form, "−3x" placed under terms, is the vertical layout of a both-sides move. A plausible reading (C, not shown for her case) is that she stored "write the opposite under a term to get rid of it" as a procedure without its condition, *under both sides*. Lima & Tall call this kind of misleading prior idea a "met-before". Two features follow for every hint and lesson. First, avoid "move" and "change the sign" language. Second, teach a self-check that needs no shortcut: rewriting a side (combining, distributing, reordering) keeps that side's value, so the other side is untouched, while adding or taking away something new changes a side's value, so it must happen to both sides. Substitution is a check students can own. If x = 2 makes the problem true and makes line 1 false, line 1 changed the equation.

### How the three lessons were checked

All three sequences below are **design proposals**, untested with students. Every answer, worked line and practice equation was checked with sympy: 18 expression items (25 steps), 33 equation items (80 steps), 19 slope and table items, and 7 planted-mistake lines. There were **0 failures**. Every equation has exactly one solution except one deliberately labeled identity. A negative control confirmed that the checker catches planted errors (6/6). All 64 solution paths written in formats the app reads reach state `complete` in the app's own engine. The engine does not parse free-text "Find the slope of the line through …" prompts, so slope items use the app's `Simplify (y2 − y1)/(x2 − x1)` format. Student-facing messages (lines starting with ">") passed an automated copy check: two sentences at most, none of the words "wrong", "incorrect" or "failed", and an approximate reading grade with mean 3.0 and maximum 6.9 on a heuristic syllable count. Each lesson is three sessions of about 12–15 minutes (proposal): session 1 is diagnostic, teach, worked example and guided practice; session 2 is independent practice; session 3, a few days later, is a fading check and transfer. The delayed review comes at least a week later, mixed with other skills. The teacher runs the first five concrete minutes with physical tiles or a drawn balance, and the app takes over for line-by-line practice.

---

#### Lesson 1 (design proposal): Combining like terms with negative coefficients, using tiles and zero pairs

App skill `found-combine-like-terms` (prereq `found-integer-add-sub`); move **Combine like terms**; mistake ids `combine-unlike`, `sign-slip` (tags `combine-added`, `combine-sign`), `dropped-variable`, `like-terms-exponent`, `changed-type`.

**1. Diagnostic (5 items, about 3 minutes)**

| # | Item | Answer | What a miss suggests |
|---|---|---|---|
| D1 | −5 + 3 | −2 | signed-number gap → number-line repair |
| D2 | −4 − 6 | −10 | signed-number gap |
| D3 | Simplify 2x + 3 + x | 3x + 3 | like-terms idea (x means 1x) |
| D4 | Is 3 + x the same as 3x? Try x = 2. | No: 3 + 2 = 5, but 3·2 = 6 | conjoining |
| D5 | Simplify 4x − 7x | −3x | signs on x-terms |

Routing (proposal): misses only on D1–D2 → 2–3 signed-number repair items with the same numbers, then continue; misses on D3–D5 → full lesson; all correct → independent practice.

**2. Accessible explanation**
> A term is a number with its sign, and maybe a letter, like −6x or +2. Terms of the same kind can be put together, and x-terms go with x-terms.

> A positive tile and a negative tile of the same kind make zero. Take those zero pairs away, and count what is left.

**3. Visual: algebra tiles with zero pairs** (the app's existing tiles and term groups). A long bar is an x tile and a small square is a 1 tile. Positive tiles are solid. Negative tiles have a dashed border and a "−" inside, never color alone. Terms are laid out in written order, each sign attached to its tiles.

| Visual action | Algebra step |
|---|---|
| Slide all x tiles into one row and all 1 tiles into another (nothing added or removed) | Reorder by kind: 2x − 6 − 5x + 4 → 2x − 5x − 6 + 4 |
| Pair one solid x with one dashed x, remove the pair | +x + (−x) = 0 |
| Count the x tiles left and their style | the x-term of the answer (−3x) |
| Same for 1 tiles | the number of the answer (−2) |
| An x tile and a 1 tile never pair | 3x and 2 cannot be combined |

**4. Worked example.** Simplify 2x − 6 − 5x + 4. Line 1: 2x − 5x − 6 + 4. Line 2: −3x − 2. Think-aloud: "−5x is one term. The minus belongs to the 5x. I make 2 zero pairs with the x tiles, and 3 dashed ones are left, so −3x."

**5. Guided practice** (tiles on screen; the app checks each line)

| # | Problem | Line 1 (reorder) | Answer |
|---|---|---|---|
| G1 | Simplify 4x + 3 − x − 5 | 4x − x + 3 − 5 | 3x − 2 |
| G2 | Simplify −2x + 7 − 3x − 1 | −2x − 3x + 7 − 1 | −5x + 6 |
| G3 | Simplify 6 − 4x + x − 9 | −4x + x + 6 − 9 | −3x − 3 |

G2 has no zero pairs among the x tiles. Both are dashed, so they add up to more dashed tiles, which breaks the idea that combining always makes things smaller.

**6. Hint ladder** for *Simplify 4x − 9 − 6x + 2* (answer −2x − 7)
1. > Which terms in the problem are the same kind? Look at what comes with each term: an x, or no letter.
2. > The x-terms are +4x and −6x, and the numbers are −9 and +2. Keep each sign with its term, and make zero pairs inside each kind.
3. Worked example of a different problem: Simplify x − 5 − 3x + 1 → x − 3x − 5 + 1 → −2x − 4.
4. > Use the move Combine like terms on the x-terms first, then on the numbers. Count the zero pairs, then check which kind of tile is left.
5. Full solution (built-in only, after levels 1–4; counts as help): 4x − 6x − 9 + 2; −2x − 7.

**7. Two likely misconceptions, with exact feedback**
- **Sizes added, signs ignored.** 3x − 5x + 2 → line 1: 8x + 2. Engine tag `combine-added` → `sign-slip` (verified); today's hint is generic.
> Line 1 has more x's than the problem started with. Picture 3 solid x tiles and 5 dashed x tiles: after the zero pairs are gone, how many are left, and which kind?
- **Conjoining unlike terms.** 4x + 3 − x → line 1: 6x. Engine `combined-unlike` → `combine-unlike` (verified).
> Line 1 joins an x-term with a plain number. An x tile and a 1 tile are different sizes, so the 3 stays on its own.

**8. Independent practice** (signs interleaved): I1 3x − 5x = **−2x**; I2 −x + 4x = **3x**; I3 7 − 2x − 3 + x = **−x + 4**; I4 −6x − 2 + 6x + 5 = **3**; I5 x − 8 − 4x − 1 = **−3x − 9**; I6 5 − 3x + 2x − 5 = **−x**; I7 2(x − 3) − 5x = **−3x − 6** (distribute first); I8 −4x + 9 − 2x − 3 + 7x = **x + 6**.

**9. Transfer.** "You sell phone cases at a weekend market for $9 each. Each case costs you $5 to make. You give every buyer a $2 discount, and the market charges a $4 table fee. Write and simplify an expression for your profit if you sell c cases. What is your profit for 10 cases? How many cases do you need to sell to break even?" Answer: 9c − 5c − 2c − 4 = **2c − 4**; **$16** for 10 cases; break even at **c = 2**.

**10. Delayed review** (1+ week later, mixed): Simplify 3 − 7x + 2 + 4x → **−3x + 5**.

**11. Solving without the picture (fading, proposal).** Stage A: tiles drawn from the student's line, and the student taps zero pairs (the existing Explore flow checks each line). Stage B: term groups only, with each term underlined with its sign. Stage C: symbols only, the picture on request, and the first hint waits until asked. Stage D: mixed with distribution and equations. Exit check (adjustable): **4 of 5 correct with no hints and no pictures across 2 different days, plus the delayed item.** The same mistake id twice in a row brings back Stage A for that kind only. A third miss flags the teacher.

*Five questions.* The student **sees** their own terms as tiles with signs attached. They **do** the pairing, then write the line. If they **struggle**, they get the hint ladder, then Stage A again for that kind, then the teacher. It **might help** through dual coding of sign and term (B) with guided, bland materials (B: Carbonneau). **We will know** from symbol-only accuracy on fresh items, the delayed item, and the drop in `sign-slip`/`combine-unlike` on the hand-off card.

---

#### Lesson 2 (design proposal): "Simplify first, or both sides first?" Dulce's lesson

App skills `lin-combine-first`, `lin-distribute`, `lin-vars-both-sides`; moves **Distribute**, **Combine like terms**, **Undo adding or subtracting (on both sides)**, **Undo multiplying or dividing (on both sides)**, **Check by plugging in**; mistake ids `move-term-sign`, `one-side-only`, `distribute-partial`, `distribute-negative`, `combine-unlike`, plus the proposed new id **`inverse-inside-side`**.

**The one question this lesson teaches**
> Ask yourself: am I only rewriting one side, or am I adding or taking something away? Rewrite one side at a time, but add or take away the same thing on both sides.

*Accuracy note for teachers.* A both-sides move first is always *legal*: 3x + 5x + 4 = 20 → 3x + 5x = 16 is fine. "Simplify first" is the recommended *order* because it leaves fewer terms. Dulce's move is not a different order. It is not a legal move at all, because it takes something away from one side only.

**1. Diagnostic (4 items)**

| # | Item | Answer |
|---|---|---|
| Q1 | Solve 3x + 5x + 4 = 20. What did you do first, and why? | 8x + 4 = 20 → 8x = 16 → **x = 2** |
| Q2 | Solve 4x + 10 = 2x + 16. What did you do first? | 2x + 10 = 16 → 2x = 6 → **x = 3** |
| Q3 | A student turned 3x + 5x + 4 = 20 into 2x + 4 = 20. Put x = 2 into both. Same equation? | **No**: 3·2 + 5·2 + 4 = 20 ✓, but 2·2 + 4 = 8, not 20 |
| Q4 | Solve 2(x + 3) = 14 | 2x + 6 = 14 → 2x = 8 → **x = 4** |

Q3 checks equality and substitution. A student who says "same" needs the balance part. A student who gets Q2 but not Q1 likely has Dulce's confusion.

**2. Accessible explanation**
> Some steps only change how one side looks, like putting 3x and 5x together to make 8x. That side is still worth the same, so you leave the other side alone.

> Other steps take something away, like taking 2x off. To keep the two sides equal, take the same thing off both sides.

**3. Visual, Part A: balance or mobile, positive quantities only.** Each x is a closed bag, and every bag holds the same unknown number of coins. Each 1 is a single coin. Terms are drawn as written, so 3x is a group of 3 bags and 5x a separate group of 5 bags.

| Visual action | What the scale does | Algebra step / move |
|---|---|---|
| **Same pan:** slide the 3 bags next to the 5 bags so they form one group (nothing added or removed) | stays level; caption "Same pan: this pan weighs the same" | **Combine like terms**: 3x + 5x + 4 = 20 → 8x + 4 = 20 (right side unchanged) |
| **Both pans:** take 4 coins off each pan | stays level | **Undo adding or subtracting (on both sides)**: 8x + 4 = 20 → 8x = 16 |
| **Both pans:** split each pan into 8 equal shares and keep one | stays level | **Undo multiplying or dividing (on both sides)**: 8x = 16 → x = 2 |
| **Dulce's move:** take 3 bags from the 3-group and 3 from the 5-group, all on the left, nothing on the right | **tips**; the left pan rises | 2x + 4 = 20 is not the same equation (x = 2 gives 8 on the left, 20 on the right) |
| **Both sides, variables:** 4x + 10 = 2x + 16; take 2 bags off each pan | stays level | 4x + 10 = 2x + 16 → 2x + 10 = 16 |

**3b. Visual, Part B: zero pairs on a two-sided equation mat** (for subtraction and negatives, where the balance breaks; Vlassis 2002). "Same pan" becomes *zero pairs made from tiles already on one side*, which is rewriting, and the other side is not touched. "Both pans" becomes *putting new tiles on both sides*. Example: in 6x − 5 = 4x + 7, add 5 solid 1 tiles to both sides. On the left they cancel the 5 dashed 1s, and on the right they join the 7, giving 6x = 4x + 12. Rule shown on the mat: tiles you pair off on one side are rewriting; tiles you bring in must go on both sides.

**4. Interleaved sort: "Which move comes first?"** (before any solving). The student drags each equation into **Distribute first**, **Combine like terms first (one side)** or **Same thing to both sides first**, then picks a reason: "rewriting" or "taking away something new".

| # | Equation | Recommended first move | Other legal first moves | Solution |
|---|---|---|---|---|
| S1 | 3x + 5x + 4 = 20 | Combine like terms (left) | subtract 4 from both sides | x = 2 |
| S2 | 4x + 10 = 2x + 16 | Both sides (subtract 2x or 10) | — | x = 3 |
| S3 | 2(x + 3) = 14 | Distribute | divide both sides by 2 | x = 4 |
| S4 | 7x − 2x + 1 = 21 | Combine like terms | subtract 1 from both sides | x = 4 |
| S5 | 6x − 5 = 4x + 7 | Both sides | — | x = 6 |
| S6 | 9 = 2x + 3x − 6 | Combine like terms (right side) | add 6 to both sides | x = 3 |
| S7 | 5x + 3 = 2x + 18 | Both sides | — | x = 5 |
| S8 | 3(x − 2) + x = 10 | Distribute, then combine | — | x = 4 |
| S9 | x + 12 = 4x − 3 | Both sides | — | x = 5 |
| S10 | 2x + 6 + 4x = 30 | Combine like terms (2x and 4x are not next to each other) | subtract 6 from both sides | x = 4 |

Scoring (proposal): accept any legal first move and mark the recommended one with "fewer terms to carry". Accepting S3 either way teaches that more than one legal move can exist.

**5. Worked example** (symbols with move labels). Solve 3(2x + 1) − 2x = x + 12. Line 1: 6x + 3 − 2x = x + 12 (**Distribute**, left only). Line 2: 4x + 3 = x + 12 (**Combine like terms**, left only). Line 3: 3x + 3 = 12 (**Undo adding or subtracting, both sides**: take x off both). Line 4: 3x = 9 (take 3 off both). Line 5: x = 3 (**Undo multiplying or dividing**). Check: left 3(7) − 6 = 15; right 3 + 12 = 15 ✓.

**6. Guided practice** (Part A, positive only). GP1 2x + 4x + 3 = 27 → 6x + 3 = 27 → 6x = 24 → **x = 4**. GP2 7x + 2 = 3x + 22 → 4x + 2 = 22 → 4x = 20 → **x = 5**. GP3 2(x + 4) + x = 26 → 2x + 8 + x = 26 → 3x + 8 = 26 → 3x = 18 → **x = 6**. Before each line the student taps a move from "What's next?". After the line, the app asks "Same pan or both pans?" (proposal).

**7. Hint ladder** for *Solve 2x + 6x − 5 = 19* (answer x = 3)
1. > Look at the left side of the problem. Are there two terms of the same kind on that side?
2. > 2x and 6x are on the same side. Putting them together changes how that side looks, not what it is worth, so the right side stays 19.
3. Worked example of a different problem: Solve 4x + x + 3 = 23 → 5x + 3 = 23 → 5x = 20 → x = 4.
4. > First use the move Combine like terms on the left side only. Then use Undo adding or subtracting (on both sides).
5. Full solution (built-in): 8x − 5 = 19; 8x = 24; x = 3.

**8. Two likely misconceptions, with exact feedback**
- **Dulce's error, an inverse operation used inside one side.** 3x + 5x + 4 = 20 → line 1: 2x + 4 = 20. Today: `move-term-sign` (verified). Proposed new id `inverse-inside-side`.
> Line 1 takes 3x away two times, both from the left side only, so the two sides are no longer equal. 3x and 5x are on the same side: what do they make when you put them together?

> Try x = 2 in the problem and in line 1. The problem gives 20 = 20, but line 1 gives 8 = 20.

  The second message is the version used in the teacher's diagnostic (Q3), where x = 2 is already known. In the app, a check at the solution would reveal the answer, so the live follow-up compares *side values* at a value that is not the solution (proposal; arithmetic verified):
> Try x = 1 on the left side of the problem and of line 1. 3x + 5x + 4 gives 12, but 2x + 4 gives 6, and the right side is 20 in both.
- **A term sent across without changing it.** 4x + 10 = 2x + 16 → line 1: 6x + 10 = 16. Engine: `move-term-sign` (verified; correct here).
> In line 1, the 2x left the right side and showed up on the left as +2x. Taking 2x off both pans leaves 4x − 2x on the left: what is that?

  A one-side-only line, 4x + 10 = 2x + 16 → 2x + 10 = 2x + 16, gets no tag today and falls to `other` (verified). It needs a detector (plan item 6).

**9. Independent practice** (interleaved): I1 4x + 2x − 5 = 13 → **x = 3**; I2 9x − 4 = 5x + 12 → **x = 4**; I3 3(x + 2) = x + 16 → **x = 5**; I4 5x − 2x + 7 = 2x + 15 → **x = 8**; I5 4(x − 1) = 2x + 10 → **x = 7**; I6 2(3x + 1) − 2x = x + 20 → **x = 6**; I7 −3x + 8 = x − 4 → **x = 3**; I8 6 − 2(x − 3) = 3x + 2 → **x = 2**.

**Labeled extension item (intentional identity).** The teacher's practice equation **3(2x + 1) − 4x = 2(x − 5) + 13 simplifies to 2x + 3 = 2x + 3, so every real number is a solution** (skill `lin-special-cases`). Use it only as a "what happened here?" item after the student can solve one-solution equations, never as a normal practice item. If the teacher wants one solution with the same look, a verified fix is **3(2x + 1) − 4x = 4(x − 5) + 13 → x = 5**.

**10. Transfer (phone plans).** "Plan A costs $40 to sign up plus $15 a month. Plan B costs $10 to sign up, $20 a month, and $5 a month for insurance. After how many months have the two plans cost the same? What is that cost?" 40 + 15m = 10 + 20m + 5m → 40 + 15m = 10 + 25m → 30 = 10m → **m = 3 months**, both **$85**. The student must write the equation and notice the combine-first step inside a story.

**11. Delayed review** (1+ week later): Solve 5x + 2x − 6 = 3x + 10 and name your first move → combine first (7x − 6 = 3x + 10), then **x = 4**.

**12. Solving without the picture (fading, proposal).** Stage A: the balance for every line (positive items), and the student picks "same pan" or "both pans" before writing. Stage B: the equation mat for items with subtraction, with the picture shown only after the move is picked. Stage C: no picture. The student taps the move name, and the app asks the one question only when a line is not equivalent. Stage D: no labels, mixed sets, with the sort as a 30-second warm-up. Exit check (adjustable): **the sort with 9 of 10 legal or recommended moves, plus 4 of 5 interleaved equations with no hints across 2 days, plus the delayed item.** Two `inverse-inside-side` errors in one session flag the teacher for a 3-minute balance re-teach with physical objects.

*Five questions.* The student **sees** two named moves, a balance that stays level or tips, and mixed equations. They **do** the sorting and say why before solving. If they **struggle**, they get the one question, then the substitution check, then the picture, then the teacher. It **might help** through accurate diagnosis (B: high-information feedback), incorrect examples (A: Booth 2013), problem-type comparison for novices (A/B) and interleaving after separate teaching (A/B: Rohrer). **We will know** from the delayed, symbol-only "name the first move and solve" items and from the frequency of `inverse-inside-side` over sessions.

---

#### Lesson 3 (design proposal): Slope through a table, a graph and an equation

App skills `linf-slope-points`, `linf-slope-graph`, `linf-graph-slope-intercept`, `linf-interpret`, `func-avg-rate`; moves **Read a table**, **Draw or read a graph**, **Divide to find the rate**, **Say what it means in the story**; proposed ids (in `data/skills.json`, not in the catalog) `slope-flipped`, `rate-ignores-x-step`, `slope-order-mismatch`, `missing-units`.

**1. Diagnostic**

| # | Item | Answer |
|---|---|---|
| D1 | Table x: 0, 1, 2, 3; y: 4, 7, 10, 13. How much does y go up each time x goes up 1? | 3 |
| D2 | A line goes through (2, 5) and (6, 13). How much does y change for each 1 step in x? | (13 − 5)/(6 − 2) = 8/4 = **2** |
| D3 | Which line is steeper: y = 2x + 1 or y = 5x − 3? | y = 5x − 3 |
| D4 | (3 − 9) ÷ 2 | **−3** |

D4 missed → signed-division repair with the same numbers. D2 missed but D1 right → the student reads step-by-1 tables but does not yet divide, which is the main target.

**2. Accessible explanation**
> Slope tells how much y changes for each 1 step in x. To find it, divide the change in y by the change in x.

> In y = 15x + 10, the 15 is the slope. The 10 is where the line starts when x is 0.

**3. Visual: linked table, step triangle and equation** (extends the app's `tableGraph` picture). Table: weeks x 0, 2, 4, 6; dollars y 10, 40, 70, 100, with arrows "+2" and "+30" between rows. A graph of the points shows a step triangle from (0, 10) going right 2 and up 30, which then splits into two steps of right 1, up 15. Below is y = 15x + 10, with the 15 outlined like the small steps and the 10 like the point (0, 10).

| Visual action | Algebra step / move |
|---|---|
| Arrows +2 in x, +30 in y | **Read a table**: change in x = 2, change in y = 30 |
| Step triangle right 2, up 30 | the same changes on the graph |
| Split into 2 equal steps (right 1, up 15) | **Divide to find the rate**: 30 ÷ 2 = 15 per week |
| Highlight the x = 0 row and the y-axis point | start b = 10 |
| Write y = 15x + 10 with matching outlines | rate × x + start |
| Point the triangle down for a falling line | negative slope |

**4. Worked example (saving for headphones).** Week 0 → $10, week 2 → $40, week 4 → $70, week 6 → $100. Line 1: (40 − 10)/(2 − 0). Line 2: 30/2. Line 3: 15, or **$15 per week**. The equation is y = 15x + 10. Check: x = 6 gives 100 ✓.

**5. Guided practice.** GP1 table x 0–3, y 5, 9, 13, 17 → slope **4**, y = 4x + 5. GP2 (1, 7) and (4, 16) → 9/3 = **3**, y = 3x + 4. GP3 battery: hours 0, 2, 4, 6; percent 100, 80, 60, 40 → −20/2 = **−10**, y = −10x + 100.

**6. Hint ladder** for *the line through (2, 3) and (6, 15)* (answer 3)
1. > Going from the first point to the second, how much does x change? How much does y change?
2. > x goes from 2 to 6, and y goes from 3 to 15. Put the change in y on top and the change in x on the bottom.
3. Worked example of a different problem: (1, 4) and (3, 14): (14 − 4)/(3 − 1) = 10/2 = 5.
4. > Use the move Divide to find the rate. It tells how much y changes for each 1 step in x.
5. Full solution (built-in): (15 − 3)/(6 − 2) = 12/4 = 3.

**7. Two likely misconceptions, with exact feedback**
- **`slope-flipped`** (proposed). D2 written as line 1: 4/8, line 2: 1/2. Today the engine flags the line but names it `arithmetic` (verified), which would mislead.
> Line 1 puts the change in x on top. Slope is how much y changes for each 1 step in x, so which change goes on top?
- **`rate-ignores-x-step`** (proposed). Worked-example table; line 1: 30. Today: `arithmetic` (verified).
> In line 1, y went up 30 while x went up 2, not 1. How much does y go up for each single step in x?

**8. Independent practice.** I1 x 0–3, y 2, 8, 14, 20 → **6**. I2 x 0, 3, 6, 9; y 1, 7, 13, 19 → 6/3 = **2**. I3 (2, 3) and (5, 12) → **3**. I4 (−1, 4) and (3, −4) → −8/4 = **−2**. I5 through (0, −1) and (2, 5) → **3**; y = 3x − 1. I6 y = −4x + 7 → slope **−4**; if x goes up 2, y goes **down 8**. I7 gym: month 1 → $45, 2 → $70, 3 → $95, 4 → $120 → **y = 25x + 20** ($25 per month, $20 sign-up). I8 Plan A (2 h, $30), (4 h, $50) vs Plan B y = 12x + 5 → A is $10 per hour and B is $12 per hour, so **B** costs more per hour.

**9. Transfer (phone storage).** "Your phone has 64 GB free. After you save 10 videos, it has 49 GB free. How much space does each video use? If each video uses the same amount, after how many videos will only 4 GB be free?" (49 − 64)/(10 − 0) = **−1.5 GB per video**; y = −1.5v + 64; 64 − 1.5v = 4 → **v = 40 videos**. The engine reads `Solve 64 − 1.5v = 4` and reaches `complete`. This links back to Lesson 2.

**10. Delayed review.** Through (1, 9) and (4, 3) → slope (3 − 9)/(4 − 1) = **−2**; 9 = −2(1) + b → b = 11 → **y = −2x + 11**.

**11. Solving without the picture (fading, proposal).** Stage A: all three linked views, and the app draws the triangle. Stage B: the student drags the triangle's corners, and only the table arrows are shown. Stage C: two points or a table, no graph. The student writes (y2 − y1)/(x2 − x1) as line 1 and adds a units sentence. Stage D: equation only, with the student saying what the slope and the start mean, plus mixed table-vs-equation items such as I8. Exit check (adjustable): **4 of 5 slope items with no hints (at least one with an x-step other than 1 and one negative), plus the delayed item, plus one correct units sentence.**

*Five questions.* The student **sees** one rate in three linked forms. They **do** the reading of changes, dividing and naming units. If they **struggle**, they get the hint ladder, then the triangle split, then a signed-division repair, then the teacher. It **might help** by collapsing rise and run into one rate per step (A/B: DeJarnette & Hord), with tables whose x-step is not 1 so dividing is necessary (C). **We will know** from delayed items with x-steps other than 1, negative slopes, and units sentences.

## 5. Incentives: reward productive learning moves, not volume, speed or grades

### What the motivation evidence says, lever by lever

For a student whose main experience of math is failure, the levers with the best evidence are **competence made visible** (proximal goals, private progress, process feedback), **limited autonomy** (small choices), and **relevance the student writes**. Rewarding outputs or raw volume is not among them.

*Proximal goals.* Children aged 7–10 with marked subtraction deficits and low interest worked self-paced modules under randomized goal conditions. Those given **proximal goals** (at least six pages per session) gained most in accuracy and self-efficacy. Their persistence on hard problems rose 90%, and about 90% chose subtraction in free time, against about 40% in the other groups. **Distal goals were no better than no goals** (B; [Bandura & Schunk 1981](https://uploads-ssl.webflow.com/59faaf5b01b9500001e95457/5bc552d85141987915dab842_Bandura%20&%20Schunk,%201981.pdf)).

*Process feedback over person praise.* After failure, fifth graders praised for intelligence persisted less, enjoyed less and later solved fewer problems (4.38 vs 6.81 in one study) than those praised for effort or process (B; [Mueller & Dweck 1998](https://www.columbia.edu/cu/psychology/courses/3615/Readings/Mueller_Dweck.pdf)). Inflated praise made low-self-esteem children choose fewer challenges (B, secondary summary; [Brummelman et al. 2014](https://www.bps.org.uk/research-digest/inflated-praise-your-children-incredibly-bad-idea)).

*External rewards.* In 128 experiments, expected tangible rewards lowered later **free-choice** motivation: d = −0.36 for expected tangible, −0.36 for completion-contingent and −0.40 for engagement-contingent rewards. Unexpected rewards had no effect (0.01), and **verbal rewards** (positive informational feedback) were the one positive type, d = +0.33. The harm was larger for children (B; [Deci, Koestner & Ryan 1999](https://depts.washington.edu/techdocs/papers/deciExtrinsicRewardsAndIntrinsicMotivation99.pdf)). The outcome in these experiments is later voluntary engagement on interesting tasks, not achievement. Cameron and colleagues dispute parts of the analysis, and their rebuttals were not read for this report ([Deci et al. 2001](https://www.selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf)).

*Paying students.* In the published field trials, paying for test scores (NYC) or grades (Chicago) left state test scores **statistically zero in each city**. Chicago's core GPA rose a marginal 0.093σ. Students in NYC were excited but could not say how to raise scores (A/B; [Fryer, QJE](https://ideas.repec.org/a/oup/qjecon/v126y2011i4p1755-1798.html); [WP PDF](https://www.nber.org/system/files/working_papers/w15898/w15898.pdf)). The working paper frames input incentives (reading books, behaviors) as more promising. That rests on a significant Dallas estimate for non-ELL students only and on a DC site, dropped from the QJE version, whose estimates are near zero without controls. Incentives paid on test day changed **test-day effort, not learning**. Older students responded only to loss-framed money, and rewards delayed by a month did nothing (B; [Levitt et al.](https://www.nber.org/system/files/working_papers/w18165/revisions/w18165.rev1.pdf)). Paying for proficient scores raised math 0.15σ, mostly for students already proficient, and did not raise the number reaching proficiency (B; [Bettinger 2012](https://www.povertyactionlab.org/evaluation/effect-financial-incentives-elementary-school-test-scores-united-states)).

*Gamification.* In secondary and higher-education mathematics, gamification raised **motivation** by g = .383 [.11, .66] across 11 studies. **Achievement was not an outcome of that review**, and engagement could not be pooled. The authors recommend personal progress and cooperation over competition (B; [Ratinho et al. 2026](https://doi.org/10.1007/s10648-025-10108-1)). A broader meta-analysis found cognitive g = .49, motivational .36 and behavioral .25, mostly with non-struggling learners ([Sailer & Homner 2020](https://doi.org/10.1007/s10648-019-09498-w)). The cautionary cases matter more for this population. A college course with a leaderboard and mandatory badges had lower motivation and **lower final exam scores** (B, secondary summary; [Hanus & Fox 2015](https://www.smhp.psych.ucla.edu/pdfdocs/gamil.pdf)). Among low-performing grade 7–8 students, earning more **participation badges** (for time or hints) correlated with *rising* performance-avoidance (r = .46), while skill badges went with higher expectancy among high performers (A/B, correlational; [Abramovich et al. 2013](https://www.lrdc.pitt.edu/Schunn/papers/Abramovich-Schunn-Higashi.pdf)). Leaderboards behave like very difficult goals (B; [Landers et al. 2017](https://doi.org/10.1016/j.chb.2015.08.008)). **No rigorous educational study of streaks was found.** In consumer research, highlighting a *broken* streak reduced later engagement, more so when people blamed themselves, and a repairable streak softened that (B; [Silverman & Barasch 2023](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)).

*Relevance, choice, relationships.* Ninth graders with low expectations who wrote about the usefulness of course content to their own lives gained interest and grades. That was a single science study with marginal interactions (A/B; [Hulleman & Harackiewicz 2009](https://sparq.stanford.edu/sites/g/files/sbiybj19021/files/media/file/hulleman_harackiewicz_2009_-_promoting_interest_performance_in_high_school_science_classes.pdf)). In those studies the student generated the connection; teacher-supplied "real-world" framings were not what was tested. Choice raises motivation but not later learning ([Patall et al. 2008](https://selfdeterminationtheory.org/wp-content/uploads/2019/10/2008_PatallCooperRobinson_PsychBulletin.pdf)). Collaborative learning averages about +5 months with low evidence strength. It works best with a shared goal, a task built so everyone contributes, and limited competition between groups, and it can widen gaps if only high attainers do the work (B; [EEF](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/collaborative-learning-approaches)). The IES rating for motivational strategies in intervention is **Minimal** ([PG 2](https://ies.ed.gov/ncee/wwc/PracticeGuide/2/)), so nothing in this section is "proven" for Algebra I repeaters. The pattern across studies is still consistent: **reward what produces learning (an attempt, a self-correction, a later independent solve), not what merely correlates with it (time, clicks, completions, grades).**

### Incentive comparison table

All settings are proposals. "Cost" is cost to the school or teacher.

| Design | Exact behavior recognized | Reward or feedback; timing | Classroom or app example | Evidence | Cost | Accessibility | Possible unintended effects and mitigation |
|---|---|---|---|---|---|---|---|
| 1. Short personal goals | Student picks a one-session goal; met by **independent** correct solves or self-fixes on the current skill | On-screen "goal met" line at the moment it is met; teacher glance at session end | "Solve 2 equations on your own, or fix one slip without a hint" (see messages below) | B, strong single RCT in low-skill children (Bandura & Schunk); IES motivation rec **Minimal** | None | Works offline and in class; no home device needed | Picking trivially easy goals → app offers 2–3 goals sized to the current skill; volume goals invite farming → count only independent solves |
| 2. Private progress against own past | Same skill, then vs now: helped → independent; flagged → fixed alone | "Then vs now" line in the session summary; within the visit (cross-visit only via save code) | "Earlier today, line 2 of this kind needed a hint. This time you wrote it on your own." | B/C; recommended by review authors (Ratinho); no isolated RCT | None | Private; no comparison with peers | Can discourage if shown as decline → show only gains and "still working on"; never a falling graph |
| 3. Recognition for correcting an error, then later solving the same kind independently | A flagged line fixed without help, **and** a later independent solve of a problem with the same move | Specific acknowledgment on the later solve, not on the error | Dulce fixes `inverse-inside-side` alone, then solves a fresh combine-first equation clean | C; consistent with process-feedback and skill-badge evidence (Mueller & Dweck; Abramovich) | None | Same for all | Deliberate errors to "earn" a fix → recognize only the *later independent* solve, never the error itself |
| 4. Choice of context, order or representation | Picking 1 of 2–4 options: story context, order within a set, tile or balance view | Immediate; no reward attached | "Phone plans or gym fees?"; "tiles or balance for this one?" | B: raises motivation, effort, perceived competence; **not later learning** (Patall) | Low (content variants) | Reduces reading load if contexts are familiar | Avoiding hard content or choosing "pictures forever" → required content and fading stay fixed |
| 5. Optional cosmetic rewards or meaningful badges | **Skill** milestones only (a skill confirmed after a later-day check) | Occasional and unexpected cosmetic item (rocket skin); never per action | The existing rocket parts tied to confirmed skills, not to problem counts | B: unexpected rewards neutral; participation badges harmful for low performers; mandatory badges + leaderboard backfired | Low | Optional; can be hidden | Reward dependence; farming → no badges for time, hints, logins or completions |
| 6. Cooperative goals with individual support | A group target where **each** student meets an individual check | Teacher-announced at the end of the week | "Everyone in the group solves one boss problem with no hints"; the app shows only a no-name class tally if the teacher wants it | B (EEF, low strength, +5 months) | Teacher time to structure | Must not expose who is behind | Free-riding; public exposure → individual checks, no named lists, opt-in |
| 7. Small teacher-managed rewards or privileges | Independent mastery or a self-correction streak in the session, **never grades or speed** | Immediate, small, unexpected; teacher-held, no ledger in the app | Choosing the next session's context; first pick of the whiteboard problem | B: immediate rewards change effort; trophies failed for grades 6–8; expected tangibles lower later free choice | Low | Teacher ensures every student can earn one | Dependence; inequity if some never qualify → criteria based on personal progress |
| 8. Interest and real-life connections | A 1–2 sentence student-written answer to "Where could this show up for you?" after a skill | Read by the teacher, not graded | After Lesson 3: "I could figure out how long my phone storage will last" | A/B, single secondary science study (Hulleman & Harackiewicz) | None | Short; reading load low; can be oral | Generic teacher-supplied "real world" claims feel fake → the student writes the link |
| Points / XP | Today: attempts, every solve (helped or not), self-fixes, skills, quests, launches | Immediate | `xp: { attempt: 2, fixed: 10, solved: 10, … }` | B: bundled effects only; points' own contribution unknown | — | — | Farming easy problems, click-through → weight XP to independent and self-corrected solves; **never subtract XP for hints** (owner decision) |
| Streaks with freeze days | Today: any day with one solve; freeze every 7 days, max 3 | Daily | Existing streak and freeze | No educational evidence; broken streaks reduce engagement (B, consumer) | — | Penalizes absences and lack of home access | Logging in to keep a streak; discouragement → count practice days per week with ≥1 independent solve; neutral return messages |
| Leaderboards | Rank against peers | — | **Do not use** | B: harm in one course; implicit impossible goals | — | Exposes the lowest | If ever used: opt-in, team-based, improvement-based |
| Rewards for grades or scores | Output | — | **Do not use in the app** | A/B: null on tests (Fryer QJE) | — | — | Test-taking tactics without strategy |
| Rewards for speed | Time | — | **None; no timers by default; boss problems untimed** | B: anxiety and rushing (Ashcraft & Krause); rapid responding signals gaming (Baker) | — | Timers harm anxious students most | Rushing, guessing |
| Rewards for completion or volume | Problems finished, minutes | — | Pay only when completion *is* mastery evidence | B: completion-contingent d = −0.36 on free choice | — | — | Click-through, farming |

### What this means for the app's game layer

The app already avoids the worst designs. There are no leaderboards, no speed rewards and no hint penalties, and hinted solves never count toward "done", the quest or a launch. Three choices deserve an owner decision because they reward volume. `solved` XP is paid with or without help. The streak counts any solve. The rocket upgrades every two problems, helped or not. The proposal (C) is to keep XP for helped solves at a small, fixed value, so help is never penalized, and to move the weight toward self-fixes, independent solves and later-day confirmations. External rewards then fade over time. XP and rocket upgrades become intermittent and tied to confirmed skills, while the constant elements are specific feedback, the skill map and "then vs now" evidence, the only elements with positive average motivational evidence. Rapid hint clicking should prompt a single "try one change first" before rung 5, never a penalty. Hint use and help-seeking must stay free.

### Sample student-facing messages

Every message below passed the automated copy check: two sentences at most, no "wrong", "incorrect" or "failed", lines named by number, approximate grade level mean 2.9 and maximum 6.7 on a heuristic syllable count. They avoid empty praise, childish words and shame, and none claims that effort alone guarantees improvement. Spanish versions are needed for every one (`src/strings.js`).

| Situation | Message (EN) |
|---|---|
| Success | Line 1 puts 3x and 5x together and leaves the 20 alone. You solved this one with no hints. |
| Success (then vs now) | Earlier today, line 2 of this kind of problem needed a hint. This time you wrote it on your own. |
| Success (later-day check) | Your check from an earlier day: 2 of 2 solved with no hints. This skill is now marked as kept. |
| Partial understanding | Lines 1 and 2 keep the equation the same. Line 3 takes 4 away from the left side only, so what needs to happen on the right side? |
| Partial understanding | Line 1 keeps the problem the same. Line 2 is the first line that changes it, so start there. |
| Repeated mistakes | This is the second time a line took away a term from one side only. Let's look at it with the balance picture before you write line 2 again. |
| Repeated mistakes (hand to teacher) | The same kind of step has been hard three times now. Your teacher can show this one with real objects, so it's a good time to ask. |
| Asking for help | You tried line 2 before asking, so this hint can start from your own work. Here is a question to begin with. |
| Asking for help | Asking for a hint does not lower your progress. A solve with help still counts as practice. |
| Returning after a break | Welcome back. Start with one short problem you have done before, then go on to the next skill on your map. |
| Goal setting | Pick a goal for today: solve 2 equations on your own, or fix one slip without a hint. |
| Goal met | Goal met: 2 equations solved with no hints. You can stop here or try one more. |

## 6. From findings to a plan

### Findings in brief, and what remains uncertain

Seven findings shape the plan. **First, the human carries the largest effects for this age group.** In-school, daily, small-ratio tutoring is the only intervention with large, replicated causal gains for adolescents far behind (A). Software at scale shows small standardized-test effects (A/B). The app should therefore serve a teacher-led intervention. **Second, diagnosis quality is a learning issue, not polish.** High-information feedback is the strongest feedback type (B), and the app's naming layer gives Dulce a confident wrong label (verified). **Third, Dulce's need, choosing the move, has the best rated algebra recommendation behind it** (strategy choice, **Moderate**) **and the best classroom retention evidence** (interleaving after separate teaching, A/B). The novice caution matters too: compare problem types, not methods, and only after each move is taught. **Fourth, visual models help when guided, plain, mapped to symbols and faded** (B; A for CRA with students with LD). The balance specifically is mixed-to-negative for grades 7–9 and breaks with negatives (B), so the same-pan/both-pans picture is a narrow class C proposal. **Fifth, mastery needs independence and a later check, plus an exit from remediation loops** (B). The app's current "done" can be reached in one sitting and never re-verified. **Sixth, incentives should recognize productive learning actions privately** (B/C). Output, speed and volume rewards have null or harmful evidence. **Seventh, the evidence for this exact population is thin.** No IES guide targets students who failed Algebra I, and most effect sizes here come from other ages or general samples. The uncertainties are listed at the end of this section.

### Evidence table: instructional strategies

| Strategy | Algebra 1 example | Student need it fits | Evidence strength (class; rating) | Implementation requirements | Limitations |
|---|---|---|---|---|---|
| Explicit, systematic instruction with think-alouds and gradual release | Teacher models 3x + 5x + 4 = 20 with the one question, then guided lines | Missing knowledge; misconception | A/B; **Strong** (RtI, grades 1–8); **Strong** (K–6) | Teacher time; a clear sequence | Younger-grade ratings; DI meta-analysis developer-linked |
| Worked and incorrect examples with self-explanation, faded | Dulce's "−3x under both x-terms": "why does the equation change?" | Misconception | A (Booth 2013, abstract); PG 20 rec. 1 **Minimal** | Example bank; prompts; fading rule | Expertise reversal; effect sizes not verified |
| Choosing strategies; comparing problem *types* | "Which move first?" sort | Misconception about *when* | A/B; PG 20 rec. 3 **Moderate** | Sort items; teacher take-away | Novices hurt by comparing methods; year-long trial null |
| Interleaved practice after separate teaching | Mixed combine-first and both-sides equations | Choosing the move; retention | A/B (Rohrer 2015, 2020, grade 7) | Mixed sets; feedback; more time per sheet | Not a struggling-only sample; lower in-session accuracy |
| Spaced retrieval and cumulative review | Delayed review items 1+ week later | Retention | B (Dunlosky **high utility**; Hopkins college) | Scheduling; cross-visit memory | Nulls in math-procedure spacing; intervals untested |
| Concrete and visual models (tiles, CRA), faded | Lesson 1 zero pairs | Missing knowledge; signs; dual coding | A (Witzel, quasi-experimental); B (Carbonneau d = 0.37, transfer 0.13); K–6 **Strong** | Bland visuals; guidance; fading plan | Small transfer; weaker for older learners |
| Balance and mobile models | Same pan vs both pans | Meaning of "="; Dulce's contrast | B mixed/negative for grades 7–9 (Otten review); C for the contrast | Positive-only items; handoff to tiles | Breaks with negatives; load; no SolveMe evaluation |
| Brief diagnostics and misconception-targeted instruction | Lesson diagnostics; mistake-specific feedback | All five causes | B (feedback); C for label vs generic | Accurate detectors | No Algebra I RCT of label vs generic feedback |
| High-information feedback (what, why, next) | Verdict + substitution fact + move | Misconception; anxiety (clarity) | B (d = 0.99 high-info; EEF +6 months) | Correct diagnosis; plain copy | 17% of effects negative; digital smaller than verbal |
| Mastery progression with re-teaching and exits | Provisional → confirmed after a later-day check | Retention; avoiding false mastery | B (EEF +3 secondary, **low** strength; Kelly 2015) | Cross-visit memory; attempt caps | Self-paced versions much weaker |
| Vocabulary and plain language | Two fixed move names | Instructions/reading; ELL | B (**Strong** K–6 and ELL K–8; Abedi & Lord) | Copy discipline; Spanish | Testing study, not instruction |
| Schema-based word problems | Phone-plan transfer with a sketch | Transfer; reading | A (Jitendra 2017, proportions); **Strong** (grades 1–8) | Schema diagrams | Effect size not verified; not linear equations |
| Metacognitive routine | "Rewriting one side, or taking away something new?" | Misconception; independence | B (EEF +7 months); A/B (IMPROVE grade 7) | Explicit teaching of the routine | Course routine untested directly |
| Intensive tutoring / small groups | Daily 10–15 minute teacher-led session | All | A (Guryan 0.18–0.40 SD); B (Nickow 0.37) | Trained adults; daily schedule | Cost; not transferable to an app |
| Anxiety-sensitive practice, meaningful choice | No timers; choose context | Anxiety; disengagement | B (Ashcraft; Patall: no learning effect of choice) | Copy and settings | Motivation ≠ learning |
| Growth-mindset messages | Only alongside teaching | Disengagement | A/B small (d 0.05–0.08; +0.10 GPA lower achievers) | Minimal | Active controversy |

### A 10–15 minute session (starting point; timings adjustable)

The session follows the course's cycle (assess → teach → practice with feedback → assess → apply) and its low-screen constraint. The app is on only for the practice block.

| Minutes (proposal) | Phase | Teacher does | Student does | App's role |
|---|---|---|---|---|
| 0–2 | Assess | Gives 1–2 paper items (e.g., Lesson 2 Q1 and Q3) | Solves; rates confidence 1–4 | Off |
| 2–5 | Teach | Models one move with physical tiles or a drawn balance; asks the one question aloud | Names the move for 2 sort items | Off, or showing the same-pan/both-pans picture on the teacher's screen |
| 5–11 | Practice with feedback | Circulates; reads the hand-off card mid-session if a flag appears | Solves 2–4 problems line by line; picks the move before line 1 | Checks lines, names slips, hint ladder, warm-up, flags |
| 11–13 | Assess | Gives 1 fresh paper item, no hints | Solves alone | Off; the teacher notes the result on the paper journal |
| 13–15 | Apply | Poses a short story problem or asks "where could this show up for you?" | Writes the equation or one sentence; rates confidence again | Off |

### Adaptation rules, mapped to the app's mistake tags, hint ladder and skill map

All counts and thresholds are proposals and adjustable. They go in the config files (`src/steps-config.js`, `src/tree-config.js`, `src/pictures-config.js`), never in code.

| Event | What the app does | Mapping in the app | When the explanation changes | When the teacher is involved |
|---|---|---|---|---|
| Correct, **independent** (no rung asked; a self-fixed flag is not help) | Counts toward provisional mastery; next item may be mixed | Existing `countsAsHelp()` rule; `progress.done` counts | Fade: next problem of this skill starts at the next fading stage | None |
| Correct **with hints** (any rung 1–5, card asked, worked example) | Counts as practice, not mastery; offer a fresh item of the same kind later in the session, no hints | `noteHelp(...)`; done rule already excludes; quest and launch unchanged | If rung 3+ was needed twice on the same skill, show the picture first next time | If rung 5 used twice in a session → flag |
| First flagged line | Verdict with the accurate mistake name; substitution side-value fact; hint 1 waits behind the button | `pickMistake` id → catalog `question`/`nudge`; `tries.name = 1` | — | — |
| Same mistake id twice on one problem, or across two problems | Switch the explanation: picture card for that move (same pan/both pans for `inverse-inside-side`; tiles for `sign-slip`) | Mistake → home skill → `data/skill-visuals.json` (plus a per-mistake override, proposed) | Here | — |
| Three tries at the same spot | Warm-up of 3 items for that mistake id, then back to the line | Existing `tries.warm = 3`, `data/warmups.json[id]` | Warm-up items are the repair | — |
| Same mistake id three times in a session, or the warm-up does not clear it | Stop serving the same item type; offer a different skill or a break; message hands to teacher | New flag on the hand-off card | Already changed twice | **Yes**: a 3-minute re-teach with objects |
| Prerequisite gap (mistake's home skill is a foundation: `sign-slip`, `arithmetic`, `add-across-fractions`) | 2–3 repair items with the same numbers, then return to the same line | Home skill `found-integer-add-sub` etc.; warm-up mechanism with generated items (proposal) | Number line or tiles | If the repair misses twice → teacher decides on a separate unit |
| About 8 attempts on one skill without an independent solve, or two bottom-out (rung 5) uses (wheel-spinning guard) | Stop the loop; mark "needs a teacher"; offer a different skill | New config `progress.stuck` (proposal) | Already changed | **Yes** |
| Request for help (any rung) | Always available; never costs XP; after rapid clicks (e.g., < 5 s between rungs, proposal) one "try one change first" before rung 5 | `coachTail()` rungs; timing only in memory | — | Repeated rapid clicking → flag |
| Provisional mastery reached (e.g., 3 different problems independent, including one from a mixed set, plus an explained step) | Mark "provisional"; schedule a later-day check | `progress.done` + new provisional state | — | — |
| Later-day check (≥1 day later; e.g., 2 fresh items, no hints) | Pass → "kept" (confirmed); miss → back to practice with the picture | Needs cross-visit memory via the save code (**owner decision**) | On a miss | Two misses → teacher |

**When the app should hand off to a teacher-led intervention rather than handle the difficulty alone.** Hand off when the same misconception survives a changed explanation and a warm-up. Hand off when the wheel-spinning guard fires, when there is a repeated prerequisite repair miss, when rung 5 is used repeatedly, or when the student stops checking work (avoidance). Hand off for any first teaching of a new move, and whenever the student asks for a person. The app's job in those moments is to say so plainly, without blame, and to put the evidence on the hand-off card.

### The five most useful changes to build first (ranked)

The ranking weighs evidence, likely benefit for struggling students, feasibility in this codebase and teacher workload. Full PR-level detail (files, exact current outputs, tests, acceptance criteria, risks) is in the companion implementation plan.

**1. A new mistake type and detector for Dulce's error: "inverse operation used inside one side" (`inverse-inside-side`).** *Why first:* it is the highest leverage and the most feasible change. Every downstream surface keys off one `pickMistake` id, so a correct name fixes the verdict, hints 1–3, the picture, the warm-up, the skill credited, the tutor log, the class totals and the AI prompt at once. Teacher workload is zero, and it underpins every other change. *Files:* `src/engine.js` (`equationVariants()`/`mistakeRules()`), `src/problems.js` (catalog, `tagToMistake`, priority ahead of `move-term-sign`), `src/strings.js` (EN/ES), `data/skills.json` (`commonMistakes`), `data/warmups.json`, `test/cases.js`; then run `node scripts/skill-map-review.js` and `npm run check`. *Current:* `Solve 3x + 5x + 4 = 20 | 2x + 4 = 20` → tags `['move-term-sign']` → "Moved a term to the other side without changing its sign". *Proposed:* detect two or more like terms on one side of the previous line, the other side unchanged, and a new coefficient equal to the side's total minus (number of x-terms × one term's coefficient). For two terms that is b − a. Name it ahead of `move-term-sign`, except where the result equals the "signs ignored" sum, which is named a sign slip (it is `move-term-sign` today). *Tested by:* failing-then-passing cases in `test/cases.js` (`2x + 4 = 20`, `−8x + 3 = 19`, `5x + 1 = 19`, `20 = 2x + 4`, `x = 15` for `2x + 3x = 15`), guard cases that keep `move-term-sign` and `sign-slip` where they are right, the warm-up test, and the content test. 
- The student **sees**: "Line 1 takes 3x away two times, both from the left side only, so the two sides are no longer equal. 3x and 5x are on the same side: what do they make when you put them together?"
- The student **does**: rewrites line 1 by combining, or opens hint 1.
- If they **struggle**: a side-value check, then a picture, then a warm-up with two like x-terms on one side, then the teacher.
- **Why it might help**: high-information feedback (B, d = 0.99), and the removal of a misleading label (C).
- **How we'll know**: whether the teacher agrees with the app's label on real anonymized lines (target set by the teacher), and whether repeat `inverse-inside-side` errors fall within and across sessions.

**2. Interleaved "Which move comes first?" practice.** *Why second:* it targets the exact learning goal with the strongest retention evidence available (A/B interleaving; PG 20 rec. 3 **Moderate**). It is feasible with the existing "What's next?" move menu, and the teacher's only work is choosing when to assign it. *Files:* `src/steps.js`, `src/steps-config.js`, a new pure state module in the style of `src/fading.js` (plain ES5), sort data generated by templates in `scripts/content-templates*.js` via `scripts/content-gen.js`, wiring in `src/app.js`, strings in `src/strings.js`, tests `test/steps.js` plus a new unit test and `test/e2e.js`. *Current:* "What's next?" offers a 4-move menu on request, one problem at a time. Nothing asks the student to choose the first move across a mixed set before solving, and practice is chosen by skill (blocked). *Proposed:* a 10-item sort (S1–S10) with three bins and a two-option reason. Then mixed sets drawn across `lin-combine-first`, `lin-vars-both-sides` and `lin-distribute`, with "pick the move before line 1". Any legal first move is accepted, and the recommended one is marked. It unlocks only after both moves have been practiced separately. 
- The student **sees**: equations to drop into "Distribute first", "Combine like terms first (one side)" or "Same thing to both sides first".
- The student **does**: sorts, gives a reason, then solves two.
- If they **struggle**: the one question, a sequential worked pair, and a return to blocked practice for the weaker move.
- **Why it might help**: choosing a strategy from the problem itself (Rohrer); problem-type comparison suits novices (Rittle-Johnson).
- **How we'll know**: delayed, unannounced "name the first move and solve" items, *not* in-session accuracy, which is expected to drop.

**3. A short teacher hand-off card with no personal data.** *Why third:* the strongest effects need a human, and this change makes the teacher's minutes count at almost no workload (about 30 seconds of reading). It is privacy-safe if kept in memory and on screen only. *Files:* `src/progress.js` (`tutor()` or a new pure `handoff()` summary), `src/app.js` (session summary / tutor view), `src/tree-config.js` or `src/steps-config.js` (flag thresholds), `src/strings.js` (EN; the teacher view stays English, while the student-visible "show your teacher" button needs ES), tests `test/progress.js` and `test/e2e.js` (nothing stored or sent). *Current:* the teacher view and tutor view are detailed tables that vanish on close, and the class dashboard shows counts per mistake type per class and day. No summary of independence, hint depth or flags exists. *Proposed:* a five-line card. Line 1: problems finished alone vs with help. Line 2: mistake types with "fixed alone" counts. Line 3: the deepest hint rung used. Line 4: flags (same mistake three times, warm-up not cleared, rapid hint clicks, prerequisite gap, wheel-spinning guard). Line 5: one suggested teacher move from a fixed table, for example "`inverse-inside-side` ×2 → 3-minute balance re-teach with objects". No names, no work text, not stored, not sent. 
- The student **sees**: a "Show your teacher" button at session end.
- The student **does**: shows it, or the teacher opens the tutor view.
- If they **struggle**: the card is how the teacher learns of it.
- **Why it might help**: intervention needs a human to act on diagnosis (A: tutoring; B: EEF on low attainers needing extra support); progress monitoring itself is rated **Minimal**.
- **How we'll know**: the teacher logs on paper whether the card changed what she did that session, and whether flagged students' next-session independence rises.

**4. Mastery criteria with delayed checks and an exit from endless remediation.** *Why fourth:* the retention evidence supports it (B), and it fixes "done in one sitting, never re-verified". The later-day part depends on an **owner decision**, because the app stores nothing between visits and the save code is the only existing mechanism. *Files:* `src/tree-config.js` (`progress.done`, `refresh`, a new `confirm` and `stuck`), `src/progress.js` (`meetsRule`, `status`, `step`), `src/savecode.js` (version 2, since the version 1 skill list is frozen), `docs/privacy/privacy-review.md` (save-code table), `src/clicked.js` (`laterDay`), `src/game.js` (quest refresh item), tests `test/progress.js`, `test/savecode.js`, `test/clicked.js`. *Current:* `done: { problems: 3, … explanation: { need: true, minWords: 3 } }`; done never reverts; refresh glow at 14 days; the later-day check is hard-coded "not yet". *Proposed (adjustable):* "provisional" after 3 different independent solves including one from a mixed set, plus an explained step. "Kept" (confirmed) after a later-day check of 2 fresh items with no hints, at least 1 day later (the quest's refresh slot delivers it). A check-up credit counts as provisional only. A wheel-spinning guard switches the explanation and flags the teacher. *Owner decision:* add one bit per skill (provisional vs kept) to save code v2 and update the privacy review. The student holds the code, and no identity or work is stored. Without that decision, ship only an in-session delayed item, placed after two other problems, honestly labeled "later in this visit", with `laterDay` left at "not yet". 
- The student **sees**: "This skill needs one more check on a different day. Bring your save code next time to finish it."
- The student **does**: solves 2 fresh items with no hints on a later day.
- If they **struggle**: back to practice with the picture; two misses go to the teacher.
- **Why it might help**: 5-in-a-row predicts transfer better than 3 (B); retention-based mastery definitions (B); self-paced mastery without support is weak (EEF).
- **How we'll know**: the share of "provisional" skills that pass the later check, compared with the pilot's delayed paper test.

**5. A "same pan vs both pans" balance visual, narrow and faded.** *Why fifth, not higher:* the teacher's observation and dual coding support a picture, but the balance evidence for grades 7–9 is mixed-to-negative, it breaks with negatives, and the contrast itself is untested (C). The teacher can already do it physically in the session. It is moderately feasible, needing a new scene and leak tests. *Files:* `src/visuals.js` (a two-frame `balance` contrast scene as pure data plus `draw()`), `src/pictures-config.js` (`visuals` limits; eligibility, positive-only; fading counts), `src/strings.js` (`vz-` captions EN/ES), `src/pictures.css`, `src/steps.js` (`visual()` for `combine-like-terms` and `undo-add-sub` on equations), `src/app.js` (`vzAttach()` for `inverse-inside-side`), tests `test/visuals.js` (leak scan EN/ES) and `test/e2e.js` (keyboard, reduced motion, forced colors, screen-reader text). *Current:* `balance()` draws one line as chips, "Nothing is added up", with the caption "Both pans must stay level. Whatever you do to one pan, do to the other." No before/after, no tip, no same-pan contrast. *Proposed:* frame 1 is the line before; frame 2 is after one action. Same pan means groups slide together with no total shown, and the beam stays level. Both pans means equal items leave each pan, and the beam stays level. One pan only (the student's own line) means the beam tips, with the pan that lost weight rising. That is deterministic for positive-only equations with positive solutions, so it needs no solution value. It is offered automatically only the first two times per session (proposal), then on request. It is never shown for equations with negatives; those fall back to tiles on a two-sided mat. 
- The student **sees**: their own two pans, then the one action they took, and the beam level or tipped.
- The student **does**: names the action ("same pan" or "both pans") and rewrites the line.
- If they **struggle**: the teacher's physical balance, then Part B tiles for signed items.
- **Why it might help**: dual coding of the relational "=" (A/B correlational: Knuth; Booth & Koedinger), contrast between two actions (C).
- **How we'll know**: whether students later name the move correctly with **no picture** on delayed items, and whether picture requests decline (fading working) rather than rise (crutch).

**Smaller items after the top five** (details in the implementation plan). (6) A detector for one-side-only lines that fall to `other` today (`4x + 10 = 2x + 16 → 2x + 10 = 2x + 16`). (7) Slope mistakes named `arithmetic`: add the proposed `slope-flipped` and `rate-ignores-x-step` ids. (8) Content fixes for identities. The linear-equations boss mission `Solve 5(x − 2) + 3x = 2(4x − 7) + 4` is an identity (owner decision: replace it with the verified `Solve 5(x − 2) + 3x = 2(2x − 7) + 16`, x = 3, or relabel it as a special-case mission). The teacher's `3(2x + 1) − 4x = 2(x − 5) + 13` is also an identity: use the verified `3(2x + 1) − 4x = 4(x − 5) + 13` (x = 5) or keep it as a labeled extension. Add the proposed `variable-canceled-to-zero` detector so `x = 0` after `0 = 0` is no longer called "Added a value that doesn't work". (9) Stale README and CLAUDE.md counts: 37-entry catalog (actually 42); v0.11 test results of 489 cases (actually 545/545 and 202/202); "53 partial, 55 not yet" (actually 62 and 46); "39 … 102 coming soon" (92 finishable, 49 coming soon). (10) Level-3 example selection that prefers the problem's own skill. (11) Game-layer reweighting toward independent and self-corrected solves (owner decision).

### A feasible four-week pilot

**What it is for.** The pilot should tell the teacher and the owner whether the changed app, inside the 10–15 minute session, is associated with better independent accuracy, retention and transfer for a few students like Dulce, and whether its diagnoses match the teacher's. It **cannot establish causal impact**. A handful of students, no randomized comparison, a teacher who is also the designer, practice effects from testing, and ordinary growth all compete with the app as explanations. A simple pre/post difference must not be reported as "the app worked". The design below follows the course's design-challenge shape (know the learner → baseline task → practice experience → monitor → equivalent final task → evidence-based claim → redesign) and adds two features that make the evidence more interpretable without making it causal.

**Privacy first.** No student uses the app with real work until a **signed data-privacy agreement** is in place under **NY Education Law 2-d** and **FERPA**. **COPPA** applies to any child under 13 and to any online service that collects data from children, so the district checks it as well. Anthropic is listed as a subcontractor if the AI coach is on. The teacher keeps a paper key of anonymous codes, and the app never sees a name. Work used for analysis is transcribed without names and with no photos of faces or name fields. The app's existing rule (no accounts, no stored work) stays in force. Any new field sent to the class server would need the privacy review updated first, and the pilot does not need one.

| Week | What happens | Measures (kept separate) |
|---|---|---|
| 0 (before) | Know the learner: strengths, interests and when math feels easier, in the teacher's own notes. **Baseline task** on paper, 15 minutes. Form A or B (counterbalanced): 2 combine-first equations, 2 variables-on-both-sides, 1 distribute, 1 short story problem, a 4-item "which move first?" sort with a reason sentence, and a confidence rating 1–4 per item. Also a **control skill** not taught in the pilot (e.g., slope items) | Independent accuracy (items correct with no help); reasoning (rubric 0–2 on the reason sentence); confidence |
| 1–3 | **Practice experience**: three 10–15 minute sessions a week in the format above, Lessons 1–2 (Lesson 3 optional). Paper practice journal per session: move used, confidence 1–4, one sentence "what I noticed". The teacher copies the hand-off card's tallies onto paper | **Hint dependence** (share of solves with help; deepest rung); **participation** (sessions attended / offered; problems started vs finished); time in app (recorded separately and *not* treated as learning); diagnosis agreement (teacher's label vs the app's for each flagged line) |
| 3 (end) | **Equivalent final task**: the other form, fresh items of the same structure, never seen in the app | Independent accuracy; reasoning; confidence |
| 4 (≥7 days after the last practice on these skills) | **Delayed retention check**: a short Form C plus a **transfer** item (a new story context requiring a combine-first step) and the control skill again | Retention; transfer; control-skill change |

Two design features strengthen interpretation. **A within-student control skill.** If the practiced skill improves and the untaught skill does not, practice-specific learning is a more plausible explanation than general growth or test familiarity, though still not proven. **A staggered start, if there are 2–3 students.** If one student begins a week later and improves only after starting, the multiple-baseline logic is more convincing than a single pre/post. Items for all forms are written from templates, checked by the engine, and kept out of the practice pool. The team states its success criteria (adjustable) *before* week 1, for example: delayed accuracy on combine-first equations at or above final-task accuracy; `inverse-inside-side` errors falling across sessions; the share of help-assisted solves falling; teacher–app agreement on flagged lines high enough that the teacher trusts the label. The final step is the course's evidence-based claim ("Our evidence suggests that the intervention helped the learner … because …"), including what did not work, and a keep / change / add redesign.

### Claims that remain uncertain

These claims are used in this report but rest on limited or indirect evidence, and none should be stated as proven.

| Claim | Why it is uncertain |
|---|---|
| A misconception-specific label beats a generic "check this line" for these students | No Algebra I study compares them; inferred from feedback research (C) |
| The same-pan/both-pans contrast helps Dulce-type students | Untested; balance evidence for grades 7–9 is mixed-to-negative (B, C) |
| SolveMe Mobiles improve learning | No evaluation found |
| The teacher's observation that visuals help these students | One teacher's report; to be tested with visual-free delayed items |
| Interleaving benefits transfer to students who failed Algebra I | Trials were grade 7 general samples; outcomes were practiced problem types |
| Rohrer et al. 2020 d ≈ 0.83 | Secondary-sourced; raw 61% vs 38% from the WWC review and summaries |
| PG 26 (2021) ratings of all six recommendations as Strong | Stated in the official summary; one research pass could not extract the PDF's table cleanly; K–6 evidence only |
| Gersten et al. 2009 per-component effect sizes; VanLehn 2011 tutoring comparisons; Barroso pooled anxiety correlation; Witzel, Jitendra, Booth effect sizes | Not verified; not quoted |
| Spacing intervals for algebra procedures | Math-procedure spacing has nulls; no study with this population |
| Mastery thresholds (3 vs 5 in a row; 80–90%) for these students | ASSISTments poster and EEF guidance; not Algebra I repeaters |
| Fryer "input incentives work" | Working-paper framing; the published version reports zero test effects |
| Streak and freeze-day effects on learning | No educational evidence |
| Growth-mindset effects for at-risk students | Active controversy (Macnamara & Burgoyne vs Tipton et al.) |
| Repeating Algebra I "harms" C-or-better students | Press framing sharper than the WestEd summary; descriptive data |
| Just-in-time prerequisite repair beats pull-back remediation in high school | Elementary, observational evidence only |
| All three lesson sequences, timings and thresholds | Design proposals, math-verified but untested with students |

## Conclusion

The research changes the question from "how do we motivate students who have failed?" to "**how do we stop giving them reasons to stop trying?**" For Dulce, the app's most consequential flaw is not a missing reward. It is a confident explanation of a mistake she did not make, delivered at the moment she is most ready to learn the distinction she lacks. The evidence for this population favors accuracy over volume. That means accurate naming, two clearly named moves taught separately, then mixed, then checked later without help, with every independent success made visible to the student in private. The biggest effect sizes belong to adults who show up daily, so the software's best contribution is to make those adults faster and better informed, not to replace them.

Two implications go beyond the immediate build list. First, the app's architecture, where every surface keys off one engine-chosen mistake id, makes **diagnostic accuracy the main lever for learning quality**. That argues for testing the naming layer against teacher judgment on real, anonymized work as soon as a data-privacy agreement allows. It also argues for preferring a neutral "this line changed the equation; here's how to see it" over a confident guess whenever detectors disagree. Second, almost every useful mastery and retention feature runs into the app's deliberate decision to remember nothing. That decision is right for privacy. The save code shows that a student-held, identity-free record can carry just enough (provisional vs kept, freshness) to support later-day checks, and making that decision explicitly is the owner's most consequential next step.

## Bibliography

Practice guides and syntheses
- What Works Clearinghouse. *Teaching Strategies for Improving Algebra Knowledge in Middle and High School Students* (Star et al., 2015, rev. 2019). https://ies.ed.gov/ncee/wwc/practiceguide/20
- What Works Clearinghouse. *Assisting Students Struggling with Mathematics: RtI for Elementary and Middle Schools* (Gersten et al., 2009). https://ies.ed.gov/ncee/wwc/PracticeGuide/2
- What Works Clearinghouse. *Assisting Students Struggling with Mathematics: Intervention in the Elementary Grades* (Fuchs et al., 2021). Summary: https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC-PraxGuide-Elementary-Math-Summary-508c.pdf; full guide: https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC2021006-Math-PG.pdf
- What Works Clearinghouse. *Teaching Academic Content and Literacy to English Learners* (2014). https://ies.ed.gov/ncee/wwc/PracticeGuide/19
- REL Central. *Toolkit to Support Evidence-Based Algebra Instruction in Middle and High School*. https://ies.ed.gov/ncee/rel/algebra-middle-and-high-school/
- EEF Teaching and Learning Toolkit: Feedback https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/feedback; Mastery learning https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/mastery-learning; Metacognition https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/metacognition-and-self-regulation; Collaborative learning https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/collaborative-learning-approaches
- Dunlosky, J., et al. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest* 14(1). https://doi.org/10.1177/1529100612453266

Instruction, examples, feedback, tutors, mastery
- Gersten, R., et al. (2009). Mathematics instruction for students with learning disabilities: A meta-analysis. *Review of Educational Research*. https://education-eng.macam.ac.il/print/1568
- Kirschner, P., Sweller, J., & Clark, R. (2006). Why minimal guidance during instruction does not work. *Educational Psychologist* 41(2). https://eric.ed.gov/?id=EJ736299
- Stockard, J., et al. (2018). The effectiveness of Direct Instruction curricula. *Review of Educational Research*. https://scholarsbank.uoregon.edu/items/9c5db747-52be-4bd8-8771-b05d0f7c0b01/full
- Booth, J., Lange, K., Koedinger, K., & Newton, K. (2013). Using example problems to improve student learning in algebra. *Learning and Instruction* 25. https://doi.org/10.1016/j.learninstruc.2012.11.002
- Rittle-Johnson, B., & Star, J. (2007). Does comparing solution methods facilitate conceptual and procedural knowledge? *J. Educational Psychology* 99(3). https://eric.ed.gov/?id=EJ772031
- Rittle-Johnson, B., Star, J., & Durkin, K. (2009). The importance of prior knowledge when comparing examples. *J. Educational Psychology*. https://eric.ed.gov/?id=EJ860917; chapter summary (2017): https://cdn.vanderbilt.edu/t2-my/my-prd/wp-content/uploads/sites/3147/2020/01/RittleJohnson_Star_Durkin_2017_ComparisonChapter.pdf
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist*. https://scispace.com/pdf/the-expertise-reversal-effect-5y3mqyx7oo.pdf
- Rey, G., & Fischer, A. (2013). The expertise reversal effect concerning instructional explanations. *Instructional Science* 41. https://dx.doi.org/10.1007/s11251-012-9237-2
- Kluger, A., & DeNisi, A. (1996). The effects of feedback interventions on performance. *Psychological Bulletin* 119(2). https://mrbartonmaths.com/resourcesnew/8.%20Research/Marking%20and%20Feedback/The%20effects%20of%20feedback%20interventions.pdf
- Wisniewski, B., Zierer, K., & Hattie, J. (2020). The power of feedback revisited. *Frontiers in Psychology* 10:3087. https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full
- Pane, J., et al. (2014). Effectiveness of Cognitive Tutor Algebra I at scale. *EEPA* 36(2); WWC review: https://ies.ed.gov/ncee/WWC/Study/82197; log analysis, Israni, Sales & Pane (2018): https://arxiv.org/pdf/1802.08616
- Kulik, J., & Fletcher, J. D. (2016). Effectiveness of intelligent tutoring systems. *Review of Educational Research* 86(1). https://apps.dtic.mil/sti/pdfs/AD1030353.pdf
- Roschelle, J., Feng, M., Murphy, R., & Mason, C. (2016). Online mathematics homework increases student achievement. *AERA Open*. https://core.ac.uk/download/217066368.pdf
- Kelly, K., Wang, Y., Thompson, T., & Heffernan, N. (2015). Defining mastery: Knowledge tracing versus N-consecutive correct responses. EDM 2015. https://www.educationaldatamining.org/EDM2015/proceedings/poster630-631.pdf
- Kai, S., et al. (2018). Decision tree modeling of wheel-spinning and productive persistence. *J. Educational Data Mining* 10(1). https://jedm.educationaldatamining.org/index.php/JEDM/article/view/210
- Aleven, V., McLaren, B., Roll, I., & Koedinger, K. (2006). Toward meta-cognitive tutoring. *IJAIED* (summary). https://learnlab.org/research/wiki/index.php/Help_abuse
- Aleven, V., et al. (2003). Help seeking and help design in interactive learning environments. *Review of Educational Research* 73(3). https://journals.sagepub.com/doi/abs/10.3102/00346543073003277
- Baker, R., Corbett, A., Koedinger, K., & Wagner, A. (2004). Off-task behavior in the Cognitive Tutor classroom. CHI. https://hci.rwth-aachen.de/materials/conferences/CHI2004/1p383.pdf
- Mevarech, Z., & Kramarski, B. (1997). IMPROVE. *American Educational Research Journal* 34(2). https://cris.biu.ac.il/en/publications/improve-a-multidimensional-method-for-teaching-mathematics-in-het/
- Jitendra, A., et al. (2017). A randomized trial of schema-based instruction on proportional problem-solving. *J. Learning Disabilities* 50(3). https://doi.org/10.1177/0022219416629646

Tutoring and intensive algebra
- Guryan, J., et al. (2023). Not too late: Improving academic outcomes among adolescents. *American Economic Review*. https://doi.org/10.1257/aer.20210434; NBER w28531: https://www.nber.org/papers/w28531; IPR summary: https://www.ipr.northwestern.edu/news/2021/study-high-dosage-tutoring.html
- Nickow, A., Oreopoulos, P., & Quan, V. (2020). The impressive effects of tutoring on PreK-12 learning. NBER w27476. https://www.nber.org/papers/w27476
- Cortes, K., Goodman, J., & Nomi, T. (2015). Intensive math instruction and educational attainment: Double-dose algebra. *J. Human Resources* 50(1). https://bpb-us-e2.wpmucdn.com/sites.uci.edu/dist/1/1159/files/2021/03/Cortes-Goodman-Double-Dose.pdf; NBER w20211: https://www.nber.org/papers/w20211
- Fong, A., Jaquet, K., & Finkelstein, N. (2014). *Who Repeats Algebra I…?* REL West. https://www.wested.org/resource/whorepeatsalgebra/; press coverage: https://hechingerreport.org/california-study-finds-harm-repeating-algebra-questions-whether-benefits-anyone/

Visual models, representations and practice schedules
- Otten, M., Van den Heuvel-Panhuizen, M., & Veldhuis, M. (2019). The balance model for teaching linear equations: A systematic literature review. *IJ STEM Education* 6:30. https://doi.org/10.1186/s40594-019-0183-2
- Otten, M., et al. (2019). Developing algebraic reasoning in primary school using a hanging mobile. https://ipabo.nl/publicatie/developing-algebraic-reasoning-in-primary-school-using-a-hanging-mobile-as-a-learning-supportive-tool
- Vlassis, J. (2002). The balance model: Hindrance or support? *Educational Studies in Mathematics* 49. https://doi.org/10.1023/A:1020229023965
- Ngu, B. H., & Phan, H. P. (2016). Comparing balance and inverse methods on learning equation solving. *Pedagogies* 11(1). https://doi.org/10.1080/1554480X.2015.1047836
- Knuth, E., Stephens, A., McNeil, N., & Alibali, M. (2006). Does understanding the equal sign matter? *JRME* 37(4). https://alibali.psych.wisc.edu/wp-content/uploads/sites/371/2018/02/KnuthStephensMcNeilAlibali2006.pdf
- Booth, J., & Koedinger, K. (2008). Key misconceptions in algebraic problem solving. *Proc. CogSci 30*. https://pact.cs.cmu.edu/pubs/BoothKoedingerCogSci2008.pdf
- Kieran, C. (1981). Concepts associated with the equality symbol. *Educational Studies in Mathematics* 12(3). https://doi.org/10.1007/BF00311062
- Lima, R. N., & Tall, D. (2008). Procedural embodiment and magic in linear equations. *Educational Studies in Mathematics* 67(1). https://core.ac.uk/download/49008.pdf
- Carbonneau, K., Marley, S., & Selig, J. (2013). A meta-analysis of the efficacy of teaching mathematics with concrete manipulatives. *J. Educational Psychology* 105(2). https://doi.org/10.1037/a0031084
- Witzel, B., Mercer, C., & Miller, M. D. (2003). Teaching algebra to students with learning difficulties. *LD Research & Practice* 18(2). https://doi.org/10.1111/1540-5826.00068
- Watt, S., Watkins, J., & Abbitt, J. (2016). Teaching algebra to students with learning disabilities. *J. Learning Disabilities* 49(4). https://doi.org/10.1177/0022219414564220
- Watt, S., & Therrien, W. (2016). CRA fraction pre-teaching (WWC review). https://ies.ed.gov/ncee/wwc/study/87461
- Fyfe, E., McNeil, N., Son, J., & Goldstone, R. (2014). Concreteness fading in mathematics and science instruction. *Educational Psychology Review* 26. https://doi.org/10.1007/s10648-014-9259-1
- Pashler, H., McDaniel, M., Rohrer, D., & Bjork, R. (2008). Learning styles: Concepts and evidence. *PSPI* 9(3). https://doi.org/10.1111/j.1539-6053.2009.01038.x
- Rogowsky, B., Calhoun, B., & Tallal, P. (2015). Matching learning style to instructional method. *J. Educational Psychology* 107(1). https://doi.org/10.1037/a0037478
- Ainsworth, S. (2006). DeFT: A conceptual framework for learning with multiple representations. *Learning and Instruction* 16(3). https://doi.org/10.1016/j.learninstruc.2006.03.001
- Mayer, R. Principles for reducing extraneous processing in multimedia learning (Cambridge Handbook chapter). https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/C98AB3A6CE760DD63C048936EA0B3B44
- Rohrer, D., Dedrick, R., & Stershic, S. (2015). Interleaved practice improves mathematics learning. *J. Educational Psychology* 107(3). https://doi.org/10.1037/edu0000001 (PDF: https://gwern.net/doc/psychology/spaced-repetition/2014-rohrer-2.pdf)
- Rohrer, D., Dedrick, R., Hartwig, M., & Cheung, C.-N. (2020). A randomized controlled trial of interleaved mathematics practice. *J. Educational Psychology* 112(1). https://doi.org/10.1037/edu0000367; WWC review: https://ies.ed.gov/ncee/wwc/Study/88770
- Secondary summaries quoting Rohrer et al. 2020's d ≈ 0.83: Matuschak, A. Evergreen notes. https://notes.andymatuschak.org/zRY97sYVywAXpocmqGiv6aL6TM7aA6ZK49Y2; Structural Learning, "Mix it up" research briefing. https://www.structural-learning.com/research-briefings/mix-it-up
- Carvalho, P., & Goldstone, R. (2014). Effects of interleaved and blocked study on delayed test of category learning generalization. *Frontiers in Psychology* 5:936. https://doi.org/10.3389/fpsyg.2014.00936
- Hopkins, R., Lyle, K., Hieb, J., & Ralston, P. (2016). Spaced retrieval practice increases college students' retention of mathematics knowledge. *Educational Psychology Review* 28(4). https://doi.org/10.1007/s10648-015-9349-8
- Barzagar Nazari, K., & Ebersbach, M. (2019). Distributed practice in mathematics. *Applied Cognitive Psychology* 33. https://doi.org/10.1002/acp.3485
- Ebersbach, M., & Barzagar Nazari, K. (2020). No robust effect of distributed practice on mathematical procedures. *Frontiers in Psychology* 11:811. https://doi.org/10.3389/fpsyg.2020.00811
- DeJarnette, A., & Hord, C. (2019). Strategies used by students with learning disabilities for reasoning about slope. PME-NA 41. https://par.nsf.gov/servlets/purl/10149116
- Barshay, J. (2021). Proof points: When remedial education gets woven into class time (Zearn/TNTP). *Hechinger Report*. https://hechingerreport.org/proof-points-when-remedial-education-gets-woven-into-class-time/

Students, motivation and incentives
- Ashcraft, M., & Krause, J. (2007). Working memory, math performance, and math anxiety. *Psychonomic Bulletin & Review* 14(2). https://www.andrews.edu/ceis/gpc/faculty-research/montagano-research/working_memory_math.pdf
- Scheibe, D., Was, C., & Thompson, C. (2022). Expressive writing replication. https://escholarship.org/content/qt7378s5s2/qt7378s5s2.pdf
- Pizzie, R., & Kraemer, D. (2023). Study-skills and reappraisal interventions for math-anxious high school students. *npj Science of Learning*. https://doi.org/10.1038/s41539-023-00188-5
- Abedi, J., & Lord, C. (2001). The language factor in mathematics tests. *Applied Measurement in Education* 14(3). https://scispace.com/pdf/the-language-factor-in-mathematics-tests-1o16uxplej.pdf
- Deci, E., Koestner, R., & Ryan, R. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin* 125(6). https://depts.washington.edu/techdocs/papers/deciExtrinsicRewardsAndIntrinsicMotivation99.pdf; (2001) reply: https://www.selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf
- Fryer, R. (2011). Financial incentives and student achievement: Evidence from randomized trials. *QJE* 126(4). https://ideas.repec.org/a/oup/qjecon/v126y2011i4p1755-1798.html; NBER WP 15898 (2010): https://www.nber.org/papers/w15898
- Levitt, S., List, J., Neckermann, S., & Sadoff, S. (2012/2016). The behavioralist goes to school. NBER WP 18165. https://www.nber.org/system/files/working_papers/w18165/revisions/w18165.rev1.pdf
- Bettinger, E. (2012). Paying to learn. *REStat* 94(3). https://www.povertyactionlab.org/evaluation/effect-financial-incentives-elementary-school-test-scores-united-states
- Ratinho, E., et al. (2026). Gamification in mathematics education: Systematic review and meta-analysis. *Educational Psychology Review* 38, art. 16. https://doi.org/10.1007/s10648-025-10108-1
- Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. *Educational Psychology Review*. https://doi.org/10.1007/s10648-019-09498-w
- Hamari, J., Koivisto, J., & Sarsa, H. (2014). Does gamification work? https://www.lescahiersdelinnovation.com/wp-content/uploads/2019/06/2014-hamari_et_al-does_gamification_work.pdf
- Hanus, M., & Fox, J. (2015). Assessing the effects of gamification in the classroom. *Computers & Education* 80 (secondary summary). https://www.smhp.psych.ucla.edu/pdfdocs/gamil.pdf
- Landers, R., Bauer, K., & Callan, R. (2017). Gamification of task performance with leaderboards. *Computers in Human Behavior* 71. https://doi.org/10.1016/j.chb.2015.08.008
- Abramovich, S., Schunn, C., & Higashi, R. (2013). Are badges useful in education? *ETR&D*. https://www.lrdc.pitt.edu/Schunn/papers/Abramovich-Schunn-Higashi.pdf
- Silverman, J., & Barasch, A. (2023). On or off track: How (broken) streaks affect consumer decisions. *J. Consumer Research* 49(6). https://academic.oup.com/jcr/article-abstract/49/6/1095/6623414
- Yeager, D., et al. (2019). A national experiment reveals where a growth mindset improves achievement. *Nature* 573. https://www.nature.com/articles/s41586-019-1466-y
- Sisk, V., Burgoyne, A., et al. (2018). To what extent and under which circumstances are growth mind-sets important? *Psychological Science*. https://englelab.gatech.edu/articles/2018/Sisk,%20Burgoyne%20et%20al.%20(2018)%20-%20Mindset%20and%20Academic%20Achievement.pdf
- Macnamara, B., & Burgoyne, A. (2023). Do growth mindset interventions impact students' academic achievement? *Psychological Bulletin* 149. https://doi.org/10.1037/bul0000352
- Mueller, C., & Dweck, C. (1998). Praise for intelligence can undermine children's motivation and performance. *JPSP* 75(1). https://www.columbia.edu/cu/psychology/courses/3615/Readings/Mueller_Dweck.pdf
- Brummelman, E., et al. (2014). "That's not just beautiful—that's incredibly beautiful!" *Psychological Science* (summary). https://www.bps.org.uk/research-digest/inflated-praise-your-children-incredibly-bad-idea
- Hulleman, C., & Harackiewicz, J. (2009). Promoting interest and performance in high school science classes. *Science* 326. https://sparq.stanford.edu/sites/g/files/sbiybj19021/files/media/file/hulleman_harackiewicz_2009_-_promoting_interest_performance_in_high_school_science_classes.pdf
- Harackiewicz, J., et al. (2016). Closing achievement gaps with a utility-value intervention. *JPSP*. https://pmc.ncbi.nlm.nih.gov/articles/PMC4853302
- Patall, E., Cooper, H., & Robinson, J. (2008). The effects of choice on intrinsic motivation. *Psychological Bulletin* 134(2). https://selfdeterminationtheory.org/wp-content/uploads/2019/10/2008_PatallCooperRobinson_PsychBulletin.pdf
- Bandura, A., & Schunk, D. (1981). Cultivating competence, self-efficacy, and intrinsic interest through proximal self-motivation. *JPSP* 41(3). https://uploads-ssl.webflow.com/59faaf5b01b9500001e95457/5bc552d85141987915dab842_Bandura%20&%20Schunk,%201981.pdf

Tools and the case
- SolveMe Mobiles (EDC). https://solveme.edc.org/mobiles/#play (no evaluation found)
- Learning Scientists, six strategies. https://www.learningscientists.org/blog/2016/8/18-1
