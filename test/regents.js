/*
 * Checks the rules of "Regents practice" (src/regents.js, six improvements Part 3) in Node.
 * Usage: node test/regents.js
 *
 *  - config: the set's numbers, no timer, the pass line read from src/tree-config.js (six charts, 28 or 29 of 82 each,
 *    the 35% the sentence uses), offered() from 8 done skills;
 *  - errorType on EVERY mistake of the catalog, and docs/regents-practice.md lists each one with its type;
 *  - the item format: six hand-made items (the examples of the format notes) keep every rule, and broken copies of
 *    them are refused; data/regents-items.json, once it exists, is checked item by item the same way;
 *  - credit() on hand cases at every credit level of 2-, 4- and 6-credit items: full, one computational slip the rest
 *    follows, two slips, the cap, one conceptual error, the answer with no work, a calculator item, follows null ->
 *    "a teacher would decide", the teacher's pieces counted apart, nothing right; the engine's result is never changed;
 *  - the message chosen for each case;
 *  - mc() and choiceOrder();
 *  - the set's mix on 500 seeds: counts by kind, at least one grid item, the six-credit swap on every third set,
 *    categories within a few points of the game.regents midpoints, done and working skills only unless mixAll, short
 *    pools, never a repeat, the same seed the same set;
 *  - the flow by a scripted student and 400 random students: never throws, never changes the record given, credits
 *    never go down; the end screen's data (never a scale score) and the teacher's row hold ids, counts and booleans only;
 *  - data/regents-reference.json: every entry in both languages, every formula of NYSED's sheet;
 *  - ES5, no DOM, storage, network or clock.
 *  - the skeptic review's fixes, each with hand cases: copying the question is not work shown; "Round to ..." with an
 *    unrounded answer is one rounding error; the rubric step reached before a slip is kept where the engine cannot
 *    compare lines; the teacher's piece typed under finished work is never a slip; one of two solutions found is 1
 *    credit off; the six-credit rubric (equations AND graphs for full credit, the same marks the same credits on one
 *    line or three); "find r" needs the strength; the grid swap of set() on the real pool.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RG = require('../src/regents.js');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const GM = require('../src/game.js');
const V = require('../src/visuals.js');
const CFG = require('../src/tree-config.js');
const skills = require('../data/skills.json');
const REF = require('../data/regents-reference.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const R = CFG.regents;
const clone = (x) => JSON.parse(JSON.stringify(x));
function freeze(x) { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.keys(x).forEach((k) => freeze(x[k])); } return x; }
const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
const DEPS = { skills, gridFrame: V.gridFrame };

// ------------------------------------------------------------------ 1. config, offered, the pass line
ok(R.minDone === 8 && RG.offered(8) && !RG.offered(7) && RG.offered(40) && !RG.offered(0) && !RG.offered(undefined), 'offered() from 8 done skills');
ok(RG.offered(3, { config: { minDone: 3 } }) && !RG.offered(8, { config: { minDone: 9 } }), 'offered() follows a config override');
ok(R.timer === false, 'no timer');
ok(R.set.mc === 6 && R.set.two === 2 && R.set.four === 1 && R.set.sixEvery === 3 && R.set.minGrid === 1, 'the set: 6 multiple choice, 2 two-credit, 1 four-credit, a six-credit item every third set, 1 grid item');
ok(R.set.mc + R.set.two + R.set.four === 9, 'the set has 9 questions (the title says the real count)');
// (changed on purpose, step Q12: the sheet starts closed at every width, no longer only below 600 px)
ok(R.sheetStartsOpen === false && R.sheetClosedBelowPx === undefined && R.examPaceMinutes >= 40 && R.examPaceMinutes <= 50, 'the formula sheet starts closed; about 45 minutes at exam pace (teacher doc only)');
ok(RG.classProblem() === 'custom', 'class totals: a Regents item is sent as "custom"');
ok(JSON.stringify(R.parts) === JSON.stringify({ 1: { type: 'mc', credits: 2, questions: 24 }, 2: { type: 'cr', credits: 2, questions: 6 }, 3: { type: 'cr', credits: 4, questions: 4 }, 4: { type: 'cr', credits: 6, questions: 1 } }), 'the four parts');
{
  const q = Object.values(R.parts).reduce((a, p) => a + p.questions, 0), c = Object.values(R.parts).reduce((a, p) => a + p.questions * p.credits, 0);
  ok(q === R.exam.questions && q === 35 && c === R.exam.credits && c === 82, `the parts add up to 35 questions and 82 credits (${q}, ${c})`);
}
ok(JSON.stringify(CFG.game.regents.categories) === JSON.stringify({ N: [4, 10], A: [48, 61], F: [24, 32], S: [7, 15] }), 'game.regents is as it was');
const PL = RG.passLine();
ok(PL.scale === 65 && PL.of === 82 && PL.share === 35 && PL.about.one === 1 && PL.about.outOf === 3, 'the pass line: 65, of 82 credits, 35%, said as "about 1 in 3"');
ok(PL.charts.length === 6 && PL.charts.map((c) => c.exam).join('|') === 'January 2025|June 2025|August 2025|January 2026|June 2026|August 2026', 'six charts: January, June and August of 2025 and 2026');
ok(PL.charts.map((c) => c.raw).join(',') === '29,29,29,28,29,29', `the raw credits that convert to 65 on each chart (${PL.charts.map((c) => c.raw).join(',')})`);
PL.charts.forEach((c) => {
  ok(/^\d{4}-\d{2}(-\d{2})?$/.test(c.date) && /^algone-\d{5}-cc\.pdf$/.test(c.file), `${c.exam}: a date and the chart's file`);
  ok(Math.abs(c.raw / PL.of * 100 - PL.share) < 1.5, `${c.exam}: ${c.raw} of ${PL.of} is within 1.5 points of ${PL.share}%`);
});
ok(Math.abs(PL.about.one / PL.about.outOf * 100 - PL.share) < 2.5, '"about 1 in 3" is within 2.5 points of the share');
{ const mine = RG.passLine(); mine.charts[0].raw = 1; mine.share = 99; }
ok(RG.passLine().charts[0].raw === 29 && RG.passLine().share === 35 && R.passLine.charts[0].raw === 29, 'passLine() gives a copy');
ok(/^https:\/\/www\.nysedregents\.org\/algebraone\/$/.test(R.links.exams), 'the link to NYSED\'s released exams');

// ------------------------------------------------------------------ 2. errorType on every catalog mistake
const TYPES = ['computational', 'conceptual', 'rounding', 'graphing'];
ok(JSON.stringify(R.errorTypes) === JSON.stringify(TYPES), 'the four error types');
D.mistakes.forEach((m) => ok(TYPES.includes(m.errorType), `mistake ${m.id} has an errorType (${m.errorType})`));
ok(D.mistakeById('rounding-precision').errorType === 'rounding' && D.mistakeById('exponent-rules').errorType === 'conceptual' && D.mistakeById('arithmetic').errorType === 'computational'
  && D.mistakeById('shaded-wrong-side').errorType === 'graphing' && D.mistakeById('other').errorType === 'computational', 'the types the Rating Guide names: rounding, multiplying exponents (conceptual), arithmetic, a graph slip; an unnamed slip is the mildest');
ok(TYPES.every((t) => D.mistakes.some((m) => m.errorType === t)), 'every type is used');
const docPath = path.join(__dirname, '..', 'docs', 'regents-practice.md');
const doc = fs.existsSync(docPath) ? fs.readFileSync(docPath, 'utf8') : '';
ok(doc.length > 0, 'docs/regents-practice.md exists');
D.mistakes.forEach((m) => {
  const row = doc.split('\n').find((l) => l.startsWith('| `' + m.id + '` |'));
  ok(row && row.includes('| ' + m.errorType + ' |') && row.includes(m.label), `the doc's table lists ${m.id} with its label and its type (${m.errorType})`);
});
ok(RG.errorType('other', null, { ok: true, kind: 'graph' }) === 'graphing' && RG.errorType('other', null, { ok: true, kind: 'statement' }) === 'computational', 'an unnamed slip on a graph problem is a graphing error');
ok(RG.errorType('word-setup') === 'conceptual' && RG.errorType('word-setup', { rubric: { types: { 'word-setup': 'computational' } } }) === 'computational', 'an item\'s rubric can count a mistake another way');
ok(RG.errorType('word-setup', { rubric: { types: { 'word-setup': 'huge' } } }) === 'conceptual', 'an unknown type in a rubric is ignored');

// ------------------------------------------------------------------ 3. the item format (the examples of the format notes)
const MC1 = { id: 'rg-1-ineq-flip-1', part: 1, type: 'mc', credits: 2, skills: ['lin-ineq-flip'], category: 'A', kind: 'plain', text: 'Solve −2x + 5 > 11',
  choices: [{ text: 'x < −3', mistake: null, line: 'x < −3' }, { text: 'x > −3', mistake: 'inequality-flip', line: 'x > −3' },
    { text: 'x < −8', mistake: 'move-term-sign', line: '−2x > 16' }, { text: 'x ≤ −3', mistake: 'inequality-endpoint', line: 'x ≤ −3' }], template: 'ineq-flip', seed: 1 };
const MC2 = { id: 'rg-1-distribute-minus-1', part: 1, type: 'mc', credits: 2, skills: ['expr-mono-times-poly', 'found-distribute-negative'], category: 'A', kind: 'plain', text: 'Simplify 4x − 3(x − 5)',
  story: 'Which expression is equal to 4x − 3(x − 5)?', storyEs: '¿Qué expresión es igual a 4x − 3(x − 5)?',
  choices: [{ text: 'x + 15', mistake: null, line: 'x + 15' }, { text: 'x − 15', mistake: 'distribute-negative', line: '4x − 3x − 15' },
    { text: 'x − 5', mistake: 'distribute-partial', line: '4x − 3x − 5' }, { text: '7x − 15', mistake: 'distribute-negative', line: '7x − 15' }], template: 'distribute-minus', seed: 1 };
const TWO = { id: 'rg-2-distribute-solve-1', part: 2, type: 'cr', credits: 2, skills: ['lin-distribute'], category: 'A', kind: 'plain', text: 'Solve 5x − 3(x − 4) = 20',
  solution: ['5x − 3x + 12 = 20', '2x + 12 = 20', '2x = 8', 'x = 4'], calculator: false, teacherChecks: [], rubric: {}, template: 'distribute-solve', seed: 1 };
const CALC = { id: 'rg-2-correlation-1', part: 2, type: 'cr', credits: 2, skills: ['stat-correlation-r'], category: 'S', kind: 'plain',
  text: 'Find the correlation coefficient r for (1, 8), (2, 11), (3, 16), (4, 18), (5, 23). Round to the nearest hundredth.',
  solution: ['r ≈ 0.99'], calculator: true, teacherChecks: [], rubric: {}, template: 'correlation', seed: 1 };
const FOUR = { id: 'rg-3-quad-rearrange-1', part: 3, type: 'cr', credits: 4, skills: ['quad-factor-rearrange', 'quad-factor-gcf'], category: 'A', kind: 'plain', text: 'Solve 2x² − 6x = 20',
  solution: ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x − 5)(x + 2) = 0', 'x = 5 or x = −2'], calculator: false, teacherChecks: [],
  rubric: { steps: [
    { id: 'standard-form', credits: 1, needs: [['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0']] },
    { id: 'factored', credits: 2, needs: [['(x − 5)(x + 2) = 0', '(x + 2)(x − 5) = 0', '2(x − 5)(x + 2) = 0', '2(x + 2)(x − 5) = 0']] }] },
  template: 'quad-rearrange', seed: 1 };
// (the rubric of the six-credit templates: the equations written AND graphed and the point for full credit; the point
// read by the engine from the whole problem, so it counts inside a line of marks; graph-only steps of 1, 2 and 3)
const EQ_A = ['y = −2x + 10', 'y = 10 − 2x'], EQ_B = ['y = −x + 7', 'y = 7 − x'], SIX_TEXT = 'Graph y = −2x + 10 and y = −x + 7. Where do the lines cross?';
const PT = { problem: SIX_TEXT }, G_A = { problem: 'Graph y = −2x + 10.' }, G_B = { problem: 'Graph y = −x + 7.' };
const SIX = { id: 'rg-4-candles-1', part: 4, type: 'cr', credits: 6, skills: ['sys-graph-solve', 'sys-create'], category: 'A', kind: 'graph',
  text: SIX_TEXT,
  story: 'Candle A is 10 inches tall and burns down 2 inches each hour. Candle B is 7 inches tall and burns down 1 inch each hour.',
  storyEs: 'La vela A mide 10 pulgadas y baja 2 pulgadas cada hora. La vela B mide 7 pulgadas y baja 1 pulgada cada hora.',
  tasks: ['Write an equation for the height y of each candle after x hours.', 'Graph both equations on the grid.', 'State the point where the lines cross.', 'Explain what that point means for the candles.'],
  tasksEs: ['Escribe una ecuación para la altura y de cada vela después de x horas.', 'Grafica las dos ecuaciones en la cuadrícula.', 'Di en qué punto se cruzan las rectas.', 'Explica qué significa ese punto para las velas.'],
  solution: ['y = −2x + 10', 'y = −x + 7', 'through (0, 10) and (1, 8)', 'through (0, 7) and (1, 6)', '(3, 4)'], calculator: false,
  teacherChecks: [{ id: 'explanation', credits: 1 }],
  rubric: { full: [EQ_A, EQ_B, G_A, G_B, PT],
    steps: [{ id: 'equation-a', credits: 1, needs: [EQ_A] }, { id: 'equation-b', credits: 1, needs: [EQ_B] }, { id: 'graph-a', credits: 1, needs: [G_A] }, { id: 'graph-b', credits: 1, needs: [G_B] },
      { id: 'system', credits: 2, needs: [EQ_A, EQ_B] }, { id: 'graphs', credits: 2, needs: [G_A, G_B] },
      { id: 'system-point', credits: 3, needs: [EQ_A, EQ_B, PT] }, { id: 'graphs-point', credits: 3, needs: [G_A, G_B, PT] },
      { id: 'system-graphed', credits: 4, needs: [EQ_A, EQ_B, G_A, G_B] }] },
  template: 'candles', seed: 1 };
// test-only items, to reach every level where the engine can compare lines (one letter): a 6-credit long equation,
// the same with a piece the teacher checks, a 4-credit one with a teacher's piece, a story, a system
const LONG = { id: 'rg-4-long-linear-1', part: 4, type: 'cr', credits: 6, skills: ['lin-vars-both-sides'], category: 'A', kind: 'plain', text: 'Solve 3(2x − 4) + 5x = 2(x + 7) + 10',
  solution: ['6x − 12 + 5x = 2x + 14 + 10', '11x − 12 = 2x + 24', '9x − 12 = 24', '9x = 36', 'x = 4'], calculator: false, teacherChecks: [], rubric: {}, template: 'long-linear', seed: 1 };
const LONG_T = Object.assign(clone(LONG), { id: 'rg-4-long-linear-2', teacherChecks: [{ id: 'justification', credits: 1 }, { id: 'label', credits: 1 }] });
const FOUR_T = Object.assign(clone(FOUR), { id: 'rg-3-quad-rearrange-2', teacherChecks: [{ id: 'justification', credits: 1 }], rubric: {} });
const STORY = { id: 'rg-2-saving-1', part: 2, type: 'cr', credits: 2, skills: ['lin-create-equation'], category: 'A', kind: 'plain', text: '25 + 8w = 89', word: true,
  story: 'Ana has $25 saved. She adds $8 every week. Let w be the number of weeks. After how many weeks will she have $89?',
  storyEs: 'Ana tiene $25 ahorrados. Agrega $8 cada semana. Sea w el número de semanas. ¿Después de cuántas semanas tendrá $89?',
  solution: ['25 + 8w = 89', '8w = 64', 'w = 8'], calculator: false, teacherChecks: [], rubric: {}, template: 'saving', seed: 1 };
const SYS = { id: 'rg-3-system-1', part: 3, type: 'cr', credits: 4, skills: ['sys-substitution'], category: 'A', kind: 'plain', text: 'Solve the system: y = 2x and x + y = 6',
  solution: ['x + 2x = 6', '3x = 6', 'x = 2', 'y = 4', 'x = 2 and y = 4'], calculator: false, teacherChecks: [], rubric: {}, template: 'system', seed: 1 };
// (skeptic review) completing the square (the conceptual error left on a 4-credit item: the ± forgotten), the same with
// a piece the teacher checks, a story inequality whose last task is the teacher's, a calculator question that says
// "Round to ...", a system with rubric steps, and "find r and describe the strength and direction"
const SQ = { id: 'rg-3-complete-square-1', part: 3, type: 'cr', credits: 4, skills: ['quad-complete-square'], category: 'A', kind: 'plain', text: 'Solve x² + 4x − 5 = 0 by completing the square',
  solution: ['x² + 4x = 5', 'x² + 4x + 4 = 9', '(x + 2)² = 9', 'x + 2 = ±3', 'x = 1 or x = −5'], calculator: false, teacherChecks: [],
  rubric: { steps: [{ id: 'square-completed', credits: 2, needs: [['x² + 4x + 4 = 9', '(x + 2)² = 9']] }, { id: 'constant-moved', credits: 1, needs: ['x² + 4x = 5'] }] }, template: 'complete-square', seed: 1 };
const SQ_T = Object.assign(clone(SQ), { id: 'rg-3-complete-square-2', teacherChecks: [{ id: 'justification', credits: 1 }], rubric: {} });
const INEQ = { id: 'rg-3-boat-1', part: 3, type: 'cr', credits: 4, skills: ['lin-ineq-create', 'lin-interpret-solution'], category: 'A', kind: 'plain', text: '130 + 80c ≤ 810', word: true,
  story: 'A small boat can carry at most 810 pounds. Its gear weighs 130 pounds, and each crate of fish weighs 80 pounds.',
  storyEs: 'Un bote pequeño puede llevar como máximo 810 libras. Su equipo pesa 130 libras, y cada caja de pescado pesa 80 libras.',
  tasks: ['Write an inequality for the number of crates, c.', 'Solve your inequality.', 'Tell your teacher what the solution means for the whole crates the boat can carry.'],
  tasksEs: ['Escribe una desigualdad para el número de cajas, c.', 'Resuelve tu desigualdad.', 'Dile a tu maestro qué significa la solución para las cajas completas que el bote puede llevar.'],
  solution: ['130 + 80c ≤ 810', '80c ≤ 680', 'c ≤ 8.5'], calculator: false, teacherChecks: [{ id: 'explanation', credits: 1 }],
  rubric: { steps: [{ id: 'inequality-written', credits: 1, needs: [['130 + 80c ≤ 810', '80c + 130 ≤ 810']] }] }, template: 'boat', seed: 1 };
const ROUND = { id: 'rg-2-rounded-roots-9', part: 2, type: 'cr', credits: 2, skills: ['quad-formula-irrational'], category: 'A', kind: 'plain', text: 'Solve x² + 3x − 2 = 0. Round to the nearest hundredth.',
  solution: ['x ≈ 0.56 or x ≈ −3.56'], calculator: true, teacherChecks: [], rubric: {}, template: 'rounded-roots', seed: 9 };
const SYS_R = Object.assign(clone(SYS), { id: 'rg-3-system-2', rubric: { steps: [{ id: 'one-equation-one-letter', credits: 1, needs: [['x + 2x = 6', '3x = 6']] }, { id: 'one-value', credits: 2, needs: ['x = 2'] }] } });
const RPTS = '(1, 8), (2, 17), (3, 13), (4, 22), (5, 19), (6, 28)';
const RDESC = { id: 'rg-3-r-describe-9', part: 3, type: 'cr', credits: 4, skills: ['stat-correlation-r', 'stat-scatter-association'], category: 'S', kind: 'plain',
  text: 'Find the correlation coefficient r for ' + RPTS + ' and describe the strength and direction of the association. Round to the nearest hundredth.',
  solution: ['r ≈ 0.88', 'r ≈ 0.88, strong positive association'], calculator: true, teacherChecks: [],
  rubric: { steps: [{ id: 'r-found', credits: 2, needs: [['r ≈ 0.88', 'r = 0.88', 'r ≈ 0.88, positive', 'r = 0.88, positive', 'r ≈ 0.88, positive association', 'r = 0.88, positive association']] }] }, template: 'r-describe', seed: 9 };
const HAND = [MC1, MC2, TWO, CALC, FOUR, SIX, LONG, LONG_T, FOUR_T, STORY, SYS, SQ, SQ_T, INEQ, ROUND, SYS_R, RDESC];
HAND.forEach((it) => { const bad = RG.validate(it, DEPS); ok(bad.length === 0, `${it.id} keeps every rule of the format (${bad.join('; ')})`); });
ok(RG.validate(TWO).length === 0, 'validate() works without the skill map and the grid');
// broken copies are refused, each for its own reason
function broken(base, change, re, what) {
  const it = clone(base);
  change(it);
  const bad = RG.validate(it, DEPS);
  ok(bad.some((b) => re.test(b)), `refused: ${what} (${bad.join('; ') || 'nothing said'})`);
}
broken(MC1, (it) => { it.choices[1].mistake = 'sign-slip'; }, /names inequality-flip, not sign-slip/, 'a distractor the engine names another way');
broken(MC1, (it) => { it.choices[1].line = 'x < −3'; it.choices[1].text = 'x<−3'; }, /repeats|does not flag/, 'a distractor that is right');
broken(MC1, (it) => { it.choices[2].mistake = 'other'; }, /catalog id/, 'a distractor named "other"');
broken(MC1, (it) => { it.choices[0].line = '−2x > 6'; }, /not finished/, 'a right choice that is not finished work');
broken(MC1, (it) => { it.choices.pop(); }, /exactly 4/, 'three choices');
broken(MC1, (it) => { it.choices[1].mistake = null; }, /exactly one/, 'two right choices');
broken(MC1, (it) => { it.choices[2].text = 'x < 8'; }, /does not follow/, 'a choice that does not follow from its line');
broken(MC1, (it) => { it.category = 'F'; }, /category should be A/, 'the category of another skill');
broken(MC1, (it) => { it.skills = ['found-distribute']; }, /Algebra I skill/, 'a foundations skill as the main skill');
broken(MC1, (it) => { it.skills = ['no-such-skill']; }, /unknown skill/, 'an unknown skill');
broken(MC1, (it) => { it.credits = 4; }, /2 credits/, 'a 4-credit multiple-choice item');
broken(MC1, (it) => { it.kind = 'graph'; }, /kind should be plain/, 'a plain item marked for the grid');
broken(MC2, (it) => { delete it.storyEs; }, /story and storyEs/, 'a story with no Spanish');
broken(MC2, (it) => { it.story = 'Which one is wrong?'; }, /banned word/, 'a banned word in the story');
broken(MC2, (it) => { it.storyEs = '¿Cuál es tu nota?'; }, /banned word/, 'a banned word in Spanish');
broken(TWO, (it) => { it.solution = ['x = 4']; }, /at least 2 lines/, 'a one-line solution on an item that is not a calculator item');
broken(TWO, (it) => { it.solution[3] = 'x = 5'; }, /not finished work/, 'a solution the engine flags');
broken(TWO, (it) => { it.seed = 1.5; }, /seed/, 'a seed that is not a whole number');
broken(TWO, (it) => { it.id = 'two-1'; }, /rg-/, 'an id that does not start with rg-');
broken(TWO, (it) => { delete it.calculator; }, /calculator/, 'no calculator field');
broken(TWO, (it) => { it.teacherChecks = [{ id: 'neatness', credits: 1 }]; }, /teacherChecks/, 'an unknown piece for the teacher');
broken(TWO, (it) => { it.teacherChecks = [{ id: 'explanation', credits: 2 }]; }, /every credit/, 'the teacher\'s pieces taking every credit');
broken(FOUR, (it) => { it.rubric.steps[0].needs = [['x² − 3x − 11 = 0']]; }, /does not meet its needs/, 'a step the solution does not reach');
broken(FOUR, (it) => { it.rubric.steps[1].credits = 5; }, /credits from 1 to 4/, 'a step worth more than the item');
broken(FOUR, (it) => { it.rubric.steps[1].id = 'standard-form'; }, /used twice/, 'a step id used twice');
broken(FOUR, (it) => { it.rubric.types = { 'no-such': 'conceptual' }; }, /unknown mistake/, 'a type for an unknown mistake');
broken(SIX, (it) => { it.kind = 'plain'; }, /kind should be graph/, 'a grid item marked plain');
broken(SIX, (it) => { it.rubric.full = [{ problem: 'Graph y = 5x + 1.' }]; }, /rubric.full is not met/, 'full-credit needs the solution does not meet');
broken(SIX, (it) => { it.tasksEs.pop(); }, /tasks and tasksEs/, 'tasks of two lengths');
broken(SIX, (it) => { it.solution = ['(3, 4)', 'x = 3, y = 4']; }, /does not earn full credit|does not meet|not met/, 'a solution that does not show the work');
ok(RG.validate(null)[0] === '?: not an item' && RG.validate({ id: 'rg-x', text: 'gibberish ???' }, DEPS).some((b) => /cannot read/.test(b)), 'validate() says so when it is not an item or the engine cannot read it');
// the real pool, once the items agent has written it
const poolPath = path.join(__dirname, '..', 'data', 'regents-items.json');
let POOL = [];
if (fs.existsSync(poolPath)) {
  POOL = JSON.parse(fs.readFileSync(poolPath, 'utf8')).items || [];
  const seen = {};
  POOL.forEach((it) => {
    const bad = RG.validate(it, DEPS);
    ok(bad.length === 0, `data/regents-items.json ${it && it.id}: ${bad.join('; ')}`);
    ok(!seen[it.id], `data/regents-items.json: ${it.id} is there once`);
    seen[it.id] = true;
  });
}

// ------------------------------------------------------------------ 4. credit() at every level
// cr(item, lines) -> credit()'s result, with the engine's own check of the lines; the check result is frozen first, so
// credit() changing it would throw
function cr(item, lines, opts) {
  const res = S.check(item.text, lines, RG.checkOpts(item));
  freeze(res.lines); freeze(lines); freeze(item);
  return RG.credit(item, res, lines, opts);
}
function level(item, lines, earned, key, what, more) {
  let c = null;
  try { c = cr(item, lines); } catch (e) { ok(false, `${what}: threw ${e.message}`); return null; }
  ok(c.earned === earned && c.key === key && c.credits === item.credits, `${item.credits}-credit, ${what}: ${earned} (${key}) [got ${c.earned} of ${c.of}, ${c.key}, line ${c.line}, ${c.errors.map((e) => e.mistake + ':' + e.type).join(' ')}]`);
  if (more) ok(more(c), `${item.credits}-credit, ${what}: the details (${JSON.stringify({ line: c.line, lines: c.lines, decide: c.decide, step: c.step, teacher: c.teacher, errors: c.errors })})`);
  return c;
}
const types = (c) => c.errors.map((e) => e.type).join(',');
function msg0(item, lines, when) { const m = RG.message(cr(item, lines), when ? { when } : undefined); return m ? m.key + ' ' + JSON.stringify(m.params) : null; }
// --- 2 credits (Rating Guide, June 2026, Part II rubrics: questions 25 to 30)
level(TWO, TWO.solution, 2, 'full', 'correct work and a correct answer', (c) => c.of === 2 && c.line === null && c.decide === null && c.finished && c.teacher.credits === 0);
level(TWO, ['5x − 3x − 12 = 20', '2x − 12 = 20', '2x = 32', 'x = 16'], 1, 'slip', 'one computational slip, the rest following', (c) => c.line === 1 && types(c) === 'computational' && c.errors[0].mistake === 'distribute-negative');
// Simplify review K14 (C13): a side line after the slip (a true like-terms line, or a true number line) is skipped, as the
// sheet does: it never counts as one more slip
level(TWO, ['5x − 3x − 12 = 20', '2x − 12 = 20', '20 + 12 = 32', '2x = 32', 'x = 16'], 1, 'slip', 'one slip, with a side line after it', (c) => c.line === 1 && c.errors.length === 1);
level(TWO, ['5x − 3x + 12 = 20', '2x + 12 = 20', '2x = 8', 'x = 5'], 1, 'slip', 'a slip on the last line', (c) => c.line === 4);
level(TWO, ['5x − 3x − 12 = 20', '2x − 12 = 20', '2x = 8', 'x = 4'], 0, 'slip', 'two slips (the second one lands on the right answer: no credit for that)', (c) => c.lines.join() === '1,3' && c.errors.length === 2);
level(TWO, ['5x − 3x + 12 = 20', '5x + 12 = 20', '5x = 8', 'x = 8/5'], 1, 'idea', 'one conceptual error', (c) => types(c) === 'conceptual' && c.line === 2);
level(TWO, ['x = 4'], 1, 'answer-only', 'a correct answer with no work', (c) => c.line === null && c.finished);
// (skeptic review) a line that only copies the question as shown, or repeats a line, is not work shown: the exam's own
// directions for Parts II to IV say "a correct numerical answer with no work shown will receive only 1 credit"
level(TWO, ['5x − 3(x − 4) = 20', 'x = 4'], 1, 'answer-only', 'the question copied, then the right answer: the answer with no work', (c) => c.finished);
level(TWO, ['5x − 3(x − 4) = 20', 'x = 5'], 0, 'none', 'the question copied, then an answer that is not right: nothing', (c) => c.line === 2 && c.decide === null);
level(TWO, ['20 = 5x − 3(x − 4)', 'x = 4'], 1, 'answer-only', 'the question copied with its sides the other way round');
level(TWO, ['x = 4', 'x = 4'], 1, 'answer-only', 'the answer written twice');
level(TWO, ['5x − 3(x − 4) = 20', '5x − 3x + 12 = 20', 'x = 4'], 2, 'full', 'the question copied, then a real step and the answer: work shown');
level(FOUR, ['2x² − 6x = 20', 'x = 5 or x = −2'], 1, 'answer-only', 'the question copied on a 4-credit item: 1 of 4, not all 4');
level(FOUR, ['2x² − 6x = 20', 'x = 5 or x = 2'], 0, 'none', 'the question copied on a 4-credit item, then answers that are not right: 0, not 3');
level(SYS, ['y = 2x', 'x + y = 6', 'x = 2 and y = 4'], 1, 'answer-only', 'both equations of a system copied, then the answer');
level(SYS, ['y = 2x and x + y = 6', 'x = 2 and y = 4'], 1, 'answer-only', 'the system copied on one line, then the answer');
ok(/^rg-msg-answer-only /.test(msg0(TWO, ['5x − 3(x − 4) = 20', 'x = 4'])) && /^rg-msg-fix-go /.test(msg0(TWO, ['5x − 3(x − 4) = 20', 'x = 5'])), 'the sentences: "an answer with no work earns 1 of 2 credits", and the line to fix (never "1 of 2" for a copied question and an answer that is not right)');
level(TWO, ['5x − 3x − 12 = 20', '2x − 12 = 20'], 0, 'none', 'a slip not carried to an answer', (c) => c.line === 1 && !c.finished);
level(TWO, ['x = 5'], 0, 'none', 'an answer that is not right, with no work', (c) => c.line === 1);
level(TWO, ['5x − 3x + 12 = 20', '2x + 12 = 20'], 0, 'none', 'correct so far, not finished', (c) => c.line === null);
level(TWO, [], 0, 'none', 'nothing written');
level(TWO, ['', '  '], 0, 'none', 'blank lines only');
level(TWO, ['5x − 3x + 12 = 20', '2x + 12 = = 20'], 0, 'unreadable', 'a line the engine cannot read', (c) => c.line === 2);
// --- a calculator item: the answer line alone earns full credit (Reviewer 4.C)
level(CALC, ['r ≈ 0.99'], 2, 'full', 'a calculator item, the answer line alone', (c) => c.calculator === true);
level(CALC, ['r ≈ 0.9'], 1, 'slip', 'a calculator item, one rounding error', (c) => types(c) === 'rounding' && c.line === 1);
level(CALC, ['r ≈ −0.99'], 0, 'teacher', 'a calculator item, a slip the engine cannot follow', (c) => c.decide === 'teacher');
ok(cr(Object.assign(clone(CALC), { calculator: false }), ['r ≈ 0.99']).key === 'answer-only', 'the same answer line on an item that is not a calculator item is "the answer with no work"');
// (skeptic review) "Round to the nearest hundredth": a right answer that was never rounded is one rounding error
level(ROUND, ROUND.solution, 2, 'full', 'rounded roots, the rounded answer line alone');
level(ROUND, ['x = (−3 ± √17)/2'], 1, 'slip', 'rounded roots, the exact roots left unrounded: one rounding error', (c) => types(c) === 'rounding' && c.errors[0].mistake === 'rounding-precision' && c.line === 1 && c.round === true && c.decide === null);
level(ROUND, ['x ≈ 0.5616 or x ≈ −3.5616'], 1, 'slip', 'rounded roots, more places than asked', (c) => types(c) === 'rounding');
level(ROUND, ['x ≈ 0.6 or x ≈ −3.6'], 1, 'slip', 'rounded roots, rounded to the tenths place (the engine flags it)', (c) => types(c) === 'rounding' && !c.round);
level(ROUND, ['x = (−3 ± √17)/2', 'x ≈ 0.56 or x ≈ −3.56'], 2, 'full', 'rounded roots, the exact line and then the rounded line');
ok(msg0(ROUND, ['x = (−3 ± √17)/2']) === 'rg-msg-round {"earned":1,"of":2,"n":1,"all":2}' && /^rg-after-likely /.test(msg0(ROUND, ['x = (−3 ± √17)/2'], 'after')), 'an unrounded answer: "... 1 of 2 credits. Round your answer the way the question asks ..." (nothing to fix on the line)');
ok((cr(ROUND, ['x = (−3 ± √17)/2'], { config: { credit: { roundMistake: 'arithmetic' } } }).errors[0] || {}).mistake === 'arithmetic', 'the mistake recorded for an unrounded answer comes from the config');
ok(cr(Object.assign(clone(ROUND), { calculator: false }), ['x = (−3 ± √17)/2']).key === 'answer-only', 'the unrounded answer alone on an item that is not a calculator item stays "the answer with no work"');
// (Step A1) the engine no longer finishes a rounded question on a right answer that is not written to the place: its
// state is 'incomplete' with 'fin-round' and the result carries `unrounded`. For a rater the response is still complete
// with one rounding error, so credit() gives what it gave while the engine called it complete: one credit off, the
// config's rounding mistake, the "Round your answer ..." sentence.
{
  const SC = require('../src/steps-config.js');
  const eng = (item, lines) => S.check(item.text, lines, item.word ? { word: true } : undefined);
  const ROUND4 = { id: 'rg-3-rounded-linear-9', part: 3, type: 'cr', credits: 4, skills: ['num-accuracy'], category: 'N', kind: 'plain', text: 'Solve 2.4x + 1.5 = 9.5. Round to the nearest hundredth.',
    solution: ['2.4x = 8', 'x = 10/3', 'x ≈ 3.33'], calculator: false, teacherChecks: [], rubric: { steps: [{ id: 'term-moved', credits: 1, needs: ['2.4x = 8'] }] }, template: 'rounded-linear', seed: 9 };
  const ROUND_T = Object.assign(clone(ROUND4), { id: 'rg-3-rounded-linear-10', teacherChecks: [{ id: 'explanation', credits: 1 }] });
  [ROUND4, ROUND_T].forEach((it) => { const bad = RG.validate(it, DEPS); ok(bad.length === 0, `${it.id} keeps every rule of the format (${bad.join('; ')})`); });
  const UNROUNDED = [['x = (−3 ± √17)/2', 'the exact roots'], ['x ≈ 0.5616 or x ≈ −3.5616', 'more places than asked'], ['x ≈ 0.562 or x ≈ −3.562', 'one place too many'], ['x ≈ 0.560 or x ≈ −3.560', 'padded with a zero'], ['x ≈ 0.56 or x ≈ −3.562', 'one root rounded, one not']];
  UNROUNDED.forEach(([line, what]) => {
    const r = eng(ROUND, [line]);
    ok(r.ok && r.state === 'incomplete' && r.messageKey === 'fin-round' && r.unrounded === true && r.firstWrong < 0, `the engine on a rounded question, ${what}: not flagged, not finished, marked unrounded (${r.state}, ${r.messageKey}, ${r.unrounded})`);
    level(ROUND, [line], 1, 'slip', `rounded roots, ${what}: still one rounding error`, (c) => c.round === true && c.finished === true && c.line === 1 && types(c) === 'rounding' && c.errors.length === 1 && c.errors[0].mistake === R.credit.roundMistake && c.decide === null);
    ok(msg0(ROUND, [line]) === 'rg-msg-round {"earned":1,"of":2,"n":1,"all":2}', `rounded roots, ${what}: the "Round your answer the way the question asks" sentence`);
  });
  ok(eng(ROUND, ROUND.solution).state === 'complete' && eng(ROUND, ROUND.solution).unrounded === undefined, 'the rounded answer is finished work and carries no mark');
  // 4 credits, the work shown: 3 of 4 with the answer left unrounded, in each way it can be left
  level(ROUND4, ROUND4.solution, 4, 'full', 'a rounded answer after the work');
  level(ROUND4, ['2.4x = 8', 'x = 10/3'], 3, 'slip', 'the work, then the exact answer left as it is: one rounding error', (c) => c.round === true && c.line === 2 && types(c) === 'rounding');
  level(ROUND4, ['2.4x = 8', 'x = 10/3', 'x ≈ 3.333'], 3, 'slip', 'the work, then the answer with a place too many', (c) => c.round === true && c.line === 3 && types(c) === 'rounding');
  level(ROUND4, ['2.4x = 8', 'x = 10/3', 'x ≈ 3.330'], 3, 'slip', 'the work, then the answer padded', (c) => c.round === true && c.line === 3);
  level(ROUND4, ['2.4x = 8', 'x = 10/3', 'x ≈ 3.34'], 3, 'slip', 'the work, then the answer off in the last place (the engine flags it): one rounding error too', (c) => !c.round && c.line === 3 && types(c) === 'rounding');
  level(ROUND4, ['x ≈ 3.333'], 1, 'answer-only', 'the unrounded answer alone, no work: the answer with no work, as before');
  level(ROUND4, ['2.4x = 8'], 1, 'step', 'correct work that stops early is still only its step', (c) => c.step === 'term-moved' && !c.finished);
  ok(msg0(ROUND4, ['2.4x = 8', 'x = 10/3', 'x ≈ 3.333']) === 'rg-msg-round {"earned":3,"of":4,"n":3,"all":4}', '4 credits, unrounded: "... 3 of 4 credits. Round your answer ..."');
  // a slip earlier, the next line following it, and the student's own answer left unrounded: finished work with that
  // slip, as it was counted while the engine finished an unrounded answer (the engine reads the last line as "their own
  // answer", which is now 'incomplete' with the mark)
  {
    const own = eng({ text: 'Solve x = 4.583. Round to the nearest hundredth.' }, ['x = 4.583']);
    ok(own.state === 'incomplete' && own.unrounded === true, `the student's own unrounded answer, read as its own problem: not finished, marked unrounded (${own.state}, ${own.unrounded})`);
    [['x = 4.583', 'a decimal with a place too many'], ['x = 55/12', 'the exact fraction']].forEach(([last, what]) => {
      const a = cr(ROUND4, ['2.4x = 11', last]);
      ok(a.finished && a.key === 'slip' && a.earned === 3 && a.line === 1 && a.errors.length === 1 && types(a) === 'computational', `a slip, then the student's own answer left as ${what}: finished work with that one slip, as before (${a.key} ${a.earned}, ${types(a)})`);
    });
  }
  // the teacher's piece typed under an unrounded answer: the lines above it are still scored alone
  {
    const c = cr(ROUND_T, ['2.4x = 8', 'x = 10/3', 'x ≈ 3.333', 'because 2.4 times 3.33 is about 8']);
    ok(c.after === 4 && c.round === true && c.key === 'slip' && c.earned === 2 && c.of === 3, `an explanation under the unrounded answer: the work above line 4 is scored alone, one rounding error (${c.key} ${c.earned} of ${c.of}, after ${c.after})`);
  }
  // with the engine's rule set back (rounding.strictLast: false, rounding.exactFinishes: true) the engine finishes such
  // work again and credit() reads the line itself: the same credit either way
  {
    const keep = SC.rounding, rows = UNROUNDED.map((u) => [ROUND, [u[0]]]).concat([[ROUND4, ['2.4x = 8', 'x = 10/3']], [ROUND4, ['2.4x = 8', 'x = 10/3', 'x ≈ 3.333']], [ROUND4, ['x ≈ 3.333']], [ROUND4, ['2.4x = 11', 'x = 4.583']], [ROUND4, ROUND4.solution]]);
    const now = rows.map((x) => { const c = cr(x[0], x[1]); return [c.key, c.earned, c.of, !!c.round, c.line, types(c)].join(' '); });
    let old = null, states = null;
    try {
      SC.rounding = { strictLast: false, exactFinishes: true };
      states = rows.map((x) => eng(x[0], x[1]).state);
      old = rows.map((x) => { const c = cr(x[0], x[1]); return [c.key, c.earned, c.of, !!c.round, c.line, types(c)].join(' '); });
    } finally { SC.rounding = keep; }
    ok(states.slice(0, 8).every((st) => st === 'complete') && states[8] === 'wrong' && states[9] === 'complete', `with the rule set back the engine finishes the unrounded answers again (${states.join(', ')})`);
    ok(JSON.stringify(now) === JSON.stringify(old), `the credit is the same with the engine's rounding rule as shipped and set back (${now.join(' | ')} / ${old.join(' | ')})`);
  }
  // a data list's statistic said 'fin-round' before the step, also while another asked value is missing: no mark, so
  // an r written with a place too many and no description is not read as finished work
  {
    const r = eng(RDESC, ['r ≈ 0.882']), c = cr(RDESC, ['r ≈ 0.882']);
    ok(r.state === 'incomplete' && r.messageKey === 'fin-round' && r.unrounded === undefined && !c.finished && !c.round, `a data question's "now round" with the description still missing is not finished work (${r.state}, ${r.unrounded}, ${c.key} ${c.earned})`);
  }
}
// (Step A1b) A correctly rounded answer never costs the rounding credit, whatever else its line holds. Before, any ±,
// / or ^ on the last line read as "left unrounded": "x ≈ ±2.2", the one-line "2.5 ÷ 3 ≈ 0.83" and "5500(1.02)^6 ≈ 6194"
// each lost a credit. Now the engine's own word comes first (`unrounded` on the result, `rounded` on the answer line),
// and where it gives none the value the line ENDS WITH decides. A value that really is left unrounded (a fraction, a
// root, a place too many) is still one rounding error. The answer line is the last line that checks out: a check or a
// note written under it is not the answer.
{
  const SC = require('../src/steps-config.js');
  const mk = (n, text, solution, more) => Object.assign({ id: 'rg-2-rounded-' + n + '-9', part: 2, type: 'cr', credits: 2, skills: ['num-accuracy'], category: 'N', kind: 'plain', text, solution, calculator: true, teacherChecks: [], rubric: {}, template: 'rounded-' + n, seed: 9 }, more || {});
  const SQ5 = mk('square', 'Solve x² = 5. Round to the nearest tenth.', ['x ≈ ±2.2']);
  const SQ625 = mk('square-exact', 'Solve x² = 6.25. Round to the nearest tenth.', ['x = ±2.5']);
  const DIV = mk('quotient', 'Simplify 2.5 ÷ 3. Round to the nearest hundredth.', ['0.83']);
  const EXPO = mk('power', 'Evaluate 5500(1.02)^t for t = 6. Round to the nearest whole number.', ['5500(1.02)^6', '6194']);
  const LIN = mk('linear', 'Solve 3x = 11. Round to the nearest tenth.', ['x ≈ 3.7']);
  const AT = mk('at-place', 'Solve 4x = 10. Round to the nearest tenth.', ['x = 2.5']);
  const SD = mk('sd', 'Find the sample standard deviation of 5, 14, 18, 16, 9, 10. Round to the nearest tenth.', ['s ≈ 4.9'], { skills: ['stat-std-dev'], category: 'S' });
  [SQ5, SQ625, DIV, EXPO, LIN, AT, SD].forEach((it) => { const bad = RG.validate(it, DEPS); ok(bad.length === 0, `${it.id} keeps every rule of the format (${bad.join('; ')})`); });
  const full = (c) => c.round === undefined && c.errors.length === 0 && c.line === null && c.finished === true;
  const oneRounding = (n) => (c) => c.round === true && c.finished === true && c.line === n && types(c) === 'rounding' && c.errors.length === 1 && c.errors[0].mistake === R.credit.roundMistake;
  // a right answer, rounded to the place: full credit
  level(SQ5, ['x ≈ ±2.2'], 2, 'full', 'A1b: both roots written with ± and rounded to the tenth (it lost a credit)', full);
  level(SQ5, ['x = ±2.2'], 2, 'full', 'A1b: the same with = (it lost a credit)', full);
  level(SQ5, ['x ≈ 2.2 or x ≈ −2.2'], 2, 'full', 'A1b: the two roots written out (full before too)', full);
  level(SQ5, ['x^2 = 5', 'x ≈ ±2.2'], 2, 'full', 'A1b: a line with a power, then the ± answer', full);
  level(DIV, ['2.5 ÷ 3 ≈ 0.83'], 2, 'full', 'A1b: the quotient and its rounded value on one line (it lost a credit)', full);
  level(EXPO, ['5500(1.02)^6 ≈ 6194'], 2, 'full', 'A1b: a power in a correctly rounded line (it lost a credit)', full);
  level(EXPO, ['5500(1.02)^6 = 6194'], 2, 'full', 'A1b: the same with =', full);
  level(SQ625, ['x = ±2.5'], 2, 'full', 'A1b: the exact answer already at the place, written with ± (it lost a credit)', full);
  level(AT, ['x = 2.5'], 2, 'full', 'A1b: the exact answer already at the place', full);
  level(SD, ['s = √(118/5) ≈ 4.9'], 2, 'full', 'A1b: a standard deviation with its root and the rounded value on one line (it lost a credit)', full);
  level(SD, ['s ≈ 4.9'], 2, 'full', 'A1b: the standard deviation alone', full);
  ok(msg0(SQ5, ['x ≈ ±2.2']) === 'rg-msg-full {"earned":2,"of":2,"n":null,"all":2}', 'A1b: "x ≈ ±2.2" reads the full-credit sentence, never "Round your answer ..."');
  // a right answer that IS left unrounded: still exactly one rounding error
  level(LIN, ['x = 11/3'], 1, 'slip', 'A1b: a fraction that is the unrounded answer: still one rounding error', oneRounding(1));
  level(SQ5, ['x = ±√5'], 1, 'slip', 'A1b: the exact radical form: still one rounding error', oneRounding(1));
  level(ROUND, ['x = (−3 ± √17)/2'], 1, 'slip', 'A1b: the quadratic formula\'s exact roots: still one rounding error', oneRounding(1));
  level(SQ5, ['x ≈ ±2.24'], 1, 'slip', 'A1b: ± with a place too many: still one rounding error', oneRounding(1));
  level(DIV, ['2.5 ÷ 3 ≈ 0.833'], 1, 'slip', 'A1b: the one-line quotient with a place too many: still one rounding error', oneRounding(1));
  level(DIV, ['2.5 ÷ 3'], 0, 'none', 'A1b: the quotient left as it is, is not finished work (as before)');
  level(EXPO, ['5500(1.02)^6', '6193.9'], 1, 'slip', 'A1b: the power, then its value with a place too many: still one rounding error', oneRounding(2));
  level(AT, ['x = 5/2'], 1, 'slip', 'A1b: the exact answer at the place left as a fraction: one rounding error, as before', oneRounding(1));
  level(SD, ['s = √(118/5)'], 0, 'none', 'A1b: a standard deviation left as a root is not finished work for the data checker (as before)');
  // the answer line is the line that checks out last: a check or a note under it is not the answer
  level(LIN, ['x ≈ 3.7', '3(3.7) = 11.1'], 2, 'full', 'A1b: a check line under the rounded answer (the engine flagged the answer; a teacher would decide)', full);
  level(LIN, ['x ≈ 3.67', '3(3.67) = 11.01'], 1, 'slip', 'A1b: a check line under an answer with a place too many: one rounding error, on the answer line', oneRounding(1));
  level(LIN, ['x ≈ 3.67', 'the answer is rounded'], 1, 'slip', 'A1b: a note under an answer with a place too many: the rounding error is on the answer line, not on the note', oneRounding(1));
  {
    const words = cr(LIN, ['x ≈ 3.7', 'so x is about 3.7']), plain = cr(TWO, TWO.solution.concat(['so x is about 4']));
    ok(words.key === 'unreadable' && words.line === 2 && words.errors.length === 0 && plain.key === 'unreadable' && plain.line === TWO.solution.length + 1 && RG.message(words) === null && RG.message(plain) === null,
      `A1b: words the checker cannot read under the rounded answer: the same as on a question with no rounding (a line to fix; no slip on the answer) (${words.key} line ${words.line}, ${plain.key} line ${plain.line})`);
    const falseCheck = cr(LIN, ['x ≈ 3.7', '3(3.7) = 11']);
    ok(falseCheck.line === 2 && falseCheck.errors.length === 1 && falseCheck.errors[0].line === 2 && falseCheck.errors[0].type !== 'rounding', `A1b: a check that is not true under the rounded answer: that line is the slip, not the answer (${falseCheck.key}, line ${falseCheck.line}, ${types(falseCheck)})`);
  }
  // with the engine's rule set back (it finishes unrounded work again and marks no result) notRounded() reads the
  // line by itself: the same credit either way, for the rounded shapes and the unrounded ones
  {
    const eng = (item, lines) => S.check(item.text, lines, item.word ? { word: true } : undefined);
    const rows = [[SQ5, ['x ≈ ±2.2']], [SQ5, ['x = ±2.2']], [SQ5, ['x ≈ 2.2 or x ≈ −2.2']], [SQ5, ['x^2 = 5', 'x ≈ ±2.2']], [DIV, ['2.5 ÷ 3 ≈ 0.83']], [EXPO, ['5500(1.02)^6 ≈ 6194']], [SQ625, ['x = ±2.5']], [AT, ['x = 2.5']], [SD, ['s = √(118/5) ≈ 4.9']],
      [LIN, ['x = 11/3']], [SQ5, ['x = ±√5']], [ROUND, ['x = (−3 ± √17)/2']], [SQ5, ['x ≈ ±2.24']], [DIV, ['2.5 ÷ 3 ≈ 0.833']], [EXPO, ['5500(1.02)^6', '6193.9']], [AT, ['x = 5/2']], [LIN, ['x ≈ 3.7', '3(3.7) = 11.1']], [LIN, ['x ≈ 3.67', '3(3.67) = 11.01']]];
    const read = (x) => { const c = cr(x[0], x[1]); return [c.key, c.earned, c.of, !!c.round, c.line, types(c)].join(' '); };
    const now = rows.map(read), keep = SC.rounding;
    let old = null, marks = null;
    try {
      SC.rounding = { strictLast: false, exactFinishes: true };
      marks = rows.map((x) => { const r = eng(x[0], x[1]); return r.state + (r.unrounded ? '!' : ''); });
      old = rows.map(read);
    } finally { SC.rounding = keep; }
    ok(marks.every((m) => m === 'complete'), `A1b: with the rule set back the engine finishes every one of these and marks none unrounded (${marks.join(', ')})`);
    ok(JSON.stringify(now) === JSON.stringify(old), `A1b: the credit is the same with the engine's rounding rule as shipped and set back (${now.join(' | ')} / ${(old || []).join(' | ')})`);
    ok(now.slice(0, 9).every((x) => /^full 2 2 false/.test(x)) && now.slice(9, 16).every((x) => /^slip 1 2 true/.test(x)), `A1b: nine rounded answers in full, seven unrounded ones with one rounding error (${now.join(' | ')})`);
  }
}
// (skeptic review) "find r and describe the strength and direction": the app checks every credit, and the strength is needed
level(RDESC, ['r ≈ 0.88, strong positive association'], 4, 'full', 'r, the strength and the direction: all 4 (nothing left for the teacher)', (c) => c.of === 4 && c.teacher.credits === 0);
level(RDESC, ['r ≈ 0.88, positive'], 2, 'step', 'r and the direction, no strength: the r-found step (it was full credit)', (c) => c.step === 'r-found' && !c.finished);
level(RDESC, ['r ≈ 0.88'], 2, 'step', 'r alone', (c) => c.step === 'r-found');
level(RDESC, ['r ≈ 0.88', 'r ≈ 0.88, weak positive association'], 2, 'step', 'r, then a strength that is not right: the step reached before it', (c) => c.line === 2 && c.decide === null);
level(RDESC, ['r ≈ 0.88, weak positive association'], 0, 'teacher', 'a strength that is not right on the only line: a teacher would decide', (c) => c.decide === 'teacher');
ok(RG.teacherLine(cr(RDESC, RDESC.solution)) === null, 'no "your teacher checks this" on the r question');
// --- a story: the equation, then the work
level(STORY, STORY.solution, 2, 'full', 'a story, the equation and the work');
level(STORY, ['w = 8'], 1, 'answer-only', 'a story, the answer with no equation');
level(STORY, ['8 + 25w = 89', '25w = 81', 'w = 81/25'], 1, 'idea', 'a story, an equation that does not match, used correctly', (c) => c.errors[0].mistake === 'rate-start-swap');
ok(cr(Object.assign(clone(STORY), { rubric: { types: { 'rate-start-swap': 'computational' } } }), ['8 + 25w = 89', '25w = 81', 'w = 81/25']).key === 'slip', 'the item\'s rubric can count that equation as one computational error (Rating Guide, question 35, level 5)');
// --- 4 credits (Rating Guide, June 2026, Part III rubrics: questions 31 to 34)
level(FOUR, FOUR.solution, 4, 'full', 'correct work and a correct answer');
level(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = −5 or x = 2'], 3, 'slip', 'one computational or factoring slip, the rest following', (c) => c.line === 3 && c.errors[0].mistake === 'factoring');
level(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = 5 or x = −2'], 2, 'slip', 'two slips', (c) => c.lines.join() === '3,4');
level(FOUR, ['2x² − 6x + 20 = 0', 'x² − 3x + 5 = 0', '(x − 5)(x + 2) = 0', 'x = 5 or x = 2'], 2, 'slip', 'three slips: at most 2 credits off', (c) => c.errors.length === 3 && types(c) === 'computational,computational,computational');
// (skeptic review) Rating Guide June 2026, question 32, level 3: "appropriate work is shown to find either" solution
level(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x − 5)(x + 2) = 0', 'x = 5'], 3, 'slip', 'one of the two solutions found (Rating Guide June 2026, question 32, level 3)', (c) => c.errors[0].mistake === 'lost-solution' && types(c) === 'computational' && c.line === 4);
level(SQ, SQ.solution, 4, 'full', 'completing the square, correct work');
level(SQ, ['x² + 4x = 5', 'x² + 4x + 4 = 9', '(x + 2)² = 9', 'x + 2 = 3', 'x = 1'], 2, 'idea', 'one conceptual error (the ± forgotten)', (c) => c.errors[0].mistake === 'forgot-plus-minus' && types(c) === 'conceptual' && c.line === 4);
level(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x − 5)(x + 2) = 0'], 2, 'step', 'correct to the factored line, no further', (c) => c.step === 'factored' && c.line === null);
level(FOUR, ['0 = 2x² − 6x − 20'], 1, 'step', 'correct to standard form (sides the other way round), no further', (c) => c.step === 'standard-form');
level(FOUR, ['x = 5 or x = −2'], 1, 'answer-only', 'the answers with no work');
level(FOUR, ['2x² − 6x − 20 = 0', 'x = −2 or x = 5'], 4, 'full', 'two correct lines are work shown');
level(FOUR, ['x = −2 or x = 5', '2x² − 6x − 20 = 0'], 1, 'step', 'the answers, then a line that is not an answer: the engine says not finished, so the step it reached');
level(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = 5 or x = 2', 'x = 5'], 2, 'slip', 'three slips, the last a solution lost: at most 2 credits off', (c) => c.errors.length === 3 && c.line === 3);
level(SQ, ['x² + 4x = 5', 'x² + 4x + 4 = 9', '(x + 2)² = 9', 'x + 2 = 3', 'x = 5'], 2, 'step', 'a conceptual error and a slip (1 by the rules): the step reached before them is worth more', (c) => c.step === 'square-completed' && c.line === 4 && types(c) === 'conceptual,computational');
level(SQ, ['x² + 4x = 5', 'x² + 4x + 4 = 5', '(x + 2)² = 5', 'x + 2 = √5', 'x = −2 + √5'], 1, 'step', 'two different conceptual errors: only the step reached before them', (c) => c.step === 'constant-moved' && c.line === 2 && types(c) === 'conceptual,conceptual');
level(FOUR, ['2x² − 6x + 20 = 0', 'x² − 3x + 10 = 0'], 0, 'none', 'a slip on line 1 and nothing finished');
level(FOUR, ['x = 7'], 0, 'none', 'nothing right');
// --- the teacher's pieces are counted apart: never earned, never lost
level(FOUR_T, FOUR_T.solution, 3, 'full', 'full credit with 1 credit the teacher checks', (c) => c.of === 3 && c.teacher.credits === 1 && c.teacher.checks[0].id === 'justification');
level(FOUR_T, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = −5 or x = 2'], 2, 'slip', 'one slip with 1 credit the teacher checks', (c) => c.of === 3);
level(FOUR_T, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x − 5)(x + 2) = 0', 'x = 5'], 2, 'slip', 'one of the two solutions found, with 1 credit the teacher checks', (c) => c.of === 3);
level(SQ_T, ['x² + 4x = 5', 'x² + 4x + 4 = 9', '(x + 2)² = 9', 'x + 2 = 3', 'x = 1'], 1, 'idea', 'one conceptual error with 1 credit the teacher checks (half of 4, less the teacher\'s credit)', (c) => c.of === 3);
// (skeptic review) the piece the teacher checks, typed on the sheet after finished work, is never a slip: the lines
// above it are scored alone, and `after` names the line left to the teacher
level(SQ_T, SQ.solution.concat(['both values check in the first equation']), 3, 'full', 'finished work, then the justification in words (a line the engine cannot read)', (c) => c.after === 6 && c.line === null && c.finished && c.teacher.credits === 1);
level(INEQ, INEQ.solution, 3, 'full', 'the story inequality, correct work', (c) => c.of === 3 && c.after === undefined);
level(INEQ, INEQ.solution.concat(['c ≤ 8']), 3, 'full', 'the story inequality, then what it means for whole crates (c ≤ 8)', (c) => c.after === 4 && c.decide === null);
level(INEQ, INEQ.solution.concat(['8']), 3, 'full', 'the story inequality, then the whole number alone', (c) => c.after === 4);
level(INEQ, INEQ.solution.concat(['c = 8']), 3, 'full', 'the story inequality, then c = 8');
level(INEQ, INEQ.solution.concat(['8 crates']), 3, 'full', 'the story inequality, then "8 crates" (a line the engine cannot read)', (c) => c.after === 4);
level(INEQ, ['130 + 80c ≤ 810', '80c ≤ 680', 'c ≤ 8'], 2, 'slip', 'the same line IN the work, in place of the answer, is still a slip', (c) => c.line === 3 && c.after === undefined);
level(INEQ, ['130 + 80c ≤ 810', '8 crates'], 1, 'step', 'a unit before the work is finished: read like "8" alone (build step 1), the line to fix, the inequality keeps its step', (c) => c.line === 2 && c.after === undefined);
ok(msg0(INEQ, INEQ.solution.concat(['8 crates'])) === 'rg-msg-full-above {"earned":3,"of":3,"n":4,"all":3}' && /^rg-msg-full-above /.test(msg0(INEQ, INEQ.solution.concat(['c ≤ 8']))) && (RG.teacherLine(cr(INEQ, INEQ.solution.concat(['8']))) || {}).key === 'rg-msg-teacher-checks-one'
  && /^rg-msg-full /.test(msg0(INEQ, INEQ.solution)) && /^rg-after-full /.test(msg0(INEQ, INEQ.solution.concat(['8 crates']), 'after')),
  '"your work above line 4 would earn all 3 credits", with "your teacher checks this", when the meaning is typed on the sheet (it was "2 of 3", "a teacher would decide" or no sentence)');
level(FOUR, FOUR.solution.concat(['x = 7']), 3, 'slip', 'an item with no piece for the teacher: a line after the finished work is a slip, as before', (c) => c.line === 5 && c.after === undefined);
// --- a system: the engine cannot compare lines with two letters, so a flagged line is for a teacher, unless the
// correct lines before it reached a step of the item's rubric
level(SYS, SYS.solution, 4, 'full', 'a system, correct work');
// (skeptic review) the rubric-step credit the correct lines reached is kept when a later line has a slip
level(SYS_R, ['x + 2x = 6', '3x = 6', 'x = 2', 'y = 5'], 2, 'step', 'a system with steps, a slip on the last line: the step reached before it (it was 0, "a teacher would decide")', (c) => c.step === 'one-value' && c.line === 4 && c.decide === null && c.errors.length === 1);
level(SYS_R, ['x + 2x = 6', '3x = 6', 'x = 2'], 2, 'step', 'the same lines without the last one earn the same', (c) => c.step === 'one-value' && c.line === null);
level(SYS_R, ['x + 2x = 6', '3x = 7', 'x = 7/3', 'y = 14/3'], 1, 'step', 'a system with steps, a slip then more lines (follows is null): the step reached before the slip', (c) => c.step === 'one-equation-one-letter' && c.line === 2 && c.decide === null);
level(SYS_R, ['x + 3x = 6', 'x = 3/2'], 0, 'teacher', 'a system with steps, a slip on line 1: no step reached, a teacher would decide', (c) => c.decide === 'teacher' && c.line === 1);
ok(/^rg-msg-step-fix /.test(msg0(SYS_R, ['x + 2x = 6', '3x = 6', 'x = 2', 'y = 5'])) && /"earned":2,"of":4,"n":4/.test(msg0(SYS_R, ['x + 2x = 6', '3x = 6', 'x = 2', 'y = 5'])), '"your work before line 4 would earn 2 of 4 credits. Fix line 4 to earn more."');
level(SYS, ['x + 2x = 6', '2x = 6', 'x = 3', 'y = 6'], 0, 'teacher', 'a system, a slip then more lines: follows is null', (c) => c.decide === 'teacher' && c.line === 2);
level(SYS, ['x = 2 and y = 4'], 1, 'answer-only', 'a system, the answer with no work');
level(SYS, ['x + 2x = 6', '3x = 6', 'x = 3'], 0, 'teacher', 'a system, a slip on the last line: the engine cannot say a system\'s line is finished work', (c) => c.decide === 'teacher' && c.line === 3);
ok(S.follows('y = 2x', 'x + y = 6', S.analyzeProblem(SYS.text)) === null && S.follows('11x = 36', 'no solution', S.analyzeProblem(LONG.text)) === null && S.follows('2x = 6', 'x = 3', S.analyzeProblem(SYS.text)) === true, 'follows() is null for two letters and for "no solution", where the test says a teacher would decide');
// --- 6 credits (Rating Guide, June 2026, Part IV rubric: question 35)
level(LONG, LONG.solution, 6, 'full', 'correct work and a correct answer');
level(LONG, ['6x − 4 + 5x = 2x + 14 + 10', '11x − 4 = 2x + 24', '9x − 4 = 24', '9x = 28', 'x = 28/9'], 5, 'slip', 'one computational slip, the rest following', (c) => c.line === 1 && c.errors[0].mistake === 'distribute-partial');
level(LONG, ['6x − 4 + 5x = 2x + 14 + 10', '11x − 4 = 2x + 24', '9x − 4 = 24', '9x = 20', 'x = 20/9'], 4, 'slip', 'two slips', (c) => c.lines.join() === '1,4');
level(LONG, ['6x − 4 + 5x = 2x + 14 + 10', '11x − 4 = 2x + 24', '13x − 4 = 24', '13x = 20', 'x = 20/13'], 3, 'slip', 'three slips', (c) => c.errors.length === 3);
{
  // four slips, each a computational one: still 3 off
  const c4 = cr(LONG, ['6x − 4 + 5x = 2x + 7 + 10', '11x − 4 = 2x + 17', '13x − 4 = 17', '13x = 13', 'x = 1']);
  const c5 = cr(LONG, ['6x − 4 + 5x = 2x + 7 + 10', '11x − 5 = 2x + 17', '13x − 5 = 17', '13x = 12', 'x = 12/13']);
  ok(c4.errors.length === 3 && c4.earned === 3, `three computational slips on 6 credits: 3 (${c4.earned}, ${c4.errors.length} slips)`);
  ok(c5.errors.length >= 4 && c5.errors.every((e) => e.type === 'computational') && c5.earned === 3 && c5.key === 'slip', `four computational slips on 6 credits: still 3, the cap (${c5.earned}, ${c5.errors.length} slips, ${types(c5)})`);
}
level(LONG, ['6x − 12 + 5x = 2x + 14 + 10', '11x − 12 = 2x + 24', '9x − 12 = 24', '9x = 36', 'x = 27'], 3, 'idea', 'one conceptual error', (c) => c.errors[0].mistake === 'inverse-operation' && c.line === 5);
level(LONG, ['6x − 12 + 5x = 2x + 14 + 10', '11x − 12 = 2x + 24', '11x − 12 = 24', '11x = 12', 'x = 12/11'], 2, 'idea', 'one conceptual error and one computational slip: both count', (c) => types(c) === 'conceptual,computational');
level(LONG, ['6x − 12 + 5x = 2x + 14 + 10', '11x − 12 = 2x + 24', '11x − 12 = 24', '11x = 36', 'x = 25'], 0, 'none', 'two different conceptual errors: not enough correct work', (c) => types(c) === 'conceptual,conceptual');
level(LONG, ['x = 4'], 1, 'answer-only', 'the answer with no work');
level(LONG, ['6x − 12 + 5x = 2x + 14 + 10', '11x − 12 = 2x + 24', '11x − 12 = 24', '11x = 36', 'no solution'], 0, 'teacher', 'a line the engine cannot compare after a slip', (c) => c.decide === 'teacher' && c.line === 3);
level(LONG, ['6x − 12 + 5x = 2x + 14 + 10', '11x − 12 = 2x + 24', '9x − 12 = 24', '9x = 12'], 0, 'none', 'a slip not carried to an answer');
level(LONG, ['x = 9'], 0, 'none', 'nothing right');
level(LONG_T, LONG_T.solution, 4, 'full', 'full credit with 2 credits the teacher checks', (c) => c.of === 4 && c.teacher.credits === 2 && c.teacher.checks.map((t) => t.id).join() === 'justification,label');
level(LONG_T, ['6x − 4 + 5x = 2x + 14 + 10', '11x − 4 = 2x + 24', '9x − 4 = 24', '9x = 28', 'x = 28/9'], 3, 'slip', 'one slip with 2 credits the teacher checks');
level(LONG_T, ['6x − 12 + 5x = 2x + 14 + 10', '11x − 12 = 2x + 24', '9x − 12 = 24', '9x = 36', 'x = 27'], 1, 'idea', 'one conceptual error with 2 credits the teacher checks (half of 6, less 2)');
// --- 6 credits on the grid, with steps and a piece the teacher checks
level(SIX, SIX.solution, 5, 'full', 'the grid item: both lines graphed and the point stated', (c) => c.of === 5 && c.teacher.credits === 1);
// (skeptic review) full credit needs the equations written AND graphed (Rating Guide June 2026, question 35); the
// same marks earn the same credits on one line or on three; graphs with no equation written are steps of 1, 2 and 3
level(SIX, ['(0, 10), (1, 8), (0, 7), (1, 6)', '(3, 4)'], 3, 'step', 'the grid item: both graphs and the point, no equation written (it was all 5 credits)', (c) => c.step === 'graphs-point');
level(SIX, ['(0, 10), (1, 8), (0, 7), (1, 6), (3, 4)'], 3, 'step', 'the grid item: the same marks on ONE line earn the same (it was 1, "an answer with no work")', (c) => c.step === 'graphs-point');
level(SIX, ['(0, 10), (1, 8)', '(0, 7), (1, 6)', '(3, 4)'], 3, 'step', 'the grid item: the same marks on three lines earn the same', (c) => c.step === 'graphs-point');
level(SIX, ['y = −2x + 10', 'y = −x + 7', '(0, 10), (1, 8), (0, 7), (1, 6), (3, 4)'], 5, 'full', 'the grid item: the equations, then every mark on one line (it was 4)');
level(SIX, ['(0, 10), (1, 8), (0, 7), (1, 6)'], 2, 'step', 'the grid item: both graphs, nothing else', (c) => c.step === 'graphs');
level(SIX, ['(0, 10), (1, 8)'], 1, 'step', 'the grid item: one graph', (c) => c.step === 'graph-a');
ok(/^rg-msg-step /.test(msg0(SIX, ['(0, 10), (1, 8), (0, 7), (1, 6), (3, 4)'])), 'graphs and the point with no equation: "this much work would earn 3 of 5 credits. Keep going ..." (never "an answer with no work")');
level(SIX, ['y = −2x + 10', 'y = −x + 7', 'through (0, 10) and (1, 8)', '(0, 7), (1, 6)'], 4, 'step', 'the system written and graphed, no point', (c) => c.step === 'system-graphed');
level(SIX, ['y = −2x + 10', 'y = −x + 7', '(3, 4)'], 3, 'step', 'the system written and the point stated, no graph', (c) => c.step === 'system-point');
level(SIX, ['y = 10 − 2x', 'y = 7 − x'], 2, 'step', 'the system written (another written form)', (c) => c.step === 'system');
level(SIX, ['y = −x + 7'], 1, 'step', 'one equation written', (c) => c.step === 'equation-b');
level(SIX, ['(3, 4)'], 1, 'answer-only', 'the point with no work');
level(SIX, ['y = −2x + 10', 'y = −x + 7', 'through (0, 10) and (1, 9)', '(3, 4)'], 2, 'step', 'a graphing slip with more lines after it: the system written before it keeps its step', (c) => c.step === 'system' && c.decide === null && c.errors[0].type === 'graphing' && c.line === 3);
level(SIX, ['y = −2x + 10', 'y = −x + 7', 'through (0, 10) and (1, 8)', 'through (0, 7) and (1, 6)', '(5, 5)'], 4, 'step', 'the point misstated on the last line: the work before it keeps its 4 credits (it was 0)', (c) => c.step === 'system-graphed' && c.line === 5 && c.decide === null);
level(SIX, ['through (0, 10) and (1, 9)', '(3, 4)'], 0, 'teacher', 'a graphing slip on line 1, then more: no step reached, a teacher would decide', (c) => c.decide === 'teacher' && c.line === 1);
level(SIX, SIX.solution.concat(['both candles are 4 inches tall after 3 hours']), 5, 'full', 'the explanation typed on the sheet after the finished work: the teacher\'s piece', (c) => c.after === 6);
level(SIX, ['(9, 9)'], 0, 'teacher', 'a point that is not right, alone: the engine cannot say it is finished work', (c) => c.decide === 'teacher');
// --- never more than the item, never less than 0, whatever the lines; a result is new data each time
{
  const pools = [[TWO, ['5x − 3x + 12 = 20', '5x − 3x − 12 = 20', '2x + 12 = 20', '2x − 12 = 20', '2x = 8', '2x = 32', 'x = 4', 'x = 16', 'x = 5', '', 'no solution', '???', '5x = 8']],
    [FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x − 5)(x + 2) = 0', '(x + 5)(x − 2) = 0', 'x = 5 or x = −2', 'x = −5 or x = 2', 'x = 5', '', 'x² = 3x + 10', 'x(x − 3) = 10']],
    [SIX, ['y = −2x + 10', 'y = −x + 7', 'through (0, 10) and (1, 8)', 'through (0, 7) and (1, 6)', '(3, 4)', '(4, 3)', '(0, 10), (0, 7)', 'through (0, 10) and (1, 9)', '', 'x = 3']],
    [LONG_T, LONG.solution.concat(['11x − 12 = 24', '9x = 12', 'x = 36', 'x = 27', '', '9x − 4 = 24', 'x = 4/3'])]];
  let x = 12345, bad = 0, n = 0, threw = 0;
  const rnd = () => { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; };
  pools.forEach(([item, pool]) => {
    for (let i = 0; i < 150; i++) {
      const lines = [];
      for (let k = 0, len = 1 + Math.floor(rnd() * 5); k < len; k++) lines.push(pool[Math.floor(rnd() * pool.length)]);
      let c = null;
      try { c = cr(item, lines); } catch (e) { threw++; continue; }
      n++;
      const of = item.credits - (item.teacherChecks || []).reduce((a, t) => a + t.credits, 0);
      if (!(Number.isInteger(c.earned) && c.earned >= 0 && c.earned <= of && c.of === of && typeof c.key === 'string' && (c.decide === null || (c.decide === 'teacher' && c.earned === 0)) && (c.key !== 'full' || c.earned === of))) bad++;
    }
  });
  ok(threw === 0 && bad === 0 && n === 600, `600 random sheets: credit() never throws, earned stays between 0 and the item's credits, "a teacher would decide" earns 0 (${n} run, ${bad} bad, ${threw} threw)`);
}
ok(RG.credit(TWO, null, []).earned === 0 && RG.credit(null, null, null).earned === 0 && RG.credit(MC1, S.check(MC1.text, ['x < −3']), ['x < −3']).key === 'none', 'credit() with no result, no item or a multiple-choice item: 0, never a throw');
ok(RG.credit(TWO, { ok: false }, ['x = 4']).earned === 0, 'credit() when the engine could not read the problem: 0');
// config overrides
ok(cr(TWO, ['x = 4'], { config: { credit: { answerOnly: 0 } } }).earned === 0 && cr(FOUR, ['2x² − 6x + 20 = 0', 'x² − 3x + 5 = 0', '(x − 5)(x + 2) = 0', 'x = 5 or x = 2'], { config: { credit: { cap: { 4: 3 } } } }).earned === 1, 'the answer-only credit and the cap come from the config');
ok(cr(TWO, TWO.solution.slice(2), { config: { credit: { workLines: 3 } } }).key === 'answer-only' && cr(Object.assign(clone(TWO), { rubric: { work: 1 } }), ['x = 4']).key === 'full', 'the lines that count as work: the config, or the item\'s rubric');

// ------------------------------------------------------------------ 5. the message for each case
function msg(item, lines, when) { const m = RG.message(cr(item, lines), when ? { when } : undefined); return m ? m.key + ' ' + JSON.stringify(m.params) : null; }
ok(msg(TWO, TWO.solution) === 'rg-msg-full {"earned":2,"of":2,"n":null,"all":2}', `full credit (${msg(TWO, TWO.solution)})`);
ok(msg(TWO, ['5x − 3x − 12 = 20', '2x − 12 = 20', '2x = 32', 'x = 16']) === 'rg-msg-fix-both {"earned":1,"of":2,"n":1,"all":2}', '"On the Regents, this would earn 1 of 2 credits. Fix line 1 to earn both."');
ok(msg(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = −5 or x = 2']) === 'rg-msg-fix-all {"earned":3,"of":4,"n":3,"all":4}', '"... 3 of 4 credits. Fix line 3 to earn all 4."');
ok(msg(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = −5 or x = 2'], 'after') === 'rg-after-one {"earned":3,"of":4,"n":3,"all":4}', '"This would likely earn 3 of 4 credits: line 3 has one slip." (looking back)');
ok(/^rg-msg-fix-first /.test(msg(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = 5 or x = −2'])), 'two slips: the first line to fix');
ok(/^rg-msg-fix-go /.test(msg(TWO, ['5x − 3x − 12 = 20', '2x − 12 = 20'])) && /^rg-msg-fix-go /.test(msg(TWO, ['x = 5'])), 'a flagged line that earns nothing yet: never "0 of 2", just the line to fix');
ok(/^rg-msg-answer-only /.test(msg(TWO, ['x = 4'])), 'the answer with no work');
ok(/^rg-msg-step /.test(msg(FOUR, ['0 = 2x² − 6x − 20'])) && /^rg-msg-none /.test(msg(TWO, ['2x + 12 = 20'])), 'correct so far: what it would earn, or "keep going"');
ok(/^rg-msg-step-fix /.test(msg(SQ, ['x² + 4x = 5', 'x² + 4x + 4 = 9', '(x + 2)² = 9', 'x + 2 = 3', 'x = 5'])), 'a step reached, then a flagged line');
ok(/^rg-msg-teacher /.test(msg(SYS, ['x + 2x = 6', '2x = 6', 'x = 3', 'y = 6'])) && /^rg-after-teacher /.test(msg(SYS, ['x + 2x = 6', '2x = 6', 'x = 3', 'y = 6'], 'after')), 'the teacher-would-decide line');
// review finding 4c-10: a flagged line with nothing written after it never speaks of "the rest"
{
  const R1 = require(poolPath).items.find((x) => x.id === 'rg-2-w2-correlation-1'), l1 = [R1.solution[0].replace('−', '')];
  const m1 = RG.message(cr(R1, l1));
  ok(m1 && m1.key === 'rg-msg-teacher-alone' && m1.params.n === 1 && /^rg-after-teacher /.test(msg(R1, l1, 'after')), `one flagged line and nothing after it: "a teacher would decide the credit", not "for the rest" (${m1 && m1.key})`);
  const STR = require('../src/strings.js');
  ok(STR.en['rg-msg-teacher-alone'] && !/rest/.test(STR.en['rg-msg-teacher-alone']) && STR.es['rg-msg-teacher-alone'] && !/resto/.test(STR.es['rg-msg-teacher-alone']), 'the lone-line sentence in English and Spanish');
}
ok(msg(TWO, ['5x − 3x + 12 = 20', '2x + 12 = = 20']) === null, 'an unreadable line: no credit sentence (the page says how to fix the line)');
ok(/^rg-after-full /.test(msg(TWO, TWO.solution, 'after')) && /^rg-after-likely /.test(msg(TWO, ['x = 4'], 'after')), 'looking back: full, or what it would likely earn');
{
  const t1 = RG.teacherLine(cr(SIX, SIX.solution)), t2 = RG.teacherLine(cr(LONG_T, LONG_T.solution));
  ok(t1 && t1.key === 'rg-msg-teacher-checks-one' && t1.params.n === 1 && t1.ids.join() === 'explanation', '"your teacher checks this": one credit, the explanation');
  ok(t2 && t2.key === 'rg-msg-teacher-checks' && t2.params.n === 2 && t2.ids.join() === 'justification,label', '"your teacher checks this": two credits');
  ok(RG.teacherLine(cr(TWO, TWO.solution)) === null && RG.teacherLine(null) === null, 'no line when the app checks every credit');
}
ok(RG.message(null) === null, 'message(null) is null');
ok(RG.message(cr(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = −5 or x = 2']), { config: { messages: { bothAt: 4 } } }).key === 'rg-msg-fix-both', '"both" follows the config');

// ------------------------------------------------------------------ 6. multiple choice
{
  const right = RG.mc(MC1, 0, true), later = RG.mc(MC1, 0, false), miss = RG.mc(MC1, 1, true), miss2 = RG.mc(MC1, 2, false);
  ok(right.ok && right.right && right.counts && right.credits === 2 && right.mistake === null && JSON.stringify(right.progress) === '{"guess":{"firstTry":true}}', 'a right first pick: 2 credits, counts as a guessable problem right on the first check');
  ok(later.right && !later.counts && later.credits === 0 && JSON.stringify(later.progress) === '{"guess":{"firstTry":false}}', 'right on a later pick: kind, but no credits and it counts toward nothing');
  ok(!miss.right && miss.mistake === 'inequality-flip' && !miss.counts && miss.credits === 0 && miss.progress === null, 'a pick that is not right names the mistake that leads to it');
  ok(miss2.mistake === 'move-term-sign' && D.mistakeById(miss2.mistake).question.length > 10, 'the page can show that mistake\'s question');
  ok(!RG.mc(MC1, 7, true).ok && !RG.mc(TWO, 0, true).ok && !RG.mc(null, 0, true).ok, 'no such choice, or not a multiple-choice item: ok false, never a throw');
  // the engine agrees with every choice (the format's rule, here on the hand items)
  [MC1, MC2].forEach((it) => it.choices.forEach((c, i) => {
    const r = S.check(it.text, [c.line]);
    if (c.mistake === null) ok(r.state === 'complete', `${it.id} choice ${i + 1}: the engine finishes the right choice`);
    else ok(r.firstWrong === 0 && D.pickMistake(r) === c.mistake, `${it.id} choice ${i + 1}: the engine flags the line and names ${c.mistake}`);
  }));
  // the shuffle: a permutation, the same for the same seed, different across seeds, and it never moves the item
  const before = JSON.stringify(MC1), orders = {};
  for (let s = 1; s <= 200; s++) {
    const o = RG.choiceOrder(MC1, s);
    ok(o.length === 4 && o.slice().sort().join() === '0,1,2,3', `choiceOrder seed ${s}: a permutation`);
    orders[o.join('')] = (orders[o.join('')] || 0) + 1;
  }
  ok(JSON.stringify(RG.choiceOrder(MC1, 5)) === JSON.stringify(RG.choiceOrder(MC1, 5)) && Object.keys(orders).length >= 18, `the same seed gives the same order; 200 seeds give ${Object.keys(orders).length} of the 24 orders`);
  const firsts = [0, 0, 0, 0];
  for (let s = 1; s <= 2000; s++) firsts[RG.choiceOrder(MC1, s)[0]]++;
  ok(firsts.every((n) => n > 400 && n < 600), `each choice is first about a quarter of the time (${firsts.join(', ')})`);
  ok(JSON.stringify(MC1) === before && RG.choiceOrder(null, 1).length === 0, 'the item is not changed; no item, no order');
}

// ------------------------------------------------------------------ 7. the practice set
// a stand-in pool: for every category several skills, each with items of each kind (six-credit items in A and F
// only, all on the grid; some two- and four-credit grid items in A and F)
const catOf = (id) => GM.category(byId[id]);
const counts = (s) => s.unit !== 'foundations' && !/\[enrichment\]\s*$/.test(s.name) && !!GM.category(s);
const bySkillCat = { N: [], A: [], F: [], S: [] };
skills.filter(counts).forEach((s) => bySkillCat[GM.category(s)].push(s.id));
function fakePool(perCat) {
  const items = [];
  Object.keys(bySkillCat).forEach((cat) => bySkillCat[cat].slice(0, perCat).forEach((skill, si) => {
    for (let k = 1; k <= 3; k++) items.push({ id: `rg-1-${skill}-${k}`, part: 1, type: 'mc', credits: 2, skills: [skill], category: cat, kind: 'plain' });
    for (let k = 1; k <= 2; k++) items.push({ id: `rg-2-${skill}-${k}`, part: 2, type: 'cr', credits: 2, skills: [skill], category: cat, kind: (cat === 'A' || cat === 'F') && k === 2 && si % 2 === 0 ? 'graph' : 'plain' });
    for (let k = 1; k <= 2; k++) items.push({ id: `rg-3-${skill}-${k}`, part: 3, type: 'cr', credits: 4, skills: [skill], category: cat, kind: (cat === 'A' || cat === 'F') && k === 2 && si % 2 === 1 ? 'graph' : 'plain' });
    if ((cat === 'A' || cat === 'F') && si < 3) items.push({ id: `rg-4-${skill}-1`, part: 4, type: 'cr', credits: 6, skills: [skill], category: cat, kind: 'graph' });
  }));
  return items;
}
const BIG = fakePool(6);
{
  const before = JSON.stringify(BIG), catCount = { N: 0, A: 0, F: 0, S: 0 };
  let slotsAll = 0, wrongMix = 0, noGrid = 0, repeats = 0, badSix = 0, badOrder = 0, badCat = 0, sixSets = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const n = ((seed - 1) % 6) + 1, st = RG.set({ items: BIG, seed, setNumber: n, mixAll: true });
    const kinds = st.slots.map((s) => s.kind), third = n % 3 === 0;
    const mcN = kinds.filter((k) => k === 'mc').length, twoN = kinds.filter((k) => k === 'two').length, fourN = kinds.filter((k) => k === 'four').length, sixN = kinds.filter((k) => k === 'six').length;
    if (!(st.count === 9 && st.items.length === 9 && mcN === 6 && twoN === 2 && fourN + sixN === 1 && !st.short)) wrongMix++;
    if (third !== (sixN === 1) || st.six !== third) badSix++;
    if (third) sixSets++;
    if (st.grid < 1 || !st.items.some((it) => it.kind === 'graph')) noGrid++;
    if (new Set(st.items.map((it) => it.id)).size !== st.items.length) repeats++;
    if (kinds.join() !== ['mc', 'mc', 'mc', 'mc', 'mc', 'mc', 'two', 'two', third ? 'six' : 'four'].join()) badOrder++;
    if (st.credits !== (third ? 22 : 20)) wrongMix++;
    st.slots.forEach((s, i) => {
      const it = st.items[i];
      if (s.id !== it.id || s.category !== it.category || s.skill !== it.skills[0] || catOf(s.skill) !== s.category || s.grid !== (it.kind === 'graph') || s.credits !== it.credits) badCat++;
      catCount[s.category]++; slotsAll++;
    });
  }
  ok(wrongMix === 0, `500 sets: 9 items each, 6 multiple choice, 2 two-credit, 1 four- or six-credit, 20 or 22 credits (${wrongMix} off)`);
  ok(badSix === 0 && sixSets > 150, `the six-credit item replaces the four-credit one on every third set and only then (${badSix} off, ${sixSets} third sets)`);
  ok(noGrid === 0, `every set has at least one grid item (${noGrid} without)`);
  ok(repeats === 0, `never a repeat inside a set (${repeats})`);
  ok(badOrder === 0, 'the order is the exam\'s: multiple choice, then 2 credits, then 4 or 6');
  ok(badCat === 0, 'every slot says its item\'s id, kind, category, skill and whether it is on the grid');
  const mid = Object.fromEntries(Object.entries(CFG.game.regents.categories).map(([k, r]) => [k, (r[0] + r[1]) / 2])), midSum = Object.values(mid).reduce((a, b) => a + b, 0);
  const report = Object.keys(mid).map((k) => `${k} ${(catCount[k] / slotsAll * 100).toFixed(1)}% (midpoint ${(mid[k] / midSum * 100).toFixed(1)}%)`).join(', ');
  Object.keys(mid).forEach((k) => ok(Math.abs(catCount[k] / slotsAll * 100 - mid[k] / midSum * 100) < 3, `category ${k} is within 3 points of its game.regents midpoint over 500 sets: ${report}`));
  ok(JSON.stringify(BIG) === before, 'set() does not change the pool');
  // the same seed, the same set; other seeds, other sets
  const a = RG.set({ items: BIG, seed: 77, setNumber: 2, mixAll: true }), b = RG.set({ items: BIG, seed: 77, setNumber: 2, mixAll: true });
  const differs = new Set();
  for (let seed = 1; seed <= 40; seed++) differs.add(RG.set({ items: BIG, seed, setNumber: 1, mixAll: true }).items.map((it) => it.id).join());
  ok(JSON.stringify(a.slots) === JSON.stringify(b.slots) && differs.size >= 38, `the same seed gives the same set; 40 seeds give ${differs.size} different sets`);
  ok(RG.set({ items: BIG, seed: 77, setNumber: 2, mixAll: true }).items.map((i) => i.id).join() !== RG.set({ items: BIG, seed: 77, setNumber: 4, mixAll: true }).items.map((i) => i.id).join(), 'the next set of the same visit is another set');
  // a skill comes up once in a set while other skills are left
  // (a pool with no grid item, so no slot is swapped for one: the swap may reuse a skill)
  let dup = 0;
  // 12 skills a category (7 for Number, all it has), so no category runs out of skills in a set of 9
  const plainPool = fakePool(12).map((it) => Object.assign({}, it, { kind: 'plain' }));
  for (let seed = 1; seed <= 100; seed++) { const st = RG.set({ items: plainPool, seed, mixAll: true }); if (st.count !== 9 || new Set(st.slots.map((s) => s.skill)).size !== st.count) dup++; }
  ok(dup === 0, `with a wide pool every item of a set is on another skill (${dup} sets with a skill twice)`);
}
// (skeptic review) the "at least one grid question" swap, on the real pool: it must not take over the four-credit slot
// (it did in about four sets of five, always with the same nine questions of three skills) nor one skill
if (POOL.length) {
  const bySkill = {}, byItem = {}, gridSkill = {};
  let n = 0, fourGrid = 0, noGrid = 0, off = 0, twoGrid = 0;
  for (let seed = 1; seed <= 250; seed++) {
    [1, 2].forEach((k) => {
      const st = RG.set({ items: POOL, seed, mixAll: true, setNumber: k }), four = st.slots.filter((x) => x.kind === 'four')[0];
      n++;
      if (st.slots.map((x) => x.kind).join() !== 'mc,mc,mc,mc,mc,mc,two,two,four' || new Set(st.slots.map((x) => x.id)).size !== 9) off++;
      if (st.grid < 1) noGrid++;
      if (!four) return;
      bySkill[four.skill] = (bySkill[four.skill] || 0) + 1; byItem[four.id] = (byItem[four.id] || 0) + 1;
      if (four.grid) fourGrid++;
      if (st.slots.some((x) => x.kind === 'two' && x.grid)) twoGrid++;
      st.slots.filter((x) => x.grid).forEach((x) => { gridSkill[x.skill] = (gridSkill[x.skill] || 0) + 1; });
    });
  }
  const top = (o) => Math.max.apply(null, Object.keys(o).map((k) => o[k])) / n * 100, pct = (v) => (v / n * 100).toFixed(1) + '%';
  ok(off === 0 && noGrid === 0, `500 sets from the real pool: 6 / 2 / 1 in the exam's order, no repeat, a grid question in each (${off} off, ${noGrid} with none)`);
  ok(top(bySkill) <= 25, `no skill holds the four-credit slot in more than a quarter of the sets (the most: ${top(bySkill).toFixed(1)}%; it was 52%)`);
  ok(top(byItem) <= 10, `no question holds the four-credit slot in more than one set in ten (the most: ${top(byItem).toFixed(1)}%; it was 18%)`);
  ok(fourGrid / n <= 0.6 && twoGrid / n >= 0.3, `the grid question is not always the four-credit one (four-credit on the grid in ${pct(fourGrid)} of sets, a two-credit one in ${pct(twoGrid)})`);
  ok(Object.keys(gridSkill).length >= 7 && top(gridSkill) <= 25, `${Object.keys(gridSkill).length} grid skills come up, none in more than a quarter of the sets (the most: ${top(gridSkill).toFixed(1)}%)`);
}
{
  // done and working skills only, unless "Mix in every topic"
  const status = {};
  skills.forEach((s, i) => { status[s.id] = ['done', 'working', 'open', 'locked', 'refresh', 'soon'][i % 6]; });
  const statusOf = (id) => status[id];
  let outside = 0, total = 0, mixedOutside = 0, short = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const st = RG.set({ items: BIG, seed, setNumber: seed, statusOf });
    st.items.forEach((it) => { total++; if (!['done', 'working', 'refresh'].includes(status[it.skills[0]])) outside++; });
    if (st.short) short++;
    RG.set({ items: BIG, seed, setNumber: seed, statusOf, mixAll: true }).items.forEach((it) => { if (!['done', 'working', 'refresh'].includes(status[it.skills[0]])) mixedOutside++; });
  }
  ok(outside === 0 && total > 1500, `200 sets with statuses: every item's main skill is done, ready for a refresh or being worked on (${outside} of ${total} outside)`);
  ok(mixedOutside > 300, `"Mix in every topic" draws from every skill (${mixedOutside} items on other skills)`);
  // step C2: a skill done today is one of the student's own, exactly as a done one: the same sets, question for question
  let moved = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const a = RG.set({ items: BIG, seed, setNumber: seed, statusOf }), b = RG.set({ items: BIG, seed, setNumber: seed, statusOf: (id) => (status[id] === 'done' ? 'today' : status[id]) });
    if (a.items.map((x) => x.id).join() !== b.items.map((x) => x.id).join()) moved++;
  }
  ok(moved === 0, `60 sets with the done skills "done today": the same questions (${moved} differ)`);
  // the short-set rule (Part 3 decisions): fewer than set.minItems questions from the student's own skills, and the set
  // mixes in every topic by itself and says so (autoMix); minItems 0 brings back the plain rule
  const NOMIN = { set: { minItems: 0 } };
  ok(RG.set({ items: BIG, seed: 3, statusOf: () => 'locked', config: NOMIN }).count === 0 && RG.set({ items: BIG, seed: 3, statusOf: () => 'locked', mixAll: true }).count === 9, 'nothing done yet, with no short-set rule: an empty set, or a full one with "Mix in every topic"');
  ok(RG.set({ items: BIG, seed: 3, statusOf: (id) => (id === BIG[0].skills[0] ? 'working' : 'open'), config: NOMIN }).items.every((it) => it.skills[0] === BIG[0].skills[0]), 'one skill being worked on, with no short-set rule: only its items');
  const none = RG.set({ items: BIG, seed: 3, statusOf: () => 'locked' }), wide = RG.set({ items: BIG, seed: 3, mixAll: true });
  ok(none.count === 9 && none.autoMix === true && !none.short && none.items.map((i) => i.id).join() === wide.items.map((i) => i.id).join() && wide.autoMix === false,
    `nothing done yet: the set mixes in every topic by itself (${none.count} questions, autoMix ${none.autoMix}), the same set "Mix in every topic" gives`);
  const oneOf = (id) => (id === BIG[0].skills[0] ? 'working' : 'open'), onePlain = RG.set({ items: BIG, seed: 3, statusOf: oneOf, config: NOMIN });
  const oneSkill = RG.set({ items: BIG, seed: 3, statusOf: oneOf, config: { set: { minItems: onePlain.count + 1 } } });
  ok(onePlain.count > 0 && oneSkill.autoMix === true && oneSkill.count === 9, `one skill being worked on gives ${onePlain.count} questions; with set.minItems one more than that, the set mixes in every topic by itself`);
  ok(CFG.regents.set.minItems === 5 && RG.set({ items: BIG, seed: 3, statusOf: (id) => status[id] }).autoMix === false, 'set.minItems is 5; a student with enough skills gets her own set, not mixed');
  {
    // exactly at the line: minItems questions is enough, one fewer mixes
    const five = BIG.filter((it) => it.type === 'mc').slice(0, 5), ids = {};
    five.forEach((it) => { ids[it.skills[0]] = true; });
    const at = RG.set({ items: BIG.filter((it) => it.type === 'mc'), seed: 4, statusOf: (id) => (ids[id] ? 'done' : 'open'), config: { set: { minItems: 3 } } });
    ok(at.autoMix === false && at.count >= 3 && at.items.every((it) => ids[it.skills[0]]), `a set at or over set.minItems stays the student's own (${at.count} questions)`);
    ok(RG.set({ items: BIG.filter((it) => it.type === 'mc'), seed: 4, statusOf: (id) => (ids[id] ? 'done' : 'open'), config: { set: { minItems: at.count + 1 } } }).autoMix === true, 'one fewer than set.minItems mixes in every topic');
  }
}
{
  // short pools: fewer items, never a repeat, never a throw
  const few = BIG.filter((it) => it.type === 'mc').slice(0, 3).concat(BIG.filter((it) => it.part === 2).slice(0, 1));
  const st = RG.set({ items: few, seed: 9, mixAll: true });
  ok(st.count === 4 && st.short && new Set(st.items.map((i) => i.id)).size === 4 && st.grid === 0 && st.credits === 8, `a pool of 4 gives a set of 4 (${st.count}), marked short, with no grid item when there is none`);
  ok(RG.set({ items: [], seed: 1, mixAll: true }).count === 0 && RG.set({ seed: 1 }).count === 0 && RG.set().count === 0, 'an empty pool: an empty set');
  const noSix = BIG.filter((it) => it.part !== 4), s3 = RG.set({ items: noSix, seed: 5, setNumber: 3, mixAll: true });
  ok(s3.count === 9 && !s3.six && s3.slots[8].kind === 'four' && !s3.short, 'no six-credit item in the pool: the third set keeps its four-credit item');
  const noGridPool = BIG.map((it) => Object.assign({}, it, { kind: 'plain' }));
  ok(RG.set({ items: noGridPool, seed: 5, mixAll: true }).count === 9 && RG.set({ items: noGridPool, seed: 5, mixAll: true }).grid === 0, 'no grid item in the pool: a full set with none');
  const oneGrid = noGridPool.map((it, i) => (it.part === 1 && i === noGridPool.findIndex((x) => x.part === 1) ? Object.assign({}, it, { kind: 'graph' }) : it));
  let got = 0;
  for (let seed = 1; seed <= 50; seed++) if (RG.set({ items: oneGrid, seed, mixAll: true }).grid === 1) got++;
  ok(got === 50, `one grid item in the whole pool: every set finds it (${got} of 50)`);
  ok(RG.set({ items: [{ id: 'x' }, null, { id: 'rg-1-a', type: 'mc', credits: 2, part: 1, skills: [], category: 'A' }, { id: 'rg-1-b', type: 'mc', credits: 2, part: 1, skills: ['lin-two-step'], category: 'Z' }], seed: 1, mixAll: true }).count === 0, 'items that are not items are skipped');
  ok(RG.set({ items: BIG, seed: 1, mixAll: true, config: { set: { mc: 2, two: 1, four: 1, sixEvery: 1 } } }).slots.map((s) => s.kind).join() === 'mc,mc,two,six', 'the mix follows a config override');
}
// with the hand items: a real small set
const HSET = RG.set({ items: [MC1, MC2, TWO, CALC, FOUR, SIX], seed: 4, setNumber: 1, mixAll: true });
ok(HSET.count === 5 && HSET.slots.map((s) => s.kind).join() === 'mc,mc,two,two,four' && HSET.short, 'the six hand items make a short set of 5 (2 multiple choice, 2 two-credit, 1 four-credit)');
ok(RG.set({ items: [MC1, MC2, TWO, CALC, FOUR, SIX], seed: 4, setNumber: 3, mixAll: true }).slots[4].kind === 'six', 'and the third set swaps in the six-credit grid item');

// ------------------------------------------------------------------ 8. the flow of one set
const idsOnly = /^[a-z0-9-]+$/;
// every leaf is a number, a boolean, null, or a short id (a skill, a mistake, an item, a key): never words or work
function leaves(x, at, out) {
  if (x === null || typeof x === 'number' || typeof x === 'boolean') return out;
  if (typeof x === 'string') { if (!idsOnly.test(x) || x.length > 60) out.push(at + '=' + x); return out; }
  if (Array.isArray(x)) { x.forEach((v, i) => leaves(v, at + '[' + i + ']', out)); return out; }
  if (typeof x === 'object') { Object.keys(x).forEach((k) => leaves(x[k], at + '.' + k, out)); return out; }
  out.push(at + ': ' + typeof x);
  return out;
}
const knownId = (s) => !!byId[s] || D.mistakes.some((m) => m.id === s);
{
  const set5 = { items: [MC1, MC2, TWO, FOUR, SIX], setNumber: 3, six: true, mixAll: false };
  let st = RG.init(freeze(clone(set5)));
  const go = (ev) => { const before = JSON.stringify(st); freeze(st); const out = RG.step(st, ev); ok(JSON.stringify(st) === before && out.state !== st, `step(${ev.type}) gives a new record and leaves the one given alone`); st = out.state; return out.effects; };
  let v = RG.view(st);
  ok(v.phase === 'item' && v.count === 5 && v.number === 1 && v.id === MC1.id && v.type === 'mc' && v.canPick && v.credits === 2 && !v.last && v.earnedSoFar === 0 && v.ofSoFar === 0, 'the set opens on its first item');
  // item 1: a pick that is not right, then the right one
  let fx = go({ type: 'pick', choice: 1 });
  ok(fx.length === 1 && fx[0].type === 'mc' && !fx[0].right && fx[0].firstTry && fx[0].mistake === 'inequality-flip' && !fx[0].counts, 'a first pick that is not right: the mistake behind that choice');
  fx = go({ type: 'pick', choice: 0 });
  ok(fx.length === 1 && fx[0].right && !fx[0].firstTry && !fx[0].counts && fx[0].earned === 0, 'right on the second pick: no credits, nothing "earned"');
  ok(go({ type: 'pick', choice: 2 }).length === 0 && RG.view(st).canPick === false, 'no more picks once the right one is found');
  ok(go({ type: 'checked', credit: { earned: 2, of: 2, key: 'full' } }).length === 0, 'a "checked" on a multiple-choice item changes nothing');
  fx = go({ type: 'next' });
  ok(fx[0].type === 'show' && fx[0].index === 1 && fx[0].id === MC2.id, 'next: the second item');
  // item 2: right on the first pick
  fx = go({ type: 'pick', choice: 0 });
  ok(fx.length === 2 && fx[0].right && fx[0].counts && fx[0].earned === 2 && fx[1].type === 'earned' && fx[1].credits === 2, 'a right first pick is "earned": 2 credits');
  go({ type: 'next' });
  // item 3: one slip (1 of 2), then fixed (2 of 2)
  ok(go({ type: 'pick', choice: 0 }).length === 0, 'a pick on a constructed-response item changes nothing');
  const c1 = cr(TWO, ['5x − 3x − 12 = 20', '2x − 12 = 20', '2x = 32', 'x = 16']);
  fx = go({ type: 'checked', credit: c1 });
  ok(fx.length === 1 && fx[0].type === 'credit' && fx[0].earned === 1 && fx[0].best === 1 && fx[0].of === 2 && fx[0].key === 'slip' && fx[0].line === 1, 'a check with one slip: 1 of 2, the line named');
  fx = go({ type: 'checked', credit: cr(TWO, ['5x − 3x − 12 = 20']) });
  ok(fx[0].earned === 0 && fx[0].best === 1 && RG.view(st).earned === 1, 'a later check that shows less takes nothing away');
  fx = go({ type: 'checked', credit: cr(TWO, TWO.solution) });
  ok(fx.length === 2 && fx[0].earned === 2 && fx[1].type === 'earned' && RG.view(st).earned === 2, 'fixed: full credit is "earned"');
  ok(go({ type: 'checked', credit: cr(TWO, TWO.solution) }).length === 1, 'full credit is announced once');
  go({ type: 'next' });
  // item 4: a teacher would decide; then stop and come back
  fx = go({ type: 'checked', credit: cr(SYS, ['x + 2x = 6', '2x = 6', 'x = 3', 'y = 6']) });
  ok(fx[0].decide === 'teacher' && fx[0].earned === 0, 'a check a teacher would decide: 0 for now');
  fx = go({ type: 'stop' });
  ok(fx[0].type === 'end' && fx[0].stopped && RG.view(st).phase === 'done' && RG.view(st).stopped && RG.view(st).left === 2, 'stop: the end screen, two items left');
  const endStopped = RG.ending(st);
  ok(endStopped.stopped && endStopped.left === 2 && endStopped.total.of === 2 + 2 + 2 + 4 && endStopped.total.earned === 4, `stopped early: the credits of the items tried only (${endStopped.total.earned} of ${endStopped.total.of})`);
  ok(go({ type: 'next' }).length === 0 && go({ type: 'pick', choice: 0 }).length === 0, 'nothing moves on the end screen');
  fx = go({ type: 'keep-going' });
  ok(fx[0].type === 'show' && fx[0].index === 3 && RG.view(st).phase === 'item' && RG.view(st).id === FOUR.id && RG.view(st).tries === 1, 'keep going: back to the item it stopped on, as it was');
  go({ type: 'checked', credit: cr(FOUR, ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = −5 or x = 2']) });
  go({ type: 'next' });
  v = RG.view(st);
  ok(v.last && v.grid && v.teacher === 1 && v.of === 5 && v.credits === 6 && v.part === 4, 'the last item: the six-credit grid item, 5 credits the app checks and 1 the teacher checks');
  fx = go({ type: 'next' });
  ok(fx[0].type === 'end' && !fx[0].stopped && RG.view(st).phase === 'done' && RG.view(st).left === 0, 'next on the last item (skipped): the end');
  fx = go({ type: 'keep-going' });
  ok(fx.length === 1 && fx[0].type === 'new-set' && fx[0].setNumber === 4 && RG.view(st).phase === 'done', 'keep going with nothing left: a new set, number 4');
  ok(go({ type: 'dance' }).length === 0 && RG.step(st, null).effects.length === 0 && RG.step(null, { type: 'next' }).effects.length === 0, 'an unknown event, no event, no record: nothing happens');
  // the end screen
  const E = RG.ending(st);
  ok(E.earned.map((e) => e.id).join() === [MC2.id, TWO.id, FOUR.id].join() && E.earned.map((e) => e.earned + '/' + e.of).join() === '2/2,2/2,3/4', 'the end: the items that earned credit, first');
  ok(E.total.earned === 7 && E.total.of === 2 + 2 + 2 + 4 + 5 && E.teacher === 1 && E.decide === 0, `credits earned of the possible ones the app checks (${E.total.earned} of ${E.total.of}), the teacher's credit apart`);
  ok(E.practice.length >= 3 && E.practice.every((id) => !!byId[id]) && E.practice.includes('lin-ineq-flip') && E.practice.includes('sys-graph-solve') && E.practice.includes('quad-factor-rearrange') && !E.practice.includes('lin-distribute') && E.practice.length <= R.messages.endSkills,
    `then the skills to practice, real ids that open on the tree (${E.practice.join(', ')})`);
  ok(E.practice[0] === 'sys-graph-solve', 'the skill with the most credits missed comes first');
  ok(JSON.stringify(E.byPart) === JSON.stringify([{ part: 1, items: 2, tried: 2, earned: 2, of: 4, teacher: 0 }, { part: 2, items: 1, tried: 1, earned: 2, of: 2, teacher: 0 }, { part: 3, items: 1, tried: 1, earned: 3, of: 4, teacher: 0 }, { part: 4, items: 1, tried: 0, earned: 0, of: 5, teacher: 1 }]),
    `then credits by part (${JSON.stringify(E.byPart)})`);
  ok(E.lines[0].key === 'rg-end-credits' && JSON.stringify(E.lines[0].params) === '{"earned":7,"of":15,"one":1,"outOf":3}' && E.lines[1].key === 'rg-end-partial' && E.lines[2].key === 'rg-end-teacher-one' && E.lines[2].params.n === 1,
    '"You earned 7 of 15 credits. On recent Regents, about 1 in 3 credits was enough to pass." and "Partial work earns credits too. ..."');
  ok(E.passLine.share === 35 && !/scale/i.test(JSON.stringify(E)) && !/scale/i.test(JSON.stringify(RG.teacherSummary(st))), 'the pass line, never a scale score');
  // the teacher's row
  const T = RG.teacherSummary(st);
  ok(T.items === 5 && T.tried === 4 && T.credits.earned === 7 && T.credits.of === 15 && T.share === 47 && T.passShare === 35 && T.guide === 'rough-guide-one-short-set' && T.setNumber === 3 && T.six && !T.mixAll && T.done && !T.stopped,
    `the teacher's row: items tried, credits, the set's share (47%) next to 35%, labeled a rough guide (${JSON.stringify(T.credits)}, ${T.share})`);
  ok(T.firstTry.right === 1 && T.firstTry.of === 2 && T.teacherChecks === 1 && T.decide === 0, 'multiple choice right on the first pick: 1 of 2');
  ok(T.skills.length >= 3 && T.skills[0].id === 'sys-graph-solve' && T.skills[0].missed === 5 && T.skills.every((s) => !!byId[s.id] && s.missed > 0), `the skills behind the missed credits (${T.skills.map((s) => s.id + ' ' + s.missed).join(', ')})`);
  ok(T.mistakes.map((m) => m.id).join() === 'inequality-flip,distribute-negative,one-side-only,factoring' && T.mistakes.every((m) => m.times === 1), `the mistakes that came up (${T.mistakes.map((m) => m.id).join()})`);
  ok(JSON.stringify(T.byPart) === JSON.stringify(E.byPart), 'items tried by part, as on the end screen');
  [['the record', st], ['the view', RG.view(st)], ['the end screen', E], ['the teacher\'s row', T]].forEach(([name, x]) => {
    const off = leaves(x, '', []);
    ok(off.length === 0, `${name} holds ids, counts and booleans only (${off.slice(0, 3).join('; ')})`);
  });
  const strings = [];
  (function walk(x) { if (typeof x === 'string') strings.push(x); else if (x && typeof x === 'object') Object.keys(x).forEach((k) => walk(x[k])); }(T));
  ok(strings.every((s) => knownId(s) || s === 'rough-guide-one-short-set'), `every string in the teacher's row is a skill id or a mistake id (${strings.filter((s) => !knownId(s)).join()})`);
  const all = JSON.stringify([st, E, T]);
  ok(!all.includes('Candle') && !all.includes('5x') && !all.includes('x < ') && !all.includes('Solve'), 'no item words and no student lines anywhere in them');
  // a set where a teacher would decide stays in the end's lines
  let s2 = RG.init({ items: [SYS], setNumber: 1 });
  s2 = RG.step(s2, { type: 'checked', credit: cr(SYS, ['x + 2x = 6', '2x = 6', 'x = 3', 'y = 6']) }).state;
  s2 = RG.step(s2, { type: 'next' }).state;
  const E2 = RG.ending(s2);
  ok(E2.decide === 1 && E2.lines.some((l) => l.key === 'rg-end-decide-one') && E2.total.earned === 0 && E2.total.of === 4 && E2.practice[0] === 'sys-substitution' && RG.teacherSummary(s2).decide === 1, 'an item a teacher would decide is counted as such at the end and in the teacher\'s row');
  // an empty set, and a record that is nothing
  ok(RG.view(RG.init({ items: [] })).phase === 'done' && RG.ending(RG.init(null)).total.of === 0 && RG.teacherSummary(RG.init()).share === null && RG.view(null).phase === 'done', 'an empty set is over at once; no share with no credits');
}
{
  // 400 random students: never a throw, the record given never changes, credits never go down, the totals add up
  const POOLS = [[MC1, MC2, TWO, CALC, FOUR, SIX], [MC1, TWO], [SIX], BIG.slice(0, 40)];
  const sheets = { [TWO.id]: [TWO.solution, ['x = 4'], ['5x − 3x − 12 = 20', '2x − 12 = 20', '2x = 32', 'x = 16'], ['x = 5'], []], [CALC.id]: [['r ≈ 0.99'], ['r ≈ 0.9'], ['r ≈ −0.99']],
    [FOUR.id]: [FOUR.solution, FOUR.solution.slice(0, 3), ['x = 5'], ['2x² − 6x − 20 = 0', 'x² − 3x − 10 = 0', '(x + 5)(x − 2) = 0', 'x = −5 or x = 2']],
    [SIX.id]: [SIX.solution, ['(3, 4)'], ['y = −2x + 10', 'y = −x + 7'], ['through (0, 10) and (1, 9)', '(3, 4)']] };
  const credits = {};
  Object.keys(sheets).forEach((id) => { const it = [TWO, CALC, FOUR, SIX].find((x) => x.id === id); credits[id] = sheets[id].map((ls) => cr(it, ls)); });
  let x = 4242, threw = 0, changed = 0, down = 0, badTotals = 0, ended = 0, events = 0, leaky = 0;
  const rnd = () => { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; };
  for (let run = 0; run < 400; run++) {
    const pool = POOLS[run % POOLS.length];
    const theSet = pool.length > 10 ? RG.set({ items: pool, seed: run, setNumber: run % 5 + 1, mixAll: true }) : { items: pool, setNumber: run % 5 + 1 };
    let st;
    try { st = RG.init(theSet); } catch (e) { threw++; continue; }
    for (let k = 0; k < 60; k++) {
      const cur = RG.view(st), roll = rnd();
      let ev;
      if (roll < 0.35) ev = { type: 'pick', choice: Math.floor(rnd() * 6) - 1 };
      else if (roll < 0.6) { const list = credits[cur.id]; ev = { type: 'checked', credit: list ? list[Math.floor(rnd() * list.length)] : { earned: Math.floor(rnd() * 8) - 1, of: 4, key: 'slip', errors: [{ mistake: 'sign-slip' }] } }; }
      else if (roll < 0.85) ev = { type: 'next' };
      else if (roll < 0.9) ev = { type: 'stop' };
      else if (roll < 0.96) ev = { type: 'keep-going' };
      else ev = [{ type: 'checked' }, { type: 'pick' }, { type: 'pick', choice: 'a' }, {}, null, { type: 'checked', credit: { earned: 'lots' } }, { type: 'restart' }][Math.floor(rnd() * 7)];
      const before = JSON.stringify(st), prev = st;
      freeze(st);
      let out;
      try { out = RG.step(st, ev); RG.view(out.state); RG.ending(out.state); RG.teacherSummary(out.state); } catch (e) { threw++; break; }
      events++;
      if (JSON.stringify(prev) !== before) changed++;
      st = out.state;
      st.items.forEach((it, i) => { if (it.earned < prev.items[i].earned || it.earned > it.of || it.earned < 0) down++; });
      const E = RG.ending(st), sum = E.byPart.reduce((a, p) => a + p.earned, 0), ofSum = E.byPart.reduce((a, p) => a + p.of, 0);
      if (sum !== E.total.earned || ofSum !== E.total.of || E.total.earned > E.total.of || E.earned.reduce((a, e) => a + e.earned, 0) !== E.total.earned) badTotals++;
      if (leaves(st, '', []).length || leaves(RG.teacherSummary(st), '', []).length) leaky++;
    }
    if (RG.view(st).phase === 'done') ended++;
  }
  ok(threw === 0, `400 random students, ${events} events: the flow never throws (${threw})`);
  ok(changed === 0, `the record given to step() is never changed (${changed})`);
  ok(down === 0, `credits never go down, never below 0, never above the item's (${down})`);
  ok(badTotals === 0, `the end screen's parts add up to its total, and the items that earned credit to the credits earned (${badTotals})`);
  ok(leaky === 0, `the record and the teacher's row hold ids, counts and booleans only, all the way (${leaky})`);
  ok(ended > 100, `many of them reach the end (${ended})`);
}

// ------------------------------------------------------------------ 9. the formula sheet
{
  const groups = REF.groups || [], entries = groups.reduce((a, g) => a.concat(g.entries || []), []);
  ok(REF.version === 1 && typeof REF.title === 'string' && typeof REF.titleEs === 'string' && REF.source && /^https:\/\/www\.nysedregents\.org\/algebraone\/$/.test(REF.source.url) && REF.source.linkLabel && REF.source.linkLabelEs, 'the sheet: a title in both languages and the link to NYSED\'s own sheet');
  ok(groups.length === 7 && entries.length === 23, `7 headings, 23 entries: every formula and fact on NYSED's sheet (${groups.length}, ${entries.length})`);
  groups.forEach((g) => ok(g.id && g.label && g.labelEs && g.label !== g.labelEs && Array.isArray(g.entries) && g.entries.length > 0, `heading ${g.id}: a label in both languages`));
  const ids = new Set();
  groups.forEach((g) => g.entries.forEach((e) => {
    ok(e.id && !ids.has(e.id), `entry ${e.id}: an id, once`);
    ids.add(e.id);
    ok(typeof e.label === 'string' && e.label && typeof e.labelEs === 'string' && e.labelEs && typeof e.formula === 'string' && e.formula && typeof e.words === 'string' && e.words && typeof e.wordsEs === 'string' && e.wordsEs && e.words !== e.wordsEs,
      `entry ${e.id}: a label, the formula, and how to say it, in English and Spanish`);
    if (g.units) ok(typeof e.formulaEs === 'string' && e.formulaEs && e.formulaEs !== e.formula && /^1 /.test(e.formula) && /^1 /.test(e.formulaEs), `entry ${e.id}: a fact with units is written in Spanish too`);
    else ok(e.formulaEs === undefined && !/[a-z]{4,}/.test(e.formula), `entry ${e.id}: a formula is symbols only, the same in both languages`);
    ok(!/\b(wrong|incorrect|failed|test|score)\b/i.test(e.label + ' ' + e.words) && !/\b(prueba|examen|nota|calificación|puntaje)\b/i.test(e.labelEs + ' ' + e.wordsEs), `entry ${e.id}: no banned word`);
  }));
  // the facts themselves, as printed on the sheet (formulas are facts)
  const f = Object.fromEntries(entries.map((e) => [e.id, e.formula]));
  const want = { slope: 'm = (y₂ − y₁) / (x₂ − x₁)', 'slope-intercept': 'y = mx + b', 'point-slope': 'y − y₁ = m(x − x₁)', 'quadratic-equation': 'y = ax² + bx + c', 'quadratic-formula': 'x = (−b ± √(b² − 4ac)) / (2a)',
    'axis-of-symmetry': 'x = −b / (2a)', 'exponential-equation': 'y = abˣ', 'compound-interest': 'A = P(1 + r)ⁿ', 'arithmetic-sequence': 'aₙ = a₁ + d(n − 1)', 'geometric-sequence': 'aₙ = a₁ · rⁿ⁻¹', iqr: 'IQR = Q₃ − Q₁',
    'outlier-lower': 'Q₁ − 1.5(IQR)', 'outlier-upper': 'Q₃ + 1.5(IQR)', 'mile-feet': '1 mile = 5280 feet', 'mile-yards': '1 mile = 1760 yards', 'pound-ounces': '1 pound = 16 ounces', 'ton-pounds': '1 ton = 2000 pounds',
    'inch-centimeters': '1 inch = 2.54 centimeters', 'meter-inches': '1 meter = 39.37 inches', 'mile-kilometers': '1 mile = 1.609 kilometers', 'kilometer-mile': '1 kilometer = 0.6214 mile', 'pound-kilogram': '1 pound = 0.454 kilogram', 'kilogram-pounds': '1 kilogram = 2.2 pounds' };
  Object.keys(want).forEach((id) => ok(f[id] === want[id], `the sheet's ${id}: ${want[id]} (${f[id]})`));
  // the numbers check out: the slope and quadratic formulas with numbers, the conversions against each other
  ok(Math.abs(1.609 * 0.6214 - 1) < 0.001 && Math.abs(0.454 * 2.2 - 1) < 0.002 && Math.abs(39.37 * 2.54 - 100) < 0.01 && 5280 / 1760 === 3, 'the conversions agree with each other (mile and kilometer, pound and kilogram, meter and inch, 3 feet to a yard)');
  const spanishNumbers = entries.filter((e) => e.formulaEs).every((e) => (e.formula.match(/[\d.]+/g) || []).join() === (e.formulaEs.match(/[\d.]+/g) || []).join());
  ok(spanishNumbers, 'the Spanish facts carry the same numbers');
}

// ------------------------------------------------------------------ 10. the doc and the code
ok(/June 2026/.test(doc) && /Rating Guide/.test(doc) && /page 3/i.test(doc) && /as quoted in the owner's prompt, not yet checked against NYSED/.test(doc), 'the doc names the Rating Guide, its pages, and marks the Educator Guide figures as not yet checked');
ok(/^## Clusters with no template yet$/m.test(doc), 'the doc has the heading "Clusters with no template yet" for the items agent');
PL.charts.forEach((c) => ok(doc.includes('| ' + c.exam + ' |') && new RegExp('\\| ' + c.exam + ' \\|[^\\n]*\\| ' + c.raw + ' \\|').test(doc), `the doc's pass-line table has ${c.exam}: ${c.raw}`));
ok(/https:\/\/www\.nysedregents\.org\/algebraone\//.test(doc) && !/scale score of \d+ for/i.test(doc), 'the doc links to NYSED\'s released exams');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'regents.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\.\.\.|\bclass\b|\bObject\.assign\b|\.includes\(|\.find\(|\.findIndex\(|\bfor\s*\([^)]*\bof\b/.test(src), 'regents.js is plain ES5');
ok(!/document|window\.|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|Date\.now|new Date|Math\.random|setTimeout|setInterval/.test(src), 'regents.js: no DOM, storage, network, clock or unseeded chance');
const cfgSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'tree-config.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(cfgSrc), 'tree-config.js is still plain ES5');
// no number of the rules is written into the module: the ones a teacher might change come from the config
ok(!/\b(35|82|65|29|28|600|45)\b/.test(src), 'regents.js carries none of the pass-line, sheet or pace numbers itself');

fails.slice(0, 40).forEach((f) => console.log('FAIL regents: ' + f));
console.log(`Regents practice: ${D.mistakes.length} mistakes typed (${TYPES.map((t) => D.mistakes.filter((m) => m.errorType === t).length + ' ' + t).join(', ')}), ${HAND.length} hand items${POOL.length ? ' and ' + POOL.length + ' pool items' : ''} in the format, credit rules at every level of 2, 4 and 6 credits, 500 sets, 400 random students, pass line ${PL.charts.map((c) => c.raw).join('/')} of ${PL.of}; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
