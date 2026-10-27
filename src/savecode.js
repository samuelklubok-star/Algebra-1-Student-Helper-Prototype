/*
 * Algebra Step Checker: the save code (T4). A short code the student keeps, so progress on the skill tree survives
 * between visits with nothing stored anywhere: not on a server, not in the browser.
 *  - encode(snapshot) -> 'K7M2-QX4P-...'   decode(code) -> { ok, snapshot } or { ok: false, reason }
 *  - snapshot: { day: 'YYYY-MM-DD' (the day it was made), done: [skill ids], fresh: { id: 'YYYY-MM-DD' },
 *    xp, streak, freezes, abilities: [ability ids], solved, quests }. Nothing else fits in it: no name, no work, no
 *    answers. solved and quests (part 2, section 7: the rocket's upgrades and decorations) are counts, not history.
 * The format (version 1), as bits, then Crockford base32 (0-9 and A-Z without I, L, O, U; any case; O reads as 0,
 * I and L as 1; dashes and spaces are skipped) in groups of 4, with 2 check characters at the end:
 *    6  format version (1)                      12  the day it was made (days since 2026-01-01)
 *   20  XP                                       10  streak days            3  freeze days left
 *   16  abilities and launches (one bit each, in ABILITIES order)
 *    then which skills are done, in V1 order: a flag, then either one bit per skill or, when shorter, runs (the
 *    first bit, then each run's length in Elias gamma)
 *    then, for the done skills in the same order, how fresh each one is: 0 = this week, 1 = last week, 2 = two weeks
 *    ago or more (the refresh glow); a flag, then 2 bits each or, when shorter, runs (2 bits and a length each);
 *    then (part 2) a flag 1 and the rocket's counts, problems solved and quests finished, each in Elias gamma (+1).
 *    A code from before part 2 has only padding there (a 0 flag or nothing), so it still reads: the counts are 0.
 * Lengths: a new student's code is 19 characters, a typical one after the check-up about 40, the longest 70.
 * The 2 check characters are a weighted sum of the others mod 1021, so any one mistyped character and any two
 * swapped neighbours are caught. A new skill map gets a new version with its own skill list: old codes keep working
 * (skills that are gone are dropped; new skills start not done).
 * UMD (window.StepCheckSaveCode). Plain ES5. No DOM, storage, clock or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckSaveCode = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var EPOCH = Date.UTC(2026, 0, 1);
  // Version 1's skill order: data/skills.json as of T4. Never change this list; a new map adds version 2.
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
  var LISTS = { 1: V1 };
  // The abilities and launches (T5) in bit order, 16 at most: add new ones at the end only.
  var ABILITIES = ['zero-pairs', 'check-number', 'flip-group', 'balance', 'factor-finder', 'graph-glasses', 'pattern-spotter', 'formula-key',
    'launch-expressions', 'launch-linear-equations', 'launch-systems', 'launch-exponential', 'launch-quadratics', 'launch-foundations'];
  var VERSION = 1;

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
  function Reader(bits) { this.bits = bits; this.i = 0; }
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

  function encode(snap) {
    var list = LISTS[VERSION], w = new Writer(), today = dayNum(snap.day), i;
    var done = {}, k;
    (snap.done || []).forEach(function (id) { done[id] = true; });
    w.put(VERSION, 6);
    w.put(clamp(today, 4095), 12);
    w.put(clamp(snap.xp, 1048575), 20);
    w.put(clamp(snap.streak, 1023), 10);
    w.put(clamp(snap.freezes, 7), 3);
    var mask = 0;
    (snap.abilities || []).forEach(function (a) { var b = ABILITIES.indexOf(a); if (b >= 0) mask |= 1 << b; });
    w.put(mask, 16);
    var bits = list.map(function (id) { return done[id] ? 1 : 0; }), rs = runs(bits), rw = new Writer();
    rw.put(bits[0], 1);
    for (k = 0; k < rs.length; k++) rw.gamma(rs[k].n);
    // the shorter of the two: runs (good when done skills come in blocks) or one bit per skill
    if (rw.bits.length < list.length) { w.put(1, 1); w.bits = w.bits.concat(rw.bits); }
    else { w.put(0, 1); w.bits = w.bits.concat(bits); }
    var fresh = [];
    for (i = 0; i < list.length; i++) {
      if (!done[list[i]]) continue;
      var f = snap.fresh && snap.fresh[list[i]] ? today - dayNum(snap.fresh[list[i]]) : 0;
      fresh.push(f >= 14 ? 2 : f >= 7 ? 1 : 0);
    }
    var fr = runs(fresh), fw = new Writer();
    for (k = 0; k < fr.length; k++) { fw.put(fr[k].v, 2); fw.gamma(fr[k].n); }
    if (fw.bits.length < fresh.length * 2) { w.put(1, 1); w.bits = w.bits.concat(fw.bits); }
    else { w.put(0, 1); for (k = 0; k < fresh.length; k++) w.put(fresh[k], 2); }
    // the rocket's counts (part 2): a flag, then each count + 1 in gamma
    w.put(1, 1);
    w.gamma(clamp(snap.solved, 4095) + 1);
    w.gamma(clamp(snap.quests, 1023) + 1);
    while (w.bits.length % 5) w.bits.push(0);
    var vals = [];
    for (i = 0; i < w.bits.length; i += 5) vals.push(w.bits[i] * 16 + w.bits[i + 1] * 8 + w.bits[i + 2] * 4 + w.bits[i + 3] * 2 + w.bits[i + 4]);
    vals = vals.concat(check(vals));
    var s = vals.map(function (v) { return ALPHABET.charAt(v); }).join('');
    return s.replace(/(.{4})(?=.)/g, '$1-');
  }

  function clean(code) {
    return String(code || '').toUpperCase().replace(/[\s\-–—_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  }
  function decode(code) {
    var s = clean(code), vals = [], i;
    if (s.length < 10) return { ok: false, reason: s.length ? 'short' : 'empty' };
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
      var today = r.get(12), snap = { day: dayStr(today), xp: r.get(20), streak: r.get(10), freezes: r.get(3), abilities: [], done: [], fresh: {}, version: version };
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
