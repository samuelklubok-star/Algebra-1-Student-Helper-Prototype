/*
 * Writes docs/skill-map-review.md from data/skills.json: a table a teacher can mark up.
 * Skills with an unconfirmed standard code (codeCheck) or a review note come first. A question for the
 * teacher whose note has a "Default:" sentence is listed with that default, which the map follows until a
 * teacher changes it. The first table is the short student names (step Q16): region by region, the long name, the short
 * one and the Spanish short one (data/skills-es.json). The last section lists every practice problem in src/problems.js with its skills.
 * Also writes docs/skill-map-engine-notes.md from data/skill-engine-notes.json (for developers).
 * scripts/check-skills.js calls build() to make sure both files are up to date.
 * Usage: node scripts/skill-map-review.js
 */
const fs = require('fs');
const path = require('path');
const D = require('../src/problems.js');

const ROOT = path.join(__dirname, '..');
const REVIEW_FILE = path.join(ROOT, 'docs', 'skill-map-review.md');
const NOTES_DOC = path.join(ROOT, 'docs', 'skill-map-engine-notes.md');
// Units in teaching order: linear functions come before systems, which build on them.
const UNITS = [
  ['foundations', 'Foundations (grades 6-8)'], ['number', 'Number and quantity'], ['expressions', 'Expressions and polynomials'],
  ['linear-equations', 'Linear equations and inequalities'], ['functions', 'Functions'], ['linear-functions', 'Linear functions'],
  ['systems', 'Systems'], ['exponential', 'Exponential functions'], ['sequences', 'Sequences'], ['quadratics', 'Quadratics'],
  ['statistics', 'Statistics']
];
// Within the flagged skills, put explicit questions for the teacher (and out-of-scope skills) first.
const DECISION = /\bteacher\b|\bdecide\b|\bconfirm\b|\bpick\b|\bchoose\b|not in ny algebra i|algebra ii scope|enrichment|may drop/i;
const DEFAULT = /\bDefault:/;
const ENRICHMENT = /\[enrichment\]$/;

const esc = (t) => String(t).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const bold = (t) => t.replace(/\bDefault:/g, '**Default:**');

// build(skills, notes, es) returns { review, engineNotes, summary }: the two markdown files and a one-line count.
// es: data/skills-es.json ({ skillId: { name, shortName, studentDescription } }).
function build(skills, notes, es) {
  es = es || {};
  const unitName = Object.fromEntries(UNITS);
  const unitRank = Object.fromEntries(UNITS.map(([u], i) => [u, i]));
  const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
  const sorted = skills.slice().sort((a, b) => unitRank[a.unit] - unitRank[b.unit] || a.order - b.order);
  const flagged = sorted.filter((s) => s.codeCheck || s.reviewNotes.trim());
  const rest = sorted.filter((s) => !(s.codeCheck || s.reviewNotes.trim()));
  const decisions = flagged.filter((s) => s.codeCheck || DECISION.test(s.reviewNotes));
  const toCheck = flagged.filter((s) => !decisions.includes(s));
  const decided = decisions.filter((s) => !s.codeCheck && DEFAULT.test(s.reviewNotes));
  const open = decisions.filter((s) => !decided.includes(s));

  const prereqs = (s) => s.prerequisites.map((p) => (byId[p] ? byId[p].name : p)).join('; ') || '—';
  const standards = (s) => (s.standards.join(', ') || '—') + (s.codeCheck ? ' **(check code)**' : '');
  const name = (s) => `${esc(s.name)}<br><sub>\`${s.id}\`</sub>`;
  const mistakes = (s) => [
    s.commonMistakes.length ? 'Common: ' + s.commonMistakes.map((id) => D.mistakeById(id).label).join('; ') : '',
    s.proposedMistakes.length ? 'Planned: ' + s.proposedMistakes.map((m) => m.label).join('; ') : '',
    'Checker: ' + s.engineSupport
  ].filter(Boolean).join('<br>');

  const HEAD = '| Unit | Skill | Student description | Prerequisites | Standards | Mistakes and checker | OK / change |\n| --- | --- | --- | --- | --- | --- | --- |\n';
  const HEAD_FLAGGED = '| Unit | Skill | Student description | Prerequisites | Standards | Mistakes and checker | Why it needs a look | OK / change |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
  const row = (s) => `| ${unitName[s.unit]} | ${name(s)} | ${esc(s.studentDescription)} | ${esc(prereqs(s))} | ${esc(standards(s))} | ${esc(mistakes(s))} |  |\n`;
  const rowFlagged = (s) => {
    const why = [s.codeCheck ? 'Standard code not confirmed against the official NYSED document.' : '', s.reviewNotes.trim()].filter(Boolean).join(' ');
    return `| ${unitName[s.unit]} | ${name(s)} | ${esc(s.studentDescription)} | ${esc(prereqs(s))} | ${esc(standards(s))} | ${esc(mistakes(s))} | ${bold(esc(why))} |  |\n`;
  };

  const enrichment = skills.filter((s) => ENRICHMENT.test(s.name)).length;
  const foundations = skills.filter((s) => s.unit === 'foundations').length;
  const counts = UNITS.map(([u, label]) => `${label} ${skills.filter((s) => s.unit === u).length}`).join(' · ');
  let md = '# Skill map review\n\n';
  md += `Generated from \`data/skills.json\` and \`src/problems.js\` by \`node scripts/skill-map-review.js\`. ${skills.length} skills: ${foundations} grade 6-8 foundations, ${skills.length - foundations - enrichment} Algebra I and ${enrichment} enrichment (marked [enrichment], outside NY Algebra I). The brief allows up to 120 skills in the Algebra I units, and these ${skills.length - foundations} fill that cap. By unit, in teaching order: ${counts}.\n\n`;
  md += 'How to review: for each row, write **OK** or what to change in the last column. Check that the skill is one thing a student can learn in 10-15 minutes, that the student description is clear for a struggling student, that the prerequisites are what a student needs right before it, that the standard code is right, and that the common and planned mistakes are the ones students really make. "Checker" says how well the math checker handles the skill today: checkable (every step and the finished answer), partial (some forms or only the answer), or not-yet. Mark up a copy (or comment on the pull request); running the script again overwrites this file.\n\n';
  // The short student names, first: what a student reads on every card (step Q16)
  md += `## Short student names (${skills.length}), not yet read by a teacher\n\n`;
  md += 'Students read the short name on the skill tree\'s cards, in "Today\'s session", "Today\'s quest" and "Next on your path", and in every other sentence that names a skill. The long name stays under it when a student opens the skill, and everything a teacher reads keeps the long name.\n\n';
  md += '**These names are drafts. No teacher has read them yet.** Two things to look for: would a student know from the short name what they will be doing, and could they mix it up with another name in the same table? Write **OK** or a better name in the last column. To change one, edit `shortName` in `data/skills.json` (English) or `data/skills-es.json` (Spanish). `node scripts/check-skills.js` says when a name is too long or too close to another one.\n\n';
  UNITS.forEach(([u, label]) => {
    const list = sorted.filter((s) => s.unit === u);
    if (!list.length) return;
    md += `### ${label} (${list.length})\n\n| Short name (students) | Short name in Spanish | Long name (teachers) | OK / change |\n| --- | --- | --- | --- |\n`;
    md += list.map((s) => `| **${esc(s.shortName || '')}** | ${esc((es[s.id] || {}).shortName || '')} | ${esc(s.name)}<br><sub>\`${s.id}\`</sub> |  |\n`).join('') + '\n';
  });
  const unconfirmed = skills.filter((s) => s.codeCheck).length;
  md += `## Needs a look first (${flagged.length})\n\nThese have a note from the person who drafted the map${unconfirmed ? `, or a standard code that couldn't be confirmed against the official NYSED document (**check code**, ${unconfirmed} skills)` : ''}. ${unconfirmed ? '' : 'Every standard code in the map was found in the official NYSED Next Generation Mathematics Learning Standards (2017), so none is marked **check code**; whether each code is the best fit for its skill is still worth a look.'}\n\n`;
  md += `### Decisions for you (${open.length})\n\nUnconfirmed codes and questions addressed to the teacher that have no default yet.\n\n`;
  md += open.length ? HEAD_FLAGGED + open.map(rowFlagged).join('') : 'None.\n';
  md += `\n### Decisions with a default (${decided.length})\n\nOut-of-scope skills and questions addressed to the teacher. Each note ends with the **Default** the map and the app follow until a teacher changes it; write your choice in the last column.\n\n`;
  md += decided.length ? HEAD_FLAGGED + decided.map(rowFlagged).join('') : 'None.\n';
  md += `\n### Notes to check (${toCheck.length})\n\nWhat a skill includes or leaves out, merges and splits, and code choices worth a glance.\n\n`;
  md += toCheck.length ? HEAD_FLAGGED + toCheck.map(rowFlagged).join('') : 'None.\n';
  md += `\n## All other skills (${rest.length})\n\n`;
  md += rest.length ? HEAD + rest.map(row).join('') : 'None.\n';

  // Practice problems and the skills they are tagged with (src/problems.js), then coverage.
  const problemName = (p) => (p.story ? `${esc(p.title)} (word problem)` : esc(p.text));
  const skillName = (id) => (byId[id] ? `${esc(byId[id].name)} <sub>\`${id}\`</sub>` : `\`${id}\``);
  md += `\n## Practice problems and their skills (${D.problems.length})\n\n`;
  md += 'Each practice problem is tagged with the skill it exists to practice (main skill), then any other skills its correct solution uses that aren\'t already prerequisites of the main skill. Check that the main skill is right and nothing important is missing.\n\n';
  md += '| Problem | Main skill | Other skills | OK / change |\n| --- | --- | --- | --- |\n';
  md += D.problems.map((p) => `| ${problemName(p)}<br><sub>\`${p.id}\`</sub> | ${skillName((p.skills || [])[0])} | ${(p.skills || []).slice(1).map(skillName).join('<br>') || '—'} |  |\n`).join('');
  const practiced = new Set(D.problems.flatMap((p) => p.skills || []));
  const uncovered = sorted.filter((s) => s.engineSupport === 'checkable' && !practiced.has(s.id));
  md += `\n### Skills the checker handles that have no practice problem yet (${uncovered.length})\n\n`;
  md += uncovered.length ? uncovered.map((s) => `- ${unitName[s.unit]}: ${esc(s.name)} (\`${s.id}\`)`).join('\n') + '\n' : 'None: every skill the checker can handle step by step has at least one practice problem.\n';

  // Developer notes: how the engine handles each skill today, from data/skill-engine-notes.json ({ skillId: notes }).
  const withNotes = sorted.filter((s) => notes[s.id]);
  let dev = '# Skill map: engine notes\n\n';
  dev += `Generated from \`data/skill-engine-notes.json\` by \`node scripts/skill-map-review.js\`. For developers, not for the teacher review.\n\n`;
  dev += 'What `src/engine.js` does with each skill today, found by running the engine. Use these when building problems for a skill or deciding what to improve in the engine. `engineSupport` in `data/skills.json` is the short version: checkable (every step and the finished state), partial (some forms, the final answer only, or the finished state misjudged), or not-yet.\n\n';
  dev += '| Unit | Skill | Engine support | Notes |\n| --- | --- | --- | --- |\n';
  dev += withNotes.map((s) => `| ${unitName[s.unit]} | ${name(s)} | ${s.engineSupport} | ${esc(notes[s.id])} |\n`).join('');

  const summary = `${open.length} open decisions, ${decided.length} with a default, ${toCheck.length} notes, ${rest.length} others, ${D.problems.length} problems, ${uncovered.length} checkable skills without a problem; engine notes for ${withNotes.length} skills`;
  return { review: md, engineNotes: dev, summary };
}

function readInputs() {
  const skills = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'skills.json'), 'utf8'));
  const notesFile = path.join(ROOT, 'data', 'skill-engine-notes.json');
  const notes = fs.existsSync(notesFile) ? JSON.parse(fs.readFileSync(notesFile, 'utf8')) : {};
  const esFile = path.join(ROOT, 'data', 'skills-es.json');
  const es = fs.existsSync(esFile) ? JSON.parse(fs.readFileSync(esFile, 'utf8')) : {};
  return { skills, notes, es };
}

if (require.main === module) {
  const { skills, notes, es } = readInputs();
  const out = build(skills, notes, es);
  fs.writeFileSync(REVIEW_FILE, out.review);
  fs.writeFileSync(NOTES_DOC, out.engineNotes);
  console.log(`wrote docs/skill-map-review.md and docs/skill-map-engine-notes.md (${out.summary})`);
}

module.exports = { build, readInputs, REVIEW_FILE, NOTES_DOC, ENRICHMENT, DECISION, DEFAULT };
