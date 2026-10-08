/*
 * Checks data/skills.json. Exits with an error if a required field is missing or has the wrong type,
 * an id is repeated or doesn't start with its unit's prefix, a prerequisite doesn't exist,
 * the prerequisite graph has a cycle, or a commonMistakes id isn't in the catalog in src/problems.js.
 * Also checks the skill tags on the practice problems in src/problems.js: every problem lists 1 to 4
 * skill ids from the map, main skill first, and its main skill isn't marked "not-yet".
 * Usage: node scripts/check-skills.js [path/to/skills.json]
 */
const fs = require('fs');
const path = require('path');
const D = require('../src/problems.js');

const FILE = process.argv[2] || path.join(__dirname, '..', 'data', 'skills.json');
const PREFIX = {
  foundations: 'found-', number: 'num-', expressions: 'expr-', 'linear-equations': 'lin-', systems: 'sys-',
  functions: 'func-', 'linear-functions': 'linf-', exponential: 'exp-', quadratics: 'quad-', sequences: 'seq-', statistics: 'stat-'
};
const SUPPORT = ['checkable', 'partial', 'not-yet'];
const isStr = (v) => typeof v === 'string';
const isStrList = (v) => Array.isArray(v) && v.every(isStr);
const FIELDS = {
  id: (v) => isStr(v) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v),
  name: (v) => isStr(v) && v.trim() !== '',
  unit: (v) => Object.prototype.hasOwnProperty.call(PREFIX, v),
  order: (v) => Number.isInteger(v) && v >= 1,
  standards: isStrList,
  codeCheck: (v) => typeof v === 'boolean',
  studentDescription: (v) => isStr(v) && v.trim() !== '',
  prerequisites: isStrList,
  commonMistakes: isStrList,
  proposedMistakes: (v) => Array.isArray(v) && v.every((m) => m && isStr(m.id) && m.id !== '' && isStr(m.label) && m.label !== ''),
  engineSupport: (v) => SUPPORT.includes(v),
  reviewNotes: isStr
};

function check(skills) {
  const errors = [];
  if (!Array.isArray(skills)) return ['the file must hold a JSON array of skills'];
  const catalog = new Set(D.mistakes.map((m) => m.id));
  const byId = new Map();

  skills.forEach((s, i) => {
    const where = s && isStr(s.id) ? s.id : `skill #${i + 1}`;
    if (!s || typeof s !== 'object' || Array.isArray(s)) { errors.push(`${where}: not an object`); return; }
    for (const [field, ok] of Object.entries(FIELDS)) {
      if (!(field in s)) errors.push(`${where}: missing required field "${field}"`);
      else if (!ok(s[field])) errors.push(`${where}: field "${field}" has the wrong type or value (${JSON.stringify(s[field])})`);
    }
    if (isStr(s.id)) {
      if (byId.has(s.id)) errors.push(`${s.id}: id is not unique`);
      else byId.set(s.id, s);
      if (PREFIX[s.unit] && !s.id.startsWith(PREFIX[s.unit])) errors.push(`${s.id}: id should start with "${PREFIX[s.unit]}" for unit "${s.unit}"`);
    }
    (Array.isArray(s.commonMistakes) ? s.commonMistakes : []).forEach((m) => {
      if (!catalog.has(m)) errors.push(`${where}: commonMistakes id "${m}" is not in src/problems.js`);
    });
  });

  for (const s of byId.values()) {
    (Array.isArray(s.prerequisites) ? s.prerequisites : []).forEach((p) => {
      if (p === s.id) errors.push(`${s.id}: lists itself as a prerequisite`);
      else if (!byId.has(p)) errors.push(`${s.id}: prerequisite "${p}" doesn't exist`);
    });
  }

  // Cycle check: depth-first search over prerequisite edges; report each cycle once.
  const state = new Map(); // undefined = unvisited, 1 = on the stack, 2 = done
  const stack = [];
  const reported = new Set();
  const visit = (id) => {
    state.set(id, 1); stack.push(id);
    for (const p of byId.get(id).prerequisites || []) {
      if (!byId.has(p) || p === id) continue;
      if (state.get(p) === 1) {
        const cycle = stack.slice(stack.indexOf(p)).concat(p);
        const key = cycle.slice(0, -1).slice().sort().join(',');
        if (!reported.has(key)) { reported.add(key); errors.push(`prerequisite cycle: ${cycle.join(' -> ')}`); }
      } else if (!state.get(p)) visit(p);
    }
    stack.pop(); state.set(id, 2);
  };
  for (const id of byId.keys()) if (!state.get(id)) visit(id);
  return errors;
}

// Practice problems carry skills: [main skill, then the other skills the correct solution uses], 1 to 4 ids.
const MAX_PROBLEM_SKILLS = 4;
function checkProblems(problems, skills) {
  const errors = [];
  const byId = new Map((Array.isArray(skills) ? skills : []).filter((s) => s && isStr(s.id)).map((s) => [s.id, s]));
  problems.forEach((p) => {
    const where = `problem ${p.id}`;
    if (!Array.isArray(p.skills) || !p.skills.length) { errors.push(`${where}: needs a "skills" list (1 to ${MAX_PROBLEM_SKILLS} skill ids, main skill first)`); return; }
    if (p.skills.length > MAX_PROBLEM_SKILLS) errors.push(`${where}: lists ${p.skills.length} skills; tag at most ${MAX_PROBLEM_SKILLS}`);
    if (new Set(p.skills).size !== p.skills.length) errors.push(`${where}: lists a skill twice`);
    p.skills.forEach((id) => { if (!byId.has(id)) errors.push(`${where}: skill "${id}" doesn't exist in data/skills.json`); });
    const main = byId.get(p.skills[0]);
    if (main && main.engineSupport === 'not-yet') errors.push(`${where}: main skill "${main.id}" is marked not-yet, but the engine checks this problem`);
  });
  return errors;
}

function main() {
  let skills;
  try { skills = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {
    console.log(`FAIL skills: can't read ${path.relative(process.cwd(), FILE)}: ${e.message}`);
    process.exitCode = 1; return;
  }
  const errors = check(skills).concat(checkProblems(D.problems, skills));
  // data/skill-engine-notes.json ({ skillId: notes }) must only name skills that exist
  const notesFile = path.join(path.dirname(FILE), 'skill-engine-notes.json');
  if (Array.isArray(skills) && fs.existsSync(notesFile)) {
    const ids = new Set(skills.map((s) => s && s.id));
    let notes = {};
    try { notes = JSON.parse(fs.readFileSync(notesFile, 'utf8')); } catch (e) { errors.push(`can't read skill-engine-notes.json: ${e.message}`); }
    Object.keys(notes).forEach((id) => { if (!ids.has(id)) errors.push(`skill-engine-notes.json: "${id}" is not a skill id`); });
  }
  if (errors.length) {
    errors.forEach((e) => console.log('FAIL skills: ' + e));
    console.log(`Skill map: ${errors.length} problem${errors.length === 1 ? '' : 's'} in ${path.relative(process.cwd(), FILE)}`);
    process.exitCode = 1; return;
  }
  const units = {};
  skills.forEach((s) => { units[s.unit] = (units[s.unit] || 0) + 1; });
  console.log(`Skill map: ${skills.length} skills OK (${Object.entries(units).map(([u, n]) => `${u} ${n}`).join(', ')})`);
  const practiced = new Set(D.problems.flatMap((p) => p.skills));
  const checkable = skills.filter((s) => s.engineSupport === 'checkable');
  console.log(`Practice problems: all ${D.problems.length} tagged; checkable skills with a practice problem: ${checkable.filter((s) => practiced.has(s.id)).length}/${checkable.length}`);
}

if (require.main === module) main();
module.exports = { check, checkProblems };
