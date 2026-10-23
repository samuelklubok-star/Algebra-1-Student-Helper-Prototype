/*
 * Algebra Step Checker: the one config file for the visual models (src/pictures.js).
 * Every limit the pictures use lives here, so a teacher-facing change ("allow 15 tiles") is one edit.
 * Later steps add their thresholds here too: V4's fading and switching rules (when a picture fades out,
 * when a student switches between pictures and symbols) belong in this file, not in the drawing code.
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

    // V2 explore mode (the pictures the student taps). Every value is a proposal to try in class.
    explore: {
      // Tap targets (StepCheckPictures.targets): one per term, at least minSize px each way, padded hitPad px
      // around the tiles they cover. chipHeight is the height of the page's term chips (HTML buttons).
      targets: { minSize: 24, chipHeight: 44, hitPad: 3 }
    }
  };
}));
