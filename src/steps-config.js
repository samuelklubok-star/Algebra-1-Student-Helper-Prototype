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
    keyboard: { phoneMaxPx: 640, first: ['x', 'x²', '−', '(', ')', '/', '≤', '≥'] },
    // "Which move comes first?" (Algebra 1 plan, part 2, item 2; src/which.js): the sort takes the first `sortItems` of
    // data/which-move.json; below `passSort` picks that work, one kind line suggests another look (never a block); the
    // mixed set is up to `mixedItems` bank problems drawn across `mixedSkills` (fewer when the visit already solved the
    // rest), the first move picked before line 1 when `askMoveBeforeLine1` is true; the section opens after one solve
    // (clean or with help, never one reached through the full solution) of each skill in `unlockAfter` this visit, or
    // when both are done.
    // Naming the skills (Part B): after solving their own problem, the student names the skills each step used, then the
    // whole problem. A step's move goes to the problem's own skill that lists it, except a move in `genericMoves` (the
    // small moves every later skill reuses) when a skill under the problem's skill lists it too: then to the move's
    // simplest home under the problem (the fewest skills under it, then the fewest moves). The skills in `notHome` are
    // never a step's home (src/steps.js skillForMove). A pick is "close" when the picked skill lists the move the checker
    // saw and sits under the problem's skills or the seen skill, or, outside those, at most `closeDepth` prerequisite
    // links above or below the seen skill (src/steps.js compareSkills). On the page (src/app.js) a step holds at most
    // `maxPicks` skills ("Add another" for a line that does two things at once).
    naming: { closeDepth: 2, maxPicks: 3,
      genericMoves: ['undo-add-sub', 'undo-mult-div', 'add-signed', 'multiply-signed', 'simplify-number'],
      notHome: ['found-term-meaning'] },
    which: { sortItems: 10, mixedItems: 4, passSort: 9, unlockAfter: ['lin-combine-first', 'lin-vars-both-sides'],
      mixedSkills: ['lin-combine-first', 'lin-vars-both-sides', 'lin-distribute'], askMoveBeforeLine1: true },
    // Data lists (Part 4, item 13; the math engine reads this section, src/engine.js readData / checkData):
    //  - strength: how strong an association is, judged from r: |r| at least `strong` is strong, at least `weak` is
    //    moderate, at least `none` is weak, below `none` there is no association (direction is always judged; strength
    //    when the problem asks for it, or when a line says it);
    //  - unroundedDecimals: a standard deviation or r with no rounding phrase is accepted as a decimal correct to the
    //    places written when it has at least this many places ("s ≈ 2.14"); fewer, and the line is fine but not finished;
    //  - sdUnspecified: what "standard deviation" alone asks for: 'sample' (s), 'population' (σ) or 'either';
    //  - maxValues: a longer list is refused (the plots stay readable and the check stays quick).
    data: { strength: { strong: 0.8, weak: 0.5, none: 0.2 }, unroundedDecimals: 2, sdUnspecified: 'either', maxValues: 40 },
    // Graphs (extension 6, Part 4; src/engine.js reads this section through its config getter). A "Graph …" problem whose
    // answer is a curve is finished when every key point of its kind is given (labeled or not) and `points` points of
    // the graph in all, exactly on it: a quadratic its vertex, zeros (when it has real ones) and y-intercept; an
    // absolute value its vertex and a point on each side (`bothSides`); a square root its starting point; an
    // exponential its y-intercept (and its asymptote "y = k" only when `asymptote` is true: the skill map's review note
    // says the word is not taught or assessed in Algebra I); a piecewise function every piece's end with an open or a
    // closed dot and `perPiece` points or ends on each piece; a segment both ends. A problem that names the labels it
    // wants ("Label the vertex and the y-intercept.") asks for those instead of `keys`.
    graph: {
      curve: {
        quadratic: { keys: ['vertex', 'zeros', 'yint'], points: 3 },
        abs: { keys: ['vertex'], points: 3, bothSides: true },
        sqrt: { keys: ['endpoint'], points: 3 },
        exp: { keys: ['yint'], points: 3, asymptote: false },
        piecewise: { keys: ['ends'], perPiece: 2 },
        segment: { keys: ['ends'], points: 2 },
        linear: { keys: [], points: 2 }
      },
      // an interval where a graph goes up or down may be written with its end points in or out (the NY Regents takes
      // either): 'either'; 'exact' asks for open intervals
      monotoneEnds: 'either',
      // the window of a picture of what a problem shows (P.graph.draw): this much room past its points, at least this wide
      window: { pad: 2, min: 10 },
      // a typed problem with more points than this to plot is not read
      maxPoints: 12
    }
  };
}));
