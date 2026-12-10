/*
 * Algebra Step Checker: the one config file for the friendly look: the small celebrations, the soft sounds and the
 * display settings (accent, light or dark, text size). Change the numbers here, never in src/app.js or src/sound.js.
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
    },
    // The Display panel (docs/design-system.md, "Display settings"): the header's Display button opens it on every tab.
    // Each group is a set of radio buttons in this order; `start` is what everyone gets with nothing picked (the same
    // look for every student); `plain` is the stylesheet's own look for that group, shown with no attribute on <html>
    // (teal with no data-accent, the device's light or dark with no data-theme, the browser's text size with no
    // data-text). Any other choice sets the attribute: data-accent, data-theme or data-text (src/style.css has a block
    // for each; test/look-pieces.js checks that every choice here has one). Sound on / off mirrors the header's sound
    // button (it starts on when sound.on is true). Choices last for the visit only, in memory: nothing is stored or sent.
    display: {
      accent: { choices: ['teal', 'coral', 'violet', 'blue', 'green'], start: 'teal', plain: 'teal' },
      theme: { choices: ['device', 'light', 'dark'], start: 'device', plain: 'device' },
      text: { choices: ['default', 'large', 'xl'], start: 'default', plain: 'default' }
    },
    // One way in on Practice (docs/review-2026-12-feel.md, 4.1). With `fold: true` the topic pills and the problem list
    // of "Pick a problem" sit in a native <details>: closed under "Or pick a problem myself" while today's session's card
    // shows, open otherwise, and closed again under "Pick another problem" once a problem is opened on the sheet. The
    // four ways to practice that are not a kind of problem (My own problem, Find the mistake, Which move comes first?,
    // Like terms practice) sit in a second <details>, "Other ways to practice", open while one of them is the topic.
    // `fold: false` brings back the open panel with one row of pills. Nothing is stored: open or closed lasts the visit.
    practice: { fold: true },
    // The teacher view (it shows answers) is offered only with the teacher's link, ?teacher=1 in the page's address
    // (December 2026, the owner's decision). A page whose address can't carry it (a Claude Artifact inside claude.ai)
    // has a "Teacher word" box in the footer's "For teachers" box instead: typing this word (any capitals, spaces
    // around it ignored) shows the teacher view's switch for this visit, as the link does. It keeps students from
    // finding the answers by accident; it is not a password (it is in the page for anyone who reads its code). What is
    // typed is never stored or sent. word: '' takes the box away (then only the link works).
    teachers: { word: 'lighthouse' },
    // A short keyboard, screen-reader and zoom path (Simplify review, K22). Access supports: never switched off by a
    // simpler mode. focusOnLoad: line 1 takes the focus when the page opens on an empty sheet, only on a wide screen
    // with a fine pointer, at the top frame, and never on a class page (the class notice is read first). shortWindowPx:
    // a window at most this tall (CSS px; 1366 x 768 at 150% or 200%, a phone held sideways) puts the verdict and the
    // help before a picture in the coach box. nextGuardMs: a key press on "Next problem" this soon after the page put
    // the focus there, or a key held down, is ignored, so a doubled Enter cannot skip the win.
    access: { focusOnLoad: true, shortWindowPx: 450, nextGuardMs: 400 }
  };
}));
