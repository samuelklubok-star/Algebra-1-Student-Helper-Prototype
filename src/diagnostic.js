/*
 * Algebra Step Checker: the check-up (T3), a short diagnostic that walks the prerequisite graph and marks the skills a
 * student already knows as done. For a new student, and to rebuild a tree when a save code is lost.
 *  - plan(cat, problems, opts): the skills it can ask about and one question (a practice problem, no word problems)
 *    for each, plus each skill's skills under it and over it among them. Only skills that can be finished now
 *    (src/progress.js) are asked about: a coming-soon skill has no question, and never blocks anyway.
 *  - init() -> an empty record; next(P, state) -> the skill to ask about next, or null when it's over;
 *    answer(P, state, id, knows) -> the next record (the one given is never changed); result(P, state).
 * How it stays short: a right answer marks that skill and everything under it as known; "not yet" marks it and
 * everything over it as not known yet. Each question is the one that splits the undecided skills best (like guessing
 * a number by halves), so one answer decides many skills: all 37 askable skills take 18 to 20 questions at most. It
 * stops after `maxQuestions` (src/tree-config.js, diagnostic) or when every askable skill is decided; a skill it
 * didn't reach is simply not marked done (never marked done by a guess). Whether an answer is right is the math engine's call: the page checks the typed answer
 * with StepCheck.check and passes knows = true only when the engine says the problem is finished.
 * Keeps skill ids and true / false only. No DOM, storage, clock or network. UMD (window.StepCheckDiagnostic). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'));
  else root.StepCheckDiagnostic = factory(root.StepCheckTreeConfig);
}(typeof self !== 'undefined' ? self : this, function (CONFIG) {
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
  function copy(x) { return JSON.parse(JSON.stringify(x)); }

  function plan(cat, problems, opts) {
    var R = merge(CONFIG.diagnostic, (opts && opts.config) || {}), byProblem = {}, i, j;
    for (i = 0; i < (problems || []).length; i++) byProblem[problems[i].id] = problems[i];
    var P = { ids: [], item: {}, items: {}, under: {}, over: {}, all: {}, maxQuestions: R.maxQuestions, secondsEach: R.secondsEach, used: {} };
    // the item pool (section 5, data/diagnostic-items.json): short final-answer questions per skill; opts.used names the
    // item keys asked earlier this visit, so a retake gets new ones; a skill with none left falls back to a practice problem
    var pool = {}, usedItems = (opts && opts.used) || {};
    ((opts && opts.items) || []).forEach(function (it, k) { if (!it || !it.skill || !it.text) return; (pool[it.skill] = pool[it.skill] || []).push({ key: 'item:' + it.skill + ':' + k, text: it.text, story: it.story || null, storyEs: it.storyEs || null, level: it.level || 2 }); });
    // every skill's skills under it (direct or not), over the whole map: a right answer marks all of them known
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
      for (j = 0; j < list.length && !pick; j++) if (!usedItems[list[j].key]) { pick = list[j].key; P.items[order[i]] = list[j]; }
      for (j = 0; j < c.problems.length && !pick; j++) {
        var p = byProblem[c.problems[j]];
        if (p && p.text && !p.story && !P.used[p.id]) pick = p.id;
      }
      if (!pick) continue;
      P.used[pick] = order[i];
      P.item[order[i]] = pick;
      P.ids.push(order[i]);
    }
    for (i = 0; i < P.ids.length; i++) {
      P.under[P.ids[i]] = P.all[P.ids[i]].filter(function (x) { return !!P.item[x]; });
      P.over[P.ids[i]] = [];
    }
    for (i = 0; i < P.ids.length; i++) for (j = 0; j < P.under[P.ids[i]].length; j++) P.over[P.under[P.ids[i]][j]].push(P.ids[i]);
    return P;
  }

  function init() { return { asked: [], knows: {}, decided: {}, stopped: false }; }
  function undecided(P, state, list) { return list.filter(function (x) { return !Object.prototype.hasOwnProperty.call(state.decided, x); }); }
  function next(P, state) {
    if (state.stopped || state.asked.length >= P.maxQuestions) return null;
    var best = null, score = -1;
    for (var i = 0; i < P.ids.length; i++) {
      var id = P.ids[i];
      if (Object.prototype.hasOwnProperty.call(state.decided, id)) continue;
      // the question that splits what's undecided best: either answer decides about as many skills (a right answer
      // decides the ones under it, "not yet" the ones over it); ties: the most decided either way, then map order
      var u = undecided(P, state, P.under[id]).length, o = undecided(P, state, P.over[id]).length;
      var s = Math.min(u + 1, o + 1) * 1000 + u + o;
      if (s > score) { score = s; best = id; }
    }
    return best;
  }
  function answer(P, state, id, knows) {
    var nx = copy(state || init()), i;
    if (!P.item[id] || Object.prototype.hasOwnProperty.call(nx.decided, id)) return nx;
    nx.asked.push(id);
    nx.knows[id] = !!knows;
    nx.decided[id] = !!knows;
    var spread = knows ? P.under[id] : P.over[id];
    for (i = 0; i < spread.length; i++) if (!Object.prototype.hasOwnProperty.call(nx.decided, spread[i])) nx.decided[spread[i]] = !!knows;
    return nx;
  }
  function stop(state) { var nx = copy(state || init()); nx.stopped = true; return nx; }
  // What to mark done: every skill answered or decided as known, with everything under it on the whole map (coming-soon
  // skills too: a student who can do the skill over them knows them), and what is still to learn
  function result(P, state) {
    var known = {}, notYet = [], i;
    for (var id in state.decided) {
      if (!Object.prototype.hasOwnProperty.call(state.decided, id)) continue;
      if (state.decided[id]) {
        known[id] = true;
        for (i = 0; i < P.all[id].length; i++) known[P.all[id][i]] = true;
      } else notYet.push(id);
    }
    return { known: Object.keys(known).sort(), notYet: notYet.sort(), asked: state.asked.slice(), undecided: undecided(P, state, P.ids),
      over: next(P, state) === null };
  }

  return { plan: plan, init: init, next: next, answer: answer, stop: stop, result: result, config: CONFIG.diagnostic };
}));
