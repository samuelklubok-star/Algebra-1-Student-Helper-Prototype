/*
 * The Learn lines (ideas step 8, data/learn.json) in Node: the lines "Today's session" shows above the worked example.
 *  - every skill of data/skills.json has 2 or 3 lines in English and in Spanish (the same number), and no other id is there
 *  - each line: at most 12 words (a piece of math counts as one), one sentence, no banned word ("wrong", "incorrect",
 *    "failed", "test", "score", nor the Spanish ones), no digit or math sign outside the backticks, every piece of math
 *    one the engine reads, and line n in Spanish holds the same pieces of math as line n in English
 *  - StepCheck.leakCheck of each line, and of a skill's lines read together, against every bank and pool problem of that
 *    skill (src/problems.js D.base and D.pool), in both languages: no line gives an answer away; and no line says such a
 *    problem's answer as a number word ("x is seven"), which the leak guard does not read
 *  - the reading level of each skill's lines (scripts/readability.js): at most grade 8 for 8 words or more
 *  - src/session.js learnLines() on every line (the pieces join back to the line), the page's data piece
 *    (scripts/page-data.js), and docs/learn-review.md up to date (node scripts/learn-review.js)
 * Usage: node test/learn.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const SS = require('../src/session.js');
const PD = require('../scripts/page-data.js');
const R = require('../scripts/readability.js');
const REVIEW = require('../scripts/learn-review.js');

const ROOT = path.join(__dirname, '..');
const SKILLS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'skills.json'), 'utf8'));
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'learn.json'), 'utf8'));
const L = DATA.skills || {};

let pass = 0, fail = 0;
const fails = [], missing = [];
function ok(c, what) { if (c) pass++; else { fail++; if (fails.length < 60) fails.push(what); } }

// the rules (the same words as test/wording.js, plus "test" and "score" as for every new feature)
const BANNED = /\b(wrong|incorrect|failed|fail|test|tests|score|scores|incorrecto|incorrecta|equivocad[oa]s?|mal hecho|fallaste|fallido|prueba|examen|nota|calificación|puntaje)\b/i;
const MAX_WORDS = 12, MIN_LINES = 2, MAX_LINES = 3;
// a digit or a math sign outside the backticks (a hyphen inside a word, "one-time", is a word)
const MATH_OUTSIDE = /[0-9=+−±<>≤≥√²³^·×÷%/|(){}\[\]]|(^|\s)-(?=\s|\d)/;
const mathOf = (line) => { const b = String(line).split('`'); const out = []; for (let i = 1; i < b.length; i += 2) out.push(b[i]); return out; };
const wordsOf = (line) => { const b = String(line).split('`'); return b.filter((x, i) => i % 2 === 0).join(' M ').split(/\s+/).filter((w) => /[A-Za-z0-9À-ɏ]/.test(w)).length; };
const outside = (line) => String(line).split('`').filter((x, i) => i % 2 === 0).join(' ');
const sentences = (s) => String(s).replace(/[”"]/g, '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
const plain = (line) => String(line).replace(/`/g, '');
// a piece of math the engine reads: an expression or a statement, or something a problem of the engine holds (a point
// to plot, a data list)
function readable(m) {
  try { const r = S.parseLine(m); if (r && (r.kind === 'expr' || r.kind === 'statement')) return true; } catch (e) { /* not read this way */ }
  for (const pre of ['', 'Plot ', 'Find the mean of ']) { try { if (S.analyzeProblem(pre + m).ok) return true; } catch (e) { /* not read this way */ } }
  return false;
}

// ---------------------------------------------------------------- 1. the file and its coverage
ok(DATA.version === 1 && DATA.skills && typeof DATA.skills === 'object' && !Array.isArray(DATA.skills), 'data/learn.json: version 1 and a skills object');
ok(Array.isArray(DATA.about) && DATA.about.length >= 3, 'data/learn.json: the note to its writers (about)');
const ids = new Set(SKILLS.map((s) => s.id));
Object.keys(L).forEach((id) => ok(ids.has(id), `data/learn.json: "${id}" is a skill of data/skills.json`));
const order = SKILLS.map((s) => s.id).filter((id) => L[id]);
ok(JSON.stringify(Object.keys(L).filter((id) => ids.has(id))) === JSON.stringify(order), 'data/learn.json: the skills in the order of the skill map');
SKILLS.forEach((s) => {
  const e = L[s.id];
  const has = !!(e && Array.isArray(e.en) && e.en.length && Array.isArray(e.es) && e.es.length);
  if (!has) { missing.push(s.id); return; }
  pass++;
});

// ---------------------------------------------------------------- 2. each line
let lines = 0, pieces = 0;
Object.keys(L).filter((id) => ids.has(id)).forEach((id) => {
  const e = L[id];
  ok(Object.keys(e).every((k) => k === 'en' || k === 'es'), `${id}: only "en" and "es"`);
  ['en', 'es'].forEach((lg) => ok(Array.isArray(e[lg]) && e[lg].length >= MIN_LINES && e[lg].length <= MAX_LINES && e[lg].every((x) => typeof x === 'string' && x.trim()),
    `${id} (${lg}): ${MIN_LINES} or ${MAX_LINES} lines of text (${e[lg] ? e[lg].length : 0})`));
  if (!Array.isArray(e.en) || !Array.isArray(e.es)) return;
  ok(e.en.length === e.es.length, `${id}: as many Spanish lines as English ones (${e.es.length} and ${e.en.length})`);
  ['en', 'es'].forEach((lg) => e[lg].forEach((line, i) => {
    const where = `${id} (${lg}) line ${i + 1}: "${line}"`;
    lines++;
    ok(line === line.trim() && !/\s{2,}/.test(line), `${where}: no extra spaces`);
    ok(line.split('`').length % 2 === 1, `${where}: the backticks come in pairs`);
    ok(wordsOf(line) <= MAX_WORDS, `${where}: ${wordsOf(line)} words (at most ${MAX_WORDS})`);
    ok(sentences(outside(line)) <= 1, `${where}: one sentence`);
    ok(/[.!?]$/.test(line), `${where}: ends like a sentence`);
    ok(!BANNED.test(plain(line)), `${where}: a banned word`);
    ok(!MATH_OUTSIDE.test(outside(line)), `${where}: a digit or a math sign outside the backticks`);
    mathOf(line).forEach((m) => { pieces++; ok(m === m.trim() && m.length > 0 && readable(m), `${where}: the engine reads \`${m}\``); });
    // the page's pieces join back to the line without its backticks
    const got = SS.learnLines({ [id]: { [lg]: [line] } }, id, lg);
    ok(got.length === 1 && got[0].map((p) => p.text).join('') === plain(line) && got[0].filter((p) => p.math).map((p) => p.text).join('|') === mathOf(line).join('|'), `${where}: learnLines() cuts it into its pieces`);
  }));
  // line n in Spanish holds the same math as line n in English (in any order)
  e.en.forEach((line, i) => {
    const a = mathOf(line).slice().sort(), b = mathOf(e.es[i] || '').slice().sort();
    ok(JSON.stringify(a) === JSON.stringify(b), `${id} line ${i + 1}: the Spanish math matches the English (${JSON.stringify(a)} and ${JSON.stringify(b)})`);
  });
  // the reading level of the skill's lines, read as one text (as on the page)
  ['en', 'es'].forEach((lg) => {
    const g = R.grade(e[lg].map(plain).join(' '), lg);
    if (g && g.words >= R.LIMITS.minWords) ok(g.grade <= R.LIMITS.maxGrade, `${id} (${lg}): the lines read at grade ${g.grade.toFixed(1)} (at most ${R.LIMITS.maxGrade})`);
  });
});
// learnLines() on what is not a skill's lines
ok(SS.learnLines(L, 'no-such-skill', 'en').length === 0 && SS.learnLines(null, 'x', 'en').length === 0 && SS.learnLines({ a: { en: ['one `x'] } }, 'a', 'en').length === 0 &&
  SS.learnLines({ a: { en: ['x'] } }, 'a', 'es').length === 0, 'learnLines(): no lines for an unknown skill, no data, an unpaired backtick, or a language with none');

// ---------------------------------------------------------------- 3. no line gives an answer away
// every bank and pool problem of the skill, as the page reads it (a story by its target, the story's model for the guard)
const PROBLEMS = D.base.concat(D.pool);
const read = new Map();
const readOf = (p) => {
  if (!read.has(p.id)) { let P = null; try { P = S.analyzeProblem(p.target || p.text); } catch (e) { P = null; } read.set(p.id, P && P.ok ? P : null); }
  return read.get(p.id);
};
// the guard itself notices a line that tells: one class word alone, a solved value, a factored form
{
  const tells = [['Is √81 rational or irrational?', 'Square roots of perfect squares are rational.'], ['Solve 6x = 30', 'So `x = 5` here.'],
    ['Factor x² + 6x + 8', 'It is `(x + 2)(x + 4)`.'], ['Factor x² + 4', 'A sum of two squares does not factor.']];
  tells.forEach(([q, line]) => ok(!!S.leakCheck(plain(line), S.analyzeProblem(q)), `the leak guard notices "${line}" next to "${q}"`));
  ok(!S.leakCheck('Rational numbers are fractions of integers, but irrational numbers are not.', S.analyzeProblem('Is √81 rational or irrational?')), 'a line that names both words gives nothing away');
}
// an answer written as a number word: the leak guard reads digits, so "So `x` is seven." next to "Solve x + 2 = 9" passes
// it. A line fails when a problem of its skill has one whole number from 0 to 12 (or 100) as its answer and the line says
// that number's word right after "is" / "es" / "=" / "equals" / "vale" ("x is seven", "the slope is two", "vale dos").
// Other uses of a number word ("a two-step equation", "pick two points", "one hundred") stay fine.
const NUM_WORDS = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  es: ['cero', 'uno|una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce']
};
const HUNDRED = { en: 'one hundred|a hundred', es: 'cien' };
function numberAnswer(P) {
  const m = /^(?:[a-z]\s*=\s*)?(\d+)$/.exec(String(P && P.answerText || '').trim());
  if (!m) return null;
  const n = Number(m[1]);
  return n <= 12 || n === 100 ? n : null;
}
function saysNumber(line, n, lg) {
  const w = n === 100 ? HUNDRED[lg] : NUM_WORDS[lg][n];
  return new RegExp('(?:^|[^a-záéíóúñ])(?:is|es|equals|vale|son|=)\\s+(?:' + w + ')(?![a-záéíóúñ-])', 'i').test(plain(line));
}
ok(saysNumber('So `x` is seven here.', 7, 'en') && saysNumber('Here the slope is two.', 2, 'en') && saysNumber('Así que `x` vale siete.', 7, 'es') &&
  !saysNumber('Pick two points on the line.', 2, 'en') && !saysNumber('A two-step equation does two operations.', 2, 'en') && !saysNumber('It is two-step.', 2, 'en'),
  'the number-word check notices "x is seven" and "the slope is two", and not "pick two points" or "two-step"');
let leakChecks = 0, against = 0, numberChecks = 0;
Object.keys(L).filter((id) => ids.has(id)).forEach((id) => {
  const e = L[id], probs = PROBLEMS.filter((p) => (p.skills || []).includes(id));
  ['en', 'es'].forEach((lg) => {
    if (!Array.isArray(e[lg])) return;
    const texts = e[lg].map(plain).concat([e[lg].map(plain).join(' ')]);
    probs.forEach((p) => {
      const P = readOf(p);
      if (!P) return;
      against++;
      const o = p.story ? { model: p.target } : undefined;
      texts.forEach((t, i) => {
        leakChecks++;
        let lk = null;
        try { lk = S.leakCheck(t, P, o); } catch (err) { lk = { form: 'the leak guard threw: ' + err.message }; }
        ok(!lk, `${id} (${lg}) ${i < e[lg].length ? 'line ' + (i + 1) : 'the lines together'} give away the answer of ${p.id} (${p.target || p.text}): ${lk && (lk.form || lk.value)}`);
      });
      const n = numberAnswer(P);
      if (n != null) e[lg].forEach((line, i) => { numberChecks++; ok(!saysNumber(line, n, lg), `${id} (${lg}) line ${i + 1} says the answer of ${p.id} (${p.target || p.text}) as a word: "${line}"`); });
    });
  });
});

// ---------------------------------------------------------------- 4. the page's data and the review page
{
  const piece = PD.values().find((v) => v.name === 'StepCheckLearn');
  ok(!!piece && piece.file === 'data/learn.json' && !piece.whole, 'scripts/page-data.js: the lines go in the page as window.StepCheckLearn (the file\'s note to its writers stays out)');
  ok(!!piece && JSON.stringify(piece.value) === JSON.stringify(L) && JSON.stringify(PD.unpack(PD.pack(piece.value))) === JSON.stringify(L), 'the page gets every skill\'s lines, packed and unpacked the same');
  const doc = fs.readFileSync(REVIEW.FILE, 'utf8');
  ok(doc === REVIEW.markdown(), 'docs/learn-review.md is up to date (node scripts/learn-review.js)');
}

// ---------------------------------------------------------------- the coverage, last: the one list a writer works from
missing.forEach((id) => ok(false, `${id}: no Learn lines yet in English and Spanish (data/learn.json)`));
if (missing.length) {
  const byUnit = {};
  SKILLS.filter((s) => missing.includes(s.id)).forEach((s) => { (byUnit[s.unit] = byUnit[s.unit] || []).push(s.id); });
  console.log('Skills with no Learn lines yet: ' + missing.length + ' of ' + SKILLS.length + ' (' + Object.keys(byUnit).map((u) => u + ' ' + byUnit[u].length).join(', ') + ')');
}
console.log(`Learn lines: ${SKILLS.length - missing.length} of ${SKILLS.length} skills, ${lines} lines, ${pieces} pieces of math, ${leakChecks} leak checks against ${against} problem readings, ${numberChecks} number-word checks`);
const other = fails.filter((f) => !/: no Learn lines yet in English and Spanish/.test(f));
if (fails.length) console.log('FAIL:\n  ' + (other.length ? other : fails).slice(0, 60).join('\n  ') + (other.length && missing.length ? '\n  (and ' + missing.length + ' skills with no lines yet)' : ''));
console.log(`Learn: ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
