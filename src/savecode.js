/*
 * Algebra Step Checker: the save code (T4). A short code the student keeps, so progress on the skill tree survives
 * between visits with nothing stored anywhere: not on a server, not in the browser.
 *  - encode(snapshot) -> 'K7M2-QX4P-...'   decode(code) -> { ok, snapshot } or { ok: false, reason }
 *  - snapshot: { day: 'YYYY-MM-DD' (the day it was made), done: [skill ids], fresh: { id: 'YYYY-MM-DD' },
 *    xp, streak, freezes, abilities: [ability ids], solved, quests, again: [the done skills still to be solved once on
 *    a later day (step C2); their date in `fresh` is the day they were done] }. Nothing else fits in it: no name, no work,
 *    no answers. solved and quests (part 2, section 7: the rocket's upgrades and decorations) are counts, not history.
 * The format, as bits, then Crockford base32 (0-9 and A-Z without I, L, O, U; any case; O reads as 0, I and L as 1; dashes
 * and spaces are skipped) in groups of 4, with 2 check characters at the end. encode() writes version 2; decode() reads
 * both, so a code a student wrote down before step C2 still loads, and every skill in it is done for good.
 * Version 2 (step C2):
 *    6  format version (2)                      12  the day it was made (days since 2026-01-01)
 *    2 + 0, 9, 13 or 20  XP                      2 + 0, 3, 6 or 10  streak days        3  freeze days left
 *    (each number after 2 bits that say how long it is: the shortest length it fits in)
 *    1 + 0 or 16  abilities and launches (a flag, then one bit each, in ABILITIES order)
 *    2 + n  which skills are done, in V1 order, the shortest of: none (nothing more); their places (how many, in gamma,
 *       then 8 bits each); runs; one bit per skill (the last two as in version 1)
 *    then, only when a skill is done: 2 + n  how each done skill stands, in the same order: 0, 1 or 2 = done for good, and
 *       how fresh it is (as in version 1), 3 = still to be solved once on a later day; the shortest of: all 0 (nothing
 *       more); all 3 (nothing more); runs (2 bits and a length each); 2 bits each. Then one bit for each skill that stands
 *       at 3: 0 = it was done on the code's day, 1 = on a day before it (decode() gives the day before the code's)
 *    then the rocket's counts, problems solved and quests finished, each in Elias gamma (+1).
 * Version 1:
 *    6  format version (1)                      12  the day it was made (days since 2026-01-01)
 *   20  XP                                       10  streak days            3  freeze days left
 *   16  abilities and launches (one bit each, in ABILITIES order)
 *    then which skills are done, in V1 order: a flag, then either one bit per skill or, when shorter, runs (the
 *    first bit, then each run's length in Elias gamma)
 *    then, for the done skills in the same order, how fresh each one is: 0 = this week, 1 = last week, 2 = two weeks
 *    ago or more (the refresh glow); a flag, then 2 bits each or, when shorter, runs (2 bits and a length each);
 *    then (part 2) a flag 1 and the rocket's counts, problems solved and quests finished, each in Elias gamma (+1).
 *    A code from before part 2 has only padding there (a 0 flag or nothing), so it still reads: the counts are 0.
 * Lengths, without the dashes (test/savecode.js prints them next to version 1's, here in brackets): with nothing done 8
 * characters (20), after a first session 15 (24), with 10 skills done 25 to 28 (29), with all 141 done for good 26 (29), with
 * all 141 done at mixed times and 20 of them still to be solved again 86 (82).
 * The 2 check characters are a weighted sum of the others mod 1021, so any one mistyped character and any two
 * swapped neighbours are caught, in both versions. A new version is needed when the format changes (version 2 is
 * version 1's skill list with one more bit per done skill) or when the skill map changes (then with a skill list of its
 * own: LISTS). Old codes keep working (skills that are gone are dropped; new skills start not done).
 * UMD (window.StepCheckSaveCode). Plain ES5. No DOM, storage, clock or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckSaveCode = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var EPOCH = Date.UTC(2026, 0, 1);
  // The skill order of versions 1 and 2: data/skills.json as of T4. Never change this list; a new map adds a version with
  // a list of its own.
  var V1 = [
    'found-integer-add-sub', 'found-integer-mult-div', 'found-plot-points', 'found-inequality-graph', 'found-gcf',
    'found-fraction-add-sub', 'found-fraction-mult-div', 'found-powers', 'found-perfect-square-roots',
    'found-classify-rational', 'found-order-of-operations', 'found-evaluate-expression', 'found-write-expression',
    'found-term-meaning', 'found-combine-like-terms', 'found-distribute', 'found-distribute-negative',
    'found-one-step-equation', 'found-unit-rate', 'found-percent-of', 'found-percent-change', 'num-unit-conversion',
    'num-accuracy', 'num-simplify-sqrt', 'num-add-sub-radicals', 'num-mult-div-radicals', 'num-rationalize',
    'num-classify-sum-product', 'expr-poly-standard-form', 'expr-interpret-context', 'expr-add-sub-poly',
    'expr-mult-monomials', 'expr-power-monomial', 'expr-divide-monomials', 'expr-mono-times-poly',
    'expr-binomial-product', 'expr-square-binomial', 'expr-poly-product', 'expr-factor-gcf', 'expr-factor-trinomial',
    'expr-factor-dos', 'expr-factor-completely', 'expr-factor-structure', 'expr-exp-rewrite', 'lin-two-step',
    'lin-combine-first', 'lin-distribute', 'lin-vars-both-sides', 'lin-fractions-decimals', 'lin-special-cases',
    'lin-justify-steps', 'lin-create-equation', 'lin-ineq-two-step', 'lin-ineq-flip', 'lin-ineq-create',
    'lin-interpret-solution', 'lin-formula-rearrange', 'lin-literal-coef', 'lin-ineq-compound', 'sys-graph-solve',
    'sys-substitution', 'sys-elimination', 'sys-number-of-solutions', 'sys-create', 'sys-create-ineq',
    'sys-ineq-graph', 'sys-ineq-system-graph', 'sys-intersect-solve', 'sys-linquad-solve', 'func-is-function',
    'func-evaluate', 'func-interpret-notation', 'func-domain-range', 'func-domain-context', 'func-intercepts-sign',
    'func-increase-decrease', 'func-graph-story', 'func-avg-rate', 'func-compare', 'func-graph-abs-sqrt',
    'func-piecewise', 'func-piecewise-graph', 'func-transform-vertical', 'func-transform-horizontal',
    'func-transform-stretch', 'linf-slope-graph', 'linf-slope-points', 'linf-graph-slope-intercept',
    'linf-horizontal-vertical', 'linf-point-on-line', 'linf-graph-intercepts', 'linf-write-equation',
    'linf-interpret', 'linf-model', 'exp-linear-or-exp-table', 'exp-linear-or-exp-context', 'exp-interpret-params',
    'exp-evaluate', 'exp-write-context', 'exp-graph', 'exp-write-points', 'exp-solve-table-graph',
    'exp-compare-growth', 'seq-identify-type', 'seq-arith-term', 'seq-arith-write', 'seq-arith-find-n',
    'seq-geom-term', 'seq-geom-write', 'quad-zero-product', 'quad-factor-solve', 'quad-factor-rearrange',
    'quad-factor-gcf', 'quad-factor-a-not-1', 'quad-zeros-factors', 'quad-sqrt-solve', 'quad-sqrt-binomial',
    'quad-complete-square', 'quad-formula-rational', 'quad-formula-irrational', 'quad-discriminant',
    'quad-axis-vertex', 'quad-vertex-form-read', 'quad-vertex-form-convert', 'quad-graph-features',
    'quad-interpret-context', 'quad-create-equation', 'stat-dot-plot-histogram', 'stat-mean-median',
    'stat-five-number-iqr', 'stat-box-plot', 'stat-std-dev', 'stat-shape-center', 'stat-compare-distributions',
    'stat-two-way-table', 'stat-conditional-association', 'stat-scatter-association', 'stat-regression-line',
    'stat-interpret-slope-intercept', 'stat-correlation-r', 'stat-correlation-causation'
  ];
  var LISTS = { 1: V1, 2: V1 };
  // The abilities and launches (T5) in bit order, 16 at most: add new ones at the end only.
  var ABILITIES = ['zero-pairs', 'check-number', 'flip-group', 'balance', 'factor-finder', 'graph-glasses', 'pattern-spotter', 'formula-key',
    'launch-expressions', 'launch-linear-equations', 'launch-systems', 'launch-exponential', 'launch-quadratics', 'launch-foundations'];
  var VERSION = 2;
  // version 2's lengths for a number, picked by 2 bits in front of it
  var XP_BITS = [0, 9, 13, 20], STREAK_BITS = [0, 3, 6, 10], PLACE_BITS = 8;

  function dayNum(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - EPOCH) / 86400000) : 0;
  }
  function dayStr(n) {
    var d = new Date(EPOCH + n * 86400000);
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }
  function clamp(n, max) { n = Math.floor(+n || 0); return n < 0 ? 0 : n > max ? max : n; }

  // ---- bits
  function Writer() { this.bits = []; }
  Writer.prototype.put = function (value, n) { for (var i = n - 1; i >= 0; i--) this.bits.push((value >> i) & 1); };
  Writer.prototype.gamma = function (v) {   // v >= 1
    var n = 0, x = v;
    while (x > 1) { x >>= 1; n++; }
    this.put(0, n); this.put(v, n + 1);
  };
  // (version 2) a number in the shortest of four lengths, after 2 bits that say which
  Writer.prototype.sized = function (value, lengths) {
    var k = 0;
    while (k < 3 && value >= Math.pow(2, lengths[k])) k++;
    this.put(k, 2); this.put(value, lengths[k]);
  };
  function Reader(bits) { this.bits = bits; this.i = 0; }
  Reader.prototype.sized = function (lengths) { return this.get(lengths[this.get(2)]); };
  Reader.prototype.get = function (n) {
    var v = 0;
    for (var k = 0; k < n; k++) { if (this.i >= this.bits.length) throw new Error('short'); v = v * 2 + this.bits[this.i++]; }
    return v;
  };
  Reader.prototype.gamma = function () {
    var n = 0;
    while (this.get(1) === 0) { n++; if (n > 30) throw new Error('bad'); }
    return n ? (1 << n) + this.get(n) : 1;
  };
  function runs(values) {
    var out = [], i = 0;
    while (i < values.length) { var j = i; while (j < values.length && values[j] === values[i]) j++; out.push({ v: values[i], n: j - i }); i = j; }
    return out;
  }

  function check(vals) {
    var sum = 0;
    for (var i = 0; i < vals.length; i++) sum = (sum + (i + 1) * (vals[i] + 1)) % 1021;
    return [Math.floor(sum / 32), sum % 32];
  }

  // yes / no values as runs: the first value, then each run's length
  function bitRuns(bits) {
    var rs = runs(bits), rw = new Writer();
    rw.put(bits[0], 1);
    for (var k = 0; k < rs.length; k++) rw.gamma(rs[k].n);
    return rw.bits;
  }
  function encode(snap) {
    var list = LISTS[VERSION], w = new Writer(), today = dayNum(snap.day), i;
    var done = {}, again = {}, k;
    (snap.done || []).forEach(function (id) { done[id] = true; });
    (snap.again || []).forEach(function (id) { again[id] = true; });
    w.put(VERSION, 6);
    w.put(clamp(today, 4095), 12);
    w.sized(clamp(snap.xp, 1048575), XP_BITS);
    w.sized(clamp(snap.streak, 1023), STREAK_BITS);
    w.put(clamp(snap.freezes, 7), 3);
    var mask = 0;
    (snap.abilities || []).forEach(function (a) { var b = ABILITIES.indexOf(a); if (b >= 0) mask |= 1 << b; });
    w.put(mask ? 1 : 0, 1);
    if (mask) w.put(mask, 16);
    // which skills are done: the shortest of their places (a few skills), runs (blocks of skills) or one bit per skill
    var bits = list.map(function (id) { return done[id] ? 1 : 0; }), ids = list.filter(function (id) { return done[id]; });
    if (!ids.length) w.put(0, 2);
    else {
      var pw = new Writer(), rb = bitRuns(bits);
      pw.gamma(ids.length);
      for (i = 0; i < list.length; i++) if (bits[i]) pw.put(i, PLACE_BITS);
      var way = pw.bits.length <= rb.length && pw.bits.length <= bits.length ? 1 : rb.length < bits.length ? 2 : 3;
      w.put(way, 2);
      w.bits = w.bits.concat(way === 1 ? pw.bits : way === 2 ? rb : bits);
      // how each of them stands: done for good and how fresh, or (3) still to be solved once on a later day
      var age = function (id) { return snap.fresh && snap.fresh[id] ? today - dayNum(snap.fresh[id]) : 0; };
      var stand = ids.map(function (id) { return again[id] ? 3 : age(id) >= 14 ? 2 : age(id) >= 7 ? 1 : 0; });
      var sr = runs(stand), sw = new Writer();
      if (sr.length === 1 && (stand[0] === 0 || stand[0] === 3)) w.put(stand[0] ? 1 : 0, 2);
      else {
        for (k = 0; k < sr.length; k++) { sw.put(sr[k].v, 2); sw.gamma(sr[k].n); }
        if (sw.bits.length < stand.length * 2) { w.put(2, 2); w.bits = w.bits.concat(sw.bits); }
        else { w.put(3, 2); for (k = 0; k < stand.length; k++) w.put(stand[k], 2); }
      }
      for (k = 0; k < ids.length; k++) if (again[ids[k]]) w.put(age(ids[k]) > 0 ? 1 : 0, 1);
    }
    // the rocket's counts (part 2): each count + 1 in gamma
    w.gamma(clamp(snap.solved, 4095) + 1);
    w.gamma(clamp(snap.quests, 1023) + 1);
    while (w.bits.length % 5) w.bits.push(0);
    var vals = [];
    for (i = 0; i < w.bits.length; i += 5) vals.push(w.bits[i] * 16 + w.bits[i + 1] * 8 + w.bits[i + 2] * 4 + w.bits[i + 3] * 2 + w.bits[i + 4]);
    vals = vals.concat(check(vals));
    var s = vals.map(function (v) { return ALPHABET.charAt(v); }).join('');
    return s.replace(/(.{4})(?=.)/g, '$1-');
  }

  // the shortest code there is: 6 characters (a version 2 code with nothing in it but the day) and the 2 check characters
  var MIN = 8;
  function clean(code) {
    return String(code || '').toUpperCase().replace(/[\s\-–—_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  }
  // yes / no values written as runs, `n` of them (null: the runs do not add up to n)
  function readRuns(r, n) {
    var out = [], bit = r.get(1);
    while (out.length < n) {
      var len = r.gamma();
      if (out.length + len > n) return null;
      while (len--) out.push(bit);
      bit = 1 - bit;
    }
    return out;
  }
  // version 2, after its version number (the format is at the top of this file); null when the bits make no sense
  function read2(r, list) {
    var today = r.get(12), snap = { day: dayStr(today), xp: r.sized(XP_BITS), streak: r.sized(STREAK_BITS), freezes: r.get(3), abilities: [], done: [], fresh: {}, again: [], version: 2 }, i, k, n;
    var mask = r.get(1) ? r.get(16) : 0;
    for (i = 0; i < ABILITIES.length; i++) if (mask & (1 << i)) snap.abilities.push(ABILITIES[i]);
    var way = r.get(2), bits = null;
    if (way === 1) {
      n = r.gamma();
      if (n > list.length) return null;
      for (var last = -1; n > 0; n--) { var at = r.get(PLACE_BITS); if (at <= last || at >= list.length) return null; snap.done.push(list[at]); last = at; }
    } else if (way) {
      if (way === 2) bits = readRuns(r, list.length);
      else for (bits = []; bits.length < list.length;) bits.push(r.get(1));
      if (!bits) return null;
      snap.done = list.filter(function (id, j) { return bits[j]; });
    }
    if (snap.done.length) {
      var count = snap.done.length, stand = [], how = r.get(2);
      while (stand.length < count) {
        var v = how > 1 ? r.get(2) : how ? 3 : 0;
        n = how > 2 ? 1 : how > 1 ? r.gamma() : count;
        if (stand.length + n > count) return null;
        while (n--) stand.push(v);
      }
      for (k = 0; k < count; k++) {
        var id0 = snap.done[k];
        if (stand[k] === 3) snap.again.push(id0);
        snap.fresh[id0] = dayStr(today - (stand[k] === 3 ? r.get(1) : 7 * stand[k]));
      }
    }
    snap.solved = r.gamma() - 1; snap.quests = r.gamma() - 1;
    // what is left is only the zeros that fill the last character
    if (r.bits.length - r.i > 4) return null;
    while (r.i < r.bits.length) if (r.get(1)) return null;
    return snap;
  }
  function decode(code) {
    var s = clean(code), vals = [], i;
    if (s.length < MIN) return { ok: false, reason: s.length ? 'short' : 'empty' };
    for (i = 0; i < s.length; i++) {
      var v = ALPHABET.indexOf(s.charAt(i));
      if (v < 0) return { ok: false, reason: 'letters' };
      vals.push(v);
    }
    var body = vals.slice(0, -2), want = check(body);
    if (want[0] !== vals[vals.length - 2] || want[1] !== vals[vals.length - 1]) return { ok: false, reason: 'typo' };
    var bits = [];
    body.forEach(function (v) { for (var k = 4; k >= 0; k--) bits.push((v >> k) & 1); });
    try {
      var r = new Reader(bits), version = r.get(6), list = LISTS[version];
      if (!list) return { ok: false, reason: version > VERSION ? 'newer' : 'typo' };
      if (version === 2) { var two = read2(r, list); return two ? { ok: true, snapshot: two } : { ok: false, reason: 'typo' }; }
      var today = r.get(12), snap = { day: dayStr(today), xp: r.get(20), streak: r.get(10), freezes: r.get(3), abilities: [], done: [], fresh: {}, again: [], version: version };   // version 1: every done skill is done for good
      var mask = r.get(16);
      for (i = 0; i < ABILITIES.length; i++) if (mask & (1 << i)) snap.abilities.push(ABILITIES[i]);
      var asRuns = r.get(1), bit = asRuns ? r.get(1) : 0, got = 0, doneList = [];
      if (!asRuns) { for (i = 0; i < list.length; i++) if (r.get(1)) doneList.push(list[i]); got = list.length; }
      while (got < list.length) {
        var n = r.gamma();
        if (got + n > list.length) return { ok: false, reason: 'typo' };
        for (i = 0; i < n; i++) if (bit) doneList.push(list[got + i]);
        got += n; bit = 1 - bit;
      }
      var f = 0, freshRuns = r.get(1);
      if (!freshRuns) {
        for (i = 0; i < doneList.length; i++) {
          var v1 = r.get(2);
          if (v1 > 2) return { ok: false, reason: 'typo' };
          snap.fresh[doneList[i]] = dayStr(today - (v1 === 2 ? 14 : v1 === 1 ? 7 : 0));
        }
        f = doneList.length;
      }
      while (f < doneList.length) {
        var v2 = r.get(2), m = r.gamma();
        if (v2 > 2 || f + m > doneList.length) return { ok: false, reason: 'typo' };
        for (i = 0; i < m; i++) snap.fresh[doneList[f + i]] = dayStr(today - (v2 === 2 ? 14 : v2 === 1 ? 7 : 0));
        f += m;
      }
      snap.done = doneList;
      // the rocket's counts (part 2); a code without them (older, or padding only) reads as 0
      snap.solved = 0; snap.quests = 0;
      var tail = 0;
      try { tail = r.get(1); } catch (e0) { tail = 0; }
      if (tail) { snap.solved = r.gamma() - 1; snap.quests = r.gamma() - 1; }
      return { ok: true, snapshot: snap };
    } catch (e) {
      return { ok: false, reason: 'typo' };
    }
  }

  return { encode: encode, decode: decode, clean: clean, abilities: ABILITIES.slice(), lists: LISTS, version: VERSION, dayNum: dayNum, dayStr: dayStr };
}));
