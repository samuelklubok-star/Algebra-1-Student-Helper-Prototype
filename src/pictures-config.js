/*
 * Algebra Step Checker: the one config file for the visual models (src/pictures.js).
 * Every limit the pictures use lives here, so a teacher-facing change ("allow 15 tiles") is one edit.
 * Later steps add their thresholds here too: V4's fading and switching rules (when a picture fades out,
 * when a student switches between pictures and symbols) belong in this file, not in the drawing code. The explore
 * section is explore mode's (V2), the mistakes section the picture cards for mistakes (V3).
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
      // letter, whole numbers, powers up to maxPower, minTerms to maxTerms terms, no parentheses left, and at least
      // minLikeTerms terms of one kind. Never while a line needs another look.
      eligible: { minTerms: 2, maxTerms: 8, maxPower: 2, wholeNumbers: true, parentheses: false, minLikeTerms: 2 },
      offerAfterIdleSeconds: 60,     // panel closed and the sheet empty this long: one quiet line offers the pictures
      // "Tap a term with an x." with no tap: a hint after firstAfterSeconds, a hint naming one term after
      // secondAfterSeconds (owner decision 3). Text only; nothing moves on by itself. namedAfterNumberTaps: the hint
      // naming a term after this many taps on numbers at the start too (not part of owner decision 3, so null: off).
      nudge: { firstAfterSeconds: 30, secondAfterSeconds: 60, secondNamesATerm: true, namedAfterNumberTaps: null },
      // Tap targets (StepCheckPictures.targets): one per term, at least minSize px each way, padded hitPad px
      // around the tiles they cover. chipHeight is the height of the page's term chips (HTML buttons).
      targets: { minSize: 24, chipHeight: 44, hitPad: 3 },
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
      // Before the tiles move, the student guesses a number (up to maxCount) and, when the kind has both signs,
      // Positive / Negative / None left ('always': for every kind). The verdict always waits until the line with
      // the result is on the sheet: that is a rule (no total before the line), not a setting.
      predict: { ask: true, signChoice: 'when-mixed', maxCount: 30 },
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
    }
  };
}));
