/*
 * Print pack (build step 6): fresh problems on paper. pick() chooses problems for a list of skills (a skill's own
 * problems, never one seen this visit when another is left, the generated pool first, shuffled by the seed the page
 * gives, kinds that need the screen left out); answer() gives a problem's final answer for the teacher's key. The page
 * (src/app.js, "Print pack") draws the sheet and prints it; the key is printed only from the teacher view. Nothing is
 * stored or sent. The numbers are the print section of src/steps-config.js. UMD (window.StepCheckPrint), plain ES5,
 * no DOM, storage, clock or network. Tested by test/printpack.js.
 *
 * Ideas step 3, two more sheets:
 *   exitPick(skills, problems, opts, config) -> [{ skill, id }]: the exit ticket. At most exit.problems problems, one
 *     skill after another (the first exit.maxSkills skills given), each a printable problem of that main skill that fits
 *     on half a page (its words at most exit.maxChars characters, its worked solution at most exit.maxLines lines) and
 *     is fresh: never one in opts.avoid, never one twice. opts: { avoid, seed, kindOf } as for pick().
 *   findPick(skills, F, opts, config) -> [{ id, skill, choices }]: the "Find the mistake" worksheet. F is src/find.js
 *     (window.StepCheckFind): only items its item() offers, never a problem in opts.avoid, never one twice; up to
 *     find.items items, one skill after another (the skills given first; only while they give fewer than find.minItems,
 *     the skills directly under them, find.under links deep, from opts.prereqs(id)); choices are F.choices() for the
 *     item (the planted mistake and two fair others, in a seeded order). opts: { avoid, seed, prereqs, findOpts (passed
 *     to F.pick, e.g. { es } so the Spanish labels pass the leak guard too) }. The item itself (its lines, the slip and
 *     the corrected line, for the teacher's key only) is F.pick's; the page gets it again with F.item(problem).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckPrint = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = { perSkill: 2, skillProblems: 6, maxSkills: 6, skipKinds: ['graph', 'classify', 'interpret', 'words'],
    exit: { problems: 3, maxSkills: 3, maxChars: 140, maxLines: 6 }, find: { items: 4, minItems: 3, under: 1 } };
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function cfg(c) {
    var o = {}, k, j;
    for (k in DEFAULTS) {
      if (!own(DEFAULTS, k)) continue;
      var d = DEFAULTS[k], v = c && c[k] != null ? c[k] : d;
      if (d && typeof d === 'object' && !(d instanceof Array)) {   // a nested section: each number on its own
        o[k] = {};
        for (j in d) if (own(d, j)) o[k][j] = v && v[j] != null ? v[j] : d[j];
      } else o[k] = v;
    }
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

  // each id once, in the order given
  function uniq(list) {
    var out = [], seen = {};
    (list || []).forEach(function (x) { if (typeof x === 'string' && !own(seen, x)) { seen[x] = true; out.push(x); } });
    return out;
  }
  // one from each list in turn (the first of each list, then the second ...), up to n
  function turns(lists, n) {
    var out = [], i, k;
    for (k = 0; out.length < n; k++) {
      var any = false;
      for (i = 0; i < lists.length && out.length < n; i++) if (k < lists[i].length) { out.push(lists[i][k]); any = true; }
      if (!any) break;
    }
    return out;
  }

  // ---- the exit ticket: a problem fits on half a page (two copies on one sheet, to cut)
  function fitsHalf(p, e) {
    var words = p.story ? String(p.story) : String(p.text || '');
    return words.length <= e.maxChars && p.solution.length <= e.maxLines;
  }
  function exitPick(skills, problems, opts, config) {
    var c = cfg(config), e = c.exit, o = opts || {}, avoid = o.avoid || {}, rand = rng(o.seed || 1);
    var lists = uniq(skills).slice(0, e.maxSkills).map(function (id) {
      var mine = (problems || []).filter(function (p) {
        return p.skills && p.skills[0] === id && !avoid[p.id] && printable(p, o, c) && fitsHalf(p, e);
      });
      // the generated pool first, as on the other sheets
      return shuffle(mine.filter(function (p) { return p.pool; }), rand).concat(shuffle(mine.filter(function (p) { return !p.pool; }), rand))
        .map(function (p) { return { skill: id, id: p.id }; });
    });
    return turns(lists, e.problems);
  }

  // ---- the "Find the mistake" worksheet: items from src/find.js, offered and fair (F.item, F.choices)
  function findPick(skills, F, opts, config) {
    var c = cfg(config), f = c.find, o = opts || {}, avoid = o.avoid || {}, seed = o.seed || 1, out = [], used = {}, listed = {}, depth;
    if (!F || typeof F.pick !== 'function') return out;
    function fill(tier, upTo) {
      var active = tier.slice();
      while (out.length < upTo && active.length) {
        var next = [];
        for (var i = 0; i < active.length && out.length < upTo; i++) {
          var ex = {}, k, it = null, fo = {};
          for (k in avoid) if (own(avoid, k) && avoid[k]) ex[k] = true;
          for (k in used) if (own(used, k)) ex[k] = true;
          for (k in (o.findOpts || {})) if (own(o.findOpts, k)) fo[k] = o.findOpts[k];
          fo.exclude = ex;
          try { it = F.pick(active[i], 'print|' + seed, fo); } catch (err) { it = null; }
          if (!it || !it.ok || used[it.id] || avoid[it.id]) continue;   // this skill has no other item left
          used[it.id] = true;
          out.push({ id: it.id, skill: it.skill, choices: F.choices(it, 'print|' + seed) });
          next.push(active[i]);
        }
        active = next;   // the next turn: the skills that still gave one
      }
    }
    var tier = uniq(skills);
    tier.forEach(function (id) { listed[id] = true; });
    fill(tier, f.items);
    for (depth = 1; depth <= f.under && out.length < f.minItems && typeof o.prereqs === 'function'; depth++) {
      var below = [];
      tier.forEach(function (id) {
        uniq(o.prereqs(id)).forEach(function (q) { if (!listed[q]) { listed[q] = true; below.push(q); } });
      });
      if (!below.length) break;
      fill(below, f.items);
      tier = below;
    }
    return out;
  }

  return { pick: pick, answer: answer, exitPick: exitPick, findPick: findPick, fitsHalf: function (p, config) { return fitsHalf(p, cfg(config).exit); },
    printable: function (p, opts, config) { return printable(p, opts, cfg(config)); }, defaults: DEFAULTS };
});
