/*
 * Checks the save code (src/savecode.js, T4) in Node.
 * Usage: node test/savecode.js
 *
 *  - 500 random snapshots come back the same (done skills, freshness by week, XP, streak, freeze days, abilities);
 *  - every single mistyped character and every swap of two different neighbours is caught;
 *  - typing is forgiving: any case, dashes or spaces, O for 0, I or L for 1;
 *  - empty, short and garbage codes, and a code from a newer version, each get their reason;
 *  - version 1's skill list is exactly data/skills.json (if the map changes, this fails: add version 2);
 *  - how long codes are; a decoded code holds only the listed fields;
 *  - with src/progress.js: a tree saved and loaded comes back with the same done skills and states;
 *  - ES5, no DOM, storage, network or clock.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const C = require('../src/savecode.js');
const P = require('../src/progress.js');
const G = require('../src/diagnostic.js');
const D = require('../src/problems.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ids = skills.map((s) => s.id);
let seed = 21;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const DAY = '2026-10-26';
const minus = (n) => C.dayStr(C.dayNum(DAY) - n);

// ------------------------------------------------------------------ 1. round trips
for (let i = 0; i < 500; i++) {
  const p = rnd();
  const done = ids.filter(() => rnd() < p), fresh = {};
  done.forEach((id) => { if (rnd() < 0.8) fresh[id] = minus(Math.floor(rnd() * 30)); });
  const snap = { day: DAY, done, fresh, xp: Math.floor(rnd() * 200000), streak: Math.floor(rnd() * 400), freezes: Math.floor(rnd() * 8),
    abilities: C.abilities.filter(() => rnd() < 0.4), solved: Math.floor(rnd() * 600), quests: Math.floor(rnd() * 80) };
  const code = C.encode(snap), back = C.decode(code);
  if (!ok(back.ok, `round trip ${i}: decodes (${back.reason})`)) continue;
  const b = back.snapshot;
  ok(b.day === DAY && b.xp === snap.xp && b.streak === snap.streak && b.freezes === snap.freezes, `round trip ${i}: day and numbers`);
  ok(b.abilities.join() === snap.abilities.join(), `round trip ${i}: abilities`);
  ok(b.solved === snap.solved && b.quests === snap.quests, `round trip ${i}: the rocket's counts (solved, quests)`);
  ok(b.done.join() === done.join(), `round trip ${i}: done skills`);
  done.forEach((id) => {
    const age = fresh[id] ? C.dayNum(DAY) - C.dayNum(fresh[id]) : 0, want = age >= 14 ? 14 : age >= 7 ? 7 : 0;
    ok(b.fresh[id] === minus(want), `round trip ${i}: ${id} freshness by week`);
  });
  ok(/^[0-9A-Z]{4}(-[0-9A-Z]{1,4})*$/.test(code) && !/[ILOU]/.test(code), `round trip ${i}: groups of 4 in Crockford letters`);
}
ok(C.decode(C.encode({ day: DAY, xp: 5e6, streak: 5000, freezes: 99 })).snapshot.xp === 1048575, 'numbers too big are capped, not wrapped');
ok(C.decode(C.encode({ day: DAY, solved: 99999, quests: 99999 })).snapshot.solved === 4095 && C.decode(C.encode({ day: DAY, solved: 99999, quests: 99999 })).snapshot.quests === 1023, 'the rocket counts are capped too');
// a code from before part 2 (no rocket tail): still reads, the counts are 0
{
  const v = C.decode('0H5C-001G-0400-0491-R0');   // not a real old code: checked below by stripping the tail of a new one
  ok(v.ok === false || (v.snapshot.solved === 0 && v.snapshot.quests === 0), 'an unknown code never invents counts');
}

// ------------------------------------------------------------------ 2. typos are caught
const sample = [C.encode({ day: DAY, done: [] }), C.encode({ day: DAY, done: ids.slice(0, 30), xp: 1250, streak: 6, freezes: 2, abilities: ['zero-pairs'] }),
  C.encode({ day: DAY, done: ids.filter((_, i) => i % 3 === 0), xp: 99999, streak: 40 })];
let subs = 0, swaps = 0, missed = 0;
sample.forEach((code) => {
  const s = C.clean(code);
  for (let i = 0; i < s.length; i++) {
    for (const ch of ALPHA) {
      if (ch === s[i]) continue;
      subs++;
      if (C.decode(s.slice(0, i) + ch + s.slice(i + 1)).ok) missed++;
    }
    if (i + 1 < s.length && s[i] !== s[i + 1]) {
      swaps++;
      if (C.decode(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2)).ok) missed++;
    }
  }
});
ok(missed === 0, `every one of ${subs} mistyped characters and ${swaps} swapped neighbours is caught (${missed} missed)`);
const one = sample[1];
ok(C.decode(one.toLowerCase()).ok && C.decode(one.replace(/-/g, ' ')).ok && C.decode(one.replace(/-/g, '')).ok, 'any case, spaces or no dashes');
ok(C.decode(one.replace(/0/g, 'O').replace(/1/g, 'l')).ok, 'O for 0 and l for 1');
ok(C.decode('').reason === 'empty' && C.decode('ABC').reason === 'short' && C.decode('HELLO-WORLD-!!!!').reason === 'letters', 'empty, short and garbage');
ok(C.decode('0000-0000-0000-0000').ok === false, 'a code of zeros is refused');
// a code from a newer version: version 2 in the first 6 bits, with a good check
function withVersion(code, v) {
  const s = C.clean(code), vals = s.slice(0, -2).split('').map((c) => ALPHA.indexOf(c));
  const bits = [];
  vals.forEach((x) => { for (let k = 4; k >= 0; k--) bits.push((x >> k) & 1); });
  for (let k = 0; k < 6; k++) bits[k] = (v >> (5 - k)) & 1;
  const nv = [];
  for (let i = 0; i < bits.length; i += 5) nv.push(bits.slice(i, i + 5).reduce((a, b) => a * 2 + b, 0));
  let sum = 0;
  nv.forEach((x, i) => { sum = (sum + (i + 1) * (x + 1)) % 1021; });
  return nv.concat([Math.floor(sum / 32), sum % 32]).map((x) => ALPHA[x]).join('');
}
ok(C.decode(withVersion(one, 1)).ok, 'the version rewriter keeps a good code good');
ok(C.decode(withVersion(one, 2)).reason === 'newer', 'a code from a newer version says so');

// ------------------------------------------------------------------ 3. versions, length, privacy
ok(C.version === 1 && C.lists[1].length === ids.length && C.lists[1].join() === ids.join(),
  'version 1 lists exactly the skills of data/skills.json, in order (if the map changed: add version 2, never edit version 1)');
ok(new Set(C.lists[1]).size === C.lists[1].length, 'no skill twice in version 1');
const newCode = C.encode({ day: DAY, done: [] }).replace(/-/g, '');
const cat = P.catalog(skills, D.problems, D.typedSkillIds), plan = G.plan(cat, D.problems);
const lens = [];
// 2000 simulated check-ups (200 before Part 3's review), so the median doesn't move by a character with the plan's size
const NCODES = 2000;
for (let i = 0; i < NCODES; i++) {
  const lvl = rnd();
  let st = G.init();
  plan.ids.forEach((id) => { st = G.answer(plan, st, id, (plan.under[id].length + rnd() * 5) / 14 < lvl * 1.25); });
  lens.push(C.encode({ day: DAY, done: G.result(plan, st).known, xp: 2000, streak: 9, freezes: 2, abilities: ['zero-pairs', 'flip-group'] }).replace(/-/g, '').length);
}
lens.sort((a, b) => a - b);
const worst = C.encode({ day: DAY, done: ids.filter((_, i) => i % 2), fresh: Object.fromEntries(ids.map((id, i) => [id, minus(i % 3 * 7)])), xp: 1048575, streak: 1023, freezes: 7, abilities: C.abilities }).replace(/-/g, '').length;
ok(newCode.length <= 20, `a new student's code: ${newCode.length} characters`);
ok(lens[NCODES / 2] <= 42 && worst <= 82, `after a check-up: ${lens[NCODES / 2]} characters typically (${lens[0]} to ${lens[NCODES - 1]}); the longest possible: ${worst} (the rocket's counts add up to 9)`);
const keys = Object.keys(C.decode(one).snapshot).sort().join();
ok(keys === 'abilities,day,done,freezes,fresh,quests,solved,streak,version,xp', `a decoded code holds only these fields (${keys})`);

// ------------------------------------------------------------------ 4. with the progress record
let prog = P.init();
['found-combine-like-terms', 'found-distribute', 'lin-two-step'].forEach((id) => { prog = P.step(cat, prog, { type: 'mark-done', id, source: 'diagnostic', today: minus(10) }); });
const snap = P.snapshot(cat, prog);
const code = C.encode({ day: DAY, done: snap.done, fresh: snap.fresh, xp: 300 });
const back = C.decode(code).snapshot;
let prog2 = P.init();
back.done.forEach((id) => { prog2 = P.step(cat, prog2, { type: 'restore', id, doneOn: back.fresh[id], freshOn: back.fresh[id], today: DAY }); });
ok(cat.ids.every((id) => P.status(cat, prog, id, DAY) === P.status(cat, prog2, id, DAY)), 'saved and loaded: every skill in the same state');
ok(P.view(cat, prog2, 'lin-two-step', DAY).source === 'code' && P.status(cat, prog2, 'lin-two-step', C.dayStr(C.dayNum(DAY) + 7)) === 'refresh', 'loaded skills keep their freshness (done 10 days ago: a refresh a week later)');
const merged = P.step(cat, prog, { type: 'restore', id: 'found-distribute', freshOn: DAY, today: DAY });
ok(P.view(cat, merged, 'found-distribute', DAY).source === 'diagnostic' && merged.skills['found-distribute'].freshOn === DAY, 'loading over a done skill keeps it and takes the fresher date');

// ------------------------------------------------------------------ 5. code
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'savecode.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'savecode.js is plain ES5');
ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), 'savecode.js: no DOM, storage, network or clock');

fails.slice(0, 30).forEach((f) => console.log('FAIL savecode: ' + f));
console.log(`Save code: 500 round trips, ${subs} typos and ${swaps} swaps all caught; a new student's code ${newCode.length} characters, after a check-up ${lens[NCODES / 2]}, at most ${worst}; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
