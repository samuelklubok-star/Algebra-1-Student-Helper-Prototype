/*
 * docs/spanish-terms.md: classroom math terms that the Spanish words of the app spell two or more ways (ideas step 9), for
 * a teacher to pick one spelling of each. Reads every Spanish word a student can see: src/strings.js (`es`: the page's
 * words, the mistake hints, the engine's messages, the word problems), the glossary (data/glossary.json, its words,
 * meanings and examples; the forms it taps are listed apart), the worked examples (data/examples.json,
 * data/examples-pool.json), the Learn lines (data/learn.json), the warm-ups (data/warmups.json), the move names
 * (data/moves.json), the skill names (data/skills-es.json), the practice pool (data/problems-pool.json), the check-up
 * items (data/diagnostic-items.json), Regents practice (data/regents-items.json, data/regents-reference.json) and the
 * engine's own graph words (src/engine.js: the `es ? '…'` literals and the Spanish column of GR_PHRASES, GR_LABEL_TEXT and
 * FN_DIR_TEXT). A term's `notMath` names page words that use its words for something else (a counter, a nickname): they
 * are left out of its count and named under the tables.
 *
 * TERMS below is the list of terms looked at: each English classroom term with the Spanish spellings to count. A spelling
 * is a regular expression; where two spellings of one term match the same words, the longer match wins, so each piece of
 * text is counted once. A term's `catch` (when it has one) finds spellings the list does not name yet: any match of it
 * that no listed spelling covers is reported as its own spelling, so a new one shows up in the report. A term spelled
 * two or more ways goes in the first table, with a blank "Teacher's pick" column; a term spelled one way goes in the
 * second, so a teacher can see it was looked at.
 *
 * Not in `npm test`: it changes nothing in the app. Run it again after a Spanish wording change.
 * Usage: node scripts/spanish-terms.js            writes docs/spanish-terms.md
 *        node scripts/spanish-terms.js --print    prints the page instead
 *        require('./scripts/spanish-terms.js')    { TERMS, corpus, count, markdown, FILE }
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'docs', 'spanish-terms.md');

// "a" and "b" between words: a word boundary that also works next to accented letters (JS's \b does not)
const B = '(?<![\\p{L}\\p{N}])', E = '(?![\\p{L}\\p{N}])';
const re = (body, flags) => new RegExp(B + '(?:' + body + ')' + E, flags || 'giu');

// [English classroom term, [[spelling, regular expression], ...], { catch }]
const TERMS = [
  ['y-intercept', [
    ['intercepto con el eje y', re('interceptos? con el eje y')],
    ['intercepto en y', re('interceptos? en y')],
    ['intersección con el eje y', re('intersecci(?:ón|on|ones) con el eje y')],
    ['intersección en y', re('intersecci(?:ón|on|ones) en y')],
    ['ordenada al origen', re('ordenadas? al origen')],
    ['corte con el eje y', re('(?:punto de )?cortes? con el eje y')]],
  { catch: re('(?:intercept|intersecci|corte|ordenada)[\\p{L}]* (?:con|en|del|al|sobre) (?:el |la )?(?:eje )?(?:de las? )?y') }],
  ['x-intercept', [
    ['intercepto con el eje x', re('interceptos? con el eje x')],
    ['intercepto en x', re('interceptos? en x')],
    ['intersección con el eje x', re('intersecci(?:ón|on|ones) con el eje x')],
    ['intersección en x', re('intersecci(?:ón|on|ones) en x')],
    ['corte con el eje x', re('(?:punto de )?cortes? con el eje x')]],
  { catch: re('(?:intercept|intersecci|corte)[\\p{L}]* (?:con|en|del|al|sobre) (?:el |la )?(?:eje )?(?:de las? )?x') }],
  ['intercept (the word on its own)', [
    ['intercepto', re('(?<!pendiente[- ])interceptos?(?! (?:con el eje|en) [xy](?![\\p{L}]))')],
    ['intersección (as an intercept)', re('(?<!pendiente[- ])intersecci(?:ón|ones)(?! (?:con el eje|en) [xy](?![\\p{L}]))(?! de (?:dos|las) (?:gráficas|rectas))')]]],
  ['slope', [
    ['pendiente', re('pendientes?')],
    ['inclinación', re('inclinaci(?:ón|ones)')]]],
  ['rate of change', [
    ['tasa de cambio', re('tasas? de cambio(?! promedio)')],
    ['razón de cambio', re('raz(?:ón|ones) de cambio(?! promedio)')],
    ['ritmo de cambio', re('ritmos? de cambio')]]],
  ['average rate of change', [
    ['tasa de cambio promedio', re('tasas? de cambio promedio')],
    ['tasa promedio', re('tasas? promedio')],
    ['tasa media de cambio', re('tasas? medias? de cambio')],
    ['razón de cambio promedio', re('raz(?:ón|ones) de cambio promedio')]]],
  ['slope-intercept form', [
    ['forma pendiente-intersección', re('forma (?:de )?pendiente[- ]intersecci(?:ón|on)')],
    ['forma pendiente-intercepto', re('forma (?:de )?pendiente[- ]intercepto')],
    ['forma pendiente-ordenada', re('forma (?:de )?pendiente[- ]ordenada(?: al origen)?')]]],
  ['dashed line', [
    ['línea discontinua', re('líneas? (?:del borde |es )?discontinuas?')],
    ['línea punteada', re('líneas? punteadas?')],
    ['línea entrecortada', re('líneas? entrecortadas?')],
    ['recta discontinua', re('rectas? (?:del borde |es )?discontinuas?')],
    ['recta punteada', re('rectas? punteadas?')]],
  { catch: re('(?:[\\p{L}]+ ){0,2}(?:discontinu|puntead|entrecortad)[\\p{L}]*') }],
  ['solid line', [
    ['línea continua', re('líneas? (?:del borde |es )?continuas?')],
    ['línea sólida', re('líneas? sólidas?')],
    ['recta continua', re('rectas? (?:del borde |es )?continuas?')],
    ['recta sólida', re('rectas? sólidas?')]]],
  ['boundary line (of an inequality\'s graph)', [
    ['línea del borde', re('líneas? del borde')],
    ['recta del borde', re('rectas? del borde')],
    ['recta frontera', re('rectas? fronteras?')],
    ['línea límite', re('líneas? límites?')]]],
  ['a line on a graph', [
    ['recta', re('(?:la|una|esta|cada|las|dos|otra|de la) rectas?(?! numéricas?)')],
    ['línea recta', re('líneas? rectas?')],
    ['línea (said of a graphed line)', re('líneas? (?:del borde|discontinuas?|continuas?|de mejor ajuste)|(?:arriba|abajo|encima|debajo) de la línea|(?:la|una) línea (?:pasa|sube|baja|cruza)|pendiente de (?:la|una) línea')]]],
  ['shaded above (an inequality\'s graph)', [
    ['sombreado arriba', re('sombre(?:ad[oa]s?|ar|a) arriba')],
    ['sombreado por encima', re('sombre(?:ad[oa]s?|ar|a) (?:por )?encima')]]],
  ['shaded below (an inequality\'s graph)', [
    ['sombreado abajo', re('sombre(?:ad[oa]s?|ar|a) abajo')],
    ['sombreado por debajo', re('sombre(?:ad[oa]s?|ar|a) (?:por )?debajo')]]],
  ['open circle (on a number line)', [
    ['punto abierto', re('puntos? abiertos?')],
    ['círculo abierto', re('círculos? abiertos?')],
    ['círculo vacío', re('círculos? vacíos?')],
    ['punto vacío', re('puntos? vacíos?')]],
  { catch: re('(?:punto|círculo)s? (?:abiert|vac[ií]|huec)[\\p{L}]*') }],
  ['closed circle (on a number line)', [
    ['punto cerrado', re('puntos? cerrados?')],
    ['círculo cerrado', re('círculos? cerrados?')],
    ['círculo relleno', re('círculos? rellenos?')],
    ['punto relleno', re('puntos? rellenos?')],
    ['punto lleno', re('puntos? llenos?')]],
  { catch: re('(?:punto|círculo)s? (?:cerrad|rellen|llen|sólid)[\\p{L}]*') }],
  ['number line', [
    ['recta numérica', re('rectas? numéricas?')],
    ['línea numérica', re('líneas? numéricas?')]]],
  ['coordinate grid', [
    ['cuadrícula', re('cuadrículas?')],
    ['plano de coordenadas', re('planos? de coordenadas')],
    ['plano cartesiano', re('planos? cartesianos?')],
    ['plano coordenado', re('planos? coordenados?')]]],
  ['x-axis', [
    ['eje x', re('ejes? x', 'gu')],
    ['eje X', re('ejes? X', 'gu')],
    ['eje de las x', re('ejes? de las x')],
    ['eje de abscisas', re('ejes? de (?:las )?abscisas')]]],
  ['y-axis', [
    ['eje y', re('ejes? y', 'gu')],
    ['eje Y', re('ejes? Y', 'gu')],
    ['eje de las y', re('ejes? de las y')],
    ['eje de ordenadas', re('ejes? de (?:las )?ordenadas')]]],
  ['like terms', [
    ['términos semejantes', re('términos? semejantes?')],
    ['términos del mismo tipo', re('términos? del mismo tipo')],
    ['términos que son del mismo tipo', re('términos? que son del mismo tipo')],
    ['términos similares', re('términos? similar(?:es)?')]]],
  ['constant (term)', [
    ['constante', re('(?:la|una|las|el|es) constantes?')],
    ['término constante', re('términos? constantes?')],
    ['término independiente', re('términos? independientes?')]]],
  ['leading coefficient', [
    ['coeficiente principal', re('coeficientes? principal(?:es)?')],
    ['coeficiente líder', re('coeficientes? líder(?:es)?')]]],
  ['greatest common factor (GCF)', [
    ['máximo factor común', re('máximos? factor(?:es)? comun(?:es)?|máximo factor común')],
    ['mayor factor común', re('mayor factor común')],
    ['factor común (on its own)', re('(?<!(?:máximo|mayor) )factor común')],
    ['máximo común divisor', re('máximo común divisor')],
    ['MCD', re('MCD', 'gu')]]],
  ['both sides (of an equation)', [
    ['los dos lados', re('los dos lados')],
    ['ambos lados', re('ambos lados')],
    ['los dos miembros', re('los dos miembros')],
    ['ambos miembros', re('ambos miembros')]]],
  ['isolate (the letter)', [
    ['despejar', re('despej(?:ar|a|as|ó|ada|ado|ando|e)')],
    ['aislar', re('a[ií]sl(?:ar|a|as|ó|ada|ado|ando|e)')]]],
  ['inverse operation', [
    ['operación opuesta', re('operaci(?:ón|ones) opuestas?')],
    ['operación inversa', re('operaci(?:ón|ones) inversas?')],
    ['operación contraria', re('operaci(?:ón|ones) contrarias?')]]],
  ['substitute', [
    ['sustituir', re('sustitu(?:ir|ye|yes|yó|ido|ida|yendo|ción|ciones)')],
    ['substituir', re('substitu(?:ir|ye|yes|yó|ido|ida|yendo|ción|ciones)')],
    ['reemplazar', re('reemplaz(?:ar|a|as|ó|ado|ada|ando)')]]],
  ['greater than', [
    ['mayor que', re('mayor(?:es)? que')],
    ['mayor a', re('mayor(?:es)? a(?! (?:la )?menor)')]]],
  ['less than', [
    ['menor que', re('menor(?:es)? que')],
    ['menor a', re('(?<!de )menor(?:es)? a(?! mayor)')]]],
  ['greater than or equal to', [
    ['mayor o igual que', re('mayor(?:es)? o igual(?:es)? que')],
    ['mayor o igual a', re('mayor(?:es)? o igual(?:es)? a')],
    ['mayor que o igual a', re('mayor(?:es)? que o igual(?:es)? a')]]],
  ['less than or equal to', [
    ['menor o igual que', re('menor(?:es)? o igual(?:es)? que')],
    ['menor o igual a', re('menor(?:es)? o igual(?:es)? a')],
    ['menor que o igual a', re('menor(?:es)? que o igual(?:es)? a')]]],
  ['at least', [
    ['al menos', re('al menos')],
    ['por lo menos', re('por lo menos')],
    ['como mínimo', re('como mínimo')],
    ['no menos de', re('no menos de')]]],
  ['at most', [
    ['como máximo', re('como máximo')],
    ['a lo más', re('a lo más')],
    ['a lo sumo', re('a lo sumo')],
    ['no más de', re('no más de')]],
  { notMath: { ids: ['diag-q', 'qc-count', 'unl-q'], why: 'a counter on the page, like "Tarjeta 1 de 10 como máximo"' } }],
  ['inequality', [
    ['desigualdad', re('desigualdad(?:es)?')],
    ['inecuación', re('inecuaci(?:ón|ones)')]]],
  ['sequence', [
    ['sucesión', re('sucesi(?:ón|ones)')],
    ['secuencia', re('secuencias?')],
    ['progresión', re('progresi(?:ón|ones)')]]],
  ['common difference', [
    ['diferencia común', re('diferencias? comun(?:es)?|diferencia común')],
    ['diferencia constante', re('diferencias? constantes?')]]],
  ['common ratio', [
    ['razón común', re('raz(?:ón|ones) comun(?:es)?|razón común')],
    ['razón constante', re('raz(?:ón|ones) constantes?')]]],
  ['exponential decay', [
    ['decaimiento', re('decaimientos?')],
    ['decrecimiento', re('decrecimientos?')],
    ['disminución exponencial', re('disminuci(?:ón|ones) exponencial(?:es)?')]]],
  ['standard form (of a polynomial or quadratic)', [
    ['forma estándar', re('forma estándar')],
    ['forma general', re('forma general')]]],
  ['vertex form', [
    ['forma de vértice', re('forma de vértice')],
    ['forma vértice', re('forma vértice')],
    ['forma canónica', re('forma canónica')]]],
  ['completing the square', [
    ['completar el cuadrado', re('complet(?:ar|a|as|ó|ando|amos) el cuadrado')],
    ['completar cuadrados', re('complet(?:ar|a|as|ó|ando|amos) (?:los )?cuadrados')]]],
  ['quadratic formula', [
    ['fórmula cuadrática', re('fórmula cuadrática')],
    ['fórmula general', re('fórmula general')]]],
  ['zero product property', [
    ['propiedad del producto cero', re('propiedad del producto cero')],
    ['propiedad del producto nulo', re('propiedad del producto nulo')]]],
  ['difference of squares', [
    ['diferencia de cuadrados', re('diferencias? de cuadrados')],
    ['diferencia de dos cuadrados', re('diferencias? de dos cuadrados')]]],
  ['simplest radical form', [
    ['forma radical más simple', re('forma radical más simple')],
    ['forma radical simplificada', re('forma radical simplificada')]]],
  ['mean', [
    ['media', re('(?:la|una|su|sus|las) medias?(?! (?:hora|marca))|media (?:o|y|con) (?:mediana|media)')],
    ['promedio', re('(?:el|un|su|tu|del|al) promedio')]]],
  ['range (of data or of a function)', [
    ['rango', re('rangos?(?! intercuart)')],
    ['recorrido', re('(?:el|un) recorrido de (?:los datos|la función|f)')]],
  { notMath: { ids: ['nick-lin-ineq-two-step'], why: 'a nickname, "Rango seguro"' } }],
  ['interquartile range (IQR)', [
    ['rango intercuartil', re('rangos? intercuartil(?:es)?')],
    ['rango intercuartílico', re('rangos? intercuartílicos?')],
    ['recorrido intercuartílico', re('recorridos? intercuartílicos?')],
    ['RIC', re('RIC', 'gu')],
    ['IQR', re('IQR', 'gu')]]],
  ['standard deviation', [
    ['desviación estándar', re('desviaci(?:ón|ones) estándar')],
    ['desviación típica', re('desviaci(?:ón|ones) típicas?')]]],
  ['outlier', [
    ['valor atípico', re('valor(?:es)? atípicos?')],
    ['dato atípico', re('datos? atípicos?')]]],
  ['box plot', [
    ['diagrama de caja', re('diagramas? de caja(?! y bigotes)')],
    ['diagrama de caja y bigotes', re('diagramas? de caja y bigotes')],
    ['gráfico de caja', re('gráficos? de caja')]]],
  ['dot plot', [
    ['diagrama de puntos', re('diagramas? de puntos')],
    ['gráfico de puntos', re('gráficos? de puntos')]]],
  ['scatter plot', [
    ['diagrama de dispersión', re('diagramas? de dispersión')],
    ['gráfico de dispersión', re('gráficos? de dispersión')],
    ['nube de puntos', re('nubes? de puntos')]]],
  ['line of best fit', [
    ['recta de mejor ajuste', re('rectas? de mejor ajuste')],
    ['línea de mejor ajuste', re('líneas? de mejor ajuste')],
    ['recta de ajuste', re('rectas? de ajuste')]]],
  ['two-way table', [
    ['tabla de doble entrada', re('tablas? de doble entrada')],
    ['tabla de dos vías', re('tablas? de dos vías')]]],
  ['graph (the noun)', [
    ['gráfica', re('(?:la|una|las|su|sus|esta|cada|de la|otra) gráficas?')],
    ['gráfico', re('(?:el|un|los|su|sus|este|cada|del|otro) gráficos?')]]]
];

// ---- the Spanish words a student can see, each with the place it is shown and an id to find it by
function load(rel) { return require(path.join(ROOT, rel)); }
function corpus() {
  const out = [];   // { group, id, text, taps }
  const add = (group, id, text, taps) => { if (typeof text === 'string' && text.trim()) out.push({ group, id: String(id), text, taps: !!taps }); };
  // src/strings.js: the page's words, the hints, the engine's messages, the word problems
  const S = load('src/strings.js').es;
  Object.keys(S).forEach((k) => {
    const v = S[k];
    if (typeof v === 'string') return add('page words', k, v);
    const group = { mistakes: 'mistake hints', engine: 'engine messages', problems: 'word problems', topics: 'page words' }[k] || 'page words';
    Object.keys(v).forEach((id) => [].concat(v[id]).forEach((t) => add(group, id, t)));
  });
  // the glossary: word, meaning and example are shown; its forms are what it taps, listed apart
  load('data/glossary.json').terms.forEach((t) => {
    const es = t.es || {};
    add('glossary', t.id, es.word); add('glossary', t.id, es.meaning); add('glossary', t.id, es.example);
    (es.forms || []).forEach((f) => add('glossary', t.id, f, true));
  });
  // every string under a key "es" or a key ending in "Es", by the id the walker passes down
  const walkEs = (group, v, id, inEs) => {
    if (typeof v === 'string') { if (inEs) add(group, id, v); return; }
    if (Array.isArray(v)) return v.forEach((x) => walkEs(group, x, id, inEs));
    if (v && typeof v === 'object') {
      const own = typeof v.id === 'string' ? v.id : id;
      Object.keys(v).forEach((k) => walkEs(group, v[k], own, inEs || k === 'es' || /[a-z]Es$/.test(k)));
    }
  };
  const bySkill = (file, group) => { const d = load(file); Object.keys(d.skills || {}).forEach((s) => walkEs(group, d.skills[s], s, false)); };
  bySkill('data/examples.json', 'worked examples');
  bySkill('data/examples-pool.json', 'worked examples');
  const L = load('data/learn.json').skills;
  Object.keys(L).forEach((s) => (L[s].es || []).forEach((t) => add('Learn lines', s, String(t).replace(/`/g, ''))));
  const W = load('data/warmups.json');
  Object.keys(W).filter((k) => k[0] !== '_').forEach((m) => walkEs('warm-ups', W[m], m, false));
  const M = load('data/moves.json');
  (Array.isArray(M) ? M : Object.keys(M).map((k) => M[k])).forEach((m) => walkEs('move names', m, m.id, false));
  const K = load('data/skills-es.json');
  Object.keys(K).forEach((s) => { add('skill names', s, K[s].name); add('skill names', s, K[s].shortName); add('skill names', s, K[s].studentDescription); });
  load('data/problems-pool.json').problems.forEach((p) => walkEs('practice pool', p, p.id, false));
  load('data/diagnostic-items.json').items.forEach((it) => walkEs('check-up items', it, it.skill, false));
  const R = load('data/regents-items.json');
  (R.items || R).forEach((it) => walkEs('Regents practice', it, it.id, false));
  walkEs('formula sheet', load('data/regents-reference.json'), 'formula sheet', false);
  // the engine's own Spanish words for a graph answer: its `es ? '…'` literals, and the second column of the tables it
  // writes a graph answer line with (GR_PHRASES: the page's and the worked examples' answer lines; GR_LABEL_TEXT: a
  // feature's name; FN_DIR_TEXT: a shift's direction). Each text once.
  const eng = fs.readFileSync(path.join(ROOT, 'src', 'engine.js'), 'utf8'), seen = {};
  const addEng = (id, text) => { if (!seen[text]) { seen[text] = true; add('engine\'s graph words', id, text); } };
  const block = (name, end) => { const a = eng.indexOf('var ' + name + ' = '); if (a < 0) throw new Error('src/engine.js has no ' + name); return eng.slice(a, eng.indexOf(end, a) + end.length); };
  let m;
  const lit = /\bes \? '([^']*)'/g;
  while ((m = lit.exec(eng))) addEng('src/engine.js', m[1]);
  const pair = /\['([^']*)', '([^']*)'\]/g, gp = block('GR_PHRASES', '];');
  while ((m = pair.exec(gp))) addEng('GR_PHRASES', m[2].trim());
  ['GR_LABEL_TEXT', 'FN_DIR_TEXT'].forEach((name) => { const b = block(name, '};'); pair.lastIndex = 0; while ((m = pair.exec(b))) addEng(name, m[2].trim()); });
  return out;
}

// ---- count each term's spellings over the corpus: per text, every match of every spelling (and of the catch), the longer
// one first where two overlap, each piece of text counted once
function count(terms, texts) {
  return terms.map(([en, ways, opts]) => {
    const rows = ways.map(([label]) => ({ label, n: 0, where: {}, taps: 0 }));
    const other = {};
    const notMath = opts && opts.notMath ? opts.notMath.ids : [];
    texts.forEach((t) => {
      if (t.group === 'page words' && notMath.indexOf(t.id) >= 0) return;   // the words, but not the math term (listed under the tables)
      const hits = [];
      ways.forEach(([, rx], i) => { rx.lastIndex = 0; let m; while ((m = rx.exec(t.text))) { hits.push({ i, a: m.index, b: m.index + m[0].length }); if (!m[0].length) rx.lastIndex++; } });
      hits.sort((x, y) => x.a - y.a || (y.b - y.a) - (x.b - x.a));
      const kept = [];
      hits.forEach((h) => { if (!kept.length || h.a >= kept[kept.length - 1].b) kept.push(h); });
      kept.forEach((h) => {
        const r = rows[h.i];
        if (t.taps) { r.taps++; return; }
        r.n++;
        const g = r.where[t.group] = r.where[t.group] || { n: 0, ids: [] };
        g.n++; if (g.ids.indexOf(t.id) < 0) g.ids.push(t.id);
      });
      if (opts && opts.catch && !t.taps) {
        const rx = opts.catch; rx.lastIndex = 0; let m;
        while ((m = rx.exec(t.text))) {
          const a = m.index, b = a + m[0].length;
          if (!kept.some((h) => h.a < b && a < h.b)) {
            const k = m[0].toLowerCase();
            const o = other[k] = other[k] || { label: k + ' (not on the list yet)', n: 0, where: {}, taps: 0 };
            o.n++;
            const g = o.where[t.group] = o.where[t.group] || { n: 0, ids: [] };
            g.n++; if (g.ids.indexOf(t.id) < 0) g.ids.push(t.id);
          }
          if (!m[0].length) rx.lastIndex++;
        }
      }
    });
    const found = rows.concat(Object.keys(other).map((k) => other[k])).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
    return { en, found, taps: rows.filter((r) => r.taps > 0 && r.n === 0).map((r) => r.label), notMath: opts && opts.notMath ? opts.notMath : null };
  });
}

// ---- the page
const cell = (s) => String(s).replace(/\|/g, '\\|');
function whereText(r) {
  const parts = Object.keys(r.where).sort((a, b) => r.where[b].n - r.where[a].n || (a < b ? -1 : 1)).map((g) => {
    const w = r.where[g], ids = w.ids.slice(0, 3).map((x) => '`' + x + '`').join(', ');
    return g + ' ' + w.n + ' (' + ids + (w.ids.length > 3 ? ', +' + (w.ids.length - 3) + ' more' : '') + ')';
  });
  return parts.join('; ') + (r.taps ? '; the glossary taps it too' : '');
}
function markdown(opts) {
  const o = opts || {};
  const texts = o.texts || corpus();
  const res = count(o.terms || TERMS, texts);
  const two = res.filter((r) => r.found.length >= 2), one = res.filter((r) => r.found.length === 1), none = res.filter((r) => !r.found.length);
  const groups = {};
  texts.forEach((t) => { if (!t.taps) groups[t.group] = (groups[t.group] || 0) + 1; });
  const out = [];
  out.push('# Spanish math terms: one spelling each');
  out.push('');
  out.push('Written by `node scripts/spanish-terms.js` (ideas step 9). Not part of `npm test`: run it again after a change to the');
  out.push('Spanish words. It counts how each classroom math term on its list is spelled in every Spanish word a student can see in');
  out.push('the app. ' + res.length + ' terms are on the list; ' + two.length + ' are spelled two or more ways.');
  out.push('');
  out.push('What it reads (' + texts.filter((t) => !t.taps).length + ' pieces of text): ' +
    Object.keys(groups).sort((a, b) => groups[b] - groups[a]).map((g) => g + ' ' + groups[g]).join(', ') + '. The words the glossary');
  out.push('taps (its forms) are not counted; "the glossary taps it too" says when a spelling is one of them.');
  out.push('');
  out.push('**For a teacher:** in the first table, each term has a row for each spelling the app uses, with how often and where.');
  out.push('Mark the one your students know best in the "Teacher\'s pick" column (or write a spelling that is not there). The');
  out.push('owner then makes the app use that one spelling everywhere. Counts are of the patterns in `scripts/spanish-terms.js`, so');
  out.push('a few may be off by one or two; "Where" names the first places by their id (a page word\'s key, a skill, a mistake, a');
  out.push('problem or a Regents question) so each one can be found.');
  out.push('');
  out.push('**Words a student also types.** In a graph answer a student writes words like "línea discontinua", "sombreado arriba",');
  out.push('"punto abierto en 3" or "intercepto con el eje y". The engine reads several spellings there already (for example');
  out.push('"discontinua", "punteada" or "entrecortada"; "arriba", "encima" or "por encima"; "punto" or "círculo" with "abierto",');
  out.push('"vacío", "cerrado", "relleno" or "lleno"). Picking one spelling for what the app writes changes nothing a student may');
  out.push('type. A pick the engine does not read yet needs an engine change, with a new case in `test/cases.js`.');
  out.push('');
  out.push('## Spelled two or more ways (' + two.length + ')');
  out.push('');
  out.push('| Term | Spelling in the app | Times | Where it appears | Teacher\'s pick |');
  out.push('|---|---|---|---|---|');
  two.forEach((r) => r.found.forEach((f, i) => out.push('| ' + (i ? '' : '**' + cell(r.en) + '**') + ' | ' + cell(f.label) + ' | ' + f.n + ' | ' + cell(whereText(f)) + ' |  |')));
  out.push('');
  out.push('## Checked: spelled one way (' + one.length + ')');
  out.push('');
  out.push('Nothing to pick here, unless the one spelling is not the one your students know.');
  out.push('');
  out.push('| Term | Spelling in the app | Times |');
  out.push('|---|---|---|');
  one.forEach((r) => out.push('| ' + cell(r.en) + ' | ' + cell(r.found[0].label) + ' | ' + r.found[0].n + ' |'));
  if (none.length) {
    out.push('');
    out.push('Not in the Spanish words at all: ' + none.map((r) => r.en).join(', ') + '.');
  }
  const left = res.filter((r) => r.notMath);
  if (left.length) {
    out.push('');
    out.push('Left out of the counts, because the words there are not the math term: ' + left.map((r) => r.notMath.ids.map((x) => '`' + x + '`').join(', ') +
      ' (' + r.en + ': ' + r.notMath.why + ')').join('; ') + '. A teacher\'s pick of the math term does not change them.');
  }
  out.push('');
  return out.join('\n');
}

if (require.main === module) {
  const md = markdown();
  if (process.argv.indexOf('--print') >= 0) process.stdout.write(md);
  else { fs.writeFileSync(FILE, md); console.log('wrote ' + path.relative(ROOT, FILE)); }
}

module.exports = { TERMS, corpus, count, markdown, FILE };
