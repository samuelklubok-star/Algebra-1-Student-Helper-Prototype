/*
 * Real-work test set: compares the engine with a teacher's marking of anonymized student work.
 * Reads test/real/work/*.json (format in test/real/README.md) and writes test/real/REPORT.md.
 * Usage: node test/real/run.js
 *
 * Disagreements are findings, not failures: the run only fails when a file is missing,
 * unreadable, or not in the format (for example, it has a field the format doesn't allow).
 */
const fs = require('fs');
const path = require('path');
const S = require('../../src/engine.js');
const D = require('../../src/problems.js');

const WORK_DIR = path.join(__dirname, 'work');
const REPORT = path.join(__dirname, 'REPORT.md');
const TOP_KEYS = ['format', 'made_up', 'problem', 'lines', 'teacher'];
const TEACHER_KEYS = ['first_wrong_line', 'mistake', 'note'];
const MISTAKE_IDS = D.mistakes.map((m) => m.id);

// Returns a list of problems with one entry; an empty list means the entry is valid.
function validate(entry) {
  const errs = [];
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return ['the file must hold one JSON object'];
  Object.keys(entry).forEach((k) => { if (!TOP_KEYS.includes(k)) errs.push(`field "${k}" is not part of the format`); });
  if (entry.format !== 1) errs.push('"format" must be 1');
  if (typeof entry.made_up !== 'boolean') errs.push('"made_up" must be true or false');
  if (typeof entry.problem !== 'string' || !entry.problem.trim()) errs.push('"problem" must be text');
  else if (!S.analyzeProblem(entry.problem).ok) errs.push('the engine can\'t read "problem": ' + S.analyzeProblem(entry.problem).message);
  if (!Array.isArray(entry.lines) || !entry.lines.length) errs.push('"lines" must be a list with at least one line');
  else if (entry.lines.some((l) => typeof l !== 'string' || !l.trim())) errs.push('every item in "lines" must be non-empty text');
  const t = entry.teacher;
  if (!t || typeof t !== 'object' || Array.isArray(t)) { errs.push('"teacher" must be an object'); return errs; }
  Object.keys(t).forEach((k) => { if (!TEACHER_KEYS.includes(k)) errs.push(`field "teacher.${k}" is not part of the format`); });
  const n = Array.isArray(entry.lines) ? entry.lines.length : 0;
  const fw = t.first_wrong_line;
  if (fw !== null && !(Number.isInteger(fw) && fw >= 1 && fw <= n)) errs.push(`"teacher.first_wrong_line" must be null or a line number from 1 to ${n}`);
  if (t.mistake != null && !MISTAKE_IDS.includes(t.mistake)) errs.push(`"teacher.mistake" "${t.mistake}" is not in the mistake catalog`);
  if (fw === null && t.mistake != null) errs.push('"teacher.mistake" must be null when "first_wrong_line" is null');
  if (t.note != null && typeof t.note !== 'string') errs.push('"teacher.note" must be text');
  return errs;
}

// What the engine says about one entry, in the same terms as the teacher's marking.
function compare(entry) {
  const r = S.check(entry.problem, entry.lines);
  const t = entry.teacher;
  const engineLine = r.firstWrong >= 0 ? r.firstWrong + 1 : null;
  const unreadable = r.firstUnreadable >= 0 && r.firstWrong < 0 ? r.firstUnreadable + 1 : null;
  const engineMistake = r.firstWrong >= 0 ? D.pickMistake(r) : null;
  const lineAgrees = unreadable === null && engineLine === t.first_wrong_line;
  const mistakeChecked = lineAgrees && t.mistake != null;
  const mistakeAgrees = mistakeChecked && engineMistake === t.mistake;
  let why = '';
  if (unreadable !== null) why = `engine couldn't read line ${unreadable}: ${r.lines[unreadable - 1].message}`;
  else if (!lineAgrees) why = 'different first wrong line';
  else if (mistakeChecked && !mistakeAgrees) why = 'same line, different mistake type';
  return { engineLine, unreadable, engineMistake, lineAgrees, mistakeChecked, mistakeAgrees, why, state: r.state };
}

function loadAll(dir) {
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
  return files.map((file) => {
    let entry = null, errs;
    try { entry = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')); errs = validate(entry); } catch (e) { errs = ['not valid JSON: ' + e.message]; }
    return { file, entry, errs };
  });
}

function lineText(n) { return n === null ? 'none' : 'line ' + n; }
function mistakeText(id) { return id ? `${id} (${D.mistakeById(id).label})` : '—'; }

function main() {
  const loaded = loadAll(WORK_DIR);
  const bad = loaded.filter((x) => x.errs.length);
  const rows = loaded.filter((x) => !x.errs.length).map((x) => Object.assign(x, compare(x.entry)));
  const n = rows.length;
  const madeUp = rows.filter((x) => x.entry.made_up).length;
  const lineOk = rows.filter((x) => x.lineAgrees).length;
  const mChecked = rows.filter((x) => x.mistakeChecked).length;
  const mOk = rows.filter((x) => x.mistakeAgrees).length;
  const unread = rows.filter((x) => x.unreadable !== null).length;
  const disagreements = rows.filter((x) => x.why);
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 + '%' : 'n/a');

  const summary = [
    `Real-work entries: ${n} (${n - madeUp} real, ${madeUp} made-up examples)`,
    `  Same first wrong line as the teacher: ${lineOk}/${n} (${pct(lineOk, n)})`,
    `  Same mistake type, where the line matched and the teacher named one: ${mOk}/${mChecked} (${pct(mOk, mChecked)})`,
    `  Engine couldn't read a line: ${unread}/${n}`,
    `  Disagreements: ${disagreements.length}`
  ].join('\n');
  console.log(summary);
  disagreements.forEach((x) => console.log('DISAGREE', x.file, '->', x.why));
  bad.forEach((x) => console.log('INVALID', x.file, '->', x.errs.join('; ')));

  const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  let md = '# Real-work test report\n\n';
  md += 'How often the math engine agrees with a teacher\'s marking of anonymized student work. ';
  md += 'The format is in [README.md](README.md); entries are in [work/](work/). Generated by `node test/real/run.js` (part of `npm test`).\n\n';
  if (madeUp) md += `> **${madeUp} of ${n} entries are made-up examples**, not real student work. Replace them with real entries before reading anything into these numbers.\n\n`;
  md += '```\n' + summary + '\n```\n\n';
  md += '## Disagreements\n\n';
  if (!disagreements.length) md += 'None.\n';
  else {
    md += '| File | Problem | Student\'s lines | Teacher | Engine | What differs | Teacher\'s note |\n| --- | --- | --- | --- | --- | --- | --- |\n';
    for (const x of disagreements) {
      const lines = x.entry.lines.map((l, i) => `${i + 1}. ${l}`).join('<br>');
      const teacher = lineText(x.entry.teacher.first_wrong_line) + (x.entry.teacher.mistake ? ', ' + x.entry.teacher.mistake : '');
      const engine = x.unreadable !== null ? `can't read line ${x.unreadable}` : lineText(x.engineLine) + (x.engineMistake ? ', ' + x.engineMistake : '');
      md += `| ${x.file} | ${esc(x.entry.problem)} | ${esc(lines)} | ${esc(teacher)} | ${esc(engine)} | ${esc(x.why)} | ${esc(x.entry.teacher.note || '')} |\n`;
    }
  }
  md += '\n## All entries\n\n| File | Made up | Problem | Teacher: first wrong line | Engine: first wrong line | Teacher: mistake | Engine: mistake | Agrees |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
  for (const x of rows) {
    const eng = x.unreadable !== null ? `can't read line ${x.unreadable}` : lineText(x.engineLine);
    const agrees = !x.why ? 'yes' : 'no';
    md += `| ${x.file} | ${x.entry.made_up ? 'yes' : 'no'} | ${esc(x.entry.problem)} | ${lineText(x.entry.teacher.first_wrong_line)} | ${eng} | ${esc(mistakeText(x.entry.teacher.mistake))} | ${esc(mistakeText(x.engineMistake))} | ${agrees} |\n`;
  }
  if (bad.length) {
    md += '\n## Files not in the format (left out above)\n\n| File | Problems |\n| --- | --- |\n';
    for (const x of bad) md += `| ${x.file} | ${esc(x.errs.join('; '))} |\n`;
  }
  fs.writeFileSync(REPORT, md);

  if (!loaded.length) console.log('INVALID no .json files in test/real/work/');
  process.exitCode = bad.length || !loaded.length ? 1 : 0;
}

if (require.main === module) main();
module.exports = { validate, compare, loadAll };
