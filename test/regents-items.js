/*
 * Checks the Regents practice items (data/regents-items.json, written by scripts/regents-gen.js from
 * scripts/regents-templates*.js; six improvements, Part 3, item 6) in Node.
 * Usage: node test/regents-items.js
 *
 *  - the committed file is exactly what the generator writes now (run node scripts/regents-gen.js);
 *  - every item keeps every rule of the item format (StepCheckRegents.validate), has a unique id, skills from the
 *    skill map with an Algebra I main skill, the category of that skill, and carries its template and seed;
 *  - multiple choice: four different choices; the right one is finished work for the engine; each of the other three
 *    is flagged by the engine as line 1 AND named by StepCheckData.pickMistake as the catalog mistake the item says
 *    (never "other"); a choice shown that is not its own line does not fail to follow from that line and is not a
 *    right answer; a question in words with a `proof` (an ordinary engine problem behind it) has that proof run again;
 *  - shown work: the engine finishes the solution line by line with no line flagged; credit() gives full credit for
 *    the item's own solution; every planted slip of the item's template earns exactly the credit the template states;
 *    a calculator item gives full credit for its answer line alone;
 *  - words: both languages wherever there are words, the same numbers in the Spanish as in the English, a story of at
 *    most three sentences plus the question, one sentence per task, none of the banned words; an item with no story
 *    has a text the page can show in Spanish;
 *  - the pool is big enough: at least 40 two-credit, 20 four-credit and 8 six-credit items, a grid item in each of
 *    parts II, III and IV, calculator items, every category in the parts it can have, at least three multiple-choice
 *    items for each skill listed as covered; StepCheckRegents.set() fills 9 items, one on the grid, on 500 seeds (and
 *    the six-credit item on every third set), with the categories near the game.regents midpoints;
 *  - nothing is copied: no item shares a run of words and numbers with a released exam (the hashed fingerprint in
 *    test/regents-exam-fingerprint.json). With the exam as plain text on the machine and REGENTS_EXAM_TXT set to its
 *    path, also a line-by-line check of shared numbers and names (the exam's text is never in this repository);
 *  - docs/regents-practice.md has the counts table and the clusters with no template;
 *  - the skeptic review: no multiple-choice question twice (the same words and four choices in any order); `plain`
 *    only on the wrong choices listed; and the credit a rater would give on the real questions (the question copied,
 *    the six-credit marks, the teacher's piece on the sheet, r without the strength, unrounded roots, one of two
 *    solutions, a system's last line).
 * Prints the table: items by part and category, by skill, and the candidates the generator dropped and why.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const GM = require('../src/game.js');
const V = require('../src/visuals.js');
const X = require('../src/examples.js');
const RG = require('../src/regents.js');
const CFG = require('../src/tree-config.js');
const SKILLS = require('../data/skills.json');
const GEN = require('../scripts/regents-gen.js');
const FP = require('../scripts/regents-exam-fingerprint.js');
const FINGER = require('./regents-exam-fingerprint.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const FILE = path.join(__dirname, '..', 'data', 'regents-items.json');
const raw = fs.readFileSync(FILE, 'utf8');
const POOL = JSON.parse(raw), items = POOL.items;
const byId = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
const DEPS = { skills: SKILLS, gridFrame: V.gridFrame };
const norm = (t) => S.normalize(String(t == null ? '' : t)).replace(/\s+/g, '');
const check = (text, lines, opts) => { try { return S.check(text, lines, opts); } catch (e) { return null; } };
const fine = (r) => !!r && r.ok && r.firstWrong < 0 && r.firstUnreadable < 0;

// review finding 4c-9: every other choice is one a student could pick: never an unfinished "x² = …" beside "x = …"
// solutions, never a number of seven digits or more beside a smaller right answer, and never the right answer moved by
// 0.01 with no slip behind it (a hundredth question's other hundredth is only the value cut off)
{
  const mcs = items.filter((i) => i.type === 'mc' && Array.isArray(i.choices));
  const numOf = (t) => { const v = Number(String(t).replace(/−/g, '-')); return isFinite(v) && String(t).trim() !== '' ? v : null; };
  const bad = [];
  mcs.forEach((i) => {
    const key = i.choices.find((c) => !c.mistake), kv = key ? numOf(key.text) : null;
    i.choices.filter((c) => c.mistake).forEach((c) => {
      if (key && /^x =/.test(key.text) && /^x² =/.test(c.text)) bad.push(i.id + ': ' + c.text);
      const v = numOf(c.text);
      if (v !== null && kv !== null && Math.abs(v) >= 1e6 && Math.abs(kv) < 1e6) bad.push(i.id + ': ' + c.text);
      if (v !== null && kv !== null && /hundredth/.test(i.text) && Math.abs(v - kv) < 0.0101 && v > kv) bad.push(i.id + ': ' + c.text + ' (the right answer + 0.01)');
    });
  });
  ok(bad.length === 0, `every other choice is one a student could pick (${bad.join('; ')})`);
}

// ------------------------------------------------------------------ 1. the committed file is what the generator writes
const G = GEN.generate();
ok(JSON.stringify(G.out, null, 1) + '\n' === raw, 'data/regents-items.json is what the generator writes now (run node scripts/regents-gen.js)');
ok(POOL.version === 1 && typeof POOL.note === 'string' && /never edit by hand/.test(POOL.note) && POOL.seed === GEN.SEED, 'the file says its version, its seed and that it is generated');
ok(G.short.length === 0, 'every template gave the items it was asked for (' + G.short.map((s) => s.template + ' ' + s.got + '/' + s.want).join(', ') + ')');
ok(items.length >= 400, items.length + ' items');

// ------------------------------------------------------------------ 2. every item
const BANNED = /\b(wrong|incorrect|failed|tests?|scores?)\b/i, BANNED_ES = /\b(prueba|pruebas|examen|exámenes|nota|notas|calificación|calificaciones|puntaje|puntajes)\b/i;
const sentences = (t) => String(t || '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
// the numbers of a text, in order of size (the Spanish must have the same ones as the English)
const numbers = (t) => (String(t || '').replace(/[−–]/g, '-').match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b).join(' ');
// the math of a text that is not words: every run of digits, letters next to digits, and math signs
const mathOf = (t) => (String(t || '').match(/[0-9=<>≤≥+−·÷√²³⁴⁵⁶⁷⁸⁹^()|/]+/g) || []).join('').replace(/[().,]/g, '');
const seenIds = {}, seenQ = {};
let proofs = 0, slipsRun = 0, distractors = 0;
const mistakeUse = {};
items.forEach((it) => {
  const id = it && it.id, bad = RG.validate(it, DEPS);
  ok(bad.length === 0, `${id}: keeps every rule of the format (${bad.join('; ')})`);
  ok(!seenIds[id], `${id}: the id is used once`); seenIds[id] = true;
  ok(/^rg-[1-4]-[a-z0-9-]+-\d+$/.test(id) && id.indexOf('rg-' + it.part + '-' + it.template + '-') === 0, `${id}: the id is rg-<part>-<template>-<n>`);
  ok(Number.isInteger(it.seed) && it.seed >= 1 && typeof it.template === 'string', `${id}: template and seed`);
  ok(it.skills.every((k) => byId[k]), `${id}: every skill is in data/skills.json`);
  const main = byId[it.skills[0]];
  ok(main && main.unit !== 'foundations' && GM.category(main) === it.category, `${id}: the category is its main skill's`);
  ok(it.part === 1 ? it.type === 'mc' && it.credits === 2 : it.type === 'cr' && it.credits === { 2: 2, 3: 4, 4: 6 }[it.part], `${id}: part, type and credits go together`);
  const P = S.analyzeProblem(it.text), opts = RG.checkOpts(it);
  let gf = null; try { gf = V.gridFrame(P); } catch (e) { gf = null; }
  ok(P.ok && (it.kind === 'graph') === !!(gf && gf.ok), `${id}: kind is "graph" exactly when the page shows the grid`);
  const q = norm(it.text) + '|' + (it.story || '') + '|' + (it.tasks || []).join(' ');
  ok(!seenQ[q], `${id}: the question is not an earlier item's`); seenQ[q] = true;
  // the candidate behind the item, made again from its template and seed (its proof, its planted slips)
  let cand = null; try { cand = GEN.candidateOf(it); } catch (e) { cand = null; }
  ok(cand && cand.text === it.text, `${id}: the template and seed make this item again`);

  // ---- words
  ok((it.story == null) === (it.storyEs == null), `${id}: a story has its Spanish`);
  if (it.story) {
    ok(sentences(it.story) <= 4 && sentences(it.storyEs) <= 4, `${id}: the story is at most three sentences plus the question (${sentences(it.story)}, ${sentences(it.storyEs)})`);
    ok(numbers(it.story) === numbers(it.storyEs), `${id}: the Spanish story has the same numbers as the English (${numbers(it.story)} / ${numbers(it.storyEs)})`);
    ok(mathOf(it.story) === mathOf(it.storyEs), `${id}: the math in the Spanish story matches the English`);
    ok(it.story !== it.storyEs, `${id}: the Spanish story is in Spanish`);
  } else {
    let es = null; try { es = X.esProblem(it.text); } catch (e) { es = null; }
    ok(typeof es === 'string' && es !== it.text && numbers(es) === numbers(it.text), `${id}: with no story, the page can show the text in Spanish (${es})`);
  }
  (it.tasks || []).forEach((t, i) => {
    const e = (it.tasksEs || [])[i];
    ok(typeof e === 'string' && e && e !== t && numbers(t) === numbers(e), `${id}: task ${i + 1} in both languages, the same numbers`);
    ok(sentences(t) <= 2 && sentences(e) <= 2, `${id}: task ${i + 1} is one or two short sentences`);
  });
  const en = [it.story, it.story ? null : it.text].concat(it.tasks || []), esT = [it.storyEs, it.textEs].concat(it.tasksEs || []);
  (it.choices || []).forEach((c) => { en.push(c.text); esT.push(c.textEs); });
  ok(!en.some((t) => typeof t === 'string' && BANNED.test(t)), `${id}: no banned word in English`);
  ok(!esT.some((t) => typeof t === 'string' && BANNED_ES.test(t)), `${id}: no banned word in Spanish`);

  // ---- multiple choice
  if (it.type === 'mc') {
    const ch = it.choices || [];
    if (!ok(ch.length === 4 && ch.filter((c) => c.mistake === null).length === 1, `${id}: four choices, one of them right`)) return;
    ok(new Set(ch.map((c) => norm(c.text))).size === 4 && new Set(ch.map((c) => norm(c.line))).size === 4, `${id}: the four choices are different`);
    ch.forEach((c, i) => {
      const r = check(it.text, [c.line], opts);
      if (c.mistake === null) {
        ok(fine(r) && r.state === 'complete', `${id}: the right choice (${c.line}) is finished work for the engine`);
      } else {
        distractors++;
        const m = D.mistakeById(c.mistake);
        ok(m && m.id === c.mistake && c.mistake !== 'other', `${id}: choice ${i + 1} names a catalog mistake (${c.mistake})`);
        ok(!!r && r.ok && r.firstWrong === 0, `${id}: choice ${i + 1} (${c.line}) is flagged as line 1`);
        ok(!!r && r.ok && r.firstWrong === 0 && D.pickMistake(r) === c.mistake, `${id}: the engine names choice ${i + 1} ${c.mistake} (${r && r.ok && r.firstWrong === 0 ? D.pickMistake(r) : 'not flagged'})`);
        mistakeUse[c.mistake] = (mistakeUse[c.mistake] || 0) + 1;
        if (norm(c.text) !== norm(c.line)) {
          let fl = null; try { fl = S.follows(c.line, c.text, P); } catch (e) { fl = null; }
          const ra = check(it.text, [c.text], opts);
          ok(fl !== false, `${id}: choice ${i + 1} follows from its line`);
          ok(!(fine(ra) && ra.state === 'complete'), `${id}: choice ${i + 1} as shown is not a right answer`);
        }
      }
      // a choice with a word in it has its Spanish, with the same numbers
      if (/[A-Za-z]{3,}/.test(c.text.replace(/a_n/g, ''))) ok(typeof c.textEs === 'string' && c.textEs && numbers(c.textEs) === numbers(c.text), `${id}: choice ${i + 1} (${c.text}) has its Spanish with the same numbers`);
      else ok(c.textEs === undefined || numbers(c.textEs) === numbers(c.text), `${id}: choice ${i + 1} has the same numbers in Spanish`);
    });
    // a question in words (the engine reads its options from the question's own text): the proof behind it, run again
    [].concat((cand && cand.proof) || []).forEach((pf) => {
      proofs++;
      const po = pf.word ? { word: true } : undefined;
      if (pf.complete) { const r = check(pf.text, [].concat(pf.complete), po); ok(fine(r) && r.state === 'complete', `${id}: proof: the engine finishes "${pf.text}" with ${[].concat(pf.complete).join(' | ')}`); }
      (pf.ok || []).forEach((l) => { const r = check(pf.text, [l], po); ok(fine(r) && r.lines[0] && (r.lines[0].status === 'ok' || r.lines[0].status === 'side'), `${id}: proof: the engine accepts ${l} for "${pf.text}"`); });
      (pf.wrong || []).forEach((x) => {
        const line = Array.isArray(x) ? x[0] : x, want = Array.isArray(x) ? x[1] : null, r = check(pf.text, [line], po);
        ok(!!r && r.ok && r.firstWrong === 0 && (!want || D.pickMistake(r) === want), `${id}: proof: the engine flags ${line} for "${pf.text}"${want ? ' and names it ' + want : ''}`);
      });
    });
    return;
  }

  // ---- shown work
  const sol = it.solution || [], r = check(it.text, sol, opts);
  if (!ok(fine(r) && r.state === 'complete' && r.lines.every((l) => l.status === 'ok' || l.status === 'side'), `${id}: the engine finishes the solution line by line (${r ? r.state + ', first flagged ' + r.firstWrong : 'no result'})`)) return;
  const of = it.credits - (it.teacherChecks || []).reduce((a, t) => a + t.credits, 0), full = RG.credit(it, r, sol);
  ok(full.key === 'full' && full.earned === of && full.of === of && full.line === null, `${id}: its own solution earns full credit (${full.earned} of ${of}, ${full.key})`);
  ok((it.teacherChecks || []).every((t) => CFG.regents.teacherChecks.indexOf(t.id) >= 0) && of >= 1, `${id}: the teacher's pieces are from the list and leave credit to earn`);
  if (it.calculator) {
    const last = [sol[sol.length - 1]], rl = check(it.text, last, opts), cl = rl && RG.credit(it, rl, last);
    ok(cl && cl.key === 'full' && cl.earned === of, `${id}: a calculator item gives full credit for the answer line alone`);
  } else ok(sol.length >= 2, `${id}: at least two lines of work in the solution`);
  const slips = (cand && cand.slips) || [];
  ok(slips.length >= 1, `${id}: the template plants at least one slip`);
  slips.forEach((sl) => {
    slipsRun++;
    const rs = check(it.text, sl.lines, opts), cs = rs && RG.credit(it, rs, sl.lines);
    ok(cs && cs.earned === sl.earned && (!sl.key || cs.key === sl.key), `${id}: the planted slip (${sl.lines.join(' | ')}) earns ${sl.earned}${sl.key ? ' (' + sl.key + ')' : ''}: got ${cs ? cs.earned + ' (' + cs.key + ')' : 'nothing'}`);
    ok(cs && cs.earned <= of && (cs.earned < of || sl.key === 'full'), `${id}: a planted slip never earns more than the item, and less than full unless it is another full answer`);
  });
});

// ------------------------------------------------------------------ 3. the pool is big enough
const count = (f) => items.filter(f).length;
const parts = { 1: count((i) => i.part === 1), 2: count((i) => i.part === 2), 3: count((i) => i.part === 3), 4: count((i) => i.part === 4) };
ok(parts[2] >= 40 && parts[3] >= 20 && parts[4] >= 8, `at least 40 two-credit, 20 four-credit and 8 six-credit items (${parts[2]}, ${parts[3]}, ${parts[4]})`);
[2, 3, 4].forEach((p) => ok(count((i) => i.part === p && i.kind === 'graph') >= 2, `part ${p} has items done on the grid`));
ok(items.filter((i) => i.part === 4).every((i) => i.kind === 'graph' && (i.tasks || []).length >= 3 && i.story && i.teacherChecks.length === 1), 'every six-credit item is a story with tasks, done on the grid, with one piece the teacher checks');
ok(count((i) => i.calculator) >= 6 && items.filter((i) => i.calculator).every((i) => /Round to the nearest|correlation coefficient/.test(i.text)), 'calculator items: a rounded root, r or a standard deviation, where the answer line alone earns full credit');
ok(count((i) => i.type === 'mc' && i.kind === 'graph') === 0, 'no multiple-choice item needs the grid');
const need = { N: [1, 2], A: [1, 2, 3, 4], F: [1, 2, 3, 4], S: [1, 2, 3] };
Object.keys(need).forEach((c) => need[c].forEach((p) => ok(count((i) => i.category === c && i.part === p) >= 2, `category ${c} has items of part ${p}`)));
// the share of each category among the shown-work items, next to the game.regents midpoints (within 12 points)
const mids = {}, cats = CFG.game.regents.categories;
Object.keys(cats).forEach((c) => { mids[c] = (cats[c][0] + cats[c][1]) / 2; });
const midSum = Object.values(mids).reduce((a, b) => a + b, 0);
[1, 2, 3].forEach((p) => Object.keys(mids).forEach((c) => {
  const share = 100 * count((i) => i.part === p && i.category === c) / parts[p], want = 100 * mids[c] / midSum;
  ok(Math.abs(share - want) <= 12, `part ${p}: category ${c} is ${share.toFixed(0)}% of the items, near its ${want.toFixed(0)}% of the exam`);
}));
// at least three multiple-choice items for every Algebra I skill, except the ones the doc lists with the reason
const NO_CHOICE = ['num-classify-sum-product', 'lin-justify-steps', 'stat-two-way-table', 'stat-conditional-association'];
const algebraI = SKILLS.filter((s) => s.unit !== 'foundations' && GM.category(s) && !/\[enrichment\]\s*$/.test(s.name));
const mcBy = {}, crBy = {}, anyBy = {};
items.forEach((i) => { (i.type === 'mc' ? mcBy : crBy)[i.skills[0]] = ((i.type === 'mc' ? mcBy : crBy)[i.skills[0]] || 0) + 1; i.skills.forEach((k) => { anyBy[k] = (anyBy[k] || 0) + 1; }); });
algebraI.forEach((s) => {
  if (NO_CHOICE.indexOf(s.id) >= 0) ok(!mcBy[s.id], `${s.id}: listed as having no multiple-choice item, and has none`);
  else ok((mcBy[s.id] || 0) >= 3, `${s.id}: at least 3 multiple-choice items (${mcBy[s.id] || 0})`);
});
ok(NO_CHOICE.filter((id) => anyBy[id]).length >= 2, 'two of the skills with no multiple-choice item have shown-work items');

// (skeptic review) no multiple-choice question is there twice under two ids: the same words and the same four choices,
// in any order (a student who asks for another set must not get the identical question again as a new one)
{
  const seenQ = {}, twice = [];
  items.filter((i) => i.type === 'mc').forEach((i) => {
    const k = (i.story || norm(i.text)) + '|' + i.choices.map((c) => norm(c.text)).sort().join('~');
    if (seenQ[k]) twice.push(seenQ[k] + ' = ' + i.id);
    seenQ[k] = i.id;
  });
  ok(twice.length === 0, `no multiple-choice question is in the file twice (${twice.join('; ')})`);
  ok(Object.keys(seenQ).length === parts[1], `the ${parts[1]} multiple-choice questions are ${Object.keys(seenQ).length} different questions`);
}
// (review 4c-8) a choice in words never gives the key away by its first words: in these templates the key's words
// before its comma ("Plan B", "No") start another choice too, in English and Spanish
{
  const head = (t) => String(t || '').split(',')[0].trim();
  ['exp-compare', 'correlation-causation'].forEach((tpl) => {
    const its = items.filter((i) => i.template === tpl);
    ok(its.length > 0, `${tpl}: has items`);
    its.forEach((i) => ['text', 'textEs'].forEach((f) => {
      const key = i.choices.find((c) => !c.mistake) || {}, k = head(key[f] || key.text), same = i.choices.filter((c) => head(c[f] || c.text) === k).length;
      ok(same >= 2, `${i.id} (${f}): the key's first words "${k}" start another choice too (${same - 1} other)`);
    }));
  });
}
// (review S-4) a correlation-causation choice tagged correlation-as-cause ("Said one thing causes the other just because
// they are linked") says that one thing causes the other, in English and Spanish, so the label the teacher reads fits it
{
  const its = items.filter((i) => i.template === 'correlation-causation');
  its.forEach((i) => i.choices.filter((c) => c.mistake === 'correlation-as-cause').forEach((c) => {
    ok(/proves a cause|close to 1|the link shows that/.test(c.text) && !/less than 1/.test(c.text), `${i.id}: "${c.text}" claims a cause from the link`);
    ok(/demuestra una causa|cerca de 1|la relación muestra que/.test(c.textEs) && !/menor que 1/.test(c.textEs), `${i.id}: "${c.textEs}" afirma una causa a partir de la relación`);
  }));
}
// (skeptic review) `plain`: a wrong choice whose mistake has no catalog question that fits the question (an x in the
// exponent, a unit conversion with no x, "how many solutions"). The page then names the slip and asks nothing. Only
// on a wrong choice of a question in words, and exactly on the choices listed here (template -> the mistakes).
{
  const PLAIN = { 'exp-rewrite': ['exponent-rules'], 'exp-solve-table': ['exponent-rules'], 'exp-evaluate': ['exponent-rules'], 'geom-term': ['exponent-rules'],
    'system-count': ['extra-solution'], 'transform-stretch': ['setup-wrong-operation'], 'regression-predict': ['setup-wrong-operation'], 'unit-conversion': ['inverse-operation'] };
  let plainN = 0;
  items.forEach((i) => {
    (i.choices || []).forEach((c, k) => {
      const want = i.template === 'system-create' ? /^xy = /.test(c.text) : (PLAIN[i.template] || []).indexOf(c.mistake) >= 0;
      ok((c.plain === true) === want && (c.plain === undefined || c.plain === true), `${i.id}: choice ${k + 1} (${c.mistake}) is ${want ? '' : 'not '}marked plain`);
      if (c.plain) { plainN++; ok(c.mistake !== null && i.type === 'mc' && !!i.story, `${i.id}: plain is only on a wrong choice of a question in words`); }
    });
    ok(i.type === 'mc' || i.plain === undefined, `${i.id}: no plain on shown work`);
  });
  ok(plainN >= 30, `${plainN} wrong choices show the slip's name with no question`);
  ok(fs.readFileSync(path.join(__dirname, '..', 'docs', 'regents-practice.md'), 'utf8').replace(/\s+/g, ' ').indexOf(`${plainN} of these other choices no question in the catalog fits`) >= 0, `docs/regents-practice.md says how many (${plainN})`);
}

// (skeptic review) the credit a rater would give, on the real questions (each of these was off before the review):
{
  const cr = (it, lines) => RG.credit(it, check(it.text, lines, RG.checkOpts(it)), lines);
  const says = (it, lines) => { const c = cr(it, lines); return c.earned + ' of ' + c.of + ' (' + c.key + ')'; };
  let n = { copied: 0, six: 0, limits: 0, teacher: 0, r: 0, round: 0, roots: 0, system: 0 };
  items.filter((i) => i.type === 'cr').forEach((it) => {
    const sol = it.solution, P = S.analyzeProblem(it.text), last = sol[sol.length - 1], of = it.credits - (it.teacherChecks || []).reduce((a, t) => a + t.credits, 0);
    // copying the question is not work shown: the question, then the answer, is "the answer with no work" (1 credit)
    if (!it.story && !it.calculator && P.kind === 'statement' && sol.length >= 2) {
      n.copied++;
      const c = cr(it, [P.body, last]);
      ok(c.key === 'answer-only' && c.earned === 1, `${it.id}: the question copied and then the answer earns 1, the answer with no work: ${says(it, [P.body, last])}`);
    }
    // six credits, two lines that cross: the same marks earn the same on one line or three; never all without the equations
    if (/^w6-two-(drains|plans)$/.test(it.template)) {
      n.six++;
      const pts = (l) => l.match(/\([^)]*\)/g).join(', '), mA = pts(sol[2]), mB = pts(sol[3]), one = cr(it, [mA + ', ' + mB + ', ' + sol[4]]), three = cr(it, [mA, mB, sol[4]]);
      ok(one.earned === 3 && three.earned === 3 && one.key === 'step' && three.key === 'step', `${it.id}: both graphs and the point, no equation written: 3 of 5 on one line of marks and on three (${one.earned} ${one.key}, ${three.earned} ${three.key})`);
      ok(cr(it, [sol[0], sol[1], mA + ', ' + mB + ', ' + sol[4]]).key === 'full', `${it.id}: the equations, then every mark on one line: full credit (${says(it, [sol[0], sol[1], mA + ', ' + mB + ', ' + sol[4]])})`);
      ok(cr(it, sol.slice(0, 4).concat(['(9, 9)'])).earned === 4 && cr(it, sol.slice(0, 4)).earned === 4, `${it.id}: the point misstated keeps the 4 credits of the work before it (${says(it, sol.slice(0, 4).concat(['(9, 9)']))})`);
      ok(it.rubric.full.length === 5, `${it.id}: full credit needs both equations, both graphs and the point`);
    }
    if (it.template === 'w6-two-limits') {
      n.limits++;
      ok(cr(it, sol.slice(2)).earned === 3 && cr(it, sol.slice(2)).key === 'step', `${it.id}: both graphs and a point, no inequality written: 3 of 5 (${says(it, sol.slice(2))})`);
    }
    // the teacher's piece typed on the sheet under finished work is never a slip
    if ((it.teacherChecks || []).length) {
      n.teacher++;
      const c = cr(it, sol.concat(['this is what it means']));
      ok(c.key === 'full' && c.earned === of && c.after === sol.length + 1 && !!RG.message(c) && !!RG.teacherLine(c), `${it.id}: an explanation in words under the finished work leaves the credit as it was (${c.earned} of ${c.of}, ${c.key})`);
    }
    if (it.template === 'w4-story-inequality') {
      const whole = String(Math.floor(Number(/([\d.]+)$/.exec(last)[1]))), v = last.charAt(0);
      [v + ' ≤ ' + whole, whole, v + ' = ' + whole].forEach((extra) => ok(cr(it, sol.concat([extra])).earned === of && cr(it, sol.concat([extra])).key === 'full', `${it.id}: the meaning for whole things (${extra}) after the answer keeps all ${of} credits (${says(it, sol.concat([extra]))})`));
      ok(/^Tell your teacher /.test(it.tasks[2]) && /^Dile a tu maestra o maestro /.test(it.tasksEs[2]), `${it.id}: the last task says the explanation is for the teacher`);
    }
    // "find r and describe": the strength is needed, and nothing is left for the teacher
    if (it.template === 'w4-r-describe') {
      n.r++;
      const dir = /negative/.test(sol[1]) ? 'negative' : 'positive', c = cr(it, [sol[0] + ', ' + dir]);
      ok(it.teacherChecks.length === 0 && of === 4 && /describe the strength and direction of the association/.test(it.text), `${it.id}: asks for the strength and the direction, all 4 credits checked by the app`);
      ok(c.earned === 2 && c.key === 'step' && cr(it, [sol[1]]).key === 'full', `${it.id}: r and the direction without the strength earns 2 of 4, with "strong" all 4 (${c.earned} ${c.key})`);
    }
    // "Round to the nearest hundredth": the exact roots are one rounding error
    if (it.template === 'w2-rounded-roots') {
      n.round++;
      const m = /^Solve x² ([+−]) (\d*)x ([+−]) (\d+) = 0/.exec(it.text), b = (m[1] === '−' ? -1 : 1) * Number(m[2] || 1), c0 = (m[3] === '−' ? -1 : 1) * Number(m[4]);
      // the exact roots as the engine takes them: the square root simplified, the fraction reduced
      const exactOf = (b, c0) => { const D = b * b - 4 * c0; let sq = 1; for (let k = 2; k * k <= D; k++) if (D % (k * k) === 0) sq = k; const d = D / (sq * sq), mn = (v) => String(v).replace('-', '−');
        return b % 2 === 0 && sq % 2 === 0 ? 'x = ' + mn(-b / 2) + ' ± ' + (sq / 2 === 1 ? '' : sq / 2) + '√' + d : 'x = (' + mn(-b) + ' ± ' + (sq === 1 ? '' : sq) + '√' + d + ')/2'; };
      const exact = exactOf(b, c0), c = cr(it, [exact]);
      ok(c.earned === 1 && c.key === 'slip' && c.errors[0].type === 'rounding' && cr(it, [exact, sol[0]]).key === 'full', `${it.id}: the exact roots (${exact}) earn 1 of 2 as a rounding error, and full credit once rounded (${c.earned} ${c.key})`);
    }
    // one of the two solutions found with correct work: 1 credit off (Rating Guide June 2026, question 32, level 3)
    if (it.template === 'w4-quad-rearrange' || it.template === 'w4-linquad') {
      n.roots++;
      const one = sol.slice(0, sol.length - 1).concat([last.split(' or ')[0]]), c = cr(it, one);
      ok(c.earned === 3 && c.key === 'slip' && c.errors[0].mistake === 'lost-solution', `${it.id}: correct work that ends with one of the two solutions earns 3 of 4 (${c.earned} ${c.key})`);
    }
    // a system: a slip on the last line keeps the step the correct lines reached
    if (it.template === 'w4-system-substitution' || it.template === 'w4-system-elimination') {
      n.system++;
      const bad = sol.slice(0, sol.length - 1).concat(['y = 97']), c = cr(it, bad), before = cr(it, sol.slice(0, sol.length - 1));
      ok(c.earned === 2 && c.key === 'step' && c.decide === null && before.earned === 2, `${it.id}: y misstated on the last line keeps the 2 credits reached before it (${c.earned} ${c.key})`);
    }
  });
  ok(n.copied >= 20 && n.six >= 8 && n.limits >= 3 && n.teacher >= 15 && n.r === 3 && n.round === 3 && n.roots === 6 && n.system === 6, `the review's cases ran on the real questions (${JSON.stringify(n)})`);
}

// ------------------------------------------------------------------ 4. the set, with the real file
{
  const seenItems = new Set(), share = { N: 0, A: 0, F: 0, S: 0 };
  let n = 0, bad = 0, noGrid = 0, sixOff = 0, repeat = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const setNumber = 1 + (seed % 3), st = RG.set({ items, seed, setNumber });
    if (st.count !== 9 || st.short) bad++;
    if (st.grid < 1) noGrid++;
    if (st.six !== (setNumber % CFG.regents.set.sixEvery === 0)) sixOff++;
    if (new Set(st.items.map((x) => x.id)).size !== st.items.length) repeat++;
    const k = st.slots.map((x) => x.kind).join(' ');
    if (!/^(mc ){6}two two (four|six)$/.test(k)) bad++;
    st.slots.forEach((x) => { share[x.category]++; n++; seenItems.add(x.id); });
  }
  ok(bad === 0, `set() fills 9 items (6 multiple choice, 2 two-credit, 1 four- or six-credit) on 500 seeds (${bad} did not)`);
  ok(noGrid === 0, 'every one of the 500 sets has an item done on the grid');
  ok(sixOff === 0, 'every third set has the six-credit item, and only those');
  ok(repeat === 0, 'no set repeats an item');
  Object.keys(share).forEach((c) => ok(Math.abs(100 * share[c] / n - 100 * mids[c] / midSum) <= 4, `the sets' ${c} share is ${(100 * share[c] / n).toFixed(1)}%, near ${(100 * mids[c] / midSum).toFixed(1)}%`));
  ok(seenItems.size >= items.length * 0.6, `the 500 sets use ${seenItems.size} of the ${items.length} items`);
  // a student with only a few done skills still gets a set from them, never an item of another skill
  const done = ['lin-two-step', 'lin-combine-first', 'lin-distribute', 'lin-vars-both-sides', 'lin-ineq-two-step', 'lin-ineq-flip', 'expr-add-sub-poly', 'quad-factor-solve'];
  let outside = 0, small = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const st = RG.set({ items, seed, setNumber: 1, statusOf: (id) => (done.indexOf(id) >= 0 ? 'done' : 'locked') });
    if (st.items.some((x) => done.indexOf(x.skills[0]) < 0)) outside++;
    if (st.count < 9) small++;
  }
  ok(outside === 0 && small === 0, `a student with 8 done skills gets 9 items from those skills on 100 seeds (${small} short, ${outside} with another skill)`);
}

// ------------------------------------------------------------------ 5. nothing is copied from a released exam
{
  ok(FINGER.withNumber === FP.WITH_NUMBER && FINGER.words === FP.WORDS && FINGER.exams.length >= 1 && FINGER.exams.every((e) => e.hashes.length > 500), 'the exam fingerprint is there (hashes only, no exam text)');
  ok(!/[A-Z][a-z]+ [a-z]+ [a-z]+ [a-z]+/.test(JSON.stringify(FINGER.exams)), 'the fingerprint holds no sentence');
  const set = new Set();
  FINGER.exams.forEach((e) => e.hashes.forEach((h) => set.add(h)));
  const hits = [];
  items.forEach((it) => {
    [it.story, it.storyEs, it.story ? null : it.text].concat(it.tasks || [], it.tasksEs || [], (it.choices || []).map((c) => c.text)).forEach((t) => {
      if (t) FP.runs(t).forEach((x) => { if (set.has(x.key)) hits.push(it.id + ': "' + x.words + '"'); });
    });
  });
  ok(hits.length === 0, `no item shares a run of words and numbers with a released exam (${hits.slice(0, 5).join('; ')})`);
  // when the exam's text is on this machine: the fingerprint is that exam's, and a line-by-line look at numbers and names
  const examPath = process.env.REGENTS_EXAM_TXT || '';   // the exam as plain text, when someone has it: REGENTS_EXAM_TXT=<path> node test/regents-items.js
  if (examPath && fs.existsSync(examPath)) {
    const exam = fs.readFileSync(examPath, 'utf8'), lines = exam.split('\n').map((l) => l.trim()).filter((l) => l.split(/\s+/).length >= 6);
    const mine = new Set();
    exam.split(/\n\s*\n/).forEach((b) => FP.runs(b).forEach((x) => mine.add(x.key)));
    ok(Array.from(mine).every((h) => set.has(h)), 'the committed fingerprint covers this exam text');
    // a line of the exam and an item with three or more of the same numbers (each of two digits or more) and three or
    // more of the same longer words: the same question with the same numbers
    const big = (t) => new Set((String(t).replace(/[−–]/g, '-').match(/\d+(?:\.\d+)?/g) || []).filter((x) => x.replace('.', '').length >= 2));
    const longWords = (t) => new Set((String(t).toLowerCase().match(/[a-z]{5,}/g) || []));
    const overlap = [];
    items.forEach((it) => {
      const text = [it.story || it.text].concat(it.tasks || []).join(' '), nb = big(text), lw = longWords(text);
      lines.forEach((l) => {
        const en = Array.from(big(l)).filter((x) => nb.has(x)), ew = Array.from(longWords(l)).filter((x) => lw.has(x));
        if (en.length >= 3 && ew.length >= 3) overlap.push(it.id + ' ~ numbers ' + en.join(', '));
      });
    });
    ok(overlap.length === 0, `no item shares three numbers and three longer words with a line of the exam (${overlap.slice(0, 3).join('; ')})`);
    // the names in the items' stories are not names in the exam
    const examWords = new Set(exam.match(/[A-Z][a-zé]+/g) || []);
    const used = GEN.templates.helpers.NAMES.filter((nm) => examWords.has(nm));
    ok(used.length === 0, `no name in the stories is a name in the exam (${used.join(', ')})`);
    console.log('  REGENTS_EXAM_TXT is set: checked line by line as well (' + lines.length + ' lines)');
  } else console.log('  REGENTS_EXAM_TXT is not set: checked against the hashed fingerprint only');
}

// ------------------------------------------------------------------ 6. the teacher's doc
{
  const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'regents-practice.md'), 'utf8');
  ok(/## Clusters with no template yet/.test(doc) && !/To be filled in by the step that writes the questions/.test(doc), 'docs/regents-practice.md: "Clusters with no template yet" is filled in');
  const m = /<!-- item counts: (\{[^>]*\}) -->/.exec(doc);
  const want = { items: items.length, part1: parts[1], part2: parts[2], part3: parts[3], part4: parts[4], grid: count((i) => i.kind === 'graph'), calculator: count((i) => i.calculator) };
  ok(m && JSON.stringify(JSON.parse(m[1])) === JSON.stringify(want), 'docs/regents-practice.md: the counts are the file\'s (' + JSON.stringify(want) + ')');
  NO_CHOICE.forEach((id) => ok(doc.indexOf('`' + id + '`') >= 0, `docs/regents-practice.md names ${id} among the skills with no multiple-choice question`));
  // the numbers the doc says about the questions are the file's (so the doc cannot drift from the data)
  const flat = doc.replace(/\s+/g, ' '), CATS = ['N', 'A', 'F', 'S'];
  const row = (p, name) => `| ${name} | ${CATS.map((c) => count((i) => i.part === p && i.category === c)).join(' | ')} | **${parts[p]}** | ${count((i) => i.part === p && i.kind === 'graph')} | ${count((i) => i.part === p && i.calculator)} |`;
  const inWords = items.filter((i) => i.type === 'mc' && S.analyzeProblem(i.text).kind === 'interpret'), own = parts[1] - inWords.length;
  const withProof = inWords.filter((i) => { const c = GEN.candidateOf(i); return !!(c && c.proof); });
  let alsoNamed = 0;
  withProof.forEach((i) => [].concat(GEN.candidateOf(i).proof).forEach((pf) => (pf.wrong || []).forEach((x) => { if (Array.isArray(x) && x[1]) alsoNamed++; })));
  const plain = (p) => count((i) => i.part === p && ['statement', 'expr'].indexOf(S.analyzeProblem(i.text).kind) >= 0);
  const short = G.dropped.filter((d) => /fewer than three distractors/.test(d.why)).length, fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const top = Object.keys(mistakeUse).sort((a, b) => mistakeUse[b] - mistakeUse[a]).slice(0, 4).map((m) => mistakeUse[m]);
  [
    `**${items.length} questions from ${GEN.templates.list.length} templates.**`,
    row(1, 'Like Part I: multiple choice, 2 credits'), row(2, 'Like Part II: shown work, 2 credits'), row(3, 'Like Part III: shown work, 4 credits'), row(4, 'Like Part IV: shown work, 6 credits'),
    `Each of the ${fmt(distractors)} other choices`, `away (${short} were)`,
    `(${own} questions, ${own * 3} other choices`, `(${inWords.length} questions, ${inWords.length * 3} other choices`, `${withProof.length} of them also carry`, `(${proofs} such checks`, `${alsoNamed} of those choices`, `remaining ${inWords.length - withProof.length} are pure meaning questions`,
    `plants slips (${slipsRun} in all)`, `${plain(2)} of the ${parts[2]} two-credit questions and ${plain(3)} of the ${parts[3]} four-credit ones`,
    `sign (${top[0]})`, `reverse (${top[1]})`, `back (${top[2]})`, `arithmetic slip (${top[3]})`,
    `${algebraI.length - NO_CHOICE.length} of the ${algebraI.length} Algebra I skills`,
    `${count((i) => i.calculator)} are calculator questions`
  ].forEach((t) => ok(flat.indexOf(t) >= 0, `docs/regents-practice.md says "${t}"`));
  ok(/as quoted in the owner's prompt, not yet checked against NYSED/.test(flat), 'docs/regents-practice.md marks the Educator Guide figures as not yet checked against NYSED');
}

// ------------------------------------------------------------------ the table
{
  const pad = (s, n) => String(s).padEnd(n), CATS = ['N', 'A', 'F', 'S'];
  console.log('\nItems by part and category (' + items.length + ' in all; ' + distractors + ' wrong choices, each named by the engine; ' + proofs + ' proofs run; ' + slipsRun + ' planted slips run)');
  console.log('  ' + pad('', 34) + CATS.map((c) => pad(c, 6)).join('') + 'all   on the grid  calculator');
  [[1, 'Part I, multiple choice (2)'], [2, 'Part II, shown work (2)'], [3, 'Part III, shown work (4)'], [4, 'Part IV, shown work (6)']].forEach(([p, name]) => {
    console.log('  ' + pad(name, 34) + CATS.map((c) => pad(count((i) => i.part === p && i.category === c), 6)).join('') + pad(parts[p], 6) + pad(count((i) => i.part === p && i.kind === 'graph'), 13) + count((i) => i.part === p && i.calculator));
  });
  console.log('\nItems by main skill (multiple choice / shown work)');
  const rows = algebraI.map((s) => pad(s.id, 30) + pad((mcBy[s.id] || 0) + ' / ' + (crBy[s.id] || 0), 9));
  for (let i = 0; i < rows.length; i += 3) console.log('  ' + rows.slice(i, i + 3).join('  '));
  console.log('\nThe mistakes behind the wrong choices: ' + Object.keys(mistakeUse).sort((a, b) => mistakeUse[b] - mistakeUse[a]).map((m) => m + ' ' + mistakeUse[m]).join(', '));
  console.log('\nCandidates the generator dropped (' + G.dropped.length + '), by reason');
  const why = {};
  G.dropped.forEach((d) => { const k = d.why.replace(/\([^)]*\)/g, '(…)').replace(/"[^"]*"/g, '"…"').replace(/ for .*$/, '').replace(/earns .*$/, 'earns another credit than the template states'); (why[k] = why[k] || { n: 0, t: {} }).n++; why[k].t[d.template] = (why[k].t[d.template] || 0) + 1; });
  Object.keys(why).sort((a, b) => why[b].n - why[a].n).forEach((k) => console.log('  ' + pad(why[k].n, 4) + k + '  [' + Object.keys(why[k].t).map((t) => t + ' ' + why[k].t[t]).join(', ') + ']'));
}

if (fails.length) {
  console.error(`\nregents-items: ${fails.length} of ${checks} checks failed:`);
  fails.slice(0, 60).forEach((f) => console.error('  ✗ ' + f));
  process.exit(1);
}
console.log(`\nregents-items: all ${checks} checks passed`);
