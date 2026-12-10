/*
 * The glossary behind "math words you can tap" (six improvements, Part 1, item 2), in Node.
 * Usage: node test/glossary.js
 *
 *  1. data/glossary.json: every term has an id, the word, a one-sentence meaning and an example in English and Spanish;
 *     every string keeps the wording rules of test/wording.js (short, no banned words in either language, and for
 *     these new strings never "test" or "score" either); a meaning is words only (no numbers to give away); the math
 *     of the Spanish example is the math of the English one; "range" has its two entries; about 40 terms, the owner's
 *     list among them.
 *  2. mark(): hand cases in English and Spanish (first time only, the limit per block, the longest term first, plurals,
 *     capitals and accents, never inside "3x", a number or math, the two meanings of range, everyday uses of a word,
 *     instruction words give way, a shared "seen" record).
 *  3. mark() over everything students read (every bank problem, story, hint, skill description, string, example,
 *     check-up item and warm-up, both languages): never throws, the pieces join back to the text exactly, at most
 *     perBlock terms, each term once, every marked piece is a form of its term standing as a whole word. Plus odd
 *     input (cut-off texts, symbols only, very long lines).
 *  4. safeExample() and safeEntry() against every bank problem: an example that is returned passes the leak guard in
 *     both languages (checked again here, directly), also with its letter changed to the problem's letter, and does
 *     not look like the problem; a problem whose answer is a word or a choice gets no example for any term, whatever
 *     its answer; a meaning never fails the leak guard elsewhere. The numbers are printed.
 *  5. scripts/glossary-count.js: every often-used candidate is in the glossary or has a stated reason; the ten
 *     most-used words that are not everyday words are all in.
 *  6. src/glossary.js is plain ES5 with no DOM, storage, clock or network; the config section is there.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('../src/glossary.js');
const DATA = require('../data/glossary.json');
const CONFIG = require('../src/steps-config.js');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const COUNT = require('../scripts/glossary-count.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
function eq(got, want, what) { return ok(JSON.stringify(got) === JSON.stringify(want), `${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); }

// ---------------------------------------------------------------- the wording rules (the small helpers of test/wording.js)
const sentences = (s) => String(s).replace(/[”"«»]/g, '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
const BANNED = /\b(wrong|incorrect|failed|incorrecto|incorrecta|equivocad[oa]s?|mal hecho|fallaste|fallido)\b/i;
const BANNED_ES = /\b(prueba|pruebas|examen|exámenes|examenes|nota|notas|calificación|calificaciones|puntaje|puntajes)\b/i;
const BANNED_NEW = /\b(test|tests|score|scores)\b/i;   // every new English string of the six improvements
const VAGUE_LINE = /\b(the previous|the earlier|the later|the last|the above|a previous|an earlier) (line|step)\b/i;
const VAGUE_LINE_ES = /\b(la anterior|la última|la línea anterior)\b/i;
const mathOf = (x) => (String(x).match(/[0-9=+−±√²³<>≤≥÷×·()]/g) || []).join('');   // as test/strings-selftest.js
function wording(where, text, lang, max) {
  ok(typeof text === 'string' && text.trim().length > 0, `${where}: missing`);
  if (typeof text !== 'string') return;
  ok(sentences(text) <= max, `${where}: ${sentences(text)} sentences (at most ${max}): "${text}"`);
  ok(!BANNED.test(text) && !BANNED_ES.test(text) && !BANNED_NEW.test(text), `${where}: a banned word: "${text}"`);
  ok(!(lang === 'es' ? VAGUE_LINE_ES : VAGUE_LINE).test(text), `${where}: names a line without its number: "${text}"`);
  ok(text === text.trim() && !/\s\s/.test(text), `${where}: stray spaces: "${text}"`);
  ok(/[.!?…]$/.test(text), `${where}: ends without a full stop: "${text}"`);
  ok(text.split(/\s+/).length <= 30, `${where}: more than 30 words: "${text}"`);
}

// ---------------------------------------------------------------- 1. the file
const terms = DATA.terms, ids = terms.map((t) => t.id);
ok(terms.length >= 36 && terms.length <= 48, `about 40 terms (${terms.length})`);
ok(new Set(ids).size === ids.length, 'every id once');
eq(G.ids(), ids, 'ids() lists the file\'s terms in order');
// the owner's list (SPEC Part 1, item 2)
const OWNER = ['term', 'like-terms', 'coefficient', 'constant', 'variable', 'expression', 'equation', 'inequality', 'solution', 'distribute',
  'factor', 'product', 'sum', 'difference', 'quotient', 'exponent', 'square-root', 'slope', 'y-intercept', 'function', 'domain',
  'range-function', 'input', 'output', 'linear', 'exponential', 'quadratic', 'vertex', 'zero', 'system', 'mean', 'median', 'range-data',
  'interquartile-range', 'outlier', 'correlation'];
OWNER.forEach((id) => ok(ids.indexOf(id) >= 0, `the owner's list: "${id}" is in the glossary`));
terms.forEach((t) => {
  ok(/^[a-z][a-z-]*$/.test(t.id), `${t.id}: the id is lower-case words joined by "-"`);
  ok(t.when === undefined || t.when === 'data' || t.when === 'other', `${t.id}: "when" is data or other`);
  ok(t.basic === undefined || t.basic === true, `${t.id}: "basic" is true or left out`);
  ['en', 'es'].forEach((lg) => {
    const L = t[lg], w = `${t.id} ${lg}`;
    if (!ok(L && typeof L === 'object', `${w}: has the language`)) return;
    ok(typeof L.word === 'string' && L.word.trim() === L.word && L.word.length > 1, `${w}: a word`);
    ok(Array.isArray(L.forms) && L.forms.every((f) => typeof f === 'string' && f.trim() === f && f.length > 1), `${w}: forms is a list of words`);
    ok(new Set([L.word].concat(L.forms).map(G.fold)).size === L.forms.length + 1, `${w}: no form twice`);
    wording(w + ' meaning', L.meaning, lg, 1);
    wording(w + ' example', L.example, lg, 2);
    ok(!/[0-9=<>≤≥]/.test(L.meaning || ''), `${w}: the meaning is words only, no numbers or math: "${L.meaning}"`);
    ok(!BANNED.test(L.word) && !BANNED_ES.test(L.word) && !BANNED_NEW.test(L.word), `${w}: the word is not a banned word`);
    ['near', 'avoid'].forEach((r) => ok(L[r] === undefined || (Array.isArray(L[r].before) && Array.isArray(L[r].after)), `${w}: "${r}" has before and after lists`));
    ok(L.needs === undefined || (Array.isArray(L.needs) && L.needs.length > 0), `${w}: "needs" is a list`);
    const e = G.entry(t.id, lg);
    eq(e, { id: t.id, word: L.word, meaning: L.meaning, example: L.example }, `entry(${t.id}, ${lg})`);
  });
  ok(mathOf(t.en.example) === mathOf(t.es.example), `${t.id}: the math of the Spanish example matches the English ("${mathOf(t.en.example)}" / "${mathOf(t.es.example)}")`);
  ok(mathOf(t.en.meaning) === mathOf(t.es.meaning), `${t.id}: the math of the Spanish meaning matches the English`);
  // "gives": the numbers the example states or works out as its result (plain numbers; written in both examples, or
  // the result of the one subtraction or division the example leaves unworked)
  if (t.gives !== undefined) {
    const nums = (x) => String(x).replace(/²/g, ' 2 ').match(/\d+(?:\.\d+)?/g) || [];
    const worked = (x) => { const m = /(\d+) ([−÷]) (\d+)/.exec(x); return m ? [String(m[2] === '−' ? m[1] - m[3] : m[1] / m[3])] : []; };
    ok(Array.isArray(t.gives) && t.gives.length > 0 && t.gives.every((x) => typeof x === 'string' && /^\d+(\.\d+)?$/.test(x)), `${t.id}: "gives" is a list of plain numbers`);
    ['en', 'es'].forEach((lg) => ok(t.gives.every((x) => nums(t[lg].example).concat(worked(t[lg].example)).includes(x)), `${t.id} ${lg}: every "gives" number is the example's own result (${t.gives.join(', ')})`));
  }
  // an example writes its letter as n or x (y for a second one), so safeExample() can try it in the problem's letter
  ['en', 'es'].forEach((lg) => {
    const single = (t[lg].example.match(/(?<![\p{L}])[\p{L}](?![\p{L}])/gu) || []).filter((ch) => !/^[nxyaAUeoπ]$/.test(ch));
    ok(single.length === 0, `${t.id} ${lg}: the example's letters are n, x or y (found ${single.join(', ')})`);
  });
});
['en', 'es'].forEach((lg) => ok(Array.isArray(DATA.skip[lg]) && DATA.skip[lg].every((x) => typeof x === 'string' && x.length > 3), `skip.${lg} is a list of phrases`));
// range: two entries, one for data and one for functions, the same word
{
  const rf = terms.find((t) => t.id === 'range-function'), rd = terms.find((t) => t.id === 'range-data');
  ok(rf && rd && rf.when === 'other' && rd.when === 'data', 'range has a function entry and a data entry');
  ok(rf && rd && rf.en.word === 'range' && rd.en.word === 'range' && rf.es.word === rd.es.word && rf.en.meaning !== rd.en.meaning, 'both are the word "range", with different meanings');
  ok(terms.filter((t) => t.when).length === 2, 'no other term has two meanings');
}
eq(G.entry('no-such-term', 'en'), null, 'entry() of an unknown id');
eq(G.entry('slope', 'fr'), G.entry('slope', 'en'), 'entry() in a language the file does not have falls back to English');

// ---------------------------------------------------------------- 2. mark(): hand cases
const show = (pieces) => pieces.map((p) => (p.term ? '[' + p.text + '|' + p.term + ']' : p.text)).join('');
const marked = (pieces) => pieces.filter((p) => p.term).map((p) => p.term);
function hand(text, lang, opts, want, what) {
  let got;
  try { got = G.mark(text, lang, opts); } catch (e) { ok(false, `${what}: threw ${e.message}`); return; }
  eq(show(got), want, what);
  eq(got.map((p) => p.text).join(''), text, what + ' (joins back)');
}
// English
hand('Combine like terms in 3x + 2x.', 'en', null, 'Combine [like terms|like-terms] in 3x + 2x.', 'the longest term first: "like terms", not "terms"');
hand('The square root of 49 is 7.', 'en', null, 'The [square root|square-root] of 49 is 7.', '"square root" as one term');
hand('The slope is 2. What is the slope of the other line?', 'en', null, 'The [slope|slope] is 2. What is the slope of the other line?', 'only the first time in a block');
hand('Find the slope, the y-intercept and the vertex.', 'en', null, 'Find the [slope|slope], the [y-intercept|y-intercept] and the vertex.', 'at most perBlock (2) terms');
hand('Find the slope, the y-intercept and the vertex.', 'en', { perBlock: 3 }, 'Find the [slope|slope], the [y-intercept|y-intercept] and the [vertex|vertex].', 'opts.perBlock');
hand('Find the slope, the y-intercept and the vertex.', 'en', { perBlock: 0 }, 'Find the slope, the y-intercept and the vertex.', 'perBlock 0 marks nothing');
hand('Find the slope.', 'en', { config: { perBlock: 0 } }, 'Find the slope.', 'the limit comes from the config');
hand('Add the exponents.', 'en', null, 'Add the [exponents|exponent].', 'a plural');
hand('Both y intercepts are 4.', 'en', null, 'Both [y intercepts|y-intercept] are 4.', '"y intercept" without the hyphen');
hand('SLOPE and Vertex', 'en', null, '[SLOPE|slope] and [Vertex|vertex]', 'capitals never matter; the text is kept as written');
hand('3x + 2x has two terms.', 'en', null, '3x + 2x has two [terms|term].', 'the math is left alone');
hand('What do you determine in the summer, by the meaning of functional midterms?', 'en', null, 'What do you determine in the summer, by the meaning of functional midterms?', 'never part of a longer word');
hand('Find mean(2, 4, 9) and slope=3 and 2*sum.', 'en', null, 'Find mean(2, 4, 9) and slope=3 and 2*sum.', 'never inside math written against the word');
hand('The slope = 3 here.', 'en', null, 'The [slope|slope] = 3 here.', 'a word with spaces around it is still a word');
hand('Use slope-intercept form for the non-linear one, term-by-term.', 'en', null, 'Use slope-intercept form for the non-linear one, term-by-term.', 'never one half of a hyphened word');
hand('The x-terms cancel, so f(input) is left.', 'en', null, 'The x-terms cancel, so f(input) is left.', '"x-terms" and "f(input)" are math');
hand('2^(range) and (slope)^2 and (vertex)².', 'en', null, '2^(range) and (slope)^2 and (vertex)².', 'a word inside an exponent or raised to one is math');
hand('(the slope) and "vertex".', 'en', null, '(the [slope|slope]) and "[vertex|vertex]".', 'brackets and quotes around a word are fine');
hand('The function\'s domain is all numbers.', 'en', null, 'The [function|function]\'s [domain|domain] is all numbers.', 'a possessive');
hand('What does 60 mean?', 'en', null, 'What does 60 mean?', '"mean" as a verb is not the mean');
hand('What does the slope mean in this story?', 'en', null, 'What does the [slope|slope] mean in this story?', '"mean" as a verb, next to a real term');
hand('Find the mean of 2, 4 and 9.', 'en', null, 'Find the [mean|mean] of 2, 4 and 9.', 'the mean');
hand('Which center is best, the mean or the median?', 'en', null, 'Which center is best, the [mean|mean] or the [median|median]?', 'mean and median');
hand('Write y in terms of x.', 'en', null, 'Write y in terms of x.', '"in terms of" is not a term');
hand('Find the rate of change, in lowest terms.', 'en', null, 'Find the rate of change, in lowest terms.', '"lowest terms" is about a fraction: not a term');
hand('Write 6/8 in simplest terms, then name the terms of 4x + 7.', 'en', null, 'Write 6/8 in simplest terms, then name the [terms|term] of 4x + 7.', '"simplest terms" is skipped, a real term after it is marked');
hand('Find the average rate of change of the function.', 'en', null, 'Find the average rate of change of the [function|function].', '"average rate" is not the mean');
hand('The temperature is 5 degrees below zero, and a zero pair is left.', 'en', null, 'The temperature is 5 degrees below zero, and a zero pair is left.', 'the number zero is not a zero of a function');
hand('Find the zeros of y = (x − 2)(x + 5).', 'en', null, 'Find the [zeros|zero] of y = (x − 2)(x + 5).', 'the zeros of a function');
hand('A car drives at a constant speed.', 'en', null, 'A car drives at a constant speed.', '"constant speed" is not the constant');
hand('In 4x + 7, name the constant.', 'en', null, 'In 4x + 7, name the [constant|constant].', 'the constant');
// instruction words give up their place
hand('Solve 2x + 3 = 7', 'en', null, '[Solve|solve] 2x + 3 = 7', 'an instruction word is marked when there is room');
hand('Solve the system of equations for each variable.', 'en', null, 'Solve the [system of equations|system] for each [variable|variable].', 'an instruction word gives way to two other terms');
hand('Simplify the expression 3x + 2x.', 'en', null, '[Simplify|simplify] the [expression|expression] 3x + 2x.', 'one other term: the instruction word keeps the second place');
// range
hand('Find the range of 2, 5 and 9.', 'en', { data: true }, 'Find the [range|range-data] of 2, 5 and 9.', 'range in a data problem');
hand('State the domain and range.', 'en', null, 'State the [domain|domain] and [range|range-function].', 'range elsewhere is the function meaning');
hand('State the range.', 'en', { data: false }, 'State the [range|range-function].', 'data: false');
hand('Find the interquartile range and the range.', 'en', { data: true }, 'Find the [interquartile range|interquartile-range] and the [range|range-data].', '"interquartile range" is not "range"');
hand('Find the IQR.', 'en', { data: true }, 'Find the [IQR|interquartile-range].', 'IQR');
hand('Find the correlation coefficient r.', 'en', { data: true }, 'Find the [correlation coefficient|correlation] r.', '"correlation coefficient" is one term, not a coefficient');
// opts.seen
{
  const seen = {};
  hand('Find the slope of the line.', 'en', { seen }, 'Find the [slope|slope] of the line.', 'seen: the first block marks');
  eq(seen, { slope: true }, 'seen: the id is added');
  hand('The slope and the vertex.', 'en', { seen }, 'The slope and the [vertex|vertex].', 'seen: the next block does not mark it again');
  eq(Object.keys(seen).sort(), ['slope', 'vertex'], 'seen: grows');
  hand('The slope and the vertex.', 'en', { seen: { slope: true, vertex: true, domain: true } }, 'The slope and the vertex.', 'seen: everything already marked');
  hand('The slope, the vertex, the domain and the mean of it.', 'en', { seen: { slope: true } }, 'The slope, the [vertex|vertex], the [domain|domain] and the mean of it.', 'seen terms do not use up the limit');
  const mine = {};
  G.mark('Find the slope, the y-intercept and the vertex.', 'en', { seen: mine });
  eq(Object.keys(mine).sort(), ['slope', 'y-intercept'], 'seen: only the terms that were marked are added');
}
// odd input
eq(G.mark('', 'en'), [], 'an empty text');
eq(G.mark(null, 'en'), [], 'no text');
eq(G.mark(undefined, 'es'), [], 'no text (Spanish)');
eq(G.mark('3x + 2 = 11', 'en'), [{ text: '3x + 2 = 11' }], 'math only');
eq(G.mark(42, 'en'), [{ text: '42' }], 'a number');
eq(show(G.mark('slope', 'en')), '[slope|slope]', 'the whole text is one term');
eq(show(G.mark('The slope', 'xx')), 'The [slope|slope]', 'an unknown language reads as English');
// "3x" and numbers, with a made-up term list (opts.terms): a term that is a letter or a digit never splits math
{
  const mini = [{ id: 'x', en: { word: 'x', forms: [] } }, { id: 'two', en: { word: '2', forms: [] } }];
  eq(show(G.mark('3x + 12 = 2x, so find x and 2.', 'en', { terms: mini })), '3x + 12 = 2x, so find [x|x] and [2|two].', 'never inside "3x", "12" or "2x"');
  eq(show(G.mark('x2 and 2.5 and 1,2 and x_2', 'en', { terms: mini })), 'x2 and 2.5 and 1,2 and x_2', 'never inside a number or a name');
}
// Spanish
hand('Combina los términos semejantes.', 'es', null, 'Combina los [términos semejantes|like-terms].', 'Spanish: the longest term first');
hand('Suma los términos que son del mismo tipo, como 2x y 3x.', 'es', null, 'Suma los [términos que son del mismo tipo|like-terms], como 2x y 3x.', 'Spanish: the hint\'s own words for like terms; "Suma" the verb is not a sum');
hand('La suma de 3 y 4 es 7.', 'es', null, 'La [suma|sum] de 3 y 4 es 7.', 'Spanish: the sum');
hand('Mostrar dónde termino', 'es', null, 'Mostrar dónde termino', 'Spanish: the verb "termino" is not the term "término" (exact accents)');
hand('La página no terminó de cargar', 'es', null, 'La página no terminó de cargar', 'Spanish: the verb "terminó" is not the term "término"');
hand('El término 4x.', 'es', null, 'El [término|term] 4x.', 'Spanish: "término" itself still matches');
hand('Los Términos son dos.', 'es', null, 'Los [Términos|term] son dos.', 'Spanish: an exact word still folds its capitals');
hand('Halla la raiz cuadrada de 49.', 'es', null, 'Halla la [raiz cuadrada|square-root] de 49.', 'Spanish: a missing accent still matches');
hand('HALLA LA RAÍZ CUADRADA.', 'es', null, 'HALLA LA [RAÍZ CUADRADA|square-root].', 'Spanish: capitals with accents');
hand('Las funciones cuadráticas tienen un vértice.', 'es', null, 'Las [funciones|function] [cuadráticas|quadratic] tienen un vértice.', 'Spanish: plural and gender forms, the limit of 2');
hand('Un modelo cuadrático y dos ecuaciones lineales.', 'es', null, 'Un modelo [cuadrático|quadratic] y dos [ecuaciones|equation] lineales.', 'Spanish: masculine form');
hand('Halla la pendiente y el intercepto con el eje y de la recta.', 'es', null, 'Halla la [pendiente|slope] y el [intercepto con el eje y|y-intercept] de la recta.', 'Spanish: y-intercept');
hand('Marca la intersección con el eje x.', 'es', null, 'Marca la [intersección con el eje x|x-intercept].', 'Spanish: x-intercept, the other wording');
hand('Las entradas cuestan $12 cada una.', 'es', null, 'Las entradas cuestan $12 cada una.', 'Spanish: "entradas" are tickets here');
hand('Cada entrada tiene una sola salida.', 'es', null, 'Cada [entrada|input] tiene una sola [salida|output].', 'Spanish: input and output');
hand('Kai está a 6 metros de la salida.', 'es', null, 'Kai está a 6 metros de la salida.', 'Spanish: "la salida" is the start line here');
hand('Halla la media de 2, 4 y 9.', 'es', null, 'Halla la [media|mean] de 2, 4 y 9.', 'Spanish: the mean');
hand('Tarda media hora en llegar.', 'es', null, 'Tarda media hora en llegar.', 'Spanish: "media hora" is half an hour');
hand('Halla el rango de 2, 5 y 9.', 'es', { data: true }, 'Halla el [rango|range-data] de 2, 5 y 9.', 'Spanish: range in a data problem');
hand('Da el dominio y el rango.', 'es', null, 'Da el [dominio|domain] y el [rango|range-function].', 'Spanish: range of a function');
hand('Halla el rango intercuartílico.', 'es', { data: true }, 'Halla el [rango intercuartílico|interquartile-range].', 'Spanish: the interquartile range is not the range');
hand('Halla sus ceros, los valores de x donde y es 0.', 'es', null, 'Halla sus [ceros|zero], los valores de x donde y es 0.', 'Spanish: zeros');
hand('La temperatura es de 2 grados bajo cero.', 'es', null, 'La temperatura es de 2 grados bajo cero.', 'Spanish: the number zero');
hand('Resuelve 2x + 3 = 7', 'es', null, '[Resuelve|solve] 2x + 3 = 7', 'Spanish: an instruction word');
hand('Resuelve el sistema de ecuaciones para cada variable.', 'es', null, 'Resuelve el [sistema de ecuaciones|system] para cada [variable|variable].', 'Spanish: an instruction word gives way');
hand('La pendiente es 2. ¿Cuál es la pendiente de la otra recta?', 'es', null, 'La [pendiente|slope] es 2. ¿Cuál es la pendiente de la otra recta?', 'Spanish: only the first time');
hand('«pendiente» o ¿vértice?', 'es', null, '«[pendiente|slope]» o ¿[vértice|vertex]?', 'Spanish: quotes and question marks');
hand('Escribe y en términos de x.', 'es', null, 'Escribe y en términos de x.', 'Spanish: "en términos de"');
hand('The slope', 'es', null, 'The slope', 'English words are not marked on the Spanish page');
// find(): every place, no limit
eq(G.find('The slope and the slope and the vertex.', 'en').map((m) => [m.start, m.end, m.term, m.text]), [[4, 9, 'slope', 'slope'], [18, 23, 'slope', 'slope'], [32, 38, 'vertex', 'vertex']], 'find() lists every place in order');
eq(G.find('', 'en'), [], 'find() of nothing');
eq(G.fold('RAÍZ Cuadrada'), 'raiz cuadrada', 'fold()');
ok(G.fold('ÁÉÍÓÚÜÑ áéíóúüñ İ').length === 'ÁÉÍÓÚÜÑ áéíóúüñ İ'.length, 'fold() keeps the length');
// dataProblem / dataSkill
ok(G.dataProblem(S.analyzeProblem('Find the mean of 2, 4, 9.')) === true, 'dataProblem: a data problem');
ok(G.dataProblem(S.analyzeProblem('Solve 2x + 3 = 7')) === false, 'dataProblem: an equation');
ok(G.dataProblem(S.analyzeProblem('Solve 2x + 3 = 7'), ['statistics']) === true, 'dataProblem: a statistics skill');
ok(G.dataProblem(null) === false && G.dataProblem({ ok: false }, ['functions']) === false, 'dataProblem: nothing read');
ok(G.dataSkill({ unit: 'statistics' }) === true && G.dataSkill({ unit: 'functions' }) === false && G.dataSkill(null) === false, 'dataSkill');

// ---------------------------------------------------------------- 3. everything students read
const corpus = COUNT.corpus();
const perBlock = CONFIG.glossary.perBlock;
const formsOf = { en: {}, es: {} };
terms.forEach((t) => ['en', 'es'].forEach((lg) => { formsOf[lg][t.id] = new Set([t[lg].word].concat(t[lg].forms).map((f) => G.fold(f))); }));
const WORD = /[\p{L}\p{N}_]/u;
let blocks = 0, marks = 0, withMark = 0;
const byKind = {}, usedTerms = { en: new Set(), es: new Set() };
corpus.forEach((b) => {
  let pieces;
  try { pieces = G.mark(b.text, b.lang, { data: b.data }); } catch (e) { ok(false, `mark() threw on ${b.where} (${b.lang}): ${e.message}`); return; }
  blocks++;
  const joined = pieces.map((p) => p.text).join(''), m = pieces.filter((p) => p.term);
  if (joined !== b.text) ok(false, `${b.where} (${b.lang}): the pieces do not join back to the text`); else checks++;
  if (m.length > perBlock) ok(false, `${b.where} (${b.lang}): ${m.length} terms marked`); else checks++;
  if (new Set(m.map((p) => p.term)).size !== m.length) ok(false, `${b.where} (${b.lang}): a term marked twice`); else checks++;
  if (pieces.some((p) => typeof p.text !== 'string' || !p.text)) ok(false, `${b.where} (${b.lang}): an empty piece`); else checks++;
  let at = 0;
  pieces.forEach((p) => {
    if (p.term) {
      const before = b.text.charAt(at - 1), after = b.text.charAt(at + p.text.length);
      if (!formsOf[b.lang][p.term] || !formsOf[b.lang][p.term].has(G.fold(p.text).replace(/\s+/g, ' '))) ok(false, `${b.where} (${b.lang}): "${p.text}" is not a form of ${p.term}`); else checks++;
      if ((before && WORD.test(before)) || (after && WORD.test(after))) ok(false, `${b.where} (${b.lang}): "${p.text}" is marked inside a longer word: "${b.text.slice(Math.max(0, at - 8), at + p.text.length + 8)}"`); else checks++;
      if (!b.data && p.term === 'range-data') ok(false, `${b.where}: the data meaning of range outside a data block`); else checks++;
      if (b.data && p.term === 'range-function') ok(false, `${b.where}: the function meaning of range in a data block`); else checks++;
      usedTerms[b.lang].add(p.term);
    }
    at += p.text.length;
  });
  marks += m.length; if (m.length) withMark++;
  byKind[b.kind] = byKind[b.kind] || { blocks: 0, marked: 0 };
  byKind[b.kind].blocks++; if (m.length) byKind[b.kind].marked++;
});
ok(blocks === corpus.length && blocks > 10000, `mark() ran over every block students read (${blocks})`);
['problem', 'story', 'hint', 'skill'].forEach((k) => ok(byKind[k] && byKind[k].blocks > 100 && byKind[k].marked > 20, `blocks of kind "${k}" are read and some have a word to tap (${byKind[k] ? byKind[k].marked + ' of ' + byKind[k].blocks : 0})`));
['en', 'es'].forEach((lg) => {
  const never = ids.filter((id) => !usedTerms[lg].has(id));
  ok(never.length <= 3, `${lg}: nearly every term is marked somewhere in the app's own text (never: ${never.join(', ') || 'none'})`);
});
// K12 (Simplify review, after review): the "sign" card. It takes only a place the other words leave free (basic), so
// no block loses a card it shows without it; and it is never dotted where "sign" means = or < (equals sign, inequality
// sign, signo igual, signo de desigualdad).
{
  const noSign = terms.filter((t) => t.id !== 'sign');
  ok(terms.some((t) => t.id === 'sign' && t.basic === true && t.last === true), 'sign: the card is there, after even the instruction words (basic, last)');
  ok(terms.every((t) => t.last === undefined || (t.last === true && t.basic === true)), '"last" is only on a basic word');
  let lost = 0, signMarked = 0;
  corpus.forEach((b) => {
    const was = G.mark(b.text, b.lang, { data: b.data, terms: noSign, skip: (DATA.skip || {})[b.lang] || [] }).filter((p) => p.term).map((p) => p.term);
    const now = G.mark(b.text, b.lang, { data: b.data }).filter((p) => p.term).map((p) => p.term);
    if (now.indexOf('sign') >= 0) signMarked++;
    if (was.some((x) => now.indexOf(x) < 0)) { lost++; if (lost <= 3) ok(false, `sign: ${b.where} (${b.lang}) lost a card it showed without "sign": ${was.join(', ')} -> ${now.join(', ')}`); }
  });
  ok(lost === 0, `sign: no block loses a card it shows today (${lost})`);
  ok(signMarked > 10, `sign: dotted in some blocks students read (${signMarked})`);
  [['Check the equals sign in line 2.', 'en'], ['Check the inequality sign.', 'en'], ['Is the less than sign still right?', 'en'], ['Mira el signo igual.', 'es'],
    ['Revisa el signo de desigualdad.', 'es'], ['Revisa el signo de la desigualdad.', 'es']].forEach(([x, lg]) =>
    ok(!G.mark(x, lg, { data: DATA }).some((p) => p.term === 'sign'), `sign: not dotted in "${x}"`));
  [['Work out the sign of 4x again from line 1.', 'en'], ['Which signs changed between the problem and line 1?', 'en'], ['Calcula otra vez su signo desde el problema.', 'es'], ['¿Qué signos cambiaron?', 'es']].forEach(([x, lg]) =>
    ok(G.mark(x, lg, { data: DATA }).some((p) => p.term === 'sign'), `sign: dotted in "${x}"`));
}
// odd input: cut-off texts, texts glued together, symbols, a very long line; never throws, always joins back
{
  let seed = 12345, odd = 0;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const extra = ['', ' ', '\n', '((((', '−−−', '²', '{n}', 'x^', '√', '¿', 'ñ', 'İ', '́', '😀', 'slope', 'términos semejantes', 'y-intercept', 'range'];
  for (let i = 0; i < 4000; i++) {
    const a = corpus[rnd(corpus.length)], b = corpus[rnd(corpus.length)];
    const text = a.text.slice(rnd(a.text.length + 1)) + extra[rnd(extra.length)] + b.text.slice(0, rnd(b.text.length + 1));
    const lang = rnd(2) ? 'en' : 'es', seen = rnd(3) ? undefined : { slope: true };
    try {
      const pieces = G.mark(text, lang, { data: !!rnd(2), seen });
      odd++;
      if (pieces.map((p) => p.text).join('') !== text) ok(false, `odd input ${i}: the pieces do not join back: ${JSON.stringify(text.slice(0, 80))}`);
      if (pieces.filter((p) => p.term).length > perBlock) ok(false, `odd input ${i}: more than ${perBlock} terms`);
    } catch (e) { ok(false, `odd input ${i}: threw ${e.message} on ${JSON.stringify(text.slice(0, 80))}`); }
  }
  ok(odd === 4000, 'mark() never throws on 4,000 cut-off and glued texts');
  const long = 'The slope of the line and the vertex of the parabola. '.repeat(400);
  eq(marked(G.mark(long, 'en')), ['slope', 'vertex'], 'a very long text');
  ok(G.mark(long, 'en').map((p) => p.text).join('') === long, 'a very long text joins back');
}

// ---------------------------------------------------------------- 4. the examples never show the current answer
{
  const strings = [];
  terms.forEach((t) => ['en', 'es'].forEach((lg) => strings.push({ id: t.id, lg, example: t[lg].example, meaning: t[lg].meaning })));
  // the leak guard gives the same answer for the same text and problem: remember it, so each check is worked out once
  // (the module calls StepCheck.leakCheck through the same object, so it shares the memory)
  const realLeak = S.leakCheck;
  let memoP = null, memo = new Map(), leakCalls = 0;
  S.leakCheck = function (text, P, o) {
    if (P !== memoP) { memoP = P; memo = new Map(); }
    const k = text + '\u0000' + JSON.stringify(o || null);
    if (!memo.has(k)) { leakCalls++; memo.set(k, realLeak(text, P, o)); }
    return memo.get(k);
  };
  const leak = (text, P, o) => { try { return !!S.leakCheck(text, P, o); } catch (e) { return true; } };
  const inLetter = (text, v) => String(text).replace(/(^|[^A-Za-z\u00c0-\u024f])([nx])(?![A-Za-z\u00c0-\u024f])/g, (m, pre) => pre + v);
  const numbersIn = (text) => Array.from(new Set(String(text).replace(/²/g, ' 2 ').replace(/³/g, ' 3 ').match(/\d+(?:\.\d+)?/g) || []));
  let alikeHeld = 0, givesHeld = 0;
  const statesAnswer = (t, P) => { const an = numbersIn(P.answerText == null ? '' : P.answerText); return !!t.gives && an.length > 0 && an.every((x) => t.gives.includes(x)); };
  let read = 0, wordAnswer = 0, shown = 0, held = 0, meaningsHeld = 0;
  const wordIs = (P) => P.kind === 'classify' || P.kind === 'interpret' || !!P.guessAs || !!(P.data && P.data.answers && P.data.answers.association) || !!P.effect;
  const heldBy = {};
  D.problems.forEach((p) => {
    const text = p.target || p.text;
    let P = null;
    try { P = S.analyzeProblem(text); } catch (e) { P = null; }
    if (!P || !P.ok) return;
    read++;
    const o = p.story ? { leak: { model: p.target } } : {};   // as src/app.js's leakOpts()
    const got = {};
    let none = true;
    terms.forEach((t) => ['en', 'es'].forEach((lg) => {
      let ex;
      try { ex = G.safeExample(t.id, lg, P, o); } catch (e) { ok(false, `safeExample(${t.id}, ${lg}) threw on ${p.id}: ${e.message}`); return; }
      got[t.id + lg] = ex;
      if (ex === null) { held++; heldBy[t.id] = (heldBy[t.id] || 0) + 0.5; return; }
      none = false; shown++;
      if (ex !== t[lg].example) ok(false, `safeExample(${t.id}, ${lg}) on ${p.id}: not the term's example`);
    }));
    // checked again here, directly: what is shown passes the leak guard in both languages
    terms.forEach((t) => {
      if (got[t.id + 'en'] === null && got[t.id + 'es'] === null) return;
      if (got[t.id + 'en'] === null || got[t.id + 'es'] === null) { ok(false, `${p.id}: the example of ${t.id} shows in one language only`); return; }
      if (leak(t.en.example, P, o.leak) || leak(t.es.example, P, o.leak)) ok(false, `${p.id}: the example of ${t.id} fails the leak guard and is shown`); else checks++;
      if (typeof P.variable === 'string' && P.variable.length === 1 && (leak(inLetter(t.en.example, P.variable), P, o.leak) || leak(inLetter(t.es.example, P.variable), P, o.leak))) ok(false, `${p.id}: the example of ${t.id}, written in ${P.variable}, fails the leak guard and is shown`); else checks++;
      // the skeptic review: "crosses the x-axis at (2, 0)" next to a problem whose answer is x = 2
      if (statesAnswer(t, P)) ok(false, `${p.id}: the example of ${t.id} states the problem's answer (${P.answerText}) and is shown`); else checks++;
      const both = numbersIn(t.en.example).filter((x) => numbersIn(P.raw).indexOf(x) >= 0);
      if (both.some((x) => x.replace('.', '').length >= CONFIG.glossary.alike.digits) || both.length >= CONFIG.glossary.alike.shared) ok(false, `${p.id}: the example of ${t.id} looks like the problem (${both.join(', ')}) and is shown`); else checks++;
    });
    if (!wordIs(P)) terms.forEach((t) => { if (got[t.id + 'en'] === null && !leak(t.en.example, P, o.leak) && !leak(t.es.example, P, o.leak)) { if (statesAnswer(t, P)) givesHeld++; else alikeHeld++; } });
    // an answer that is a word or a choice: all or nothing, so what is missing says nothing
    const isWord = wordIs(P);
    if (isWord) { wordAnswer++; if (!none) ok(false, `${p.id} (${P.kind}): an answer in words, and an example shows`); else checks++; }
    // the popover's other words: the meaning never fails the guard where the answer is not a word (every 3rd problem, and all of the hand-written bank)
    if (!isWord && (!p.pool || read % 3 === 0) && (P.kind !== 'literal' || read % 3 === 0)) {
      strings.forEach((s) => { if (leak(s.meaning, P, o.leak)) { meaningsHeld++; ok(false, `${p.id}: the ${s.lg} meaning of ${s.id} fails the leak guard`); } else checks++; });
      const e = G.safeEntry('term', 'en', P, o);
      if (!e || e.meaning !== terms[0].en.meaning || e.example !== got.termen) ok(false, `${p.id}: safeEntry(term) is the entry with the safe example`); else checks++;
    }
    if (isWord) { const e = G.safeEntry('linear', 'es', P, o); if (!e || e.example !== null || !e.meaning) ok(false, `${p.id}: safeEntry for an answer in words is the meaning without an example`); else checks++; }
  });
  ok(read > 1300, `every bank problem the engine reads is tried (${read} of ${D.problems.length})`);
  ok(wordAnswer > 100, `problems whose answer is a word or a choice show no example at all (${wordAnswer})`);
  ok(meaningsHeld === 0, 'no meaning fails the leak guard');
  const pairs = (read - wordAnswer) * terms.length, heldElse = held / 2 - wordAnswer * terms.length;
  ok(heldElse / pairs < 0.08, `on the other problems an example is held back rarely (${heldElse} of ${pairs})`);
  const worst = Object.keys(heldBy).map((id) => [id, heldBy[id] - wordAnswer]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  console.log(`Glossary examples: ${read} bank problems; ${wordAnswer} have an answer in words (no example for any term); on the other ${read - wordAnswer}, ` +
    `${heldElse} of ${pairs} term-and-problem pairs (${(100 * heldElse / pairs).toFixed(1)}%) hold the example back: ${heldElse - alikeHeld - givesHeld} because it fails the leak guard, ${givesHeld} because the number it states is the problem's whole answer, ` +
    `${alikeHeld} because it looks like the problem (most often: ${worst.map((w) => w[0] + ' ' + w[1]).join(', ')}). ${leakCalls} leak checks.`);
  ok(givesHeld > 100, `an example that states the problem's answer is held back (${givesHeld} term-and-problem pairs)`);
  // the check-up's questions too (data/diagnostic-items.json: only the final answer is checked there, so a card that
  // says the answer would hand out credit): what shows passes the leak guard and never states the answer
  {
    const DI = require('../data/diagnostic-items.json').items;
    let tried = 0, shownDi = 0;
    DI.forEach((it, i) => {
      let P = null;
      try { P = S.analyzeProblem(it.text); } catch (e) { P = null; }
      if (!P || !P.ok) return;
      tried++;
      const o = it.story ? { leak: { model: it.text } } : {};
      // the item's own answer, when it is one plain number ("x = 2", "−7")
      const pm = /^(?:[a-z] = )?[−-]?(\d+(?:\.\d+)?)$/.exec(String(it.answer == null ? '' : it.answer).trim()), plain = pm ? pm[1] : null;
      terms.forEach((t) => {
        const en = G.safeExample(t.id, 'en', P, o), es = G.safeExample(t.id, 'es', P, o);
        if (en === null && es === null) return;
        shownDi++;
        if (en === null || es === null) ok(false, `check-up item ${i} (${it.skill}): the example of ${t.id} shows in one language only`);
        else if (statesAnswer(t, P) || (t.gives && plain !== null && t.gives.includes(plain))) ok(false, `check-up item ${i} (${it.skill}, "${it.text}"): the example of ${t.id} states the answer (${it.answer}) and is shown`);
        else if (leak(t.en.example, P, o.leak) || leak(t.es.example, P, o.leak)) ok(false, `check-up item ${i} (${it.skill}): the example of ${t.id} fails the leak guard and is shown`);
        else checks++;
      });
    });
    ok(tried > 800 && shownDi > 20000, `every check-up item the engine reads is tried with every term (${tried} items, ${shownDi} examples shown)`);
  }
  S.leakCheck = realLeak;
  // hand cases
  eq(G.safeExample('coefficient', 'en', 'Simplify 3x + x + 7'), null, 'the coefficient example writes 4x + 7, the answer of "Simplify 3x + x + 7": held back');
  eq(G.safeExample('coefficient', 'es', 'Simplify 3x + x + 7'), null, 'held back in Spanish too');
  eq(G.safeExample('coefficient', 'en', 'Simplify 3x + 2x + 1'), terms.find((t) => t.id === 'coefficient').en.example, 'shown when it is not the answer');
  eq(G.safeExample('square-root', 'en', 'Solve x^2 = 49'), null, 'the square root example says 7, an answer of x² = 49: it looks like the problem (49) and is held back');
  eq(G.safeExample('square-root', 'en', 'Solve x^2 = 49', { config: { alike: false } }), G.entry('square-root', 'en').example, 'the look-alike rule can be turned off in the config');
  eq(G.safeExample('simplify', 'en', 'Simplify 10y + 5y'), null, 'the simplify example is 10n + 5n → 15n: held back next to "Simplify 10y + 5y" (it looks like the problem)');
  eq(G.safeExample('simplify', 'en', 'Simplify 2x + 3x'), G.entry('simplify', 'en').example, 'shown next to another problem');
  eq(G.safeExample('coefficient', 'en', 'Simplify 3y + y + 7'), null, 'the coefficient example writes 4x + 7: held back next to a problem whose answer is 4y + 7 (the same in another letter)');
  eq(G.safeExample('coefficient', 'es', 'Simplify 3t + t + 7'), null, 'and in Spanish, in any letter');
  eq(G.safeExample('median', 'en', 'Find the median of 9, 2, 4.'), null, 'the median example uses 2, 4 and 9: held back next to a list with the same numbers');
  eq(G.safeExample('median', 'en', 'Find the median of 9, 2, 4.', { shown: 'x' }), null, 'opts.shown adds text to compare with');
  eq(G.safeExample('slope', 'en', 'Solve 2x + 3 = 9', { shown: 'A line goes up 2 feet for each 1 foot. It starts at 12.' }), G.entry('slope', 'en').example, 'opts.shown: two small numbers in common are not a look-alike');
  eq(G.safeExample('slope', 'en', 'Solve 2x + 3 = 9'), terms.find((t) => t.id === 'slope').en.example, 'an example that has nothing to do with the answer');
  // an example that states a result is held back next to a problem whose answer is that number (the skeptic review)
  const xi = D.problems.find((p) => p.id === 'pool-linf-graph-intercepts-8');
  ok(xi && /x-intercept/.test(xi.story) && S.analyzeProblem(xi.target || xi.text).answerText === 'x = 2', 'pool-linf-graph-intercepts-8 asks for an x-intercept, and its answer is x = 2');
  eq(G.safeExample('x-intercept', 'en', xi.target || xi.text), null, '"crosses the x-axis at (2, 0)" is the answer of "Find the x-intercept of y = 5x − 10": held back');
  eq(G.safeExample('x-intercept', 'es', xi.target || xi.text), null, 'held back in Spanish too');
  eq(G.safeEntry('x-intercept', 'en', xi.target || xi.text), { id: 'x-intercept', word: G.entry('x-intercept', 'en').word, meaning: G.entry('x-intercept', 'en').meaning, example: null }, 'the card still shows the meaning');
  eq(G.safeExample('x-intercept', 'en', 'Solve 0 = 5x − 10'), null, 'the same line as a plain equation');
  eq(G.safeExample('x-intercept', 'en', 'Solve 0 = 5x − 15'), G.entry('x-intercept', 'en').example, 'shown when the answer is another number (x = 3)');
  eq(G.safeExample('solve', 'en', 'Solve 5x + 8 = 43'), null, '"the number that makes it true: 7" next to "Solve 5x + 8 = 43" (x = 7): held back');
  eq(G.safeExample('solve', 'es', 'Solve 5x + 8 = 43'), null, 'and in Spanish');
  eq(G.safeExample('solution', 'en', 'Solve 5x + 8 = 43'), null, 'the solution example says 7 too');
  eq(G.safeExample('solve', 'en', 'Solve x + 9 = 2'), null, 'the sign does not matter: held back next to x = −7');
  eq(G.safeExample('solve', 'en', 'Solve 5x + 8 = 48'), G.entry('solve', 'en').example, 'shown next to a problem with another answer (x = 8)');
  eq(G.safeExample('solve', 'en', 'Solve 5x + 8 = 43', { config: { alike: { digits: 2, shared: 3, answer: false } } }), G.entry('solve', 'en').example, 'the rule can be turned off in the config (alike.answer)');
  eq(G.safeExample('term', 'en', 'Solve 5x + 8 = 43'), G.entry('term', 'en').example, 'an example that states no result is not touched by the rule');
  eq(G.safeExample('slope', 'en', ''), G.entry('slope', 'en').example, 'no problem: nothing to give away');
  eq(G.safeExample('slope', 'en', 'this is not a problem the engine reads'), G.entry('slope', 'en').example, 'a problem the engine does not read');
  eq(G.safeExample('no-such-term', 'en', 'Solve 2x + 3 = 7'), null, 'an unknown id');
  eq(G.safeEntry('no-such-term', 'en', 'Solve 2x + 3 = 7'), null, 'safeEntry of an unknown id');
  eq(G.safeEntry('slope', 'es', 'Solve 2x + 3 = 9'), G.entry('slope', 'es'), 'safeEntry: the whole entry when it is safe');
  const cl = D.problems.find((p) => { try { return S.analyzeProblem(p.target || p.text).kind === 'classify'; } catch (e) { return false; } });
  ok(cl && ids.every((id) => G.safeExample(id, 'en', cl.target || cl.text) === null), 'a classification: no example for any term');
  ok(cl && G.safeEntry('linear', 'en', cl.target || cl.text).meaning === G.entry('linear', 'en').meaning, 'a classification: the meaning still shows');
}

// ---------------------------------------------------------------- 5. the count script
{
  const rows = COUNT.count(corpus), byId = {};
  rows.forEach((r) => { byId[r.id] = r; });
  ids.forEach((id) => ok(byId[id] && byId[id].inGlossary, `the count lists the glossary term ${id}`));
  rows.filter((r) => r.total >= COUNT.MIN_USES).forEach((r) => ok(r.inGlossary || !!r.leftOut, `"${r.word}" is used ${r.total} times: in the glossary, or left out for a stated reason`));
  const top = rows.filter((r) => !r.leftOut).slice(0, 10);
  top.forEach((r) => ok(r.inGlossary, `the count's top terms are in the glossary: "${r.word}" (${r.total} uses)`));
  Object.keys(COUNT.LEFT_OUT).forEach((id) => ok(byId[id] && !byId[id].inGlossary && COUNT.LEFT_OUT[id].length > 10, `left out with a reason: ${id}`));
  ok(COUNT.CANDIDATES.every((c) => ids.indexOf(c.id) < 0), 'a candidate is not also a glossary term');
  const unused = rows.filter((r) => r.inGlossary && r.total === 0).map((r) => r.id);
  ok(unused.length === 0, `every glossary term is used in the app's own text (unused: ${unused.join(', ') || 'none'})`);
  ok(rows.filter((r) => r.inGlossary).every((r) => r.en > 0 && r.es > 0), 'every glossary term is found in English and in Spanish text');
  console.log(`Glossary count: ${rows.length} words tried over ${corpus.length} blocks of text; the most used glossary words: ${rows.filter((r) => r.inGlossary).slice(0, 8).map((r) => r.word + ' ' + r.total).join(', ')}.`);
}

// ---------------------------------------------------------------- 6. plain ES5, no DOM, the config
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'glossary.js'), 'utf8');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'glossary.js is plain ES5');
  ok(!/\.\.\.[a-zA-Z_\[]|\bclass\s|\basync\b|\bawait\b|\.includes\(|\.startsWith\(|\.endsWith\(|\.repeat\(|\.normalize\(|Object\.assign|\bSet\b|\bMap\b/.test(src), 'glossary.js uses no newer language features');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  ok(code.length > 2000 && code.length < src.length, 'the comments are taken out for the next check');
  ok(!/\bdocument\b|\bwindow\b|localStorage|sessionStorage|indexedDB|\bfetch\(|XMLHttpRequest|sendBeacon|Date\.now|new Date|Math\.random|innerHTML/.test(code), 'glossary.js has no DOM, storage, clock, random or network');
  ok(CONFIG.glossary && CONFIG.glossary.perBlock === 2, 'src/steps-config.js has the glossary section, perBlock 2');
  ok(!/perBlock\s*[:=]\s*[13-9]/.test(src.replace(/DEFAULTS = \{[^}]*\}/, '')), 'the limit is not hard-coded in the module');
  ok(typeof G.version === 'number' && G.version === DATA.version, 'the file has a version');
}

fails.slice(0, 40).forEach((f) => console.log('FAIL glossary: ' + f));
console.log(`Glossary: ${terms.length} terms in English and Spanish; mark() over ${blocks} blocks of text (${withMark} have a word to tap, ${marks} marks in all); ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
