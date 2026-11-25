/*
 * Algebra Step Checker: the one config file for the friendly look: the small celebrations, the soft sounds and (later)
 * the display settings. Change the numbers here, never in src/app.js or src/sound.js.
 * UMD like src/engine.js: Node require / window.StepCheckLookConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckLookConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // Celebrations (docs/design-system.md, "Celebrations and sound"). A solve (the engine says the work is finished, on
    // the student's own Check) gets a quick check-and-sparkle on the finished line and one kind line; a solve with help
    // gets the gentler version. A skill that becomes done by the student's work gets the bigger moment, once per skill
    // per visit. `on: false` turns both off (the words of the verdict stay).
    // solveMs / skillMs: how long each one moves, in ms. They are the --dur-solve and --dur-skill tokens of
    // src/style.css (test/look-pieces.js checks the two agree): at most 600 ms and 1500 ms. Under reduced motion and in
    // forced colors nothing moves: a still badge and the same words.
    celebrate: { on: true, solveMs: 600, skillMs: 1400 },
    // Soft sounds (src/sound.js). On by default; the header's button mutes them for the visit, the tutor view's switch
    // for everyone on this device (memory only). Nothing plays before the student's first press, while Read aloud
    // speaks, or while the page is hidden. Three cues only, never one for a flagged line or any mistake:
    //   solve  a gentle chime when work is finished
    //   skill  a warm rise when a skill is finished (it takes the place of the solve chime for that moment)
    //   tick   one very short soft note when a check-up card or a review question is answered
    // Each cue: notes in Hz, noteMs per note, gapMs between notes, type 'sine' | 'triangle', level (0..1, times volume).
    sound: {
      on: true,
      volume: 0.12,
      attackMs: 10,
      cues: {
        solve: { notes: [659.25, 880], noteMs: 120, gapMs: 30, type: 'sine', level: 1 },
        skill: { notes: [523.25, 659.25, 783.99], noteMs: 220, gapMs: 60, type: 'sine', level: 1 },
        tick: { notes: [740], noteMs: 45, gapMs: 0, type: 'triangle', level: 0.6 }
      }
    }
  };
}));
