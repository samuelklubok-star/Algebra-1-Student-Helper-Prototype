/*
 * Algebra Step Checker: the check-up (T3), a short diagnostic that walks the prerequisite graph and marks the skills a
 * student already knows as done. For a new student, and to rebuild a tree when a save code is lost.
 *  - plan(cat, problems, opts): the skills it can ask about and one question (a practice problem, no word problems)
 *    for each, plus each skill's skills under it and over it among them, its direct prerequisites among them (one level
 *    down, through coming-soon skills that have no question: P.direct; the coming-soon skills walked through, and a
 *    skill one level down that can be finished but has no fair question: P.bridge) and its depth (the longest chain of
 *    askable skills under it). Only skills that can be finished now (src/progress.js) are asked about: a coming-soon
 *    skill has no question, and never blocks anyway. A question a guess can answer (a kind in `guessKinds`, like a
 *    two-word classification) is never asked (Part 3 review); guessable(text) says which those are.
 *  - init() -> an empty record; next(P, state) -> the skill to ask about next, or null when it's over;
 *    answer(P, state, id, knows) -> the next record (the one given is never changed); result(P, state).
 * The credit rule (Part 2, item 3b, the owner's decision 6; the `credit` part of src/tree-config.js's diagnostic): a
 * right answer marks that skill and only its direct prerequisites (`levels` down) as known. When deeper skills in that
 * branch are still undecided, one confirm question is queued: the easiest of them (a foundations skill, else the
 * shallowest in the same unit, else the shallowest of all), served before any other question. If the probe is right,
 * everything still undecided under the root is known too; if not, the probe and what is over it (not already known) are
 * not yet, and the rest of the branch is asked about normally. "Not yet" marks the skill and everything over it as not
 * known yet, as before. With `credit.confirm` false the older rule returns: one right answer credits everything under
 * the skill. Each other question is the one that splits the undecided skills best (like guessing a number by halves).
 * With the rule of one level and a probe, deciding every askable skill takes a few dozen questions for the simulated
 * students (test/diagnostic.js prints the live numbers: at Part 2, 79 skills, about 35 on average, 50 at most); it stops
 * after `maxQuestions` (17: at Part 3, about 81% of the page plan's 104 askable skills decided right; 83% of 79 at
 * Part 2) or when every askable skill is decided, and a skill it didn't reach is simply not marked done (never marked
 * done by a guess). Whether an answer is
 * right is the math engine's call: the page checks the typed answer with StepCheck.check and passes knows = true only
 * when the engine says the problem is finished.
 * Keeps skill ids and true / false only. No DOM, storage, clock or network. UMD (window.StepCheckDiagnostic). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'), require('./engine.js'));
  else root.StepCheckDiagnostic = factory(root.StepCheckTreeConfig, root.StepCheck);
}(typeof self !== 'undefined' ? self : this, function (CONFIG, ENGINE) {
  'use strict';

  function isObj(x) { return x && typeof x === 'object' && !(x instanceof Array); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over || {}) {
      if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }
  function has(list, x) { return list.indexOf(x) >= 0; }
  function own(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  // A question a guess can answer (Part 3 review): a problem kind in `guessKinds` (a choice between a few words, like
  // "rational or irrational") is never a check-up or unlock-check question, since a coin flip would mark skills done.
  // The kind is the math engine's (StepCheck.analyzeProblem); a kind added later opts in by joining the config list.
  var kindMemo = {};   // problem text -> the engine's kind (the same text always reads the same way)
  function kindOf(text) {
    // a problem the engine marks as a choice between a few words (guessAs, Part 4 item 13: an association question
    // alone, 'data-association') goes by that name instead of its kind
    if (!own(kindMemo, text)) { var Pk = ENGINE && ENGINE.analyzeProblem ? ENGINE.analyzeProblem(text) : null; kindMemo[text] = Pk ? Pk.guessAs || Pk.kind || '' : ''; }
    return kindMemo[text];
  }
  function guessTest(kinds) {
    return function (text) { return !!(kinds && kinds.length && text) && has(kinds, kindOf(text)); };
  }

  function plan(cat, problems, opts) {
    var R = merge(CONFIG.diagnostic, (opts && opts.config) || {}), byProblem = {}, i, j;
    for (i = 0; i < (problems || []).length; i++) byProblem[problems[i].id] = problems[i];
    var P = { ids: [], item: {}, items: {}, under: {}, over: {}, all: {}, direct: {}, bridge: {}, depth: {}, unit: {},
      maxQuestions: R.maxQuestions, secondsEach: R.secondsEach, credit: merge({ levels: 1, confirm: true, probeUnit: 'foundations' }, R.credit || {}), used: {} };
    var guess = guessTest(R.guessKinds);
    // the item pool (section 5, data/diagnostic-items.json): short final-answer questions per skill; opts.used names the
    // item keys asked earlier this visit, so a retake gets new ones; a skill with none left falls back to a practice problem
    var pool = {}, usedItems = (opts && opts.used) || {};
    ((opts && opts.items) || []).forEach(function (it, k) { if (!it || !it.skill || !it.text) return; (pool[it.skill] = pool[it.skill] || []).push({ key: 'item:' + it.skill + ':' + k, text: it.text, textEs: it.textEs || null, story: it.story || null, storyEs: it.storyEs || null, level: it.level || 2 }); });
    // every skill's skills under it (direct or not), over the whole map
    function down(id, seen) {
      var c = cat.byId[id];
      if (!c) return seen;
      for (var k = 0; k < c.prerequisites.length; k++) if (!seen[c.prerequisites[k]]) { seen[c.prerequisites[k]] = true; down(c.prerequisites[k], seen); }
      return seen;
    }
    for (i = 0; i < cat.ids.length; i++) P.all[cat.ids[i]] = Object.keys(down(cat.ids[i], {}));
    // a question for each skill that can be finished now: a problem it is the main skill of first, never a word problem,
    // and never the same problem for two skills (harder skills, with more under them, choose first)
    var order = cat.ids.filter(function (id) { return cat.byId[id].canFinish; }).sort(function (a, b) { return P.all[b].length - P.all[a].length || (a < b ? -1 : 1); });
    for (i = 0; i < order.length; i++) {
      var c = cat.byId[order[i]], pick = null, list = pool[order[i]] || [];
      for (j = 0; j < list.length && !pick; j++) if (!usedItems[list[j].key] && !guess(list[j].text)) { pick = list[j].key; P.items[order[i]] = list[j]; }
      for (j = 0; j < c.problems.length && !pick; j++) {
        var p = byProblem[c.problems[j]];
        if (p && p.text && !p.story && !P.used[p.id] && !guess(p.text)) pick = p.id;
      }
      if (!pick) continue;
      P.used[pick] = order[i];
      P.item[order[i]] = pick;
      P.ids.push(order[i]);
    }
    for (i = 0; i < P.ids.length; i++) {
      P.under[P.ids[i]] = P.all[P.ids[i]].filter(function (x) { return !!P.item[x]; });
      P.over[P.ids[i]] = [];
      P.unit[P.ids[i]] = (cat.byId[P.ids[i]] && cat.byId[P.ids[i]].unit) || '';
    }
    for (i = 0; i < P.ids.length; i++) for (j = 0; j < P.under[P.ids[i]].length; j++) P.over[P.under[P.ids[i]][j]].push(P.ids[i]);
    // one level down: the nearest askable skills under each, walking through coming-soon skills that have no question
    // (P.bridge: the ones walked through, credited with the skill over them, since a student who can do it knows them).
    // A skill that can be finished but has no fair question here (only guessable or story questions) is one level down
    // too: credited like a direct prerequisite, but never walked through, so nothing deeper is credited without a probe.
    for (i = 0; i < P.ids.length; i++) {
      var direct = [], bridge = [];
      (function walk(k) {
        var pr = (cat.byId[k] && cat.byId[k].prerequisites) || [];
        for (var m = 0; m < pr.length; m++) {
          if (P.item[pr[m]]) { if (!has(direct, pr[m])) direct.push(pr[m]); }
          else if (!has(bridge, pr[m])) { bridge.push(pr[m]); if (!(cat.byId[pr[m]] && cat.byId[pr[m]].canFinish)) walk(pr[m]); }
        }
      }(P.ids[i]));
      P.direct[P.ids[i]] = direct;
      P.bridge[P.ids[i]] = bridge;
    }
    // depth: the longest chain of askable skills under it (0 at the bottom)
    function dep(id) {
      if (own(P.depth, id)) return P.depth[id];
      P.depth[id] = 0;
      var d = 0;
      for (var m = 0; m < P.direct[id].length; m++) d = Math.max(d, 1 + dep(P.direct[id][m]));
      P.depth[id] = d;
      return d;
    }
    for (i = 0; i < P.ids.length; i++) dep(P.ids[i]);
    return P;
  }

  function init() { return { asked: [], knows: {}, decided: {}, pending: {}, confirm: [], stopped: false }; }
  function undecided(P, state, list) { return list.filter(function (x) { return !own(state.decided, x); }); }
  function confirmList(state) { return state.confirm || []; }
  // the skills a right answer credits: `levels` down among the askable skills (the whole closure with confirm off)
  function creditOf(P, id) {
    if (!P.credit || !P.credit.confirm) return P.under[id];
    var out = [], edge = [id], i, j, lvl;
    for (lvl = 0; lvl < (P.credit.levels || 1) && edge.length; lvl++) {
      var nextEdge = [];
      for (i = 0; i < edge.length; i++) for (j = 0; j < P.direct[edge[i]].length; j++) {
        var x = P.direct[edge[i]][j];
        if (!has(out, x)) { out.push(x); nextEdge.push(x); }
      }
      edge = nextEdge;
    }
    return out;
  }
  // the confirm question for a root answered right: the easiest deep skill under it still undecided
  function probeFor(P, state, root) {
    var credited = creditOf(P, root), deep = [], i;
    for (i = 0; i < P.under[root].length; i++) if (!has(credited, P.under[root][i]) && !own(state.decided, P.under[root][i])) deep.push(P.under[root][i]);
    if (!deep.length) return null;
    function byEase(a, b) { return P.depth[a] - P.depth[b] || (a < b ? -1 : 1); }
    var easy = deep.filter(function (x) { return P.unit[x] === P.credit.probeUnit; }).sort(byEase);
    if (easy.length) return { probe: easy[0], deep: deep };
    var same = deep.filter(function (x) { return P.unit[x] === P.unit[root]; }).sort(byEase);
    return { probe: (same.length ? same : deep.sort(byEase))[0], deep: deep };
  }
  function next(P, state) {
    if (state.stopped || state.asked.length >= P.maxQuestions) return null;
    var i, list = confirmList(state);
    // a pending confirm question first (one whose probe is still undecided)
    if (P.credit && P.credit.confirm) for (i = 0; i < list.length; i++) if (P.item[list[i].probe] && !own(state.decided, list[i].probe)) return list[i].probe;
    var best = null, score = -1;
    for (i = 0; i < P.ids.length; i++) {
      var id = P.ids[i];
      if (own(state.decided, id)) continue;
      // the question that splits what's undecided best: either answer decides about as many skills (a right answer
      // decides the ones under it, "not yet" the ones over it); ties: the most decided either way, then map order
      var u = undecided(P, state, P.under[id]).length, o = undecided(P, state, P.over[id]).length;
      var s = Math.min(u + 1, o + 1) * 1000 + u + o;
      if (s > score) { score = s; best = id; }
    }
    return best;
  }
  function answer(P, state, id, knows) {
    var nx = copy(state || init()), i, x, k;
    nx.pending = nx.pending || {};
    nx.confirm = nx.confirm || [];
    if (!P.item[id] || own(nx.decided, id)) return nx;
    nx.asked.push(id);
    nx.knows[id] = !!knows;
    nx.decided[id] = !!knows;
    var ci = -1;
    for (i = 0; i < nx.confirm.length; i++) if (nx.confirm[i].probe === id) { ci = i; break; }
    if (ci >= 0) {
      // the confirm question of a root answered right earlier
      var root = nx.confirm[ci].root;
      nx.confirm.splice(ci, 1);
      if (knows) {
        // the easy question held too: everything still undecided under the root is known (under the probe too)
        for (i = 0; i < P.under[root].length; i++) if (!own(nx.decided, P.under[root][i])) nx.decided[P.under[root][i]] = true;
      } else {
        // the gap is real: the deep skills stay undecided and are asked about normally; "not yet" spreads up, never
        // over a skill already decided
        for (i = 0; i < P.over[id].length; i++) if (!own(nx.decided, P.over[id][i])) nx.decided[P.over[id][i]] = false;
      }
      for (k in nx.pending) if (own(nx.pending, k) && nx.pending[k] === root) delete nx.pending[k];
    } else if (knows) {
      var credit = creditOf(P, id);
      for (i = 0; i < credit.length; i++) if (!own(nx.decided, credit[i])) nx.decided[credit[i]] = true;
      if (P.credit && P.credit.confirm) {
        var pr = probeFor(P, nx, id);
        if (pr) {
          nx.confirm.push({ root: id, probe: pr.probe });
          for (i = 0; i < pr.deep.length; i++) if (!own(nx.pending, pr.deep[i])) nx.pending[pr.deep[i]] = id;
        }
      }
    } else {
      for (i = 0; i < P.over[id].length; i++) if (!own(nx.decided, P.over[id][i])) nx.decided[P.over[id][i]] = false;
    }
    // tidy: a skill decided by any path is no longer pending; a confirm whose probe is decided is spent
    for (k in nx.pending) if (own(nx.pending, k) && own(nx.decided, k)) delete nx.pending[k];
    nx.confirm = nx.confirm.filter(function (c) { return !own(nx.decided, c.probe); });
    for (i = 0; i < nx.confirm.length; i++) {
      for (x = 0, k = 0; x < P.under[nx.confirm[i].root].length; x++) if (!own(nx.decided, P.under[nx.confirm[i].root][x])) k++;
      if (!k) { nx.confirm.splice(i, 1); i--; }
    }
    return nx;
  }
  function stop(state) { var nx = copy(state || init()); nx.stopped = true; return nx; }
  // What to mark done: every skill answered or decided as known, plus the coming-soon skills between it and its direct
  // prerequisites (a student who can do the skill over them knows them; with confirm off, everything under it on the
  // whole map), and what is still to learn; `confirm` lists the easy questions still waiting
  function result(P, state) {
    var known = {}, notYet = [], i, whole = !(P.credit && P.credit.confirm);
    for (var id in state.decided) {
      if (!own(state.decided, id)) continue;
      if (state.decided[id]) {
        known[id] = true;
        var more = whole ? P.all[id] : (P.bridge[id] || []);
        for (i = 0; i < more.length; i++) known[more[i]] = true;
      } else notYet.push(id);
    }
    var confirm = confirmList(state).filter(function (c) { return !own(state.decided, c.probe); }).map(function (c) { return { root: c.root, probe: c.probe }; });
    return { known: Object.keys(known).sort(), notYet: notYet.sort(), asked: state.asked.slice(), undecided: undecided(P, state, P.ids),
      confirm: confirm, over: next(P, state) === null };
  }

  return { plan: plan, guessable: function (text, kinds) { return guessTest(kinds || CONFIG.diagnostic.guessKinds)(text); }, init: init, next: next, answer: answer, stop: stop, result: result, config: CONFIG.diagnostic };
}));
