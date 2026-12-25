/*
 * Algebra Step Checker: the game layer of the skill tree (T5). Plain rules over the progress record (src/progress.js)
 * and a small set of game numbers the page keeps for the visit and the save code carries (src/savecode.js):
 *   meta = { xp, streak, streakDay ('YYYY-MM-DD' of the last day that counted), freezes, abilities: [ids and launches] }
 *  - weights(skills, opts): each Algebra I skill's share of the Regents (percent; they add up to 100), from the
 *    `regents` section of src/tree-config.js (a named NYSED source). regentsReady(weights, isDone) -> 0..100.
 *    readyView(weights, isDone, opts) -> { bar, n, from, percent }: how the page shows it (display only): n done skills
 *    that count toward the Regents; bar is true from `readyFrom` of them on (the "Regents ready" bar), else a count.
 *  - path(ids, weights, statusOf, isStuck, startHere): the skills to work on next, best first: open ones before locked
 *    ones, the quick check-up's Start here skills first within a rank (optional, lowest first), then the bigger Regents
 *    share first, never a skill isStuck(id) says is stuck (the wheel-spinning guard, Part 2, item 4a).
 *    The first is "next on your path".
 *  - pace(pathIds, { unit, cat, statusOf }) -> { ids, from, unit, under }: the path steered to the class's unit (ideas
 *    step 5, a ?unit= link): the unit's skills when one can be practiced now ('unit'), else the open skills under them
 *    ('route'), else the path as given ('none'; the page says so in one line). under: the skills of other units that lead
 *    into the unit (not done, under a skill of it that is not done). Never locks anything.
 *  - xp(meta, kind) -> meta with the XP for an attempt, a problem solved with no help ('solvedAlone') or with help
 *    ('solvedWithHelp', smaller, never zero: Part 2, item 5), a done skill, the quest, a launch. XP only ever goes
 *    up: an unknown kind (the old 'fixed' of before step D2 is one) adds nothing, and nothing is taken away.
 *  - namedXp(meta, comparisons, given) -> { meta, xp }: the XP for naming the skills of a problem (Part B): `xp.named`
 *    per match, `xp.namedClose` per close pick, capped at `namedCap` per problem (given: the XP it earned already).
 *  - dayDone(meta, today) -> meta after a day with a problem solved: the streak goes on (a missed day uses a freeze
 *    day, if there is one; otherwise the streak starts again at 1), and a freeze day is earned every `freezeEvery` days.
 *    streakNow(meta, today): the streak as it stands today (0 when it has lapsed with no freeze days to cover it).
 *    carry(meta, today) -> { streak, freezes } for the save code: the same, with the freeze days that cover missed days spent.
 *  - abilitiesFor(isDone) -> the abilities whose skill is done. rocketParts(doneCount) -> parts built (one per done skill).
 *  - rocket(meta, doneCount, launches, streak) -> the rocket's state (part 2, section 7): the parts built, the
 *    upgrades (one every few problems solved: meta.solved, every solve, which is the one count the save code carries,
 *    minus the helped share: credit = solved − helped × (1 − helpedWeight), where helped = meta.helped || 0 is the
 *    page's memory-only count of this visit's solves with help and helpedWeight is `rocket.upgrades.helpedWeight`
 *    (Part 2, item 5); after a save code is loaded helped is 0, so the solves it carries count fully; `next.need`
 *    stays in whole problems), the trail (the streak), the decorations (quests finished:
 *    meta.quests), the stop on the journey (launches), each as a count and a list of ids, and three things to see next:
 *    `next`, the nearest small upgrade { kind: 'problem' | 'quest' | 'streak', need, id } (the pick rotates among the
 *    equally near ones with the problems solved; the next part when every small upgrade is built), `nextPart`
 *    (the part one more done skill adds, or a star when all are built) and `nextTrip` (the next stop, null at the last).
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
  // how the page shows "Regents ready" (December 2026 review, proposal 1.5): a count of the done skills that carry a
  // Regents weight until `readyFrom` of them are done, then the percentage bar. Display only: the weights and
  // regentsReady() are as before. opts.from overrides `readyFrom` (tests).
  function readyView(w, isDone, opts) {
    var n = 0, from = opts && typeof opts.from === 'number' ? opts.from : G.readyFrom;
    for (var id in w) if (Object.prototype.hasOwnProperty.call(w, id) && w[id] > 0 && isDone(id)) n++;
    from = Math.max(0, Math.floor(Number(from) || 0));
    return { bar: n >= from, n: n, from: from, percent: regentsReady(w, isDone) };
  }
  // startHere (step N, optional): the quick check-up's Start here skills, lowest first (global depth, then branch order, as
  // src/diagnostic.js quick result() sorts them); within one rank they come first, in that order. Without it, as before.
  // the statuses of a done skill (src/progress.js isDone): 'today' (step C2) is done on one day only, and is never "next"
  function doneNow(s) { return s === 'done' || s === 'today' || s === 'refresh'; }
  function path(ids, w, statusOf, isStuck, startHere) {
    var sh = startHere instanceof Array ? startHere : [];
    function shRank(id) { var i = sh.indexOf(id); return i < 0 ? sh.length : i; }
    var rank = { refresh: 0, working: 1, open: 1, locked: 3 };
    // every skill with a Regents weight, plus the ones open now even without one (the foundations, section 5): a student
    // always has a next skill to work on; a skill the wheel-spinning guard marked stuck (Part 2, item 4a) is left out
    // while it is stuck (isStuck(id), optional), so the path, the quest and "next on your path" stop serving it
    return ids.filter(function (id) { var s = statusOf(id); return (w[id] || s === 'open' || s === 'working') && rank.hasOwnProperty(s) && s !== 'refresh' && !(isStuck && isStuck(id)); })
      .sort(function (a, b) { return rank[statusOf(a)] - rank[statusOf(b)] || shRank(a) - shRank(b) || (w[b] || 0) - (w[a] || 0) || ids.indexOf(a) - ids.indexOf(b); });
  }
  // Class pacing (ideas step 5): a ?unit= link names the region (unit) the class is on, and the path follows it. Nothing is
  // locked by it; only the pick of "next on your path", today's quest and "Today's session" changes.
  // pace(pathIds, o) -> { ids, from, unit, under }. pathIds: path()'s list (never a done, refreshing, coming-soon or stuck
  // skill); o.unit: the region id; o.cat: the catalog (src/progress.js: each skill's unit and prerequisites); o.statusOf(id).
  //   under:        the skills of other units that lead into the unit: not done, and under a skill of the unit that is
  //                 not done through skills that are not done (a done skill is in place already, so what sits under it
  //                 opens nothing more in the unit), each with its fewest links up to the unit ({ id: links })
  //   from 'unit':  a skill of the unit on the path can be practiced now (open or working): ids are the path's skills of
  //                 the unit, in the path's order
  //   from 'route': none can yet (they are locked): ids are the path's open or working skills of `under`, the fewest
  //                 links up to the unit first, then in the path's order, and after them the unit's own skills on the path
  //   from 'none':  neither (the unit has nothing left to work on now): ids are the path as given; the page says so in
  //                 one line
  //   from null:    no unit, or a unit the catalog has no skill of: the path as given
  function pace(pathIds, o) {
    o = o || {};
    var list = (pathIds || []).slice(), cat = o.cat, unit = typeof o.unit === 'string' ? o.unit : null;
    var statusOf = typeof o.statusOf === 'function' ? o.statusOf : function () { return null; };
    var unitOf = function (id) { var c = cat && cat.byId && cat.byId[id]; return c ? c.unit : null; };
    var own = cat && cat.ids ? cat.ids.filter(function (id) { return unitOf(id) === unit; }) : [];
    if (!unit || !own.length) return { ids: list, from: null, unit: null, under: {} };
    var now = function (id) { var s = statusOf(id); return s === 'open' || s === 'working'; };
    var notDone = function (id) { return !doneNow(statusOf(id)); };
    // the skills under the unit's skills not done yet, reached through skills not done (prerequisites at any depth), each
    // with its fewest links up to one
    var dist = {}, queue = own.filter(notDone), at = 0, under = {};
    queue.forEach(function (id) { dist[id] = 0; });
    while (at < queue.length) {
      var c = cat.byId[queue[at++]], d = dist[c.id] + 1;
      (c.prerequisites || []).forEach(function (p) {
        if (cat.byId[p] && !Object.prototype.hasOwnProperty.call(dist, p) && notDone(p)) { dist[p] = d; queue.push(p); }
      });
    }
    Object.keys(dist).forEach(function (x) { if (dist[x] > 0 && unitOf(x) !== unit) under[x] = dist[x]; });
    var mine = list.filter(function (id) { return unitOf(id) === unit; });
    if (mine.some(now)) return { ids: mine, from: 'unit', unit: unit, under: under };
    // the nearest first (a skill right under the unit before one far down), then the path's order
    var route = list.filter(function (x) { return Object.prototype.hasOwnProperty.call(under, x) && now(x); })
      .sort(function (a, b) { return under[a] - under[b] || list.indexOf(a) - list.indexOf(b); });
    if (route.length) return { ids: route.concat(mine), from: 'route', unit: unit, under: under };
    return { ids: list, from: 'none', unit: unit, under: under };
  }

  // "Next on your path" beside "You are here" (step R7, after review): what comes after the skill `cur` the student is on.
  // nextUp(cur, o) -> { id, kind } or null. o: cat (src/progress.js catalog), statusOf(id), path (the page's path: never a
  // done or stuck skill), steer (a class unit steers the path: its skills come first).
  //   kind 'opens':  a skill that finishing `cur` opens: `cur` is the only skill it still needs. The path's own unit first
  //                  while it steers, then cur's region, then the path's order
  //   kind 'region': with none, the next skill of cur's region that can be practiced now, in the path's order
  //   kind 'also':   with neither, another skill that can be practiced now, wherever it is: "Also open", never "next"
  // A student working on systems is never sent "next" to integers.
  function nextUp(cur, o) {
    o = o || {};
    var cat = o.cat, path = o.path || [], statusOf = typeof o.statusOf === 'function' ? o.statusOf : function () { return null; };
    if (!cur || !cat || !cat.byId || !cat.byId[cur]) return null;
    var unit = cat.byId[cur].unit;
    var past = function (id) { var s = statusOf(id); return doneNow(s) || s === 'soon'; };   // (a coming-soon skill never blocks)
    var now = function (id) { var s = statusOf(id); return s === 'open' || s === 'working'; };
    var at = function (id) { var i = path.indexOf(id); return i < 0 ? path.length + cat.ids.indexOf(id) : i; };
    var opens = cat.ids.filter(function (id) {
      var needs = cat.byId[id].prerequisites || [];
      return needs.indexOf(cur) >= 0 && !past(id) && needs.every(function (p) { return p === cur || !cat.byId[p] || past(p); });
    }).sort(function (a, b) {
      var steer = o.steer ? (path.indexOf(a) < 0 ? 1 : 0) - (path.indexOf(b) < 0 ? 1 : 0) : 0;
      return steer || (cat.byId[a].unit === unit ? 0 : 1) - (cat.byId[b].unit === unit ? 0 : 1) || at(a) - at(b);
    });
    if (opens.length) return { id: opens[0], kind: 'opens' };
    var rest = path.filter(function (id) { return id !== cur && cat.byId[id] && now(id); });
    var near = rest.filter(function (id) { return cat.byId[id].unit === unit; });
    if (near.length) return { id: near[0], kind: 'region' };
    return rest.length ? { id: rest[0], kind: 'also' } : null;
  }

  function xp(meta, kind) {
    var m = copy(meta);
    m.xp = (m.xp || 0) + (G.xp[kind] || 0);
    return m;
  }
  // Naming the skills (Part B): the XP a comparison earns (src/steps.js compareSkills: one, a list of them, or their
  // results), `xp.named` per match and `xp.namedClose` per close pick, at most `namedCap` for the problem counting the
  // `given` XP it already earned from naming. A result with `from` (the whole problem's match of a skill a step named as
  // close or different) earns only the difference: an upgrade, never the same skill paid twice.
  // -> { meta (XP up, never down), xp: the XP added }. Nothing else counts.
  function namedXp(meta, comparisons, given) {
    var list = [], gained = 0, m = copy(meta);
    var worth = function (r) { return r === 'match' ? (G.xp.named || 0) : r === 'close' ? (G.xp.namedClose || 0) : 0; };
    var add = function (c) {
      if (!c) return;
      if (c instanceof Array) { c.forEach(add); return; }
      if (c.results instanceof Array) { c.results.forEach(add); return; }
      if (typeof c.result === 'string') list.push(c);
    };
    add(comparisons);
    list.forEach(function (c) { gained += Math.max(0, worth(c.result) - (typeof c.from === 'string' ? worth(c.from) : 0)); });
    var room = Math.max(0, (typeof G.namedCap === 'number' ? G.namedCap : Infinity) - Math.max(0, Number(given) || 0));
    gained = Math.max(0, Math.min(gained, room));
    m.xp = (m.xp || 0) + gained;
    return { meta: m, xp: gained };
  }
  // a streak day after today (a device clock that was ahead, or is behind now) counts as today: never a negative gap
  // that hands out freeze days (review 8-7)
  function gapTo(day, today) { var g = days(day, today); return g === null ? null : Math.max(0, g); }
  function streakNow(meta, today) {
    var gap = gapTo(meta.streakDay, today);
    if (!meta.streak || gap === null) return 0;
    if (gap <= 1) return meta.streak;
    return gap - 1 <= Math.min(G.streak.maxFreezes, meta.freezes || 0) ? meta.streak : 0;
  }
  function dayDone(meta, today) {
    var m = copy(meta), gap = gapTo(m.streakDay, today);
    m.usedFreezes = 0;
    if (gap === 0 && m.streak) { m.streakDay = today; m.freezes = Math.min(G.streak.maxFreezes, m.freezes || 0); return m; }
    if (!m.streak || gap === null) m.streak = 1;
    else if (gap === 1) m.streak += 1;
    else if (gap - 1 <= (m.freezes || 0)) { m.usedFreezes = gap - 1; m.freezes -= gap - 1; m.streak += 1; }
    else m.streak = 1;
    m.streakDay = today;
    if (m.streak % G.streak.freezeEvery === 0) m.freezes = (m.freezes || 0) + 1;
    m.freezes = Math.min(G.streak.maxFreezes, m.freezes || 0);   // never over the maximum, by any path (review 8-7)
    return m;
  }
  // the streak and freeze days as they stand today, for the save code (review 14c-1): dayDone() without the new day, so
  // a lapsed streak is 0 and the missed days a freeze day covers spend it; never adds a day. { streak, freezes }
  function carry(meta, today) {
    var gap = gapTo(meta.streakDay, today), streak = meta.streak || 0, freezes = Math.min(G.streak.maxFreezes, meta.freezes || 0);
    if (!streak || gap === null) return { streak: 0, freezes: freezes };
    if (gap <= 1) return { streak: streak, freezes: freezes };
    if (gap - 1 <= freezes) return { streak: streak, freezes: freezes - (gap - 1) };
    return { streak: 0, freezes: freezes };
  }
  function abilitiesFor(isDone) {
    return G.abilities.filter(function (a) { return isDone(a.skill); }).map(function (a) { return a.id; });
  }
  function rocketParts(doneCount) { return Math.min(Math.max(0, doneCount || 0), G.rocket.parts.length); }
  function rocket(meta, doneCount, launches, streak) {
    var R = G.rocket, solved = Math.max(0, (meta && meta.solved) || 0), quests = Math.max(0, (meta && meta.quests) || 0);
    // the helped share (Part 2, item 5): a solve with help counts helpedWeight of a problem toward an upgrade, never
    // less than 0 (a weight missing from the config counts every solve fully, as before)
    var helped = Math.min(solved, Math.max(0, (meta && meta.helped) || 0));
    var hw = typeof R.upgrades.helpedWeight === 'number' ? Math.min(1, Math.max(0, R.upgrades.helpedWeight)) : 1;
    var credit = solved - helped * (1 - hw);
    var parts = rocketParts(doneCount), stars = Math.max(0, (doneCount || 0) - R.parts.length);
    var upgrades = Math.min(Math.floor(credit / R.upgrades.every + 1e-9), R.upgrades.list.length);
    // problems still to solve (with no help) for the next upgrade: whole problems
    var toNext = Math.max(1, Math.ceil(R.upgrades.every - (credit % R.upgrades.every) - 1e-9));
    var trail = Math.min(Math.floor((streak || 0) / R.trail.perDays), R.trail.max);
    var decorations = Math.min(quests, R.decorations.list.length);
    var stop = Math.min(launches || 0, R.stops.length - 1);
    // the nearest next upgrade: the fewest things to do, measured in problems (R.costs: a skill, a quest, a mission; a
    // streak day one each); among the equally near ones the pick rotates
    // with the problems solved, so the line under the rocket changes as the student plays
    var options = [];
    if (upgrades < R.upgrades.list.length) options.push({ kind: 'problem', need: toNext, id: R.upgrades.list[upgrades], cost: toNext });
    if (parts < R.parts.length) options.push({ kind: 'skill', need: 1, id: R.parts[parts], cost: R.costs.skill });
    else options.push({ kind: 'skill', need: 1, id: 'star', cost: R.costs.skill });
    if (decorations < R.decorations.list.length) options.push({ kind: 'quest', need: 1, id: R.decorations.list[decorations], cost: R.costs.quest });
    if (trail < R.trail.max) { var days = R.trail.perDays - ((streak || 0) % R.trail.perDays); options.push({ kind: 'streak', need: days, id: 'flame', cost: days }); }
    if (stop < R.stops.length - 1) options.push({ kind: 'launch', need: 1, id: R.stops[stop + 1], cost: R.costs.launch });
    var small = options.filter(function (o) { return o.kind !== 'skill' && o.kind !== 'launch'; }), best = null, i;
    for (i = 0; i < small.length; i++) if (best === null || small[i].cost < best) best = small[i].cost;
    var near = small.filter(function (o) { return o.cost === best; });
    var next = near.length ? near[solved % near.length] : null;
    if (next) next = { kind: next.kind, need: next.need, id: next.id };
    // the next part (a skill done) is always in view too, and the next trip until the last stop
    var nextPart = { kind: 'skill', need: 1, id: parts < R.parts.length ? R.parts[parts] : 'star' };
    var nextTrip = stop < R.stops.length - 1 ? { kind: 'launch', need: 1, id: R.stops[stop + 1] } : null;
    return { parts: parts, partsAll: R.parts.length, partIds: R.parts.slice(0, parts), stars: stars,
      upgrades: upgrades, upgradesAll: R.upgrades.list.length, upgradeIds: R.upgrades.list.slice(0, upgrades), solved: solved, helped: helped, credit: credit, helpedWeight: hw, every: R.upgrades.every,
      trail: trail, trailMax: R.trail.max, decorations: decorations, decorationsAll: R.decorations.list.length, decorationIds: R.decorations.list.slice(0, decorations),
      stop: stop, stopId: R.stops[stop], stops: R.stops.slice(), next: next || nextPart, nextPart: nextPart, nextTrip: nextTrip };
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

  return { weights: weights, regentsReady: regentsReady, readyView: readyView, path: path, pace: pace, nextUp: nextUp, xp: xp, namedXp: namedXp, dayDone: dayDone, streakNow: streakNow, carry: carry, abilitiesFor: abilitiesFor,
    rocketParts: rocketParts, rocket: rocket, bosses: bosses, quest: quest, category: category, days: days, config: G };
}));
