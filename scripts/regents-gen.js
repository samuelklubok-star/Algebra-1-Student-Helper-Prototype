/*
 * Regents practice: the item generator (six improvements, Part 3, item 6).
 * Usage: node scripts/regents-gen.js                          writes data/regents-items.json
 *        node scripts/regents-gen.js --stats [--all] [id]     per template: how many were kept, and why each wrong
 *                                                            choice or candidate was dropped; writes nothing
 *        node scripts/regents-gen.js --debug [template id]    every candidate and every wrong choice; writes nothing
 *
 * Original items in the format of the Regents Examination in Algebra I, from the templates in
 * scripts/regents-templates*.js. Never a released question: no wording, numbers, names or contexts from an exam. The
 * item format is the one src/regents.js reads (StepCheckRegents.validate checks every rule of it with the engine).
 *
 * Deterministic. Each item is made from its template and its own seed alone (the item carries both), so one item can
 * be made again without touching another, and the practice-problem pool (data/problems-pool.json) is never read to
 * draw from and never drawn again. A template asks for `count` items; the generator tries seeds 1, 2, 3, … and keeps
 * a candidate only when every check below passes:
 *   multiple choice   the right choice is finished work for the engine (StepCheck.check(text, [line]) is "complete");
 *                     a wrong choice is kept ONLY when StepCheck.check(text, [line]) flags line 1 AND
 *                     StepCheckData.pickMistake returns the mistake the template says leads to it (a template may
 *                     list two names for one slip; the engine's own name is the one stored); when the choice
 *                     shown is where that line leads, StepCheck.follows must not say it does not follow, and the
 *                     engine must not accept it as an answer; fewer than three kept, or two choices that read the
 *                     same, and the candidate is dropped; a question with the same words and the same four choices
 *                     as an earlier item (in any order) is dropped too;
 *   shown work        the engine finishes the solution line by line (StepCheck.check: "complete", no line flagged),
 *                     every need of the item's rubric is met by the solution, credit() gives full credit for it, and
 *                     each planted slip of the template earns exactly the credit the template states;
 *   every item        StepCheckRegents.validate says nothing; the words are new (not an earlier item, not a practice
 *                     problem); no banned word; both languages when there are words.
 * A template may carry a `proof` for a question in words. Such a question is written in the markup the engine reads
 * as a meaning question (src/engine.js "interpret": the options, the key and the mistake behind each other option are
 * in the question's own text), so the engine cannot work the key out from that text. The proof is an ordinary engine
 * problem behind the question: { text, word?, complete: [lines that finish it], ok: [lines that are fine as work on
 * it], wrong: [a line the engine must flag as line 1, or [line, mistake] when it must also name it that way] }.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const GM = require('../src/game.js');
const V = require('../src/visuals.js');
const RG = require('../src/regents.js');
const SKILLS = require('../data/skills.json');
const TEMPLATES = require('./regents-templates.js');
const T = TEMPLATES.helpers;

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'regents-items.json');
const SEED = 20261112;
const MAX_TRIES = 12;           // seeds tried per item wanted, before a template is called short
const DEPS = { skills: SKILLS, gridFrame: V.gridFrame };
const skillById = {};
SKILLS.forEach((s) => { skillById[s.id] = s; });

function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function fnv(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; }
// the random stream of one item: its template and its seed, nothing else
const rngOf = (templateId, seed) => mulberry((SEED + fnv(templateId) + Math.imul(seed, 2654435761)) >>> 0);
const norm = (s) => S.normalize(String(s == null ? '' : s)).replace(/\s+/g, '');
const check = (text, lines, opts) => { try { return S.check(text, lines, opts); } catch (e) { return null; } };
const named = (r) => (r && r.ok && r.firstWrong === 0 ? D.pickMistake(r) : null);
const BANNED = /\b(wrong|incorrect|failed|tests?|scores?)\b/i, BANNED_ES = /\b(prueba|pruebas|examen|exámenes|nota|notas|calificación|calificaciones|puntaje|puntajes)\b/i;
const sentences = (t) => String(t || '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;

// ---------------------------------------------------------------- one candidate -> one item, or why not
function buildMc(tpl, c, base, debug) {
  const opts = c.word ? { word: true } : undefined, P = S.analyzeProblem(c.text), notes = [];
  if (!P.ok) return { why: 'the engine cannot read "' + c.text + '"' };
  const rightLine = c.right.line || c.right.text, rr = check(c.text, [rightLine], opts);
  if (!rr || !rr.ok || rr.firstWrong >= 0 || rr.state !== 'complete') return { why: 'the right choice (' + rightLine + ') is not finished work for the engine (' + (rr ? rr.state : 'no result') + ')' };
  // a proof: an ordinary engine problem behind a question in words. `complete`: lines that finish it; `ok`: lines that
  // are each fine as work on it; `wrong`: lines the engine must flag as line 1 (with a mistake id: and name that way)
  for (const pf of [].concat(c.proof || [])) {
    const po = pf.word ? { word: true } : undefined, fine = (r) => r && r.ok && r.firstWrong < 0 && r.firstUnreadable < 0;
    if (pf.complete) { const pr = check(pf.text, [].concat(pf.complete), po); if (!fine(pr) || pr.state !== 'complete') return { why: 'proof: the engine does not finish "' + pf.text + '" with ' + [].concat(pf.complete).join(' | ') }; }
    for (const l of pf.ok || []) { const pk = check(pf.text, [l], po); if (!fine(pk) || !pk.lines[0] || (pk.lines[0].status !== 'ok' && pk.lines[0].status !== 'side')) return { why: 'proof: the engine does not accept ' + l + ' for "' + pf.text + '"' }; }
    for (const x of pf.wrong || []) {
      const line = Array.isArray(x) ? x[0] : x, want = Array.isArray(x) ? x[1] : null, pw = check(pf.text, [line], po);
      if (!pw || !pw.ok || pw.firstWrong !== 0) return { why: 'proof: the engine does not flag ' + line + ' for "' + pf.text + '"' };
      if (want && named(pw) !== want) return { why: 'proof: the engine names ' + named(pw) + ', not ' + want + ', for ' + line };
    }
  }
  const kept = [], seen = {};
  seen[norm(c.right.text)] = true;
  (c.wrong || []).forEach((w) => {
    if (!w || !w.text || !w.mistake) return;
    const line = w.line || w.text, key = norm(w.text);
    const wi = (c.wrong || []).indexOf(w), wants = [].concat(w.mistake);   // a template may list two names for one slip; the engine's own name is kept
    const say = (what) => { notes.push('   ' + String(w.text).padEnd(30) + ' ' + wants.join('/').padEnd(24) + ' ' + what); if (base.stats) { const k = wi + ' ' + wants.join('/') + ' -> ' + what.replace(/ from its line .*$/, ''); base.stats[k] = (base.stats[k] || 0) + 1; } };
    if (seen[key]) return say('dropped: reads like another choice');
    if (wants.some((id) => { const m = D.mistakeById(id); return !m || m.id !== id || id === 'other'; })) return say('dropped: not a catalog mistake');
    const r = check(c.text, [line], opts), got = named(r);
    if (wants.indexOf(got) < 0) return say('dropped: the engine ' + (got ? 'names ' + got : r && r.ok && r.firstWrong === 0 ? 'does not name it' : 'does not flag the line (' + (r ? r.state : '?') + ')'));
    if (norm(line) !== key) {
      let fl = null;
      try { fl = S.follows(line, w.text, P); } catch (e) { fl = null; }
      if (fl === false) return say('dropped: the choice does not follow from its line ' + line);
      const ra = check(c.text, [w.text], opts);
      if (ra && ra.ok && ra.firstWrong < 0 && ra.state === 'complete') return say('dropped: the choice is a right answer');
      if (ra && ra.ok && ra.firstWrong < 0 && ra.state !== 'incomplete' && ra.state !== 'need-equation') return say('dropped: the engine does not read the choice (' + ra.state + ')');
    }
    seen[key] = true;
    const ch = { text: w.text, mistake: got, line };
    if (w.plain) ch.plain = true;   // no catalog question fits this choice: the page names the slip and asks nothing
    if (w.textEs || T.esMath(w.text) !== w.text) ch.textEs = w.textEs || T.esMath(w.text);
    kept.push(ch);
    say('kept');
  });
  if (debug) notes.forEach((x) => console.log(x));
  if (kept.length < 3) return { why: 'fewer than three distractors kept (' + kept.length + ' of ' + (c.wrong || []).length + ')', notes };
  // three choices: one for each different mistake first (in the template's order), then the rest
  const pickd = [], ids = {};
  kept.forEach((k) => { if (pickd.length < 3 && !ids[k.mistake]) { ids[k.mistake] = true; pickd.push(k); } });
  kept.forEach((k) => { if (pickd.length < 3 && pickd.indexOf(k) < 0) pickd.push(k); });
  const right = { text: c.right.text, mistake: null, line: rightLine };
  if (c.right.textEs || T.esMath(c.right.text) !== c.right.text) right.textEs = c.right.textEs || T.esMath(c.right.text);
  // the right choice's place in the stored list comes from the item's own stream (the page shuffles again)
  const choices = pickd.slice(), at = Math.floor(base.rng() * 4);
  choices.splice(at, 0, right);
  return { item: Object.assign({}, base.head, { choices }) };
}

function buildCr(tpl, c, base) {
  const item = Object.assign({}, base.head, {
    solution: c.solution, calculator: !!c.calculator, teacherChecks: c.teacherChecks || [], rubric: c.rubric || {}
  });
  return { item };
}

function build(tpl, seed, debug, stats) {
  const rng = rngOf(tpl.id, seed);
  let c = null;
  try { c = tpl.make(rng); } catch (e) { return { why: 'the template threw: ' + e.message }; }
  if (!c) return { why: 'the template gave nothing for this seed' };
  const main = skillById[tpl.skills[0]];
  if (!main) return { why: 'unknown skill ' + tpl.skills[0] };
  const type = tpl.part === 1 ? 'mc' : 'cr', credits = { 1: 2, 2: 2, 3: 4, 4: 6 }[tpl.part];
  let P = null, gf = null;
  try { P = S.analyzeProblem(c.text); gf = P && P.ok ? V.gridFrame(P) : null; } catch (e) { P = null; }
  if (!P || !P.ok) return { why: 'the engine cannot read "' + c.text + '"' };
  const head = { id: null, part: tpl.part, type, credits, skills: tpl.skills.slice(), category: GM.category(main), kind: gf && gf.ok ? 'graph' : 'plain', text: c.text };
  if (c.textEs) head.textEs = c.textEs;
  if (c.story) { head.story = c.story; head.storyEs = c.storyEs; }
  if (c.tasks) { head.tasks = c.tasks; head.tasksEs = c.tasksEs; }
  if (c.word) head.word = true;
  // the words: both languages, no banned word, a story of at most three sentences plus the question, one sentence per task
  if (c.story && !c.storyEs) return { why: 'a story with no Spanish' };
  if (c.story && (sentences(c.story) > 4 || sentences(c.storyEs) > 4)) return { why: 'the story is longer than three sentences plus the question' };
  if (c.tasks && (!c.tasksEs || c.tasks.length !== c.tasksEs.length)) return { why: 'tasks without their Spanish' };
  const en = [c.story].concat(c.tasks || []), es = [c.storyEs, c.textEs].concat(c.tasksEs || []);
  if (type === 'mc') [c.right].concat(c.wrong || []).forEach((w) => { if (w) { en.push(w.text); es.push(w.textEs); } });
  if (en.some((t) => typeof t === 'string' && BANNED.test(t)) || es.some((t) => typeof t === 'string' && BANNED_ES.test(t))) return { why: 'a banned word' };
  const base = { head, rng, stats };
  if (debug) console.log(' seed ' + seed + ': ' + (c.story || c.text) + (c.story ? '   [' + c.text.slice(0, 90) + ']' : ''));
  const b = type === 'mc' ? buildMc(tpl, c, base, debug) : buildCr(tpl, c, base);
  if (!b.item) return b;
  b.item.template = tpl.id; b.item.seed = seed;
  b.item.id = 'rg-' + tpl.part + '-' + tpl.id + '-0';   // a stand-in, so validate can name it
  const bad = RG.validate(b.item, DEPS);
  if (bad.length) return { why: bad.map((x) => x.replace(/^[^:]*: /, '')).join('; ') };
  // the planted slips of a shown-work template: each earns exactly the credit the template states
  for (const sl of (type === 'cr' && c.slips) || []) {
    const r = check(c.text, sl.lines, RG.checkOpts(b.item)), cr = r && RG.credit(b.item, r, sl.lines);
    if (!cr || cr.earned !== sl.earned || (sl.key && cr.key !== sl.key)) return { why: 'a planted slip (' + sl.lines.join(' | ') + ') earns ' + (cr ? cr.earned + ' (' + cr.key + ')' : 'nothing') + ', not ' + sl.earned + (sl.key ? ' (' + sl.key + ')' : '') };
  }
  return { item: b.item, candidate: c };
}

// ---------------------------------------------------------------- every template
function generate(opts) {
  opts = opts || {};
  const items = [], dropped = [], short = [], seen = new Set(), ids = new Set();
  // an item is never a practice problem's own text (the bank and the pool are only read here, never changed)
  const practice = new Set();
  D.problems.forEach((p) => { practice.add(norm(p.target || p.text) + '|' + (p.story || '')); });
  TEMPLATES.list.forEach((tpl) => {
    if (opts.only && tpl.id !== opts.only) return;
    if (ids.has(tpl.id)) throw new Error('template id used twice: ' + tpl.id);
    ids.add(tpl.id);
    if (opts.debug) console.log('== ' + tpl.id + ' (part ' + tpl.part + ', ' + tpl.skills.join(', ') + ')');
    const want = tpl.count || 3;
    let got = 0;
    const stats = opts.stats ? {} : null, whys = {};
    for (let seed = 1; got < want && seed <= want * MAX_TRIES; seed++) {
      const b = build(tpl, seed, opts.debug, stats);
      if (!b.item && stats) whys[b.why.replace(/\([^)]*\)/g, '(…)').slice(0, 150)] = (whys[b.why.replace(/\([^)]*\)/g, '(…)').slice(0, 150)] || 0) + 1;
      if (!b.item) { dropped.push({ template: tpl.id, part: tpl.part, seed, why: b.why }); if (opts.debug) console.log('   -> dropped: ' + b.why); continue; }
      const key = norm(b.item.text) + '|' + (b.item.story || '') + '|' + (b.item.tasks || []).join(' ');
      // a multiple-choice question is also the same when its words and its four choices are, in any order (the text
      // of a question in words carries the order of its options, so the first key alone lets a reshuffle through)
      const key2 = b.item.choices ? 'mc|' + (b.item.story || norm(b.item.text)) + '|' + b.item.choices.map((c) => norm(c.text)).sort().join('~') : key;
      if (seen.has(key) || seen.has(key2)) { dropped.push({ template: tpl.id, part: tpl.part, seed, why: 'the same question as an earlier item' }); continue; }
      if (practice.has(norm(b.item.text) + '|' + (b.item.story || '')) && !b.item.story) { dropped.push({ template: tpl.id, part: tpl.part, seed, why: 'the same text as a practice problem' }); continue; }
      seen.add(key); seen.add(key2);
      got++;
      b.item.id = 'rg-' + tpl.part + '-' + tpl.id + '-' + got;
      // the fields in the format's order
      const it = b.item, o = { id: it.id, part: it.part, type: it.type, credits: it.credits, skills: it.skills, category: it.category, kind: it.kind, text: it.text };
      ['textEs', 'story', 'storyEs', 'tasks', 'tasksEs', 'word', 'choices', 'solution', 'calculator', 'teacherChecks', 'rubric', 'template', 'seed'].forEach((k) => { if (it[k] !== undefined) o[k] = it[k]; });
      items.push(o);
      if (opts.debug) console.log('   -> kept as ' + o.id);
    }
    if (got < want) short.push({ template: tpl.id, want, got });
    if (stats) {
      console.log('== ' + tpl.id + ' (' + tpl.skills[0] + '): ' + got + ' of ' + want);
      Object.keys(stats).sort().forEach((k) => { if (!/-> kept$/.test(k) || opts.all) console.log('     ' + stats[k] + ' × ' + k); });
      Object.keys(whys).forEach((k) => console.log('   drop ' + whys[k] + ' × ' + k));
    }
  });
  const out = {
    version: 1,
    note: 'Original items in the format of the Regents Examination in Algebra I. Written by scripts/regents-gen.js from scripts/regents-templates*.js and checked by the math engine (test/regents-items.js); never edit by hand. No item is a released Regents question.',
    seed: SEED,
    items
  };
  return { out, dropped, short };
}

// the candidate behind one item, made again from its template and seed (test/regents-items.js: the planted slips, the proof)
function candidateOf(item) {
  const tpl = TEMPLATES.list.filter((t) => t.id === item.template)[0];
  return tpl ? tpl.make(rngOf(tpl.id, item.seed)) : null;
}

module.exports = { generate, candidateOf, SEED, OUT, templates: TEMPLATES };

if (require.main === module) {
  const stats = process.argv.indexOf('--stats') >= 0, debug = process.argv.indexOf('--debug') >= 0, only = process.argv.filter((a, i) => i > 1 && a.charAt(0) !== '-')[0];
  const g = generate({ debug, only, stats, all: process.argv.indexOf('--all') >= 0 });
  if (stats) return;
  if (!debug) fs.writeFileSync(OUT, JSON.stringify(g.out, null, 1) + '\n');
  const by = { 1: 0, 2: 0, 3: 0, 4: 0 };
  g.out.items.forEach((it) => { by[it.part]++; });
  console.log(`regents-gen: ${g.out.items.length} items (part I ${by[1]}, part II ${by[2]}, part III ${by[3]}, part IV ${by[4]}) from ${TEMPLATES.list.length} templates; ${g.dropped.length} candidates dropped${debug ? ' (debug: nothing written)' : ''}`);
  g.short.forEach((s) => console.log('  short: ' + s.template + ' gave ' + s.got + ' of ' + s.want));
  if (!debug) {
    const why = {};
    g.dropped.forEach((d) => { const k = d.template + ': ' + d.why.replace(/\([^)]*\)/g, '(…)').replace(/"[^"]*"/g, '"…"'); why[k] = (why[k] || 0) + 1; });
    Object.keys(why).sort().slice(0, 400).forEach((k) => console.log('  dropped ' + why[k] + ' × ' + k));
  }
}
