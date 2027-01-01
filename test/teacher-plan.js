'use strict';
// The class plan's words and its printed questions (step T2) in Node: src/teacher-plan.js on the made-up sample class
// (scripts/sample-class.js) and on small hand-made classes, and scripts/checkin-data.js checked by the engine. The screen
// itself is test/e2e.js (E2E_ONLY=teacher-plan).
const TP = require('../src/teacher-progress.js'), CFG = require('../src/teacher-progress-config.js'), W = require('../src/teacher-plan.js').words;
const S = require('../src/engine.js'), TREE = require('../src/tree-config.js'), TD = require('../scripts/teacher-data.js').build(), CK = require('../scripts/checkin-data.js');
const R = require('../scripts/reteach-data.js').build(), sample = require('../scripts/sample-class.js').build();
let pass = 0, fail = 0;
function ok(c, name) { if (c) pass++; else { fail++; console.log('FAIL: ' + name); } }
function eq(a, b, name) { ok(JSON.stringify(a) === JSON.stringify(b), name + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b)); }

const H = TREE.handoff || TREE.progress.handoff, rules = { stuck: TREE.progress.stuck, sameMistake: H.sameMistake, answerGuessing: H.answerGuessing };
const rec = TP.unpack(sample.packed), m = TP.model(rec, sample.map, { rules });
const N = { skill: (id) => (TD.pickNames[id] && TD.pickNames[id][0]) || TD.skills[id], long: (id) => TD.skills[id], mistake: (id) => TD.mistakes[id], unit: (id) => (TD.units.find((u) => u[0] === id) || [])[1], who: (n) => rec.students[n - 1].name };

// ---- every sentence of every plan the sample can give: words only, no gap left, two sentences of counting at most
const BANNED = /\b(wrong|incorrect|failed|failing|bad|weak|lazy|low|slow|behind|struggl\w*|test|score|grade)\b/i;
function clean(text, where) {
  ok(typeof text === 'string' && text.trim().length > 0, where + ': some words');
  ok(!/undefined|null|NaN|\{|\}|\[object/.test(text), where + ': no gap in "' + text + '"');
  ok(!BANNED.test(text), where + ': a fair word in "' + text + '"');
  ok(!/\.\.|\s\.|  /.test(text), where + ': clean stops in "' + text + '"');
}
function sentences(p, where) {
  clean(W.whyClass(p, N), where + ' why this skill');
  p.groups.forEach((g) => g.sets.forEach((s) => s.students.forEach((x) => { const t = W.whyStudent(m, x, N); clean(t, where + ' ' + N.who(x.num)); ok(x.why === 'no-data' || /“/.test(t) , where + ' ' + N.who(x.num) + ': names the skill'); })));
  p.days.forEach((d) => {
    if (d.warm) clean(W.warmWords(d.warm, N), where + ' ' + d.day + ' warm-up');
    clean(W.mainWords(d, N), where + ' ' + d.day + ' lesson');
    p.groups.forEach((g) => { const t = W.taskWords(d, g, p.skill, N); if (g.size) clean(t, where + ' ' + d.day + ' ' + g.id); else eq(t, '', where + ' ' + d.day + ': an empty group has nothing to do'); });
  });
}
const P = TP.plan(m);
sentences(P, 'the sample');
m.skills.forEach((s) => sentences(TP.plan(m, [{ do: 'skill', skill: s.id }]), s.id));
P.groups.forEach((g) => g.sets.forEach((s) => s.students.forEach((x) => TP.GROUPS.forEach((to) => { if (to !== g.id) sentences(TP.plan(m, [{ do: 'move', num: x.num, to }]), N.who(x.num) + ' to ' + to); }))));

// ---- the numbers in the sentences are the rows' own
eq(W.whyClass(P, N), P.counts.ready + ' of ' + P.counts.of + ' students have the earlier skills it needs. ' + P.counts.got + ' have finished it.', 'why: both counts');
const why = (c, w) => W.whyClass({ why: w || 'next', counts: c, skill: P.skill, unit: P.unit }, N);
eq(why({ ready: 1, got: 1, of: 2 }), '1 of 2 students has the earlier skills it needs. 1 has finished it.', 'why: one student');
eq(why({ ready: 1, got: 0, of: 1 }), '1 of 1 student has the earlier skills it needs. No one has finished it yet.', 'why: a class of one');
eq(why({ ready: 3, got: 3, of: 3 }, 'teacher'), 'You picked this skill. 3 of 3 students have the earlier skills it needs. Everyone has finished it.', 'why: the teacher’s skill, all done');
['next', 'most-ready', 'unit-done', 'all-done', 'no-data', 'teacher'].forEach((w) => clean(why({ ready: 2, got: 1, of: 6 }, w), 'why ' + w));
ok(new Set(['next', 'most-ready', 'unit-done', 'all-done', 'no-data', 'teacher'].map((w) => why({ ready: 2, got: 1, of: 6 }, w))).size === 6, 'every reason has its own sentence');
// each student's sentence holds the count of that student's own rows
P.groups.forEach((g) => g.sets.forEach((s) => s.students.forEach((x) => {
  const t = W.whyStudent(m, x, N), st = TP.state(m, x.num, x.skill), n = (t.match(/(\d+) (different )?problems? of|(\d+) problems? solved alone/) || []);
  const shown = n[1] || n[3]; if (!shown) return;
  const alone = new Set(rec.rows.filter((r) => r.num === x.num && r.skill === x.skill && r.ok && r.path === 'clean').map((r) => r.problem)).size;
  ok([alone, st.alone, st.mistake && st.mistake.n].indexOf(+shown) >= 0, N.who(x.num) + ': "' + t + '" counts that student’s rows (' + alone + ')');
})));
[['skill', { do: 'skill', skill: P.skill }], ['unit', { do: 'unit', unit: P.unit }], ['move', { do: 'move', num: 1, to: 'more' }], ['swap', { do: 'swap', a: 'mon', b: 'tue' }], ['remove', { do: 'remove', day: 'wed', part: 'warm' }], ['put', { do: 'put', day: 'wed', part: 'main' }]].forEach(([k, e]) => clean(W.editWords(e, N), 'change: ' + k));
ok(/left out$/.test(W.editWords({ do: 'remove', day: 'wed', part: 'warm' }, N)) && /put back$/.test(W.editWords({ do: 'put', day: 'wed', part: 'warm' }, N)), 'left out and put back are told apart');

// ---- the printed questions: each answer is the engine's own, none in two parts, none a practice problem
const Q = CK.build(), ids = Object.keys(Q), bank = new Set(require('../src/problems.js').problems.map((p) => (p.story || p.text).replace(/\s+/g, '')));
ok(ids.length >= 110, 'most skills have printed questions (' + ids.length + ')');
let checked = 0;
ids.forEach((id) => {
  eq(Q[id].length, CK.CHECKIN + CK.WARM, id + ': enough questions for a check-in and a warm-up');
  eq(new Set(Q[id].map((q) => q[0])).size, Q[id].length, id + ': no question twice');
  ok(Q[id].every((q) => !/[[\]{}|]/.test(q[0] + q[1])), id + ': no engine markup');
  ok(Q[id].every((q) => !bank.has(q[0].replace(/\s+/g, ''))), id + ': none is a practice problem');
  Q[id].forEach((q) => { if (q[2]) return; const A = S.analyzeProblem(q[0]); if (!A.ok) return; checked++; const last = S.check(q[0], [q[1]]); ok(last && last.state === 'complete', id + ': "' + q[0] + '" is finished by ' + q[1]); });
});
ok(checked > 500, 'the engine read and finished ' + checked + ' of them');
// every warm-up and check-in of the sample's plan has something to print
P.days.forEach((d) => {
  if (d.warm) ok(d.warm.kind === 'mistake' ? R[d.warm.mistake] && R[d.warm.mistake].items.length === 3 : Q[d.warm.skill], 'the sample, ' + d.day + ': the warm-up can be printed');
  if (d.main.kind === 'checkin') d.main.questions.forEach((q) => ok(Q[q.skill], 'the sample: the check-in on ' + q.skill + ' can be printed'));
});
// the week's check-in and its warm-ups never share a question
const week = P.days.filter((d) => d.warm && d.warm.skill).map((d) => Q[d.warm.skill].slice(CK.CHECKIN).map((q) => q[0])).concat(P.days.filter((d) => d.main.kind === 'checkin').map((d) => [].concat(...d.main.questions.map((q) => Q[q.skill].slice(0, q.n).map((x) => x[0])))));
eq(new Set([].concat(...week)).size, [].concat(...week).length, 'no question is printed twice in a week');

// ---- the file: plain ES5, nothing stored or sent
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'teacher-plan.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
ok(!/localStorage|sessionStorage|cookie|fetch\(|XMLHttpRequest|sendBeacon|innerHTML/.test(src), 'nothing stored, sent or written as HTML');
ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'plain ES5');
console.log('teacher-plan: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
