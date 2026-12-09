# How the app feels to a student: review, December 2026

The biggest finding: the math help is kind and smart, but students drown in it. There are 53 to 74 buttons on a page, help piles up instead of replacing itself, and "next problem" is the quietest button after a win. The biggest opportunity is to give each screen one obvious next step and to let the good pictures do more of the teaching, with no change to any rule.

## How this review was done

We read the research on what makes math practice boring or engaging for teens who struggle. Then three AI agents used the built app as students would: a 15-year-old on an iPhone on a first visit, a frustrated student on a laptop who keeps slipping, and a Spanish reader on a small Android phone. Two more agents counted every button on every screen and checked every picture the app can draw. A skeptic agent then checked each claim against the code and threw out ideas that already exist or would break a rule. These were agents acting as students, not real students, so treat the "student" quotes as informed guesses. This is a review only: nothing in the app was changed.

One caution on sources: the research agent could search the web but could not open the pages. Each link is a real search result. Open it before you quote a number to anyone.

## The ten changes that matter most

Ranked by how much they help students for the work they take.

1. **Fix the parabola sketch so students can't count the answer off it.** Why: today its tick marks let a student count the roots and the vertex, which breaks the "pictures never show the answer" rule. Goal 2 (and the rules). Small.
2. **Draw the student's typed points on the grid and number line.** Why: the grid sits empty while students type points above it, so the best picture in the app looks broken. Goals 2, 4. Small to medium.
3. **Explain a locked skill kindly, and say what's still missing.** Why: a student who just solved a problem sees "Locked" and reads it as "my work didn't count." Goals 1, 4. Small.
4. **One obvious way in on Practice.** Why: the first screen offers three ways in, 12 topic pills, 10 problems and someone else's marked-up work. Struggling students freeze when given many choices. Goals 4, 1. Medium.
5. **After a solve, one big "Next problem" button right under the win.** Why: six boxes follow a solve, and the next problem is the faintest button among them. Goals 4, 1, 3. Medium.
6. **Help that replaces itself instead of piling up.** Why: three help tools each open their own panel. One problem's help grew to more than two screens tall. Goal 4. Medium.
7. **Never show the same help twice in a visit.** Why: asking for more help and getting the same example again is the fastest way to bore and discourage. Goals 3, 2. Medium.
8. **Hints that fit the kind of problem.** Why: a plotting problem gets hints about "both sides" and "what changed between line 1 and line 2." For a struggling student, a hint that doesn't fit is worse than none. Goals 4, 1. Medium.
9. **On the Skill tree tab, show the map first and fold the extras.** Why: on a phone the map starts on the third screen, and the tab is ten screens long. Goals 4, 1. Medium.
10. **A picture in every "Learn" step and worked example.** Why: plotting points is taught today in three lines of text with no grid. Research backs pictures that show the structure of the math. Goals 2, 3. Medium.

Just missing the list: "See what you found," a picture of the student's own answer after a solve (Goal 3, proposal 3.2).

---

## Goal 1: Friendly and comfortable

### 1.1 Say why a skill is locked without "your work didn't count"
Built in branch `feel-1-1-locked-skill-words`.
- **Now:** The Spanish student solved a skill's problem, then opened it on the tree. It said "Locked" with an unlock quiz ([drawer](review-2026-12-feel/c-23-drawer.png)). Another card says "3 of 3 on your own" next to "Working on it," with no word on what's missing ([region](review-2026-12-feel/a-41-region.png)).
- **Change:** On a locked skill the student has worked on, say "You've started this one, and your work is saved. It opens when …". On a "3 of 3" card, name what's left ("+ explain one step," "+ one mixed problem").
- **Why:** Feeling able to do it is the strongest driver of effort, so progress must look earned and visible ([Bureau et al., 2021](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8935530/)).
- **Who:** most students. **Size:** small. **Rules:** words only; the done rule doesn't change.

### 1.2 Kinder words around help and XP
Built in branch `feel-1-2-kinder-help-words`.
- **Now:** After reading one hint, a student sees "Help is fine; this one just doesn't count toward done." It stings. Right after a win, the naming note warns "won't earn XP." "Explain one step to finish it" sits next to "Finish today's session," and "finish" means two different things ([session done](review-2026-12-feel/a-38-session-done.png)). "Today's quest is done" shows in the middle of a session.
- **Change:** Use sentences that don't sting. Drop the XP warning right after a win. Name the skill in the explain line. Say the session goes on when the quest is done.
- **Why:** A tone that explains why and invites builds self-motivation. Pressure works against it ([Patzak & Zhang, 2025](https://selfdeterminationtheory.org/wp-content/uploads/2025/09/2025_PatzakZhang_BlendingTeacher.pdf)).
- **Who:** every student. **Size:** small. **Rules:** words only.

### 1.3 Honest celebration words
Built in branch `feel-1-3-honest-celebration`.
- **Now:** After four levels of "What's next?" (the last one a worked example) and a warm-up, the app says "You did every step on your own." The student felt the praise was fake.
- **Change:** Say "You did every step yourself, with a look at an example."
- **Why:** Praise that isn't true carries no information and loses trust ([Wisniewski, Zierer & Hattie, 2020](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full)).
- **Who:** some students. **Size:** small. **Rules:** words only. Whether this help should count toward done is a decision (see below).

### 1.4 Check-up words that don't sound like a miss
Built in branch `feel-1-4-checkup-words`.
- **Now:** After two right answers, the check-up says "Got it. We'll work on this one together." After two misses it says the same thing ([card 3](review-2026-12-feel/a-07-checkup-card3.png)). Giving the same line either way is on purpose, but the words sound like a miss.
- **Change:** Use a neutral line ("Thanks. On to the next one."). Say "One more like this" when a second question comes on the same card. Add one sentence on why the starting point is where it is.
- **Why:** Safe, calm moments lower math anxiety, which eats up working memory ([meta-analysis, 2022](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8811497/)).
- **Who:** every student who takes it. **Size:** small. **Rules:** no verdict is shown and credit doesn't change.

### 1.5 Hold back "Regents ready" until it means something
Built in branch `feel-1-5-regents-ready-later`.
- **Now:** A new student reads "Regents ready: 1%" on the tree. The student's reaction was "ouch."
- **Change:** Show it only after a few skills are done, or as "n skills toward Regents."
- **Why:** Keep one progress signal and keep it encouraging ([Sailer & Homner, 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w)).
- **Who:** most students. **Size:** small. **Rules:** display only; the weights don't change.

## Goal 2: Engaging, with more diagrams and visuals

### 2.1 Fix two picture defects (a rule fix)
Built in branch `feel-2-1-picture-defects`.
- **Now:** The parabola sketch draws a tick at every whole number, centered on the vertex. On "Find the vertex of y = x² − 6x + 5," a student can count the roots (1 and 5) and the vertex (3) ([sketch](review-2026-12-feel/v-11-vertex-next3.png)). The leak guard checks words only, so it misses this. Separately, a screen reader hears "The {x} column holds…" on the table picture.
- **Change:** Remove the unit ticks and stop centering the window on the vertex. Or show no parabola on a vertex or root problem until the work is finished. Fill in the missing letter.
- **Why:** The rule says pictures never show the answer, and every control must make sense to a screen reader.
- **Who:** some students. **Size:** small. **Rules:** restores one.

### 2.2 Draw the student's typed points on the grid
Built in branch `feel-2-2-typed-points-on-grid`.
- **Now:** The student typed three points. The grid under them stayed empty, a full screen of blank squares ([empty grid](review-2026-12-feel/a-17-practice-1-slip.png)). Only taps draw dots, and tapping was the most fun moment of the walk ([tap](review-2026-12-feel/a-23-grid-tap.png)).
- **Change:** Draw what the student typed, shown as theirs. Nothing is worked out for them.
- **Why:** Visuals help when they link to the symbols the student wrote ([IES 2021 guide](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC-PraxGuide-Elementary-Math-Summary-508c.pdf)).
- **Who:** every student on a graph problem. **Size:** small to medium. **Rules:** none; it's the student's own marks.

### 2.3 Bigger grid squares and number-line marks on a phone
Built in branch `feel-2-3-bigger-grid-on-phone`.
- **Now:** Grid squares are about 9 px on an iPhone, and the two axes count by different steps. On the number line, half marks are about 6 px apart.
- **Change:** Set a minimum square size and let the student scroll or zoom the same window. The window still comes only from the problem.
- **Why:** Teens give up fast when a screen is fiddly ([NN/g](https://www.nngroup.com/reports/teenagers-on-the-web/)).
- **Who:** some students. **Size:** medium. **Rules:** none.

### 2.4 A picture in every "Learn" step and worked example
Partly built in branch `feel-2-4-learn-pictures`: some worked examples still have no picture (for example "Simplify 5 − (−2)" or a rounding problem), and the plotting grid draws only for examples whose last step is "plot".
- **Now:** The session teaches plotting points with three lines of text and no grid ([Learn step](review-2026-12-feel/a-15-session-start.png)). The worked example for a distributing slip shows a balance holding one "2(3x − 4)" block, which teaches nothing about distributing ([example](review-2026-12-feel/b-06-see-example.png)).
- **Change:** Draw the example's own numbers: a grid with "right 3, up 2" arrows for plotting, an area model for distributing, a tape for ax + b = c. For a line with parentheses, prefer the area model over the balance.
- **Why:** Worked examples plus a picture that maps to the math help beginners most ([IES algebra guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/20); [REL Southeast](https://ies.ed.gov/ncee/rel/infographics/pdf/REL_SE_Using_Visual_Representations.pdf)).
- **Who:** most students. **Size:** medium. **Rules:** none. The example is already checked and is never the student's problem.

### 2.5 New pictures for the units that have none
Partly built in branch `feel-2-5-new-unit-pictures`: the number unit (radicals and so on) still has no picture, and the slope triangle is drawn only from (y2 − y1)/(x2 − x1) as written, never from two points, because which way it leans would show the sign of the answer.
- **Now:** Pictures live in the first three units. A slip gets a picture 19% of the time in systems, 6% in exponential and never in number skills. An exponential slip opens a coach box with words only ([exponential](review-2026-12-feel/v-10-expo-check.png)).
- **Change:** Add these pictures, each with "?" for every worked value:
  - systems: two small tables of "?";
  - exponential: a "times chain" of boxes;
  - slope: a triangle with no grid or ticks;
  - completing the square: tiles with a "?" corner;
  - fractions and percents: fraction strips and a percent bar;
  - median and quartiles: number cards the student puts in order.
- **Why:** Same research as 2.4. A picture should appear when it helps, drawn from the student's line.
- **Who:** most students in later units. **Size:** medium each. **Rules:** each must pass the picture leak tests.

## Goal 3: As little boredom as possible

### 3.1 Never show the same help twice in a visit
Built in branch `feel-3-1-no-repeat-help`.
- **Now:** Hint 3 and "See an example" showed the identical worked example ([example](review-2026-12-feel/b-06-see-example.png)). The coach card and "What's next?" level 3 drew the identical area model ([coach card](review-2026-12-feel/b-04-first-check-feedback.png)). On a plotting problem, "See an example" repeated the Learn step word for word.
- **Change:** Remember, for this visit only, what was shown. Skip an example already seen. Draw the skill's other picture on a second press (61 skills have two).
- **Why:** Boredom lasts longer than frustration and goes with less learning and with gaming the system ([Baker et al., 2010](https://research.ateneo.edu/en/publications/better-to-be-frustrated-than-bored-the-incidence-persistence-and-/)).
- **Who:** most students. **Size:** medium. **Rules:** memory only, nothing stored.

### 3.2 "See what you found" after a finished problem
Built in branch `feel-3-2-see-what-you-found`.
- **Now:** A solve ends with a sparkle.
- **Change:** Show one picture of the student's own answer in its home: two lines crossing at their point, the parabola with their roots, the balance level with x alone, the dot plot with their median. It shows only after the math engine says the problem is finished, and it takes the sparkle's place.
- **Why:** A picture of the result makes growth visible and gives a reason to finish ([IES 2021 guide](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC-PraxGuide-Elementary-Math-Summary-508c.pdf)).
- **Who:** most students. **Size:** medium. **Rules:** none, because it comes after "finished" and keeps one picture per screen.

### 3.3 Celebrations that name what the student did
Built in branch `feel-3-3-celebrate-the-move`.
- **Change:** Say "Line 2 undid the +5 on both sides," taken from the moves in the student's own lines, instead of a general cheer. Keep it short, and only after the problem is finished.
- **Why:** Feedback about the work beats praise of the person ([Hattie & Timperley summary](https://www.unb.ca/fredericton/cetl/_assets/documents/teaching-tips/instructional-methods/which_type_feedback_when.pdf)).
- **Who:** most students. **Size:** medium. **Rules:** none.

### 3.4 A change of pace inside a session
Built in branch `feel-3-4-change-of-pace`.
- **Change:** Offer "Find the mistake" or "Which move comes first?" between practice problems, or after two slips in a row. Never on the last question.
- **Why:** Spotting a mistake in someone else's work is low-stress and builds understanding ([IES algebra guide, rec. 3](https://www.education.ne.gov/wp-content/uploads/2020/05/Teaching-Strategies-for-Improving-Algebra-Knowledge-in-Middle-and-High-School-Students-Recommendation-3.pdf)). The fix screen of a Find round was the best screen the Spanish student saw ([Find round](review-2026-12-feel/c-16-find-done-full.png)).
- **Who:** some students. **Size:** medium. **Rules:** none.

## Goal 4: Less confusing

### 4.1 One obvious way in on Practice
Partly built in branch `feel-4-1-one-way-in`: the planted sample sheet on the first screen is not folded, since that is decision 5 below.
- **Now:** The first screen has 53 to 62 controls ([first screen](review-2026-12-feel/a-01b-first-screen-full.png)): the session button, the optional check-up, 12 pills (8 are problem kinds and 4 are modes), 10 problems, and a sheet of someone else's work already marked "Look again." Students asked, "Is that work mine?"
- **Change:** While the session card shows, fold the rest behind "Or pick a problem myself." Put the 4 modes under "Other ways to practice." Once a problem is open, shrink the topic panel to "Pick another problem."
- **Why:** Choice helps when there are 2 to 4 options. It backfires for an unsure chooser facing a hard task ([Patall et al., 2008](https://pubmed.ncbi.nlm.nih.gov/18298272/); [Chernev et al., 2015](https://www.kellogg.northwestern.edu/academics-research/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual/)).
- **Who:** every student. **Size:** medium. **Rules:** keyboard and screen-reader names keep working, since this uses the browser's own open and close controls.

### 4.2 One "Next problem" after a solve
Partly built in branch `feel-4-2-one-next-problem`: the visit chips show under the teacher card only, not on the session's closing screen, which leaves out counts on purpose; the mini-map card is one line with its maps folded under "More about this problem" rather than removed.
- **Now:** After the win come "Which skills did you use?", "Explain one step," a dropdown and text box, a tangled mini-map, "Show the skills it used," "Open it on your tree," the visit chips and "Show your teacher." "Try another problem" is a faint text button in the middle ([after a solve](review-2026-12-feel/c-05-practice-checked-full.png)).
- **Change:** Put one filled "Next problem" button right under the win, and move focus to it. Shrink the mini-map card to one line ("You practiced: skill ▸ Open on your tree"). Show the visit chips and the mistake chip only on the session's closing screen and the teacher card.
- **Why:** Teens give up on cluttered screens. Use one main button per screen ([NN/g](https://nngroup.com/articles/usability-of-websites-for-teenagers)).
- **Who:** every student. **Size:** medium. **Rules:** none. (Hiding "Explain one step" behind "Bonus" is a decision, below.)

### 4.3 Help that replaces, not piles up
Built in branch `feel-4-3-help-replaces`.
- **Now:** The coach's hints, "What's next?" and "See an example" each open their own panel, with two counters on screen ("Hint 4" and "Help 1 of 4"). The help area grew to 1,891 px ([help pile](review-2026-12-feel/b-20-full-solution.png)).
- **Change:** When new help opens, fold the earlier help into one closed "Earlier help (n)." Close "What's next?" when the coach's hints move on, and the reverse. All three buttons stay. (Merging them into one is a decision.)
- **Why:** Extra material on screen spends attention the student needs for the math ([Mayer](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)).
- **Who:** most students. **Size:** medium. **Rules:** hints still pass the leak guard.

### 4.4 Hints and the input hint that fit the kind of problem
Partly built in branch `feel-4-4-hints-fit-kind`: the AI coach's prompt is unchanged (only the built-in hints fit the kind of problem), and function problems other than "compare" keep the catalog hints.
- **Now:** On a plotting problem, hint 1 asks "Which signs changed between line 1 and line 2?" when line 1 is just a point ([hint](review-2026-12-feel/a-19-hint1.png)). Hint 2 says "the same thing to both sides." The input box says "like 5x + 2 = 17." "What's next?" level 1 highlights the whole problem.
- **Change:** Give graph, data and function problems words of their own shape ("Which point moved the wrong way?"). Have level 1 mark one part of the problem.
- **Why:** Feedback helps most when it is about this task ([Wisniewski et al., 2020](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full)).
- **Who:** some students (every graph, data or function problem). **Size:** medium. **Rules:** every new word goes through the leak guard, in both languages, at two sentences or fewer.

### 4.5 A quiet header
Built in branch `feel-4-5-quiet-header`.
- **Change:** Hide "AI coach: off" when the AI is off (its sentence moves to "How it works"). Fold "Sound on" into Display, which already has a Sound group. Put Teacher view, Teacher notes and Map review in one closed "For teachers" box in the footer. Today any student can tick "Teacher view (shows answers)" and see the answer ([teacher view](review-2026-12-feel/a-42-teacher-toggle.png)).
- **Why:** Cut what doesn't serve the task ([Mayer](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)).
- **Who:** every student. **Size:** small. **Rules:** folding is not locking. Locking it is a decision.

### 4.6 A shorter top while working
Built in branch `feel-4-6-shorter-top`.
- **Now:** On a phone, the header and tabs take about 380 px, so the session's problem starts below the first screen ([session practice](review-2026-12-feel/d-390-05c-session-practice.png)).
- **Change:** During a problem, session step or check-up card, hide the small eyebrow, the intro paragraph and the AI pill.
- **Who:** most students. **Size:** small. **Rules:** the page title stays for screen readers.

### 4.7 Fewer controls around one line of work
Built in branch `feel-4-7-fewer-line-controls`.
- **Change:**
  - Close the 18 math keys by default on a laptop ("Math keys ▸"), and keep them open on touch screens.
  - Put sample work, Clear, Explore, photo and Skip in one "More" list. "Stop for now" stays in view.
  - Make the session's step line look like text, not buttons ([session practice](review-2026-12-feel/d-390-05c-session-practice.png)).
  - Hide Check, "What's next?" and "See an example" while the warm-up card is up.
  - Show "Read aloud needs a voice" once a visit, not under every problem.
- **Why:** Show features when they're useful, not all at once ([NN/g](https://www.nngroup.com/reports/teenagers-on-the-web/)).
- **Who:** most students. **Size:** small each. **Rules:** each list opens by keyboard and says whether it is open.

### 4.8 Focus mode for the check-up
Built in branch `feel-4-8-checkup-focus`.
- **Now:** "Check what I already know" jumps to the tree tab and drops the student under two paragraphs, with ten screens of tree below ([check-up start](review-2026-12-feel/a-02-checkup-start.png)).
- **Change:** While the check-up runs, hide the rest of the tab. Show fewer keys on a final-answer question (x, −, /, More). Make "Go back" a small text link.
- **Who:** most students who take it. **Size:** small to medium. **Rules:** none.

### 4.9 Skill tree: the map first, extras folded
Built in branch `feel-4-9-tree-map-first`.
- **Now:** On a phone the map starts 1,774 px down, after a check-up card, the session card, five legend chips and "My own problem" ([tree top](review-2026-12-feel/c-18-tree-scroll1.png)). Three buttons on the tab open the same session.
- **Change:**
  - Keep one session button.
  - Drop "My own problem" from the tree (it's on Practice).
  - Put missions, the toolbox and the formula sheet in one closed "My rocket and tools."
  - Show the legend only when asked.
  - Make the "Needs …" chips plain text in each card, which removes about 10 tab stops per region.
- **Who:** every student. **Size:** medium. **Rules:** none. (Moving the save code is a decision.)

### 4.10 A skill drawer with one main button
Built in branch `feel-4-10-drawer-one-button`.
- **Now:** The drawer has 14 buttons. Its sticky bar names the region, not the skill. On a phone it's a 406 px window over 2,211 px of content ([drawer](review-2026-12-feel/c-23-drawer.png)).
- **Change:** Put the skill's name in the bar, its status in words, and one filled button ("Practice this skill" or "Unlock with a quick check"). Fold "Opens next." Keep "Check this region" in the region header only. Make the sheet taller on a phone.
- **Who:** most students. **Size:** medium. **Rules:** none.

### 4.11 Region view for phones
Built in branch `feel-4-11-region-phone`.
- **Now:** A region is a wall of 15 locks, read top-down but meant to climb from the bottom. Its help text mentions arrow keys and Tab on a phone ([region](review-2026-12-feel/c-21-region.png)).
- **Change:** Open the region scrolled to "You are here." Use touch words on a touch screen. Show a region's mission only once it's within reach.
- **Who:** most students. **Size:** small to medium. **Rules:** none.

### 4.12 A clearer "Look again" mark
Built in branch `feel-4-12-look-again-mark`.
- **Now:** The line shows twice, with a "▸" inside the math. On one slip it sits under the 3 when the slip is the −4 ([mark](review-2026-12-feel/b-03-first-check-lines.png)). When a new slip comes, the hints vanish with no word why.
- **Change:** Drop the ▸ (keep the screen-reader words), and mark the right part of the line. That part needs an engine fix and a new test case first. Add one line when the hints start over: "This is a new slip, so the hints start again."
- **Who:** most students. **Size:** small plus medium. **Rules:** the engine change follows the test-case convention.

### 4.13 Keep the student's place
Built in branch `feel-4-13-keep-place`.
- **Change:** After Check, scroll the coach's picture and hint button into view, not just the headline. After "Next problem," land on the problem line ([next problem](review-2026-12-feel/b-22-try-another.png)). "Write this line" on a flagged graph line should replace that line instead of adding line 2. On a number line, the button should say "Clear the number line."
- **Who:** most students. **Size:** small each. **Rules:** none.

### 4.14 Smoother "Find the mistake"
Built in branch `feel-4-14-find-smoother`.
- **Change:** When nothing is solved yet, add a "Pick a problem" button to the note (today it's a dead end). Show the praise for a pick above the next question; today it's the other way around ([after pick](review-2026-12-feel/c-12-find-after-pick.png)). Bring the fix box into view. Use plainer choice labels.
- **Who:** some students. **Size:** small (labels medium). **Rules:** new labels go through the leak guard in both languages.

### 4.15 Spanish names
Partly built in branch `feel-4-15-spanish-names`: "Encuentra el desliz" still needs a teacher's check, so the "find-" words are unchanged.
- **Change:** The check-up is called "Revisión rápida," which clashes with "Repaso rápido" (the Quick review), and "revisión" means review. Rename it. Ask a teacher to check "Encuentra el desliz," since the student didn't know "desliz."
- **Who:** Spanish readers. **Size:** small. **Rules:** none.

---

## Simplify, screen by screen

Counts at phone width (390 px), whole page, from the button audit. "After" assumes the proposals above, not the decisions.

| Screen | Buttons now | After | What moves where |
|---|---|---|---|
| Header and footer | 5 (7 on the tree) | 4 | Sound into Display; AI pill hidden when off; teacher switches into "For teachers" |
| Practice, first screen | 57 | about 9 | Pills, problem list and sheet behind "Or pick a problem myself"; modes under "Other ways to practice" |
| A problem with a flagged line | 60 | about 30 | Topic panel shrinks to "Pick another problem"; sheet tools into "More"; earlier help folded |
| After a solve | 63 (8 in the feedback) | about 27 (3 in the feedback) | One "Next problem"; mini-map becomes one line; visit chips to closing screen and teacher card |
| Check-up card / question | 33 / 43 | 11 / about 15 | Rest of the tree hidden while it runs; 4 keys, the rest behind More |
| Session, Practice step | 28 | about 24 | Short top; "More" list; step line as plain text |
| Skill tree, world map | 30 | about 21 | One session button; rocket and tools folded; legend on request |
| Region and skill drawer | 67 (14 in drawer) | about 45 (8 in drawer) | "Needs" chips as text; one main drawer button; "Opens next" folded |
| Find the mistake round | 26 | about 10 | Pills shrink to "Back to problems"; session card hidden during the round |

## What boring vs. fun looks like

What the research says, in short:

- **Feeling able matters most.** Show real progress, often ([Bureau et al., 2021](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8935530/)).
- **Give a little choice, not many.** Two to four options; many options overwhelm unsure students ([Patall et al., 2008](https://pubmed.ncbi.nlm.nih.gov/18298272/)).
- **Cut what doesn't serve the task right now.** Extra details hurt learning ([Mayer](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf); [seductive details meta-analysis](https://news.wsu.edu/press-release/2020/03/19/seductive-details-inhibit-learning)).
- **Specific feedback beats praise** ([Wisniewski et al., 2020](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full)).
- **Worked examples first, then fade the help** ([Salden et al., 2010](https://link.springer.com/doi/10.1007/s11251-009-9107-8)).
- **Pictures that show the math's structure help; decoration doesn't** ([IES 2021](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC-PraxGuide-Elementary-Math-Summary-508c.pdf)).
- **Mixed practice works, even though it feels harder** ([Rohrer et al., WWC review](https://ies.ed.gov/ncee/wwc/Study/88770)).
- **Boredom is worse than a little frustration** ([Baker et al., 2010](https://research.ateneo.edu/en/publications/better-to-be-frustrated-than-bored-the-incidence-persistence-and-/)).
- **No clocks, no ranking, safe mistakes** ([math anxiety and working memory](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8811497/)).
- **Game pieces help a little; leaderboards can backfire** ([Sailer & Homner, 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w); [Hanus & Fox, 2015](https://dblp.org/rec/journals/ce/HanusF15)).
- **Stories tied to students' interests help most for those far behind** ([Walkington & Bernacki, 2018](https://www.doi.org/10.1007/S40593-018-0168-1)).
- **Teens give up fast on cluttered, wordy screens** ([NN/g](https://www.nngroup.com/reports/teenagers-on-the-web/)).

| Feels boring or overwhelming | Feels engaging and friendly |
|---|---|
| A screen full of tabs, badges and buttons | One problem, one Check, one way to ask for help |
| The same example shown twice | Something new each time help is asked for |
| "Great job!" for everything | "Line 2 undid the +5 on both sides." |
| A long text after a slip | A short question, then a picture of the student's own line |
| A long menu of topics and modes | "Next for you," plus two other choices |
| Points as the reason to work | Visible growth in the skill as the reason |

## What already works

Keep these. Students would like them.

1. **The picture in the coach box after a slip.** The area model with "?" boxes shows that −3 multiplies both terms without giving the answer ([coach card](review-2026-12-feel/b-04-first-check-feedback.png)). The frustrated student called it the most helpful thing in the app.
2. **Kind words everywhere.** "Let's look at line 1 together," a yellow "Look again" instead of red, "Using help never costs you XP," and "Want to try one anyway?" after "Not sure."
3. **Tapping the grid.** A dot with its label appears where you tap, and "Write this line" types it in ([tap](review-2026-12-feel/a-23-grid-tap.png)).
4. **The calm screens.** The session's Learn step has 9 controls. The warm-up card says "Three quick questions, then back to your problem." The closing screen is short and warm ([closing](review-2026-12-feel/a-39-closing.png)).
5. **The end of a Find round.** It shows the "as written" and "fixed" lines side by side, a picture, and one green "Try a similar one" ([Find round](review-2026-12-feel/c-16-find-done-full.png)).
6. **The tappable math words and the hint button that renames itself.** A glossary card is one sentence and a tiny example. "I'm still stuck" → "Show me a similar example," with a five-dash bar, tells students what comes next.

## Needs the owner's decision

Each of these touches a rule, a classroom choice or a deliberate design.

1. **Lock "Teacher view (shows answers)."** Today any student can tick it and see the answer. Options: a special link, a word to type, or the class-code page. This is a classroom and privacy choice. **Decided (December 2026): a special link.** The switch is in the page only with `?teacher=1` in its address; without it the teacher view stays off, even when it was left on in that browser. Where the address can't carry it (a Claude Artifact), a teacher word typed under "For teachers" does the same for the visit. It keeps students from finding it by accident; it is not a password (`E2E_ONLY=dec-1`).
2. **One help button.** Merge "What's next?" and "See an example" into the coach's hint ladder. This changes the order of help and what the teacher card records. **Decided (December 2026): not built.** Proposal 4.3 already makes each kind of help replace the last, and one button would change what the teacher card records.
3. **Count "What's next?" level 4, "See an example" and the warm-up as help.** This changes the done rule. Proposal 1.3 fixes only the words. **Decided (December 2026):** a worked example seen on the problem counts as help, whichever button showed it: "See an example" (help kind `example`) and "What's next?" level 4 (`next-4`), as the hint ladder's example (`hint-3`) already did. The kind note "No example yet" (`example-none`, `next-4-none`), levels 1 to 3 and the warm-up stay not help, and "with a look at an example" is now said only after the warm-up.
4. **Put "Explain one step" and naming the skills behind a closed "Bonus."** A step explained is part of the done rule, and fewer students might open it. **Decided (December 2026): not built.** Explaining a step is part of finishing a skill, so it stays in sight.
5. **No planted sample on the first screen.** You chose it on purpose to show what the checker does. **Decided (December 2026): not built.** The planted sample stays, to show what the checker does.
6. **Where the save code lives.** For example, a "Save my progress" button on the closing screen, with the box under "My rocket and tools." It's the only way to keep progress. **Decided (December 2026): built.** The closing screen of "Today's session" has one outlined "Save my progress" button that shows the save code in its place, with how to use it and the Copy button; the box itself stays on the Skill tree tab (`E2E_ONLY=dec-6`).
7. **The check-up gives a verdict, or picks the starting point differently.** One student missed inequalities and was sent to plotting points. This touches the check-up's rules. **Decided (December 2026): no verdict; the starting point moves.** A locked skill the student missed now leads to the nearest open skill under it that is not done (its own branch first, then fewest links), not the lowest one on its route, and the done screen says which skill it leads to ("You need it for …, so you start here."). In the reported case the start is two-step equations, not plotting points. The simulation's bars all hold (`diagnostic.quick.start` in `src/tree-config.js`; `E2E_ONLY=dec-7`).
8. **A story bar the student builds for line 1 of a word problem.** Line 1 of a story is hidden from pictures on purpose. Is a bar the student builds their own work? It would probably stay off in Regents practice. **Decided (December 2026): not built.** It is large, and line 1 of a story stays free of pictures.
9. **A scatter plot on "Find r" problems.** The plot shows the sign of r, which is part of the answer. **Decided (December 2026): it waits until the work checks out (below).**
10. **The sorted dot plot on a median problem.** The sorted order is the next line, and the middle dot is the median. **Decided (December 2026): it waits until the work checks out.** Both follow the rule a box plot or histogram already kept: a plot that would show the value asked is drawn once the math engine finds the work finished, and until then one line under the problem says it comes. The list of what each plot shows is `visuals.dataWaits` in `src/pictures-config.js`: a dot plot waits for the median, quartiles, IQR, smallest and largest value, range, mode and a count (it still shows at once for the mean and the standard deviation, which it does not give); a scatter plot, and the coach box's table and grid of the points, for r and the association. Checked by `test/visuals.js` and `E2E_ONLY=dec-9`.
11. **Exponent rules drawn as chips.** For a small exponent, counting the chips gives the answer. **Decided (December 2026): not built,** since counting the chips would give the answer.
12. **"Show your teacher" only at the end of a problem or session.** Today it shows before any problem on purpose, after the check-up. **Decided (December 2026): not built.** The card stays available right after the check-up, where a teacher needs the starting point.

## Bigger ideas

Large pieces of work that could make the app feel very different. None breaks a rule.

- **A balance the student moves.** Tap a chip and "take it off both pans," and the page writes the line, which the engine checks first. This works like today's tiles explore panel. It has the highest ceiling for engagement. Large.
- **Pick a story theme for this visit** (sports, music, games, money), kept in memory only. Stories would come from that theme. The 542 stories would need tags. The research is strong for students far behind. Large.
- **A real two-way table picture** for the two-way table items (November idea 303). Large.
- From the November review, still open: a Learn step that explains the idea, not just one example (298, partly met by 2.4). Missions that show progress (300). Toolbox "tools" that do something (301). "Which move comes first?" inside sessions (302, partly met by 3.4). The two lines drawn on the six-credit system items (304, partly met by 3.2). Spanish names made consistent everywhere (306, partly met by 4.15).
