/*
 * Checks the card code (src/cardcode.js, ideas step 6) in Node.
 * Usage: node test/cardcode.js
 *
 *  1. the lists: every skill of data/skills.json and every mistake of the catalog has a number; every flag and move of
 *     the handoff config (src/tree-config.js) and of src/progress.js has a place and English words; the flags in
 *     handoff()'s order;
 *  2. round trips: 20,000 random cards come back the same (as normalize() gives them), and so do the cards of 3,000
 *     random visits through src/progress.js handoff(), whose items match handoff().short;
 *  3. every single mistyped character and every swap of two different neighbours is caught (on 400 codes), and a
 *     dropped or added character nearly always;
 *  4. forgiving input (any case, dashes, spaces, O for 0, I or L for 1) and each reason ('empty', 'short', 'letters',
 *     'typo', 'savecode', 'newer'); a save code never reads as a card code, nor a card code as a save code;
 *  5. a privacy fuzz: a decoded card holds only the listed fields, skill ids, mistake ids, the listed codes, whole
 *     counts and true / false; names, problem text, work, dates and class codes given to it never come back;
 *  6. the words: the renderer's items on hand cases (the student page's words) and draw() on a small stand-in DOM;
 *  7. how long codes are (printed): nothing 4 characters, a typical card under 20, the longest at most 45;
 *  8. ES5, and nothing on the module that stores, sends or reads a clock;
 *  9. "Started, not finished" (Step Q15): codes made before it (version 2, by the module of that day) read the same and a
 *     card with nothing unfinished still makes the very same code; the new field comes back; its line comes first.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const CC = require('../src/cardcode.js');
const SC = require('../src/savecode.js');
const P = require('../src/progress.js');
const CFG = require('../src/tree-config.js');
const D = require('../src/problems.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ids = skills.map((s) => s.id);
const MIST = D.mistakes.map((m) => m.id);
const HC = CFG.handoff;
let seed = 61;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (list) => list[Math.floor(rnd() * list.length)];
const some = (list, p, max) => { const out = []; list.forEach((x) => { if (rnd() < p && (max == null || out.length < max) && out.indexOf(x) < 0) out.push(x); }); return out; };
const int = (max) => Math.floor(rnd() * (max + 1));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const raw = (code) => code.replace(/-/g, '');

// ------------------------------------------------------------------ 1. the lists
const L = CC.lists;
ok(same(L.skills, SC.lists[1]) && ids.every((id) => L.skills.indexOf(id) >= 0) && L.skills.length <= 256, 'every skill of the map has a number (the save code\'s frozen version 1 list), at most 256');
ok(MIST.every((id) => L.mistakes.indexOf(id) >= 0), 'every mistake of the catalog has a number: a new one goes at the end of MISTAKES (missing: ' + MIST.filter((id) => L.mistakes.indexOf(id) < 0).join(', ') + ')');
ok(new Set(L.mistakes).size === L.mistakes.length && L.mistakes.length <= 128, 'the mistakes are listed once each, at most 128 (7 bits)');
ok(L.mistakes.every((id) => MIST.indexOf(id) >= 0), 'every listed mistake is still in the catalog (a mistake taken out keeps its number; say so here when that happens)');
const moveCodes = Array.from(new Set(Object.values(HC.moves)));
ok(moveCodes.every((m) => L.moves.indexOf(m) >= 0) && L.moves.length <= 15, 'every move of handoff.moves has a number (0 is none), at most 15 (4 bits): missing ' + moveCodes.filter((m) => L.moves.indexOf(m) < 0).join(', '));
ok(L.moves.every((m) => typeof CC.words.moves[m] === 'string' && CC.words.moves[m].length > 10), 'every move has its English words');
const orderFlags = HC.order.filter((f) => f !== 'default');
ok(orderFlags.every((f) => L.flags.indexOf(f) >= 0) && L.flags.every((f) => typeof CC.words.flags[f] === 'string'), 'every flag of handoff.order has a bit and its English words');
// the flags in the order src/progress.js handoff() pushes them, so a decoded card says them in the student's order
const progSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'progress.js'), 'utf8');
const pushed = (progSrc.slice(progSrc.indexOf('function flagsFor'), progSrc.indexOf('function suggestFor')).match(/flags\.push\('([a-z-]+)'\)/g) || []).map((m) => m.slice(12, -2));
ok(same(pushed, L.flags), 'the flags in handoff()\'s order (' + pushed.join(', ') + ')');
ok(same(L.reasons, ['missed', 'not-sure', 'new']) && L.reasons.every((r) => typeof CC.words.reasons[r] === 'string'), 'the check-up\'s three reasons, with words');

// ------------------------------------------------------------------ 2. round trips
function randomCard() {
  const c = { totals: { alone: int(rnd() < 0.9 ? 8 : 400), helped: int(5), answerOnly: 0 }, exit: null };
  c.totals.answerOnly = int(c.totals.alone);
  if (rnd() < 0.3) c.exit = { id: pick(ids), ok: rnd() < 0.5 };
  if (rnd() < 0.6) {
    if (rnd() < 0.6) {
      const flags = L.flags.filter(() => rnd() < 0.3);
      if (!flags.length) flags.push(pick(L.flags));
      c.focus = { id: pick(ids), source: 'flagged', flags, move: rnd() < 0.95 ? pick(L.moves) : null, n: flags.indexOf('same-mistake') >= 0 ? 3 + int(6) : null,
        gaps: flags.indexOf('prerequisite-gap') >= 0 ? some(ids.filter((x) => /^found-/.test(x)), 0.1, 3) : [] };
    } else c.focus = { id: pick(ids), source: 'checkup', reason: pick(L.reasons), from: rnd() < 0.5 ? pick(ids) : null, move: pick(L.moves) };
  } else c.focus = null;
  const times = rnd() < 0.85 ? 2 : 1 + int(4);
  c.repeats = some(L.mistakes, 0.03, 3).map((id) => { const n = times + int(5); return { id, n, alone: int(n) }; });
  c.times = c.repeats.length ? times : null;
  c.repeatsMore = c.repeats.length === 3 && rnd() < 0.5 ? 1 + int(4) : 0;
  c.recheck = some(ids, 0.02, 3);
  c.credited = c.recheck.filter(() => rnd() < 0.3);
  c.recheckMore = c.recheck.length === 3 && rnd() < 0.5 ? 1 + int(20) : 0;
  c.unfinished = rnd() < 0.4 ? { n: 1 + int(4), mistake: rnd() < 0.85 ? pick(L.mistakes) : null } : null;
  return c;
}
let rtBad = 0, rtFirst = null, normBad = 0, groupsBad = 0;
const lengths = [];
for (let i = 0; i < 20000; i++) {
  const c = randomCard(), code = CC.encode(c), back = CC.decode(code), want = CC.normalize(c);
  if (!same(CC.normalize(want), want)) normBad++;
  if (!back.ok || !same(back.card, want) || !same(want, c)) { rtBad++; if (!rtFirst) rtFirst = { c, code, back, want }; }
  if (!/^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4})*(-[0-9A-HJKMNP-TV-Z]{1,3})?$/.test(code)) groupsBad++;
  lengths.push(raw(code).length);
}
ok(rtBad === 0, '20,000 random cards come back exactly as given (' + rtBad + ' did not; first: ' + JSON.stringify(rtFirst) + ')');
ok(normBad === 0, 'normalize() of a normalized card changes nothing');
ok(groupsBad === 0, 'every code is Crockford base32 in groups of 4 with dashes');

// with src/progress.js: random visits, their handoff(), the page's card() and the closed card's own items
const cat = P.catalog(skills, D.problems, D.typedSkillIds);
const units = Object.fromEntries(skills.map((s) => [s.id, s.unit]));
const DAY = '2026-12-13';
const send = (state, ev) => P.step(cat, state, Object.assign({ today: DAY }, ev));
const open = cat.ids.filter((id) => cat.byId[id].canFinish);
const gapOf = (id) => some(ids.filter((x) => units[x] === 'foundations' && x !== id), 0.05, 2);
let visitBad = 0, visitFirst = null, kinds = { flagged: 0, cleared: 0, checkup: 0, repeats: 0, more: 0, exit: 0, unfinished: 0 };
const visitLengths = [];
for (let v = 0; v < 3000; v++) {
  let s = P.init();
  const calm = rnd() < 0.35;   // a visit with nothing flagged: every problem tried is solved, no spot came up
  // a visit with the check-up only (no problem worked yet): its starting point fills the focus slot (version 1's K09:
  // handoff.short.checkupFocus 'before-work')
  const qcOnly = rnd() < 0.12;
  const touched = some(open, 0.02, 6);
  if (!touched.length) touched.push(pick(open));
  for (let k = 0; k < (qcOnly ? 0 : 1 + int(8)); k++) {
    const id = pick(touched), key = 'p' + v + ':' + k, help = rnd() < 0.3 ? [{ kind: 'hint-' + (1 + int(4)), asked: true }] : [];
    s = send(s, { type: 'attempt', key, skills: [id] });
    if (!calm && rnd() < 0.4) s = send(s, { type: 'flagged', key, skills: [id] });
    if (calm || rnd() < 0.7) s = send(s, { type: 'solved', key, skills: [id], help });
    if (rnd() < 0.15) s = send(s, { type: 'mark-done', id, source: 'practice' });
  }
  const cameUp = {};
  touched.forEach((id) => { if (!calm && !qcOnly && rnd() < 0.5) { cameUp[id] = {}; some(MIST, 0.04, 3).forEach((m) => { const n = 1 + int(4); cameUp[id][m] = { n, alone: int(n), home: rnd() < 0.3 ? pick(ids) : id, cleared: rnd() < 0.3 }; }); } });
  const extra = { cameUp, units, rapid: !calm && rnd() < 0.2 ? { [pick(touched)]: 3 + int(2) } : {}, guessing: !calm && rnd() < 0.1 ? { [pick(touched)]: 1 } : {},
    warmups: !calm && rnd() < 0.2 ? [{ skill: pick(touched), mistake: pick(MIST), cleared: rnd() < 0.5 }] : [] };
  if (qcOnly || rnd() < 0.4) extra.checkup = { right: some(ids, 0.03), credited: some(ids, 0.05), startHere: some(open, 0.03, 3).map((id) => ({ id, reason: pick(L.reasons), from: rnd() < 0.5 ? pick(ids) : undefined })) };
  if (rnd() < 0.2) extra.exit = { id: pick(touched), ok: rnd() < 0.5 };
  if (rnd() < 0.2) extra.recheck = some(ids, 0.02, 4);
  if (!qcOnly && rnd() < 0.4) extra.unfinished = touched.slice(0, 1 + int(2)).map((id) => ({ skill: id, mistakes: some(MIST, 0.03, 3) }));
  const d = P.handoff(cat, s, extra, { today: DAY });
  const gaps = {};
  const c = CC.card(d, { times: HC.short.repeatMistake.times, gaps: (id) => (gaps[id] = gaps[id] || gapOf(id)) });
  const code = CC.encode(c), back = CC.decode(code), S = d.short;
  const focusRow = S.focus && d.rows.find((r) => r.id === S.focus.id);
  const most = focusRow ? Math.max(0, ...focusRow.mistakes.map((m) => m.n)) : 0;
  const good = back.ok && same(back.card, c) &&
    same(c.totals, S.totals) && same(c.unfinished, S.unfinished) && same(c.exit, S.exit) && same(c.repeats, S.repeats) && c.repeatsMore === S.repeatsMore && same(c.recheck, S.recheck) && c.recheckMore === S.recheckMore &&
    same(c.credited, S.recheck.filter((id) => d.checkup && d.checkup.credited.indexOf(id) >= 0)) &&
    (S.focus ? c.focus.id === S.focus.id && c.focus.source === S.focus.source && c.focus.move === S.focus.move &&
      (S.focus.source !== 'checkup' ? same(c.focus.flags, S.focus.flags) && c.focus.n === (S.focus.flags.indexOf('same-mistake') >= 0 ? most : null) &&
        same(c.focus.gaps, S.focus.flags.indexOf('prerequisite-gap') >= 0 ? gaps[S.focus.id] : []) :
        c.focus.reason === S.focus.reason && c.focus.from === (S.focus.from || null)) : c.focus === null) &&
    CC.items(back.card, { name: (x) => x, label: (x) => x }).length === S.items;
  if (!good) { visitBad++; if (!visitFirst) visitFirst = { short: S, card: c, back }; }
  if (S.focus) kinds[S.focus.source]++;
  if (S.repeats.length) kinds.repeats++;
  if (S.recheckMore || S.repeatsMore) kinds.more++;
  if (S.exit) kinds.exit++;
  if (S.unfinished) kinds.unfinished++;
  visitLengths.push(raw(code).length);
}
ok(visitBad === 0, '3,000 random visits: the card holds handoff().short (and the focus row\'s count, the gaps, the credited skills), its items are short.items, and its code comes back the same (' + visitBad + ' did not; first: ' + JSON.stringify(visitFirst) + ')');
console.log('random visits: ' + JSON.stringify(kinds) + ' (focus by source, with repeats, with "n more", with an exit question, with a problem not finished)');
ok(kinds.flagged > 100 && kinds.cleared > 20 && kinds.checkup > 50 && kinds.repeats > 100 && kinds.more > 20 && kinds.exit > 100 && kinds.unfinished > 500, 'the visits reach every kind of item: ' + JSON.stringify(kinds));

// ------------------------------------------------------------------ 3. typos and swaps
let subMissed = 0, subTried = 0, swapMissed = 0, swapTried = 0, dropPassed = 0, dropTried = 0, addPassed = 0, addTried = 0, firstMiss = null;
for (let i = 0; i < 400; i++) {
  const code = raw(CC.encode(randomCard()));
  for (let p = 0; p < code.length; p++) {
    for (const ch of ALPHA) {
      if (ch === code[p]) continue;
      subTried++;
      const t = code.slice(0, p) + ch + code.slice(p + 1);
      if (CC.decode(t).ok) { subMissed++; if (!firstMiss) firstMiss = code + ' -> ' + t; }
    }
    if (p + 1 < code.length && code[p] !== code[p + 1]) {
      swapTried++;
      if (CC.decode(code.slice(0, p) + code[p + 1] + code[p] + code.slice(p + 2)).ok) { swapMissed++; if (!firstMiss) firstMiss = code + ' swap ' + p; }
    }
    dropTried++;
    if (CC.decode(code.slice(0, p) + code.slice(p + 1)).ok) dropPassed++;
    addTried++;
    if (CC.decode(code.slice(0, p) + pick(ALPHA.split('')) + code.slice(p)).ok) addPassed++;
  }
}
console.log('typos: ' + subTried + ' mistyped characters and ' + swapTried + ' swaps tried, ' + (subMissed + swapMissed) + ' read; ' + dropPassed + ' of ' + dropTried + ' dropped and ' + addPassed + ' of ' + addTried + ' added characters still read');
ok(subMissed === 0 && subTried > 100000, 'every one mistyped character is caught (' + subTried + ' tried; ' + (firstMiss || '') + ')');
ok(swapMissed === 0 && swapTried > 4000, 'every swap of two different neighbours is caught (' + swapTried + ' tried)');
ok(dropPassed / dropTried < 0.01 && addPassed / addTried < 0.01, 'a dropped or an added character is caught nearly always: ' + dropPassed + ' of ' + dropTried + ' dropped and ' + addPassed + ' of ' + addTried + ' added still read');

// ------------------------------------------------------------------ 4. forgiving input and the reasons
const typical = { totals: { alone: 3, helped: 1, answerOnly: 0 }, exit: null, focus: { id: 'lin-distribute', source: 'flagged', flags: ['same-mistake'], move: 'redo-aloud', n: 3, gaps: [] },
  repeats: [{ id: 'distribute-negative', n: 3, alone: 1 }], times: 2, repeatsMore: 0, recheck: ['lin-two-step'], credited: [], recheckMore: 0 };
const tc = CC.encode(typical);
const looser = [tc.toLowerCase(), raw(tc), tc.replace(/-/g, ' '), ' ' + tc + ' ', tc.replace(/0/g, 'O').replace(/1/g, 'l'), tc.replace(/1/g, 'I'), tc.replace(/-/g, '–')];
ok(looser.every((x) => CC.decode(x).ok && same(CC.decode(x).card, CC.normalize(typical))), 'forgiving: any case, no dashes, spaces, O for 0, I or L for 1, a long dash');
// a line copied from the student's screen keeps its label ("Card code: …"): the label is taken off first (review: a copied
// code did not read)
const labeled = ['Card code: ' + tc, 'card code ' + raw(tc), '  CARD CODE:' + tc + '\n', 'Card code:' + tc.toLowerCase(), 'Card Code - ' + tc];
ok(labeled.every((x) => CC.decode(x).ok && same(CC.decode(x).card, CC.normalize(typical))), 'a line copied with its label ("Card code: …") reads: ' + labeled.filter((x) => !CC.decode(x).ok).join(' | '));
ok(CC.decode('Card code: ').reason === 'empty' && CC.decode('code card: ' + tc).reason === 'letters' && CC.decode('the card code ' + tc).reason === 'typo', 'the label alone is an empty box; other words in front still do not read');
ok(CC.decode('').reason === 'empty' && CC.decode('  - ').reason === 'empty' && CC.decode(null).reason === 'empty', 'an empty box: "empty"');
ok(CC.decode('7K').reason === 'short' && CC.decode('7KH').reason === 'short', 'fewer than 4 characters: "short"');
ok(CC.decode('7KH!').reason === 'letters' && CC.decode('ABCU-1234').reason === 'letters' && CC.decode('Code: 7KHD').reason === 'letters', 'a character a code never has (U, !, a colon): "letters"');
ok(CC.decode('0000-0000').reason === 'typo' && CC.decode(raw(tc).slice(0, -1) + (raw(tc).slice(-1) === '0' ? '1' : '0')).reason === 'typo', 'a code whose check does not add up: "typo"');
const saved = SC.encode({ day: '2026-12-13', done: ['lin-two-step', 'found-gcf'], fresh: {}, xp: 40, streak: 2, freezes: 0, abilities: [], solved: 3, quests: 0 });
ok(CC.decode(saved).reason === 'savecode' && CC.decode(saved.toLowerCase()).reason === 'savecode', 'a save code typed in the card box: "savecode", so the teacher is told which code it is');
let crossRead = 0;
for (let i = 0; i < 2000; i++) { const c = CC.encode(randomCard()); if (SC.decode(c).ok) crossRead++; }
for (let i = 0; i < 500; i++) { const s = SC.encode({ day: '2026-12-13', done: some(ids, rnd()), fresh: {}, xp: int(9000), streak: int(30), freezes: int(3), abilities: [], solved: int(90), quests: int(9) }); if (CC.decode(s).ok) crossRead++; }
ok(crossRead === 0, 'a card code never reads as a save code, nor a save code as a card code (the checks start apart)');
// a code of a later format: version 4 in the first bits, with a check that adds up, is "newer" (3 is today's for a card
// with a problem started and not finished, 2 for every other card; a version-1 code still reads)
function rawCode(bits) {
  while (bits.length % 5) bits.push(0);
  const vals = [];
  for (let i = 0; i < bits.length; i += 5) vals.push(parseInt(bits.slice(i, i + 5).join(''), 2));
  let sum = 509;
  vals.forEach((v, i) => { sum = (sum + (i + 1) * (v + 1)) % 1021; });
  return vals.concat([Math.floor(sum / 32), sum % 32]).map((v) => ALPHA[v]).join('');
}
ok([[1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1]].every((v) => CC.decode(rawCode(v.concat([1, 1, 1, 0, 0, 1, 1]))).reason === 'newer'), 'a later format (version 4 to 7): "newer"');
ok(CC.version === 3 && CC.decode(rawCode([0, 1, 1, 1, 1, 1, 0, 0, 1, 1])).reason === 'typo' && CC.decode(rawCode([0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0])).ok,
  'the smallest version-3 code by hand: one problem not finished, no mistake; without its last field it does not read');
ok(CC.decode(rawCode([0, 1, 0, 1, 1, 1, 0, 0, 1, 1])).ok, 'the smallest version-2 code by hand (nothing on the card) reads');
ok(CC.decode(rawCode([0, 0, 0, 1, 1, 1, 0, 0, 1, 1])).reason === 'typo', 'version 0 is no format: "typo"');
ok(CC.decode(rawCode([0, 0, 1, 1, 1, 1, 0, 0, 1, 1])).ok && CC.decode(rawCode([0, 0, 1, 1, 1, 1, 0, 0, 1, 1])).card.totals.alone === 0, 'the smallest version-1 code by hand (nothing on the card) still reads');
ok(CC.decode(rawCode([0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0])).reason === 'typo' && CC.decode(rawCode([0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1])).reason === 'typo', 'a whole character more, or a 1 in the padding: "typo"');
// a skill number past the list (8 bits: 255) does not read
ok(CC.decode(rawCode([0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1])).reason === 'typo', 'a skill number past the list: "typo"');
// a card no page could make: a mistake "fixed alone" 5 times of 2 (version, three totals of 0, no exit, no focus, one
// repeat of mistake 0 at the threshold, alone 5, none more, nothing to recheck); the same with alone 1 reads
const repeatBits = (alone) => [0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1].concat(alone === 5 ? [0, 0, 1, 1, 0] : [0, 1, 0], [1, 1]);
ok(CC.decode(rawCode(repeatBits(1))).ok && same(CC.decode(rawCode(repeatBits(1))).card.repeats, [{ id: L.mistakes[0], n: 2, alone: 1 }]) && CC.decode(rawCode(repeatBits(5))).reason === 'typo',
  'a card no page could make (fixed alone more often than it came up) does not read; the same card with a count that fits does');
// every reason has a kind line for the teacher
ok(['empty', 'short', 'letters', 'typo', 'savecode', 'newer'].every((r) => typeof CC.notes[r] === 'string' && CC.notes[r].length > 20 && !/\b(wrong|incorrect|invalid|error)\b/i.test(CC.notes[r])), 'every reason has a kind line (never "wrong", "incorrect", "invalid" or "error")');
// the teacher reads the code from a distance: a code that does not read sends them to the student, never to the student's
// screen (review: the point is not walking over); a typo asks for the code again, one letter at a time
ok(['short', 'letters', 'typo'].every((r) => !/screen/i.test(CC.notes[r]) && /student/.test(CC.notes[r])) && /one letter at a time/.test(CC.notes.typo), 'a code that does not read: "check it with the student", never "against the student’s screen"');

// ------------------------------------------------------------------ 5. privacy
const KEYS = 'totals,exit,focus,repeats,times,repeatsMore,recheck,credited,recheckMore,unfinished';
const CODES = new Set([].concat(ids, L.mistakes, L.flags, L.moves, L.reasons, ['flagged', 'checkup']));
function onlyIdsAndCounts(c) {
  const bad = [];
  (function walk(x, at) {
    if (x === null || typeof x === 'boolean') return;
    if (typeof x === 'number') { if (!(Number.isInteger(x) && x >= 0 && x <= 9999)) bad.push(at + '=' + x); return; }
    if (typeof x === 'string') { if (!CODES.has(x)) bad.push(at + '=' + x); return; }
    if (Array.isArray(x)) { x.forEach((y, i) => walk(y, at + '[' + i + ']')); return; }
    if (typeof x === 'object') { Object.keys(x).forEach((k) => walk(x[k], at + '.' + k)); return; }
    bad.push(at + ': ' + typeof x);
  }(c, 'card'));
  return bad;
}
const LEAKS = ['Maria Lopez', 'Solve 3x + 5 = 20', '3x = 15', 'x = 5', '2026-12-13', 'K7M2QX', 'lighthouse', 'room 214'];
let privBad = 0, privFirst = null;
for (let i = 0; i < 3000; i++) {
  const c = randomCard();
  // what a careless caller might hand it: names, problem text, work, a date, a class code, anywhere in the card
  c.name = pick(LEAKS); c.text = pick(LEAKS); c.work = [pick(LEAKS)]; c.day = '2026-12-13'; c.class = 'K7M2QX';
  c.totals.student = pick(LEAKS);
  if (c.exit) { c.exit.text = pick(LEAKS); c.exit.sure = 'yes'; }
  if (c.focus) { c.focus.why = pick(LEAKS); c.focus.label = pick(LEAKS); }
  c.repeats.forEach((m) => { m.line = pick(LEAKS); m.home = pick(ids); });
  if (c.unfinished) { c.unfinished.text = pick(LEAKS); c.unfinished.key = pick(LEAKS); if (rnd() < 0.2) c.unfinished.mistake = pick(LEAKS); }
  if (rnd() < 0.2) c.recheck = c.recheck.concat([pick(LEAKS)]);
  if (rnd() < 0.2 && c.exit) c.exit.id = pick(LEAKS);
  const back = CC.decode(CC.encode(c)), text = JSON.stringify(back.card);
  const bad = back.ok ? onlyIdsAndCounts(back.card) : ['did not read'];
  const leaked = LEAKS.filter((w) => text.indexOf(w) >= 0);
  const keysOk = back.ok && Object.keys(back.card).join() === KEYS && Object.keys(back.card.totals).join() === 'alone,helped,answerOnly' &&
    (!back.card.exit || Object.keys(back.card.exit).join() === 'id,ok') &&
    (!back.card.focus || Object.keys(back.card.focus).join() === (back.card.focus.source === 'flagged' ? 'id,source,flags,move,n,gaps' : 'id,source,reason,from,move')) &&
    back.card.repeats.every((m) => Object.keys(m).join() === 'id,n,alone') && (!back.card.unfinished || Object.keys(back.card.unfinished).join() === 'n,mistake');
  if (bad.length || leaked.length || !keysOk) { privBad++; if (!privFirst) privFirst = { bad, leaked, card: back.card }; }
}
ok(privBad === 0, 'privacy fuzz (3,000 cards with names, problem text, work, dates and class codes added): a decoded card holds only the listed fields, ids of the lists, codes, whole counts and true / false (' + privBad + ' did not; ' + JSON.stringify(privFirst) + ')');
// the code itself: only the alphabet and dashes, and the same card makes the same code whatever was added to it
const plainCard = randomCard(), dressed = JSON.parse(JSON.stringify(plainCard));
dressed.name = 'Maria Lopez'; dressed.text = 'Solve 3x + 5 = 20';
ok(CC.encode(plainCard) === CC.encode(dressed), 'a name or problem text added to a card changes nothing in its code');

// ------------------------------------------------------------------ 6. the words
const names = Object.fromEntries(skills.map((s) => [s.id, s.name]));
const W = { name: (id) => names[id] || id, label: (id) => D.mistakeById(id).label };
const words = (c, details) => CC.items(CC.normalize(c), Object.assign({ details }, W)).map((x) => x.text != null ? x.kind + ': ' + x.text : x.kind + ': ' + x.lines.map((l) => l[0] + ' ' + l[1]).join(' '));
ok(same(words({ totals: { alone: 0, helped: 0, answerOnly: 0 } }), ['finished: Finished alone: 0. With help: 0.', 'recheck: Recheck on paper another day: none yet.']), 'an empty card: finished and recheck only, in the student page\'s words');
const sign = D.mistakeById('distribute-negative').label;
ok(same(words(typical), [
  'finished: Finished alone: 3. With help: 1.',
  'focus: Needs you most: ' + names['lin-distribute'] + ' Why: the same mistake 3 times Try: have the student redo one line aloud while you watch',
  'repeats: Came up twice or more: ' + sign.charAt(0).toUpperCase() + sign.slice(1) + ' (3 times; fixed alone 1).',
  'recheck: Recheck on paper another day: ' + names['lin-two-step'] + '.']), 'a typical card in the student page\'s words: ' + JSON.stringify(words(typical)));
const full = { totals: { alone: 5, helped: 2, answerOnly: 1 }, exit: { id: 'lin-two-step', ok: false },
  focus: { id: 'found-unit-rate', source: 'checkup', reason: 'missed', from: 'linf-slope-graph', move: 'ask-on-paper' },
  repeats: [{ id: 'sign-slip', n: 3, alone: 0 }, { id: 'arithmetic', n: 3, alone: 2 }, { id: 'distribute-partial', n: 2, alone: 1 }], times: 2, repeatsMore: 2,
  recheck: ['found-gcf', 'lin-two-step', 'found-powers'], credited: ['found-powers'], recheckMore: 4 };
const fw = words(full), fwT = words(full, false);
ok(fw[0] === 'finished: Finished alone: 5 (1 with the answer only). With help: 2.' && fw[1] === 'exit: Exit question on ' + names['lin-two-step'] + ': not yet on the first check.' &&
  fw[2] === 'focus: Needs you most: ' + names['found-unit-rate'] + ' Why: where the check-up starts (the check-up stepped down here after a miss on ' + names['linf-slope-graph'] + ') Try: ' + CC.words.moves['ask-on-paper'] &&
  / \(3 times; fixed alone 0\), .* \(2 times; fixed alone 1\), and 2 more under Details\.$/.test(fw[3]) &&
  fw[4] === 'recheck: Recheck on paper another day: ' + names['found-gcf'] + '; ' + names['lin-two-step'] + '; ' + names['found-powers'] + ' (credited, not asked); and 4 more under Details.', 'every item, in the student page\'s words: ' + JSON.stringify(fw));
ok(/and 2 more under Details on the student’s card\.$/.test(fwT[3]) && /and 4 more under Details on the student’s card\.$/.test(fwT[4]) && fwT.slice(0, 3).join() === fw.slice(0, 3).join(),
  'a decoded card (no Details of its own) says the rest is under Details on the student\'s card');
ok(words({ totals: { alone: 1, helped: 0 }, focus: { id: 'lin-distribute', source: 'flagged', flags: ['stuck', 'prerequisite-gap'], move: 'prerequisite-first', gaps: ['found-distribute', 'found-distribute-negative'] } })[1] ===
  'focus: Needs you most: ' + names['lin-distribute'] + ' Why: stuck (many tries, no solve alone), a prerequisite gap (a foundation skill): ' + names['found-distribute'] + ' and ' + names['found-distribute-negative'] + ' Try: ' + CC.words.moves['prerequisite-first'],
'a prerequisite gap names its foundation skills');
ok(words({ totals: {}, repeats: [{ id: 'sign-slip', n: 4, alone: 0 }], times: 3 })[1] === 'repeats: Came up 3 times or more: ' + D.mistakeById('sign-slip').label.charAt(0).toUpperCase() + D.mistakeById('sign-slip').label.slice(1) + ' (4 times; fixed alone 0).', 'another threshold is said as a number ("3 times or more")');
// draw() on a small stand-in DOM: the list the student page draws
function fakeDoc() {
  function Node(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.className = ''; this._text = ''; }
  Node.prototype.appendChild = function (c) { this.children.push(c); return c; };
  Node.prototype.setAttribute = function (k, v) { this.attrs[k] = String(v); };
  Object.defineProperty(Node.prototype, 'textContent', { get() { return this.tagName === '#text' ? this._text : this.children.map((c) => c.textContent).join('') || this._text; }, set(v) { this.children = []; this._text = String(v); } });
  return { createElement: (t) => new Node(t.toUpperCase()), createTextNode: (t) => { const n = new Node('#text'); n._text = String(t); return n; } };
}
const ul = CC.draw(fakeDoc(), CC.normalize(full), W);
const lis = ul.children;
ok(ul.tagName === 'UL' && ul.className === 'ho-short' && lis.length === 5 && lis.map((li) => li.attrs['data-item']).join() === 'finished,exit,focus,repeats,recheck' &&
  lis.every((li) => /^ho-item( |$)/.test(li.className)) && lis[0].className === 'ho-item ho-totals' && lis[4].className === 'ho-item ho-recheck-short', 'draw(): a ul.ho-short, one li.ho-item per item with its data-item and class');
const fl = lis[2];
ok(fl.attrs['data-focus'] === 'found-unit-rate' && fl.attrs['data-source'] === 'checkup' && fl.children.filter((c) => c.tagName === 'SPAN').length === 3 &&
  fl.children.filter((c) => c.tagName === 'SPAN').every((sp) => sp.className === 'ho-line' && sp.children[0].tagName === 'STRONG') && fl.textContent === fw[2].slice(7),
'draw(): the focus item in three .ho-line spans with bold labels, its words the item\'s');
ok(CC.spell('7KHD-AB') === '7 K H D - A B', 'spell(): the letters one by one, for a screen reader');

// ------------------------------------------------------------------ 9. "Started, not finished" (Step Q15)
// twelve cards and their codes as src/cardcode.js made them before the step (version 2): each reads the same, with
// nothing unfinished, and the same card makes the same code today. Never re-record these: a code on paper stays readable
const BEFORE = [
  ["8RMH-9MNH-H0G1-063K-3Q81-JJ18-3YKT-XA",{"totals":{"alone":5,"helped":4,"answerOnly":3},"exit":null,"focus":{"id":"func-avg-rate","source":"cleared","flags":["same-mistake","unnamed-repeat","prerequisite-gap"],"move":"redo-aloud","n":8,"gaps":["found-plot-points","found-inequality-graph","found-combine-like-terms"]},"repeats":[{"id":"formula-denominator","n":2,"alone":0},{"id":"rate-start-swap","n":7,"alone":1}],"times":2,"repeatsMore":0,"recheck":["found-percent-change","expr-mult-monomials","func-graph-abs-sqrt"],"credited":["expr-mult-monomials"],"recheckMore":0}],
  ["9Q8N-HN82-008C-T2JQ-CR8R-JY",{"totals":{"alone":2,"helped":2,"answerOnly":0},"exit":null,"focus":{"id":"num-unit-conversion","source":"checkup","reason":"new","from":"func-piecewise","move":"prerequisite-first"},"repeats":[{"id":"distribute-partial","n":5,"alone":5},{"id":"shift-direction","n":6,"alone":4},{"id":"r-sign-strength","n":7,"alone":7}],"times":2,"repeatsMore":0,"recheck":[],"credited":[],"recheckMore":0}],
  ["8NMH-PHR1-10AE-A48D-34C8-1GDJ-3HW1-5",{"totals":{"alone":4,"helped":2,"answerOnly":1},"exit":null,"focus":{"id":"num-classify-sum-product","source":"flagged","flags":["stuck","same-mistake","unnamed-repeat"],"move":"warm-up-prereq","n":4,"gaps":[]},"repeats":[{"id":"square-binomial","n":4,"alone":0},{"id":"changed-symbol","n":3,"alone":3},{"id":"negative-square","n":7,"alone":1}],"times":2,"repeatsMore":5,"recheck":["found-fraction-mult-div","num-classify-sum-product","sys-intersect-solve"],"credited":["sys-intersect-solve"],"recheckMore":14}],
  ["88H1-0VGR-2RDD-24MT-8EH3-KFGM-YD",{"totals":{"alone":7,"helped":0,"answerOnly":7},"exit":null,"focus":{"id":"found-fraction-mult-div","source":"checkup","reason":"missed","from":"stat-five-number-iqr","move":"ask-on-paper"},"repeats":[{"id":"zero-product","n":4,"alone":1},{"id":"like-terms-exponent","n":6,"alone":5}],"times":2,"repeatsMore":0,"recheck":["lin-ineq-compound","func-interpret-notation","quad-factor-rearrange"],"credited":["quad-factor-rearrange"],"recheckMore":19}],
  ["8PR8-61HV-19P5-A890-ZC8R-AG",{"totals":{"alone":4,"helped":0,"answerOnly":2},"exit":null,"focus":null,"repeats":[{"id":"special-case-mixup","n":7,"alone":6},{"id":"exact-needed","n":2,"alone":1},{"id":"mean-median-mixup","n":6,"alone":1}],"times":2,"repeatsMore":0,"recheck":["expr-square-binomial","sys-number-of-solutions","stat-scatter-association"],"credited":["sys-number-of-solutions","stat-scatter-association"],"recheckMore":0}],
  ["80MG-R4A8-D59R-G168-W229-6XN0-GDVZ",{"totals":{"alone":163,"helped":5,"answerOnly":16},"exit":null,"focus":{"id":"expr-divide-monomials","source":"checkup","reason":"new","from":"func-compare","move":"area-model"},"repeats":[{"id":"move-term-sign","n":4,"alone":3},{"id":"iqr-vs-range","n":5,"alone":3},{"id":"correlation-as-cause","n":2,"alone":2}],"times":2,"repeatsMore":0,"recheck":["func-piecewise","stat-std-dev"],"credited":[],"recheckMore":0}],
  ["8842-082T-9E4D-GWG9-H12R-2GKX",{"totals":{"alone":7,"helped":3,"answerOnly":7},"exit":null,"focus":null,"repeats":[{"id":"factoring","n":3,"alone":1},{"id":"less-than-order","n":5,"alone":2},{"id":"exact-needed","n":2,"alone":0}],"times":2,"repeatsMore":0,"recheck":["found-percent-of","expr-divide-monomials","lin-two-step"],"credited":[],"recheckMore":9}],
  ["8WMT-BP2S-H2S1-F6PH-4GY4",{"totals":{"alone":6,"helped":4,"answerOnly":5},"exit":{"id":"lin-distribute","ok":true},"focus":{"id":"found-evaluate-expression","source":"flagged","flags":["unnamed-repeat","prerequisite-gap"],"move":"sit-one-line","n":null,"gaps":[]},"repeats":[],"times":null,"repeatsMore":0,"recheck":["lin-vars-both-sides","seq-geom-term","stat-regression-line"],"credited":[],"recheckMore":1}],
  ["8HT5-GVG4-8S2N-CF1Y-RZK",{"totals":{"alone":3,"helped":2,"answerOnly":0},"exit":null,"focus":{"id":"num-accuracy","source":"flagged","flags":["same-mistake","unnamed-repeat","warm-up-not-cleared"],"move":"number-line","n":4,"gaps":[]},"repeats":[{"id":"complete-square-half","n":6,"alone":1}],"times":2,"repeatsMore":0,"recheck":["expr-add-sub-poly","sys-number-of-solutions"],"credited":["sys-number-of-solutions"],"recheckMore":0}],
  ["8GN1-H6AF-4K5C-9H98-20",{"totals":{"alone":3,"helped":4,"answerOnly":1},"exit":null,"focus":null,"repeats":[{"id":"fraction-clearing","n":6,"alone":6},{"id":"correlation-as-cause","n":7,"alone":1}],"times":2,"repeatsMore":0,"recheck":["found-percent-of","expr-factor-completely"],"credited":[],"recheckMore":0}],
  ["89H1-91CC-4M96-8DSA-KAH0-0P",{"totals":{"alone":8,"helped":0,"answerOnly":7},"exit":null,"focus":{"id":"func-domain-range","source":"flagged","flags":["warm-up-not-cleared","rapid-hints"],"move":"first-teach","n":null,"gaps":[]},"repeats":[{"id":"divided-other-order","n":5,"alone":0}],"times":2,"repeatsMore":0,"recheck":["lin-interpret-solution","linf-slope-graph","seq-arith-find-n"],"credited":["seq-arith-find-n"],"recheckMore":7}],
  ["8TTY-35HC-NDM6-7P0H-C4PA",{"totals":{"alone":5,"helped":0,"answerOnly":2},"exit":null,"focus":{"id":"quad-discriminant","source":"cleared","flags":["stuck","unnamed-repeat","warm-up-not-cleared"],"move":"ask-on-paper","n":null,"gaps":[]},"repeats":[{"id":"inverse-inside-side","n":2,"alone":0},{"id":"shift-direction","n":7,"alone":6}],"times":2,"repeatsMore":0,"recheck":["found-plot-points","linf-horizontal-vertical"],"credited":[],"recheckMore":0}]
];
ok(BEFORE.every(([code, c]) => { const back = CC.decode(code); return back.ok && same(back.card, Object.assign({}, c, { unfinished: null })); }), 'twelve codes made before the step read as they did: ' + BEFORE.filter(([code]) => !CC.decode(code).ok).map((x) => x[0]).join(', '));
ok(BEFORE.every(([code, c]) => CC.encode(c) === code), 'a card with nothing unfinished still makes the very same code');
ok(CC.encode({ totals: { alone: 2, helped: 0 } }) === '9WRM-C', 'the audit\'s card (two alone, nothing unfinished): 9WRM-C, as before');
const left = (n, mistake) => ({ totals: { alone: 2, helped: 0, answerOnly: 0 }, unfinished: { n, mistake } });
const neg = D.mistakeById('distribute-negative').label, Neg = neg.charAt(0).toUpperCase() + neg.slice(1);
ok(CC.encode(left(1, 'distribute-negative')) !== '9WRM-C' && same(CC.decode(CC.encode(left(1, 'distribute-negative'))).card.unfinished, { n: 1, mistake: 'distribute-negative' }), 'a third problem started and left stuck has its own code, and comes back');
ok(words(left(1, 'distribute-negative'))[0] === 'finished: Started, not finished: 1. Came up: ' + Neg + '. Finished alone: 2. With help: 0.' &&
  words(left(3, 'distribute-negative'))[0] === 'finished: Started, not finished: 3. Came up most: ' + Neg + '. Finished alone: 2. With help: 0.' &&
  words(left(2, null))[0] === 'finished: Started, not finished: 2. Finished alone: 2. With help: 0.' &&
  words(left(1, 'other'))[0] === 'finished: Started, not finished: 1. Came up: a slip the checker could not name. Finished alone: 2. With help: 0.',
'"Started, not finished: n" with its mistake is the first line, over the totals: ' + JSON.stringify(words(left(1, 'distribute-negative'))));
const fullLeft = Object.assign({}, full, { unfinished: { n: 2, mistake: 'sign-slip' } });
ok(words(fullLeft).length === 5 && words(fullLeft).slice(1).join() === fw.slice(1).join() && /^finished: Started, not finished: 2\. Came up most: .+\. Finished alone: 5 \(1 with the answer only\)\. With help: 2\.$/.test(words(fullLeft)[0]), 'the fullest card keeps to five items, the rest unchanged: ' + words(fullLeft)[0]);
const lis2 = CC.draw(fakeDoc(), CC.normalize(fullLeft), W).children, ln = lis2[0].children.filter((c) => c.tagName === 'SPAN');
ok(lis2[0].attrs['data-item'] === 'finished' && lis2[0].attrs['data-unfinished'] === '2' && ln.length === 2 && ln.every((x) => x.className === 'ho-line' && x.children[0].tagName === 'STRONG') && ln[0].children[0].textContent === 'Started, not finished:' && ln[1].children[0].textContent === 'Finished alone:',
  'draw(): the first item in two .ho-line spans with bold labels');
ok(same(CC.normalize({ unfinished: { n: 0, mistake: 'sign-slip' } }).unfinished, null) && same(CC.normalize({ unfinished: { n: 2, mistake: 'nobody' } }).unfinished, { n: 2, mistake: null }), 'none unfinished is no field; a mistake not on the list is left out');

// ------------------------------------------------------------------ 7. lengths
const len = (c) => raw(CC.encode(c)).length;
const nothing = len({ totals: { alone: 0, helped: 0, answerOnly: 0 } });
const onlyRun = len({ totals: { alone: 2, helped: 1 }, recheck: ['lin-two-step'] });
const checkupCard = len({ totals: { alone: 0, helped: 0 }, focus: { id: 'found-unit-rate', source: 'checkup', reason: 'missed', from: 'linf-slope-graph', move: 'ask-on-paper' }, recheck: ['found-gcf', 'found-powers', 'lin-two-step'], credited: ['found-powers'], recheckMore: 9 });
const typicalLen = len(typical), leftLen = len(Object.assign({}, typical, { unfinished: { n: 1, mistake: 'distribute-negative' } }));
const longest = Math.max(...lengths, ...visitLengths);
const avg = (xs) => (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1);
console.log('card code lengths (characters, without the dashes): nothing on the card ' + nothing + ', two problems and one skill to recheck ' + onlyRun +
  ', a typical card (3 alone, 1 with help, one flagged skill, one mistake twice, one skill to recheck) ' + typicalLen + ' (' + CC.encode(typical) + '), the same with a problem not finished ' + leftLen + ', the check-up\'s card ' + checkupCard +
  ', random visits ' + avg(visitLengths) + ' on average (' + Math.min(...visitLengths) + ' to ' + Math.max(...visitLengths) + '), the longest seen ' + longest);
ok(nothing === 4 && onlyRun <= 8 && typicalLen < 20 && leftLen - typicalLen <= 3 && checkupCard < 20 && longest <= 45, 'lengths: nothing 4, a typical card under 20, the longest at most 45 (' + [nothing, onlyRun, typicalLen, checkupCard, longest].join(', ') + ')');

// ------------------------------------------------------------------ 8. ES5, and nothing that stores, sends or reads a clock
const srcCode = fs.readFileSync(path.join(__dirname, '..', 'src', 'cardcode.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\bclass\s+\w/.test(srcCode), 'src/cardcode.js is plain ES5 (no arrows, let, const, template text or classes)');
ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|Date\.now|new Date|performance\.now|Math\.random/.test(srcCode), 'src/cardcode.js stores nothing, sends nothing, reads no clock and no random numbers');
ok(!/innerHTML|outerHTML|insertAdjacentHTML/.test(srcCode), 'src/cardcode.js builds the DOM with textContent only');
// the built pages carry it: the student page after the save code, the teacher page with every skill's name
const dist = (f) => { try { return fs.readFileSync(path.join(__dirname, '..', 'dist', f), 'utf8'); } catch (e) { return ''; } };
const teacherHtml = dist('teacher.html'), studentHtml = dist('standalone.html');
ok(studentHtml.indexOf('StepCheckBoot.add("cardcode.js"') > studentHtml.indexOf('StepCheckBoot.add("savecode.js"') && studentHtml.indexOf('StepCheckBoot.add("savecode.js"') > 0, 'dist/standalone.html: the card code\'s module, after the save code\'s (run npm run build first)');
ok(teacherHtml.indexOf('root.StepCheckCardCode = factory(root.StepCheckSaveCode)') > teacherHtml.indexOf('root.StepCheckSaveCode = factory()') && teacherHtml.indexOf('root.StepCheckSaveCode = factory()') > 0 &&
  /root\.StepCheckSkills = \{"found-integer-add-sub":/.test(teacherHtml) && ids.every((id) => teacherHtml.indexOf('"' + id + '":') >= 0), 'dist/teacher.html: the save code\'s and the card code\'s modules and every skill\'s name');

console.log(checks + ' checks, ' + fails.length + ' failed');
if (fails.length) { fails.forEach((f) => console.log('FAIL: ' + f)); process.exit(1); }
