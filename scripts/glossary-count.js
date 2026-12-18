/*
 * Counts how often math words appear in what students read, so the glossary (data/glossary.json, "math words you can
 * tap") holds the words the app really uses.
 *
 * Usage: node scripts/glossary-count.js              the table, most used first
 *        node scripts/glossary-count.js --context slope [en|es]   up to 40 places where one word is used, with the words around it
 *
 * What is read (English and Spanish): every practice problem and story of the bank and the generated pool, the
 * meaning questions and their choices, the hints of the mistake catalog, every student-facing string of
 * src/strings.js (the teacher's and tutor's keys are skipped), the engine's messages, every skill's name and student
 * description, the worked examples (stories, problems, whys), the check-up items, the warm-ups and the moves.
 * The Spanish numbers run lower than the English ones for one reason: a plain problem such as "Solve 2x + 3 = 7" is
 * stored in English only, and the page translates its first word when it shows it.
 *
 * Words are counted the way the page marks them (src/glossary.js find()): whole words only, the longest term first
 * ("like terms" is not also counted as "terms"), capitals and accents never matter, and never inside math. A word
 * of the glossary is counted with its own rules (the mean, not "What does 60 mean?").
 *
 * The list of words tried: the glossary's own terms, plus CANDIDATES below (words that could be added). A candidate
 * that is used often but stays out has its reason in LEFT_OUT. test/glossary.js fails when a candidate used at least
 * MIN_USES times is neither in the glossary nor in LEFT_OUT.
 */
'use strict';
const T = require('../src/strings.js');
const D = require('../src/problems.js');
const S = require('../src/engine.js');
const G = require('../src/glossary.js');
const GLOSSARY = require('../data/glossary.json');
const SKILLS = require('../data/skills.json');
const SKILLS_ES = require('../data/skills-es.json');
const EX = require('../data/examples.json');
const EXP = require('../data/examples-pool.json');
const WU = require('../data/warmups.json');
const ITEMS = require('../data/diagnostic-items.json').items;
const MOVES = require('../data/moves.json');

// a candidate used at least this many times (English and Spanish together) is in the glossary or has a reason below
const MIN_USES = 60;

// Words that could be added: the same shape as a glossary term, words only (no meaning yet).
const c = (id, en, enForms, es, esForms) => ({ id, en: { word: en, forms: enForms || [] }, es: { word: es, forms: esForms || [] } });
const CANDIDATES = [
  c('number', 'number', ['numbers'], 'número', ['números']),
  c('graph', 'graph', ['graphs'], 'gráfica', ['gráficas', 'grafica']),
  c('line', 'line', ['lines'], 'recta', ['rectas', 'línea', 'líneas']),
  c('point', 'point', ['points'], 'punto', ['puntos']),
  c('table', 'table', ['tables'], 'tabla', ['tablas']),
  c('negative', 'negative', ['negatives'], 'negativo', ['negativa', 'negativos', 'negativas']),
  c('positive', 'positive', [], 'positivo', ['positiva', 'positivos', 'positivas']),
  c('fraction', 'fraction', ['fractions'], 'fracción', ['fracciones']),
  c('formula', 'formula', ['formulas'], 'fórmula', ['fórmulas']),
  c('value', 'value', ['values'], 'valor', ['valores']),
  c('multiply', 'multiply', ['multiplies', 'multiplied', 'multiplying'], 'multiplicar', ['multiplica', 'multiplicas', 'multiplicado', 'multiplicada', 'multiplicando']),
  c('divide', 'divide', ['divides', 'divided', 'dividing'], 'dividir', ['divide', 'divides', 'dividido', 'dividida', 'dividiendo']),
  c('subtract', 'subtract', ['subtracts', 'subtracted', 'subtracting'], 'restar', ['resta', 'restas', 'restado', 'restada', 'restando']),
  c('round', 'round', ['rounded', 'rounding'], 'redondear', ['redondea', 'redondeas', 'redondeado', 'redondeada']),
  c('square', 'square', ['squares', 'squared'], 'cuadrado', ['cuadrados', 'al cuadrado']),
  c('data', 'data', ['data set', 'data sets'], 'datos', ['conjunto de datos']),
  c('substitute', 'substitute', ['substitutes', 'substituted', 'substituting', 'substitution'], 'sustituir', ['sustituye', 'sustituyes', 'sustitución', 'sustituido']),
  c('combine', 'combine', ['combines', 'combined', 'combining'], 'combinar', ['combina', 'combinas', 'combinado', 'combinando']),
  c('rate', 'rate', ['rates'], 'tasa', ['tasas']),
  c('rate-of-change', 'rate of change', ['rates of change'], 'tasa de cambio', ['razón de cambio']),
  c('percent', 'percent', ['percents', 'percentage'], 'por ciento', ['porcentaje', 'porcentajes']),
  c('whole-number', 'whole number', ['whole numbers', 'integer', 'integers'], 'número entero', ['números enteros', 'entero', 'enteros']),
  c('association', 'association', ['associations'], 'asociación', ['asociaciones']),
  c('quartile', 'quartile', ['quartiles'], 'cuartil', ['cuartiles']),
  c('mode', 'mode', ['modes'], 'moda', ['modas']),
  c('spread', 'spread', ['spreads'], 'dispersión', ['dispersiones']),
  c('box-plot', 'box plot', ['box plots'], 'diagrama de caja', ['diagramas de caja']),
  c('dot-plot', 'dot plot', ['dot plots'], 'diagrama de puntos', ['diagramas de puntos']),
  c('scatter-plot', 'scatter plot', ['scatter plots'], 'diagrama de dispersión', ['diagramas de dispersión']),
  c('histogram', 'histogram', ['histograms'], 'histograma', ['histogramas']),
  c('five-number-summary', 'five-number summary', ['five number summary'], 'resumen de cinco números', []),
  c('line-of-best-fit', 'line of best fit', ['line of fit', 'best-fit line'], 'recta de mejor ajuste', ['recta de ajuste', 'línea de mejor ajuste']),
  c('common-difference', 'common difference', [], 'diferencia común', []),
  c('common-ratio', 'common ratio', [], 'razón común', []),
  c('ratio', 'ratio', ['ratios'], 'razón', ['razones']),
  c('geometric', 'geometric', [], 'geométrica', ['geométrico', 'geométricas']),
  c('arithmetic', 'arithmetic', [], 'aritmética', ['aritmético', 'aritméticas']),
  c('explicit-formula', 'explicit formula', ['explicit'], 'fórmula explícita', ['explícita']),
  c('recursive-formula', 'recursive formula', ['recursive'], 'fórmula recursiva', ['recursiva']),
  c('axis-of-symmetry', 'axis of symmetry', [], 'eje de simetría', []),
  c('axis', 'axis', ['axes', 'x-axis', 'y-axis'], 'eje', ['ejes', 'eje x', 'eje y']),
  c('vertex-form', 'vertex form', [], 'forma de vértice', ['forma del vértice']),
  c('standard-form', 'standard form', [], 'forma estándar', []),
  c('slope-intercept-form', 'slope-intercept form', ['slope intercept form'], 'forma pendiente-intersección', ['forma pendiente-intercepto']),
  c('perfect-square', 'perfect square', ['perfect squares'], 'cuadrado perfecto', ['cuadrados perfectos']),
  c('completing-the-square', 'completing the square', ['complete the square'], 'completar el cuadrado', ['completando el cuadrado', 'completa el cuadrado']),
  c('quadratic-formula', 'quadratic formula', [], 'fórmula cuadrática', ['fórmula general']),
  c('polynomial', 'polynomial', ['polynomials'], 'polinomio', ['polinomios']),
  c('binomial', 'binomial', ['binomials'], 'binomio', ['binomios']),
  c('trinomial', 'trinomial', ['trinomials'], 'trinomio', ['trinomios']),
  c('monomial', 'monomial', ['monomials'], 'monomio', ['monomios']),
  c('degree', 'degree', [], 'grado', []),
  c('base', 'base', ['bases'], 'base', ['bases']),
  c('absolute-value', 'absolute value', ['absolute values'], 'valor absoluto', ['valores absolutos']),
  c('opposite', 'opposite', ['opposites'], 'opuesto', ['opuesta', 'opuestos', 'opuestas']),
  c('inverse', 'inverse', ['inverse operation', 'inverse operations'], 'inverso', ['inversa', 'operación inversa', 'operaciones inversas']),
  c('reciprocal', 'reciprocal', ['reciprocals'], 'recíproco', ['recíprocos']),
  c('denominator', 'denominator', ['denominators'], 'denominador', ['denominadores']),
  c('numerator', 'numerator', ['numerators'], 'numerador', ['numeradores']),
  c('gcf', 'greatest common factor', ['GCF'], 'máximo común divisor', ['MCD', 'máximo factor común']),
  c('ordered-pair', 'ordered pair', ['ordered pairs'], 'par ordenado', ['pares ordenados']),
  c('coordinate', 'coordinate', ['coordinates', 'coordinate plane'], 'coordenada', ['coordenadas', 'plano de coordenadas']),
  c('interval', 'interval', ['intervals'], 'intervalo', ['intervalos']),
  c('piecewise', 'piecewise', ['piecewise function'], 'por partes', ['función por partes', 'a trozos']),
  c('growth', 'growth', [], 'crecimiento', []),
  c('decay', 'decay', [], 'decaimiento', ['decrecimiento']),
  c('initial-value', 'initial value', ['starting value', 'starting amount'], 'valor inicial', ['cantidad inicial']),
  c('relation', 'relation', ['relations'], 'relación', ['relaciones']),
  c('maximum', 'maximum', ['minimum'], 'máximo', ['mínimo']),
  c('isolate', 'isolate', ['isolated', 'isolating'], 'despejar', ['despeja', 'despejas', 'despejado', 'despejada']),
  c('eliminate', 'eliminate', ['elimination', 'eliminating', 'eliminated'], 'eliminar', ['eliminación', 'elimina', 'eliminando']),
  c('equivalent', 'equivalent', [], 'equivalente', ['equivalentes']),
  c('operation', 'operation', ['operations', 'order of operations'], 'operación', ['operaciones', 'orden de las operaciones']),
  c('residual', 'residual', ['residuals'], 'residuo', ['residuos']),
  c('boundary-line', 'boundary line', ['boundary'], 'recta frontera', ['frontera', 'línea frontera'])
];

// Used often, and still not a glossary word: the reason. (The glossary stays at about 40 words a student may need help with.)
const EVERYDAY = 'an everyday school word a grade 6 reader already knows';
const LEFT_OUT = {
  number: EVERYDAY, graph: EVERYDAY, line: EVERYDAY, point: EVERYDAY, table: EVERYDAY, negative: EVERYDAY, positive: EVERYDAY,
  fraction: EVERYDAY, formula: EVERYDAY, value: EVERYDAY, multiply: EVERYDAY, divide: EVERYDAY,
  subtract: EVERYDAY, round: EVERYDAY, square: EVERYDAY, data: EVERYDAY, 'whole-number': EVERYDAY,
  maximum: 'everyday words; in Spanish mostly "como máximo" (at most) in stories',
  base: 'mostly the base of a box or a tank in stories, an everyday word',
  spread: 'a plain word; the two ways to measure it (interquartile range, standard deviation) are in the glossary',
  // step-asking: the choices of "What is it asking?" for a graph ("where the graph crosses each axis") took it past 60 uses
  axis: 'a grade 6 word (the x-axis and the y-axis of the coordinate plane, 6.NS.6), always said with its letter; the x-intercept and y-intercept entries say what crossing one means'
};

const SKIP_KEYS = /^(teacher-|tutor-|tree-tutor|class-|server-|aria-|lang-|key-|skills-|map-)/;   // as test/wording.js
const unitOf = {};
SKILLS.forEach((s) => { unitOf[s.id] = s.unit; });

// every block of text a student reads: { where, kind, lang, text, data }. `kind` is problem, story, choice, hint,
// skill, string, example, engine or move; `data` is true for a data problem or a statistics skill (the "range" rule).
function corpus() {
  const out = [];
  const add = (where, kind, lang, text, data) => { if (typeof text === 'string' && text.trim()) out.push({ where, kind, lang, text, data: !!data }); };
  const read = (text) => { try { return text ? S.analyzeProblem(text) : null; } catch (e) { return null; } };
  // a problem as text (or a meaning question: its question and choices without the markup), in both languages
  const problem = (where, text, textEs, units) => {
    const P = read(text), data = G.dataProblem(P, units);
    if (P && P.ok && P.kind === 'interpret') {
      ['en', 'es'].forEach((lg) => { const sh = S.interpretShow(text, lg); if (!sh) return; add(where, 'problem', lg, sh.stem, data); sh.options.forEach((o) => add(where + ' ' + o.letter, 'choice', lg, o.text, data)); });
      return data;
    }
    add(where, 'problem', 'en', text, data);
    add(where, 'problem', 'es', textEs, data);
    return data;
  };
  ['en', 'es'].forEach((lg) => Object.keys(T[lg]).forEach((k) => { if (!SKIP_KEYS.test(k) && typeof T[lg][k] === 'string') add('string ' + k, 'string', lg, T[lg][k], /^(dl-|data-|stat-)|iqr/.test(k)); }));
  D.problems.forEach((p) => {
    const units = (p.skills || []).map((id) => unitOf[id]);
    if (p.story) {
      const data = G.dataProblem(read(p.target), units), es = T.es.problems[p.id];
      add('story ' + p.id, 'story', 'en', p.story, data);
      add('story ' + p.id, 'story', 'es', es ? es[1] : p.storyEs, data);
      add('title ' + p.id, 'string', 'en', p.title, data);
      add('title ' + p.id, 'string', 'es', es ? es[0] : p.titleEs, data);
    } else problem('problem ' + p.id, p.text, p.textEs, units);
  });
  D.mistakes.forEach((m) => {
    const data = G.dataSkill({ unit: unitOf[m.skill] });
    ['label', 'question', 'nudge', 'example'].forEach((f) => add('hint ' + m.id + ' ' + f, 'hint', 'en', m[f], data));
    (T.es.mistakes[m.id] || []).forEach((v, i) => add('hint ' + m.id + ' ' + i, 'hint', 'es', v, data));
  });
  Object.keys(S.messages).forEach((k) => { add('engine ' + k, 'engine', 'en', S.messages[k], /^dl-/.test(k)); add('engine ' + k, 'engine', 'es', T.es.engine[k], /^dl-/.test(k)); });
  SKILLS.forEach((s) => {
    const data = G.dataSkill(s), es = SKILLS_ES[s.id] || {};
    add('skill ' + s.id + ' name', 'skill', 'en', s.name, data); add('skill ' + s.id, 'skill', 'en', s.studentDescription, data);
    add('skill ' + s.id + ' name', 'skill', 'es', es.name, data); add('skill ' + s.id, 'skill', 'es', es.studentDescription, data);
  });
  [['example', EX], ['example pool', EXP]].forEach(([name, E]) => Object.keys(E.skills).forEach((id) => E.skills[id].forEach((ex, i) => {
    const w = name + ' ' + id + ' ' + i, data = problem(w, ex.problem, null, [unitOf[id]]);
    add(w + ' story', 'story', 'en', ex.story, data); add(w + ' story', 'story', 'es', ex.storyEs, data);
    ex.steps.forEach((st, j) => { add(w + ' why ' + j, 'example', 'en', st.why, data); add(w + ' why ' + j, 'example', 'es', st.whyEs, data); add(w + ' line ' + j, 'example', 'es', st.lineEs, data); });
  })));
  ITEMS.forEach((it, i) => {
    const w = 'check-up ' + it.skill + ' ' + i, data = problem(w, it.text, it.textEs, [unitOf[it.skill]]);
    add(w + ' story', 'story', 'en', it.story, data); add(w + ' story', 'story', 'es', it.storyEs, data);
  });
  Object.keys(WU).filter((mid) => Array.isArray(WU[mid])).forEach((mid) => WU[mid].forEach((it, i) => {
    const w = 'warm-up ' + mid + ' ' + i, data = problem(w, it.text, it.textEs, [unitOf[D.skillOfMistake(mid)]]);
    add(w + ' story', 'story', 'en', it.story, data); add(w + ' story', 'story', 'es', it.storyEs, data);
  }));
  MOVES.forEach((m) => { add('move ' + m.id, 'move', 'en', m.name, false); add('move ' + m.id, 'move', 'es', m.es, false); add('move ' + m.id + ' why', 'move', 'en', m.description, false); add('move ' + m.id + ' why', 'move', 'es', m.descriptionEs, false); });
  return out;
}

// every term tried: the glossary's own (with their rules), then the candidates that are not in it
function tried() {
  const have = new Set(GLOSSARY.terms.map((t) => t.id));
  return GLOSSARY.terms.concat(CANDIDATES.filter((x) => !have.has(x.id)));
}
// rows, most used first: { id, word, wordEs, inGlossary, en, es, total, blocks, leftOut }
function count(blocks) {
  blocks = blocks || corpus();
  const terms = tried(), have = new Set(GLOSSARY.terms.map((t) => t.id)), rows = {};
  terms.forEach((t) => { rows[t.id] = { id: t.id, word: t.en.word, wordEs: t.es.word, inGlossary: have.has(t.id), en: 0, es: 0, total: 0, blocks: 0, leftOut: LEFT_OUT[t.id] || null }; });
  blocks.forEach((b) => {
    const seen = {};
    G.find(b.text, b.lang, { terms, skip: (GLOSSARY.skip || {})[b.lang] || [], data: b.data }).forEach((m) => {
      rows[m.term][b.lang]++; rows[m.term].total++;
      if (!seen[m.term]) { seen[m.term] = true; rows[m.term].blocks++; }
    });
  });
  return Object.keys(rows).map((k) => rows[k]).sort((a, b) => b.total - a.total || (a.id < b.id ? -1 : 1));
}

module.exports = { corpus, count, CANDIDATES, LEFT_OUT, MIN_USES };

if (require.main === module) {
  const blocks = corpus(), at = process.argv.indexOf('--context');
  if (at >= 0) {
    const id = process.argv[at + 1], only = process.argv[at + 2], terms = tried(), seen = new Set();
    blocks.forEach((b) => {
      if (only && b.lang !== only) return;
      G.find(b.text, b.lang, { terms, skip: (GLOSSARY.skip || {})[b.lang] || [], data: b.data }).forEach((m) => {
        if (m.term !== id) return;
        const line = b.lang + '  ' + b.text.slice(Math.max(0, m.start - 45), m.start) + '[' + m.text + ']' + b.text.slice(m.end, m.end + 30);
        const key = b.lang + b.text.slice(Math.max(0, m.start - 14), m.end + 12).replace(/\d+/g, '#');
        if (!seen.has(key) && seen.size < 40) { seen.add(key); console.log(line.replace(/\n/g, ' ')); }
      });
    });
  } else {
    const rows = count(blocks), pad = (s, n) => (String(s) + ' '.repeat(n)).slice(0, n), num = (n) => (' '.repeat(8) + n).slice(-8);
    console.log(`Math words in what students read: ${blocks.filter((b) => b.lang === 'en').length} blocks of English text, ${blocks.filter((b) => b.lang === 'es').length} of Spanish.`);
    console.log('"Blocks" is how many separate texts use the word at least once. "In the glossary" says whether a student can tap it.\n');
    console.log(pad('word', 26) + pad('Spanish', 28) + num('EN') + num('ES') + num('total') + num('blocks') + '  in the glossary');
    rows.forEach((r) => console.log(pad(r.word + (r.id.indexOf('range-') === 0 ? ' (' + r.id.slice(6) + ')' : ''), 26) + pad(r.wordEs, 28) + num(r.en) + num(r.es) + num(r.total) + num(r.blocks) + '  ' +
      (r.inGlossary ? 'yes' : r.leftOut ? 'no: ' + r.leftOut : r.total >= MIN_USES ? 'NO, and no reason given' : 'no: used fewer than ' + MIN_USES + ' times')));
    const inG = rows.filter((r) => r.inGlossary);
    console.log(`\n${inG.length} glossary words; ${inG.filter((r) => r.total === 0).length} of them are not used in the app's own text yet (kept because the Regents uses them).`);
  }
}
