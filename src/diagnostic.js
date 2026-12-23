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
  // Step Q10: every check-up item and bank problem carries its kind (`kind`, worked out by the engine when the content is
  // generated: scripts/content-gen.js, with engineKind below), so the opening plan doesn't run the engine over more than
  // a thousand questions while the student waits. A text with no stored kind (a typed problem, older data) asks the
  // engine as before. test/content.js and test/build.js compare every stored kind with the engine's answer.
  var kindMemo = {};   // problem text -> its kind (the same text always reads the same way)
  function engineKind(text) {
    // a problem the engine marks as a choice between a few words (guessAs, Part 4 item 13: an association question
    // alone, 'data-association') goes by that name instead of its kind
    var Pk = ENGINE && ENGINE.analyzeProblem ? ENGINE.analyzeProblem(text) : null;
    return Pk ? Pk.guessAs || Pk.kind || '' : '';
  }
  function kindOf(text) {
    if (!own(kindMemo, text)) kindMemo[text] = engineKind(text);
    return kindMemo[text];
  }
  // the stored kinds of a list of problems or items, by the text the engine checks (a word problem's hidden target)
  function remember(list) {
    (list || []).forEach(function (x) {
      var text = x && (x.target || x.text);
      if (text && typeof x.kind === 'string' && x.kind && !own(kindMemo, text)) kindMemo[text] = x.kind;
    });
  }
  function guessTest(kinds) {
    return function (text) { return !!(kinds && kinds.length && text) && has(kinds, kindOf(text)); };
  }

  function plan(cat, problems, opts) {
    var R = merge(CONFIG.diagnostic, (opts && opts.config) || {}), byProblem = {}, i, j;
    for (i = 0; i < (problems || []).length; i++) byProblem[problems[i].id] = problems[i];
    remember(problems); remember(opts && opts.items);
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
        if (p && p.text && !p.story && !p.warmOnly && !P.used[p.id] && !guess(p.text)) pick = p.id;   // (never a warm-up, step A2: its text is arithmetic, not the skill's own question)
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

  // ---- quick mode (step N, the quick check-up): a short card flow over a few chains that finds where each student
  // should start. The full walk above stays as it is (diagnostic.mode 'full').
  //  - quickPlan(cat, problems, { items, used, config, region }) -> Q: the chains (diagnostic.quick.spine, each skill a
  //    prerequisite of the next; a skill with no fair, non-story item is left out), each chain skill's items at one level
  //    (the card's sample, the question and its second try), the limits, and the plan() above for the credit rule. With
  //    `region`, a region check along that region's chain only (diagnostic.region).
  //  - quickInit(Q, { done }) -> the record, on its first screen. A screen is { kind: 'card' | 'question' | 'anyway' |
  //    'end' | 'done', skill, branch, ... }; quickAct(Q, st, action) -> the next record (the one given is never changed).
  //    Actions: { type: 'rate', value: 'can' | 'not-sure' | 'new' } on a card, { type: 'answer', right } on a question
  //    ("Not sure yet" is a miss), { type: 'anyway', yes } at the bottom of a chain, { type: 'next' } after a region ends,
  //    { type: 'back' } (undoes the last tap or answer, credit too; an item asked stays used, so a question answered is
  //    never asked again), { type: 'stop' } and { type: 'resume' } (on at the next region's first card).
  //  - The rules: a region starts with an easy warm-up card (the lowest skill left in its chain), then the card at its
  //    entry (about the middle). "I can do this" opens the question; right credits it by the credit rule above (one
  //    level down, and the probe), then the next card up. A first miss asks a second question on the same skill (another
  //    item at the same level); a second miss marks only that skill "not yet" and steps down once, to the nearest skill
  //    below it in the chain that isn't decided. "Not sure" or "New to me" steps down one card instead. At the bottom of
  //    the chain (step Q9) "New to me" ends the region with no second question; "Not sure" asks "Want to try one anyway?"
  //    (Yes: the question; Skip: the region ends there, and it is not asked again: `quick.anyway`). A self-rating never
  //    credits anything. A region ends when its climb stops, a step down has nowhere to go, or `perBranch` skills were
  //    asked in it. The check-up ends early when a skill that every region left needs is "New to me" and the cards after
  //    it are too (`quick.endAfterNew` in a row): the starting point is that skill whatever comes next. One tap never ends
  //    it, and neither does "Not sure" or Skip.
  //    Probes (no card) come after the last region, while questions are left: right credits as the credit rule says;
  //    missed decides nothing. `maxQuestions` counts every question (second tries and probes too), `maxCards` every card.
  //  - quickResult(Q, st, { isDone, route }) -> what to mark done (`known`), the skills asked and answered right
  //    (`right`), the ones credited from them (`credited`), `notYet`, the self-ratings, and `startHere`: per region, the
  //    lowest chain skill "not yet" or rated "Not sure" / "New to me" (only after a question in that region, or a Skip),
  //    moved down through the prerequisites found missing (a gate missed, or "not yet"), then, while one of its own
  //    prerequisites isn't done, to the nearest skill under it (the fewest prerequisite links) that is not done and whose
  //    prerequisites are done: one no done skill is over first, then one in its own branch (diagnostic.quick.start, the
  //    owner's decision 7 of December 2026; start.rule 'low' brings back the older move, to the lowest such skill on its
  //    route, the page's light().route order). So a Start here skill is never locked; `from` names the skill it came
  //    from. The list is lowest first (global depth, then branch order).
  //    `above` (step Q9): with no starting point found (nothing "not yet") and something answered right, the one skill to
  //    start on, reason 'above': one step up from the highest skill answered right in the chain the student got furthest in
  //    (qAbove; `from` names that skill); else null. It is not in `startHere`, whose skills are gaps the check-up found. It
  //    moves the starting point only: nothing is marked done for it.
  //    `missed` (step Q9): every skill asked and missed, second tries, gate questions and probes included, that was not
  //    answered right later, is not done and is not a starting point; the lowest first.
  //    `unproven`: the skills where a right answer came twice with no step of the student's own (step-asking: the page
  //    sends { type: 'answer', right: false, unproven: true }, a miss like any other; src/asking.js proof).
  //  - quickMinutes(Q): maxQuestions × secondsEach + maxCards × secondsPerCard, in minutes. quickMinutesFor(region, opts)
  //    gives the same number from the config alone, with no plan built.
  var RATED = { 'not-sure': true, 'new': true };
  function quickPlan(cat, problems, opts) {
    opts = opts || {};
    var R = merge(CONFIG.diagnostic, opts.config || {}), Qc = R.quick || {}, Rg = R.region || {}, guess = guessTest(R.guessKinds);
    var P = plan(cat, problems, { items: opts.items, used: opts.used, config: opts.config });
    // a region check may walk its own chain (diagnostic.region.spine), else the quick start's
    var region = opts.region || null, spine = region ? merge(Qc.spine || {}, Rg.spine || {}) : Qc.spine || {}, i, k;
    // every skill's fair items (no story, no guess), grouped by level; a skill with none takes its practice problems. A
    // question asked in a sentence or two (`ask`, step A2: "A line passes through (2, 3) and (5, 9). What is its slope?") is
    // one of them: its words are the question, and its text is what the engine checks, never shown
    var byLevel = {};
    (opts.items || []).forEach(function (it, n) {
      if (!it || !it.skill || !it.text || (it.story && !it.ask) || guess(it.text)) return;
      var lv = it.level || 2, s = byLevel[it.skill] = byLevel[it.skill] || {};
      (s[lv] = s[lv] || []).push({ key: 'item:' + it.skill + ':' + n, text: it.text, textEs: it.textEs || null, story: it.story || null, storyEs: it.storyEs || null, level: lv, lines: typeof it.lines === 'number' ? it.lines : null });
    });
    (problems || []).forEach(function (p) {
      var id = p && p.skills && p.skills[0];
      if (!id || byLevel[id] || !p.text || p.story || p.warmOnly || guess(p.text)) return;
      var s = byLevel['bank:' + id] = byLevel['bank:' + id] || { 0: [] };
      s[0].push({ key: p.id, text: p.text, textEs: p.textEs || null, level: 0, lines: p.solution instanceof Array ? p.solution.length : null });
    });
    var want = Qc.level || 2, need = Qc.minItems || 3, items = {};
    function itemsOf(id) {
      if (own(items, id)) return items[id];
      var s = byLevel[id] || byLevel['bank:' + id] || {}, lvls = Object.keys(s).map(Number);
      lvls.sort(function (a, b) { return Math.abs(a - want) - Math.abs(b - want) || a - b; });
      var pick = null;
      for (var m = 0; m < lvls.length && pick === null; m++) if (s[lvls[m]].length >= need) pick = lvls[m];
      if (pick === null) lvls.forEach(function (l) { if (pick === null || s[l].length > s[pick].length) pick = l; });
      return (items[id] = pick === null ? [] : s[pick].slice());
    }
    // global depth over the whole map (0 at the bottom), for the route and the Start here order
    var gdepth = {};
    function gd(id) {
      if (own(gdepth, id)) return gdepth[id];
      gdepth[id] = 0;
      var c = cat.byId[id], d = 0;
      for (var m = 0; c && m < c.prerequisites.length; m++) d = Math.max(d, 1 + gd(c.prerequisites[m]));
      return (gdepth[id] = d);
    }
    cat.ids.forEach(gd);
    var branchOrder = [CONFIG.roots].concat(CONFIG.branches || []), chains = {};
    for (k in spine) if (own(spine, k)) chains[k] = (spine[k] || []).filter(function (id) { return cat.byId[id] && cat.byId[id].canFinish && P.item[id] && itemsOf(id).length > 0; });
    var order = region ? [region] : (Qc.branches || []).slice(), entry = merge(Qc.entry || {}, region ? Rg.entry || {} : {}), per = {};
    for (i = 0; i < order.length; i++) per[order[i]] = region ? Rg.maxQuestions : ((Qc.perBranch || {})[order[i]] || 1);
    for (i = 0; i < P.ids.length; i++) itemsOf(P.ids[i]);
    var L = quickLimits(region, opts);
    return { P: P, cat: cat, region: region, order: order, chains: chains, entry: entry, perBranch: per, items: items, gdepth: gdepth,
      branchOrder: branchOrder, maxQuestions: L.maxQuestions, maxCards: L.maxCards,
      secondsEach: L.secondsEach, secondsPerCard: L.secondsPerCard, probes: Qc.probes || 'end', gates: Qc.gates === undefined ? 'end' : Qc.gates, maxStartHere: Qc.maxStartHere,
      anyway: Qc.anyway === undefined ? 'always' : Qc.anyway, endAfterNew: Number(Qc.endAfterNew) || 0,
      start: merge({ rule: 'low', sameBranch: true, above: false }, Qc.start || {}) };
  }
  // the limits of a quick start (region null) or a region check, from the config alone (quickPlan's own numbers)
  function quickLimits(region, opts) {
    var R = merge(CONFIG.diagnostic, (opts && opts.config) || {}), Qc = R.quick || {}, Rg = R.region || {};
    return { maxQuestions: region ? Rg.maxQuestions : Qc.maxQuestions, maxCards: region ? Rg.maxCards : Qc.maxCards,
      secondsEach: R.secondsEach, secondsPerCard: Qc.secondsPerCard };
  }
  function quickMinutes(Q) { return Math.max(1, Math.round((Q.maxQuestions * Q.secondsEach + Q.maxCards * Q.secondsPerCard) / 60)); }
  // the same minutes without building the plan (the intro's "About n minutes"; the plan reads the whole bank)
  function quickMinutesFor(region, opts) { return quickMinutes(quickLimits(region || null, opts)); }
  function qChain(Q, b) { return Q.chains[b] || []; }
  // the chain skills not decided yet below `id`, nearest first
  function qLower(Q, st, b, id) {
    var c = qChain(Q, b), out = [];
    for (var i = c.indexOf(id) - 1; i >= 0; i--) {
      if (st.decided[c[i]] === true) break;   // never below a skill already known: nothing under it is in question
      if (!own(st.decided, c[i])) out.push(c[i]);
    }
    return out;
  }
  function qCapped(Q, st) { return st.b.asked.length >= (Q.perBranch[st.b.id] || 1); }
  function qDone(st) { st.screen = { kind: 'done', stopped: !!st.stopped }; return st; }
  function qCard(Q, st, id, warm) {
    if (st.cards >= Q.maxCards || st.questions >= Q.maxQuestions) return qProbes(Q, st, true);
    st.cards++;
    if (!has(st.seen, st.b.id)) st.seen.push(st.b.id);
    // the sample: an item of the same level, never the one asked (kept as used, so it is never asked either)
    var list = (Q.items[id] || []).filter(function (it) { return !st.used[it.key]; }), sample = list.length > 1 ? list[0] : null;
    if (sample) st.used[sample.key] = true;
    st.screen = { kind: 'card', skill: id, branch: st.b.id, warm: !!warm, n: st.cards, sample: sample ? { key: sample.key, text: sample.text, textEs: sample.textEs, story: sample.story || null, storyEs: sample.storyEs || null } : null };
    return st;
  }
  function qQuestion(Q, st, id, how) {
    how = how || {};
    if (st.questions >= Q.maxQuestions) return how.probe ? qDone(st) : qProbes(Q, st, true);
    var list = (Q.items[id] || []).filter(function (it) { return !st.used[it.key]; });
    if (!list.length) {
      // no item left: a probe or a second try is simply not asked (nothing is decided); a first question ends the region
      if (how.probe) { st.confirm = st.confirm.filter(function (c) { return c.probe !== id; }); return qProbes(Q, st); }
      if (how.gate) return Q.gates === 'now' ? qEnd(Q, st) : qProbes(Q, st);
      if (how.retry) { st.screen = { kind: 'end', branch: st.b.id }; return st; }
      return qEnd(Q, st);
    }
    var it = list[0];
    st.used[it.key] = true;
    st.questions++;
    if (!how.probe && !how.gate && !has(st.b.asked, id)) st.b.asked.push(id);
    st.screen = { kind: 'question', skill: id, branch: how.branch || (how.probe ? null : st.b.id), key: it.key, text: it.text, textEs: it.textEs, story: it.story || null, storyEs: it.storyEs || null, lines: it.lines == null ? null : it.lines, retry: !!how.retry, probe: !!how.probe, gate: !!how.gate, root: how.root || null };
    return st;
  }
  // a region's Start here candidate: its lowest chain skill not done that is "not yet", or rated "Not sure" / "New to me"
  // after a question in that region (or a Skip at the bottom)
  function qCandidate(Q, st, b, isDone) {
    var c = qChain(Q, b);
    for (var m = 0; m < c.length; m++) {
      if (isDone(c[m])) continue;
      if (st.decided[c[m]] === false) return { id: c[m], why: 'missed' };
      if (RATED[st.ratings[c[m]]] && (st.answered[b] || st.skipped[c[m]])) return { id: c[m], why: st.ratings[c[m]] };
    }
    return null;
  }
  // The gate (a probe on a locked Start here): when a region's Start here skill is locked by a prerequisite that isn't
  // done, one question on that prerequisite (no card; it counts toward maxQuestions, never toward perBranch). Right: it
  // is credited by the credit rule, so the skill opens; missed: nothing is decided, and Start here moves down its route.
  // From a locked Start here skill down through the prerequisites the check-up found missing (a gate missed, or "not
  // yet"), to the skill where Start here would sit; while it is still locked, the next prerequisite to ask about (the
  // deepest first: a right answer credits it and the level under it)
  function qDescend(Q, st, x, isDone) {
    function met(y) { var c = Q.cat.byId[y]; return isDone(y) || !!(c && !c.canFinish); }
    for (var guard = 0; guard < 40; guard++) {
      var c = Q.cat.byId[x], bl = (c ? c.prerequisites : []).filter(function (y) { return !met(y); });
      if (!bl.length) return { at: x, open: true, gate: null };
      // a prerequisite found missing: "not yet", or a gate question on it missed (a missed probe decides nothing)
      var miss = bl.filter(function (y) { return st.decided[y] === false || (st.gated[y] && st.knows[y] === false); }).sort(function (a, b) { return Q.gdepth[b] - Q.gdepth[a] || (a < b ? -1 : 1); });
      if (miss.length) { x = miss[0]; continue; }
      var fresh = bl.filter(function (y) { return !st.gated[y] && (Q.items[y] || []).some(function (it) { return !st.used[it.key]; }); })
        .sort(function (a, b) { return Q.gdepth[b] - Q.gdepth[a] || (a < b ? -1 : 1); });
      return { at: x, open: false, gate: fresh.length ? fresh[0] : null };
    }
    return { at: x, open: false, gate: null };
  }
  // no gate when a region before it already has a Start here under this one: that place comes first anyway, so the
  // question would only add to the student's load (a student who taps "New to me" everywhere gets none)
  function qGate(Q, st, b) {
    var isDone = function (x) { return st.decided[x] === true; }, cand = qCandidate(Q, st, b, isDone);
    if (!cand) return null;
    var under = Q.P.all[cand.id] || [];
    for (var j = 0; j < Q.order.length && Q.order[j] !== b; j++) {
      var c0 = qCandidate(Q, st, Q.order[j], isDone);
      if (c0 && (has(under, c0.id) || has(under, qDescend(Q, st, c0.id, isDone).at))) return null;
    }
    return qDescend(Q, st, cand.id, isDone).gate;
  }
  function qEnd(Q, st) {
    var b = st.b.id, g = Q.gates === 'now' && st.questions < Q.maxQuestions ? qGate(Q, st, b) : null;
    if (g) { st.gated[g] = true; return qQuestion(Q, st, g, { gate: true, branch: b }); }
    if (Q.probes === 'branch' && st.questions < Q.maxQuestions) {
      for (var i = 0; i < st.confirm.length; i++) if (!own(st.decided, st.confirm[i].probe) && (Q.items[st.confirm[i].probe] || []).some(function (it) { return !st.used[it.key]; })) return qQuestion(Q, st, st.confirm[i].probe, { probe: true, root: st.confirm[i].root, branch: b });
    }
    st.screen = { kind: 'end', branch: b };
    return st;
  }
  function qBranch(Q, st) {
    st.bi++;
    if (st.bi >= Q.order.length) { st.b = null; return qProbes(Q, st); }
    var b = Q.order[st.bi], c = qChain(Q, b), live = c.filter(function (x) { return !own(st.decided, x); });
    if (!live.length) return qBranch(Q, st);
    var e = Q.entry[b], ei = c.indexOf(e), entry = live[live.length - 1];
    for (var i = 0; i < live.length; i++) if (c.indexOf(live[i]) >= ei) { entry = live[i]; break; }
    st.b = { id: b, asked: [], entry: entry, warm: live[0] !== entry ? live[0] : null };
    return qCard(Q, st, st.b.warm || entry, !!st.b.warm);
  }
  // the probes, after the last region (or when the cards or questions run out: then none is asked)
  function qProbes(Q, st, out) {
    if (out || st.questions >= Q.maxQuestions) return qDone(st);
    st.b = st.b || { id: null, asked: [] };
    if (Q.gates === 'end') {
      for (var j = 0; j < Math.min(Q.order.length, st.bi + 1); j++) {
        var g = qGate(Q, st, Q.order[j]);
        if (g) { st.gated[g] = true; return qQuestion(Q, st, g, { gate: true, branch: Q.order[j] }); }
      }
    }
    if (Q.probes !== 'end' && Q.probes !== 'branch') return qDone(st);
    for (var i = 0; i < st.confirm.length; i++) {
      var c = st.confirm[i];
      if (!own(st.decided, c.probe)) return qQuestion(Q, st, c.probe, { probe: true, root: c.root });
    }
    return qDone(st);
  }
  // The quick-mode credit rule (step N, the owner's decision): a right answer credits the skill asked; the skills
  // `credit.levels` below it are held, and credited only when a second right answer confirms them: a right answer higher
  // in the same chain, or a right gate question or probe in that region. Full mode keeps its own rule. A skill the
  // student was asked and missed is never credited from another answer (step Q9, qInfer): integers rated "New to me" and
  // missed twice came out as done after one right answer on common factors.
  function qInfer(st, x) { if (!own(st.decided, x) && st.knows[x] !== false) st.decided[x] = true; }
  function qConfirm(Q, st, b, test) {
    for (var i = 0; i < st.holds.length; i++) {
      var hd = st.holds[i];
      if (hd.done || hd.branch !== b || !test(hd)) continue;
      hd.done = true;
      for (var j = 0; j < hd.skills.length; j++) qInfer(st, hd.skills[j]);
    }
  }
  function qCredit(Q, st, id, b) {
    var P = Q.P, i;
    st.decided[id] = true;
    // the level below: its askable skills and the ones between with no fair question (P.bridge)
    var credit = creditOf(P, id).concat(P.bridge[id] || []).filter(function (x, n, all) { return !own(st.decided, x) && all.indexOf(x) === n; });
    if (credit.length) st.holds.push({ root: id, branch: b, skills: credit, done: false });
    if (P.credit && P.credit.confirm) {
      var pr = probeFor(P, st, id);
      if (pr) { st.confirm.push({ root: id, probe: pr.probe }); for (i = 0; i < pr.deep.length; i++) if (!own(st.pending, pr.deep[i])) st.pending[pr.deep[i]] = id; }
    }
    qTidy(Q, st);
  }
  function qTidy(Q, st) {
    var P = Q.P, k, i, x, n;
    for (k in st.pending) if (own(st.pending, k) && own(st.decided, k)) delete st.pending[k];
    st.confirm = st.confirm.filter(function (c) { return !own(st.decided, c.probe); });
    for (i = 0; i < st.confirm.length; i++) {
      for (x = 0, n = 0; x < P.under[st.confirm[i].root].length; x++) if (!own(st.decided, P.under[st.confirm[i].root][x])) n++;
      if (!n) { st.confirm.splice(i, 1); i--; }
    }
  }
  // after a right answer: the next card up the chain, unless the region's climb stops here
  function qClimb(Q, st, id) {
    var c = qChain(Q, st.b.id);
    for (var i = c.indexOf(id) + 1; i < c.length; i++) {
      var a = c[i];
      if (st.decided[a] === true) continue;
      if (st.decided[a] === false || RATED[st.ratings[a]] || qCapped(Q, st)) return qEnd(Q, st);
      return qCard(Q, st, a, false);
    }
    return qEnd(Q, st);
  }
  // the bottom of a chain, rated "Not sure" or "New to me" (step Q9): "Want to try one anyway?" only after "Not sure", and
  // only until the student has said Skip to it once ('until-skip'); else the region ends with no question
  function qBottom(Q, st, id) {
    if (st.ratings[id] === 'not-sure' && (Q.anyway === 'always' || (Q.anyway === 'until-skip' && !st.saidNo))) {
      st.screen = { kind: 'anyway', skill: id, branch: st.b.id };
      return st;
    }
    st.skipped[id] = true;
    return qNothingLeft(Q, st) ? qDone(st) : qEnd(Q, st);
  }
  // Is there nothing left to find? A skill rated "New to me" sits under the first card of every region left, and the last
  // `endAfterNew` cards in a row were all "New to me": the starting point is that skill, whatever those regions would show.
  function qNothingLeft(Q, st) {
    if (!Q.endAfterNew || (st.newRun || 0) < Q.endAfterNew) return false;
    var rest = Q.order.slice(st.bi + 1).map(function (b) { return qChain(Q, b).filter(function (x) { return !own(st.decided, x); })[0]; }).filter(function (x) { return !!x; });
    if (!rest.length) return false;
    for (var id in st.ratings) if (own(st.ratings, id) && st.ratings[id] === 'new' && !own(st.decided, id) && rest.every(function (x) { return has(Q.P.all[x] || [], id); })) return true;
    return false;
  }
  // one step down to a chain skill: its question at once when its card already said "I can do this" (the warm-up)
  function qStepDown(Q, st, id) {
    if (qCapped(Q, st) && !has(st.b.asked, id)) return qEnd(Q, st);
    return st.ratings[id] === 'can' ? qQuestion(Q, st, id) : qCard(Q, st, id, false);
  }
  function quickInit(Q, opts) {
    var st = { decided: {}, pre: [], knows: {}, asked: [], right: [], misses: {}, ratings: {}, skipped: {}, answered: {}, gated: {}, confirm: [], pending: {}, newRun: 0, saidNo: false,
      holds: [], questions: 0, cards: 0, bi: -1, b: null, seen: [], screen: null, stopped: false, used: copy((opts && opts.used) || {}), hist: [] };
    var done = (opts && opts.done) || {};
    for (var id in done) if (own(done, id) && done[id]) { st.decided[id] = true; st.pre.push(id); }
    return qBranch(Q, st);
  }
  function quickAct(Q, state, action) {
    var a = action || {}, used = state.used;
    if (a.type === 'back') {
      if (!state.hist.length) return copy(state);
      var prev = copy(state.hist[state.hist.length - 1]);
      prev.hist = state.hist.slice(0, -1);
      prev.used = copy(used);   // an item asked stays used: a question answered is never asked again
      prev.answeredKeys = copy(state.answeredKeys || {});
      // the question being left unanswered gives its item back (answered items and card samples stay used)
      var cur = state.screen;
      if (cur && cur.kind === 'question' && cur.key && !prev.answeredKeys[cur.key]) delete prev.used[cur.key];
      var ps = prev.screen;
      if (ps && ps.kind === 'question' && prev.answeredKeys[ps.key]) {
        // back to a question already answered: the same skill with a fresh item, or one more step back when none is left
        var fresh = (Q.items[ps.skill] || []).filter(function (it) { return !prev.used[it.key]; })[0];
        if (!fresh) return quickAct(Q, prev, { type: 'back' });
        prev.used[fresh.key] = true;
        prev.screen = merge(ps, { key: fresh.key, text: fresh.text, textEs: fresh.textEs, story: fresh.story || null, storyEs: fresh.storyEs || null });
      }
      return prev;
    }
    var bare = {}, key;
    for (key in state) if (own(state, key) && key !== 'hist') bare[key] = state[key];
    var snap = copy(bare), st = copy(bare), s = st.screen || {}, id = s.skill;
    st.hist = state.hist.concat([snap]);   // earlier snapshots are shared, never changed
    if (a.type === 'stop') { st.stopped = true; st.resumeAt = s.kind; st.resumeSkill = s.skill || null; st.resumeProbe = !!s.probe; return qDone(st); }
    if (a.type === 'resume') {
      if (!st.stopped) return state;
      st.stopped = false;
      st.hist = state.hist.slice();   // Go back after Keep going returns to the screen the student stopped on
      // on at the next card: up the chain from the skill the student stopped on (never that card or question again); a
      // region that had ended goes on to the next region; probes go on with the probes
      if (st.resumeProbe || !st.b || st.b.id === null) return qProbes(Q, st);
      if (st.resumeAt === 'end' || !st.resumeSkill) return qBranch(Q, st);
      // stopped on the warm-up card: on at the region's entry card, as "I can do this" there would have gone
      if (st.resumeSkill === st.b.warm && !own(st.decided, st.b.entry) && st.b.entry !== st.resumeSkill) return qCard(Q, st, st.b.entry, false);
      return qClimb(Q, st, st.resumeSkill);
    }
    if (a.type === 'next' && s.kind === 'end') return qBranch(Q, st);
    if (a.type === 'rate' && s.kind === 'card') {
      if (a.value === 'can') {
        st.ratings[id] = 'can'; st.newRun = 0;
        return s.warm ? (st.decided[st.b.entry] === undefined ? qCard(Q, st, st.b.entry, false) : qEnd(Q, st)) : qQuestion(Q, st, id);
      }
      if (!RATED[a.value]) return state;
      st.ratings[id] = a.value;
      st.newRun = a.value === 'new' ? (st.newRun || 0) + 1 : 0;
      var low = qLower(Q, st, st.b.id, id);
      return low.length ? qStepDown(Q, st, low[0]) : qBottom(Q, st, id);
    }
    if (a.type === 'anyway' && s.kind === 'anyway') {
      if (a.yes) return qQuestion(Q, st, id);
      st.skipped[id] = true; st.saidNo = true;
      return qEnd(Q, st);
    }
    if (a.type === 'answer' && s.kind === 'question') {
      st.asked.push(id); st.newRun = 0;
      // step-asking: a right answer with no step of the student's own, twice (src/asking.js proof; the page asks once for a
      // step before it sends this): `right` is false, so it is a miss like any other; the skill is kept for the record
      if (a.unproven && !a.right) st.unproven = (st.unproven || []).concat([id]);
      st.answeredKeys = st.answeredKeys || {};
      st.answeredKeys[s.key] = true;
      if (s.probe) {
        // a probe: right credits everything still undecided under its root; missed decides nothing
        st.knows[id] = !!a.right;
        if (a.right) {
          st.right.push(id);
          var all = Q.P.under[s.root].concat([s.root]);
          for (var i = 0; i < all.length; i++) {
            if (all[i] === id) st.decided[id] = true; else qInfer(st, all[i]);
            (Q.P.bridge[all[i]] || []).forEach(function (x) { qInfer(st, x); });
          }
          var pb = null;
          st.holds.forEach(function (hd) { if (hd.root === s.root) pb = hd.branch; });
          if (pb !== null) qConfirm(Q, st, pb, function () { return true; });
        }
        st.confirm = st.confirm.filter(function (c) { return c.probe !== id; });
        qTidy(Q, st);
        return Q.probes === 'branch' && s.branch && st.b && st.b.id === s.branch ? qEnd(Q, st) : qProbes(Q, st);
      }
      if (s.gate) {
        st.knows[id] = !!a.right;
        if (a.right) {
          st.right.push(id);
          qConfirm(Q, st, s.branch, function () { return true; });
          qCredit(Q, st, id, s.branch);
        }
        return Q.gates === 'now' ? qEnd(Q, st) : qProbes(Q, st);
      }
      st.answered[st.b.id] = true;
      if (a.right) {
        st.knows[id] = true; st.right.push(id);
        var ch = qChain(Q, st.b.id), at = ch.indexOf(id);
        qConfirm(Q, st, st.b.id, function (hd) { var r = ch.indexOf(hd.root); return r >= 0 && r < at; });
        qCredit(Q, st, id, st.b.id);
        return qClimb(Q, st, id);
      }
      st.misses[id] = (st.misses[id] || 0) + 1;
      if (st.misses[id] < 2) return qQuestion(Q, st, id, { retry: true });   // a miss never decides alone
      st.knows[id] = false;
      st.decided[id] = false;   // only this skill: nothing over it is marked
      var below = qLower(Q, st, st.b.id, id);
      return below.length ? qStepDown(Q, st, below[0]) : qEnd(Q, st);
    }
    return state;
  }
  // How far along the check-up is, 0 to 1, for the pin on the trail (step Q9: it used to count the cards or the questions
  // shown, whichever was ahead, so it stood still for up to five screens and stood near the flag with screens to come).
  // Only what is answered counts: mostly the limit that is nearest (cards, questions, regions), and a little all the
  // answers together, so it moves on nearly every answer. It never goes back except with "Go back". quick.along.
  function quickAlong(Q, st) {
    var k = st.screen && st.screen.kind, q = (st.questions || 0) - (k === 'question' ? 1 : 0), c = (st.cards || 0) - (k === 'card' ? 1 : 0);
    if (k === 'done') return 1;
    var most = Math.max(c / (Q.maxCards || 1), q / (Q.maxQuestions || 1), Math.max(0, st.bi) / (Q.order.length || 1)), all = (c + q) / ((Q.maxCards + Q.maxQuestions) || 1);
    return Math.max(0, Math.min(1, 0.7 * most + 0.3 * all));
  }
  function quickRoute(Q, id) {
    var seen = {}, list = [];
    (function down(k) { var c = Q.cat.byId[k]; (c ? c.prerequisites : []).forEach(function (p) { if (!seen[p]) { seen[p] = true; list.push(p); down(p); } }); }(id));
    list.push(id);
    return list.sort(function (a, b) { return Q.gdepth[a] - Q.gdepth[b] || qUnit(Q, a) - qUnit(Q, b) || (a < b ? -1 : 1); });
  }
  function qUnit(Q, id) { var u = Q.cat.byId[id] && Q.cat.byId[id].unit, i = Q.branchOrder.indexOf(u); return i < 0 ? Q.branchOrder.length : i; }
  // The starting point under a locked skill the student missed (or rated "Not sure" / "New to me"), by the owner's
  // decision of December 2026 (docs/review-2026-12-feel.md, decision 7): the nearest skill under it on the skill map
  // (prerequisite links counted from it, through coming-soon skills) that is not done, can be finished now and is open.
  // Preferred in turn: one no done skill sits over (the student showed what is over it), one in the same branch as the
  // skill missed (diagnostic.quick.start.sameBranch), the fewest links away, then the lowest (global depth, branch order).
  // null when no skill under it fits: the caller keeps the older rule (the lowest open skill on its route).
  function qNearest(Q, from, skip, isDone, open, covered) {
    var dist = {}, queue = [from], fits = [], y, c, m;
    dist[from] = 0;
    while (queue.length) {
      y = queue.shift(); c = Q.cat.byId[y];
      for (m = 0; c && m < c.prerequisites.length; m++) if (!own(dist, c.prerequisites[m])) { dist[c.prerequisites[m]] = dist[y] + 1; queue.push(c.prerequisites[m]); }
    }
    for (y in dist) if (own(dist, y) && y !== from && y !== skip && !isDone(y) && Q.cat.byId[y] && Q.cat.byId[y].canFinish && open(y)) fits.push(y);
    if (!fits.length) return null;
    var unit = Q.cat.byId[from] && Q.cat.byId[from].unit, same = Q.start.sameBranch !== false;
    fits.sort(function (a, b) {
      return (covered(a) ? 1 : 0) - (covered(b) ? 1 : 0) ||
        (same ? (Q.cat.byId[a].unit === unit ? 0 : 1) - (Q.cat.byId[b].unit === unit ? 0 : 1) : 0) ||
        dist[a] - dist[b] || Q.gdepth[a] - Q.gdepth[b] || qUnit(Q, a) - qUnit(Q, b) || (a < b ? -1 : 1);
    });
    return fits[0];
  }
  // Nothing "not yet" (step Q9): where a student starts who answered right, "one step above the highest skill answered right
  // in the chain they got furthest in". The highest skill answered right of each chain, the deepest on the map first; the
  // first of them with an open skill right over it on the map gives that skill (its chain's next one first, then its own
  // branch, then the lowest). When every skill right over them is still locked, the way up from the deepest one: the skill
  // over it with the fewest skills left before it opens, and the nearest open skill under that, as for any other start.
  function qAbove(Q, st, isDone, open, covered) {
    var tops = [], i, x;
    Q.order.forEach(function (b, n) {
      var c = qChain(Q, b), k = c.length - 1;
      while (k >= 0 && !(has(st.right, c[k]) && isDone(c[k]))) k--;
      if (k >= 0) tops.push({ id: c[k], next: c[k + 1] || null, unit: b, n: n });
    });
    tops.sort(function (a, b) { return Q.gdepth[b.id] - Q.gdepth[a.id] || b.n - a.n; });
    function left(y) { return (Q.P.all[y] || []).filter(function (z) { return !isDone(z) && Q.cat.byId[z] && Q.cat.byId[z].canFinish; }).length; }
    function over(T) {
      return Q.cat.ids.filter(function (y) { var c = Q.cat.byId[y]; return c.canFinish && !isDone(y) && has(c.prerequisites, T.id); }).sort(function (a, b) {
        return left(a) - left(b) || (a === T.next ? 0 : 1) - (b === T.next ? 0 : 1) || (Q.cat.byId[a].unit === T.unit ? 0 : 1) - (Q.cat.byId[b].unit === T.unit ? 0 : 1) ||
          Q.gdepth[a] - Q.gdepth[b] || qUnit(Q, a) - qUnit(Q, b) || (a < b ? -1 : 1);
      });
    }
    for (i = 0; i < tops.length; i++) if ((x = over(tops[i]).filter(open)[0])) return { id: x, reason: 'above', branch: tops[i].unit, from: tops[i].id };
    for (i = 0; i < tops.length; i++) if ((x = over(tops[i])[0]) && (x = qNearest(Q, x, tops[i].id, isDone, open, covered))) return { id: x, reason: 'above', branch: tops[i].unit, from: tops[i].id };
    return null;
  }
  function quickResult(Q, st, opts) {
    var P = Q.P, known = {}, notYet = [], id, i;
    for (id in st.decided) {
      if (!own(st.decided, id) || has(st.pre, id)) continue;
      if (st.decided[id]) known[id] = true;   // the level below only once confirmed (held skills stay undecided)
      else notYet.push(id);
    }
    var right = [];
    st.right.forEach(function (x) { if (!has(right, x)) right.push(x); });
    var knownIds = Object.keys(known).sort();
    var isDone = (opts && opts.isDone) || function (x) { return has(st.pre, x) || !!known[x]; };
    var route = (opts && opts.route) || function (x) { return quickRoute(Q, x); };
    function met(x) { var c = Q.cat.byId[x]; return isDone(x) || !!(c && !c.canFinish); }
    function open(x) { var c = Q.cat.byId[x]; return !!c && c.prerequisites.every(met); }
    var doneList = Q.cat.ids.filter(isDone);
    function covered(x) { for (var m = 0; m < doneList.length; m++) if (has(P.all[doneList[m]] || [], x)) return true; return false; }
    var start = [], branches = Q.order.slice(0, Math.min(Q.order.length, st.bi + 1));
    branches.forEach(function (b) {
      var cand = qCandidate(Q, st, b, isDone);
      if (!cand) return;
      var x = cand.id, why = cand.why;
      var dn = qDescend(Q, st, x, isDone), at = dn.at;
      // a locked skill with a Start here from an earlier region under it: that place comes first, so no marker here
      if (!dn.open && start.some(function (s0) { return has(P.all[at] || [], s0.id) || has(P.all[x] || [], s0.id); })) return;
      if (!dn.open) {
        // the nearest open skill under the one the student missed (the owner's decision, December 2026), else as before:
        // the lowest open skill on its route
        var near = Q.start.rule === 'near' ? qNearest(Q, at, x, isDone, open, covered) : null;
        if (near) at = near;
        else {
          var r = route(at).filter(function (y) { return y !== x && !isDone(y) && Q.cat.byId[y] && Q.cat.byId[y].canFinish; });
          var fits = r.filter(open), clear = fits.filter(function (y) { return !covered(y); });
          at = clear[0] || fits[0] || r[0] || at;
        }
      }
      if (!start.some(function (s) { return s.id === at; })) start.push({ id: at, reason: why, branch: b, from: x });
    });
    start.sort(function (a, b) { return Q.gdepth[a.id] - Q.gdepth[b.id] || qUnit(Q, a.id) - qUnit(Q, b.id) || (a.id < b.id ? -1 : 1); });
    var above = !start.length && Q.start.above ? qAbove(Q, st, isDone, open, covered) : null;
    // the gaps found: asked, never answered right, not done, and not where the student starts (the lowest first)
    var missed = st.asked.filter(function (x, n) { return st.asked.indexOf(x) === n && !has(right, x) && !isDone(x) && !(above && above.id === x) && !start.some(function (s) { return s.id === x; }); });
    missed.sort(function (a, b) { return Q.gdepth[a] - Q.gdepth[b] || qUnit(Q, a) - qUnit(Q, b) || (a < b ? -1 : 1); });
    var ratings = { can: [], 'not-sure': [], 'new': [] };
    for (id in st.ratings) if (own(st.ratings, id) && ratings[st.ratings[id]]) ratings[st.ratings[id]].push(id);
    return { known: knownIds, right: right, credited: knownIds.filter(function (x) { return !has(right, x); }), notYet: notYet.sort(),
      asked: st.asked.slice(), questions: st.questions, cards: st.cards, reached: st.seen.slice(), ratings: ratings, startHere: start, above: above, missed: missed,
      canThenStart: start.filter(function (s) { return st.ratings[s.from] === 'can' || st.ratings[s.id] === 'can'; }).map(function (s) { return s.id; }),
      over: !!(st.screen && st.screen.kind === 'done' && !st.stopped), unproven: (st.unproven || []).slice() };
  }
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

  return { plan: plan, engineKind: engineKind, guessable: function (text, kinds) { return guessTest(kinds || CONFIG.diagnostic.guessKinds)(text); }, init: init, next: next, answer: answer, stop: stop, result: result,
    quick: { plan: quickPlan, init: quickInit, act: quickAct, result: quickResult, minutes: quickMinutes, minutesFor: quickMinutesFor, route: quickRoute, along: quickAlong }, config: CONFIG.diagnostic };
}));
