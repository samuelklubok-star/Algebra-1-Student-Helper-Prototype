/*
 * The class plan, the groups and each student's progress (src/teacher-progress.js, src/teacher-progress-config.js) in
 * Node, on hand-made classes and on the made-up sample class (scripts/sample-class.js): what a record may hold, each
 * state of a student on a skill, the gaps, the class's skill, the three groups, the week and every edit with its undo,
 * the skills table, the weekly points, the trend, one student's next skills, "Did it work?", a fuzz of random classes,
 * the sample class the same on every build, ES5.
 * Usage: node test/teacher-progress.js
 */
const fs = require('fs');
const path = require('path');
const TP = require('../src/teacher-progress.js');
const CFG = require('../src/teacher-progress-config.js');
const TREE = require('../src/tree-config.js');
const D = require('../src/problems.js');
const SC = require('../scripts/sample-class.js');

let pass = 0, fail = 0;
function ok(cond, name, detail) {
  if (cond) pass++;
  else { fail++; console.log('FAIL teacher-progress: ' + name + (detail !== undefined ? ' -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name, { got: a, want: b });
const H = TREE.handoff || TREE.progress.handoff;
const RULES = { stuck: TREE.progress.stuck, sameMistake: H.sameMistake, answerGuessing: H.answerGuessing };
ok(RULES.stuck && RULES.stuck.attempts > 0 && RULES.sameMistake.times > 0 && RULES.answerGuessing.times > 0, 'the hand-off thresholds are read from src/tree-config.js');

// a small map: unit A (a1 <- a2 <- a3), unit B (b1 needs a2; b2 needs b1; b3 needs b2; b4, optional, needs b3)
const MAP = { skills: [{ id: 'a1', unit: 'A', needs: [] }, { id: 'a2', unit: 'A', needs: ['a1'] }, { id: 'a3', unit: 'A', needs: ['a2'] },
  { id: 'b1', unit: 'B', needs: ['a2'] }, { id: 'b2', unit: 'B', needs: ['b1'] }, { id: 'b3', unit: 'B', needs: ['b2'] }, { id: 'b4', unit: 'B', needs: ['b3'], extra: 1 }] };
const TODAY = '2026-12-04';
let serial = 0;
// one problem: how it ended, its mistakes, the day
function prob(num, skill, day, how, o) {
  o = o || {};
  const id = o.id || skill + '-' + (++serial), slips = o.mistakes || (how === 'clean' || how === 'answer' ? [] : ['sign-slip']), rows = [];
  slips.forEach((x, i) => rows.push({ day, num, problem: id, skill, firstCheckRight: false, attempt: i + 1, hintTop: 0, assisted: how === 'help' || how === 'shown', mistakes: [x] }));
  if (how !== 'open') rows.push(Object.assign({ day, num, problem: id, skill, firstCheckRight: !slips.length, attempt: slips.length + 1, hintTop: how === 'help' ? 2 : how === 'shown' ? 5 : 0, assisted: how === 'help' || how === 'shown', outcome: 'finished', path: how }, how === 'answer' ? { answerOnly: true } : {}));
  return rows;
}
const has3 = (num, skill, d1, d2) => [].concat(prob(num, skill, d1 || '2026-11-16', 'clean'), prob(num, skill, d1 || '2026-11-16', 'clean'), prob(num, skill, d2 || '2026-11-17', 'clean'));
const asks = (num, skill, day, right, of) => Array.from({ length: of }, (_, i) => ({ day, num, skill, right: i < right }));
function make(n, rows, checkins, o) {
  const rec = Object.assign({ today: TODAY, students: Array.from({ length: n }, (_, i) => ({ num: i + 1 })), rows: [].concat(...rows), checkins: [].concat(...(checkins || [])) }, o || {});
  rec.rows.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  eq(TP.check(rec, MAP), '', 'a hand-made record is a record');
  return TP.model(rec, MAP, { rules: RULES });
}
const st = (m, n, s, d) => TP.state(m, n, s, d).state;

// ---- what a record may hold
{
  const good = () => ({ today: TODAY, students: [{ num: 1 }], rows: prob(1, 'a1', TODAY, 'clean'), checkins: asks(1, 'a1', TODAY, 1, 1) });
  const refused = (f, name) => { const r = good(); f(r); ok(TP.check(r, MAP) !== '', 'refused: ' + name); };
  eq(TP.check(good(), MAP), '', 'a good record is taken');
  ['name', 'text', 'line', 'answer', 'time', 'email'].forEach((k) => { refused((r) => { r.rows[0][k] = 'x'; }, 'a row with "' + k + '"'); refused((r) => { r.checkins[0][k] = 'x'; }, 'a check-in with "' + k + '"'); });
  refused((r) => { r.rows[0].num = 2; }, 'a row of a student who is not in the class');
  refused((r) => { r.rows[0].skill = 'nope'; }, 'a skill that is not on the map');
  refused((r) => { r.rows[0].skill = 'constructor'; }, 'a skill named like an object\'s own part');
  refused((r) => { r.rows[0].day = '2026-12-04T10:30'; }, 'a time of day');
  refused((r) => { r.rows[0].day = '2026-02-31'; }, 'a day that does not exist');
  refused((r) => { r.students[0].num = 41; }, 'a class number over 40');
  refused((r) => { r.students.push({ num: 1 }); }, 'a class number used twice');
  refused((r) => { r.rows[0].path = 'magic'; }, 'a path that is not listed');
  refused((r) => { r.checkins[0].right = 'yes'; }, 'a check-in that is not yes or no');
  eq(TP.PATHS, ['clean', 'alone', 'help', 'shown', 'answer'], 'the paths are the class server\'s words');
  ok(/const PATHS = \['clean', 'alone', 'help', 'shown', 'answer'\]/.test(fs.readFileSync(path.join(__dirname, '..', 'server', 'classes.js'), 'utf8')), 'and server/classes.js still has them in this order');
}

// ---- one student on one skill
{
  const t = (rows, tests) => st(make(1, [rows], [tests || []]), 1, 'a1');
  eq(t([]), 'none', 'no work: none');
  eq(t(prob(1, 'a1', TODAY, 'clean')), 'little', 'one problem: not enough yet');
  eq(t([].concat(prob(1, 'a1', TODAY, 'clean'), prob(1, 'a1', TODAY, 'help'))), 'working', 'two problems: working');
  eq(t([].concat(prob(1, 'a1', TODAY, 'clean'), prob(1, 'a1', TODAY, 'clean'), prob(1, 'a1', TODAY, 'clean'))), 'working', 'three alone on one day: still working');
  eq(t(has3(1, 'a1')), 'got', 'three alone on two days: got it');
  eq(t([].concat(prob(1, 'a1', '2026-11-16', 'clean', { id: 'p' }), prob(1, 'a1', '2026-11-17', 'clean', { id: 'p' }), prob(1, 'a1', '2026-11-18', 'clean', { id: 'p' }))), 'working', 'the same problem three times is one problem');
  eq(t([].concat(prob(1, 'a1', '2026-11-16', 'help'), prob(1, 'a1', '2026-11-17', 'help'), prob(1, 'a1', '2026-11-18', 'help'))), 'help', 'three with help, the same mistake each time: needs help');
  eq(t([].concat(prob(1, 'a1', '2026-11-16', 'answer'), prob(1, 'a1', '2026-11-17', 'answer'), prob(1, 'a1', '2026-11-18', 'answer'))), 'working', 'answers with no steps never make a skill "got it"');
  eq(t([].concat(prob(1, 'a1', '2026-11-16', 'alone', { mistakes: ['other'] }), prob(1, 'a1', '2026-11-17', 'alone', { mistakes: ['arithmetic'] }), prob(1, 'a1', '2026-11-18', 'clean'))), 'got', 'a mistake fixed alone counts as solved alone');
  eq(t([], [].concat(asks(1, 'a1', '2026-11-13', 3, 3), asks(1, 'a1', '2026-11-20', 2, 3))), 'got', 'two check-ins passed, no practice: got it');
  eq(t(has3(1, 'a1'), asks(1, 'a1', '2026-11-20', 1, 3)), 'recheck', 'got it, then a check-in missed: check again');
  eq(t(has3(1, 'a1'), asks(1, 'a1', '2026-11-20', 1, 2)), 'got', 'one right of two says nothing');
  eq(t(has3(1, 'a1'), [].concat(asks(1, 'a1', '2026-11-20', 0, 2), asks(1, 'a1', '2026-11-25', 1, 3))), 'help', 'two check-ins missed in a row: needs help');
  eq(t([].concat(has3(1, 'a1'), prob(1, 'a1', '2026-11-23', 'clean'), prob(1, 'a1', '2026-11-24', 'clean')), asks(1, 'a1', '2026-11-20', 0, 3)), 'got', 'two newer ones alone bring it back');
  eq(t([].concat(has3(1, 'a1'), prob(1, 'a1', '2026-11-23', 'clean')), asks(1, 'a1', '2026-11-20', 0, 3)), 'recheck', 'one newer one does not');
  let many = []; for (let i = 0; i < RULES.stuck.attempts; i++) many = many.concat(prob(1, 'a1', '2026-11-' + (16 + i % 4), 'help', { mistakes: [] }));
  eq(t(many), 'help', RULES.stuck.attempts + ' problems and none alone: needs help');
  ok(TP.state(make(1, [many]), 1, 'a1').flags.indexOf('stuck') === 0, 'and the flag is stuck');
  eq(t(many.slice(1)), 'working', 'one fewer: working');
  eq(t([].concat(prob(1, 'a1', '2026-11-16', 'shown', { mistakes: [] }), prob(1, 'a1', '2026-11-17', 'shown', { mistakes: [] }))), 'help', 'two full solutions, none alone since: needs help');
  const three = [].concat(prob(1, 'a1', '2026-11-16', 'help'), prob(1, 'a1', '2026-11-17', 'help'), prob(1, 'a1', '2026-11-18', 'help'));
  eq(TP.state(make(1, [three]), 1, 'a1').mistake, { id: 'sign-slip', n: 3 }, 'the mistake that came up three times is named with its count');
  eq(TP.state(make(1, [[].concat(three, prob(1, 'a1', '2026-11-19', 'clean'), prob(1, 'a1', '2026-11-20', 'clean'))]), 1, 'a1').mistake, null, 'two solved alone in a row close it');
  eq(TP.state(make(1, [three.map((r) => Object.assign({}, r, r.mistakes ? { mistakes: ['other'] } : {}))]), 1, 'a1').mistake, null, '"Other or unclear" is never the same mistake');
  const m = make(1, [has3(1, 'a1')], [asks(1, 'a1', '2026-11-27', 0, 3)]);
  eq([st(m, 1, 'a1', '2026-11-16'), st(m, 1, 'a1', '2026-11-20'), st(m, 1, 'a1')], ['working', 'got', 'recheck'], 'the state as of an earlier day');
  // the same problem id met again later is a new try; a try that runs over two days is one
  eq(TP.state(make(1, [[{ day: '2026-11-16', num: 1, problem: 'p', skill: 'a1', firstCheckRight: false, attempt: 1, hintTop: 0, assisted: false }, { day: '2026-11-17', num: 1, problem: 'p', skill: 'a1', firstCheckRight: false, attempt: 2, hintTop: 0, assisted: false, outcome: 'finished', path: 'alone' }]]), 1, 'a1').tried, 1, 'a problem finished the next day is one problem');
}

// ---- gaps
{
  const bad = (n, s, day) => [].concat(...[16, 17, 18].map((d) => prob(n, s, day || '2026-11-' + d, 'help')));
  let m = make(1, [bad(1, 'a2')]);
  eq(TP.gaps(m, 1, 'b1').list, [{ skill: 'a2', why: 'help', depth: 1, under: false }], 'an earlier skill that needs help is a gap');
  ok(!TP.ready(m, 1, 'b1') && TP.ready(m, 1, 'a2'), 'and the skill over it is not ready; the gap itself is');
  m = make(1, [bad(1, 'a2'), bad(1, 'a1')]);
  eq(TP.place(m, 1, 'b1').skill, 'a1', 'trouble under trouble: start at the lower one');
  m = make(1, [bad(1, 'a1')]);
  eq(TP.gaps(m, 1, 'b1').list.map((x) => x.skill), ['a1'], 'trouble is found under a skill with no data');
  eq(TP.gaps(m, 1, 'b1').unknown, ['a2'], 'which is reported as unknown, never as a gap');
  m = make(1, [has3(1, 'a2'), bad(1, 'a1')]);
  eq(TP.gaps(m, 1, 'b1').list.map((x) => x.skill), ['a1'], 'under a skill the student has, trouble from the last weeks counts');
  m = make(1, [has3(1, 'a2'), bad(1, 'a1', '2026-10-01')]);
  eq(TP.gaps(m, 1, 'b1').list, [], 'and old trouble does not');
  m = make(1, [has3(1, 'a2'), has3(1, 'a1')], [asks(1, 'a1', '2026-11-20', 0, 3)]);
  eq(TP.gaps(m, 1, 'b1').list, [], 'nor one missed check-in under a skill they have');
  // a skill of the unit most of the class has and one student never met
  m = make(4, [has3(1, 'b1'), has3(2, 'b1'), has3(3, 'b1'), has3(4, 'a1')]);
  eq(TP.gaps(m, 4, 'b2').list.map((x) => x.skill + ' ' + x.why), ['b1 missed'], 'a student with no work on what the class has done');
  m = make(4, [has3(1, 'b1'), has3(2, 'a1'), has3(3, 'a1'), has3(4, 'a1')]);
  eq(TP.gaps(m, 4, 'b2').list, [], 'when the class has not done it, it is nobody\'s gap');
}

// ---- the class's skill
{
  const all = (skill, n, from) => Array.from({ length: n }, (_, i) => has3(i + (from || 1), skill));
  let m = make(4, [], [], { unit: 'B' });
  eq([TP.classSkill(m).skill, TP.classSkill(m).why], ['b1', 'no-data'], 'no data: the unit\'s first skill, and it says so');
  m = make(4, all('b1', 4), [], { unit: 'B' });
  eq([TP.classSkill(m).skill, TP.classSkill(m).why], ['b2', 'next'], 'everyone has the first: the second');
  m = make(4, [].concat(all('b1', 1), all('a1', 3, 2)), [], { unit: 'B' });
  eq(TP.classSkill(m).skill, 'b1', 'one of four has it: the class stays on it');
  m = make(4, [].concat(all('b1', 4), all('b2', 4), all('b3', 4)), [], { unit: 'B' });
  eq(TP.classSkill(m).why, 'all-done', 'the last unit done: it still gives a skill, and says so');
  ok(TP.classSkill(m).skill !== 'b4', 'an optional skill is never picked by the app');
  m = make(4, [].concat(all('a1', 4), all('a2', 4), all('a3', 4)), [], { unit: 'A' });
  eq([TP.classSkill(m).skill, TP.classSkill(m).why], ['b1', 'unit-done'], 'a unit done: the next unit\'s first skill');
  m = make(4, all('b1', 4));
  eq(TP.unitOf(m), 'A', 'no work lately: the first unit');
  m = make(4, Array.from({ length: 4 }, (_, i) => has3(i + 1, 'b1', '2026-12-01', '2026-12-02')));
  eq(TP.unitOf(m), 'B', 'the unit with the most work lately');
  eq(TP.roadmap(m, 'B', 'b2').map((r) => [r.skill, r.done, r.now]), [['b1', true, false], ['b2', false, true], ['b3', false, false], ['b4', false, false]], 'the unit\'s road');
}

// ---- a class split in three, the week and the edits
{
  const bad = (n, s) => [].concat(...[16, 17, 18].map((d) => prob(n, s, '2026-11-' + d, 'help', { mistakes: ['move-term-sign'] })));
  // 1-2 have b1 and b2; 3-6 have b1; 7-8 have trouble with a2; 9 has no data
  const rows = [has3(1, 'b1'), has3(2, 'b1'), has3(1, 'b2'), has3(2, 'b2'), has3(3, 'b1'), has3(4, 'b1'), has3(5, 'b1'), has3(6, 'b1'), bad(7, 'a2'), bad(8, 'a2')];
  const m = make(9, rows, [], { unit: 'B' }), P = TP.plan(m);
  eq([P.skill, P.why], ['b2', 'next'], 'the class works on b2');
  const who = (p) => p.groups.map((g) => g.id + ': ' + g.sets.map((s) => s.skill + ' ' + s.students.map((x) => x.num).join()).join(' / '));
  eq(who(P), ['earlier: a2 7,8', 'track: b2 3,4,5,6,9', 'more: b2 1,2'], 'the three groups');
  eq(P.groups[0].sets[0].students[0].why, 'help', 'a reason for each student');
  eq(P.groups[1].sets[0].students[4].why, 'no-data', 'a student with no work yet is on track, and it says why');
  eq(P.groups[0].top, null, 'a group\'s top mistake: none in the last ' + CFG.recentDays + ' days');
  eq(TP.mistakes(m, [7, 8], 30), { 'move-term-sign': 6 }, 'six problems with it in the last 30');
  eq(P.days.map((d) => d.day + ' ' + d.date + ' ' + d.main.kind), ['mon 2026-12-07 introduce', 'tue 2026-12-08 practice', 'wed 2026-12-09 groups', 'thu 2026-12-10 mixed', 'fri 2026-12-11 checkin'], 'Monday to Friday of next week');
  eq(P.days[0].warm, { kind: 'earlier', skill: 'a2' }, 'Monday\'s warm-up is the first group\'s skill');
  eq(P.days[4].main.questions.reduce((n, q) => n + q.n, 0), CFG.checkin.current + CFG.checkin.older, 'the check-in has its five questions');
  eq(P.next.map((x) => x.skill), ['b3'], 'what comes after (never the optional one)');
  const E = [{ do: 'move', num: 3, to: 'more' }, { do: 'move', num: 1, to: 'earlier' }, { do: 'swap', a: 'mon', b: 'wed' }, { do: 'remove', day: 'tue', part: 'warm' }];
  const Q = TP.plan(m, E);
  eq(who(Q), ['earlier: a2 7,8 / b1 1', 'track: b2 4,5,6,9', 'more: b2 2,3'], 'two students moved by hand');
  ok(Q.groups[2].sets[0].students.filter((x) => x.num === 3)[0].moved === true, 'and marked as moved');
  eq(Q.days.map((d) => d.from), ['wed', 'tue', 'mon', 'thu', 'fri'], 'two days traded, the dates stay');
  eq(Q.days[0].date, '2026-12-07', 'Monday is still Monday');
  eq(TP.plan(m, E.concat([{ do: 'put', day: 'tue', part: 'warm' }])).days[1].off, [], 'a piece put back');
  // undo: the plan without the last edit, all the way back
  for (let i = E.length; i >= 0; i--) eq(TP.plan(m, E.slice(0, i)).edits.length, i, 'undo to ' + i);
  eq(JSON.stringify(TP.plan(m, [])), JSON.stringify(P), 'no edits: the app\'s own plan');
  const S = TP.plan(m, [{ do: 'move', num: 3, to: 'more' }, { do: 'skill', skill: 'b1' }]);
  eq([S.skill, S.why], ['b1', 'teacher'], 'another skill, picked by the teacher');
  eq(who(S), ['earlier: a2 7,8', 'track: b1 9', 'more: b1 1,2,3,4,5,6'], 'the groups are worked out again');
  const X = TP.plan(m, [{ do: 'skill', skill: 'nope' }, { do: 'move', num: 30, to: 'more' }, { do: 'swap', a: 'mon', b: 'mon' }, { do: 'hack' }, { do: 'remove', day: 'sat', part: 'main' }, { do: 'move', num: 4, to: 'best' }]);
  eq([X.edits.length, X.skipped.length, X.skill], [0, 6, 'b2'], 'an edit that does not fit is left out and named');
  eq(TP.plan(m, [{ do: 'unit', unit: 'A' }]).unit, 'A', 'another unit');
  // the table
  const G = TP.grid(m, 'B', 'need');
  eq(G.skills, ['b1', 'b2', 'b3'], 'the table\'s columns: the unit, without the optional skill');
  eq(G.rows.length, 9, 'one row per student');
  eq(TP.grid(m, 'A', 'need').rows.slice(0, 2).map((r) => r.num), [7, 8], 'who needs help comes first');
  eq(TP.grid(m, 'B').rows.map((r) => r.num), [1, 2, 3, 4, 5, 6, 7, 8, 9], 'by class number otherwise');
}
// one student, no class, everyone finished
{
  const one = TP.plan(make(1, [has3(1, 'b1', '2026-12-01', '2026-12-02')]));
  eq([one.skill, one.groups.map((g) => g.size)], ['b2', [0, 1, 0]], 'a class of one');
  const none = TP.plan(make(0, []));
  eq([none.why, none.groups.map((g) => g.size), none.days.length], ['no-data', [0, 0, 0], 5], 'a class with no students still has a week');
  const done = make(2, [].concat(...['a1', 'a2', 'a3', 'b1', 'b2', 'b3'].map((s) => [has3(1, s), has3(2, s)])), [], { unit: 'B' });
  eq(TP.plan(done).groups.map((g) => g.size), [0, 0, 2], 'everyone finished: everyone is ready for more');
  eq(TP.plan(done).next, [], 'and nothing is left to plan');
  // stuck on the skill itself: the nearest earlier skill
  let many = []; for (let i = 0; i < RULES.stuck.attempts; i++) many = many.concat(prob(1, 'b2', '2026-11-2' + (i % 4), 'help', { mistakes: [] }));
  const p = TP.place(make(1, [has3(1, 'b1'), many]), 1, 'b2');
  eq([p.group, p.skill, p.why], ['earlier', 'b1', 'stuck'], 'stuck on the class\'s skill: back to the one under it');
}

// ---- over time
{
  const fri = ['2026-10-30', '2026-11-06', '2026-11-13', '2026-11-20'];
  const run = (rights) => make(1, [has3(1, 'a1', '2026-10-26', '2026-11-03')], rights.map((r, i) => asks(1, 'a1', fri[i], r, 5)));
  const w = TP.weeks(run([1, 2, 3, 4]), 1);
  eq(w.map((x) => x.week), ['2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'], 'a point a week, quiet weeks too');
  eq(w.map((x) => x.checkin.right + '/' + x.checkin.of), ['1/5', '2/5', '3/5', '4/5', '0/0', '0/0'], 'the check-ins');
  eq(w.map((x) => x.practice.alone), [2, 1, 0, 0, 0, 0], 'practice, apart from them');
  eq(TP.student(run([1, 2, 3, 4]), 1).trend.way, 'up', 'going up');
  eq(TP.student(run([4, 3, 2, 1]), 1).trend.way, 'down', 'going down');
  eq(TP.student(run([3, 3, 3, 3]), 1).trend.way, 'level', 'level');
  eq(TP.student(run([1, 2, 3]), 1).trend, { way: 'too-early', weeks: 3, need: CFG.student.trendWeeks }, 'three weeks: too early to tell');
  ok(TP.student(run([5, 3, 3, 3]), 1).change === true, 'three under the aim in a row: change the plan');
  ok(TP.student(run([3, 3, 3, 4]), 1).change === false, 'the last one at the aim: no');
  const got = TP.weeks(make(1, [has3(1, 'a1', '2026-11-16', '2026-11-24')]), 1).map((x) => x.got);
  eq(got, [0, 1, 1], 'skills finished, by the end of each week');
  const two = make(2, [has3(1, 'a1'), has3(2, 'a1')]), sum = TP.weeks(two), one = TP.weeks(two, 1), other = TP.weeks(two, 2);
  ok(sum.every((x, i) => x.practice.tried === one[i].practice.tried + other[i].practice.tried && x.got === one[i].got + other[i].got), 'the class is the sum of its students');
  // mistakes and next skills
  const s = TP.student(make(1, [has3(1, 'b1'), prob(1, 'b2', '2026-12-01', 'alone'), prob(1, 'b2', '2026-12-02', 'help'), prob(1, 'b2', '2026-12-02', 'help', { mistakes: ['arithmetic'] })], [], { unit: 'B' }), 1);
  eq(s.mistakes, [{ id: 'sign-slip', n: 2, alone: 1 }], 'a mistake that repeats, and how often it was fixed alone');
  eq(s.next.map((x) => x.skill + ' ' + x.why), ['b2 class', 'b3 next'], 'the next skills');
}

// ---- "Did it work?"
{
  const at = (days) => make(2, [], days.map(([d, r, o, n]) => asks(n || 1, 'a1', d, r, o)));
  const act = { skill: 'a1', nums: [1, 2], day: '2026-11-11' };
  const before = [['2026-10-30', 1, 3], ['2026-11-06', 1, 3]];
  let c = TP.compare(at(before.concat([['2026-11-13', 3, 3], ['2026-11-20', 3, 3]])), act);
  eq([c.verdict, c.more], ['too-early', 1], 'two after: too early, one more');
  const later = (r) => [['2026-11-13', r, 3], ['2026-11-20', r, 3], ['2026-11-27', r, 3]];
  eq(TP.compare(at(before.concat(later(3))), act).verdict, 'higher', 'higher after');
  eq(TP.compare(at(before.concat(later(1))), act).verdict, 'same', 'about the same');
  eq(TP.compare(at(before.concat(later(0))), act).verdict, 'lower', 'lower after');
  eq(TP.compare(at([['2026-10-30', 1, 2], ['2026-11-06', 1, 2]].concat(later(3))), act).verdict, 'too-few', '4 questions before: too few to compare');
  eq(TP.compare(at(later(3)), act).verdict, 'no-before', 'nothing before: it can\'t compare');
  eq(TP.compare(at([['2026-11-11', 0, 3]].concat(later(3))), act).beforeDays, 1, 'the day of the lesson is before');
  eq(TP.compare(at([['2026-10-09', 3, 3], ['2026-10-16', 0, 3], ['2026-10-23', 0, 3], ['2026-10-30', 0, 3]].concat(later(1))), act).before.of, 9, 'the last three before, no further back');
  c = TP.compare(at(before.concat(later(3), [['2026-11-27', 0, 3, 2]])), { skill: 'a1', nums: [1], day: act.day });
  eq(c.after.right, 9, 'only the students of the group');
  ok(!/because|caused|worked|improved/i.test(JSON.stringify(c)), 'it never says why');
}

// ---- random classes: never throws, every student in one group, every reason traced to rows, edits always undo
{
  let a = 7; const rnd = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  const ids = MAP.skills.map((s) => s.id), day = () => TP.addDays(TODAY, -Math.floor(rnd() * 60)), hows = ['clean', 'alone', 'help', 'shown', 'answer', 'open'];
  let bad = '';
  for (let k = 0; k < 250 && !bad; k++) {
    const n = Math.floor(rnd() * 9), rows = [], tests = [];
    for (let i = 0; n && i < rnd() * 90; i++) rows.push(prob(1 + Math.floor(rnd() * n), ids[Math.floor(rnd() * ids.length)], day(), hows[Math.floor(rnd() * 6)], { mistakes: rnd() < 0.5 ? ['sign-slip'] : undefined }));
    for (let i = 0; n && i < rnd() * 20; i++) tests.push(asks(1 + Math.floor(rnd() * n), ids[Math.floor(rnd() * ids.length)], day(), Math.floor(rnd() * 4), 3));
    const rec = { today: TODAY, students: Array.from({ length: n }, (_, i) => ({ num: i + 1 })), rows: [].concat(...rows).sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : 0)), checkins: [].concat(...tests) };
    const m = TP.model(rec, MAP, { rules: RULES }), edits = [];
    for (let i = 0; i < 6; i++) edits.push([{ do: 'move', num: 1 + Math.floor(rnd() * 9), to: TP.GROUPS[Math.floor(rnd() * 3)] }, { do: 'skill', skill: ids[Math.floor(rnd() * 7)] }, { do: 'unit', unit: rnd() < 0.5 ? 'A' : 'B' }, { do: 'swap', a: 'mon', b: 'thu' }, { do: 'remove', day: 'fri', part: 'main' }][Math.floor(rnd() * 5)]);
    [[], edits].forEach((E) => {
      const P = TP.plan(m, E), nums = [].concat(...P.groups.map((g) => [].concat(...g.sets.map((s) => s.students.map((x) => x.num))))).sort((x, y) => x - y);
      if (JSON.stringify(nums) !== JSON.stringify(rec.students.map((s) => s.num))) bad = 'a student in no group or in two';
      P.groups.forEach((g) => g.sets.forEach((s) => s.students.forEach((x) => {
        if (x.moved) return;
        const S = TP.state(m, x.num, s.skill).state, C = TP.state(m, x.num, P.skill).state;
        if (g.id === 'more' && C !== 'got') bad = 'ready for more without the skill';
        if (g.id === 'earlier' && x.why !== 'stuck' && ['help', 'recheck', 'none', 'little'].indexOf(S) < 0) bad = 'an earlier skill that is fine: ' + S;
        if (g.id === 'earlier' && s.skill === P.skill) bad = 'an earlier skill that is the class\'s own';
      })));
      if (P.edits.length + P.skipped.length !== E.length) bad = 'an edit that is lost';
    });
    m.students.forEach((s) => { const x = TP.student(m, s.num); if (x.next.length > CFG.student.next || new Set(x.next.map((q) => q.skill)).size !== x.next.length) bad = 'next skills'; if (x.next.some((q) => TP.state(m, s.num, q.skill).state === 'got')) bad = 'a next skill already finished'; });
    TP.grid(m, 'A', 'need'); TP.weeks(m);
  }
  eq(bad, '', '250 random classes');
}

// ---- the made-up sample class
{
  const b = SC.build(), rec = TP.unpack(b.packed);
  eq(JSON.stringify(SC.build()), JSON.stringify(b), 'the same class on every build');
  const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'sample-class.js'), 'utf8');
  ok(!/Math\.random|Date\.now|new Date\(\)/.test(src), 'no clock and no chance in it');
  eq(TP.check(rec, b.map), '', 'the sample is a record a real class could have');
  eq(rec.students.length, 24, '24 students');
  eq(new Set(rec.students.map((s) => s.name)).size, 24, 'each with a first name of their own');
  ok(rec.students.every((s) => /^[A-Z][a-z]+$/.test(s.name)), 'first names only');
  const ids = new Set(D.problems.map((p) => p.id)), known = new Set(D.mistakes.map((x) => x.id));
  ok(rec.rows.every((r) => ids.has(r.problem)), 'every problem is a real one of the bank');
  ok(rec.rows.every((r) => D.problems.find((p) => p.id === r.problem).skills[0] === r.skill), 'under its own main skill');
  ok(rec.rows.every((r) => (r.mistakes || []).every((x) => known.has(x))), 'every mistake is in the catalog');
  const m = TP.model(rec, b.map, { rules: RULES }), P = TP.plan(m);
  ok(TP.weeks(m).length === 10, 'ten weeks');
  ok(P.groups.every((g) => g.size >= 2), 'all three groups have students', P.groups.map((g) => g.size));
  ok(P.days.every((d) => d.main) && P.days.filter((d) => d.warm).length === 4, 'a full week, a warm-up on every day but the check-in');
  ok(P.next.length === CFG.pick.ahead, 'and the skills after it');
  const states = new Set([].concat(...TP.grid(m, 'foundations').rows.map((r) => r.cells.map((c) => c.state))));
  ok(TP.STATES.every((s) => states.has(s)), 'the table shows every state', [...states]);
  const V = b.actions.map((a) => TP.compare(m, a).verdict);
  ok(V[0] === 'higher' && V[2] === 'too-early', 'the lessons: one followed by better check-ins, one too new', V);
  ok(V[1] === 'same', 'and one with about the same', V);
  ok(m.students.some((s) => TP.student(m, s.num).change), 'at least one student whose plan should change');
  ok(['up', 'down', 'level'].every((w) => m.students.some((s) => TP.student(m, s.num).trend.way === w)), 'trends of every kind');
  // pick() of "What to reteach tomorrow" takes a group's counts as they are
  const R = require('../src/reteach.js').pick(P.groups[1].mistakes, require('../src/steps-config.js').reteach, {});
  ok(R.enough && R.rows[0].id, 'a group\'s mistakes go into the reteach rules', R);
}

// ---- the files
{
  ['teacher-progress.js', 'teacher-progress-config.js'].forEach((f) => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    ok(!/=>|\blet\b|\bconst\b|`|\.includes\(|\.find\(|Object\.assign|Object\.values/.test(code), 'src/' + f + ' is plain ES5');
    ok(!/document|window\.|localStorage|sessionStorage|fetch\(|XMLHttp|Date\.now|new Date\(\)|Math\.random/.test(code), 'src/' + f + ' touches no page, storage, network, clock or chance');
  });
  eq(CFG.week.map((w) => w.day), ['mon', 'tue', 'wed', 'thu', 'fri'], 'five days');
}

console.log('teacher-progress: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
