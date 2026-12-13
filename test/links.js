/*
 * Teacher links (build step 5, src/links.js) in Node: reading the address, the standard codes, every skill and every
 * standard of the real map giving a set, a set kept in its order, unknown values, the numbers from the config, the
 * teacher's list (docs/teacher-links.md) up to date, ES5.
 * Usage: node test/links.js
 */
const fs = require('fs');
const path = require('path');
const L = require('../src/links.js');
const D = require('../src/problems.js');
const CFG = require('../src/steps-config.js');
const SK = require('../data/skills.json');
const NYS = require('../data/nys-algebra1-standards.json');

let pass = 0, fail = 0;
function ok(cond, name, detail) {
  if (cond) pass++;
  else { fail++; console.log('FAIL links: ' + name + (detail !== undefined ? ' -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}
const skills = Array.isArray(SK) ? SK : SK.skills;
const config = CFG.links;
const data = { problems: D.problems, skills, config };
const byId = {};
D.problems.forEach((p) => { byId[p.id] = p; });

// ---- 1. the config
ok(config && config.maxProblems >= 3 && config.maxSet >= config.maxProblems && config.maxSkills >= 1 && config.maxChars >= 100, 'the links section of src/steps-config.js', config);

// ---- 2. parse()
const P = (s) => L.parse(s, config);
ok(P('') === null && P('?lang=es&teacher=1') === null && P('?class=K7QM-2P') === null, 'parse: no link in an address without one');
ok(JSON.stringify(P('?skill=lin-distribute')) === JSON.stringify({ kind: 'skill', values: ['lin-distribute'] }), 'parse: one skill', P('?skill=lin-distribute'));
ok(JSON.stringify(P('?lang=es&skill=a,b,%20c&class=X')) === JSON.stringify({ kind: 'skill', values: ['a', 'b', 'c'] }), 'parse: skills joined by commas, spaces and other settings around it', P('?lang=es&skill=a,b,%20c&class=X'));
ok(P('?skill=a,b,c,d,e').values.length === config.maxSkills, 'parse: at most maxSkills skills');
ok(P('?skill=a,a,b').values.join() === 'a,b', 'parse: the same value once');
ok(P('?standard=A.REI.3').kind === 'standard' && P('?standard=A.REI.3').values[0] === 'A.REI.3', 'parse: a standard');
ok(P('?set=lin-1,lin-2').kind === 'set' && P('?set=' + Array(30).fill(0).map((_, i) => 'p' + i).join(',')).values.length === config.maxSet, 'parse: a set, at most maxSet');
ok(P('?standard=A.REI.3&skill=x&set=y').kind === 'set' && P('?standard=A.REI.3&skill=x').kind === 'skill', 'parse: set, then skill, then standard');
ok(P('?skill=%E0%A4%A') === null || P('?skill=%E0%A4%A').kind === 'skill', 'parse: a broken escape is no link, never a throw');
ok(P('?skill=' + 'x'.repeat(5000)).values[0].length <= config.maxChars, 'parse: a very long value is cut');
ok(P('?myskill=lin-distribute') === null && P('?skills=x') === null, 'parse: only the exact names');

// ---- 3. standardKey()
const SKEY = { 'A.REI.3': 'AI-A.REI.3', 'AI-A.REI.3': 'AI-A.REI.3', 'ai-a.rei.3': 'AI-A.REI.3', 'a-rei.3': 'AI-A.REI.3', 'AI A.REI.3': 'AI-A.REI.3',
  'A.SSE.1a': 'AI-A.SSE.1a', 'A.SSE.1A': 'AI-A.SSE.1a', 'N.RN.3b': 'AI-N.RN.3b', 'F.IF.7a': 'AI-F.IF.7a', '': '', 'lin-distribute': '', 'A.REI': '', 'AI-A.REI.3x4': '', '<b>': '' };
Object.keys(SKEY).forEach((k) => ok(L.standardKey(k) === SKEY[k], 'standardKey("' + k + '")', L.standardKey(k)));

// ---- 4. every skill gives a set of its own problems
let skillsWith = 0;
skills.forEach((s) => {
  const r = L.resolve({ kind: 'skill', values: [s.id] }, data, config);
  if (r.ids.length) skillsWith++;
  ok(r.ids.length >= 1 && r.ids.length <= config.maxProblems && r.ids.every((id) => byId[id] && byId[id].skills[0] === s.id) && new Set(r.ids).size === r.ids.length,
    'skill ' + s.id + ': 1 to maxProblems of its own problems, each once', r.ids);
  const hand = r.ids.filter((id) => !byId[id].pool), firstPool = r.ids.findIndex((id) => byId[id].pool);
  ok(firstPool < 0 || hand.every((id) => r.ids.indexOf(id) < firstPool), 'skill ' + s.id + ': hand-written problems before the pool', r.ids);
});
console.log('Skills with a link: ' + skillsWith + ' of ' + skills.length);
const two = L.resolve({ kind: 'skill', values: ['lin-distribute', 'lin-combine-first'] }, data, config);
ok(two.ids.length === config.maxProblems && byId[two.ids[0]].skills[0] === 'lin-distribute' && byId[two.ids[1]].skills[0] === 'lin-combine-first', 'two skills: taken in turn', two.ids);
const mixed = L.resolve({ kind: 'skill', values: ['nope', 'lin-distribute'] }, data, config);
ok(mixed.unknown.join() === 'nope' && mixed.skills.join() === 'lin-distribute' && mixed.ids.length > 0, 'an unknown skill is listed and left out', mixed);
const none = L.resolve({ kind: 'skill', values: ['nope'] }, data, config);
ok(none.ids.length === 0 && none.unknown.join() === 'nope', 'only unknown skills: no problems', none);

// ---- 5. every standard of the NYS list that a skill carries gives a set; the others give none
const tagged = {};
skills.forEach((s) => (s.standards || []).forEach((c) => { tagged[c] = true; }));
let stdWith = 0;
NYS.standards.forEach((st) => {
  const key = L.standardKey(st.code);
  ok(!!key, 'the NYS code ' + st.code + ' reads as a standard');
  const r = L.resolve({ kind: 'standard', values: [st.code] }, data, config);
  if (tagged[key]) {
    stdWith++;
    ok(r.ids.length >= 1 && r.ids.length <= config.maxProblems && r.standards.join() === key &&
      r.ids.every((id) => r.skills.indexOf(byId[id].skills[0]) >= 0) && r.skills.every((id) => skills.find((s) => s.id === id).standards.indexOf(key) >= 0),
    'standard ' + key + ': problems of its own skills', r);
    const firsts = r.ids.slice(0, Math.min(r.skills.length, config.maxProblems)).map((id) => byId[id].skills[0]);
    ok(new Set(firsts).size === firsts.length, 'standard ' + key + ': the skills taken in turn', firsts);
  } else ok(r.ids.length === 0 && r.unknown.length === 1, 'standard ' + key + ': no skill carries it, no set', r);
});
console.log('Standards with a link: ' + stdWith + ' of ' + NYS.standards.length);
ok(stdWith >= 45, 'most NYS standards have a link', stdWith);
ok(JSON.stringify(L.resolve({ kind: 'standard', values: ['a-rei.3'] }, data, config)) === JSON.stringify(L.resolve({ kind: 'standard', values: ['AI-A.REI.3'] }, data, config)), 'a standard written two ways gives the same set');

// ---- 6. a set: its order, unknown ids, the cap
const ids = D.problems.slice(0, 40).map((p) => p.id);
const set = L.resolve({ kind: 'set', values: [ids[5], 'nope', ids[2], ids[5], ids[9]] }, data, config);
ok(set.ids.join() === [ids[5], ids[2], ids[9]].join() && set.unknown.join() === 'nope', 'set: in its order, each once, an unknown id left out', set);
ok(L.resolve({ kind: 'set', values: ids }, data, config).ids.length === config.maxSet, 'set: at most maxSet');
ok(L.resolve(null, data, config).ids.length === 0, 'no link: no problems');
// a parsed address all the way through
const full = L.resolve(L.parse('?lang=es&set=' + ids[1] + ',' + ids[0], config), data, config);
ok(full.kind === 'set' && full.ids.join() === ids[1] + ',' + ids[0], 'parse then resolve', full);

// ---- 7. the config is followed
const small = L.resolve({ kind: 'skill', values: ['lin-distribute'] }, data, { maxProblems: 2 });
ok(small.ids.length === 2, 'maxProblems from the config', small.ids);
ok(L.parse('?skill=a,b,c', { maxSkills: 1 }).values.length === 1, 'maxSkills from the config');

// ---- 8. the teacher's list is up to date
const TL = require('../scripts/teacher-links.js');
const md = TL.build();
ok(fs.existsSync(TL.file) && fs.readFileSync(TL.file, 'utf8') === md, 'docs/teacher-links.md is up to date (run node scripts/teacher-links.js)');
ok(md.includes('`?standard=A.REI.3`') && md.includes('`?skill=lin-distribute`'), 'the list names the links');

// ---- 9. plain ES5, no DOM, storage, clock or network
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'links.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\.\.\.[A-Za-z_\[]|\bclass\b|\basync\b/.test(code.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/\/(?:[^\/\\\n]|\\.)+\/[gimuy]*/g, '0')), 'links.js is plain ES5');
ok(!/document|window|localStorage|sessionStorage|fetch|XMLHttpRequest|Date\b|setTimeout/.test(code), 'links.js has no DOM, storage, clock or network');

console.log(`Teacher links: ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
