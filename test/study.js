/*
 * The student page's side of the record by class number (src/study.js, step T5) in Node: the number, the one message for
 * a press of Check (and that the server takes it as it is), the check-in link, its questions, the check-in's flow, ES5.
 * Usage: node test/study.js
 */
const fs = require('fs');
const path = require('path');
const SDY = require('../src/study.js');
const SRV = require('../server/study.js');
const S = require('../src/engine.js');
const DG = require('../src/diagnostic.js');
const TREE = require('../src/tree-config.js');
const ITEMS = require('../data/diagnostic-items.json').items;
const SKILLS = require('../data/skills.json');
const CK = require('../scripts/checkin-data.js').build();

let pass = 0, fail = 0;
function ok(cond, name, detail) { if (cond) pass++; else { fail++; console.log('FAIL study: ' + name + (detail !== undefined ? ' -> ' + JSON.stringify(detail) : '')); } }
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name, { got: a, want: b });

// 1. the number
[['1', 1], ['40', 40], [' 12 ', 12], ['07', 7], ['0', 0], ['41', 0], ['', 0], ['-3', 0], ['1.5', 0], ['12a', 0], ['123', 0], [null, 0], ['1e1', 0]].forEach((x) => eq(SDY.numberOf(x[0]), x[1], 'number ' + JSON.stringify(x[0])));

// 2. one message a check, as the server takes it
const base = { code: 'K7M2QX', num: 12, problem: 'lin-3', skill: 'lin-vars-both-sides', flagged: false, mistake: null, hintTop: 0, assisted: false, finished: false, path: null, answerOnly: false };
const c = (o) => Object.assign({}, base, o);
let r = SDY.row(null, c({ flagged: true, mistake: 'sign-error-moving', hintTop: 2, assisted: true }));
eq(r.body, { code: 'K7M2QX', num: 12, problem: 'lin-3', skill: 'lin-vars-both-sides', firstCheckRight: false, attempt: 1, hintTop: 2, assisted: true, mistakes: ['sign-error-moving'] }, 'a flagged first check');
r = SDY.row(r.seen, c({ finished: true, path: 'help', hintTop: 2, assisted: true }));
eq(r.body, { code: 'K7M2QX', num: 12, problem: 'lin-3', skill: 'lin-vars-both-sides', firstCheckRight: false, attempt: 2, hintTop: 2, assisted: true, outcome: 'finished', path: 'help' }, 'then finished: the first check stays what it was');
eq(SDY.row(r.seen, c({})).body, null, 'a finished problem sends no more');
const half = SDY.row(null, c({ flagged: true, mistake: 'sign-error-moving' }));
ok(SDY.row(half.seen, c({ num: 21 })).body === null && SDY.row(half.seen, c({ code: 'AAAAAA' })).body === null, 'another number or class in the middle of a problem: that problem is sent no more');
const late = SDY.row(SDY.row(null, c({ num: 0, flagged: true })).seen, c({ finished: true, path: 'help', hintTop: 2, assisted: true }));
ok(SDY.row(null, c({ num: 0 })).body === null && late.body.attempt === 2 && late.body.firstCheckRight === false, 'a number typed after the first check: the first check stays what it was');
eq(SDY.row(null, c({ skill: undefined })).body, null, 'no skill known: nothing is sent');
ok(!('answerOnly' in SDY.row(null, c({})).body) && SDY.row(null, c({ answerOnly: true })).body.answerOnly === true, 'answer only, when it is so');
const MK = require('../src/problems.js').mistakes, aMistake = Array.isArray(MK) ? MK[0].id : 'sign-error-moving';
const first = SDY.row(null, c({ flagged: true, mistake: aMistake })), last = SDY.row(first.seen, c({ finished: true, path: 'clean' }));
[first.body, last.body].forEach((b, i) => { const v = SRV.validateStudy(b); ok(v === null, 'the server takes message ' + (i + 1) + ' as it is', v); });
ok(Object.keys(first.body).concat(Object.keys(last.body)).every((k) => SRV.FIELDS.includes(k)), 'no field beyond the decision paper’s', SRV.FIELDS);

// 3. the link
const ids = new Set(SKILLS.map((s) => s.id)), has = (id) => ids.has(id);
const asks = [{ skill: 'lin-vars-both-sides', n: 3 }, { skill: 'lin-distribute', n: 2 }];
eq(SDY.writeLink(asks), 'checkin=lin-vars-both-sides.3,lin-distribute.2', 'the link is written');
eq(SDY.readLink('?class=K7M2QX&' + SDY.writeLink(asks), has), asks, 'and read back');
eq(SDY.readLink('?checkin=lin-vars-both-sides.3%2Clin-distribute.2', has), asks, 'read when its comma is encoded');
[['', []], ['?checkin=', []], ['?checkin=nope.3', []], ['?checkin=lin-distribute', []], ['?checkin=lin-distribute.0', []], ['?checkin=%E0%A4%A', []], ['?checkin=lin-distribute.2,lin-distribute.3', [{ skill: 'lin-distribute', n: 2 }]]].forEach((x) => eq(SDY.readLink(x[0], has), x[1], 'link ' + x[0]));
ok(SDY.readLink('?checkin=lin-distribute.9,lin-vars-both-sides.9', has).reduce((a, x) => a + x.n, 0) === 10, 'never more than 10 questions');

// 4. the questions: held out, typed, never a guess or a picture; enough for every skill the class plan gives a check-in on
const KINDS = TREE.diagnostic.guessKinds, guess = (x) => !!DG.guessable(x, KINDS);
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const few = [];
Object.keys(CK).forEach((id) => {
  const qs = SDY.questions([{ skill: id, n: 3 }], ITEMS, { used: {}, guess, rand });
  if (qs.length < 3) few.push(id + ' ' + qs.length);
  if (ITEMS.some((x) => x.skill === id && x.textEs)) ok(qs.every((q) => q.textEs || q.storyEs), id + ': a question in words has its Spanish', qs);
  ok(new Set(qs.map((q) => q.key)).size === qs.length && qs.every((q) => q.skill === id && !/[[\]|{}]/.test(q.story || q.text) && !guess(q.text)), 'the questions of ' + id, qs);
  qs.forEach((q) => { const P = S.analyzeProblem(q.text); ok(P && !P.error && !('answer' in q), id + ': the engine reads it, and the answer is not handed on', q.text); });
});
eq(few.map((x) => x.split(' ')[0]).sort(), require('../src/teacher-progress-config.js').checkin.paperOnly.slice().sort(), 'the skills with no typed check-in are the config’s paperOnly list');
console.log('Check-in on devices: ' + (Object.keys(CK).length - few.length) + ' of ' + Object.keys(CK).length + ' skills have 3 typed questions' + (few.length ? '; fewer: ' + few.join(', ') : ''));
const all = SDY.questions([{ skill: 'lin-distribute', n: 9 }], ITEMS, { used: {}, guess, rand }), used = {};
all.slice(0, 2).forEach((q) => { used[q.key] = true; });
ok(!SDY.questions([{ skill: 'lin-distribute', n: 3 }], ITEMS, { used, guess, rand }).some((q) => used[q.key]), 'a question already seen comes last');
all.forEach((q) => { used[q.key] = true; });
ok(SDY.questions([{ skill: 'lin-distribute', n: 3 }], ITEMS, { used, guess, rand }).length === 3, 'a shared page never runs out of questions');

// 5. the flow
const Q = [{ key: 'a', skill: 's1', text: 'x = 1' }, { key: 'b', skill: 's2', text: 'x = 2' }];
const go = (st, ...evs) => evs.reduce((a, e) => { const o = SDY.step(a.state, e); return { state: o.state, effects: a.effects.concat(o.effects) }; }, { state: st, effects: [] });
ok(SDY.view(SDY.init([])).phase === 'none', 'no questions: nothing to show');
let o = go(SDY.init(Q), { type: 'later' }, { type: 'open' }, { type: 'start' }, { type: 'answer', ok: null, reason: 'empty' }, { type: 'answer', ok: null, reason: 'empty' });
ok(SDY.view(o.state).note === 'empty' && SDY.view(o.state).number === 1, 'an empty box only asks again');
o = go(o.state, { type: 'answer', ok: null, reason: 'unreadable' });
ok(SDY.view(o.state).note === 'unreadable' && SDY.view(o.state).number === 1, 'an answer that can’t be read: one more try');
o = go(o.state, { type: 'answer', ok: null, reason: 'unreadable' });
ok(SDY.view(o.state).number === 2 && !SDY.view(o.state).note, 'then on, as not yet');
['unfinished', null].forEach((why) => { const q = go(SDY.init(Q), { type: 'start' }, { type: 'answer', ok: why ? null : false, reason: why }); ok(SDY.view(q.state).number === 2 && !SDY.view(q.state).note, 'a step on the way and an answer that is not right look the same: ' + why); });
[['x = 6/4', true], ['x = -2', true], ['x < 3/2', true], ['2x = 6', false], ['x = 3 - x', false], ['(3+2)x', false]].forEach((x) => eq(SDY.solved(x[0]), x[1], 'solved, its arithmetic left: ' + x[0]));
o = go(o.state, { type: 'answer', ok: true });
eq(o.effects, [{ type: 'send', questions: [{ skill: 's1', right: false }, { skill: 's2', right: true }] }], 'one message at the end: skills and yes or no');
ok(SDY.view(o.state).phase === 'done' && SDY.view(o.state).sent === 'going', 'the end');
ok(go(o.state, { type: 'sent', ok: 'already' }).state.sent === 'already', 'a second check-in in one week is said');
const no = go(o.state, { type: 'sent', ok: false }), re = go(no.state, { type: 'again' });
ok(no.state.sent === 'no' && re.effects.length === 1 && re.state.sent === 'going', 'not sent: again, the same message');
o = go(SDY.init(Q), { type: 'start' }, { type: 'stop' });
ok(o.effects.length === 0 && o.state.phase === 'done' && o.state.sent === null, 'stopped before any answer: nothing is sent');
eq(go(SDY.init(Q), { type: 'start' }, { type: 'skip' }, { type: 'stop' }).effects[0].questions, [{ skill: 's1', right: false }], 'stopped part way: only what was answered');
ok(!/right|answer/i.test(Object.keys(SDY.view(o.state)).filter((k) => k !== 'answered').join(' ')), 'the view never holds whether an answer was right');

// 6. ES5, no storage, no network
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'study.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'plain ES5');
ok(!/localStorage|sessionStorage|fetch|document|Date\b|Math\.random/.test(src), 'no storage, network, page, clock or chance of its own');
console.log('Study (student side): ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
