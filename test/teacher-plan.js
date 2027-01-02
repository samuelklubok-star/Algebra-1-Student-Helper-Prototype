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
    const lesson = W.mainWords(d, N, p.groups), first = p.groups.filter((g) => g.size)[0];
    clean(lesson, where + ' ' + d.day + ' lesson');
    // the small groups start with a group that has someone in it (step T6)
    if (d.main.kind === 'groups') eq(lesson, 'Small groups.' + (first ? ' Start with “' + W.GROUP[first.id] + '”.' : ''), where + ' ' + d.day + ': the first group with a student');
    p.groups.forEach((g) => { const t = W.taskWords(d, g, p.skill, N); if (g.size) clean(t, where + ' ' + d.day + ' ' + g.id); else eq(t, '', where + ' ' + d.day + ': an empty group has nothing to do'); });
  });
}
const P = TP.plan(m);
sentences(P, 'the sample');
m.skills.forEach((s) => sentences(TP.plan(m, [{ do: 'skill', skill: s.id }]), s.id));
P.groups.forEach((g) => g.sets.forEach((s) => s.students.forEach((x) => TP.GROUPS.forEach((to) => { if (to !== g.id) sentences(TP.plan(m, [{ do: 'move', num: x.num, to }]), N.who(x.num) + ' to ' + to); }))));

// everyone moved out of the first group, out of the first two, and a class with no one in it
const numsIn = (ids) => P.groups.filter((g) => ids.indexOf(g.id) >= 0).flatMap((g) => g.sets.flatMap((x) => x.students.map((y) => y.num)));
const starts = (p) => W.mainWords(p.days.filter((d) => d.main.kind === 'groups')[0], N, p.groups);
ok(numsIn(['earlier']).length > 0, 'the sample has someone in the first group');
eq(starts(P), 'Small groups. Start with “Needs an earlier skill first”.', 'the sample starts with its first group');
[[['earlier'], 'track', 'On track'], [['earlier', 'track'], 'more', 'Ready for more']].forEach(([ids, to, name]) => {
  const p = TP.plan(m, numsIn(ids).map((num) => ({ do: 'move', num, to })));
  ok(ids.every((id) => p.groups.filter((g) => g.id === id)[0].size === 0), 'no one is left in ' + ids.join(' and '));
  sentences(p, 'no one in ' + ids.join(' and '));
  eq(starts(p), 'Small groups. Start with “' + name + '”.', 'no one in ' + ids.join(' and ') + ': starts with ' + name);
});
eq(W.mainWords({ main: { kind: 'groups', skill: P.skill } }, N, P.groups.map((g) => ({ id: g.id, size: 0, sets: [] }))), 'Small groups.', 'no students: no group is named');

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

// ---- the skills table and one student (step T3): src/teacher-views.js
const V = require('../src/teacher-views.js').words, CH = require('../src/teacher-charts.js');
Object.keys(V.STATE).forEach((k) => { clean(V.STATE[k].word, 'state ' + k); clean(V.means(k), 'what ' + k + ' means'); });
eq(Object.keys(V.STATE).sort(), ['got', 'help', 'little', 'none', 'recheck', 'working'], 'every state of the rules has a word and an icon');
ok(new Set(Object.values(V.STATE).map((s) => s.word)).size === 6 && new Set(Object.values(V.STATE).map((s) => s.icon)).size === 6, 'no two states share a word or an icon');
Object.keys(V.NEXT).forEach((k) => clean(V.NEXT[k], 'next: ' + k));
rec.students.forEach((s) => {
  m.skills.forEach((k) => {
    const f = V.facts(m, s.num, k.id, N), st = TP.state(m, s.num, k.id), P0 = (m.tries[s.num][k.id] || []), D0 = (m.tests[s.num][k.id] || []);
    f.forEach((t) => clean(t, s.name + ' on ' + k.id));
    // the counts are the record's own: every try once, every check-in question once
    const p = f.filter((t) => /^Practice/.test(t))[0], c = f.filter((t) => /^Check-ins/.test(t))[0];
    if (P0.length) { const n = p.match(/\d+/g).map(Number); ok(n[0] === P0.length && n.slice(1).reduce((a, b) => a + b, 0) === n[0], s.name + ' on ' + k.id + ': the parts add up to the problems (' + p + ')'); } else ok(!p, s.name + ' on ' + k.id + ': no practice, no count');
    if (D0.length) { const n = c.match(/\d+/g).map(Number); eq(n, [D0.reduce((a, d) => a + d.right, 0), D0.reduce((a, d) => a + d.of, 0), D0.length], s.name + ' on ' + k.id + ': check-ins'); }
    ok(st.state !== 'none' || f.length === 1, s.name + ' on ' + k.id + ': not started says only that');
  });
  const x = TP.student(m, s.num);
  [V.trendWords(x.trend, x.weeks), V.gotWords(x.weeks), V.aloneWords(x.weeks)].forEach((t) => clean(t, s.name + ' over the weeks'));
  x.next.forEach((n) => ok(!!V.NEXT[n.why], s.name + ': "' + n.why + '" has a sentence'));
  eq(x.weeks.reduce((a, w) => a + w.practice.tried, 0), Object.values(m.tries[s.num]).reduce((a, l) => a + l.length, 0), s.name + ': every try is in one week');
  x.weeks.forEach((w) => ok(w.practice.alone + w.practice.helped + w.practice.open === w.practice.tried, s.name + ', week ' + w.n + ': alone, with help and not finished add up'));
});
const wk = (r, of, got, tried, alone) => ({ n: 1, week: '2026-09-28', checkin: { right: r, of }, practice: { tried: tried || 0, alone: alone || 0, helped: 0, open: 0 }, got: got || 0 });
eq(V.trendWords({ way: 'too-early', weeks: 1, need: 4 }, [wk(2, 5)]), 'Too early to tell: 1 week of check-ins, and it takes 4. The last one: 2 of 5 right.', 'trend: too early');
eq(V.trendWords({ way: 'too-early', weeks: 0, need: 4 }, [wk(0, 0)]), 'No check-ins yet.', 'trend: none');
eq(V.gotWords([5, 4, 4, 4, 3].map((n) => wk(0, 0, n))), '3 skills so far, 2 fewer than 4 weeks ago, after a check-in asked again.', 'skills: fewer');
eq(V.gotWords([wk(0, 0, 1)]), '1 skill so far.', 'skills: the first week');
eq(V.aloneWords([wk(0, 0)]), 'No practice in the last week.', 'practice: none');
// the charts' numbers
ok([0, 1, 4, 5, 7, 13, 99, 196, 231, 1001].every((v) => CH.top(v) >= v && CH.top(v) % 2 === 0), 'the axis ends at or over the most, and its half is a whole number');
eq(CH.runs([[1], [2], [null], [3], [null]]), [[0, 1], [3]], 'a week with no check-in is a gap in the line');
eq([CH.pct(0, 4), CH.pct(2, 4), CH.pct(9, 4), CH.pct(1, 0)], [0, 50, 100, 0], 'a share of the axis never leaves it');

// ---- "Did it work?" and the files a teacher keeps (step T4)
Object.keys(V.DONE).forEach((k) => clean(V.DONE[k], 'done: ' + k));
eq(Object.keys(V.DONE).sort(), TP.LESSONS.slice().sort(), 'every kind of lesson has its words');
eq(Object.keys(V.VERDICT).sort(), ['higher', 'lower', 'no-before', 'same', 'too-early', 'too-few'], 'every verdict has its words');
clean(V.CAREFUL, 'the line on what a comparison can\'t show');
ok(/can’t show that the lesson was the reason/.test(V.CAREFUL), 'it says so in so many words');
Object.keys(V.VERDICT).forEach((k) => { const c = { verdict: k, before: { right: 2, of: 4 }, after: { right: 3, of: 6 }, beforeDays: 1, afterDays: 1, need: 3, more: 2 }; clean(V.VERDICT[k] + ' ' + V.verdictWords(c), 'verdict ' + k); ok(!/because|caused|thanks to|worked|helped/i.test(V.VERDICT[k] + V.verdictWords(c)), 'verdict ' + k + ' names no cause'); });
eq(V.verdictWords({ verdict: 'too-early', afterDays: 0, need: 3, more: 3 }), 'No check-in on this skill since then. It takes 3, so 3 more.', 'too early, none yet');
const L1 = sample.actions[0];
ok(sample.actions.every((x) => TP.lessonOk(m, x)), 'the sample\'s own lessons are lessons');
[null, 'x', Object.assign({}, L1, { note: 'Elena cried' }), Object.assign({}, L1, { what: 'Elena cried' }), Object.assign({}, L1, { skill: 'nope' }), Object.assign({}, L1, { nums: [] }), Object.assign({}, L1, { nums: [5, 5] }), Object.assign({}, L1, { nums: [99] }), Object.assign({}, L1, { nums: ['Elena'] }), Object.assign({}, L1, { day: '2026-12-05' }), Object.assign({}, L1, { day: 'soon' })]
  .forEach((x, i) => ok(!TP.lessonOk(m, x), 'not a lesson (' + i + '): typed words, an unknown skill or student, or a day to come'));
// the spreadsheets: names only when asked for; every count is the record's
const names = rec.students.map((s) => s.name), hasName = (t) => names.some((n) => new RegExp('\\b' + n + '\\b').test(t));
['skillRows', 'weekRows'].forEach((f) => {
  const plain = V.csv(V[f](m, N, false)), full = V.csv(V[f](m, N, true));
  ok(!hasName(plain), f + ': no name unless the box is ticked'); ok(names.every((n) => full.indexOf(',' + n + ',') > 0), f + ': every name when it is');
  const R0 = V[f](m, N, false); ok(R0.every((r) => r.length === R0[0].length), f + ': every row has every column'); ok(R0.every((r) => r.every((c) => c !== undefined && c !== null && !Number.isNaN(c))), f + ': no gap');
});
const sum = (rows, i) => rows.slice(1).reduce((a, r) => a + r[i], 0), SR = V.skillRows(m, N, false), WR = V.weekRows(m, N, false), tries = Object.values(m.tries).reduce((a, s) => a + Object.values(s).reduce((b, l) => b + l.length, 0), 0), qs = Object.values(m.tests).reduce((a, s) => a + Object.values(s).reduce((b, l) => b + l.reduce((c, d) => c + d.of, 0), 0), 0);
eq([sum(SR, 4), sum(SR, 5) + sum(SR, 6) + sum(SR, 7), sum(SR, 9), sum(WR, 3), sum(WR, 5) + sum(WR, 6) + sum(WR, 7)], [tries, tries, qs, qs, tries], 'both spreadsheets add up to the record');
eq(V.csv([['a,b', 'say "x"', null, 0]]), '"a,b","say ""x""",,0\r\n', 'csv: commas and quotes');
eq(V.csv([['=1+1', '@x', -3]]), '\'=1+1,\'@x,-3\r\n', 'csv: a name that looks like a formula stays words');
// a saved plan comes back the same, holds no name, and takes nothing it does not know
const E = [{ do: 'move', num: P.groups[1].sets[0].students[0].num, to: 'more' }, { do: 'swap', a: 'mon', b: 'thu' }, { do: 'remove', day: 'tue', part: 'warm' }], text = V.packPlan(m, E, sample.actions);
eq(V.readPlan(m, text), { edits: E, lessons: sample.actions, left: 0 }, 'a saved plan opens as it was');
ok(!hasName(text), 'a saved plan names no student');
['', '{', '[]', 'null', '{"kind":"other"}', JSON.stringify({ kind: 'stepcheck-class-plan', v: 2, edits: [], lessons: [] }), JSON.stringify({ kind: 'stepcheck-class-plan', v: 1, edits: {}, lessons: [] })].forEach((x) => ok(V.readPlan(m, x) === null, 'not a saved plan: ' + x.slice(0, 30)));
const bad = JSON.parse(text); bad.edits.push({ do: 'move', num: 77, to: 'more' }, null, 'x', { do: 'paint' }); bad.lessons.push({ what: 'Elena cried' });
const got = V.readPlan(m, JSON.stringify(bad)); eq([got.edits.length, got.lessons.length, got.left], [3, 3, 5], 'what a saved plan holds that does not fit the class is left out and counted');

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
