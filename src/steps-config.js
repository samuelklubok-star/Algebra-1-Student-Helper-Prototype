/*
 * Algebra Step Checker: the one config file for the small-steps features (part 1): the tries before a slip is named
 * and before the warm-up (section 1), "What's next?" and the gentle offer when nothing changes (section 2), the warm-up
 * length, the phone keyboard. Change the numbers here, not in src/app.js or src/steps.js.
 * UMD like src/engine.js: Node require / window.StepCheckStepsConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckStepsConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // Section 1: a try is an edit followed by a Check. At `name` tries the slip is named and the coach box opens (the
    // owner asked for the kind of slip to be clear right away, so 1: the first check marks the line and names it; 2 was
    // the part-1 design, where the first check only marked the line); at `warm` tries the warm-up opens, once per spot.
    tries: { name: 1, warm: 3 },
    // the warm-up: this many questions, easier to harder, none seen already this visit
    warm: { questions: 3 },
    // Section 2, "What's next?": each press gives one more level of help (1 highlight the part, 2 pick the move from a
    // menu of `menuSize` moves, 3 the picture for the move, 4 a worked example with other numbers), never the next line.
    // After `idleSeconds` with no change to the sheet (and the problem not finished), one quiet line offers it; null turns
    // the offer off.
    next: { levels: 4, menuSize: 4, idleSeconds: 45 },
    // the math keyboard: the keys a phone shows first (the rest behind "More keys"); wider than `phoneMaxPx`, every key shows
    keyboard: { phoneMaxPx: 640, first: ['x', 'x²', '−', '(', ')', '/', '≤', '≥'] }
  };
}));
