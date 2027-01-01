/*
 * The made-up sample class of the Teacher app ("See a sample class"): 24 students who do not exist, ten weeks of
 * practice and weekly check-ins, in the same shape a real record would have (src/teacher-progress.js). Built from a fixed
 * seed and fixed dates, so every build writes the same class. No student's work was ever read to make it.
 *   build() -> { packed, map, actions } for build.js and the tests
 *     packed   the record in short (src/teacher-progress.js unpack turns it into rows)
 *     map      { skills: [{ id, unit, needs, extra? }] }, from data/skills.json in the map's order
 *     actions  three lessons the made-up teacher wrote down, for "Did it work?": one followed by better check-ins, one by
 *              no change, one too new to tell
 */
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');

// the days of class: Mondays from September 28 to November 30, 2026, without the days New York City schools are closed
const WEEKS = ['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
const CLOSED = ['2026-10-12', '2026-11-03', '2026-11-11', '2026-11-26', '2026-11-27'];
// what the class worked on each week, and what its Friday check-in asked: [skill, questions]
const TAUGHT = [
  ['found-integer-add-sub', 'found-integer-mult-div'],
  ['found-term-meaning', 'found-combine-like-terms'],
  ['found-distribute', 'found-distribute-negative'],
  ['found-distribute-negative', 'found-one-step-equation'],
  ['found-one-step-equation', 'lin-two-step'],
  ['lin-two-step', 'lin-combine-first'],
  ['lin-combine-first', 'found-distribute-negative'],
  ['lin-distribute', 'lin-combine-first'],
  ['lin-distribute'],
  ['lin-distribute', 'lin-distribute', 'lin-vars-both-sides']
];
// how much harder a skill is than the first ones
const HARDER = { 'lin-combine-first': 0.08, 'lin-distribute': 0.14, 'lin-vars-both-sides': 0.16 };
const ASKED = [
  [['found-integer-add-sub', 3], ['found-integer-mult-div', 2]],
  [['found-combine-like-terms', 3], ['found-integer-add-sub', 2]],
  [['found-distribute-negative', 3], ['found-combine-like-terms', 2]],
  [['found-one-step-equation', 3], ['found-distribute-negative', 2]],
  [['lin-two-step', 3], ['found-distribute-negative', 2]],
  [['lin-combine-first', 3], ['found-combine-like-terms', 2]],
  [['lin-combine-first', 3], ['found-distribute-negative', 2]],
  [['lin-distribute', 3], ['found-combine-like-terms', 2]],
  [['lin-distribute', 3], ['found-distribute-negative', 2]],
  [['lin-distribute', 3], ['found-combine-like-terms', 2]]
];
// [name, how ready the student comes, how fast practice helps, how often the student is there, the skill that stays hard, the slip that comes back]
const STUDENTS = [
  ['Amara', 0.78, 0.030, 0.97, '', 'sign-slip'], ['Ben', 0.55, 0.030, 0.94, '', 'arithmetic'],
  ['Carmen', 0.60, 0.034, 0.96, '', 'distribute-partial'], ['Dev', 0.84, 0.030, 0.98, '', 'sign-slip'],
  ['Elena', 0.42, 0.020, 0.92, 'found-distribute-negative', 'distribute-negative'], ['Farid', 0.57, 0.032, 0.95, '', 'move-term-sign'],
  ['Grace', 0.66, 0.030, 0.97, '', 'inverse-operation'], ['Hugo', 0.36, 0.018, 0.88, 'found-combine-like-terms', 'combine-unlike'],
  ['Imani', 0.62, 0.032, 0.95, '', 'sign-slip'], ['Jonah', 0.50, 0.030, 0.70, '', 'move-term-sign'],
  ['Keiko', 0.86, 0.030, 0.98, '', 'arithmetic'], ['Liam', 0.45, 0.022, 0.93, 'found-distribute-negative', 'distribute-negative'],
  ['Maya', 0.58, 0.034, 0.96, '', 'divide-one-term'], ['Nico', 0.38, 0.034, 0.94, '', 'inverse-operation'],
  ['Omar', 0.61, 0.030, 0.95, '', 'distribute-partial'], ['Priya', 0.80, 0.032, 0.97, '', 'sign-slip'],
  ['Quinn', 0.48, 0.022, 0.90, 'lin-combine-first', 'combine-unlike'], ['Rosa', 0.64, 0.030, 0.96, '', 'arithmetic'],
  ['Samir', 0.56, 0.030, 0.94, '', 'sign-slip'], ['Tessa', 0.40, 0.019, 0.91, 'found-distribute-negative', 'distribute-partial'],
  ['Umar', 0.59, 0.032, 0.95, '', 'move-term-sign'], ['Vera', 0.74, 0.030, 0.97, '', 'sign-slip'],
  ['Wes', 0.35, 0.016, 0.62, 'found-combine-like-terms', 'combine-unlike'], ['Yuki', 0.63, 0.032, 0.96, '', 'distribute-partial']
];
// the lessons written down: what, the skill, for which class numbers, the day, and how much it changed (the made-up part)
const LESSONS = [
  { what: 'small-group', skill: 'found-distribute-negative', nums: [5, 12, 20], day: '2026-10-28', lift: 0.42 },
  { what: 'warm-up', skill: 'found-combine-like-terms', nums: [5, 8, 23], day: '2026-10-21', lift: -0.1 },
  { what: 'small-group', skill: 'lin-distribute', nums: [2, 10, 14, 19], day: '2026-12-02', lift: 0 }
];

function random(seed) {   // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function addDays(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

function skillMap() {
  const list = require(path.join(ROOT, 'data', 'skills.json'));
  return { skills: list.map((s) => Object.assign({ id: s.id, unit: s.unit, needs: s.prerequisites.slice() }, /\[enrichment\]/.test(s.name) ? { extra: 1 } : {})) };
}

function build() {
  const D = require(path.join(ROOT, 'src', 'problems.js'));
  const SK = require(path.join(ROOT, 'data', 'skills.json'));
  const rnd = random(20261204), map = skillMap();
  const used = [...new Set([].concat(...TAUGHT, ...ASKED.map((a) => a.map((x) => x[0]))))];
  const bank = {}, slipsOf = {};
  used.forEach((id) => {
    bank[id] = D.problems.filter((p) => !p.warmOnly && (p.skills || [])[0] === id).map((p) => p.id);
    slipsOf[id] = SK.find((s) => s.id === id).commonMistakes.filter((m) => m !== 'other' && D.mistakeById(m));
  });
  const days = [], problems = [], problemAt = {}, mistakes = [], work = [], checkins = [];
  const at = (list, x) => { let i = list.indexOf(x); if (i < 0) { list.push(x); i = list.length - 1; } return i; };
  const probAt = (id, skill) => { if (!(id in problemAt)) { problemAt[id] = problems.length; problems.push([id, used.indexOf(skill)]); } return problemAt[id]; };
  const practiced = STUDENTS.map(() => ({})), next = STUDENTS.map(() => ({}));

  WEEKS.forEach((monday, w) => {
    const open = [0, 1, 2, 3, 4].map((i) => addDays(monday, i)).filter((d) => CLOSED.indexOf(d) < 0), last = open[open.length - 1];
    open.forEach((day) => {
      const di = at(days, day);
      STUDENTS.forEach((st, i) => {
        if (rnd() > st[3]) return;   // not there that day
        const num = i + 1;
        // how likely a problem of a skill goes right the first time, today
        const sure = (skill) => {
          const lesson = LESSONS.filter((l) => l.skill === skill && l.nums.indexOf(num) >= 0 && l.day < day).reduce((s, l) => s + l.lift, 0);
          return Math.max(0.08, Math.min(0.96, st[1] + st[2] * (practiced[i][skill] || 0) - (st[4] === skill ? 0.28 : 0) - (HARDER[skill] || 0) + lesson));
        };
        if (day === last) {
          ASKED[w].forEach(([skill, n]) => { for (let q = 0; q < n; q++) checkins.push([di, num, used.indexOf(skill), rnd() < sure(skill) ? 1 : 0]); });
          return;
        }
        const skills = TAUGHT[w], n = 2 + Math.floor(rnd() * 2);
        for (let k = 0; k < n; k++) {
          const skill = skills[Math.min(skills.length - 1, Math.floor(rnd() * skills.length))], list = bank[skill];
          const turn = next[i][skill] = (next[i][skill] === undefined ? Math.floor(rnd() * list.length) : next[i][skill] + 1);
          const pi = probAt(list[turn % list.length], skill), p = sure(skill);
          if (rnd() < p) work.push([di, num, pi, 1, rnd() < 0.03 ? 4 : 0, 0]);
          else {
            const own = slipsOf[skill].indexOf(st[5]) >= 0 && rnd() < 0.6 ? st[5] : slipsOf[skill][Math.floor(rnd() * slipsOf[skill].length)];
            const misses = 1 + Math.floor(rnd() * 2), r = rnd();
            // fixed alone, with a hint or an example, after the full solution, or left unfinished
            const how = r < 0.25 + p * 0.5 ? 1 : r < 0.84 ? 2 : r < 0.90 ? 3 : -1, slips = [];
            for (let m = 0; m < misses; m++) slips.push(at(mistakes, m === 0 || rnd() < 0.6 ? own : slipsOf[skill][Math.floor(rnd() * slipsOf[skill].length)]));
            work.push([di, num, pi, how < 0 ? misses : misses + 1, how, how === 1 ? 0 : how === 2 ? 1 + Math.floor(rnd() * 3) : how === 3 ? 5 : Math.floor(rnd() * 2)].concat(slips));
          }
          practiced[i][skill] = (practiced[i][skill] || 0) + 1;
        }
      });
    });
  });
  const today = days[days.length - 1];
  return {
    packed: { today, unit: 'linear-equations', days, students: STUDENTS.map((s, i) => [i + 1, s[0]]), skills: used, problems, mistakes, work, checkins },
    map, actions: LESSONS.map((l) => ({ what: l.what, skill: l.skill, nums: l.nums, day: l.day }))
  };
}

module.exports = { build, skillMap };

if (require.main === module) {
  // a look at the class from the command line: node scripts/sample-class.js
  const TP = require(path.join(ROOT, 'src', 'teacher-progress.js')), TREE = require(path.join(ROOT, 'src', 'tree-config.js'));
  const b = build(), rec = TP.unpack(b.packed), H = TREE.handoff || TREE.progress.handoff;
  const m = TP.model(rec, b.map, { rules: { stuck: TREE.progress.stuck, sameMistake: H.sameMistake, answerGuessing: H.answerGuessing } });
  console.log(rec.rows.length + ' rows, ' + rec.checkins.length + ' check-in questions, ' + Math.round(JSON.stringify(b.packed).length / 1024) + ' KB; refused: "' + TP.check(rec, b.map) + '"');
  const P = TP.plan(m);
  console.log('class skill', P.skill, P.why, JSON.stringify(P.counts));
  P.groups.forEach((g) => console.log(g.id, g.size, g.sets.map((s) => s.skill + ': ' + s.students.map((x) => rec.students[x.num - 1].name + ' (' + x.why + ')').join(', ')).join(' | '), JSON.stringify(g.top)));
  P.days.forEach((d) => console.log(d.day, d.date, JSON.stringify(d.warm), JSON.stringify(d.main)));
  console.log('next', JSON.stringify(P.next.map((x) => x.skill)));
  const u = process.argv[2] || undefined, G = TP.grid(m, u, 'need');
  console.log(G.skills.join(' '));
  G.rows.forEach((r) => console.log(String(r.num).padStart(2), r.name.padEnd(7), r.cells.map((c) => c.state.padEnd(8)).join(' '), r.need, r.got));
  const Gf = TP.grid(m, 'foundations', 'num'); const keep = Gf.skills.map((s, i) => i).filter((i) => Gf.rows.some((r) => r.cells[i].state !== 'none'));
  console.log('\n' + keep.map((i) => Gf.skills[i]).join(' '));
  Gf.rows.forEach((r) => console.log(String(r.num).padStart(2), r.name.padEnd(7), keep.map((i) => r.cells[i].state.padEnd(8)).join(' ')));
  b.actions.forEach((a) => { const c = TP.compare(m, a); console.log(a.skill, a.nums.join(), a.day, c.verdict, c.before.right + '/' + c.before.of, c.after.right + '/' + c.after.of, c.more); });
  const all = TP.weeks(m); console.log('class check-ins', all.map((w) => Math.round(100 * w.checkin.right / (w.checkin.of || 1))).join(' '), TP.trend(m, all).way, 'skills got', all.map((w) => w.got).join(' '));
  m.students.forEach((s) => { const x = TP.student(m, s.num); console.log(s.name.padEnd(7), x.weeks.map((w) => w.checkin.of ? w.checkin.right : '-').join(' '), x.trend.way, x.change ? 'CHANGE' : '', x.next.map((n) => n.skill + ':' + n.why).join(' '), x.mistakes.map((q) => q.id + ' ' + q.n).join(', '), x.flags.map((f) => f.flag + '@' + f.skill).join(' ')); });
}
