/*
 * Checks the rules of "Find the mistake" (src/find.js; six improvements, Part 1, item 3) in Node.
 * Usage: node test/find.js            (the checks, the per-skill count table and the total)
 *        node test/find.js --strings  (also prints the strings table, key | English | Spanish, from src/strings.js)
 *
 *  - which problems are offered: every offered item is checked again here, without the module: the engine flags its
 *    sample first at the planted line, names the planted mistake (never "other" or "arithmetic"), the sample has two
 *    lines or more, every line before the slip checks out; every problem not offered has a reason;
 *  - the choices: the right one is always among the three; the other two differ from it, are real catalog mistakes,
 *    come from the main skill's commonMistakes (or, only when those give fewer than two, the skills directly under it),
 *    are never mapped by tagToMistake from the flagged line's tags, never on a find.confusable list for the planted
 *    mistake and never in find.notChoices; the order follows the seed;
 *  - every fix path is the engine's: the solution's corrected line passes, the planted line does not, a copy of the
 *    line before does not, side work and unreadable text never count as a try;
 *  - the fresh problem with the same move exists (same main skill, another problem, its solution finished by the engine
 *    and using the move) or the item says none;
 *  - the flow: scripted students through every path (spot on the first tap; two other taps, then marked; a label that
 *    does not match, then the right one; two labels that do not match; two fixes that do not work; "Show me how";
 *    the hint; stopping), config overrides, and a random-student fuzz that never throws and never changes the record
 *    it is given;
 *  - leaks: nothing shown before the fix step is over holds the corrected line; every message, label and hint, English
 *    and Spanish, passes StepCheck.leakCheck for every offered item;
 *  - privacy: the record holds ids, counts and true / false only (never the student's words, never a typed line);
 *  - the words (src/strings.js, every find- key): two sentences at most, no banned word, a line named by its number;
 *  - plain ES5; no DOM, storage, clock or network.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const ST = require('../src/steps.js');
const T = require('../src/strings.js');
const CFG = require('../src/steps-config.js');
const SKILLS = require('../data/skills.json');
const MOVES = require('../data/moves.json');
const F = require('../src/find.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bySkill = {};
SKILLS.forEach((s) => { bySkill[s.id] = s; });
const byProblem = {};
D.problems.forEach((p) => { byProblem[p.id] = p; });
const R = CFG.find;
const ES = T.es.mistakes;
const OPTS = { es: ES };
const SQUASHED = new Map();
const squash = (t) => { t = String(t); if (!SQUASHED.has(t)) SQUASHED.set(t, S.normalize(t).replace(/\s+/g, '').replace(/\*/g, '').toLowerCase()); return SQUASHED.get(t); };

// ---------------------------------------------------------------- the words (src/strings.js)
// Every key that starts with "find-", in English and Spanish: the messages the module sends and the page's own labels.
const WORDS = { en: {}, es: {} };
['en', 'es'].forEach((lang) => Object.keys(T[lang]).filter((k) => /^find-/.test(k) && typeof T[lang][k] === 'string').forEach((k) => { WORDS[lang][k] = T[lang][k]; }));
// the messages src/find.js sends in `say` effects: each must be in src/strings.js
const SAID = ['find-spot-yes', 'find-spot-found', 'find-spot-before', 'find-spot-after', 'find-spot-marked', 'find-pick-yes', 'find-pick-again', 'find-pick-shown', 'find-say-more',
  'find-say-kept', 'find-fix-start', 'find-fix-yes', 'find-fix-again', 'find-fix-same', 'find-fix-side', 'find-fix-unread'];   // (step Q13: find-fix-shown went, on purpose: the end's heading says "Line n, side by side" already)
// the page's own words that are on screen before the fix step is over (src/app.js renderFindRound), with their blanks:
// each goes through the leak guard for every item, like the module's messages
const PAGE_BEFORE = ['find-title', 'find-intro', 'find-step-1', 'find-step-2', 'find-step-3', 'find-step-4', 'find-mark-ok', 'find-mark-after', 'find-mark-slip', 'choice-tried',
  'choice-yes', 'find-say-note', 'find-say-btn', 'find-say-skip', 'find-said-label', 'find-fix-btn', 'find-hint-tag', 'find-fix-change', 'find-stop-btn', 'pm-hint', 'warm-show-btn'];
const str = (lang, key) => (typeof T[lang][key] === 'string' ? T[lang][key] : undefined);
const lineName = (lang, i) => (i > 0 ? T[lang].line.replace('{n}', i) : T[lang]['the-problem']);   // as the page's lineLabel()
function fill(lang, key, params) {
  let s = str(lang, key);
  if (typeof s !== 'string') return null;
  Object.keys(params || {}).forEach((k) => {
    const v = k === 'p' ? lineName(lang, params[k]) : String(params[k]);
    s = s.split('{' + k + '}').join(v);
  });
  return s;
}
const catalogLabelOf = (lang, id) => (lang === 'es' ? ES[id][0] : D.mistakeById(id).label);
// the choice as the page shows it (proposal 4.14): the plain words of find-ch-<id> when written, else the catalog label
const plainOf = (lang, id) => (typeof T[lang]['find-ch-' + id] === 'string' ? T[lang]['find-ch-' + id] : null);
const labelOf = (lang, id) => plainOf(lang, id) || catalogLabelOf(lang, id);
const questionOf = (lang, id, n, p) => (lang === 'es' ? ES[id][1] : D.mistakeById(id).question).replace(/\{n\}/g, lineName(lang, n)).replace(/\{p\}/g, lineName(lang, p));

// ---------------------------------------------------------------- 1. the words: short, kind, in both languages
{
  const sentences = (s) => String(s).replace(/[”"]/g, '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
  const BANNED = /\b(wrong|incorrect|failed|test|tests|score|scores|incorrecto|incorrecta|equivocad[oa]s?|mal hecho|fallaste|fallido)\b/i;
  const BANNED_ES = /\b(prueba|examen|nota|calificación|puntaje)\b/i;
  const VAGUE = /\b(that line|the previous line|the earlier line|the last line|esa línea|la línea anterior)\b/i;
  const keys = Object.keys(WORDS.en);
  ok(same(keys.slice().sort(), Object.keys(WORDS.es).sort()), 'the words have the same keys in English and Spanish');
  ok(SAID.every((k) => keys.includes(k)), 'every message src/find.js sends is in src/strings.js');
  ok(PAGE_BEFORE.every((k) => typeof T.en[k] === 'string' && typeof T.es[k] === 'string'), 'every page word listed here is in src/strings.js');
  ['en', 'es'].forEach((lang) => keys.forEach((k) => {
    const v = str(lang, k);
    ok(typeof v === 'string' && v.trim().length > 0, `${lang}:${k} has words`);
    ok(sentences(v) <= 2, `${lang}:${k}: at most two sentences ("${v}")`);
    // (the feature's own name, "Find the mistake", is the owner's; no other string says "mistake" as a verdict)
    ok(!BANNED.test(v), `${lang}:${k}: no banned word ("${v}")`);
    if (lang === 'es') ok(!BANNED_ES.test(v), `${lang}:${k}: never "prueba", "examen", "nota", "calificación", "puntaje" ("${v}")`);
    ok(!VAGUE.test(v), `${lang}:${k}: a line is named by its number ("${v}")`);
    if (lang === 'es') ok(same((v.match(/\{[a-z]+\}/g) || []).sort(), (str('en', k).match(/\{[a-z]+\}/g) || []).sort()), `es:${k}: the same blanks as the English`);
  }));
  // proposal 4.14: each plain choice names a catalog mistake, in both languages, and is not the catalog label again
  const plain = keys.filter((k) => /^find-ch-/.test(k));
  ok(plain.length >= 10 && plain.every((k) => { const id = k.slice('find-ch-'.length); return D.mistakeById(id).id === id && typeof T.es[k] === 'string'; }), `every find-ch- key names a catalog mistake and has Spanish (${plain.length})`);
  ok(plain.every((k) => { const id = k.slice('find-ch-'.length); return T.en[k] !== D.mistakeById(id).label && T.es[k] !== ES[id][0]; }), 'every plain choice says it in other words than the catalog label');
  ok(plain.every((k) => !/\{[a-z]+\}/.test(T.en[k]) && !/\{[a-z]+\}/.test(T.es[k])), 'a plain choice has no blanks');
  console.log(`  words: ${keys.length} strings in English and Spanish, read from src/strings.js (${SAID.length} are messages the module sends; ${plain.length} plain choices)`);
}

// ---------------------------------------------------------------- 2. the config and the hand-checked lists
{
  ok(R && R.minLines === 2 && R.tapsBeforeMark === 2 && R.choices === 3 && R.fixTries === 2 && R.pickTries === 2, 'the find section: minLines 2, tapsBeforeMark 2, choices 3, pickTries 2, fixTries 2');
  const real = (id) => D.mistakeById(id).id === id;
  const rows = R.confusable.both.concat(R.confusable.oneWay);
  ok(rows.length > 20 && rows.every((row) => row.length >= 2 && row.every(real)), 'every id on the confusable lists is a catalog mistake');
  ok(rows.every((row) => row.indexOf(row[0], 1) < 0 && new Set(row).size === row.length), 'no confusable row repeats an id');
  ok(R.notChoices.every(real) && R.notChoices.includes('other') && R.notChoices.includes('arithmetic'), 'notChoices holds catalog ids, with "other" and "arithmetic"');
  ok(same(R.skipKinds, require('../src/tree-config.js').diagnostic.guessKinds), 'skipKinds is the check-up\'s list of problems a guess can answer');
  ok(R.loose.every((x) => real(x.mistake) && (!x.skill || bySkill[x.skill]) && (!x.id || byProblem[x.id]) && (x.skill || x.tag || x.id)), 'every loose entry names a catalog mistake and a skill of the map, a tag or a bank problem');
  ok(R.loose.every((x) => !x.tag || Object.prototype.hasOwnProperty.call(D.tagToMistake, x.tag)), 'every loose tag is an engine tag');
  // both ways for `both`, one way for `oneWay`
  ok(F.confusable('sign-slip', 'distribute-negative') && F.confusable('distribute-negative', 'sign-slip'), 'a `both` pair counts both ways');
  ok(F.confusable('move-term-sign', 'sign-slip') && !F.confusable('sign-slip', 'move-term-sign'), 'a `oneWay` pair counts only with its first mistake planted');
  ok(!F.confusable('sign-slip', 'sign-slip') && !F.confusable('combine-unlike', 'inequality-flip'), 'a mistake is not confusable with itself, nor with one from another family');
  let pairs = 0;
  D.mistakes.forEach((a) => D.mistakes.forEach((b) => { if (F.confusable(a.id, b.id)) pairs++; }));
  console.log(`  lists: ${R.confusable.both.length} rows both ways and ${R.confusable.oneWay.length} rows one way = ${pairs} (planted, other) pairs never shown together; ${R.notChoices.length} labels never an other choice; ${R.loose.length} loose-label rules`);
}

// ---------------------------------------------------------------- 3. which problems are offered
const CAT = F.catalog(OPTS);
const ITEMS = CAT.items;
const mixedFor = (planted) => {
  const out = new Set();
  R.confusable.both.forEach((row) => { if (row[0] === planted) row.slice(1).forEach((x) => out.add(x)); else if (row.includes(planted)) out.add(row[0]); });
  R.confusable.oneWay.forEach((row) => { if (row[0] === planted) row.slice(1).forEach((x) => out.add(x)); });
  return out;
};
{
  ok(CAT.total === ITEMS.length && CAT.total >= 300, `at least 300 items are offered (${CAT.total})`);
  ok(CAT.skills === CAT.counts.length && CAT.skills >= 60, `in at least 60 skills (${CAT.skills})`);
  ok(CAT.counts.reduce((n, c) => n + c.items, 0) === CAT.total, 'the per-skill counts add up to the total');
  const droppedN = Object.keys(CAT.dropped).reduce((n, k) => n + CAT.dropped[k], 0);
  ok(droppedN + CAT.total === D.problems.length, `every bank problem is offered or has a reason (${CAT.total} + ${droppedN} = ${D.problems.length})`);
  const REASONS = ['no-sample', 'short', 'not-named', 'unnamed', 'unreadable', 'not-flagged', 'plant', 'earlier-line', 'guessable', 'no-skill', 'loose-label', 'no-fix', 'shows-answer', 'line-number', 'label-leak', 'few-choices'];
  ok(Object.keys(CAT.dropped).every((k) => REASONS.includes(k)), `every reason is a known one (${Object.keys(CAT.dropped).join(', ')})`);

  ITEMS.forEach((it) => {
    const p = byProblem[it.id], tag = it.id;
    if (!ok(!!p, `${tag}: a bank problem`)) return;
    const text = p.story ? p.target : p.text, r = S.check(text, p.sample, p.story ? { word: true } : undefined);
    // the engine, asked again here
    ok(r.ok && r.firstWrong === it.slip && r.firstWrong >= 0, `${tag}: the first flagged line is the item's slip line (${r.firstWrong + 1} / ${it.slip + 1})`);
    if (p.pool) {
      ok(p.plant === it.slip, `${tag}: the first flagged line equals the planted line (${it.slip + 1} / ${p.plant + 1})`);
      ok(p.named === p.mistake && p.mistake === it.mistake, `${tag}: named === mistake (${p.named} / ${p.mistake} / ${it.mistake})`);
    }
    ok(D.pickMistake(r) === it.mistake, `${tag}: the engine names the planted mistake (${D.pickMistake(r)} / ${it.mistake})`);
    ok(it.mistake !== 'other' && it.mistake !== 'arithmetic' && D.mistakeById(it.mistake).id === it.mistake, `${tag}: a named catalog mistake (${it.mistake})`);
    ok(p.sample.length >= R.minLines && same(it.lines, p.sample), `${tag}: the sample as written, at least ${R.minLines} lines`);
    ok(r.lines.slice(0, it.slip).every((l) => l.status === 'ok' || l.status === 'side'), `${tag}: every line before the slip checks out`);
    ok(r.lines[it.slip].status === 'wrong', `${tag}: the slip line is flagged`);
    ok(it.skill === p.skills[0] && !!bySkill[it.skill], `${tag}: the main skill`);
    ok(!R.skipKinds.includes(r.problem.guessAs || r.problem.kind), `${tag}: not a problem a guess could fix`);
    ok(it.word === !!p.story && it.text === text, `${tag}: the problem text (a story's target stays hidden: see the view)`);

    // the other choices
    const sk = bySkill[it.skill], tags = (r.lines[it.slip].diag && r.lines[it.slip].diag.tags) || [];
    const mapped = new Set(tags.map((t) => D.tagToMistake[t]).filter(Boolean)), mixed = mixedFor(it.mistake);
    const under = [].concat.apply([], sk.prerequisites.map((q) => bySkill[q].commonMistakes));
    ok(it.distractors.length >= 2 && new Set(it.distractors).size === it.distractors.length, `${tag}: at least two other choices, none twice`);
    it.distractors.forEach((d) => {
      ok(d !== it.mistake, `${tag}: ${d} differs from the right choice`);
      ok(D.mistakeById(d).id === d && d !== 'other', `${tag}: ${d} is a real catalog mistake, never "other"`);
      ok(!mapped.has(d), `${tag}: ${d} is not mapped from the flagged line's tags (${tags.join(', ')})`);
      ok(!mixed.has(d) && !F.confusable(it.mistake, d), `${tag}: ${d} is not on a confusable list for ${it.mistake}`);
      ok(!R.notChoices.includes(d), `${tag}: ${d} is not in notChoices`);
      ok(sk.commonMistakes.includes(d) || under.includes(d), `${tag}: ${d} is a common mistake of the main skill or of a skill directly under it`);
    });
    const own = it.distractors.filter((d) => sk.commonMistakes.includes(d));
    ok(it.fromUnder === (own.length < it.distractors.length) && (!it.fromUnder || own.length < 2), `${tag}: the skills under the main skill help only when it gives fewer than two`);
    [1, 2, 3, 'a', 'b'].forEach((seed) => {
      const ch = F.choices(it, seed);
      ok(ch.length === 3 && new Set(ch).size === 3 && ch.includes(it.mistake), `${tag}: three choices with the right one (seed ${seed}: ${ch.join(', ')})`);
      ok(ch.filter((c) => c !== it.mistake).every((c) => it.distractors.includes(c)), `${tag}: the other two are fair choices (seed ${seed})`);
      ok(same(ch, F.choices(it, seed)), `${tag}: the same seed gives the same order`);
    });
  });
  // the order really follows the seed: over many seeds the right choice lands in each of the three places
  const places = [0, 0, 0];
  for (let seed = 0; seed < 300; seed++) places[F.choices(ITEMS[seed % ITEMS.length], seed).indexOf(ITEMS[seed % ITEMS.length].mistake)]++;
  ok(places.every((n) => n >= 60), `the right choice is first, second and third about equally often (${places.join(' / ')} of 300)`);

  // skills with no item do not offer it; has(), forSkill() and pick() agree with the catalog
  SKILLS.forEach((sk) => {
    const n = (CAT.bySkill[sk.id] || []).length;
    ok(F.has(sk.id, OPTS) === (n > 0), `${sk.id}: has() is ${n > 0}`);
    ok(F.forSkill(sk.id, OPTS).length === n, `${sk.id}: forSkill() gives its ${n} items`);
    const one = F.pick(sk.id, 7, OPTS);
    ok(n > 0 ? !!one && one.ok && one.skill === sk.id : one === null, `${sk.id}: pick() gives ${n > 0 ? 'one of its items' : 'none'}`);
    if (n > 0) {
      const ex = {}; CAT.bySkill[sk.id].forEach((it) => { ex[it.id] = true; });
      ok(F.pick(sk.id, 7, { es: ES, exclude: ex }) === null, `${sk.id}: pick() skips the items already seen`);
      if (n > 1) { const ex1 = {}; ex1[one.id] = true; const two = F.pick(sk.id, 7, { es: ES, exclude: ex1 }); ok(!!two && two.id !== one.id, `${sk.id}: pick() gives another item after the first`); }
    }
  });
  // the items never offered, by hand: a one-line sample, an unnamed slip, an unnamed pool sample
  const reason = (id) => F.item(byProblem[id], OPTS).reason;
  const oneLine = D.problems.find((p) => p.sample && p.sample.length === 1), unnamed = D.pool.find((p) => p.named !== p.mistake && p.sample.length >= 2),
    arith = D.pool.find((p) => p.named === 'arithmetic' && p.mistake === 'arithmetic' && p.sample.length >= 2);
  ok(oneLine && reason(oneLine.id) === 'short', 'a one-line sample is not offered');
  ok(unnamed && reason(unnamed.id) === 'not-named', 'a pool sample the engine does not name as planted is not offered');
  ok(arith && reason(arith.id) === 'unnamed', 'an arithmetic slip is not offered');
  ok(F.item(null).ok === false && F.item({ id: 'x' }).ok === false && F.item({ id: 'y', text: 'Solve x + 1 = 2', sample: ['x = 1', 'x = 1'], solution: ['x = 1'], skills: ['found-one-step-equation'] }).reason === 'not-flagged', 'a problem with no sample, or a sample with no slip, is not offered');
  ok(F.item({ id: 'z', text: 'Solve 2(x + 3) = 14', sample: ['2x + 3 = 14', 'x = 5.5'], solution: ['2x + 6 = 14', 'x = 4'], skills: ['no-such-skill'] }).reason === 'no-skill', 'a main skill off the map is not offered');
}

// ---------------------------------------------------------------- 4. the fix: every path is the engine's
let fixChecks = 0;
// the problem's own line (an equation or inequality written in the problem, as the engine reads it), for the items
// where the engine accepts it as a line: typed in the fix box it changes nothing
const PROBLEM_LINE = {}, sameChecks = { line: 0, swapped: 0, problem: 0, problemSwapped: 0 };
ITEMS.forEach((it) => {
  if (it.word) return;
  let P = null;
  try { P = S.analyzeProblem(it.text); } catch (e) { P = null; }
  const given = P && P.ok && P.graph && P.graph.given ? [].concat(P.graph.given)[0] : null;
  const body = given || (P && P.ok && typeof P.body === 'string' && /[=<>≤≥]/.test(P.body) ? P.body : null);
  if (!body) return;
  const r = S.check(it.text, [body]);
  if (r.ok && r.lines[0].status === 'ok') PROBLEM_LINE[it.id] = body;
});
ITEMS.forEach((it) => {
  const tag = it.id, before = it.lines.slice(0, it.slip), wo = it.word ? { word: true } : undefined;
  const good = S.check(it.text, before.concat([it.corrected]), wo), bad = S.check(it.text, before.concat([it.lines[it.slip]]), wo);
  ok(good.ok && good.lines[it.slip].status === 'ok', `${tag}: the engine accepts the corrected line "${it.corrected}" after the lines before the slip`);
  ok(bad.ok && bad.lines[it.slip].status === 'wrong', `${tag}: the engine does not accept the planted line "${it.lines[it.slip]}"`);
  ok(F.checkFix(it, it.corrected).ok === true, `${tag}: checkFix accepts the corrected line`);
  const planted = F.checkFix(it, it.lines[it.slip]);
  ok(planted.ok === false && planted.reason === 'not-yet', `${tag}: checkFix does not accept the planted line (${planted.reason})`);
  ok(byProblem[it.id].solution.includes(it.corrected), `${tag}: the corrected line is a line of the problem's own solution`);
  ok(squash(it.corrected) !== squash(it.lines[it.slip]) && it.lines.slice(it.slip).every((l) => squash(l) !== squash(it.corrected)), `${tag}: no line shown from the slip on is the corrected line`);
  if (it.slip > 0) { const cp = F.checkFix(it, it.lines[it.slip - 1]); ok(cp.ok === false && (cp.reason === 'same' || cp.reason === 'side'), `${tag}: a copy of line ${it.slip} is not a fix (${cp.reason})`); }
  // a line that only says an earlier line again, as written or with its sides swapped, is not a fix either (the skeptic
  // review: "28 = 6x − 2" for line 1 "6x − 2 = 28" was "You fixed it"), and neither is the problem said again
  const notFix = (r) => r.ok === false && (r.reason === 'same' || r.reason === 'side' || r.reason === 'unreadable' || r.reason === 'not-yet');
  const swap = (l) => { const m = /^([^=<>≤≥]+)=([^=<>≤≥]+)$/.exec(String(l)); return m ? m[2].trim() + ' = ' + m[1].trim() : null; };
  for (let k = 0; k < it.slip; k++) {
    const again = F.checkFix(it, it.lines[k]), sw = swap(it.lines[k]);
    ok(notFix(again), `${tag}: line ${k + 1} said again is not a fix of line ${it.slip + 1} (${again.reason})`);
    if (again.reason === 'same') { ok(again.as >= 1 && again.as <= it.slip && (squash(it.lines[again.as - 1]) === squash(it.lines[k]) || (sw !== null && squash(it.lines[again.as - 1]) === squash(sw))), `${tag}: "same" names an earlier line that reads like line ${k + 1} (${again.as})`); sameChecks.line++; }
    if (sw === null) continue;
    const back = F.checkFix(it, sw);
    ok(notFix(back), `${tag}: line ${k + 1} with its sides swapped ("${sw}") is not a fix (${back.reason})`);
    if (back.reason === 'same') { ok(back.as >= 0 && back.as <= it.slip, `${tag}: "same" names an earlier line or the problem for the swapped copy (${back.as})`); sameChecks.swapped++; }
  }
  if (!it.word && PROBLEM_LINE[it.id]) {
    const pl = PROBLEM_LINE[it.id], re = F.checkFix(it, pl), sw = swap(pl);
    ok(notFix(re), `${tag}: the problem said again ("${pl}") is not a fix (${re.reason})`);
    if (re.reason === 'same') sameChecks.problem++;
    if (sw !== null) { const rb = F.checkFix(it, sw); ok(notFix(rb), `${tag}: the problem with its sides swapped ("${sw}") is not a fix (${rb.reason})`); if (rb.reason === 'same') sameChecks.problemSwapped++; }
  }
  ok(F.checkFix(it, '').reason === 'empty' && F.checkFix(it, '   ').reason === 'empty' && F.checkFix(it, null).reason === 'empty', `${tag}: an empty box is not a try`);
  const junk = F.checkFix(it, '???');
  ok(junk.ok === false && junk.reason === 'unreadable', `${tag}: text the engine cannot read is not a fix (${junk.reason})`);
  fixChecks += 5;
});

// an inequality turned round is a step of its own (two items' corrected line is one): never "the same"
['pool-found-inequality-graph-5', 'pool-lin-ineq-two-step-6'].forEach((id) => { const it = ITEMS.find((x) => x.id === id); ok(!!it && F.checkFix(it, it.corrected).ok === true, `${id}: an inequality turned round ("${it && it.corrected}") is still a fix`); });
ok(sameChecks.line >= 300 && sameChecks.swapped >= 200 && sameChecks.problem >= 60 && sameChecks.problemSwapped >= 40, `an earlier line or the problem said again is "same": ${JSON.stringify(sameChecks)}`);
{
  // the reviewer's item, by hand: what is refused and what still passes
  const it = F.item(byProblem['pool-lin-distribute-5'], OPTS);
  if (ok(it.ok && it.slip === 1 && it.lines[0] === '6x − 2 = 28', 'pool-lin-distribute-5 is offered, with the slip on line 2')) {
    [['2(3x − 1) = 28', 0], ['28 = 2(3x − 1)', 0], ['28 = 6x − 2', 1], ['6x − 2 = 28', 1], ['6x-2=28', 1]].forEach(([line, as]) => {
      const r = F.checkFix(it, line);
      ok(r.ok === false && r.reason === 'same' && r.as === as, `pool-lin-distribute-5: "${line}" says ${as ? 'line ' + as : 'the problem'} again (${r.reason}, ${r.as})`);
    });
    ['6x = 30', '30 = 6x', 'x = 5', '6x − 2 + 2 = 28 + 2', '3x − 1 = 14'].forEach((line) => ok(F.checkFix(it, line).ok === true, `pool-lin-distribute-5: "${line}" is a fix`));
    // the message names what was said again: the problem (p 0), not the line before
    let st = F.step(F.step(F.step(F.init(it, { seed: 1, fresh: null }), { type: 'tap', line: 1 }).state, { type: 'pick', id: it.mistake }).state, { type: 'say', words: 3 }).state;
    const a = F.step(st, { type: 'fix', text: '2(3x − 1) = 28' }), b = F.step(st, { type: 'fix', text: '28 = 6x − 2' });
    ok(a.state.phase === 'fix' && a.state.fixTries === 0 && a.effects[0].key === 'find-fix-same' && a.effects[0].params.p === 0, 'the problem typed again: not a try, and the message says "the problem"');
    ok(b.state.phase === 'fix' && b.state.fixTries === 0 && b.effects[0].key === 'find-fix-same' && b.effects[0].params.p === 1, 'line 1 with its sides swapped: not a try, and the message says "line 1"');
  }
}

// ---------------------------------------------------------------- 5. the fresh problem with the same move
let withFresh = 0, noFresh = 0, noMove = 0;
const moveIds = MOVES.map((m) => m.id);
ITEMS.forEach((it) => {
  const tag = it.id;
  ok(it.move === null || moveIds.includes(it.move), `${tag}: the move is a data/moves.json id or none (${it.move})`);
  ok(it.moveName === (Object.prototype.hasOwnProperty.call(R.moveNames, it.id) ? R.moveNames[it.id] : it.move), `${tag}: the move named on the side-by-side is the hand-checked one where there is one, else the move (${it.moveName})`);
  if (!it.move) noMove++;
  const f = F.fresh(it, { seed: 3 });
  if (f === null) { noFresh++; ok(F.init(it, { seed: 3 }).fresh === null, `${tag}: with no fresh problem the record says none`); return; }
  withFresh++;
  if (withFresh % 10 === 1) ok(same(F.init(it, { seed: 3 }).fresh, f), `${tag}: init() works out the same fresh problem on its own`);
  const p = byProblem[f.id];
  if (!ok(!!p && f.sameMove === true, `${tag}: the fresh problem ${f.id} is a bank problem`)) return;
  ok(p.id !== it.id && squash(p.story ? p.target : p.text) !== squash(it.text), `${tag}: the fresh problem is never the same problem`);
  ok(p.skills[0] === it.skill, `${tag}: the fresh problem has the same main skill`);
  ok(F.movesOf(p).includes(it.move), `${tag}: its worked solution uses the move ${it.move}`);
  const v = S.check(p.story ? p.target : p.text, p.solution, p.story ? { word: true } : undefined);
  ok(v.ok && v.firstWrong < 0 && v.state === 'complete', `${tag}: the engine finishes the fresh problem's worked solution`);
  const ex = {}; ex[f.id] = true;
  const g = F.fresh(it, { seed: 3, exclude: ex });
  ok(g === null || g.id !== f.id, `${tag}: a problem already used this visit is skipped`);
  ok(same(F.fresh(it, { seed: 3 }), f), `${tag}: the same seed gives the same fresh problem`);
});
{
  // find.moveNames (hand-checked): each key an offered item, each value a move of data/moves.json that differs from the
  // planner's reading; a pool that is drawn again and loses one of these ids fails here
  const names = Object.keys(R.moveNames);
  ok(names.length >= 4 && names.every((id) => ITEMS.some((it) => it.id === id)), `every find.moveNames key is an offered item (${names.filter((id) => !ITEMS.some((it) => it.id === id)).join(', ') || 'all'})`);
  ok(names.every((id) => moveIds.includes(R.moveNames[id])), 'every find.moveNames value is a data/moves.json id');
  names.forEach((id) => { const it = ITEMS.find((x) => x.id === id); ok(!!it && it.moveName === R.moveNames[id] && it.move !== it.moveName, `${id}: named "${R.moveNames[id]}", not the planner's "${it && it.move}"`); });
  const q = ITEMS.find((x) => x.id === 'pool-quad-sqrt-binomial-4');
  if (ok(!!q, 'pool-quad-sqrt-binomial-4 is offered')) {
    let st = F.init(q, { seed: 1 });
    [{ type: 'tap', line: q.slip }, { type: 'pick', id: q.mistake }, { type: 'say', words: 4 }, { type: 'show' }].forEach((ev) => { st = F.step(st, ev).state; });
    const v = F.view(st);
    ok(v.phase === 'after' && v.move === 'undo-add-sub' && v.side.slip.move === 'undo-add-sub' && v.side.fixed.move === 'undo-add-sub', `(x − 5)² − 4 = 12 to (x − 5)² = 16 is named "undo adding or subtracting", not the quadratic formula (${v.move})`);
    ok(q.move === 'quadratic-formula' ? true : moveIds.includes(q.move), 'the fresh problem is still found by the planner\'s move');
  }
}
ok(withFresh >= ITEMS.length * 0.9, `at least 9 in 10 items have a fresh problem with the same move (${withFresh} of ${ITEMS.length})`);

// ---------------------------------------------------------------- 6. the flow: scripted students
const LEAKS = { texts: 0 };
// every text a step can put on screen, in both languages: the message, the choices' labels, the hint
function shown(it, res, lang) {
  const out = [];
  res.effects.forEach((e) => {
    if (e.type === 'say') { const m = fill(lang, e.key, e.params); ok(typeof m === 'string' && !/\{[a-z]+\}/.test(m), `${it.id}: the message ${e.key} exists in ${lang} with every blank filled ("${m}")`); out.push(m); }
    if (e.type === 'hint') out.push(questionOf(lang, e.mistake, e.n, e.p));
  });
  const v = F.view(res.state);
  if (v.message) out.push(fill(lang, v.message.key, v.message.params));
  (v.choices || []).forEach((c) => out.push(labelOf(lang, c.id)));
  return out;
}
// does a text hold the corrected line? A corrected line that is a word ("prime") is looked for as a whole word, so
// that "primer desliz" is not taken for it; any other line is looked for with the spaces dropped
function holdsFix(it, t) {
  const fixed = squash(it.corrected);
  if (fixed.length < 2) return false;
  if (/^[a-z ]+$/i.test(it.corrected.trim())) return new RegExp('(^|[^a-záéíóúñü])' + it.corrected.trim().toLowerCase() + '($|[^a-záéíóúñü])').test(String(t).toLowerCase());
  // a line's name ("line 2", "la línea 2") is not math: "line 2 have done" does not hold the corrected line "2h"
  return squash(String(t).replace(/\b(line|l[ií]nea)\s+\d+\b/gi, '$1 §')).indexOf(fixed) >= 0;
}
function leakFree(it, P, texts, where) {
  const lo = it.word ? { model: it.text } : undefined;
  texts.forEach((t) => {
    LEAKS.texts++;
    ok(!S.leakCheck(String(t), P, lo), `${it.id} ${where}: passes the leak guard ("${t}")`);
    ok(!holdsFix(it, t), `${it.id} ${where}: does not hold the corrected line ("${t}")`);
  });
}
// before the fix step is over, the view holds no corrected line: every string in it but the sample's own lines
function viewClean(it, v, where) {
  const fixed = squash(it.corrected), found = [];
  (function walk(x, key) {
    if (typeof x === 'string') { if (key !== 'text' && key !== 'problem' && holdsFix(it, x)) found.push(x); if (key === 'text' && squash(x) === fixed) found.push(x); }
    else if (x && typeof x === 'object') Object.keys(x).forEach((k) => walk(x[k], k));
  }(v, ''));
  ok(found.length === 0 && v.side === null && v.move === null && v.fresh === null, `${it.id} ${where}: the view holds no corrected line, no side-by-side and no move name before the fix step is over`);
  ok(!it.word || v.problem === null, `${it.id} ${where}: a story's target equation is never in the view`);
}
// (the fresh problem is worked out once per item here: init() does the same work on its own, checked in section 5)
const FRESH = {}, PROBLEM = {};
function run(it, events, opts) {
  const P = PROBLEM[it.id] || (PROBLEM[it.id] = S.analyzeProblem(it.text));
  if (!Object.prototype.hasOwnProperty.call(FRESH, it.id)) FRESH[it.id] = F.fresh(it, { seed: 5 });
  let st = F.init(it, Object.assign({ seed: 5, fresh: FRESH[it.id] }, opts || {}));
  const all = [];
  viewClean(it, F.view(st), 'start');
  events.forEach((ev, i) => {
    const before = JSON.stringify(st), res = F.step(st, typeof ev === 'function' ? ev(st) : ev);
    ok(JSON.stringify(st) === before, `${it.id}: step ${i + 1} does not change the record it is given`);
    const over = res.state.phase === 'after' || res.state.phase === 'done';
    ['en', 'es'].forEach((lang) => { const texts = shown(it, res, lang); if (!over || st.phase === 'spot' || st.phase === 'label' || st.phase === 'say') leakFree(it, P, texts, `step ${i + 1} ${lang}`); });
    if (!over) viewClean(it, F.view(res.state), `step ${i + 1}`);
    all.push(res);
    st = res.state;
  });
  return { state: st, results: all, view: F.view(st), record: F.record(st) };
}
const XP_FIND = require('../src/tree-config.js').game.xp.find;
let xpHidden = 0;
ok(typeof XP_FIND === 'number' && XP_FIND > 0 && XP_FIND <= require('../src/tree-config.js').game.xp.solvedWithHelp, 'game.xp.find is in src/tree-config.js: small, never zero');
ok(require('../src/tree-config.js').progress.findCountsAsSolve === false, 'progress.findCountsAsSolve is false by default: a round does not count toward done');
// every label an item can show (the planted one and every fair other choice, not only the three of one seed) and its
// hint, in both languages, with the line names filled in
ITEMS.forEach((it) => {
  const P = S.analyzeProblem(it.text), texts = [];
  ['en', 'es'].forEach((lang) => {
    [it.mistake].concat(it.distractors).forEach((id) => { texts.push(labelOf(lang, id)); texts.push(catalogLabelOf(lang, id)); });
    texts.push(questionOf(lang, it.mistake, it.slip + 1, it.slip));
    it.lines.forEach((l, k) => texts.push(lineName(lang, k + 1)));
    // the page's own words before the fix step is over, {n} filled with the slip line's number
    PAGE_BEFORE.forEach((k) => texts.push(fill(lang, k, { n: it.slip + 1 })));
  });
  leakFree(it, P, texts, 'labels, hint and page words');
  // the XP line shows a number of its own: the page hides it for an item where the leak guard reads that number as the
  // answer (src/app.js fmSafe); counted here
  if (['en', 'es'].some((lang) => S.leakCheck(fill(lang, 'find-xp', { n: XP_FIND }), P, it.word ? { model: it.text } : undefined))) xpHidden++;
});
const otherLine = (it) => (it.slip === 0 ? 1 : 0);
const wrongPick = (st, k) => st.choices.filter((c) => c !== st.item.mistake)[k || 0];
const types = (res) => res.effects.map((e) => (e.type === 'say' ? e.key : e.type));
let scripted = 0;
ITEMS.forEach((it) => {
  const tag = it.id, n = it.slip + 1;
  // (a) spotted on the first tap, the right label, own words, the right fix, the fresh problem
  let a = run(it, [{ type: 'tap', line: it.slip }, { type: 'pick', id: it.mistake }, { type: 'say', words: 6 }, { type: 'hint' }, { type: 'fix', text: it.corrected }, { type: 'next' }]);
  ok(same(types(a.results[0]), ['spotted', 'find-spot-yes']) && a.results[0].effects[0].xp === true && a.results[0].state.phase === 'label', `${tag} (a): the first tap on the slip line is "spotted", with the XP`);
  ok(same(types(a.results[1]), ['label', 'find-pick-yes']) && a.results[1].state.phase === 'say', `${tag} (a): the right label goes on to the own-words step`);
  ok(same(types(a.results[2]), ['find-say-kept']) && a.results[2].state.phase === 'fix', `${tag} (a): the own words go on to the fix`);
  ok(same(types(a.results[3]), ['hint']) && a.results[3].effects[0].mistake === it.mistake && a.results[3].effects[0].field === 'question' && a.results[3].effects[0].n === n && a.results[3].effects[0].p === it.slip, `${tag} (a): the hint is the mistake's built-in question for line ${n}`);
  ok(same(types(a.results[4]), ['fixed', 'find-fix-yes', 'feedback']) && a.results[4].state.phase === 'after', `${tag} (a): the corrected line is accepted, and the picture may show now`);
  ok(a.state.phase === 'done' && (a.state.fresh ? same(types(a.results[5]), ['open']) && a.results[5].effects[0].problem === a.state.fresh.id : same(types(a.results[5]), ['none-left'])), `${tag} (a): then the fresh problem (or none left)`);
  // (step Q13, changed on purpose: the record says whether the own-words step was skipped)
  ok(same(a.record, { item: it.id, skill: it.skill, mistake: it.mistake, phase: 'done', again: false, spotted: true, found: true, marked: false, otherTaps: 0, label: 'first', said: true, words: 6, skipped: false, hint: true, fixTries: 0, fixed: 'alone', fresh: a.state.fresh ? a.state.fresh.id : null, stopped: false }), `${tag} (a): the record`);
  ok(a.view.side && a.view.side.slip.line === it.lines[it.slip] && a.view.side.fixed.line === it.corrected && a.view.side.slip.move === it.moveName && a.view.side.fixed.move === it.moveName && a.view.move === it.moveName && a.view.side.slip.n === n && a.view.side.slip.mistake === it.mistake, `${tag} (a): after the fix the view holds both lines, each with the move`);

  // (b) two taps on other lines, then the slip line is marked (not spotted); with only two lines, the other line and
  //     then the slip line (found, not spotted). Then a label that does not match, and the right one
  const o = otherLine(it), others = it.lines.map((l, k) => k).filter((k) => k !== it.slip), long = others.length >= 2;
  let b = run(it, [{ type: 'tap', line: o }, { type: 'tap', line: o }, { type: 'tap', line: long ? others[1] : it.slip }, (st) => ({ type: 'pick', id: wrongPick(st) }), { type: 'pick', id: it.mistake }, { type: 'say', words: 1 }, { type: 'fix', text: it.corrected }]);
  ok(same(types(b.results[0]), [o < it.slip ? 'find-spot-before' : 'find-spot-after']) && b.results[0].effects[0].params.n === o + 1 && b.results[0].state.phase === 'spot', `${tag} (b): a tap on line ${o + 1} says ${o < it.slip ? 'it checks out' : 'it comes after the first slip'}`);
  ok(F.view(b.results[0].state).lines[o].mark === (o < it.slip ? 'checks-out' : 'after') && !F.view(b.results[0].state).lines[o].tappable && F.view(b.results[0].state).slip === null, `${tag} (b): the tapped line is marked in words and the slip line is still not given away`);
  ok(b.results[1].effects.length === 0 && b.results[1].state.others === 1, `${tag} (b): the same line tapped again is not counted twice`);
  if (long) ok(same(types(b.results[2]), ['marked', 'find-spot-marked']) && b.results[2].effects[0].line === it.slip && b.results[2].state.marked && !b.results[2].state.spotted && b.results[2].state.phase === 'label', `${tag} (b): after two other taps the slip line is marked and the flow goes on, not spotted`);
  else ok(same(types(b.results[2]), ['find-spot-found']) && !b.results[2].state.marked && !b.results[2].state.spotted && b.results[2].state.phase === 'label', `${tag} (b): with two lines, the slip line after the other one is found, not spotted`);
  ok(!b.results.some((res) => res.effects.some((e) => e.type === 'spotted')), `${tag} (b): no "Spotted it" and no XP`);
  ok(same(types(b.results[3]), ['find-pick-again']) && b.results[3].state.phase === 'label' && b.results[3].effects[0].params.n === n, `${tag} (b): a label that does not match gets "Look at line ${n} again" and one more try`);
  ok(F.view(b.results[3].state).choices.filter((c) => c.tried).length === 1 && F.view(b.results[3].state).choices.every((c) => c.right === null) && F.view(b.results[3].state).label.mistake === null, `${tag} (b): the tried label is marked as tried, the right one is not given away`);
  ok(same(types(b.results[4]), ['label', 'find-pick-yes']) && b.record.label === 'second' && b.record.spotted === false && b.record.marked === long && b.record.found === !long && b.record.otherTaps === (long ? 2 : 1) && b.record.fixed === 'alone', `${tag} (b): the second pick is right; the record says ${long ? 'marked' : 'found'}, second pick, fixed`);

  // (c) the slip line after one other tap (found, not spotted); two labels that do not match, then the answer is shown;
  //     two fixes that do not work, then both lines side by side
  let c = run(it, [{ type: 'tap', line: o }, { type: 'tap', line: it.slip }, (st) => ({ type: 'pick', id: wrongPick(st, 0) }), (st) => ({ type: 'pick', id: wrongPick(st, 1) }),
    { type: 'say', words: 0 }, { type: 'say', words: 3 }, { type: 'fix', text: it.lines[it.slip] }, { type: 'fix', text: '???' }, { type: 'fix', text: '' }, { type: 'fix', text: it.lines[it.slip] }, { type: 'next' }]);
  ok(same(types(c.results[1]), ['find-spot-found']) && !c.results[1].state.spotted && !c.results[1].state.marked, `${tag} (c): the slip line on the second tap is found, but not "spotted"`);
  ok(same(types(c.results[3]), ['label', 'find-pick-shown']) && c.results[3].effects[0].shown === true && c.results[3].state.phase === 'say' && F.view(c.results[3].state).label.mistake === it.mistake, `${tag} (c): after two labels that do not match, the matching one is shown`);
  ok(same(types(c.results[4]), ['find-say-more']) && c.results[4].state.phase === 'say' && c.results[5].state.phase === 'fix', `${tag} (c): an empty own-words box asks for a few words first`);
  ok(same(types(c.results[6]), ['find-fix-again']) && c.results[6].state.fixTries === 1 && c.results[6].state.phase === 'fix', `${tag} (c): a fix that does not work gets one more try`);
  ok(same(types(c.results[7]), ['unreadable', 'find-fix-unread']) && c.results[7].state.fixTries === 1 && c.results[8].effects.length === 0 && c.results[8].state.fixTries === 1, `${tag} (c): text the engine cannot read and an empty box are not tries`);
  ok(same(types(c.results[9]), ['side-by-side', 'feedback']) && c.results[9].state.phase === 'after' && c.results[9].state.shown && !c.results[9].state.fixed, `${tag} (c): after two fixes that do not work, both lines are shown side by side`);
  ok(c.view.side.shown === true && c.view.side.fixed.line === it.corrected && c.record.fixed === 'shown' && c.record.label === 'shown' && c.record.fixTries === 2, `${tag} (c): the record says shown how`);

  // (d) "Show me how" right away; stopping
  let d = run(it, [{ type: 'tap', line: it.slip }, { type: 'pick', id: it.mistake }, { type: 'say', words: 2 }, { type: 'show' }]);
  ok(same(types(d.results[3]), ['side-by-side', 'feedback']) && d.state.phase === 'after' && d.record.fixed === 'shown' && d.record.fixTries === 0 && d.record.spotted === true, `${tag} (d): "Show me how" shows both lines; "spotted" stays`);
  let e = run(it, [{ type: 'tap', line: it.slip }, { type: 'stop' }, { type: 'pick', id: it.mistake }]);
  ok(e.state.phase === 'done' && e.state.stopped && e.results[2].effects.length === 0 && e.record.fixed === 'no', `${tag} (e): stopping ends the round; nothing after it counts`);
  // (f) "Skip this step" (step Q13): past the own-words step with nothing said; the fix is still the student's, and the corrected
  //     line stays off the view until it is over; the row says skipped, never a missing answer
  let g = run(it, [{ type: 'skip' }, { type: 'tap', line: it.slip }, { type: 'skip' }, { type: 'pick', id: it.mistake }, { type: 'say', words: 0 }, { type: 'skip' }, { type: 'skip' }]);
  ok(g.results[0].state.phase === 'spot' && g.results[2].state.phase === 'label' && g.results[5].effects.length === 0 && g.state.phase === 'fix' && g.record.skipped === true && g.record.said === false && g.record.words === 0, `${tag} (f): Skip works in the own-words step only, says nothing and goes on to the fix`);
  ok(g.view.side === null && g.view.say.skipped === true && g.view.say.said === false && F.teacherSummary([g.record]).rows[0].ownWords === 'skipped', `${tag} (f): after Skip the corrected line is still not in the view; the teacher's row says "skipped"`);
  scripted += 6;
});
// events that do not fit the phase change nothing
{
  const it = ITEMS[0];
  let st = F.init(it, { seed: 1 });
  [{ type: 'pick', id: it.mistake }, { type: 'say', words: 3 }, { type: 'fix', text: it.corrected }, { type: 'show' }, { type: 'hint' }, { type: 'next' }, { type: 'tap', line: -1 }, { type: 'tap', line: 99 }, { type: 'tap', line: 0.5 }, { type: 'tap' }, { type: 'nope' }, null, {}].forEach((ev) => {
    const res = F.step(st, ev);
    ok(res.state === st && res.effects.length === 0, `an event that does not fit the first step changes nothing (${JSON.stringify(ev)})`);
  });
  st = F.step(st, { type: 'tap', line: it.slip }).state;
  ok(F.step(st, { type: 'pick', id: 'no-such-id' }).state === st && F.step(st, { type: 'pick', id: it.distractors.find((d) => !st.choices.includes(d)) || 'other' }).state === st, 'a pick that is not one of the three choices changes nothing');
  const miss = wrongPick(st), st2 = F.step(st, { type: 'pick', id: miss }).state;
  ok(F.step(st2, { type: 'pick', id: miss }).state === st2, 'the same label picked again changes nothing');
  ok(F.init(null) === null && F.init({ ok: false, reason: 'short' }) === null && F.view(null) === null && F.record(null) === null && F.step(null, { type: 'tap', line: 0 }).effects.length === 0, 'no item, no round');
  // the view before the slip line is known: no line is marked as the slip, no choices yet
  const v0 = F.view(F.init(it, { seed: 1 }));
  ok(v0.phase === 'spot' && v0.slip === null && v0.choices === null && v0.label === null && v0.lines.every((l) => l.mark === null && l.tappable) && v0.lines.length === it.lines.length && v0.tapsLeft === R.tapsBeforeMark, 'at the start the view shows the numbered lines, each one to tap, and does not say where the slip is');
  const v1 = F.view(st);
  ok(v1.slip === it.slip + 1 && v1.lines[it.slip].mark === 'slip' && v1.lines.every((l) => !l.tappable) && v1.choices.length === 3 && v1.choices.every((c) => c.open && c.right === null), 'once the slip line is found it is marked and the three choices open');
}
// config overrides
{
  const it = ITEMS.find((x) => x.lines.length >= 3 && x.slip >= 1) || ITEMS[0];
  let st = F.init(it, { seed: 1, config: { tapsBeforeMark: 1, pickTries: 1, fixTries: 1, sayMinWords: 0 } });
  let res = F.step(st, { type: 'tap', line: otherLine(it) });
  ok(res.state.marked && res.state.phase === 'label', 'tapsBeforeMark 1: one other tap marks the line');
  res = F.step(res.state, { type: 'pick', id: wrongPick(res.state) });
  ok(res.state.labelShown && res.state.phase === 'say', 'pickTries 1: one label that does not match shows the answer');
  res = F.step(res.state, { type: 'say', words: 0 });
  ok(res.state.phase === 'fix' && !res.state.said && types(res)[0] === 'find-fix-start', 'sayMinWords 0: an empty box goes on');
  res = F.step(res.state, { type: 'fix', text: it.lines[it.slip] });
  ok(res.state.shown && res.state.phase === 'after', 'fixTries 1: one fix that does not work shows both lines');
  const big = ITEMS.find((x) => x.lines.length >= 4), far = big.lines.map((l, k) => k).filter((k) => k !== big.slip);
  st = F.init(big, { seed: 1, fresh: null, config: { tapsBeforeMark: 3 } });
  res = F.step(F.step(st, { type: 'tap', line: far[0] }).state, { type: 'tap', line: far[1] });
  ok(res.state.phase === 'spot' && res.state.others === 2 && F.view(res.state).tapsLeft === 1, 'tapsBeforeMark 3: two other taps do not mark the line yet');
  ok(F.step(res.state, { type: 'tap', line: far[2] }).state.marked, 'tapsBeforeMark 3: the third other tap marks it');
  ok(F.item(byProblem[it.id], { es: ES, config: { minLines: 99 } }).reason === 'short', 'minLines from the config');
  ok(F.item(byProblem[it.id], { es: ES, config: { notChoices: R.notChoices.concat(it.distractors) } }).reason === 'few-choices', 'with every other choice ruled out the item is not offered');
  ok(F.item(byProblem[it.id], { es: ES, config: { loose: [{ mistake: it.mistake, skill: it.skill }] } }).reason === 'loose-label', 'a loose-label rule takes the item out');
  ok(F.item(byProblem[it.id], { es: ES, config: { loose: [{ mistake: it.mistake, id: it.id }] } }).reason === 'loose-label' && F.item(byProblem[it.id], { es: ES, config: { loose: [{ mistake: it.mistake, id: 'no-such-problem' }] } }).ok === true, 'a loose-label rule may name one problem by its id, and then takes out only that problem');
  // x/d = p − 6 written as x = dp − 6: nothing is divided, so "Divided only some of the terms" is not offered for it;
  // the skill's real divisions stay
  ok(F.item(byProblem['pool-lin-literal-coef-6'], OPTS).reason === 'loose-label', 'pool-lin-literal-coef-6 (a multiplication that missed a term) is not offered');
  ok(['pool-lin-literal-coef-3', 'pool-lin-literal-coef-9'].every((id) => { const x = F.item(byProblem[id], OPTS); return x.ok && x.mistake === 'divide-one-term'; }), 'the two real "divided only some of the terms" items of lin-literal-coef stay');
  ok(F.init(it, { seed: 1, fresh: null }).fresh === null && F.init(it, { seed: 1, fresh: { id: 'lin-1', sameMove: true } }).fresh.id === 'lin-1', 'the page may hand init() the fresh problem it chose');
  // an item seen before this visit (again): finding its line is not "spotted", pays no XP and is left out of the counts
  {
    const first = F.step(F.init(it, { seed: 1, fresh: null }), { type: 'tap', line: it.slip }), rep2 = F.step(F.init(it, { seed: 1, fresh: null, again: true }), { type: 'tap', line: it.slip });
    ok(first.state.spotted === true && first.effects.some((e) => e.type === 'spotted'), 'the first round: the first tap on the slip line is spotted');
    ok(rep2.state.again === true && rep2.state.spotted === false && rep2.state.phase === 'label' && !rep2.effects.some((e) => e.type === 'spotted') && same(types(rep2), ['find-spot-found']), 'the same item again: no "spotted" effect (so no XP), and the plain "Yes, the first slip is on line n."');
    const r1 = F.record(first.state), r2 = F.record(rep2.state);
    ok(r1.again === false && r1.spotted === true && r2.again === true && r2.spotted === false && r2.found === true, 'the repeat\'s row says "again" and not "spotted"');
    const one = F.spottedBySkill([r1]), two = F.spottedBySkill([r1, r2, r2, r2]);
    ok(same(one, two) && one[it.skill] === 1, '"Spotted it: n" does not grow with repeats');
    const sum = F.teacherSummary([r1, r2, r2, r2]);
    ok(sum.rounds === 4 && sum.first === 1 && sum.again === 3 && sum.spotted === 1 && sum.mistakes.reduce((n, m) => n + m.n, 0) === 1, 'the teacher counts leave the repeats out');
    ok(/spotted 1 of 1 on the first tap/.test(sum.line) && /3 more rounds on an item seen before this visit \(not counted\)/.test(sum.line), `the teacher line says so ("${sum.line}")`);
    ok(sum.rows.length === 4 && sum.rows[0].spotted === 'yes, first tap' && sum.rows.slice(1).every((row) => row.spotted === 'seen before this visit'), 'the tutor rows mark each repeat "seen before this visit"');
  }
}
// offered(): only for a skill that is working or done, or with one solve this visit
{
  ok(F.offered('working', 0) && F.offered('done', 0) && F.offered('refresh', 0) && F.offered('today', 0), 'offered for a skill that is working, done, done today (step C2) or ready for a refresh');
  ok(!F.offered('open', 0) && !F.offered('locked', 0) && !F.offered('soon', 0) && !F.offered(null, 0) && !F.offered(undefined), 'not offered for a skill that is open, locked or coming soon with no solve');
  ok(F.offered('open', 1) && F.offered('locked', 2) && !F.offered('open', 0), 'offered after one solve this visit');
  ok(!F.offered('open', 1, { config: { offer: { solves: 2 } } }) && F.offered('open', 1, { config: { offer: { statuses: ['open'] } } }), 'the offer rule follows the config');
  // step Q13: a teacher's link names the skill, or the teacher view is on (`given`): offered whatever its status
  ok(['locked', 'open', 'soon', null].every((s) => F.offered(s, 0, { given: true })) && !F.offered('locked', 0, { given: false }) && !F.offered('locked', 0, {}), 'given (a teacher\'s way in): a locked skill is offered; without it nothing changes');
  // order(): the good ones first; every id comes back once
  {
    const ST = { a: 'open', b: 'done', c: 'working', d: 'refresh', e: 'done', f: 'locked', g: 'done', h: 'working' }, ON = { b: '2026-12-01', e: '2026-12-09', g: '2026-12-09' }, IDS = Object.keys(ST);
    const by = (o) => F.order(IDS, Object.assign({ statusOf: (id) => ST[id], freshOf: (id) => ON[id] }, o)).join('');
    ok(by({}) === 'chdgebaf', 'order: working, ready for a refresh, done (the freshest first, on one day the later one of the map), then the rest', by({}));
    ok(F.order(IDS, { statusOf: (id) => (ST[id] === 'done' ? 'today' : ST[id]), freshOf: (id) => ON[id] }).join('') === 'chdgebaf', 'order: a skill done today is placed as a done one (step C2)');
    ok(by({ recent: ['b', 'h'] }) === 'bhcdgeaf', 'order: practiced this visit first, the latest first', by({ recent: ['b', 'h'] }));
    ok(by({ given: ['f', 'a'], recent: ['a', 'b'] }) === 'fabchdge', 'order: what a teacher\'s link names comes before everything, in the link\'s order', by({ given: ['f', 'a'], recent: ['a', 'b'] }));
    ok(F.order([], {}).length === 0 && F.order(['x', 'y']).join('') === 'xy' && IDS.join('') === 'abcdefgh', 'order: an empty list, no options, and the list given is not changed');
  }
}

// ---------------------------------------------------------------- 7. a random-student fuzz
let fuzzSteps = 0, fuzzRounds = 0;
{
  let seed = 20261111;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const pickOf = (list) => list[Math.floor(rnd() * list.length)];
  const SECRET = 'zqxj-secret-words', rows = [];
  const ORDER = F.phases;
  for (let round = 0; round < 600; round++) {
    const it = pickOf(ITEMS);
    let st = F.init(it, Object.assign({ seed: round, again: round % 7 === 3 }, round % 20 ? { fresh: null } : {})), spottedFx = 0, threw = null;
    const firstTap = { line: null };
    for (let i = 0; i < 40 && st.phase !== 'done'; i++) {
      const kind = pickOf(['tap', 'tap', 'pick', 'pick', 'say', 'say', 'skip', 'hint', 'fix', 'fix', 'show', 'next', 'stop', 'junk']);
      let ev;
      if (kind === 'tap') ev = { type: 'tap', line: pickOf([0, 1, 2, 3, it.slip, it.slip, -1, 50, 1.5, 'x', undefined]) };
      else if (kind === 'pick') ev = { type: 'pick', id: pickOf(st.choices.concat(['other', 'nope', undefined, 7])) };
      else if (kind === 'say') ev = { type: 'say', words: pickOf([0, 1, 5, -3, 2.7, 'many', undefined]), text: SECRET };
      else if (kind === 'fix') ev = { type: 'fix', text: pickOf([it.corrected, it.lines[it.slip], it.lines[0], '', '???', SECRET, 'x = ' + Math.floor(rnd() * 9), null, 12, '2x + ' + Math.floor(rnd() * 9) + ' = 14']) };
      else if (kind === 'junk') ev = pickOf([null, undefined, {}, { type: 'what' }, 'tap', 3, { type: 'stop', extra: SECRET }]);
      else ev = { type: kind };
      if (kind === 'stop' && rnd() < 0.7) continue;   // let most rounds run on
      const before = JSON.stringify(st);
      let res;
      try { res = F.step(st, ev); F.view(res.state); F.record(res.state); } catch (err) { threw = err; break; }
      fuzzSteps++;
      ok(JSON.stringify(st) === before, `fuzz ${round}: the record given is not changed (${JSON.stringify(ev)})`);
      ok(ORDER.indexOf(res.state.phase) >= ORDER.indexOf(st.phase), `fuzz ${round}: the flow never goes back (${st.phase} -> ${res.state.phase})`);
      if (ev && ev.type === 'tap' && firstTap.line === null && res.state.taps.length === 1) firstTap.line = res.state.taps[0];
      spottedFx += res.effects.filter((e) => e.type === 'spotted').length;
      ok(res.state.phase === 'after' || res.state.phase === 'done' ? true : F.view(res.state).side === null, `fuzz ${round}: no side-by-side before the fix step is over`);
      st = res.state;
    }
    ok(threw === null, `fuzz ${round}: no step throws (${threw && threw.message})`);
    ok(st.spotted === (firstTap.line === it.slip && !st.again) && st.again === (round % 7 === 3) && spottedFx === (st.spotted ? 1 : 0), `fuzz ${round}: "spotted" exactly when the first tap is the slip line on an item not seen before, and the XP once`);
    ok(!(st.spotted && st.marked) && !(st.fixed && st.shown) && st.fixTries <= R.fixTries && st.others <= R.tapsBeforeMark && st.picks.length <= R.pickTries, `fuzz ${round}: the counts stay inside the config`);
    ok(JSON.stringify(st).indexOf(SECRET) < 0 && JSON.stringify(F.record(st)).indexOf(SECRET) < 0 && JSON.stringify(F.view(st)).indexOf(SECRET) < 0, `fuzz ${round}: the student's words and typed lines are never kept`);
    rows.push(F.record(st));
    fuzzRounds++;
  }
  // the teacher's rows: ids, labels and counts only
  const sum = F.teacherSummary(rows);
  const firsts = rows.filter((r) => !r.again);
  ok(sum.rounds === rows.length && sum.rows.length === rows.length && sum.first === firsts.length && sum.again === rows.length - firsts.length && sum.again > 0 && sum.spotted === rows.filter((r) => r.spotted).length && sum.fixedAlone === firsts.filter((r) => r.fixed === 'alone').length && sum.shown === firsts.filter((r) => r.fixed === 'shown').length, 'the teacher summary counts the rounds, the spotted ones and the fixes');
  ok(sum.fixedAlone + sum.shown + sum.notFixed === sum.first && sum.mistakes.reduce((n, m) => n + m.n, 0) === sum.first && sum.first + sum.again === sum.rounds, 'the teacher summary adds up (rounds on an item seen before are left out of the counts)');
  ok(sum.mistakes.every((m) => D.mistakeById(m.id).label === m.label) && /^Find the mistake: spotted \d+ of \d+ on the first tap; fixed \d+ alone/.test(sum.line), `the teacher line is English, with catalog labels ("${sum.line.slice(0, 90)}…")`);
  ok(JSON.stringify(sum).indexOf(SECRET) < 0, 'the teacher summary holds none of the student\'s words');
  const KEYS = ['item', 'skill', 'mistake', 'phase', 'again', 'spotted', 'found', 'marked', 'otherTaps', 'label', 'said', 'words', 'skipped', 'hint', 'fixTries', 'fixed', 'fresh', 'stopped'];
  ok(rows.every((r) => same(Object.keys(r), KEYS) && Object.keys(r).every((k) => r[k] === null || typeof r[k] === 'boolean' || typeof r[k] === 'number' || (typeof r[k] === 'string' && /^[a-z0-9-]+$/i.test(r[k])))), 'a record row holds ids, counts and true / false only');
  const bySk = F.spottedBySkill(rows);
  ok(Object.keys(bySk).reduce((n, k) => n + bySk[k], 0) === sum.spotted && Object.keys(bySk).every((k) => !!bySkill[k]), '"Spotted it: n" per skill adds up to the spotted rounds');
  // the "spotted" column of the tutor view's rows, one of each kind
  const kinds = { 'seen before this visit': 0, 'yes, first tap': 0, 'yes, after another tap': 0, 'no, the line was marked': 0, 'not reached': 0 };
  sum.rows.forEach((row, i) => { kinds[row.spotted]++; ok(row.spotted === (rows[i].again ? 'seen before this visit' : rows[i].spotted ? 'yes, first tap' : rows[i].found ? 'yes, after another tap' : rows[i].marked ? 'no, the line was marked' : 'not reached'), `teacher row ${i}: the spotted column (${row.spotted})`); });
  ok(Object.keys(kinds).length === 5 && Object.keys(kinds).every((k) => kinds[k] > 0), `the random rounds reach every kind of teacher row (${JSON.stringify(kinds)})`);
  ok(sum.rows.every((row) => /^(yes|no)/.test(row.fixed) && /^(first pick|second pick|shown|not reached)$/.test(row.label) && /^(none|skipped|\d+ words?)$/.test(row.ownWords) && D.mistakeById(row.mistake).label === row.mistakeLabel), 'each teacher row: the mistake by its catalog label, the label pick, a word count, fixed or not');
  ok(F.teacherSummary([]).line === '' && F.teacherSummary(null).rounds === 0 && same(F.spottedBySkill(null), {}), 'no rounds, no teacher line');
  // the state holds no typed line and no words even right after a fix
  const it = ITEMS[0];
  let st = F.step(F.step(F.step(F.init(it, { seed: 1 }), { type: 'tap', line: it.slip }).state, { type: 'pick', id: it.mistake }).state, { type: 'say', words: 4, text: SECRET }).state;
  st = F.step(st, { type: 'fix', text: it.corrected + ' ' }).state;
  const keep = JSON.parse(JSON.stringify(st)); delete keep.item;
  ok(st.fixed && JSON.stringify(keep).indexOf(squash(it.corrected)) < 0 && JSON.stringify(keep).indexOf(it.corrected) < 0 && st.words === 4, 'after a fix the record keeps "fixed" and the word count, not the typed line or the words');
}

// ---------------------------------------------------------------- 8. plain ES5, no DOM, storage, clock or network
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'find.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`|\.\.\.|\bclass\b|\bawait\b|\basync\b/.test(src), 'find.js is plain ES5');
  ok(!/document\.|window\.|localStorage|sessionStorage|indexedDB|cookie|fetch\(|XMLHttpRequest|sendBeacon|Date\.now|new Date\(|setTimeout|setInterval|Math\.random/.test(src), 'find.js: no DOM, storage, network, clock or randomness of its own');
  ok(/root\.StepCheckFind = factory\(/.test(src) && /module\.exports = factory\(/.test(src), 'find.js is UMD (window.StepCheckFind)');
  const cfg = fs.readFileSync(path.join(__dirname, '..', 'src', 'steps-config.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(cfg), 'steps-config.js stays plain ES5');
  // no number of the flow is written into the module: they come from the find section
  ok(/R\.tapsBeforeMark/.test(src) && /R\.fixTries/.test(src) && /R\.pickTries/.test(src) && /R\.minLines/.test(src) && /R\.choices/.test(src), 'the numbers of the flow come from the find section of src/steps-config.js');
}

// ---------------------------------------------------------------- the per-skill count table
const dropped = Object.keys(CAT.dropped).sort((a, b) => CAT.dropped[b] - CAT.dropped[a]).map((k) => `${k} ${CAT.dropped[k]}`).join(', ');
console.log('  Find the mistake: items per skill');
console.log('  skill | items');
CAT.counts.forEach((c) => console.log(`  ${c.skill} | ${c.items}`));
console.log(`  total | ${CAT.total} items in ${CAT.skills} skills (of ${D.problems.length} bank problems; not offered: ${dropped})`);
console.log(`  fix paths: ${ITEMS.length} corrected lines accepted and ${ITEMS.length} planted lines not accepted by the engine; fresh problem with the same move: ${withFresh} items, none: ${noFresh} (no move name: ${noMove})`);
console.log(`  the XP line ("+${XP_FIND} XP") is hidden by the page for ${xpHidden} items, where the leak guard reads that number as the answer`);
console.log(`  flow: ${scripted} scripted rounds, ${fuzzRounds} random rounds (${fuzzSteps} steps); leak guard: ${LEAKS.texts} texts shown before the fix step is over, English and Spanish`);

if (process.argv.includes('--strings')) {
  console.log('\nkey | English | Spanish');
  Object.keys(WORDS.en).forEach((k) => console.log(`${k} | ${WORDS.en[k]} | ${WORDS.es[k]}`));
}

fails.slice(0, 40).forEach((f) => console.log('FAIL find: ' + f));
console.log(`Find the mistake: ${CAT.total} items in ${CAT.skills} skills; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
