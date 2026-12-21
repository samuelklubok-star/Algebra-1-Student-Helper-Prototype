/*
 * Algebra Step Checker: "I get lost here" (the owner's request of December 21, 2026: "when a student looks for sample
 * work, they can click on the line where they get lost and stop understanding").
 *
 * Every step line of a worked example card (src/app.js exampleCard: "See an example", the hint ladder's example, the
 * door's example, "What's next?" level 4, the Learn step of "Today's session" and a teacher link's example) is a
 * button. Pressing line n opens one small panel under it with MORE than the card already says (the card shows the line,
 * its move and its why). This module works out what goes in that panel, as plain data; src/app.js draws it.
 *
 *   tokens(text) -> [{ text, kind: 'space' | 'term' | 'op' }]: a line as written, cut into terms ("3x", "x^2", "−4" when
 *       the sign is not between two terms, "2√5"), signs and brackets, and the spaces between them (they join back)
 *   diff(a, b, opts) -> { before: [{ text, changed }], after: [{ text, changed }], beforeParts: [texts], afterParts:
 *       [texts] } or null (a line too long to compare: more than `maxTokens` terms and signs). A token diff (the longest
 *       common run of tokens, compared as written: − and -, ·, × and * alike): in `before` the tokens that are not in
 *       the next line are marked, in `after` the tokens that are new. The pieces join back to display(a) and display(b).
 *   display(text, lang) -> the line as the page shows it (≤ ≥ ±, · for *, √( for sqrt(, a real minus; on the Spanish
 *       page "or" between two answers reads "o" and "and" reads "y", as src/app.js esWords does)
 *   wordy(text) -> true for a line of words ("rational", "the fee paid once"): no token diff for it
 *   problemMath(text) -> the math of a problem as written ("Solve 4x + 3 = x + 15" -> "4x + 3 = x + 15", "Evaluate 3x +
 *       2 for x = 4" -> "3x + 2"), or null (a problem in words: a story, a table, a question about data)
 *   stepsOf(ex, P) -> [{ line, lineEs, move }]: an example's steps with a move each (a template example's lines are
 *       plain strings: each gets the move src/steps.js moveTaken is sure of, else the example's own move)
 *   plainOf(move, lang) -> the move said another way (data/moves.json `plain` / `plainEs`), or null
 *   parts(ex, i, opts) -> what the panel for step i (0-based) shows, in the config's order, only the parts that apply:
 *       { ok: true, n, move, title: { key, params }, order: [...],
 *         from: { before: { tag, line, pieces, parts }, after: { ... } } | null   (a: the line before and this line)
 *         plain: text | null                                                     (b: the move said another way)
 *         picture: { vis, problem } | null                                       (c: src/steps.js visual() of the move on
 *                    the line before, as written in the example; the page draws it and runs its leak guard, vzSafe)
 *         same: { problem, story, steps, point, move } | null }                  (d: src/steps.js example() of the move
 *                    with other numbers, finished by the engine, never the student's numbers or answer)
 *       opts: { lang, against: [P | { problem: P, leak }] (every student problem open now: every word of the panel goes
 *       through StepCheck.leakCheck against each, in English and Spanish), words(key, params) -> [the sentence in each
 *       language] (the template's own sentences, for the guard), config (overrides the `lost` section), seed }.
 *       A part whose words do not pass the guard is left out, never shown changed.
 *   step(state, event) -> state: the visit's record (memory only). Events: { type: 'open', key, move, where } (a line
 *       pressed; one row per example line, however often it is pressed), { type: 'helps', key } ("That helps"),
 *       { type: 'still', key } ("I'm still lost"). The rows hold move ids, where the example was and two yes / no
 *       answers; the key (the example and its line) never leaves the module's state.
 *   teacherSummary(state) -> { lines, helps, still, moves: [{ move, n, helps, still, where: [...] }] } (most first)
 *   clause(summary, nameOf) -> one English clause for the hand-off card's Details, or '' when nothing was pressed
 *
 * Every number and switch is the `lost` section of src/steps-config.js (on, where, parts, maxTokens, same). Pressing a
 * line is never help and never progress: the worked example on screen already counted (src/app.js noteHelp).
 * UMD (window.StepCheckLost). Plain ES5. No DOM, storage, clock or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), require('./steps.js'), function () { return require('./steps-config.js'); }, function () { return require('../data/moves.json'); });
  } else {
    root.StepCheckLost = factory(root.StepCheck, root.StepCheckSteps, function () { return root.StepCheckStepsConfig; }, function () { return root.StepCheckMoves; });
  }
}(typeof self !== 'undefined' ? self : this, function (S, NX, getConfig, getMoves) {
  'use strict';

  var DEFAULTS = { on: true, where: ['example', 'hint', 'door', 'next', 'learn', 'link'], parts: ['from', 'plain', 'picture', 'same'], maxTokens: 60, same: { tries: 3, maxSteps: 5 } };
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (own(base, k)) out[k] = base[k];
    if (over) for (k in over) if (own(over, k)) out[k] = over[k] && typeof over[k] === 'object' && !(over[k] instanceof Array) && base[k] && typeof base[k] === 'object' ? merge(base[k], over[k]) : over[k];
    return out;
  }
  function config(over) {
    var c = null;
    try { c = typeof getConfig === 'function' ? getConfig() : null; } catch (e) { c = null; }
    return merge(merge(DEFAULTS, c && c.lost), over);
  }
  function moves() { var m = null; try { m = typeof getMoves === 'function' ? getMoves() : null; } catch (e) { m = null; } return m || []; }
  function moveById(id) { var list = moves(); for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  // ------------------------------------------------------------- the line as shown, and its tokens
  function display(text, lang) {
    var s = String(text == null ? '' : text).replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\+\/-/g, '±').replace(/\*\*/g, '^').replace(/\*/g, '·').replace(/sqrt\(/g, '√(');
    // a hyphen is a minus, except inside a word ("five-number"), as the page's mathNodes reads it
    s = s.replace(/-/g, function (m, i) { return /[A-Za-z]/.test(s.charAt(i - 1)) && /^[A-Za-z]{3,}(?![0-9^(])/.test(s.slice(i + 1)) ? '-' : '−'; });
    if (lang === 'es') {
      s = s.replace(/(\s)or(?=\s)/g, '$1o');
      if (!/(^|[^A-Za-z])y(?![A-Za-z])/.test(s)) s = s.replace(/(\s)and(?=\s)/g, '$1y');
    }
    return s;
  }
  var TERM = /[0-9A-Za-z.√²³¹⁰⁴⁵⁶⁷⁸⁹_ÁÉÍÓÚáéíóúñÑü]/;
  var SIGN = /[−\-+±]/;
  // a sign is part of the number or term after it when no term comes before it ("−4", "(−2)", "= −3", "or −1")
  function unaryAfter(prev) { return !prev || (prev.kind === 'op' && prev.text !== ')' && prev.text !== ']' && prev.text !== '|') || /^(or|and|o|y)$/.test(prev.text); }
  function tokens(text) {
    var s = String(text == null ? '' : text), out = [], i = 0, n = s.length, prev = null, j, c;
    while (i < n) {
      c = s.charAt(i);
      if (/\s/.test(c)) { j = i; while (j < n && /\s/.test(s.charAt(j))) j++; out.push({ text: s.slice(i, j), kind: 'space' }); i = j; continue; }
      if (TERM.test(c) || (SIGN.test(c) && c !== '±' && unaryAfter(prev) && TERM.test(s.charAt(i + 1)))) {
        j = TERM.test(c) ? i : i + 1;
        while (j < n) {
          var d = s.charAt(j);
          if (TERM.test(d)) { j++; continue; }
          if (d === '^') {
            if (s.charAt(j + 1) === '(') {
              var depth = 0, k = j + 1;
              for (; k < n; k++) { if (s.charAt(k) === '(') depth++; else if (s.charAt(k) === ')') { depth--; if (depth === 0) break; } }
              j = Math.min(n, k + 1); continue;
            }
            j++;
            if (SIGN.test(s.charAt(j)) && s.charAt(j) !== '±') j++;
            continue;
          }
          break;
        }
        prev = { text: s.slice(i, j), kind: 'term' };
      } else if (c === '^' && out.length && out[out.length - 1] === prev && prev) {
        // a power right after a bracket, "(2)^(n − 1)": the exponent goes with the token before it, so a piece of the
        // line never starts with "^" (the page raises a power only inside one piece)
        j = i + 1;
        if (s.charAt(j) === '(') {
          var dp = 0, q = j;
          for (; q < n; q++) { if (s.charAt(q) === '(') dp++; else if (s.charAt(q) === ')') { dp--; if (dp === 0) break; } }
          j = Math.min(n, q + 1);
        } else {
          if (SIGN.test(s.charAt(j)) && s.charAt(j) !== '±') j++;
          while (j < n && TERM.test(s.charAt(j))) j++;
        }
        prev.text += s.slice(i, j);
        i = j;
        continue;
      } else { j = i + 1; prev = { text: c, kind: 'op' }; }
      out.push(prev);
      i = j;
    }
    return out;
  }
  function same(a, b) {
    var k = function (x) { return String(x).replace(/[\-–‒]/g, '−').replace(/[*×]/g, '·'); };
    return k(a) === k(b);
  }
  // the pieces of a line: the tokens joined back, each run marked or not; a space between two marked tokens is marked
  function pieces(toks, mark) {
    var out = [], i, flag, sig = [];
    for (i = 0; i < toks.length; i++) if (toks[i].kind !== 'space') sig.push(i);
    var flags = toks.map(function (tk, idx) {
      if (tk.kind !== 'space') return !!mark[idx];
      var before = -1, after = -1, q;
      for (q = idx - 1; q >= 0; q--) if (toks[q].kind !== 'space') { before = q; break; }
      for (q = idx + 1; q < toks.length; q++) if (toks[q].kind !== 'space') { after = q; break; }
      return before >= 0 && after >= 0 && !!mark[before] && !!mark[after];
    });
    for (i = 0; i < toks.length; i++) {
      flag = flags[i];
      if (out.length && out[out.length - 1].changed === flag) out[out.length - 1].text += toks[i].text;
      else out.push({ text: toks[i].text, changed: flag });
    }
    return out;
  }
  function changedParts(ps) { return ps.filter(function (p) { return p.changed; }).map(function (p) { return p.text.replace(/^\s+|\s+$/g, ''); }).filter(function (x) { return !!x; }); }
  function diff(a, b, opts) {
    var max = (opts && opts.maxTokens) || config().maxTokens;
    var A = tokens(a), B = tokens(b), ai = [], bi = [], i, j;
    for (i = 0; i < A.length; i++) if (A[i].kind !== 'space') ai.push(i);
    for (j = 0; j < B.length; j++) if (B[j].kind !== 'space') bi.push(j);
    if (ai.length > max || bi.length > max) return null;
    // the longest common run of tokens (L[i][j]: of ai[i..] and bi[j..])
    var L = [];
    for (i = 0; i <= ai.length; i++) { L.push([]); for (j = 0; j <= bi.length; j++) L[i].push(0); }
    for (i = ai.length - 1; i >= 0; i--) for (j = bi.length - 1; j >= 0; j--) L[i][j] = same(A[ai[i]].text, B[bi[j]].text) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var markA = {}, markB = {};
    ai.forEach(function (x) { markA[x] = true; });
    bi.forEach(function (x) { markB[x] = true; });
    i = 0; j = 0;
    while (i < ai.length && j < bi.length) {
      if (same(A[ai[i]].text, B[bi[j]].text) && L[i][j] === L[i + 1][j + 1] + 1) { markA[ai[i]] = false; markB[bi[j]] = false; i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) i++;
      else j++;
    }
    var before = pieces(A, markA), after = pieces(B, markB);
    return { before: before, after: after, beforeParts: changedParts(before), afterParts: changedParts(after) };
  }

  // ------------------------------------------------------------- the lines of an example
  function wordy(text) {
    var s = ' ' + String(text == null ? '' : text) + ' ';
    s = s.replace(/sqrt/gi, ' ').replace(/\s(or|and|o|y)(?=\s)/g, ' ');
    return /[A-Za-zÁÉÍÓÚáéíóúñü]{3,}/.test(s) || /(^|[^A-Za-z])(is|of|to|in|at|on|by|if|an|as|es|de|la|el|en)(?![A-Za-z])/i.test(s);
  }
  var VERB = /^\s*(?:Solve the system\s*:?|Solve|Simplify|Evaluate|Factor completely|Factor|Expand|Combine like terms in|Combine like terms|Distribute|Write an inequality\s*:|Write an equation\s*:|Rewrite in vertex form\s*:)\s*/i;
  var TAIL = /(?:\s+for\s+[a-z]\s*=\s*[^,;]+|\s+for\s+[a-z]|\s+by (?:completing the square|factoring|graphing|substitution|elimination)|\s+using the quadratic formula|\s+in vertex form|[.,]?\s*Round to the nearest [a-z]+|\s+to \d+ decimal places)\.?\s*$/i;
  function problemMath(text) {
    var s = String(text == null ? '' : text);
    if (!VERB.test(s)) return null;
    s = s.replace(VERB, '');
    for (var k = 0; k < 3 && TAIL.test(s); k++) s = s.replace(TAIL, '');
    s = s.replace(/\s+$/, '');
    return s && !wordy(s) ? s : null;
  }
  function analyze(text) { var P = null; try { P = S.analyzeProblem(text); } catch (e) { P = null; } return P && P.ok ? P : null; }
  function stepsOf(ex, P) {
    var steps = (ex && ex.steps) || [], prev = null;
    if (P === undefined) P = analyze(ex && ex.problem);
    return steps.map(function (st) {
      var out;
      if (typeof st === 'string') {
        var mv = ex.move || null;
        if (P && NX && NX.moveTaken) {
          var mt = null;
          try { mt = NX.moveTaken(P, prev, st, { word: !!ex.story }); } catch (e) { mt = null; }
          if (mt && mt.sure && mt.moves && mt.moves.length) mv = mt.moves[0];
        }
        out = { line: st, lineEs: null, move: mv };
      } else out = { line: String(st.line), lineEs: st.lineEs || null, move: st.move || ex.move || null };
      prev = out.line;
      return out;
    });
  }
  function plainOf(move, lang) {
    var m = moveById(move);
    if (!m) return null;
    return (lang === 'es' ? m.plainEs : m.plain) || null;
  }

  // ------------------------------------------------------------- the leak guard against every problem open now
  function againstList(opts) {
    return ((opts && opts.against) || []).filter(function (x) { return !!x; }).map(function (x) { return x && x.problem && x.problem.ok ? x : { problem: x, leak: undefined }; })
      .filter(function (x) { return x.problem && x.problem.ok; });
  }
  function safe(text, list) {
    if (text == null || text === '') return true;
    for (var i = 0; i < list.length; i++) {
      var hit = null;
      try { hit = S.leakCheck(String(text), list[i].problem, list[i].leak); } catch (e) { hit = 'error'; }
      if (hit) return false;
    }
    return true;
  }

  // ------------------------------------------------------------- the panel's parts
  function planKind(P) {
    if (!P) return 'expr';
    if (P.kind === 'words') return 'word';
    if (P.kind === 'literal') return /[=<>≤≥]/.test(P.body || '') ? 'statement' : 'expr';
    return P.kind;
  }
  // the plan of the move on the line before (src/steps.js): the planner's own when it names the same move, else the
  // move as the example names it on that line
  function planOf(P, fromText, move, word) {
    var pl = null;
    try { pl = NX && NX.plan ? NX.plan(P, fromText, { word: !!word }) : null; } catch (e) { pl = null; }
    if (pl && pl.ok && pl.move === move) return pl;
    var text = fromText == null ? null : S.normalize(String(fromText));
    if (text == null) { var pm = problemMath(P.raw); text = pm == null ? null : S.normalize(pm); }
    if (!text) return null;
    var out = { ok: true, move: move, kind: pl && pl.ok ? pl.kind : planKind(P), text: text, focus: null, synthesized: true };
    if (pl && pl.ok) { out.stat = pl.stat; out.dataLine = pl.dataLine; out.seq = pl.seq; out.ew = pl.ew; out.vertex = pl.vertex; out.letter = pl.letter; }
    return out;
  }
  function sameMove(pl, ex, list, opts, cfg) {
    if (!NX || !NX.example || !NX.hasExample || !NX.hasExample(pl)) return null;
    var first = list.length ? list[0] : null, tries = Math.max(1, cfg.same.tries || 1), words = opts && opts.words;
    for (var k = 0; k < tries; k++) {
      var tpl = null;
      try { tpl = NX.example(pl, first ? first.problem : null, String((opts && opts.seed) || 'lost') + '|' + ex.problem + '|' + pl.move + '|' + k, { leak: first ? first.leak : undefined, words: words }); } catch (e) { tpl = null; }
      if (!tpl || !tpl.steps || !tpl.steps.length || tpl.steps.length > cfg.same.maxSteps || tpl.problem === ex.problem) continue;
      // every other open problem: never its answer, never a word that gives it away (the first one, src/steps.js did)
      var ok = true;
      for (var q = 1; q < list.length && ok; q++) {
        var v = null;
        try { v = S.verifyExample(tpl.problem, tpl.steps, list[q].problem); } catch (e2) { v = { ok: false }; }
        if (!v || !v.ok) ok = false;
      }
      var said = [tpl.problem].concat(tpl.steps);
      if (words && tpl.point && tpl.point.key) { try { said = said.concat(words(tpl.point.key, tpl.point.params) || []); } catch (e3) { ok = false; } }
      if (words && tpl.story && typeof tpl.story === 'object' && tpl.story.key) { try { said = said.concat(words(tpl.story.key, tpl.story.params) || []); } catch (e4) { ok = false; } }
      if (ok && said.every(function (w) { return safe(w, list); })) return tpl;
    }
    return null;
  }
  function parts(ex, i, opts) {
    opts = opts || {};
    var cfg = config(opts.config), lang = opts.lang === 'es' ? 'es' : 'en';
    if (!ex || !ex.steps || i < 0 || i >= ex.steps.length) return { ok: false, reason: 'no-step' };
    var P = analyze(ex.problem), steps = stepsOf(ex, P), st = steps[i], list = againstList(opts);
    var lineOf = function (s) { return lang === 'es' && s.lineEs ? s.lineEs : s.line; };
    var out = { ok: true, n: i + 1, move: st.move, order: [], from: null, plain: null, picture: null, same: null,
      title: i === 0 ? { key: 'lost-title-problem', params: {} } : { key: 'lost-title', params: { a: i, b: i + 1 } } };
    var beforeRaw = i === 0 ? problemMath(ex.problem) : steps[i - 1].line, beforeWords = i === 0 ? false : !!steps[i - 1].lineEs;
    cfg.parts.forEach(function (part) {
      if (part === 'from') {
        // (a) the line before and this line as written, with the part that changed marked: math lines only
        if (beforeRaw == null || beforeWords || st.lineEs || wordy(st.line) || wordy(beforeRaw) || !!ex.story && i === 0) return;
        var b = display(beforeRaw, lang), a = display(lineOf(st), lang), d = diff(b, a, cfg);
        if (!d || !safe(b, list) || !safe(a, list) || !safe(display(beforeRaw, lang === 'es' ? 'en' : 'es'), list) || !safe(display(lineOf(st), lang === 'es' ? 'en' : 'es'), list)) return;
        out.from = {
          before: { tag: i === 0 ? { key: 'lost-tag-problem', params: {} } : { key: 'lost-tag-line', params: { n: i } }, line: b, pieces: d.before, parts: d.beforeParts },
          after: { tag: { key: 'lost-tag-line', params: { n: i + 1 } }, line: a, pieces: d.after, parts: d.afterParts }
        };
        out.order.push('from');
      } else if (part === 'plain') {
        // (b) the move said another way (both languages through the guard, so the page can switch)
        var pe = plainOf(st.move, 'en'), ps = plainOf(st.move, 'es');
        if (!pe || !ps || !safe(pe, list) || !safe(ps, list)) return;
        out.plain = lang === 'es' ? ps : pe;
        out.order.push('plain');
      } else if (part === 'picture') {
        // (c) the move on the line before, on the example's own numbers (the page draws it and checks every label)
        if (!P || !NX || !NX.visual || !st.move || (i === 0 && ex.story)) return;
        var pl = planOf(P, i === 0 ? null : steps[i - 1].line, st.move, !!ex.story);
        var vis = null;
        try { vis = pl ? NX.visual(pl) : null; } catch (e) { vis = null; }
        if (!vis) return;
        out.picture = { vis: vis, problem: P };
        out.order.push('picture');
      } else if (part === 'same') {
        // (d) the same move with other numbers: a short template example the engine finishes
        if (!P || !st.move) return;
        var pl2 = planOf(P, i === 0 ? null : steps[i - 1].line, st.move, !!ex.story);
        var tpl = pl2 ? sameMove(pl2, ex, list, opts, cfg) : null;
        if (!tpl) return;
        out.same = tpl;
        out.order.push('same');
      }
    });
    return out;
  }

  // ------------------------------------------------------------- the visit's record (memory only)
  function init() { return { rows: [] }; }
  function step(state, ev) {
    var rows = ((state && state.rows) || []).map(function (r) { return { key: r.key, move: r.move, where: r.where, helps: r.helps, still: r.still }; });
    var at = -1, i;
    for (i = 0; i < rows.length; i++) if (ev && rows[i].key === ev.key) { at = i; break; }
    if (ev && ev.type === 'open' && at < 0 && ev.key) rows.push({ key: String(ev.key), move: ev.move || null, where: ev.where || null, helps: false, still: false });
    else if (ev && ev.type === 'helps' && at >= 0) rows[at].helps = true;
    else if (ev && ev.type === 'still' && at >= 0) rows[at].still = true;
    return { rows: rows };
  }
  function teacherSummary(state) {
    var rows = (state && state.rows) || [], byMove = {}, order = [], helps = 0, still = 0;
    rows.forEach(function (r) {
      var m = r.move || 'other';
      if (!byMove[m]) { byMove[m] = { move: m, n: 0, helps: 0, still: 0, where: [] }; order.push(m); }
      var x = byMove[m];
      x.n++;
      if (r.helps) { x.helps++; helps++; }
      if (r.still) { x.still++; still++; }
      if (r.where && x.where.indexOf(r.where) < 0) x.where.push(r.where);
    });
    var list = order.map(function (m) { return byMove[m]; });
    list.sort(function (a, b) { return b.n - a.n || order.indexOf(a.move) - order.indexOf(b.move); });
    return { lines: rows.length, helps: helps, still: still, moves: list };
  }
  function clause(sum, nameOf) {
    if (!sum || !sum.lines) return '';
    var name = function (m) { var x = typeof nameOf === 'function' ? nameOf(m) : null; return x || (moveById(m) || {}).name || m; };
    return 'Got lost in a worked example at: ' + sum.moves.map(function (x) { return name(x.move) + ' (' + x.n + ')'; }).join(', ') +
      '; “That helps” ' + sum.helps + ', “I’m still lost” ' + sum.still + '.';
  }

  return {
    config: config,
    display: display,
    tokens: tokens,
    diff: diff,
    wordy: wordy,
    problemMath: problemMath,
    stepsOf: stepsOf,
    plainOf: plainOf,
    parts: parts,
    init: init,
    step: step,
    teacherSummary: teacherSummary,
    clause: clause
  };
}));
