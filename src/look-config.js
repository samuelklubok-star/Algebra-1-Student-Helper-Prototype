/*
 * Algebra Step Checker: the one config file for the friendly look: the small celebrations, the soft sounds and the
 * display settings (accent, light or dark, text size, a winter look). Change the numbers here, never in src/app.js or src/sound.js.
 * UMD like src/engine.js: Node require / window.StepCheckLookConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckLookConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // The start of the page (src/boot.js, step Q10). mathWaitMs: how long the page waits for math.js, in ms, before it says
    // "The math checker didn't load" with a button to load the page again. It keeps waiting under that message: math.js that
    // comes late still starts the page. build.js writes the number into the start script, which runs before this file.
    boot: { mathWaitMs: 15000 },
    // Celebrations (docs/design-system.md, "Celebrations and sound"). A solve (the engine says the work is finished, on
    // the student's own Check) gets a quick check-and-sparkle on the finished line and one kind line; a solve with help
    // gets the gentler version. A skill that becomes done by the student's work gets the bigger moment, once per skill
    // per visit. `on: false` turns both off (the words of the verdict stay).
    // solveMs / skillMs: how long each one moves, in ms. They are the --dur-solve and --dur-skill tokens of
    // src/style.css (test/look-pieces.js checks the two agree): at most 600 ms and 1500 ms. Under reduced motion and in
    // forced colors nothing moves: a still badge and the same words.
    celebrate: { on: true, solveMs: 600, skillMs: 1400 },
    // Soft sounds (src/sound.js). They start off (step Q10: a classroom is the safer default): `on` is only how a visit
    // starts, and the Display panel's Sound group turns them on or off for the visit. The tutor view's switch keeps them off
    // for everyone on this device, and a teacher's link with sound=off (src/links.js) for everyone who opens it (all of it
    // memory only). Nothing plays before the student's first press, while Read aloud
    // speaks, or while the page is hidden. Three cues only, never one for a flagged line or any mistake:
    //   solve  a gentle chime when work is finished
    //   skill  a warm rise when a skill is finished (it takes the place of the solve chime for that moment)
    //   tick   one very short soft note when a check-up card or a review question is answered
    // Each cue: notes in Hz, noteMs per note, gapMs between notes, type 'sine' | 'triangle', level (0..1, times volume).
    sound: {
      on: false,
      volume: 0.12,
      attackMs: 10,
      cues: {
        solve: { notes: [659.25, 880], noteMs: 120, gapMs: 30, type: 'sine', level: 1 },
        skill: { notes: [523.25, 659.25, 783.99], noteMs: 220, gapMs: 60, type: 'sine', level: 1 },
        tick: { notes: [740], noteMs: 45, gapMs: 0, type: 'triangle', level: 0.6 }
      }
    },
    // The Display panel (docs/design-system.md, "Display settings"): the header's Display button opens it on every tab.
    // Each group is a set of radio buttons in this order; `start` is what everyone gets with nothing picked (the same
    // look for every student); `plain` is the stylesheet's own look for that group, shown with no attribute on <html>
    // (teal with no data-accent, the device's light or dark with no data-theme, the browser's text size with no
    // data-text). Any other choice sets the attribute: data-accent, data-theme, data-text or data-season (src/style.css has
    // a block for each; test/look-pieces.js checks that every choice here has one). The Sound group beside them (On, Off)
    // starts as sound.on says. Choices last for the visit only, in memory: nothing is stored or sent.
    // The accent is the colour of the student's own pen: it colours their own lines and nothing else ("Trail", December
    // 2026: actions are the go violet, whatever the pen). The ids are the old slot names, kept as hooks: teal = indigo
    // (the default), coral = brown, violet = purple, blue = blue, green = teal ink. Five pens stay (the owner's
    // question 11 was decided for them: the five choices are kept, each tuned to the white sheet; test/tokens.js holds
    // every pen to 4.5:1 on the sheet, a lightness away from the reading ink, and 30 degrees of hue from green and amber).
    display: {
      accent: { choices: ['teal', 'coral', 'violet', 'blue', 'green'], start: 'teal', plain: 'teal' },
      theme: { choices: ['device', 'light', 'dark'], start: 'device', plain: 'device' },
      text: { choices: ['default', 'large', 'xl'], start: 'default', plain: 'default' },
      // step B: a winter look the student picks. Nothing but this group sets it: a data-season already on <html> is taken
      // off when the page starts (the other three groups keep theirs), and no address key, link or teacher switch has it.
      season: { choices: ['none', 'holiday', 'winter'], start: 'none', plain: 'none' }
    },
    // The winter looks (step B; docs/design-system.md, "Winter looks"): what stands where while one is picked. They change
    // no color, size or word of the page: they add still strips of snow and trees above the top bar and under the footer,
    // trees in the empty desk beside the page, and falling snow there when the student turns "Let it snow" on. All of it
    // is drawn by src/look-art.js, aria-hidden, behind the page or outside it, never over anything.
    //   piece    which tree each look draws
    //   top, foot   the two strips. A tree is [side, at, height, far]: side 'l' or 'r' = so many units in from that end of
    //            the strip, 'm' = that many % of the way across (wide windows only); height in units; far 1 = a pale tree
    //            behind the others. A unit is 1rem, .85rem on a phone (--season-unit in src/style.css, which also has the
    //            strips' own heights: 2.5 and 3 units, never more than 3rem).
    //   side     the trees at the foot of the empty desk beside the page: [side, at, height, far, room], in rem, counted
    //            from the window's edge; a tree shows only where that desk is at least `room` rem wide (6 or 12)
    //   flakes   the falling snow, at most 12: [side, across, size, slow, start]: across 0 to 1 of the empty desk's width,
    //            size in rem, slow = times --dur-snow (never under 1, so no fall is quicker than the token), start = how
    //            much of its fall is already behind it when the snow starts. Snow falls only where that desk is at least
    //            3rem wide.
    season: {
      piece: { holiday: 'tree', winter: 'pine' },
      top: [['l', 0.4, 1.1, 1], ['l', 1.5, 1.5, 1], ['l', 2.2, 1.7, 0], ['l', 3.6, 2, 0], ['l', 5.1, 1.45, 0], ['l', 6.4, 1.25, 1], ['l', 7.4, 0.9, 1],
        ['m', 37, 0.8, 1], ['m', 38, 1.1, 1], ['m', 69.5, 0.95, 1], ['m', 70.6, 1.25, 1], ['m', 72, 0.85, 1],
        ['r', 9.2, 1, 1], ['r', 7.9, 1.4, 1], ['r', 6.5, 1.75, 0], ['r', 5.2, 1.35, 0], ['r', 3.2, 1.95, 0], ['r', 2, 1.3, 1], ['r', 0.5, 1.55, 1]],
      foot: [['l', 0.5, 1.5, 1], ['l', 1.9, 1.1, 1], ['l', 3.4, 1.85, 1], ['l', 4.5, 2.4, 0], ['l', 6.2, 1.75, 0], ['l', 7.6, 1.5, 1],
        ['m', 41, 0.95, 1], ['m', 42.2, 1.25, 1], ['m', 60, 1.05, 1],
        ['r', 9, 1.1, 1], ['r', 7.6, 1.6, 1], ['r', 6.2, 2, 0], ['r', 4.3, 2.5, 0], ['r', 2.8, 1.65, 0], ['r', 1.7, 1.35, 1], ['r', 0.3, 1.75, 1]],
      side: [['l', 3, 4.2, 1, 6], ['l', 0.6, 7, 0, 6], ['l', 9.4, 3.5, 1, 12], ['l', 7.2, 5, 0, 12],
        ['r', 0.3, 4, 1, 6], ['r', 1.5, 6, 0, 6], ['r', 8.9, 4.25, 1, 12], ['r', 6.3, 7.5, 0, 12]],
      flakes: [['l', 0.12, 0.8, 1.15, 0.05], ['l', 0.78, 0.55, 1.5, 0.3], ['l', 0.42, 1, 1, 0.52], ['l', 0.95, 0.65, 1.3, 0.7], ['l', 0.25, 0.5, 1.7, 0.86],
        ['r', 0.7, 0.9, 1.05, 0.14], ['r', 0.2, 0.55, 1.6, 0.36], ['r', 0.9, 0.7, 1.35, 0.58], ['r', 0.48, 0.5, 1.75, 0.72], ['r', 0.05, 1, 1.2, 0.93]]
    },
    // One way in on Practice (docs/review-2026-12-feel.md, 4.1). With `fold: true` the topic pills and the problem list
    // of "Pick a problem" sit in a native <details>: closed under "Or pick a problem myself" while today's session's card
    // shows, open otherwise, and closed again under "Pick another problem" once a problem is opened on the sheet. The
    // four ways to practice that are not a kind of problem (My own problem, Find the mistake, Which move comes first?,
    // Like terms practice) sit in a second <details>, "Other ways to practice", open while one of them is the topic.
    // `fold: false` brings back the open panel with one row of pills. Nothing is stored: open or closed lasts the visit.
    // wordShare (K21): a skill is "mostly stories" when more than this share of its problems are word problems; its word
    // problems make the core picker's "Word problems" list. openSkill: the no-link opening skill (problem 1 by K08's order).
    // calmSample ("Trail", step R2): while a problem's sample work is on the sheet as the page put it there, the sheet
    // holds back "Delete step n", "+ Add a line", "Math keys", "More" and "What's next?" until the student's first Check
    // or first change to a line (src/app.js calmSync; the full page only). false shows every control from the start.
    practice: { fold: true, wordShare: 0.5, openSkill: 'lin-two-step', calmSample: true },
    // The teacher view (it shows answers) is offered only with the teacher's link, ?teacher=1 in the page's address
    // (December 2026, the owner's decision). A page whose address can't carry it (a Claude Artifact inside claude.ai)
    // has a "Teacher word" box in the footer's "For teachers" box instead: typing this word (any capitals, spaces
    // around it ignored) shows the teacher view's switch for this visit, as the link does. It keeps students from
    // finding the answers by accident; it is not a password (it is in the page for anyone who reads its code). What is
    // typed is never stored or sent. word: '' takes the box away (then only the link works).
    // K10: the word is printed on no page and in no doc (only here); whoever shares the page tells the teacher.
    teachers: { word: 'lighthouse' },
    // Core mode (K16, the Simplify review's version 1): ONE switch for the student page. With `on: true` every feature
    // id below is off unless `keep` lists it (and every id it `needs`); src/app.js reads featureOn(id) before a feature
    // draws. build.js writes dist/full.html with `on: false` (the full app, for the owner's link). No address or hash key
    // turns core off. setLinkOn (version 1's spec G6): a teacher's set link (set= in the address or after #) turns core on
    // for the visit on any page; false since the merge with main, so dist/full.html opens a link as main's "From your
    // teacher" topic (the next step decides). Nothing is stored.
    // The ids (what each hides; the owner decision it touches in brackets):
    //   tree          the Skill tree tab, statuses, locks, the done rule shown, "What you just practiced"
    //   game          XP, streak, rocket, quest, missions, boss banner, Regents-ready bar
    //   session       Today's session (decision 6: its save button)
    //   checkup       the quick check-up, region check (decisions 7, 12)
    //   unlock        the unlock check for a locked skill
    //   savecode      the save code (decision 6)
    //   regents       Regents practice
    //   find          Find the mistake
    //   naming        "Which skills did you use?"
    //   explain       "Explain one step in your own words" (decision 4)
    //   whats-next    the What's next? button (decision 2); its levels 1, 3, 4 become the one door's no-slip rungs
    //   see-example   the See an example button (decision 2); the door's rung 3 shows the example
    //   sample-on-load the planted sample checked on load (decision 5); "See how the checker works" loads it on request
    //   warmup        the warm-up after 3 tries
    //   rungs-4-5     hint rungs 4 (guided step) and 5 (full solution)
    //   found         "See what you found"
    //   skill-moment  "You finished ...!" with the burst and the rocket part
    //   balance-auto  the balance or contrast picture shown by itself in the coach box
    //   idle-offers   the What's next? and Explore idle offers
    //   sound         the soft sounds and the Display panel's Sound group (sound.on above is only whether they start on)
    //   accents       the Display panel's accent colors (the friendly look)
    //   season        the Display panel's winter looks and "Let it snow" (step B)
    //   ai            the AI coach: off until docs/coach-eval.md shows a pass (rule 3 unchanged)
    //   other-ways    the "Other ways to practice" fold
    //   topic-pills   the 8 topic pills (the full page's picker); core uses "Pick what to practice"
    //   explore, path, which, review, full-checkup, photo   cut candidates (K28, K29): off while core is on
    //   copy-line     "Copy line n" under the sheet's More (K01), kept on the core page
    //   solve-kind    the kind words under a solve (on your own / with help / after line 1 / with a look at an example);
    //                 off: the competence line (src/progress.js competence). Owner rule: Algebra 1 plan Part 2 item 5.
    // Main's features added after the proof (the next step after the merge; docs/review-2026-12-simplify.md 3.8 lists
    // each choice and why). Core = one sheet, one help button, the teacher link and the short card; the teacher's
    // things stay on the teacher's side (the teacher view, behind the teacher link or word); everything else is off.
    //   cardcode      the card code: its line on the full hand-off card and the teacher view's "Read a card code"
    //                 (off: the core card, K17, makes no code; the teacher page keeps its own reader)
    //   save-line     the save code's line under "You finished ...!" (off: the save code leaves the student page, O7)
    //   learn         the Learn lines of "Today's session" (off with the session)
    //   pacing        ?unit= class pacing: the path, the session's target, "You are here", the unit lines (off: core has
    //                 no path; a teacher's set or skill link picks the problems)
    //   print-recheck "Print a recheck sheet" under the full card's Details (off: its skills are the done rule's)
    //   print-skill   the teacher view's "Print" row: fresh problems of this skill, with or without the key (kept)
    //   print-exit    the exit ticket: the teacher view's "More to print" row and the full card's Details (kept)
    //   print-find    the "Find the mistake" worksheet: the same two places (kept)
    //   link-maker    "Make a link for my class" under "For teachers" (K24; kept)
    //   answer-only   the "Try writing one step before your answer" line after two answers with no work (off: the core
    //                 card already says "right answer in one line", K17; the record still runs)
    //   check-work    "Check work I already did" and the steps box in "My own problem" (off: one sheet holds the lines)
    //   school        the school-mode note (kept: the host's switch holds on both pages, the coach and the teacher
    //                 switch stay away under it whatever keep says)
    //   brief         the adult brief in the teacher view under a flagged line (kept: the teacher's side)
    //   regents-day   "Like the real day" under Regents practice's button (off with Regents practice)
    //   projector     the projector view of "Find the mistake" (off with Find the mistake)
    //   auto-first    hint 1 on its own on a new slip (off: nothing opens by itself but the rung-0 picture; it also
    //                 needs hints.autoFirst in src/steps-config.js, false by default on both pages)
    //   note-words    the mark of a line that is a note about the step (messy work) (kept: a line's status in words, rule 6)
    //   season        the winter looks and their group in the Display panel (step B; off, as accents)
    // The teacher page's own features (dist/teacher.html carries no core switch, so they are on there on every host):
    //   reteach       "What to reteach tomorrow" (the teacher page only; nothing of it is on the student page)
    // Never switchable (no id): Check and the line marks, the leak guard and verifyExample, the hint door and rungs 1-3,
    // the count picture cards, the class bar and its notice, the teacher-link gate (decision 1), the language, Read
    // aloud, the math words, the teacher card, every label. An older key (visuals.found.on, sheet.copyLine) that
    // says off turns its id off on every page (sound.on does not since step Q10: it says how a visit starts; celebrate.on is the motion only: with it off the skill moment's words stay).
    // "See how the checker works" (K19): the demo problems, the first one that is not the open problem
    demo: { ids: ['lin-1', 'lin-3'] },
    core: {
      // off since December 18, 2026 (the owner: the live app is the full app, with every update of the last two weeks);
      // on: true is version 1, the Simplify review's calm page (test/core.js still checks it, with the switch turned on)
      on: false,
      setLinkOn: false,
      // tree, explain and game kept on (owner, December 17, 2026: "I still want the skill tree"): the Skill tree tab with
      // its marks, locks and "What you just practiced", explain (the tree's done rule needs it), and the game layer
      // (XP, streak, rocket, quest, missions, the Regents-ready bar); the Practice / Skill tree tabs sit at the top
      // checkup, savecode, unlock, session and skill-moment kept on too (owner, December 18, 2026: the tree and the
      // check-up are crucial): the quick check-up, the save code, the unlock check, Today's session, "You finished ...!"
      keep: ['copy-line', 'found', 'print-skill', 'print-exit', 'print-find', 'link-maker', 'school', 'brief', 'note-words', 'tree', 'explain', 'game',
        'checkup', 'savecode', 'unlock', 'session', 'skill-moment'],
      // other-ways needs topic-pills: its fold is drawn by the pills' picker (pfMake; the Simplify review's part 10.5 (h))
      needs: { tree: ['explain'], game: ['tree'], session: ['tree'], checkup: ['tree'], 'full-checkup': ['checkup'],
        unlock: ['tree'], savecode: ['tree'], review: ['tree', 'savecode'], regents: ['tree', 'game'], find: ['tree'],
        naming: ['tree'], which: ['tree'], path: ['other-ways'], 'skill-moment': ['tree'], photo: ['ai'], 'other-ways': ['topic-pills'],
        'save-line': ['savecode', 'skill-moment'], learn: ['session'], pacing: ['tree'], 'print-recheck': ['tree'],
        'regents-day': ['regents'], projector: ['find'] },
      teacherPage: ['reteach']
    },
    // A short keyboard, screen-reader and zoom path (Simplify review, K22). Access supports: never switched off by a
    // simpler mode. focusOnLoad: line 1 takes the focus when the page opens on an empty sheet, only on a wide screen
    // with a fine pointer, at the top frame, and never on a class page (the class notice is read first). shortWindowPx:
    // a window at most this tall (CSS px; 1366 x 768 at 150% or 200%, a phone held sideways) puts the verdict and the
    // help before a picture in the coach box. nextGuardMs: a key press on "Next problem" this soon after the page put
    // the focus there, or a key held down, is ignored, so a doubled Enter cannot skip the win.
    access: { focusOnLoad: true, shortWindowPx: 450, nextGuardMs: 400 }
  };
}));
