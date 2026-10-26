/*
 * Algebra Step Checker: the skill tree (T1), drawn from data/skills.json.
 *  - layout(skills, opts): plain data. The grade 6-8 foundations are a band of roots at the bottom; each Regents
 *    unit is a branch (a column) above it. A skill sits at least one row above every skill it needs, so every line
 *    goes up, and at most `slots` boxes share a branch row. Returns { nodes, byId, edges, branches, band, width,
 *    height }; nodes are in reading order (the roots bottom row first, then each branch bottom to top).
 *  - move(L, id, key): the skill an arrow key (or Home / End) moves to from id, or null.
 *  - draw(L, doc, opts): the only DOM code. One positioned <div> with an <svg> of the lines under one <button> per
 *    skill (createElementNS + textContent, never innerHTML). The page adds the words and the details panel.
 * The page passes each box's progress state (T2, src/progress.js) to draw(); no storage, clock or network here. Sizes and branch order: src/tree-config.js.
 * UMD (Node require / window.StepCheckTree). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'));
  else root.StepCheckTree = factory(root.StepCheckTreeConfig);
}(typeof self !== 'undefined' ? self : this, function (CONFIG) {
  'use strict';

  var BONUS = /\s*\[enrichment\]\s*$/;
  var SVG_NS = 'http://www.w3.org/2000/svg', HTML_NS = 'http://www.w3.org/1999/xhtml';
  // A small drawn icon for each state (T2), next to its words: the state never shows by color alone
  var ICONS = {
    locked: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
    open: 'M12 4a8 8 0 1 0 .01 0z',
    working: 'M4 20l4-1 10-10-3-3L5 16zM13 8l3 3',
    done: 'M4 12.5l5 5L20 6.5',
    refresh: 'M19 12a7 7 0 1 1-2-4.9M19 4v4h-4',
    soon: 'M5 12h.01M12 12h.01M19 12h.01'
  };
  function icon(doc, status) {
    var svg = doc.createElementNS(SVG_NS, 'svg'), path = doc.createElementNS(SVG_NS, 'path');
    svg.setAttribute('class', 'tree-icon tree-icon--' + status);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    path.setAttribute('d', ICONS[status] || ICONS.open);
    svg.appendChild(path);
    return svg;
  }

  function isObj(x) { return x && typeof x === 'object' && !(x instanceof Array); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over || {}) {
      if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }
  // The name a student reads: the map marks the two enrichment skills with "[enrichment]"; the tree calls them bonus.
  function plainName(skill) { return String(skill.name).replace(BONUS, ''); }
  function isBonus(skill) { return BONUS.test(String(skill.name)); }

  function layout(skills, opts) {
    var cfg = merge(CONFIG, (opts && opts.config) || {}), G = cfg.layout;
    var byId = {}, i, j;
    for (i = 0; i < skills.length; i++) byId[skills[i].id] = skills[i];
    // Branch order: the config's, then any other unit in map order
    var units = cfg.branches.slice();
    for (i = 0; i < skills.length; i++) {
      if (skills[i].unit !== cfg.roots && units.indexOf(skills[i].unit) < 0) units.push(skills[i].unit);
    }
    var sorted = skills.slice().sort(function (a, b) {
      var ua = a.unit === cfg.roots ? -1 : units.indexOf(a.unit), ub = b.unit === cfg.roots ? -1 : units.indexOf(b.unit);
      return ua - ub || (a.order || 0) - (b.order || 0) || (a.id < b.id ? -1 : 1);
    });
    // Prerequisites before the skills that need them (the map has no loops: scripts/check-skills.js)
    var topo = [], seen = {};
    function visit(id) {
      if (seen[id] || !byId[id]) return;
      seen[id] = true;
      var ps = byId[id].prerequisites || [];
      for (var k = 0; k < ps.length; k++) visit(ps[k]);
      topo.push(byId[id]);
    }
    for (i = 0; i < sorted.length; i++) visit(sorted[i].id);

    var pos = {}, rowsUsed = {}, bandRows = 0, rows = 0;
    // 1. Rows. Roots: one row above their highest root prerequisite. Branch skills: one row above every branch
    // prerequisite (roots are all below), in the first row from there with a free slot in their branch.
    for (i = 0; i < topo.length; i++) {
      var s = topo[i], ps = s.prerequisites || [], min = 0;
      if (s.unit === cfg.roots) {
        for (j = 0; j < ps.length; j++) if (byId[ps[j]] && byId[ps[j]].unit === cfg.roots) min = Math.max(min, pos[ps[j]].row + 1);
        pos[s.id] = { row: min, col: -1 };
        bandRows = Math.max(bandRows, min + 1);
        continue;
      }
      for (j = 0; j < ps.length; j++) if (byId[ps[j]] && byId[ps[j]].unit !== cfg.roots) min = Math.max(min, pos[ps[j]].row + 1);
      var col = units.indexOf(s.unit);
      while ((rowsUsed[col + ':' + min] || 0) >= G.slots) min++;
      rowsUsed[col + ':' + min] = (rowsUsed[col + ':' + min] || 0) + 1;
      pos[s.id] = { row: min, col: col };
      rows = Math.max(rows, min + 1);
    }

    // 2. Columns and rows to px. Rows count up from the bottom of the branches.
    var colW = G.slots * G.nodeW + (G.slots - 1) * G.gapX, stepY = G.nodeH + G.gapY;
    var width = G.pad * 2 + units.length * colW + (units.length - 1) * G.branchGap;
    var top = G.pad + G.labelH, bandTop = top + rows * stepY - G.gapY + G.bandGap;
    var height = bandTop + bandRows * stepY - G.gapY + G.pad;
    function colX(c) { return G.pad + c * (colW + G.branchGap); }
    function center(id) { return pos[id].x + G.nodeW / 2; }
    function meanX(ids) {
      var sum = 0, n = 0;
      for (var k = 0; k < ids.length; k++) if (pos[ids[k]] && pos[ids[k]].x != null) { sum += center(ids[k]); n++; }
      return n ? sum / n : null;
    }
    // Each branch row bottom to top: boxes side by side ordered under the skills they need, centered in the branch
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < units.length; c++) {
        var cell = [];
        for (i = 0; i < topo.length; i++) if (pos[topo[i].id].col === c && pos[topo[i].id].row === r) cell.push(topo[i]);
        if (!cell.length) continue;
        cell.sort(function (a, b) {
          var xa = meanX((a.prerequisites || []).filter(function (p) { return byId[p] && byId[p].unit !== cfg.roots; }));
          var xb = meanX((b.prerequisites || []).filter(function (p) { return byId[p] && byId[p].unit !== cfg.roots; }));
          return (xa == null ? 0 : xa) - (xb == null ? 0 : xb) || (a.order || 0) - (b.order || 0);
        });
        var used = cell.length * G.nodeW + (cell.length - 1) * G.gapX, x0 = colX(c) + (colW - used) / 2;
        for (j = 0; j < cell.length; j++) {
          pos[cell[j].id].x = x0 + j * (G.nodeW + G.gapX);
          pos[cell[j].id].y = top + (rows - 1 - r) * stepY;
        }
      }
    }
    // Roots: each under the skills that need it (their mean x), pushed apart so no two touch, inside the width
    var needs = {};
    for (i = 0; i < sorted.length; i++) {
      var pr = sorted[i].prerequisites || [];
      for (j = 0; j < pr.length; j++) (needs[pr[j]] = needs[pr[j]] || []).push(sorted[i].id);
    }
    for (var b = bandRows - 1; b >= 0; b--) {
      var band = [];
      for (i = 0; i < topo.length; i++) if (pos[topo[i].id].col === -1 && pos[topo[i].id].row === b) band.push(topo[i]);
      for (j = 0; j < band.length; j++) {
        var want = meanX(needs[band[j].id] || []);
        band[j]._want = (want == null ? G.pad + G.nodeW / 2 : want) - G.nodeW / 2;
      }
      band.sort(function (p, q) { return p._want - q._want || (p.order || 0) - (q.order || 0); });
      var xs = band.map(function (n) { return n._want; }), stepX = G.nodeW + G.gapX, lo = G.pad, hi = width - G.pad - G.nodeW;
      for (j = 0; j < xs.length; j++) xs[j] = Math.max(xs[j], j ? xs[j - 1] + stepX : lo);
      for (j = xs.length - 1; j >= 0; j--) xs[j] = Math.min(xs[j], j < xs.length - 1 ? xs[j + 1] - stepX : hi);
      for (j = 0; j < xs.length; j++) xs[j] = Math.max(xs[j], j ? xs[j - 1] + stepX : lo);
      for (j = 0; j < band.length; j++) {
        pos[band[j].id].x = xs[j];
        pos[band[j].id].y = bandTop + (bandRows - 1 - b) * stepY;
        delete band[j]._want;
      }
    }

    // 3. Nodes in reading order: roots bottom row first, then each branch left to right, bottom to top
    var nodes = topo.map(function (sk) {
      var p = pos[sk.id];
      return { id: sk.id, name: plainName(sk), unit: sk.unit, root: sk.unit === cfg.roots, bonus: isBonus(sk),
        row: p.row, col: p.col, x: Math.round(p.x), y: Math.round(p.y), w: G.nodeW, h: G.nodeH,
        prerequisites: (sk.prerequisites || []).slice(), needs: (needs[sk.id] || []).slice() };
    });
    nodes.sort(function (a, b) {
      if (a.root !== b.root) return a.root ? -1 : 1;
      return a.col - b.col || b.y - a.y || a.x - b.x;
    });
    var nodeById = {};
    for (i = 0; i < nodes.length; i++) { nodes[i].index = i; nodeById[nodes[i].id] = nodes[i]; }

    // 4. A line from the top of each prerequisite to the bottom of the skill that needs it
    var edges = [];
    for (i = 0; i < nodes.length; i++) {
      for (j = 0; j < nodes[i].prerequisites.length; j++) {
        var from = nodeById[nodes[i].prerequisites[j]], to = nodes[i];
        if (!from) continue;
        var x1 = from.x + from.w / 2, y1 = from.y, x2 = to.x + to.w / 2, y2 = to.y + to.h, dy = (y1 - y2) / 2;
        edges.push({ from: from.id, to: to.id, cross: from.unit !== to.unit, x1: x1, y1: y1, x2: x2, y2: y2,
          d: 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 - dy) + ' ' + x2 + ' ' + (y2 + dy) + ' ' + x2 + ' ' + y2 });
      }
    }
    var branches = units.map(function (u, c) { return { unit: u, x: colX(c), y: G.pad, w: colW, h: bandTop - G.bandGap / 2 - G.pad }; });
    return { nodes: nodes, byId: nodeById, edges: edges, branches: branches, roots: cfg.roots,
      band: { unit: cfg.roots, x: G.pad, y: bandTop - G.bandGap / 2, w: width - 2 * G.pad, h: height - G.pad - (bandTop - G.bandGap / 2) },
      width: width, height: height };
  }

  // Arrow keys move to the nearest box that way (straight ahead counts more than off to the side); Home and End go to
  // the first and last box in reading order.
  function move(L, id, key) {
    var n = L.byId[id];
    if (!n) return null;
    if (key === 'Home') return L.nodes[0].id;
    if (key === 'End') return L.nodes[L.nodes.length - 1].id;
    var dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key];
    if (!dir) return null;
    var cx = n.x + n.w / 2, cy = n.y + n.h / 2, best = null, bestScore = Infinity;
    for (var i = 0; i < L.nodes.length; i++) {
      var m = L.nodes[i];
      if (m === n) continue;
      var dx = m.x + m.w / 2 - cx, dy = m.y + m.h / 2 - cy;
      var ahead = dx * dir[0] + dy * dir[1], side = Math.abs(dx * dir[1] + dy * dir[0]);
      if (ahead <= 1) continue;
      var score = ahead + side * 3;
      if (score < bestScore) { bestScore = score; best = m; }
    }
    return best ? best.id : null;
  }

  // opts: { label(node) -> the button's accessible name, branchName(unit) -> words, bonusText, meta(node) -> optional
  // second line (the map review, the tutor view), status(node) -> { status, text } (T2: an icon and words), name(node) -> the
  // name in the page's language (T6), selected: id }
  function draw(L, doc, opts) {
    opts = opts || {};
    function el(ns, tag, attrs, text) {
      var e = doc.createElementNS(ns, tag);
      for (var k in attrs || {}) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
      if (text != null) e.textContent = text;
      return e;
    }
    var px = function (v) { return Math.round(v) + 'px'; };
    var canvas = el(HTML_NS, 'div', { class: 'tree-canvas', style: 'width:' + px(L.width) + ';height:' + px(L.height) });
    var svg = el(SVG_NS, 'svg', { class: 'tree-links', width: L.width, height: L.height, viewBox: '0 0 ' + L.width + ' ' + L.height, 'aria-hidden': 'true', focusable: 'false' });
    L.branches.forEach(function (b, c) {
      svg.appendChild(el(SVG_NS, 'rect', { class: 'tree-branch-bg' + (c % 2 ? ' tree-branch-bg--alt' : ''), x: b.x - 8, y: b.y, width: b.w + 16, height: b.h, rx: 14 }));
    });
    svg.appendChild(el(SVG_NS, 'rect', { class: 'tree-band-bg', x: L.band.x - 8, y: L.band.y, width: L.band.w + 16, height: L.band.h, rx: 14 }));
    L.edges.forEach(function (e) {
      svg.appendChild(el(SVG_NS, 'path', { class: 'tree-link' + (e.cross ? ' tree-link--cross' : ''), d: e.d, 'data-from': e.from, 'data-to': e.to }));
    });
    canvas.appendChild(svg);
    // Branch names: words for the eye; each button's label already names its branch
    L.branches.forEach(function (b) {
      canvas.appendChild(el(HTML_NS, 'div', { class: 'tree-branch-name', 'aria-hidden': 'true', style: 'left:' + px(b.x) + ';top:' + px(b.y + 8) + ';width:' + px(b.w) }, opts.branchName ? opts.branchName(b.unit) : b.unit));
    });
    canvas.appendChild(el(HTML_NS, 'div', { class: 'tree-branch-name tree-branch-name--roots', 'aria-hidden': 'true', style: 'left:' + px(L.band.x) + ';top:' + px(L.band.y + L.band.h - 30) + ';width:' + px(L.band.w) }, opts.branchName ? opts.branchName(L.band.unit) : L.band.unit));
    var group = el(HTML_NS, 'div', { class: 'tree-nodes', role: 'group' });
    if (opts.groupLabel) group.setAttribute('aria-label', opts.groupLabel);
    var first = opts.selected && L.byId[opts.selected] ? opts.selected : L.nodes[0].id;
    L.nodes.forEach(function (n) {
      var st = opts.status ? opts.status(n) : null;
      var b = el(HTML_NS, 'button', { type: 'button', class: 'tree-node' + (n.root ? ' tree-node--root' : '') + (n.bonus ? ' tree-node--bonus' : '') + (st ? ' tree-node--' + st.status : ''),
        'data-id': n.id, tabindex: n.id === first ? '0' : '-1', style: 'left:' + px(n.x) + ';top:' + px(n.y) + ';width:' + px(n.w) + ';height:' + px(n.h) });
      b.setAttribute('aria-label', opts.label ? opts.label(n) : n.name);
      if (st) b.setAttribute('data-status', st.status);
      b.appendChild(el(HTML_NS, 'span', { class: 'tree-node__name' }, opts.name ? opts.name(n) : n.name));
      if (st) {
        var line = el(HTML_NS, 'span', { class: 'tree-node__status' });
        line.appendChild(icon(doc, st.status));
        line.appendChild(doc.createTextNode(st.text));
        b.appendChild(line);
      }
      if (n.bonus) {
        var badge = el(HTML_NS, 'span', { class: 'tree-node__badge' });
        badge.appendChild(el(HTML_NS, 'span', { 'aria-hidden': 'true' }, '★ '));
        badge.appendChild(doc.createTextNode(opts.bonusText || 'Bonus'));
        b.appendChild(badge);
      }
      var meta = opts.meta ? opts.meta(n) : null;
      if (meta) b.appendChild(el(HTML_NS, 'span', { class: 'tree-node__meta' }, meta));
      group.appendChild(b);
    });
    canvas.appendChild(group);
    return canvas;
  }

  return { layout: layout, move: move, draw: draw, icon: icon, plainName: plainName, isBonus: isBonus, config: CONFIG };
}));
