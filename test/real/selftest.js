/* Checks that the real-work format checker accepts good entries and rejects bad ones. Usage: node test/real/selftest.js */
const { validate, compare } = require('./run.js');

const good = () => ({
  format: 1, made_up: true, problem: 'Solve 2x = 8', lines: ['x = 4'],
  teacher: { first_wrong_line: null, mistake: null, note: 'All correct.' }
});
const withChange = (fn) => { const e = good(); fn(e); return e; };

const cases = [
  { note: 'a valid entry', entry: good(), valid: true },
  { note: 'a valid entry without the optional note', entry: withChange((e) => { delete e.teacher.note; }), valid: true },
  { note: 'an extra top-level field (like a name)', entry: withChange((e) => { e.student_name = 'A'; }), valid: false },
  { note: 'an extra teacher field', entry: withChange((e) => { e.teacher.school = 'B'; }), valid: false },
  { note: 'wrong format number', entry: withChange((e) => { e.format = 2; }), valid: false },
  { note: 'made_up missing', entry: withChange((e) => { delete e.made_up; }), valid: false },
  { note: 'a problem the engine can\'t read', entry: withChange((e) => { e.problem = 'Solve x + y = 3'; }), valid: false },
  { note: 'an empty line', entry: withChange((e) => { e.lines = ['x = 4', '']; }), valid: false },
  { note: 'first wrong line past the end', entry: withChange((e) => { e.teacher.first_wrong_line = 2; }), valid: false },
  { note: 'first wrong line counted from 0', entry: withChange((e) => { e.teacher.first_wrong_line = 0; }), valid: false },
  { note: 'a mistake id not in the catalog', entry: withChange((e) => { e.teacher.first_wrong_line = 1; e.teacher.mistake = 'typo'; }), valid: false },
  { note: 'a mistake with no wrong line', entry: withChange((e) => { e.teacher.mistake = 'arithmetic'; }), valid: false },
  { note: 'not an object', entry: [], valid: false }
];

let pass = 0;
for (const c of cases) {
  const errs = validate(c.entry);
  const ok = (errs.length === 0) === c.valid;
  if (ok) pass++;
  else console.log('FAIL format check:', c.note, '->', errs.length ? errs.join('; ') : 'accepted');
}

// compare() reports the engine's view in the teacher's 1-based terms
const cmp = [
  { note: 'agrees: no wrong line', entry: good(), expect: { lineAgrees: true, engineLine: null } },
  { note: 'agrees: wrong line and mistake', entry: withChange((e) => { e.problem = 'Solve 2(x + 3) = 14'; e.lines = ['2x + 3 = 14']; e.teacher.first_wrong_line = 1; e.teacher.mistake = 'distribute-partial'; }), expect: { lineAgrees: true, mistakeAgrees: true, engineLine: 1 } },
  { note: 'disagrees: teacher marks a correct line', entry: withChange((e) => { e.teacher.first_wrong_line = 1; }), expect: { lineAgrees: false, engineLine: null } },
  { note: 'disagrees: engine can\'t read a line', entry: withChange((e) => { e.lines = ['x = 4)']; }), expect: { lineAgrees: false, unreadable: 1 } }
];
for (const c of cmp) {
  const got = compare(c.entry);
  const ok = Object.keys(c.expect).every((k) => got[k] === c.expect[k]);
  if (ok) pass++;
  else console.log('FAIL compare:', c.note, '->', JSON.stringify(got));
}

const total = cases.length + cmp.length;
console.log(`Real-work format checker: ${pass}/${total}`);
process.exitCode = pass === total ? 0 : 1;
