/*
 * The quick check-up's simulation (step N), shared by test/diagnostic.js (the bars) and scripts/quick-checkup-sim.js
 * (the tables for every setting). It runs src/diagnostic.js quick mode on the 600 simulated students of
 * test/diagnostic.js (the same generator: what each student knows is closed downward, by a level and a little noise per
 * skill).
 *
 * This is our model of students, not real students: the slip and guess rates, the patchy students and the way each
 * kind rates a card are assumptions. The simulation shows the rules behave as designed; the pilot's paper comparison is
 * the real test of placement.
 *  - kinds: 'honest' ("I can do this" when they know it; else "Not sure" when they know everything it needs, "New to me"
 *    when not), 'over' ("I can" for half of what they don't know), 'under' ("Not sure" for a third of what they know).
 *    At the bottom of a chain, "Want to try one anyway?": Yes after "Not sure", Skip after "New to me".
 *  - noise: each answer slips with probability 0.12 and is guessed right with 0.03; patchy: 10% of the students know one
 *    skill but not one of its direct prerequisites.
 *  - 'nothing': students who know almost nothing (the generator's lowest levels).
 *  - regions: after the quick start, the region check of every region with a chain, in the tree's order, each starting
 *    from what is done so far (as on the page, where a region check is offered on a region or opened from the panel).
 *  - proof (step-asking, src/asking.js; on when src/steps-config.js asking is on for 'checkup' with proof.on): a right
 *    answer counts only with a step of the student's own before it, unless the question's worked solution has one line.
 *    A right answer with no step is asked once for one; a second answer alone is a miss. PROOF_MODEL holds our
 *    assumptions: with no noise a student who knows the skill always shows a step (so the quiet bars do not move); with
 *    noise one who knows it leaves the step out with `skipStep` and, when asked, again with `skipAgain`, and a lucky guess
 *    comes with a step the engine accepts with `guessStep` (each try). Those draws have a stream of their own, so turning
 *    the rule off gives the same students and the same answers as before it.
 */
'use strict';
const D = require('../src/problems.js');
const PR = require('../src/progress.js');
const G = require('../src/diagnostic.js');
const CFG = require('../src/tree-config.js');
const skills = require('../data/skills.json');
const ITEMS = require('../data/diagnostic-items.json').items;
const ASKING = require('../src/steps-config.js').asking || {};
const PROOF_ON = !!(ASKING.on && (ASKING.where || []).indexOf('checkup') >= 0 && ASKING.proof && ASKING.proof.on);
const PROOF_MODEL = { skipStep: 0.15, skipAgain: 0.1, guessStep: 0.1 };

const cat = PR.catalog(skills, D.problems, D.typedSkillIds);
const INEQ = ['lin-two-step', 'lin-ineq-two-step', 'lin-ineq-flip', 'lin-ineq-compound'];
// the settings of the step N report (overrides of diagnostic.quick); A is the committed config before E was added
const SETTINGS = {
  A: { gates: 'now', probes: 'end', spine: { 'linear-equations': INEQ },
    entry: { foundations: 'found-one-step-equation', 'linear-equations': 'lin-ineq-compound', expressions: 'expr-factor-trinomial', 'linear-functions': 'linf-slope-graph' } },
  B: { gates: 'now', probes: 'end', spine: { 'linear-equations': INEQ },
    entry: { foundations: 'found-one-step-equation', 'linear-equations': 'lin-ineq-compound', expressions: 'expr-square-binomial', 'linear-functions': 'linf-slope-graph' } },
  C: { gates: 'now', probes: 'end', spine: { 'linear-equations': ['lin-two-step', 'lin-combine-first', 'lin-distribute', 'lin-fractions-decimals'] },
    entry: { foundations: 'found-one-step-equation', 'linear-equations': 'lin-fractions-decimals', expressions: 'expr-binomial-product', 'linear-functions': 'linf-slope-graph' } },
  D: { gates: 'now', probes: 'branch', spine: { 'linear-equations': INEQ },
    entry: { foundations: 'found-one-step-equation', 'linear-equations': 'lin-ineq-compound', expressions: 'expr-factor-trinomial', 'linear-functions': 'linf-slope-graph' } },
  E: { gates: 'now', probes: 'end', spine: { 'linear-equations': ['lin-two-step', 'lin-combine-first', 'lin-distribute', 'lin-vars-both-sides'] },
    entry: { foundations: 'found-integer-mult-div', 'linear-equations': 'lin-distribute', expressions: 'expr-factor-trinomial', 'linear-functions': 'linf-slope-graph' } }
};

function makeRng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

function setup(quick) {
  const config = quick ? { quick } : {};
  const Q = G.quick.plan(cat, D.problems, { items: ITEMS, config });
  const regions = [CFG.roots].concat(CFG.branches).filter((r) => (Q.chains[r] || []).length)
    .map((r) => G.quick.plan(cat, D.problems, { items: ITEMS, config, region: r }));
  return { Q, regions, P: Q.P };
}

function student(P, rnd, patchy, nothing) {
  const lvl = nothing ? rnd() * 0.08 : rnd(), knows = new Set();
  P.ids.forEach((id) => { if ((P.under[id].length + rnd() * 5) / 14 < lvl * 1.25) knows.add(id); });
  P.ids.forEach((id) => { if (knows.has(id)) P.under[id].forEach((u) => knows.add(u)); });
  if (patchy && rnd() < 0.1) {
    const ks = [...knows].filter((id) => P.direct[id].length);
    if (ks.length) { const k = ks[Math.floor(rnd() * ks.length)]; knows.delete(P.direct[k][Math.floor(rnd() * P.direct[k].length)]); }
  }
  return knows;
}

// one walk through a quick plan; `watch(st, action, next)` sees every step (the single-miss checks); `pf` the proof rule:
// { on, rnd } (on: PROOF_ON by default; rnd: the stream for the proof's draws)
function walk(Q, knows, kind, noise, rnd, done, watch, pf) {
  const proofOn = pf && pf.on !== undefined ? !!pf.on : PROOF_ON, rp = (pf && pf.rnd) || makeRng(99);
  const P = Q.P;
  let st = G.quick.init(Q, { done }), guard = 0;
  while (st.screen.kind !== 'done' && guard++ < 120) {
    const s = st.screen, k = knows.has(s.skill);
    let a;
    if (s.kind === 'card') {
      let v = k ? 'can' : (P.direct[s.skill].every((d) => knows.has(d)) ? 'not-sure' : 'new');
      if (kind === 'over' && !k && rnd() < 0.5) v = 'can';
      if (kind === 'under' && k && rnd() < 1 / 3) v = 'not-sure';
      a = { type: 'rate', value: v };
    } else if (s.kind === 'question') {
      let right = noise ? (k ? rnd() >= 0.12 : rnd() < 0.03) : k, unproven = false;
      if (right && proofOn && !(s.lines != null && s.lines <= 1)) {
        const first = !noise ? 1 : k ? 1 - PROOF_MODEL.skipStep : PROOF_MODEL.guessStep, again = !noise ? 1 : k ? 1 - PROOF_MODEL.skipAgain : PROOF_MODEL.guessStep;
        if (!(rp() < first) && !(rp() < again)) { right = false; unproven = true; }
      }
      a = { type: 'answer', right, unproven };
    }
    else if (s.kind === 'anyway') a = { type: 'anyway', yes: st.ratings[s.skill] === 'not-sure' };
    else a = { type: 'next' };
    const nx = G.quick.act(Q, st, a);
    if (watch) watch(st, a, nx);
    st = nx;
  }
  return st;
}

// a skill the check-up never asks (a guess-only one) is known when a skill the student knows sits over it
function knowsSkill(P, knows, x) { return P.item[x] ? knows.has(x) : [...knows].some((k) => P.all[k].includes(x)); }

// one row: { quick: stats of the quick start, both: quick start + every region check, raw counts for the bars }
function row(S, kind, opts) {
  opts = opts || {};
  const { Q, regions, P } = S, N = opts.n || 600, noise = !!opts.noise, proofOn = opts.proof === undefined ? PROOF_ON : !!opts.proof;
  const rnd = makeRng(11 + (noise ? 7 : 0) + (kind === 'over' ? 3 : kind === 'under' ? 5 : 0) + (opts.nothing ? 13 : 0));
  const acc = () => ({ q: 0, cards: 0, cred: 0, fc: 0, under: 0, knownN: 0, below: 0, marks: 0, maxM: 0, reachL: 0, gwAll: 0, gwKnown: 0, two: 0, gap: 0, done: 0, withStart: 0, maxQ: 0, single: 0, missN: 0, missSame: 0, missOwnN: 0, missOwnSame: 0, plotFromIneq: 0 });
  const A = { quick: acc(), both: acc() };
  for (let i = 0; i < N; i++) {
    const knows = student(P, rnd, noise, opts.nothing);
    // each student's answers in the quick start and in the region checks have their own random streams, so a change to
    // one region's chain never moves the quick start's numbers
    const rq = makeRng(1000 + i * 7 + (noise ? 3 : 0) + (kind === 'over' ? 1 : kind === 'under' ? 2 : 0)), rReg = makeRng(500000 + i * 13);
    let firstMiss = null, missRegion = null;   // the first question answered "not right" (a chain question, a gate or a probe): its skill and region
    const watch = (st, a, nx) => {
      if (firstMiss === null && a.type === 'answer' && !a.right) { firstMiss = st.screen.skill; missRegion = st.screen.branch || null; }
      if (!opts.checkSingle) return;
      // a single miss or a single "Not sure" never decides more than one skill
      const before = Object.keys(st.decided).length, after = Object.keys(nx.decided).length;
      const miss = a.type === 'answer' && !a.right, rate = a.type === 'rate' && a.value !== 'can';
      if ((miss || rate) && after - before > 1) A.quick.single++;
      if (rate && after !== before) A.quick.single++;
    };
    const rP = makeRng(700000 + i * 17 + (noise ? 5 : 0) + (kind === 'over' ? 1 : kind === 'under' ? 2 : 0)), rRegP = makeRng(800000 + i * 19);
    const st = walk(Q, knows, kind, noise, rq, {}, watch, { on: proofOn, rnd: rP });
    const res = G.quick.result(Q, st);
    const out = { quick: { res, q: res.questions, cards: res.cards, reached: res.reached, done: st.screen.kind === 'done' } };
    // the starting point and the first miss (the owner's decision 7, December 2026): the done screen's starting point
    // (the first Start here, lowest first) in the branch of the first miss, and the Start here of the first miss's own
    // region; `plotFromIneq` counts the reported case, a first miss on an inequality and a start on plotting points
    if (firstMiss) {
      const unit = (x) => cat.byId[x] && cat.byId[x].unit, s0 = res.startHere[0];
      const mine = res.startHere.find((s) => s.branch === missRegion) || null;
      A.quick.missN++;
      if (s0 && unit(s0.id) === unit(firstMiss)) A.quick.missSame++;
      if (mine) { A.quick.missOwnN++; if (unit(mine.id) === unit(firstMiss)) A.quick.missOwnSame++; }
      if (/^lin-ineq-/.test(firstMiss) && s0 && s0.id === 'found-plot-points') A.quick.plotFromIneq++;
    }
    // the region checks, one after another, from what is done so far
    let doneSet = {};
    res.known.forEach((x) => { doneSet[x] = true; });
    let q2 = res.questions, c2 = res.cards, known2 = res.known.slice(), start2 = res.startHere.slice();
    regions.forEach((R) => {
      const rs = walk(R, knows, kind, noise, rReg, doneSet, null, { on: proofOn, rnd: rRegP }), rr = G.quick.result(R, rs, { isDone: (x) => !!doneSet[x] || rs.decided[x] === true });
      q2 += rr.questions; c2 += rr.cards;
      rr.known.forEach((x) => { if (!doneSet[x]) { doneSet[x] = true; known2.push(x); } });
      rr.startHere.forEach((s) => { if (!start2.some((t) => t.id === s.id)) start2.push(s); });
    });
    // a Start here that got done by a later region check drops off the list, as on the page
    start2 = start2.filter((s) => !doneSet[s.id]);
    out.both = { res: { known: known2, startHere: start2 }, q: q2, cards: c2, reached: res.reached, done: true };
    ['quick', 'both'].forEach((w) => {
      const a = A[w], o = out[w], r = o.res;
      a.q += o.q; a.cards += o.cards; a.maxQ = Math.max(a.maxQ, o.q); a.cred += r.known.length;
      r.known.forEach((x) => { if (!knowsSkill(P, knows, x)) a.fc++; });
      const kn = P.ids.filter((id) => knows.has(id));
      a.knownN += kn.length; a.under += kn.filter((id) => !r.known.includes(id)).length;
      if (o.reached.includes('linear-functions')) a.reachL++;
      if (o.done) a.done++;
      if (r.startHere.length) a.withStart++;
      a.marks += r.startHere.length; a.maxM = Math.max(a.maxM, r.startHere.length);
      const ids = r.startHere.map((s) => s.id);
      r.startHere.forEach((s) => {
        const c = Q.chains[s.branch] || [], f = c.find((x) => !knows.has(x));
        a.below += c.length ? Math.max(0, (f ? Q.gdepth[f] : Q.gdepth[c[c.length - 1]] + 1) - Q.gdepth[s.id]) : 0;
        if (!knows.has(s.id) && (P.under[s.id] || []).every((u) => knows.has(u) || ids.includes(u))) a.gap++;
      });
      if (knows.has('lin-two-step')) {
        a.two++;
        const s0 = r.startHere[0];
        if (s0 && cat.byId[s0.id].unit === CFG.roots) { a.gwAll++; if (knows.has(s0.id)) a.gwKnown++; }
      }
    });
  }
  const fmt = (a) => ({
    questions: a.q / N, maxQuestions: a.maxQ, cards: a.cards / N, credited: a.cred / N, falseCredit: a.cred ? a.fc / a.cred : 0, falseN: a.fc,
    underCredit: a.knownN ? a.under / a.knownN : 0, levelsBelow: a.marks ? a.below / a.marks : 0, startHere: a.marks / N, maxStartHere: a.maxM,
    reachLines: a.reachL / N, gwKnown: a.two ? a.gwKnown / a.two : 0, gwAll: a.two ? a.gwAll / a.two : 0, realGap: a.marks ? a.gap / a.marks : 1,
    doneShare: a.done / N, withStart: a.withStart / N, single: a.single, n: N,
    missBranch: a.missN ? a.missSame / a.missN : null, missOwnBranch: a.missOwnN ? a.missOwnSame / a.missOwnN : null, missN: a.missN, plotFromIneq: a.plotFromIneq });
  return { quick: fmt(A.quick), both: fmt(A.both) };
}

const pct = (x) => (x * 100).toFixed(1) + '%';
function tableRows(label, r) {
  return ['quick', 'both'].map((w) => {
    const x = r[w];
    return { setting: label, run: w === 'quick' ? 'quick start' : '+ region checks', questions: x.questions.toFixed(2), cards: x.cards.toFixed(2),
      credited: x.credited.toFixed(2), falseCredit: pct(x.falseCredit), underCredit: pct(x.underCredit), levelsBelow: x.levelsBelow.toFixed(2),
      startHere: x.startHere.toFixed(2) + ' / ' + x.maxStartHere, reachLines: pct(x.reachLines), gwKnown: pct(x.gwKnown), gwAll: pct(x.gwAll), realGap: pct(x.realGap),
      missBranch: x.missBranch === null ? '' : pct(x.missBranch) + ' / ' + (x.missOwnBranch === null ? '' : pct(x.missOwnBranch)), plotFromIneq: w === 'quick' ? String(x.plotFromIneq) : '' };
  });
}
// the full check-up (17 questions) on the same honest students, for comparison
function fullRow(S, n) {
  const N = n || 600, rnd = makeRng(11), PF = G.plan(cat, D.problems, { items: ITEMS });
  let q = 0, cred = 0;
  for (let i = 0; i < N; i++) {
    const knows = student(S.P, rnd, false, false);
    let st = G.init(), x;
    while ((x = G.next(PF, st)) !== null) st = G.answer(PF, st, x, knows.has(x));
    q += st.asked.length; cred += G.result(PF, st).known.length;
  }
  return { questions: q / N, credited: cred / N };
}

module.exports = { SETTINGS, setup, row, tableRows, fullRow, walk, student, makeRng, cat, pct, PROOF_ON, PROOF_MODEL };

// The bars of step N (the owner's decisions), on one setup: [{ bar, value, need, pass, hard }]. `hard`: a failure the
// prompt says fails the test (test/diagnostic.js fails on a hard miss unless the PR's table of misses lists it).
function bars(S, n) {
  const N = n || 600, H = row(S, 'honest', { n: N, checkSingle: true });
  const kinds = [['over', {}], ['under', {}], ['honest', { noise: true }], ['over', { noise: true }], ['under', { noise: true }]];
  const others = kinds.map(([k, o]) => ({ k: k + (o.noise ? ' noisy' : ''), r: row(S, k, Object.assign({ n: N, checkSingle: true }, o)), noise: !!o.noise }));
  const none = row(S, 'honest', { n: Math.min(N, 200), nothing: true });
  const full = fullRow(S, N);
  const quiet = [H].concat(others.filter((o) => !o.noise).map((o) => o.r));
  const noisy = others.filter((o) => o.noise);
  const maxNoisy = (w) => noisy.reduce((m, o) => Math.max(m, o.r[w].falseCredit), 0);
  const single = H.quick.single + others.reduce((m, o) => m + o.r.quick.single, 0);
  const rows = [];
  SIM_ROWS(rows, 'honest', H); others.forEach((o) => SIM_ROWS(rows, o.k, o.r)); SIM_ROWS(rows, 'knows almost nothing', none);
  rows.push({ setting: 'honest', run: 'full check-up', questions: full.questions.toFixed(2), cards: '0', credited: full.credited.toFixed(2) });
  const out = [
    { bar: 'Skills credited, quick start (honest)', value: H.quick.credited.toFixed(2), need: '≥ 7', pass: H.quick.credited >= 7 },
    { bar: 'Skills credited, quick start + region checks (honest; full check-up ' + full.credited.toFixed(2) + ')', value: H.both.credited.toFixed(2), need: '≥ 10', pass: H.both.credited >= 10 },
    { bar: 'Know lin-two-step, start in Ground work at a skill they know (honest)', value: pct(H.quick.gwKnown) + ' (every Ground work start: ' + pct(H.quick.gwAll) + ')', need: '≤ 5%', pass: H.quick.gwKnown <= 0.05, hard: true },
    { bar: 'Reach Lines and graphs (honest)', value: pct(H.quick.reachLines), need: '≥ 60%', pass: H.quick.reachLines >= 0.6 },
    { bar: 'Start here is a real gap (honest)', value: pct(H.quick.realGap), need: '≥ 90%', pass: H.quick.realGap >= 0.9 },
    { bar: 'Levels below the frontier (honest, mean)', value: H.quick.levelsBelow.toFixed(2), need: '≤ 1.0', pass: H.quick.levelsBelow <= 1, hard: true },
    { bar: 'False credit with no noise (every kind, with region checks too)', value: String(quiet.reduce((m, r) => m + r.quick.falseN + r.both.falseN, 0)), need: '0', pass: quiet.every((r) => r.quick.falseN === 0 && r.both.falseN === 0), hard: true },
    { bar: 'False credit with noise, quick start (worst kind)', value: pct(maxNoisy('quick')), need: '≤ 2%', pass: maxNoisy('quick') <= 0.02, hard: true },
    { bar: 'False credit with noise, with region checks (worst kind)', value: pct(maxNoisy('both')), need: '≤ 2%', pass: maxNoisy('both') <= 0.02, hard: true },
    { bar: 'A single miss or "Not sure" decides more than one skill', value: String(single), need: '0', pass: single === 0, hard: true },
    { bar: 'Knows almost nothing: a done screen within 6 questions, and a Start here', value: pct(none.quick.doneShare) + ' done, ' + pct(none.quick.withStart) + ' with a Start here, at most ' + none.quick.maxQuestions + ' questions',
      need: '100%, 100%, ≤ 6', pass: none.quick.doneShare === 1 && none.quick.withStart === 1 && none.quick.maxQuestions <= 6 }
  ];
  out.rows = rows;
  return out;
}
function SIM_ROWS(rows, label, r) { tableRows(label, r).forEach((x) => rows.push(x)); }
module.exports.bars = bars;
