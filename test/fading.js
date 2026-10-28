/*
 * Checks the "Like terms practice" path (src/fading.js, V4) in Node, with no browser and no clock.
 * Usage: node test/fading.js
 *
 *  - the problems: 300 seeds per level, each readable, its tiles drawn closed and opened, within the template's
 *    sizes, the same problem for the same seed; every worked line ok in StepCheck.check in turn and the last one
 *    complete; each worked picture draws; the Finish line (line 1 of the plan) checks incomplete, puts no kind
 *    together and holds no answer term that isn't written in the problem outside parentheses; the explore panel can
 *    start from it (and from the problem itself on the parentheses levels: "Open the frame");
 *  - the worked captions: every key in English and Spanish, every placeholder filled, line numbers right, never a
 *    kind's total or the answer in words;
 *  - leaks across problems: along whole visits, no later problem is the Watch problem, has its answer, or has a kind
 *    total that is a term of any of its worked lines (the Watch problem never shows a later answer);
 *  - the path: scripted students (a climber up to mixed practice, a hint-asker, 3 flagged checks, leaving a problem,
 *    finished with hints, the quick check after 2 moves back) and random students under invariants; step() is pure;
 *  - config overrides change the behavior; the teacher summary; every fd- string has a home; plain ES5 with no DOM,
 *    clock, randomness, storage or network (src/fading.js and src/clicked.js).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const P = require('../src/pictures.js');
const E = require('../src/explore.js');
const F = require('../src/fading.js');
const PC = require('../src/pictures-config.js');
const STR = require('../src/strings.js');

let checks = 0;
const fails = [];
process.on('uncaughtException', (e) => {
  fails.forEach((f) => console.log('FAIL fading: ' + f));
  console.log('FAIL fading: the test stopped early: ' + ((e && e.stack) || e));
  process.exit(1);
});
function ok(cond, what) {
  checks++;
  if (!cond) fails.push(what);
  return !!cond;
}
const tr = (lang) => (k, p) => S.fillMessage(STR[lang][k] != null ? STR[lang][k] : '{missing:' + k + '}', p);
const tEn = tr('en'), tEs = tr('es');
const LEVELS = PC.fading.levels.map((L) => L.id);
// the generator alone, without the levels' anchors (the V5 pilot problems, checked in section 1b)
const NOANCHORS = { fading: { levels: PC.fading.levels.map((L) => Object.assign({}, L, { anchors: [] })) } };
const noAnchors = (extra) => ({ fading: Object.assign({}, NOANCHORS.fading, extra || {}) });
const termKey = (t) => t.power + ':' + t.value.n + '/' + t.value.d;
const bodyOf = (text) => S.terms(S.analyzeProblem(text).body);
const answerKeys = (text) => bodyOf(text).sides[0].likes.filter((L) => L.total.n !== 0).map((L) => L.power + ':' + L.total.n + '/' + L.total.d);
function flatParams(params, out) {
  Object.keys(params || {}).forEach((k) => {
    const v = params[k];
    if (v && typeof v === 'object' && v.key) flatParams(v.params, out);
    else out.push([k, String(v)]);
  });
  return out;
}

// -------------------------------------------------------------------------------- 1. the problems
const stats = { problems: 0, lines: 0, pictures: 0 };
LEVELS.forEach((lv) => {
  const L = PC.fading.levels.find((x) => x.id === lv), tpl = PC.fading.templates[L.template];
  const maxC = { 0: 0, 1: 0, 2: 0 };
  tpl.first.concat(tpl.minus || []).forEach((s) => { maxC[s.p] = Math.max(maxC[s.p], s.c[1]); });
  for (let seed = 1; seed <= 300; seed++) {
    const g = F.generate(lv, seed, null, { config: NOANCHORS }), w = `${lv} seed ${seed}`;
    if (!ok(g.ok, `${w}: makes a problem (${g.reason})`)) continue;
    const p = g.problem;
    stats.problems++;
    const again = F.generate(lv, seed, null, { config: NOANCHORS });
    ok(again.ok && again.problem.text === p.text, `${w}: the same seed makes the same problem`);
    const A = S.analyzeProblem(p.text);
    ok(A.ok && A.kind === 'expr' && A.verb === 'simplify' && /^Simplify /.test(p.text), `${w}: ${p.text} is a Simplify problem`);
    const T = S.terms(A.body);
    ok(T.ok && T.variables.length === 1, `${w}: one letter`);
    ok(P.tiles(T, { state: 'written' }).ok && P.tiles(T, { state: 'opened' }).ok, `${w}: the tiles draw closed and opened`);
    T.sides[0].terms.forEach((t) => ok(Math.abs(t.coef.n) <= maxC[t.power] && t.coef.d === 1 && t.coef.n !== 0, `${w}: ${t.text} is within the template's sizes`));
    ok(T.sides[0].likes.every((K) => K.total.n !== 0 && K.termIds.length >= 2), `${w}: every kind has 2 or more terms and none adds up to 0`);
    if (lv === 'minus-group' || lv === 'poly-sub') ok(T.sides[0].groups.some((gr) => gr.factor.n === -1), `${w}: a minus before parentheses`);
    else ok(!T.sides[0].groups.length, `${w}: no parentheses`);
    if (lv !== 'minus-group' && lv !== 'poly-sub') ok(T.sides[0].terms.filter((t) => t.value.n < 0).length >= tpl.minNegative, `${w}: at least ${tpl.minNegative} negative term`);
    // the worked lines, each ok in turn, the last complete
    const lines = [];
    p.lines.forEach((l, i) => {
      lines.push(l.text);
      const c = S.check(p.text, lines);
      ok(c.ok && c.lines[i].status === 'ok', `${w}: worked line ${i + 1} "${l.text}" is ok`);
      if (i === p.lines.length - 1) ok(c.state === 'complete', `${w}: the last worked line is complete (${c.state})`);
      else ok(c.state === 'incomplete', `${w}: worked line ${i + 1} is not the end`);
      stats.lines++;
      // its picture draws
      const sc = l.model ? P[l.model](S.terms(l.line), l.opts) : null;
      ok(sc && sc.ok, `${w}: the picture of worked line ${i + 1} (${l.model}) draws`);
      if (sc && sc.ok) stats.pictures++;
      ok(l.marks.every((id) => S.terms(l.line).sides[0].terms.some((t) => t.id === id)), `${w}: worked line ${i + 1} outlines terms of its picture`);
      // captions: in both languages, placeholders filled, line numbers right, never a total
      l.caption.forEach((cap) => {
        const en = P.words([cap], tEn), es = P.words([cap], tEs);
        ok(typeof STR.en[cap.key] === 'string' && typeof STR.es[cap.key] === 'string', `${w}: caption ${cap.key} is in English and Spanish`);
        ok(!/\{[\w:.-]+\}|undefined|NaN|null|\[object/.test(en + es), `${w}: ${cap.key} fills every placeholder (${en})`);
        if (cap.params.n != null) ok(cap.params.n === i + 1, `${w}: ${cap.key} names line ${i + 1} (${cap.params.n})`);
        flatParams(cap.params, []).forEach(([k]) => ok(k === 'n' || k === 'letter', `${w}: ${cap.key} holds only line numbers and tile names (${k})`));
      });
    });
    ok(p.lines[p.lines.length - 1].caption.some((c) => c.key === 'fd-w-done'), `${w}: the last worked line says it is finished`);
    ok(p.lines.filter((l) => l.step === 'open').length === (T.sides[0].groups.length ? 1 : 0), `${w}: one line opens the parentheses`);
    // the Finish line
    const pc = S.check(p.text, [p.prefill]);
    ok(p.prefill === p.lines[0].text && pc.state === 'incomplete', `${w}: the Finish line is line 1 of the plan and not the end (${pc.state})`);
    const Tp = S.terms(pc.lines[0]), opened = p.lines[0].step === 'open' ? Tp : S.terms(P.symbols(T, { state: 'opened' }).joined);
    ok(Tp.sides[0].terms.length === opened.sides[0].terms.length, `${w}: the Finish line puts no kind together`);
    const ans = answerKeys(p.text), outside = T.sides[0].terms.filter((t) => !t.group).map(termKey);
    Tp.sides[0].terms.forEach((t) => ok(!ans.includes(termKey(t)) || outside.includes(termKey(t)), `${w}: the Finish line's ${t.text} is not an answer term the problem doesn't show`));
    ok(E.eligible(p.text, [p.prefill]).ok, `${w}: the explore panel can start from the Finish line`);
    if (T.sides[0].groups.length) ok(E.eligible(p.text, []).ok, `${w}: the explore panel can start from the problem (Open the frame)`);
  }
});

// -------------------------------------------------------------------------------- 1b. the anchors (V5 pilot problems)
// Every anchor is a pilot problem of src/problems.js; on its own each one is used (it passes every check of a level's
// problem); along a visit, each level's first problems are its anchors in order.
{
  const D = require('../src/problems.js');
  const pilots = D.problems.filter((p) => p.pilot);
  PC.fading.levels.forEach((L) => {
    L.anchors.forEach((text) => {
      ok(pilots.some((p) => p.text === text), `anchors: ${text} is a pilot problem`);
      const one = { fading: { levels: PC.fading.levels.map((M) => Object.assign({}, M, { anchors: M.id === L.id ? [text] : [] })) } };
      const g = F.generate(L.id, 1, null, { config: one });
      ok(g.ok && g.problem.anchor && g.problem.text === text, `anchors: ${text} passes the ${L.id} checks (${g.reason || ''})`);
    });
  });
  // the pilot problems the path can open (+1 or −1 before parentheses) are all anchors somewhere
  const used = [].concat(...PC.fading.levels.map((L) => L.anchors));
  pilots.forEach((p) => {
    const w = F.worked(p.text);
    ok(used.includes(p.text) === w.ok, `anchors: pilot ${p.id} (${p.text}) is ${w.ok ? '' : 'not '}an anchor, as the path can${w.ok ? '' : "'t"} work it`);
  });
  // a visit climbing with no help meets the anchors first
  const h0 = F.init({ seed: 5 });
  let st = h0, first = {};
  for (let i = 0; i < 40; i++) {
    const p = st.problem;
    if (p && !first[p.level + '/' + p.stage]) first[p.level + '/' + p.stage] = p.text;
    const ev = !p ? { type: 'start' } : st.stage === 'worked' ? { type: 'myTurn' } : { type: 'next', result: { finished: true, hintLevel: 0, flaggedChecks: 0, help: [] } };
    st = F.step(st, ev).state;
  }
  ok(first['like-x/worked'] === PC.fading.levels[0].anchors[0] && first['like-x/partial'] === PC.fading.levels[0].anchors[1] && first['like-x/fresh'] === PC.fading.levels[0].anchors[2],
    `anchors: level 1 Watch, Finish and On your own are the first three anchors (${JSON.stringify(first)})`);
  ok(first['poly-sub/partial'] && /^Subtract/.test(first['poly-sub/partial']), `anchors: the "Subtract A from B" pilot is a Finish problem of level 4 (${first['poly-sub/partial']})`);
}

// -------------------------------------------------------------------------------- 1c. the picture after the last Watch line
// Once a worked problem is finished, the page draws a second picture from the finished line itself (the last line's
// model with no terms outlined), so the picture and the line agree: for the first Watch problem (level 1's first anchor,
// whatever the seed) its words are "8 x tiles. 8 unit tiles." Every level's first problem has such a picture, and its
// words name only the finished line's terms.
{
  const picAfter = (p) => {
    const last = p.lines[p.lines.length - 1], T = S.terms(last.text);
    const sc = last.model && T.ok ? P[last.model](T, Object.assign({ width: 324 }, last.opts || {})) : null;
    return sc && sc.ok ? { en: P.words(sc.text, tEn), es: P.words(sc.text, tEs), line: last.text } : null;
  };
  [1, 7, 71, 2147483646].forEach((seed) => {
    const g = F.generate(LEVELS[0], seed, null);
    const pic = g.ok ? picAfter(g.problem) : null;
    ok(g.ok && g.problem.text === PC.fading.levels[0].anchors[0], `pic-after: the first Watch problem is the first anchor for seed ${seed} (${g.ok ? g.problem.text : g.reason})`);
    ok(pic && pic.line === '8x + 8' && pic.en === 'Algebra tiles. 8 x tiles. 8 unit tiles.', `pic-after: the last picture of the first Watch problem says "8 x tiles. 8 unit tiles." (${JSON.stringify(pic)})`);
    ok(pic && pic.es === 'Fichas de álgebra. 8 fichas de x. 8 fichas de 1.', `pic-after: the same in Spanish (${pic && pic.es})`);
  });
  LEVELS.forEach((lv) => {
    const g = F.generate(lv, 1, null), pic = g.ok ? picAfter(g.problem) : null;
    ok(pic, `pic-after: ${lv}'s first problem has a picture of its finished line (${g.ok ? g.problem.text : g.reason})`);
    if (!pic) return;
    const T = S.terms(pic.line), counts = T.sides[0].terms.map((t) => String(Math.abs(t.coef.n)));
    const nums = (pic.en.match(/\d+/g) || []);
    ok(nums.length === counts.length && nums.every((n) => counts.includes(n)), `pic-after: ${lv}'s picture names only the finished line's terms (${pic.en} for ${pic.line})`);
  });
}

// -------------------------------------------------------------------------------- 2. the path, by events
function harness(opts) {
  const h = { st: F.init(opts || { seed: 7 }), problems: [], says: [], effects: [], prereqs: [] };
  h.send = function (ev) {
    const before = JSON.stringify(h.st), r = F.step(h.st, ev);
    ok(JSON.stringify(h.st) === before, `path: step(${ev.type}) changed the state it was given`);
    h.st = r.state;
    r.effects.forEach((e) => {
      h.effects.push(e);
      if (e.type === 'setProblem') {
        h.problems.push(e);
        ok(typeof e.text === 'string' && S.analyzeProblem(e.text).ok, `path: setProblem ${e.text} reads`);
        ok(e.prefill.length === 0 || e.stage === 'partial', `path: a line is done for the student only in Finish (${e.stage})`);
        ok(e.pictures === (e.stage === 'partial') && e.cards === (e.stage === 'partial'), `path: pictures and cards only in Finish (${e.stage})`);
        ok(e.hintWaits === (e.stage === 'fresh'), `path: the hint waits only On your own (${e.stage})`);
        ok(Array.isArray(e.skills) && e.skills.length > 0, 'path: each problem carries skill ids');
      } else if (e.type === 'say') {
        h.says.push(e);
        ok(typeof STR.en[e.key] === 'string' && typeof STR.es[e.key] === 'string', `path: ${e.key} is in English and Spanish`);
        const en = P.words([e], tEn), es = P.words([e], tEs);
        ok(!/\{[\w:.-]+\}|undefined|NaN|null|\[object/.test(en + es), `path: ${e.key} fills every placeholder (${en} / ${es})`);
      } else if (e.type === 'prereq') h.prereqs.push(e);
      else ok(['reveal', 'focus', 'record'].includes(e.type), `path: known effect ${e.type}`);
    });
    return r;
  };
  h.v = () => F.view(h.st);
  h.watch = function () { let n = 0; while (h.v().worked && !h.v().worked.done && n++ < 20) h.send({ type: 'reveal' }); return h.send({ type: 'myTurn' }); };
  h.next = (result) => h.send({ type: 'next', result: Object.assign({ finished: true, hintLevel: 0, flaggedChecks: 0, help: [] }, result || {}) });
  h.where = () => h.v().levelId + '/' + h.v().stage;
  return h;
}
const say = (r) => r.effects.filter((e) => e.type === 'say').map((e) => e.key);
{
  // Watch, step by step
  const h = harness({ seed: 11 });
  const r0 = h.send({ type: 'start' });
  ok(h.where() === 'like-x/worked' && h.problems.length === 1, `path: starts at level 1, Watch (${h.where()})`);
  ok(r0.effects.some((e) => e.type === 'focus' && e.target === 'next-step'), 'path: focus on Next step');
  ok(!h.send({ type: 'start' }).effects.length, 'path: a second start does nothing');
  const total = h.v().worked.total;
  ok(total >= 2 && h.v().worked.shown === 0, 'path: nothing is shown before Next step');
  const r1 = h.send({ type: 'reveal' });
  ok(r1.effects[0].type === 'reveal' && r1.effects[0].index === 0, 'path: Next step puts line 1 on first');
  ok(say(r1)[0] === 'fd-step' && say(r1).includes('fd-w-group'), `path: then "Step 1 of n." and its caption (${say(r1).join(', ')})`);
  ok(h.next().effects.length === 0, 'path: Next problem does nothing in Watch');
  for (let i = 1; i < total; i++) h.send({ type: 'reveal' });
  ok(h.v().worked.done && h.effects.filter((e) => e.type === 'focus').pop().target === 'my-turn', 'path: after the last step, focus on My turn');
  ok(h.send({ type: 'reveal' }).effects.length === 0, 'path: Next step after the end does nothing');
  h.send({ type: 'myTurn' });
  ok(h.where() === 'like-x/partial' && h.problems[1].prefill.length === 1, `path: My turn moves to Finish with line 1 done (${h.where()})`);
  ok(h.st.history.some((x) => x.kind === 'watched' && !x.early), 'path: the teacher record has the whole worked example');
  // a student who presses My turn early
  const h2 = harness({ seed: 12 });
  h2.send({ type: 'start' }); h2.send({ type: 'reveal' }); h2.send({ type: 'myTurn' });
  ok(h2.st.history.some((x) => x.kind === 'watched' && x.early && x.shown === 1), 'path: My turn early is recorded');
}
{
  // the climber: every problem finished with no help, up to mixed practice
  const h = harness({ seed: 21 });
  h.send({ type: 'start' });
  const seen = [];
  LEVELS.forEach((lv, i) => {
    ok(h.where() === lv + '/worked', `climber: level ${i + 1} starts with Watch (${h.where()})`);
    h.watch();
    const L = PC.fading.levels[i];
    L.finish.forEach((kind, k) => {
      ok(h.where() === lv + '/partial' && h.v().finishKind === kind, `climber: ${lv} Finish ${k + 1} is ${kind} (${h.v().finishKind})`);
      ok((h.problems[h.problems.length - 1].prefill.length === 1) === (kind === 'first-line'), `climber: ${lv} Finish ${k + 1} has ${kind === 'first-line' ? 'line 1 done' : 'nothing done'}`);
      const r = h.next();
      ok(say(r)[0] === (k + 1 < L.finish.length ? 'fd-again-partial' : 'fd-up-fresh'), `climber: ${lv} after Finish ${k + 1} (${say(r)})`);
    });
    ok(h.where() === lv + '/fresh', `climber: ${lv} then On your own (${h.where()})`);
    const r = h.next();
    seen.push(say(r)[0]);
  });
  ok(seen.slice(0, 3).every((k) => k === 'fd-up-level') && seen[3] === 'fd-last', `climber: up a level 3 times, then every level done (${seen.join(', ')})`);
  ok(h.v().mixed && h.v().stage === 'fresh' && h.v().name.key === 'fd-level-mixed', 'climber: mixed practice, On your own');
  const lvls = new Set();
  for (let i = 0; i < 12; i++) { h.next(); lvls.add(h.problems[h.problems.length - 1].levelId); ok(h.v().stage === 'fresh', 'climber: mixed stays On your own'); }
  ok(lvls.size >= 3, `climber: mixed practice draws from the levels (${[...lvls].join(', ')})`);
  ok(F.teacherSummary(h.st).path.startsWith('Path: Mixed practice'), 'climber: the teacher sees mixed practice');
  // no problem twice in a visit
  const bodies = h.problems.map((p) => S.terms(S.analyzeProblem(p.text).body).normalized);
  ok(new Set(bodies).size === bodies.length, 'climber: no problem twice in one visit');
}
{
  // On your own with a hint: back to Finish; Finish with hint 3: back to Watch; 2 moves back: a quick check
  const h = harness({ seed: 31 });
  h.send({ type: 'start' }); h.watch(); h.next();
  ok(h.where() === 'like-x/fresh', 'hint-asker: reaches On your own');
  let r = h.next({ hintLevel: 1, help: ['hint-1'] });
  ok(h.where() === 'like-x/partial' && say(r)[0] === 'fd-back-partial', `hint-asker: a hint On your own goes back to Finish (${h.where()})`);
  ok(!h.prereqs.length, 'hint-asker: no quick check after 1 move back');
  r = h.next({ hintLevel: 3, help: ['hint-1', 'hint-2', 'hint-3'] });
  ok(h.where() === 'like-x/worked' && say(r)[0] === 'fd-back-worked', `hint-asker: hint 3 in Finish goes back to Watch (${h.where()})`);
  ok(h.prereqs.length === 1 && h.prereqs[0].family === PC.fading.prereq.checks['like-x'], 'hint-asker: after 2 moves back, one quick check about the level');
  h.send({ type: 'prereqAnswer', id: 'integer-subtraction', skill: 'found-integer-add-sub', label: 'What is 5 − 8?', right: false });
  ok(F.teacherSummary(h.st).rows.some((x) => /Quick check “What is 5 − 8\?”: not yet \(found-integer-add-sub\)/.test(x)), 'hint-asker: the quick check is in the teacher rows with its skill id');
  h.watch();
  h.next({ hintLevel: 3 });
  h.watch();
  ok(h.prereqs.length === 1, 'hint-asker: one quick check per level');
}
{
  // 3 flagged checks; leaving a problem; finished with hints (again, once)
  const h = harness({ seed: 41 });
  h.send({ type: 'start' }); h.watch();
  h.next({ flaggedChecks: 3 });
  ok(h.where() === 'like-x/worked', `flagged: 3 flagged checks in Finish go back to Watch (${h.where()})`);
  h.watch();
  let r = h.next({ hintLevel: 1, help: ['hint-1'] });
  ok(h.where() === 'like-x/partial' && say(r)[0] === 'fd-again-partial', 'finished with a hint: one more Finish like it');
  r = h.next({ hintLevel: 2, help: ['hint-1', 'hint-2'] });
  ok(h.where() === 'like-x/fresh' && say(r)[0] === 'fd-up-fresh', 'finished with hints again: on to On your own (again only once)');
  r = h.next({ finished: false });
  ok(h.where() === 'like-x/partial' && say(r)[0] === 'fd-back-partial', 'leaving On your own unfinished: back to Finish');
  r = h.next({ finished: false });
  ok(h.where() === 'like-x/partial' && !say(r).length, 'leaving Finish unfinished: another Finish, with no message');
  h.next(); r = h.next({ flaggedChecks: 3 });
  ok(h.where() === 'like-x/partial', 'On your own with 3 flagged checks: back to Finish');
  h.next(); r = h.next({ flaggedChecks: 2 });
  ok(h.where() === 'like-x2/worked', 'On your own with 2 flagged lines fixed alone and no hint: up a level');
  ok(F.teacherSummary(h.st).rows.some((x) => /finished without help, 2 checks flagged a line → up a level/.test(x)), 'flagged: the teacher row says lines were fixed alone');
}
{
  // random students: random events, invariants after each
  let seed = 99;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  let events = 0;
  for (let run = 0; run < 60; run++) {
    const h = harness({ seed: 1000 + run });
    h.send({ type: 'start' });
    for (let i = 0; i < 40; i++) {
      const x = rnd(), ev = x < 0.3 ? { type: 'reveal' } : x < 0.4 ? { type: 'myTurn' } : x < 0.95 ? { type: 'next', result: { finished: rnd() < 0.7, hintLevel: Math.floor(rnd() * 4), flaggedChecks: Math.floor(rnd() * 4), help: rnd() < 0.3 ? ['card'] : [] } } : { type: 'prereqAnswer', id: 'meaning-3x', right: rnd() < 0.5 };
      h.send(ev);
      events++;
      const v = h.v();
      ok(v.level >= 0 && v.level < LEVELS.length && ['worked', 'partial', 'fresh'].includes(v.stage), `random: a known place (${v.level}, ${v.stage})`);
      ok(!!v.problem, 'random: always a problem');
      if (v.worked) ok(v.worked.shown <= v.worked.total, 'random: never more worked lines than the plan');
    }
    ok(h.st.failed === 0, `random ${run}: every problem could be made`);
  }
  stats.events = events;
}

{
  // review fixes: hints in Finish on a level with two Finish problems still reach the one with nothing done; lines
  // the pictures wrote in Finish count like a hint; a path with no problem tries again on Next problem
  const h = harness({ seed: 81, config: { fading: { levels: [PC.fading.levels[2]] } } });
  h.send({ type: 'start' }); h.watch();
  ok(h.v().finishKind === 'first-line', 'finish order: Finish 1 has line 1 done');
  h.next({ hintLevel: 1, help: ['hint-1'] });
  ok(h.v().finishKind === 'first-line' && h.where() === 'minus-group/partial', 'finish order: with a hint, one more like it');
  h.next({ hintLevel: 1, help: ['hint-1'] });
  ok(h.v().finishKind === 'none' && h.where() === 'minus-group/partial', `finish order: with hints again, the Finish with nothing done (not straight On your own) (${h.v().finishKind})`);
  h.next({ hintLevel: 1, help: ['hint-1'] });
  ok(h.where() === 'minus-group/fresh', 'finish order: then On your own');
  const hp = harness({ seed: 82 });
  hp.send({ type: 'start' }); hp.watch();
  const r = hp.next({ help: ['pictures-wrote'] });
  ok(hp.where() === 'like-x/partial' && say(r)[0] === 'fd-again-partial', 'Finish with lines the pictures wrote: one more like it, not up');
  const hf = harness({ seed: 83, config: noAnchors({ tries: 0 }) });
  hf.send({ type: 'start' });
  hf.st.cfg.tries = 60; hf.st.over.fading.tries = 60;
  hf.st.stage = 'partial';
  hf.next();
  ok(!!hf.st.problem && hf.problems.length === 1, 'a path left with no problem makes one on Next problem');
}

// -------------------------------------------------------------------------------- 3. leaks across problems
// The Watch problem of a level is not a later problem, its answer is not a later answer, and no term of its worked
// lines is a kind total of a later problem at any level.
{
  let pairs = 0;
  for (let run = 0; run < 25; run++) {
    const h = harness({ seed: 500 + run });
    h.send({ type: 'start' });
    const workedTerms = {}, answers = new Set(), bodies = new Set();
    let n = 0;
    while (!h.v().mixed && n++ < 60) {
      const cur = h.st.problem, ans = answerKeys(cur.text), body = bodyOf(cur.text).normalized, lv = cur.level;
      workedTerms[lv] = workedTerms[lv] || new Set();
      ans.forEach((a) => ok(!workedTerms[lv].has(a), `leak ${run}: ${cur.text} has the kind total ${a}, a term of an earlier worked example at its level`));
      ok(!answers.has(ans.join(' ')), `leak ${run}: ${cur.text} has an earlier problem's answer`);
      ok(!bodies.has(body), `leak ${run}: ${cur.text} came before`);
      pairs++;
      answers.add(ans.join(' ')); bodies.add(body);
      if (h.v().stage === 'worked') {
        bodyOf(cur.text).sides[0].terms.forEach((t) => workedTerms[lv].add(termKey(t)));
        cur.lines.forEach((l) => S.terms(l.text).sides[0].terms.forEach((t) => workedTerms[lv].add(termKey(t))));
        h.watch();
      } else h.next(run % 3 === 0 && h.v().stage === 'fresh' && n < 8 ? { hintLevel: 1, help: ['hint-1'] } : {});
    }
    ok(h.st.relaxed === 0, `leak ${run}: no rule was relaxed to make a problem (${h.st.relaxed})`);
  }
  stats.leakPairs = pairs;
}

// -------------------------------------------------------------------------------- 4. config overrides
{
  const run = (config, steps) => { const h = harness({ seed: 61, config }); h.send({ type: 'start' }); h.watch(); steps(h); return h; };
  let h = run({ fading: { partial: { again: 0 } } }, (x) => x.next({ hintLevel: 1, help: ['hint-1'] }));
  ok(h.where() === 'like-x/fresh', 'config: partial.again 0 goes straight On your own after a finish with hints');
  h = run({ fading: { fresh: { upWithoutHelp: 2 } } }, (x) => { x.next(); x.next(); });
  ok(h.where() === 'like-x/fresh', 'config: fresh.upWithoutHelp 2 needs a second problem on your own');
  h.next();
  ok(h.where() === 'like-x2/worked', 'config: and moves up after it');
  h = run({ fading: { fresh: { backOnHint: false } } }, (x) => { x.next(); x.next({ hintLevel: 1, help: ['hint-1'] }); });
  ok(h.where() === 'like-x/fresh', 'config: fresh.backOnHint false keeps a hint On your own');
  h = run({ fading: { partial: { backHintLevel: 2 } } }, (x) => x.next({ hintLevel: 2 }));
  ok(h.where() === 'like-x/worked', 'config: partial.backHintLevel 2 goes back to Watch at hint 2');
  h = run({ fading: { prereq: { afterMovesBack: 1 } } }, (x) => x.next({ hintLevel: 3 }));
  ok(h.prereqs.length === 1, 'config: prereq.afterMovesBack 1 asks after the first move back');
  h = run({ fading: { afterLast: 'stay', levels: [PC.fading.levels[0]] } }, (x) => { x.next(); x.next(); });
  ok(!h.v().mixed && h.where() === 'like-x/fresh' && h.says.some((s) => s.key === 'fd-up-level-stay'), 'config: afterLast stay keeps the last level');
  const w1 = F.worked('Simplify 7x − 4 + 5x + 2', { config: { fading: { worked: { groupLine: false } } } });
  ok(w1.ok && !w1.lines.some((l) => l.step === 'group') && w1.lines.length === 2, 'config: worked.groupLine false writes no grouping line');
  // then line 1 puts a kind together, so it can't be a Finish line: no problem is made for a 'first-line' Finish
  ok(!F.generate('like-x', 5, null, { config: noAnchors({ worked: { groupLine: false } }) }).ok, 'config: with no grouping line, no Finish line that gives away a total');
  const g2 = F.generate('like-x', 5, null, { config: { fading: { worked: { groupOrder: 'written' } } } });
  ok(g2.ok, 'config: worked.groupOrder written works');
  const anchor = 'Simplify 6x + 2 − 4x + 5';
  const g3 = F.generate('like-x', 5, null, { config: { fading: { levels: [{ id: 'like-x', template: 'like-x', finish: ['first-line'], skills: ['found-combine-like-terms'], anchors: [anchor] }] } } });
  ok(g3.ok && g3.problem.anchor && g3.problem.text === anchor, 'config: a level\'s anchors come first');
  const g4 = F.generate('like-x', 5, { bodies: [S.terms('6x + 2 - 4x + 5').normalized] }, { config: { fading: { levels: [{ id: 'like-x', template: 'like-x', finish: ['first-line'], skills: ['x'], anchors: [anchor] }] } } });
  ok(g4.ok && !g4.problem.anchor, 'config: an anchor already used this visit is skipped');
  const g5 = F.generate('like-x', 5, null, { config: noAnchors({ templates: { 'like-x': { first: [{ p: 1, c: [11, 12], sign: '+' }, { p: 0, c: [1, 2] }, { p: 1, c: [1, 2] }, { p: 0, c: [1, 2] }] } } }) });
  ok(g5.ok && S.terms(S.analyzeProblem(g5.problem.text).body).sides[0].terms[0].coef.n >= 11, 'config: templates decide the sizes');
  const g6 = F.generate('like-x', 5, null, { config: noAnchors({ tries: 0 }) });
  ok(!g6.ok, 'config: tries 0 makes nothing');
  h = harness({ seed: 1, config: noAnchors({ tries: 0 }) });
  h.send({ type: 'start' });
  ok(h.st.failed === 1 && F.teacherSummary(h.st).rows.some((x) => /No new problem could be made/.test(x)), 'config: a level with no problem is said in the teacher rows');
  ok(F.generate('nope', 1, null).reason === 'level', 'generate: an unknown level is refused');
  // a problem shown worked elsewhere (the AI coach's example) is avoided from then on
  const ha = harness({ seed: 3 });
  ha.send({ type: 'start' });
  const next = F.generate('like-x', 0, null);
  ha.send({ type: 'avoid', text: 'Simplify 7x − 4 + 5x + 2' });
  ok(ha.st.avoid.bodies.includes(S.terms('7x - 4 + 5x + 2').normalized) && ha.st.avoid.answers.includes('0:-2/1 1:12/1'), 'avoid: the example and its answer are avoided');
  ok(ha.send({ type: 'avoid', text: 'Solve x + 1 = 2' }).effects.length === 0 && next.ok, 'avoid: an equation changes nothing');
  ok(!F.worked('Solve x + 2 = 5').ok && !F.worked('Simplify 3(x − 4) + 2x').ok, 'worked: only Simplify problems with +1 or −1 before parentheses');
}

// -------------------------------------------------------------------------------- 5. the teacher summary and strings
{
  const h = harness({ seed: 71 });
  h.send({ type: 'start' }); h.watch(); h.next({ hintLevel: 1, help: ['hint-1'] });
  const s = F.teacherSummary(h.st);
  ok(/^Path: Level 1 of 4 \(Terms with x and numbers\), Finish\.$/.test(s.path), `teacher: the path line (${s.path})`);
  ok(s.rows[0].startsWith('Watched a worked example') && /Finish \(Terms with x and numbers\): finished with help, hints up to 1 → one more like it/.test(s.rows[1]), `teacher: the rows (${s.rows.join(' | ')})`);
  ok(F.teacherSummary(F.init()).path === '' || F.teacherSummary(F.init()).path.startsWith('Path:'), 'teacher: a new visit');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'fading.js'), 'utf8');
  const used = new Set((src.match(/'fd-[a-z0-9-]*[a-z0-9]'/g) || []).map((x) => x.slice(1, -1)));
  ['fd-stage-worked', 'fd-stage-partial', 'fd-stage-fresh'].concat(LEVELS.map((l) => 'fd-level-' + l)).forEach((k) => used.add(k));
  // shown by the page (src/app.js)
  const PAGE = ['fd-intro', 'fd-progress', 'fd-level', 'fd-stage-now', 'fd-stage-done', 'fd-stage-later', 'fd-worked-title', 'fd-next-step', 'fd-your-turn', 'fd-badge',
    'fd-ladder-0', 'fd-next', 'fd-pic-move', 'fd-pic-after'];
  Object.keys(STR.en).filter((k) => /^fd-/.test(k)).forEach((k) => ok(used.has(k) || PAGE.includes(k), `strings: ${k} is said by src/fading.js or shown by the page`));
  [...used].concat(PAGE).forEach((k) => ok(typeof STR.en[k] === 'string' && typeof STR.es[k] === 'string', `strings: ${k} is in English and Spanish`));
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  // fd-stage-now / -done / -later are built from parts by the page ('fd-stage-' + the stage's status)
  PAGE.filter((k) => !/^fd-stage-(now|done|later)$/.test(k)).concat(['ck-why', 'ck-why-not', 'ck-why-skip', 'ck-why-aria', 'tab-path', 'lab-flip-btn'])
    .forEach((k) => ok(app.includes("'" + k + "'"), `strings: the page shows ${k}`));
  ok(app.includes("t('fd-stage-' + sg.status"), 'strings: the page builds fd-stage-now, -done and -later');
}

// -------------------------------------------------------------------------------- 6. the code itself
['fading.js', 'clicked.js'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'(?:\\.|[^'\\])*'/g, "''");
  ok(!/\b(let|const|class)\s/.test(code) && !/=>/.test(code) && !/`/.test(code) && !/\.\.\.\w/.test(code), `ES5: src/${f} uses newer syntax`);
  ok(!/\.(find|findIndex|includes|startsWith|endsWith)\(|Object\.assign|Array\.from|new (Set|Map)\b/.test(code.replace(/\bfind\(/g, 'FIND(')), `ES5: src/${f} uses newer library calls`);
  ok(!/\b(document|window|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|setTimeout|setInterval|Date|Math\.random|navigator)\b/.test(code), `src/${f} has no DOM, clock, randomness, storage or network`);
  ok(!/innerHTML/.test(code), `src/${f} has no innerHTML`);
});
ok(F.step(undefined, { type: 'nonsense' }).effects.length === 0, 'step: unknown events do nothing');

fails.forEach((f) => console.log('FAIL fading: ' + f));
console.log(`Fading path: ${stats.problems} generated problems (${stats.lines} worked lines checked ok, ${stats.pictures} pictures drawn), ${stats.leakPairs} problems through the leak checks along 25 visits, 60 random students (${stats.events} events), ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
