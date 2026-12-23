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
 *                       harder), at (the index of the preferred level, 'typical' unless opts.level) }, or null.
 *                       opts.seen (the problems of the examples already shown this visit, memory only): at skips them
 *                       while one of the items was not seen (the nearest level first); the items are the same. For a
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
 *   choiceKey(text)     a pick-one-of-3-or-4 question as its question plus the set of its choices (a reordered copy is the
 *                       same key; fits() compares by it too), or null
 *   esProblem(text)     the problem's words in Spanish (the verb, "for x =" and a rounding phrase at the end)
 *   esLine(line, P, words)  a work line whose answer is words ("median = 5", "geometric") in Spanish; any other as it is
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
    [/^Solve the system\s*:?\s*/i, 'Resuelve el sistema: '],   // "Solve the system x + y = 10, x - y = 2", with or without a colon (a teacher's typed problem)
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
  // K07: a skill's extra examples (data/examples.json "extra"), read by pick() only with opts.shape, so the three
  // examples per skill and every other caller stay as they are
  function extraFor(id) { var d = typeof getData === 'function' ? getData() : null, list = d && d.extra && d.extra[id]; return list ? list.slice() : []; }
  // K07: the shape of a problem from the words the student sees (never its answer, solution or a story's target): a
  // fraction coefficient on a letter, "at least", "at most" (English and Spanish)
  var SHAPE_FRAC = /\(\s*\d+\s*\/\s*\d+\s*\)\s*[a-z]|\b\d*\s*[a-z]\s*\/\s*\d+|[½⅓¼⅔¾]\s*[a-z]/i;
  var SHAPE_LEAST = /\bat least\b|\bno less than\b|\bal menos\b|\bcomo m[ií]nimo\b/i;
  var SHAPE_MOST = /\bat most\b|\bno more than\b|\bcomo m[aá]ximo\b|\ba lo sumo\b|\bno m[aá]s de\b/i;
  // Step Q3 (student-persona-6): a number-only line that is two numbers, one added to or taken from the other, by its
  // shape: takeMore (a − b with b the bigger and neither negative: 22 − 62 ends below zero), subNeg (a negative number
  // taken away: 5 − (−2)), negStart (it starts below zero: −7 + 3). Read from the expression as written, a verb in
  // front left off; never from an answer. null for anything else (a letter, × or ÷, three numbers).
  function numberShape(line) {
    var n = String(line || '').replace(/[−‒–]/g, '-').replace(/^\s*[A-Za-z\u00C0-\u024F:\s]+(?=[-\d(])/, '').replace(/\s+/g, '');
    var m = /^(-?\d+(?:\.\d+)?|\(-\d+(?:\.\d+)?\))([+-])(-?\d+(?:\.\d+)?|\(-\d+(?:\.\d+)?\))$/.exec(n);
    if (!m) return null;
    var a = Number(m[1].replace(/[()]/g, '')), b = Number(m[3].replace(/[()]/g, ''));
    if (m[2] === '-' && b < 0) return 'subNeg';
    if (m[2] === '-' && a >= 0 && b > a) return 'takeMore';
    if (a < 0 && b >= 0) return 'negStart';
    return null;
  }
  function shapeOf(text) {
    var t = String(text || '');
    var o = { frac: SHAPE_FRAC.test(t), atLeast: SHAPE_LEAST.test(t), atMost: SHAPE_MOST.test(t) }, any = o.frac || o.atLeast || o.atMost;
    t.split('\n').forEach(function (ln) { var k = numberShape(ln); if (k) { o[k] = true; any = true; } });
    return any ? o : null;
  }
  function exShape(ex) { return shapeOf([ex.problem, ex.story || '', ex.storyEs || ''].join(' \n ')); }
  function shapeMatch(ex, shape) {
    var e = exShape(ex);
    if (!e || !shape) return false;
    if ((ex.steps || []).some(function (st) { return st.move === 'clear-fractions' || st.move === 'flip-inequality'; })) return false;
    return !!((shape.frac && e.frac) || (shape.atLeast && e.atLeast) || (shape.atMost && e.atMost) ||
      (shape.takeMore && e.takeMore) || (shape.subNeg && e.subNeg) || (shape.negStart && e.negStart));
  }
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
    [/^Is the sequence (.+?) arithmetic or geometric\?$/i, '¿La sucesión $1 es aritmética o geométrica?'], [/^Is the sequence (.+?) arithmetic, geometric, or neither\?$/i, '¿La sucesión $1 es aritmética, geométrica o ninguna de las dos?'],   // step A2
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
    [/^Solve the system:?\s*(.+?)\s+and\s+(.+)$/i, 'Resuelve el sistema: $1, $2'], [/^Subtract (.+?) from (.+)$/i, 'Resta $1 de $2'],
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
  // graphs (Part 4, item 15a; extension 6): every graph problem form the content uses, the whole sentence, in the
  // Spanish words the engine reads the same way (the math kept as written; a list of equations joined by ";")
  var GRAPH_TEST = /^\s*(?:(?:Graph|Plot|Sketch|The graph (?:of|shows)|The table shows|Use the graphs of|Which graph shows|[fghpq]\s*\(\s*x\s*\)\s*=[^.]*(?:\.\s+|,\s+and\s+)(?:The table shows|The graph of))\b|The point \()/i;
  var GRAPH_ES = [
    // questions and instructions after the first sentence
    [/\s*Where do the lines cross\?\s*$/i, ' ¿Dónde se cruzan las rectas?'], [/\s*Where do the graphs cross\?\s*$/i, ' ¿Dónde se cruzan las gráficas?'],
    [/\s*Where does it land\?\s*$/i, ' ¿Dónde queda?'], [/\s*Describe the move\.\s*$/i, ' Describe el movimiento.'],
    [/\s*For what x is ([fghpq])\(x\) = ([fghpq])\(x\)\?\s*$/i, ' ¿Para qué x es $1(x) = $2(x)?'],
    [/\s*State the domain and range\.\s*$/i, ' Da el dominio y el rango.'], [/\s*State the domain\.\s*$/i, ' Da el dominio.'], [/\s*State the range\.\s*$/i, ' Da el rango.'],
    [/\s*Find the x-intercept and the y-intercept\.\s*$/i, ' Halla el intercepto con el eje x y el intercepto con el eje y.'],
    [/\s*Find the x-intercepts and the y-intercept\.\s*$/i, ' Halla los interceptos con el eje x y el intercepto con el eje y.'],
    [/\s*Find the zeros and the y-intercept\.\s*$/i, ' Halla los ceros y el intercepto con el eje y.'], [/\s*Find the zeros\.\s*$/i, ' Halla los ceros.'],
    [/\s*Find the x-intercepts\.\s*$/i, ' Halla los interceptos con el eje x.'], [/\s*Find the x-intercept\.\s*$/i, ' Halla el intercepto con el eje x.'], [/\s*Find the y-intercept\.\s*$/i, ' Halla el intercepto con el eje y.'],
    [/\s*Where is ([fghpq]) (positive|negative)\?\s*$/i, function (m, f, w) { return ' ¿Dónde es ' + f + ' ' + (w.toLowerCase() === 'positive' ? 'positiva' : 'negativa') + '?'; }],
    [/\s*Where is ([fghpq]) (increasing|decreasing), and what is its (maximum|minimum)\?\s*$/i, function (m, f, w, e) { return ' ¿Dónde es ' + f + ' ' + (w.toLowerCase() === 'increasing' ? 'creciente' : 'decreciente') + ', y cuál es su ' + (e.toLowerCase() === 'maximum' ? 'máximo' : 'mínimo') + '?'; }],
    [/\s*Where is ([fghpq]) (increasing|decreasing)\?\s*$/i, function (m, f, w) { return ' ¿Dónde es ' + f + ' ' + (w.toLowerCase() === 'increasing' ? 'creciente' : 'decreciente') + '?'; }],
    [/\s*What is its (maximum|minimum)\?\s*$/i, function (m, e) { return ' ¿Cuál es su ' + (e.toLowerCase() === 'maximum' ? 'máximo' : 'mínimo') + '?'; }],
    [/\s*What is its slope\?\s*$/i, ' ¿Cuál es su pendiente?'], [/\s*What is its vertex\?\s*$/i, ' ¿Cuál es su vértice?'],
    [/\s*Find ([fghpq])\(([^()]+)\)\.\s*$/i, ' Halla $1($2).'],
    [/\s*Which function has the (greater|smaller) y-intercept\?\s*$/i, function (m, w) { return ' ¿Qué función tiene el ' + (w.toLowerCase() === 'greater' ? 'mayor' : 'menor') + ' intercepto con el eje y?'; }],
    [/\s*Which function has the (greater|smaller) rate of change\?\s*$/i, function (m, w) { return ' ¿Qué función tiene la ' + (w.toLowerCase() === 'greater' ? 'mayor' : 'menor') + ' razón de cambio?'; }],
    [/\s*Which function has the (greater|smaller) value at x = ([^?]+)\?\s*$/i, function (m, w, v) { return ' ¿Qué función tiene el ' + (w.toLowerCase() === 'greater' ? 'mayor' : 'menor') + ' valor en x = ' + v + '?'; }],
    [/\s*Which function has the (greater|smaller) (maximum|minimum)\?\s*$/i, function (m, w, e) { return ' ¿Qué función tiene el ' + (w.toLowerCase() === 'greater' ? 'mayor' : 'menor') + ' ' + (e.toLowerCase() === 'maximum' ? 'máximo' : 'mínimo') + '?'; }],
    [/\s*How much greater is the y-intercept of ([fghpq]) than the y-intercept of ([fghpq])\?\s*$/i, ' ¿Cuánto mayor es el intercepto con el eje y de $1 que el de $2?'],
    [/\s*How much greater is the rate of change of ([fghpq]) than the rate of change of ([fghpq])\?\s*$/i, ' ¿Cuánto mayor es la razón de cambio de $1 que la de $2?'],
    [/\s*How much greater is the value at x = ([^ ]+) of ([fghpq]) than the value at x = [^ ]+ of ([fghpq])\?\s*$/i, ' ¿Cuánto mayor es el valor en x = $1 de $2 que el de $3?'],
    [/\.\s*Label (.+)\.\s*$/i, function (m, list) {
      return '. Marca ' + list.replace(/\bthe vertex\b/g, 'el vértice').replace(/\bthe zeros\b/g, 'los ceros').replace(/\bthe y-intercept\b/g, 'el intercepto con el eje y')
        .replace(/\bthe axis of symmetry\b/g, 'el eje de simetría').replace(/\bthe x-intercepts\b/g, 'los interceptos con el eje x').replace(/,? and /g, ' y ') + '.';
    }],
    // the graphs a problem shows, its tables and its options
    [/,\s+and the table shows\b/g, ', y la tabla muestra'], [/,\s+and the graph of\b/g, ', y la gráfica de'], [/\bThe graph of ([fghpq]) is\b/g, 'La gráfica de $1 es'], [/(la gráfica de [fghpq]) is\b/g, '$1 es'], [/\bThe graph shows\b/g, 'La gráfica muestra'], [/\bThe table shows ([fghpq]) and ([fghpq])\./g, 'La tabla muestra $1 y $2.'],
    [/\bThe table shows ([fghpq]):/gi, 'La tabla muestra $1:'], [/\bthe segment from (\([^()]*\)) to (\([^()]*\))/g, 'el segmento de $1 a $2'],
    [/, with closed dots at both ends/g, ', con puntos cerrados en los dos extremos'], [/, with open dots at both ends/g, ', con puntos abiertos en los dos extremos'],
    [/, with an? (closed|open) dot at (\([^()]*\)) and an? (closed|open) dot at (\([^()]*\))/g, function (m, a, p, b, q) { return ', con un punto ' + (a === 'closed' ? 'cerrado' : 'abierto') + ' en ' + p + ' y un punto ' + (b === 'closed' ? 'cerrado' : 'abierto') + ' en ' + q; }],
    [/\bthe line through (\([^()]*\)) and (\([^()]*\))/g, 'la recta que pasa por $1 y $2'], [/\bthe parabola with vertex (\([^()]*\)) through (\([^()]*\))/g, 'la parábola con vértice $1 que pasa por $2'],
    [/\bthe line (?=y\s*=)/g, 'la recta '], [/\bthe parabola (?=y\s*=)/g, 'la parábola '], [/\bthe curve (?=y\s*=)/g, 'la curva '],
    [/\bthe points ((?:\([^()]*\),\s*)*\([^()]*\)) and (\([^()]*\))/g, 'los puntos $1 y $2'],
    [/^Which graph shows (.+?)\?\s+/i, '¿Qué gráfica muestra $1? '],
    [/^Use the graphs of (.+?) and (?=[fghpq]\()(.+?) to solve /i, 'Usa las gráficas de $1 y $2 para resolver '],
    [/^The point (\([^()]*\)) moves /i, 'El punto $1 se mueve '], [/^The graph of (.+?) moves to /i, 'La gráfica de $1 se mueve a '],
    // the first sentence's verb and its words
    [/^Graph the system:?\s*/i, 'Grafica el sistema: '], [/^Graph the solution of (.+?) on a number line\./i, 'Grafica la solución de $1 en una recta numérica.'],
    [/^Graph the line through (\([^()]*\)) with slope ([^.]+)\./i, 'Grafica la recta que pasa por $1 con pendiente $2.'],
    [/^Graph the line with slope (.+?) and y-intercept ([^.]+)\./i, 'Grafica la recta con pendiente $1 e intercepto con el eje y $2.'],
    [/^Plot the points of /i, 'Ubica los puntos de '], [/^Plot the points in the table /i, 'Ubica los puntos de la tabla '], [/^Plot the point that is /i, 'Ubica el punto que está '],
    [/^Plot the points /i, 'Ubica los puntos '], [/^Plot the point /i, 'Ubica el punto '], [/^Plot /i, 'Ubica '], [/^Graph /i, 'Grafica '], [/^Sketch /i, 'Dibuja '],
    [/ on a number line\./g, ' en una recta numérica.'],
    [/(\d) units? to the (right|left) of the origin/g, function (m, d, w) { return d + (d === '1' && !/units/.test(m) ? ' unidad' : ' unidades') + ' a la ' + (w === 'right' ? 'derecha' : 'izquierda') + ' del origen'; }],
    [/(\d) units? to the (right|left)/g, function (m, d, w) { return d + (/units/.test(m) ? ' unidades' : ' unidad') + ' a la ' + (w === 'right' ? 'derecha' : 'izquierda'); }],
    [/(\d) units? (up|down)/g, function (m, d, w) { return d + (/units/.test(m) ? ' unidades' : ' unidad') + ' hacia ' + (w === 'up' ? 'arriba' : 'abajo'); }],
    [/\s+for\s+(?=[^a-z]*\bx\b)/g, ' para '], [/\s+and\s+(?=[yx]\s*(?:=|<|>|≤|≥))/g, '; '], [/\s+and\s+/g, ' y ']
  ];
  function esGraph(text) {
    var out = String(text);
    for (var i = 0; i < GRAPH_ES.length; i++) out = out.replace(GRAPH_ES[i][0], GRAPH_ES[i][1]);
    return out;
  }
  function esFunc(text) {
    if (GRAPH_TEST.test(String(text))) return esGraph(text);   // a compare problem that opens with a rule (extension 6)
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
    if ((m = /^Find the correlation coefficient r for (.+?) and describe the strength and direction of the association\s*(\.?)$/i.exec(t)) && !/[a-z]{2,}/i.test(m[1])) return 'Halla el coeficiente de correlación r de ' + m[1] + ' y describe la fuerza y la dirección de la asociación' + m[2];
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
    if (GRAPH_TEST.test(out)) return esGraph(out);   // graphs (extension 6)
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
  // One line of a problem's own work (its solution, its sample, an example's step) in Spanish: an answer in words
  // ("median = 5", "through (3, 0) and (3, 3)", "geometric", "left 7") in the Spanish words the engine reads the same
  // way (test/examples.js checks every problem's lines); any other line as it is. problem: its text or its
  // analyzeProblem; words: the page's own Spanish for the three answers of an equation ({ none, all, noneReal }).
  var CLASS_ES = { rational: 'racional', irrational: 'irracional', linear: 'lineal', exponential: 'exponencial', arithmetic: 'aritmética', geometric: 'geométrica', neither: 'ninguna de las dos',
    'function': 'función', 'a function': 'una función', 'not a function': 'no es función', yes: 'sí', no: 'no', mean: 'media', median: 'mediana', iqr: 'rango intercuartil', 'standard deviation': 'desviación estándar' };
  function esLine(line, problem, words) {
    var st = String(line), w = st.trim().toLowerCase(), P = problem, out = null;
    if (typeof P === 'string') { try { P = S.analyzeProblem(P); } catch (e) { P = null; } }
    if (!P || !P.ok) return st;
    if (P.kind === 'graph') out = S.graphPhrase(st, 'es') || st.replace(/^rise =/i, 'subida =').replace(/^run =/i, 'avance =').replace(/^test (?=\()/i, 'prueba ');
    else if (P.kind === 'vertex-point') out = st.replace(/, maximum$/i, ', máximo').replace(/, minimum$/i, ', mínimo');
    else if (P.kind === 'data') out = S.dataPhrase(st, 'es');
    else if (P.kind === 'func') out = P.mode === 'compare' ? S.funcPhrase(st, 'es') : null;
    else if (P.kind === 'classify') out = CLASS_ES.hasOwnProperty(w) ? CLASS_ES[w] : null;
    else if (words) out = w === 'no solution' ? words.none : w === 'all real numbers' || w === 'infinitely many solutions' ? words.all : w === 'no real solution' ? words.noneReal : null;
    return out || st;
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
    (ex.steps || []).forEach(function (st) { out.push(lang === 'es' ? st.lineEs || esLine(st.line, ex.problem) : st.line); out.push(lang === 'es' && st.whyEs ? st.whyEs : st.why); });
    return out;
  }
  function norm(s) { try { return S.normalize(String(s || '')).replace(/\s+/g, ''); } catch (e) { return String(s || '').replace(/\s+/g, ''); } }
  function body(text) { return String(text || '').replace(/^\s*[A-Za-zÁÉÍÓÚáéíóúñ]+\s*/, ''); }
  // choiceKey(text): a question answered by picking one of 3 or 4 lettered choices, as one key: its question and the SET
  // of its choices (Part 4 review fix: the same question with its choices in another order is the same question, so a
  // reordered copy of a practice problem is never shown as its example). A meaning question (extension 9) is
  // StepCheck.interpretItem; any other "A: … B: … C: …" or "(A) … (B) … (C) …" list (a graph to choose, extension 6) is
  // read from its words. null for a problem with no such list.
  var CHOICE_MEMO = {};
  function choicePlain(x) { return String(x || '').toLowerCase().replace(/[\s.;,:]+$/, '').replace(/\s+/g, ' ').trim(); }
  function choiceKey(text) {
    text = String(text || '');
    if (Object.prototype.hasOwnProperty.call(CHOICE_MEMO, text)) return CHOICE_MEMO[text];
    var out = null, P = null;
    try { P = S.analyzeProblem(text); } catch (e) { P = null; }
    if (P && P.ok && P.kind === 'interpret' && S.interpretItem) out = S.interpretItem(P);
    else {
      var re = /(^|\s)\(?([A-D])[):]\s+/g, marks = [], m, i;
      while ((m = re.exec(text))) marks.push({ letter: m[2], at: m.index + m[1].length, end: re.lastIndex });
      var inOrder = marks.length >= 3 && marks.length <= 4 && marks.every(function (x, k) { return x.letter === 'ABCD'.charAt(k); });
      if (inOrder) {
        var opts = [];
        for (i = 0; i < marks.length; i++) opts.push(choicePlain(text.slice(marks[i].end, i + 1 < marks.length ? marks[i + 1].at : text.length)));
        out = 'c:' + choicePlain(text.slice(0, marks[0].at)) + ' | ' + opts.sort().join(' | ');
      }
    }
    CHOICE_MEMO[text] = out;
    return out;
  }
  // fits(ex, P, opts): { ok } or { ok: false, reason }
  //   P: the student's problem (StepCheck.analyzeProblem); opts.exclude: problem texts the example must not be (its
  //   practice set); opts.leak: the leak guard's options (a story's model); opts.lang: which words to guard ('en' or 'es';
  //   both when not given)
  //   opts.balanced (pick() only, a classify problem): the example is offered as part of a balanced set, so the classify
  //   leak rule (a sentence naming only the right word) is not applied to its words; the set carries no answer
  function fits(ex, P, opts) {
    opts = opts || {};
    if (!ex || !ex.problem || !ex.steps || !ex.steps.length) return { ok: false, reason: 'empty' };
    var mine = norm(body(ex.problem)), mineQ = choiceKey(ex.problem), i;
    if (P && P.ok && (mine === norm(P.body || body(P.raw)) || (mineQ && mineQ === choiceKey(P.raw)))) return { ok: false, reason: 'same-problem' };
    var ex2 = opts.exclude || [];
    for (i = 0; i < ex2.length; i++) if (norm(body(ex2[i])) === mine || (mineQ && mineQ === choiceKey(ex2[i]))) return { ok: false, reason: 'in-practice-set' };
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
      return { skill: list[i], items: items, at: unseenFrom(items, textHash(P.raw) % items.length, opts.seen), balanced: true };
    }
    return null;
  }
  // ---- already seen this visit (review 2026-12, proposal 3.1): opts.seen lists the problems of the examples the page
  // already showed (memory only). It only moves which example of the set shows first, never what the set holds.
  function seenHas(seen, ex) { return !!(seen && ex && seen.indexOf && seen.indexOf(ex.problem) >= 0); }
  // a balanced set's first card: the one at `start` (a hash of the problem's text), or the next one round the set that
  // was not seen yet; `start` again when every one was seen (the student's answer plays no part)
  function unseenFrom(items, start, seen) {
    for (var k = 0; k < items.length; k++) { var j = (start + k) % items.length; if (!seenHas(seen, items[j])) return j; }
    return start;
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
      return { skill: list[i], items: items, at: unseenFrom(items, textHash(P.raw) % items.length, opts.seen), balanced: true };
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
      var pool = forSkill(list[i]).concat(opts.shape ? extraFor(list[i]) : []);
      var items = pool.map(function (ex) { return { ex: ex, fit: fits(ex, P, opts) }; }).filter(function (x) { return x.fit.ok && (!opts.shows || showsMove(x.ex, opts.shows)); }).map(function (x) { return x.ex; });
      if (!items.length) continue;
      items.sort(function (a, b) { return levelIndex(a.level) - levelIndex(b.level); });
      // Step Q3 (student-persona-6): opts.cap ('typical' on a flagged line): the card never opens on an example above
      // that level, so help on a line that went off starts with the usual example or an easier one ("Show a harder one"
      // still steps to the harder one). A skill whose only fitting examples are above the cap is passed over.
      var capAt = opts.cap ? levelIndex(opts.cap) : 99, opens = function (ex) { return levelIndex(ex.level) <= capAt; };
      if (!items.some(opens)) continue;
      var want = Math.min(levelIndex(opts.level || 'typical'), capAt), at = -1, best = 99, fresh = items.some(function (ex) { return opens(ex) && !seenHas(opts.seen, ex); });
      // K07: with opts.shape, an example of the same shape comes first (with no clear-the-fractions or flip step), the
      // level nearest the one asked; with none of that shape, the choice below as before
      var shaped = opts.shape ? items.filter(function (ex) { return opens(ex) && shapeMatch(ex, opts.shape); }) : [];
      if (shaped.length) {
        var sAt = -1, sBest = 99, sFresh = shaped.some(function (ex) { return !seenHas(opts.seen, ex); });
        items.forEach(function (ex, j) { if (shaped.indexOf(ex) < 0) return; var d = Math.abs(levelIndex(ex.level) - want); if (d < sBest && !(sFresh && seenHas(opts.seen, ex))) { sBest = d; sAt = j; } });
        // (review) the other example of the chosen one's level leaves the list, so "Show an easier one" / "Show a harder
        // one" always step to another level, as their words say
        if (sAt >= 0) {
          // (Step Q3: an extra example shows only as the one chosen for its shape, so the list keeps one per level)
          var chosen = items[sAt], lv = levelIndex(chosen.level), extras = extraFor(list[i]);
          var kept = items.filter(function (ex) { return ex === chosen || (levelIndex(ex.level) !== lv && extras.indexOf(ex) < 0); });
          return { skill: list[i], items: kept, at: kept.indexOf(chosen) };
        }
      }
      // (Step Q3) with none of that shape, the extras leave the list: they are for their shape only
      if (opts.shape) {
        var own = extraFor(list[i]);
        items = items.filter(function (ex) { return own.indexOf(ex) < 0; });
        if (!items.some(opens)) continue;
        fresh = items.some(function (ex) { return opens(ex) && !seenHas(opts.seen, ex); });
      }
      // the level asked for, or the nearest; an example already seen this visit only when every one of them was
      items.forEach(function (ex, j) { var d = Math.abs(levelIndex(ex.level) - want); if (opens(ex) && d < best && !(fresh && seenHas(opts.seen, ex))) { best = d; at = j; } });
      return { skill: list[i], items: items, at: at < 0 ? 0 : at };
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
  // showsMove(ex, shows): one of the example's steps makes one of shows.moves (a slip's home skill's moves); with
  // shows.negative (a home skill about negatives) that step starts from a line with a negative: a minus right before a
  // group, −2(…) or −(…), for distributing, else any minus. pick()'s opts.shows keeps only such examples (review 2-3).
  function showsMove(ex, shows) {
    var moves = (shows && shows.moves) || [], prev = String(ex.problem || ''), steps = ex.steps || [], i, st;
    var negRe = moves.indexOf('distribute') >= 0 ? /[−-]\s*[\d.]*\s*\(/ : /[−-]/;
    for (i = 0; i < steps.length; i++) {
      st = steps[i];
      if (moves.indexOf(st.move) >= 0 && (!shows.negative || negRe.test(prev))) return true;
      prev = String(st.line || '');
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
    esLine: esLine,
    esFunc: esFunc,
    problemIn: problemIn,
    wordsOf: wordsOf,
    fits: fits,
    showsMove: showsMove,
    choiceKey: choiceKey,
    pick: pick,
    shapeOf: shapeOf,
    extraFor: extraFor,
    classifyWords: classifyWords,
    preferSkill: preferSkill
  };
}));
