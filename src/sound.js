/*
 * Algebra Step Checker: soft sounds made with the Web Audio API (an OscillatorNode and a GainNode per note; no files, no
 * buffers). Three cues only: 'solve' (a gentle chime), 'skill' (a warm rise for a finished skill) and 'tick' (one very
 * short soft note). There is deliberately no cue for a mistake or a flagged line: play() with any other name does
 * nothing and returns false.
 *
 *   create(opts) -> player
 *     opts.config        { volume (0..1), attackMs, cues: { solve, skill, tick } }, each cue
 *                        { notes: [Hz, ...], noteMs, gapMs, type: 'sine' | 'triangle', level (0..1, times volume) };
 *                        merged over DEFAULTS. The numbers come only from here.
 *     opts.AudioContext  the constructor (the page passes window.AudioContext or window.webkitAudioContext; tests pass a
 *                        fake). The context is made on the first play that is allowed, never before.
 *     opts.gate()        the page's switch: sound plays only when it returns true (missing: allowed)
 *     opts.isSpeaking()  true while Read aloud speaks: blocks
 *     opts.isHidden()    true while the document is hidden: blocks
 *   player.unlock()          the first student press (autoplay rules): nothing plays before it
 *   player.setMuted(bool)    the student's mute
 *   player.setClassOff(bool) the teacher's "Sounds off for everyone on this device"
 *   player.play(cue)         true when the cue was scheduled, false (and silent) when blocked or unknown
 *   player.state()           { unlocked, muted, classOff, created } plain data
 *   duration(cue, config)    a cue's length in ms (notes times noteMs plus the gaps)
 *
 * Each note: a quick attack to the peak, then a smooth exponential release to near zero that ends when the oscillator
 * stops, so it never clicks. The peak never exceeds the configured volume. Nothing is stored anywhere; a missing or
 * failing AudioContext makes every play return false and nothing throws.
 * No DOM, storage, network or console; the only clock is the audio context's own time.
 * UMD: Node require / window.StepCheckSound. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckSound = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CUES = ['solve', 'skill', 'tick'];
  var TYPES = ['sine', 'triangle'];
  var FLOOR = 0.0001;     // the release target: near zero (an exponential ramp cannot reach 0)
  var LEAD_S = 0.01;      // schedule a little ahead so nothing starts in the past

  var DEFAULTS = {
    volume: 0.12,
    attackMs: 10,
    cues: {
      // a gentle chime: two soft sine notes, 2 x 120 + 30 = 270 ms
      solve: { notes: [659.25, 880], noteMs: 120, gapMs: 30, type: 'sine', level: 1 },
      // a warm three-note rise (C, E, G): 3 x 220 + 2 x 60 = 780 ms
      skill: { notes: [523.25, 659.25, 783.99], noteMs: 220, gapMs: 60, type: 'sine', level: 1 },
      // one very short soft triangle note: 45 ms
      tick: { notes: [740], noteMs: 45, gapMs: 0, type: 'triangle', level: 0.6 }
    }
  };

  function has(o, k) { return o != null && Object.prototype.hasOwnProperty.call(o, k); }
  function num(v, fallback, lo, hi) {
    var n = typeof v === 'number' && isFinite(v) ? v : fallback;
    if (lo != null && n < lo) n = lo;
    if (hi != null && n > hi) n = hi;
    return n;
  }
  function cueConfig(base, over) {
    over = over || {};
    var notes = [], src = Object.prototype.toString.call(over.notes) === '[object Array]' ? over.notes : base.notes, i;
    for (i = 0; i < src.length; i++) if (typeof src[i] === 'number' && isFinite(src[i]) && src[i] > 0) notes.push(src[i]);
    return {
      notes: notes,
      noteMs: num(over.noteMs, base.noteMs, 1, 5000),
      gapMs: num(over.gapMs, base.gapMs, 0, 5000),
      type: TYPES.indexOf(over.type) >= 0 ? over.type : base.type,
      level: num(over.level, base.level == null ? 1 : base.level, 0, 1)
    };
  }
  function merge(config) {
    config = config || {};
    var out = { volume: num(config.volume, DEFAULTS.volume, 0, 1), attackMs: num(config.attackMs, DEFAULTS.attackMs, 1, 100), cues: {} };
    var i, c;
    for (i = 0; i < CUES.length; i++) {
      c = CUES[i];
      out.cues[c] = cueConfig(DEFAULTS.cues[c], config.cues && has(config.cues, c) ? config.cues[c] : null);
    }
    return out;
  }

  function duration(cue, config) {
    if (CUES.indexOf(cue) < 0) return 0;
    var c = merge(config).cues[cue];
    if (!c.notes.length) return 0;
    return c.notes.length * c.noteMs + (c.notes.length - 1) * c.gapMs;
  }

  // a page callback: true / false, and a callback that throws counts as `onThrow`
  function ask(fn, onMissing, onThrow) {
    if (typeof fn !== 'function') return onMissing;
    try { return fn() === true; } catch (e) { return onThrow; }
  }
  function quiet(p) { if (p && typeof p.then === 'function') p.then(null, function () {}); }

  function create(opts) {
    opts = opts || {};
    var cfg = merge(opts.config);
    var Ctor = typeof opts.AudioContext === 'function' ? opts.AudioContext : null;
    var ctx = null, broken = !Ctor;
    var unlocked = false, muted = false, classOff = false;

    function blocked() {
      if (!unlocked || muted || classOff || broken) return true;
      if (!ask(opts.gate, true, false)) return true;
      if (ask(opts.isSpeaking, false, true)) return true;
      if (ask(opts.isHidden, false, true)) return true;
      return false;
    }

    function context() {
      if (ctx) return ctx;
      try { ctx = new Ctor(); } catch (e) { ctx = null; broken = true; }
      if (ctx && (typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function' || !ctx.destination)) {
        ctx = null; broken = true;
      }
      return ctx;
    }

    function note(ac, freq, start, c, peak) {
      var len = c.noteMs / 1000;
      var attack = Math.min(cfg.attackMs / 1000, len / 3);
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = c.type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(FLOOR, start);
      gain.gain.linearRampToValueAtTime(peak, start + attack);
      gain.gain.exponentialRampToValueAtTime(FLOOR, start + len);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.onended = function () {
        try { osc.disconnect(); gain.disconnect(); } catch (e) { /* already gone */ }
      };
      osc.start(start);
      osc.stop(start + len);
    }

    function play(cue) {
      if (typeof cue !== 'string' || CUES.indexOf(cue) < 0) return false;
      if (blocked()) return false;
      var c = cfg.cues[cue];
      var peak = Math.min(cfg.volume * c.level, cfg.volume, 1);
      if (!c.notes.length || !(peak > FLOOR)) return false;
      var ac = context();
      if (!ac) return false;
      try {
        if (ac.state === 'suspended' && typeof ac.resume === 'function') quiet(ac.resume());
        var t0 = num(ac.currentTime, 0) + LEAD_S, step = (c.noteMs + c.gapMs) / 1000, i;
        for (i = 0; i < c.notes.length; i++) note(ac, c.notes[i], t0 + i * step, c, peak);
        return true;
      } catch (e) {
        return false;
      }
    }

    function unlock() {
      unlocked = true;
      if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try { quiet(ctx.resume()); } catch (e) { /* stays silent */ }
      }
    }

    return {
      unlock: unlock,
      setMuted: function (v) { muted = !!v; },
      setClassOff: function (v) { classOff = !!v; },
      play: play,
      state: function () { return { unlocked: unlocked, muted: muted, classOff: classOff, created: !!ctx }; }
    };
  }

  return { create: create, duration: duration, DEFAULTS: DEFAULTS, CUES: CUES.slice() };
}));
