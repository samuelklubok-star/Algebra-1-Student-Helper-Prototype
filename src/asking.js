/*
 * Algebra Step Checker: "What is it asking?" (step-asking; the owner's ask of December 2026: "make the questions and
 * diagnostic ensure that the kid truly knows what the question is asking"). The rules, as a pure module the page and the
 * Node tests read. The words are the `ask-` keys of src/strings.js; every number and switch is the `asking` section of
 * src/steps-config.js. No DOM, no storage, no clock, no network; nothing here is ever sent.
 *
 *   applies(where, P, cfg)       -> true when the asking steps run for this problem here ('checkup' or 'word')
 *   plainCheckup(P, cfg, { story }) -> true when the check-up treats this question as plain: no "In your own words" and
 *     no pick (straight to the answer box, no Find line; the step proof stays). Its engine kind is in `checkupPlain`, it
 *     has no story, and `checkupPlainSteps` is false (the owner's choice of December 19, 2026, to keep the check-up short).
 *   build({ text, story, storyEs, where })
 *                                -> { ok, why, goal, right, choices: [{ id, en, es }], hint: { en, es }, find: { en, es } }
 *     The right choice is what the answer will be, from the engine's reading of the problem (StepCheck.analyzeProblem
 *     of `text`: a story's hidden target, or the check-up question): its kind, verb, letter and solution set. A story
 *     names the quantity: its "Let w be …" sentence (English and Spanish, the same letter), else the unit after "how
 *     many" in its question or the money its question asks for (UNITS). The two other choices are misreadings of the same
 *     problem (another quantity of the story, an equation in place of its solution, x in place of y, a shorter
 *     expression in place of a value ...), in the order of each goal's list (GOALS). Every choice, the hint and the Find
 *     line pass StepCheck.leakCheck in English and in Spanish (a story's with its target as the model); the three are
 *     different in both languages. When the right one is not safe nothing is offered (ok false, why); when fewer than
 *     two misreadings are, the pick is skipped but the Find line stays (ok false, `find` set, why 'choices').
 *     The order of the three comes from the problem's own text (the same on every visit, never always first).
 *   pickInit(built, cfg) / pickStep(state, index) / pickView(state)
 *     A first miss: that choice goes off and one hint sentence shows (no answer); `pick.tries` picks in all, then the
 *     right one is shown with an "Answer" tag and the student goes on. Never a loop. A miss is never help.
 *   ownWordsOk(text, cfg)        -> the box's Next works: at least `ownWords.minChars` characters typed (never graded)
 *   proof(r, { lines }, cfg)     -> 'proven' | 'answer-only' | 'not-done' for a quick check-up answer: `r` is
 *     StepCheck.check of the typed lines; finished work counts only with `proof.minSteps` accepted lines of the
 *     student's own before the answer (src/steps.js ownLines' rule: not empty, not a note, not a copy of the question;
 *     here also not the question with its sides swapped, not the answer line again), unless the question's worked
 *     solution has one line (`lines` <= 1).
 *   teacherSummary(rows)         -> { line, first, picks, rows } for the teacher (English, ids and counts only)
 *   fill(ref, lang)              -> the words of a { key, params } in a language
 * UMD (window.StepCheckAsking), plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), require('./strings.js'), require('./steps.js'), function () { return require('./steps-config.js'); });
  } else {
    root.StepCheckAsking = factory(root.StepCheck, root.StepCheckStrings, root.StepCheckSteps, function () { return root.StepCheckStepsConfig; });
  }
}(typeof self !== 'undefined' ? self : this, function (S, T, ST, getConfig) {
  'use strict';

  function isObj(x) { return x && typeof x === 'object' && !(x instanceof Array); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    if (over) for (k in over) if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = isObj(out[k]) && isObj(over[k]) ? merge(out[k], over[k]) : over[k];
    return out;
  }
  function config(over) { return merge(((getConfig && getConfig()) || {}).asking || {}, over || {}); }
  function has(list, x) { return !!list && list.indexOf(x) >= 0; }

  // ------------------------------------------------------------------ where it runs
  function applies(where, P, cfg) {
    var C = cfg && cfg.where ? cfg : config(cfg);
    if (!C.on || !has(C.where, where)) return false;
    if (!P || !P.ok) return false;
    return !has(C.skipKinds, P.kind);
  }
  // a plain check-up question (a Simplify, an Evaluate, a Factor, one equation or inequality to solve) skips the two
  // steps; a story is never plain, and `checkupPlainSteps: true` or an empty `checkupPlain` brings them back everywhere
  function plainCheckup(P, cfg, opts) {
    var C = cfg && cfg.where ? cfg : config(cfg);
    if (C.checkupPlainSteps || !P || !P.ok || (opts && opts.story)) return false;
    return has(C.checkupPlain, P.kind);
  }
  function ownWordsOk(text, cfg) {
    var C = cfg && cfg.ownWords ? cfg : config(cfg);
    return String(text == null ? '' : text).replace(/\s+/g, ' ').trim().length >= C.ownWords.minChars;
  }

  // ------------------------------------------------------------------ the words
  function fill(ref, lang) {
    var L = lang === 'es' ? 'es' : 'en', table = (T && T[L]) || {}, text = table[ref.key] != null ? table[ref.key] : (T && T.en && T.en[ref.key]);
    if (text == null) return null;
    var p = {}, k, v;
    for (k in ref.params || {}) if (Object.prototype.hasOwnProperty.call(ref.params, k)) {
      v = ref.params[k];
      p[k] = isObj(v) ? v[L] : v;
    }
    return S.fillMessage(text, p);
  }
  function ref(key, params) { return { key: key, params: params || {} }; }

  // ------------------------------------------------------------------ what the story says
  // The quantities a story asks about or tells of, read from its English words (the Spanish story is the same story;
  // the words of each quantity are the `ask-q-` keys). `re` finds it in the story, `ask` in its question.
  var UNITS = [
    { id: 'money', re: /\$\s?\d|\bdollars?\b|\bcents?\b/i, ask: /\bcosts?\b|\bprice\b|\bpay\b|\bpays\b|\bbalance\b|\bfee\b|\bfare\b|\bbill\b|\btip\b|\bdiscount\b|\bprofit\b|\bworth\b|\bspend\b|\bhow much money\b|\bhow many dollars\b/i },
    { id: 'weeks', re: /\bweeks?\b/i }, { id: 'days', re: /\bdays?\b/i }, { id: 'hours', re: /\bhours?\b/i },
    { id: 'minutes', re: /\bminutes?\b/i }, { id: 'seconds', re: /\bseconds?\b/i }, { id: 'months', re: /\bmonths?\b/i },
    { id: 'years', re: /\byears?\b/i }, { id: 'gallons', re: /\bgallons?\b/i }, { id: 'liters', re: /\bliters?\b/i },
    { id: 'miles', re: /\bmiles?\b/i }, { id: 'feet', re: /\bfeet\b|\bfoot\b/i }, { id: 'meters', re: /\bmeters?\b/i },
    { id: 'inches', re: /\binch(?:es)?\b/i }, { id: 'pounds', re: /\bpounds?\b/i }, { id: 'people', re: /\bpeople\b|\bstudents?\b/i },
    { id: 'tickets', re: /\btickets?\b/i }, { id: 'cookies', re: /\bcookies?\b/i }, { id: 'gigabytes', re: /\bgigabytes?\b/i },
    { id: 'bacteria', re: /\bbacteria\b/i }, { id: 'temperature', re: /°\s?[FC]\b|\bdegrees?\b|\btemperature\b/i, ask: /\btemperature\b/i }
  ];
  function unitIn(text, field) {
    for (var i = 0; i < UNITS.length; i++) { var u = UNITS[i], re = field === 'ask' ? (u.ask || null) : u.re; if (re && re.test(text)) return u.id; }
    return null;
  }
  // every quantity the story tells of, in the order it first appears (money first, the most common misreading)
  function unitsOf(text) {
    var out = [], at = [];
    UNITS.forEach(function (u) { var m = u.re.exec(text); if (m) at.push({ id: u.id, i: u.id === 'money' ? -1 : m.index }); });
    at.sort(function (a, b) { return a.i - b.i; }).forEach(function (x) { out.push(x.id); });
    return out;
  }
  // the sentences of a story: a ".", "?" or "!" before a space and a capital letter (so "$4.50" and "3,200" stay whole)
  function sentences(text) {
    var s = String(text || ''), out = [], re = /[.?!](?=\s+[A-Z¿¡])/g, last = 0, m;
    while ((m = re.exec(s))) { out.push(s.slice(last, m.index + 1).trim()); last = m.index + 1; }
    if (s.slice(last).trim()) out.push(s.slice(last).trim());
    return out;
  }
  // the story's question: its last sentence that ends with "?", else its last sentence
  function questionOf(story) {
    var s = sentences(story).filter(function (x) { return /\S/.test(x); });
    for (var i = s.length - 1; i >= 0; i--) if (/\?\s*$/.test(s[i])) return s[i];
    return s.length ? s[s.length - 1] : '';
  }
  // the quantity a question asks for: the unit right after "how many", else the money or temperature it asks about
  function askedUnit(q) {
    var m = /\bhow many ([a-z]+)/i.exec(q);
    if (m) { var u = unitIn(m[1]); if (u) return u; }
    return unitIn(q, 'ask');
  }
  // "Let w be the number of weeks." / "Sea w el número de semanas.": the words for the letter, when both languages say it
  // for the same letter, short, with no math in them and no word the check-up's rules keep away
  var LET_EN = /\bLet ([a-z]) be ([^.;:]+?)\s*(?:[.;:]|$)/, LET_ES = /\b[Ss]ea ([a-z]) ([^.;:]+?)\s*(?:[.;:]|$)/;
  var LET_BAD = /[=<>≤≥]|\b(?:and|y|so|así|test|tests|score|scores|nota|puntaje)\b/i;
  function letOf(story, storyEs, v) {
    var a = LET_EN.exec(story || ''), b = LET_ES.exec(storyEs || '');
    if (!a || !b || a[1] !== v || b[1] !== v) return null;
    var en = a[2].trim(), es = b[2].trim();
    if (LET_BAD.test(en) || LET_BAD.test(es) || en.split(/\s+/).length > 7 || es.split(/\s+/).length > 9) return null;
    return { en: en, es: es, unit: unitIn(en) };
  }

  // ------------------------------------------------------------------ the goals
  // Each goal: the key of its words (params filled from the problem) and its misreadings in order of plausibility. A
  // misreading names a goal of the same table (or a quantity of the story); the first two that are safe are offered.
  var GOALS = {
    value: { hint: 'sign', mis: ['simpler-letter', 'range'] },
    values: { hint: 'sign', mis: ['one-value', 'product'] },
    range: { hint: 'sign', mis: ['exact', 'simpler-letter'] },
    simpler: { hint: 'verb', mis: ['value', 'equation'] },
    expanded: { hint: 'verb', mis: ['value', 'product'] },
    product: { hint: 'verb', mis: ['zeros', 'expanded'] },
    number: { hint: 'verb', mis: ['letter-expr', 'equation'] },
    evaluate: { hint: 'verb', mis: ['value', 'simpler-letter'] },
    point: { hint: 'letters', mis: ['only-a', 'only-b'] },
    formula: { hint: 'verb', mis: ['formula-other', 'formula-number', 'simpler-letter'] },
    rule: { hint: 'verb', mis: ['number', 'one-point'] },
    'exp-rule': { hint: 'verb', mis: ['next-number', 'number'] },
    vertex: { hint: 'verb', mis: ['x-cross', 'y-cross'] },
    'vertex-form': { hint: 'verb', mis: ['vertex-only', 'expanded-eq'] },
    words: { hint: 'verb', mis: ['value', 'equation'] },
    stat: { hint: 'data', mis: [] },
    slope: { hint: 'graph', mis: ['y-cross-line', 'line-eq'] },
    axes: { hint: 'graph', mis: ['slope', 'top-point'] },
    'domain-range': { hint: 'graph', mis: ['axes', 'slope'] },
    'range-graph': { hint: 'graph', mis: ['domain-graph', 'axes'] },
    'domain-graph': { hint: 'graph', mis: ['range-graph', 'axes'] },
    above: { hint: 'graph', mis: ['below', 'axes'] },
    below: { hint: 'graph', mis: ['above', 'axes'] },
    up: { hint: 'graph', mis: ['down', 'axes'] },
    down: { hint: 'graph', mis: ['up', 'axes'] },
    'up-max': { hint: 'graph', mis: ['down-max', 'up-min'] },
    'up-min': { hint: 'graph', mis: ['down-min', 'up-max'] },
    'down-max': { hint: 'graph', mis: ['up-max', 'down-min'] },
    'down-min': { hint: 'graph', mis: ['up-min', 'down-max'] },
    'ineq-write': { hint: 'verb', mis: ['equation-letters', 'one-point'] },
    'eq-write': { hint: 'verb', mis: ['ineq-write', 'one-point'] },
    cross: { hint: 'graph', mis: ['slope-one', 'y-cross-one'] },
    shade: { hint: 'graph', mis: ['grid-point', 'cross'] },
    'line-draw': { hint: 'graph', mis: ['grid-point', 'shaded'] },
    curve: { hint: 'graph', mis: ['number', 'slope-line'] },
    'plot-line': { hint: 'graph', mis: ['shaded-line', 'line-on-grid'] },
    'plot-grid': { hint: 'graph', mis: ['line-on-grid', 'distance'] },
    // a story's own goal: the quantity of its "Let" sentence
    what: { hint: 'story', mis: [] },
    quantity: { hint: 'story', mis: [] }
  };
  // a graph to read: what it asks (StepCheck's graph.asks types, joined) and the goal
  var READS = { slope: 'slope', 'xint+yint': 'axes', 'domain+range': 'domain-range', range: 'range-graph', domain: 'domain-graph', positive: 'above', negative: 'below',
    increasing: 'up', decreasing: 'down', 'increasing+max': 'up-max', 'increasing+min': 'up-min', 'decreasing+max': 'down-max', 'decreasing+min': 'down-min' };
  var MULTIPLIED = /(?:[0-9a-z)²³]\s*\([^()]*[a-z][^()]*\)|\([^()]*[a-z][^()]*\)\s*(?:\(|[²³^]))/i;
  // the statistics a data problem can ask for, and the two misreadings of each (another statistic of the same list)
  var STATS = { median: ['mean', 'mode'], mode: ['median', 'mean'], mean: ['median', 'mode'], range: ['median', 'iqr'], iqr: ['median', 'range'],
    q1: ['median', 'iqr'], five: ['mean', 'range'], s: ['mean', 'range'], sigma: ['mean', 'range'], count: ['median', 'range'], r: ['mean', 'median'] };
  function statOf(asks) {
    var a = (asks || []).join('+');
    if (a === 'min+q1+median+q3+max') return 'five';
    return asks && asks.length === 1 && STATS[asks[0]] ? asks[0] : null;
  }
  // the letter a literal equation has alone on one side ("P = 2w + 2l": P), as written
  function aloneLetter(text, v) {
    var m = /^\s*solve\s+([A-Za-z])\s*=/i.exec(text) || /=\s*([A-Za-z])\s*(?:for\b|$)/i.exec(text);
    return m && m[1].toLowerCase() !== String(v).toLowerCase() ? m[1] : null;
  }
  // the goal of a problem from the engine's reading alone (the check-up's questions, and a story with nothing to add)
  function formGoal(P, text) {
    var v = P.variable, st = P.set || {};
    switch (P.kind) {
      case 'statement':
        if (st.intervals && st.intervals.length) return { id: 'range', p: { v: v } };
        if (st.values && st.values.length >= 2) return { id: 'values', p: { v: v } };
        return { id: 'value', p: { v: v } };
      case 'expr':
        if (P.verb === 'factor') return { id: 'product', p: { v: v } };
        if (P.numeric) return /^\s*evaluate\b/i.test(text) && v ? { id: 'evaluate', p: { v: v } } : { id: 'number', p: {} };
        // a group with a letter in it that is multiplied (3(x + 2), (x + 4)(x + 5), (x − 5)²): the answer is the expression
        // multiplied out, which is often longer, never "shorter"
        return MULTIPLIED.test(text.replace(/^\s*(?:simplify|expand|multiply|combine like terms(?:\s+in)?)\b\s*:?\s*/i, '')) ? { id: 'expanded', p: { v: v } } : { id: 'simpler', p: { v: v } };
      case 'system':
        return P.variables && P.variables.length === 2 ? { id: 'point', p: { a: P.variables[0], b: P.variables[1] } } : null;
      case 'literal': {
        if (P.verb === 'solve') return { id: 'formula', p: { v: v, o: aloneLetter(text, v) } };
        var ls = (P.letters || []).filter(function (x) { return /^[a-z]$/.test(x); });
        if (P.verb !== 'write' || ls.length !== 2) return null;
        return { id: /[<>≤≥]/.test(text) ? 'ineq-write' : 'eq-write', p: { a: ls[0], b: ls[1] } };
      }
      case 'func': {
        if (P.mode === 'write') { var fm = /^\s*([a-z])\s*\(\s*([a-z])\s*\)/i.exec(String(P.answerText || '')); return fm ? { id: 'rule', p: { f: fm[1] + '(' + fm[2] + ')' } } : null; }
        if (P.mode === 'findk') return { id: 'value', p: { v: v } };
        return null;
      }
      case 'expwrite': return v ? { id: 'exp-rule', p: { v: v } } : null;
      case 'vertex-point': return { id: 'vertex', p: {} };
      case 'vertex-form': return { id: 'vertex-form', p: {} };
      case 'words': return v ? { id: 'words', p: { v: v } } : null;
      case 'data': { var s = statOf(P.data && P.data.asks); return s ? { id: 'stat', p: { stat: s } } : null; }
      case 'graph': {
        var G = P.graph || {}, asks = (G.asks || []).map(function (a) { return a.ask && a.ask.type; }).join('+');
        if (G.mode === 'read') return READS[asks] ? { id: READS[asks], p: {} } : null;
        if (G.mode === 'cross') return { id: 'cross', p: {} };
        if (G.mode === 'ineq') return { id: 'shade', p: {} };
        if (G.mode === 'line') return { id: 'line-draw', p: {} };
        if (G.mode === 'curve') return { id: 'curve', p: {} };
        if (G.mode === 'plot') return { id: G.dim === 1 ? 'plot-line' : 'plot-grid', p: {} };
        return null;
      }
      default: return null;
    }
  }
  // a misreading's words, or null when it does not fit this problem
  function misRef(id, g) {
    var p = g.p || {};
    switch (id) {
      case 'only-a': return ref('ask-g-only', { v: p.a });
      case 'only-b': return ref('ask-g-only', { v: p.b });
      case 'formula-other': return p.o ? ref('ask-g-formula', { v: p.o }) : null;
      case 'formula-number': return ref('ask-g-formula-number', { v: p.v });
      case 'value': case 'range': case 'exact': case 'one-value': case 'zeros': case 'simpler-letter':
        return p.v ? ref('ask-g-' + id, { v: p.v }) : null;
      default: return ref('ask-g-' + id, p);
    }
  }
  function goalRef(g) {
    if (g.id === 'stat') return ref('ask-stat-' + g.p.stat);
    if (g.id === 'what') return ref('ask-g-what', { what: g.p.what, v: g.p.v });
    if (g.id === 'quantity') return ref('ask-q-' + g.p.unit);
    return ref('ask-g-' + g.id, g.p);
  }
  // the goal and its misreadings for one problem: { goal, right: ref, mis: [ref], hint }
  function plan(P, input) {
    var text = String(input.text || ''), story = input.story || null, g = formGoal(P, text), mis = [], hint = null, right = null, other = [];
    if (story) {
      var q = questionOf(story), v = P.variable, letter = (P.kind === 'statement' || P.kind === 'expwrite') && v ? letOf(story, input.storyEs, v) : null;
      var asked = letter ? letter.unit : null;
      if (!asked && !letter) asked = askedUnit(q);
      // the other quantities of the story (only when the one asked is known, so the "other" one is never the one asked)
      if (asked) unitsOf(story).forEach(function (u) { if (u !== asked) other.push(ref('ask-q-' + u)); });
      if (letter && P.kind === 'statement') {
        g = { id: 'what', p: { what: { en: letter.en, es: letter.es }, v: v } };
        mis = other.slice(0, 1).concat([ref('ask-g-story-equation'), ref('ask-g-simpler-letter', { v: v })]);
      } else if (g && (g.id === 'number' || g.id === 'evaluate') && asked) {
        var ev = g.id === 'evaluate' ? g.p.v : null;
        g = { id: 'quantity', p: { unit: asked } };
        mis = other.slice(0, 1).concat(ev ? [ref('ask-g-value', { v: ev })] : []).concat([ref('ask-g-letter-expr'), ref('ask-g-story-equation')]);
      } else if (g) {
        var stEq = g.id === 'value' || g.id === 'values' || g.id === 'range' || g.id === 'number' || g.id === 'evaluate';
        mis = (stEq ? [ref('ask-g-story-equation')] : []).concat(misList(g));
      }
      hint = 'story';
    } else if (g) mis = misList(g);
    if (!g) return null;
    right = goalRef(g);
    return { goal: g, right: right, mis: mis, hint: hint || (GOALS[g.id] || {}).hint || 'verb' };
  }
  function misList(g) {
    if (g.id === 'stat') return (STATS[g.p.stat] || []).map(function (s) { return ref('ask-stat-' + s); });
    return ((GOALS[g.id] || {}).mis || []).map(function (id) { return misRef(id, g); }).filter(function (x) { return !!x; });
  }

  // ------------------------------------------------------------------ the three choices, safe in both languages
  function hashOf(text) { var h = 5381, s = String(text || ''); for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; }
  function leaks(words, P, opts) {
    var r = null;
    try { r = S.leakCheck(words, P, opts); } catch (e) { r = { error: true }; }
    return !!r;
  }
  function wordsOf(rf) { var en = fill(rf, 'en'), es = fill(rf, 'es'); return en && es && !/\{[a-z]+\}/i.test(en + es) ? { en: en, es: es } : null; }
  function safe(w, P, opts) { return !!w && !leaks(w.en, P, opts) && !leaks(w.es, P, opts); }
  function build(input, cfg) {
    var C = cfg && cfg.pick ? cfg : config(cfg);
    input = input || {};
    var text = String(input.text || ''), P = null;
    try { P = S.analyzeProblem(text); } catch (e) { P = null; }
    if (!P || !P.ok) return { ok: false, why: 'unread', find: null };
    if (has(C.skipKinds, P.kind)) return { ok: false, why: 'kind', find: null };
    var pl = plan(P, input);
    if (!pl) return { ok: false, why: 'goal', find: null };
    var opts = input.story ? { model: text } : undefined, right = wordsOf(pl.right);
    if (!safe(right, P, opts)) return { ok: false, why: 'leak', goal: pl.goal.id, find: null };
    var find = wordsOf(ref('ask-find', { goal: right }));
    if (!safe(find, P, opts)) find = null;
    var hint = wordsOf(ref('ask-hint-' + pl.hint));
    if (!safe(hint, P, opts)) hint = null;
    var picked = [], seen = { en: [right.en.toLowerCase()], es: [right.es.toLowerCase()] };
    for (var i = 0; i < pl.mis.length && picked.length < 2; i++) {
      var w = wordsOf(pl.mis[i]);
      if (!safe(w, P, opts) || has(seen.en, w.en.toLowerCase()) || has(seen.es, w.es.toLowerCase())) continue;
      seen.en.push(w.en.toLowerCase()); seen.es.push(w.es.toLowerCase());
      picked.push({ id: pl.mis[i].key + (pl.mis[i].params && pl.mis[i].params.v ? ':' + pl.mis[i].params.v : ''), en: w.en, es: w.es });
    }
    var out = { ok: false, goal: pl.goal.id, stat: pl.goal.p && pl.goal.p.stat || null, find: find, hint: hint, right: -1, choices: [], why: null, kind: P.kind };
    if (!hint) { out.why = 'hint'; return out; }
    if (picked.length < 2) { out.why = 'choices'; return out; }
    // the order: from the problem's own text, so the right one moves around but is the same each time this problem shows
    var all = [{ id: 'right', en: right.en, es: right.es }].concat(picked), h = hashOf(text + '|' + (input.story || '')), order = [];
    var perms = [[0, 1, 2], [1, 0, 2], [1, 2, 0], [0, 2, 1], [2, 0, 1], [2, 1, 0]], pm = perms[h % perms.length];
    pm.forEach(function (k) { order.push(all[k]); });
    out.choices = order;
    for (var k = 0; k < order.length; k++) if (order[k].id === 'right') out.right = k;
    out.ok = true;
    return out;
  }

  // ------------------------------------------------------------------ which screen comes when
  // The first screen of a problem, and the one after "In your own words". has: { words, pick } this problem has the step;
  // plain: a plain check-up question (plainCheckup); given: line 1 is done for the student (step Q6); skipped: she
  // pressed Skip, which skips both steps (ownWords.skipBoth)
  function firstStage(has0, cfg) {
    var C = config(cfg);
    if (has0.plain || (has0.given && !C.whenGiven)) return 'work';
    return has0.words ? 'words' : has0.pick ? 'pick' : 'work';
  }
  function nextStage(has0, cfg) { return has0.pick && !(has0.skipped && config(cfg).ownWords.skipBoth) ? 'pick' : 'work'; }

  // ------------------------------------------------------------------ the pick
  function pickInit(built, cfg) {
    var C = cfg && cfg.pick ? cfg : config(cfg);
    return { right: built.right, n: built.choices.length, tries: C.pick.tries, picks: 0, off: [], done: false, firstTry: null, shown: false, hint: false, last: null };
  }
  function pickStep(st, i) {
    var nx = JSON.parse(JSON.stringify(st));
    if (nx.done || typeof i !== 'number' || i < 0 || i >= nx.n || has(nx.off, i)) return nx;
    nx.picks++; nx.last = i;
    if (i === nx.right) { nx.done = true; nx.firstTry = nx.picks === 1; nx.hint = false; return nx; }
    nx.off.push(i);
    if (nx.picks >= nx.tries) { nx.done = true; nx.firstTry = false; nx.shown = true; nx.hint = false; return nx; }
    nx.hint = true;
    return nx;
  }
  // what the page draws: each choice on or off, the right one marked once it is settled, the hint, the outcome
  function pickView(st) {
    var out = { choices: [], hint: !!st.hint, done: !!st.done, outcome: !st.done ? null : st.firstTry ? 'first' : st.shown ? 'shown' : 'second' };
    for (var i = 0; i < st.n; i++) out.choices.push({ off: has(st.off, i) || (st.done && i !== st.right), right: st.done && i === st.right, answerTag: st.shown && i === st.right });
    return out;
  }

  // ------------------------------------------------------------------ the check-up's proof
  function squash(x) { return String(x == null ? '' : x).replace(/\s+/g, '').toLowerCase(); }
  function proof(r, opts, cfg) {
    var C = cfg && cfg.proof ? cfg : config(cfg);
    if (!r || !r.ok || r.state !== 'complete') return 'not-done';
    if (!C.on || !C.proof || !C.proof.on) return 'proven';
    var lines = opts && typeof opts.lines === 'number' ? opts.lines : null;
    if (lines !== null && lines <= 1) return 'proven';
    var own = ST && ST.ownLines ? ST.ownLines(r) : null;
    var list = r.lines || [], last = -1, i, L, pn = r.problem && r.problem.normalized, swap = null;
    if (pn) { var m = /^([^=<>≤≥]+)=([^=<>≤≥]+)$/.exec(pn); swap = m ? squash(m[2] + '=' + m[1]) : null; }
    for (i = list.length - 1; i >= 0; i--) if (list[i] && list[i].status !== 'empty' && String(list[i].raw == null ? '' : list[i].raw).trim()) { last = i; break; }
    if (last < 0 || (own && own.work < 2)) return 'answer-only';
    var answer = squash(list[last].normalized), steps = 0;
    for (i = 0; i < last; i++) {
      L = list[i];
      if (!L || (L.status !== 'ok' && L.status !== 'side') || !String(L.raw == null ? '' : L.raw).trim()) continue;
      var nm = squash(L.normalized);
      if ((pn && nm === squash(pn)) || (swap && nm === swap) || nm === answer) continue;
      var mv = null;
      try { mv = ST && ST.moveTaken ? ST.moveTaken(r.problem, null, L.raw, {}) : null; } catch (e) { mv = null; }
      if (mv && !mv.sure && mv.reason === 'unchanged') continue;
      steps++;
    }
    return steps >= C.proof.minSteps ? 'proven' : 'answer-only';
  }

  // ------------------------------------------------------------------ the teacher's words (English, ids and counts)
  // rows: { where: 'word' | 'checkup', skill, goal, words: 'typed' | 'skipped' | 'off', pick: 'first' | 'second' |
  // 'shown' | 'none' | 'plain' | 'skipped' | 'given', proof: 'step' | 'asked' | 'answer-only' | 'single' | null }.
  // 'plain': a plain check-up question (plainCheckup), where the pick is not asked; 'skipped': Skip skipped both steps;
  // 'given': line 1 was done by the app (step Q6). The clause counts only the questions that had the pick
  var PICK_WORDS = { first: 'right first time', second: 'right on the second try', shown: 'shown after two tries', none: 'no pick (no three safe choices)',
    plain: 'not asked (a plain question)', skipped: 'skipped', given: 'not asked (line 1 was done by the app)' };
  var NO_PICK = { none: 1, plain: 1, skipped: 1, given: 1 };
  var WORDS_WORDS = { typed: 'typed', skipped: 'skipped', off: 'not asked' };
  var PROOF_WORDS = { step: 'showed a step', asked: 'showed a step when asked', 'answer-only': 'answer only twice (counted as a miss)', single: 'one-line question (answer only is fine)' };
  function teacherSummary(rows) {
    rows = (rows || []).filter(function (r) { return !!r; });
    var picks = rows.filter(function (r) { return r.pick && !NO_PICK[r.pick]; }), first = picks.filter(function (r) { return r.pick === 'first'; }).length;
    return { picks: picks.length, first: first, line: picks.length ? 'Read the question: ' + first + ' of ' + picks.length + ' right first time.' : '',
      rows: rows.map(function (r) {
        return { where: r.where === 'checkup' ? 'check-up' : 'word problem', skill: r.skill || null, goal: r.goal || null,
          words: WORDS_WORDS[r.words] || 'not asked', pick: PICK_WORDS[r.pick] || PICK_WORDS.none, proof: r.proof ? PROOF_WORDS[r.proof] || null : null };
      }) };
  }

  return { applies: applies, plainCheckup: plainCheckup, build: build, plan: plan, questionOf: questionOf, letOf: letOf, askedUnit: askedUnit, unitsOf: unitsOf,
    firstStage: firstStage, nextStage: nextStage,
    pickInit: pickInit, pickStep: pickStep, pickView: pickView, ownWordsOk: ownWordsOk, proof: proof, teacherSummary: teacherSummary,
    fill: fill, config: config, UNITS: UNITS.map(function (u) { return u.id; }), GOALS: Object.keys(GOALS), STATS: Object.keys(STATS) };
}));
