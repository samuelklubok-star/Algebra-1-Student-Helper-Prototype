/*
 * The adult brief (build step 7): a few lines for the adult sitting next to the student (a tutor, a parent, the
 * teacher) about the first flagged line, shown in the teacher view only. English, like the teacher view.
 *
 *   make(r, ctx) -> null | {
 *     line,            the flagged line's number (1-based)
 *     prev,            the number of the line it came from (0: the problem)
 *     from,            the number of the last line that works out, where the move starts (0: the problem)
 *     mistake,         { id, label, safe }: the slip the engine named (never the AI coach's pick: rule 1); safe is false
 *                      when its name says the answer, and words() then does not name it
 *     where,           { level, part } or null: the smallest part that went wrong (StepCheck.locate), as the student wrote it
 *     ask,             one question to ask, from the mistake catalog, with its line numbers filled in
 *     move,            { id, name, description } or null: the move to make from the last line that works out
 *     example,         { problem, story, steps: [{ line, move }] } or null: that move with other numbers (src/steps.js)
 *   }
 *
 * What it never holds: the corrected line or the answer. Every piece of text goes through StepCheck.leakCheck, and
 * every piece of math in it is given to the engine in place of the flagged line (tellsFix): a piece the engine accepts
 * there is the corrected line, and the part that holds it is left out. The example is dropped whole when one of its
 * lines does either. The engine decides the line; this only words it for an adult.
 *
 * ctx: { S: StepCheck, D: StepCheckData, NX: StepCheckSteps, moves: data/moves.json list, mistake: the id the page
 * named (state.hint.builtInMistake), seed, leak: the leak guard's options, word: a story problem, lines: the lines the
 * check read }.
 *
 * UMD (window.StepCheckBrief), plain ES5, no DOM, storage, clock or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckBrief = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var WHERE = {
    symbol: 'the symbol',
    sign: 'the sign of',
    number: 'the number',
    term: 'the term',
    terms: 'the terms',
    side: 'this side:'
  };

  function lineLabel(i) { return i >= 0 ? 'line ' + (i + 1) : 'the problem'; }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function fill(text, n, p) { return cap(String(text || '').replace(/\{n\}/g, lineLabel(n)).replace(/\{p\}/g, lineLabel(p))); }

  // the lines of a check as the engine read them (the page's own lines, for the engine again)
  function lineText(S, l) { return !l ? '' : l.tidy != null ? l.tidy : (l.raw || ''); }
  function tight(S, t) { var n = String(t); try { n = S.normalize(n); } catch (e) { /* as written */ } return n.replace(/\s+/g, '').replace(/-/g, '−').toLowerCase(); }

  // runs of numbers, lone letters, signs and brackets in a text (no word of two letters or more), each with a digit and a
  // sign in it: the pieces of math an adult would read out. ES5 has no look-behind, so the text is walked by hand.
  var MATHCH = /[0-9.,()√^²³+−\-*·\/=<>≤≥±\s]/;
  function mathPieces(text) {
    var s = String(text || ''), out = [], cur = '', i, c;
    var isLetter = function (ch) { return !!ch && /[a-záéíóúñ]/i.test(ch); };
    var push = function () {
      var p = cur.replace(/^[.,\s]+|[.,\s]+$/g, '');
      cur = '';
      if (p.length < 3 || !/[+−\-*·\/=<>≤≥^²³]/.test(p) || !/[0-9]/.test(p)) return;
      [p, p.replace(/^[a-z]\s+/i, ''), p.replace(/\s+[a-z]$/i, ''), p.replace(/^[a-z]\s+/i, '').replace(/\s+[a-z]$/i, '')].forEach(function (v) {
        if (v.length >= 3 && out.indexOf(v) < 0) out.push(v);
      });
    };
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      if (MATHCH.test(c)) { cur += c; continue; }
      if (isLetter(c) && !isLetter(s.charAt(i - 1)) && !isLetter(s.charAt(i + 1))) { cur += c; continue; }   // a lone letter: x, y
      push();
    }
    push();
    return out;
  }

  // onSheet(x, t): the piece t is written in the line x as math of its own: "8x + 4 = 20" is in no "18x + 4 = 20" and
  // "x = 2" in no "8x = 24" (step Q7: a line the student is changing often holds the right one with a character more).
  function onSheet(x, t) {
    var i = x.indexOf(t);
    for (; i >= 0; i = x.indexOf(t, i + 1)) {
      if (!/[0-9.a-z]/.test(x.charAt(i - 1)) && !/[0-9.]/.test(x.charAt(i + t.length))) return true;
    }
    return false;
  }

  // tellsFix(S, text, problem, before, flagged, opts): the first piece of math in the text that the engine accepts in
  // place of the flagged line (the corrected line), else null. Pieces that are the problem or a line already on the
  // sheet are skipped (saying a line the student wrote gives nothing away).
  function tellsFix(S, text, problem, before, seen, flagged, opts) {
    var pieces = mathPieces(text), i, r;
    for (i = 0; i < pieces.length; i++) {
      var c = pieces[i], t = tight(S, c);
      if (seen.some(function (x) { return onSheet(x, t); })) continue;
      try { r = S.check(problem, before.concat([c]), opts); } catch (e) { r = null; }
      if (r && r.ok && r.lines && r.lines[flagged] && r.lines[flagged].status === 'ok') return c;
    }
    return null;
  }

  // Step Q3 (the AI coach's hints, src/app.js aiHint): the same question for a check result the page holds. The first
  // piece of math in a text that the engine accepts in place of the first flagged line of r (the corrected line, or a
  // later line of the right work), else null. opts: the options the page checked with (a story problem).
  function fixIn(S, text, r, opts) {
    if (!S || !r || !r.ok || !(r.firstWrong >= 0) || !r.lines || !r.problem || !r.problem.raw) return null;
    var n = r.firstWrong, problem = r.problem.raw, before = [], seen = [tight(S, problem)], k;
    for (k = 0; k < n; k++) before.push(lineText(S, r.lines[k]));
    r.lines.forEach(function (l) { if (l && l.raw) seen.push(tight(S, l.raw)); });
    return tellsFix(S, text, problem, before, seen, n, opts);
  }

  // Step Q7 (a hint that stays on screen while the work is edited, src/app.js helpKeepWhileEditing): the same question for
  // the sheet as it is now. r is the last check, lines the sheet's lines now. The first piece of math in the text that is
  // no longer on the sheet and that the engine accepts at the first line that changed, else null: a hint that quoted a
  // right line says that line's answer once the student changes or takes away the line it quoted.
  function fixEdited(S, text, r, lines, opts) {
    if (!S || !r || !r.ok || !r.lines || !r.problem || !r.problem.raw || !lines) return null;
    var problem = r.problem.raw, same = function (a, b) { return String(a == null ? '' : a).replace(/\s+/g, '') === String(b == null ? '' : b).replace(/\s+/g, ''); };
    var at = 0, seen = [tight(S, problem)];
    while (at < lines.length && at < r.lines.length && same(lines[at], r.lines[at].raw)) at++;
    lines.forEach(function (l) { if (l && /\S/.test(l)) seen.push(tight(S, l)); });
    return tellsFix(S, text, problem, lines.slice(0, at), seen, at, opts);
  }

  function make(r, ctx) {
    ctx = ctx || {};
    var S = ctx.S, D = ctx.D, NX = ctx.NX;
    if (!S || !D || !r || !r.ok || !(r.firstWrong >= 0) || !r.lines || !r.lines[r.firstWrong]) return null;
    var P = r.problem, n = r.firstWrong, L = r.lines[n], problem = P && P.raw;
    if (!P || !P.ok || !problem) return null;
    var p = L.prevIndex != null ? L.prevIndex : r.lastOkIndex != null ? r.lastOkIndex : -1;
    var m = D.mistakeById(ctx.mistake || 'other') || D.mistakeById('other');
    var checkOpts = ctx.word ? { word: true } : undefined;
    var before = [], k;
    for (k = 0; k < n; k++) before.push(lineText(S, r.lines[k]));
    var seen = [tight(S, problem)];
    r.lines.forEach(function (l) { if (l && l.raw) seen.push(tight(S, l.raw)); });
    var safe = function (text) {
      if (!text) return false;
      try { if (S.leakCheck(text, P, ctx.leak)) return false; } catch (e) { return false; }
      return !tellsFix(S, text, problem, before, seen, n, checkOpts);
    };
    var out = { line: n + 1, prev: p + 1, from: (r.lastOkIndex >= 0 ? r.lastOkIndex : -1) + 1, mistake: { id: m.id, label: m.label, safe: safe(m.label) }, where: null, ask: null, move: null, example: null };

    // where: the smallest part of the line that went wrong, as the student wrote it (their own text, never a fix)
    try {
      var prevText = p >= 0 ? lineText(S, r.lines[p]) : null;
      var loc = S.locate(P, prevText, lineText(S, L));
      if (loc && loc.level && loc.level !== 'line' && WHERE[loc.level] && loc.end > loc.start) {
        // the part as the student typed it (StepCheck.normalizeMap, as the page's "look again" mark), a sign with the
        // term it belongs to ("− 12", not "−")
        var raw = L.raw || '', part = '', M = null;
        try { M = S.normalizeMap(raw, P); } catch (e0) { M = null; }
        if (M && M.ok && loc.end <= M.text.length) {
          var a = M.from[loc.start], z = M.to[loc.end - 1];
          if (loc.level === 'sign') { var rest = raw.slice(z).match(/^\s*[0-9.,]*[a-z]?(?:\^[0-9]+|[\u00b2\u00b3])?/i); if (rest) z += rest[0].length; }
          part = raw.slice(a, z).trim();
        } else part = String(loc.text || '').slice(loc.start, loc.end).trim();
        if (part && safe(part)) out.where = { level: loc.level, part: part };
      }
    } catch (e1) { out.where = null; }

    // one question to ask: the catalog's, with the lines named by number
    var ask = m.question ? fill(m.question, n, p) : null;
    if (ask && safe(ask)) out.ask = ask;

    // the move to make from the last line that works out, and that move with other numbers
    if (NX) {
      var from = r.lastOkIndex >= 0 ? lineText(S, r.lines[r.lastOkIndex]) : null, pl = null;
      try { pl = NX.plan(P, from, { word: !!ctx.word, lines: ctx.lines }); } catch (e2) { pl = null; }
      if (pl && pl.ok && pl.move) {
        var mv = (ctx.moves || []).filter(function (x) { return x.id === pl.move; })[0];
        if (mv && safe(mv.description || mv.name)) out.move = { id: mv.id, name: mv.name, description: mv.description || '' };
        var ex = null;
        try { ex = NX.example(pl, P, String(ctx.seed || '') + '|brief|' + problem, { leak: ctx.leak }); } catch (e3) { ex = null; }
        if (ex && ex.steps && ex.steps.length) {
          var steps = ex.steps.map(function (st) { return { line: typeof st === 'string' ? st : st && st.line, move: st && st.move || null }; });
          var texts = [ex.problem].concat(steps.map(function (s) { return s.line; }));
          if (ex.story) texts.push(ex.story);
          if (texts.every(function (x) { return !x || safe(x); })) out.example = { problem: ex.problem, story: ex.story || null, steps: steps };
        }
      }
    }
    return out;
  }

  // words(brief): the rows the page shows, as [label, text] pairs (English, like the teacher view)
  function words(b) {
    if (!b) return [];
    // a slip whose name says the answer ("Mixed up no solution and infinitely many solutions") is not named
    var rows = [['What happened', 'Line ' + b.line + ': ' + (b.mistake.safe ? b.mistake.label + '.' : 'a slip whose name would give the answer away. Start with the question below.')]];
    if (b.where) rows.push(['Look at', cap(WHERE[b.where.level]) + ' “' + b.where.part + '” in line ' + b.line + '.']);
    if (b.ask) rows.push(['Ask', b.ask]);
    if (b.move) rows.push(['The move', b.move.name + (b.from ? ', starting from line ' + b.from : ', starting from the problem') + '. ' + b.move.description]);
    rows.push(['Then', 'Let the student write line ' + b.line + ' again. Do not say the line for them.']);
    return rows;
  }

  return { make: make, words: words, mathPieces: mathPieces, tellsFix: tellsFix, fixIn: fixIn, fixEdited: fixEdited, WHERE: WHERE };
});
