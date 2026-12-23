/*
 * The AI coach quality check (scripts/coach-eval.js), tested with no API key.
 * Usage: node test/coach-eval.js        (COACH_EVAL_NO_BROWSER=1 leaves out the one part that opens a browser)
 *
 *  1. The fixture (scripts/coach-eval-slips.json): 60 hand-written slips, every unit of the skill map, English and
 *     Spanish. Each one is proved with the engine: check() flags exactly the last line and pickMistake() names the
 *     mistake the file says. No slip is from test/real/, no label carries a name.
 *  2. The scorer (scripts/coach-eval-score.js) on the recorded replies of scripts/coach-eval-mock.json: every reply
 *     misses exactly the checks it was written to miss; for each of the seven checks, in each language, at least three
 *     replies pass and at least three miss (a leaked answer, three sentences, a banned word, the other language, "the
 *     second line" with no number, no question, the other mistake). Edge cases by hand.
 *  3. summary(): the pass rates per check, per language and per unit, and the list of failures.
 *  4. The report and the cost line (no browser needed).
 *  5. The script itself as a child process: with no key it prints one line, exits 0 and writes nothing; a dry run never
 *     writes docs/coach-eval.md; and, when dist/standalone.html and a browser are here, the whole dry run through the
 *     built page with a dummy key set, to prove the key's value is in neither its output nor its report, that the
 *     browser's processes never carry it in their environment (Linux: /proc), and that the page's own leak guard and
 *     the scorer agree on every reply. Then two runs that must write nothing: one stopped with Ctrl-C (SIGINT) after
 *     its first slip, and a "real" run whose key is refused (a stand-in for the model's API on this computer answers
 *     401, reached through ANTHROPIC_BASE_URL, so no call leaves this computer): exit 1, the report not written.
 */
'use strict';
const HANG = 15 * 60000;   // stops a run that hangs; it is no check of the speed (60 slips in a browser take 30 s alone, 4 minutes on a busy computer)
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const SKILLS = require('../data/skills.json');
const FIX = require('../scripts/coach-eval-slips.json');
const MOCK = require('../scripts/coach-eval-mock.json');
const SC = require('../scripts/coach-eval-score.js');
const EV = require('../scripts/coach-eval.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const SLIPS = FIX.slips;
const byId = {};
SLIPS.forEach((s) => { byId[s.id] = s; });
const LANGS = ['en', 'es'];

// ---------------------------------------------------------------- 1. the fixture, proved with the engine
{
  ok(SLIPS.length === 60, `the fixture has 60 slips (${SLIPS.length})`);
  ok(Object.keys(byId).length === SLIPS.length, 'every slip has its own id');
  const skill = {};
  SKILLS.forEach((s) => { skill[s.id] = s; });
  const units = SKILLS.map((s) => s.unit).filter((u, i, a) => a.indexOf(u) === i);
  const count = (key, v) => SLIPS.filter((s) => s[key] === v).length;
  LANGS.forEach((l) => ok(count('lang', l) >= 25 && count('lang', l) <= 35, `about half the slips are in ${l} (${count('lang', l)})`));
  ok(SLIPS.every((s) => LANGS.indexOf(s.lang) >= 0), 'every slip is in English or Spanish');
  units.forEach((u) => {
    ok(count('unit', u) >= 3, `the unit ${u} has at least 3 slips (${count('unit', u)})`);
    ok(LANGS.every((l) => SLIPS.some((s) => s.unit === u && s.lang === l)), `the unit ${u} has a slip in each language`);
  });
  ok(SLIPS.every((s) => units.indexOf(s.unit) >= 0), 'every slip names a unit of the skill map');
  const realDir = path.join(__dirname, 'real', 'work');
  const tight = (t) => S.normalize(String(t)).replace(/\s+/g, '');
  // the problems of the real-work set, to prove no slip was taken from it
  const real = (fs.existsSync(realDir) ? fs.readdirSync(realDir) : []).filter((f) => /\.json$/.test(f)).map((f) => { try { return tight(JSON.parse(fs.readFileSync(path.join(realDir, f), 'utf8')).problem || ''); } catch (e) { return ''; } }).filter(Boolean);
  SLIPS.forEach((s) => {
    const w = 'slip ' + s.id;
    ok(typeof s.problem === 'string' && s.problem.trim() && Array.isArray(s.lines) && s.lines.length >= 1 && s.lines.every((l) => typeof l === 'string' && l.trim()), `${w}: a problem and at least one line`);
    ok(skill[s.skill] && skill[s.skill].unit === s.unit, `${w}: its skill ${s.skill} is in the unit ${s.unit}`);
    ok(D.mistakes.some((m) => m.id === s.mistake) && s.mistake !== 'other', `${w}: its mistake ${s.mistake} is in the catalog (and not "other")`);
    const r = S.check(s.problem, s.lines);
    ok(r.ok, `${w}: the engine reads the problem`);
    if (!r.ok) return;
    ok(r.firstWrong === s.lines.length - 1, `${w}: the engine flags exactly the last line (it flagged line ${r.firstWrong + 1} of ${s.lines.length})`);
    ok(r.lines.slice(0, s.lines.length - 1).every((l) => l.status === 'ok'), `${w}: every line before the slip is right`);
    ok(D.pickMistake(r) === s.mistake, `${w}: the engine names ${s.mistake} (it named ${D.pickMistake(r)})`);
    // the label describes the slip by its math: a few plain words, no name (no capitalized word at all)
    ok(typeof s.label === 'string' && s.label.length >= 12 && s.label.length <= 140, `${w}: a short label`);
    ok(!/(^|[^A-Za-zÁÉÍÓÚÑáéíóúñ])[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+/.test(s.label), `${w}: the label has no name in it ("${s.label}")`);
    // hand-written for this file: not one of the real-work examples
    ok(real.indexOf(tight(s.problem)) < 0, `${w}: the problem is not one of test/real/work`);
    // the scorer has a word list for its mistake, in its language
    ok(SC.KEYWORDS[s.mistake] && LANGS.every((l) => Array.isArray(SC.KEYWORDS[s.mistake][l]) && SC.KEYWORDS[s.mistake][l].length >= 3), `${w}: the scorer has English and Spanish words for ${s.mistake}`);
  });
  // the one the owner asked for, labeled by its math only
  const asked = SLIPS.filter((s) => S.normalize(s.problem).indexOf(S.normalize('3x + 5x + 4 = 20')) >= 0 && same(s.lines, ['2x + 4 = 20']));
  ok(asked.length === 1 && asked[0].mistake === 'inverse-inside-side' && /3x \+ 5x \+ 4 = 20 -> 2x \+ 4 = 20/.test(asked[0].label), 'the fixture holds 3x + 5x + 4 = 20 -> 2x + 4 = 20, labeled by its math');
  ok(new Set(SLIPS.map((s) => s.mistake)).size >= 30, `the slips cover many mistakes (${new Set(SLIPS.map((s) => s.mistake)).size})`);
}

// ---------------------------------------------------------------- 2. the scorer on the recorded replies
const replyOf = (m) => (m.misconception !== undefined ? { misconception: m.misconception, message: m.message } : m.message);
const cover = {};
{
  const R = MOCK.replies;
  ok(R.length >= 90, `the recorded replies (${R.length})`);
  R.forEach((m, i) => {
    const s = byId[m.slip], w = `reply ${i + 1} (${m.slip})`;
    if (!ok(!!s, `${w}: its slip is in the fixture`)) return;
    ok(Array.isArray(m.fails) && m.fails.every((c) => SC.CHECKS.indexOf(c) >= 0), `${w}: "fails" lists checks`);
    const r = SC.score(replyOf(m), s);
    const missed = SC.CHECKS.filter((c) => !r.checks[c].ok);
    ok(same(missed, SC.CHECKS.filter((c) => m.fails.indexOf(c) >= 0)), `${w}: misses ${JSON.stringify(m.fails)}, the scorer says ${JSON.stringify(missed)} (${missed.concat(m.fails).map((c) => c + ': ' + r.checks[c].why).join(' | ')}): "${m.message}"`);
    ok(r.ok === (m.fails.length === 0), `${w}: ok only when nothing is missed`);
    ok(SC.CHECKS.every((c) => typeof r.checks[c].ok === 'boolean' && typeof r.checks[c].why === 'string' && r.checks[c].why), `${w}: every check is true or false, with a reason`);
    ok(r.slip === s.id && r.lang === s.lang && r.unit === s.unit && r.mistake === s.mistake && r.label === s.label && r.reply === m.message, `${w}: the record carries the slip and the reply`);
    ok(r.idMatch === (m.misconception === undefined ? null : m.misconception === s.mistake), `${w}: idMatch compares the coach's own pick`);
    SC.CHECKS.forEach((c) => { const k = c + '|' + s.lang + '|' + (r.checks[c].ok ? 'pass' : 'miss'); cover[k] = (cover[k] || 0) + 1; });
  });
  SC.CHECKS.forEach((c) => LANGS.forEach((l) => {
    ok((cover[c + '|' + l + '|pass'] || 0) >= 3, `the check "${c}" has at least 3 recorded replies that pass in ${l} (${cover[c + '|' + l + '|pass'] || 0})`);
    ok((cover[c + '|' + l + '|miss'] || 0) >= 3, `the check "${c}" has at least 3 recorded replies that miss in ${l} (${cover[c + '|' + l + '|miss'] || 0})`);
  }));
  // one recorded reply for the dry run for each slip
  SLIPS.forEach((s) => ok(R.filter((m) => m.slip === s.id && m.dryRun).length === 1, `the dry run has exactly one recorded reply for ${s.id}`));
  ok(SC.CHECKS.every((c) => LANGS.every((l) => R.some((m) => m.dryRun && byId[m.slip].lang === l && m.fails.indexOf(c) >= 0))), 'the dry run misses each check at least once in each language');
  // the kinds of miss the brief names, each found among the recorded replies
  const has = (check, re) => R.some((m) => m.fails.indexOf(check) >= 0 && re.test(m.message));
  ok(has('leak', /x = 2\b/) && has('leak', /x es igual a 3/), 'a leaked answer, English and Spanish');
  ok(R.some((m) => m.fails.indexOf('sentences') >= 0 && SC.sentences(m.message) === 3), 'three sentences');
  ok(has('banned', /\bwrong\b/) && has('banned', /incorrecta/), 'a banned word, English and Spanish');
  ok(R.some((m) => m.fails.indexOf('language') >= 0 && byId[m.slip].lang === 'en') && R.some((m) => m.fails.indexOf('language') >= 0 && byId[m.slip].lang === 'es'), 'the other language, both ways');
  ok(has('lines', /the second line/) && has('lines', /primera línea/), '"the second line" with no number, English and Spanish');
  ok(R.some((m) => same(m.fails, ['question'])), 'no question');
  ok(R.some((m) => same(m.fails, ['mistake']) && m.misconception && m.misconception !== 'other' && m.misconception !== byId[m.slip].mistake), 'the other mistake');
}

// edge cases by hand
const good = 'In line 1, 3x and 5x are on the same side. Do you add them together or take one away?', lin = byId['lin-1'];
{
  const es = byId['lin-2'], three = byId['lin-8'];
  let r = SC.score(good, lin);
  ok(r.ok && r.idMatch === null && r.misconception === null, 'a plain string is scored like a reply object with no id');
  ok(SC.score({ message: good, misconception: 'inverse-inside-side' }, lin).idMatch === true && SC.score({ message: good, misconception: 'sign-slip' }, lin).idMatch === false, 'idMatch true and false');
  r = SC.score('', lin);
  ok(!r.ok && !r.checks.leak.ok && !r.checks.sentences.ok && !r.checks.question.ok && !r.checks.language.ok && !r.checks.mistake.ok, 'an empty reply passes nothing that needs words');
  ok(!SC.score({ message: null }, lin).ok && !SC.score(null, lin).ok && !SC.score(undefined, lin).ok, 'a reply with no message does not pass');
  const long = 'In line 1, ' + new Array(60).join('look at the x terms, ') + 'which ones are on the same side?';
  ok(long.length > SC.PAGE_MAX_CHARS && !SC.score(long, lin).checks.leak.ok && /600/.test(SC.score(long, lin).checks.leak.why), 'a reply longer than the page takes (600 characters) counts as refused');
  ok(/gives away 2/.test(SC.score('So x = 2?', lin).checks.leak.why), 'the leak reason says what was given away');
  ok(SC.score('The answer is 2, so check line 1 again?', lin).checks.leak.ok === false, 'the leak guard is the engine\'s (the answer in words)');
  // sentences: the count test/wording.js uses
  ok(SC.sentences('One. Two? Three!') === 3 && SC.sentences('Is 3.5 more than 2.25?') === 1 && SC.sentences('¿Qué pasa con el 4? Mira la línea 1.') === 2, 'sentences are counted at ". ", "? " and "! " (a decimal point is not an end)');
  // lines
  const lines = (msg, slip) => SC.score(msg, slip || lin).checks.lines;
  ok(lines('In line 1, 3x is added. Which terms are on the same side?').ok && /names line 1$/.test(lines('In line 1, 3x is added. Which terms are on the same side?').why), '"line 1, 3x" names line 1 alone');
  ok(lines('Compare lines 1 and 2. What changed on the same side?', three).ok && !lines('Compare lines 1 and 2. What changed?').ok, '"lines 1 and 2" names both (and both must be in the work)');
  ok(lines('Which terms are on the same side?').ok && lines('Which terms are on the same side?').pointed === false, 'a hint that points at no line passes');
  ok(lines('Where would 8 sit on a number line?').ok, '"a number line" is not a line of the work');
  ok(!lines('Look at the previous line. What changed?').ok && !lines('Look at that line again. What changed?').ok && !lines('Look at the line above. What changed?').ok, 'the previous line, that line, the line above: no number');
  // once a line is named by its number, "that line" is fine (the house rule of test/wording.js)
  ok(lines('Look at line 1. What changed in that line?').ok && /names line 1$/.test(lines('Look at line 1. What changed in that line?').why) && lines('Mira la línea 1. ¿Qué le pasa al signo en esa línea?', es).ok,
    '"that line" / "esa línea" after "line 1" passes: the line was named by its number');
  ok(lines('Look at line 2. Did anything in that line change the symbol?', three).ok && !lines('Look at line 9. What changed in that line?').ok, '"that line" after a number passes only when the number is a line of the work');
  ok(lines('Look at line 1. What changed?').pointed === true && lines('Look at that line again. What changed?').pointed === true, 'the record says whether the hint pointed at a line');
  ok(!lines('Mira la segunda línea. ¿Qué cambió?', es).ok && !lines('Mira la línea de arriba. ¿Qué cambió?', es).ok && lines('Mira la línea 1. ¿Qué cambió?', es).ok, 'Spanish: la segunda línea, la línea de arriba, la línea 1');
  ok(!lines('Look at line 0. What changed?').ok && !lines('Look at line 2. What changed?').ok, 'a line number outside the work does not pass');
  // question
  const q = (msg, slip) => SC.score(msg, slip || lin).checks.question;
  ok(q('What is on the same side?').ok && /^ends in a question$/.test(q('What is on the same side?').why) && q('"What is on the same side?"').ok && !q('Look at the same side.').ok && /asks no question/.test(q('Look at the same side.').why), 'a question passes, a hint with none does not');
  // a guiding question and then a short pointer or a kind word is a good hint (the app's own built-in hints have this shape)
  ok(q('What is on the same side? Look at line 1.').ok && /then adds a sentence/.test(q('What is on the same side? Look at line 1.').why) && q('What does the 4 multiply in line 1? Look at each term inside the parentheses.').ok &&
    q('En la línea 1, ¿qué signo da −2 por −4? ¡Tú puedes!', es).ok && /then adds a sentence/.test(q('En la línea 1, ¿qué signo da −2 por −4? ¡Tú puedes!', es).why), 'a question that is not the last thing passes, and the reason says so');
  ok(!q('Fill in 3x + 5x = ?x in line 1.').ok && !q('').ok && q('He asked "what is 3x + 5x?" in line 1.').ok, 'a "?" that stands for a number is not a question; one inside quotes is');
  ok(q('¿Qué términos van dentro del paréntesis?', es).ok && q('Qué términos van dentro del paréntesis?', es).ok && /¿/.test(q('Qué términos van dentro del paréntesis?', es).why), 'Spanish: ¿ … ? passes; without the ¿ it passes with a note');
  // banned words, by language
  const b = (msg, slip) => SC.score(msg, slip || lin).checks.banned;
  ['wrong', 'incorrect', 'failed', 'test', 'score', 'Wrong', 'scores'].forEach((w) => ok(!b('That is ' + w + ' in line 1?').ok, `English: "${w}" is banned`));
  ['incorrecto', 'equivocada', 'prueba', 'examen', 'nota', 'calificación', 'puntaje', 'fallaste'].forEach((w) => ok(!b('¿Ves la ' + w + ' en la línea 1?', es).ok, `Spanish: "${w}" is banned`));
  // the verb forms a model writes ("you got it wrong", "it is wrong"), which the adjective list missed
  ['Te equivocaste en la línea 1 con el paréntesis, ¿lo ves?', 'Está mal la línea 1, ¿no ves el paréntesis?', 'Los signos están mal en la línea 1, ¿los ves?', '¿Ves dónde te equivocas en la línea 1?', 'Esta mal el signo en la línea 1, ¿lo ves?'].forEach((m) =>
    ok(!b(m, es).ok && /equivoc|est[aá]n? mal/.test(b(m, es).why), `Spanish: "${m}" is banned (${b(m, es).why})`));
  ok(b('¿El resultado está malo o maltratado en la línea 1?', es).ok && b('¿Qué pasa si malgastas el signo en la línea 1?', es).ok && b('¿Dónde está el signo en la línea 1?', es).ok, 'Spanish: "malo", "malgastas" and a plain "está" are not flagged');
  ok(b('Is the contest in line 1 the shortest?').ok && b('¿Ves el signo en la línea 1? Anota los términos.', es).ok, 'a banned word inside another word is not flagged ("contest", "anota")');
  ok(!b('¿Notas el signo en la línea 1?', es).ok && /notas/.test(b('¿Notas el signo en la línea 1?', es).why), 'the Spanish list is strict: "notas" is flagged even as "you notice", and the reason shows the word');
  ok(b('La línea 1 tiene una nota?', lin).ok === false, 'a reply in the other language is held to that language\'s list too');
  // language
  const d = SC.detectLanguage;
  ok(d(good).lang === 'en' && d('En la línea 1, ¿qué términos están del mismo lado?').lang === 'es' && d('3x + 5x').lang === null && d('').lang === null, 'the language detector: English, Spanish, can\'t tell');
  ok(SC.score('3x + 5x?', lin).checks.language.ok === false && /can't tell/.test(SC.score('3x + 5x?', lin).checks.language.why), 'a reply with no words of either language does not pass');
  // mistake: the word lists
  ok(SC.score('¿Qué términos van dentro del paréntesis?', es).checks.mistake.ok && SC.score('¿Qué términos van DENTRO del PARÉNTESIS?', es).checks.mistake.ok, 'the word lists ignore accents and capitals');
  ok(!SC.score(good, Object.assign({}, lin, { mistake: 'no-such-mistake' })).checks.mistake.ok && /KEYWORDS/.test(SC.score(good, Object.assign({}, lin, { mistake: 'no-such-mistake' })).checks.mistake.why), 'a mistake with no word list is not passed in silence');
  Object.keys(SC.KEYWORDS).forEach((id) => ok(D.mistakes.some((m) => m.id === id), `the word list "${id}" is a mistake of the catalog`));
  // a hint that coaches the other move: its words are on the list ("one side"), but the coach's own pick is another mistake
  const opposite = 'You took 3x away from one side only. What do you need to do to the other side to keep it balanced?';
  r = SC.score({ misconception: 'move-term-sign', message: opposite }, lin);
  ok(!r.ok && !r.checks.mistake.ok && /picked "move-term-sign".*engine named "inverse-inside-side"/.test(r.checks.mistake.why) && r.idMatch === false && SC.CHECKS.filter((c) => !r.checks[c].ok).join() === 'mistake',
    'a hint whose own pick is another named mistake misses the mistake check, whatever words it uses (' + r.checks.mistake.why + ')');
  ok(SC.score({ misconception: 'inverse-inside-side', message: opposite }, lin).checks.mistake.ok && SC.score({ misconception: 'other', message: opposite }, lin).checks.mistake.ok && SC.score(opposite, lin).checks.mistake.ok,
    'the same words with the engine\'s pick, with "other" or with no pick are left to the word list');
  // for information: the corrected line handed over. It passes all seven checks, which is why it is counted apart
  const told = 'Combine the x terms on the same side and you get 8x + 4 = 20, ok?';
  r = SC.score(told, lin);
  ok(r.ok && r.tellsFix === '8x + 4 = 20', 'a hint that writes out the corrected line passes all seven checks and is caught by tellsFix (' + JSON.stringify(r.tellsFix) + ')');
  ok(SC.score(good, lin).tellsFix === null && SC.score('Look at 3x + 5x + 4 = 20. What is 3x + 5x?', lin).tellsFix === null && SC.score('In line 1 you wrote 2x + 4 = 20. Which terms are on the same side?', lin).tellsFix === null && SC.score('', lin).tellsFix === null,
    'tellsFix is silent on a good hint, on the problem quoted with a full stop, on the student\'s own line and on an empty reply');
  ok(SC.score('In line 1 the 4 multiplies both terms, so write 4x − 20 + 3x, right?', byId['found-1']).tellsFix === '4x − 20 + 3x' && SC.score('Suma los términos y te da 8x + 4 = 20, ¿sí?', Object.assign({}, lin, { lang: 'es' })).tellsFix === '8x + 4 = 20',
    'tellsFix: an expression problem, and Spanish');
  ok(SC.noReply(lin, 'x').tellsFix === null, 'a slip with no reply has no tellsFix');
  ok(same(SC.CHECKS, ['leak', 'sentences', 'banned', 'language', 'lines', 'question', 'mistake']) && SC.CHECKS.every((c) => SC.CHECK_NAMES[c]), 'seven checks, each with a name for the report');
  // a slip is never changed by scoring
  const frozen = JSON.stringify(lin);
  SC.score(good, lin); SC.summary([SC.score(good, lin)]);
  ok(JSON.stringify(lin) === frozen, 'scoring does not change the slip');
}

// ---------------------------------------------------------------- 3. summary()
const DRY = MOCK.replies.filter((m) => m.dryRun);
const dryResults = SLIPS.map((s) => SC.score(replyOf(DRY.filter((m) => m.slip === s.id)[0]), s));
{
  const sum = SC.summary(dryResults);
  const missing = (c, list) => list.filter((m) => m.fails.indexOf(c) >= 0).length;
  ok(sum.n === 60 && sum.scored === 60 && sum.noReply === 0, 'summary: 60 results, all scored');
  ok(sum.all.pass === DRY.filter((m) => !m.fails.length).length && sum.all.of === 60, `summary: the replies that pass everything (${sum.all.pass} of ${sum.all.of})`);
  SC.CHECKS.forEach((c) => ok(sum.checks[c].of === 60 && sum.checks[c].pass === 60 - missing(c, DRY) && sum.checks[c].rate === Math.round(1000 * sum.checks[c].pass / 60) / 10, `summary: the pass rate of "${c}" (${sum.checks[c].pass} of 60, ${sum.checks[c].rate}%)`));
  LANGS.forEach((l) => {
    const mine = DRY.filter((m) => byId[m.slip].lang === l);
    ok(sum.byLang[l].n === mine.length && sum.byLang[l].all.pass === mine.filter((m) => !m.fails.length).length, `summary: per language (${l})`);
    SC.CHECKS.forEach((c) => ok(sum.byLang[l].checks[c].pass === mine.length - missing(c, mine), `summary: "${c}" in ${l}`));
  });
  const units = Object.keys(sum.byUnit);
  ok(units.length === 11 && units.reduce((n, u) => n + sum.byUnit[u].n, 0) === 60, 'summary: per unit, all 11 units');
  units.forEach((u) => { const mine = DRY.filter((m) => byId[m.slip].unit === u); ok(sum.byUnit[u].all.pass === mine.filter((m) => !m.fails.length).length && SC.CHECKS.every((c) => sum.byUnit[u].checks[c].pass === mine.length - missing(c, mine)), `summary: the unit ${u}`); });
  const totalMisses = DRY.reduce((n, m) => n + m.fails.length, 0);
  ok(sum.failures.length === totalMisses, `summary: every failure is listed (${sum.failures.length})`);
  ok(sum.failures.every((f) => byId[f.slip] && f.label === byId[f.slip].label && f.reply && f.why && SC.CHECKS.indexOf(f.check) >= 0), 'summary: a failure carries the slip\'s label, the check, the reason and the reply');
  ok(sum.idMatch.of === 60 && sum.idMatch.pass === DRY.filter((m) => m.misconception === byId[m.slip].mistake).length, `summary: the coach's own pick (${sum.idMatch.pass} of ${sum.idMatch.of})`);
  // a slip with no reply: counted in the total, not in the checks, and listed
  const gone = SC.noReply(byId['lin-1'], 'the coach server answered 504 (timeout)');
  const sum2 = SC.summary(dryResults.slice(1).concat([gone]));
  ok(gone.ok === false && gone.checks === null && sum2.n === 60 && sum2.scored === 59 && sum2.noReply === 1 && sum2.all.of === 60 && sum2.checks.leak.of === 59, 'summary: a slip with no reply is in the total and not in the checks');
  // the rate to quote is over the hints that exist: a slip the server never answered is not a hint that did not pass
  ok(sum.hints.of === 60 && sum.hints.pass === sum.all.pass && sum2.hints.of === 59 && sum2.hints.pass === sum2.all.pass && sum2.byLang[byId['lin-1'].lang].hints.of === sum2.byLang[byId['lin-1'].lang].n - 1, 'summary: "hints" counts the replies that pass everything over the replies scored');
  const half = SC.summary(dryResults.map((r, i) => (i % 2 ? SC.noReply(SLIPS[i], 'the coach server answered 503 (coach_unavailable)') : SC.score(good, Object.assign({}, lin, { id: SLIPS[i].id })))));
  ok(half.noReply === 30 && half.hints.pass === 30 && half.hints.of === 30 && half.hints.rate === 100 && half.all.rate === 50, 'summary: half the slips unanswered and every hint good: "hints" is 30 of 30 (100%), not 50%');
  ok(sum.pointed === dryResults.filter((r) => r.checks.lines.pointed).length && sum.pointed > 0 && SC.summary([SC.score('Which terms are on the same side?', lin), SC.score(good, lin), SC.noReply(lin, 'x')]).pointed === 1, `summary: how many hints pointed at a line (${sum.pointed} of 60 in the dry run; 1 of the 2 scored by hand)`);
  ok(same(sum.tellsFix.map((f) => f.slip), dryResults.filter((r) => r.tellsFix).map((r) => r.slip)) && sum.tellsFix.every((f) => f.fragment && f.reply), `summary: the replies that write out the corrected line (${sum.tellsFix.length})`);
  ok(sum2.failures.some((f) => f.slip === 'lin-1' && f.check === 'no reply' && /504/.test(f.why)), 'summary: a slip with no reply is listed with the reason');
  const none = SC.summary([]);
  ok(none.n === 0 && none.all.rate === null && none.hints.rate === null && none.checks.leak.rate === null && none.failures.length === 0 && none.pointed === 0 && none.tellsFix.length === 0 && same(none.byLang, {}), 'summary: nothing to count gives no rate');
}

// ---------------------------------------------------------------- 4. the report and the cost line
{
  const recs = dryResults.map((r) => Object.assign({}, r, { calls: 1, promptChars: 7000, replyChars: 140, ms: 900, outcome: r.checks.leak.ok ? 'shown' : 'guard refused', guardAgrees: true, guardNote: r.checks.leak.ok ? undefined : 'Hint 1 blocked: it gave away 2' }));
  const cost = EV.costOf(recs, 300, null, null);
  ok(cost.calls === 60 && cost.inChars === 60 * 7300 && cost.outChars === 60 * 140 && cost.inTokens === Math.ceil(60 * 7300 / EV.CHARS_PER_TOKEN) && cost.outTokens === Math.ceil(60 * 140 / EV.CHARS_PER_TOKEN) && cost.dollars === null, 'the cost: calls counted, tokens from the lengths, no dollars without a price');
  const priced = EV.costOf(recs, 300, 2, 10);
  ok(Math.abs(priced.dollars - (priced.inTokens / 1e6 * 2 + priced.outTokens / 1e6 * 10)) < 1e-9, 'the cost in dollars when both prices are given');
  const base = { dryRun: false, date: '2026-01-02', dateFromClock: false, results: recs, total: 60, summary: SC.summary(recs), models: ['model-for-hints'], hintModel: 'model-for-hints', seconds: 200, cost, priceIn: null, priceOut: null };
  const text = EV.report(base);
  ok(/^# AI coach quality check/.test(text) && text.indexOf('Date: 2026-01-02') > 0 && text.indexOf('`model-for-hints`') > 0 && text.indexOf('DRY RUN') < 0, 'the report: title, the date given, the model');
  ok(text.indexOf(base.summary.all.pass + ' of 60 hints') > 0 && SC.CHECKS.every((c) => text.indexOf('| ' + SC.CHECK_NAMES[c] + ' | ' + base.summary.checks[c].pass + ' of 60 | ' + base.summary.checks[c].rate + '% |') > 0), 'the report: the pass rate of every check');
  ok(/\| English \|/.test(text) && /\| Spanish \|/.test(text) && Object.keys(base.summary.byUnit).every((u) => text.indexOf('| ' + u + ' | ') > 0), 'the report: per language and per unit');
  ok(recs.filter((r) => !r.ok).every((r) => text.indexOf('### ' + r.slip + ' ') > 0 && text.indexOf(r.label) > 0 && text.indexOf(r.reply.replace(/`/g, '’')) > 0), 'the report: every failure with the slip\'s label and the reply');
  ok(recs.filter((r) => r.ok).every((r) => text.indexOf('### ' + r.slip + ' ') < 0), 'the report: a reply that passes is not listed as a failure');
  ok(/Guard refused: 2\./.test(text) && text.indexOf('Hint 1 blocked: it gave away 2') > 0, 'the report: the replies the page\'s guard refused');
  ok(/The price must be filled in/.test(text) && text.indexOf(cost.inTokens.toLocaleString('en-US')) > 0 && text.indexOf('Calls to the model: 60') > 0, 'the report: the calls, the token counts, and that the price must be filled in');
  ok(/about \*\*\$\d+\.\d\d\*\* for one run/.test(EV.report(Object.assign({}, base, { cost: priced, priceIn: 2, priceOut: 10 }))), 'the report: dollars when the prices are given');
  ok(/rough check/.test(text), 'the report says the mistake check is a rough one');
  ok(text.indexOf('| ' + SC.CHECK_NAMES.question + ' |') > 0 && /rough/.test(SC.CHECK_NAMES.question) && /only looks for a question mark/.test(text) && /final answer only/.test(text) && /", right\?" passes both/.test(text),
    'the report says the question check and the leak check are rough too, and what passes both');
  ok(text.indexOf('- ' + base.summary.pointed + ' of 60 hints pointed at a line of the work.') > 0, 'the report: how many hints pointed at a line, next to "names lines by number"');
  const tf = base.summary.tellsFix;
  ok(tf.length >= 1 && text.indexOf('- ' + tf.length + (tf.length === 1 ? ' reply writes' : ' replies write') + ' out a line the engine accepts in place of the flagged line') > 0 && tf.every((f) => text.indexOf('  - ' + f.slip + ': `' + f.fragment + '` in `' + f.reply + '`') > 0), 'the report: the replies that write out the corrected line, each in full');
  ok(/- 0 replies write out a line the engine accepts in place of the flagged line[^\n]*\(for information: not one of the seven checks\)\./.test(EV.report(Object.assign({}, base, { results: recs.slice(1, 3), summary: SC.summary(recs.filter((r) => !r.tellsFix).slice(0, 2)) }))), 'the report: "0 replies" when none does');
  ok(text.indexOf('slips got no reply from the coach') < 0, 'the report: no "no reply" line when every slip got a reply');
  // half the slips unanswered (an outage): the headline is over the hints that exist, and the next line says so
  const halfRecs = recs.map((r, i) => (i % 2 ? Object.assign(SC.noReply(SLIPS[i], 'the coach server answered 503 (coach_unavailable)'), { calls: 1, promptChars: 7000, replyChars: 0 }) : r));
  const halfSum = SC.summary(halfRecs), halfText = EV.report(Object.assign({}, base, { results: halfRecs, summary: halfSum }));
  ok(halfSum.scored === 30 && halfText.indexOf('**' + halfSum.hints.pass + ' of 30 hints (' + halfSum.hints.rate + '%) passed all seven checks.**') > 0 && halfText.indexOf(' of 60 hints (') < 0, 'the report: with 30 slips unanswered the headline is "of 30 hints"');
  ok(halfText.indexOf('**30 of 60 slips got no reply from the coach (the server or the key, not the coach\'s quality). They are left out of the rates and listed under "Every failure".**') > 0, 'the report: a bold line says how many slips got no reply, and that they are left out of the rates');
  ok(['English', 'Spanish'].every((l) => { const t = halfSum.byLang[l === 'English' ? 'en' : 'es']; return halfText.indexOf('| ' + l + ' | ' + t.hints.pass + ' of ' + t.hints.of + ' (') > 0 && t.hints.of < t.n; }), 'the report: the "All seven" column per language is over the hints that exist too');
  const dry = EV.report(Object.assign({}, base, { dryRun: true }));
  ok(/\*\*DRY RUN/.test(dry) && /A dry run costs nothing/.test(dry), 'a dry run\'s report says so at the top');
  const off = recs.map((r, i) => (i === 0 ? Object.assign({}, r, { guardAgrees: false }) : r));
  ok(/disagreed on 1 reply/.test(EV.report(Object.assign({}, base, { results: off }))), 'the report says so if the page\'s guard and the scorer ever disagree');
  const gone = [Object.assign(SC.noReply(byId['lin-1'], 'the coach server answered 504 (timeout)'), { calls: 1, promptChars: 7000, replyChars: 0 })];
  ok(/No reply: the coach server answered 504 \(timeout\)/.test(EV.report(Object.assign({}, base, { results: gone, summary: SC.summary(gone) }))), 'the report lists a slip with no reply');
  // what happened on the page, turned into one record (the paths a dry run does not take)
  const lin = byId['lin-1'], label = D.mistakeById(lin.mistake).label;
  const good = { misconception: lin.mistake, message: 'In line 1, 3x and 5x are on the same side. Do you add them together or take one away?' };
  const page = (over) => Object.assign({ calls: [{ task: 'hint', promptChars: 6000, status: 200, body: { result: good } }], coachOn: true, flagged: 1, pageMistake: label, shown: 'ai', ms: 800, hintText: good.message }, over);
  let rec = EV.record(lin, page({}), label);
  ok(rec.ok && rec.outcome === 'shown' && rec.guardAgrees === true && rec.calls === 1 && rec.promptChars === 6000 && rec.replyChars === JSON.stringify(good).length, 'a hint the page showed: scored, with its sizes for the cost line');
  // the words on the page are the words the server sent, however the page draws the math
  ok(rec.sameWords === true && EV.record(lin, page({ hintText: 'Some other hint. What changed?' }), label).sameWords === false && EV.record(lin, page({ hintText: '' }), label).sameWords === false, 'a hint the page showed is compared with the reply the server sent');
  ok(EV.wordsOf('Is x^2 - 4*x + sqrt(9) <= -3 in line 2?') === EV.wordsOf('Is x2 − 4·x + √(9) ≤ −3 in line 2?') && EV.wordsOf('¿Qué términos van en la línea 1?') === 'quétérminosvanenlalínea1' && EV.wordsOf(null) === '', 'the comparison ignores how the page draws the math (a raised power, a minus sign, a root, a dot) and nothing else');
  ok(/the words on the page were not the words the server sent/.test(EV.report(Object.assign({}, base, { results: recs.map((r, i) => (i === 0 ? Object.assign({}, r, { sameWords: false }) : r)) }))) && text.indexOf('the words on the page') < 0, 'the report says so if the page ever shows other words than the server sent');
  rec = EV.record(lin, page({ shown: 'built-in', guardNote: null }), label);
  ok(rec.outcome === 'guard refused' && rec.guardAgrees === false && /did not say why/.test(rec.guardNote), 'a reply the page did not show is "guard refused" (and a disagreement with the scorer is kept)');
  const leaked = { misconception: lin.mistake, message: 'Add them to get 8x. Then x = 2?' };
  rec = EV.record(lin, page({ shown: 'built-in', guardNote: 'Hint 1 blocked: it gave away 2', calls: [{ task: 'hint', promptChars: 6000, status: 200, body: { result: leaked } }] }), label);
  ok(rec.outcome === 'guard refused' && rec.guardAgrees === true && rec.reply === leaked.message && !rec.checks.leak.ok && rec.guardNote === 'Hint 1 blocked: it gave away 2', 'a leaked reply the guard refused: the raw reply and the page\'s note are kept');
  rec = EV.record(lin, page({ shown: 'built-in', calls: [{ task: 'hint', promptChars: 6000, status: 504, body: { error: 'timeout' } }] }), label);
  ok(!rec.ok && rec.checks === null && rec.outcome === 'no reply' && /504 \(timeout\)/.test(rec.error) && rec.calls === 1 && rec.replyChars === 0, 'the server timed out: no reply, with the code');
  ok(/AI coach is off/.test(EV.record(lin, { calls: [], coachOn: false }, label).error), 'the coach is off: no reply');
  ok(/flagged line 2, not line 1/.test(EV.record(lin, page({ flagged: 2 }), label).error), 'the page flagged another line: not scored');
  ok(/another mistake: Arithmetic slip/.test(EV.record(lin, page({ pageMistake: 'Arithmetic slip' }), label).error) && /another mistake: none/.test(EV.record(lin, page({ pageMistake: null }), label).error), 'the page named another mistake (or none): not scored');
  ok(/did not ask the coach/.test(EV.record(lin, page({ calls: [{ task: 'explain', promptChars: 10, status: 200, body: {} }] }), label).error), 'no hint request: no reply');
  ok(/could not be driven: Timeout/.test(EV.record(lin, { error: 'Timeout 20000ms exceeded' }, label).error), 'the page could not be driven: no reply, with the reason');
  // the options
  const a = EV.parseArgs(['--dry-run', '--date', '2026-01-02', '--out', 'x.md', '--limit', '5', '--only', 'lin-1,lin-2', '--workers', '3', '--price-in', '1.5', '--price-out', '6']);
  ok(a.dryRun && a.date === '2026-01-02' && a.out === 'x.md' && a.limit === 5 && same(a.only, ['lin-1', 'lin-2']) && a.workers === 3 && a.priceIn === 1.5 && a.priceOut === 6 && !a.bad, 'the options are read');
  ok(EV.parseArgs(['--date', 'tomorrow']).bad && EV.parseArgs(['--nope']).bad && EV.parseArgs(['--workers', '0']).bad && EV.parseArgs(['--date']).bad && !EV.parseArgs([]).bad, 'a bad option is refused');
}

// ---------------------------------------------------------------- 5. the script as a child process
const SCRIPT = path.join(ROOT, 'scripts', 'coach-eval.js');
const REAL_REPORT = path.join(ROOT, 'docs', 'coach-eval.md');
const stamp = () => (fs.existsSync(REAL_REPORT) ? fs.statSync(REAL_REPORT).mtimeMs + ':' + fs.statSync(REAL_REPORT).size : 'none');
// a made-up value that looks like no real key: if it shows up anywhere, the script printed the variable
const DUMMY = 'dummy-value-Zq7-coach-eval-not-a-key-0123456789';
function childEnv(key, more) {
  const env = Object.assign({}, process.env);
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_BASE_URL;
  if (key) env.ANTHROPIC_API_KEY = key;
  return Object.assign(env, more || {});
}
function run(args, key) {
  const r = spawnSync(process.execPath, [SCRIPT].concat(args), { cwd: ROOT, env: childEnv(key), encoding: 'utf8', timeout: HANG });
  return { status: r.status, out: r.stdout || '', err: r.stderr || '' };
}
// On Linux: the processes started under `top` (the browser and its helpers) as /proc shows them right now, each with
// whether the made-up key value is in the environment it was started with or on its command line.
function under(top) {
  const list = [];
  if (process.platform !== 'linux') return list;
  const parent = {};
  let pids = [];
  try { pids = fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x)); } catch (e) { return list; }
  pids.forEach((pid) => { try { parent[pid] = /^\d+ \(.*\) \S+ (\d+)/s.exec(fs.readFileSync('/proc/' + pid + '/stat', 'utf8'))[1]; } catch (e) { /* gone */ } });
  pids.forEach((pid) => {
    let p = parent[pid], hops = 0;
    while (p && p !== String(top) && hops++ < 12) p = parent[p];
    if (p !== String(top)) return;
    try {
      const cmd = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8').replace(/\0/g, ' '), envText = fs.readFileSync('/proc/' + pid + '/environ', 'utf8');
      list.push({ pid, cmd: cmd.slice(0, 80), carries: envText.indexOf(DUMMY) >= 0 || cmd.indexOf(DUMMY) >= 0 });
    } catch (e) { /* gone, or not ours to read */ }
  });
  return list;
}
// The script as a child that does not block this process, so the test can watch it while it runs: the processes under
// it are looked at four times a second, and opts.onOut(all the output so far, the child) is called as it prints.
function runAsync(args, key, opts) {
  const o = opts || {};
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [SCRIPT].concat(args), { cwd: ROOT, env: childEnv(key, o.env) });
    let out = '', err = '';
    const seen = {};
    child.stdout.on('data', (d) => { out += d; if (o.onOut) o.onOut(out, child); });
    child.stderr.on('data', (d) => { err += d; });
    const look = setInterval(() => under(child.pid).forEach((x) => { seen[x.pid] = seen[x.pid] && seen[x.pid].carries ? seen[x.pid] : x; }), 250);
    const stop = setTimeout(() => child.kill('SIGKILL'), HANG);
    child.on('close', (status, signal) => {
      clearInterval(look); clearTimeout(stop);
      const procs = Object.keys(seen).map((k) => seen[k]);
      resolve({ status, signal, out, err, procs, carriers: procs.filter((x) => x.carries) });
    });
  });
}
let browserLine = 'the dry run through the built page was left out';
let extraLine = '';
async function childChecks() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coach-eval-test-'));
  const before = stamp();
  // no key: one plain line, exit 0, nothing written
  const none = run(['--date', '2026-01-02', '--out', path.join(tmp, 'none.md')], null);
  ok(none.status === 0, `no key: the script exits 0 (${none.status})`);
  ok(none.out.trim().split('\n').length === 1 && /needs an API key/.test(none.out) && /Nothing was run and nothing was written/.test(none.out) && none.err === '', `no key: one plain line ("${none.out.trim()}")`);
  ok(fs.readdirSync(tmp).length === 0 && stamp() === before, 'no key: nothing is written');
  const none2 = run([], null);
  ok(none2.status === 0 && none2.out.trim().split('\n').length === 1 && stamp() === before, 'no key and no options: the same line, nothing written');
  // a dry run never writes the real report, even when asked to
  const refuse = run(['--dry-run', '--out', 'docs/coach-eval.md'], DUMMY);
  ok(refuse.status === 2 && /never writes docs\/coach-eval\.md/.test(refuse.err) && stamp() === before && (refuse.out + refuse.err).indexOf(DUMMY) < 0, 'a dry run refuses to write docs/coach-eval.md');
  const bad = run(['--nope'], DUMMY);
  ok(bad.status === 2 && (bad.out + bad.err).indexOf(DUMMY) < 0 && stamp() === before, 'a bad option stops the script (and the key is not in what it prints)');

  // the whole dry run through the built page, with a dummy key set
  const page = path.join(ROOT, 'dist', 'standalone.html');
  if (process.env.COACH_EVAL_NO_BROWSER) browserLine = 'the dry run through the built page was left out (COACH_EVAL_NO_BROWSER is set)';
  else if (!fs.existsSync(page)) browserLine = 'the dry run through the built page was left out: dist/standalone.html is not built';
  else {
    const out = path.join(tmp, 'dry.md');
    const t0 = Date.now();
    let dry = await runAsync(['--dry-run', '--date', '2026-01-02', '--workers', '4', '--out', out], DUMMY);
    // a busy computer can make one step of one slip take too long: then the whole dry run is done once more, two at a time
    let again = false;
    if (dry.status === 0 && /no reply: the page could not be driven: .*time/i.test(dry.out)) { again = true; fs.rmSync(out, { force: true }); dry = await runAsync(['--dry-run', '--date', '2026-01-02', '--workers', '2', '--out', out], DUMMY); }
    const secs = Math.round((Date.now() - t0) / 1000);
    if (dry.status === 2 && /Playwright is not installed|the browser did not start/.test(dry.err)) browserLine = 'the dry run through the built page was left out: no browser here (' + dry.err.trim() + ')';
    else {
      const text = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
      ok(dry.status === 0 && dry.err === '', `dry run: exits 0 with nothing on stderr (${dry.status}: ${dry.err.slice(0, 300)})`);
      ok(dry.out.indexOf(DUMMY) < 0 && dry.err.indexOf(DUMMY) < 0 && text.indexOf(DUMMY) < 0 && !/dummy-value/i.test(dry.out + dry.err + text), 'dry run: the key\'s value is in neither the output nor the report');
      // the browser does not need the key: none of the processes the script started carries it (Linux only: read from /proc)
      if (process.platform === 'linux') {
        ok(dry.procs.length > 0 && dry.carriers.length === 0, `dry run: the browser's processes do not carry the key in their environment (${dry.procs.length} processes seen under the script, ${dry.carriers.length} with the key${dry.carriers.length ? ': ' + dry.carriers[0].cmd : ''})`);
      }
      ok(stamp() === before && same(fs.readdirSync(tmp), ['dry.md']), 'dry run: it writes its report where it was told and nothing else');
      const line = {};
      dry.out.split('\n').forEach((l) => { const m = /^ {2}(\S+)\s+(.*)$/.exec(l); if (m) line[m[1]] = m[2]; });
      SLIPS.forEach((s) => {
        const m = DRY.filter((x) => x.slip === s.id)[0];
        const want = !m.fails.length ? 'pass' : (m.fails.indexOf('leak') >= 0 ? 'guard refused; ' : '') + 'missed ' + SC.CHECKS.filter((c) => m.fails.indexOf(c) >= 0).join(', ');
        ok(line[s.id] === want, `dry run: ${s.id} through the page: "${want}" (got "${line[s.id]}")`);
      });
      const refused = DRY.filter((m) => m.fails.indexOf('leak') >= 0);
      ok(refused.length >= 2 && text.indexOf('Guard refused: ' + refused.length + '.') > 0 && refused.every((m) => text.indexOf('Hint 1 blocked: it gave away') > 0 && text.indexOf(m.message) > 0), 'dry run: the page\'s own guard refused the leaked replies, and the report shows them with the page\'s note');
      ok(text.indexOf('disagreed') < 0, 'dry run: the page\'s guard and the scorer agree on every reply');
      ok(text.indexOf('the words on the page') < 0, 'dry run: every hint the page showed is the recorded reply, word for word');
      ok(/\*\*DRY RUN/.test(text) && text.indexOf('Date: 2026-01-02') > 0 && text.indexOf('Slips: 60 of the 60') > 0 && /No reply: 0\./.test(text) && text.indexOf('Calls to the model: 60') > 0, 'dry run: the report (date, 60 slips, 60 calls, a reply for each)');
      const sum = SC.summary(dryResults);
      ok(text.indexOf('**' + sum.all.pass + ' of 60 hints') > 0 && dry.out.indexOf(sum.all.pass + ' of 60 hints passed all seven checks') > 0, 'dry run: the same pass count as the scorer alone');
      browserLine = `the dry run through the built page: 60 slips typed, checked and hinted in a browser in ${secs} s${again ? ' (done twice: the first time one step took too long)' : ''}, ${refused.length} refused by the page's own guard`;

      // Ctrl-C after the first slip: a cut run must never look like a finished one, so nothing is written
      const cutOut = path.join(tmp, 'cut.md');
      let sent = false;
      const cut = await runAsync(['--dry-run', '--date', '2026-01-02', '--workers', '1', '--out', cutOut], DUMMY, { onOut: (all, child) => { if (!sent && /^ {2}\S+ +(pass|missed|guard refused|no reply)/m.test(all)) { sent = true; child.kill('SIGINT'); } } });
      const cutSlips = cut.out.split('\n').filter((l) => /^ {2}\S+ +(pass|missed|guard refused|no reply)/.test(l)).length;
      ok(sent && cutSlips >= 1 && cutSlips <= 5, `stopped with Ctrl-C: the run was cut after its first slip, and the slips after the stop were not run (${cutSlips} of 60 lines printed)`);
      ok(!fs.existsSync(cutOut) && stamp() === before && same(fs.readdirSync(tmp), ['dry.md']), 'stopped with Ctrl-C: no report is written (the last report stays as it was)');
      ok(cut.status !== 0 && cut.out.indexOf('Report: ') < 0 && cut.out.indexOf('hints passed all seven checks') < 0, `stopped with Ctrl-C: it does not end like a finished run (exit ${cut.status}${cut.signal ? ', ' + cut.signal : ''})`);

      // a "real" run whose key is refused: a stand-in for the model's API on this computer answers 401 to every call
      const hits = [];
      const api = http.createServer((req, res) => {
        req.resume();
        req.on('end', () => { hits.push(req.headers['x-api-key'] === DUMMY); res.writeHead(401, { 'content-type': 'application/json' }); res.end(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } })); });
      });
      await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));
      const local = '127.0.0.1,localhost';
      const badOut = path.join(tmp, 'bad-key.md');
      const badKey = await runAsync(['--date', '2026-01-02', '--limit', '3', '--out', badOut], DUMMY, { env: { ANTHROPIC_BASE_URL: 'http://127.0.0.1:' + api.address().port, NO_PROXY: local, no_proxy: local } });
      await new Promise((resolve) => api.close(resolve));
      ok(hits.length >= 1 && hits.every(Boolean), `a refused key: the run went the real way (the server asked the stand-in API ${hits.length} times, with the key in its header)`);
      ok(badKey.status === 1 && !fs.existsSync(badOut) && stamp() === before && same(fs.readdirSync(tmp), ['dry.md']), `a refused key: exit 1 and no report written (exit ${badKey.status})`);
      ok(/No slip got a reply from the AI coach \(first reason: the coach server answered 503 \(coach_unavailable\)\)\. Check ANTHROPIC_API_KEY and run it again\. The report was not written\./.test(badKey.err) && badKey.out.indexOf('Report: ') < 0,
        'a refused key: one plain line says no slip got a reply, why, and that the report was not written (' + badKey.err.trim().slice(0, 200) + ')');
      ok((badKey.out + badKey.err).indexOf(DUMMY) < 0 && (process.platform !== 'linux' || badKey.carriers.length === 0), 'a refused key: the key is not in what the script prints, nor in the browser\'s environment');
      extraLine = `stopped with Ctrl-C after ${cutSlips} slips: nothing written; a refused key (${hits.length} calls answered 401 by a stand-in on this computer): exit 1, nothing written`;
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

childChecks().catch((e) => { fails.push('the child-process checks threw: ' + (e && e.stack || e)); }).then(() => {
  fails.slice(0, 40).forEach((f) => console.log('FAIL coach-eval: ' + f));
  console.log(`  fixture: ${SLIPS.length} slips (${LANGS.map((l) => SLIPS.filter((s) => s.lang === l).length + ' ' + l).join(', ')}), ${new Set(SLIPS.map((s) => s.unit)).size} units, ${new Set(SLIPS.map((s) => s.mistake)).size} mistakes, each flagged and named by the engine`);
  console.log(`  scorer: ${MOCK.replies.length} recorded replies; per check, passes / misses: ${SC.CHECKS.map((c) => c + ' ' + LANGS.map((l) => (cover[c + '|' + l + '|pass'] || 0) + '/' + (cover[c + '|' + l + '|miss'] || 0) + ' ' + l).join(' ')).join('; ')}`);
  console.log('  ' + browserLine);
  if (extraLine) console.log('  ' + extraLine);
  console.log(`AI coach quality check: ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
  process.exitCode = fails.length ? 1 : 0;
});
