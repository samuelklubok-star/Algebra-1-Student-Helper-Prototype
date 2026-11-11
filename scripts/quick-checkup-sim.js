/*
 * The quick check-up's simulation (step N, work in progress): runs src/diagnostic.js quick mode on the 600 simulated
 * students of test/diagnostic.js (same generator, same seed) and prints one row per kind of student, with the full
 * check-up (17 questions) for comparison.
 * Usage: node scripts/quick-checkup-sim.js            (the config in src/tree-config.js)
 *        CFG='{"quick":{...}}' node scripts/quick-checkup-sim.js   (overrides merged into diagnostic)
 * Students: what each one knows is closed downward (as in test/diagnostic.js); "patchy" (in the noisy rows): 10% know one
 * skill but not one of its direct prerequisites. Noise: each answer slips with probability 0.12 and is guessed right
 * with 0.03. Self-ratings: honest ("I can do this" when they know it; else "Not sure" when they know everything it
 * needs, "New to me" when not), over-raters ("I can" for half of what they don't know) and under-raters ("Not sure"
 * for a third of what they know). At the bottom of a chain, "Want to try one anyway?": Yes after "Not sure", Skip after
 * "New to me". The simulation shows the rules behave as designed, not that placement is accurate for real students.
 */
'use strict';
const D = require('../src/problems.js');
const PR = require('../src/progress.js');
const G = require('../src/diagnostic.js');
const skills = require('../data/skills.json');
const ITEMS = require('../data/diagnostic-items.json').items;

const cat = PR.catalog(skills, D.problems, D.typedSkillIds);
const cfg = process.env.CFG ? JSON.parse(process.env.CFG) : {};
const Q = G.quick.plan(cat, D.problems, { items: ITEMS, config: cfg });
const P = Q.P;
const N = Number(process.env.N) || 600;
let seed = 11;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
function student(patchy) {
  const lvl = rnd(), knows = new Set();
  P.ids.forEach((id) => { if ((P.under[id].length + rnd() * 5) / 14 < lvl * 1.25) knows.add(id); });
  P.ids.forEach((id) => { if (knows.has(id)) P.under[id].forEach((u) => knows.add(u)); });
  if (patchy && rnd() < 0.1) {
    const ks = [...knows].filter((id) => P.direct[id].length);
    if (ks.length) { const k = ks[Math.floor(rnd() * ks.length)]; knows.delete(P.direct[k][Math.floor(rnd() * P.direct[k].length)]); }
  }
  return knows;
}
// a skill the check-up never asks (a guess-only one) is known when a skill the student knows sits over it
const knowsSkill = (knows, x) => (P.item[x] ? knows.has(x) : [...knows].some((k) => P.all[k].includes(x)));
function run(knows, kind, noise) {
  let st = G.quick.init(Q, {}), guard = 0;
  while (st.screen.kind !== 'done' && guard++ < 100) {
    const s = st.screen, k = knows.has(s.skill);
    let a;
    if (s.kind === 'card') {
      let v = k ? 'can' : (P.direct[s.skill].every((d) => knows.has(d)) ? 'not-sure' : 'new');
      if (kind === 'over' && !k && rnd() < 0.5) v = 'can';
      if (kind === 'under' && k && rnd() < 1 / 3) v = 'not-sure';
      a = { type: 'rate', value: v };
    } else if (s.kind === 'question') a = { type: 'answer', right: noise ? (k ? rnd() >= 0.12 : rnd() < 0.03) : k };
    else if (s.kind === 'anyway') a = { type: 'anyway', yes: st.ratings[s.skill] === 'not-sure' };
    else a = { type: 'next' };
    st = G.quick.act(Q, st, a);
  }
  return G.quick.result(Q, st);
}
function row(kind, noise) {
  seed = 11 + (noise ? 7 : 0) + (kind === 'over' ? 3 : kind === 'under' ? 5 : 0);
  let q = 0, cards = 0, cred = 0, fc = 0, under = 0, knownN = 0, below = 0, marks = 0, maxM = 0, reachL = 0, gw = 0, two = 0, gap = 0;
  for (let i = 0; i < N; i++) {
    const knows = student(noise), res = run(knows, kind, noise);
    q += res.questions; cards += res.cards; cred += res.known.length;
    res.known.forEach((x) => { if (!knowsSkill(knows, x)) fc++; });
    const kn = P.ids.filter((id) => knows.has(id));
    knownN += kn.length; under += kn.filter((id) => !res.known.includes(id)).length;
    if (res.reached.includes('linear-functions')) reachL++;
    marks += res.startHere.length; maxM = Math.max(maxM, res.startHere.length);
    const ids = res.startHere.map((s) => s.id);
    res.startHere.forEach((s) => {
      const c = Q.chains[s.branch], f = c.find((x) => !knows.has(x));
      below += Math.max(0, (f ? Q.gdepth[f] : Q.gdepth[c[c.length - 1]] + 1) - Q.gdepth[s.id]);
      if (!knows.has(s.id) && (P.under[s.id] || []).every((u) => knows.has(u) || ids.includes(u))) gap++;
    });
    if (knows.has('lin-two-step')) { two++; if (res.startHere[0] && cat.byId[res.startHere[0].id].unit === 'foundations') gw++; }
  }
  const pct = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : '-');
  return { who: kind + (noise ? ', noisy + patchy' : ''), questions: (q / N).toFixed(2), cards: (cards / N).toFixed(2), credited: (cred / N).toFixed(2),
    falseCredit: pct(fc, cred), underCredit: pct(under, knownN), levelsBelow: marks ? (below / marks).toFixed(2) : '-',
    startHere: (marks / N).toFixed(2) + ' / ' + maxM, reachLines: pct(reachL, N), groundWorkIfTwoStep: pct(gw, two), realGap: pct(gap, marks) };
}
function fullRow() {
  seed = 11;
  const PF = G.plan(cat, D.problems, { items: ITEMS });
  let q = 0, cred = 0;
  for (let i = 0; i < N; i++) {
    const knows = student(false);
    let st = G.init(), x;
    while ((x = G.next(PF, st)) !== null) st = G.answer(PF, st, x, knows.has(x));
    q += st.asked.length; cred += G.result(PF, st).known.length;
  }
  return { who: 'full check-up, honest', questions: (q / N).toFixed(2), cards: '0', credited: (cred / N).toFixed(2), falseCredit: '-', underCredit: '-', levelsBelow: '-', startHere: '-', reachLines: '-', groundWorkIfTwoStep: '-', realGap: '-' };
}
const rows = [];
for (const noise of [false, true]) for (const kind of ['honest', 'over', 'under']) rows.push(row(kind, noise));
rows.push(fullRow());
console.log('Chains: ' + Object.keys(Q.chains).filter((b) => Q.order.includes(b)).map((b) => b + ' [' + Q.chains[b].join(' → ') + '] entry ' + Q.entry[b]).join('; '));
console.table(rows);
