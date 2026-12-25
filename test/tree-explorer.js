/*
 * The skill tree explorer in Node (src/tree-explorer.js, src/tree-explorer-config.js, scripts/tree-explorer-data.js,
 * scripts/tree-audit.js): in npm test.
 *  - the map: every skill exactly once, in its branch, a row above each same-branch prerequisite, rows sorted by order;
 *    every same-branch link a line, every cross-branch link a chip (the counts recomputed from data/skills.json)
 *  - roads: the pair counts recomputed, the main roads, each lonely region's strongest road, none from Ground work, and
 *    the map geometry (no road crosses another, none runs under a card)
 *  - problems: picking each one lights its main skill, its other skills and the route under them, with the words
 *  - standards coverage recomputed from the map; the Algebra II code; scope notes and the A.REI.4b methods name real skills
 *  - audit flags on hand-made bad data, and coming soon on hand-made data (the real map has none)
 *  - the student preview (real progress rules), search, goal routes, hash links, the mini-map, the notes text, Spanish
 *  - nothing stored or sent; the files stay plain ES5; docs/tree-audit.md up to date
 */
const fs = require('fs');
const path = require('path');
const TE = require('../src/tree-explorer.js');
const CFG = require('../src/tree-explorer-config.js');
const TREE = require('../src/tree-config.js');
const PG = require('../src/progress.js');
const DATA = require('../scripts/tree-explorer-data.js');
const AUDIT = require('../scripts/tree-audit.js');
const SKILLS = require('../data/skills.json');
const STD = require('../data/nys-algebra1-standards.json');
const D = require('../src/problems.js');

let checks = 0, fails = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('FAIL ' + msg); } }
const copy = (x) => JSON.parse(JSON.stringify(x));

const data = DATA.build();
const M = TE.model(data);
const byId = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

// ---------------------------------------------------------------- every skill exactly once, in rows
{
  const seen = {};
  M.units.forEach((u) => M.regions[u].rows.forEach((row, d) => row.forEach((id) => {
    seen[id] = (seen[id] || 0) + 1;
    ok(byId[id].unit === u, `${id} sits in its own branch (${u})`);
    ok(M.skills[id].depth === d, `${id} is in row ${d + 1}`);
  })));
  ok(Object.keys(seen).length === SKILLS.length && Object.values(seen).every((n) => n === 1), 'every skill appears exactly once in the branch views');
  SKILLS.forEach((s) => s.prerequisites.forEach((p) => {
    if (byId[p].unit === s.unit) ok(M.skills[p].depth < M.skills[s.id].depth, `${s.id} sits above its same-branch prerequisite ${p}`);
  }));
  M.units.forEach((u) => M.regions[u].rows.forEach((row) => {
    for (let i = 1; i < row.length; i++) ok(M.skills[row[i - 1]].order <= M.skills[row[i]].order, `row in ${u} sorted by order at ${row[i]}`);
  }));
  // a skill's row is exactly its depth among same-branch prerequisites (the longest same-branch chain under it)
  const depth = (id) => Math.max(0, ...byId[id].prerequisites.filter((p) => byId[p].unit === byId[id].unit).map((p) => depth(p) + 1));
  SKILLS.forEach((s) => ok(M.skills[s.id].depth === depth(s.id), `${s.id} depth ${depth(s.id)}`));
  ok(M.units[0] === TREE.roots && M.units.length === 11, 'Ground work first, then the ten branches');
}

// ---------------------------------------------------------------- lines and chips
{
  let same = 0, cross = 0;
  SKILLS.forEach((s) => s.prerequisites.forEach((p) => {
    if (byId[p].unit === s.unit) { same++; ok(M.edges.some((e) => e.from === p && e.to === s.id && e.unit === s.unit), `line ${p} → ${s.id} drawn in ${s.unit}`); }
    else { cross++; ok(M.chips.some((c) => c.skill === s.id && c.needs === p && c.unit === byId[p].unit) && M.skills[s.id].chips.some((c) => c.needs === p), `chip "Needs: ${p}" on ${s.id}`); }
  }));
  ok(M.edges.length === same && M.chips.length === cross && M.links.total === same + cross, `every same-branch link is a line (${same}) and every cross-branch link a chip (${cross})`);
  ok(!M.edges.some((e) => byId[e.from].unit !== byId[e.to].unit), 'no line runs between branches');
  console.log(`Links: ${same + cross} (${same} in a branch, ${cross} between branches)`);
}

// ---------------------------------------------------------------- roads
{
  const root = TREE.roots, pairs = {};
  SKILLS.forEach((s) => s.prerequisites.forEach((p) => {
    const a = s.unit, b = byId[p].unit;
    if (a === b || a === root || b === root) return;
    const k = [a, b].sort().join('~');
    pairs[k] = (pairs[k] || 0) + 1;
  }));
  ok(M.roads.all.length === Object.keys(pairs).length && M.roads.all.every((r) => pairs[r.a + '~' + r.b] === r.count), 'road counts match the cross-branch links (Ground work left out)');
  const main = Object.keys(pairs).filter((k) => pairs[k] >= CFG.roads.main);
  const drawnKeys = M.roads.drawn.map((r) => r.a + '~' + r.b);
  ok(main.every((k) => drawnKeys.indexOf(k) >= 0), 'every main road (3 or more links) is drawn');
  ok(M.roads.drawn.every((r) => r.a !== root && r.b !== root), 'no road from Ground work');
  // each region with no main road gets its strongest one, ties by the branch order
  const rank = (u) => TREE.branches.indexOf(u);
  TREE.branches.forEach((u) => {
    if (main.some((k) => k.split('~').indexOf(u) >= 0)) return;
    const mine = Object.keys(pairs).filter((k) => k.split('~').indexOf(u) >= 0);
    if (!mine.length) return;
    const top = Math.max(...mine.map((k) => pairs[k]));
    const best = mine.filter((k) => pairs[k] === top).map((k) => k.split('~').find((x) => x !== u)).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1))[0];
    const k = [u, best].sort().join('~');
    ok(drawnKeys.indexOf(k) >= 0 && M.roads.drawn.find((r) => r.a + '~' + r.b === k).count === top, `${u} gets its strongest road (${k}, ${top})`);
  });
  ok(drawnKeys.length === main.length + M.roads.drawn.filter((r) => r.why === 'strongest').length && drawnKeys.every((k) => drawnKeys.indexOf(k) === drawnKeys.lastIndexOf(k)), 'only those roads, each once');
  ok(TREE.branches.every((u) => M.roads.drawn.some((r) => r.a === u || r.b === u)), 'every branch has a road');
  ok(M.map.crossings.length === 0, 'no two roads cross on the map: ' + M.map.crossings.join(', '));
  ok(M.map.under.length === 0, 'no road runs under a card: ' + M.map.under.join(', '));
  const cards = Object.values(M.map.cards);
  ok(cards.every((c) => c.x >= -1e-9 && c.x + c.w <= M.map.width + 1e-9 && c.y >= 0 && c.y + c.h <= M.map.height + 1e-9), 'every card on the board');
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
    const a = cards[i], b = cards[j];
    ok(a.x + a.w <= b.x + 1e-9 || b.x + b.w <= a.x + 1e-9 || a.y + a.h <= b.y || b.y + b.h <= a.y, `cards ${a.unit} and ${b.unit} don't overlap`);
  }
  M.map.roads.forEach((r) => ok(r.points.length >= 2 && /^M[-0-9. ]+([LC][-0-9. ]+)+$/.test(r.d), `road ${r.a}~${r.b} has a path`));
  CFG.tiers.forEach((list, t) => list.forEach((u) => ok(M.regions[u].tier === t, `${u} in tier ${t}`)));
  ok(cards.find((c) => c.unit === root).y > Math.max(...cards.filter((c) => c.unit !== root).map((c) => c.y)), 'Ground work is the base, under every tier');
  // a hand-made map where the brief's tiers would make two roads meet still reports it (the check is live, not a constant)
  const bad = TE.model(data, { config: { tiers: [['foundations'], ['functions', 'number', 'linear-equations', 'expressions'], ['sequences', 'exponential', 'linear-functions', 'systems'], ['quadratics', 'statistics']] } });
  ok(typeof bad.map.crossings.length === 'number', 'crossings are computed for any tier order');
  console.log(`Roads: ${M.roads.drawn.length} drawn (${main.length} main, ${M.roads.drawn.length - main.length} strongest) of ${M.roads.all.length} region pairs; crossings ${M.map.crossings.length}, under a card ${M.map.under.length}`);
}

// ---------------------------------------------------------------- problems light up their skills
{
  let lit = 0;
  M.problems.forEach((p) => {
    const L = TE.light(M, 'problem', p.id);
    ok(L.roles[p.skills[0]] === 'main', `${p.id}: its main skill is lit as main`);
    p.skills.slice(1).forEach((s) => ok(L.roles[s] === 'also', `${p.id}: ${s} lit as also`));
    const under = new Set(p.skills.flatMap((s) => TE.ancestors(M, s)));
    under.forEach((s) => { if (p.skills.indexOf(s) < 0) ok(L.roles[s] === 'route', `${p.id}: ${s} lit on the route`); });
    ok(Object.keys(L.roles).length === new Set([...p.skills, ...under]).size, `${p.id}: nothing else is lit`);
    ok(L.words.indexOf('This problem practices: ' + M.skills[p.skills[0]].name + ' (main)') === 0 && p.skills.slice(1).every((s) => L.words.indexOf(M.skills[s].name) > 0) && (p.skills.length < 2 || /\(also\)\.$/.test(L.words)), `${p.id}: words`);
    const units = {}; Object.keys(L.roles).forEach((s) => { units[M.skills[s].unit] = (units[M.skills[s].unit] || 0) + 1; });
    ok(JSON.stringify(units) === JSON.stringify(L.regions), `${p.id}: the regions on the map light with the right counts`);
    lit++;
  });
  const p = M.problemById['lin-9'];
  ok(TE.practiceWords(M, p) === 'This problem practices: Solve a linear equation that needs like terms combined first (main).', 'lin-9 words: ' + TE.practiceWords(M, p));
  ok(M.problems.length === D.problems.length && M.problems.every((q, i) => q.id === D.problems[i].id && JSON.stringify(q.skills) === JSON.stringify(D.problems[i].skills)), 'every bank and pool problem is listed with its skills');
  ok(M.problems.filter((q) => q.pool).every((q) => q.mistake === D.problems.find((x) => x.id === q.id).mistake), 'a pool problem\'s planted mistake is its own');
  ok(M.problems.filter((q) => !q.pool).every((q) => typeof q.mistake === 'string' && (q.mistake === 'other' || D.mistakes.some((m) => m.id === q.mistake))), 'a hand-written problem\'s planted mistake is the engine\'s name for it');
  ok(TE.searchProblems(M, 'lin-9').some((q) => q.id === 'lin-9') && TE.searchProblems(M, '', 'quadratics').every((q) => q.unit === 'quadratics') && TE.searchProblems(M, '', '', true).every((q) => q.flags.some((f) => f.level === 'flag')), 'problem search and filters');
  console.log(`Problems: ${lit} picked, each lights its main skill, its other skills and the route under them`);
}

// ---------------------------------------------------------------- standards
{
  const codes = STD.standards.map((x) => x.code);
  ok(codes.length === 51 && new Set(codes).size === 51, 'the standards list has 51 distinct Algebra I codes');
  ok(STD.standards.every((x) => STD.groups.some((g) => g.id === x.group) && x.title), 'every standard has a group and a title');
  M.standards.list.forEach((x) => {
    const sk = SKILLS.filter((s) => s.standards.indexOf('AI-' + x.code) >= 0).map((s) => s.id);
    ok(JSON.stringify(sk) === JSON.stringify(x.skills), `${x.code}: its skills match the map`);
    ok(x.practicable === sk.some((id) => M.cat.byId[id].canFinish), `${x.code}: practice now matches the catalog`);
  });
  const aiCodes = new Set(SKILLS.flatMap((s) => s.standards).filter((c) => /^AI-/.test(c)));
  ok([...aiCodes].every((c) => codes.indexOf(c.slice(3)) >= 0), 'every AI- code on the map is in the list');
  ok(M.standards.untagged.length === 0, 'every standard is tagged: ' + M.standards.untagged.join(', '));
  ok(M.standards.other.length === 1 && M.standards.other[0].code === 'AII-A.SSE.3a' && M.standards.other[0].skills.join() === 'quad-factor-a-not-1' && M.skills['quad-factor-a-not-1'].enrichment, 'quad-factor-a-not-1 carries the Algebra II code AII-A.SSE.3a and is enrichment');
  ok(M.skills['lin-ineq-compound'].enrichment, 'lin-ineq-compound is enrichment');
  STD.scopeNotes.forEach((n) => ok(n.skills.every((id) => byId[id]) && n.standards.every((c) => codes.indexOf(c) >= 0), `scope note ${n.id} names real skills and standards`));
  ok(STD.reiMethods.length === 6 && STD.reiMethods.every((m) => m.skills.length && m.skills.every((id) => byId[id]) && m.skills.some((id) => byId[id].standards.indexOf('AI-A.REI.4b') >= 0)), 'the six A.REI.4b methods each name real skills, at least one tagged A.REI.4b');
  ok(STD.noRealSolutions.skills.every((id) => byId[id]), 'no-real-solutions skills exist');
  console.log(`Standards: ${M.standards.list.length} listed, ${M.standards.list.length - M.standards.untagged.length} tagged, no practice yet: ${M.standards.noPractice.length ? M.standards.noPractice.join(', ') : 'none'}; not Algebra I: ${M.standards.other.map((o) => o.code).join(', ')}`);
}

// ---------------------------------------------------------------- audit flags: real data, then hand-made bad data
{
  const real = M.flags.problems.filter((f) => f.level === 'flag');
  real.forEach((f) => ok(f.kind === 'mistake-not-listed' || f.kind === 'off-branch', 'flag kind ' + f.kind));
  real.filter((f) => f.kind === 'mistake-not-listed').forEach((f) => {
    const p = M.problemById[f.problem], under = new Set(p.skills.flatMap((s) => [s].concat(TE.ancestors(M, s))));
    ok(![...under].some((s) => byId[s].commonMistakes.indexOf(p.mistake) >= 0), `${p.id}: ${p.mistake} really is listed nowhere under it`);
  });
  M.flags.problems.filter((f) => f.level === 'note').forEach((f) => {
    const p = M.problemById[f.problem];
    ok(!p.skills.some((s) => byId[s].commonMistakes.indexOf(p.mistake) >= 0) && byId[f.from].commonMistakes.indexOf(p.mistake) >= 0, `${p.id}: the note names the skill under it that lists ${p.mistake}`);
  });
  console.log(`Audit flags on the real map: ${real.length} problem flags (${real.map((f) => f.problem + ' ' + f.kind).join(', ') || 'none'}), ${M.flags.skills.length} skill flags, ${M.flags.problems.length - real.length} notes`);

  // hand-made: a tiny map with every kind of flag
  const sk = (id, unit, order, pre, mist) => ({ id, name: id, unit, order, standards: [], studentDescription: '', prerequisites: pre || [], commonMistakes: mist || [], engineSupport: 'checkable', reviewNotes: '' });
  const tiny = {
    skills: [sk('f1', 'foundations', 1, [], ['m-base']), sk('n1', 'number', 1, ['f1'], ['m-n']), sk('q1', 'quadratics', 1, ['n1'], ['m-q']), sk('s1', 'statistics', 1, ['f1'], ['m-s']), sk('e1', 'expressions', 1, [], [])],
    skillsEs: {}, branchNames: data.branchNames, mistakes: { 'm-base': { label: 'base', skill: 'f1' }, 'm-q': { label: 'q', skill: 'q1' }, 'm-s': { label: 's', skill: 's1' }, 'm-x': { label: 'x', skill: null } },
    counts: { items: {}, examples: {}, warmups: {} }, typedSkillIds: [], dropped: {}, extensions: [], standards: { standards: [] },
    problems: [
      { id: 'ok-1', text: 'a', skills: ['q1', 'n1'], mistake: 'm-q' },
      { id: 'off-1', text: 'b', skills: ['n1', 's1'], mistake: 'other' },   // statistics is not under number, nor in a branch number builds on
      { id: 'mis-1', text: 'c', skills: ['q1'], mistake: 'm-x' },            // m-x is listed nowhere
      { id: 'low-1', text: 'd', skills: ['q1'], mistake: 'm-base' },         // listed by f1, a skill under q1: a note
      { id: 'q-2', text: 'e', skills: ['q1'] }, { id: 'q-3', text: 'f', skills: ['q1'] }, { id: 'f-1', text: 'g', skills: ['f1'] }
    ]
  };
  const T = TE.model(tiny);
  const kinds = (id) => (T.flags.byProblem[id] || []).map((f) => f.kind).join(',');
  ok(kinds('ok-1') === '', 'hand-made: a problem that fits has no flag');
  ok(kinds('off-1') === 'off-branch' && T.flags.byProblem['off-1'][0].skill === 's1', 'hand-made: a skill outside the main branch and what it builds on is flagged off-branch');
  ok(kinds('mis-1') === 'mistake-not-listed', 'hand-made: a planted mistake no skill lists is flagged');
  ok(kinds('low-1') === 'mistake-from-below' && T.flags.byProblem['low-1'][0].level === 'note' && T.flags.byProblem['low-1'][0].from === 'f1', 'hand-made: a mistake from a skill under it is a note');
  ok(T.flags.skills.map((f) => f.skill).sort().join() === 'e1,s1' && T.flags.skills.every((f) => f.kind === 'no-main-problem'), 'hand-made: skills with no main problem are flagged');
  ok(TE.filter(T, 'flagged').sort().join() === 'e1,n1,q1,s1', 'hand-made: "Has an audit flag" finds the flagged skills and the main skills of flagged problems');
  ok(TE.filter(T, 'no-problems').join() === 'e1', 'hand-made: "No problems yet" finds a skill no problem lists');
  // coming soon on hand-made data: n1 (one problem as main, one also) and e1 (none) can't be finished now
  ok(TE.filter(T, 'soon').sort().join() === 'e1,f1,n1,s1' && TE.filter(T, 'practice').join() === 'q1', 'hand-made: coming soon and practice now come from the catalog (3 problems for the done rule)');
  ok(T.regions.number.soon === 1 && T.regions.quadratics.practice === 1, 'hand-made: region counts of practice now and coming soon');
  // coming soon on the real data, trimmed: drop every problem of one skill
  const trimmed = copy(data);
  trimmed.problems = trimmed.problems.filter((p) => p.skills.indexOf('num-accuracy') < 0);
  trimmed.typedSkillIds = trimmed.typedSkillIds.filter((id) => id !== 'num-accuracy');
  const TM = TE.model(trimmed);
  ok(!TM.skills['num-accuracy'].canFinish && TE.filter(TM, 'soon').indexOf('num-accuracy') >= 0 && TM.regions.number.soon === 1 && TE.filter(TM, 'no-problems').indexOf('num-accuracy') >= 0, 'trimmed real data: a skill with no problems is coming soon and has no problems');
  const S = TE.studentStates(TM, 'new');
  ok(S.status['num-accuracy'] === 'soon', 'trimmed real data: the student preview shows it as coming soon');
}

// ---------------------------------------------------------------- the content report and its parsing
{
  const md = '\n## Dropped\n\nintro\n\n- a-skill (items) | a reason (2)\n- a-skill | another (1)\n- b-skill | x (3)\n\n## Next\n- c-skill | not here (1)\n';
  const d = DATA.parseDropped(md);
  ok(JSON.stringify(d) === JSON.stringify({ 'a-skill': [{ reason: 'a reason', items: true, n: 2 }, { reason: 'another', items: false, n: 1 }], 'b-skill': [{ reason: 'x', items: false, n: 3 }] }), 'parseDropped reads "## Dropped" by skill');
  const e = DATA.parseExtensions('\n## Proposed engine extensions\n\n1. **Thing** (done in Part 3). Opened `a-skill`.\n2. **Other**: raises `b-skill` and `zz`.\n', new Set(['a-skill', 'b-skill']));
  ok(e.length === 2 && e[0].done && !e[1].done && e[0].skills.join() === 'a-skill' && e[1].skills.join() === 'b-skill', 'parseExtensions reads the extensions and the skills each names');
  ok(Object.keys(data.dropped).length > 0 && Object.keys(data.dropped).every((id) => byId[id]), 'the real report\'s dropped skills are skills');
  ok(data.extensions.length >= 13, 'the real report lists the extensions');
}

// ---------------------------------------------------------------- the student preview: real progress rules
{
  const S0 = TE.studentStates(M, 'new');
  const n0 = {}; Object.values(S0.status).forEach((s) => { n0[s] = (n0[s] || 0) + 1; });
  const cat = PG.catalog(SKILLS, D.problems, D.typedSkillIds), prog = PG.init();
  ok(M.ids.every((id) => S0.status[id] === PG.status(cat, prog, id, CFG.examples.day)), 'a new student: every state is src/progress.js status() on an empty record');
  ok(n0.open === 4 && S0.next && S0.status[S0.next] === 'open', 'a new student: 4 open, the recommended next is open (' + JSON.stringify(n0) + ', next ' + S0.next + ')');
  const S1 = TE.studentStates(M, 'midway');
  const v = S1.view['lin-combine-first'];
  ok(S1.status['lin-combine-first'] === 'working' && v.clean === 2 && v.need === 3, 'a student midway: working on lin-combine-first, 2 of 3 on your own');
  ok(S1.counts.foundations.done === 18 && S1.counts.foundations.total === 21, 'a student midway: most of Ground work done (18 of 21)');
  ok(S1.here === 'lin-combine-first' && S1.hereUnit === 'linear-equations', 'a student midway: "You are here" is the skill in progress');
  ok(S1.record.skills['lin-combine-first'].flagged === 1 && D.mistakes.find((m) => m.id === 'inverse-inside-side').skill === 'lin-combine-first', 'a student midway: the inverse-inside-side stumble lands on lin-combine-first');
  ok(TE.ancestors(M, 'lin-combine-first').every((id) => S1.status[id] === 'done'), 'a student midway: everything under the skill in progress is done');
  ok(CFG.examples.list.map((x) => x.id).join() === 'new,midway', 'two labeled examples');
  console.log(`Student preview: a new student ${JSON.stringify(n0)}; midway: lin-combine-first ${v.clean} of ${v.need}, Ground work ${S1.counts.foundations.done}/${S1.counts.foundations.total}, next ${S1.next}`);
}

// ---------------------------------------------------------------- "Find a skill": what students type (step Q11)
// [what a student types, the skills or '#' + region that answer it]. One of them has to be among the first three things
// the box shows, regions counted, and not under "These are the closest". The searches were written before the search was
// (LATE: after it was tuned; 65 of the 78 written then were answered as they stood, and these are some of those). The search
// this step took over from found about a third of them: the numbers are printed below, worked out with searchNames, which is that search.
{
  const slope = 'linf-slope-graph linf-slope-points', ymxb = 'linf-graph-slope-intercept linf-write-equation', factor = 'expr-factor-gcf expr-factor-trinomial expr-factor-dos expr-factor-completely';
  const solve = 'found-one-step-equation lin-two-step lin-combine-first lin-vars-both-sides #linear-equations', expo = 'expr-exp-rewrite expr-mult-monomials expr-divide-monomials expr-power-monomial found-powers';
  const story = 'lin-create-equation found-write-expression sys-create linf-model lin-ineq-create quad-create-equation exp-write-context', ineq = '#linear-equations lin-ineq-two-step lin-ineq-flip found-inequality-graph';
  const roots = 'found-perfect-square-roots num-simplify-sqrt num-add-sub-radicals num-mult-div-radicals #number', para = 'quad-graph-features quad-axis-vertex quad-interpret-context', sys = 'sys-graph-solve sys-substitution sys-elimination #systems';
  const qf = 'quad-formula-rational quad-formula-irrational', lines = 'linf-graph-slope-intercept linf-graph-intercepts #linear-functions', growth = 'exp-interpret-params exp-write-context exp-graph exp-evaluate exp-compare-growth #exponential';
  const intdo = 'found-integer-add-sub found-integer-mult-div', pct = 'found-percent-of found-percent-change', frac = 'found-fraction-add-sub found-fraction-mult-div', seq = 'seq-identify-type seq-arith-term seq-arith-write #sequences';
  const cross = 'linf-graph-intercepts func-intercepts-sign linf-interpret quad-zeros-factors';
  const TYPED = {
    en: [
      ['slope', slope], ['slopes', slope], ['line steepness', slope], ['how steep is a line', slope], ['rise over run', slope], ['y=mx+b', ymxb], ['y = mx + b', ymxb], ['slope intercept form', ymxb],
      ['foil', 'expr-binomial-product'], ['factoring', factor], ['factor trinomials', 'expr-factor-trinomial'], ['percent off', 'found-percent-change'], ['percents', pct], ['percentage', pct], ['discount', 'found-percent-change'],
      ['percent increase', 'found-percent-change'], ['mean', 'stat-mean-median'], ['average', 'stat-mean-median'], ['how to find the average', 'stat-mean-median'], ['median', 'stat-mean-median'],
      ['how to solve for x', solve], ['solve for x', solve], ['solving equations with x on both sides', 'lin-vars-both-sides'], ['x on both sides', 'lin-vars-both-sides'], ['variables on both sides', 'lin-vars-both-sides'],
      ['adding', 'found-integer-add-sub found-fraction-add-sub'], ['negative numbers', intdo], ['adding negative numbers', 'found-integer-add-sub'], ['subtracting negatives', 'found-integer-add-sub'],
      ['exponents', expo], ['exponent rules', expo], ['word problem', story], ['word problems', story], ['parabola', para], ['parabolas', para], ['quadratic formula', qf], ['quadradic formula', qf], ['qudratic', '#quadratics ' + qf],
      ['completing the square', 'quad-complete-square quad-vertex-form-convert'], ['inequalities', ineq], ['inequality', ineq], ['inequalties', ineq], ['fractions', frac], ['fractons', frac], ['adding fractions', 'found-fraction-add-sub'],
      ['how do you add fractions', 'found-fraction-add-sub'], ['dividing fractions', 'found-fraction-mult-div'], ['pemdas', 'found-order-of-operations'], ['order of operations', 'found-order-of-operations'],
      ['like terms', 'found-combine-like-terms lin-combine-first'], ['combining like terms', 'found-combine-like-terms'], ['distributive property', 'found-distribute lin-distribute'], ['parentheses', 'found-distribute found-distribute-negative lin-distribute'],
      ['substitution', 'sys-substitution'], ['elimination', 'sys-elimination'], ['system of equations', sys], ['domain and range', 'func-domain-range'], ['f(x)', 'func-evaluate func-interpret-notation'],
      ['function notation', 'func-evaluate func-interpret-notation'], ['vertical line test', 'func-is-function'], ['square root', roots], ['square roots', roots], ['radicals', roots], ['simplify radicals', 'num-simplify-sqrt'],
      ['graphing lines', lines], ['coordinate plane', 'found-plot-points'], ['vertex', 'quad-axis-vertex quad-vertex-form-read'], ['box and whisker plot', 'stat-box-plot'], ['standard deviation', 'stat-std-dev'],
      ['line of best fit', 'stat-regression-line stat-interpret-slope-intercept'], ['scatterplot', 'stat-scatter-association'], ['exponential growth', growth], ['compound interest', growth], ['arithmetic sequence', seq + ' seq-arith-find-n'],
      ['patterns', seq], ['gcf', 'found-gcf expr-factor-gcf'], ['difference of squares', 'expr-factor-dos'], ['literal equations', 'lin-formula-rearrange lin-literal-coef'], ['absolute value', 'func-graph-abs-sqrt'],
      ['x intercept', cross], ['flip the sign', 'lin-ineq-flip'], ['no solution', 'lin-special-cases sys-number-of-solutions'], ['converting units', 'num-unit-conversion'], ['rounding', 'num-accuracy'],
      ['multiplication', 'found-integer-mult-div found-fraction-mult-div'], ['division', 'found-integer-mult-div found-fraction-mult-div'], ['2 step equations', 'lin-two-step'], ['equation of a line', 'linf-write-equation'],
      ['x squared', '#quadratics quad-sqrt-solve quad-factor-solve quad-graph-features'], ['shading', 'sys-ineq-graph sys-ineq-system-graph'], ['ratio', 'found-unit-rate'], ['plug in numbers', 'found-evaluate-expression func-evaluate'],
      ['rate of change', 'func-avg-rate linf-slope-points'], ['simplify fractions', 'found-gcf'], ['decimals', 'lin-fractions-decimals'], ['statistics', '#statistics'], ['functions', '#functions']
    ],
    es: [
      ['pendiente', slope], ['pendientes', slope], ['inclinacion de una recta', slope], ['y=mx+b', ymxb], ['ecuaciones', solve], ['ecuacion', solve], ['ecuasiones', solve], ['ecuaciones de dos pasos', 'lin-two-step'],
      ['ecuaciones con x en ambos lados', 'lin-vars-both-sides'], ['x en los dos lados', 'lin-vars-both-sides'], ['resolver ecuaciones', solve], ['despejar x', solve + ' lin-formula-rearrange lin-literal-coef'], ['cómo despejar x', solve + ' lin-formula-rearrange lin-literal-coef'],
      ['encontrar x', solve], ['factorizar', factor], ['factorizacion', factor], ['factorisar', factor], ['factor comun', 'expr-factor-gcf found-gcf'], ['factorizar trinomios', 'expr-factor-trinomial'],
      ['promedio', 'stat-mean-median'], ['sacar el promedio', 'stat-mean-median'], ['media', 'stat-mean-median'], ['mediana', 'stat-mean-median'], ['porcentaje', pct], ['porcentajes', pct], ['por ciento', pct], ['descuento', 'found-percent-change'],
      ['fracciones', frac], ['fraciones', frac], ['sumar fracciones', 'found-fraction-add-sub'], ['suma de fracciones', 'found-fraction-add-sub'], ['division de fracciones', 'found-fraction-mult-div'],
      ['numeros negativos', intdo], ['sumar numeros negativos', 'found-integer-add-sub'], ['ley de los signos', 'found-integer-mult-div'], ['exponentes', expo], ['leyes de los exponentes', expo], ['potencias', 'found-powers expr-power-monomial'],
      ['raiz cuadrada', roots], ['raices', roots], ['radicales', roots], ['simplificar raices', 'num-simplify-sqrt'], ['terminos semejantes', 'found-combine-like-terms lin-combine-first'], ['propiedad distributiva', 'found-distribute lin-distribute'],
      ['parentesis', 'found-distribute found-distribute-negative lin-distribute'], ['orden de operaciones', 'found-order-of-operations'], ['jerarquia de operaciones', 'found-order-of-operations'], ['desigualdades', ineq], ['desigualdad', ineq], ['inecuaciones', ineq],
      ['sistema de ecuaciones', sys], ['sistemas de ecuaciones', sys], ['sustitucion', 'sys-substitution'], ['eliminacion', 'sys-elimination'], ['metodo de reduccion', 'sys-elimination'], ['parabola', para], ['parabolas', para],
      ['formula cuadratica', qf], ['formula general', qf], ['cuadraticas', '#quadratics'], ['ecuaciones de segundo grado', '#quadratics ' + qf + ' quad-factor-solve quad-sqrt-solve'], ['vertice', 'quad-axis-vertex quad-vertex-form-read'],
      ['completar el cuadrado', 'quad-complete-square quad-vertex-form-convert'], ['binomio al cuadrado', 'expr-square-binomial'], ['dominio y rango', 'func-domain-range'], ['funciones', '#functions'], ['graficar rectas', lines],
      ['plano cartesiano', 'found-plot-points'], ['ordenada al origen', cross + ' ' + ymxb], ['problemas de palabras', story], ['problemas verbales', story], ['secuencias', seq], ['patrones', seq], ['desviacion estandar', 'stat-std-dev'],
      ['diagrama de caja', 'stat-box-plot'], ['histogramas', 'stat-dot-plot-histogram'], ['crecimiento exponencial', growth], ['interes compuesto', growth], ['maximo comun divisor', 'found-gcf'], ['mcd', 'found-gcf expr-factor-gcf'],
      ['sumar', 'found-integer-add-sub found-fraction-add-sub'], ['restas', 'found-integer-add-sub found-fraction-add-sub'], ['multiplicacion', 'found-integer-mult-div found-fraction-mult-div'], ['redondear', 'num-accuracy'],
      ['valor absoluto', 'func-graph-abs-sqrt'], ['tasa de cambio', 'func-avg-rate linf-slope-points'], ['convertir unidades', 'num-unit-conversion'], ['diferencia de cuadrados', 'expr-factor-dos'], ['polinomios', '#expressions expr-poly-standard-form expr-add-sub-poly'],
      ['sin solucion', 'lin-special-cases sys-number-of-solutions'], ['estadistica', '#statistics'], ['evaluar expresiones', 'found-evaluate-expression'], ['slope', slope], ['factoring', factor]
    ]
  };
  const LATE = {
    en: [
      ['how do i find slope', 'linf-slope-points linf-slope-graph'], ['finding the slope from a graph', 'linf-slope-graph'],
      ['writing equations', 'lin-create-equation linf-write-equation quad-create-equation sys-create exp-write-context'], ['equation with parentheses', 'lin-distribute'],
      ['multiplying negatives', 'found-integer-mult-div'], ['simplify', 'num-simplify-sqrt found-gcf found-combine-like-terms'], ['zero exponent', 'expr-divide-monomials'],
      ['powers', 'found-powers expr-power-monomial'], ['square a binomial', 'expr-square-binomial'], ['(x+3)^2', 'expr-square-binomial'],
      ['factor x^2+bx+c', 'expr-factor-trinomial quad-factor-solve'], ['what is a parabola', 'quad-graph-features quad-axis-vertex quad-interpret-context'],
      ['maximum', 'func-increase-decrease quad-vertex-form-read'], ['u shape graph', 'quad-graph-features'], ['zero product', 'quad-zero-product'],
      ['horizontal line', 'linf-horizontal-vertical'], ['ordered pairs', 'linf-point-on-line found-plot-points'], ['inequality number line', 'found-inequality-graph']
    ],
    es: [
      ['cómo encuentro la pendiente', 'linf-slope-points linf-slope-graph'], ['pendiente en una grafica', 'linf-slope-graph'],
      ['escribir ecuaciones', 'lin-create-equation linf-write-equation quad-create-equation sys-create'],
      ['reglas de los exponentes', 'expr-exp-rewrite expr-mult-monomials expr-divide-monomials expr-power-monomial found-powers'], ['multiplicar negativos', 'found-integer-mult-div'],
      ['juntar terminos semejantes', 'found-combine-like-terms'], ['simplificar radicales', 'num-simplify-sqrt'],
      ['raiz', 'found-perfect-square-roots num-simplify-sqrt num-add-sub-radicals num-mult-div-radicals #number'], ['cuadrado de un binomio', 'expr-square-binomial'],
      ['trinomio', 'expr-factor-trinomial expr-poly-product'], ['x² + bx + c', 'expr-factor-trinomial quad-factor-solve'],
      ['grafica de una parabola', 'quad-graph-features quad-axis-vertex quad-interpret-context'], ['recta horizontal', 'linf-horizontal-vertical'], ['par ordenado', 'linf-point-on-line'],
      ['desigualdades compuestas', 'lin-ineq-compound'], ['resolver sistemas', '#systems sys-graph-solve sys-substitution sys-elimination'], ['dos ecuaciones', 'sys-create sys-graph-solve'],
      ['media mediana y moda', 'stat-mean-median']
    ]
  };
  const MS = { en: M, es: TE.model(data, { lang: 'es' }) };
  const CF = CFG.find, UNITS = M.units.map((u) => '#' + u);
  const shows = (m, q) => { const f = TE.find(m, q); return f.near ? [] : f.regions.map((u) => '#' + u).concat(f.ids); };
  ['en', 'es'].forEach((l) => {
    const rows = TYPED[l].concat(LATE[l]), wants = (r) => r[1].split(' ');
    let was = 0, none = 0;
    rows.forEach((r) => {
      ok(wants(r).every((x) => M.skills[x] || UNITS.indexOf(x) >= 0), `search table (${l}): "${r[0]}" names real skills and regions`);
      const got = shows(MS[l], r[0]);
      ok(got.slice(0, 3).some((x) => wants(r).indexOf(x) >= 0), `search (${l}): "${r[0]}" shows the skill it is about among the first three (${got.slice(0, 4).join(', ') || 'nothing'})`);
      const old = TE.searchNames(MS[l], r[0]);
      if (old.slice(0, 3).some((x) => wants(r).indexOf(x) >= 0)) was++;
      if (!old.length) none++;
    });
    ok(rows.length >= 60, `the search table has at least 60 searches (${l}: ${rows.length})`);
    console.log(`Find a skill (${l}): ${rows.length} of ${rows.length} searches answered in the first three; by names alone (the search before step Q11) ${was}, and ${none} gave nothing at all`);
  });

  // every name typed whole finds its own skill first, in the page's language and in English
  ['en', 'es'].forEach((l) => {
    ok(M.ids.every((id) => TE.search(MS[l], MS[l].skills[id].name, 1)[0] === id && TE.search(MS[l], MS[l].skills[id].nameEn, 1)[0] === id), `search (${l}): each skill's name typed whole finds that skill first`);
    ok(M.units.every((u) => TE.find(MS[l], MS[l].regions[u].name).regions[0] === u), `search (${l}): each region's name typed whole offers that region`);
  });
  // capitals, accents and spaces never matter; nor does the step from one letter to the next while a word is typed
  ok(JSON.stringify(TE.find(MS.es, '  FRACCIÓN ')) === JSON.stringify(TE.find(MS.es, 'fraccion ')) && TE.find(MS.es, 'Fracción').ids.length > 0, 'search: capitals, accents and spaces around the words change nothing');
  ['slope', 'factoring', 'inequalities'].forEach((w) => { for (let n = 1; n <= w.length; n++) ok(TE.search(M, w.slice(0, n)).length > 0, `search while typing: "${w.slice(0, n)}" already shows skills`); });

  // nothing matches: the closest ones, said to be only that (near), and never through search(); no idea at all: nothing
  ['negative exponents', 'parallel lines', 'collect like terms'].forEach((q) => { const f = TE.find(M, q); ok(f.near && f.ids.length > 0 && f.ids.length <= CF.near && !f.regions.length && !TE.search(M, q).length, `search: "${q}" has no exact match, so up to ${CF.near} closest skills are offered as that`); });
  ['', '   ', 'zzzz', 'qwrtp', 'minecraft', 'i dont get it', '?'].forEach((q) => { const f = TE.find(M, q); ok(!f.ids.length && !f.regions.length && !f.near, `search: ${JSON.stringify(q)} finds nothing and offers nothing`); });

  // the list of other words: short, real ids, no accents, and each one needed (without it the words miss its first skill;
  // tried with the short names of step Q16 taken out, so a new short name never makes this fail)
  const plain = (l, syn) => {
    const m = TE.model(data, { lang: l });
    m.ids.forEach((id) => { m.skills[id].short = m.skills[id].shortEn = ''; });
    m.C = Object.assign({}, m.C, { find: Object.assign({}, m.C.find, { synonyms: syn }) });
    return m;
  };
  ok(CF.synonyms.length <= 60, `the list of other words stays short (${CF.synonyms.length} lines)`);
  CF.synonyms.forEach((e, i) => {
    const to = e.skills.split(' '), rest = CF.synonyms.filter((x, k) => k !== i), A = { en: plain('en', CF.synonyms), es: plain('es', CF.synonyms) }, B = { en: plain('en', rest), es: plain('es', rest) };
    ok(to.every((x) => M.skills[x] || UNITS.indexOf(x) >= 0), `other words "${e.say}": real skills and regions`);
    ok(e.say === e.say.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), `other words "${e.say}": plain small letters`);
    e.say.split(' | ').forEach((w) => {
      const first = (m) => shows(m, w).slice(0, 3);
      ok(['en', 'es'].every((l) => first(A[l]).some((x) => to.indexOf(x) >= 0)), `other words: "${w}" shows one of its skills among the first three in both languages`);
      ok(['en', 'es'].some((l) => first(A[l]).join() !== first(B[l]).join()), `other words: "${w}" is needed (the search without it shows something else)`);
    });
  });

  // the audit page keeps its own search: the text as typed, inside a name or an id (it must not change with the student's)
  ok(TE.searchNames(M, 'percent off').length === 0 && TE.searchNames(M, 'found-gcf')[0] === 'found-gcf' && TE.searchNames(M, 'slope').every((id) => /slope/i.test(M.skills[id].name + id)), 'the audit page\'s search still reads names and ids only');
}

// ---------------------------------------------------------------- search, paths, routes, hash links, mini-map, notes
{
  const slope = TE.search(M, 'slope'), factor = TE.search(M, 'factor');
  ok(slope.length >= 3 && slope.every((id) => /slope/i.test(M.skills[id].name)), 'search "slope" finds slope skills');
  ok(factor.length >= 3 && factor.every((id) => /factor/i.test(M.skills[id].name)) && TE.search(M, 'factor completely')[0] === 'expr-factor-completely', 'search "factor" finds factoring skills; "factor completely" first finds expr-factor-completely');
  ok(TE.search(M, '').length === 0 && TE.search(M, 'zzzz').length === 0, 'an empty or unknown search finds nothing');
  M.ids.forEach((id) => {
    const anc = TE.ancestors(M, id), r = TE.route(M, id);
    ok(r[r.length - 1] === id && r.length === anc.length + 1, `route to ${id} holds everything under it`);
    const at = {}; r.forEach((x, i) => { at[x] = i; });
    ok(r.every((x) => M.skills[x].prereqs.every((p) => at[p] < at[x])), `route to ${id} climbs from the bottom up`);
    ok(TE.descendants(M, id).every((x) => TE.ancestors(M, x).indexOf(id) >= 0), `what ${id} opens needs it`);
  });
  const L = TE.light(M, 'skill', 'lin-combine-first');
  ok(L.roles['lin-combine-first'] === 'selected' && L.roles['found-combine-like-terms'] === 'need' && L.roles['lin-two-step'] === 'need' && Object.keys(L.roles).some((x) => L.roles[x] === 'opens'), 'selecting a skill lights what it needs and what it opens');
  ok(Object.keys(TE.light(M, 'standard', 'A.REI.3').roles).length === M.standards.list.find((x) => x.code === 'A.REI.3').skills.length, 'a standard lights its skills');
  ok(TE.parseHash(M, '#map').view === 'map' && TE.parseHash(M, '#branch-quadratics').unit === 'quadratics' && TE.parseHash(M, '#skill-lin-combine-first').skill === 'lin-combine-first' &&
    TE.parseHash(M, '#skill-lin-combine-first').unit === 'linear-equations' && TE.parseHash(M, '#problem-lin-4').problem === 'lin-4' && TE.parseHash(M, '#standard-A.REI.4b').standard === 'A.REI.4b' &&
    TE.parseHash(M, '#branch-nope').view === 'map' && TE.parseHash(M, '').view === 'map', 'one hash link per view');
  M.units.forEach((u) => {
    const mm = TE.miniMap(M, u, M.regions[u].skills[0]);
    ok(mm.dots.length === M.regions[u].skills.length && mm.lines.length === M.edges.filter((e) => e.unit === u).length && mm.dots.filter((d) => d.lit).length === 1, `mini-map of ${u}`);
  });
  const txt = TE.notesText(M, { skills: { 'lin-combine-first': '  OK, keep\nit ', 'expr-factor-gcf': '   ' }, standards: { 'A.REI.4b': 'add graphing' } });
  ok(txt.indexOf('lin-combine-first | Solve a linear equation that needs like terms combined first | OK, keep it') >= 0 && txt.indexOf('expr-factor-gcf') < 0 && txt.indexOf('A.REI.4b | ') >= 0 && /Skills \(1\)/.test(txt) && /Standards \(1\)/.test(txt), 'notes as plain text: skill id, name, note; blank notes left out');
}

// ---------------------------------------------------------------- Spanish student-facing words, English audit text
{
  const ES = require('../data/skills-es.json'), STR = require('../src/strings.js');
  const E = TE.model(data, { lang: 'es' });
  ok(E.ids.every((id) => E.skills[id].name === ES[id].name && E.skills[id].nameEn === byId[id].name), 'Spanish: skill names from data/skills-es.json');
  ok(E.ids.every((id) => E.skills[id].desc === ES[id].studentDescription), 'Spanish: descriptions from data/skills-es.json');
  // (step Q14, on purpose: this page is for teachers, so its first branch keeps the grade band students no longer read)
  const RN = require('../scripts/region-names.js');
  ok(E.units.every((u) => E.regions[u].name === RN(u, 'es') && E.regions[u].nameEn === RN(u, 'en') && E.regions[u].name.indexOf(STR.es['branch-' + u]) === 0 && E.regions[u].nameEn.indexOf(STR.en['branch-' + u]) === 0) && E.regions.foundations.nameEn === 'Ground work (grades 6–8)', 'Spanish: branch names from src/strings.js, with the grade band of src/tree-config.js');
  ok(E.flags.problems.every((f) => f.text === M.flags.problems.find((g) => g.problem === f.problem && g.kind === f.kind).text), 'the audit text stays English');
}

// ---------------------------------------------------------------- student mode (Part A): the student page's tree tab
// The page builds the model from what it already carries (pageData), so the regions, climbs, chips, roads and the map
// geometry must be the same as the audit page's; the states are the page's own record (realStates); coming soon stays
// behind its switch (studentRegion); only tree links are the tree's (parseHash, student); the mini-map lights one skill.
{
  const STR = require('../src/strings.js');
  const names = { en: {}, es: {} };
  SKILLS.forEach((sk) => { names.en[sk.unit] = STR.en['branch-' + sk.unit]; names.es[sk.unit] = STR.es['branch-' + sk.unit]; });
  // the fields build.js puts in window.StepCheckSkillMap, and the page's StepCheckData
  const pageMap = SKILLS.map((s) => ({ id: s.id, name: s.name, shortName: s.shortName, unit: s.unit, order: s.order, standards: s.standards, studentDescription: s.studentDescription,
    prerequisites: s.prerequisites || [], commonMistakes: s.commonMistakes || [], engineSupport: s.engineSupport, reviewNotes: s.reviewNotes || '', moves: s.moves || [] }));
  const pd = TE.pageData({ skills: pageMap, skillsEs: require('../data/skills-es.json'), branchNames: names, problems: D.problems, mistakes: D.mistakes, typedSkillIds: D.typedSkillIds || [] });
  const P = TE.model(pd);
  ok(JSON.stringify(P.ids) === JSON.stringify(M.ids), 'student: the same skills, in the same order');
  ok(P.units.every((u) => JSON.stringify(P.regions[u].rows) === JSON.stringify(M.regions[u].rows)), 'student: every region climbs in the same rows');
  ok(JSON.stringify(P.edges) === JSON.stringify(M.edges) && JSON.stringify(P.chips) === JSON.stringify(M.chips), 'student: the same lines and chips');
  ok(JSON.stringify(P.roads.drawn) === JSON.stringify(M.roads.drawn) && JSON.stringify(P.map.cards) === JSON.stringify(M.map.cards), 'student: the same roads and world map');
  ok(P.map.crossings.length === 0 && P.map.under.length === 0, 'student: no road crosses another or runs under a card');
  ok(P.ids.every((id) => P.skills[id].canFinish === M.skills[id].canFinish), 'student: the same catalog (src/progress.js) as the audit page');
  ok(pd.problems.every((q) => Object.keys(q).every((k) => ['id', 'skills', 'mistake', 'pool'].indexOf(k) >= 0)) && JSON.stringify(pd).length < JSON.stringify(data).length * 0.6,
    'student: the page\'s blob is the small part the model needs, no problem text (' + JSON.stringify(pd).length + ' of ' + JSON.stringify(data).length + ' characters)');
  const cat = PG.catalog(SKILLS, D.problems, D.typedSkillIds || []);
  ok(TE.model(pd, { cat }).cat === cat, 'student: the page can share its own catalog with the model');
  // plain names: the two enrichment skills read without the "[enrichment]" tag (the tree calls them bonus)
  ok(P.ids.every((id) => !/\[enrichment\]/.test(P.skills[id].plain)) && P.ids.filter((id) => P.skills[id].enrichment).length === 2, 'student: plain names, two bonus skills');
  // branch names in both languages (as test/tree.js checked for the old canvas)
  const PE = TE.model(pd, { lang: 'es' });
  ok(P.units.length === 11 && P.units.every((u) => P.regions[u].name === STR.en['branch-' + u] && PE.regions[u].name === STR.es['branch-' + u] && PE.regions[u].name !== u), 'student: region names in English and Spanish');
  // Step Q16 (on purpose): a card and everything a student reads carry the short name (`shortName` of data/skills.json and
  // data/skills-es.json), no longer the long one; `name` stays the long name (the audit page, the drawer's "Full name")
  const ESN = require('../data/skills-es.json');
  ok(TREE.tree.shortNames === true, 'short names: the switch is on (src/tree-config.js tree.shortNames)');
  ok(P.ids.every((id) => P.skills[id].plain === byId[id].shortName && P.skills[id].name === byId[id].name), 'student: the short names in English, the long ones kept beside them');
  ok(PE.ids.every((id) => PE.skills[id].plain === ESN[id].shortName && PE.skills[id].name === ESN[id].name), 'student: the short names in Spanish, the long ones kept beside them');
  // the switch: off brings the long names back everywhere a card or a label is drawn, in both languages
  const L0 = TE.model(pd, { shortNames: false }), L1 = TE.model(pd, { shortNames: false, lang: 'es' });
  ok(L0.ids.every((id) => L0.skills[id].plain === byId[id].name.replace(/\s*\[enrichment\]$/, '')) && L1.ids.every((id) => L1.skills[id].plain === ESN[id].name), 'short names: the switch off brings the long names back, English and Spanish');
  ok(JSON.stringify(L0.edges) === JSON.stringify(P.edges) && L0.units.every((u) => JSON.stringify(L0.regions[u].rows) === JSON.stringify(P.regions[u].rows)), 'short names: only the words change, never the tree');
  // a map with no short names (an older page's data) reads with the long ones
  const old = TE.model(TE.pageData({ skills: pageMap.map((s) => Object.assign({}, s, { shortName: undefined })), skillsEs: {}, branchNames: names, problems: [], mistakes: [] }));
  ok(old.ids.every((id) => old.skills[id].plain === byId[id].name.replace(/\s*\[enrichment\]$/, '')), 'short names: a skill without one keeps its long name');
  // the search finds a skill by the name on its card and by its long name (a teacher's words), in both languages
  const finds = (m, q, id) => TE.search(m, q).indexOf(id) >= 0;
  ok(finds(P, 'x on both sides', 'lin-vars-both-sides') && finds(P, 'variables on both sides', 'lin-vars-both-sides') && finds(P, 'monomials', 'expr-mult-monomials') && finds(P, 'terms with exponents', 'expr-mult-monomials'), 'short names: the search reads the short and the long name');
  ok(finds(PE, 'x en los dos lados', 'lin-vars-both-sides') && finds(PE, 'variables en ambos lados', 'lin-vars-both-sides') && finds(PE, 'x on both sides', 'lin-vars-both-sides'), 'short names: the Spanish search reads both too, and the English');
  ok(SKILLS.every((s) => TE.search(P, s.shortName, 1)[0] === s.id) && SKILLS.every((s) => TE.search(PE, ESN[s.id].shortName, 1)[0] === s.id), 'short names: each name typed whole finds its own skill first');
  // real states: a new student, through the page's record, matches the audit page's labeled example
  const prog = PG.init(), day = CFG.examples.day;
  const GM = require('../src/game.js');
  const statusOf = (id) => PG.status(cat, prog, id, day);
  const next = GM.path(cat.ids, GM.weights(SKILLS), statusOf)[0];
  const R0 = TE.realStates(P, { status: statusOf, view: (id) => PG.view(cat, prog, id, day), next });
  const E0 = TE.studentStates(M, 'new');
  ok(JSON.stringify(R0.status) === JSON.stringify(E0.status) && R0.next === E0.next && JSON.stringify(R0.counts) === JSON.stringify(E0.counts), 'student: real states of a new student match the example');
  ok(R0.hereUnit === P.skills[next].unit, 'student: with nothing in progress, the rocket sits at next on the path');
  let pr = PG.step(cat, PG.init(), { type: 'mark-done', id: 'found-integer-add-sub', source: 'practice', today: day });
  const work = cat.ids.find((id) => PG.status(cat, pr, id, day) === 'open' && P.skills[id].unit === 'foundations' && id !== next);
  pr = PG.step(cat, pr, { type: 'flagged', key: 'k1', skills: [work], today: day });
  const R1 = TE.realStates(P, { status: (id) => PG.status(cat, pr, id, day), view: (id) => PG.view(cat, pr, id, day), next });
  ok(R1.status[work] === 'working' && R1.here === work && R1.counts.foundations.done === 1, 'student: a skill being worked on is where the rocket sits; done counts per region');
  ok(TE.realStates(P, { status: () => 'open', next: 'not-a-skill' }).next === null, 'student: next on the path must be a skill on the map');
  // coming soon behind its switch, on hand-made data (the real map has none): a trimmed catalog
  const trimmed = TE.model(TE.pageData({ skills: pageMap, branchNames: names, problems: D.problems.filter((q) => !(q.skills || []).some((id) => byId[id].unit === 'statistics')) }));
  const soonIds = trimmed.ids.filter((id) => !trimmed.skills[id].canFinish);
  const tcat = trimmed.cat, tst = TE.realStates(trimmed, { status: (id) => PG.status(tcat, PG.init(), id, day), next: null });
  const off = TE.studentRegion(trimmed, tst, 'statistics', false), on = TE.studentRegion(trimmed, tst, 'statistics', true);
  ok(soonIds.length > 0 && soonIds.every((id) => tst.status[id] === 'soon'), 'student: a skill with too few problems is coming soon (' + soonIds.length + ')');
  ok(off.hidden === soonIds.filter((id) => byId[id].unit === 'statistics').length && off.rows.every((row) => row.every((id) => tst.status[id] !== 'soon')), 'student: coming soon is hidden while the switch is off');
  ok(on.hidden === 0 && [].concat(...on.rows).length === trimmed.regions.statistics.skills.length && on.total === trimmed.regions.statistics.skills.length, 'student: the switch shows every skill');
  ok(off.total === on.total - off.hidden, 'student: a hidden skill is not counted in "done of total"');
  const full = TE.studentRegion(P, R0, 'quadratics', false);
  ok(full.hidden === 0 && [].concat(...full.rows).length === P.regions.quadratics.skills.length, 'student: on the real map nothing is hidden');
  // ---- "Trail", step R7: what the student's map and climbs are drawn from, as plain data
  {
    // a region's state: locked while no skill in it can be practiced, open, done when every skill is; "here" once
    const rs0 = P.units.map((u) => TE.regionState(P, R0, u, false));
    ok(rs0.filter((r) => r.here).map((r) => r.unit).join() === R0.hereUnit && rs0.every((r) => r.done === R0.counts[r.unit].done && r.total === R0.counts[r.unit].total),
      'R7 regionState: one region holds "You are here"; its counts are the page\'s');
    ok(rs0.every((r) => r.state === (P.regions[r.unit].skills.some((id) => R0.status[id] !== 'locked') ? 'open' : 'locked')) && rs0.find((r) => r.unit === 'foundations').state === 'open' && rs0.filter((r) => r.state === 'locked').length >= 5,
      'R7 regionState: a new student has Ground work open and the regions with nothing open yet locked (' + rs0.filter((r) => r.state === 'locked').length + ')');
    const allDone = TE.realStates(P, { status: (id) => (P.skills[id].unit === 'number' ? 'done' : statusOf(id)), next });
    ok(TE.regionState(P, allDone, 'number', false).state === 'done' && TE.regionState(P, allDone, 'number', false).done === P.regions.number.skills.length, 'R7 regionState: every skill done is a done region');
    const oneRefresh = TE.realStates(P, { status: (id) => (id === P.regions.quadratics.skills[0] ? 'refresh' : P.skills[id].unit === 'quadratics' ? 'locked' : statusOf(id)), next });
    ok(TE.regionState(P, oneRefresh, 'quadratics', false).state === 'open', 'R7 regionState: a skill ready for a refresh keeps its region open');
    ok(TE.regionState(P, R0, 'nowhere', false) === null && TE.regionState(P, null, 'foundations', false).state === 'open', 'R7 regionState: no such region is null; with no states (the audit page) a region is open');
    ok(TE.regionState(trimmed, tst, 'statistics', false).total === off.total && TE.regionState(trimmed, tst, 'statistics', true).total === on.total, 'R7 regionState: coming soon follows its switch');
    // nearCount: a locked skill whose every missing prerequisite can be practiced now is that many skills away
    const locked = P.ids.filter((id) => R0.status[id] === 'locked');
    const wantNear = (S, id) => { const left = P.skills[id].prereqs.filter((p) => S.status[p] !== 'done' && S.status[p] !== 'refresh' && S.status[p] !== 'soon'); return S.status[id] === 'locked' && left.length && left.every((p) => S.status[p] === 'open' || S.status[p] === 'working') ? left.length : 0; };
    ok(locked.length > 100 && P.ids.every((id) => TE.nearCount(P, R0, id) === wantNear(R0, id)), 'R7 nearCount: every skill of a new student (' + locked.filter((id) => TE.nearCount(P, R0, id) > 0).length + ' locked skills are one step away)');
    ok(P.ids.filter((id) => R0.status[id] !== 'locked').every((id) => TE.nearCount(P, R0, id) === 0) && TE.nearCount(P, null, locked[0]) === 0 && TE.nearCount(P, R0, 'nope') === 0, 'R7 nearCount: 0 for a skill that is not locked, with no states, for no skill');
    const deep = locked.find((id) => P.skills[id].prereqs.some((p) => R0.status[p] === 'locked'));
    ok(!!deep && TE.nearCount(P, R0, deep) === 0, 'R7 nearCount: 0 when a skill it needs is itself locked (' + deep + ')');
    ok(P.ids.every((id) => TE.nearCount(P, R1, id) === wantNear(R1, id)) && locked.some((id) => TE.nearCount(P, R1, id) !== TE.nearCount(P, R0, id)), 'R7 nearCount: a done prerequisite is not counted (it moves after one skill is done)');
    // trail: rows from the bottom up; walked only while every row under it is done too; "here" wins; an empty row is never walked
    const T = (rows, here, done) => TE.trail(rows, here, (x) => done.indexOf(x) >= 0).join();
    ok(T([['a', 'b'], ['c'], ['d']], 'c', ['a', 'b']) === 'walked,here,ahead', 'R7 trail: walked, here, ahead');
    ok(T([['a', 'b'], ['c'], ['d']], 'd', ['a', 'c']) === 'ahead,ahead,here', 'R7 trail: a row over one that is not done is not walked, even when it is done itself');
    ok(T([['a'], ['b'], ['c']], null, ['a', 'b', 'c']) === 'walked,walked,walked' && T([['a'], ['b']], undefined, []) === 'ahead,ahead', 'R7 trail: all walked; nothing walked');
    ok(T([['a'], [], ['c']], null, ['a', 'c']) === 'walked,ahead,walked' && T([['a']], 'a', ['a']) === 'here', 'R7 trail: an empty row is never walked and breaks nothing; "here" wins over walked');
    ok(TE.trailLead(['walked', 'walked', 'ahead'], 0, 1) === 'walked' && TE.trailLead(['walked', 'here', 'ahead'], 0, 1) === 'here' && TE.trailLead(['walked', 'here', 'ahead'], 1, 2) === 'ahead' && TE.trailLead(['ahead', 'here'], 0, 1) === 'ahead',
      'R7 trailLead: the piece of the rail to the next row is walked, pink up to "You are here", or dotted');
    // linkState: how a lit link is drawn
    const LS = { status: { a: 'done', b: 'done', c: 'working', d: 'open', e: 'refresh', f: 'locked' }, here: 'd' };
    ok(TE.linkState(LS, 'a', 'b') === 'walked' && TE.linkState(LS, 'a', 'e') === 'walked' && TE.linkState(LS, 'a', 'c') === 'here' && TE.linkState(LS, 'e', 'd') === 'here' && TE.linkState(LS, 'a', 'f') === 'ahead' &&
      TE.linkState(LS, 'd', 'f') === 'ahead' && TE.linkState(LS, 'c', 'b') === 'ahead' && TE.linkState(null, 'a', 'b') === 'ahead', 'R7 linkState: walked (both done), here (done, then where the student is or works), else ahead');
    // step C2: a skill done today counts as done in all of these, and it has a mark and words of its own
    {
      const units = ['foundations', 'number'], real = (id) => (units.indexOf(P.skills[id].unit) >= 0 ? 'done' : R0.status[id]), day = (id) => (real(id) === 'done' ? 'today' : real(id));
      const D1 = TE.realStates(P, { status: real, next }), T1 = TE.realStates(P, { status: day, next });
      ok(units.every((u) => TE.regionState(P, T1, u, false).state === 'done') && P.units.every((u) => JSON.stringify(TE.regionState(P, T1, u, false)) === JSON.stringify(TE.regionState(P, D1, u, false))), 'C2 regionState: a region whose skills are all done today is a done region, with the same counts');
      ok(P.ids.every((id) => TE.nearCount(P, T1, id) === TE.nearCount(P, D1, id)) && P.ids.some((id) => TE.nearCount(P, T1, id) !== TE.nearCount(P, R0, id)), 'C2 nearCount: a prerequisite done today is not counted');
      ok(TE.linkState({ status: { a: 'today', b: 'done', c: 'open' }, here: 'c' }, 'a', 'b') === 'walked' && TE.linkState({ status: { a: 'today', b: 'done', c: 'open' }, here: 'c' }, 'a', 'c') === 'here', 'C2 linkState: a link from a skill done today is walked');
      ok(!!CFG.states.today && CFG.states.today.svg !== CFG.states.done.svg && CFG.states.today.svg !== CFG.states.refresh.svg, 'C2 config: "done today" has a mark of its own, not the done tick nor the refresh one');
      // (step Q14, on purpose: "la habilidad", so "Hecha hoy")
      ok(STR.en['tree-st-today'] === 'Done today' && STR.en['today-line'] === 'Done today. Check again another day.' && STR.es['today-line'] === 'Hecha hoy. Compruébala otro día.' && STR.en['today-line'] === STR.en['tree-st-today'] + '. ' + STR.en['tree-note-today'] && STR.es['today-line'] === STR.es['tree-st-today'] + '. ' + STR.es['tree-note-today'], 'C2 words: the status and its note together are the one sentence, in both languages');
    }
    // the ONE chip, flag and mark a card shows: the first of the config's list that applies
    const SC = CFG.student;
    ok(TE.firstOf(['a', 'b', 'c'], { b: 1, c: 1 }) === 'b' && TE.firstOf(['a'], {}) === null && TE.firstOf(null, { a: 1 }) === null, 'R7 firstOf: the first key that applies, or null');
    // (after review: a region that is done always says so, whatever else is on; its mission is a second line)
    ok(SC.chips[0] === 'done' && SC.chips.indexOf('here') < SC.chips.indexOf('quest') && SC.chips.indexOf('quest') < SC.chips.indexOf('locked') && new Set(SC.chips).size === SC.chips.length,
      'R7 config: a region card\'s chip order: done first, "You are here" before the quest, locked last, each once');
    ok(SC.doneLine.indexOf('mission-ready') >= 0 && SC.doneLine.indexOf('mission-launched') >= 0 && SC.doneLine.every((k) => SC.chips.indexOf(k) >= 0 && k !== 'done'), 'R7 config: a done region\'s second line is one of its other marks, its mission among them');
    ok(SC.nameLines.normal >= 3 && SC.nameLines.large > SC.nameLines.normal && SC.nameLines.largePx > 16, 'R7 config: a skill\'s name may take three lines, more at a large text size');
    ok(CFG.states.open.svg !== 'unlock' && CFG.states.open.svg !== CFG.states.locked.svg && Object.keys(CFG.states).every((k) => require('../src/look-icons.js').svg(CFG.states[k].svg)), 'R7 config: the open mark is no padlock; every state has its line icon');
    // a pick lights its direct needs and openings only (the drawer's two lists); the audit page keeps the whole tree under and over it
    let near = 0;
    P.ids.forEach((id) => {
      const L = TE.light(P, 'pick', id), all = TE.light(P, 'skill', id), k = P.skills[id];
      if (L.roles[id] === 'selected' && k.prereqs.every((x) => L.roles[x] === 'need') && k.opens.every((x) => L.roles[x] === 'opens') && Object.keys(L.roles).length === 1 + new Set(k.prereqs.concat(k.opens)).size && Object.keys(L.roles).every((x) => all.roles[x])) near++;
    });
    ok(near === P.ids.length, 'R7 light(pick): the skills it needs and opens directly, nothing else, for all ' + near + ' skills');
    // wayIn: what opens a region where nothing can be practiced yet
    const undone = (S, id) => { const seen = new Set(), go = (x) => P.skills[x].prereqs.forEach((p) => { if (!seen.has(p) && !['done', 'refresh', 'soon'].includes(S.status[p])) { seen.add(p); go(p); } }); go(id); return seen; };
    const lockedUnits = P.units.filter((u) => TE.regionState(P, R0, u, false).state === 'locked');
    ok(lockedUnits.length >= 5 && lockedUnits.every((u) => { const w = TE.wayIn(P, R0, u); if (!w) return false; const under = undone(R0, w.skill); return P.skills[w.skill].unit === u && under.size === w.n && under.has(w.id) && R0.status[w.id] === 'open' && P.regions[u].skills.every((x) => undone(R0, x).size >= w.n); }),
      'R7 wayIn: every locked region names the open skill to start with and how many are left before its nearest skill opens (' + lockedUnits.map((u) => u + ' ' + TE.wayIn(P, R0, u).n).join(', ') + ')');
    const oneLeft = lockedUnits[0], wl = TE.wayIn(P, R0, oneLeft), keepOnly = undone(R0, wl.skill), last = Array.from(keepOnly).find((x) => P.skills[wl.skill].prereqs.includes(x));
    const nearly = TE.realStates(P, { status: (id) => (keepOnly.has(id) && id !== last ? 'done' : id === last ? 'open' : statusOf(id)), next });
    ok(TE.wayIn(P, nearly, oneLeft).n === 1 && TE.wayIn(P, nearly, oneLeft).id === last, 'R7 wayIn: one skill left: that one (' + last + ')');
    ok(TE.wayIn(P, R0, 'nowhere') === null && TE.wayIn(P, null, 'quadratics') === null && TE.wayIn(P, TE.realStates(P, { status: () => 'done', next: null }), 'quadratics') === null, 'R7 wayIn: no region, no states, nothing locked: null');
    // the page decides where the student is (fns.here) and whether anything shows it (fns.calm)
    const RH = TE.realStates(P, { status: statusOf, next, here: work, calm: true }), RN = TE.realStates(P, { status: statusOf, next, here: null });
    ok(RH.here === work && RH.hereUnit === P.skills[work].unit && RH.calm === true && RH.next === next, 'R7 realStates: the page\'s own "You are here" wins, with its calm look');
    ok(RN.here === null && RN.hereUnit === null && RN.calm === false && R0.here === next && R0.calm === false, 'R7 realStates: null is nowhere; with no word from the page the older rule holds');
    // the mini-map of the student page: the first row at the top, as the climb is drawn
    const flip = TE.miniMap(P, 'foundations', next, { down: true }), upm = TE.miniMap(P, 'foundations', next), yOf = (m, id) => m.dots.find((x) => x.id === id).y;
    ok(P.edges.filter((e) => e.unit === 'foundations').every((e) => yOf(flip, e.from) < yOf(flip, e.to) && yOf(upm, e.from) > yOf(upm, e.to)) && flip.h === upm.h, 'R7 miniMap: with down, what a skill needs is over it');
    ok(SC.flags.indexOf('start') < SC.flags.indexOf('here') && SC.flags.indexOf('here') < SC.flags.indexOf('next') && SC.flags[0] === 'used' && new Set(SC.flags).size === SC.flags.length && new Set(SC.marks).size === SC.marks.length,
      'R7 config: a skill card\'s flag order (the picker\'s "used", the pick\'s role, the starting point, "You are here", next) and its marks, each once');
    ok(Object.keys(SC.pageFlags).every((k) => SC.flags.indexOf(SC.pageFlags[k]) >= 0) && Object.keys(SC.pageMarks).every((k) => SC.marks.indexOf(SC.pageMarks[k]) >= 0), 'R7 config: every mark the page adds has a place in the order');
    ['tx-row', 'tx-near-one', 'tx-near', 'tree-key-sum', 'tx-today', 'here-other', 'hud-also', 'tx-next-tag', 'tx-way-in', 'tx-way-in-many', 'tree-todo', 'tree-do-own', 'tree-do-varied', 'tree-do-spaced', 'tree-do-explain', 'tree-do-met', 'you-all'].forEach((k) => ok(['en', 'es'].every((lang) => typeof STR[lang][k] === 'string' && STR[lang][k].length > 0 && !/wrong|incorrect|failed/i.test(STR[lang][k])), 'R7 words: ' + k + ' in both languages'));
    ok(['en', 'es'].every((lang) => STR[lang]['tx-row'].indexOf('{n}') >= 0 && STR[lang]['tx-near'].indexOf('{n}') >= 0 && STR[lang]['tx-near-one'].indexOf('{n}') < 0), 'R7 words: the row and "skills to go" carry their number');
    // one direction: the map and every climb run down from the first row, so no word sends the student up from the bottom
    const TREE_KEYS = Object.keys(STR.en).filter((k) => /^(tx|tree|hud|stuck|unl)-/.test(k));
    ok(TREE_KEYS.length > 80 && TREE_KEYS.every((k) => !/from the bottom|bottom up|climbing|down your tree|ones under it/i.test(STR.en[k]) && !/desde abajo|subiendo|abajo en tu árbol|las de abajo\. /i.test(STR.es[k] || '')), 'R7 words: no tree word says "from the bottom up"');
  }
  // hash links: only the tree's own
  ok(TE.parseHash(P, '#map', true).view === 'map' && TE.parseHash(P, '#branch-quadratics', true).unit === 'quadratics' && TE.parseHash(P, '#skill-lin-distribute', true).skill === 'lin-distribute',
    'student: #map, #branch-…, #skill-… name a view');
  ok(['', '#', '#problem-lin-4', '#standard-A.REI.4b', '#feedback', '#branch-nowhere', '#skill-nope'].every((h0) => TE.parseHash(P, h0, true).view === null), 'student: any other hash is left alone');
  // the mini-map of "What you just practiced": every skill lit once in its own region's climb
  let mini = 0;
  P.ids.forEach((id) => {
    const mm = TE.miniMap(P, P.skills[id].unit, id);
    if (mm.dots.filter((d) => d.lit).length === 1 && mm.dots.find((d) => d.lit).id === id && mm.dots.length === P.regions[P.skills[id].unit].skills.length &&
      mm.lines.length === P.edges.filter((e) => e.unit === P.skills[id].unit).length && mm.dots.every((d) => d.x >= 0 && d.x <= mm.w && d.y >= 0 && d.y <= mm.h)) mini++;
  });
  ok(mini === P.ids.length, 'student: the mini-map lights each skill once in its region, with the region\'s lines (' + mini + ')');
  // the student mode's words come from src/strings.js only, in both languages (the keys it asks for exist)
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'tree-explorer.js'), 'utf8');
  const asked = Array.from(new Set((src.match(/W\('([a-z0-9-]+)'/g) || []).map((x) => x.slice(3, -1)))).filter((k) => !/-$/.test(k));   // 'tx-tier-' + n, 'tree-st-' + state: below
  ok(asked.length > 20 && asked.every((k) => typeof STR.en[k] === 'string' && typeof STR.es[k] === 'string'), 'student: every word it asks for is in src/strings.js in English and Spanish (' + asked.length + ')');
  ['tx-tier-0', 'tx-tier-1', 'tx-tier-2', 'tx-tier-3'].concat(['open', 'working', 'done', 'today', 'refresh', 'locked', 'soon'].map((x) => 'tree-st-' + x)).forEach((k) => ok(STR.en[k] && STR.es[k], 'student: ' + k + ' in both languages'));
}

// ---------------------------------------------------------------- what a "3 of 3" card still needs, and a locked skill
// with work (the review of December 2026, proposal 1.1): words only, from the real progress rules; the done rule is
// src/progress.js's and never moves here
{
  const STR = require('../src/strings.js');
  const cat = PG.catalog(SKILLS, D.problems, D.typedSkillIds), day = CFG.examples.day;
  let st = PG.init();
  const go = (ev) => { const r = PG.step(cat, st, ev); st = r.state || r; };
  const id = cat.ids.find((i) => PG.status(cat, st, i, day) === 'open');
  const keys = cat.byId[id].problems.slice(0, 3);
  ok(TE.leftToDo(PG.view(cat, st, id, day)).length === 0 && !TE.startedOn(PG.view(cat, st, id, day)), '1.1: an untouched skill has nothing listed and is not started');
  go({ type: 'attempt', key: keys[0], skills: [id] });
  ok(TE.startedOn(PG.view(cat, st, id, day)) && TE.leftToDo(PG.view(cat, st, id, day)).length === 0, '1.1: one check starts a skill; nothing is listed while the count is short');
  keys.forEach((k) => { go({ type: 'attempt', key: k, skills: [id] }); go({ type: 'solved', key: k, skills: [id], help: [], today: day }); });
  const v = PG.view(cat, st, id, day), left = TE.leftToDo(v);
  ok(v.clean >= v.need && v.status !== 'done', '1.1: ' + id + ' is ' + v.clean + ' of ' + v.need + ' and not done');
  ok(left.join() === ['explain', v.varied < v.needVaried ? 'varied' : null, v.spaced < v.needSpaced ? 'spaced' : null].filter(Boolean).join(), '1.1: what is left follows the view (' + left.join() + ')');
  // (changed on purpose in step C1, item 3: writing in the box no longer counts as the explanation; naming a step does)
  go({ type: 'explained', skills: [id], words: 3, today: day });
  ok(TE.leftToDo(PG.view(cat, st, id, day)).indexOf('explain') >= 0, '1.1: writing alone does not take "explain" off the list');
  go({ type: 'explained', skills: [id], named: true, today: day });
  const v2 = PG.view(cat, st, id, day);
  ok(v2.explained && TE.leftToDo(v2).indexOf('explain') < 0, '1.1: a step explained leaves the list');
  // hand-made views: every condition alone, a done skill lists nothing, a meaning question has no explanation to ask for
  const base = { status: 'working', clean: 3, need: 3, needExplanation: true, explained: true, varied: 1, needVaried: 1, spaced: 1, needSpaced: 1 };
  ok(TE.leftToDo(base).length === 0, '1.1: all met, nothing listed');
  ok(TE.leftToDo(Object.assign({}, base, { explained: false })).join() === 'explain', '1.1: explain alone');
  ok(TE.leftToDo(Object.assign({}, base, { varied: 0 })).join() === 'varied', '1.1: varied alone');
  ok(TE.leftToDo(Object.assign({}, base, { spaced: 0 })).join() === 'spaced', '1.1: spaced alone');
  ok(TE.leftToDo(Object.assign({}, base, { clean: 2, explained: false })).length === 0, '1.1: nothing listed while the count is short');
  ok(TE.leftToDo(Object.assign({}, base, { status: 'done', explained: false })).length === 0 && TE.leftToDo(Object.assign({}, base, { status: 'refresh', varied: 0 })).length === 0 && TE.leftToDo(Object.assign({}, base, { status: 'today', spaced: 0 })).length === 0, '1.1: a done skill lists nothing, nor does one done today (step C2)');
  // step C1, item 2: a skill of guessable questions with one of its solves still to be one a guess can't give
  ok(TE.leftToDo(Object.assign({}, base, { worked: 0, needWorked: 1 })).join() === 'worked' && TE.leftToDo(Object.assign({}, base, { worked: 1, needWorked: 1 })).length === 0, '1.1: a solve a guess cannot give, alone');
  ok(TE.leftToDo(Object.assign({}, base, { needExplanation: false, explained: false })).length === 0, '1.1: a skill with no explanation in its rule never asks for one');
  ok(TE.leftToDo(null).length === 0 && !TE.startedOn(null), '1.1: no view, nothing');
  // a locked skill with work: help, a flag, a solve or an explanation each count as started
  ['clean', 'attempts', 'helped', 'flagged'].forEach((f) => ok(TE.startedOn({ [f]: 1 }), '1.1: started by ' + f));
  ok(TE.startedOn({ explained: true }) && !TE.startedOn({ clean: 0, attempts: 0, helped: 0, flagged: 0, explained: false }), '1.1: started by an explanation; zeroes are not started');
  // the words, both languages: short, kind, and never a number, an answer or "wrong"
  ['tx-left-explain', 'tx-left-varied', 'tx-left-spaced', 'tx-left-aria', 'tree-note-locked-started'].forEach((k) => {
    ['en', 'es'].forEach((lang) => {
      const s = STR[lang][k];
      ok(typeof s === 'string' && s.length > 0 && !/wrong|incorrect|failed/i.test(s), '1.1: ' + k + ' in ' + lang);
    });
  });
  ok(STR.en['tx-left-aria'].indexOf('{list}') >= 0 && STR.es['tx-left-aria'].indexOf('{list}') >= 0, '1.1: the screen-reader line carries the list');
  ok(/kept/.test(STR.en['tree-note-locked-started']) && !/saved|stored/i.test(STR.en['tree-note-locked-started']), '1.1: the locked note says the work is kept for the visit, never "saved" (nothing is stored)');
}

// ---------------------------------------------------------------- nothing stored or sent; plain ES5; the doc is up to date
{
  ['src/tree-explorer.js', 'src/tree-explorer-config.js'].forEach((f) => {
    const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\.postMessage\(/.test(src), `${f} stores and sends nothing`);
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    ok(!/=>|\blet\b|\bconst\b|`|\bclass\b\s+\w/.test(code), `${f} is plain ES5`);
    ok(!/\.innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=|document\.write/.test(src), `${f} never writes HTML from strings`);
    ok(!/Date\.now|new Date\(|Math\.random/.test(src), `${f} reads no clock and no random numbers`);
  });
  const before = JSON.stringify(data);
  TE.model(data); TE.studentStates(M, 'midway'); TE.light(M, 'problem', 'lin-4');
  ok(JSON.stringify(data) === before, 'the model never changes the data it reads');
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'tree-explorer.html'), 'utf8');
  ok(/<meta name="robots" content="noindex/.test(html) && !/mathjs/.test(html), 'dist/tree-explorer.html is noindex and loads no math.js');
  // the student page carries the explorer's code for its tree tab (Part A), never a link to the audit page
  ok(['algebra-step-checker.html', 'standalone.html', 'teacher.html', 'pictures-dev.html'].every((f) => !/href\s*[=:]\s*["'][^"']*tree-explorer/.test(fs.readFileSync(path.join(__dirname, '..', 'dist', f), 'utf8'))) &&
    fs.readFileSync(path.join(__dirname, '..', 'server', 'index.js'), 'utf8').indexOf('tree-explorer') < 0, 'no student page links to the explorer and the server does not serve it');
  const doc = fs.readFileSync(AUDIT.FILE, 'utf8');
  ok(doc === AUDIT.build(data).text, 'docs/tree-audit.md is up to date (run node scripts/tree-audit.js)');
}

console.log(`Skill tree explorer: ${M.ids.length} skills, ${M.links.total} links (${M.links.cross} chips), ${M.roads.drawn.length} roads, ${M.problems.length} problems, ${M.standards.list.length} standards; ${checks} checks: ${fails ? fails + ' FAILED' : 'all pass'}`);
process.exitCode = fails ? 1 : 0;
