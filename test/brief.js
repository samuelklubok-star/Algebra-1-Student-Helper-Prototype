/*
 * The adult brief (build step 7, src/brief.js) in Node: every bank problem whose planted sample is flagged gets a brief
 * that names the slip the engine named, quotes only the student's own text under "Look at", asks the catalog's
 * question with the line numbers filled in, and shows the move with other numbers; nothing in it is the answer (the
 * leak guard) or a line the engine would accept in place of the flagged one (checked again here with the AI coach
 * check's own tellsFix, not the module's); a catalog question that held the corrected line would be dropped; ES5.
 * Usage: node test/brief.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../src/brief.js');
const D = require('../src/problems.js');
const S = require('../src/engine.js');
const NX = require('../src/steps.js');
const MV = require('../data/moves.json');
const SCORE = require('../scripts/coach-eval-score.js');

let pass = 0, fail = 0;
const fails = [];
function ok(c, what) { if (c) pass++; else { fail++; if (fails.length < 30) fails.push(what); } }
const moves = Array.isArray(MV) ? MV : MV.moves;

// ---- 1. every flagged planted sample of the bank
let n = 0, withWhere = 0, withMove = 0, withEx = 0;
D.problems.forEach(function (p) {
  if (!p.sample || !p.sample.length) return;
  const opts = p.word ? { word: true } : undefined;
  let r;
  try { r = S.check(p.text, p.sample, opts); } catch (e) { return; }
  if (!r.ok || r.firstWrong < 0) return;
  n++;
  const mid = D.pickMistake(r);
  const b = B.make(r, { S, D, NX, moves, mistake: mid, seed: 'test', word: !!p.word, lines: p.sample });
  ok(!!b, p.id + ': a brief');
  if (!b) return;
  ok(b.line === r.firstWrong + 1, p.id + ': the flagged line');
  ok(b.mistake.id === D.mistakeById(mid).id, p.id + ': the slip the engine named');
  const raw = r.lines[r.firstWrong].raw;
  if (b.where) { withWhere++; ok(raw.indexOf(b.where.part) >= 0, p.id + ': "Look at" quotes the student\'s line: ' + b.where.part); }
  if (b.move) withMove++;
  if (b.example) {
    withEx++;
    ok(b.example.problem !== p.text, p.id + ': the example is another problem');
    let v = null;
    try { v = S.verifyExample(b.example.problem, b.example.steps.map(function (s) { return s.line; }), r.problem); } catch (e) { v = null; }
    ok(v && v.ok, p.id + ': the engine finishes the example');
  }
  const rows = B.words(b);
  ok(rows.length >= 3 && rows.length <= 5, p.id + ': three to five rows');
  ok(rows[rows.length - 1][1].indexOf('Do not say the line') >= 0, p.id + ': the last row says not to say the line');
  const texts = rows.map(function (w) { return w[1]; });
  if (b.example) texts.push(b.example.problem, b.example.story || '', ...b.example.steps.map(function (s) { return s.line; }));
  const slip = { problem: p.text, lines: p.sample.slice(0, r.firstWrong + 1) };
  texts.forEach(function (t) {
    if (!t) return;
    let leak = null;
    try { leak = S.leakCheck(t, r.problem, p.word ? { model: p.word.target } : undefined); } catch (e) { leak = 'threw'; }
    ok(!leak, p.id + ': no answer in "' + t + '"');
    // the coach check's own tellsFix reads the flagged line as the slip's last line (story problems check as words)
    if (!p.word) ok(!SCORE.tellsFix(t, slip), p.id + ': no corrected line in "' + t + '"');
  });
});
ok(n >= 700, 'at least 700 flagged samples (' + n + ')');
ok(withMove / n > 0.95, 'the move for over 95% (' + withMove + ' of ' + n + ')');
ok(withEx / n > 0.6, 'an example with other numbers for over 60% (' + withEx + ' of ' + n + ')');
ok(withWhere / n > 0.35, '"Look at" for over 35% (' + withWhere + ' of ' + n + ')');

// ---- 2. hand cases
function one(problem, lines, mistake, Dx) {
  const r = S.check(problem, lines);
  return B.make(r, { S, D: Dx || D, NX, moves, mistake: mistake || D.pickMistake(r), seed: 'hand', lines });
}
const b1 = one('Solve −3(x − 4) + 2x = 10', ['−3x − 12 + 2x = 10', '−x − 12 = 10']);
ok(b1 && b1.line === 1 && b1.mistake.id === 'distribute-negative', 'hand 1: line 1, sign with a negative and parentheses');
ok(b1 && b1.where && b1.where.level === 'sign' && b1.where.part === '− 12', 'hand 1: look at the sign of "− 12"');
ok(b1 && b1.move && b1.move.id === 'distribute' && b1.from === 0, 'hand 1: distribute, from the problem');
ok(b1 && B.words(b1)[0][1] === 'Line 1: Sign error with a negative and parentheses.', 'hand 1: the first row');
const b2 = one('Solve 2x + 3 = 11', ['2x = 14']);
ok(b2 && b2.ask && b2.mistake.id === 'move-term-sign' && b2.where && b2.where.part === '14', 'hand 2: the question, the slip, the number "14"');
ok(b2 && b2.from === 0 && b2.prev === 0, 'hand 2: the move starts from the problem');
// a catalog whose question held the corrected line, or the answer: that row is left out
const fake = function (q) { return Object.assign({}, D, { mistakeById: function (id) { const m = D.mistakeById(id); return Object.assign({}, m, { question: q }); } }); };
const b3 = one('Solve 2x + 3 = 11', ['2x = 14'], null, fake('Did you mean 2x = 8 in {n}?'));
ok(b3 && b3.ask === null, 'hand 3: a question holding the corrected line is left out');
const b4 = one('Solve 2x + 3 = 11', ['2x = 14'], null, fake('Is the answer x = 4?'));
ok(b4 && b4.ask === null, 'hand 4: a question holding the answer is left out');
const b5 = one('Solve 2x + 3 = 11', ['2x = 14'], null, fake('Compare {n} with {p}. What changed?'));
ok(b5 && b5.ask === 'Compare line 1 with the problem. What changed?', 'hand 5: {n} and {p} filled');
// a slip whose name says the answer is not named
const b6 = one('Solve 2x + 3 = 11', ['2x = 14'], null, Object.assign({}, D, { mistakeById: function (id) { return Object.assign({}, D.mistakeById(id), { label: 'Wrote x = 4 as the answer' }); } }));
ok(b6 && !b6.mistake.safe && B.words(b6)[0][1].indexOf('x = 4') < 0, 'hand 6: a slip name holding the answer is not shown');
// nothing flagged, nothing to brief
ok(B.make(S.check('Solve 2x + 3 = 11', ['2x = 8', 'x = 4']), { S, D, NX, moves }) === null, 'finished work: no brief');
ok(B.make(null, { S, D }) === null && B.make({ ok: false }, { S, D }) === null, 'no check: no brief');
// the pieces of math in a text
ok(JSON.stringify(B.mathPieces('Did you mean 2x = 8 in line 2?')).indexOf('2x = 8') >= 0, 'mathPieces finds "2x = 8"');
ok(B.mathPieces('Compare line 2 with the problem.').length === 0, 'mathPieces: no math in plain words');

// ---- 3. plain ES5, no DOM, storage, clock or network
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'brief.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\.\.\.[A-Za-z_\[]|\bclass\b|\basync\b|\(\?<[=!]/.test(code.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/\/(?:[^\/\\\n]|\\.)+\/[gimuy]*/g, '0')), 'brief.js is plain ES5');
ok(!/document|window|localStorage|sessionStorage|fetch|XMLHttpRequest|Date\b|setTimeout|Math\.random/.test(code), 'brief.js has no DOM, storage, clock, network or randomness');

console.log('Adult brief: ' + n + ' flagged samples; "Look at" ' + withWhere + ', the move ' + withMove + ', an example ' + withEx);
if (fails.length) console.log('FAIL:\n  ' + fails.join('\n  '));
console.log(`Adult brief: ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
