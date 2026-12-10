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
  'intercept-axis-swap n': '"x is 0 / y is 0" is the rule for an intercept; the refused problems ask for a slope or a line whose answer is 0',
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
  'negative-square n': 'a number from the rule about squaring a negative, on a problem whose answer is that number (before K12 too)'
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
    [['q', 'en', m.question], ['n', 'en', m.nudge], ['q', 'es', es[1]], ['n', 'es', es[2]]].forEach(([f, lg, txt]) => {
      if (!txt) return; pairs++;
      let lk = null; try { lk = S.leakCheck(fill(txt), P, opts); } catch (e) { lk = { form: 'threw' }; }
      if (lk) { refusals++; const k = mid + ' ' + f; (out[k] = out[k] || []).push(p.id + ' (' + lg + '): ' + (lk.form || '?')); }
    });
  });
});
Object.keys(out).forEach((k) => ok(!!KEPT[k], `leak sweep: ${k} is refused on ${out[k].length} problem(s) and is not on the checked list: ${out[k].slice(0, 3).join('; ')}`));
ok(refusals <= 130, `leak sweep: refusals may only go down (${refusals}; 150 before K12)`);

fails.slice(0, 40).forEach((f) => console.log('FAIL hint-words: ' + f));
console.log(`Hint words (K12): ${texts} catalog hint texts at most two sentences of at most 12 words, English and Spanish; leak sweep ${pairs} pairs, ${refusals} refusals (${Object.keys(out).map((k) => k + ' ' + out[k].length).join(', ')}); ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
