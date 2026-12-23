'use strict';
// "What to reteach tomorrow" (ideas step 4): what the teacher dashboard (src/teacher.js) shows and prints for each mistake
// type, built once by build.js from the real files (read only) and inlined in dist/teacher.html as
// window.StepCheckReteachData:
//   { <mistake id>: { name, ask, items: [{ level, text, prose, choices, story, answer, answerProse }] } }
// for every catalog mistake (src/problems.js) but the `skip` types of the `reteach` section of src/steps-config.js.
//   name   the type as the board sheet names it: the student page's own words for the slip (src/strings.js `mt-<id>`, in
//          English, a capital first), or NAME below where the student page has none. The catalog label ("Sign error
//          with …") stays on the screen and the key, which only the teacher sees.
//   ask    the catalog question as asked at the board (src/reteach.js ask): a question that points at a student's own
//          line ("{n}", "{p}") is replaced by its board question in ASK below, since a warm-up has no such line.
//   items  the warm-ups: the first `warmups` questions of data/warmups.json for the type, easiest first (by level, then
//          in the file's order, as the student page's warm-up orders them), or the board's own in POINTS below:
//     text         what is shown: the problem as written, a story's words, or a meaning question's English stem (never
//                  the engine markup that holds a meaning question's key)
//     prose        true when text is words (a story, a meaning question or a pair of points): no math signs rewritten
//     choices      a meaning question's choices, "(A) …", in English
//     story        true when the answer is the story's equation or inequality (any equivalent one is right)
//     answer       the key's answer: the item's own answer, a story's equation, a meaning question's letter with its
//                  words, else the engine's answer for the problem (src/engine.js answerText), as the warm-up shows it
//     answerProse  true when the answer is words (a meaning question's choice)
// The teacher page holds no engine run for this: math.js loads there only for "My own worksheet". Nothing about a
// student: catalog ids, built-in questions and their answers. Tested by test/reteach.js.
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const R = require('../src/reteach.js');
const W = require('../data/warmups.json');
const CFG = require('../src/steps-config.js').reteach;

// The board question for each catalog question that points at a student's own line. The board has the warm-up problems
// only, so each is the catalog question with the line taken out: at most two sentences, plain words (test/reteach.js
// holds them to the wording rules and the leak guard against their warm-ups).
const ASK = {
  'sign-slip': 'Which signs change from one step to the next? Is each change allowed?',
  arithmetic: 'What do you get if you work each part out again slowly?',
  'combine-unlike': 'Which terms are like terms? Are the terms you put together the same kind?',
  factoring: 'If you multiply your factors back together, do you get the expression you started with?',
  'like-terms-exponent': 'When you add x and x, do you get x times x, or two copies of x?',
  'setup-reversed-order': 'When you subtract A from B, which one do you start with?',
  'one-side-only': 'When you change one side, does the other side get the same change?',
  'order-of-operations': 'Which operation comes first? Think parentheses, then powers, then multiplying and dividing, then adding and subtracting.',
  'dropped-variable': 'When you put terms with a letter together, does the letter stay?',
  'less-than-order': 'In “less than” and “subtracted from”, the number said first is the one taken away. Which number is taken away?',
  'sequence-n-off-by-one': 'Put n = 1 into your formula. Do you get the first term?',
  'exp-division-reversed': 'Divide one value by the value just before it. Is that the number you multiply by each time?',
  'exp-ratio-not-root': 'How many steps of x are between the two points? What do you multiply by for each step?',
  'exp-start-not-at-zero': 'What is y when x = 0? Is that the number in front in your formula?',
  'shift-axis-swap': 'Is the change inside f( ) with the x, or outside it?',
  // version 1's three new mistake types (the merge with main)
  'divided-other-order': 'To get the letter alone, which number do you divide by? Which number goes on the bottom?',
  'power-skipped-coefficient': 'When the power is outside the parentheses, which parts inside does it reach?',
  'zero-power-is-zero': 'What do you get when you divide a number by itself? What does that say about a zero power?',
  // Step Q3: the plain numbers of one side put together to another total
  'combine-numbers': 'Find the numbers with no letter on one side. What do they add up to, each with its sign?',
};

// The board's name for a type the student page has no `mt-` words for (the same kind of short phrase). Empty since the
// merge with the Simplify review's version 1, whose K12 gave each of the six types its own `mt-` words.
const NAME = {};

// The board's own warm-ups for the two slope slips. data/warmups.json gives them as the slope already set up
// ("Simplify (10 − 4)/(5 − 2)"), where nothing is left to put on top or to divide by; at the board they start from two
// points. The engine can't read "the slope through two points", so each answer is the engine's answer for
// (y2 − y1)/(x2 − x1) of those points (slopeCheck), the problem a student would write first.
const POINTS = {
  'slope-flipped': { words: 'Find the slope of the line through {a} and {b}.', pts: [[[2, 4], [5, 10]], [[1, 7], [3, 3]], [[-2, 1], [4, 4]]] },
  'rate-ignores-x-step': { words: 'Find the rate of change between {a} and {b}.', pts: [[[0, 8], [4, 20]], [[2, 15], [6, 35]], [[3, 50], [8, 20]]] },
};
const num = (v) => (v < 0 ? '(' + v + ')' : String(v));
const point = (p) => '(' + p.map((v) => String(v).replace('-', '−')).join(', ') + ')';
function slopeCheck(a, b) { return 'Simplify (' + b[1] + ' - ' + num(a[1]) + ')/(' + b[0] + ' - ' + num(a[0]) + ')'; }

function pointItems(id) {
  const P = POINTS[id];
  return P.pts.slice(0, CFG.warmups).map((ab, i) => {
    const check = slopeCheck(ab[0], ab[1]);
    const r = S.check(check, []);
    if (!r.problem || !r.problem.ok || !r.problem.answerText) throw new Error('reteach data: the engine can\'t work out ' + check + ' for ' + id);
    return { level: i + 1, text: P.words.replace('{a}', point(ab[0])).replace('{b}', point(ab[1])), prose: true, answer: r.problem.answerText };
  });
}

function itemsFor(id) {
  if (POINTS[id]) return pointItems(id);
  return (W[id] || []).map((it, i) => ({ it, i }))
    .sort((a, b) => (a.it.level || 0) - (b.it.level || 0) || a.i - b.i)
    .slice(0, CFG.warmups)
    .map(({ it }) => {
      const P = S.check(it.check || it.text, []).problem;
      if (!P || !P.ok) throw new Error('reteach data: the engine can\'t read the warm-up "' + (it.story || it.text) + '" of ' + id);
      const out = { level: it.level || 0 };
      if (it.story) {
        Object.assign(out, { text: it.story, prose: true });
        if (it.answer) out.answer = it.answer;
        else Object.assign(out, { answer: it.check, story: true });
      } else if (P.kind === 'interpret' && P.interpret) {
        const I = P.interpret, key = I.options.find((o) => o.letter === I.key);
        if (!key || !I.stem || !I.stem.en) throw new Error('reteach data: the meaning question of ' + id + ' has no English stem or key');
        Object.assign(out, { text: I.stem.en, prose: true, choices: I.options.map((o) => '(' + o.letter + ') ' + o.en),
          answer: '(' + key.letter + ') ' + key.en, answerProse: true });
      } else {
        Object.assign(out, { text: it.text, answer: it.answer || P.answerText });
      }
      if (!out.answer) throw new Error('reteach data: no answer for the warm-up "' + out.text + '" of ' + id);
      return out;
    });
}

function nameFor(id) {
  const s = T.en['mt-' + id] || NAME[id];
  if (!s) throw new Error('reteach data: no name for the board for ' + id + ' (add mt-' + id + ' to src/strings.js or NAME here)');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function askFor(m) {
  if (ASK[m.id] && !R.LINE_REF.test(m.question)) throw new Error('reteach data: ASK has a board question for ' + m.id + ', whose catalog question has no line in it');
  const s = R.ask(m.question, ASK[m.id]);
  if (!s) throw new Error('reteach data: the catalog question of ' + m.id + ' points at a line; add its board question to ASK');
  return s;
}

function build() {
  const out = {};
  D.mistakes.forEach((m) => {
    if ((CFG.skip || []).indexOf(m.id) < 0) out[m.id] = { name: nameFor(m.id), ask: askFor(m), items: itemsFor(m.id) };
  });
  return out;
}

module.exports = { build, ASK, NAME, POINTS, slopeCheck };
if (require.main === module) {
  const d = build();
  const ids = Object.keys(d);
  console.log('reteach data: ' + ids.length + ' mistake types, ' + ids.reduce((n, id) => n + d[id].items.length, 0) + ' warm-up questions, ' +
    (JSON.stringify(d).length / 1024).toFixed(1) + ' KB');
}
