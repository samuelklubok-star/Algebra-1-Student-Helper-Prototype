/*
 * K12 (Simplify review, proof track): the catalog's built-in hints 1 and 2 (src/problems.js; Spanish in src/strings.js
 * es.mistakes) in short sentences and plain words, and their leak sweep.
 *  - every question and nudge, English and Spanish: at most two sentences, at most 12 words a sentence as a student reads
 *    it ({n} and {p} read as "line 2" / "la línea 2"; a word is a run with a letter or a digit);
 *  - the same {n} / {p} placeholders in both languages; the words students credited are kept;
 *  - lost-solution names no value (it said "x = 0", the other root, on 12 bank problems);
 *  - the leak sweep (the K12 rules guard's C1): every catalog question and nudge, both languages, through
 *    StepCheck.leakCheck on every bank and pool problem where the mistake can be named (its skills, the skills under
 *    them and the catch-alls; meaning questions left out: test/content.js covers them). A refusal not on the list
 *    below fails: the count may only go down. Each refusal kept says why it is not a giveaway.
 * Usage: node test/hint-words.js  (about a minute)
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const SK = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }

function sentences(s) { return String(s).split(/(?<=[.?!])\s+(?=[A-ZÁÉÍÓÚÑ¿¡{“"(0-9])/).filter(Boolean); }
function words(s, lang) {
  const t = String(s).replace(/\{n\}|\{p\}/g, lang === 'es' ? 'la línea 2' : 'line 2');
  return t.split(/\s+/).filter((w) => /[A-Za-zÁÉÍÓÚáéíóúñÑüÜ0-9]/.test(w)).length;
}
const ph = (x) => (String(x).match(/\{[np]\}/g) || []).sort().join();

// 1. short sentences, both languages
let texts = 0;
D.mistakes.forEach((m) => {
  const es = T.es.mistakes[m.id] || [];
  [['en', 'question', m.question], ['en', 'nudge', m.nudge], ['es', 'question', es[1]], ['es', 'nudge', es[2]]].forEach(([lg, f, txt]) => {
    texts++;
    ok(typeof txt === 'string' && txt.length > 0, `${m.id} ${f} (${lg}) is there`);
    const ss = sentences(txt);
    ok(ss.length <= 2, `${m.id} ${f} (${lg}) is at most two sentences: ${txt}`);
    ss.forEach((x) => ok(words(x, lg) <= 12, `${m.id} ${f} (${lg}) has at most 12 words a sentence (${words(x, lg)}): ${x}`));
  });
  ok(ph(m.question) === ph(es[1]) && ph(m.nudge) === ph(es[2]), `${m.id}: the same line placeholders in English and Spanish`);
});
// 2. the words students credited (panel-report §6), kept as they were
const D2 = (id) => D.mistakeById(id);
[['distribute-partial', 'not only the first one'], ['exponent-rules', 'write out every x'], ['factoring', 'multiply your factors back together'],
  ['divide-one-term', 'every term on that side'], ['inequality-flip', 'multiply or divide both sides by a negative'], ['move-term-sign', 'write out what you added or subtracted on both sides']].forEach(([id, words2]) => {
  const m = D2(id);
  ok((m.question + ' ' + m.nudge).toLowerCase().indexOf(words2) >= 0, `${id} keeps the words students credited: "${words2}"`);
});
// the Spanish of the same credited phrases (K12 resolved pin table)
[['distribute-partial', 'no solo el primero'], ['exponent-rules', 'escribes cada x'], ['inequality-flip', 'multiplicas o divides los dos lados por un número negativo'],
  ['divide-one-term', 'cada término de ese lado'], ['factoring', 'multiplicar tus factores'], ['move-term-sign', 'qué sumaste o restaste en los dos lados'],
  ['arithmetic', 'esa parte otra vez despacio'], ['setup-wrong-operation', 'suba o baje']].forEach(([id, w]) => {
  const es = T.es.mistakes[id];
  ok((es[1] + ' ' + es[2]).toLowerCase().indexOf(w) >= 0, `${id} keeps the credited Spanish words: "${w}"`);
});
[['arithmetic', 'work that part out again slowly'], ['setup-wrong-operation', 'go up or go down']].forEach(([id, w]) => {
  const m = D2(id); ok((m.question + ' ' + m.nudge).toLowerCase().indexOf(w) >= 0, `${id} keeps the words students credited: "${w}"`);
});
// a hint 1 stays a question (English ends with ?, Spanish has ¿)
D.mistakes.forEach((m) => {
  const es = T.es.mistakes[m.id];
  if (/\?\s*$/.test(m.question)) ok(/\?/.test(es[1]) && /¿/.test(es[1]), `${m.id}: hint 1 is a question in Spanish too`);
});
// the core-loop words (CORE_KEYS) at most two sentences of at most 12 words; a {n} in these keys is a number, so only
// the line placeholders of the catalog read as "line 2"
const CORE = /^(look-|sr-look|catch-nudge-|catch-act-|kh-|try-value$|false-arith$|hint-|fb-|done-|cele-|src-|ex-none$|move-desc-zero-letter$)/;
['en', 'es'].forEach((lg) => {
  const L = T[lg];
  Object.keys(L).forEach((k) => {
    if (!CORE.test(k) || typeof L[k] !== 'string') return;
    const lab = /^(catch-nudge-|catch-act-|kh-|try-value$|false-arith$|ex-none$)/.test(k);   // these fill {n} / {p} with "line 2"
    const v = L[k].replace(/\{(\w+)\}/g, (m0, nm) => (lab && (nm === 'n' || nm === 'p') ? m0 : 'X'));
    sentences(v).forEach((x) => ok(words(x, lg) <= 12, `core key ${lg}:${k} has at most 12 words a sentence (${words(x, lg)}): ${L[k]}`));
    ok(sentences(v).length <= 2, `core key ${lg}:${k} is at most two sentences: ${L[k]}`);
  });
  // the slip sentence with every slip's name
  Object.keys(L).filter((k) => /^mt-/.test(k)).forEach((k) => {
    const v = L['look-named'].replace('{what}', L[k]);
    ok(words(v, lg) <= 12, `look-named with ${lg}:${k} is at most 12 words: ${v}`);
  });
  // hint 2 on a letter Simplify problem, built as the page builds it (src/app.js builtInHint level 2): the try-value
  // sentence, then ONE action sentence that makes sense alone. For a catch-all slip with a marked part, the
  // catch-act-* key (kh-part-act on a graph-shaped line) names the part itself; else the nudge's action
  // (D.nudgeAction: its last sentence that does not lean, else its first). Never a sentence that leans on one the
  // student does not see: "Or …", "Then …", "Count them all …", "Work out its sign …", "Redo just that part …".
  const tv = L['try-value'].replace(/\{v\}/g, 'x').replace(/\{x\}|\{a\}|\{b\}/g, '7');
  const leansHard = (x) => /^[¿¡\s]*(or|then|o|luego|después)\b/i.test(x) || /\b(that part|them|out its|esa parte|vez su)\b/i.test(x) ||
    /^(work (it|that) out|redo just that|calcula otra vez su|rehaz solo esa)/i.test(x.trim());
  const composed = [];
  D.mistakes.forEach((m) => composed.push([m.id, D.nudgeAction(lg === 'es' ? T.es.mistakes[m.id][2] : m.nudge)]));
  ['catch-act-sign-slip', 'catch-act-arithmetic', 'catch-act-other', 'kh-part-act', 'catch-act-lone-sign'].forEach((k) => {
    ok(typeof L[k] === 'string' && /\{part\}/.test(L[k]), `${lg}:${k} names the part itself ({part})`);
    composed.push([k, String(L[k] || '').replace(/\{part\}/g, k === 'catch-act-lone-sign' ? L['sr-sign-minus'] : '4x')]);
  });
  composed.forEach(([id, act]) => {
    const both = tv + ' ' + act;
    ok(sentences(both).length <= 2 && sentences(both).every((x) => words(x, lg) <= 12), `${lg}: try-value + the action of ${id} is two short sentences: ${both}`);
    ok(!D.nudgeLeans(act) && !leansHard(act), `${lg}: the action of ${id} after try-value makes sense alone: ${act}`);
  });
  // a lone sign's words never offer a choice of sign (that would tell the fix)
  ['catch-act-lone-sign', 'catch-nudge-lone-sign'].forEach((k) => ok(!/plus or minus|más o menos|\+ or −|\+ o −/i.test(L[k] || 'x'), `${lg}:${k} offers no choice of sign`));
  // the catalog's own nudges as hint 2 without try-value are unchanged in shape; the page never shows a catch nudge's
  // second sentence alone
  ['catch-nudge-sign-slip', 'catch-nudge-arithmetic', 'catch-nudge-other'].forEach((k) => {
    const act = D.nudgeAction(L[k]);
    ok(!/\{part\}/.test(act) || !leansHard(act), `${lg}:${k}'s action, if ever shown alone, names its part: ${act}`);
  });
});
// nudgeLeans on hand cases (both languages)
[['Or chain equal expressions with =.', true], ['Then multiply every term by every term.', true], ['Count them all to multiply.', true],
  ['Work out its sign again from line 2, term by term.', true], ['Redo just that part from line 2: what should it be?', true],
  ['O une expresiones iguales con =.', true], ['Luego multiplica cada término.', true], ['Calcula otra vez su signo desde la línea 2.', true],
  ['Rehaz solo esa parte desde la línea 2.', true], ['Look closely at the middle term and its sign.', false], ['Work out the sign of 4x again from line 2.', false],
  ['Calcula otra vez el signo de 4x desde la línea 2.', false], ['Los términos semejantes tienen la misma parte con letra.', false]].forEach(([x, want]) => {
  ok(D.nudgeLeans(x) === want, `nudgeLeans("${x}") is ${want}`);
});

// 3. no value in the lost-solution hints
const ls = D2('lost-solution'), lse = T.es.mistakes['lost-solution'];
ok(![ls.question, ls.nudge, lse[1], lse[2]].some((x) => /=\s*-?\d/.test(x)), 'lost-solution names no value (it said x = 0)');
// the Spanish sign hint says to work the sign out ("calcular"), never "sacar" (take it out)
ok(!/sacar el signo/.test(T.es['catch-nudge-sign-slip']) && /alcula/.test(T.es['catch-nudge-sign-slip']), 'catch-nudge-sign-slip (es) says to work the sign out');

// 4. the leak sweep
const list = Array.isArray(SK) ? SK : (SK.skills || Object.values(SK));
const byId = {}; list.forEach((s) => { byId[s.id] = s; });
const under = (ids) => { const seen = new Set(); const st = ids.slice(); while (st.length) { const x = st.pop(); if (seen.has(x) || !byId[x]) continue; seen.add(x); (byId[x].prerequisites || byId[x].prereqs || []).forEach((y) => st.push(y)); } return seen; };
const fill = (s) => String(s).replace(/\{n\}/g, 'this line').replace(/\{p\}/g, 'the line before');
const CATCH = new Set(['other', 'arithmetic', 'sign-slip']);
// mistake + field -> why each refusal is not a giveaway (a person read each one)
const KEPT = {
  'special-case-mixup n': 'names both special answers side by side as a rule, never one alone',
  'intercept-axis-swap n': '"x is 0 / y is 0" is the rule for an intercept; the refused problems ask for a slope, a line or a graph feature whose answer holds a 0 (a 0 coordinate or "y = 0"): the rule names no value of the problem',
  'negative-square q': 'a number in the question about squaring a negative, not the problem\'s answer',
  'shaded-wrong-side q': 'the test point (0, 0) or a letter choice named as a way to check, never the answer alone',
  'median-unsorted q': 'the word "median" in a question whose problem asks which center fits',
  'mean-median-mixup q': 'the word "median" in a question whose problem asks which center fits',
  'mean-median-mixup n': 'names both measures side by side as a rule',
  'quartile-include-median q': 'the word "median" in a question whose problem asks which center fits',
  'quartile-include-median n': 'the word "median" in a nudge whose problem asks which center fits',
  'fraction-divide-flip n': 'the word "negative" in a rule about flipping a fraction, on an r problem',
  'called-prime n': 'says what the student wrote ("you said it can\'t be factored") on a problem whose answer is prime',
  'association-strength n': 'names strong and weak side by side as a rule',
  'negative-square n': 'a number from the rule about squaring a negative, on a problem whose answer is that number (before K12 too)',
  'special-case-mixup s': 'the slip\'s name holds both special answers side by side, never one alone',
  'r-sign-strength s': 'the slip\'s name is about a negative r the student wrote; the word is the student\'s own sign',
  'negative-square s': 'the slip\'s name "squaring a negative number" on an r problem whose answer word is negative (a coincidence; this slip is not named there)'
};
const out = {}; let pairs = 0, refusals = 0;
D.problems.forEach((p) => {
  let P; try { P = S.analyzeProblem(p.target || p.text); } catch (e) { return; }
  if (!P || !P.ok || P.kind === 'interpret') return;
  const sk = under(p.skills || []); const ms = new Set(CATCH);
  sk.forEach((s) => (byId[s].commonMistakes || []).forEach((m) => ms.add(m)));
  const opts = p.story ? { model: p.target } : undefined;
  ms.forEach((mid) => {
    const m = D.mistakeById(mid); if (!m) return;
    const es = T.es.mistakes[mid] || [];
    // on "arithmetic or geometric?" the page gives a catch-all slip its own words (src/app.js hintShape 'seq', slipName; step A2)
    const seq = P.kind === 'classify' && P.classify.type === 'sequence' && CATCH.has(mid), mt = seq && mid === 'arithmetic' ? 'mt-arithmetic-seq' : mid === 'word-setup' && P.kind === 'expr' && P.numeric ? 'mt-word-setup-number' : 'mt-' + mid;
    const slip = (lg) => (T[lg]['look-named'] || '').replace('{what}', T[lg][mt] || ''), own = (lg, f, other) => (seq ? T[lg]['kh-seq-' + mid + '-' + f] : other);
    [['q', 'en', own('en', 'q', m.question)], ['n', 'en', own('en', 'n', m.nudge)], ['q', 'es', own('es', 'q', es[1])], ['n', 'es', own('es', 'n', es[2])], ['s', 'en', T.en['mt-' + mid] ? slip('en') : ''], ['s', 'es', T.es['mt-' + mid] ? slip('es') : '']].forEach(([f, lg, txt]) => {
      if (!txt) return; pairs++;
      let lk = null; try { lk = S.leakCheck(fill(txt), P, opts); } catch (e) { lk = { form: 'threw' }; }
      if (lk) { refusals++; const k = mid + ' ' + f; (out[k] = out[k] || []).push(p.id + ' (' + lg + '): ' + (lk.form || '?')); }
    });
  });
});
Object.keys(out).forEach((k) => ok(!!KEPT[k], `leak sweep: ${k} is refused on ${out[k].length} problem(s) and is not on the checked list: ${out[k].slice(0, 3).join('; ')}`));
const slipRef = Object.keys(out).filter((k) => / s$/.test(k)).reduce((n, k) => n + out[k].length, 0);
ok(refusals - slipRef <= 130, `leak sweep: hint refusals may only go down (${refusals - slipRef}; 150 before K12)`);
ok(slipRef <= 54, `leak sweep: slip-sentence refusals may only go down (${slipRef}; 72 before K12, when sign-slip said "a negative sign")`);

fails.slice(0, 40).forEach((f) => console.log('FAIL hint-words: ' + f));
console.log(`Hint words (K12): ${texts} catalog hint texts at most two sentences of at most 12 words, English and Spanish; leak sweep ${pairs} pairs, ${refusals} refusals (${Object.keys(out).map((k) => k + ' ' + out[k].length).join(', ')}); ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
