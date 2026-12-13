'use strict';
// "What to reteach tomorrow" (ideas step 4): the warm-up questions the teacher dashboard (src/teacher.js) shows and
// prints for a mistake type, with their answers for the key, built once by build.js from the real files (read only) and
// inlined in dist/teacher.html as window.StepCheckReteachData:
//   { <mistake id>: [{ level, text, prose, choices, story, answer, answerProse }] }
// for every catalog mistake (src/problems.js) but the `skip` types of the `reteach` section of src/steps-config.js:
// the first `warmups` questions of data/warmups.json for it, easiest first (by level, then in the file's order, as the
// student page's warm-up orders them).
//   text         what is shown: the problem as written, a story's words, or a meaning question's English stem (never the
//                engine markup that holds a meaning question's key)
//   prose        true when text is words (a story or a meaning question): no math signs are rewritten in it
//   choices      a meaning question's choices, "(A) …", in English
//   story        true when the answer is the story's equation (any equivalent equation is right)
//   answer       the key's answer: the item's own answer, a story's equation, a meaning question's letter with its
//                words, else the engine's answer for the problem (src/engine.js answerText), as the warm-up shows it
//   answerProse  true when the answer is words (a meaning question's choice)
// The teacher page holds no engine run for this: math.js loads there only for "My own worksheet". Nothing about a
// student: catalog ids, built-in questions and their answers. Tested by test/reteach.js.
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const W = require('../data/warmups.json');
const CFG = require('../src/steps-config.js').reteach;

function itemsFor(id) {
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

function build() {
  const out = {};
  D.mistakes.forEach((m) => { if ((CFG.skip || []).indexOf(m.id) < 0) out[m.id] = itemsFor(m.id); });
  return out;
}

module.exports = { build };
if (require.main === module) {
  const d = build();
  const ids = Object.keys(d);
  console.log('reteach data: ' + ids.length + ' mistake types, ' + ids.reduce((n, id) => n + d[id].length, 0) + ' warm-up questions, ' +
    (JSON.stringify(d).length / 1024).toFixed(1) + ' KB');
}
