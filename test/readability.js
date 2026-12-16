/*
 * Readability (build step 9, scripts/readability.js) in Node: rule 5's "about a grade 6 reading level" as a screen over
 * everything a student reads, in English and Spanish. Every text of LIMITS.minWords words or more is at most
 * LIMITS.maxGrade, and each kind of text (the page's words, the hints, the checker's messages, every kind of story, the
 * glossary) averages at most LIMITS.meanGrade, weighted by words. The scorer itself is checked on hand-made texts, and
 * docs/readability.md is up to date.
 * Usage: node test/readability.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const R = require('../scripts/readability.js');

let pass = 0, fail = 0;
const fails = [];
function ok(c, what) { if (c) pass++; else { fail++; if (fails.length < 40) fails.push(what); } }

// ---- 1. the scorer on hand-made texts
const g = (t, l) => R.grade(t, l || 'en').grade;
ok(g('The cat sat on the mat. It was a big cat.') < 2, 'a first-grade text scores low (' + g('The cat sat on the mat. It was a big cat.') + ')');
const hard = 'Notwithstanding considerable methodological heterogeneity, the investigators characterized the phenomenological manifestations comprehensively.';
ok(g(hard) > 14, 'a dense academic sentence scores high (' + g(hard) + ')');
ok(Math.abs(g('Add 3x + 5 = 20 to both sides.') - g('Add x to both sides.')) < 1, 'an equation reads as one short word');
ok(R.sentencesOf('Lee earned $90. Let a be the hours.') === 2, 'a sentence that ends in a number still ends ("$90.")');
ok(g('Multiply both sides by the same number.') <= g('Mortify both sides by the same number.') + 0.01, 'a course word ("multiply") counts as short');
[['cat', 1], ['water', 2], ['table', 2], ['banana', 3], ['little', 2]].forEach(([w, n]) => ok(R.sylEn(w) === n, 'English syllables of "' + w + '": ' + R.sylEn(w) + ' (want ' + n + ')'));
[['casa', 2], ['ciudad', 2], ['teatro', 3], ['día', 2], ['quiero', 2], ['guitarra', 3]].forEach(([w, n]) => ok(R.sylEs(w) === n, 'Spanish syllables of "' + w + '": ' + R.sylEs(w) + ' (want ' + n + ')'));
ok(g('El gato se sentó. Era un gato grande.', 'es') < 3, 'a simple Spanish text scores low (' + g('El gato se sentó. Era un gato grande.', 'es') + ')');
ok(R.grade('3x + 5 = 20', 'en') === null || R.grade('3x + 5 = 20', 'en').words <= 1, 'math alone is not words to read');

// ---- 2. every text a student reads
const rows = R.report(), L = R.LIMITS;
const kinds = new Set(rows.map((r) => r.kind));
['page words', 'hints', 'checker messages', 'glossary', 'stories (generated practice)', 'stories (hand-written practice)', 'stories (check-up)', 'stories (Regents practice)', 'stories (worked examples)', 'stories (warm-ups)']
  .forEach((k) => ok(kinds.has(k), 'the texts include ' + k));
let texts = 0;
rows.forEach((r) => {
  texts += r.n;
  ok(r.mean <= L.meanGrade, r.kind + ' (' + r.lang + '): average grade ' + r.mean + ' (at most ' + L.meanGrade + ')');
  r.over.forEach((x) => ok(false, r.kind + ' (' + r.lang + ') ' + x.id + ': grade ' + x.grade + ' over ' + L.maxGrade + ': "' + x.text + '"'));
  if (!r.over.length) pass++;
});
ok(texts > 6500, 'over 6,500 texts read (' + texts + ')');

// ---- 3. the doc
const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'readability.md'), 'utf8');
ok(doc === R.markdown(), 'docs/readability.md is up to date (node scripts/readability.js --md)');

console.log('Readability: ' + texts + ' texts in ' + rows.length + ' groups; the highest average ' + Math.max.apply(null, rows.map((r) => r.mean)).toFixed(1) + ' (limit ' + L.meanGrade + ')');
if (fails.length) console.log('FAIL:\n  ' + fails.join('\n  '));
console.log(`Readability: ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
