/*
 * Algebra Step Checker: the one config file for the skill tree (the "Skill tree" tab, drawn by src/tree-explorer.js in
 * student mode; its own sizes, tiers and colors are src/tree-explorer-config.js). T1: the order of the branches. T2: the progress rules (the done rule, what counts as help,
 * which skills can be finished now, "working on it", the refresh glow). T3: the check-up's length. Part 2: the unlock check. T5: the game layer
 * (XP, streaks, the quest, Regents weights, abilities, the rocket, bosses). Change them here, not in the code. The progress functions take overrides that merge into this file.
 * UMD like src/engine.js: Node require / window.StepCheckTreeConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckTreeConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // The branches (regions) in teaching order: the Regents units. The grade 6-8 foundations are the roots, Ground work
    // under all of them. A unit missing here goes last. The explorer orders its regions, roads and tie-breaks by it.
    roots: 'foundations',
    branches: ['number', 'expressions', 'linear-equations', 'systems', 'functions', 'linear-functions', 'exponential',
      'sequences', 'quadratics', 'statistics'],

    // The skill names a student reads (step Q16). shortNames true: the short student name (`shortName` in data/skills.json,
    // Spanish in data/skills-es.json) on every card, button and sentence for students; the drawer shows the long name under
    // it, and everything for teachers keeps the long name. false: the long names everywhere, as before.
    tree: { shortNames: true },

    // The grade band of a region (step Q14): a student never reads it (the class is an Algebra 1 class); the teacher's lists
    // do (the teacher view's link maker and the skill's panel there, the Teacher app, the skill tree explorer, the docs).
    branchBands: { foundations: { en: 'grades 6–8', es: 'grados 6–8' } },

    // K08 / K21: a walk across skills (the Word problems list) never enters these skills; they open only when picked
    next: { neverEnter: ['lin-special-cases', 'sys-number-of-solutions'] },

    // Progress for one visit (T2, src/progress.js). Change a rule here after testing, never in the code.
    progress: {
      // practiceOpenOnly (the owner's decision of December 20, 2026: "then only based on the skill tree level by level",
      // open skills only): on the full page (core off) practice comes only from skills open on the tree (open, working
      // on it, done, ready for a refresh; never locked or coming soon). "Pick a problem" lists only problems whose main
      // skill is open (a kind line says more open as skills are finished; a topic with none has no pill), Next and
      // "Practice this skill" never open a locked skill's problem, and "Find the mistake", "Which move comes first?", the
      // like-terms path, the pictures (Explore) and "Mix in every topic" of Regents practice draw only on open skills. A
      // teacher's link still opens exactly the teacher's problems; "My own problem" and "Check my work" (the student's own
      // work) are as they were. false brings back the older picker (every problem of the bank).
      practiceOpenOnly: true,
      // The done rule: `problems` different problems that use the skill, each solved with no help and with the work
      // shown, plus one step named on the tree (done.explanation). A done skill never goes back.
      // answerOnlyCounts (step C1, item 1): false (the default), a right answer with no work on a problem that has steps
      // (src/steps.js answerOnly, and noStep after answers tried with no work) does not count toward the `problems`; it
      // is kept as practice, and the same problem checked again with a step shown counts then. true is the rule before
      // step C1: it counts as any solve with no help.
      answerOnlyCounts: false,
      done: {
        problems: 3,
        // what counts as help: the hints, the example (hint-3), the guided step (hint-4) and the full solution (hint-5),
        // a worked example seen on the problem through the other two doors (the owner's decision, December 2026 feel
        // review, item 3: "See an example" when it showed one, 'example'; "What's next?" level 4 when it showed one,
        // 'next-4'; the kind note "No example yet" is 'example-none' / 'next-4-none', not help), a picture card and its
        // flip, the explore panel, a line the pictures wrote, sample work, a worked (Watch) or half-done (Finish)
        // problem. The warm-up (three questions on other problems) is not help, nor "What's next?" levels 1 to 3. A line
        // the checker flagged that the student fixed alone is not help, and neither is a reason picked in the "Why?" box
        // of a one-word classification (extension 7) that does not fit before the one that does: the student finds the
        // right reason alone.
        help: ['hint-1', 'hint-2', 'hint-3', 'hint-4', 'hint-5', 'example', 'next-4', 'card', 'card-demo', 'explore', 'pictures-wrote', 'sample', 'worked', 'partial'],
        // a hint 1 or picture card that opened by itself when a line was flagged: help only when true
        autoHelpCounts: false,
        // K20: a help press that showed nothing (the kind note "No example yet"): not a press for the competence line
        showedNothing: ['example-none', 'next-4-none', 'hint-3-none'],
        // which skills a solved problem (and the step explained after it) counts for (the owner's decision, step K):
        // 'used': every skill it lists and the skills of the steps src/steps.js skillsUsed was sure of on the student's
        // own correct lines (the set "What you just practiced" lights; never a step it wasn't sure of); 'all': every
        // skill it lists; 'main': only its main skill. The same help rule for all of them (a solve with help counts for
        // none), the same problem key, the same done rule. While "Which skills did you use?" is offered and not done,
        // src/app.js holds the step skills and sends them (a 'used' event) once the skills are named, shown, or the
        // student moves on to another problem (which ends the naming of that one, like "Show the skills it used").
        credit: 'used',
        // the explanation (step C1, item 3): a skill needs one, given by naming the skills of a finished problem ("Which
        // skills did you use?", identifyCountsAsExplained below). need: false asks for none. written: the free-text box
        // "Explain one step in your own words" counts too, at least minWords words (true, with identifyCountsAsExplained
        // false, is the rule before step C1); false (the default), it is writing the student may do, and it never counts.
        // noNaming: the kinds of problem the page never offers naming on (their lines are picks and claims, not rewrites;
        // nmOffered in src/app.js reads this list too). A skill whose counting problems are all of these kinds needs no
        // explanation.
        explanation: { need: true, minWords: 3, written: false, noNaming: ['interpret', 'classify', 'graph', 'graph-choose', 'graph-compare'] },
        // Mastery within a visit (Algebra 1 plan, Part 2, item 4a, the owner's decision): of the clean solves, at least
        // `varied.need` must be varied (the problem came from the mixed set of "Which move comes first?", or its first
        // move differs from the first move of the problem solved just before it, any skill) and at least `spaced.need`
        // must be spaced (the solve came after `spaced.others` or more problems of other skills since the student's
        // last try of this skill). One solve may count for both. 0 and 0 bring back the plain rule.
        varied: { need: 1 },
        spaced: { need: 1, others: 2 },
        // A later day (step C2, item 5). true (the default): a skill that meets the rule in one visit is "Done today.
        // Check again another day.": it opens the skills after it, its XP is paid, and it never goes back; one more
        // solve with no help and a step shown (or a right answer in the "Quick review") on a later day finishes it for
        // good, and from that day on the tree says it is ready for a refresh until then. The save code carries which
        // skills still need that solve. A skill marked done by the check-up or by the unlock check's questions on easier
        // skills, or brought back by an older save code, needs no later day; one the tutor or that check only opens is
        // finished by practice, and does. false is the rule before step C2: done at once, for good.
        laterDay: true
      },
      // The wheel-spinning guard (item 4a): a skill not done yet is `stuck` after `attempts` problems tried (checked at
      // least once) with no solve with no help, or after `fullSolutions` full solutions (hint 5) since its last clean
      // solve. Stuck is not a status and never a lockout: the skill stays open and can still be practiced from the
      // tree; the path, the quest and "next on your path" stop serving it, the node panel points one skill down the
      // tree and to a sibling to mix in, the coach box leads with a picture and the warm-up, and the teacher card
      // carries the flag. A clean solve clears it; nothing else does within the visit.
      stuck: { attempts: 8, fullSolutions: 2 },
      // "Find the mistake" (six improvements, Part 1, item 3; src/find.js): false (the default), a round never counts
      // toward done: it is reading someone else's work, not solving. true: a round where the first tap was the slip line
      // AND the student wrote the corrected line with no hint and without "Show me how" counts as one solve with no help
      // of the item's main skill (its key is the bank problem's id, so the same problem solved later is not counted twice).
      findCountsAsSolve: false,
      // A skill can be finished now when it has `problems` built-in practice problems, or `withTyped` of them and
      // typed problems reach it (StepCheckData.typedSkillIds). Any other skill is "coming soon": it never blocks the
      // skills after it (they need only what is under it), until practice for it exists.
      canFinish: { problems: 3, withTyped: 1 },
      // "Working on it": a skill not done yet with a flagged check or some help this visit
      working: { flagged: 1, help: 1 },
      // A done skill glows "ready for a refresh" this many days after it was done or last solved with no help
      refresh: { days: 14 },
      // Guessable problems (Part 4 review): a problem a guess can answer (a kind in `diagnostic.guessKinds` below: a two-word
      // classification, an association alone, a meaning question, a graph picked by its letter or a function's name)
      // counts toward done only when the student's first check of it this visit that picked something was right (the page
      // sends guess: { firstTry }, keeping the first check per problem in memory for the visit). A later right answer is
      // fine and kind, but counts toward nothing and is never help. `firstTry: false` turns this rule off.
      // Step C1, item 2. reason: a one-word classification's first try is the word and its reason ("Why?"), so a guess
      // is right 1 time in 6, not 1 in 2 (a reason that does not fit first is still no help and no penalty: that problem
      // is practice). worked: a skill with both kinds of problem whose problems never offer naming (func-compare,
      // func-graph-story) needs at least this many of its solves from problems a guess can't answer; 0 asks for none.
      guess: { firstTry: true, reason: true, worked: 1 },
      // Naming the skills (Part B): true (since step C1, item 3), a step the student names on the tree as the checker saw
      // it ("match") is the done rule's explanation, for the skills of that problem (where the checker is sure of no step
      // of the work, one of the problem's skills named for the whole problem, with at most naming.maxPicks picks).
      // false: naming never counts toward done. Either way each node counts "Named it on your own" for the visit (a
      // close pick counts half).
      identifyCountsAsExplained: true,
      // Meaning questions (Algebra 1 plan, Part 4, item 14; extension 9) and the miss rule (step C1, item 2). A choice
      // among written options can be guessed, so these skills have their own done rule: of the last `window` first tries,
      // `firstTryRight` right and at most `misses` missed, each a different problem, with no help and with the meaning
      // written in the student's own words after it (the page sends the solve when the words are saved; the words are
      // kept in memory only and never graded). A skill whose problems are all another guessable kind
      // (diagnostic.guessKinds: one word, an association) keeps needing done.problems and has a miss rule too: at most
      // `wordMisses` missed among its last done.problems + wordMisses first tries (0: three in a row). A miss counts
      // toward nothing else and is never help.
      // comeBack: once every question of such a skill was used, a missed one may be asked again, after `after` other
      // problems, once, and at most `most` of them in a visit; that later try is a first try again. `most` stays 1 on
      // purpose: the right answer was on the page once, so a student who only remembers it gets that one for free.
      // window: 0 is the rule before step C1 (firstTryRight 2, no window, no miss kept).
      // The numbers are the smallest that let a missed question come back, keep a student who guesses every pick under
      // 5% (also one who remembers each answer they saw, on the meaning questions) and let one who is right 80% of the
      // time finish at least 85% of the time. test/progress.js works the chances out on the real questions.
      interpret: {
        skills: ['expr-interpret-context', 'func-interpret-notation', 'func-domain-context', 'linf-interpret', 'quad-interpret-context',
          'stat-compare-distributions', 'stat-interpret-slope-intercept', 'stat-correlation-causation', 'exp-compare-growth'],
        firstTryRight: 5,
        window: 7,
        misses: 2,
        wordMisses: 0,
        comeBack: { after: 5, most: 1 }
      }
    },

    // The check-up (T3, src/diagnostic.js): at most maxQuestions questions, about secondsEach seconds each
    // (15 × 40 s is 10 minutes). Deciding all 37 skills it can ask about takes 18 to 20; with 15, simulated students
    // get 93% of them decided right, and a skill it doesn't reach just isn't marked done.
    // section 5: with the generated pool 52 skills can be asked about, so the cap rose from 15 to 17 (about 10 minutes at
    // 35 s each; the item pool keeps questions short)
    // Part 2, item 3b (the owner's decision 6): a right answer credits the skill and only the skills `credit.levels` below it
    // (1 = its direct prerequisites among the skills it can ask about, through coming-soon skills that have no question);
    // deeper skills in that branch are credited only after one easy question there (the probe: a `probeUnit` skill among
    // them with the least under it, else the shallowest in the skill's unit, else the shallowest of all) is also right.
    // `confirm: false` brings back the older rule (one right answer credits everything under the skill, no probe); it is
    // kept for the before / after measurement in test/diagnostic.js and in case the owner wants it back.
    // guessKinds (Part 3 review): problem kinds a guess can answer, a choice between a few words ('classify': rational or
    // irrational, a function or not, linear or exponential, mean or median). The check-up and the unlock check never ask
    // one, so a coin flip never marks a skill done; such a skill is learned and finished by practice, where the "Why?"
    // reason counts too. A multiple-choice kind added later joins this list. 'data-association' (Part 4, item 13): a
    // data problem that asks only the direction (and strength) of an association (the engine's guessAs). 'interpret'
    // (Part 4, item 14), a choice among 3 or 4 written options (a guess is right 25 to 33% of the time), is finished by
    // practice under its own done rule. 'graph-choose' and 'graph-compare' (Part 4, item 15a, extension 6): a graph
    // problem that picks a letter (A, B, C) or a function's name (f or g), the engine's guessAs; a compare problem whose
    // answer is a number is not one.
    // mode (step N, the quick check-up): 'quick' (the default: the card flow below) or 'full' (the 17-question walk above,
    // unchanged; the tutor view's "Full check-up" switches to it for the visit).
    // quick: the quick start (src/diagnostic.js quick). One card per skill ("I can do this" / "Not sure" / "New to me"); "I
    // can do this" opens one typed question. `spine` maps each region to a chain, each skill a prerequisite of the next
    // (test/diagnostic.js checks it); `branches` are the regions the quick start walks, in order; `entry` is where each
    // region's bracket starts (the lowest skill left gets the easy warm-up card first, unless the entry is that skill). The
    // spec's default is about the middle of the chain; setting D, measured best of A to E, starts Ground work, Equations
    // and Expressions at the top (a strong student clears them with one question) and Lines and graphs and Functions at
    // the bottom (no warm-up card there);
    // `perBranch` caps the skills asked in a region (second tries and probes don't count toward it, only toward
    // `maxQuestions`); `maxQuestions` counts every typed question (second tries and probes too), `maxCards` every card.
    // `level`: the item level a card's sample and its question come from (the nearest level with `minItems` items).
    // Credit in quick mode: a right answer credits the skill asked; the `credit.levels` skills below it are credited only
    // when a second right answer confirms them (one higher in the same chain, a gate question or a probe in that region).
    // `probes`: 'branch' serves the credit rule's probe at the end of its region, while questions are left ('end': after
    // the last region). `gates`: 'now' asks, at a region's end, about a prerequisite that keeps its Start here skill
    // locked (no card; right credits it; missed moves Start here down to it), 'end' after the last region, false never.
    // The values below are setting D of the step N report: of the settings A to E it meets the most bars
    // (scripts/quick-checkup-sim.js prints every setting's table; test/diagnostic.js checks the bars).
    // The minutes shown: maxQuestions × secondsEach + maxCards × secondsPerCard.
    // `start` (the owner's decision 7, December 2026): where Start here goes when the skill the student missed (or rated
    // "Not sure" / "New to me") is locked. rule 'near': the nearest skill under it on the map (the fewest prerequisite
    // links) that is not done and is open, one no done skill sits over first, then (`sameBranch`) one in the branch of
    // the skill missed; so a miss on an inequality starts on two-step equations, not on plotting points in Ground work,
    // when two-step equations are open and not done. rule 'low' brings back the older rule (the lowest open skill on the
    // route under it). What is asked and credited is the same either way (START=low node scripts/quick-checkup-sim.js
    // prints the older rule's tables). The done screen names the skill a moved starting point leads to (`qc-why-under`).
    // Step Q9: start.above: with nothing "not yet" and something answered right, the starting point is one step up from the
    // highest skill answered right in the chain the student got furthest in (reason 'above'; false: the next skill on the
    // path, as before, which put a student who factors trinomials on rounding). It marks nothing done.
    // `anyway`: "Want to try one anyway?" at the bottom of a chain, after "Not sure" only: 'until-skip' (until the student
    // says Skip to it once), 'always' (at every bottom) or false (never: then a student who thinks too little of what they
    // know starts more levels too low, 1.7 instead of 1.0 in scripts/quick-checkup-sim.js, so it stays).
    // `endAfterNew`: the check-up ends once a skill every region left needs is "New to me" and this many cards in a row were
    // (2: one tap never ends it, so "New to me" is no skip button; 0: it always walks every region).
    // `maxMissed`: how many skills missed in the check-up, beside the starting point, the done screen names ("Also worth
    // practicing: …"), only skills of the `missedUnit` region that can be worked on now; the tree marks every one.
    // region: the region check (a quiet offer in a region's header, or "Check this region" in the node panel): the same
    // cards and rules along that region's chain, at most `maxQuestions` questions and `maxCards` cards; `spine` and `entry`
    // override quick.spine and quick.entry for a region check.
    // openOnLoad / openSkip: the opening check-up (the owner's decision of December 20, 2026: "the app starts with the
    // diagnostic"; it reverses the November 2026 rule that the check-up is optional and never the way in). With
    // openOnLoad on the full page (core off; the core page, version 1, opens as it did) opens on the quick check-up's first
    // card on the Skill tree tab, with "I have a save code" under it and no skip (the owner's rule); false brings back the older start
    // (Practice, the opening sample, "Today's session" first). openSkip: the address keys of a teacher's link that chooses
    // problems (src/links.js parse, ?find= too; trial step 5's ?regents=1, a Regents set): with any of them the page opens the
    // teacher's problems and no check-up (?unit=, ?lang=,
    // ?class= and ?teacher=1 alone do not skip it). A save code loaded from the first card or a finished check-up ends it
    // for the visit; the page stores nothing, so a fresh load opens it again. Quick mode only.
    diagnostic: { mode: 'quick', openOnLoad: true, openSkip: ['set', 'p', 'skill', 'standard', 'find', 'regents'], maxQuestions: 17, secondsEach: 35, credit: { levels: 1, confirm: true, probeUnit: 'foundations' }, guessKinds: ['classify', 'data-association', 'interpret', 'graph-choose', 'graph-compare'],
      quick: {
        branches: ['foundations', 'linear-equations', 'expressions', 'linear-functions', 'functions'],
        spine: {
          foundations: ['found-integer-add-sub', 'found-integer-mult-div', 'found-one-step-equation'],
          'linear-equations': ['lin-two-step', 'lin-ineq-two-step', 'lin-ineq-flip', 'lin-ineq-compound'],
          expressions: ['expr-mult-monomials', 'expr-mono-times-poly', 'expr-binomial-product', 'expr-square-binomial', 'expr-factor-trinomial'],
          'linear-functions': ['linf-slope-graph', 'linf-slope-points', 'linf-write-equation'],
          functions: ['func-evaluate', 'func-intercepts-sign', 'func-increase-decrease', 'func-graph-abs-sqrt', 'func-transform-vertical'],
          number: ['num-simplify-sqrt', 'num-mult-div-radicals', 'num-rationalize'],
          systems: ['sys-substitution', 'sys-number-of-solutions'],
          exponential: ['exp-evaluate', 'exp-graph', 'exp-write-points'],
          sequences: ['seq-identify-type', 'seq-geom-term', 'seq-geom-write'],
          quadratics: ['quad-zero-product', 'quad-factor-solve', 'quad-factor-a-not-1'],
          statistics: ['stat-mean-median', 'stat-five-number-iqr', 'stat-box-plot']
        },
        entry: { foundations: 'found-one-step-equation', 'linear-equations': 'lin-ineq-compound', expressions: 'expr-factor-trinomial', 'linear-functions': 'linf-slope-graph',
          functions: 'func-evaluate', number: 'num-mult-div-radicals', systems: 'sys-number-of-solutions', exponential: 'exp-graph', sequences: 'seq-geom-term',
          quadratics: 'quad-factor-solve', statistics: 'stat-five-number-iqr' },
        perBranch: { foundations: 2, 'linear-equations': 2, expressions: 1, 'linear-functions': 1, functions: 1 },
        maxQuestions: 6, maxCards: 10, secondsPerCard: 8, level: 2, minItems: 3, probes: 'branch', gates: 'now', maxStartHere: 3,
        // a press within this many ms of a card's change is the end of the press on the card before it (a double click, a
        // double tap, a key held down): it is not taken (src/app.js qcFresh). 0: every press is taken
        pressGuardMs: 400,
        anyway: 'until-skip', endAfterNew: 2, maxMissed: 2, missedUnit: 'foundations',
        start: { rule: 'near', sameBranch: true, above: true }
      },
      // the Equations region check walks the equation-solving chain (distributing, then fractions and decimals), so those
      // skills are reachable from a check even though the quick start's Equations chain is the inequalities one
      region: { maxQuestions: 4, maxCards: 5, spine: { 'linear-equations': ['lin-two-step', 'lin-combine-first', 'lin-distribute', 'lin-fractions-decimals'] },
        entry: { functions: 'func-increase-decrease', 'linear-equations': 'lin-distribute' } } },

    // The unlock check for a locked skill (part 2, section 6, src/unlock.js): minQuestions to maxQuestions typed
    // questions over the skill and the skills under it that are not done, the target first (up to targetQuestions
    // times while it is answered right), a step down to a prerequisite after a miss. Pass mark: every question on the
    // target right and at most maxMisses misses in all. A pass opens the skill for the visit and marks the
    // prerequisites answered right as done; otherwise the first prerequisite missed is the gap to practice.
    // confirmPrereq (Simplify review K15, held for the owner's yes, so off until the owner answers): true gives a miss
    // on a direct prerequisite one more question on that skill, and the check passes only when every missed direct
    // prerequisite has a later right answer; false keeps the older pass mark
    unlock: { minQuestions: 4, maxQuestions: 6, targetQuestions: 2, maxMisses: 1, confirmPrereq: false },

    // A short review at the start of a session (six improvements, Part 2, item 4; src/review.js): retrieval practice on
    // skills that are already done. Never forced ("Start" / "Not today"), no hints before answering.
    //  minDays        a done skill is due when it was last fresh (done, solved again with no help, or reviewed and still
    //                 got it) at least this many days before today. A save code carries freshness by week, decoded as the
    //                 code's day, 7 days before it or 14 days before it, so a code loaded on a later day makes its skills due.
    //  count          questions in one review ("Today's session" asks for fewer through pick()'s `count`); never two from
    //                 the same skill; fewer when fewer skills are due; none due means no review is offered
    //  laterDaySlots  of those, the slots saved for a later-day check: first a skill done on one day only (step C2: a
    //                 right answer finishes it for good), else one whose freshness is the save code's own day (a skill
    //                 learned most recently). The other slots go to the oldest freshness first.
    //  xp             XP for each review question answered right (small; a miss costs nothing, and a redo gives none)
    //  redo           after a miss, one more problem of the same skill comes back as the LAST question (no hints, one
    //                 try), so the last thing the student does on that skill is a fresh try; false leaves it out
    //  minLines       a review question is a bank or pool problem with a worked solution of at least this many lines (a
    //                 miss shows those lines, each with its move name)
    //  retries        an answer the checker can't read, or a step on the way, gets this many more tries on the same
    //                 question before it counts as "not yet" (a redo never gets one)
    //  levels         which problem level to ask first (the generated pool's 1 easy, 2 typical, 3 harder; a hand-written
    //                 bank problem counts as the first level listed): a typical problem is the fair question for "do you
    //                 still have this skill?"
    //  preferLines    among a skill's plain problems (and among its stories, when only stories are left) one whose worked
    //                 solution has at least this many lines is asked first, so a miss has more to show; a shorter one
    //                 (minLines or more) only when the skill has no other left. A soft preference: no skill loses its
    //                 review. 0 turns it off.
    //  skipKinds      problem kinds (the math engine's: 'graph', 'data', ...) that are never a review question, on top of
    //                 the kinds a guess can answer (diagnostic.guessKinds below, never asked either). Empty: the review
    //                 asks what the check-up asks.
    review: { minDays: 1, count: 3, xp: 2, redo: true, laterDaySlots: 1, minLines: 2, preferLines: 3, retries: 1, levels: [2, 1, 3], skipKinds: [] },

    // The game layer (T5, src/game.js). Every number here can change after testing.
    game: {
      // XP for: a problem the student checked at least once (an attempt), a problem solved with no help (solvedAlone)
      // or with help (solvedWithHelp: smaller, never zero; Algebra 1 plan, Part 2, item 5), a skill done, the daily
      // quest, a launch (a branch's boss problem solved with no help).
      // Nothing is ever taken away: no kind is zero or negative, and no hint costs XP.
      // Step D2: there is no kind for a flagged line fixed with no help (the old `fixed`, 10). A slip fixed alone and
      // then solved earns attempt + solvedAlone, the same as a clean solve and never more. A kind that is not wanted
      // is deleted, never set to 0 (test/game.js checks both).
      // Naming the skills (Part B): `named` for each skill named as the checker saw it, `namedClose` for a close pick (the
      // right move, a nearby skill on the tree), at most `namedCap` XP from naming per problem. A miss, an extra pick or
      // "I'm not sure" costs nothing.
      // "Find the mistake" (six improvements, Part 1, item 3): `find` for a round where the FIRST line tapped was the line
      // with the first slip, once per round. Small on purpose (between an attempt and a solve with help); a round that
      // needed another tap or had the line marked earns none, and nothing is taken away.
      xp: { attempt: 2, solvedAlone: 10, solvedWithHelp: 4, skillDone: 100, quest: 50, launch: 200, named: 2, namedClose: 1, find: 3 },
      namedCap: 6,
      // A streak counts days with at least one problem solved. A freeze day covers one missed day; one is earned at
      // every `freezeEvery` days of streak, `maxFreezes` at most.
      streak: { freezeEvery: 7, maxFreezes: 3 },
      // The daily quest, about 10 minutes: `problems` problems of the next skill on the path with no hints, plus one
      // problem of the done skill that's least fresh (when there is a done skill)
      quest: { problems: 2 },
      // "Regents ready": each conceptual category's share of the Regents Examination in Algebra I credits, from NYSED's
      // Educator Guide to the Regents Examination in Algebra I (Next Generation), updated October 2023: the middle of
      // each range. A skill's category is its first Algebra I standard (AI-N, AI-A, AI-F, AI-S); a category's share is
      // split evenly over its Algebra I skills. Foundations and bonus skills don't count.
      // How the page shows it (December 2026 review, proposal 1.5; display only, the weights above don't change): until
      // `readyFrom` skills that count toward the Regents are done, the bar under the tree is a count of them ("3 skills
      // done toward the Regents"), not a small percentage; from then on, the "Regents ready" bar.
      readyFrom: 8,
      regents: {
        source: 'NYSED, Educator Guide to the Regents Examination in Algebra I (Next Generation), October 2023: percent of test credits',
        categories: { N: [4, 10], A: [48, 61], F: [24, 32], S: [7, 15] }
      },
      // Abilities: a tool the student keeps once its skill is done (ids match src/savecode.js)
      abilities: [
        { id: 'zero-pairs', skill: 'found-combine-like-terms' },
        { id: 'balance', skill: 'found-one-step-equation' },
        { id: 'flip-group', skill: 'found-distribute-negative' },
        { id: 'check-number', skill: 'lin-two-step' },
        { id: 'factor-finder', skill: 'expr-factor-trinomial' },
        { id: 'pattern-spotter', skill: 'expr-factor-dos' },
        { id: 'graph-glasses', skill: 'sys-number-of-solutions' },
        { id: 'formula-key', skill: 'quad-formula-rational' }
      ],
      // The rocket (part 2, section 7, src/game.js rocket()): it grows with everything the student does.
      rocket: {
        // a new part for every skill done, in this order; after the last one, every further done skill adds a star
        parts: ['pad', 'engine', 'lower-body', 'fins', 'middle-body', 'window', 'upper-body', 'nose', 'booster-left', 'booster-right', 'antenna', 'flag'],
        // a small upgrade every `every` problems solved, in this order. A solve with no help counts as one problem; a
        // solve with help counts `helpedWeight` of one (Part 2, item 5; never zero). The save code carries one count of
        // problems solved, so after a code is loaded its solves count fully: only this visit's helped solves are weighted.
        upgrades: { every: 2, helpedWeight: 0.5, list: ['paint-stripe', 'fuel-gauge', 'porthole-ring', 'panels', 'lights', 'fin-paint', 'hatch', 'name-plate'] },
        // the engine trail: one flame for every `perDays` days of streak, `max` flames at most
        trail: { perDays: 2, max: 4 },
        // a decoration for every daily quest finished, in this order
        decorations: { list: ['star', 'moon-sticker', 'ribbon', 'medal', 'comet', 'planet-sticker'] },
        // the journey: every launch (a branch's mission solved with no help) takes the rocket one stop further
        stops: ['pad', 'orbit', 'moon', 'mars', 'asteroids', 'jupiter', 'saturn'],
        // how near each next upgrade is, measured in problems, to pick the one the line under the rocket names: a
        // skill is about three problems and an explanation, a quest two, a mission four (a small upgrade costs the
        // problems still to solve, a flame the streak days still to go)
        costs: { skill: 3, quest: 2, launch: 4 }
      },
      // A region's climb shows its mission while it is locked only once `missionNear` skills or fewer are left to
      // finish (the feel review, 4.11: no "Finish 15 more skills" at the top of a wall of locks); a ready or launched
      // mission always shows, and the world map's region card keeps its mission line as before.
      missionNear: 3,
      // A boss problem at the end of a branch: Regents style, original. It opens when every skill of the branch that
      // can be finished now is done; solving it with no help is a launch. Six of the eleven branches have one so far; the rest have none yet.
      // two Regents-style missions per branch (section 5: part 1 for foundations and linear equations, part 2 for the rest; `problem` is the first,
      // `problems` both: the page offers the second after a try that wasn't a launch); original problems.
      // No mission is an identity or has no solution unless its entry says `special: true` (owner decision, plan item 8;
      // test/game.js checks): the second linear-equations mission used to be an identity and now has one solution, x = 3.
      bosses: [
        { branch: 'foundations', problem: 'Simplify 4(2x − 3) − 2(x − 5)', problems: ['Simplify 4(2x − 3) − 2(x − 5)', 'Evaluate 3x² − 2(x − 4) for x = −2'] },
        { branch: 'expressions', problem: 'Simplify (2x + 3)(x − 4) − (x² − 5x + 2)', problems: ['Simplify (2x + 3)(x − 4) − (x² − 5x + 2)', 'Factor 3x³ − 12x'] },
        { branch: 'linear-equations', problem: 'Solve 2(3x − 4) − 5 = 4(x + 2) + 1', problems: ['Solve 2(3x − 4) − 5 = 4(x + 2) + 1', 'Solve 5(x − 2) + 3x = 2(2x − 7) + 16'] },
        { branch: 'systems', problem: 'Solve the system: 3x + 4y = 10 and 5x − 2y = 34', problems: ['Solve the system: 3x + 4y = 10 and 5x − 2y = 34', 'Solve the system: y = 3x − 7 and 2x + 3y = 1'] },
        { branch: 'exponential', problem: 'Solve 3 · 2^x = 96', problems: ['Solve 3 · 2^x = 96', 'Solve 5(3)^x = 405'] },
        { branch: 'quadratics', problem: 'Solve 2x² + 3x − 20 = 0', problems: ['Solve 2x² + 3x − 20 = 0', 'Solve x² − 6x + 2 = 0'] }
      ]
    },

    // "Regents practice" (six improvements, Part 3, item 6; src/regents.js): a short mixed set in the format of the
    // Regents Examination in Algebra I, original items only (data/regents-items.json). Every number of the set, of the
    // credit rules and of the pass line is here; docs/regents-practice.md says where each one comes from. The topic mix
    // is `game.regents` above (unchanged).
    regents: {
      // the button under the "Regents ready" bar is offered once this many skills are done (Reviewer 2)
      minDone: 8,
      // no timer (the spec's default). `examPaceMinutes` is only for the teacher doc: about how long a set of this size
      // takes at the pace of the real exam (3 hours for 82 credits is about 2.2 minutes a credit; 20 credits, about 45)
      timer: false,
      examPaceMinutes: 45,
      // "Like the real day" (build step 8): a set taken as on the day of the exam. One question at a time with bigger text
      // and the formula sheet open; a choice is picked once and a shown-work question is handed in once, and how each
      // went is said on the end screen only. `hide`: the help that is off the page while a question is on (the names of
      // "Today's session"'s hide list, src/steps-config.js session.exit.hide); Read aloud and the math words stay.
      day: { hide: ['hint', 'example', 'whats-next', 'whats-next-idle', 'explore', 'picture-cards', 'coach', 'find'] },
      // the formula sheet is a button under the question and its work. It starts closed at every width (step Q12: open, it
      // made a question 2,400 px long); "Like the real day" starts with it open. true: open from the start in every set
      sheetStartsOpen: false,
      // class totals (Reviewer 5): a Regents item is sent as this problem id, with the usual fields (server/classes.js EVENT_FIELDS) and nothing else
      classProblem: 'custom',
      // The set: `mc` multiple-choice items (Part I format, 2 credits each), `two` two-credit and `four` four-credit
      // constructed-response items; every `sixEvery`-th set swaps the four-credit item for a six-credit Part IV item
      // (Reviewer 4.C); at least `minGrid` item done on the grid when the pool has one. `from`: the skill statuses a
      // set draws from (src/progress.js status(); "Mix in every topic" uses every skill). The title's count is the
      // set's real length (9 with these numbers), never minutes. `minItems`: when the student's own skills give fewer
      // questions than this, the set mixes in every topic by itself and the page says so in one kind line.
      set: { mc: 6, two: 2, four: 1, sixEvery: 3, minGrid: 1, minItems: 5, from: ['done', 'today', 'refresh', 'working'] },
      // the seed of a visit's sets: null lets the page pick a new one each visit; a number fixes it (the browser checks)
      seed: null,
      // the format of each part of the exam (questions and credits each: "as quoted in the owner's prompt, not yet
      // checked against NYSED"; the credits each are also on the cover text of each part of the June 2026 exam)
      parts: {
        1: { type: 'mc', credits: 2, questions: 24 },
        2: { type: 'cr', credits: 2, questions: 6 },
        3: { type: 'cr', credits: 4, questions: 4 },
        4: { type: 'cr', credits: 6, questions: 1 }
      },
      exam: { questions: 35, credits: 82, hours: 3 },
      // How credit is given (src/regents.js credit()), modeled on the General Rules for Applying Mathematics Rubrics in
      // the June 2026 Rating Guide (page 3). workLines: correct lines that count as "work is shown"; answerOnly: the
      // credits for a correct answer with no work (the exam's own directions for Parts II to IV); each: credits lost for
      // each computational, rounding or graphing error (`mechanical`), at most cap[credits] in all; conceptualShare:
      // the share of the item's credits one conceptual error earns; more than conceptualMax different conceptual errors
      // is "not enough correct work" (0). graphFallback: a slip on a graph problem that the engine cannot name (these
      // ids) is a graphing error. roundMistake: the catalog mistake recorded when a question says "Round to ..." and
      // the answer line is right but was not rounded (one rounding error).
      credit: {
        workLines: 2, answerOnly: 1, each: 1, cap: { 2: 2, 4: 2, 6: 3 }, conceptualShare: 0.5, conceptualMax: 1,
        mechanical: ['computational', 'rounding', 'graphing'], graphFallback: ['other', 'arithmetic'], roundMistake: 'rounding-precision'
      },
      // every mistake in the catalog (src/problems.js) carries one of these as `errorType`
      errorTypes: ['computational', 'conceptual', 'rounding', 'graphing'],
      // the pieces of credit the app cannot check ("your teacher checks this"): an item names them by these ids
      teacherChecks: ['explanation', 'justification', 'label'],
      // the item messages: "to earn both" is said when the item has this many credits (else "to earn all 4"); the end
      // screen names at most `endSkills` skills to practice
      messages: { bothAt: 2, endSkills: 5 },
      // The pass line (Reviewer 4.B). Never a scale score: the conversion changes with each exam. `charts`: for each
      // Chart for Converting Total Test Raw Scores to Final Exam Scores read for this step (nysedregents.org/algebraone),
      // the lowest raw credits (of `of`) that convert to a scale score of `scale` (65, also the first raw score at
      // performance level 3 on every one of them). `date` is the day of the exam where a document we read prints it
      // (the 2026 Rating Guides), else the month. `share` is the percent the sentence and the teacher card use
      // (29 of 82 is 35.4%, 28 of 82 is 34.1%), said to students as "about `about.one` in `about.outOf` credits".
      passLine: {
        scale: 65, of: 82, share: 35, about: { one: 1, outOf: 3 },
        charts: [
          { exam: 'January 2025', date: '2025-01', raw: 29, file: 'algone-12025-cc.pdf' },
          { exam: 'June 2025', date: '2025-06', raw: 29, file: 'algone-62025-cc.pdf' },
          { exam: 'August 2025', date: '2025-08', raw: 29, file: 'algone-82025-cc.pdf' },
          { exam: 'January 2026', date: '2026-01', raw: 28, file: 'algone-12026-cc.pdf' },
          { exam: 'June 2026', date: '2026-06-17', raw: 29, file: 'algone-62026-cc.pdf' },
          { exam: 'August 2026', date: '2026-08-18', raw: 29, file: 'algone-82026-cc.pdf' }
        ]
      },
      // where a teacher finds NYSED's own released exams, rating guides, charts and the reference sheet (we link, we
      // never copy a question)
      links: { exams: 'https://www.nysedregents.org/algebraone/' }
    },

    // "What you just practiced" (src/app.js renderStrip): after a finished problem the card lights every skill the problem
    // used (src/steps.js skillsUsed on the student's own lines; the main skill first and starred), or only the main skill
    // while naming the skills is offered for the problem. `light: false` brings back the main skill alone (test/e2e.js
    // uses it to show the progress record is the same either way). The main skill's region gets the card's mini-map; up
    // to `maxRegions` other regions get a small one each (a used skill past that is still named in the card's words).
    // Display only: a solve counts toward the problem's own skills, as before, never toward the other used skills.
    usedSkills: { light: true, maxRegions: 3 },

    // The teacher hand-off card (Algebra 1 plan, Part 2, item 1; src/progress.js handoff()): one row per tree node
    // touched this visit, computed from memory only and never stored or sent. Each flag's threshold lives here.
    handoff: {
      rungs: 5,                                   // the hint ladder's rungs: "deepest hint r of 5"
      // 'same-mistake': one NAMED mistake id came up this many times on one node (an id in `skip` never: the catch-all
      // "other" is not one mistake; K09)
      sameMistake: { times: 3, skip: ['other'] },
      // 'unnamed-repeat' (K09): slips the checker could not name (`ids`) came up this many times on one node
      unnamedRepeat: { times: 3, ids: ['other'] },
      rapidHints: { seconds: 5, times: 3 },       // 'rapid-hints': a hint rung asked less than `seconds` after the one before it landed, `times` times
      answerGuessing: { times: 1 },               // 'answer-guessing': this many problems of the node reached the "one step first" line (build step 2)
      // 'prerequisite-gap' (K09): slips whose home skill is the same skill of this unit came up `times` or more on a node of
      // another unit, and not all of them were fixed with no help asked; an id in `skip` is never counted ("arithmetic"
      // names no operation)
      prerequisiteGap: { unit: 'foundations', times: 2, skip: ['other', 'arithmetic'] },
      // the default move ('watch-one-problem') only for a row with help asked or a slip; a clean row gets no move (K09)
      defaultWhen: 'help-or-slip',
      // "Recheck on paper another day": the skills done today by these sources only (never 'code', a skill restored from a
      // save code, whatever day the code carries; never 'tutor', a skill the tutor marked done)
      recheckSources: ['practice', 'diagnostic', 'unlock-check'],
      // The closed card (the short card a student shows a teacher; handoff().short): at most five items. Everything else
      // (one row per skill, the full check-up row, the line to copy) sits under "Details", which starts closed.
      short: {
        // the first line of item 1, "Started, not finished: n" with the mistake that came up on the most of them (Step
        // Q15; show: false leaves it off the card and out of the card code). An id in `last` is named only when no other
        // mistake came up on those problems ("other": a slip the checker could not name)
        unfinished: { show: true, last: ['other'] },
        // item 4, "mistakes that came up twice or more": a mistake id that came up `times` or more this visit (every
        // skill together); at most `show` are named, most often first; an id in `skip` is never listed (two slips the
        // checker could not name are not one mistake)
        repeatMistake: { times: 2, show: 3, skip: ['other'] },
        // item 5, "Recheck on paper another day": at most `show` skills are named on the closed card; the full list is
        // under Details
        recheck: { show: 3 },
        // K17: the per-problem card's face: at most `lines` problems that need the teacher, then "and n more under
        // Details"; with no set, "Redo next time" names at most `redo.show` problems by their words
        problems: { lines: 5, listNumbers: 6 },
        redo: { show: 3 },
        // flags the closed card never draws (K09: hint speed is a plain fact under Details and in Teacher notes)
        hideFlags: ['rapid-hints'],
        // the check-up's starting point fills the focus slot only before any problem is worked this visit (K09)
        checkupFocus: 'before-work'
      },
      // the one suggested teacher move: the first rule that matches, in this order ('same-mistake' looks up the mistake's
      // own id first, then its own row); the codes' English words are in src/app.js (HO_MOVES) and src/cardcode.js
      // (WORDS.moves), and a new move must also go at the end of MOVES there, or a card code cannot carry it
      // (test/cardcode.js fails)
      order: ['stuck', 'same-mistake', 'unnamed-repeat', 'rapid-hints', 'answer-guessing', 'prerequisite-gap', 'warm-up-not-cleared', 'default'],
      moves: {
        stuck: 'prerequisite-first',
        'inverse-inside-side': 'balance-objects',
        'sign-slip': 'number-line',
        'arithmetic': 'number-line',
        'combine-numbers': 'number-line',   // Step Q3: plain numbers added to another total (signs on a number line)
        'move-term-sign': 'balance-objects',
        'distribute-partial': 'area-model',
        'distribute-negative': 'area-model',
        'same-mistake': 'redo-aloud',
        'unnamed-repeat': 'sit-one-line',
        'rapid-hints': 'sit-one-line',
        'answer-guessing': 'show-one-step',
        'prerequisite-gap': 'warm-up-prereq',
        'warm-up-not-cleared': 'retry-warm-up',
        default: 'watch-one-problem',
        // the check-up row (step N): one move for each Start here skill, by why it is there ('missed' becomes
        // 'checkup-missed-under' when a skill it needs is also Start here or was not checked)
        'checkup-new': 'first-teach',
        'checkup-not-sure': 'watch-one-problem',
        'checkup-above': 'watch-one-problem',   // (step Q9: one step up from right answers, so nothing to repair)
        // (the check-up asks for a typed answer only, so there is no line of work to redo: review finding 12-16)
        'checkup-missed': 'ask-on-paper',
        'checkup-missed-under': 'prerequisite-first'
      }
    }
  };
}));
