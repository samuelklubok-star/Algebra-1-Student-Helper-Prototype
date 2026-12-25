'use strict';
// Teacher links (build step 5): writes docs/teacher-links.md, the list of every link a teacher can share: one per NYS
// Algebra I standard and one per skill, each with the problems it opens (src/links.js resolve(), the same rule the
// page runs), and how to send your own typed problems (p=) or make a link on the teacher page. Ideas step 5: one per
// unit (?unit=, class pacing), with the words also accepted (links.unitAliases in src/steps-config.js). Run it after editing data/skills.json, src/problems.js, the pool or src/links.js: npm test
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
const STR = require('../src/strings.js');
const regionName = require('./region-names.js');   // (a teacher's list: with the grade band)
const FIND = require('../src/find.js');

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
  lines.push('- `p=<problem>`: your own problem, typed as you would write it on the board. Repeat `p=` once for each problem');
  lines.push('  (`?p=Solve%203x%20%2B%205%20%3D%2020&p=Factor%20x%5E2%20-%209`), up to ' + config.maxTyped + ', each at most ' + config.maxTypedChars + ' characters, in the order of');
  lines.push('  the link. Each problem is written with `encodeURIComponent` (a `+` is `%2B`; a `+` typed by hand stays a plus, never a');
  lines.push('  space). The page reads each one as "My own problem" does; one it can\'t read is left out, and one line tells the');
  lines.push('  student how many were left out. A meaning question goes by its id (`set=`): typed into a link, its answer would');
  lines.push('  be in the address. Your problems count as "custom" in class totals, like a problem a student types.');
  lines.push('- `find=<id>`: "Find the mistake" on that skill: the page opens on a student\'s work with a slip in it, also when the skill');
  lines.push('  is still locked for the student (up to ' + config.maxSkills + ' skills: the first opens, the others lead the list). The last column of "By');
  lines.push('  skill" says which skills have one. A round never counts toward finishing a skill.');
  lines.push('');
  lines.push('The easiest way to make any of these is on the teacher page (`/teacher`), under **Links for students**: **Make a link to');
  lines.push('one skill**, or **Make a link to a standard, a worksheet or a unit**: pick a standard, paste problem ids or links, or');
  lines.push('type a worksheet one problem per line (it says which lines the checker can\'t read before you share the link), add');
  lines.push('your class code if you have one, and copy the link.');
  lines.push('');
  lines.push('For example `/?standard=A.REI.3`, or `/?class=K7M2QX&skill=lin-distribute` with a class code. The set shows on');
  lines.push('Practice as "From your teacher" and the first problem opens on the sheet. When a link has more than one of these,');
  lines.push('the first in the order `set`, `p`, `skill`, `standard`, `find` is used. A link the page cannot use opens the page as usual');
  lines.push('with one line saying so.');
  lines.push('');
  // class pacing (ideas step 5): ?unit=
  lines.push('**Class pacing.** Add `unit=<unit>` to any of these, or use it alone (`/?unit=quadratics`, or');
  lines.push('`/?class=K7M2QX&unit=quadratics` with a class code). Each student\'s "Next on your path", today\'s quest and');
  lines.push('"Today\'s session" then pick skills of that unit. When the unit\'s skills need others first, they pick the skills under');
  lines.push('them, nearest first; when nothing is left in the unit, the usual path, with one line saying why. The skill tree tab');
  lines.push('opens on the unit when the student has a skill there to practice now, and the other units say "Your class is on …"');
  lines.push('but stay open: nothing is locked. With `set`, `p`, `skill` or `standard` too, the link\'s problems are the Practice');
  lines.push('list and the unit steers the path. A unit the page does not know shows one line, and the page works as usual.');
  lines.push('Nothing about it is stored. Only students who open a link with `unit=` follow the unit: one who joins with the class');
  lines.push('code alone does not, so share the link with the unit in place of the plain join link. "Make a link to a standard, a');
  lines.push('worksheet or a unit" has a "Unit" picker for it, and the choice "A unit only" for a link that sets nothing else.');
  lines.push('');
  // sound=off (step Q10)
  lines.push('**Sound off.** The app\'s soft sounds start off, and a student can turn them on under "Display". Add `sound=off` to any of');
  lines.push('these, or to the join link (`/?class=K7M2QX&sound=off`), and they stay off for everyone who opens it: "Display" says so.');
  lines.push('"Make a link to a standard, a worksheet or a unit" has a "Keep sound off" box for it. "Read aloud" is a student\'s own');
  lines.push('press on a button and is not changed.');
  lines.push('');
  // the core page (the Simplify review's version 1, merged with main): the same keys and src/links.js, its own landing
  const core = config.core || {};
  lines.push('## On the core page (version 1)');
  lines.push('');
  lines.push('The student page with core mode on (`dist/standalone.html`; `dist/full.html` is the full page, which works as above)');
  lines.push('reads the same keys with the same `src/links.js`, and lands as version 1 did: a set line ("Problem 2 of 5 from your');
  lines.push('teacher"), "All problems" with each problem\'s status, Next walking the set and an end screen with the card for the teacher,');
  lines.push('in place of the "From your teacher" topic. Where the two pages read a link differently:');
  lines.push('');
  lines.push('- **Where the link is.** The full page reads the query only. The core page reads the query, or the part after `#` when the');
  lines.push('  query holds none of the keys (a host that passes only the hash), never a mix; a link that arrives after `#` later is');
  lines.push('  offered as a new set, and the student\'s lines are kept.');
  lines.push('- **Several kinds in one link.** The full page uses the first of `set`, `p`, `skill`, `standard`. The core page numbers');
  lines.push('  `set=` (which may repeat) and `p=` together in the order their keys appear, up to ' + core.maxSet + ' problems; `skill=` with a set names');
  lines.push('  the set\'s skill. With no set and no `p=`, one `skill=` is that skill\'s whole list in the page\'s own order (easiest');
  lines.push('  first, plain before a story), and several skills or a `standard=` open their problems as a set.');
  lines.push('- **A problem it can\'t use.** The full page leaves it out and says how many; the core page keeps its place as "do this one');
  lines.push('  on paper", so the teacher\'s numbering never moves. The full page opens the same typed problem once; the core page');
  lines.push('  keeps each place.');
  lines.push('- **Your own problems (`p=`).** The core page takes at most ' + core.maxTyped + ', each at most ' + core.maxTypedChars + ' characters, keeps your words as');
  lines.push('  typed (the full page adds "Solve" or "Simplify" in front of a problem with no verb), and also refuses a sentence, a');
  lines.push('  name or markup (only math and the words of a problem ride in a link) and a classification question (by its id only).');
  lines.push('- **Keys only the core page reads.** `from=<n>` (start at problem n, at most ' + core.fromMax + '), `example=1` (a worked example of the set\'s');
  lines.push('  skill first, checked against every problem of the set), `text=large` or `text=xl` (large text for the visit), and');
  lines.push('  `lang=` after `#` too. `class=` works on both pages; `unit=` only on the full page (`dist/full.html`): the core page');
  lines.push('  has no path for a unit to steer, so it opens as usual and the teacher view\'s copied links leave `unit=` out.');
  lines.push('- **The teacher view.** On the core page a link with `set`, `skill`, `standard` or `p` never turns the teacher view on,');
  lines.push('  even with `teacher=1`; on the full page `&teacher=1` turns it on, as the printables need.');
  lines.push('');
  lines.push('## By unit');
  lines.push('');
  lines.push('| Unit | Link | Also accepted | Skills |');
  lines.push('| --- | --- | --- | --- |');
  const aliases = config.unitAliases || {};
  units.forEach((u) => {
    const also = Object.keys(aliases).filter((a) => aliases[a] === u).map((a) => '`' + a + '`');
    lines.push('| ' + regionName(u) + ' | `?unit=' + u + '` | ' + (also.length ? also.join(', ') : '') + ' | ' + skills.filter((s) => s.unit === u).length + ' |');
  });
  lines.push('');
  lines.push('Capitals, spaces and other marks do not matter, so each name in the first column works too (`?unit=Linear%20Equations`');
  lines.push('is `linear-equations`, `?unit=Lines%20and%20graphs` is `linear-functions`).');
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
    lines.push('| Skill | Link | Problems | Find the mistake |');
    lines.push('| --- | --- | --- | --- |');
    skills.filter((s) => s.unit === u).forEach((s) => {
      const r = L.resolve({ kind: 'skill', values: [s.id] }, data, config);
      lines.push('| ' + s.name.replace(/\|/g, '\\|') + ' | `?skill=' + s.id + '` | ' + r.ids.length + ' | ' + (FIND.has(s.id, { es: STR.es.mistakes || null }) ? '`?find=' + s.id + '`' : '') + ' |');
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
