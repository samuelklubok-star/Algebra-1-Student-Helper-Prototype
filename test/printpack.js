/*
 * Print pack (build step 6, src/printpack.js) in Node: every skill's pick (its own problems, printable kinds only, the
 * pool first, problems seen this visit only when nothing else is left), the seed, the caps, the answers (the engine
 * finishes each printed problem with its worked lines, the last one the key's answer), ES5.
 * Usage: node test/printpack.js
 */
const fs = require('fs');
const path = require('path');
const PR = require('../src/printpack.js');
const D = require('../src/problems.js');
const S = require('../src/engine.js');
const CFG = require('../src/steps-config.js');
const SK = require('../data/skills.json');

let pass = 0, fail = 0;
function ok(cond, name, detail) {
  if (cond) pass++;
  else { fail++; console.log('FAIL printpack: ' + name + (detail !== undefined ? ' -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}
const config = CFG.print;
const skills = Array.isArray(SK) ? SK : SK.skills;
const byId = {};
D.problems.forEach((p) => { byId[p.id] = p; });
const kindCache = {};
const kindOf = (p) => { if (!(p.id in kindCache)) { let P = null; try { P = S.analyzeProblem(p.target || p.text); } catch (e) { P = null; } kindCache[p.id] = P && P.kind; } return kindCache[p.id]; };

// ---- 1. the config
ok(config && config.perSkill >= 1 && config.skillProblems >= config.perSkill && config.maxSkills >= 1 && Array.isArray(config.skipKinds), 'the print section of src/steps-config.js', config);
['graph', 'classify', 'interpret', 'words'].forEach((k) => ok(config.skipKinds.indexOf(k) >= 0, 'the kind "' + k + '" needs the screen and is left out'));

// ---- 2. every skill
let printableSkills = 0, none = [];
skills.forEach((s) => {
  const g = PR.pick([s.id], D.problems, { n: config.skillProblems, seed: 7, kindOf }, config);
  const own = D.problems.filter((p) => p.skills[0] === s.id && config.skipKinds.indexOf(kindOf(p)) < 0);
  if (!own.length) { none.push(s.id); ok(g.length === 0, s.id + ': no printable problem, no group', g); return; }
  printableSkills++;
  const ids = g[0].ids;
  ok(g.length === 1 && g[0].skill === s.id && ids.length === Math.min(config.skillProblems, own.length), s.id + ': skillProblems of its own printable problems', ids);
  ok(ids.every((id) => byId[id].skills[0] === s.id && config.skipKinds.indexOf(kindOf(byId[id])) < 0 && byId[id].solution.length), s.id + ': each its own, printable, with a worked solution', ids);
  ok(new Set(ids).size === ids.length, s.id + ': each once');
  const poolN = own.filter((p) => p.pool).length, firstHand = ids.findIndex((id) => !byId[id].pool);
  ok(firstHand < 0 || firstHand >= Math.min(poolN, ids.length), s.id + ': the generated pool before the hand-written problems', ids);
});
console.log('Skills with problems that print: ' + printableSkills + ' of ' + skills.length + (none.length ? ' (none: ' + none.join(', ') + ')' : ''));
ok(printableSkills >= 105, 'most skills can be printed (109 today; the others need the screen: graphs, meaning questions, classifying)', printableSkills);

// ---- 3. problems seen this visit: left out while others are left, used last
{
  const id = 'lin-distribute';
  const all = PR.pick([id], D.problems, { n: 100, seed: 3, kindOf }, config)[0].ids;
  const avoid = {}; all.slice(0, all.length - 2).forEach((x) => { avoid[x] = true; });
  const g = PR.pick([id], D.problems, { n: 2, seed: 3, avoid, kindOf }, config)[0];
  ok(g.ids.every((x) => !avoid[x]) && g.seen === 0, 'seen problems left out while two others are left', g);
  const g3 = PR.pick([id], D.problems, { n: 3, seed: 3, avoid, kindOf }, config)[0];
  ok(g3.ids.length === 3 && g3.ids.filter((x) => avoid[x]).length === 1 && g3.seen === 1 && avoid[g3.ids[2]], 'a seen problem only when nothing else is left, and last', g3);
}

// ---- 4. the seed, several skills, the caps
{
  const a = PR.pick(['lin-distribute', 'lin-combine-first'], D.problems, { seed: 11, kindOf }, config);
  const b = PR.pick(['lin-distribute', 'lin-combine-first'], D.problems, { seed: 11, kindOf }, config);
  ok(JSON.stringify(a) === JSON.stringify(b), 'the same seed gives the same sheet');
  let differ = false;
  for (let seed = 12; seed < 30 && !differ; seed++) differ = JSON.stringify(PR.pick(['lin-distribute'], D.problems, { seed, kindOf }, config)) !== JSON.stringify(a.slice(0, 1));
  ok(differ, 'another seed can give other problems');
  ok(a.length === 2 && a.every((g) => g.ids.length === config.perSkill), 'perSkill problems for each skill', a);
  const many = PR.pick(skills.slice(0, 20).map((s) => s.id), D.problems, { seed: 1, kindOf }, config);
  ok(many.length <= config.maxSkills, 'at most maxSkills skills', many.length);
  ok(PR.pick(['nope'], D.problems, {}, config).length === 0 && PR.pick([], D.problems, {}, config).length === 0, 'an unknown skill or none: nothing');
  const twice = PR.pick(['lin-distribute', 'lin-distribute'], D.problems, { seed: 5, kindOf }, config);
  ok(new Set([].concat(...twice.map((g) => g.ids))).size === [].concat(...twice.map((g) => g.ids)).length, 'no problem twice on one sheet');
}

// ---- 5. the answers: the engine finishes each printable problem with its worked lines, the key's answer the last
let checked = 0;
D.problems.forEach((p) => {
  if (config.skipKinds.indexOf(kindOf(p)) >= 0) return;
  const ans = PR.answer(p);
  if (!(ans && ans === p.solution[p.solution.length - 1])) { ok(false, p.id + ': the answer is the last worked line', ans); return; }
  checked++;
});
ok(checked > 900, 'every printable problem has its answer', checked);
ok(PR.answer(null) === '' && PR.answer({ solution: [] }) === '', 'no solution: no answer');

// ---- 6. plain ES5, no DOM, storage, clock or network
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'printpack.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\.\.\.[A-Za-z_\[]|\bclass\b|\basync\b/.test(code.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/\/(?:[^\/\\\n]|\\.)+\/[gimuy]*/g, '0')), 'printpack.js is plain ES5');
ok(!/document|window|localStorage|sessionStorage|fetch|XMLHttpRequest|Date\b|setTimeout|Math\.random/.test(code), 'printpack.js has no DOM, storage, clock, network or randomness of its own');

console.log(`Print pack: ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
