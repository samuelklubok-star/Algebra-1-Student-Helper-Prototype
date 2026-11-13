/*
 * Regents practice: a fingerprint of a released exam, so test/regents-items.js can show that no item copies it without
 * the exam's own words being in this repository.
 * Usage: node scripts/regents-exam-fingerprint.js <path to the exam as plain text> [more exams...]
 *
 * Writes test/regents-exam-fingerprint.json: for each exam, a short hash of every run of words and numbers in it (lower
 * case, punctuation dropped; see runs() below). The hashes cannot be turned back into the exam's text. The test hashes
 * the same runs of every item and fails when one is in the list. The exam itself (from www.nysedregents.org/algebraone/)
 * is never copied here. Run this again when a new exam is released and add its file name to the command.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const WITH_NUMBER = 6, WORDS = 9;
// words and numbers, lower case; a minus sign of either kind in front of a number is kept
const tokens = (t) => (String(t).toLowerCase().replace(/[−–-](?=\d)/g, '-').match(/-?\d+(?:\.\d+)?|[a-záéíóúñü]+/g) || []);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };
// the runs of a text: every WITH_NUMBER tokens in a row that hold a number ("n…": the same words around the same
// number), and every WORDS tokens in a row ("w…": a long stretch of the same wording). A short run of plain words
// ("what is the value of x") is ordinary math English and is not a run.
function runs(text) {
  const tk = tokens(text), out = [];
  for (let i = 0; i + WITH_NUMBER <= tk.length; i++) { const run = tk.slice(i, i + WITH_NUMBER); if (run.some((t) => /\d/.test(t))) out.push({ key: 'n' + hash(run.join(' ')), words: run.join(' ') }); }
  for (let i = 0; i + WORDS <= tk.length; i++) { const run = tk.slice(i, i + WORDS); out.push({ key: 'w' + hash(run.join(' ')), words: run.join(' ') }); }
  return out;
}
module.exports = { WITH_NUMBER, WORDS, tokens, hash, runs };

if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('usage: node scripts/regents-exam-fingerprint.js <exam.txt> [...]'); process.exit(1); }
  const exams = files.map((f) => {
    // a run never crosses a blank line (a new question or a new page)
    const blocks = fs.readFileSync(f, 'utf8').split(/\n\s*\n/), set = new Set();
    blocks.forEach((b) => runs(b).forEach((x) => set.add(x.key)));
    return { file: path.basename(f), runs: set.size, hashes: Array.from(set).sort() };
  });
  const out = { note: 'Hashes of the runs of words and numbers in released Regents exams (scripts/regents-exam-fingerprint.js): every ' + WITH_NUMBER + ' in a row that hold a number, and every ' + WORDS + ' in a row. Not the exam text, and not a way back to it. test/regents-items.js fails when an item shares a run.', withNumber: WITH_NUMBER, words: WORDS, exams };
  fs.writeFileSync(path.join(__dirname, '..', 'test', 'regents-exam-fingerprint.json'), JSON.stringify(out) + '\n');
  exams.forEach((e) => console.log('regents-exam-fingerprint: ' + e.file + ', ' + e.runs + ' runs'));
}
