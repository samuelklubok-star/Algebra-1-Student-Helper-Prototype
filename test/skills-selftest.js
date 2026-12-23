/* Checks that scripts/check-skills.js catches each kind of problem. Usage: node test/skills-selftest.js */
const { check, checkProblems, checkCatalogCoverage, checkShortNames, lookAlike, SHORT } = require('../scripts/check-skills.js');
const D = require('../src/problems.js');

const skill = (id, unit, prerequisites) => ({
  id, name: 'A skill', shortName: 'A skill', unit, order: 1, standards: ['AI-A.REI.3'], codeCheck: false, studentDescription: 'Short and kind.',
  prerequisites: prerequisites || [], commonMistakes: ['arithmetic'], proposedMistakes: [], engineSupport: 'checkable', reviewNotes: '', moves: ['simplify-number']
});
const without = (field) => { const s = skill('lin-a', 'linear-equations'); delete s[field]; return s; };

const cases = [
  { note: 'a valid map', skills: [skill('found-a', 'foundations'), skill('lin-b', 'linear-equations', ['found-a'])], expect: null },
  { note: 'a repeated id', skills: [skill('lin-a', 'linear-equations'), skill('lin-a', 'linear-equations')], expect: 'not unique' },
  { note: 'a missing prerequisite', skills: [skill('lin-a', 'linear-equations', ['lin-zzz'])], expect: "doesn't exist" },
  { note: 'a skill that needs itself', skills: [skill('lin-a', 'linear-equations', ['lin-a'])], expect: 'itself' },
  { note: 'a three-skill cycle', skills: [skill('lin-a', 'linear-equations', ['lin-b']), skill('lin-b', 'linear-equations', ['lin-c']), skill('lin-c', 'linear-equations', ['lin-a'])], expect: 'cycle' },
  { note: 'a mistake id not in the catalog', skills: [Object.assign(skill('lin-a', 'linear-equations'), { commonMistakes: ['nope'] })], expect: 'not in src/problems.js' },
  { note: 'a move id not in data/moves.json', skills: [Object.assign(skill('lin-a', 'linear-equations'), { moves: ['teleport'] })], expect: 'not in data/moves.json' },
  { note: 'no moves at all', skills: [Object.assign(skill('lin-a', 'linear-equations'), { moves: [] })], expect: 'wrong type or value' },
  { note: 'a missing field', skills: [without('engineSupport')], expect: 'missing required field "engineSupport"' },
  { note: 'a missing short name', skills: [without('shortName')], expect: 'missing required field "shortName"' },
  { note: 'a missing reviewNotes field', skills: [without('reviewNotes')], expect: 'missing required field "reviewNotes"' },
  { note: 'an unknown engineSupport value', skills: [Object.assign(skill('lin-a', 'linear-equations'), { engineSupport: 'maybe' })], expect: 'wrong type' },
  { note: 'an id with the wrong unit prefix', skills: [skill('quad-a', 'linear-equations')], expect: 'should start with "lin-"' },
  { note: 'not an array', skills: {}, expect: 'JSON array' },
  { note: 'two skills with the same order in a unit', skills: [skill('lin-a', 'linear-equations'), skill('lin-b', 'linear-equations')], expect: 'no gaps or repeats' },
  { note: 'a gap in a unit\'s order', skills: [Object.assign(skill('lin-a', 'linear-equations'), { order: 2 })], expect: 'no gaps or repeats' },
  { note: 'the same prerequisite twice', skills: [skill('found-a', 'foundations'), Object.assign(skill('lin-b', 'linear-equations', ['found-a', 'found-a']))], expect: 'same id twice' },
  { note: 'a mistyped standard code', skills: [Object.assign(skill('lin-a', 'linear-equations'), { standards: ['AI-A.RE1.3'] })], expect: 'doesn\'t look like a NYSED code' },
  { note: 'a planned mistake that is already in the catalog', skills: [Object.assign(skill('lin-a', 'linear-equations'), { proposedMistakes: [{ id: 'arithmetic', label: 'Slip' }] })], expect: 'already in the catalog' },
  { note: 'a note asking the teacher to choose, with no default', skills: [Object.assign(skill('lin-a', 'linear-equations'), { reviewNotes: 'Pick which forms to accept.' })], expect: 'no "Default:"' },
  { note: 'a redundant prerequisite', skills: [skill('found-a', 'foundations'), Object.assign(skill('lin-b', 'linear-equations', ['found-a']), { order: 1 }), Object.assign(skill('lin-c', 'linear-equations', ['lin-b', 'found-a']), { order: 2 })], expect: 'already needed by another prerequisite' },
  { note: 'prerequisites written as a string, not a list', skills: [skill('found-a', 'foundations'), Object.assign(skill('lin-b', 'linear-equations'), { prerequisites: 'found-a' })], expect: 'wrong type' },
  { note: 'a core skill built on an enrichment skill', skills: [Object.assign(skill('lin-a', 'linear-equations'), { name: 'Extra [enrichment]' }), Object.assign(skill('lin-b', 'linear-equations', ['lin-a']), { order: 2 })], expect: 'enrichment skill' }
];
// every order is 1 in the single-skill-per-unit helper, so give multi-skill cases distinct orders
cases.filter((c) => Array.isArray(c.skills)).forEach((c) => {
  if (c.expect === 'no gaps or repeats') return;
  const seen = {};
  c.skills.forEach((s) => { if (s && s.unit) { seen[s.unit] = (seen[s.unit] || 0) + 1; s.order = seen[s.unit]; } });
});

// Skill tags on practice problems
const map = [skill('lin-a', 'linear-equations'), skill('lin-b', 'linear-equations'), Object.assign(skill('func-a', 'functions'), { engineSupport: 'not-yet' })];
const problemCases = [
  { note: 'a problem tagged with skills that exist', problems: [{ id: 'p1', skills: ['lin-a', 'lin-b'] }], expect: null },
  { note: 'a problem with no skills', problems: [{ id: 'p1' }], expect: 'needs a "skills" list' },
  { note: 'a problem with an empty skills list', problems: [{ id: 'p1', skills: [] }], expect: 'needs a "skills" list' },
  { note: 'a skill id that isn\'t in the map', problems: [{ id: 'p1', skills: ['lin-zzz'] }], expect: 'doesn\'t exist' },
  { note: 'the same skill twice', problems: [{ id: 'p1', skills: ['lin-a', 'lin-a'] }], expect: 'twice' },
  { note: 'more than 4 skills', problems: [{ id: 'p1', skills: ['lin-a', 'lin-b', 'func-a', 'lin-c', 'lin-d'] }], expect: 'at most 4' },
  { note: 'a main skill the engine can\'t check yet', problems: [{ id: 'p1', skills: ['func-a', 'lin-a'] }], expect: 'not-yet' },
  { note: 'another skill that is already a prerequisite of the main skill', problems: [{ id: 'p1', skills: ['lin-c', 'lin-a'] }], expect: 'already a prerequisite' }
];
map.push(Object.assign(skill('lin-c', 'linear-equations', ['lin-a'])));

let pass = 0;
for (const c of cases) {
  const errs = check(c.skills);
  const ok = c.expect === null ? errs.length === 0 : errs.some((e) => e.includes(c.expect));
  if (ok) pass++;
  else console.log('FAIL skill checker:', c.note, '->', JSON.stringify(errs));
}
for (const c of problemCases) {
  const errs = checkProblems(c.problems, map);
  const ok = c.expect === null ? errs.length === 0 : errs.some((e) => e.includes(c.expect));
  if (ok) pass++;
  else console.log('FAIL problem tags checker:', c.note, '->', JSON.stringify(errs));
}
// catalog coverage: a map that lists no mistakes leaves every catalog mistake uncovered, and every mistake's home
// skill is missing from it (two messages per mistake, apart from "other")
const coverage = checkCatalogCoverage([Object.assign(skill('lin-a', 'linear-equations'), { commonMistakes: [] })]);
const uncovered = coverage.filter((e) => e.includes('is not in any skill')), noHome = coverage.filter((e) => e.includes("home skill") && e.includes("doesn't exist"));
if (uncovered.length === D.mistakes.length - 1 && noHome.length === D.mistakes.length - 1 && coverage.length === uncovered.length + noHome.length) pass++;
else console.log('FAIL catalog coverage ->', JSON.stringify(coverage.slice(0, 3)));

// ---------------------------------------------------------------- the short student names (step Q16)
// The checker catches each kind of slip, and the real names (data/skills.json and data/skills-es.json) hold to more than
// the checker reads: every word of a name is one the student already reads in the app, no name says the answer of a
// problem it is shown beside, and every name is the same length or shorter than the long one.
let extra = 0;
const is = (cond, what) => { extra++; if (cond) pass++; else console.log('FAIL short names: ' + what); };
{
  const S = require('../src/engine.js'), fs = require('fs'), path = require('path');
  const SK = require('../data/skills.json'), ES = require('../data/skills-es.json');
  const two = (a, b, esA, esB) => {
    const x = Object.assign(skill('lin-a', 'linear-equations'), { name: 'A long name that leaves room for any short name', shortName: a });
    const y = Object.assign(skill('lin-b', 'linear-equations'), { name: 'A long name that leaves room for any short name', shortName: b, order: 2 });
    const es = { 'lin-a': { name: 'Un nombre largo que deja lugar para cualquier nombre', shortName: esA || 'Uno y otro' }, 'lin-b': { name: 'Un nombre largo que deja lugar para cualquier nombre', shortName: esB || 'Nada más' } };
    return checkShortNames([x, y], es);
  };
  [
    ['two good names', ['Combine like terms', 'Two-step equations'], null],
    ['the same name twice', ['Combine like terms', 'Combine like terms'], "same as"],
    ['two names a number apart', ['Linear equations 1', 'Linear equations 2'], 'look alike'],
    ['two names a letter of math apart', ['Solve x² + bx + c = 0', 'Solve ax² + bx + c = 0'], 'look alike'],
    ['two names a plural apart', ['Solve an equation', 'Solve equations'], 'the same as'],
    ['two names close in spelling', ['Find the median', 'Find the medians'], 'the same as'],
    ['a name that is too long', ['Solve a linear equation with x on both sides', 'Two-step equations'], 'characters (at most'],
    ['a comma, which would break a list of names', ['Median, mean and mode', 'Two-step equations'], 'punctuation'],
    ['a colon', ['Equations: both sides', 'Two-step equations'], 'punctuation'],
    ['title case', ['Combine Like Terms', 'Two-step equations'], 'sentence case'],
    ['a small first letter', ['combine like terms', 'Two-step equations'], 'sentence case'],
    ['a standard number', ['Work on A.REI.3', 'Two-step equations'], 'punctuation'],
    ['a teacher\'s word', ['Interpret the slope', 'Two-step equations'], "teacher's word"],
    ['"wrong"', ['Find what went wrong', 'Two-step equations'], 'never read'],
    ['"test"', ['Test a point', 'Two-step equations'], 'never read'],
    ['no Spanish name', ['Combine like terms', 'Two-step equations', ' '], 'no short name'],
    ['other math in Spanish', ['Set each factor to 0', 'Two-step equations', 'Igualar cada factor a 1'], 'differs from'],
    ['Spanish names that look alike', ['Combine like terms', 'Two-step equations', 'Ecuaciones con x', 'Ecuaciones con una x'], 'the same as']
  ].forEach(([note, args, expect]) => {
    const errs = two(...args);
    is(expect === null ? !errs.length : errs.some((e) => e.includes(expect)), note + ' -> ' + JSON.stringify(errs));
  });
  is(!lookAlike('Two-step equations', 'Two-step inequalities') && !lookAlike('Solve a system by substitution', 'Solve a system by elimination'), 'names with their own telling word do not look alike');

  is(SK.length === 141 && checkShortNames(SK, ES).length === 0, 'the real names keep every rule: ' + JSON.stringify(checkShortNames(SK, ES).slice(0, 3)));
  is(SHORT.en <= 34 && SHORT.es <= 40, 'the limits stay short');
  const mean = (l) => l.reduce((n, x) => n + x.length, 0) / l.length;
  is(mean(SK.map((s) => s.shortName)) < 0.6 * mean(SK.map((s) => s.name)), 'the short names are a good deal shorter than the long ones on average');

  // the app's own student words, per language: the lessons, the moves, the glossary, the problems and the page's strings
  const T = require('../src/strings.js'), read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8'));
  const words = { en: [], es: [] };
  const say = (l, x) => { if (typeof x === 'string') words[l].push(x); else if (x && typeof x === 'object') Object.keys(x).forEach((k) => say(l, x[k])); };
  Object.values(read('learn.json').skills).forEach((x) => { say('en', x.en); say('es', x.es); });
  read('moves.json').forEach((m) => { say('en', [m.name, m.description, m.plain]); say('es', [m.es, m.descriptionEs, m.plainEs]); });
  read('glossary.json').terms.forEach((g) => { say('en', g.en); say('es', g.es); });
  ['en', 'es'].forEach((l) => Object.keys(T[l]).forEach((k) => { if (!/^(teacher|tutor|nick)-/.test(k)) say(l, T[l][k]); }));
  D.problems.forEach((p) => { say('en', [p.text, p.title, p.story]); say('es', [p.textEs, p.titleEs, p.storyEs]); });
  SK.forEach((s) => { say('en', s.studentDescription); say('es', ES[s.id].studentDescription); });
  // (a word counts in the singular or the plural; "step" of "two-step" on its own)
  const bare = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const stem = (w) => bare(w).replace(/(?:es|s)$/, '');
  const LET = /[a-záéíóúüñ]+/gi;
  // the two methods for systems are called this in class and on the Regents; the lessons describe them in other words
  const CLASS_WORDS = ['substitution', 'elimination', 'sustitución', 'eliminación'];
  // a Spanish verb counts when the app says it to the student ("estirar": "estira"; "unir": "une")
  const verb = (l, w, known) => l === 'es' && /[aei]r$/i.test(w) && ['a', 'e', 'as'].some((e) => known.has(stem(w.slice(0, -2) + e)));
  ['en', 'es'].forEach((l) => {
    const known = new Set((words[l].join(' ').match(LET) || []).map(stem));
    const odd = [];
    SK.forEach((s) => ((l === 'en' ? s.shortName : ES[s.id].shortName).match(LET) || []).filter((w) => w.length > 2 && !known.has(stem(w)) && CLASS_WORDS.indexOf(w.toLowerCase()) < 0 && !verb(l, w, known)).forEach((w) => odd.push(w + ' (' + s.id + ')')));
    is(!odd.length, `every word of a ${l} name is one the app already uses with students: ${odd.join(', ')}`);
  });

  // no name says the answer of a problem of its skill (it stands over the problem); a name that names every answer such a
  // question can have ("No solution or infinitely many", "Tell if it is a function") says none of them
  const NAMES_ALL = ['lin-special-cases', 'func-is-function'];
  const byId = Object.fromEntries(SK.map((s) => [s.id, s])), tells = [];
  D.problems.forEach((p) => {
    const id = (p.skills || [])[0];
    if (!id || NAMES_ALL.indexOf(id) >= 0) return;
    let P = null;
    try { P = S.analyzeProblem(p.target || p.text); } catch (e) { P = null; }
    if (!P || !P.ok) return;
    [byId[id].shortName, ES[id].shortName].forEach((n) => { if (S.leakCheck(n, P)) tells.push(`"${n}" beside ${p.id}`); });
  });
  is(!tells.length, 'no short name says the answer of a problem of its skill: ' + tells.slice(0, 4).join('; '));
}
const total = cases.length + problemCases.length + 1 + extra;
console.log(`Skill map checker: ${pass}/${total}`);
process.exitCode = pass === total ? 0 : 1;
