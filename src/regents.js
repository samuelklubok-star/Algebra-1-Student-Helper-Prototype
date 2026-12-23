/*
 * Algebra Step Checker: the rules of "Regents practice" (six improvements, Part 3, item 6). A short mixed set in the
 * format of the Regents Examination in Algebra I: original items only (data/regents-items.json, never a released
 * question), multiple choice whose other choices each come from a real common mistake, and constructed response where
 * the student shows work on the usual sheet and sees how that work would likely earn credit. The math engine decides
 * right and wrong; this module only turns the engine's result into credits, the way a Rating Guide does.
 *  - offered(doneCount): the button shows once `regents.minDone` skills are done.
 *  - set({ items, seed, statusOf, mixAll, setNumber }): the items of one set, in order: `set.mc` multiple choice,
 *    `set.two` two-credit, `set.four` four-credit; every `set.sixEvery`-th set swaps the four-credit item for a
 *    six-credit one. For each slot the category (N, A, F, S) is drawn by the `game.regents` midpoints (the numbers
 *    StepCheckGame.weights uses), then a skill of that category, then an item of that skill. At least `set.minGrid`
 *    item done on the grid when the pool has one: when the draw gave none, a grid skill is picked evenly among the
 *    grid items of the kinds in the set, then an item of it, and it takes the place of one slot of its kind (so the
 *    grid question is not always the four-credit one, nor always the same few). Only skills that are done or being
 *    worked on, unless mixAll ("Mix in every topic"). Fewer items when the pool is short; never a repeat. Fewer than
 *    `set.minItems`: the set mixes in every topic by itself (`autoMix`).
 *  - mc(item, choiceIndex, isFirstTry): right or not; for a pick that is not right, the mistake that leads to that
 *    choice (the page shows that mistake's question). A right first pick counts as a guessable problem does today
 *    (the `progress` piece goes on the page's 'solved' event). choiceOrder(item, seed): the shuffle.
 *  - credit(item, checkResult, lines): { earned, of, key, line, teacher, decide } for a constructed-response item,
 *    from StepCheck.check's result on the student's lines. Modeled on the General Rules for Applying Mathematics
 *    Rubrics of the June 2026 Rating Guide (docs/regents-practice.md has the pages and two worked examples):
 *      full credit   finished correct work, with the work shown (or the answer line alone on a `calculator` item).
 *                    A line that only copies the question as shown, or repeats a line, is not work;
 *      slips         each computational, rounding or graphing error costs 1 credit, at most cap[credits] in all.
 *                    "Round to ..." and a right answer left unrounded (or with more places) is one rounding error;
 *      one idea      ONE conceptual error earns half the item's credits (less 1 for each other slip);
 *      answer only   a correct answer with no work shown earns 1 credit;
 *      steps         correct but unfinished work earns what the item's own rubric says for the step it reached;
 *      a teacher     a flagged line counts as "one error, the rest following correctly" only when StepCheck.follows
 *                    says every later line keeps the line before it (true) or is a new slip (false). When follows
 *                    cannot compare (null), the correct lines before the slip keep the rubric step they reached;
 *                    with no step reached there is no partial credit: decide 'teacher' ("a teacher would decide");
 *      the teacher's on an item with `teacherChecks`, when the lines above the first flagged or unreadable line are
 *      piece         finished work by themselves, those lines are scored alone (an explanation typed on the sheet is
 *                    the teacher's to read, never a slip): `after` is the number of that line;
 *      0             otherwise (not enough correct work).
 *    The error type is the mistake's `errorType` in the catalog (src/problems.js). Credit in the item's
 *    `teacherChecks` (an explanation, a label) is reported apart, as "your teacher checks this": never earned or lost.
 *    message(result, opts) -> { key, params }: which sentence the page shows (the words are in src/strings.js).
 *  - init(set), step(state, event), view(state): one set as a pure state machine. Events: pick (multiple choice),
 *    checked (constructed response, with credit()'s result), next, stop, keep-going. A right first pick or full credit
 *    is "earned". Nothing is ever taken away: a constructed-response item keeps the most credits a check showed.
 *  - ending(state): the items that earned credit first, then the skills to practice, then credits by part, and the
 *    pass-line sentence's numbers. Never a scale score. teacherSummary(state): ids, counts and booleans only.
 *  - validate(item, deps): every rule of the item format (notes: p3-format), checked with the engine.
 * Every number is the `regents` section of src/tree-config.js. Every result is new data; a record given is never
 * changed. No DOM, storage, clock or network. UMD (window.StepCheckRegents). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'), require('./engine.js'), require('./problems.js'), require('./game.js'));
  else root.StepCheckRegents = factory(root.StepCheckTreeConfig, root.StepCheck, root.StepCheckData, root.StepCheckGame);
}(typeof self !== 'undefined' ? self : this, function (CONFIG, S, D, GM) {
  'use strict';

  var VERSION = 1;
  function isObj(x) { return !!x && typeof x === 'object' && !(x instanceof Array); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over || {}) {
      if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }
  function own(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }
  function has(list, x) { return !!list && list.indexOf(x) >= 0; }
  function copy(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function cfg(over) { return merge(CONFIG.regents, over || {}); }
  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
  // a seeded stream of numbers in [0, 1) (the same one src/fading.js uses): the same seed always gives the same set
  function stream(seed) {
    var x = Math.abs(Math.floor(Number(seed) || 1)) % 2147483647;
    if (x <= 0) x += 2147483646;
    for (var i = 0; i < 4; i++) x = x * 16807 % 2147483647;
    return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; };
  }
  function pickOne(list, r) { return list[Math.min(list.length - 1, Math.floor(r() * list.length))]; }
  function norm(t) { try { return S.normalize(String(t == null ? '' : t)); } catch (e) { return ''; } }
  function safeCheck(text, lines, opts) { try { return S.check(text, lines, opts); } catch (e) { return null; } }

  function offered(doneCount, opts) { return (Number(doneCount) || 0) >= cfg(opts && opts.config).minDone; }
  // the options StepCheck.check needs for an item (a story whose first line must be the student's own equation)
  function checkOpts(item) { return item && item.word ? { word: true } : undefined; }
  function slotOf(item) {
    if (!item) return null;
    if (item.type === 'mc') return 'mc';
    return item.credits === 2 ? 'two' : item.credits === 4 ? 'four' : item.credits === 6 ? 'six' : null;
  }
  function isGrid(item) { return !!item && item.kind === 'graph'; }
  function teacherOf(item) {
    var list = (item && item.teacherChecks) || [], out = { credits: 0, checks: [] };
    for (var i = 0; i < list.length; i++) {
      if (!list[i] || typeof list[i].id !== 'string') continue;
      var c = Math.max(0, Number(list[i].credits) || 0);
      out.credits += c; out.checks.push({ id: list[i].id, credits: c });
    }
    return out;
  }

  // ------------------------------------------------------------------ multiple choice
  // choiceOrder(item, seed) -> the indexes of item.choices in the order to show them
  function choiceOrder(item, seed) {
    var n = ((item && item.choices) || []).length, order = [], i, j, t;
    var r = stream(hash('choices:' + (item && item.id) + ':' + seed));
    for (i = 0; i < n; i++) order.push(i);
    for (i = n - 1; i > 0; i--) { j = Math.min(i, Math.floor(r() * (i + 1))); t = order[i]; order[i] = order[j]; order[j] = t; }
    return order;
  }
  // mc(item, choiceIndex, isFirstTry): choiceIndex is the index in item.choices (not the place on the screen).
  // -> { ok, right, firstTry, counts, credits, mistake, progress }. `counts`: right on the first pick, the only way a
  // multiple-choice item earns its credits or counts toward done (a guess must not). `mistake`: for a pick that is not
  // right, the catalog id that leads to that choice. `progress`: the piece for the page's 'solved' event when right
  // ({ guess: { firstTry } }, as for a guessable problem today); null when not right.
  function mc(item, choiceIndex, isFirstTry) {
    var c = item && item.type === 'mc' && item.choices ? item.choices[choiceIndex] : null;
    if (!c) return { ok: false, right: false, firstTry: !!isFirstTry, counts: false, credits: 0, mistake: null, progress: null };
    var right = c.mistake === null || c.mistake === undefined, first = !!isFirstTry;
    return { ok: true, right: right, firstTry: first, counts: right && first, credits: right && first ? item.credits : 0,
      mistake: right ? null : c.mistake, progress: right ? { guess: { firstTry: first } } : null };
  }

  // ------------------------------------------------------------------ credit for shown work
  // one written form of a line, for a rubric need: normalized, no spaces, the two sides of a single "=" in either
  // order, and parts joined by "or", "and", ";" or a comma outside parentheses in any order
  function canon(text) {
    var n = norm(text).toLowerCase(), parts = [], depth = 0, cur = '', i, ch;
    n = n.replace(/\s+(or|and)\s+/g, ';');
    for (i = 0; i < n.length; i++) {
      ch = n.charAt(i);
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      if ((ch === ';' || ch === ',') && depth <= 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
    var out = [];
    for (i = 0; i < parts.length; i++) {
      var p = parts[i].replace(/\s+/g, '');
      if (!p) continue;
      var sides = p.split('=');
      if (sides.length === 2 && !/[<>!]$/.test(sides[0]) && sides[0] && sides[1]) p = sides.slice().sort().join('=');
      out.push(p);
    }
    return out.sort().join('|');
  }
  // the pieces of a line that lists several things: split at ";" and at a comma outside parentheses
  function pieces(text) {
    var t = String(text == null ? '' : text), out = [], depth = 0, cur = '', i, ch;
    for (i = 0; i < t.length; i++) {
      ch = t.charAt(i);
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      if ((ch === ';' || ch === ',') && depth <= 0) { if (cur.replace(/\s+/g, '')) out.push(cur.replace(/^\s+|\s+$/g, '')); cur = ''; } else cur += ch;
    }
    if (cur.replace(/\s+/g, '')) out.push(cur.replace(/^\s+|\s+$/g, ''));
    return out;
  }
  // is one need of a rubric met by these correct lines? (a string, a list of forms, or { problem })
  function needMet(need, okLines) {
    var i;
    if (isObj(need)) {
      if (typeof need.problem !== 'string' || !need.problem) return false;
      // only the lines that are fine as work on the smaller problem; then the engine says whether they finish it. A
      // line that lists several things ("(0, 10), (1, 8), (0, 7)", as the grid writes its marks) is also read piece
      // by piece, so the pieces that belong to the smaller problem count.
      var fine = [], fits = function (text) {
        var one = safeCheck(need.problem, [text]);
        return !!(one && one.ok && one.firstWrong < 0 && one.firstUnreadable < 0 && one.lines[0] && (one.lines[0].status === 'ok' || one.lines[0].status === 'side'));
      };
      for (i = 0; i < okLines.length; i++) {
        if (fits(okLines[i])) { fine.push(okLines[i]); continue; }
        var parts = pieces(okLines[i]);
        for (var j = 0; parts.length > 1 && j < parts.length; j++) if (fits(parts[j])) fine.push(parts[j]);
      }
      if (!fine.length) return false;
      var all = safeCheck(need.problem, fine);
      return !!(all && all.ok && all.firstWrong < 0 && all.firstUnreadable < 0 && all.state === 'complete');
    }
    var forms = need instanceof Array ? need : [need], want = {};
    for (i = 0; i < forms.length; i++) if (typeof forms[i] === 'string' && forms[i]) want[canon(forms[i])] = true;
    for (i = 0; i < okLines.length; i++) if (own(want, canon(okLines[i]))) return true;
    return false;
  }
  function needsMet(needs, okLines) {
    if (!(needs instanceof Array) || !needs.length) return false;
    for (var i = 0; i < needs.length; i++) if (!needMet(needs[i], okLines)) return false;
    return true;
  }
  // the highest step of the item's rubric that the correct lines reach: { id, credits } or null
  function bestStep(item, okLines, of) {
    var steps = (item.rubric && item.rubric.steps) || [], best = null;
    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      if (!st || !isInt(st.credits) || st.credits < 1) continue;
      var c = Math.min(of, st.credits);
      if ((!best || c > best.credits) && needsMet(st.needs, okLines)) best = { id: String(st.id), credits: c };
    }
    return best;
  }
  // the problem "carry on from this line": the engine then says whether later lines keep it and finish it. Only for
  // the plain kinds (solve a statement, simplify or factor an expression); null for the rest (a teacher would decide)
  function derive(P, line) {
    if (!P || !P.ok || !norm(line)) return null;
    var verb = P.kind === 'statement' ? 'Solve' : P.kind === 'expr' ? (P.verb === 'factor' ? 'Factor' : 'Simplify') : null;
    if (!verb) return null;
    var text = verb + ' ' + String(line).replace(/[.\s]+$/, '');
    if (P.round) { if (!P.round.words) return null; text += '. Round to ' + P.round.words + '.'; }
    return text;
  }
  // how a Rating Guide would count a mistake: the item's own rubric first, an unnamed slip on a graph problem as a
  // graphing error, else the catalog's errorType
  function typeOf(id, item, P, C) {
    var types = (item && item.rubric && item.rubric.types) || {};
    if (own(types, id) && has(C.errorTypes, types[id])) return types[id];
    if (P && P.kind === 'graph' && has(C.credit.graphFallback, id)) return 'graphing';
    var m = D.mistakeById(id);
    return m && has(C.errorTypes, m.errorType) ? m.errorType : 'computational';
  }

  // Step A1: on a question that says "Round to ...", the engine no longer finishes the work on a right answer that is
  // not written to the place (an exact value, more places than asked, a padded zero): the lines are fine, its state is
  // 'incomplete' with the message 'fin-round', and the result carries `unrounded: true`. For a rater that response is
  // complete with one rounding error, as it was while the engine still called it complete, so credit() reads it as
  // finished work left unrounded. (A data list's statistic has said 'fin-round' since Part 4, also while another
  // asked value is still missing: it does not carry the mark and earns what it did.)
  function unrounded(R) {
    return !!(R && R.ok && R.state === 'incomplete' && R.unrounded === true && R.problem && R.problem.round);
  }

  function credit(item, R, lines, opts) {
    var C = cfg(opts && opts.config), K = C.credit, tc = teacherOf(item);
    var total = item && isInt(item.credits) ? item.credits : 0, of = Math.max(0, total - tc.credits);
    var out = { earned: 0, of: of, credits: total, key: 'none', line: null, lines: [], errors: [], step: null, teacher: tc, decide: null,
      calculator: !!(item && item.calculator), finished: false };
    if (!item || item.type !== 'cr' || !R || !R.ok || !(R.lines instanceof Array)) return out;
    var P = R.problem, rubric = item.rubric || {}, i;
    lines = lines instanceof Array ? lines : R.lines.map(function (l) { return l.raw; });
    // a piece the teacher checks (an explanation) typed on the sheet: when the lines above the first flagged or
    // unreadable line are finished work by themselves, those lines are the response, and the rest is the teacher's
    var stop = R.firstWrong >= 0 && R.firstUnreadable >= 0 ? Math.min(R.firstWrong, R.firstUnreadable) : Math.max(R.firstWrong, R.firstUnreadable);
    // a line of words the engine reads as a note about the step ("both values check") counts the same way
    for (i = 0; i < R.lines.length && (stop < 0 || i < stop); i++) {
      if (R.lines[i] && R.lines[i].note === 'words') { stop = i; break; }
    }
    if (tc.checks.length && stop > 0 && !(opts && opts.head)) {
      var headLines = lines.slice(0, stop), hr = safeCheck(item.text, headLines, checkOpts(item));
      if (hr && hr.ok && hr.firstWrong < 0 && hr.firstUnreadable < 0 && (hr.state === 'complete' || unrounded(hr))) {
        var hc = credit(item, hr, headLines, { config: opts && opts.config, head: true });
        hc.after = stop + 1;
        return hc;
      }
    }
    // a line that only copies the question, or repeats a line already written, is not work
    var okLines = [], work = 0, written = 0, mine = 0, given = givenOf(item, P), seen = {}, cn, fresh;
    for (i = 0; i < R.lines.length; i++) {
      cn = norm(R.lines[i].raw) ? canon(R.lines[i].raw) : '';
      fresh = !!cn && !copies(given, cn) && !own(seen, cn);
      if (cn) { written++; seen[cn] = true; if (fresh) mine++; }
      if (R.lines[i].status === 'ok') { if (fresh) work++; okLines.push(R.lines[i].raw); }
      else if (R.lines[i].status === 'side') okLines.push(R.lines[i].raw);
    }
    if (!written) return out;
    var step = bestStep(item, okLines, of), floor = step ? step.credits : 0;
    var need = item.calculator ? 1 : isInt(rubric.work) && rubric.work > 0 ? rubric.work : K.workLines;
    // the level a rule gives, never less than a step of the item's rubric that the correct lines reached
    function end(key, earned) {
      out.key = key;
      out.earned = Math.max(0, Math.min(of, earned));
      if (step && floor > out.earned) { out.earned = floor; out.step = step.id; if (key !== 'unreadable') out.key = 'step'; }
      else if (step && key === 'step') out.step = step.id;
      return out;
    }
    // ---- no line flagged
    if (R.firstWrong < 0) {
      if (R.firstUnreadable >= 0) { out.line = R.firstUnreadable + 1; return end('unreadable', 0); }
      var unr = unrounded(R);
      if (R.state === 'complete' || unr) {
        out.finished = true;
        // asked to round: an exact value, or one with more places than asked, is one rounding error. The answer line is
        // the last line that checks out (a check or a note written under it is not the answer). Step A1b: the engine's
        // own word comes first. `unrounded` on the result: a right answer not written to the place. `rounded` on the
        // answer line: written to the place, whatever else the line holds ("x ≈ ±2.2", "2.5 ÷ 3 ≈ 0.83",
        // "5500(1.02)^6 ≈ 6194"), so no rounding error. With neither (the exact answer already at the place, a data
        // question, the engine's rule set back), notRounded() reads the value the line ends with.
        var li = R.lastOkIndex >= 0 && R.lines[R.lastOkIndex] && norm(R.lines[R.lastOkIndex].raw) ? R.lastOkIndex : -1;
        if (li < 0) for (i = 0; i < R.lines.length; i++) if (norm(R.lines[i].raw)) li = i;
        var left = !!(P && P.round && li >= 0) && (unr || (!R.lines[li].rounded && notRounded(R.lines[li].raw, P.round.place)));
        if (left && mine >= need) {
          out.line = li + 1; out.lines = [li + 1]; out.round = true;
          out.errors = [{ line: li + 1, mistake: K.roundMistake, type: 'rounding' }];
          return end('slip', of - K.each);
        }
        var shown = item.calculator || (rubric.full instanceof Array && rubric.full.length ? needsMet(rubric.full, okLines) : work >= need);
        return shown ? end('full', of) : end('answer-only', K.answerOnly);
      }
      // the answer to a story with no equation written: the answer with no work
      if (R.state === 'need-equation') return end('answer-only', K.answerOnly);
      return end(floor ? 'step' : 'none', 0);
    }
    // ---- a line flagged: the first slip, then every later line against the line before it (StepCheck.follows)
    var k = R.firstWrong, w = R.lines[k] || {}, first = D.pickMistake(R) || 'other';
    var slips = [{ index: k, mistake: first, type: typeOf(first, item, P, C), reason: w.reason || null, tags: (w.diag && w.diag.tags) || [] }];
    var prev = lines[k], last = k, f;
    out.line = k + 1;
    for (i = k + 1; i < lines.length; i++) {
      if (!norm(lines[i])) continue;
      // a side line (a true number line, or a true like-terms line such as 3x − 5x = −2x) is skipped, as the sheet does,
      // never counted as one more slip (Simplify review K14, C13)
      var sideOwn = P && P.raw ? safeCheck(P.raw, [lines[i]]) : null;
      if (sideOwn && sideOwn.ok && sideOwn.lines && sideOwn.lines[0] && sideOwn.lines[0].status === 'side') continue;
      try { f = S.follows(prev, lines[i], P); } catch (e) { f = null; }
      if (f !== true && f !== false) {
        // the engine cannot compare this line with the one before: the correct lines before the slip keep the step of
        // the rubric they reached; with no step reached there is no partial credit, a teacher would decide
        out.errors = errorsOf(slips); out.lines = linesOf(slips);
        if (step) return end('step', 0);
        out.decide = 'teacher'; out.key = 'teacher'; out.earned = 0;
        return out;
      }
      if (f === false) {
        var named = nameSlip(P, prev, lines[i]);
        slips.push({ index: i, mistake: named.mistake, type: typeOf(named.mistake, item, P, C), reason: named.reason, tags: named.tags });
      }
      prev = lines[i]; last = i;
    }
    out.errors = errorsOf(slips); out.lines = linesOf(slips);
    // is the last line finished work (on the student's own numbers)? The engine decides, from that line.
    var tail = slips[slips.length - 1], fin = null;
    if (tail.index === last && tail.type === 'rounding' && (tail.reason === 'rounding' || has(tail.tags, 'rounding-place'))) fin = true;   // a rounded answer, rounded another way
    else {
      var text = derive(P, lines[last]), dr = text ? safeCheck(text, [lines[last]]) : null;
      if (dr && dr.ok && dr.firstWrong < 0 && dr.firstUnreadable < 0) fin = dr.state === 'complete' || unrounded(dr);
    }
    if (fin === null) {
      if (step) return end('step', 0);
      out.decide = 'teacher'; out.key = 'teacher'; out.earned = 0;
      if (last === k) out.alone = true;   // nothing written after the flagged line: no "rest" to speak of
      return out;
    }
    if (!fin) return end(floor ? 'step' : 'none', 0);
    out.finished = true;
    // "appropriate work is shown, but ...": the response is complete; count the errors
    if (mine < need) return end('none', 0);
    var mech = 0, ideas = [];
    for (i = 0; i < slips.length; i++) {
      if (has(K.mechanical, slips[i].type)) mech++;
      else if (!has(ideas, slips[i].mistake)) ideas.push(slips[i].mistake);   // the same conceptual error twice counts once
    }
    var cap = own(K.cap, String(total)) ? K.cap[String(total)] : total, off = Math.min(mech * K.each, cap);
    if (!ideas.length) return end('slip', of - off);
    if (ideas.length > K.conceptualMax) return end('none', 0);
    return end('idea', Math.floor(total * K.conceptualShare) - tc.credits - off);
  }
  // the question's own math as a student would copy it: one equation or expression, or the equations of a system.
  // Nothing for a story (its text is never shown), for a list of data (putting it in order is work) or when the
  // engine's body is its own rewriting of the question (f(−2) filled in: writing that is work).
  function givenOf(item, P) {
    var out = {}, flat = function (t) { return norm(t).replace(/\s+/g, '').toLowerCase(); };
    if (!item || item.story || !P || typeof P.body !== 'string' || !P.body || typeof item.text !== 'string') return out;
    if (flat(item.text).indexOf(flat(P.body)) < 0) return out;
    var parts = canon(P.body).split('|');
    if (parts.length > 1 && P.kind !== 'system') return out;
    for (var i = 0; i < parts.length; i++) if (parts[i]) out[parts[i]] = true;
    return out;
  }
  function copies(given, cn) {
    var parts = cn.split('|'), any = false;
    for (var i = 0; i < parts.length; i++) { if (!parts[i]) continue; if (!own(given, parts[i])) return false; any = true; }
    return any;
  }
  // Was the answer line left unrounded? The value(s) the line ENDS WITH decide (Step A1b; before, any ±, / or ^
  // anywhere on the line read as "left unrounded", so "x ≈ ±2.2" and "2.5 ÷ 3 ≈ 0.83" lost a credit): each root of
  // "x ≈ ±2.2" or "x ≈ 0.56 or x ≈ −3.56", the right side of the last = or ≈ of "2.5 ÷ 3 ≈ 0.83" (the left side when
  // the letter is on the right: "2.2 = x"). A number written to the place is rounded, whatever stands before it. A
  // number with a digit past the place (or, to the nearest ten, not a whole ten), and a root, a fraction or a power
  // left as the value ("x = 11/3", "x = ±√5"), is not. Words on the line (a data question's "strong positive
  // association") say nothing either way.
  function notRounded(raw, place) {
    var t = norm(raw).replace(/~=|≈|≒/g, '='), d = place < 1 ? Math.round(-Math.log(place) / Math.LN10) : 0;
    var pieces = t.split(/\s*(?:,|;|\bor\b|\band\b)\s*|\s+[oy]\s+(?=[a-z]\s*=)/), i, j;
    for (i = 0; i < pieces.length; i++) {
      var sides = pieces[i].split('='), v = sides[sides.length - 1].replace(/^\s+|\s+$/g, '');
      if (sides.length > 1 && /^[a-z]$/.test(v)) v = sides[sides.length - 2].replace(/^\s+|\s+$/g, '');
      if (!v) continue;
      var decs = v.match(/\.\d+/g) || [];
      for (j = 0; j < decs.length; j++) if (decs[j].length - 1 > d) return true;
      var m = /^[+-]?\s*±?\s*(\d+(?:\.\d*)?|\.\d+)$/.exec(v);
      if (m) {
        var q = Number(m[1]) / place;
        if (Math.abs(q - Math.round(q)) > 1e-7 * Math.max(1, Math.abs(q))) return true;
        continue;
      }
      if (/sqrt|√|\/|\^|±/.test(v)) return true;
    }
    return false;
  }
  function errorsOf(slips) { return slips.map(function (s) { return { line: s.index + 1, mistake: s.mistake, type: s.type }; }); }
  function linesOf(slips) { return slips.map(function (s) { return s.index + 1; }); }
  // the name of a slip after the first one: the engine checks the line as the next step from the line before it
  function nameSlip(P, prev, line) {
    var text = derive(P, prev), r = text ? safeCheck(text, [line]) : null, id = null;
    if (r && r.ok && r.firstWrong === 0) { try { id = D.pickMistake(r); } catch (e) { id = null; } }
    var w = r && r.ok && r.lines[0] ? r.lines[0] : {};
    return { mistake: id || 'other', reason: w.reason || null, tags: (w.diag && w.diag.tags) || [] };
  }

  // message(result, opts) -> { key, params } | null: the sentence for a credit() result. opts.when 'now' (the default,
  // while the student can still fix the line: "... Fix line 3 to earn both.") or 'after' (looking back: "This would
  // likely earn 3 of 4 credits: line 3 has one slip."). teacherLine(result) -> the "your teacher checks this" line.
  function message(res, opts) {
    if (!res) return null;
    var C = cfg(opts && opts.config), after = !!(opts && opts.when === 'after');
    var p = { earned: res.earned, of: res.of, n: res.line, all: res.of };
    if (res.key === 'unreadable') return null;
    if (res.key === 'teacher') return { key: after ? 'rg-after-teacher' : res.alone ? 'rg-msg-teacher-alone' : 'rg-msg-teacher', params: p };
    // finished work with the teacher's piece typed under it: "your work above line 4 would earn all 3 credits"
    if (res.key === 'full' && !after && isInt(res.after)) return { key: 'rg-msg-full-above', params: { earned: res.earned, of: res.of, n: res.after, all: res.of } };
    if (res.key === 'full') return { key: after ? 'rg-after-full' : 'rg-msg-full', params: p };
    if (after) {
      if ((res.key === 'slip' || res.key === 'idea') && res.errors.length === 1 && !res.round) return { key: 'rg-after-one', params: p };
      return { key: 'rg-after-likely', params: p };
    }
    if (res.key === 'answer-only') return { key: 'rg-msg-answer-only', params: p };
    if (res.round && res.earned > 0) return { key: 'rg-msg-round', params: p };   // a right answer left unrounded: nothing to fix, only to round
    if (res.line === null) return { key: res.earned > 0 ? 'rg-msg-step' : 'rg-msg-none', params: p };
    if (res.earned <= 0) return { key: 'rg-msg-fix-go', params: p };
    if (res.key === 'step') return { key: 'rg-msg-step-fix', params: p };
    if (res.errors.length > 1) return { key: 'rg-msg-fix-first', params: p };
    return { key: res.of === C.messages.bothAt ? 'rg-msg-fix-both' : 'rg-msg-fix-all', params: p };
  }
  function teacherLine(res) {
    if (!res || !res.teacher || !res.teacher.credits) return null;
    return { key: res.teacher.credits === 1 ? 'rg-msg-teacher-checks-one' : 'rg-msg-teacher-checks', params: { n: res.teacher.credits },
      ids: res.teacher.checks.map(function (c) { return c.id; }) };
  }

  // ------------------------------------------------------------------ the practice set
  function mids() {
    var cats = (GM && GM.config && GM.config.regents && GM.config.regents.categories) || CONFIG.game.regents.categories, out = {}, k;
    for (k in cats) if (own(cats, k)) out[k] = (cats[k][0] + cats[k][1]) / 2;
    return out;
  }
  // set({ items, seed, statusOf, mixAll, setNumber, config }) -> { items, slots, count, credits, setNumber, six, mixAll, autoMix, short, grid }
  function set(opts) {
    opts = opts || {};
    var C = cfg(opts.config), M = C.set, all = opts.items || [], n = Math.max(1, Math.floor(Number(opts.setNumber) || 1));
    var r = stream(hash('set:' + (opts.seed == null ? 1 : opts.seed) + ':' + n)), mid = mids(), order = Object.keys(mid).sort();
    var statusOf = typeof opts.statusOf === 'function' ? opts.statusOf : null, mixAll = !!opts.mixAll || !statusOf;
    var sixTurn = M.sixEvery > 0 && n % M.sixEvery === 0, used = {}, usedSkill = {}, i;
    var pool = { mc: [], two: [], four: [], six: [] };
    for (i = 0; i < all.length; i++) {
      var it = all[i], sl = slotOf(it);
      if (!sl || !it.id || !(it.skills instanceof Array) || !it.skills.length || !own(mid, it.category)) continue;
      if (!mixAll && !has(M.from, statusOf(it.skills[0]))) continue;
      pool[sl].push(it);
    }
    // one slot: a category by the midpoints (among those with an item left), then a skill (one not in the set yet
    // when there is one), then an item
    function draw(kind) {
      var cand = pool[kind].filter(function (x) { return !used[x.id]; });
      if (!cand.length) return null;
      var byCat = {}, cats = [], sum = 0, j;
      cand.forEach(function (x) { (byCat[x.category] = byCat[x.category] || []).push(x); });
      for (j = 0; j < order.length; j++) if (byCat[order[j]]) { cats.push(order[j]); sum += mid[order[j]]; }
      var cat = null, at = r() * sum, acc = 0;
      for (j = 0; j < cats.length; j++) { acc += mid[cats[j]]; if (at < acc) { cat = cats[j]; break; } }
      if (!cat) cat = cats[cats.length - 1];
      var skills = [], fresh = [];
      byCat[cat].forEach(function (x) { if (!has(skills, x.skills[0])) skills.push(x.skills[0]); });
      skills.sort();
      fresh = skills.filter(function (id) { return !usedSkill[id]; });
      var skill = pickOne(fresh.length ? fresh : skills, r);
      var mine = byCat[cat].filter(function (x) { return x.skills[0] === skill; });
      return pickOne(mine, r);
    }
    function take(item) { used[item.id] = true; usedSkill[item.skills[0]] = true; }
    var want = [], slots = [];
    for (i = 0; i < M.mc; i++) want.push('mc');
    for (i = 0; i < M.two; i++) want.push('two');
    for (i = 0; i < M.four; i++) want.push(sixTurn ? 'six' : 'four');
    var six = false;
    for (i = 0; i < want.length; i++) {
      var kind = want[i], got = draw(kind);
      if (!got && kind === 'six') { kind = 'four'; got = draw(kind); }   // no six-credit item left: the four-credit one stays
      if (!got) continue;
      if (kind === 'six') six = true;
      take(got);
      slots.push({ kind: kind, item: got });
    }
    // at least `minGrid` items on the grid. When the draw gave too few: a grid skill, picked evenly among the unused
    // grid items of the kinds in the set's other slots, then an item of that skill, in the place of one slot of its
    // kind. (Swapping the last slot for a grid item of its own category made the four-credit question one of the same
    // few grid questions in about four sets of five.)
    function gridCount() { return slots.filter(function (s) { return isGrid(s.item); }).length; }
    while (gridCount() < M.minGrid) {
      var open = [], gridItems = [], gskills = [];
      for (i = 0; i < slots.length; i++) if (!isGrid(slots[i].item)) open.push(i);
      open.forEach(function (ix) {
        pool[slots[ix].kind].forEach(function (x) { if (isGrid(x) && !used[x.id] && !has(gridItems, x)) gridItems.push(x); });
      });
      if (!gridItems.length) break;
      gridItems.forEach(function (x) { if (!has(gskills, x.skills[0])) gskills.push(x.skills[0]); });
      gskills.sort();
      var gs = pickOne(gskills, r), swap = pickOne(gridItems.filter(function (x) { return x.skills[0] === gs; }), r), sk = slotOf(swap);
      var spot = pickOne(open.filter(function (ix) { return slots[ix].kind === sk; }), r);
      delete used[slots[spot].item.id];
      take(swap);
      slots[spot] = { kind: sk, item: swap };
    }
    // too few questions from the student's own skills (fewer than `minItems`): the set mixes in every topic by itself,
    // and says so (`autoMix`: the page shows one kind line and the switch as on)
    if (!mixAll && isInt(M.minItems) && slots.length < M.minItems) {
      var wide = set({ items: all, seed: opts.seed, mixAll: true, setNumber: n, config: opts.config });
      wide.autoMix = true;
      return wide;
    }
    var credits = 0;
    slots.forEach(function (s) { credits += s.item.credits; });
    return {
      autoMix: false,
      items: slots.map(function (s) { return s.item; }),
      slots: slots.map(function (s) { return { kind: s.kind, id: s.item.id, part: s.item.part, credits: s.item.credits, category: s.item.category, skill: s.item.skills[0], grid: isGrid(s.item) }; }),
      count: slots.length, credits: credits, setNumber: n, six: six, mixAll: !!opts.mixAll, short: slots.length < want.length, grid: gridCount()
    };
  }

  // ------------------------------------------------------------------ one set as a state machine
  // init(set) -> the record of one set: ids, counts and booleans only (never an item's words or a student's line)
  function init(theSet) {
    var items = (theSet && theSet.items) || [];
    var st = { v: VERSION, setNumber: (theSet && theSet.setNumber) || 1, mixAll: !!(theSet && theSet.mixAll), six: !!(theSet && theSet.six),
      at: 0, phase: items.length ? 'item' : 'done', stopped: false, items: [] };
    for (var i = 0; i < items.length; i++) {
      var it = items[i], tc = teacherOf(it), mcItem = it.type === 'mc';
      st.items.push({
        id: String(it.id), part: it.part, type: mcItem ? 'mc' : 'cr', credits: it.credits, of: Math.max(0, it.credits - tc.credits), teacher: tc.credits,
        skill: it.skills && it.skills.length ? String(it.skills[0]) : null, grid: isGrid(it), calculator: !!it.calculator,
        choices: mcItem ? (it.choices || []).map(function (c) { return c && c.mistake ? String(c.mistake) : null; }) : null,
        tries: 0, first: null, right: false, earned: 0, key: null, line: null, decide: false, passed: false, mistakes: []
      });
    }
    return st;
  }
  function addOnce(list, x) { if (x && list.indexOf(x) < 0) list.push(x); }
  // step(state, event) -> { state, effects }. Events:
  //   { type: 'pick', choice }      a multiple-choice pick (the index in the item's choices)
  //   { type: 'checked', credit }   a check of a constructed-response item, with credit()'s result
  //   { type: 'next' }              on to the next item (the last one ends the set)
  //   { type: 'stop' }              stop for now: the end screen, with what was done
  //   { type: 'keep-going' }        from the end screen: back to the first item not passed yet, or a new set
  // An event that does not fit (a pick on a constructed-response item, anything after the end) changes nothing.
  function step(state, ev) {
    var st = copy(state), fx = [];
    if (!st || !(st.items instanceof Array) || !ev || typeof ev.type !== 'string') return { state: st, effects: fx };
    var cur = st.phase === 'item' ? st.items[st.at] : null;
    if (ev.type === 'pick') {
      if (!cur || cur.type !== 'mc' || cur.right || !isInt(ev.choice) || ev.choice < 0 || ev.choice >= cur.choices.length) return { state: st, effects: fx };
      var firstTry = cur.tries === 0, mistake = cur.choices[ev.choice], right = mistake === null;
      cur.tries++;
      if (firstTry) cur.first = right ? cur.of : 0;
      if (right) { cur.right = true; cur.key = firstTry ? 'full' : 'later'; if (firstTry) cur.earned = cur.of; }
      else { cur.key = 'missed'; addOnce(cur.mistakes, mistake); }
      fx.push({ type: 'mc', id: cur.id, choice: ev.choice, right: right, firstTry: firstTry, counts: right && firstTry, mistake: right ? null : mistake, earned: cur.earned, of: cur.of });
      if (right && firstTry) fx.push({ type: 'earned', id: cur.id, credits: cur.earned });
      return { state: st, effects: fx };
    }
    if (ev.type === 'checked') {
      var c = ev.credit;
      if (!cur || cur.type !== 'cr' || !c || !isInt(c.earned)) return { state: st, effects: fx };
      var got = Math.max(0, Math.min(cur.of, c.earned)), was = cur.earned;
      cur.tries++;
      if (cur.first === null) cur.first = got;
      // nothing is taken away: the item keeps the most credits a check showed, and the line and key of that check
      if (got >= cur.earned) { cur.earned = got; cur.key = typeof c.key === 'string' ? c.key : null; cur.line = isInt(c.line) ? c.line : null; cur.decide = c.decide === 'teacher' && got === 0; }
      // the mistakes the engine named on this item (a slip it could not name is not a mistake to list)
      (c.errors || []).forEach(function (e) { if (e && typeof e.mistake === 'string' && e.mistake !== 'other') addOnce(cur.mistakes, e.mistake); });
      fx.push({ type: 'credit', id: cur.id, earned: got, best: cur.earned, of: cur.of, key: typeof c.key === 'string' ? c.key : null, line: isInt(c.line) ? c.line : null, decide: c.decide === 'teacher' ? 'teacher' : null, teacher: cur.teacher });
      if (cur.earned === cur.of && was < cur.of) fx.push({ type: 'earned', id: cur.id, credits: cur.earned });
      return { state: st, effects: fx };
    }
    if (ev.type === 'next') {
      if (!cur) return { state: st, effects: fx };
      cur.passed = true;
      var nx = st.at + 1;
      while (nx < st.items.length && st.items[nx].passed) nx++;
      if (nx >= st.items.length) {
        // items passed over while the set was stopped come first; with none left, the end
        var left = firstLeft(st);
        if (left < 0) { st.phase = 'done'; st.stopped = false; fx.push({ type: 'end', stopped: false }); }
        else { st.at = left; fx.push({ type: 'show', index: left, id: st.items[left].id }); }
      } else { st.at = nx; fx.push({ type: 'show', index: nx, id: st.items[nx].id }); }
      return { state: st, effects: fx };
    }
    if (ev.type === 'stop') {
      if (st.phase !== 'item') return { state: st, effects: fx };
      st.phase = 'done'; st.stopped = firstLeft(st) >= 0;
      fx.push({ type: 'end', stopped: st.stopped });
      return { state: st, effects: fx };
    }
    if (ev.type === 'keep-going') {
      if (st.phase !== 'done') return { state: st, effects: fx };
      var back = firstLeft(st);
      if (back >= 0) { st.phase = 'item'; st.stopped = false; st.at = back; fx.push({ type: 'show', index: back, id: st.items[back].id }); }
      else fx.push({ type: 'new-set', setNumber: st.setNumber + 1 });
      return { state: st, effects: fx };
    }
    return { state: st, effects: fx };
  }
  function firstLeft(st) { for (var i = 0; i < st.items.length; i++) if (!st.items[i].passed) return i; return -1; }
  // an item counts toward the totals once the student tried it or passed it
  function counted(it) { return it.tries > 0 || it.passed; }
  function totals(st) {
    var t = { earned: 0, of: 0, teacher: 0, tried: 0, counted: 0, decide: 0 };
    st.items.forEach(function (it) {
      if (!counted(it)) return;
      t.counted++; t.earned += it.earned; t.of += it.of; t.teacher += it.teacher;
      if (it.tries > 0) t.tried++;
      if (it.decide) t.decide++;
    });
    return t;
  }
  function view(state) {
    var st = state || { items: [], phase: 'done', at: 0 }, t = totals(st), cur = st.phase === 'item' ? st.items[st.at] : null, left = 0;
    st.items.forEach(function (it) { if (!it.passed) left++; });
    return {
      phase: st.phase, stopped: !!st.stopped, count: st.items.length, index: cur ? st.at : -1, number: cur ? st.at + 1 : 0, left: left,
      id: cur ? cur.id : null, type: cur ? cur.type : null, part: cur ? cur.part : null, credits: cur ? cur.credits : 0, of: cur ? cur.of : 0,
      teacher: cur ? cur.teacher : 0, grid: cur ? cur.grid : false, calculator: cur ? cur.calculator : false,
      tries: cur ? cur.tries : 0, right: cur ? cur.right : false, earned: cur ? cur.earned : 0, key: cur ? cur.key : null,
      canPick: !!cur && cur.type === 'mc' && !cur.right, last: !!cur && left <= 1, setNumber: st.setNumber, six: !!st.six, mixAll: !!st.mixAll,
      earnedSoFar: t.earned, ofSoFar: t.of
    };
  }
  function byPart(st) {
    var parts = {}, out = [];
    st.items.forEach(function (it) {
      var p = parts[it.part] = parts[it.part] || { part: it.part, items: 0, tried: 0, earned: 0, of: 0, teacher: 0 };
      p.items++;
      if (!counted(it)) return;
      if (it.tries > 0) p.tried++;
      p.earned += it.earned; p.of += it.of; p.teacher += it.teacher;
    });
    Object.keys(parts).sort().forEach(function (k) { out.push(parts[k]); });
    return out;
  }
  // the skills behind the missed credits: each item's main skill, then the home skill of each mistake seen on it;
  // the most credits missed first. -> [{ id, missed }]
  function missedSkills(st) {
    var by = {}, order = [];
    st.items.forEach(function (it) {
      var missed = it.of - it.earned;
      if (!counted(it) || missed <= 0) return;
      var ids = [];
      addOnce(ids, it.skill);
      it.mistakes.forEach(function (m) { var home = null; try { home = D.skillOfMistake(m); } catch (e) { home = null; } addOnce(ids, home); });
      ids.forEach(function (id) { if (!own(by, id)) { by[id] = 0; order.push(id); } by[id] += missed; });
    });
    return order.map(function (id, i) { return { id: id, missed: by[id], at: i }; })
      .sort(function (a, b) { return b.missed - a.missed || a.at - b.at; })
      .map(function (x) { return { id: x.id, missed: x.missed }; });
  }
  // ending(state): what the end screen shows, in its order. `earned`: the items that earned credit (first on the
  // screen); `practice`: the skills to practice (ids; each opens on the tree); `byPart`: behind "See credits by part";
  // `lines`: the sentences ({ key, params }): "You earned 8 of 20 credits. On recent Regents, about 1 in 3 credits was
  // enough to pass." and "Partial work earns credits too. Write what you can on every part." Never a scale score.
  function ending(state, opts) {
    var C = cfg(opts && opts.config), st = state || { items: [] }, t = totals(st), left = 0;
    st.items.forEach(function (it) { if (!it.passed) left++; });
    var skills = missedSkills(st).slice(0, C.messages.endSkills).map(function (x) { return x.id; });
    var lines = [{ key: 'rg-end-credits', params: { earned: t.earned, of: t.of, one: C.passLine.about.one, outOf: C.passLine.about.outOf } }, { key: 'rg-end-partial', params: {} }];
    if (t.teacher) lines.push({ key: t.teacher === 1 ? 'rg-end-teacher-one' : 'rg-end-teacher', params: { n: t.teacher } });
    if (t.decide) lines.push({ key: t.decide === 1 ? 'rg-end-decide-one' : 'rg-end-decide', params: { n: t.decide } });
    return {
      earned: st.items.filter(function (it) { return counted(it) && it.earned > 0; }).map(function (it) { return { id: it.id, part: it.part, earned: it.earned, of: it.of }; }),
      practice: skills,
      byPart: byPart(st),
      total: { earned: t.earned, of: t.of }, teacher: t.teacher, decide: t.decide,
      passLine: { share: C.passLine.share, one: C.passLine.about.one, outOf: C.passLine.about.outOf },
      lines: lines, stopped: !!st.stopped, left: left, setNumber: st.setNumber || 1
    };
  }
  // teacherSummary(state): the row for the hand-off card's Details and the tutor view. Ids, counts and booleans only.
  // `share`: the set's credits as a percent, next to `passShare` (35): a rough guide from one short set (`guide`).
  function teacherSummary(state, opts) {
    var C = cfg(opts && opts.config), st = state || { items: [] }, t = totals(st), mcRight = 0, mcTried = 0, times = {}, order = [];
    st.items.forEach(function (it) {
      if (it.type === 'mc' && it.tries > 0) { mcTried++; if (it.first === it.of && it.of > 0) mcRight++; }
      if (!counted(it)) return;
      it.mistakes.forEach(function (m) { if (!own(times, m)) { times[m] = 0; order.push(m); } times[m]++; });
    });
    return {
      setNumber: st.setNumber || 1, mixAll: !!st.mixAll, six: !!st.six, stopped: !!st.stopped, done: st.phase === 'done',
      items: st.items.length, tried: t.tried,
      byPart: byPart(st),
      credits: { earned: t.earned, of: t.of }, teacherChecks: t.teacher, decide: t.decide,
      firstTry: { right: mcRight, of: mcTried },
      skills: missedSkills(st),
      mistakes: order.map(function (m) { return { id: m, times: times[m] }; }),
      share: t.of > 0 ? Math.round(t.earned / t.of * 100) : null, passShare: C.passLine.share, guide: 'rough-guide-one-short-set'
    };
  }

  // ------------------------------------------------------------------ the item format, checked with the engine
  var BANNED = /\b(wrong|incorrect|failed|tests?|scores?)\b/i, BANNED_ES = /\b(prueba|pruebas|examen|exámenes|nota|notas|calificación|calificaciones|puntaje|puntajes)\b/i;
  // validate(item, { skills, gridFrame, config }) -> a list of short English strings saying what is off ([] when the
  // item keeps every rule). skills: data/skills.json (for the ids and the category); gridFrame: StepCheckVisuals.gridFrame
  // (for `kind`); either may be left out, and that rule is then not checked.
  function validate(item, deps) {
    deps = deps || {};
    var C = cfg(deps.config), bad = [], i, r, P;
    function no(what) { bad.push(String((item && item.id) || '?') + ': ' + what); }
    if (!isObj(item)) return ['?: not an item'];
    if (typeof item.id !== 'string' || !/^rg-[a-z0-9-]+$/.test(item.id)) no('id must start with rg- (lower-case letters, digits, dashes)');
    var part = C.parts[item.part];
    if (!part) no('part must be 1, 2, 3 or 4');
    else {
      if (item.type !== part.type) no('part ' + item.part + ' is type ' + part.type);
      if (item.credits !== part.credits) no('part ' + item.part + ' has ' + part.credits + ' credits');
    }
    if (!(item.skills instanceof Array) || item.skills.length < 1 || item.skills.length > 4) no('skills: 1 to 4 ids');
    else if (deps.skills) {
      var byId = {};
      deps.skills.forEach(function (s) { byId[s.id] = s; });
      item.skills.forEach(function (id) { if (!byId[id]) no('unknown skill ' + id); });
      var main = byId[item.skills[0]], cat = main ? GM.category(main) : null;
      if (main && (main.unit === CONFIG.roots || /\[enrichment\]\s*$/.test(main.name) || !cat)) no('the main skill must be an Algebra I skill with an AI- standard');
      else if (main && cat !== item.category) no('category should be ' + cat);
    }
    if (!has(['N', 'A', 'F', 'S'], item.category)) no('category must be N, A, F or S');
    if (item.kind !== 'plain' && item.kind !== 'graph') no('kind must be plain or graph');
    if (typeof item.text !== 'string' || !item.text) no('text is missing');
    if (typeof item.template !== 'string' || !item.template) no('template is missing');
    if (!isInt(item.seed)) no('seed must be a whole number');
    if ((item.story == null) !== (item.storyEs == null)) no('story and storyEs go together');
    if ((item.tasks == null) !== (item.tasksEs == null) || (item.tasks && (!(item.tasks instanceof Array) || !(item.tasksEs instanceof Array) || item.tasks.length !== item.tasksEs.length))) no('tasks and tasksEs go together, the same length');
    var en = [item.story].concat(item.tasks || []), es = [item.storyEs, item.textEs].concat(item.tasksEs || []);
    (item.choices || []).forEach(function (c) { if (c) { en.push(c.text); es.push(c.textEs); } });
    en.forEach(function (t) { if (typeof t === 'string' && BANNED.test(t)) no('a banned word in: ' + t); });
    es.forEach(function (t) { if (typeof t === 'string' && BANNED_ES.test(t)) no('a banned word in: ' + t); });
    P = typeof item.text === 'string' ? (function () { try { return S.analyzeProblem(item.text); } catch (e) { return null; } }()) : null;
    if (!P || !P.ok) { no('the engine cannot read text'); return bad; }
    if (deps.gridFrame && (item.kind === 'plain' || item.kind === 'graph')) {
      var gf = null;
      try { gf = deps.gridFrame(P); } catch (e2) { gf = null; }
      if (!!(gf && gf.ok) !== (item.kind === 'graph')) no('kind should be ' + (gf && gf.ok ? 'graph' : 'plain') + ' (the grid ' + (gf && gf.ok ? 'shows' : 'does not show') + ' for this text)');
    }
    var copts = checkOpts(item);
    if (item.type === 'mc') {
      var ch = item.choices, keys = 0, seen = {};
      if (!(ch instanceof Array) || ch.length !== 4) { no('choices: exactly 4'); return bad; }
      for (i = 0; i < ch.length; i++) {
        var c = ch[i];
        if (!isObj(c) || typeof c.text !== 'string' || !c.text || typeof c.line !== 'string' || !c.line) { no('choice ' + (i + 1) + ': text and line'); continue; }
        var cn = norm(c.text).replace(/\s+/g, '');
        if (seen[cn]) no('choice ' + (i + 1) + ' repeats another choice');
        seen[cn] = true;
        r = safeCheck(item.text, [c.line], copts);
        if (c.mistake === null) {
          keys++;
          if (!r || !r.ok || r.firstWrong >= 0 || r.state !== 'complete') no('choice ' + (i + 1) + ': the right choice is not finished work for the engine');
        } else {
          var cm = typeof c.mistake === 'string' ? D.mistakeById(c.mistake) : null;
          if (!cm || cm.id !== c.mistake || c.mistake === 'other') { no('choice ' + (i + 1) + ': mistake must be a catalog id (not other)'); continue; }
          var named = r && r.ok && r.firstWrong === 0 ? D.pickMistake(r) : null;
          if (named !== c.mistake) no('choice ' + (i + 1) + ': the engine ' + (named ? 'names ' + named : 'does not flag the line') + ', not ' + c.mistake);
          if (norm(c.text) !== norm(c.line)) {
            // the choice shown is where that line leads: it keeps the line, or the engine cannot compare (then the
            // choice itself must not be right)
            var fl = null, rr = safeCheck(item.text, [c.text], copts);
            try { fl = S.follows(c.line, c.text, P); } catch (e3) { fl = null; }
            if (fl === false) no('choice ' + (i + 1) + ': the text does not follow from its line');
            if (rr && rr.ok && rr.firstWrong < 0 && rr.state === 'complete') no('choice ' + (i + 1) + ': the text is a right answer');
          }
        }
      }
      if (keys !== 1) no('exactly one choice has mistake null');
      return bad;
    }
    if (item.type !== 'cr') return bad;
    var sol = item.solution;
    if (typeof item.calculator !== 'boolean') no('calculator must be true or false');
    if (!(item.teacherChecks instanceof Array)) no('teacherChecks must be a list (it may be empty)');
    if (!isObj(item.rubric)) no('rubric must be an object (it may be empty)');
    if (!(sol instanceof Array) || !sol.length) { no('solution is missing'); return bad; }
    if (!item.calculator && sol.length < 2) no('solution: at least 2 lines unless calculator is true');
    var tc = teacherOf(item), of = (item.credits || 0) - tc.credits, ids = {};
    (item.teacherChecks || []).forEach(function (t) {
      if (!isObj(t) || !has(C.teacherChecks, t.id) || !isInt(t.credits) || t.credits < 1) no('teacherChecks: { id: ' + C.teacherChecks.join(' | ') + ', credits: 1 or more }');
    });
    if (of < 1) no('teacherChecks take every credit');
    r = safeCheck(item.text, sol, copts);
    if (!r || !r.ok || r.firstWrong >= 0 || r.firstUnreadable >= 0 || r.state !== 'complete') { no('the solution is not finished work for the engine'); return bad; }
    var rub = isObj(item.rubric) ? item.rubric : {}, okLines = r.lines.filter(function (l) { return l.status === 'ok' || l.status === 'side'; }).map(function (l) { return l.raw; });
    if (rub.work !== undefined && (!isInt(rub.work) || rub.work < 1)) no('rubric.work: a whole number, 1 or more');
    if (rub.full !== undefined && !(rub.full instanceof Array && rub.full.length && needsMet(rub.full, okLines))) no('rubric.full is not met by the solution');
    if (rub.steps !== undefined && !(rub.steps instanceof Array)) no('rubric.steps must be a list');
    (rub.steps instanceof Array ? rub.steps : []).forEach(function (st, n) {
      if (!isObj(st) || typeof st.id !== 'string' || !st.id) { no('step ' + (n + 1) + ': id'); return; }
      if (ids[st.id]) no('step id ' + st.id + ' is used twice');
      ids[st.id] = true;
      if (!isInt(st.credits) || st.credits < 1 || st.credits > of) no('step ' + st.id + ': credits from 1 to ' + of);
      if (!needsMet(st.needs, okLines)) no('step ' + st.id + ': the solution does not meet its needs');
    });
    Object.keys(rub.types || {}).forEach(function (id) {
      var m = D.mistakeById(id);
      if (!m || m.id !== id) no('rubric.types: unknown mistake ' + id);
      if (!has(C.errorTypes, rub.types[id])) no('rubric.types: ' + id + ' must be one of ' + C.errorTypes.join(', '));
    });
    var full = credit(item, r, sol, { config: deps.config });
    if (full.key !== 'full' || full.earned !== of) no('the solution does not earn full credit (' + full.key + ', ' + full.earned + ' of ' + of + ')');
    return bad;
  }

  return {
    version: VERSION, offered: offered, checkOpts: checkOpts, set: set, mc: mc, choiceOrder: choiceOrder, credit: credit, message: message, teacherLine: teacherLine,
    init: init, step: step, view: view, ending: ending, teacherSummary: teacherSummary, validate: validate,
    passLine: function (opts) { return copy(cfg(opts && opts.config).passLine); },
    classProblem: function (opts) { return cfg(opts && opts.config).classProblem; },
    errorType: function (id, item, P, opts) { return typeOf(id, item || null, P || null, cfg(opts && opts.config)); },
    canon: canon, config: CONFIG.regents
  };
}));
