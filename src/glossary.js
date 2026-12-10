/*
 * Algebra Step Checker: the glossary behind "math words you can tap" (six improvements, Part 1, item 2).
 *
 * The words live in data/glossary.json (on the page as window.StepCheckGlossaryData): each term has an id, the word in
 * English and Spanish with the other forms that should match (plurals, "y-intercept" / "y intercept", Spanish gender
 * and plural forms; accents and capitals never matter, except for a word marked "exact" in a language: there an
 * accent must be written as in the file, so the verb "termino" / "terminó" is not the term "término"), a one-sentence meaning and a tiny example in each language.
 * This module finds the words in one block of text and hands back plain data; the page draws the buttons.
 *
 *   mark(text, lang, opts)   one block of text (a problem line, a story, a hint, a skill description) as an ordered
 *                       list of pieces, { text } or { text, term } (term is the glossary id; the piece's text is the
 *                       word as written). The pieces always join back to the text exactly. A word is marked only
 *                         - as a whole word (never part of a longer word, a number, "3x", "mean(2, 4)", "x-terms");
 *                         - the longest term first ("like terms" before "terms", "square root" before "root");
 *                         - the FIRST time its term appears in the block, and only when the term is not in opts.seen;
 *                         - for at most glossary.perBlock terms per block (src/steps-config.js; opts.perBlock): the
 *                           first ones written, except that an instruction word ("Solve", "Simplify", "Evaluate":
 *                           "basic" in the file) only takes a place the other words leave free;
 *                         - when the words around it fit, for a word that is also everyday English or Spanish ("What
 *                           does 60 mean?" is not the mean; "in terms of" is not a term): the "near" and "avoid" lists
 *                           of the term, its "needs" list (the Spanish "entrada" is an input only in a block that
 *                           also says "salida" or "función"; elsewhere it is a ticket) and the file's "skip" phrases.
 *                       "range" has two entries: with opts.data true (a data problem, see dataProblem / dataSkill) it
 *                       is the data meaning, otherwise the function meaning.
 *                       opts.seen is an object { id: true } the caller keeps (say, one per card): the ids marked are
 *                       added to it, so the next block of the same card does not mark them again. Without it every
 *                       block starts fresh.
 *   find(text, lang, opts)   every place a term is written, in order: [{ start, end, term, text }] (no first-time rule,
 *                       no limit; scripts/glossary-count.js counts with it). opts.terms gives another list of terms in
 *                       the file's shape.
 *   entry(id, lang)     { id, word, meaning, example } in that language (English when the language has none), or null
 *   safeExample(id, lang, problem, opts)  the example, only when it is safe next to the current problem, else null.
 *                       "problem" is the problem's text (a word problem: its target) or the engine's own reading of it
 *                       (StepCheck.analyzeProblem); opts.leak goes to the leak guard as src/app.js's leakOpts() does.
 *                       Safe means three things, the same in English and in Spanish:
 *                         - the example passes StepCheck.leakCheck, as written and with its letter changed to the
 *                           problem's letter, so it never shows the current answer;
 *                         - the example does not look like the problem (it shares no number of two or more digits
 *                           with it, and fewer than three numbers: glossary.alike), so it cannot work the student's
 *                           problem by chance; opts.shown adds other text on screen (a story) to compare with;
 *                         - for a problem whose answer is a word or a choice (a classification, a meaning question,
 *                           "positive or negative association", pick a graph, "how does the graph of g compare") no
 *                           example shows at all, for any term: showing the example of "linear" only when the answer
 *                           is "exponential" would give the answer away by what is missing.
 *   safeEntry(id, lang, problem, opts)  entry() with its example replaced by safeExample(); null when the meaning
 *                       itself fails the leak guard (test/glossary.js shows that never happens for a bank problem)
 *   dataProblem(P, units)  true when the engine reads the problem as a data problem, or one of its skills' units (when
 *                       the page knows them) is the statistics unit: opts.data for every block shown with it
 *   dataSkill(skill)    true for a skill of the statistics unit (opts.data for its description)
 *   ids()               every term id, in the file's order
 *
 * No DOM, storage, clock or network; nothing is kept between calls except the compiled word lists.
 * UMD (Node require / window.StepCheckGlossary). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../data/glossary.json'), require('./steps-config.js'), require('./engine.js'));
  else root.StepCheckGlossary = factory(root.StepCheckGlossaryData, root.StepCheckStepsConfig, root.StepCheck);
}(typeof self !== 'undefined' ? self : this, function (DATA, CONFIG, ENGINE) {
  'use strict';

  var TERMS = (DATA && DATA.terms) || [];
  var DEFAULTS = { perBlock: 2, dataKinds: ['data'], dataUnits: ['statistics'], wordAnswerKinds: ['classify', 'interpret'], alike: { digits: 2, shared: 3 } };
  function conf(opts) {
    var c = (opts && opts.config) || (CONFIG && CONFIG.glossary) || {}, out = {}, k;
    for (k in DEFAULTS) if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) out[k] = c[k] == null ? DEFAULTS[k] : c[k];
    return out;
  }

  // ---------------------------------------------------------------- folding: capitals and accents never matter
  // one character in, one character out, so a place in the folded text is the same place in the text as written
  var ACCENTS = { '\u00e1': 'a', '\u00e0': 'a', '\u00e4': 'a', '\u00e2': 'a', '\u00e9': 'e', '\u00e8': 'e', '\u00eb': 'e', '\u00ea': 'e',
    '\u00ed': 'i', '\u00ec': 'i', '\u00ef': 'i', '\u00ee': 'i', '\u00f3': 'o', '\u00f2': 'o', '\u00f6': 'o', '\u00f4': 'o',
    '\u00fa': 'u', '\u00f9': 'u', '\u00fc': 'u', '\u00fb': 'u',
    // a no-break hyphen, a hyphen, a curly apostrophe and a no-break space read as the plain ones
    '\u2011': '-', '\u2010': '-', '\u2019': '\'', '\u00a0': ' ' };
  function fold(s) {
    var out = '', i, ch, lo;
    s = String(s == null ? '' : s);
    for (i = 0; i < s.length; i++) {
      ch = s.charAt(i); lo = ch.toLowerCase();
      if (lo.length !== 1) lo = ch;
      out += Object.prototype.hasOwnProperty.call(ACCENTS, lo) ? ACCENTS[lo] : lo;
    }
    return out;
  }
  // lower case only, accents kept (the other characters of ACCENTS still read as the plain ones): for a word marked
  // "exact" in its language, so "termino" / "terminó" (to finish) never open "término" (term)
  function lowerKeep(s) {
    var out = '', i, ch, lo;
    s = String(s == null ? '' : s);
    for (i = 0; i < s.length; i++) {
      ch = s.charAt(i); lo = ch.toLowerCase();
      if (lo.length !== 1) lo = ch;
      out += Object.prototype.hasOwnProperty.call(ACCENTS, lo) && !/[a-z]/.test(ACCENTS[lo]) ? ACCENTS[lo] : lo;
    }
    return out;
  }
  function isWord(ch) {
    if (!ch) return false;
    if (/[a-z0-9_]/.test(ch)) return true;
    // any other letter (ñ, ç, ...): a letter has an upper and a lower case
    return ch.charCodeAt(0) > 127 && ch.toLowerCase() !== ch.toUpperCase();
  }
  // math written right against a word, with no space, makes the word part of the math: "mean(2, 4)", "slope=3", "x^range"
  var MATH_BEFORE = '^√/\\=+*·×÷<>≤≥≠≈_{−-±|';
  var MATH_AFTER = '(^/\\=+*·×÷<>≤≥≠≈_}²³|';
  function boundaryOk(f, start, end) {
    var b = f.charAt(start - 1), a = f.charAt(end), a2 = f.charAt(end + 1), b2 = f.charAt(start - 2);
    if (isWord(b) || isWord(a)) return false;
    if (b && MATH_BEFORE.indexOf(b) >= 0) return false;            // "x-terms", "non-linear", "√root", "{term}"
    if (b === '(' && b2 && (isWord(b2) || MATH_BEFORE.indexOf(b2) >= 0)) return false;   // "f(input)", "2^(range)"
    if (a === ')' && a2 && '^\u00b2\u00b3'.indexOf(a2) >= 0) return false;                // "(slope)^2"
    if (a && MATH_AFTER.indexOf(a) >= 0) return false;
    if ((a === '-' || a === '−') && isWord(a2)) return false;       // "slope-intercept form", "term-by-term"
    // a term that is a number (only a made-up list has one) never sits inside "2.5" or "1,2"
    if ((a === '.' || a === ',') && /[0-9]/.test(a2) && /[0-9]/.test(f.charAt(end - 1))) return false;
    if ((b === '.' || b === ',') && /[0-9]/.test(b2) && /[0-9]/.test(f.charAt(start))) return false;
    return true;
  }
  // the word just before a place and the word just after it (only spaces between; '' when something else is)
  function wordBefore(f, start) {
    var i = start - 1, j;
    while (i >= 0 && f.charAt(i) === ' ') i--;
    j = i;
    while (j >= 0 && isWord(f.charAt(j))) j--;
    return i === start - 1 ? '' : f.slice(j + 1, i + 1);
  }
  function wordAfter(f, end) {
    var i = end, j;
    while (i < f.length && f.charAt(i) === ' ') i++;
    j = i;
    while (j < f.length && isWord(f.charAt(j))) j++;
    return i === end ? '' : f.slice(i, j);
  }

  // ---------------------------------------------------------------- the compiled word lists, one per language
  function foldList(list) { var out = [], i; for (i = 0; i < (list || []).length; i++) out.push(fold(list[i])); return out; }
  function compile(terms, lang) {
    var forms = [], seen = {}, i, j, t, L, all, f, k;
    for (i = 0; i < terms.length; i++) {
      t = terms[i]; L = t[lang];
      if (!L || !L.word) continue;
      all = [L.word].concat(L.forms || []);
      for (j = 0; j < all.length; j++) {
        f = fold(all[j]).replace(/\s+/g, ' ').replace(/^ | $/g, '');
        k = lowerKeep(all[j]).replace(/\s+/g, ' ').replace(/^ | $/g, '');
        if (!f || seen[t.id + '|' + k]) continue;
        seen[t.id + '|' + k] = true;
        forms.push({ id: t.id, form: f, exact: L.exact && k !== f ? k : null, when: t.when || null, basic: !!t.basic, last: !!t.last, order: i,
          near: L.near ? { before: foldList(L.near.before), after: foldList(L.near.after) } : null,
          avoid: L.avoid ? { before: foldList(L.avoid.before), after: foldList(L.avoid.after) } : null,
          needs: L.needs ? foldList(L.needs) : null });
      }
    }
    // the longest first, so "like terms" is taken before "terms"; then the file's order
    forms.sort(function (a, b) { return b.form.length - a.form.length || a.order - b.order || (a.form < b.form ? -1 : a.form > b.form ? 1 : 0); });
    return forms;
  }
  var CACHE = {};
  function compiled(lang) {
    if (!CACHE[lang]) CACHE[lang] = { forms: compile(TERMS, lang), skip: foldList((DATA && DATA.skip && DATA.skip[lang]) || []) };
    return CACHE[lang];
  }
  function langOf(lang) { return lang === 'es' ? 'es' : 'en'; }

  function overlaps(taken, start, end) {
    for (var i = 0; i < taken.length; i++) if (start < taken[i][1] && end > taken[i][0]) return true;
    return false;
  }
  // a whole word (or phrase) somewhere in the folded text
  function hasWord(f, w) {
    var at = f.indexOf(w);
    while (at >= 0) {
      if (!isWord(f.charAt(at - 1)) && !isWord(f.charAt(at + w.length))) return true;
      at = f.indexOf(w, at + 1);
    }
    return false;
  }
  function contextOk(F, f, start, end) {
    var before = wordBefore(f, start), after = wordAfter(f, end), i, any = false;
    if (F.avoid && ((before && F.avoid.before.indexOf(before) >= 0) || (after && F.avoid.after.indexOf(after) >= 0))) return false;
    if (F.near && !((before && F.near.before.indexOf(before) >= 0) || (after && F.near.after.indexOf(after) >= 0))) return false;
    if (F.needs) {
      for (i = 0; i < F.needs.length && !any; i++) any = hasWord(f, F.needs[i]);
      if (!any) return false;
    }
    return true;
  }
  // every place a term is written, in order
  function find(text, lang, opts) {
    opts = opts || {};
    text = String(text == null ? '' : text);
    var C = opts.terms ? { forms: compile(opts.terms, langOf(lang)), skip: foldList(opts.skip || []) } : compiled(langOf(lang));
    var f = fold(text), taken = [], out = [], i, at, F, end, data = !!opts.data;
    if (!f) return out;
    // phrases that hold a term's word with another meaning ("in terms of"): nothing inside one is marked
    for (i = 0; i < C.skip.length; i++) {
      at = f.indexOf(C.skip[i]);
      while (at >= 0) {
        end = at + C.skip[i].length;
        if (!isWord(f.charAt(at - 1)) && !isWord(f.charAt(end))) taken.push([at, end]);
        at = f.indexOf(C.skip[i], at + 1);
      }
    }
    for (i = 0; i < C.forms.length; i++) {
      F = C.forms[i];
      if (F.when === 'data' ? !data : F.when === 'other' ? data : false) continue;
      at = f.indexOf(F.form);
      while (at >= 0) {
        end = at + F.form.length;
        if (boundaryOk(f, at, end) && !overlaps(taken, at, end) && (!F.exact || lowerKeep(text.slice(at, end)) === F.exact)) {
          // the place is taken whether or not the words around it fit: a shorter term inside it is never marked
          taken.push([at, end]);
          if (contextOk(F, f, at, end)) out.push({ start: at, end: end, term: F.id, text: text.slice(at, end), basic: F.basic, last: F.last });
        }
        at = f.indexOf(F.form, at + 1);
      }
    }
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  function mark(text, lang, opts) {
    opts = opts || {};
    text = String(text == null ? '' : text);
    var limit = opts.perBlock == null ? conf(opts).perBlock : opts.perBlock;
    var seen = opts.seen && typeof opts.seen === 'object' ? opts.seen : null, mine = {}, first = [], chosen = [], pieces = [], at = 0, i, m, hits, pass;
    if (!text) return [];
    hits = limit > 0 ? find(text, lang, opts) : [];
    // the first place each term is written, when the term was not marked before
    for (i = 0; i < hits.length; i++) {
      m = hits[i];
      if (mine[m.term] || (seen && seen[m.term] === true)) continue;
      mine[m.term] = true; first.push(m);
    }
    // at most "limit" of them, in the order written; an instruction word ("Solve", "Simplify": basic) only takes a
    // place the other words leave free, and a "last" word ("sign", Simplify review K12) a place even those leave free
    for (pass = 0; pass < 3; pass++) {
      for (i = 0; i < first.length && chosen.length < limit; i++) if ((first[i].last ? 2 : first[i].basic ? 1 : 0) === pass) chosen.push(first[i]);
    }
    chosen.sort(function (a, b) { return a.start - b.start; });
    for (i = 0; i < chosen.length; i++) {
      m = chosen[i];
      if (m.start > at) pieces.push({ text: text.slice(at, m.start) });
      pieces.push({ text: m.text, term: m.term });
      at = m.end;
      if (seen) seen[m.term] = true;
    }
    if (at < text.length) pieces.push({ text: text.slice(at) });
    return pieces;
  }

  // ---------------------------------------------------------------- the popover's words
  var BY_ID = null;
  function byId(id) {
    if (!BY_ID) { BY_ID = {}; for (var i = 0; i < TERMS.length; i++) BY_ID[TERMS[i].id] = TERMS[i]; }
    return Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null;
  }
  function entry(id, lang) {
    var t = byId(id), L;
    if (!t) return null;
    L = t[langOf(lang)] && t[langOf(lang)].word ? t[langOf(lang)] : t.en;
    return L ? { id: t.id, word: L.word, meaning: L.meaning, example: L.example } : null;
  }
  function ids() { var out = [], i; for (i = 0; i < TERMS.length; i++) out.push(TERMS[i].id); return out; }

  function readProblem(problem) {
    if (problem && typeof problem === 'object') return problem;
    if (!problem || !ENGINE || !ENGINE.analyzeProblem) return null;
    try { return ENGINE.analyzeProblem(String(problem)); } catch (e) { return null; }
  }
  // a problem whose answer is a word or a choice: an example shown for one term and held back for another would point
  // at the answer, so none shows (the rule is the same whatever the answer is)
  function wordAnswer(P, opts) {
    if (!P || !P.ok) return false;
    if (conf(opts).wordAnswerKinds.indexOf(P.kind) >= 0 || P.guessAs) return true;
    // a data problem that also asks which way the association goes ("Find r and describe the association"), and a
    // graph question answered in words ("up 9", "left 2": the leak guard looks for the direction word)
    return !!((P.data && P.data.answers && P.data.answers.association) || P.effect);
  }
  function leaks(text, P, opts) {
    if (!text || !P || !P.ok || !ENGINE || !ENGINE.leakCheck) return false;
    try { return !!ENGINE.leakCheck(String(text), P, opts && opts.leak); } catch (e) { return true; }   // not sure: not shown
  }
  // The examples write their letter as n or x (test/glossary.js keeps them to that). A problem in another letter is
  // checked against the example in that letter too: "6n + n simplifies to 7n" must not show next to "Simplify 6y + y".
  function inLetter(text, v) {
    return String(text).replace(/(^|[^A-Za-z\u00c0-\u024f])([nx])(?![A-Za-z\u00c0-\u024f])/g, function (m, pre) { return pre + v; });
  }
  function leaksAnyLetter(text, P, opts) {
    var v = P && P.variable;
    if (leaks(text, P, opts)) return true;
    return typeof v === 'string' && /^[a-z]$/.test(v) && inLetter(text, v) !== String(text) && leaks(inLetter(text, v), P, opts);
  }
  // the different numbers written in a text ("5²" is 5 and 2)
  function numbersIn(text) {
    var m = String(text == null ? '' : text).replace(/\u00b2/g, ' 2 ').replace(/\u00b3/g, ' 3 ').match(/\d+(?:\.\d+)?/g) || [], out = [], i;
    for (i = 0; i < m.length; i++) if (out.indexOf(m[i]) < 0) out.push(m[i]);
    return out;
  }
  // An example that looks like the problem (the same two-digit number, or three of the same numbers) could work the
  // student's problem for them by chance ("The square root of 49 is 7" next to "Solve x² = 49"): it is held back.
  // This looks at the problem as written only; givesAnswer() below looks at its answer.
  function alike(example, P, opts) {
    var a = conf(opts).alike, ex, pr, i, n = 0;
    if (!a || !P) return false;
    ex = numbersIn(example); pr = numbersIn(P.raw == null ? P.body : P.raw);
    if (opts && opts.shown) pr = pr.concat(numbersIn(opts.shown));
    for (i = 0; i < ex.length; i++) {
      if (pr.indexOf(ex[i]) < 0) continue;
      n++;
      if (a.digits && ex[i].replace('.', '').length >= a.digits) return true;
    }
    return !!a.shared && n >= a.shared;
  }
  // An example that states a result ("crosses the x-axis at (2, 0)", "the number that makes it true: 7") lists it in
  // the term's "gives" list. Next to a problem whose answer is just those numbers (x = 2; the sign does not matter) the
  // example would say the answer for the very word the problem asks about: it is held back (alike.answer in the config).
  function givesAnswer(t, P, opts) {
    var a = conf(opts).alike, an;
    if (!a || !a.answer || !t || !(t.gives instanceof Array) || !t.gives.length || !P || P.answerText == null) return false;
    an = numbersIn(P.answerText);
    return an.length > 0 && an.every(function (x) { return t.gives.indexOf(x) >= 0; });
  }
  function safeExample(id, lang, problem, opts) {
    var t = byId(id), P, e, k, langs = ['en', 'es'];
    if (!t) return null;
    e = entry(id, lang);
    if (!e || !e.example) return null;
    P = readProblem(problem);
    if (!P || !P.ok) return e.example;        // no problem the engine reads: nothing to give away
    if (wordAnswer(P, opts)) return null;
    if (givesAnswer(t, P, opts)) return null;
    // both languages, so the Spanish page and the English page hold back the same examples
    for (k = 0; k < langs.length; k++) {
      if (t[langs[k]] && (alike(t[langs[k]].example, P, opts) || leaksAnyLetter(t[langs[k]].example, P, opts))) return null;
    }
    return e.example;
  }
  function safeEntry(id, lang, problem, opts) {
    var e = entry(id, lang), P, t = byId(id), k, langs = ['en', 'es'];
    if (!e) return null;
    P = readProblem(problem);
    if (P && P.ok && !wordAnswer(P, opts)) {
      for (k = 0; k < langs.length; k++) if (t[langs[k]] && leaks(t[langs[k]].meaning, P, opts)) return null;
    }
    return { id: e.id, word: e.word, meaning: e.meaning, example: safeExample(id, lang, P || problem, opts) };
  }
  // units: the units of the problem's skills, when the page knows them (the skills of a practice problem)
  function dataProblem(P, units, opts) {
    var c = conf(opts), i;
    if (P && P.ok && c.dataKinds.indexOf(P.kind) >= 0) return true;
    for (i = 0; i < (units || []).length; i++) if (c.dataUnits.indexOf(units[i]) >= 0) return true;
    return false;
  }
  function dataSkill(skill, opts) { return !!(skill && conf(opts).dataUnits.indexOf(skill.unit) >= 0); }

  return { mark: mark, find: find, entry: entry, safeExample: safeExample, safeEntry: safeEntry, dataProblem: dataProblem,
    dataSkill: dataSkill, ids: ids, fold: fold, version: (DATA && DATA.version) || 0 };
}));
