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
    // `repeatWarm` (step D3): when the same named slip came up on this many problems in a row, its first time on the next
    // problem opens the warm-up at once; 0 turns that off (then only the `warm`th try on one line opens it, as before).
    tries: { name: 1, warm: 3, repeatWarm: 2 },
    // The first hint on its own (build step 10): with autoFirst true, a Check that opens the coach box on a new slip also
    // shows hint 1 at once, as if the student had pressed "I'd like a hint" (it counts as help the student did not ask
    // for). Off (false), the default: hint 1 waits behind "I'd like a hint", as it always has. Never in the practice path
    // (its hint 1 always waits), the last question of "Today's session" or Regents practice on the Regents-day switch.
    hints: { autoFirst: false },
    // where a wrong line went wrong (StepCheck.locate, the "look again" mark): the search for the one term, sign or number
    // to fix parses the whole line once per term, so on a pasted line of hundreds of terms it takes seconds with the page
    // frozen. A line with more than `maxTerms` terms outside parentheses, or more than `maxChars` characters once
    // normalized, skips that search and is marked as the side that changed or the whole line. No practice line comes
    // near these (the longest today has 8 terms and 126 characters).
    locate: { maxTerms: 40, maxChars: 400 },
    // the warm-up: at most this many questions, easier to harder, none seen already this visit, none harder than the
    // problem on the sheet (step D3: so fewer on an easy problem; src/steps.js warmSet)
    warm: { questions: 3 },
    // Section 2, "What's next?": each press gives one more level of help (1 highlight the part, 2 pick the move from a
    // menu of `menuSize` moves, 3 the picture for the move, 4 a worked example with other numbers), never the next line.
    // After `idleSeconds` with no change to the sheet (and the problem not finished), one quiet line offers it; null turns
    // the offer off.
    next: { levels: 4, menuSize: 4, idleSeconds: 45 },
    // K01: Enter and "+ Add a line" give an empty line. `copyLine`: "Copy line n" under the sheet's More copies the line the
    // student was last in (into the empty line under it, or into a new line), fully selected; false takes the item away.
    // Step Q8: `putBackMs`: how long "Line n removed. Put it back" stays under the lines after a line with something on it
    // is deleted (the count waits while the focus or the pointer is on it). `lineScale`: a line too long for its box is
    // drawn at the first of these sizes (times the normal one) that fits, never under `lineMinPx` (a phone zooms the page
    // into a smaller box); what still does not fit fades out at the edge.
    sheet: { copyLine: true, putBackMs: 10000, lineScale: [1, 0.9, 0.8], lineMinPx: 16 },
    // step Q2: "More for this problem", the closed box under a finished problem's Next (src/app.js moreRender). Naming the
    // skills and explaining a step are in it from `minLines` lines of finished work up: a one-line solve offers neither.
    more: { minLines: 2 },
    // K18: "Try a different problem" shows after this many flagged Checks on the same spot (and at every ladder's end)
    // Step Q7: `keepAfterEdit`: the hints and the picture on screen stay, read only, while the work is edited after a
    // Check, under "Help from your last check", until the next Check (the verdict and every line's mark still go at the
    // first key); so do the panels of "What's next?" and "See an example". false: the first key clears them all, as before
    help: { differentAfter: 2, keepAfterEdit: true },
    // step Q1. `own.storyWords`: a problem typed under "My own problem" that the checker can't read, with at least this many
    // words and no math in it, is told to be a word problem (src/app.js ownShape). `grid.askAgainMs`: after Check has said
    // that points on the grid are not on a line yet, a second press this soon is the same press (a double click).
    // `picker.poolFirst`: a kind of problem with only generated problems open shows this many of them at once.
    own: { storyWords: 5 },
    picker: { poolFirst: 4 },
    grid: { askAgainMs: 600 },
    // the math keyboard: the keys a phone shows first (the rest behind "More keys"); wider than `phoneMaxPx`, every key shows
    // `checkupFirst`: the fewer keys the check-up's final-answer box shows first at every width (the rest behind "More keys");
    // `checkupIneq` (step Q9): the ones it adds on an inequality question, all four signs, so none points at the answer
    // `strip` (step Q8): the one row of keys over a touch screen's keyboard while a line has the focus, Check at its end
    keyboard: { phoneMaxPx: 640, first: ['x', 'x²', '−', '+', '(', ')', '/', '=', '≤', '≥'], checkupFirst: ['x', '−', '/'], checkupIneq: ['<', '>', '≤', '≥'], strip: ['x', 'x²', '(', ')', '−', '+', '=', '/'] },
    // the AI coach (src/app.js): a hint longer than `hintMaxChars` characters is dropped before the leak guard and the
    // built-in hint shows (scripts/coach-eval-score.js reads the same number); an AI worked example keeps at most
    // `exampleMaxSteps` steps; a student's own words are cut at `ownWordsMaxChars` before they are sent, and the AI's
    // feedback on them at `feedbackMaxChars`; a problem read from a photo is cut at `photoProblemMaxChars`, and at most
    // `photoMaxLines` lines of one photo of work go on the sheet (the status says when there were more).
    // Step Q3 (student-persona-6): hint 4, "the move to make" (src/app.js builtInHint). A move in `nameOnly` has a
    // description that only says its name again ("Add or subtract signed numbers. Add or subtract numbers that may be
    // negative."), so the hint names the move and stops. `fromLine`: on a number-only line of two numbers, one added to
    // or taken from the other, the hint adds one sentence built from that line as written ("Start at 22 on a number
    // line and move 62 to the left.", src/steps.js numberStep), never where it lands.
    guided: { nameOnly: ['add-signed', 'multiply-signed'], fromLine: true },
    // Step Q3 (help-1): the move a slip is about, when it is one move of its home skill and not any of them. The
    // worked example for that slip (the hint ladder's rung 3) must show this move: a plain-numbers slip on a
    // distributing problem gets an example that puts like terms together, not one that only distributes and undoes.
    slipMoves: { 'combine-numbers': ['combine-like-terms'] },
    // Step Q7: `waitMs`: how long the page waits for each kind of request before it goes on without the coach
    ai: { waitMs: { hint: 10000, explain: 20000, example: 30000, transcribe: 30000 }, hintMaxChars: 600, exampleMaxSteps: 6, ownWordsMaxChars: 300, feedbackMaxChars: 400, photoProblemMaxChars: 300, photoMaxLines: 30 },
    // the example in the answer box of the check-up, the unlock check and the "Quick review" ("Like x = 2.5"), ONE per
    // question shape ({v} is the question's letter). It is chosen by the shape alone, never by the answer, so it can
    // never hint at the answer by changing; each is a value no question in the bank or the check-up items has as its
    // finished answer (a decimal where a number is shown: test/steps.js checks every question; `int`, step Q9: a whole
    // number on a question of whole numbers alone, "Simplify −5 − 6", whose answer is always one). A shape not listed says
    // "Your final answer" instead.
    answerLike: { eq: '{v} = 2.5', two: '{v} = 0.5, {v} = −1.5', ineq: '{v} > 1.5', compound: '−0.5 < {v} ≤ 2.5', num: '2.75', int: '40',
      expr: '5{v} − 3', factor: '(2{v} + 1)({v} + 7)', point: '(1.5, −2.5)', system: '{v1} = 1.5, {v2} = 2.5' },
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
    // Celebrations that name what the student did (feel review 3.3; src/steps.js doneStep): after a solve the kind line
    // under "You solved it" adds ONE sentence about one of the student's own lines ("Line 2 undid the +5 on both
    // sides."). `moves`: the moves that may be named, the first in this list wins (the earliest line on a tie); a step
    // with none of them names nothing. `on: false` turns it off.
    celebrate: { on: true,
      moves: ['flip-inequality', 'zero-product', 'complete-square', 'quadratic-formula', 'add-equations', 'substitute', 'factor',
        'distribute', 'clear-fractions', 'combine-like-terms', 'undo-add-sub', 'square-root', 'undo-mult-div', 'exponent-rule'] },
    naming: { closeDepth: 2, maxPicks: 3,
      genericMoves: ['undo-add-sub', 'undo-mult-div', 'add-signed', 'multiply-signed', 'simplify-number'],
      notHome: ['found-term-meaning'] },
    which: { sortItems: 10, mixedItems: 4, passSort: 9, unlockAfter: ['lin-combine-first', 'lin-vars-both-sides'],
      mixedSkills: ['lin-combine-first', 'lin-vars-both-sides', 'lin-distribute'], askMoveBeforeLine1: true,
      // the two-option reason question is asked only after a pick with one of these verdicts (step Q13: after the recommended
      // move too it made 29 presses before any solving); [] never asks, ['recommended', 'legal', 'none'] asks every time
      reasonAfter: ['legal', 'none'] },
    // Data lists (Part 4, item 13; the math engine reads this section, src/engine.js readData / checkData):
    //  - strength: how strong an association is, judged from r: |r| at least `strong` is strong, at least `weak` is
    //    moderate, at least `none` is weak, below `none` there is no association (direction is always judged; strength
    //    when the problem asks for it, or when a line says it);
    //  - unroundedDecimals: a standard deviation or r with no rounding phrase is accepted as a decimal correct to the
    //    places written when it has at least this many places ("s ≈ 2.14"); fewer, and the line is fine but not finished;
    //  - sdUnspecified: what "standard deviation" alone asks for: 'sample' (s), 'population' (σ) or 'either';
    //  - maxValues: a longer list is refused (the plots stay readable and the check stays quick).
    data: { strength: { strong: 0.8, weak: 0.5, none: 0.2 }, unroundedDecimals: 2, sdUnspecified: 'either', maxValues: 40 },
    // Rounded answers (Step A1; the math engine reads this section, src/engine.js checkRounded), on a problem that
    // says "Round to the nearest …":
    //  - strictLast: the last line finishes the work only when it is written to the place, with no digit past it (3.3
    //    to the nearest tenth). The right value with more places (3.33, 3.333) or padded (3.30) is never flagged: the
    //    lines stay ok and the work is not finished yet, with the message "now round". false: any value within half of
    //    the place finishes the work, as before the step;
    //  - exactFinishes: the exact value (10/3) finishes a "Solve … Round to …" problem. false: it is treated like
    //    3.33, never flagged and not finished yet. ("Round 62.1504 to the nearest hundredth" never took 62.1504.)
    // strictLast: false with exactFinishes: true gives the verdicts as they were before Step A1. Lines before the last
    // (the calculator's value, then the rounded answer) and a value off in the last place (3.4: flagged) follow neither
    // switch. A data list's statistic (the `data` section above) has rounded this way since Part 4.
    rounding: { strictLast: true, exactFinishes: false },
    // "Math words you can tap" (six improvements, Part 1, item 2; src/glossary.js reads this section, the words are
    // data/glossary.json): in one block of text (a problem line, a story, a hint, a skill description) at most
    // `perBlock` words get the dotted underline, each the first time it is written. "range" is the data meaning for a
    // problem the engine reads as one of `dataKinds` or whose skill is in one of `dataUnits`, otherwise the function
    // meaning. For a problem whose answer is a word or a choice (`wordAnswerKinds`, and any problem the engine marks as
    // one a guess can answer) the popover shows the meaning only, never an example, whatever the answer is. An example
    // that looks like the problem is held back too (`alike`): one that shares a number of `digits` or more digits with
    // the problem, or `shared` or more different numbers (0 turns either rule off). `answer`: an example that states a
    // result (its term's `gives` list in data/glossary.json: "crosses the x-axis at (2, 0)" gives 2) is held back next to
    // a problem whose answer is just those numbers (false turns it off).
    glossary: { problemSkip: ['solve', 'resuelve'], perBlock: 2, dataKinds: ['data'], dataUnits: ['statistics'], wordAnswerKinds: ['classify', 'interpret'],
      alike: { digits: 2, shared: 3, answer: true } },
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
      window: { pad: 2, named: 1, min: 10 },   // named: the room past the points when the problem names them ("the line through (1, −4) and (4, −13)")
      // a typed problem with more points than this to plot is not read
      maxPoints: 12
    },
    // "Find the mistake" (six improvements, Part 1, item 3; src/find.js). A bank problem's planted sample is shown as
    // "a student's work"; the student taps the line with the first slip, picks what happened from `choices` labels,
    // says in their own words what the line should have done, and writes the corrected line.
    //  - minLines: a sample shorter than this is not offered (one line leaves nothing to find);
    //  - tapsBeforeMark: after this many taps on other lines, the slip line is marked and the flow goes on (not "spotted");
    //  - pickTries: picks at "what happened" before the matching label is shown (2: one more try after a miss);
    //  - sayMinWords: "What should line n have done?" goes on once the student has written this many words (as a
    //    meaning question does; the words stay on the page, are never graded, and only their count is kept; 0 lets
    //    an empty box go on);
    //  - fixTries: tries at the corrected line before the slip line and the corrected line are shown side by side;
    //  - offer: Find the mistake is offered for a skill whose status is one of `statuses`, or with at least `solves`
    //    solves of it this visit (it comes after some practice, never as the first thing on a new skill);
    //  - skipKinds: problems a guess could fix are never used (the same kinds as the check-up's `guessKinds` in
    //    src/tree-config.js: keep the two lists alike);
    //  - notChoices: labels that fit too many lines to be a fair other choice: never one of the two other choices (a
    //    mistake listed here can still be the planted one, except 'other' and 'arithmetic', which are never offered);
    //  - confusable: the hand-checked lists of mistakes whose labels can describe the same line; such a label is never
    //    one of the other choices. `both`: in each row the first mistake and every other mistake of the row can stand
    //    for each other, whichever of the two is planted. `oneWay`: when the first mistake of a row is the planted one,
    //    the others are never choices (their label is wider and fits its line too), but not the other way round.
    //    A TEACHER SHOULD CONFIRM THESE LISTS: this is a first careful pass, read from the catalog's labels in
    //    src/problems.js and from the planted lines of the bank; when in doubt, a pair is on a list.
    //  - loose: lines the planted label fits only loosely (see the list): not offered.
    find: {
      minLines: 2, tapsBeforeMark: 2, choices: 3, pickTries: 2, sayMinWords: 1, fixTries: 2,
      // the page fills the topic's list of skills a few at a time (each needs the engine): this many skills per turn
      listBatch: 8,
      // (step Q13) the list opens with the first `listFirst` skills (src/find.js order), the rest behind "More skills", with
      // the tree's skill search over them when there are at least `searchFrom`; before anything is practiced the page names
      // one open skill to start with and up to `nameNext` more that have a student's work to look at
      listFirst: 6, searchFrom: 6, nameNext: 3,
      offer: { statuses: ['working', 'done', 'today', 'refresh'], solves: 1 },
      skipKinds: ['classify', 'data-association', 'interpret', 'graph-choose', 'graph-compare'],
      // (Step Q3: combine-numbers, "Got a different total for the plain numbers on one side", is a wide label too: it
      // would fit a planted arithmetic or sign slip's line, so it is never one of the other choices)
      notChoices: ['other', 'arithmetic', 'one-side-only', 'word-setup', 'extra-solution', 'non-viable-answer', 'combine-numbers'],
      confusable: {
        both: [
          // "Lost or changed a negative sign" and the slips that are a sign coming out the other way
          ['sign-slip', 'distribute-negative', 'discriminant-sign', 'neg-b-dropped', 'vertex-sign', 'zero-product', 'shift-direction',
            'setup-wrong-operation', 'setup-reversed-order', 'less-than-order', 'inequality-flip', 'inverse-operation', 'factoring',
            'complete-square-take-away', 'inverse-inside-side', 'association-sign', 'r-sign-strength'],
          // undoing a step ("Used an opposite operation that doesn't undo the step" and "Used an operation that doesn't
          // match the words" also read alike)
          ['move-term-sign', 'inverse-operation', 'neg-b-dropped'],
          ['inverse-operation', 'fraction-divide-flip', 'setup-wrong-operation', 'divided-other-order'],
          // a number that reaches only some of the terms (multiplying in, dividing every term, clearing a fraction)
          ['distribute-partial', 'distribute-negative', 'divide-one-term', 'fraction-clearing'],
          ['divide-one-term', 'fraction-clearing'],
          // like terms and the letter
          ['combine-unlike', 'dropped-variable'],
          ['inverse-inside-side', 'dropped-variable'],
          // the symbol between the sides, and the words that choose it
          ['changed-symbol', 'changed-type', 'inequality-endpoint', 'inequality-words', 'shaded-wrong-side'],
          ['inequality-words', 'inequality-flip', 'inequality-endpoint', 'setup-wrong-operation'],
          ['boundary-dashed-solid', 'inequality-endpoint'],
          ['shaded-wrong-side', 'inequality-flip'],
          // setting up from words
          ['setup-reversed-order', 'less-than-order', 'distribute-negative'],
          ['less-than-order', 'distribute-negative'],
          ['add-vs-multiply', 'setup-wrong-operation'],
          // quadratics
          ['lost-solution', 'forgot-plus-minus'],
          ['square-binomial', 'factoring'],
          ['complete-square-unbalanced', 'complete-square-take-away', 'complete-square-half'],
          ['complete-square-take-away', 'complete-square-half'],
          ['discriminant-sign', 'negative-square'],
          ['shift-direction', 'vertex-sign'],
          // x and y mixed up, in a point, a slope or an intercept
          ['coordinates-swapped', 'input-output-swap', 'intercept-axis-swap', 'slope-flipped', 'freq-vs-value'],
          ['input-output-swap', 'intercept-axis-swap', 'interval-uses-y', 'slope-flipped'],
          // data
          ['compare-wrong-feature', 'intercept-axis-swap', 'mixed-measures'],
          ['mean-median-mixup', 'mixed-measures'],
          ['association-sign', 'r-sign-strength']
        ],
        oneWay: [
          // the planted line also reads as a lost or changed negative sign
          ['move-term-sign', 'sign-slip'],
          ['negative-square', 'sign-slip', 'exponent-rules', 'order-of-operations'],
          ['inverse-inside-side', 'inverse-operation'],
          ['forgot-plus-minus', 'sign-slip'],
          ['lost-solution', 'sign-slip'],
          ['non-viable-answer', 'sign-slip'],
          // a factor solved with its sign flipped is also a term moved with its sign kept
          ['zero-product', 'move-term-sign', 'inverse-operation'],
          // 15 − 3 for 3x = 15 also reads as two unlike terms put together
          ['inverse-operation', 'combine-unlike'],
          ['one-side-only', 'move-term-sign', 'inverse-operation', 'inverse-inside-side', 'divide-one-term', 'fraction-clearing',
            'complete-square-unbalanced'],
          // "Exponent rule error" fits every slip with an exponent
          ['square-binomial', 'distribute-partial', 'exponent-rules'],
          ['like-terms-exponent', 'exponent-rules'],
          ['order-of-operations', 'exponent-rules'],
          ['combine-unlike', 'like-terms-exponent'],
          ['elimination-alignment', 'combine-unlike'],
          // "Equation doesn't match the story" is planted when no setup slip could be named: any of them may fit
          ['word-setup', 'rate-start-swap', 'setup-wrong-operation', 'setup-reversed-order', 'less-than-order', 'inequality-words',
            'add-vs-multiply', 'growth-factor-rate', 'sign-slip'],
          ['extra-solution', 'zero-product', 'variable-canceled-to-zero', 'special-case-mixup', 'non-viable-answer'],
          ['special-case-mixup', 'lost-solution'],
          ['variable-canceled-to-zero', 'lost-solution'],
          // factors that don't multiply back: a number taken out of only one term, a sign in the factors, a difference of
          // squares written as a square
          ['factoring', 'zero-product', 'distribute-negative', 'distribute-partial', 'divide-one-term', 'exponent-rules'],
          ['interval-uses-y', 'coordinates-swapped']
        ]
      },
      // the planted label fits these lines only loosely, so they are not offered (hand-checked, for the teacher to
      // confirm): a mistake together with a tag the flagged line also carries, or a mistake on a main skill.
      //  - "at most" written as "<" is a slip with the boundary, not "at least" for "at most";
      //  - x + 2 = ±√5 written as x = 2 ± √5 has no quadratic formula in it; x + 2 = ±3 solved as x = 5 or x = −1 has
      //    no factors; (x + 4)(x + 5) written as x² + 20 is not a square;
      //  - one problem by its id: x/d = p − 6 written as x = dp − 6 is a multiplication that missed a term: nothing is
      //    divided, so "Divided only some of the terms" does not say what happened.
      loose: [
        { mistake: 'inequality-words', tag: 'endpoint' },
        { mistake: 'neg-b-dropped', skill: 'quad-complete-square' },
        { mistake: 'zero-product', skill: 'quad-sqrt-binomial' },
        { mistake: 'square-binomial', skill: 'expr-binomial-product' },
        { mistake: 'divide-one-term', id: 'pool-lin-literal-coef-6' }
      ],
      // The move named on the side-by-side ("The move: ...") for the items where the planner's reading of the line does
      // not fit the step (hand-checked; a data/moves.json id per problem id). The fresh problem is still found by the
      // planner's move. (x − 5)² − 4 = 12 to (x − 5)² = 16 adds 4 to both sides; 5√3 − 2√3 puts like radicals
      // together; x² − 4x + 17 written with (x² − 4x + 4) completes the square; −3y ≤ −6 + 3x is divided by −3.
      moveNames: {
        'pool-quad-sqrt-binomial-4': 'undo-add-sub',
        'pool-num-add-sub-radicals-4': 'combine-like-terms',
        'pool-quad-vertex-form-convert-1': 'complete-square',
        'pool-sys-ineq-graph-8': 'undo-mult-div'
      }
    },
    // "Read aloud" (six improvements, Part 1, item 1; src/speak.js): the browser's own speechSynthesis reads a card,
    // with a voice that is on the device only (a cloud voice would send the text away). `rate` is the speed (1 is the
    // voice's normal speed; 0.9 is a little slow). The page waits for the browser's list of voices until it changes or
    // `voiceWaitMs` have passed, then decides whether the button shows. `prefer` is the order of voice languages to
    // try for each page language (a short tag such as 'en' means any voice of that language). A long text is spoken in
    // pieces of at most about `maxChars` characters, cut at sentence ends.
    speech: { rate: 0.9, voiceWaitMs: 1500, maxChars: 220, prefer: { en: ['en-US', 'en'], es: ['es-US', 'es-MX', 'es'] } },
    // "Today's session" (six improvements, Part 2, item 5; src/session.js): one ready-made session on one target skill
    // (the check-up's first starting-point skill that is not done, else the next skill on the path). Every number and
    // list here is a proposal: change it here, never in src/session.js or src/app.js.
    //  - steps: the order of the steps that can happen; a step with nothing to do is left out (no review due, no
    //    worked example, no problem left). 'mixed' is the interleaved problems (short problems of other skills): they
    //    sit right before the exit question.
    //  - review: the review questions at the start (the questions themselves are src/review.js's); practice: the
    //    problems of the target skill; interleave: the problems of other skills mixed in (one per skill first). Step C2: 2,
    //    as many as src/tree-config.js progress.done.spaced.others asks for between two solves of a skill, so "One more on
    //    your own" is the spaced solve and one clean session can finish a skill.
    //  - related: where the interleaved problems come from. The done skills related to the target first (its
    //    prerequisites, nearest first, then with sameBranch the other done skills of its branch); with open (step C2) then
    //    every other done skill, then the skills open now: a new student has no done skill, and still gets two problems of
    //    other skills. open: false = done related skills only, as before.
    //  - line: the progress line names at most `max` steps, in `order`; the mixed problem shows as part of `mixedAs`.
    //    No timer and no minutes anywhere.
    //  - targetStatuses: a skill can be the target only while its status is one of these (never a done, locked or
    //    coming-soon skill).
    //  - levels: the level each practice problem aims for, easy to harder (the nearest level the skill still has, a
    //    lower one first; with more practice problems than entries the last entry repeats), and the level of the exit
    //    question (2: a typical problem, never harder than what was just practiced) and of the mixed problems (1: short).
    //  - finish: when the target skill has no attempts yet, practice problem 1 is a "Finish" problem, line 1 done for
    //    the student from the problem's own solution; only a problem whose solution has at least `minLines` lines
    //    (and whose line 1 the math engine calls right and not finished) can be one.
    //  - plainFirst (step Q1): the practice problems without a story come before the ones with one, and a new skill's
    //    "Finish" problem is a plain one when the skill has one (a story asks for its equation first). false: by level only.
    //  - exit, "One more on your own": the question is decided on its first Check.
    //      ask: 'optional' (step Q6) = "How sure are you?" stands by Check and the first Check counts with it blank.
    //        'once' = a first press with no pick asks once and checks nothing; the next press checks anyway.
    //        'required' = no check until she picks.
    //      unfinishedTries: a first Check that finds every line right but the problem not finished says so once and is
    //        not the deciding Check (as in the check-up; 0 makes the very first Check decide whatever it finds).
    //        A line the engine cannot read never decides (as in the check-up).
    //      guessable: 'last' = a problem a guess can answer (src/tree-config.js diagnostic.guessKinds) is the exit
    //        question only when the skill has nothing else (the plan marks it); 'never' = then there is no exit question.
    //      hide: what the page takes away until the first Check that decides (then all of it comes back);
    //      keep: reading help that stays the whole time.
    //  - confidence: the three picks of "How sure are you about this answer?", most sure first.
    // "Answer only" and answers tried without work (build step 2). A finished bank problem whose only line is the answer,
    // when its worked solution has `minSolutionLines` lines or more, is "answer only" on the teacher card (it still counts
    // toward done). After `guessTries` different answers tried with no work on one problem, a kind line asks for one step
    // first (2: before the warm-up, which opens on the third try). Only for these kinds (the others are answered with a word, a pick or a list).
    answerOnly: { minSolutionLines: 2, guessTries: 2, kinds: ['statement', 'literal', 'expr'] },
    // "What is it asking?" (step-asking, the owner's ask of December 2026: "make the questions and diagnostic ensure that
    // the kid truly knows what the question is asking"; src/asking.js). Before the work box of a word problem (a bank
    // story on the Practice tab) or of a quick check-up question opens:
    //  - ownWords: "In your own words", a short box, never graded; Next once `minChars` characters are typed (at most
    //    `maxChars`), and a quiet Skip. What is typed stays on screen over the work as the student's own note, in the
    //    page's memory only while that problem shows: never stored, sent or given to the AI coach.
    //  - pick: "What is it asking?", three choices that say what the answer will be (src/asking.js build(): the right one
    //    from the engine's reading of the problem, two misreadings of the same problem, every one through the leak guard
    //    in English and Spanish). `tries` picks in all: a first miss gets one hint sentence and the choice goes off; then
    //    the right one is shown with an "Answer" tag and the student goes on. A miss is never help. A problem with no
    //    three safe choices skips the pick.
    //  - findLine: "Find: …", the confirmed goal over the work box.
    //  - step Q6: ownWords.skipBoth, one press of Skip opens the work (false: it goes on to the pick, as before);
    //    whenGiven false, no asking at all on a problem whose line 1 is done for the student ("Today's session": the
    //    problem is set up already, and the step's note names lines that would wait under the two steps).
    //  - proof: in the quick check-up (and its region checks) a typed question marks the skill known only when the answer
    //    is right and at least `minSteps` lines of the student's own the engine accepts come before it (a copy of the
    //    question, or the answer twice, is not a step), unless the question's worked solution has one line. A right answer
    //    with no step is asked once for one; a second answer alone counts as a miss.
    //  - where: 'checkup' and 'word'. skipKinds: engine kinds whose answer is already a pick (no asking at all there).
    //  - checkupPlain, checkupPlainSteps (the owner's choice of December 19, 2026, to keep the quick check-up short: "use
    //    the new steps on fewer check-up questions", not a longer "About N minutes"): in the quick check-up and its region
    //    checks, a plain question (its StepCheck.analyzeProblem kind in `checkupPlain`: a Simplify, an Evaluate, a Factor,
    //    one equation or inequality to solve; never a story) skips "In your own words" and the pick and goes straight to
    //    the answer box, with no Find line (src/asking.js plainCheckup). The step proof stays on it. Graphs, data,
    //    functions, systems, formulas and every other kind keep the two steps; word problems on Practice are not touched.
    //    `checkupPlainSteps: true` (or an empty `checkupPlain`) brings back the two steps on every check-up question.
    //  - on: false brings back the page as it was before this step (no box, no pick, no Find line, no proof).
    //  - The owner's decision of December 20, 2026 ("don't make the diagnostic overwhelming and seem like a standardized
    //    test"): the check-up loses "In your own words", the pick and the written-step proof. `where` is ['word'] (word
    //    problems on Practice keep the two steps and the Find line) and proof.on is false (a right final answer counts by
    //    itself, as before step-asking). ['checkup', 'word'] and proof.on true bring them back.
    asking: { on: true, where: ['word'], skipKinds: ['interpret', 'classify'],
      checkupPlain: ['expr', 'statement'], checkupPlainSteps: false,
      ownWords: { on: true, minChars: 3, maxChars: 200, skipBoth: true },
      pick: { on: true, tries: 2 }, whenGiven: false,
      findLine: { on: true },
      proof: { on: false, minSteps: 1 } },
    // Teacher links (build step 5, src/links.js): ?skill=, ?standard= or ?set= in the address opens a short set of problems.
    // maxProblems for a skill or a standard, maxSet for a set of problem ids, maxSkills skills or standards in one link,
    // maxChars of the address's value read at most. Ideas step 2: ?p= (repeated) carries the teacher's own typed problems,
    // at most maxTyped of them, each at most maxTypedChars characters (a longer one is skipped, never cut).
    // Ideas step 5, class pacing: ?unit=<region id> (data/skills.json's `unit`, the skill tree's regions) steers the path,
    // today's quest and "Today's session" to that unit. unitAliases: a few readable words a teacher may type in its place
    // (capitals do not matter and every run of other characters is one "-": "Linear Equations" is linear-equations, the
    // name "Ground work (grades 6–8)" is ground-work-grades-6-8). Never a word two units could mean.
    // core: the core page's own reading (Classroom-ready version 1, K23: the set bar, src/links.js items()): at most maxSet
    // problems in one link (set= and p= together, numbered in the order their keys appear), at most maxTyped p=, each at
    // most maxTypedChars characters, from= at most fromMax; strict: a typed problem also passes K23's word and character
    // guard (pSafe: no sentence, name or markup rides in a link) and a classification goes by its id only.
    links: { maxProblems: 10, maxSet: 12, maxSkills: 3, maxChars: 400, maxTyped: 12, maxTypedChars: 200,
      core: { maxSet: 10, maxTyped: 8, maxTypedChars: 120, fromMax: 30, strict: true },
      unitAliases: { foundation: 'foundations', ground: 'foundations', 'ground-work': 'foundations', 'ground-work-grades-6-8': 'foundations', numbers: 'number', radicals: 'number',
        'numbers-and-roots': 'number', expression: 'expressions', polynomials: 'expressions', 'expressions-and-polynomials': 'expressions',
        equations: 'linear-equations', inequalities: 'linear-equations', 'equations-and-inequalities': 'linear-equations',
        system: 'systems', function: 'functions', lines: 'linear-functions', 'linear-function': 'linear-functions', 'lines-and-graphs': 'linear-functions',
        exponentials: 'exponential', 'growth-and-decay': 'exponential', sequence: 'sequences', 'patterns-and-sequences': 'sequences',
        quadratic: 'quadratics', stats: 'statistics', data: 'statistics', 'data-and-statistics': 'statistics' } },
    // Print pack (build step 6, src/printpack.js): perSkill problems for each skill of a recheck sheet (at most maxSkills
    // skills), skillProblems on the teacher view's sheet for one skill; kinds that need the screen are left out.
    // Ideas step 3: exit, the exit ticket (problems fresh problems, one skill after another, at most maxSkills skills; only
    // a problem whose words are at most maxChars characters and whose worked solution has at most maxLines lines, so two
    // copies fit on one page); find, the "Find the mistake" worksheet (items from src/find.js, the skills practiced first,
    // then, only while they give fewer than minItems, the skills `under` links below them).
    print: { perSkill: 2, skillProblems: 6, maxSkills: 6, skipKinds: ['graph', 'classify', 'interpret', 'words'],
      exit: { problems: 3, maxSkills: 3, maxChars: 140, maxLines: 6 },
      find: { items: 4, minItems: 3, under: 1 } },
    // "What to reteach tomorrow" on the teacher dashboard (ideas step 4, src/reteach.js; the teacher page only reads it):
    // the `top` mistake types of the class totals' last `period` days, each with `warmups` warm-up questions of
    // data/warmups.json (easiest first, picked by scripts/reteach-data.js), once at least `minSlips` slips of a type it
    // can name came up (fewer: one line saying so); a type that came up in fewer than `minEach` problems is not shown. The
    // types in `skip` are not one thing to reteach ("Other or unclear").
    reteach: { period: '7', top: 3, minSlips: 5, minEach: 2, warmups: 3, skip: ['other'] },
    // "I get lost here" (the owner's request of December 21, 2026; src/lost.js): every step line of a worked example card
    // is a button, and pressing it opens one small panel under that line.
    //  - on: false takes the buttons away (the card as before);
    //  - where: the places whose example cards get the buttons ('example': "See an example", 'hint': the hint ladder's
    //    example, 'door': the help door's example, 'next': "What's next?" level 4, 'learn': the Learn step of "Today's
    //    session", 'link': a teacher link's example);
    //  - parts: what the panel shows, in this order, each only when it applies: 'from' (the line before and this line, the
    //    part that changed marked), 'plain' (the move said another way, data/moves.json `plain`), 'picture' (the move on
    //    the example's own numbers), 'same' (the same move on other numbers, a short example the engine finishes);
    //  - maxTokens: a line with more terms and signs than this is not compared (no marks; the other parts still show);
    //  - same: `tries` draws of the short example before it is left out; one with more than `maxSteps` lines is left out.
    lost: { on: true, where: ['example', 'hint', 'door', 'next', 'learn', 'link'], parts: ['from', 'plain', 'picture', 'same'], maxTokens: 60,
      same: { tries: 3, maxSteps: 5 } },
    session: {
      steps: ['review', 'learn', 'practice', 'mixed', 'exit'],
      review: 2, practice: 4, interleave: 2,
      line: { max: 5, order: ['review', 'learn', 'practice', 'exit', 'done'], mixedAs: 'practice' },
      targetStatuses: ['open', 'working'],
      levels: { practice: [1, 2, 2, 3], exit: 2, mixed: 1 },
      finish: { minLines: 2 },
      plainFirst: true,
      exit: { ask: 'optional', unfinishedTries: 1, guessable: 'last',
        hide: ['hint', 'example', 'whats-next', 'whats-next-idle', 'explore', 'picture-cards', 'coach', 'find'],
        keep: ['glossary', 'read-aloud'] },
      confidence: ['very', 'kind', 'not-very'],
      related: { sameBranch: true, open: true }
    }
  };
}));
