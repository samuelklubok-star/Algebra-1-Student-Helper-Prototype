// The warm-up link's pick (Classroom-ready version 1, K26 resolved §4): src/warmup.js on hand-made data and on the
// teacher page's real data (scripts/teacher-data.js). Run: node test/warmup.js
'use strict';
const fs = require('fs');
const path = require('path');
const W = require('../src/warmup.js');

let n = 0, failed = 0;
function ok(cond, name, detail) {
  n++;
  if (!cond) { failed++; console.log('FAIL ' + name + (detail !== undefined ? ' -> ' + JSON.stringify(detail) : '')); }
}

// ---- hand-made data: [name, topic, skill, level, story, guessable]
const problems = {
  a1: ['A1', 't', 'sk-a', 1, 0, 0], a2: ['A2', 't', 'sk-a', 2, 0, 0], a3: ['A3', 't', 'sk-a', 1, 1, 0], a4: ['A4', 't', 'sk-a', 3, 0, 0],
  a5: ['A5', 't', 'sk-a', 1, 0, 1], a6: ['A6', 't', 'sk-a', 2, 0, 0], b1: ['B1', 't', 'sk-b', 1, 0, 0], b2: ['B2', 't', 'sk-b', 2, 0, 0],
  c1: ['C1', 't', 'sk-c', 3, 0, 0]
};
const order = Object.keys(problems);
const homes = { 'sign-slip': 'sk-a', 'move-term-sign': 'sk-b', 'deep-slip': 'sk-c' };
const base = { problems, order, mistakeSkills: homes };

let r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 4, 'move-term-sign': 6, other: 9 }, day: ['a2'] }));
ok(r.why === 'slip' && r.skill === 'sk-b' && r.slips[0].id === 'move-term-sign' && !r.slips.some((s) => s.id === 'other'),
  'the top named slip\'s home skill; "other" is never a slip', r);
ok(r.choices.join() === 'sk-b,sk-a', 'choices: the slips\' home skills, most first, then that day\'s main skills, each once', r.choices);
r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 4 }, day: [] }));
ok(r.picks.join() === 'a1,a3,a2', 'easiest first: level, plain before a story, the bank\'s order; levels 1 and 2 only; never a guessable one', r.picks);
r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 4 }, used: { a1: true }, set: ['a2'] }));
ok(r.picks.join() === 'a3,a6' && r.left === 2, 'never a problem counted in the last 7 days or in the set; fewer left are said', r);
r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 2, 'move-term-sign': 1 }, day: ['b1', 'a1'] }));
ok(r.why === 'none' && r.skill === null && r.picks.length === 0 && r.choices.join() === 'sk-b,sk-a', 'no slip reached 3 problems: no skill picked, that day\'s skills offered', r);
r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 2 }, day: ['b1'], skill: 'sk-b' }));
ok(r.why === 'picked' && r.skill === 'sk-b' && r.picks.join() === 'b1,b2', 'the teacher\'s pick in "Warm up on"', r);
r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 5 }, skill: 'sk-zz' }));
ok(r.skill === 'sk-a' && r.why === 'slip', 'a pick that is not one of the choices is ignored', r);
r = W.pick(Object.assign({}, base, { mistakes: { 'deep-slip': 5 } }));
ok(r.skill === 'sk-c' && r.picks.length === 0 && r.left === 0, 'a skill with nothing at levels 1 and 2: no link (the panel says so)', r);
r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 3 }, min: 4 }));
ok(r.slips.length === 0 && r.why === 'none', 'the minimum is the server\'s slipMin', r);
r = W.pick(Object.assign({}, base, { mistakes: { 'sign-slip': 4 }, count: 2 }));
ok(r.picks.length === 2, 'the count', r.picks);

// ---- the real teacher data
global.math = require('mathjs');
const TD = require('../scripts/teacher-data.js').build();
const realOrder = Object.keys(TD.problems);
const mids = Object.keys(TD.mistakes);
let homed = 0, three = 0, bad = [];
mids.forEach((id) => {
  if (id === 'other' || !TD.mistakeSkills[id]) return;
  homed++;
  const R = W.pick({ mistakes: { [id]: 5 }, problems: TD.problems, order: realOrder, mistakeSkills: TD.mistakeSkills });
  if (R.picks.length >= 3) three++;
  R.picks.forEach((pid) => {
    const p = TD.problems[pid];
    if (p[2] !== R.skill || p[3] > 2 || p[5] || p[6]) bad.push([id, pid]);
  });
  if (R.skill && R.skill !== TD.mistakeSkills[id] && R.choices.indexOf(TD.mistakeSkills[id]) >= 0) bad.push([id, 'not the home skill']);
});
ok(homed > 60, `the catalog's mistakes carry a home skill on the teacher page (${homed})`);
ok(!bad.length, 'every pick on the real data: the skill\'s own problem, level 1 or 2, never guessable', bad.slice(0, 5));
// step A2: arithmetic that counts for no skill ("Simplify 14 − 5" under "arithmetic or geometric") is never picked, and its
// name says it is practice only
{
  const only = realOrder.filter((id) => TD.problems[id][6] === 1), sk = 'seq-identify-type', mine = realOrder.filter((id) => TD.problems[id][2] === sk);
  const R = W.pick({ skill: sk, day: [mine[0]], problems: TD.problems, order: realOrder, mistakeSkills: TD.mistakeSkills });
  ok(only.length > 0 && only.every((id) => / \(practice only\)$/.test(TD.problems[id][0])) && realOrder.every((id) => TD.problems[id][6] === 1 || !/practice only/.test(TD.problems[id][0])), `the ${only.length} practice-only problems say so in their name`);
  ok(R.skill === sk && R.picks.length === 3 && R.picks.every((id) => !TD.problems[id][6]) && mine.some((id) => TD.problems[id][6] && TD.problems[id][3] <= 2 && !TD.problems[id][5]), 'a warm-up on that skill asks its own questions, never the practice-only ones', R.picks);
}
ok(three / homed > 0.8, `most home skills give a full warm-up of 3 (${three} of ${homed})`);
console.log(`Warm-up picks on the real data: ${three} of ${homed} mistakes' home skills give 3 problems at levels 1 and 2.`);

// ---- plain ES5
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'warmup.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/\b(let|const|class)\s|=>|`/.test(src), 'src/warmup.js is plain ES5');

console.log(`Warm-up: ${n} checks` + (failed ? `, ${failed} failed` : ': all pass'));
process.exitCode = failed ? 1 : 0;
