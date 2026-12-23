/*
 * Checks the generated content (small steps, part 1, section 5: data/problems-pool.json and data/diagnostic-items.json,
 * written by scripts/content-gen.js from scripts/content-templates.js) in Node.
 * Usage: node test/content.js
 *
 *  - every pool problem: the engine finishes its solution step by step; its sample is flagged exactly at the planted line;
 *    it names a mistake type from the catalog and a skill from the map; story problems carry a title and story in both
 *    languages naming the letter; no banned words; the text is unique across the bank, the pool, the worked examples and
 *    the items;
 *  - every skill of the foundations and linear-equations units has at least 9 problems (3 per level, at least 3 stories)
 *    counting the hand-written bank, at least 8 check-up items whose answers the engine finishes, 3 worked examples, a
 *    visual mapping or a reason, hints and at least 3 warm-ups per mistake type, and its moves; or it is listed as dropped
 *    with a reason;
 *  - step A2: no problem that is arithmetic only counts for a skill arithmetic is not the skill of (a list of the skills
 *    it is on, written here, so a later template cannot bring the hole back); the twelve skills that had it ask their own
 *    question in the check-up, without the procedure in it, and each has at least 3 problems that count;
 *  - step Q10: every stored kind (`kind` on each check-up item and pool problem, data/bank-kinds.json for the hand-written
 *    problems) is what the engine says today, so a stored kind can never put a guessable question in the check-up;
 *  - the generator is deterministic: running it again changes nothing (the committed files are up to date);
 *  - the check-up planner uses the items and skips the ones already used; the pipeline doc exists.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const POOL = require('../data/problems-pool.json');
const ITEMS = require('../data/diagnostic-items.json');
const EXH = require('../data/examples.json');
const EXP = require('../data/examples-pool.json');
const EX = { skills: Object.assign({}, EXP.skills, EXH.skills), dropped: EXH.dropped.concat(EXP.dropped) };
const VIS = require('../data/skill-visuals.json');
const WU = require('../data/warmups.json');
const SKILLS = require('../data/skills.json');
const P = require('../src/progress.js');
const G = require('../src/diagnostic.js');
const T = require('../src/strings.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const norm = (s) => S.normalize(String(s || '')).replace(/\s+/g, '');
const body = (s) => String(s || '').replace(/^\s*\S+\s*/, '');
const banned = (s) => /\b(wrong|incorrect|failed|incorrecto|mal hecho|fallaste)\b/i.test(String(s || ''));
const unitSkills = SKILLS.slice();   // part 2: every unit
const skillIds = new Set(SKILLS.map((s) => s.id));
const mistakeIds = new Set(D.mistakes.map((m) => m.id));
const dropped = new Set(Object.keys(require('../scripts/content-templates.js').dropped));
// the generator's rule for impossible answers (scripts/content-gen.js): a story that calls x a length, a width, a
// height, a time or a count, in either language, and has a negative solution asks which value makes sense in both
const QUANTITY_EN = /\b(length|width|height|time|count|wide|tall|long|high|side|number of)\b/i, QUANTITY_ES = /\b(longitud|ancho|alto|altura|tiempo|cantidad|largo|lado|número de)\b/i;
function impossibleValue(p, PT) {
  if (!p.story || !PT.set || !Array.isArray(PT.set.points) || !PT.set.points.some((v) => v < 0)) return false;
  if (!QUANTITY_EN.test(p.story) && !QUANTITY_ES.test(p.storyEs || '')) return false;
  return !(/makes sense/i.test(p.story) && /tiene sentido/i.test(p.storyEs || ''));
}

// ---------------------------------------------------------------- every pool problem
const seen = new Map();
D.base.forEach((p) => seen.set(norm(body(p.target || p.text)), p.id));
Object.values(EX.skills).forEach((list) => list.forEach((ex) => seen.set(norm(body(ex.problem)), 'example')));
let caught = 0, named = 0, stories = 0;
POOL.problems.forEach((p) => {
  const text = p.story ? p.target : p.text, word = !!p.story, opts = word ? { word: true } : undefined;
  ok(p.pool === true && /^pool-/.test(p.id) && [1, 2, 3].includes(p.level) && D.topics.some((t) => t.id === p.topic), `${p.id}: pool, level and topic`);
  ok(p.skills.length >= 1 && p.skills.every((id) => skillIds.has(id)), `${p.id}: skills from the map`);
  ok(mistakeIds.has(p.mistake), `${p.id}: the planted mistake ${p.mistake} is in the catalog`);
  const r = S.check(text, p.solution, opts);
  ok(r.ok && r.state === 'complete' && r.firstWrong < 0 && r.firstUnreadable < 0, `${p.id}: the engine finishes "${text}" (${r.ok ? r.state : 'unreadable'})`);
  const rs = S.check(text, p.sample, opts);
  if (ok(rs.ok && rs.firstWrong === p.plant, `${p.id}: the sample is flagged at the planted line ${p.plant + 1} (${rs.ok ? rs.firstWrong + 1 : '?'})`)) caught++;
  if (rs.ok && D.pickMistake(rs) === p.mistake) named++;
  ok(p.named === (rs.ok ? D.pickMistake(rs) : null), `${p.id}: the recorded name matches what the engine says now`);
  // Simplify review K02 part 6: modelGiven exactly where the story prints its own target equation, and nowhere else;
  // with it, the solution without its first line (the printed equation) is never "write the equation first"
  const PT = p.story ? S.analyzeProblem(p.target) : null;
  const prints = !!(PT && PT.ok && PT.kind === 'statement' && PT.body && norm(p.story).replace(/\s+/g, '').indexOf(norm(PT.body).replace(/\s+/g, '')) >= 0);
  ok(!!p.modelGiven === prints, `${p.id}: modelGiven ${!!p.modelGiven}, the story ${prints ? 'prints' : 'does not print'} its equation`);
  if (p.modelGiven && p.solution.length > 1) { const rg = S.check(text, p.solution.slice(1), { word: true, modelGiven: true }); ok(rg.ok && rg.state !== 'need-equation', `${p.id}: with modelGiven the work need not copy the printed equation (${rg.state})`); }
  const key = norm(body(text));
  ok(!seen.has(key), `${p.id}: a new problem (not ${seen.get(key)})`);
  seen.set(key, p.id);
  if (word) {
    stories++;
    const PT = S.analyzeProblem(p.target), letter = PT.numeric ? null : PT.variable;
    ok(p.title && p.titleEs && p.story && p.storyEs && (!letter || (new RegExp('\\b' + letter + '\\b').test(p.story) && new RegExp('\\b' + letter + '\\b').test(p.storyEs))), `${p.id}: a title and a story in both languages naming the letter ${letter || '(none)'}`);
    ok(p.story.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length <= 4, `${p.id}: a short story`);
    ok(!impossibleValue(p, PT), `${p.id}: a story that calls x a length or a time with a negative solution asks which value makes sense, in both languages ("${p.story}")`);
  } else ok(!!p.text && !p.title, `${p.id}: a text`);
  ok(!banned(p.story) && !banned(p.title) && !banned(p.storyEs), `${p.id}: no banned words`);
  ok(!/\bmess\b/.test(p.storyEs || ''), `${p.id}: "meses" in Spanish, never "mess"`);
  if (p.skills[0] === 'expr-factor-gcf') { const last = p.solution[p.solution.length - 1]; ok((last.match(/\(/g) || []).length <= 1, `${p.id}: a GCF problem's answer is the common factor times one group ("${last}")`); }
  ['solution', 'sample'].forEach((k) => p[k].forEach((line, i) => {
    ok(!i || line !== p[k][i - 1], `${p.id}: ${k} line ${i + 1} does not repeat the line before ("${line}")`);
    ok(!/[+−-]\s*[−-]\s*\d/.test(line.replace(/^[−-]/, '')), `${p.id}: ${k} line ${i + 1} has no double sign ("${line}")`);
  }));
});
ok(POOL.problems.length >= 800 && caught === POOL.problems.length, `${POOL.problems.length} pool problems, every sample caught at its planted line (${caught})`);
console.log(`  pool: ${POOL.problems.length} problems (${stories} stories); the engine names the planted mistake in ${named}`);

// ---------------------------------------------------------------- no unlabeled identity or no-solution problem (plan item 8, owner decision 3)
// Every bank and pool problem the engine reads as an equation has at least one solution and is not an identity, and a
// system has exactly one point, unless the problem is marked special: its skills include a skill whose job is the
// special answers (lin-special-cases, sys-number-of-solutions), it carries `special: true`, or it is a quadratic with
// no real solution whose written solution ends in that answer (the 'no real solution' templates of quad-sqrt-solve and
// sys-linquad-solve: a square is never negative).
{
  const SPECIAL_SKILLS = ['lin-special-cases', 'sys-number-of-solutions'];
  let special = 0, equations = 0;
  D.problems.forEach((p) => {
    const text = p.story ? p.target : p.text;
    const P = S.analyzeProblem(text);
    if (!P.ok || (P.kind !== 'statement' && P.kind !== 'system')) return;
    equations++;
    const set = P.set || {};
    const degenerate = P.kind === 'system' ? !(P.sys && P.sys.type === 'one') : !!(set.all || set.none || (!(set.points || []).length && !(set.intervals || []).length && !set.allBut));
    if (!degenerate) return;
    special++;
    const last = (p.solution || [])[(p.solution || []).length - 1] || '';
    const noRealQuad = P.kind === 'statement' && P.topic === 'quadratic' && !!set.none && /^no (real )?solutions?$/i.test(last.trim());
    const marked = p.special === true || (p.skills || []).some((id) => SPECIAL_SKILLS.includes(id)) || noRealQuad;
    ok(marked, `${p.id}: "${text}" is an identity or has no solution (${P.kind === 'system' ? P.sys.type : set.text}) but is not marked special (skills ${JSON.stringify(p.skills)})`);
  });
  ok(equations > 300 && special >= 1, `${equations} equations and systems scanned, ${special} special-case problems, every one marked`);
  console.log(`  identities and no-solution problems: ${special} of ${equations} equations and systems, every one marked special`);
}

// ---------------------------------------------------------------- every item
const itemKeys = new Set();
ITEMS.items.forEach((it, k) => {
  ok(skillIds.has(it.skill) && it.text && it.answer, `item ${k}: skill, text and answer`);
  ok(!/\bmess\b/.test(it.storyEs || ''), `item ${k}: "meses" in Spanish, never "mess"`);
  if (it.skill === 'expr-factor-gcf') ok((it.answer.match(/\(/g) || []).length <= 1, `item ${k}: a GCF question's answer is the common factor times one group, so the GCF form is the final answer ("${it.answer}")`);
  const r = S.check(it.text, [it.answer]);
  ok(r.ok && r.state === 'complete', `item ${k} (${it.skill}): the engine takes "${it.answer}" as the final answer to "${it.text}"`);
  const key = norm(body(it.text));
  ok(!seen.has(key) && !itemKeys.has(key), `item ${k}: not a practice problem, an example or another item`);
  itemKeys.add(key);
  if (it.story) ok(!!it.storyEs && !banned(it.story), `item ${k}: the story in both languages`);
  // a check-up item takes one typed final answer that must hold every value, so its story never asks to keep one
  if (it.story) ok(!/makes sense|tiene sentido/i.test(it.story + ' ' + (it.storyEs || '')), `item ${k}: a check-up story does not ask which value makes sense ("${it.story}")`);
});

// ---------------------------------------------------------------- per skill of the two units
const perLevel = (id) => { const c = [0, 0, 0]; let w = 0; D.problems.forEach((p) => { if ((p.skills || [])[0] !== id) return; const lv = p.level || ((p.solution || []).length <= 1 ? 1 : (p.solution || []).length === 2 ? 2 : 3); c[lv - 1]++; if (p.story) w++; }); return { c, w, n: c[0] + c[1] + c[2] }; };
let complete = 0;
unitSkills.forEach((s) => {
  if (dropped.has(s.id)) { ok(!POOL.problems.some((p) => p.skills[0] === s.id) && !ITEMS.items.some((it) => it.skill === s.id), `${s.id}: dropped, nothing shipped`); return; }
  const { c, w, n } = perLevel(s.id), items = ITEMS.items.filter((it) => it.skill === s.id).length;
  ok(n >= 9 && c.every((x) => x >= 3) && w >= 3, `${s.id}: at least 9 problems, 3 per level, 3 stories (${c.join('/')}, ${w} stories)`);
  ok(items >= 8, `${s.id}: at least 8 check-up items (${items})`);
  const exs = EX.skills[s.id];
  ok((exs && exs.length === 3) || (EX.dropped || []).some((d) => d.skill === s.id), `${s.id}: three worked examples or a stated reason`);
  const v = VIS.skills[s.id];
  ok(v && (v.visuals.length > 0 || v.reason), `${s.id}: a visual mapping or a reason`);
  ok((s.moves || []).length > 0, `${s.id}: its moves`);
  (s.commonMistakes || []).forEach((m) => {
    const cat = D.mistakeById(m);
    ok(cat && cat.question && cat.nudge && T.es.mistakes[m], `${s.id}: hints for ${m} in both languages`);
    ok((WU[m] || []).length >= 3, `${s.id}: at least 3 warm-ups for ${m} (${(WU[m] || []).length})`);
  });
  if (n >= 9 && items >= 8) complete++;
});
console.log(`  units: ${unitSkills.length} skills, ${complete} complete, ${[...dropped].length} dropped (${[...dropped].join(', ')})`);

// ---------------------------------------------------------------- the skill's own question (step A2)
// A problem a student reads as "Simplify" and numbers asks no skill but arithmetic. For a skill outside the ground work it
// is a warm-up (`warmOnly`: it counts toward nothing), unless working out such a number IS the skill: the list below, one
// by one. A new template for another skill fails here until it asks that skill's own question or is marked.
{
  const NUMBER_IS_THE_SKILL = ['num-simplify-sqrt', 'num-add-sub-radicals', 'num-mult-div-radicals', 'num-rationalize', 'expr-exp-rewrite', 'num-accuracy', 'num-unit-conversion'];
  const OWN12 = ['seq-identify-type', 'stat-two-way-table', 'stat-conditional-association', 'stat-mean-median', 'func-avg-rate', 'linf-slope-points',
    'linf-horizontal-vertical', 'linf-point-on-line', 'exp-interpret-params', 'exp-evaluate', 'quad-discriminant', 'quad-axis-vertex'];
  const bare = (t) => /^\s*Simplify\b[^A-Za-z]*$/.test(String(t || ''));
  const reads = (p) => p.story || p.text;   // what the student reads: a story's words, never its hidden target
  ok(bare('Simplify 14 − 5') && bare('Simplify (3)² − 4(2)(5)') && !bare('Simplify 3x + 5 + 5x') && !bare('Evaluate 4x + 9 for x = 7'), 'the check knows arithmetic only from a problem with a letter or words');
  const off = POOL.problems.filter((p) => bare(reads(p)) && !/^found-/.test(p.skills[0]) && !NUMBER_IS_THE_SKILL.includes(p.skills[0]) && p.warmOnly !== true);
  ok(!off.length, `every problem that is arithmetic only, for a skill outside the ground work, is a warm-up or on the list of skills it is the work of (not: ${off.slice(0, 8).map((p) => p.id + ' "' + p.text + '"').join(', ')}${off.length > 8 ? ' and ' + (off.length - 8) + ' more' : ''})`);
  NUMBER_IS_THE_SKILL.forEach((id) => ok(skillIds.has(id) && !POOL.problems.some((p) => p.skills[0] === id && p.warmOnly), `${id}: on the list, so none of its problems is a warm-up`));
  const warm = POOL.problems.filter((p) => p.warmOnly !== undefined);
  ok(warm.length > 0 && warm.every((p) => p.warmOnly === true && OWN12.includes(p.skills[0])) && !D.base.some((p) => p.warmOnly), `the warm-ups are the twelve skills' own older problems (${warm.length}), and no hand-written problem is one`);
  // step Q9 (finding first-run-11): the check-up takes one typed answer and draws no grid, so none of its questions says
  // "Plot ..."; the words ask for the point or the number, the text the engine checks stays, and a number on a number line is
  // never in the words. The practice problems still say "Plot": there the grid is on the page.
  {
    const said = (it) => it.story || it.text, plots = ITEMS.items.filter((it) => /^(plot|ubica)\b/i.test(it.text));
    ok(plots.length >= 7 && ITEMS.items.every((it) => !/^\s*plot\b/i.test(said(it)) && !/^\s*(ubica|grafica el punto)\b/i.test(it.storyEs || it.textEs || '')), `no check-up question says "Plot ..." (${ITEMS.items.filter((it) => /^\s*plot\b/i.test(said(it))).map((it) => it.text).slice(0, 3).join('; ')})`);
    ok(plots.every((it) => it.ask === true && !!it.story && !!it.storyEs), 'every one of them has its own words, in English and Spanish');
    plots.forEach((it) => {
      const P = S.analyzeProblem(it.text), typed = String(P.answerText);
      const r = S.check(it.text, [typed]);
      ok(P.ok && r.state === 'complete', `"${it.story}": the answer typed alone finishes it (${typed}: ${r.state})`);
      if (/number line/.test(it.text)) ok(!it.story.includes(it.text.replace(/^Plot | on a number line\.$/g, '')) && !it.story.includes(it.answer.replace('point at ', '')), `"${it.story}": the number is not in the words`);
      else ok(/\(x, y\)/.test(it.story) && /\(x, y\)/.test(it.storyEs) && !it.story.includes(it.answer), `"${it.story}": says how to write a point, never the point`);
    });
    ok(POOL.problems.some((p) => /^Plot /.test(p.text || '')), 'the practice problems still say "Plot ..."');
  }
  // no question of the twelve hands the student the procedure: in a story that counts, or in any check-up question
  const HANDED = /second term (minus|divided by) the first|change in \S+ over the change in|divide by how many|out of \d+, in lowest|Use the (row|column) total|find (the )?y when|and compare it|b²\s*−\s*4ac|−b\/\(2a\)|is 1 (plus|minus) the rate|\(\d[\d.]* − \d[\d.]*\) · 100/i;
  const table = [];
  OWN12.forEach((id) => {
    const mine = POOL.problems.filter((p) => p.skills[0] === id), counts = mine.filter((p) => !p.warmOnly), its = ITEMS.items.filter((it) => it.skill === id);
    ok(counts.length >= 3 && [1, 2, 3].every((lv) => counts.some((p) => p.level === lv)), `${id}: at least 3 problems that count, one at each level (${counts.length})`);
    ok(its.every((it) => !bare(reads(it))), `${id}: no check-up question is arithmetic only (${its.filter((it) => bare(reads(it))).map((it) => it.text).slice(0, 3).join(', ')})`);
    ok(its.every((it) => !it.story || it.ask === true), `${id}: a check-up question in words is marked so the quick check-up may ask it`);
    ok(its.every((it) => !G.guessable(it.text)), `${id}: no check-up question can be answered by a guess`);
    const told = counts.map((p) => p.story).concat(its.map(reads)).filter((t) => t && HANDED.test(t));
    ok(!told.length, `${id}: no question that counts tells the student which procedure to use ("${told[0]}")`);
    // each level serves a problem that counts before its first warm-up (the page serves a level in the pool's order)
    [1, 2, 3].forEach((lv) => { const L = mine.filter((p) => p.level === lv), w = L.findIndex((p) => p.warmOnly), c = L.map((p) => !p.warmOnly).lastIndexOf(true); ok(w < 0 || c < w, `${id}: level ${lv} serves every problem that counts before a warm-up`); });
    table.push(`${id} ${counts.length} + ${mine.length - counts.length}`);
  });
  console.log(`  the skill's own question (problems that count + warm-ups): ${table.join(', ')}`);
}

// ---------------------------------------------------------------- every step says something (step A2)
// A worked line a student reads (the full solution, "What's next?", an example) that only pads the work teaches nothing:
// "8 + 0" and then "8" for "a line with slope 0 passes through (−2, 8) and (3, k)". Every practice problem, every worked
// example and the hidden arithmetic of every check-up question in words: no line says the line before again, none adds,
// takes away or multiplies by a 0 the question does not hold, and none multiplies by a 1 that comes from nowhere. A 1 has
// a place when the question writes it, when it stands for x² (a = 1) or for a power of 0 (8700(1) is the model at t = 0),
// or when the work has just found it (y = 1).
{
  const has = (d, s) => new RegExp('(^|[^\\d.,])' + d + '(?![\\d.,]*\\d)').test(s);
  const padding = (lines, said) => {
    const L = lines.map(String), N = L.map((l) => l.replace(/[\s*]/g, ''));
    for (let i = 0; i < L.length; i++) {
      const from1 = has(1, said) || /(^|[^\d)])[a-z]²/.test(said) || /\^\(?[a-z]/.test(said) || L.slice(0, i).some((l) => /=\s*1$/.test(l));
      if (i && N[i] === N[i - 1]) return `"${L[i]}" says the line before again`;
      if (!has(0, said) && /[+−-]\s*0(?![\d.])|(^|[=(\s])0\s*\+/.test(L[i])) return `"${L[i]}" adds or takes away 0`;
      if (!has(0, said) && /(^|[^\d.)])0\s*(\(|[·*]\s*\d)|[·*]\s*0(?![\d.])/.test(L[i])) return `"${L[i]}" multiplies by 0`;
      if (!from1 && /[·*]\s*1(?![\d.])|(^|[^\d.])1\s*[·*(]|[\d)]\s*\(1\)(?!\s*[\^²³])/.test(L[i])) return `"${L[i]}" multiplies by 1`;
    }
    return null;
  };
  // the check can fail: the steps it is here for, and the ones that are fine
  ok(!!padding(['8 + 0', '8'], 'A line with slope 5 passes through (−2, 8) and (3, k). What is k?') && !!padding(['4 + 0(9 − 2)'], 'What is k?') && !!padding(['3 · 7', '3 · 7', '21'], 'What is k?') && !!padding(['1 · 42', '42'], 'What is k?') && !!padding(['x = 4', 'x = 4'], 'Solve x + 2 = 6'),
    'padding: adding 0, multiplying by 0 or by 1, and a line said again are all found');
  ok(!padding(['8700(1)', '8700'], 'A lake has y = 8700(1.08)^t fish. How many fish were there at the start?') && !padding(['(39 − 9)/(6 − 0)', '30/6', '5'], 'f(0) = 9 and f(6) = 39') && !padding(['(−5)² − 4(1)(−7)', '53'], 'the discriminant of x² − 5x − 7 = 0') && !padding(['80 · 1.2', '96'], '20% more than 80') && !padding(['x = 1', '4(1) + 4y = 8', 'y = 1'], 'Solve the system: 4x + 4y = 8 and 2x − 4y = −2'),
    'padding: the model at 0, a point at x = 0, a = 1, a number that ends in 0 and a value just found are real steps');
  // slope 0 is a 0 in words: on a horizontal or vertical line the question's own "slope 0" is no reason to add 0
  const said = (p) => (p.story || p.text).replace(/slope (of )?0/g, 'slope zero');
  let read = 0;
  const bad = [], look = (where, lines, words) => { read++; const r = padding(lines, words); if (r) bad.push(where + ': ' + r); };
  D.problems.forEach((p) => look(p.id, p.solution || [], said(p)));
  Object.keys(EX.skills).forEach((id) => EX.skills[id].forEach((x) => look(`${id} example (${x.level})`, x.steps.map((st) => st.line), said({ story: x.story, text: x.problem }))));
  ITEMS.items.filter((it) => it.story).forEach((it) => look(`${it.skill} check-up question "${it.story}"`, [it.text.replace(/^\w+ /, '').replace(/ \[uses .*$| for \w = .*$/, '')], said(it)));
  ok(read > 2000 && !bad.length, `no worked line only pads the work (${read} read; ${bad.slice(0, 5).join('; ')}${bad.length > 5 ? ' and ' + (bad.length - 5) + ' more' : ''})`);
  console.log(`  every step says something: ${read} worked solutions, examples and hidden targets read`);
}

// ---------------------------------------------------------------- the check-up planner with items
{
  const cat = P.catalog(SKILLS, D.problems, D.typedSkillIds);
  const plan1 = G.plan(cat, D.problems, { items: ITEMS.items, used: {} });
  const withItems = plan1.ids.filter((id) => plan1.items[id]);
  ok(withItems.length >= 60, `the check-up asks ${withItems.length} skills from the item pool`);
  const used = {};
  plan1.ids.forEach((id) => { if (plan1.items[id]) used[plan1.item[id]] = true; });
  const plan2 = G.plan(cat, D.problems, { items: ITEMS.items, used });
  ok(plan2.ids.every((id) => !plan1.items[id] || !plan2.items[id] || plan2.item[id] !== plan1.item[id]), 'a retake gets different items');
  const all = {};
  ITEMS.items.forEach((it, k) => { all['item:' + it.skill + ':' + k] = true; });
  const plan3 = G.plan(cat, D.problems, { items: ITEMS.items, used: all });
  ok(plan3.ids.every((id) => !plan3.items[id]), 'with every item used, the planner falls back to practice problems');
  ok(G.plan(cat, D.problems).ids.length <= plan1.ids.length, 'with items the plan asks at least as many skills (the story-only ones join in)');
}

// ---------------------------------------------------------------- a problem that is words carries its Spanish
// (Part 3, extension 2) "Write an expression for 15 less than a number": the words are the problem, so a pool problem
// or check-up item keeps its template's textEs, which the Spanish page shows; the engine reads it to the same expression
{
  let words = 0;
  POOL.problems.filter((p) => !p.story).concat(ITEMS.items.filter((it) => !it.story)).forEach((p) => {
    if (!/^\s*Write an expression for\b/i.test(p.text || '')) { ok(p.textEs === undefined, `${p.id || p.skill + ' item "' + p.text + '"'}: textEs only on a problem that is words`); return; }
    words++;
    const where = p.id || `${p.skill} item "${p.text}"`;
    if (!ok(typeof p.textEs === 'string' && /^Escribe una expresión para /.test(p.textEs), `${where}: carries its Spanish words (textEs)`)) return;
    const A = S.analyzeProblem(p.text), B = S.analyzeProblem(p.textEs);
    ok(A.ok && B.ok && B.lang === 'es' && A.answerText === B.answerText, `${where}: "${p.textEs}" reads as Spanish to the same expression (${A.answerText} / ${B.answerText})`);
  });
  ok(words >= 10, `problems that are words: ${words}`);
}
// one stated reason per skill with no examples (the page reads one): a skill the hand-written file drops keeps that
// reason, and the generated list never names a skill twice
{
  const named = EXH.dropped.concat(EXP.dropped).map((d) => d.skill);
  ok(new Set(named).size === named.length, `one reason per skill with no examples (${named.filter((s, i) => named.indexOf(s) !== i).join(', ') || 'none twice'})`);
}

// (review 9a-1) a generated example's why fits its step: no step only writes the line before again; "prime" never gets
// "Write the expression as a product."; "Multiply the number in front …" only where a number stands in front of the
// parentheses; "… like 3x and 2x." never under two groups multiplied out
{
  const DESC = Object.fromEntries(require('../data/moves.json').map((m) => [m.id, m.description]));
  const flat = (t) => String(t).replace(/\s+/g, '').replace(/\b[a-z]\([a-z]\)/gi, 'F');
  let steps = 0, bad = [];
  Object.keys(EXP.skills).forEach((sk) => EXP.skills[sk].forEach((e) => {
    let prev = String(e.problem).replace(/^\s*[A-Za-z]+\s*/, '');
    e.steps.forEach((st, i) => {
      steps++;
      const at = `${sk} "${prev}" -> "${st.line}" (${st.move})`;
      if (i && flat(st.line) === flat(e.steps[i - 1].line)) bad.push(at + ': the line before again');
      if (/^\s*prime\s*$/i.test(st.line) && st.why === DESC.factor) bad.push(at + ': "write it as a product" under prime');
      if (st.move === 'distribute' && st.why === DESC.distribute && !/\d\(|\(\d+\/\d+\)\(/.test(flat(prev))) bad.push(at + ': no number in front');
      if (st.move === 'combine-like-terms' && st.why === DESC['combine-like-terms'] && /\)\(/.test(flat(prev)) && !/\)\(/.test(flat(st.line))) bad.push(at + ': two groups multiplied out');
      prev = st.line;
    });
  }));
  ok(steps > 600 && bad.length === 0, `every generated example's why fits its step (${steps} steps): ${bad.join('; ')}`);
}

// ---------------------------------------------------------------- meaning questions (Part 4, item 14; extension 9)
// Every meaning question of the pool and the check-up items: 3 or 4 choices in both languages, a key, a skill that is the
// problem's own, every tag a catalog mistake of that skill or one under it; the choices give nothing away by length (the
// key is never the one longest choice by a clear margin, nor the one shortest) and the keys land on every letter. Each of
// the 9 skills has its 9 problems (3 per level, 3 stories), 8 check-up items and 3 worked examples.
{
  const IN_SKILLS = ['expr-interpret-context', 'func-interpret-notation', 'func-domain-context', 'linf-interpret', 'quad-interpret-context',
    'stat-compare-distributions', 'stat-interpret-slope-intercept', 'stat-correlation-causation', 'exp-compare-growth'];
  const byId = Object.fromEntries(SKILLS.map((x) => [x.id, x]));
  const under = (id, seen) => { seen = seen || new Set(); (byId[id].prerequisites || []).forEach((q) => { if (!seen.has(q)) { seen.add(q); under(q, seen); } }); return seen; };
  const allowed = (id) => { const set = new Set(byId[id].commonMistakes || []); under(id).forEach((q) => (byId[q].commonMistakes || []).forEach((m) => set.add(m))); return set; };
  const keyAt = {}, lengthMarks = { longest: 0, shortest: 0, total: 0 };
  let n = 0, nOther = 0;   // nOther: meaning questions of the other skills (step A2), under the same rules
  const look = (where, text, skill) => {
    const P = S.analyzeProblem(text);
    if (!P.ok || P.kind !== 'interpret') return false;
    n++; if (!IN_SKILLS.includes(skill)) nOther++;
    const I = P.interpret;
    ok(I.options.length >= 3 && I.options.length <= 4 && I.letters.includes(I.key), `${where}: 3 or 4 choices and a key among them`);
    // (a choice with no word in it, a number or an equation like "x = 9", is the same in both)
    ok(I.options.every((o) => o.en && o.es && (o.en !== o.es || !/[a-záéíóúñ]{2}/i.test(o.en))), `${where}: every choice in English and Spanish`);
    ok(I.skill === skill, `${where}: the markup names its skill (${I.skill})`);
    const okTags = allowed(skill);
    I.options.forEach((o) => ok(!o.tag || (D.mistakes.some((m) => m.id === o.tag) && okTags.has(o.tag)), `${where}: choice ${o.letter}'s tag ${o.tag} is a mistake of ${skill} or a skill under it`));
    ok(!I.options.find((o) => o.letter === I.key).tag, `${where}: the key carries no slip`);
    keyAt[I.key] = (keyAt[I.key] || 0) + 1;
    // every nudge the engine may give on it and every built-in hint of its slips, in both languages, through the leak guard
    const TS = require('../src/strings.js');
    const hints = [];
    Object.keys(S.messages).filter((k) => /^in-/.test(k)).forEach((k) => hints.push(S.messages[k], TS.es.engine[k]));
    I.options.filter((o) => o.tag).forEach((o) => { const m = D.mistakeById(o.tag); hints.push(m.question, m.nudge, TS.en['mt-' + o.tag], TS.es['mt-' + o.tag]); (TS.es.mistakes[o.tag] || []).forEach((x) => hints.push(x)); });
    hints.filter(Boolean).forEach((h) => { const lk = S.leakCheck(String(h).replace(/\{[np]\}/g, 'line 1'), P); ok(!lk, `${where}: the hint "${h}" gives the key away (${lk && lk.form})`); });
    ['en', 'es'].forEach((lg) => {
      const lens = I.options.map((o) => o[lg].length), k = I.letters.indexOf(I.key), others = lens.filter((x, i) => i !== k);
      const longest = lens[k] > Math.max(...others), shortest = lens[k] < Math.min(...others);
      lengthMarks.total++;
      if (longest) lengthMarks.longest++;
      if (shortest) lengthMarks.shortest++;
      ok(lens[k] <= Math.max(...others) * 1.25 && lens[k] >= Math.min(...others) * 0.75, `${where} (${lg}): the key's length sits among the others (${lens.join(', ')})`);
    });
    return true;
  };
  POOL.problems.forEach((p) => look(`pool ${p.id}`, p.target || p.text, p.skills[0]));
  ITEMS.items.forEach((it, i) => look(`item ${it.skill} #${i}`, it.text, it.skill));
  ok(n - nOther === 9 * 9 + 9 * 8, `81 practice problems and 72 check-up items of the 9 skills are meaning questions (${n - nOther})`);
  ok(nOther >= 10 && !ITEMS.items.some((it) => !IN_SKILLS.includes(it.skill) && S.analyzeProblem(it.text).kind === 'interpret'), `the other meaning questions (${nOther}, step A2) are practice only, never a check-up item`);
  // the key is the one longest (or the one shortest) choice no more often than a fair share would make it
  ok(lengthMarks.longest <= lengthMarks.total * 0.4 && lengthMarks.shortest <= lengthMarks.total * 0.4, `the key is the longest choice in ${lengthMarks.longest} and the shortest in ${lengthMarks.shortest} of ${lengthMarks.total} lists`);
  ok(['A', 'B', 'C'].every((L) => (keyAt[L] || 0) >= n * 0.15), `the keys land on every letter (${JSON.stringify(keyAt)})`);
  IN_SKILLS.forEach((id) => {
    const mine = POOL.problems.filter((p) => p.skills[0] === id);
    ok(mine.length === 9 && [1, 2, 3].every((lv) => mine.filter((p) => p.level === lv).length === 3) && mine.filter((p) => p.story).length >= 3, `${id}: 9 problems, 3 per level, at least 3 stories (${mine.length}, ${mine.filter((p) => p.story).length} stories)`);
    ok(mine.every((p) => allowed(id).has(p.mistake) && p.named === p.mistake), `${id}: every planted pick is a mistake of the skill or one under it, and the engine names it`);
    ok(ITEMS.items.filter((it) => it.skill === id).length >= 8, `${id}: at least 8 check-up items`);
    ok((EX.skills[id] || []).length === 3 && EX.skills[id].every((ex) => S.analyzeProblem(ex.problem).kind === 'interpret' && ex.steps.length === 1 && ex.steps[0].lineEs && ex.steps[0].move === 'interpret'), `${id}: 3 worked examples, each another question with its chosen choice in both languages`);
  });
  console.log(`  meaning questions: ${n} (${JSON.stringify(keyAt)} keys by letter; the key is the longest choice in ${lengthMarks.longest} and the shortest in ${lengthMarks.shortest} of ${lengthMarks.total} lists)`);
}

// ---------------------------------------------------------------- written forms (review 4b-10)
// what a student reads (a problem, a story, a worked line, a check-up item and its answer, an example) never writes a
// coefficient of 1 (1x, −1x, 1√7, 1(…)), "+ −2x", a negative factor after "·" with no parentheses, "^1" or "^2" (a
// planted sample is a student's own work and may)
{
  const odd = /(^|[\s(=+·−-])1(?:[a-zσ](?![a-zA-Záéíóúñ])|√|\()|\+ −[\da-z√(]|· −|\^[12](?![\d.])/;
  const bad = [];
  const look = (where, s) => { if (typeof s === 'string' && odd.test(s)) bad.push(where + ': ' + s); };
  POOL.problems.forEach((p) => { ['text', 'textEs', 'target', 'story', 'storyEs'].forEach((k) => look(p.id, p[k])); (p.solution || []).forEach((l) => look(p.id, l)); });
  ITEMS.items.forEach((it) => { look('item ' + it.skill, it.text); look('item ' + it.skill, it.answer); look('item ' + it.skill, it.story); });
  Object.keys(EXP.skills).forEach((id) => EXP.skills[id].forEach((ex) => { look('example ' + id, ex.problem); ex.steps.forEach((st) => look('example ' + id, st.line)); }));
  ok(!bad.length, `no generated text writes 1x, "+ −", "· −", ^1 or ^2 (${bad.length}: ${bad.slice(0, 4).join('; ')})`);
}

// ---------------------------------------------------------------- the whole skill (review 4a-12)
// "mean and median" asks a median too (practice and check-up), the piecewise stories leave the choice of the rule to the
// student, and the easy fractions include unlike bottoms: each served first in its level (the page serves a skill's
// problems level by level in pool order)
{
  const of = (id) => POOL.problems.filter((p) => p.skills[0] === id);
  const median = (t) => /^Find the median of /.test(t || '');
  const mm = of('stat-mean-median');
  ok([1, 2, 3].every((lv) => median((mm.find((p) => p.level === lv) || {}).target || (mm.find((p) => p.level === lv) || {}).text)), 'stat-mean-median: each level starts with a median problem');
  ok(ITEMS.items.filter((it) => it.skill === 'stat-mean-median' && median(it.text)).length >= 3 && median((ITEMS.items.filter((it) => it.skill === 'stat-mean-median')[1] || {}).text), 'stat-mean-median: the check-up asks a median by its second item');
  const pw3 = of('func-piecewise').filter((p) => p.level === 3);
  ok(pw3[0] && pw3[0].story && !/\d\s*[+−-]\s*\d+\(/.test(pw3[0].story) && pw3.filter((p) => p.story && !/\d\s*[+−-]\s*\d+\(/.test(p.story)).length >= 2, 'func-piecewise: the first harder stories state the rule and leave the choice (no expression given)');
  const unlike = (t) => { const m = /^Simplify (\d+)\/(\d+) [+−] (\d+)\/(\d+)$/.exec(t || ''); return !!m && m[2] !== m[4]; };
  const fr1 = of('found-fraction-add-sub').filter((p) => p.level === 1);
  ok(fr1.length && unlike(fr1[0].target || fr1[0].text), 'found-fraction-add-sub: the first easy problem has unlike bottoms');
}

// ---------------------------------------------------------------- the stored kinds (step Q10)
// The opening check-up plans from the kind stored on each item and problem instead of running the engine over all of them.
// Each one is asked of the engine again here (not of src/diagnostic.js, whose memo could answer for it): a kind that no
// longer fits its text fails, and so does a guessable question stored under another kind.
{
  const BK = require('../data/bank-kinds.json').kinds, GUESS = require('../src/tree-config.js').diagnostic.guessKinds;
  const engine = (text) => { const P = S.analyzeProblem(text); return P.guessAs || P.kind || ''; };
  const off = [], hidden = [];
  const one = (where, q) => {
    const k = engine(q.target || q.text);
    if (typeof q.kind !== 'string' || !q.kind || q.kind !== k) off.push(`${where}: stored ${q.kind}, the engine says ${k}`);
    if (GUESS.includes(k) && !GUESS.includes(q.kind)) hidden.push(where);
  };
  ITEMS.items.forEach((it, i) => one(`item ${it.skill} #${i}`, it));
  POOL.problems.forEach((p) => one(`pool ${p.id}`, p));
  D.base.forEach((p) => one(`bank ${p.id}`, { text: p.text, target: p.target, kind: BK[p.id] }));
  ok(!off.length, `every stored kind is the engine's own (${ITEMS.items.length} items, ${POOL.problems.length} pool problems, ${D.base.length} hand-written; ${off.length} differ: ${off.slice(0, 5).join('; ')}); run node scripts/content-gen.js`);
  ok(!hidden.length, `no guessable question is stored under a kind the check-up would ask (${hidden.slice(0, 5).join('; ')})`);
  ok(ITEMS.items.some((it) => GUESS.includes(it.kind)) && ITEMS.items.some((it) => it.kind === 'data-association'), 'the stored kinds name the guessable ones too (a list of kinds that never says so would prove nothing)');
  ok(Object.keys(BK).sort().join() === D.base.map((p) => p.id).sort().join(), 'data/bank-kinds.json holds the hand-written problems and nothing else');
  ok(D.problems.every((p) => p.kind === engine(p.target || p.text)), 'src/problems.js puts each kind on its problem');
  ok(!/\bkind\s*:/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'problems.js'), 'utf8')), 'no kind is written by hand in src/problems.js');
}

// ---------------------------------------------------------------- deterministic, documented
{
  const files = ['data/problems-pool.json', 'data/diagnostic-items.json', 'data/bank-kinds.json', 'data/examples-pool.json', 'docs/content-report.md', 'content/REPORT.md'];
  const readAll = () => files.map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  const before = readAll();
  execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'content-gen.js')], { stdio: 'ignore' });
  const after = readAll();
  ok(before === after, 'the committed pool, items, examples and reports are what the generator writes now (run node scripts/content-gen.js)');
  ok(fs.existsSync(path.join(__dirname, '..', 'docs', 'content-prompts.md')), 'the pipeline is documented in docs/content-prompts.md');
  const r2 = fs.readFileSync(path.join(__dirname, '..', 'content', 'REPORT.md'), 'utf8');
  ok(/## Counts per skill/.test(r2) && /## Unverifiable/.test(r2) && /## Step-checking coverage/.test(r2) && /## A random sample/.test(r2) && /## Every hint text/.test(r2) && /## Every generated example text/.test(r2), 'content/REPORT.md has the counts, the unverifiable list, the coverage table, the sample and every hint and example text');
  ok(/## Proposed engine extensions/.test(after) && /## Dropped/.test(after), 'the report lists what was dropped and the engine extensions');
}
// Part 4 review: a pick-one question (a meaning question, a graph to choose) is never drawn twice with its choices in
// another order: no two bank problems, and no check-up item and bank problem, ask the same question with the same choices
// (src/examples.js choiceKey; the generator draws such a copy again)
{
  const X = require('../src/examples.js'), seenQ = {};
  let dupes = [], qs = 0;
  D.problems.forEach((p) => { const q = X.choiceKey(p.target || p.text); if (!q) return; qs++; if (seenQ[q]) dupes.push(seenQ[q] + ' = ' + p.id); seenQ[q] = p.id; });
  ITEMS.items.forEach((it, i) => { const q = X.choiceKey(it.text); if (!q) return; qs++; if (seenQ[q]) dupes.push(seenQ[q] + ' = item ' + i); seenQ[q] = 'item ' + i; });
  ok(qs >= 150 && dupes.length === 0, `no pick-one question twice with its choices reordered (${qs} questions; ${dupes.slice(0, 6).join(', ')})`);
}

// review finding 2-15: exp-evaluate's "harder" level is no easier than its "easy" one (it was a square to simplify,
// two lines, against a cube to evaluate): every harder problem is an evaluation with a power of 3 or more, and every
// easy one a power of at most 2
{
  const pw = (p) => { const m = String(p.target || p.text).match(/for \w = (\d+)/) || String(p.text || '').match(/([²³⁴⁵])$/); return !m ? 0 : +(m[1].replace('²', '2').replace('³', '3').replace('⁴', '4').replace('⁵', '5')); };
  const ev = POOL.problems.filter((p) => p.skills[0] === 'exp-evaluate'), L1 = ev.filter((p) => p.level === 1), L3 = ev.filter((p) => p.level === 3);
  ok(L1.length && L3.length && L3.every((p) => /^Evaluate /.test(p.target || p.text) && pw(p) >= 3) && L1.every((p) => pw(p) && pw(p) <= 2),
    'exp-evaluate: harder problems evaluate a power of 3 or more, easy ones a power of at most 2 (' + ev.map((p) => p.level + ': ' + (p.target || p.text)).join('; ') + ')');
}

fails.slice(0, 40).forEach((f) => console.log('FAIL content: ' + f));
console.log(`Content: ${POOL.problems.length} pool problems and ${ITEMS.items.length} check-up items over ${complete} skills; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
