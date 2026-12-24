/*
 * Algebra Step Checker: "Which move comes first?" (Algebra 1 plan, part 2, item 2).
 * Interleaved practice of the first move on a linear equation. First a sort: ten equations (data/which-move.json,
 * S1 to S10) and three bins (Distribute first; Combine like terms first, on one side; Same thing to both sides first).
 * Any legal first move is accepted and the recommended one (the fewest terms to carry) is marked, then a two-option
 * reason (does the move only rewrite one side, or take something new off both sides?). Then mixed practice: 2 to 4
 * bank problems drawn across three skills in a seeded order, each solved on the normal sheet after the student picks
 * its first move (not help). The section opens after one solve of each skill in `unlockAfter` this visit, or when
 * both are done (`unlocked`).
 * No DOM, no clock, no storage, no network. UMD like src/engine.js: Node require / window.StepCheckWhich. Plain ES5.
 *
 * API
 *   legalMoves(text) -> the bins allowed as a first move, from StepCheck.terms: 'distribute' when a group in
 *       parentheses has a number (or a minus) in front; 'combine' when one side has two terms of the same kind outside
 *       any parentheses; 'both-sides' whenever the engine takes a both-sides first line: a side has a free term or a
 *       whole group beside anything else (take it off both sides), or a side that is one piece with the letter has a
 *       number to undo (divide or multiply both sides); never on a solved equation (x = number) or one with nothing to
 *       move. test/which.js proves it against the engine over the bank.
 *   recommendedMove(text) -> the bin of StepCheckSteps.plan's move (distribute → distribute, combine-like-terms →
 *       combine, undo-* → both-sides), always one of legalMoves (the first legal bin when the plan names another move)
 *   moveTaken(problemText, line, prevLine) -> the move one line took against the line before it (the problem when
 *       there is none): 'distribute' | 'combine' | 'both-sides' | 'other' | null (Part 2, item 4a; see the function)
 *   firstMoveOf(problemText, lines, { word }) -> a problem's first move for the varied rule of src/progress.js: the
 *       student's (moveTaken) when it is a bin, else the problem's own (StepCheckSteps.plan); null when neither
 *   items({ config }) -> the sort items (id, text, legal, recommended; never the examples or the solution)
 *   init({ seed, config, problems }) -> a new record for this visit; problems: the bank, from which the mixed pool is
 *       the non-story Solve problems whose main skill is one of config.which.mixedSkills
 *   step(state, event) -> { state, effects }   pure: the state passed in is never changed
 *   view(state) -> what the section shows now; teacherSummary(state) -> English rows for the tutor view
 *   unlocked(prog, cat, { config }) -> whether the section is open: for every skill in unlockAfter, one solve this visit
 *       (clean or with help, never one reached through the level-5 full solution: the record's fullKeys) or the skill
 *       done, in the progress record (src/progress.js)
 *   drawMixed(pool, seed, avoid, { config }) -> the mixed set for a seed (deterministic, no repeats, never a key in avoid)
 *
 * Events: { type: 'pick', item, bin } and { type: 'reason', item, choice: 'rewrite' | 'takes' } in the sort (picks can
 *   change any time); { type: 'start', avoid: [problem ids solved this visit] } opens mixed practice; { type: 'move', bin }
 *   the first move picked before line 1; { type: 'solved', clean } the sheet finished; { type: 'next' } the next problem;
 *   { type: 'sort' } back to the sort.
 * Effects: { type: 'feedback', item, bin, verdict: 'recommended' | 'legal' | 'none', say: [{ key, params }] },
 *   { type: 'reasonFeedback', item, right, say }, { type: 'setProblem', id, text, skills, index, count, legal, recommended }
 *   (id: the bank id, which the page uses as the problem's progress key, so one equation never counts twice),
 *   { type: 'open' } (the sheet opens after the pick), { type: 'finished', none } (after the last mixed problem; none:
 *   true when the draw was empty because every mixed problem was already solved this visit),
 *   { type: 'focus', target }.
 * The record keeps item ids, bins, practice ids and counts: never a line of work. The examples of data/which-move.json
 * are for test/which.js only and never reach the view.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), require('./steps.js'), function () { return require('./steps-config.js'); }, require('../data/which-move.json'));
  } else {
    root.StepCheckWhich = factory(root.StepCheck, root.StepCheckSteps, function () { return root.StepCheckStepsConfig; }, root.StepCheckWhichItems || { items: [] });
  }
}(typeof self !== 'undefined' ? self : this, function (S, ST, getConfig, DATA) {
  'use strict';

  var VERSION = 1;
  var BINS = ['distribute', 'combine', 'both-sides'];
  var MOVE_BIN = { distribute: 'distribute', 'combine-like-terms': 'combine', 'undo-add-sub': 'both-sides', 'undo-mult-div': 'both-sides', 'flip-inequality': 'both-sides' };
  // English, for the teacher view only (the student's words are in src/strings.js: wm-bin-*)
  var BIN_WORDS = { distribute: 'Distribute', combine: 'Combine like terms', 'both-sides': 'Same thing to both sides' };

  // -------------------------------------------------------------- small helpers
  function isArray(x) { return Object.prototype.toString.call(x) === '[object Array]'; }
  function isPlain(x) { return !!x && typeof x === 'object' && !isArray(x); }
  function merged(base, over) {
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(over).forEach(function (k) { out[k] = isPlain(out[k]) && isPlain(over[k]) ? merged(out[k], over[k]) : over[k]; });
    return out;
  }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function has(list, x) { return !!list && list.indexOf(x) >= 0; }
  function configOf(over) {
    var base = getConfig() || {}, all = merged(isPlain(base) ? base : {}, isPlain(over) ? over : {});
    return isPlain(all.which) ? all.which : {};
  }
  // a seeded stream of numbers in [0, 1), as in src/fading.js: the same seed always draws the same set
  function stream(seed) {
    var x = Math.abs(Math.floor(Number(seed) || 1)) % 2147483647;
    if (x <= 0) x += 2147483646;
    for (var i = 0; i < 4; i++) x = x * 16807 % 2147483647;
    return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; };
  }
  function shuffled(list, r) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), tmp = out[i]; out[i] = out[j]; out[j] = tmp; }
    return out;
  }

  // -------------------------------------------------------------- the moves of an equation
  function bodyOf(text) {
    var A = S.analyzeProblem(String(text || ''));
    return A.ok ? A.body : String(text || '');
  }
  function termsOf(text) {
    var T = S.terms(bodyOf(text));
    return T && T.ok && (T.kind === 'equation' || T.kind === 'inequality') && T.sides.length === 2 ? T : null;
  }
  function free(side) { return side.terms.filter(function (t) { return !t.group; }); }
  function isLetter(t) { return !!t.variable && t.power >= 1; }
  function multiplied(g) { return !!g.paren && (g.multiplier.n !== g.multiplier.d || g.sign === -1); }
  function legalMoves(text) {
    var T = termsOf(text), out = [];
    if (!T) return out;
    var L = T.sides[0], R = T.sides[1];
    if ([L, R].some(function (sd) { return sd.groups.some(multiplied); })) out.push('distribute');
    var combinable = [L, R].some(function (sd) {
      var seen = {}, ts = free(sd);
      for (var i = 0; i < ts.length; i++) { if (seen[ts[i].like]) return true; seen[ts[i].like] = true; }
      return false;
    });
    if (combinable) out.push('combine');
    // the same thing to both sides: something can be taken off a side that keeps another piece (a free term or a whole
    // group beside anything else), or a side that is one piece with the letter has a number to undo (divide or multiply);
    // never on a solved equation (x = number) or one with nothing to move
    var both = [L, R].some(function (sd) {
      var its = pieces(sd);
      return its.length >= 2 || (its.length === 1 && its[0].letter && its[0].factor.n !== its[0].factor.d);
    });
    if (both) out.push('both-sides');
    return out;
  }
  // a side's top-level pieces: each free term and each outermost group, with its number in front and whether it holds a letter
  function pieces(sd) {
    var out = free(sd).map(function (t) { return { term: t, start: t.start, end: t.end, factor: t.value, letter: isLetter(t) }; });
    sd.groups.forEach(function (g) {
      if (g.parent) return;
      out.push({ group: g, start: g.start, end: g.end, factor: g.factor,
        letter: sd.terms.some(function (t) { return isLetter(t) && t.start >= g.start && t.end <= g.end; }) });
    });
    return out.sort(function (a, b) { return a.start - b.start; });
  }
  function recommendedMove(text) {
    var legal = legalMoves(text);
    if (!legal.length) return null;
    var A = S.analyzeProblem(String(text || '')), bin = null;
    if (A.ok && ST && typeof ST.plan === 'function') {
      var pl = ST.plan(A, A.body, {});
      if (pl && pl.ok) bin = MOVE_BIN[pl.move] || null;
    }
    return bin && has(legal, bin) ? bin : legal[0];
  }
  // The move one line took (Algebra 1 plan, Part 2, item 4a, the varied rule): the line against the line before it
  // (prevLine; the problem's own line when there is none), both read with StepCheck.terms, as data only.
  //   'both-sides'  an equation or inequality whose two sides both changed (the same thing done to both, or a term gone
  //                 from each side)
  //   'distribute'  a group in parentheses with a number other than 1 or −1 in front (or under it), holding two or more
  //                 terms, was opened on a line with a letter (before and after): the line has fewer parentheses on that
  //                 side (both sides opened is 'distribute' too)
  //   'combine'     one side changed with fewer terms of a kind that had two or more like terms, the other side the same
  //   'other'       the line changed in some other way (a reorder, arithmetic on a line with no letter such as an
  //                 Evaluate problem or a numeric line, a factored form, a line the engine can't read)
  //   null          nothing to compare: the problem can't be read, the line is empty or unchanged, or the shapes differ
  function moveTaken(problemText, line1, prevLine) {
    var text = String(problemText || ''), line = String(line1 || '').trim(), prev = String(prevLine == null ? '' : prevLine).trim();
    if (!text || !line) return null;
    var body = prev || bodyOf(text), P0 = S.terms(body), L1 = S.terms(line);
    if (!P0 || !P0.ok) return null;
    var squash = function (s) { return String(s || '').replace(/\s+/g, ''); };
    if (!L1 || !L1.ok) return squash(S.normalize(line)) === squash(S.normalize(body)) ? null : 'other';
    if (P0.kind !== L1.kind || P0.sides.length !== L1.sides.length || P0.sides.length > 2) return null;
    var sideText = function (T, i) { return squash(T.normalized.slice(T.sides[i].start, T.sides[i].end)); };
    var changed = [], n = P0.sides.length, i;
    for (i = 0; i < n; i++) changed.push(sideText(P0, i) !== sideText(L1, i));
    if (!changed.some(function (c) { return c; })) return null;
    // a line with no letter (arithmetic, an Evaluate problem after its substitution, a numeric line): some other move
    var lettered = function (T) { return T.sides.some(function (sd) { return sd.terms.some(isLetter); }); };
    if (!lettered(P0)) return 'other';
    var parens = function (sd) { return sd.groups.filter(function (g) { return g.paren; }).length; };
    var spread = function (g) { return !!g.paren && g.multiplier.n !== g.multiplier.d && (g.termIds || []).length >= 2; };
    var opened = function (j) { return changed[j] && lettered(L1) && P0.sides[j].groups.some(spread) && parens(L1.sides[j]) < parens(P0.sides[j]); };
    if (n === 2 && changed[0] && changed[1]) return opened(0) && opened(1) ? 'distribute' : 'both-sides';
    var k = changed[0] ? 0 : 1, before = P0.sides[k], after = L1.sides[k];
    if (opened(k)) return 'distribute';
    var count = function (sd) { var by = {}, ts = free(sd); for (var j = 0; j < ts.length; j++) by[ts[j].like] = (by[ts[j].like] || 0) + 1; return by; };
    var was = count(before), now = count(after);
    for (var like in was) if (Object.prototype.hasOwnProperty.call(was, like) && was[like] >= 2 && (now[like] || 0) < was[like]) return 'combine';
    return 'other';
  }
  // The problem's own first move: StepCheckSteps.plan's move from the problem as given (it has one for every bank
  // problem), in the move words of the varied rule: the three bins where they apply (MOVE_BIN), else the plan's own move
  // id ('substitute', 'factor', 'zero-product', 'square-root', 'simplify-number', 'write-equation', ...); null when the
  // plan has none.
  function planMove(problemText, opts) {
    if (!ST || typeof ST.plan !== 'function') return null;
    var A = S.analyzeProblem(String(problemText || ''));
    if (!A.ok) return null;
    // a graph phrase (function notation: "How does the graph of g compare to the graph of f?") has no planned move;
    // its one move is to compare (data/moves.json)
    if (A.kind === 'func' && A.mode === 'compare') return 'compare';
    var pl = null;
    try { pl = ST.plan(A, null, { word: !!(opts && opts.word) }); } catch (e) { pl = null; }
    return pl && pl.ok && pl.move ? MOVE_BIN[pl.move] || pl.move : null;
  }
  // The first move of a problem for the varied rule (the page and test/progress.js both call this): the move the
  // student's first changed line took (against the problem, or the copy of it before; an unchanged copy is skipped),
  // when it is one of the three bins; else the problem's own first move (planMove) when that
  // names a move outside the bins (a Factor problem's 'factor', an Evaluate problem's 'substitute'); else the student's
  // 'other'; else the plan's bin; null when neither exists. A story problem's first move is writing the equation (the
  // plan's 'write-equation'): its first line is not a copy but the student's own equation.
  function firstMoveOf(problemText, lines, opts) {
    var text = String(problemText || ''), plan = planMove(text, opts);
    if (opts && opts.word) return plan;
    var list = isArray(lines) ? lines : [], prev = null, taken = null, flat = function (x) { return String(S.normalize(x) || '').replace(/\s+/g, ''); };
    for (var i = 0; i < list.length; i++) {
      var line = String(list[i] == null ? '' : list[i]).trim();
      if (!line) continue;
      // an unchanged copy (a copy-down line, the problem written out) is skipped; the first changed line is the move
      // (null when it can't be read against the line before: then the plan's move)
      try { if (flat(line) === flat(prev || bodyOf(text))) { prev = line; continue; } } catch (e0) { /* read it below */ }
      try { taken = moveTaken(text, line, prev); } catch (e) { taken = null; }
      break;
    }
    if (taken && has(BINS, taken)) return taken;
    if (plan && !has(BINS, plan)) return plan;
    return taken || plan || null;
  }

  // -------------------------------------------------------------- the sort items (from the data, hand-verified)
  function items(opts) {
    var cfg = configOf(opts && opts.config), n = typeof cfg.sortItems === 'number' ? cfg.sortItems : 10;
    return (DATA && isArray(DATA.items) ? DATA.items : []).slice(0, n).map(function (it) {
      return { id: it.id, text: it.text, legal: (it.bins && it.bins.legal || []).slice(), recommended: it.bins && it.bins.recommended || null };
    });
  }
  function itemById(opts, id) {
    var list = items(opts);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function verdictOf(legal, recommended, bin) { return !has(legal, bin) ? 'none' : bin === recommended ? 'recommended' : 'legal'; }
  // the feedback words: a key list for src/strings.js (never the numbers of the item, never a line)
  function feedbackSay(verdict, bin, recommended) {
    if (verdict === 'recommended') return [{ key: 'wm-fb-rec', params: {} }];
    if (verdict === 'legal') return [{ key: 'wm-fb-legal', params: {} }, { key: 'wm-nudge-' + recommended, params: {} }];
    return [{ key: 'wm-none-' + bin, params: {} }, { key: 'wm-nudge-' + recommended, params: {} }];
  }
  function reasonRight(bin, choice) { return (bin === 'both-sides') === (choice === 'takes'); }

  // -------------------------------------------------------------- the mixed set
  function poolOf(problems, cfg) {
    var skills = isArray(cfg.mixedSkills) ? cfg.mixedSkills : [], out = [];
    (problems || []).forEach(function (p) {
      if (!p || p.story || !p.id || !isArray(p.skills) || !has(skills, p.skills[0])) return;
      var A = S.analyzeProblem(String(p.text || ''));
      if (!A.ok || A.kind !== 'statement' || A.verb !== 'solve' || /[<>≤≥]/.test(A.body)) return;
      if (!legalMoves(p.text).length) return;
      out.push({ id: p.id, text: p.text, skills: p.skills.slice() });
    });
    return out;
  }
  function drawMixed(pool, seed, avoid, opts) {
    var cfg = configOf(opts && opts.config), r = stream(seed), skills = isArray(cfg.mixedSkills) ? cfg.mixedSkills : [];
    var max = cfg.mixedItems;
    var left = shuffled((pool || []).filter(function (p) { return !has(avoid || [], p.id); }), r), chosen = [], used = {};
    // round-robin over the skills so a small set still mixes them, then the leftovers
    var progress = true;
    while (chosen.length < max && progress) {
      progress = false;
      for (var k = 0; k < skills.length && chosen.length < max; k++) {
        for (var i = 0; i < left.length; i++) {
          if (used[left[i].id] || left[i].skills[0] !== skills[k]) continue;
          used[left[i].id] = true; chosen.push(left[i]); progress = true; break;
        }
      }
    }
    return shuffled(chosen, r).map(function (p) {
      return { id: p.id, text: p.text, skills: p.skills.slice(), legal: legalMoves(p.text), recommended: recommendedMove(p.text) };
    });
  }

  // how many mixed problems a new set could still draw from (never one solved this visit): 0, and no other set is offered
  function mixedLeft(state, avoid) {
    var gone = (avoid || []).concat(((state && state.log) || []).filter(function (e) { return e.type === 'solved'; }).map(function (e) { return e.id; }));
    return ((state && state.pool) || []).filter(function (p) { return !has(gone, p.id); }).length;
  }

  // -------------------------------------------------------------- the record
  function init(opts) {
    opts = opts || {};
    var cfg = configOf(opts.config);
    return { version: VERSION, seed: Number(opts.seed) || 1, config: isPlain(opts.config) ? clone(opts.config) : null, phase: 'sort',
      picks: {}, reasons: {}, pool: poolOf(opts.problems, cfg), mixed: null, log: [] };
  }
  function current(state) {
    var M = state && state.mixed;
    return M && M.index < M.set.length ? M.set[M.index] : null;
  }
  function problemEffect(M) {
    var p = M.set[M.index];
    return { type: 'setProblem', id: p.id, text: p.text, skills: p.skills.slice(), index: M.index, count: M.set.length, legal: p.legal.slice(), recommended: p.recommended };
  }
  function step(state, ev) {
    var next = clone(state || init()), fx = [], opts = { config: next.config }, cfg = configOf(next.config);
    if (!ev || !ev.type) return { state: next, effects: fx };
    if (ev.type === 'pick') {
      var it = itemById(opts, ev.item);
      if (!it || !has(BINS, ev.bin)) return { state: next, effects: fx };
      var v = verdictOf(it.legal, it.recommended, ev.bin);
      next.picks[it.id] = ev.bin;
      delete next.reasons[it.id];   // a new pick asks the reason again
      next.log.push({ type: 'pick', item: it.id, bin: ev.bin, verdict: v });
      fx.push({ type: 'feedback', item: it.id, bin: ev.bin, verdict: v, say: feedbackSay(v, ev.bin, it.recommended) });
    } else if (ev.type === 'reason') {
      var it2 = itemById(opts, ev.item), bin = it2 && next.picks[it2.id];
      if (!bin || (ev.choice !== 'rewrite' && ev.choice !== 'takes')) return { state: next, effects: fx };
      var right = reasonRight(bin, ev.choice);
      next.reasons[it2.id] = ev.choice;
      next.log.push({ type: 'reason', item: it2.id, choice: ev.choice, right: right });
      fx.push({ type: 'reasonFeedback', item: it2.id, right: right, say: [{ key: right ? 'wm-reason-yes' : bin === 'both-sides' ? 'wm-reason-is-takes' : 'wm-reason-is-rewrite', params: {} }] });
    } else if (ev.type === 'start') {
      // never a problem solved this visit: the page's list, and the ones solved in an earlier mixed round here
      var avoid = (ev.avoid || []).concat(next.log.filter(function (e) { return e.type === 'solved'; }).map(function (e) { return e.id; }));
      var set = drawMixed(next.pool, next.seed + (next.mixed ? next.mixed.round : 0) * 7919, avoid, opts);
      next.phase = 'mixed';
      next.mixed = { set: set, index: 0, picks: [], results: [], round: (next.mixed ? next.mixed.round : 0) + 1, none: !set.length };
      if (set.length) fx.push(problemEffect(next.mixed)); else fx.push({ type: 'finished', none: true });   // every mixed problem already solved this visit
    } else if (ev.type === 'move') {
      var cur = current(next);
      if (!cur || !has(BINS, ev.bin) || next.mixed.picks[next.mixed.index] != null) return { state: next, effects: fx };
      var mv = verdictOf(cur.legal, cur.recommended, ev.bin);
      next.mixed.picks[next.mixed.index] = ev.bin;
      next.log.push({ type: 'move', n: next.mixed.index + 1, id: cur.id, bin: ev.bin, verdict: mv, recommended: cur.recommended });
      fx.push({ type: 'feedback', item: cur.id, bin: ev.bin, verdict: mv, say: feedbackSay(mv, ev.bin, cur.recommended) });
      if (cfg.askMoveBeforeLine1 !== false) fx.push({ type: 'open' });
    } else if (ev.type === 'solved') {
      var cs = current(next);
      // counted once, and never before the pick when the pick comes before line 1 (the page keeps the sheet closed until then)
      if (!cs || next.mixed.results[next.mixed.index] || (cfg.askMoveBeforeLine1 !== false && next.mixed.picks[next.mixed.index] == null)) return { state: next, effects: fx };
      next.mixed.results[next.mixed.index] = { clean: !!ev.clean };
      next.log.push({ type: 'solved', n: next.mixed.index + 1, id: cs.id, clean: !!ev.clean });
    } else if (ev.type === 'next') {
      if (!next.mixed) return { state: next, effects: fx };
      if (next.mixed.index < next.mixed.set.length) next.mixed.index++;
      if (next.mixed.index < next.mixed.set.length) fx.push(problemEffect(next.mixed));
      else fx.push({ type: 'finished' });
    } else if (ev.type === 'sort') {
      next.phase = 'sort';
      next.mixed = next.mixed ? { set: [], index: 0, picks: [], results: [], round: next.mixed.round } : null;   // the round count keeps the next draw new
      fx.push({ type: 'focus', target: 'sort' });
    }
    return { state: next, effects: fx };
  }

  // -------------------------------------------------------------- what the section shows
  function view(state) {
    state = state || init();
    var opts = { config: state.config }, cfg = configOf(state.config), list = items(opts), picked = 0, works = 0;
    var rows = list.map(function (it) {
      var bin = state.picks[it.id] || null, v = bin ? verdictOf(it.legal, it.recommended, bin) : null;
      if (bin) picked++;
      if (v && v !== 'none') works++;
      var choice = state.reasons[it.id] || null;
      return { id: it.id, text: it.text, pick: bin, verdict: v, askReason: !!v && has(isArray(cfg.reasonAfter) ? cfg.reasonAfter : ['legal', 'none'], v), say: bin ? feedbackSay(v, bin, it.recommended) : [], reason: choice,
        reasonRight: choice ? reasonRight(bin, choice) : null, reasonSay: choice ? [{ key: reasonRight(bin, choice) ? 'wm-reason-yes' : bin === 'both-sides' ? 'wm-reason-is-takes' : 'wm-reason-is-rewrite', params: {} }] : [] };
    });
    var cur = current(state), M = state.mixed, mixed = null;
    if (cur) {
      var pick = M.picks[M.index] == null ? null : M.picks[M.index], mv = pick ? verdictOf(cur.legal, cur.recommended, pick) : null;
      mixed = { index: M.index, count: M.set.length, text: cur.text, skills: cur.skills.slice(), pick: pick, verdict: mv,
        say: pick ? feedbackSay(mv, pick, cur.recommended) : [], awaiting: !pick && cfg.askMoveBeforeLine1 !== false, solved: !!M.results[M.index] };
    }
    // the set so far, as the student left it: how many first moves were picked and how many equations solved (the closing
    // words say these numbers: a set skipped to its end was not "picked and solved")
    var tally = { picked: 0, solved: 0, count: M ? M.set.length : 0 };
    if (M) for (var k = 0; k < M.set.length; k++) { if (M.picks[k] != null) tally.picked++; if (M.results[k]) tally.solved++; }
    tally.all = tally.count > 0 && tally.solved === tally.count && tally.picked === tally.count;
    return { phase: state.phase, bins: BINS.slice(), tally: tally, items: rows, picked: picked, works: works, total: rows.length, ready: rows.length > 0 && picked === rows.length,
      passSort: cfg.passSort, belowPass: works < cfg.passSort,
      mixed: mixed, finished: !!(state.phase === 'mixed' && M && M.index >= M.set.length), none: !!(state.phase === 'mixed' && M && M.none), count: M ? M.set.length : 0 };
  }
  // English rows for the tutor view: picks per item (legal / recommended), reasons right, the mixed picks. Nothing else.
  function teacherSummary(state) {
    var v = view(state || init()), sort = v.items.map(function (it) {
      return { item: it.id, pick: it.pick ? BIN_WORDS[it.pick] : null, verdict: it.verdict, reason: it.reason, reasonRight: it.reasonRight };
    });
    var answered = sort.filter(function (r) { return r.reason; }), right = answered.filter(function (r) { return r.reasonRight; });
    var mixed = ((state && state.log) || []).filter(function (e) { return e.type === 'move'; }).map(function (e) {
      var solved = (state.log || []).filter(function (s) { return s.type === 'solved' && s.n === e.n && s.id === e.id; }).pop();
      return { n: e.n, pick: BIN_WORDS[e.bin], verdict: e.verdict, recommended: BIN_WORDS[e.recommended] || null, solved: !!solved, clean: !!(solved && solved.clean) };
    });
    return { picked: v.picked, works: v.works, recommended: v.items.filter(function (it) { return it.verdict === 'recommended'; }).length, total: v.total,
      reasonsRight: right.length, reasonsAnswered: answered.length, sort: sort, mixed: mixed };
  }

  // -------------------------------------------------------------- the unlock rule
  // a solve counts unless it was reached through the level-5 full solution (the record's fullKeys, src/progress.js):
  // copying a worked solution is not a solve the student made (CLAUDE.md rule 2)
  function unlocked(prog, cat, opts) {
    var cfg = configOf(opts && opts.config), ids = isArray(cfg.unlockAfter) ? cfg.unlockAfter : [];
    if (!prog || !prog.skills) return false;
    for (var i = 0; i < ids.length; i++) {
      var r = prog.skills[ids[i]];
      if (!r) return false;
      if (r.done) continue;
      var full = isArray(r.fullKeys) ? r.fullKeys : [];
      var own = (r.clean || []).length + (r.helped || []).filter(function (key) { return !has(full, key); }).length;   // a clean solve had no help at all
      if (own < 1) return false;
    }
    return ids.length > 0;
  }

  return { legalMoves: legalMoves, recommendedMove: recommendedMove, moveTaken: moveTaken, firstMoveOf: firstMoveOf, items: items, init: init, step: step, view: view, teacherSummary: teacherSummary,
    unlocked: unlocked, drawMixed: drawMixed, mixedLeft: mixedLeft, bins: BINS.slice(), binWords: BIN_WORDS, configOf: configOf, version: VERSION };
}));
