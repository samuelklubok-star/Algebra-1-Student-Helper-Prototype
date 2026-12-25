/*
 * Algebra Step Checker: the skill tree explorer (dist/tree-explorer.html), a clickable mockup of a redesigned skill tree
 * made from the real skill map, with everything open so teachers and the owner can audit the skills, the branches, the
 * links, the standards and which practice problems land where. It is not the student app and changes nothing in it.
 *  - model(data, opts): everything the page shows, as plain data, from the blob scripts/tree-explorer-data.js builds:
 *    the regions (Ground work and the ten branches) in tiers, each branch's climb (a skill's row is its depth among
 *    same-branch prerequisites, then `order`), the same-branch lines, the cross-branch chips, the roads between regions
 *    (main roads with `roads.main` links or more, plus each region's strongest road when it has no main road), the map
 *    geometry (no two roads cross, no road runs under a card), the problems, the audit flags, the standards coverage.
 *    Which skills can be practiced now is src/progress.js catalog()'s answer (the real rules).
 *  - ancestors(M, id) / descendants(M, id): everything a skill needs, all the way down, and everything it opens, across
 *    branches. route(M, id): the goal route, from the bottom of the map up to the skill. light(M, kind, id): what to
 *    light for a skill, a goal, a problem or a standard. filter(M, id), search(M, text), miniMap(M, unit, id).
 *  - studentStates(M, exampleId): labeled example progress (not real data), made by sending real events through
 *    src/progress.js (`step`, `status`, `view`) with the rules of src/tree-config.js; the recommended next skill is
 *    src/game.js path()'s first.
 *  - notesText(M, notes): the audit notes as plain text (skill id, name, note; then standards).
 *  - pageData(src): the same blob from what the student page already carries (the skill map, the Spanish names, the
 *    branch names, the bank and pool problems, the catalog), so the page inlines no second copy of anything.
 *    realStates(M, fns): the student's real states, in the shape studentStates() gives: each skill's src/progress.js
 *    status and view, and next on the path (src/game.js path()'s first, which the page works out).
 *  - mount(doc, data, opts): the only DOM code (createElement and textContent, never innerHTML with data). Audit mode
 *    (dist/tree-explorer.html) by default; opts.mode 'student' is the student page's tree tab (src/app.js): no audit
 *    pieces at all (flags, notes, problems, standards, example progress), every word from opts.t (src/strings.js, English
 *    and Spanish), the real progress (opts.states), the page's own skill panel in the side drawer (opts.details),
 *    markers for the rocket, the missions and the quest (opts.markers), coming soon behind its switch, and hash links
 *    applied at once (history.pushState, no reload). A later caller can open it as a skill picker (api.pick).
 * Nothing is stored or sent: notes live in memory and are copied only when the reader asks. No clock (the examples are
 * read on the config's day), no storage, no network.
 * Numbers, tiers, tokens and words: src/tree-explorer-config.js. UMD (window.StepCheckTreeExplorer). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-explorer-config.js'), require('./tree-config.js'), require('./progress.js'), require('./game.js'));
  else root.StepCheckTreeExplorer = factory(root.StepCheckTreeExplorerConfig, root.StepCheckTreeConfig, root.StepCheckProgress, root.StepCheckGame);
}(typeof self !== 'undefined' ? self : this, function (CONFIG, TREE, PG, GM) {
  'use strict';

  // ------------------------------------------------------------------ helpers
  function isObj(x) { return x && typeof x === 'object' && !(x instanceof Array); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over || {}) if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    return out;
  }
  function has(list, x) { return list.indexOf(x) >= 0; }
  function keys(o) { var out = []; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) out.push(k); return out; }
  function norm(t) {
    var s = String(t || '').toLowerCase(), from = 'áàäâãéèëêíìïîóòöôõúùüûñç', to = 'aaaaaeeeeiiiiooooouuuunc', out = '';
    for (var i = 0; i < s.length; i++) { var j = from.indexOf(s.charAt(i)); out += j >= 0 ? to.charAt(j) : s.charAt(i); }
    return out;
  }
  function sum(list) { var n = 0; for (var i = 0; i < list.length; i++) n += list[i]; return n; }
  function pairKey(a, b) { return a < b ? a + '~' + b : b + '~' + a; }

  // ------------------------------------------------------------------ the model
  function model(data, opts) {
    opts = opts || {};
    var C = merge(CONFIG, opts.config || {});
    var lang = opts.lang === 'es' ? 'es' : 'en';
    var M = { C: C, lang: lang, data: data, ids: [], skills: {}, units: [], regions: {}, edges: [], chips: [], problems: [], problemById: {}, mistakes: data.mistakes || {} };
    var BONUS = /\s*\[enrichment\]\s*$/;
    var es = data.skillsEs || {}, i, j;
    // the short student names (step Q16; tree.shortNames in src/tree-config.js, or opts.shortNames): `plain` is the name a
    // student reads on a card, in a label and in a sentence; `name` stays the long one (the audit page, the search)
    var short = opts.shortNames === undefined ? !!(TREE.tree && TREE.tree.shortNames) : !!opts.shortNames;
    // regions, in the student tree's branch order (src/tree-config.js), Ground work first
    var order = [TREE.roots].concat(TREE.branches);
    data.skills.forEach(function (s) { if (!has(order, s.unit)) order.push(s.unit); });
    M.units = order.filter(function (u) { return data.skills.some(function (s) { return s.unit === u; }); });
    M.branchOrder = M.units.slice(1);
    var tierOf = {};
    C.tiers.forEach(function (list, t) { list.forEach(function (u) { tierOf[u] = t; }); });
    M.units.forEach(function (u, k) {
      var spec = C.regions[u] || {};
      M.regions[u] = { id: u, index: k, name: (data.branchNames[lang] || {})[u] || data.branchNames.en[u] || u, nameEn: data.branchNames.en[u] || u,
        tier: tierOf.hasOwnProperty(u) ? tierOf[u] : C.tiers.length - 1, token: spec.token || '--r-other', icon: spec.icon || { text: '•' }, skills: [], boss: null };
    });
    // skills
    data.skills.forEach(function (s) {
      var e = es[s.id] || {};
      M.ids.push(s.id);
      var shown = lang === 'es' && e.name ? e.name : s.name, brief = (lang === 'es' && e.name ? e.shortName : s.shortName) || '';
      M.skills[s.id] = { id: s.id, unit: s.unit, order: s.order, nameEn: s.name, name: shown, plain: short && brief ? brief : String(shown).replace(BONUS, ''), short: brief, shortEn: s.shortName || '', desc: lang === 'es' && e.studentDescription ? e.studentDescription : s.studentDescription,
        descEn: s.studentDescription, standards: s.standards.slice(), engine: s.engineSupport, prereqs: s.prerequisites.slice(), opens: [], mistakes: s.commonMistakes.slice(),
        reviewNotes: s.reviewNotes || '', enrichment: /\[enrichment\]/.test(s.name) || /\[enrichment\]/.test(s.reviewNotes || ''), main: [], also: [],
        items: (data.counts.items || {})[s.id] || 0, examples: (data.counts.examples || {})[s.id] || 0,
        warmups: s.commonMistakes.reduce(function (n, m) { return n + ((data.counts.warmups || {})[m] || 0); }, 0),
        dropped: (data.dropped || {})[s.id] || [] };
    });
    M.ids.forEach(function (id) { M.skills[id].prereqs.forEach(function (p) { if (M.skills[p]) M.skills[p].opens.push(id); }); });
    // the real rules: which skills can be practiced now (src/progress.js catalog)
    M.cat = opts.cat || PG.catalog(data.skills, data.problems, data.typedSkillIds || []);
    M.ids.forEach(function (id) { M.skills[id].canFinish = !!(M.cat.byId[id] && M.cat.byId[id].canFinish); });
    // problems
    data.problems.forEach(function (p) {
      var q = { id: p.id, text: p.text || '', title: p.title || '', story: p.story || '', skills: (p.skills || []).filter(function (id) { return !!M.skills[id]; }), mistake: p.mistake || null, pool: !!p.pool, flags: [] };
      q.main = q.skills[0] || null;
      q.unit = q.main ? M.skills[q.main].unit : null;
      M.problems.push(q);
      M.problemById[q.id] = q;
      q.skills.forEach(function (id, k) { M.skills[id][k ? 'also' : 'main'].push(q.id); });
    });
    // same-branch depth (a skill's row in its branch's climb), global depth (for the goal route)
    var depth = {}, gdepth = {};
    function sameDepth(id, seen) {
      if (depth.hasOwnProperty(id)) return depth[id];
      seen = seen || {};
      if (seen[id]) return 0;   // scripts/check-skills.js keeps the map free of loops; this only stops one from running forever
      seen[id] = true;
      var s = M.skills[id], d = 0;
      s.prereqs.forEach(function (p) { if (M.skills[p] && M.skills[p].unit === s.unit) d = Math.max(d, sameDepth(p, seen) + 1); });
      return (depth[id] = d);
    }
    function allDepth(id, seen) {
      if (gdepth.hasOwnProperty(id)) return gdepth[id];
      seen = seen || {};
      if (seen[id]) return 0;
      seen[id] = true;
      var d = 0;
      M.skills[id].prereqs.forEach(function (p) { if (M.skills[p]) d = Math.max(d, allDepth(p, seen) + 1); });
      return (gdepth[id] = d);
    }
    M.ids.forEach(function (id) { M.skills[id].depth = sameDepth(id); M.skills[id].gdepth = allDepth(id); });
    M.ids.forEach(function (id) { var s = M.skills[id]; M.regions[s.unit].skills.push(id); });
    M.units.forEach(function (u) {
      var R = M.regions[u];
      R.skills.sort(function (a, b) { return M.skills[a].depth - M.skills[b].depth || M.skills[a].order - M.skills[b].order || (a < b ? -1 : 1); });
      R.rows = [];
      R.skills.forEach(function (id) { var d = M.skills[id].depth; (R.rows[d] = R.rows[d] || []).push(id); });
      for (j = 0; j < R.rows.length; j++) R.rows[j] = R.rows[j] || [];
      R.depth = R.rows.length - 1;
      R.practice = R.skills.filter(function (id) { return M.skills[id].canFinish; }).length;
      R.soon = R.skills.length - R.practice;
      var probs = {};
      R.skills.forEach(function (id) { M.skills[id].main.forEach(function (p) { probs[p] = true; }); });
      R.problems = keys(probs).length;
    });
    // the boss missions (src/tree-config.js game.bosses)
    ((GM && GM.config && GM.config.bosses) || []).forEach(function (b) { if (M.regions[b.branch]) M.regions[b.branch].boss = { problem: b.problem, problems: (b.problems || [b.problem]).slice() }; });
    // lines in a branch, chips across branches
    M.ids.forEach(function (id) {
      var s = M.skills[id];
      s.chips = [];
      s.prereqs.forEach(function (p) {
        if (!M.skills[p]) return;
        if (M.skills[p].unit === s.unit) M.edges.push({ from: p, to: id, unit: s.unit });
        else { var c = { skill: id, needs: p, unit: M.skills[p].unit }; M.chips.push(c); s.chips.push(c); }
      });
    });
    M.links = { total: M.edges.length + M.chips.length, same: M.edges.length, cross: M.chips.length };
    M.roads = roads(M, C);
    M.map = mapLayout(M, C);
    M.flags = flags(M);
    M.standards = standards(M, data.standards || { standards: [] });
    M.oddities = oddities(M);
    return M;
  }

  // ------------------------------------------------------------------ roads
  // Cross-branch link counts between two regions (either direction), Ground work left out. Main roads: `roads.main`
  // links or more. A region with no main road gets its strongest road; a tie goes to the partner first in the branch
  // order (src/tree-config.js `branches`), then by id.
  function roads(M, C) {
    var counts = {}, list = [], root = M.units[0];
    M.chips.forEach(function (c) {
      var a = M.skills[c.skill].unit, b = c.unit;
      if (a === root || b === root) return;
      var k = pairKey(a, b);
      if (!counts[k]) counts[k] = { a: a < b ? a : b, b: a < b ? b : a, count: 0, ab: 0, ba: 0 };
      counts[k].count++;
      if (a < b) counts[k].ab++; else counts[k].ba++;   // ab: links where the first region's skill needs the second's
    });
    keys(counts).forEach(function (k) { list.push(counts[k]); });
    var rank = function (u) { var i = M.branchOrder.indexOf(u); return i < 0 ? 999 : i; };
    list.sort(function (x, y) { return y.count - x.count || rank(x.a) - rank(y.a) || rank(x.b) - rank(y.b) || (x.a + x.b < y.a + y.b ? -1 : 1); });
    var drawn = list.filter(function (r) { return r.count >= C.roads.main; }).map(function (r) { return { a: r.a, b: r.b, count: r.count, why: 'main' }; });
    var touched = function (u) { return drawn.some(function (r) { return r.a === u || r.b === u; }); };
    M.branchOrder.forEach(function (u) {
      if (touched(u)) return;
      var best = null;
      list.forEach(function (r) {
        if (r.a !== u && r.b !== u) return;
        var other = r.a === u ? r.b : r.a;
        if (!best || r.count > best.r.count || (r.count === best.r.count && (rank(other) < rank(best.other) || (rank(other) === rank(best.other) && other < best.other)))) best = { r: r, other: other };
      });
      if (best && !drawn.some(function (d) { return d.a === best.r.a && d.b === best.r.b; })) drawn.push({ a: best.r.a, b: best.r.b, count: best.r.count, why: 'strongest', for: u });
    });
    var ground = {};
    M.chips.forEach(function (c) { if (c.unit === root && M.skills[c.skill].unit !== root) ground[M.skills[c.skill].unit] = (ground[M.skills[c.skill].unit] || 0) + 1; });
    return { all: list, drawn: drawn, ground: ground };
  }

  // ------------------------------------------------------------------ the world map's geometry
  // Tiers from the config (bottom up). A road between tiers more than one apart keeps a lane in every tier it passes.
  // Each tier above the first is sorted by the barycenter of where its roads come from below (a road's lane counts as
  // where it comes from), same-tier road partners kept side by side; ties keep the config order. x positions: the first
  // tier spread evenly, every other item at its barycenter, then pushed apart and kept on the board. Returns the cards,
  // the road paths (map units), their sampled points, and the crossings and runs under a card found (both 0 on the map).
  function mapLayout(M, C) {
    var G = C.map, root = M.units[0], tiers = [], t, i;
    var top = 0;
    M.units.forEach(function (u) { if (u !== root) top = Math.max(top, M.regions[u].tier); });
    for (t = 1; t <= top; t++) tiers.push([]);
    M.units.forEach(function (u) { if (u !== root) tiers[M.regions[u].tier - 1].push({ kind: 'card', unit: u, w: G.cardW, cfg: C.tiers[M.regions[u].tier] ? C.tiers[M.regions[u].tier].indexOf(u) : 99 }); });
    var roadsUp = M.roads.drawn.map(function (r, k) {
      var lo = M.regions[r.a].tier <= M.regions[r.b].tier ? r.a : r.b, hi = lo === r.a ? r.b : r.a;
      return { k: k, lo: lo, hi: hi, same: M.regions[lo].tier === M.regions[hi].tier, lanes: [] };
    });
    roadsUp.forEach(function (r) {
      for (var tt = M.regions[r.lo].tier + 1; tt < M.regions[r.hi].tier; tt++) {
        var lane = { kind: 'lane', road: r.k, w: G.laneW, cfg: 50 + r.k };
        tiers[tt - 1].push(lane);
        r.lanes.push(lane);
      }
    });
    var itemOf = function (u) { for (var a = 0; a < tiers.length; a++) for (var b = 0; b < tiers[a].length; b++) if (tiers[a][b].unit === u) return tiers[a][b]; return null; };
    // what each item connects to below (cards and lanes)
    roadsUp.forEach(function (r) {
      if (r.same) return;
      var chain = [itemOf(r.lo)].concat(r.lanes, [itemOf(r.hi)]);
      for (var c = 1; c < chain.length; c++) (chain[c].down = chain[c].down || []).push(chain[c - 1]);
    });
    var partner = {};
    roadsUp.forEach(function (r) { if (r.same) { partner[r.lo] = r.hi; partner[r.hi] = r.lo; } });
    function place(row, wantX) {
      // items in order, each wanting wantX[i]: pushed apart left to right (kept off the left edge), then right to left
      // (kept off the right edge); a tier always fits, since its cards, lanes and gaps add up to less than the width
      var x = row.map(function (it, k) { return wantX[k]; }), k;
      for (k = 0; k < x.length; k++) x[k] = Math.max(x[k], k ? x[k - 1] + (row[k - 1].w + row[k].w) / 2 + G.minGap : row[0].w / 2);
      for (k = x.length - 1; k >= 0; k--) x[k] = Math.min(x[k], k < x.length - 1 ? x[k + 1] - (row[k].w + row[k + 1].w) / 2 - G.minGap : G.width - row[k].w / 2);
      row.forEach(function (it, n) { it.x = x[n]; });
    }
    // what each item connects to above (for the tie-break of the second pass)
    roadsUp.forEach(function (r) {
      if (r.same) return;
      var chain = [itemOf(r.lo)].concat(r.lanes, [itemOf(r.hi)]);
      for (var c = 0; c < chain.length - 1; c++) (chain[c].up = chain[c].up || []).push(chain[c + 1]);
    });
    var mean = function (list) { return list && list.length ? sum(list.map(function (x) { return x.x; })) / list.length : null; };
    // two passes up the tiers: the second breaks ties (two lanes from one card) by where they go above
    for (var pass = 0; pass < 2; pass++) {
      for (t = 0; t < tiers.length; t++) {
        var row = tiers[t];
        if (t === 0) {
          row.sort(function (a, b) { return a.cfg - b.cfg; });
          var total = sum(row.map(function (it) { return it.w; })), gap = (G.width - total) / row.length, cur = gap / 2;
          row.forEach(function (it) { it.x = cur + it.w / 2; cur += it.w + gap; });
          continue;
        }
        row.forEach(function (it) { it.bary = mean(it.down); it.upX = pass ? mean(it.up) : null; });
        row.forEach(function (it) { if (it.bary === null && it.unit && partner[it.unit]) { var p = itemOf(partner[it.unit]); if (p && p.bary !== null && row.indexOf(p) >= 0) it.bary = p.bary; } });
        row.forEach(function (it) { if (it.bary === null) it.bary = G.width / 2; });
        // a same-tier pair sorts as one block, at the mean of its barycenters
        row.forEach(function (it) {
          it.key = it.bary;
          if (it.unit && partner[it.unit]) { var p2 = itemOf(partner[it.unit]); if (p2 && row.indexOf(p2) >= 0) it.key = (it.bary + p2.bary) / 2; }
        });
        row.sort(function (a, b) {
          var ua = a.upX === null || a.upX === undefined ? null : a.upX, ub = b.upX === null || b.upX === undefined ? null : b.upX;
          return a.key - b.key || (ua !== null && ub !== null ? ua - ub : 0) || a.cfg - b.cfg;
        });
        place(row, row.map(function (it) { return it.bary; }));
      }
    }
    // y: top tier at 0; Ground work at the bottom
    var yOf = function (tier) { return (top - tier) * (G.rowH + G.rowGap); };
    var groundY = yOf(1) + G.rowH + G.groundGap, H = groundY + G.groundH;
    var cards = {};
    tiers.forEach(function (row, k) { row.forEach(function (it) { it.y = yOf(k + 1); if (it.kind === 'card') cards[it.unit] = { unit: it.unit, x: it.x - it.w / 2, y: it.y, w: it.w, h: G.rowH, tier: k + 1 }; }); });
    cards[root] = { unit: root, x: 0, y: groundY, w: G.width, h: G.groundH, tier: 0 };
    // ports: a card's roads leave its top (or arrive at its bottom) spread by where they go, in order
    var ups = {}, downs = {};
    roadsUp.forEach(function (r) {
      if (r.same) return;
      var firstUp = r.lanes.length ? r.lanes[0] : itemOf(r.hi), lastDown = r.lanes.length ? r.lanes[r.lanes.length - 1] : itemOf(r.lo);
      (ups[r.lo] = ups[r.lo] || []).push({ r: r, to: firstUp.x });
      (downs[r.hi] = downs[r.hi] || []).push({ r: r, from: lastDown.x });
    });
    function portX(card, list, key, r) {
      list.sort(function (a, b) { return a[key] - b[key] || a.r.k - b.r.k; });
      var n = list.length, k = 0;
      for (var q = 0; q < n; q++) if (list[q].r === r) k = q;
      return card.x + card.w * (0.2 + 0.6 * (k + 1) / (n + 1));
    }
    var paths = roadsUp.map(function (r) {
      var A = cards[r.lo], B = cards[r.hi], pts, d;
      if (r.same) {
        var left = A.x < B.x ? A : B, right = left === A ? B : A, y = A.y + A.h / 2;
        pts = [[left.x + left.w, y], [right.x, y]];
        d = 'M' + fmt(pts[0]) + 'L' + fmt(pts[1]);
        return { a: M.roads.drawn[r.k].a, b: M.roads.drawn[r.k].b, count: M.roads.drawn[r.k].count, why: M.roads.drawn[r.k].why, d: d, points: pts, mid: [(pts[0][0] + pts[1][0]) / 2, y], lanes: 0 };
      }
      var way = [[portX(A, ups[r.lo], 'to', r), A.y]];
      r.lanes.forEach(function (ln) { way.push([ln.x, ln.y + G.rowH]); way.push([ln.x, ln.y]); });
      way.push([portX(B, downs[r.hi], 'from', r), B.y + B.h]);
      d = 'M' + fmt(way[0]);
      pts = [way[0]];
      for (var w = 1; w < way.length; w++) {
        var p0 = way[w - 1], p1 = way[w];
        if (p0[0] === p1[0]) { d += 'L' + fmt(p1); pts.push(p1); continue; }   // straight up a lane
        var my = (p0[1] + p1[1]) / 2, c1 = [p0[0], my], c2 = [p1[0], my];
        d += 'C' + fmt(c1) + ' ' + fmt(c2) + ' ' + fmt(p1);
        for (var s = 1; s <= G.samples; s++) pts.push(bez(p0, c1, c2, p1, s / G.samples));
      }
      return { a: M.roads.drawn[r.k].a, b: M.roads.drawn[r.k].b, count: M.roads.drawn[r.k].count, why: M.roads.drawn[r.k].why, d: d, points: pts, mid: midpoint(pts), lanes: r.lanes.length };
    });
    var crossings = [], under = [];
    for (i = 0; i < paths.length; i++) {
      for (var o = i + 1; o < paths.length; o++) if (polyCross(paths[i].points, paths[o].points)) crossings.push(paths[i].a + '~' + paths[i].b + ' × ' + paths[o].a + '~' + paths[o].b);
      for (var u in cards) {
        if (!Object.prototype.hasOwnProperty.call(cards, u) || u === paths[i].a || u === paths[i].b) continue;
        if (polyInRect(paths[i].points, cards[u])) under.push(paths[i].a + '~' + paths[i].b + ' under ' + u);
      }
    }
    return { width: G.width, height: H, cards: cards, roads: paths, crossings: crossings, under: under, tiers: tiers.map(function (row) { return row.filter(function (it) { return it.kind === 'card'; }).map(function (it) { return it.unit; }); }) };
  }
  function fmt(p) { return (Math.round(p[0] * 100) / 100) + ' ' + (Math.round(p[1] * 100) / 100); }
  function bez(p0, c1, c2, p1, t) {
    var u = 1 - t;
    return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1]];
  }
  function midpoint(pts) {
    var len = 0, i, seg = [];
    for (i = 1; i < pts.length; i++) { var l = Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)); seg.push(l); len += l; }
    var half = len / 2;
    for (i = 0; i < seg.length; i++) {
      if (half <= seg[i]) { var f = seg[i] ? half / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; }
      half -= seg[i];
    }
    return pts[pts.length - 1];
  }
  function segCross(a, b, c, d) {
    var o = function (p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); };
    var d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
  }
  function polyCross(P, Q) {
    for (var i = 1; i < P.length; i++) for (var j = 1; j < Q.length; j++) if (segCross(P[i - 1], P[i], Q[j - 1], Q[j])) return true;
    return false;
  }
  function polyInRect(P, r) {
    var pad = 0.3;
    for (var i = 0; i < P.length; i++) {
      var next = P[i + 1] || P[i];
      for (var s = 0; s <= 4; s++) {
        var x = P[i][0] + (next[0] - P[i][0]) * s / 4, y = P[i][1] + (next[1] - P[i][1]) * s / 4;
        if (x > r.x + pad && x < r.x + r.w - pad && y > r.y + pad && y < r.y + r.h - pad) return true;
      }
    }
    return false;
  }

  // ------------------------------------------------------------------ paths through the map
  function walk(M, id, dir) {
    var out = [], seen = {}, stack = (M.skills[id] ? M.skills[id][dir] : []).slice();
    seen[id] = true;
    while (stack.length) {
      var x = stack.shift();
      if (seen[x] || !M.skills[x]) continue;
      seen[x] = true;
      out.push(x);
      stack = stack.concat(M.skills[x][dir]);
    }
    return out;
  }
  function ancestors(M, id) { return walk(M, id, 'prereqs'); }
  function descendants(M, id) { return walk(M, id, 'opens'); }
  // The goal route: every skill under the goal, from the bottom of the map up (by how deep each sits on the whole map,
  // then its region's tier, the branch order and `order`), the goal last
  function route(M, id) {
    if (!M.skills[id]) return [];
    var list = ancestors(M, id).concat([id]);
    return list.sort(function (a, b) {
      var A = M.skills[a], B = M.skills[b];
      return A.gdepth - B.gdepth || M.regions[A.unit].tier - M.regions[B.unit].tier || M.regions[A.unit].index - M.regions[B.unit].index || A.order - B.order || (a < b ? -1 : 1);
    });
  }
  // What to light for a skill (it, what it needs and what it opens), a goal (its route), a problem (its main skill, its
  // other skills and the route under them) or a standard (its skills). roles: { id: 'selected' | 'need' | 'opens' |
  // 'main' | 'also' | 'route' | 'goal' | 'standard' }; regions: { unit: number of lit skills }.
  function light(M, kind, id) {
    var roles = {}, words = '';
    if (kind === 'skill' && M.skills[id]) {
      ancestors(M, id).forEach(function (x) { roles[x] = 'need'; });
      descendants(M, id).forEach(function (x) { roles[x] = 'opens'; });
      roles[id] = 'selected';
    } else if (kind === 'pick' && M.skills[id]) {
      // the student's pick (step R7, after review): only the skills it needs directly and the ones it opens directly, as
      // the drawer lists them; with everything under and over it, most of a region was lit
      M.skills[id].prereqs.forEach(function (x) { if (M.skills[x]) roles[x] = 'need'; });
      M.skills[id].opens.forEach(function (x) { if (M.skills[x]) roles[x] = 'opens'; });
      roles[id] = 'selected';
    } else if (kind === 'goal' && M.skills[id]) {
      route(M, id).forEach(function (x) { roles[x] = 'route'; });
      roles[id] = 'goal';
    } else if (kind === 'problem' && M.problemById[id]) {
      var p = M.problemById[id];
      p.skills.forEach(function (s) { ancestors(M, s).forEach(function (x) { roles[x] = 'route'; }); });
      p.skills.forEach(function (s, k) { roles[s] = k ? 'also' : 'main'; });
      words = practiceWords(M, p);
    } else if (kind === 'standard') {
      var st = null;
      (M.standards.list || []).forEach(function (x) { if (x.code === id) st = x; });
      if (st) st.skills.forEach(function (x) { roles[x] = 'standard'; });
    }
    var regions = {};
    keys(roles).forEach(function (x) { var u = M.skills[x].unit; regions[u] = (regions[u] || 0) + 1; });
    return { kind: kind, id: id, roles: roles, regions: regions, words: words };
  }
  function practiceWords(M, p) {
    if (!p.main) return 'This problem practices no skill on the map.';
    var also = p.skills.slice(1).map(function (s) { return M.skills[s].name; });
    return 'This problem practices: ' + M.skills[p.main].name + ' (main)' + (also.length ? ', ' + also.join(', ') + ' (also)' : '') + '.';
  }

  // ------------------------------------------------------------------ audit flags
  // problems: 'off-branch' (a skill that isn't in the main skill's branch, under the main skill, or in a branch the
  // main skill's branch builds on: its region-level prerequisites, all the way down, Ground work included);
  // 'mistake-not-listed' (the planted mistake is in the commonMistakes of none of its skills nor of any skill under
  // them) and 'mistake-from-below' (a note, not a flag: the mistake comes from a skill under its skills, which the
  // convention in CLAUDE.md allows). skills: 'no-main-problem' (no problem has it as its main skill).
  function flags(M) {
    var out = { problems: [], skills: [], byProblem: {}, bySkill: {} };
    var builds = {};
    M.chips.forEach(function (c) { var a = M.skills[c.skill].unit; (builds[a] = builds[a] || {})[c.unit] = true; });
    function below(u) {
      var seen = {}, stack = keys(builds[u] || {});
      while (stack.length) { var x = stack.shift(); if (seen[x]) continue; seen[x] = true; stack = stack.concat(keys(builds[x] || {})); }
      return seen;
    }
    var belowMemo = {};
    function add(list, idx, key, f) { list.push(f); (idx[key] = idx[key] || []).push(f); }
    M.problems.forEach(function (p) {
      p.flags = [];
      if (!p.main) return;
      var main = M.skills[p.main], under = ancestors(M, p.main), bu = belowMemo[main.unit] || (belowMemo[main.unit] = below(main.unit));
      p.skills.slice(1).forEach(function (s) {
        var u = M.skills[s].unit;
        if (u === main.unit || has(under, s) || bu[u]) return;
        var f = { problem: p.id, kind: 'off-branch', level: 'flag', skill: s, text: M.skills[s].nameEn + ' (' + M.regions[u].nameEn + ') is not in ' + M.regions[main.unit].nameEn + ', not under ' + main.nameEn + ', and not in a branch it builds on' };
        add(out.problems, out.byProblem, p.id, f); p.flags.push(f);
      });
      if (p.mistake && p.mistake !== 'other') {
        var own = p.skills.some(function (s) { return has(M.skills[s].mistakes, p.mistake); });
        if (!own) {
          var from = null;
          p.skills.forEach(function (s) { ancestors(M, s).forEach(function (x) { if (!from && has(M.skills[x].mistakes, p.mistake)) from = x; }); });
          var label = (M.mistakes[p.mistake] || {}).label || p.mistake;
          var g = from ? { problem: p.id, kind: 'mistake-from-below', level: 'note', mistake: p.mistake, from: from, text: 'Planted mistake "' + label + '" is listed by ' + M.skills[from].nameEn + ', a skill under it (allowed)' }
            : { problem: p.id, kind: 'mistake-not-listed', level: 'flag', mistake: p.mistake, text: 'Planted mistake "' + label + '" is not a common mistake of its skills or any skill under them' };
          add(out.problems, out.byProblem, p.id, g); p.flags.push(g);
        }
      }
    });
    M.ids.forEach(function (id) {
      if (!M.skills[id].main.length) add(out.skills, out.bySkill, id, { skill: id, kind: 'no-main-problem', level: 'flag', text: 'No practice problem has this as its main skill' });
    });
    // a skill is flagged when it has a flag of its own or is the main skill of a problem with a flag (notes don't count)
    out.flaggedSkills = {};
    out.skills.forEach(function (f) { out.flaggedSkills[f.skill] = true; });
    out.problems.forEach(function (f) { if (f.level === 'flag') out.flaggedSkills[M.problemById[f.problem].main] = true; });
    out.flaggedProblems = M.problems.filter(function (p) { return p.flags.some(function (f) { return f.level === 'flag'; }); }).map(function (p) { return p.id; });
    return out;
  }

  // ------------------------------------------------------------------ the NY standards
  function standards(M, S) {
    var prefix = S.prefix || 'AI-', list = [], known = {};
    (S.standards || []).forEach(function (st) {
      known[prefix + st.code] = true;
      var sk = M.ids.filter(function (id) { return has(M.skills[id].standards, prefix + st.code); });
      var now = sk.filter(function (id) { return M.skills[id].canFinish; });
      list.push({ code: st.code, group: st.group, title: st.title, skills: sk, practice: now, practicable: now.length > 0, tagged: sk.length > 0,
        mainProblems: sk.reduce(function (n, id) { return n + M.skills[id].main.length; }, 0),
        notes: (S.scopeNotes || []).filter(function (n) { return has(n.standards || [], st.code); }).map(function (n) { return n.id; }) });
    });
    var other = {}, unknown = {};
    M.ids.forEach(function (id) {
      M.skills[id].standards.forEach(function (code) {
        if (code.indexOf(prefix) === 0) { if (!known[code]) (unknown[code] = unknown[code] || []).push(id); }
        else if (!/^NY-/.test(code)) (other[code] = other[code] || []).push(id);
      });
    });
    var scope = {};
    (S.scopeNotes || []).forEach(function (n) { (n.skills || []).forEach(function (id) { (scope[id] = scope[id] || []).push(n.id); }); });
    return { source: S.source || '', groups: S.groups || [], list: list, untagged: list.filter(function (x) { return !x.tagged; }).map(function (x) { return x.code; }),
      noPractice: list.filter(function (x) { return !x.practicable; }).map(function (x) { return x.code; }),
      other: keys(other).sort().map(function (code) { return { code: code, skills: other[code] }; }),
      unknown: keys(unknown).sort().map(function (code) { return { code: code, skills: unknown[code] }; }),
      scopeNotes: S.scopeNotes || [], scopeBySkill: scope, methods: S.reiMethods || [], noReal: S.noRealSolutions || null };
  }

  // ------------------------------------------------------------------ things in the map that look odd (for the audit)
  // regions that need each other (links both ways), and skills that need a skill from a region placed higher on the map
  function oddities(M) {
    var both = [], up = [], seen = {};
    M.roads.all.forEach(function (r) { if (r.ab && r.ba) both.push({ a: r.a, b: r.b, ab: r.ab, ba: r.ba }); });
    M.chips.forEach(function (c) {
      var su = M.skills[c.skill].unit;
      if (M.regions[c.unit].tier > M.regions[su].tier) { var k = c.skill + '>' + c.needs; if (!seen[k]) { seen[k] = true; up.push(c); } }
    });
    return { both: both, up: up };
  }

  // ------------------------------------------------------------------ filters and search
  function filter(M, id) {
    var out = [];
    M.ids.forEach(function (s) {
      var k = M.skills[s];
      if ((id === 'soon' && !k.canFinish) || (id === 'practice' && k.canFinish) || (id === 'no-problems' && !k.main.length && !k.also.length) || (id === 'flagged' && M.flags.flaggedSkills[s])) out.push(s);
    });
    return out;
  }
  // The audit page's box (and the plain part of the student's): the text as typed, inside a name or an id.
  function searchNames(M, text, max) {
    var q = norm(text).replace(/^\s+|\s+$/g, '');
    if (!q) return [];
    var hits = [];
    M.ids.forEach(function (id) {
      var score = nameHolds(M.skills[id], q);
      if (score < 0 && id.indexOf(q) >= 0) score = 0;
      if (score >= 0) hits.push({ id: id, score: score });
    });
    return byScore(M, hits).slice(0, max || M.C.searchResults).map(function (h) { return h.id; });
  }
  // the names a skill goes by: in the page's language and in English, the long ones and the short ones (step Q16)
  function namesOf(s) { return [s.name, s.nameEn, s.short, s.shortEn].filter(Boolean); }
  // 3: a name starts with q; 2: a word of it does; 1: q is inside it; -1: not there
  function nameHolds(s, q) {
    var at = new RegExp('(^|[^a-z0-9])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return Math.max.apply(null, namesOf(s).map(norm).map(function (n) { return n.indexOf(q) === 0 ? 3 : at.test(n) ? 2 : n.indexOf(q) >= 0 ? 1 : -1; }));
  }
  // the best first; the same score: from the bottom of the map up, as a student meets them
  function byScore(M, hits) {
    return hits.sort(function (a, b) { return b.score - a.score || M.regions[M.skills[a.id].unit].index - M.regions[M.skills[b.id].unit].index || M.skills[a.id].depth - M.skills[b.id].depth || M.skills[a.id].order - M.skills[b.id].order; });
  }

  // The student's "Find a skill" (step Q11). What students type is seldom a piece of a skill's name: "adding negative
  // numbers", "percent off", "how to solve for x", "ecuasiones". find(M, text) reads the text word by word against every
  // skill's names, its description, its region's name and the short list of other words (C.find.synonyms), in the page's
  // language and in the other one:
  //  - a word matches itself, another form of itself ("slopes", "factoring", "sumar" / "suma"), the start of a word, a
  //    longer relative ("multiplication" / "multiply") and, when nothing else fits it, a word one letter off
  //  - math matches the math in a description, the same or of the same shape ("y=mx+b"; "2x+3=11" as "3x + 5 = 20")
  //  - words that say nothing ("how", "find", "problems"; C.find.skip) never have to match
  // It gives { ids, regions, near }: the skills where every word matches, the best first, and the regions whose name does.
  // When no skill has them all, near is true and ids are the closest ones (the page says that nothing matched exactly).
  // Words only: ids in, ids out; nothing is kept or sent.
  // one of a thing, by the page's two languages; then what is left of a word without its ending (never shown to anyone)
  function oneEn(w) { return w.length > 4 && /ies$/.test(w) ? w.replace(/ies$/, 'y') : w.length > 3 ? w.replace(/([^sui])s$/, '$1') : w; }
  function oneEs(w) { return w.length > 4 ? w.replace(/ces$/, 'z').replace(/([nlrdj])es$/, '$1').replace(/([aeiou])s$/, '$1') : w; }
  function stemEn(w) {
    w = oneEn(w);
    w = w.length > 5 ? w.replace(/ing$/, '') : w;
    w = w.length > 4 ? w.replace(/(ed|ion)$/, '') : w;
    return w.length > 2 ? w.replace(/([b-df-hj-np-tv-z])\1$/, '$1').replace(/e$/, '') : w;
  }
  function stemEs(w) {
    w = oneEs(w);
    var cut = w.length > 4 ? w.replace(/(ando|iendo|ar|er|ir|ado|ada|ido|ida)$/, '') : w;
    return cut.length > 2 && cut !== w ? cut : w.length > 3 ? w.replace(/[aeo]$/, '') : w;
  }
  // math written one way: "y = mx + b", "x²" and "2x − 5" as y=mx+b, x^2 and 2x-5
  function plainMath(t) {
    return norm(t).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (m) { return '^' + m.split('').map(function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c); }).join(''); }).replace(/−/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/');
  }
  // the text cut in two: its math (runs of pieces with no word between them) and its other words
  function readText(text) {
    var out = { runs: [], words: [] }, run = '', parts = plainMath(text).replace(/%/g, ' % ').split(/\s+/);
    var SIGN = /[-+*\/=<>≤≥]/, end = function () { if (/[a-z0-9]/.test(run) && /[^a-z0-9]/.test(run)) out.runs.push(run); else if (run) add(run); run = ''; };
    var add = function (p) { (p.replace(/(n)['’](t)\b/g, '$1$2').match(/[a-z0-9]+|[%√<>≤≥]/g) || []).forEach(function (w) { out.words.push(w); }); };
    parts.forEach(function (p, i) {
      var bare = p.replace(/[.,;:?!"“”¿¡]+$/, ''), near = SIGN.test(run.slice(-1)) || (/^[-+*\/=<>≤≥]/.test(parts[i + 1] || ''));
      var math = bare && !/[a-z]{3}/.test(bare) && !/["“”,;]/.test(bare) && (/^[a-z]+$/.test(bare) ? near : /[0-9^=<>≤≥+*\/()|√-]/.test(bare) && !/^\d+$/.test(bare) || (/^\d+$/.test(bare) && near));
      if (math) run += bare; else { end(); add(p); }
      if (bare !== p) end();
    });
    end();
    return out;
  }
  // the shape of a run of math: any number, any letter, plus or minus, any order sign
  function shapeOf(run) {
    return run.replace(/(\^?)\d+(\.\d+)?/g, function (m, up) { return up ? m : '#'; }).replace(/[a-z]/g, 'x').replace(/[<>≤≥]=?/g, '<').replace(/-/g, '+').replace(/(^|[=<(])\+/g, '$1');
  }
  // letters between two words: 0 the same, 1 one letter off (missing, extra, changed or two swapped), up to `most`
  function lettersOff(a, b, most) {
    if (Math.abs(a.length - b.length) > most) return most + 1;
    var prev2 = null, prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var row = [i];
      for (j = 1; j <= b.length; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
        if (prev2 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) row[j] = Math.min(row[j], prev2[j - 2] + 1);
      }
      prev2 = prev; prev = row;
    }
    return prev[b.length];
  }
  function word(w) { return { w: w, one: { en: oneEn(w), es: oneEs(w) }, en: stemEn(w), es: stemEs(w) }; }
  function sameWord(q, v) { return q.w === v.w || (v.lang ? q[v.lang] === v[v.lang] : q.en === v.en || q.es === v.es); }
  // every word of the map once ({ w, its two stems, lang, at: { skill id or '#region': how much it counts there } }), the
  // runs of math of each skill, and the other words with what they stand for. Made at the first search, kept with the model.
  function findIndex(M) {
    if (M.findIndex) return M.findIndex;
    var F = M.C.find, all = {}, list = [], es = M.data.skillsEs || {}, other = M.lang === 'es' ? 'en' : 'es', X = { words: list, runs: {}, says: [] };
    var put = function (text, lang, to, much) {
      readText(text).words.forEach(function (w) {
        var k = lang + ':' + w, v = all[k];
        if (!v) { v = all[k] = word(w); v.lang = lang; v.at = {}; list.push(v); }
        to.forEach(function (id) { v.at[id] = Math.max(v.at[id] || 0, much); });
      });
    };
    M.ids.forEach(function (id) {
      var s = M.skills[id], e = es[id] || {};
      [s.name, s.short].forEach(function (n) { if (n) put(n, M.lang, [id], F.where.name); });
      (other === 'en' ? [s.nameEn, s.shortEn] : [e.name, e.shortName]).forEach(function (n) { if (n) put(n, other, [id], F.where.english); });
      put(s.desc, M.lang, [id], F.where.desc);
      X.runs[id] = readText(s.desc).runs.concat(readText(s.name).runs, s.short ? readText(s.short).runs : []);
    });
    M.units.forEach(function (u) {
      var R = M.regions[u], names = M.data.branchNames || {};
      put(R.name, M.lang, R.skills, F.where.region); put(R.name, M.lang, ['#' + u], 1);
      if ((names[other] || {})[u]) put(names[other][u], other, ['#' + u], 1);
    });
    F.synonyms.forEach(function (e) {
      e.say.split('|').forEach(function (say) { var r = readText(say); X.says.push({ words: r.words.map(word), run: r.runs[0] || null, to: e.skills.split(' ') }); });
    });
    X.says.sort(function (a, b) { return b.words.length - a.words.length; });   // the longest first
    return (M.findIndex = X);
  }
  function find(M, text, max) {
    var F = M.C.find, X = findIndex(M), out = { ids: [], regions: [], near: false }, read = readText(text), typed = norm(text).replace(/^\s+|\s+$/g, '').replace(/\s+/g, ' ');
    var skip = {}, terms = [], how = F.how, i;
    if (!typed) return out;
    (F.skip.en + ' ' + F.skip.es).split(' ').forEach(function (w) { skip[w] = true; });
    var raise = function (map, id, n) { if (!(map[id] >= n)) map[id] = n; };
    // what one word matches: { id: how much }. Only a word that nothing fits is read as a longer relative or a typo
    var fits = function (q, last, loose) {
      var map = {}, any = false;
      var scan = function (test) { X.words.forEach(function (v) { var n = test(v); if (n) { any = true; keys(v.at).forEach(function (id) { raise(map, id, n * v.at[id]); }); } }); };
      scan(function (v) { return q.w === v.w || q.one[v.lang] === v.one[v.lang] ? how.same : sameWord(q, v) ? how.stem : (q.w.length >= F.startFrom || last) && v.w.indexOf(q.w) === 0 ? how.start : 0; });
      if (!any) scan(function (v) { return q[v.lang].length >= 6 && v[v.lang].length >= 6 && q[v.lang].slice(0, 6) === v[v.lang].slice(0, 6) ? how.kin : 0; });
      if (!any && q.w.length >= F.typoFrom) scan(function (v) { return v.w.length >= F.typoFrom && v.w.length + q.w.length > 2 * F.typoFrom && (lettersOff(q.w, v.w, 1) <= 1 || (q[v.lang].length > F.typoFrom && lettersOff(q[v.lang], v[v.lang], 1) <= 1)) ? how.typo : 0; });
      if (!any && loose && q.w.length >= F.looseFrom) scan(function (v) { return v.w.length >= F.looseFrom && lettersOff(q.w, v.w, 2) <= 2 ? how.loose : 0; });
      return map;
    };
    var both = function (maps) {   // the ids every map has, each with its mean
      var map = {};
      if (maps.length) keys(maps[0]).forEach(function (id) { if (maps.every(function (m) { return m[id]; })) map[id] = sum(maps.map(function (m) { return m[id]; })) / maps.length; });
      return map;
    };
    var words = read.words.map(word), lastWord = words.length && !/\s$/.test(text) ? words[words.length - 1] : null;
    var own = function (list, loose) { return both(list.filter(function (q) { return !soft(q); }).map(function (q) { return fits(q, q === lastWord, loose); })); };
    var soft = function (q) { return !!skip[q.w] || q.w.length < 2 || /^\d+$/.test(q.w); };
    // the math: a run a description has, or one of the same shape; else its main sign says what it is about
    read.runs.forEach(function (r) {
      var map = {}, shape = shapeOf(r);
      X.says.forEach(function (s) { if (s.run === r) s.to.forEach(function (id, k) { raise(map, id, F.where.say - k / 100); }); });
      M.ids.forEach(function (id) {
        X.runs[id].forEach(function (x) {
          var at = x.indexOf(r), a = x.charAt(at - 1), b = x.charAt(at + r.length);
          if (x === r) raise(map, id, how.same);
          else if (at >= 0 && !(/[a-z]/.test(a) && /^[a-z]/.test(r)) && !(/\d/.test(a) && /^\d/.test(r)) && !(/[a-z0-9]/.test(b) && /[a-z0-9]$/.test(r))) raise(map, id, how.stem);
          else if (/#/.test(shape) && /[+*\/=<(]/.test(shape) && shapeOf(x) === shape) raise(map, id, how.start);
        });
      });
      if (keys(map).length) { terms.push({ map: map, need: true }); return; }
      F.signs.some(function (g) { if (r.indexOf(g[0]) < 0) return false; words = words.concat(readText(g[1]).words.map(word)); return true; });
    });
    for (i = 0; i < words.length; i++) F.signs.forEach(function (g) { if (words[i].w === g[0]) words.splice.apply(words, [i, 1].concat(readText(g[1]).words.map(word))); });
    // the other words students use, the longest first; each word is read once
    X.says.forEach(function (s) {
      if (s.run || !s.words.length) return;
      for (var k = 0; k + s.words.length <= words.length; k++) {
        var part = words.slice(k, k + s.words.length);
        if (!part.every(function (q, n) { return q && (sameWord(q, s.words[n]) || (q.w.length > F.typoFrom && s.words[n].w.length > F.typoFrom && lettersOff(q.w, s.words[n].w, 1) <= 1)); })) continue;
        var map = own(part);
        s.to.forEach(function (id, n) { raise(map, id, F.where.say - n / 100); });
        terms.push({ map: map, need: true });
        for (var z = 0; z < part.length; z++) words[k + z] = null;
      }
    });
    words = words.filter(Boolean);
    var alone = !terms.length && words.every(soft);   // only small words: they are what was asked for
    var singles = words.map(function (q) { return { q: q, map: fits(q, q === lastWord), need: alone || !soft(q) }; });
    terms = terms.concat(singles);
    var rank = function (all) {
      var got = {};
      terms.forEach(function (t) {
        var ids = keys(t.map), rare = Math.log(1 + M.ids.length / Math.max(1, ids.length));
        ids.forEach(function (id) { var g = got[id] = got[id] || { id: id, score: 0, n: 0 }; g.score += t.map[id] * rare * (t.need ? 1 : F.softly); if (t.need) g.n++; });
      });
      var want = terms.filter(function (t) { return t.need; }).length;
      return keys(got).map(function (id) { return got[id]; }).filter(function (g) { return all ? g.n === want : g.n > 0; });
    };
    var hits = rank(true), whole = M.ids.filter(function (id) { return namesOf(M.skills[id]).some(function (n) { return norm(n) === typed; }); });
    out.near = !whole.length && !hits.some(function (g) { return g.id.charAt(0) !== '#'; });
    if (out.near && alone) { out.near = false; return out; }   // ("i dont get it" is about no skill: nothing is close to it)
    if (out.near) {
      singles.forEach(function (t) { if (t.need && !keys(t.map).length) t.map = fits(t.q, t.q === lastWord, true); });
      hits = rank(false);
    }
    var regions = hits.filter(function (g) { return g.id.charAt(0) === '#'; }), skills = hits.filter(function (g) { return g.id.charAt(0) !== '#'; });
    whole.forEach(function (id) { if (!skills.some(function (g) { return g.id === id; })) skills.push({ id: id, score: 0, n: 0 }); });
    // a name typed whole goes first, then one that starts with what was typed or holds all of it
    skills.forEach(function (g) { var n = nameHolds(M.skills[g.id], typed); g.score += whole.indexOf(g.id) >= 0 ? 100 : n === 3 ? 2 * F.whole : n > 0 && / /.test(typed) ? F.whole : 0; });
    out.ids = byScore(M, skills).slice(0, max || (out.near ? F.near : M.C.searchResults)).map(function (g) { return g.id; });
    if (!out.near && typed.length > 2) out.regions = regions.sort(function (a, b) { return b.score - a.score || M.regions[a.id.slice(1)].index - M.regions[b.id.slice(1)].index; }).slice(0, F.regions).map(function (g) { return g.id.slice(1); });
    out.near = out.near && out.ids.length > 0;
    return out;
  }
  function search(M, text, max) { var f = find(M, text, max); return f.near ? [] : f.ids; }
  function searchProblems(M, text, unit, flaggedOnly) {
    var q = norm(text).replace(/^\s+|\s+$/g, '');
    return M.problems.filter(function (p) {
      if (unit && p.unit !== unit) return false;
      if (flaggedOnly && !p.flags.some(function (f) { return f.level === 'flag'; })) return false;
      if (!q) return true;
      return norm(p.id + ' ' + p.text + ' ' + p.title + ' ' + p.story + ' ' + p.skills.map(function (s) { return M.skills[s].name + ' ' + M.skills[s].nameEn; }).join(' ')).indexOf(q) >= 0;
    });
  }

  // ------------------------------------------------------------------ "What you just practiced": the mini-map
  // The branch's climb as dots (rows bottom up), its lines, the skill lit
  // o.down: the first row at the top, as the student's climbs are drawn (step R7, after review)
  function miniMap(M, unit, id, o) {
    var R = M.regions[unit], W = 260, rowH = 26, pad = 12, dots = [], lines = [];
    if (!R) return null;
    var H = pad * 2 + Math.max(0, R.rows.length - 1) * rowH, pos = {};
    R.rows.forEach(function (row, d) {
      row.forEach(function (sid, k) {
        var x = pad + (W - 2 * pad) * (k + 1) / (row.length + 1), y = o && o.down ? pad + d * rowH : H - pad - d * rowH;
        pos[sid] = [x, y];
        dots.push({ id: sid, x: Math.round(x * 10) / 10, y: y, lit: sid === id });
      });
    });
    M.edges.forEach(function (e) { if (e.unit === unit) lines.push({ from: e.from, to: e.to, x1: pos[e.from][0], y1: pos[e.from][1], x2: pos[e.to][0], y2: pos[e.to][1] }); });
    return { unit: unit, w: W, h: H, dots: dots, lines: lines, label: 'Mini-map of ' + R.name + ': ' + (M.skills[id] ? M.skills[id].name : '') + ' is lit, ' + (M.skills[id] ? 'row ' + (M.skills[id].depth + 1) + ' of ' + R.rows.length : '') + '.' };
  }

  // ------------------------------------------------------------------ "See it as a student": example progress
  function studentStates(M, exampleId, opts) {
    var C = M.C, E = C.examples, cat = M.cat, prog = PG.init(), today = E.day, i;
    var step = function (ev) { prog = PG.step(cat, prog, ev); };
    if (exampleId === 'midway') {
      var X = E.midway, w = X.working, root = M.units[0];
      var under = ancestors(M, w);
      var found = M.regions[root].skills.slice().sort(function (a, b) { return M.skills[a].order - M.skills[b].order; });
      var skipped = found.filter(function (id) { return !has(under, id); }).slice(-X.skipFoundations);
      found.forEach(function (id) { if (!has(skipped, id)) step({ type: 'mark-done', id: id, source: 'practice', today: today }); });
      under.forEach(function (id) { step({ type: 'mark-done', id: id, source: 'practice', today: today }); });
      var keysOf = (cat.byId[w] || { main: [] }).main;
      for (i = 0; i < X.clean && i < keysOf.length; i++) {
        step({ type: 'attempt', key: keysOf[i], skills: [w] });
        step({ type: 'solved', key: keysOf[i], skills: [w], help: [], today: today });
      }
      var home = (M.mistakes[X.stumble] || {}).skill || w;
      step({ type: 'stumble', id: home });
    }
    var status = {};
    M.ids.forEach(function (id) { status[id] = PG.status(cat, prog, id, today); });
    var weights = GM.weights(M.data.skills);
    var path = GM.path(cat.ids, weights, function (id) { return status[id]; });
    var out = realStates(M, { status: function (id) { return status[id]; }, view: function (id) { return PG.view(cat, prog, id, today); }, next: path[0] || null });
    out.example = exampleId; out.day = today; out.record = prog;
    return out;
  }
  // The states the page shows, from the page's own record: fns.status(id) and fns.view(id) (src/progress.js status() and
  // view() on the visit's record), fns.next (next on the path: src/game.js path()'s first). Each region's done count;
  // `here`, the first skill being worked on, else next on the path (the rocket's region on the world map); fns.start (step
  // N, the quick check-up's first Start here skill) comes before both. The student page decides `here` itself (fns.here:
  // src/app.js youNow, the one answer the strip, the map, the session and the quest share), and says with fns.calm that
  // nothing this visit shows it yet: the page then says "Start here today", not "You are here".
  // the statuses of a done skill (src/progress.js isDone): 'today' (step C2) is done on one day only
  function doneNow(c) { return c === 'done' || c === 'today' || c === 'refresh'; }
  function realStates(M, fns) {
    var status = {}, view = {}, i;
    M.ids.forEach(function (id) { status[id] = fns.status(id); view[id] = fns.view ? fns.view(id) : null; });
    var counts = {};
    M.units.forEach(function (u) {
      var R = M.regions[u], done = R.skills.filter(function (id) { return doneNow(status[id]); }).length;
      var soon = R.skills.filter(function (id) { return status[id] === 'soon'; }).length;
      counts[u] = { done: done, total: R.skills.length, soon: soon };
    });
    var here = null;
    for (i = 0; i < M.ids.length && !here; i++) if (status[M.ids[i]] === 'working') here = M.ids[i];
    var next = fns.next && M.skills[fns.next] ? fns.next : null;
    if (fns.start && M.skills[fns.start]) here = fns.start;
    if (fns.here !== undefined) here = fns.here && M.skills[fns.here] ? fns.here : null; else here = here || next;
    return { status: status, view: view, next: next, here: here, hereUnit: here ? M.skills[here].unit : null, calm: !!fns.calm, counts: counts };
  }
  // What a skill's progress record still needs once its count on your own is met (the review of December 2026,
  // proposal 1.1): a "3 of 3" card names what is left, so it never reads as finished, or as work that didn't count.
  // From src/progress.js view(): 'explain' (one step explained: named on the tree since step C1), 'worked' (a solve a guess
  // can't give, step C1), 'varied' (a solve a new way), 'spaced' (a solve later in this visit), in that order; [] while the
  // count is short or nothing else is missing. Ids only; the done rule is
  // progress.js's and does not change here.
  function leftToDo(v) {
    var out = [];
    if (!v || !(v.clean >= v.need) || doneNow(v.status)) return out;
    if (v.needExplanation && !v.explained) out.push('explain');
    if ((v.worked || 0) < (v.needWorked || 0)) out.push('worked');
    if ((v.varied || 0) < (v.needVaried || 0)) out.push('varied');
    if ((v.spaced || 0) < (v.needSpaced || 0)) out.push('spaced');
    return out;
  }
  // Whether the student has worked on a skill this visit (a check, a solve, help, a flagged line or a step explained):
  // a locked skill with work says the work is kept (proposal 1.1). From src/progress.js view().
  function startedOn(v) {
    return !!(v && (v.clean > 0 || v.attempts > 0 || v.helped > 0 || v.answerOnly > 0 || v.flagged > 0 || v.explained));
  }
  // A region as a student sees it: its rows bottom up with the coming-soon skills left out unless the switch is on, and
  // how many were left out. A coming-soon skill never blocks the skills after it (src/progress.js), so hiding it hides
  // nothing a student needs.
  function studentRegion(M, S, unit, showSoon) {
    var R = M.regions[unit], hidden = 0, rows = [];
    if (!R) return null;
    R.rows.forEach(function (row) {
      rows.push(row.filter(function (id) { var soon = S && S.status[id] === 'soon'; if (soon && !showSoon) hidden++; return !soon || showSoon; }));
    });
    var c = S ? S.counts[unit] : { done: 0, total: R.skills.length, soon: 0 };
    return { unit: unit, rows: rows, hidden: hidden, done: c.done, total: showSoon ? c.total : c.total - (c.soon || 0) };
  }
  // ---- the student's world map and climbs ("Trail", step R7): plain data, the page draws it (mount, student mode)
  // regionState(M, S, unit, showSoon): where a region stands for the student. Its done count (studentRegion); state
  // 'done' when every skill is, 'locked' when none can be practiced yet (none open, in progress or done), else 'open';
  // here: "You are here" is in it.
  function regionState(M, S, unit, showSoon) {
    var SR = studentRegion(M, S, unit, showSoon), ids = [];
    if (!SR) return null;
    SR.rows.forEach(function (row) { ids = ids.concat(row); });
    var live = S ? ids.filter(function (id) { var c = S.status[id]; return c === 'open' || c === 'working' || doneNow(c); }).length : ids.length;
    return { unit: unit, done: SR.done, total: SR.total, state: SR.total > 0 && SR.done >= SR.total ? 'done' : live ? 'open' : 'locked', here: !!S && S.hereUnit === unit };
  }
  // nearCount(M, S, id): for a locked skill, how many of the skills it needs are still to do when every one of them
  // can be practiced now (open or in progress): the skill is that many skills away. 0 when it is deeper than that (a
  // skill it needs is itself locked) or not locked. A coming-soon skill never blocks (src/progress.js), so it is not
  // counted.
  function nearCount(M, S, id) {
    if (!S || !M.skills[id] || S.status[id] !== 'locked') return 0;
    var left = M.skills[id].prereqs.filter(function (p) { var c = S.status[p]; return !!M.skills[p] && !doneNow(c) && c !== 'soon'; });
    return left.length && left.every(function (p) { return S.status[p] === 'open' || S.status[p] === 'working'; }) ? left.length : 0;
  }
  // wayIn(M, S, unit): the way into a region where nothing can be practiced yet (step R7, after review): { id, n, skill } or
  // null. skill: the region's skill with the fewest skills left under it (what opens the region); n: how many skills are
  // left under it; id: the one of them the student can practice now that is nearest to it (the fewest links down, then
  // the map's order). A coming-soon skill never blocks, so it is not counted.
  function wayIn(M, S, unit) {
    var R = M.regions[unit], best = null;
    if (!R || !S) return null;
    var past = function (id) { var c = S.status[id]; return doneNow(c) || c === 'soon'; };
    var now = function (id) { return S.status[id] === 'open' || S.status[id] === 'working'; };
    R.skills.forEach(function (id) {
      if (S.status[id] !== 'locked') return;
      var seen = {}, level = [id], id0 = null, n = 0;
      seen[id] = true;
      while (level.length) {
        var up = [];
        level.forEach(function (x) { M.skills[x].prereqs.forEach(function (p) { if (M.skills[p] && !seen[p] && !past(p)) { seen[p] = true; n++; up.push(p); } }); });
        up.sort(function (a, b) { return M.ids.indexOf(a) - M.ids.indexOf(b); });
        if (!id0) id0 = up.filter(now)[0] || null;
        level = up;
      }
      if (id0 && (!best || n < best.n)) best = { id: id0, n: n, skill: id };
    });
    return best;
  }
  // trail(rows, here, isDone): the path so far through rows listed from the bottom up, for the rail drawn beside them
  // (the world map's tiers, a climb's rows). Each row is 'here' ("You are here" is in it), 'walked' (it and every row
  // under it is done) or 'ahead'. An empty row breaks nothing.
  function trail(rows, here, isDone) {
    var walked = true;
    return rows.map(function (row) {
      walked = walked && row.every(isDone);
      return here !== null && here !== undefined && has(row, here) ? 'here' : walked && row.length ? 'walked' : 'ahead';
    });
  }
  // trailLead(states, a, b): the piece of the rail that leads from row a on to row b (the next one on the way), from
  // trail()'s states: 'walked' (b is walked too), 'here' (a is walked and the student is in b) or 'ahead'.
  function trailLead(states, a, b) { return states[b] === 'walked' ? 'walked' : states[b] === 'here' && states[a] === 'walked' ? 'here' : 'ahead'; }
  // linkState(S, from, to): how a link from a skill to one that needs it is drawn while it is lit: 'walked' (both
  // done), 'here' (the skill under it is done and the one over it is where the student is or what they work on),
  // else 'ahead'.
  function linkState(S, from, to) {
    var done = function (id) { return !!S && doneNow(S.status[id]); };
    if (done(from) && done(to)) return 'walked';
    return done(from) && !!S && (S.here === to || S.status[to] === 'working') ? 'here' : 'ahead';
  }
  // firstOf(list, has): the first key of a config list that applies (the ONE chip, flag or mark a card shows)
  function firstOf(list, has) { for (var i = 0; i < (list || []).length; i++) if (has[list[i]]) return list[i]; return null; }

  // The page's data blob from what the student page already has (src/app.js passes window.StepCheckSkillMap,
  // StepCheckSkillMapEs, StepCheckData's problems and catalog, and the branch names from src/strings.js): the fields
  // model() reads, nothing more. The audit-only parts (content counts, the content report, the standards) stay empty.
  function pageData(src) {
    src = src || {};
    var mistakes = {};
    (src.mistakes || []).forEach(function (m) { mistakes[m.id] = { label: m.label, skill: m.skill || null }; });
    return {
      skills: (src.skills || []).map(function (s) {
        return { id: s.id, name: s.name, shortName: s.shortName || '', unit: s.unit, order: s.order, standards: (s.standards || []).slice(), studentDescription: s.studentDescription || '',
          prerequisites: (s.prerequisites || []).slice(), commonMistakes: (s.commonMistakes || []).slice(), engineSupport: s.engineSupport || 'not-yet', reviewNotes: s.reviewNotes || '' };
      }),
      skillsEs: src.skillsEs || {},
      branchNames: src.branchNames || { en: {}, es: {} },
      // a problem's id and skills only: the tree never shows a problem's text (the Practice tab does)
      problems: (src.problems || []).map(function (p) { var o = { id: p.id, skills: (p.skills || []).slice(), mistake: p.mistake || null }; if (p.pool) o.pool = true; return o; }),
      mistakes: mistakes,
      counts: { items: {}, examples: {}, warmups: {} },
      typedSkillIds: (src.typedSkillIds || []).slice(),
      dropped: {},
      extensions: [],
      standards: { standards: [] }
    };
  }

  // ------------------------------------------------------------------ the audit notes as plain text
  function notesText(M, notes) {
    var lines = [], sk = (notes && notes.skills) || {}, st = (notes && notes.standards) || {};
    var sIds = M.ids.filter(function (id) { return sk[id] && String(sk[id]).replace(/\s+/g, ''); });
    var stCodes = M.standards.list.filter(function (x) { return st[x.code] && String(st[x.code]).replace(/\s+/g, ''); });
    lines.push('Skill tree explorer: audit notes');
    lines.push('');
    lines.push('Skills (' + sIds.length + ')');
    sIds.forEach(function (id) { lines.push(id + ' | ' + M.skills[id].nameEn + ' | ' + String(sk[id]).replace(/\s+/g, ' ').replace(/^ | $/g, '')); });
    lines.push('');
    lines.push('Standards (' + stCodes.length + ')');
    stCodes.forEach(function (x) { lines.push(x.code + ' | ' + x.title + ' | ' + String(st[x.code]).replace(/\s+/g, ' ').replace(/^ | $/g, '')); });
    return lines.join('\n') + '\n';
  }

  // The view a hash link names: #map, #branch-<unit>, #skill-<id>, #problem-<id>, #standard-<code>. On the student page
  // (student true) only #map, #branch-… and #skill-… name a view; any other hash is { view: null } and is left alone.
  function parseHash(M, hash, student) {
    var h = String(hash || '').replace(/^#/, '');
    try { h = decodeURIComponent(h); } catch (e) { /* keep it as typed */ }
    var m = /^(branch|skill|problem|standard)-(.+)$/.exec(h);
    if (m && m[1] === 'branch' && M.regions[m[2]]) return { view: 'branch', unit: m[2] };
    if (m && m[1] === 'skill' && M.skills[m[2]]) return { view: 'branch', unit: M.skills[m[2]].unit, skill: m[2] };
    if (student) return h === 'map' ? { view: 'map' } : { view: null };
    if (m && m[1] === 'problem' && M.problemById[m[2]]) return { view: null, problem: m[2] };
    if (m && m[1] === 'standard' && M.standards.list.some(function (x) { return x.code === m[2]; })) return { view: null, standard: m[2] };
    return { view: 'map' };
  }

  var API = { model: model, ancestors: ancestors, descendants: descendants, route: route, light: light, filter: filter, search: search, searchNames: searchNames, find: find, searchProblems: searchProblems,
    miniMap: miniMap, studentStates: studentStates, realStates: realStates, leftToDo: leftToDo, startedOn: startedOn, studentRegion: studentRegion, pageData: pageData, notesText: notesText, parseHash: parseHash,
    regionState: regionState, nearCount: nearCount, wayIn: wayIn, trail: trail, trailLead: trailLead, linkState: linkState, firstOf: firstOf,
    practiceWords: practiceWords, config: CONFIG };
  // ------------------------------------------------------------------ the page (the only DOM code)
  // mount(doc, data, opts): builds the explorer into #te-root. opts.config merges into src/tree-explorer-config.js.
  // Every element is made with createElement / createElementNS and textContent. Nothing is stored or sent: the notes,
  // the mode and the filters live in this closure until the page is closed.
  // Student mode (opts.mode 'student', the student page's tree tab, src/app.js):
  //   opts.root      the element to build into (default #te-root)
  //   opts.escapeRoot  the part of the page where Escape closes the drawer (default opts.root; an element or anything with contains(node))
  //   opts.model     a model already built (src/app.js shares one with the "What you just practiced" mini-map)
  //   opts.t(k, v)   the student's words (src/strings.js), English or Spanish; the explorer adds none of its own
  //   opts.states()  realStates() for the visit's record, read again at every redraw
  //   opts.details(el, id)  fills the side drawer for a skill (the page's own panel: status, practice, the unlock check)
  //   opts.decorate(button, id)  adds the page's marks to a skill's button (the tutor view, the map review, a stuck
  //                  skill's smaller steps, a skill that just opened)
  //   opts.markers() { quest: [skill ids], missions: { unit: { status, words, go } } } for the map and the climbs
  //   opts.onShow(route) told before a hash link is drawn (the page opens the tree tab: switching only hides and shows)
  //   opts.onSelect(id) told when a skill is picked or let go (null)
  //   opts.onRegionTap(unit) told when the student taps a region's card on the world map (step N; never a hash link or chip)
  //   opts.regionNote(unit) -> a node for the region's header, or null (step N: the region check's quiet offer)
  //   opts.onRoute(route) told of every view shown ({ view, unit, skill }), just before it is drawn (step N)
  // It returns { model, state, render, show(hash), select(id), focusSkill(id), pick(p), setModel(M) }. pick(p) opens the
  // tree as a skill picker for a later caller: p = { onPick(id), used: [ids], usedText, picked: [ids] }; a tap on a skill
  // calls onPick instead of opening the drawer, and a skill in `used` carries a chip with usedText; pick(null) ends it.
  // p.details(el, id, { close }), when given, fills the drawer of a skill shown while picking (Part B: the skill's description, a
  // short example and "Use this skill for line n") in place of opts.details and the goal box.
  function mount(doc, data, opts) {
    opts = opts || {};
    var student = opts.mode === 'student';
    var win = doc.defaultView || {}, loc = win.location || { search: '', hash: '' };
    var lang = student ? (opts.lang === 'es' ? 'es' : 'en') : /[?&]lang=es\b/.test(loc.search || '') ? 'es' : 'en';
    var M = opts.model || model(data, { lang: lang, config: opts.config, cat: opts.cat });
    var C = M.C, rootEl = opts.root || doc.getElementById('te-root');
    var SVGNS = 'http://www.w3.org/2000/svg';
    var st = { view: 'map', unit: null, skill: null, goal: null, light: null, filter: null, student: student, example: 'new', showSoon: false,
      panel: null, opener: null, notes: { skills: {}, standards: {} }, pq: '', pu: '', pf: false, shown: C.problemsPage, demo: false, copyText: '', pick: null, shownHash: null };
    var studentCache = {}, linesObserver = null, els = {}, live = null, api = null;
    var W = function (k, v) { return opts.t ? opts.t(k, v) : k; };
    var PICK = student ? 'pick' : 'skill';   // what picking a skill lights: a student's pick, its direct needs and openings; the audit page, everything under and over it
    M.api = API;

    // ---------------------------------------------------------------- little builders
    function h(tag, attrs, kids) {
      var e = doc.createElement(tag);
      keys(attrs || {}).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'text') e.textContent = v;
        else if (k === 'on') keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
        else if (k === 'style') keys(v).forEach(function (p) { e.style.setProperty(p, v[p]); });
        else e.setAttribute(k, v === true ? '' : String(v));
      });
      (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); });
      return e;
    }
    function s(tag, attrs, kids) {
      var e = doc.createElementNS(SVGNS, tag);
      keys(attrs || {}).forEach(function (k) { if (attrs[k] !== null && attrs[k] !== undefined) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, String(attrs[k])); } });
      (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
      return e;
    }
    function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
    function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
    function langAttr() { return lang === 'es' && !student ? 'es' : null; }
    function nameOf(id) { return student ? M.skills[id].plain : M.skills[id].name; }
    // a skill's name; a short run of math in it stays on one line ("Factor a trinomial x² + bx + c" never leaves the c alone)
    var MATH_TERM = '[\u2212+\\-]?(?:[0-9A-Za-z.\u221a\u00b2\u00b3\u00b9\u2070\u2074-\u2079()|]|\\^)+';
    var MATH_OP = '[+\u2212\\-=<>\u2264\u2265\u00b7\u00d7\u00f7/\u00b1]';
    var MATH_RUN = new RegExp(MATH_TERM + '(?:(?:\\s+' + MATH_OP + '\\s+|' + MATH_OP + ')' + MATH_TERM + ')+', 'g');
    function keepMath(text) {
      var out = [], last = 0, m;
      MATH_RUN.lastIndex = 0;
      while ((m = MATH_RUN.exec(text))) {
        if (m[0].length > 26 || !/[0-9]|\s[+\u2212\-=<>\u2264\u2265\u00b7\u00d7\u00f7\u00b1]\s/.test(m[0])) continue;
        if (m.index > last) out.push(text.slice(last, m.index));
        out.push(h('span', { 'class': 'te-keep', text: m[0] }));
        last = m.index + m[0].length;
      }
      if (last < text.length) out.push(text.slice(last));
      return out;
    }
    function skillName(id) { return h('span', { lang: langAttr() }, keepMath(String(nameOf(id)))); }
    // a region's name; a part in parentheses stays on one line ("Ground work (grades 6–8)" never breaks after the dash)
    function regionName(u) {
      var name = M.regions[u].name, m = /^(.*\S)(\s+)(\([^()]*\))$/.exec(name);
      if (!m) return h('span', { lang: langAttr(), text: name });
      return h('span', { lang: langAttr() }, [m[1] + m[2], h('span', { 'class': 'te-keep', text: m[3] })]);
    }
    function icon(u, cls) {
      var ic = M.regions[u].icon, box = h('span', { 'class': 'te-icon ' + (cls || ''), 'aria-hidden': 'true' });
      if (ic.text) { if (String(ic.text).length > 4) box.className += ' te-icon--long'; box.appendChild(h('span', { 'class': 'te-icon__text', text: ic.text })); return box; }   // (a long sign, "1,2,3": its box grows to hold it)
      var svg = s('svg', { viewBox: '0 0 24 24', width: 24, height: 24, focusable: 'false' });
      (ic.paths || []).forEach(function (d) { svg.appendChild(s('path', { d: d, 'class': 'te-icon__line' })); });
      if (ic.dot) svg.appendChild(s('circle', { cx: ic.dot[0], cy: ic.dot[1], r: 2.4, 'class': 'te-icon__dot' }));
      (ic.bars || []).forEach(function (b) { svg.appendChild(s('rect', { x: b[0] - 2, y: b[1], width: 4, height: 21 - b[1], 'class': 'te-icon__bar' })); });
      box.appendChild(svg);
      return box;
    }
    // a line icon of the friendly look (src/look-icons.js, on the student page), aria-hidden; the glyph when it is not there
    function lineIcon(name, glyph, cls) {
      var IC = student && win && win.StepCheckIcons, el = IC ? IC.draw(name, doc, { className: 'te-ico' + (cls ? ' ' + cls : '') }) : null;
      return el || h('span', { 'class': cls || null, 'aria-hidden': 'true', text: glyph + ' ' });
    }
    function regionStyle(u) { var o = {}; o['--rc'] = 'var(' + M.regions[u].token + ')'; o['--rc-soft'] = 'var(' + M.regions[u].token + '-soft)'; return o; }
    function focusKey(key, noScroll) {
      if (!key) return false;
      var e = rootEl.querySelector('[data-key="' + String(key).replace(/["\\]/g, '\\$&') + '"]');
      if (e && e.offsetParent !== null) { e.focus({ preventScroll: !!noScroll }); return true; }
      return false;
    }
    function go(hash) {
      if (student) { showRoute(hash); pushHash(hash); return; }
      if (('#' + String(loc.hash || '').replace(/^#/, '')) === hash) onHash(); else loc.hash = hash;
    }
    // student mode: the address shows the view (a link to it works), with no reload and no hashchange to wait for
    function pushHash(hash) {
      try { if (win.history && win.history.pushState && String(loc.hash || '') !== hash) win.history.pushState(null, '', hash); } catch (e) { /* a sandboxed frame: the view still shows */ }
    }
    function students() {
      if (student) return live || (live = opts.states ? opts.states() : null);
      return studentCache[st.example] || (studentCache[st.example] = studentStates(M, st.example));
    }
    function currentLight() { return st.light ? light(M, st.light.kind, st.light.id) : null; }
    function filterSet() { var o = {}; if (st.filter) filter(M, st.filter).forEach(function (id) { o[id] = true; }); return o; }
    function hiddenSoon(id) {
      if (student) { var S0 = students(); return !st.showSoon && !!S0 && S0.status[id] === 'soon'; }
      return st.student && !st.showSoon && !M.skills[id].canFinish;
    }
    // a touch screen with no mouse (a phone or tablet): the region's help says "Tap", not arrow keys and Tab (4.11)
    function touchScreen() {
      try { return !!(win.matchMedia && win.matchMedia('(hover: none) and (pointer: coarse)').matches); } catch (e) { return false; }
    }
    function markers() { return (student && opts.markers ? opts.markers() : null) || { quest: [], missions: {} }; }
    // a small rocket drawn in code: the student's rocket on the world map (src/app.js draws the big one)
    function rocketIcon() {
      return s('svg', { 'class': 'te-rocket', viewBox: '0 0 24 24', width: 18, height: 18, 'aria-hidden': 'true', focusable: 'false' }, [
        s('path', { d: 'M12 2.5c3.2 2.8 4.4 6.6 4.2 11L12 17.6l-4.2-4.1c-.2-4.4 1-8.2 4.2-11z', 'class': 'te-rocket__body' }),
        s('path', { d: 'M7.9 12.6 5 17.4h3.6M16.1 12.6l2.9 4.8h-3.6M10.4 19.2 12 22l1.6-2.8', 'class': 'te-rocket__fins' }),
        s('circle', { cx: 12, cy: 9, r: 1.7, 'class': 'te-rocket__window' })]);
    }

    // ---------------------------------------------------------------- the frame
    clear(rootEl);
    var head = student ? null : h('header', { 'class': 'masthead te-mast' }, [
      h('div', { 'class': 'masthead__top' }, [
        h('span', { 'class': 'eyebrow', text: 'Algebra Step Checker · Audit mockup' }),
        h('span', { 'class': 'te-mast__tools' }, [
          h('label', { 'class': 'te-inline', 'for': 'te-theme' }, ['Theme ']),
          els.theme = h('select', { id: 'te-theme', on: { change: function () { var v = els.theme.value; if (v === 'auto') doc.documentElement.removeAttribute('data-theme'); else doc.documentElement.setAttribute('data-theme', v); } } },
            [h('option', { value: 'auto', text: 'Auto' }), h('option', { value: 'light', text: 'Light' }), h('option', { value: 'dark', text: 'Dark' })]),
          h('a', { 'class': 'lang-btn te-lang', href: (lang === 'es' ? '?lang=en' : '?lang=es') + (loc.hash || ''), lang: lang === 'es' ? 'en' : 'es', text: lang === 'es' ? 'English' : 'Español' })
        ])
      ]),
      h('h1', { text: 'Skill tree explorer' }),
      h('p', { 'class': 'lede', text: 'A clickable mockup of a redesigned skill tree, made from the real skill map. Everything is open, so you can check the skills, the branches, the links, the standards and which practice problems land where. Notes stay on this page: nothing is stored or sent.' })
    ]);
    if (head) rootEl.appendChild(head);
    els.bar = h('div', { 'class': 'te-bar', role: 'region', 'aria-label': student ? W('tx-bar-aria') : 'Find, filter and modes' });
    els.results = h('div', { 'class': 'te-results', 'aria-live': 'polite' });
    els.body = h('div', { 'class': 'te-body' });
    els.panel = h('aside', { 'class': 'te-panel panel', id: 'te-panel', 'aria-labelledby': 'te-panel-title', 'aria-label': student ? W('tx-panel-aria') : null, hidden: true });
    if (student) {
      // The student's frame ("Trail", step R7): one section for the view that shows (the world map or a region). Its top
      // row: what leads the view (the map's title; a region's way back), then what the page adds (opts.tools: the key
      // to the marks) and the search, which stay put from view to view. Then the view's head (a region's name, its
      // one line and its neighbours), and under it the map, or the region's climb with the skill's drawer beside it:
      // the head keeps the sheet's whole width, so nothing over the climb moves when the drawer opens.
      els.lead = h('div', { 'class': 'te-top__lead' });
      els.tools = h('div', { 'class': 'te-top__tools' }, [opts.tools ? opts.tools() : null, els.bar]);
      els.zone = h('div', { 'class': 'te-zone' });
      els.stage = h('div', { 'class': 'te-stage' });
      els.body.appendChild(els.stage);
      els.body.appendChild(els.panel);
      els.sec = h('section', { 'class': 'te-map' }, [h('div', { 'class': 'te-top' }, [els.lead, els.tools]), els.zone, els.body]);
      els.view = h('div', { 'class': 'te-view', id: 'te-view', tabindex: '-1' }, [els.sec]);
      rootEl.appendChild(els.view);
    } else {
      rootEl.appendChild(els.bar);
      rootEl.appendChild(els.results);
      els.view = h('main', { 'class': 'te-view', id: 'te-view', tabindex: '-1' });
      els.body.appendChild(els.view);
      els.body.appendChild(els.panel);
      rootEl.appendChild(els.body);
    }
    els.live = h('p', { 'class': 'sr-only', 'aria-live': 'polite', id: 'te-live' });
    rootEl.appendChild(els.live);

    // ---------------------------------------------------------------- the toolbar: search, filters, modes, panels
    function buildBar() {
      var typed = student && els.search ? els.search.value : '', hadFocus = student && els.search && doc.activeElement === els.search;
      clear(els.bar);
      if (student) { els.bar.setAttribute('aria-label', W('tx-bar-aria')); els.panel.setAttribute('aria-label', W('tx-panel-aria')); }   // again on a language change
      var searchBox = h('div', { 'class': 'te-search' });
      searchBox.appendChild(h('label', { 'for': 'te-search', text: student ? W('tx-search') : 'Find a skill' }));
      els.search = h('input', { id: 'te-search', type: 'search', enterkeyhint: 'search', autocomplete: 'off', placeholder: student ? W('tx-search-try') : 'Try “slope” or “factor”', 'aria-describedby': 'te-search-help', 'aria-controls': 'te-search-list' });
      els.searchList = h('ul', { 'class': 'te-search__list', id: 'te-search-list', hidden: true, 'aria-label': student ? W('tx-search-list') : 'Matching skills' });
      searchBox.appendChild(els.search);
      searchBox.appendChild(h('span', { 'class': 'sr-only', id: 'te-search-help', text: student ? W('tx-search-help') : 'Type part of a skill name. Press Enter to go to the first match, or the down arrow to pick one.' }));
      searchBox.appendChild(els.searchList);
      if (typed) { els.search.value = typed; }
      els.search.addEventListener('input', renderSearch);
      els.search.addEventListener('keydown', function (e) {
        var first = els.searchList.querySelector('button');
        if (e.key === 'Enter') { e.preventDefault(); if (first && els.searchList.getAttribute('data-near') === 'true') first.focus(); else if (first) first.click(); }   // (the closest ones are a guess: Enter goes to the first, a second one opens it)
        else if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
        else if (e.key === 'Escape' && els.search.value) { e.preventDefault(); e.stopPropagation(); els.search.value = ''; renderSearch(); }
      });
      els.bar.appendChild(searchBox);
      if (typed) renderSearch();
      if (hadFocus) els.search.focus();
      if (student) {
        // coming soon stays behind its switch (off by default): a coming-soon skill never blocks the skills after it.
        // The switch shows only while some skill is coming soon (or it is on), so it never sits there doing nothing.
        var S1 = students(), anySoon = !!S1 && Object.keys(S1.counts || {}).some(function (u) { return S1.counts[u].soon > 0; });
        if (!anySoon && !st.showSoon) return;
        var soonBox = h('input', { type: 'checkbox', id: 'te-soon', 'data-key': 'show-soon', checked: st.showSoon ? true : null, on: { change: function () { st.showSoon = soonBox.checked; live = null; renderView(); } } });
        els.bar.appendChild(h('div', { 'class': 'te-modes' }, [h('label', { 'class': 'te-check', 'for': 'te-soon' }, [soonBox, ' ' + W('tx-show-soon')])]));
        return;
      }

      var fs = h('div', { 'class': 'te-filters', role: 'group', 'aria-label': 'Filters (one at a time)' }, [h('span', { 'class': 'te-group-label', 'aria-hidden': 'true', text: 'Filters' })]);
      C.filters.forEach(function (f) {
        fs.appendChild(h('button', { type: 'button', 'class': 'te-toggle', 'data-key': 'filter-' + f.id, 'data-filter': f.id, 'aria-pressed': st.filter === f.id ? 'true' : 'false', text: f.label,
          on: { click: function () { st.filter = st.filter === f.id ? null : f.id; buildBar(); renderResults(); renderView(); focusKey('filter-' + f.id); } } }));
      });
      els.bar.appendChild(fs);

      var modes = h('div', { 'class': 'te-modes', role: 'group', 'aria-label': 'Mode' });
      modes.appendChild(h('button', { type: 'button', 'class': 'te-toggle te-toggle--mode', 'data-key': 'mode-student', 'aria-pressed': st.student ? 'true' : 'false', text: 'See it as a student',
        on: { click: function () { st.student = !st.student; buildBar(); renderView(); if (st.panel) renderPanel(); focusKey('mode-student'); say(st.student ? 'Student preview on: example progress, not real data.' : 'Audit mode: everything is open.'); } } }));
      if (st.student) {
        var sel = h('select', { id: 'te-example', 'data-key': 'example', on: { change: function () { st.example = sel.value; renderView(); if (st.panel) renderPanel(); } } });
        C.examples.list.forEach(function (x) { sel.appendChild(h('option', { value: x.id, selected: st.example === x.id ? true : null, text: x.label })); });
        modes.appendChild(h('label', { 'class': 'te-inline', 'for': 'te-example', text: 'Example' }));
        modes.appendChild(sel);
        modes.appendChild(h('span', { 'class': 'te-example-note', text: 'Example progress, not real data' }));
        var cb = h('input', { type: 'checkbox', id: 'te-soon', 'data-key': 'show-soon', checked: st.showSoon ? true : null, on: { change: function () { st.showSoon = cb.checked; renderView(); } } });
        modes.appendChild(h('label', { 'class': 'te-check', 'for': 'te-soon' }, [cb, ' Show coming soon']));
      } else modes.appendChild(h('span', { 'class': 'te-example-note', text: 'Audit mode: everything is open' }));
      els.bar.appendChild(modes);

      var tools = h('div', { 'class': 'te-tools', role: 'group', 'aria-label': 'Panels' });
      [['problems', 'Problems'], ['standards', 'Standards'], ['notes', 'Notes']].forEach(function (p) {
        tools.appendChild(h('button', { type: 'button', 'class': 'btn btn--ghost te-tool', 'data-key': 'tool-' + p[0], 'aria-pressed': st.panel === p[0] ? 'true' : 'false', 'aria-controls': 'te-panel', text: p[1],
          on: { click: function () { if (st.panel === p[0]) closePanel(); else openPanel(p[0], 'tool-' + p[0]); } } }));
      });
      els.bar.appendChild(tools);
    }
    function renderSearch() {
      // the student's box reads what was typed word by word (find); the audit page's looks for it inside the names, as before
      var typed = els.search.value, F = student ? find(M, typed) : { ids: searchNames(M, typed), regions: [], near: false }, k = 0;
      clear(els.searchList);
      els.searchList.hidden = student ? !/\S/.test(typed) : !typed;
      els.searchList.setAttribute('data-near', F.near ? 'true' : 'false');
      var hit = function (attrs, hash, opener, kids) {
        var n = k++;
        attrs.type = 'button'; attrs['class'] = 'te-search__hit';
        attrs.on = {
          click: function () { els.search.value = ''; renderSearch(); if (opener) st.opener = opener; go(hash); },
          keydown: function (e) {
            var all = els.searchList.querySelectorAll('button');
            if (e.key === 'ArrowDown' && all[n + 1]) { e.preventDefault(); all[n + 1].focus(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); (all[n - 1] || els.search).focus(); }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); els.search.focus(); }
          }
        };
        els.searchList.appendChild(h('li', {}, [h('button', attrs, kids)]));
      };
      var none = !F.ids.length && !F.regions.length, note = els.searchList.hidden ? '' : none ? (student ? W('tx-search-none') : 'No skill matches.') : F.near ? W('tx-search-near') : '';
      if (note) els.searchList.appendChild(h('li', { 'class': 'te-search__none', text: note }));
      F.regions.forEach(function (u) { hit({ 'data-unit': u }, '#branch-' + u, null, [regionName(u), h('span', { 'class': 'te-search__where' }, [' · ', W('tx-search-region')])]); });
      F.ids.forEach(function (id) { hit({ 'data-id': id }, '#skill-' + id, 'skill-' + id, [skillName(id), h('span', { 'class': 'te-search__where' }, [' · ', regionName(M.skills[id].unit)])]); });
      // said to a screen reader when it changes: what the list holds, before anyone goes into it
      var said = !student || els.searchList.hidden ? '' : none ? note : (note ? note + ' ' : '') + W('tx-search-count', { n: k });
      if (student && said !== els.searchSaid) { els.searchSaid = said; if (said) say(said); }
    }
    function renderResults() {
      clear(els.results);
      if (!st.filter) return;
      var ids = filter(M, st.filter), label = '';
      C.filters.forEach(function (f) { if (f.id === st.filter) label = f.label; });
      var p = h('p', { 'class': 'te-results__line' }, [h('strong', { text: plural(ids.length, 'skill') + ' match “' + label + '”.' }), ids.length ? ' They are marked on the map and in each branch; the rest are faded.' : ' Nothing to mark.']);
      els.results.appendChild(p);
      if (!ids.length) return;
      var det = h('details', { 'class': 'te-results__list' }, [h('summary', { text: 'List them' })]);
      var ul = h('ul', { 'class': 'te-chiplist' });
      ids.forEach(function (id) { ul.appendChild(h('li', {}, [skillButton(id, 'res')])); });
      det.appendChild(ul);
      els.results.appendChild(det);
    }
    function skillButton(id, prefix, extra) {
      return h('button', { type: 'button', 'class': 'te-link', 'data-key': prefix + '-' + id, 'data-id': id, style: regionStyle(M.skills[id].unit),
        on: { click: function () { st.opener = prefix + '-' + id; go('#skill-' + id); } } }, [icon(M.skills[id].unit, 'te-icon--sm'), skillName(id), extra ? h('span', { 'class': 'te-link__extra' }, [' · ', extra]) : null]);
    }
    function say(text) { els.live.textContent = ''; els.live.textContent = text; }
    // a sentence for a label: a period after words that don't end in one already (never "launch!.")
    function endDot(x) { x = String(x); return /[.!?…]$/.test(x) ? x : x + '.'; }

    // ---------------------------------------------------------------- the view: world map or branch
    function renderView() {
      var active = doc.activeElement, key = active && active.getAttribute ? active.getAttribute('data-key') : null;
      if (linesObserver) { linesObserver.disconnect(); linesObserver = null; }
      // (the student's view is drawn again in place for a pick, a mark or a language: the sheet keeps its height while
      // its parts are empty, so the page is never shorter for a moment and the browser never moves the scroll to fit
      // it. Scroll anchoring is not relied on.)
      var hold = student && els.sec.offsetHeight ? els.sec.offsetHeight : 0;
      if (hold) els.sec.style.minHeight = hold + 'px';
      if (student) { clear(els.lead); clear(els.zone); clear(els.stage); } else clear(els.view);
      if (student) { var S1 = students(); els.sec.setAttribute('data-calm', S1 && S1.calm ? 'true' : 'false'); }
      if (st.view === 'branch' && M.regions[st.unit]) renderBranch(st.unit); else renderMap();
      if (hold) els.sec.style.minHeight = '';
      if (key && rootEl.contains(active) === false) focusKey(key);
    }
    // the student's section says which view it holds (its class, its name, the region and the region's colors)
    function studentSection(cls, titleId, u) {
      els.sec.className = cls;
      els.sec.setAttribute('aria-labelledby', titleId);
      if (u) els.sec.setAttribute('data-unit', u); else els.sec.removeAttribute('data-unit');
      ['--rc', '--rc-soft'].forEach(function (p) { els.sec.style.removeProperty(p); });
      if (u) { var o = regionStyle(u); keys(o).forEach(function (p) { els.sec.style.setProperty(p, o[p]); }); }
    }

    function regionInfo(u, L, F) {
      var R = M.regions[u], bits = [], lit = L ? (L.regions[u] || 0) : 0, matches = 0;
      R.skills.forEach(function (id) { if (F[id]) matches++; });
      bits.push(plural(R.skills.length, 'skill'));
      bits.push(R.practice + ' practice now, ' + R.soon + ' coming soon');
      bits.push(plural(R.problems, 'practice problem'));
      if (R.boss) bits.push('boss mission');
      return { bits: bits, lit: lit, matches: matches };
    }
    // a region card as a student sees it: done of total, and its markers (the rocket where the student is, today's
    // quest, the mission once it can be flown, "Locked" while nothing in it can be practiced yet). Every marker is in
    // the label; the card shows the first of C.student.chips that applies. A region that is done always shows the green
    // tick and "Done", and under it one line more (C.student.doneLine: its mission).
    function studentCard(u, L, S, RS, mk) {
      var R = M.regions[u], kids = [], words = [], lit = L ? (L.regions[u] || 0) : 0;
      var pct = RS.total ? Math.round(RS.done / RS.total * 100) : 0, doneWords = W('tx-card-done', { n: RS.done, total: RS.total });
      var quest = (mk.quest || []).filter(function (id) { return M.skills[id] && M.skills[id].unit === u; });
      // a region's mission is on its card only once it can be flown or was flown, never "Locked" (second pass of the redesign)
      var ms = (mk.missions || {})[u];
      if (ms && ms.status === 'locked') ms = null;
      var on = { lit: !!lit, here: RS.here, quest: quest.length > 0, done: RS.state === 'done', locked: RS.state === 'locked' };
      if (ms) on['mission-' + ms.status] = true;
      var top = firstOf(C.student.chips, on), under = on.done ? firstOf(C.student.doneLine, on) : null, chips = h('span', { 'class': 'te-card__chips' });
      var chip = function (key, cls, attrs, inner) {
        var a = { 'class': 'te-badge ' + cls + (key === top ? ' is-top' : key === under ? ' is-under' : ''), hidden: key === top || key === under ? null : true };
        keys(attrs || {}).forEach(function (x) { a[x] = attrs[x]; });
        chips.appendChild(h('span', a, inner));
      };
      kids.push(h('span', { 'class': 'te-card__head' }, [icon(u), h('span', { 'class': 'te-card__name' }, [regionName(u)])]));
      if (on.done) chip('done', 'te-badge--done', null, [h('span', { 'class': 'te-badge__disc' }, [lineIcon('check', '✓')]), W('tree-st-done')]);   // (the count in the label says it)
      kids.push(h('span', { 'class': 'te-card__progress' }, [h('span', { 'class': 'te-card__bar', 'aria-hidden': 'true' }, [h('span', { 'class': 'te-card__fill', style: { width: pct + '%' } })]), h('span', { 'class': 'te-card__count', text: doneWords })]));
      words.push(endDot(doneWords));
      var hereWords = W(S && S.calm ? 'tx-today' : 'tx-here');   // nothing this visit shows it yet: "Start here today"
      if (on.here) { chip('here', 'te-badge--here', { 'data-here': 'true' }, [S && S.calm ? lineIcon('star', '★') : rocketIcon(), ' ' + hereWords]); words.push(endDot(hereWords)); }
      if (on.quest) { chip('quest', 'te-badge--quest', { 'data-quest': 'true' }, [lineIcon('target', '◆'), W('quest-aria')]); words.push(endDot(W('quest-aria'))); }
      if (ms) { chip('mission-' + ms.status, 'te-card__boss te-mission te-mission--' + ms.status, { 'data-mission': ms.status }, [lineIcon(ms.status === 'launched' ? 'check' : 'rocket', ms.status === 'launched' ? '✓' : '➚'), ms.short]); words.push(endDot(ms.short)); }
      if (lit) { chip('lit', 'te-badge--lit', null, [lineIcon('star', '★'), W('tx-lit', { n: lit })]); words.push(endDot(W('tx-lit', { n: lit }))); }
      if (on.locked) { chip('locked', 'te-badge--locked', null, [lineIcon('lock', '🔒︎'), W('tree-st-locked')]); words.push(endDot(W('tree-st-locked'))); }
      if (chips.firstChild) kids.push(chips);
      return { kids: kids, info: { lit: lit, matches: 0 }, label: R.name + '. ' + words.join(' ') + ' ' + W('tx-open-region') };
    }
    // ---- the student's world map ("Trail", step R7): labelled tier rows of real cards at every width, the start row
    // first; the roads are gone (the rail beside the rows says the order, and where the student is on it). A card: the
    // region's glyph on its tint, its name, a bar with "n of m done" and ONE chip (C.student.chips: the first that
    // applies; the others stay in the card for its label and are not shown).
    function studentMapCard(u, L, S, RS, mk) {
      var body = studentCard(u, L, S, RS, mk), root = M.units[0];
      return h('button', { type: 'button', 'class': 'te-card te-card--' + RS.state + (RS.here ? ' te-card--here' : '') + (u === root ? ' te-card--ground' : '') + (L ? (body.info.lit ? ' is-lit' : ' is-dim') : ''),
        'data-unit': u, 'data-key': 'card-' + u, 'data-state': RS.state, 'aria-label': body.label + (u === root ? ' ' + W('tx-ground') : ''), style: regionStyle(u),
        on: { click: function () { if (opts.onRegionTap) opts.onRegionTap(u); go('#branch-' + u); } } }, body.kids);
    }
    function studentMap(wrap, L) {
      var S = students(), root = M.units[0], mk = markers(), states = {}, tiers = [], t;
      for (t = 0; t < C.tiers.length; t++) tiers.push(M.units.filter(function (u) { return M.regions[u].tier === t; }));
      M.units.forEach(function (u) { states[u] = regionState(M, S, u, st.showSoon); });
      var path = trail(tiers, S ? S.hereUnit : null, function (u) { return states[u].state === 'done'; });
      var board = h('div', { 'class': 'te-board te-tiers' }), shown = [];
      tiers.forEach(function (units, k) { if (units.length) shown.push(k); });
      tiers.forEach(function (units, k) {
        if (!units.length) return;
        var tierName = W('tx-tier-' + k), nextUp = shown[shown.indexOf(k) + 1];
        var sec = h('section', { 'class': 'te-tier te-trail te-trail--' + path[k], 'aria-label': tierName, 'data-tier': k, 'data-trail': path[k], 'data-lead': nextUp === undefined ? 'end' : trailLead(path, k, nextUp) },
          [h('h4', { 'class': 'te-tier__name te-trail__label' }, [h('span', { 'class': 'te-trail__node', 'aria-hidden': 'true' }), h('span', { text: tierName })])]);
        var ul = h('ul', { 'class': 'te-tier__list' });
        units.forEach(function (u) { ul.appendChild(h('li', {}, [studentMapCard(u, L, S, states[u], mk)])); });
        sec.appendChild(ul);
        if (has(units, root)) sec.appendChild(h('p', { 'class': 'te-tier__note', text: W('tx-ground') }));
        board.appendChild(sec);
      });
      wrap.appendChild(board);
    }
    function cardBody(u, L, F, S) {
      var R = M.regions[u], info = regionInfo(u, L, F), kids = [];
      kids.push(h('span', { 'class': 'te-card__head' }, [icon(u), h('span', { 'class': 'te-card__name' }, [regionName(u)])]));
      if (S) {
        var c = S.counts[u], frac = c.total ? c.done / c.total : 0, r = 9, len = 2 * Math.PI * r;
        var ring = s('svg', { 'class': 'te-ring', viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': 'true', focusable: 'false' }, [
          s('circle', { cx: 12, cy: 12, r: r, 'class': 'te-ring__track' }),
          frac > 0 ? s('circle', { cx: 12, cy: 12, r: r, 'class': 'te-ring__fill', 'stroke-dasharray': (len * frac).toFixed(2) + ' ' + len.toFixed(2), transform: 'rotate(-90 12 12)' }) : null]);
        kids.push(h('span', { 'class': 'te-card__ring' }, [ring, h('span', { text: c.done + ' of ' + c.total + ' done' })]));
        if (S.hereUnit === u) kids.push(h('span', { 'class': 'te-badge te-badge--here', text: '📍︎ You are here' }));
      }
      kids.push(h('span', { 'class': 'te-card__short', 'aria-hidden': 'true', text: plural(R.skills.length, 'skill') + ' · ' + R.practice + ' now' + (R.soon ? ' · ' + R.soon + ' soon' : '') + ' · ' + plural(R.problems, 'problem') }));
      kids.push(h('span', { 'class': 'te-card__stat', text: plural(R.skills.length, 'skill') }));
      kids.push(h('span', { 'class': 'te-card__stat', text: R.practice + ' practice now · ' + R.soon + ' coming soon' }));
      kids.push(h('span', { 'class': 'te-card__stat', text: plural(R.problems, 'problem') }));
      if (R.boss) kids.push(h('span', { 'class': 'te-card__boss', title: R.boss.problem }, [h('span', { 'aria-hidden': 'true', text: '♛ ' }), 'Boss mission']));
      if (info.lit) kids.push(h('span', { 'class': 'te-badge te-badge--lit', text: '★ ' + info.lit + ' lit' }));
      if (st.filter && info.matches) kids.push(h('span', { 'class': 'te-badge te-badge--match', text: '⚑ ' + info.matches + ' match' }));
      return { kids: kids, info: info };
    }
    function cardLabel(u, info, S) {
      var R = M.regions[u], t = R.name + ': ' + info.bits.join(', ') + '.';
      if (S) t += ' ' + S.counts[u].done + ' of ' + S.counts[u].total + ' done' + (S.hereUnit === u ? ', you are here' : '') + '.';
      if (info.lit) t += ' ' + info.lit + ' lit.';
      if (st.filter) t += ' ' + info.matches + ' match the filter.';
      return t + ' Open this region.';
    }
    function renderMap() {
      var L = currentLight(), F = filterSet(), S = st.student ? students() : null, root = M.units[0], G = M.map;
      if (student) {
        // the student's map: its title leads the top row (the search is beside it), then the tier rows (studentMap)
        studentSection('te-map', 'te-map-title', null);
        els.lead.appendChild(h('div', { 'class': 'te-view__head' }, [h('h3', { id: 'te-map-title', 'class': 'step-title te-map__title' }, [lineIcon('map', ''), W('tx-map')])]));
        if (L) els.zone.appendChild(lightNote(L));
        studentMap(els.stage, L);
        return;
      }
      var wrap = h('section', { 'class': 'te-map', 'aria-labelledby': 'te-map-title' });
      wrap.appendChild(h('div', { 'class': 'te-view__head' }, [
        h('h2', { id: 'te-map-title', 'class': 'step-title', text: 'World map' }),
        h('p', { 'class': 'te-note', text: 'Tap a region to climb it. Roads join regions with ' + C.roads.main + ' or more prerequisite links (the number on the road); a region with no such road gets its strongest one. Every region also builds on Ground work.' })
      ]));
      if (L) wrap.appendChild(lightNote(L));
      // the board (wide views)
      var board = h('div', { 'class': 'te-board' });
      var svg = s('svg', { 'class': 'te-roads', viewBox: '0 0 ' + G.width + ' ' + G.height, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
      G.roads.forEach(function (r) {
        var lit = L && L.regions[r.a] && L.regions[r.b];
        svg.appendChild(s('path', { d: r.d, 'class': 'te-road__bed' + (lit ? ' is-lit' : '') }));
        svg.appendChild(s('path', { d: r.d, 'class': 'te-road' + (lit ? ' is-lit' : '') + (r.why === 'strongest' ? ' te-road--minor' : ''), 'data-a': r.a, 'data-b': r.b, 'data-count': r.count }));
      });
      board.appendChild(svg);
      G.roads.forEach(function (r) {
        board.appendChild(h('span', { 'class': 'te-road__n', 'aria-hidden': 'true', style: { left: (r.mid[0] / G.width * 100) + '%', top: (r.mid[1] / G.height * 100) + '%' }, text: String(r.count) }));
      });
      // the cards go in the order they are drawn (bottom tier up, left to right), so Tab follows the map; M.units keeps
      // the branch order for everything else
      M.units.slice().sort(function (a, b) { return (G.cards[a].tier - G.cards[b].tier) || (G.cards[a].x - G.cards[b].x); }).forEach(function (u) {
        var c = G.cards[u], body = cardBody(u, L, F, S);
        var b = h('button', { type: 'button', 'class': 'te-card' + (u === root ? ' te-card--ground' : '') + (L ? (body.info.lit ? ' is-lit' : ' is-dim') : '') + (st.filter && !body.info.matches ? ' is-filtered-out' : ''),
          'data-unit': u, 'data-key': 'card-' + u, 'aria-label': cardLabel(u, body.info, S) + (u === root ? ' Everything starts here.' : ''),
          style: merge(regionStyle(u), { left: (c.x / G.width * 100) + '%', top: (c.y / G.height * 100) + '%', width: (c.w / G.width * 100) + '%', height: (c.h / G.height * 100) + '%' }),
          on: { click: function () { go('#branch-' + u); } } }, body.kids);
        if (u === root) b.appendChild(h('span', { 'class': 'te-card__ground-note', text: 'Everything starts here. Direct links into it: ' + M.branchOrder.map(function (x) { return M.regions[x].name + ' ' + (M.roads.ground[x] || 0); }).join(' · ') + ' links.' }));
        board.appendChild(b);
      });
      wrap.appendChild(board);
      wrap.appendChild(h('p', { 'class': 'sr-only te-roadlist', text: 'Roads: ' + G.roads.map(function (r) { return M.regions[r.a].name + ' and ' + M.regions[r.b].name + ', ' + plural(r.count, 'link') + (r.why === 'strongest' ? ' (the strongest road of ' + M.regions[r.for || r.a].name + ')' : ''); }).join('; ') + '.' }));
      // the list (phones and narrow views): grouped by tier, the top tier first (the student's map, studentMap, reads
      // from where they start up, at every width)
      var list = h('div', { 'class': 'te-list' }), tierOrder = [];
      for (var tt0 = 0; tt0 < C.tiers.length; tt0++) tierOrder.push(tt0);
      tierOrder.reverse();
      tierOrder.forEach(function (t) {
        var units = M.units.filter(function (u) { return M.regions[u].tier === t; });
        if (!units.length) return;
        var tierName = C.tierNames[t] || ('Tier ' + t);
        var sec = h('section', { 'class': 'te-tier', 'aria-label': tierName }, [h('h3', { 'class': 'te-tier__name', text: tierName })]);
        var ul = h('ul', { 'class': 'te-tier__list' });
        units.forEach(function (u) {
          var body = cardBody(u, L, F, S), rd = G.roads.filter(function (r) { return r.a === u || r.b === u; });
          body.kids.push(h('span', { 'class': 'te-card__stat te-card__roads', text: u === root ? 'Everything starts here.' : 'Roads: ' + (rd.length ? rd.map(function (r) { return M.regions[r.a === u ? r.b : r.a].name + ' (' + r.count + ')'; }).join(', ') : 'none') }));
          ul.appendChild(h('li', {}, [h('button', { type: 'button', 'class': 'te-card te-lcard' + (L ? (body.info.lit ? ' is-lit' : ' is-dim') : '') + (st.filter && !body.info.matches ? ' is-filtered-out' : ''), 'data-unit': u, 'data-key': 'lcard-' + u,
            'aria-label': cardLabel(u, body.info, S), style: regionStyle(u), on: { click: function () { go('#branch-' + u); } } }, body.kids)]));
        });
        sec.appendChild(ul);
        list.appendChild(sec);
      });
      wrap.appendChild(list);
      els.view.appendChild(wrap);
    }
    function lightNote(L) {
      var t = '', p = h('div', { 'class': 'te-lightnote', role: 'status' });
      if (student && L.kind === 'goal') t = W('tx-lit-goal', { skill: nameOf(L.id) });
      else if (L.kind === 'skill') t = 'Lit: ' + M.skills[L.id].name + ', what it needs (↓) and what it opens (↑). The rest is faded.';
      else if (L.kind === 'goal') t = 'Goal: ' + M.skills[L.id].name + '. Its route is lit, numbered from the bottom of the map up.';
      else if (L.kind === 'problem') t = L.words + ' The route under them is lit.';
      else if (L.kind === 'standard') t = 'Lit: the skills tagged ' + L.id + '.';
      p.appendChild(h('p', { text: t }));
      p.appendChild(h('button', { type: 'button', 'class': 'btn btn--quiet', 'data-key': 'light-clear', text: student ? W('tx-lit-clear') : 'Clear the highlight', on: { click: function () { st.light = student && st.panel === 'skill' && st.skill ? { kind: PICK, id: st.skill } : null; if (L.kind === 'goal') st.goal = null; renderView(); if (st.panel) renderPanel(); focusKey('light-clear') || els.view.focus(); } } }));
      return p;
    }

    // one skill in a branch's climb: its button (name, status in words and an icon) and its chips
    // the student's tags: a line icon (aria-hidden) and the words; the audit page keeps its glyphs
    function roleTag(role, n) {
      if (student) {
        var sd = { selected: ['current', '●', W('tx-role-selected')], need: ['up', '↑', W('tx-role-need')], opens: ['down', '↓', W('tx-role-opens')],   // (the first row is at the top)
          route: n ? [null, '', W('tx-role-step', { n: n })] : ['up', '↑', W('tx-role-need')], goal: ['star', '★', W('tx-role-goal') + (n ? ', ' + W('tx-role-step', { n: n }) : '')] }[role];
        return sd ? h('span', { 'class': 'te-tag te-tag--' + role }, [sd[0] ? lineIcon(sd[0], sd[1]) : null, sd[2]]) : null;
      }
      var t = { selected: '● Selected', need: '↓ Needed', opens: '↑ Opens', main: '◆ Main skill', also: '◇ Also', route: n ? 'Step ' + n : '↓ Route', goal: '★ Goal' + (n ? ', step ' + n : ''), standard: '§ Tagged' }[role];
      return t ? h('span', { 'class': 'te-tag te-tag--' + role, text: t }) : null;
    }
    function statusBits(id, S) {
      var k = M.skills[id];
      if (!S) return { cls: k.canFinish ? 'te-st-practice' : 'te-st-soon', icon: k.canFinish ? '✓' : '◌', words: k.canFinish ? 'Practice now' : 'Coming soon' };
      var code = S.status[id], def = C.states[code] || { label: code, icon: '' };
      return { cls: 'te-st-' + code, icon: def.icon, svg: def.svg, words: student ? W('tree-st-' + code) : def.label, code: code };
    }
    // one skill in a branch's climb on the audit page (the student's card is studentNode): its button and its chips
    function nodeFor(id, L, F, S, steps) {
      var k = M.skills[id], role = L ? L.roles[id] : null, sb = statusBits(id, S), isNext = S && S.next === id;
      var cls = 'te-node ' + sb.cls + (role ? ' is-' + role : (L ? ' is-dim' : '')) + (st.filter && !F[id] ? ' is-filtered-out' : '') + (st.filter && F[id] ? ' is-match' : '') + (isNext ? ' is-next' : '') + (st.skill === id ? ' is-current' : '');
      var node = h('div', { 'class': cls, 'data-id': id, style: regionStyle(k.unit) });
      var bits = [h('span', { 'class': 'te-skill__name tree-node__name' }, [skillName(id)]), h('span', { 'class': 'te-skill__status tree-node__status' }, [h('span', { 'class': 'te-skill__icon', 'aria-hidden': 'true', text: sb.icon }), h('span', { 'class': 'te-skill__word', text: ' ' + sb.words })])];
      var label = nameOf(id) + '. ' + sb.words + '.';
      // the count on a working card (the student preview)
      if (S && sb.code === 'working') {
        var v = S.view[id], dots = h('span', { 'class': 'te-dots', 'aria-hidden': 'true' }), mine = v.clean + ' of ' + v.need + ' on your own';
        for (var d = 0; d < v.need; d++) dots.appendChild(h('span', { 'class': d < v.clean ? 'is-on' : '', text: d < v.clean ? '●' : '○' }));
        bits.push(h('span', { 'class': 'te-skill__progress' }, [dots, ' ' + mine]));
        label += ' ' + mine + '.';
      }
      if (isNext) { bits.push(h('span', { 'class': 'te-tag te-tag--next', text: '★ Recommended next' })); label += ' Recommended next.'; }
      if (!S && k.engine === 'partial') bits.push(h('span', { 'class': 'te-tag te-tag--quiet', text: 'engine: partial' }));
      if (!S && M.flags.flaggedSkills[id]) { bits.push(h('span', { 'class': 'te-tag te-tag--flag', text: '⚑ Audit flag' })); label += ' Has an audit flag.'; }
      if (k.enrichment) bits.push(h('span', { 'class': 'te-tag te-tag--quiet', text: 'enrichment' }));
      var n = steps ? steps[id] : 0, tag = roleTag(role, n);
      if (tag) { bits.push(tag); label += ' ' + tag.textContent + '.'; }
      if (st.filter && F[id]) label += ' Matches the filter.';
      label += ' Needs ' + k.prereqs.length + ', opens ' + k.opens.length + '.';
      var btn = h('button', { type: 'button', 'class': 'te-skill', 'data-key': 'skill-' + id, 'data-id': id, 'aria-label': label, 'aria-current': st.skill === id ? 'true' : null,
        on: { click: function () { st.opener = 'skill-' + id; go('#skill-' + id); }, keydown: climbKeys } }, bits);
      node.appendChild(btn);
      if (k.chips.length) {
        var ul = h('ul', { 'class': 'te-chips', 'aria-label': 'Needs from other branches' });
        k.chips.forEach(function (c) {
          var lit = L && L.roles[c.needs];
          ul.appendChild(h('li', {}, [h('button', { type: 'button', 'class': 'te-chip' + (lit ? ' is-lit' : ''), 'data-key': 'chip-' + id + '-' + c.needs, 'data-needs': c.needs, style: regionStyle(c.unit),
            'aria-label': 'Needs: ' + M.skills[c.needs].name + ', in ' + M.regions[c.unit].name + (lit ? ' (lit)' : '') + '. Go there.',
            on: { click: function () { st.opener = 'skill-' + c.needs; go('#skill-' + c.needs); } } }, [icon(c.unit, 'te-icon--sm'), h('span', { text: 'Needs: ' }), skillName(c.needs), h('span', { 'class': 'te-chip__where' }, [' · ', regionName(c.unit)])])]));
        });
        node.appendChild(ul);
      }
      return node;
    }
    // ---- the student's skill card ("Trail", step R7): a disc with the state's icon; the name on two lines (the whole
    // name is the button's label and the drawer's title); ONE status in words, with the count while the skill is being
    // worked on and, on a locked skill that is close, how many skills away it is (nearCount); at most one flag on its
    // top edge and one mark under its status (C.student.flags and .marks: the first of each that applies). Every
    // marker is in the button's label, and the drawer names them. The page's own marks (opts.decorate) land in the
    // same two places. Under the button, in words, what the skill needs: shown on a one-column climb, where no line
    // can be drawn (src/tree-explorer.css); a wide climb draws the picked skill's links instead (drawLines).
    function showOne(box, attr, order) {
      var on = {}, kids = Array.prototype.slice.call(box.children);
      kids.forEach(function (c) { on[c.getAttribute(attr)] = true; });
      var top = firstOf(order, on);
      kids.forEach(function (c) { c.hidden = c.getAttribute(attr) !== top; });
      return top;
    }
    function studentNode(id, L, S, steps, mk) {
      var k = M.skills[id], role = L ? L.roles[id] : null, sb = statusBits(id, S), isNext = !!S && S.next === id, isHere = !!S && S.here === id, near = nearCount(M, S, id), pk = st.pick || null;
      var picked = st.panel === 'skill' && st.skill === id;   // its drawer is open
      var calm = isHere && S.calm;   // nothing this visit shows it yet: "Start here today", in the calm look
      var node = h('div', { 'class': 'te-node ' + sb.cls + (role ? ' is-' + role : (L ? ' is-dim' : '')) + (isNext ? ' is-next' : '') + (isHere ? ' is-here' : '') + (calm ? ' is-calm' : '') + (near ? ' is-near' : '') + (picked ? ' is-current' : ''), 'data-id': id, style: regionStyle(k.unit) });
      var label = nameOf(id) + '. ' + sb.words + '.';
      var state = h('span', { 'class': 'te-skill__state' }, [h('span', { 'class': 'te-skill__status tree-node__status' }, [h('span', { 'class': 'te-skill__word', text: sb.words })])]);
      var body = h('span', { 'class': 'te-skill__body' }, [h('span', { 'class': 'te-skill__name tree-node__name' }, [skillName(id)]), state]);
      var flags = h('span', { 'class': 'te-skill__flags' }), marks = h('span', { 'class': 'te-skill__marks' });
      var flag = function (key, el) { el.setAttribute('data-flag', key); flags.appendChild(el); }, mark = function (key, el) { el.setAttribute('data-mark', key); marks.appendChild(el); };
      // a locked skill whose every missing skill can be practiced now says how close it is
      if (near) { var nearWords = W(near === 1 ? 'tx-near-one' : 'tx-near', { n: near }); state.appendChild(h('span', { 'class': 'te-skill__near', 'data-near': near, text: nearWords })); label += ' ' + nearWords + '.'; }
      // the count on a card in progress, and on any card not done yet with a solve that counts (step R7, after review: a
      // first solve showed nowhere): the same pips and words as Practice's card. With the count met and something still
      // left, the "+ …" line below names it (proposal 1.1)
      var v0 = S ? S.view[id] : null;
      if (v0 && (sb.code === 'working' || (sb.code === 'open' || sb.code === 'locked') && v0.clean > 0)) {
        var v = v0, dots = h('span', { 'class': 'te-dots', 'aria-hidden': 'true' }), mine = W(v.row ? 'tx-own-row' : 'tx-own', { n: Math.min(v.clean, v.need), need: v.need });
        // a pip for each problem to solve on her own, filled for each one done (the words beside them say it)
        for (var d = 0; d < v.need; d++) dots.appendChild(h('span', { 'class': 'te-dot' + (d < v.clean ? ' is-on' : '') }));
        state.appendChild(h('span', { 'class': 'te-skill__progress' }, [dots, ' ' + mine]));
        label += ' ' + mine + '.';
        // the count is met but the skill is not done: name what is left (proposal 1.1), so "3 of 3" never reads as finished
        var left = leftToDo(v);
        if (left.length) {
          var leftWords = left.map(function (x) { return W('tx-left-' + (x === 'explain' && !PG.config.done.explanation.written ? 'name' : x)); });
          body.appendChild(h('span', { 'class': 'te-skill__left', 'data-left': left.join(' ') }, [leftWords.map(function (w) { return '+ ' + w; }).join(' · ')]));
          label += ' ' + W('tx-left-aria', { list: leftWords.join(', ') });
        }
      }
      // done on one day so far (step C2): what another day is for, under "Done today"
      if (sb.code === 'today') { body.appendChild(h('span', { 'class': 'te-skill__left', 'data-left': 'today', text: W('tree-note-today') })); label += ' ' + W('tree-note-today'); }
      // where the student is: "You are here" (the states' `here`), and "Next on your path"
      if (isHere) { var hw = W(calm ? 'tx-today' : 'tx-here'); flag('here', h('span', { 'class': 'te-tag te-tag--here' }, [lineIcon(calm ? 'star' : 'pin', '●'), hw])); label += ' ' + hw + '.'; }
      if (isNext) { var nx = W('hud-next').replace(/[:：]\s*$/, ''); flag('next', h('span', { 'class': 'te-tag te-tag--next' }, [lineIcon('star', '★'), W('tx-next-tag')])); label += ' ' + nx + '.'; }
      if (k.enrichment) { mark('bonus', h('span', { 'class': 'te-tag te-tag--quiet te-tag--bonus', text: W('tree-bonus') })); label += ' ' + W('tree-bonus') + '.'; }
      if (has(mk.quest || [], id)) label += ' ' + W('quest-aria') + '.';   // in the label and the drawer (the strip over the map has the quest)
      if (pk && has(pk.used || [], id) && pk.usedText) { flag('used', h('span', { 'class': 'te-tag te-tag--used', text: pk.usedText })); label += ' ' + pk.usedText + '.'; }
      var n = steps ? steps[id] : 0, tag = roleTag(role, n);
      if (tag) { flag('role', tag); label += ' ' + tag.textContent + '.'; }
      var btn = h('button', { type: 'button', 'class': 'te-skill tree-node' + (k.enrichment ? ' tree-node--bonus' : ''), 'data-key': 'skill-' + id, 'data-id': id, 'data-status': sb.code || null,
        'aria-label': label, 'aria-current': picked ? 'true' : null, 'aria-pressed': pk ? (has(pk.picked || [], id) ? 'true' : 'false') : null, tabindex: -1,
        on: { click: function () { if (pk) { pk.onPick(id); return; } st.opener = 'skill-' + id; go('#skill-' + id); }, keydown: climbKeys, focus: function () { rove(id); } } },
        [h('span', { 'class': 'te-skill__disc', 'aria-hidden': 'true' }, [sb.svg ? lineIcon(sb.svg, sb.icon, 'te-skill__icon') : h('span', { 'class': 'te-skill__icon', text: sb.icon })]), body]);
      if (opts.decorate) opts.decorate(btn, id);
      // the page's marks go to the card's two places (C.student.pageFlags and .pageMarks name them); anything else it
      // added (the teacher's line of ids and counts) stays under everything, always shown
      var rest = [];
      Array.prototype.slice.call(btn.children).forEach(function (c) {
        if (c === body || c === btn.firstChild) return;
        var f1 = null, m1 = null;
        String(c.getAttribute('class') || '').split(/\s+/).forEach(function (x) { f1 = f1 || C.student.pageFlags[x] || null; m1 = m1 || C.student.pageMarks[x] || null; });
        if (f1) flag(f1, c); else if (m1) mark(m1, c); else rest.push(c);
      });
      if (marks.firstChild) body.appendChild(marks);
      rest.forEach(function (c) { body.appendChild(c); });
      if (flags.firstChild) btn.appendChild(flags);
      var shownFlag = showOne(flags, 'data-flag', C.student.flags);
      showOne(marks, 'data-mark', C.student.marks);
      if (shownFlag) node.className += ' has-flag';
      node.appendChild(btn);
      // what it needs, in words (no tab stop: the drawer's "Needs first" list goes there, review 4.9): "Needs:" once,
      // then one list, the skills of this region first and then the ones of other regions with the region's name. It
      // shows on a one-column climb only (src/tree-explorer.css); the button is described by it at every width, so a
      // screen reader hears what a skill needs with its name, whether the words are on the screen or not.
      var same = k.prereqs.filter(function (p) { return !!M.skills[p] && M.skills[p].unit === k.unit; });
      if (same.length || k.chips.length) {
        var ul = h('ul', { 'class': 'te-needs__list' });
        same.forEach(function (p) {
          var nm0 = skillName(p); nm0.className = 'te-need__name';
          ul.appendChild(h('li', { 'class': 'te-need' + (L && L.roles[p] ? ' is-lit' : ''), 'data-needs': p }, [nm0]));
        });
        k.chips.forEach(function (c) {
          var nm = skillName(c.needs); nm.className = 'te-need__name';
          ul.appendChild(h('li', { 'class': 'te-chip te-chip--text' + (L && L.roles[c.needs] ? ' is-lit' : ''), 'data-key': 'chip-' + id + '-' + c.needs, 'data-needs': c.needs }, [nm, h('span', { 'class': 'te-chip__where' }, [' · ', regionName(c.unit)])]));
        });
        node.appendChild(h('div', { 'class': 'te-needs', id: 'te-needs-' + id }, [h('span', { 'class': 'te-needs__t', text: W('tx-needs') + ' ' }), ul]));
        btn.setAttribute('aria-describedby', (btn.getAttribute('aria-describedby') ? btn.getAttribute('aria-describedby') + ' ' : '') + 'te-needs-' + id);
      }
      return node;
    }
    function renderBranch(u) {
      var R = M.regions[u], L = currentLight(), F = filterSet(), S = st.student ? students() : null, at = M.units.indexOf(u);
      var prev = M.units[(at - 1 + M.units.length) % M.units.length], next = M.units[(at + 1) % M.units.length];
      var steps = null;
      if (L && L.kind === 'goal') { steps = {}; route(M, L.id).forEach(function (id, k) { steps[id] = k + 1; }); }
      // the student's view is drawn into its frame (the top row's lead, the head, the stage); the audit page's into one section
      var sec = student ? null : h('section', { 'class': 'te-branch', 'aria-labelledby': 'te-branch-title', style: regionStyle(u), 'data-unit': u });
      var headBox = student ? els.zone : sec;
      if (student) studentSection('te-branch', 'te-branch-title', u);
      var hidden = R.skills.filter(hiddenSoon).length;
      if (student) {
        // the student's region: the way back leads the top row; the head has the region's name, one line about the
        // climb, and its two neighbours (their names step back on a narrow screen; the buttons keep them)
        var pagerWords = function (key, name) {
          var parts = W(key, { name: '\u0001' }).split('\u0001'), cut = parts[0].lastIndexOf(':');
          // (one box for the words, so "Before: Expressions" reads as one piece with no gap before the colon)
          return cut > 0 ? [h('span', { 'class': 'te-pager__words' }, [parts[0].slice(0, cut), h('span', { 'class': 'te-pager__name', text: parts[0].slice(cut) + name + (parts[1] || '') })])] : [h('span', { text: parts[0] + name + (parts[1] || '') })];
        };
        els.lead.appendChild(h('button', { type: 'button', 'class': 'btn btn--ghost te-branch__back', 'data-key': 'nav-map', on: { click: function () { go('#map'); } } }, [lineIcon('map', '←'), W('tx-back-map')]));
        headBox.appendChild(h('div', { 'class': 'te-view__head' }, [
          h('div', { 'class': 'te-view__name' }, [
            h('h3', { id: 'te-branch-title', 'class': 'step-title te-branch__title' }, [icon(u), regionName(u)]),
            h('p', { 'class': 'te-note', 'data-help': touchScreen() ? 'touch' : 'keys', text: W(R.skills.length === 1 ? 'tx-climb-one' : 'tx-climb', { n: R.skills.length - hidden }) + ' ' + W(touchScreen() ? 'tx-climb-help-touch' : 'tx-climb-help') + (hidden ? ' ' + W('tx-soon-hidden', { n: hidden }) : '') })]),
          // (the regions are in a line, from Ground work on: the first has none before it, the last none after it)
          h('nav', { 'class': 'te-branch__nav', 'aria-label': W('tx-regions') }, [
            // (the button's name is the whole sentence, "Before: Expressions and polynomials": its two parts are boxes of
            // their own, which a screen reader would read with a gap before the colon)
            at === 0 ? null : h('button', { type: 'button', 'class': 'btn btn--quiet', 'data-key': 'nav-prev', 'aria-label': W('tx-prev', { name: M.regions[prev].name }), on: { click: function () { go('#branch-' + prev); } } }, [lineIcon('back', '←')].concat(pagerWords('tx-prev', M.regions[prev].name))),
            at === M.units.length - 1 ? null : h('button', { type: 'button', 'class': 'btn btn--quiet', 'data-key': 'nav-next', 'aria-label': W('tx-next', { name: M.regions[next].name }), on: { click: function () { go('#branch-' + next); } } }, pagerWords('tx-next', M.regions[next].name).concat([lineIcon('next', '→')]))])]));
      } else {
        sec.appendChild(h('nav', { 'class': 'te-branch__nav', 'aria-label': 'Regions' }, [
          h('button', { type: 'button', 'class': 'btn btn--ghost', 'data-key': 'nav-map', text: '← World map', on: { click: function () { go('#map'); } } }),
          h('button', { type: 'button', 'class': 'btn btn--quiet', 'data-key': 'nav-prev', on: { click: function () { go('#branch-' + prev); } } }, ['← Previous region: ', regionName(prev)]),
          h('button', { type: 'button', 'class': 'btn btn--quiet', 'data-key': 'nav-next', on: { click: function () { go('#branch-' + next); } } }, ['Next region: ', regionName(next), ' →'])]));
        sec.appendChild(h('div', { 'class': 'te-view__head' }, [
          h('h2', { id: 'te-branch-title', 'class': 'step-title te-branch__title' }, [icon(u), regionName(u)]),
          h('p', { 'class': 'te-note', text: plural(R.skills.length, 'skill') + ' in ' + plural(R.rows.length, 'row') + ', climbing from the bottom up. Lines join skills in this branch; a chip names a skill it needs from another branch (tap it to go there). Arrow keys move between skills.' + (hidden ? ' ' + plural(hidden, 'coming-soon skill') + ' hidden.' : '') })]));
      }
      // a region where nothing can be practiced yet says what opens it, with a way to the nearest skill the student can
      // work on now (step R7, after review: a wall of locks with no way in)
      var way = student && S && regionState(M, S, u, st.showSoon).state === 'locked' ? wayIn(M, S, u) : null;
      if (way) headBox.appendChild(h('p', { 'class': 'te-way', 'data-left': way.n }, [lineIcon('unlock', ''), h('span', { 'class': 'te-way__t', text: way.n === 1 ? W('tx-way-in') : W('tx-way-in-many', { n: way.n }) }), ' ',
        h('button', { type: 'button', 'class': 'btn btn--quiet te-way__go', 'data-key': 'way-in', 'data-id': way.id, on: { click: function () { st.opener = 'skill-' + way.id; go('#skill-' + way.id); } } }, [skillName(way.id)])]));
      // step N: the page's quiet line in the region's header (the region check's offer), never a pop-up
      var rnote = student && opts.regionNote ? opts.regionNote(u) : null;
      if (rnote) headBox.appendChild(rnote);
      // the student's climb keeps one line over it at all times, so picking a skill moves nothing: what a tap on a skill
      // shows, or, with a goal set, the goal and how to clear it (a picked skill's marks go with its drawer)
      if (student) headBox.appendChild(h('div', { 'class': 'te-slot' }, [L && L.kind !== 'pick' ? lightNote(L) : h('p', { 'class': 'te-hint', text: W('tree-scroll') })]));
      else if (L) sec.appendChild(lightNote(L));
      var climb = h('div', { 'class': 'te-climb' });
      var lines = s('svg', { 'class': 'te-lines', 'aria-hidden': 'true', focusable: 'false' });
      climb.appendChild(lines);
      var rows = h('div', { 'class': 'te-rows' });
      var mk = student ? markers() : null, ms = student ? (mk.missions || {})[u] : null;
      if (ms && ms.near === false) ms = null;   // the feel review, 4.11: a locked mission shows only once it is within reach
      if (ms) {
        rows.appendChild(h('div', { 'class': 'te-boss te-mission te-mission--' + ms.status, 'data-mission': ms.status }, [lineIcon('rocket', '♛', 'te-boss__crown'),
          h('span', { 'class': 'te-boss__words' }, [h('strong', { text: W('tx-mission-top') }), ' ' + ms.words]),
          ms.go ? h('button', { type: 'button', 'class': 'btn btn--ghost te-boss__go', 'data-key': 'mission-go-' + u, text: W('mission-go'), on: { click: function () { ms.go(); } } }) : null]));
      } else if (R.boss && !student) rows.appendChild(h('div', { 'class': 'te-boss' }, [h('span', { 'class': 'te-boss__crown', 'aria-hidden': 'true', text: '♛' }), h('span', {}, [h('strong', { text: 'Boss mission' }), ' at the top of the climb: ', h('span', { 'class': 'te-boss__problem', text: R.boss.problem })])]));
      // the student's rows carry the path so far ("Trail", step R7): a rail beside them, solid through the rows that are
      // done from the first one on, a pin at the row where the student is, dotted after it. One direction (after review):
      // the map runs down from "Start here", so a climb lists its first row at the top and the trail walks down. A row's
      // number is for a screen reader (the group's name); on screen the rail says the order. The audit page keeps its
      // rows from the bottom up.
      var shownRows = R.rows.map(function (row) { return row.filter(function (x) { return !hiddenSoon(x); }); });
      var path = student ? trail(shownRows, S ? S.here : null, function (x) { return !!S && doneNow(S.status[x]); }) : [], rowNo = 0;
      var after = function (x) { for (var y = x + 1; y < shownRows.length; y++) if (shownRows[y].length) return y; return -1; };   // the next row on the way that shows
      for (var q = 0; q < R.rows.length; q++) {
        var d = student ? q : R.rows.length - 1 - q;
        if (student && !shownRows[d].length) continue;
        var row = student ? h('div', { 'class': 'te-row te-trail te-trail--' + path[d], role: 'group', 'aria-labelledby': 'te-row-' + d, 'data-depth': d, 'data-trail': path[d], 'data-lead': after(d) < 0 ? 'end' : trailLead(path, d, after(d)) },
          [h('span', { 'class': 'te-trail__node', 'aria-hidden': 'true' }), h('span', { 'class': 'te-row__label sr-only', id: 'te-row-' + d, text: W('tx-row', { n: ++rowNo }) })]) :
          h('div', { 'class': 'te-row', 'data-depth': d }, [h('span', { 'class': 'te-row__label', 'aria-hidden': 'true', text: 'Row ' + (d + 1) })]);
        var list = h('div', { 'class': 'te-row__nodes' });
        R.rows[d].forEach(function (id) { if (!hiddenSoon(id)) list.appendChild(student ? studentNode(id, L, S, steps, mk) : nodeFor(id, L, F, S, steps)); });
        row.appendChild(list);
        rows.appendChild(row);
      }
      climb.appendChild(rows);
      if (student) els.stage.appendChild(climb);
      else { sec.appendChild(climb); els.view.appendChild(sec); }
      if (student) {
        // the climb's one Tab stop: the skill last focused or picked here, else the first skill
        var inClimb = function (x) { return !!x && !!rows.querySelector('.te-skill[data-id="' + x + '"]'); }, firstSkill = rows.querySelector('.te-skill');
        rove(inClimb(st.rove) ? st.rove : inClimb(st.skill) ? st.skill : firstSkill ? firstSkill.getAttribute('data-id') : null);
      }
      var draw = function () { if (student) { fitNames(climb); drawLinks(climb, lines, L, S); } else drawLines(u, climb, lines, L, S); };
      draw();
      if (win.requestAnimationFrame) win.requestAnimationFrame(draw);
      if (win.ResizeObserver) { linesObserver = new win.ResizeObserver(function () { draw(); }); linesObserver.observe(climb); }
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw);
    }
    // the same-branch lines, measured from the laid-out skills: from the top of a prerequisite's card to just under the
    // skill (its card and the "Needs" words under it). A line never runs behind a card or its words: the skills are read
    // as the lines the rows wrap into (the cards of one line share their top), a line crosses each empty band between two
    // of them as a curve, and it passes a line of cards in between only through a gap wide enough (freeX); with no such
    // gap the line is drawn in the gutter beside the climb's cards, or, when there is none, kept but not shown (is-off:
    // the drawer still names what the skill needs).
    function drawLines(u, climb, svg, L) {
      if (!climb.isConnected) return;
      clear(svg);
      var box = climb.getBoundingClientRect();
      svg.setAttribute('width', Math.round(box.width));
      svg.setAttribute('height', Math.round(box.height));
      svg.setAttribute('viewBox', '0 0 ' + Math.round(box.width) + ' ' + Math.round(box.height));
      var at = {}, rowsOf = [];
      Array.prototype.forEach.call(climb.querySelectorAll('.te-node'), function (n) {
        var r = n.getBoundingClientRect(), sk = n.querySelector('.te-skill'), rs = sk ? sk.getBoundingClientRect() : r;
        var o = { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, mid: rs.left + rs.width / 2 - box.left, top: rs.top - box.top };
        for (var i = 0; i < rowsOf.length; i++) if (Math.abs(rowsOf[i].t - o.t) < 3) break;
        if (i === rowsOf.length) rowsOf.push({ t: o.t, b: o.b, nodes: [] });
        o.line = rowsOf[i];
        o.line.nodes.push(o); o.line.t = Math.min(o.line.t, o.t); o.line.b = Math.max(o.line.b, o.b);
        at[n.getAttribute('data-id')] = o;
      });
      rowsOf.sort(function (p, q) { return p.t - q.t; });
      var f = function (v) { return v.toFixed(1); };
      // the x nearest want at which a line can pass a line of cards without touching one (3 px clear on each side): in a
      // gap of 14 px or more when there is one (a phone's climb keeps a gutter on its left for this), else any gap
      function freeX(ln, want) {
        var occ = ln.nodes.map(function (o) { return [o.l - 3, o.r + 3]; }).sort(function (p, q) { return p[0] - q[0]; });
        var pass = function (wide) {
          var best = null, from = 2;
          var consider = function (lo, hi) { if (hi - lo < wide) return; var m = Math.min(8, (hi - lo) / 2), x = Math.max(lo + m, Math.min(hi - m, want)); if (best === null || Math.abs(x - want) < Math.abs(best - want)) best = x; };
          occ.forEach(function (iv) { consider(from, iv[0]); from = Math.max(from, iv[1]); });
          consider(from, box.width - 2);
          return best;
        };
        var x = pass(14);
        return x === null ? pass(4) : x;
      }
      M.edges.forEach(function (e) {
        if (e.unit !== u) return;
        var A = at[e.from], B = at[e.to];
        if (!A || !B) return;
        var ia = rowsOf.indexOf(A.line), ib = rowsOf.indexOf(B.line), x = A.mid, d = 'M' + f(x) + ' ' + f(A.top), routed = ib < ia;
        for (var k = ia - 1; routed && k >= ib; k--) {
          var up = rowsOf[k], bandTop = up.b, ym = (bandTop + rowsOf[k + 1].t) / 2, last = k === ib;
          var nx = last ? B.mid : freeX(up, B.mid);
          if (nx === null) { routed = false; break; }
          var end = last ? Math.max(bandTop, B.b + 2) : bandTop;
          d += 'C' + f(x) + ' ' + f(ym) + ' ' + f(nx) + ' ' + f(ym) + ' ' + f(nx) + ' ' + f(end);
          x = nx;
          if (!last) d += 'L' + f(x) + ' ' + f(up.t);
          else if (end > B.b + 2) d += 'L' + f(x) + ' ' + f(B.b + 2);
        }
        var lit = L && L.roles[e.from] && L.roles[e.to];
        svg.appendChild(s('path', { d: routed ? d : 'M0 0', 'class': 'te-line' + (lit ? ' is-lit' : '') + (L && !lit ? ' is-dim' : '') + (routed ? '' : ' is-off'), 'data-from': e.from, 'data-to': e.to }));
      });
    }
    // The student's climb ("Trail", step R7) draws a link only while it is lit: the picked skill to the ones it needs
    // directly and the ones it opens directly, or, with a goal set, the links along its route. A link is a trail of its
    // own from disc to disc: down from the card's edge, along the empty band under it, and down onto the next card; past
    // a line of cards it goes through an empty place or in the gap between two columns. So it never crosses a card, a word or a flag, and links
    // that share a way share one line. In the look of the path so far (linkState): solid green where both ends are done,
    // solid pink into the skill the student is on, dotted for the rest. A one-column climb draws none (each card says
    // what it needs in words), and links to other regions are the drawer's.
    function drawLinks(climb, svg, L, S) {
      if (!climb.isConnected) return;
      clear(svg);
      if (!L) return;
      var box = climb.getBoundingClientRect(), at = {}, lines = [], cols = {};
      svg.setAttribute('width', Math.round(box.width));
      svg.setAttribute('height', Math.round(box.height));
      svg.setAttribute('viewBox', '0 0 ' + Math.round(box.width) + ' ' + Math.round(box.height));
      Array.prototype.forEach.call(climb.querySelectorAll('.te-node'), function (n) {
        var sk = n.querySelector('.te-skill'), r = sk.getBoundingClientRect(), disc = sk.querySelector('.te-skill__disc').getBoundingClientRect(), port = disc.left + disc.width / 2 - box.left, flagL = null, i;
        Array.prototype.forEach.call(sk.querySelectorAll('.te-skill__flags > *'), function (fl) { var fr = fl.getBoundingClientRect(); if (fr.width && (flagL === null || fr.left - box.left < flagL)) flagL = fr.left - box.left; });
        var o = { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, out: port, into: flagL === null ? port : Math.max(r.left - box.left + 14, Math.min(port, flagL - 8)) };
        for (i = 0; i < lines.length; i++) if (Math.abs(lines[i].t - o.t) < 3) break;
        if (i === lines.length) lines.push({ t: o.t, b: o.b, cards: [] });
        o.line = lines[i];
        o.line.cards.push(o);
        o.line.b = Math.max(o.line.b, o.b);
        cols[Math.round(o.l)] = true;
        at[n.getAttribute('data-id')] = o;
      });
      if (keys(cols).length < 2) return;
      lines.sort(function (p, q) { return p.t - q.t; });
      var FLAG = 13;   // how far a flag stands over its card's edge (src/tree-explorer.css .te-skill__flags)
      var runY = function (k) { var gap = lines[k + 1].t - lines[k].b; return lines[k].b + Math.max(4, (gap - FLAG) / 2); };   // the clear part of the band under line k
      var f = function (v) { return String(Math.round(v * 10) / 10); };
      // a way through points, its corners rounded
      function wayOf(pts) {
        var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
        for (var i = 1; i < pts.length; i++) {
          var p = pts[i - 1], c = pts[i], n = pts[i + 1];
          if (!n) { d += 'L' + f(c[0]) + ' ' + f(c[1]); break; }
          var la = Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]), lb = Math.abs(n[0] - c[0]) + Math.abs(n[1] - c[1]), r = Math.min(7, la / 2, lb / 2);
          var toward = function (q) { var len = Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) || 1; return [c[0] + (q[0] - c[0]) * r / len, c[1] + (q[1] - c[1]) * r / len]; };
          var u1 = toward(p), u2 = toward(n);
          d += 'L' + f(u1[0]) + ' ' + f(u1[1]) + 'Q' + f(c[0]) + ' ' + f(c[1]) + ' ' + f(u2[0]) + ' ' + f(u2[1]);
        }
        return d;
      }
      var drawn = [], order = { ahead: 0, here: 1, walked: 2 };
      M.edges.forEach(function (e) {
        var A = at[e.from], B = at[e.to];
        if (!A || !B || !L.roles[e.from] || !L.roles[e.to] || (L.kind === 'pick' && e.from !== L.id && e.to !== L.id)) return;
        var ia = lines.indexOf(A.line), ib = lines.indexOf(B.line);
        if (ib <= ia) return;
        var pts = [[A.out, A.b + 1], [A.out, runY(ia)]];
        if (ib > ia + 1) {
          // past the lines of cards in between: straight on where nothing is in the way, else in the gap beside B's column
          var clearAt = function (x) { for (var k = ia + 1; k < ib; k++) if (lines[k].cards.some(function (c) { return x > c.l - 6 && x < c.r + 6; })) return false; return true; };
          var lane = clearAt(B.into) ? B.into : clearAt(A.out) ? A.out : B.l - 12;
          pts.push([lane, runY(ia)], [lane, runY(ib - 1)]);
        }
        pts.push([B.into, runY(ib - 1)], [B.into, B.t - 2]);
        pts = pts.filter(function (p, i) { return !i || Math.abs(p[0] - pts[i - 1][0]) > .5 || Math.abs(p[1] - pts[i - 1][1]) > .5; });
        pts = pts.filter(function (p, i) { var a = pts[i - 1], c = pts[i + 1]; return !a || !c || !(Math.abs(a[0] - p[0]) < .5 && Math.abs(c[0] - p[0]) < .5 || Math.abs(a[1] - p[1]) < .5 && Math.abs(c[1] - p[1]) < .5); });
        if (L.kind === 'pick' && e.to === L.id) pts.reverse();   // from the picked skill outward
        drawn.push({ e: e, pts: pts, how: linkState(S, e.from, e.to) });
      });
      drawn.sort(function (p, q) { return order[p.how] - order[q.how]; });
      // where line q leaves the way it shares with line p from the same start: the rest of q from there on (null: they
      // share nothing). So two links that leave a card together are one line until they part, never two rows of dots
      function rest(p, q) {
        var at = p[0], i = 1, j = 1, shared = 0;
        if (Math.abs(p[0][0] - q[0][0]) > .5 || Math.abs(p[0][1] - q[0][1]) > .5) return null;
        while (p[i] && q[j]) {
          var a = [p[i][0] - at[0], p[i][1] - at[1]], b = [q[j][0] - at[0], q[j][1] - at[1]], la = Math.abs(a[0]) + Math.abs(a[1]), lb = Math.abs(b[0]) + Math.abs(b[1]);
          if ((Math.abs(a[0]) > .5) !== (Math.abs(b[0]) > .5) || a[0] * b[0] < 0 || a[1] * b[1] < 0) break;
          var l = Math.min(la, lb);
          at = [at[0] + a[0] * l / la, at[1] + a[1] * l / la];
          shared += l;
          if (la - l < .5) i++;
          if (lb - l < .5) j++;
        }
        return shared > .5 && q[j] ? [at].concat(q.slice(j)) : null;
      }
      drawn.forEach(function (x, n) {
        x.d = wayOf(x.pts);
        var len = function (pts) { return pts.reduce(function (sum, p, i) { return i ? sum + Math.abs(p[0] - pts[i - 1][0]) + Math.abs(p[1] - pts[i - 1][1]) : 0; }, 0); }, best = null;
        drawn.slice(0, n).forEach(function (y) { if (y.how !== x.how) return; var r = rest(y.pts, x.pts); if (r && (!best || len(r) < len(best))) best = r; });
        if (best) x.d = wayOf(best);
      });
      drawn.forEach(function (x) { svg.appendChild(s('path', { d: x.d, 'class': 'te-line is-lit te-line--' + x.how, 'data-from': x.e.from, 'data-to': x.e.to })); });
    }
    // The names on a climb's cards (step R7, after review): a name takes up to C.student.nameLines lines (more at a large
    // text size); a longer one is cut between two words and ends in "…", never inside a word, and two cards of the
    // region never read the same (the cut ones that would take more lines until they differ). The words cut off stay in
    // the card for a screen reader; the drawer's title and the card's label have the whole name. Measured again when
    // the cards' width or the text size changes.
    function nameWords(id) {
      var words = [[]];
      keepMath(String(nameOf(id))).forEach(function (x) {
        if (typeof x !== 'string') { words[words.length - 1].push({ keep: x.textContent }); return; }
        x.split(/\s+/).forEach(function (w, i) { if (i) words.push([]); if (w) words[words.length - 1].push({ text: w }); });
      });
      return words.filter(function (w) { return w.length; });
    }
    function wordNodes(words) {
      var out = [];
      words.forEach(function (w, i) { if (i) out.push(' '); w.forEach(function (x) { out.push(x.keep ? h('span', { 'class': 'te-keep', text: x.keep }) : x.text); }); });
      return out;
    }
    function fitNames(climb) {
      var els0 = climb.querySelectorAll('.te-skill__name'), first = els0[0];
      if (!first || !first.clientWidth || !win.getComputedStyle) return;
      var N = C.student.nameLines, root = parseFloat(win.getComputedStyle(doc.documentElement).fontSize) || 16, max = root >= N.largePx ? N.large : N.normal;
      var key = [first.closest('.te-skill').clientWidth, root, els0.length, doc.fonts ? doc.fonts.status : ''].join('|');
      if (climb.getAttribute('data-fit') === key) return;
      climb.setAttribute('data-fit', key);
      var lh = parseFloat(win.getComputedStyle(first).lineHeight) || 18;
      var cards = Array.prototype.map.call(els0, function (el) { var id = el.closest('.te-skill').getAttribute('data-id'); return { el: el, words: nameWords(id), n: 0, max: max }; });
      var show = function (c, n) {
        c.n = n;
        clear(c.el);
        if (n >= c.words.length) wordNodes(c.words).forEach(function (x) { c.el.appendChild(typeof x === 'string' ? doc.createTextNode(x) : x); });
        else { c.el.appendChild(h('span', { 'class': 'te-cut' }, wordNodes(c.words.slice(0, n)))); c.el.appendChild(h('span', { 'class': 'sr-only' }, [' '].concat(wordNodes(c.words.slice(n))))); }
      };
      var tall = function (c) { return Math.round(c.el.getBoundingClientRect().height / lh) > c.max; };
      var cut = function (c) {
        show(c, c.words.length);
        if (!tall(c)) return;
        var lo = 1, hi = c.words.length - 1;
        while (lo < hi) { var mid = Math.ceil((lo + hi) / 2); show(c, mid); if (tall(c)) hi = mid - 1; else lo = mid; }
        if (c.n !== lo) show(c, lo);
      };
      cards.forEach(function (c) { if (c.el.querySelector('.te-cut')) show(c, c.words.length); else c.n = c.words.length; });   // (a card drawn a moment ago has its whole name)
      cards.filter(tall).forEach(cut);
      // two cut names that read the same: both take a line more, until they differ
      for (var again = 0; again < 8; again++) {
        var seen = {}, same = [];
        cards.forEach(function (c) { if (c.n < c.words.length) { var k = JSON.stringify(c.words.slice(0, c.n)); (seen[k] = seen[k] || []).push(c); } });
        keys(seen).forEach(function (k) { if (seen[k].length > 1) same = same.concat(seen[k]); });
        if (!same.length) break;
        same.forEach(function (c) { c.max++; cut(c); });
      }
    }
    // student mode: a climb is one Tab stop (a roving tabindex): only one skill has tabindex 0, the one last focused or
    // picked; the arrow keys (climbKeys) move between the skills, and Tab from that skill goes out of the climb (its
    // "Needs" chips are plain text since review 4.9)
    function rove(id) {
      var climb = els.view.querySelector('.te-climb');
      if (!climb || !id) return;
      st.rove = id;
      Array.prototype.forEach.call(climb.querySelectorAll('.te-skill'), function (b) { b.tabIndex = b.getAttribute('data-id') === id ? 0 : -1; });
    }
    // arrow keys in the climb: left and right along a row, up and down to the nearest skill drawn above or below
    function climbKeys(e) {
      var btn = e.currentTarget, climb = btn.closest ? btn.closest('.te-climb') : null;
      if (!climb || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(e.key) < 0) return;
      var all = Array.prototype.slice.call(climb.querySelectorAll('.te-skill'));
      var rowOf = function (b) { return Number(b.closest('.te-row').getAttribute('data-depth')); };
      var mid = function (b) { var r = b.getBoundingClientRect(); return r.left + r.width / 2; };
      var me = rowOf(btn), target = null;
      if (e.key === 'Home') target = student ? all[0] : all[all.length - 1] && all.filter(function (b) { return rowOf(b) === 0; })[0];
      else if (e.key === 'End') target = student ? all[all.length - 1] : all[0];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var same = all.filter(function (b) { return rowOf(b) === me; }), i = same.indexOf(btn);
        target = same[i + (e.key === 'ArrowLeft' ? -1 : 1)] || null;
      } else if (student) {
        // the student's climb: what is drawn right above or below, the nearest card of the next line of cards (a long row
        // takes more than one line)
        var topOf = function (b) { return b.getBoundingClientRect().top; }, y0 = topOf(btn), x0 = mid(btn), down = e.key === 'ArrowDown', line = null, near = null;
        all.forEach(function (b) { var y = topOf(b); if ((down ? y > y0 + 3 : y < y0 - 3) && (line === null || (down ? y < line : y > line))) line = y; });
        all.forEach(function (b) { if (line !== null && Math.abs(topOf(b) - line) <= 3 && (!near || Math.abs(mid(b) - x0) < Math.abs(mid(near) - x0))) near = b; });
        target = near;
      } else {
        // the nearest row above or below that has a skill in it
        var up = e.key === 'ArrowUp', want = null;
        all.forEach(function (b) { var r = rowOf(b); if ((up ? r > me : r < me) && (want === null || (up ? r < want : r > want))) want = r; });
        var cands = all.filter(function (b) { return rowOf(b) === want; }), x = mid(btn), best = null;
        cands.forEach(function (b) { if (!best || Math.abs(mid(b) - x) < Math.abs(mid(best) - x)) best = b; });
        target = best;
      }
      if (target) { e.preventDefault(); target.focus(); }
    }

    // ---------------------------------------------------------------- the side panel (a bottom sheet on a phone)
    function openPanel(kind, opener) {
      st.panel = kind;
      if (opener) st.opener = opener;
      renderPanel();
      buildBar();
      var t = doc.getElementById('te-panel-title');
      if (t) t.focus();
    }
    // o.quiet (the page leaves the tree tab): no new history entry and no focus move; the tree's view lets the skill go,
    // so the tab comes back with the drawer closed, while Back to the skill's own link still opens it
    function closePanel(o) {
      var back = st.opener, quiet = !!(o && o.quiet);
      st.panel = null;
      st.demo = false;
      if (student) {
        // the picked skill's marks and links go with its drawer (a goal stays lit until it is cleared), and the card it
        // was about stays where it is on the screen
        if (st.light && st.light.kind === PICK) st.light = st.goal ? { kind: 'goal', id: st.goal } : null;
        keepCard(st.skill, function () { els.panel.hidden = true; els.body.classList.remove('has-panel'); renderView(); });
      } else { els.panel.hidden = true; els.body.classList.remove('has-panel'); }
      buildBar();
      if (student) {
        // the address follows: the region stays, the skill is let go
        var hh = st.view === 'branch' && st.unit ? '#branch-' + st.unit : '#map';
        if (!quiet) pushHash(hh);
        st.shownHash = hh; rootEl.setAttribute('data-shown', hh);
        if (opts.onSelect) opts.onSelect(null);
      }
      if (quiet) return;
      if (!focusKey(back, student && inWindow(back)) && !(st.skill && focusKey('skill-' + st.skill, student && inWindow('skill-' + st.skill)))) els.view.focus();
    }
    // student mode: the drawer holds the page's own panel for the skill (#tree-details, filled by opts.details), then
    // "Set as goal" and the goal's route
    // The page's panel may take the Close button into its own title bar (opts.details(el, id, { close }): the skill's
    // name, its status and its one main button, review 4.10); when it does not, the bar names the region as before.
    function studentPanel() {
      var id = st.skill;
      var closeBtn = h('button', { type: 'button', 'class': 'btn btn--quiet te-panel__close', 'data-key': 'panel-close', 'aria-label': W('tx-close-aria'), on: { click: closePanel } }, [lineIcon('close', '✕'), W('tx-close')]);
      var body = h('div', { 'class': 'te-panel__body' });
      els.panel.appendChild(body);
      var det = h('div', { 'class': 'tree-details', id: 'tree-details' });
      body.appendChild(det);
      var bar = function () {
        if (det.contains(closeBtn)) return;
        els.panel.insertBefore(h('div', { 'class': 'te-panel__top' }, [h('span', { 'class': 'te-panel__where', style: regionStyle(M.skills[id].unit) }, [icon(M.skills[id].unit, 'te-icon--sm'), regionName(M.skills[id].unit)]), closeBtn]), body);
      };
      // a skill picker (Part B) fills the drawer itself (pick.details): its own panel, which may take the Close button into
      // its title bar the same way, and no goal box
      if (st.pick && typeof st.pick.details === 'function') { st.pick.details(det, id, { close: closeBtn }); bar(); return; }
      if (opts.details) opts.details(det, id, { close: closeBtn });
      bar();
      var goalOn = st.light && st.light.kind === 'goal' && st.light.id === id;
      var box = h('div', { 'class': 'te-goalbox' });
      box.appendChild(h('div', { 'class': 'te-actions' }, [h('button', { type: 'button', 'class': 'btn btn--ghost te-goal', 'data-key': 'goal', 'aria-pressed': goalOn ? 'true' : 'false',
        on: { click: function () { if (goalOn) { st.goal = null; st.light = { kind: PICK, id: id }; } else { st.goal = id; st.light = { kind: 'goal', id: id }; } keepCard(id, function () { renderView(); renderPanel(); }); focusKey('goal'); say(goalOn ? W('tx-goal-cleared') : W('tx-goal-said')); } } }, [lineIcon('star', goalOn ? '★' : '☆', goalOn ? 'te-goal__star is-on' : 'te-goal__star'), W(goalOn ? 'tx-goal-clear' : 'tx-goal-set')])]));
      if (goalOn) {
        var rt = route(M, id), ol = h('ol', { 'class': 'te-route' }), S = students();
        rt.forEach(function (x) {
          var code = S ? S.status[x] : null;
          ol.appendChild(h('li', {}, [skillButton(x, 'route', h('span', {}, [regionName(M.skills[x].unit), code ? ' · ' + W('tree-st-' + code) : '']))]));
        });
        box.appendChild(h('h4', { text: W(rt.length === 1 ? 'tx-route-one' : 'tx-route', { n: rt.length }) }));
        box.appendChild(ol);
      }
      body.appendChild(box);
    }
    function renderPanel() {
      clear(els.panel);
      if (!st.panel) { els.panel.hidden = true; els.body.classList.remove('has-panel'); return; }
      els.panel.hidden = false;
      els.body.classList.add('has-panel');
      if (student) { if (st.skill && M.skills[st.skill]) studentPanel(); else { st.panel = null; els.panel.hidden = true; els.body.classList.remove('has-panel'); } return; }
      var tabs = h('div', { 'class': 'te-panel__top' });
      var names = { skill: 'Skill', problems: 'Problems', standards: 'Standards', notes: 'Notes' };
      var tabRow = h('div', { 'class': 'te-panel__tabs', role: 'group', 'aria-label': 'Panel' });
      ['skill', 'problems', 'standards', 'notes'].forEach(function (k) {
        if (k === 'skill' && !st.skill) return;
        tabRow.appendChild(h('button', { type: 'button', 'class': 'tab', 'data-key': 'ptab-' + k, 'aria-pressed': st.panel === k ? 'true' : 'false', text: names[k], on: { click: function () { st.panel = k; renderPanel(); buildBar(); focusKey('ptab-' + k); } } }));
      });
      tabs.appendChild(tabRow);
      tabs.appendChild(h('button', { type: 'button', 'class': 'btn btn--quiet te-panel__close', 'data-key': 'panel-close', 'aria-label': 'Close the panel (Escape)', text: '✕ Close', on: { click: closePanel } }));
      els.panel.appendChild(tabs);
      var body = h('div', { 'class': 'te-panel__body' });
      els.panel.appendChild(body);
      if (st.panel === 'skill' && st.skill) skillPanel(body, st.skill);
      else if (st.panel === 'problems') problemsPanel(body);
      else if (st.panel === 'standards') standardsPanel(body);
      else notesPanel(body);
    }
    function section(title, kids) { return h('section', { 'class': 'te-sec' }, [h('h3', { text: title })].concat(kids)); }
    function noteBox(kind, id, label) {
      var store = st.notes[kind], ta = h('textarea', { id: 'te-note-' + kind + '-' + id, rows: 2, 'data-key': 'note-' + kind + '-' + id, placeholder: 'OK, or what should change' });
      ta.value = store[id] || '';
      ta.addEventListener('input', function () { store[id] = ta.value; });
      return h('div', { 'class': 'te-notebox' }, [h('label', { 'for': 'te-note-' + kind + '-' + id, text: label }), ta, h('span', { 'class': 'te-note', text: 'Kept on this page only; nothing is stored or sent.' })]);
    }
    function skillPanel(body, id) {
      var k = M.skills[id], S = st.student ? students() : null, R = M.regions[k.unit];
      body.appendChild(h('h2', { id: 'te-panel-title', tabindex: '-1', 'class': 'te-panel__title' }, [skillName(id)]));
      body.appendChild(h('p', { 'class': 'te-panel__where', style: regionStyle(k.unit) }, [icon(k.unit, 'te-icon--sm'), regionName(k.unit), ' · row ' + (k.depth + 1) + ' of ' + R.rows.length + ' · ', h('code', { text: id })]));
      if (k.plain !== k.name) body.appendChild(h('p', { 'class': 'te-note te-panel__short' }, ['Name on the student’s card: ', h('strong', { lang: langAttr(), text: k.plain })]));   // step Q16
      body.appendChild(h('p', { 'class': 'te-panel__desc', lang: langAttr(), text: k.desc }));
      var goalOn = st.light && st.light.kind === 'goal' && st.light.id === id;
      body.appendChild(h('div', { 'class': 'te-actions' }, [
        h('button', { type: 'button', 'class': 'btn btn--primary te-goal', 'data-key': 'goal', 'aria-pressed': goalOn ? 'true' : 'false', text: goalOn ? '★ Goal set: clear it' : '☆ Set as goal',
          on: { click: function () { if (goalOn) { st.goal = null; st.light = { kind: 'skill', id: id }; } else { st.goal = id; st.light = { kind: 'goal', id: id }; } renderView(); renderPanel(); focusKey('goal'); say(goalOn ? 'Goal cleared.' : 'Goal set. Its route is lit and listed below.'); } } })
      ]));
      if (goalOn) {
        var rt = route(M, id), ol = h('ol', { 'class': 'te-route' });
        rt.forEach(function (x, n) { ol.appendChild(h('li', {}, [skillButton(x, 'route', regionName(M.skills[x].unit))])); });
        body.appendChild(section('Route to this goal (' + plural(rt.length, 'step') + ', from the bottom of the map up)', [ol]));
      }
      var status = [];
      status.push(h('p', {}, [h('strong', { text: k.canFinish ? '✓ Practice now' : '◌ Coming soon' }), k.canFinish ? ': it has enough practice for the done rule.' : ': not enough practice yet, so it never blocks the skills after it.']));
      if (S) {
        var v = S.view[id], sb = statusBits(id, S);
        status.push(h('p', {}, [h('strong', { text: 'Example student: ' + sb.icon + ' ' + sb.words }), v.status === 'working' || v.clean ? ' · ' + v.clean + ' of ' + v.need + ' on your own' : '', S.next === id ? ' · ★ recommended next' : '', ' (example progress, not real data)']));
      }
      if (!k.canFinish) status.push(soonReason(id));
      status.push(h('p', {}, ['Engine support: ', h('strong', { text: k.engine === 'checkable' ? 'checkable' : k.engine === 'partial' ? 'partial' : 'not yet' }), ' (' + ({ checkable: 'every line and the finished answer are checked', partial: 'every line is checked; the finished form is judged more loosely' }[k.engine] || 'the engine does not read it yet') + ').']));
      body.appendChild(section('Status', status));
      var stds = h('ul', { 'class': 'te-plain' });
      k.standards.forEach(function (code) {
        var hit = null; M.standards.list.forEach(function (x) { if ('AI-' + x.code === code) hit = x; });
        var words = hit ? hit.title : /^NY-/.test(code) ? 'grades 6–8 standard' : /^AII-/.test(code) ? 'Algebra II code: not on the Algebra I Regents' : '';
        stds.appendChild(h('li', {}, [h('code', { text: code }), words ? ' ' + words : '', hit ? ' ' : null, hit ? h('button', { type: 'button', 'class': 'te-link te-link--small', 'data-key': 'std-' + id + '-' + hit.code, text: 'Light up', on: { click: function () { go('#standard-' + hit.code); } } }) : null]));
      });
      var scope = (M.standards.scopeBySkill[id] || []).map(function (nid) { var n = null; M.standards.scopeNotes.forEach(function (x) { if (x.id === nid) n = x; }); return n ? h('p', { 'class': 'te-scope' }, [h('strong', { text: 'Scope: ' }), n.text]) : null; });
      body.appendChild(section('NY standards', [stds].concat(scope, k.enrichment ? [h('p', { 'class': 'te-scope' }, [h('strong', { text: 'Enrichment: ' }), 'not on the Algebra I Regents.'])] : [])));
      var needs = h('ul', { 'class': 'te-chiplist' }), opens = h('ul', { 'class': 'te-chiplist' });
      k.prereqs.forEach(function (x) { needs.appendChild(h('li', {}, [skillButton(x, 'needs', regionName(M.skills[x].unit))])); });
      k.opens.forEach(function (x) { opens.appendChild(h('li', {}, [skillButton(x, 'opens', regionName(M.skills[x].unit))])); });
      var anc = ancestors(M, id), dsc = descendants(M, id), ancUnits = {};
      anc.forEach(function (x) { ancUnits[M.skills[x].unit] = true; });
      body.appendChild(section('What it needs', [k.prereqs.length ? needs : h('p', { text: 'Nothing: it is a starting skill.' }), h('p', { 'class': 'te-note', text: 'All the way down: ' + plural(anc.length, 'skill') + ' in ' + plural(keys(ancUnits).length, 'region') + '.' })]));
      body.appendChild(section('What it opens', [k.opens.length ? opens : h('p', { text: 'Nothing yet: it is a top skill.' }), h('p', { 'class': 'te-note', text: 'All the way up: ' + plural(dsc.length, 'skill') + '.' })]));
      var ml = h('ul', { 'class': 'te-plain' });
      k.mistakes.forEach(function (m) {
        var w = (data.counts.warmups || {})[m] || 0, home = (M.mistakes[m] || {}).skill;
        ml.appendChild(h('li', {}, [(M.mistakes[m] || {}).label || m, ' ', h('code', { text: m }), ' · ' + plural(w, 'warm-up'), home && home !== id ? ' · home skill: ' + M.skills[home].nameEn : '']));
      });
      body.appendChild(section('Common mistakes', [k.mistakes.length ? ml : h('p', { text: 'None listed.' })]));
      var counts = h('dl', { 'class': 'te-counts' });
      [['Practice problems where it is the main skill', k.main.length], ['Practice problems where it is a secondary skill', k.also.length], ['Check-up items', k.items], ['Worked examples', k.examples], ['Warm-ups for its mistakes', k.warmups]].forEach(function (r) {
        counts.appendChild(h('dt', { text: r[0] })); counts.appendChild(h('dd', { text: String(r[1]) }));
      });
      body.appendChild(section('Content', [counts, k.main.length ? h('button', { type: 'button', 'class': 'btn btn--ghost', 'data-key': 'show-problems', text: 'Show its problems', on: { click: function () { st.pq = id; st.pu = ''; st.pf = false; st.shown = C.problemsPage; openPanel('problems', 'show-problems'); } } }) : null]));
      var fl = (M.flags.bySkill[id] || []).slice(), mainFlags = [];
      k.main.forEach(function (p) { (M.flags.byProblem[p] || []).forEach(function (f) { if (f.level === 'flag') mainFlags.push(f); }); });
      var flagKids = [];
      fl.forEach(function (f) { flagKids.push(h('p', { 'class': 'te-flag' }, ['⚑ ' + f.text + '.'])); });
      if (mainFlags.length) flagKids.push(h('p', { 'class': 'te-flag' }, ['⚑ ' + plural(mainFlags.length, 'problem') + ' with this main skill carry a flag: ' + mainFlags.map(function (f) { return f.problem; }).join(', ') + '.']));
      if (k.dropped.length) flagKids.push(h('p', { 'class': 'te-note' }, ['Content report, dropped while generating: ' + k.dropped.map(function (x) { return x.reason + (x.items ? ' (check-up item)' : '') + ' ×' + x.n; }).join('; ') + '.']));
      if (k.reviewNotes) flagKids.push(h('p', { 'class': 'te-note' }, [h('strong', { text: 'Map review note: ' }), k.reviewNotes]));
      body.appendChild(section('Audit', flagKids.length ? flagKids : [h('p', { text: 'No audit flags.' })]));
      body.appendChild(noteBox('skills', id, 'Your note on this skill'));
    }
    function soonReason(id) {
      var k = M.skills[id], c = M.cat.byId[id], R = TREE.progress.canFinish, ext = null;
      (data.extensions || []).forEach(function (x) { if (!ext && !x.done && has(x.skills, id)) ext = x; });
      var kids = [h('strong', { text: 'Why it is coming soon: ' }), 'it has ' + plural(c.problems.length, 'practice problem') + ' (the done rule needs ' + R.problems + (c.typed ? ', or ' + R.withTyped + ' with typed problems' : '') + ').'];
      if (k.dropped.length) kids.push(' Content report: ' + k.dropped.map(function (x) { return x.reason; }).join('; ') + '.');
      kids.push(ext ? ' It waits on engine extension ' + ext.n + ': ' + ext.title + '.' : ' No engine extension is listed for it.');
      return h('p', { 'class': 'te-soon' }, kids);
    }
    function problemsPanel(body) {
      body.appendChild(h('h2', { id: 'te-panel-title', tabindex: '-1', 'class': 'te-panel__title', text: 'Practice problems' }));
      body.appendChild(h('p', { 'class': 'te-note', text: M.problems.length + ' problems: ' + M.problems.filter(function (p) { return !p.pool; }).length + ' hand-written, ' + M.problems.filter(function (p) { return p.pool; }).length + ' generated. Pick one to light its skills on the map.' }));
      var picked = st.light && st.light.kind === 'problem' ? M.problemById[st.light.id] : null;
      if (picked) body.appendChild(pickedBox(picked));
      var form = h('div', { 'class': 'te-pform' });
      var q = h('input', { id: 'te-pq', type: 'search', 'data-key': 'pq', autocomplete: 'off', value: st.pq });
      q.value = st.pq;
      var sel = h('select', { id: 'te-pu', 'data-key': 'pu' }, [h('option', { value: '', text: 'All branches' })]);
      M.units.forEach(function (u) { sel.appendChild(h('option', { value: u, selected: st.pu === u ? true : null, text: M.regions[u].nameEn })); });
      var cb = h('input', { type: 'checkbox', id: 'te-pf', 'data-key': 'pf', checked: st.pf ? true : null });
      form.appendChild(h('label', { 'for': 'te-pq', text: 'Search problems' }));
      form.appendChild(q);
      form.appendChild(h('div', { 'class': 'te-pform__row' }, [h('label', { 'for': 'te-pu', text: 'Branch' }), sel, h('label', { 'class': 'te-check', 'for': 'te-pf' }, [cb, ' Audit flags only'])]));
      body.appendChild(form);
      var listBox = h('div', { 'class': 'te-plist', 'aria-live': 'polite' });
      body.appendChild(listBox);
      function list() {
        clear(listBox);
        var hits = searchProblems(M, st.pq, st.pu, st.pf);
        listBox.appendChild(h('p', { 'class': 'te-note', text: plural(hits.length, 'problem') + ' match.' }));
        var ul = h('ul', { 'class': 'te-problems' });
        hits.slice(0, st.shown).forEach(function (p) {
          var fl = p.flags.filter(function (f) { return f.level === 'flag'; }).length, isOn = picked && picked.id === p.id;
          ul.appendChild(h('li', {}, [h('button', { type: 'button', 'class': 'te-problem', 'data-key': 'problem-' + p.id, 'data-id': p.id, 'aria-pressed': isOn ? 'true' : 'false', style: p.unit ? regionStyle(p.unit) : null,
            on: { click: function () { go('#problem-' + p.id); } } }, [
            h('span', { 'class': 'te-problem__id' }, [p.unit ? icon(p.unit, 'te-icon--sm') : null, p.id, p.pool ? ' · generated' : ' · hand-written', fl ? h('span', { 'class': 'te-tag te-tag--flag', text: ' ⚑ flag' }) : null]),
            h('span', { 'class': 'te-problem__text', text: (p.title ? p.title + ': ' : '') + (p.story || p.text) }),
            p.main ? h('span', { 'class': 'te-problem__skill' }, ['Main: ', skillName(p.main)]) : null])]));
        });
        listBox.appendChild(ul);
        if (hits.length > st.shown) listBox.appendChild(h('button', { type: 'button', 'class': 'btn btn--ghost', 'data-key': 'pmore', text: 'Show ' + Math.min(C.problemsPage, hits.length - st.shown) + ' more', on: { click: function () { st.shown += C.problemsPage; list(); focusKey('pmore'); } } }));
      }
      q.addEventListener('input', function () { st.pq = q.value; st.shown = C.problemsPage; list(); });
      sel.addEventListener('change', function () { st.pu = sel.value; st.shown = C.problemsPage; list(); });
      cb.addEventListener('change', function () { st.pf = cb.checked; st.shown = C.problemsPage; list(); });
      list();
    }
    function pickedBox(p) {
      var box = h('div', { 'class': 'te-picked', style: p.unit ? regionStyle(p.unit) : null });
      box.appendChild(h('h3', { text: 'Picked: ' + p.id }));
      box.appendChild(h('p', { 'class': 'te-picked__text', text: (p.title ? p.title + ': ' : '') + (p.story || p.text) }));
      var words = h('p', { 'class': 'te-picked__words' }, ['This problem practices: ']);
      p.skills.forEach(function (sid, n) {
        if (n) words.appendChild(doc.createTextNode(', '));
        words.appendChild(skillButton(sid, 'pp', n ? 'also' : 'main'));
      });
      box.appendChild(words);
      box.appendChild(h('p', { 'class': 'sr-only', text: practiceWords(M, p) }));
      if (p.mistake) box.appendChild(h('p', { 'class': 'te-note', text: 'Planted mistake: ' + ((M.mistakes[p.mistake] || {}).label || p.mistake) + ' (' + p.mistake + ')' + (p.pool ? '' : ', as the engine names it on the sample') + '.' }));
      p.flags.forEach(function (f) { box.appendChild(h('p', { 'class': f.level === 'flag' ? 'te-flag' : 'te-note' }, [(f.level === 'flag' ? '⚑ ' : 'Note: ') + f.text + '.'])); });
      box.appendChild(h('div', { 'class': 'te-actions' }, [
        h('button', { type: 'button', 'class': 'btn btn--primary', 'data-key': 'solve-demo', 'aria-pressed': st.demo ? 'true' : 'false', text: st.demo ? 'Hide the demo' : 'Solve it (demo)', on: { click: function () { st.demo = !st.demo; renderPanel(); focusKey(st.demo ? 'open-tree' : 'solve-demo'); } } }),
        h('button', { type: 'button', 'class': 'btn btn--quiet', 'data-key': 'pick-clear', text: 'Clear', on: { click: function () { st.light = null; st.demo = false; renderView(); renderPanel(); focusKey('pq'); } } })
      ]));
      if (st.demo && p.main) box.appendChild(practicedPreview(p));
      return box;
    }
    // "What you just practiced": how the real app could show a solved problem later
    function practicedPreview(p) {
      var u = M.skills[p.main].unit, mm = miniMap(M, u, p.main);
      var svg = s('svg', { 'class': 'te-mini', viewBox: '0 0 ' + mm.w + ' ' + mm.h, width: mm.w, height: mm.h, role: 'img', 'aria-label': mm.label, focusable: 'false' });
      mm.lines.forEach(function (l) { svg.appendChild(s('line', { x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, 'class': 'te-mini__line' })); });
      mm.dots.forEach(function (d) { svg.appendChild(s('circle', { cx: d.x, cy: d.y, r: d.lit ? 7 : 4.5, 'class': 'te-mini__dot' + (d.lit ? ' is-lit' : ''), 'data-id': d.id })); });
      var lit = null; mm.dots.forEach(function (d) { if (d.lit) lit = d; });
      if (lit) svg.appendChild(s('text', { x: lit.x, y: lit.y + 3.2, 'text-anchor': 'middle', 'class': 'te-mini__star', text: '★' }));
      return h('div', { 'class': 'te-practiced', role: 'group', 'aria-labelledby': 'te-practiced-title', style: regionStyle(u) }, [
        h('p', { 'class': 'eyebrow', id: 'te-practiced-title', text: 'Demo · What you just practiced' }),
        svg,
        h('p', { 'class': 'te-practiced__line' }, ['You practiced ', h('strong', {}, [skillName(p.main)]), ' in ', regionName(u), '.']),
        h('button', { type: 'button', 'class': 'btn btn--ghost', 'data-key': 'open-tree', text: 'Open it on your tree', on: { click: function () { st.opener = 'skill-' + p.main; go('#skill-' + p.main); } } })
      ]);
    }
    function standardsPanel(body) {
      var SD = M.standards;
      body.appendChild(h('h2', { id: 'te-panel-title', tabindex: '-1', 'class': 'te-panel__title', text: 'NY standards' }));
      body.appendChild(h('p', { 'class': 'te-note', text: SD.list.length + ' NYS Next Generation Algebra I standards (' + SD.source + '). Tagged by a skill: ' + (SD.list.length - SD.untagged.length) + '. With a skill that can be practiced now: ' + (SD.list.length - SD.noPractice.length) + '. Tap a standard to light up its skills.' }));
      if (SD.untagged.length) body.appendChild(h('p', { 'class': 'te-flag', text: '⚑ No skill carries: ' + SD.untagged.join(', ') + '.' }));
      body.appendChild(h('p', { 'class': SD.noPractice.length ? 'te-flag' : 'te-note', text: SD.noPractice.length ? '⚑ No skill students can practice yet: ' + SD.noPractice.join(', ') + '.' : '✓ Every standard has at least one skill students can practice now.' }));
      SD.other.forEach(function (o) {
        body.appendChild(h('p', { 'class': 'te-scope' }, [h('strong', { text: o.code + ': ' }), 'not an Algebra I code. Carried by ', o.skills.map(function (x) { return M.skills[x].nameEn + (M.skills[x].enrichment ? ' (enrichment: not on the Algebra I Regents)' : ''); }).join(', '), '.']));
      });
      SD.unknown.forEach(function (o) { body.appendChild(h('p', { 'class': 'te-flag', text: '⚑ ' + o.code + ' is not in the standards list (carried by ' + o.skills.join(', ') + ').' })); });
      SD.groups.forEach(function (g) {
        var items = SD.list.filter(function (x) { return x.group === g.id; });
        if (!items.length) return;
        var sec = h('section', { 'class': 'te-sec' }, [h('h3', { text: g.name })]);
        items.forEach(function (x) {
          var on = st.light && st.light.kind === 'standard' && st.light.id === x.code;
          var row = h('div', { 'class': 'te-std' + (on ? ' is-on' : '') });
          row.appendChild(h('button', { type: 'button', 'class': 'te-std__btn', 'data-key': 'stdbtn-' + x.code, 'aria-pressed': on ? 'true' : 'false', on: { click: function () { if (on) { st.light = null; renderView(); renderPanel(); focusKey('stdbtn-' + x.code); } else go('#standard-' + x.code); } } }, [
            h('strong', { text: x.code }), ' ' + x.title]));
          row.appendChild(h('p', { 'class': x.practicable ? 'te-ok' : 'te-flag', text: x.practicable ? '✓ Practice now: ' + x.practice.length + ' of ' + plural(x.skills.length, 'skill') + ' · ' + plural(x.mainProblems, 'problem') : x.tagged ? '✗ No skill to practice yet (' + plural(x.skills.length, 'skill') + ')' : '✗ No skill carries it' }));
          var ul = h('ul', { 'class': 'te-chiplist' });
          x.skills.forEach(function (sid) { ul.appendChild(h('li', {}, [skillButton(sid, 'stds-' + x.code, M.skills[sid].canFinish ? null : 'coming soon')])); });
          row.appendChild(ul);
          x.notes.forEach(function (nid) { SD.scopeNotes.forEach(function (n) { if (n.id === nid) row.appendChild(h('p', { 'class': 'te-scope' }, [h('strong', { text: 'Scope: ' }), n.text])); }); });
          if (x.code === 'A.REI.4b') row.appendChild(methodsTable());
          row.appendChild(noteBox('standards', x.code, 'Your note on ' + x.code));
          sec.appendChild(row);
        });
        body.appendChild(sec);
      });
    }
    function methodsTable() {
      var SD = M.standards, tb = h('tbody', {});
      SD.methods.forEach(function (m) {
        var cell = h('td', {}), now = m.skills.filter(function (x) { return M.skills[x] && M.skills[x].canFinish; }).length;
        m.skills.forEach(function (x, n) { if (!M.skills[x]) return; if (n) cell.appendChild(doc.createTextNode(' ')); cell.appendChild(skillButton(x, 'meth-' + m.method, has(M.skills[x].standards, 'AI-A.REI.4b') ? null : 'not tagged A.REI.4b')); });
        tb.appendChild(h('tr', {}, [h('th', { scope: 'row', text: m.method }), cell, h('td', { text: now ? '✓ ' + now + ' now' : '✗ none yet' })]));
      });
      var t = h('table', { 'class': 'te-methods' }, [h('caption', { text: 'A.REI.4b: the six methods and the skills that cover each' }), h('thead', {}, [h('tr', {}, [h('th', { scope: 'col', text: 'Method' }), h('th', { scope: 'col', text: 'Skills' }), h('th', { scope: 'col', text: 'Practice' })])]), tb]);
      var wrap = h('div', { 'class': 'te-tablewrap' }, [t]);
      if (SD.noReal) wrap.appendChild(h('p', { 'class': 'te-note', text: SD.noReal.text + ' Skills: ' + SD.noReal.skills.map(function (x) { return M.skills[x] ? M.skills[x].nameEn : x; }).join(', ') + '.' }));
      return wrap;
    }
    function notesPanel(body) {
      var text = notesText(M, st.notes), n = keys(st.notes.skills).filter(function (k) { return String(st.notes.skills[k]).replace(/\s+/g, ''); }).length + keys(st.notes.standards).filter(function (k) { return String(st.notes.standards[k]).replace(/\s+/g, ''); }).length;
      body.appendChild(h('h2', { id: 'te-panel-title', tabindex: '-1', 'class': 'te-panel__title', text: 'Audit notes' }));
      body.appendChild(h('p', { 'class': 'te-note', text: 'Write a note on any skill (in its panel) or standard (in the Standards panel): OK, or what should change. Notes stay on this page only. Nothing is stored or sent, and closing the page clears them.' }));
      body.appendChild(h('p', { text: plural(n, 'note') + ' so far.' }));
      var status = h('p', { 'class': 'te-copy-status', role: 'status' });
      var fallback = h('textarea', { id: 'te-copy-text', 'class': 'te-copy-text', readonly: true, rows: 8, hidden: true, 'aria-label': 'All notes as plain text' });
      body.appendChild(h('button', { type: 'button', 'class': 'btn btn--primary', 'data-key': 'copy-notes', text: 'Copy all notes', on: { click: function () {
        var all = notesText(M, st.notes);
        st.copyText = all;
        var show = function () { fallback.hidden = false; fallback.value = all; fallback.focus(); fallback.select(); status.textContent = 'Copying is blocked here: the notes are selected below, so press Ctrl+C (or ⌘+C).'; };
        try {
          if (win.navigator && win.navigator.clipboard && win.navigator.clipboard.writeText) win.navigator.clipboard.writeText(all).then(function () { status.textContent = 'Copied ' + plural(n, 'note') + ' as plain text.'; }, show);
          else show();
        } catch (e) { show(); }
      } } }));
      body.appendChild(status);
      body.appendChild(fallback);
      body.appendChild(h('pre', { 'class': 'te-notes-preview', 'aria-label': 'Preview' , text: text }));
    }

    // ---------------------------------------------------------------- hash links: one per view
    // onHash draws the view the link names; data-shown then says which link is drawn (the hashchange event comes a moment
    // after the hash is set, so a check that acts on the new view waits for data-shown to match location.hash)
    function onHash() {
      if (student) {
        // a link typed or a Back press: only a tree link is ours (the page opens the tree tab first), and one already
        // drawn is left as it is
        var hh = String(loc.hash || '');
        if (parseHash(M, hh, true).view === null || hh === st.shownHash) return;
        showRoute(hh);
        return;
      }
      showHash();
      rootEl.setAttribute('data-shown', String(loc.hash || ''));
    }
    function showRoute(hash) {
      var r = parseHash(M, hash, true);
      if (r.view === null) return;
      if (opts.onShow) opts.onShow(r);
      if (student && opts.onRoute) opts.onRoute(r);
      showHash(hash);
      st.shownHash = hash;
      rootEl.setAttribute('data-shown', hash);
    }
    function showHash(hash) {
      live = null;
      var r = parseHash(M, student ? hash : loc.hash, student);
      if (r.problem) { st.light = { kind: 'problem', id: r.problem }; st.demo = false; st.panel = 'problems'; }
      else if (r.standard) { st.light = { kind: 'standard', id: r.standard }; st.panel = 'standards'; }
      else if (r.skill) {
        st.view = 'branch'; st.unit = r.unit; st.skill = r.skill; st.panel = 'skill'; st.rove = r.skill;
        if (!(st.light && st.light.kind === 'goal' && st.light.id === r.skill)) st.light = { kind: PICK, id: r.skill };
      } else if (r.view === 'branch') { st.view = 'branch'; st.unit = r.unit; if (st.skill && (student || M.skills[st.skill].unit !== r.unit) && st.panel === 'skill') st.panel = null; }   // student: a region's link has no drawer
      else { st.view = 'map'; st.unit = null; if (st.panel === 'skill') st.panel = null; }
      if (r.view === 'map' || r.view === 'branch') { if (!r.skill && st.light && st.light.kind === PICK) st.light = student && st.goal ? { kind: 'goal', id: st.goal } : null; }   // (a student's goal stays lit until it is cleared)
      if (student && opts.onSelect) opts.onSelect(st.panel === 'skill' ? st.skill : null);
      buildBar();
      renderResults();
      if (student) {
        keepCard(r.skill || null, function () { renderView(); renderPanel(); });
        if (r.skill) els.panel.scrollTop = 0;
      } else { renderView(); renderPanel(); }
      if (r.skill && student) {
        // the picked card in the window, and the drawer's title and button with it; once more when the page has added its
        // own marks to the drawer and the cards (the next frame), and when the tree's fonts have swapped in
        placePick(r.skill);
        if (win.requestAnimationFrame) win.requestAnimationFrame(function () { if (st.panel && st.skill === r.skill) placePick(r.skill); });
        if (doc.fonts && doc.fonts.status !== 'loaded' && doc.fonts.ready && typeof doc.fonts.ready.then === 'function') doc.fonts.ready.then(function () { if (st.panel && st.skill === r.skill) placePick(r.skill); });
      } else if (r.skill) {
        // keep the skill in view: above the bottom sheet on a phone, nearest on a wide screen
        var nb = rootEl.querySelector('.te-node[data-id="' + r.skill + '"]');
        var sheet = win.getComputedStyle && win.getComputedStyle(els.panel).position === 'fixed';
        if (nb && nb.scrollIntoView) nb.scrollIntoView({ block: sheet ? 'start' : 'nearest' });
        // the page may still add to the drawer and the skills in this same task (their marks, the panel's words), which can
        // move the skill: look again on the next frame and bring it back into view if it moved out
        if (nb && win.requestAnimationFrame) win.requestAnimationFrame(function () {
          if (st.skill !== r.skill || !nb.isConnected || !nb.getBoundingClientRect) return;
          var box0 = nb.getBoundingClientRect(), vh0 = win.innerHeight || doc.documentElement.clientHeight;
          if (box0.top < 0 || box0.bottom > vh0) nb.scrollIntoView({ block: sheet ? 'start' : 'nearest' });
        });
        // the tree's fonts load when it first shows; once they swap in, bring the skill back into view if the new text
        // sizes moved it out (and the same skill is still the one shown)
        if (nb && doc.fonts && doc.fonts.status !== 'loaded' && doc.fonts.ready && typeof doc.fonts.ready.then === 'function') {
          doc.fonts.ready.then(function () {
            if (st.skill !== r.skill || !nb.isConnected || !nb.getBoundingClientRect) return;
            var box = nb.getBoundingClientRect(), vh = win.innerHeight || doc.documentElement.clientHeight;
            if (box.top < 0 || box.bottom > vh) nb.scrollIntoView({ block: sheet ? 'start' : 'nearest' });
          });
        }
      }
      if (r.skill || r.problem || r.standard) {
        var t = doc.getElementById('te-panel-title');
        if (r.problem && focusKey('problem-' + r.problem)) return;
        if (r.standard && focusKey('stdbtn-' + r.standard)) return;
        if (t) t.focus({ preventScroll: true });
      } else if (r.view === 'branch') { (student && st.skill && M.skills[st.skill].unit === r.unit && focusKey('skill-' + st.skill)) || (student && focusHere(r.unit)) || focusKey('skill-' + (M.regions[r.unit].rows[0] || [])[0]) || els.view.focus(); }
      else if (st.unit === null && st.lastUnit) focusKey('card-' + st.lastUnit) || focusKey('lcard-' + st.lastUnit) || els.view.focus();
      st.lastUnit = r.view === 'branch' ? r.unit : st.lastUnit;
    }
    // ---- the picked card and the drawer beside it (step R7, after review). Nothing here leans on the browser's scroll
    // anchoring: the page measures and scrolls by itself.
    function cardBox(id) { var e = id ? rootEl.querySelector('.te-skill[data-id="' + id + '"]') : null; return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }
    function winH() { return win.innerHeight || doc.documentElement.clientHeight; }
    function isSheet() { return !!(win.getComputedStyle && win.getComputedStyle(els.panel).position === 'fixed'); }
    function inWindow(key) { var e = rootEl.querySelector('[data-key="' + key + '"]'), r = e && e.getClientRects().length ? e.getBoundingClientRect() : null; return !!r && r.top >= 0 && r.bottom <= winH(); }
    // draw again (fn) and keep a skill's card where it is on the screen: with the drawer open the columns are narrower,
    // so a name takes more lines and the cards over it grow
    function keepCard(id, fn) {
      var a = cardBox(id), seen = !!a && a.bottom > 0 && a.top < winH();
      fn();
      var b = seen ? cardBox(id) : null;
      if (b && Math.abs(b.top - a.top) >= 1) win.scrollBy(0, b.top - a.top);
      fitDrawer();
    }
    // The drawer beside the climb sticks to the window's top while the climb is there, and is only as tall as the room
    // there is: from its top to the window's end or the climb's end, whichever comes first. So near the end of a region
    // it gets shorter and scrolls inside, instead of being pushed up over the window's top with its title and button.
    function drawerRoom() {
      var body = els.body.getBoundingClientRect(), edge = rem(C.student.drawer.edge), high = Math.max(els.stage.offsetHeight, parseFloat(win.getComputedStyle(els.body).minHeight) || 0), top = Math.max(edge, body.top), end = body.top + high;
      return { top: body.top, end: end, edge: edge, high: high, room: Math.min(winH() - edge, end) - top };
    }
    function rem(n) { return n * (parseFloat(win.getComputedStyle(doc.documentElement).fontSize) || 16); }
    // in a small window the drawer covers all of it (src/tree-explorer.css): then it is a dialog. A screen reader keeps to
    // it, and Tab goes round inside it (drawerTab), never on to a control that is under it
    function coversAll() {
      if (els.panel.hidden || !isSheet()) return false;
      var b = els.panel.getBoundingClientRect();
      return b.top < 1 && b.bottom > winH() - 1;
    }
    function drawerRole() {
      var all = coversAll();
      if (all === (els.panel.getAttribute('role') === 'dialog')) return;
      if (all) { els.panel.setAttribute('role', 'dialog'); els.panel.setAttribute('aria-modal', 'true'); } else { els.panel.removeAttribute('role'); els.panel.removeAttribute('aria-modal'); }
    }
    function drawerTab(e) {
      if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || !coversAll()) return;
      var all = Array.prototype.filter.call(els.panel.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]'), function (x) { return x.tabIndex >= 0 && !x.disabled && x.getClientRects().length > 0; });
      var first = all[0], last = all[all.length - 1], on = doc.activeElement;
      if (!first) return;
      if (e.shiftKey ? on === first || all.indexOf(on) < 0 : on === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    }
    function fitDrawer() {
      if (!student || !win.getComputedStyle) return;
      drawerRole();
      if (els.panel.hidden || isSheet()) { els.panel.style.maxHeight = ''; return; }
      var R = drawerRoom();
      els.panel.style.maxHeight = Math.round(Math.max(Math.min(rem(12), R.high), R.room)) + 'px';
    }
    // after a pick: the card in the window, then the drawer with at least C.student.drawer.room rem of it (its title and
    // its button lead it). Where there is less room the page scrolls by what is missing; the card stays in the window
    function placePick(id) {
      var node = rootEl.querySelector('.te-node[data-id="' + id + '"]');
      if (!node || !node.scrollIntoView) return;
      if (isSheet()) {   // a bottom sheet (a phone, a tablet upright): the card above it
        var b0 = node.getBoundingClientRect(), lid = els.panel.getBoundingClientRect().top;
        if (b0.top < 0 || b0.bottom > lid) node.scrollIntoView({ block: 'start' });
        return;
      }
      var b = node.getBoundingClientRect(), edge = rem(C.student.drawer.edge), vh = winH();
      // (one pixel to spare: a card that stands right at the edge, a fraction of a pixel off, stays where it is)
      if (b.top < edge - 1) win.scrollBy(0, b.top - 2 * edge); else if (b.bottom > vh - edge + 1) win.scrollBy(0, b.bottom - vh + 2 * edge);
      fitDrawer();
      var R = drawerRoom(), want = Math.min(rem(C.student.drawer.room), els.panel.scrollHeight, vh - 2 * edge, R.high), short = want - R.room;
      if (short >= 1) { win.scrollBy(0, R.top > edge ? Math.min(short, R.top - edge) : -short); fitDrawer(); }
    }
    if (student && win.addEventListener) {
      var fitting = false, later = function () { if (fitting || els.panel.hidden) return; fitting = true; (win.requestAnimationFrame || win.setTimeout)(function () { fitting = false; fitDrawer(); }); };
      win.addEventListener('scroll', later, { passive: true });
      win.addEventListener('resize', later);
      els.panel.addEventListener('keydown', drawerTab);
    }
    // the feel review, 4.11: a region opens at "You are here" (the states' `here`: the starting point, the skill being
    // worked on, else next on the path) when that skill is in it: the climb's Tab stop moves there, it takes focus and
    // is scrolled to the middle of the screen, so a phone doesn't open far from it
    function focusHere(u) {
      var S = students(), id = S && S.here;
      if (!id || !M.skills[id] || M.skills[id].unit !== u) return false;
      var b = els.view.querySelector('.te-climb .te-skill[data-id="' + id + '"]');
      if (!b || b.offsetParent === null) return false;
      rove(id);
      b.focus({ preventScroll: true });
      if (b.scrollIntoView) b.scrollIntoView({ block: 'center' });
      // the page draws around the tree in this same task (the bar under it, the session's button), which can push the
      // skill down: look again on the next frame and bring it back while it still has the focus
      if (win.requestAnimationFrame) win.requestAnimationFrame(function () {
        if (doc.activeElement !== b || !b.getBoundingClientRect) return;
        var r = b.getBoundingClientRect(), vh = win.innerHeight || doc.documentElement.clientHeight;
        if (r.top < 0 || r.bottom > vh) b.scrollIntoView({ block: 'center' });
      });
      return true;
    }
    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !st.panel) return;
      var t = e.target;
      // the student page: only an Escape inside the explorer; while the drawer is a bottom sheet (a phone, or a laptop
      // zoomed in) inside the whole tree tab (opts.escapeRoot: a control after the drawer is outside the explorer, and
      // Escape there closes the drawer too). Beside the map the drawer hides nothing, so Escape elsewhere is left alone.
      var sheetNow = opts.escapeRoot && win.getComputedStyle && win.getComputedStyle(els.panel).position === 'fixed';
      if (student && !(t && (sheetNow ? opts.escapeRoot : rootEl).contains(t))) return;
      // the student page: Escape in a field with words typed in it (the unlock check's answer) keeps the drawer and the words
      if (student && t && t.value && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && /^(text|search|number|tel|email|url)$/.test(t.type || 'text')))) return;
      if (t && t.tagName === 'TEXTAREA' && t.value && !e.shiftKey) { /* Escape in a note still closes: the note is kept */ }
      e.preventDefault();
      closePanel();
    });
    if (win.addEventListener) win.addEventListener('hashchange', onHash);
    buildBar();
    if (!student) {
      onHash();
      return { model: M, state: st, render: function () { buildBar(); renderResults(); renderView(); renderPanel(); }, notes: function () { return notesText(M, st.notes); } };
    }
    // student mode: the page decides the first view (a tree link it was opened with, else the world map)
    function redraw() { live = null; keepCard(st.panel === 'skill' ? st.skill : null, function () { renderView(); renderPanel(); }); if (student && opts.onSelect) opts.onSelect(st.panel === 'skill' ? st.skill : null); }
    showHash(opts.start && parseHash(M, opts.start, true).view ? opts.start : '#map');
    st.shownHash = opts.start || '#map';
    rootEl.setAttribute('data-shown', st.shownHash);
    api = {
      model: M, state: st,
      // draw again with fresh states (after progress changed); a question being typed in the drawer is the page's to keep
      render: redraw,
      renderView: function () { live = null; renderView(); },
      // show a tree link (#map, #branch-…, #skill-…) at once; push: put it in the address too
      show: function (hash, o) { o = o || {}; showRoute(hash); if (o.push !== false) pushHash(hash); },
      select: function (id) { if (!M.skills[id]) return; st.opener = 'skill-' + id; go('#skill-' + id); },
      // show a skill's region and put focus on its button (no drawer)
      focusSkill: function (id, o) {
        if (!M.skills[id]) return false;
        if (!(st.view === 'branch' && st.unit === M.skills[id].unit)) go('#branch-' + M.skills[id].unit);
        var b = rootEl.querySelector('.te-skill[data-id="' + id + '"]');
        if (b && b.scrollIntoView) b.scrollIntoView({ block: (o && o.block) || 'nearest' });
        return focusKey('skill-' + id, true);
      },
      close: function (o) { if (st.panel) closePanel(o); },
      pick: function (p) { st.pick = p && typeof p.onPick === 'function' ? p : null; redraw(); },
      shown: function () { return st.shownHash; },
      setModel: function (M2, lang2) { M = M2; C = M.C; M.api = API; lang = lang2 === 'es' ? 'es' : 'en'; buildBar(); redraw(); }
    };
    API.mounted = api;
    return api;
  }
  API.mount = mount;
  return API;
}));
