/*
 * The wording test (small steps, part 1): every student-facing string, in English and Spanish, is short and kind.
 * Usage: node test/wording.js
 *
 *  - at most two sentences (the page's lead paragraph and the help panel's longer notes are listed below with the reason);
 *  - never "wrong", "incorrect" or "failed" (nor the Spanish equivalents); never "prueba", "examen", "nota", "calificación" or
 *    "puntaje" outside problem statements (step N; the check-up is a "chequeo rápido"), and never "test" or "score" in the
 *    quick check-up's words (qc- keys);
 *  - a line is named by its number ("line 2", "line {n}"), never as "that line" or "the previous line";
 * over: every key in src/strings.js (both languages), the mistake catalog's hints (English in src/problems.js, Spanish in
 * src/strings.js), the word-problem stories of the bank and the generated pool, the worked examples' whys and stories
 * (hand-written and generated), the check-up items' stories, the warm-up questions and stories in both languages, and the
 * engine messages. Keys that belong to the teacher or tutor view (English only)
 * are not student-facing and are skipped by prefix.
 */
'use strict';
const T = require('../src/strings.js');
const D = require('../src/problems.js');
const S = require('../src/engine.js');
const EX = require('../data/examples.json');
const WU = require('../data/warmups.json');
const EXP = require('../data/examples-pool.json');
const ITEMS = require('../data/diagnostic-items.json').items;

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
// sentence pieces: text between . ! ? followed by a space or the end ("$8 each week.” Then" counts the quote as an end)
const sentences = (s) => String(s).replace(/[”"]/g, '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
const BANNED = /\b(wrong|incorrect|failed|incorrecto|incorrecta|equivocad[oa]s?|mal hecho|fallaste|fallido)\b/i;
// step N: the app never calls anything a test (Spanish here; the quick check-up's own English words, qc- keys, add "test" and
// "score" below). A word problem may still be about a test score: problem statements, stories and choices are math content.
const BANNED_ES = /\b(prueba|examen|nota|calificación|puntaje)\b/i, BANNED_QC = /\b(test|tests|score|scores)\b/i;
// six improvements (step O onward): the key prefixes of the new features ("Find the mistake": find-; "Read aloud": speak-
// and its line in the help text, how-speak; "math words you can tap": gl-, and the meanings and examples themselves,
// data/glossary.json, below)
// (step P: the "Quick review", rv-, and "Today's session", ss-)
// (step Q: "Regents practice", rg-, and the words of its formula sheet and its questions, below; the word "Regents" is fine)
// (feel review 3.3: the sentences that name what a line did after a solve, cm-)
// (feel review 4.1: the problem picker's fold, pk-)
// (December 2026, the owner's decision: the teacher word in "For teachers", tw-)
// (Classroom-ready version 1, the teacher's side: the set, set-; the student's words on the teacher card, hp-; "Make a link for
// my class", mk-)
// (ideas step 7: the save code's line under "You finished …!", save-line)
// (ideas step 8: the Learn lines of "Today's session", data/learn.json, below)
// (step-asking: "What is it asking?", ask-, its choices, hints and Find lines too)
// (qc-open-, qc-dots-, qc-prompt, qc-answer-aria and qc-turn: the check-up's words of December 20, 2026, "not like a standardized test")
// (step Q1: own-note-, gd-unwritten and incomplete-next: the way on from a typed story, points on the grid and a right line)
// (short name: the 141 short student names of the skills in both languages, step Q16, below)
// (lost-: "I get lost here", the panel under a worked example's line, December 21, 2026; its second sentence for each move,
// data/moves.json plain / plainEs, below)
const NEW_KEYS = /^(en|es):(?:(?:find|speak|gl|rv|ss|rg|cm|pk|tw|set|hp|mk|ao|cw|link|pr|ask|qc-open|qc-dots|lost|num|wk)-|how-speak$|save-line$|qc-prompt$|qc-answer-aria$|qc-turn$|own-note-|gd-unwritten|incomplete-next$|glossary |regents |learn |short name )/;
let newStrings = 0;
const CONTENT = /^(story|example .* story|warm-up .* story|check-up .* story|meaning question|problem |example pool .* choice|check-up item .* choice)/;
// "this line" is fine where the words sit on that line (a picture's note, the line's own hint); pointing at another
// line needs its number
// (a string that already names a line by its number, {n} or {p}, may say "the line before it")
const VAGUE_LINE = /\b(the previous|the earlier|the later|the last|the above|a previous|an earlier) (line|step)\b(?! \{)/i;
const VAGUE_LINE_ES = /\b(la anterior|la última|la línea anterior)\b/i;
const NAMED = /\{[npL]\}|\bline \d|\blínea \d/;
// explore mode's "Now type the last line yourself." speaks of the line the student is about to write: it has no number yet
const VAGUE_OK = { 'lab-type-last': 'the line to write next has no number yet' };
// teacher / tutor view keys (English only, not for students) and keys that are not sentences
const SKIP = /^(teacher-|tutor-|tree-tutor|class-|server-|aria-|lang-|key-|skills-|map-)/;
// longer by design: the page's lead paragraph and the help panel's explanation of the AI coach
const LONGER = { lede: 'the page lead, three short sentences about what the checker does', 'how-2b': 'the help panel\'s note on the AI coach, three sentences' };

let strings = 0;
// a story is a problem statement: the setting, the letter and the question, at most three short sentences plus the
// question (docs/content-prompts.md); a hint is at most two
function check(where, text, lang) {
  if (typeof text !== 'string' || !text.trim()) return;
  strings++;
  const n = sentences(text), limit = LONGER[where.replace(/^(en|es):/, '')] ? 3 : /^(story|example .* story|warm-up .* story|check-up .* story|meaning question)/.test(where) ? 4 : 2;
  ok(n <= limit, `${where}: ${n} sentences (at most ${limit}): "${text}"`);
  ok(!BANNED.test(text), `${where}: a banned word: "${text}"`);
  if (!CONTENT.test(where)) ok(!BANNED_ES.test(text), `${where}: a banned word (never "prueba", "examen", "nota", "calificación", "puntaje"): "${text}"`);
  if (/^(en|es):qc-/.test(where)) ok(!BANNED_QC.test(text), `${where}: the quick check-up never says "test" or "score": "${text}"`);
  // six improvements: every new student-facing string never says "test" or "score" either (the new key prefixes; one per feature)
  if (NEW_KEYS.test(where)) { newStrings++; ok(!BANNED_QC.test(text), `${where}: a new string never says "test" or "score": "${text}"`); }
  // older keys a review found naming the test: they never say "test" or "score" either
  if (/^(en|es):explain-note$/.test(where)) ok(!BANNED_QC.test(text), `${where}: never says "test" or "score": "${text}"`);
  ok(NAMED.test(text) || VAGUE_OK[where.replace(/^(en|es):/, '')] || !(lang === 'es' ? VAGUE_LINE_ES : VAGUE_LINE).test(text), `${where}: names a line without its number: "${text}"`);
  // review finding 4b-12: a story reads cleanly ("an hour", dollars with two decimals, a Spanish question opens with ¿)
  if (/story/.test(where)) {
    ok(!/\ba hour\b/i.test(text), `${where}: "a hour" (say "an hour"): "${text}"`);
    ok(!/\$\d+\.\d(?!\d)/.test(text), `${where}: dollars with one decimal (write "$0.50"): "${text}"`);
    if (lang === 'es') String(text).split(/(?<=[.!?])\s+/).forEach((sen) => ok(!/\?\s*$/.test(sen) || /¿/.test(sen), `${where}: a Spanish question opens with ¿: "${sen}"`));
  }
}
// a meaning question (Part 4, item 14; extension 9): the question (a problem statement, like a story: at most three short
// sentences plus the question) and every choice (at most two sentences), in both languages; the markup ("[key B]",
// "[tag C …]") never reaches the page and is not words. true when the text is one.
let meaning = 0;
function checkProblem(where, text) {
  let P = null;
  try { P = text ? S.analyzeProblem(text) : null; } catch (e) { P = null; }
  if (!P || !P.ok || P.kind !== 'interpret') return false;
  meaning++;
  ['en', 'es'].forEach((lg) => {
    const sh = S.interpretShow(text, lg);
    check('meaning question ' + where + ' ' + lg, sh.stem, lg);
    sh.options.forEach((o) => check(where + ' choice ' + o.letter + ' ' + lg, o.text, lg));
  });
  return true;
}
['en', 'es'].forEach((lang) => {
  Object.keys(T[lang]).forEach((k) => {
    if (SKIP.test(k)) return;
    const v = T[lang][k];
    if (typeof v === 'string') check(lang + ':' + k, v, lang);
  });
});
// step Q16: the short student names of the skills (data/skills.json, data/skills-es.json): on cards, in lists and in sentences
(() => {
  const SK = require('../data/skills.json'), SE = require('../data/skills-es.json');
  let named = 0;
  SK.forEach((s) => { [[s.shortName, 'en'], [(SE[s.id] || {}).shortName, 'es']].forEach(([n, l]) => { if (n) named++; check(`${l}:short name ${s.id}`, n, l); }); });
  ok(named === 2 * SK.length, `every skill has a short name in both languages (${named} of ${2 * SK.length})`);
})();
D.mistakes.forEach((m) => {
  // the label is the teacher view's and the AI prompt's name for the type, and since the tree's "Came up this visit"
  // list (Algebra 1 plan, Part 1) students read it too, in both languages
  ['label', 'question', 'nudge', 'example'].forEach((f) => check('mistake ' + m.id + ' ' + f, m[f], 'en'));
  const es = T.es.mistakes[m.id] || [];
  es.forEach((v, i) => check('mistake ' + m.id + ' es ' + i, v, 'es'));
});
// review finding 4a-4: word-setup is named for every story whose first line does not match it (an area, a piecewise
// rule, a mean, a start-and-rate story alike), so its hints ask about no part only one kind of story has
(() => {
  const m = D.mistakeById('word-setup'), es = T.es.mistakes['word-setup'] || [];
  [m.question, m.nudge].forEach((v) => ok(!/starting amount|each time|change/i.test(v), `word-setup's hint fits every story (no starting amount or change): "${v}"`));
  es.slice(1).forEach((v) => ok(!/cantidad inicial|cada vez|cambio/i.test(v), `word-setup's Spanish hint fits every story: "${v}"`));
})();
D.problems.forEach((p) => checkProblem('problem ' + p.id, p.target || p.text));
D.problems.filter((p) => p.story).forEach((p) => {
  check('story ' + p.id, p.story, 'en');
  const es = T.es.problems[p.id] ? T.es.problems[p.id][1] : p.storyEs;
  check('story ' + p.id + ' es', es, 'es');
});
Object.keys(EX.skills).forEach((id) => EX.skills[id].forEach((ex, i) => {
  if (ex.story) { check('example ' + id + ' ' + i + ' story', ex.story, 'en'); check('example ' + id + ' ' + i + ' story es', ex.storyEs, 'es'); }
  ex.steps.forEach((st, j) => { check('example ' + id + ' ' + i + ' why ' + j, st.why, 'en'); check('example ' + id + ' ' + i + ' why es ' + j, st.whyEs, 'es'); if (st.lineEs) check('example ' + id + ' ' + i + ' line es ' + j, st.lineEs, 'es'); });
}));
Object.keys(WU).filter((mid) => Array.isArray(WU[mid])).forEach((mid) => WU[mid].forEach((it, i) => {
  if (!checkProblem('warm-up ' + mid + ' ' + i, it.text)) check('warm-up ' + mid + ' ' + i, it.text, 'en'); if (it.story) check('warm-up ' + mid + ' ' + i + ' story', it.story, 'en');
  // the Spanish page shows a story's storyEs and a question's textEs (Part 3 review: the warm-ups in Spanish too)
  if (it.story) ok(!!it.storyEs, `warm-up ${mid} ${i}: the story has its Spanish`);
  check('warm-up ' + mid + ' ' + i + ' story es', it.storyEs, 'es'); check('warm-up ' + mid + ' ' + i + ' es', it.textEs, 'es');
}));
// the generated worked examples (data/examples-pool.json): stories and whys in both languages
Object.keys(EXP.skills).forEach((id) => EXP.skills[id].forEach((ex, i) => {
  if (ex.story) { check('example pool ' + id + ' ' + i + ' story', ex.story, 'en'); ok(!!ex.storyEs, `example pool ${id} ${i}: the story has its Spanish`); check('example pool ' + id + ' ' + i + ' story es', ex.storyEs, 'es'); }
  ex.steps.forEach((st, j) => { check('example pool ' + id + ' ' + i + ' why ' + j, st.why, 'en'); check('example pool ' + id + ' ' + i + ' why es ' + j, st.whyEs, 'es'); if (st.lineEs) check('example pool ' + id + ' ' + i + ' line es ' + j, st.lineEs, 'es'); });
  checkProblem('example pool ' + id + ' ' + i, ex.problem);
}));
// the check-up items (data/diagnostic-items.json): stories in both languages, and the Spanish words of a problem that is words
ITEMS.forEach((it, i) => {
  const w = 'check-up item ' + it.skill + ' ' + i;
  if (it.story) { check(w + ' story', it.story, 'en'); ok(!!it.storyEs, `check-up item ${it.skill} ${i}: the story has its Spanish`); check(w + ' story es', it.storyEs, 'es'); }
  check('check-up item ' + it.skill + ' ' + i + ' es', it.textEs, 'es');
  checkProblem('check-up item ' + it.skill + ' ' + i, it.text);
});
D.pool.forEach((p) => { if (p.textEs) check('pool ' + p.id + ' es', p.textEs, 'es'); });
Object.keys(S.messages).forEach((k) => { check('engine ' + k, S.messages[k], 'en'); check('engine es ' + k, T.es.engine[k], 'es'); });
// the moves' names and one-line descriptions (the generated examples of part 2 use the description as each step's why)
require('../data/moves.json').forEach((m) => { check('move ' + m.id, m.name, 'en'); check('move ' + m.id + ' es', m.es, 'es'); check('move ' + m.id + ' why', m.description, 'en'); check('move ' + m.id + ' why es', m.descriptionEs, 'es'); });
// "I get lost here": each move said another way, a second plainer sentence (never "test" or "score" either)
require('../data/moves.json').forEach((m) => { check('en:lost- move ' + m.id + ' plain', m.plain, 'en'); check('es:lost- move ' + m.id + ' plain', m.plainEs, 'es'); });
// Part 4 review: every built-in hint a meaning question can show (the catalog question and nudge of each tagged choice's
// mistake, filled as the page fills it, and the engine's nudge for each choice, the plain one too) passes the leak guard
// and names no word that only its key's choice has (in that language; small words and numbers aside), in English and
// Spanish: a nudge never states the rule the key states ("Only an experiment can show that")
let meaningHints = 0;
{
  const SMALL = new Set('the a an of to in on for and or is are it its each per that this with at by as be from than how what when which there they their has have was were el la los las un una unos unas de del al en por para y o es son que cada con se su sus lo como hay mas muy line linea choice opcion other these those then otra otro otras otros eso esa ese esto esta este'.split(' '));
  const words = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim().split(' ').filter((w) => w && !SMALL.has(w) && !/^\d+$/.test(w));
  const seenQ = new Set();
  const texts = D.problems.map((p) => p.target || p.text).concat(ITEMS.map((it) => it.text))
    .concat(Object.keys(WU).filter((mid) => Array.isArray(WU[mid])).reduce((a, mid) => a.concat(WU[mid].map((it) => it.text)), []));
  texts.forEach((text) => {
    let P = null;
    try { P = text ? S.analyzeProblem(text) : null; } catch (e) { P = null; }
    if (!P || !P.ok || P.kind !== 'interpret' || seenQ.has(text)) return;
    seenQ.add(text);
    const I = P.interpret, k = 'ABCD'.indexOf(I.key);
    ['en', 'es'].forEach((lg) => {
      const others = new Set(words(I.stem[lg]));
      I.options.forEach((o, j) => { if (j !== k) words(o[lg]).forEach((w) => others.add(w)); });
      const only = words(I.options[k][lg]).filter((w) => !others.has(w));
      const label = (T[lg]['in-line'] || '').replace('{n}', '1');
      const hints = [['engine in-nudge', lg === 'es' ? T.es.engine['in-nudge'] : S.messages['in-nudge']]];
      I.options.forEach((o) => {
        if (!o.tag) return;
        const m = D.mistakeById(o.tag), es = T.es.mistakes[o.tag] || [];
        hints.push(['engine in-nudge-' + o.tag, lg === 'es' ? T.es.engine['in-nudge-' + o.tag] : S.messages['in-nudge-' + o.tag]]);
        if (m && m.id !== 'other') { hints.push([o.tag + ' question', lg === 'es' ? es[1] : m.question]); hints.push([o.tag + ' nudge', lg === 'es' ? es[2] : m.nudge]); }
      });
      hints.forEach(([what, h0]) => {
        if (!h0) return;
        const h = h0.replace(/\{n\}/g, label);
        meaningHints++;
        const lk = S.leakCheck(h, P), named = words(h).filter((w) => only.includes(w));
        ok(!lk, `${what} (${lg}) gives away the key of "${I.stem.en.slice(0, 50)}…": "${h}"`);
        ok(!named.length, `${what} (${lg}) names "${named.join(', ')}", a word only the key of "${I.stem.en.slice(0, 50)}…" has: "${h}"`);
      });
    });
  });
  ok(seenQ.size >= 150 && meaningHints >= 1500, `the built-in hints of every meaning question go through the leak guard (${seenQ.size} questions, ${meaningHints} hints)`);
}

// "math words you can tap": every meaning and example of data/glossary.json, as the popover shows them, in both languages
// (test/glossary.js holds their own rules: one sentence a meaning, words only, the same math in Spanish)
require('../data/glossary.json').terms.forEach((g) => ['en', 'es'].forEach((lg) => {
  check(lg + ':glossary ' + g.id + ' meaning', g[lg].meaning, lg);
  check(lg + ':glossary ' + g.id + ' example', g[lg].example, lg);
}));
ok(newStrings >= 2 * (50 + 12 + 4 + 2 * 46 + 37 + 46), `the new features' strings are checked for "test" and "score" (${newStrings}, English and Spanish)`);
// the "Quick review" (step P): every rv- key is in both languages
{
  const rvEn = Object.keys(T.en).filter((k) => /^rv-/.test(k)), rvEs = Object.keys(T.es).filter((k) => /^rv-/.test(k));
  ok(rvEn.length >= 37 && rvEn.every((k) => typeof T.es[k] === 'string' && T.es[k].trim()) && rvEs.every((k) => typeof T.en[k] === 'string'), `every "Quick review" string is in English and Spanish (${rvEn.length} keys)`);
}
// "Today's session" (step P): every ss- key is in both languages; no button or title carries minutes; the closing
// sentences about the last question say "today" ("hoy") and never count right answers
{
  const ssEn = Object.keys(T.en).filter((k) => /^ss-/.test(k)), ssEs = Object.keys(T.es).filter((k) => /^ss-/.test(k));
  ok(ssEn.length >= 46 && ssEn.every((k) => typeof T.es[k] === 'string' && T.es[k].trim()) && ssEs.every((k) => typeof T.en[k] === 'string'), `every "Today's session" string is in English and Spanish (${ssEn.length} keys)`);
  ssEn.concat(['quest-title', 'quest-go']).forEach((k) => ['en', 'es'].forEach((lg) => ok(!/\b(minutes?|minutos?|min)\b/i.test(T[lg][k]), `${lg}:${k}: no minutes on a session or quest button or title: "${T[lg][k]}"`)));
  // step Q6: the session's words are true where they show: nothing is "listed below", no word names the skip by its old name,
  // the card after "Done for today" says when to come back, and its button's short part is the start of the whole
  ssEn.forEach((k) => { ok(!/\blisted below\b|\bsteps are\b|Not sure yet/i.test(T.en[k]), `en:${k} points at a list or a button that is not there: "${T.en[k]}"`); ok(!/est\u00e1n abajo/i.test(T.es[k]), `es:${k} points at a list that is not there: "${T.es[k]}"`); });
  ok(/\btomorrow\b/.test(T.en['ss-done-today']) && /\bma\u00f1ana\b/.test(T.es['ss-done-today']), 'the card after a finished session says to come back tomorrow, in both languages');
  ['ss-start', 'ss-more'].forEach((k) => ['en', 'es'].forEach((lg) => ok(!!T[lg][k + '-short'] && T[lg][k].indexOf(T[lg][k + '-short'] + ' ') === 0, `${lg}:${k}-short is the start of ${k}: "${T[lg][k + '-short']}"`)));
  ['ss-close-right', 'ss-close-notyet'].forEach((k) => { ok(/\btoday\b/i.test(T.en[k]), `en:${k} says "today": "${T.en[k]}"`); ok(/\bhoy\b/i.test(T.es[k]), `es:${k} says "hoy": "${T.es[k]}"`); });
  ssEn.forEach((k) => ['en', 'es'].forEach((lg) => ok(!/\d+\s*(of|de|\/)\s*\d+\s*(right|correct|bien|correct[ao]s)/i.test(T[lg][k]) && !/\b(right answers|respuestas correctas)\b/i.test(T[lg][k]), `${lg}:${k}: never a count of right answers: "${T[lg][k]}"`)));
  // the check-up's markers say "Your starting point" (the tree's lowest tier keeps "Start here")
  ok(T.en['qc-tag'] === 'Your starting point' && /^Your starting point: /.test(T.en['qc-start-here']) && T.es['qc-tag'] === 'Tu punto de partida' && /^Tu punto de partida: /.test(T.es['qc-start-here']) && T.en['tx-tier-0'] === 'Start here', 'the check-up\'s markers say "Your starting point"; the lowest tier keeps "Start here"');
}
// the Learn lines (ideas step 8, data/learn.json): every line in both languages, short and kind, never "test" or "score"
// (test/learn.js holds them to their own rules: 12 words, the math, the leak guard)
{
  const LEARN = require('../data/learn.json').skills;
  let learnLines = 0;
  Object.keys(LEARN).forEach((id) => ['en', 'es'].forEach((lg) => (LEARN[id][lg] || []).forEach((line, i) => { learnLines++; check(lg + ':learn ' + id + ' ' + (i + 1), line.replace(/`/g, ''), lg); })));
  ok(learnLines >= 2 * 2 * Object.keys(LEARN).length, `the Learn lines are read (${learnLines})`);
}
// "Regents practice" (step Q): every rg- key is in both languages; the formula sheet's headings, names and link words
// (data/regents-reference.json) and every question's story, tasks and worded choices (data/regents-items.json) are short
// and kind too, and never say "test" or "score" (Spanish: never "prueba", "examen", "nota", "calificación", "puntaje")
{
  const rgEn = Object.keys(T.en).filter((k) => /^rg-/.test(k)), rgEs = Object.keys(T.es).filter((k) => /^rg-/.test(k));
  ok(rgEn.length >= 70 && rgEn.every((k) => typeof T.es[k] === 'string' && T.es[k].trim()) && rgEs.every((k) => typeof T.en[k] === 'string'), `every "Regents practice" string is in English and Spanish (${rgEn.length} keys)`);
  ok(rgEn.every((k) => !/\b(minutes?|minutos?)\b/i.test(T.en[k] + ' ' + T.es[k])), 'no "Regents practice" string names minutes');
  const REF = require('../data/regents-reference.json');
  check('en:regents sheet title', REF.title, 'en'); check('es:regents sheet title', REF.titleEs, 'es');
  check('en:regents sheet link', REF.source.linkLabel, 'en'); check('es:regents sheet link', REF.source.linkLabelEs, 'es');
  let refWords = 0;
  REF.groups.forEach((g) => {
    check('en:regents sheet ' + g.id, g.label, 'en'); check('es:regents sheet ' + g.id, g.labelEs, 'es');
    g.entries.forEach((e) => {
      refWords++;
      check('en:regents sheet ' + e.id, e.label, 'en'); check('es:regents sheet ' + e.id, e.labelEs, 'es');
      check('en:regents sheet ' + e.id + ' words', e.words, 'en'); check('es:regents sheet ' + e.id + ' words', e.wordsEs, 'es');
      ok(typeof e.labelEs === 'string' && e.labelEs.trim() && typeof e.wordsEs === 'string' && e.wordsEs.trim(), `the formula sheet's ${e.id} has its Spanish name and words`);
    });
  });
  ok(refWords === 23, `the formula sheet's 23 entries are read (${refWords})`);
  // a story is a problem statement (at most three short sentences plus the question); a task and a choice at most two
  const RGI = require('../data/regents-items.json').items;
  // (a question's words speak of weeks and rows, never of the student's lines: "la anterior" is the week before)
  const plain = (where, text, limit) => {
    if (typeof text !== 'string' || !text.trim()) return;
    strings++; newStrings++;
    ok(sentences(text) <= limit, `${where}: ${sentences(text)} sentences (at most ${limit}): "${text}"`);
    ok(!BANNED.test(text) && !BANNED_QC.test(text) && !BANNED_ES.test(text), `${where}: a banned word: "${text}"`);
  };
  let rgStories = 0;
  RGI.forEach((it) => {
    if (it.story) { rgStories++; plain('Regents item ' + it.id + ' story', it.story, 4); ok(!!it.storyEs, `Regents item ${it.id}: the story has its Spanish`); plain('Regents item ' + it.id + ' story es', it.storyEs, 4); }
    ok(it.type !== 'mc' || !!it.story, `Regents item ${it.id}: a multiple-choice question has its own words (its text is never shown)`);
    (it.tasks || []).forEach((x, i) => { plain('Regents item ' + it.id + ' task ' + i, x, 2); plain('Regents item ' + it.id + ' task ' + i + ' es', (it.tasksEs || [])[i], 2); });
    (it.choices || []).forEach((c, i) => { if (/[a-z]{3,}/i.test(c.text)) { plain('Regents item ' + it.id + ' choice ' + i, c.text, 2); plain('Regents item ' + it.id + ' choice ' + i + ' es', c.textEs || c.text, 2); } });
  });
  ok(rgStories >= 400, `the Regents practice questions' stories are read (${rgStories})`);
}
// review finding 6-10: the example in the first line's grey text (and in "Write a full step") is shown on every problem, the
// opening one included, so it is no line of any bank or pool problem's sample or solution and in no problem's text
{
  const flat = (x) => String(x).replace(/[\s*·]/g, '').replace(/[−–]/g, '-').toLowerCase();
  const lines = new Set();
  D.problems.forEach((p) => [].concat(p.sample || [], p.solution || []).forEach((l) => lines.add(flat(l))));
  ['en', 'es'].forEach((lg) => ['placeholder-first', 'nosteps-b'].forEach((k) => {
    const m = /(?:like|como) (.+?)\.?$/.exec(T[lg][k] || '');
    if (!ok(!!m, `${lg}:${k} gives an example`)) return;
    const ex = flat(m[1]);
    ok(!lines.has(ex), `${lg}:${k}: its example ${m[1]} is a line of a practice problem`);
    ok(!D.problems.some((p) => flat(p.text).indexOf(ex) >= 0), `${lg}:${k}: its example ${m[1]} is in a practice problem`);
  }));
}
// review 2026-12 (feel), 4.15: in Spanish the check-up is a "chequeo", never a "revisión" (that word means review, and
// "Repaso rápido" is the Quick review): its words never use "revis…" or the Quick review's name
{
  const es = T.es, rvName = String(es['rv-aria'] || '').toLowerCase();
  ok(/^repaso/.test(rvName), `es:rv-aria is the Quick review's name ("${es['rv-aria']}")`);
  Object.keys(es).filter((k) => /^(qc|diag)-/.test(k) || k === 'quest-none').forEach((k) => {
    const text = String(es[k]);
    ok(!/revis/i.test(text), `es:${k}: the check-up is a "chequeo", never a "revisión": "${text}"`);
    ok(text.toLowerCase().indexOf(rvName) < 0, `es:${k}: says the Quick review's name: "${text}"`);
  });
  ['qc-title', 'qc-aria', 'qc-again-title', 'diag-title', 'diag-aria', 'diag-again-title'].forEach((k) => ok(/^Chequeo /.test(es[k] || ''), `es:${k} names the check-up "Chequeo …": "${es[k]}"`));
}
// K12: a Spanish string a student reads names the teacher "tu maestra o maestro", never "tu maestro" alone (any case);
// the verb stays singular
{
  const lone = /\b[Tt]u maestro\b/;
  Object.keys(T.es).forEach((k) => {
    const v = T.es[k];
    if (typeof v !== 'string') return;
    ok(!lone.test(v.replace(/\b([Tt]u) maestra o maestro\b/g, '$1 MAESTRA_O_MAESTRO')), `es:${k} says "tu maestra o maestro", not "tu maestro": "${v}"`);
  });
}
// step Q14: one name for one thing, in every student text, in the Teacher app and in the guides. The table of the names (and
// the ones that lost) is in the step's pull request; docs/spanish-terms.md lists the Spanish ones for a teacher to read.
{
  const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const strip = require('../scripts/strip-comments.js');
  const flat = (o, at, out) => { if (typeof o === 'string') out.push([at, o]); else if (o && typeof o === 'object') Object.keys(o).forEach((k) => flat(o[k], at ? at + '.' + k : k, out)); return out; };
  // every Spanish text of the data files: a key "es" or "…Es" and what is under it (data/skills-es.json is Spanish all through)
  const esOf = (o, at, on, out) => { if (typeof o === 'string') { if (on) out.push([at, o]); } else if (o && typeof o === 'object') Object.keys(o).forEach((k) => esOf(o[k], at + '.' + k, on || k === 'es' || /Es$/.test(k), out)); return out; };
  const es = flat(T.es, 'es', []), en = flat(T.en, 'en', []);
  ['skills-es', 'learn', 'moves', 'glossary', 'warmups', 'examples', 'examples-pool', 'problems-pool', 'diagnostic-items', 'regents-items', 'regents-reference'].forEach((f) => esOf(JSON.parse(read('data/' + f + '.json')), 'data/' + f, f === 'skills-es', es));
  ok(es.length > 5000, `step Q14: the Spanish texts are read (${es.length})`);
  const none = (list, re, why) => { const hit = list.filter((x) => re.test(x[1])); ok(!hit.length, `step Q14: ${why}: ${hit.length} left, like ${hit.slice(0, 2).map((x) => x[0] + ' "' + x[1].slice(0, 90) + '"').join('; ')}`); };
  // Spanish: the teacher, a skill, the save code, the built-in hints, the check-up, the unlock questions, quotes, dividing
  none(es, /docente|profesor/i, 'the teacher is "maestra o maestro", never "docente"');
  // (a story's own "una maestra compra 8 paquetes" is a person in the story, not the student's teacher)
  none(es.filter((x) => !/story|stories/i.test(x[0])).map((x) => [x[0], x[1].replace(/maestras? (?:o|y) (?:un )?maestros?/gi, '')]), /maestr/i, 'the teacher is named in both forms, "maestra o maestro"');
  none(es, /destreza/i, 'a skill is a "habilidad", never a "destreza"');
  none(es, /código para guardar|Ya tengo un código(?! de progreso)/i, 'the save code is the "código de progreso"');
  none(es, /pistas? del programa|lista propia|sus propias pistas/i, 'the built-in hints are "pistas incluidas"');
  none(es, /revisión inicial|dónde empiezo|chequeo de esta región/i, 'the quick check-up is the "chequeo rápido"');
  none(es.filter((x) => /\.unl-/.test(x[0])), /revisión|chequeo/i, 'what unlocks a skill is "preguntas", never a "revisión"');
  none(es, /para refrescar/i, '"ready for a refresh" is "para repasar"');
  none(es, /[“”]/, 'Spanish quotes are « »');
  none(es, /«\s|\s»|[^\s¿¡(]«|»[^\s.,;:?!)]/, 'a space outside « » and none inside');
  // (the one hint kept: its words are the ones students credited, pinned by test/hint-words.js, at most 12 to a sentence)
  none(es.filter((x) => x[0] !== 'es.mistakes.inequality-flip.1'), /divid\S*(?: (?!entre\b|multipli)\S+){0,5} por (?:el mismo|(?:un|ese|cada) (?:número|negativo)|[-−]?\d)/i, 'you divide "entre" a number, never "por" it');   // ("por uno" is a unit rate)
  none(es, /presiona Revisar\b(?! mi| la)/, 'the button is "Revisar mi trabajo", in full');
  none(es.filter((x) => /\.nx-/.test(x[0])), /toca |toque/i, 'a button is pressed: "presiona"');
  ok(/movimiento/.test(T.es['door-move']) && !/paso/.test(T.es['door-move']), 'step Q14: es:door-move says "movimiento", as every other line about a move does');
  // "la habilidad": a skill is done today, done, checked again another day in one gender (the coordinator's item, step C2's words)
  none(es.filter((x) => /\.(?:tree-st-|today-|strip-today|stamp-|tree-row-|tx-)/.test(x[0]) && x[0] !== 'es.tree-do-met'), /\bhecho\b|compruébalo/i, 'a skill is "Hecha", "Hecha hoy", "Compruébala otro día"');
  ['tree-st-today', 'stamp-today', 'stamp-done'].forEach((k) => ok(/^Hecha/.test(T.es[k] || ''), `step Q14: es:${k} says "Hecha" of a skill ("${T.es[k]}")`));
  // English
  none(en, /find where I start/i, 'the button is "Take the quick check-up"');
  none(en, /quick check(?!-up)/i, '"quick check" is the quick check-up only: a skill is unlocked with "questions"');
  none(en.filter((x) => /\.unl-/.test(x[0])), /\bcheck\b/i, 'what unlocks a skill is "questions", never a "check"');
  none(en, /work I already did/i, 'the button is "Paste work from paper"');
  none(en, /press Check\b(?! my)/, 'the button is "Check my work", in full');
  none(en, /own hints|own list/i, 'the built-in hints are "built-in hints"');
  none(en, /show your teacher”|hand-off card/i, 'the card is "Card for your teacher"');
  // the first region says no grade band to a student; the teacher's lists keep it (src/tree-config.js branchBands)
  ['en', 'es'].forEach((lg) => ok(!/[0-9]|grad/i.test(T[lg]['branch-foundations']), `step Q14: ${lg}:branch-foundations tells no student a grade band ("${T[lg]['branch-foundations']}")`));
  const bands = require('../src/tree-config.js').branchBands || {};
  ok((bands.foundations || {}).en === 'grades 6–8' && bands.foundations.es === 'grados 6–8', 'step Q14: the grade band is in src/tree-config.js for the teacher\'s lists');
  ok(/Ground work \(grades 6–8\)/.test(read('docs/teacher-links.md')) && /Ground work \(grades 6–8\)/.test(read('docs/tree-audit.md')), 'step Q14: the teacher\'s lists of links and skills still say "Ground work (grades 6–8)"');
  // the Teacher app, the card and the prints (their own texts, the comments left out), and the guides
  const OLD = [[/show your teacher”|“show your teacher|hand-off card/i, 'Card for your teacher'], [/find where I start/i, 'Take the quick check-up'], [/work I already did/i, 'Paste work from paper'],
    [/press Check\b(?! my)/, 'press Check my work'], [/start on problem 1/i, 'its first problem'], [/'For your teacher'/, 'Card for your teacher'], [/own hints/i, 'built-in hints'], [/'Unlock check'/, 'Questions to unlock']];
  ['src/teacher.js', 'src/cardcode.js', 'src/app.js', 'src/printpack.js', 'src/brief.js'].forEach((f) => {
    const code = read(f), own = strip.blank(code, strip.spans(code)).split('\n');
    OLD.forEach(([re, now]) => { const at = own.findIndex((l) => re.test(l)); ok(at < 0, `step Q14: ${f} says "${now}", never ${re}: line ${at + 1}`); });
  });
  const GUIDES = ['README.md', 'docs/for-teachers.md', 'docs/tryout-guide.md', 'docs/trial-teacher-guide.md', 'docs/hosting.md', 'docs/regents-practice.md', 'docs/screen-reader-checklist.md', 'docs/design-system.md', 'docs/privacy/privacy-review.md', 'docs/privacy/student-progress-decision.md'];
  const GONE = [[/show your\s+teacher"|\*\*show your teacher|hand-off card/i, 'Card for your teacher'], [/tutor view/i, 'Teacher notes'], [/find where I start/i, 'Take the quick check-up'], [/work I already did/i, 'Paste work from paper'],
    [/Run the quick\s+check-up again/, 'Take the quick check-up again'], [/muéstraselo a tu maestro/i, 'Tarjeta para tu maestra o maestro'], [/own hints|own list/i, 'built-in hints'], [/unlock check|unlock with a quick check/i, 'the questions that unlock a skill'],
    [/five[- ]fields?/i, 'six fields: code, problem, outcome, was, mistakes, path']];
  GUIDES.forEach((f) => { const text = read(f); GONE.forEach(([re, now]) => { const m = re.exec(text); ok(!m, `step Q14: ${f} says "${now}", never "${m && m[0]}" (line ${m ? text.slice(0, m.index).split('\n').length : 0})`); }); });
  // a class message has six fields since step E1 (src/classes and server/classes.js FIELDS); the two instruction files say so
  ['CLAUDE.md', '.github/copilot-instructions.md'].forEach((f) => ok(!/five[- ]field/i.test(read(f)), `step Q14: ${f} says a class message has six fields`));
}
fails.slice(0, 40).forEach((f) => console.log('FAIL wording: ' + f));
ok(meaning >= 9 * 9 + 9 * 8 + 9 * 3 + 21, `the meaning questions of the pool, the check-up items, the worked examples and the warm-ups are read (${meaning})`);
console.log(`Wording: ${strings} student-facing strings in English and Spanish, each at most two sentences (${Object.keys(LONGER).length} listed as longer; ${meaning} meaning questions, question and choices), no banned words, lines by number; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
