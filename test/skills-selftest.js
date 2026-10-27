/* Checks that scripts/check-skills.js catches each kind of problem. Usage: node test/skills-selftest.js */
const { check, checkProblems, checkCatalogCoverage } = require('../scripts/check-skills.js');
const D = require('../src/problems.js');

const skill = (id, unit, prerequisites) => ({
  id, name: 'A skill', unit, order: 1, standards: ['AI-A.REI.3'], codeCheck: false, studentDescription: 'Short and kind.',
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
const total = cases.length + problemCases.length + 1;
console.log(`Skill map checker: ${pass}/${total}`);
process.exitCode = pass === total ? 0 : 1;
