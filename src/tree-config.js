/*
 * Algebra Step Checker: the one config file for the skill tree (src/tree.js, the "Skill tree" tab).
 * T1: the layout (sizes in px, the order of the branches). T2: the progress rules (the done rule, what counts as help,
 * which skills can be finished now, "working on it", the refresh glow). T3: the check-up's length. Later steps add
 * theirs here too, not in the code. layout(skills, { config }) and the progress functions take overrides that merge into this file.
 * UMD like src/engine.js: Node require / window.StepCheckTreeConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckTreeConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    layout: {
      nodeW: 176,          // a skill's box; its name wraps onto at most 3 lines (the full name is in its label)
      nodeH: 92,           // room for the name and a status line
      gapX: 16,            // between two boxes side by side in one branch
      gapY: 44,            // between rows, room for the lines
      slots: 2,            // most boxes side by side in one branch row; more push the skill a row up
      branchGap: 40,       // between two branches
      bandGap: 64,         // between the lowest branch row and the foundations under it
      labelH: 44,          // room for the branch names above the tree
      pad: 20
    },
    // Branches left to right: the Regents units in teaching order. The grade 6-8 foundations are the roots, a band
    // under all of them. A unit missing here goes on the right.
    roots: 'foundations',
    branches: ['number', 'expressions', 'linear-equations', 'systems', 'functions', 'linear-functions', 'exponential',
      'sequences', 'quadratics', 'statistics'],

    // Progress for one visit (T2, src/progress.js). Change a rule here after testing, never in the code.
    progress: {
      // The done rule: `problems` different problems that use the skill, each solved with no help, plus one step
      // explained in the student's own words. A done skill never goes back.
      done: {
        problems: 3,
        // what counts as help: the hints and the example (hint-3), a picture card and its flip, the explore panel,
        // a line the pictures wrote, sample work, a worked (Watch) or half-done (Finish) problem. A line the checker
        // flagged that the student fixed alone is not help.
        help: ['hint-1', 'hint-2', 'hint-3', 'card', 'card-demo', 'explore', 'pictures-wrote', 'sample', 'worked', 'partial'],
        // a hint 1 or picture card that opened by itself when a line was flagged: help only when true
        autoHelpCounts: false,
        // a solved problem counts for every skill it lists ('all'), or only its main skill ('main')
        credit: 'all',
        // the explanation: one step explained after a problem of the skill was solved, at least minWords words
        explanation: { need: true, minWords: 3 }
      },
      // A skill can be finished now when it has `problems` built-in practice problems, or `withTyped` of them and
      // typed problems reach it (StepCheckData.typedSkillIds). Any other skill is "coming soon": it never blocks the
      // skills after it (they need only what is under it), until practice for it exists.
      canFinish: { problems: 3, withTyped: 1 },
      // "Working on it": a skill not done yet with a flagged check or some help this visit
      working: { flagged: 1, help: 1 },
      // A done skill glows "ready for a refresh" this many days after it was done or last solved with no help
      refresh: { days: 14 }
    },

    // The check-up (T3, src/diagnostic.js): at most maxQuestions questions, about secondsEach seconds each
    // (15 × 40 s is 10 minutes). Deciding all 37 skills it can ask about takes 18 to 20; with 15, simulated students
    // get 93% of them decided right, and a skill it doesn't reach just isn't marked done.
    diagnostic: { maxQuestions: 15, secondsEach: 40 }
  };
}));
