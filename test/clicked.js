/*
 * Checks the "did it click" record (src/clicked.js, V4) in Node.
 * Usage: node test/clicked.js
 *
 *  - which problems count and their kind: the practice set, typed problems, other verbs refused;
 *  - scripted visits: 3 problems of one kind (not varied), 3 varied plus the why question on try 1, the why question
 *    on try 2, each kind of help on its own, a flagged line fixed alone, the same problem twice, a repeat after help,
 *    a problem seen worked then typed, unfinished work; the later-day check is always "not yet";
 *  - when the why question is asked; config overrides; skill ids exist in data/skills.json;
 *  - privacy: 300 random typed problems through the record, and neither the state nor the summary holds any problem
 *    text; step() is pure.
 */
'use strict';
const S = require('../src/engine.js');
const C = require('../src/clicked.js');
const D = require('../src/problems.js');
const PC = require('../src/pictures-config.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const ids = new Set(skills.map((s) => s.id));
const prereqs = Object.fromEntries(skills.map((s) => [s.id, s.prerequisites || []]));
function visit(config) {
  const v = { st: C.init({ config }), n: 0 };
  v.send = (ev) => { const before = JSON.stringify(v.st); const r = C.step(v.st, ev); ok(JSON.stringify(v.st) === before, `step(${ev.type}) changed the state it was given`); v.st = r.state; return r; };
  v.problem = (text, extra) => { const id = ++v.n; v.send(Object.assign({ type: 'start', id, problem: 'custom', text, source: 'page' }, extra || {})); return id; };
  v.done = (text, extra, help) => { const id = v.problem(text, extra); (help || []).forEach((k) => v.send({ type: 'help', id, kind: k })); v.send({ type: 'check', id, flagged: false }); v.send({ type: 'finish', id }); return id; };
  v.sum = () => C.summary(v.st, { prereqs });
  return v;
}
const FLAT = ['Simplify 3x + 5 − x + 2', 'Simplify 2x − 5x + 4 − 6', 'Simplify 6x − 1 + x + 4'];
const MINUS = 'Simplify 7x + 8 − (4x − 4)', X2 = 'Simplify 4x − 2 + x² − x + 3x²';

// -------------------------------------------------------------------------------- 1. scope and kinds
const SCOPE = { 'expr-1': 'times-group', 'expr-5': 'minus-group', 'expr-7': 'negative-times-group', 'expr-13': 'flat', 'expr-14': 'flat', 'expr-15': 'flat-x2',
  // the V5 pilot
  'expr-16': 'flat', 'expr-17': 'flat', 'expr-18': 'flat', 'expr-19': 'flat', 'expr-20': 'flat-x2', 'expr-21': 'minus-group', 'expr-22': 'minus-group',
  'expr-23': 'negative-times-group', 'expr-24': 'minus-group', 'expr-25': 'minus-group' };
D.problems.forEach((p) => {
  const s = C.inScope(p.target || p.text);
  if (SCOPE[p.id]) ok(s.ok && s.shape === SCOPE[p.id], `scope: ${p.id} counts as ${SCOPE[p.id]} (${s.shape || s.reason})`);
  else if (p.pool) ok(!s.ok || ['flat', 'flat-x2', 'times-group', 'negative-times-group', 'minus-group'].includes(s.shape), `scope: pool ${p.id} has a known shape when it counts (${s.shape || s.reason})`);
  else ok(!s.ok, `scope: ${p.id} does not count (${s.shape})`);
});
[['Simplify (5x² + 4x − 4) − (2x² − x + 4)', 'minus-group'], ['Simplify −(x − 4) + 3x', 'minus-group'], ['Simplify −2(x − 4) + 3x', 'negative-times-group'],
  ['Simplify (2x + 3) + (x − 5)', 'flat'], ['Combine like terms: 3y + 2 − y', 'flat'], ['Simplify 2x + 3y − x', null], ['Simplify 0.5x + x', null], ['Simplify x³ + 2x³', null],
  ['Factor x² + 5x + 6', null], ['Solve 2x + 3 = 7', null]].forEach(([text, shape]) => {
  const s = C.inScope(text);
  ok(shape ? s.ok && s.shape === shape : !s.ok, `scope: ${text} → ${shape || 'out'} (${s.shape || s.reason})`);
});
ok(C.inScope('Simplify 3x + 5 − x + 2').sig === C.inScope('Simplify 3x+5-x+2').sig, 'scope: the same problem typed two ways is one problem');

// -------------------------------------------------------------------------------- 2. scripted visits
{
  const v = visit();
  FLAT.forEach((p) => v.done(p));
  v.send({ type: 'why', source: 'page', right: true, tries: 1 });
  let s = v.sum();
  ok(!s.part1 && s.withoutHelp === 3 && s.parts === 1, `one kind: 3 without help but not varied (${s.status})`);
  ok(/needs 2 kinds/.test(s.status), 'one kind: the status says what is missing');
  v.done(MINUS);
  s = v.sum();
  ok(s.part1 && s.part2 && s.parts === 2 && /^2 of 3 parts this visit/.test(s.status), `varied + why on try 1: 2 of 3 parts (${s.status})`);
  ok(/right on try 1 \(after a problem\)/.test(s.why), `why: ${s.why}`);
  ok(/^Later-day check: the teacher’s, on paper/.test(s.laterDay) && /Recheck on paper another day/.test(s.laterDay) && /does not remember students between visits/.test(s.laterDay),
    'the later-day check is the teacher’s, on paper, from the hand-off card (the app never does it)');
  ok(s.rows.length === 4 && s.rows[3].kind === 'a minus before parentheses' && s.rows[3].result === 'finished without help', 'rows: one per problem with its kind');
}
{
  const v = visit();
  v.done(FLAT[0]); v.done(MINUS); v.done(X2);
  v.send({ type: 'why', source: 'explore', right: true, tries: 2 });
  let s = v.sum();
  ok(s.part1 && !s.part2 && /counts only on try 1/.test(s.why), `why on try 2 does not count (${s.why})`);
  const v2 = visit({ clicked: { explanation: { counts: 'right' } } });
  v2.send({ type: 'why', source: 'explore', right: true, tries: 2 });
  ok(v2.sum().part2, 'config: explanation.counts right takes try 2');
  const v3 = visit();
  v3.send({ type: 'why', source: 'page', skipped: true });
  ok(/skipped/.test(v3.sum().why) && !v3.sum().part2, 'why: skipped');
  v3.send({ type: 'why', source: 'page', right: false, tries: 2 });
  ok(/reason shown after 2 tries/.test(v3.sum().why), 'why: the reason shown');
  ok(/not asked yet/.test(visit().sum().why), 'why: not asked yet');
}
{
  // each kind of help on its own makes the problem "with help"; a flagged line fixed alone does not
  PC.clicked.helpKinds.forEach((k) => {
    const v = visit();
    v.done(FLAT[0], {}, [k]);
    ok(v.sum().withoutHelp === 0 && v.sum().rows[0].result === 'finished with help', `help ${k} alone makes it with help`);
  });
  const v = visit(), id = v.problem(FLAT[0]);
  v.send({ type: 'check', id, flagged: true }); v.send({ type: 'check', id, flagged: false }); v.send({ type: 'finish', id });
  ok(v.sum().withoutHelp === 1 && /fixed 1 flagged check alone/.test(v.sum().rows[0].help), 'a flagged line fixed alone is still without help');
  const v2 = visit({ clicked: { helpKinds: PC.clicked.helpKinds.concat(['flagged']) } }), id2 = v2.problem(FLAT[0]);
  v2.send({ type: 'check', id: id2, flagged: true }); v2.send({ type: 'finish', id: id2 });
  ok(v2.sum().withoutHelp === 0, 'config: flagged in helpKinds counts a flagged line as help');
  const v3 = visit({ clicked: { helpKinds: ['card'] } });
  v3.done(FLAT[0], {}, ['hint-1']);
  ok(v3.sum().withoutHelp === 1, 'config: helpKinds without hints');
}
{
  // the same problem twice counts once; a repeat after help doesn't count; seen worked then typed doesn't count
  const v = visit();
  v.done(FLAT[0]); v.done('Simplify 3x+5-x+2');
  ok(v.sum().withoutHelp === 1, 'the same problem twice counts once');
  const v2 = visit();
  v2.done(FLAT[0], {}, ['hint-1']); v2.done(FLAT[0]);
  ok(v2.sum().withoutHelp === 0 && /seen with help earlier/.test(v2.sum().rows[1].result), 'a repeat after help does not count');
  const v3 = visit({ clicked: { sameProblemAfterHelp: 'counts' } });
  v3.done(FLAT[0], {}, ['hint-1']); v3.done(FLAT[0]);
  ok(v3.sum().withoutHelp === 1, 'config: sameProblemAfterHelp counts');
  const v4 = visit();
  v4.problem(MINUS, { problem: 'path', source: 'path', level: 2, stage: 'worked', skills: ['found-distribute-negative', 'found-combine-like-terms'] });
  v4.done(MINUS);
  ok(v4.sum().withoutHelp === 0 && v4.sum().rows[0].result === 'worked example', 'a problem seen worked, then typed, does not count');
  ok(v4.sum().rows[0].where === 'Level 3 Watch' && v4.sum().rows[0].problem === 'path', 'path rows say the level and stage');
  const v5 = visit();
  v5.done(FLAT[1], { problem: 'path', source: 'path', level: 0, stage: 'partial' });
  ok(v5.sum().withoutHelp === 0 && /line 1 done for them/.test(v5.sum().rows[0].help), 'a Finish problem is with help');
  const v5b = visit();
  v5b.done(FLAT[1], { problem: 'path', source: 'path', level: 2, stage: 'partial', prefilled: false });
  ok(v5b.sum().withoutHelp === 1 && v5b.sum().rows[0].help === 'none', 'a Finish problem with nothing done for the student is the student\'s own');
  const v6 = visit(), id6 = v6.problem(FLAT[2]);
  v6.send({ type: 'check', id: id6, flagged: true });
  ok(v6.sum().rows[0].result === 'not finished' && v6.sum().withoutHelp === 0, 'unfinished work');
  // review finding 12-8: a problem opened (a topic tab picks its first problem by itself) and never checked, with no
  // help, is not a row and not "not finished" for its skills; the next problem is row 1; help alone keeps the row
  const v6b = visit();
  v6b.problem('Simplify 3(x − 4) + 2x', { problem: 'expr-1', skills: ['found-distribute', 'found-combine-like-terms'] });
  v6b.done(FLAT[0], { problem: 'expr-13', skills: ['found-combine-like-terms'] });
  const s6b = v6b.sum(), dist = s6b.bySkill.filter((b) => b.skill === 'found-distribute' && b.depth === 0)[0];
  ok(s6b.rows.length === 1 && s6b.rows[0].problem === 'expr-13' && s6b.rows[0].n === 1, '12-8: an opened, untried problem makes no row; the next problem is row 1 (' + JSON.stringify(s6b.rows.map((r) => r.n + ':' + r.problem)) + ')');
  ok(!dist && s6b.bySkill.filter((b) => b.skill === 'found-combine-like-terms' && b.depth === 0)[0].notFinished === 0, '12-8: an opened, untried problem counts as "not finished" for no skill');
  const v6c = visit(), id6c = v6c.problem(FLAT[1]);
  v6c.send({ type: 'help', id: id6c, kind: 'hint-1' });
  ok(v6c.sum().rows.length === 1 && v6c.sum().rows[0].result === 'not finished', '12-8: a problem with help and no check stays a row, not finished');
  const v7 = visit();
  v7.problem('Solve 2x + 3 = 7');
  ok(v7.sum().rows.length === 0 && v7.st.attempts.length === 0, 'an equation is not recorded');
  v7.send({ type: 'finish', id: 1 }); v7.send({ type: 'help', id: 99, kind: 'card' });
  ok(v7.st.attempts.length === 0, 'events for unknown attempts change nothing');
}
{
  // when the why question is asked
  const v = visit(), a = v.done(FLAT[0]);
  ok(C.whyDue(v.st, a), 'whyDue: after a finish without help');
  const b = v.done(FLAT[1], {}, ['hint-1']);
  ok(!C.whyDue(v.st, b), 'whyDue: not after a finish with help');
  v.send({ type: 'whyAsked', id: a }); v.send({ type: 'whyAsked', id: a });
  const c = v.done(FLAT[2]);
  ok(!C.whyDue(v.st, c), 'whyDue: at most 2 asks per visit');
  const v2 = visit(), d = v2.done(FLAT[0]);
  v2.send({ type: 'why', source: 'explore', right: true, tries: 1 });
  ok(!C.whyDue(v2.st, d), 'whyDue: not once an explanation counts');
  ok(!C.whyDue(visit({ clicked: { explanation: { ask: false } } }).st, 1), 'config: explanation.ask false');
}
{
  // config overrides of the main rule
  const v = visit({ clicked: { need: 2 } });
  v.done(FLAT[0]); v.done(MINUS);
  ok(v.sum().part1, 'config: need 2');
  const v2 = visit({ clicked: { varied: { distinctShapes: 1 } } });
  FLAT.forEach((p) => v2.done(p));
  ok(v2.sum().part1, 'config: distinctShapes 1');
  const v3 = visit({ clicked: { varied: { mustInclude: ['minus-group'] } } });
  v3.done(FLAT[0]); v3.done(FLAT[1]); v3.done(X2);
  ok(!v3.sum().part1 && /including a minus before parentheses/.test(v3.sum().status), 'config: mustInclude needs the minus kind');
  v3.done(MINUS);
  ok(v3.sum().part1, 'config: and takes it');
}
{
  // skills: by skill rows, prerequisites, quick checks
  const v = visit();
  v.done(FLAT[0], { problem: 'expr-13', skills: ['found-combine-like-terms'] });
  v.done(X2, { problem: 'expr-15', skills: ['expr-poly-standard-form'] }, ['card']);
  v.send({ type: 'prereq', item: 'integer-subtraction', skill: 'found-integer-add-sub', label: 'What is 5 − 8?', right: false, source: 'explore' });
  const s = v.sum(), row = (id, d) => s.bySkill.find((b) => b.skill === id && (d == null || b.depth === d));
  ok(row('found-combine-like-terms', 0).without === 1 && row('expr-poly-standard-form', 0).withHelp === 1, 'by skill: counts per skill id');
  ok(row('found-integer-add-sub', 1) && row('found-integer-add-sub', 1).checks === '“What is 5 − 8?”: not yet', 'by skill: the quick check under the skill it supports');
  ok(row('found-combine-like-terms', 1) && row('found-combine-like-terms', 1).under === 'expr-poly-standard-form' && row('found-combine-like-terms', 1).practiced, 'by skill: a prerequisite that was practiced');
  s.bySkill.forEach((b) => ok(ids.has(b.skill), `by skill: ${b.skill} is in data/skills.json`));
  s.rows.forEach((r) => r.skills.forEach((id) => ok(ids.has(id), `rows: ${id} is in data/skills.json`)));
  Object.keys(PC.clicked.shapeSkills).forEach((k) => {
    ok(C.shapes.includes(k), `config: shapeSkills ${k} is a kind`);
    PC.clicked.shapeSkills[k].forEach((id) => ok(ids.has(id), `config: shapeSkills ${k} → ${id} is in data/skills.json`));
  });
  PC.fading.levels.forEach((L) => L.skills.forEach((id) => ok(ids.has(id), `config: fading level ${L.id} skill ${id} is in data/skills.json`)));
  const vs = visit();
  vs.done('Simplify −2(x − 4) + 3x');
  ok(vs.sum().rows[0].skills.join() === 'found-distribute-negative,found-combine-like-terms', 'a typed problem gets the skills of its kind');
}

// -------------------------------------------------------------------------------- 3. privacy
{
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const v = visit(), texts = [];
  for (let i = 0; i < 300; i++) {
    const a = 2 + Math.floor(rnd() * 17), b = 1 + Math.floor(rnd() * 29), c = 1 + Math.floor(rnd() * 13), d = 11 + Math.floor(rnd() * 80);
    const body = rnd() < 0.5 ? `${a}x + ${b} - ${c}x - ${d}` : `${a}x - (${c}x - ${d}) + ${b}`, text = 'Simplify ' + body;
    texts.push(body);
    const id = v.problem(text);
    if (rnd() < 0.3) v.send({ type: 'help', id, kind: 'hint-1' });
    v.send({ type: 'check', id, flagged: rnd() < 0.3 });
    if (rnd() < 0.7) v.send({ type: 'finish', id });
  }
  const dump = JSON.stringify(v.st) + JSON.stringify(v.sum());
  let leaks = 0;
  texts.forEach((b) => { [b, S.normalize(b), S.terms(b).normalized].forEach((x) => { if (dump.includes(x)) leaks++; }); });
  ok(leaks === 0, `privacy: no typed problem text in the record or its summary (${leaks} found)`);
  ok(!/Simplify|\d+x [+-] \d+/.test(dump), 'privacy: no problem or line text at all');
  const keys = new Set();
  v.st.attempts.forEach((a) => Object.keys(a).forEach((k) => keys.add(k)));
  ok([...keys].sort().join() === 'checks,finished,flagged,help,id,level,n,problem,shape,sig,skills,source,stage', `privacy: only these fields per attempt (${[...keys].sort().join()})`);
}

fails.forEach((f) => console.log('FAIL clicked: ' + f));
console.log(`Did it click: ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
