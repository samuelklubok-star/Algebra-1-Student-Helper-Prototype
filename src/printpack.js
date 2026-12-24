/*
 * Print pack (build step 6): fresh problems on paper. pick() chooses problems for a list of skills (a skill's own
 * problems, never one seen this visit when another is left, one already printed only after the fresh ones, the
 * generated pool first, shuffled by the seed the page gives, kinds that need the screen left out); answer() gives a
 * problem's final answer for the teacher's key. The page (src/app.js, "Print pack") draws the sheet and prints it; the
 * key is printed only from the teacher view. Nothing is stored or sent. The numbers are the print section of
 * src/steps-config.js. UMD (window.StepCheckPrint), plain ES5, no DOM, storage, clock or network. Tested by
 * test/printpack.js.
 *
 * Ideas step 3, two more sheets:
 *   exitPick(skills, problems, opts, config) -> [{ skill, id }]: the exit ticket. At most exit.problems problems, one
 *     skill after another (the first exit.maxSkills skills given that have a problem to print), each a printable problem
 *     of that main skill that fits on half a page (its words at most exit.maxChars characters, its worked solution at
 *     most exit.maxLines lines) and is fresh: never one in opts.avoid, never one twice, one in opts.later (already on a
 *     sheet this visit) only when no other is left, the oldest sheet's first. opts: { avoid, later, seed, kindOf } as for pick().
 *   findPick(skills, F, opts, config) -> [{ id, skill, choices }]: the "Find the mistake" worksheet. F is src/find.js
 *     (window.StepCheckFind): only items its item() offers whose problem's kind is not in skipKinds (opts.kindOf(item)),
 *     never a problem in opts.avoid, never one twice; up to find.items items, one skill after another (the skills given
 *     first; only while they give fewer than find.minItems, the skills directly under them, find.under links deep, from
 *     opts.prereqs(id)); an item in opts.later only to fill a sheet that would have fewer than find.minItems; choices
 *     are F.choices() for the item (the planted mistake and two fair others, in a seeded order). opts: { avoid, later,
 *     seed, kindOf, prereqs, findOpts (passed to F.pick, e.g. { es } so the Spanish labels pass the leak guard too) }.
 *     The item itself (its lines, the slip and the corrected line, for the teacher's key only) is F.pick's; the page
 *     gets it again with F.item(problem).
 *
 * Step Q15, a sheet printed again (the answer key is for the sheet the class has):
 *   again(last, now) -> true: print the last sheet of its kind again; false: draw a new one. last: { ids, asked, on, seen }
 *     (its problems, the skills it was asked for, the skills on it, and which of its problems the student had seen by
 *     then), or null. now: { skills, avoid, key }. With the key: whenever the skills the sheet is on are still among the
 *     skills asked for, so the key fits the paper even after the student worked on. Without it: the same skills, and none
 *     of its problems seen since (a plain sheet is always of fresh problems).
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

  // problems already on a sheet: the ones printed longest ago first (opts.later's numbers, one per sheet; `true` counts as
  // 1), so "New problems" never prints the sheet it printed last while the skill has another problem (step Q2)
  function oldestFirst(list, later) {
    return list.map(function (p, i) { return { p: p, at: Number(later[p.id]) || 0, i: i }; })
      .sort(function (a, b) { return a.at - b.at || a.i - b.i; }).map(function (x) { return x.p; });
  }

  // a problem fits on paper: it has a worked solution and its kind needs nothing on screen (opts.kindOf reads the kind)
  function printable(p, opts, c) {
    if (!p || !p.solution || !p.solution.length || p.warmOnly) return false;   // (never a warm-up on paper, step A2: it is not the skill's own question)
    var kind = opts && opts.kindOf ? opts.kindOf(p) : null;
    return !kind || c.skipKinds.indexOf(kind) < 0;
  }

  // [{ skill, ids }] for each skill (in the order given, at most maxSkills), n problems each: opts.n (else perSkill),
  // opts.avoid { id: true } (the problems seen this visit), opts.later { id: true, or the number of the sheet it was on }
  // (already on a sheet this visit: after the fresh ones, before the seen ones, the oldest sheet's first), opts.seed, opts.kindOf(p)
  function pick(skills, problems, opts, config) {
    var c = cfg(config), o = opts || {}, n = o.n || c.perSkill, avoid = o.avoid || {}, later = o.later || {}, rand = rng(o.seed || 1);
    var out = [], used = {};
    (skills || []).slice(0, c.maxSkills).forEach(function (id) {
      var own = (problems || []).filter(function (p) { return p.skills && p.skills[0] === id && !used[p.id] && printable(p, o, c); });
      var fresh = own.filter(function (p) { return !avoid[p.id] && !later[p.id]; }), seen = own.filter(function (p) { return avoid[p.id]; });
      var again = own.filter(function (p) { return !avoid[p.id] && later[p.id]; });
      var pool = shuffle(fresh.filter(function (p) { return p.pool; }), rand), hand = shuffle(fresh.filter(function (p) { return !p.pool; }), rand);
      var ids = pool.concat(hand, oldestFirst(shuffle(again, rand), later), shuffle(seen, rand)).slice(0, n).map(function (p) { used[p.id] = true; return p.id; });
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
    var c = cfg(config), e = c.exit, o = opts || {}, avoid = o.avoid || {}, later = o.later || {}, rand = rng(o.seed || 1);
    var fresh = [], again = [];
    uniq(skills).forEach(function (id) {
      var mine = (problems || []).filter(function (p) {
        return p.skills && p.skills[0] === id && !avoid[p.id] && printable(p, o, c) && fitsHalf(p, e);
      });
      if (!mine.length) return;   // a skill with nothing to print (graphs and the like) takes no place on the ticket
      // the generated pool first, as on the other sheets
      var order = function (list, printed) {
        var all = shuffle(list.filter(function (p) { return p.pool; }), rand).concat(shuffle(list.filter(function (p) { return !p.pool; }), rand));
        return (printed ? oldestFirst(all, later) : all).map(function (p) { return { skill: id, id: p.id }; });
      };
      fresh.push(order(mine.filter(function (p) { return !later[p.id]; })));
      again.push(order(mine.filter(function (p) { return later[p.id]; }), true));
    });
    var out = turns(fresh.slice(0, e.maxSkills), e.problems);
    // a problem already on a sheet this visit (opts.later) only when no other is left
    if (out.length < e.problems) out = out.concat(turns(again.slice(0, e.maxSkills), e.problems - out.length));
    return out;
  }

  // ---- the "Find the mistake" worksheet: items from src/find.js, offered and fair (F.item, F.choices)
  function findPick(skills, F, opts, config) {
    var c = cfg(config), f = c.find, o = opts || {}, avoid = o.avoid || {}, later = o.later || {}, seed = o.seed || 1, out = [], used = {}, off = {}, k;
    if (!F || typeof F.pick !== 'function') return out;
    // an item whose problem needs the screen (print.skipKinds, by opts.kindOf: a graph to draw, a choice to tap) is
    // never on paper, as on the other sheets
    function onPaper(it) { var kind = o.kindOf ? o.kindOf(it) : null; return !kind || c.skipKinds.indexOf(kind) < 0; }
    function fill(tier, upTo, block) {
      var active = tier.slice();
      while (out.length < upTo && active.length) {
        var next = [];
        for (var i = 0; i < active.length && out.length < upTo; i++) {
          var ex = {}, j, it = null, fo = {};
          for (j in block) if (own(block, j) && block[j]) ex[j] = true;
          for (j in used) if (own(used, j)) ex[j] = true;
          for (j in off) if (own(off, j)) ex[j] = true;
          for (j in (o.findOpts || {})) if (own(o.findOpts, j)) fo[j] = o.findOpts[j];
          fo.exclude = ex;
          for (;;) {
            try { it = F.pick(active[i], 'print|' + seed, fo); } catch (err) { it = null; }
            if (!it || !it.ok || used[it.id] || block[it.id] || onPaper(it)) break;
            off[it.id] = true; ex[it.id] = true;   // the skill's next item
          }
          if (!it || !it.ok || used[it.id] || block[it.id] || off[it.id]) continue;   // this skill has no other item left
          used[it.id] = true;
          out.push({ id: it.id, skill: it.skill, choices: F.choices(it, 'print|' + seed) });
          next.push(active[i]);
        }
        active = next;   // the next turn: the skills that still gave one
      }
    }
    // the skills given, then, only while they give fewer than find.minItems, the skills under them
    function tiers(block) {
      var tier = uniq(skills), listed = {}, depth;
      tier.forEach(function (id) { listed[id] = true; });
      fill(tier, f.items, block);
      for (depth = 1; depth <= f.under && out.length < f.minItems && typeof o.prereqs === 'function'; depth++) {
        var below = [];
        tier.forEach(function (id) {
          uniq(o.prereqs(id)).forEach(function (q) { if (!listed[q]) { listed[q] = true; below.push(q); } });
        });
        if (!below.length) break;
        fill(below, f.items, block);
        tier = below;
      }
    }
    var both = {}, any = false;
    for (k in avoid) if (own(avoid, k) && avoid[k]) both[k] = true;
    for (k in later) if (own(later, k) && later[k]) { both[k] = true; any = true; }
    tiers(both);
    // the items already on a sheet this visit (opts.later) only to fill a worksheet that would have fewer than minItems
    if (any && out.length < f.minItems) tiers(avoid);
    return out;
  }

  function again(last, now) {
    if (!last || !now) return false;
    var skills = uniq(now.skills), asked = uniq(last.asked), avoid = now.avoid || {}, seen = last.seen || {};
    var among = function (list) { return function (id) { return list.indexOf(id) >= 0; }; };
    if (!asked.length) return false;
    if (now.key) {
      var on = uniq(last.on).filter(among(asked));   // (a "Find the mistake" item can be of a skill under the ones asked for)
      return (on.length ? on : asked).every(among(skills));
    }
    return skills.length === asked.length && asked.every(among(skills)) &&
      (last.ids || []).every(function (id) { return !(own(avoid, id) && avoid[id]) || !!(own(seen, id) && seen[id]); });
  }

  return { pick: pick, answer: answer, again: again, exitPick: exitPick, findPick: findPick, fitsHalf: function (p, config) { return fitsHalf(p, cfg(config).exit); },
    printable: function (p, opts, config) { return printable(p, opts, cfg(config)); }, defaults: DEFAULTS };
});
