/*
 * Print pack (build step 6): fresh problems on paper. pick() chooses problems for a list of skills (a skill's own
 * problems, never one seen this visit when another is left, the generated pool first, shuffled by the seed the page
 * gives, kinds that need the screen left out); answer() gives a problem's final answer for the teacher's key. The page
 * (src/app.js, "Print pack") draws the sheet and prints it; the key is printed only from the teacher view. Nothing is
 * stored or sent. The numbers are the print section of src/steps-config.js. UMD (window.StepCheckPrint), plain ES5,
 * no DOM, storage, clock or network. Tested by test/printpack.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckPrint = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = { perSkill: 2, skillProblems: 6, maxSkills: 6, skipKinds: ['graph', 'classify', 'interpret', 'words'] };
  function cfg(c) {
    var o = {}, k;
    for (k in DEFAULTS) if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) o[k] = c && c[k] != null ? c[k] : DEFAULTS[k];
    return o;
  }

  // a small seeded generator (the page picks the seed), so two prints can differ and a test can repeat one
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function shuffle(list, rand) {
    var a = list.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(rand() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // a problem fits on paper: it has a worked solution and its kind needs nothing on screen (opts.kindOf reads the kind)
  function printable(p, opts, c) {
    if (!p || !p.solution || !p.solution.length) return false;
    var kind = opts && opts.kindOf ? opts.kindOf(p) : null;
    return !kind || c.skipKinds.indexOf(kind) < 0;
  }

  // [{ skill, ids }] for each skill (in the order given, at most maxSkills), n problems each: opts.n (else perSkill),
  // opts.avoid { id: true } (the problems seen this visit), opts.seed, opts.kindOf(p)
  function pick(skills, problems, opts, config) {
    var c = cfg(config), o = opts || {}, n = o.n || c.perSkill, avoid = o.avoid || {}, rand = rng(o.seed || 1);
    var out = [], used = {};
    (skills || []).slice(0, c.maxSkills).forEach(function (id) {
      var own = (problems || []).filter(function (p) { return p.skills && p.skills[0] === id && !used[p.id] && printable(p, o, c); });
      var fresh = own.filter(function (p) { return !avoid[p.id]; }), seen = own.filter(function (p) { return avoid[p.id]; });
      var pool = shuffle(fresh.filter(function (p) { return p.pool; }), rand), hand = shuffle(fresh.filter(function (p) { return !p.pool; }), rand);
      var ids = pool.concat(hand, shuffle(seen, rand)).slice(0, n).map(function (p) { used[p.id] = true; return p.id; });
      if (ids.length) out.push({ skill: id, ids: ids, seen: ids.filter(function (x) { return avoid[x]; }).length });
    });
    return out;
  }

  // the final answer: the last line of the worked solution, as written there
  function answer(p) { return p && p.solution && p.solution.length ? String(p.solution[p.solution.length - 1]) : ''; }

  return { pick: pick, answer: answer, printable: function (p, opts, config) { return printable(p, opts, cfg(config)); }, defaults: DEFAULTS };
});
