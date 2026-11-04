/*
 * Algebra Step Checker: worked examples (small steps, part 1, section 4).
 *
 * The examples live in data/examples.json (on the page as window.StepCheckExamplesData) and, for the skills it does not
 * cover, the generated data/examples-pool.json (window.StepCheckExamplesPool, part 2): three per skill (easy,
 * typical, harder), every step a line with its move (data/moves.json) and a short why in English and Spanish (a line in
 * words, "irrational" or "No value is far from the rest", has its Spanish as lineEs; the engine checks line), a story
 * for the word ones. This module picks the example to show for a student's problem and skills:
 *   fits(ex, P, opts)   the example checks out for this student: the engine finishes its steps (StepCheck.verifyExample;
 *                       an example marked check: 'second' has letters the engine can't read and is checked by
 *                       test/examples.js instead), it is not the student's problem or one of the problems in
 *                       opts.exclude (its practice set), and every word of it passes the answer-leak guard
 *   pick(skills, P, opts)  the first skill (in order) with examples that fit; { skill, items (the fitting ones, easy to
 *                       harder), at (the index of the preferred level, 'typical' unless opts.level) }, or null. For a
 *                       one-word classification (P.kind 'classify', extension 7) the examples are chosen without the
 *                       student's answer and come as a balanced set: every example of the skill that is not the student's
 *                       own item (StepCheck.classifyItem) or in the practice set, which together must end on every answer
 *                       word the skill's examples use, of the student's vocabulary or of the question the examples ask
 *                       (else that skill gives none), the
 *                       first one shown chosen by a stable hash of the problem text; { ..., balanced: true }. Only such a
 *                       set may name an answer word: every other check keeps the strict classify leak rule
 *   classifyWords(skill, P)  the answer words of P's vocabulary the skill's examples end on (by meaning), sorted
 *   preferSkill(skills, problemSkill, prereqsOf)  the order to try: the problem's own skill first when the slip's home
 *                       skill (skills[0]) is a prerequisite of it, direct or through the map; else the order given
 *   esProblem(text)     the problem's words in Spanish (the verb, "for x =" and a rounding phrase at the end)
 *                       (a meaning question, extension 9 of Part 4: its own Spanish part, markup kept, StepCheck.interpretText)
 *   esFunc(text)        a problem in function notation in Spanish (extension 12: "and", "Write g(x)", "Simplify g(x)
 *                       for", "If …, find k", the graph question), the rules and the math kept as written
 * UMD like src/engine.js: Node require / window.StepCheckExamples. Plain ES5, no DOM, clock, storage or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), function () { return require('../data/examples.json'); }, function () { try { return require('../data/examples-pool.json'); } catch (e) { return null; } });
  else root.StepCheckExamples = factory(root.StepCheck, function () { return root.StepCheckExamplesData; }, function () { return root.StepCheckExamplesPool || null; });
}(typeof self !== 'undefined' ? self : this, function (S, getData, getPool) {
  'use strict';

  var VERSION = 1;
  var LEVELS = ['easy', 'typical', 'harder'];
  var VERBS = [
    [/^Solve\b/i, 'Resuelve'], [/^Simplify\b/i, 'Simplifica'], [/^Evaluate\b/i, 'Evalúa'], [/^Factor\b/i, 'Factoriza'],
    [/^Expand\b/i, 'Desarrolla'], [/^Combine like terms in\b/i, 'Combina los términos semejantes en'], [/^Combine like terms\b/i, 'Combina los términos semejantes'], [/^Combine\b/i, 'Combina'], [/^Distribute\b/i, 'Distribuye'],
    // Part 3, extension 1: a statement to write from a story (sys-create-ineq's examples)
    [/^Write an inequality\b/i, 'Escribe una desigualdad'], [/^Write an equation\b/i, 'Escribe una ecuación'],
    [/^Find the vertex of\b/i, 'Halla el vértice de'], [/^Rewrite in vertex form:/i, 'Escribe en forma de vértice:']   // vertex form (Part 3, extension 10)
  ];
  // the classify examples (extension 7): the whole question is translated, the numbers kept
  VERBS.push([/^Is the table linear or exponential\?/i, '¿La tabla es lineal o exponencial?'], [/^Are the points linear or exponential\?/i, '¿Los puntos muestran un patrón lineal o exponencial?'],
    [/^The data is (.+?)\. Which spread is best, the IQR or the standard deviation\?$/i, 'Los datos son $1. ¿Qué dispersión es mejor, el rango intercuartil o la desviación estándar?']);
  VERBS.push([/^Classify the relation\b/i, 'Clasifica la relación'], [/^Classify the table\b/i, 'Clasifica la tabla'], [/^Classify\b/i, 'Clasifica']);

  // the hand-written examples (data/examples.json) first, then the generated pool (data/examples-pool.json, part 2) for
  // the skills the hand-written file does not cover; a skill in both keeps the hand-written three
  function data() {
    var d = typeof getData === 'function' ? getData() : null, p = typeof getPool === 'function' ? getPool() : null, out = { skills: {}, dropped: [] }, k;
    if (d && d.skills) { for (k in d.skills) if (Object.prototype.hasOwnProperty.call(d.skills, k)) out.skills[k] = d.skills[k]; out.dropped = (d.dropped || []).slice(); }
    if (p && p.skills) {
      for (k in p.skills) if (Object.prototype.hasOwnProperty.call(p.skills, k) && !out.skills[k]) out.skills[k] = p.skills[k];
      (p.dropped || []).forEach(function (x) { if (!out.skills[x.skill] && !out.dropped.some(function (y) { return y.skill === x.skill; })) out.dropped.push(x); });
    }
    return out;
  }
  function forSkill(id) { var list = data().skills[id]; return list ? list.slice() : []; }
  function skillsWithExamples() { return Object.keys(data().skills); }
  function dropped() { return (data().dropped || []).slice(); }
  function lines(ex) { return (ex.steps || []).map(function (st) { return st.line; }); }
  // extension 11: "Write ..." problems (an exponential function, a geometric sequence's formula), the whole phrase
  var WRITE_ES = [
    [/^Write (?:the|an) exponential function through (\(.+?\)) and (\(.+?\))$/i, 'Escribe la función exponencial que pasa por $1 y $2'],
    [/^Write an exponential function for the table\b/i, 'Escribe una función exponencial para la tabla'],
    [/^Write an explicit formula for the geometric sequence\b/i, 'Escribe una fórmula explícita para la sucesión geométrica'],
    [/^Write a recursive formula for the geometric sequence\b/i, 'Escribe una fórmula recursiva para la sucesión geométrica']
  ];
  // the questions of Part 3 (classify, vertex, literal, function notation), the whole sentence, in the Spanish words
  // the engine reads the same way (test/examples.js checks every problem of the pool, the check-up and the warm-ups)
  var WHOLE_ES = [
    [/^Is (.+?) rational or irrational\?$/i, '¿Es $1 racional o irracional?'],
    [/^Is this relation a function\?/i, '¿Esta relación es una función?'],
    [/^Does each input have just one output\?/i, '¿Cada entrada tiene una sola salida?'],
    [/^The data is (.+?)\. Which center is best, the mean or the median\?$/i, 'Los datos son $1. ¿Qué centro es mejor, la media o la mediana?'],
    [/^Which center is better for the data (.+?): the mean or the median\?$/i, '¿Qué centro es mejor para los datos $1: la media o la mediana?'],
    [/^Which measure of center fits the data (.+?) best, the mean or the median\?$/i, '¿Qué medida de centro describe mejor los datos $1, la media o la mediana?'],
    [/^What is the vertex of (.+?), and is it a maximum or a minimum\?$/i, 'Halla el vértice de $1, y di si es un máximo o un mínimo'],
    [/^What is the vertex of (.+?)\?$/i, '¿Cuál es el vértice de $1?'],
    [/^Complete the square to write (.+?) in vertex form$/i, 'Completa el cuadrado para escribir $1 en forma de vértice'],
    [/^Write (.+?) in vertex form$/i, 'Escribe $1 en forma de vértice'],
    [/^Rewrite (.+?) for ([a-z])$/i, 'Despeja $2 en $1'],
    [/^Solve the system:\s*(.+?)\s+and\s+(.+)$/i, 'Resuelve el sistema: $1, $2'], [/^Subtract (.+?) from (.+)$/i, 'Resta $1 de $2'],
    [/^Round (.+?) to the nearest whole number\s*\.?$/i, 'Redondea $1 al entero más cercano.'], [/^Round (.+?) to the nearest tenth\s*\.?$/i, 'Redondea $1 a la décima.'],
    [/^Round (.+?) to the nearest hundredth\s*\.?$/i, 'Redondea $1 a la centésima.'], [/^Round (.+?) to the nearest thousandth\s*\.?$/i, 'Redondea $1 a la milésima.']
  ];
  // a problem in function notation (extension 12): "f(x) = … and g(x) = …. Write g(x).", "… If g(x) = … and g(1) = 20,
  // find k.", "… How does the graph of g compare to the graph of f?"; the rules stay as written
  var FUNC_ES = [
    [/\s+and\s+(?=[fghpq]\s*\()/gi, ' y '],
    [/\bfor\s+(?=[fghpq]\s*\(\s*x\s*\)\s*=)/gi, 'para '],
    [/\.\s+Write ([fghpq])\s*\(\s*x\s*\)\s*\.$/i, '. Escribe $1(x).'],
    [/\.\s+If\s+/i, '. Si '],
    [/,\s+find ([a-z])\s*\.$/i, ', halla $1.'],
    [/\.\s+Find ([fghpq])\s*\(([^()]+)\)\s*\.$/i, '. Halla $1($2).'],
    [/\.\s+How (?:does|is) the graph of ([fghpq]) (?:compare to|related to) the graph of ([fghpq])\?$/i, '. ¿Cómo se compara la gráfica de $1 con la gráfica de $2?']
  ];
  // extension 12: a problem in function notation in Spanish, the rules and the math kept as written ("f(x) = 4x − 8 y
  // g(x) = f(x) − 6. Escribe g(x).", "Simplifica g(x) para …", "¿Cómo se compara la gráfica de g con la de f?")
  var FUNC_EX_ES = [
    [/^(?:Simplify|Simplifica)\s+([fghpq]\s*\(\s*x\s*\))\s+for\s+/i, 'Simplifica $1 para '],
    [/^Evaluate\s+([fghpq]\s*\([^()]*\))\s+(?:for|if)\s+/i, 'Evalúa $1 para '],
    [/^Find\s+([fghpq]\s*\([^()]*\))\s+(?:for|if)\s+/i, 'Halla $1 si '],
    [/^Write\s+([fghpq]\s*\(\s*x\s*\))\s+(?:for|if)\s+/i, 'Escribe $1 si '],
    [/\s+and\s+(?=[fghpq]\s*\()/gi, ' y '],
    [/\.\s+Write\s+([fghpq]\s*\(\s*x\s*\))\s*\.?\s*$/i, '. Escribe $1.'],
    [/\.\s+(?:Find|Evaluate)\s+([fghpq]\s*\([^()]*\))\s*\.?\s*$/i, '. Halla $1.'],
    [/\.\s+Find x when\s+(.+?)\s*\.?\s*$/i, '. Halla x cuando $1.'],
    [/\.\s+Solve\s+(.+?)\s*\.?\s*$/i, '. Resuelve $1.'],
    [/\.\s+If\s+(.+?),\s*find\s+([a-z])\s*\.?\s*$/i, '. Si $1, halla $2.'],
    [/\s*How does the graph of ([fghpq]) compare to the graph of ([fghpq])\s*\?\s*$/i, ' ¿Cómo se compara la gráfica de $1 con la de $2?'],
    [/\s*How is the graph of ([fghpq]) related to the graph of ([fghpq])\s*\?\s*$/i, ' ¿Cómo se relaciona la gráfica de $1 con la de $2?']
  ];
  function esFunc(text) {
    var out = String(text);
    for (var i = 0; i < FUNC_EX_ES.length; i++) out = out.replace(FUNC_EX_ES[i][0], FUNC_EX_ES[i][1]);
    return out;
  }
  // ---- data lists (Part 4, item 13): the problem forms of the data templates, the whole sentence, in the Spanish words the
  // engine reads the same way ("Find the median of 3, 8, 5." is "Halla la mediana de 3, 8, 5."); the list stays as written
  var DATA_STAT_ES = [
    ['five-number summary', 'el resumen de cinco números'], ['first and third quartiles', 'el primer y el tercer cuartil'],
    ['interquartile range', 'el rango intercuartílico'], ['IQR', 'el rango intercuartílico'], ['first quartile', 'el primer cuartil'], ['third quartile', 'el tercer cuartil'],
    ['sample standard deviation', 'la desviación estándar muestral'], ['population standard deviation', 'la desviación estándar poblacional'], ['standard deviation', 'la desviación estándar'],
    ['correlation coefficient r', 'el coeficiente de correlación r'], ['mean and the median', 'la media y la mediana'], ['range and the interquartile range', 'el rango y el rango intercuartílico'],
    ['mean', 'la media'], ['median', 'la mediana'], ['mode', 'la moda'], ['range', 'el rango']
  ];
  var DATA_PLOT_ES = { 'dot plot': 'diagrama de puntos', histogram: 'histograma', 'box plot': 'diagrama de caja', 'scatter plot': 'diagrama de dispersión' };
  var DATA_CMP_ES = { 'greater than': 'mayores que', 'less than': 'menores que', 'at least': 'mayores o iguales que', 'at most': 'menores o iguales que' };
  function dataStatEs(w) { for (var i = 0; i < DATA_STAT_ES.length; i++) if (DATA_STAT_ES[i][0].toLowerCase() === String(w).toLowerCase()) return DATA_STAT_ES[i][1]; return null; }
  var DATA_STAT_RE = DATA_STAT_ES.map(function (x) { return x[0]; }).join('|');
  function dataQuestionEs(q) {
    var m;
    if ((m = new RegExp('^Find the (' + DATA_STAT_RE + ')\\s*\\.?$', 'i').exec(q))) return 'Halla ' + dataStatEs(m[1]) + '.';
    if (/^Describe the association\s*\.?$/i.test(q)) return 'Describe la asociación.';
    if (/^Describe the direction and strength of the association\s*\.?$/i.test(q)) return 'Describe la dirección y la fuerza de la asociación.';
    if (/^Is the association positive or negative\s*\?$/i.test(q)) return '¿La asociación es positiva o negativa?';
    if ((m = /^How many values are (greater than|less than|at least|at most) (-?\d+(?:\.\d+)?)\s*\?$/i.exec(q))) return '¿Cuántos valores son ' + DATA_CMP_ES[m[1].toLowerCase()] + ' ' + m[2] + '?';
    if ((m = /^How many values are in the interval (\S+?)\s*\?$/i.exec(q))) return '¿Cuántos valores hay en el intervalo ' + m[1] + '?';
    return null;
  }
  function esData(text) {
    var t = String(text), m, q;
    if ((m = /^Find the correlation coefficient r for (.+?) and describe the association\s*(\.?)$/i.exec(t)) && !/[a-z]{2,}/i.test(m[1])) return 'Halla el coeficiente de correlación r de ' + m[1] + ' y describe la asociación' + m[2];
    if ((m = new RegExp('^Find the (' + DATA_STAT_RE + ') (?:of|for) (.+?)\\s*\\.?$', 'i').exec(t)) && !/[a-z]{2,}/i.test(m[2])) return 'Halla ' + dataStatEs(m[1]) + ' de ' + m[2] + (/\.\s*$/.test(t) ? '.' : '');
    if ((m = /^Make an? (dot plot|histogram|box plot|scatter plot) of (.+?) with intervals (.+?)\.\s+(\S.*)$/i.exec(t)) && (q = dataQuestionEs(m[4]))) {
      return 'Haz un ' + DATA_PLOT_ES[m[1].toLowerCase()] + ' de ' + m[2] + ' con intervalos ' + m[3].replace(/,? and /, ' y ') + '. ' + q;
    }
    if ((m = /^Make an? (dot plot|histogram|box plot|scatter plot) of (.+?)\.\s+(\S.*)$/i.exec(t)) && (q = dataQuestionEs(m[3]))) return 'Haz un ' + DATA_PLOT_ES[m[1].toLowerCase()] + ' de ' + m[2] + '. ' + q;
    return null;
  }
  function esProblem(text) {
    var out = String(text), tail = '', i;
    // a meaning question (extension 9, Part 4) carries its own Spanish: the Spanish part alone, with its markup (the page
    // shows it through problemNodes, which never shows the markup)
    if (S && S.interpretText && /\[\s*key\s+[A-D]\s*\]/i.test(out) && S.analyzeProblem(out).kind === 'interpret') return S.interpretText(out, 'es');
    // a rounding phrase at the end (extension 8), in the Spanish words the engine reads; taken off first, so the
    // problem before it is read on its own ("… for x. Round …" ends in "for x")
    for (i = 0; i < ROUND_ES.length; i++) if (ROUND_ES[i][0].test(out)) { tail = ROUND_ES[i][1]; out = out.replace(ROUND_ES[i][0], ''); break; }
    if (/^\s*Simplify\s+[fghpq]\s*\(\s*x\s*\)\s+for\s+/i.test(out)) return esFunc(out) + tail;   // extension 12 worked examples
    var dEs = esData(out);   // data lists (Part 4, item 13)
    if (dEs) return dEs + tail;
    for (i = 0; i < WRITE_ES.length; i++) if (WRITE_ES[i][0].test(out)) return out.replace(WRITE_ES[i][0], WRITE_ES[i][1]) + tail;
    for (i = 0; i < WHOLE_ES.length; i++) if (WHOLE_ES[i][0].test(out)) return out.replace(WHOLE_ES[i][0], WHOLE_ES[i][1]) + tail;
    if (/[fghpq]\s*\(\s*x\s*\)\s*=/i.test(out)) for (i = 0; i < FUNC_ES.length; i++) out = out.replace(FUNC_ES[i][0], FUNC_ES[i][1]);
    for (i = 0; i < VERBS.length; i++) if (VERBS[i][0].test(out)) { out = out.replace(VERBS[i][0], VERBS[i][1]); break; }
    out = out.replace(/, and is it a maximum or a minimum\?$/i, ', y di si es un máximo o un mínimo').replace(/\s+as a function or not a function\s*$/i, ' como función o no función').replace(/\s+as rational or irrational\s*$/i, ' como racional o irracional')
      .replace(/\bfor\s+([a-z])\s*=/i, 'para $1 =').replace(/\bwhen\s+([a-z])\s*=/i, 'cuando $1 =').replace(/\bfor\s+([a-z])\s*$/i, 'para $1')
      .replace(/\s+by completing the square\s*$/i, ' completando el cuadrado');
    return out + tail;
  }
  // the problem as the example shows it in one language: an example that carries its Spanish words (problemEs, an
  // expression from words) shows them; any other gets its verb translated
  function problemIn(ex, lang) { return lang === 'es' ? (ex.problemEs || esProblem(ex.problem)) : ex.problem; }
  var ROUND_ES = [
    [/[.,]?\s*Round to the nearest whole number\.?\s*$/i, '. Redondea al entero más cercano.'],
    [/[.,]?\s*Round to the nearest tenth\.?\s*$/i, '. Redondea a la décima.'],
    [/[.,]?\s*Round to the nearest hundredth\.?\s*$/i, '. Redondea a la centésima.'],
    [/[.,]?\s*Round to the nearest thousandth\.?\s*$/i, '. Redondea a la milésima.'],
    [/\s+to 2 decimal places\.?\s*$/i, ' con dos decimales.']
  ];
  // every word an example shows, in one language: the problem, the story, each line and each why
  function wordsOf(ex, lang) {
    // a meaning question (extension 9, Part 4): the words shown, the question and each choice, never the markup or the
    // letters of the list
    var shown = S && S.interpretShow ? S.interpretShow(ex.problem, lang) : null;
    var out = shown ? [shown.stem].concat(shown.options.map(function (o) { return o.text; })) : [problemIn(ex, lang)];
    if (ex.story) out.push(lang === 'es' && ex.storyEs ? ex.storyEs : ex.story);
    (ex.steps || []).forEach(function (st) { out.push(lang === 'es' && st.lineEs ? st.lineEs : st.line); out.push(lang === 'es' && st.whyEs ? st.whyEs : st.why); });
    return out;
  }
  function norm(s) { try { return S.normalize(String(s || '')).replace(/\s+/g, ''); } catch (e) { return String(s || '').replace(/\s+/g, ''); } }
  function body(text) { return String(text || '').replace(/^\s*[A-Za-zÁÉÍÓÚáéíóúñ]+\s*/, ''); }
  // fits(ex, P, opts): { ok } or { ok: false, reason }
  //   P: the student's problem (StepCheck.analyzeProblem); opts.exclude: problem texts the example must not be (its
  //   practice set); opts.leak: the leak guard's options (a story's model); opts.lang: which words to guard ('en' or 'es';
  //   both when not given)
  //   opts.balanced (pick() only, a classify problem): the example is offered as part of a balanced set, so the classify
  //   leak rule (a sentence naming only the right word) is not applied to its words; the set carries no answer
  function fits(ex, P, opts) {
    opts = opts || {};
    if (!ex || !ex.problem || !ex.steps || !ex.steps.length) return { ok: false, reason: 'empty' };
    var mine = norm(body(ex.problem)), i;
    if (P && P.ok && mine === norm(P.body || body(P.raw))) return { ok: false, reason: 'same-problem' };
    var ex2 = opts.exclude || [];
    for (i = 0; i < ex2.length; i++) if (norm(body(ex2[i])) === mine) return { ok: false, reason: 'in-practice-set' };
    if (ex.check !== 'second') {
      var v;
      try { v = S.verifyExample(ex.problem, lines(ex), P && P.ok ? P : null); } catch (e) { v = { ok: false, reason: 'error' }; }
      if (!v.ok) return { ok: false, reason: v.reason };
    } else if (P && P.ok) {
      return { ok: false, reason: 'letters' };   // an example with letters only for a problem the engine reads the same way: none yet
    }
    if (P && P.ok && !(opts.balanced && (P.kind === 'classify' || (P.kind === 'data' && P.guessAs)))) {
      var langs = opts.lang ? [opts.lang] : ['en', 'es'];
      for (var k = 0; k < langs.length; k++) {
        var ws = wordsOf(ex, langs[k]);
        for (i = 0; i < ws.length; i++) {
          var leak = null;
          try { leak = S.leakCheck(ws[i], P, opts.leak); } catch (e2) { leak = null; }
          if (leak) return { ok: false, reason: 'leak', word: ws[i] };
        }
      }
    }
    return { ok: true };
  }
  function levelIndex(level) { var i = LEVELS.indexOf(level); return i < 0 ? 1 : i; }
  // ---- classify problems (extension 7): balanced example sets
  // the meaning an answer word stands for (a yes / no question about a relation means function / not a function)
  function clMeanings(P) { return P.classify.type === 'function' ? ['function', 'not a function'] : Object.keys(P.classify.vocab || {}); }
  function clMeaningOf(ex) {
    if (!ex || !ex.problem || ex.check === 'second') return null;
    var Q = null;
    try { Q = S.analyzeProblem(ex.problem); } catch (e) { Q = null; }
    return Q && Q.ok && Q.kind === 'classify' ? Q.classify.meaning : null;
  }
  function wordsUsed(exs, P) {
    var want = P ? clMeanings(P) : null, seen = {};
    exs.forEach(function (ex) { var w = clMeaningOf(ex); if (w && (!want || want.indexOf(w) >= 0)) seen[w] = true; });
    return Object.keys(seen).sort();
  }
  function classifyWords(skill, P) { return P && P.ok && P.kind === 'classify' ? wordsUsed(forSkill(skill), P) : []; }
  // a stable number from the problem's text (never its answer): which example of a balanced set shows first
  function textHash(text) {
    var t = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim(), h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
    return h >>> 0;
  }
  function pickClassify(list, P, opts) {
    var o = {}, k;
    for (k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k];
    o.balanced = true;
    for (var i = 0; i < list.length; i++) {
      var all = forSkill(list[i]);
      var items = all.filter(function (ex) { return fits(ex, P, o).ok; });
      if (!items.length) continue;
      // every answer word the skill's examples use (all of them, so a word whose only example was the student's own
      // item leaves the set unbalanced) must still be covered by the examples offered
      var need = wordsUsed(all, P), have = wordsUsed(items, P);
      if (need.some(function (w) { return have.indexOf(w) < 0; })) continue;
      // and so must every answer word of any question the examples ask (a center question shown the spread examples:
      // a set that ends on IQR only, because the standard deviation example was the student's own data, is no set)
      var needAll = wordsUsed(all, null), haveAll = wordsUsed(items, null);
      if (needAll.some(function (w) { return haveAll.indexOf(w) < 0; })) continue;
      items.sort(function (a, b) { return levelIndex(a.level) - levelIndex(b.level); });
      return { skill: list[i], items: items, at: textHash(P.raw) % items.length, balanced: true };
    }
    return null;
  }
  // ---- data lists (Part 4, item 13): an association question alone is a one-word answer too, so its examples are a
  // balanced set like a classification's: every direction the skill's examples end on (positive, negative), offered
  // together and chosen without the student's answer; a set that can't be balanced shows none
  function assocDirOf(ex) {
    if (!ex || !ex.problem) return null;
    var Q = null;
    try { Q = S.analyzeProblem(ex.problem); } catch (e) { Q = null; }
    return Q && Q.ok && Q.kind === 'data' && Q.data.answers.association ? Q.data.answers.association.dir : null;
  }
  function dirsOf(exs) { var seen = {}; exs.forEach(function (ex) { var d = assocDirOf(ex); if (d) seen[d] = true; }); return Object.keys(seen).sort(); }
  function pickAssoc(list, P, opts) {
    var o = {}, k;
    for (k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k];
    o.balanced = true;
    for (var i = 0; i < list.length; i++) {
      var all = forSkill(list[i]).filter(function (ex) { return !!assocDirOf(ex); });
      var items = all.filter(function (ex) { return fits(ex, P, o).ok; });
      var need = dirsOf(all), have = dirsOf(items);
      if (!items.length || need.length < 2 || need.some(function (d) { return have.indexOf(d) < 0; })) continue;
      items.sort(function (a, b) { return levelIndex(a.level) - levelIndex(b.level); });
      return { skill: list[i], items: items, at: textHash(P.raw) % items.length, balanced: true };
    }
    return null;
  }
  // pick(skills, P, opts): the examples of the first skill (in order) that has any fitting this student
  function pick(skills, P, opts) {
    opts = opts || {};
    var list = (skills || []).slice(), i;
    if (P && P.ok && P.kind === 'classify') return pickClassify(list, P, opts);
    if (P && P.ok && P.kind === 'data' && P.guessAs) return pickAssoc(list, P, opts);   // Part 4, item 13
    for (i = 0; i < list.length; i++) {
      var items = forSkill(list[i]).map(function (ex) { return { ex: ex, fit: fits(ex, P, opts) }; }).filter(function (x) { return x.fit.ok; }).map(function (x) { return x.ex; });
      if (!items.length) continue;
      items.sort(function (a, b) { return levelIndex(a.level) - levelIndex(b.level); });
      var want = levelIndex(opts.level || 'typical'), at = 0, best = 99;
      items.forEach(function (ex, j) { var d = Math.abs(levelIndex(ex.level) - want); if (d < best) { best = d; at = j; } });
      return { skill: list[i], items: items, at: at };
    }
    return null;
  }
  // under(id, top, prereqsOf): id is a prerequisite of top, directly or through the map (prereqsOf: skill id -> its
  // direct prerequisites, window.StepCheckSkillPrereqs on the page); a skill is never under itself
  function under(id, top, prereqsOf) {
    var seen = {}, stack = [top], cur, ps, i;
    while (stack.length) {
      cur = stack.pop();
      ps = (prereqsOf && prereqsOf[cur]) || [];
      for (i = 0; i < ps.length; i++) {
        if (ps[i] === id) return true;
        if (!seen[ps[i]]) { seen[ps[i]] = true; stack.push(ps[i]); }
      }
    }
    return false;
  }
  // preferSkill(skills, problemSkill, prereqsOf): the order pick() tries the skills in. skills is the page's order (the
  // slip's home skill first, then the problem's); when that home skill is a prerequisite of the problem's own skill
  // (direct or through the map), the problem's skill moves to the front, so a slip on a foundation step of a multi-step
  // problem gets a multi-step example when one fits; otherwise the order is kept. pick() still falls through to the
  // rest when the problem's skill has no fitting example.
  function preferSkill(skills, problemSkill, prereqsOf) {
    var list = (skills || []).filter(function (x) { return !!x; });
    if (!problemSkill || !list.length || list[0] === problemSkill || !under(list[0], problemSkill, prereqsOf)) return list;
    return [problemSkill].concat(list.filter(function (x) { return x !== problemSkill; }));
  }

  return {
    version: VERSION,
    levels: LEVELS.slice(),
    forSkill: forSkill,
    skillsWithExamples: skillsWithExamples,
    dropped: dropped,
    lines: lines,
    esProblem: esProblem,
    esFunc: esFunc,
    problemIn: problemIn,
    wordsOf: wordsOf,
    fits: fits,
    pick: pick,
    classifyWords: classifyWords,
    preferSkill: preferSkill
  };
}));
