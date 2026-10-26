/*
 * Checks the skill tree (src/tree.js, T1) in Node.
 * Usage: node test/tree.js
 *
 *  - layout: every skill exactly once, roots are the foundations, one branch per unit, the two enrichment skills are
 *    bonus; every prerequisite line drawn once, going up from the top of the skill needed to the bottom of the skill
 *    that needs it; no two boxes touch; every box inside the canvas and inside its branch (roots in the band);
 *    the same result for the map in any order; config overrides;
 *  - keyboard: from any skill the arrow keys reach every other skill; Home and End; reading order (roots first,
 *    then each branch bottom to top);
 *  - draw(): one button per skill with a label and one Tab stop, one path per line, branch names, no innerHTML;
 *  - words: a branch name in English and Spanish for every unit; the files stay plain ES5.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const TR = require('../src/tree.js');
const CFG = require('../src/tree-config.js');
const T = require('../src/strings.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const LINKS = skills.reduce((n, s) => n + (s.prerequisites || []).length, 0);
const touch = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function checkLayout(L, tag) {
  const ids = L.nodes.map((n) => n.id);
  ok(ids.length === skills.length && new Set(ids).size === skills.length && skills.every((s) => L.byId[s.id]), `${tag}: every skill exactly once (${ids.length})`);
  ok(L.edges.length === LINKS, `${tag}: ${LINKS} lines (${L.edges.length})`);
  const want = skills.flatMap((s) => (s.prerequisites || []).map((p) => p + '>' + s.id)).sort().join();
  ok(L.edges.map((e) => e.from + '>' + e.to).sort().join() === want, `${tag}: every prerequisite line, once, from the skill needed to the skill that needs it`);
  L.edges.forEach((e) => {
    const a = L.byId[e.from], b = L.byId[e.to];
    ok(e.y1 > e.y2 && e.y1 === a.y && e.y2 === b.y + b.h && e.x1 === a.x + a.w / 2 && e.x2 === b.x + b.w / 2, `${tag}: line ${e.from} > ${e.to} goes up from top to bottom`);
    ok(e.cross === (a.unit !== b.unit), `${tag}: line ${e.from} > ${e.to} marked across branches only when it is`);
    ok(/^M[\d. -]+C[\d. -]+$/.test(e.d), `${tag}: line ${e.from} > ${e.to} is a plain path`);
  });
  for (let i = 0; i < L.nodes.length; i++) for (let j = i + 1; j < L.nodes.length; j++) {
    if (touch(L.nodes[i], L.nodes[j])) ok(false, `${tag}: ${L.nodes[i].id} and ${L.nodes[j].id} overlap`);
  }
  checks++;
  L.nodes.forEach((n) => {
    ok(n.x >= 0 && n.y >= 0 && n.x + n.w <= L.width && n.y + n.h <= L.height, `${tag}: ${n.id} inside the canvas`);
    const s = skills.find((k) => k.id === n.id);
    ok(n.root === (s.unit === 'foundations') && n.unit === s.unit, `${tag}: ${n.id} root only if a foundation`);
    ok(n.bonus === /\[enrichment\]$/.test(s.name) && !/\[enrichment\]/.test(n.name), `${tag}: ${n.id} bonus only if enrichment, name without the tag`);
    const area = n.root ? L.band : L.branches.find((b) => b.unit === n.unit);
    ok(area && n.x >= area.x && n.x + n.w <= area.x + area.w && n.y >= area.y && n.y + n.h <= area.y + area.h, `${tag}: ${n.id} inside its ${n.root ? 'band' : 'branch'}`);
  });
  ok(L.branches.length === new Set(skills.map((s) => s.unit)).size - 1 && L.branches.every((b) => b.unit !== 'foundations'), `${tag}: one branch per unit, foundations as the band`);
  // reading order: roots first, then branch by branch, bottom to top
  const firstBranch = ids.findIndex((id) => !L.byId[id].root);
  ok(L.nodes.slice(0, firstBranch).every((n) => n.root) && L.nodes.slice(firstBranch).every((n) => !n.root), `${tag}: roots first in reading order`);
  ok(L.nodes.every((n, i) => n.index === i), `${tag}: index matches reading order`);
  for (let i = firstBranch + 1; i < L.nodes.length; i++) {
    const a = L.nodes[i - 1], b = L.nodes[i];
    if (a.col === b.col) ok(b.y < a.y || (b.y === a.y && b.x > a.x), `${tag}: ${b.id} after ${a.id} in reading order`);
    else ok(b.col > a.col, `${tag}: branch order at ${b.id}`);
  }
}

// ------------------------------------------------------------------ 1. the layout
const L = TR.layout(skills);
checkLayout(L, 'layout');
ok(L.nodes.filter((n) => n.bonus).map((n) => n.id).sort().join() === 'lin-ineq-compound,quad-factor-a-not-1', 'the two bonus skills');
ok(L.branches.map((b) => b.unit).join() === CFG.branches.join(), 'branches in the config\'s order');
const shuffled = skills.slice().reverse();
ok(JSON.stringify(TR.layout(shuffled).nodes) === JSON.stringify(L.nodes), 'the same tree for the map in another order');
const L3 = TR.layout(skills, { config: { layout: { slots: 3, nodeW: 150 } } });
checkLayout(L3, 'slots 3');
ok(L3.nodes[0].w === 150 && L3.height < L.height, 'config override: 3 per row, narrower boxes, a shorter tree');
ok(CFG.layout.slots === 2, 'the override did not change the config');

// ------------------------------------------------------------------ 2. keyboard
function reach(from) {
  const seen = new Set([from]), q = [from];
  while (q.length) {
    const id = q.shift();
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach((k) => { const n = TR.move(L, id, k); if (n && !seen.has(n)) { seen.add(n); q.push(n); } });
  }
  return seen.size;
}
let unreached = 0;
L.nodes.forEach((n) => { if (reach(n.id) !== skills.length) unreached++; });
ok(unreached === 0, `from every skill the arrow keys reach every other (${unreached} can't)`);
ok(TR.move(L, L.nodes[40].id, 'Home') === L.nodes[0].id && TR.move(L, L.nodes[0].id, 'End') === L.nodes[L.nodes.length - 1].id, 'Home and End');
ok(TR.move(L, L.nodes[0].id, 'a') === null && TR.move(L, 'no-such', 'ArrowUp') === null, 'other keys and unknown ids: null');
L.nodes.forEach((n) => {
  const up = TR.move(L, n.id, 'ArrowUp'), down = TR.move(L, n.id, 'ArrowDown');
  if (up) ok(L.byId[up].y < n.y, `ArrowUp from ${n.id} goes up`);
  if (down) ok(L.byId[down].y > n.y, `ArrowDown from ${n.id} goes down`);
});

// ------------------------------------------------------------------ 3. draw() with a small stand-in for the DOM
function fakeDoc() {
  function node(ns, tag) {
    return { ns, tag, attrs: {}, children: [], textContent: '',
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
      appendChild(c) { this.children.push(c); return c; } };
  }
  return { createElementNS: node, createTextNode: (t) => ({ tag: '#text', textContent: t, children: [] }) };
}
const all = (n, out) => { out = out || []; out.push(n); (n.children || []).forEach((c) => all(c, out)); return out; };
const canvas = TR.draw(L, fakeDoc(), { label: (n) => n.name + '. ' + n.unit + '.', branchName: (u) => 'B:' + u, groupLabel: 'Skills', selected: 'lin-distribute', meta: (n) => n.id });
const els = all(canvas);
const buttons = els.filter((e) => e.tag === 'button');
ok(buttons.length === skills.length && new Set(buttons.map((b) => b.attrs['data-id'])).size === skills.length, 'draw: one button per skill');
ok(buttons.every((b) => b.attrs.type === 'button' && b.attrs['aria-label'].length > 3), 'draw: every button has a label');
ok(buttons.filter((b) => b.attrs.tabindex === '0').map((b) => b.attrs['data-id']).join() === 'lin-distribute', 'draw: one Tab stop, the selected skill');
const paths = els.filter((e) => e.tag === 'path');
ok(paths.length === LINKS && paths.every((p) => p.attrs['data-from'] && p.attrs['data-to'] && p.attrs.d), 'draw: one path per line, with its two skills');
ok(els.filter((e) => e.tag === 'svg').every((s) => s.attrs['aria-hidden'] === 'true'), 'draw: the lines are hidden from screen readers (the labels and details say it)');
ok(els.filter((e) => /tree-branch-name/.test(e.attrs && e.attrs.class)).length === L.branches.length + 1, 'draw: a name for each branch and the roots');
ok(els.filter((e) => /tree-node__meta/.test(e.attrs && e.attrs.class)).length === skills.length, 'draw: the review line when asked');
ok(els.filter((e) => /tree-node__badge/.test(e.attrs && e.attrs.class)).length === 2, 'draw: two bonus badges');
ok(all(TR.draw(L, fakeDoc(), {})).filter((e) => e.tag === 'button' && e.attrs.tabindex === '0').length === 1, 'draw: one Tab stop with nothing selected');

// ------------------------------------------------------------------ 4. words and code
const units = [...new Set(skills.map((s) => s.unit))];
units.forEach((u) => ok(T.en['branch-' + u] && T.es['branch-' + u], `branch name for ${u} in English and Spanish`));
['tree.js', 'tree-config.js'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`|\bclass\b\s+\w/.test(src), `${f} is plain ES5`);
  ok(!/innerHTML|localStorage|fetch\(|Date\.now|new Date/.test(src), `${f}: no innerHTML, storage, network or clock`);
});

fails.forEach((f) => console.log('FAIL tree: ' + f));
console.log(`Skill tree: ${skills.length} skills, ${LINKS} lines, ${L.width} × ${L.height} px; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
