/*
 * Readability (build step 9): about how many years of school a text needs, for rule 5 ("about a grade 6 reading level").
 *
 *   grade(text, lang) -> { grade, words, sentences, syllables } or null (no words to read)
 *
 * English: the Flesch-Kincaid grade level, 0.39 * words per sentence + 11.8 * syllables per word - 15.59.
 * Spanish: Crawford's grade level for Spanish texts, -0.205 * sentences per 100 words + 0.049 * syllables per 100 words
 * - 3.407 (Crawford 1984, made for the primary grades).
 *
 * Math is not words: a run of numbers, single letters, signs and brackets ("3x + 5 = 20", "f(x)", "$4.50") is read as
 * one short word, so an equation in a sentence neither raises nor lowers the grade much. A story's question counts as a
 * sentence. Syllables are counted by rule (vowel groups; English silent e; Spanish diphthongs and hiatus with an
 * accent), which is close, not exact. Both formulas are rough on one or two sentences: the test (test/readability.js)
 * uses them as a screen, a limit per text and a lower one for the average of each kind of text.
 *
 * Usage: node scripts/readability.js            prints the table by kind of text and every text over its limit
 *        node scripts/readability.js --md       writes docs/readability.md
 */
'use strict';

// a run of math: numbers (with , . / ^ ² ³), single letters, signs, brackets and spaces between them, with a digit or a
// sign in it; a dollar amount; a percent
const MATH = /(?:\$?\d+(?:[.,/]\d+)*%?|(?<![A-Za-zÁÉÍÓÚÑáéíóúñü])[A-Za-z](?![A-Za-zÁÉÍÓÚÑáéíóúñü'’])|[()[\]{}+\-−*·×÷/=<>≤≥^²³√±|])(?:\s*(?:\$?\d+(?:[.,/]\d+)*%?|(?<![A-Za-zÁÉÍÓÚÑáéíóúñü])[A-Za-z](?![A-Za-zÁÉÍÓÚÑáéíóúñü'’])|[()[\]{}+\-−*·×÷/=<>≤≥^²³√±|]))*/g;

function plain(text) {
  return String(text || '')
    .replace(/\{[A-Za-z]+\}/g, ' x ')          // a slot of the page ({n}, {skill}) reads as one short word
    .replace(/https?:\/\/\S+/g, ' x ')
    .replace(MATH, ' x ')
    .replace(/[“”"«»()]/g, ' ');
}
function sentencesOf(text) {
  const parts = plain(text).split(/[.!?;:]+(?:\s|$)|\n+/).map((s) => s.trim()).filter((s) => /[A-Za-zÁÉÍÓÚÑáéíóúñü]/.test(s));
  return Math.max(1, parts.length);
}
function wordsOf(text) {
  return plain(text).split(/[^A-Za-zÁÉÍÓÚÑáéíóúñüÜ'’-]+/).map((w) => w.replace(/^['’-]+|['’-]+$/g, '')).filter((w) => /[A-Za-zÁÉÍÓÚÑáéíóúñüÜ]/.test(w));
}

// English syllables by rule
function sylEn(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}
// Spanish syllables by rule: each vowel nucleus; two strong vowels (a e o, or an accented i / u) are two syllables
function sylEs(word) {
  const w = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, '').replace(/qu(?=[ei])/g, 'q').replace(/gu(?=[ei])/g, 'g');
  if (!w) return 0;
  const strong = /[aeoáéóíú]/, vowel = /[aeiouáéíóúü]/;
  let n = 0, prev = '';
  for (const ch of w) {
    if (!vowel.test(ch)) { prev = ''; continue; }
    if (!prev) n++;
    else if (strong.test(ch) && strong.test(prev)) n++;   // hiatus
    prev = ch;
  }
  return Math.max(1, n);
}

// The course's own words count as one syllable: the math words the page teaches (data/glossary.json, every form, both
// languages) and the names of the moves and steps a student meets every day (COURSE). Rule 5 is about plain words around
// the math, not about leaving out "inequality" or "parentheses".
const COURSE = {
  en: 'algebra equation equations expression expressions inequality inequalities parentheses variable variables negative positive multiply multiplied multiplying divide divided dividing subtract subtracted subtracting distribute distributed distributing simplify simplified simplifying combine combined fraction fractions decimal decimals coefficient coefficients exponent exponents factor factored factoring quadratic formula function functions denominator numerator integer integers absolute opposite opposites reciprocal operation operations calculator gigabyte gigabytes regents',
  es: 'álgebra ecuación ecuaciones expresión expresiones desigualdad desigualdades paréntesis variable variables negativo negativa negativos negativas positivo positiva multiplica multiplicar multiplicado divide dividir dividido resta restar restado distribuye distribuir simplifica simplificar simplificado combina combinar fracción fracciones decimal decimales coeficiente coeficientes exponente exponentes factor factoriza factorizar cuadrática fórmula función funciones denominador numerador entero enteros absoluto opuesto opuestos recíproco operación operaciones calculadora gigabyte gigabytes regents'
};
let KNOWN = null;
function known(lang) {
  if (!KNOWN) {
    KNOWN = { en: new Set(COURSE.en.split(' ')), es: new Set(COURSE.es.split(' ')) };
    try {
      require('../data/glossary.json').terms.forEach((g) => ['en', 'es'].forEach((lg) => {
        [g[lg].word].concat(g[lg].forms || []).forEach((f) => String(f || '').toLowerCase().split(/\s+/).forEach((w) => { if (w) KNOWN[lg].add(w); }));
      }));
    } catch (e) { /* the course list alone */ }
  }
  return KNOWN[lang === 'es' ? 'es' : 'en'];
}

function grade(text, lang) {
  const words = wordsOf(text);
  if (!words.length) return null;
  const sentences = sentencesOf(text), K = known(lang);
  const syl = words.reduce((a, w) => a + (K.has(w.toLowerCase()) ? 1 : lang === 'es' ? sylEs(w) : sylEn(w)), 0);
  let g;
  if (lang === 'es') g = -0.205 * (sentences * 100 / words.length) + 0.049 * (syl * 100 / words.length) - 3.407;
  else g = 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59;
  return { grade: Math.round(g * 10) / 10, words: words.length, sentences: sentences, syllables: syl };
}

// ------------------------------------------------------------------ the texts a student reads, by kind
// The same sources as test/wording.js: the page's words, the hints, the engine's messages, every story (the bank, the
// generated pool, the worked examples, the check-up items, the warm-ups, the Regents practice questions), the glossary,
// the Learn lines (ideas step 8), each move said another way ("I get lost here").
// Keys that belong to the teacher or tutor view (English only) are not for students and are left out.
const SKIP = /^(teacher-|tutor-|tree-tutor|class-|server-|aria-|lang-|key-|skills-|map-)/;
function texts() {
  const T = require('../src/strings.js'), D = require('../src/problems.js'), S = require('../src/engine.js');
  const EX = require('../data/examples.json'), EXP = require('../data/examples-pool.json'), WU = require('../data/warmups.json');
  const ITEMS = require('../data/diagnostic-items.json').items, RGI = require('../data/regents-items.json').items, G = require('../data/glossary.json');
  const out = [];
  const add = (kind, lang, id, text) => { if (typeof text === 'string' && text.trim()) out.push({ kind: kind, lang: lang, id: id, text: text }); };
  ['en', 'es'].forEach((l) => Object.keys(T[l]).forEach((k) => { if (!SKIP.test(k) && typeof T[l][k] === 'string') add('page words', l, k, T[l][k]); }));
  D.mistakes.forEach((m) => {
    const es = T.es.mistakes[m.id] || [];
    add('hints', 'en', m.id + ' question', m.question); add('hints', 'en', m.id + ' nudge', m.nudge);
    add('hints', 'es', m.id + ' question', es[1]); add('hints', 'es', m.id + ' nudge', es[2]);
  });
  Object.keys(S.messages).forEach((k) => { add('checker messages', 'en', k, S.messages[k]); add('checker messages', 'es', k, T.es.engine[k]); });
  D.problems.filter((p) => p.story).forEach((p) => {
    const kind = p.pool ? 'stories (generated practice)' : 'stories (hand-written practice)';
    add(kind, 'en', p.id, p.story); add(kind, 'es', p.id, T.es.problems[p.id] ? T.es.problems[p.id][1] : p.storyEs);
  });
  const exStory = (id, ex) => { if (ex.story) { add('stories (worked examples)', 'en', id, ex.story); add('stories (worked examples)', 'es', id, ex.storyEs); } };
  Object.keys(EX.skills).forEach((id) => EX.skills[id].forEach((ex, i) => exStory(id + ' ' + i, ex)));
  Object.keys(EXP.skills).forEach((id) => EXP.skills[id].forEach((ex, i) => exStory('pool ' + id + ' ' + i, ex)));
  ITEMS.forEach((it, i) => { if (it.story) { add('stories (check-up)', 'en', it.skill + ' ' + i, it.story); add('stories (check-up)', 'es', it.skill + ' ' + i, it.storyEs); } });
  Object.keys(WU).filter((mid) => Array.isArray(WU[mid])).forEach((mid) => WU[mid].forEach((it, i) => {
    if (it.story) { add('stories (warm-ups)', 'en', mid + ' ' + i, it.story); add('stories (warm-ups)', 'es', mid + ' ' + i, it.storyEs); }
  }));
  RGI.forEach((it) => { if (it.story) { add('stories (Regents practice)', 'en', it.id, it.story); add('stories (Regents practice)', 'es', it.id, it.storyEs); } });
  G.terms.forEach((g) => ['en', 'es'].forEach((lg) => { add('glossary', lg, g.id + ' meaning', g[lg].meaning); add('glossary', lg, g.id + ' example', g[lg].example); }));
  // ideas step 8: the Learn step's lines of each skill, read as one text (as on the page), the math without its backticks
  const LEARN = require('../data/learn.json').skills;
  Object.keys(LEARN).forEach((id) => ['en', 'es'].forEach((lg) => add('learn lines', lg, id, (LEARN[id][lg] || []).join(' ').replace(/`/g, ''))));
  // "I get lost here" (December 21, 2026): each move said another way, under a worked example's line
  require('../data/moves.json').forEach((m) => { add('moves said another way', 'en', m.id, m.plain); add('moves said another way', 'es', m.id, m.plainEs); });
  return out;
}

// the limits rule 5 is held to (test/readability.js): a text of at least `minWords` words is at most `maxGrade`, and the
// average of each kind (weighted by words) at most `meanGrade`, in each language. Shorter texts (a button, a label) are
// in the average only: the formulas mean little on a few words.
const LIMITS = { minWords: 8, maxGrade: 8, meanGrade: 6 };

function report() {
  const rows = {}, list = texts();
  list.forEach((x) => {
    const g = grade(x.text, x.lang);
    if (!g) return;
    const key = x.kind + '|' + x.lang, r = rows[key] || (rows[key] = { kind: x.kind, lang: x.lang, n: 0, words: 0, sum: 0, over: [], hardest: [] });
    r.n++; r.words += g.words; r.sum += g.grade * g.words;
    const item = { id: x.id, text: x.text, grade: g.grade, words: g.words };
    if (g.words >= LIMITS.minWords && g.grade > LIMITS.maxGrade) r.over.push(item);
    if (g.words >= LIMITS.minWords) r.hardest.push(item);
  });
  return Object.keys(rows).sort().map((k) => {
    const r = rows[k];
    r.mean = Math.round(r.sum / r.words * 10) / 10;
    r.hardest = r.hardest.sort((a, b) => b.grade - a.grade || (a.id < b.id ? -1 : 1)).slice(0, 3);
    return r;
  });
}

function markdown() {
  const R = report(), L = LIMITS;
  const lines = [];
  lines.push('# Readability of what students read');
  lines.push('');
  lines.push('Written by `node scripts/readability.js --md` (build step 9); `npm test` fails while it is out of date. Rule 5 asks for');
  lines.push('about a grade 6 reading level. Each text is scored with a grade-level formula: Flesch-Kincaid in English, Crawford');
  lines.push('in Spanish. Math reads as one short word, and the course\'s own math words (the glossary, "parentheses",');
  lines.push('"inequality", ...) count as short words. The formulas are rough on one or two sentences, so they are a screen, not a');
  lines.push('verdict: `test/readability.js` holds every text of ' + L.minWords + ' words or more to grade ' + L.maxGrade + ' or below, and the');
  lines.push('average of each kind of text (weighted by words) to grade ' + L.meanGrade + ' or below, in both languages.');
  lines.push('');
  lines.push('| Kind of text | Language | Texts | Words | Average grade | Over grade ' + L.maxGrade + ' |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: |');
  R.forEach((r) => lines.push('| ' + r.kind + ' | ' + (r.lang === 'es' ? 'Spanish' : 'English') + ' | ' + r.n + ' | ' + r.words + ' | ' + r.mean.toFixed(1) + ' | ' + r.over.length + ' |'));
  lines.push('');
  lines.push('## The hardest texts of each kind');
  lines.push('');
  lines.push('The three highest scores among the texts of ' + L.minWords + ' words or more, for a person to read and judge.');
  lines.push('');
  R.forEach((r) => {
    if (!r.hardest.length) return;
    lines.push('**' + r.kind + ', ' + (r.lang === 'es' ? 'Spanish' : 'English') + '**');
    lines.push('');
    r.hardest.forEach((x) => lines.push('- ' + x.grade.toFixed(1) + ' (`' + x.id + '`): ' + x.text.replace(/\s+/g, ' ').replace(/\|/g, '\\|')));
    lines.push('');
  });
  lines.push('## Rewritten in build step 9');
  lines.push('');
  lines.push('Six texts were over grade ' + L.maxGrade + ' and were made shorter or split: the hint question of');
  lines.push('`extra-solution`, the hint nudge of `square-binomial`, the checker message `err-graph-line-numline` and the page words');
  lines.push('`thinking-example` (each in both languages), and the English meanings of "factor" and "irrational" in the glossary. No story was');
  lines.push('over the limit, so no story or template was changed.');
  lines.push('');
  lines.push('## Rewritten in step-asking');
  lines.push('');
  lines.push('"What is it asking?" lowered the stories over grade 5 at their templates (`scripts/content-templates*.js`, then');
  lines.push('`node scripts/content-gen.js`): the same math and answers, shorter sentences and plainer words. Before: 7 stories');
  lines.push('over grade 5, 3 of them over grade 6 (the highest 6.4); after: 1 over grade 5 (5.1, the marginal relative frequency,');
  lines.push('which keeps its course words) and none over grade 6. The rectangle, the two-way table, the two gardens, the profit,');
  lines.push('the apples and the cold morning in English, the packs of pens in Spanish. The quick check-up\'s own questions are');
  lines.push('at grade 4.8 or lower in both languages.');
  return lines.join('\n') + '\n';
}

module.exports = { grade, sylEn, sylEs, wordsOf, sentencesOf, plain, texts, report, markdown, LIMITS };

if (require.main === module) {
  const fs = require('fs'), path = require('path');
  if (process.argv.indexOf('--md') >= 0) {
    fs.writeFileSync(path.join(__dirname, '..', 'docs', 'readability.md'), markdown());
    console.log('wrote docs/readability.md');
  } else {
    report().forEach((r) => {
      console.log((r.kind + ', ' + r.lang).padEnd(44) + String(r.n).padStart(6) + ' texts  average ' + r.mean.toFixed(1) + '  over ' + LIMITS.maxGrade + ': ' + r.over.length);
      r.over.forEach((x) => console.log('    ' + x.grade.toFixed(1) + ' ' + x.id + ': ' + x.text));
    });
  }
}
