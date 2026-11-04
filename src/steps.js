/*
 * Algebra Step Checker: "What's next?" (small steps, part 1, section 2). From the last correct line of the student's
 * work (or the problem), it plans the next move and gives four levels of help, none of which shows the next line:
 *   plan(P, fromText, opts) -> { ok: true, move, focus: { start, end } (a span of the normalized line to highlight),
 *     text (the normalized line), flip (an inequality whose sign turns), kind: 'statement' | 'expr' | 'factor' |
 *     'word' | 'system' } or { ok: false, reason: 'finished' | 'unknown' | 'special' }. An Evaluate problem's first plan
 *     shows the expression alone with the letter marked; a system line with one letter left is planned like any
 *     one-letter equation; a letter in an exponent is never the quadratic formula (undo the number in front, then
 *     rewrite-form or read-table).
 *   menu(plan, seed) -> 3 or 4 move ids holding the right one, in a seeded order (level 2)
 *   visual(plan) -> { model, line, opts } for StepCheckPictures / StepCheckVisuals, or null (level 3)
 *   example(plan, P, seed) -> { problem, steps: [lines], point: { key, params } } with numbers that are not the
 *     student's, every step checked by the engine and finished (StepCheck.verifyExample), or null (level 4)
 * The move ids are data/moves.json. Every problem of the bank goes through every level in test/steps.js, and every
 * word is run through the answer-leak guard. UMD (window.StepCheckSteps). Plain ES5. No DOM, clock, storage or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.StepCheckSteps = factory(root.StepCheck);
}(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';

  function hash(s) { var h = 7; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
  function rng(seed) { var x = hash(seed); return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
  function pick(list, r) { return list[Math.floor(r() * list.length)]; }
  function num(n) { return S.fmtNum(n); }
  function signed(n) { return n < 0 ? '− ' + num(-n) : '+ ' + num(n); }   // "+ 3" / "− 4", for the middle of a line
  function lead(n) { return n < 0 ? '−' + num(-n) : num(n); }               // "−3" / "3", at the start of a line
  function coefText(k, letter) { return k === 1 ? letter : k === -1 ? '−' + letter : lead(k) + letter; }
  function numbersIn(text) {
    var out = {}, m, re = /\d+(?:\.\d+)?/g, s = S.normalize(text || '');
    while ((m = re.exec(s))) out[m[0]] = true;
    return out;
  }

  // ------------------------------------------------------------- the plan
  function span(a, b) { return { start: a, end: b }; }
  function whole(norm) { return span(0, norm.length); }
  function statementPlan(P, norm, T) {
    var sides = T.sides, i, s, t;
    var ineq = T.kind === 'inequality';
    // 1. parentheses with a number in front (or a minus): distribute
    for (s = 0; s < sides.length; s++) if (sides[s].groups.length) { var g = sides[s].groups[0]; return { move: 'distribute', focus: span(g.start, g.end) }; }
    // 2. a fraction or decimal coefficient: clear the fractions (a fraction with no letter, like 1/2 alone, counts too)
    for (s = 0; s < sides.length; s++) for (i = 0; i < sides[s].terms.length; i++) {
      t = sides[s].terms[i];
      if (t.coef.d !== 1 || t.written === 'decimal') return { move: 'clear-fractions', focus: span(t.start, t.end) };
    }
    // 3. like terms on one side: combine
    for (s = 0; s < sides.length; s++) {
      var likes = sides[s].likes.filter(function (L) { return L.termIds.length >= 2; });
      if (likes.length) {
        var ids = likes[0].termIds, first = null, last = null;
        sides[s].terms.forEach(function (u) { if (ids.indexOf(u.id) >= 0) { if (!first) first = u; last = u; } });
        return { move: 'combine-like-terms', focus: span(first.start, last.end) };
      }
    }
    var xOn = sides.map(function (sd) { return sd.terms.filter(function (u) { return u.variable; }); });
    var nOn = sides.map(function (sd) { return sd.terms.filter(function (u) { return !u.variable; }); });
    // 4. no letter left (6 = 5, 3 = 3): decide what it says
    if (!xOn[0].length && !xOn[1].length) return { move: 'classify', focus: whole(norm) };
    // 5. the letter on both sides: undo adding or subtracting the smaller letter term
    if (xOn[0].length && xOn[1].length) {
      var a = xOn[0][0], b = xOn[1][0], move = Math.abs(a.coef.n / a.coef.d) <= Math.abs(b.coef.n / b.coef.d) ? a : b;
      return { move: 'undo-add-sub', focus: span(move.start, move.end) };
    }
    var xs = xOn[0].length ? 0 : 1, xt = xOn[xs][0];
    // 6. a number term next to the letter: undo adding or subtracting it
    if (nOn[xs].length) return { move: 'undo-add-sub', focus: span(nOn[xs][0].start, nOn[xs][0].end) };
    // 7. a number in front of the letter (or a power): undo multiplying or dividing; in an inequality a negative flips the sign
    var k = xt.coef.n / xt.coef.d;
    if (xt.power > 1) return { move: 'square-root', focus: span(xt.start, xt.end) };
    if (k !== 1) return { move: ineq && k < 0 ? 'flip-inequality' : 'undo-mult-div', focus: span(xt.start, xt.end), flip: ineq && k < 0 };
    // 8. the letter alone: the other side must be one simple number
    var other = sides[1 - xs];
    if (other.terms.length > 1 || (other.terms[0] && (other.terms[0].notes || []).length)) return { move: 'simplify-number', focus: span(other.start, other.end) };
    return null;
  }
  function numericPlan(norm, T, raw) {
    var m;
    if ((m = /√\s*\(?[0-9.]+\)?|sqrt\([^()]*\)/.exec(norm))) return { move: 'square-root', focus: span(m.index, m.index + m[0].length) };
    // one fraction written with a bar (not ÷, which is a division to do): reduce it; two fractions added or subtracted:
    // the same bottom first (add them when the bottoms already match, else rewrite one or both)
    if (/^\s*-?\d+\s*\/\s*\d+\s*$/.test(norm) && !/÷/.test(raw || '')) return { move: 'simplify-number', focus: whole(norm) };
    if ((m = /^\s*(-?\d+)\s*\/\s*(\d+)\s*([+\-])\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(norm))) return { move: m[2] === m[5] ? 'add-signed' : 'rewrite-form', focus: whole(norm) };
    // an exponent still to work out, (6 − 1) in 5(2)^(6 − 1): simplify it first (part 2: sequence and growth formulas)
    if ((m = /\^\s*(\([^()]*\))/.exec(norm)) && /[+\-*\/]/.test(m[1])) return { move: 'simplify-number', focus: span(m.index + m[0].indexOf('('), m.index + m[0].length) };
    if ((m = /(\(\s*)?-?\d+(?:\.\d+)?(\s*\))?\s*\^\s*\d+/.exec(norm))) return { move: 'power', focus: span(m.index, m.index + m[0].length) };
    // the first group with something to work out inside it, (4 − 1) in 39 + (4 − 1)(−4) (a group that is one number, (2), is skipped)
    var g = /\(([^()]*)\)/g;
    while ((m = g.exec(norm))) if (/[+\-*\/]/.test(m[1])) return { move: 'simplify-number', focus: span(m.index, m.index + m[0].length) };
    if ((m = /-?\d+(?:\.\d+)?(?:\/\d+)?\s*[*\/]\s*\(?-?\d+(?:\.\d+)?(?:\/\d+)?\)?/.exec(norm))) return { move: 'multiply-signed', focus: span(m.index, m.index + m[0].length) };
    // a number next to a number in parentheses, 5(32) or 3(−8): multiply them
    if ((m = /-?\d+(?:\.\d+)?(?:\/\d+)?\s*\(\s*-?\d+(?:\.\d+)?(?:\/\d+)?\s*\)/.exec(norm))) return { move: 'multiply-signed', focus: span(m.index, m.index + m[0].length) };
    if (T && T.ok && T.sides[0].terms.length >= 2) {
      var ts = T.sides[0].terms;
      if (ts.some(function (u) { return u.coef.d !== 1; })) return { move: 'simplify-number', focus: span(ts[0].start, ts[1].end) };
      return { move: 'add-signed', focus: span(ts[0].start, ts[1].end) };
    }
    return null;
  }
  function exprPlan(P, norm, T) {
    if (P.numeric || (T && T.ok && !T.variables.length)) return numericPlan(norm, T, P.raw);
    if (!T || !T.ok) return { move: 'distribute', focus: whole(norm) };   // products of groups, powers of groups: multiply them out
    var sd = T.sides[0];
    if (sd.groups.length) return { move: 'distribute', focus: span(sd.groups[0].start, sd.groups[0].end) };
    var likes = sd.likes.filter(function (L) { return L.termIds.length >= 2; });
    if (likes.length) {
      var ids = likes[0].termIds, first = null, last = null;
      sd.terms.forEach(function (u) { if (ids.indexOf(u.id) >= 0) { if (!first) first = u; last = u; } });
      return { move: 'combine-like-terms', focus: span(first.start, last.end) };
    }
    // a product of letters or a power of one term: an exponent rule; a number part still to work out: simplify it
    if (sd.terms.some(function (u) { return (u.notes || []).some(function (n) { return n === 'letter-times-letter' || n === 'power-of-product'; }); })) return { move: 'exponent-rule', focus: whole(norm) };
    for (var i = 0; i < sd.terms.length; i++) {
      var u = sd.terms[i];
      if ((u.notes || []).some(function (n) { return n === 'number-power' || n === 'number-times-number'; })) return { move: 'simplify-number', focus: span(u.start, u.end) };
    }
    return null;
  }
  function quadraticPlan(P, norm, T, prevP) {
    // the line as its own problem: its shape decides
    if (/\bor\b/.test(norm)) return { move: 'undo-add-sub', focus: whole(norm) };   // x + 5 = 0 or x − 2 = 0: solve each small equation
    // the formula is already filled in (x = (5 ± √81)/2): work out the numbers, don't start the formula again
    if (/^\s*[a-z]\s*=/.test(norm) && /±|sqrt/.test(norm) && /[-+*\/^]\s*\(?\s*\d|\d\s*\)?\s*[-+*\/^]/.test(norm.split('=')[1] || '')) return { move: 'simplify-number', focus: span(norm.indexOf('=') + 1, norm.length) };
    if (/\)\s*\(.*\)\s*=\s*0\s*$/.test(norm) || /^\s*0\s*=\s*\(.*\)\s*\(/.test(norm) || /^[a-z]\s*\(.*\)\s*=\s*0$/.test(norm)) return { move: 'zero-product', focus: whole(norm) };
    if (/^\(.*\)\s*\^\s*2\s*=\s*-?\d+(\.\d+)?$/.test(norm)) return { move: 'square-root', focus: span(0, norm.indexOf('=')) };
    if (T && T.ok && T.sides.length === 2) {
      var st = statementPlan(P, norm, T);
      if (st && st.move === 'distribute') return st;
      var L = T.sides[0].terms, R = T.sides[1].terms;
      var zeroR = R.length === 1 && R[0].coef.n === 0, zeroL = L.length === 1 && L[0].coef.n === 0;
      var sq = function (ts) { return ts.length === 1 && ts[0].power === 2; };
      if ((sq(L) && R.every(function (u) { return !u.variable; })) || (sq(R) && L.every(function (u) { return !u.variable; }))) {
        var xt = sq(L) ? L[0] : R[0];
        if (xt.coef.n / xt.coef.d !== 1) return { move: 'undo-mult-div', focus: span(xt.start, xt.end) };
        return { move: 'square-root', focus: span(xt.start, xt.end) };
      }
      if (!zeroR && !zeroL) return { move: 'undo-add-sub', focus: span(T.sides[1].start, T.sides[1].end) };
      // standard form: the whole side with the letter
      var side = zeroR ? 0 : 1, sd = T.sides[side], disc = prevP && prevP.exact ? null : prevP;
      var factorable = false;
      try {
        var q = S.analyzeProblem('Solve ' + norm);
        if (q.ok && q.set && q.set.points && q.set.points.length) factorable = q.set.points.every(function (r) { return Math.abs(r * 2 - Math.round(r * 2)) < 1e-9; });
      } catch (e) { factorable = false; }
      if (/complet/i.test(P.raw || '')) return { move: 'complete-square', focus: span(sd.start, sd.end) };
      return { move: factorable ? 'factor' : 'quadratic-formula', focus: span(sd.start, sd.end) };
    }
    return { move: 'quadratic-formula', focus: whole(norm) };
  }

  // vertex form (Part 3, extension 10). "Write … in vertex form": complete the square, then put the numbers together
  // once the squared group is written (finished at a(x − h)² + k, which the check at the top of plan() sees). "Find
  // the vertex": read it off vertex form ('interpret'), or complete the square first when the function is in another
  // form; after an x = … line, put that x in ('substitute'). The line shown is the right side with the function's
  // name ("y =", "f(x) =") taken off: never the vertex form or the point.
  var VERTEX_HEAD = /^\s*(?:([a-z])\s*\*?\s*\(\s*[a-z]\s*\)|([a-z]))\s*=\s*/i;
  function vertexPlan(P, fromText) {
    var raw = S.normalize(fromText == null ? P.body : fromText), m = VERTEX_HEAD.exec(raw);
    var text = m && (m[1] || m[2]).toLowerCase() !== P.variable ? raw.slice(m[0].length) : raw;
    if (!text) return { ok: false, reason: 'unknown' };
    var out = { ok: true, move: 'complete-square', focus: whole(text), flip: false, text: text, kind: 'statement', vertex: P.kind === 'vertex-form' ? 'form' : 'point' };
    if (P.kind === 'vertex-point') {
      if (fromText != null && new RegExp('^\\s*' + P.variable + '\\s*=\\s*[-+]?[\\d.\\/]+\\s*$').test(text)) out.move = 'substitute';
      else if (fromText != null || P.written) out.move = 'interpret';
      return out;
    }
    if (/\)\s*\^\s*2/.test(text)) out.move = 'simplify-number';
    return out;
  }

  function plan(P, fromText, opts) {
    opts = opts || {};
    if (!P || !P.ok) return { ok: false, reason: 'unknown' };
    // function notation (Algebra 1 plan, Part 3, item 12): the plan of the plain problem the rule stands for, from the
    // line with the function names resolved; a graph phrase (compare) has no move to plan
    // graphs (Part 4, item 15a; extension 6): the move a graph problem asks for: plot a point, draw or read the graph,
    // read a table, compare two functions. Nothing on the line is marked (the answer is a point or a picture, never the
    // next line); finished when the engine says the work is complete
    if (P.kind === 'graph') {
      if (opts.lines) { try { var rg = S.check(P.raw, opts.lines, opts.word ? { word: true } : undefined); if (rg.ok && rg.state === 'complete') return { ok: false, reason: 'finished' }; } catch (e11) { /* plan on */ } }
      var gm = P.graph.mode;
      var gmove = gm === 'plot' || (gm === 'move' && P.graph.targets) ? 'plot' : gm === 'compare' ? 'compare' : gm === 'cross' && P.graph.table ? 'read-table' : 'graph';
      // a story from the start marks nothing (its hidden target is not the text the student reads); otherwise the whole line
      var gt = opts.word && fromText == null ? '' : S.normalize(fromText == null ? (P.body || P.raw) : fromText);
      return { ok: true, move: gmove, focus: { start: 0, end: gt.length }, text: gt, kind: 'graph' };
    }
    if (P.kind === 'func') {
      if (!P.inner) return { ok: false, reason: 'unknown' };
      if (opts.lines) { try { var rf = S.check(P.raw, opts.lines); if (rf.ok && rf.state === 'complete') return { ok: false, reason: 'finished' }; } catch (e10) { /* plan on */ } }
      var ft = fromText == null ? null : S.funcLine(P, fromText);
      if (fromText != null && !ft) return { ok: false, reason: 'unknown' };
      return plan(P.inner, ft, { word: opts.word });
    }
    var norm = S.normalize(fromText == null ? P.body : fromText);
    // the whole work so far (opts.lines): finished means there is no next move
    if (opts.lines) {
      try { var rr = S.check(P.raw, opts.lines, opts.word ? { word: true } : undefined); if (rr.ok && rr.state === 'complete') return { ok: false, reason: 'finished' }; } catch (e9) { /* plan on */ }
    }
    // a one-word classification (extension 7): the one move is to decide the type (the word itself is never shown)
    // a classify story from the start marks nothing (its hidden target is the English story, the student reads the story)
    // a data list (Part 4, item 13): the move is to work out the statistic, or, for an association alone, to decide its
    // direction (the word is never shown); a story from the start marks nothing (its hidden target is the data problem)
    if (P.kind === 'data') {
      var dAssoc = P.data.asks.length === 1 && P.data.asks[0] === 'association', dMove = dAssoc ? 'classify' : 'compute-statistic';
      var dOut = { ok: true, move: dMove, focus: opts.word && fromText == null ? { start: 0, end: 0 } : whole(norm), text: opts.word && fromText == null ? '' : norm, kind: 'data', stat: P.data.asks[0], dataLine: P.data.values ? P.data.values.join(', ') : null };
      return dOut;
    }
    if (P.kind === 'classify') return opts.word && fromText == null ? { ok: true, move: 'classify', focus: { start: 0, end: 0 }, text: '', kind: 'classify' } : { ok: true, move: 'classify', focus: whole(norm), text: norm, kind: 'classify' };
    // a meaning question (extension 9, Part 4): the one move is to say what the part means in the story; nothing of the
    // question is marked (the choices are words, and the letter picked is the whole answer)
    if (P.kind === 'interpret') return { ok: true, move: 'interpret', focus: { start: 0, end: 0 }, text: '', kind: 'interpret' };
    // extension 11: a story asking for the function starts like any story (its hidden text stays hidden); its example
    // is still the kind's own (builderFor: ew)
    if (P.kind === 'expwrite' && opts.word && fromText == null) return { ok: true, move: 'write-equation', focus: { start: 0, end: 0 }, text: '', kind: 'word', ew: true, seq: !!P.seq };
    if (P.kind === 'expwrite') return expWritePlan(P, fromText);
    // a story problem from the start: the move is to write the equation; its text stays hidden (the story is what to read)
    if (opts.word && fromText == null) return { ok: true, move: 'write-equation', focus: { start: 0, end: 0 }, text: '', kind: 'word' };
    // an equation in more than one letter (Part 3, extension 1): the engine names the move toward the target letter
    if (P.kind === 'literal') {
      var lp = S.literalNext ? S.literalNext(P, fromText) : null;
      if (!lp || !lp.ok) return { ok: false, reason: lp && lp.finished ? 'finished' : 'unknown' };
      return { ok: true, move: lp.move, focus: lp.focus, flip: !!lp.flip, text: norm, kind: 'statement' };
    }
    // expressions from words (Part 3, extension 2): the first move is to write the expression; the words are the line marked
    if (P.kind === 'words' && fromText == null) return { ok: true, move: 'write-equation', focus: whole(P.body), text: P.body, kind: 'word' };
    if (P.kind === 'vertex-form' || P.kind === 'vertex-point') return vertexPlan(P, fromText);   // Part 3, extension 10
    if (P.kind === 'system') {
      if (fromText == null) {
        var iso = /(^|\band\b)\s*[a-z]\s*=|=\s*[a-z]\s*($|\band\b)/.test(P.normalized || norm);
        return { ok: true, move: iso ? 'substitute' : 'add-equations', focus: whole(norm), text: norm, kind: 'system' };
      }
      // one letter found (x = 2): put it into an equation
      var one = /^[a-z]\s*=\s*-?[\d.\/]+$/.test(norm) || /^-?[\d.\/]+\s*=\s*[a-z]$/.test(norm);
      if (one) return { ok: true, move: 'substitute', focus: whole(norm), text: norm, kind: 'system' };
      // a line with one letter left (3x = 6, 2x + 4 = 10): solve it like any one-letter equation
      var letters = (norm.replace(/sqrt/g, '').match(/[a-z]/g) || []).filter(function (c, i, a) { return a.indexOf(c) === i; });
      if (letters.length === 1 && /=/.test(norm)) {
        try {
          var T1 = S.terms(norm), st1 = T1 && T1.ok && T1.sides.length === 2 ? statementPlan(P, norm, T1) : null;
          if (st1) return { ok: true, move: st1.move, focus: st1.focus, flip: !!st1.flip, text: norm, kind: 'system' };
        } catch (e8) { /* fall through */ }
      }
      // else keep working the equation on this line
      return { ok: true, move: 'undo-add-sub', focus: whole(norm), text: norm, kind: 'system' };
    }
    var L = S.parseLine(norm);
    if (L.error || L.kind === 'empty') return { ok: false, reason: 'unknown' };
    if (L.special || L.kind === 'prime') return { ok: false, reason: 'finished' };
    var T = S.terms(norm), out = null;
    // the letter alone with one number (h = 5) and the engine takes that line as the whole answer: finished (an
    // exponential equation reads as topic 'quadratic', whose plan would otherwise go on)
    if (fromText != null && /^\s*(?:[a-z]\s*=\s*-?[\d.\/]+|-?[\d.\/]+\s*=\s*[a-z])\s*$/.test(norm)) {
      try { var r1 = S.check(P.raw, [norm], opts.word ? { word: true } : undefined); if (r1.ok && r1.state === 'complete') return { ok: false, reason: 'finished' }; } catch (e7) { /* plan on */ }
    }
    // "Evaluate … for x = …": the first move is to put the number in place of the letter. The plan shows the expression
    // as written (not the "for x = …" part) with the letter marked.
    if (fromText == null && /^\s*evaluate\b/i.test(P.raw || '')) {
      var mE = /^\s*evaluate\s+(.+?)\s+(?:for|when|if)\s+([a-z])\s*=/i.exec(P.raw || ''), shown = mE ? S.normalize(mE[1]) : norm;
      var at0 = mE ? shown.indexOf(mE[2]) : -1;
      return { ok: true, move: 'substitute', focus: at0 >= 0 ? span(at0, at0 + 1) : whole(shown), text: shown, kind: 'expr' };
    }
    // the letter in an exponent (100(2)^h = 3200, 3^x = 81): undo the number in front, then write the other side as a
    // power of the same base (or read a table when it isn't one); never the quadratic formula. Finished once the letter
    // is alone.
    var expo = P.kind !== 'expr' && /\^\s*(?:\([^()]*[a-z][^()]*\)|[a-z])/.test(norm.replace(/sqrt/g, ''));
    if (expo) {
      var sides2 = norm.split(/<=|>=|=|<|>/), withX = /\^\s*(?:\([^()]*[a-z][^()]*\)|[a-z])/.test(sides2[0]) ? sides2[0] : sides2[1] || '';
      var front = /^\s*(-?\d+(?:\.\d+)?)\s*(?:\*\s*)?(?:\(\s*[\d.]+\s*\)|[\d.]+)\s*\^/.exec(withX);
      var at = norm.indexOf(withX.trim());
      if (front && Number(front[1]) !== 1) return { ok: true, move: 'undo-mult-div', focus: span(at, at + front[1].length), text: norm, kind: 'statement' };
      var rest = (withX === sides2[0] ? sides2[1] : sides2[0]) || '', base = /(?:\(\s*([\d.]+)\s*\)|([\d.]+))\s*\^/.exec(withX), c = Number(rest.trim());
      var bnum = base ? Number(base[1] || base[2]) : NaN, isPow = false;
      if (isFinite(c) && isFinite(bnum) && bnum > 1 && c > 0) { var lg = Math.log(c) / Math.log(bnum); isPow = Math.abs(lg - Math.round(lg)) < 1e-9; }
      if (/^\s*[a-z]\s*$/.test(rest) || /^\s*[a-z]\s*=/.test(norm)) return { ok: false, reason: 'finished' };
      return { ok: true, move: isPow ? 'rewrite-form' : 'read-table', focus: whole(norm), text: norm, kind: 'statement' };
    }
    if (P.kind === 'expr' || P.kind === 'words') {
      if (P.verb === 'factor') {
        var done = false;
        try { done = S.check(P.raw, [norm]).state === 'complete'; } catch (e0) { done = false; }
        if (done) return { ok: false, reason: 'finished' };
        out = { move: 'factor', focus: whole(norm) };
      } else out = exprPlan(P, norm, T && T.ok ? T : null);
    } else if (P.topic === 'quadratic' || (T && T.ok && T.sides.some(function (sd) { return sd.terms.some(function (u) { return u.power > 1; }); }))) {
      out = quadraticPlan(P, norm, T && T.ok ? T : null, P);
    } else if (T && T.ok && T.kind !== 'expr' && T.sides.length === 2) {
      out = statementPlan(P, norm, T);
    } else if (T && T.ok && T.kind !== 'expr') {
      out = { move: 'undo-add-sub', focus: whole(norm) };   // a chain inequality: work both ends
    } else out = null;
    if (!out) {
      var fin = false;
      try { var r = S.check(P.raw, [norm], opts.word ? { word: true } : undefined); fin = r.ok && r.state === 'complete'; } catch (e1) { fin = false; }
      return { ok: false, reason: fin ? 'finished' : 'unknown' };
    }
    return { ok: true, move: out.move, focus: out.focus, flip: !!out.flip, text: norm, kind: P.kind === 'expr' || P.kind === 'words' ? (P.verb === 'factor' ? 'factor' : 'expr') : 'statement' };
  }

  // Part 3, extension 11 (StepCheck kind 'expwrite'): writing an exponential function or a geometric sequence's
  // formula. The move is to write the function from the given numbers (the problem's numbers are the part marked);
  // once a function line is right but not yet a number times a power, to rewrite it (that line is marked).
  function expWritePlan(P, fromText) {
    var norm = fromText == null ? S.normalize(P.body || '') : S.normalize(fromText);
    if (!norm) return { ok: false, reason: 'unknown' };
    var fnLine = fromText != null && /=/.test(norm) && new RegExp('[a-z]\\*?\\(' + P.variable + '\\)\\s*=|^y\\s*=|_\\(?n\\)?\\s*=').test(norm);
    return { ok: true, move: fnLine ? 'rewrite-form' : 'write-equation', focus: whole(norm), text: norm, kind: 'expwrite', seq: !!P.seq };
  }

  // ------------------------------------------------------------- the menu (level 2)
  var FAMILIES = {
    statement: ['distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div', 'clear-fractions', 'flip-inequality', 'classify', 'square-root', 'factor', 'zero-product', 'quadratic-formula', 'complete-square', 'simplify-number'],
    expr: ['distribute', 'combine-like-terms', 'simplify-number', 'factor', 'exponent-rule', 'power', 'multiply-signed', 'add-signed'],
    factor: ['factor', 'distribute', 'combine-like-terms', 'exponent-rule'],
    word: ['write-equation', 'undo-add-sub', 'undo-mult-div', 'distribute'],
    system: ['substitute', 'add-equations', 'undo-add-sub', 'undo-mult-div'],
    expwrite: ['write-equation', 'read-table', 'rewrite-form', 'undo-mult-div', 'substitute'],
    data: ['compute-statistic', 'plot', 'read-table', 'simplify-number', 'classify'],   // data lists (Part 4, item 13)
    interpret: ['interpret', 'compare', 'read-table', 'classify', 'substitute'],   // extension 9 (Part 4)
    graph: ['graph', 'plot', 'read-table', 'compare', 'substitute']   // graphs (extension 6)
  };
  // the plain choices near each move (asked first, before the rest of the family)
  var NEAR = {
    distribute: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], 'combine-like-terms': ['distribute', 'undo-add-sub', 'undo-mult-div'],
    'undo-add-sub': ['undo-mult-div', 'combine-like-terms', 'distribute'], 'undo-mult-div': ['undo-add-sub', 'combine-like-terms', 'flip-inequality'],
    'flip-inequality': ['undo-mult-div', 'undo-add-sub', 'combine-like-terms'], 'clear-fractions': ['undo-add-sub', 'undo-mult-div', 'distribute'],
    classify: ['undo-add-sub', 'undo-mult-div', 'combine-like-terms'], 'square-root': ['undo-mult-div', 'factor', 'zero-product'],
    factor: ['distribute', 'zero-product', 'quadratic-formula'], 'zero-product': ['factor', 'undo-add-sub', 'square-root'],
    'quadratic-formula': ['factor', 'square-root', 'complete-square'], 'complete-square': ['quadratic-formula', 'factor', 'square-root'],
    'simplify-number': ['combine-like-terms', 'distribute', 'add-signed'], power: ['multiply-signed', 'add-signed', 'simplify-number'],
    'multiply-signed': ['add-signed', 'power', 'simplify-number'], 'add-signed': ['multiply-signed', 'power', 'simplify-number'],
    'exponent-rule': ['distribute', 'combine-like-terms', 'power'], 'write-equation': ['undo-add-sub', 'undo-mult-div', 'distribute'],
    substitute: ['add-equations', 'undo-add-sub', 'undo-mult-div'], 'add-equations': ['substitute', 'undo-add-sub', 'undo-mult-div'],
    interpret: ['compare', 'read-table', 'classify'],   // extension 9 (Part 4)
    // graphs (extension 6)
    plot: ['graph', 'read-table', 'substitute'], graph: ['plot', 'read-table', 'compare'], 'read-table': ['graph', 'plot', 'compare'], compare: ['graph', 'read-table', 'plot']
  };
  function menu(pl, seed, size) {
    size = size || 4;
    if (!pl || !pl.ok) return [];
    // substituting into an expression (an Evaluate problem): the other choices are the arithmetic that comes after it
    var fam = FAMILIES[pl.kind] || FAMILIES.statement, near = pl.move === 'substitute' && pl.kind === 'expr' ? ['multiply-signed', 'power', 'add-signed'] : pl.kind === 'expwrite' || pl.ew || pl.kind === 'data' ? [] : NEAR[pl.move] || [], out = [pl.move];
    near.concat(fam).forEach(function (m) { if (out.length < size && out.indexOf(m) < 0 && (m !== 'flip-inequality' || pl.kind === 'statement')) out.push(m); });
    var r = rng(String(seed) + '|' + pl.text + '|' + pl.move);
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var tmp = out[i]; out[i] = out[j]; out[j] = tmp; }
    return out;
  }

  // ------------------------------------------------------------- the picture (level 3)
  // Which picture shows the move on the line: the kinds src/pictures.js draws (tiles, termGroups, numberLine) and the
  // kinds src/visuals.js adds in section 3 (balance, area, tape, machine, ...). The page draws it; null means none.
  function visual(pl) {
    if (!pl || !pl.ok || pl.kind === 'classify' || pl.kind === 'interpret' || pl.kind === 'graph') return null;   // a one-word classification (Part 4) or a graph (the page's grid is its picture) has no picture of a move yet
    // a data list (Part 4, item 13): the dot plot of the data, nothing marked (pairs have no picture of a move here)
    if (pl.kind === 'data') return pl.dataLine && pl.move === 'compute-statistic' ? { model: 'dataPlot', line: pl.dataLine, focus: pl.focus } : null;
    if (!pl || !pl.ok || pl.kind === 'expwrite' || pl.ew) return null;
    var line = pl.text, m = pl.move;
    // Algebra 1 plan, Part 2, item 4: on a plain equation, putting like terms together and undoing adding or
    // subtracting get the "same pan vs both pans" balance (src/visuals.js contrast); when it refuses (a minus, a
    // solution that isn't positive, no like terms) the page draws `fallback` instead
    var eqn = pl.kind === 'statement' && /=/.test(line) && !/[<>≤≥]/.test(line) && !/\bor\b|\band\b/.test(line);
    if (m === 'distribute') return { model: 'area', line: line, focus: pl.focus };
    if (m === 'combine-like-terms') return eqn ? { model: 'contrast', mode: 'same-pan', fallback: 'balance', line: line, focus: pl.focus } : { model: 'termGroups', line: line, focus: pl.focus };
    if (m === 'undo-add-sub' && eqn) return { model: 'contrast', mode: 'both-pans', fallback: 'balance', line: line, focus: pl.focus, flip: !!pl.flip };
    if (m === 'undo-add-sub' || m === 'undo-mult-div' || m === 'flip-inequality' || m === 'clear-fractions' || m === 'classify') return { model: 'balance', line: line, focus: pl.focus, flip: !!pl.flip };
    if (m === 'add-signed' || m === 'multiply-signed') return { model: 'numberLine', line: line, focus: pl.focus };
    if (m === 'factor' || m === 'zero-product') return { model: 'area', line: line, focus: pl.focus };
    if (m === 'square-root' || m === 'quadratic-formula' || m === 'complete-square') return { model: 'parabola', line: line, focus: pl.focus };
    if (m === 'substitute' || m === 'write-equation') return { model: 'machine', line: line, focus: pl.focus };
    if (m === 'power' || m === 'simplify-number' || m === 'exponent-rule') return { model: 'tiles', line: line, focus: pl.focus };
    return null;
  }

  // ------------------------------------------------------------- the example (level 4)
  // One short worked example of the same move with other numbers. Each builder gives { problem, steps, point } for a
  // random draw; example() tries draws until the engine finishes the steps, the answer isn't the student's, and no
  // number written in the student's problem appears in it.
  var LETTER = 'x';
  var BUILD = {
    distribute: function (r) {
      var a = pick([2, 3, 4, 5], r), b = pick([1, 2, 3, 4, 5, 6], r), x0 = pick([1, 2, 3, 4, 5], r), c = a * (x0 + b);
      return { problem: 'Solve ' + a + '(x + ' + b + ') = ' + c, steps: [a + 'x + ' + (a * b) + ' = ' + c, a + 'x = ' + (c - a * b), 'x = ' + x0], point: { key: 'why-distribute', params: { a: a, b: b, ab: a * b } } };
    },
    'combine-like-terms': function (r) {
      var a = pick([2, 3, 4, 5], r), b = pick([1, 2, 3], r), c = pick([1, 2, 3, 4, 5], r), x0 = pick([1, 2, 3, 4], r), d = (a + b) * x0 + c;
      return { problem: 'Solve ' + a + 'x + ' + b + 'x + ' + c + ' = ' + d, steps: [(a + b) + 'x + ' + c + ' = ' + d, (a + b) + 'x = ' + (d - c), 'x = ' + x0], point: { key: 'why-combine', params: { a: a, b: b, s: a + b } } };
    },
    'undo-add-sub': function (r) {
      var a = pick([2, 3, 4, 5], r), c = pick([1, 2, 3, 4, 5, 6, 7], r), x0 = pick([1, 2, 3, 4, 5], r), d = a * x0 + c;
      return { problem: 'Solve ' + a + 'x + ' + c + ' = ' + d, steps: [a + 'x = ' + (d - c), 'x = ' + x0], point: { key: 'why-undo-add', params: { c: c } } };
    },
    'undo-mult-div': function (r) {
      var a = pick([2, 3, 4, 5, 6], r), x0 = pick([2, 3, 4, 5, 7], r);
      return { problem: 'Solve ' + a + 'x = ' + (a * x0), steps: ['x = ' + x0], point: { key: 'why-undo-mult', params: { a: a } } };
    },
    'flip-inequality': function (r) {
      var a = pick([2, 3, 4, 5], r), x0 = pick([1, 2, 3, 4], r), op = pick(['<', '≤', '>', '≥'], r), flipped = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' }[op];
      return { problem: 'Solve −' + a + 'x ' + op + ' ' + (a * x0), steps: ['x ' + flipped + ' −' + x0], point: { key: 'why-flip', params: { a: a } } };
    },
    'clear-fractions': function (r) {
      var a = pick([2, 3, 4, 5], r), b = pick([1, 2, 3, 4], r), x0 = a * pick([1, 2, 3], r), c = x0 / a + b;
      return { problem: 'Solve x/' + a + ' + ' + b + ' = ' + c, steps: ['x + ' + (a * b) + ' = ' + (a * c), 'x = ' + x0], point: { key: 'why-clear', params: { a: a } } };
    },
    classify: function (r) {
      var a = pick([2, 3, 4, 5], r), b = pick([1, 2, 3], r), c = b + pick([2, 3, 4, 5], r);
      return { problem: 'Solve ' + a + 'x + ' + b + ' = ' + a + 'x + ' + c, steps: [b + ' = ' + c, 'no solution'], point: { key: 'why-classify', params: {} } };
    },
    'simplify-number': function (r) {
      var a = pick([2, 3, 4, 5, 6], r), b = pick([2, 3, 4], r), c = pick([1, 2, 3, 5], r);
      return { problem: 'Simplify ' + a + ' + ' + b + ' × ' + c, steps: [a + ' + ' + (b * c), String(a + b * c)], point: { key: 'why-order', params: {} } };
    },
    power: function (r) {
      var a = pick([2, 3, 4, 5, 6], r);
      return { problem: 'Simplify (−' + a + ')²', steps: ['(−' + a + ')(−' + a + ')', String(a * a)], point: { key: 'why-power', params: { a: a } } };
    },
    'multiply-signed': function (r) {
      var a = pick([2, 3, 4, 6, 7], r), b = pick([2, 3, 4, 5], r);
      return { problem: 'Simplify −' + a + ' × ' + b, steps: ['−' + (a * b)], point: { key: 'why-multiply-signed', params: {} } };
    },
    'add-signed': function (r) {
      var a = pick([5, 6, 7, 8, 9], r), b = pick([2, 3, 4], r);
      return { problem: 'Simplify −' + a + ' + ' + b, steps: ['−' + (a - b)], point: { key: 'why-add-signed', params: { a: a, b: b } } };
    },
    factor: function (r) {
      var p = pick([1, 2, 3, 4, 5], r), q = pick([1, 2, 3, 6, 7], r);
      if (p === q) q = q + 1;
      return { problem: 'Factor x² + ' + (p + q) + 'x + ' + (p * q), steps: ['(x + ' + p + ')(x + ' + q + ')'], point: { key: 'why-factor', params: { p: p, q: q, s: p + q, m: p * q } } };
    },
    'zero-product': function (r) {
      var p = pick([2, 3, 4, 5, 6], r), q = pick([1, 2, 3, 7, 8], r);
      return { problem: 'Solve (x − ' + p + ')(x + ' + q + ') = 0', steps: ['x − ' + p + ' = 0 or x + ' + q + ' = 0', 'x = ' + p + ' or x = −' + q], point: { key: 'why-zero-product', params: {} } };
    },
    'square-root': function (r) {
      var k = pick([3, 4, 5, 6, 7, 8, 9], r);
      return { problem: 'Solve x² = ' + (k * k), steps: ['x = ±' + k], point: { key: 'why-square-root', params: { k: k } } };
    },
    'quadratic-formula': function (r) {
      var p = pick([1, 2, 3], r), q = pick([4, 5, 6], r), b = q - p, c = -p * q, disc = b * b - 4 * c, root = Math.round(Math.sqrt(disc));
      return { problem: 'Solve x² + ' + coefText(b, 'x') + ' − ' + (p * q) + ' = 0', steps: ['x = (−' + b + ' ± √(' + (b * b) + ' + ' + (4 * p * q) + '))/2', 'x = (−' + b + ' ± ' + root + ')/2', 'x = ' + p + ' or x = −' + q], point: { key: 'why-formula', params: {} } };
    },
    'complete-square': function (r) {
      var h = pick([1, 2, 3, 4], r), k = pick([1, 4, 9, 16], r), c = k - h * h, sq = Math.round(Math.sqrt(k));
      return { problem: 'Solve x² + ' + (2 * h) + 'x = ' + lead(c) + ' by completing the square', steps: ['x² + ' + (2 * h) + 'x + ' + (h * h) + ' = ' + k, '(x + ' + h + ')² = ' + k, 'x + ' + h + ' = ±' + sq, 'x = ' + lead(-h + sq) + ' or x = ' + lead(-h - sq)], point: { key: 'why-complete', params: { h: h, hh: h * h } } };
    },
    'exponent-rule': function (r) {
      var a = pick([2, 3, 4], r), b = pick([2, 3, 5], r);
      return { problem: 'Simplify x^' + a + ' · x^' + b, steps: ['x^' + (a + b)], point: { key: 'why-exponent', params: { a: a, b: b } } };
    },
    substitute: function (r) {
      var a = pick([2, 3, 4, 5], r), b = pick([1, 2, 3, 6], r), x0 = pick([2, 3, 4, 5], r);
      return { problem: 'Evaluate ' + a + 'x + ' + b + ' for x = ' + x0, steps: [a + '(' + x0 + ') + ' + b, String(a * x0 + b)], point: { key: 'why-substitute', params: { x: x0 } } };
    },
    'write-equation': function (r) {
      var a = pick([5, 8, 10, 12], r), b = pick([2, 3, 4, 6], r), n = pick([4, 5, 6, 7], r), c = a + b * n;
      return { problem: 'Solve ' + a + ' + ' + b + 'w = ' + c, story: { key: 'ex-story-saving', params: { a: a, b: b, c: c } }, steps: [a + ' + ' + b + 'w = ' + c, b + 'w = ' + (c - a), 'w = ' + n], point: { key: 'why-write', params: {} } };
    },
    'add-equations': function (r) {
      var x0 = pick([1, 2, 3, 4], r), y0 = pick([1, 2, 3, 5], r), a = pick([2, 3], r);
      return { problem: 'Solve the system: ' + a + 'x + y = ' + (a * x0 + y0) + ' and x − y = ' + (x0 - y0), steps: [(a + 1) + 'x = ' + ((a + 1) * x0), 'x = ' + x0, 'y = ' + y0], point: { key: 'why-add-equations', params: {} } };
    }
  };
  // substitution in a system: put the expression for y into the other equation (not an "Evaluate" problem)
  BUILD['substitute-system'] = function (r) {
    var a = pick([2, 3, 4], r), x0 = pick([1, 2, 3, 4], r), y0 = a * x0, c = x0 + y0;
    return { problem: 'Solve the system: y = ' + a + 'x and x + y = ' + c, steps: ['x + ' + a + 'x = ' + c, (a + 1) + 'x = ' + c, 'x = ' + x0, 'y = ' + a + '(' + x0 + ')', 'y = ' + y0], point: { key: 'why-substitute-system', params: {} } };
  };
  // rewrite-form on an expression: two fractions with different bottoms get the same bottom (one bottom a multiple of the other)
  BUILD['rewrite-form'] = function (r) {
    var gcd = function (a, b) { return b ? gcd(b, a % b) : a; };
    var d1 = 2, k = 2, n = 1, d2 = 4;
    // a sum that is already in lowest terms and below 1, so the second line finishes the example
    for (var i = 0; i < 8; i++) {
      var D1 = pick([2, 3, 5], r), K = pick([2, 3], r), N = pick([1, 2], r);
      if (K + N < D1 * K && gcd(K + N, D1 * K) === 1) { d1 = D1; k = K; n = N; d2 = D1 * K; break; }
    }
    return { problem: 'Simplify 1/' + d1 + ' + ' + n + '/' + d2, steps: [k + '/' + d2 + ' + ' + n + '/' + d2, (k + n) + '/' + d2], point: { key: 'why-rewrite-fraction', params: { d1: d1, d2: d2, k: k } } };
  };
  // rewrite-form on an equation with the letter in the exponent: write the other side as a power of the same base
  BUILD['rewrite-form-power'] = function (r) {
    var b = pick([2, 3, 5], r), e = pick([2, 3, 4], r), c = Math.pow(b, e);
    return { problem: 'Solve ' + b + '^x = ' + c, steps: [b + '^x = ' + b + '^' + e, 'x = ' + e], point: { key: 'why-rewrite-power', params: { b: b, c: c, e: e } } };
  };
  // vertex form (Part 3, extension 10): complete the square to write a function in vertex form, and read the vertex
  // of a function written in vertex form (the point only; whether it is a maximum or a minimum is never shown)
  BUILD['complete-square-vertex'] = function (r) {
    var h = pick([1, 2, 3, 4, 5], r), c = pick([1, 3, 6, 7, 8, 10], r), hh = h * h, k = c - hh;
    return { problem: 'Write y = x² + ' + (2 * h) + 'x + ' + c + ' in vertex form', steps: ['y = (x² + ' + (2 * h) + 'x + ' + hh + ') − ' + hh + ' + ' + c, 'y = (x + ' + h + ')² ' + (k < 0 ? '− ' + num(-k) : '+ ' + num(k))], point: { key: 'why-complete-vertex', params: { b: 2 * h, h: h, hh: hh } } };
  };
  BUILD.interpret = function (r) {
    var h = pick([1, 3, 4, 5, 6, 7], r), k = pick([1, 3, 4, 6, 8, 9], r), sh = pick([1, -1], r), sk = pick([1, -1], r);
    return { problem: 'Find the vertex of y = (x ' + (sh > 0 ? '− ' : '+ ') + h + ')² ' + (sk > 0 ? '+ ' : '− ') + k, steps: ['(' + lead(sh * h) + ', ' + lead(sk * k) + ')'], point: { key: 'why-vertex', params: {} } };
  };
  BUILD['check-answer'] = BUILD['undo-add-sub'];
  // ---- data lists (Part 4, item 13): a worked example of the same statistic on other numbers, each line one the engine
  // checks (the ordered list, a labeled value, a calculation); used for a data problem's plan only (builderFor)
  function dataExample(stat, r) {
    var ri = function (a, b) { return a + Math.floor(r() * (b - a + 1)); }, i, n = /^(?:q1|q3|iqr|min|max)$/.test(stat) ? 7 : stat === 'mean' ? 4 : 5;
    var vals = [];
    for (i = 0; i < n; i++) vals.push(ri(2, 24));
    if (stat === 'mode') { vals[3] = vals[1]; vals[4] = vals[1]; }
    var srt = vals.slice().sort(function (a, b) { return a - b; }), L = vals.join(', '), half = Math.floor(n / 2);
    var med = function (a) { var k = a.length; return k % 2 ? a[(k - 1) / 2] : (a[k / 2 - 1] + a[k / 2]) / 2; };
    var sum = vals.reduce(function (a, b) { return a + b; }, 0), mean = sum / n, pt = { key: 'why-data-stat', params: {} }, f = S.fmtNum;
    var lower = srt.slice(0, half), upper = srt.slice(n - half), q1 = med(lower), q3 = med(upper);
    if (stat === 'mean') return { problem: 'Find the mean of ' + L + '.', steps: [vals.join(' + ') + ' = ' + sum, sum + '/' + n + ' = ' + String(mean)], point: pt };
    if (stat === 'median') return { problem: 'Find the median of ' + L + '.', steps: [srt.join(', '), 'median = ' + f(med(srt))], point: pt };
    if (stat === 'mode') return { problem: 'Find the mode of ' + L + '.', steps: [srt.join(', '), 'mode = ' + vals[1]], point: pt };
    if (stat === 'range') return { problem: 'Find the range of ' + L + '.', steps: [srt.join(', '), 'range = ' + srt[n - 1] + ' − ' + srt[0] + ' = ' + (srt[n - 1] - srt[0])], point: pt };
    if (stat === 'q1' || stat === 'min') return { problem: 'Find the first quartile of ' + L + '.', steps: [srt.join(', '), 'lower half: ' + lower.join(', '), 'Q1 = ' + f(q1)], point: pt };
    if (stat === 'q3' || stat === 'max') return { problem: 'Find the third quartile of ' + L + '.', steps: [srt.join(', '), 'upper half: ' + upper.join(', '), 'Q3 = ' + f(q3)], point: pt };
    if (stat === 'iqr') return { problem: 'Find the interquartile range of ' + L + '.', steps: [srt.join(', '), 'Q1 = ' + f(q1) + ', Q3 = ' + f(q3), 'IQR = ' + f(q3) + ' − ' + f(q1) + ' = ' + f(q3 - q1)], point: pt };
    if (stat === 's' || stat === 'sd' || stat === 'sigma') {
      var ss = vals.reduce(function (a, v) { return a + (v - mean) * (v - mean); }, 0), pop = stat === 'sigma', sd = Math.sqrt(ss / (pop ? n : n - 1));
      return { problem: 'Find the ' + (pop ? 'population' : 'sample') + ' standard deviation of ' + L + '. Round to the nearest tenth.', steps: ['mean = ' + f(mean), (pop ? 'σ' : 's') + ' ≈ ' + (Math.round(sd * 10) / 10).toFixed(1)], point: pt };
    }
    if (stat === 'count') { var c = srt[2]; return { problem: 'Make a dot plot of ' + L + '. How many values are greater than ' + c + '?', steps: [srt.join(', '), String(srt.filter(function (v) { return v > c; }).length)], point: pt }; }
    if (stat === 'r') {
      var xs = [1, 2, 3, 4, 5], k = ri(2, 4), ys = xs.map(function (x) { return k * x + ri(-2, 2); }), pr = xs.map(function (x, j) { return '(' + x + ', ' + ys[j] + ')'; }).join(', ');
      var my = ys.reduce(function (a, b) { return a + b; }, 0) / 5, sxy = 0, syy = 0;
      xs.forEach(function (x, j) { sxy += (x - 3) * (ys[j] - my); syy += (ys[j] - my) * (ys[j] - my); });
      var rv = sxy / Math.sqrt(10 * syy);
      return { problem: 'Find the correlation coefficient r for ' + pr + '. Round to the nearest hundredth.', steps: ['r ≈ ' + (Math.round(rv * 100) / 100).toFixed(2)], point: pt };
    }
    return { problem: '', steps: [], point: pt };
  }
  // Part 3, extension 11: an exponential function from two points, and a geometric sequence's explicit formula (the
  // StepCheck kind 'expwrite'); used for that kind's plans only (builderFor)
  BUILD['exp-write'] = function (r) {
    var a = pick([3, 4, 5, 10], r), b = pick([2, 3, 4, 5], r);
    return { problem: 'Write the exponential function through (0, ' + a + ') and (1, ' + (a * b) + ')', steps: ['b = ' + (a * b) + '/' + a, 'y = ' + a + '(' + b + ')^x'], point: { key: 'why-exp-write', params: { a: a, ab: a * b, b: b } } };
  };
  BUILD['exp-write-seq'] = function (r) {
    var a = pick([3, 4, 5, 10], r), q = pick([2, 3, 4, 5], r);
    return { problem: 'Write an explicit formula for the geometric sequence ' + [a, a * q, a * q * q, a * q * q * q].join(', ') + ', …', steps: ['r = ' + (a * q) + '/' + a, 'a_n = ' + a + '(' + q + ')^(n - 1)'], point: { key: 'why-seq-write', params: { a: a, q: q } } };
  };
  // the builder for a plan: the system version of substitute when the plan is about a system, the power version of
  // rewrite-form when the plan is about an equation
  function builderFor(pl) {
    if (pl.kind === 'data') return function (r) { return dataExample(pl.stat, r); };   // Part 4, item 13
    if (pl.kind === 'expwrite' || pl.ew) return pl.seq ? BUILD['exp-write-seq'] : BUILD['exp-write'];
    if (pl.move === 'substitute' && pl.kind === 'system') return BUILD['substitute-system'];
    if (pl.move === 'rewrite-form' && pl.kind !== 'expr') return BUILD['rewrite-form-power'];
    if (pl.move === 'complete-square' && pl.vertex) return BUILD['complete-square-vertex'];
    return BUILD[pl.move];
  }
  function example(pl, P, seed, opts) {
    if (!pl || !pl.ok || (!BUILD[pl.move] && pl.kind !== 'data') || pl.kind === 'classify' || pl.kind === 'interpret' || pl.kind === 'graph') return null;   // the classify builder is for special solution sets
    // a data list's association alone is a one-word answer: no example of the move (one ending on one word would give
    // the other away), like a classification
    if (pl.kind === 'data' && pl.move !== 'compute-statistic') return null;
    var taken = numbersIn(P && P.raw), r = rng(String(seed) + '|' + pl.move + '|' + (P && P.raw)), build = builderFor(pl);
    for (var tries = 0; tries < 24; tries++) {
      var ex = build(r), nums = numbersIn(ex.problem), clash = false;
      for (var k in nums) if (Object.prototype.hasOwnProperty.call(nums, k) && taken[k] && k !== '0' && k !== '1' && k !== '2') clash = true;
      if (clash && tries < 20) continue;
      var v;
      try { v = S.verifyExample(ex.problem, ex.steps, P && P.ok ? P : null); } catch (e) { v = { ok: false }; }
      if (!v.ok) continue;
      // nothing in it may give the student's answer away (a shared root, say): the answer-leak guard on every line
      var leaks = false;
      // (extension 11: the sequence example's point sentence says "r = {q}", so that ratio goes through the guard too)
      var said = (pl.kind === 'expwrite' || pl.ew) && ex.point && ex.point.params && ex.point.params.q != null ? ['r = ' + ex.point.params.q] : [];
      try { leaks = P && P.ok && [ex.problem].concat(ex.steps, said).some(function (w) { return !!S.leakCheck(w, P, opts && opts.leak); }); } catch (e2) { leaks = false; }
      if (leaks) continue;
      return { problem: ex.problem, story: ex.story || null, steps: ex.steps, point: ex.point, move: pl.move };
    }
    return null;
  }

  return { plan: plan, menu: menu, visual: visual, example: example, families: FAMILIES, builders: Object.keys(BUILD) };
}));
