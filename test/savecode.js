/*
 * Checks the save code (src/savecode.js, T4) in Node.
 * Usage: node test/savecode.js
 *
 *  - 500 random snapshots come back the same (done skills, freshness by week, XP, streak, freeze days, abilities, and
 *    since version 2 which skills still need a solve on a later day);
 *  - every version 1 code still loads (step C2): 500 random ones written by version 1's own writer (kept below, word for
 *    word) and three fixed ones, with their done skills done for good;
 *  - every single mistyped character and every swap of two different neighbours is caught, in both versions;
 *  - typing is forgiving: any case, dashes or spaces, O for 0, I or L for 1;
 *  - empty, short and garbage codes, and a code from a newer version, each get their reason;
 *  - the skill list of versions 1 and 2 is exactly data/skills.json (if the map changes, this fails: add a version);
 *  - how long codes are, next to version 1's; a decoded code holds only the listed fields;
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

// Version 1's writer, as src/savecode.js had it until step C2: the codes students wrote down before then
const encodeV1 = (snap) => {
  const list = C.lists[1], today = C.dayNum(snap.day), bits = [];
  const clamp = (n, max) => Math.max(0, Math.min(max, Math.floor(+n || 0)));
  const put = (to, v, n) => { for (let i = n - 1; i >= 0; i--) to.push((v >> i) & 1); };
  const gamma = (to, v) => { const n = Math.floor(Math.log2(v)); put(to, 0, n); put(to, v, n + 1); };
  const runs = (vals) => vals.reduce((a, v) => { if (a.length && a[a.length - 1].v === v) a[a.length - 1].n++; else a.push({ v, n: 1 }); return a; }, []);
  put(bits, 1, 6); put(bits, clamp(today, 4095), 12); put(bits, clamp(snap.xp, 1048575), 20); put(bits, clamp(snap.streak, 1023), 10); put(bits, clamp(snap.freezes, 7), 3);
  put(bits, (snap.abilities || []).reduce((m, a) => m | (1 << C.abilities.indexOf(a)), 0), 16);
  const done = list.map((id) => ((snap.done || []).indexOf(id) >= 0 ? 1 : 0)), dr = [];
  put(dr, done[0], 1);
  runs(done).forEach((r) => gamma(dr, r.n));
  if (dr.length < list.length) { put(bits, 1, 1); bits.push(...dr); } else { put(bits, 0, 1); bits.push(...done); }
  const fresh = list.filter((_, i) => done[i]).map((id) => { const f = snap.fresh && snap.fresh[id] ? today - C.dayNum(snap.fresh[id]) : 0; return f >= 14 ? 2 : f >= 7 ? 1 : 0; }), fr = [];
  runs(fresh).forEach((r) => { put(fr, r.v, 2); gamma(fr, r.n); });
  if (fr.length < fresh.length * 2) { put(bits, 1, 1); bits.push(...fr); } else { put(bits, 0, 1); fresh.forEach((v) => put(bits, v, 2)); }
  if (!snap.noTail) { put(bits, 1, 1); gamma(bits, clamp(snap.solved, 4095) + 1); gamma(bits, clamp(snap.quests, 1023) + 1); }   // (noTail: a code from before the rocket's counts)
  while (bits.length % 5) bits.push(0);
  const vals = [];
  for (let i = 0; i < bits.length; i += 5) vals.push(bits.slice(i, i + 5).reduce((a, b) => a * 2 + b, 0));
  return withCheck(vals).replace(/(.{4})(?=.)/g, '$1-');
};
const withCheck = (vals) => {
  let sum = 0;
  vals.forEach((x, i) => { sum = (sum + (i + 1) * (x + 1)) % 1021; });
  return vals.concat([Math.floor(sum / 32), sum % 32]).map((x) => ALPHA[x]).join('');
};

// ------------------------------------------------------------------ 1. round trips
for (let i = 0; i < 500; i++) {
  const p = rnd();
  const done = ids.filter(() => rnd() < p), fresh = {};
  done.forEach((id) => { if (rnd() < 0.8) fresh[id] = minus(Math.floor(rnd() * 30)); });
  const snap = { day: DAY, done, fresh, xp: Math.floor(rnd() * 200000), streak: Math.floor(rnd() * 400), freezes: Math.floor(rnd() * 8),
    abilities: C.abilities.filter(() => rnd() < 0.4), solved: Math.floor(rnd() * 600), quests: Math.floor(rnd() * 80) };
  // version 2: some of them still need a solve on a later day (their date is the day they were done)
  const q = [0, 0.1, 0.5, 1][i % 4];
  snap.again = done.filter(() => rnd() < q);
  const code = C.encode(snap), back = C.decode(code);
  if (!ok(back.ok && back.snapshot.version === 2, `round trip ${i}: decodes (${back.reason})`)) continue;
  const b = back.snapshot;
  ok(b.again.join() === snap.again.join(), `round trip ${i}: the skills still to be solved on a later day`);
  ok(C.encode(b) === code, `round trip ${i}: written again it is the same code`);
  // the same student's version 1 code (step C2: it was written down before): everything comes back, done for good
  const old = C.decode(encodeV1(snap)), o = old.snapshot || {};
  if (ok(old.ok && o.version === 1, `round trip ${i}: a version 1 code loads (${old.reason})`)) {
    ok(o.done.join() === done.join() && o.again.length === 0 && o.day === DAY && o.xp === snap.xp && o.streak === snap.streak && o.freezes === snap.freezes && o.abilities.join() === snap.abilities.join() &&
      o.solved === snap.solved && o.quests === snap.quests && done.every((id) => o.fresh[id] === minus(snap.fresh[id] ? Math.min(14, Math.floor((C.dayNum(DAY) - C.dayNum(fresh[id])) / 7) * 7) : 0)), `round trip ${i}: a version 1 code brings everything back, done for good`);
  }
  ok(b.day === DAY && b.xp === snap.xp && b.streak === snap.streak && b.freezes === snap.freezes, `round trip ${i}: day and numbers`);
  ok(b.abilities.join() === snap.abilities.join(), `round trip ${i}: abilities`);
  ok(b.solved === snap.solved && b.quests === snap.quests, `round trip ${i}: the rocket's counts (solved, quests)`);
  ok(b.done.join() === done.join(), `round trip ${i}: done skills`);
  done.forEach((id) => {
    // a skill still to be solved again: done on the code's day, or before it (the day before says enough)
    const age = fresh[id] ? C.dayNum(DAY) - C.dayNum(fresh[id]) : 0, want = snap.again.indexOf(id) >= 0 ? Math.min(age, 1) : age >= 14 ? 14 : age >= 7 ? 7 : 0;
    ok(b.fresh[id] === minus(want), `round trip ${i}: ${id} freshness by week`);
  });
  ok(/^[0-9A-Z]{4}(-[0-9A-Z]{1,4})*$/.test(code) && !/[ILOU]/.test(code), `round trip ${i}: groups of 4 in Crockford letters`);
}
ok(C.decode(C.encode({ day: DAY, xp: 5e6, streak: 5000, freezes: 99 })).snapshot.xp === 1048575, 'numbers too big are capped, not wrapped');
ok(C.decode(C.encode({ day: DAY, solved: 99999, quests: 99999 })).snapshot.solved === 4095 && C.decode(C.encode({ day: DAY, solved: 99999, quests: 99999 })).snapshot.quests === 1023, 'the rocket counts are capped too');
// a code from before part 2 (no rocket tail): still reads, the counts are 0
{
  const v = C.decode(encodeV1({ day: DAY, done: ids.slice(3, 9), xp: 120, streak: 2, noTail: true }));
  ok(v.ok && v.snapshot.solved === 0 && v.snapshot.quests === 0 && v.snapshot.done.join() === ids.slice(3, 9).join(), 'a code from before the rocket counts still loads, and never invents them');
}
// three version 1 codes as they stand in the docs and on paper: a new student's, one from docs/privacy/privacy-review.md, one with quests
{
  const read = ['0HCM-0000-0000-0408-TWDE', '0H60-00CG-0000-042M-V153-4J0J-W2MB-GKN', '0H84-0050-0CG0-06G1-2R4H-0T5'].map((c) => C.decode(c));
  ok(read.every((r) => r.ok && r.snapshot.version === 1 && r.snapshot.again.length === 0) && read.map((r) => r.snapshot.done.length).join() === '0,10,2', `three fixed version 1 codes still load (${JSON.stringify(read.map((r) => (r.ok ? r.snapshot.done.length : r.reason)))})`);
}

// ------------------------------------------------------------------ 2. typos are caught
const S30 = { day: DAY, done: ids.slice(0, 30), xp: 1250, streak: 6, freezes: 2, abilities: ['zero-pairs'] }, S47 = { day: DAY, done: ids.filter((_, i) => i % 3 === 0), xp: 99999, streak: 40 };
const sample = [C.encode({ day: DAY, done: [] }), C.encode(S30), C.encode(S47),
  // (step C2) a first session's code, one with skills still to be solved again, and version 1's codes of the same students
  C.encode({ day: DAY, done: ['found-combine-like-terms'], again: ['found-combine-like-terms'], xp: 192, streak: 1, solved: 7, quests: 1 }),
  C.encode({ ...S47, again: S47.done.filter((_, i) => i % 5 === 0), fresh: { [S47.done[0]]: minus(3), [S47.done[2]]: minus(9) } }),
  encodeV1({ day: DAY, done: [] }), encodeV1(S30), encodeV1(S47)];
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
// a code from a newer version: version 3 in the first 6 bits, with a good check (it was version 2 until step C2 made that one)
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
ok(C.decode(withVersion(one, 2)).ok, 'the version rewriter keeps a good code good');
ok(C.decode(withVersion(one, 3)).reason === 'newer', 'a code from a newer version says so');
// bits that make no sense under a good check never throw and never invent a skill (the zeros at the end are zeros)
{
  let odd = 0;
  for (let i = 0; i < 3000; i++) {
    const vals = [1].concat(Array.from({ length: 6 + Math.floor(rnd() * 30) }, () => Math.floor(rnd() * 32)));
    vals[1] &= 15;   // version 2 is 000010: the first character is 1 and the next one is under 16
    const r = C.decode(withCheck(vals));
    if (r.ok ? !(r.snapshot.version === 2 && r.snapshot.done.every((id) => ids.indexOf(id) >= 0) && C.decode(C.encode(r.snapshot)).ok) : r.reason !== 'typo') odd++;
  }
  ok(odd === 0, `3,000 made-up codes with a good check either read as a whole snapshot or say "typo" (${odd} did not)`);
}

// ------------------------------------------------------------------ 3. versions, length, privacy
// (step C2: version 2 is version 1's list with the later day added, so the two lists are one)
ok(C.version === 2 && C.lists[1].length === ids.length && C.lists[1].join() === ids.join() && C.lists[2].join() === C.lists[1].join(),
  'versions 1 and 2 list exactly the skills of data/skills.json, in order (if the map changed: add a version, never edit this list)');
ok(new Set(C.lists[1]).size === C.lists[1].length, 'no skill twice in the list');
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
ok(newCode.length <= 8, `a new student's code: ${newCode.length} characters`);
// step C2: a code grows by nothing for the students there are. Version 2 next to version 1 (its writer above), without the dashes
const bare = (c) => c.replace(/-/g, '').length, dates = (list, d) => Object.fromEntries(list.map((id) => [id, d]));
const ten = ids.filter((_, i) => [0, 1, 2, 4, 7, 10, 14, 15, 17, 18].indexOf(i) >= 0);
const TABLE = [['a new student', { day: DAY }, 0], ['after a first session', { day: DAY, done: [ids[17]], again: [ids[17]], xp: 192, streak: 1, solved: 7, quests: 1 }, 0],
  ['10 skills, 3 of them today', { day: DAY, done: ten, again: ten.slice(7), fresh: { ...dates(ten, minus(6)), ...dates(ten.slice(7), DAY) }, xp: 1450, streak: 6, freezes: 1, solved: 45, quests: 5, abilities: ['zero-pairs'] }, 0],
  ['all 141', { day: DAY, done: ids, xp: 16000, streak: 60, freezes: 2, solved: 600, quests: 60, abilities: C.abilities }, 0]]
  .map(([name, s, grow]) => ({ name, was: bare(encodeV1(s)), now: bare(C.encode(s)), grow }));
TABLE.forEach((r) => ok(r.now - r.was <= r.grow, `${r.name}: version 2 is ${r.now} characters, version 1 was ${r.was}`));
const stillAll = bare(C.encode({ day: DAY, done: ids, again: ids, xp: 16000, streak: 60, solved: 600, quests: 60, abilities: C.abilities }));
ok(stillAll <= 55, `all 141 still to be solved again (one bit more for each): ${stillAll} characters`);
ok(lens[NCODES / 2] <= 42 && worst <= 82, `after a check-up: ${lens[NCODES / 2]} characters typically (${lens[0]} to ${lens[NCODES - 1]}); the longest possible: ${worst} (the rocket's counts add up to 9)`);
const keys = Object.keys(C.decode(one).snapshot).sort().join();
// (step C2 adds `again`: which of the done skills still need a solve on a later day)
ok(keys === 'abilities,again,day,done,freezes,fresh,quests,solved,streak,version,xp', `a decoded code holds only these fields (${keys})`);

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

// a later day (step C2): a skill done by practice, saved the same day and loaded on that day, the next day and a week later
{
  const K = 'lin-two-step', NEXT = minus(-1), solveK = (s, key, today, opts) => P.step(cat, s, { type: 'solved', key, skills: [K], help: [], today }, opts);
  const plain = { config: { done: { credit: 'all', explanation: { need: false }, varied: { need: 0 }, spaced: { need: 0 } } } };
  const load = (sn, today) => { let s = P.init(); sn.done.forEach((id) => { s = P.step(cat, s, { type: 'restore', id, doneOn: sn.fresh[id] || sn.day, freshOn: sn.fresh[id] || sn.day, again: sn.again.indexOf(id) >= 0, today }); }); return s; };
  let s = back.done.filter((id) => id !== K).reduce((a, id) => P.step(cat, a, { type: 'mark-done', id, source: 'diagnostic', today: DAY }), P.init());
  cat.byId[K].prerequisites.forEach((id) => { s = P.step(cat, s, { type: 'mark-done', id, source: 'diagnostic', today: DAY }); });
  ['k1', 'k2', 'k3'].forEach((k) => { s = solveK(s, k, DAY, plain); });
  const day0 = P.snapshot(cat, s), codeOf = (x, day) => C.decode(C.encode({ day, ...P.snapshot(cat, x) })).snapshot;
  ok(P.status(cat, s, K, DAY) === 'today' && day0.again.join() === K && day0.fresh[K] === DAY, 'a skill done today goes into the code as still to be solved on a later day, the check-up\'s skills do not');
  const c0 = codeOf(s, DAY);
  ok(P.status(cat, load(c0, DAY), K, DAY) === 'today' && P.status(cat, load(c0, NEXT), K, NEXT) === 'refresh' && P.view(cat, load(c0, NEXT), K, NEXT).againNow === true, 'loaded the same day it is done today; loaded the next day it is ready for its last solve');
  // two codes of one finish typed in one visit, in both orders: neither is "solved again on a later day"
  const older = c0, newer = codeOf(load(c0, minus(-3)), minus(-3));
  const two = (x, y) => { let s = load(x, minus(-4)); y.done.forEach((id) => { s = P.step(cat, s, { type: 'restore', id, doneOn: y.fresh[id] || y.day, freshOn: y.fresh[id] || y.day, again: y.again.indexOf(id) >= 0, today: minus(-4) }); }); return P.status(cat, s, K, minus(-4)); };
  ok(newer.again.join() === K && two(older, newer) === 'refresh' && two(newer, older) === 'refresh', 'two of her codes typed in one visit, the older or the newer first: the skill still waits for its later day');
  // saved again two days later without that solve: the day it was done is not lost (never "done today" again)
  const later2 = codeOf(load(c0, minus(-2)), minus(-2)), again2 = load(later2, minus(-2));
  ok(later2.again.join() === K && later2.fresh[K] === minus(-1) && P.status(cat, again2, K, minus(-2)) === 'refresh', 'saved again two days later it is still from an earlier day, never "done today" again');
  const done2 = solveK(load(c0, NEXT), 'k9', NEXT, plain), c2 = codeOf(done2, NEXT);
  ok(P.status(cat, done2, K, NEXT) === 'done' && c2.again.length === 0 && P.status(cat, load(c2, NEXT), K, NEXT) === 'done', 'one solve with no help the next day, saved and loaded: done for good');
  const v1 = load(C.decode(encodeV1({ day: DAY, ...day0 })).snapshot, DAY);
  ok(P.status(cat, v1, K, DAY) === 'done', 'a version 1 code of the same skills: done, and no later day is asked for');
}

// ------------------------------------------------------------------ 5. code
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'savecode.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'savecode.js is plain ES5');
ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), 'savecode.js: no DOM, storage, network or clock');

fails.slice(0, 30).forEach((f) => console.log('FAIL savecode: ' + f));
console.log(`Save code lengths, version 1 then version 2: ${TABLE.map((r) => `${r.name} ${r.was} then ${r.now}`).join('; ')}`);
console.log(`Save code: 500 round trips, ${subs} typos and ${swaps} swaps all caught; a new student's code ${newCode.length} characters, after a check-up ${lens[NCODES / 2]}, at most ${worst}; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
