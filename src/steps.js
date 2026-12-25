/*
 * Algebra Step Checker: "What's next?" (small steps, part 1, section 2). From the last correct line of the student's
 * work (or the problem), it plans the next move and gives four levels of help, none of which shows the next line:
 *   plan(P, fromText, opts) -> { ok: true, move, focus: { start, end } (a span of the normalized line to highlight),
 *     text (the normalized line), flip (an inequality whose sign turns), kind: 'statement' | 'expr' | 'factor' |
 *     'word' | 'system' } or { ok: false, reason: 'finished' | 'unknown' | 'special' | 'round' }. 'round' (Step A1): on
 *     a problem that says "Round to …" the work is right and only the rounding is left (the engine's 'fin-round'), so
 *     no move is named from the line's shape; the page says the engine's own sentence. An Evaluate problem's first plan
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
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), function () { return require('./steps-config.js'); });
  else root.StepCheckSteps = factory(root.StepCheck, function () { return root.StepCheckStepsConfig; });
}(typeof self !== 'undefined' ? self : this, function (S, getConfig) {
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
  // K03: a line whose every letter term has 0 in front (0x = −9, 0x + 5 = 9, 0x^2 = 5, 0y = 6), at least one of them:
  // no "undo multiplying or dividing" (that leads into dividing by 0); the line is one to decide. Returns that term.
  function zeroLetter(T) {
    var found = null, all = true;
    (T.sides || []).forEach(function (sd) {
      sd.terms.forEach(function (u) { if (!u.variable) return; if (u.coef.n === 0) { if (!found) found = u; } else all = false; });
    });
    return found && all ? found : null;
  }
  function zeroLetterPlan(T) {
    var z = zeroLetter(T);
    return z ? { move: 'classify', desc: 'zero-letter', letter: String(z.variable).replace(/[^a-z]/g, '').charAt(0) || null, focus: span(z.start, z.end) } : null;
  }
  // a number term written as one fraction with a bar whose written top and bottom are not its lowest terms (18/9, 10/4)
  function reducible(u) {
    var m = /^[+\-−]?\s*(\d+)\s*\/\s*(\d+)$/.exec(String(u.text || '').trim());
    return !!m && u.written === 'fraction' && (Number(m[1]) !== Math.abs(u.coef.n) || Number(m[2]) !== u.coef.d);
  }
  function statementPlan(P, norm, T) {
    var sides = T.sides, i, s, t;
    var ineq = T.kind === 'inequality';
    // 1. parentheses with a number in front (or a minus): distribute
    for (s = 0; s < sides.length; s++) if (sides[s].groups.length) { var g = sides[s].groups[0]; return { move: 'distribute', focus: span(g.start, g.end) }; }
    // 1b. the letter alone and one number written with a bar that is not in lowest terms across (x = 18/9, x = 10/4): the
    // letter is by itself, so simplify the number (as the engine's verdict says), never clear the fractions
    if (sides.length === 2) for (s = 0; s < 2; s++) {
      var lone = sides[s].terms, across = sides[1 - s].terms;
      if (lone.length === 1 && lone[0].variable && lone[0].power === 1 && lone[0].coef.n === 1 && lone[0].coef.d === 1 &&
        across.length === 1 && !across[0].variable && reducible(across[0])) return { move: 'simplify-number', focus: span(across[0].start, across[0].end) };
    }
    // 2. a fraction or decimal coefficient: clear the fractions (a fraction with no letter, like 1/2 alone, counts too)
    for (s = 0; s < sides.length; s++) for (i = 0; i < sides[s].terms.length; i++) {
      t = sides[s].terms[i];
      // (but the letter alone on its side with only whole numbers across, x/6 = −2 or 0.5x = 3, undoes the multiplying
      // or dividing: step 7; review 2-16)
      if ((t.coef.d !== 1 || t.written === 'decimal') && !(t.variable && sides[s].terms.length === 1 && sides.length === 2 &&
        sides[1 - s].terms.every(function (u) { return !u.variable && u.coef.d === 1 && u.written !== 'decimal'; }))) return { move: 'clear-fractions', focus: span(t.start, t.end) };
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
    // 4b. every letter term has 0 in front (0x = −9): decide what it says, never divide by 0 (K03)
    var zp = zeroLetterPlan(T);
    if (zp) return zp;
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
    // a − (−b) or a + (−b), the whole line two signed numbers: add or subtract them (4 − (−9) becomes 4 + 9)
    if (/^\s*-?\d+(?:\.\d+)?\s*[+\-]\s*\(\s*-\s*\d+(?:\.\d+)?\s*\)\s*$/.test(norm)) return { move: 'add-signed', focus: whole(norm) };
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
    // K04: the letter to the power 0 or 1 (2x^0, 3x^1): an exponent rule writes it more simply
    var p01 = P.numeric ? null : /[a-z]\s*\^\s*\(?\s*[01](?![\d.])\s*\)?/.exec(norm);
    if (p01) return { move: 'exponent-rule', focus: span(p01.index, p01.index + p01[0].length) };
    // the letter to the power 0 or 1 (2x^0, 2x^1): an exponent rule, the power marked (Simplify review K04 part 4)
    var tp = p01 || P.numeric ? null : new RegExp(P.variable + '\\s*\\^\\s*(?:0+|0*1)(?![\\d.])').exec(norm);
    if (tp) return { move: 'exponent-rule', focus: span(tp.index, tp.index + tp[0].length) };
    if (P.numeric || (T && T.ok && !T.variables.length)) return numericPlan(norm, T, P.raw);
    // products of groups, powers of groups: multiply them out (desc: the words that fit it at hint 4, review 2-16)
    if (!T || !T.ok) return { move: 'distribute', focus: whole(norm), desc: /\)\s*\^\s*2(?![\d.])/.test(norm) ? 'power-group' : /\)\s*\*?\s*\(/.test(norm) ? 'groups' : null };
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
      var zq = zeroLetterPlan(T);   // K03: 0x^2 = 5 or 0x > 5 is a line to decide, never "undo multiplying" or the formula
      if (zq) return zq;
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

  // The one part of a graph problem to look at first ("What's next?" level 1; the December 2026 review, 4.4): its first
  // equation or inequality, else the first point written in it, else a "7 units to the right" phrase. A part that is
  // the answer as written (a point to plot) is never marked: then the whole line, as before. An empty line marks nothing.
  // The math runs of a normalized line: numbers, letters standing alone, signs and brackets; a word of two letters or
  // more, a comma, a colon or a sentence's period ends one. Only a run with a letter and =, < or > is an equation.
  function mathRuns(s) {
    var runs = [], at = -1, i = 0, c, j;
    function close(end) { if (at >= 0) runs.push({ start: at, end: end }); at = -1; }
    while (i < s.length) {
      c = s.charAt(i);
      if (c >= 'a' && c <= 'z') {
        j = i; while (j < s.length && s.charAt(j) >= 'a' && s.charAt(j) <= 'z') j++;
        // a letter standing alone, or abs( / sqrt( (how the engine writes |x| and √), stays in the run
        if (j - i === 1 || (/^(?:abs|sqrt)$/.test(s.slice(i, j)) && s.charAt(j) === '(')) { if (at < 0) at = i; } else close(i);
        i = j; continue;
      }
      if (/[\d+\-*\/^()<>=\s]/.test(c) || (c === '.' && /\d/.test(s.charAt(i + 1)))) { if (at < 0 && c !== ' ') at = i; }
      else close(i);
      i++;
    }
    close(s.length);
    return runs.map(function (r) { var t = s.slice(r.start, r.end), e = r.start + t.replace(/\s+$/, '').length; return { start: r.start, end: e, text: s.slice(r.start, e) }; });
  }
  var GRAPH_PARTS = [
    /\(\s*-?[\d.\/]+\s*,\s*-?[\d.\/]+\s*\)/g,
    /\b\d+(?:\.\d+)?\s+units?\s+(?:to\s+the\s+)?(?:right|left|up|down)\b/g
  ];
  function graphFocus(P, gt) {
    if (!gt) return span(0, 0);
    var ans = S.normalize(String(P.answerText || '')).replace(/\s+/g, '');
    function fits(start, end) {
      var part = gt.slice(start, end);
      return end > start && end - start < gt.length && S.normalize(part).replace(/\s+/g, '') !== ans;
    }
    var runs = mathRuns(gt);
    for (var r = 0; r < runs.length; r++) {
      if (/[a-z]/.test(runs[r].text) && /[<>=]/.test(runs[r].text) && fits(runs[r].start, runs[r].end)) return span(runs[r].start, runs[r].end);
    }
    for (var i = 0; i < GRAPH_PARTS.length; i++) {
      var re = new RegExp(GRAPH_PARTS[i].source, 'g'), m;
      while ((m = re.exec(gt))) if (fits(m.index, m.index + m[0].length)) return span(m.index, m.index + m[0].length);
    }
    return whole(gt);
  }

  // a named form written with its sides swapped as the last line (4x − 14 = g(x)): the engine's verdict says what is left
  // (fin-swap, Simplify review K14), so the plan says the same and names no move (the line has nothing left to distribute
  // or work out). Read only when the line looks like one, then confirmed by the engine on the lines.
  var SWAP_SIDE = /^\s*([a-z](?:\s*\(\s*[a-z]\s*\))?|[a-z]_\{?[a-z0-9]+\}?)\s*$/i;
  function swapPlan(P, fromText, opts) {
    var t = String(fromText == null ? '' : fromText), halves = t.split('=');
    if (!opts.lines || halves.length !== 2 || !SWAP_SIDE.test(halves[1]) || SWAP_SIDE.test(halves[0])) return null;
    var r = null;
    try { r = S.check(P.raw, opts.lines, opts.word ? { word: true } : undefined); } catch (e) { r = null; }
    if (!r || !r.ok || r.messageKey !== 'fin-swap') return null;
    return { ok: false, reason: 'swap', name: (r.messageParams && r.messageParams.v) || String(halves[1]).replace(/\s+/g, '') };
  }

  function plan(P, fromText, opts) {
    opts = opts || {};
    if (!P || !P.ok) return { ok: false, reason: 'unknown' };
    var swp = fromText == null ? null : swapPlan(P, fromText, opts);
    if (swp) return swp;
    // a problem that says "Round to …" (Step A1): the engine says every step is right and the answer only needs
    // rounding ("x = 10/3" or "x = 3.33" when the tenth is asked). The line's shape would name a move that is not the
    // next one (clear the fractions), so there is no move: the reason is 'round'. A data list's statistic keeps its
    // own plan below.
    if (P.round && P.kind !== 'data' && fromText != null) {
      try {
        var rq = S.check(P.raw, opts.lines || [fromText], opts.word ? { word: true } : undefined);
        if (rq.ok && rq.firstWrong < 0 && rq.state === 'incomplete' && rq.messageKey === 'fin-round') return { ok: false, reason: 'round' };
      } catch (e13) { /* plan on */ }
    }
    // function notation (Algebra 1 plan, Part 3, item 12): the plan of the plain problem the rule stands for, from the
    // line with the function names resolved; a graph phrase (compare) has no move to plan
    // graphs (Part 4, item 15a; extension 6): the move a graph problem asks for: plot a point, draw or read the graph,
    // read a table, compare two functions. Nothing on the line is marked (the answer is a point or a picture, never the
    // next line); finished when the engine says the work is complete
    if (P.kind === 'graph') {
      if (opts.lines) { try { var rg = S.check(P.raw, opts.lines, opts.word ? { word: true } : undefined); if (rg.ok && rg.state === 'complete') return { ok: false, reason: 'finished' }; } catch (e11) { /* plan on */ } }
      var gm = P.graph.mode;
      var gmove = gm === 'plot' || (gm === 'move' && P.graph.targets) ? 'plot' : gm === 'compare' ? 'compare' : gm === 'cross' && P.graph.table ? 'read-table' : 'graph';
      // the slope of a line read from its graph: divide the change in y by the change in x (review 2-16), then work out
      // that number
      var gslope = gm === 'read' && (P.graph.asks || []).length && P.graph.asks.every(function (a) { return a.ask && a.ask.type === 'slope'; });
      if (gslope) gmove = fromText == null ? 'unit-rate' : 'simplify-number';
      // a story from the start marks nothing (its hidden target is not the text the student reads); otherwise the whole line
      var gt = opts.word && fromText == null ? '' : S.normalize(fromText == null ? (P.body || P.raw) : fromText);
      // from the problem, one part of it is marked (review 2026-12, 4.4): graphFocus; from a line, the whole line
      var gout = { ok: true, move: gmove, focus: fromText == null ? graphFocus(P, gt) : { start: 0, end: gt.length }, text: gt, kind: 'graph' };
      if (gslope && fromText == null) gout.desc = 'slope';
      return gout;
    }
    if (P.kind === 'func') {
      if (!P.inner) return { ok: false, reason: 'unknown' };
      if (opts.lines) { try { var rf = S.check(P.raw, opts.lines); if (rf.ok && rf.state === 'complete') return { ok: false, reason: 'finished' }; } catch (e10) { /* plan on */ } }
      var ft = fromText == null ? null : S.funcLine(P, fromText);
      if (fromText != null && !ft) return { ok: false, reason: 'unknown' };
      return plan(P.inner, ft, { word: opts.word });
    }
    // a label in front of number work ("x = -8 + 10", the story's grey text asks for x): plan from the work after it,
    // as check() reads it, and mark the part in the line as written (Simplify review K02, part 2)
    if (fromText != null && P.kind === 'expr' && P.numeric && S.labelWork) {
      var lw = S.labelWork(P, fromText);
      if (lw) {
        var lp = plan(P, lw, opts), full = S.normalize(fromText), lwn = S.normalize(lw), at = full.lastIndexOf(lwn);
        if (lp.ok && lp.text === lwn && at >= 0 && lp.focus) { lp.focus = { start: lp.focus.start + at, end: lp.focus.end + at }; lp.text = full; }
        return lp;
      }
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
    // a story problem from the start: the move is to write the equation; its text stays hidden (the story is what to read).
    // A story whose answer is one number (a Simplify or Evaluate target, P.numeric) has no equation to write: the move is
    // the first piece of number work its hidden target needs, put the number in on an Evaluate story (ideas step 1
    // review, as side work like "5 + 1 + 13 + 9 + 12 = 40" is accepted), still with nothing marked
    if (opts.word && fromText == null && P.kind === 'expr' && P.numeric) {
      var evs = /^\s*(?:evaluate|eval[uú]a|evaluar)\b/i.test(P.raw || ''), nb = null;
      if (!evs) { try { nb = numericPlan(S.normalize(P.body), S.terms(S.normalize(P.body)), P.raw); } catch (e12) { nb = null; } }
      return { ok: true, move: evs ? 'substitute' : nb ? nb.move : 'simplify-number', focus: { start: 0, end: 0 }, text: '', kind: 'expr' };
    }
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
          if (st1) { var so1 = { ok: true, move: st1.move, focus: st1.focus, flip: !!st1.flip, text: norm, kind: 'system' }; if (st1.desc) { so1.desc = st1.desc; so1.letter = st1.letter; } return so1; }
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
    var res = { ok: true, move: out.move, focus: out.focus, flip: !!out.flip, text: norm, kind: P.kind === 'expr' || P.kind === 'words' ? (P.verb === 'factor' ? 'factor' : 'expr') : 'statement' };
    if (out.desc) res.desc = out.desc;
    if (out.letter) res.letter = out.letter;
    return res;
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
      var a = pick([2, 3, 4, 5], r), b = pick([2, 3, 4], r), c = pick([1, 2, 3, 4, 5], r), x0 = pick([1, 2, 3, 4], r), d = (a + b) * x0 + c;   // never 1x (review 4b-10)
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
    // the letter alone over a fraction to simplify (x = 18/9): divide both sides, write the fraction, then simplify it
    'simplify-number-statement': function (r) {
      var a = pick([2, 3, 4, 6], r), q = pick([3, 4, 5, 7].filter(function (x) { return x !== a; }), r), b = a * q;
      return { problem: 'Solve ' + a + 'x = ' + b, steps: ['x = ' + b + '/' + a, 'x = ' + q], point: { key: 'why-simplify-fraction', params: { a: a, b: b, q: q } } };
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
      return { problem: 'Solve x² + ' + (2 * h) + 'x = ' + lead(c) + ' by completing the square', steps: ['x² + ' + (2 * h) + 'x + ' + (h * h) + ' = ' + k, '(x + ' + h + ')² = ' + k, 'x + ' + h + ' = ±' + sq, 'x = ' + lead(-h + sq) + ' or x = ' + lead(-h - sq)], point: { key: 'why-complete', params: { b: 2 * h, h: h, hh: h * h } } };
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
    // the letter alone over a fraction (x = 18/9, plan step 1b): an equation that ends the same way, not a number sum
    if (pl.move === 'simplify-number' && pl.kind === 'statement' && /^\s*[a-z]\s*=\s*[+\-\u2212]?\d+\s*\/\s*\d+\s*$/.test(pl.text || '')) return BUILD['simplify-number-statement'];
    return BUILD[pl.move];
  }
  // hasExample(pl): false when example() gives none for this plan whatever the numbers (the page then says so at level 3
  // and 4 instead of promising one: review 2-16)
  function hasExample(pl) {
    // a classify move (a statement such as 12 = 3 or 0x = −9 to name as no solution or every number) has no example
    // with other numbers yet: K07 holds that one for the owner (O11), so level 3 says so instead of promising one
    return !(!pl || !pl.ok || (!BUILD[pl.move] && pl.kind !== 'data') || pl.move === 'classify' || pl.kind === 'classify' || pl.kind === 'interpret' || pl.kind === 'graph' ||
      (pl.kind === 'data' && pl.move !== 'compute-statistic'));
  }
  function example(pl, P, seed, opts) {
    if (!hasExample(pl)) return null;   // the classify builder is for special solution sets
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
      // K07: the template's own sentences (the point and the story) through the guard too, in every language the page
      // gives (opts.words(key, params) -> the filled sentences); a refused one tries the next candidate
      if (opts && opts.words && P && P.ok) {
        var wl = [];
        try {
          if (ex.point && ex.point.key) wl = wl.concat(opts.words(ex.point.key, ex.point.params) || []);
          if (ex.story && typeof ex.story === 'object' && ex.story.key) wl = wl.concat(opts.words(ex.story.key, ex.story.params) || []);
          else if (typeof ex.story === 'string') wl.push(ex.story);
        } catch (e5) { wl = []; }
        var wleak = false;
        try { wleak = wl.some(function (w) { return !!S.leakCheck(w, P, opts.leak); }); } catch (e6) { wleak = false; }
        if (wleak) continue;
      }
      return { problem: ex.problem, story: ex.story || null, steps: ex.steps, point: ex.point, move: pl.move };
    }
    return null;
  }


  // ------------------------------------------------------------- the move a line took (Part B: name the skills)
  // moveTaken(P, prevText, lineText) names the move from one correct line to the next, as ids of data/moves.json:
  // { moves: [ids], sure: true } when the engine's reading makes it clear (two ids when the line clearly did two things
  // at once, like opening the parentheses and putting like terms together), else { moves: [], sure: false, reason }.
  // Every reading is exact: the terms of each side as StepCheck.terms writes them (exact fractions), or the parsed
  // sides compared by StepCheck.sameExpr. It never guesses: arithmetic on numbers alone, a reorder, two steps in one
  // that the reading can't separate, a story's own equation, a graph or a table: not sure.
  function fnum(n, d) {
    if (d < 0) { n = -n; d = -d; }
    var a = Math.abs(n), b = d;
    while (b) { var t = a % b; a = b; b = t; }
    a = a || 1;
    return { n: n / a, d: d / a };
  }
  function fadd(x, y) { return fnum(x.n * y.d + y.n * x.d, x.d * y.d); }
  function fsub(x, y) { return fnum(x.n * y.d - y.n * x.d, x.d * y.d); }
  function fmul(x, y) { return fnum(x.n * y.n, x.d * y.d); }
  function fdiv(x, y) { return fnum(x.n * y.d, x.d * y.n); }
  function feq(x, y) { return x.n * y.d === y.n * x.d; }
  var F0 = { n: 0, d: 1 }, F1 = { n: 1, d: 1 };
  // a side's value as like → total (zero totals left out), from the terms as written
  function polyOf(sd) {
    var out = {};
    sd.likes.forEach(function (L) { if (L.total.n !== 0) out[L.like] = fnum(L.total.n, L.total.d); });
    return out;
  }
  function likesOf(a, b) { var out = {}, k; for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = true; for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) out[k] = true; return Object.keys(out); }
  function at(p, k) { return Object.prototype.hasOwnProperty.call(p, k) ? p[k] : F0; }
  function polyEq(a, b) { return likesOf(a, b).every(function (k) { return feq(at(a, k), at(b, k)); }); }
  function polyMinus(b, a) { var out = {}; likesOf(a, b).forEach(function (k) { var v = fsub(at(b, k), at(a, k)); if (v.n !== 0) out[k] = v; }); return out; }
  function polyZero(p) { return !Object.keys(p).length; }
  // k with b = k·a for every like, or null (a must not be zero)
  function polyRatio(a, b) {
    var ks = likesOf(a, b), k = null, i;
    for (i = 0; i < ks.length; i++) if (at(a, ks[i]).n !== 0) { k = fdiv(at(b, ks[i]), at(a, ks[i])); break; }
    if (!k || k.n === 0) return null;
    for (i = 0; i < ks.length; i++) if (!feq(at(b, ks[i]), fmul(k, at(a, ks[i])))) return null;
    return k;
  }
  function squash(s) { return String(s == null ? '' : s).replace(/\s+/g, ''); }
  var FLIP = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' };
  function sure(moves) { return { moves: moves, sure: true }; }
  function notSure(reason) { return { moves: [], sure: false, reason: reason || 'unclear' }; }
  function lettered(sd) { return sd.terms.some(function (t) { return !!t.variable; }); }
  // terms per like, counting every term as written (inside parentheses too)
  function likeCounts(sd) { var by = {}; sd.terms.forEach(function (t) { by[t.like] = (by[t.like] || 0) + 1; }); return by; }
  function spread(g) { return !!g.paren && (g.multiplier.n !== g.multiplier.d || g.sign === -1) && (g.termIds || []).length >= 2; }
  function parens(sd) { return sd.groups.filter(function (g) { return g.paren; }).length; }
  function notesOf(sd, names) { var c = 0; sd.terms.forEach(function (t) { (t.notes || []).forEach(function (n) { if (names.indexOf(n) >= 0) c++; }); }); return c; }
  // one side rewritten to the same value: which moves (null when the change is none of them)
  function sideMoves(a, b) {
    var out = [];
    var opened = a.groups.some(spread) && parens(b) < parens(a);
    if (opened) out.push('distribute');
    // a common factor taken out, 2x + 8 → 2(x + 4)
    if (!opened && b.groups.filter(spread).length > a.groups.filter(spread).length && lettered(a)) return ['factor'];
    var ca = likeCounts(a), cb = likeCounts(b), combined = false;
    for (var k in ca) if (Object.prototype.hasOwnProperty.call(ca, k) && ca[k] >= 2 && (cb[k] || 0) < ca[k] && (lettered(a) || k !== '1')) combined = true;
    if (combined && lettered(a)) out.push('combine-like-terms');
    if (!out.length && lettered(a) && notesOf(a, ['letter-times-letter', 'power-of-product']) > notesOf(b, ['letter-times-letter', 'power-of-product']) &&
        a.terms.length === b.terms.length && !parens(a) && !parens(b)) {
      out.push('exponent-rule');
      // (5x²)² → 25x⁴: the number inside is raised too (5² worked out)
      if (a.terms.some(function (t) { var m = /^\(\s*-?(\d+(?:\.\d+)?)\s*[a-z]/.exec(String(t.text).replace(/^[+\-]\s*/, '')); return (t.notes || []).indexOf('power-of-product') >= 0 && m && Number(m[1]) !== 1; })) out.push('power');
    }
    return out.length ? out : null;
  }
  // a·x² + b·x + c with b² = 4ac (b and c not 0): a perfect square trinomial
  function squareLike(p) {
    var ks = Object.keys(p), v = null;
    ks.forEach(function (k) { var m = /^([a-z])\^2$/.exec(k); if (m) v = m[1]; });
    if (!v || ks.length !== 3 || !p[v] || !p['1']) return false;
    return feq(fmul(p[v], p[v]), fmul({ n: 4, d: 1 }, fmul(p[v + '^2'], p['1'])));
  }
  function hasFraction(T) { return T.sides.some(function (sd) { return sd.terms.some(function (t) { return t.coef.d !== 1 || t.written === 'decimal'; }); }); }
  function manyTerms(T) { return T.sides.some(function (sd) { return sd.terms.length >= 2; }); }
  // two statements (or expressions) read by StepCheck.terms, the same kind and the same number of sides
  function termsMove(A, B) {
    var n = A.sides.length, i;
    if (B.sides.length !== n || A.kind !== B.kind) return notSure('shape');
    var pa = A.sides.map(polyOf), pb = B.sides.map(polyOf);
    var textA = A.sides.map(function (sd) { return squash(A.normalized.slice(sd.start, sd.end)); });
    var textB = B.sides.map(function (sd) { return squash(B.normalized.slice(sd.start, sd.end)); });
    var opsSame = A.ops.join() === B.ops.join(), opsFlip = A.ops.length === B.ops.length && A.ops.every(function (o, j) { return FLIP[o] === B.ops[j]; });
    var lettersA = A.sides.some(lettered), lettersB = B.sides.some(lettered);
    // the sides written the other way round (−2 ≥ x → x ≤ −2): another form of the same statement
    if (n >= 2 && A.ops.length === B.ops.length && A.ops.every(function (o, j) { return FLIP[o] === B.ops[B.ops.length - 1 - j]; })) {
      var swapped = textA.every(function (t, j) { return t === textB[n - 1 - j]; });
      if (swapped && textA.join('|') !== textB.join('|')) return sure(['rewrite-form']);
    }
    // every side keeps its value: each changed side was rewritten
    if (opsSame && pa.every(function (p, j) { return polyEq(p, pb[j]); })) {
      var moves = [], changed = 0;
      for (i = 0; i < n; i++) {
        if (textA[i] === textB[i]) continue;
        changed++;
        if (!lettered(A.sides[i]) && !lettered(B.sides[i])) return notSure('arithmetic');
        var m = sideMoves(A.sides[i], B.sides[i]);
        if (!m) return notSure('rewrite');
        m.forEach(function (x) { if (moves.indexOf(x) < 0) moves.push(x); });
      }
      return changed ? sure(moves) : notSure('unchanged');
    }
    if (n < 2 || !lettersA) return notSure('shape');
    // the same amount added to (or taken from) every side: undo adding or subtracting; a side that also put like terms
    // together or opened parentheses did that too (only the like terms the amount does not touch)
    var d0 = polyMinus(pa[0], pb[0]);
    if (opsSame && !polyZero(d0) && pa.every(function (p, j) { return polyEq(polyMinus(p, pb[j]), d0); })) {
      var extra = [];
      for (i = 0; i < n; i++) {
        var a = A.sides[i], b = B.sides[i], ca = likeCounts(a), cb = likeCounts(b);
        if (a.groups.some(spread) && parens(b) < parens(a) && extra.indexOf('distribute') < 0) extra.push('distribute');
        for (var k in ca) if (Object.prototype.hasOwnProperty.call(ca, k) && ca[k] >= 2 && (cb[k] || 0) < ca[k] && at(d0, k).n === 0 && extra.indexOf('combine-like-terms') < 0) extra.push('combine-like-terms');
      }
      // the number that makes a perfect square added to both sides (x² + 10x = 24 → x² + 10x + 25 = 49): complete the square
      if (Object.keys(d0).length === 1 && at(d0, '1').n !== 0 && !extra.length) {
        for (i = 0; i < n; i++) if (squareLike(pb[i]) && !squareLike(pa[i])) return sure(['complete-square']);
      }
      return sure(['undo-add-sub'].concat(extra));
    }
    // every side multiplied (or divided) by the same number: undo multiplying or dividing; by a negative number in an
    // inequality, the sign turns; clearing fractions when a line with fractions and two or more terms on a side comes
    // out with whole numbers only
    if (!lettersB) return notSure('shape');
    var k0 = polyZero(pa[0]) ? null : polyRatio(pa[0], pb[0]);
    if (k0 && !feq(k0, F1) && pa.every(function (p, j) { return polyZero(p) ? polyZero(pb[j]) : (function (r) { return r && feq(r, k0); }(polyRatio(p, pb[j]))); })) {
      if (A.kind === 'inequality') {
        if (k0.n < 0 && opsFlip) return sure(['flip-inequality']);
        if (k0.n < 0 || !opsSame) return notSure('sign');
      } else if (!opsSame) return notSure('sign');
      if (hasFraction(A) && !hasFraction(B) && manyTerms(A) && Math.abs(k0.n) > 1 && k0.d === 1) return sure(['clear-fractions']);
      return sure(['undo-mult-div']);
    }
    return notSure('several');
  }
  // parsed sides (StepCheck.parseLine): the top of a side's tree
  function topOf(node) { while (node && node.isParenthesisNode) node = node.content; return node; }
  function isSumNode(node) { node = topOf(node); return !!node && node.isOperatorNode && (node.fn === 'add' || node.fn === 'subtract'); }
  function hasSum(node) {
    var found = false;
    if (node && typeof node.traverse === 'function') node.traverse(function (x) { if (x.isOperatorNode && (x.fn === 'add' || x.fn === 'subtract')) found = true; });
    return found;
  }
  function hasVar(sd) { return !!sd && (sd.vars || []).length > 0; }
  // a product with a sum inside one of its factors, (x + 4)(x − 3) or 2x(x + 7) or −2(3x + 2)
  function isProductNode(node) {
    node = topOf(node);
    if (!node || !node.isOperatorNode) return false;
    if (node.fn === 'unaryMinus') return isProductNode(node.args[0]);
    return node.fn === 'multiply' && node.args.some(function (a) { return hasSum(a); });
  }
  function isSquareNode(node) {
    node = topOf(node);
    return !!node && node.isOperatorNode && node.fn === 'pow' && topOf(node.args[1]).isConstantNode && topOf(node.args[1]).value === 2;
  }
  function onePart(L) { return L && !L.error && L.kind === 'statement' && !L.special && L.parts.length === 1 && L.parts[0].sides.length === 2 ? L.parts[0] : null; }
  function isZeroSide(sd) { return !hasVar(sd) && /^\s*0\s*$/.test(String(sd.text || '')); }
  // the moves read from parsed lines (factored forms, products, roots, 'or' lines) when the terms can't be read
  function parsedMove(prev, line) {
    var A = S.parseLine(prev), B = S.parseLine(line), i;
    if (!A || !B || A.error || B.error || A.kind === 'empty' || B.kind === 'empty') return notSure('unread');
    var pa = onePart(A);
    var follow = null;
    try { follow = S.follows(prev, line); } catch (e) { follow = null; }
    // a product equal to 0, then a line of small equations joined by 'or': set each factor to 0
    if (pa && B.kind === 'statement' && !B.special && B.parts.length >= 2 && B.conn === 'or' && follow === true) {
      var z = isZeroSide(pa.sides[1]) ? 0 : isZeroSide(pa.sides[0]) ? 1 : -1;
      if (z >= 0 && isProductNode(pa.sides[z].node)) return sure(['zero-product']);
      // a square equal to a number, then two answers (or ±): take the square root
      for (i = 0; i < 2; i++) if (isSquareNode(pa.sides[i].node) && hasVar(pa.sides[i]) && !hasVar(pa.sides[1 - i])) return sure(['square-root']);
      if (!/±/.test(String(line))) return notSure('several');
    }
    if (pa && B.kind === 'statement' && !B.special && /±/.test(String(line)) && follow !== false) {
      for (i = 0; i < 2; i++) if (isSquareNode(pa.sides[i].node) && hasVar(pa.sides[i]) && !hasVar(pa.sides[1 - i])) return sure(['square-root']);
      // a quadratic equal to 0 written as the quadratic formula
      var T = S.terms(prev);
      if (T && T.ok && T.kind === 'equation' && !/±/.test(String(prev)) && /sqrt|√/.test(S.normalize(line)) && T.sides.some(function (sd) { return sd.terms.some(function (t) { return t.power === 2; }); }) &&
          T.sides.some(function (sd) { return sd.terms.length === 1 && sd.terms[0].coef.n === 0; })) return sure(['quadratic-formula']);
      return notSure('several');
    }
    // the same value on every side: a sum written as a product is factoring; a product written as a sum is distributing
    // (and like terms put together when fewer terms are left than the products make)
    var sa = A.kind === 'expr' ? [A] : pa ? pa.sides : null, pb = B.kind === 'expr' ? [B] : onePart(B) ? onePart(B).sides : null;
    if (!sa || !pb || sa.length !== pb.length) return notSure('shape');
    if (A.kind === 'statement' && pa.ops && onePart(B).ops && pa.ops.join() !== onePart(B).ops.join()) return notSure('shape');
    var moves = [], changed = 0;
    for (i = 0; i < sa.length; i++) {
      var ta = squash(S.normalize(sa[i].text)), tb = squash(S.normalize(pb[i].text));
      if (ta === tb) continue;
      changed++;
      var same = false;
      try { same = (sa[i].vars || []).length <= 1 && (pb[i].vars || []).length <= 1 && hasVar(sa[i]) && S.sameExpr(sa[i], pb[i]); } catch (e2) { same = false; }
      if (!same) return notSure('several');
      if (isSumNode(sa[i].node) && isProductNode(pb[i].node)) { if (moves.indexOf('factor') < 0) moves.push('factor'); continue; }
      // a product with more factors that hold a sum: factored further, 3(x² − 16) → 3(x + 4)(x − 4)
      if (isProductNode(sa[i].node) && isProductNode(pb[i].node) && sumFactors(pb[i].node) > sumFactors(sa[i].node)) { if (moves.indexOf('factor') < 0) moves.push('factor'); continue; }
      // a product or quotient of powers of the letter with no sum, written with fewer factors: an exponent rule
      if (!hasSum(sa[i].node) && !hasSum(pb[i].node) && opCount(pb[i].node) < opCount(sa[i].node) && /[*\/]/.test(S.normalize(sa[i].text)) && !/\^\s*\(/.test(S.normalize(sa[i].text))) {
        if (moves.indexOf('exponent-rule') < 0) moves.push('exponent-rule');
        continue;
      }
      if (isProductNode(sa[i].node) && !isProductNode(pb[i].node) && isSumNode(pb[i].node)) {
        var Tb = S.terms(pb[i].text);
        if (!Tb || !Tb.ok) return notSure('rewrite');
        if (moves.indexOf('distribute') < 0) moves.push('distribute');
        var full = productTerms(sa[i].node);
        if (full && Tb.sides[0].terms.length < full && moves.indexOf('combine-like-terms') < 0) moves.push('combine-like-terms');
        continue;
      }
      return notSure('rewrite');
    }
    return changed && moves.length ? sure(moves) : notSure('rewrite');
  }
  // the factors of a product that hold a sum; the multiplications and divisions in a tree
  function sumFactors(node) {
    node = topOf(node);
    if (node && node.isOperatorNode && node.fn === 'unaryMinus') return sumFactors(node.args[0]);
    if (!node || !node.isOperatorNode || node.fn !== 'multiply') return hasSum(node) ? 1 : 0;
    var c = 0;
    for (var i = 0; i < node.args.length; i++) c += sumFactors(node.args[i]);
    return c;
  }
  function opCount(node) {
    var c = 0;
    if (node && typeof node.traverse === 'function') node.traverse(function (x) { if (x.isOperatorNode && (x.fn === 'multiply' || x.fn === 'divide')) c++; });
    return c;
  }
  // how many terms multiplying a product of sums out makes, before like terms are put together (null: not a plain product)
  function productTerms(node) {
    node = topOf(node);
    if (!node) return null;
    if (node.isOperatorNode && node.fn === 'unaryMinus') return productTerms(node.args[0]);
    if (node.isOperatorNode && node.fn === 'multiply') {
      var p = 1;
      for (var i = 0; i < node.args.length; i++) { var c = productTerms(node.args[i]); if (c == null) return null; p *= c; }
      return p;
    }
    if (node.isOperatorNode && (node.fn === 'add' || node.fn === 'subtract')) {
      var s = 0;
      for (var j = 0; j < node.args.length; j++) { var c2 = productTerms(node.args[j]); if (c2 == null) return null; s += c2; }
      return s;
    }
    if (node.isOperatorNode && node.fn === 'pow') {
      var b = topOf(node.args[1]);
      if (b.isConstantNode && typeof b.value === 'number' && isFinite(b.value) && b.value % 1 === 0 && hasSum(node.args[0])) { var c3 = productTerms(node.args[0]); return c3 == null ? null : Math.pow(c3, b.value); }
      return 1;
    }
    return 1;
  }
  // "g(x) = …" on both lines: the function's name taken off when both lines start with it
  var FN_HEAD = /^\s*([a-z])\s*\*?\s*\(\s*([a-z])\s*\)\s*=\s*/i;
  function letterRe(v) { return new RegExp('(^|[^a-z])' + v + '(?![a-z])', 'gi'); }
  function hasLetter(text, v) { return letterRe(v).test(S.normalize(text)); }
  function swapIn(text, v, value) { return S.normalize(text).replace(letterRe(v), function (m, pre) { return pre + '(' + value + ')'; }); }
  // the same line written the same way: spaces, '*' and a written coefficient 1 ("1x", "1(x + 3)") aside
  function plainText(a) { return squash(S.normalize(a)).replace(/\*/g, '').replace(/(^|[^0-9.)])1(?=[a-z(])/g, '$1'); }
  function sameText(a, b) { return plainText(a) === plainText(b); }
  // the same line up to parentheses that change nothing, a written '*' and a negative number added: "x + (2x) = 9" and
  // "x + 2x = 9", "(6) + y = 10" and "6 + y = 10", "2x + (−3) = 1" and "2x − 3 = 1" (never "2(−3)" and "2 − 3", or
  // "x − (x + 3)" and "x − x + 3"), read with math.js
  function shapeOf(text) {
    var L = S.parseLine(text), sh = function (sd) { return sd.node.toString({ parenthesis: 'auto', implicit: 'show' }).replace(/\+ -/g, '- ').replace(/- -/g, '+ '); };
    if (!L || L.error) return null;
    if (L.kind === 'expr') return L.node ? sh(L) : null;
    var pt = onePart(L);
    return pt ? pt.sides.map(sh).join(' ' + (pt.ops || []).join() + ' ') : null;
  }
  function sameShape(a, b) {
    if (sameText(a, b)) return true;
    try { var x = shapeOf(a); return x != null && x === shapeOf(b); } catch (e) { return false; }
  }
  function systemEquations(P) { return String(P.body || '').split(/\s+and\s+|\s*,\s*|\s*;\s*/).filter(function (x) { return /=/.test(x); }); }
  function isolated(text) {
    var m = /^\s*([a-z])\s*=\s*(.+)$/i.exec(S.normalize(text)) || /^\s*(.+?)\s*=\s*([a-z])\s*$/i.exec(S.normalize(text));
    if (!m) return null;
    return /^[a-z]$/i.test(m[1]) ? { v: m[1].toLowerCase(), expr: m[2] } : { v: m[2].toLowerCase(), expr: m[1] };
  }
  function systemMove(P, prev, line) {
    var eqs = systemEquations(P), i, j;
    if (eqs.length !== 2) return notSure('system');
    // a letter's value (or expression) put in place of the letter in the other equation, nothing else done
    var sources = [];
    if (prev) { var iso = isolated(prev); if (iso) sources.push(iso); }
    for (i = 0; i < eqs.length; i++) { var e = isolated(eqs[i]); if (e) sources.push(e); }
    for (i = 0; i < sources.length; i++) for (j = 0; j < eqs.length; j++) {
      var src = sources[i];
      if (sameText(eqs[j], src.v + '=' + src.expr)) continue;
      if (!hasLetter(eqs[j], src.v) || hasLetter(line, src.v)) continue;
      if (sameShape(swapIn(eqs[j], src.v, src.expr), line)) return sure(['substitute']);
    }
    // two equations that both give the same letter (y = 4x + 5 and y = x + 8): their other sides set equal
    for (i = 0; i < sources.length; i++) for (j = i + 1; j < sources.length; j++) {
      if (sources[i].v !== sources[j].v || sameText(sources[i].expr, sources[j].expr) || hasLetter(line, sources[i].v)) continue;
      if (sameText(sources[i].expr + '=' + sources[j].expr, line) || sameText(sources[j].expr + '=' + sources[i].expr, line)) return sure(['substitute']);
    }
    // the two equations added or subtracted (each times a number) so a letter cancels, written with no parentheses
    if (!prev && !/[()]/.test(line)) {
      var TL = S.terms(line), T1 = S.terms(eqs[0]), T2 = S.terms(eqs[1]);
      if (TL && TL.ok && T1 && T1.ok && T2 && T2.ok && TL.kind === 'equation' && T1.kind === 'equation' && T2.kind === 'equation') {
        var g = function (T) { return polyMinus(polyOf(T.sides[1]), polyOf(T.sides[0])); };
        var l = g(TL), e1 = g(T1), e2 = g(T2), ks = likesOf(e1, e2).filter(function (k) { return k !== '1'; });
        if (ks.length === 2) {
          var a1 = at(e1, ks[0]), b1 = at(e1, ks[1]), a2 = at(e2, ks[0]), b2 = at(e2, ks[1]), det = fsub(fmul(a1, b2), fmul(a2, b1));
          if (det.n !== 0) {
            var x = fdiv(fsub(fmul(at(l, ks[0]), b2), fmul(at(l, ks[1]), a2)), det), y = fdiv(fsub(fmul(a1, at(l, ks[1])), fmul(b1, at(l, ks[0]))), det);
            var combo = {};
            likesOf(e1, e2).forEach(function (k) { var v = fadd(fmul(x, at(e1, k)), fmul(y, at(e2, k))); if (v.n !== 0) combo[k] = v; });
            var lost = ks.some(function (k) { return at(l, k).n === 0; });
            if (x.n !== 0 && y.n !== 0 && lost && polyEq(combo, l)) return sure(['add-equations']);
          }
        }
      }
      return notSure('system');
    }
    return null;
  }
  function splitOr(text) { return String(text).split(/\s+or\s+/i); }
  function lineMove(P, prev, line) {
    // 'or' lines with as many parts: each part takes the same move
    var ap = splitOr(prev), bp = splitOr(line);
    if (ap.length > 1 && ap.length === bp.length) {
      var first = null;
      for (var i = 0; i < ap.length; i++) {
        var r = lineMove(P, ap[i], bp[i]);
        if (squash(S.normalize(ap[i])) === squash(S.normalize(bp[i]))) continue;
        if (!r.sure) return r;
        if (first && first.moves.join() !== r.moves.join()) return notSure('several');
        first = first || r;
      }
      return first || notSure('unchanged');
    }
    // a line that says what a statement with no letter left means ("no solution", "all real numbers"): decide the type
    var Lp = S.parseLine(line);
    if (Lp && !Lp.error && Lp.special) {
      var Tq = S.terms(prev);
      if (Tq && Tq.ok && Tq.sides.length === 2 && (!Tq.sides.some(lettered) || polyEq(polyOf(Tq.sides[0]), polyOf(Tq.sides[1])))) return sure(['classify']);
      return notSure('special');
    }
    // A = ±B, then the two small equations solved at once (x − 5 = ±7 → x = 12 or x = −2): each one takes the same move
    var pm = /^([^=±]+)=\s*±\s*([^=±]+)$/.exec(S.normalize(prev));
    if (pm && bp.length === 2 && !/±/.test(line)) {
      var plus = pm[1] + '= ' + pm[2], minus = pm[1] + '= -(' + pm[2] + ')';
      var tries = [[plus, bp[0], minus, bp[1]], [plus, bp[1], minus, bp[0]]];
      for (var t = 0; t < tries.length; t++) {
        var r1 = lineMove(P, tries[t][0], tries[t][1]), r2 = lineMove(P, tries[t][2], tries[t][3]);
        if (r1.sure && r2.sure && r1.moves.join() === r2.moves.join()) return r1;
      }
      return notSure('several');
    }
    var A = S.terms(prev), B = S.terms(line);
    if (A && A.ok && B && B.ok) {
      var tm = termsMove(A, B);
      if (tm.sure || tm.reason !== 'rewrite') return tm;
      var pmv = parsedMove(prev, line);
      return pmv.sure ? pmv : tm;
    }
    return parsedMove(prev, line);
  }
  function moveTaken(P, prevText, lineText, opts) {
    opts = opts || {};
    if (typeof P === 'string') P = S.analyzeProblem(P);
    var line = String(lineText == null ? '' : lineText).trim(), prev = prevText == null ? '' : String(prevText).trim();
    if (!P || !P.ok) return notSure('unknown');
    if (!line) return notSure('empty');
    // a story's first line is the student's own equation (writing it is the move), and the kinds whose lines are
    // claims rather than rewrites (graphs, data, meaning questions, classifications) have no move to read
    if (opts.word && !prev) return notSure('story');
    if (P.kind === 'graph' || P.kind === 'data' || P.kind === 'interpret' || P.kind === 'classify' || P.kind === 'expwrite' || P.kind === 'literal') return notSure('kind');
    if (P.kind === 'func') {
      if (!P.inner) return notSure('kind');
      var fl = S.funcLine(P, line), fp = prev ? S.funcLine(P, prev) : null;
      if (!fl || (prev && !fp)) return notSure('unread');
      // "Write g(x)": the first line with f's rule put in, nothing else done
      if (!prev && P.mode === 'write' && sameText(fl, P.body) && FN_HEAD.test(S.normalize(line))) return sure(['substitute']);
      return moveTaken(P.inner, fp, fl, { word: false });
    }
    if (P.kind === 'system') {
      var sm = systemMove(P, prev, line);
      if (sm) return sm;
    }
    // an Evaluate problem starts from its expression: the number put in for the letter, nothing else done
    if (P.evaluate) {
      var ev = P.evaluate, from = prev || ev.expression;
      if (hasLetter(from, ev.variable) && !hasLetter(line, ev.variable)) {
        return sameText(swapIn(from, ev.variable, ev.valueText), line) ? sure(['substitute']) : notSure('several');
      }
      prev = from;
    }
    if (!prev) prev = P.body;
    if (!prev || sameText(prev, line)) return notSure('unchanged');
    var hp = FN_HEAD.exec(S.normalize(prev)), hl = FN_HEAD.exec(S.normalize(line));
    if (hp && hl && hp[0].replace(/\s+/g, '') === hl[0].replace(/\s+/g, '')) { prev = S.normalize(prev).slice(hp[0].length); line = S.normalize(line).slice(hl[0].length); }
    var out;
    try { out = lineMove(P, prev, line); } catch (e) { out = notSure('unread'); }
    return out;
  }

  // ------------------------------------------------------------- naming the skills (Part B)
  // skillForMove(move, problemSkills, map, { inequality, config }) -> { id, from: 'problem' | 'prereq', depth, also: [ids] } or null
  //   the skill on the tree a move belongs to here. The candidates are the problem's own skills and every skill under
  //   them (their prerequisites, at any depth) that lists the move in `moves` (data/skills.json); never a skill outside
  //   that set, so a step is never put on a skill that has nothing to do with it, and null when no candidate lists it.
  //   1. The problem's own skills first, in their order (the main skill first): an own skill that lists the move keeps
  //      it (depth 0), unless the move is one of `naming.genericMoves` (the small moves every later skill reuses:
  //      undo adding, undo multiplying, adding and multiplying signed numbers, simplifying a number) and a skill under
  //      it lists the move too: then the own skill only borrowed the move, and step 2 decides.
  //   2. Otherwise the move's simplest home among the candidates: the skill with the fewest skills under it (its whole
  //      prerequisite set), then the fewest moves, then the nearest (fewest links from the problem's skills), then the
  //      map's order. So "8x = 16 → x = 2" in a combine-like-terms problem is "Solve a one-step linear equation", and
  //      "6 + y = 10 → y = 4" in a system is too (never "needs the distributive property", which only borrowed it).
  //   Two filters come first: the skills in `naming.notHome` are never a step's home (reading a term lists combining,
  //   but no step is "reading a term"), and a step whose line is an inequality (opts.inequality) goes to a skill about
  //   inequalities (an id with "ineq") when one is a candidate; a step whose line is not, to one that isn't.
  //   `also`: the other candidates of the same tier (own skills that list the move too, or skills tied on every rank),
  //   which compareSkills counts as a match. map: data/skills.json (an array) or { id: skill }.
  // skillsUsed(P, lines, { skills, map, word }) -> { ok, problem: [ids], steps: [step], skills: [entry] }
  //   skills: the problem's own skills (StepCheckData.skillsFor or the bank problem's `skills`). Each step between two
  //   lines the engine accepts (from: 0 is the problem, else a line number; to: the next line's number; a line copied
  //   unchanged is no step): { from, to, moves, sure, reason, problem: [ids], skills: [{ id, move, from, depth, also }],
  //   unmapped: [moves] }. Each entry: { id, from: 'problem' | 'step', steps: [the `to` of each step it came from], moves,
  //   also }; the problem's own skills first, then the skills of the steps it was sure about.
  // compareSkills(picks, seen, map, { config, problem }) -> { sure, results: [{ pick, result, seen, move }], missed: [{ id, move }] }
  //   picks: the skill ids the student tapped; seen: a step of skillsUsed (or { sure, skills: [ids or { id, moves, also }],
  //   problem } for the whole problem); problem: the problem's own skills (else seen.problem). A pick is
  //   'match': a skill the checker saw, or one of its `also` (the same move at the same tier);
  //   'close': the same move at a nearby level of the tree (the owner's words): the picked skill lists a move the checker
  //     saw and sits under the problem's skills or under the seen skill (any depth: the move the student used is on that
  //     path), or, outside that set, is at most `naming.closeDepth` prerequisite links above the problem's skills (above
  //     or below the seen skill when the problem's skills are not given);
  //   'different': the checker saw another move (one per seen skill not named); 'extra': more picks than that;
  //   'notsure': the checker is not sure of the step, so the pick stands. missed: the seen skills no pick reached.
  function config() { var c = typeof getConfig === 'function' ? getConfig() : null; return c && c.naming ? c.naming : {}; }
  function namingCfg(opts) { return (opts && opts.config && opts.config.naming) || config(); }
  function mapIndex(map) {
    if (!map) return null;
    if (Object.prototype.toString.call(map) === '[object Array]') { var by = {}; map.forEach(function (sk) { if (sk && sk.id) by[sk.id] = sk; }); return by; }
    return map.byId || map;
  }
  function lists(sk, move) { return !!sk && (sk.moves || []).indexOf(move) >= 0; }
  // every skill under the given ones (their prerequisites, at any depth), with how many links away: { id: depth }
  function under(by, ids) {
    var out = {}, level = [], depth = 1;
    ids.forEach(function (id) { (by[id] && by[id].prerequisites || []).forEach(function (q) { level.push(q); }); });
    while (level.length) {
      var deeper = [];
      for (var i = 0; i < level.length; i++) {
        var q = level[i];
        if (Object.prototype.hasOwnProperty.call(out, q) || ids.indexOf(q) >= 0 || !by[q]) continue;
        out[q] = depth;
        (by[q].prerequisites || []).forEach(function (r) { deeper.push(r); });
      }
      level = deeper; depth++;
    }
    return out;
  }
  // how many skills sit under one skill (its whole prerequisite set), kept per map
  var weights = { by: null, memo: {} };
  function weight(by, id) {
    if (weights.by !== by) { weights.by = by; weights.memo = {}; }
    if (!Object.prototype.hasOwnProperty.call(weights.memo, id)) weights.memo[id] = Object.keys(under(by, [id])).length;
    return weights.memo[id];
  }
  function isIneq(id) { return /(^|-)ineq(-|$)/.test(id); }
  function skillForMove(move, problemSkills, map, opts) {
    var by = mapIndex(map), cfg = namingCfg(opts);
    if (!move || !by) return null;
    var own = (problemSkills || []).filter(function (id) { return !!by[id]; });
    var generic = (cfg.genericMoves || []).indexOf(move) >= 0, notHome = cfg.notHome || [];
    var below = under(by, own), order = {};
    Object.keys(by).forEach(function (id, j) { order[id] = j; });
    var ownList = own.filter(function (id) { return lists(by[id], move); });
    var cands = ownList.concat(Object.keys(below).filter(function (id) { return lists(by[id], move) && notHome.indexOf(id) < 0; }));
    if (!cands.length) return null;
    // a step of the same kind: an inequality's step to an inequality skill when one fits, any other step to one that isn't
    var wantIneq = !!(opts && opts.inequality), kind = cands.filter(function (id) { return isIneq(id) === wantIneq; });
    if (kind.length) { cands = kind; ownList = ownList.filter(function (id) { return isIneq(id) === wantIneq; }); }
    var borrowed = generic && cands.some(function (id) { return ownList.indexOf(id) < 0; });
    if (ownList.length && !borrowed) return { id: ownList[0], from: 'problem', depth: 0, also: ownList.slice(1) };
    var rank = function (id) { return [weight(by, id), (by[id].moves || []).length, ownList.indexOf(id) >= 0 ? 0 : below[id]]; };
    var cmp = function (a, b) { var ra = rank(a), rb = rank(b); for (var j = 0; j < ra.length; j++) if (ra[j] !== rb[j]) return ra[j] - rb[j]; return order[a] - order[b]; };
    var sorted = cands.slice().sort(cmp), best = sorted[0], rb0 = rank(best);
    var also = sorted.slice(1).filter(function (id) { var r = rank(id); return r[0] === rb0[0] && r[1] === rb0[1]; });
    var isOwn = ownList.indexOf(best) >= 0;
    return { id: best, from: isOwn ? 'problem' : 'prereq', depth: isOwn ? 0 : below[best], also: also };
  }
  function skillsUsed(P, lines, opts) {
    opts = opts || {};
    if (typeof P === 'string') P = S.analyzeProblem(P);
    var out = { ok: false, problem: [], steps: [], skills: [] };
    if (!P || !P.ok) return out;
    var by = mapIndex(opts.map), own = (opts.skills || []).filter(function (id) { return !by || by[id]; }), list = lines || [], okCount = 0, i;
    var res = null;
    try { res = S.check(P.raw, list, opts.word ? { word: true } : undefined); } catch (e) { res = null; }
    if (res && res.ok) { while (okCount < res.lines.length && res.lines[okCount].status === 'ok') okCount++; }
    out.ok = true;
    out.problem = own.slice();
    var entries = own.map(function (id) { return { id: id, from: 'problem', steps: [], moves: [], also: [] }; });
    function entryFor(id) { for (var j = 0; j < entries.length; j++) if (entries[j].id === id) return entries[j]; var e = { id: id, from: 'step', steps: [], moves: [], also: [] }; entries.push(e); return e; }
    for (i = 0; i < okCount; i++) {
      var r = moveTaken(P, i === 0 ? null : list[i - 1], list[i], { word: opts.word });
      if (!r.sure && r.reason === 'unchanged') continue;
      var st = { from: i, to: i + 1, moves: r.moves.slice(), sure: r.sure, reason: r.sure ? null : r.reason, problem: own.slice(), skills: [], unmapped: [] };
      // an inequality's step goes to an inequality skill when one fits (skillForMove)
      var ineq = /[<>≤≥]/.test(S.normalize(String(list[i])));
      for (var k = 0; k < r.moves.length; k++) {
        var sk = by ? skillForMove(r.moves[k], own, by, { inequality: ineq, config: opts.config }) : null;
        if (!sk) { st.unmapped.push(r.moves[k]); continue; }
        if (!st.skills.some(function (x) { return x.id === sk.id; })) st.skills.push({ id: sk.id, move: r.moves[k], from: sk.from, depth: sk.depth, also: sk.also.slice() });
        var e = entryFor(sk.id);
        if (e.steps.indexOf(st.to) < 0) e.steps.push(st.to);
        if (e.moves.indexOf(r.moves[k]) < 0) e.moves.push(r.moves[k]);
        sk.also.forEach(function (a) { if (e.also.indexOf(a) < 0) e.also.push(a); });
      }
      out.steps.push(st);
    }
    out.skills = entries;
    return out;
  }
  // Celebrations that name what the student did (feel review 3.3): ONE step of finished work to name after the solve,
  // read from the student's own lines with moveTaken (sure steps only, one move, or the flip of an inequality sign),
  // the move picked by the order of `celebrate.moves` in src/steps-config.js, the earliest line on a tie. Only for work
  // the engine calls finished (so nothing it names can be an answer the student hasn't written). `opts.from`: the
  // first line number that may be named (a line done for the student is never named); `opts.skip`: line indexes (from 0)
  // never named either (lines the page's sample work wrote, not the student). Returns { line, move, detail }
  // or null; `detail` is { kind: 'term', value } (the term taken off both sides, as written in the line before),
  // { kind: 'by', value } (both sides divided by the number in front of the letter) or { kind: 'times', value } (both
  // sides multiplied by the number under the letter), only when the two written lines show it exactly; else null.
  function celebrateCfg(opts) {
    var c = opts && opts.config ? opts.config : typeof getConfig === 'function' ? getConfig() : null;
    return (c && c.celebrate) || {};
  }
  function signedText(n, d) {
    var a = Math.abs(n), txt = d && d !== 1 ? a + '/' + d : String(a);
    return (n < 0 ? '\u2212' : '+') + txt;
  }
  function sameTerm(a, b) {
    return !!a && !!b && a.like === b.like && !a.group && !b.group && !!a.value && !!b.value && a.value.n === b.value.n && a.value.d === b.value.d;
  }
  function stepDetail(move, prev, line) {
    var A, B;
    try { A = S.terms(prev); B = S.terms(line); } catch (e) { return null; }
    if (!A || !B || !A.ok || !B.ok || A.sides.length !== 2 || B.sides.length !== 2) return null;
    if (move === 'undo-add-sub') {
      var found = null, count = 0;
      for (var s = 0; s < 2; s++) {
        var a = A.sides[s].terms, b = B.sides[s].terms;
        if (A.sides[s].groups.length || B.sides[s].groups.length || b.length !== a.length - 1) continue;
        for (var j = 0; j < a.length; j++) {
          var rest = a.slice(0, j).concat(a.slice(j + 1)), same = true;
          for (var q = 0; q < rest.length; q++) if (!sameTerm(rest[q], b[q])) { same = false; break; }
          if (same) { found = a[j]; count++; break; }
        }
      }
      // named only as written: a whole number or a fraction (a decimal is never named as a fraction)
      if (count !== 1 || !found || !found.coef || found.group || (found.written !== 'integer' && found.written !== 'fraction')) return null;
      if (!found.variable) return { kind: 'term', value: signedText(found.coef.n, found.coef.d) };
      if (found.power !== 1 || found.coef.d !== 1 || found.written !== 'integer') return null;
      var sign = found.coef.n < 0 ? '\u2212' : '+', mag = Math.abs(found.coef.n);
      return { kind: 'term', value: sign + (mag === 1 ? '' : mag) + found.variable };
    }
    if (move === 'undo-mult-div') {
      for (var k = 0; k < 2; k++) {
        var x = A.sides[k].terms, y = B.sides[k].terms;
        if (x.length !== 1 || y.length !== 1 || A.sides[k].groups.length || B.sides[k].groups.length) continue;
        var c = x[0].coef, o = y[0].coef;
        if (!x[0].variable || x[0].power !== 1 || y[0].variable !== x[0].variable || y[0].power !== 1 || !c || !o) continue;
        if (o.n !== 1 || o.d !== 1 || (c.n === 1 && c.d === 1)) continue;
        // the number as the student wrote it: a whole number in front (3x: by 3), or one under the letter (x/2: times 2)
        if (c.d === 1 && x[0].written === 'integer') return { kind: 'by', value: (c.n < 0 ? '\u2212' : '') + Math.abs(c.n) };
        if (Math.abs(c.n) === 1 && c.d !== 1 && x[0].written === 'fraction') return { kind: 'times', value: (c.n < 0 ? '\u2212' : '') + c.d };
        return null;
      }
    }
    return null;
  }
  function doneStep(P, lines, opts) {
    opts = opts || {};
    var cfg = celebrateCfg(opts);
    if (cfg.on === false) return null;
    if (typeof P === 'string') P = S.analyzeProblem(P);
    if (!P || !P.ok) return null;
    var list = lines || [], res = null;
    try { res = S.check(P.raw, list, opts.word ? { word: true } : undefined); } catch (e) { res = null; }
    if (!res || !res.ok || res.state !== 'complete') return null;
    var order = cfg.moves || [], from = opts.from > 1 ? opts.from : 1, skip = opts.skip || [], best = null;
    for (var i = 0; i < res.lines.length && i < list.length; i++) {
      if (res.lines[i].status !== 'ok') break;
      if (i + 1 < from || skip.indexOf(i) >= 0) continue;
      var r = moveTaken(P, i === 0 ? null : list[i - 1], list[i], { word: opts.word });
      if (!r.sure) continue;
      var mv = r.moves.indexOf('flip-inequality') >= 0 ? 'flip-inequality' : r.moves.length === 1 ? r.moves[0] : null;
      var rank = mv ? order.indexOf(mv) : -1;
      if (rank < 0) continue;
      if (!best || rank < best.rank) best = { rank: rank, i: i, move: mv };
    }
    if (!best) return null;
    var prev = best.i === 0 ? (P.kind === 'statement' && !opts.word ? P.body : null) : list[best.i - 1];
    var detail = prev != null && P.kind === 'statement' ? stepDetail(best.move, String(prev), String(list[best.i])) : null;
    return { line: best.i + 1, move: best.move, detail: detail };
  }
  // how many prerequisite links lead from `from` down to `to` (at most `limit`), or -1
  function downTo(by, from, to, limit) {
    var level = [from], seen = {}, d = 0;
    while (level.length && d <= limit) {
      var next = [];
      for (var i = 0; i < level.length; i++) {
        if (level[i] === to) return d;
        if (seen[level[i]] || !by[level[i]]) continue;
        seen[level[i]] = true;
        next = next.concat(by[level[i]].prerequisites || []);
      }
      level = next; d++;
    }
    return -1;
  }
  function compareSkills(picks, seen, map, opts) {
    var by = mapIndex(map) || {}, cfg = namingCfg(opts);
    var depth = typeof cfg.closeDepth === 'number' ? cfg.closeDepth : 2;
    var ps = [];
    (picks || []).forEach(function (p) { if (p && ps.indexOf(p) < 0) ps.push(p); });
    var list = ((seen && seen.skills) || []).map(function (x) {
      if (typeof x === 'string') return { id: x, moves: (by[x] && by[x].moves || []).slice(), also: [] };
      return { id: x.id, moves: x.moves && x.moves.length ? x.moves.slice() : x.move ? [x.move] : (by[x.id] && by[x.id].moves || []).slice(), also: (x.also || []).slice() };
    }).filter(function (x) { return !!x.id; });
    if (!seen || !seen.sure || !list.length) return { sure: false, results: ps.map(function (p) { return { pick: p, result: 'notsure', seen: null, move: null }; }), missed: [] };
    // the skills under the problem's own skills (and the skills themselves): a pick there that lists the move is close
    var own = ((opts && opts.problem) || (seen && seen.problem) || []).filter(function (id) { return !!by[id]; });
    var path = under(by, own);
    own.forEach(function (id) { path[id] = 0; });
    var results = ps.map(function (p) { return { pick: p, result: null, seen: null, move: null }; }), covered = {};
    var findSeen = function (id) { for (var j = 0; j < list.length; j++) if (list[j].id === id) return list[j]; return null; };
    // a match: the seen skill itself first; then a skill of the same tier (`also`), for a seen skill no pick named yet
    results.forEach(function (r) { var e = findSeen(r.pick); if (e) { r.result = 'match'; r.seen = e.id; r.move = e.moves[0] || null; covered[e.id] = true; } });
    results.forEach(function (r) {
      if (r.result) return;
      var best = null;
      for (var j = 0; j < list.length; j++) if (list[j].also.indexOf(r.pick) >= 0 && (!best || (covered[best.id] && !covered[list[j].id]))) best = list[j];
      if (best) { r.result = 'match'; r.seen = best.id; r.move = best.moves[0] || null; covered[best.id] = true; }
    });
    results.forEach(function (r) {
      if (r.result) return;
      var best = null, bestMove = null;
      for (var j = 0; j < list.length; j++) {
        var e = list[j], shared = null;
        for (var m = 0; m < e.moves.length && !shared; m++) if (lists(by[r.pick], e.moves[m])) shared = e.moves[m];
        if (!shared) continue;
        // outside the problem's skills and the seen skill's: a neighbor of the problem's skills (of the seen skill when
        // the problem's are not given), at most `closeDepth` links above or below; never a neighbor of a root skill
        // like the one-step equation, which half the tree builds on
        var anchors = own.length ? own : [e.id];
        var near = Object.prototype.hasOwnProperty.call(path, r.pick) || Object.prototype.hasOwnProperty.call(under(by, [e.id]), r.pick) ||
          anchors.some(function (a) { return downTo(by, a, r.pick, depth) >= 0 || downTo(by, r.pick, a, depth) >= 0; });
        if (!near) continue;
        if (!best || (covered[best.id] && !covered[e.id])) { best = e; bestMove = shared; }
      }
      if (best) { r.result = 'close'; r.seen = best.id; r.move = bestMove; covered[best.id] = true; }
    });
    results.forEach(function (r) {
      if (r.result) return;
      for (var j = 0; j < list.length; j++) if (!covered[list[j].id]) { r.result = 'different'; r.seen = list[j].id; r.move = list[j].moves[0] || null; covered[list[j].id] = true; return; }
      r.result = 'extra';
    });
    return { sure: true, results: results, missed: list.filter(function (e) { return !covered[e.id]; }).map(function (e) { return { id: e.id, move: e.moves[0] || null }; }) };
  }

  // ------------------------------------------------------------- the same problem ("Show the skills it used")
  // sameProblem(P1, P2) -> true only when two readings (StepCheck.analyzeProblem, or readProblem below, which keeps the
  // text of a problem the engine can't read) are the same problem, so a reveal of one ends the naming of the other:
  //  - the same instruction: the same kind, verb, letter solved for (a literal equation's target, a system's letters),
  //    "for x = 3" (the letter, the value as a number, the expression), rounding place, method named ("by factoring",
  //    "using the quadratic formula", ...), function question (its mode, its ask, every rule f, g, ... and every point
  //    given), vertex question (its asks; y = or f(x) = in front is the same) and data question (the values or pairs as a multiset, the asks, the
  //    plot, the bins);
  //  - the same math, read by the engine: an equation or inequality as L − R, equal to ±(L − R) of the other (the
  //    relation flipped with its sides for an inequality: 2x + 3 > 7 and 7 < 2x + 3), a system equation by equation in
  //    any order, an expression (Simplify, Factor, Expand, Evaluate) as itself, with StepCheck.sameExpr, so swapped
  //    sides, terms in another order, redundant parentheses, "*" written or not, x·x and x², 20.0 and 20, "x = +4" and
  //    "Subtract A from B" and B − (A) are the same problem. Each side must also be written the same way (spForm: the
  //    engine's tree in a canonical form, terms and factors in any order, with the sign in front of each term and group,
  //    a coefficient 1 with its sign, division and powers in their places), so a problem with a step already done
  //    (8x + 4 = 20 for 3x + 5x + 4 = 20, 3x = 20 − 4 for 3x + 4 = 20), a Simplify problem and its own answer (2x + 6 for
  //    2(x + 3)), −2x − 3 < −7 for 2x + 3 > 7 (its inequality turns when it is divided by a negative), (x − 1)² for
  //    (x − 1)(x − 1), 2(x + 1) − (x + 3) for 3x − (2x + 1), 2(x + 4) + 1x for 4(x + 2) − 1x, 12/3·2 for 12·2/3 and
  //    (x³)² for (x²)³ stay different problems. Known limit: a retype padded with arithmetic (10 + 10 for 20, 2·10)
  //    is a different problem, and ½x and 0.5x are different problems;
  //  - a word problem is read by its hidden target (the page passes the target), so its story and its target typed in
  //    are one problem; a problem the engine can't read, a meaning question, a classification, a graph and a
  //    "write an expression" sentence are the same only with the same text (S.normalize, spaces and case aside).
  // Plain data in, true or false out; no state. Readings are the caller's to keep (the page keeps one per text).
  function readProblem(text) {
    var P = null;
    try { P = S.analyzeProblem(text); } catch (e) { P = null; }
    if (P && P.ok) return P;
    var out = { ok: false, raw: String(text == null ? '' : text) };
    if (P) for (var k in P) if (k !== 'raw' && Object.prototype.hasOwnProperty.call(P, k)) out[k] = P[k];
    return out;
  }
  function spTextKey(P) {
    var t = P && P.raw != null ? P.raw : '';
    var n = '';
    try { n = S.normalize(t); } catch (e) { n = String(t).toLowerCase(); }
    return String(n).replace(/\s+/g, '').toLowerCase();
  }
  // plain data as text with sorted keys, without the fields that only hold how a number was written
  function spPlain(x) {
    if (x == null) return 'null';
    if (typeof x === 'number') return isFinite(x) ? String(+x.toPrecision(12)) : String(x);
    if (typeof x !== 'object') return JSON.stringify(x);
    if (Array.isArray(x)) return '[' + x.map(spPlain).join(',') + ']';
    var keys = Object.keys(x).filter(function (k) { return k !== 'text' && k !== 'atText' && k !== 'raw' && typeof x[k] !== 'function'; }).sort();
    return '{' + keys.map(function (k) { return k + ':' + spPlain(x[k]); }).join(',') + '}';
  }
  // how a piece of math is written (spForm): the engine's own reading (math.js, through StepCheck.parseLine) as a tree in
  // a canonical form. A sum is the list of its terms, each with its sign, in any order; a group of terms stays one term
  // with the sign in front of it ("(x + 1) − x" and "(−x + 1) + x" stay apart; parentheses around a whole side are no
  // group); "− 1x" is −x. A product is the list of its factors in any order ("x*3" and "3x"), the signs of its factors
  // brought to the front. A division, a power and a function keep their parts in their places (12/3*2 and 12*2/3,
  // 6/2/3 and 6/3/2, (x³)² and (x²)³ stay apart). Parentheses around one term, a factor 1 ("1(…)", "1x"), a 0 written
  // alone as a term ("+ 0") and "/1" change nothing; numbers are read as numbers (20.0 and 020 are 20); x·x is x² (a
  // letter times itself, not a group). Nothing is worked out: 2x + 6 is not 2(x + 3), 8x is not 3x + 5x.
  function spNum(v) { return String(+v.toPrecision(12)); }
  function spIs(n, fn) { return !!n && n.isOperatorNode && n.fn === fn; }
  function spBare(n) { while (n && n.isParenthesisNode) n = n.content; return n; }
  function spTree(n) {
    var c, a, b, i;
    if (!n) return { neg: false, body: '?' };
    if (n.isParenthesisNode) return spTree(n.content);
    if (n.isConstantNode) {
      var v = Number(n.value);
      return isFinite(v) ? { neg: v < 0, body: spNum(Math.abs(v)) } : { neg: false, body: String(n.value) };
    }
    if (n.isSymbolNode) return { neg: false, body: n.name };
    if (n.isFunctionNode) {
      return { neg: false, body: (n.fn && n.fn.name || n.name || 'f') + '(' + (n.args || []).map(spFull).join(',') + ')' };
    }
    if (!n.isOperatorNode) return { neg: false, body: String(n.toString()) };
    if (n.fn === 'unaryMinus') { c = spTree(n.args[0]); return { neg: !c.neg, body: c.body }; }
    if (n.fn === 'unaryPlus') return spTree(n.args[0]);
    if (n.fn === 'add' || n.fn === 'subtract') {
      var terms = [];
      var collect = function (m, neg) {
        if (spIs(m, 'add') || spIs(m, 'subtract')) { collect(m.args[0], neg); collect(m.args[1], m.fn === 'subtract' ? !neg : neg); return; }
        // a group stays one term with the sign in front of it ("(x + 1) − x" is not "(−x + 1) + x")
        var bare = spBare(m), t = spTree(m);
        // a 0 written alone ("+ 0") changes nothing; 5(0) or 0x keeps what it is written with
        if (!(bare && bare.isConstantNode && t.body === '0')) terms.push((t.neg !== neg ? '-' : '+') + t.body);
      };
      collect(n, false);
      if (!terms.length) return { neg: false, body: '0' };
      if (terms.length === 1) return { neg: terms[0].charAt(0) === '-', body: terms[0].slice(1) };
      return { neg: false, body: 'sum[' + terms.sort().join(',') + ']' };
    }
    if (n.fn === 'multiply') {
      var fs = [], neg = false;
      var collectF = function (m) {
        if (spIs(m, 'multiply')) { collectF(m.args[0]); collectF(m.args[1]); return; }
        var t = spTree(m);
        if (t.neg) neg = !neg;
        if (t.body !== '1') fs.push(t.body);
      };
      collectF(n);
      fs.sort();
      var out = [];
      for (i = 0; i < fs.length; i++) {
        var k = 1;
        // x·x is x² (a letter times itself); (x − 1)(x − 1) stays apart from (x − 1)²
        while (/^[a-z]$/.test(fs[i]) && i + 1 < fs.length && fs[i + 1] === fs[i]) { k++; i++; }
        out.push(k > 1 ? 'pow(' + fs[i] + ',' + k + ')' : fs[i]);
      }
      if (!out.length) return { neg: neg, body: '1' };
      return { neg: neg, body: out.length === 1 ? out[0] : 'prod[' + out.sort().join(',') + ']' };
    }
    if (n.fn === 'divide') {
      a = spTree(n.args[0]); b = spTree(n.args[1]);
      return { neg: a.neg !== b.neg, body: b.body === '1' ? a.body : 'div(' + a.body + ',' + b.body + ')' };
    }
    if (n.fn === 'pow') return { neg: false, body: 'pow(' + spFull(n.args[0]) + ',' + spFull(n.args[1]) + ')' };
    return { neg: false, body: n.fn + '(' + (n.args || []).map(spFull).join(',') + ')' };
  }
  function spFull(n) { var t = spTree(n); return (t.neg ? '-' : '') + t.body; }
  // the written form of one piece of math (a side, an expression); text the engine can't read keeps its own text
  function spForm(text) {
    var L = spExpr(text);
    if (L && L.node) { try { return 'tree:' + spFull(L.node); } catch (e) { /* the text below */ } }
    return 'text:' + spTextKey({ raw: text });
  }
  function spExpr(text) {
    var L = null;
    try { L = S.parseLine(String(text)); } catch (e) { L = null; }
    return L && !L.error && L.kind === 'expr' ? L : null;
  }
  // every letter replaced by its own line in x (two different sets of lines), for StepCheck.sameExpr, which puts every
  // letter at one value: so 5x + y and x + 5y stay apart
  var SP_LINES = [[1.3719, 0.4142], [0.6180, 1.7321]];
  function spSubst(text, vars, set) {
    return String(text).replace(/[a-z]+/g, function (w) {
      var i = w.length === 1 ? vars.indexOf(w) : -1;
      if (i < 0) return w;
      var c = w.charCodeAt(0) - 96, a = SP_LINES[set][0] + 0.0731 * c, b = SP_LINES[set][1] - 0.0593 * c;
      return '(' + a.toFixed(4) + '*x + ' + b.toFixed(4) + ')';
    });
  }
  // the engine's equivalence of two pieces of math (sign -1: the first is the other's opposite; 0: either one)
  function spSame(t1, t2, sign) {
    if (!sign) return spSame(t1, t2, 1) || spSame(t1, t2, -1);
    var b2 = sign < 0 ? '-(' + t2 + ')' : t2, a = spExpr(t1), b = spExpr(b2);
    if (!a || !b) return false;
    var vars = a.vars.slice();
    b.vars.forEach(function (v) { if (vars.indexOf(v) < 0) vars.push(v); });
    try {
      if (vars.length <= 1) return S.sameExpr(a, b);
      for (var set = 0; set < SP_LINES.length; set++) {
        var a2 = spExpr(spSubst(a.text, vars, set)), b3 = spExpr(spSubst(b.text, vars, set));
        if (!a2 || !b3 || !S.sameExpr(a2, b3)) return false;
      }
      return true;
    } catch (e) { return false; }
  }
  var SP_FLIP = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=', '!=': '!=' };
  function spSides(c) { return c.sides.map(function (sd) { return sd.text; }); }
  // one chain (a = b, a < b, 1 < x < 5) of each problem
  function spChain(c1, c2) {
    var o1 = c1.ops || [], o2 = c2.ops || [], s1 = spSides(c1), s2 = spSides(c2), i;
    if (o1.length !== o2.length || !o1.length) return false;
    if (o1.join() === o2.join() && s1.map(function (t) { return spTextKey({ raw: t }); }).join('|') === s2.map(function (t) { return spTextKey({ raw: t }); }).join('|')) return true;
    var b1 = s1.map(spForm), b2 = s2.map(spForm);
    if (o1.length === 1) {
      if (!((b1[0] === b2[0] && b1[1] === b2[1]) || (b1[0] === b2[1] && b1[1] === b2[0]))) return false;
      var d1 = '(' + s1[0] + ') - (' + s1[1] + ')', d2 = '(' + s2[0] + ') - (' + s2[1] + ')';
      if (o1[0] === o2[0]) return spSame(d1, d2, o1[0] === '=' || o1[0] === '!=' ? 0 : 1);
      return SP_FLIP[o1[0]] === o2[0] && spSame(d1, d2, -1);
    }
    var fwd = true, back = true;
    for (i = 0; i < o1.length; i++) { if (o1[i] !== o2[i]) fwd = false; if (SP_FLIP[o1[i]] !== o2[o2.length - 1 - i]) back = false; }
    for (i = 0; i < s1.length && fwd; i++) fwd = b1[i] === b2[i] && spSame(s1[i], s2[i], 1);
    for (i = 0; i < s1.length && back && !fwd; i++) back = b1[i] === b2[s2.length - 1 - i] && spSame(s1[i], s2[s2.length - 1 - i], 1);
    return fwd || back;
  }
  // every chain of one statement matched to its own chain of the other (any order): a system, "x < 1 or x > 4"
  function spStatement(A, B) {
    if (!A || !B || A.kind !== 'statement' || B.kind !== 'statement' || A.special || B.special) return false;
    var pa = A.parts || [], pb = B.parts || [];
    if (pa.length !== pb.length || !pa.length || (pa.length > 1 && A.conn !== B.conn)) return false;
    var used = pb.map(function () { return false; });
    return pa.every(function (c) {
      for (var j = 0; j < pb.length; j++) if (!used[j] && spChain(c, pb[j])) { used[j] = true; return true; }
      return false;
    });
  }
  // the same text needs no numbers (5(−2)^(n − 1) has a value only at whole n, where StepCheck.sameExpr doesn't look)
  function spExprSame(t1, t2) {
    if (t1 == null || t2 == null) return false;
    return spTextKey({ raw: t1 }) === spTextKey({ raw: t2 }) || (spForm(t1) === spForm(t2) && spSame(t1, t2, 1));
  }
  // the method a problem names ("by factoring"); the engine reads the problem the same way with or without it
  var SP_METHODS = [['factoring', /\bby factoring\b|\bfactorizando\b/], ['formula', /\bquadratic formula\b|\bf[oó]rmula cuadr[aá]tica\b/],
    ['square', /\bcompleting the square\b|\bcompletando el cuadrado\b/], ['roots', /\bsquare roots?\b|\bra[ií]z cuadrada\b|\bra[ií]ces cuadradas\b/],
    ['graphing', /\bby graphing\b|\bgraficando\b/], ['substitution', /\bsubstitution\b|\bsustituci[oó]n\b/], ['elimination', /\belimination\b|\beliminaci[oó]n\b/]];
  function spMethod(P) {
    var t = String(P.raw || '').toLowerCase();
    return SP_METHODS.filter(function (m) { return m[1].test(t); }).map(function (m) { return m[0]; }).join(',');
  }
  function spData(P) {
    var d = P.data || {}, num = function (a, b) { return a - b; };
    var pairs = d.pairs ? d.pairs.map(function (p) { return p.slice(); }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }) : null;
    return spPlain({ values: d.values ? d.values.slice().sort(num) : null, pairs: pairs, asks: (d.asks || []).slice().sort(), plot: d.plot || null,
      count: d.count == null ? null : d.count, bins: d.bins || null, width: d.width == null ? null : d.width, strength: !!d.strengthAsked });
  }
  function spFuncs(A, B) {
    var fa = A.funcs || {}, fb = B.funcs || {}, da = fa.defs || {}, db = fb.defs || {};
    var na = Object.keys(da).sort(), nb = Object.keys(db).sort();
    if (na.join() !== nb.join()) return false;
    if (spPlain(fa.points || {}) !== spPlain(fb.points || {}) || spPlain(A.ask) !== spPlain(B.ask) || spPlain(A.shape || null) !== spPlain(B.shape || null)) return false;
    return na.every(function (n) {
      var r1 = da[n] && da[n].raw, r2 = db[n] && db[n].raw;
      return r1 != null && r2 != null && (spTextKey({ raw: r1 }) === spTextKey({ raw: r2 }) || spExprSame(r1, r2));
    });
  }
  // "Subtract A from B" is written B − (A): the engine's own parentheses around B are no group the student wrote
  function spExprText(P) { var sf = P.subtractFrom; return sf && sf.a != null && sf.b != null ? sf.b + ' - (' + sf.a + ')' : P.expr.text; }
  function spLetter(P) { return String((typeof P.target === 'string' ? P.target : P.variable) || ''); }
  function sameProblem(A, B) {
    if (!A || !B) return false;
    if (!A.ok || !B.ok) return !A.ok && !B.ok && spTextKey(A) !== '' && spTextKey(A) === spTextKey(B);
    // the instruction
    if (A.kind !== B.kind || (A.verb || '') !== (B.verb || '') || (A.mode || '') !== (B.mode || '')) return false;
    if (spLetter(A) !== spLetter(B)) return false;
    if ((A.variables || []).slice().sort().join() !== (B.variables || []).slice().sort().join()) return false;
    if ((A.round ? A.round.place : 0) !== (B.round ? B.round.place : 0)) return false;
    if (spMethod(A) !== spMethod(B)) return false;
    var ea = A.evaluate, eb = B.evaluate;
    if (!!ea !== !!eb) return false;
    if (ea && (ea.variable !== eb.variable || Math.abs(ea.value - eb.value) > 1e-12 * Math.max(1, Math.abs(ea.value)) || !spExprSame(ea.expression, eb.expression))) return false;
    // the math, by kind
    switch (A.kind) {
      case 'statement': case 'literal': case 'system':
        return spStatement(A.stmt, B.stmt);
      case 'expr':
        return ea ? true : !!A.expr && !!B.expr && spExprSame(spExprText(A), spExprText(B));
      case 'func':
        return spFuncs(A, B);
      case 'data':
        return spData(A) === spData(B);
      case 'vertex-point': case 'vertex-form':
        return spPlain(A.asks || null) === spPlain(B.asks || null) &&
          !!A.expr && !!B.expr && spExprSame(A.expr.text, B.expr.text);
      case 'expwrite':
        return (A.fname || '') === (B.fname || '') && !!A.seq === !!B.seq && !!A.recursive === !!B.recursive && spPlain(A.ew || null) === spPlain(B.ew || null);
      default:   // words, classify, interpret, graph and any later kind: the same text
        return spTextKey(A) !== '' && spTextKey(A) === spTextKey(B);
    }
  }

  // ------------------------------------------------------------- the example under an answer box
  // answerLike(text) -> the example shown under the answer box of the check-up, the unlock check and the "Quick review"
  // ("Like x = 2.5"), or null for "Your final answer". It is picked by the question's SHAPE alone (`answerLike` in
  // src/steps-config.js, one per shape, a system's example in its own two letters), never by its answer, so a changed
  // example can never point at the answer; an example the checker can't read for the question gives null;
  // test/steps.js checks that no question in the bank or the check-up items has it as its finished answer.
  // a question of whole numbers alone (step Q9): on the question as written nothing but whole numbers, + − · × ÷, a
  // whole-number power and ( ). No fraction bar, point or root, so "Like 2.75" would be a strange example for it
  function wholeQuestion(text) {
    var m = /^\s*[a-záéíóúñ]+\s+([\s\S]*?)\s*\.?\s*$/i.exec(String(text || ''));
    return !!m && /^(?:[\d\s+\-−·*×÷()²³]|\^\s*\d)+$/.test(m[1]);
  }
  function answerShape(P, text) {
    var ans = String(P.answerText || '');
    if (P.kind === 'statement') return P.topic === 'inequality' ? ((ans.match(/<=|>=|[<>≤≥]/g) || []).length > 1 ? 'compound' : 'ineq') : / or |,/.test(ans) ? 'two' : 'eq';
    if (P.kind === 'expr') return P.verb === 'factor' ? 'factor' : P.numeric ? (wholeQuestion(text) ? 'int' : 'num') : P.verb === 'simplify' ? 'expr' : null;
    if (P.kind === 'system') return 'system';
    if (P.kind === 'vertex-point' || (P.kind === 'graph' && /^\(.*,.*\)$/.test(ans))) return 'point';
    return null;
  }
  // the shape alone, for the page (the check-up's keys: an inequality question shows its signs first)
  function answerKind(text) {
    var P = null;
    try { P = S.analyzeProblem(text); } catch (e) { P = null; }
    return P && P.ok ? answerShape(P, text) : null;
  }
  function answerLike(text) {
    var P = null, AL = (getConfig() || {}).answerLike || {}, key, ex;
    try { P = S.analyzeProblem(text); } catch (e) { P = null; }
    if (!P || !P.ok) return null;
    key = answerShape(P, text);
    if (!key || typeof AL[key] !== 'string') return null;
    var vs = P.variables || [];
    ex = AL[key].split('{v}').join(P.variable || 'x').split('{v1}').join(vs[0] || 'x').split('{v2}').join(vs[1] || 'y');
    // an example the checker can't read for this question is no help ("Try writing it like ..."): the plain words instead
    var r = null;
    try { r = S.check(text, [ex]); } catch (e) { r = null; }
    return r && (r.state === 'wrong' || r.state === 'incomplete') ? ex : null;
  }

  // A side path's one typed answer judged like the sheet and the Quick review (Simplify review K15): 'right' when the
  // engine finds it finished (a story: its own equation checks out as line 1), 'miss' when the engine flags it, 'keep'
  // when it can't read it or it is a right step that is not the end (the same try; the page shows the engine's own
  // sentence from r). Never a verdict of its own: every word comes from StepCheck.check.
  function judgeAnswer(text, answer, opts) {
    var a = String(answer == null ? '' : answer).replace(/^\s+|\s+$/g, ''), word = !!(opts && opts.word), r = null;
    if (!a) return { verdict: 'keep', r: null, empty: true };
    try { r = S.check(text, [a], word ? { word: true } : undefined); } catch (e) { r = null; }
    if (!r || !r.ok) return { verdict: 'keep', r: null };
    if (word) {
      if (r.firstWrong < 0 && r.firstUnreadable < 0 && r.modelIndex === 0) return { verdict: 'right', r: r };
      return { verdict: r.firstWrong >= 0 ? 'miss' : 'keep', r: r };
    }
    if (r.state === 'complete') return { verdict: 'right', r: r };
    if (r.firstWrong >= 0) return { verdict: 'miss', r: r };
    return { verdict: 'keep', r: r };
  }

  // A warm-up item whose shown answer would give the open problem away (Simplify review K06, rules guard R3): its answer
  // refused by the leak guard against the open problem, or the item is "Solve" plus a line on the student's sheet
  // ("Solve 6x = 42" when line 1 of the open problem is 6x = 42), whose answer is the next step of their own work.
  // item: { text, check, answer, story }; open: the open problem's text; lines: the sheet's lines; leakOpts: as the
  // page passes to S.leakCheck (a story's hidden target). A story item is never refused (its answer is its equation).
  function warmLeak(item, open, lines, leakOpts) {
    try {
      if (!item || item.story) return false;
      var OP = S.analyzeProblem(open);
      if (OP && OP.ok) {
        var ans = item.answer || null;
        if (!ans) { var wp = S.check(item.check || item.text, []).problem; ans = wp && wp.answerText; }
        if (ans && S.leakCheck(ans, OP, leakOpts)) return true;
      }
      var Q = readProblem(item.check || item.text);
      return (lines || []).some(function (ln) {
        var tx = String(ln || '').replace(/^\s+|\s+$/g, '');
        if (!tx || !/[=<>\u2264\u2265]/.test(tx)) return false;
        var L = readProblem('Solve ' + tx);
        return !!(L && L.ok && Q && Q.ok && sameProblem(L, Q));
      });
    } catch (e) { return false; }
  }

  // Step D3: the size of a problem with no level of its own, by the signs in it (+, −, ×, ÷, a power, a product with no
  // sign written). null for one with words in it past its verb: its size is not in its signs.
  function signCount(text) {
    var s = S.normalize(String(text == null ? '' : text)).replace(/^\s*[a-z\u00e0-\u00ff]{3,}\b/, '').replace(/\b(?:abs|sqrt)\b/g, '');
    if (/[a-z\u00e0-\u00ff]{3,}/.test(s)) return null;
    s = s.replace(/\s+/g, '').replace(/([0-9a-z)])(?=[a-z(])/g, '$1*');
    return (s.match(/[+\-*\/^±]/g) || []).length;
  }
  // The questions of a warm-up (section 1d, step D3): easiest first, never harder than the open problem, a pure choice.
  // o: { type: the mistake, set: its questions in data/warmups.json, want: how many at most,
  //      open: the open problem's text, level: its level 1 to 3, or null for one that has none (typed by the student, made
  //        by the path): then the level 1 questions, and a harder one only when it has no more signs than the problem,
  //      seen: ids asked already this visit, fresh: true to leave those out altogether,
  //      refuse(item): true when its answer would give the open problem away (warmLeak and the same problem),
  //      own: true for a slip with no kind of step of its own, whose questions are plain problems of `skill` in `problems`;
  //        skip(p): one not to ask (opened, solved, asked this visit), guessable(text), levelOf(p): a problem's level }
  // -> [{ id: 'type#place' or 'problem:id', item }]. [] when nothing is easy enough: then there is no warm-up.
  function warmSet(o) {
    var seen = o.seen || {}, size = o.level ? 0 : signCount(o.open), out = [], i;
    var easy = function (level, text, story) {
      if (level <= 1) return true;
      if (o.level) return level <= o.level;
      var n = story ? null : signCount(text);
      return n !== null && size !== null && n <= size;
    };
    var byLevel = function (a, b) { return a.level - b.level || a.at - b.at; };
    var rows = (o.set || []).map(function (it, k) { return { id: o.type + '#' + k, item: it, level: it.level || 1, at: k }; })
      .filter(function (x) { return easy(x.level, x.item.check || x.item.text, x.item.story) && !(o.fresh && seen[x.id]) && !o.refuse(x.item); });
    var isNew = rows.filter(function (x) { return !seen[x.id]; }), old = rows.filter(function (x) { return seen[x.id]; });
    rows = (isNew.length >= o.want ? isNew : isNew.concat(old)).slice(0, o.want).sort(byLevel);
    if (o.own && o.skill) {
      var list = (o.problems || []).map(function (p, k) { return { p: p, at: k }; })
        .filter(function (x) { var p = x.p; return p.text && !p.story && p.skills && p.skills[0] === o.skill && !seen['problem:' + p.id] && !(o.skip && o.skip(p)); })
        .map(function (x) { x.level = o.levelOf(x.p); return x; }).filter(function (x) { return easy(x.level, x.p.text, false); }).sort(byLevel);
      for (i = 0; i < list.length && out.length < o.want; i++) {
        var p = list[i].p, last = p.solution[p.solution.length - 1], r = null;
        if ((o.guessable && o.guessable(p.text)) || o.refuse({ text: p.text })) continue;
        try { r = S.check(p.text, [last]); } catch (e) { r = null; }
        if (r && r.ok && r.state === 'complete') out.push({ id: 'problem:' + p.id, item: { level: list[i].level, text: p.text, textEs: p.textEs, answer: last } });
      }
      if (out.length && out.length >= rows.length) return out;   // as many as the mistake's own set has for this problem: they ask its kind of step
    }
    return rows.map(function (x) { return { id: x.id, item: x.item }; });
  }
  // Step D3: true when this kind of slip came up on each of the `times` problems the student checked right before the one
  // on the sheet, and this is its first time on this one. checked: the keys of the problems checked this visit, the latest
  // last; cameUp: the page's "came up this visit" rows ({ spot: key + '#' + line, type, types }). A slip with no name
  // ("other", a bare guess too) never counts, and a problem between them without this slip starts the count again.
  function slipRepeats(o) {
    var on = function (key) {
      return (o.cameUp || []).some(function (x) {
        var s = String(x.spot);
        return s.slice(0, s.lastIndexOf('#')) === key && (x.types || [x.type]).indexOf(o.type) >= 0;
      });
    };
    if (!(o.times >= 1) || !o.type || o.type === 'other' || on(o.key)) return false;
    var before = (o.checked || []).filter(function (k) { return k !== o.key; }).slice(-o.times);
    return before.length === o.times && before.every(on);
  }

  // "Answer only" and answers tried without work (build step 2). The student's own lines of a check: not empty, not a
  // note about the step, not a copy of the problem. Plain data: { work: how many, line: the one line's index or -1 }.
  // (An Evaluate problem is its expression with the letter in it: the engine reads it with the number put in, and that
  // line is the first step, never a copy; "Subtract A from B" is a sentence, and writing B − (A) is its first step:
  // step C1.)
  function copyOf(P) {
    var t = P && !P.subtractFrom && (P.evaluate ? P.evaluate.expression : P.normalized);
    try { return t ? S.normalize(String(t)).replace(/\s+/g, '') : ''; } catch (e) { return ''; }
  }
  function ownLines(r) {
    var out = { work: 0, line: -1 }, i, L, pn;
    if (!r || !r.ok || !(r.lines instanceof Array)) return out;
    pn = copyOf(r.problem);
    for (i = 0; i < r.lines.length; i++) {
      L = r.lines[i];
      if (!L || L.status === 'empty' || !String(L.raw == null ? '' : L.raw).trim()) continue;
      if (pn && String(L.normalized == null ? '' : L.normalized).replace(/\s+/g, '') === pn) continue;
      out.work++; out.line = i;
    }
    if (out.work !== 1) out.line = -1;
    return out;
  }
  function aoConfig(config) {
    var C = config || (getConfig() || {}).answerOnly || {};
    return { minSolutionLines: typeof C.minSolutionLines === 'number' ? C.minSolutionLines : 2,
      guessTries: typeof C.guessTries === 'number' ? C.guessTries : 3, kinds: C.kinds instanceof Array ? C.kinds : ['statement', 'literal', 'expr'] };
  }
  // a finished problem whose only work is the answer line, on a problem whose worked solution has minSolutionLines lines
  // or more (solution: the bank problem's own lines; a problem with none is never "answer only")
  function answerOnly(r, solution, opts) {
    var C = aoConfig(opts && opts.config);
    if (!r || !r.ok || r.state !== 'complete' || !r.problem || C.kinds.indexOf(r.problem.kind) < 0) return false;
    if (!(solution instanceof Array) || solution.length < C.minSolutionLines) return false;
    return ownLines(r).work === 1;
  }
  // a check whose only line is a flagged answer ("x = 7", "12"): the answer tried, as the engine read it, else null
  function guessTried(r, opts) {
    var C = aoConfig(opts && opts.config), o = ownLines(r);
    if (!r || !r.ok || r.state !== 'wrong' || !r.problem || C.kinds.indexOf(r.problem.kind) < 0) return null;
    if (o.work !== 1 || r.firstWrong !== o.line) return null;
    return bareAnswer(r.lines[o.line]);
  }
  function bareAnswer(L) {
    var n = String(L.normalized == null ? '' : L.normalized).replace(/\s+/g, '');
    return /^(?:[a-z]=)?-?[0-9.\/]+$/.test(n) ? n : null;
  }
  // step C1: the same guess under a line that only says the problem again in other words ("3 + 2x = 11", then "x = 5")
  function guessSaid(r, opts) {
    if (guessTried(r, opts)) return true;
    var C = aoConfig(opts && opts.config);
    if (!r || !r.ok || r.state !== 'wrong' || !r.problem || C.kinds.indexOf(r.problem.kind) < 0 || !bareAnswer(r.lines[r.firstWrong])) return false;
    var G = saidAgain(r.problem), prev = null, i;
    for (i = 0; i < r.firstWrong; i++) {
      var L = r.lines[i];
      if (G.copied(L)) continue;
      if (!G.again(L.normalized || L.raw, prev)) return false;
      prev = String(L.normalized || L.raw);
    }
    return true;
  }

  // Step C1, item 1: does this finished work hold no step at all, only the problem or the answer said again? Asked after
  // answers were tried with no work on the problem (the page), so that one line that says the problem in other words
  // ("3 + 2x = 11" for 2x + 3 = 11) does not turn a guess into work. A step is a line the checker is sure is a move
  // (moveTaken) and that is not the line before it, or the problem, said again: an equation with its pieces in another
  // order (the terms, the sides, parentheses, "*"), an expression with the same pieces in the same order (putting the
  // terms of an expression in another order is how like terms are grouped, so it can be a step). A correct equation or
  // inequality with a side that is new math is a step too, even when it holds several moves at once ("8 = 2x" under
  // 2(x + 3) = 14), unless it is the answer in other words, and so are numbers worked out (workedOut). On a problem where it is
  // sure of no move, not even in the problem's own worked solution, any line besides the answer that is not the problem
  // or the answer said again is a step: nobody is asked for a step the
  // checker could not see.
  // saidAgain(P): copied(L), an empty line or the problem's own copy; again(line, prev), the problem or the line before
  // said again; text(line), its pieces.
  function saidAgain(P) {
    var ord = P.kind === 'expr', written = P.subtractFrom ? '' : P.evaluate ? P.evaluate.expression : P.body || P.normalized;
    var body = pieces(written, ord), whole = P.subtractFrom || P.evaluate ? body : pieces(P.normalized, ord), copy = copyOf(P);
    var text = function (line) { return pieces(line, ord); };
    return { text: text,
      copied: function (L) { return !L || L.status === 'empty' || !String(L.raw == null ? '' : L.raw).trim() || !!(copy && String(L.normalized || '').replace(/\s+/g, '') === copy); },
      again: function (line, prev) { var p = text(line); return p === body || p === whole || (prev != null && p === text(prev)); } };
  }
  function pieces(text, inOrder) {
    var n = '';
    try { n = S.normalize(String(text == null ? '' : text)); } catch (e) { n = String(text == null ? '' : text); }
    n = n.replace(/[\s()*\u00B7]/g, '');
    return inOrder ? n : n.replace(/>/g, '<').replace(/\u2265/g, '\u2264').split('').sort().join('');
  }
  // (the line before may be read with its sides swapped: "2x − 7 = 9" under "3x + 9 = 5x − 7" is 3x taken from both sides)
  function sureMove(P, prev, line) {
    var from = oneRelation(prev == null ? P.body : prev);
    return [prev].concat(from ? [from[2] + ' ' + TURN[from[1]] + ' ' + from[0]] : []).some(function (x) {
      var m = null;
      try { m = moveTaken(P, x, line); } catch (e) { m = null; }
      return !!(m && m.sure && m.moves.length);
    });
  }
  // a line with one relation as [side, relation, side], else null ("x = 1 or x = 2", "x = ±3", "no solution", 2x + 3)
  var TURN = { '=': '=', '<': '>', '>': '<', '<=': '>=', '>=': '<=', '\u2264': '\u2265', '\u2265': '\u2264' };
  function oneRelation(line) {
    var m = /^([^=<>\u2264\u2265!\u00B1,;]+?)\s*(<=|>=|=|<|>|\u2264|\u2265)\s*([^=<>\u2264\u2265!\u00B1,;]+)$/.exec(String(line == null ? '' : line).trim());
    return m && !/\b(or|and|o|y)\b/.test(m[0]) ? [m[1], m[2], m[3]] : null;
  }
  // is a side of this line another piece of math than the sides of that one (in either order)? 2x = 8 after 2x + 3 = 11
  // is; x + x + 3 = 11 and 2x + 3 = 5 + 6 are not, and neither are the same sides swapped
  function newSide(line, from) {
    var a = oneRelation(line), b = oneRelation(from);
    if (!a || !b) return true;
    return !(spSame(a[0], b[0], 1) && spSame(a[2], b[2], 1)) && !(spSame(a[0], b[2], 1) && spSame(a[2], b[0], 1));
  }
  // numbers worked out: an equation or inequality said with fewer pieces than the problem ("9 + 6y = 57" for
  // 3(3) + 6y = 57), or an Evaluate line with the number put in and something still to work out ("20 + 8" for 4x + 8)
  function workedOut(P, text, line) {
    if (P.evaluate) { var n = S.normalize(line); return !hasLetter(n, P.evaluate.variable) && !/^-?\d+(\.\d+)?$/.test(n.replace(/\s+/g, '')); }
    return P.kind !== 'expr' && text.length < pieces(P.body || P.normalized).length;
  }
  function noStep(r, solution) {
    if (!r || !r.ok || r.state !== 'complete' || !r.problem) return false;
    var P = r.problem, G = saidAgain(P), list = [], i, prev = null, odd = 0;
    for (i = 0; i < r.lines.length; i++) if (!G.copied(r.lines[i])) list.push(String(r.lines[i].normalized || r.lines[i].raw));
    var answer = list.length ? G.text(list[list.length - 1]) : '';
    // (the answer straight from the problem, or from the problem said again, is the answer alone, even where it is one move)
    var said = true;
    for (i = 0; i < list.length; i++) {
      var last = i === list.length - 1, again = G.again(list[i], prev);
      if (!again && !(last && said)) {
        if (sureMove(P, prev, list[i])) return false;
        if (!last && G.text(list[i]) !== answer) {
          if (P.kind !== 'expr' && newSide(list[i], prev == null ? P.body : prev) && newSide(list[i], list[list.length - 1])) return false;
          if (workedOut(P, G.text(list[i]), list[i])) return false;
          odd++;
        }
      }
      if (!again) said = false;
      prev = list[i];
    }
    if (!odd) return true;
    var sol = solution instanceof Array ? solution : [];
    for (i = 0; i < sol.length; i++) if (sureMove(P, i ? sol[i - 1] : null, sol[i])) return true;
    return false;
  }

  // Step Q3 (student-persona-6): a number-only line that is two numbers, one added to or taken from the other, read as
  // a walk on a number line: { a, b, dir } with a the first number as written (it may be negative), b the plain number
  // after the sign and dir 'right' (added) or 'left' (taken away). Nothing is worked out: where the walk lands is never
  // here. null for anything else (a letter, × or ÷, three numbers, a negative number added or taken away: "5 − (−2)").
  function numberStep(text) {
    var n = '';
    try { n = S.normalize(String(text == null ? '' : text)); } catch (e) { return null; }
    n = n.replace(/^\s*[A-Za-z\u00C0-\u024F:\s]+(?=[-\d(])/, '').replace(/\s+/g, '');   // a verb in front ("Simplify")
    var m = /^(-?\d+(?:\.\d+)?|\(-\d+(?:\.\d+)?\))([+-])(\d+(?:\.\d+)?)$/.exec(n);
    if (!m) return null;
    var a = m[1].replace(/[()]/g, '').replace(/^-/, '\u2212');
    return { a: a, b: m[3], dir: m[2] === '+' ? 'right' : 'left' };
  }

  return { plan: plan, menu: menu, visual: visual, example: example, hasExample: hasExample, warmLeak: warmLeak, warmSet: warmSet, slipRepeats: slipRepeats, signCount: signCount, numberStep: numberStep,
    moveTaken: moveTaken, skillForMove: skillForMove, skillsUsed: skillsUsed, compareSkills: compareSkills,
    readProblem: readProblem, sameProblem: sameProblem, answerLike: answerLike, answerKind: answerKind, doneStep: doneStep, judgeAnswer: judgeAnswer,
    ownLines: ownLines, answerOnly: answerOnly, guessTried: guessTried, guessSaid: guessSaid, noStep: noStep, answerOnlyConfig: aoConfig };
}));
