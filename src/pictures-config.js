/*
 * Algebra Step Checker: the one config file for the visual models (src/pictures.js).
 * Every limit the pictures use lives here, so a teacher-facing change ("allow 15 tiles") is one edit.
 * Later steps add their thresholds here too, not in the drawing code. The explore section is explore mode's (V2), the
 * mistakes section the picture cards for mistakes (V3), the fading section the "Like terms practice" path and the
 * clicked section the "did it click" record (V4).
 * Scene functions take opts.config to override any part of it ({ tiles: { perTerm: 15 } }, or deeper:
 * { explore: { targets: { minSize: 30 } } }); the overrides merge into this file at every level. The tests do.
 * UMD like src/engine.js: Node require / window.StepCheckPicturesConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckPicturesConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // Width a picture is laid out for, in px, when the page doesn't pass the measured width: the inside of a
    // panel on a 390 px phone. Pictures are laid out for the width they get and never scaled down.
    width: 324,
    minWidth: 160,         // narrower than this, nothing is drawn (reason 'too-narrow')
    // the data plot under a data problem's sheet (a box plot, histogram, dot plot or scatter plot): as wide as its
    // column, at most `maxWidth` and at least `minWidth` px
    dataPlot: { maxWidth: 520, minWidth: 200 },

    // Algebra tiles (owner decision 2). Tiles are all or nothing: over any limit, no tiles are drawn, but the
    // term groups and the number line still are. No tiles either for a fraction or decimal number, a power
    // above 2, or two letters.
    tiles: {
      perTerm: 12,         // most tiles one term may own (in both states): 13x gets no tiles
      total: 30,           // most tiles in one picture (the same count in both states)
      perRow: 10,          // a term's tiles wrap in rows of 10, like a ten-frame
      groupCopies: 5,      // most copies of a group before its parentheses are opened: 3(x − 4) draws 3 copies
      unit: 22,            // side of the unit (1) tile in px; also the short side of the x tile
      xLength: 3.4,        // long side of the x tile, in units: not a whole number, so x can't be measured as "3"
      gap: 4,              // space between the tiles of one term, px
      termGap: 12,         // space between terms (and between copies of a group), px
      rowGap: 12,          // space between rows of terms, px
      hatchStep: 6,        // stripes on negative tiles: distance between the lines, px
      framePad: 7,         // space inside the frame drawn around parentheses, px
      margin: 3            // space around the picture so outlines aren't cut off, px
    },

    // Coefficient number line: one line per kind of term, a signed jump for each term in written order.
    numberLine: {
      wholeOnly: true,     // V1 draws whole numbers only (0.5x gets no number line); false draws fractions and
                           // decimals too, at their exact place, labelled the way they were written
      pad: 1,              // the range reaches 1 past 0 and past every landing on each side
      maxRange: 100,       // widest range drawn (lowest to highest tick); wider is refused ('too-far')
      steps: [             // tick step: the first one whose range fits
        { upTo: 20, step: 1 },
        { upTo: 40, step: 2 },
        { upTo: 100, step: 5 }
      ],
      // most tick labels (0 and the end always get one): with more ticks, every 2nd, 5th, 10th, 20th, 50th, ...
      // tick is labelled, the first of those that keeps to this number and leaves room between the labels
      maxLabels: 12
    },

    // Term groups: one bin per kind of term. V1 keeps one order only, the order each kind first appears in the
    // line (the engine's likes), so this is a note, not a switch yet. While a student sorts (V2 explore mode,
    // opts.sorted), a bin shows up when its first term is sorted, in the order the student sorted them.
    termGroups: {
      binOrder: 'first-appearance'
    },

    // Shapes with labels (V2): one shape per term, whatever its number (13x is still one bar), with the term
    // written under it. x² is a big square, x a long bar, a number a small square: the same shapes as the tiles.
    shapes: {
      unit: 18,            // side of the small number square, px; also the short side of the x bar
      long: 44,            // long side of the x bar and side of the x² square, px
      minSize: 44,         // smallest box for one shape with its label (its tap target), px
      pad: 6,              // space inside each shape's box, px
      gap: 12              // space between the boxes, px
    },

    // V2 explore mode, "Explore with pictures" (src/explore.js decides the flow; the engine still decides every
    // line). Every value is a proposal to try in class. null turns a timed help off.
    explore: {
      // When the button shows: a Simplify / "Combine like terms" problem (or the last correct line of one) with one
      // letter, whole numbers, powers up to maxPower, minTerms to maxTerms terms, and at least minLikeTerms terms of
      // one kind. Never while a line needs another look. parentheses: false (none left), or 'opens' (V4: parentheses
      // with +1 or −1 in front, like 7x + 8 − (4x − 4), which the panel opens first with "Open the frame"; a number in
      // front, like 3(x − 4), still keeps the button away).
      eligible: { minTerms: 2, maxTerms: 8, maxPower: 2, wholeNumbers: true, parentheses: 'opens', minLikeTerms: 2 },
      offerAfterIdleSeconds: 60,     // panel closed and the sheet empty this long: one quiet line offers the pictures
      // "Tap a term with an x." with no tap: a hint after firstAfterSeconds, a hint naming one term after
      // secondAfterSeconds (owner decision 3). Text only; nothing moves on by itself. namedAfterNumberTaps: the hint
      // naming a term after this many taps on numbers at the start too (not part of owner decision 3, so null: off).
      nudge: { firstAfterSeconds: 30, secondAfterSeconds: 60, secondNamesATerm: true, namedAfterNumberTaps: null },
      // Tap targets (StepCheckPictures.targets): one per term, at least minSize px each way, padded hitPad px
      // around the tiles they cover. chipHeight is the height of the page's term chips (HTML buttons).
      targets: { minSize: 44, chipHeight: 44, hitPad: 3 },
      // Sorting into term groups: "Sort the rest for me" shows after the student sorts this many kinds by hand. The
      // grouped line is written only when the order changes ('never': not at all); kinds in first-appearance order
      // ('written') or highest power first ('power').
      sort: { byHandBeforeSortRest: 1, writesLine: 'when-order-changes', order: 'written' },
      // Which picture comes next: the first rule for the event whose model can be drawn wins (else its fallback).
      // combine-after-sign: combining a kind after a sign miss on an earlier guess in the same problem.
      choose: [
        { on: 'start-number', model: 'shapes' }, { on: 'start-x', model: 'termGroups' },
        { on: 'sort-other-kind', model: 'shapes' }, { on: 'combine-after-sign', model: 'numberLine', fallback: 'tiles' },
        { on: 'combine', model: 'tiles', fallback: 'numberLine' },
        { on: 'guess-added', model: 'tiles' }, { on: 'guess-sign', model: 'numberLine' },
        { on: 'guess-other', model: 'numberLine' }, { on: 'guess-mixed', model: 'shapes' },
        { on: 'guess-terms', model: 'tiles' }
      ],
      // Before the tiles move, the student guesses a number (up to maxCount tiles; on the number line any whole number
      // from -maxValue to maxValue) and, when the kind has both signs,
      // Positive / Negative / None left ('always': for every kind). The verdict always waits until the line with
      // the result is on the sheet: that is a rule (no total before the line), not a setting.
      predict: { ask: true, signChoice: 'when-mixed', maxCount: 30, maxValue: 1000 },
      // Zero pairs (owner decision 4): each press takes pairsPerPress pairs and writes a NEW line ('pair'; the
      // student's lines stay as they are). 'kind-live' would instead update one line per kind. "Remove all pairs"
      // shows after the guess and removeAllAfter pairs by hand, and writes one line with the rest removed.
      zeroPairs: { pairsPerPress: 1, linePer: 'pair', removeAllAfter: 2, removeAllNeedsGuess: true },
      lastLine: 'pictures',          // the pictures may write the final line (owner decision 5); 'student' = they type it
      anotherWay: {
        order: ['tiles', 'numberLine', 'termGroups', 'shapes'],
        // stopping points where "Show another way" appears. From there it shows before a guess (only pictures that
        // put terms together: the guess follows the picture) and at the end; never while a kind is being put together.
        offerAt: ['sorted', 'kind-done', 'prereq-done'],
        highlightAfterMisses: 1
      },
      // What kind of trouble each slip counts as: telling kinds apart, what a term means, signs
      misses: {
        'start-number': 'kinds', 'sort-other-kind': 'kinds', 'pair-kinds': 'kinds', 'guess-mixed': 'kinds',
        'guess-terms': 'meaning', 'pair-same-sign': 'signs', 'guess-added': 'signs', 'guess-sign': 'signs', 'guess-other': 'signs'
      },
      // Quick checks (owner decision 8): after afterMisses slips of one kind of trouble in a problem, at most
      // maxPerProblem per problem and maxPerVisit per visit; one the student passed is not asked again. "What does
      // x² mean?" only on a problem with x². subtraction: the "a − b" items, skipping any with a number written in
      // the problem. No item may show the tile count of a kind to put together (3x when the x terms come to 3x,
      // 5 − 8 = −3 when the units come to −3): such an item is skipped, and an "a − b" item then takes a bigger b.
      // skills: the skill id each check is about (data/skills.json).
      prereq: {
        afterMisses: 2, maxPerProblem: 1, maxPerVisit: 2,
        checks: { kinds: ['meaning-x2', 'meaning-3x'], meaning: ['meaning-3x'], signs: ['integer-subtraction'] },
        subtraction: [[5, 8], [2, 6], [3, 7], [1, 4]],
        skills: { 'meaning-3x': 'found-term-meaning', 'meaning-x2': 'found-powers', 'integer-subtraction': 'found-integer-add-sub' }
      },
      // The last "why do these go together?" question (owner decision 7): multiple choice the page judges, tries
      // tries, then the reason is shown; then an optional own-words box the AI coach answers (never recorded).
      why: { format: 'choice', tries: 2, freeText: true },
      // Soft limits (owner decision 9): a kind "good place to stop" note after softProblems explore problems or
      // softMinutes minutes in the picture helper. Never a hard stop: hardStop records that choice, and true does
      // nothing (no hard stop is built).
      session: { softProblems: 3, softMinutes: 15, hardStop: false },
      // Teacher view (in the page only): a kind of trouble in persistentAfterProblems problems is marked
      // "Trouble this visit"; so are a missed quick check and a named-term hint in flagNamedTermNudgeAfter problems.
      teacher: { persistentAfterProblems: 2, flagPrereqMiss: true, flagNamedTermNudgeAfter: 2 }
    },

    // V3 pictures for mistakes: on Check, a like-terms slip on a Simplify problem opens a picture card in the coach
    // box (src/explore.js forMistake decides which picture; src/app.js shows the card). The engine still decides
    // every line: a picture never changes a line's status, and the student's own line is always drawn as written.
    mistakes: {
      // when the card shows: 'first' (the picture by itself; hint 1 waits behind "I'd like a hint"), 'with-hint'
      // (the picture and hint 1 together, for a classroom A/B), 'off' (no cards: the text hints exactly as before)
      offer: 'first',
      keepWhileEditing: true,      // the card stays (read-only, no new announcement) while the flagged line is edited
      confirmAfterFix: true,       // once the fixed line is checked ok, the student's own group opens as a "Yes"
      maxPerProblem: 3,            // most cards in one problem; after that the text ladder runs as before
      // "Show me the flip" (a minus that reached only part of a group, or was dropped: group-sign on tiles): the same
      // move on a different group with other numbers, never the student's own group before their fixed line is on
      // the sheet. shift: how far the group's numbers move for the demo, tried as +1, −1, +2, −2, +3, −3; outside:
      // how far above the first inside number the term outside the parentheses is tried, in this order; perList:
      // how many outside terms are tried per list of inside numbers; tries: most candidates the engine checks before
      // the button is left out (each must draw in both states, have numbers that are neither the student's written
      // numbers nor their kind totals, opened totals that differ, pass the leak check and be a line StepCheck.check
      // calls ok)
      demo: { enabled: true, shift: [1, 2, 3], outside: [2, 3, 1, 4, 5], perList: 2, tries: 6 },
      hintToAI: true,              // the AI coach is told what the picture already said (hints_already_given)
      numberLine: { pin: false },  // a marker at the student's own landing on the number line: not drawn in V3
      // Which picture for which slip: the first rule for the kind whose model can be drawn (and has a caption that
      // fits), else its fallback; no picture when neither fits. group-sign: a minus that reached only part of a
      // group, or was dropped; group-copies: a number outside the parentheses that reached one term; unlike-power:
      // x with x² merged, or a power raised when adding; unlike-number: a number merged into an x term; sign: a
      // sign slip inside one kind; added: the sizes added
      choose: [
        { on: 'group-sign', model: 'tiles', fallback: 'termGroups' },
        { on: 'group-copies', model: 'tiles', fallback: 'termGroups' },
        { on: 'unlike-power', model: 'shapes', fallback: 'termGroups' },
        { on: 'unlike-number', model: 'termGroups' },
        { on: 'sign', model: 'numberLine', fallback: 'tiles' },
        { on: 'added', model: 'numberLine', fallback: 'tiles' }
      ],
      // Teacher view (in the page only): "asked for a hint right after the picture" is flagged after this many cards
      teacher: { flagHintAfterPictures: 2 }
    },

    // V4 fading, the "Like terms practice" tab (src/fading.js decides the path; the engine still decides every line).
    // Each level fades the help in three stages: Watch (the pictures work a problem one line at a time), Finish (a new
    // problem with its first line done for the student, pictures on) and On your own (no pictures; a hint waits until
    // the student asks). Every move happens when the student presses "Next problem", never by itself.
    fading: {
      // the levels in order. finish: the Finish problems of the level, in order ('first-line': line 1 is done for the
      // student; 'none': nothing is). skills: data/skills.json ids, main skill first. anchors: problems to use before
      // generated ones, in order, as problem texts ("Simplify ...", "Subtract A from B"); an anchor that doesn't fit
      // the level's checks, or came up before in the visit, is skipped.
      levels: [
        // anchors: the V5 pilot problems (src/problems.js, pilot 1-10), used in this order before generated ones;
        // −2(x − 4) + 3x (pilot 8) isn't one: the path doesn't open a number times parentheses yet
        { id: 'like-x', template: 'like-x', finish: ['first-line'], skills: ['found-combine-like-terms'],
          anchors: ['Simplify 6x + 3 + 2x + 5', 'Combine like terms in 4x + 1 + 3x + 6', 'Simplify 5x − 7 − 8x + 2', 'Simplify −3x + 4 + x − 9'] },
        { id: 'like-x2', template: 'like-x2', finish: ['first-line'], skills: ['expr-poly-standard-form', 'found-combine-like-terms'],
          anchors: ['Simplify 2x² + 5x − x² − 3x + 1'] },
        { id: 'minus-group', template: 'minus-group', finish: ['first-line', 'none'], skills: ['found-distribute-negative', 'found-combine-like-terms'],
          anchors: ['Simplify 9x − (4x − 6)', 'Simplify 3 − (2x + 5) + 6x'] },
        { id: 'poly-sub', template: 'poly-sub', finish: ['first-line', 'none'], skills: ['expr-add-sub-poly'],
          anchors: ['Simplify (5x² − 2x + 3) − (2x² + 4x − 1)', 'Subtract (x² − 3x + 4) from (5x² + x − 2)'] }
      ],
      afterLast: 'mixed',            // after the last level: 'mixed' (On your own problems from every level) or 'stay'
      // How problems are made. Each term: p (power: 0 number, 1 x, 2 x²), c (the smallest and largest size), sign
      // ('+' always positive; left out: either sign, from the seed). first: the terms before; firstParens: first is
      // written in parentheses; minus: the terms of a group with a minus in front, after first. A problem is kept only
      // when every planned line checks ok, its pictures draw, no kind adds up to 0, every kind has 2 or more terms,
      // at least minNegative terms are negative, and it repeats no problem, answer or worked number of this visit.
      templates: {
        'like-x': { first: [{ p: 1, c: [2, 9], sign: '+' }, { p: 0, c: [1, 6] }, { p: 1, c: [1, 6] }, { p: 0, c: [1, 6] }], minNegative: 1 },
        'like-x2': { first: [{ p: 1, c: [1, 5], sign: '+' }, { p: 0, c: [1, 5] }, { p: 2, c: [1, 3], sign: '+' }, { p: 1, c: [1, 4] }, { p: 2, c: [1, 3] }, { p: 0, c: [1, 5] }], minNegative: 1 },
        'minus-group': { first: [{ p: 1, c: [3, 9], sign: '+' }, { p: 0, c: [1, 6] }], minus: [{ p: 1, c: [1, 6], sign: '+' }, { p: 0, c: [1, 6] }], minNegative: 0 },
        'poly-sub': { first: [{ p: 2, c: [2, 5], sign: '+' }, { p: 1, c: [1, 5] }, { p: 0, c: [1, 6] }], firstParens: true,
          minus: [{ p: 2, c: [1, 3], sign: '+' }, { p: 1, c: [1, 4] }, { p: 0, c: [1, 5] }], minNegative: 0 }
      },
      tries: 60,                     // most candidates tried for one problem before the level's anchors and earlier rules relax
      // Watch: the lines the pictures write, in this order: open the parentheses (one line), put each kind together
      // (one line, kinds highest power first: 'power', or 'written'), then one line per kind (zero pairs, then join).
      // models: the pictures tried for a kind's line, first that draws.
      worked: { groupLine: true, groupOrder: 'power', models: ['tiles', 'numberLine', 'termGroups'] },
      // Finish: up when finished with no hint asked and no line written by the pictures; again (a new Finish problem
      // like it, at most `again` times per level) when finished with hints or with the pictures' lines, then the level's
      // next Finish problem; back to Watch when the hint ladder reached backHintLevel or backFlaggedChecks
      // checks flagged a line. Pictures and the picture cards for mistakes are on.
      partial: { again: 1, backHintLevel: 3, backFlaggedChecks: 3, pictures: true, cards: true },
      // On your own: up a level after upWithoutHelp problems finished with no help; back to Finish when a hint was
      // asked (backOnHint), backFlaggedChecks checks flagged a line, or the problem was left unfinished. No pictures,
      // no picture cards. hintWaits is still in the setProblem effect, but the page no longer reads it:
      // hint 1 waits behind "I'd like a hint" on every topic.
      fresh: { upWithoutHelp: 1, backOnHint: true, backFlaggedChecks: 3, backOnLeave: true, pictures: false, cards: false, hintWaits: true },
      // after afterMovesBack moves back at one level, one quick check (explore.prereq items) about that level's
      // trouble; checks: which explore.prereq family each level asks about
      prereq: { afterMovesBack: 2, checks: { 'like-x': 'signs', 'like-x2': 'kinds', 'minus-group': 'signs', 'poly-sub': 'kinds' } }
    },

    // V4 "did it click" record (src/clicked.js; English rows in the teacher view, in this page's memory only, never
    // stored or sent). It clicked this visit when all three parts hold: need different problems finished without
    // help, of at least varied.distinctShapes kinds (and every kind in mustInclude); the why question right on the
    // first try ('right-first-try', or 'right' for any right answer); and the later-day check, which the app never does
    // (it does not remember students between visits): the teacher does it on paper, from the hand-off card's "Recheck on
    // paper another day" list (Algebra 1 plan, Part 2, item 1; laterDay 'not-yet' below says the app's part is never done).
    // Small steps, part 1, section 3: the visual hints (src/visuals.js). Each picture's limits; over a limit the picture
    // is refused with a reason (and "What's next?" says so, or the coach box shows no picture).
    visuals: {
      maxWidth: 520,                                   // widest a visual is laid out for (a wide panel gets margins)
      balance: { maxChips: 8 },                        // most chips on one pan (one per term as written)
      area: { maxCells: 16 },                          // most boxes in an area model (rows × columns)
      tape: { maxCopies: 6 },                          // most boxes of x on the top bar (the coefficient)
      tableGraph: { maxPoints: 6, rows: 4, minSpan: 4 },   // points a line may name; rows of a rule's blank table; the grid's smallest span
      // feel review 2.4: a plotting worked example's points on a grid (most points, the largest coordinate, the grid's
      // smallest span, the widest square and the tallest grid in px)
      plotExample: { maxPoints: 3, maxCoord: 9, minSpan: 7, cell: 44, maxHeight: 266 },
      parabola: { samples: 48, span: 3 },              // points on the curve; how far past the vertex the sketch reaches
      dataPlot: { maxValues: 40, maxTicks: 25 },       // most values and most tick marks on the dot plot
      // the December 2026 review, proposal 2.5: the pictures for the units that had none (src/visuals.js)
      twoTables: { rows: 3 },                          // blank rows in each equation's table (a system)
      timesChain: { maxSteps: 4, steps: 3 },           // most arrows drawn one per step of a whole-number exponent; arrows before "…" otherwise
      fractionStrips: { maxParts: 12 },                // most equal parts in one fraction strip (the bottom number)
      percentBar: { maxTimes: 3 },                     // the largest part of the whole drawn (3 = 300%)
      numberCards: { maxCards: 12 },                   // most number cards the student can put in order
      // Part 4, item 13: the plot a data problem names (src/visuals.js dataScene): most values; a histogram's most
      // intervals, its plot height and most count ticks; the box plot's box height and most ticks; the scatter plot's
      // most points, its plot height and most ticks per axis
      dataPlots: { maxValues: 40, histogram: { maxBins: 10, height: 120, maxTicks: 6 }, box: { height: 34, maxTicks: 12 }, scatter: { maxPoints: 30, height: 170, maxTicks: 8 } },
      // a picture of a data problem's own data that would show the value asked waits until the math engine finds the
      // work complete (rule 2; the owner's decision on the December 2026 review's items 9 and 10). By plot, the asks
      // (StepCheck's P.data.asks) it would show: a dot plot lays the data out in order, so the middle dot, the ends, the
      // quartiles, the tallest stack and the dots past a number can be read off it (the mean and the standard deviation
      // still have to be worked out, so it shows for those); a histogram's bars are the counts; a box plot's box and
      // whiskers are the five numbers; a scatter plot's points lean the way r and the association go. The dot plot
      // pictures of "What's next?" and the coach box (dataPlot) follow `dot`, the table and grid of points (tableGraph)
      // follow `scatter`. A plot that waits says so under the problem (dp-wait- keys); a box plot or histogram that waits
      // gets the dot plot in its place only when the dot plot itself shows for that ask.
      dataWaits: {
        dot: ['median', 'q1', 'q3', 'iqr', 'min', 'max', 'range', 'mode', 'count'],
        histogram: ['count'],
        box: ['min', 'q1', 'median', 'q3', 'max', 'iqr', 'range'],
        scatter: ['r', 'association']
      },
      // Algebra 1 plan, item 1: the pictures for a named slip instead of its home skill's (src/app.js vzAttach), by
      // mistake id; [] means no picture. inverse-inside-side (a term taken away inside one side): its home skill
      // lin-combine-first maps to the balance, whose "both pans" caption would push the very confusion, and termGroups
      // draws expressions only (src/pictures.js refuses an equation with not-an-expression), so the Part 2 contrast
      // scene (one pan only: your line tips it; same pan: putting them together keeps it level), or nothing when it
      // refuses (a minus, a solution that isn't positive).
      // zero-product, forgot-plus-minus and inequality-flip: their home skills map to the area model and the balance,
      // pictures of another move (multiplying out, "do the same to both pans") that say nothing about the slip, so none.
      // Step Q3 (help-1, decision b): combine-numbers (one side's plain numbers put together to another total): its home
      // skill's balance shows "do the same to both pans", which says nothing about adding signed numbers inside one pan,
      // so none: the hint ladder only.
      byMistake: { 'inverse-inside-side': ['contrast'], 'zero-product': [], 'forgot-plus-minus': [], 'inequality-flip': [], 'combine-numbers': [] },
      // Step Q3 (help-3b): in the coach box these pictures are never drawn from a line with a negative term (a minus in
      // front of a term or a group): a level balance with −4, −2x and −6 chips shows weights that are not there. Such a
      // slip gets the hint ladder only. "What's next?" level 3 keeps its own rules.
      coachNoNegative: ['balance'],
      // core mode (resolved K18): in the coach box, with the feature `balance-auto` off, the models in coachLast are tried
      // only after every other picture of the slip refused (the balance last, not never); the contrast keeps its own rules
      coachLast: ['balance'],
      // Algebra 1 plan, Part 2, item 4: the "same pan vs both pans" balance (src/visuals.js contrast). It shows by
      // itself autoShowPerVisit times a visit in the coach box, then waits behind "Show me the balance". positiveOnly:
      // only equations with plus signs and a positive solution (the balance breaks with negatives). minFrame: the
      // narrowest frame drawn next to another (narrower, the frames stack); gap between frames. examples: the problem
      // each skill's node panel draws in both modes (same pan and both pans).
      contrast: { autoShowPerVisit: 2, positiveOnly: true, minFrame: 230, gap: 16,
        examples: { 'lin-combine-first': 'Solve 3x + 5x + 4 = 20', 'lin-vars-both-sides': 'Solve 4x + 10 = 2x + 16' } },
      // feel review (December 2026), proposal 3.2: "See what you found", ONE picture of the answer in its home after the
      // math engine finds the work finished (src/visuals.js found(), drawn by src/app.js foundFigure in the sparkle's
      // place). on: false brings back the sparkle alone. kinds: which pictures, tried in this order (balance: the level
      // scale with the letter alone; cross: two lines crossing at the point found; roots: the curve meeting the x axis at
      // each solution; median: the dot plot with a line at the median). span: the smallest grid span around the point or
      // the roots; maxSquares: the widest grid drawn (wider: no picture); maxHeight: the tallest grid, in pixels.
      found: { on: true, kinds: ['balance', 'cross', 'roots', 'median'], span: 8, maxSquares: 24, maxHeight: 240 }
    },

    // Part 4, item 15b (extension 6): the grid on the page under the sheet for a graph problem (src/visuals.js gridFrame,
    // gridScene, givenScenes; src/app.js "the grid on the page"). tools: which tool set each graph mode gets (a mode not
    // listed has no grid: read, compare and choose only draw the graph the problem gives). The window and the size of a
    // square come only from what the problem states (src/visuals.js gridGiven): its given points, its table, a domain's
    // or a piece's ends, a start point, a number line that is already solved, the y-intercept of "y = mx + b", and how
    // far the given graph can reach by its coefficients (around: how far from a turn, a start or a break a point may
    // be; crossReach: how far apart two graphs that are not lines or parabolas are searched for a crossing, the engine's
    // own range). Never from a value the student has to find (a crossing, a vertex, a zero, a landing point, a solved
    // number): test/visuals.js takes those out of each problem, or moves them, and gets the same grid. A bound from the
    // coefficients can still tell roughly how far the graph goes, to the nearest `round` squares, never a value itself,
    // and no edge sits a fixed number of squares past one. Each edge is rounded outward to a
    // multiple of `round` squares with at least `slack` squares of room past those numbers, and at least minHalf squares
    // each side of 0 when that fits in maxCells squares (so a small problem gets the same −10 to 10 grid). One square
    // is the first of steps whose whole squares keep the spacing of the stated numbers (and of the given graph's values
    // at whole x) within maxCells squares, then within maxCellsExact; then the first whose half squares keep it; then
    // the first that fits. Every grid takes half squares (Shift with an arrow moves half a square; a tap within halfTap
    // squares of a half lands on the half), so a half in the answer changes nothing the student sees or hears.
    // A square is at least minCell px tall, the grid at most maxHeight px tall (taller: the squares get shorter). A tick
    // label at most every labelGapX / labelGapY px. The student's own grid and number line (not a given picture): a square,
    // or the room between two marks, is at least minSquare px each way (proposal 2.3 of docs/review-2026-12-feel.md: about
    // the size of a fingertip), so on a phone the grid is wider than the screen and the page lets the student slide it
    // sideways; the window stays the same, only the pixels change. Its two axes then count by the same number of squares
    // when a square is the same number across and up. maxPoints: the most points the student places at once (line and
    // ineq keep the last two, numline one). typedMax: the most points typed on a line that the grid draws as the
    // student's own (review December 2026, 2.2). samples: points per curve of a given graph. given: the picture of a read,
    // compare or choose problem (maxCells squares at most each way; optionWidth for each graph to choose from; labelX /
    // labelY: the least px between two numbers of its axes, every line numbered; stretch: how much wider than tall a
    // square may get for the x axis's numbers).
    grid: {
      tools: { plot: 'points', move: 'points', cross: 'points', line: 'line', numline: 'numline', ineq: 'ineq', curve: 'curve' },
      steps: [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000],
      maxCells: 30, maxCellsExact: 60, minHalf: 10, slack: 3, round: 5, around: 4, crossReach: 20, halfTap: 0.2,
      minCell: 9, minSquare: 24, maxHeight: 460, labelGapX: 26, labelGapY: 18,
      maxPoints: 8, samples: 200, typedMax: 12,
      numline: { height: 78 },
      given: { maxCells: 20, optionWidth: 230, labelX: 16, labelY: 13, stretch: 1.7 }
    },

    clicked: {
      // which problems count: Simplify with one letter, whole numbers and powers up to maxPower
      scope: { maxPower: 2 },
      need: 3,
      varied: { distinctShapes: 2, mustInclude: [] },
      // what counts as help (a problem with any of them is "finished with help"): the hints (built-in or AI), a picture
      // card and its flip, the explore panel opened, a line the pictures wrote, sample work loaded, a Watch or Finish
      // problem, and a worked example seen on the problem through "See an example" ('example') or "What's next?" level 4
      // ('next-4'), as on the tree (progress.done.help in src/tree-config.js). 'flagged' (a line the engine flagged that
      // the student fixed alone) is not in the list: allowed.
      helpKinds: ['hint-1', 'hint-2', 'hint-3', 'example', 'next-4', 'card', 'card-demo', 'explore', 'pictures-wrote', 'sample', 'worked', 'partial'],
      sameProblemAfterHelp: 'not',   // a problem seen worked or done with help this visit doesn't count when done again
      // the why question after the first finish without help (when the visit has none that counts yet): at most
      // maxAsks times per visit, with a Skip button, tries tries
      explanation: { counts: 'right-first-try', ask: true, maxAsks: 2, tries: 2, skip: true },
      // the kinds of problem (from StepCheck.terms of the problem) and the skill ids a typed problem of each kind is
      // about (a practice problem uses its own skills)
      shapeSkills: {
        flat: ['found-combine-like-terms'],
        'flat-x2': ['expr-poly-standard-form'],
        'times-group': ['found-distribute', 'found-combine-like-terms'],
        'negative-times-group': ['found-distribute-negative', 'found-combine-like-terms'],
        'minus-group': ['found-distribute-negative', 'found-combine-like-terms']
      },
      laterDay: 'not-yet'
    }
  };
}));
