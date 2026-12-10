'use strict';
// Teacher links (build step 5): writes docs/teacher-links.md, the list of every link a teacher can share: one per NYS
// Algebra I standard and one per skill, each with the problems it opens (src/links.js resolve(), the same rule the
// page runs). Run it after editing data/skills.json, src/problems.js, the pool or src/links.js: npm test
// (test/links.js) fails while the file is out of date.
//   node scripts/teacher-links.js            write the file
//   node scripts/teacher-links.js --print    print it
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const L = require('../src/links.js');
const D = require('../src/problems.js');
const CFG = require('../src/steps-config.js');
const SK = require('../data/skills.json');
const NYS = require('../data/nys-algebra1-standards.json');

function build() {
  const skills = Array.isArray(SK) ? SK : SK.skills;
  const config = CFG.links;
  const data = { problems: D.problems, skills, config };
  const units = [];
  skills.forEach((s) => { if (units.indexOf(s.unit) < 0) units.push(s.unit); });
  const lines = [];
  lines.push('# Teacher links');
  lines.push('');
  lines.push('<!-- Written by scripts/teacher-links.js from data/skills.json, src/problems.js and src/links.js. Do not edit by hand. -->');
  lines.push('');
  lines.push('A teacher link opens the student page on a short set of problems: no account, no class list, nothing stored.');
  lines.push('Add one of these to the page\'s address (after `?`, or after `&` when the address already has a `?`):');
  lines.push('');
  lines.push('- `skill=<id>`: the problems of one skill, up to ' + config.maxProblems + ' (up to ' + config.maxSkills + ' skills, joined by commas).');
  lines.push('- `standard=<code>`: the problems of the skills tagged with that NYS Algebra I standard, up to ' + config.maxProblems + ' (`A.REI.3` and `AI-A.REI.3` both work).');
  lines.push('- `set=<id>,<id>,...`: these problems in this order, up to ' + config.maxSet + '. In the teacher view, "Copy a link to this problem" gives one problem\'s link.');
  lines.push('');
  lines.push('For example `/?standard=A.REI.3`, or `/?class=K7QM-2P&skill=lin-distribute` with a class code. The set shows on');
  lines.push('Practice as "From your teacher" and the first problem opens on the sheet. A link the page cannot use opens the');
  lines.push('page as usual with one line saying so.');
  lines.push('');
  lines.push('## By standard');
  lines.push('');
  lines.push('| Standard | What it covers | Link | Skills | Problems |');
  lines.push('| --- | --- | --- | --- | --- |');
  const stds = (NYS.standards || []).filter((s) => s && s.code);
  let none = [];
  stds.forEach((st) => {
    const key = L.standardKey(st.code);
    const r = L.resolve({ kind: 'standard', values: [key] }, data, config);
    if (!r.ids.length) { none.push(key); return; }
    lines.push('| ' + key + ' | ' + String(st.title || '').replace(/\|/g, '\\|') + ' | `?standard=' + key.replace(/^AI-/, '') + '` | ' + r.skills.length + ' | ' + r.ids.length + ' |');
  });
  if (none.length) { lines.push(''); lines.push('No skill tagged yet, so no link: ' + none.join(', ') + '.'); }
  lines.push('');
  lines.push('## By skill');
  units.forEach((u) => {
    lines.push('');
    lines.push('### ' + u);
    lines.push('');
    lines.push('| Skill | Link | Problems |');
    lines.push('| --- | --- | --- |');
    skills.filter((s) => s.unit === u).forEach((s) => {
      const r = L.resolve({ kind: 'skill', values: [s.id] }, data, config);
      lines.push('| ' + s.name.replace(/\|/g, '\\|') + ' | `?skill=' + s.id + '` | ' + r.ids.length + ' |');
    });
  });
  lines.push('');
  return lines.join('\n');
}

module.exports = { build, file: path.join(ROOT, 'docs', 'teacher-links.md') };
if (require.main === module) {
  const md = build();
  if (process.argv.includes('--print')) process.stdout.write(md);
  else { fs.writeFileSync(module.exports.file, md); console.log('wrote docs/teacher-links.md'); }
}
