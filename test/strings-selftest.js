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
// Simplify review K06: every catalog mistake (any id pickMistake can return) has its short "mt-" phrase in both
// languages, so the page never shows or reads a raw key ("a slip with mt-exp-division-reversed")
D.mistakes.forEach((m) => { if (!T.en['mt-' + m.id]) problems.push('mistake ' + m.id + ': no mt- phrase in English'); if (!T.es['mt-' + m.id]) problems.push('mistake ' + m.id + ': no mt- phrase in Spanish'); });
D.problems.filter((p) => p.story).forEach((p) => {
  // the hand-written bank's stories are translated in src/strings.js; the generated pool carries its own (storyEs, titleEs)
  const es = T.es.problems[p.id] || (p.storyEs ? [p.titleEs, p.storyEs] : []);
  same('problem ' + p.id + ' title', p.title, es[0]);
  same('problem ' + p.id + ' story', p.story, es[1]);
  // the story must name the same letter as its hidden equation (a number-only story has no letter)
  const PT = S.analyzeProblem(p.target), letter = PT.numeric ? null : PT.variable;
  if (letter && es[1] && !new RegExp('\\b' + letter + '\\b').test(es[1])) problems.push('problem ' + p.id + ': Spanish story does not name the letter ' + letter);
});
Object.keys(S.messages).forEach((k) => same('engine ' + k, S.messages[k], T.es.engine[k]));

// The picture helper's words (lab-…, V2 explore mode), the picture cards for mistakes (pm-…, V3), and the practice path and
// its why question (fd-…, ck-…, V4), the skill tree (tree-…, branch-…, view-…, T1) and naming the skills and "My own problem"
// (nm-…, own-…, Part B) and the used skills on "What you just practiced" (us-…): short and kind. At most 2 sentences (a {placeholder}
// counts as a word, 0.5 is not a sentence end) and none of the words a student should never read from it.
const BANNED = { en: /\b(wrong|incorrect|incorrectly|mistakes?|errors?)\b/i, es: /(^|[^a-záéíóúñ])(mal|incorrect[oa]s?|equivocad[oa]s?|err[oó]r(es)?)(?![a-záéíóúñ])/i };
const sentences = (s) => s.replace(/\{\w+\}/g, 'X').replace(/(\d)\.(\d)/g, '$1$2').split(/(?<=[.?!…])\s+(?=\S)/).filter((p) => p.trim()).length;
const labKeys = Object.keys(T.en).filter((k) => /^(lab|pm|fd|ck|tree|tx|branch|view|diag|save|hud|quest|mission|tool|ab|game|nick|nm|own|us)-/.test(k));
labKeys.forEach((k) => {
  ['en', 'es'].forEach((lang) => {
    const s = T[lang][k];
    if (typeof s !== 'string') return;
    if (sentences(s) > 2) problems.push(`lab ${k} (${lang}): more than 2 sentences`);
    if (BANNED[lang].test(s)) problems.push(`lab ${k} (${lang}): uses a word the picture helper never says (${s.match(BANNED[lang])[0].trim()})`);
  });
});
// the lint itself catches what it should
[['One. Two. Three.', 'en', 'sentences'], ['That is wrong.', 'en', 'banned'], ['Eso está mal.', 'es', 'banned'], ['Es un error.', 'es', 'banned']].forEach(([s, lang, what]) => {
  const caught = what === 'sentences' ? sentences(s) > 2 : BANNED[lang].test(s);
  if (!caught) problems.push(`lab lint misses ${what} in "${s}"`);
});
if (sentences('From {a}, move {b} to the left to end at {c}.') !== 1 || sentences('¿No sabes cómo empezar? Prueba los dibujos.') !== 2) problems.push('lab lint counts sentences wrongly');

// The skill tree's skill names and student descriptions in Spanish (T6, data/skills-es.json): every skill, kind words,
// the same math as the English, at most 2 sentences (the English has at most 2)
const SKILLS = require('../data/skills.json');
const ES_SKILLS = require('../data/skills-es.json');
const mathOf = (x) => (String(x).match(/[0-9=+−±√²³<>≤≥÷×·()]/g) || []).join('');
SKILLS.forEach((k) => {
  const es = ES_SKILLS[k.id];
  if (!es || !String(es.name || '').trim() || !String(es.studentDescription || '').trim()) { problems.push('skill ' + k.id + ': missing Spanish name or description'); return; }
  if (/\[enrichment\]/.test(es.name)) problems.push('skill ' + k.id + ': the Spanish name keeps the [enrichment] tag');
  if (BANNED.es.test(es.name + ' ' + es.studentDescription)) problems.push('skill ' + k.id + ': uses a word a student should never read');
  if (mathOf(k.studentDescription) !== mathOf(es.studentDescription)) problems.push('skill ' + k.id + ': the math differs from the English description');
  if (sentences(es.studentDescription) > Math.max(2, sentences(k.studentDescription))) problems.push('skill ' + k.id + ': description longer than 2 sentences');
  // the short student name (step Q16): there in both languages, the same math, kind words, no tag, not the English one
  // left untranslated, and never longer than the long name it stands for
  if (!String(k.shortName || '').trim() || !String(es.shortName || '').trim()) { problems.push('skill ' + k.id + ': missing short name'); return; }
  if (mathOf(k.shortName) !== mathOf(es.shortName)) problems.push('skill ' + k.id + ': the math of the Spanish short name differs from the English one');
  if (BANNED.es.test(es.shortName) || BANNED.en.test(k.shortName)) problems.push('skill ' + k.id + ': the short name uses a word a student should never read');
  if (/[\[\]]/.test(k.shortName + es.shortName)) problems.push('skill ' + k.id + ': a short name keeps a [tag]');
  if (es.shortName === k.shortName) problems.push('skill ' + k.id + ': the Spanish short name is still in English');
  if (es.shortName.length > es.name.length) problems.push('skill ' + k.id + ': the Spanish short name is longer than the long one');
});
Object.keys(ES_SKILLS).filter((id) => !SKILLS.some((k) => k.id === id)).forEach((id) => problems.push('skill ' + id + ': Spanish for a skill not in the map'));

problems.forEach((p) => console.log('FAIL strings: ' + p));
const total = Object.keys(T.en).length + D.topics.length + D.mistakes.length * 3 + D.problems.filter((p) => p.story).length * 2 + Object.keys(S.messages).length;
console.log(`Spanish strings: ${problems.length ? problems.length + ' problems' : 'all ' + total + ' translated'}; picture, path and skill tree words (lab-, pm-, fd-, ck-, tree-, tx-, branch-, view-, diag-, save-, hud-, quest-, mission-, tool-, ab-, game-, nick-, nm-, own-, us-): ${labKeys.length} keys, each at most 2 sentences with no banned words; ${SKILLS.length} skill names and descriptions in Spanish`);
process.exitCode = problems.length ? 1 : 0;
