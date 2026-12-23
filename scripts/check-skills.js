/*
 * Checks data/skills.json. Exits with an error if a required field is missing or has the wrong type,
 * an id is repeated or doesn't start with its unit's prefix, a prerequisite doesn't exist,
 * the prerequisite graph has a cycle, or a commonMistakes id isn't in the catalog in src/problems.js.
 * It also checks that each unit's order runs 1, 2, 3 ... with no repeats, lists hold no duplicates, standard
 * codes have the NYSED shape, no prerequisite is already implied by another one, a note that asks the teacher
 * to choose has a "Default:", only enrichment skills build on enrichment skills, every catalog mistake (except
 * "other") belongs to a skill, and no planned mistake reuses a catalog id.
 * Practice problems in src/problems.js: every problem lists 1 to 4 skill ids from the map, main skill first,
 * the main skill isn't "not-yet", and no other skill is already a prerequisite of the main skill.
 * Short names (step Q16): every skill has a shortName here and in data/skills-es.json, the name a student reads on a
 * card and in a sentence; checkShortNames() holds them to their rules (length, characters, never two that look alike,
 * the same math in both languages). The long name stays for the drawer and the teacher.
 * Finally, docs/skill-map-review.md and docs/skill-map-engine-notes.md must match what
 * node scripts/skill-map-review.js would write now, and docs/tree-audit.md what node scripts/tree-audit.js would write.
 * Usage: node scripts/check-skills.js [path/to/skills.json]
 */
const fs = require('fs');
const path = require('path');
const D = require('../src/problems.js');

const DEFAULT_FILE = path.join(__dirname, '..', 'data', 'skills.json');
const FILE = path.resolve(process.argv[2] || DEFAULT_FILE);
const PREFIX = {
  foundations: 'found-', number: 'num-', expressions: 'expr-', 'linear-equations': 'lin-', systems: 'sys-',
  functions: 'func-', 'linear-functions': 'linf-', exponential: 'exp-', quadratics: 'quad-', sequences: 'seq-', statistics: 'stat-'
};
const SUPPORT = ['checkable', 'partial', 'not-yet'];
const STANDARD = /^(?:AI|AII)-[ANFS]\.[A-Z]{1,3}\.\d+[a-z]?$|^NY-[678]\.[A-Z]{1,3}\.\d+[a-z]?$/;
// A note that asks the teacher to choose something needs a "Default:" the map follows meanwhile.
const ASKS = /\bTeacher:|\bdecide\b|\bpick\b|\bchoose\b|\bconfirm\b/i;
const ENRICHMENT = /\[enrichment\]$/;
const isStr = (v) => typeof v === 'string';
const isStrList = (v) => Array.isArray(v) && v.every(isStr);
const FIELDS = {
  id: (v) => isStr(v) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v),
  name: (v) => isStr(v) && v.trim() !== '',
  shortName: (v) => isStr(v) && v.trim() !== '',
  unit: (v) => Object.prototype.hasOwnProperty.call(PREFIX, v),
  order: (v) => Number.isInteger(v) && v >= 1,
  standards: isStrList,
  codeCheck: (v) => typeof v === 'boolean',
  studentDescription: (v) => isStr(v) && v.trim() !== '',
  prerequisites: isStrList,
  commonMistakes: isStrList,
  proposedMistakes: (v) => Array.isArray(v) && v.every((m) => m && isStr(m.id) && m.id !== '' && isStr(m.label) && m.label !== ''),
  engineSupport: (v) => SUPPORT.includes(v),
  reviewNotes: isStr,
  moves: (v) => isStrList(v) && v.length >= 1
};
// The moves (data/moves.json, small steps part 1): every skill lists at least one, and every id exists.
const MOVE_IDS = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'moves.json'), 'utf8')).map((m) => m.id));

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
    (isStrList(s.moves) ? s.moves : []).forEach((m) => { if (!MOVE_IDS.has(m)) errors.push(`${where}: move "${m}" is not in data/moves.json`); });
    ['prerequisites', 'commonMistakes', 'standards'].forEach((f) => {
      if (isStrList(s[f]) && new Set(s[f]).size !== s[f].length) errors.push(`${where}: "${f}" lists the same id twice`);
    });
    if (FIELDS.proposedMistakes(s.proposedMistakes)) {
      const ids = s.proposedMistakes.map((m) => m.id);
      if (new Set(ids).size !== ids.length) errors.push(`${where}: "proposedMistakes" lists the same id twice`);
      ids.filter((id) => catalog.has(id)).forEach((id) => errors.push(`${where}: planned mistake "${id}" is already in the catalog; move it to commonMistakes`));
    }
    if (isStrList(s.standards)) s.standards.filter((c) => !STANDARD.test(c)).forEach((c) => errors.push(`${where}: standard code "${c}" doesn't look like a NYSED code (AI-A.REI.3, NY-7.EE.1)`));
    if (isStr(s.reviewNotes) && ASKS.test(s.reviewNotes) && !/\bDefault:/.test(s.reviewNotes)) errors.push(`${where}: the review note asks the teacher to choose but has no "Default:"`);
  });

  // Each unit's order is 1, 2, 3 ... with no gaps or repeats.
  const orders = {};
  for (const s of byId.values()) if (PREFIX[s.unit] && Number.isInteger(s.order)) (orders[s.unit] = orders[s.unit] || []).push(s.order);
  for (const [unit, list] of Object.entries(orders)) {
    list.sort((a, b) => a - b);
    if (!list.every((o, i) => o === i + 1)) errors.push(`unit "${unit}": order should run 1 to ${list.length} with no gaps or repeats (has ${list.join(', ')})`);
  }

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
    const ps = byId.get(id).prerequisites;
    for (const p of isStrList(ps) ? ps : []) {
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
  if (errors.some((e) => e.startsWith('prerequisite cycle'))) return errors;

  // Only direct prerequisites: one that another prerequisite already needs is redundant.
  // And a skill outside the enrichment set can't build on an enrichment skill.
  for (const s of byId.values()) {
    const direct = (isStrList(s.prerequisites) ? s.prerequisites : []).filter((p) => byId.has(p) && p !== s.id);
    direct.forEach((p) => {
      if (direct.some((q) => q !== p && ancestors(byId, q).has(p))) errors.push(`${s.id}: prerequisite "${p}" is already needed by another prerequisite; list direct prerequisites only`);
      if (ENRICHMENT.test(byId.get(p).name) && !ENRICHMENT.test(s.name)) errors.push(`${s.id}: builds on the enrichment skill "${p}"`);
    });
  }
  return errors;
}

// Every skill that id needs, directly or indirectly.
function ancestors(byId, id, seen) {
  seen = seen || new Set();
  const ps = byId.get(id) && byId.get(id).prerequisites;
  for (const p of isStrList(ps) ? ps : []) if (byId.has(p) && !seen.has(p)) { seen.add(p); ancestors(byId, p, seen); }
  return seen;
}

// Every catalog mistake except the "other" fallback belongs to at least one skill, and names exactly one home skill
// (its `skill`: the one to mark "working on it" and to warm up on) that lists it.
function checkCatalogCoverage(skills) {
  const listed = new Set(skills.flatMap((s) => (s && isStrList(s.commonMistakes) ? s.commonMistakes : [])));
  const byId = new Map(skills.filter((s) => s && isStr(s.id)).map((s) => [s.id, s]));
  const errors = D.mistakes.filter((m) => m.id !== 'other' && !listed.has(m.id)).map((m) => `catalog mistake "${m.id}" is not in any skill's commonMistakes`);
  D.mistakes.filter((m) => m.id !== 'other').forEach((m) => {
    if (!isStr(m.skill)) errors.push(`catalog mistake "${m.id}" has no home skill`);
    else if (!byId.has(m.skill)) errors.push(`catalog mistake "${m.id}": home skill "${m.skill}" doesn't exist`);
    else if (!byId.get(m.skill).commonMistakes.includes(m.id)) errors.push(`catalog mistake "${m.id}": its home skill "${m.skill}" doesn't list it in commonMistakes`);
  });
  if (D.mistakes.some((m) => m.id === 'other' && m.skill)) errors.push('catalog mistake "other" must not have a home skill');
  return errors;
}

/*
 * The short student names (step Q16; the switch is tree.shortNames in src/tree-config.js). A name goes on a card, into
 * a list joined by commas or semicolons, after a colon, at the start of a sentence and between quotation marks, so it
 * holds no punctuation of its own. A little more room in Spanish.
 */
const SHORT = { en: 34, es: 40, words: 8 };
// letters, numbers, spaces, the hyphen of "two-step" and the signs of math: no comma, semicolon, colon, period, question mark, quote or square bracket
const SHORT_CHARS = /^[A-Za-zÁÉÍÓÚÑáéíóúüñ0-9 ()+−=/|√⁰¹²³⁴⁵⁶⁷⁸⁹-]+$/;
// the teacher's words a struggling student should not have to know to find a skill (they stay in the long name)
const TEACHER_WORDS = /\b(monomials?|interpret|identify|determine|justify|classify|evaluate whole|contexts?|real-world|situations?|coefficients? are|rationalize|compound|discriminant|conditional|marginal|explicit|parameters?|properties|property|algebraically|verbal|quantity|one-variable|two-variable|enrichment|monomios?|interpretar|identificar|justificar|clasificar|contexto|situación|racionalizar|compuesta|discriminante|condicionales|explícita|algebraicamente|propiedad)\b/i;
const NEVER = /\b(wrong|incorrect|failed|tests?|scores?|exam|incorrect[oa]s?|equivocad[oa]s?|prueba|examen|nota|calificación|puntaje)\b/i;
const plainWord = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(?:es|s)$/, '');
const LITTLE = new Set('a an the of in on to with from for is it if as by has and or then what where when which how at e y o el la los las un una de del en con por para que donde cuando cual cuanta como si al es se su'.split(' '));
// the words that carry the meaning (no little words, no plurals, no accents), and the math as written without spaces
function nameParts(name) {
  const words = [], math = [];
  name.split(' ').forEach((w) => { if (/[^A-Za-zÁÉÍÓÚÑáéíóúüñ-]/.test(w)) math.push(w); else if (w.length > 1 && !LITTLE.has(w.toLowerCase())) words.push(plainWord(w)); });
  return { words, math: math.join('') };
}
function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
// Two names look alike when no word tells them apart: the words that differ are close in spelling (a letter or two in a
// short word, three in a long one), and so is the math ("x² + bx + c = 0" and "ax² + bx + c = 0").
function lookAlike(a, b) {
  const A = nameParts(a), B = nameParts(b);
  const only = (x, y) => x.filter((w) => !y.includes(w));
  const far = (list, other) => list.some((w) => w.length > 1 && other.every((o) => editDistance(w, o) > Math.min(3, Math.max(1, Math.floor(Math.max(w.length, o.length) / 3)))));
  return !far(only(A.words, B.words), only(B.words, A.words)) && !far(only(B.words, A.words), only(A.words, B.words)) && editDistance(A.math, B.math) < 4;
}
const signsOf = (name) => (name.match(/[0-9()+−=/|√⁰¹²³⁴⁵⁶⁷⁸⁹]/g) || []).sort().join('');

// skills: data/skills.json; es: data/skills-es.json. Returns the problems found, one line each.
function checkShortNames(skills, es) {
  const errors = [];
  const list = skills.filter((s) => s && isStr(s.id));
  ['en', 'es'].forEach((lang) => {
    const get = (s) => (lang === 'en' ? s.shortName : (es[s.id] || {}).shortName);
    const long = (s) => String(lang === 'en' ? s.name : (es[s.id] || {}).name || '').replace(/\s*\[enrichment\]$/, '');
    const seen = new Map();
    list.forEach((s) => {
      const n = get(s), where = `${s.id} (${lang})`;
      if (!isStr(n) || !n.trim()) { errors.push(`${where}: no short name`); return; }
      if (n !== n.trim() || /  /.test(n)) errors.push(`${where}: the short name "${n}" has extra spaces`);
      if (n.length > SHORT[lang]) errors.push(`${where}: the short name "${n}" has ${n.length} characters (at most ${SHORT[lang]})`);
      if (n.split(' ').filter((w) => /[A-Za-zÁÉÍÓÚÑáéíóúüñ]{2}/.test(w)).length > SHORT.words) errors.push(`${where}: the short name "${n}" has more than ${SHORT.words} words`);
      if (n.length > long(s).length) errors.push(`${where}: the short name "${n}" is longer than the long name`);
      if (!SHORT_CHARS.test(n)) errors.push(`${where}: the short name "${n}" has punctuation or a sign a name can't hold`);
      if (!/^[A-ZÁÉÍÓÚÑ]/.test(n) || /[a-záéíóúüñ] [A-ZÁÉÍÓÚÑ][a-záéíóúüñ]/.test(n)) errors.push(`${where}: the short name "${n}" is not in sentence case`);
      if (NEVER.test(n)) errors.push(`${where}: the short name "${n}" uses a word a student should never read`);
      if (TEACHER_WORDS.test(n)) errors.push(`${where}: the short name "${n}" uses a teacher's word (${n.match(TEACHER_WORDS)[0]})`);
      if (/\d+\.[A-Z]|[A-Z]\.\d|[a-z]-[a-z]+-/.test(n)) errors.push(`${where}: the short name "${n}" looks like a standard or an id`);
      const key = nameParts(n).words.join(' ') + '|' + nameParts(n).math;
      if (seen.has(key)) errors.push(`${where}: the short name "${n}" is the same as ${seen.get(key)}'s`);
      seen.set(key, s.id);
    });
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
      const x = get(a), y = get(b);
      if (isStr(x) && isStr(y) && a.unit === b.unit && lookAlike(x, y)) errors.push(`${a.id} and ${b.id} (${lang}): "${x}" and "${y}" look alike`);
    }));
  });
  list.forEach((s) => {
    const n = es[s.id] && es[s.id].shortName;
    if (isStr(n) && isStr(s.shortName) && signsOf(n) !== signsOf(s.shortName)) errors.push(`${s.id}: the math of "${n}" differs from "${s.shortName}"`);
  });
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
    if (main) {
      const under = ancestors(byId, main.id);
      p.skills.slice(1).filter((id) => under.has(id)).forEach((id) => errors.push(`${where}: "${id}" is already a prerequisite of the main skill "${main.id}"; list only skills that add something`));
    }
  });
  return errors;
}

function main() {
  let skills;
  try { skills = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {
    console.log(`FAIL skills: can't read ${path.relative(process.cwd(), FILE)}: ${e.message}`);
    process.exitCode = 1; return;
  }
  const errors = check(skills).concat(checkProblems(D.problems, skills), Array.isArray(skills) ? checkCatalogCoverage(skills) : []);
  // data/skill-engine-notes.json ({ skillId: notes }) must only name skills that exist
  const notesFile = path.join(path.dirname(FILE), 'skill-engine-notes.json');
  if (Array.isArray(skills) && fs.existsSync(notesFile)) {
    const ids = new Set(skills.map((s) => s && s.id));
    let notes = {};
    try { notes = JSON.parse(fs.readFileSync(notesFile, 'utf8')); } catch (e) { errors.push(`can't read skill-engine-notes.json: ${e.message}`); }
    Object.keys(notes).forEach((id) => { if (!ids.has(id)) errors.push(`skill-engine-notes.json: "${id}" is not a skill id`); });
  }
  // The short names in both languages (data/skills-es.json sits beside the map)
  const esFile = path.join(path.dirname(FILE), 'skills-es.json');
  if (Array.isArray(skills) && fs.existsSync(esFile)) {
    let es = {};
    try { es = JSON.parse(fs.readFileSync(esFile, 'utf8')); } catch (e) { errors.push(`can't read skills-es.json: ${e.message}`); }
    checkShortNames(skills, es).forEach((e) => errors.push(e));
  }
  // The generated review documents must match the data (run node scripts/skill-map-review.js after editing it).
  if (!errors.length && FILE === path.resolve(DEFAULT_FILE)) {
    const review = require('./skill-map-review.js');
    const { notes, es } = review.readInputs();
    const out = review.build(skills, notes, es);
    [[review.REVIEW_FILE, out.review], [review.NOTES_DOC, out.engineNotes]].forEach(([file, text]) => {
      if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) errors.push(`${path.relative(process.cwd(), file)} is out of date: run node scripts/skill-map-review.js`);
    });
  }
  // The skill tree audit (docs/tree-audit.md) must match the map, the problems and the content counts too (run node
  // scripts/tree-audit.js after editing any of them); the skill tree explorer shows the same data.
  if (!errors.length && FILE === path.resolve(DEFAULT_FILE)) {
    const audit = require('./tree-audit.js');
    const text = audit.build().text;
    if (!fs.existsSync(audit.FILE) || fs.readFileSync(audit.FILE, 'utf8') !== text) errors.push(`${path.relative(process.cwd(), audit.FILE)} is out of date: run node scripts/tree-audit.js`);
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
module.exports = { check, checkProblems, checkCatalogCoverage, checkShortNames, lookAlike, SHORT };
