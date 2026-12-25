/*
 * Algebra Step Checker: the unlock check for a locked skill (small steps, part 2, section 6).
 * "Unlock with a few questions": an adaptive test of a few typed questions over the locked skill and the skills under it
 * that are not done yet. It starts with the target skill and steps down to a prerequisite after a miss.
 *  - plan(cat, state, id, opts): the chain (the target, then its prerequisites that are not done, nearest first), one
 *    pool of questions per skill (check-up items from opts.items, skipping the keys in opts.used so a retake gets new
 *    ones; a skill with none left falls back to its practice problems in opts.problems), and the numbers from the
 *    `unlock` section of src/tree-config.js (opts.config overrides them). A question a guess can answer (a kind in the
 *    check-up's `guessKinds`, like a two-word classification) is never in a pool, nor a warm-up (`warmOnly`, step A2); P.ready is false when the target has
 *    no question left, and available(cat, state, id, opts) says whether the page may offer the check at all.
 *  - init() -> an empty record; next(P, state) -> the skill to ask about next, or null when the check is over;
 *    question(P, state, id) -> the question for it (a key, the text, a story); answer(P, state, id, right) -> the next
 *    record (the one given is never changed); result(P, state) -> { passed, gap, covered, asked, misses }.
 * The pass mark (config): every question on the target right, and at most maxMisses misses over the whole check, and
 * (Simplify review K15) no direct prerequisite whose latest answer is a miss: a direct prerequisite missed once is asked
 * once more, and only a right second answer lets the check pass. When it is not passed, `gap` names what to practice,
 * never a skill answered right: the first prerequisite whose latest answer is a miss, else the target itself when only
 * the target was missed. `covered` lists the prerequisites answered right (the page marks them done). Whether an
 * answer is right is the math engine's call: the page checks the typed answer with StepCheck.check and passes right =
 * true only when the problem is finished. Keeps skill ids, question keys and true / false only. No DOM, storage, clock
 * or network. UMD (window.StepCheckUnlock). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'), require('./progress.js'), require('./diagnostic.js'));
  else root.StepCheckUnlock = factory(root.StepCheckTreeConfig, root.StepCheckProgress, root.StepCheckDiagnostic);
}(typeof self !== 'undefined' ? self : this, function (CONFIG, PG, DG) {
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
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function has(list, x) { return list.indexOf(x) >= 0; }

  // the skills under `id` that are not done, nearest first (breadth first over the prerequisites), skills that can be
  // finished now only (a coming-soon skill has no question and never blocks)
  function chainOf(cat, state, id, limit) {
    var out = [id], queue = (cat.byId[id] ? cat.byId[id].prerequisites : []).slice(), seen = {};
    seen[id] = true;
    while (queue.length && out.length < limit) {
      var p = queue.shift();
      if (seen[p]) continue;
      seen[p] = true;
      var c = cat.byId[p], r = state.skills[p];
      if (!c) continue;
      if (r && r.done) continue;
      if (c.canFinish) out.push(p);
      for (var i = 0; i < c.prerequisites.length; i++) if (!seen[c.prerequisites[i]]) queue.push(c.prerequisites[i]);
    }
    return out;
  }

  function plan(cat, state, id, opts) {
    opts = opts || {};
    var R = merge(CONFIG.unlock, opts.config || {}), used = opts.used || {}, byProblem = {}, i, j;
    // a question a guess can answer (a `guessKinds` kind, the check-up's list unless opts.config names one) is never asked:
    // a coin flip must not open a skill (src/diagnostic.js, guessable)
    var kinds = R.guessKinds || (CONFIG.diagnostic && CONFIG.diagnostic.guessKinds) || [];
    function fair(text) { return !(DG && DG.guessable && DG.guessable(text, kinds)); }
    for (i = 0; i < (opts.problems || []).length; i++) byProblem[opts.problems[i].id] = opts.problems[i];
    var P = { target: id, chain: chainOf(cat, state || PG.init(), id, R.maxQuestions), pool: {}, minQuestions: R.minQuestions, maxQuestions: R.maxQuestions,
      targetQuestions: R.targetQuestions, maxMisses: R.maxMisses, direct: [], confirm: R.confirmPrereq !== false };
    // the questions of each skill in the chain: fresh items first, then practice problems, then the used items again
    var items = {};
    (opts.items || []).forEach(function (it, k) { if (!it || !it.skill || !it.text || !has(P.chain, it.skill) || !fair(it.text)) return; (items[it.skill] = items[it.skill] || []).push({ key: 'item:' + it.skill + ':' + k, text: it.text, textEs: it.textEs || null, story: it.story || null, storyEs: it.storyEs || null }); });
    for (i = 0; i < P.chain.length; i++) {
      var sk = P.chain[i], list = (items[sk] || []).filter(function (x) { return !used[x.key]; }), c = cat.byId[sk];
      for (j = 0; j < c.problems.length; j++) {
        var p = byProblem[c.problems[j]];
        if (p && p.text && !p.story && !p.warmOnly && !used['problem:' + p.id] && fair(p.text)) list.push({ key: 'problem:' + p.id, text: p.text, textEs: p.textEs || null, story: null, storyEs: null });
      }
      if (!list.length) list = (items[sk] || []).slice();
      P.pool[sk] = list;
    }
    // a prerequisite with no fair question is left out of the chain: never asked, never covered
    P.chain = P.chain.filter(function (sk, k) { return !k || P.pool[sk].length > 0; });
    // the direct prerequisites in the chain: a miss on one is asked once more, and the check never passes on a miss
    P.direct = ((cat.byId[id] && cat.byId[id].prerequisites) || []).filter(function (sk) { return has(P.chain, sk) && sk !== id; });
    // the check can run only when the target has a fair question (a skill whose every question is a guess has none:
    // the page offers no unlock check for it, and practice or the tutor opens it)
    P.ready = P.pool[id] ? P.pool[id].length > 0 : false;
    return P;
  }

  function init() { return { asked: [], right: {}, keys: {}, over: false }; }
  function count(state, id) { var k = 0; for (var i = 0; i < state.asked.length; i++) if (state.asked[i] === id) k++; return k; }
  function misses(state) { var k = 0; for (var i = 0; i < state.asked.length; i++) if (!state.right[i]) k++; return k; }
  function targetMissed(P, state) { for (var i = 0; i < state.asked.length; i++) if (state.asked[i] === P.target && !state.right[i]) return true; return false; }
  // the latest answer on a skill: true, false, or null when it was not asked
  function latest(state, id) { var v = null; for (var i = 0; i < state.asked.length; i++) if (state.asked[i] === id) v = !!state.right[i]; return v; }
  // a direct prerequisite just missed once, with a second question left: ask it once more (Simplify review K15)
  function retryDue(P, state) {
    var n = state.asked.length;
    if (!n || n >= P.maxQuestions) return null;
    var last = state.asked[n - 1];
    if (P.confirm === false || state.right[n - 1] || !has(P.direct || [], last) || count(state, last) !== 1) return null;
    return (P.pool[last] || []).length > 1 ? last : null;
  }
  function nextUnasked(P, state, from) {
    for (var i = from; i < P.chain.length; i++) if (count(state, P.chain[i]) === 0 && P.pool[P.chain[i]].length) return P.chain[i];
    return null;
  }
  // the next skill to ask about: the target first (targetQuestions times while it is answered right), a step down to
  // the nearest prerequisite not asked yet after a miss, then the rest of the chain; null when the check is over
  function next(P, state) {
    if (state.over) return null;
    var n = state.asked.length;
    if (n >= P.maxQuestions) return null;
    var again = retryDue(P, state);
    if (again) return again;
    var decided = n >= P.minQuestions && (targetMissed(P, state) || misses(state) > P.maxMisses || directMissed(P, state));
    if (decided && gapOf(P, state)) return null;
    if (!n) return P.pool[P.target].length ? P.target : null;
    var last = state.asked[n - 1], lastRight = state.right[n - 1];
    if (!lastRight) {
      var down = nextUnasked(P, state, P.chain.indexOf(last) + 1);
      if (down) return down;
    }
    if (last === P.target && lastRight && count(state, P.target) < P.targetQuestions && P.pool[P.target].length > count(state, P.target)) return P.target;
    var rest = nextUnasked(P, state, 1);
    if (rest) return rest;
    if (count(state, P.target) < P.targetQuestions && P.pool[P.target].length > count(state, P.target)) return P.target;
    // everything asked once: fill up to the minimum with the target, then stop
    if (n < P.minQuestions && P.pool[P.target].length > count(state, P.target)) return P.target;
    return null;
  }
  function question(P, state, id) {
    var list = P.pool[id] || [], k = count(state, id);
    if (!list.length) return null;
    var q = list[Math.min(k, list.length - 1)];
    return { key: q.key, text: q.text, textEs: q.textEs || null, story: q.story, storyEs: q.storyEs };
  }
  function answer(P, state, id, right) {
    var nx = copy(state || init());
    if (nx.over || !P.pool[id]) return nx;
    var q = question(P, nx, id);
    nx.asked.push(id);
    nx.right[nx.asked.length - 1] = !!right;
    if (q) nx.keys[q.key] = true;
    if (next(P, nx) === null) nx.over = true;
    return nx;
  }
  function stop(state) { var nx = copy(state || init()); nx.over = true; return nx; }
  // a direct prerequisite whose latest answer is a miss (missed, and missed again or not asked again)
  function directMissed(P, state) { return P.confirm !== false && (P.direct || []).some(function (d) { return latest(state, d) === false; }); }
  // a miss on a skill at some point in the check (later answered right or not)
  function everMissed(state, id) { for (var i = 0; i < state.asked.length; i++) if (state.asked[i] === id && !state.right[i]) return true; return false; }
  // what to practice when the check is not passed, never a skill answered right (Simplify review K15): the first
  // prerequisite whose latest answer is a miss; else the target itself when it was missed; else the nearest
  // prerequisite not answered right; else the nearest prerequisite that had a miss and then a right answer (two such
  // slips are over maxMisses while the target was answered right); else the target
  function gapOf(P, state) {
    for (var i = 0; i < state.asked.length; i++) if (state.asked[i] !== P.target && latest(state, state.asked[i]) === false) return state.asked[i];
    if (targetMissed(P, state)) return P.target;
    for (var k = 1; k < P.chain.length; k++) if (latest(state, P.chain[k]) !== true) return P.chain[k];
    for (var j = 1; j < P.chain.length; j++) if (everMissed(state, P.chain[j])) return P.chain[j];
    return P.target;
  }
  function result(P, state) {
    var covered = [], i, targetAsked = count(state, P.target), targetRight = 0;
    for (i = 0; i < state.asked.length; i++) {
      if (state.asked[i] === P.target) { if (state.right[i]) targetRight++; }
      else if (state.right[i] && !has(covered, state.asked[i])) covered.push(state.asked[i]);
    }
    var m = misses(state), enough = state.asked.length >= Math.min(P.minQuestions, P.chain.length + P.targetQuestions - 1);
    var passed = enough && targetAsked > 0 && targetRight === targetAsked && m <= P.maxMisses && !directMissed(P, state);
    var gap = passed ? null : gapOf(P, state);
    return { passed: passed, gap: gap, gapIsTarget: !!gap && gap === P.target, covered: covered, asked: state.asked.slice(), misses: m, over: state.over || next(P, state) === null };
  }

  // whether a locked skill can be unlocked by a check (opts as for plan)
  function available(cat, state, id, opts) { return !!cat.byId[id] && plan(cat, state, id, opts).ready; }

  return { plan: plan, available: available, init: init, next: next, question: question, answer: answer, stop: stop, result: result, config: CONFIG.unlock };
}));
