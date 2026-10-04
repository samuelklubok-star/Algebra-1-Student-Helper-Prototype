/*
 * Writes docs/skill-map-review.md from data/skills.json: a table a teacher can mark up.
 * Skills with an unconfirmed standard code (codeCheck) or a review note come first.
 * Usage: node scripts/skill-map-review.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const skills = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'skills.json'), 'utf8'));
const UNITS = [
  ['foundations', 'Foundations (grades 6-8)'], ['number', 'Number and quantity'], ['expressions', 'Expressions and polynomials'],
  ['linear-equations', 'Linear equations and inequalities'], ['systems', 'Systems'], ['functions', 'Functions'],
  ['linear-functions', 'Linear functions'], ['exponential', 'Exponential functions'], ['quadratics', 'Quadratics'],
  ['sequences', 'Sequences'], ['statistics', 'Statistics']
];
const unitName = Object.fromEntries(UNITS);
const unitRank = Object.fromEntries(UNITS.map(([u], i) => [u, i]));
const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
const sorted = skills.slice().sort((a, b) => unitRank[a.unit] - unitRank[b.unit] || a.order - b.order);
const flagged = sorted.filter((s) => s.codeCheck || s.reviewNotes.trim());
const rest = sorted.filter((s) => !(s.codeCheck || s.reviewNotes.trim()));
// Within the flagged skills, put explicit questions for the teacher (and out-of-scope skills) first.
const DECISION = /\bteacher\b|\bdecide\b|\bconfirm\b|not in ny algebra i|algebra ii scope|enrichment|may drop/i;
const decisions = flagged.filter((s) => s.codeCheck || DECISION.test(s.reviewNotes));
const toCheck = flagged.filter((s) => !decisions.includes(s));

const esc = (t) => String(t).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const prereqs = (s) => s.prerequisites.map((p) => (byId[p] ? byId[p].name : p)).join('; ') || '—';
const standards = (s) => (s.standards.join(', ') || '—') + (s.codeCheck ? ' **(check code)**' : '');
const name = (s) => `${esc(s.name)}<br><sub>\`${s.id}\`</sub>`;

const HEAD = '| Unit | Skill | Student description | Prerequisites | Standards | OK / change |\n| --- | --- | --- | --- | --- | --- |\n';
const HEAD_FLAGGED = '| Unit | Skill | Student description | Prerequisites | Standards | Why it needs a look | OK / change |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const row = (s) => `| ${unitName[s.unit]} | ${name(s)} | ${esc(s.studentDescription)} | ${esc(prereqs(s))} | ${esc(standards(s))} |  |\n`;
const rowFlagged = (s) => {
  const why = [s.codeCheck ? 'Standard code not confirmed against the official NYSED document.' : '', s.reviewNotes.trim()].filter(Boolean).join(' ');
  return `| ${unitName[s.unit]} | ${name(s)} | ${esc(s.studentDescription)} | ${esc(prereqs(s))} | ${esc(standards(s))} | ${esc(why)} |  |\n`;
};

const counts = UNITS.map(([u, label]) => `${label} ${skills.filter((s) => s.unit === u).length}`).join(' · ');
let md = '# Skill map review\n\n';
md += `Generated from \`data/skills.json\` by \`node scripts/skill-map-review.js\`. ${skills.length} skills: ${counts}.\n\n`;
md += 'How to review: for each row, write **OK** or what to change in the last column. Check that the skill is one thing a student can learn in 10-15 minutes, that the student description is clear for a struggling student, that the prerequisites are what a student needs right before it, and that the standard code is right. Mark up a copy (or comment on the pull request); running the script again overwrites this file.\n\n';
const unconfirmed = skills.filter((s) => s.codeCheck).length;
md += `## Needs a look first (${flagged.length})\n\nThese have a note from the person who drafted the map${unconfirmed ? `, or a standard code that couldn't be confirmed against the official NYSED document (**check code**, ${unconfirmed} skills)` : ''}. ${unconfirmed ? '' : 'Every standard code in the map was found in the official NYSED Next Generation Mathematics Learning Standards (2017), so none is marked **check code**; whether each code is the best fit for its skill is still worth a look.'}\n\n`;
md += `### Decisions for you (${decisions.length})\n\nOut-of-scope skills, unconfirmed codes, and questions addressed to the teacher.\n\n`;
md += decisions.length ? HEAD_FLAGGED + decisions.map(rowFlagged).join('') : 'None.\n';
md += `\n### Notes to check (${toCheck.length})\n\nWhat a skill includes or leaves out, merges and splits, and code choices worth a glance.\n\n`;
md += toCheck.length ? HEAD_FLAGGED + toCheck.map(rowFlagged).join('') : 'None.\n';
md += `\n## All other skills (${rest.length})\n\n`;
md += rest.length ? HEAD + rest.map(row).join('') : 'None.\n';
fs.writeFileSync(path.join(ROOT, 'docs', 'skill-map-review.md'), md);
console.log(`wrote docs/skill-map-review.md (${decisions.length} decisions, ${toCheck.length} notes, ${rest.length} others)`);

// Developer notes: how the engine handles each skill today, from data/skill-engine-notes.json ({ skillId: notes }).
const notesFile = path.join(ROOT, 'data', 'skill-engine-notes.json');
if (fs.existsSync(notesFile)) {
  const notes = JSON.parse(fs.readFileSync(notesFile, 'utf8'));
  const withNotes = sorted.filter((s) => notes[s.id]);
  let dev = '# Skill map: engine notes\n\n';
  dev += `Generated from \`data/skill-engine-notes.json\` by \`node scripts/skill-map-review.js\`. For developers, not for the teacher review.\n\n`;
  dev += 'What `src/engine.js` does with each skill today, found by running the engine. Use these when building problems for a skill or deciding what to improve in the engine. `engineSupport` in `data/skills.json` is the short version: checkable (every step and the finished state), partial (some forms, the final answer only, or the finished state misjudged), or not-yet.\n\n';
  dev += '| Unit | Skill | Engine support | Notes |\n| --- | --- | --- | --- |\n';
  dev += withNotes.map((s) => `| ${unitName[s.unit]} | ${name(s)} | ${s.engineSupport} | ${esc(notes[s.id])} |\n`).join('');
  fs.writeFileSync(path.join(ROOT, 'docs', 'skill-map-engine-notes.md'), dev);
  console.log(`wrote docs/skill-map-engine-notes.md (${withNotes.length} skills)`);
}
