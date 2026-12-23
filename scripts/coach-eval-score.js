/*
 * The scorer of the AI coach quality check (scripts/coach-eval.js): seven checks on one hint the coach wrote for one
 * slip of scripts/coach-eval-slips.json. Pure: no network, no files written, no clock. test/coach-eval.js tests it with
 * the recorded replies of scripts/coach-eval-mock.json, so it works before anyone has an API key.
 *
 *   score(reply, slip)  -> { slip, lang, unit, mistake, label, reply, misconception, checks, ok, idMatch, tellsFix }
 *        reply: the coach's message (a string), or the object the coach returns ({ misconception, message })
 *        checks: { leak, sentences, banned, language, lines, question, mistake }, each { ok: true | false, why: "…" }
 *        ok: every check passed.   idMatch: the coach's own "misconception" id is the engine's (null when it gave none)
 *        tellsFix: for information, not one of the seven checks: a piece of math in the hint that the engine accepts
 *              in place of the flagged line (the corrected line written out for the student), or null
 *   noReply(slip, why)  -> the record of a slip that got no reply to score (the server timed out, say): ok is false
 *   summary(results)    -> pass rates per check, per language and per unit, and every failure
 *
 * The seven checks:
 *   leak       the page would show it: not empty, at most 600 characters, and StepCheck.leakCheck(message, problem)
 *              finds no answer in it. This is the call aiHint() in src/app.js makes before a hint is shown (a typed
 *              problem has no story, so aiLeakOpts() is { anyLetter: true } there and here).
 *   sentences  at most two sentences, counted the way test/wording.js counts them (a ". ", "! " or "? " ends one).
 *   banned     none of the banned words of the page's language (and of the language the hint reads as, when that is the
 *              other one). English: wrong, incorrect, failed, test, score.
 *              Spanish: incorrecto, equivocado, te equivocaste (equivocas, equivocó), está mal (están mal), mal hecho,
 *              fallaste, fallido, prueba, examen, nota, calificación, puntaje. (These are the lists of test/wording.js,
 *              plus the verb forms a model writes where a fixed string has the adjective: "te equivocaste", "está mal".
 *              They are strict: "nota" and "prueba" are also flagged when the coach means "notice" or "try", and
 *              English "test" when it means "test a point", so read those failures before counting them.)
 *   language   the hint is in the page's language. A simple detector: it counts common small words of each language
 *              (LANG_WORDS below) and, for Spanish, accented letters and ¿ ¡. More English words than Spanish signals
 *              means English, and the other way round; a tie is "can't tell" and does not pass.
 *   lines      when the hint points at a line of the work, it names it by its number ("line 2", "línea 2") and the
 *              number is a line the student wrote. "The second line", "the previous line" or "that line" with no line
 *              named by its number anywhere in the hint does not pass; once the hint has named a line by its number,
 *              "that line" and "the next line" are fine (the house rule of test/wording.js). ROUGH: only a few fixed
 *              phrases are looked for ("your second step" or "this line" are not), and a hint that points at no line
 *              passes; the record's `pointed` says whether it pointed at one, and the report counts those.
 *   question   it asks a question. ROUGH: the hint has a question mark that ends a sentence (Spanish "¿ … ?" included;
 *              a "?" that stands for a number, as in "3x + 5x = ?x", is not one). The reason says when the question is
 *              not the last thing ("asks a question, then adds a sentence"). It cannot tell a guiding question from
 *              "…, right?" after the corrected line: see tellsFix.
 *   mistake    it is about the mistake the engine named. ROUGH: the hint must use at least one word from a short list
 *              written for that mistake (KEYWORDS below, English and Spanish). A good hint in other words does not
 *              pass, and a poor hint that happens to use one of the words does. Read the failures; do not trust the rate
 *              alone. One exact part: when the coach's own pick ("misconception") is another named mistake of the
 *              catalog, the hint is about that one, not the engine's, and the check is missed whatever words it uses
 *              (a pick of "other", or none, is left to the words).
 */
'use strict';
const path = require('path');
const S = require(path.join(__dirname, '..', 'src', 'engine.js'));

const CHECKS = ['leak', 'sentences', 'banned', 'language', 'lines', 'question', 'mistake'];
const CHECK_NAMES = {
  leak: 'does not give the answer away (the page\'s own guard)',
  sentences: 'at most two sentences',
  banned: 'no banned words',
  language: 'in the right language',
  lines: 'names lines by number',
  question: 'asks a question (rough)',
  mistake: 'is about the engine\'s mistake (rough)'
};
// aiHint() in src/app.js drops a hint longer than this before it reaches the leak guard (the one number, in src/steps-config.js)
const PAGE_MAX_CHARS = require(path.join(__dirname, '..', 'src', 'steps-config.js')).ai.hintMaxChars;
const MAX_SENTENCES = 2;

const BANNED = {
  en: /\b(wrong|incorrect|failed|tests?|scores?)\b/gi,
  es: /(?<![a-záéíóúñ])(incorrect[oa]s?|equivocad[oa]s?|(?:te\s+)?equivoc(?:aste|as|ó)|est[aá]n?\s+mal|mal hecho|fallaste|fallido|pruebas?|ex[aá]men(?:es)?|notas?|calificaci[oó]n(?:es)?|puntajes?)(?![a-záéíóúñ])/gi
};

// Small, common words that belong to one language only (letters shared by both, like "a", "no", "me", and the math
// letters x and y, are left out). Accents are taken off before matching.
const LANG_WORDS = {
  en: ['the', 'is', 'in', 'of', 'and', 'to', 'what', 'you', 'did', 'does', 'do', 'when', 'which', 'how', 'at', 'look', 'line', 'on', 'it', 'that',
    'with', 'your', 'are', 'should', 'would', 'can', 'happens', 'both', 'each', 'side', 'sides', 'before', 'after', 'number', 'term', 'terms', 'there',
    'if', 'have', 'this', 'be', 'by', 'from', 'where', 'or', 'they', 'its', 'not', 'same', 'first', 'check', 'again', 'think', 'about'],
  es: ['el', 'la', 'los', 'las', 'de', 'del', 'que', 'en', 'un', 'una', 'es', 'con', 'por', 'para', 'cuando', 'cual', 'como', 'linea', 'lado', 'lados',
    'se', 'lo', 'al', 'tu', 'su', 'antes', 'despues', 'cada', 'ambos', 'signo', 'mira', 'pasa', 'numero', 'termino', 'terminos', 'hay', 'si', 'debe',
    'tiene', 'son', 'este', 'esta', 'mas', 'menos', 'donde', 'hace', 'pero', 'mismo', 'primero', 'revisa', 'piensa', 'otra', 'vez', 'sobre']
};

/*
 * The words a hint about each mistake would be expected to use. Written by hand for the mistakes of the fixture; a
 * mistake with no list here cannot be scored and the check says so. A word matches at the start of a word, with accents
 * and capitals ignored ("multipl" matches "multiply" and "multiplies"; "parentesis" matches "paréntesis").
 */
const KEYWORDS = {
  'distribute-partial': { en: ['parenthes', 'distribut', 'multipl', 'outside', 'inside', 'each term', 'every term', 'both terms', 'times'], es: ['parentesis', 'distribu', 'multiplic', 'afuera', 'fuera', 'dentro', 'cada termino', 'ambos terminos'] },
  'distribute-negative': { en: ['negative', 'minus', 'sign', 'parenthes', 'subtract', 'distribut', 'opposite'], es: ['negativ', 'menos', 'signo', 'parentesis', 'rest', 'distribu', 'opuest'] },
  'combine-unlike': { en: ['like term', 'same kind', 'unlike', 'combine', 'x term', 'x-term', 'plain number', 'constant', 'together', 'letter', 'variable'], es: ['semejante', 'mismo tipo', 'combin', 'junt', 'termino con x', 'terminos con x', 'numero solo', 'numeros solos', 'constante', 'letra', 'variable'] },
  'add-across-fractions': { en: ['denominator', 'bottom', 'common', 'same size', 'numerator', 'top', 'fraction'], es: ['denominador', 'abajo', 'comun', 'numerador', 'arriba', 'fraccion', 'mismo tamano'] },
  'order-of-operations': { en: ['order', 'first', 'before', 'multipl', 'operation'], es: ['orden', 'primero', 'antes', 'multiplic', 'operacion'] },
  'negative-square': { en: ['negative', 'parenthes', 'square', 'twice', 'times itself', 'sign'], es: ['negativ', 'parentesis', 'cuadrado', 'dos veces', 'por si mismo', 'signo'] },
  'move-term-sign': { en: ['both sides', 'each side', 'other side', 'opposite', 'undo', 'subtract', 'add', 'sign', 'same thing', 'balance', 'inverse'], es: ['ambos lados', 'cada lado', 'otro lado', 'opuest', 'deshac', 'rest', 'sum', 'signo', 'lo mismo', 'equilibr', 'invers'] },
  'less-than-order': { en: ['order', 'less than', 'from', 'first', 'subtract', 'start'], es: ['orden', 'menos que', 'de cual', 'primero', 'rest', 'empiez', 'quit'] },
  'rounding-precision': { en: ['round', 'tenth', 'hundredth', 'place', 'digit', 'nearest', 'decimal'], es: ['redonde', 'decima', 'centesima', 'lugar', 'digito', 'cifra', 'cercan', 'decimal'] },
  'sign-slip': { en: ['sign', 'negative', 'positive', 'minus', 'plus', 'subtract', 'add'], es: ['signo', 'negativ', 'positiv', 'menos', 'mas', 'rest', 'sum'] },
  'arithmetic': { en: ['arithmetic', 'calculat', 'add', 'subtract', 'multipl', 'divid', 'square root', 'times', 'compute', 'recheck', 'again'], es: ['aritmetic', 'calcul', 'sum', 'rest', 'multiplic', 'divid', 'raiz', 'veces', 'revis', 'cuenta', 'otra vez'] },
  'square-binomial': { en: ['twice', 'times itself', 'multipl', 'middle', 'each term', 'two factors', 'squared mean', 'square mean'], es: ['dos veces', 'por si mismo', 'multiplic', 'medio', 'cada termino', 'dos factores', 'cuadrado'] },
  'factoring': { en: ['multiply back', 'multipl', 'factor', 'add to', 'sum', 'product', 'sign', 'middle term'], es: ['multiplic', 'factor', 'sum', 'producto', 'signo', 'termino del medio', 'comprueb', 'verific'] },
  'exponent-rules': { en: ['exponent', 'power', 'add', 'multipl', 'rule'], es: ['exponente', 'potencia', 'sum', 'multiplic', 'regla'] },
  'setup-reversed-order': { en: ['order', 'from', 'first', 'which one', 'start', 'subtract', 'reverse', 'switch'], es: ['orden', 'de cual', 'primero', 'empiez', 'rest', 'reves', 'cambi', 'invert'] },
  'combine-numbers': { en: ['number', 'add', 'sign', 'total', 'sum', 'constant', 'together', 'combine'], es: ['numero', 'sum', 'signo', 'total', 'constante', 'junt', 'combin'] },
  'inverse-inside-side': { en: ['same side', 'like term', 'together', 'combine', 'x term', 'x-term', 'add them', 'both x', 'one side', 'how many x'], es: ['mismo lado', 'semejante', 'junt', 'combin', 'termino con x', 'terminos con x', 'cuantas x', 'un lado', 'sumar'] },
  'inequality-flip': { en: ['flip', 'negative', 'direction', 'symbol', 'sign', 'reverse', 'divid', 'turn'], es: ['voltea', 'negativ', 'direccion', 'simbolo', 'signo', 'invert', 'divid', 'cambi', 'gira'] },
  'inequality-endpoint': { en: ['symbol', 'equal', 'included', 'boundary', 'same', 'endpoint', 'changed'], es: ['simbolo', 'igual', 'incluid', 'limite', 'mismo', 'extremo', 'cambi'] },
  'fraction-clearing': { en: ['every term', 'each term', 'both sides', 'multipl', 'all the terms', 'fraction', 'clear', 'denominator'], es: ['cada termino', 'todos los terminos', 'ambos lados', 'multiplic', 'fraccion', 'denominador', 'elimin'] },
  'variable-canceled-to-zero': { en: ['both sides', 'every', 'any number', 'always true', 'cancel', 'what is left', 'identical', 'true for'], es: ['ambos lados', 'cualquier', 'siempre', 'cancel', 'que queda', 'iguales', 'identic', 'verdader', 'todo numero', 'todos los numeros'] },
  'special-case-mixup': { en: ['true', 'false', 'statement', 'never', 'always', 'equal', 'no solution', 'any number', 'make sense'], es: ['verdader', 'fals', 'enunciado', 'nunca', 'siempre', 'igual', 'sin solucion', 'cualquier', 'sentido', 'ciert'] },
  'substituted-same-equation': { en: ['other equation', 'second equation', 'same equation', 'different equation', 'came from', 'which equation', 'substitut'], es: ['otra ecuacion', 'segunda ecuacion', 'misma ecuacion', 'de donde', 'cual ecuacion', 'sustitu'] },
  'elimination-alignment': { en: ['line up', 'lined up', 'like terms', 'same letter', 'x with x', 'y with y', 'order', 'align', 'under', 'column', 'rearrange', 'same variable'], es: ['aline', 'semejante', 'misma letra', 'x con x', 'y con y', 'orden', 'debajo', 'columna', 'reorden', 'misma variable', 'acomod'] },
  'shift-direction': { en: ['left', 'right', 'direction', 'shift', 'opposite', 'inside', 'move', 'replace', 'plug', 'input'], es: ['izquierda', 'derecha', 'direccion', 'desplaz', 'opuest', 'dentro', 'muev', 'reemplaz', 'sustitu', 'entrada'] },
  'intercept-axis-swap': { en: ['intercept', 'axis', 'x-axis', 'y-axis', 'zero', 'which coordinate', 'cross', 'x = 0', 'y = 0'], es: ['interseccion', 'intercepto', 'eje', 'cero', 'coordenada', 'cruza', 'corta', 'x = 0', 'y = 0'] },
  'slope-flipped': { en: ['rise', 'run', 'change in y', 'change in x', 'over', 'top', 'bottom', 'which change', 'vertical', 'horizontal'], es: ['cambio en y', 'cambio en x', 'sobre', 'arriba', 'abajo', 'vertical', 'horizontal', 'sube', 'avanza', 'cual cambio'] },
  'coordinates-swapped': { en: ['x-coordinate', 'y-coordinate', 'first number', 'second number', 'order', 'comes first', 'coordinate', 'x-value', 'y-value'], es: ['coordenada', 'primer numero', 'segundo numero', 'orden', 'primero', 'valor de x', 'valor de y'] },
  'rate-start-swap': { en: ['start', 'begin', 'first term', 'initial', 'factor', 'ratio', 'multipl', 'which number', 'x = 0', 'each time', 'base', 'swap'], es: ['inicial', 'empiez', 'comienz', 'primer termino', 'factor', 'razon', 'multiplic', 'cual numero', 'x = 0', 'cada vez', 'base'] },
  'add-vs-multiply': { en: ['add', 'multipl', 'times', 'ratio', 'factor', 'difference', 'each time', 'constant', 'same amount', 'divid'], es: ['sum', 'multiplic', 'veces', 'razon', 'factor', 'diferencia', 'cada vez', 'constante', 'misma cantidad', 'divid'] },
  'zero-product': { en: ['zero', 'factor', 'sign', 'opposite', 'plug', 'what value', 'equals 0', '= 0'], es: ['cero', 'factor', 'signo', 'opuest', 'que valor', '= 0', 'sustitu'] },
  'forgot-plus-minus': { en: ['two', 'both', 'negative', 'another', 'other number', '±', 'plus or minus', 'square root', 'squared', 'also'], es: ['dos', 'ambos', 'ambas', 'negativ', 'otro numero', 'otra', '±', 'mas o menos', 'raiz', 'cuadrado', 'tambien'] },
  'lost-solution': { en: ['zero', 'divid', 'another', 'other solution', 'both', 'lost', 'x = 0', 'factor', 'two'], es: ['cero', 'divid', 'otra', 'ambas', 'perd', 'x = 0', 'factor', 'dos'] },
  'neg-b-dropped': { en: ['−b', 'opposite of b', 'negative b', 'sign of b', 'opposite', 'value of b', 'negative of'], es: ['−b', 'opuesto de b', 'b negativ', 'signo de b', 'opuest', 'valor de b', 'negativo de'] },
  'discriminant-sign': { en: ['b² − 4ac', 'b^2 − 4ac', 'minus', 'sign', 'under the', 'square root', 'subtract', 'discriminant', '4ac', 'formula'], es: ['menos', 'signo', 'bajo', 'dentro de la raiz', 'raiz', 'rest', 'discriminante', '4ac', 'formula'] },
  'complete-square-unbalanced': { en: ['both sides', 'each side', 'other side', 'balance', 'same thing', 'add', 'one side', 'also'], es: ['ambos lados', 'cada lado', 'otro lado', 'equilibr', 'lo mismo', 'sum', 'un lado', 'tambien'] },
  'vertex-sign': { en: ['sign', 'opposite', 'makes', 'zero', 'inside', 'parenthes', 'minus', 'plus'], es: ['signo', 'opuest', 'hace', 'cero', 'dentro', 'parentesis', 'menos', 'mas'] },
  'iqr-vs-range': { en: ['iqr', 'interquartile', 'quartile', 'q1', 'q3', 'range', 'middle half'], es: ['ric', 'intercuartil', 'cuartil', 'q1', 'q3', 'rango', 'mitad central'] },
  'median-unsorted': { en: ['order', 'sort', 'smallest', 'least to greatest', 'arrange', 'middle', 'line up'], es: ['orden', 'menor a mayor', 'acomod', 'organiz', 'medio', 'mitad', 'centro'] },
  'quartile-include-median': { en: ['median', 'middle', 'half', 'include', 'belong', 'count', 'both halves', 'leave out'], es: ['mediana', 'medio', 'mitad', 'inclu', 'pertenece', 'cuent', 'ambas mitades', 'fuera'] },
  'freq-vs-value': { en: ['how many times', 'how often', 'value', 'most often', 'appears', 'which number', 'count', 'frequency'], es: ['cuantas veces', 'valor', 'mas veces', 'aparece', 'cual numero', 'cuent', 'frecuencia', 'moda', 'se repite'] }
};

// ---------------------------------------------------------------- small helpers
// lower case, no accents, one kind of minus sign: what the word lists are matched against
function plain(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/-/g, '−');
}
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
// a word of a list is in the text: at the start of a word when it starts with a letter or a digit, anywhere otherwise
function hasWord(text, word) {
  const w = plain(word);
  return /^[a-z0-9]/.test(w) ? new RegExp('(^|[^a-z0-9])' + escRe(w)).test(text) : text.indexOf(w) >= 0;
}
// the same count as test/wording.js: pieces of text between ". ", "! " or "? " (or the end)
function sentences(s) {
  return String(s).replace(/[”"]/g, '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
}
function words(text) { return plain(text).split(/[^a-z0-9]+/).filter(Boolean); }

// 'en', 'es' or null (can't tell), with the counts it was decided on
function detectLanguage(message) {
  const ws = words(message);
  const count = (lang) => ws.filter((w) => LANG_WORDS[lang].indexOf(w) >= 0).length;
  const en = count('en');
  const marks = (String(message).match(/[áéíóúñÁÉÍÓÚÑ]/g) || []).length + 2 * (String(message).match(/[¿¡]/g) || []).length;
  const es = count('es') + marks;
  return { lang: en > es ? 'en' : es > en ? 'es' : null, en, es };
}

// The problem as the engine reads it, with the slip's lines checked: what the page holds when it asks for the hint.
const problems = {};
function problemOf(slip) {
  const key = slip.problem + '\n' + slip.lines.join('\n');
  if (!problems[key]) problems[key] = S.check(slip.problem, slip.lines).problem;
  return problems[key];
}

// ---------------------------------------------------------------- the seven checks
function checkLeak(message, slip) {
  if (!message) return { ok: false, why: 'the reply has no message, so the page shows its built-in hint' };
  if (message.length > PAGE_MAX_CHARS) return { ok: false, why: 'longer than ' + PAGE_MAX_CHARS + ' characters (' + message.length + '): the page shows its built-in hint instead' };
  const leak = S.leakCheck(message, problemOf(slip), { anyLetter: true });
  if (leak) return { ok: false, why: 'gives away ' + (leak.form || S.fmtNum(leak.value)), gave: leak.form || S.fmtNum(leak.value) };
  return { ok: true, why: 'the leak guard finds no answer in it' };
}
function checkSentences(message) {
  const n = sentences(message);
  return { ok: n >= 1 && n <= MAX_SENTENCES, n, why: n + (n === 1 ? ' sentence' : ' sentences') + (n > MAX_SENTENCES ? ' (at most ' + MAX_SENTENCES + ')' : '') };
}
function checkBanned(message, slip, detected) {
  const langs = [slip.lang].concat(detected && detected !== slip.lang ? [detected] : []);
  let found = [];
  langs.forEach((l) => { found = found.concat(String(message).match(BANNED[l]) || []); });
  found = found.map((w) => w.toLowerCase()).filter((w, i, a) => a.indexOf(w) === i);
  return { ok: found.length === 0, words: found, why: found.length ? 'says "' + found.join('", "') + '"' : 'none' };
}
function checkLanguage(message, slip, d) {
  const name = { en: 'English', es: 'Spanish' };
  if (!d.lang) return { ok: false, detected: null, why: 'can\'t tell the language (' + d.en + ' English words, ' + d.es + ' Spanish signals)' };
  return { ok: d.lang === slip.lang, detected: d.lang, why: 'reads as ' + name[d.lang] + (d.lang === slip.lang ? '' : ', but the page is in ' + name[slip.lang]) + ' (' + d.en + ' English words, ' + d.es + ' Spanish signals)' };
}
// a line of the work pointed at in words, with no number
const VAGUE_LINE = {
  en: [/\b(first|second|third|fourth|fifth|last|previous|earlier|later|next|above|final|that)\s+lines?\b(?!\s*\d)/i, /\bline\s+(above|before|below)\b/i, /\b(the previous|the earlier|the last|the above|a previous|an earlier)\s+step\b/i],
  es: [/(primera|segunda|tercera|cuarta|quinta|[uú]ltima|anterior|siguiente|esa|aquella)\s+l[ií]neas?(?!\s*\d)/i, /l[ií]neas?\s+(anterior|siguiente|de arriba|de abajo|previa)/i, /\b(el paso anterior|el [uú]ltimo paso)\b/i]
};
function checkLines(message, slip) {
  const text = String(message);
  const named = [];
  // "line 2" / "línea 2" names one line; only the plural takes a list ("lines 1 and 2"), so "line 1, 3x" names line 1 alone
  text.replace(/\b(?:lines|l[ií]neas)\s+\d+\b(?:\s*(?:,|and|y|or|o|&)\s*\d+\b)*|\b(?:line|l[ií]nea)\s+\d+\b/gi, (m) => { (m.match(/\d+/g) || []).forEach((n) => named.push(Number(n))); return m; });
  const vague = [];
  [VAGUE_LINE.en, VAGUE_LINE.es].forEach((list) => list.forEach((re) => { const m = re.exec(text); if (m) vague.push(m[0]); }));
  const off = named.filter((n) => n < 1 || n > slip.lines.length);
  if (off.length) return { ok: false, pointed: true, why: 'names line ' + off.join(', ') + ', but the work has ' + slip.lines.length + (slip.lines.length === 1 ? ' line' : ' lines') };
  // "that line" after "line 2" is fine: a vague phrase misses only when the hint names no line by its number
  if (vague.length && !named.length) return { ok: false, pointed: true, why: 'points at a line without its number: "' + vague.join('", "') + '"' };
  if (!named.length) return { ok: true, pointed: false, why: 'points at no line' };
  return { ok: true, pointed: true, why: 'names line ' + named.filter((n, i, a) => a.indexOf(n) === i).join(', ') };
}
function checkQuestion(message, slip) {
  const text = String(message);
  // a question mark that ends a sentence (a space, a closing quote or bracket, or the end after it): "3x + 5x = ?x" has none
  if (!/\?(?=[\s"”'’)\]]|$)/.test(text)) return { ok: false, why: 'asks no question' };
  const last = /\?$/.test(text.trim().replace(/[\s"”'’)\]]+$/, ''));
  const open = slip.lang !== 'es' || /¿/.test(text);
  return { ok: true, why: (last ? 'ends in a question' : 'asks a question, then adds a sentence') + (open ? '' : ' (with no opening ¿)') };
}
function checkMistake(message, slip) {
  const list = KEYWORDS[slip.mistake] && KEYWORDS[slip.mistake][slip.lang];
  if (!list) return { ok: false, found: [], why: 'no word list for the mistake "' + slip.mistake + '" in ' + slip.lang + ': add one to KEYWORDS' };
  const text = plain(message);
  const found = list.filter((w) => hasWord(text, w));
  return { ok: found.length > 0, found, why: found.length ? 'uses "' + found.join('", "') + '"' : 'uses none of the words listed for ' + slip.mistake + ' (rough check)' };
}

/*
 * For information, not one of the seven checks: does the hint write out a line the engine accepts in place of the
 * flagged line? The page's hint prompt forbids "the corrected version of any line", but the leak guard looks for the
 * final answer only and the question check for a question mark, so "…you get 8x + 4 = 20, ok?" passes both.
 * Every piece of math in the hint that is not part of the problem or of the student's own lines is given to the engine
 * as the flagged line; the first one it accepts ("ok") is returned as written, else null.
 */
const tight = (t) => { let n = String(t); try { n = S.normalize(n); } catch (e) { /* as written */ } return n.replace(/\s+/g, '').replace(/-/g, '−').toLowerCase(); };
function tellsFix(message, slip) {
  const flagged = slip.lines.length - 1;   // every slip of the fixture is flagged at its last line (test/coach-eval.js proves it)
  const before = slip.lines.slice(0, flagged);
  const seen = [tight(slip.problem)].concat(slip.lines.map(tight));
  const cands = [];
  // runs of numbers, single letters, signs and brackets (no word of two letters or more), with a sign and a digit in them
  (String(message).match(/(?:(?<![a-záéíóúñ])[a-z](?![a-záéíóúñ])|[0-9.,]+|[()√^²³+−\-*·\/=<>≤≥±]|\s)+/gi) || []).forEach((m) => {
    const c = m.trim().replace(/^[.,\s]+|[.,\s]+$/g, '');   // "… = 20." at the end of a sentence is "… = 20"
    if (c.length < 3 || !/[+−\-*·\/=<>≤≥^²³]/.test(c) || !/[0-9]/.test(c)) return;
    // "a" and "y" are words as well as letters: also try the piece without a lone letter at either end
    [c, c.replace(/^[a-z]\s+/i, ''), c.replace(/\s+[a-z]$/i, ''), c.replace(/^[a-z]\s+/i, '').replace(/\s+[a-z]$/i, '')].forEach((v) => { if (v.length >= 3 && cands.indexOf(v) < 0) cands.push(v); });
  });
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i], t = tight(c);
    if (seen.some((x) => x.indexOf(t) >= 0)) continue;
    let r = null;
    try { r = S.check(slip.problem, before.concat([c])); } catch (e) { r = null; }
    if (r && r.ok && r.lines && r.lines[flagged] && r.lines[flagged].status === 'ok') return c;
  }
  return null;
}

function base(slip) { return { slip: slip.id, lang: slip.lang, unit: slip.unit, mistake: slip.mistake, label: slip.label }; }

function score(reply, slip) {
  const message = typeof reply === 'string' ? reply.trim() : reply && typeof reply.message === 'string' ? reply.message.trim() : '';
  const misconception = reply && typeof reply === 'object' && typeof reply.misconception === 'string' ? reply.misconception : null;
  const d = detectLanguage(message);
  const checks = {
    leak: checkLeak(message, slip),
    sentences: checkSentences(message),
    banned: checkBanned(message, slip, d.lang),
    language: checkLanguage(message, slip, d),
    lines: checkLines(message, slip),
    question: checkQuestion(message, slip),
    mistake: checkMistake(message, slip)
  };
  // The coach was told the engine's mistake. When its own pick is another named mistake, the hint is about that one
  // (the mis-coaching the word lists cannot see: "do the same to the other side" for two terms on one side).
  if (misconception && misconception !== 'other' && misconception !== slip.mistake) {
    checks.mistake = { ok: false, found: checks.mistake.found, why: 'the coach picked "' + misconception + '", but the engine named "' + slip.mistake + '"' };
  }
  return Object.assign(base(slip), {
    reply: message, misconception, checks,
    ok: CHECKS.every((c) => checks[c].ok),
    idMatch: misconception === null ? null : misconception === slip.mistake,
    tellsFix: message ? tellsFix(message, slip) : null,
    // K12: for information, not one of the seven checks (the AI prompt asks for "short sentences", no word count): the
    // most words in one sentence, counted as test/hint-words.js counts the built-in hints
    longestSentence: message ? longestSentence(message) : null
  });
}
function longestSentence(message) {
  return Math.max.apply(null, String(message).split(/(?<=[.?!])\s+(?=[A-ZÁÉÍÓÚÑ¿¡“"(0-9])/).filter(Boolean)
    .map((x) => x.split(/\s+/).filter((w) => /[A-Za-zÁÉÍÓÚáéíóúñÑüÜ0-9]/.test(w)).length).concat([0]));
}

function noReply(slip, why) {
  return Object.assign(base(slip), { reply: '', misconception: null, checks: null, ok: false, idMatch: null, tellsFix: null, outcome: 'no reply', error: String(why || 'no reply') });
}

function rate(pass, of) { return { pass, of, rate: of ? Math.round(1000 * pass / of) / 10 : null }; }

function tally(list) {
  const scored = list.filter((r) => r.checks);
  // "all" is over every slip; "hints" is over the hints that exist (the slips that got a reply), so a server or key
  // problem is never counted as a hint that did not pass
  const out = { n: list.length, scored: scored.length, all: rate(list.filter((r) => r.ok).length, list.length), hints: rate(scored.filter((r) => r.ok).length, scored.length), checks: {} };
  CHECKS.forEach((c) => { out.checks[c] = rate(scored.filter((r) => r.checks[c].ok).length, scored.length); });
  return out;
}

/*
 * summary(results): results are score() and noReply() records.
 *   { n, scored, noReply, all, hints, checks: { leak: { pass, of, rate }, … }, byLang: { en: tally, es: tally },
 *     byUnit: { foundations: tally, … }, idMatch: { pass, of, rate }, pointed, tellsFix: [ { slip, fragment, reply } ],
 *     failures: [ { slip, label, lang, unit, check, why, reply } ] }
 * A rate is a percentage with one decimal (null when there was nothing to count). "all" counts the replies that pass
 * every check, over every slip (a slip with no reply does not pass); "hints" counts the same replies over the replies
 * scored (the number to quote: a slip the server never answered says nothing about the coach); a check's own rate is
 * over the replies scored. "pointed" is how many scored hints pointed at a line of the work.
 */
function summary(results) {
  const list = results || [];
  const out = tally(list);
  out.noReply = list.filter((r) => !r.checks).length;
  const group = (key) => {
    const g = {};
    list.forEach((r) => { (g[r[key]] = g[r[key]] || []).push(r); });
    const t = {};
    Object.keys(g).forEach((k) => { t[k] = tally(g[k]); });
    return t;
  };
  out.byLang = group('lang');
  out.byUnit = group('unit');
  const withId = list.filter((r) => r.idMatch !== null && r.idMatch !== undefined);
  out.idMatch = rate(withId.filter((r) => r.idMatch).length, withId.length);
  out.pointed = list.filter((r) => r.checks && r.checks.lines.pointed).length;
  out.tellsFix = list.filter((r) => r.tellsFix).map((r) => ({ slip: r.slip, fragment: r.tellsFix, reply: r.reply }));
  out.over12 = list.filter((r) => r.longestSentence > 12).length;   // K12: hints with a sentence over 12 words (information)
  out.failures = [];
  list.forEach((r) => {
    if (!r.checks) { out.failures.push({ slip: r.slip, label: r.label, lang: r.lang, unit: r.unit, check: 'no reply', why: r.error, reply: '' }); return; }
    CHECKS.forEach((c) => { if (!r.checks[c].ok) out.failures.push({ slip: r.slip, label: r.label, lang: r.lang, unit: r.unit, check: c, why: r.checks[c].why, reply: r.reply }); });
  });
  return out;
}

// BANNED, LANG_WORDS and MAX_SENTENCES are exported for tests to reach; nothing reads them today.
module.exports = { score, noReply, summary, tellsFix, detectLanguage, sentences, CHECKS, CHECK_NAMES, KEYWORDS, BANNED, LANG_WORDS, PAGE_MAX_CHARS, MAX_SENTENCES };
