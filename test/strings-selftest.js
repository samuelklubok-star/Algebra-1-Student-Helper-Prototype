/*
 * Checks src/strings.js: every English key has a Spanish version, every topic, mistake, word problem and
 * engine message is translated, and each Spanish text uses the same {placeholders} as the English one.
 * Usage: node test/strings-selftest.js
 */
const T = require('../src/strings.js');
const S = require('../src/engine.js');
const D = require('../src/problems.js');

const problems = [];
const holes = (x) => (String(x).match(/\{\w+\}/g) || []).sort().join(' ');
const same = (where, en, es) => {
  if (typeof es !== 'string' || !es.trim()) problems.push(where + ': missing Spanish');
  else if (holes(en) !== holes(es)) problems.push(where + ': placeholders differ (' + holes(en) + ' / ' + holes(es) + ')');
};

Object.keys(T.en).forEach((k) => same('ui ' + k, T.en[k], T.es[k]));
Object.keys(T.es).filter((k) => typeof T.es[k] === 'string' && !(k in T.en)).forEach((k) => problems.push('ui ' + k + ': Spanish key with no English'));
D.topics.forEach((tp) => same('topic ' + tp.id, tp.label, T.es.topics[tp.id]));
D.mistakes.forEach((m) => {
  const es = T.es.mistakes[m.id] || [];
  same('mistake ' + m.id + ' label', m.label, es[0]);
  same('mistake ' + m.id + ' question', m.question, es[1]);
  same('mistake ' + m.id + ' nudge', m.nudge, es[2]);
});
Object.keys(T.es.mistakes).filter((id) => !D.mistakes.some((m) => m.id === id)).forEach((id) => problems.push('mistake ' + id + ': not in the catalog'));
D.problems.filter((p) => p.story).forEach((p) => {
  const es = T.es.problems[p.id] || [];
  same('problem ' + p.id + ' title', p.title, es[0]);
  same('problem ' + p.id + ' story', p.story, es[1]);
  // the story must name the same letter as its hidden equation
  const letter = S.analyzeProblem(p.target).variable;
  if (es[1] && !new RegExp('\\b' + letter + '\\b').test(es[1])) problems.push('problem ' + p.id + ': Spanish story does not name the letter ' + letter);
});
Object.keys(S.messages).forEach((k) => same('engine ' + k, S.messages[k], T.es.engine[k]));

problems.forEach((p) => console.log('FAIL strings: ' + p));
const total = Object.keys(T.en).length + D.topics.length + D.mistakes.length * 3 + D.problems.filter((p) => p.story).length * 2 + Object.keys(S.messages).length;
console.log(`Spanish strings: ${problems.length ? problems.length + ' problems' : 'all ' + total + ' translated'}`);
process.exitCode = problems.length ? 1 : 0;
