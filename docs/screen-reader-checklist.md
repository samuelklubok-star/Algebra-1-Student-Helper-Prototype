# Screen reader checklist

*Six improvements, Part 4, item 7b; brought up to date in December 2026 (ideas step 9) with what came after it: the
steps box under "My own problem", the print buttons and the card code on the card for the teacher, the "Like the real day"
switch, the Learn lines of "Today's session", a link from a teacher and the save code under "You finished …!". About
35 minutes. Written for a teacher or a tester who has never used a screen reader.*

**A person has to run this.** A screen reader is the program a blind student uses: it reads the page aloud and is
driven from the keyboard or by touch. The project has automated checks for it (`test/aria/`, 31 recorded "snapshots"
of 8 key screens), but those only prove that each button, box and heading has the right **name**, the right **kind**
(button, heading, list) and the right **order**. They cannot hear. Only a person can say whether the page makes sense
by ear, whether anything is read twice or not at all, and whether you can always tell where you are.

Run it once with **NVDA on Windows** (free) and once with **VoiceOver on an iPhone or a Mac**. Tick each box, write
what you heard when it was different, and send the sheet back (the last section says what to send).

## Before you start (3 minutes)

- Open the student page (the link your class uses, or the file `dist/standalone.html` from this project) in the
  browser named below. Use a **new tab** so nothing is left from an earlier visit (the page keeps nothing between
  visits).
- Put on headphones.
- Keep this sheet on paper or on a second screen.
- In the steps, the words in **bold** are the page's own words: you should hear them as written. The screen reader adds
  its own words around them, like "button", "heading level 2", "edit" or "list with 3 items". Those differ from one
  screen reader to another, and that is fine.
- When a step says *press* a button: with NVDA or a Mac, move to it and press **Enter** or **Space**; on an iPhone,
  move to it and **double-tap** anywhere.
- On a device that has a voice installed (nearly every one does), many cards also have a button named **Read … aloud**,
  for example **Read the problem aloud**, **Read the coach’s message aloud** or **Read hint 1 aloud**. The steps below
  do not list each one: hearing such a button between two things the sheet names is as it should be. The section
  "Read aloud and a screen reader" near the end is about them.
- The keys and gestures in the three tables below are the standard ones for each screen reader. They were written
  down from memory of each one's own help pages and were not tried while this sheet was written. If one does not
  work on your device, the screen reader's own Help lists the current one; please note it on the sheet.

### NVDA on Windows (free, from nvaccess.org), with Chrome or Firefox

| To do this | Press |
|---|---|
| Turn NVDA on | **Ctrl + Alt + N** (after it is installed) |
| Turn NVDA off | **Insert + Q**, then Enter |
| Make it stop talking | **Ctrl** |
| Read the next thing / the one before | **Down arrow** / **Up arrow** |
| Go to the next button, box or link / the one before | **Tab** / **Shift + Tab** |
| Jump to the next heading | **H** (Shift + H goes back) |
| Jump to the next button / the next text box | **B** / **E** |
| Press the button you are on | **Enter** or **Space** |
| Type in a text box | **Tab** to the box, or press **Enter** when you are on it. NVDA makes a short click sound: letters now go into the box. If you hear no click, press Enter first (or H, B and E will jump around the page instead of typing). Press **Esc** when you are done, so H, B and E jump again. |
| See what NVDA says, as text | **Insert + N**, then Tools, then **Speech viewer**. Keep it open: you can copy from it for your notes. |

### VoiceOver on an iPhone, with Safari

Set the shortcut first, because the phone works differently while VoiceOver is on: **Settings → Accessibility →
Accessibility Shortcut → VoiceOver**. Then three quick presses of the side button (or the Home button) turn it on and
off.

| To do this | Do |
|---|---|
| Turn VoiceOver on or off | Press the side button **three times** quickly |
| Read the next thing / the one before | **Swipe right** / **swipe left** with one finger |
| Press the button you are on | **Double-tap** anywhere |
| Make it stop talking | **Tap once with two fingers** |
| Scroll | Swipe up or down with **three fingers** |
| Jump by headings | Turn two fingers on the screen like a dial until you hear "Headings", then swipe **down** |
| Type in a text box | Double-tap the box, then use the keyboard (touch a key, lift your finger to type it) |
| See what VoiceOver says, as text | Settings → Accessibility → VoiceOver → **Caption Panel** |

### VoiceOver on a Mac, with Safari

| To do this | Press |
|---|---|
| Turn VoiceOver on or off | **Command + F5** (on a laptop with Touch ID: hold Command and press Touch ID three times) |
| Read the next thing / the one before | **Control + Option + Right arrow** / **Left arrow** |
| Go to the next button, box or link | **Tab** (if Tab skips the buttons, use **Option + Tab**, or the Control + Option arrows) |
| Press the button you are on | **Control + Option + Space** |
| Make it stop talking | **Control** |
| Jump to the next heading | **Control + Option + Command + H** |
| Type in a text box | Move to it and type |

## The 10 flows

Each flow names the recorded snapshots it goes with (`test/aria/…yml`) and keeps their number (flows 0 and 9 have none
yet). The flows come in the order that needs the least set-up, so flow 5 is fourth: 0, 1, 2, 5, 3, 4, 6, 7, 8, then flow
9 in a new tab. If what you hear has the right words in a different order than the sheet, write that down too.

### Flow 0: the page opens on the quick check-up (3 minutes)

Since December 20, 2026 the page starts with the quick check-up, and a student cannot skip it: it comes before any
practice (a link from a teacher that picks problems opens them instead, as in flow 9). A student who comes back with a
save code loads it from the first card. This flow does that with the save code of flow 7, so the flows after it have
done skills to work with. No recorded snapshot yet.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 0.1 | Load the page in a new tab and listen, pressing nothing. | You are on a heading, read first: **Quick check-up**, then **Welcome! Let’s find where you start.** The page does not say a number of questions or minutes. | ☐ | |
| 0.2 | Read on. | **Just getting started.** (how far along you are, in words), a sentence about one skill as a heading, **For example**, one example problem, the heading **Can you do this?**, then the buttons **I can do this** (and **Good. Next card.**), **Not sure**, **New to me**, the line **No grades here. You just find your first skill.**, **Been here before?** and **I have a save code**. There is no **Stop for now** and no button to skip, and the two tabs **Practice** and **Skill tree** are not there yet. | ☐ | |
| 0.3 | Press **I have a save code**. | It says that it opened ("expanded"), and you land in a text box named **Have a save code? Type it here.** Then the button **Load my tree**. | ☐ | |
| 0.4 | Type `ABCD-EFGH` and press **Load my tree**. | **That code doesn’t match. Check each letter and number, then try again.**, read by itself. You are still in the text box, and what you typed is selected, so typing goes over it. | ☐ | |
| 0.5 | Type over it the save code of flow 7, `0H60-00CG-0000-042M-V153-4J0J-W2MB-GKN` (the dashes can be left out), then press **Load my tree**. | You land on a heading, **Welcome back**, and with it **Your tree is loaded with 10 done skills.** After it: your XP and streak in words, **Start today’s session** and **See my tree**, then the world map. You are on the Skill tree tab, and the tabs **Practice** and **Skill tree** are back. | ☐ | |
| 0.6 | Move to the tabs and press **Practice**. | **Practice** is now "selected". Flow 1 starts here. | ☐ | |

### Flow 1: type a problem and check it (4 minutes)

Snapshots: `1-type-a-problem.yml`, `1-sheet-flagged-line.yml`, `1-feedback.yml`.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 1.1 | After flow 0, on the Practice tab, jump by headings from the top. | **Algebra Step Checker** (heading level 1), then **Today’s session** (level 2), **Pick a problem** (level 2), **Show your work** (level 2), **Feedback** (level 2). No level is skipped. | ☐ | |
| 1.2 | Under "Pick a problem", press **Or pick a problem myself** (it is closed at first). Then press **Other ways to practice**, the closed line at the end of the topics, and press **My own problem**. | **Or pick a problem myself** says it is closed ("collapsed"), then open ("expanded"). Inside: a row of topics, each one a "tab": **Numbers**, **Equations**, …, then **Other ways to practice** (collapsed, then expanded) with **My own problem**, **Find the mistake** and more. Then you land on the heading **Type your problem**, under the words **My own problem**, with a text box of the same name after it. The topics are folded to one line before it, **Pick something else** (collapsed). | ☐ | |
| 1.3 | Type `Solve 3x + 5x + 4 = 20` in the box and press **Use this problem**. | The heading and the box are now named **Is this your problem?**, then the button **Yes, use this problem**, then **The checker reads: Solve 3x + 5x + 4 = 20**. Then a quiet button, **I already have my steps on paper** (it opens a second box for them). Leave it alone. (There is no sheet on the page yet: no **Show your work**, no box for a line. They come with the problem.) | ☐ | |
| 1.4 | Press **Yes, use this problem**. | You land in a text box named **Step 1**. The box for the problem is put away: over the problem there is one button now, **Change the problem**. | ☐ | |
| 1.5 | Type `2x + 4 = 20` and press **Enter**. | A new box, **Step 2**. It starts as a copy of the line above, and says so: **Copied from the line above. Change the part you’re working on.** | ☐ | |
| 1.5b | Clear the box (Ctrl + A, on a Mac Command + A, then type over it) and type `2x = 16`. Press Enter, clear the new box the same way and type `x = 8`. | **Step 3** for the third box. What you type is what is read back, with nothing left of the copy. | ☐ | |
| 1.6 | Move to **Check my work** and press it. (On a computer you can also press Ctrl + Enter in a step's box, on a Mac Command + Return.) | You are taken to a button, **Line 1**, inside the heading **Line 1: look again.** It says **Goes to that line.** The feedback is read too: **Look at: combining terms on one side.** | ☐ | |
| 1.7 | Press the button **Line 1** you are on. | You are in the box **Step 1**, the line `2x + 4 = 20`, and its status in words: **Take another look at line 1, at 2.** You hear that status once, not twice. | ☐ | |
| 1.8 | Move to **Step 2**. | **Step 2** … **Not checked yet**. | ☐ | |
| 1.9 | Keep going past the lines. | **Delete step 1** (and 2, 3), then the **Feedback** section (its heading, the note on line 1 and its buttons), then **+ Add a line**, then the button **Math keys** (on a computer the keys are put away: press it; on a phone they show already), a group **Insert a math symbol** whose keys are named **Insert x**, **Insert x²**, **Insert −** and so on, then **Check my work**, **What’s next?** and **See an example**. No button is named only by a symbol. | ☐ | |

### Flow 2: the hint ladder (2 minutes)

Snapshots: `2-hint-1.yml`, `2-hint-2.yml`, for step 2.7 `1-so-far.yml`, and for the finished work at the end of this flow
`1-solved.yml`, `1-solved-more.yml` (the box opened).

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 2.1 | In **Feedback**, read down from **Line 1: look again.** | **Coach**, **Picture**, **The problem as a picture.**, then a group **A balance scale, before and after.** with three pictures, each described in words (the first: **Before. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level.**). Then the button **I’d like a hint**. | ☐ | |
| 2.2 | Press **I’d like a hint**. | You are taken to the hint and it is read: **Hint 1**, **Are the two x-terms on the same side of the equals sign? If they are, putting them together only rewrites that side.** The picture is not read again. | ☐ | |
| 2.3 | Read on. | With the AI coach on, the hint's source (**Built-in hint**, or **From the AI coach, checked for answer giveaways**); with it off, no source line. Then the button **I’m still stuck**, and where you are on the ladder: **Picture, then hint 1 of 4** (a typed problem has four rungs; a bank problem five). | ☐ | |
| 2.4 | Press **I’m still stuck**. | **Hint 2**, then **In line 1, one side lost a term; the other did not. Put the like terms on that side together instead.** Then the button **Show me a similar example**. | ☐ | |
| 2.5 | Listen to both hints again. | Each hint names the line by its number (**line 1**). Neither hint says the answer (`8x`, `x = 2`). | ☐ | |
| 2.6 | Change Step 1 to `8x + 4 = 20` and do not press Check yet. Move to Step 2 and back to Step 1. | **Step 1** … **Not checked yet**: the old **Take another look at line 1** is gone, because the line has changed. In **Feedback**: **You changed your work**, **Press Check my work when you’re ready.**, then **Help from your last check** and the picture and hints you had open, with no hint button. They are not read by themselves again. | ☐ | |
| 2.7 | Press **Delete step 3**, then **Delete step 2**, so that only Step 1 is left. Press **Check my work**. | After each delete you hear once **Line 3 removed.** **Put it back** (then **Line 2 removed.** **Put it back**). **Put it back** is a button right after the lines; leave it. After Check you land in a new, empty text box, **Step 2**. The feedback is read by itself: **So far, so good**, then **Line 1 checks out. Write your next step on line 2.** | ☐ | |

Now finish the work, so the next flows have something to build on: type `8x = 16` in Step 2, press Enter, type
`x = 2` in Step 3, and press **Check my work**. You should hear **Every step checks out**,
then **Solved with help**, the XP it earned and that using help never costs XP, then how many problems of this skill
you have solved on your own, and you are on the button **Next problem**, which comes right after those words. After it
comes the box **More for this problem**, "collapsed": naming the skills, explaining a step and what you just practiced
are in it. You can leave it closed.

### Flow 5: "Find the mistake" (3 minutes)

Snapshots: `5-find-the-mistake-work.yml`, `5-find-the-mistake-choices.yml`. (This flow comes here because it needs one
solved problem.)

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 5.1 | Under "Pick a problem", open **Or pick a problem myself** (or **Pick another problem**, or **Pick something else**) and **Other ways to practice** if either says "collapsed", then press the topic **Find the mistake**. | You land on the heading **Look at a student’s work and find the first slip.**, under the words **Find the mistake**; the topics are folded to one line before it, **Pick something else**. Then **Pick a skill you have practiced.**, and one button with a skill's name. (With more than six skills there is a button **More skills** under them; it opens the rest, with a search box named **Find a skill**.) | ☐ | |
| 5.2 | Press the skill's button. | You land on the heading **Here is a student’s work.** Then the problem, the heading **Tap the line where the first slip is.**, and a list of buttons named **Line 1: …**, **Line 2: …** with the math of each line. | ☐ | |
| 5.3 | Press any line. | If it is the slip: **Yes: line n.** If it is not: **Line n checks out. Look at the line after it.** or **Line n comes after the first slip. Look earlier.** Never "wrong". It is read by itself. | ☐ | |
| 5.4 | When you have the slip line, read on. | The list of lines again, now plain text, with the slip line marked in words (**first slip**). Then the heading **What happened on line n?** and three choices, each a button with a sentence. | ☐ | |
| 5.5 | Press **Stop for now**. | You are back on the list of skills, on its heading. | ☐ | |

### Flow 3: the skill tree's world map and one region (3 minutes)

Snapshots: `3-you-are-here.yml`, `3-world-map.yml`, `3-region-equations.yml`.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 3.1 | At the top of the page, move to the two big tabs and press **Skill tree**. | **Practice** and **Skill tree**, each a "tab"; **Skill tree** is now "selected". | ☐ | |
| 3.2 | Read on from the tabs. | A part named **Your rocket and score**: a picture of the rocket whose name says its parts and launches, **Start here today**, then a heading with one skill's name, **0 XP**, and **Today’s quest**, which opens and closes like a button (its count is on it). Then **Start today’s session**, the group **Quick check-up** with **Take the quick check-up**, and one button that starts with **Next on your path:** and names another skill. (Once you have checked a problem, or after a check-up, it says **You are here** in place of **Start here today**.) | ☐ | |
| 3.3 | Jump to the heading **World map**. | **World map**, then **What the marks mean** (it opens a short list), the search box **Find a skill**, and four more headings, one for each level: **Start here**, **First level**, **Second level**, **Top level**. | ☐ | |
| 3.4 | Move through the regions. | Eleven buttons, under their level. Each says its name, how much is done, where it stands and what pressing it does, for example **Ground work. 0 of 21 done. Start here today. … Open this region. Everything starts here.** and **Numbers and roots. 0 of 7 done. Locked. Open this region.** | ☐ | |
| 3.5 | Press **Equations and inequalities**. | You land on a skill of that region. Its button says its name and its state in words, for example **Two-step equations. Locked.**, and then, as its description, what it needs: **Needs:** and a skill's name, with its region when that skill is in another one. | ☐ | |
| 3.6 | Read the region from its top. | The button **World map**, **What the marks mean**, **Find a skill**, the heading **Equations and inequalities**, **15 skills. Start at the top and work your way down. Arrow keys move between skills.**, two buttons in a part named **Regions** (**Before: Expressions and polynomials**, **Next: Systems**; their arrows are icons a screen reader skips), **Opens after 3 skills. Start with:** and a button with a skill's name (only while nothing in the region can be practiced yet), a short offer that may come after a region is opened from the map (**Check this region**, **Not now**), **Pick a skill to see what it needs first and what it opens up.**, then the skills in groups named **Row 1** to **Row 4** (the number is not on the screen). | ☐ | |
| 3.7 | Press **World map**. | You are back on the map, on the region you came from. | ☐ | |
| 3.8 | In the search box **Find a skill**, type: parallel lines. | **Nothing matches that exactly. These are the closest:** and then how many results there are. The down arrow goes through them; Escape goes back to the box. | ☐ | |

### Flow 4: the quick check-up (3 minutes)

Snapshots: `4-check-up-card.yml`, `4-check-up-question.yml`.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 4.1 | Still on the Skill tree tab, find **Quick check-up** and press **Take the quick check-up** (its description: **A few cards to find your starting skill.**). | You land on the card's heading, a sentence about one skill, like **Add and subtract positive and negative numbers, like −7 + 3 or 5 − (−2).** Before it: **Just getting started.** (in words; never a count). | ☐ | |
| 4.2 | Read the card. | **For example**, one example problem, then the heading **Can you do this?** and three buttons in a group of that name: **I can do this** (with **You’ll try one.** or **Good. Next card.**), **Not sure** (**That’s okay.**), **New to me** (**Good to know.**). Then **Stop for now**. The picture over the card is not read; the two short lines over it are (**Quick check-up**, **Take your time.**). | ☐ | |
| 4.3 | Press **I can do this** on each card until a card says **Try this one** (it comes within a few cards). | You land in a text box named **Your answer**, and with its name you hear the screen in order: the heading **Try this one**, the problem, **Type just the answer.** Over the box is the button **Read the question aloud** (when this device has a voice); after it a group **Insert a math symbol**, and the buttons **Next**, **Not sure yet**, **Go back**, **Stop for now**. There is no "In your own words" box and nothing asks for a written step. | ☐ | |
| 4.4 | Type one digit, without moving first. | The digit, in the box **Your answer**: you were in it already. If you missed the problem, leave the box and come back to it, and it is read again. | ☐ | |
| 4.5 | Type an answer and press **Next**. If another **Try this one** or **One more like this** screen comes (now or later; it has no **New to me** button), press **Not sure yet**. On every other card press **Not sure**. When it asks **Want to try one anyway?** press **Skip** (it asks only until you skip once). | You land on each new card's heading (on a question, in its box **Your answer**), and with it you hear the line over the card: **Got it. Next one.** after an answer you typed, **Got it. This one helps find your start.** on a question with no card before it, and on a new topic its name (like **Equations and inequalities**) with **Got it. We try a little of each topic.** The line before the heading says how far along you are in words (**You’re partway through.** …), never a number. Nothing ever says "wrong", "test" or "score". | ☐ | |
| 4.6 | At the end, read the screen. | A heading that says your tree is ready, **Your starting point:** and a skill's name, then **Start today’s session**, **Card for your teacher**, **See my tree**. | ☐ | |

### Flow 6: "Today’s session" (5 minutes)

Snapshots: `6-session-start.yml`, `6-session-review-question.yml`, `6-session-learn.yml`, `6-session-practice.yml`,
`6-session-practice-note.yml`, `6-session-practice-lines.yml`, `6-session-one-more.yml`, `6-session-one-more-notes.yml`,
`6-session-how-sure.yml`, `6-session-closing.yml`, `6-session-done-today.yml`.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 6.1 | Press **Start today’s session**. | The Practice tab opens and you land on a heading: **Learn the idea**, and then, as its description, the name of the skill. | ☐ | |
| 6.2 | Read on. | A list named **Today’s session, step 1 of 4: Learn.** with four items: Learn **(you are here)**, then **Practice (coming up)**, **One more on your own (coming up)**, **Done (coming up)**. Where you are is said in words. | ☐ | |
| 6.3 | Read the lesson. | A heading with the name of the skill, the heading **The idea**, a list of 2 or 3 short lines, sometimes a picture described in words; the heading **An example**, then a problem, then each line of work with its **Move** and its **Why**, then the button **I read it. Start practicing**. (**Stop for now** comes before the lesson, after the list of steps, as on every step.) | ☐ | |
| 6.4 | Press **I read it. Start practicing**. | The heading **Practice: Problem 1 of 6** (the number can differ), with it (its description, and again at the top of the sheet) **Line 1 is done for you. Finish the problem, then press Check my work.**, then the list of steps and the button **Stop for now**. **Skip this one** is not here: it is in **More**, the closed line under the lines, after **+ Add a line** and **Math keys**. | ☐ | |
| 6.5 | Move to the box **Step 1**. | **Step 1**, a line that is already filled in, **This step checks out** and **Done for you**. | ☐ | |
| 6.6 | Jump to the heading **Show your work**, go on past the lines to **More** and press it (it opens), then **Skip this one**. Do it again (open **More** each time) until the heading says **One more on your own**. | The list at the top now says **Practice (done)** and **One more on your own (you are here)**. Then, at the top of the sheet, one line: **Try this one without hints first. They come back after you check.** | ☐ | |
| 6.7 | Read on, past the lines of the sheet. | **How sure are you about this answer?**, then a group with that same name and three buttons: **Very sure**, **Kind of sure**, **Not very sure**. | ☐ | |
| 6.8 | Press **Very sure**. Move away and back. | The button says that it is the one picked ("pressed" or "selected"), in words and not only by its color. | ☐ | |
| 6.9 | Press **Stop for now**. | **You stopped for now. Your place is kept for this visit.** and the button **Keep going**. | ☐ | |

A student who comes back with a save code hears one more step first, **Review**: **Question 1 of 2**, a problem, a box
named **Your final answer**, the group **Insert a math symbol** and the button **Check my answer**
(`6-session-review-question.yml`). You hear it in flow 7 if you start the session there.

This flow stops before the session's last screen (`6-session-closing.yml`). A student who finishes hears there: the
heading **You finished today’s session**, one sentence about the last question, where today's skill stands in words
(**Done today. Check again another day.**; or **Not finished yet. Still to do: name one step.** and the button
**Name a step**; or **Not finished yet. One more session with no hints can finish it.**), **Your save code** with one
line on what to do with it, the code spelled letter by letter and the button **Copy code**, then **Done for today** and
**Card for your teacher**, and last **What you just practiced** with the skill as a button and how many of its problems
are solved on your own. No XP number and no streak is read there.
After **Done for today** you land on one sentence at the top of the Practice tab, **You finished today’s session. Come
back tomorrow for the next one.**, and the button after it is **Do one more session** (`6-session-done-today.yml`).

### Flow 7: a Regents-format question (4 minutes)

Snapshots: `7-regents-multiple-choice.yml`, `7-regents-shown-work.yml`, `7-regents-credit.yml`.

Regents practice opens once 8 skills are done. To get there fast, load this save code (it holds 10 done skills and
nothing about any person):

**`0H60-00CG-0000-042M-V153-4J0J-W2MB-GKN`**

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 7.1 | If you did flow 0, the code is loaded already: go on to 7.2. Otherwise, on the Skill tree tab, find the box **Have a save code? Type it here.**, type the code (the dashes can be left out) and press **Load my tree**. | You land on the heading **Welcome back**, and with it **Your tree is loaded with 10 done skills.** | ☐ | |
| 7.2 | Find the button **Regents practice · 9 questions** (the number can differ) and read around it. | **Questions like the ones on the Regents. Nothing is timed.**, then a switch named **Mix in every topic** (it says "off" or "not checked") and **This adds topics you have not finished yet.**, then a second switch, **Like the real day**, with **Bigger text, the formula sheet open and no hints. You see how each question went at the end.** Leave both switches off. | ☐ | |
| 7.3 | Press **Regents practice · 9 questions**. | You land on the heading **Question 1 of 9**. Around it: **Regents practice · 9 questions** and **Multiple choice · 2 credits**. The row of small stops beside the heading is not read (the heading says the count). | ☐ | |
| 7.4 | Read the question. | The question, **Choose one answer.**, and a group **Choices** with four buttons named **(1) …**, **(2) …**, **(3) …**, **(4) …**; after **Next question** and **Stop for now**, the button **Show the formula sheet**. | ☐ | |
| 7.5 | Press **Show the formula sheet**, read a little of what opens after it, then press **Hide the formula sheet**. | You stay on the button both times. In between: a heading **Formula sheet**, smaller headings (**Lines**, **Quadratics**, …), and each formula read in words, for example **Slope:** **m equals y two minus y one, over x two minus x one**. | ☐ | |
| 7.6 | Press a choice you think is **not** the answer. | A kind sentence about the slip behind that choice, a question to think about, and **Look again and choose another answer.** It is read by itself. On the page it stands between **Choose one answer.** and the choices. | ☐ | |
| 7.7 | Move back through the choices. | The one you pressed now says **Not this one** and that it cannot be pressed ("dimmed" or "unavailable"). The others are as before. | ☐ | |
| 7.8 | Press **Next question** until the line under the heading says **Show your work · 2 credits** (question 7). | The heading counts up each time (**Question 2 of 9** …) and you land on it each time. | ☐ | |
| 7.9 | Type one line in **Step 1** (anything like `x = 1`) and press **Check my work**. | Under Check my work and the feedback: the heading **How this would earn credit** and one sentence about credits, read by itself. Then **Next question** and **Stop for now**. | ☐ | |
| 7.10 | Press **Stop for now**. | A heading **Here is how it went so far.**, one or more sentences about the credits you earned, then **These earned credit**, **Skills to practice**, a line you can open named **See credits by part** (no symbol is read before it), then **Keep going** and **Back to practice**. | ☐ | |

### Flow 8: the card for the teacher (2 minutes)

Snapshots: `8-hand-off-card.yml`, `8-hand-off-card-details.yml`.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 8.1 | Press **Back to practice**. On the Practice tab, go to the end of the page and press **Card for your teacher**. | You land on the heading **Card for your teacher**. | ☐ | |
| 8.2 | Read the card. | A short list, five items or fewer. With a problem checked and not finished it starts with **Started, not finished: …** and the mistake that came up, then **Finished alone: … With help: …** in the same item; else it starts with **Finished alone: … With help: …**. It ends with **Recheck on paper another day: …**. In between there can be **Needs you most: …** and **Came up twice or more: …**. Skills are named by their names. No problem, no line of work and no date is on the card. After the list, **Card code: …** with its letters and numbers read one by one. | ☐ | |
| 8.3 | Move to **Details**. | It says that it is closed ("collapsed"). | ☐ | |
| 8.4 | Press **Details** and read on. | The heading **Each skill worked on** and one row for each skill (a button with the skill's name, then short lines, each with its label first: **Solved:**, **Started, not finished:**, **Lines flagged:**, **Came up:**, **Help used:**, **Flag:**, **Try:**; only the ones that have something to say), one line each for today's session and the Regents set, the whole list of skills to recheck, then three buttons: **Print a recheck sheet (no answers)**, **Print an exit ticket (no answers)** and **Print a “Find the mistake” sheet (no answers)**. Then the heading **Check-up**, **Starting at:** (said once), and **To copy onto a group sheet:** with one line under it. | ☐ | |
| 8.5 | Press **Print an exit ticket (no answers)**. | The browser's print window opens with a sheet of short problems. Close it without printing (Esc, or Cancel). You are back on the same button, and the sheet itself is never read out on the page. Write down what the print window let you hear. | ☐ | |
| 8.6 | Read to the end of the card. | **This visit only; nothing here is stored or sent.**, then **Close**. | ☐ | |

### Flow 9: a link from a teacher, and a finished skill (5 minutes)

No recorded snapshot yet. A teacher can send a class a link that names the unit the class is on (step 9.0), or a link
with their own problems (the Teacher app makes both). Here five easy problems finish one skill, so you hear the line that a finished skill brings: the save code. Do this flow in a
**new tab**, so nothing from the flows before counts.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| 9.0 | First, a link that only names the class's unit. Open a new tab with the student page and put `?unit=equations` at the end of its address (with `&` in place of the `?` if the address already has one). Load it. It opens on the quick check-up (flow 0; a unit alone does not skip it): press **New to me** on the first two cards, and on the last screen **See my tree**. Then move to the button **Start today’s session** on the map. | The button's name, then what it is about: the session's sentence about today's skill, and **Your class is on Equations and inequalities. This skill comes first.** (today's skill leads into the class's unit). Close this tab. | ☐ | |
| 9.1 | Open a new tab with the student page, and put this at the end of its address: `?p=Simplify -5 + 7&p=Simplify -3 + 9&p=Solve x + 4 = 9&p=Simplify 2x + 3x&p=Simplify -8 + 2` (if the address already has a `?` in it, start with `&` in place of the `?`). Load it. | Under "Pick a problem", the topic **From your teacher** is the selected tab, with **Your teacher picked these 5 problems for you.** The first problem is on the sheet. | ☐ | |
| 9.2 | Move to the box **Step 1**, type `2` and press **Check my work**. | **Every step checks out** and **You did every step on your own.** You land on the button **Next problem**. | ☐ | |
| 9.3 | Press **Next problem**. Do the next three problems the same way: type `6`, then `x = 5`, then `5x`, each time **Check my work** and then **Next problem**. | Each one checks out the same way. After the fourth one a quick question asks why 2x and 3x go together; you can leave it. | ☐ | |
| 9.4 | On the last problem, type `-6` and press **Check my work**. | **Every step checks out**. You land on the words **That was the last problem from your teacher.** (there is no **Next problem** now), and with them you hear **One more thing to finish this skill.** Right after them is the box **More for this problem**, "expanded": it opened by itself, because naming one step is all this skill still needs. (After every other problem it is there too, "collapsed", under **Next problem**.) | ☐ | |
| 9.5 | Move on to **Which skills did you use?**, the first thing in it, and press **Name the skills**. The Skill tree tab opens. Move on to the region **Ground work** and press it, then press the skill **Add and subtract integers**. In its panel press **Use this skill for line 1**, then **On to the whole problem**, then **Check my skills**. | In the box, **Name the skill you used in one step. One match is all this skill still needs.** On the tree you land on **Step 1 of 1**, **From the problem to line 1**. After the last button you land on **How your picks compare**, and a little further down you hear **You finished “Add and subtract integers”!** | ☐ | |
| 9.6 | Press **Back to my work**. Then jump to the heading **Feedback** and read down. | After the button you land on the heading that says the skill is finished. Then, from **Feedback** down: **Every step checks out**, then **You finished “Add and subtract integers”!** as a heading, **Done today. Check again another day.**, the XP the skill earned, the list **XP from this problem** ending in **Total**, then **Your save code** and its letters and numbers read one by one, group by group, the button **Copy code**, then **Write it down. Next time, press “I have a save code”.**, and after the block **That was the last problem from your teacher.** The code is read once, never as one long word; **Copy code** is the only button beside it. | ☐ | |

## In Spanish: two flows (3 minutes)

Open the page with `?lang=es` at the end of its address (or press the button at the top of the page; in English it is
named **Cambiar a español**). The screen reader should change to a Spanish voice by itself, if one is installed.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| S.1 | Load the page with `?lang=es` in a new tab. Press **Ya tengo un código de progreso**, type the save code of flow 7 and press **Cargar mi árbol**. | First the check-up's heading, **Chequeo rápido** and **¡Hola! Vamos a ver dónde empiezas.**; after the code, the heading **Hola de nuevo**, with it **Tu árbol está cargado con 10 habilidades hechas.**, and the two tabs **Práctica** and **Árbol de habilidades**. The voice is a Spanish one (or English reading Spanish words: write down which). | ☐ | |
| S.2 | Flow 1 in Spanish: topic **Mi propio problema**, type `Resuelve 3x + 5x + 4 = 20`, press **Usar este problema**. | **¿Es este tu problema?**, **Sí, usar este problema**, **El revisor lee:** Resuelve 3x + 5x + 4 = 20, then the box **Tus pasos, uno por línea (si ya los tienes)**. | ☐ | |
| S.3 | Press **Sí, usar este problema**. Type `2x + 4 = 20`, `2x = 16`, `x = 8` and press **Revisar mi trabajo**. | **Línea 1: vuelve a mirar.**, then **Mira: juntar los términos de un mismo lado.** | ☐ | |
| S.4 | Go back to the box **Paso 1**, then to **Paso 2**. | **Paso 1** … **Vuelve a mirar la línea 1, en 2.** and **Paso 2** … **Todavía sin revisar**. | ☐ | |
| S.5 | Press **Quiero una pista**. | **Pista 1**, **¿Los dos términos con x están del mismo lado del signo igual? Si es así, juntarlos solo reescribe ese lado.**; with the AI coach on, the source **Pista incluida**, with it off no source line; then the button **Todavía no lo entiendo**. | ☐ | |
| S.6 | Flow 4 in Spanish: tab **Árbol de habilidades**, press **Hacer el chequeo rápido**. | **Apenas empiezas.**, a skill in Spanish, **Por ejemplo**, **¿Sabes hacer esto?**, and the buttons **Sé hacerlo**, **No sé bien**, **Nuevo para mí**, **Parar por ahora**. | ☐ | |
| S.7 | Press **Sé hacerlo** until a card says **Intenta esta**. | **Escribe solo la respuesta.**, a box named **Tu respuesta**, a group **Insertar un símbolo matemático**, and **Siguiente**, **Todavía no sé**, **Volver atrás**, **Parar por ahora**. | ☐ | |
| S.8 | Listen for English. | No English word is left on these screens, and the words "prueba", "examen", "nota" and "puntaje" are never said. | ☐ | |

## "Read aloud" and a screen reader (2 minutes)

The page has its own **Read aloud** button. It is for a student who sees the page but reads slowly, and it uses a
voice that is already on the device. A student who uses a screen reader does not need it, but the two voices must not
get in each other's way. Do this once with the screen reader **on**, in English.

| # | Do | You should hear | OK? | Notes |
|---|---|---|---|---|
| R.1 | With a problem on the sheet, look right under the problem. | Either a button **Read the problem aloud**, or the line **Read aloud needs a voice on this device. Your teacher can add one in settings.** (then tick this box, write "no voice" and stop here). | ☐ | |
| R.2 | Press **Read the problem aloud**. | The device's voice reads the problem with the math in words ("3 x plus 5 x plus 4 equals 20"). The button is now named **Stop reading**, and near it is **Use headphones in class if you can.** | ☐ | |
| R.3 | Listen to the two voices. | The screen reader may say the button's new name once. It should not start reading the whole card over the other voice. Write down what you heard: one voice, two voices in turn, or two at once. | ☐ | |
| R.4 | While it reads, move the screen reader to the next thing. | Write down what happens: the page's voice goes on, stops, or the two talk at once. | ☐ | |
| R.5 | Go back and press **Stop reading**. | The reading stops at once. The button is named **Read the problem aloud** again. | ☐ | |
| R.6 | Load the page again in English, press **Check my work** on the problem it opens with, then press **I’d like a hint**. Find **Read hint 1 aloud** and press it. (After **I’m still stuck** the button is named **Read hint 2 aloud**.) | The hint is read with its math in words. It reads only the hint, never the answer. | ☐ | |

## What to send back

1. Which screen reader, which browser, which device, and their versions (for example "NVDA 2025.1, Chrome 140,
   Windows 11").
2. The number of every step whose box you could not tick, and **what you heard instead**, word for word if you can
   (copy it from NVDA's Speech viewer or VoiceOver's caption panel).
3. Anything that was read **twice**, and anything on the screen that was **not read at all**.
4. Any button or box you could not reach or could not press, and any place where you did not know where you were
   after pressing a button.
5. In Spanish: did the voice change to Spanish by itself? Any English left?
6. Read aloud: what happened in R.3 and R.4.
7. Flow 9: could you write the save code down from what you heard?
8. How long the whole sheet took you.

## Already known (no need to report these again, unless they got in your way)

These were found by reading the recorded snapshots, and need a design decision before they change:

- **A worked example reads its tags into the sentence**: "Move Undo adding or subtracting", "Why 7 was taken away, so
  add 7 to both sides." A pause or a colon after "Move" and "Why" would help.
- **In Regents practice the feedback for a choice can be heard twice** when you read down the page: once where it is
  shown, and once more at the end of the question, in the hidden line that makes the screen reader say it by itself.
  The same is true of the line that says what "Find the mistake" just did.
- **"Details"** on the card for the teacher and **"See credits by part"** are the browser's own open-and-close lines. Each
  screen reader says "collapsed" and "expanded" for them in its own way.
