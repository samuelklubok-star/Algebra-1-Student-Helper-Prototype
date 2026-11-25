/*
 * Checks the like-terms explore mode (src/explore.js) in Node, with no browser and no clock.
 * Usage: node test/explore.js
 *
 *  - eligibility: a table of problems and lines, each with the reason it is or isn't offered;
 *  - the rules on their own: which picture comes next (chooseModel), what a guess shows (classifyGuess, exact
 *    counts from StepCheck.terms()), quick checks (pickPrereq: limits, x² only with x², numbers avoided), the why
 *    question (one right choice, a fixed order from the problem);
 *  - scripted students on the three practice problems and on typed ones (confident; freezes, then adds the sizes;
 *    taps a number and mixes x with x²; pauses mid-way; misses a quick check), driven only by events. A harness
 *    plays the page: it carries out the effects, checks every written line with StepCheck.check (it must be ok),
 *    sends sheetChecked after each one, draws every picture it is asked to show, and checks that
 *      - step() never changes the state it is given, and sentences come after the lines written in that step;
 *      - each zero pair writes a new line (owner decision 4) and nothing is written by anything but an action;
 *      - no total before the line: no sentence names a kind's combined total (as a term, or as the count the
 *        tiles show) and no picture shows a number line's end unless a line holding that term is on the sheet;
 *        no sentence holds the problem's answer before the sheet does;
 *      - every sentence key is in src/strings.js in English and Spanish and every {placeholder} gets filled;
 *  - random students (fixed seed; EXPLORE_FUZZ=n EXPLORE_FUZZ_SEED=s for a longer run): random taps, guesses, buttons,
 *    breaks, typed lines and Undo on generated problems, under the same harness checks;
 *  - nudges at 30 s and 60 s and none while paused or hidden; the quiet offer on an empty sheet;
 *  - quick-check limits over a visit; config overrides change the behavior; the teacher summary;
 *  - pictures for mistakes (V3, forMistake): the chooser table (the owner's examples, the practice samples, the scouts'
 *    corpus), picture leak tests for every card in English and Spanish (the student's scene as written with no group
 *    open, a number line with its end hidden and a direction-neutral range; no word, chip, label, badge, caption, DOM
 *    text or aria-label holds the corrected line, the line before simplified, the answer or a kind's total unless a
 *    sheet line holds it; StepCheck.leakCheck passes), the demo on other numbers (numbers and totals differ, the
 *    engine calls its opened line ok), a fuzz of generated slips, config overrides, every pm- caption in both languages;
 *  - src/explore.js stays plain ES5 with no DOM, clock, randomness, storage or network.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const P = require('../src/pictures.js');
const E = require('../src/explore.js');
const STR = require('../src/strings.js');

let checks = 0;
const fails = [];
// a flow that breaks can make a later step throw: report what failed up to there instead of only the stack
process.on('uncaughtException', (e) => {
  fails.forEach((f) => console.log('FAIL explore: ' + f));
  console.log('FAIL explore: the test stopped early: ' + ((e && e.stack) || e));
  process.exit(1);
});
function ok(cond, what) {
  checks++;
  if (!cond) fails.push(what);
  return !!cond;
}
const tr = (lang) => (k, p) => S.fillMessage(STR[lang][k] != null ? STR[lang][k] : '{missing:' + k + '}', p);
const tEn = tr('en'), tEs = tr('es');
const words = (e, t) => P.words([{ key: e.key, params: e.params }], t || tEn);
const trimmed = (lines) => { const out = lines.slice(); while (out.length && !String(out[out.length - 1]).trim()) out.pop(); return out; };
const sideTerms = (T) => T.sides[0].terms;

// -------------------------------------------------------------------------------- the harness (plays the page)
// kinds with 2 or more terms in the line explore starts from, with their combined totals
function kindTotals(T) {
  return T.sides[0].likes.filter((L) => L.termIds.length >= 2).map((L) => ({
    like: L.like, power: L.power, total: L.total.n, text: L.total.n ? P.termText(L.total, L.variable || 'x', L.power, 'integer') : null
  }));
}
function flatParams(params, out, pre) {
  Object.keys(params || {}).forEach((k) => {
    const v = params[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && v.key) flatParams(v.params, out, pre + k + '.');
    else if (Array.isArray(v)) v.forEach((x) => (x && x.key ? flatParams(x.params, out, pre + k + '.') : out.push([pre + k, String(x)])));
    else out.push([pre + k, String(v)]);
  });
  return out;
}
function harness(problem, opts) {
  opts = opts || {};
  const h = { problem, lines: (opts.lines || []).slice(), st: E.init({ config: opts.config }), log: [], says: [], writes: [], shows: [],
    records: [], seconds: 0, totals: null, T0: null, label: opts.label || problem, quiet: !!opts.quiet };
  const where = () => h.label + ' @' + h.log.length;
  function held(K) {
    return h.lines.some((l) => {
      const T = S.terms(l);
      if (!T.ok || T.kind !== 'expr') return false;
      const ks = sideTerms(T).filter((t) => t.like === K.like);
      if (K.total === 0) return ks.length === 0 || (ks.length === 1 && ks[0].value.n === 0);   // all gone, or the line "0"
      return ks.length === 1 && ks[0].value.n === K.total && ks[0].value.d === 1;
    });
  }
  function visibleTerms() {
    const out = new Set();
    [h.problem].concat(h.lines).forEach((l) => {
      const A = S.analyzeProblem(l), T = S.terms(A.ok && l === h.problem ? A.body : l);
      if (T.ok) sideTerms(T).forEach((t) => out.add(P.termText(t.value, t.variable, t.power, t.written)));
    });
    if (h.T0) sideTerms(h.T0).forEach((t) => out.add(P.termText(t.value, t.variable, t.power, t.written)));
    return out;
  }
  function checkSay(e) {
    ok(typeof STR.en[e.key] === 'string' && typeof STR.es[e.key] === 'string', `${where()}: say key ${e.key} is in English and Spanish`);
    const en = words(e, tEn), es = words(e, tEs);
    ok(!/\{[\w:.-]+\}|undefined|NaN|null|\[object/.test(en + ' ' + es), `${where()}: ${e.key} fills every placeholder (${en} / ${es})`);
    ok(['note', 'prompt', 'caption', 'session', 'pause', 'offer'].includes(e.slot), `${where()}: ${e.key} has a known slot (${e.slot})`);
    if (!h.totals) return;
    // no total before the line
    const flat = flatParams(e.params, [], ''), vis = visibleTerms(), heldNow = h.totals.filter(held), heldTotals = heldNow.map((K) => K.total);
    h.totals.filter((K) => !held(K)).forEach((K) => {
      flat.forEach(([name, val]) => {
        const base = name.split('.').pop();
        // not totals: the student's own guess, the letter, a line number or one written term's tiles
        if (base === 'g' || base === 'letter' || base === 'n' || (base === 'k' && e.key === 'lab-fb-terms')) return;
        if (base === 'k') {
          if ((val === P.numText({ n: K.total, d: 1 }) || val === String(K.total)) && !heldTotals.includes(K.total)) {
            ok(false, `${where()}: ${e.key} says ${name} = ${val}, the ${K.like} total, before a line holds it`);
          }
        } else if (K.text && val === K.text && !vis.has(val)) {
          ok(false, `${where()}: ${e.key} says ${K.text} (the ${K.like} total) before a line holds it`);
        }
      });
    });
    const A = S.analyzeProblem(h.problem);
    if (A.ok && A.answerText) {
      const ans = S.normalize(A.answerText), onSheet = h.lines.some((l) => S.normalize(l) === ans);
      // the answer as a whole (counts, line numbers, guesses and the letter are checked above, kind by kind)
      flat.forEach(([name, val]) => ok(onSheet || vis.has(val) || /(^|\.)(letter|n|g|k)$/.test(name) || S.normalize(val) !== ans, `${where()}: ${e.key} ${name} holds the answer before the sheet does`));
    }
    checks++;
  }
  function checkShow(e) {
    if (e.model === null) { ok(e.line === null, `${where()}: clearing the picture has no line`); return; }
    const T = S.terms(e.line);
    ok(T.ok, `${where()}: show ${e.model} gets a readable line (${e.line})`);
    if (!T.ok) return;
    const scene = P[e.model](T, e.opts);
    ok(scene.ok, `${where()}: show ${e.model} ${JSON.stringify(e.opts)} on ${e.line} draws (${scene.reason})`);
    if (e.model === 'termGroups') ok(Array.isArray(e.opts.sorted), `${where()}: term groups always show only what was sorted`);
    if (e.model === 'numberLine' && !e.aside && h.totals) {
      const K = h.totals.find((x) => x.like === e.opts.like);
      if (K && !held(K)) ok(e.opts.hideEnd === true && scene.total === null, `${where()}: the ${K.like} number line hides its end until a line holds the total`);
    }
    // a picture next to the main one (the quick check's a − b): none of its numbers is a kind's tile count yet
    if (e.aside && h.totals) {
      const ns = sideTerms(T).map((t) => Math.abs(t.value.n)).concat(T.sides[0].likes.map((L) => Math.abs(L.total.n)));
      h.totals.filter((K) => !held(K)).forEach((K) => ok(!ns.includes(Math.abs(K.total)), `${where()}: the picture next to the tiles (${e.line}) shows ${Math.abs(K.total)}, the ${K.like} tiles left, before a line holds it`));
    }
  }
  // what a quick check shows (its question, its choices, the answer to a − b) holds no kind's tile count before a
  // line holds that kind's total
  function checkPrereq() {
    const it = h.st.p && h.st.p.phase === 'prereq' ? h.st.p.prereq : null;
    if (!it || !h.totals) return;
    const nums = new Set();
    [it.label].concat((it.choices || []).map((c) => c.text)).forEach((str) => (str.match(/\d+/g) || []).forEach((d) => nums.add(Number(d))));
    if (it.input) nums.add(Math.abs(it.answer));
    h.totals.filter((K) => !held(K) && K.total !== 0).forEach((K) => ok(!nums.has(Math.abs(K.total)), `${where()}: the quick check "${it.label}" shows ${Math.abs(K.total)}, the ${K.like} tiles left, before a line holds it`));
  }
  h.send = function (ev) {
    const before = JSON.stringify(h.st);
    const r = E.step(h.st, ev);
    ok(JSON.stringify(h.st) === before, `${where()}: step(${ev.type}) changed the state it was given`);
    h.st = r.state;
    if (ev.type === 'tick') h.seconds += ev.seconds;
    h.log.push({ ev, effects: r.effects });
    const lastWrite = r.effects.map((e) => e.type).lastIndexOf('writeLine'), firstSay = r.effects.findIndex((e) => e.type === 'say');
    ok(firstSay < 0 || lastWrite < firstSay, `${where()}: sentences come after the lines written in the same step`);
    let wrote = false;
    r.effects.forEach((e) => {
      if (e.type === 'writeLine') {
        const tl = trimmed(h.lines);
        ok(e.index === (e.replace ? tl.length - 1 : tl.length), `${where()}: line ${e.index + 1} goes right after the last line`);
        tl.splice(e.index, e.replace ? 1 : 0, e.text);
        const c = S.check(h.problem, tl), ln = c.ok ? c.lines[e.index] : null;
        ok(ln && ln.status === 'ok' && (c.state === 'incomplete' || c.state === 'complete'),
          `${where()}: written line ${e.index + 1} "${e.text}" is ok in StepCheck.check (${ln && ln.status}, ${c.state})`);
        h.lines = tl;
        h.writes.push(Object.assign({ at: h.log.length - 1, ev: ev.type, state: c.state }, e));
        wrote = true;
      } else if (e.type === 'say') { checkSay(e); h.says.push(Object.assign({ at: h.log.length - 1, t: h.seconds, ev: ev.type }, e)); }
      else if (e.type === 'show') { checkShow(e); h.shows.push(Object.assign({ at: h.log.length - 1 }, e)); }
      else if (e.type === 'record') h.records.push(e.event);
      else ok(['mark', 'focus'].includes(e.type), `${where()}: known effect ${e.type}`);
    });
    if (wrote) ok(['removePair', 'removeAll', 'join', 'tap', 'pick', 'sortRest', 'openFrame'].includes(ev.type), `${where()}: only a student action writes a line (${ev.type})`);
    checkPrereq();
    if (ev.type === 'open' && h.st.p && !h.T0) { h.T0 = h.st.p.T0; h.totals = kindTotals(h.T0); }
    if (wrote) {
      const back = h.send({ type: 'sheetChecked', result: S.check(h.problem, h.lines), lines: h.lines.slice() });
      ok(!back.effects.some((e) => e.type === 'writeLine' || e.type === 'say'), `${where()}: the check after a written line changes nothing`);
    }
    return r;
  };
  h.view = () => E.view(h.st);
  h.p = () => h.st.p;
  h.terms = () => sideTerms(h.st.p.T);
  h.saidKeys = (from) => h.says.filter((s) => s.at >= (from || 0)).map((s) => s.key);
  h.lastSay = (key) => h.says.filter((s) => s.key === key).pop();
  // the student types a line on the sheet and presses Check
  h.type = function (text, index) {
    const tl = trimmed(h.lines);
    if (index == null) tl.push(text); else tl[index] = text;
    h.lines = tl;
    return h.send({ type: 'sheetChecked', result: S.check(h.problem, h.lines), lines: h.lines.slice() });
  };
  h.newProblem = function (problem, lines) { h.problem = problem; h.lines = (lines || []).slice(); h.T0 = null; h.totals = null; h.label = problem; };
  h.open = () => h.send({ type: 'open', problem: h.problem, lines: h.lines.slice(), check: S.check(h.problem, h.lines) });
  h.tick = function (n) { const out = []; for (let i = 0; i < n; i++) out.push(h.send({ type: 'tick', seconds: 1 })); return out; };
  return h;
}

// -------------------------------------------------------------------------------- scripted moves
function counts(T, like) {
  const ts = sideTerms(T).filter((t) => t.like === like);
  return { ts, total: ts.reduce((s, t) => s + t.value.n, 0), sizes: ts.reduce((s, t) => s + Math.abs(t.value.n), 0), pos: ts.some((t) => t.value.n > 0), neg: ts.some((t) => t.value.n < 0) };
}
// a guess of a given kind for the current kind, or the right one when that kind of guess can't be made here
function guessOf(h, mode) {
  const p = h.p(), T = p.T, K = p.kind, c = counts(T, K), mixed = c.pos && c.neg, nl = p.model === 'numberLine';
  let value = c.total;
  if (mode === 'added' && mixed && c.sizes !== Math.abs(c.total)) value = c.total < 0 ? -c.sizes : c.sizes;
  else if (mode === 'sign' && mixed && c.total !== 0) value = -c.total;
  else if (mode === 'mixed') {
    const other = T.sides[0].likes.find((L) => L.like !== K && L.power > 0) || T.sides[0].likes.find((L) => L.like !== K);
    if (other) value = c.total + counts(T, other.like).total;
    if (value === c.total || Math.abs(value) === Math.abs(c.total)) value = c.total;
  } else if (mode === 'terms' && c.ts.some((t) => Math.abs(t.value.n) !== 1) && c.ts.length !== Math.abs(c.total)) value = c.ts.length * (c.total < 0 && mixed ? -1 : 1);
  else if (mode === 'other') {
    // the nearest number that fits no other kind of guess
    for (let d = 1; d < 30; d++) {
      const v = c.total + (d % 2 ? (d + 1) / 2 : -d / 2), g = E.classifyGuess(T, K, nl || !mixed ? { value: v } : { count: Math.abs(v), sign: Math.sign(v) });
      if (g.cls === 'other' && (mixed || nl || Math.sign(v) === Math.sign(c.total))) { value = v; break; }
    }
  }
  if (nl) return { type: 'guess', value };
  if (!mixed && h.st.cfg.predict.signChoice !== 'always') return { type: 'guess', count: Math.abs(value) };
  return { type: 'guess', count: Math.abs(value), sign: Math.sign(value) };
}
function pickPair(h) {
  const p = h.p(), ts = h.terms().filter((t) => t.like === p.kind);
  return [ts.find((t) => t.value.n > 0), ts.find((t) => t.value.n < 0)];
}
const DEFAULT_POLICY = {
  start(h) { const t = h.terms().find((x) => x.power === 1) || h.terms().find((x) => x.power > 0); h.send({ type: 'tap', id: t.id }); },
  sort(h, pol) {
    const p = h.p(), v = h.view();
    if (pol.rest && v.controls.sortRest) { h.send({ type: 'sortRest' }); return; }
    const want = p.sortKind || p.sortNext;
    const t = h.terms().find((x) => !p.sorted.includes(x.id) && (!want || x.like === want));
    h.send({ type: 'tap', id: t.id });
  },
  guess(h, pol) { return guessOf(h, typeof pol.guessMode === 'function' ? pol.guessMode(h) : pol.guessMode || 'right'); },
  act(h, pol) {
    const v = h.view();
    if (pol.useAll && v.controls.removeAll) { h.send({ type: 'removeAll' }); return; }
    if (v.controls.removePair) {
      v.selected.forEach((id) => h.send({ type: 'pick', id }));   // let go of an earlier pick first
      const [a, b] = pickPair(h);
      h.send({ type: 'pick', id: a.id });
      h.send({ type: 'pick', id: b.id });
      const n = trimmed(h.lines).length, r = h.send({ type: 'removePair' });
      const w = r.effects.filter((e) => e.type === 'writeLine');
      if (h.st.cfg.zeroPairs.linePer === 'pair') ok(w.length === 1 && !w[0].replace && w[0].index === n, `${h.label}: a zero pair writes one new line (line ${n + 1})`);
      return;
    }
    if (v.controls.join || v.controls.nlShow) { h.send({ type: 'join' }); return; }
    // looking at term groups or shapes ("Show another way"): the next way is a picture that puts terms together
    if (v.controls.another.offered && h.p().model !== 'tiles' && h.p().model !== 'numberLine' && (h.anotherPresses = (h.anotherPresses || 0) + 1) < 8) { h.send({ type: 'another' }); return; }
    ok(false, `${h.label}: no way forward in act (${JSON.stringify(v.controls)})`);
    h.stuck = true;
  },
  prereq(h, pol) {
    const it = h.p().prereq;
    const right = pol.prereqRight !== false;
    if (it.input) return { type: 'prereqAnswer', value: right ? it.answer : it.a + it.b };
    const ch = it.choices.find((x) => !!x.right === right);
    return { type: 'prereqAnswer', choice: ch.id };
  },
  why(h, pol) {
    const q = h.p().why.q, tries = h.p().why?.tries;
    const wrongFirst = pol.why === 'wrong-then-right' && tries === 0, allWrong = pol.why === 'wrong';
    const ch = q.choices.find((x) => (wrongFirst || allWrong ? !x.right : x.right));
    return { type: 'whyChoice', choice: ch.id };
  }
};
function play(h, pol) {
  pol = Object.assign({}, pol || {});
  const P2 = Object.assign({}, DEFAULT_POLICY, pol.moves || {});
  let n = 0;
  while (h.view().phase !== 'end' && n++ < 300 && !h.stuck) {
    const ph = h.view().phase;
    if (pol.before) pol.before(h, ph);
    if (h.view().phase !== ph) continue;
    if (ph === 'flip') h.send({ type: 'openFrame' });
    else if (ph === 'start') P2.start(h, pol);
    else if (ph === 'sort') P2.sort(h, pol);
    else if (ph === 'predict') h.send(P2.guess(h, pol));
    else if (ph === 'act') P2.act(h, pol);
    else if (ph === 'prereq') h.send(P2.prereq(h, pol));
    else if (ph === 'why') h.send(P2.why(h, pol));
    else if (ph === 'type-last' && pol.typeLast) pol.typeLast(h);
    else { ok(false, `${h.label}: stuck in phase ${ph}`); return false; }
  }
  return h.view().phase === 'end';
}
// take zero pairs and put tiles together until the kind is done (a broken flow stops after 40 moves)
function actDone(h) {
  let n = 0;
  while (h.view().phase === 'act' && n++ < 40 && !h.stuck) DEFAULT_POLICY.act(h, {});
  ok(h.view().phase !== 'act', `${h.label}: the kind gets done`);
}
// on to the first guess: one kind sorted by hand, then "Sort the rest for me"
function toPredict(h) {
  let n = 0;
  while ((h.view().phase === 'start' || h.view().phase === 'sort') && n++ < 30) {
    if (h.view().phase === 'start') DEFAULT_POLICY.start(h); else DEFAULT_POLICY.sort(h, { rest: true });
  }
}
// the tile count of each kind with 2 or more terms in the problem and in the line explore started from: no quick
// check may show one of these numbers
function tileCountsOf(h) {
  const A = S.analyzeProblem(h.problem), out = new Set();
  [h.T0, S.terms(A.body)].forEach((T) => { if (T && T.ok) T.sides[0].likes.filter((L) => L.termIds.length >= 2).forEach((L) => out.add(Math.abs(counts(T, L.like).total))); });
  return out;
}
// the quick check two "kinds" slips bring in a fresh visit: x² (only with x²; it shows 2) or 3x (it shows 3), or
// none when the problem's tile counts hold those numbers
function kindsCheckOf(h) {
  const avoid = tileCountsOf(h);
  if (h.p().hasX2 && !avoid.has(2)) return 'meaning-x2';
  return avoid.has(3) ? null : 'meaning-3x';
}
function finishedOk(h, what, byPictures) {
  const c = S.check(h.problem, h.lines);
  ok(h.view().phase === 'end', `${h.label} (${what}): reaches the end (phase ${h.view().phase})`);
  ok(c.state === 'complete', `${h.label} (${what}): the sheet is complete (${c.state}: ${h.lines.join(' | ')})`);
  if (byPictures !== undefined) ok(h.p().byPictures === byPictures, `${h.label} (${what}): finished ${byPictures ? 'with' : 'without'} the pictures`);
}

// -------------------------------------------------------------------------------- 1. eligibility
const ELIGIBLE = [
  ['Simplify 3x + 5 − x + 2', [], true, null, -1],
  ['Simplify 2x − 5x + 4 − 6', [], true, null, -1],
  ['Simplify 4x − 2 + x² − x + 3x²', [], true, null, -1],
  ['Combine like terms: 6 − 4x + 2x − 1', [], true, null, -1],
  ['Combina los términos semejantes: 3x + 5 − 2x', [], true, null, -1],
  ['Reduce los términos semejantes: 4x − 2 + x² − x + 3x²', [], true, null, -1],
  ['Simplifica 7n + 2 − 3n', [], true, null, -1],
  ['Simplify 13x − 2x + 1', [], true, null, -1],
  ['Simplify x + x', [], true, null, -1],
  ['Simplify 3(x − 4) + 2x', ['3x − 12 + 2x'], true, null, 0],
  ['Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2'], true, null, 0],
  ['Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2', '', ''], true, null, 0],
  ['Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2', '2x + 7'], false, 'finished'],
  ['Simplify 3x + 5 − x + 2', ['9x'], false, 'needs-look'],
  ['Simplify 3(x − 4) + 2x', ['3x − 4 + 2x'], false, 'needs-look'],
  ['Simplify 3(x − 4) + 2x', [], false, 'parentheses'],
  ['Simplify 5x − 3(x − 2)', [], false, 'parentheses'],
  ['Simplify x − −3 + 2', [], false, 'parentheses'],
  ['Solve 3x + 5 − x = 11', [], false, 'not-simplify'],
  ['Factor x² − x − 12', [], false, 'not-simplify'],
  ['Expand 2(x + 1) + x', [], false, 'not-simplify'],
  ['Simplify 0.5x + 1.5x', [], false, 'not-whole'],
  ['Simplify (1/2)x + x', [], false, 'not-whole'],
  ['Simplify x³ + 2x³', [], false, 'power'],
  ['Simplify 3x + 5', [], false, 'nothing-to-combine'],
  ['Simplify x² + x + 1', [], false, 'nothing-to-combine'],
  ['Simplify 2x + 3y − x', [], false, 'problem'],
  ['Simplify', [], false, 'problem'],
  ['Simplify x + x + x + x + x + x + x + x + x', [], false, 'term-count'],
  ['Simplify 2x·3 + x', [], false, 'written-form'],
  // a letter before its number, or a number in parentheses: a zero pair could not take one copy at a time
  ['Simplify x*3 + 5 - x + 2', [], false, 'written-form'],
  ['Simplify x·3 + 5 − x + 2', [], false, 'written-form'],
  ['Simplify x×3 − x + 2', [], false, 'written-form'],
  ['Simplify (3)x − 2x + 1', [], false, 'written-form'],
  ['Simplify x(3) − 2x + 1', [], false, 'written-form'],
  ['Simplify x + x·8 + 2x − x·5', [], false, 'written-form'],
  ['Simplify x²·3 − x² + 1', [], false, 'written-form'],
  ['Simplify 3*x − x + 2', [], true, null, -1],
  ['Simplify 3·x + 5 − x + 2', [], true, null, -1],
  ['Simplify 0x + 2x + 1', [], false, 'zero-term'],
  ['Simplify 99x + 98x + 1', [], false, 'no-picture']
];
ELIGIBLE.forEach(([problem, lines, want, reason, index]) => {
  const e = E.eligible(problem, lines, S.check(problem, lines));
  const e2 = E.eligible(problem, lines);   // without a check result: the same answer
  ok(e.ok === want && (want || e.reason === reason), `eligible: "${problem}" ${JSON.stringify(lines)} -> ${want ? 'ok' : reason} (got ${e.ok ? 'ok' : e.reason})`);
  ok(e2.ok === e.ok && e2.reason === e.reason, `eligible: "${problem}" gives the same answer without a check result`);
  if (want && e.ok) {
    ok(e.start.index === index && e.start.T.ok && e.kinds.length >= 1, `eligible: "${problem}" starts from ${index < 0 ? 'the problem' : 'line ' + (index + 1)} (got ${e.start.index})`);
    if (index >= 0) ok(e.start.text === lines[index], `eligible: "${problem}" start text is the student's line as typed`);
  }
});
ok(E.eligible('Simplify 3x + 5 − x + 2', [], null, { config: { explore: { eligible: { maxTerms: 3 } } } }).reason === 'term-count', 'eligible: config maxTerms 3 refuses 4 terms');
ok(E.eligible('Simplify 3x + 5 − x + 2', [], null, { config: { explore: { eligible: { minLikeTerms: 3 } } } }).reason === 'nothing-to-combine', 'eligible: config minLikeTerms 3 needs 3 terms of one kind');
ok(E.eligible('Simplify 13x − 2x + 1', [], null, { config: { numberLine: { maxRange: 10 } } }).reason === 'no-picture', 'eligible: no tiles and no number line -> no-picture (picture limits come from the config)');

// -------------------------------------------------------------------------------- 2. the rules on their own
const CFG = E.configOf();
[
  ['start-number', null, 'shapes'], ['start-x', null, 'termGroups'], ['sort-other-kind', null, 'shapes'],
  ['combine', null, 'tiles'], ['combine', { tiles: false }, 'numberLine'], ['combine', { tiles: false, numberLine: false }, null],
  ['combine-after-sign', null, 'numberLine'], ['combine-after-sign', { numberLine: false }, 'tiles'],
  ['guess-added', null, 'tiles'], ['guess-sign', null, 'numberLine'], ['guess-other', null, 'numberLine'],
  ['guess-mixed', null, 'shapes'], ['guess-terms', null, 'tiles'], ['guess-right', null, null], ['nope', null, null]
].forEach(([on, can, want]) => {
  ok(E.chooseModel(on, can, CFG) === want, `chooseModel: ${on} ${JSON.stringify(can)} -> ${want} (got ${E.chooseModel(on, can, CFG)})`);
});
ok(E.chooseModel('combine', (m) => m === 'numberLine', CFG) === 'numberLine', 'chooseModel: takes a function too');
ok(E.chooseModel('combine', null, { choose: [{ on: 'combine', model: 'shapes' }] }) === 'shapes', 'chooseModel: the rules come from the config');

const GUESSES = [
  // problem line, kind, guess, class (other kind)
  ['4x − 2 + x² − x + 3x²', 'x', { count: 3, sign: 1 }, 'right'],
  ['4x − 2 + x² − x + 3x²', 'x', { count: 5, sign: 1 }, 'added'],
  ['4x − 2 + x² − x + 3x²', 'x', { count: 3, sign: -1 }, 'sign'],
  ['4x − 2 + x² − x + 3x²', 'x', { count: 7, sign: 1 }, 'mixed', 'x^2'],
  ['4x − 2 + x² − x + 3x²', 'x', { count: 1, sign: 1 }, 'mixed', '1'],
  ['4x − 2 + x² − x + 3x²', 'x', { count: 2, sign: 1 }, 'terms'],
  ['4x − 2 + x² − x + 3x²', 'x', { count: 9, sign: 1 }, 'mixed', 'x^2'],   // every x and x² tile, signs left out
  ['4x − 2 + x² − x + 3x²', 'x', { count: 8, sign: 1 }, 'other'],
  ['4x − 2 + x² − x + 3x²', 'x^2', { count: 4 }, 'right'],
  ['4x − 2 + x² − x + 3x²', 'x^2', { count: 2 }, 'terms'],
  ['4x − 2 + x² − x + 3x²', 'x^2', { count: 7 }, 'mixed', 'x'],
  ['2x − 5x + 4 − 6', 'x', { count: 3, sign: -1 }, 'right'],
  ['2x − 5x + 4 − 6', 'x', { count: 3, sign: 1 }, 'sign'],
  ['2x − 5x + 4 − 6', 'x', { count: 7, sign: 1 }, 'added'],
  ['2x − 5x + 4 − 6', 'x', { count: 7, sign: -1 }, 'added'],
  ['2x − 5x + 4 − 6', 'x', { count: 2, sign: -1 }, 'terms'],
  ['2x − 5x + 4 − 6', '1', { count: 2, sign: -1 }, 'right'],
  ['2x − 5x + 4 − 6', '1', { count: 10, sign: -1 }, 'added'],
  ['2x − 5x + 4 − 6', '1', { count: 5, sign: -1 }, 'mixed', 'x'],
  ['3x + 5 − x + 2', 'x', { count: 2, sign: 1 }, 'right'],
  ['3x + 5 − x + 2', 'x', { count: 4, sign: 1 }, 'added'],
  ['3x + 5 − x + 2', 'x', { count: 9, sign: 1 }, 'mixed', '1'],
  ['3x + 5 − x + 2', '1', { count: 7 }, 'right'],
  ['3x + 5 − x + 2', '1', { count: 2 }, 'terms'],
  ['3x + 5 − x + 2', '1', { count: 9 }, 'mixed', 'x'],
  ['x − 2x + 3 + x', 'x', { count: 0, sign: 0 }, 'right'],
  ['x − 2x + 3 + x', 'x', { count: 4, sign: 1 }, 'added'],
  ['13x − 2x + 1', 'x', { value: 11 }, 'right'],
  ['13x − 2x + 1', 'x', { value: -11 }, 'sign'],
  ['13x − 2x + 1', 'x', { value: 15 }, 'added'],
  ['−2 − 3 + x', '1', { count: 5 }, 'right'],      // no sign asked: the kind's own sign
  ['−2 − 3 + x', '1', { count: 5, sign: 1 }, 'sign'],
  // what is quoted back (said): the number typed, with a sign only when the student chose one
  ['−2x − 3x + 1', 'x', { count: 5 }, 'right', null, 5],
  ['−2x − 3x + 1', 'x', { count: 2 }, 'terms', null, 2],
  ['2x − 5x + 4 − 6', 'x', { count: 3, sign: -1 }, 'right', null, -3],
  ['2x − 5x + 4 − 6', 'x', { count: 0, sign: 1 }, 'other', null, 0],
  ['13x − 2x + 1', 'x', { value: -11 }, 'sign', null, -11],
  // a number of tiles above 0 with None left: unclear (asked again), never judged as 0
  ['2x − 5x + 4 − 6', 'x', { count: 3, sign: 0 }, 'unclear', null, null],
  ['3x − 3x + 4 − 6', 'x', { count: 2, sign: 0 }, 'unclear', null, null],
  ['3x − 3x + 4 − 6', 'x', { count: 0, sign: 0 }, 'right', null, 0]
];
GUESSES.forEach(([line, like, guess, want, other, said]) => {
  const g = E.classifyGuess(S.terms(line), like, guess);
  ok(g && g.cls === want && (!other || g.other === other), `classifyGuess: ${line} [${like}] ${JSON.stringify(guess)} -> ${want}${other ? ' (' + other + ')' : ''} (got ${g && g.cls} ${g && g.other})`);
  if (said !== undefined) ok(g && g.said === said, `classifyGuess: ${line} [${like}] ${JSON.stringify(guess)} quotes ${said} (got ${g && g.said})`);
});

{
  const ctx = { hasX2: false, numbers: [3, 5, 2], passed: {}, problemCount: 0, visitCount: 0, seed: 7 };
  const it = E.pickPrereq(CFG, 'kinds', ctx);
  ok(it && it.id === 'meaning-3x' && it.skill === 'found-term-meaning', 'pickPrereq: kinds without x² -> What does 3x mean? (found-term-meaning)');
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { hasX2: true })).id === 'meaning-x2', 'pickPrereq: kinds with x² -> What does x² mean?');
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { hasX2: true })).skill === 'found-powers', 'pickPrereq: x² check is tagged found-powers');
  ok(E.pickPrereq(CFG, 'meaning', ctx).id === 'meaning-3x', 'pickPrereq: counted terms -> What does 3x mean?');
  const sub = E.pickPrereq(CFG, 'signs', ctx);
  ok(sub && sub.id === 'integer-subtraction' && sub.a === 1 && sub.b === 4 && sub.answer === -3 && sub.skill === 'found-integer-add-sub',
    'pickPrereq: signs -> a − b avoiding the numbers written in the problem (1 − 4 for 3x + 5 − x + 2)');
  ok(E.pickPrereq(CFG, 'signs', Object.assign({}, ctx, { numbers: [1, 2, 3, 4, 5, 6, 7, 8] })).a === 5, 'pickPrereq: when every item has a written number, the first one');
  ok(E.pickPrereq(CFG, 'signs', Object.assign({}, ctx, { numbers: [] })).a === 5, 'pickPrereq: 5 − 8 first');
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { passed: { 'meaning-3x': true } })) === null, 'pickPrereq: a check passed is not asked again');
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { hasX2: true, passed: { 'meaning-x2': true } })).id === 'meaning-3x', 'pickPrereq: after x², the 3x check');
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { problemCount: 1 })) === null, 'pickPrereq: at most 1 per problem');
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { visitCount: 2 })) === null, 'pickPrereq: at most 2 per visit');
  ['meaning-3x', 'meaning-x2'].forEach((id) => {
    const x = E.pickPrereq(CFG, id === 'meaning-x2' ? 'kinds' : 'meaning', Object.assign({}, ctx, { hasX2: id === 'meaning-x2' }));
    ok(x.choices.length === 3 && x.choices.filter((c) => c.right).length === 1, `pickPrereq: ${id} has 3 choices, one right`);
    ok(x.choices.every((c) => STR.en[c.fb] && STR.es[c.fb]), `pickPrereq: ${id} has feedback for every choice`);
  });
  // never a number that is a tile count still to guess (avoid): 3x when a kind comes to ±3, x² (its choices show 2)
  // when one comes to ±2, an a − b that shows one in a, b or the answer
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { avoid: [3] })) === null, 'pickPrereq: no 3x check when a kind comes to 3 tiles');
  ok(E.pickPrereq(CFG, 'kinds', Object.assign({}, ctx, { hasX2: true, avoid: [2] })).id === 'meaning-3x', 'pickPrereq: no x² check when a kind comes to 2 tiles (its choices show 2x)');
  [[3], [3, 4], [2, 3, 4], [3, 4, 5, 6, 7, 8]].forEach((avoid) => {
    const x = E.pickPrereq(CFG, 'signs', Object.assign({}, ctx, { avoid }));
    ok(x && x.a < x.b && ![x.a, x.b, Math.abs(x.answer)].some((v) => avoid.includes(v)) && x.answer === x.a - x.b, `pickPrereq: a − b with tile counts ${avoid} -> ${x && x.label} (none of them shown)`);
  });
  const a = E.pickPrereq(CFG, 'meaning', Object.assign({}, ctx, { seed: 11 })), b = E.pickPrereq(CFG, 'meaning', Object.assign({}, ctx, { seed: 11 }));
  ok(JSON.stringify(a.choices) === JSON.stringify(b.choices), 'pickPrereq: the same seed gives the same order');
}

{
  const T = S.terms('4x − 2 + x² − x + 3x²');
  const q1 = E.whyQuestion(T, { seed: 5 }), q2 = E.whyQuestion(T, { seed: 5 }), q3 = E.whyQuestion(T, { mixedX2: true, seed: 5 });
  ok(q1.kind === 'why' && q1.params.a === '4x' && q1.params.b === '−x', 'whyQuestion: a like x pair with different signs (4x and −x)');
  ok(JSON.stringify(q1) === JSON.stringify(q2), 'whyQuestion: the same seed gives the same order');
  ok(q1.choices.filter((c) => c.right).length === 1 && q1.choices.find((c) => c.right).key === 'lab-why-same-x', 'whyQuestion: one right choice (same letter)');
  ok(q3.kind === 'why-not' && q3.params.a === '4x' && q3.params.b === 'x²' && q3.choices.find((c) => c.right).key === 'lab-whynot-kind', 'whyQuestion: after mixing x and x², why x and x² don’t go together');
  const orders = new Set();
  for (let s = 1; s <= 30; s++) orders.add(E.whyQuestion(T, { seed: s }).choices.map((c) => c.id).join(','));
  ok(orders.size > 3, 'whyQuestion: different problems get different orders');
  const qn = E.whyQuestion(S.terms('5 + 3x + 2'), { seed: 1 });
  ok(qn.choices.find((c) => c.right).key === 'lab-why-same-1', 'whyQuestion: a number pair when the letter terms have no pair');
  const qx2 = E.whyQuestion(S.terms('x² + 3x² + 4x'), { seed: 1 });
  ok(qx2.choices.find((c) => c.right).key === 'lab-why-same-x2', 'whyQuestion: an x² pair');
}

// -------------------------------------------------------------------------------- 3. scripted students
const PROBLEMS = [
  { text: 'Simplify 3x + 5 − x + 2' },                         // expr-13
  { text: 'Simplify 2x − 5x + 4 − 6' },                        // expr-14
  { text: 'Simplify 4x − 2 + x² − x + 3x²' },                  // expr-15
  { text: 'Combine like terms: 6 − 4x + 2x − 1' },
  { text: 'Simplifica 7n + 2 − 3n' },
  { text: 'Simplify 5x² − 2x − 3x² + 7x − 1' },
  { text: 'Simplify 13x − 2x + 1' },                           // no tiles: the number line
  { text: 'Combina los términos semejantes: x − 2x + 3 + x' },  // the x tiles all make zero pairs
  { text: 'Simplify 3(x − 4) + 2x', lines: ['3x − 12 + 2x'] }, // from the student's own line
  { text: 'Simplify −x + 4 − 2x + x' },
  { text: 'Simplify 25x + 20x − 3' }                          // the total (45) is more than maxCount tiles: the number line
];
const stats = { runs: 0, lines: 0, pairs: 0 };
function run(problem, studentName, pol, opts) {
  const h = harness(problem.text, Object.assign({ lines: problem.lines, label: studentName + ': ' + problem.text }, opts || {}));
  h.open();
  ok(h.view().open && h.view().phase === 'start', `${h.label}: opens at the start`);
  const r = play(h, pol);
  stats.runs++; stats.lines += h.writes.length; stats.pairs += h.writes.filter((w) => w.how === 'pair').length;
  return { h, done: r };
}

// a) confident: taps an x term, sorts one kind by hand then "Sort the rest", guesses right, uses Remove all pairs
PROBLEMS.forEach((pr) => {
  const { h } = run(pr, 'confident', { rest: true, useAll: true });
  finishedOk(h, 'confident', true);
  const p = h.p();
  ok(p.misses.kinds + p.misses.meaning + p.misses.signs === 0 && !h.records.some((r) => r.kind === 'prereq-start'), `${h.label}: no slips, no quick check`);
  ok(!h.records.some((r) => r.kind === 'nudge'), `${h.label}: no nudges`);
  ok(h.says.filter((s) => /^lab-fb-/.test(s.key)).every((s) => /right|zero/.test(s.key)), `${h.label}: every explanation is a "right" one`);
  ok(h.lastSay('lab-why-yes') && p.why?.right && p.why?.tries === 1, `${h.label}: why question right on try 1`);
  ok(h.says.some((s) => s.key === 'done-simplify'), `${h.label}: says the work is finished`);
  ok(p.prompt.map((x) => x.key).join() === 'done-simplify', `${h.label}: the end keeps a bold line (the work is finished), not an empty prompt`);
  const first = h.says.find((s) => s.slot === 'prompt');
  ok(first && first.key === (p.letter === 'x' ? 'lab-start' : 'lab-start-v'), `${h.label}: starts with "Tap a term with an ${p.letter}."`);
  if (p.letter !== 'x') ok(first.params.letter === p.letter, `${h.label}: the start names the letter ${p.letter}`);
  ok(E.teacherSummary(h.st).problem.includes('Finished with the pictures'), `${h.label}: teacher view says finished with the pictures`);
});

// b) freezes, then adds the sizes: no tap for 70 s, taps the term the second hint names, sorts by hand, guesses the
// sizes added on every kind with both signs, never uses Remove all pairs, gets the why question on the second try
PROBLEMS.forEach((pr) => {
  const pol = {
    guessMode: 'added', why: 'wrong-then-right',
    moves: {
      start(h) {
        const from = h.says.length;
        h.tick(70);
        const n1 = h.says.slice(from).find((s) => s.key === 'lab-nudge-1'), n2 = h.says.slice(from).find((s) => s.key === 'lab-nudge-2');
        ok(n1 && n1.t === 30, `${h.label}: first hint at 30 s (got ${n1 && n1.t})`);
        ok(n2 && n2.t === 60, `${h.label}: hint naming a term at 60 s (got ${n2 && n2.t})`);
        ok(h.says.slice(from).filter((s) => /^lab-nudge/.test(s.key)).length === 2, `${h.label}: exactly 2 timed hints, then no more`);
        ok(h.view().phase === 'start', `${h.label}: nothing moves on by itself`);
        const markEv = h.log[h.log.length - 11].effects.find((e) => e.type === 'mark');
        const named = markEv ? h.terms().find((t) => t.id === markEv.ids[0]) : null;
        ok(named && named.power > 0 && n2.params.term === P.termText(named.value, named.variable, named.power, named.written), `${h.label}: the hint names and marks a letter term`);
        h.send({ type: 'tap', id: (named || h.terms().find((t) => t.power > 0)).id });
      }
    }
  };
  const { h } = run(pr, 'freezer', pol);
  finishedOk(h, 'freezer', true);
  const p = h.p(), T0 = h.T0;
  const mixedKinds = T0.sides[0].likes.filter((L) => L.termIds.length > 1).filter((L) => { const c = counts(T0, L.like); return c.pos && c.neg && c.sizes !== Math.abs(c.total); });
  const added = h.records.filter((r) => r.kind === 'kind-done' && r.cls === 'added');
  ok(added.length === mixedKinds.length, `${h.label}: "added the sizes" found once per kind with both signs (${added.length}/${mixedKinds.length})`);
  const fbs = h.says.filter((s) => s.key === 'lab-fb-added' || s.key === 'lab-fb-nl-off');
  ok(fbs.length === mixedKinds.length && fbs.every((s) => s.params.k !== s.params.g), `${h.label}: each explained with the tiles (or jumps) left, not the guess`);
  if (mixedKinds.length) {
    ok(p.another.highlighted, `${h.label}: "Show another way" is highlighted after the first miss`);
    ok(h.records.some((r) => r.kind === 'kind-done' && r.cls === 'added' && r.next === 'tiles'), `${h.label}: after "added the sizes" the next picture is tiles`);
  }
  if (mixedKinds.length >= 2) {
    const q = h.records.find((r) => r.kind === 'prereq-start');
    ok(q && q.item === 'integer-subtraction' && q.family === 'signs', `${h.label}: two sign misses -> the subtraction quick check`);
  }
  ok(!h.writes.some((w) => w.how === 'all'), `${h.label}: never used Remove all pairs`);
  ok(p.why?.tries === 2 && p.why?.right, `${h.label}: why question right on try 2`);
  ok(h.says.some((s) => s.key === 'lab-why-try'), `${h.label}: "Try once more" after the first try`);
  ok(E.teacherSummary(h.st).problem.some((r) => /Help to start: a hint that named a term/.test(r)), `${h.label}: teacher view shows the named-term hint`);
});

// c) taps a number first, then mixes kinds while sorting (x with x² when the problem has both)
PROBLEMS.forEach((pr) => {
  const pol = {
    rest: false, guessMode: 'mixed',
    moves: {
      start(h) {
        const num = h.terms().find((t) => t.power === 0);
        const from = h.says.length, r = h.send({ type: 'tap', id: num.id });
        ok(h.says.slice(from).some((s) => s.key === 'lab-start-number'), `${h.label}: a number tap says it has no letter`);
        ok(r.effects.some((e) => e.type === 'show' && e.model === 'shapes'), `${h.label}: a number tap shows the shapes`);
        ok(h.view().phase === 'start', `${h.label}: the prompt stays the same after a number tap`);
        DEFAULT_POLICY.start(h);
      },
      sort(h, pol2) {
        const p = h.p();
        if (!h.slipped && p.sortKind) {
          h.slipped = true;
          const want = p.sortKind, wantPower = p.T.sides[0].likes.find((L) => L.like === want).power;
          const other = h.terms().find((t) => !p.sorted.includes(t.id) && t.like !== want && (wantPower === 1 ? t.power === 2 : false)) ||
            h.terms().find((t) => !p.sorted.includes(t.id) && t.like !== want);
          if (other) {
            const from = h.says.length;
            h.send({ type: 'tap', id: other.id });
            const said = h.says.slice(from).map((s) => s.key);
            ok(said.some((k) => /^lab-sort-(number|has-x|x2|not-x2)$/.test(k)), `${h.label}: a slip while sorting gets a short reason (${said.join(', ')})`);
            if (h.view().phase !== 'sort') return;
          }
        }
        DEFAULT_POLICY.sort(h, pol2);
      }
    }
  };
  const { h } = run(pr, 'mixer', pol);
  finishedOk(h, 'mixer', true);
  const p = h.p();
  ok((h.records.find((r) => r.kind === 'first-tap') || {}).power === 0 && (h.records.find((r) => r.kind === 'first-tap') || {}).model === 'shapes', `${h.label}: first tap recorded as a number -> shapes`);
  ok(p.misses.kinds >= 2, `${h.label}: two kinds misses (${p.misses.kinds})`);
  const q = h.records.find((r) => r.kind === 'prereq-start'), want = kindsCheckOf(h);
  ok(want ? q && q.family === 'kinds' && q.item === want : !q, `${h.label}: the kinds quick check is ${want || 'none (the tile counts hold 2 and 3)'} (got ${q && q.item})`);
  ok(h.records.filter((r) => r.kind === 'prereq-start').length === (want ? 1 : 0), `${h.label}: ${want ? 'one quick check' : 'no quick check'} in the problem`);
  if (want) ok(h.says.some((s) => s.key === 'lab-pre-back'), `${h.label}: back to the problem after the quick check`);
  if (p.hasX2) ok(p.why?.q.kind === 'why-not', `${h.label}: mixed x and x², so the why question asks why they don't go together`);
  const sum = E.teacherSummary(h.st).problem;
  ok(sum.some((r) => /^First tap: .* \(number term\) → shapes$/.test(r)), `${h.label}: teacher view shows the first tap`);
  if (want) ok(sum.some((r) => /^Quick check “What does x?(²)? mean\?”: answered/.test(r) || /^Quick check “What does 3x mean\?”/.test(r)), `${h.label}: teacher view shows the quick check`);
});

// d) pauses mid-way: once at the start and once while taking zero pairs; nothing counts or moves while paused
PROBLEMS.forEach((pr) => {
  const pol = {
    rest: true,
    before(h, ph) {
      if ((ph === 'start' && !h.paused1) || (ph === 'act' && !h.paused2)) {
        if (ph === 'start') h.paused1 = true; else h.paused2 = true;
        const secs = h.st.session.seconds, idle = h.p().idle, from = h.says.length, lines = h.lines.length;
        const r = h.send({ type: 'pause' });
        ok(r.effects.some((e) => e.type === 'say' && e.key === 'lab-paused' && e.slot === 'pause') && r.effects.some((e) => e.type === 'focus' && e.target === 'resume'), `${h.label}: pause says "Take your time" and focuses "I'm back"`);
        h.tick(120);
        h.send({ type: 'tap', id: h.terms()[0].id });
        h.send({ type: 'removePair' });
        h.send({ type: 'guess', count: 1, sign: 1 });
        ok(h.says.length === from + 1 && h.lines.length === lines, `${h.label}: nothing is said or written while paused`);
        ok(h.st.session.seconds === secs && h.p().idle === idle, `${h.label}: no time counts while paused`);
        h.send({ type: 'visibility', hidden: true });
        const r2 = h.send({ type: 'resume' });
        ok(r2.effects.some((e) => e.type === 'say' && e.slot === 'prompt') || h.p().prompt.length === 0, `${h.label}: "I'm back" says the prompt again`);
        h.tick(40);
        ok(h.st.session.seconds === secs && !h.says.slice(from).some((s) => /^lab-nudge/.test(s.key)), `${h.label}: no time counts while the page is hidden`);
        h.send({ type: 'visibility', hidden: false });
        ok(h.view().phase === ph, `${h.label}: back at the same spot (${ph})`);
      }
    }
  };
  const { h } = run(pr, 'pauser', pol);
  finishedOk(h, 'pauser', true);
  ok(h.p().pauses >= 1, `${h.label}: the breaks are counted`);
  ok(E.teacherSummary(h.st).problem.some((r) => /^Breaks: /.test(r)), `${h.label}: teacher view shows the breaks`);
});

// e) misses a quick check: two number taps at the start bring a quick check (when one fits the problem: none shows a
// tile count); no hint naming a term comes with it (that hint is timed only, by default); the answer misses; back
// to the start
PROBLEMS.forEach((pr) => {
  const pol = {
    prereqRight: false,
    moves: {
      start(h) {
        if (!h.didTaps) {
          h.didTaps = true;
          const num = h.terms().find((t) => t.power === 0);
          h.send({ type: 'tap', id: num.id });
          const from = h.says.length;
          h.send({ type: 'tap', id: num.id });
          h.want = kindsCheckOf(h);
          ok(!h.says.slice(from).some((s) => s.key === 'lab-nudge-2'), `${h.label}: number taps get no hint naming a term (explore.nudge.namedAfterNumberTaps is off)`);
          ok((h.view().phase === 'prereq' && h.says.slice(from).some((s) => s.key === 'lab-pre-intro')) === !!h.want, `${h.label}: two kinds misses bring ${h.want ? 'a quick check' : 'no quick check (none fits)'}`);
          return;
        }
        DEFAULT_POLICY.start(h);
      }
    }
  };
  const { h } = run(pr, 'quick-miss', pol);
  finishedOk(h, 'quick-miss', true);
  if (!h.want) return;
  const pre = h.records.find((r) => r.kind === 'prereq');
  ok(pre && pre.right === false, `${h.label}: the quick check is recorded as not yet`);
  ok(h.says.some((s) => s.key === 'lab-pre-back-help'), `${h.label}: "Thanks for trying. Let's go back and use the pictures."`);
  const ret = h.log.findIndex((l) => l.ev.type === 'prereqAnswer');
  ok(ret > 0 && h.log[ret].effects.some((e) => e.type === 'say' && e.slot === 'prompt' && /^lab-start/.test(e.key)), `${h.label}: back to the same prompt after the quick check`);
  ok(E.teacherSummary(h.st).visit.some((r) => /^Quick check missed: /.test(r)), `${h.label}: teacher view flags the missed quick check`);
});

// e2) the subtraction quick check, missed: the number line for a − b shows next to the picture, with its end
{
  const h = harness('Simplify 2x − 5x + 4 − 6', { label: 'subtraction miss' });
  h.open();
  play(h, { rest: true, guessMode: 'other', prereqRight: false });
  finishedOk(h, 'subtraction miss', true);
  const ans = h.log.find((l) => l.ev.type === 'prereqAnswer');
  ok(ans && ans.effects.some((e) => e.type === 'say' && e.key === 'lab-pre-sub-not'), 'subtraction miss: "Let’s use the number line."');
  const aside = ans && ans.effects.find((e) => e.type === 'show' && e.aside);
  ok(aside && aside.model === 'numberLine' && aside.opts.hideEnd === false && S.terms(aside.line).ok, 'subtraction miss: the a − b number line shows aside, with its end');
  ok(h.p().model !== null && h.p().model !== undefined, 'subtraction miss: the main picture stays');
  const item = h.records.find((r) => r.kind === 'prereq');
  // 5 − 8, 3 − 7 and 1 − 4 show the x tiles left (3); 2 − 6 has a written number and shows 2 (the unit tiles
  // left); 5 − 9 and 1 − 5 have written numbers; 1 − 7 is the first that fits
  ok(item && item.item === 'integer-subtraction' && item.skill === 'found-integer-add-sub' && /^What is 1 − 7\?$/.test(item.label), `subtraction miss: 1 − 7 (got ${item && item.label})`);
}

// f) random students (fixed seed): random taps, picks, guesses, buttons, breaks and typed lines on generated
// like-terms problems. step() never throws, and every check of the harness holds (lines ok, nothing said early).
const fuzz = { runs: 0, events: 0, lines: 0, finished: 0 };
{
  let seed = Number(process.env.EXPLORE_FUZZ_SEED) || 20261023;   // EXPLORE_FUZZ=2000 EXPLORE_FUZZ_SEED=7 for a longer run
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const term = () => {
    const k = Math.floor(rnd() * 9) + 1, pw = pick([0, 1, 1, 2]);
    return (rnd() < 0.4 ? '− ' : '+ ') + (pw === 0 ? String(k) : (k === 1 ? '' : k) + (pw === 1 ? 'x' : 'x²'));
  };
  const runs = Number(process.env.EXPLORE_FUZZ) || 150;
  for (let i = 0; i < runs; i++) {
    const n = 2 + Math.floor(rnd() * 5);
    let body = '';
    for (let j = 0; j < n; j++) body += ' ' + term();
    const problem = 'Simplify ' + body.trim().replace(/^\+ /, '').replace(/^− /, '−');
    if (!E.eligible(problem, []).ok) continue;
    const h = harness(problem, { label: 'random ' + i });
    h.open();
    fuzz.runs++;
    for (let e = 0; e < 90 && !h.stuck; e++) {
      const p = h.p(), ts = h.terms(), r = rnd(), ph = h.view().phase;
      let ev;
      // half the time a sensible move (the confident student's), so the random student gets somewhere
      if (rnd() < 0.5 && h.view().open && !h.view().paused && !h.view().blocked && ['start', 'sort', 'predict', 'act', 'prereq', 'why'].includes(ph)) {
        fuzz.events++;
        if (ph === 'start') DEFAULT_POLICY.start(h);
        else if (ph === 'sort') DEFAULT_POLICY.sort(h, { rest: rnd() < 0.5 });
        else if (ph === 'predict') h.send(guessOf(h, pick(['right', 'added', 'sign', 'mixed', 'terms', 'other'])));
        else if (ph === 'act') DEFAULT_POLICY.act(h, { useAll: rnd() < 0.5 });
        else if (ph === 'prereq') h.send(DEFAULT_POLICY.prereq(h, { prereqRight: rnd() < 0.5 }));
        else h.send(DEFAULT_POLICY.why(h, { why: pick(['right', 'wrong']) }));
        continue;
      }
      if (r < 0.3) ev = { type: pick(['tap', 'pick']), id: pick(ts).id };
      else if (r < 0.45) {
        const c = p.kind ? E.classifyGuess(p.T, p.kind, { value: 0 }).total : 0;
        ev = rnd() < 0.5 ? { type: 'guess', count: Math.abs(c) + pick([0, 0, 1, 2]), sign: pick([1, -1, 0, Math.sign(c)]) } : { type: 'guess', value: c + pick([0, 0, -1, 3]) };
      } else if (r < 0.62) ev = { type: pick(['removePair', 'removeAll', 'join', 'removePair']) };
      else if (r < 0.7) ev = { type: pick(['another', 'help', 'sortRest']) };
      else if (r < 0.75) ev = { type: pick(['pause', 'resume', 'resume']) };
      else if (r < 0.8) ev = { type: 'tick', seconds: pick([1, 5, 30]) };
      else if (r < 0.86) ev = p.prereq ? { type: 'prereqAnswer', choice: p.prereq.choices ? pick(p.prereq.choices).id : undefined, value: pick([p.prereq.answer, 7]) } : { type: 'whyChoice', choice: p.why ? pick(p.why.q.choices).id : 'x' };
      else if (r < 0.89) ev = { type: pick(['close', 'visibility']), hidden: rnd() < 0.5 };
      else if (r < 0.92) { h.open(); continue; }
      else if (r < 0.95) { h.type(pick(['9x', '2x + 1', S.analyzeProblem(problem).body, ''])); continue; }   // typed lines, right or not
      else if (r < 0.97 && h.lines.length) { h.lines.pop(); h.send({ type: 'sheetChecked', result: S.check(problem, h.lines), lines: h.lines.slice() }); continue; }   // Undo
      else ev = { type: 'visibility', hidden: false };
      fuzz.events++;
      h.send(ev);
    }
    // EXPLORE_FUZZ_SHOW=i prints what random student i did (for debugging)
    if (process.env.EXPLORE_FUZZ_SHOW === String(i)) h.log.forEach((l, j) => console.log(j, JSON.stringify(l.ev).slice(0, 160), '=>', JSON.stringify(l.effects.filter((x) => x.type !== 'record')).slice(0, 700)));
    fuzz.lines += h.writes.length;
    if (h.p().finished) fuzz.finished++;
    ok(typeof E.view(h.st) === 'object' && E.teacherSummary(h.st).problem.length > 0, `${h.label}: view and teacher summary work at any point`);
  }
  ok(fuzz.runs >= Math.min(100, runs / 2), `random students: ${fuzz.runs} problems played`);
}

// -------------------------------------------------------------------------------- 4. timers, the quiet offer
{
  const h = harness('Simplify 3x + 5 − x + 2', { label: 'nudges' });
  h.open();
  h.tick(29);
  ok(!h.says.some((s) => /^lab-nudge/.test(s.key)), 'nudges: none before 30 s');
  h.tick(1);
  ok(h.lastSay('lab-nudge-1') && h.lastSay('lab-nudge-1').t === 30, 'nudges: the first at 30 s');
  h.send({ type: 'pause' });
  h.tick(200);
  ok(!h.lastSay('lab-nudge-2'), 'nudges: none while paused');
  h.send({ type: 'resume' });
  h.send({ type: 'visibility', hidden: true });
  h.tick(200);
  ok(!h.lastSay('lab-nudge-2'), 'nudges: none while the page is hidden');
  h.send({ type: 'visibility', hidden: false });
  h.tick(29);
  ok(!h.lastSay('lab-nudge-2'), 'nudges: the second waits for 60 s of time that counts');
  h.tick(1);
  ok(h.lastSay('lab-nudge-2') && h.seconds - 400 === 60, 'nudges: the second at 60 s');
  h.tick(300);
  ok(h.says.filter((s) => /^lab-nudge/.test(s.key)).length === 2 && h.view().phase === 'start', 'nudges: no more after two, and nothing moves on');
  // Help me start: the next hint whenever the student asks
  const g = harness('Simplify 3x + 5 − x + 2', { label: 'help' });
  g.open();
  g.send({ type: 'help' });
  ok(g.lastSay('lab-nudge-1'), 'help: the first press gives the first hint');
  g.send({ type: 'help' });
  ok(g.lastSay('lab-nudge-2'), 'help: the second press names a term');
  ok(g.view().controls.helpStart, 'help: "Help me start" stays available at the start');
  // a tap resets the wait
  const k = harness('Simplify 3x + 5 − x + 2', { label: 'tap resets' });
  k.open();
  k.tick(25);
  k.send({ type: 'tap', id: k.terms().find((t) => t.power === 0).id });
  k.tick(25);
  ok(!k.lastSay('lab-nudge-1'), 'nudges: a tap starts the wait again');
}
{
  const h = harness('Simplify 3x + 5 − x + 2', { label: 'offer' });
  const tick = (n, extra) => { for (let i = 0; i < n; i++) h.send(Object.assign({ type: 'tick', seconds: 1, problem: h.problem, eligible: true, sheetEmpty: true }, extra || {})); };
  tick(59);
  ok(!h.lastSay('lab-offer') && !h.view().offer, 'offer: none before 60 s on an empty sheet');
  tick(1);
  ok(h.lastSay('lab-offer') && h.lastSay('lab-offer').slot === 'offer' && h.view().offer && h.view().offer.key === 'lab-offer', 'offer: one quiet line at 60 s');
  ok(!h.view().open, 'offer: the panel does not open by itself');
  tick(200);
  ok(h.says.filter((s) => s.key === 'lab-offer').length === 1, 'offer: only once');
  tick(1, { sheetEmpty: false });
  ok(!h.view().offer, 'offer: gone once the student writes');
  tick(100, { eligible: false, problem: 'Simplify 3x + 5' });
  ok(h.says.filter((s) => s.key === 'lab-offer').length === 1, 'offer: never for a problem the pictures can’t do');
  const g = harness('Simplify 3x + 5 − x + 2', { label: 'offer off', config: { explore: { offerAfterIdleSeconds: null } } });
  for (let i = 0; i < 300; i++) g.send({ type: 'tick', seconds: 1, problem: g.problem, eligible: true, sheetEmpty: true });
  ok(!g.lastSay('lab-offer'), 'offer: config null turns it off');
  const k = harness('Simplify 3x + 5 − x + 2', { label: 'offer 10', config: { explore: { offerAfterIdleSeconds: 10 } } });
  for (let i = 0; i < 10; i++) k.send({ type: 'tick', seconds: 1, problem: k.problem, eligible: true, sheetEmpty: true });
  ok(k.lastSay('lab-offer'), 'offer: config 10 s offers at 10 s');
  k.send({ type: 'visibility', hidden: true });
  const n = k.says.length;
  k.send({ type: 'tick', seconds: 100, problem: 'Simplify 2x − 5x + 4 − 6', eligible: true, sheetEmpty: true });
  ok(k.says.length === n, 'offer: no counting while the page is hidden');
}

// -------------------------------------------------------------------------------- 5. quick-check limits over a visit
{
  // three problems, each with two number taps at the start (kinds), each check missed: checks in the first two only
  const h = harness('Simplify 3x + 5 − x + 2', { label: 'visit limit' });
  const visit = ['Simplify 3x + 5 − x + 2', 'Combine like terms: 6 − 4x + 2x − 1', 'Simplify 5x − x + 1'];
  visit.forEach((pr, i) => {
    if (i) { h.newProblem(pr); }
    h.open();
    const num = h.terms().find((t) => t.power === 0);
    h.send({ type: 'tap', id: num.id });
    h.send({ type: 'tap', id: num.id });
    ok((h.view().phase === 'prereq') === (i < 2), `visit limit: problem ${i + 1} ${i < 2 ? 'gets' : 'gets no'} quick check (2 per visit)`);
    play(h, { rest: true, prereqRight: false, guessMode: 'added' });
    finishedOk(h, 'visit limit ' + (i + 1), true);
    ok(h.p().prereqCount <= 1, `visit limit: problem ${i + 1} has at most one quick check (${h.p().prereqCount})`);
  });
  ok(h.st.session.prereqs === 2, `visit limit: 2 quick checks in the visit (${h.st.session.prereqs})`);
  ok(h.st.session.problems === 3, 'visit limit: 3 explore problems counted');
  // a check passed isn't asked again
  const g = harness('Simplify 3x + 5 − x + 2', { label: 'passed' });
  g.open();
  const n1 = g.terms().find((t) => t.power === 0);
  g.send({ type: 'tap', id: n1.id }); g.send({ type: 'tap', id: n1.id });
  ok(g.view().phase === 'prereq' && g.p().prereq.id === 'meaning-3x', 'passed: the 3x check');
  play(g, { rest: true });
  g.newProblem('Combine like terms: 6 − 4x + 2x − 1');
  g.open();
  const n2 = g.terms().find((t) => t.power === 0);
  g.send({ type: 'tap', id: n2.id }); g.send({ type: 'tap', id: n2.id });
  ok(g.view().phase === 'start', 'passed: not asked again in the next problem');
  ok(g.st.session.passed['meaning-3x'] === true, 'passed: remembered for the visit (in memory only)');
}

// -------------------------------------------------------------------------------- 6. the sheet changes under the pictures
{
  const h = harness('Simplify 3x + 5 − x + 2', { label: 'sheet' });
  h.open();
  h.send({ type: 'tap', id: h.terms()[0].id });
  h.type('9x');
  ok(h.view().blocked && h.view().blocked.params.n === 1 && h.lastSay('lab-fix-first').params.n === 1, 'sheet: a line that needs another look -> "Fix line 1 first."');
  const n = h.says.length;
  h.send({ type: 'tap', id: h.terms()[1].id });
  h.send({ type: 'sortRest' });
  ok(h.says.length === n && h.writes.length === 0, 'sheet: nothing happens until the line is fixed');
  h.type('3x − x + 5 + 2', 0);
  ok(!h.view().blocked && h.view().phase === 'start' && h.p().lineIndex === 0, 'sheet: after the fix, the pictures start again from line 1');
  ok(h.view().chips.label.key === 'lab-chips' && h.view().chips.label.params.n === 1, 'sheet: the chips are the terms of line 1');
  play(h, { rest: true, useAll: true });
  finishedOk(h, 'sheet', true);
  // the student types the last line: finished by typing
  const g = harness('Simplify 3x + 5 − x + 2', { label: 'typed last' });
  g.open();
  g.send({ type: 'tap', id: g.terms()[0].id });
  g.type('2x + 7');
  ok(g.view().phase === 'why' && g.p().finished && g.p().byPictures === false, 'typed last: finished by typing goes to the why question');
  ok(E.teacherSummary(g.st).problem.includes('Finished by typing'), 'typed last: teacher view says finished by typing');
  // closed while the student types a line, then opened again
  const k = harness('Simplify 2x − 5x + 4 − 6', { label: 'reopen' });
  k.open();
  play(k, { moves: { sort(hh) { hh.send({ type: 'close' }); } }, before(hh, ph) { if (ph === 'sort' && !hh.closed) { hh.closed = true; hh.send({ type: 'close' }); } } });
  ok(!k.view().open, 'reopen: closed');
  k.type('−3x + 4 − 6');
  k.open();
  ok(k.view().open && k.view().phase === 'start' && k.p().lineIndex === 0, 'reopen: starts again from the new line');
  play(k, { rest: true, useAll: true });
  finishedOk(k, 'reopen', true);
  ok(k.view().controls.ownWords, 'reopen: the own-words box is offered at the end');
  // Undo while taking zero pairs: the guess stays, the pictures go on from the line before
  const u = harness('Simplify 2x − 5x + 4 − 6', { label: 'undo' });
  u.open(); toPredict(u);
  u.send(guessOf(u, 'added'));
  DEFAULT_POLICY.act(u, {});
  ok(u.lines.length === 1, 'undo: one zero pair written');
  u.lines.pop();
  const r = u.send({ type: 'sheetChecked', result: S.check(u.problem, u.lines), lines: u.lines.slice() });
  ok(u.view().phase === 'act' && u.p().guess && u.p().guess.cls === 'added' && u.p().lineIndex === -1, 'undo: still taking zero pairs, with the same guess');
  ok(r.effects.some((e) => e.type === 'show' && e.model === 'tiles' && S.terms(e.line).normalized === S.terms('2x − 5x + 4 − 6').normalized), 'undo: the tiles show the line before');
  play(u, { rest: true });
  finishedOk(u, 'undo', true);
  ok(u.records.some((x) => x.kind === 'kind-done' && x.cls === 'added'), 'undo: the guess still gets its explanation');
}

// -------------------------------------------------------------------------------- 6b. found in review
const termIdOf = (h, txt) => { const t = h.terms().find((x) => P.termText(x.value, x.variable, x.power, x.written) === txt); if (!t) throw new Error(h.label + ': no term ' + txt); return t.id; };
const lastEffects = (h) => h.log[h.log.length - 1].effects;
{
  // the guess quoted as the student gave it: no sign added when none was asked; None left with a number is asked again
  const g1 = harness('Simplify −2x − 3x + 1', { label: 'quote' });
  g1.open(); toPredict(g1);
  ok(g1.view().controls.guess && !g1.view().controls.guess.sign, 'quote: one sign in the kind, so no sign is asked');
  g1.send({ type: 'guess', count: 5 }); actDone(g1);
  const fb1 = g1.lastSay('lab-fb-right-all');
  ok(fb1 && fb1.params.g === '5' && fb1.params.k === '−5', `quote: "You guessed 5" (what was typed), not −5 (got ${fb1 && fb1.params.g})`);
  ok(E.teacherSummary(g1.st).problem.some((r) => /^x terms: guessed 5 \(right\)/.test(r)), 'quote: the teacher view has the guess as typed');
  const g2 = harness('Simplify 3x − 3x + 4 − 6', { label: 'none left' });
  g2.open(); toPredict(g2);
  g2.send({ type: 'guess', count: 2, sign: 0 });
  ok(g2.view().phase === 'predict' && g2.lastSay('lab-predict-sign') && !g2.p().guess && !g2.records.some((r) => r.kind === 'guess'), 'none left: 2 with None left is asked again, not judged right');
  g2.send({ type: 'guess', count: 0, sign: 0 });
  ok(g2.view().phase === 'act' && g2.p().guess.cls === 'right', 'none left: 0 with None left is a guess');
  const g3 = harness('Simplify 2x − 5x + 4 − 6', { label: 'none left 3' });
  g3.open(); toPredict(g3);
  g3.send({ type: 'guess', count: 3, sign: 0 });
  ok(g3.view().phase === 'predict' && !g3.records.some((r) => r.kind === 'guess'), 'none left: 3 with None left is never quoted as 0');
}
{
  // the number line: the next kind starts with "Here are the same terms on a number line."; the explanation says
  // "Each jump to the left takes away." only when a jump went left
  const h = harness('Simplify 2x − 5x + 4 + 6', { label: 'nl right' });
  h.open(); toPredict(h);
  h.send({ type: 'guess', count: 3, sign: 1 });   // a sign miss: the next kind goes on the number line
  actDone(h);
  ok(h.view().phase === 'predict' && h.p().model === 'numberLine', 'nl right: after a sign miss the unit terms go on the number line');
  const pk = h.p().prompt.map((x) => x.key).join();
  ok(pk === 'lab-way-nl,pic-nl-ask', `nl right: the next kind on the number line starts with "Here are the same terms on a number line." (got ${pk})`);
  h.send({ type: 'guess', value: 10 });
  ok(h.p().prompt.map((x) => x.key).join() === 'lab-guess-then-nl' && lastEffects(h).some((e) => e.type === 'focus' && e.target === 'join'), 'nl right: after the guess the prompt says to follow the jumps, and focus goes to "Show where I end up"');
  h.send({ type: 'join' });
  ok(h.lastSay('lab-fb-nl-right-all') && !h.lastSay('lab-fb-nl-right'), 'nl right: every jump to the right -> no sentence about jumps to the left');
  const k = harness('Simplify 13x − 2x + 1', { label: 'nl left' });
  k.open(); toPredict(k);
  k.send({ type: 'guess', value: 11 }); k.send({ type: 'join' });
  ok(k.lastSay('lab-fb-nl-right') && !k.lastSay('lab-fb-nl-right-all'), 'nl left: a jump to the left -> "Each jump to the left takes away."');
}
{
  // a number-line guess is any whole number up to predict.maxValue (src/pictures-config.js), and the config can change it
  const d = harness('Simplify 13x − 2x + 1', { label: 'nl max default' });
  d.open(); toPredict(d);
  d.send({ type: 'guess', value: 1001 });
  ok(d.lastSay('lab-guess-empty') && d.view().phase === 'predict', 'nl guess: over maxValue (1000) is not a guess');
  const m = harness('Simplify 13x − 2x + 1', { label: 'nl max 10', config: { explore: { predict: { maxValue: 10 } } } });
  m.open(); toPredict(m);
  m.send({ type: 'guess', value: 11 });
  ok(m.lastSay('lab-guess-empty') && m.view().phase === 'predict', 'nl guess: config maxValue 10 refuses 11');
  m.send({ type: 'guess', value: 10 });
  ok(m.says.filter((s) => s.key === 'lab-guess-empty').length === 1 && m.p().guess, 'nl guess: config maxValue 10 takes 10');
}
{
  // the join step has a prompt, and focus goes to the one button that does it
  const h = harness('Simplify 3x + 5 − x + 2', { label: 'join step' });
  h.open(); toPredict(h);
  h.send(guessOf(h, 'right')); actDone(h);
  const r = h.send({ type: 'guess', count: 7 });
  ok(h.p().prompt.map((x) => x.key).join() === 'lab-guess-then-join' && r.effects.filter((e) => e.type === 'say' && e.key === 'lab-guess-then-join').length === 1, 'join step: "Let’s find out. Put the tiles together and count." is the prompt, said once');
  ok(r.effects.some((e) => e.type === 'focus' && e.target === 'join') && h.view().controls.join, 'join step: focus goes to "Put them together"');
  const g = harness('Simplify 5x − x + 2x + 1', { label: 'last pair' });
  g.open(); toPredict(g);
  g.send(guessOf(g, 'right'));
  g.send({ type: 'pick', id: termIdOf(g, '5x') }); g.send({ type: 'pick', id: termIdOf(g, '−x') });
  const r2 = g.send({ type: 'removePair' });
  ok(g.p().prompt.map((x) => x.key).join() === 'lab-zp-none' && r2.effects.some((e) => e.type === 'focus' && e.target === 'join') && g.view().controls.join, 'last pair: "No zero pairs are left here." and focus on "Put them together"');
}
{
  // sorting done with no line written (the terms were already in groups): the last tap's outline goes
  const h = harness('Simplify 2x − 5x + 4 − 6', { label: 'marks' });
  h.open();
  ['2x', '−5x', '4', '−6'].forEach((x) => h.send({ type: 'tap', id: termIdOf(h, x) }));
  const marks = h.log.map((l) => l.effects.filter((e) => e.type === 'mark')).filter((m) => m.length).pop();
  ok(h.writes.length === 0 && h.view().phase === 'predict' && marks && marks[marks.length - 1].ids.length === 0 && h.view().selected.length === 0, 'marks: after sorting, nothing is outlined or picked');
}
{
  // the hint naming a term after number taps: off by default (owner decision 3 has only the timed hints); a config
  // option, and never in the same step as a quick check
  const quiet = { prereq: { afterMisses: 9 } };
  const n1 = harness('Simplify 3x + 5 − x + 2', { label: 'taps default', config: { explore: quiet } });
  n1.open(); ['5', '2', '5'].forEach((x) => n1.send({ type: 'tap', id: termIdOf(n1, x) }));
  ok(!n1.lastSay('lab-nudge-2'), 'number taps: no hint naming a term by default');
  const n2 = harness('Simplify 3x + 5 − x + 2', { label: 'taps 2', config: { explore: Object.assign({ nudge: { namedAfterNumberTaps: 2 } }, quiet) } });
  n2.open(); n2.send({ type: 'tap', id: termIdOf(n2, '5') });
  ok(!n2.lastSay('lab-nudge-2'), 'number taps: config 2 -> no hint after one tap');
  n2.send({ type: 'tap', id: termIdOf(n2, '2') });
  ok(n2.lastSay('lab-nudge-2'), 'number taps: config 2 -> the hint naming a term after the second');
  const n3 = harness('Simplify 3x + 5 − x + 2', { label: 'taps 2 + check', config: { explore: { nudge: { namedAfterNumberTaps: 2 } } } });
  n3.open(); n3.send({ type: 'tap', id: termIdOf(n3, '5') });
  const r3 = n3.send({ type: 'tap', id: termIdOf(n3, '2') });
  ok(n3.view().phase === 'prereq' && !r3.effects.some((e) => e.type === 'say' && e.key === 'lab-nudge-2'), 'number taps: the quick check comes alone, without the hint naming a term');
}
{
  // Undo of the pictures' last line, then the student types it: "Finished by typing", and only the lines still on
  // the sheet are "written with the pictures"
  const h = harness('Simplify 3x + 5 − x + 2', { label: 'undo last' });
  h.open();
  play(h, { rest: true });
  ok(h.lines.length === 3 && E.teacherSummary(h.st).problem.includes('Finished with the pictures'), 'undo last: the pictures finished it (3 lines)');
  h.lines.pop();
  h.send({ type: 'sheetChecked', result: S.check(h.problem, h.lines), lines: h.lines.slice() });
  h.type('7 + 2x');
  const rows = E.teacherSummary(h.st).problem;
  ok(h.p().finished && !h.p().byPictures && rows.includes('Finished by typing') && !rows.includes('Finished with the pictures'), `undo last: finished by typing (${rows.slice(-1)})`);
  ok(rows.includes('Lines 1–2 written with the pictures'), `undo last: lines 1–2 written with the pictures (${rows.filter((r) => /written/.test(r))})`);
  // the last line replaced in one go (deleted and typed again before Check): no check in between
  const d = harness('Simplify 3x + 5 − x + 2', { label: 'retype last' });
  d.open(); play(d, { rest: true });
  d.lines[2] = '7 + 2x';
  d.send({ type: 'sheetChecked', result: S.check(d.problem, d.lines), lines: d.lines.slice() });
  const rd = E.teacherSummary(d.st).problem;
  ok(rd.includes('Finished by typing') && rd.includes('Lines 1–2 written with the pictures'), `retype last: finished by typing, lines 1–2 by the pictures (${rd.slice(-3).join(' / ')})`);
  // Clear and a second pass: the teacher view counts only what is on the sheet
  const c = harness('Simplify 2x − x + 1', { label: 'clear' });
  c.open(); play(c, { rest: true });
  c.lines = [];
  c.send({ type: 'sheetChecked', result: S.check(c.problem, c.lines), lines: [] });
  c.type('x + 1');
  const rc = E.teacherSummary(c.st).problem;
  ok(!rc.some((r) => /written with the pictures/.test(r)) && rc.includes('Finished by typing'), `clear: nothing on the sheet was written by the pictures (${rc.join(' / ')})`);
}
{
  // "Remove all pairs" waits again when the zero pairs by hand are taken off the sheet (owner decision 4)
  const h = harness('Simplify 5x − 4x + 1', { label: 'remove all again' });
  h.open(); toPredict(h);
  h.send({ type: 'guess', count: 1, sign: 1 });
  DEFAULT_POLICY.act(h, {}); DEFAULT_POLICY.act(h, {});
  ok(h.lines.length === 2 && h.view().controls.removeAll, 'remove all again: offered after 2 pairs by hand');
  h.lines = [];
  h.send({ type: 'sheetChecked', result: S.check(h.problem, h.lines), lines: [] });
  ok(h.view().phase === 'act' && h.p().guess && !h.view().controls.removeAll && h.p().kindPairs === 0, 'remove all again: both lines taken away -> the guess stays, "Remove all pairs" waits for 2 pairs by hand again');
  const nW = h.writes.length;
  h.send({ type: 'removeAll' });
  ok(h.writes.length === nW, 'remove all again: the event writes nothing');
  DEFAULT_POLICY.act(h, {});
  ok(h.lines.length === 1 && !h.view().controls.removeAll, 'remove all again: one pair by hand is not enough');
  h.lines.pop();
  h.send({ type: 'sheetChecked', result: S.check(h.problem, h.lines), lines: [] });
  DEFAULT_POLICY.act(h, {}); DEFAULT_POLICY.act(h, {});
  ok(h.view().controls.removeAll, 'remove all again: 2 pairs by hand again -> offered');
}
{
  // an old "start again" flag doesn't throw away a guess on a later close and reopen
  const h = harness('Simplify 3x + 5 − x + 2', { label: 'restart flag' });
  h.open();
  h.send({ type: 'tap', id: termIdOf(h, '3x') });
  h.send({ type: 'close' });
  h.type('3x − x + 5 + 2');
  h.lines = [];   // Clear, then Explore with pictures again
  h.open();
  toPredict(h);
  h.send(guessOf(h, 'right'));
  ok(h.view().phase === 'act' && h.p().guess, 'restart flag: guessed');
  h.send({ type: 'close' });
  h.open();
  ok(h.view().phase === 'act' && h.p().guess && h.p().guess.cls === 'right', `restart flag: closed and opened with nothing changed -> the guess stays (phase ${h.view().phase})`);
}
{
  // quick checks never show a tile count still to guess (the review's repros)
  const a = harness('Simplify 3x + x − 9 + 6 − 2x', { label: 'leak A' });
  a.open(); toPredict(a);
  a.send({ type: 'guess', count: 2, sign: 1 });
  a.send({ type: 'pick', id: termIdOf(a, '3x') }); a.send({ type: 'pick', id: termIdOf(a, 'x') }); a.send({ type: 'pick', id: termIdOf(a, '3x') });
  const qa = a.p().prereq;
  ok(a.view().phase === 'prereq' && qa.id === 'integer-subtraction' && ![qa.a, qa.b, Math.abs(qa.answer)].some((v) => v === 3 || v === 2), `leak A: the a − b check shows neither 3 (the unit tiles left) nor 2 (got ${qa && qa.label})`);
  a.send({ type: 'prereqAnswer', value: qa.a + qa.b });
  const b = harness('Simplify 2x² + 5 − x² + x', { label: 'leak B' });
  b.open();
  b.send({ type: 'tap', id: termIdOf(b, '5') }); b.send({ type: 'tap', id: termIdOf(b, '5') });
  ok(b.view().phase === 'prereq' && b.p().prereq.id === 'meaning-x2', 'leak B: the x² check first');
  b.send({ type: 'prereqAnswer', choice: b.p().prereq.choices.find((x) => x.right).id });
  b.newProblem('Simplify 4x − 2 + x² − x + 3x²');
  b.open();
  b.send({ type: 'tap', id: termIdOf(b, '−2') }); b.send({ type: 'tap', id: termIdOf(b, '−2') });
  ok(b.view().phase === 'start' && !b.records.some((r) => r.kind === 'prereq-start' && r.item === 'meaning-3x'), 'leak B: no "What does 3x mean?" while the x terms come to 3x');
  const c = harness('Simplify 2x² + 3x − x² − x + 2 − 5', { label: 'leak C' });
  c.open(); toPredict(c);
  c.send({ type: 'guess', count: 3, sign: 1 }); actDone(c);
  c.send({ type: 'guess', count: 4, sign: 1 });
  c.send({ type: 'pick', id: termIdOf(c, '3x') }); c.send({ type: 'pick', id: termIdOf(c, '−x') }); c.send({ type: 'removePair' });
  const qc = c.records.find((r) => r.kind === 'prereq-start');
  ok(qc && !/\b(1|2|3)\b/.test(qc.label.replace(/^What is /, '').replace(/[−?]/g, ' ')) , `leak C: two sign misses -> an a − b check with none of the tile counts 1, 2, 3 (got ${qc && qc.label})`);
  if (c.view().phase === 'prereq') {
    const r = c.send({ type: 'prereqAnswer', value: c.p().prereq.a + c.p().prereq.b });
    const aside = r.effects.find((e) => e.type === 'show' && e.aside);
    ok(aside && Math.abs(S.terms(aside.line).sides[0].likes[0].total.n) !== 3, 'leak C: the number line next to the tiles doesn’t end at −3 (the unit tiles left)');
  }
}

// odd written forms (x·3, (3)x, 3·x, x×3 ...): turned away, or played to the end, never stuck repeating a step
{
  let seed = 4242;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const FORMS = ['kx', 'k·x', 'x·k', '(k)x', 'k*x', 'x×k', 'k', 'k', 'x', 'kx²', 'x²·k'];
  let played = 0, refused = 0;
  for (let i = 0; i < 300; i++) {
    let body = '';
    const n = 2 + Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) body += (j ? (rnd() < 0.4 ? ' − ' : ' + ') : '') + pick(FORMS).replace('k', String(2 + Math.floor(rnd() * 7)));
    const problem = 'Simplify ' + body;
    const e = E.eligible(problem, []);
    if (!e.ok) { if (e.reason === 'written-form') refused++; continue; }
    played++;
    const h = harness(problem, { label: 'odd form ' + i });
    h.open();
    play(h, { rest: true, useAll: rnd() < 0.5, guessMode: pick(['right', 'added', 'sign']) });
    finishedOk(h, 'odd form');
    ok(!h.records.some((r) => r.kind === 'rewrite-refused' || r.kind === 'guard'), `${h.label}: every step was written`);
  }
  ok(played >= 30 && refused >= 30, `odd forms: ${played} played to the end, ${refused} turned away`);
}

// -------------------------------------------------------------------------------- 7. config overrides change the behavior
function cfgRun(config, problem, pol, label) {
  const h = harness(problem, { config, label: 'config ' + label });
  h.open();
  play(h, pol || { rest: true });
  return h;
}
{
  const h1 = harness('Simplify 3x + 5 − x + 2', { config: { explore: { nudge: null } }, label: 'config nudge null' });
  h1.open(); h1.tick(200);
  ok(!h1.says.some((s) => /^lab-nudge/.test(s.key)), 'config: nudge null -> no timed hints');
  const h2 = harness('Simplify 3x + 5 − x + 2', { config: { explore: { nudge: { firstAfterSeconds: 10, secondAfterSeconds: 20 } } }, label: 'config nudge 10/20' });
  h2.open(); h2.tick(25);
  ok(h2.lastSay('lab-nudge-1').t === 10 && h2.lastSay('lab-nudge-2').t === 20, 'config: hints at 10 s and 20 s');
  const h2b = harness('Simplify 3x + 5 − x + 2', { config: { explore: { nudge: { secondNamesATerm: false } } }, label: 'config no named hint' });
  h2b.open(); h2b.tick(100);
  ok(h2b.lastSay('lab-nudge-1') && !h2b.lastSay('lab-nudge-2'), 'config: secondNamesATerm false -> no hint that names a term');

  const h3 = cfgRun({ explore: { zeroPairs: { linePer: 'kind-live' } } }, 'Simplify 2x − 5x + 4 − 6', { rest: true }, 'kind-live');
  finishedOk(h3, 'kind-live', true);
  ok(h3.writes.some((w) => w.replace) && h3.lines.length === 2, `config: linePer kind-live updates one line per kind (${h3.lines.join(' | ')})`);
  ok(h3.says.some((s) => s.key === 'lab-line-now'), 'config: kind-live says "Line n now reads …"');
  const hDefault = cfgRun(null, 'Simplify 2x − 5x + 4 − 6', { rest: true }, 'default lines');
  ok(hDefault.lines.length === 6 && !hDefault.writes.some((w) => w.replace), `config: by default each zero pair is a new line (6 lines: ${hDefault.lines.join(' | ')})`);

  const h4 = harness('Simplify 2x − 5x + 4 − 6', { config: { explore: { predict: { ask: false }, zeroPairs: { removeAllAfter: 0, removeAllNeedsGuess: false } } }, label: 'config remove all now' });
  h4.open();
  toPredict(h4);
  ok(h4.view().phase === 'act' && h4.view().controls.removeAll, 'config: no guess and removeAllAfter 0 -> Remove all pairs right away');
  const hNo = harness('Simplify 2x − 5x + 4 − 6', { label: 'remove all waits' });
  hNo.open(); toPredict(hNo);
  ok(hNo.view().phase === 'predict' && !hNo.view().controls.removeAll, 'remove all: not before the guess');
  hNo.send(guessOf(hNo, 'right'));
  const nW = hNo.writes.length;
  hNo.send({ type: 'removeAll' });
  ok(hNo.writes.length === nW && !hNo.view().controls.removeAll, 'remove all: not before 2 pairs by hand (and the event does nothing)');

  const h5 = cfgRun({ explore: { lastLine: 'student' } }, 'Simplify 3x + 5 − x + 2', {
    rest: true, typeLast(h) {
      ok(h.lastSay('lab-type-last') && !h.writes.some((w) => w.state === 'complete'), 'config: lastLine student -> the pictures stop before the last line');
      h.type('2x + 7');
    }
  }, 'last line student');
  finishedOk(h5, 'last line student', false);

  const h6 = harness('Simplify 3x + 5 − x + 2', { config: { explore: { prereq: { afterMisses: 1 } } }, label: 'config afterMisses 1' });
  h6.open(); h6.send({ type: 'tap', id: h6.terms().find((t) => t.power === 0).id });
  ok(h6.view().phase === 'prereq', 'config: afterMisses 1 -> a quick check after one slip');

  const h7 = cfgRun({ explore: { choose: [{ on: 'combine', model: 'numberLine' }] } }, 'Simplify 3x + 5 − x + 2', { rest: true }, 'choose');
  finishedOk(h7, 'choose', true);
  ok(h7.shows.some((s) => s.model === 'numberLine') && !h7.shows.some((s) => s.model === 'tiles'), 'config: choose combine -> numberLine puts terms together on the number line');

  const h8 = harness('Simplify 3x + 5 − x + 2', { config: { explore: { sort: { byHandBeforeSortRest: 0 } } }, label: 'config sort rest now' });
  h8.open(); h8.send({ type: 'tap', id: h8.terms()[0].id });
  ok(h8.view().controls.sortRest, 'config: byHandBeforeSortRest 0 -> "Sort the rest" right after the first tap');
  const h8b = harness('Simplify 3x + 5 − x + 2', { label: 'sort rest waits' });
  h8b.open(); h8b.send({ type: 'tap', id: h8b.terms()[0].id });
  ok(!h8b.view().controls.sortRest, 'sort rest: not before one kind is sorted by hand');

  const h9 = cfgRun({ explore: { sort: { writesLine: 'never' } } }, 'Simplify 3x + 5 − x + 2', { rest: true }, 'no grouped line');
  ok(h9.writes[0].how === 'pair', 'config: sort writesLine never -> no grouped line');
  const h9b = cfgRun({ explore: { sort: { order: 'power' } } }, 'Simplify 4x − 2 + x² − x + 3x²', { rest: true }, 'power order');
  ok(h9b.writes[0].text === 'x² + 3x² + 4x − x − 2', `config: sort order power -> highest power first (${h9b.writes[0].text})`);

  const another = (config) => {
    const h = harness('Simplify 3x + 5 − x + 2', { config, label: 'another' });
    h.open(); h.send({ type: 'tap', id: h.terms()[0].id });
    ok(!h.view().controls.another.offered, 'another: not offered before a stopping point');
    toPredict(h);
    ok(h.view().controls.another.offered, 'another: offered once sorting is done');
    h.send({ type: 'another' });
    return h;
  };
  const a1 = another(null), a2 = another({ explore: { anotherWay: { order: ['tiles', 'shapes', 'numberLine', 'termGroups'] } } });
  ok(a1.p().model === 'numberLine' && a1.lastSay('lab-way-nl'), 'another: tiles -> number line by default');
  ok(a1.log[a1.log.length - 1].effects.some((e) => e.type === 'focus' && e.target === 'model'), 'another: focus goes to the new picture');
  ok(a1.view().phase === 'predict' && a1.writes.length === 1, 'another: changes only the picture');
  // before the guess, the guess follows the picture: where the jumps end on the number line, tiles on the tiles
  ok(a1.p().prompt.map((x) => x.key).join() === 'pic-nl-ask' && a1.view().controls.guess.numberLine, `another: on the number line the prompt asks where the jumps end, and the guess is a place on the line (${a1.p().prompt.map((x) => x.key)})`);
  ok(a2.p().model === 'numberLine', 'another: before a guess only pictures that put terms together (shapes, next in the order, is skipped)');
  a1.send({ type: 'another' });
  ok(a1.p().model === 'tiles' && a1.p().prompt.map((x) => x.key).join() === 'lab-predict-left,lab-predict-sign' && a1.view().controls.guess.sign, 'another: back on the tiles, the guess asks about the tiles again');
  // after the guess: not offered while the kind is put together, and the zero pairs can't be skipped
  const b1 = harness('Simplify 6x − 4x + 7 − 5', { label: 'another mid-kind' });
  b1.open(); toPredict(b1);
  b1.send({ type: 'guess', count: 2, sign: 1 });
  ok(b1.view().phase === 'act' && !b1.view().controls.another.offered, 'another: not offered while a kind is put together');
  const nb = b1.writes.length;
  b1.send({ type: 'another' }); b1.send({ type: 'join' });
  ok(b1.p().model === 'tiles' && b1.writes.length === nb && b1.view().controls.removePair && !b1.view().controls.nlShow, 'another: guess, Show another way, then the join writes nothing: every zero pair stays to take');
  play(b1, { rest: true });
  ok(!E.teacherSummary(b1.st).problem.some((r) => /^Show another way/.test(r)), 'another: nothing was shown in between');
  // the why question: not offered (it would sit under the answers); the end: offered, with any picture
  play(a2, { rest: true, why: 'wrong-then-right', before(hh, ph) { if (ph === 'why' && !hh.sawWhy) { hh.sawWhy = true; ok(!hh.view().controls.another.offered, 'another: not offered during the why question'); } } });
  ok(a2.sawWhy && a2.view().phase === 'end' && a2.view().controls.another.offered, 'another: offered again at the end');
  a2.send({ type: 'another' });
  ok(a2.p().model === 'shapes' && a2.lastSay('lab-way-shapes'), `config: another-way order -> shapes next (at the end, from ${a2.shows.filter((x) => !x.aside).slice(-2)[0].model})`);

  const h10 = cfgRun({ explore: { session: { softProblems: 1 } } }, 'Simplify 3x + 5 − x + 2', { rest: true }, 'soft problems');
  ok(h10.lastSay('lab-session-max') && h10.lastSay('lab-session-max').params.k === 1 && h10.lastSay('lab-session-max').slot === 'session', 'config: softProblems 1 -> the kind note after one problem');
  const h10b = cfgRun(null, 'Simplify 3x + 5 − x + 2', { rest: true }, 'no soft note');
  ok(!h10b.lastSay('lab-session-max') && !h10b.lastSay('lab-session-soft'), 'session: no note after one problem by default');
  const h10c = harness('Simplify 3x + 5 − x + 2', { config: { explore: { session: { softMinutes: 1 } } }, label: 'soft minutes' });
  h10c.open(); h10c.send({ type: 'tap', id: h10c.terms()[0].id }); h10c.tick(61);
  play(h10c, { rest: true });
  ok(h10c.lastSay('lab-session-soft'), 'config: softMinutes 1 -> the kind note at the next stopping point');
  ok(h10c.view().phase === 'end', 'session: never a hard stop');

  const h11 = cfgRun({ explore: { why: { tries: 1 } } }, 'Simplify 3x + 5 − x + 2', { rest: true, why: 'wrong' }, 'why tries 1');
  ok(h11.p().why?.tries === 1 && h11.p().why?.shown && h11.lastSay('lab-why-reason'), 'config: why tries 1 -> the reason after one try');
  const h11b = cfgRun(null, 'Simplify 3x + 5 − x + 2', { rest: true, why: 'wrong' }, 'why wrong');
  ok(h11b.p().why?.tries === 2 && h11b.lastSay('lab-why-reason') && h11b.lastSay('lab-why-reason').params.reason.key === 'lab-why-same-x', 'why: two tries, then the reason is shown');

  const h12 = harness('Simplify 3x + 5 − x + 2', { config: { explore: { predict: { signChoice: 'always' } } }, label: 'config sign always' });
  h12.open(); toPredict(h12);
  h12.send(guessOf(h12, 'right')); actDone(h12);
  ok(h12.view().controls.guess && h12.view().controls.guess.sign, 'config: signChoice always -> the unit tiles ask for a sign too');
  const h12b = harness('Simplify 3x + 5 − x + 2', { label: 'sign when mixed' });
  h12b.open(); toPredict(h12b);
  ok(h12b.view().controls.guess?.sign, 'predict: x tiles with both signs ask positive or negative');
  h12b.send(guessOf(h12b, 'right')); actDone(h12b);
  ok(h12b.view().controls.guess && !h12b.view().controls.guess.sign, 'predict: unit tiles of one sign ask only how many');

  const h13 = harness('Simplify 3x + 5 − x + 2', { config: { explore: { eligible: { maxTerms: 3 } } }, label: 'config not eligible' });
  const r13 = h13.open();
  ok(!h13.view().open && h13.view().refused === 'term-count' && r13.effects.length === 0, 'config: maxTerms 3 -> the panel does not open');
}

// guesses: no verdict before the tiles; the explanation tied to each kind of guess
{
  const kinds = { right: 'lab-fb-right-left', added: 'lab-fb-added', sign: 'lab-fb-sign-neg', terms: 'lab-fb-terms', other: 'lab-fb-other', mixed: 'lab-fb-mixed' };
  Object.keys(kinds).forEach((mode) => {
    const h = harness('Simplify 2x − 5x + 4 − 6', { label: 'guess ' + mode });
    h.open(); toPredict(h);
    const r = h.send(guessOf(h, mode));
    ok(r.effects.some((e) => e.type === 'say' && e.key === 'lab-guess-then') && !r.effects.some((e) => e.type === 'say' && /^lab-fb-/.test(e.key)), `guess ${mode}: "Let's find out", no verdict yet`);
    ok(h.p().guess.cls === mode, `guess ${mode}: classified as ${mode} (got ${h.p().guess.cls})`);
    actDone(h);
    const fb = h.says.find((s) => /^lab-fb-/.test(s.key));
    ok(fb && fb.key === kinds[mode], `guess ${mode}: explained with ${kinds[mode]} (got ${fb && fb.key})`);
    ok(fb && h.writes.length && fb.at >= h.writes[h.writes.length - 1].at, `guess ${mode}: explained only once the line with the result is on the sheet`);
  });
  const e = harness('Simplify 2x − 5x + 4 − 6', { label: 'guess empty' });
  e.open(); toPredict(e);
  e.send({ type: 'guess' });
  ok(e.lastSay('lab-guess-empty') && e.view().phase === 'predict', 'guess: no number -> "Type a number first."');
  e.send({ type: 'guess', count: 3 });
  ok(e.lastSay('lab-predict-sign') && e.view().phase === 'predict', 'guess: no sign when one is asked -> asks it again');
  e.send({ type: 'guess', count: 99, sign: 1 });
  ok(e.says.filter((s) => s.key === 'lab-guess-empty').length === 2, 'guess: over maxCount is not a guess');
  e.send({ type: 'removePair' });
  ok(e.writes.length === 0, 'guess: nothing to remove before the guess');
}

// zero pairs: picks that don't make 0 get a reason and write nothing
{
  const h = harness('Simplify 4x − 2 + x² − x + 3x²', { label: 'picks' });
  h.open(); toPredict(h);
  h.send(guessOf(h, 'right'));
  const t = (txt) => h.terms().find((x) => P.termText(x.value, x.variable, x.power, x.written) === txt);
  h.send({ type: 'pick', id: t('4x').id });
  ok(h.lastSay('lab-zp-other'), 'picks: one tile picked -> "Now pick a tile with the other sign."');
  h.send({ type: 'pick', id: t('x²').id });
  ok(h.lastSay('lab-zp-kinds') && h.p().misses.kinds === 1 && h.p().mixedX2, 'picks: x and x² -> different shapes, a kinds miss');
  ok(h.view().selected.join() === t('4x').id, 'picks: the x² tile is not picked; 4x stays picked');
  const n = h.writes.length;
  h.send({ type: 'removePair' });
  ok(h.writes.length === n && h.lastSay('lab-zp-other'), 'picks: Remove pair with one tile picked writes nothing');
  ok(h.view().controls.removePair && !h.view().controls.removePair.enabled && h.view().controls.removePair.reason.key === 'lab-zp-other', 'picks: Remove pair stays there, with a reason in words');
  h.send({ type: 'pick', id: t('4x').id });
  ok(h.view().selected.length === 0, 'picks: picking the same tile again lets it go');
  // a tile of a kind that hasn't had its guess yet: back to this kind's tiles, nothing picked, no miss
  const from = h.says.length;
  h.send({ type: 'pick', id: t('3x²').id });
  const back = h.says.slice(from).find((x) => x.key === 'lab-next-kind');
  ok(back && back.params.tiles.key === 'lab-tiles-x' && h.view().selected.length === 0 && h.p().misses.kinds === 1, 'picks: an x² tile while the x tiles are put together -> "Now let’s look at the x tiles.", nothing picked');
  h.send({ type: 'pick', id: t('4x').id });
  h.send({ type: 'pick', id: t('−x').id });
  ok(h.view().controls.removePair.enabled && h.view().selected.length === 2, 'picks: a zero pair picked -> Remove pair is ready');
  const shown = h.log[h.log.length - 1].effects.find((e) => e.type === 'show');
  ok(shown && shown.model === 'tiles' && shown.opts.pair && shown.opts.pair.a && shown.opts.pair.b, 'picks: the tiles show the pair joined by a 0');
  h.send({ type: 'pick', id: t('−x').id });
  ok(h.view().selected.length === 1, 'picks: picking a tile again lets it go');
  // two-way highlight: every pick marks the terms picked now in the chips and the picture
  ok(h.log.filter((l) => l.ev.type === 'pick').every((l) => l.effects.some((e) => e.type === 'mark')), 'picks: every pick marks the terms in the chips and the picture');
  // two tiles of one sign
  const g = harness('Simplify 3x + x − 2x + 1', { label: 'same sign' });
  g.open(); toPredict(g);
  g.send(guessOf(g, 'right'));
  const tg = (txt) => g.terms().find((x) => P.termText(x.value, x.variable, x.power, x.written) === txt);
  g.send({ type: 'pick', id: tg('3x').id });
  g.send({ type: 'pick', id: tg('x').id });
  ok(g.lastSay('lab-zp-same-neg') && g.p().misses.signs === 1 && g.writes.length === 0, 'picks: two positive tiles -> "Pick one with a minus sign."');
  // the zero pairs of a kind not guessed yet can't be taken: that kind gets its own guess and explanation
  const u = harness('Simplify 6x − 4x + 7 − 5', { label: 'other kind' });
  u.open(); toPredict(u);
  u.send({ type: 'guess', count: 2, sign: 1 });
  const tu = (txt) => u.terms().find((x) => P.termText(x.value, x.variable, x.power, x.written) === txt);
  for (let i = 0; i < 3; i++) { u.send({ type: 'pick', id: tu('7').id }); u.send({ type: 'pick', id: tu('−5').id }); u.send({ type: 'removePair' }); }
  ok(u.writes.length === 0 && u.view().selected.length === 0, 'other kind: unit tiles picked while the x tiles are put together write nothing');
  play(u, { rest: true });
  finishedOk(u, 'other kind', true);
  ok(u.records.some((r) => r.kind === 'guess' && r.like === '1') && u.records.some((r) => r.kind === 'kind-done' && r.like === '1' && r.cls === 'right'), 'other kind: the unit tiles still get their guess and explanation');
  ok(E.teacherSummary(u.st).problem.some((r) => /^number terms: guessed 2 \(right\)/.test(r)), 'other kind: the teacher view has a row for the number terms');
}

// -------------------------------------------------------------------------------- 8. the teacher summary
{
  const h = harness('Simplify 2x − 5x + 4 − 6', { label: 'teacher' });
  const freeze = (hh) => { hh.tick(61); const named = hh.lastSay('lab-nudge-2'); hh.send({ type: 'tap', id: hh.terms().find((t) => P.termText(t.value, t.variable, t.power, t.written) === named.params.term).id }); };
  h.open();
  play(h, { guessMode: 'added', moves: { start: freeze } });
  h.newProblem('Simplify 3x + 5 − x + 2');
  h.open();
  play(h, { guessMode: 'added', moves: { start: freeze }, rest: true });
  const T = E.teacherSummary(h.st);
  ok(T.earlier.length === 1 && T.earlier[0].key === 'Simplify 2x − 5x + 4 − 6', 'teacher: the first problem is kept for the visit');
  const rows = T.earlier[0].rows;
  ok(rows[0] === 'Explored from the problem', 'teacher: where it started');
  ok(rows.includes('First tap: 2x (x term) → term groups'), 'teacher: the first tap and the picture it led to');
  ok(rows.some((r) => r === 'x terms: guessed −7 (added the sizes) on the tiles, result −3; 2 zero pairs by hand → next picture: tiles'), 'teacher: each guess, its kind and the next picture');
  ok(rows.some((r) => /^Lines 1–\d written with the pictures$/.test(r)), 'teacher: the lines the pictures wrote');
  ok(rows.some((r) => /^Quick check “What is 1 − 7\?”: answered −6, right \(found-integer-add-sub\)$/.test(r)), 'teacher: the quick check with its skill id');
  ok(rows.includes('Finished with the pictures'), 'teacher: finished with the pictures');
  ok(T.flags.includes('Trouble this visit: signs in 2 problems'), 'teacher: signs trouble in 2 problems is flagged');
  ok(T.flags.includes('Needed a hint naming a term in 2 problems'), 'teacher: the named-term hint in 2 problems is flagged');
  ok(/^Explore problems finished this visit: 2 · time in the picture helper: \d+ min$/.test(T.visit[0]), 'teacher: problems and time this visit');
  ok(JSON.stringify(T).indexOf('undefined') < 0 && [].concat(T.problem, T.visit, rows).every((r) => typeof r === 'string' && r.length), 'teacher: rows are plain English text');
}

// -------------------------------------------------------------------------------- 8b. pictures for mistakes (V3)
// forMistake(result): the chooser table (the owner's examples, the practice samples, the scouts' corpus), the picture
// leak tests for every card in English and Spanish (the scene data, every word and label, the drawn DOM), the demo
// on other numbers, a fuzz of generated like-terms lines with scripted slips, config overrides and the captions.
const pm = { cards: 0, fuzz: 0, fuzzCards: 0, demos: 0 };
{
  const SVG_NS = 'http://www.w3.org/2000/svg', HTML_NS = 'http://www.w3.org/1999/xhtml';
  // a stand-in document, like test/pictures.js: SVG elements, plus the HTML frame of draw(..., { interactive: true })
  function fakeDoc() {
    function Elem(ns, tag) { this.ns = ns; this.tagName = tag; this.attrs = {}; this.children = []; this.text = null; }
    Elem.prototype.setAttribute = function (k, v) { if (typeof v !== 'string') throw new Error('attribute ' + k + ' is not a string'); this.attrs[k] = v; };
    Elem.prototype.getAttribute = function (k) { return k in this.attrs ? this.attrs[k] : null; };
    Elem.prototype.appendChild = function (c) { this.children.push(c); return c; };
    Object.defineProperty(Elem.prototype, 'textContent', { get() { return this.text; }, set(v) { this.text = String(v); } });
    Object.defineProperty(Elem.prototype, 'innerHTML', { get() { return ''; }, set() { throw new Error('innerHTML used'); } });
    return { createElementNS(ns, tag) { if (ns !== SVG_NS && !(ns === HTML_NS && (tag === 'div' || tag === 'p'))) throw new Error('not SVG'); return new Elem(ns, tag); },
      createElement() { throw new Error('createElement used'); } };
  }
  const walkDom = (e, fn) => { fn(e); e.children.forEach((c) => walkDom(c, fn)); };
  const SUPS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  // math text in one tight form: "7x + 6 − x − 2", "7x+6-x-2" and "7*x + 6 - x - 2" meet; x² is x^2; 1x is x
  const tight = (s) => String(s).toLowerCase().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => '^' + m.split('').map((c) => SUPS[c]).join('')).replace(/−/g, '-').replace(/[\s*·]+/g, '').replace(/(^|[^0-9.])1(?=[a-z])/g, '$1');
  // does tight text a hold tight form b as a whole term (not inside 16x or 2x^2)?
  function tokenHas(a, b) {
    if (!b) return false;
    let i = a.indexOf(b);
    while (i >= 0) {
      const before = i > 0 ? a[i - 1] : '', after = i + b.length < a.length ? a[i + b.length] : '';
      // a form with its own minus (−4x) may follow anything (9x² − 4x holds it); one without must follow neither a
      // digit or letter nor a minus (−4x holds no 4x), so a negative written term never passes for a positive total
      const boundary = b[0] === '-' ? true : !/[0-9a-z.^-]/.test(before);
      if (boundary && !/[0-9a-z.^/]/.test(after)) return true;
      i = a.indexOf(b, i + 1);
    }
    return false;
  }
  // a sentence's math, token by token: "negative 2 x" reads −2x, "x squared" x², so a total said in words is found;
  // a bare number alone is a count of something (a per-term key says a written term's own count: skipped here, and
  // checked parameter by parameter instead)
  function sentenceForms(s) {
    const t = String(s).toLowerCase().replace(/−/g, '-').replace(/\bnegative\b/g, '-').replace(/\bmenos\b/g, '-').replace(/ squared\b/g, '^2').replace(/ al cuadrado\b/g, '^2');
    const out = [];
    t.split(/[,.;:!?¿¡()]+/).forEach((segment) => {   // a list's items never join across a comma or a period
      const tokens = segment.split(/\s+/).filter(Boolean).reduce((acc, tk) => {   // "negative 7 x" is −7x, never 7x
        if (acc.length && acc[acc.length - 1] === '-') acc[acc.length - 1] = '-' + tk; else acc.push(tk);
        return acc;
      }, []).reduce((acc, tk) => {   // a count of negative tiles: "4 negative x" is −4x (four tiles of −x), "1 negative x" is −x
        if (acc.length && /^\d+$/.test(acc[acc.length - 1]) && /^-[a-z]/.test(tk)) acc[acc.length - 1] = '-' + (acc[acc.length - 1] === '1' ? '' : acc[acc.length - 1]) + tk.slice(1); else acc.push(tk);
        return acc;
      }, []);
      for (let i = 0; i < tokens.length; i++) for (let len = 1; len <= 7 && i + len <= tokens.length; len++) {
        const f = tight(tokens.slice(i, i + len).join(''));
        if (/[a-z+\-^]/.test(f)) out.push(f);
      }
    });
    return out;
  }
  const say = (text, lang) => P.words(text, lang === 'es' ? tEs : tEn);
  // Everything a card must not show, as tight forms: the line before with its parentheses opened (the opened tiles
  // read it out word for word), the line before simplified, the answer, and each kind's total as a term when the
  // kind has 2 or more terms and no line on the sheet (the problem and the lines up to the flagged one) holds it.
  function forbiddenOf(r, card) {
    const fw = r.firstWrong, facts = (r.lines[fw].diag && r.lines[fw].diag.facts) || {}, T = S.terms(card.line), sd = T.sides[0];
    const lines = [], totals = [], add = (list, f, why) => { if (f && f !== '0' && !list.some((x) => x.f === f)) list.push({ f, why }); };
    if (sd.groups.length) { const op = P.symbols(T, { state: 'opened' }); if (op.ok) add(lines, tight(op.joined), 'the opened line ' + op.joined); }
    if (facts.previousSimplified) add(lines, tight(facts.previousSimplified), 'the line before simplified (' + facts.previousSimplified + ')');
    if (r.problem.answerText) add(lines, tight(r.problem.answerText), 'the answer ' + r.problem.answerText);
    const sheet = [r.problem.body].concat(r.lines.slice(0, fw + 1).map((l) => l.raw)).map(tight);
    sd.likes.forEach((L) => {
      if (L.termIds.length < 2) return;
      const term = P.termText(L.total, L.variable || T.variables[0], L.power, 'integer'), tt = tight(term);
      if (sheet.some((v) => tokenHas(v, tt))) return;
      add(totals, tt, 'the ' + L.like + ' total ' + term);
    });
    return { lines, totals, all: lines.concat(totals), letter: T.variables[0] };
  }
  // every string a drawn scene puts in front of a student, with where it came from (both languages)
  function visibleStrings(sc, lang) {
    const out = [{ from: 'words', s: say(sc.text, lang) }];
    sc.shapes.forEach((s) => {
      if (s.type === 'chip') out.push({ from: 'chip', s: s.show || s.text });
      if (s.type === 'shape') out.push({ from: 'shape label', s: s.label.text });
      if (s.type === 'tile' && s.label) out.push({ from: 'tile label', s: s.label.text });
      if (s.type === 'empty') out.push({ from: 'empty slot', s: s.label.text });
      if (s.type === 'bin') out.push({ from: 'bin label', s: say([s.label], lang) });
      if (s.type === 'bracket' && s.badge.label) out.push({ from: 'badge', s: say([s.badge.label], lang) });
      if (s.type === 'jump') out.push({ from: 'jump label', s: s.label });
      if (s.type === 'tickLabels') s.labels.forEach((a) => { if (a.end) out.push({ from: 'end tick', s: a.text }); });
      if (s.type === 'title') out.push({ from: 'title', s: say([s.label], lang) });
      if (s.type === 'pair') out.push({ from: 'pair', s: s.label });
    });
    return out;
  }
  // a string against the forbidden forms: as math (whole terms) and as a sentence (token by token)
  // (the bare letter in a sentence, "x terms", is the letter, not a total of x: the parameter check exempts it too)
  function stringHits(from, s, forms, letter) {
    const hits = [], ts = tight(s), sf = sentenceForms(s);
    forms.forEach((x) => {
      if (tokenHas(ts, x.f) || (sf.includes(x.f) && x.f !== letter)) hits.push(`${from} "${s}" holds ${x.why}`);
    });
    return hits;
  }
  const SKIP_PARAM = /(^|\.)(n|letter|p|copy|copies)$/;
  // the words of a scene (and the caption) parameter by parameter, the way checkSay does: no parameter is a
  // forbidden form, no key reads an opened line or a number line's end
  function paramHits(items, forms, letter) {
    const hits = [];
    items.forEach((item) => {
      if (/^pic-nl-end/.test(item.key)) hits.push(`${item.key} says where the jumps end`);
      if (/^pic-(symbols|tiles)-(opened|signs)$/.test(item.key)) hits.push(`${item.key} reads the opened line`);
      flatParams(item.params, [], '').forEach(([name, val]) => {
        if (SKIP_PARAM.test(name)) return;
        const tv = tight(String(val).replace(/\bnegative\b/g, '-').replace(/\bmenos\b/g, '-').replace(/ squared\b/g, '^2').replace(/ al cuadrado\b/g, '^2'));
        if (tv === letter) return;
        forms.forEach((x) => { if (tv === x.f) hits.push(`${item.key} ${name} = "${val}" is ${x.why}`); });
      });
    });
    return hits;
  }
  // draw() into the stand-in document: every text node and aria-label (plain tick labels are the axis: exempt)
  function domHits(sc, forms, lang, caption, letter) {
    const hits = [];
    [true, false].forEach((live) => {
      let root;
      try { root = P.draw(sc, fakeDoc(), (text) => say(text, lang), { interactive: live }); } catch (e) { hits.push('draw threw ' + e.message); return; }
      if (!root) { hits.push('draw gave nothing'); return; }
      walkDom(root, (e) => {
        const cls = ' ' + (e.attrs.class || '') + ' ';
        if (cls.indexOf(' pic-nl__tick-label ') >= 0 && cls.indexOf('--end') < 0) return;
        if (e.text != null) stringHits((live ? 'frame' : 'svg') + ' text', e.text, forms, letter).forEach((h) => hits.push(h));
        if (e.attrs['aria-label']) stringHits('aria-label', e.attrs['aria-label'], forms, letter).forEach((h) => hits.push(h));
      });
      if (live) {
        const p = root.children[0];
        if (!p || p.tagName !== 'p' || p.text !== say(sc.text, lang)) hits.push('the frame has no hidden words');
      }
    });
    if (caption) stringHits('caption', say([caption], lang), forms, letter).forEach((h) => hits.push(h));
    return hits;
  }
  function nlHits(sc) {
    const hits = [], end = sc.shapes.find((s) => s.type === 'end'), jumps = sc.shapes.filter((s) => s.type === 'jump'), axis = sc.shapes.find((s) => s.type === 'axis');
    if (sc.total !== null) hits.push('number line: total shown');
    if (!end || end.v !== null || end.x !== null) hits.push('number line: the end is drawn');
    if (!jumps.length || !jumps[jumps.length - 1].detached || jumps[jumps.length - 1].to !== null) hits.push('number line: the last jump lands');
    if (sc.shapes.some((s) => s.type === 'tickLabels' && s.labels.some((a) => a.end))) hits.push('number line: an end tick label');
    if (sc.text.some((x) => /^pic-nl-end/.test(x.key)) || !sc.text.some((x) => x.key === 'pic-nl-ask')) hits.push('number line: the words say the end');
    // direction-neutral: the range reaches |last jump| past 0 and every shown landing on both sides
    const last = jumps[jumps.length - 1], seen = [0].concat(jumps.slice(0, -1).map((j) => j.to));
    if (last && axis && !(axis.min <= Math.min(...seen) - Math.abs(last.by) && axis.max >= Math.max(...seen) + Math.abs(last.by))) hits.push(`number line: the range ${axis.min}..${axis.max} tells which way the last jump goes`);
    return hits;
  }
  const fills = (item, lang) => { const w = words(item, lang === 'es' ? tEs : tEn); return !/\{[\w:.-]+\}|undefined|NaN|null|\[object/.test(w) ? w : null; };
  // the picture leak tests of one card: the student's scene as written with no group open; every string, word and
  // DOM text clean in both languages; the engine's own leak guard; the demo on other numbers
  function checkCard(where, r, card) {
    pm.cards++;
    const T = S.terms(card.line), F = forbiddenOf(r, card);
    ok(T.ok && T.normalized === card.line && ['tiles', 'termGroups', 'numberLine', 'shapes', 'symbols'].includes(card.model), `${where}: a readable line and a known picture (${card.model})`);
    ok(card.marks.length > 0 && card.marks.every((id) => T.sides[0].terms.some((t) => t.id === id) || (id === card.groupId && T.sides[0].groups.some((g) => g.id === id))), `${where}: marks are term ids of the line before (and the group's own id)`);
    ok(card.caption && typeof STR.en[card.caption.key] === 'string' && typeof STR.es[card.caption.key] === 'string' && fills(card.caption, 'en') && fills(card.caption, 'es'), `${where}: caption ${card.caption && card.caption.key} is in English and Spanish with every placeholder filled`);
    ok(card.lineNo === r.firstWrong + 1 && (card.prevIndex === -1 ? card.of.key === 'the-problem' : card.of.key === 'line' && card.of.params.n === card.prevIndex + 1), `${where}: line numbers`);
    const sc = P[card.model](T, card.opts);
    ok(sc.ok, `${where}: ${card.model} draws (${sc.reason})`);
    if (!sc.ok) return;
    ok(sc.state === 'written' && sc.open.length === 0, `${where}: the student's picture is as written with no group open`);
    if (card.model === 'tiles' || card.model === 'symbols') ok(card.opts.state === 'written' && (!card.groupId || card.opts.focus === card.groupId), `${where}: written state, group in focus`);
    if (card.model === 'tiles' && card.groupId) ok(sc.shapes.some((s) => s.type === 'bracket' && s.groupId === card.groupId && s.focus === true), `${where}: the frame of ${card.groupId} is in focus`);
    if (card.model === 'numberLine') {
      ok(card.opts.hideEnd === true && card.opts.like === card.like, `${where}: the number line hides its end`);
      nlHits(sc).forEach((h) => ok(false, `${where}: ${h}`));
    }
    let drawn = 0;
    ['en', 'es'].forEach((lang) => {
      visibleStrings(sc, lang).forEach(({ from, s }) => stringHits(from, s, F.all, F.letter).forEach((h) => ok(false, `${where} (${lang}): ${h}`)));
      paramHits(sc.text.concat([card.caption]), F.all, F.letter).forEach((h) => ok(false, `${where} (${lang}): ${h}`));
      domHits(sc, F.all, lang, card.caption, F.letter).forEach((h) => ok(false, `${where} (${lang}): ${h}`));
      const all = [say(sc.text, lang), say([card.caption], lang)].concat(card.demo ? [say(card.demo.words, lang)] : []).join(' ');
      ok(S.leakCheck(all, r.problem) === null, `${where} (${lang}): StepCheck.leakCheck passes the words (${JSON.stringify(S.leakCheck(all, r.problem))})`);
      drawn++;
    });
    checks += 1;
    // the marks outline something in the drawn picture
    const svg = P.draw(sc, fakeDoc(), (text) => say(text, 'en'));
    ok(P.mark(svg, card.marks, 'is-outlined') >= 1, `${where}: mark() outlines the marked terms`);
    if (card.demo) checkDemo(where, r, card, F);
    if (card.confirm) ok(card.model === 'tiles' && card.demo !== undefined && card.confirm.opts.state === 'opened' && card.confirm.opts.focus === card.groupId && card.confirm.caption.key === 'pm-fixed', `${where}: the confirmation opens the student's own group only after the fix`);
    // the flip (demo and confirmation) belongs to a minus that reached part of a group or was dropped, never to the copies
    if (card.kind !== 'group-sign') ok(card.demo === null && card.confirm === null, `${where}: a ${card.kind} card has no flip demo and no flipped confirmation`);
    if (card.confirm) {
      // the "Yes" may open the student's own group only for a line with no parentheses left: a restated problem or the
      // group kept closed is ok to the engine, but opening it then would read out the corrected line
      const restated = r.problem.body, opened = P.symbols(T, { state: 'opened' }), kept = '1 + ' + restated;
      ok(!E.confirmFits(card, restated) && !E.confirmFits(card, kept) && !E.confirmFits(card, '(' + restated + ')'), `${where}: no confirmation for a line that keeps the group closed (${restated})`);
      ok(opened.ok && E.confirmFits(card, opened.joined) && E.confirmFits(card, S.check('Simplify ' + card.line, [opened.joined]).lines[0]), `${where}: the confirmation fits the opened line ${opened.joined}`);
      ok(!E.confirmFits(card, '') && !E.confirmFits(card, 'x = 2') && !E.confirmFits({ confirm: null }, opened.joined), `${where}: confirmFits refuses what is not an expression, and a card with no confirmation`);
    }
    // the shapes captions name what the picture holds: both shapes, or the outlined terms of one shape
    if (card.caption.key === 'pm-shapes' || card.caption.key === 'pm-shapes-a') {
      const en = say([card.caption], 'en'), an = /^[aefhilmnorsx]$/.test(F.letter);
      ok(T.sides[0].likes.filter((L) => L.power >= 1).length >= 2 && card.caption.key === (an ? 'pm-shapes' : 'pm-shapes-a') && (an ? /^An [a-z]² square and an [a-z] bar/ : /^A [a-z]² square and a [a-z] bar/).test(en), `${where}: "an x² square and an x bar" (or "a y² square and a y bar") only with both shapes drawn (${en})`);
    }
    if (card.caption.key === 'pm-shapes-x' || card.caption.key === 'pm-shapes-x2') {
      const pw = card.caption.key === 'pm-shapes-x' ? 1 : 2, marked = card.marks.map((id) => T.sides[0].terms.find((t) => t.id === id)).filter(Boolean);
      ok(T.sides[0].likes.filter((L) => L.power >= 1).length === 1 && marked.length >= 2 && marked.every((t) => t.power === pw), `${where}: the one-shape caption only when every outlined term is that shape (${card.caption.key})`);
    }
    return drawn;
  }
  // the demo: other numbers than the student's (every coefficient, kind by kind), opened totals that differ from the
  // student's corrected totals, a line the engine calls ok, the leak guard, both tile states, and nothing from the
  // student's corrected line or answer in any of its strings
  function checkDemo(where, r, card, F) {
    pm.demos++;
    const d = card.demo, T = S.terms(card.line), Td = S.terms(d.line);
    ok(Td.ok && Td.normalized === d.line && d.expr === P.pretty(d.line), `${where} demo: a readable group (${d.line})`);
    if (!Td.ok) return;
    const sd = T.sides[0], dd = Td.sides[0], g = dd.groups.find((x) => x.id === d.groupId);
    ok(g && g.paren && g.factor.n === -1 && g.termIds.join() === d.marks.join(), `${where} demo: a group taken away, its terms marked`);
    const mine = {}; sd.terms.forEach((t) => { (mine[t.power] = mine[t.power] || []).push(Math.abs(t.coef.n), Math.abs(t.value.n)); });
    ok(dd.terms.every((t) => !(mine[t.power] || []).includes(Math.abs(t.coef.n))), `${where} demo: every number differs from the student's (${d.line} vs ${card.line})`);
    // and from every kind's combined total of the student's line, written or flipped (a demo term that reads like the
    // student's x total, even in another expression, is a total shown before its line)
    const totals = {}; sd.likes.forEach((L) => { totals[L.power] = Math.abs(L.total.n); });
    ok(dd.terms.every((t) => totals[t.power] === undefined || (Math.abs(t.coef.n) !== totals[t.power] && Math.abs(t.value.n) !== totals[t.power])), `${where} demo: no number of it is a kind's total of the student's line (${d.line} vs totals ${JSON.stringify(totals)})`);
    sd.likes.forEach((L) => {
      const Ld = dd.likes.find((x) => x.power === L.power);
      if (Ld && L.termIds.length >= 2) ok(Math.abs(Ld.total.n) !== Math.abs(L.total.n), `${where} demo: the ${L.like} total ${Ld.total.n} differs from the student's ${L.total.n}`);
    });
    const chk = S.check('Simplify ' + d.line, [d.opened]);
    ok(chk.ok && chk.lines[0].status === 'ok' && chk.state !== 'wrong', `${where} demo: the engine calls the opened line ${d.opened} ok`);
    const opened = P.symbols(Td, { state: 'opened' });
    ok(opened.ok && opened.joined === d.opened, `${where} demo: the opened line is the symbols picture's`);
    const w = P.tiles(Td, { state: 'written', focus: d.groupId }), o = P.tiles(Td, { state: 'opened', focus: d.groupId });
    ok(w.ok && o.ok && w.state === 'written' && o.state === 'opened', `${where} demo: both tile states draw`);
    ok(d.flipped.length === g.termIds.length && d.flipped.every((f, i) => { const t = dd.terms.find((x) => x.id === g.termIds[i]); return f.a === P.termText(t.coef, t.variable, t.power, t.written) && f.b === P.termText(t.value, t.variable, t.power, t.written); }), `${where} demo: "a became b" lists each term as written and flipped`);
    ok(d.words.map((x) => x.key).join() === 'pm-demo-intro,pm-demo-flipped,pm-demo-then' && d.words[2].params.n === card.lineNo, `${where} demo: its three sentences`);
    ['en', 'es'].forEach((lang) => {
      d.words.forEach((item) => ok(fills(item, lang) !== null, `${where} demo (${lang}): ${item.key} fills its placeholders`));
      // the student's corrected line, the line before simplified, the answer and the kind totals never appear in the
      // demo: in its words, its chip and tile labels, its drawn DOM, or its sentences
      [w, o].forEach((scn) => {
        visibleStrings(scn, lang).forEach(({ from, s }) => stringHits('demo ' + from, s, F.all, F.letter).forEach((h) => ok(false, `${where} (${lang}): ${h}`)));
        domHits(scn, F.all, lang, null, F.letter).forEach((h) => ok(false, `${where} demo (${lang}): ${h}`));
      });
      stringHits('demo words', say(d.words, lang), F.all, F.letter).forEach((h) => ok(false, `${where} (${lang}): ${h}`));
      ok(S.leakCheck([say(w.text, lang), say(o.text, lang), say(d.words, lang), d.opened].join(' '), r.problem) === null, `${where} demo (${lang}): the leak guard passes its words`);
    });
  }

  // a) the chooser table: expected kind and picture (null: no card, the text hints as before)
  const K = (kind, model, more) => Object.assign({ kind, model }, more || {});
  const TABLE = [
    // the owner's examples (plan sections B and C)
    ['owner A', 'Simplify (7x + 6) − (x + 2)', ['6x + 8'], K('group-sign', 'tiles', { prevIndex: -1, groupId: 'g0.1', marks: ['t0.2', 't0.3', 'g0.1'], caption: 'pm-group', demo: '4x − (2x + 3)', tag: 'distribute-negative' })],
    ['owner A2', 'Simplify (7x + 6) − (x + 2)', ['7x + 6 − x + 2'], K('group-sign', 'tiles', { groupId: 'g0.1', demo: '4x − (2x + 3)' })],
    ['owner A3', 'Simplify (7x + 6) − (x + 2)', ['7x + 6 − x + 2', '6x + 8'], K('group-sign', 'tiles', { prevIndex: -1, groupId: 'g0.1' })],
    ['owner B', 'Simplify (7x + 6) − (x + 2)', ['7x + 6 + x + 2'], K('group-sign', 'tiles', { groupId: 'g0.1', tag: 'minus-dropped', demo: '4x − (2x + 3)' })],
    ['owner C1', 'Simplify 5x − 3(x − 2)', ['5x − 3x − 6'], K('group-sign', 'tiles', { groupId: 'g0.0', caption: 'pm-group', demo: true })],
    ['owner C2', 'Simplify 5x − 3(x − 2)', ['5x − 3x − 2'], K('group-copies', 'tiles', { groupId: 'g0.0', caption: 'pm-copies', tag: 'distribute-partial', demo: false, confirm: false })],
    ['copies with a minus', 'Simplify −2(x − 3) + 4', ['−2x − 3 + 4'], K('group-copies', 'tiles', { groupId: 'g0.0', caption: 'pm-copies', demo: false, confirm: false })],
    ['owner C3', 'Simplify 3(x − 4) + 2x', ['3x − 4 + 2x'], K('group-copies', 'tiles', { groupId: 'g0.0', caption: 'pm-copies', demo: false, confirm: false })],
    ['owner D1', 'Simplify 3x − x + 5 + 2', ['9x'], K('unlike-number', 'termGroups', { caption: 'pm-kinds', tag: 'combined-unlike' })],
    ['owner D2', 'Simplify 3x + 5 − x + 2', ['10x'], K('unlike-number', 'termGroups', { tag: 'kinds', marks: ['t0.1', 't0.3', 't0.0', 't0.2'] })],
    ['owner D3', 'Simplify 2x + 3', ['5'], K('unlike-number', 'termGroups')],
    ['owner E1', 'Simplify x² + 3x', ['4x²'], K('unlike-power', 'shapes', { caption: 'pm-shapes' })],
    ['owner E1 with y', 'Simplify y² + 3y', ['4y²'], K('unlike-power', 'shapes', { caption: 'pm-shapes-a' })],
    ['owner E1 with n', 'Simplify n² + 3n', ['4n²'], K('unlike-power', 'shapes', { caption: 'pm-shapes' })],
    ['owner E2', 'Simplify x + x', ['2x²'], K('unlike-power', 'shapes', { tag: 'like-terms-exponent', marks: ['t0.0', 't0.1'], caption: 'pm-shapes-x' })],
    ['owner E3', 'Simplify 3x + 2x', ['5x²'], K('unlike-power', 'shapes', { tag: 'like-terms-exponent', caption: 'pm-shapes-x' })],
    ['owner E4', 'Simplify x² + x²', ['x⁴'], K('unlike-power', 'shapes', { tag: 'like-terms-exponent', caption: 'pm-shapes-x2' })],
    ['one shape with a number', 'Simplify 2x + 3x + 1', ['5x² + 1'], K('unlike-power', 'shapes', { tag: 'like-terms-exponent', marks: ['t0.0', 't0.1'], caption: 'pm-shapes-x' })],
    ['two shapes, the power raised', 'Simplify 4x − 2 + x² − x + 3x²', ['4x³ + 3x − 2'], K('unlike-power', 'shapes', { tag: 'like-terms-exponent', caption: 'pm-shapes' })],
    ['owner F1', 'Simplify 3x − 5x', ['2x'], K('sign', 'numberLine', { like: 'x', caption: 'pm-jumps', tag: 'combine-sign' })],
    ['owner F2', 'Simplify 3x + 5 − 2x', ['5x + 5'], K('added', 'numberLine', { like: 'x', tag: 'combine-added' })],
    ['owner F3', 'Simplify −4x + 7 − 2x', ['−2x + 7'], K('sign', 'numberLine', { like: 'x' })],
    ['owner F4', 'Simplify 3x + 5 − x + 2', ['4x + 7'], K('added', 'numberLine', { like: 'x', marks: ['t0.0', 't0.2'] })],
    ['owner F5', 'Simplify 2x − 5x + 4 − 6', ['−3x + 10'], K('added', 'numberLine', { like: '1', marks: ['t0.2', 't0.3'] })],
    // the practice samples
    ['expr-1', 'Simplify 3(x − 4) + 2x', ['3x − 4 + 2x', '5x − 4'], K('group-copies', 'tiles', { prevIndex: -1, groupId: 'g0.0' })],
    ['expr-5', 'Simplify 4x² − 3x + 2 − (x² − 5x + 6)', ['4x² − 3x + 2 − x² − 5x + 6', '3x² − 8x + 8'], K('group-sign', 'tiles', { prevIndex: -1, groupId: 'g0.0', marks: ['t0.3', 't0.4', 't0.5', 'g0.0'], demo: true })],
    ['expr-7', 'Simplify 5x − 3(x − 2)', ['5x − 3x − 6', '2x − 6'], K('group-sign', 'tiles', { prevIndex: -1, groupId: 'g0.0' })],
    ['expr-13', 'Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2', '9x'], K('unlike-number', 'termGroups', { prevIndex: 0, marks: ['t0.2', 't0.3', 't0.0', 't0.1'] })],
    // the three lines the browser's picture-card flow writes on expr-13: the teacher view's rows no longer name the
    // chooser's tag, so the choice between "combined-unlike" (the engine's clue) and "kinds" (read from the terms) is
    // checked here
    ['expr-13 sample tag', 'Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2', '9x'], K('unlike-number', 'termGroups', { caption: 'pm-kinds', tag: 'combined-unlike' })],
    ['expr-13 10x tag', 'Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2', '10x'], K('unlike-number', 'termGroups', { caption: 'pm-kinds', tag: 'kinds' })],
    ['expr-13 8x tag', 'Simplify 3x + 5 − x + 2', ['3x − x + 5 + 2', '8x'], K('unlike-number', 'termGroups', { caption: 'pm-kinds', tag: 'kinds' })],
    ['expr-14', 'Simplify 2x − 5x + 4 − 6', ['3x − 2'], K('sign', 'numberLine', { prevIndex: -1, like: 'x', marks: ['t0.0', 't0.1'] })],
    ['expr-15', 'Simplify 4x − 2 + x² − x + 3x²', ['x² + 3x² + 4x − x − 2', '7x² − 2'], K('unlike-power', 'shapes', { prevIndex: 0, marks: ['t0.2', 't0.3', 't0.0', 't0.1'] })],
    // no picture: equations, x³ alone, fractions and decimals, two letters, a slip in the arithmetic, a term left out,
    // two kinds changed in different ways, a reversed subtraction, a correct sheet
    ['equation', 'Solve 3x + 8 − 5x = 2', ['2x + 8 = 2'], null],
    ['x³', 'Simplify x³ + 2x³', ['3x⁶'], null],
    ['fraction', 'Simplify 1/2 x + 3/2 x', ['x'], null],
    ['decimal', 'Simplify 0.5x + 1.5x + 1', ['x + 1'], null],
    ['two letters', 'Simplify 3x + 2y + x', ['4x + 2y + x'], null],
    ['arithmetic', 'Simplify 3x + 2x', ['6x'], null],
    ['arithmetic 2', 'Simplify 3x + 5 − x + 2', ['2x + 10'], null],
    ['term left out', 'Simplify 3x + 5 − x + 2', ['2x + 5'], null],
    ['kind left out', 'Simplify 3x + 5 − x + 2', ['2x'], null],
    ['terms left out', 'Simplify 3x + 5 − x + 2', ['3x'], null],
    ['terms left out 2', 'Simplify 3x + 5 − x + 2', ['−x'], null],
    ['x · x with x', 'Simplify x·x + x', ['2x + x'], null],
    ['x · x with x, combined', 'Simplify x·x + x', ['3x'], null],
    ['x · x with 2x', 'Simplify x·x + 2x', ['4x'], null],
    ['3x · 2x with x', 'Simplify 3x·2x + x', ['5x² + x'], null],
    ['reversed', 'Simplify (5x + 8) − (2x + 3)', ['(2x + 3) − (5x + 8)'], null],
    ['x · x', 'Simplify x · x', ['2x'], null],
    ['correct', 'Simplify (7x + 6) − (x + 2)', ['7x + 6 − x − 2', '6x + 4'], null],
    ['incomplete', 'Simplify (7x + 6) − (x + 2)', ['7x + 6 − x − 2'], null],
    ['unreadable', 'Simplify (7x + 6) − (x + 2)', ['7x + 6 − x − ('], null],
    // the fallbacks: too many tiles for a group picture (term groups, the caption for terms), a sign slip too far
    // for a number line is also too many tiles (no card)
    ['big group', 'Simplify 20x − (x + 15)', ['19x + 15'], K('group-sign', 'termGroups', { caption: 'pm-group-terms', demo: false })],
    ['big sizes', 'Simplify 13x + 2 − 3x + 5', ['16x + 7'], K('added', 'numberLine', { like: 'x' })],
    ['x³ with x', 'Simplify x³ + x', ['x⁴'], K('unlike-power', 'termGroups', { caption: 'pm-kinds' })]
  ];
  // the scouts' corpus (98 lines students write on like-terms and polynomial-subtraction work): kind and picture
  const G = ['group-sign', 'tiles'], GC = ['group-copies', 'tiles'], UN = ['unlike-number', 'termGroups'], UP = ['unlike-power', 'shapes'], SG = ['sign', 'numberLine'], AD = ['added', 'numberLine'];
  const CORPUS = [
    ['A1', 'Simplify (7x + 6) - (x + 2)', ['6x + 8'], G], ['A2', 'Simplify (7x + 6) - (x + 2)', ['7x + 6 - x + 2'], G], ['A3', 'Simplify (7x + 6) - (x + 2)', ['7x + 6 - x + 2', '6x + 8'], G],
    ['A4', 'Simplify 4x^2 - 3x + 2 - (x^2 - 5x + 6)', ['4x^2 - 3x + 2 - x^2 - 5x + 6'], G], ['A5', 'Simplify 5x - 3(x - 2)', ['5x - 3x - 6'], G], ['A6', 'Simplify 7 - 2(x + 3)', ['7 - 2x + 6'], G],
    ['A7', 'Simplify (3x^2 + 2x - 1) - (x^2 - 4x + 3)', ['3x^2 + 2x - 1 - x^2 - 4x + 3'], G], ['A8', 'Simplify (3x^2 + 2x - 1) - (x^2 - 4x + 3)', ['2x^2 - 2x + 2'], G],
    ['A9', 'Simplify -(x - 4) + 3x', ['-x - 4 + 3x'], G], ['A10', 'Simplify 2x - (3x - 5)', ['2x - 3x - 5'], G], ['A11', 'Simplify 8 - (2x + 3)', ['8 - 2x + 3'], G],
    ['A12', 'Simplify (5x + 1) - (2x - 7)', ['5x + 1 - 2x - 7', '3x - 6'], G], ['A13', 'Simplify (5x + 8) - (2x + 3)', ['5x + 8 - 2x + 3', '3x + 11'], G], ['A14', 'Simplify -(2x - 3) + 5x', ['-2x - 3 + 5x'], G],
    ['A15', 'Simplify 6x - 2(x - 1)', ['6x - 2x - 2', '4x - 2'], G], ['A16', 'Simplify (x^2 + 3x) - (2x^2 - x) + 4', ['x^2 + 3x - 2x^2 - x + 4'], G],
    ['A17', 'Simplify (4x - 1) - (x - 3) - (2x + 5)', ['4x - 1 - x + 3 - 2x + 5'], G], ['A18', 'Simplify (4x - 1) - (x - 3) - (2x + 5)', ['4x - 1 - x - 3 - 2x - 5'], G],
    ['B1', 'Simplify (7x + 6) - (x + 2)', ['7x + 6 + x + 2'], G], ['B2', 'Simplify (7x + 6) - (x + 2)', ['8x + 8'], G], ['B3', 'Simplify 2x - (3x - 5)', ['2x + 3x - 5'], G],
    ['B4', 'Simplify 4x^2 - 3x + 2 - (x^2 - 5x + 6)', ['5x^2 - 8x + 8'], G], ['B5', 'Simplify 7 - 2(x + 3)', ['7 + 2x + 6'], G],
    ['C1', 'Simplify 3(x - 4) + 2x', ['3x - 4 + 2x'], GC], ['C2', 'Simplify 2(3x + 1) - x', ['6x + 1 - x'], GC], ['C3', 'Simplify -2(x - 3) + 4', ['-2x - 3 + 4'], GC], ['C4', 'Simplify 5x - 3(x - 2)', ['5x - 3x - 2'], GC],
    ['C5', 'Simplify 4(2x - 3)', ['8x - 3'], GC], ['C6', 'Simplify 2(3x^2 - x + 5)', ['6x^2 - 2x + 5'], GC], ['C7', 'Simplify 3(x - 4) + 2x', ['5x - 4'], GC],
    ['D1', 'Simplify 3x + 7', ['10x'], UN], ['D2', 'Simplify 3x + 2', ['5x'], UN], ['D3', 'Simplify 3x + 2 + 4x', ['9x'], UN], ['D4', 'Simplify 3x + 5 - x + 2', ['9x'], UN],
    ['D5', 'Simplify 3x + 5 - x + 2', ['3x - x + 5 + 2', '9x'], UN], ['D6', 'Simplify 5x + 3 - 2x + 7', ['13x'], UN], ['D7', 'Simplify 2x + 3 + 4', ['9x'], UN], ['D8', 'Simplify 6x + 4 - 2', ['8x'], UN],
    ['D9', 'Simplify 4x - 2 + x^2 - x + 3x^2', ['7x^2 - 2'], UP], ['D10', 'Simplify 3x + 5 - x + 2', ['2x + 7x'], UN], ['D11', 'Simplify 2x + 3', ['5'], UN], ['D12', 'Simplify 3x + 5 - x + 2', ['2x + 7', '9x'], UN],
    ['E1', 'Simplify 3x^2 + 2x', ['5x^2'], UP], ['E2', 'Simplify 3x^2 + 2x', ['5x^3'], UP], ['E3', 'Simplify x^2 + 3x + 2x^2', ['6x^2'], UP], ['E4', 'Simplify x^2 + x', ['x^3'], UP], ['E5', 'Simplify x^2 + x', ['2x^2'], UP],
    ['E6', 'Simplify 4x - 2 + x^2 - x + 3x^2', ['4x^2 + 3x - 2', '7x^2 - 2'], UP], ['E7', 'Simplify x + x', ['x^2'], UP], ['E8', 'Simplify 3x + 2x', ['5x^2'], UP], ['E9', 'Simplify 3x^2 + x^2', ['4x^4'], UP],
    ['E10', 'Simplify x^2 + x^2', ['x^4'], UP], ['E11', 'Simplify x * x', ['2x'], null], ['E12', 'Simplify 3x * 2x', ['5x^2'], null], ['E13', 'Simplify 4x - 2 + x^2 - x + 3x^2', ['4x^3 + 3x - 2'], UP], ['E14', 'Simplify 2x + 3x + 1', ['5x^2 + 1'], UP],
    ['F1', 'Simplify 3x - 5x', ['2x'], SG], ['F2', 'Simplify 3x - 5x + 1', ['2x + 1'], SG], ['F3', 'Simplify -4x + 7 - 2x', ['-2x + 7'], SG], ['F4', 'Simplify 3x + 5 - 2x', ['5x + 5'], AD], ['F5', 'Simplify 3x + 5 - x + 2', ['4x + 7'], AD],
    ['F6', 'Simplify 2x - 5x + 4 - 6', ['3x - 2'], SG], ['F7', 'Simplify 2x - 5x + 4 - 6', ['-3x + 2'], SG], ['F8', 'Simplify 5x - 3 - 2x + 7', ['3x - 10'], AD], ['F9', 'Simplify 5x - 3 - 2x + 7', ['3x - 4'], SG],
    ['F10', 'Simplify -3x - 4x', ['7x'], SG], ['F11', 'Simplify -3x - 4x', ['-x'], SG], ['F12', 'Simplify 7 - 2x + 3x', ['7 - 5x'], AD], ['F13', 'Simplify 4x^2 - 3x + 2 - x^2 + 5x - 6', ['3x^2 - 2x - 4'], SG],
    ['F14', 'Simplify 4x^2 - 3x + 2 - x^2 + 5x - 6', ['3x^2 + 2x + 4'], SG], ['F15', 'Simplify 2x - 5x + 4 - 6', ['3x + 2'], SG], ['F16', 'Simplify 3x + 5 - x + 2', ['3x - x + 5 + 2', '4x + 7'], AD],
    ['F17', 'Simplify -x + 4 - 3x', ['2x + 4'], SG], ['F18', 'Simplify 6 - 9 + 2x', ['3 + 2x'], SG],
    ['G1', 'Simplify 3x + 5 - x + 2', ['2x + 5'], null], ['G2', 'Simplify 5x + 3 - 2x + 7', ['3x + 7'], null], ['G3', 'Simplify 4x - 2 + x^2 - x + 3x^2', ['4x^2 + 4x - 2'], null], ['G4', 'Simplify (7x + 6) - (x + 2)', ['6x + 6'], null], ['G5', 'Simplify 3x + 5 - x + 2', ['3x + 7'], null],
    ['H1', 'Simplify 3x + 2x', ['6x'], null], ['H2', 'Simplify 3x + 2x + 4', ['6x + 4'], null], ['H3', 'Simplify 3x + 5 - x + 2', ['2x + 10'], null], ['H4', 'Simplify 2x + 3x', ['5'], null], ['H5', 'Simplify 7x - x', ['7'], null], ['H6', 'Simplify 7x - x', ['7x'], null],
    ['I1', 'Simplify (5x + 8) - (2x + 3)', ['(2x + 3) - (5x + 8)'], null], ['I2', 'Simplify (5x + 8) - (2x + 3)', ['2x + 3 - 5x - 8', '-3x - 5'], null], ['I3', 'Simplify (2x^2 + 5) - (x^2 - 3x)', ['-x^2 - 3x - 5'], null],
    ['J1', 'Simplify 3x + 5 - x + 2', ['3x + 5 - x + 2 = 9x'], UN], ['J2', 'Simplify 3x + 5 - x + 2', ['3x - x = 2x + 5 + 2 = 2x + 7'], null], ['J3', 'Simplify (7x + 6) - (x + 2)', ['(7x + 6) - (x + 2) = 7x + 6 - x + 2 = 6x + 8'], G],
    ['J4', 'Simplify 3x + 5 - x + 2', ['= 4x + 7'], AD], ['J5', 'Simplify 3x + 5 - x + 2', ['2x + 7 = 0'], null],
    ['K1', 'Simplify (7x + 6) - (x + 2)', ['7x + 6 - x - 2', '6x + 4'], null], ['K2', 'Simplify 3x + 5 - x + 2', ['3x + 5 - x + 2 = 2x + 7'], null], ['K3', 'Simplify x + x', ['2x'], null], ['K4', 'Simplify 5x + 3 - 2x + 7', ['3x + 10'], null], ['K5', 'Simplify 3 - 2(x + 3)', ['1(x + 3)'], null]
  ];
  function expectCard(where, r, card, e) {
    if (e === null) { ok(card === null, `${where}: no card (got ${card && card.kind + ' ' + card.model})`); return; }
    ok(!!card, `${where}: a card`);
    if (!card) return;
    ok(card.kind === e.kind && card.model === e.model, `${where}: ${e.kind} on ${e.model} (got ${card.kind} on ${card.model})`);
    if (e.prevIndex !== undefined) ok(card.prevIndex === e.prevIndex, `${where}: drawn from ${e.prevIndex < 0 ? 'the problem' : 'line ' + (e.prevIndex + 1)}`);
    if (e.groupId !== undefined) ok(card.groupId === e.groupId, `${where}: group ${e.groupId} (got ${card.groupId})`);
    if (e.like !== undefined) ok(card.like === e.like, `${where}: kind ${e.like} (got ${card.like})`);
    if (e.marks !== undefined) ok(card.marks.join() === e.marks.join(), `${where}: marks ${e.marks} (got ${card.marks})`);
    if (e.caption !== undefined) ok(card.caption.key === e.caption, `${where}: caption ${e.caption} (got ${card.caption.key})`);
    if (e.tag !== undefined) ok(card.tag === e.tag, `${where}: tag ${e.tag} (got ${card.tag})`);
    if (e.demo === true) ok(!!card.demo, `${where}: a demo on other numbers`);
    if (e.demo === false) ok(card.demo === null, `${where}: no demo`);
    if (typeof e.demo === 'string') ok(!!card.demo && card.demo.expr === e.demo, `${where}: demo ${e.demo} (got ${card.demo && card.demo.expr})`);
    if (e.confirm === false) ok(card.confirm === null, `${where}: no confirmation (nothing flips)`);
    checkCard(where, r, card);
  }
  TABLE.forEach(([label, problem, lines, e]) => {
    const r = S.check(problem, lines), before = JSON.stringify(r);
    let card = null;
    try { card = E.forMistake(r); } catch (err) { ok(false, `${label}: forMistake threw ${err.message}`); return; }
    ok(JSON.stringify(r) === before, `${label}: the check result is not changed`);
    expectCard(label, r, card, e);
  });
  CORPUS.forEach(([id, problem, lines, e]) => {
    const r = S.check(problem, lines);
    let card = null;
    try { card = E.forMistake(r); } catch (err) { ok(false, `corpus ${id}: forMistake threw ${err.message}`); return; }
    expectCard('corpus ' + id, r, card, e === null ? null : { kind: e[0], model: e[1] });
  });
  // the same card in Spanish is the same data (the words come from the page's strings)
  ok(JSON.stringify(E.forMistake(S.check('Simplify (7x + 6) − (x + 2)', ['6x + 8']))) === JSON.stringify(E.forMistake(S.check('Simplify (7x + 6) − (x + 2)', ['6x + 8']))), 'forMistake: the same input gives the same card');

  // b) a fuzz of generated like-terms lines with scripted slips: flip one kind's sign, add the sizes, merge a number
  //    into x, raise the power, a minus that reaches part of a group, a minus dropped. The chooser never throws, every
  //    card passes the leak tests, the check result is never changed.
  {
    let seed = Number(process.env.EXPLORE_FUZZ_SEED) || 20261023;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
    const termText = (c, p) => P.termText({ n: c, d: 1 }, 'x', p, 'integer');
    const join = (terms) => terms.map((t, i) => (i === 0 ? termText(t.c, t.p) : (t.c < 0 ? ' − ' : ' + ') + termText(Math.abs(t.c), t.p))).join('');
    const polyText = (byPower) => { const ts = Object.keys(byPower).map(Number).sort((a, b) => b - a).filter((p) => byPower[p] !== 0).map((p) => ({ c: byPower[p], p })); return ts.length ? join(ts) : '0'; };
    const N = Number(process.env.EXPLORE_PM_FUZZ) || 300, kinds = {};
    let made = 0, cards = 0, tries = 0;
    while (made < N && tries++ < N * 4) {
      const withX2 = rnd() < 0.3, powers = withX2 ? [2, 1, 0] : [1, 0], terms = [];
      powers.forEach((p) => { const n = int(1, 3); for (let i = 0; i < n; i++) terms.push({ c: int(1, 9) * (rnd() < 0.4 ? -1 : 1), p }); });
      for (let i = terms.length - 1; i > 0; i--) { const j = int(0, i), t = terms[i]; terms[i] = terms[j]; terms[j] = t; }
      const totals = {}; terms.forEach((t) => { totals[t.p] = (totals[t.p] || 0) + t.c; });
      const sizes = {}; terms.forEach((t) => { sizes[t.p] = (sizes[t.p] || 0) + Math.abs(t.c); });
      const count = {}; terms.forEach((t) => { count[t.p] = (count[t.p] || 0) + 1; });
      let body, slip, line;
      const shape = rnd() < 0.35 ? pick(['minus', 'k-minus', 'k-plus']) : 'plain';
      if (shape === 'plain') {
        body = join(terms);
        const multi = Object.keys(totals).map(Number).filter((p) => count[p] >= 2), mixed = multi.filter((p) => sizes[p] !== Math.abs(totals[p]));
        const options = [];
        if (multi.some((p) => totals[p] !== 0)) options.push('flip');
        if (mixed.length) options.push('added');
        if (totals[1] && totals[0]) options.push('merge');
        if (count[1] >= 2 && !withX2 && totals[1]) options.push('power');
        if (!options.length) continue;
        slip = pick(options);
        const got = Object.assign({}, totals);
        if (slip === 'flip') { const p = pick(multi.filter((q) => totals[q] !== 0)); got[p] = -totals[p]; }
        if (slip === 'added') { const p = pick(mixed); got[p] = sizes[p]; }
        if (slip === 'merge') { got[1] = totals[1] + totals[0]; got[0] = 0; }
        if (slip === 'power') { got[2] = totals[1]; got[1] = 0; }
        line = polyText(got);
      } else {
        // a − (b + c), a − k(b + c), k(b + c) + a: the group is two terms of different kinds, the rest outside
        const inside = [terms.find((t) => t.p === 1), terms.find((t) => t.p === 0)].map((t) => ({ c: Math.abs(t.c) * (rnd() < 0.3 ? -1 : 1), p: t.p }));
        const outside = terms.filter((t) => t !== terms.find((x) => x.p === 1) && t !== terms.find((x) => x.p === 0)).slice(0, 2);
        if (!outside.length) continue;
        const k = int(2, 3), out = join(outside), grp = join(inside);
        if (shape === 'minus') { body = out + ' − (' + grp + ')'; slip = pick(['partial', 'dropped']); line = slip === 'partial' ? out + ' − ' + join([inside[0]]).replace(/^−/, '') + (inside[1].c < 0 ? ' − ' : ' + ') + termText(Math.abs(inside[1].c), 0) : out + ' + ' + grp; }
        else if (shape === 'k-minus') { body = out + ' − ' + k + '(' + grp + ')'; slip = pick(['partial', 'dropped']); line = slip === 'partial' ? out + ' − ' + termText(k * Math.abs(inside[0].c), 1) + (inside[1].c * k < 0 ? ' + ' : ' − ') + termText(Math.abs(inside[1].c) * k, 0) : out + ' + ' + k + '(' + grp + ')'; }
        else { body = k + '(' + grp + ') + ' + out; slip = 'k-partial'; line = termText(k * inside[0].c, 1) + (inside[1].c < 0 ? ' − ' : ' + ') + termText(Math.abs(inside[1].c), 0) + ' + ' + out; }
        if (inside[0].c < 0 && shape !== 'k-plus') continue;   // keep the generated slips readable
      }
      const r = S.check('Simplify ' + body, [line]);
      if (!r.ok || r.state !== 'wrong') continue;
      made++;
      const before = JSON.stringify(r);
      let card = null;
      try { card = E.forMistake(r); } catch (err) { ok(false, `fuzz ${body} | ${line} (${slip}): forMistake threw ${err.message}`); continue; }
      ok(JSON.stringify(r) === before, `fuzz ${body} | ${line}: the check result is not changed`);
      if (!card) continue;
      cards++;
      kinds[card.kind + '/' + card.model] = (kinds[card.kind + '/' + card.model] || 0) + 1;
      checkCard(`fuzz ${body} | ${line} (${slip})`, r, card);
    }
    pm.fuzz = made; pm.fuzzCards = cards; pm.kinds = kinds;
    ok(made >= Math.min(N, 100) && cards >= made / 2, `fuzz: ${made} slips made, ${cards} cards (${JSON.stringify(kinds)})`);
    ok(['group-sign', 'group-copies', 'unlike-number', 'unlike-power', 'sign', 'added'].every((k) => Object.keys(kinds).some((x) => x.indexOf(k + '/') === 0)), `fuzz: every kind of card came up (${JSON.stringify(kinds)})`);
  }

  // c) config: offer 'off', the limit per problem, a choose override that picks the fallback, the demo switches
  {
    const r = S.check('Simplify (7x + 6) − (x + 2)', ['6x + 8']);
    ok(E.forMistake(r, { config: { mistakes: { offer: 'off' } } }) === null, 'config: offer off gives no card');
    ok(E.forMistake(r, { config: { mistakes: { offer: 'with-hint' } } }) !== null, 'config: offer with-hint still gives the card (the page shows hint 1 with it)');
    ok(E.forMistake(r, { count: 3 }) === null && E.forMistake(r, { count: 2 }) !== null, 'config: maxPerProblem 3 stops the fourth card');
    ok(E.forMistake(r, { count: 3, config: { mistakes: { maxPerProblem: 5 } } }) !== null, 'config: maxPerProblem can be raised');
    const fb = E.forMistake(r, { config: { mistakes: { choose: [{ on: 'group-sign', model: 'numberLine', fallback: 'termGroups' }] } } });
    ok(fb && fb.model === 'termGroups' && fb.caption.key === 'pm-group-terms' && fb.demo === null, 'config: a choose override picks the fallback when its model cannot draw a closed group');
    if (fb) checkCard('config fallback', r, fb);
    const sy = E.forMistake(r, { config: { mistakes: { choose: [{ on: 'group-sign', model: 'symbols' }] } } });
    ok(sy && sy.model === 'symbols' && sy.opts.focus === 'g0.1' && sy.caption.key === 'pm-group-terms', 'config: the symbols picture with the group in focus');
    if (sy) { checkCard('config symbols', r, sy); const scn = P.symbols(S.terms(sy.line), sy.opts); ok(scn.shapes.filter((c) => c.focus).map((c) => c.text).join(' ') === '- ( x + 2 )', 'config symbols: the chips of the group are in focus'); }
    ok(E.forMistake(r, { config: { mistakes: { choose: [{ on: 'group-sign', model: 'shapes' }] } } }) === null, 'config: a model with no caption for the kind gives no card');
    ok(E.forMistake(r, { config: { mistakes: { demo: { enabled: false } } } }).demo === null, 'config: demo off');
    const d3 = E.forMistake(r, { config: { mistakes: { demo: { shift: [3] } } } });
    ok(d3 && d3.demo && d3.demo.expr !== E.forMistake(r).demo.expr && /\(4x \+ 5\)/.test(d3.demo.expr), `config: demo.shift moves the numbers (${d3 && d3.demo && d3.demo.expr})`);
    if (d3 && d3.demo) checkCard('config shift 3', r, d3);
    ok(E.forMistake(r, { config: { mistakes: { demo: { tries: 0 } } } }).demo === null, 'config: demo.tries 0 leaves the button out');
    ok(E.forMistake(r, { config: { mistakes: { confirmAfterFix: false } } }).confirm === null, 'config: confirmAfterFix off');
    const s = S.check('Simplify 3x − 5x', ['2x']);
    const st = E.forMistake(s, { config: { mistakes: { choose: [{ on: 'sign', model: 'shapes', fallback: 'tiles' }] } } });
    ok(st && st.model === 'tiles' && st.caption.key === 'pm-tiles-signs' && st.opts.state === 'written' && !('focus' in st.opts), 'config: a sign slip falls back to written tiles with their own caption');
    if (st) checkCard('config sign tiles', s, st);
    ok(E.forMistake(S.check('Simplify 3x + 5 − x + 2', ['10x']), { config: { mistakes: { choose: [{ on: 'unlike-number', model: 'numberLine' }] } } }) === null, 'config: a number line has no caption for merged kinds');
    const M = E.mistakesConfig();
    ok(M.offer === 'first' && M.keepWhileEditing === true && M.confirmAfterFix === true && M.maxPerProblem === 3 && M.demo.enabled === true && M.hintToAI === true && M.numberLine.pin === false &&
      Array.isArray(M.choose) && M.choose.length === 6 && M.teacher.flagHintAfterPictures === 2, 'config: the mistakes section has every switch of the plan');
    ok(E.mistakesConfig({ mistakes: { offer: 'off' } }).offer === 'off' && E.mistakesConfig({ mistakes: { demo: { tries: 2 } } }).demo.shift.length === 3, 'config: overrides merge at every level');
    ok(M.demo.shift.join() === '1,2,3' && M.demo.outside.join() === '2,3,1,4,5' && M.demo.perList === 2, 'config: the demo search (shift, outside, perList) is config, not code');
    const o1 = E.forMistake(r, { config: { mistakes: { demo: { outside: [1] } } } });
    ok(o1 && o1.demo && /^3x − \(2x \+ 3\)$/.test(o1.demo.expr), `config: demo.outside sets the term outside the parentheses (${o1 && o1.demo && o1.demo.expr})`);
    ok(E.forMistake(r, { config: { mistakes: { demo: { perList: 0 } } } }).demo === null, 'config: demo.perList 0 tries no outside term, so no button');
    ok(E.forMistake(null) === null && E.forMistake({ ok: false }) === null && E.forMistake(S.check('Solve 2x = 4', ['x = 3'])) === null, 'forMistake: nothing to draw gives null');
  }

  // d) every pm- sentence has a home: said by forMistake or shown by the page (stage 3), in English and Spanish
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'explore.js'), 'utf8');
    const used = new Set((src.match(/'pm-[a-z0-9-]*[a-z0-9]'/g) || []).map((x) => x.slice(1, -1)));
    const PAGE = ['pm-tag', 'pm-of', 'pm-src', 'pm-hint', 'pm-ladder', 'pm-ladder-0', 'pm-outlined', 'pm-flip', 'pm-flip-back'];
    Object.keys(STR.en).filter((k) => /^pm-/.test(k)).forEach((k) => ok(used.has(k) || PAGE.includes(k), `strings: ${k} is said by forMistake or shown by the page`));
    [...used].forEach((k) => ok(typeof STR.en[k] === 'string' && typeof STR.es[k] === 'string', `strings: ${k} (used by forMistake) is in English and Spanish`));
    ['pm-group', 'pm-copies', 'pm-kinds', 'pm-shapes', 'pm-shapes-a', 'pm-shapes-x', 'pm-shapes-x2', 'pm-jumps', 'pm-demo-intro', 'pm-demo-flipped', 'pm-became', 'pm-demo-then', 'pm-fixed'].forEach((k) => ok(used.has(k), `strings: ${k} is used`));
  }
}

// -------------------------------------------------------------------------------- 8b. V4: "Open the frame"
// explore.eligible.parentheses 'opens': a line whose parentheses all have +1 or −1 in front starts in the flip phase
// (the tiles with their frames, closed); "Open the frame" writes the opened line, checked like every line the pictures
// write, and the caption about the flip comes after it. A number in front (3(x − 4), −3(x − 2)) still keeps it away.
const flipStats = { runs: 0, finished: 0 };
{
  const F = require('../src/fading.js');
  [['Simplify 4x² − 3x + 2 − (x² − 5x + 6)', true], ['Simplify 7x + 8 − (4x − 4)', true], ['Simplify (3x² − 3x − 2) − (x² + 3x − 5)', true],
    ['Simplify (2x + 3) + (x − 5)', true], ['Simplify 5x − 3(x − 2)', false], ['Simplify 3(x − 4) + 2x', false], ['Simplify 2x − (x − (3 − x))', false]].forEach(([prob, want]) => {
    const e = E.eligible(prob, []);
    ok(e.ok === want, `flip: ${prob} is ${want ? '' : 'not '}offered (${e.reason})`);
    if (!want) ok(e.reason === 'parentheses' || e.reason === 'unreadable' || e.reason === 'problem', `flip: ${prob} is refused for its parentheses (${e.reason})`);
    const off = E.eligible(prob, [], null, { config: { explore: { eligible: { parentheses: false } } } });
    ok(!off.ok && (off.reason === 'parentheses' || off.reason === e.reason), `flip: with parentheses false, ${prob} is refused (${off.reason})`);
  });
  // one student, step by step on expr-5
  const prob = 'Simplify 4x² − 3x + 2 − (x² − 5x + 6)', h = harness(prob, { label: 'flip expr-5' });
  const r0 = h.open();
  ok(h.view().phase === 'flip' && h.view().controls.openFrame === true, 'flip: the panel starts at "Open the frame"');
  ok(!h.view().controls.helpStart && !h.view().controls.another.offered, 'flip: nothing else to press yet');
  const sh = r0.effects.find((e) => e.type === 'show');
  ok(sh && sh.model === 'tiles' && sh.opts.state === 'written', 'flip: the tiles show the frames closed');
  ok(r0.effects.some((e) => e.type === 'focus' && e.target === 'flip'), 'flip: focus goes to Open the frame');
  ok(r0.effects.some((e) => e.type === 'say' && e.key === 'lab-flip'), 'flip: the prompt names the minus frame');
  ok(!r0.effects.some((e) => e.type === 'writeLine'), 'flip: opening the panel writes nothing');
  h.send({ type: 'tap', id: h.terms()[0].id });
  ok(h.view().phase === 'flip' && !trimmed(h.lines).length, 'flip: a tap on a term writes nothing');
  const r1 = h.send({ type: 'openFrame' }), w = r1.effects.filter((e) => e.type === 'writeLine');
  ok(w.length === 1 && w[0].index === 0 && S.normalize(w[0].text) === S.normalize('4x² − 3x + 2 − x² + 5x − 6'), `flip: Open the frame writes the opened line (${w[0] && w[0].text})`);
  const keys = r1.effects.filter((e) => e.type === 'say').map((e) => e.key);
  ok(keys[0] === 'lab-flip-line' && keys.includes('lab-start'), `flip: the flip caption, then the usual start (${keys.join(', ')})`);
  ok(h.view().phase === 'start', 'flip: then the usual start');
  ok(h.records.some((x) => x.kind === 'opened'), 'flip: the teacher record says the frame was opened');
  ok(play(h, {}), 'flip: expr-5 finishes after the flip');
  ok(E.teacherSummary(h.st).problem.some((x) => /Opened the parentheses with the pictures/.test(x)), 'flip: the teacher rows say so');
  ok(h.st.p.why && h.st.p.why.q.params.a && !/\(/.test(h.st.p.why.q.params.a + h.st.p.why.q.params.b), 'flip: the why question names opened terms');
  // a plain frame (nothing in front) says so
  const hp = harness('Simplify (2x + 3) + (x − 5)', { label: 'flip plain' });
  hp.open();
  ok(hp.lastSay('lab-flip-plain'), 'flip: a plain frame has its own prompt');
  hp.send({ type: 'openFrame' });
  ok(hp.lastSay('lab-flip-line-plain'), 'flip: and its own caption');
  // the student opens the parentheses themselves while the panel waits: the flow goes on from their line
  const ht = harness('Simplify 7x + 8 − (4x − 4)', { label: 'flip typed' });
  ht.open();
  ht.type('7x + 8 − 4x + 4');
  ok(ht.view().phase === 'start', `flip: a typed opened line moves on to the start (${ht.view().phase})`);
  // the opened line undone after sorting: back to Open the frame, never a guess on a line with parentheses
  const hu = harness('Simplify 7x + 8 − (4x − 4)', { label: 'flip undone' });
  hu.open();
  hu.send({ type: 'openFrame' });
  toPredict(hu);
  ok(hu.view().phase === 'predict', `flip undone: sorted and at the guess (${hu.view().phase})`);
  hu.lines = [];
  hu.send({ type: 'sheetChecked', result: S.check(hu.problem, []), lines: [] });
  ok(hu.view().phase === 'flip' && hu.view().controls.openFrame, `flip undone: Undo of every line goes back to Open the frame (${hu.view().phase})`);
  ok(play(hu, {}), 'flip undone: and the problem still finishes');
  // a typed line that keeps the frame (restated) stays at the flip
  const hk = harness('Simplify 7x + 8 − (4x − 4)', { label: 'flip kept' });
  hk.open();
  hk.type('8 + 7x − (4x − 4)');
  ok(hk.view().phase === 'flip', `flip: a line that keeps the frame stays at Open the frame (${hk.view().phase})`);
  // generated problems of the parentheses levels (src/fading.js), played to the end
  ['minus-group', 'poly-sub'].forEach((lv) => {
    for (let seed = 1; seed <= 25; seed++) {
      // the generator alone (the levels' anchors, the V5 pilot problems, would come first for every seed)
      const g = F.generate(lv, seed, null, { config: { fading: { levels: require('../src/pictures-config.js').fading.levels.map((L) => Object.assign({}, L, { anchors: [] })) } } });
      if (!ok(g.ok, `flip: ${lv} seed ${seed} makes a problem`)) continue;
      const hg = harness(g.problem.text, { label: lv + ' ' + seed, quiet: true });
      hg.open();
      ok(hg.view().phase === 'flip', `flip: ${g.problem.text} starts at the flip`);
      flipStats.runs++;
      if (play(hg, { guessMode: seed % 3 === 0 ? 'added' : 'right', rest: seed % 2 === 0 })) flipStats.finished++;
      ok(S.check(hg.problem, hg.lines).state === 'complete', `flip: ${g.problem.text} ends complete`);
    }
  });
}

// -------------------------------------------------------------------------------- 9. the code itself
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'explore.js'), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'(?:\\.|[^'\\])*'/g, "''");
  ok(!/\b(let|const|class)\s/.test(code) && !/=>/.test(code) && !/`/.test(code) && !/\.\.\.\w/.test(code), 'ES5: src/explore.js uses newer syntax');
  ok(!/\.(find|findIndex|includes|startsWith|endsWith)\(|Object\.assign|Array\.from|new (Set|Map)\b/.test(code.replace(/\bfind\(/g, 'FIND(')), 'ES5: src/explore.js uses newer library calls');
  ok(!/\b(document|window|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|setTimeout|setInterval|Date|Math\.random|navigator)\b/.test(code), 'src/explore.js has no DOM, clock, randomness, storage or network');
  ok(!/innerHTML/.test(code), 'src/explore.js has no innerHTML');
  // every lab- sentence has a home: said by src/explore.js, or a label the page shows (stage 4 builds the panel)
  const PAGE = ['lab-open', 'lab-panel', 'lab-close', 'lab-chips', 'lab-chips-problem', 'lab-keys', 'lab-changed', 'lab-line-badge', 'lab-help-start',
    'lab-sort-rest', 'lab-count', 'lab-pos', 'lab-neg', 'lab-none', 'lab-nl-guess', 'lab-guess', 'lab-zp-remove', 'lab-zp-remove-all', 'lab-join',
    'lab-nl-show', 'lab-tiles-btn', 'lab-another', 'lab-pause', 'lab-resume', 'lab-pre-answer', 'lab-why-own', 'lab-why-placeholder', 'lab-stop', 'lab-offer',
    'lab-flip-btn'];
  const used = new Set((src.match(/'lab-[a-z0-9-]*[a-z0-9]'/g) || []).map((s) => s.slice(1, -1)));
  // keys built from parts in src/explore.js
  ['lab-why-same-x', 'lab-why-same-x2', 'lab-why-same-1', 'lab-tiles-x', 'lab-tiles-x2', 'lab-tiles-1'].forEach((k) => used.add(k));
  Object.keys(STR.en).filter((k) => /^lab-/.test(k)).forEach((k) => ok(used.has(k) || PAGE.includes(k), `strings: ${k} is said by src/explore.js or shown by the page`));
  [...used].forEach((k) => ok(typeof STR.en[k] === 'string' && typeof STR.es[k] === 'string', `strings: ${k} (used by src/explore.js) is in English and Spanish`));
  ok(typeof E.view(E.init()) === 'object' && E.view(E.init()).phase === null, 'view: a new visit shows nothing');
  const st = E.step(undefined, { type: 'tick', seconds: 1 });
  ok(st.state && st.effects.length === 0, 'step: works from no state');
  ok(E.step(E.init(), { type: 'tap', id: 't0.0' }).effects.length === 0, 'step: events before open do nothing');
  ok(E.step(E.init(), { type: 'nonsense' }).effects.length === 0, 'step: unknown events do nothing');
}

fails.forEach((f) => console.log('FAIL explore: ' + f));
console.log(`Explore mode: ${ELIGIBLE.length} eligibility rows, ${GUESSES.length} guesses classified, ${stats.runs} scripted students (${stats.lines} lines written and checked ok, ${stats.pairs} zero pairs, one new line each), ${fuzz.runs} random students (${fuzz.events} events, ${fuzz.lines} lines, ${fuzz.finished} finished); the flip on ${flipStats.runs} generated parentheses problems (${flipStats.finished} finished); pictures for mistakes: ${pm.cards} cards through the leak tests in English and Spanish (${pm.demos} demos; ${pm.fuzz} generated slips, ${pm.fuzzCards} cards), ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
