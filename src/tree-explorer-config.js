/*
 * Algebra Step Checker: the one config file for the skill tree explorer (src/tree-explorer.js, dist/tree-explorer.html),
 * a clickable mockup of a redesigned skill tree for auditing the map. Every number, list and token name the explorer
 * uses lives here, not in the code. The explorer only reads the map, the problems and the content counts; it never
 * stores or sends anything.
 * UMD like src/tree-config.js: Node require / window.StepCheckTreeExplorerConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckTreeExplorerConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // The world map's tiers, bottom up. Tier 0 is Ground work, the wide base every road starts from (no road is drawn
    // from it). Within a tier the cards start in this order; src/tree-explorer.js then sorts each tier above the first
    // by where its roads come from (the barycenter rule) and leaves a lane wherever a road passes a tier, so roads
    // never cross and never run under a card (test/tree-explorer.js checks both on the real map).
    tiers: [
      ['foundations'],
      ['number', 'expressions', 'linear-equations', 'functions'],
      ['systems', 'linear-functions', 'exponential', 'sequences'],
      ['quadratics', 'statistics']
    ],
    tierNames: ['Ground work', 'First tier', 'Second tier', 'Top tier'],

    // Roads between regions, from the cross-branch prerequisite counts in data/skills.json. A main road has at least
    // `main` links (either direction). A region with no main road gets its strongest road to any region but Ground work;
    // a tie goes to the region that comes first in src/tree-config.js `branches` (the student tree's branch order), then
    // by id. Ground work's links are counted on its card, never drawn.
    roads: { main: 3 },

    // The map board, in map units (the board is drawn at any size: the cards are placed in percent of the board, the
    // roads in an SVG whose viewBox is these units). Below `listBelow` px of view width the map becomes a list by tier.
    map: {
      width: 100,        // board width
      cardW: 17.5,       // a region card
      laneW: 2.6,        // the gap a road keeps when it passes a tier
      minGap: 1,         // between two cards or lanes side by side
      rowH: 26,          // a tier's cards
      rowGap: 10,        // between tiers (the roads curve here)
      groundGap: 8,      // between the first tier and Ground work
      groundH: 14,       // Ground work's card
      samples: 16,       // points per curve when roads are checked for crossings
      listBelow: 760
    },

    // The branch view: rows of skills by their depth among same-branch prerequisites (bottom row = depth 0)
    branch: { lineSamples: 12 },

    // Each region's color (CSS custom properties in src/tree-explorer.css, a light and a dark value each) and its icon,
    // drawn in code: a text glyph, or small SVG paths in a 24 × 24 box. Color is never the only signal: every card
    // and node also carries the region's name and icon.
    regions: {
      foundations: { token: '--r-foundations', color: 'stone', icon: { text: '±' } },
      number: { token: '--r-number', color: 'amber', icon: { text: '√' } },
      expressions: { token: '--r-expressions', color: 'teal', icon: { text: 'x²' } },
      'linear-equations': { token: '--r-linear-equations', color: 'blue', icon: { text: '=' } },
      systems: { token: '--r-systems', color: 'indigo', icon: { paths: ['M3 19L21 5', 'M3 7L21 17'], dot: [12, 11.7] } },
      functions: { token: '--r-functions', color: 'violet', icon: { text: 'f(x)' } },
      'linear-functions': { token: '--r-linear-functions', color: 'green', icon: { paths: ['M3 20L21 4', 'M3 21h18', 'M3 21V3'] } },
      exponential: { token: '--r-exponential', color: 'rust', icon: { paths: ['M3 20C11 20 15 17 21 3', 'M3 21h18'] } },
      sequences: { token: '--r-sequences', color: 'rose', icon: { text: '1,2,3' } },
      quadratics: { token: '--r-quadratics', color: 'red', icon: { paths: ['M3 4C7 26 17 26 21 4', 'M3 21h18'] } },
      statistics: { token: '--r-statistics', color: 'cyan', icon: { bars: [[4, 12], [9, 6], [14, 15], [19, 9]] } }
    },

    // The student page's tree tab ("Trail", step R7; src/tree-explorer.js in student mode). A card shows ONE of each kind
    // of marker, the first in its list that applies; the others stay in the card's label and in the skill's drawer.
    student: {
      // a region's card on the world map: one state chip ...
      chips: ['done', 'lit', 'here', 'quest', 'mission-ready', 'mission-launched', 'locked'],
      // ... and, on a region that is done, one line under it (its mission; "You are here" while a session there is still on)
      doneLine: ['here', 'mission-ready', 'mission-launched', 'quest'],
      // a skill's card: one flag on its top edge (while the tree is a picker or a skill is lit, the tag that says so
      // comes first; else where the student is) ...
      flags: ['used', 'role', 'start', 'here', 'next'],
      // a skill's name: how many lines it may take on its card, and at a large text size (from `largePx`, the page's root
      // size). A longer name is cut between two words, never inside one, and two cards of a region never read the same
      // (src/tree-explorer.js fitNames)
      nameLines: { normal: 3, large: 4, largePx: 20 },
      // the drawer beside the climb: it is as tall as the window lets it be, `edge` rem clear of the window's edges, and
      // after a pick at least `room` rem of it are inside the window (its title and its button, then the start of what it
      // says; the page scrolls just enough for that, the picked card staying in view)
      drawer: { room: 28, edge: .75 },
      // ... and one mark under its status (a thing that just happened comes before a standing fact)
      // (`gap`, step Q9: missed in the check-up and worth practicing)
      marks: ['justused', 'named', 'suggest', 'gap', 'bonus'],
      // the page's own marks (opts.decorate adds them to the button): which class is which flag or mark
      pageFlags: { 'tree-node__start': 'start' },
      pageMarks: { 'tree-node__justused': 'justused', 'tree-node__named': 'named', 'tree-node__suggest': 'suggest', 'tree-node__gap': 'gap' }
    },

    // Problems panel: rows shown at a time (then "Show more")
    problemsPage: 40,
    // Search: results shown under the box
    searchResults: 8,
    // The student's "Find a skill" (src/tree-explorer.js find, step Q11). It reads each skill's names, its description
    // and its region's name, word by word: `skip` words never have to match, and `synonyms` are the words students and
    // worksheets use that none of those texts say. Keep that list short: test/tree-explorer.js fails when an entry is not
    // needed (the search finds its first skill without it).
    find: {
      near: 5,           // how many skills "These are the closest" shows when nothing matches exactly
      regions: 2,        // how many regions a search may show, over the skills
      startFrom: 3,      // the start of a word counts as the word from this many letters (the word being typed: from one)
      typoFrom: 4,       // a word this long may have one letter off, missing, extra or swapped
      looseFrom: 7,      // ... and, only for "These are the closest", two letters off
      // how much a match counts: where the word is, and how it matches
      where: { say: 1.1, name: 1, english: .9, desc: .5, region: .35 },
      how: { same: 1, stem: .95, start: .8, kin: .65, typo: .55, loose: .3 },
      softly: .1,        // ... and a `skip` word, a lone letter or a number, which never has to match
      whole: .2,         // extra for a name that holds the words as typed (twice that when the name starts with them)
      skip: {
        en: 'a an the of to in on at for from with and or is are be it its this that my me i you we do does did dont doesnt cant im get understand how what when where why which can need want get help find finding calculate make use using work learn study practice problem problems question questions law laws method methods way math algebra homework worksheet example examples',
        es: 'el la los las lo un una unos unas de del al a en con por para y o u e que se su mi me yo tu como cuando donde cual es son hacer hago hace hallar calcular encontrar encuentro entiendo sacar saco usar quiero necesito ayuda aprender practicar problema problemas ejercicio ejercicios ley leyes metodo metodos tarea matematicas algebra ejemplo ejemplos'
      },
      // a sign typed alone, or math that no description has: the words for it (the first one found)
      signs: [['√', 'square root'], ['%', 'percent'], ['<', 'inequality'], ['>', 'inequality'], ['≤', 'inequality'], ['≥', 'inequality'], ['=', 'equation'], ['^', 'exponent'], ['/', 'fraction']],
      // say: words or phrases, in any form ("slopes" for "slope"), without accents; skills: ids, the best first, or
      // '#' and a region's id. One list for both languages: a student on the Spanish page may type a worksheet's English.
      synonyms: [
        { say: 'steepness | steep | gradient | inclinacion | inclinada', skills: 'linf-slope-graph linf-slope-points' },
        { say: 'slope formula | formula de la pendiente', skills: 'linf-slope-points linf-slope-graph' },
        { say: 'linear equation | ecuacion lineal', skills: '#linear-equations found-one-step-equation lin-two-step lin-vars-both-sides' },
        { say: 'point slope | punto pendiente', skills: 'linf-write-equation linf-slope-points' },
        { say: 'multi step', skills: 'lin-combine-first lin-distribute lin-vars-both-sides' },
        { say: 'foil', skills: 'expr-binomial-product expr-square-binomial' },
        { say: 'producto notable', skills: 'expr-square-binomial expr-binomial-product expr-factor-dos' },
        { say: 'expand | bracket', skills: 'found-distribute expr-mono-times-poly expr-binomial-product' },
        { say: 'simplify expression | simplificar expresion', skills: 'found-combine-like-terms found-order-of-operations' },
        { say: 'mean | average | promedio | mode | moda', skills: 'stat-mean-median' },
        { say: 'factoring | factorizacion', skills: 'expr-factor-gcf expr-factor-trinomial expr-factor-dos expr-factor-completely quad-factor-solve' },
        { say: 'percent off | discount | sale | tax | descuento | rebaja | impuesto', skills: 'found-percent-change found-percent-of' },
        { say: 'por ciento', skills: 'found-percent-of found-percent-change' },
        { say: 'solve for x | find x | isolate | despejar x | hallar x | encontrar x', skills: 'found-one-step-equation lin-two-step lin-vars-both-sides lin-combine-first lin-distribute' },
        { say: 'two sides | dos lados', skills: 'lin-vars-both-sides' },
        { say: 'plug in | sustituir valores', skills: 'found-evaluate-expression func-evaluate' },
        { say: 'negatives | negative numbers | numeros negativos | negativos', skills: 'found-integer-add-sub found-integer-mult-div' },
        { say: 'ley de signos | ley de los signos | leyes de los signos', skills: 'found-integer-mult-div' },
        { say: 'word problem | story problem | problema de palabras | problema con palabras | problema verbal', skills: 'lin-create-equation found-write-expression linf-model sys-create lin-ineq-create quad-create-equation exp-write-context' },
        { say: 'parabola', skills: 'quad-graph-features quad-axis-vertex quad-interpret-context' },
        { say: 'x squared | x^2 | second degree | segundo grado | ecuacion de segundo grado | x al cuadrado', skills: '#quadratics quad-sqrt-solve quad-factor-solve' },
        { say: 'pemdas | gemdas | jerarquia', skills: 'found-order-of-operations' },
        { say: 'whisker | bigotes', skills: 'stat-box-plot' },
        { say: 'compound interest | interes compuesto', skills: 'exp-write-context exp-interpret-params exp-evaluate' },
        { say: 'literal equation | ecuacion literal', skills: 'lin-formula-rearrange lin-literal-coef' },
        { say: 'radical', skills: 'num-simplify-sqrt num-add-sub-radicals num-mult-div-radicals num-rationalize' },
        { say: 'gcf | mcd | maximo comun divisor', skills: 'found-gcf expr-factor-gcf' },
        { say: 'proportion | proporcion | regla de tres', skills: 'found-unit-rate' },
        { say: 'addition', skills: 'found-integer-add-sub found-fraction-add-sub' },
        { say: '2 step | 2 pasos', skills: 'lin-two-step lin-ineq-two-step' },
        { say: 'f(x)', skills: 'func-evaluate func-interpret-notation' },
        { say: 'is it a function | function or not', skills: 'func-is-function' },
        { say: 'transformation | shift | mover grafica', skills: 'func-transform-vertical func-transform-horizontal func-transform-stretch' },
        { say: 'intersecting | intersection', skills: 'sys-graph-solve sys-intersect-solve' },
        { say: 'greater than | less than | mayor que | menor que', skills: 'found-inequality-graph lin-ineq-create lin-ineq-two-step' },
        { say: 'raices de una ecuacion | roots of an equation', skills: 'quad-zeros-factors quad-factor-solve quad-sqrt-solve' },
        { say: 'quartile | cuartil', skills: 'stat-five-number-iqr stat-box-plot' },
        { say: 'nth term | termino n', skills: 'seq-arith-term seq-geom-term seq-arith-write seq-geom-write' },
        { say: 'inecuacion', skills: '#linear-equations found-inequality-graph lin-ineq-two-step lin-ineq-flip' },
        { say: 'cartesiano', skills: 'found-plot-points' },
        { say: 'ordenada al origen', skills: 'linf-graph-slope-intercept linf-interpret' },
        { say: 'formula general', skills: 'quad-formula-rational quad-formula-irrational' },
        { say: 'reduccion', skills: 'sys-elimination' },
        { say: 'igualacion', skills: 'sys-substitution' },
        { say: 'secuencia | progresion', skills: '#sequences seq-identify-type seq-arith-term seq-geom-term' }
      ]
    },

    // "See it as a student": labeled example progress (not real data), built by sending real events through
    // src/progress.js with the rules of src/tree-config.js. `day` is the date the examples are read on (no clock).
    // midway: Ground work done except its last `skipFoundations` skills by order (none of them under the working skill),
    // the working skill's prerequisites done, `clean` problems of it solved with no help, and one stumble on `stumble`
    // (a mistake whose home skill is the working skill).
    examples: {
      day: '2026-11-04',
      list: [
        { id: 'new', label: 'A new student' },
        { id: 'midway', label: 'A student midway' }
      ],
      midway: { skipFoundations: 3, working: 'lin-combine-first', clean: 2, stumble: 'inverse-inside-side' }
    },

    // The filters (one at a time)
    filters: [
      { id: 'soon', label: 'Coming soon only' },
      { id: 'practice', label: 'Practice now' },
      { id: 'no-problems', label: 'No problems yet' },
      { id: 'flagged', label: 'Has an audit flag' }
    ],

    // Student states: the words and icons shown with each (never color alone)
    states: {
      // icon: the mark on the audit page; svg: the line icon of the friendly look (src/look-icons.js) on the student page
      done: { label: 'Done', icon: '✓', svg: 'check' },
      today: { label: 'Done today', icon: '◕', svg: 'day' },   // (step C2: done on one day; one more solve on a later day)
      refresh: { label: 'Ready for a refresh', icon: '↻', svg: 'refresh' },
      open: { label: 'Open', icon: '○', svg: 'next' },   // (an arrow, "go": never a padlock, which is the locked skill's mark)
      working: { label: 'In progress', icon: '…', svg: 'practice' },
      locked: { label: 'Locked', icon: '🔒︎', svg: 'lock' },
      soon: { label: 'Coming soon', icon: '◌', svg: 'pending' }
    }
  };
}));
