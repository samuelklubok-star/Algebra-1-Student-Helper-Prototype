/*
 * Algebra Step Checker: the game layer of the skill tree (T5). Plain rules over the progress record (src/progress.js)
 * and a small set of game numbers the page keeps for the visit and the save code carries (src/savecode.js):
 *   meta = { xp, streak, streakDay ('YYYY-MM-DD' of the last day that counted), freezes, abilities: [ids and launches] }
 *  - weights(skills, opts): each Algebra I skill's share of the Regents (percent; they add up to 100), from the
 *    `regents` section of src/tree-config.js (a named NYSED source). regentsReady(weights, isDone) -> 0..100.
 *  - path(ids, weights, statusOf): the skills to work on next, best first: open ones before locked ones, the bigger
 *    Regents share first. The first is "next on your path".
 *  - xp(meta, kind) -> meta with the XP for an attempt, a fixed line, a solved problem, a done skill, the quest, a launch.
 *  - dayDone(meta, today) -> meta after a day with a problem solved: the streak goes on (a missed day uses a freeze
 *    day, if there is one; otherwise the streak starts again at 1), and a freeze day is earned every `freezeEvery` days.
 *    streakNow(meta, today): the streak as it stands today (0 when it has lapsed with no freeze days to cover it).
 *  - abilitiesFor(isDone) -> the abilities whose skill is done. rocketParts(doneCount) -> 0..8.
 *  - bosses(cat, isDone, meta): each branch's boss: 'locked' (skills to finish first), 'ready', or 'launched'.
 *  - quest(today, pathIds, freshest): the day's quest: the next skill on the path, and the least fresh done skill.
 * Every result is new data; nothing given is changed. No DOM, storage, clock or network (the page passes today's
 * date). UMD (window.StepCheckGame). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'));
  else root.StepCheckGame = factory(root.StepCheckTreeConfig);
}(typeof self !== 'undefined' ? self : this, function (CONFIG) {
  'use strict';

  var G = CONFIG.game, BONUS = /\[enrichment\]\s*$/;
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function days(from, to) {
    var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(from || ''), b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(to || '');
    if (!a || !b) return null;
    return Math.round((Date.UTC(+b[1], b[2] - 1, +b[3]) - Date.UTC(+a[1], a[2] - 1, +a[3])) / 86400000);
  }
  function category(skill) {
    var st = skill.standards || [];
    for (var i = 0; i < st.length; i++) { var m = /^AI-([NAFS])\./.exec(st[i]); if (m) return m[1]; }
    return null;
  }
  function counts(skill) { return skill.unit !== CONFIG.roots && !BONUS.test(skill.name) && !!category(skill); }

  function weights(skills) {
    var cats = G.regents.categories, by = {}, mid = {}, total = 0, k, out = {};
    skills.forEach(function (s) { if (counts(s)) { var c = category(s); (by[c] = by[c] || []).push(s.id); } });
    for (k in cats) if (Object.prototype.hasOwnProperty.call(cats, k)) { mid[k] = (cats[k][0] + cats[k][1]) / 2; if (by[k]) total += mid[k]; }
    for (k in by) if (Object.prototype.hasOwnProperty.call(by, k)) by[k].forEach(function (id) { out[id] = mid[k] / total * 100 / by[k].length; });
    return out;
  }
  function regentsReady(w, isDone) {
    var sum = 0;
    for (var id in w) if (Object.prototype.hasOwnProperty.call(w, id) && isDone(id)) sum += w[id];
    return Math.min(100, Math.round(sum));
  }
  function path(ids, w, statusOf) {
    var rank = { refresh: 0, working: 1, open: 1, locked: 3 };
    // every skill with a Regents weight, plus the ones open now even without one (the foundations, section 5): a student
    // always has a next skill to work on
    return ids.filter(function (id) { var s = statusOf(id); return (w[id] || s === 'open' || s === 'working') && rank.hasOwnProperty(s) && s !== 'refresh'; })
      .sort(function (a, b) { return rank[statusOf(a)] - rank[statusOf(b)] || (w[b] || 0) - (w[a] || 0) || ids.indexOf(a) - ids.indexOf(b); });
  }

  function xp(meta, kind) {
    var m = copy(meta);
    m.xp = (m.xp || 0) + (G.xp[kind] || 0);
    return m;
  }
  function streakNow(meta, today) {
    var gap = days(meta.streakDay, today);
    if (!meta.streak || gap === null) return 0;
    if (gap <= 1) return meta.streak;
    return gap - 1 <= (meta.freezes || 0) ? meta.streak : 0;
  }
  function dayDone(meta, today) {
    var m = copy(meta), gap = days(m.streakDay, today);
    m.usedFreezes = 0;
    if (gap === 0) return m;
    if (!m.streak || gap === null) m.streak = 1;
    else if (gap === 1) m.streak += 1;
    else if (gap - 1 <= (m.freezes || 0)) { m.usedFreezes = gap - 1; m.freezes -= gap - 1; m.streak += 1; }
    else m.streak = 1;
    m.streakDay = today;
    if (m.streak % G.streak.freezeEvery === 0) m.freezes = Math.min(G.streak.maxFreezes, (m.freezes || 0) + 1);
    return m;
  }
  function abilitiesFor(isDone) {
    return G.abilities.filter(function (a) { return isDone(a.skill); }).map(function (a) { return a.id; });
  }
  function rocketParts(doneCount) {
    var n = 0;
    for (var i = 0; i < G.rocket.parts.length; i++) if (doneCount >= G.rocket.parts[i]) n++;
    return n;
  }
  function bosses(cat, unitOf, isDone, meta) {
    return G.bosses.map(function (b) {
      var need = cat.ids.filter(function (id) { return unitOf(id) === b.branch && cat.byId[id].canFinish; });
      var left = need.filter(function (id) { return !isDone(id); });
      var launched = (meta.abilities || []).indexOf('launch-' + b.branch) >= 0;
      return { branch: b.branch, problem: b.problem, problems: (b.problems || [b.problem]).slice(), need: need, left: left, status: launched ? 'launched' : left.length || !need.length ? 'locked' : 'ready' };
    });
  }
  function quest(today, pathIds, leastFresh) {
    return { day: today, skill: pathIds[0] || null, need: G.quest.problems, refresh: leastFresh || null, solved: 0, refreshed: false, done: false };
  }

  return { weights: weights, regentsReady: regentsReady, path: path, xp: xp, dayDone: dayDone, streakNow: streakNow, abilitiesFor: abilitiesFor,
    rocketParts: rocketParts, bosses: bosses, quest: quest, category: category, days: days, config: G };
}));
