/*
 * Guard trust on every commit (Simplify review K13, with the cases K02, K14 and K15 add). Usage: node test/trust.js
 *
 * Criterion 10 is "zero wrong verdicts": right work never flagged, finished work never told to keep going, and a guard
 * that turns red the day that stops being true. Each check below has a NEVER (what must not happen) and a STILL (what
 * must keep happening, so nobody turns the test green by deleting a signal or loosening the engine).
 *
 *  0. KNOWN: today's real failures, one entry each, with the cluster that fixes it. The test fails when a failure is
 *     not in KNOWN (a new break), when an entry in KNOWN now passes (it was fixed: remove it), or when KNOWN.length is
 *     not KNOWN_MAX. So the list only shrinks; raising KNOWN_MAX is on purpose, with an owner, said in the commit.
 *  1. The rewrite sweep: every bank and pool solution the engine finishes, each line rewritten as a student might write
 *     it, still right (sides swapped, the left side's terms in another order, "*" written, no spaces, x = n.0, a
 *     fraction answer as its decimal), and each middle line left out in turn. NEVER a rewritten line wrong or
 *     unreadable; NEVER a rewrite of a line that leaves the work unfinished (a swapped named form as the last line may
 *     be "right, not finished" only with the nudge that says to swap it back: fin-swap, fin-graph-x, fin-graph-cross).
 *     Lines with a word of two or more letters are not rewritten (printed). Generator fixes: never a "*" next to ÷ or
 *     /, and ≈ is a relation (so r ≈ -0.97 is never split).
 *  2. Stories (K02): the line the grey text asks for is accepted. Plain number stories: x = <line 1> and <line 1> = x
 *     are right steps (never wrong, unreadable or need-equation), x = <answer> is finished; STILL x = <answer + 1> is
 *     flagged. Evaluate stories: the bare line 1 is never flagged; STILL the Evaluate letter = <line 1> is wrong (RC7).
 *     Letter-expression stories: the bare line 1 is never flagged and a one-letter label line is never "wrong" (it is
 *     unreadable with err-label-expr).
 *  3. Hint 2's try-value sentence never states a constant answer (rule 2; K03 builds the fix, on proto/v1-hints): on a
 *     problem whose value does not depend on its letter, the flagged line carries no try-value fact, and the sentence
 *     from src/strings.js passes S.leakCheck in English and Spanish. STILL: on other letter problems the fact is there.
 *  4. A decimal written with a comma (K04 part 6, waits for the owner's O11) is never a named slip in its scope.
 *  5. The side paths judge like the engine (K15): every warm-up item's answer is right; its unfinished forms (the
 *     problem copied, v = 2n/2, the answer with its sides swapped) are "keep" (never a miss) and their sentence passes
 *     the leak guard in English and Spanish; "x is 7" is "keep"; a flagged answer is a miss. The unlock check's census
 *     lives in test/unlock.js (5b).
 *
 * Other trust guards live with their fixes, and this file does not run them twice: test/run.js and test/content.js
 * (every solution finishes, every planted sample is flagged at its line; the V1- cases of test/cases.js for K02, K04,
 * K06 and K14), test/unlock.js 5b (no pass after a missed direct prerequisite, no gap on a skill answered right),
 * test/regents.js (a side line after a slip costs no credit), test/strings-selftest.js (every mistake has its mt-
 * phrase), K01's browser checks (Enter and "+ Add a line" give an empty line), K09's test/progress.js 4c (the card).
 * No line here is copied from test/real/work/; cases are named by problem id or math, never by a student.
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const NX = require('../src/steps.js');
const W = require('../data/warmups.json');

let checks = 0;
const fails = [], hits = [], counts = {};
const cnt = (k, n) => { counts[k] = (counts[k] || 0) + (n === undefined ? 1 : n); };
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
// a trust check: `id` names the case (check + problem id + line); a failure is fine only when KNOWN lists it
function trust(cond, id, what) { checks++; if (!cond) hits.push({ id, what }); return !!cond; }

// ---------------------------------------------------------------- 0. KNOWN
// Today's real failures on this branch (proto/v1-engine), each with its owner. K03's rows go once the hints builder's
// constant guard is merged: the test then lists them as fixed, and they are removed with KNOWN_MAX lowered.
const KNOWN = [
  // 3. the try-value sentence states the constant answer (rule 2): K03 removes the fact on these
  { id: 'try-value-fact pool-found-term-meaning-6', owner: 'K03' },
  { id: 'try-value-fact pool-expr-divide-monomials-8', owner: 'K03' },
  { id: 'try-value-fact pool-expr-divide-monomials-9', owner: 'K03' },
  { id: 'try-value-fact typed Simplify (10x³) ÷ (5x³)', owner: 'K03' },
  { id: 'try-value-fact typed Simplify 4n − 4n + 7', owner: 'K03' },
  { id: 'try-value-fact typed Simplify 3x + 5 − 3x', owner: 'K03' },
  { id: 'try-value-letter', owner: 'K03' },
  // the same leak, as the sentence the page would show: the leak guard passes it today (K03 part 3 refuses it)
  { id: 'try-value-words en pool-found-term-meaning-6', owner: 'K03' },
  { id: 'try-value-words es pool-found-term-meaning-6', owner: 'K03' },
  { id: 'try-value-words en pool-expr-divide-monomials-8', owner: 'K03' },
  { id: 'try-value-words es pool-expr-divide-monomials-8', owner: 'K03' },
  { id: 'try-value-words en pool-expr-divide-monomials-9', owner: 'K03' },
  { id: 'try-value-words es pool-expr-divide-monomials-9', owner: 'K03' },
  { id: 'try-value-words en typed Simplify (10x³) ÷ (5x³)', owner: 'K03' },
  { id: 'try-value-words es typed Simplify (10x³) ÷ (5x³)', owner: 'K03' },
  { id: 'try-value-words en typed Simplify 4n − 4n + 7', owner: 'K03' },
  { id: 'try-value-words es typed Simplify 4n − 4n + 7', owner: 'K03' },
  { id: 'try-value-words en typed Simplify 3x + 5 − 3x', owner: 'K03' },
  { id: 'try-value-words es typed Simplify 3x + 5 − 3x', owner: 'K03' },
  // 4. a decimal written with a comma, in K04 part 6's scope: waits for the owner's O11
  { id: 'decimal-comma pool-num-accuracy-5', owner: 'K04-6' }
];
const KNOWN_MAX = 20;

// ---------------------------------------------------------------- 1. the rewrite sweep
const REL = /(<=|>=|≤|≥|≈|<|>|=)/;
const FLIP = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '≤': '≥', '≥': '≤', '=': '=', '≈': '≈' };
function splitTerms(side) {
  const out = []; let depth = 0, cur = '';
  const s = side.trim();
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (depth === 0 && (c === '+' || c === '-' || c === '−') && i > 0 && !/[\^*\/(=<>≤≥≈÷]\s*$/.test(s.slice(0, i))) { out.push(cur.trim()); cur = c; }
    else cur += c;
  }
  out.push(cur.trim());
  return out.filter((t) => t !== '');
}
const joinTerms = (ts) => ts.map((t, i) => (i === 0 ? t.replace(/^\+\s*/, '') : /^[+\-−]/.test(t) ? t[0] + ' ' + t.slice(1).trim() : '+ ' + t)).join(' ');
const REWRITES = {
  swapSides(line) { const p = line.split(REL); return p.length === 3 ? p[2].trim() + ' ' + FLIP[p[1]] + ' ' + p[0].trim() : null; },
  reorderLeft(line) {
    const p = line.split(REL), ts = splitTerms(p[0]);
    if (ts.length < 2) return null;
    const re = joinTerms(ts.slice().reverse());
    if (re.replace(/\s/g, '') === p[0].replace(/\s/g, '')) return null;
    return p.length === 3 ? re + ' ' + p[1] + ' ' + p[2].trim() : (p.length === 1 ? re : null);
  },
  // never next to ÷ or / (18x⁴ ÷ 3x² as 18*x⁴ ÷ 3*x² is (18x⁴ ÷ 3)·x², another expression)
  explicitTimes(line) { if (/[÷\/]/.test(line)) return null; const v = line.replace(/(\d)\s*([a-z(])/g, '$1*$2'); return v === line ? null : v; },
  noSpaces(line) { if (/\d\s+\d/.test(line)) return null; const v = line.replace(/\s+/g, ''); return v === line ? null : v; },
  pointZero(line) { const m = line.match(/^\s*([a-z])\s*=\s*(-?\d+)\s*$/); return m ? m[1] + ' = ' + m[2] + '.0' : null; },
  decimalAnswer(line) {
    const m = line.match(/^\s*([a-z])\s*=\s*(-?\d+)\s*\/\s*(\d+)\s*$/);
    if (!m) return null;
    const s = String(Number(m[2]) / Number(m[3]));
    return s.length > 8 || !/\./.test(s) ? null : m[1] + ' = ' + s;
  }
};
const SWAP_NUDGES = ['fin-swap', 'fin-graph-x', 'fin-graph-cross'];
{
  let base = 0;
  for (const p of D.problems) {
    const sol = p.solution; if (!sol || !sol.length) continue;
    const text = p.target || p.text, opts = p.story ? { word: true } : undefined;
    let r0; try { r0 = S.check(text, sol, opts); } catch (e) { continue; }
    if (r0.state !== 'complete') continue;   // test/run.js and test/content.js own "every solution finishes"
    base++;
    for (const name of Object.keys(REWRITES)) {
      for (let i = 0; i < sol.length; i++) {
        if (/[a-z]{2,}/i.test(sol[i].replace(/sqrt|abs/g, ''))) { if (name === 'swapSides') cnt('skipped: a line with a word'); continue; }
        let v; try { v = REWRITES[name](sol[i]); } catch (e) { v = null; }
        if (!v || v === sol[i]) continue;
        const lines = sol.slice(); lines[i] = v;
        let r; try { r = S.check(text, lines, opts); } catch (e) { trust(false, `rewrite ${name} ${p.id} line ${i + 1}`, 'threw'); continue; }
        cnt('rewrites: ' + name);
        const L = r.lines[i] || {};
        trust(!(L.status === 'wrong' || L.status === 'unreadable' || r.firstWrong >= 0 || r.firstUnreadable >= 0),
          `rewrite ${name} ${p.id} line ${i + 1}`, `"${sol[i]}" as "${v}" is ${L.status} (${L.reason || L.messageKey || ''})`);
        if (r.firstWrong < 0 && r.firstUnreadable < 0) {
          const nudged = name === 'swapSides' && r.state === 'incomplete' && SWAP_NUDGES.indexOf(r.messageKey) >= 0;
          if (nudged) cnt('swapped named form: right, not finished, with the swap nudge');
          trust(r.state === 'complete' || nudged, `end-state ${name} ${p.id} line ${i + 1}`, `"${v}" leaves the work ${r.state} (${r.messageKey})`);
        }
      }
    }
    // each middle line left out in turn: never a line flagged (the work may be unfinished: the line held the only value)
    for (let k = 1; k < sol.length - 1; k++) {
      const lines = sol.slice(0, k).concat(sol.slice(k + 1));
      let r; try { r = S.check(text, lines, opts); } catch (e) { r = null; }
      cnt('middle lines left out');
      trust(!!r && r.firstWrong < 0 && r.firstUnreadable < 0, `skip ${p.id} line ${k + 1}`, `leaving out line ${k + 1} flags line ${r ? Math.max(r.firstWrong, r.firstUnreadable) + 1 : '?'}`);
    }
  }
  cnt('solutions swept', base);
}

// ---------------------------------------------------------------- 2. stories (K02)
{
  let num = 0, ev = 0, letter = 0;
  for (const p of D.problems) {
    if (!p.story || !p.target || !p.solution || !p.solution.length) continue;
    const P = S.analyzeProblem(p.target);
    if (!P.ok || P.kind !== 'expr') continue;
    const line1 = p.solution[0], o = { word: true };
    const st = (lines) => { try { return S.check(p.target, lines, o); } catch (e) { return null; } };
    const flagged = (r) => !r || r.firstWrong >= 0 || r.firstUnreadable >= 0 || r.state === 'need-equation';
    if (P.numeric && !P.evaluate) {
      num++;
      // the answer as the worked solution writes it (its last line, after a label if it has one)
      const lastSol = p.solution[p.solution.length - 1], ans = /=/.test(lastSol) ? lastSol.split('=').pop().trim() : lastSol.trim();
      trust(!flagged(st(['x = ' + line1])), `story x=line1 ${p.id}`, `x = ${line1}`);
      trust(!flagged(st([line1 + ' = x'])), `story line1=x ${p.id}`, `${line1} = x`);
      const rA = st(['x = ' + ans]);
      trust(!!rA && rA.state === 'complete', `story x=answer ${p.id}`, `x = ${ans} is ${rA && rA.state}`);
      // STILL: a labeled wrong number stays flagged
      const P1 = S.analyzeProblem('Simplify ' + ans);
      const wrong = P1.ok && P1.answerText ? '(' + ans + ') + 1' : null;
      if (wrong) { const rw = st(['x = ' + wrong]); ok(!!rw && rw.firstWrong === 0, `still: story ${p.id}: x = ${wrong} is flagged (${rw && rw.state})`); }
    } else if (P.numeric && P.evaluate) {
      ev++;
      trust(!flagged(st([line1])), `story evaluate bare ${p.id}`, line1);
      const r7 = st([P.evaluate.variable + ' = ' + line1]);
      ok(!!r7 && r7.firstWrong === 0, `still (RC7): story ${p.id}: ${P.evaluate.variable} = ${line1} stays wrong (${r7 && r7.state})`);
    } else {
      letter++;
      trust(!flagged(st([line1])), `story letter bare ${p.id}`, line1);
      const lab = ['y', 'V', 'A', 'P'].filter((l) => l.toLowerCase() !== P.variable)[0];
      const rl = st([lab + ' = ' + line1]);
      trust(!!rl && rl.firstWrong < 0, `story letter label ${p.id}`, `${lab} = ${line1} is ${rl && rl.state}`);
    }
  }
  cnt('number stories', num); cnt('Evaluate stories', ev); cnt('letter-expression stories', letter);
  ok(num >= 90 && ev >= 20 && letter >= 50, `the story families are all there (${num} number, ${ev} Evaluate, ${letter} letter)`);
}

// ---------------------------------------------------------------- 3. hint 2: the try-value sentence and a constant answer
{
  // the problem's value at 2, 3 and 5 (a letter problem whose value never changes has one number for its answer)
  const valueAt = (P, x) => { try { const m = require('mathjs'); return m.evaluate(P.expr.text || P.normalized, { [P.variable]: x }); } catch (e) { return NaN; } };
  const isConst = (P) => { const a = valueAt(P, 2), b = valueAt(P, 3), c = valueAt(P, 5); return isFinite(a) && Math.abs(a - b) < 1e-9 && Math.abs(a - c) < 1e-9 ? a : null; };
  // the page's own fill (src/app.js builtInHint, the try-value sentence): {x} the value, {p} the line before, {a} its
  // value, {n} the flagged line, {b} its value; the line labels as the page writes them
  const fill = (lang, P, f) => S.fillMessage(T[lang]['try-value'], { x: f.value, v: P.variable, p: lang === 'es' ? 'el problema' : 'the problem', a: S.fmtNum(f.previous), n: lang === 'es' ? 'la línea 1' : 'line 1', b: S.fmtNum(f.line) });
  let shown = 0, withFact = 0;
  const cases = D.problems.filter((p) => !p.story && p.sample).map((p) => ({ id: p.id, text: p.text, lines: p.sample }))
    .concat([['Simplify (10x³) ÷ (5x³)', ['5x^0']], ['Simplify 4n − 4n + 7', ['8n + 7']], ['Simplify 3x + 5 − 3x', ['6x + 5']], ['Simplify 3(x + 2) − 3x', ['3x + 6 − 3x']]]
      .map(([text, lines]) => ({ id: 'typed ' + text, text, lines })));
  for (const c of cases) {
    const P = S.analyzeProblem(c.text);
    if (!P.ok || P.kind !== 'expr' || P.numeric) continue;
    let r; try { r = S.check(c.text, c.lines); } catch (e) { continue; }
    if (!r.ok || r.firstWrong < 0) continue;
    const f = (r.lines[r.firstWrong].diag || {}).facts || {};
    const k = isConst(P);
    if (k === null) { if (f.substitution) withFact++; continue; }
    shown++;
    trust(!f.substitution, 'try-value-fact ' + c.id, `the flagged line carries a try-value fact on a problem whose answer is ${k}`);
    // the sentence the page would build, in both languages, must not pass the leak guard silently stating the answer
    // the sentence the page would build, in both languages: shown only when the leak guard passes it, so it must be refused
    if (f.substitution) ['en', 'es'].forEach((lang) => { const tv = fill(lang, P, f.substitution); trust(!!S.leakCheck(tv, P), 'try-value-words ' + lang + ' ' + c.id, tv); });
  }
  trust(/\{v\}/.test(T.en['try-value']) && /\{v\}/.test(T.es['try-value']), 'try-value-letter', 'the try-value sentence names the problem\'s own letter ({v}) in both languages');
  ok(withFact >= 125, `still: the try-value fact stays on other letter problems (${withFact}; floor 125, lowered only on purpose)`);
  cnt('constant-answer problems checked', shown); cnt('letter problems keeping the try-value fact', withFact);
}

// ---------------------------------------------------------------- 4. a decimal written with a comma (K04 part 6, O11)
{
  let n = 0;
  for (const p of D.problems) {
    const sol = p.solution; if (!sol || !sol.length || p.story) continue;
    const last = sol[sol.length - 1], m = /^\s*([a-z])\s*(=|≈)\s*(-?\d+)\.(\d{1,2})\s*$/.exec(last);
    if (!m) continue;
    const P = S.analyzeProblem(p.text);
    if (!P.ok || P.kind !== 'statement' && !(P.kind === 'expr' && P.numeric)) continue;
    const comma = sol.slice(0, -1).concat([m[1] + ' ' + m[2] + ' ' + m[3] + ',' + m[4]]);
    let r; try { r = S.check(p.text, comma); } catch (e) { continue; }
    n++;
    trust(!(r.firstWrong === sol.length - 1), 'decimal-comma ' + p.id, `${comma[comma.length - 1]} is flagged (${D.pickMistake(r)})`);
  }
  cnt('decimal answers written with a comma', n);
}

// ---------------------------------------------------------------- 5. the side paths judge like the engine (K15)
if (!NX.judgeAnswer) ok(false, 'src/steps.js has no judgeAnswer (K15): the warm-up judges apart from the engine');
else {
  let items = 0, keeps = 0, words = 0;
  const leakOk = (text, P) => !S.leakCheck(text, P);
  Object.keys(W).filter((k) => k !== '_about').forEach((mid) => W[mid].forEach((it, i) => {
    if (it.story) return;
    const text = it.text, P = S.analyzeProblem(text);
    if (!P.ok) return;
    items++;
    const where = `warm-up ${mid} #${i + 1} "${text}"`;
    const ans = it.answer || (P.exact ? P.exact.text : P.answerText);
    if (!ans) return;
    ok(NX.judgeAnswer(text, ans).verdict === 'right', `${where}: its answer "${ans}" is right`);
    ok(NX.judgeAnswer(text, 'x is 7').verdict !== 'miss', `${where}: "x is 7" is never a miss`);
    // unfinished forms: the problem copied, v = 2n/2 (a whole-number answer), the answer with its sides swapped
    const forms = [];
    if (P.kind === 'statement') forms.push(text.replace(/^\s*(solve|resuelve)\s*:?\s*/i, ''));
    const mm = /^\s*([a-z])\s*=\s*(-?\d+)\s*$/.exec(ans);
    if (mm && P.kind === 'statement') forms.push(`${mm[1]} = ${2 * Number(mm[2])}/2`);
    forms.forEach((f) => {
      const j = NX.judgeAnswer(text, f);
      if (j.verdict === 'right') return;   // some forms are finished already (x = 2n/2 on an answer of 0)
      keeps++;
      ok(j.verdict === 'keep', `${where}: the unfinished "${f}" keeps the try (got ${j.verdict})`);
      if (j.r && j.r.messageKey) {
        ['en', 'es'].forEach((lang) => {
          const tpl = lang === 'en' ? S.messages[j.r.messageKey] : T.es.engine[j.r.messageKey];
          if (!ok(typeof tpl === 'string', `${where}: the sentence ${j.r.messageKey} has ${lang} words`)) return;
          words++;
          ok(leakOk(S.fillMessage(tpl, j.r.messageParams), P), `${where}: the ${lang} sentence for "${f}" passes the leak guard`);
        });
      }
    });
  }));
  // a flagged answer is a miss
  ok(NX.judgeAnswer('Solve 2x + 3 = 17', 'x = 8').verdict === 'miss', 'a flagged warm-up answer is a miss');
  ok(NX.judgeAnswer('Solve 2x + 3 = 17', 'x = 14/2').verdict === 'keep', 'A4: x = 14/2 keeps the try');
  cnt('warm-up items judged', items); cnt('unfinished warm-up answers kept', keeps); cnt('keep sentences through the leak guard', words);
}

// ---------------------------------------------------------------- 6. a label on either side never hides the claim
// (K02's label on the right and K14's swapped value, found after the review): on "find f(c)", the value written either
// way round is finished (6 = f(3) as f(3) = 6); NEVER a false value accepted, whichever side the call or a label is on
// (7 = f(3) and f(3) = 7 are flagged; 7 = y and y = 7 too); STILL the work with a label on the right is a right step.
{
  let n = 0;
  [[2, 0], [3, 1], [-2, 5], [4, -3]].forEach(([a, b]) => [3, -2, 5].forEach((c) => {
    const rule = (b ? `${a}x ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : `${a}x`), prob = `If f(x) = ${rule}, find f(${c})`, v = a * c + b, work = `${a}(${c})${b ? (b < 0 ? ' - ' : ' + ') + Math.abs(b) : ''}`;
    const st = (lines) => { const r = S.check(prob, lines); return r.ok ? r.state : 'error'; };
    n++;
    trust(st([`f(${c}) = ${v}`]) === 'complete' && st([`${v} = f(${c})`]) === 'complete', `swap-value ${prob}`, `${v} = f(${c}) is finished, as f(${c}) = ${v}`);
    trust(st([`${v + 1} = f(${c})`]) === 'wrong' && st([`f(${c}) = ${v + 1}`]) === 'wrong', `false-value ${prob}`, `${v + 1} = f(${c}) and f(${c}) = ${v + 1} are flagged`);
    trust(st([`${v + 1} = y`]) === 'wrong' && st([`y = ${v + 1}`]) === 'wrong', `false-label ${prob}`, `${v + 1} = y and y = ${v + 1} are flagged`);
    trust(st([`${work} = y`]) !== 'wrong' && st([`${work} = y`]) !== 'unreadable', `label-right ${prob}`, `${work} = y is a right step`);
  }));
  cnt('function values written both ways', n);
}

// ---------------------------------------------------------------- 7. the two exponent names' words never state a value
// (K06 piece 8, rule 2): every question and nudge of power-skipped-coefficient and zero-power-is-zero, in English and
// Spanish, passes S.leakCheck against every bank and pool problem whose skills list the mistake ("any number to the zero
// power is 1" would be refused on (8x⁴) ÷ (8x⁴)).
{
  const ES = T.es && T.es.mistakes ? T.es.mistakes : (T.strings && T.strings.es && T.strings.es.mistakes) || {};
  const SK = require('../data/skills.json'), lists = {};
  SK.forEach((sk) => (sk.commonMistakes || []).forEach((m) => { (lists[m] = lists[m] || []).push(sk.id); }));
  let n = 0;
  ['power-skipped-coefficient', 'zero-power-is-zero'].forEach((mid) => {
    const m = D.mistakeById(mid);
    if (!ok(!!m, `${mid} is in the catalog`)) return;
    const words = [m.question, m.nudge].concat((ES[mid] || []).slice(1));
    ok(words.length === 4 && words.every(Boolean), `${mid}: a question and a nudge in English and Spanish`);
    const skills = lists[mid] || [];
    ok(skills.length > 0, `${mid}: listed by a skill`);
    D.problems.filter((p) => (p.skills || []).some((s) => skills.includes(s))).forEach((p) => {
      const P = S.analyzeProblem(p.target || p.text);
      if (!P || !P.ok) return;
      words.forEach((w) => { n++; trust(!S.leakCheck(String(w).replace(/\{n\}/g, 'line 2').replace(/\{p\}/g, 'line 1'), P), `exp-words ${mid} ${p.id}`, `the words "${w}" pass the leak guard on ${p.id}`); });
    });
  });
  cnt('exponent-name words through the leak guard', n);
}

// ---------------------------------------------------------------- 0 again: the known list only shrinks
{
  const known = {}; KNOWN.forEach((k) => { known[k.id] = k; });
  const hitIds = {}; hits.forEach((h) => { hitIds[h.id] = true; });
  hits.forEach((h) => { if (!known[h.id]) fails.push(`NEW: ${h.id}: ${h.what}`); });
  KNOWN.forEach((k) => { if (!hitIds[k.id]) fails.push(`FIXED (remove it from KNOWN and lower KNOWN_MAX): ${k.id} (${k.owner})`); });
  ok(KNOWN.length === KNOWN_MAX, `KNOWN has KNOWN_MAX entries (${KNOWN.length} / ${KNOWN_MAX})`);
  const byOwner = {}; KNOWN.forEach((k) => { if (hitIds[k.id]) byOwner[k.owner] = (byOwner[k.owner] || 0) + 1; });
  cnt('known failures', hits.filter((h) => known[h.id]).length);
  console.log('Trust: ' + Object.keys(counts).map((k) => `${k} ${counts[k]}`).join('; '));
  console.log('  known failures by owner: ' + (Object.keys(byOwner).map((o) => `${o} ${byOwner[o]}`).join(', ') || 'none'));
}

fails.forEach((f) => console.log('FAIL ' + f));
console.log(`Trust guard: ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exit(fails.length ? 1 : 0);
