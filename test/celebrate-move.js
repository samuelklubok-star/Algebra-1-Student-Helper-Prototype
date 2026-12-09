#!/usr/bin/env node
/*
 * Celebrations that name what the student did (feel review 3.3): src/steps.js doneStep in Node.
 *  - hand cases: the line, the move and the term or number named, read from the student's own lines;
 *  - nothing for work the engine doesn't call finished (unfinished, flagged, unreadable), for a move not in the
 *    config's list, with the switch off, or for a line done for the student (opts.from);
 *  - every bank and pool problem's worked solution: a named line is a real line of the work, the move is one the config
 *    lists, a named term or number was written in the line before it, and the sentence exists in English and Spanish;
 *  - every `cm-` string in both languages, with the same placeholders, and no other source of words.
 * Run: node test/celebrate-move.js
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const ST = require('../src/steps.js');
const CFG = require('../src/steps-config.js');

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL ' + msg); } }
const J = JSON.stringify;

// ---- 1. hand cases
const HAND = [
  ['Solve: 3x + 5 = 20', ['3x = 15', 'x = 5'], { line: 1, move: 'undo-add-sub', detail: { kind: 'term', value: '+5' } }],
  ['Solve: 2x - 7 = 9', ['2x = 16', 'x = 8'], { line: 1, move: 'undo-add-sub', detail: { kind: 'term', value: '−7' } }],
  ['Solve: 5 + 3x = 20', ['3x = 15', 'x = 5'], { line: 1, move: 'undo-add-sub', detail: { kind: 'term', value: '+5' } }],
  ['Solve: 7 = x + 2', ['5 = x'], { line: 1, move: 'undo-add-sub', detail: { kind: 'term', value: '+2' } }],
  ['Solve: 4x = 20', ['x = 5'], { line: 1, move: 'undo-mult-div', detail: { kind: 'by', value: '4' } }],
  ['Solve: x/2 = 5', ['x = 10'], { line: 1, move: 'undo-mult-div', detail: { kind: 'times', value: '2' } }],
  // a decimal is never named as a fraction: the general sentence instead
  ['Solve: 0.5x = 3', ['x = 6'], { line: 1, move: 'undo-mult-div', detail: null }],
  ['Solve: x + 1.5 = 4', ['x = 2.5'], { line: 1, move: 'undo-add-sub', detail: null }],
  ['Solve: -2x < 8', ['x > -4'], { line: 1, move: 'flip-inequality', detail: null }],
  ['Solve for x: 2(x+3) = 14', ['2x + 6 = 14', '2x = 8', 'x = 4'], { line: 1, move: 'distribute', detail: null }],
  ['Solve: 5x + 3 = 2x + 9', ['3x + 3 = 9', '3x = 6', 'x = 2'], { line: 1, move: 'undo-add-sub', detail: { kind: 'term', value: '+2x' } }],
  ['Evaluate 3x + 2 for x = 4', ['3(4) + 2', '12 + 2', '14'], { line: 1, move: 'substitute', detail: null }],
  ['Simplify: 3x + 2x + 4', ['5x + 4'], { line: 1, move: 'combine-like-terms', detail: null }],
  ['Solve: x^2 - 5x + 6 = 0', ['(x-2)(x-3) = 0', 'x - 2 = 0 or x - 3 = 0', 'x = 2 or x = 3'], { line: 2, move: 'zero-product', detail: null }]
];
HAND.forEach(([p, lines, want]) => {
  const got = ST.doneStep(p, lines);
  ok(J(got) === J(want), `hand: ${p} / ${lines.join(' | ')}: ${J(got)} (want ${J(want)})`);
});
// the order of the config list decides: a distribute line beats a later undo line, and the earliest line wins a tie
ok(ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5']).line === 1, 'tie: the earliest line');

// ---- 2. nothing for work that isn't finished, or that the student didn't do
ok(ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15']) === null, 'unfinished work names nothing');
ok(ST.doneStep('Solve: 3x + 5 = 20', ['3x = 25', 'x = 5']) === null, 'flagged work names nothing');
ok(ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5', '3x ++ = 1']) === null, 'work with a line the engine cannot read names nothing');
ok(ST.doneStep('Solve: 3x + 5 = 20', ['x = 5']) === null, 'a step the engine is not sure of (two moves at once) names nothing');
ok(ST.doneStep('Solve: 3x + 5 = 20', []) === null, 'no lines name nothing');
ok(ST.doneStep('this is not math', ['x = 5']) === null, 'an unreadable problem names nothing');
ok(ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5'], { config: { celebrate: { on: false, moves: ['undo-add-sub'] } } }) === null, 'the switch off names nothing');
ok(ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5'], { config: { celebrate: { moves: ['factor'] } } }) === null, 'a move not in the list names nothing');
{
  const g = ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5'], { from: 2 });
  ok(g && g.line === 2 && g.move === 'undo-mult-div' && g.detail && g.detail.value === '3', `from 2: line 1 (done for the student) is never named: ${J(g)}`);
  ok(ST.doneStep('Solve: 2x + 6 = 14', ['2x = 8', 'x = 4'], { from: 3 }) === null, 'from past the last line: nothing');
  // a line the sample work wrote (opts.skip, by index from 0) is never named; the student's own line after it can be
  const k = ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5'], { skip: [0] });
  ok(k && k.line === 2 && k.move === 'undo-mult-div', `skip 0: the sample's line 1 is never named: ${J(k)}`);
  ok(ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5'], { skip: [0, 1] }) === null, 'every line skipped: nothing');
}
// the config list order: with undo-mult-div first, line 2 is named
{
  const g = ST.doneStep('Solve: 3x + 5 = 20', ['3x = 15', 'x = 5'], { config: { celebrate: { moves: ['undo-mult-div', 'undo-add-sub'] } } });
  ok(g && g.line === 2 && g.move === 'undo-mult-div', `config order decides: ${J(g)}`);
}

// ---- 3. the strings
const keyOf = (d) => { const k = 'cm-' + d.move, f = d.detail ? k + '-' + d.detail.kind : null; return f && T.en[f] != null ? f : k; };
const holes = (s) => (String(s).match(/\{[a-zA-Z]+\}/g) || []).sort().join(',');
const moves = (CFG.celebrate && CFG.celebrate.moves) || [];
ok(CFG.celebrate && CFG.celebrate.on === true && moves.length > 0, 'the config has the celebrate section, on');
moves.forEach((m) => {
  ok(typeof T.en['cm-' + m] === 'string' && typeof T.es['cm-' + m] === 'string', `cm-${m}: words in English and Spanish`);
});
Object.keys(T.en).filter((k) => /^cm-/.test(k)).forEach((k) => {
  ok(typeof T.es[k] === 'string', `${k}: Spanish words`);
  ok(holes(T.en[k]) === holes(T.es[k]), `${k}: the same placeholders in both languages`);
  ok(/\{n\}/.test(T.en[k]), `${k}: names the line by its number`);
  const base = k.replace(/-(term|by|times)$/, '');
  ok(moves.indexOf(base.slice(3)) >= 0, `${k}: belongs to a move in the config list`);
});
Object.keys(T.es).filter((k) => /^cm-/.test(k)).forEach((k) => ok(typeof T.en[k] === 'string', `${k}: English words`));

// ---- 4. every bank and pool problem's worked solution
let named = 0, withDetail = 0, none = 0;
const byMove = {};
D.problems.forEach((p) => {
  const text = p.target || p.text, word = !!p.story, sol = p.solution || [];
  if (!sol.length) return;
  const r = S.check(text, sol, word ? { word: true } : undefined);
  const d = ST.doneStep(S.analyzeProblem(text), sol, { word });
  if (r.state !== 'complete') { ok(d === null, `${p.id}: work the engine does not call finished names nothing`); return; }
  if (!d) { none++; return; }
  named++;
  byMove[d.move] = (byMove[d.move] || 0) + 1;
  ok(d.line >= 1 && d.line <= sol.length, `${p.id}: the named line is a line of the work (${d.line})`);
  ok(moves.indexOf(d.move) >= 0, `${p.id}: the move is in the config list (${d.move})`);
  ok(!(word && d.line === 1), `${p.id}: a story's first line (the student's own equation) is never named`);
  const k = keyOf(d);
  ['en', 'es'].forEach((lg) => {
    const words = S.fillMessage(T[lg][k], { n: d.line, v: d.detail ? d.detail.value : '' });
    ok(typeof words === 'string' && !/\{[a-z]+\}/.test(words) && words.length < 90, `${p.id} ${lg}: the sentence is short and filled: "${words}"`);
    ok(words.indexOf(String(d.line)) >= 0, `${p.id} ${lg}: the sentence names line ${d.line}`);
  });
  if (d.detail) {
    withDetail++;
    const prev = d.line === 1 ? S.analyzeProblem(text).body : sol[d.line - 2];
    const bare = d.detail.value.replace(/^[+−]/, '');
    ok(String(prev).replace(/\s+/g, '').indexOf(bare) >= 0, `${p.id}: the named "${d.detail.value}" is written in the line before line ${d.line} (${prev})`);
  }
});
ok(named > 100, `many bank problems name a step (${named})`);
console.log(`doneStep on the bank: ${named} named (${withDetail} with the term or number), ${none} with nothing to name; by move: ${J(byMove)}`);

// ---- 5. ES5 (the module stays plain ES5; test/steps.js checks the whole file too)
const fs = require('fs');
const src = fs.readFileSync(require.resolve('../src/steps.js'), 'utf8');
const start = src.indexOf('function doneStep'), part = src.slice(src.indexOf('function celebrateCfg'), src.indexOf('\n  }\n', start) + 4);
ok(part.length > 200 && !/=>|\blet\b|\bconst\b|`/.test(part), 'doneStep and its helpers are plain ES5');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
