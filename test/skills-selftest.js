/* Checks that scripts/check-skills.js catches each kind of problem. Usage: node test/skills-selftest.js */
const { check } = require('../scripts/check-skills.js');

const skill = (id, unit, prerequisites) => ({
  id, name: 'A skill', unit, order: 1, standards: ['AI-A.REI.3'], codeCheck: false, studentDescription: 'Short and kind.',
  prerequisites: prerequisites || [], commonMistakes: ['arithmetic'], proposedMistakes: [], engineSupport: 'checkable', reviewNotes: ''
});
const without = (field) => { const s = skill('lin-a', 'linear-equations'); delete s[field]; return s; };

const cases = [
  { note: 'a valid map', skills: [skill('found-a', 'foundations'), skill('lin-b', 'linear-equations', ['found-a'])], expect: null },
  { note: 'a repeated id', skills: [skill('lin-a', 'linear-equations'), skill('lin-a', 'linear-equations')], expect: 'not unique' },
  { note: 'a missing prerequisite', skills: [skill('lin-a', 'linear-equations', ['lin-zzz'])], expect: "doesn't exist" },
  { note: 'a skill that needs itself', skills: [skill('lin-a', 'linear-equations', ['lin-a'])], expect: 'itself' },
  { note: 'a three-skill cycle', skills: [skill('lin-a', 'linear-equations', ['lin-b']), skill('lin-b', 'linear-equations', ['lin-c']), skill('lin-c', 'linear-equations', ['lin-a'])], expect: 'cycle' },
  { note: 'a mistake id not in the catalog', skills: [Object.assign(skill('lin-a', 'linear-equations'), { commonMistakes: ['nope'] })], expect: 'not in src/problems.js' },
  { note: 'a missing field', skills: [without('engineSupport')], expect: 'missing required field "engineSupport"' },
  { note: 'a missing reviewNotes field', skills: [without('reviewNotes')], expect: 'missing required field "reviewNotes"' },
  { note: 'an unknown engineSupport value', skills: [Object.assign(skill('lin-a', 'linear-equations'), { engineSupport: 'maybe' })], expect: 'wrong type' },
  { note: 'an id with the wrong unit prefix', skills: [skill('quad-a', 'linear-equations')], expect: 'should start with "lin-"' },
  { note: 'not an array', skills: {}, expect: 'JSON array' }
];

let pass = 0;
for (const c of cases) {
  const errs = check(c.skills);
  const ok = c.expect === null ? errs.length === 0 : errs.some((e) => e.includes(c.expect));
  if (ok) pass++;
  else console.log('FAIL skill checker:', c.note, '->', JSON.stringify(errs));
}
console.log(`Skill map checker: ${pass}/${cases.length}`);
process.exitCode = pass === cases.length ? 0 : 1;
