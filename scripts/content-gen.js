/*
 * Content generator (small steps, section 5; the pipeline is docs/content-prompts.md).
 * Usage: node scripts/content-gen.js
 *
 * Writes data/problems-pool.json (practice problems with a planted mistake in each sample), data/diagnostic-items.json
 * (short final-answer questions for the check-up), data/examples-pool.json (three worked examples per skill the hand-
 * written data/examples.json does not cover, every step a line the engine finishes with its move and the move's why),
 * data/bank-kinds.json (the kind of each hand-written problem of src/problems.js, step Q10; the pool's problems and the
 * check-up items carry theirs as `kind`), docs/content-report.md (what every skill got, what the engine checks, what was dropped and why, and the engine
 * extensions that would close the gaps) and content/REPORT.md (part 2: counts per skill of kept, dropped and
 * regenerated candidates, the unverifiable skills, the step-checking coverage table, a random sample of problems and
 * every hint and example text). Deterministic: one seed, the same output on every run until a template or the engine
 * changes.
 *
 * Every candidate is verified before it is kept: the engine reads the problem and finishes the solution step by step,
 * the sample is flagged exactly at its planted line, and the text is new (not in the hand-written bank, the worked
 * examples, the pool so far or the items). Part 1's templates are scripts/content-templates.js (foundations and linear
 * equations); part 2's are scripts/content-templates-part2*.js (every other unit); the 49 skills filled in Parts 3 and 4
 * (FILL below) are scripts/content-templates-part3-ext*.js and scripts/content-templates-part4-ext*.js; the twelve
 * skills' own questions of step A2 are scripts/content-templates-a2.js (OWN below), drawn after everything else.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const DG = require('../src/diagnostic.js');
const EX = require('../data/examples.json');
const MOVES = require('../data/moves.json');
const SKILLS = require('../data/skills.json');
const TEMPLATES = require('./content-templates.js');
const T = require('../src/strings.js');
const X = require('../src/examples.js');
const ST = require('../src/steps.js');
const STEPS_CFG = require('../src/steps-config.js');
const WARMUPS = require('../data/warmups.json');

const ROOT = path.join(__dirname, '..');
const SEED = 20261027;
const PER_LEVEL = 3, WORDS = 3, ITEMS = 8, EXAMPLES = 3;
const LEVEL_NAMES = ['easy', 'typical', 'harder'];
const UNIT_ORDER = ['foundations', 'number', 'expressions', 'linear-equations', 'systems', 'functions', 'linear-functions', 'exponential', 'sequences', 'quadratics', 'statistics'];
const PART1 = ['foundations', 'linear-equations'];

// ---------------------------------------------------------------- helpers
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const norm = (s) => S.normalize(String(s || '')).replace(/\s+/g, '');
const body = (s) => String(s || '').replace(/^\s*[A-Za-zÁÉÍÓÚáéíóúñ]+\s*/, '').replace(/\s*\[\s*uses\s[^\]]*\]\s*$/, '');   // ("[uses …]": other work a story allows, step A2)
const moveById = {};
MOVES.forEach((m) => { moveById[m.id] = m; });
// part 1's units first, in their old order, so their problems keep the same random draws (and the same text) as before
// The 49 skills that were "coming soon" when Parts 3 and 4 began (the Algebra 1 plan's fill-the-tree round). They are
// drawn LAST, each from its own random stream seeded by its id, so templates added for them never shift a draw of the
// skills before them: every problem, item and example generated before stays byte for byte the same.
const FILL = ["found-plot-points", "found-classify-rational", "found-write-expression", "num-accuracy", "num-classify-sum-product", "expr-interpret-context", "lin-formula-rearrange", "lin-literal-coef", "sys-graph-solve", "sys-create-ineq", "sys-ineq-graph", "sys-ineq-system-graph", "sys-intersect-solve", "func-is-function", "func-interpret-notation", "func-domain-range", "func-domain-context", "func-intercepts-sign", "func-increase-decrease", "func-graph-story", "func-compare", "func-graph-abs-sqrt", "func-piecewise-graph", "func-transform-vertical", "func-transform-horizontal", "func-transform-stretch", "linf-slope-graph", "linf-graph-slope-intercept", "linf-interpret", "exp-linear-or-exp-table", "exp-linear-or-exp-context", "exp-graph", "exp-write-points", "exp-compare-growth", "seq-geom-write", "quad-vertex-form-read", "quad-vertex-form-convert", "quad-graph-features", "quad-interpret-context", "stat-dot-plot-histogram", "stat-five-number-iqr", "stat-box-plot", "stat-std-dev", "stat-shape-center", "stat-compare-distributions", "stat-scatter-association", "stat-interpret-slope-intercept", "stat-correlation-r", "stat-correlation-causation"];
const unitSkills = SKILLS.filter((s) => PART1.includes(s.unit)).sort((a, b) => PART1.indexOf(a.unit) - PART1.indexOf(b.unit))
  .concat(SKILLS.filter((s) => !PART1.includes(s.unit)).sort((a, b) => UNIT_ORDER.indexOf(a.unit) - UNIT_ORDER.indexOf(b.unit)))
  .filter((s) => !FILL.includes(s.id))
  .concat(SKILLS.filter((s) => FILL.includes(s.id)).sort((a, b) => UNIT_ORDER.indexOf(a.unit) - UNIT_ORDER.indexOf(b.unit)));
const seedOf = (id) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0; return (SEED + h) >>> 0; };
const WORDS_EN = /^Write an expression for\b/;   // an expression from words: the example carries its Spanish text (problemEs)
const VERBS_ES = /^(Solve|Simplify|Evaluate|Factor|Expand|Combine|Distribute|Find the vertex of)\b|^Rewrite in vertex form:/;   // the verbs src/examples.js translates (vertex form: Part 3, extension 10)
// extension 11's "Write ..." problems (an exponential function, a geometric sequence's formula): src/examples.js
// translates the whole phrase (esProblem), so they can be worked examples too
const WRITE_ES = /^Write (the exponential function through|an exponential function (through|for the table)|an explicit formula for the geometric sequence|a recursive formula for the geometric sequence)\b/;
// the mistake ids a problem of these skills may be tagged with: the skills' own common mistakes and those of every skill
// under them (the bank rule test/run.js checks); a candidate the engine names outside that set is dropped
const skillById = {};
SKILLS.forEach((s) => { skillById[s.id] = s; });
// A story that prints its own equation (Simplify review K02 part 6): the hidden target's equation, normalized, is in the
// story's text, so the page's check passes { modelGiven: true } and the student need not write it first. A data flag the
// engine reads, never a text search on the page.
function modelGiven(p) {
  if (!p.story || !p.target) return false;
  const P = S.analyzeProblem(p.target);
  if (!P.ok || P.kind !== 'statement' || !P.body) return false;
  const body = S.normalize(P.body).replace(/\s+/g, ''), st = S.normalize(p.story).replace(/\s+/g, '');
  return !!body && st.indexOf(body) >= 0;
}
function allowedMistakes(ids) {
  const out = new Set(), seenS = {};
  const walk = (id) => { const s = skillById[id]; if (!s || seenS[id]) return; seenS[id] = true; (s.commonMistakes || []).forEach((m) => out.add(m)); (s.prerequisites || []).forEach(walk); };
  ids.forEach(walk);
  return out;
}

// ---------------------------------------------------------------- verification
// A worked line that repeats the line before, or a double sign ("3n − −3", "x + -5"), is a template's formatting slip:
// the build stops (it never re-draws, which would move every later skill's problems)
function formatGuard(c, skillId, tpl) {
  ['solution', 'sample'].forEach((k) => (c[k] || []).forEach((line, i, all) => {
    if (i && line === all[i - 1]) throw new Error(`${skillId} "${tpl.name}": ${k} line ${i + 1} repeats line ${i} (${line})`);
    if (/[+−-]\s*[−-]\s*\d/.test(line.replace(/^[−-]/, ''))) throw new Error(`${skillId} "${tpl.name}": ${k} line ${i + 1} has a double sign (${line})`);
  }));
}

function verify(c, strict) {
  const word = !!c.story, text = c.story ? c.target : c.text, opts = word ? { word: true } : undefined;
  if (!text || !c.solution || !c.solution.length || !c.sample || !c.sample.length) return { ok: false, why: 'incomplete candidate' };
  const P = S.analyzeProblem(text);
  if (!P.ok) return { ok: false, why: 'the engine cannot read "' + text + '"' };
  const r = S.check(text, c.solution, opts);
  if (!r.ok || r.firstUnreadable >= 0) return { ok: false, why: 'a solution line is unreadable' };
  if (r.firstWrong >= 0) return { ok: false, why: 'solution line ' + (r.firstWrong + 1) + ' (' + c.solution[r.firstWrong] + ') is not accepted' };
  if (r.state !== 'complete') return { ok: false, why: 'the solution is not finished (' + r.state + ')' };
  let plant = c.plant;
  if (plant == null) { plant = 0; while (plant < c.sample.length && plant < c.solution.length && norm(c.sample[plant]) === norm(c.solution[plant])) plant++; }
  const rs = S.check(text, c.sample, opts);
  if (!rs.ok) return { ok: false, why: 'the sample is unreadable' };
  if (rs.firstWrong !== plant) return { ok: false, why: 'the sample is flagged at line ' + (rs.firstWrong + 1) + ', not the planted line ' + (plant + 1) };
  const named = D.pickMistake(rs);
  const leak = strict ? nextWordsLeak(c, P, word) : null;
  if (leak) return { ok: false, why: 'a "What\'s next?" word would give the answer away (' + leak + ')' };
  return { ok: true, named, plant, P };
}
// The words "What's next?" (section 2) shows for this problem at every step of its solution, through the answer-leak
// guard in both languages (the same words test/steps.js checks): the level sentences, the menu's move names and
// descriptions, and the worked example of the move. A problem whose answer is a small number can make a fixed sentence
// ("like 3x and 2x", "line 1") read as a leak; such a candidate is dropped and the template drawn again. Part 2's units
// only (strict): part 1's pool is frozen as drawn (its shipped problems all pass test/steps.js; a dropped candidate
// would shift every draw after it).
const fillT = (tpl, params) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (params && params[k] != null ? params[k] : '{' + k + '}'));
const tT = (lang, key, params) => fillT(lang === 'es' ? (T.es[key] || T.en[key]) : T.en[key], params);
function nextWordsLeak(c, P, word) {
  const sol = c.solution, leakOpts = word ? { model: c.target } : undefined;
  for (let i = 0; i <= sol.length; i++) {
    const from = i === 0 ? null : sol[i - 1], lines = sol.slice(0, i);
    let pl;
    try { pl = ST.plan(P, from, { word, lines }); } catch (e) { pl = null; }
    if (!pl || !pl.ok) continue;
    const m = ST.menu(pl, 7, STEPS_CFG.next.menuSize);
    let ex = null;
    try { ex = ST.example(pl, P, 3); } catch (e) { ex = null; }
    for (const lang of ['en', 'es']) {
      const words = [from == null ? tT(lang, 'nx-l1-problem') : tT(lang, 'nx-l1', { n: i }), tT(lang, 'nx-l2'), tT(lang, 'nx-right'), tT(lang, 'nx-wrong'), tT(lang, 'nx-l3'), tT(lang, 'nx-l4')]
        .concat(m.map((id) => lang === 'es' ? moveById[id].es : moveById[id].name), m.map((id) => lang === 'es' ? moveById[id].descriptionEs : moveById[id].description));
      if (ex) words.push(ex.problem, ...ex.steps, tT(lang, ex.point.key, ex.point.params), ex.story ? tT(lang, ex.story.key, ex.story.params) : '');
      for (const w of words.filter(Boolean)) {
        const leak = S.leakCheck(w, P, leakOpts);
        if (leak) return '"' + w + '" gives away ' + (leak.form || leak.value);
      }
    }
  }
  return null;
}
// A story that calls x a length, a width, a height, a time or a count (in English or in Spanish) cannot have a negative
// solution unless it asks which value makes sense ("Then decide which value makes sense: a length can’t be negative." /
// "Luego decide qué valor tiene sentido: una longitud no puede ser negativa.", in both languages). The engine's reading
// of the target gives the solutions (P.set.points for an equation; a numeric target has none and no letter to call
// anything). A candidate that breaks the rule is dropped with the reason (the review of October 2026: 17 quadratic
// stories asked for a length or a time and had a negative root).
const QUANTITY_EN = /\b(length|width|height|time|count|wide|tall|long|high|side|number of)\b/i;
const QUANTITY_ES = /\b(longitud|ancho|alto|altura|tiempo|cantidad|largo|lado|número de)\b/i;
// the sentence itself, taken off a check-up item's story: the check-up takes one typed final answer that must hold
// every value, so the item cannot ask the student to keep only the one that makes sense
const SENSE_EN = / Then decide which value makes sense: [^.]*\.$/, SENSE_ES = / Luego decide qué valor tiene sentido: [^.]*\.$/;
const ASKS_SENSE_EN = /makes sense/i, ASKS_SENSE_ES = /tiene sentido/i;
function impossibleValue(c, P) {
  if (!c.story || !P || !P.set || !Array.isArray(P.set.points)) return null;
  const en = QUANTITY_EN.test(c.story), es = QUANTITY_ES.test(c.storyEs || '');
  if (!en && !es) return null;
  const neg = P.set.points.filter((v) => v < 0);
  if (!neg.length) return null;
  if (ASKS_SENSE_EN.test(c.story) && ASKS_SENSE_ES.test(c.storyEs || '')) return null;
  return 'the story calls x a length, a time or a count but a solution is negative (' + P.set.text + ') and it does not ask which value makes sense' + (ASKS_SENSE_EN.test(c.story) || ASKS_SENSE_ES.test(c.storyEs || '') ? ' in both languages' : '');
}
function okText(c) {
  const t = c.story ? c.target : c.text;
  if (/\b(wrong|incorrect|failed)\b/i.test((c.story || '') + ' ' + (c.title || ''))) return false;
  // a story: at most three short sentences plus the question (the setting, the letter, the question, and for the
  // interpretation skill one more asking what the answer means), in both languages
  if (c.story && (c.story.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length > 4 || !c.storyEs || !c.titleEs || !c.title)) return false;
  return !!t;
}
// a worked example from a candidate: the problem is the text (a story's hidden target, with no story), every solution
// line a step with the template's move for it and the move's one-line why (or, where that sentence would not fit the
// step, shapeWhy's); verified by StepCheck.verifyExample in both languages
const ROUND_WHY = { en: 'Keep every digit until here, then round once to the place the problem asks for.', es: 'Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.' };
// a meaning question (Part 4, item 14; extension 9): the worked example is another question with its chosen option, the
// option's words as the one line (English, and Spanish as lineEs) and the template's why for it (c.why / c.whyEs);
// verified by StepCheck.verifyExample in both languages (the Spanish text is src/examples.js esProblem: the Spanish part
// alone)
function interpretExample(c, P, level) {
  const problem = c.story ? c.target : c.text, I = P.interpret;
  if (!c.why || !c.whyEs) return null;
  const steps = [{ line: I.keyText.en, lineEs: I.keyText.es, move: 'interpret', why: c.why, whyEs: c.whyEs }];
  if (!S.verifyExample(problem, [I.keyText.en]).ok || !S.verifyExample(X.esProblem(problem), [I.keyText.es]).ok) return null;
  return { level: LEVEL_NAMES[level - 1], problem, steps, pool: true };
}
// a step's why from its shape, where the move's one-line description would not fit the step (review 9a-1): a square
// written as two copies, two groups multiplied, a minus sign or a term (not a number) in front, an expression that does
// not factor, a square root with no equation; null keeps the move's description
function shapeWhy(prev, line, move) {
  const p = String(prev || ''), l = String(line || ''), groups = /\)\s*\(/;
  if (/^\s*prime\s*$/i.test(l)) {
    const q = p.replace(/\s+/g, '').match(/^x²([+−-]\d*x)?([+−-]\d+)$/);
    if (q) {
      const num = (t, x) => { const v = t ? t.replace('−', '-').replace('x', '') : '0'; return v === '+' || v === '' ? (x ? 1 : 0) : v === '-' ? -1 : Number(v); };
      const sh = (v) => String(v).replace('-', '−'), b = num(q[1], true), cc = num(q[2], false);
      return { en: 'No two whole numbers multiply to ' + sh(cc) + ' and add to ' + sh(b) + ', so it cannot be written as a product.',
        es: 'Ningún par de números enteros da ' + sh(cc) + ' al multiplicarse y ' + sh(b) + ' al sumarse, así que no se puede escribir como un producto.' };
    }
    return { en: 'No two whole numbers fit, so it cannot be written as a product.', es: 'Ningún par de números enteros sirve, así que no se puede escribir como un producto.' };
  }
  if (move === 'distribute') {
    const flat = p.replace(/\s+/g, '').replace(/\b[a-z]\([a-z]\)/gi, 'F');   // f(x), g(x): a name, not a product
    const sq = p.match(/\(([^()]+)\)²/);
    if (sq && norm(l).indexOf(norm('(' + sq[1] + ')(' + sq[1] + ')')) >= 0) return { en: 'A square means two copies of the group multiplied together.', es: 'Un cuadrado son dos copias del grupo multiplicadas entre sí.' };
    if (/\([^()]*[a-z][^()]*\)\(/i.test(flat) && !/=0$/.test(flat)) return { en: 'Multiply every term in the first group by every term in the second.', es: 'Multiplica cada término del primer grupo por cada término del segundo.' };
    if (/[−-]\(/.test(flat)) return { en: 'A minus sign in front of the parentheses changes the sign of every term inside.', es: 'Un signo menos delante del paréntesis cambia el signo de cada término de adentro.' };
    if (/\)²/.test(flat)) return { en: 'Multiply out the parentheses. A square is the group times itself.', es: 'Desarrolla los paréntesis. Un cuadrado es el grupo multiplicado por sí mismo.' };
    if (/(?:[a-z]|√\d+)\(/i.test(flat)) return { en: 'Multiply the term in front by every term inside the parentheses.', es: 'Multiplica el término de afuera por cada término de adentro del paréntesis.' };
  }
  if (move === 'combine-like-terms' && groups.test(p) && !groups.test(l) && !/=/.test(p)) return { en: 'Multiply every term in the first group by every term in the second, then add the terms that are the same kind.', es: 'Multiplica cada término del primer grupo por cada término del segundo y luego suma los términos del mismo tipo.' };
  // a vertex read off vertex form (review 4b-11)
  if (move === 'plot' && /\)²/.test(p) && /^\s*(\(|[xy] =)/.test(l)) return { en: 'In vertex form a(x − h)² + k, the vertex is (h, k). Watch the sign of h.', es: 'En la forma de vértice a(x − h)² + k, el vértice es (h, k). Fíjate en el signo de h.' };
  if (move === 'square-root' && !/=/.test(l)) return { en: 'Find the number that squares to this one.', es: 'Busca el número que al cuadrado da este.' };
  return null;
}
function exampleFrom(c, tpl, level, skillId) {
  const problem = c.story ? c.target : c.text;
  // a meaning question (extension 9, Part 4) goes to its own builder; every other problem goes on below as before
  const inP = S.analyzeProblem(problem);
  if (inP.ok && inP.kind === 'interpret') return interpretExample(c, inP, level);
  // an expression from words (Part 3, extension 2) has no verb to translate: its template gives the Spanish words
  // (textEs), kept on the example as problemEs; its first line is the writing move itself
  const fromWords = !c.story && !!c.textEs && WORDS_EN.test(problem);
  // a data list (Part 4, extension 13): its own builder (the list, the labeled values, the calculations)
  const PD = S.analyzeProblem(problem);
  if (PD.ok && PD.kind === 'data') return dataExampleFrom(c, tpl, level, skillId, problem);
  // a graph problem (Part 4, extension 6): src/examples.js esProblem translates the whole problem, and a line with words
  // ("dashed line y = 2x − 1, shaded above") carries its Spanish as lineEs (StepCheck.graphPhrase), read the same way
  const graph = (() => { try { return S.analyzeProblem(problem).kind === 'graph'; } catch (e) { return false; } })();
  if (!VERBS_ES.test(problem) && !WRITE_ES.test(problem) && !fromWords && !graph) return null;
  let lines = c.solution.slice();
  // a template's `steps` names the move of each solution line (the setup line included); without it, the template's
  // `moves` are spread over the lines in order (the older way, a guess for any line past the list)
  // (`steps` may be a function of the candidate, for a template whose solution length varies)
  const named = typeof tpl.steps === 'function' ? tpl.steps(c) : tpl.steps;
  if (named != null && (!Array.isArray(named) || named.length !== lines.length || !named.every((m) => moveById[m]))) throw new Error(`${skillId} "${tpl.name}": steps does not name one move of data/moves.json for each of the ${lines.length} solution lines`);
  let perLine = Array.isArray(named) ? named.slice() : null;
  if (lines.length > 1 && norm(lines[0]) === norm(body(problem))) { lines = lines.slice(1); if (perLine) perLine = perLine.slice(1); }   // a story's setup line is the problem itself
  const moves = (tpl.moves || []).filter((m) => moveById[m] && (fromWords || m !== 'write-equation'));
  if (!moves.length) return null;
  let steps = lines.map((line, i) => {
    const m = perLine ? perLine[i] : moves.length === lines.length ? moves[i] : moves[Math.min(i, moves.length - 1)];
    const sw = shapeWhy(i ? lines[i - 1] : body(problem), line, m);
    return { line, move: m, why: sw ? sw.en : moveById[m].description, whyEs: sw ? sw.es : moveById[m].descriptionEs };
  });
  // a line that only writes the line before again is not a step (review 9a-1)
  steps = steps.filter((st, i) => !i || norm(st.line) !== norm(steps[i - 1].line));
  lines = steps.map((st) => st.line);
  const v = S.verifyExample(problem, lines);
  if (!v.ok) return null;
  // a problem with a rounding phrase (extension 8): the last step says why it rounds once, at the end, and the Spanish
  // problem is src/examples.js's esProblem (it also puts the phrase in Spanish); no other problem changes
  const rounded = !!S.rounding(problem);
  if (rounded) { steps[steps.length - 1].why = ROUND_WHY.en; steps[steps.length - 1].whyEs = ROUND_WHY.es; }
  if (graph) steps.forEach((st) => { const les = S.graphPhrase(st.line, 'es'); if (les) st.lineEs = les; });
  const es = fromWords ? c.textEs : (rounded || WRITE_ES.test(problem) || graph) ? X.esProblem(problem) : problem.replace(VERBS_ES, (w) => ({ Solve: 'Resuelve', Simplify: 'Simplifica', Evaluate: 'Evalúa', Factor: 'Factoriza', Expand: 'Desarrolla', Combine: 'Combina', Distribute: 'Distribuye', 'Find the vertex of': 'Halla el vértice de', 'Rewrite in vertex form:': 'Escribe en forma de vértice:' })[w]).replace(/, and is it a maximum or a minimum\?$/, ', y di si es un máximo o un mínimo').replace(/\bfor\s+([a-z])\s*=/i, 'para $1 =');
  if (!S.verifyExample(es, lines).ok) return null;
  if (graph && !S.verifyExample(es, steps.map((st) => st.lineEs || st.line)).ok) return null;
  const ex = { level: LEVEL_NAMES[level - 1], problem, steps, pool: true };
  if (fromWords) ex.problemEs = c.textEs;
  // it fits every hand-written practice problem of its skill (shares no number with its answer), so "See an example"
  // always has one for them
  for (const p of D.base.filter((q) => (q.skills || []).includes(skillId))) {
    const P = S.analyzeProblem(p.target || p.text);
    if (P.ok && !X.fits(ex, P, {}).ok) return null;
  }
  return ex;
}

// a worked example of a data problem (Part 4, extension 13): every solution line a step with the template's move and its
// why, the problem in Spanish from src/examples.js esProblem (the whole sentence), verified in both languages; a problem
// that asks only the direction of an association is a one-word answer and gets no generated example (like a
// classification: one ending on one word would give the other away)
const assocDirs = {};   // the directions a guess skill's examples end on so far (a balanced set needs both)
function dataExampleFrom(c, tpl, level, skillId, problem) {
  const P = S.analyzeProblem(problem);
  if (P.guessAs) {
    const dir = P.data.answers.association.dir, seenDirs = assocDirs[skillId] = assocDirs[skillId] || [];
    if (dir === 'none' || (level === 3 && seenDirs.length && seenDirs.every((d) => d === dir))) return null;
  }
  const lines = c.solution.slice(), moves = (tpl.moves || []).filter((m) => moveById[m]);
  if (!moves.length) return null;
  const steps = lines.map((line, i) => {
    const m = moves.length === lines.length ? moves[i] : moves[Math.min(i, moves.length - 1)];
    return { line, move: m, why: moveById[m].description, whyEs: moveById[m].descriptionEs };
  });
  if (!S.verifyExample(problem, lines).ok) return null;
  if (S.rounding(problem)) { steps[steps.length - 1].why = ROUND_WHY.en; steps[steps.length - 1].whyEs = ROUND_WHY.es; }
  const es = X.esProblem(problem);
  if (es === problem || !S.verifyExample(es, lines).ok) return null;
  const ex = { level: LEVEL_NAMES[level - 1], problem, steps, pool: true };
  for (const p of D.base.filter((q) => (q.skills || []).includes(skillId))) {
    const Q = S.analyzeProblem(p.target || p.text);
    if (Q.ok && !X.fits(ex, Q, {}).ok) return null;
  }
  if (P.guessAs) assocDirs[skillId].push(P.data.answers.association.dir);
  return ex;
}

// a worked example written by hand in a template file (step A2, `examples` in scripts/content-templates-a2.js), checked
// the same way: the engine finishes every step in both languages, every step has its move and its why, and its text is new
function writtenExample(ex, skillId) {
  const lines = ex.steps.map((st) => st.line), es = X.esProblem(ex.problem), v = S.verifyExample(ex.problem, lines), w = S.verifyExample(es, lines);
  if (!v.ok || !w.ok || es === ex.problem) throw new Error(`${skillId}: the written example "${ex.problem}" does not check out (${v.reason || w.reason || 'no Spanish'}${v.index != null ? ', step ' + (v.index + 1) : ''})`);
  if (!ex.steps.every((st) => moveById[st.move] && st.why && st.whyEs) || (ex.story && !ex.storyEs)) throw new Error(`${skillId}: the written example "${ex.problem}" lacks a move, a why or its Spanish`);
  seen.add(norm(body(ex.problem)));
  return Object.assign({}, ex, { pool: true });
}

// ---------------------------------------------------------------- generation
const seen = new Set();
D.base.forEach((p) => { seen.add(norm(body(p.target || p.text))); });
Object.values(EX.skills).forEach((list) => list.forEach((ex) => seen.add(norm(body(ex.problem)))));
// a pick-one question is also seen by its question and the set of its choices (Part 4 review fix): a candidate that is
// an earlier question with its choices in another order is drawn again (src/examples.js choiceKey)
const seenQ = new Set();
D.base.forEach((p) => { const q = X.choiceKey(p.target || p.text); if (q) seenQ.add(q); });
Object.values(EX.skills).forEach((list) => list.forEach((ex) => { const q = X.choiceKey(ex.problem); if (q) seenQ.add(q); }));
// the warm-up questions (section 1) are never practice problems (test/warmups.js keeps them apart): a part-2 candidate
// with a warm-up's text is drawn again (part 1's pool is frozen as drawn; none of its problems is a warm-up)
const warm = new Set();
Object.keys(WARMUPS).filter((k) => k.charAt(0) !== '_').forEach((k) => WARMUPS[k].forEach((w) => warm.add(norm(body(w.check || w.text)))));
const sharedRng = mulberry(SEED);
let rng = sharedRng;   // a FILL skill swaps in its own stream (see FILL above)
const pool = [], items = [], report = [], dropped = [], examplesPool = {}, examplesDropped = [];
let dupes = 0, impossibleCount = 0;   // impossibleCount: stories dropped for a negative length, time or count
const byMove = {};
const perSkill = {};   // kept / dropped / regenerated counts for content/REPORT.md

function tryTemplates(list, want, accept, label, maxTries, maxDry) {
  // round-robin over the templates until `want` are accepted (or the templates run dry)
  let got = 0, round = 0, dry = 0;
  const skillId = label.replace(/ \(.*\)$/, '');
  const counts = perSkill[skillId] = perSkill[skillId] || { kept: 0, dropped: 0, regenerated: 0 };
  while (got < want && round < (maxTries || 60)) {
    let any = false;
    for (const tpl of list) {
      if (got >= want) break;
      let c = null;
      try { c = tpl.make(rng); } catch (e) { c = null; }
      if (!c) continue;
      c.template = tpl.name;
      const key = norm(body(c.story ? c.target : c.text)), strict = !PART1.includes((skillById[skillId] || {}).unit), qkey = X.choiceKey(c.story ? c.target : c.text);
      if (seen.has(key) || (qkey && seenQ.has(qkey)) || (strict && warm.has(key))) { dupes++; counts.regenerated++; continue; }
      if (!okText(c)) { dropped.push({ skill: label, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: 'the story is too long or has no Spanish' }); counts.dropped++; continue; }
      const v = verify(c, strict);
      if (!v.ok) { dropped.push({ skill: label, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: v.why }); counts.dropped++; continue; }
      const impossible = strict ? impossibleValue(c, v.P) : null;   // part 1's pool is frozen as drawn (no such story in it)
      if (impossible) { dropped.push({ skill: label, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: impossible }); counts.dropped++; impossibleCount++; continue; }
      seen.add(key);
      if (qkey) seenQ.add(qkey);
      if (accept(c, v, tpl) === false) { counts.dropped++; continue; }
      counts.kept++;
      got++; any = true;
    }
    if (!any) dry++; else dry = 0;
    if (dry >= (maxDry || 8)) break;
    round++;
  }
  return got;
}

// Skills whose templates were changed after their draws were fixed (review finding 2-15: exp-evaluate's levels). Each
// draws from its own stream seeded by its id, and the shared stream skips the number of draws the old templates took,
// so every skill after it keeps its problems, items and examples byte for byte.
const OWN_STREAM = { 'exp-evaluate': 26 };
unitSkills.forEach((skill) => {
  rng = FILL.includes(skill.id) || OWN_STREAM[skill.id] ? mulberry(seedOf(skill.id)) : sharedRng;
  for (let i = 0; i < (OWN_STREAM[skill.id] || 0); i++) sharedRng();
  // a template marked itemOnly is a check-up item only, never a practice problem or a worked example (no template
  // before the fill round has the flag, so every earlier skill draws exactly as before)
  // a template marked late or own is drawn after every skill from a stream of its own (see LATE and OWN below), never here
  // (step A2) a template marked warmOnly draws as it always did: its problems carry the flag, and the check-up items and
  // worked examples it draws are thrown away, so no later skill's draw moves
  const written = (TEMPLATES[skill.id] || {}).ownExamples;
  const TpAll = TEMPLATES[skill.id] && TEMPLATES[skill.id].filter((t) => !t.late && !t.own), Tp = TpAll && TpAll.filter((t) => !t.itemOnly);
  const row = { id: skill.id, name: skill.name, unit: skill.unit, support: skill.engineSupport, levels: [0, 0, 0], words: 0, items: 0, examples: 0, caught: 0, named: 0, total: 0, warm: 0, mistakes: {}, existing: D.base.filter((p) => (p.skills || []).includes(skill.id)).length };
  report.push(row);
  if (!Tp) { row.reason = TEMPLATES.dropped[skill.id] || 'no templates'; return; }
  const mine = [];
  const accept = (c, v, tpl) => {
    formatGuard(c, skill.id, tpl);
    const ids = [skill.id].concat(tpl.also || []);
    if (v.named && v.named !== 'other' && D.mistakeById(v.named) && !allowedMistakes(ids).has(v.named)) { dropped.push({ skill: skill.id, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: 'the engine names ' + v.named + ', which the skill does not list' }); return false; }
    const p = { id: 'pool-' + skill.id + '-' + (mine.length + 1), topic: tpl.topic, level: tpl.level, pool: true, skills: ids };
    if (tpl.warmOnly) { p.warmOnly = true; row.warm++; }
    if (c.story) { p.title = c.title; p.titleEs = c.titleEs; p.story = c.story; p.storyEs = c.storyEs; p.target = c.target; } else { p.text = c.text; if (c.textEs) p.textEs = c.textEs; }   // textEs: a problem that is words (an expression from words) in Spanish, shown on the Spanish page
    p.sample = c.sample; p.solution = c.solution; p.mistake = c.mistake; p.plant = v.plant; p.named = v.named;
    if (modelGiven(p)) p.modelGiven = true;
    mine.push(p); pool.push(p);
    row.levels[tpl.level - 1]++; row.total++; if (c.story) row.words++;
    if (v.named === c.mistake) row.named++;
    row.caught++;
    row.mistakes[c.mistake] = (row.mistakes[c.mistake] || 0) + 1;
    (tpl.moves || []).forEach((m) => { byMove[m] = (byMove[m] || 0) + 1; });
  };
  for (let level = 1; level <= 3; level++) {
    const tpls = Tp.filter((t) => t.level === level);
    // the story templates of this level first (so the word count is reached inside the nine), then the rest
    const words = tpls.filter((t) => t.word), rest = tpls.filter((t) => !t.word);
    const wantWords = Math.min(words.length ? 1 : 0, PER_LEVEL);
    let k = wantWords ? tryTemplates(words, wantWords, accept, skill.id) : 0;
    k += tryTemplates(rest.length ? rest : words, PER_LEVEL - k, accept, skill.id);
  }
  // at least WORDS stories in all: more story templates until reached
  const wordTpls = Tp.filter((t) => t.word);
  if (row.words < WORDS && wordTpls.length) tryTemplates(wordTpls, WORDS - row.words, accept, skill.id);
  // the check-up items: final-answer questions, new texts; from the non-story templates, or the stories for a skill
  // that is all stories (the check-up then shows the story and takes the final answer)
  const itemTpls = TpAll.filter((t) => !t.word).length ? TpAll.filter((t) => !t.word) : TpAll;
  tryTemplates(itemTpls, ITEMS, (c, v, tpl) => {
    if (tpl.warmOnly) return;   // drawn, never kept (step A2)
    // a system's final answer is both values (the engine's answer text), not its last line
    // `lines`: how many lines its worked solution has (as tidied below), so the quick check-up knows a question a one-line
    // answer finishes (step-asking: every other question asks for a step of the student's own before the answer)
    const it = { skill: skill.id, text: c.story ? c.target : c.text, answer: v.P.kind === 'system' ? v.P.answerText : c.solution[c.solution.length - 1], level: tpl.level, lines: tidyLines(c.solution).out.length };
    if (c.story) { it.story = c.story.replace(SENSE_EN, ''); it.storyEs = c.storyEs.replace(SENSE_ES, ''); }
    else if (c.textEs) it.textEs = c.textEs;   // the words in Spanish, for the Spanish page (the text checked stays English)
    // (step Q9) the check-up's own words for a question whose text says to plot: it takes a typed point and draws no grid
    if (c.asked) { it.story = c.asked[0]; it.storyEs = c.asked[1]; it.ask = true; }
    items.push(it);
    row.items++;
  }, skill.id + ' (items)');
  // the worked examples (section 4) for a skill the hand-written file does not cover: one per level, easy to harder
  if (!EX.skills[skill.id]) {
    const made = [];
    for (let level = 1; level <= 3 && !Tp.noExamples; level++) {   // a template set with its own reason for no examples draws none
      const tpls = Tp.filter((t) => t.level === level), plain = tpls.filter((t) => !t.word);
      const list = plain.length ? plain : tpls;
      tryTemplates(list, 1, (c, v, tpl) => { const ex = exampleFrom(c, tpl, level, skill.id); if (!ex) return false; made.push(ex); }, skill.id + ' (examples)', 30);
      if (made.length < level) tryTemplates(Tp.filter((t) => !t.word).length ? Tp.filter((t) => !t.word) : Tp, 1, (c, v, tpl) => { const ex = exampleFrom(c, tpl, level, skill.id); if (!ex) return false; made.push(ex); }, skill.id + ' (examples)', 30);
    }
    if (written) { examplesPool[skill.id] = written.map((ex) => writtenExample(ex, skill.id)); row.examples = EXAMPLES; }
    else if (made.length === EXAMPLES) { examplesPool[skill.id] = made; row.examples = EXAMPLES; }
    // (a skill whose hand-written file states why it has none keeps that reason: the page reads one reason per skill)
    // noExamples: a template set's own reason (extension 7), else how many the templates gave
    else if (!(EX.dropped || []).some((d) => d.skill === skill.id)) examplesDropped.push({ skill: skill.id, reason: Tp.noExamples || 'The templates gave ' + made.length + ' of 3 examples the engine finishes in both languages.' });
  } else row.examples = EX.skills[skill.id].length;
});
// Templates added after the November 2026 review (`late: true`) to skills on the shared stream: drawn after every skill,
// each skill's from its own stream (seeded by its id and ':late'), so no problem, item or example drawn before moves.
// Their practice problems go first in their level (the page serves a skill's problems level by level, in this order;
// the ids continue the skill's numbering), and their check-up items (from the late templates that are not stories, at
// most half of ITEMS) alternate with the skill's earlier ones. They make no worked examples.
unitSkills.forEach((skill) => {
  const late = (TEMPLATES[skill.id] || []).filter((t) => t.late);
  if (!late.length) return;
  rng = mulberry(seedOf(skill.id + ':late'));
  const row = report.find((r) => r.id === skill.id), mine = pool.filter((p) => p.skills[0] === skill.id), before = mine.length, added = [];
  const accept = (c, v, tpl) => {
    formatGuard(c, skill.id, tpl);
    const ids = [skill.id].concat(tpl.also || []);
    if (v.named && v.named !== 'other' && D.mistakeById(v.named) && !allowedMistakes(ids).has(v.named)) { dropped.push({ skill: skill.id, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: 'the engine names ' + v.named + ', which the skill does not list' }); return false; }
    const p = { id: 'pool-' + skill.id + '-' + (mine.length + 1), topic: tpl.topic, level: tpl.level, pool: true, skills: ids };
    if (c.story) { p.title = c.title; p.titleEs = c.titleEs; p.story = c.story; p.storyEs = c.storyEs; p.target = c.target; } else { p.text = c.text; if (c.textEs) p.textEs = c.textEs; }
    p.sample = c.sample; p.solution = c.solution; p.mistake = c.mistake; p.plant = v.plant; p.named = v.named;
    if (modelGiven(p)) p.modelGiven = true;
    mine.push(p); added.push(p);
    row.levels[tpl.level - 1]++; row.total++; if (c.story) row.words++;
    if (v.named === c.mistake) row.named++;
    row.caught++;
    row.mistakes[c.mistake] = (row.mistakes[c.mistake] || 0) + 1;
    (tpl.moves || []).forEach((m) => { byMove[m] = (byMove[m] || 0) + 1; });
  };
  for (let level = 1; level <= 3; level++) {
    const tpls = late.filter((t) => t.level === level && !t.itemOnly);
    if (tpls.length) tryTemplates(tpls, tpls.length, accept, skill.id);
  }
  // each added problem goes in front of the first problem of its level drawn before (or after the skill's last one)
  added.forEach((p) => {
    const first = pool.findIndex((q) => q.skills[0] === skill.id && q.level === p.level && mine.indexOf(q) < before);
    const last = pool.reduce((k, q, i) => (q.skills[0] === skill.id ? i : k), -1);
    pool.splice(first >= 0 ? first : last + 1, 0, p);
  });
  const plain = late.filter((t) => !t.word), lateItems = [];
  if (plain.length) {
    tryTemplates(plain, Math.min(ITEMS / 2, 2 * plain.length), (c, v, tpl) => {
      lateItems.push({ skill: skill.id, text: c.text, answer: v.P.kind === 'system' ? v.P.answerText : c.solution[c.solution.length - 1], level: tpl.level, lines: tidyLines(c.solution).out.length });
      row.items++;
    }, skill.id + ' (items)');
    // the j-th added item goes right after the skill's j-th earlier item
    const at = items.reduce((a, it, i) => (it.skill === skill.id ? a.concat(i) : a), []);
    lateItems.slice().reverse().forEach((it, r) => { const j = lateItems.length - 1 - r; items.splice(j < at.length ? at[j] + 1 : (at.length ? at[at.length - 1] + 1 : items.length), 0, it); });
  }
});
// OWN (step A2): the skill's own questions for the twelve skills whose older templates asked only for arithmetic. Drawn
// after everything else, each skill from its own stream (seeded by its id and ':own'), one problem for each template, so
// every problem drawn before keeps its number and its text. In their level they come before the warm-ups and after the
// other problems that count. Their check-up items (never from a `practiceOnly` template: a guess could answer it) fill the
// skill up to ITEMS, at least OWN_ITEMS; an item asked in a sentence carries `ask: true`, so the quick check-up may show it.
const OWN_ITEMS = 6, ownFailed = [];
unitSkills.forEach((skill, at) => {
  const own = (TEMPLATES[skill.id] || []).filter((t) => t.own);
  if (!own.length) return;
  rng = mulberry(seedOf(skill.id + ':own'));
  const row = report.find((r) => r.id === skill.id), mine = pool.filter((p) => p.skills[0] === skill.id), added = [];
  const accept = (c, v, tpl) => {
    formatGuard(c, skill.id, tpl);
    if (v.named && v.named !== 'other' && D.mistakeById(v.named) && !allowedMistakes([skill.id]).has(v.named)) { dropped.push({ skill: skill.id, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: 'the engine names ' + v.named + ', which the skill does not list' }); return false; }
    const p = { id: 'pool-' + skill.id + '-' + (mine.length + added.length + 1), topic: tpl.topic, level: tpl.level, pool: true, skills: [skill.id] };
    if (c.story) { p.title = c.title; p.titleEs = c.titleEs; p.story = c.story; p.storyEs = c.storyEs; p.target = c.target; } else p.text = c.text;
    p.sample = c.sample; p.solution = c.solution; p.mistake = c.mistake; p.plant = v.plant; p.named = v.named;
    if (modelGiven(p)) p.modelGiven = true;
    added.push(p);
    row.levels[tpl.level - 1]++; row.total++; if (c.story) row.words++;
    if (v.named === c.mistake) row.named++;
    row.caught++;
    row.mistakes[c.mistake] = (row.mistakes[c.mistake] || 0) + 1;
    (tpl.moves || []).forEach((m) => { byMove[m] = (byMove[m] || 0) + 1; });
  };
  own.forEach((tpl) => {
    const from = dropped.length;
    if (tryTemplates([tpl], 1, accept, skill.id, 400, 400)) return;
    const why = {}; dropped.slice(from).forEach((d) => { why[d.why.replace(/"[^"]*"/g, '"…"').replace(/\([^)]*\)/g, '(…)')] = d.text; });
    ownFailed.push(`${skill.id} "${tpl.name}": no problem the engine accepts: ${JSON.stringify(why)}`);
  });
  added.forEach((p) => {
    const first = pool.findIndex((q) => q.skills[0] === skill.id && q.level === p.level && q.warmOnly);
    const last = pool.reduce((k, q, i) => (q.skills[0] === skill.id && q.level <= p.level ? i : k), -1);
    pool.splice(first >= 0 ? first : last + 1, 0, p);
  });
  const have = items.filter((it) => it.skill === skill.id).length, ownItems = [];
  tryTemplates(own.filter((t) => !t.practiceOnly), Math.max(ITEMS - have, OWN_ITEMS), (c, v, tpl) => {
    const it = { skill: skill.id, text: c.story ? c.target : c.text, answer: c.solution[c.solution.length - 1], level: tpl.level, lines: tidyLines(c.solution).out.length };
    if (c.story) { it.story = c.story; it.storyEs = c.storyEs; it.ask = true; }
    ownItems.push(it);
    row.items++;
  }, skill.id + ' (items)', 400, 60);
  // after the skill's other items, else where the skill's turn is
  const mineAt = items.reduce((k, it, i) => (it.skill === skill.id ? i : k), -1), later = unitSkills.slice(at + 1).map((x) => x.id);
  const next = mineAt >= 0 ? mineAt + 1 : items.findIndex((it) => later.includes(it.skill));
  items.splice(next < 0 ? items.length : next, 0, ...ownItems);
});
if (ownFailed.length) throw new Error(ownFailed.join('\n'));
Object.keys(TEMPLATES.dropped).forEach((id) => { if (!EX.skills[id] && !(EX.dropped || []).some((d) => d.skill === id)) examplesDropped.push({ skill: id, reason: TEMPLATES.dropped[id] }); });

// ---------------------------------------------------------------- written forms (review 4b-10)
// A template that writes a drawn number straight into its text can make forms no textbook writes. tidyMath writes a
// coefficient of 1 as the bare letter, root or group (1x → x, −1x → −x, 1√7 → √7, −1(3x − 3) → −(3x − 3), 1(5) → 5),
// "+ −2x" as "− 2x", a negative factor after "·" in parentheses ("· (−5x²)"), "^1" as nothing and "^2", "^3" as "²",
// "³". A word is never touched ("1st"): the letter after a 1 must stand alone. It runs on what was kept, AFTER every
// draw, so every keep-or-draw-again decision (and with it every later draw) is the one made on the template's own text;
// each record is checked again by the engine as tidied and keeps the template's own text when that check differs. A line
// that then only repeats the line before is left out (the planted line moves with it).
function tidyMath(s) {
  if (typeof s !== 'string') return s;
  return s
    .replace(/(^|[\s(=+·−-])1\((−?\d+(?:\.\d+)?)\)/g, '$1$2')
    .replace(/(^|[\s(=+·−-])1(?=[a-zσ](?![a-zA-Záéíóúñ])|√|\()/g, '$1')
    .replace(/\+ −(?=[\da-z√(])/g, '− ')
    .replace(/· −([^\s·)]+)/g, '· (−$1)')
    .replace(/\^1(?![\d.])/g, '')
    .replace(/\^2(?![\d.])/g, '²')
    .replace(/\^3(?![\d.])/g, '³');
}
// the lines tidied, a line equal to the one before left out; `at` follows a planted line index
function tidyLines(list, plant) {
  const out = [];
  let at = plant;
  (list || []).forEach((l, i) => {
    const t = tidyMath(l);
    if (out.length && norm(out[out.length - 1]) === norm(t)) { if (at != null && i <= plant) at--; return; }
    out.push(t);
  });
  return { out, at };
}
const tidyKept = { problems: 0, items: 0, examples: 0, refused: [] };
pool.forEach((p, i) => {
  const c = { story: p.story && tidyMath(p.story), storyEs: p.storyEs && tidyMath(p.storyEs), target: p.target && tidyMath(p.target), text: p.text && tidyMath(p.text), solution: tidyLines(p.solution).out, sample: tidyLines(p.sample, p.plant).out };
  if (JSON.stringify([c.story, c.storyEs, c.target, c.text, c.solution, c.sample]) === JSON.stringify([p.story, p.storyEs, p.target, p.text, p.solution, p.sample])) return;
  if (!c.story) { delete c.story; delete c.storyEs; delete c.target; } else delete c.text;
  const v = verify(c, false);
  if (!v.ok || v.named !== p.named) { tidyKept.refused.push(p.id + ': ' + (v.why || 'the engine names ' + v.named)); return; }
  ['story', 'storyEs', 'target', 'text'].forEach((k) => { if (c[k] != null) p[k] = c[k]; });
  if (p.textEs) p.textEs = tidyMath(p.textEs);
  p.solution = c.solution; p.sample = c.sample; p.plant = v.plant;
  tidyKept.problems++;
});
items.forEach((it) => {
  const text = tidyMath(it.text), answer = tidyMath(it.answer);
  if (text === it.text && answer === it.answer) return;
  const r = S.check(text, [answer]);
  if (!r.ok || r.firstWrong >= 0 || r.state !== 'complete') { tidyKept.refused.push('item ' + it.text); return; }
  it.text = text; it.answer = answer; if (it.textEs) it.textEs = tidyMath(it.textEs); if (it.story) { it.story = tidyMath(it.story); it.storyEs = tidyMath(it.storyEs); }
  tidyKept.items++;
});
Object.keys(examplesPool).forEach((id) => examplesPool[id].forEach((ex, k) => {
  const problem = tidyMath(ex.problem), steps = [];
  ex.steps.forEach((st) => { const line = tidyMath(st.line); if (steps.length && norm(steps[steps.length - 1].line) === norm(line)) return; steps.push(Object.assign({}, st, { line })); });
  if (problem === ex.problem && JSON.stringify(steps) === JSON.stringify(ex.steps)) return;
  // a step whose shape changed ("−1(3x − 3)" is now "−(3x − 3)") gets shapeWhy's sentence for its new shape
  steps.forEach((st, i) => { const sw = shapeWhy(i ? steps[i - 1].line : body(problem), st.line, st.move); if (sw) { st.why = sw.en; st.whyEs = sw.es; } });
  const lines = steps.map((st) => st.line), es = ex.problemEs ? null : X.esProblem(problem);
  if (!S.verifyExample(problem, lines).ok || (es && es !== problem && !S.verifyExample(es, lines).ok)) { tidyKept.refused.push('example ' + id + ' ' + ex.level); return; }
  examplesPool[id][k] = Object.assign({}, ex, { problem, steps });
  tidyKept.examples++;
}));

// ---------------------------------------------------------------- the stored kinds (step Q10)
// The page's opening check-up plans over every check-up item and must never ask one a guess can answer (the kinds in
// diagnostic.guessKinds, src/tree-config.js). Asking the engine for 1,100 kinds took most of a second as the page
// started, so each problem and item carries its kind, worked out here by the engine (src/diagnostic.js engineKind) from
// the text as it is written now. Only this script writes them; test/content.js and test/build.js ask the engine again
// for every one, so a kind that no longer fits its text or the engine fails `npm test`.
const kindFor = (q) => { const k = DG.engineKind(q.target || q.text); if (!k) throw new Error('the engine gives no kind for: ' + (q.target || q.text)); return k; };
pool.forEach((p) => { p.kind = kindFor(p); });
items.forEach((it) => { it.kind = kindFor(it); });
const bankKinds = { _about: 'The kind of each hand-written practice problem of src/problems.js, as the math engine reads it (step Q10): node scripts/content-gen.js writes this file, src/problems.js puts each kind on its problem, src/diagnostic.js reads it when the page opens. The generated problems and the check-up items carry their own `kind`. Checked against the engine by test/content.js. Do not edit by hand.',
  kinds: Object.fromEntries(D.base.map((p) => [p.id, kindFor(p)])) };

// ---------------------------------------------------------------- output
fs.writeFileSync(path.join(ROOT, 'data', 'bank-kinds.json'), JSON.stringify(bankKinds, null, 1) + '\n');
const poolOut = { _about: 'Generated practice problems (small steps, section 5) for every unit: node scripts/content-gen.js writes this file from scripts/content-templates*.js and verifies every problem with the engine (the solution finishes step by step; the sample is flagged exactly at its planted line, `plant`, with the mistake `mistake`; `named` is what the engine calls it). Original problems, not copied from any exam or book. Loaded by src/problems.js after the hand-written bank, each marked pool: true; the page keeps them behind "More practice". Checked by test/content.js. Do not edit by hand: change a template and rerun.', seed: SEED, problems: pool };
fs.writeFileSync(path.join(ROOT, 'data', 'problems-pool.json'), JSON.stringify(poolOut, null, 1) + '\n');
const itemsOut = { _about: 'Check-up items (section 5): short final-answer questions per skill, at least 8 where the engine can check the answer, so a retake gets new ones; `lines` is how many lines the worked solution has (the quick check-up asks for one step of the student\'s own before the answer unless it is 1). Generated and verified by scripts/content-gen.js; checked by test/content.js.', items };
fs.writeFileSync(path.join(ROOT, 'data', 'diagnostic-items.json'), JSON.stringify(itemsOut, null, 1) + '\n');
const exOut = { _about: 'Generated worked examples (small steps, part 2, section 5) for the skills data/examples.json does not cover: three per skill (easy, typical, harder) from the content templates, every step a line the engine finishes (StepCheck.verifyExample, in English and Spanish) with its move and the move\'s one-line why from data/moves.json. Merged after the hand-written examples by src/examples.js (window.StepCheckExamplesPool on the page). Checked by test/examples.js. Do not edit by hand: change a template and rerun scripts/content-gen.js.', skills: examplesPool, dropped: examplesDropped };
fs.writeFileSync(path.join(ROOT, 'data', 'examples-pool.json'), JSON.stringify(exOut, null, 1) + '\n');

// the report (docs/content-report.md)
const stepsText = (r) => !r.total ? '—' : r.support === 'checkable' ? 'every step' : r.support === 'partial' ? 'every line is checked against the line before it; the final form is what the engine can judge' : 'every line is checked; the skill itself (the reasoning) is in the story, the hints and the examples';
let md = '# Content report: every unit (small steps, section 5)\n\n';
md += `Written by \`node scripts/content-gen.js\` (seed ${SEED}) from \`scripts/content-templates.js\` (foundations and linear equations, part 1) and \`scripts/content-templates-part2*.js\` (the other units, part 2), and \`scripts/content-templates-part3-ext*.js\` / \`scripts/content-templates-part4-ext*.js\` (the 49 skills filled in Parts 3 and 4: \`FILL\` in \`scripts/content-gen.js\`); the pipeline and its rules are \`docs/content-prompts.md\`. Every problem below was verified by the engine before it was kept: the solution finishes one move per line, and the sample's planted mistake is flagged on exactly that line. "Named" is how often the engine also names the planted mistake type (the hint and the warm-up then match it; otherwise the student gets the general hint for a line that doesn't follow). Part 2's content for the units the engine only partly reads is stories with a hidden numeric target (a slope, a mean, a term, an intercept): the engine checks every line of the arithmetic, and the first line shows whether the student chose the right arithmetic. Twelve skills have their own templates (\`scripts/content-templates-a2.js\`, step A2), so that each asks the question it is named for; their older problems that only hand over the arithmetic ("Simplify 14 − 5") stay as warm-ups (\`warmOnly\`): practice that counts toward nothing and is never asked in a check-up, an unlock check, a review or a session. The "Easy / typical / harder" column says how many of a skill's problems are warm-ups.\n\n`;
const totals = report.reduce((a, r) => ({ problems: a.problems + r.total, words: a.words + r.words, items: a.items + r.items, named: a.named + r.named, examples: a.examples + (r.examples || 0) }), { problems: 0, words: 0, items: 0, named: 0, examples: 0 });
md += `**In all:** ${totals.problems} practice problems (${totals.words} stories), ${totals.items} check-up items and ${totals.examples} worked examples (${Object.keys(EX.skills).length * 3} hand-written, ${Object.keys(examplesPool).length * 3} generated) over ${report.filter((r) => r.total).length} skills; the engine named the planted mistake in ${totals.named} of ${totals.problems} samples. ${report.filter((r) => !r.total).length} skills got nothing (listed below with the reason).\n\n`;
UNIT_ORDER.forEach((unit) => {
  const rows = report.filter((r) => r.unit === unit);
  if (!rows.length) return;
  md += `## ${unit}${PART1.includes(unit) ? ' (part 1)' : ' (part 2)'}\n\n| Skill | Engine | Easy / typical / harder | Stories | Items | Examples | Named | Mistake types planted | Step checking |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  rows.forEach((r) => {
    md += `| ${r.name}<br><sub>\`${r.id}\`</sub> | ${r.support} | ${r.levels.join(' / ')}${r.existing ? ` (+${r.existing} in the bank)` : ''}${r.warm ? ` (${r.warm} of them warm-ups)` : ''} | ${r.words} | ${r.items} | ${r.examples || 0} | ${r.total ? Math.round(100 * r.named / r.total) + '%' : '—'} | ${Object.keys(r.mistakes).map((m) => `${m} (${r.mistakes[m]})`).join(', ') || '—'} | ${stepsText(r)} |\n`;
  });
  md += '\n';
});
md += '## Dropped\n\n';
const none = report.filter((r) => !r.total);
if (none.length) { md += 'Skills with no verifiable problem (nothing shipped; the engine extension named would unblock each):\n\n'; none.forEach((r) => { md += `- **${r.name}** (\`${r.id}\`, ${r.unit}): ${r.reason}\n`; }); md += '\n'; }
const byWhy = {};
dropped.forEach((d) => { const k = d.skill + ' | ' + d.why.replace(/"[^"]*"/g, '"…"').replace(/line \d+ \([^)]*\)/, 'line n'); byWhy[k] = (byWhy[k] || 0) + 1; });
md += `Candidates the generator made and threw away because a check failed: ${dropped.length} (the templates then made another), plus ${dupes} that repeated a problem already in the bank, the examples or the pool. By skill and reason:\n\n`;
Object.keys(byWhy).sort().forEach((k) => { md += `- ${k} (${byWhy[k]})\n`; });
if (examplesDropped.length) { md += '\nSkills with no generated worked examples:\n\n'; examplesDropped.forEach((d) => { md += `- \`${d.skill}\`: ${d.reason}\n`; }); }
md += '\n## Where step checking works and where only the final answer can be judged\n\n';
md += '- **Checkable skills** (`engineSupport: checkable`): every line is checked against the line before it, the finished form is recognized, and the underlining, "What\'s next?" and the warm-ups work on every step.\n';
md += '- **Partial skills**: every line is still checked for equivalence with the line before it (so a slip is flagged on its line), but the engine judges the finished form more loosely (a number-only problem is finished at one simple number; a fraction is finished when it is in lowest terms; an exponential equation only when the answer is exact) and names fewer mistake types. The planted-mistake naming rate above shows where the hint will be general rather than specific.\n';
md += '- **Numeric-target stories** (part 2: slopes, averages, terms of sequences, intercepts, percent rates, relative frequencies, predictions): the story asks the question; the student writes the arithmetic that answers it as the first line, and every line after it is checked. Choosing that arithmetic (which total, which two points, which piece of a function) is the student\'s: a wrong choice is flagged on the first line as a setup slip, and the student\'s own side work (one part of the fraction, a value read from the story) is let through. The twelve skills of step A2 never name the steps in the story; the older stories that do are warm-ups there.\n';
md += '- **Not-yet skills** that still got problems (`lin-justify-steps`, `lin-interpret-solution`, `func-piecewise`, `stat-regression-line`): the lines are ordinary arithmetic or equation steps, so the engine checks them; the classification, the choice or the interpretation lives in the story, the hints and the whys, not in a line the engine can judge.\n';
md += '- **Nothing shipped**: see Dropped above.\n\n';
md += '## Proposed engine extensions (biggest gaps first)\n\n';
md += '1. **Equations with two or more letters** (done in Part 3, item 6: the `literal` kind). Opened `lin-formula-rearrange`, `lin-literal-coef` and `sys-create-ineq`; `linf-graph-slope-intercept` , whose answer is a graph, opened with extension 6 (Part 4, item 15a).\n';
md += '2. **Expressions from words** (done in Part 3, item 7: the `words` kind). Opened `found-write-expression`; the setup step of a story is still checked against its hidden target, not the words.\n';
md += '3. **Compound inequalities, one side only**: name the slip when a step changes one part of a < x + b < c but not the others (`one-side-only` for three parts). Raises the naming rate for `lin-ineq-compound`.\n';
md += '4. **Special cases**: name `special-case-mixup` when a true statement with no letter is followed by "no solution" (or a false one by "all real numbers" or an x value). Raises the naming rate for `lin-special-cases`.\n';
md += '5. **Roots and powers**: name `extra-solution` for "±7" as the value of √49, and `exponent-rules` for 3⁴ written as 12 (base times exponent). Raises the naming rate for `found-powers`, `found-perfect-square-roots`, `expr-mult-monomials` and `expr-exp-rewrite`.\n';
md += '6. **Points and graphs** (done in Part 4, item 15a: the `graph` kind, modes plot, line, numline, ineq, cross, curve, read, compare, choose and move; every answer a typed line the coming grid writes too). Opened `found-plot-points`, `linf-graph-slope-intercept`, `linf-slope-graph`, `sys-graph-solve`, `sys-intersect-solve`, `sys-ineq-graph`, `sys-ineq-system-graph`, `func-domain-range`, `func-intercepts-sign`, `func-increase-decrease`, `func-graph-story`, `func-compare`, `func-graph-abs-sqrt`, `func-piecewise-graph`, `exp-graph` and `quad-graph-features`; `found-inequality-graph` is read on a number line too. A pick (a letter or a function\'s name) is a guess the check-up never asks.\n';
md += '7. **Classifying** (done in Part 3, item 8: the `classify` kind, with the "Why?" reason). Opened `found-classify-rational`, `num-classify-sum-product`, `exp-linear-or-exp-table`, `exp-linear-or-exp-context`, `stat-shape-center` and `func-is-function`; `stat-scatter-association` and `stat-correlation-r` opened with the data lists (extension 13). A one-word answer can be guessed, so the check-up and the unlock check never ask one.\n';
md += '8. **Rounding** (done in Part 3, item 9: "round to the nearest …" and ≈). Opened `num-accuracy` and the Regents form of `quad-formula-irrational`; `stat-std-dev` opened with the data lists (extension 13), which round the same way.\n';
md += '9. **Interpretations** (done in Part 4, item 14: the `interpret` kind). A meaning question answered by one of 3 or 4 written choices in English and Spanish, judged from the problem\'s own key; after the right pick the student writes the meaning in their own words, kept on the page and never graded. Opened `expr-interpret-context`, `func-interpret-notation`, `func-domain-context`, `linf-interpret`, `quad-interpret-context`, `stat-compare-distributions`, `stat-interpret-slope-intercept`, `stat-correlation-causation` and `exp-compare-growth` (as a meaning question; its graph form waits for extension 6). A choice can be guessed, so the check-up and the unlock check never ask one, and the done rule counts first-try-right picks only.\n';
md += '10. **Vertex form** (done in Part 3, item 10: the `vertex-form` and `vertex-point` kinds). Opened `quad-vertex-form-read` and `quad-vertex-form-convert`.\n';
md += '11. **Exponential expressions as answers** (done in Part 3, item 11: the `expwrite` kind). Opened `exp-write-points` and `seq-geom-write`.\n';
md += '12. **Function notation and transformations** (done in Part 3, item 12: the `func` kind). Opened `func-transform-vertical`, `func-transform-horizontal` and `func-transform-stretch`, and `func-evaluate` reads f(x) form; the effect on a graph is still a sentence (9) or a picture (6).\n';
md += '14. **Factored answer text**: a Factor problem whose answer is a common factor times a polynomial (16x + 12 → 4(4x + 3)), a cubic or a quadratic in form (x⁴ + 6x² + 5) shows the polynomial itself as its answer in the teacher view and to the leak guard; write the factored form instead. Tidies the teacher view for `expr-factor-gcf`, `expr-factor-completely` and `expr-factor-structure`.\n';
md += '13. **Data lists** (done in Part 4, item 13: the `data` kind). A list of numbers or (x, y) pairs and a statistic: the mean, median, mode, range, quartiles (TI-84 / Regents: the median left out of both halves), IQR, five-number summary, sample or population standard deviation, a count, r and the association, in English and Spanish, rounded as the problem says; the page draws the plot a problem names, never marking an answer. Opened `stat-dot-plot-histogram`, `stat-five-number-iqr`, `stat-box-plot`, `stat-std-dev`, `stat-scatter-association` and `stat-correlation-r`, and `stat-mean-median` reads its median half (since the November 2026 review its practice problems and check-up items ask for medians too, review 4a-12).\n';
fs.writeFileSync(path.join(ROOT, 'docs', 'content-report.md'), md);

// content/REPORT.md (part 2): counts, the unverifiable, mistake ids, coverage, a random sample, every hint and example text
{
  const r2 = mulberry(SEED + 1);
  let out = '# Content report, part 2\n\n';
  out += `Written by \`node scripts/content-gen.js\` (seed ${SEED}); the per-skill tables are \`docs/content-report.md\`. Counts here are candidates the generator made: **kept** (verified and shipped), **dropped** (a check failed: the engine could not read or finish it, the sample was not flagged at its planted line, or the story was too long) and **regenerated** (the text repeated one already made, so the template was drawn again).\n\n`;
  out += '## Counts per skill\n\n| Skill | Unit | Kept | Dropped | Regenerated |\n| --- | --- | --- | --- | --- |\n';
  unitSkills.forEach((s) => { const c = perSkill[s.id]; if (c) out += `| \`${s.id}\` | ${s.unit} | ${c.kept} | ${c.dropped} | ${c.regenerated} |\n`; });
  out += '\n## Unverifiable: nothing shipped\n\n';
  none.forEach((r) => { out += `- \`${r.id}\` (${r.unit}): ${r.reason}\n`; });
  out += `\n${none.length} skills. Every other skill's content was verified by the engine line by line (and the examples in both languages); nothing is marked verified that the engine did not check.\n\n`;
  out += '## Mistake ids used\n\n';
  const usedM = {};
  pool.forEach((p) => { usedM[p.mistake] = (usedM[p.mistake] || 0) + 1; });
  out += 'No new mistake id was added in part 2: every planted mistake is a catalog id from part 1 or earlier. Planted, by id:\n\n';
  Object.keys(usedM).sort().forEach((m) => { out += `- \`${m}\`: ${usedM[m]}\n`; });
  out += '\n## Step-checking coverage\n\n| Skill | Engine | What the engine checks |\n| --- | --- | --- |\n';
  report.forEach((r) => { if (r.total) out += `| \`${r.id}\` | ${r.support} | ${stepsText(r)} |\n`; });
  out += '\n## A random sample of problems\n\n';
  const sampleIdx = []; while (sampleIdx.length < Math.min(24, pool.length)) { const k = Math.floor(r2() * pool.length); if (!sampleIdx.includes(k)) sampleIdx.push(k); }
  sampleIdx.forEach((k) => { const p = pool[k]; out += `- **${p.id}** (${p.skills.join(', ')}, level ${p.level}): ${p.story ? p.story + ' [target: ' + p.target + ']' : p.text}\n  - solution: ${p.solution.join(' → ')}\n  - sample with \`${p.mistake}\` at line ${p.plant + 1}: ${p.sample.join(' → ')}${p.storyEs ? '\n  - Spanish: ' + p.storyEs : ''}\n`; });
  out += '\n## Every hint text\n\nThe built-in hints of every mistake id planted in the pool (question, nudge, example; English, then the Spanish from src/strings.js):\n\n';
  Object.keys(usedM).sort().forEach((m) => { const cat = D.mistakeById(m), es = T.es.mistakes[m] || []; if (!cat) return; out += `- \`${m}\` (${cat.label}):\n  - ${cat.question}\n  - ${cat.nudge}\n  - ${cat.example}\n${es.slice(1).map((v) => '  - ' + v + '\n').join('')}`; });
  out += '\n## Every generated example text\n\n';
  Object.keys(examplesPool).forEach((id) => { examplesPool[id].forEach((ex) => { out += `- **${id}**, ${ex.level}: ${ex.problem}\n${ex.steps.map((st) => `  - ${st.line} (${st.move}: ${st.why} / ${st.whyEs})`).join('\n')}\n`; }); });
  fs.mkdirSync(path.join(ROOT, 'content'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'content', 'REPORT.md'), out);
}
console.log(`content-gen: written forms tidied in ${tidyKept.problems} problems, ${tidyKept.items} items and ${tidyKept.examples} examples` + (tidyKept.refused.length ? `; kept as written (the engine reads the tidied form differently): ${tidyKept.refused.join('; ')}` : ''));
console.log(`content-gen: ${pool.length} problems (${totals.words} stories), ${items.length} items, ${Object.keys(examplesPool).length * 3} generated examples, ${dropped.length} candidates dropped (${impossibleCount} for a negative length, time or count), ${none.length} skills with nothing; moves: ${Object.keys(byMove).join(', ')}`);
report.forEach((r) => { if (r.total && (r.total < 9 || r.words < WORDS || r.levels.some((k) => k < PER_LEVEL) || r.items < ITEMS || (r.examples || 0) < EXAMPLES)) console.log('  short: ' + r.id + ' levels ' + r.levels.join('/') + ' words ' + r.words + ' items ' + r.items + ' examples ' + (r.examples || 0)); });
