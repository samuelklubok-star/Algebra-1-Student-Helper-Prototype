/*
 * Algebra Step Checker: the rules of "Find the mistake" (six improvements, Part 1, item 3).
 * A bank problem's planted sample is shown as "a student's work". The student (1) taps the line with the first slip,
 * (2) chooses what happened from three labels, (3) says in their own words what the line should have done, (4) writes
 * the corrected line, and (5) gets one fresh problem with the same move, so the last thing on screen is correct work.
 * The math engine decides everything: which line is the first slip, whether a typed fix follows the lines before it.
 *
 *   item(problem, opts) -> { ok: true, id, skill, skills, pool, word, text, lines (the sample as written), slip (0-based),
 *       mistake, tags, distractors: [ids] (every fair other choice, the main skill's first), fromUnder (true when the
 *       skills directly under the main skill had to help), corrected (the line the slip line should have been: NEVER
 *       shown before the fix step is over), move (a data/moves.json id or null: it finds the fresh problem), moveName
 *       (the move named on the side-by-side: find.moveNames[id] where it is listed, else move) } or { ok: false, reason }.
 *     An item qualifies only when ALL of these hold (the reason names the first that does not):
 *       'no-sample'     the problem has a sample and a solution;
 *       'short'         the sample has at least find.minLines lines;
 *       'not-named'     the engine names the planted mistake (pool: named === mistake, and the engine says so again);
 *       'unnamed'       the mistake is not 'other' or 'arithmetic';
 *       'unreadable'    the engine reads the problem and every line up to the slip;
 *       'not-flagged'   the engine flags a line;  'plant': the first flagged line is the planted line (pool);
 *       'earlier-line'  every line before the slip checks out (ok, or a true side calculation: so "Line 1 checks out."
 *                       is true);
 *       'guessable'     the problem is not one a guess could fix (find.skipKinds);
 *       'no-skill'      the main skill is on the map;
 *       'loose-label'   the item is not on find.loose (the hand-checked list of lines the label fits only loosely: a
 *                       mistake with a tag, a main skill or one problem id);
 *       'no-fix'        the problem's own solution gives a corrected line that the engine accepts after the lines before
 *                       the slip (the planted line is not accepted), and that changes something;
 *       'shows-answer'  no line shown from the slip on is the corrected line or a later line of the solution;
 *       'line-number'   no line number on the sheet reads as the answer to the leak guard;
 *       'label-leak'    the mistake's label and its hint question pass the leak guard (opts.es: Spanish too);
 *       'few-choices'   the main skill's commonMistakes (failing that, with those of the skills directly under it) give
 *                       two OTHER catalog mistakes that are fair: not in find.notChoices, not mapped by tagToMistake from
 *                       the flagged line's tags, not on a find.confusable list for the planted mistake, the label
 *                       leak-free.
 *     opts: { config (overrides the `find` section), skills (the skill map), es (strings.js es.mistakes, so the Spanish
 *     labels and hints go through the leak guard too) }.
 *     A built item is kept (by problem id) and handed out again: treat it as read-only (init() takes its own copy).
 *   catalog(opts) -> { items, bySkill: { skill: [items] }, counts: [{ skill, items }] (map order), total, skills,
 *       dropped: { reason: n } } over opts.problems (default: the whole bank). About 2 seconds: for tests and reports.
 *   candidates(skill, opts) -> the problems of a main skill that may qualify (cheap, no engine);  forSkill(skill, opts)
 *   -> its items;  has(skill, opts) -> true when it has one (stops at the first);  pick(skill, seed, opts) -> one item
 *   in a seeded order, skipping opts.exclude ({ id: true }), or null.
 *   choices(item, seed, opts) -> the three mistake ids to show, in a seeded order (the planted one and two distractors).
 *   checkFix(item, text) -> { ok, reason: null | 'empty' | 'unreadable' | 'side' | 'same' | 'not-yet', message } : the
 *     typed line after the sample's lines before the slip, by StepCheck.check; ok only when the engine says ok and the
 *     line does not just say an earlier line or the problem again, as written or with its sides swapped ('same', with
 *     `as`: that line's number, 0 for the problem).
 *   fresh(item, opts) -> { id, sameMove: true } : a bank problem of the same main skill whose worked solution uses the
 *     item's move (never the same problem, never one in opts.exclude), in a seeded order, or null when there is none.
 *   offered(status, solvesThisVisit, opts) -> true only for a skill that is working or done (or ready for a refresh), or
 *     that has at least one solve this visit (find.offer); opts.given: a teacher's link names the skill, or the teacher view
 *     is on (step Q13): offered whatever its status, a locked one too.
 *   order(ids, { given, recent, statusOf, freshOf }) -> the same ids, the good ones first: the ones a teacher's link names, the
 *     ones practiced this visit (the latest first), the ones being worked on, ready for a refresh, done (the freshest
 *     first), then the rest in the order they came in.
 *
 * The flow is a pure state machine (the record given is never changed):
 *   init(item, { seed, fresh, exclude, config, again }) -> state (again: the page showed this item earlier in the visit;
 *   finding its line then earns no "Spotted it" and no XP, and its row is left out of the teacher's counts)
 *   step(state, event) -> { state, effects }
 *   view(state) -> plain data for the page       record(state) -> one row for the teacher view (ids and counts only)
 *   teacherSummary(rows) -> the tutor view's rows and one English line;  spottedBySkill(rows) -> { skill: n }
 * Events: { type: 'tap', line } (0-based) | { type: 'pick', id } | { type: 'say', words: n } (the page counts the words;
 * the words themselves never reach this module) | { type: 'skip' } ("Skip this step": past the own-words step with none
 * said, step Q13) | { type: 'hint' } | { type: 'fix', text } | { type: 'show' } ("Show me how") | { type: 'next' } |
 * { type: 'stop' }. An event that does not fit the phase changes nothing.
 * Phases: 'spot' -> 'label' -> 'say' -> 'fix' -> 'after' -> 'done'.
 * Effects: { type: 'say', key, params } (a find- key of src/strings.js) | { type: 'spotted', xp: true } (only when the
 * first tap is the slip line, on an item not seen before this visit) | { type: 'marked', line } | { type: 'label', right, shown } | { type: 'hint', mistake,
 * field: 'question', n, p } (p: the line before, 0 for the problem) | { type: 'unreadable', message } (the engine's own
 * message key for a line it cannot read; not a try) | { type: 'fixed', line } | { type: 'side-by-side' } |
 * { type: 'feedback', mistake } (the page may now show the mistake's picture card) | { type: 'open', problem, sameMove }
 * | { type: 'none-left' }.
 * Tries: only a line the engine reads and does not accept is a try at the fix; an empty box, side work, an earlier line
 * or the problem said again and unreadable text are not. A line tapped twice counts once. Every number is the `find` section of
 * src/steps-config.js (opts.config overrides it).
 * The state keeps ids, counts and true / false only: never the student's words, never a typed line.
 * UMD (window.StepCheckFind). Plain ES5. No DOM, storage, clock or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), require('./problems.js'), require('./steps.js'),
      function () { return require('./steps-config.js'); }, function () { return require('../data/skills.json'); });
  } else {
    root.StepCheckFind = factory(root.StepCheck, root.StepCheckData, root.StepCheckSteps,
      function () { return root.StepCheckStepsConfig; }, function () { return root.StepCheckSkillMap; });
  }
}(typeof self !== 'undefined' ? self : this, function (S, D, ST, getConfig, getSkills) {
  'use strict';

  // the two catalog entries that name no slip: an item planted with one is never offered (the spec's rule)
  var UNNAMED = ['other', 'arithmetic'];
  var PHASES = ['spot', 'label', 'say', 'fix', 'after', 'done'];

  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(x) { return x && typeof x === 'object' && !(x instanceof Array); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (own(base, k)) out[k] = base[k];
    for (k in over || {}) if (own(over, k)) out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    return out;
  }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function has(list, x) { return (list || []).indexOf(x) >= 0; }
  function hash(s) { var h = 7; s = String(s == null ? '' : s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
  function rng(seed) { var x = hash(seed); return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
  function shuffled(list, seed) {
    var out = list.slice(), r = rng(seed), i, j, t;
    for (i = out.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  // a line with its spaces and "*" dropped, as the engine writes it: two lines that read the same compare equal
  function squash(text) {
    var n;
    try { n = S.normalize(String(text == null ? '' : text)); } catch (e) { n = String(text == null ? '' : text); }
    return n.replace(/\s+/g, '').replace(/\*/g, '').toLowerCase();
  }

  function config(opts) { var c = typeof getConfig === 'function' ? getConfig() : null; return merge((c && c.find) || {}, (opts && opts.config) || {}); }
  function skillIndex(opts) {
    var list = (opts && opts.skills) || (typeof getSkills === 'function' ? getSkills() : null) || [], by = {}, i;
    if (!(list instanceof Array)) return list;
    for (i = 0; i < list.length; i++) by[list[i].id] = list[i];
    return by;
  }
  // find.confusable as a lookup: bars[planted][other] is true when `other` may not be a choice next to `planted`.
  // `both` rows count both ways (the first id with every other id of the row), `oneWay` rows only with the first id planted.
  function confusableIndex(R) {
    var by = {}, C = R.confusable || {}, both = C.both || [], one = C.oneWay || [], i, j;
    function add(a, b) { if (a !== b) (by[a] = by[a] || {})[b] = true; }
    for (i = 0; i < both.length; i++) for (j = 1; j < both[i].length; j++) { add(both[i][0], both[i][j]); add(both[i][j], both[i][0]); }
    for (i = 0; i < one.length; i++) for (j = 1; j < one[i].length; j++) add(one[i][0], one[i][j]);
    return by;
  }
  // may `other` NOT be offered as a choice when `planted` is the planted mistake?
  function confusable(planted, other, opts) { var by = confusableIndex(config(opts)); return !!(by[planted] && by[planted][other]); }

  function textOf(p) { return p.story ? p.target : p.text; }
  function checkOpts(word) { return word ? { word: true } : undefined; }
  function leakOpts(item) { return item.word ? { model: item.text } : undefined; }
  function isCatalog(id) { return typeof id === 'string' && D.mistakeById(id).id === id; }

  // may this problem qualify? (no engine: the page uses it to list a skill's problems before it builds one)
  function candidate(p, R) {
    if (!p || !(p.sample instanceof Array) || !(p.solution instanceof Array) || !p.solution.length || !textOf(p)) return 'no-sample';
    if (p.sample.length < (R.minLines || 0)) return 'short';
    if (p.pool || own(p, 'named')) {
      if (p.named !== p.mistake) return 'not-named';
      if (has(UNNAMED, p.mistake)) return 'unnamed';
    }
    return null;
  }

  // the labels a student reads for a mistake (the catalog label, and its hint question), English and, when the page
  // gives the Spanish table (strings.js es.mistakes: id -> [label, question, nudge]), Spanish
  function labelsOf(id, es) { var m = D.mistakeById(id), out = [m.label], e = es && es[id]; if (e && e[0]) out.push(e[0]); return out; }
  function questionsOf(id, es) { var m = D.mistakeById(id), out = [m.question], e = es && es[id]; if (e && e[1]) out.push(e[1]); return out; }
  function leaks(texts, P, lo) {
    for (var i = 0; i < texts.length; i++) { if (texts[i] && S.leakCheck(String(texts[i]), P, lo)) return true; }
    return false;
  }

  // the move of the step from `prev` to the corrected line: read from the two lines when the checker is sure, else the
  // move the line before calls for ("What's next?"), else null
  function moveOf(P, prev, line, word, before) {
    var r = null, pl = null;
    try { r = ST.moveTaken(P, prev, line, { word: word }); } catch (e) { r = null; }
    if (r && r.sure && r.moves.length) return r.moves[0];
    try { pl = ST.plan(P, prev, { word: word, lines: before }); } catch (e2) { pl = null; }
    return pl && pl.ok && pl.move ? pl.move : null;
  }
  // every move a worked solution uses (read from each pair of lines, and planned from each line before)
  var MOVES_OF = {};
  function movesOf(p) {
    var key = p && p.id ? p.id + '|' + textOf(p) + '|' + (p.solution || []).join('|') : null;
    if (key === null) return movesRead(p);
    if (!own(MOVES_OF, key)) MOVES_OF[key] = movesRead(p);
    return MOVES_OF[key].slice();
  }
  function movesRead(p) {
    var P = null, out = [], word = !!p.story, i, r, pl;
    try { P = S.analyzeProblem(textOf(p)); } catch (e) { P = null; }
    if (!P || !P.ok) return out;
    function add(m) { if (m && out.indexOf(m) < 0) out.push(m); }
    for (i = 0; i < p.solution.length; i++) {
      r = null; pl = null;
      try { r = ST.moveTaken(P, i ? p.solution[i - 1] : null, p.solution[i], { word: word }); } catch (e1) { r = null; }
      if (r && r.sure) r.moves.forEach(add);
      try { pl = ST.plan(P, i ? p.solution[i - 1] : null, { word: word, lines: p.solution.slice(0, i) }); } catch (e2) { pl = null; }
      if (pl && pl.ok) add(pl.move);
    }
    return out;
  }

  // ------------------------------------------------------------------ which problems qualify
  function no(reason) { return { ok: false, reason: reason }; }
  function build(p, opts) {
    var R = config(opts), why = candidate(p, R);
    if (why) return no(why);
    var text = textOf(p), word = !!p.story, r = null, i;
    try { r = S.check(text, p.sample, checkOpts(word)); } catch (e) { r = null; }
    if (!r || !r.ok) return no('unreadable');
    if (r.firstWrong < 0) return no('not-flagged');
    var slip = r.firstWrong, P = r.problem;
    if (own(p, 'plant') && p.plant !== slip) return no('plant');
    if (r.firstUnreadable >= 0 && r.firstUnreadable < slip) return no('unreadable');
    // a true side calculation ("f(3) = 11") checks out too
    for (i = 0; i < slip; i++) if (r.lines[i].status !== 'ok' && r.lines[i].status !== 'side') return no('earlier-line');
    var mistake = D.pickMistake(r);
    if (!mistake || !isCatalog(mistake)) return no('not-named');
    if (own(p, 'mistake') && p.mistake !== mistake) return no('not-named');
    if (has(UNNAMED, mistake)) return no('unnamed');
    if (has(R.skipKinds, P.guessAs || P.kind)) return no('guessable');
    var by = skillIndex(opts), skill = (p.skills || [])[0], sk = by[skill];
    if (!sk) return no('no-skill');
    var tags = (r.lines[slip].diag && r.lines[slip].diag.tags) || [], loose = R.loose || [];
    for (i = 0; i < loose.length; i++) {
      if (loose[i].mistake === mistake && (!loose[i].tag || has(tags, loose[i].tag)) && (!loose[i].skill || loose[i].skill === skill) &&
        (!loose[i].id || loose[i].id === p.id)) return no('loose-label');
    }

    // the corrected line: the solution's own line at the slip (then a later one), accepted by the engine after the
    // sample's lines before the slip, and not a copy of the line before it
    var before = p.sample.slice(0, slip), prev = slip ? p.sample[slip - 1] : null, corrected = null, j, fx;
    var draft = { text: text, word: word, lines: p.sample, slip: slip };
    for (j = slip; j < p.solution.length && corrected === null; j++) {
      fx = checkFix(draft, p.solution[j]);
      if (fx.ok && squash(p.solution[j]) !== squash(p.sample[slip])) corrected = p.solution[j];
    }
    if (corrected === null) return no('no-fix');
    if (checkFix(draft, p.sample[slip]).ok) return no('no-fix');   // the planted line must not pass as its own fix

    // nothing on the sheet shows the fix: no line from the slip on is the corrected line or a later solution line
    var later = {};
    for (j = slip; j < p.solution.length; j++) later[squash(p.solution[j])] = true;
    later[squash(corrected)] = true;
    for (j = slip; j < p.sample.length; j++) if (later[squash(p.sample[j])]) return no('shows-answer');
    // the sheet numbers its lines, and every message names a line by its number
    var item = { ok: true, id: p.id, skill: skill, skills: (p.skills || []).slice(), pool: !!p.pool, word: word, text: text };
    var lo = leakOpts(item);
    for (j = 1; j <= p.sample.length; j++) if (S.leakCheck(String(j), P, lo)) return no('line-number');
    var es = opts && opts.es;
    if (leaks(labelsOf(mistake, es).concat(questionsOf(mistake, es)), P, lo)) return no('label-leak');

    // the other choices: the main skill's common mistakes, then (only when they give fewer than two) those of the
    // skills directly under it
    var mapped = {}, mixed = confusableIndex(R)[mistake] || {};
    for (j = 0; j < tags.length; j++) if (D.tagToMistake[tags[j]]) mapped[D.tagToMistake[tags[j]]] = true;
    var good = [];
    function fair(id) {
      return id !== mistake && !has(UNNAMED, id) && !has(R.notChoices, id) && isCatalog(id) && !mapped[id] && !mixed[id] &&
        good.indexOf(id) < 0 && !leaks(labelsOf(id, es), P, lo);
    }
    (sk.commonMistakes || []).forEach(function (id) { if (fair(id)) good.push(id); });
    var need = Math.max(1, R.choices - 1), fromUnder = false;
    if (good.length < need) {
      (sk.prerequisites || []).forEach(function (q) {
        ((by[q] && by[q].commonMistakes) || []).forEach(function (id) { if (fair(id)) { good.push(id); fromUnder = true; } });
      });
    }
    if (good.length < need) return no('few-choices');

    item.lines = p.sample.slice();
    item.slip = slip;
    item.mistake = mistake;
    item.tags = tags.slice();
    item.distractors = good;
    item.fromUnder = fromUnder;
    item.corrected = corrected;
    item.move = moveOf(P, prev, corrected, word, before);
    // the move's name on the side-by-side: the hand-checked find.moveNames entry where the planner's reading of the
    // line does not fit the step (item.move still finds the fresh problem)
    item.moveName = own(R.moveNames || {}, p.id) ? R.moveNames[p.id] : item.move;
    return item;
  }
  // built items are kept by problem id while the default bank, map and config are used (the bank never changes on a page)
  var CACHE = {};
  function item(p, opts) {
    var plain = !opts || (!opts.config && !opts.skills && !opts.problems);
    if (!plain || !p || !p.id) return build(p, opts);
    var key = p.id + (opts && opts.es ? '|es' : '');
    if (!own(CACHE, key)) CACHE[key] = build(p, opts);
    return CACHE[key];
  }

  function problemsOf(opts) { return (opts && opts.problems) || (D && D.problems) || []; }
  function candidates(skill, opts) {
    var R = config(opts);
    return problemsOf(opts).filter(function (p) { return (p.skills || [])[0] === skill && !candidate(p, R); });
  }
  function forSkill(skill, opts) {
    return candidates(skill, opts).map(function (p) { return item(p, opts); }).filter(function (it) { return it.ok; });
  }
  function hasItem(skill, opts) {
    var list = candidates(skill, opts);
    for (var i = 0; i < list.length; i++) if (item(list[i], opts).ok) return true;
    return false;
  }
  function pick(skill, seed, opts) {
    var ex = (opts && opts.exclude) || {}, list = shuffled(candidates(skill, opts), 'pick|' + skill + '|' + seed), i, it;
    for (i = 0; i < list.length; i++) {
      if (ex[list[i].id]) continue;
      it = item(list[i], opts);
      if (it.ok) return it;
    }
    return null;
  }
  function catalog(opts) {
    var by = skillIndex(opts), out = { items: [], bySkill: {}, counts: [], total: 0, skills: 0, dropped: {} };
    problemsOf(opts).forEach(function (p) {
      var it = item(p, opts);
      if (!it.ok) { out.dropped[it.reason] = (out.dropped[it.reason] || 0) + 1; return; }
      out.items.push(it);
      (out.bySkill[it.skill] = out.bySkill[it.skill] || []).push(it);
    });
    var order = Object.keys(by);
    Object.keys(out.bySkill).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); }).forEach(function (id) {
      out.counts.push({ skill: id, items: out.bySkill[id].length });
    });
    out.total = out.items.length;
    out.skills = out.counts.length;
    return out;
  }

  // the three choices: the planted mistake and two of the fair others (the main skill's own first), in a seeded order
  function choices(it, seed, opts) {
    var R = config(opts), n = Math.max(1, R.choices - 1);
    var two = shuffled(it.distractors, 'others|' + it.id + '|' + seed).slice(0, n);
    return shuffled([it.mistake].concat(two), 'order|' + it.id + '|' + seed);
  }

  // ------------------------------------------------------------------ the fix: the engine checks the typed line
  // an equation with its two sides swapped ("28 = 6x − 2" for "6x − 2 = 28"), or null when the line is not one equation.
  // An inequality turned round ("x ≤ 3" for "3 ≥ x") is a step of its own, and some items' corrected line: never here.
  function swapped(line) {
    var m = /^([^=<>≤≥]+)=([^=<>≤≥]+)$/.exec(String(line));
    return m ? m[2] + ' = ' + m[1] : null;
  }
  // Does the typed line only say an earlier line of the sheet or the problem again, as written or with its sides
  // swapped? The number of that line (the nearest), 0 for the problem, or null. A story's equation is not on the
  // sheet until a line writes it, so a story's problem is only asked through the planner ("unchanged").
  function saidAgain(it, P, line) {
    var flipText = swapped(line), me = squash(line), flip = flipText === null ? null : squash(flipText), k, mv, given = [], rows;
    function hit(text) { var e = squash(text); return !!e && (e === me || e === flip); }
    for (k = it.slip - 1; k >= 0; k--) if (hit(it.lines[k])) return k + 1;
    if (P && !it.word) {
      if (typeof P.body === 'string') {
        given.push(P.body);
        rows = P.body.split(/\s+and\s+/i);   // a system: either equation alone, or the two in the other order
        if (rows.length > 1) given = given.concat(rows, [rows.slice().reverse().join(' and ')]);
      }
      if (P.graph && P.graph.given) given = given.concat(P.graph.given);   // "Graph y ≤ 3x + 3.": the inequality itself
      for (k = 0; k < given.length; k++) if (hit(given[k])) return 0;
    }
    var tries = flipText === null ? [line] : [line, flipText];
    for (k = 0; k < tries.length; k++) {
      mv = null;
      try { mv = ST.moveTaken(P, null, tries[k], { word: it.word }); } catch (e2) { mv = null; }
      if (mv && !mv.sure && mv.reason === 'unchanged') return 0;
    }
    return null;
  }
  function checkFix(it, text) {
    var line = String(text == null ? '' : text);
    if (!line.trim()) return { ok: false, reason: 'empty', message: null };
    var r = null;
    try { r = S.check(it.text, it.lines.slice(0, it.slip).concat([line]), checkOpts(it.word)); } catch (e) { r = null; }
    var L = r && r.ok ? r.lines[it.slip] : null;
    if (!L || L.status === 'unreadable' || L.status === 'unchecked') {
      return { ok: false, reason: 'unreadable', message: r && r.messageKey ? { key: r.messageKey, params: r.messageParams || null } : null };
    }
    if (L.status === 'empty') return { ok: false, reason: 'empty', message: null };
    if (L.status === 'side') return { ok: false, reason: 'side', message: null };
    if (L.status !== 'ok') return { ok: false, reason: 'not-yet', message: null };
    // a line that only says an earlier line or the problem again (as written, or with its sides swapped) is not a fix;
    // `as` names what it repeats: an earlier line by its number, 0 for the problem
    var as = saidAgain(it, r.problem, line);
    if (as !== null) return { ok: false, reason: 'same', as: as, message: null };
    return { ok: true, reason: null, message: null };
  }

  // ------------------------------------------------------------------ the fresh problem with the same move
  function fresh(it, opts) {
    opts = opts || {};
    if (!it || !it.ok || !it.move) return null;
    var ex = opts.exclude || {}, mine = squash(it.text);
    var list = shuffled(problemsOf(opts).filter(function (p) {
      return (p.skills || [])[0] === it.skill && p.id !== it.id && !ex[p.id] && (p.solution || []).length > 0 && textOf(p) && squash(textOf(p)) !== mine;
    }), 'fresh|' + it.id + '|' + (opts.seed == null ? '' : opts.seed));
    for (var i = 0; i < list.length; i++) {
      if (has(movesOf(list[i]), it.move)) return { id: list[i].id, sameMove: true };
    }
    return null;
  }

  function offered(status, solves, opts) {
    if (opts && opts.given) return true;
    var O = config(opts).offer || {};
    return has(O.statuses, status) || (typeof O.solves === 'number' && (solves || 0) >= O.solves);
  }

  function order(ids, o) {
    o = o || {};
    var given = o.given || [], recent = o.recent || [], place = { working: 2, refresh: 3, today: 4, done: 4 };
    var rows = ids.map(function (id, i) {
      var st = o.statusOf ? o.statusOf(id) : '', at = has(given, id) ? 0 : has(recent, id) ? 1 : place[st] || 5;
      return { id: id, i: i, at: at, in_: at === 0 ? given.indexOf(id) : at === 1 ? recent.indexOf(id) : 0, on: at === 4 && o.freshOf ? String(o.freshOf(id) || '') : '' };
    });
    // (done on the same day: the skill further along the map first)
    rows.sort(function (a, b) { return a.at - b.at || a.in_ - b.in_ || (a.on < b.on ? 1 : a.on > b.on ? -1 : 0) || (a.at === 4 ? b.i - a.i : a.i - b.i); });
    return rows.map(function (r) { return r.id; });
  }

  // ------------------------------------------------------------------ the flow
  function init(it, opts) {
    opts = opts || {};
    if (!it || !it.ok) return null;
    var R = config(opts), seed = opts.seed == null ? 0 : opts.seed;
    return {
      item: copy(it), seed: seed, phase: 'spot',
      limits: { taps: R.tapsBeforeMark, picks: R.pickTries, fixes: R.fixTries, words: R.sayMinWords || 0 },
      // again: the page showed this item earlier in the visit (its slip line was tapped for or marked), so finding the
      // line now is not spotting it
      again: !!opts.again, taps: [], others: 0, spotted: false, marked: false,
      choices: choices(it, seed, opts), picks: [], labelRight: false, labelFirst: false, labelShown: false,
      said: false, words: 0, skipped: false,
      hint: false, fixTries: 0, fixed: false, shown: false,
      // the page may hand over the fresh problem it chose (null: none); left out, it is worked out here
      fresh: opts.fresh !== undefined ? (opts.fresh ? copy(opts.fresh) : null) : fresh(it, { seed: seed, exclude: opts.exclude, problems: opts.problems }),
      opened: false, stopped: false, last: null
    };
  }
  function say(key, params) { return { type: 'say', key: key, params: params || {} }; }
  function step(state, ev) {
    var same = { state: state, effects: [] };
    if (!state || !ev || !ev.type || state.phase === 'done') return same;
    var s = copy(state), it = s.item, n = it.slip + 1, fx = [], k;
    function out() { for (var i = fx.length - 1; i >= 0; i--) if (fx[i].type === 'say') { s.last = { key: fx[i].key, params: fx[i].params }; break; } return { state: s, effects: fx }; }
    function toAfter() { s.phase = 'after'; fx.push({ type: 'feedback', mistake: it.mistake }); }

    if (ev.type === 'stop') { s.phase = 'done'; s.stopped = true; return out(); }

    if (ev.type === 'tap') {
      k = ev.line;
      if (s.phase !== 'spot' || typeof k !== 'number' || k % 1 !== 0 || k < 0 || k >= it.lines.length) return same;
      if (s.taps.indexOf(k) >= 0) return same;   // a line already tapped is not counted twice
      s.taps.push(k);
      if (k === it.slip) {
        s.spotted = s.taps.length === 1 && !s.again;   // "Spotted it" and the XP only when the first tap is the slip line, and never on an item seen before this visit
        s.phase = 'label';
        if (s.spotted) fx.push({ type: 'spotted', xp: true });
        fx.push(say(s.spotted ? 'find-spot-yes' : 'find-spot-found', { n: n }));
        return out();
      }
      s.others++;
      if (s.others >= s.limits.taps) {
        s.marked = true;
        s.phase = 'label';
        fx.push({ type: 'marked', line: it.slip });
        fx.push(say('find-spot-marked', { n: n }));
        return out();
      }
      fx.push(say(k < it.slip ? 'find-spot-before' : 'find-spot-after', { n: k + 1 }));
      return out();
    }

    if (ev.type === 'pick') {
      if (s.phase !== 'label' || !has(s.choices, ev.id) || has(s.picks, ev.id)) return same;
      s.picks.push(ev.id);
      if (ev.id === it.mistake) {
        s.labelRight = true;
        s.labelFirst = s.picks.length === 1;
        s.phase = 'say';
        fx.push({ type: 'label', right: true, shown: false });
        fx.push(say('find-pick-yes', { n: n }));
        return out();
      }
      if (s.picks.length >= s.limits.picks) {
        s.labelShown = true;
        s.phase = 'say';
        fx.push({ type: 'label', right: false, shown: true });
        fx.push(say('find-pick-shown', { n: n }));
        return out();
      }
      fx.push(say('find-pick-again', { n: n }));
      return out();
    }

    if (ev.type === 'say') {
      if (s.phase !== 'say') return same;
      var words = typeof ev.words === 'number' && ev.words > 0 ? Math.floor(ev.words) : 0;
      // like a meaning question: a few words first (find.sayMinWords; 0 lets an empty box go on)
      if (words < s.limits.words) { fx.push(say('find-say-more', { n: n })); return out(); }
      s.words = words;
      s.said = s.words > 0;
      s.phase = 'fix';
      fx.push(say(s.said ? 'find-say-kept' : 'find-fix-start', { n: n }));
      return out();
    }

    // "Skip this step" (step Q13): the words are never graded or sent, so a student who has none goes on. Nothing is said:
    // the next step's heading says what to do
    if (ev.type === 'skip') {
      if (s.phase !== 'say') return same;
      s.words = 0;
      s.said = false;
      s.skipped = true;
      s.phase = 'fix';
      s.last = null;
      return out();
    }

    if (ev.type === 'hint') {
      if (s.phase !== 'fix') return same;
      s.hint = true;
      fx.push({ type: 'hint', mistake: it.mistake, field: 'question', n: n, p: it.slip });
      return out();
    }

    if (ev.type === 'fix') {
      if (s.phase !== 'fix') return same;
      var res = checkFix(it, ev.text);
      if (res.reason === 'empty') return same;
      if (res.ok) {
        s.fixed = true;
        fx.push({ type: 'fixed', line: it.slip });
        fx.push(say('find-fix-yes', { n: n }));
        toAfter();
        return out();
      }
      if (res.reason === 'unreadable') { fx.push({ type: 'unreadable', message: res.message }); fx.push(say('find-fix-unread', { n: n })); return out(); }
      if (res.reason === 'side') { fx.push(say('find-fix-side', { n: n })); return out(); }
      if (res.reason === 'same') { fx.push(say('find-fix-same', { n: n, p: res.as == null ? it.slip : res.as })); return out(); }
      s.fixTries++;
      if (s.fixTries >= s.limits.fixes) {
        s.shown = true;
        s.last = null;   // (the end's heading, "Line n, side by side", says it)
        fx.push({ type: 'side-by-side' });
        toAfter();
        return out();
      }
      fx.push(say('find-fix-again', { n: n, p: it.slip }));
      return out();
    }

    if (ev.type === 'show') {
      if (s.phase !== 'fix') return same;
      s.shown = true;
      s.last = null;
      fx.push({ type: 'side-by-side' });
      toAfter();
      return out();
    }

    if (ev.type === 'next') {
      if (s.phase !== 'after') return same;
      s.phase = 'done';
      if (s.fresh) { s.opened = true; fx.push({ type: 'open', problem: s.fresh.id, sameMove: !!s.fresh.sameMove }); }
      else fx.push({ type: 'none-left' });
      return out();
    }
    return same;
  }

  // What the page draws. Before the fix step is over it never holds the corrected line; before the slip line is found
  // or marked it never says which line it is.
  function view(state) {
    if (!state) return null;
    var it = state.item, n = it.slip + 1, known = state.phase !== 'spot', over = state.phase === 'after' || state.phase === 'done';
    var resolved = state.labelRight || state.labelShown, i;
    var lines = it.lines.map(function (text, k) {
      var tapped = state.taps.indexOf(k) >= 0, mark = null;
      if (known && k === it.slip) mark = 'slip';
      else if (tapped) mark = k < it.slip ? 'checks-out' : 'after';
      return { n: k + 1, text: text, mark: mark, tappable: state.phase === 'spot' && !tapped };
    });
    var v = {
      phase: state.phase, step: PHASES.indexOf(state.phase) + 1, steps: PHASES.length - 2,
      // a story's target equation is the answer to its first line: the page shows the story (by the problem id) instead
      item: it.id, skill: it.skill, problem: it.word ? null : it.text, word: it.word, lines: lines,
      slip: known ? n : null, spotted: state.spotted, marked: state.marked,
      message: state.last ? { key: state.last.key, params: copy(state.last.params) } : null,
      tapsLeft: state.phase === 'spot' ? Math.max(0, state.limits.taps - state.others) : 0,
      choices: null, label: null, say: null, fix: null, side: null, move: null, fresh: null, stopped: state.stopped
    };
    if (known) {
      v.choices = [];
      for (i = 0; i < state.choices.length; i++) {
        var id = state.choices[i], tried = state.picks.indexOf(id) >= 0;
        v.choices.push({ id: id, tried: tried, right: resolved ? id === it.mistake : null, open: state.phase === 'label' && !tried });
      }
      v.label = { open: state.phase === 'label', n: n, done: resolved, mistake: resolved ? it.mistake : null, first: state.labelFirst, shown: state.labelShown,
        triesLeft: state.phase === 'label' ? Math.max(0, state.limits.picks - state.picks.length) : 0 };
    }
    if (state.phase === 'say' || state.phase === 'fix' || over) v.say = { open: state.phase === 'say', n: n, said: state.said, words: state.words, skipped: !!state.skipped };
    if (state.phase === 'fix' || over) {
      v.fix = { open: state.phase === 'fix', n: n, p: it.slip, tries: state.fixTries, triesLeft: state.phase === 'fix' ? Math.max(0, state.limits.fixes - state.fixTries) : 0,
        hint: { mistake: it.mistake, field: 'question', used: state.hint }, fixed: state.fixed, shown: state.shown };
    }
    if (over) {
      // only now: the corrected line, next to the slip line, each with the move of the step (the slip line was trying it)
      var mv = own(it, 'moveName') ? it.moveName : it.move;
      v.move = mv;
      v.side = { slip: { n: n, line: it.lines[it.slip], move: mv, mistake: it.mistake }, fixed: { n: n, line: it.corrected, move: mv }, shown: state.shown };
      v.fresh = state.fresh ? { id: state.fresh.id, sameMove: !!state.fresh.sameMove, opened: state.opened } : null;
    }
    return v;
  }

  // ------------------------------------------------------------------ the teacher's rows (ids and counts only)
  function record(state) {
    if (!state) return null;
    var it = state.item;
    return { item: it.id, skill: it.skill, mistake: it.mistake, phase: state.phase, again: !!state.again, spotted: !!state.spotted, found: state.taps.indexOf(it.slip) >= 0, marked: !!state.marked, otherTaps: state.others,
      label: state.labelRight ? (state.labelFirst ? 'first' : 'second') : state.labelShown ? 'shown' : 'none',
      said: !!state.said, words: state.words, skipped: !!state.skipped, hint: !!state.hint, fixTries: state.fixTries,
      fixed: state.fixed ? 'alone' : state.shown ? 'shown' : 'no', fresh: state.opened ? state.fresh.id : null, stopped: !!state.stopped };
  }
  function spottedBySkill(rows) {
    var out = {};
    (rows || []).forEach(function (r) { if (r && r.spotted) out[r.skill] = (out[r.skill] || 0) + 1; });
    return out;
  }
  function teacherSummary(rows) {
    var list = (rows || []).filter(function (r) { return !!r; }), by = {}, order = [];
    // `rounds` counts every round; the other counts leave out a round on an item seen before this visit (`again`: she
    // had been shown its slip line and maybe its fix), so they are "of `first`"
    var out = { rounds: list.length, first: 0, again: 0, spotted: 0, marked: 0, labelFirst: 0, fixedAlone: 0, shown: 0, notFixed: 0, mistakes: [], rows: [], line: '' };
    list.forEach(function (r) {
      if (r.again) out.again++;
      else {
        out.first++;
        if (r.spotted) out.spotted++;
        if (r.marked) out.marked++;
        if (r.label === 'first') out.labelFirst++;
        if (r.fixed === 'alone') out.fixedAlone++; else if (r.fixed === 'shown') out.shown++; else out.notFixed++;
        if (!by[r.mistake]) { by[r.mistake] = { id: r.mistake, label: D.mistakeById(r.mistake).label, n: 0, spotted: 0, fixed: 0 }; order.push(r.mistake); }
        by[r.mistake].n++;
        if (r.spotted) by[r.mistake].spotted++;
        if (r.fixed === 'alone') by[r.mistake].fixed++;
      }
      out.rows.push({ problem: r.item, skill: r.skill, mistake: r.mistake, mistakeLabel: D.mistakeById(r.mistake).label,
        spotted: r.again ? 'seen before this visit' : r.spotted ? 'yes, first tap' : r.found ? 'yes, after another tap' : r.marked ? 'no, the line was marked' : 'not reached',
        label: r.label === 'first' ? 'first pick' : r.label === 'second' ? 'second pick' : r.label === 'shown' ? 'shown' : 'not reached',
        ownWords: r.said ? r.words + (r.words === 1 ? ' word' : ' words') : r.skipped ? 'skipped' : 'none',
        fixed: r.fixed === 'alone' ? 'yes' + (r.fixTries ? ', after ' + r.fixTries + (r.fixTries === 1 ? ' try' : ' tries') : '') + (r.hint ? ', with the hint' : '') : r.fixed === 'shown' ? 'no, shown how' : 'no' });
    });
    out.mistakes = order.map(function (id) { return by[id]; });
    if (list.length) {
      out.line = 'Find the mistake: spotted ' + out.spotted + ' of ' + out.first + ' on the first tap; fixed ' + out.fixedAlone + ' alone' +
        (out.shown ? ', shown how ' + out.shown : '') + (out.mistakes.length ? '; mistakes: ' +
        out.mistakes.map(function (m) { return m.label + ' (' + m.n + ')'; }).join(', ') : '') +
        (out.again ? '; ' + out.again + (out.again === 1 ? ' more round' : ' more rounds') + ' on an item seen before this visit (not counted)' : '');
    }
    return out;
  }

  return { config: config, candidate: function (p, opts) { return candidate(p, config(opts)); }, item: item, catalog: catalog, candidates: candidates,
    forSkill: forSkill, has: hasItem, pick: pick, choices: choices, checkFix: checkFix, fresh: fresh, movesOf: movesOf, offered: offered,
    confusable: confusable, order: order, init: init, step: step, view: view, record: record, spottedBySkill: spottedBySkill, teacherSummary: teacherSummary,
    phases: PHASES.slice(), unnamed: UNNAMED.slice() };
}));
