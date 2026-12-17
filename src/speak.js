/*
 * Algebra Step Checker: reading math as words (six improvements, Part 1, item 1, "Read aloud").
 *  - say(text, lang) -> the words to speak for a problem, a story, a hint, an example line or a card, in English
 *    ('en') or Spanish ('es'). It reads only the text it is given, so it can never say anything that is not on the
 *    screen. Words in a sentence stay as written; the math between them becomes words:
 *      "3x² − 5 ≤ 7" -> "3 x squared minus 5 is less than or equal to 7";  "−4" -> "negative 4", "x − 4" -> "x minus 4";
 *      "3/4" -> "3 over 4";  "2(x + 1)" -> "2 times the quantity x plus 1";  "√49" -> "the square root of 49";
 *      "f(x)" -> "f of x";  "(2, 3)" -> "the point 2, 3".
 *    It reads every symbol the math engine reads (src/engine.js normalize) and every key of the math keyboard, typed
 *    either way ("x^2" or "x²", "<=" or "≤", "sqrt(49)" or "√49", "*" or "·" or "×", "+/-" or "±").
 *    It never throws and never leaves a raw math symbol in what it returns (test/speak.js).
 *  - parts(text, lang, maxChars) -> the same words cut at sentence ends into short pieces, one utterance each.
 *  - pickVoice(voices, lang, prefs) -> the voice to use, or null. Only a voice whose localService is exactly true is
 *    ever returned (a cloud voice would send the text to a server). English: en-US, then any en-*. Spanish: es-US,
 *    then es-MX, then any es-*. null means: hide the button.
 *  - plan(text, lang, voices, prefs) -> { voice, lang, rate, pieces } for one press of the button, or null when
 *    the page must not speak (no voice on the device for the language, or nothing to read).
 *  - isLocal(voice), canSpeak(synth, voices, lang, prefs), settings(cfg): small pure helpers for the page.
 * The numbers and the language lists are the `speech` section of src/steps-config.js.
 * No DOM, storage, clock or network: the page (src/app.js) owns speechSynthesis. UMD (window.StepCheckSpeak). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./steps-config.js'));
  else root.StepCheckSpeak = factory(root.StepCheckStepsConfig);
}(typeof self !== 'undefined' ? self : this, function (STEPS) {
  'use strict';

  // ------------------------------------------------------------------ words
  var WORDS = {
    en: {
      plus: 'plus', minus: 'minus', neg: 'negative', pos: 'positive', times: 'times', div: 'divided by', over: 'over',
      eq: 'equals', lt: 'is less than', gt: 'is greater than', le: 'is less than or equal to',
      ge: 'is greater than or equal to', ne: 'is not equal to', approx: 'is about', pm: 'plus or minus',
      sqrt: 'the square root of', sqrtName: 'square root', cbrt: 'the cube root of', abs: 'the absolute value of',
      qty: 'the quantity', of: 'of', sub: 'sub', squared: 'squared', cubed: 'cubed', power: 'to the power',
      ordPow: { 1: 'to the first power', 4: 'to the fourth power', 5: 'to the fifth power', 6: 'to the sixth power',
        7: 'to the seventh power', 8: 'to the eighth power', 9: 'to the ninth power', 10: 'to the tenth power' },
      point: 'the point', points: 'the points', interval: 'the interval from', to: 'to', set: 'the set', and: 'and', or: 'or',
      percent: 'percent', degree: ['degree', 'degrees'], fahrenheit: 'Fahrenheit', celsius: 'Celsius',
      dollar: ['dollar', 'dollars'], cent: ['cent', 'cents'], moneyAnd: 'and', dec: 'point', infinity: 'infinity',
      pi: 'pi', sigma: 'sigma', mu: 'mu', soOn: 'and so on', per: 'per', slash: 'slash', caret: 'the power sign',
      blank: 'blank', goesTo: 'goes to', up: 'up arrow', down: 'down arrow', arrow: 'arrow', so: 'so',
      mixedAnd: 'and', number: 'number', about: 'about', bar: 'bar', range: 'to', square: 'square', cubic: 'cubic',
      y: 'y',
      sign: { eq: 'the equals sign', lt: 'the less than sign', gt: 'the greater than sign', le: 'the less than or equal to sign',
        ge: 'the greater than or equal to sign', ne: 'the not equal sign', approx: 'the about equal sign',
        minus: 'the minus sign', plus: 'the plus sign' },
      inclBoth: 'including {a} and {b}', inclLeft: 'including {a} but not {b}', inclRight: 'including {b} but not {a}',
      exclBoth: 'not including {a} or {b}', exclOne: 'not including {a}', inclOne: 'including {a}'
    },
    es: {
      plus: 'más', minus: 'menos', neg: 'menos', pos: 'más', times: 'por', div: 'dividido entre', over: 'sobre',
      eq: 'es igual a', lt: 'es menor que', gt: 'es mayor que', le: 'es menor o igual que',
      ge: 'es mayor o igual que', ne: 'no es igual a', approx: 'es aproximadamente', pm: 'más menos',
      sqrt: 'la raíz cuadrada de', sqrtName: 'raíz cuadrada', cbrt: 'la raíz cúbica de', abs: 'el valor absoluto de',
      qty: 'la cantidad', of: 'de', sub: 'sub', squared: 'al cuadrado', cubed: 'al cubo', power: 'elevado a',
      ordPow: { 1: 'a la primera potencia', 4: 'a la cuarta potencia', 5: 'a la quinta potencia', 6: 'a la sexta potencia',
        7: 'a la séptima potencia', 8: 'a la octava potencia', 9: 'a la novena potencia', 10: 'a la décima potencia' },
      point: 'el punto', points: 'los puntos', interval: 'el intervalo desde', to: 'hasta', set: 'el conjunto', and: 'y', or: 'o',
      percent: 'por ciento', degree: ['grado', 'grados'], fahrenheit: 'Fahrenheit', celsius: 'Celsius',
      dollar: ['dólar', 'dólares'], cent: ['centavo', 'centavos'], moneyAnd: 'con', dec: 'punto', infinity: 'infinito',
      pi: 'pi', sigma: 'sigma', mu: 'mu', soOn: 'y así sucesivamente', per: 'por', slash: 'barra',
      caret: 'el signo de potencia', blank: 'espacio en blanco', goesTo: 'va a', up: 'flecha hacia arriba',
      down: 'flecha hacia abajo', arrow: 'flecha', so: 'entonces', mixedAnd: 'y', number: 'número',
      about: 'aproximadamente', bar: 'barra', range: 'a', square: 'cuadrados', cubic: 'cúbicos',
      y: 'i griega',
      sign: { eq: 'el signo igual', lt: 'el signo menor que', gt: 'el signo mayor que', le: 'el signo menor o igual que',
        ge: 'el signo mayor o igual que', ne: 'el signo no igual', approx: 'el signo de aproximadamente',
        minus: 'el signo menos', plus: 'el signo más' },
      inclBoth: 'incluyendo {a} y {b}', inclLeft: 'incluyendo {a} pero no {b}', inclRight: 'incluyendo {b} pero no {a}',
      exclBoth: 'sin incluir {a} ni {b}', exclOne: 'sin incluir {a}', inclOne: 'incluyendo {a}'
    }
  };

  // units written short after a number: [English one, English many, Spanish one, Spanish many]
  var UNITS = {
    cm: ['centimeter', 'centimeters', 'centímetro', 'centímetros'], mm: ['millimeter', 'millimeters', 'milímetro', 'milímetros'],
    km: ['kilometer', 'kilometers', 'kilómetro', 'kilómetros'], m: ['meter', 'meters', 'metro', 'metros'],
    kg: ['kilogram', 'kilograms', 'kilogramo', 'kilogramos'], g: ['gram', 'grams', 'gramo', 'gramos'],
    ft: ['foot', 'feet', 'pie', 'pies'], yd: ['yard', 'yards', 'yarda', 'yardas'], mi: ['mile', 'miles', 'milla', 'millas'],
    mph: ['mile per hour', 'miles per hour', 'milla por hora', 'millas por hora'],
    lb: ['pound', 'pounds', 'libra', 'libras'], lbs: ['pound', 'pounds', 'libra', 'libras'],
    oz: ['ounce', 'ounces', 'onza', 'onzas'], ml: ['milliliter', 'milliliters', 'mililitro', 'mililitros'],
    mL: ['milliliter', 'milliliters', 'mililitro', 'mililitros'], L: ['liter', 'liters', 'litro', 'litros'],
    s: ['second', 'seconds', 'segundo', 'segundos'], sec: ['second', 'seconds', 'segundo', 'segundos'],
    h: ['hour', 'hours', 'hora', 'horas'], hr: ['hour', 'hours', 'hora', 'horas'], hrs: ['hour', 'hours', 'hora', 'horas'],
    min: ['minute', 'minutes', 'minuto', 'minutos'], gal: ['gallon', 'gallons', 'galón', 'galones']
  };
  var ONE_LETTER_UNIT = { m: 1, g: 1, s: 1, h: 1, L: 1 };
  var FEMININE_UNIT = { mi: 1, mph: 1, lb: 1, lbs: 1, oz: 1, yd: 1, h: 1, hr: 1, hrs: 1 };
  var ORDINAL = { st: 1, nd: 1, rd: 1, th: 1, er: 1, ro: 1, 'do': 1, to: 1, vo: 1, mo: 1 };
  // short words that are never two or three letters multiplied (English and Spanish)
  var SMALL = listSet('an as at be by do go he if in is it me my no of on or so to up us we am pm and any are but can did ' +
    'for get got had has her him his how its let may new not now off old one our out own put say see set she sum the too ' +
    'top try two use was way who why yes yet you all add ask big end far few per six ten pi abs max min mid sqrt ' +
    'de el en es la le lo mi ni se si su te tu un ya yo al da di ha va ve con del dos las los mas por que sea son sus una ' +
    'uno hay ser sin tan tus ver vez voy era eso esa ese fue han mis muy par mal mes usa pon haz ves cm mm km kg ft mph ' +
    'lb lbs oz ml hr hrs sec yd gal vs iqr');
  // a one-letter word of the language: next to it, a minus sign needs a closer look
  var ONE_LETTER = { en: { a: 1, A: 1, I: 1 }, es: { a: 1, y: 1, o: 1, e: 1, u: 1, A: 1, Y: 1, O: 1, E: 1 } };
  // Spanish: after one of these words a lone "y" is the letter, not "and"
  var Y_AFTER = listSet('de del para en con por a e y o u sea eje ejes despeja despejar que si cuando donde entre sobre como ni ' +
    'halla hallar encuentra resuelve grafica predice calcula evalúa');
  // ... and after one of these nouns when a small word (or nothing) follows: "la variable y es", but "la letra y la potencia"
  var Y_NOUN = listSet('letra variable coordenada valor valores');
  var Y_NEXT = listSet('es son de del en por para cuando a se vale representa como con que y o entre sea');
  var INTERVAL_WORD = listSet('interval intervalo domain dominio range rango');
  var POINT_WORD = listSet('point punto pair par');
  var POINTS_WORD = listSet('points puntos pairs pares');
  var REL = { '=': 'eq', '<': 'lt', '>': 'gt', '≤': 'le', '≥': 'ge', '≠': 'ne', '≈': 'approx' };
  var MATH_OP = listSet('= < > ≤ ≥ ≠ ≈ + − - · × * ÷ / ^ ± √');
  var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣ', SUP_PLAIN = '0123456789+-nx';
  var SUB = '₀₁₂₃₄₅₆₇₈₉₊₋ₙₓ', SUB_PLAIN = '0123456789+-nx';
  var FRACTIONS = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4], '⅓': [1, 3], '⅔': [2, 3], '⅕': [1, 5], '⅛': [1, 8] };
  var OPEN = { '(': 1, '[': 1, '{': 1 }, CLOSE = { ')': 1, ']': 1, '}': 1 };
  // every character say() promises never to leave in its answer (test/speak.js checks it on every text of the app)
  var RAW = '²³⁴⁵⁶⁷⁸⁹⁰¹√∛≤≥≠≈÷×·±^−–—=<>+*/|_$%°…∞πσ()[]{}→←↑↓';

  function listSet(s) { var o = {}, a = s.split(' '), i; for (i = 0; i < a.length; i++) o[a[i]] = 1; return o; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isDigit(c) { return c >= '0' && c <= '9' && c.length === 1; }
  function isLetter(c) { return c.length === 1 && /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(c); }
  function langOf(lang) { return String(lang || 'en').toLowerCase().slice(0, 2) === 'es' ? 'es' : 'en'; }

  // ------------------------------------------------------------------ reading the text into pieces
  // The same spellings the engine accepts become one symbol each, so the rules below see one form.
  function normalize(raw) {
    var s = String(raw == null ? '' : raw);
    s = s.replace(/[‒﹣－]/g, '−').replace(/―/g, '—')
      .replace(/[∙⋅•]/g, '·').replace(/∗/g, '*').replace(/[✕✖]/g, '×').replace(/∕/g, '/')
      .replace(/⩽/g, '≤').replace(/⩾/g, '≥')
      .replace(/^\s*(?:=>|->|→|⇒)\s*(?=\S)/, '')
      .replace(/<=|=</g, '≤').replace(/>=|=>/g, '≥').replace(/!=/g, '≠').replace(/==/g, '=')
      .replace(/->|⇒|➜/g, '→').replace(/<-/g, '←')
      .replace(/([0-9A-Za-z)\]²³])\*\*(?=[-−(0-9A-Za-z])/g, '$1^').replace(/\*\*+|`+/g, ' ')
      .replace(/\+\s*\/\s*[-−]/g, '±').replace(/∓/g, '±')
      .replace(/\.{3,}/g, '…')
      .replace(/[✓✔✗✘☑☒]/g, ' ');
    var before;
    do { before = s; s = s.replace(/(\d),(\d{3})(?![\d])/g, '$1$2'); } while (s !== before);   // 1,000 -> 1000
    return s;
  }

  function tokenize(s) {
    var toks = [], i = 0, n = s.length, sp = false, nl = false, c, j, t, prev, f;
    function push(k, text) { toks.push({ k: k, t: text, sp: sp || nl, nl: nl }); sp = false; nl = false; }
    while (i < n) {
      c = s.charAt(i);
      if (c === '\n' || c === '\r') { nl = true; i++; continue; }
      if (/\s/.test(c)) { sp = true; i++; continue; }
      prev = i > 0 ? s.charAt(i - 1) : '';
      t = !/[0-9A-Za-z-]/.test(prev) ? /^[0-9A-Z]{3,}(?:-[0-9A-Z]{3,})+(?![0-9A-Za-z-])/.exec(s.slice(i, i + 80)) : null;
      if (t && /[A-Z]/.test(t[0]) && /\d/.test(t[0]) && sameLengths(t[0].split('-'))) { push('code', t[0]); i += t[0].length; continue; }
      if (isDigit(c) || (c === '.' && isDigit(s.charAt(i + 1)) && !isDigit(prev) && !isLetter(prev))) {
        j = i;
        while (j < n && isDigit(s.charAt(j))) j++;
        if (s.charAt(j) === '.' && isDigit(s.charAt(j + 1))) { j++; while (j < n && isDigit(s.charAt(j))) j++; }
        push('num', s.slice(i, j)); i = j; continue;
      }
      if (isLetter(c)) {
        j = i + 1;
        while (j < n && (isLetter(s.charAt(j)) || ((s.charAt(j) === '\'' || s.charAt(j) === '’') && isLetter(s.charAt(j + 1))))) j++;
        push('w', s.slice(i, j)); i = j; continue;
      }
      if (SUP.indexOf(c) >= 0) {
        t = '';
        while (i < n && SUP.indexOf(s.charAt(i)) >= 0) { t += SUP_PLAIN.charAt(SUP.indexOf(s.charAt(i))); i++; }
        push('sup', t); continue;
      }
      if (SUB.indexOf(c) >= 0) {
        t = '';
        while (i < n && SUB.indexOf(s.charAt(i)) >= 0) { t += SUB_PLAIN.charAt(SUB.indexOf(s.charAt(i))); i++; }
        push('sub', t); continue;
      }
      if (c === '_') {
        j = i; while (j < n && s.charAt(j) === '_') j++;
        push('o', j - i > 1 ? '__' : '_'); i = j; continue;
      }
      if (has(FRACTIONS, c)) { f = FRACTIONS[c]; push('frac', f[0] + '/' + f[1]); i++; continue; }
      if (c === '\u0304' || c === '\u0305') { push('o', 'bar'); i++; continue; }   // a bar over a letter: x-bar
      if ('+=<>≤≥≠≈±·×*÷/^√∛|$%°πσμ∞…→←↑↓∴&#~−-–—()[]{}'.indexOf(c) >= 0) { push('o', c); i++; continue; }
      push('p', c); i++;
    }
    return toks;
  }

  function sameLengths(a) { for (var i = 1; i < a.length; i++) if (a[i].length !== a[0].length) return false; return true; }
  function endsValue(n) {
    if (!n) return false;
    if (n.k === 'num' || n.k === 'sup' || n.k === 'sub' || n.k === 'g' || n.k === 'frac') return true;
    if (n.k === 'w') return true;
    return n.k === 'o' && (n.t === 'π' || n.t === '∞' || n.t === '%' || n.t === 'σ' || n.t === 'μ');
  }

  // parentheses, brackets, braces and absolute value bars become groups; one with no partner becomes a short pause
  function tree(toks) {
    var rootG = { k: 'g', open: '', kids: [] }, stack = [rootG], i, t, top, g, idx, last, a;
    for (i = 0; i < toks.length; i++) {
      t = toks[i]; top = stack[stack.length - 1];
      if (t.k === 'o' && has(OPEN, t.t)) {
        g = { k: 'g', open: t.t, close: '', kids: [], sp: t.sp, nl: t.nl };
        top.kids.push(g); stack.push(g);
      } else if (t.k === 'o' && has(CLOSE, t.t)) {
        idx = -1;
        for (a = stack.length - 1; a > 0; a--) if (stack[a].open !== '|') { idx = a; break; }
        if (idx < 0) { top.kids.push({ k: 'p', t: ',', sp: false, nl: false }); continue; }
        while (stack.length - 1 > idx) flattenTop();
        stack[idx].close = t.t; stack.pop();
      } else if (t.k === 'o' && t.t === '|') {
        last = top.kids[top.kids.length - 1];
        if (top.open === '|' && top.kids.length && endsValue(last)) { top.close = '|'; stack.pop(); }
        else { g = { k: 'g', open: '|', close: '', kids: [], sp: t.sp, nl: t.nl }; top.kids.push(g); stack.push(g); }
      } else top.kids.push(t);
    }
    while (stack.length > 1) flattenTop();
    return rootG.kids;

    function flattenTop() {
      var grp = stack.pop(), par = stack[stack.length - 1], pos = par.kids.indexOf(grp), kids = grp.kids;
      if (kids.length) { kids[0].sp = kids[0].sp || grp.sp; kids[0].nl = kids[0].nl || grp.nl; }
      kids = [{ k: 'p', t: ',', sp: false, nl: false }].concat(kids);   // the lone bracket or bar is a short pause
      Array.prototype.splice.apply(par.kids, [pos, 1].concat(kids));
    }
  }

  // ------------------------------------------------------------------ what each piece is
  function isVar(n) { return !!n && n.k === 'w' && n.t.length === 1 && n.c !== 'conj'; }
  function isOp(n, set) { return !!n && n.k === 'o' && (set ? set.indexOf(n.t) >= 0 : has(MATH_OP, n.t)); }
  function isMinus(n) { return !!n && n.k === 'o' && (n.t === '−' || n.t === '-'); }
  function isProse(n) { return !!n && ((n.k === 'w' && n.c === 'prose') || (n.k === 'g' && (n.type === 'prose' || n.type === 'label'))); }
  function isPause(n) { return !!n && n.k === 'p' && /[.,;:?!]/.test(n.t); }
  function mathGroup(n) { return !!n && n.k === 'g' && n.type !== 'prose' && n.type !== 'aside' && n.type !== 'label' && n.type !== 'empty'; }
  // can a value end here (so a sign after it is "minus", and a group after it is multiplied)?
  function valueEnd(n) {
    if (!n) return false;
    if (n.k === 'num' || n.k === 'sup' || n.k === 'sub' || n.k === 'frac') return true;
    if (n.k === 'g') return mathGroup(n);
    if (n.k === 'w') return (n.t.length === 1 && n.c !== 'conj') || n.c === 'split';
    return n.k === 'o' && (n.t === 'π' || n.t === '∞' || n.t === 'σ' || n.t === 'μ' || n.t === 'bar');
  }
  function valueStart(n) {
    if (!n) return false;
    if (n.k === 'num' || n.k === 'frac') return true;
    if (n.k === 'g') return mathGroup(n);
    if (n.k === 'w') return (n.t.length === 1 && n.c !== 'conj') || n.c === 'split' || n.c === 'sqrt' || n.c === 'abs';
    return n.k === 'o' && ('√∛π∞σμ$−-+±'.indexOf(n.t) >= 0);
  }
  function simpleArg(kids) {
    var a = kids;
    if (a.length === 2 && isMinus(a[0]) && !a[1].sp) a = [a[1]];
    return a.length === 1 && (a[0].k === 'num' || isVar(a[0]));
  }
  function topParts(kids) {
    var parts = [[]], i;
    for (i = 0; i < kids.length; i++) {
      if (kids[i].k === 'p' && kids[i].t === ',') parts.push([]);
      else parts[parts.length - 1].push(kids[i]);
    }
    return parts;
  }
  // a plus or a minus between two values inside a group: the group is read as "the quantity ..."
  function hasSum(kids) {
    var i, n;
    for (i = 1; i < kids.length; i++) {
      n = kids[i];
      if (n.k === 'o' && (n.t === '+' || n.t === '−' || n.t === '-' || n.t === '±' || n.t === '–') && n.u !== 'hyphen' && valueEnd(kids[i - 1])) return true;
      if (n.k === 'o' && has(REL, n.t)) return true;
    }
    return false;
  }
  function oneAtom(kids) { return kids.length === 1 && (kids[0].k === 'num' || isVar(kids[0])); }

  // the letters a text uses as variables (so "5 m" is 5 meters only when m is not one of them)
  function varsOf(s) {
    var v = {}, m, re;
    re = /\d([A-Za-z])(?![A-Za-z])/g; while ((m = re.exec(s))) v[m[1]] = 1;
    re = /(?:^|[^A-Za-z])([A-Za-z])\s*[=<>≤≥≠≈+*·×÷]/g; while ((m = re.exec(s))) v[m[1]] = 1;
    re = /[=<>≤≥≠≈+*·×÷(]\s*[−-]?([A-Za-z])(?![A-Za-z])/g; while ((m = re.exec(s))) v[m[1]] = 1;
    re = /(?:^|[^A-Za-z])(?:let|sea|for|para|variable|letter|letra)\s+([A-Za-z])(?![A-Za-z])/gi; while ((m = re.exec(s))) v[m[1]] = 1;
    return v;
  }
  // letters a text names as functions: "w(n) is the gallons ...", "R(n) = 3n"
  function functionsOf(s) {
    var f = {}, m, re = /(?:^|[^A-Za-z0-9])([A-Za-z])\(([a-z])\)\s*(?:=|is\b|es\b|be\b|sea\b)/g;
    while ((m = re.exec(s))) if (m[1] !== m[2] && 'xyz'.indexOf(m[1].toLowerCase()) < 0) f[m[1]] = 1;
    return f;
  }

  function prep(ns, R, inGroup) {
    var i, n, p, q, t, low;
    for (i = 0; i < ns.length; i++) if (ns[i].k === 'g') prep(ns[i].kids, R, true);
    // words
    for (i = 0; i < ns.length; i++) {
      n = ns[i]; p = ns[i - 1] || null; q = ns[i + 1] || null;
      if (n.k !== 'w') continue;
      t = n.t; low = t.toLowerCase();
      if (t.length === 1) {
        n.c = 'var';
        if (R.lang === 'es' && t === 'y' && !yIsLetter(n, p, q, ns[i + 2] || null, ns[i - 2] || null)) n.c = 'conj';
        if (q && q.k === 'g' && !q.sp && q.open === '(') n.fn = fnKind(n, p, q, ns[i + 2] || null, R);
        if (p && p.k === 'num' && unitFits(n, p, q, ns[i + 2] || null, R)) n.c = 'unit';
        continue;
      }
      if ((low === 'sqrt' || low === 'abs' || low === 'cbrt') && q && q.k === 'g' && !q.sp) { n.c = low; continue; }
      if (low === 'pi') { n.c = 'pi'; continue; }
      if (p && p.k === 'num' && !n.sp && has(ORDINAL, low)) { n.c = 'ord'; continue; }
      if (p && p.k === 'num' && unitFits(n, p, q, ns[i + 2] || null, R)) { n.c = 'unit'; continue; }
      if ((low === 'or' || low === 'and') && t === low && mathSide(p) && mathSide(q)) { n.c = 'conj'; continue; }
      if (splits(n, p, q, inGroup)) { n.c = 'split'; continue; }
      n.c = 'prose';
    }
    // signs (a hyphen inside a word is not a minus) and groups
    for (i = 0; i < ns.length; i++) {
      n = ns[i]; p = ns[i - 1] || null; q = ns[i + 1] || null;
      if (n.k === 'o' && (n.t === '-' || n.t === '–') && p && q && !n.sp && !q.sp) {
        if ((q.k === 'w' && q.c === 'prose') || (p.k === 'w' && (p.c === 'prose' || p.c === 'unit' || p.c === 'ord'))) n.u = 'hyphen';
      }
    }
    for (i = 0; i < ns.length; i++) if (ns[i].k === 'g') ns[i].type = groupType(ns[i], ns, i, R);
  }
  function mathSide(n) {
    return !!n && (n.k === 'num' || n.k === 'sup' || n.k === 'sub' || n.k === 'frac' || n.k === 'g' || n.k === 'o' || (n.k === 'w' && n.t.length === 1));
  }
  function unitFits(n, p, q, q2, R) {
    var t = n.t, key = has(UNITS, t) ? t : (has(UNITS, t.toLowerCase()) && t !== 'l' ? t.toLowerCase() : null);
    if (!key || t === 'M' || t === 'G' || t === 'S' || t === 'H') return false;
    if (has(ONE_LETTER_UNIT, key)) {
      if (!n.sp || has(R.vars, t)) return false;
      if (q && q.k === 'o' && has(MATH_OP, q.t) && !(q.t === '/' && q2 && q2.k === 'w' && has(UNITS, q2.t))) return false;
      if (q && q.k === 'g' && !q.sp) return false;
    } else if (R.lang === 'es' && key === 'mi' && q && q.k === 'w' && q.sp) return false;   // "mi" is also "my"
    n.unit = key;
    return true;
  }
  // "4ac", "mx", "lw": letters multiplied, not a word
  function splits(n, p, q, inGroup) {
    var t = n.t;
    // small letters, or a capital with small letters and no vowel ("Bh" in V = (1/3)Bh)
    if (!/^[a-z]{2,3}$/.test(t) && !(/^[A-Za-z]{2,3}$/.test(t) && /[a-z]/.test(t) && !/[aeiouy]/i.test(t))) return false;
    if (p && p.k === 'num' && !n.sp) return !has(SMALL, t);
    if (has(SMALL, t)) return false;
    // math right before: a sign, a raised power, or a ")" the letters are written against ("(1/3)Bh")
    var opBefore = isOp(p) || (!!p && (p.k === 'sup' || (p.k === 'g' && p.open === '(' && !n.sp))), opAfter = isOp(q) || (!!q && q.k === 'sup');
    var edgeBefore = !p || (p.k === 'p' && p.t === ','), edgeAfter = !q || isPause(q);
    if (!/[aeiouy]/.test(t) && (opBefore || opAfter)) return true;
    if ((opBefore && (opAfter || edgeAfter)) || (opAfter && edgeBefore)) return true;
    return !!inGroup && edgeBefore && edgeAfter && !/[aeiou]/.test(t);
  }
  // a letter right before "(": "f of x" or "x times the quantity ..."?
  function fnKind(n, p, g, after, R) {
    var L = n.t, low = L.toLowerCase(), simple = simpleArg(g.kids);
    var glued = !!p && !n.sp && (p.k === 'num' || p.k === 'sup' || p.k === 'g' || p.k === 'w');
    if ('fgh'.indexOf(low) >= 0) return (glued && !simple && !has(R.fns, L)) ? 'times' : 'of';
    if (has(R.fns, L)) return glued && p.k !== 'num' ? 'times' : 'of';
    if ('xyz'.indexOf(low) >= 0 || glued) return 'times';
    if (after && !after.sp && (after.k === 'sup' || (after.k === 'o' && after.t === '^'))) return 'times';
    return simple ? 'of' : 'times';
  }
  function groupType(g, ns, i, R) {
    var kids = g.kids, p = ns[i - 1] || null, k0 = kids[0], parts, j, okParts;
    if (!kids.length) return 'empty';
    if (g.open === '|') return 'abs';
    if (kids.length === 1 && isVar(k0) && g.open === '(' && !(p && !g.sp && (p.k === 'w' || p.k === 'num' || p.k === 'sup' || p.k === 'g'))) {
      if (/^[A-H]$/.test(k0.t)) return 'label';
      if (R.lowerLabels && /^[a-h]$/.test(k0.t)) return 'label';
    }
    if (g.open === '{' && kids.length === 1 && kids[0].k === 'w') return 'hole';   // a placeholder such as {n}
    for (j = 0; j < kids.length; j++) if (isProse(kids[j]) || (kids[j].k === 'w' && (kids[j].c === 'unit' || kids[j].c === 'ord'))) return 'prose';
    parts = topParts(kids); okParts = parts.length >= 2;
    for (j = 0; j < parts.length; j++) if (!parts[j].length) okParts = false;
    if (okParts) {
      g.parts = parts;
      if (g.open === '{') return 'set';
      if (parts.length === 2 && !(p && isVar(p) && p.fn)) {
        if (g.open === '[' || g.close === ']' || hasInfinity(kids) || intervalBefore(ns, i)) return 'interval';
        return 'point';
      }
      return 'list';
    }
    if (g.open === '{') return oneAtom(kids) ? 'hole' : 'set';
    // "(4a − a = 3a)" in a sentence is an aside, not a quantity
    for (j = 1; j < kids.length; j++) if (kids[j].k === 'o' && has(REL, kids[j].t) && !(p && isVar(p) && p.fn)) return 'aside';
    return 'math';
  }
  function hasInfinity(kids) { for (var i = 0; i < kids.length; i++) if (kids[i].k === 'o' && kids[i].t === '∞') return true; return false; }
  function intervalBefore(ns, i) {
    var j = i - 1;
    while (j >= 0 && ((ns[j].k === 'p' && ns[j].t === ':') || (ns[j].k === 'w' && /^(?:is|es|are|son|the|el)$/i.test(ns[j].t)))) j--;
    return j >= 0 && ns[j].k === 'w' && has(INTERVAL_WORD, ns[j].t.toLowerCase());
  }

  // ------------------------------------------------------------------ writing the words
  function emitWord(R, s) { if (s) { R.out.push({ s: s, g: R.openQ }); R.glue = false; R.openQ = false; } }
  function emitTok(R, n, s, space) { R.out.push({ s: s, g: (!space && !n.sp && R.glue) || R.openQ }); R.glue = true; R.openQ = false; }
  function emitPunct(R, s, glued) { R.out.push({ s: s, g: glued }); R.glue = false; R.openQ = false; }
  function lastText(R) { return R.out.length ? R.out[R.out.length - 1].s : ''; }
  function pauseHere(R) { if (R.out.length && !/[.,;:?!¿¡]$/.test(lastText(R))) emitPunct(R, ',', true); }
  function stopHere(R) { if (R.out.length && !/[.;:?!¿¡]$/.test(lastText(R))) { if (/,$/.test(lastText(R))) R.out.pop(); emitPunct(R, '.', true); } }

  function decimal(t, R) {
    var m = /^(\d*)\.(\d+)$/.exec(t), out, fp, z;
    if (!m) return t;
    out = m[1] ? [m[1], R.W.dec] : [R.W.dec]; fp = m[2];
    if (R.lang === 'es' && fp.length <= 3) {
      z = /^(0*)(\d*)$/.exec(fp);
      if (z[1]) out.push(z[1].split('').join(' '));
      if (z[2]) out.push(z[2]);
    } else out.push(fp.split('').join(' '));
    return out.join(' ');
  }
  function power(v, R) {
    var W = R.W;
    if (v === '2') return W.squared;
    if (v === '3') return W.cubed;
    if (has(W.ordPow, v)) return W.ordPow[v];
    if (v.charAt(0) === '-') return W.power + ' ' + W.neg + ' ' + letterName(v.slice(1), R);
    if (v.charAt(0) === '+') return W.power + ' ' + letterName(v.slice(1), R);
    return W.power + ' ' + letterName(v, R);
  }
  function letterName(t, R) { return R.lang === 'es' && t === 'y' ? R.W.y : t; }
  function money(t, R, one) {
    var W = R.W, m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(t), d, c, out = [];
    if (!m) return decimal(t, R) + ' ' + W.dollar[1];
    d = m[1]; c = m[2] ? (m[2].length === 1 ? m[2] + '0' : m[2]) : '';
    if (c === '00') c = '';
    if (!/^0+$/.test(d) || !c) out.push(d + ' ' + W.dollar[(Number(d) === 1 || one) ? 0 : 1]);
    if (c) { if (out.length) out.push(W.moneyAnd); out.push(String(Number(c)) + ' ' + W.cent[Number(c) === 1 ? 0 : 1]); }
    return out.join(' ');
  }
  function unitWords(key, count, R) {
    var u = UNITS[key], one = Number(count) === 1;
    return R.lang === 'es' ? u[one ? 2 : 3] : u[one ? 0 : 1];
  }
  // Spanish: is this lone "y" the letter (read "i griega") and not the word "and"?
  function yIsLetter(n, p, q, q2, p2) {
    var ops = '=<>≤≥≠≈+·×*÷/^';
    if (q && q.k === 'g' && !q.sp && q.open === '(') return true;
    if (!n.sp && p && (p.k === 'num' || p.k === 'sup' || p.k === 'g' || p.k === 'o')) return true;
    if (q && !q.sp && (q.k === 'sup' || q.k === 'sub' || (q.k === 'o' && (q.t === '^' || q.t === '_')))) return true;
    if ((isOp(p, ops) || isMinus(p)) && p2 && (p2.k === 'num' || p2.k === 'sup' || p2.k === 'g' || isVar(p2))) return true;
    if (isOp(q, ops) || (isMinus(q) && q.sp && q2 && q2.sp)) return true;
    if (!q || isPause(q)) return true;
    if (!p || (p.k === 'p' && /[.?!¿¡:;]/.test(p.t))) return true;
    if (p.k !== 'w') return false;
    if (p.t === 'y') return p.c === 'conj';   // "de y y halla": after the letter y, the next y is "and"; after "and", the letter
    if (/^(?:menos|más)$/i.test(p.t)) return !!p2 && (p2.k === 'num' || p2.k === 'sup' || p2.k === 'g' || isVar(p2));   // "x menos y es 7"
    if (p.t.toLowerCase() === 'la') return true;   // "la y sola"
    if (has(Y_AFTER, p.t.toLowerCase())) return true;
    return has(Y_NOUN, p.t.toLowerCase()) && q.k === 'w' && has(Y_NEXT, q.t.toLowerCase());
  }
  function follows(q) { return !!q && !isPause(q); }

  function seq(ns, R) {
    var W = R.W, i, n, p, q, q2, rel = null, lastPoint = -2, listMode = false, s, j, v, key, mid, one, skip;
    for (i = 0; i < ns.length; i++) {
      n = ns[i]; p = ns[i - 1] || null; q = ns[i + 1] || null; q2 = ns[i + 2] || null;
      if (n.nl) { stopHere(R); rel = null; }

      // a code such as a save code: its characters one by one
      if (n.k === 'code') { emitWord(R, n.t.split('').join(' ').replace(/ - /g, ', ')); continue; }

      // ---------------------------------------------------------------- numbers
      if (n.k === 'num') {
        if (p && p.k === 'g' && mathGroup(p) && !n.sp && p.type !== 'point' && p.type !== 'interval') emitWord(R, W.times);
        // a mixed number: 2 1/2
        if (q && q.k === 'num' && q.sp && !q.nl && /^\d+$/.test(n.t) && /^\d+$/.test(q.t) && isOp(q2, '/') && !q2.sp && ns[i + 3] && ns[i + 3].k === 'num' && !ns[i + 3].sp &&
            !(p && (p.k === 'num' || isOp(p, '/^') || isVar(p) || p.k === 'g')) && !(ns[i + 4] && !ns[i + 4].sp && (ns[i + 4].k === 'num' || isOp(ns[i + 4], '/^') || ns[i + 4].k === 'g'))) {
          emitTok(R, n, n.t); emitWord(R, W.mixedAnd); continue;
        }
        if (n.t.indexOf('.') >= 0) { emitTok(R, n, decimal(n.t, R)); R.glue = false; } else emitTok(R, n, n.t);
        continue;
      }
      if (n.k === 'frac') {
        if (p && p.k === 'num' && !n.sp) emitWord(R, W.mixedAnd);
        s = n.t.split('/'); emitWord(R, s[0] + ' ' + W.over + ' ' + s[1]);
        continue;
      }

      // ---------------------------------------------------------------- words and letters
      if (n.k === 'w') {
        if (n.c === 'var') {
          if (p && !n.sp && (p.k === 'frac' || (p.k === 'g' && mathGroup(p) && p.type !== 'point' && p.type !== 'interval'))) emitWord(R, W.times);
          s = letterName(n.t, R);
          emitTok(R, n, s, !!p && (p.k === 'num' || p.k === 'sup' || p.k === 'sub' || p.k === 'frac' || (p.k === 'w' && p.c !== 'prose')));
          if (s !== n.t) R.glue = false;
          continue;
        }
        if (n.c === 'unit') {
          key = n.unit; v = p ? p.t : '2'; one = '';
          if (q && !q.sp && (q.k === 'sup' || (isOp(q, '^') && q2 && q2.k === 'num' && !q2.sp))) {
            j = q.k === 'sup' ? q.t : q2.t;
            if (j === '2' || j === '3') { one = j === '2' ? W.square : W.cubic; i += q.k === 'sup' ? 1 : 2; }
          }
          s = unitWords(key, v, R);
          if (R.lang === 'es' && one) {
            if (has(FEMININE_UNIT, key)) one = one.replace(/os$/, 'as');
            if (Number(v) === 1) one = one.replace(/s$/, '');
          }
          emitWord(R, R.lang === 'es' ? s + (one ? ' ' + one : '') : (one ? one + ' ' : '') + s);
          q = ns[i + 1] || null; q2 = ns[i + 2] || null;
          if (isOp(q, '/') && !q.sp && q2 && q2.k === 'w' && !q2.sp && has(UNITS, q2.t)) { emitWord(R, W.per + ' ' + unitWords(q2.t, 1, R)); i += 2; }
          continue;
        }
        if (n.c === 'ord') { emitTok(R, n, n.t); continue; }
        if (n.c === 'split') {
          if (p && p.k === 'g' && mathGroup(p) && !n.sp) emitWord(R, W.times);
          s = [];
          for (j = 0; j < n.t.length; j++) s.push(letterName(n.t.charAt(j), R));
          emitWord(R, s.join(' '));
          continue;
        }
        if (n.c === 'sqrt' || n.c === 'cbrt' || n.c === 'abs') {
          if (p && valueEnd(p) && !n.sp) emitWord(R, W.times);
          emitWord(R, n.c === 'sqrt' ? W.sqrt : n.c === 'cbrt' ? W.cbrt : W.abs);
          q.lead = n.c === 'abs' ? 'abs' : 'root';
          continue;
        }
        if (n.c === 'conj') { emitWord(R, R.lang === 'es' ? (n.t === 'or' ? W.or : W.and) : n.t); rel = null; continue; }
        if (n.c === 'pi') { emitTok(R, n, n.t, !!p && p.k === 'num'); continue; }
        emitTok(R, n, n.t); rel = null;
        continue;
      }

      // ---------------------------------------------------------------- small raised and lowered numbers
      if (n.k === 'sup') { emitWord(R, power(n.t, R)); continue; }
      if (n.k === 'sub') { emitWord(R, W.sub + ' ' + n.t); continue; }

      // ---------------------------------------------------------------- groups
      if (n.k === 'g') {
        if (n.type === 'point') {
          // a list of points goes on while only commas and "and" sit between them
          if (lastPoint < 0) listMode = false;
          for (j = lastPoint + 1; lastPoint >= 0 && j < i; j++) if (!((ns[j].k === 'p' && /[,;]/.test(ns[j].t)) || (ns[j].k === 'w' && /^(?:and|y|e|or|o)$/i.test(ns[j].t)))) { listMode = false; break; }
          j = i - 1; while (j >= 0 && ns[j].k === 'p' && ns[j].t === ':') j--;
          if (j >= 0 && ns[j].k === 'w' && has(POINTS_WORD, ns[j].t.toLowerCase())) listMode = true;
          // "(2, 7), (4, 11), (6, 9)": a run of points is read "the points 2, 7; 4, 11; 6, 9"
          if (!listMode && q && q.k === 'p' && q.t === ',' && q2 && q2.k === 'g' && q2.type === 'point' && !(j >= 0 && ns[j].k === 'w' && has(POINT_WORD, ns[j].t.toLowerCase()))) { emitWord(R, W.points); listMode = true; }
          lastPoint = i;
        }
        group(n, p, q, R, listMode, ns, i);
        if (n.type === 'point' && listMode && q && q.k === 'p' && q.t === ',' && q2 && q2.k === 'g' && q2.type === 'point') { emitPunct(R, ';', true); i++; }
        if (n.type !== 'math' && n.type !== 'abs' && n.type !== 'hole') rel = null;
        continue;
      }

      // ---------------------------------------------------------------- punctuation and anything else
      if (n.k === 'p') {
        if (/[.,;:?!]/.test(n.t)) { if (R.out.length || n.t !== ',') emitPunct(R, n.t, true); rel = null; }
        else { R.out.push({ s: n.t, g: !n.sp && R.out.length > 0 }); R.glue = true; R.openQ = /[“«"'‘¿¡]/.test(n.t) && (n.sp || R.out.length === 1 || !p); }
        continue;
      }

      // ---------------------------------------------------------------- symbols
      s = n.t;
      if (has(REL, s)) {
        v = REL[s];
        // a < x ≤ b is read "a is less than x, and x is less than or equal to b"
        if (rel && s !== '=' && s !== '≠' && s !== '≈' && rel.at <= R.out.length - 1 && R.out.length - rel.at <= 8) {
          mid = [];
          for (j = rel.at; j < R.out.length; j++) mid.push(R.out[j].s);
          mid = mid.join(' ');
          if (mid && !/[,.;:?!]/.test(mid)) { emitPunct(R, ',', true); emitWord(R, W.and + ' ' + mid); }
        }
        if (!valueEnd(p) && !valueStart(q) && !(p && p.k === 'w' && p.c === 'unit') && !isOp(p, '%°')) { emitWord(R, W.sign[v]); rel = null; continue; }   // the symbol is named, not used
        emitWord(R, W[v]);
        rel = (s === '=' || s === '≠' || s === '≈') ? null : { at: R.out.length };
        continue;
      }
      if (s === '−' || s === '-' || s === '–' || s === '—') {
        if (n.u === 'hyphen') { R.out.push({ s: '-', g: true }); R.glue = true; continue; }
        if (s === '–' && p && q && p.k === 'num' && q.k === 'num' && !n.sp && !q.sp) { emitWord(R, W.range); continue; }
        if (valueEnd(p) && !(isVar(p) && has(ONE_LETTER[R.lang], p.t) && n.sp && q && !q.sp && !(p && !p.sp && ns[i - 2] && ns[i - 2].k === 'num'))) { emitWord(R, W.minus); continue; }
        if (n.sp && q && q.sp && p && (isProse(p) || (p.k === 'w' && p.c !== 'var') || isOp(p, '%°'))) {
          if (valueStart(q) && (p.c === 'unit' || isOp(p, '%°') || s === '−')) { emitWord(R, W.minus); continue; }
          pauseHere(R); continue;   // a dash between words
        }
        if (s === '—' || ((s === '–' || s === '-') && n.sp && q && q.sp && !valueStart(q))) { pauseHere(R); continue; }
        emitWord(R, !q || q.k === 'p' || (q.k === 'w' && q.c === 'prose' && q.sp) ? W.minus : W.neg);
        continue;
      }
      if (s === '+') { emitWord(R, valueEnd(p) || !q || q.k === 'p' || !valueStart(q) ? W.plus : W.pos); continue; }
      if (s === '±') { emitWord(R, W.pm); continue; }
      if (s === '·') {
        if ((p && isProse(p)) || (q && isProse(q)) || !p || !q) { if (p && q) pauseHere(R); else emitWord(R, W.times); continue; }
        emitWord(R, W.times); continue;
      }
      if (s === '×' || s === '*') { emitWord(R, W.times); continue; }
      if (s === '÷') { emitWord(R, W.div); continue; }
      if (s === '/') {
        if (p && q && p.k === 'w' && q.k === 'w' && p.c === 'prose' && q.c === 'prose' && !n.sp && !q.sp) { emitWord(R, W.per); continue; }
        emitWord(R, valueEnd(p) && valueStart(q) ? W.over : (p && q && (p.k === 'w' || q.k === 'w') ? W.per : W.slash));
        continue;
      }
      if (s === '^') {
        if (q && q.k === 'num' && !q.sp) { emitWord(R, power(q.t, R)); i++; continue; }
        if (q && isMinus(q) && !q.sp && q2 && !q2.sp && (q2.k === 'num' || isVar(q2))) { emitWord(R, power('-' + q2.t, R)); i += 2; continue; }
        if (q && q.k === 'w' && !q.sp && (q.t.length === 1 || q.c === 'split')) { emitWord(R, W.power + ' ' + letterName(q.t, R)); i++; continue; }
        if (q && q.k === 'g' && !q.sp && q.type !== 'label') { emitWord(R, W.power); q.lead = 'power'; continue; }
        emitWord(R, W.caret); continue;
      }
      if (s === '√' || s === '∛') {
        if (valueEnd(p) && !n.sp) emitWord(R, W.times);
        if (!q || q.k === 'p' || isProse(q)) { emitWord(R, s === '√' ? W.sqrtName : W.cbrt); continue; }
        emitWord(R, s === '√' ? W.sqrt : W.cbrt);
        if (q.k === 'g') q.lead = 'root';
        continue;
      }
      if (s === '$') {
        skip = 0;
        if (q && q.k === 'num') {
          one = R.lang === 'en' && p && p.k === 'w' && /^an?$/i.test(p.t) && q2 && q2.k === 'w' && q2.c === 'prose' && q2.sp && /^\d+$/.test(q.t);
          emitWord(R, money(q.t, R, one)); skip = 1;
        } else if (q && isVar(q) && !q.sp) { emitWord(R, letterName(q.t, R) + ' ' + W.dollar[1]); skip = 1; }
        else emitWord(R, W.dollar[1]);
        i += skip; continue;
      }
      if (s === '%') { emitWord(R, W.percent); continue; }
      if (s === '°') {
        one = p && p.k === 'num' && Number(p.t) === 1 ? 0 : 1;
        if (q && q.k === 'w' && /^[FC]$/.test(q.t) && !(q2 && isOp(q2) && q2.t !== '−' && q2.t !== '-')) { emitWord(R, W.degree[one] + ' ' + (q.t === 'F' ? W.fahrenheit : W.celsius)); i++; continue; }
        emitWord(R, W.degree[one]); continue;
      }
      if (s === 'π') { emitWord(R, W.pi); continue; }
      if (s === 'σ') { emitWord(R, W.sigma); continue; }
      if (s === 'μ') { emitWord(R, W.mu); continue; }
      if (s === '∞') { emitWord(R, W.infinity); continue; }
      if (s === 'bar') { emitWord(R, W.bar); continue; }
      if (s === '_') {
        if (p && q && !q.sp && (q.k === 'num' || q.k === 'w')) { emitWord(R, W.sub + ' ' + letterName(q.t, R)); i++; continue; }
        if (p && q && !q.sp && q.k === 'g') { emitWord(R, W.sub); q.lead = 'sub'; continue; }
        emitWord(R, W.blank); continue;
      }
      if (s === '__') { emitWord(R, W.blank); continue; }
      if (s === '…') {
        if (p && (p.k === 'num' || (p.k === 'p' && p.t === ',') || valueEnd(p)) && p.k !== 'w') {
          emitWord(R, W.soOn);
          if (q && !isPause(q)) { if ((q.k === 'w' && /^[A-ZÁÉÍÓÚÑ]/.test(q.t)) || (q.k === 'p' && /[¿¡]/.test(q.t))) stopHere(R); else pauseHere(R); }
        } else if (q && !isPause(q)) pauseHere(R);
        continue;
      }
      if (s === '→') { if (p && q) emitWord(R, W.goesTo); else R.arrows++; continue; }
      if (s === '←') { R.arrows++; continue; }
      if (s === '↑') { emitWord(R, W.up); continue; }
      if (s === '↓') { emitWord(R, W.down); continue; }
      if (s === '∴') { emitWord(R, W.so); continue; }
      if (s === '&') { emitWord(R, W.and); continue; }
      if (s === '#') { emitWord(R, W.number); continue; }
      if (s === '~') { if (q && q.k === 'num') emitWord(R, W.about); continue; }
      pauseHere(R);   // a bracket or a bar with no partner
    }
  }

  function note(tpl, a, b) { return tpl.replace('{a}', a).replace('{b}', b); }
  function sub(kids, R) {   // the words of a part of a group, on their own
      var keep = R.out, glue = R.glue, text;
      R.out = []; R.glue = false;
      seq(kids, R);
      text = join(R.out);
      R.out = keep; R.glue = glue;
      return text;
  }

  function group(g, p, q, R, listMode, ns, i) {
    var W = R.W, kids = g.kids, type = g.type, a, b, lo, hi, incA, incB, tail, quantity, j, before;
    if (type === 'empty') return;
    if (type === 'label') { stopHere(R); emitWord(R, kids[0].t); emitPunct(R, ',', true); return; }
    if (type === 'prose' || type === 'aside') { pauseHere(R); R.glue = false; seq(kids, R); if (follows(q)) pauseHere(R); R.glue = false; return; }
    if (type === 'hole') { R.glue = false; seq(kids, R); R.glue = false; return; }
    if (g.lead === 'power' || g.lead === 'sub' || g.lead === 'root' || g.lead === 'abs') {
      // a sum under a root or in an exponent is named as one quantity: 2^(x + 3) is not 2^x + 3
      quantity = (g.lead === 'root' || g.lead === 'power') && hasSum(kids);
      if (quantity) emitWord(R, W.qty);
      R.glue = false; seq(kids, R); R.glue = false;
      if ((quantity || kids.length > 1) && follows(q)) pauseHere(R);
      return;
    }
    if (type === 'abs') {
      if (p && valueEnd(p) && !g.sp) emitWord(R, W.times);
      emitWord(R, W.abs); R.glue = false; seq(kids, R); R.glue = false;
      if (kids.length > 1 && follows(q)) pauseHere(R);
      return;
    }
    if (type === 'point') {
      before = i - 1; while (before >= 0 && ns[before].k === 'p' && ns[before].t === ':') before--;
      if (!listMode && !(before >= 0 && ns[before].k === 'w' && has(POINT_WORD, ns[before].t.toLowerCase()))) emitWord(R, W.point);
      R.glue = false; seq(kids, R); R.glue = false;
      return;
    }
    if (type === 'interval') {
      a = sub(g.parts[0], R); b = sub(g.parts[1], R);
      lo = hasInfinity(g.parts[0]); hi = hasInfinity(g.parts[1]);
      incA = g.open === '['; incB = g.close === ']';
      if (lo && hi) tail = '';
      else if (lo) tail = note(incB ? W.inclOne : W.exclOne, b, '');
      else if (hi) tail = note(incA ? W.inclOne : W.exclOne, a, '');
      else tail = note(incA && incB ? W.inclBoth : incA ? W.inclLeft : incB ? W.inclRight : W.exclBoth, a, b);
      before = i - 1; while (before >= 0 && ns[before].k === 'p' && ns[before].t === ':') before--;
      j = before >= 0 && ns[before].k === 'w' && /^interval(?:o)?$/i.test(ns[before].t);
      emitWord(R, (j ? W.interval.replace(/^\S+\s+\S+\s+/, '') : W.interval) + ' ' + a + ' ' + W.to + ' ' + b);
      if (tail) { emitPunct(R, ',', true); emitWord(R, tail); }
      if (follows(q)) pauseHere(R);
      return;
    }
    if (type === 'set') {
      emitWord(R, W.set); R.glue = false; seq(kids, R); R.glue = false;
      if (follows(q)) pauseHere(R);
      return;
    }
    if (type === 'list') {
      if (p && isVar(p) && p.fn === 'of') emitWord(R, W.of); else pauseHere(R);
      R.glue = false; seq(kids, R); R.glue = false;
      if (follows(q)) pauseHere(R);
      return;
    }
    // a plain math group
    if (p && isVar(p) && p.fn === 'of' && !g.sp) {
      emitWord(R, W.of);
      quantity = hasSum(kids);
    } else {
      if (p && !g.sp && valueEnd(p) && !(p.k === 'g' && (p.type === 'point' || p.type === 'interval'))) emitWord(R, W.times);
      quantity = hasSum(kids);
      // (−3)² and (2x)³: the whole group is raised, so it is named as one quantity
      if (!quantity && !oneAtom(kids) && q && !q.sp && (q.k === 'sup' || isOp(q, '^'))) quantity = true;
    }
    if (quantity) emitWord(R, W.qty);
    R.glue = false; seq(kids, R); R.glue = false;
    if (quantity && follows(q)) pauseHere(R);
  }

  function join(out) {
    var s = '', i;
    for (i = 0; i < out.length; i++) s += (i && !out[i].g ? ' ' : '') + out[i].s;
    return s;
  }
  function tidy(s, lang) {
    if (lang === 'es') s = s.replace(/(^|\s)(a|de) el (valor absoluto|punto|intervalo|conjunto)(?=\s)/g, function (m, a, b, c) { return a + (b === 'a' ? 'al ' : 'del ') + c; });
    return s.replace(/\s+/g, ' ')
      .replace(/\s+([,.;:?!])/g, '$1')
      .replace(/,(?:\s*,)+/g, ',')
      .replace(/,\s*([.;:?!])/g, '$1')
      .replace(/([.;:?!¿¡])\s*,/g, '$1')
      .replace(/([.?!;:])(?:\s*\.)+(?!\d)/g, '$1')
      .replace(/([¿¡])\s+/g, '$1')
      .replace(/^[\s,;:.]+/, '')
      .replace(/[\s,]+$/, '')
      .replace(/\s+/g, ' ');
  }

  function strict(text, lang) {
    var L = langOf(lang), s = normalize(text), R, ns, out;
    if (!/\S/.test(s)) return '';
    R = { lang: L, W: WORDS[L], out: [], glue: false, openQ: false, vars: varsOf(s), fns: functionsOf(s), arrows: 0,
      lowerLabels: /(?:^|\s)\(a\)\s/.test(s) && /\s\(b\)\s/.test(s) };
    ns = tree(tokenize(s));
    prep(ns, R, false);
    seq(ns, R);
    out = tidy(join(R.out), L);
    if (!out && R.arrows) out = R.W.arrow;
    return out || plain(s, L);
  }

  // the last resort: every symbol swapped for its word, one at a time (used only if the rules above give nothing)
  function plain(text, lang) {
    var W = WORDS[langOf(lang)], s = normalize(text), out = '', i, c, w;
    var map = { '²': W.squared, '³': W.cubed, '√': W.sqrtName, '∛': W.cbrt, '≤': W.le, '≥': W.ge, '≠': W.ne, '≈': W.approx,
      '÷': W.div, '×': W.times, '·': W.times, '*': W.times, '±': W.pm, '^': W.power, '−': W.minus, '–': W.minus, '—': ',',
      '=': W.eq, '<': W.lt, '>': W.gt, '+': W.plus, '/': W.over, '|': ',', '_': W.sub, '$': W.dollar[1], '%': W.percent,
      '°': W.degree[1], '…': ',', '∞': W.infinity, 'π': W.pi, 'σ': W.sigma, '(': ',', ')': ',', '[': ',', ']': ',',
      '{': ',', '}': ',', '→': ',', '←': ',', '↑': W.up, '↓': W.down };
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      if (has(map, c)) w = map[c];
      else if (SUP.indexOf(c) >= 0) w = W.power + ' ' + SUP_PLAIN.charAt(SUP.indexOf(c));
      else if (SUB.indexOf(c) >= 0) w = W.sub + ' ' + SUB_PLAIN.charAt(SUB.indexOf(c));
      else { out += c; continue; }
      out += w === ',' ? ', ' : ' ' + w + ' ';
    }
    out = tidy(out.replace(/(\d)([A-Za-z])/g, '$1 $2'), langOf(lang));
    return out || (W.blank);
  }

  function say(text, lang) {
    var out;
    try { out = strict(text, lang); } catch (e) { out = ''; }
    if (!out && /\S/.test(String(text == null ? '' : text))) { try { out = plain(text, lang); } catch (e2) { out = WORDS[langOf(lang)].blank; } }
    return out || '';
  }

  // The same words in short pieces, cut at sentence ends (then at commas), one utterance each: some browsers stop a
  // long utterance part way. Joined with spaces, the pieces are say(text, lang) again.
  function parts(text, lang, maxChars) {
    var all = say(text, lang), max = maxChars || speech().maxChars, out = [], bits, i, cur = '', b;
    if (!all) return [];
    bits = all.match(/[^.?!;]+[.?!;]*\s*/g) || [all];
    for (i = 0; i < bits.length; i++) {
      b = bits[i];
      if (cur && cur.length + b.length > max) { out.push(cur.replace(/\s+$/, '')); cur = ''; }
      cur += b;
    }
    if (cur.replace(/\s+$/, '')) out.push(cur.replace(/\s+$/, ''));
    return out;
  }

  // ------------------------------------------------------------------ voices
  function speech() {
    // the numbers live only in the speech section of src/steps-config.js (no second copy here)
    var c = STEPS.speech;
    return { rate: c.rate, voiceWaitMs: c.voiceWaitMs, maxChars: c.maxChars, prefer: c.prefer };
  }
  function tag(v) { return String((v && v.lang) || '').replace(/_/g, '-').toLowerCase(); }
  function isLocal(voice) { return !!voice && voice.localService === true; }
  function matches(voiceTag, want) {
    var w = String(want || '').replace(/_/g, '-').toLowerCase();
    return !!w && (voiceTag === w || voiceTag.indexOf(w + '-') === 0);
  }
  // Only a voice the browser reports as on the device (localService === true) is ever returned. The order of `prefs`
  // (a list of language tags for this language, or an object of such lists by language) decides; inside one tag the
  // device's default voice goes first, then the list's own order. null: no voice on this device for the language.
  function pickVoice(voices, lang, prefs) {
    var L = langOf(lang), list, i, j, v, best, n;
    if (!voices || typeof voices.length !== 'number') return null;
    list = prefs && typeof prefs.length === 'number' && typeof prefs !== 'string' ? prefs : (prefs && prefs[L]) || speech().prefer[L] || [L];
    n = voices.length;
    for (i = 0; i < list.length; i++) {
      if (String(list[i]).replace(/_/g, '-').toLowerCase().split('-')[0] !== L) continue;   // never a tag of another language
      best = null;
      for (j = 0; j < n; j++) {
        v = voices[j];
        if (!isLocal(v) || !matches(tag(v), list[i])) continue;
        if (!best || (v['default'] === true && best['default'] !== true)) best = v;
      }
      if (best) return best;
    }
    return null;
  }
  // can the page show "Read aloud" for this language right now?
  function canSpeak(synth, voices, lang, prefs) {
    return !!synth && typeof synth.speak === 'function' && typeof synth.cancel === 'function' && !!pickVoice(voices, lang, prefs);
  }
  // what the page copies onto an utterance: the rate, kept inside what browsers accept
  function settings(cfg) {
    var c = cfg || {}, d = speech(), r = typeof c.rate === 'number' && c.rate === c.rate ? c.rate : d.rate;
    return { rate: Math.max(0.5, Math.min(2, r)), voiceWaitMs: Math.max(0, typeof c.voiceWaitMs === 'number' ? c.voiceWaitMs : d.voiceWaitMs) };
  }

  // Everything the page needs for one press of "Read aloud", as plain data, or null when it must not speak: the voice
  // (on the device, of the page's language), the voice's own language tag, the rate, and the pieces to speak in order.
  // The page makes one utterance per piece, sets its voice, lang and rate from here, and checks isLocal(voice) once
  // more right before speechSynthesis.speak().
  function plan(text, lang, voices, prefs) {
    var voice = pickVoice(voices, lang, prefs), pieces;
    if (!isLocal(voice)) return null;
    pieces = parts(text, lang);
    if (!pieces.length) return null;
    return { voice: voice, lang: String(voice.lang || '').replace(/_/g, '-') || langOf(lang), rate: settings().rate, pieces: pieces };
  }

  // every word say() may add in a language (test/speak.js: a spoken word is either in the text or in this list)
  function words(lang) {
    var W = WORDS[langOf(lang)], es = langOf(lang) === 'es', out = {}, k;
    function take(v) {
      var i, a;
      if (typeof v === 'string') { a = v.replace(/\{[ab]\}/g, ' ').split(/[\s,]+/); for (i = 0; i < a.length; i++) if (a[i]) out[a[i]] = 1; }
      else if (v && typeof v === 'object') for (i in v) if (has(v, i)) take(v[i]);
    }
    take(W);
    for (k in UNITS) if (has(UNITS, k)) { take(UNITS[k][es ? 2 : 0]); take(UNITS[k][es ? 3 : 1]); }
    if (es) { take('al del cuadradas cúbicas cuadrado cúbico cuadrada cúbica'); }
    return out;
  }

  // spot(part, lang, before): the look-again spot (the smallest part of a flagged line, StepCheck.locate) in words for a
  // screen reader (Simplify review, K22): a lone sign is named ("the minus sign"); a part that starts with a sign that
  // is binary in its line (before ends with a digit, a letter, a closing bracket or a power) says "minus" / "plus" and
  // then the rest as say() reads it; anything else is say()'s reading. '' when say() can only read a blank, nothing, or
  // the letters of a function name (sqrt, abs, f): the page then names the line alone. Only words of this file's list.
  function spot(part, lang, before) {
    var L = langOf(lang), W = WORDS[L], p = String(part == null ? '' : part).replace(/^\s+|\s+$/g, ''), out;
    if (!p) return '';
    if (/^[-−‒–]$/.test(p)) return W.sign.minus;
    if (p === '+') return W.sign.plus;
    var lead = /^([-−‒–+])\s*(\S[\s\S]*)$/.exec(p), b = String(before == null ? '' : before).replace(/\s+$/, '');
    try {
      if (lead && /[0-9A-Za-z)\]}²³⁰¹⁴-⁹]$/.test(b)) out = (lead[1] === '+' ? W.plus : W.minus) + ' ' + say(lead[2], L);
      else out = say(p, L);
    } catch (e) { return ''; }
    out = String(out || '').replace(/^\s+|\s+$/g, '');
    if (!out || out === W.blank || /^(sqrt|abs|f|g|h)$/i.test(out)) return '';
    return out;
  }

  return { say: say, spot: spot, parts: parts, plan: plan, words: words, pickVoice: pickVoice, isLocal: isLocal, canSpeak: canSpeak, settings: settings,
    config: speech, RAW: RAW, _strict: strict, _plain: plain };
}));
