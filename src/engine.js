/*
 * Algebra Step Checker: math engine (prototype)
 *
 * Decides whether each line of a student's work follows from the problem.
 *  - Equations and inequalities are compared by their solution sets.
 *  - Expressions are compared by evaluating both at many values of the variable.
 * No AI is involved here: this module is the authority on right and wrong.
 *
 * Works in the browser (window.StepCheck, math.js must load first) and in Node.
 */
(function (root, factory) {
  // the second argument gives src/steps-config.js, read when a problem needs it: its `data` section (data lists,
  // extension 13: the strength of r, the decimals a standard deviation needs, which one "standard deviation" alone means),
  // its `graph` section (graphs, extension 6: how many points a curve needs, the picture's window) and its `rounding`
  // section (Step A1: whether the last line of a "Round to …" problem must be written to the place)
  if (typeof module === 'object' && module.exports) module.exports = factory(require('mathjs'), function () { return require('./steps-config.js'); });
  else root.StepCheck = factory(root.math, function () { return root.StepCheckStepsConfig; });
}(typeof self !== 'undefined' ? self : this, function (math, getStepsConfig) {
  'use strict';

  var VERSION = '0.13.0';
  var ALLOWED_FUNCS = { sqrt: true, abs: true };
  var ALLOWED_OPS = { add: true, subtract: true, multiply: true, divide: true, pow: true, unaryMinus: true, unaryPlus: true };
  var CONSTANTS = { pi: true };
  var REL_TOL = 1e-7;
  var COMP_SPLIT = /(<=|>=|!=|<|>|=)/;
  var HAS_COMP = /(<=|>=|!=|<|>|=)/;
  // The two special answers, in English and Spanish (with or without accents).
  var SPECIAL_NONE = new RegExp('^(?:' + [
    'no (?:real )?(?:solutions?|roots?)', 'no answer', 'none', '∅', 'empty set', '\\(\\s*\\)',
    '(?:no (?:hay|tiene)|sin|ninguna) soluci[oó]n(?: real)?', 'no (?:hay|tiene) soluciones(?: reales)?', 'conjunto vac[ií]o'
  ].join('|') + ')$');
  var SPECIAL_ALL = new RegExp('^(?:' + [
    'all real numbers', 'all reals', 'all numbers', 'infinitely many(?: solutions?)?', 'infinite (?:number of )?solutions?',
    'any (?:real )?number', 'every (?:real )?number', 'ℝ',
    'infinitas soluciones', 'soluciones infinitas', 'todos los (?:n[uú]meros )?reales'
  ].join('|') + ')$');
  // Every number except a few, in English: "all real numbers except 2", "every number but 2 and -3",
  // "x can be any number except ±2", "all real numbers, x != 2". Group 1: a letter named in front
  // ("x can be ..."); group 2: the list after except / but / other than; group 3: a "x != 2" statement.
  var SPECIAL_ALL_EXCEPT = new RegExp('^(?:([a-z]) (?:can be|could be|may be|is|=) )?(?:' + [
    'all real numbers', 'all reals', 'all numbers', 'all values', 'any (?:real )?(?:number|value)', 'every (?:real )?(?:number|value)', 'anything', 'ℝ'
  ].join('|') + ')\\s*,?\\s*(?:(?:except(?: for| when| at| if)?|but(?: not)?|other than|excluding)\\s+(.+)|(?:(?:where|when|with|such that|for|if) )?([a-z]\\s*!=.+))$');

  // ---------------------------------------------------------------- numbers

  function near(a, b, tol) {
    tol = tol || 1e-9;
    return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function uniqSorted(arr) {
    var s = arr.filter(function (x) { return isFinite(x); }).slice().sort(function (a, b) { return a - b; });
    var out = [];
    for (var i = 0; i < s.length; i++) if (!out.length || !near(out[out.length - 1], s[i], 1e-9)) out.push(s[i]);
    return out;
  }
  function fmtNum(n) {
    if (!isFinite(n)) return n > 0 ? '∞' : '-∞';
    var r = Math.round(n);
    if (near(n, r, 1e-9)) return String(r === 0 ? 0 : r);
    for (var d = 2; d <= 64; d++) {
      var k = Math.round(n * d);
      if (near(n * d, k, 1e-9)) { var g = gcd(k, d); return (k / g) + '/' + (d / g); }
    }
    return String(Math.round(n * 1000) / 1000);
  }
  function numberForms(n) {
    var forms = [fmtNum(n)];
    var dec = String(Math.round(n * 10000) / 10000);
    if (forms.indexOf(dec) < 0) forms.push(dec);
    var dec2 = String(Math.round(n * 100) / 100);
    if (!Number.isInteger(n) && forms.indexOf(dec2) < 0 && dec2 !== '0') forms.push(dec2);
    return forms;
  }

  // --------------------------------------------------------------- polynomials

  function horner(c, x) { var y = 0; for (var k = c.length - 1; k >= 0; k--) y = y * x + c[k]; return y; }
  function deriv(c) { var d = []; for (var k = 1; k < c.length; k++) d.push(k * c[k]); return d.length ? d : [0]; }

  function solveLinear(A, b) {
    var n = b.length, M = A.map(function (row, i) { return row.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c;
      for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-14) return null;
      var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === c) continue;
        var f = M[r2][c] / M[c][c];
        for (var k = c; k <= n; k++) M[r2][k] -= f * M[c][k];
      }
    }
    return M.map(function (row, i) { return row[n] / row[i]; });
  }

  function cleanPoly(c) {
    var maxAbs = 1e-300;
    c.forEach(function (x) { maxAbs = Math.max(maxAbs, Math.abs(x)); });
    var out = c.map(function (x) {
      var r = Math.round(x);
      if (Math.abs(x - r) <= 1e-9 * Math.max(1, Math.abs(x))) return r === 0 ? 0 : r;
      return Math.abs(x) <= 1e-12 * maxAbs ? 0 : x;
    });
    while (out.length > 1 && out[out.length - 1] === 0) out.pop();
    return out;
  }

  // Fit a polynomial (degree <= maxDeg) to fn; null if fn is not a polynomial.
  // avoid (optional): numbers fn can't be worked out at (excluded values); samples near them are moved.
  function fitPoly(fn, maxDeg, avoid) {
    maxDeg = maxDeg == null ? 6 : maxDeg;
    var away = function (x) {
      for (var t = 0; avoid && t < 8 && avoid.some(function (h) { return Math.abs(x - h) < 1e-3; }); t++) x += 0.37;
      return x;
    };
    var xs = [], ys = [];
    for (var k = 0; k <= maxDeg + 2; k++) {
      var x = away(k < 3 ? k - 3 : k - 2), y = fn(x);   // skip x = 0, where 20x⁴/(5x) is 0/0
      if (!isFinite(y)) return null;
      xs.push(x); ys.push(y);
    }
    var probes = [0.37, -1.73, 2.91, 4.46, -2.58, 6.2].map(away);
    var pys = probes.map(fn);
    if (pys.some(function (y) { return !isFinite(y); })) return null;
    for (var d = 0; d <= maxDeg; d++) {
      var A = [], b = [];
      for (var i = 0; i <= d; i++) {
        var row = [];
        for (var j = 0; j <= d; j++) row.push(Math.pow(xs[i], j));
        A.push(row); b.push(ys[i]);
      }
      var c = solveLinear(A, b);
      if (!c) continue;
      var ok = true;
      var fits = function (x0, y0) {
        var p = horner(c, x0);
        return Math.abs(p - y0) <= 1e-8 * Math.max(1, Math.abs(y0), Math.abs(p));
      };
      for (var i2 = d + 1; i2 < xs.length && ok; i2++) ok = fits(xs[i2], ys[i2]);
      for (var i3 = 0; i3 < probes.length && ok; i3++) ok = fits(probes[i3], pys[i3]);
      if (ok) return cleanPoly(c);
    }
    return null;
  }

  // complex helpers for Durand-Kerner
  function cmul(a, b) { return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }; }
  function csub(a, b) { return { re: a.re - b.re, im: a.im - b.im }; }
  function cdiv(a, b) { var d = b.re * b.re + b.im * b.im || 1e-300; return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d }; }
  function cpolyEval(c, z) { var y = { re: 0, im: 0 }; for (var k = c.length - 1; k >= 0; k--) { y = cmul(y, z); y.re += c[k]; } return y; }

  function polishReal(c, x) {
    var d = deriv(c);
    for (var i = 0; i < 40; i++) {
      var f = horner(c, x), fp = horner(d, x);
      if (!fp) break;
      var nx = x - f / fp;
      if (Math.abs(nx - x) <= 1e-15 * Math.max(1, Math.abs(x))) { x = nx; break; }
      x = nx;
    }
    return x;
  }

  function polyRealRoots(c) {
    var deg = c.length - 1;
    if (deg <= 0) return [];
    if (deg === 1) return [-c[0] / c[1]];
    if (deg === 2) {
      var a = c[2], b = c[1], cc = c[0];
      var disc = b * b - 4 * a * cc;
      var scale = Math.max(b * b, Math.abs(4 * a * cc), 1e-300);
      if (disc < -1e-12 * scale) return [];
      if (Math.abs(disc) <= 1e-12 * scale) return [-b / (2 * a)];
      var q = -0.5 * (b + (b >= 0 ? 1 : -1) * Math.sqrt(disc));
      return uniqSorted([q / a, cc / q]);
    }
    var n = deg, mon = c.map(function (x) { return x / c[n]; });
    var z = [], seed = { re: 0.4, im: 0.9 }, p = { re: 1, im: 0 };
    for (var k = 0; k < n; k++) { z.push(p); p = cmul(p, seed); }
    for (var it = 0; it < 600; it++) {
      var delta = 0;
      for (var i = 0; i < n; i++) {
        var num = cpolyEval(mon, z[i]), den = { re: 1, im: 0 };
        for (var j = 0; j < n; j++) if (j !== i) den = cmul(den, csub(z[i], z[j]));
        var step = cdiv(num, den);
        z[i] = csub(z[i], step);
        delta = Math.max(delta, Math.hypot(step.re, step.im));
      }
      if (delta < 1e-14) break;
    }
    var roots = z.filter(function (w) { return Math.abs(w.im) < 1e-6 * Math.max(1, Math.abs(w.re)); })
      .map(function (w) { return polishReal(c, w.re); });
    return uniqSorted(roots);
  }

  // Roots of a non-polynomial function by scanning for sign changes: every 0.02 for |x| <= 60 and, when
  // wide (a letter in an exponent, like 100(1.01)^t = 200 with t ≈ 69.66; abs, a square root or the letter
  // under a bar, like √x = 8 with x = 64), every 0.5 out to |x| <= 1000.
  // farther (abs, a square root or the letter under a bar, like √x = 35 with x = 1225): then out past 1000 to
  // |x| <= 1e6 on a grid that grows by 0.5% a step, so two answers there closer than that can be missed.
  function numericRoots(fn, wide, farther) {
    var roots = [];
    scanRoots(fn, -60, 60, 6000, roots);
    if (wide) { scanRoots(fn, 60, 1000, 1880, roots, true); scanRoots(fn, -1000, -60, 1880, roots, true); }
    if (farther) {
      for (var x = 1000; x < 1e6; x *= 1.005) {
        var x1 = Math.min(1e6, x * 1.005);
        scanRoots(fn, x, x1, 1, roots, true);
        scanRoots(fn, -x1, -x, 1, roots, true);
      }
    }
    return uniqSorted(roots);
  }
  // far: out past |x| = 60 a value can round to exactly 0 (5(0.1)^t for t > 323), so a 0 there counts as a
  // root only when the values on both sides of it are not 0.
  function scanRoots(fn, lo, hi, N, roots, far) {
    var x0 = lo, y0 = fn(x0);
    for (var i = 1; i <= N; i++) {
      var x1 = lo + (hi - lo) * i / N, y1 = fn(x1);
      if (isFinite(y0) && isFinite(y1)) {
        if (y1 === 0) { if (!far || (y0 !== 0 && fn(lo + (hi - lo) * (i + 1) / N) !== 0)) roots.push(x1); }
        else if (y0 !== 0 && (y0 < 0) !== (y1 < 0)) {
          var a = x0, b = x1, fa = y0;
          for (var k = 0; k < 80; k++) {
            var m = (a + b) / 2, fm = fn(m);
            if (!isFinite(fm)) break;
            if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m;
          }
          var r = (a + b) / 2, fr = fn(r);
          if (isFinite(fr) && Math.abs(fr) <= 1e-6 * Math.max(1, Math.abs(y0), Math.abs(y1))) roots.push(r);
        }
      }
      x0 = x1; y0 = y1;
    }
  }

  // nonPoly: a letter is in an exponent, so only a constant counts as a polynomial fit. A growth factor near
  // 1 (1000(1.04)^t) is fitted so closely by a degree-6 polynomial on the sample points that its roots, which
  // are off, would be taken as the solutions.
  function rootsOf(fn, nonPoly) {
    var poly = fitPoly(fn, nonPoly ? 0 : 6);
    if (poly) return { poly: poly, roots: polyRealRoots(poly) };
    return { poly: null, roots: numericRoots(fn, nonPoly) };
  }

  function polyToString(c, v) {
    v = v || 'x';
    var parts = [];
    for (var k = c.length - 1; k >= 0; k--) {
      var a = c[k];
      if (a === 0 || near(a, 0, 1e-12)) continue;
      var sign = a < 0 ? '-' : '+', abs = Math.abs(a), coef = fmtNum(abs), term;
      if (k === 0) term = coef;
      else {
        var pow = k === 1 ? v : v + '^' + k;
        term = coef === '1' ? pow : (coef.indexOf('/') >= 0 ? '(' + coef + ')' + pow : coef + pow);
      }
      parts.push({ sign: sign, term: term });
    }
    if (!parts.length) return '0';
    return parts.map(function (p, i) {
      if (i === 0) return (p.sign === '-' ? '-' : '') + p.term;
      return ' ' + p.sign + ' ' + p.term;
    }).join('');
  }

  // ------------------------------------------------------------- normalizing

  // Superscripts: a whole run is one exponent. x² → x^2, x⁻² → x^(-2), x⁴⁻¹ → x^(4-1), x²⁺³ → x^(2+3).
  var SUP_CHARS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻', SUP_PLAIN = '0123456789+-';
  function superscriptRun(m) {
    var plain = m.split('').map(function (c) { return SUP_PLAIN.charAt(SUP_CHARS.indexOf(c)); }).join('');
    return /^\d+$/.test(plain) ? '^' + plain : '^(' + plain + ')';
  }
  var SUP_RUN = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g;

  // A mixed number, 1 1/2 or −2 3/4 (a whole number, one space, a proper fraction), is the same fraction: 3/2, −11/4.
  // math.js can't read "1 1/2" at all, so only lines that were unreadable change: an improper "3 5/4", "x 1/2" and
  // "2x/3" stay as written. The match carries the character before it (not a digit, a letter, "." "/" ")" or "^")
  // and refuses one right after (a digit, "." "/" "(" or "^"), so 2x/3, 1/2 1/3 and 1 1/2^2 are left alone.
  var MIXED_RUN = /(^|[^\d.\/a-z)^])(-?)(\d+) (\d+)\/(\d+)(?![\d.\/(^])/g;
  function mixedNumber(m, pre, neg, w, num, den) {
    return Number(num) < Number(den) && Number(den) > 0 ? pre + neg + (Number(w) * Number(den) + Number(num)) + '/' + den : m;
  }

  // a whole number written right before a fraction character is a mixed number, the same as "1 1/2": 1½ -> 3/2,
  // -2¾ -> -11/4 (the sign stays where it is, as MIXED_RUN keeps it). The same edges as MIXED_RUN: not after a digit,
  // a letter, "." "/" ")" or "^", and not before a digit, "." "/" "(" or "^" (then each ½ is (1/2) as before).
  var VULGAR = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4], '⅓': [1, 3], '⅔': [2, 3] };
  var VULGAR_MIXED = /(^|[^\d.\/a-zA-Z)^])(-?)(\d+)([½¼¾⅓⅔])(?![\d.\/(^])/g;
  function vulgarMixed(m, pre, neg, w, v) {
    var f = VULGAR[v];
    return pre + neg + (Number(w) * f[1] + f[0]) + '/' + f[1];
  }

  // "+-" typed for ± (a keyboard with no ± key): only right after "=" or at the start of a line, before a number,
  // "(" or a square root, so "3 + -2" and "x >= +-3" keep their meaning
  // A fraction written right after ÷ is one number: "1/2 ÷ 1/3" is one half divided by one third, not ((1/2)/1)/3, and
  // "6 ÷ 2/3" is 6 divided by two thirds. Only a number or a single letter over a number or a single letter, and not
  // when a digit, ".", "/", "(", "^" or a letter follows it (1/3x, 1/3^2 and 1/f(x) are left as written).
  var DIV_FRAC = /÷(\s*)(-?\s*(?:\d+(?:\.\d+)?|[a-zA-Z])\s*\/\s*(?:\d+(?:\.\d+)?|[a-zA-Z]))(?![\d.\/(^a-zA-Z])/g;
  function divFrac(m, sp, f) { return '÷' + sp + '(' + f + ')'; }
  var PM_ASCII = /\+-(?=\s*[\d(√s])/g;
  // a solution set at the end of a line, "x = {-2, -3}", "x ∈ {-3, -2}" or "{-3, -2}": the braces go and the list
  // stays (x = -2, -3). Only braces around a comma list (a set of one, {6}, already reads as (6)), and never a comma
  // between two digits: "{2,5}" may be the Spanish way to write 2.5, so it stays as it was.
  var SET_BRACES = /^(\s*(?:[a-zA-Z]\s*(?:=|∈)\s*)?)\{(?![^{}]*\d,\d)([^{}]*,[^{}]*)\}(?=[\s.]*$)/g;
  function setBraces(m, head, list) { return head.replace('∈', '=') + list; }
  // A decimal comma (ideas step 1, review item 248; the owner: read as a decimal wherever it is clear, in any language):
  // a comma between digits with no space after it is a decimal point, "x = 2,5" is x = 2.5 and "x ≈ 3,33" is 3.33, the
  // same rule the data kind reads "r ≈ 0,85" by. Never a thousands comma (three digits after it, "1,000", unless the
  // whole part is 0: "0,125" is 0.125), a list ("1,3,5": a comma right before or after the number), a point alone in
  // its parentheses ("(2,5)", "(-2,5)", "(2,5) and (3,4)", "the slope of (1,2)"; "4(2,5)", "(1,5)^2", "3(1,5) + 2" and
  // "sqrt(6,25)" are a product, a power and a root, so decimals), the comma between two equations ("2x+y=5,3x-y=10", a system) or a comma with a space after it
  // ("x = 2, 5" stays two answers). "x=4,5" may still be two answers: check() reads such a line both ways (commaRead).
  var DECIMAL_COMMA = /(^|[^\d,.])(\d+),(\d+)(?![\d,])/g;
  // COMMA_READ: check()'s other reading of a comma, by its digits ({ '4,5': 'list' } keeps the comma of a list,
  // { '2,625': 'decimal' } reads three digits after it as a decimal), set only while check() tries it (commaRead).
  // COMMA_SEEN: what normalize() did with each such comma, recorded only for commaTokens().
  var COMMA_READ = null, COMMA_SEEN = null;
  function decimalComma(m, pre, ip, fp, idx, t) {
    var tok = ip + ',' + fp, how = COMMA_READ && Object.prototype.hasOwnProperty.call(COMMA_READ, tok) ? COMMA_READ[tok] : null;
    var before = t.slice(0, idx + pre.length), after = t.slice(idx + m.length), out = m, kind;
    if (/\(\s*[-+]?\s*$/.test(before) && !/(?:[\d)]\s*|[a-z√])\(\s*[-+]?\s*$/.test(before) &&
      /^\s*\)\s*(?:$|[,;.:]|(?:and|or|y|o)\b)/.test(after)) kind = 'point';
    else if (/[=<>][^,;]*$/.test(before) && /^[a-z(]/.test(after) && /^[^,;]*[=<>]/.test(after)) kind = 'join';
    else if (how === 'list') kind = 'list';
    else if (fp.length === 3 && !/^0+$/.test(ip) && how !== 'decimal') kind = 'thousands';
    else { kind = 'decimal'; out = pre + ip + '.' + fp; }
    if (COMMA_SEEN) COMMA_SEEN.push({ tok: tok, kind: kind });
    return out;
  }
  // the commas between digits of a text and how normalize() reads each one now: [{ tok: '4,5', kind }]
  function commaTokens(text) {
    var saved = COMMA_SEEN;
    COMMA_SEEN = [];
    try { normalize(text); return COMMA_SEEN; } finally { COMMA_SEEN = saved; }
  }
  // a dollar sign right before a number, ".", "(" or a minus is dropped: $25, $8w, x = $6, $202.50 (as rdReadable)
  var DOLLAR = /\$\s*(?=[\d.(-])/g;
  function pmAscii(m, idx, t) { return /(^|[^<>!]=\s*)$/.test(t.slice(0, idx)) ? '±' : m; }
  // normalize(raw, { keepVerb: true }) keeps a leading problem verb ("Factor 6x + 9"): the page keys a typed problem by it,
  // so two problems with the same math and different verbs stay two problems; a line read by check() never keeps it
  // every dash a student may type for a minus (normalize, dlFlat, grFlat)
  var DASH_RE = /[−‒–—―﹣－]/g;
  // the accented vowels a Spanish (or English) phrase may carry, each to its plain letter, for the readers that match
  // words (primeClaim, clPlain, inPlain, dlFlat, fnPlain, grFlat); circ: circumflexes too (inPlain). Lower case only.
  var ACCENTS = [['a', /[áàä]/g, /[áàäâ]/g], ['e', /[éèë]/g, /[éèëê]/g], ['i', /[íìï]/g, /[íìïî]/g], ['o', /[óòö]/g, /[óòöô]/g], ['u', /[úùü]/g, /[úùüû]/g]];
  function stripAccents(s, circ) {
    for (var i = 0; i < ACCENTS.length; i++) s = s.replace(ACCENTS[i][circ ? 2 : 1], ACCENTS[i][0]);
    return s;
  }
  // a piece of math with no spaces and no "*" (the leak guards compare the hint and the answer this way)
  function tightMath(x) { return normalize(x).replace(/\s+/g, '').replace(/\*/g, ''); }
  function normalize(raw, opts) {
    var s = grBars(String(raw == null ? '' : raw));   // |x − 3| -> abs(x − 3)
    s = s.replace(DASH_RE, '-')
      .replace(/[×·∙⋅∗✕✖•]/g, '*')
      .replace(DOLLAR, '')   // "$25 + $8w = $89": a money sign copied from the story
      .replace(DIV_FRAC, divFrac)   // "1/2 ÷ 1/3": the fraction after ÷ is one number
      .replace(/[÷∕]/g, '/')
      .replace(/[≤⩽]/g, '<=')
      .replace(/[≥⩾]/g, '>=')
      .replace(/≠/g, '!=')
      .replace(SUP_RUN, superscriptRun)
      .replace(VULGAR_MIXED, vulgarMixed)
      .replace(/½/g, '(1/2)').replace(/¼/g, '(1/4)').replace(/¾/g, '(3/4)')
      .replace(/⅓/g, '(1/3)').replace(/⅔/g, '(2/3)')
      .replace(/\*\*/g, '^')
      .replace(SET_BRACES, setBraces)
      .replace(/[\[{]/g, '(').replace(/[\]}]/g, ')')
      .replace(/\+\s*\/\s*-/g, '±')
      .replace(PM_ASCII, pmAscii)   // "x = +-7": +- typed for ± right after = (not after <=, >=, !=) or at the start
      .replace(/∓/g, '±');
    s = s.toLowerCase().replace(/\s+/g, ' ').trim();
    s = s.replace(DECIMAL_COMMA, decimalComma);   // 2,5 -> 2.5 (a decimal comma)
    s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');   // 1,000 -> 1000 (a comma with no space)
    s = s.replace(MIXED_RUN, mixedNumber);   // 1 1/2 -> 3/2, -2 3/4 -> -11/4
    s = s.replace(/[✓✔✗✘☑☒]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:=>|->|→|⇒|∴|(?:therefore|so|then|thus)\b)\s*/, '');
    s = s.replace(/^(?:final answer|answer|ans|solution|check)\s*[:\-]\s*/, '');
    if (!(opts && opts.keepVerb)) s = s.replace(VERB_STRIP, '');   // "Solve 2(x + 3) = 14": the problem copied with its verb reads as its math
    // a boxed answer like [x = 4] arrives as (x = 4): drop the outer parentheses
    if (/^\(.*\)$/.test(s) && /[=<>]/.test(s)) {
      var inner = s.slice(1, -1), depth = 0, balanced = true;
      for (var ci = 0; ci < inner.length; ci++) {
        if (inner[ci] === '(') depth++;
        else if (inner[ci] === ')') { depth--; if (depth < 0) { balanced = false; break; } }
      }
      if (balanced && depth === 0) s = inner.trim();
    }
    s = s.replace(/==/g, '=').replace(/=>/g, '>=').replace(/=</g, '<=');
    s = s.replace(/^=(?![=<>])\s*/, '');
    s = s.replace(/[.,;:\s]+$/, '');
    // a lone 0 before x, b or o is 0 times the letter (0x = −1 is 0·x = −1): math.js would read 0x, 0b and
    // 0o as the start of a hex, binary or octal number. 10x and 2.0x are left alone.
    s = s.replace(/(^|[^0-9.a-z])0(?=[box])/g, '$10*');
    // √(…) and √5 / √x, and √−4 (a minus right after the root sign goes under it): √(−4)
    s = s.replace(/√\s*\(/g, 'sqrt(').replace(/√\s*(-\s*)?([0-9.]+|[a-z])/g, function (m, neg, x) { return 'sqrt(' + (neg ? '-' : '') + x + ')'; });
    // a single letter right before "(" means multiply: x(x+1) -> x*(x+1)
    s = s.replace(/(^|[^a-z])([a-z])\s*\(/g, '$1$2*(');
    return s;
  }

  // --------------------------------------------------------------- parsing

  function err(code, extra) { var e = { kind: 'error', error: code }; if (extra) for (var k in extra) e[k] = extra[k]; return e; }

  function parseExpr(text) {
    var t = String(text || '').trim();
    if (!t) return err('empty-side');
    var node;
    try { node = math.parse(t); } catch (e) { return err('syntax'); }
    var fnNodes = [], problem = null;
    node.traverse(function (n) {
      if (problem) return;
      if (n.isFunctionNode) {
        var name = n.fn && n.fn.name;
        if (!ALLOWED_FUNCS[name]) problem = 'function';
        fnNodes.push(n.fn);
      } else if (n.isOperatorNode) {
        if (!ALLOWED_OPS[n.fn]) problem = 'operator';
      } else if (n.isConstantNode) {
        if (typeof n.value !== 'number') problem = 'operator';
      } else if (!(n.isSymbolNode || n.isParenthesisNode)) {
        problem = 'operator';
      }
    });
    if (problem) return err(problem);
    var vars = {}, bad = null;
    node.traverse(function (n) {
      if (n.isSymbolNode && fnNodes.indexOf(n) < 0) {
        if (CONSTANTS[n.name]) return;
        if (/^[a-z]$/.test(n.name)) vars[n.name] = true;
        else if (!bad) bad = n.name;
      }
    });
    if (bad) return err('symbol', { symbol: bad });
    var compiled;
    try { compiled = node.compile(); } catch (e2) { return err('syntax'); }
    return { kind: 'expr', node: node, compiled: compiled, vars: Object.keys(vars), text: t };
  }

  function evalAt(ex, v) {
    var scope = {};
    for (var i = 0; i < ex.vars.length; i++) scope[ex.vars[i]] = v;
    var r;
    try { r = ex.compiled.evaluate(scope); } catch (e) { return NaN; }
    if (typeof r === 'number') return r;
    if (r && typeof r.re === 'number') return Math.abs(r.im) < 1e-12 ? r.re : NaN;
    return NaN;
  }

  function unionVars(list) {
    var seen = {};
    list.forEach(function (x) { (x.vars || []).forEach(function (v) { seen[v] = true; }); });
    return Object.keys(seen);
  }

  function parseChain(part) {
    var bits = part.split(COMP_SPLIT), sides = [], ops = [];
    for (var i = 0; i < bits.length; i++) (i % 2 ? ops : sides).push(bits[i].trim());
    // a single ≠ (x ≠ 2) is read; a chain with ≠ in it (1 ≠ x < 3) is not
    if (ops.indexOf('!=') >= 0 && ops.length > 1) return err('neq');
    var parsed = [];
    for (var j = 0; j < sides.length; j++) {
      if (!sides[j]) return err('empty-side');
      var ex = parseExpr(sides[j]);
      if (ex.error) return ex;
      parsed.push(ex);
    }
    if (!ops.length) return parsed[0];
    var ineq = ops.filter(function (o) { return o !== '='; });
    if (ineq.length > 1) {
      var up = ineq.every(function (o) { return o[0] === '<'; });
      var down = ineq.every(function (o) { return o[0] === '>'; });
      if (!up && !down) return err('chain');
    }
    return { kind: 'chain', sides: parsed, ops: ops, vars: unionVars(parsed), crit: null, polys: [] };
  }

  function special(truth, label) {
    return { kind: 'statement', special: true, constTruth: truth, label: label, parts: [], conn: 'or', vars: [], text: label };
  }

  function hasNeq(S) {
    return !!S && S.kind === 'statement' && !S.special && S.parts.some(function (c) { return c.ops.indexOf('!=') >= 0; });
  }
  function onlyNeq(S) {
    return !!S && S.kind === 'statement' && !S.special && S.parts.every(function (c) { return c.ops.length === 1 && c.ops[0] === '!='; });
  }

  // "all real numbers except 2 and -3" as x != 2 and x != -3. dv: the letter to use when the line names none.
  function parseAllExcept(ex, s, dv) {
    if (ex[3]) {
      var st = parseNormalized(ex[3], dv);
      if (st.error) return st;
      return onlyNeq(st) ? st : err('syntax');
    }
    var vals = [], chains = [];
    ex[2].split(/\s*(?:,|\band\b|\bor\b|&)\s*/).forEach(function (w) {
      if (w.indexOf('±') >= 0) vals.push(w.replace('±', '+'), w.replace('±', '-')); else vals.push(w);
    });
    for (var q = 0; q < vals.length; q++) {
      var named = /^([a-z])\s*=(?!=)\s*/.exec(vals[q]), one = vals[q].replace(/^[a-z]\s*=(?!=)\s*/, '').trim();
      if (!one) return err('syntax');
      var cx = parseChain((named ? named[1] : (ex[1] || dv || 'x')) + ' != ' + one);
      if (cx.error) return cx;
      if (cx.kind !== 'chain' || cx.sides[1].vars.length || !isFinite(evalAt(cx.sides[1], 0))) return err('syntax');
      chains.push(cx);
    }
    return { kind: 'statement', parts: chains, conn: 'and', vars: unionVars(chains), text: s, allExcept: true };
  }

  // The Spanish words between two answers: 'o' / 'ó' read as 'or', 'y' as 'and' (x = -2 o x = -3,
  // x > -1 y x < 3). Only when the problem's letter is known and is not o or y (a system keeps y as a
  // letter), and only when the first piece is a comparison and every other piece is one too or holds no letter.
  // letters (optional): every letter of the problem; when o or y is one of them ("Solve x - 2y = -1 for x"), the
  // words are never read, so "x = 2 y - 1" keeps y.
  function spanishConnectors(s, dv, letters) {
    if (!dv || dv === 'o' || dv === 'y' || !/\s(o|ó|y)\s/.test(s)) return null;
    if (letters && (letters.indexOf('o') >= 0 || letters.indexOf('y') >= 0)) return null;
    var re = /\s+(or|and|o|ó|y)\s+|\s*([,;])\s*/g, parts = [], conns = [], last = 0, m;
    while ((m = re.exec(s))) {
      parts.push(s.slice(last, m.index));
      conns.push(m[2] || (m[1] === 'and' || m[1] === 'y' ? 'and' : 'or'));
      last = re.lastIndex;
    }
    parts.push(s.slice(last));
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i].trim();
      // "x = y - 5" keeps y as a letter: no piece may end with a sign or start with one other than a minus
      if (/[=<>+\-*\/^(]$/.test(q) || /^[=<>+*\/^)]/.test(q)) return null;
      if (!HAS_COMP.test(q) && (i === 0 || !/^-?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+)?$/.test(q))) return null;
    }
    return { parts: parts, conns: conns };
  }

  // A system's two equations joined by the Spanish "y" ("y = 2x + 1 y x + y = 7", the answer "x = 2 y y = 5"): the
  // text with a comma in place of that "y", else null. Only at the one "y" with a whole equation on each side (no
  // sign at the cut, each piece read as a comparison), so the letter y in "x + y = 7" or "x = 2 y = 5" is kept.
  function systemSpanishAnd(s) {
    if (!/\sy\s/.test(s) || /[,;]|\sand\s/.test(s)) return null;
    var whole = function (q) {
      if (!q || !HAS_COMP.test(q) || /[=<>+\-*\/^(]$/.test(q) || /^[=<>+*\/^)]/.test(q)) return false;
      var L = parseNormalized(q);
      return !L.error && L.kind === 'statement' && !L.special && L.parts.length === 1;
    };
    var found = null;
    for (var k = 1; k < s.length - 1; k++) {
      if (s.charAt(k) !== 'y' || !/\s/.test(s.charAt(k - 1)) || !/\s/.test(s.charAt(k + 1))) continue;
      var a = s.slice(0, k).trim(), b = s.slice(k + 1).trim();
      if (!whole(a) || !whole(b)) continue;
      if (found) return null;   // two places it could be cut: not guessed
      found = a + ', ' + b;
    }
    return found;
  }

  function parseNormalized(s, dv, letters) {
    if (SPECIAL_NONE.test(s)) return special(false, 'no solution');
    if (SPECIAL_ALL.test(s)) return special(true, 'all real numbers');
    // only in one-variable work, where the problem's letter is known (not in a problem or a system)
    var ae = dv ? SPECIAL_ALL_EXCEPT.exec(s) : null;
    if (ae) return parseAllExcept(ae, s, dv);
    var pm = s.indexOf('±');
    if (pm >= 0) {
      var a = parseNormalized(s.slice(0, pm) + '+' + s.slice(pm + 1), dv, letters);
      var b = parseNormalized(s.slice(0, pm) + '-' + s.slice(pm + 1), dv, letters);
      if (a.error) return a;
      if (b.error) return b;
      if (a.kind !== 'statement' || b.kind !== 'statement' || a.special || b.special) return err('pm');
      // x ≠ ±2 means x ≠ 2 and x ≠ −2
      var both = a.parts.concat(b.parts), neq = onlyNeq({ kind: 'statement', parts: both });
      return { kind: 'statement', parts: both, conn: neq ? 'and' : 'or', vars: unionVars([a, b]), text: s };
    }
    var parts = [], conns = [], re = /\s+(or|and)\s+|\s*([,;])\s*/g, last = 0, m;
    while ((m = re.exec(s))) { parts.push(s.slice(last, m.index)); conns.push(m[1] || m[2]); last = re.lastIndex; }
    parts.push(s.slice(last));
    var es = spanishConnectors(s, dv, letters);
    if (es) { parts = es.parts; conns = es.conns; }
    var chains = [], prevVar = null;
    // a bare list of numbers ("-3, -2", from a solution set) is the answers for the problem's letter; never with a
    // comma between two digits ("2,5" may be the Spanish way to write 2.5: it stays unreadable)
    if (dv && parts.length > 1 && !/\d,\d/.test(s) && parts.every(function (q) { return q.trim() && !HAS_COMP.test(q) && !/[a-z]/.test(q); })) parts[0] = dv + ' = ' + parts[0];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!p) return err('syntax');
      if (!HAS_COMP.test(p) && parts.length > 1 && prevVar) p = prevVar + ' = ' + p;
      var ch = parseChain(p);
      if (ch.error) return ch;
      if (ch.kind === 'expr') {
        if (parts.length > 1) return err('syntax');
        return ch;
      }
      chains.push(ch);
      var lhs = ch.sides[0].node;
      prevVar = (ch.ops.length === 1 && ch.ops[0] === '=' && lhs.isSymbolNode && ch.sides[0].vars.length === 1) ? lhs.name : null;
    }
    var allEq = chains.every(function (c) { return c.ops.every(function (o) { return o === '='; }); });
    var conn = 'or';
    if (chains.length > 1 && !allEq) {
      var words = conns.map(function (c) { return c === 'or' ? 'or' : 'and'; });
      if (words.every(function (w) { return w === 'or'; })) conn = 'or';
      else if (words.every(function (w) { return w === 'and'; })) conn = 'and';
      else return err('mixed');
    }
    return { kind: 'statement', parts: chains, conn: conn, vars: unionVars(chains), text: s };
  }

  // dv (optional): the problem's letter. "all real numbers except 2" names no letter, so it is read only when
  // dv is given (lines of one-variable work).
  function parseLine(raw, dv) {
    var s = normalize(raw);
    if (!s) return { kind: 'empty' };
    var r = parseNormalized(s, dv);
    r.normalized = s;
    return r;
  }

  // ------------------------------------------------------------- statements

  // ------------------------------------------------ excluded values
  // A number that makes a denominator 0 (x = 2 in (x² − 4)/(x − 2)) is never a solution, even where
  // rounding would give a finite value. chainHoles finds those numbers for a chain (cached on it) and keeps
  // the denominators (ch.dens) for clearing them.

  function isLetter(n) { return n.isSymbolNode && /^[a-z]$/.test(n.name); }
  function hasLetter(node) {
    var found = false;
    node.traverse(function (n) { if (!found && isLetter(n)) found = true; });
    return found;
  }
  // A letter in an exponent, like (1.04)^t.
  function varInExponent(node) {
    var found = false;
    node.traverse(function (n) { if (!found && n.isOperatorNode && n.fn === 'pow' && hasLetter(n.args[1])) found = true; });
    return found;
  }
  // A side whose graph can bend or end out past the sample points (abs, a square root, the letter under a bar):
  // abs(x − 10) − 3 is the line 7 − x on every sample, and √x = 8, 100/x = 1 have their answers past |x| = 60.
  function hasKink(node) {
    var found = false;
    node.traverse(function (n) {
      if (found) return;
      if (n.isFunctionNode && (n.fn.name === 'abs' || n.fn.name === 'sqrt')) found = true;
      else if (n.isOperatorNode && n.fn === 'divide' && hasLetter(n.args[1])) found = true;
    });
    return found;
  }
  // A polynomial fitted on the sample points is kept for such a side only when it also fits far out on both
  // sides (abs(x² + 1) is x² + 1 everywhere; abs(x − 10) − 3 is not 7 − x at x = 41.3).
  var FAR_PROBES = [-977.1, -123.7, -41.3, 41.3, 123.7, 977.1];
  function fitsFar(c, fn) {
    for (var i = 0; i < FAR_PROBES.length; i++) {
      var y = fn(FAR_PROBES[i]), p = horner(c, FAR_PROBES[i]);
      if (!isFinite(y) || Math.abs(p - y) > 1e-8 * Math.max(1, Math.abs(y), Math.abs(p))) return false;
    }
    return true;
  }
  // Where an abs or a square root turns or starts: the real zeros of each such argument that is a polynomial in
  // the letter (x = 70.3 in abs(x − 70.3)). Two answers either side of one can be closer than the wide scan's step.
  function kinkPoints(nodes, letter) {
    var pts = [];
    nodes.forEach(function (node) {
      node.traverse(function (n) {
        if (!(n.isFunctionNode && (n.fn.name === 'abs' || n.fn.name === 'sqrt') && n.args.length === 1 && hasLetter(n.args[0]))) return;
        var comp;
        try { comp = n.args[0].compile(); } catch (e) { return; }
        var c = fitPoly(function (v) { var sc = {}; sc[letter] = v; var r; try { r = comp.evaluate(sc); } catch (e2) { return NaN; } return typeof r === 'number' ? r : NaN; }, 6);
        if (c && c.length > 1) pts = pts.concat(polyRealRoots(c));
      });
    });
    return uniqSorted(pts);
  }
  function stmtVarInExponent(S) {
    return !!S && !S.special && S.parts.some(function (c) { return c.sides.some(function (ex) { return varInExponent(ex.node); }); });
  }

  function chainHoles(ch) {
    if (ch.holes) return ch.holes;
    var hs = [], dens = [], seen = {};
    ch.sides.forEach(function (ex) {
      if (!ex.vars.length) return;
      ex.node.traverse(function (n) {
        var den = null;
        if (n.isOperatorNode && n.fn === 'divide') den = n.args[1];
        else if (n.isOperatorNode && n.fn === 'pow' && /-/.test(n.args[1].toString())) {
          var e = constValue(n.args[1]);
          if (e !== null && e < 0) den = n.args[0];
        }
        if (!den || !hasLetter(den)) return;
        var dx = parseExpr(den.toString());
        if (dx.error || !dx.vars.length) return;
        if (!seen[dx.text]) { seen[dx.text] = true; dens.push(dx); }
        var fn = function (v) { return evalAt(dx, v); };
        // With a letter in an exponent a polynomial can fit closely enough to give zeros that aren't
        // there ((1.001)^t), so only a constant fits, and the scan goes out to |t| <= 1000.
        hs = hs.concat(rootsOf(fn, varInExponent(dx.node)).roots);
      });
    });
    ch.dens = dens;
    ch.holes = uniqSorted(hs);
    return ch.holes;
  }
  function stmtHoles(S) {
    if (!S || S.kind !== 'statement' || S.special) return [];
    var all = [];
    S.parts.forEach(function (c) { all = all.concat(chainHoles(c)); });
    return uniqSorted(all);
  }
  function nearAny(v, list) {
    if (!isFinite(v)) return false;
    for (var i = 0; list && i < list.length; i++) if (near(v, list[i], 1e-9)) return true;
    return false;
  }

  function chainTruth(ch, v) {
    if (nearAny(v, chainHoles(ch))) return false;
    var vals = ch.sides.map(function (e) { return evalAt(e, v); });
    for (var k = 0; k < vals.length; k++) if (!isFinite(vals[k])) return false;
    if (ch.expo === undefined) ch.expo = ch.sides.some(function (ex) { return varInExponent(ex.node); });
    for (var i = 0; i < ch.ops.length; i++) {
      var a = vals[i], b = vals[i + 1], d = a - b;
      // With the letter in an exponent both sides can be tiny but unequal (4^x and 2^(x + 3) far to the
      // left), so the tolerance there is relative only, with no floor of 1.
      var eq = ch.expo ? (d === 0 || Math.abs(d) <= REL_TOL * Math.max(Math.abs(a), Math.abs(b)))
        : Math.abs(d) <= REL_TOL * Math.max(1, Math.abs(a), Math.abs(b));
      var ok;
      switch (ch.ops[i]) {
        case '=': ok = eq; break;
        case '<': ok = !eq && d < 0; break;
        case '<=': ok = eq || d < 0; break;
        case '>': ok = !eq && d > 0; break;
        case '>=': ok = eq || d > 0; break;
        case '!=': ok = !eq; break;
        default: ok = false;
      }
      if (!ok) return false;
    }
    return true;
  }

  function chainCrit(ch) {
    if (ch.crit) return ch.crit;
    var crit = [];
    for (var i = 0; i < ch.ops.length; i++) {
      var A = ch.sides[i], B = ch.sides[i + 1];
      var fn = function (v) { return evalAt(A, v) - evalAt(B, v); };
      // a letter in an exponent (1000(1.04)^t): only a constant counts as a polynomial (see rootsOf)
      var nonPoly = varInExponent(A.node) || varInExponent(B.node);
      // abs, a square root or the letter under a bar: a fit must hold far out too, and the scan goes out to |x| <= 1e6
      var kink = hasKink(A.node) || hasKink(B.node);
      var poly = fitPoly(fn, nonPoly ? 0 : 6), p2 = null;
      if (poly && kink && !fitsFar(poly, fn)) poly = null;
      ch.polys[i] = poly;
      // A polynomial apart from its excluded values ((x² − 4)/(x − 2) − 4 is x − 2 for x ≠ 2): its exact roots,
      // instead of a scan that finds a "root" at every point when the sides are equal. ch.polys stays null.
      if (!poly && chainHoles(ch).length && !nonPoly) p2 = fitPoly(fn, 6, ch.holes);
      crit = crit.concat(poly ? polyRealRoots(poly) : (p2 ? polyRealRoots(p2) : numericRoots(fn, nonPoly || kink, kink && !nonPoly)));
      // a fine scan within 1 of each place an abs or a square root turns, past the narrow scan (|x| > 59)
      if (!poly && !p2 && kink && !nonPoly && A.vars.concat(B.vars).length) {
        kinkPoints([A.node, B.node], A.vars.concat(B.vars)[0]).forEach(function (k) {
          if (Math.abs(k) > 59 && Math.abs(k) < 1e6) scanRoots(fn, k - 1, k + 1, 100, crit);
        });
      }
    }
    ch.crit = uniqSorted(crit);
    return ch.crit;
  }

  function stmtTruth(S, v) {
    if (S.special) return S.constTruth;
    if (S.conn === 'and') return S.parts.every(function (c) { return chainTruth(c, v); });
    return S.parts.some(function (c) { return chainTruth(c, v); });
  }

  // Where the truth of S can change: the roots of each side minus the next, and the excluded values.
  function stmtCrit(S) {
    if (S.special) return [];
    var all = [];
    S.parts.forEach(function (c) { all = all.concat(chainCrit(c), chainHoles(c)); });
    return uniqSorted(all);
  }

  function isEquationOnly(S) {
    return !S.special && S.parts.every(function (c) { return c.ops.every(function (o) { return o === '='; }); });
  }

  function testPoints(crit) {
    var pts = [0, 1, -1, 2.5, -2.5, 7.25, -7.25, 13.5, -13.5, 101.5, -101.5];
    if (crit.length) {
      pts.push(crit[0] - 1.37, crit[crit.length - 1] + 1.37);
      for (var i = 0; i < crit.length; i++) {
        pts.push(crit[i]);
        if (i + 1 < crit.length) pts.push((crit[i] + crit[i + 1]) / 2);
      }
    }
    return pts;
  }

  // Do A and B have the same solutions? skip (optional): numbers left out of the comparison, the
  // problem's excluded values, so a step that cancels or clears a denominator still counts.
  function sameSet(A, B, skip) {
    var crit = uniqSorted(stmtCrit(A).concat(stmtCrit(B)));
    var pts = testPoints(crit);
    for (var i = 0; i < pts.length; i++) {
      if (skip && skip.length && nearAny(pts[i], skip)) continue;
      if (stmtTruth(A, pts[i]) !== stmtTruth(B, pts[i])) return false;
    }
    return true;
  }

  // Solution set as points and intervals, plus readable text.
  function describeSet(S, v) {
    v = v || 'x';
    var crit = stmtCrit(S);
    var elems = [];
    if (!crit.length) {
      var t = stmtTruth(S, 0.5);
      return { all: t, none: !t, points: [], intervals: [], text: t ? 'all real numbers' : 'no solution', values: [] };
    }
    elems.push({ open: true, lo: -Infinity, hi: crit[0], t: stmtTruth(S, crit[0] - 1) });
    for (var i = 0; i < crit.length; i++) {
      elems.push({ open: false, at: crit[i], t: stmtTruth(S, crit[i]) });
      var hi = i + 1 < crit.length ? crit[i + 1] : Infinity;
      var mid = i + 1 < crit.length ? (crit[i] + crit[i + 1]) / 2 : crit[i] + 1;
      elems.push({ open: true, lo: crit[i], hi: hi, t: stmtTruth(S, mid) });
    }
    var pieces = [], cur = null;
    elems.forEach(function (e) {
      if (e.t) {
        if (!cur) cur = { lo: e.open ? e.lo : e.at, loIncl: !e.open, onlyPoint: !e.open };
        cur.hi = e.open ? e.hi : e.at;
        cur.hiIncl = !e.open;
        if (e.open) cur.onlyPoint = false;
      } else if (cur) { pieces.push(cur); cur = null; }
    });
    if (cur) pieces.push(cur);
    var points = [], intervals = [], texts = [], values = [];
    pieces.forEach(function (p) {
      if (p.onlyPoint) {
        points.push(p.lo); values.push(p.lo);
        texts.push(v + ' = ' + fmtNum(p.lo));
      } else if (p.lo === -Infinity && p.hi === Infinity) {
        intervals.push(p); texts.push('all real numbers');
      } else if (p.lo === -Infinity) {
        intervals.push(p); values.push(p.hi);
        texts.push(v + (p.hiIncl ? ' ≤ ' : ' < ') + fmtNum(p.hi));
      } else if (p.hi === Infinity) {
        intervals.push(p); values.push(p.lo);
        texts.push(v + (p.loIncl ? ' ≥ ' : ' > ') + fmtNum(p.lo));
      } else {
        intervals.push(p); values.push(p.lo, p.hi);
        texts.push(fmtNum(p.lo) + (p.loIncl ? ' ≤ ' : ' < ') + v + (p.hiIncl ? ' ≤ ' : ' < ') + fmtNum(p.hi));
      }
    });
    var all = pieces.length === 1 && pieces[0].lo === -Infinity && pieces[0].hi === Infinity;
    // every number except a few excluded values (x < 2 or x > 2 for (x² − 4)/(x − 2) = x + 2): the list
    var allBut = null;
    if (pieces.length > 1 && pieces[0].lo === -Infinity && pieces[pieces.length - 1].hi === Infinity) {
      var sh = stmtHoles(S);
      allBut = [];
      for (var g = 0; g + 1 < pieces.length && allBut; g++) {
        var p0 = pieces[g], p1 = pieces[g + 1];
        if (p0.hi === p1.lo && !p0.hiIncl && !p1.loIncl && !p0.onlyPoint && !p1.onlyPoint && nearAny(p0.hi, sh)) allBut.push(p0.hi);
        else allBut = null;
      }
    }
    return {
      all: all, allBut: allBut, none: !pieces.length, points: points, intervals: intervals, values: values,
      text: pieces.length ? texts.join(' or ') : 'no solution'
    };
  }

  // ------------------------------------------------------------- expressions

  var EXPR_POINTS = [-3.7, -1.3, -0.4, 0.6, 1.9, 2.8, 5.3, 8.1, -9.6, 12.7];

  function sameExpr(e1, e2) {
    var valid = 0;
    for (var i = 0; i < EXPR_POINTS.length; i++) {
      var a = evalAt(e1, EXPR_POINTS[i]), b = evalAt(e2, EXPR_POINTS[i]);
      if (!isFinite(a) && !isFinite(b)) continue;
      if (!isFinite(a) || !isFinite(b)) return false;
      if (Math.abs(a - b) > 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))) return false;
      valid++;
    }
    return valid >= 5;
  }

  // null when ex is not a polynomial; with a letter in an exponent ((1.03)^t) only a constant counts.
  function exprPoly(ex) { return fitPoly(function (v) { return evalAt(ex, v); }, varInExponent(ex.node) ? 0 : 6); }

  // ------------------------------------------------------ shape of finished work

  function strip(n) { while (n && n.isParenthesisNode) n = n.content; return n; }
  function intOf(n) {
    n = strip(n);
    if (n.isConstantNode && Number.isInteger(n.value)) return n.value;
    if (n.isOperatorNode && (n.fn === 'unaryMinus' || n.fn === 'unaryPlus')) { var k = intOf(n.args[0]); return k == null ? null : (n.fn === 'unaryMinus' ? -k : k); }
    return null;
  }
  function isSum(n) { n = strip(n); return n.isOperatorNode && (n.fn === 'add' || n.fn === 'subtract'); }

  function isSimpleNumber(n) {
    n = strip(n);
    if (n.isConstantNode) return true;
    if (n.isOperatorNode && (n.fn === 'unaryMinus' || n.fn === 'unaryPlus')) return isSimpleNumber(n.args[0]);
    if (n.isOperatorNode && n.fn === 'divide') {
      var a = intOf(n.args[0]), b = intOf(n.args[1]);
      if (a != null && b != null) return b !== 0 && Math.abs(b) !== 1 && gcd(a, b) === 1;
    }
    var hasSqrt = false;
    n.traverse(function (k) { if (k.isFunctionNode && k.fn.name === 'sqrt') hasSqrt = true; });
    return hasSqrt && isSimplifiedRadical(n);
  }

  // strict (K04): the letter to the power 0 or 1 (2x^0, 3x^1) is not written as simply as it can be
  function monoDeg(n, v, strict) {
    if (n.isParenthesisNode) return monoDeg(n.content, v, strict);
    if (n.isConstantNode) return { deg: 0, consts: 1 };
    if (n.isSymbolNode) return n.name === v ? { deg: 1, consts: 0 } : (CONSTANTS[n.name] ? { deg: 0, consts: 1 } : null);
    if (n.isOperatorNode) {
      if (n.fn === 'unaryMinus' || n.fn === 'unaryPlus') return monoDeg(n.args[0], v, strict);
      if (n.fn === 'pow') {
        var base = strip(n.args[0]), e = intOf(n.args[1]);
        if (e == null || e < 0) return null;
        if (base.isSymbolNode && base.name === v) return strict && (e === 0 || e === 1) ? null : { deg: e, consts: 0 };
        return null;
      }
      if (n.fn === 'multiply') {
        var a = monoDeg(n.args[0], v, strict), b = monoDeg(n.args[1], v, strict);
        if (!a || !b) return null;
        if (a.consts + b.consts > 1) return null;
        if (a.deg > 0 && b.deg > 0) return null;
        return { deg: a.deg + b.deg, consts: a.consts + b.consts };
      }
      if (n.fn === 'divide') {
        var num = monoDeg(n.args[0], v, strict), den = monoDeg(n.args[1], v, strict);
        if (!num || !den || den.deg > 0) return null;
        return { deg: num.deg, consts: 1 };
      }
    }
    return null;
  }

  function flattenTerms(n, out) {
    if (n.isOperatorNode && (n.fn === 'add' || n.fn === 'subtract') && n.args.length === 2) {
      flattenTerms(n.args[0], out); flattenTerms(n.args[1], out);
    } else out.push(n);
    return out;
  }

  // The letter raised to the power 0 or 1 somewhere in the line (x^0, x^1, x^00): a power that can be written more simply.
  function trivialPower(node, v) {
    var hit = false;
    node.traverse(function (n) {
      if (hit || !n.isOperatorNode || n.fn !== 'pow' || n.args.length !== 2) return;
      var b = strip(n.args[0]), e = intOf(n.args[1]);
      if (b && b.isSymbolNode && b.name === v && (e === 0 || e === 1)) hit = true;
    });
    return hit;
  }

  function isSimplified(node, v, strict) {
    var terms = flattenTerms(strip(node), []), seen = {};
    for (var i = 0; i < terms.length; i++) {
      var m = monoDeg(terms[i], v, strict);
      if (!m || seen[m.deg]) return false;
      seen[m.deg] = true;
    }
    return true;
  }

  function isFactored(node) {
    var n = strip(node);
    while (n.isOperatorNode && (n.fn === 'unaryMinus' || n.fn === 'unaryPlus')) n = strip(n.args[0]);
    if (n.isOperatorNode && n.fn === 'multiply') return true;
    if (n.isOperatorNode && n.fn === 'pow') return isSum(n.args[0]);
    return false;
  }

  // ---------------------------------------------------- prime (can't be factored)
  // Prime over the integers, the Algebra I meaning: no common factor but 1, and no product of factors of
  // lower degree with whole-number coefficients. x² + 49 and x² − 2 are prime; 2x² + 4 = 2(x² + 2) is not.
  // −1 is not counted as a common factor, so −x² − 4 is prime. Over the reals x² − 2 = (x + √2)(x − √2),
  // and that factoring is still accepted; only the word "prime" uses this rule.

  function divisors(n) {
    n = Math.abs(n);
    var d = [];
    for (var i = 1; i * i <= n; i++) if (n % i === 0) { d.push(i); if (i * i !== n) d.push(n / i); }
    return d;
  }
  // Does q·x − p divide the polynomial c (lowest power first) with whole-number coefficients?
  // For a real factor the running values stay far below 1e15; past that they can't be exact any more.
  function dividesBy(c, p, q) {
    var carry = 0;
    for (var k = c.length - 1; k >= 1; k--) {
      var num = c[k] + carry;
      if (num % q !== 0) return false;
      carry = p * (num / q);
      if (Math.abs(carry) > 1e15) return false;
    }
    return c[0] + carry === 0;
  }
  // A rational root p/q (p divides the constant, q the leading coefficient), checked exactly.
  function hasRationalRoot(c) {
    if (c[0] === 0) return true;
    var ps = divisors(c[0]), qs = divisors(c[c.length - 1]);
    for (var i = 0; i < ps.length; i++) {
      for (var j = 0; j < qs.length; j++) {
        if (gcd(ps[i], qs[j]) !== 1) continue;
        if (dividesBy(c, ps[i], qs[j]) || dividesBy(c, -ps[i], qs[j])) return true;
      }
    }
    return false;
  }
  // true, false, or null when the engine can't tell: not a polynomial, a constant, a coefficient that isn't
  // a whole number (or is above a million), or degree 4 and up with no rational root.
  function isPrimeZ(c) {
    if (!c || c.length < 2) return null;
    for (var i = 0; i < c.length; i++) if (!Number.isInteger(c[i]) || Math.abs(c[i]) > 1e6) return null;
    var deg = c.length - 1, g = 0;
    for (var k = 0; k <= deg; k++) g = gcd(g, c[k]);
    if (g > 1) return false;
    if (deg === 1) return true;
    if (hasRationalRoot(c)) return false;
    // degree 2 or 3 with no rational root has no factor of degree 1, so no factor at all
    if (deg <= 3) return true;
    // a polynomial in x² (x⁴ + 5x² + 6) that factors as one in y = x² (y² + 5y + 6)
    var even = [];
    for (var e = 0; e <= deg; e++) {
      if (e % 2) { if (c[e] !== 0) { even = null; break; } } else even.push(c[e]);
    }
    if (even && even.length >= 3 && hasRationalRoot(even)) return false;
    return null;
  }

  // "prime" and the ways to say it, as the answer to a Factor problem (read only there), with the expression
  // or a subject in front or not: "prime", "x² + 36 can't be factored", "it is prime", "es primo",
  // "no se puede factorizar". Accents are optional. A front ending in "not" / "isn't" / "no" makes it
  // something else ("not prime", "it isn't prime", "no es primo"), and "none" is an equation word.
  var PRIME_WORDS = [
    'prime(?: polynomial)?', '(?:polinomio )?primo',
    "(?:does not|doesn'?t) factor", "(?:can'?t|cannot|can not) (?:be )?factor(?:ed)?", 'not factorable',
    'no se (?:puede )?factorizar?', 'no es factorizable'
  ];
  var PRIME_RE = new RegExp("^(.*?)\\s*(?:\\b(?:is|es)\\s+|'s\\s+)?(?:(?:a|un)\\s+)?(?:" + PRIME_WORDS.join('|') + ')\\s*!*$');
  var PRIME_SUBJECT = new RegExp('^(?:' + [
    "it(?:'?s)?", 'this', 'that', '(?:the|this) (?:polynomial|expression|trinomial|binomial|answer|one)',
    '(?:el|este) (?:polinomio|trinomio|binomio)', '(?:la|esta) (?:expresion|respuesta)'
  ].join('|') + ')$');
  // Returns null (not a claim), an error (the expression in front can't be read), or
  // { kind: 'prime', of: the expression in front or null, vars, normalized }.
  function primeClaim(raw) {
    var s = normalize(raw), w = stripAccents(s.replace(/[‘’`´]/g, "'"));
    var m = PRIME_RE.exec(w);
    if (!m) return null;
    var pre = m[1].trim();
    if (/(?:^|\s)(?:not|isn'?t|no)$/.test(pre)) return null;
    var claim = { kind: 'prime', of: null, vars: [], normalized: s };
    if (!pre || PRIME_SUBJECT.test(pre)) return claim;
    var ex = parseExpr(pre);
    if (ex.error) return ex;
    if (!ex.vars.length) return null;   // "7 is prime" is about a number, not the polynomial
    claim.of = ex; claim.vars = ex.vars;
    return claim;
  }
  // The factors of a product that are sums with a letter, like x² + 4 in 2x(x² + 4); (x + 2)² counts once.
  function sumFactors(node, out) {
    var n = strip(node);
    if (n.isOperatorNode && (n.fn === 'unaryMinus' || n.fn === 'unaryPlus')) return sumFactors(n.args[0], out);
    if (n.isOperatorNode && n.fn === 'multiply') { n.args.forEach(function (a) { sumFactors(a, out); }); return out; }
    if (n.isOperatorNode && n.fn === 'pow' && isSum(n.args[0])) return sumFactors(n.args[0], out);
    if (isSum(n) && hasLetter(n)) out.push(n);
    return out;
  }
  function nodeExpr(n, v) { return { kind: 'expr', node: n, compiled: n.compile(), vars: [v], text: n.toString() }; }

  function isolated(S, v) {
    return S.parts.every(function (ch) {
      var s = ch.sides.map(function (ex) { return strip(ex.node); });
      var isVar = function (n) { return n.isSymbolNode && n.name === v; };
      var noVar = function (ex) { return ex.vars.length === 0; };
      if (ch.ops.length === 1) {
        return (isVar(s[0]) && noVar(ch.sides[1])) || (isVar(s[1]) && noVar(ch.sides[0]));
      }
      if (ch.ops.length === 2 && isVar(s[1]) && noVar(ch.sides[0]) && noVar(ch.sides[2])) return true;
      return !!eqChainEnd(ch, v);
    });
  }

  // An answer written as a chain of '=' (x = 18/3 = 6, or 6 = 18/3 = x): the letter alone at one end, every
  // other side with no letter. Returns the far end (the side the answer is read from), else null.
  function eqChainEnd(ch, v) {
    if (ch.ops.length < 2 || !ch.ops.every(function (op) { return op === '='; })) return null;
    var n = ch.sides.length, isVar = function (ex) { var t = strip(ex.node); return t.isSymbolNode && t.name === v; };
    var rest = function (skip) { return ch.sides.every(function (ex, i) { return i === skip || ex.vars.length === 0; }); };
    if (isVar(ch.sides[0]) && rest(0)) return ch.sides[n - 1];
    if (isVar(ch.sides[n - 1]) && rest(n - 1)) return ch.sides[0];
    return null;
  }

  function constSidesSimple(S, v) {
    return S.parts.every(function (ch) {
      var end = v ? eqChainEnd(ch, v) : null;
      if (end) return isSimpleNumber(end.node);
      return ch.sides.every(function (ex) { return ex.vars.length > 0 || isSimpleNumber(ex.node); });
    });
  }


  // ------------------------------------------------- simplified radical form
  // A number like 2 + 3√5, (−3 ± √29)/2 (one side of it) or 2√2/3 is in simplest radical form when
  // every radicand is a whole number > 1 with no perfect-square factor, like terms are combined,
  // and a fraction can't be reduced. √20, √9, (4 + 4√2)/2 and 3/√2 are not.

  function squarefree(k) {
    if (!Number.isInteger(k) || k < 2) return false;
    for (var f = 2; f * f <= k; f++) if (k % (f * f) === 0) return false;
    return true;
  }

  function radicalTerm(n) {
    n = strip(n);
    if (n.isOperatorNode && (n.fn === 'unaryMinus' || n.fn === 'unaryPlus')) {
      var t = radicalTerm(n.args[0]);
      if (t && n.fn === 'unaryMinus') t.coef = -t.coef;
      return t;
    }
    if (n.isConstantNode) return Number.isInteger(n.value) ? { coef: n.value, rad: 1, den: 1 } : null;
    if (n.isFunctionNode && n.fn.name === 'sqrt') {
      var k = intOf(n.args[0]);
      return k != null && k >= 0 ? { coef: 1, rad: k, den: 1 } : null;
    }
    if (n.isOperatorNode && n.fn === 'multiply' && n.args.length === 2) {
      var A = radicalTerm(n.args[0]), B = radicalTerm(n.args[1]);
      if (!A || !B || A.den !== 1 || B.den !== 1) return null;
      if (A.rad === 1 && B.rad !== 1) return { coef: A.coef * B.coef, rad: B.rad, den: 1 };
      if (B.rad === 1 && A.rad !== 1) return { coef: A.coef * B.coef, rad: A.rad, den: 1, coefAfter: true };
      return null;
    }
    if (n.isOperatorNode && n.fn === 'divide') {
      var T = radicalTerm(n.args[0]), d = intOf(n.args[1]);
      if (!T || T.den !== 1 || d == null || d === 0) return null;
      T.den = d;
      return T;
    }
    return null;
  }

  function isSimplifiedRadical(node) {
    var n = strip(node), den = 1, terms;
    while (n.isOperatorNode && n.fn === 'unaryPlus') n = strip(n.args[0]);
    if (n.isOperatorNode && n.fn === 'divide' && isSum(n.args[0])) {
      den = intOf(n.args[1]);
      if (den == null || den < 2) return false;
      n = strip(n.args[0]);
    }
    terms = signedTerms(n).map(function (t) {
      var r = radicalTerm(t.node);
      if (r) r.coef *= t.sign;
      return r;
    });
    if (terms.some(function (t) { return !t || t.coefAfter || t.coef === 0; })) return false;
    var seen = {}, anyRad = false;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (t.rad === 0) return false;
      if (t.rad !== 1) { if (!squarefree(t.rad)) return false; anyRad = true; }
      if (seen[t.rad]) return false;
      seen[t.rad] = true;
      if (t.den !== 1 && (den !== 1 || t.den < 2 || gcd(t.coef, t.den) !== 1)) return false;
    }
    if (den !== 1) {
      var g = den;
      terms.forEach(function (t) { g = gcd(g, t.coef); });
      if (g !== 1) return false;
    }
    return anyRad;
  }

  // Exact roots (p ± q√m)/d of a quadratic with irrational roots, or null.
  function exactQuadRoots(pl, v) {
    if (!pl || pl.length !== 3) return null;
    var dens = 1;
    for (var i = 0; i < 3; i++) {
      var f = fmtNum(pl[i]);
      if (/[.∞]/.test(f)) return null;
      if (f.indexOf('/') >= 0) { var dd = Number(f.split('/')[1]); dens = dens * dd / gcd(dens, dd); }
    }
    var c = Math.round(pl[0] * dens), b = Math.round(pl[1] * dens), a = Math.round(pl[2] * dens);
    if (a < 0) { a = -a; b = -b; c = -c; }
    var D = b * b - 4 * a * c;
    if (D <= 0 || Math.round(Math.sqrt(D)) * Math.round(Math.sqrt(D)) === D) return null;
    var k = 1, m = D;
    for (var f2 = 2; f2 * f2 <= m; f2++) while (m % (f2 * f2) === 0) { m /= f2 * f2; k *= f2; }
    var g = gcd(gcd(Math.abs(b), k), 2 * a);
    var p = -b / g, q = k / g, d = 2 * a / g;
    var rad = (q === 1 ? '' : q) + 'sqrt(' + m + ')';
    var num = (p !== 0 ? p + ' ± ' : '±') + rad;
    var text = v + ' = ' + (d === 1 ? num : (p !== 0 ? '(' + num + ')/' + d : num + '/' + d));
    return { p: p, q: q, m: m, d: d, text: text };
  }

  // Compact spellings of the exact roots, for the answer-leak guard.
  function exactRootForms(X) {
    var rad = (X.q === 1 ? '' : X.q) + 'sqrt(' + X.m + ')', out = [];
    ['±', '+', '-'].forEach(function (sg) {
      var num = (X.p !== 0 ? X.p + sg : (sg === '±' ? '±' : (sg === '-' ? '-' : ''))) + rad;
      if (X.d === 1) out.push(num);
      else {
        out.push('(' + num + ')/' + X.d);
        if (X.p === 0) out.push(num + '/' + X.d);
        else out.push(fmtNum(X.p / X.d) + sg + rad + '/' + X.d);
      }
    });
    return out.filter(function (f) { return f.length >= 6; });
  }

  // Mistakes when solving a quadratic with the formula or by completing the square.
  function sameRoots(A, B) {
    var a = uniqSorted(A), b = uniqSorted(B);
    return a.length === b.length && a.every(function (x, i) { return near(x, b[i], 1e-7); });
  }

  function squareEqualsNumber(S) {
    if (!S || S.kind !== 'statement' || S.special || S.parts.length !== 1 || S.parts[0].ops.length !== 1) return false;
    var sd = S.parts[0].sides;
    for (var i = 0; i < 2; i++) {
      var n = strip(sd[i].node);
      if (sd[1 - i].vars.length === 0 && n.isOperatorNode && n.fn === 'pow' && intOf(n.args[1]) === 2) return true;
    }
    return false;
  }

  function quadraticRules(P, prev, W) {
    var tags = [];
    var add = function (t) { if (tags.indexOf(t) < 0) tags.push(t); };
    if (P.kind !== 'statement' || !W || W.kind !== 'statement' || W.special || !isEquationOnly(W) || P.stmt.parts.length !== 1) return tags;
    var pc = P.stmt.parts[0].polys[0];
    if (!pc || pc.length !== 3) return tags;
    var ws = describeSet(W, P.variable);
    if (ws.intervals.length) return tags;
    var S = ws.points, R = P.set.points;
    // formula mistakes only on formula-looking work: a square root on the line, or a ± line right after
    // a line with a square root or a (… ± …)/d fraction
    var wn = W.normalized || '', pn = (prev && prev.normalized) || '';
    var formulaLine = /sqrt/.test(wn) || (/±/.test(wn) && (/sqrt/.test(pn) || (/±/.test(pn) && /\//.test(pn))));
    if (formulaLine) [1, -1].forEach(function (k) {
      var a = k * pc[2], b = k * pc[1], c = k * pc[0], D = b * b - 4 * a * c;
      var pair = function (top, s, den) { return [(top + s) / den, (top - s) / den]; };
      var Dn = -b * b - 4 * a * c;   // wrote −b² instead of (−b)² = b²
      if (Dn >= 0 && S.length && sameRoots(pair(-b, Math.sqrt(Dn), 2 * a), S)) add('negative-square');
      var Ds = b * b + 4 * a * c;    // sign slip on 4ac
      if (Ds >= 0 && !near(Ds, D) && S.length && sameRoots(pair(-b, Math.sqrt(Ds), 2 * a), S)) add('discriminant-sign');
      if (D >= 0 && S.length) {
        var sq = Math.sqrt(D);
        if (!near(2 * a, 1)) {         // divided only part of the top by 2a
          if (sameRoots([-b + sq / (2 * a), -b - sq / (2 * a)], S)) add('formula-partial-division');
          if (sameRoots([-b / (2 * a) + sq, -b / (2 * a) - sq], S)) add('formula-partial-division');
        }
        if (!near(b, 0) && sameRoots(pair(b, sq, 2 * a), S)) add('neg-b-dropped');   // used b instead of −b
        if (!near(2 * a, 1) && !near(a, 1) && sameRoots(pair(-b, sq, 2), S)) add('formula-denominator');   // over 2, not 2a
      }
    });
    // kept only one of the two roots after taking a square root
    if (R.length === 2 && S.length === 1 && R.some(function (r) { return near(r, S[0], 1e-7); }) &&
        (/sqrt/.test(W.normalized || '') || squareEqualsNumber(prev))) add('forgot-plus-minus');
    // completing the square: (b/2)² added to one side only
    if (prev && prev.kind === 'statement' && !prev.special && prev.parts.length === 1 && prev.parts[0].ops.length === 1 &&
        W.parts.length === 1 && W.parts[0].ops.length === 1) {
      chainCrit(prev.parts[0]); chainCrit(W.parts[0]);
      var pp = prev.parts[0].polys[0], wp = W.parts[0].polys[0];
      if (pp && wp && pp.length === 3 && wp.length === 3 && near(pp[2], wp[2]) && near(pp[1], wp[1]) && !near(pp[1], 0)) {
        var half = pp[1] / (2 * pp[2]), need = pp[2] * half * half;
        if (near(Math.abs(wp[0] - pp[0]), need, 1e-9)) add('complete-square-unbalanced');
      }
    }
    return tags;
  }

  // ------------------------------------------------- square roots of negative numbers
  // A quadratic with no real roots (x² + 4 = 0, 2x² − 3x + 5 = 0) leads to lines like x = ±√(−4) or
  // x = (3 ± √(9 − 40))/4. Such a line has no real solutions, the same as the problem, so comparing real
  // solutions can't tell x = ±√(−4) from x = ±√(−5), or a true √(9 − 40) = √(−31) from a false one. These lines
  // are checked at the problem's two complex roots instead. Only quadratic equations with a negative
  // discriminant get this check; other problems with no solution (abs(x) = −2, x⁴ + 4 = 0) don't.

  // The square roots in a node with a negative number under them (no letters): √(−4), √(9 − 40).
  function negRadicands(node) {
    var out = [];
    node.traverse(function (k) {
      if (!k.isFunctionNode || k.fn.name !== 'sqrt' || k.args.length !== 1 || hasLetter(k.args[0])) return;
      var val;
      try { val = k.args[0].compile().evaluate({}); } catch (e) { return; }
      if (typeof val === 'number' && val < -1e-12) out.push(k);
    });
    return out;
  }
  function hasNegRoot(S) {
    if (!S || S.kind !== 'statement' || S.special) return false;
    return sidesOf(S).some(function (ex) { return negRadicands(ex.node).length > 0; });
  }

  // The two complex roots of the problem when it is a quadratic equation with a negative discriminant;
  // null for every other problem.
  function complexRoots(P) {
    if (!P || P.kind !== 'statement' || !P.set || !P.set.none || P.stmt.parts.length !== 1 || P.stmt.parts[0].ops.length !== 1 || !isEquationOnly(P.stmt)) return null;
    var pc = P.stmt.parts[0].polys[0];
    if (!pc || pc.length !== 3) return null;
    var a = pc[2], b = pc[1], c = pc[0], D = b * b - 4 * a * c;
    if (!(D < 0)) return null;
    return [math.complex(-b / (2 * a), Math.sqrt(-D) / (2 * a)), math.complex(-b / (2 * a), -Math.sqrt(-D) / (2 * a))];
  }

  // A line the complex check decides: a square root of a negative number in a quadratic with no real roots.
  function complexLine(P, L) { return hasNegRoot(L) && !!complexRoots(P); }

  // Do all the = links of chain ch hold when the letter is the complex number z?
  function chainAtComplex(ch, z) {
    var vals = [];
    for (var i = 0; i < ch.sides.length; i++) {
      var scope = {};
      ch.sides[i].vars.forEach(function (n) { scope[n] = z; });
      try { vals.push(math.complex(ch.sides[i].compiled.evaluate(scope))); } catch (e) { return false; }
    }
    for (var k = 0; k < ch.ops.length; k++) {
      if (ch.ops[k] !== '=') return false;
      var d = math.abs(math.subtract(vals[k], vals[k + 1]));
      if (!(d <= REL_TOL * Math.max(1, math.abs(vals[k]), math.abs(vals[k + 1])))) return false;
    }
    return true;
  }

  // For a complexLine: does each part of L hold at one of the problem's complex roots? x = ±√(−4) holds at
  // 2i and −2i for x² + 4 = 0, and so does x = √(−4) alone (one root is enough); x = ±√(−5) doesn't, and
  // neither does √(9 − 40) = √(−30). An inequality (x < √(−4)) can't hold for a complex number.
  function complexAgrees(P, L) {
    var roots = complexRoots(P);
    if (!roots || !isEquationOnly(L)) return false;
    return L.parts.every(function (ch) { return roots.some(function (z) { return chainAtComplex(ch, z); }); });
  }

  // Formula slips found with complex values, for a line like x = (−3 ± √(−31))/4 that complexAgrees refused:
  // b used instead of −b (neg-b-dropped), −b² written for b² (negative-square: (3 ± √(−9 − 40))/4 for
  // 2x² − 3x + 5 = 0), and only part of the top divided by 2a (formula-partial-division).
  function complexRules(P, W) {
    var roots = complexRoots(P), vals = [];
    if (!roots || !isEquationOnly(W)) return [];
    for (var i = 0; i < W.parts.length; i++) {
      var ch = W.parts[i], sd = ch.sides;
      if (ch.ops.length !== 1) return [];
      var k = strip(sd[0].node).isSymbolNode && sd[1].vars.length === 0 ? 1 : (strip(sd[1].node).isSymbolNode && sd[0].vars.length === 0 ? 0 : -1);
      if (k < 0) return [];
      try { vals.push(math.complex(sd[k].compiled.evaluate({}))); } catch (e) { return []; }
    }
    var pc = P.stmt.parts[0].polys[0], a = pc[2], b = pc[1], c = pc[0];
    var root = function (D) { return D >= 0 ? math.complex(Math.sqrt(D), 0) : math.complex(0, Math.sqrt(-D)); };
    var sq = root(b * b - 4 * a * c);
    var close = function (u, w) { return math.abs(math.subtract(u, w)) <= 1e-9 * Math.max(1, math.abs(u)); };
    var same = function (cand) {
      return vals.every(function (u) { return cand.some(function (w) { return close(u, w); }); }) &&
        cand.every(function (w) { return vals.some(function (u) { return close(u, w); }); });
    };
    var plusMinus = function (top, d) { return [math.add(top, d), math.subtract(top, d)]; };
    var tags = [];
    var over2a = function (z) { return math.divide(z, 2 * a); };
    if (!near(b, 0) && same(plusMinus(b, sq).map(over2a))) tags.push('neg-b-dropped');
    if (!near(b, 0) && same(plusMinus(-b, root(-b * b - 4 * a * c)).map(over2a))) tags.push('negative-square');
    if (!near(2 * a, 1) && (same(plusMinus(-b, math.divide(sq, 2 * a))) || same(plusMinus(-b / (2 * a), sq)))) tags.push('formula-partial-division');
    return tags;
  }

  // The text of a line with every negative number under a square root made positive: √(−4) becomes
  // √(−(−4)), which is √4.
  function flipNegRadicands(text) {
    var out = text, at = out.lastIndexOf('sqrt(');
    while (at >= 0) {
      var depth = 0, end = -1;
      for (var i = at + 4; i < out.length; i++) {
        if (out[i] === '(') depth++;
        else if (out[i] === ')') { depth--; if (depth === 0) { end = i; break; } }
      }
      if (end > 0) {
        var arg = out.slice(at + 5, end), ex = parseExpr(arg);
        if (!ex.error && !ex.vars.length && evalAt(ex, 0) < -1e-12) out = out.slice(0, at) + 'sqrt(-(' + arg + '))' + out.slice(end + 1);
      }
      at = at > 0 ? out.lastIndexOf('sqrt(', at - 1) : -1;
    }
    return out;
  }

  // The line before with its negative number side made positive: x^2 = −4 becomes x^2 = 4, and
  // (x + 1)^2 = −4 becomes (x + 1)^2 = 4. Null unless the line is one equation whose other side has the letter.
  function flipNegSide(text) {
    if (/[<>≤≥≠!]/.test(text)) return null;
    var t = text.split('=');
    if (t.length !== 2) return null;
    for (var i = 0; i < 2; i++) {
      var c = parseExpr(t[i]), o = parseExpr(t[1 - i]);
      if (!c.error && !o.error && !c.vars.length && o.vars.length && evalAt(c, 0) < -1e-12) return parseLine(t[1 - i] + ' = -(' + t[i] + ')');
    }
    return null;
  }

  // The negative under a square root was dropped: x = ±√(−4) became x = ±2 (or x = ±√4), or x^2 = −4
  // became x = ±2 straight away (only in a quadratic equation with no real solution).
  function negRootRules(P, prev, W) {
    if (P.kind !== 'statement' || !prev || !W || W.kind !== 'statement' || W.special || !prev.normalized) return [];
    var F = hasNegRoot(prev) ? parseLine(flipNegRadicands(prev.normalized)) : complexRoots(P) ? flipNegSide(prev.normalized) : null;
    return F && F.kind === 'statement' && !F.special && sameSet(F, W) ? ['dropped-negative'] : [];
  }


  // ------------------------------------------------------------- student-facing messages
  // Every message the engine returns has a key and params, so the page can show it in another
  // language (src/strings.js). The English text here is the default.
  var MESSAGES = {
    'problem-empty': 'Type a problem first.',
    'problem-unreadable': 'I can’t read this problem.',
    'problem-special': 'Type an equation, inequality, or expression to work on.',
    'problem-no-variable': 'The problem needs a variable, like x.',
    'problem-many-variables': 'This prototype checks problems with one variable, like x, or a system of two equations in x and y.',
    'problem-solve-expr': 'To solve, the problem needs an = sign or an inequality sign.',
    'problem-system': 'Write a system as two equations with one = each, like y = 2x + 1 and x + y = 7.',
    'problem-system-nonlinear': 'This prototype checks systems of two straight-line equations, like y = 2x + 1 and x + y = 7.',
    'err-symbol-power': 'Did you mean {s}? Use ^ for powers.',
    'err-symbol': 'Use ^ for powers (x^2) and put a * between two letters.',
    'err-word': 'Leave out words and units like cm or weeks, and keep just the math.',
    'err-system-ineq': 'In a system, write each line as an equation with =.',
    'err-system-nonlinear': 'In a system, each line should be a straight-line equation, like 2x + y = 7.',
    'err-variable': 'Use the same letter as the problem ({v}).',
    'err-numeric': 'Write just the numbers for this step.',
    'err-many-vars': 'This line has more than one letter. Use only {v}.',
    'err-label-expr': 'Write just the expression, with nothing in front of it.',
    'err-one-line': 'Put {s} on its own line.',
    'err-one-line-each': 'Put each step on its own line.',
    'err-join': 'Join the two parts with “and” or “or”.',
    'err-word-answer': 'Write the words on their own, with nothing in front of them.',
    'err-times': 'Did you mean {a}*{b}? Use * for times.',
    'err-neq': 'I can’t check ≠ yet.',
    'err-chain': 'This chain mixes directions (like 1 < x > 3). Write it as two lines.',
    'err-mixed': 'This line mixes “and” with “or”. Split it into separate lines.',
    'err-one-side': 'Write this line as a whole equation, with both sides.',
    'err-one-line-all': 'Put each step on its own line.',
    'why-run-on': 'Line {n} puts = between {a} and {b}, but they aren’t equal. Put each step on its own line.',
    'err-pm': 'I couldn’t read the ± in this line.',
    'err-empty-side': 'One side of this line is empty.',
    'err-function': 'I can only check +, −, ×, ÷, powers and square roots.',
    'err-operator': 'I can’t check this kind of line yet.',
    'err-syntax': 'Check for a missing number, sign, or parenthesis.',
    'fin-factor': 'Every step is correct so far. Keep going until it’s written as a product of factors.',
    'fin-factor-more': 'Every step is correct so far. Can one of the factors in parentheses be factored again?',
    'fin-simplify': 'Every step is correct so far. Can you simplify more, like multiplying out parentheses or combining like terms?',
    'fin-power': 'Every step is correct so far. Can you write the power more simply?',
    'fin-number': 'Every step is correct so far. Work it down to one simple number.',
    'fin-swap': 'Every step is correct so far. Now write it with {v} on the left.',
    'fin-isolated-simplify': '{v} is by itself. Now simplify the number on the other side.',
    'fin-isolated-radical': '{v} is by itself. Now simplify the number on the other side: take any perfect square out of the square root, and reduce the fraction if you can.',
    'fin-isolate': 'Every step is correct so far. Keep going until {v} is by itself.',
    'fin-keep-going': 'Every step is correct so far. Keep going.',
    'fin-side-work': 'Your side work is correct. Keep going until a line answers the question.',
    'fin-sqrt-negative': 'Every step is correct so far. What does a negative number inside the square root tell you about the solutions?',
    'need-equation': 'First write an equation that matches the story, using the letter {v}. Then solve it.',
    'need-equations': 'First write equations that match the story, using the letters {a} and {b}. Then solve them.',
    'sys-special-what': 'Every step is correct. What does that last line tell you about the solutions?',
    'sys-found-one': 'You found {got}. Now use it to find {other}.',
    'sys-keep-going': 'Every step is correct so far. Keep going until you know both {a} and {b}.',
    'problem-words': 'I can’t read these words yet. Try a phrase like “5 more than twice a number.”',
    'problem-words-two-ways': 'These words can be read two ways. A comma can show which part goes together.',
    'fin-round': 'Every step is correct so far. Now round the answer to the place the problem asks for.',
    'problem-round-kind': 'This kind of problem has an exact answer here. Try it without the rounding words.',
    // vertex form (Part 3, extension 10)
    'fin-vertex-form': 'Every step is correct so far. Keep going until it is one squared group and one number, like a(x − h)² + k.',
    'fin-vertex-point': 'Every step is correct so far. Now write the vertex as a point, like (x, y).',
    'fin-vertex-extreme': 'You found the vertex. Is it a maximum or a minimum?'
  };

  function fillMessage(template, params) {
    return String(template).replace(/\{(\w+)\}/g, function (m, k) { return params && params[k] != null ? String(params[k]) : m; });
  }
  function msgText(key, params) { return fillMessage(MESSAGES[key], params); }
  // Put a message on an object: o.message (English), o.messageKey, o.messageParams.
  function withMsg(o, key, params) { o.message = msgText(key, params); o.messageKey = key; o.messageParams = params || {}; return o; }

  // ------------------------------------------------------------- the problem

  // English verbs, plus the Spanish ones a student may type (Resuelve, Simplifica, Factoriza, ...).
  // "Combina / Combinar / Reduce / Reducir (los) términos semejantes (en|de)" is Spanish for "Combine like terms":
  // read as simplify.
  // "Evaluate 3x + 2 for x = 4" / "Evalúa ... para x = 4" (small steps, part 1): a number-only problem after the letter
  // is replaced. "Work out" and "Calcula" read as evaluate too.
  var VERB_RE = /^\s*(solve|simplify|expand|factor|factorise|factorize|multiply|combine|write|evaluate|work out|find the value of|resuelve|resolver|simplifica|simplificar|factoriza|factorizar|desarrolla|desarrollar|multiplica|multiplicar|combina|combinar|reduce|reducir|eval[uú]a|evaluar|calcula|calcular|halla el valor de)(?![a-záéíóúñ])/i;
  var SPANISH_VERBS = { resuelve: 'solve', resolver: 'solve', simplifica: 'simplify', simplificar: 'simplify', factoriza: 'factor', factorizar: 'factor',
    desarrolla: 'expand', desarrollar: 'expand', multiplica: 'multiply', multiplicar: 'multiply',
    combina: 'simplify', combinar: 'simplify', reduce: 'simplify', reducir: 'simplify',
    'evalúa': 'evaluate', evalua: 'evaluate', evaluar: 'evaluate', calcula: 'evaluate', calcular: 'evaluate', 'halla el valor de': 'evaluate',
    'work out': 'evaluate', 'find the value of': 'evaluate' };
  // The punctuation after the words ("Solve:", "Solve.", "Solve,") goes; a '.' right before a digit is a decimal point
  // and stays ("Solve .5x + 3 = 7", "Simplify .25x + .5x").
  var VERB_STRIP = /^\s*(?:solve|simplify|expand|factor(?:ise|ize)?|multiply(?: out)?|combine like terms(?: in)?|combine|write(?: in standard form)?|evaluate|work out|find the value of|resuelve|resolver|simplifica|simplificar|factoriza|factorizar|desarrolla|desarrollar|multiplica|multiplicar|combina|combinar|reduce|reducir|eval[uú]a|evaluar|calcula|calcular|halla el valor de)(?![a-záéíóúñ])(?:\s+(?:completely|fully|completamente|(?:los\s+)?t[eé]rminos\s+semejantes(?:\s+(?:en|de)(?![a-záéíóúñ]))?|(?:el\s+)?sistema(?:\s+de\s+ecuaciones(?:\s+lineales)?)?|(?:la\s+)?(?:expresi[oó]n|ecuaci[oó]n|desigualdad)|para\s+[a-z]\b|(?:the\s+)?system(?:\s+of\s+(?:linear\s+)?equations)?|(?:by|using|with)\s+(?:the\s+)?(?:completing\s+the\s+square|quadratic\s+formula|factoring|substitution|elimination|graphing)|completando\s+el\s+cuadrado|(?:usando|con)\s+la\s+f[oó]rmula\s+cuadr[aá]tica|factorizando|por\s+sustituci[oó]n|por\s+eliminaci[oó]n|graficando|the (?:expression|equation|inequality)|for\s+[a-z]\b))*\s*(?:[:,]|\.(?!\d))?\s*/i;

  // the tail of an Evaluate problem: "for x = 4", "when x = -2", "if a = 1/2", "para x = 4", "cuando x = −2", "si x = 3"
  var EVAL_TAIL = /\s*,?\s*(for|when|if|at|where|with|para|cuando|si|con|donde)\s+([a-z])\s*=\s*([^=<>]+?)\s*\.?\s*$/i;

  // "by completing the square", "using the quadratic formula", ... name a method; the checker accepts any valid steps.
  var METHOD_TAIL = /\s*,?\s*(?:(?:by|using|with)\s+(?:the\s+)?(?:completing\s+the\s+square|quadratic\s+formula|factoring|substitution|elimination|graphing)|completando\s+el\s+cuadrado|(?:usando|con)\s+la\s+f[oó]rmula\s+cuadr[aá]tica|factorizando|por\s+sustituci[oó]n|por\s+eliminaci[oó]n|graficando)\s*\.?\s*$/i;

  // "Subtract A from B" / "Resta A de B" (V5): the expression B − (A), a Simplify problem. Each part must read as an
  // expression on its own; a part already in parentheses keeps just one pair. null when the text isn't that wording.
  var SUBTRACT_RE = /^\s*(?:subtract|resta|restar)\s+(.+?)\s+(?:from|de)\s+(.+?)\s*\.?\s*$/i;
  function unwrapParens(t) {
    t = String(t).trim();
    if (t.charAt(0) !== '(' || t.charAt(t.length - 1) !== ')') return t;
    var depth = 0;
    for (var i = 0; i < t.length; i++) {
      if (t.charAt(i) === '(') depth++;
      else if (t.charAt(i) === ')') { depth--; if (depth === 0 && i < t.length - 1) return t; }
    }
    return t.slice(1, -1).trim();
  }
  function subtractFrom(text) {
    var m = String(text).match(SUBTRACT_RE);
    if (!m) return null;
    var a = unwrapParens(m[1]), b = unwrapParens(m[2]);
    var La = parseLine(a), Lb = parseLine(b);
    if (La.kind !== 'expr' || Lb.kind !== 'expr' || La.error || Lb.error) return null;
    return { a: a, b: b, body: '(' + b + ') - (' + a + ')' };
  }

  // "[uses 11 − 4; 18 − 11]" at the end of a story's hidden number target (step A2): number work the story also allows on
  // the way (the differences of a list of terms, another pair of rows of a table). storySide counts each as a part of the
  // target. Written by the content templates only; the page shows a story's words, never its target
  var USES_RE = /\s*\[\s*uses\s+([^\[\]]+)\]\s*$/i;
  function readUses(raw) {
    var m = raw == null ? null : USES_RE.exec(String(raw)), P, list = [];
    if (!m) return null;
    P = analyzeProblem(String(raw).slice(0, m.index));
    m[1].split(';').forEach(function (x) { var e = parseExpr(normalize(x)); list.push(e.error || e.vars.length ? null : e); });
    if (!P.ok || P.kind !== 'expr' || !P.numeric || list.indexOf(null) >= 0) return withMsg({ ok: false, error: 'problem-unreadable' }, 'problem-unreadable');
    P.raw = String(raw).trim(); P.uses = list;
    return P;
  }
  function analyzeProblem(raw) {
    var pUs = readUses(raw); if (pUs) return pUs;
    // "Solve … algebraically (for x)": the word names no method the checker needs (any valid steps are accepted), and
    // read as letters it would turn the problem into one with many letters
    if (raw != null && /\balgebraic(?:ally|amente)\b/i.test(String(raw))) raw = String(raw).replace(/\s*,?\s*\balgebraic(?:ally|amente)\b/ig, '');
    // the rounding reader comes first: it takes the phrase off and reads the rest with every reader below ("Solve for
    // x: 7x = 30. Round …" would otherwise reach readLiteral with the phrase still on)
    var pIn = readInterpret(raw); if (pIn) return pIn;   // extension 9 (Part 4): a meaning question with its own key
    var pRd = readRounded(raw); if (pRd) return pRd;
    var pGr = null; if (!GR_SKIP) { try { pGr = readGraph(raw); } catch (eGr) { pGr = null; } }   // graphs (extension 6, Part 4)
    if (pGr && pGr.grFallback) {
      // a "Graph …" problem the graph reader can't read: the readers before Part 4 may ("Graph the equation …" was literal)
      delete pGr.grFallback;
      var pOld = null; GR_SKIP++;
      try { pOld = analyzeProblem(raw); } catch (eOld) { pOld = null; } finally { GR_SKIP--; }
      return pOld && pOld.ok ? pOld : pGr;
    }
    if (pGr) return pGr;
    var pML = readLiteral(raw); if (pML) return pML;
    var pWE = readWords(raw); if (pWE) return pWE;
    var pCl = readClassify(raw); if (pCl) return pCl;
    var pDL = readData(raw); if (pDL) return pDL;   // data lists (extension 13, Part 4)
    var pVF = readVertex(raw); if (pVF) return pVF;
    var pEW = readExpWrite(raw); if (pEW) return pEW;
    var pFn = readFunc(raw); if (pFn) return pFn;
    var text0 = String(raw == null ? '' : raw).trim();
    if (!text0) return withMsg({ ok: false, error: 'empty' }, 'problem-empty');
    var sub = subtractFrom(text0);
    var vm = sub ? null : text0.match(VERB_RE);
    var verb = sub ? 'simplify' : vm ? vm[1].toLowerCase() : null;
    if (verb && SPANISH_VERBS[verb]) verb = SPANISH_VERBS[verb];
    if (verb && verb.indexOf('factor') === 0) verb = 'factor';
    var body = sub ? sub.body : text0.replace(VERB_STRIP, '').replace(METHOD_TAIL, '').replace(/\s+(?:for|para)\s+[a-z]\s*\.?\s*$/i, '');
    // "3x + 2 for x = 4" (also when, if, at, para, cuando, si): the letter is replaced by the number before anything
    // else, so the problem is a number-only one and every line is a step of working it out
    var evaluate = null, em = body.match(EVAL_TAIL);
    if (em && verb !== 'solve') {
      var ev = parseExpr(normalize(em[3]));
      var eb = parseExpr(normalize(body.slice(0, em.index)));
      if (!ev.error && !ev.vars.length && !eb.error && eb.vars.length === 1 && eb.vars[0] === em[2].toLowerCase()) {
        var val = evalAt(ev, 0), vname = em[2].toLowerCase();
        if (isFinite(val)) {
          var valNode = math.parse('(' + ev.text + ')');
          var subst = eb.node.transform(function (n) { return n.isSymbolNode && n.name === vname ? valNode : n; });
          evaluate = { variable: vname, value: val, valueText: ev.text, expression: body.slice(0, em.index).trim(), expr: eb };
          body = subst.toString();
          verb = 'evaluate';
        }
      }
    }
    var L = parseLine(body);
    // "Resuelve el sistema: y = 2x + 1 y x + y = 7": the Spanish "y" between the two equations of a system
    if (!(L.kind === 'statement' && L.parts.length >= 2)) {
      var syB = systemSpanishAnd(normalize(body)), Ly = syB ? parseLine(syB) : null;
      if (Ly && !Ly.error && Ly.kind === 'statement' && Ly.parts.length >= 2 && Ly.vars.length === 2) { L = Ly; body = syB; }
    }
    if (L.kind === 'empty') return withMsg({ ok: false, error: 'empty' }, 'problem-empty');
    if (hasNeq(L)) L = err('neq');   // answer lines may use ≠; a problem may not
    if (L.error) {
      var why = errorInfo(L);
      return { ok: false, error: L.error, message: msgText('problem-unreadable') + ' ' + msgText(why.key, why.params), messageKey: 'problem-unreadable', messageParams: { reason: why.key, reasonParams: why.params } };
    }
    if (L.special) return withMsg({ ok: false, error: 'syntax' }, 'problem-special');
    if (L.kind === 'statement' && !L.special && L.parts.length >= 2 && L.vars.length === 2 && (verb === null || verb === 'solve')) return analyzeSystem(text0, body, L);
    // A number-only expression ("Simplify 2 + 3 · 4", "-7 + 3", "1/2 + 1/3", "(−3)²", "√49", or an Evaluate problem
    // after the letter is replaced) is a Simplify problem whose answer is one number: P.numeric. Its lines are
    // checked exactly like any other expression's (the same value, then one simple number to finish).
    var numeric = L.vars.length === 0 && L.kind === 'expr' && verb !== 'solve' && verb !== 'factor';
    if (L.vars.length === 0 && !numeric) return withMsg({ ok: false, error: 'no-variable' }, 'problem-no-variable');
    // one chain with two "=" and two letters (y = 2x + 1 = 7 − x): a system written as one line; say how to write one
    if (L.vars.length === 2 && L.kind === 'statement' && L.parts.length === 1 && L.parts[0].ops.length >= 2 &&
        L.parts[0].ops.every(function (o) { return o === '='; })) return withMsg({ ok: false, error: 'system' }, 'problem-system');
    if (L.vars.length > 1) return withMsg({ ok: false, error: 'many-variables' }, 'problem-many-variables');
    var v = numeric ? (evaluate ? evaluate.variable : 'x') : L.vars[0];
    var P = { ok: true, raw: text0, body: body, normalized: L.normalized, variable: v, verb: verb };
    if (numeric) { P.numeric = true; if (evaluate) P.evaluate = evaluate; }
    if (L.kind === 'expr') {
      if (verb === 'solve') return withMsg({ ok: false, error: 'solve-expr' }, 'problem-solve-expr');
      P.kind = 'expr';
      P.expr = L;
      if (sub) P.subtractFrom = { a: sub.a, b: sub.b };
      P.verb = verb === 'factor' ? 'factor' : (verb === 'expand' || verb === 'multiply' ? 'expand' : 'simplify');
      P.topic = P.verb === 'factor' ? 'factoring' : 'expression';
      P.poly = exprPoly(L);
      P.answerText = P.poly ? polyToString(P.poly, v) : null;
      if (P.verb === 'factor') {
        var ff = expressionAnswerForms(P).filter(function (f) { return f.charAt(0) === '('; });
        if (ff.length) P.answerText = ff[0];
        // can't be factored with whole-number coefficients: the answer is "prime" (null: can't tell)
        P.prime = isPrimeZ(P.poly);
        if (P.prime) P.answerText = 'prime';
      }
    } else {
      P.kind = 'statement';
      P.stmt = L;
      P.verb = 'solve';
      var eqOnly = isEquationOnly(L);
      var deg = 1;
      if (eqOnly && L.parts.length === 1) {
        chainCrit(L.parts[0]);
        var pl = L.parts[0].polys[0];
        deg = pl ? pl.length - 1 : 99;
      }
      P.topic = eqOnly ? (deg >= 2 ? 'quadratic' : 'linear') : 'inequality';
      // a letter in an exponent (2^x = 8, 1000(1.04)^t = 2000): not a polynomial, so there are no factors
      if (stmtVarInExponent(L)) P.nonPoly = true;
      // excluded values, like 2 in (x² − 4)/(x − 2) = x + 2: where a denominator is 0 and the whole problem
      // is false (in 1/(x − 2) > 0 or x <= 2, x = 2 is a solution)
      P.holes = stmtHoles(L).filter(function (h) { return !stmtTruth(L, h); });
      P.set = describeSet(L, v);
      P.answerText = P.set.text;
      if (P.topic === 'quadratic') {
        var X = exactQuadRoots(L.parts[0].polys[0], v);
        if (X) { P.exact = X; P.answerText = X.text + ' (about ' + P.set.text + ')'; }
      }
    }
    return P;
  }

  // ------------------------------------------------------------- messages

  // A run of three or more letters ("weeks", "because", "divide"), or a short unit, is a word, not two letters
  // multiplied: it gets err-word. Two letters that are no unit ("ab") keep err-symbol.
  var UNIT_WORDS = { cm: 1, mm: 1, km: 1, ft: 1, yd: 1, mi: 1, kg: 1, lb: 1, oz: 1, hr: 1, ml: 1 };
  // K04: two-letter words students write in a line ("x is 7", "x es 7", "x = 7 ok"). Read only on a line that is
  // already unreadable, so a verdict never changes; "ab" and the like keep err-symbol.
  var SHORT_WORDS = { is: 1, so: 1, to: 1, of: 1, ok: 1, no: 1, es: 1, si: 1, la: 1, en: 1, lo: 1 };
  function isWordSymbol(sym) { return !!sym && (/^[a-z]{3,}$/.test(sym) || UNIT_WORDS[sym] === 1 || SHORT_WORDS[sym] === 1); }
  // K04: two steps on one line ("5x+8=43 so 5x=35", "2x+6=14 2x=8"): two math pieces that each read, joined by a word
  // (so, then, entonces, luego), an arrow or only a space. Returns the second piece, or null.
  var CHAIN_JOIN = /\s+(?:so|then|entonces|luego)\s+|\s*(?:=>|→|⇒)\s*/;
  function stepChain(L) {
    var t = String(L && L.normalized || '').trim(), m = CHAIN_JOIN.exec(t), cut = [], i;
    var reads = function (x) { var Q = parseLine(x); return !Q.error && Q.kind !== 'empty' && /[=<>≤≥]/.test(x); };
    if (m) cut.push([t.slice(0, m.index), t.slice(m.index + m[0].length)]);
    for (i = 1; i < t.length - 1; i++) if (t.charAt(i) === ' ') cut.push([t.slice(0, i), t.slice(i + 1)]);
    for (i = 0; i < cut.length; i++) if (cut[i][0].trim() && cut[i][1].trim() && reads(cut[i][0]) && reads(cut[i][1])) return cut[i][1].trim();
    return null;
  }
  // P (optional): on a number-only problem with no letter of its own (P.numeric, not Evaluate) a letter is a unit
  // or a word ("0.73 m"), so it gets err-word and never names a letter the problem doesn't have.
  function errorInfo(L, P) {
    // K04: a line that holds two steps says so (checked before the word list); the step named is the student's own
    if (L.error === 'symbol' || L.error === 'syntax') {
      var two = null;
      try { two = stepChain(L); } catch (e0) { two = null; }
      if (two) return two.length <= 20 ? { key: 'err-one-line', params: { s: two } } : { key: 'err-one-line-all', params: {} };
    }
    // K04: a lone operator and a number (÷5) on an equation or inequality: the line needs both sides
    if (L.error === 'syntax' && P && P.kind === 'statement' && /^\s*[÷\/*×+]/.test(String(L.normalized || '')) && !/[=<>≤≥]/.test(String(L.normalized || ''))) {
      return { key: 'err-one-side', params: {} };
    }
    switch (L.error) {
      case 'symbol':
        if (L.symbol && /^[a-z][0-9]+$/.test(L.symbol)) {
          // K04: 3x4 on a problem with no power is 3 times 4 (x as a times sign); with a power, x^4 as before
          var pw = P && /\^|²|³/.test(String(P.raw || '')), tm = !pw && L.symbol.charAt(0) === 'x' ? /(\d+)x(\d+)/.exec(String(L.normalized || '')) : null;
          if (tm) return { key: 'err-times', params: { a: tm[1], b: tm[2] } };
          return { key: 'err-symbol-power', params: { s: L.symbol[0] + '^' + L.symbol.slice(1) } };
        }
        if (isWordSymbol(L.symbol)) return { key: 'err-word', params: {} };
        return { key: 'err-symbol', params: {} };
      case 'system-ineq': return { key: 'err-system-ineq', params: {} };
      case 'system-nonlinear': return { key: 'err-system-nonlinear', params: {} };
      case 'variable':
        if (P && P.numeric && !P.evaluate) return { key: 'err-word', params: {} };
        return { key: 'err-variable', params: { v: L.expected } };
      case 'many-vars': return { key: 'err-many-vars', params: { v: L.expected || 'x' } };
      case 'label-expr': return { key: 'err-label-expr', params: {} };
      case 'numeric': return { key: 'err-numeric', params: {} };
      case 'neq': case 'chain': case 'mixed': case 'one-side': case 'pm': case 'empty-side': case 'function': case 'operator':
        return { key: 'err-' + L.error, params: {} };
      default: return { key: 'err-syntax', params: {} };
    }
  }
  // Mark a line unreadable with the reason's message (English text plus key and params).
  function unreadableMsg(r, L, P) { var e = errorInfo(L, P); return withMsg(r, e.key, e.params); }

  // A better message for a line that is unreadable anyway (Simplify review K04 part 5, built by the engine builder; no
  // status moves, and every number in a message is one the student typed): two steps on one line joined by "so", "then",
  // an arrow or a space ("2x+6=14 so 2x=8": put the second on its own line); a two-letter word ("x is 7", "x = 7 ok":
  // leave out words, never "use ^ for powers"); 3x4 on a problem with no power (did you mean 3*4?); a lone "÷5" on an
  // equation (write the whole equation). null keeps today's message.
  var TWO_LETTER_WORDS = { is: 1, so: 1, to: 1, of: 1, ok: 1, no: 1, es: 1, si: 1, la: 1, en: 1, lo: 1 };
  var CHAIN_JOIN = /\s+(?:so|then|entonces|luego|asi que|así que)\s+|\s*(?:=>|->|\u2192|\u21d2)\s*/i;
  function chainPieces(raw) {
    var t = String(raw == null ? '' : raw).replace(/^\s+|\s+$/g, ''), m = CHAIN_JOIN.exec(t), a, b;
    var reads = function (x) { var L = parseLine(x); return !!normalize(x) && !L.error && L.kind !== 'empty'; };
    var stmt = function (x) { return /[=<>\u2264\u2265]/.test(x); };
    if (m) {
      a = t.slice(0, m.index); b = t.slice(m.index + m[0].length);
      return reads(a) && reads(b) ? { a: a, b: b } : null;
    }
    // only a space between two equations or inequalities ("2x+6=14 2x=8"); never a line with a comma (a list: K14)
    if (t.indexOf(',') >= 0 || t.indexOf(';') >= 0) return null;
    var sp = /\s+/g, mm;
    while ((mm = sp.exec(t))) {
      a = t.slice(0, mm.index); b = t.slice(mm.index + mm[0].length);
      if (stmt(a) && stmt(b) && /[0-9a-z)]$/i.test(a) && /^[-\u2212(0-9a-z]/i.test(b) && reads(a) && reads(b)) return { a: a, b: b };
    }
    return null;
  }
  function refineUnreadable(raw, L, P) {
    if (!L || !L.error) return null;
    var t = String(raw == null ? '' : raw);
    var ch = null;
    try { ch = chainPieces(t); } catch (e) { ch = null; }
    if (ch) {
      // two answer pieces of an inequality in one letter ("x > 2 x < -2"): one line, joined by a word the student
      // picks ("and" or "or"), never two lines (line 1 alone would be flagged) and never a pick made for them
      var ansPiece = /^\s*([a-z])\s*(?:<=|>=|<|>|\u2264|\u2265)\s*[-\u2212]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+)?\s*$/i, pa = ansPiece.exec(ch.a), pb = ansPiece.exec(ch.b);
      if (pa && pb && pa[1].toLowerCase() === pb[1].toLowerCase()) return { key: 'err-join', params: {} };
      var piece = ch.b.replace(/^\s+|\s+$/g, '');
      return piece.length <= 24 ? { key: 'err-one-line', params: { s: piece } } : { key: 'err-one-line-each', params: {} };
    }
    // a word answer with a letter in front ("x = no solution", "x is any number"): the words alone are the answer's
    // form; the note says only that, never whether the words are right (the engine judges the words alone)
    var wa = t.toLowerCase().replace(/^\s+|\s+$/g, '').replace(/\.$/, '').replace(/\s+/g, ' ');
    var wb = wa.replace(/^[a-z] ?(?:=|is|es) ?/, '');
    if (wb !== wa && wb && (SPECIAL_NONE.test(wb) || SPECIAL_ALL.test(wb))) return { key: 'err-word-answer', params: {} };
    if (L.error === 'symbol' || L.error === 'numeric' || L.error === 'variable' || L.error === 'many-vars') {
      var words = t.toLowerCase().match(/[a-zñ]+/g) || [];
      for (var i = 0; i < words.length; i++) if (TWO_LETTER_WORDS[words[i]] === 1) return { key: 'err-word', params: {} };
    }
    // 3x4 with no power in the problem: the x may be a times sign
    if (L.error === 'symbol' && P && P.normalized && P.normalized.indexOf('^') < 0) {
      var tm = /(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/.exec(t);
      if (tm && Number(tm[1]) !== 0) return { key: 'err-times', params: { a: tm[1], b: tm[2] } };
    }
    // a lone operator and a number ("÷5", "/ 2") on an equation or inequality problem: write the whole line
    if (P && P.kind === 'statement' && /^\s*[\u00f7\/*\u00d7]/.test(t) && !/[=<>\u2264\u2265]/.test(t)) return { key: 'err-one-side', params: {} };
    return null;
  }


  // ------------------------------------------------------------- judging

  // A label in front of number-only work ("m = 12/3", "f(3) = 2(3) + 5", "a_15 = 109", "mean = 16.5", "y = 31"):
  // the text after the label, or null. The caller asks only on a number-only problem; never the Evaluate letter
  // (an Evaluate for x = 3 keeps x), and only when what follows the one = is number-only (review 4a-3, 4c-3).
  // A plain number problem has no letter of its own, so "x = -8 + 10" (the story's grey text asks for x) is a label
  // too (Simplify review K02). The label may also stand on the right: "-8 + 10 = x" (NUMBER_LABEL_R).
  var NUMBER_LABEL = /^\s*([a-z]{1,12}|[a-z]\s*\(\s*[-\u2212]?\s*[0-9.]+\s*\)|[a-z]_\{?[0-9]+\}?)\s*=\s*([^=<>\u2264\u2265\u2260]+)$/i;
  var NUMBER_LABEL_R = /^([^=<>\u2264\u2265\u2260]+)=\s*([a-z]{1,12}|[a-z]\s*\(\s*[-\u2212]?\s*[0-9.]+\s*\)|[a-z]_\{?[0-9]+\}?)\s*$/i;
  // ideas step 1 review: a label in front of a chain of number-only work ("mean = 40/5 = 8") is read the same way
  var NUMBER_LABEL_CHAIN = /^\s*([a-z]{1,12}|[a-z]\s*\(\s*[-\u2212]?\s*[0-9.]+\s*\)|[a-z]_\{?[0-9]+\}?)\s*=\s*([^=<>\u2264\u2265\u2260]+(?:=[^=<>\u2264\u2265\u2260]+)+)$/i;
  function numberLabel(raw, letter) {
    var s = String(raw == null ? '' : raw), m = NUMBER_LABEL.exec(s), label, work, chain = false;
    if (m) { label = m[1]; work = m[2]; }
    else if ((m = NUMBER_LABEL_CHAIN.exec(s))) { label = m[1]; work = m[2]; chain = true; }
    else {
      m = NUMBER_LABEL_R.exec(s);
      if (!m) return null;
      label = m[2]; work = m[1];
    }
    if (letter && label.toLowerCase() === letter) return null;
    if (!/\S/.test(work)) return null;
    var L = parseLine(work);
    if (L.error || (L.vars || []).length) return null;
    if (chain) return L.kind !== 'statement' || L.special || !isEquationOnly(L) ? null : work;
    if (L.kind !== 'expr') return null;
    return work.replace(/^\s+|\s+$/g, '');
  }
  // A letter on a number-only problem with no letter the student sees (a plain number problem, or a story):
  // "the same letter as the problem (x)" would name a letter that is not there, so ask for just the numbers.
  // A unit written after a number ("0.73 m", "6 cm") keeps the plain words message (errorInfo: err-word).
  function numericLineError(P, L, word, text) {
    if (!L.error || !(P.kind === 'expr' && P.numeric && (word || !P.evaluate))) return L;
    if (/\d\s*[a-z]{1,2}\.?$/i.test(String(text || '')) && !/[a-z].*\d/i.test(String(text || ''))) return L;
    if (L.error !== 'variable' && L.error !== 'many-vars' && !(L.error === 'symbol' && errorInfo(L).key === 'err-symbol')) return L;
    return err('numeric');
  }

  // "P = 3n + 5 + 2n" on a letter expression (a story's perimeter, volume or cost): a one-letter name the problem does
  // not have, then = and the expression in the problem's own letter. It stays unreadable (the engine never reads it as
  // work), but its message says to write just the expression, not "more than one letter" (Simplify review K02, A5).
  var LABEL_EXPR = /^\s*([a-z])\s*=\s*([^=<>\u2264\u2265\u2260]+)$/i;
  function labelExprLine(raw, P) {
    if (!P || P.kind !== 'expr' || P.numeric) return false;
    var m = LABEL_EXPR.exec(String(raw == null ? '' : raw));
    if (!m || m[1].toLowerCase() === P.variable) return false;
    var L = parseLine(m[2]);
    if (L.kind !== 'expr' || L.error) return false;
    return (L.vars || []).every(function (u) { return u === P.variable; });
  }

  function varProblem(L, v) {
    var vs = L.vars || [];
    if (vs.length > 1) return err('many-vars', { expected: v });
    if (vs.length === 1 && vs[0] !== v) return err('variable', { expected: v });
    return null;
  }

  function sidesOf(S) {
    if (!S || S.special) return [];
    var out = [];
    S.parts.forEach(function (c) { out = out.concat(c.sides); });
    return out;
  }

  // ------------------------------------------------ when the x terms cancel
  // In 2x + 6 = 2x + 5 the x terms cancel: the two sides differ by the same number for every x, so the
  // line has no solution (or every number works, when that number is 0). Every line like it has the same
  // solution set, so comparing solution sets can't tell 6 = 5 from 6 = 4. What a correct step keeps is the
  // gap between the two sides (left minus right): adding or subtracting the same thing on both sides keeps
  // it, swapping the sides flips its sign, and multiplying or dividing both sides by a number scales it.

  // The gap of a chain with two sides when it is the same number for every x (checked at EXPR_POINTS,
  // skipping points where a side can't be worked out, like x = 2 in (x² − 4)/(x − 2)); NaN when it
  // changes with x; null when fewer than 5 points give a real number (a side like √(−4) is not real).
  function chainGap(ch) {
    if (!ch || ch.sides.length !== 2) return null;
    var g = null, n = 0;
    for (var i = 0; i < EXPR_POINTS.length; i++) {
      var d = evalAt(ch.sides[0], EXPR_POINTS[i]) - evalAt(ch.sides[1], EXPR_POINTS[i]);
      if (!isFinite(d)) continue;
      if (g === null) g = d; else if (!near(d, g, 1e-9)) return NaN;
      n++;
    }
    return n >= 5 ? g : null;
  }

  // The gap of a line that is one plain equation (A = B); null when the line is anything else or its
  // gap can't be worked out; NaN when it changes with x.
  function sideGap(S) {
    if (!S || S.kind !== 'statement' || S.special || S.parts.length !== 1) return null;
    var ch = S.parts[0];
    if (ch.ops.length !== 1 || ch.ops[0] !== '=') return null;
    return chainGap(ch);
  }

  // Do the x terms cancel in S, one equation or inequality with two sides (2x + 6 = 2x + 5, 2x + 1 > 2x)?
  function xTermsCancel(S) {
    if (!S || S.kind !== 'statement' || S.special || S.parts.length !== 1 || S.parts[0].ops.length !== 1) return false;
    var g = chainGap(S.parts[0]);
    return g !== null && !isNaN(g);
  }

  // Coefficients of both sides of a one-equation line as one list: the left side's, then the right side's,
  // each padded to the same length (swap: the right side first). null when a side isn't a polynomial.
  function sideCoefs(S, swap) {
    var ch = S.parts[0], a = exprPoly(ch.sides[swap ? 1 : 0]), b = exprPoly(ch.sides[swap ? 0 : 1]);
    if (!a || !b) return null;
    var n = Math.max(a.length, b.length), out = [];
    for (var k = 0; k < n; k++) out.push(a[k] || 0);
    for (var k2 = 0; k2 < n; k2++) out.push(b[k2] || 0);
    return out;
  }

  // Is v a nonzero multiple of u, term by term?
  function proportional(u, v) {
    if (!u || !v || u.length !== v.length) return false;
    var q = null;
    for (var i = 0; i < u.length; i++) {
      if (near(u[i], 0, 1e-12) !== near(v[i], 0, 1e-12)) return false;
      if (!near(u[i], 0, 1e-12)) { var r = v[i] / u[i]; if (q === null) q = r; else if (!near(r, q, 1e-9)) return false; }
    }
    return q !== null;
  }

  // Smallest d (up to 1000) that makes x·d a whole number, or 0.
  function denomOf(x) {
    for (var d = 1; d <= 1000; d++) if (near(x * d, Math.round(x * d), 1e-9)) return d;
    return 0;
  }

  // The number that clears the fractions of a list of coefficients (den) and the common factor of the
  // cleared whole numbers (g), or null when they aren't fractions a student would clear.
  function clearing(coefs) {
    var cs = (coefs || []).filter(function (c) { return !near(c, 0, 1e-12); }), den = 1, g = 0;
    if (!cs.length) return null;
    for (var i = 0; i < cs.length; i++) {
      var d = denomOf(cs[i]);
      if (!d) return null;
      den = den / gcd(den, d) * d;
      if (den > 1e6) return null;
    }
    cs.forEach(function (c) { g = gcd(g, Math.round(c * den)); });
    return g && g <= 1e6 ? { den: den, g: g } : null;
  }

  // The whole numbers written after a "/" in a line's text (1/4, x/6), each once: the denominators a
  // student sees.
  function writtenDens(text) {
    var out = [], re = /\/\s*\(?\s*(\d+)(?![\d.]|\s*[a-z(])/g, m;
    while ((m = re.exec(String(text || '')))) { var d = Number(m[1]); if (d > 1 && out.indexOf(d) < 0) out.push(d); }
    return out;
  }

  // The smallest power of ten (up to a million) that makes every number in coefs whole, or 0.
  function tenPower(coefs) {
    for (var p = 1; p <= 1e6; p *= 10) {
      if (coefs.every(function (x) { return near(x * p, Math.round(x * p), 1e-9); })) return p;
    }
    return 0;
  }

  // Numbers a student can see to multiply a line by to clear its fractions or decimals (c from clearing):
  // the smallest one, the power of ten that clears the decimals when the line is written with decimals
  // (0.4x + 2 = 0.4x + 1 times 10), and a product of written denominators that clears them all (x/4 + 1/6
  // times 4·6 = 24).
  function clearingFactors(coefs, text, c) {
    var ms = [c.den];
    if (c.den === 1 || !text) return ms;
    var p = /\d*\.\d/.test(String(text)) ? tenPower(coefs) : 0;
    if (p > 1 && ms.indexOf(p) < 0) ms.push(p);
    var ds = writtenDens(text).slice(0, 5);
    for (var mask = 1; mask < (1 << ds.length); mask++) {
      var prod = 1;
      for (var b = 0; b < ds.length; b++) if (mask & (1 << b)) prod *= ds[b];
      if (prod <= 1e6 && prod % c.den === 0 && ms.indexOf(prod) < 0) ms.push(prod);
    }
    return ms;
  }

  // Numbers a student can see to multiply a line by: 1, a number that clears its fractions or decimals
  // (clearingFactors), and that number divided by a common factor of the cleared line (2x + 6 = 2x + 4 can
  // become 3 = 2). text (optional): the line as written, which tells decimals from fractions.
  function visibleScales(coefs, text) {
    var out = [1], c = clearing(coefs);
    if (!c) return out;
    var cs = coefs.filter(function (x) { return !near(x, 0, 1e-12); });
    clearingFactors(coefs, text, c).forEach(function (m) {
      var g = 0;
      cs.forEach(function (x) { g = gcd(g, Math.round(x * m)); });
      if (!g || g > 1e6) return;
      for (var k = 1; k * k <= g; k++) if (g % k === 0) { out.push(m / k); out.push(m / (g / k)); }
    });
    return out;
  }

  // The numeric factor and the rest of a term with x: 2 and abs(x) in 2abs(x), 2 and 1/x in 2/x, 1/2 and x
  // in x/2. null when a factor without x isn't a number.
  function termCoef(node) {
    var n = strip(node);
    if (n.isOperatorNode && n.fn === 'unaryMinus') { var u = termCoef(n.args[0]); return u ? { coef: -u.coef, rest: u.rest } : null; }
    if (n.isOperatorNode && n.fn === 'multiply') {
      var coef = 1, rest = [];
      for (var i = 0; i < n.args.length; i++) {
        if (hasLetter(n.args[i])) { var t = termCoef(n.args[i]); if (!t) return null; coef *= t.coef; rest.push(t.rest); }
        else { var v = constValue(n.args[i]); if (v === null) return null; coef *= v; }
      }
      return { coef: coef, rest: rest.join('*') };
    }
    if (n.isOperatorNode && n.fn === 'divide') {
      var top = n.args[0], bot = n.args[1];
      if (!hasLetter(bot)) {
        var t2 = termCoef(top), d = constValue(bot);
        return t2 && d ? { coef: t2.coef / d, rest: t2.rest } : null;
      }
      var tv = hasLetter(top) ? termCoef(top) : { coef: constValue(top), rest: '1' };
      return tv && tv.coef !== null ? { coef: tv.coef, rest: tv.rest + '/(' + strip(bot).toString() + ')' } : null;
    }
    return { coef: 1, rest: n.toString() };
  }

  // One side as its number (c) and its terms with x, gathered by what they multiply (xs: rest -> factor).
  // A number times a sum in parentheses is multiplied out: 2(abs(x) + 3) is 2abs(x) + 6.
  function splitSide(node) {
    var c = 0, xs = {}, ok = true;
    (function walk(nd, scale) {
      signedTerms(nd).forEach(function (t) {
        if (!ok) return;
        var s = scale * t.sign, n = strip(t.node);
        if (!hasLetter(n)) { var v = constValue(n); if (v === null) ok = false; else c += s * v; return; }
        if (n.isOperatorNode && (n.fn === 'multiply' || n.fn === 'divide') && n.args.length === 2) {
          var sumAt = isSum(n.args[0]) ? 0 : (n.fn === 'multiply' && isSum(n.args[1]) ? 1 : -1);
          var other = sumAt >= 0 ? constValue(n.args[1 - sumAt]) : null;
          if (sumAt >= 0 && other !== null && other !== 0) { walk(n.args[sumAt], n.fn === 'divide' ? s / other : s * other); return; }
        }
        var k = termCoef(n);
        if (!k) { ok = false; return; }
        xs[k.rest] = (xs[k.rest] || 0) + s * k.coef;
      });
    })(node, 1);
    return ok ? { c: c, xs: xs } : null;
  }

  // The parts of a one-equation line whose x terms cancel: the number on each side (a0 and an), every
  // number a student sees in it (coefs: the x coefficients and the numbers, for clearing fractions and
  // common factors) and the x coefficients that cancel. Polynomial sides come from sideCoefs; other sides
  // (2abs(x) + 6, 3sqrt(x), 2/x) are split into their terms, when the terms with x are the same on both
  // sides. null when neither works.
  function gapProfile(S) {
    var a = sideCoefs(S, false), cancelled = [];
    if (a) {
      var n = a.length / 2;
      for (var k = 1; k < n; k++) if (!near(a[k], 0, 1e-12) && near(a[k], a[n + k], 1e-9)) cancelled.push(Math.abs(a[k]));
      return { a0: a[0], an: a[n], coefs: a, cancelled: cancelled };
    }
    var ch = S.parts[0], L = splitSide(ch.sides[0].node), R = splitSide(ch.sides[1].node), g = chainGap(ch);
    if (!L || !R || g === null || isNaN(g) || !near(L.c - R.c, g, 1e-9)) return null;
    var coefs = [L.c], right = [R.c];
    for (var r in L.xs) {
      if (!Object.prototype.hasOwnProperty.call(L.xs, r)) continue;
      coefs.push(L.xs[r]);
      if (R.xs[r] !== undefined && !near(L.xs[r], 0, 1e-12) && near(L.xs[r], R.xs[r], 1e-9)) cancelled.push(Math.abs(L.xs[r]));
    }
    for (var r2 in R.xs) if (Object.prototype.hasOwnProperty.call(R.xs, r2)) right.push(R.xs[r2]);
    return { a0: L.c, an: R.c, coefs: coefs.concat(right), cancelled: cancelled };
  }

  // The scales other than 1 allowed after a line whose x terms cancel (profile from gapProfile): the visible
  // ones, dividing by a cancelled x coefficient in one step (2x + 6 = 2x + 5 can become 3 = 2.5), and
  // clearing the fractions or decimals of the two numbers alone (x/4 + 1/2 = x/4 + 3/2 can become 1 = 3).
  function gapScales(prof, text) {
    var out = visibleScales(prof.coefs, text);
    prof.cancelled.forEach(function (c) { out.push(1 / c); });
    var cc = clearing([prof.a0, prof.an]);
    if (cc && cc.den > 1) out = out.concat(clearingFactors([prof.a0, prof.an], text, cc));
    return out.filter(function (s) { return !near(s, 1, 1e-12); });
  }

  // Are the numbers u = v exactly s times p = q, in either order and with either sign?
  function scaledSides(u, v, p, q, s) {
    return [[p, q], [q, p]].some(function (o) {
      return [s, -s].some(function (k) { return near(u, k * o[0], 1e-9) && near(v, k * o[1], 1e-9); });
    });
  }

  // The number each side of a one-equation line stands for, when neither side changes with x; null otherwise.
  function constSides(S) {
    var ch = S.parts[0], out = [];
    for (var s = 0; s < 2; s++) {
      var v = null, n = 0;
      for (var i = 0; i < EXPR_POINTS.length; i++) {
        var y = evalAt(ch.sides[s], EXPR_POINTS[i]);
        if (!isFinite(y)) continue;
        if (v === null) v = y; else if (!near(y, v, 1e-9)) return null;
        n++;
      }
      if (v === null || (ch.sides[s].vars.length && n < 5)) return null;
      out.push(v);
    }
    return out;
  }

  // Do the sides of W show x and equal the sides of prev times one number (or swapped)? Worked out with
  // values, so it covers sides that aren't polynomials (abs(x) + 3 = abs(x) + 2 from 2abs(x) + 6 = 2abs(x) + 4).
  function valuesProportional(prev, W) {
    var p = prev.parts[0].sides, w = W.parts[0].sides;
    if (constSides(W)) return false;
    return [false, true].some(function (swap) {
      var q = null, n = 0;
      for (var i = 0; i < EXPR_POINTS.length; i++) {
        var x = EXPR_POINTS[i], pv = [evalAt(p[0], x), evalAt(p[1], x)], wv = [evalAt(w[swap ? 1 : 0], x), evalAt(w[swap ? 0 : 1], x)];
        if (!pv.concat(wv).every(isFinite)) continue;
        for (var k = 0; k < 2; k++) {
          if (near(pv[k], 0, 1e-12)) { if (!near(wv[k], 0, 1e-12)) return false; continue; }
          var r = wv[k] / pv[k];
          if (q === null) q = r; else if (!near(r, q, 1e-9)) return false;
        }
        n++;
      }
      return n >= 5 && q !== null && !near(q, 0, 1e-12);
    });
  }

  // Does line W keep the gap of the line before it (prev)? 'not-cancelled' when the x terms don't cancel in
  // prev (or, when prev's gap can't be worked out, in the problem P itself), so a false number line there
  // is only false arithmetic; 'n/a' when it can't be told; otherwise 'kept' or 'changed'. A step keeps the
  // gap, up to its sign, or scales both sides: the line still shows x with sides in proportion, or its two
  // numbers are exactly the numbers of prev times a factor from gapScales (3 = 2.5 from 2x + 6 = 2x + 5, but
  // not 0 = 0.5). Clearing a denominator with x multiplies the gap by it (clearedGaps, clearedProportional
  // below).
  function gapStep(prev, W, P) {
    var g0 = sideGap(prev), numberLine = !!W && W.kind === 'statement' && !W.special && W.vars.length === 0;
    if (g0 === null) {
      var gp = P && P.stmt ? sideGap(P.stmt) : null;
      if (gp !== null && isNaN(gp)) return numberLine && clearedGaps(P.stmt).length ? 'n/a' : 'not-cancelled';
      return 'n/a';
    }
    // The x terms don't cancel as written, but clearing a denominator can cancel them (1/x = 0 gives 1 = 0,
    // and (x + 2)/x = 1 gives x + 2 = x).
    if (isNaN(g0)) {
      if (numberLine) return clearedStep(prev, W);
      var gw = sideGap(W);
      if (gw === null || isNaN(gw) || near(gw, 0, 1e-9)) return 'not-cancelled';
      var cs = clearedStep(prev, W);
      return cs === 'changed' && clearedLineProportional(prev, W) ? 'kept' : cs;
    }
    if (near(g0, 0, 1e-9)) return 'kept';          // every number works: solution sets already decide
    var g1 = sideGap(W);
    if (g1 === null) return 'n/a';                  // not one plain equation: leave it to solution sets
    if (isNaN(g1)) return clearedProportional(prev, W, g0) ? 'kept' : 'changed';
    var a = sideCoefs(prev, false), w = sideCoefs(W, false), half = w ? w.length / 2 : 0;
    if (a && w) {
      var hasX = w.some(function (c, i) { return i % half > 0 && !near(c, 0, 1e-12); });
      if (hasX && (proportional(a, w) || proportional(a, sideCoefs(W, true)))) return 'kept';
    } else if (valuesProportional(prev, W)) return 'kept';
    if (near(Math.abs(g1), Math.abs(g0), 1e-9)) return 'kept';
    var prof = gapProfile(prev), ws = constSides(W);
    if (!prof || !ws) return 'changed';
    var scales = gapScales(prof, prev.normalized || prev.text);
    for (var i = 0; i < scales.length; i++) if (scaledSides(ws[0], ws[1], prof.a0, prof.an, scales[i])) return 'kept';
    return 'changed';
  }

  // A one-op line (A < B, A = B) read as the plain equation A = B, so its gap can be compared; S itself when it
  // is one already, null when it is a chain or has several parts.
  function asGapEquation(S) {
    if (!S || S.kind !== 'statement' || S.special || S.parts.length !== 1 || S.parts[0].ops.length !== 1) return S;
    if (S.parts[0].ops[0] === '=') return S;
    return { kind: 'statement', special: false, vars: S.vars, normalized: S.normalized, text: S.text,
      parts: [{ sides: S.parts[0].sides.slice(), ops: ['='] }] };
  }

  // gapStep for a false number line of any shape: a chain (6 = 5 = 4), an "or" line (6 = 4 or 6 = 5) or an
  // inequality (4 < 1 after 2x + 3 < 2x + 1). Each false claim of the line (a part, or two sides of a chain with
  // only "=" between them) must keep the gap of the line before; one that changes it changes the line. A plain
  // one-equation line goes to gapStep as it is.
  function gapStepPieces(prev, W, P) {
    if (W.parts.length === 1 && W.parts[0].ops.length === 1 && W.parts[0].ops[0] === '=') return gapStep(prev, W, P);
    var prevEq = asGapEquation(prev), PEq = P && P.stmt ? { stmt: asGapEquation(P.stmt) } : P, out = 'kept';
    W.parts.forEach(function (ch) {
      for (var i = 0; i < ch.sides.length; i++) {
        for (var j = i + 1; j < ch.sides.length; j++) {
          var ops = ch.ops.slice(i, j);
          if (j > i + 1 && !ops.every(function (o) { return o === '='; })) continue;
          var piece = { sides: [ch.sides[i], ch.sides[j]], ops: [j > i + 1 ? '=' : ops[0]] };
          if (chainTruth(piece, 0)) continue;
          var st = gapStep(prevEq, { kind: 'statement', special: false, vars: [], normalized: W.normalized, text: W.text,
            parts: [{ sides: piece.sides, ops: ['='] }] }, PEq);
          if (st === 'changed') out = 'changed';
          else if (st === 'not-cancelled' && out !== 'changed') out = 'not-cancelled';
        }
      }
    });
    return out;
  }

  // ------------------------------------------------ clearing a denominator with x
  // Multiplying both sides by a denominator with x is a correct step that the gap rule above doesn't cover:
  // the gap is multiplied by that denominator. 1/x = 0 times x gives 1 = 0, and x/(x − 3) = 3/(x − 3)
  // times x − 3 gives x = 3 (the excluded value, rejected at the final answer).

  // The denominators with x of S (one plain equation) a student may clear: each alone, and all together.
  function clearingSets(S) {
    if (!S || S.kind !== 'statement' || S.special || S.parts.length !== 1) return [];
    var ch = S.parts[0];
    if (ch.ops.length !== 1 || ch.ops[0] !== '=') return [];
    chainHoles(ch);
    var dens = ch.dens || [], sets = dens.map(function (d) { return [d]; });
    if (dens.length > 1) sets.push(dens);
    return sets;
  }
  function productAt(ds, x) { var p = 1; for (var k = 0; k < ds.length; k++) p *= evalAt(ds[k], x); return p; }

  // The gaps of number lines a student can get by clearing the denominators of S when that makes the x
  // terms cancel: the cleared gap, with the denominator as written or divided by its own common factor
  // (2x or x), and then divided by a common factor too, as for a line whose x terms cancel.
  function clearedGaps(S) {
    var out = [];
    clearingSets(S).forEach(function (ds) {
      var ch = S.parts[0], g = null, n = 0;
      for (var i = 0; i < EXPR_POINTS.length && g !== false; i++) {
        var x = EXPR_POINTS[i], d = (evalAt(ch.sides[0], x) - evalAt(ch.sides[1], x)) * productAt(ds, x);
        if (!isFinite(d)) continue;
        if (g === null) g = d; else if (!near(d, g, 1e-9)) g = false;
        n++;
      }
      if (g === null || g === false || n < 5 || near(g, 0, 1e-9)) return;
      visibleScales(fitPoly(function (x) { return productAt(ds, x); })).forEach(function (s1) {
        visibleScales([g * s1]).forEach(function (s2) { out.push(Math.abs(g * s1 * s2)); });
      });
    });
    return out;
  }

  // W still shows x after clearing the denominators of prev (gap g0, the x terms cancel): is W's gap a
  // constant multiple of g0 times the denominators? (x = 3 from x/(x − 3) = 3/(x − 3): x − 3 = 1·(x − 3).)
  function clearedProportional(prev, W, g0) {
    var cw = W.parts[0];
    return clearingSets(prev).some(function (ds) {
      var q = null, n = 0;
      for (var i = 0; i < EXPR_POINTS.length; i++) {
        var x = EXPR_POINTS[i], base = g0 * productAt(ds, x);
        var r = (evalAt(cw.sides[0], x) - evalAt(cw.sides[1], x)) / base;
        if (!isFinite(r) || !isFinite(base) || near(base, 0, 1e-12)) continue;
        if (q === null) q = r; else if (!near(r, q, 1e-9)) return false;
        n++;
      }
      return n >= 5 && q !== null && !near(q, 0, 1e-12);
    });
  }

  // W shows x and is prev with its denominators cleared, times a number (2x + 4 = 2x from (x + 2)/x = 1).
  function clearedLineProportional(prev, W) {
    var cp = prev.parts[0], cw = W.parts[0];
    if (constSides(W)) return false;   // 2 + x − x = 0 is a number line, not a line that shows x
    return clearingSets(prev).some(function (ds) {
      return [false, true].some(function (swap) {
        var q = null, n = 0;
        for (var i = 0; i < EXPR_POINTS.length; i++) {
          var x = EXPR_POINTS[i], m = productAt(ds, x);
          var pv = [evalAt(cp.sides[0], x) * m, evalAt(cp.sides[1], x) * m], wv = [evalAt(cw.sides[swap ? 1 : 0], x), evalAt(cw.sides[swap ? 0 : 1], x)];
          if (!pv.concat(wv).every(isFinite) || near(m, 0, 1e-12)) continue;
          for (var k = 0; k < 2; k++) {
            if (near(pv[k], 0, 1e-12)) { if (!near(wv[k], 0, 1e-12)) return false; continue; }
            var r = wv[k] / pv[k];
            if (q === null) q = r; else if (!near(r, q, 1e-9)) return false;
          }
          n++;
        }
        return n >= 5 && q !== null && !near(q, 0, 1e-12);
      });
    });
  }

  // A line W straight from prev, whose x terms cancel only once a denominator is cleared: W is a number
  // line, or W still shows x but its x terms cancel.
  function clearedStep(prev, W) {
    var cs = clearedGaps(prev);
    if (!cs.length) return 'not-cancelled';
    var g1 = sideGap(W);
    if (g1 === null) return 'n/a';
    if (isNaN(g1)) return 'changed';
    return cs.some(function (c) { return near(Math.abs(g1), c, 1e-9); }) ? 'kept' : 'changed';
  }

  // Is W the line S itself (as simplified sides), S with its sides swapped, or S with the x terms dropped?
  // False when either isn't one plain equation with polynomial sides (a special line like "no solution").
  // The candidate is the student's line as written, sides compared term by term (either order), equations and
  // inequalities alike: the literal test for the variants that must not match by solution set alone
  function sameWritten(S, W) {
    var w = sideCoefs(W, false);
    if (!w) return false;
    var eq = function (u, v) { return u && v && u.length === v.length && u.every(function (x, i) { return near(x, v[i], 1e-9); }); };
    for (var sw = 0; sw < 2; sw++) { var c = sideCoefs(S, !!sw); if (c && eq(c, w)) return true; }
    return false;
  }
  function sameCancelled(S, W) {
    if (sideGap(S) === null || sideGap(W) === null) return false;
    var w = sideCoefs(W, false);
    if (!w) return false;
    var eq = function (u, v) { return u && v && u.length === v.length && u.every(function (x, i) { return near(x, v[i], 1e-9); }); };
    for (var sw = 0; sw < 2; sw++) {
      var c = sideCoefs(S, !!sw);
      if (!c) continue;
      if (eq(c, w)) return true;
      if (w.length === 2) { var n = c.length / 2; if (eq([c[0], c[n]], w)) return true; }
    }
    return false;
  }

  // A side of S with no letter that works out to no number at all: a division by 0 (4/0, 0/0) or a number too big to
  // hold (1e309). A square root of a negative is left out: it is a complex number, and complexLine decides it.
  function undefinedSide(S) {
    return sidesOf(S).some(function (ex) {
      if (ex.vars.length) return false;
      var r;
      try { r = ex.compiled.evaluate({}); } catch (e) { return false; }
      return typeof r === 'number' && !isFinite(r);
    });
  }

  // Every side of S is a real number where it is worked out (√(−4) is not).
  function realSides(S) {
    return sidesOf(S).every(function (ex) { return isFinite(evalAt(ex, 0)); });
  }

  // An Evaluate problem's expression written as it was given, letter and all (4x + 8 before 4(5) + 8): in a chain
  // (4x + 8 = 4(5) + 8 = 28) it is the problem repeated and the other sides are the work; alone on a line before more
  // work it is a side line. A line with nothing else (a lone "4x + 8", or "4x + 8 = 8 + 4x") is judged as before: the
  // letter was given, so a line that never puts the number in is not a step (N24).
  function isGivenExpr(P, ex) {
    return !!(P.evaluate && P.evaluate.expr) && ex.vars.length > 0 && sameExpr(P.evaluate.expr, ex);
  }

  function judgeExprLine(P, L, isLast) {
    if (L.kind === 'expr') {
      if (!isLast && isGivenExpr(P, L)) return { status: 'side', note: 'the problem repeated' };
      return sameExpr(P.expr, L) ? { status: 'ok', as: L } : { status: 'wrong', reason: 'not-equivalent', as: L };
    }
    if (L.kind === 'statement' && !L.special && L.parts.length === 1 && isEquationOnly(L)) {
      var sides = L.parts[0].sides;
      var given = sides.map(function (ex) { return isGivenExpr(P, ex); });
      if (given.every(Boolean)) given = null;
      var last = sides.length - 1;
      while (given && given[last]) last--;
      for (var i = 0; i < sides.length; i++) {
        if (given && given[i]) continue;
        if (!sameExpr(P.expr, sides[i])) {
          // A number line with no letter on a problem that has one (2 · 3 = 6 before factoring x² + 5x + 6, 3 · 4 = 12
          // before distributing) is a check on the side, as on a Solve problem: a side line when it is true, an
          // arithmetic slip when it is false. The chain rule above comes first (0 + 6 = 6 is the answer to 3x − 3x + 6).
          // On a number-only problem (P.numeric) a number line is the work itself, so it is judged as before.
          if (!P.numeric && L.vars.length === 0) return stmtTruth(L, 0) ? { status: 'side', note: 'side calculation' } : { status: 'wrong', reason: 'false-arithmetic', as: L };
          // The expression (or its factoring) set equal to 0, (x − 4)(x + 3) = 0 on "Factor x² − x − 12": the work
          // is right, but the expression became an equation to solve (changed-type), not a slip in the expression.
          if (isZeroSide(sides[i]) && sides.every(function (ex, k) { return k === i || sameExpr(P.expr, ex); })) {
            return { status: 'wrong', reason: 'changed-type', as: L };
          }
          return { status: 'wrong', reason: 'not-equivalent', as: sides[i], badSide: i };
        }
      }
      return { status: 'ok', as: sides[last] };
    }
    return { status: 'wrong', reason: 'changed-type', as: L };
  }

  // Side work on a story whose answer is one number (ideas step 1, review item 246). On a numeric target (P.numeric:
  // a Simplify or an Evaluate story) a student who adds the numbers first ("5 + 1 + 13 + 9 + 12 = 40", then
  // "40/5 = 8" on a mean), works out a product ("2 · 9 = 18") or a substituted term ("3 · 7 = 21" on "Evaluate
  // 5 + 3m for m = 7") writes a number line that is a part of the target, not an equation for the story.
  // storySide(P, L, trees, known): 'side' when such a line is true, 'false' when its result is off (a slip with the
  // arithmetic, never with the story), null for any other line, which is judged as before. The line has no letter and
  // only "=", or (before any line checks out) is one sum or product of numbers with no "=" ("5 + 1 + 13 + 9 + 12",
  // then "40/5"); each side that is worked out (not a plain number) uses only numbers the target uses (or the result
  // of an earlier side line: known) and is worth a part of the target (trees: the target, and the last line that checked out): any piece of it, one
  // signed term of one of its sums (−3 · −2 = 6 in 2(−2)² − 3(−2)), or the sum or product of two or more terms or
  // factors of one of its sums or products, in any order. A line whose value is unrelated to the target keeps
  // "doesn't match the story".
  // Step A2 (an average rate from a rule, a part of a table): a side may also use what a whole part of the target comes to
  // (18 − 3 in ((4² + 2) − (1² + 2))/(4 − 1), 14/40 in 14/(14 + 26)) when it is itself worth a whole part; and a function
  // value (`fn`: "f(4) = 18", "f(1) = 1² + 2") is side work when it is worth a whole part. storyGivens / storyGivensLine:
  // on a target written as b² − 4ac or −b/(2a), a line that names a, b or c is side work when it is right.
  var SIDE_MAX_TERMS = 10;
  function sideNum(n) {
    try { var x = n.compile().evaluate({}); return typeof x === 'number' && isFinite(x) ? x : null; } catch (e) { return null; }
  }
  function sideIn(x, list) { return list.some(function (y) { return near(x, y, 1e-9); }); }
  // a term's name on such a line, as a student types it: "a₅ =", "a5 =", "a_{5} =" → "a_5 ="
  function seqName(line) {
    return String(line == null ? '' : line).replace(/^(\s*)a\s*_?\s*\{?\s*([\u2080-\u2089]{1,2}|\d{1,2})\s*\}?\s*=/i, function (all, sp, k) {
      return sp + 'a_' + k.replace(/[\u2080-\u2089]/g, function (c) { return String(c.charCodeAt(0) - 0x2080); }) + ' =';
    });
  }
  var SEQ_LABEL = /^\s*(?:d|r|a_\{?\d+\}?)\s*=/i;
  var FN_VALUE_LABEL = /^\s*[a-z]\s*\(\s*[-\u2212]?\s*[0-9.]+\s*\)\s*=/i;
  function storyGivens(P) {
    if (!(P && P.kind === 'expr' && P.numeric) || P.evaluate) return null;
    var s = normalize(String(P.body || '')).replace(/\s+/g, '').replace(/\*/g, ''), num = '\\((-?\\d+(?:\\.\\d+)?)\\)', m;
    if ((m = new RegExp('^' + num + '\\^2-4' + num + num + '$').exec(s))) return { b: Number(m[1]), a: Number(m[2]), c: Number(m[3]) };
    if ((m = new RegExp('^-' + num + '/\\(2\\(?(-?\\d+(?:\\.\\d+)?)\\)?\\)$').exec(s))) return { b: Number(m[1]), a: Number(m[2]) };
    return null;
  }
  // the verdict of a line of a, b, c values, or null when the line is no such line (or is the answer with a letter's name)
  function storyGivensLine(P, G0, s) {
    var G = parseGivens(s), k, n = 0, off = [], flips = true;
    if (!G) return null;
    for (k in G) if (G.hasOwnProperty(k)) { n++; if (G0.hasOwnProperty(k) && !near(G[k], G0[k], 1e-9)) { off.push(k); if (!near(G[k], -G0[k], 1e-9)) flips = false; } }
    if (!off.length) return { status: 'side', named: G };
    if (n === 1 && near(G[off[0]], sideNum(P.expr.node), 1e-9)) return null;
    return { status: 'wrong', named: G, tags: flips ? ['coefficient-sign'] : [] };
  }
  function storySide(P, L, trees, known, fn) {
    if (!(P && P.kind === 'expr' && P.numeric) || !L || (L.vars || []).length) return null;
    var lone = L.kind === 'expr', plainOps = true;
    if (!lone && (L.kind !== 'statement' || L.special || L.parts.length !== 1 || !isEquationOnly(L) || L.parts[0].sides.length < 2)) return null;
    // an expression with no "=" only adds, subtracts and multiplies the story's numbers ("9√3/9" on 9/√3 is a try at
    // the whole problem, never side work)
    if (lone) L.node.traverse(function (n) { if (n.isFunctionNode || (n.isOperatorNode && !/^(?:add|subtract|multiply|unaryMinus|unaryPlus)$/.test(n.fn))) plainOps = false; });
    if (!plainOps && !fn) return null;
    var nums = (known || []).slice(), vals = [], whole = [];   // whole: what each whole part of the target comes to
    // the values of every sum (or product) of two or more of the items: a running total over the subsets
    var combos = function (items, add) {
      if (items.length < 2 || items.length > SIDE_MAX_TERMS || items.some(function (x) { return x === null; })) return;
      for (var mask = 1; mask < (1 << items.length); mask++) {
        var count = 0, total = add ? 0 : 1;
        for (var k = 0; k < items.length; k++) if (mask & (1 << k)) { count++; total = add ? total + items[k] : total * items[k]; }
        if (count >= 2 && isFinite(total)) vals.push(total);
      }
    };
    (trees || []).forEach(function (root) {
      if (!root || !root.node) return;
      root.node.traverse(function (n, path, parent) {
        if (n.isConstantNode) { if (typeof n.value === 'number') nums.push(Math.abs(n.value)); return; }
        if (!n.isOperatorNode && !n.isFunctionNode) return;
        var x = sideNum(n);
        if (x !== null) { vals.push(x); if (n.isOperatorNode && n.fn !== 'unaryMinus') whole.push(x); }
        var pf = parent && parent.isOperatorNode ? parent.fn : null;
        if (n.isOperatorNode && (n.fn === 'add' || n.fn === 'subtract') && !/^(?:add|subtract|unaryMinus)$/.test(pf || '')) {
          var tv = signedTerms(n).map(function (t) { var v = sideNum(t.node); return v === null ? null : t.sign * v; });
          tv.forEach(function (v) { if (v !== null) vals.push(v); });   // one signed term: +6 for − 3(−2)
          combos(tv, true);
        } else if (n.isOperatorNode && n.fn === 'multiply' && pf !== 'multiply') {
          var fs = [];
          (function walk(m) { if (m.isOperatorNode && m.fn === 'multiply') m.args.forEach(walk); else fs.push(sideNum(m)); })(n);
          combos(fs, false);
        }
      });
    });
    var worked = 0, plain = 0;
    var sides = lone ? [L] : L.parts[0].sides;
    // a function value: every side is the same number, and a whole part of the target comes to it
    // ("d = 7", "r = 12/4 = 3", "a_5 = 324": a sequence's name, when the story's `uses` come to it, never a part of the target)
    if (fn === 'seq') return P.uses && sides.every(function (sd) { var y = sideNum(sd.node); return P.uses.some(function (u) { return near(sideNum(u.node), y, 1e-9); }); }) && (lone || stmtTruth(L, 0)) ? 'side' : null;
    if (fn) return sides.every(function (sd) { return sideIn(sideNum(sd.node), whole); }) && (lone || stmtTruth(L, 0)) ? 'side' : null;
    for (var i = 0; i < sides.length; i++) {
      var sn = strip(sides[i].node), x = sideNum(sides[i].node);
      if (x === null) return null;
      if (sn.isConstantNode || (sn.isOperatorNode && sn.fn === 'unaryMinus' && strip(sn.args[0]).isConstantNode)) { plain++; continue; }
      var own = true;
      var parts = sideIn(x, whole);
      sides[i].node.traverse(function (n) { if (n.isConstantNode && !sideIn(Math.abs(Number(n.value)), nums) && !(parts && sideIn(Math.abs(Number(n.value)), whole))) own = false; });
      if (!own || !sideIn(x, vals)) return null;
      worked++;
    }
    if (!worked) return null;
    if (lone || stmtTruth(L, 0)) return 'side';
    return worked === 1 && plain === sides.length - 1 ? 'false' : null;
  }

  function isZeroSide(ex) {
    var n = strip(ex.node);
    return ex.vars.length === 0 && n.isConstantNode && Number(n.value) === 0;
  }

  // Is e2 the expression e1, or e1 with its sign changed (x² + 4 for −x² − 4)?
  function sameUpToSign(e1, e2, v) {
    return sameExpr(e1, e2) || sameExpr(e1, nodeExpr(new math.OperatorNode('-', 'unaryMinus', [e2.node]), v));
  }

  // A claim that the expression can't be factored (primeClaim). Bare, it is about the problem, or about the
  // sums left in parentheses when the last correct line is already a product (2(x² + 4), then "prime").
  // With an expression in front, that expression says which (with its sign changed or not: "x² + 4 is prime"
  // after −(x² + 4)). True about the problem: the answer. True about what is left in parentheses: a side
  // note, and the product stays the answer. A product of the problem in front ("2(x² + 4) is prime") is
  // that product as the answer with a note about its sums: ok (j.product, not the "prime" answer) when they
  // can't be factored. False: a wrong line. When the engine can't tell (degree 4 and up, decimals), the
  // line can't be checked yet.
  function judgePrimeLine(P, L, lastOk) {
    var v = P.variable;
    var parts = lastOk && lastOk.kind === 'expr' && isFactored(lastOk.node) ?
      sumFactors(lastOk.node, []).map(function (n) { return nodeExpr(n, v); }) : [];
    var list = null, product = false;
    if (L.of) {
      if (sameExpr(P.expr, L.of) && isFactored(L.of.node) && sumFactors(L.of.node, []).length) {
        list = sumFactors(L.of.node, []).map(function (n) { return nodeExpr(n, v); });
        product = true;
      } else if (!sameExpr(P.expr, L.of)) {
        if (parts.some(function (f) { return sameUpToSign(f, L.of, v); })) list = [L.of];
        else if (!sameUpToSign(P.expr, L.of, v)) return { status: 'wrong', reason: 'not-equivalent', as: L.of };
      }
    } else if (parts.length) list = parts;
    var truth = list ? true : P.prime;
    if (list) {
      list.forEach(function (ex) {
        var t = isPrimeZ(exprPoly(ex));
        if (t === null) truth = null;
        else if (!t && truth !== null) truth = false;
      });
    }
    if (truth == null) return withMsg({ status: 'unreadable', reason: 'operator' }, 'err-operator');
    if (!truth) return { status: 'wrong', reason: 'not-prime', as: L };
    if (product) return { status: 'ok', as: L.of, product: true };
    return list ? { status: 'side', note: 'side calculation' } : { status: 'ok', as: L };
  }

  function judgeStatementLine(P, L, lastFull, isLast) {
    if (L.kind === 'expr') {
      if (L.vars.length === 0) {
        if (isLast) {
          var asAnswer = parseLine(P.variable + ' = ' + L.normalized);
          if (!asAnswer.error) {
            var j = judgeStatementLine(P, asAnswer, lastFull, false);
            j.as = asAnswer; j.readAs = P.variable + ' = ' + L.normalized;
            return j;
          }
        }
        return { status: 'side', note: 'side calculation' };
      }
      var pool = sidesOf(lastFull).concat(sidesOf(P.stmt));
      for (var i = 0; i < pool.length; i++) if (sameExpr(pool[i], L)) return { status: 'side', note: 'one side worked separately' };
      return withMsg({ status: 'unreadable', reason: 'one-side' }, 'err-one-side');
    }
    // Lines are compared on the problem's domain: its excluded values are left out (checkExcluded looks
    // at them in the final answer).
    var none = !!(P.set && P.set.none), holes = P.holes || [];
    // A square root of a negative number in a quadratic with no real roots: the problem's complex roots
    // decide (complexAgrees), not the gap rule below.
    var cx = !L.special && complexLine(P, L);
    if (!L.special && L.vars.length === 0) {
      if (hasNeq(L) && !stmtTruth(L, 0)) return { status: 'wrong', reason: 'false-arithmetic', as: L };   // 5 ≠ 5
      if (sameSet(P.stmt, L, holes)) {
        if (cx) return complexAgrees(P, L) ? { status: 'ok', as: L } : { status: 'wrong', reason: 'false-arithmetic', as: L };
        // A false number line matches a problem with no solution. It shows that only when the x terms
        // cancelled in the line before, and only if it keeps that line's gap (6 = 5 from 2x + 6 = 2x + 5,
        // not 6 = 4). Other lines whose sides aren't real numbers (√(−4)) are left as they are.
        if (!none || stmtTruth(L, 0) || !realSides(L)) return { status: 'ok', as: L };
        var step = gapStepPieces(lastFull, L, P);
        // Where the x terms never cancelled, a false number line is false arithmetic only in a quadratic with
        // no real roots (9 − 40 = 31); in other problems (abs(x) = −2, x⁴ + 4 = 0) it is left as it was.
        if (step === 'not-cancelled') return complexRoots(P) ? { status: 'wrong', reason: 'false-arithmetic', as: L } : { status: 'ok', as: L };
        if (step === 'changed') return { status: 'wrong', reason: 'gap-changed', as: L };
        return { status: 'ok', as: L };
      }
      if (stmtTruth(L, 0)) return { status: 'side', note: 'side calculation' };
      // a check that divides by 0 (an excluded value put back into the problem) is a side calculation
      if (holes.length && !realSides(L)) return { status: 'side', note: 'side calculation', zeroCheck: true };
      return { status: 'wrong', reason: 'false-arithmetic', as: L };
    }
    // x = 4/0 or x = 1e309: its set is empty, the same as "no solution", but the line names no number (a slip, not a step)
    if (!L.special && undefinedSide(L)) return { status: 'wrong', reason: 'undefined-value', as: L };
    if (sameSet(P.stmt, L, holes)) {
      if (cx) return complexAgrees(P, L) ? { status: 'ok', as: L } : { status: 'wrong', reason: 'changes-solutions', as: L };
      if (none && gapStep(lastFull, L, P) === 'changed') return { status: 'wrong', reason: 'gap-changed', as: L };
      return { status: 'ok', as: L };
    }
    if (isRestriction(L, P)) return { status: 'side', note: 'side calculation' };
    var ro = runOn(P, L);
    if (ro) return { status: 'wrong', reason: 'run-on', as: L, runOn: ro };
    return { status: 'wrong', reason: 'changes-solutions', as: L };
  }

  function kindCheck(P, lines, opts) {
    if (P.kind === 'graph') return checkGraph(P, lines);
    if (P.kind === 'data') return checkData(P, lines, opts);
    return checkExpWrite(P, lines, opts);
  }
  // Only an equation with one = (an inequality's swap must flip its sign, so it is never swapped here), only a line the
  // kind's own reader calls unreadable, and only when the swapped line reads. The line keeps its raw text.
  function swapRetry(P, lineTexts, opts) {
    var lines = lineTexts.slice(), R = kindCheck(P, lines, opts);
    for (var tries = 0; tries < 6 && R && R.ok && R.firstUnreadable >= 0 && R.firstWrong < 0; tries++) {
      var k = R.firstUnreadable, t = String(lines[k] == null ? '' : lines[k]);
      // one = or one ≈ (both read the same either way round), and no other relation
      var rel = (t.match(/=/g) || []).length === 1 && t.indexOf('\u2248') < 0 ? '=' : (t.match(/\u2248/g) || []).length === 1 && t.indexOf('=') < 0 ? '\u2248' : null;
      if (t !== lineTexts[k] || !rel || /[<>\u2264\u2265\u2260!]/.test(t)) break;
      var halves = t.split(rel);
      if (!/\S/.test(halves[0]) || !/\S/.test(halves[1])) break;
      var trial = lines.slice();
      trial[k] = halves[1].replace(/^\s+|\s+$/g, '') + ' ' + rel + ' ' + halves[0].replace(/^\s+|\s+$/g, '');
      var R2 = kindCheck(P, trial, opts);
      if (!R2 || !R2.ok || !R2.lines[k] || R2.lines[k].status === 'unreadable') break;
      R2.lines[k].raw = lineTexts[k];
      R2.lines[k].readAs = trial[k];
      // a function's rule written y = … asked for (expwrite): a swapped last line is right but not finished
      var lastK = -1;
      for (var q = 0; q < lineTexts.length; q++) if (normalize(lineTexts[q])) lastK = q;
      if (P.kind === 'expwrite' && k === lastK && R2.state === 'complete') {
        var swn = swapName(lineTexts[k]);
        if (swn) { R2.state = 'incomplete'; withMsg(R2, 'fin-swap', { v: swn.name }); }
      }
      lines = trial; R = R2;
    }
    if (R && R.ok && R.lines) R.lines.forEach(function (r, i) { if (i < lineTexts.length) r.raw = lineTexts[i]; });
    return R;
  }

  // A named form written with its sides swapped as the last line (3x + 12 = g(x), (x − 2)² + 13 = m(x), 7(6)^x = y):
  // the line is right and the work is not finished, but the nudge says what is left, never "simplify more" (Simplify
  // review K14, part 3): fin-swap, with the name as the student wrote it (never a value).
  var SWAP_NAME = /^\s*([a-z](?:\s*\(\s*[a-z]\s*\))?|[a-z]_\{?[a-z0-9]+\}?)\s*$/i;
  function swapName(raw) {
    var t = String(raw == null ? '' : raw);
    if ((t.match(/=/g) || []).length !== 1 || /[<>\u2264\u2265\u2260!]/.test(t)) return null;
    var halves = t.split('='), m = SWAP_NAME.exec(halves[1]);
    if (!m || SWAP_NAME.test(halves[0]) || !/\S/.test(halves[0])) return null;
    return { name: m[1].replace(/\s+/g, ''), swapped: m[1].replace(/^\s+|\s+$/g, '') + ' = ' + halves[0].replace(/^\s+|\s+$/g, '') };
  }
  // A function's value written with its sides swapped (6 = f(3) for "find f(3)"): a value, not a named form, so the
  // line is read as its twin f(3) = 6 and gets the twin's status (Simplify review K14, part 3)
  var SWAP_VALUE = /^\s*([a-z]\s*\(\s*[-+]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+)?\s*\))\s*$/i;
  function swapValue(raw) {
    var t = String(raw == null ? '' : raw);
    if ((t.match(/=/g) || []).length !== 1 || /[<>\u2264\u2265\u2260!]/.test(t)) return null;
    var halves = t.split('='), m = SWAP_VALUE.exec(halves[1]);
    if (!m || SWAP_VALUE.test(halves[0]) || /[a-z]\s*\(/i.test(halves[0]) || !/\S/.test(halves[0])) return null;
    return m[1].replace(/^\s+|\s+$/g, '') + ' = ' + halves[0].replace(/^\s+|\s+$/g, '');
  }
  function swapNudge(P, lineTexts, R, recheck) {
    if (!R || !R.ok || R.state !== 'incomplete' || R.firstWrong >= 0 || R.firstUnreadable >= 0) return R;
    var last = -1;
    for (var i = 0; i < lineTexts.length; i++) if (normalize(lineTexts[i])) last = i;
    if (last < 0) return R;
    if (P && P.kind === 'func' && P.mode === 'evaluate') {
      var sv = swapValue(lineTexts[last]);
      if (sv) {
        var tv = lineTexts.slice(); tv[last] = sv;
        var Rv = null;
        try { Rv = recheck(tv); } catch (e0) { Rv = null; }
        if (Rv && Rv.ok && Rv.state === 'complete') {
          if (Rv.lines) Rv.lines.forEach(function (r, j) { if (j < lineTexts.length) { r.raw = lineTexts[j]; r.normalized = normalize(lineTexts[j]); } });
          return Rv;
        }
      }
    }
    var sw = swapName(lineTexts[last]);
    if (!sw) return R;
    var trial = lineTexts.slice(); trial[last] = sw.swapped;
    var R2 = null;
    try { R2 = recheck(trial); } catch (e) { R2 = null; }
    if (R2 && R2.ok && R2.state === 'complete') withMsg(R, 'fin-swap', { v: sw.name });
    return R;
  }

  // The pieces of a line split at its top-level commas (none inside parentheses or brackets), or null with fewer than 2.
  function topCommaPieces(t) {
    var out = [], depth = 0, start = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i);
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') depth--;
      else if ((c === ',' || c === ';') && depth === 0) { out.push(t.slice(start, i)); start = i + 1; }
    }
    out.push(t.slice(start));
    return out.length >= 2 ? out : null;
  }
  // A comma chain of steps on a one-letter equation or inequality (Simplify review K14, part 2): every piece is a
  // statement in the problem's letter with the problem's whole solution set, so the line is steps in order: its last
  // piece's text. null otherwise (a list of answers, a guess list, a system's pair, coefficients, a decimal comma).
  function commaChainLast(P, raw) {
    if (!P || P.kind !== 'statement' || !P.stmt) return null;
    var pieces = topCommaPieces(String(raw == null ? '' : raw));
    if (!pieces) return null;
    for (var k = 0; k < pieces.length; k++) {
      if (!/\S/.test(pieces[k])) return null;
      var L = parseLine(pieces[k], P.variable);
      if (L.error || L.kind !== 'statement' || L.special || !L.vars.length || varProblem(L, P.variable)) return null;
      if (!sameSet(P.stmt, L, P.holes || [])) return null;
    }
    return pieces[pieces.length - 1].replace(/^\s+|\s+$/g, '');
  }

  // A true side line with a letter (Simplify review K14, part 1): 3x − 5x = −2x from 3x + 8 − 5x = 2, 3x + 5x = 8x from
  // Simplify 3x + 5 + 5x. Read as a side calculation, as a true number line already is, only when: the line is one
  // equation true for every value of the letter; its left side is, as written, two or more of the terms of ONE side of
  // the last correct line (or of the problem); and its right side has fewer terms.
  // The caller asks only where the line would be wrong today, never on Evaluate, a system or a story's model line.
  function termKeys(node) {
    return signedTerms(node).map(function (t) {
      var txt = t.node.toString().replace(/\s+/g, ''), sg = t.sign;
      if (txt.charAt(0) === '-') { sg = -sg; txt = txt.slice(1); }   // -2x^2 read as (−2)·x²: the same written term
      return (sg < 0 ? '-' : '+') + txt;
    });
  }
  function letterSideLine(P, L, sources) {
    if (!L || L.kind !== 'statement' || L.special || L.parts.length !== 1 || !L.vars.length) return false;
    var ch = L.parts[0];
    if (ch.sides.length !== 2 || ch.ops[0] !== '=') return false;
    var left = ch.sides[0], right = ch.sides[1];
    if (!sameExpr(left, right)) return false;
    var lk = termKeys(left.node), rk = termKeys(right.node);
    // two or more written terms on the left, fewer on the right (a group on the left, 2(x + 3) = 2x + 6, is left out on
    // purpose: resolved K14 part 1)
    if (lk.length < 2 || rk.length >= lk.length) return false;
    // on a problem with no solution or every number (2(x + 3) = 2x + 5), an identity can be the slip itself
    // (2(x + 3) = 2x + 6), so only part of a side may be worked on a side line there, never a whole side
    var special = P.kind === 'statement' && P.set && (P.set.none || P.set.all || P.set.allBut);
    for (var s = 0; s < sources.length; s++) {
      var src = sources[s];
      if (!src || !src.node) continue;
      var pool = termKeys(src.node), fits = true;
      if (special && lk.length >= pool.length) continue;
      for (var i = 0; i < lk.length && fits; i++) {
        var at = pool.indexOf(lk[i]);
        // the first term may be written without its + (a leading term), and a leading − term matches a − term
        if (at < 0 && i === 0 && lk[i].charAt(0) === '+') at = pool.indexOf('-' + lk[i].slice(1)) >= 0 ? -1 : pool.indexOf(lk[i]);
        if (at < 0) fits = false; else pool.splice(at, 1);
      }
      if (fits) return true;
    }
    return false;
  }
  // A false side line on a Simplify problem (3x − 5x = 2x for 3x − 5x + 4): the line the student would have written
  // with that side's work put in (2x + 4), so the slip is named as on that line (combine-sign), never "other"
  // (Simplify review K14, part 1). Same shape as letterSideLine: two or more written terms of the source on the left,
  // fewer on the right; null otherwise.
  function falseSideLine(P, L, sources) {
    if (!P || P.kind !== 'expr' || P.evaluate || !L || L.kind !== 'statement' || L.special || L.parts.length !== 1 || !L.vars.length) return null;
    var ch = L.parts[0];
    if (ch.sides.length !== 2 || ch.ops[0] !== '=') return null;
    var left = ch.sides[0], right = ch.sides[1];
    if (sameExpr(left, right)) return null;
    var lk = termKeys(left.node), rk = termKeys(right.node);
    if (lk.length < 2 || !rk.length || rk.length >= lk.length) return null;
    for (var s = 0; s < sources.length; s++) {
      var src = sources[s];
      if (!src || !src.node) continue;
      var pool = termKeys(src.node), fits = true;
      for (var i = 0; i < lk.length && fits; i++) {
        var at = pool.indexOf(lk[i]);
        if (at < 0) fits = false; else pool.splice(at, 1);
      }
      if (!fits) continue;
      var text = rk.concat(pool).join(' ').replace(/^\+/, '').replace(/ ([+-])/g, ' $1 ').replace(/([+-]) {2}/g, '$1 ');
      var V = parseExpr(text);
      return V && !V.error ? V : null;
    }
    return null;
  }
  function sideSources(P, lastOk, lastFull) {
    if (P.kind === 'expr') return [lastOk && lastOk.kind === 'expr' ? lastOk : P.expr, P.expr];
    var out = [];
    [lastFull, P.stmt].forEach(function (S) {
      if (S && S.kind === 'statement' && !S.special && S.parts.length === 1) out = out.concat(S.parts[0].sides);
    });
    return out;
  }

  // A run-on chain of = signs (3x = 18 = 6, 5x = 43 − 8 = 35 = x = 7): its first link is a correct step, but a later
  // link joins two things that aren't equal. Not a slip in solving: the steps belong on their own lines. Gives the
  // first link that doesn't hold (its two sides as written), or null when the line isn't such a chain.
  function runOn(P, L) {
    if (!P.stmt || L.special || L.parts.length !== 1) return null;
    var ch = L.parts[0];
    if (ch.sides.length < 3 || ch.ops.some(function (o) { return o !== '='; })) return null;
    var link = function (k) { return parseLine(ch.sides[k].text + ' = ' + ch.sides[k + 1].text); };
    var holds = function (S) {
      if (!S || S.error || S.kind !== 'statement' || S.special) return false;
      return S.vars.length === 0 ? stmtTruth(S, 0) : sameSet(P.stmt, S, P.holes || []);
    };
    var first = link(0);
    if (!first || first.error || first.kind !== 'statement' || first.vars.length === 0 || !holds(first)) return null;
    for (var k = 1; k < ch.sides.length - 1; k++) {
      if (!holds(link(k))) return { a: ch.sides[k].text, b: ch.sides[k + 1].text };
    }
    return null;
  }

  // "x ≠ 2" or "x − 2 ≠ 0" written as a note (usually on line 1): every piece is false only at the
  // problem's excluded values. "All real numbers except 2" is always an answer, never a note.
  function isRestriction(L, P) {
    if (!onlyNeq(L) || L.allExcept || !P.holes || !P.holes.length) return false;
    return L.parts.every(function (c) {
      var roots = chainCrit(c);
      if (!roots.length || !roots.every(function (r) { return nearAny(r, P.holes); })) return false;
      return testPoints(roots).every(function (x) { return nearAny(x, roots) || chainTruth(c, x); });
    });
  }

  // ------------------------------------------------- written terms (for the pictures)
  // terms(input) splits a line into its terms as the student wrote them, without combining like terms:
  // each term's number (an exact fraction {n, d}), letter and power, and the parentheses it sits in. The
  // visual models (algebra tiles, term groups, number line) are all drawn from this one structure, so a
  // picture can't show something other than what was written. It only reads lines: check() never uses it.
  //
  // input: the text of a line, or a line from check() (its normalized text is used).
  // Positions (start, end) are indexes into the normalized text, which check() returns as line.normalized
  // (normalize() turns − into -, x( into x*(, ½ into (1/2), 0x into 0*x).
  //
  // When the line can be read:
  //   { ok: true, version: 1, kind: 'expr' | 'equation' | 'inequality', normalized, variables: ['x'], ops: ['='],
  //     sides: [{ start, end, terms: [term], groups: [group], likes: [like] }] }
  //   term:  { id: 't0.3', group: 'g0.1' | null, like: 'x^2' | 'x' | '1' | 'n' | 'x^3' ..., variable, power,
  //            coef: {n, d}    the number as written inside its group, with its own sign,
  //            value: {n, d}   coef times the group's factor (what the term is once the parentheses are opened),
  //            text, start, end (with its own + or − in front), written: 'integer' | 'decimal' | 'fraction', notes }
  //   group: { id: 'g0.1', parent: null, paren, sign: 1 | -1, multiplier: {n, d}, factor: {n, d} (sign × multiplier),
  //            divided, start, end (with the sign in front), open, close (where its parentheses are, -1 when none), termIds,
  //            numbers: [{ q: {n, d}, den, written, start, end }] }: the numbers written next to its parentheses, as
  //            written and in written order (den: it divides). 4(x + 1)/2 has 4 and 2 (den): multiplier 2, but the
  //            pictures say it as written. A minus in front of the first number is the group's sign, not part of it.
  //   like:  { like, variable, power, termIds, total: {n, d} }: one per kind of term, in first-appearance order
  // When it can't: { ok: false, reason, at: { start, end }, normalized, error? }, where reason is one of
  //   product-of-groups, letter-times-group, power-of-group, nested-groups, letter-in-denominator, divide-by-zero,
  //   exponent, two-letters-in-term, function, number, several-parts, words, not-equal, unreadable:<parse error>,
  //   empty, mismatch. It never throws (an unexpected error would come back as reason 'internal'; the tests make
  //   sure that never happens).
  //
  // How a line is read (always the way the engine itself reads it):
  //   - A term outside parentheses has group null. In 3 − 2x the 2x term has coef −2.
  //   - −(x + 2), k(x + 2), (x + 2)/k and a plain (x + 2) are groups. −3(x − 2) and 5 − 3(x − 2) have sign −1,
  //     multiplier 3, factor −3; (−3)(x − 2) has sign 1 and multiplier −3. 2(7) and 2(3x) are groups of one.
  //   - Subtracting is always a flip: x − (−3), x − (3) and x − −3 are groups of one with sign −1 (x − −3 has no
  //     parentheses: paren false). x + (−x) is a plain term with the note 'parentheses'.
  //   - 1/2x is (1/2)x, as the engine reads it. A fraction in its own parentheses, (1/2), is one number, because
  //     normalize writes ½ that way: −½ and x − ½ are plain terms. x·x and 2x·3 are stored by value (x², 6x) with a note.
  //   - Notes: coefficient-1 and coefficient-minus-1 (x, −x: no number written), double-sign (+ −3), parentheses
  //     ((−x)), letter-times-letter (x·x), number-times-number (2·3x), power-of-product ((2x)²), number-power (2²x),
  //     power-one (x^1), power-zero (x^0).
  //   - A group inside a group, two flips in a row (x − −(3)), a product of groups, x(…) and (…)² are refused.
  // Every term, every group and every side is checked against the engine's own evaluation at 6 points. If any
  // of them disagrees, the line is refused with reason 'mismatch', so a picture never disagrees with the symbols.

  var WT_SAFE = 9007199254740991;
  var WT_POINTS = [1.37, -2.11, 3.73, -0.59, 5.17, 0.83];
  var WT_NOTES = ['coefficient-1', 'coefficient-minus-1', 'double-sign', 'parentheses', 'letter-times-letter',
    'number-times-number', 'power-of-product', 'number-power', 'power-one', 'power-zero'];
  var wtOverflow = false;   // set when a number gets too big to keep exact; the line is then refused ('number')

  // exact fractions {n, d}, d > 0, in lowest terms
  function wtQ(n, d) {
    if (d < 0) { n = -n; d = -d; }
    if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0 || Math.abs(n) > WT_SAFE || d > WT_SAFE) { wtOverflow = true; return { n: 0, d: 1 }; }
    var g = gcd(n, d) || 1;
    return { n: (n / g) || 0, d: d / g };
  }
  function wtOne() { return { n: 1, d: 1 }; }
  function wtCopy(a) { return { n: a.n, d: a.d }; }
  function wtNeg(a) { return { n: -a.n || 0, d: a.d }; }
  function wtMul(a, b) { return wtQ(a.n * b.n, a.d * b.d); }
  function wtDiv(a, b) { return b.n === 0 ? null : wtQ(a.n * b.d, a.d * b.n); }
  // over the least common denominator, so 3x/7 + 5x/7 never multiplies 7 by 7; a product that isn't exact
  // in floating point (past 2^53) sets wtOverflow instead of rounding to a wrong sum
  function wtAdd(a, b) {
    var g = gcd(a.d, b.d) || 1, ka = b.d / g, kb = a.d / g, x = a.n * ka, y = b.n * kb;
    if (Math.abs(x) > WT_SAFE || Math.abs(y) > WT_SAFE || a.d * ka > WT_SAFE) { wtOverflow = true; return { n: 0, d: 1 }; }
    return wtQ(x + y, a.d * ka);
  }
  function wtPow(a, e) { var r = wtOne(); for (var i = 0; i < e; i++) r = wtMul(r, a); return r; }
  function wtVal(a) { return a.n / a.d; }
  // a number as written ("0.5", "12", ".25", "2.") as an exact fraction; null for 2e3 or more than 15 digits
  function wtNumber(t) {
    var m = /^(\d*)(?:\.(\d*))?$/.exec(t);
    if (!m || !/\d/.test(t)) return null;
    var frac = m[2] || '', digits = ((m[1] || '') + frac).replace(/^0+(?=\d)/, '');
    if (digits.length > 15) return null;
    return wtQ(parseInt(digits || '0', 10), Math.pow(10, frac.length));
  }

  function wtPrev(s, i) { i--; while (i >= 0 && s.charAt(i) === ' ') i--; return i; }
  function wtNext(s, i) { while (i < s.length && s.charAt(i) === ' ') i++; return i; }
  function wtIs(n, fn) { return !!n && n.isOperatorNode && n.fn === fn; }
  function wtPush(list, x) { if (list.indexOf(x) < 0) list.push(x); }

  // numbers and letters of a side in written order, paired with the math.js leaves (nodes carry no positions)
  function wtTokens(s, start, end) {
    var out = [], text = s.slice(start, end), re = /(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)|([a-z]+)|(\S)/g, m;
    while ((m = re.exec(text))) if (!m[3]) out.push({ text: m[0], num: !!m[1], start: start + m.index, end: start + m.index + m[0].length });
    return out;
  }
  function wtLeaves(n, out) {
    var i;
    if (n.isConstantNode || n.isSymbolNode) out.push(n);
    else if (n.isParenthesisNode) wtLeaves(n.content, out);
    else if (n.isOperatorNode) for (i = 0; i < n.args.length; i++) wtLeaves(n.args[i], out);
    else if (n.isFunctionNode) { out.push(n.fn); for (i = 0; i < n.args.length; i++) wtLeaves(n.args[i], out); }
    return out;
  }
  // span(node) -> { start, end, tok?, open?, close? } for every node of one side; st.bad is set when the text
  // around a node is not what the node says (a check on the pairing)
  function wtSpanner(s, node, start, end, st) {
    var toks = wtTokens(s, start, end), leaves = wtLeaves(node, []), seen = [], spans = [];
    if (toks.length !== leaves.length) return null;
    for (var i = 0; i < leaves.length; i++) {
      var lf = leaves[i], tk = toks[i];
      if (lf.isSymbolNode ? (tk.num || lf.name !== tk.text) : (!tk.num || Number(tk.text) !== lf.value)) return null;
    }
    function span(n) {
      var k = seen.indexOf(n);
      if (k >= 0) return spans[k];
      var r, li = leaves.indexOf(n);
      if (li >= 0) r = { start: toks[li].start, end: toks[li].end, tok: toks[li].text };
      else if (n.isParenthesisNode) {
        var inner = span(n.content), o = wtPrev(s, inner.start), c = wtNext(s, inner.end);
        if (s.charAt(o) !== '(' || s.charAt(c) !== ')') st.bad = true;
        r = { start: o, end: c + 1, open: o, close: c };
      } else if (n.isOperatorNode && n.args.length === 1) {
        var a = span(n.args[0]), p = wtPrev(s, a.start);
        if (s.charAt(p) !== (n.fn === 'unaryMinus' ? '-' : '+')) st.bad = true;
        r = { start: p, end: a.end };
      } else if (n.isOperatorNode) r = { start: span(n.args[0]).start, end: span(n.args[n.args.length - 1]).end };
      else if (n.isFunctionNode) {
        var close = wtNext(s, span(n.args[n.args.length - 1]).end);
        if (s.charAt(close) !== ')') st.bad = true;
        r = { start: span(n.fn).start, end: close + 1 };
      } else { st.bad = true; r = { start: start, end: end }; }
      seen.push(n); spans.push(r);
      return r;
    }
    return span;
  }

  // One written term (a monomial): { q, power, variable, notes, nums, letters, decimal, fraction } or { error, node }.
  // nums / letters count the numbers and letters multiplied together (2·3x has 2 numbers, x·x 2 letters).
  // error 'group' means a sum turned up inside the term; the caller names the reason.
  function wtMono(n, span) {
    var r, i;
    if (n.isParenthesisNode) {
      r = wtMono(n.content, span);
      if (!r.error) wtPush(r.notes, 'parentheses');
      return r;
    }
    if (n.isConstantNode) {
      var tok = span(n).tok, q = wtNumber(tok);
      if (!q) return { error: 'number', node: n };
      return { q: q, power: 0, variable: null, notes: [], nums: 1, letters: 0, decimal: tok.indexOf('.') >= 0, fraction: false };
    }
    if (n.isSymbolNode) {
      if (!/^[a-z]$/.test(n.name)) return { error: 'number', node: n };   // pi
      return { q: wtOne(), power: 1, variable: n.name, notes: [], nums: 0, letters: 1, decimal: false, fraction: false };
    }
    if (n.isFunctionNode) return { error: 'function', node: n };
    if (!n.isOperatorNode) return { error: 'number', node: n };
    if (n.fn === 'add' || n.fn === 'subtract') return { error: 'group', node: n };
    if (n.fn === 'unaryMinus' || n.fn === 'unaryPlus') {
      r = wtMono(n.args[0], span);
      if (!r.error && n.fn === 'unaryMinus') r.q = wtNeg(r.q);
      return r;
    }
    if (n.fn === 'pow') {
      if (isSum(n.args[0])) return { error: 'power-of-group', node: n };
      var e = strip(n.args[1]), ev = e.isConstantNode && Number.isInteger(e.value) ? e.value : null;
      if (ev === null || ev < 0 || ev > 30) return { error: 'exponent', node: n };
      var b = wtMono(n.args[0], span);
      if (b.error) return b.error === 'group' ? { error: 'power-of-group', node: n } : b;
      var base = strip(n.args[0]);
      r = { q: wtPow(b.q, ev), power: b.power * ev, variable: b.power * ev ? b.variable : null, notes: b.notes.slice(),
        nums: b.nums, letters: b.letters, decimal: b.decimal, fraction: b.fraction };
      if (b.power === 0) wtPush(r.notes, 'number-power');                 // 2^2 x
      else if (!base.isSymbolNode) wtPush(r.notes, 'power-of-product');   // (2x)^2, (-x)^2
      if (b.power > 0 && ev === 1) wtPush(r.notes, 'power-one');
      if (b.power > 0 && ev === 0) wtPush(r.notes, 'power-zero');
      return r;
    }
    if (n.fn === 'multiply') {
      r = { q: wtOne(), power: 0, variable: null, notes: [], nums: 0, letters: 0, decimal: false, fraction: false };
      var parts = [];
      for (i = 0; i < n.args.length; i++) {
        var f = wtMono(n.args[i], span);
        if (f.error === 'group') return { error: wtGroupReason(n), node: n };
        if (f.error) return f;
        parts.push(f);
      }
      for (i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (p.variable && r.variable && p.variable !== r.variable) return { error: 'two-letters-in-term', node: n };
        if (p.variable) r.variable = p.variable;
        r.q = wtMul(r.q, p.q); r.power += p.power; r.nums += p.nums; r.letters += p.letters;
        r.decimal = r.decimal || p.decimal; r.fraction = r.fraction || p.fraction;
        for (var k = 0; k < p.notes.length; k++) wtPush(r.notes, p.notes[k]);
      }
      return r;
    }
    if (n.fn === 'divide') {
      if (hasLetter(n.args[1])) return { error: 'letter-in-denominator', node: n };
      var top = wtMono(n.args[0], span), bot = top.error ? top : wtMono(n.args[1], span);
      if (top.error || bot.error) { var bad = top.error ? top : bot; return bad.error === 'group' ? { error: 'nested-groups', node: n } : bad; }
      var qq = wtDiv(top.q, bot.q);
      if (!qq) return { error: 'divide-by-zero', node: n };
      return { q: qq, power: top.power, variable: top.variable, notes: top.notes.concat(bot.notes.filter(function (x) { return top.notes.indexOf(x) < 0; })),
        nums: top.nums, letters: top.letters, decimal: top.decimal || bot.decimal, fraction: true };
    }
    return { error: 'number', node: n };
  }
  // why a product with a sum inside it can't be read as one term
  function wtGroupReason(n) {
    var fs = wtFactors(n, false, []), sums = 0, letters = 0;
    for (var i = 0; i < fs.length; i++) { if (wtGroupCore(fs[i].node)) sums++; else if (hasLetter(fs[i].node)) letters++; }
    return sums > 1 ? 'product-of-groups' : (letters ? 'letter-times-group' : 'nested-groups');
  }
  // a product or quotient as its factors, without going into parentheses: 2(x+1)/3 -> 2, (x+1), 3 (den)
  function wtFactors(n, den, out) {
    if ((wtIs(n, 'multiply') || wtIs(n, 'divide')) && n.args.length === 2) {
      wtFactors(n.args[0], den, out);
      wtFactors(n.args[1], n.fn === 'divide' ? !den : den, out);
    } else out.push({ node: n, den: den });
    return out;
  }
  // (x + 1) or −(x + 1): a sum in parentheses, with at most one sign in front
  function wtGroupCore(n) {
    var signs = 0, neg = false;
    while (wtIs(n, 'unaryMinus') || wtIs(n, 'unaryPlus')) { signs++; if (n.fn === 'unaryMinus') neg = !neg; n = n.args[0]; }
    return n.isParenthesisNode && isSum(n) ? { paren: n, neg: neg, signs: signs } : null;
  }
  // (1/2): a fraction of two whole numbers in its own parentheses is one number, not a group (normalize writes
  // ½ this way, so −½ and x − ½ are plain terms). ((1/2)) has parentheses of its own and can be a group.
  function wtFractionParen(n) {
    return !!n && n.isParenthesisNode && wtIs(n.content, 'divide') && strip(n.content.args[0]).isConstantNode && strip(n.content.args[1]).isConstantNode;
  }
  // the innermost of several parentheses around the same thing: ((x + 1)) -> (x + 1)
  function wtInnerParen(p) { while (p.content.isParenthesisNode) p = p.content; return p; }
  // how many minus signs a term starts with: −2x and −x² have 1, −−3 has 2 (not counting inside parentheses)
  function wtLeadMinus(n) {
    var c = 0;
    for (;;) {
      if (wtIs(n, 'unaryMinus')) { c++; n = n.args[0]; } else if (wtIs(n, 'unaryPlus')) n = n.args[0];
      else if ((wtIs(n, 'multiply') || wtIs(n, 'divide') || wtIs(n, 'pow')) && n.args.length === 2) n = n.args[0];
      else return c;
    }
  }
  // a term inside parentheses that is itself a group: (…), 2(3x), 2(x + 1)
  function wtGroupy(n) {
    if (n.isParenthesisNode && isSum(n)) return true;
    if (wtIs(n, 'unaryMinus') || wtIs(n, 'unaryPlus')) return wtGroupy(n.args[0]);
    if (wtIs(n, 'multiply') || wtIs(n, 'divide')) {
      return n.args.some(function (a) { return wtGroupy(a) || (a.isParenthesisNode && hasLetter(a)); });
    }
    return false;
  }
  // a number factor (no letter) as an exact fraction, and how it was written: { q, written } or { error, node }
  function wtNumberOf(n, span) {
    var m = wtMono(n, span);
    if (m.error) return m.error === 'group' ? { error: 'nested-groups', node: n } : m;
    return m.power ? { error: 'letter-times-group', node: n } : { q: m.q, written: m.fraction ? 'fraction' : (m.decimal ? 'decimal' : 'integer') };
  }

  // the value of node (times sign) at the check points equals the sum of the terms' numbers times x^power
  function wtAgrees(node, sign, list, useCoef, vars) {
    var code;
    try { code = node.compile(); } catch (e) { return false; }
    for (var t = 0; t < WT_POINTS.length; t++) {
      var scope = {}, i, want, got = 0;
      for (i = 0; i < vars.length; i++) scope[vars[i]] = WT_POINTS[(t + 2 * i) % WT_POINTS.length] + 0.31 * i;
      try { want = code.evaluate(scope); } catch (e2) { return false; }
      if (typeof want !== 'number' || !isFinite(want)) return false;
      for (i = 0; i < list.length; i++) {
        var x = list[i], q = useCoef ? x.coef : x.value;
        got += wtVal(q) * (x.power ? Math.pow(scope[x.variable], x.power) : 1);
      }
      if (!isFinite(got) || !near(sign * want, got, 1e-9)) return false;
    }
    return true;
  }

  // One side: its terms in written order, its groups and its kinds of terms. si: the side's number.
  function wtSide(s, ex, start, end, si, vars) {
    var st = { bad: false }, span = wtSpanner(s, ex.node, start, end, st);
    var whole = { start: start, end: end };
    if (!span) return { reason: 'mismatch', at: whole };
    var terms = [], groups = [], checks = [], fail = null;
    function stop(reason, n) { if (!fail) fail = { reason: reason, at: n ? { start: span(n).start, end: span(n).end } : whole }; }
    function opBefore(i, floor) { var k = wtPrev(s, i); return k >= floor && (s.charAt(k) === '+' || s.charAt(k) === '-') ? k : -1; }
    function addTerm(n, sign, opAt, g) {
      var m = wtMono(n, span);
      if (m.error) return stop(m.error === 'group' ? 'nested-groups' : m.error, m.node);
      var sp = span(n), from = opAt >= 0 ? opAt : sp.start, coef = sign < 0 ? wtNeg(m.q) : wtCopy(m.q), notes = m.notes.slice();
      if (m.letters > 1) wtPush(notes, 'letter-times-letter');
      if (m.nums > 1) wtPush(notes, 'number-times-number');
      if (m.variable && m.power && !m.nums && !m.fraction && notes.indexOf('power-of-product') < 0) wtPush(notes, coef.n < 0 ? 'coefficient-minus-1' : 'coefficient-1');
      if (opAt >= 0 && s.charAt(opAt) === '+' && wtLeadMinus(n) > 0) wtPush(notes, 'double-sign');
      notes.sort(function (a, b) { return WT_NOTES.indexOf(a) - WT_NOTES.indexOf(b); });
      var variable = m.power ? m.variable : null;
      var t = {
        id: 't' + si + '.' + terms.length, group: g ? g.id : null,
        like: variable ? (m.power === 1 ? variable : variable + '^' + m.power) : '1', variable: variable, power: m.power,
        coef: coef, value: g ? wtMul(coef, g.factor) : wtCopy(coef),
        text: s.slice(from, sp.end), start: from, end: sp.end,
        written: m.fraction ? 'fraction' : (m.decimal ? 'decimal' : 'integer'), notes: notes
      };
      terms.push(t);
      if (g) g.termIds.push(t.id);
      checks.push({ node: n, sign: sign, list: [t], useCoef: true });
    }
    // a group: content is what is inside it, sign / mult its sign and number, n the whole group as written
    // (with outerSign, the sign the walk had there), numbers the numbers written next to its parentheses,
    // open / close its parentheses (-1 when none)
    function addGroup(content, sign, mult, n, opAt, paren, numbers, open, close, outerSign) {
      var divided = numbers.some(function (k) { return k.den; });
      var g = {
        id: 'g' + si + '.' + groups.length, parent: null, paren: paren, sign: sign, multiplier: mult,
        factor: sign < 0 ? wtNeg(mult) : wtCopy(mult), divided: divided,
        start: opAt >= 0 ? opAt : span(n).start, end: span(n).end, open: open, close: close, termIds: [], numbers: numbers
      };
      groups.push(g);
      var first = terms.length, floor = open >= 0 ? open + 1 : span(content).start;
      (function inner(m, sg) {
        if (fail) return;
        if ((wtIs(m, 'add') || wtIs(m, 'subtract')) && m.args.length === 2) {
          inner(m.args[0], sg); inner(m.args[1], m.fn === 'add' ? sg : -sg); return;
        }
        // a group inside the group, or a flip inside it (3 − −x, 3 − (−x), −(3)): not read in this version
        var lead = wtLeadMinus(m);
        var paren = m.isParenthesisNode && !wtFractionParen(m), minusParen = wtIs(m, 'unaryMinus') && m.args[0].isParenthesisNode && !wtFractionParen(m.args[0]);
        if (wtGroupy(m) || lead > 1 || (sg < 0 && (lead > 0 || paren)) || minusParen) return stop('nested-groups', m);
        addTerm(m, sg, opBefore(span(m).start, floor), g);
      })(content, 1);
      checks.push({ node: n, sign: outerSign, list: terms.slice(first), useCoef: false });
    }
    // k(…), (…)/k, −(…)·k, and 2(7), 2(3x): fs are the factors of n, fs[gi] the one in parentheses
    function groupTimes(n, fs, gi, sign, opAt) {
      var gf = fs[gi], core = wtGroupCore(gf.node) || { paren: gf.node, neg: false, signs: 0 };
      if (gf.den) return stop(hasLetter(gf.node) ? 'letter-in-denominator' : 'nested-groups', n);
      if (core.signs > 1 || (core.neg && sign < 0)) return stop('nested-groups', n);
      var gsign = core.neg ? -sign : sign, mult = wtOne(), numbers = [];
      for (var i = 0; i < fs.length; i++) {
        if (i === gi) continue;
        var f = fs[i].node;
        if (hasLetter(f)) return stop(fs[i].den ? 'letter-in-denominator' : 'letter-times-group', n);
        // −3(x − 2): a minus on the first number is the group's sign, so it reads the same as 5 − 3(x − 2)
        if (i === 0 && sign > 0 && !core.neg && wtIs(f, 'unaryMinus')) { gsign = -1; f = f.args[0]; }
        var k = wtNumberOf(f, span), fsp = span(f);
        if (k.error) return stop(k.error, k.node);
        numbers.push({ q: wtCopy(k.q), den: !!fs[i].den, written: k.written, start: fsp.start, end: fsp.end });
        if (fs[i].den) {
          k.q = wtDiv(wtOne(), k.q);
          if (!k.q) return stop('divide-by-zero', n);
        }
        mult = wtMul(mult, k.q);
      }
      var p = wtInnerParen(core.paren), ps = span(p);
      addGroup(p.content, gsign, mult, n, opAt, true, numbers, ps.open, ps.close, sign);
    }
    (function walk(n, sign, opAt) {
      if (fail) return;
      var p, ps;
      if ((wtIs(n, 'add') || wtIs(n, 'subtract')) && n.args.length === 2) {
        walk(n.args[0], sign, opAt);
        walk(n.args[1], n.fn === 'add' ? sign : -sign, opBefore(span(n.args[1]).start, start));
        return;
      }
      if (wtIs(n, 'unaryPlus')) { walk(n.args[0], sign, opAt >= 0 ? opAt : span(n).start); return; }
      // −(x − 3), −(−x), −(3): a minus right before parentheses
      if (wtIs(n, 'unaryMinus') && n.args[0].isParenthesisNode && !wtFractionParen(n.args[0])) {
        if (sign < 0) return stop('nested-groups', n);   // x − −(3): two flips
        p = wtInnerParen(n.args[0]); ps = span(p);
        return addGroup(p.content, -1, wtOne(), n, opAt, true, [], ps.open, ps.close, sign);
      }
      // (x + 2) on its own, or after + or −
      if (n.isParenthesisNode && isSum(n)) {
        p = wtInnerParen(n); ps = span(p);
        return addGroup(p.content, sign, wtOne(), n, opAt, true, [], ps.open, ps.close, sign);
      }
      // x − (−3), x − (3x): one term in parentheses after a minus is a flip
      if (n.isParenthesisNode && sign < 0 && !wtFractionParen(n)) {
        p = wtInnerParen(n); ps = span(p);
        return addGroup(p.content, -1, wtOne(), n, opAt, true, [], ps.open, ps.close, sign);
      }
      if ((wtIs(n, 'multiply') || wtIs(n, 'divide')) && n.args.length === 2) {
        var fs = wtFactors(n, false, []), gi = -1, ng = 0, i;
        for (i = 0; i < fs.length; i++) if (wtGroupCore(fs[i].node)) { ng++; gi = i; }
        if (ng > 1) {
          for (i = 0; i < fs.length; i++) if (fs[i].den && hasLetter(fs[i].node)) return stop('letter-in-denominator', n);
          return stop('product-of-groups', n);
        }
        if (ng === 1) return groupTimes(n, fs, gi, sign, opAt);
        // a number times one term in parentheses, 2(7), 2(3x), (−3)(7): a group of one (k copies)
        var a = n.args[0], b = n.args[1];
        if (n.fn === 'multiply' && b.isParenthesisNode && !wtFractionParen(b) && !hasLetter(a)) return groupTimes(n, [{ node: a, den: false }, { node: b, den: false }], 1, sign, opAt);
        if (a.isParenthesisNode && !wtFractionParen(a) && !hasLetter(b)) return groupTimes(n, [{ node: a, den: false }, { node: b, den: n.fn === 'divide' }], 0, sign, opAt);
      }
      var lead = wtLeadMinus(n);
      if (lead > 1) return stop('nested-groups', n);   // −−x
      // x − −3, x − −2x: a minus before a term with its own minus is a flip (a group of one, no parentheses)
      if (sign < 0 && lead > 0) return addGroup(n, -1, wtOne(), n, opAt, false, [], -1, -1, sign);
      addTerm(n, sign, opAt, null);
    })(ex.node, 1, -1);
    if (fail) return fail;
    if (wtOverflow) return { reason: 'number', at: whole };
    if (st.bad) return { reason: 'mismatch', at: whole };
    checks.push({ node: ex.node, sign: 1, list: terms, useCoef: false });
    for (var c = 0; c < checks.length; c++) {
      if (!wtAgrees(checks[c].node, checks[c].sign, checks[c].list, checks[c].useCoef, vars)) return { reason: 'mismatch', at: whole };
    }
    var likes = [], keys = [];
    terms.forEach(function (t) {
      var k = keys.indexOf(t.like);
      if (k < 0) { keys.push(t.like); likes.push({ like: t.like, variable: t.variable, power: t.power, termIds: [], total: { n: 0, d: 1 } }); k = likes.length - 1; }
      likes[k].termIds.push(t.id);
      likes[k].total = wtAdd(likes[k].total, t.value);
    });
    // checked after the totals too: a total too big to keep exact is refused, never returned rounded
    if (wtOverflow) return { reason: 'number', at: whole };
    return { side: { start: start, end: end, terms: terms, groups: groups, likes: likes } };
  }

  function wtRead(s, L) {
    var whole = { start: 0, end: s.length };
    function no(reason, at, error) {
      var r = { ok: false, reason: reason, at: at || whole, normalized: s };
      if (error) r.error = error;
      return r;
    }
    if (L.kind === 'empty' || !s) return no('empty');
    if (L.kind === 'error') return no('unreadable:' + L.error, null, L.error);
    if (L.kind === 'statement') {
      if (L.special) return no('words');
      if (L.parts.length !== 1) return no('several-parts');
      if (L.parts[0].ops.indexOf('!=') >= 0) return no('not-equal');
    }
    var exs = L.kind === 'expr' ? [L] : L.parts[0].sides, ops = L.kind === 'expr' ? [] : L.parts[0].ops.slice();
    // where each side sits in the line (the same split parseChain makes)
    var bits = s.split(COMP_SPLIT), pos = 0, offs = [];
    for (var i = 0; i < bits.length; i++) {
      if (i % 2 === 0) {
        var lead = bits[i].length - bits[i].replace(/^\s+/, '').length;
        offs.push({ start: pos + lead, end: pos + lead + bits[i].trim().length });
      }
      pos += bits[i].length;
    }
    if (offs.length !== exs.length) return no('mismatch');
    var sides = [], letters = {};
    for (var k = 0; k < exs.length; k++) {
      wtOverflow = false;   // per side, so a refusal points at the side that overflowed
      var r = wtSide(s, exs[k], offs[k].start, offs[k].end, k, L.vars || exs[k].vars || []);
      if (!r.side) return no(r.reason, r.at);
      sides.push(r.side);
      r.side.terms.forEach(function (t) { if (t.variable) letters[t.variable] = true; });
    }
    return {
      ok: true, version: 1,
      kind: L.kind === 'expr' ? 'expr' : (ops.every(function (o) { return o === '='; }) ? 'equation' : 'inequality'),
      normalized: s, variables: Object.keys(letters).sort(), ops: ops, sides: sides
    };
  }

  function writtenTerms(input) {
    var s = '';
    try {
      if (input && typeof input === 'object') s = typeof input.normalized === 'string' ? input.normalized : normalize(input.raw);
      else s = normalize(input);
      return wtRead(s, s ? parseNormalized(s) : { kind: 'empty' });
    } catch (e) {
      return { ok: false, reason: 'internal', at: { start: 0, end: s.length }, normalized: s, error: String(e && e.message || e) };
    }
  }

  // ------------------------------------------------- lines the pictures write (explore mode)
  // rewrite(T, op): the next line after one picture action, built from a terms() result T (or a line's text).
  // Everything the action doesn't touch stays as the student wrote it: 3x + (−2x) -> 2x + (−x), 5 + −3 ->
  // 4 + −2, 3x+5-2x -> 2x+5-x. A term left with 0 copies is dropped, and a line with nothing left is "0".
  //   { type: 'zero-pair', a, b, count }  take count copies (1 when left out, or 'all') from term a and from term
  //       b: two terms of the same kind (like) with opposite signs, outside parentheses. A term that isn't a
  //       whole number only goes as a whole pair (0.5x and −0.5x together).
  //   { type: 'combine', ids }  add 2 or more terms of the same kind, outside parentheses, into one term written
  //       where the first of them was: 3x + 5 − 2x [t0.0, t0.2] -> x + 5.
  //   { type: 'group', order }  move the terms so each kind sits together: kinds in first-appearance order
  //       ('written', when left out) or highest power first ('power'), terms of a kind in written order:
  //       3x + 5 − 2x -> 3x − 2x + 5. Only lines without parentheses.
  // Returns { ok: true, text (for the line input, with − · ²), normalized, idMap: { old term id: new term id or
  //   null when it is gone }, changes: [{ from, to, before, after }], pairs (zero-pair: copies taken from each
  //   term), like }, or { ok: false, reason } with reason one of
  //   unreadable (T is not a line terms() could read), not-an-expression, unknown-op, no-such-term, too-few
  //   (combine with under 2 terms), same-term, in-group (a term inside parentheses, or group on a line with
  //   parentheses), not-like, zero-term, same-sign, not-whole, count, written-form (a term left with fewer copies
  //   isn't written as digits then letters, as in 2x·3, 3x·x, (2x)², 2²x, x·3, 2.0x), double-sign (the new line
  //   would start with two signs: x − −3 − x), already (group: nothing moves), number (too big to keep exact),
  //   mismatch (the self-check below failed).
  // It checks itself: the new line must have the same value as the old one (sameExpr), read back with terms()
  // to exactly the terms it meant to write, and its text must normalize back to it; else reason 'mismatch'. The
  // page still judges every line written this way with check(), like a typed line. check() never uses this.
  var WR_SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
  var WR_DIGITS = /^([+-]\s*)?(\(\s*)?([+-]\s*)?(\d+)(?![\d.\/])/;
  var WR_KEEP = ['coefficient-1', 'coefficient-minus-1', 'double-sign', 'parentheses', 'power-one', 'power-zero'];

  function wrPretty(s) {
    return String(s).replace(/\*/g, '·').replace(/\^(\d+)/g, function (m, d) {
      var out = '';
      for (var i = 0; i < d.length; i++) out += WR_SUP[+d.charAt(i)];
      return out;
    }).replace(/-/g, '−');
  }
  function wrNo(reason) { return { ok: false, reason: reason }; }
  function wrSameQ(a, b) { return a.n === b.n && a.d === b.d; }
  // how a term starts: { first: it starts the line, sign: '+' | '-' | '', gap: the spaces after the sign };
  // null for a later term with no sign in front (not seen in lines terms() reads)
  function wrLead(t, side) {
    var m = /^([+-])(\s*)/.exec(t.text);
    if (t.start === side.start) return { first: true, sign: m ? m[1] : '', gap: m ? m[2] : '' };
    return m ? { first: false, sign: m[1], gap: m[2] } : null;
  }
  // a term's number and letters, no sign, written fresh: 3x, x, x^2, 7, (3/4)x, 3/4, 0.75x
  function wrBody(q, t, written) {
    var n = Math.abs(q.n), num, lp = !t.power ? '' : (t.power === 1 ? t.variable : t.variable + '^' + t.power);
    if (q.d === 1) num = String(n);
    else if (written === 'decimal') num = String(n / q.d);
    else num = lp ? '(' + n + '/' + q.d + ')' : n + '/' + q.d;
    if (!lp) return num;
    return n === 1 && q.d === 1 ? lp : num + lp;
  }
  // term t with k copies instead of its own: its digits changed, the rest as written ("- 3x" -> "- 2x",
  // "+ (-3x)" -> "+ (-x)", "+ -3" -> "+ -2"); null when k is 0; false when it isn't written as digits then letters
  function wrWithCount(t, k) {
    if (k === 0) return null;
    if (t.written !== 'integer' || t.coef.d !== 1) return false;
    for (var i = 0; i < t.notes.length; i++) if (WR_KEEP.indexOf(t.notes[i]) < 0) return false;
    var m = WR_DIGITS.exec(t.text);
    if (!m) return false;
    var at = m[0].length - m[4].length, rest = t.text.slice(m[0].length), digits = String(k);
    if (t.variable && k === 1) { digits = ''; rest = rest.replace(/^\s*\*?\s*/, ''); }
    return t.text.slice(0, at) + digits + rest;
  }
  // the side's new text from edits [{ start, end, text | null (removed) }] (no overlaps), tidied where it now
  // starts ("+ 5" -> "5", "- x" -> "-x", nothing left -> "0"); false when it would start with two signs
  function wrSplice(s, side, edits) {
    var out = s.slice(side.start, side.end), base = side.start, es = edits.slice();
    es.sort(function (a, b) { return b.start - a.start; });
    for (var i = 0; i < es.length; i++) out = out.slice(0, es[i].start - base) + (es[i].text || '') + out.slice(es[i].end - base);
    out = out.replace(/\s+/g, ' ').replace(/^ | $/g, '');
    if (/^-\s*[+-]/.test(out)) return false;
    return out.replace(/^\+\s*/, '').replace(/^-\s+/, '-') || '0';
  }
  // the new line, checked: want lists the terms it must read back to, in written order:
  // [{ from: old term id, like, value, loose: outside parentheses }]
  function wrFinish(T, sideText, want, changes, extra) {
    var s = T.normalized, side = T.sides[0], text = s.slice(0, side.start) + sideText + s.slice(side.end);
    var bad = { ok: false, reason: 'mismatch', tried: text }, i;
    if (normalize(text) !== text) return bad;
    var a = parseLine(s), b = parseLine(text);
    if (a.kind !== 'expr' || b.kind !== 'expr' || !sameExpr(a, b)) return bad;
    var T2 = writtenTerms(text);
    if (!T2.ok || T2.kind !== 'expr') return bad;
    var got = sideText === '0' && !want.length ? [] : T2.sides[0].terms;   // "0": nothing left (not a 0 the student wrote)
    if (got.length !== want.length) return bad;
    var idMap = {};
    for (i = 0; i < side.terms.length; i++) idMap[side.terms[i].id] = null;
    for (i = 0; i < want.length; i++) {
      var w = want[i], t = got[i];
      if (t.like !== w.like || !wrSameQ(t.value, w.value) || (t.group === null) !== w.loose) return bad;
      idMap[w.from] = t.id;
    }
    var pretty = wrPretty(text);
    if (normalize(pretty) !== text) pretty = text;
    for (i = 0; i < changes.length; i++) changes[i].to = idMap[changes[i].from];
    var r = { ok: true, text: pretty, normalized: text, idMap: idMap, changes: changes };
    for (var k in extra) if (extra.hasOwnProperty(k)) r[k] = extra[k];
    return r;
  }
  function wrTerm(side, id) {
    for (var i = 0; i < side.terms.length; i++) if (side.terms[i].id === id) return side.terms[i];
    return null;
  }
  function wrKeep(t) { return { from: t.id, like: t.like, value: t.value, loose: t.group === null }; }

  function wrZeroPair(T, op) {
    var side = T.sides[0], a = wrTerm(side, op.a), b = wrTerm(side, op.b);
    if (!a || !b) return wrNo('no-such-term');
    if (a === b) return wrNo('same-term');
    if (a.group || b.group) return wrNo('in-group');
    if (a.like !== b.like) return wrNo('not-like');
    if (a.value.n === 0 || b.value.n === 0) return wrNo('zero-term');
    if ((a.value.n < 0) === (b.value.n < 0)) return wrNo('same-sign');
    var count = op.count == null ? 1 : op.count, n, most = Math.min(Math.abs(a.value.n), Math.abs(b.value.n));
    if (a.value.d !== 1 || b.value.d !== 1) {
      if (a.value.n !== -b.value.n || a.value.d !== b.value.d) return wrNo('not-whole');
      if (count !== 1 && count !== 'all') return wrNo('count');
      n = null;   // the whole pair at once
    } else {
      n = count === 'all' ? most : count;
      if (typeof n !== 'number' || n !== Math.floor(n) || n < 1 || n > most) return wrNo('count');
    }
    var edits = [], changes = [], left = {}, pair = [a, b], i;
    for (i = 0; i < 2; i++) {
      var t = pair[i], k = n === null ? 0 : Math.abs(t.value.n) - n, nt = wrWithCount(t, k);
      if (nt === false) return wrNo('written-form');
      left[t.id] = k;
      edits.push({ start: t.start, end: t.end, text: nt });
      changes.push({ from: t.id, before: wrPretty(t.text), after: nt === null ? null : wrPretty(nt) });
    }
    var sideText = wrSplice(T.normalized, side, edits);
    if (sideText === false) return wrNo('double-sign');
    var want = [];
    side.terms.forEach(function (t) {
      if (!(t.id in left)) want.push(wrKeep(t));
      else if (left[t.id] > 0) want.push({ from: t.id, like: t.like, value: wtQ(t.value.n < 0 ? -left[t.id] : left[t.id], 1), loose: true });
    });
    return wrFinish(T, sideText, want, changes, { pairs: n === null ? 1 : n, like: a.like });
  }

  function wrCombine(T, op) {
    var side = T.sides[0], ids = op.ids, ts = [], i;
    if (!ids || typeof ids.length !== 'number' || typeof ids === 'string') return wrNo('unknown-op');
    for (i = 0; i < ids.length; i++) {
      var t = wrTerm(side, ids[i]);
      if (!t) return wrNo('no-such-term');
      if (ts.indexOf(t) >= 0) return wrNo('same-term');
      ts.push(t);
    }
    if (ts.length < 2) return wrNo('too-few');
    for (i = 0; i < ts.length; i++) if (ts[i].group) return wrNo('in-group');
    for (i = 1; i < ts.length; i++) if (ts[i].like !== ts[0].like) return wrNo('not-like');
    ts.sort(function (x, y) { return x.start - y.start; });
    var total = { n: 0, d: 1 }, written = 'integer';
    wtOverflow = false;
    for (i = 0; i < ts.length; i++) {
      total = wtAdd(total, ts[i].value);
      if (ts[i].written === 'fraction') written = 'fraction';
      else if (ts[i].written === 'decimal' && written === 'integer') written = 'decimal';
    }
    if (wtOverflow) { wtOverflow = false; return wrNo('number'); }
    var first = ts[0], lead = wrLead(first, side);
    if (!lead) return wrNo('written-form');
    var body = wrBody(total, first, written), nt = null;
    if (total.n !== 0) nt = lead.first ? (total.n < 0 ? '-' : '') + body : (total.n < 0 ? '-' : '+') + lead.gap + body;
    var edits = [{ start: first.start, end: first.end, text: nt }];
    var changes = [{ from: first.id, before: wrPretty(first.text), after: nt === null ? null : wrPretty(nt) }];
    for (i = 1; i < ts.length; i++) {
      edits.push({ start: ts[i].start, end: ts[i].end, text: null });
      changes.push({ from: ts[i].id, before: wrPretty(ts[i].text), after: null });
    }
    var sideText = wrSplice(T.normalized, side, edits);
    if (sideText === false) return wrNo('double-sign');
    var want = [];
    side.terms.forEach(function (t) {
      if (t === first) { if (nt !== null) want.push({ from: t.id, like: t.like, value: total, loose: true }); }
      else if (ts.indexOf(t) < 0) want.push(wrKeep(t));
    });
    return wrFinish(T, sideText, want, changes, { like: first.like });
  }

  function wrGroup(T, op) {
    var side = T.sides[0], order = op.order == null ? 'written' : op.order, i;
    if (order !== 'written' && order !== 'power') return wrNo('unknown-op');
    if (side.groups.length) return wrNo('in-group');
    var kinds = side.likes.map(function (L, k) { return { L: L, k: k }; });
    if (order === 'power') kinds.sort(function (x, y) { return (y.L.power - x.L.power) || (x.k - y.k); });
    var ids = [];
    kinds.forEach(function (x) { x.L.termIds.forEach(function (id) { ids.push(id); }); });
    var moved = false;
    for (i = 0; i < ids.length; i++) if (side.terms[i].id !== ids[i]) moved = true;
    if (!moved) return wrNo('already');
    // spaces as the student wrote them: around the signs (3x + 5) or not (3x+5), whichever is more common
    var ops = 0, spaced = 0, gaps = 0, parts = [], changes = [], want = [];
    for (i = 0; i < side.terms.length; i++) {
      var l = wrLead(side.terms[i], side);
      if (!l) return wrNo('written-form');
      if (!l.first) { ops++; if (T.normalized.charAt(side.terms[i].start - 1) === ' ') spaced++; if (l.gap) gaps++; }
    }
    var sep = spaced * 2 >= ops ? ' ' : '', gap = gaps * 2 >= ops ? ' ' : '';
    for (i = 0; i < ids.length; i++) {
      var t = wrTerm(side, ids[i]), lead = wrLead(t, side);
      var rest = t.text.slice(lead.sign.length + lead.gap.length), neg = lead.sign === '-', part;
      if (i === 0) part = (neg ? '-' : '') + rest;
      else part = (neg ? '-' : '+') + (lead.first ? gap : lead.gap) + rest;
      parts.push(part);
      changes.push({ from: t.id, before: wrPretty(t.text), after: wrPretty(part) });
      want.push(wrKeep(t));
    }
    return wrFinish(T, parts.join(sep), want, changes, { order: ids });
  }

  function rewrite(T, op) {
    try {
      if (typeof T === 'string' || (T && typeof T === 'object' && !T.sides && T.ok !== false)) T = writtenTerms(T);
      if (!T || !T.ok || !T.sides) return wrNo('unreadable');
      if (T.kind !== 'expr') return wrNo('not-an-expression');
      var type = op && op.type;
      if (type === 'zero-pair') return wrZeroPair(T, op);
      if (type === 'combine') return wrCombine(T, op);
      if (type === 'group') return wrGroup(T, op);
      return wrNo('unknown-op');
    } catch (e) {
      return { ok: false, reason: 'internal', error: String(e && e.message || e) };
    }
  }

  // ------------------------------------------------- common-mistake detectors
  // Apply a known buggy rule to the previous line. If the result matches the
  // student's line, we know exactly which mistake was made.

  function signedTerms(node) {
    var out = [];
    (function walk(n, sign) {
      if (n.isOperatorNode && n.fn === 'add' && n.args.length === 2) { walk(n.args[0], sign); walk(n.args[1], sign); }
      else if (n.isOperatorNode && n.fn === 'subtract' && n.args.length === 2) { walk(n.args[0], sign); walk(n.args[1], -sign); }
      else if (n.isOperatorNode && n.fn === 'unaryMinus') walk(n.args[0], -sign);
      else out.push({ sign: sign, node: n });
    })(strip(node), 1);
    return out;
  }
  function signedStr(t) { return (t.sign < 0 ? '-' : '') + '(' + t.node.toString() + ')'; }
  function termStr(t) { return (t.sign < 0 ? '- ' : '+ ') + '(' + t.node.toString() + ')'; }
  function constValue(node) {
    var ex = parseExpr(node.toString());
    if (ex.error || ex.vars.length) return null;
    var v = evalAt(ex, 0);
    return isFinite(v) ? v : null;
  }

  // Variants of an expression node with one product distributed incorrectly. Each variant also names the group
  // it is about (group: { content, factor, touched, missed }): content is the parenthesized sum, factor the
  // number that should have reached every term inside (−1 for a subtracted group, null when it isn't a plain
  // number), touched the terms the slip reached and missed the ones it didn't. mistakeRules() turns the group
  // of the matching variant into facts.group, so a picture can outline it. The variants added in V3 (a dropped
  // minus, k reaching one term or every term but the last) carry exprOnly: they name slips on Simplify problems;
  // equations keep the tags they had before V3.
  function distributionVariants(root) {
    var found = [];
    var grp = function (content, factor, touched, missed) { return { content: content, factor: factor, touched: touched, missed: missed }; };
    root.traverse(function (n) {
      var f = null, sum = null;
      if (n.isOperatorNode && n.fn === 'multiply' && n.args.length === 2) {
        if (n.args[1].isParenthesisNode && isSum(n.args[1])) { f = n.args[0]; sum = n.args[1]; }
        else if (n.args[0].isParenthesisNode && isSum(n.args[0])) { f = n.args[1]; sum = n.args[0]; }
      } else if (n.isOperatorNode && n.fn === 'unaryMinus' && n.args[0].isParenthesisNode && isSum(n.args[0])) {
        f = math.parse('-1'); sum = n.args[0];
        // -(b + c) written as b + c: the minus dropped
        var g0 = signedTerms(sum);
        if (g0.length >= 2) found.push({ rule: 'minus-dropped', target: n, text: sum.toString(), group: grp(sum, -1, [], g0), exprOnly: true });
      } else if (n.isOperatorNode && n.fn === 'subtract' && n.args[1].isParenthesisNode && isSum(n.args[1])) {
        // a - (b + c) written as a - b + c: the minus reached only the first term
        var g = signedTerms(n.args[1]);
        if (g.length >= 2) {
          found.push({
            rule: 'distribute-negative', target: n,
            text: '(' + n.args[0].toString() + ') - ' + signedStr(g[0]) + ' ' + g.slice(1).map(termStr).join(' '),
            group: grp(n.args[1], -1, [g[0]], g.slice(1))
          });
          // a - (b + c) written as a + b + c: the minus dropped
          found.push({ rule: 'minus-dropped', target: n, text: '(' + n.args[0].toString() + ') + ' + n.args[1].toString(), group: grp(n.args[1], -1, [], g), exprOnly: true });
        }
        return;
      } else if (n.isOperatorNode && n.fn === 'subtract' && strip(n.args[1]).isOperatorNode && strip(n.args[1]).fn === 'multiply') {
        // a - k(b + c) written as a - kb + kc (the minus reached only the first term), as a - kb + c (k did),
        // or as a + k(b + c) (the minus dropped)
        var prod = strip(n.args[1]), kf = null, kg = null;
        if (prod.args[1].isParenthesisNode && isSum(prod.args[1])) { kf = prod.args[0]; kg = prod.args[1]; }
        else if (prod.args[0].isParenthesisNode && isSum(prod.args[0])) { kf = prod.args[1]; kg = prod.args[0]; }
        if (kf) {
          var gt = signedTerms(kg), ks = '(' + kf.toString() + ')', kv = constValue(kf), kfac = kv == null ? null : -kv;
          if (gt.length >= 2) {
            var a0 = '(' + n.args[0].toString() + ') - ' + ks + '*' + signedStr(gt[0]) + ' ';
            found.push({
              rule: 'distribute-negative', target: n,
              text: a0 + gt.slice(1).map(function (t) { return '+ ' + ks + '*' + signedStr(t); }).join(' '),
              group: grp(kg, kfac, [gt[0]], gt.slice(1))
            });
            found.push({ rule: 'distribute-partial', target: n, text: a0 + gt.slice(1).map(termStr).join(' '), group: grp(kg, kfac, [gt[0]], gt.slice(1)), exprOnly: true });
            found.push({ rule: 'minus-dropped', target: n, text: '(' + n.args[0].toString() + ') + ' + n.args[1].toString(), group: grp(kg, kfac, [], gt), exprOnly: true });
          }
        }
      }
      if (!f) return;
      var terms = signedTerms(sum);
      if (terms.length < 2) return;
      var fs = '(' + f.toString() + ')', rest = terms.slice(1), fv = constValue(f);
      var first = fs + '*' + signedStr(terms[0]);
      found.push({ rule: 'distribute-partial', target: n, text: first + ' ' + rest.map(termStr).join(' '), group: grp(sum, fv, [terms[0]], rest) });
      // every term but the last multiplied: 2(3x² − x + 5) as 6x² − 2x + 5
      if (terms.length >= 3) {
        var head = terms.slice(0, -1), last = terms[terms.length - 1];
        found.push({
          rule: 'distribute-partial', target: n,
          text: first + ' ' + head.slice(1).map(function (t) { return '+ ' + fs + '*' + signedStr(t); }).join(' ') + ' ' + termStr(last),
          group: grp(sum, fv, head, [last]), exprOnly: true
        });
      }
      if (fv != null && fv < 0) {
        found.push({ rule: 'distribute-negative', target: n, text: first + ' ' + rest.map(function (t) { return '- ' + fs + '*' + signedStr(t); }).join(' '), group: grp(sum, fv, [terms[0]], rest) });
      }
      // a factor with a number and a letter (3x, 2x²): the whole factor reached the first term (or every term but
      // the last) and only its letter part the rest: 3x(3x + 2) as 9x² + 2x, 2x(x² + 3x − 6) as 2x³ + 6x² − 6x
      // (review 2-19). Simplify problems only, like the other V3 variants.
      var fc = strip(f);
      if (fc.isOperatorNode && fc.fn === 'multiply' && fc.args.length === 2) {
        var cv = constValue(fc.args[0]);
        if (cv != null && !near(cv, 1, 1e-12) && !near(cv, 0, 1e-12) && constValue(fc.args[1]) == null) {
          var lp = '(' + fc.args[1].toString() + ')';
          var heads = terms.length >= 3 ? [1, terms.length - 1] : [1];
          heads.forEach(function (k) {
            found.push({
              rule: 'distribute-partial', target: n,
              text: terms.map(function (t, i) { return (i ? '+ ' : '') + (i < k ? fs : lp) + '*' + signedStr(t); }).join(' '),
              group: grp(sum, null, terms.slice(0, k), terms.slice(k)), exprOnly: true
            });
          });
        }
      }
    });
    return found.map(function (vnt) {
      var replaced = root.transform(function (n) { return n === vnt.target ? math.parse('(' + vnt.text + ')') : n; });
      return { rule: vnt.rule, text: replaced.toString(), group: vnt.group, exprOnly: !!vnt.exprOnly };
    });
  }

  // ------------------------------------------------- like-terms clues (V3: pictures for mistakes)
  // Facts that say which written terms of the line before a slip is about, by the ids StepCheck.terms() gives
  // that line (line.prevIndex, or the problem when it is −1), so a picture can outline them. Public facts hold
  // ids and terms as written only: never a kind's total, the corrected line or the answer. What the student
  // missed or flipped goes in a _SECRET sibling that only the coach's notes and the teacher view may read.

  // The written terms of an expression object (the problem body, a checked line or one side of a chain), or null.
  function ltTerms(ex) {
    try {
      var T = writtenTerms(ex && typeof ex.normalized === 'string' ? { normalized: ex.normalized } : String((ex && ex.text) || ''));
      return T && T.ok && T.kind === 'expr' ? T : null;
    } catch (e) { return null; }
  }
  function ltSigned(t) { return (t.sign < 0 ? '-' : '') + t.node.toString(); }

  // facts.group for a distributing slip: { rule, groupId, termIds, text, factor } (groupId and termIds null when
  // the group can't be found in terms() of the line before; text is then the group as the engine prints it).
  function groupFacts(prev, vnt) {
    var G = vnt.group, out = { rule: vnt.rule, groupId: null, termIds: null, text: G.content.toString(), factor: G.factor };
    var T = ltTerms(prev), want = parseExpr(G.content.toString());
    want = want.error ? null : exprPoly(want);
    if (T && want) {
      var side = T.sides[0], byId = {}, hits = [];
      side.terms.forEach(function (t) { byId[t.id] = t; });
      side.groups.forEach(function (g) {
        var have = [];
        g.termIds.forEach(function (id) { var t = byId[id]; have[t.power] = (have[t.power] || 0) + wtVal(t.coef); });
        for (var k = 0; k < Math.max(have.length, want.length); k++) if (!near(have[k] || 0, want[k] || 0, 1e-9)) return;
        hits.push(g);
      });
      var g1 = hits.filter(function (g) { return G.factor != null && near(wtVal(g.factor), G.factor, 1e-9); })[0] || hits[0];
      if (g1) { out.groupId = g1.id; out.termIds = g1.termIds.slice(); out.text = T.normalized.slice(g1.start, g1.end); }
    }
    return out;
  }

  // Clues about one combining step, from the written terms of the line before (pe) and the coefficients of the
  // student's line (wc, by power). Returns { tags, facts }. Every clue is about kinds whose terms sit outside
  // parentheses (or in plain ones), so the distributing slips keep their own story.
  function likeTermsClues(pe, wc) {
    var out = { tags: [], facts: {} }, Tp = ltTerms(pe);
    if (!Tp || !wc) return out;
    var side = Tp.sides[0], byId = {}, groupOf = {}, letter = Tp.variables[0] || 'x';
    side.terms.forEach(function (t) { byId[t.id] = t; });
    side.groups.forEach(function (g) { groupOf[g.id] = g; });
    var factorOf = function (t) { return t.group === null ? 1 : wtVal(groupOf[t.group].factor); };
    var z = function (x) { return near(x || 0, 0, 1e-12); };
    var kinds = side.likes.map(function (L) {
      var ts = L.termIds.map(function (id) { return byId[id]; }), vals = ts.map(function (t) { return wtVal(t.value); });
      var s = 0, sizes = 0, prod = 1, pos = 0, neg = 0;
      vals.forEach(function (x) { s += x; sizes += Math.abs(x); prod *= x; if (x > 0) pos++; if (x < 0) neg++; });
      return {
        like: L.like, power: L.power, ids: L.termIds.slice(), vals: vals, sum: s, sizes: sizes, prod: prod, mixed: pos > 0 && neg > 0,
        got: wc[L.power] || 0, n: ts.length, loose: ts.every(function (t) { return near(factorOf(t), 1, 1e-12); })
      };
    });
    var seen = {}, newPowers = [];
    kinds.forEach(function (k) { seen[k.power] = true; });
    for (var p = 0; p < wc.length; p++) if (!z(wc[p]) && !seen[p]) newPowers.push(p);
    var same = function (k) { return near(k.got, k.sum, 1e-9); };
    var unchanged = function (list) { return list.every(same); };
    var changed = kinds.filter(function (k) { return !same(k); });
    var termText = function (q, power) { var c = []; for (var i = 0; i < power; i++) c.push(0); c.push(q); return polyToString(c, letter); };
    var pictureOf = function (kind, k, got) { return { kind: kind, like: k.like, power: k.power, termIds: k.ids.slice(), got: got }; };
    var allIds = function (list) { var ids = []; list.forEach(function (k) { ids = ids.concat(k.ids); }); return ids; };
    // (a) one kind came out as its sizes added (combine-added: 3x − x as 4x, every sign ignored), or as its total
    //     with the other sign or with one term's sign flipped (combine-sign); every other kind as before, no new
    //     power. With two terms of mixed signs, one flipped term and the sizes added are the same line, and the
    //     line is called combine-added.
    var explain = function (k) {
      if (k.n < 2 || !k.loose) return null;
      if (k.mixed && near(Math.abs(k.got), k.sizes, 1e-9) && !near(Math.abs(k.sum), k.sizes, 1e-9)) return { how: 'added-sizes', termId: null };
      if (!z(k.sum) && near(k.got, -k.sum, 1e-9)) return { how: 'total-sign', termId: null };
      for (var i = 0; i < k.vals.length; i++) if (!z(k.vals[i]) && near(k.got, k.sum - 2 * k.vals[i], 1e-9)) return { how: 'one-term-sign', termId: k.ids[i] };
      return null;
    };
    if (!newPowers.length && changed.length) {
      var ex = changed.map(explain);
      if (ex.every(function (e) { return !!e; })) {
        var added = ex.filter(function (e) { return e.how === 'added-sizes'; }).length;
        var tag = added === 0 ? 'combine-sign' : added === ex.length ? 'combine-added' : null;   // two kinds slipped in different ways: no clue
        if (tag) {
          out.tags.push(tag);
          out.facts.picture = pictureOf(tag, changed[0], termText(changed[0].got, changed[0].power));
          out.facts.picture_SECRET = changed.map(function (k, i) { return { like: k.like, how: ex[i].how, termId: ex[i].termId }; });
        }
      }
    }
    // (b) like terms added with the exponent changed: a kind's terms vanish and a term with a power the line
    //     before didn't have, k+1 or 2k, appears whose coefficient is their sum (3x + 2x as 5x²) or their product
    //     (x + x as x², x² + x² as x⁴). Into a power the line already had (4x − x into x²) is a merge, (c).
    kinds.forEach(function (k) {
      if (k.power < 1 || k.n < 2 || !k.loose || !z(k.got)) return;
      [k.power + 1, 2 * k.power].forEach(function (q) {
        if (q === k.power || seen[q] || out.tags.indexOf('like-terms-exponent') >= 0) return;
        var c = wc[q] || 0;
        if (!(near(c, k.sum, 1e-9) || near(c, k.prod, 1e-9))) return;
        if (!unchanged(kinds.filter(function (o) { return o !== k; }))) return;
        if (newPowers.some(function (np) { return np !== q; })) return;
        out.tags.push('like-terms-exponent');
        out.facts.picture = pictureOf('like-terms-exponent', k, termText(wc[q], q));
        out.facts.picture_SECRET = [{ like: k.like, how: near(c, k.sum, 1e-9) ? 'sum' : 'product', power: q }];
      });
    });
    // (c) which kinds were merged into one (beside combined-unlike): the kinds that vanished went into the kind
    //     that grew by their sum; or every kind went into one new power (x² + x as x³), by sum or by product
    var vanished = kinds.filter(function (k) { return z(k.got) && !z(k.sum); });
    var grown = kinds.filter(function (k) { return !z(k.got) && !same(k); });
    if (vanished.length && grown.length === 1 && !newPowers.length) {
      var vs = 0;
      vanished.forEach(function (k) { vs += k.sum; });
      if (near(grown[0].got, grown[0].sum + vs, 1e-9) && unchanged(kinds.filter(function (k) { return vanished.indexOf(k) < 0 && k !== grown[0]; }))) {
        out.facts.merged = { into: grown[0].like, from: vanished.map(function (k) { return k.like; }), termIds: allIds(vanished.concat([grown[0]])), got: termText(grown[0].got, grown[0].power) };
      }
    } else if (kinds.length >= 2 && vanished.length === kinds.length && newPowers.length === 1 && wc.filter(function (x) { return !z(x); }).length === 1) {
      var allSum = 0, allProd = 1;
      kinds.forEach(function (k) { allSum += k.sum; k.vals.forEach(function (x) { allProd *= x; }); });
      var q2 = newPowers[0];
      if (near(wc[q2], allSum, 1e-9) || near(wc[q2], allProd, 1e-9)) {
        out.tags.push('combined-unlike');
        out.facts.merged = { into: null, from: kinds.map(function (k) { return k.like; }), termIds: allIds(kinds), got: termText(wc[q2], q2) };
      }
    }
    return out;
  }

  function buildSides(s, mine, other, op) { return s === 0 ? mine + ' ' + op + ' ' + other : other + ' ' + op + ' ' + mine; }

  // Variants of a compound inequality (a < 2x + 1 <= b) with one common slip: some of its three parts divided by the
  // number in front of x and the others left as they were (-6 < 2x <= 8 as -6 < x <= 8). Named divided only some of
  // the terms, the hint that asks whether every part was divided by the same number.
  function compoundVariants(ch) {
    var out = [];
    if (ch.ops.some(function (o) { return o === '='; })) return out;
    var mid = parseExpr(strip(ch.sides[1].node).toString());
    if (mid.error || mid.vars.length !== 1) return out;
    var pc = exprPoly(mid);
    if (!pc || pc.length !== 2 || Math.abs(pc[1]) <= 1 || near(Math.abs(pc[1]), 1)) return out;
    var k = '(' + fmtNum(pc[1]) + ')';
    for (var mask = 1; mask < 7; mask++) {
      var parts = ch.sides.map(function (sd, i) { var t = '(' + sd.node.toString() + ')'; return (mask >> i) & 1 ? t + '/' + k : t; });
      out.push({ rule: 'divide-one-term', text: parts[0] + ' ' + ch.ops[0] + ' ' + parts[1] + ' ' + ch.ops[1] + ' ' + parts[2] });
    }
    return out;
  }

  // A compound inequality read as its two halves (−5 < 2x + 1 ≤ 9 as −5 < 2x + 1 and 2x + 1 ≤ 9), each checked against
  // the student's halves as a two-sided line: right, the inequality flipped (true exactly where the half before is
  // false), or one of equationVariants' slips. The halves pair in order or, for a line written the other way round
  // (8 > x > −3), crosswise. Named only when every half is explained and at least one is a slip: { flip, rules }
  // (rules in equationVariants' order, a candidate that is the student's half as written last), or null.
  function compoundHalves(prev, W) {
    if (prev.parts.length !== 1 || W.special || W.parts.length !== 1) return null;
    var pc = prev.parts[0], wc = W.parts[0];
    if (pc.ops.length !== 2 || wc.ops.length !== 2) return null;
    if (pc.ops.concat(wc.ops).some(function (o) { return o === '='; })) return null;
    var halves = function (ch) {
      return [0, 1].map(function (i) {
        return parseLine('(' + ch.sides[i].node.toString() + ') ' + ch.ops[i] + ' (' + ch.sides[i + 1].node.toString() + ')');
      });
    };
    var ph = halves(pc), wh = halves(wc);
    if (ph.concat(wh).some(function (h) { return h.kind !== 'statement' || h.special || h.parts.length !== 1; })) return null;
    var judge = function (P1, W1) {
      if (sameSet(P1, W1)) return { ok: true };
      var crit = uniqSorted(stmtCrit(P1).concat(stmtCrit(W1))), opens = [];
      if (crit.length) {
        opens.push(crit[0] - 1.37, crit[crit.length - 1] + 1.37);
        for (var i = 0; i + 1 < crit.length; i++) opens.push((crit[i] + crit[i + 1]) / 2);
      } else opens.push(0.5);
      if (opens.every(function (x) { return stmtTruth(P1, x) !== stmtTruth(W1, x); })) return { flip: true };
      var rules = [], exact = [];
      equationVariants(P1.parts[0]).forEach(function (c) {
        var S1 = parseLine(c.text);
        if (S1.kind !== 'statement' || !sameSet(S1, W1)) return;
        var written = false;
        try { written = sameWritten(S1, W1); } catch (e) { written = false; }
        if (c.literal && !written) return;
        (written ? exact : rules).push(c.rule);
      });
      exact.forEach(function (r) { var k = rules.indexOf(r); if (k >= 0) rules.splice(k, 1); rules.push(r); });
      return rules.length ? { rules: rules } : null;
    };
    var orders = [[0, 1], [1, 0]];
    for (var o = 0; o < orders.length; o++) {
      var got = [judge(ph[0], wh[orders[o][0]]), judge(ph[1], wh[orders[o][1]])];
      if (got.some(function (g) { return !g; }) || got.every(function (g) { return g.ok; })) continue;
      var out = { flip: got.some(function (g) { return g.flip; }), rules: [] };
      got.forEach(function (g) { (g.rules || []).forEach(function (r) { var k = out.rules.indexOf(r); if (k >= 0) out.rules.splice(k, 1); out.rules.push(r); }); });
      if (out.flip && out.rules.length) return null;   // a flip in one half and another slip in the other: not one slip
      return out;
    }
    return null;
  }

  // Variants of a two-sided equation or inequality with one common slip.
  function equationVariants(ch) {
    var out = [], op = ch.ops[0];
    var sides = [ch.sides[0].node, ch.sides[1].node];
    // clearing a fraction or decimal: every term multiplied by k except one
    var allTerms = [], dens = {};
    [0, 1].forEach(function (s) { signedTerms(sides[s]).forEach(function (t) { allTerms.push({ s: s, t: t }); }); });
    allTerms.forEach(function (o) {
      var ex = parseExpr(signedStr(o.t));
      if (ex.error) return;
      var pc = exprPoly(ex);
      if (!pc) return;
      pc.forEach(function (c) { var f = fmtNum(c); if (f.indexOf('/') > 0) dens[f.split('/')[1]] = true; });
    });
    Object.keys(dens).forEach(function (k) {
      if (Number(k) > 20) return;
      for (var skip = 0; skip < allTerms.length; skip++) {
        var parts = [[], []];
        allTerms.forEach(function (o, idx) {
          parts[o.s].push(idx === skip ? termStr(o.t) : '+ (' + k + ')*' + signedStr(o.t));
        });
        out.push({ rule: 'fraction-clearing', text: parts[0].join(' ') + ' ' + op + ' ' + parts[1].join(' ') });
      }
    });
    // a change made to one side only (small steps, part 1): a term taken off one side (2x + 6 = 14 as 2x = 14),
    // or one side divided by the number in front of x (3x = 12 as x = 12, 2x + 6 = 14 as x + 3 = 14). Added first,
    // so the slips below, when one of them also fits, come first in the tags.
    for (var s0 = 0; s0 < 2; s0++) {
      var me0 = sides[s0], os0 = '(' + sides[1 - s0].toString() + ')', terms0 = signedTerms(me0), i0;
      if (terms0.length >= 2) {
        for (i0 = 0; i0 < terms0.length; i0++) {
          out.push({ rule: 'one-side-only', text: buildSides(s0, terms0.filter(function (_, k) { return k !== i0; }).map(termStr).join(' '), os0, op) });
        }
      }
      var tex0 = parseExpr(strip(me0).toString());
      if (!tex0.error && tex0.vars.length === 1) {
        var pc0 = exprPoly(tex0);
        if (pc0 && pc0.length === 2 && !near(Math.abs(pc0[1]), 1) && !near(pc0[1], 0)) {
          var k0 = '(' + fmtNum(pc0[1]) + ')';
          out.push({ rule: 'one-side-only', text: buildSides(s0, '(' + strip(me0).toString() + ')/' + k0, os0, op) });
        }
      }
    }
    // a term of the other side taken off this side only (plan item 6): 4x + 10 = 2x + 16 as 2x + 10 = 2x + 16 (2x off
    // the left, the right unchanged), x + 4 = 10 as x + 4 = 6 (4 off the right only). Each term of the other side is
    // subtracted, with its sign, from this side; the other side is copied as it is. Like terms taken apart on the
    // same side (3x + 5x + 4 = 20 as 2x + 4 = 20) are not this slip: no term of the other side is used, and neither
    // is a number line (1 = 1), which has nothing left to solve. Here with the other one-side-only variants, before
    // the slips below, so those still win when one of them also fits.
    var anyLetter = [0, 1].some(function (k1) { var ex1 = parseExpr(sides[k1].toString()); return !ex1.error && ex1.vars.length > 0; });
    for (var s1 = 0; anyLetter && s1 < 2; s1++) {
      var me1 = '(' + sides[s1].toString() + ')', os1 = '(' + sides[1 - s1].toString() + ')';
      signedTerms(sides[1 - s1]).forEach(function (t) {
        // literal: the student's line must be this line itself (sides swapped or the x terms dropped count), never a
        // line that only shares its solution (3x = 6 for 3x − 3(0) = 3, a bare "no solution" claim)
        out.push({ rule: 'one-side-only', literal: true, text: buildSides(s1, me1 + (t.sign < 0 ? ' + (' : ' - (') + t.node.toString() + ')', os1, op) });
      });
    }
    for (var s = 0; s < 2; s++) {
      var me = sides[s], os = '(' + sides[1 - s].toString() + ')';
      var terms = signedTerms(me);
      if (terms.length >= 2) {
        for (var i = 0; i < terms.length; i++) {
          var rest = terms.filter(function (_, k) { return k !== i; }).map(termStr).join(' ');
          var tSigned = signedStr(terms[i]);
          out.push({ rule: 'move-term-sign', text: buildSides(s, rest, os + ' + ' + tSigned, op) });
          var tex = parseExpr(tSigned);
          if (!tex.error && tex.vars.length) {
            var pc = exprPoly(tex);
            if (pc && pc.length === 2 && pc[0] === 0 && !near(Math.abs(pc[1]), 1)) {
              var a = '(' + fmtNum(pc[1]) + ')';
              // dividing by a proper fraction is multiplying (x/4 as x): that line is the fraction-clearing slip
              if (Math.abs(pc[1]) >= 1) out.push({ rule: 'divide-one-term', text: buildSides(s, tSigned + '/' + a + ' ' + rest, os + '/' + a, op) });
            }
          }
        }
      } else {
        var tex2 = parseExpr(strip(me).toString());
        if (!tex2.error && tex2.vars.length === 1) {
          var pc2 = exprPoly(tex2), v = tex2.vars[0];
          if (pc2 && pc2.length === 2 && pc2[0] === 0 && !near(pc2[1], 1)) {
            var k = pc2[1];
            if (near(k, -1)) out.push({ rule: 'dropped-negative', text: buildSides(s, v, os, op) });
            else {
              out.push({ rule: 'inverse-operation', text: buildSides(s, v, os + ' - (' + fmtNum(k) + ')', op) });
              out.push({ rule: 'inverse-operation', text: buildSides(s, v, os + ' * (' + fmtNum(k) + ')', op) });
              if (Math.abs(k) < 1) out.push({ rule: 'inverse-operation', text: buildSides(s, v, os + ' / (' + fmtNum(1 / k) + ')', op) });
            }
          }
        }
      }
    }
    // A term taken away inside one side, as if undoing it, instead of putting the like terms together (Algebra 1
    // plan, item 1): 3x + 5x + 4 = 20 as 2x + 4 = 20 (3x taken from 3x and from 5x), the other side as it was. For
    // each side with two or more first-degree terms in one letter, and each such term c·x, c·x is subtracted from
    // every like term on that side (the side's coefficient becomes Σc − n·c; zero terms are dropped). When that
    // coefficient is the sizes added with every sign ignored (7x − 2x as 9x; 9x − 7x as 16x), the line is just as
    // well the signs ignored, so it goes in as combine-added (named sign-slip) instead; −9x (7x taken from both)
    // stays inverse-inside-side.
    for (var s3 = 0; s3 < 2; s3++) {
      var me3 = sides[s3], os3 = '(' + sides[1 - s3].toString() + ')', terms3 = signedTerms(me3);
      if (terms3.length < 2) continue;
      var like = [], letter3 = null, unread = false;
      terms3.forEach(function (t3, idx) {
        var ex3 = parseExpr(signedStr(t3));
        if (ex3.error) { unread = true; return; }
        if (ex3.vars.length !== 1) return;
        var pc3 = exprPoly(ex3);
        if (!pc3 || pc3.length !== 2 || !near(pc3[0], 0, 1e-12)) return;
        if (letter3 === null) letter3 = ex3.vars[0];
        if (ex3.vars[0] !== letter3) return;
        like.push({ idx: idx, c: pc3[1] });
      });
      if (unread || like.length < 2) continue;
      var sum3 = 0, sizes3 = 0;
      like.forEach(function (L) { sum3 += L.c; sizes3 += Math.abs(L.c); });
      for (var j3 = 0; j3 < like.length; j3++) {
        var c3 = like[j3].c, parts3 = [];
        terms3.forEach(function (t3, idx) {
          var hit = null;
          like.forEach(function (L) { if (L.idx === idx) hit = L; });
          if (!hit) { parts3.push(termStr(t3)); return; }
          var cc = hit.c - c3;
          if (near(cc, 0, 1e-12)) return;
          parts3.push((cc < 0 ? '- ' : '+ ') + '(' + fmtNum(Math.abs(cc)) + '*' + letter3 + ')');
        });
        if (!parts3.length) parts3.push('+ (0)');
        var ambiguous = near(sum3 - like.length * c3, sizes3, 1e-9);
        // literal: only the written line itself is this slip (its continued work, x = 8 after 2x + 4 = 20, keeps the
        // names it had: the hint "one side lost a term and the other stayed the same" is about the line as written)
        out.push({ rule: ambiguous ? 'combine-added' : 'inverse-inside-side', literal: true, text: buildSides(s3, parts3.join(' '), os3, op) });
      }
    }
    return out;
  }

  // Step Q3 (help-1). Two lines that are each one equation or inequality in one letter, side by side as polynomials:
  // { a, b, pa, pb } (the two chains and their sides' coefficients), or null when either line is something else (a
  // special answer, a compound inequality, a system's line, a side that is no polynomial, several letters: a formula's
  // letters all take one value in evalAt, so its sides can't be told apart here).
  function sidePairs(prev, W) {
    if (!prev || !W || prev.kind !== 'statement' || W.kind !== 'statement' || prev.special || W.special) return null;
    if (prev.parts.length !== 1 || W.parts.length !== 1) return null;
    var a = prev.parts[0], b = W.parts[0];
    if (a.sides.length !== 2 || b.sides.length !== 2 || a.ops.length !== 1 || b.ops.length !== 1) return null;
    if (unionVars(a.sides.concat(b.sides)).length !== 1) return null;
    var pa = a.sides.map(exprPoly), pb = b.sides.map(exprPoly);
    if (!pa[0] || !pa[1] || !pb[0] || !pb[1]) return null;
    return { a: a, b: b, pa: pa, pb: pb };
  }
  function samePoly(u, v) {
    for (var q = 0; q < Math.max(u.length, v.length); q++) if (!near(u[q] || 0, v[q] || 0, 1e-9)) return false;
    return true;
  }
  // One whole side of the line is worth what a side of the line before is worth (the same side, or the other one when
  // the sides of an equation were swapped): no term was added to it or taken from it, so no term changed sides.
  function sideKept(prev, W) {
    var Q = sidePairs(prev, W);
    if (!Q) return false;
    var eq = Q.a.ops[0] === '=' && Q.b.ops[0] === '=';
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      if (i !== j && !eq) continue;
      if (samePoly(Q.pa[i], Q.pb[j])) return true;
    }
    return false;
  }
  // The plain numbers of one side put together to another total (4x − 4 − 2x − 6 = 0 as 2x − 2 = 0): the same symbol
  // between the sides, one side as it was, and on the other side every letter term still adds up to what the line
  // before has while the plain numbers do not. That side of the line before is written with no parentheses and with
  // two or more plain-number terms, so there was something to put together: one number copied with another sign
  // (3 = −5 + b as 3 = 5 + b), a product worked out (−4(4) as 16) and a slip in opening parentheses are not this slip,
  // and neither is a side that lost its numbers altogether (3x + 5 + 4 = 20 as 3x = 20: dropped, not totaled).
  // The sides of an equation may be swapped. True or false; nothing about the right total is kept.
  function numbersCombined(prev, W) {
    var Q = sidePairs(prev, W);
    if (!Q || Q.a.ops[0] !== Q.b.ops[0]) return false;
    var eq = Q.a.ops[0] === '=';
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      if (i !== j && !eq) continue;
      if (!samePoly(Q.pa[1 - i], Q.pb[1 - j])) continue;                       // the other side as it was
      var mine = Q.pa[i], theirs = Q.pb[j], letters = true;
      for (var q = 1; q < Math.max(mine.length, theirs.length); q++) if (!near(mine[q] || 0, theirs[q] || 0, 1e-9)) letters = false;
      if (!letters || near(mine[0] || 0, theirs[0] || 0, 1e-9)) continue;       // the letter terms add up, the numbers do not
      if (near(theirs[0] || 0, 0, 1e-9)) continue;                              // no number left: they were dropped, not totaled
      var T = ltTerms(Q.a.sides[i]);
      if (!T || T.sides.length !== 1 || T.sides[0].groups.length) continue;     // as written: no parentheses on that side
      var numbers = T.sides[0].terms.filter(function (tm) { return !tm.variable && tm.power === 0; }).length;
      if (numbers >= 2) return true;
    }
    return false;
  }

  function mistakeRules(P, prev, W, facts) {
    var rules = [];
    var add = function (r) { if (rules.indexOf(r) < 0) rules.push(r); };
    if (!prev || !W) return rules;
    if (P.kind === 'expr') {
      if (prev.kind !== 'expr' || W.kind !== 'expr') return rules;
      var hits = [];
      distributionVariants(prev.node).forEach(function (vnt) {
        var ex = parseExpr(vnt.text);
        if (!ex.error && sameExpr(ex, W)) { add(vnt.rule); hits.push(vnt); }
      });
      // "Subtract A from B" written as A − B (V5): every term has the other sign of the line before. Added last, so
      // diagnose() puts it first (ahead of the shape tag 'sign')
      if (P.subtractFrom) {
        var negPrev = nodeExpr(new math.OperatorNode('-', 'unaryMinus', [prev.node]), P.variable);
        if (sameExpr(negPrev, W) && !sameExpr(prev, W)) add('subtract-order');
      }
      // facts.group: the group of the rule that ends up first in the tags (diagnose() puts the last rule first)
      if (facts && hits.length && !facts.group) {
        var top = rules[rules.length - 1], first = hits.filter(function (v) { return v.rule === top; })[0] || hits[0];
        try {
          facts.group = groupFacts(prev, first);
          facts.group_SECRET = { touched: first.group.touched.map(ltSigned), missed: first.group.missed.map(ltSigned) };
        } catch (eg) { /* best effort */ }
      }
      return rules;
    }
    if (prev.kind !== 'statement' || prev.special || W.kind !== 'statement') return rules;
    // A factored line ("(x - 5)(x + 2) = 0") that changed the solutions is a factoring slip.
    var factoredLine = !W.special && W.parts.length === 1 && W.parts[0].sides.some(function (ex) {
      var n = strip(ex.node);
      return n.isOperatorNode && n.fn === 'multiply' && (isSum(n.args[0]) || isSum(n.args[1]));
    });
    var prevFactored = prev.parts.length === 1 && prev.parts[0].sides.some(function (ex) {
      var n = strip(ex.node);
      return n.isOperatorNode && n.fn === 'multiply' && (isSum(n.args[0]) || isSum(n.args[1]));
    });
    if (factoredLine && !prevFactored) { add('factoring'); return rules; }
    var candidates = [];
    prev.parts.forEach(function (ch) {
      if (ch.ops.length === 2) { candidates = candidates.concat(compoundVariants(ch)); return; }
      if (ch.ops.length !== 1) return;
      candidates = candidates.concat(equationVariants(ch));
      [0, 1].forEach(function (s) {
        distributionVariants(ch.sides[s].node).forEach(function (vnt) {
          // the V3 variants (a dropped minus, k reaching one term or every term but the last) name slips on
          // Simplify problems only: an equation keeps the tags and hints it had before them (owner decision 7)
          if (vnt.exprOnly) return;
          candidates.push({ rule: vnt.rule, text: buildSides(s, vnt.text, ch.sides[1 - s].node.toString(), ch.ops[0]) });
        });
      });
    });
    if (prev.parts.length !== 1) return rules;
    // When the x terms cancel in the line before (2x + 6 = 2x + 5), every candidate has no solution, so a
    // candidate counts only if it is the student's line itself, with its sides swapped, or with the x terms
    // dropped. A special line ("all real numbers") then matches no candidate. The same goes for a false
    // number line in a problem with no solution (9 − 40 = 31): any candidate with no solution would match.
    // Only a line that is itself special or has no solution can match a candidate by chance: a wrong line
    // with one solution (6x = −5 from 3x + 7 = 3x + 2) still gets the slip that gives it (move-term-sign).
    var strict = false;
    try {
      var pg = sideGap(prev);
      strict = (pg !== null && !isNaN(pg) && !near(pg, 0, 1e-9)) ||
        (!!(P.set && P.set.none) && !W.special && W.vars.length === 0);
      if (strict && !W.special) strict = describeSet(W, W.vars[0] || 'x').none;
    } catch (e) { strict = false; }
    // A written line whose x terms cancel with a gap left (2x + 10 = 2x + 16, 10 = 16) after a line before that
    // still has solutions (plan item 6): the slip that takes the other side's x term off one side only leaves such a
    // line, which by solution set alone would also match any other line with no solution (2x + 10 = 2x + 20). The
    // same strict test applies: the candidate must be the student's line itself. A special claim ("no solution")
    // keeps matching by solution set, as it did: it is the answer the slip leads to (x² = −9 for x² − 9 = 0); so
    // does a quadratic line with no real root, which the strict test can't read once its terms are moved.
    if (!strict && !W.special) {
      try { var wg = sideGap(W); strict = wg !== null && !isNaN(wg) && !near(wg, 0, 1e-9); } catch (e3) { strict = false; }
    }
    // A candidate that is the student's line as written (sides swapped count) names the slip ahead of one that only
    // shares its solutions: 2x + 6 = 8 from 2x + 6 = 14 is 6 taken off the right only, not x + 3 = 7 ("divided one
    // term"), which has the same solution only because the number in front is 2. Added last: diagnose() puts the
    // last rule first.
    var exact = [];
    candidates.forEach(function (c) {
      var S = parseLine(c.text);
      if (S.kind !== 'statement' || !sameSet(S, W)) return;
      var written = false;
      try { written = sameWritten(S, W); } catch (e4) { written = false; }
      if (strict || c.literal) {
        var same = false;
        try { same = sameCancelled(S, W) || (!!c.literal && written); } catch (e2) { same = false; }
        if (!same) return;
      }
      if (written) { if (exact.indexOf(c.rule) < 0) exact.push(c.rule); } else add(c.rule);
    });
    exact.forEach(function (r) { var k = rules.indexOf(r); if (k >= 0) rules.splice(k, 1); rules.push(r); });
    // Step Q3 (help-1): one side's plain numbers put together to another total, read from the two lines as written
    // (numbersCombined). The other side is as it was, so no term changed sides: move-term-sign fits such a line only
    // by its solutions (−4 moved over unchanged also gives x = 1 for 2x − 2 = 0) and is taken out. The new rule goes
    // behind a rule that is the student's line as written (3x + 5 + 4 = 20 as 3x + 5 = 20 stays a term taken off one
    // side) and ahead of the rules that only share the line's solutions.
    var cn = false;
    try { cn = numbersCombined(prev, W); } catch (ec) { cn = false; }
    if (cn) {
      var km = rules.indexOf('move-term-sign');
      if (km >= 0) rules.splice(km, 1);
      var kept = exact.filter(function (r) { return r !== 'move-term-sign' && rules.indexOf(r) >= 0; }).length;
      rules.splice(rules.length - kept, 0, 'combine-numbers');
    }
    // a compound inequality, half by half: a flip goes first (a line with no solutions can match a divided-part
    // candidate by chance); the other slips only when no whole-line candidate named one
    try {
      var halfs = compoundHalves(prev, W);
      if (halfs && halfs.flip) { var kf = rules.indexOf('inequality-flip'); if (kf >= 0) rules.splice(kf, 1); rules.push('inequality-flip'); }
      else if (halfs && !rules.length) halfs.rules.forEach(add);
    } catch (eh) { /* best effort */ }
    return rules;
  }

  // The two special answers mixed up in one equation or inequality whose x terms cancel: "no solution"
  // when every number works (2(x + 3) = 2x + 6, 2x + 1 > 2x), or "all real numbers" (any wording) when no
  // number does (2(x + 3) = 2x + 5). Systems tag the same mix-up in checkSystem. "Every number except 2"
  // (x/x = 1) is neither special answer, so "no solution" there isn't this mix-up.
  function specialMixup(P, W) {
    if (P.kind !== 'statement' || !P.set || !W || W.kind !== 'statement' || !W.special) return false;
    if (!xTermsCancel(P.stmt)) return false;
    return W.constTruth ? !!P.set.none : !!P.set.all;
  }

  // "x = 0" written when the x terms canceled (plan item 8): the equation is true for every number (2(x + 3) = 2x + 6),
  // or the line before is a true number line with no letter (0 = 0), and the line says x = 0 and nothing else. The
  // student read "nothing left" as "x is 0". Equations only: an inequality's x = 0 is a changed symbol first.
  function variableCanceledToZero(P, prev, W) {
    if (!P || P.kind !== 'statement' || !P.stmt || !isEquationOnly(P.stmt)) return false;
    if (!W || W.kind !== 'statement' || W.special || W.vars.length !== 1 || !isEquationOnly(W)) return false;
    var allReals = !!(P.set && P.set.all);
    var prevTrue = !!prev && prev.kind === 'statement' && !prev.special && prev.vars.length === 0 && isEquationOnly(prev) && stmtTruth(prev, 0) === true;
    if (!allReals && !prevTrue) return false;
    // the line says x = 0 (or 0 = x) and nothing else: a slip on an identity that merely solves to 0 (4x + 6 = 6) keeps
    // its own name
    if (!/^\s*(?:[a-z]\s*=\s*0|0\s*=\s*[a-z])\s*$/.test(W.normalized || W.text || '')) return false;
    var ws = describeSet(W, W.vars[0]);
    return !ws.all && !ws.none && !ws.allBut && !ws.intervals.length && ws.points.length === 1 && near(ws.points[0], 0, 1e-9);
  }

  // The division done in the other order (Simplify review K06, piece 1): 2x = 8 written as x = 2/8 (or 1/4, 0.25), and
  // 5x + 8 = 43 answered x = 5/35. By value: the line says x = v alone, the line before (or the problem) has one
  // solution s that is not 0, 1 or −1, and v is 1/s. Equations only, the written line only; the tag is a last resort
  // (pickMistake's LAST list), so it fills "other" and never takes a name another rule gives.
  function divisionFlipped(P, prev, W) {
    if (!P || P.kind !== 'statement' || !P.stmt || !isEquationOnly(P.stmt)) return false;
    if (!W || W.kind !== 'statement' || W.special || W.vars.length !== 1 || !isEquationOnly(W) || !isolated(W, W.vars[0])) return false;
    var base = prev && prev.kind === 'statement' && !prev.special && prev.vars.length === 1 ? prev : P.stmt;
    if (!isEquationOnly(base)) return false;
    var bs = describeSet(base, base.vars[0] || P.variable), ws = describeSet(W, W.vars[0]);
    if (bs.all || bs.none || bs.intervals.length || bs.points.length !== 1) return false;
    if (ws.all || ws.none || ws.intervals.length || ws.points.length !== 1) return false;
    var sv = bs.points[0], v = ws.points[0];
    if (near(sv, 0, 1e-9) || near(Math.abs(sv), 1, 1e-9)) return false;
    return near(v * sv, 1, 1e-9);
  }

  // A fraction in front of x divided by its top only (Simplify review K06, piece 2): (2/3)x = 10 answered x = 5 (10/2),
  // written right after the line (p/q)x = c (or the problem), p ≥ 2. The student divided by the number next to x in
  // part, so the hint is about the opposite operation, not about clearing fractions (a written px = c stays that).
  function fractionTopOnly(P, prev, W) {
    if (!P || P.kind !== 'statement' || !W || W.kind !== 'statement' || W.special || W.vars.length !== 1 || !isolated(W, W.vars[0])) return false;
    var base = prev && prev.kind === 'statement' && !prev.special ? prev : P.stmt;
    if (!base || base.special || base.parts.length !== 1 || base.parts[0].ops.length !== 1 || base.parts[0].ops[0] !== '=') return false;
    var ch = base.parts[0], v = W.vars[0], k = null, c = null;
    for (var s = 0; s < 2; s++) {
      var a = ch.sides[s], b = ch.sides[1 - s];
      if (a.vars.length !== 1 || a.vars[0] !== v || b.vars.length) continue;
      var pc = exprPoly(a);
      if (!pc || pc.length !== 2 || !near(pc[0], 0, 1e-12)) continue;
      k = pc[1]; c = evalAt(b, 0);
    }
    if (k === null || !isFinite(c)) return false;
    var f = fmtNum(Math.abs(k)), m = /^(\d+)\/(\d+)$/.exec(f);
    if (!m || Number(m[1]) < 2) return false;
    var ws = describeSet(W, v);
    if (ws.points.length !== 1 || ws.intervals.length) return false;
    return near(ws.points[0], c / (k < 0 ? -Number(m[1]) : Number(m[1])), 1e-9);
  }

  // One term read directly, coefficient and power of the letter, past exprPoly's degree-6 cap (Simplify review K06,
  // piece 4): 2x^3, −x^9, (3x^2)^4. null for anything else (a sum, a division, a letter in an exponent).
  function monoRead(n, v) {
    n = strip(n);
    if (!n) return null;
    if (n.isConstantNode) return typeof n.value === 'number' || !isNaN(Number(n.value)) ? { c: Number(n.value), e: 0 } : null;
    if (n.isSymbolNode) return n.name === v ? { c: 1, e: 1 } : null;
    if (n.isOperatorNode && n.fn === 'unaryMinus' && n.args.length === 1) { var u = monoRead(n.args[0], v); return u ? { c: -u.c, e: u.e } : null; }
    if (n.isOperatorNode && n.fn === 'multiply' && n.args.length === 2) {
      var a = monoRead(n.args[0], v), b = monoRead(n.args[1], v);
      return a && b ? { c: a.c * b.c, e: a.e + b.e } : null;
    }
    if (n.isOperatorNode && n.fn === 'pow' && n.args.length === 2) {
      var base = monoRead(n.args[0], v), k = intOf(n.args[1]);
      return base && k !== null && k >= 0 ? { c: Math.pow(base.c, k), e: base.e * k } : null;
    }
    return null;
  }
  function monoFactors(n, out) {
    n = strip(n);
    if (n && n.isOperatorNode && n.fn === 'multiply' && n.args.length === 2) { monoFactors(n.args[0], out); monoFactors(n.args[1], out); }
    else out.push(n);
    return out;
  }
  // x^a · x^b written x^(a·b), or (x^a)^b written x^(a+b): the exponents multiplied where they add, or added where they
  // multiply. Only the line's power is compared (the coefficient may be right or not).
  function exponentSlip(P, prev, W) {
    if (!P || P.kind !== 'expr' || !prev || !W || prev.kind !== 'expr' || W.kind !== 'expr' || W.vars.length !== 1) return false;
    var v = W.vars[0], w = monoRead(W.node, v);
    if (!w || w.e < 2) return false;
    var top = strip(prev.node);
    if (top && top.isOperatorNode && top.fn === 'pow' && top.args.length === 2) {
      var b = monoRead(top.args[0], v), k = intOf(top.args[1]);
      return !!b && b.e >= 1 && k !== null && k >= 2 && b.e + k !== b.e * k && w.e === b.e + k;
    }
    var fs = monoFactors(prev.node, []).map(function (f) { return monoRead(f, v); });
    if (fs.some(function (f) { return !f; })) return false;
    var lettered = fs.filter(function (f) { return f.e >= 1; });
    if (lettered.length < 2) return false;
    var sum = 0, prod = 1;
    lettered.forEach(function (f) { sum += f.e; prod *= f.e; });
    return prod !== sum && w.e === prod;
  }

  // (a·x^m)^n written a·x^(m·n): the power reached the letter but not the number in front ((5x³)² as 5x⁶; Simplify
  // review K06, piece 8). Only a whole line that is one power of a monomial whose number is not ±1.
  function powerSkippedCoefficient(P, prev, W) {
    if (!P || P.kind !== 'expr' || P.evaluate || !prev || !W || prev.kind !== 'expr' || W.kind !== 'expr' || W.vars.length !== 1) return false;
    var v = W.vars[0], w = monoRead(W.node, v), top = strip(prev.node);
    if (!w || !top || !top.isOperatorNode || top.fn !== 'pow' || top.args.length !== 2) return false;
    var b = monoRead(top.args[0], v), k = intOf(top.args[1]);
    if (!b || k === null || k < 2 || b.e < 1 || near(Math.abs(b.c), 1, 1e-12) || near(b.c, 0, 1e-12)) return false;
    return w.e === b.e * k && near(Math.abs(w.c), Math.abs(b.c), 1e-9);
  }
  // A letter to the zero power read as 0 (2x⁰ as 0, 3x⁰ + 4 as 4), or a quotient whose letter cancels read as 0
  // ((8x⁴)/(8x⁴) as 0): the line is the one before with those terms made 0 (Simplify review K06, piece 8)
  function zeroPowerIsZero(P, prev, W) {
    if (!P || P.kind !== 'expr' || P.evaluate || !prev || !W || prev.kind !== 'expr' || W.kind !== 'expr') return false;
    var src = String(prev.text || '');
    if (!src) return false;
    var zeroed = src.replace(/([a-z])\s*\^\s*\(?\s*0+\s*\)?(?![\d.])/g, '(0)');
    if (zeroed !== src) {
      var Z = parseExpr(zeroed);
      if (Z && !Z.error && sameExpr(Z, W) && !sameExpr(prev, W)) return true;
    }
    // a quotient whose letter cancels: the line before has the letter and a division, its value is a number that is
    // not 0, and the line is 0
    if (W.vars.length || !prev.vars.length || !/\/|\u00f7/.test(src)) return false;
    var pc = exprPoly(prev), wc = exprPoly(W);
    if (!pc || !wc) return false;
    var deg = function (c) { var d = -1; for (var i = 0; i < c.length; i++) if (!near(c[i], 0, 1e-12)) d = i; return d; };
    return deg(pc) === 0 && deg(wc) < 0;
  }

  // Deterministic clues about a wrong line, for the hint writer and the teacher view.
  // Each detector is best-effort and has its own try, so one that fails can't drop another's tags.
  function diagnose(P, prev, W, dopts) {
    // "prime" for something that factors: there are no factors to compare, so name the claim itself.
    var called = false;
    try { called = !!W && W.kind === 'prime'; } catch (e6) { called = false; }
    if (called) return { tags: ['called-prime'], facts: {} };
    // A special answer is a word, not an algebra step, so a slip found by rebuilding the line before would
    // match it only by chance (distribute-partial for "no solution" to 2(x + 3) = 2x + 6). Name the mix-up.
    var mix = false;
    try { mix = specialMixup(P, W); } catch (e5) { mix = false; }
    if (mix) {
      var md = diagnoseShape(P, prev, W, dopts);
      md.tags = ['special-mixup'];
      return md;
    }
    // A line with a square root of a negative number that the complex check refused (x = (−3 ± √(−31))/4):
    // it has no real solutions, like the problem, so the real-number detectors would match only by chance.
    // Only the formula slips found with complex values are named.
    var cx = false;
    try { cx = !!W && W.kind === 'statement' && !W.special && complexLine(P, W) && sameSet(P.stmt, W, P.holes); } catch (e0) { cx = false; }
    if (cx) {
      var cd = { tags: [], facts: { correctSolution: P.set.text } };
      try { cd.tags = complexRules(P, W); } catch (e1) { cd.tags = []; }
      return cd;
    }
    var d = diagnoseShape(P, prev, W, dopts);
    try {
      mistakeRules(P, prev, W, d.facts).forEach(function (r) { if (d.tags.indexOf(r) < 0) d.tags.unshift(r); });
    } catch (e) { /* best effort */ }
    // Step Q3: one whole side of the line is as it was in the line before, so no term changed sides (the page gives
    // move-term-sign no name then: that tag fits such a line only by its solutions). A yes or no, nothing else.
    var sk = false;
    try { sk = sideKept(prev, W); } catch (e13) { sk = false; }
    if (sk) d.facts.sideKept = true;
    var nr = [];
    try { nr = negRootRules(P, prev, W); } catch (e3) { nr = []; }
    try {
      quadraticRules(P, prev, W).forEach(function (r) {
        // the value under the root was right on the line before (√(−4)); only its sign was dropped
        if (nr.length && (r === 'discriminant-sign' || r === 'negative-square')) return;
        if (d.tags.indexOf(r) < 0) d.tags.unshift(r);
      });
    } catch (e2) { /* best effort */ }
    nr.forEach(function (r) { if (d.tags.indexOf(r) < 0) d.tags.unshift(r); });
    // x = 0 after the x terms canceled: first, ahead of the coincidental slips (move-term-sign, one-side-only) and
    // extra-solution, which name a value that doesn't work (0 does work; every number does)
    var vz = false;
    try { vz = variableCanceledToZero(P, prev, W); } catch (e4) { vz = false; }
    if (vz && d.tags.indexOf('variable-canceled-to-zero') < 0) d.tags.unshift('variable-canceled-to-zero');
    // exponents multiplied where they add (or added where they multiply), past the degree-6 cap: exponent-rules
    var exs = false;
    try { exs = d.tags.indexOf('exponent') < 0 && exponentSlip(P, prev, W); } catch (e9) { exs = false; }
    if (exs) d.tags.push('exponent');
    // the two exponent shapes with their own names (piece 8): ahead of the shape tags
    var psc = false, zpz = false;
    try { psc = powerSkippedCoefficient(P, prev, W); } catch (e10) { psc = false; }
    if (psc && d.tags.indexOf('power-skipped-coefficient') < 0) d.tags.unshift('power-skipped-coefficient');
    try { zpz = zeroPowerIsZero(P, prev, W); } catch (e12) { zpz = false; }
    if (zpz && d.tags.indexOf('zero-power-is-zero') < 0) d.tags.unshift('zero-power-is-zero');
    // (p/q)x = c answered x = c/p: the opposite operation, not fraction clearing (Simplify review K06, piece 2)
    var ftop = false;
    try { ftop = d.tags.indexOf('fraction-clearing') >= 0 && fractionTopOnly(P, prev, W); } catch (e8) { ftop = false; }
    if (ftop) d.tags = ['inverse-operation'].concat(d.tags.filter(function (t) { return t !== 'fraction-clearing' && t !== 'inverse-operation'; }));
    // the division done in the other order: last, a name only where no other rule gives one (pickMistake's LAST)
    var dfl = false;
    try { dfl = divisionFlipped(P, prev, W); } catch (e7) { dfl = false; }
    if (dfl && d.tags.indexOf('division-flipped') < 0) d.tags.push('division-flipped');
    return d;
  }

  // ------------------------------------------------- number-only lines (small steps, part 1)
  // The value of a number-only expression worked strictly left to right, ignoring the order of operations
  // (2 + 3 * 4 as 20, 2 * 3^2 as 36); parentheses are still worked first. null when the text isn't plain numbers
  // and + − * / ^ (a letter, a square root, a decimal point inside a fraction bar...).
  function ltrValue(text) {
    var s = String(text || '').replace(/\s+/g, ''), i = 0;
    function num() {
      var m = /^-?\d+(?:\.\d+)?/.exec(s.slice(i));
      if (m) { i += m[0].length; return Number(m[0]); }
      if (s.charAt(i) === '(') { i++; var val = seq(); if (s.charAt(i) !== ')') throw new Error('paren'); i++; return val; }
      if (s.charAt(i) === '-' && s.charAt(i + 1) === '(') { i++; return -num(); }
      throw new Error('token');
    }
    function seq() {
      var acc = num();
      while (i < s.length && s.charAt(i) !== ')') {
        var op = s.charAt(i++), b = num();
        if (op === '+') acc += b; else if (op === '-') acc -= b; else if (op === '*') acc *= b;
        else if (op === '/') acc /= b; else if (op === '^') acc = Math.pow(acc, b); else throw new Error('op');
      }
      return acc;
    }
    try { var r = seq(); return i === s.length && isFinite(r) ? r : null; } catch (e) { return null; }
  }
  // The values of a number-only line with one parenthesized sum read as if it had no parentheses, where that
  // changes what goes first: (32 − 6) ÷ 2 as 32 − 6 ÷ 2, (4 + 2) · 2 as 4 + 2 · 2, (8 − 5)² as 8 − 5² (review 2-19).
  // Only a group on the left of a product or quotient, or under a power: 2(4 + 2) as 8 + 2 stays distribute-partial.
  function parenSkippedValues(node) {
    var out = [], targets = [];
    node.traverse(function (n) {
      if (!n.isOperatorNode || n.args.length !== 2) return;
      if ((n.fn === 'multiply' || n.fn === 'divide' || n.fn === 'pow') && n.args[0].isParenthesisNode && isSum(n.args[0])) targets.push(n.args[0]);
    });
    targets.forEach(function (t) {
      try {
        var ph = new math.SymbolNode('PSKIP');
        var text = node.transform(function (n) { return n === t ? ph : n; }).toString().replace('PSKIP', t.content.toString());
        var ex = parseExpr(text);
        if (!ex.error && !ex.vars.length) { var v = evalAt(ex, 0); if (isFinite(v)) out.push(v); }
      } catch (e) { /* best effort */ }
    });
    return out;
  }
  // A product of two numbers where one is a growth or decay factor (a decimal between 0 and 2, not 1) worked with
  // the percent rate in its place: 80 · 1.2 as 80 · 0.2, 50 · 0.9 as 50 · 0.1 (review 2-19). The list of those values.
  // Only asked on a story (opts.word): a typed 4 · 1.5 is plain multiplying, and 2 for it is an arithmetic slip.
  function rateForFactorValues(node) {
    var n = strip(node), out = [];
    if (!n.isOperatorNode || n.fn !== 'multiply' || n.args.length !== 2) return out;
    var a = constValue(n.args[0]), b = constValue(n.args[1]);
    if (a == null || b == null) return out;
    [[a, b], [b, a]].forEach(function (pr) {
      var g = pr[1];
      if (g > 0 && g < 2 && !near(g, 1, 1e-12) && !near(g, Math.round(g), 1e-12)) out.push(pr[0] * Math.abs(g - 1));
    });
    return out;
  }
  // The value of a number-only sum with the sign of exactly one of its terms changed (−7 + 3 as −10, or as 10,
  // or 7 + 3 as 4): the list of those values.
  function signFlipValues(node) {
    var terms = signedTerms(node), out = [];
    if (terms.length < 2) return out;
    var vals = terms.map(function (t) { return constValue(t.node); });
    if (vals.some(function (x) { return x == null; })) return out;
    var total = 0;
    terms.forEach(function (t, k) { total += t.sign * vals[k]; });
    terms.forEach(function (t, k) { out.push(total - 2 * t.sign * vals[k]); });
    return out;
  }
  // (−3)² worked as −3², or −3² as (−3)²: the value with the parentheses the other way, or null.
  function negSquareValue(node, ex) {
    var hit = null;
    try {
      node.traverse(function (n) {
        if (hit !== null || !n.isOperatorNode || n.fn !== 'pow') return;
        var base = n.args[0], e = intOf(n.args[1]);
        if (e == null || e % 2 !== 0) return;
        if (base.isParenthesisNode && strip(base).isOperatorNode && strip(base).fn === 'unaryMinus') hit = { n: n, swap: new math.OperatorNode('-', 'unaryMinus', [new math.OperatorNode('^', 'pow', [strip(base).args[0], n.args[1]])]) };
      });
      if (hit === null) {
        node.traverse(function (n) {
          if (hit !== null || !n.isOperatorNode || n.fn !== 'unaryMinus') return;
          var inner = strip(n.args[0]);
          if (inner.isOperatorNode && inner.fn === 'pow' && inner.args[0].isConstantNode && intOf(inner.args[1]) != null && intOf(inner.args[1]) % 2 === 0) {
            hit = { n: n, swap: new math.OperatorNode('^', 'pow', [new math.ParenthesisNode(new math.OperatorNode('-', 'unaryMinus', [inner.args[0]])), inner.args[1]]) };
          }
        });
      }
      if (hit === null) return null;
      var alt = node.transform(function (n) { return n === hit.n ? hit.swap : n; });
      var ex2 = parseExpr(alt.toString());
      return ex2.error ? null : evalAt(ex2, 0);
    } catch (e) { return null; }
  }
  // 1/2 + 1/3 worked as 2/5 (tops added and bottoms added), and 3/4 ÷ 2/5 worked as 3/4 × 2/5 (no flip): the
  // tags those slips get, from the number-only line before and the value of the student's line.
  function fractionSlipTags(node, value) {
    var out = [], n = strip(node);
    var frac = function (m) { m = strip(m); if (m.isOperatorNode && m.fn === 'divide') { var a = constValue(m.args[0]), b = constValue(m.args[1]); return a == null || b == null || !b ? null : { a: a, b: b }; } return null; };
    if (n.isOperatorNode && (n.fn === 'add' || n.fn === 'subtract') && n.args.length === 2) {
      var f1 = frac(n.args[0]), f2 = frac(n.args[1]);
      if (f1 && f2 && f1.b !== f2.b && f1.b + f2.b !== 0 && near(value, (n.fn === 'add' ? f1.a + f2.a : f1.a - f2.a) / (f1.b + f2.b), 1e-9)) out.push('added-across');
    }
    if (n.isOperatorNode && n.fn === 'divide' && n.args.length === 2) {
      var g1 = frac(n.args[0]), g2 = frac(n.args[1]);
      if (g1 && g2 && near(value, (g1.a * g2.a) / (g1.b * g2.b), 1e-9) && !near(value, (g1.a * g2.b) / (g1.b * g2.a), 1e-9)) out.push('no-reciprocal');
    }
    return out;
  }
  // The slips a number-only line can show, from the line before it (pe, with no letter) and the student's line (W).
  // A coefficient raised with its base (Simplify review K06, piece 5): 2·3² worked as (2·3)² = 36, 20(3)³ as 60³: the
  // values of the number-only line with one such term a·b^n (a, b not 0, 1 or −1, n ≥ 2) changed to (a·b)^n.
  function coefRaisedValues(node) {
    var out = [], targets = [];
    node.traverse(function (n) {
      if (!n.isOperatorNode || n.fn !== 'multiply' || n.args.length !== 2) return;
      for (var s = 0; s < 2; s++) {
        var pw = strip(n.args[1 - s]);
        if (!pw || !pw.isOperatorNode || pw.fn !== 'pow' || pw.args.length !== 2) continue;
        var a = constValue(n.args[s]), b = constValue(pw.args[0]), k = intOf(pw.args[1]);
        if (a === null || b === null || k === null || k < 2) continue;
        if (near(a, 0, 1e-12) || near(Math.abs(a), 1, 1e-12) || near(b, 0, 1e-12) || near(Math.abs(b), 1, 1e-12)) continue;
        targets.push({ node: n, a: a, b: b, k: k });
      }
    });
    targets.forEach(function (t) {
      try {
        var ph = new math.SymbolNode('CRAISE');
        var text = node.transform(function (n) { return n === t.node ? ph : n; }).toString().replace('CRAISE', '(' + fmtNum(t.a * t.b) + ')^' + t.k);
        var ex = parseExpr(text);
        if (!ex.error && !ex.vars.length) { var v = evalAt(ex, 0); if (isFinite(v)) out.push(v); }
      } catch (e) { /* best effort */ }
    });
    return out;
  }
  function numericTags(pe, W, word) {
    var out = [], want = evalAt(pe, 0), got = evalAt(W, 0);
    if (!isFinite(want) || !isFinite(got) || near(want, got, 1e-9)) return out;
    var ltr = ltrValue(pe.normalized || pe.text);
    if (ltr !== null && !near(ltr, want, 1e-9) && near(ltr, got, 1e-9)) out.push('order-of-operations');
    else if (parenSkippedValues(pe.node).some(function (x) { return !near(x, want, 1e-9) && near(x, got, 1e-9); })) out.push('order-of-operations');
    if (word && rateForFactorValues(pe.node).some(function (x) { return near(x, got, 1e-9); })) out.push('growth-factor-rate');
    if (signFlipValues(pe.node).some(function (x) { return near(x, got, 1e-9); })) out.push('sign');
    var ns = negSquareValue(pe.node, pe);
    if (ns !== null && near(ns, got, 1e-9)) out.push('negative-square');
    // a coefficient raised with its base: a last resort (pickMistake's LAST), named the order of operations
    try { if (coefRaisedValues(pe.node).some(function (x) { return !near(x, want, 1e-9) && near(x, got, 1e-9); })) out.push('coefficient-raised'); } catch (ecr) { /* best effort */ }
    return out.concat(fractionSlipTags(pe.node, got));
  }
  // ------------------------------------------------- slope from two points (A3, plan item 7)
  // The two changes of a slope shape, (y2 − y1)/(x2 − x1): a fraction whose top and bottom are each one plain number
  // minus another (the hidden target of the slope and average-rate stories, (13 − 5)/(6 − 2) or (0 − (−5))/(1 − (−3))).
  // null for any other shape, so a line after 8/4 is never read as a slope line.
  function slopeDiffs(node) {
    var n = strip(node);
    if (!n || !n.isOperatorNode || n.fn !== 'divide' || n.args.length !== 2) return null;
    var plain = function (m) {
      m = strip(m);
      if (m.isConstantNode && typeof m.value === 'number') return m.value;
      if (m.isOperatorNode && m.fn === 'unaryMinus' && m.args.length === 1) { var k = plain(m.args[0]); return k == null ? null : -k; }
      return null;
    };
    var diff = function (m) {
      m = strip(m);
      if (!m.isOperatorNode || m.fn !== 'subtract' || m.args.length !== 2) return null;
      var a = plain(m.args[0]), b = plain(m.args[1]);
      return a == null || b == null ? null : a - b;
    };
    var dy = diff(n.args[0]), dx = diff(n.args[1]);
    return dy == null || dx == null || !isFinite(dy) || !isFinite(dx) ? null : { dy: dy, dx: dx };
  }
  // The slope slips a number-only line can show after a slope shape (pe) from the value of the student's line (got):
  // slope-flipped when the line is the change in x over the change in y (4/8, or 1/2, for (13 − 5)/(6 − 2)), and
  // rate-ignores-x-step when it is the change in y alone while x moved more than 1 step (30 for (40 − 10)/(2 − 0)).
  // Nothing when the two changes are the same size (the reciprocal is the slope itself) or either is ±1 (the change
  // in y alone is the slope): those are coincidences, and the line keeps its arithmetic name. A line that is both
  // (2 for (6 − 4)/(7 − 3)) is named slope-flipped, whose hint also leads a student who skipped the division.
  // a line written as one fraction of two plain numbers, 6/9: its top and bottom as written (null otherwise)
  function writtenFraction(node) {
    try {
      if (!node || node.type !== 'OperatorNode' || node.op !== '/' || node.args.length !== 2) return null;
      var a = node.args[0].evaluate(), b = node.args[1].evaluate();
      if (typeof a !== 'number' || typeof b !== 'number' || !isFinite(a) || !isFinite(b)) return null;
      return { num: a, den: b };
    } catch (e) { return null; }
  }
  function slopeTags(pe, got, W) {
    var out = [], d = slopeDiffs(pe.node);
    if (!d || !isFinite(got) || near(d.dx, 0) || near(d.dy, 0)) return out;
    // equal changes: the flip is the slope itself; the slope itself is no slip
    if (near(Math.abs(d.dy), Math.abs(d.dx)) || near(got, d.dy / d.dx)) return out;
    var frac = writtenFraction(W && W.node);
    // the flip: the change in x over the change in y. Not when the change in y is ±1 (the value is also "the change in
    // x alone"), and not when the line is written as a fraction with the change in y still on top (6/9 for
    // (17 − 11)/(9 − 5): the bottom is the slip, so the hint about what is on top would be false)
    if (near(got, d.dx / d.dy) && !near(Math.abs(d.dy), 1) && !(frac && near(Math.abs(frac.num), Math.abs(d.dy)))) out.push('slope-flipped');
    // the change in y alone: only a slip when x moved more than one step
    else if (near(got, d.dy) && !near(Math.abs(d.dx), 1)) out.push('rate-ignores-x-step');
    return out;
  }
  // 5x − 3x written as 2, or 5x − 3x + 4 as 2 + 4: the letter dropped. pc and wc are the polynomials of the line
  // before and the student's line: true when every coefficient of a power of x that went missing was added into
  // the number term and nothing else changed.
  function droppedVariable(pc, wc) {
    if (!pc || !wc || wc.length >= pc.length) return false;
    var moved = 0, any = false;
    for (var k = 1; k < pc.length; k++) {
      var a = pc[k] || 0, b = wc[k] || 0;
      if (near(a, b, 1e-9)) continue;
      if (!near(b, 0, 1e-9) || near(a, 0, 1e-9)) return false;
      moved += a; any = true;
    }
    return any && near((wc[0] || 0), (pc[0] || 0) + moved, 1e-9);
  }

  // Unlike terms put together (5x + 8 written as 13x): the coefficients add up to the same total, with fewer
  // nonzero terms. pc and wc are the polynomials of the line before and the student's line (or of one side).
  function combinedUnlike(pc, wc) {
    if (!pc || !wc) return false;
    var sum = function (c) { return c.reduce(function (s, x) { return s + x; }, 0); };
    var nz = function (c) { return c.filter(function (x) { return !near(x, 0, 1e-12); }).length; };
    return near(sum(pc), sum(wc), 1e-9) && nz(wc) < nz(pc);
  }

  // A squared binomial worked term by term: pc is a perfect square trinomial, (x + a)² or k(x + a)², and wc keeps
  // its first and last terms with the middle term left out (x² + a²) or halved (x² + ax + a²). Nothing else.
  function halvedSquare(pc, wc) {
    if (!pc || !wc || pc.length !== 3 || wc.length !== 3 || near(pc[1], 0, 1e-12) || near(pc[2], 0, 1e-12)) return false;
    if (!near(pc[1] * pc[1], 4 * pc[0] * pc[2], 1e-9)) return false;
    if (!near(pc[0], wc[0], 1e-9) || !near(pc[2], wc[2], 1e-9)) return false;
    return near(wc[1], 0, 1e-9) || near(wc[1], pc[1] / 2, 1e-9);
  }
  // Whether an expression is written with a sum or difference raised to the power 2 ((x + 4)², 3(x − 1)²).
  function hasSquaredSum(ex) {
    var hit = false;
    try {
      ex.node.traverse(function (n) {
        if (hit || !n.isOperatorNode || n.fn !== 'pow' || intOf(n.args[1]) !== 2) return;
        var b = strip(n.args[0]);
        if (b && b.isOperatorNode && (b.fn === 'add' || b.fn === 'subtract') && b.args.length === 2) hit = true;
      });
    } catch (e) { hit = false; }
    return hit;
  }

  // How many times the letter v is a factor of a product written with it more than once (x · x, 3x · x · x): 0 for
  // any other shape, or when a factor is neither the letter nor a plain number.
  function letterFactors(node, v) {
    var count = 0, ok = true;
    var walk = function (n) {
      n = strip(n);
      if (!ok || !n) { ok = false; return; }
      if (n.isOperatorNode && n.fn === 'multiply') { n.args.forEach(walk); return; }
      if (n.isSymbolNode && n.name === v) { count++; return; }
      if (n.isConstantNode && typeof n.value === 'number') return;
      ok = false;
    };
    try { walk(node); } catch (e) { ok = false; }
    return ok && count > 1 ? count : 0;
  }

  function diagnoseShape(P, prev, W, dopts) {
    var v = P.variable, tags = [], facts = {};
    if (P.kind === 'expr') {
      var pe = prev && prev.kind === 'expr' ? prev : P.expr;
      // a false number check with no letter (2 · 3 = 5 before factoring): an arithmetic slip, not a changed type
      if (W && W.kind === 'statement' && !W.special && W.vars.length === 0 && W.parts.length === 1 && isEquationOnly(W)) return { tags: tags, facts: facts };
      if (!W || W.kind !== 'expr') { tags.push('changed-type'); return { tags: tags, facts: facts }; }
      var pc = exprPoly(pe), wc = exprPoly(W);
      if (pc) facts.previousSimplified = polyToString(pc, v);
      if (wc) facts.lineSimplified = polyToString(wc, v);
      // a number-only step (P.numeric, or a line after the letter dropped out): the order of operations, a sign,
      // (−3)² against −3², fractions added across or divided without the flip
      if (!pe.vars.length && !W.vars.length) {
        try { numericTags(pe, W, !!(dopts && dopts.word)).forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); } catch (en) { /* best effort */ }
        // a slope shape worked upside down or as the change in y alone (A3): after the number-only slips, never over them
        try { slopeTags(pe, evalAt(W, 0), W).forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); } catch (esl) { /* best effort */ }
      }
      if (droppedVariable(pc, wc)) tags.push('dropped-variable');
      if (pc && wc) {
        var n = Math.max(pc.length, wc.length), diffs = [], allFlip = true;
        for (var k = 0; k < n; k++) {
          var a = pc[k] || 0, b = wc[k] || 0;
          if (!near(a, b, 1e-9)) { diffs.push(k); if (!near(a, -b, 1e-9)) allFlip = false; }
        }
        if (diffs.length && allFlip) tags.push('sign');
        if (pc.length === 3 && diffs.length === 1 && diffs[0] === 1 && near(wc[1] || 0, 0)) tags.push('missing-middle-term');
        else if (diffs.length === 1 && diffs[0] === 1 && halvedSquare(pc, wc)) tags.push('missing-middle-term');   // (x + 3)² as x² + 3x + 9
        var nz = function (c) { return c.filter(function (x) { return !near(x, 0, 1e-12); }).length; };
        if (combinedUnlike(pc, wc)) tags.push('combined-unlike');
        if (wc.length !== pc.length) tags.push('degree-changed');
        // a single term whose power changed but whose coefficient didn't: x^2*x^3 -> x^6
        if (nz(pc) === 1 && nz(wc) === 1 && pc.length !== wc.length && near(pc[pc.length - 1], wc[wc.length - 1])) tags.push('exponent');
        // the copies of the letter added instead of multiplied: x · x as 2x, x · x · x as 3x (the line before written
        // as a product of the letter with itself, so 2x² as 4x is not called this)
        else if (nz(pc) === 1 && nz(wc) === 1 && wc.length === 2 && pc.length > 2 && letterFactors(pe.node, v) === pc.length - 1 &&
                 near(wc[1], pc[pc.length - 1] * (pc.length - 1), 1e-9)) tags.push('exponent');
        // clues about the combining step itself (which kind, which written terms), ahead of the shape tags
        try {
          var lt = likeTermsClues(pe, wc);
          lt.tags.forEach(function (t) { if (tags.indexOf(t) < 0) tags.unshift(t); });
          Object.keys(lt.facts).forEach(function (k) { facts[k] = lt.facts[k]; });
        } catch (e9) { /* best effort */ }
      }
      var x0 = 2;
      if (!isFinite(evalAt(pe, x0)) || !isFinite(evalAt(W, x0))) x0 = 3;
      // K03: no try-value fact when the line before has one value whatever the letter is (8y − 8y + 4, (2x + 2)/(x + 1)):
      // that value is the problem's answer, so a hint built from it would give the answer away
      var c2 = evalAt(pe, 2), c3 = evalAt(pe, 3), c5 = evalAt(pe, 5);
      var constLine = isFinite(c2) && isFinite(c3) && isFinite(c5) && near(c2, c3, 1e-9) && near(c2, c5, 1e-9);
      if (!constLine) facts.substitution = { value: x0, previous: evalAt(pe, x0), line: evalAt(W, x0) };
      return { tags: tags, facts: facts };
    }
    var ref = P.set, wset = W && W.kind === 'statement' ? describeSet(W, v) : null;
    facts.correctSolution = P.exact ? P.exact.text : ref.text;
    if (wset) facts.lineSolution = wset.text;
    if (W && W.kind === 'statement') {
      var pEq = isEquationOnly(P.stmt), wEq = isEquationOnly(W);
      if (pEq !== wEq && !W.special && W.vars.length && !onlyNeq(W)) tags.push('changed-symbol');   // x ≠ 2 isn't an inequality slip
      // the letter dropped on one side (5x − 3x = 2 written as 2 = 2), the other side as it was
      try {
        if (prev && prev.kind === 'statement' && !prev.special && !W.special && prev.parts.length === 1 && W.parts.length === 1 &&
            prev.parts[0].sides.length === 2 && W.parts[0].sides.length === 2) {
          var ps = prev.parts[0].sides.map(exprPoly), ws = W.parts[0].sides.map(exprPoly), same = function (a, b) {
            if (!a || !b) return false;
            for (var q = 0; q < Math.max(a.length, b.length); q++) if (!near(a[q] || 0, b[q] || 0, 1e-9)) return false;
            return true;
          };
          if ((droppedVariable(ps[0], ws[0]) && same(ps[1], ws[1])) || (droppedVariable(ps[1], ws[1]) && same(ps[0], ws[0]))) tags.push('dropped-variable');
          // unlike terms put together on one side (5x + 8 = 43 written as 13x = 43), the other side as it was
          else if ((combinedUnlike(ps[0], ws[0]) && same(ps[1], ws[1])) || (combinedUnlike(ps[1], ws[1]) && same(ps[0], ws[0]))) tags.push('combined-unlike');
          // a squared binomial on one side worked term by term ((x + 4)² = 25 written as x² + 16 = 25), the other side as it was
          else if ([0, 1].some(function (i) { return hasSquaredSum(prev.parts[0].sides[i]) && halvedSquare(ps[i], ws[i]) && same(ps[1 - i], ws[1 - i]); })) tags.push('missing-middle-term');
        }
      } catch (ed) { /* best effort */ }
      if (pEq && wEq && wset && !ref.intervals.length && !wset.intervals.length) {
        var R = ref.points, S = wset.points;
        var has = function (arr, x) { return arr.some(function (y) { return near(x, y, 1e-7); }); };
        if (S.length && S.length < R.length && S.every(function (s) { return has(R, s); })) tags.push('lost-solution');
        if (S.length > R.length && R.every(function (r) { return has(S, r); })) tags.push('extra-solution');
        // Solutions with their signs changed. With a letter in an exponent on both lines, that comes from a
        // reciprocal ((0.98)^t = 1.25 for 800/1000), not from a sign.
        var recip = false;
        try { recip = !!P.nonPoly && stmtVarInExponent(W); } catch (e7) { recip = false; }
        if (R.length && R.length === S.length && R.every(function (r) { return has(S, -r); }) && !R.every(function (r) { return near(r, 0); }) && !recip) tags.push('sign');
        // solved a x + b = 0 as x = -b: forgot to divide by the coefficient
        if (prev && prev.kind === 'statement' && !prev.special && R.length === S.length) {
          prev.parts.forEach(function (ch) {
            if (ch.ops.length !== 1) return;
            chainCrit(ch);
            var pl = ch.polys[0];
            if (!pl || pl.length !== 2 || near(Math.abs(pl[1]), 1)) return;
            var r0 = -pl[0] / pl[1], wrongRoot = -pl[0];
            var others = R.filter(function (r) { return !near(r, r0, 1e-7); });
            if (has(R, r0) && has(S, wrongRoot) && others.every(function (r) { return has(S, r); })) tags.push('forgot-coefficient');
          });
        }
      }
      if (!pEq && !wEq) {
        var crit = uniqSorted(stmtCrit(P.stmt).concat(stmtCrit(W)));
        var opens = [];
        if (crit.length) {
          opens.push(crit[0] - 1.37, crit[crit.length - 1] + 1.37);
          for (var i = 0; i + 1 < crit.length; i++) opens.push((crit[i] + crit[i + 1]) / 2);
        } else opens.push(0.5);
        var opp = opens.every(function (x) { return stmtTruth(P.stmt, x) !== stmtTruth(W, x); });
        var same = opens.every(function (x) { return stmtTruth(P.stmt, x) === stmtTruth(W, x); });
        if (opp) tags.push('inequality-flip');
        else if (same) tags.push('endpoint');
      }
      var x1 = ref.points.length ? ref.points[0] : null;
      if (x1 == null && ref.intervals.length) {
        var iv = ref.intervals[0];
        x1 = iv.lo === -Infinity ? (iv.hi === Infinity ? 0 : iv.hi - 1) : (iv.hi === Infinity ? iv.lo + 1 : (iv.lo + iv.hi) / 2);
      }
      if (x1 != null) {
        var sidesAt = function (S2) {
          if (!S2 || S2.kind !== 'statement' || S2.special) return null;
          return S2.parts.map(function (ch) { return ch.sides.map(function (ex) { return fmtNum(evalAt(ex, x1)); }).join(' vs '); }).join('; ');
        };
        facts.substitution = { value: x1, previous: sidesAt(prev), line: sidesAt(W) };
      }
    }
    return { tags: tags, facts: facts };
  }

  // ------------------------------------------------- a, b and c for the quadratic formula
  // A line that names the coefficients, like "a = 2, b = 5, c = −3" (commas, semicolons, "and", "y", a comma
  // and "and", or spaces between), some of them, or one per line. Read only in a quadratic equation that isn't
  // a word problem and whose letter isn't a, b or c, and only when the line can't be read any other way.

  var GIVEN_ITEM = /^([abc])\s*=\s*(.+?)\s*(?:(?:[,;]\s*(?:(?:and|y)\s+)?|\s(?:and|y)\s)\s*|\s+(?=[abc]\s*=)|$)/;

  // The coefficients [c, b, a] of one quadratic equation with every term moved to the left, or null.
  function quadCoefs(S) {
    if (!S || S.kind !== 'statement' || S.special || S.parts.length !== 1) return null;
    var ch = S.parts[0];
    if (ch.ops.length !== 1 || ch.ops[0] !== '=') return null;
    chainCrit(ch);
    var pl = ch.polys[0];
    return pl && pl.length === 3 ? pl : null;
  }

  function givensEligible(P, word) {
    return !word && P.kind === 'statement' && 'abc'.indexOf(P.variable) < 0 && !(P.holes || []).length && !!quadCoefs(P.stmt);
  }

  // { a: 2, b: 5, c: -3 } from a normalized line, or null when the line is anything else.
  function parseGivens(s) {
    var out = {}, n = 0, rest = s;
    while (rest.length) {
      var m = rest.match(GIVEN_ITEM);
      if (!m || out.hasOwnProperty(m[1])) return null;
      var ex = parseExpr(m[2]);
      if (ex.error || ex.vars.length) return null;
      var val = evalAt(ex, 0);
      if (!isFinite(val)) return null;
      out[m[1]] = val; n++;
      rest = rest.slice(m[0].length);
    }
    return n ? out : null;
  }

  // The a, b, c that count for an equation: its coefficients with every term moved to either side, as
  // written or times a number the student can see (a common factor divided out, fractions cleared).
  function givenRefs(S) {
    var pl = quadCoefs(S), out = [];
    if (!pl) return out;
    visibleScales(pl, S.text).forEach(function (k) {
      [k, -k].forEach(function (m) {
        var T = { a: pl[2] * m, b: pl[1] * m, c: pl[0] * m };
        if (!out.some(function (U) { return near(U.a, T.a) && near(U.b, T.b) && near(U.c, T.c); })) out.push(T);
      });
    });
    return out;
  }

  function givensFit(named, T) {
    for (var k in named) if (!near(named[k], T[k], 1e-9)) return false;
    return true;
  }

  // Which slip gives these values: a term moved to the other side without changing its sign (2x² = 3 − 5x
  // read as a = 2, b = −5, c = 3), or only signs changed (b = −5 for 2x² + 5x − 3 = 0). Tags of existing
  // mistakes only: move-term-sign, or coefficient-sign (shown as sign-slip).
  function givensTags(named, S) {
    var ch = S.parts[0], deg = { a: 2, b: 1, c: 0 }, k;
    var L = exprPoly(ch.sides[0]), R = exprPoly(ch.sides[1]);
    var zero = function (p) { return p.every(function (x) { return near(x, 0); }); };
    if (L && R && L.length <= 3 && R.length <= 3 && !zero(L) && !zero(R)) {   // a term had to change sides
      for (var s = 1; s >= -1; s -= 2) {
        var moved = false, all = true;
        for (k in named) {
          var l = L[deg[k]] || 0, r = R[deg[k]] || 0;
          if (near(named[k], s * (l - r), 1e-9)) continue;
          if (near(named[k], l + r, 1e-9)) { moved = true; continue; }
          all = false;
        }
        if (all && moved) return ['move-term-sign'];
      }
    }
    var flip = givenRefs(S).some(function (T) {
      var flipped = false;
      for (var j in named) {
        if (near(named[j], T[j], 1e-9)) continue;
        if (near(named[j], -T[j], 1e-9)) { flipped = true; continue; }
        return false;
      }
      return flipped;
    });
    return flip ? ['coefficient-sign'] : [];
  }

  // Letters that mean something else in other methods, so a line that fits no coefficients isn't called wrong:
  // - completing the square: c is the (b/2)² number, (b/(2a))² or b²/(4a) for a, b of the problem or the last
  //   correct equation (c = 9 for x² + 6x = 7, b = 6 and then c = 9). With a named too, only for a perfect
  //   square a·x² + b·x + c that is a side of one of those equations (a = 1, b = 6, c = 9 for the trinomial
  //   of x² + 6x + 9 = 16): a = 4, b = −8, c = 1 for 4x² − 8x − 1 = 0 is a sign slip on c.
  // - factoring: a and b (no c) on a line of their own are the two numbers that multiply to a·c and add to b
  //   (a = 2, b = 3 for x² + 5x + 6 = 0; a = 6, b = 1 for 2x² + 7x + 3 = 0).
  function givensOtherMethod(named, G, group, refs, eqs) {
    var has = function (k) { return named.hasOwnProperty(k); };
    var squareOf = function (a, b) { var h = b / (2 * a); return near(named.c, h * h, 1e-9) || near(named.c, h * h * a, 1e-9); };
    var square = false;
    if (has('c') && has('a')) {
      square = named.a > 0 && has('b') && squareOf(named.a, named.b) && eqs.some(function (S) {
        return sidesOf(S).some(function (ex) {
          var p = exprPoly(ex);
          return p && p.length === 3 && near(p[2], named.a, 1e-9) && near(p[1], named.b, 1e-9) && near(p[0], named.c, 1e-9);
        });
      });
    } else if (has('c')) {
      square = refs.some(function (T) { return T.a > 0 && (!has('b') || near(named.b, T.b, 1e-9)) && squareOf(T.a, T.b); });
    }
    if (square) return true;
    if (group || !G.hasOwnProperty('a') || !G.hasOwnProperty('b') || G.hasOwnProperty('c')) return false;
    return refs.some(function (T) { return near(G.a * G.b, T.a * T.c, 1e-9) && near(G.a + G.b, T.b, 1e-9); });
  }

  // A line of a, b, c values (G) with the ones named on the coefficient lines just before it (group).
  // They are checked first: when they fit the problem or the last correct equation, the line is a side line.
  // Otherwise, when the line starts a group and its values are different solutions of the problem
  // (a = −2, b = −3 for x² + 5x + 6 = 0), it names answers with the wrong letters and stays unreadable
  // (null), and so does a line that fits another method (givensOtherMethod). Anything else is a wrong line.
  function givensLine(P, s, group, lastFull) {
    var G = parseGivens(s);
    if (!G) return null;
    var named = {}, k;
    for (k in G) if (group && group.hasOwnProperty(k)) { group = null; break; }   // a letter named again starts over
    for (k in group || {}) named[k] = group[k];
    for (k in G) named[k] = G[k];
    var refs = givenRefs(P.stmt).concat(lastFull && lastFull !== P.stmt ? givenRefs(lastFull) : []);
    if (refs.some(function (T) { return givensFit(named, T); })) return { status: 'side', named: named };
    var roots = (P.set && P.set.points) || [], seen = [], answers = !group;
    for (k in G) {
      if (!nearAny(G[k], roots) || nearAny(G[k], seen)) answers = false;
      seen.push(G[k]);
    }
    if (answers || givensOtherMethod(named, G, group, refs, [P.stmt, lastFull])) return null;
    var tags = [];
    try { tags = givensTags(named, quadCoefs(lastFull) ? lastFull : P.stmt); } catch (e) { tags = []; }
    return { status: 'wrong', named: named, tags: tags };
  }

  function finished(P, last) {
    var v = P.variable;
    if (P.kind === 'expr') {
      // "prime" that is true about the whole problem is the answer
      if (last.kind === 'prime') return { done: true };
      if (P.verb === 'factor') {
        if (!isFactored(last.node)) return withMsg({ done: false }, 'fin-factor');
        // Factored completely: no factor in parentheses can be factored again over the integers
        // ((x² − 9)(x² − 4), (4x + 4)(4x − 4) and 2x(2x² + 3x + 1) are not finished). When the engine can't
        // tell (a fraction or decimal coefficient, a radical, degree 4 and up with no rational root), it accepts.
        var more = sumFactors(last.node, []).some(function (f) {
          try { return isPrimeZ(exprPoly(nodeExpr(f, v))) === false; } catch (e) { return false; }
        });
        return more ? withMsg({ done: false }, 'fin-factor-more') : { done: true };
      }
      // a number-only problem ends with one simple number (−4, 5/6, 3√2), not 6/20 or 2 + 12
      if (P.numeric) return isSimpleNumber(last.node) ? { done: true } : withMsg({ done: false }, 'fin-number');
      // K04 part 4 (both builders): c·x^0 and a·x^1 are not finished; when that is the only thing left, the message says so
      if (!isSimplified(last.node, v)) return withMsg({ done: false }, 'fin-simplify');
      return isSimplified(last.node, v, true) && !trivialPower(last.node, v) ? { done: true } : withMsg({ done: false }, 'fin-power');
    }
    // A quadratic with no real roots: a last line with a square root of a negative number (x = ±√(−4),
    // √(9 − 40) = √(−31)) is a step toward the answer, not the answer. Ask what the negative means.
    if (complexLine(P, last)) return withMsg({ done: false }, 'fin-sqrt-negative');
    // With excluded values, a true number line (2 = 2) doesn't say which numbers work, and neither does a
    // line that divides by 0 (a check of an excluded value).
    if (!last.special && last.vars.length === 0 && (P.holes || []).length && (stmtTruth(last, 0) || !realSides(last))) {
      return withMsg({ done: false }, 'fin-keep-going');
    }
    if (last.special || last.vars.length === 0) return { done: true };
    if (isolated(last, v)) {
      return constSidesSimple(last, v) ? { done: true } :
        withMsg({ done: false }, /sqrt/.test(last.normalized || last.text || '') ? 'fin-isolated-radical' : 'fin-isolated-simplify', { v: v });
    }
    // When no x can be left by itself (no solution, or every number works), don't say "until x is by itself".
    var ans = P.set || {};
    if (ans.all || ans.allBut || ans.none || ans.text === 'no solution' || ans.text === 'all real numbers') return withMsg({ done: false }, 'fin-keep-going');
    return withMsg({ done: false }, 'fin-isolate', { v: v });
  }

  // ------------------------------------------------------- one factor, or one part, at a time
  // After a zero product ((x + 2)(x + 3) = 0, or x + 2 = 0 or x + 3 = 0) a student may solve one factor at a
  // time, each factor or each root on its own line; after a compound inequality (−5 < 2x + 1 ≤ 9, or
  // −5 < 2x + 1 and 2x + 1 ≤ 9) one part at a time, each part on its own lines. Such a line has the solutions
  // of one piece, not of the whole problem, so judgeStatementLine calls it changes-solutions; check() accepts it
  // as ok (note 'one factor at a time' or 'one part at a time'). A factor's line is accepted only when every
  // factor not started yet is covered by a later line (one with that factor's solutions, or with the whole
  // problem's): a root written alone where the work stops keeps its verdict, a lost solution, which the bank
  // plants the same way (x(x − 5) = 0, then x = 5). A part of a compound is accepted at once: one part alone is
  // work in progress, and the work says "keep going" until the other part is solved. The work is complete when
  // every piece was reached and each one is solved: the factors join by "or" and the parts by "and", so the
  // solved pieces together are the whole problem's answer.
  // The pieces of a line a student may take one at a time: each factor of a product equal to 0 (as "factor = 0"),
  // each part of an "or" line, each part of an "and" line of inequalities, or the two halves of a chain with two
  // inequality signs (a < b and b ≤ c, from the line's own sides). Null for any other line.
  function branchPieces(S) {
    if (!S || S.kind !== 'statement' || S.special || !S.vars.length) return null;
    var pieces = [], ineqOnly = function (c) { return c.ops.every(function (o) { return o !== '=' && o !== '!='; }); };
    if (S.parts.length >= 2) {
      if (S.conn === 'and' && !S.parts.every(function (c) { return c.ops.length === 1 && ineqOnly(c); })) return null;
      S.parts.forEach(function (c) { pieces.push({ kind: 'statement', parts: [c], conn: S.conn, vars: S.vars, text: S.text }); });
      return pieces;
    }
    var ch = S.parts[0];
    if (ch.ops.length === 2 && ineqOnly(ch)) {
      for (var h = 0; h < 2; h++) {
        var half = { kind: 'chain', sides: [ch.sides[h], ch.sides[h + 1]], ops: [ch.ops[h]], vars: unionVars([ch.sides[h], ch.sides[h + 1]]), crit: null, polys: [] };
        pieces.push({ kind: 'statement', parts: [half], conn: 'and', vars: half.vars, text: S.text });
      }
      return pieces;
    }
    if (ch.ops.length !== 1 || ch.ops[0] !== '=' || ch.sides.length !== 2) return null;
    var side = -1;
    for (var i = 0; i < 2; i++) { var cv = constValue(ch.sides[i].node); if (cv !== null && near(cv, 0)) side = 1 - i; }
    if (side < 0) return null;
    var prod = strip(ch.sides[side].node);
    if (!(prod.isOperatorNode && prod.fn === 'multiply')) return null;
    var factors = [];
    (function walk(n) { n = strip(n); if (n.isOperatorNode && n.fn === 'multiply') n.args.forEach(walk); else factors.push(n); })(prod);
    factors.forEach(function (f) {
      var L = parseLine(f.toString() + ' = 0');
      if (!L.error && L.kind === 'statement' && !L.special && L.vars.length) pieces.push(L);
    });
    return pieces.length >= 2 ? pieces : null;
  }

  // Which piece the line works on (its solutions are that piece's), or -1. For a product, every factor not
  // started yet must be covered by a later line, else -1 and the line is judged against the whole problem, as
  // before; a part of a compound ("and") needs no later line.
  function zpPiece(P, zp, as, lineTexts, i) {
    var holes = P.holes || [], q = -1, k;
    for (k = 0; k < zp.pieces.length && q < 0; k++) if (sameSet(zp.pieces[k], as, holes)) q = k;
    if (q < 0 || zp.join === 'and') return q;
    var later = null, whole = false;
    for (k = 0; k < zp.pieces.length; k++) {
      if (k === q || zp.lines[k]) continue;
      if (later === null) {
        later = [];
        for (var m = i + 1; m < lineTexts.length; m++) {
          var L = parseLine(lineTexts[m], P.variable);
          if (!L.error && L.kind === 'statement' && !L.special && L.vars.length && !varProblem(L, P.variable)) later.push(L);
        }
        whole = later.some(function (L) { return sameSet(P.stmt, L, holes); });
      }
      if (whole) break;
      var piece = zp.pieces[k];
      if (!later.some(function (L) { return sameSet(piece, L, holes); })) return -1;
    }
    return q;
  }

  // opts.word: the problem is the hidden equation of a word problem. The first line the student writes
  // must be their own equation for the story (any equivalent form), not just the answer.
  // ---------------------------------------------------------- messy lines (build step 1)
  // Real work on paper carries words around the math: a step number ("1)", "Step 2:"), a bullet, units on the answer
  // ("x = 4 hours"), a note on what was done ("2x = 8 (subtract 3)", "x = 4 is the answer"), a line of words alone
  // ("subtract 3 from both sides") and the same operation written under both sides ("-3 -3", "/2 /2"). Each made the
  // line unreadable and stopped the check there. lineSpan(raw) gives the part of the typed line that is math:
  // { start, end } (a slice of raw, so a marked part still maps back to the typed characters), or { note: true } for
  // a line that is only a note. Only words come off; no number, letter or sign inside the math ever changes, and a
  // tail that turns down an answer ("x = 3 (extraneous)", "x = 4 is not a solution") is never taken off.
  // check(), locate(), follows() and normalizeMap() read lines through it for the kinds whose lines are math
  // (cleanable); a meaning question, a classification, a data list, a graph and function notation read their words.
  var LETTERS = 'a-zA-ZÁÉÍÓÚÑÜáéíóúñü';
  var MS_LEAD = new RegExp('^\\s*(?:(?:step|paso)\\s*\\d{1,2}\\s*[:.)\\-]?|#\\s*\\d{1,2}\\s*[:.)]?|\\d{1,2}\\s*[):]|[a-h]\\s*\\)|[•▪◦‣])\\s+(?=\\S)', 'i');
  // a tail of words may start with one of these only when the math before it is a whole statement (it has a comparison)
  var MS_SHORT = { is: 1, es: 1, ft: 1, in: 1, cm: 1, mm: 1, km: 1, mi: 1, yd: 1, hr: 1, kg: 1, lb: 1, oz: 1, ml: 1 };
  // words that are math, or join two answers: a tail never starts with one (x = 4 squared, x = 7 and 2, 3x + 2y = 6 for y)
  var MS_KEEP = /^(?:prime|primo|factor\w*|irreducible|and|or|for|para|plus|minus|times|over|squared|cubed|half|twice|double|triple|divided|multiplied|mas|más|menos|por|entre|sobre|cuadrado|cubo|mitad|doble|sqrt|abs|pi|round|rounded|redondea|redondeado|nearest|to|of|when|if|where|cuando|si|donde)$/i;
  // a tail with one of these turns the answer down or says it is false: the line stays as written (unreadable)
  var MS_REFUSE = /\b(?:not|no|never|extraneous|reject(?:ed)?|invalid|impossible|undefined|false|doesn['’]?t|isn['’]?t|cannot|can['’]?t|won['’]?t|nope|extraña|extrana|rechaz\w*|falso|imposible|nunca)\b/i;
  // a line of words alone with one of these is a note about the step (not an answer like "no solution" or "prime")
  var MS_NOTE = /\b(?:subtract\w*|add|adds|added|adding|divid\w*|multipl\w*|distribut\w*|combin\w*|simplif\w*|isolat\w*|move[sd]?|moving|undo\w*|both|sides?|like terms|inverse|opposite|plug\w*|substitut\w*|check\w*|answer|done|yes|true|works|cancel\w*|flip\w*|because|resta\w*|restamos|suma\w*|divide\w*|multiplic\w*|distribu\w*|combin\w*|simplific\w*|despej\w*|ambos|lados|semejantes|comprob\w*|compruebo|respuesta|listo|cierto|verdadero)\b/i;
  // the same operation written under both sides: "-3 -3", "/2 /2", "÷ 2 ÷ 2", "+5x +5x", "x2 x2" is not one
  var MS_PAIR = /^\s*([+\-−–—*×·÷\/])\s*(\d+(?:\.\d+)?[a-z]?|[a-z])\s+([+\-−–—*×·÷\/])\s*(\d+(?:\.\d+)?[a-z]?|[a-z])\s*$/i;
  var MS_OP = function (c) { return /[\-−–—]/.test(c) ? '-' : /[*×·]/.test(c) ? '*' : /[÷\/]/.test(c) ? '/' : c; };
  var MS_FUNC = /^(?:sqrt|abs)$/i;
  function lineSpan(raw) {
    var s = String(raw == null ? '' : raw), a = 0, b = s.length, m;
    if (!s.trim()) return { start: 0, end: 0 };
    // a word answer with a letter in front ("x = no solution", "x is any number"): the line stays whole, so its message
    // says to write the words alone (Simplify review K04, review L10), never "leave out words"
    var wa = s.toLowerCase().replace(/^\s+|\s+$/g, '').replace(/\.$/, '').replace(/\s+/g, ' '), wb = wa.replace(/^[a-z] ?(?:=|is|es) ?/, '');
    if (wb !== wa && wb && (SPECIAL_NONE.test(wb) || SPECIAL_ALL.test(wb))) return { start: 0, end: s.length };
    m = MS_PAIR.exec(s);
    if (m && MS_OP(m[1]) === MS_OP(m[3]) && m[2].toLowerCase() === m[4].toLowerCase()) return { note: true };
    m = MS_LEAD.exec(s);
    if (m) a = m[0].length;
    // a label of words before a colon: "Combine like terms: 8x - 2", "Paso 2: x = 4"
    m = new RegExp('^\\s*[' + LETTERS + '][' + LETTERS + ' ]{2,40}:\\s*(?=\\S)').exec(s.slice(a));
    if (m && !MS_REFUSE.test(m[0])) a += m[0].length;
    var changed = true;
    while (changed && b > a) {
      changed = false;
      var t = s.slice(a, b), k;
      // check marks, "!" or "?", a smiley at the end
      m = /(?:\s*(?:[!?]+|[:;]-?[)(D]|[✓✔☑]))+\s*$/.exec(t);
      if (m && m.index > 0 && /[0-9a-zA-Z)]/.test(t.charAt(m.index - 1)) && !/!=\s*$/.test(t)) { b = a + m.index; changed = true; continue; }
      // "<-- answer", "← the answer"
      m = /\s*(?:<-{2,}|←|⟵)[^=<>≤≥≠]*$/.exec(t);
      if (m && m.index > 0 && !MS_REFUSE.test(m[0])) { b = a + m.index; changed = true; continue; }
      // a note in parentheses at the end: "(subtract 3)", "(answer)"
      m = /\s+\(([^()]*)\)\s*$/.exec(t);
      if (m && m.index > 0 && new RegExp('[' + LETTERS + ']{3,}').test(m[1]) && !MS_REFUSE.test(m[1]) &&
          !(m[1].match(new RegExp('[' + LETTERS + ']{3,}', 'g')) || []).every(function (w) { return MS_FUNC.test(w); })) {
        b = a + m.index; changed = true; continue;
      }
      // a tail of words: the leftmost place where one can start
      var re = new RegExp('\\s+([' + LETTERS + '][' + LETTERS + '\'’]*)', 'g');
      while ((m = re.exec(t))) {
        var head = t.slice(0, m.index), tail = t.slice(m.index), w = m[1].toLowerCase();
        // the math must end right before the words: a number, ")", a power, or one letter (x = 4 hours, 3x + 1 combined)
        var comp = /[=<>≤≥≠]/.test(head);
        // or, after a comparison, a short product of letters before a longer word (3V = Bh  simplify)
        if (!head.trim() || !(/(?:[0-9)%²³¹⁰⁴-⁹]|(?:^|[^a-zA-Z])[a-zA-Z])$/.test(head) ||
            (comp && (w.length >= 4 || MS_SHORT[w]) && /(?:[=<>≤≥≠+\-−*\/·×÷(]\s*|[0-9])[a-zA-Z]{2,3}$/.test(head)))) continue;
        if (/[=<>≤≥≠+*\/^()√×÷·]/.test(tail) || MS_REFUSE.test(tail) || MS_KEEP.test(w)) continue;
        if (w.length < 3 && !(comp && MS_SHORT[w])) continue;
        // with no comparison (an expression, a number): a note word, or a short tail of words with no number (units)
        if (!comp && (!/[0-9]/.test(head) || w.length < 3 ||
            (!MS_NOTE.test(w) && (/\d/.test(tail) || tail.trim().split(/\s+/).length > 3)))) continue;
        b = a + m.index; changed = true; break;
      }
    }
    var rest = s.slice(a, b);
    // "2x = 8 → x = 4": two steps on one line joined by an arrow; the line is read as its last step, which is checked
    // against the line before (a slip in the first step carries into it). Only when every piece is a statement, so
    // "x -> 4" and "=>" for "≥" stay as they are.
    var arrow = /\s*(?:→|⇒|⟹|-{1,2}>|={1,2}>)\s*/g, cuts = [], am;
    while ((am = arrow.exec(rest))) cuts.push({ i: am.index, j: am.index + am[0].length });
    if (cuts.length) {
      var pieces = [], from = 0;
      cuts.forEach(function (c) { pieces.push(rest.slice(from, c.i)); from = c.j; });
      pieces.push(rest.slice(from));
      if (pieces.every(function (q) { return /[=<>≤≥≠]/.test(q.replace(/[=<>]+$|^[=<>]+/g, '')) && /[0-9a-zA-Z]/.test(q); })) {
        a += cuts[cuts.length - 1].j; rest = s.slice(a, b);
      }
    }
    if (!rest.trim()) return { note: true };
    // what is left is words with no comparison and a note word in it: a line about the step, not math
    if (!/[=<>≤≥≠]/.test(rest) && MS_NOTE.test(rest) && !MS_REFUSE.test(rest) &&
        new RegExp('[' + LETTERS + ']{3,}').test(rest)) return { note: true };
    return { start: a, end: b };
  }
  function cleanLine(raw) {
    var sp = lineSpan(raw);
    return sp.note ? '' : String(raw == null ? '' : raw).slice(sp.start, sp.end);
  }
  // the kinds whose lines are math: their lines are read through lineSpan
  function cleanable(P) {
    if (!P || !P.ok) return false;
    return P.kind === 'statement' || P.kind === 'expr' || P.kind === 'system' || P.kind === 'literal';
  }

  // "x" typed for times between two numbers ("2 x 9 = 18", the phone's first keys have x and no ×) on a problem with
  // no letter at all (a number-only Simplify problem or its story, ideas step 1 review): read as ×, one character for
  // one, so a marked part still maps back. An Evaluate problem keeps its letter.
  var TIMES_X = /(\d)(\s*)[xX](\s*)(?=\d)/g;
  function letterFree(P) {
    if (!P || !P.ok || P.kind !== 'expr' || !P.numeric) return false;
    return !/[a-z]/.test(normalize(P.raw || '').replace(/\b(?:sqrt|abs)\b/g, ''));
  }
  function timesX(P, text) { return letterFree(P) && text != null ? String(text).replace(TIMES_X, '$1$2×$3') : text; }

  // A comma between digits read both ways (ideas step 1 review). normalize() reads "x = 2,5" as the decimal 2.5; when a
  // line read that way needs another look and the other reading checks out, that reading stands: the comma of a list
  // ("x=4,5": the answers 4 and 5 of a quadratic, as before the decimal comma) or, three digits after the comma, a
  // decimal in place of a thousands comma ("x = 2,625" on 4x = 10,5). The lines are tried in order, the decimal reading
  // kept when neither or both check out; a line with a comma read as a decimal says how it was read (readAs, the
  // teacher view's "read as x = 2.5").
  function copyRead(m) { var o = {}; for (var k in m || {}) if (Object.prototype.hasOwnProperty.call(m, k)) o[k] = m[k]; return o; }
  function commaRead(P, texts, opts) {
    var seen = texts.map(function (t) { return commaTokens(t); });
    var res = checkWith(P, texts, opts);
    if (!res || !res.lines || !seen.some(function (x) { return x.length; })) return res;
    var saved = COMMA_READ, use = copyRead(saved), ALTS = [['decimal', 'list'], ['thousands', 'decimal']];
    try {
      for (var i = 0; i < texts.length; i++) {
        var ln = res.lines[i];
        if (!ln || (ln.status !== 'wrong' && ln.status !== 'unreadable')) continue;
        for (var a = 0; a < ALTS.length; a++) {
          var toks = seen[i].filter(function (x) { return x.kind === ALTS[a][0]; });
          if (!toks.length) continue;
          var trial = copyRead(use), r2 = null;
          for (var k = 0; k < toks.length; k++) trial[toks[k].tok] = ALTS[a][1];
          COMMA_READ = trial;
          try { r2 = checkWith(P, texts, opts); } catch (e) { r2 = null; }
          COMMA_READ = use;
          var l2 = r2 && r2.lines ? r2.lines[i] : null;
          if (l2 && (l2.status === 'ok' || l2.status === 'side')) { res = r2; use = trial; COMMA_READ = use; break; }
        }
      }
      res.lines.forEach(function (r, j) {
        if (r.readAs || !r.normalized || j >= texts.length || r.status === 'empty' || r.status === 'unchecked') return;
        if (commaTokens(texts[j]).some(function (x) { return x.kind === 'decimal' && r.normalized.indexOf(x.tok.replace(',', '.')) >= 0; })) r.readAs = r.normalized;
      });
    } finally { COMMA_READ = saved; }
    return res;
  }

  // A sentence answer after the work, on a story (ideas step 1 review): a last line of words with one number, the value
  // the last line that checked out has ("The mean is 8 goals", "She saves for 6 weeks"), is a note about the step, so
  // the solve before it stands, on a story with one unknown. Never words that turn the answer down, compare or say "="
  // ("not", "at least", "or", "equals": "a equals 4" on a system is a line of math).
  var SENTENCE_NO = /\b(?:than|least|most|or|o|al menos|como mucho|como m[aá]ximo|mayor|menor|equals?|igual)\b/i;
  function lineValue(r, P) {
    if (!r || !r.normalized) return null;
    var L = parseLine(r.normalized, P.kind === 'statement' ? P.variable : null);
    if (L.error) return null;
    if (L.kind === 'expr') return L.vars.length ? null : sideNum(L.node);
    if (L.kind !== 'statement' || L.special || L.parts.length !== 1) return null;
    var sd = L.parts[0].sides;
    if (!L.vars.length) return sideNum(sd[sd.length - 1].node);
    if (L.vars.length !== 1 || !isolated(L, L.vars[0])) return null;
    var D = describeSet(L, L.vars[0]);
    return D && !D.intervals.length && D.points.length === 1 ? D.points[0] : null;
  }
  function sentenceAnswer(P, text, res) {
    var t = String(text == null ? '' : text);
    if (!res || res.lastOkIndex < 0 || (P.kind !== 'expr' && P.kind !== 'statement') || /[=<>≤≥≠]/.test(t) || MS_REFUSE.test(t) || SENTENCE_NO.test(t)) return false;
    if (!new RegExp('[' + LETTERS + ']{2,}').test(t)) return false;
    var nums = t.replace(/(\d),(\d)/g, '$1.$2').match(/-?\d+(?:\.\d+)?(?:\/\d+)?/g) || [];
    if (nums.length !== 1) return false;
    var v = lineValue(res.lines[res.lastOkIndex], P), q = nums[0].split('/'), n = q.length === 2 ? Number(q[0]) / Number(q[1]) : Number(q[0]);
    return v !== null && isFinite(n) && near(v, n, 1e-9);
  }

  // A step note written after a whole line (trial step 2, the review's "2x+6=14 -6 both sides", "2x=8 (-6)", "x=4 /2"):
  // the operation the student did, set apart by a space, after a full equation or inequality. stepTail gives the line
  // without it, or null. check() tries it only on a line that does not work out as written, and keeps it only when the
  // line then checks out, so a real slip is never hidden and a line that was fine is never changed.
  // The sign touches its number ("-6", "/2", "(-6)") with a space before it: "x + 5" written with spaces is math, never
  // a note (cases L107, OS6, V1-K02-9).
  var STEP_TAIL = /^(.*[=<>≤≥≠].*?[0-9a-zA-Z)²³])\s+(?:\(\s*([+\-−*×·÷\/])(\d+(?:[.,]\d+)?[a-zA-Z]?|[a-zA-Z])\s*\)|([+\-−*×·÷\/])(\d+(?:[.,]\d+)?[a-zA-Z]?|[a-zA-Z]))\s*$/;
  function stepTail(text) {
    var m = STEP_TAIL.exec(String(text == null ? '' : text));
    if (!m) return null;
    var head = m[1];
    // the part before the note must be a whole comparison: something on both sides of it
    var cmp = head.split(/[=<>≤≥≠]+/);
    if (cmp.length < 2 || cmp.some(function (x) { return !/[0-9a-zA-Z]/.test(x); })) return null;
    return head;
  }

  function check(problemRaw, lineTexts, opts) {
    var P = analyzeProblem(problemRaw);
    if (!P.ok) return { ok: false, problem: P };
    var raws = lineTexts || [];
    if (!cleanable(P)) return commaRead(P, raws, opts);
    var tidy = raws.map(cleanLine);
    // trial step 2: on a problem that does not ask to round, "≈" (and "~=") is read as "=", so "x ≈ 0.43" is checked
    // (and its rounding named, exact-needed, or set apart after the exact answer) rather than left unreadable
    if (!P.round) tidy = tidy.map(function (t) { return String(t).replace(/~=|≈|≒/g, '='); });
    var res = commaRead(P, tidy.map(function (t) { return timesX(P, t); }), opts);
    // a line that does not work out as written, with a step note after it: read without the note when that checks out
    for (var ti = 0; res && res.ok && res.lines && ti < tidy.length; ti++) {
      var tl = res.lines[ti];
      if (!tl || (tl.status !== 'wrong' && tl.status !== 'unreadable')) continue;
      var cut = stepTail(tidy[ti]);
      if (!cut) break;
      var trial = tidy.slice();
      trial[ti] = cut;
      var r2 = commaRead(P, trial.map(function (t) { return timesX(P, t); }), opts);
      var l2 = r2 && r2.ok && r2.lines ? r2.lines[ti] : null;
      if (!l2 || (l2.status !== 'ok' && l2.status !== 'side')) break;
      tidy = trial; res = r2;
    }
    var su = res && res.ok ? res.firstUnreadable : -1;
    if (opts && opts.word && su >= 0 && res.firstWrong < 0 && sentenceAnswer(P, tidy[su], res) &&
      tidy.slice(su + 1).every(function (t) { return !normalize(t); })) {
      tidy[su] = '';
      res = commaRead(P, tidy.map(function (t) { return timesX(P, t); }), opts);
    }
    if (res && res.lines) {
      res.lines.forEach(function (r) {
        if (r.index == null || r.index >= raws.length) return;
        if (tidy[r.index] !== raws[r.index]) {
          if (!tidy[r.index] && String(raws[r.index]).trim()) r.note = 'words';
          else r.tidy = tidy[r.index];
        }
        r.raw = raws[r.index];
      });
    }
    return res;
  }

  function checkWith(P, lineTexts, opts) {
    var word = !!(opts && opts.word);
    // graphs, an exponential function's formula and data lines: a line written with its sides swapped ("7(6)^x = y",
    // "13 = median", "6 = f(3)") that is unreadable as written is read the other way round (Simplify review K14, part 3)
    if (P.kind === 'graph' || P.kind === 'expwrite' || P.kind === 'data') return swapRetry(P, lineTexts || [], opts);
    if (P.kind === 'graph') return checkGraph(P, lineTexts || []);   // graphs (extension 6, Part 4)
    if (P.kind === 'literal') return checkLiteral(P, lineTexts || [], opts);
    if (P.kind === 'words') return checkWords(P, lineTexts || [], opts);
    if (P.kind === 'classify') return checkClassify(P, lineTexts || [], opts);
    if (P.kind === 'data') return checkData(P, lineTexts || [], opts);   // data lists (extension 13): reads its rounding itself
    if (P.kind === 'interpret') return checkInterpret(P, lineTexts || []);
    if (P.round) return checkRounded(P, lineTexts || [], opts);
    if (P.kind === 'vertex-form') return swapNudge(P, lineTexts || [], checkVertex(P, lineTexts || [], opts), function (ls) { return checkVertex(P, ls, opts); });
    if (P.kind === 'vertex-form' || P.kind === 'vertex-point') return checkVertex(P, lineTexts || [], opts);
    if (P.kind === 'expwrite') return checkExpWrite(P, lineTexts || [], opts);
    if (P.kind === 'func') return swapNudge(P, lineTexts || [], checkFunc(P, lineTexts || [], opts), function (ls) { return checkFunc(P, ls, opts); });
    if (P.kind === 'system') return checkSystem(P, lineTexts || [], opts);
    lineTexts = lineTexts || [];
    var lines = [], firstWrong = -1, firstUnreadable = -1, stopped = false;
    var lastOk = null, lastOkIndex = -1, lastFull = P.kind === 'statement' ? P.stmt : null, modelIndex = -1, lastZeroCheck = false;
    var nonEmpty = [];
    lineTexts.forEach(function (t, i) { if (normalize(t)) nonEmpty.push(i); });
    var lastIdx = nonEmpty.length ? nonEmpty[nonEmpty.length - 1] : -1;
    // a, b and c lines (givensLine): the values named on the coefficient lines just before
    var canGiven = givensEligible(P, word), group = null, givens = word ? storyGivens(P) : null;
    // one factor, or one part, at a time: the pieces of lastFull, how they join and the latest line on each (branchPieces)
    var zp = null, zpLine = false;
    // the results of the story's side lines so far (storySide): a later side line may use them; the last one's index
    var storyKnown = [], lastSide = -1;
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (stopped) continue;
      // "prime" ("can't be factored") is read only on Factor problems.
      // "all real numbers except 2" is read only in one-variable statement work (not next to an expression)
      // number-only work after a label ("m = 12/3", "f(3) = 11") on a number-only problem: the work is read
      var named = P.uses ? seqName(lineTexts[i]) : lineTexts[i];
      var labelWork = P.kind === 'expr' && P.numeric ? numberLabel(named, P.evaluate ? P.evaluate.variable : null) : null;
      var lineText = labelWork || named;
      if (labelWork) r.labelText = labelWork;
      // a comma chain of steps that each keep the problem's whole solution set ("x + 4 = 9, x = 5"): judged as its last
      // piece (Simplify review K14, part 2); any other comma list keeps today's "or" reading (x = 3, x = −3 on x² = 9)
      if (P.kind === 'statement') { var cc = null; try { cc = commaChainLast(P, lineText); } catch (ecc) { cc = null; } if (cc) { lineText = cc; r.chainOf = lineTexts[i]; } }
      var L = (P.kind === 'expr' && P.verb === 'factor' && primeClaim(lineText)) ||
        parseLine(lineText, P.kind === 'statement' ? P.variable : null);
      if (L.kind === 'empty') { r.status = 'empty'; continue; }
      // a bare "±6" on the last line of a solve is its answer, x = ±6, as a bare number is (judgeStatementLine)
      if (L.error === 'pm' && P.kind === 'statement' && i === lastIdx) L = pmAnswer(P, lineTexts[i]) || L;
      if (P.kind === 'expr' && hasNeq(L) && L.normalized.indexOf('!=') >= 0) L = err('neq');   // x ≠ 2 next to an expression
      if (!L.error) { var bad = varProblem(L, P.variable); if (bad) L = bad; }
      if (L.error === 'many-vars' && labelExprLine(lineTexts[i], P)) L = err('label-expr');
      L = numericLineError(P, L, word, lineTexts[i]);
      // A line that can't be read otherwise may name a, b and c for the quadratic formula: a side line when
      // they are right, a wrong line (reason 'coefficients') when they aren't.
      var jg = null;
      if (L.error && canGiven) {
        try { jg = givensLine(P, normalize(lineTexts[i]), group, lastFull); } catch (eg) { jg = null; }
      }
      if (!jg && givens) { try { jg = storyGivensLine(P, givens, normalize(lineTexts[i])); } catch (esg) { jg = null; } }
      group = jg && jg.status === 'side' ? jg.named : null;
      if (jg) {
        r.normalized = normalize(lineTexts[i]);
        r.status = jg.status;
        if (jg.status === 'side') { r.note = 'side calculation'; lastZeroCheck = false; if (givens) lastSide = i; continue; }
        r.reason = 'coefficients';
        r.prevIndex = lastOkIndex;
        r.diag = { tags: jg.tags, facts: { correctSolution: P.exact ? P.exact.text : P.set ? P.set.text : P.answerText } };
        firstWrong = i; stopped = true; continue;
      }
      if (L.error) {
        r.status = 'unreadable'; r.reason = L.error;
        var ref = null;
        try { ref = refineUnreadable(lineTexts[i], L, P); } catch (eru) { ref = null; }
        if (ref) withMsg(r, ref.key, ref.params); else unreadableMsg(r, L, P);
        firstUnreadable = i; stopped = true; continue;
      }
      r.normalized = L.normalized;
      var j = L.kind === 'prime' ? judgePrimeLine(P, L, lastOk) :
        P.kind === 'expr' ? judgeExprLine(P, L, i === lastIdx) : judgeStatementLine(P, L, lastFull, i === lastIdx);
      // side work on a story with a number answer (storySide): a true line that works out a part of the target is a
      // side line; one with its result off, where it would be the student's equation, is a slip with the arithmetic
      if (word && j.status === 'wrong' && P.kind === 'expr' && P.numeric && (L.kind === 'statement' || (L.kind === 'expr' && !lastOk))) {
        var sw = storySide(P, L, [P.expr, lastOk && lastOk.kind === 'expr' ? lastOk : null].concat(P.uses || []), storyKnown, !labelWork ? null : FN_VALUE_LABEL.test(named) ? 'value' : P.uses && SEQ_LABEL.test(named) ? 'seq' : null);
        if (sw === 'side') {
          j = { status: 'side', note: 'side calculation' };
          storyKnown.push(sideNum(L.kind === 'expr' ? L.node : L.parts[0].sides[0].node));
          lastSide = i;
        } else if (sw === 'false' && modelIndex < 0) j = { status: 'wrong', reason: 'false-arithmetic', as: L, notModel: true };
      }
      // a true side line with a letter (3x − 5x = −2x): a side calculation, not a slip (Simplify review K14, part 1)
      if (j.status === 'wrong' && (j.reason === 'changes-solutions' || j.reason === 'not-equivalent') && !P.evaluate && !(word && modelIndex < 0)) {
        var sl = false;
        try { sl = letterSideLine(P, L, sideSources(P, lastOk, lastFull)); } catch (esl) { sl = false; }
        if (sl) j = { status: 'side', note: 'side calculation' };
        else if (P.kind === 'expr') { try { j.sideAs = falseSideLine(P, L, sideSources(P, lastOk, lastFull)); } catch (efs) { j.sideAs = null; } }
      }
      // a "prime" line, unless it is a product with a note about its sums ("2(x² + 4) is prime")
      if (L.kind === 'prime' && !j.product) r.claim = 'prime';
      r.status = j.status;
      if (j.note) r.note = j.note;
      if (j.reason) r.reason = j.reason;
      if (j.message) { r.message = j.message; r.messageKey = j.messageKey; r.messageParams = j.messageParams; }
      if (j.runOn) withMsg(r, 'why-run-on', { n: i + 1, a: j.runOn.a, b: j.runOn.b });
      if (j.readAs || L.readAs) r.readAs = j.readAs || L.readAs;
      lastZeroCheck = !!j.zeroCheck;
      var as = j.as || L;
      if (word && modelIndex < 0 && !j.notModel && (r.status === 'ok' || r.status === 'wrong')) { modelIndex = i; r.model = true; }
      if (r.status === 'ok' || r.status === 'wrong') {
        if (as.kind === 'statement') r.solution = r.status === 'ok' && P.exact ? P.exact.text : describeSet(as, P.variable).text;
        else if (as.kind === 'expr') { var pc = exprPoly(as); if (pc) r.simplified = polyToString(pc, P.variable); }
      }
      // a line with one piece's solutions is ok: a part of a compound at once, a factor when every other factor is covered later (zpPiece)
      var zq = -1;
      if (r.status === 'wrong' && !r.model && j.reason === 'changes-solutions' && P.kind === 'statement' && as.kind === 'statement' && !as.special) {
        if (!zp) { var zps = branchPieces(lastFull); zp = zps ? { pieces: zps, lines: [], join: zps[0].conn } : null; }
        if (zp) zq = zpPiece(P, zp, as, lineTexts, i);
      }
      if (zq >= 0) {
        zp.lines[zq] = as;
        r.status = 'ok'; r.note = zp.join === 'and' ? 'one part at a time' : 'one factor at a time'; delete r.reason;
        r.prevIndex = lastOkIndex; lastOk = as; lastOkIndex = i; zpLine = true;
      } else if (r.status === 'ok') {
        r.prevIndex = lastOkIndex;
        lastOk = as; lastOkIndex = i;
        if (as.kind === 'statement') { lastFull = as; zp = null; zpLine = false; }
      } else if (r.status === 'wrong') {
        r.prevIndex = lastOkIndex;
        r.diag = diagnose(P, lastOk || (P.kind === 'expr' ? P.expr : P.stmt), as, { word: word });
        // a false side line on Simplify: named as the line it stands for, its tags only (its facts name that line's terms)
        if (j.sideAs && !(r.diag.tags || []).length) {
          var sd = null;
          try { sd = diagnose(P, lastOk || P.expr, j.sideAs, { word: word }); } catch (esd) { sd = null; }
          if (sd && sd.tags && sd.tags.length) r.diag = { tags: sd.tags.slice(), facts: {} };
        }
        // x = 0.33 for an exact answer of 1/3 on a problem that doesn't ask to round: the verdict stays (answers are
        // exact unless the problem says to round), and the slip is named (exact-needed) ahead of a chance match
        var xn = false;
        try { xn = exactNeeded(P, as, lineTexts[i], opts); } catch (exn) { xn = false; }
        // trial step 2: the exact answer is already on the line that checked out last ("x = (−3 ± √29)/2"), and this line
        // is that answer rounded ("x = 1.19 or x = −4.19", "x ≈ 0.43"): a side line, "a rounded value", and the exact
        // answer before it stays the answer, so the work is finished; nothing is flagged
        if (xn && roundedRight(P, as, lineTexts[i]) && lastOk && lastOk.kind === 'statement' && !lastOk.special && isolated(lastOk, P.variable) && sameSet(P.stmt, lastOk, P.holes)) {
          r.status = 'side'; r.note = 'rounded value'; delete r.reason; delete r.diag; r.prevIndex = lastOkIndex;
          continue;
        }
        if (xn) r.diag.tags = ['exact-needed'].concat(r.diag.tags.filter(function (t) { return t !== 'exact-needed'; }));
        if (r.reason === 'run-on') r.diag.tags = [];   // the steps are right; only the = signs run on, so no solving slip is named
        // A wrong line with the problem's own solutions (6 = 4 when the answer is "no solution"): its
        // solutions would give the answer away in a fact that isn't secret, so leave them out.
        if (P.kind === 'statement' && r.diag.facts.lineSolution && as.kind === 'statement' && sameSet(P.stmt, as, P.holes)) delete r.diag.facts.lineSolution;
        if (r.model) {
          // the student's equation doesn't match the story: name the setup slip instead of a solving slip
          r.reason = 'model-mismatch';
          var wt = [];
          try { wt = wordRules(P, as); } catch (e) { wt = []; }
          r.diag.tags = wt.concat(r.diag.tags.filter(function (t) { return wt.indexOf(t) < 0; }));
        }
        firstWrong = i; stopped = true;
      } else if (r.status === 'unreadable') {
        firstUnreadable = i; stopped = true;
      }
    }
    // When the last line checks an excluded value and finds a 0 at the bottom, the student is still deciding,
    // so the answer before it isn't judged yet (keep going).
    if (firstWrong < 0 && firstUnreadable < 0 && !lastZeroCheck) {
      var ex = -1;
      try { ex = checkExcluded(P, lines, lastOk, lastOkIndex); } catch (e) { ex = -1; }
      if (ex >= 0) { firstWrong = ex; lastOkIndex = lines[ex].prevIndex; }
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    // side work alone on a story (storySide): correct so far, and no line answers the question yet
    else if (lastOkIndex < 0 && lastSide >= 0) { state = 'incomplete'; msg = withMsg({}, 'fin-side-work'); }
    else if (lastOkIndex < 0) state = nonEmpty.length ? 'no-steps' : 'empty';
    else if (lastZeroCheck) { state = 'incomplete'; msg = withMsg({}, 'fin-keep-going'); }
    // opts.modelGiven: the story prints its own equation (a data flag on the problem, Simplify review K02 part 6), so the
    // student need not write it first
    else if (word && modelIndex >= 0 && !(opts && opts.modelGiven) && answerOnly(P, lines[modelIndex], lines[modelIndex].labelText || lineTexts[modelIndex])) {
      state = 'need-equation';
      msg = withMsg({}, 'need-equation', { v: P.variable });
    } else if (zpLine && zp) {
      // one factor or one part at a time: every piece reached and each one solved; else the first still open says what is left
      var zf = null;
      for (var zk = 0; zk < zp.pieces.length && !zf; zk++) {
        if (!zp.lines[zk]) zf = withMsg({ done: false }, 'fin-keep-going');
        else { var zfin = finished(P, zp.lines[zk]); if (!zfin.done) zf = zfin; }
      }
      state = zf ? 'incomplete' : 'complete';
      if (zf && zf.message) msg = zf;
    } else {
      var fin = finished(P, lastOk);
      state = fin.done ? 'complete' : 'incomplete';
      if (fin.message) msg = fin;
    }
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable,
      lastOkIndex: lastOkIndex, state: state, message: msg ? msg.message : null,
      messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: modelIndex
    };
  }

  // A wrong line of decimals that are the exact solutions rounded or cut off (each within one unit of the last place
  // written) when every exact solution it misses is not a terminating decimal (1/3, √2): the problem wanted the exact
  // value. Not on a problem that asks to round (checkRounded calls check() on the problem without its phrase).
  // the line's values are the exact answer rounded the usual way to the places written (within half a place: 0.43 for
  // 3/7, never 0.42); exactNeeded() also takes a value cut short, which is named as a rounding slip
  function roundedRight(P, W, raw) {
    var decs = (normalize(raw) || '').match(/\d*\.(\d+)/g);
    if (!decs || !P.set) return false;
    var place = Math.pow(10, -Math.min.apply(null, decs.map(function (d) { return d.split('.')[1].length; })));
    var S = describeSet(W, P.variable);
    if (S.intervals.length || S.points.length !== P.set.points.length) return false;
    var E = P.set.points.slice().sort(function (a, b) { return a - b; }), Wv = S.points.slice().sort(function (a, b) { return a - b; });
    return E.every(function (e, k) { return Math.abs(Wv[k] - e) <= place / 2 * (1 + 1e-9) + 1e-12; });
  }
  function exactNeeded(P, W, raw, opts) {
    if ((opts && opts.rounded) || P.kind !== 'statement' || !P.set || W.kind !== 'statement' || W.special) return false;
    if (P.set.intervals.length || !P.set.points.length) return false;
    var decs = (normalize(raw) || '').match(/\d*\.(\d+)/g);
    if (!decs) return false;
    var digits = Math.min.apply(null, decs.map(function (d) { return d.split('.')[1].length; }));
    var place = Math.pow(10, -digits), S = describeSet(W, P.variable);
    if (S.intervals.length || S.points.length !== P.set.points.length) return false;
    var E = P.set.points.slice().sort(function (a, b) { return a - b; }), Wv = S.points.slice().sort(function (a, b) { return a - b; });
    var off = false;
    for (var k = 0; k < E.length; k++) {
      var d = Math.abs(Wv[k] - E[k]);
      if (d <= 1e-9 * Math.max(1, Math.abs(E[k]))) continue;
      var big = E[k] * 1e8;
      if (Math.abs(big - Math.round(big)) <= 1e-4 || d > place * (1 + 1e-9)) return false;
      off = true;
    }
    return off;
  }

  // The final answer may not include an excluded value: "all real numbers" or "x = 2" when x = 2 makes a
  // denominator 0. Steps are compared on the problem's domain, so only the last correct line, when it is an
  // answer (a special line or x by itself), is checked. It becomes wrong with the reason 'excluded-value'
  // and the existing extra-solution tag, and the lines after it (side lines) are left unchecked.
  // Returns the index of that line, or -1.
  function checkExcluded(P, lines, lastOk, lastOkIndex) {
    if (!lastOk || P.kind !== 'statement' || !(P.holes || []).length || lastOk.kind !== 'statement') return -1;
    if (!(lastOk.special || (lastOk.vars.length && isolated(lastOk, P.variable)))) return -1;
    var allowed = P.holes.filter(function (h) { return stmtTruth(lastOk, h); });
    if (!allowed.length) return -1;
    var facts = { correctSolution: P.exact ? P.exact.text : P.set.text, lineSolution: describeSet(lastOk, P.variable).text, excludedValues: allowed.map(fmtNum) };
    var wl = lines[lastOkIndex];
    wl.status = 'wrong'; wl.reason = 'excluded-value'; wl.solution = facts.lineSolution;
    wl.diag = { tags: ['extra-solution'], facts: facts };
    for (var k = lastOkIndex + 1; k < lines.length; k++) if (lines[k].status !== 'empty') { lines[k].status = 'unchecked'; delete lines[k].note; }
    return lastOkIndex;
  }

  // A bare "±6", "±5.92" or "(−3 ± √17)/2" on the last line of a solve (parseLine: 'pm', since neither half is a
  // statement) is its answer, x = ±6, as a bare number is (judgeStatementLine): only a line with no letter, read as
  // the problem's letter = the line. null when it isn't that.
  function pmAnswer(P, raw) {
    var half = parseLine(String(raw).replace(/±/g, '+'), P.variable);
    if (half.error || half.kind !== 'expr' || half.vars.length) return null;
    var L = parseLine(P.variable + ' = ' + raw, P.variable);
    if (L.error || L.kind !== 'statement' || L.special) return null;
    L.readAs = P.variable + ' = ' + normalize(raw);
    return L;
  }

  // The first counted line of a word problem is only the answer (w = 8, or just 8), not an equation.
  function answerOnly(P, line, raw) {
    if (line.readAs) return true;
    var L = parseLine(raw, P.variable);
    if (L.error || L.kind !== 'statement') return false;
    return !!L.special || (L.vars.length === 1 && isolated(L, P.variable));
  }

  // ------------------------------------------------------- word problems
  // Setup slips in the student's equation for a story, found by rebuilding the hidden equation with
  // one slip and comparing solution sets: start and rate swapped, the change added instead of
  // multiplied (or the reverse), the rate used instead of the growth factor, the wrong operation,
  // and "at least" / "at most" mixed up.

  function expTerm(node, v) {
    var n = strip(node), a = 1, pw = n;
    if (n.isOperatorNode && n.fn === 'multiply' && n.args.length === 2) {
      var c0 = constValue(n.args[0]), c1 = constValue(n.args[1]);
      if (c0 != null) { a = c0; pw = strip(n.args[1]); } else if (c1 != null) { a = c1; pw = strip(n.args[0]); } else return null;
    }
    if (!(pw.isOperatorNode && pw.fn === 'pow')) return null;
    var base = constValue(pw.args[0]), ex = strip(pw.args[1]);
    if (base == null || base <= 0 || !(ex.isSymbolNode && ex.name === v)) return null;
    return { a: a, b: base };
  }

  function wordRules(P, W) {
    var tags = [];
    if (P.kind !== 'statement' || !W || W.kind !== 'statement' || W.special || P.stmt.parts.length !== 1 || P.stmt.parts[0].ops.length !== 1) return tags;
    var ch = P.stmt.parts[0], v = P.variable, op = ch.ops[0];
    var sideTexts = ch.sides.map(function (e) { return '(' + e.node.toString() + ')'; });
    var add = function (tag, text) {
      if (tags.indexOf(tag) >= 0) return;
      var S = parseLine(text);
      if (!S.error && S.kind === 'statement' && sameSet(S, W)) tags.push(tag);
    };
    var build = function (k, txt) { var sd = sideTexts.slice(); sd[k] = '(' + txt + ')'; return sd[0] + ' ' + op + ' ' + sd[1]; };
    var n = function (x) { return '(' + fmtNum(x) + ')'; };
    ch.sides.forEach(function (side, k) {
      var pc = exprPoly(side);
      if (pc && pc.length === 2 && !near(pc[0], 0) && !near(pc[1], 0)) {   // start + rate·v
        add('rate-start-swap', build(k, n(pc[1]) + ' + ' + n(pc[0]) + '*' + v));
        add('setup-wrong-operation', build(k, n(pc[0]) + ' - ' + n(pc[1]) + '*' + v));
        add('setup-wrong-operation', build(k, '-' + n(pc[0]) + ' + ' + n(pc[1]) + '*' + v));
        if (pc[1] > 0) add('add-vs-multiply', build(k, n(pc[0]) + '*' + n(pc[1]) + '^' + v));
      }
      var ex = expTerm(side.node, v);                                      // start·factor^v
      if (ex) {
        add('add-vs-multiply', build(k, n(ex.a) + ' + ' + n(ex.b) + '*' + v));
        if (ex.b > 1) add('growth-factor-rate', build(k, n(ex.a) + '*' + n(ex.b - 1) + '^' + v));
        if (ex.b < 1) add('growth-factor-rate', build(k, n(ex.a) + '*' + n(1 - ex.b) + '^' + v));
        add('rate-start-swap', build(k, n(ex.b) + '*' + n(ex.a) + '^' + v));
      }
    });
    if (op !== '=') {
      var flip = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }, strict = { '<': '<=', '<=': '<', '>': '>=', '>=': '>' };
      add('inequality-words', sideTexts[0] + ' ' + flip[op] + ' ' + sideTexts[1]);
      add('inequality-words', sideTexts[0] + ' ' + strict[op] + ' ' + sideTexts[1]);
    }
    return tags;
  }

  // ------------------------------------------------------- systems of two linear equations
  // A line is correct when it follows from the two equations: as a row (a, b, c) for a*x + b*y = c,
  // it must be a combination of the two original rows. This works the same way whether the system
  // has one solution, no solution, or infinitely many.

  function evalAt2(ex, names, vals) {
    var scope = {};
    for (var i = 0; i < ex.vars.length; i++) {
      var k = names.indexOf(ex.vars[i]);
      if (k < 0) return NaN;
      scope[ex.vars[i]] = vals[k];
    }
    var r;
    try { r = ex.compiled.evaluate(scope); } catch (e) { return NaN; }
    if (typeof r === 'number') return r;
    if (r && typeof r.re === 'number') return Math.abs(r.im) < 1e-12 ? r.re : NaN;
    return NaN;
  }

  function cleanNum(x) { var r = Math.round(x); return Math.abs(x - r) <= 1e-9 * Math.max(1, Math.abs(x)) ? (r === 0 ? 0 : r) : x; }

  // A = B as [a, b, c] meaning a*v1 + b*v2 = c, or null if it isn't linear in the two letters.
  function linearRow(A, B, names) {
    var f = function (p, q) { return evalAt2(A, names, [p, q]) - evalAt2(B, names, [p, q]); };
    var c0 = f(0, 0), a = f(1, 0) - c0, b = f(0, 1) - c0;
    if (!isFinite(c0) || !isFinite(a) || !isFinite(b)) return null;
    var probes = [[2.5, -1.25], [-3.75, 4.5], [7.1, 2.3], [-0.6, -8.4], [11.3, -6.7]];
    for (var i = 0; i < probes.length; i++) {
      var p = probes[i][0], q = probes[i][1], y = f(p, q), lin = a * p + b * q + c0;
      if (!isFinite(y) || Math.abs(y - lin) > 1e-9 * Math.max(1, Math.abs(y), Math.abs(lin))) return null;
    }
    return [cleanNum(a), cleanNum(b), cleanNum(-c0)];
  }

  function rank(rows) {
    var M = rows.map(function (r) { return r.slice(); }), rk = 0, cols = M.length ? M[0].length : 0, scale = 0;
    M.forEach(function (r) { r.forEach(function (x) { scale = Math.max(scale, Math.abs(x)); }); });
    var tol = 1e-9 * Math.max(1, scale);
    for (var c = 0; c < cols && rk < M.length; c++) {
      var p = rk;
      for (var r = rk + 1; r < M.length; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) <= tol) continue;
      var t = M[rk]; M[rk] = M[p]; M[p] = t;
      for (var r2 = 0; r2 < M.length; r2++) {
        if (r2 === rk) continue;
        var f = M[r2][c] / M[rk][c];
        for (var k = c; k < cols; k++) M[r2][k] -= f * M[rk][k];
      }
      rk++;
    }
    return rk;
  }

  function isZeroRow(row) { return near(row[0], 0, 1e-12) && near(row[1], 0, 1e-12); }

  function rowText(row, names) {
    var parts = [];
    [0, 1].forEach(function (k) {
      var a = row[k];
      if (near(a, 0, 1e-12)) return;
      var abs = fmtNum(Math.abs(a)), term = (abs === '1' ? '' : abs) + names[k];
      parts.push(parts.length ? (a < 0 ? ' - ' : ' + ') + term : (a < 0 ? '-' : '') + term);
    });
    return (parts.join('') || '0') + ' = ' + fmtNum(row[2]);
  }

  function analyzeSystem(text0, body, L) {
    var bad = withMsg({ ok: false, error: 'system' }, 'problem-system');
    if (L.special || L.parts.length !== 2) return bad;
    for (var i = 0; i < 2; i++) if (L.parts[i].ops.length !== 1 || L.parts[i].ops[0] !== '=') return bad;
    var names = L.vars.slice().sort();
    var rows = [];
    for (var j = 0; j < 2; j++) {
      var row = linearRow(L.parts[j].sides[0], L.parts[j].sides[1], names);
      if (!row) return withMsg({ ok: false, error: 'system-nonlinear' }, 'problem-system-nonlinear');
      if (isZeroRow(row)) return bad;
      rows.push(row);
    }
    var info, rc = rank(rows.map(function (r) { return [r[0], r[1]]; })), ra = rank(rows);
    if (rc === 2) {
      var d = rows[0][0] * rows[1][1] - rows[0][1] * rows[1][0];
      info = { type: 'one', point: [cleanNum((rows[0][2] * rows[1][1] - rows[0][1] * rows[1][2]) / d), cleanNum((rows[0][0] * rows[1][2] - rows[0][2] * rows[1][0]) / d)] };
    } else info = { type: ra > rc ? 'none' : 'many' };
    var answer = info.type === 'one' ? names[0] + ' = ' + fmtNum(info.point[0]) + ' and ' + names[1] + ' = ' + fmtNum(info.point[1]) :
      (info.type === 'none' ? 'no solution' : 'infinitely many solutions');
    return {
      ok: true, raw: text0, body: body, normalized: L.normalized, kind: 'system', verb: 'solve', topic: 'system',
      variable: names[0], variables: names, stmt: L, rows: rows, sys: info, answerText: answer
    };
  }

  var PAIR_RE = /^\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)$/;
  var SPACED_PAIR_RE = /^([a-z])\s*=\s*(-?(?:\d+(?:\.\d*)?|\.\d+)(?:\/\d+)?)\s+([a-z])\s*=\s*(-?(?:\d+(?:\.\d*)?|\.\d+)(?:\/\d+)?)$/;

  // two numbers alone with a comma between them, "2,5" or "-1, 4" (ideas step 1 review): on a system of two letters
  // they are the point (2, 5), never the decimal 2.5 (one number alone is no answer to a system)
  var BARE_PAIR = /^\s*([-+]?\s*\d+(?:\.\d+)?)\s*,\s*([-+]?\s*\d+(?:\.\d+)?)\s*\.?\s*$/;

  // Read one line of system work into equations (rows), or report why it can't be checked.
  function parseSystemLine(P, raw) {
    var bp = (P.variables || []).length === 2 ? BARE_PAIR.exec(String(raw == null ? '' : raw).replace(DASH_RE, '-')) : null;
    if (bp) raw = '(' + bp[1] + ', ' + bp[2] + ')';
    var names = P.variables, s = normalize(raw);
    if (!s) return { kind: 'empty' };
    // "(x, y) = (2, 5)" (either order of the two letters): each value goes to the letter written above it
    var lm = /^\(\s*([a-z])\s*,\s*([a-z])\s*\)\s*=\s*(\(.*\))$/.exec(s), order = names;
    if (lm && PAIR_RE.test(lm[3]) && lm[1] !== lm[2] && names.length === 2 && names.indexOf(lm[1]) >= 0 && names.indexOf(lm[2]) >= 0) {
      order = [lm[1], lm[2]]; s = lm[3];
    }
    var pm = PAIR_RE.exec(s);
    if (pm) s = order[0] + ' = ' + pm[1] + ', ' + order[1] + ' = ' + pm[2];
    // "x = 2 y = 10": two "letter = number" groups with only a space between them are the pair (a chain
    // x = 2y = 10 is typed with no space before the letter, and two different letters of the system are needed)
    var sp = SPACED_PAIR_RE.exec(s);
    if (sp && sp[1] !== sp[3] && names.length === 2 && names.indexOf(sp[1]) >= 0 && names.indexOf(sp[3]) >= 0) {
      s = sp[1] + ' = ' + sp[2] + ', ' + sp[3] + ' = ' + sp[4];
    }
    // "x = 2 y y = 5": the Spanish "y" between two equations
    var sy = systemSpanishAnd(s);
    if (sy) s = sy;
    var L = parseNormalized(s);
    if (L.error) return L;
    // ≠ is read only on a line of numbers (3 ≠ −1), as a side calculation or false arithmetic
    if (hasNeq(L)) return L.vars.length || !onlyNeq(L) ? err('neq') : { kind: 'neq', L: L, normalized: s, truth: stmtTruth(L, 0) };
    L.normalized = s;
    if (L.special) return { kind: 'special', type: L.constTruth ? 'many' : 'none', L: L };
    for (var i = 0; i < L.vars.length; i++) if (names.indexOf(L.vars[i]) < 0) return err('variable', { expected: names.join(' and ') });
    if (L.kind === 'expr') return L.vars.length ? err('one-side') : { kind: 'side', L: L };
    var eqs = [];
    for (var c = 0; c < L.parts.length; c++) {
      var ch = L.parts[c];
      if (ch.ops.some(function (o) { return o !== '='; })) return err('system-ineq');
      for (var k = 0; k < ch.ops.length; k++) {
        var A = ch.sides[k], B = ch.sides[k + 1], row = linearRow(A, B, names);
        if (!row) return err('system-nonlinear');
        var iso = null, a = strip(A.node), b = strip(B.node);
        if (a.isSymbolNode && B.vars.length === 0 && isSimpleNumber(B.node)) iso = { v: a.name, value: evalAt2(B, names, [0, 0]) };
        else if (b.isSymbolNode && A.vars.length === 0 && isSimpleNumber(A.node)) iso = { v: b.name, value: evalAt2(A, names, [0, 0]) };
        eqs.push({ row: row, iso: iso });
      }
      // a chain y = 2(2) + 1 = 5: a bare letter at one end and a simple number at the other finds that letter
      // (each link is compared on its own above, so a false chain is still a wrong line)
      var cn = ch.sides.length;
      if (cn > 2) {
        var c0 = ch.sides[0], c1 = ch.sides[cn - 1], s0 = strip(c0.node), s1 = strip(c1.node), ci = null;
        if (s0.isSymbolNode && c1.vars.length === 0 && isSimpleNumber(c1.node)) ci = { v: s0.name, value: evalAt2(c1, names, [0, 0]) };
        else if (s1.isSymbolNode && c0.vars.length === 0 && isSimpleNumber(c0.node)) ci = { v: s1.name, value: evalAt2(c0, names, [0, 0]) };
        var first = eqs[eqs.length - ch.ops.length];
        if (ci && !eqs.slice(eqs.length - ch.ops.length).some(function (e) { return e.iso; })) first.iso = ci;
      }
    }
    return { kind: 'eqs', eqs: eqs, L: L, hasVars: L.vars.length > 0 };
  }

  // Signed terms of one side as {coef, v} (v = null for a number), or null if a term isn't a·letter or a number.
  function linearTerms(node, names) {
    var out = [], ok = true;
    signedTerms(node).forEach(function (t) {
      var ex = parseExpr(t.node.toString());
      if (ex.error || ex.vars.length > 1) { ok = false; return; }
      var v = ex.vars[0] || null, coef = t.sign * evalAt2(ex, names, [v === names[0] ? 1 : 0, v === names[1] ? 1 : 0]);
      if (v && !near(evalAt2(ex, names, [v === names[0] ? 2 : 0, v === names[1] ? 2 : 0]) * t.sign, 2 * coef, 1e-9)) ok = false;
      if (!isFinite(coef)) ok = false;
      out.push({ coef: coef, v: v });
    });
    return ok ? out : null;
  }

  // Adding or subtracting the two equations term by term in the order they are written,
  // without lining up like terms (3x + 2y with 4y - 3x gives 7x - y).
  function misalignedRows(P) {
    var names = P.variables, eq = P.stmt.parts, out = [];
    var sides = eq.map(function (ch) { return [linearTerms(ch.sides[0].node, names), linearTerms(ch.sides[1].node, names)]; });
    if (sides.some(function (sd) { return !sd[0] || !sd[1]; })) return out;
    if (sides[0][0].length !== sides[1][0].length || sides[0][1].length !== sides[1][1].length) return out;
    var differs = false;
    [0, 1].forEach(function (side) { sides[0][side].forEach(function (t, i) { if (t.v !== sides[1][side][i].v) differs = true; }); });
    if (!differs) return out;
    [1, -1].forEach(function (sgn) {
      [0, 1].forEach(function (keep) {
        var row = [0, 0, 0];
        [0, 1].forEach(function (side) {
          sides[0][side].forEach(function (t, i) {
            var u = sides[1][side][i], v = keep === 0 ? t.v : u.v, coef = (t.coef + sgn * u.coef) * (side === 0 ? 1 : -1);
            if (v === names[0]) row[0] += coef; else if (v === names[1]) row[1] += coef; else row[2] -= coef;
          });
        });
        out.push(row);
      });
    });
    return out;
  }

  function sameRow(r1, r2) {
    var k = null;
    for (var i = 0; i < 3; i++) {
      if (near(r1[i], 0, 1e-12) !== near(r2[i], 0, 1e-12)) return false;
      if (!near(r1[i], 0, 1e-12)) { var q = r2[i] / r1[i]; if (k === null) k = q; else if (!near(q, k, 1e-9)) return false; }
    }
    return k !== null;
  }

  // ------------------------------------------- systems with no solution: the letters cancel
  // The same rule as for one equation: in a system with no solution every line whose letters cancel
  // ("0 = c") has the same (empty) set of solutions, so the number c has to follow from the work before.

  // One side of a system line as [x coefficient, y coefficient, number], or null if it isn't linear.
  function sideRow(ex, names) {
    var f = function (p, q) { return evalAt2(ex, names, [p, q]); };
    var c = f(0, 0), a = f(1, 0) - c, b = f(0, 1) - c;
    if (!isFinite(c) || !isFinite(a) || !isFinite(b)) return null;
    if (!near(f(2.5, -1.25), a * 2.5 - b * 1.25 + c, 1e-9) || !near(f(-3.75, 4.5), -3.75 * a + 4.5 * b + c, 1e-9)) return null;
    return [cleanNum(a), cleanNum(b), cleanNum(c)];
  }

  // Numbers c a student gets for "0 = c" by combining two known equations whose letter parts are in
  // proportion (each equation also divided by its common factor): p·R − q·T, divided by 1, p, q or a
  // letter coefficient that cancelled.
  // dec: the work is written with decimals, so an equation may also be multiplied by a power of ten.
  function cancelledNumbers(rows, dec) {
    var all = [];
    rows.forEach(function (r) {
      all.push(r);
      var c = clearing(r);
      if (c && (c.den !== 1 || c.g !== 1)) all.push(r.map(function (x) { return x * c.den / c.g; }));
      var p = c && c.den > 1 && dec ? tenPower(r) : 0;
      if (p > 1) all.push(r.map(function (x) { return x * p; }));
    });
    var out = [];
    for (var i = 0; i < all.length; i++) {
      for (var j = i + 1; j < all.length; j++) {
        var R = all[i], T = all[j];
        if (isZeroRow(R) || isZeroRow(T) || !proportional([R[0], R[1]], [T[0], T[1]])) continue;
        var k = near(R[0], 0, 1e-12) ? T[1] / R[1] : T[0] / R[0], q = denomOf(k);
        if (!q) continue;
        var p = Math.round(k * q), c0 = p * R[2] - q * T[2];
        if (near(c0, 0, 1e-9)) continue;
        out.push(Math.abs(c0), Math.abs(c0 / p), Math.abs(c0 / q));
        // and divided by a cancelled letter coefficient in one step (y = 2x + 6 and y = 2x + 5 give 3 = 2.5)
        [0, 1].forEach(function (m) { if (!near(R[m], 0, 1e-12)) out.push(Math.abs(c0 / (p * R[m]))); });
      }
    }
    return out;
  }

  // In a system with no solution, does the line Q whose letters cancel (0 = c) follow from the work before?
  // After a line whose letters cancel too, it must keep that line's gap or scale it as for one equation;
  // otherwise c must come from combining two of the known equations (rows).
  // dec: the work is written with decimals (for cancelledNumbers).
  function sysGapKept(P, prev, Q, rows, dec) {
    var c1 = Q.eqs[0].row[2];
    if (prev && prev.kind === 'eqs' && prev.eqs.length === 1 && isZeroRow(prev.eqs[0].row) && !near(prev.eqs[0].row[2], 0, 1e-9)) {
      var names = P.variables, c0 = prev.eqs[0].row[2], ch0 = prev.L.parts[0], ch1 = Q.L.parts[0];
      var a = [sideRow(ch0.sides[0], names), sideRow(ch0.sides[1], names)];
      var b = [sideRow(ch1.sides[0], names), sideRow(ch1.sides[1], names)];
      if (!a[0] || !a[1] || !b[0] || !b[1]) return near(Math.abs(c1), Math.abs(c0), 1e-9);
      var av = a[0].concat(a[1]), bv = b[0].concat(b[1]);
      var letters = bv.some(function (c, i) { return i % 3 < 2 && !near(c, 0, 1e-12); });
      if (letters && (proportional(av, bv) || proportional(av, b[1].concat(b[0])))) return true;
      if (near(Math.abs(c1), Math.abs(c0), 1e-9)) return true;     // the gap kept
      if (letters) return false;
      // Both sides scaled, as for one equation: the two numbers are exactly the numbers of the line before
      // times a visible factor, or divided by a cancelled letter coefficient (2x + 6 = 2x + 5 can become
      // 3 = 2.5, but not 0 = 0.5).
      var cancelled = [];
      [0, 1].forEach(function (k) { if (!near(av[k], 0, 1e-12) && near(av[k], av[3 + k], 1e-9)) cancelled.push(Math.abs(av[k])); });
      var sc = gapScales({ a0: av[2], an: av[5], coefs: av, cancelled: cancelled }, prev.L.normalized);
      for (var i = 0; i < sc.length; i++) if (scaledSides(bv[2], bv[5], av[2], av[5], sc[i])) return true;
      return false;
    }
    return cancelledNumbers(rows, dec).some(function (c) { return near(Math.abs(c1), c, 1e-9); });
  }

  // In a system with no solution every equation with letters is in the span of the problem's equations
  // as long as its letter part is parallel, so that test can't catch a slip (2x + 2y = 3 from x + y = 3).
  // Such an equation must be a known equation (rows) times a number, or the sum or difference of two
  // known equations times a number.
  function knownCombination(row, rows) {
    for (var i = 0; i < rows.length; i++) {
      if (sameRow(rows[i], row)) return true;
      for (var j = i + 1; j < rows.length; j++) {
        for (var sg = -1; sg <= 1; sg += 2) {
          var sum = [rows[i][0] + sg * rows[j][0], rows[i][1] + sg * rows[j][1], rows[i][2] + sg * rows[j][2]];
          if (!isZeroRow(sum) && sameRow(sum, row)) return true;
        }
      }
    }
    return false;
  }

  // opts.word: the system is the hidden target of a story; the first counted line is the student's own model, and
  // work that is only the answer (the pair, the point, the values alone, "no solution") is not the equations yet.
  function checkSystem(P, lineTexts, opts) {
    var word = !!(opts && opts.word), modelIndex = -1, onlyAnswer = true;
    var names = P.variables, rows = P.rows, baseRank = rank(rows), type = P.sys.type;
    var inSpan = function (row) { return rank(rows.concat([row])) === baseRank; };
    var lines = [], firstWrong = -1, firstUnreadable = -1, stopped = false, lastOkIndex = -1, lastOk = null, lastOkL = null, known = {};
    // the problem's equations and every accepted equation whose letters don't cancel
    var seenRows = rows.slice(), dec = /\d*\.\d/.test(P.normalized || '');
    var cancelled = function (Q) { return type === 'none' && Q.eqs.length === 1 && isZeroRow(Q.eqs[0].row) && !near(Q.eqs[0].row[2], 0, 1e-9); };
    var gapChanged = function (Q) {
      try { return cancelled(Q) && !sysGapKept(P, lastOk, Q, seenRows, dec); } catch (e) { return false; }
    };
    // no solution: an equation with letters must come from the known ones (knownCombination)
    var unknownRow = function (Q) {
      if (type !== 'none') return false;
      try {
        return Q.eqs.some(function (e) { return !isZeroRow(e.row) && !knownCombination(e.row, seenRows); });
      } catch (e2) { return false; }
    };
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (stopped) continue;
      var Q = parseSystemLine(P, lineTexts[i]);
      if (Q.kind === 'empty') { r.status = 'empty'; continue; }
      if (Q.error) {
        r.status = 'unreadable'; r.reason = Q.error; unreadableMsg(r, Q);
        firstUnreadable = i; stopped = true; continue;
      }
      r.normalized = Q.L.normalized || Q.normalized;
      var tags = [];
      if (Q.kind === 'side') { r.status = 'side'; r.note = 'side calculation'; continue; }
      if (Q.kind === 'neq' && Q.truth) { r.status = 'side'; r.note = 'side calculation'; continue; }
      if (/\d*\.\d/.test(r.normalized || '')) dec = true;
      if (Q.kind === 'neq') {
        r.status = 'wrong'; r.reason = 'false-arithmetic';    // 3 ≠ 3
      } else if (Q.kind === 'special') {
        r.status = Q.type === type ? 'ok' : 'wrong';
        r.solution = Q.type === 'none' ? 'no solution' : 'infinitely many solutions';
        if (r.status === 'wrong') { r.reason = 'changes-solutions'; if (type !== 'one') tags.push('special-mixup'); }
      } else if (!Q.hasVars) {
        var allTrue = Q.eqs.every(function (e) { return near(e.row[2], 0, 1e-9); });
        if (allTrue) { r.status = 'side'; r.note = 'side calculation'; continue; }
        r.status = Q.eqs.every(function (e) { return inSpan(e.row); }) ? 'ok' : 'wrong';
        if (r.status === 'wrong') r.reason = 'false-arithmetic';
        else if (gapChanged(Q)) { r.status = 'wrong'; r.reason = 'gap-changed'; }
      } else if (!Q.eqs.every(function (e) { return inSpan(e.row); })) {
        r.status = 'wrong'; r.reason = 'changes-solutions';
        // the answer with its two values swapped: (5, 2) or x = 5, y = 2 for (2, 5)
        try {
          var pt = P.sys.point, got2 = {};
          Q.eqs.forEach(function (e) { if (e.iso) got2[e.iso.v] = e.iso.value; });
          if (type === 'one' && pt && names.length === 2 && Q.eqs.length === 2 && !near(pt[0], pt[1], 1e-9) &&
              names[0] in got2 && names[1] in got2 && near(got2[names[0]], pt[1], 1e-9) && near(got2[names[1]], pt[0], 1e-9)) tags.push('coordinates-swapped');
        } catch (esw) { /* best effort */ }
        if (Q.eqs.length === 1) {
          var W = Q.eqs[0].row;
          if (misalignedRows(P).some(function (m) { return sameRow(m, W); })) tags.push('misaligned-terms');
          // one-letter work after substituting: reuse the one-variable detectors
          if (lastOkL && lastOkL.kind === 'statement' && lastOkL.vars.length === 1 && Q.L.vars.length === 1 && lastOkL.vars[0] === Q.L.vars[0]) {
            try { mistakeRules({ kind: 'statement' }, lastOkL, Q.L).reverse().forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); } catch (e) { /* best effort */ }
          }
        }
      } else if (type !== 'many' && Q.eqs.every(function (e) { return isZeroRow(e.row) && near(e.row[2], 0, 1e-9); })) {
        // true, but it says nothing: the expression went back into the equation it came from
        r.status = 'wrong'; r.reason = 'dead-end'; tags.push('substituted-same-equation');
      } else if (gapChanged(Q) || unknownRow(Q)) {
        r.status = 'wrong'; r.reason = 'gap-changed';
        if (Q.eqs.length === 1 && !isZeroRow(Q.eqs[0].row) && misalignedRows(P).some(function (m) { return sameRow(m, Q.eqs[0].row); })) tags.push('misaligned-terms');
        // one-letter work after substituting: reuse the one-variable detectors
        if (lastOkL && lastOkL.kind === 'statement' && lastOkL.vars.length === 1 && Q.L.vars.length === 1 && lastOkL.vars[0] === Q.L.vars[0]) {
          try { mistakeRules({ kind: 'statement' }, lastOkL, Q.L).reverse().forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); } catch (e) { /* best effort */ }
        }
      } else r.status = 'ok';
      if (Q.kind === 'eqs') r.solution = Q.eqs.map(function (e) { return rowText(e.row, names); }).join(', ');
      if (word && modelIndex < 0) { modelIndex = i; r.model = true; }
      if (r.status === 'ok') {
        if (Q.kind === 'eqs' && Q.hasVars && !Q.eqs.every(function (e) { return e.iso; })) onlyAnswer = false;
        r.prevIndex = lastOkIndex; lastOkIndex = i; lastOk = Q; lastOkL = Q.L;
        if (Q.kind === 'eqs') Q.eqs.forEach(function (e) { if (e.iso) known[e.iso.v] = e.iso.value; if (!isZeroRow(e.row)) seenRows.push(e.row); });
      } else {
        r.prevIndex = lastOkIndex;
        r.diag = { tags: tags, facts: { correctSolution: P.answerText } };
        firstWrong = i; stopped = true;
      }
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = lines.some(function (l) { return l.status !== 'empty'; }) ? 'no-steps' : 'empty';
    else if (word && onlyAnswer) {
      state = 'need-equation';
      msg = withMsg({}, 'need-equations', { a: names[0], b: names[1] });
    } else {
      var done = lastOk.kind === 'special' ||
        (type === 'one' && lastOk.eqs.some(function (e) { return e.iso; }) && names.every(function (v) { return v in known; }));
      state = done ? 'complete' : 'incomplete';
      if (!done) {
        var got = names.filter(function (v) { return v in known; });
        if (type !== 'one' && lastOk.kind === 'eqs' && !lastOk.hasVars) msg = withMsg({}, 'sys-special-what');
        else if (type === 'one' && got.length === 1) msg = withMsg({}, 'sys-found-one', { got: got[0], other: names.filter(function (v) { return v !== got[0]; })[0] });
        else msg = withMsg({}, 'sys-keep-going', { a: names[0], b: names[1] });
      }
    }
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable,
      lastOkIndex: lastOkIndex, state: state, message: msg ? msg.message : null,
      messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: modelIndex
    };
  }

  // ------------------------------------------------------------- guards

  function looseText(t) {
    return normalizeSymbols(String(t || '')).toLowerCase()
      // a division said in words or with ÷ between two numbers ("8 ÷ 2", "8 divided by 2", "8 over 2", "8 dividido
      // entre 2") is read as 8/2, so a hint refused with "/" is refused with these too (Simplify review K06). A lone
      // "entre" (also "between") is never read this way.
      .replace(/(\d)\s*(?:÷|\bdivided\s+by\b|\bover\b|\bdividido\s+entre\b)\s*(?=[-\d])/g, '$1/')
      .replace(/\s*(<=|>=|=|<|>|≈|\/)\s*/g, '$1');
  }
  function normalizeSymbols(t) {
    return t.replace(/[−‒–—﹣－]/g, '-')
      .replace(/[≤⩽]/g, '<=').replace(/[≥⩾]/g, '>=')
      .replace(/[×·⋅]/g, '*').replace(SUP_RUN, superscriptRun)
      .replace(/\+\s*\/\s*-/g, '±').replace(PM_ASCII, pmAscii).replace(/∓/g, '±');
  }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }

  function expressionAnswerForms(P) {
    var forms = [];
    if (!P.poly) return forms;
    var v = P.variable, c = P.poly;
    var desc = polyToString(c, v).replace(/\s+/g, '');
    forms.push(desc, desc.replace(new RegExp('(\\d)' + v, 'g'), '$1*' + v));
    if (c.length === 3 && c[2] !== 0) {
      var roots = polyRealRoots(c);
      if (roots.length === 2) {
        var factor = function (r) {
          var f = fmtNum(r), num = r, den = 1;
          if (f.indexOf('/') >= 0) { num = Number(f.split('/')[0]); den = Number(f.split('/')[1]); }
          var lead = den === 1 ? v : den + v;
          return '(' + lead + (num < 0 ? '+' + fmtNum(-num) : '-' + fmtNum(num)) + ')';
        };
        var f1 = factor(roots[0]), f2 = factor(roots[1]);
        forms.push(f1 + f2, f2 + f1);
      }
    }
    return forms.filter(function (f) { return f.length >= 3; });
  }

  // Does a hint give away the answer? Returns null or what leaked.
  function modelLeak(text, model) {
    var tight = tightMath;
    model = String(model).replace(USES_RE, '');
    var t = tight(text), forms = [tight(model)], L = parseLine(model);
    // a model written with its verb ("Solve x² = x + 20") is held back whole, never side by side: a side as short as
    // "x^2" sits in many a safe hint ("Factor x² + 7x + 12")
    var verb = String(model).replace(VERB_STRIP, '') !== String(model);
    if (!verb && !L.error && L.kind === 'statement' && L.parts.length === 1) {
      L.parts[0].sides.forEach(function (sd) {
        if (!sd.vars.length) return;
        forms.push(tight(sd.text));
        var terms = signedTerms(sd.node);
        if (terms.length === 2) {
          forms.push(tight((terms[1].sign < 0 ? '-' : '') + terms[1].node.toString() + (terms[0].sign < 0 ? '-' : '+') + terms[0].node.toString()));
        }
      });
    }
    for (var i = 0; i < forms.length; i++) if (forms[i].length >= 3 && t.indexOf(forms[i]) >= 0) return { form: forms[i] };
    return null;
  }

  // K03: the one value of an expression problem whose value does not depend on its letter, or null. Read only: P is
  // never written (P.numeric decides verdicts). The same finite value at 2, 3 and 5 counts as one value.
  function constantValue(P) {
    if (!P || !P.expr || !P.expr.vars || !P.expr.vars.length) return null;
    var a = evalAt(P.expr, 2), b = evalAt(P.expr, 3), c = evalAt(P.expr, 5);
    if (!isFinite(a) || !isFinite(b) || !isFinite(c) || !near(a, b, 1e-9) || !near(a, c, 1e-9)) return null;
    return Math.abs(a) < 1e-12 ? 0 : a;
  }
  // Level (a), every caller: the value right after a verb ("comes out to 2", "is 2", "da 2"). Level (b), AI text only:
  // the value anywhere, the problem's own numbers too, except a line number ("line 2") and a digit joined to a letter,
  // a power or a bracket ("4x⁴", "x^2", "(2", "2)").
  var CONST_VERB = '\\b(?:comes? out to|is|equals?|gives?|da|sale|es|vale|queda)\\s+';
  function constantLeak(t, value, anyText) {
    var forms = numberForms(value), texts = answerSpellings(t, true, false), tail = '(?![0-9]|[./][0-9])', i, k;
    for (k = 0; k < forms.length; k++) {
      var e = escRe(forms[k]), verb = new RegExp(CONST_VERB + e + tail);
      for (i = 0; i < texts.length; i++) if (verb.test(texts[i])) return forms[k];
      if (!anyText) continue;
      var alone = new RegExp('(?:^|[^0-9./a-z^(])' + e + '(?![0-9]|[./][0-9]|[a-z(^)²³⁴⁵⁶⁷⁸⁹])');
      for (i = 0; i < texts.length; i++) {
        var u = texts[i].replace(/\b(?:lines?|l[ií]neas?)\s+\d+/g, ' ');
        if (alone.test(u)) return forms[k];
      }
    }
    return null;
  }

  // opts.model: the hidden equation of a word problem, which a hint must not give away either.
  function leakCheck(text, P, opts) {
    if (!text || !P || !P.ok) return null;
    if (P.round) { var rdf = roundLeak(looseText(text), P); if (rdf) return rdf; }   // extension 8: the rounded answer (a function problem's too)
    if (P.kind === 'interpret') return interpretLeak(text, P);   // extension 9 (Part 4)
    if (P.kind === 'func') return funcLeak(text, P, opts);
    if (P.kind === 'graph') return graphLeak(text, P);   // graphs (extension 6, Part 4)
    if (opts && opts.model) { var ml = modelLeak(text, opts.model); if (ml) return ml; }
    var t = looseText(text), v = P.variable;
    if (P.kind === 'literal') return literalLeak(t, P);
    if (P.kind === 'classify') return classifyLeak(t, P);
    if (P.kind === 'data') return dataLeak(t, P);   // extension 13
    if (P.kind === 'system') return systemLeak(t, P, opts);
    if (P.kind === 'words') return wordsLeak(t, P);
    if (P.kind === 'vertex-form' || P.kind === 'vertex-point') return vertexLeak(t, P);
    if (P.kind === 'expwrite') return expWriteLeak(t, P);
    if (P.kind === 'statement') {
      // An answer of "no solution" or "all real numbers" leaks as words, not as a value.
      var st = P.set || {};
      if (st.all || st.none || st.text === 'no solution' || st.text === 'all real numbers') {
        var sm = SPECIAL_LEAK.exec(t);
        return sm ? { form: sm[0] } : null;
      }
      // Every number except a few excluded values: the special-answer words, "except 2", "but 2", "x ≠ 2".
      if (st.allBut) {
        var sm2 = SPECIAL_LEAK.exec(t), sb = sm2 ? sm2[0] : allButLeak(t);
        if (sb) return { form: sb };
      }
      var vals = (P.set && P.set.values) || [];
      // The text as written, and the same text with the answer's other spellings made plain (review fix 6-1).
      var texts = answerSpellings(t, true, true);
      // An AI hint (opts.anyLetter) that never names the problem's letter may state the answer with another one
      // ("x = 2" on a problem in n). Not for the built-in examples, whose own letter and numbers are checked elsewhere.
      var lets = [v];
      if (opts && opts.anyLetter && !new RegExp('\\b' + v + '\\b').test(t)) lets.push(OTHER_LETTER);
      for (var i = 0; i < vals.length; i++) {
        var forms = numberForms(vals[i]);
        for (var k = 0; k < forms.length; k++) {
          for (var li = 0; li < lets.length; li++) {
            var res = statedValue(texts, lets[li], forms[k], true, li > 0);
            if (res) return { value: vals[i], form: forms[k] };
          }
          // an inequality's boundary with its direction in words (review fix 6-2)
          if (st.intervals && st.intervals.length && ineqWordLeak(texts, lets, forms[k])) return { value: vals[i], form: forms[k] };
        }
      }
      // two or more answers: listed together or as the factored form (review fix 6-3)
      if (vals.length >= 2 && !(st.intervals && st.intervals.length)) {
        var rl = rootListLeak(texts, vals, v, P);
        if (rl) return { form: rl };
      }
      if (P.exact) {
        var tight = t.replace(/√\s*\(/g, 'sqrt(').replace(/√\s*(\d+)/g, 'sqrt($1)').replace(/\s+/g, '').replace(/\*/g, '');
        var ef = exactRootForms(P.exact);
        for (var q = 0; q < ef.length; q++) if (tight.indexOf(ef[q]) >= 0) return { form: ef[q] };
      }
      return null;
    }
    // A prime Factor problem's answer leaks as words ("it's prime", "can't be factored"), not as a formula.
    if (P.prime) { var pw = primeLeak(t); if (pw) return { form: pw }; }
    // A number-only problem's answer is one number: it leaks when the hint writes that number and the problem
    // doesn't (the numbers written in the problem may be talked about freely).
    if (P.numeric && P.poly) {
      var ans = P.poly[0] || 0, written = (P.normalized.match(/\d+(?:\.\d+)?(?:\/\d+)?/g) || []);
      var ansForms = numberForms(ans).filter(function (f) { return written.indexOf(f) < 0; });
      for (var na = 0; na < ansForms.length; na++) {
        var nre = new RegExp('(?:^|[^0-9./a-z])' + escRe(ansForms[na]) + '(?![0-9]|[./][0-9])');
        if (nre.test(t)) return { value: ans, form: ansForms[na] };
      }
      // review fix 6-6: "11.0", "11,0", and a number word after a verb ("the answer is eleven", "da once")
      var nsf = numberSaid(t, ansForms, []);
      if (nsf) return { value: ans, form: nsf };
    }
    // K03: a Simplify problem whose value does not depend on its letter (8y − 8y + 4, (2x + 2)/(x + 1)) has one number
    // for an answer. Every caller: that number right after a verb. AI text (opts.anyLetter): the number anywhere.
    if (!P.numeric && P.kind === 'expr') {
      var cv = constantValue(P);
      if (cv != null) { var cfl = constantLeak(t, cv, !!(opts && opts.anyLetter)); if (cfl) return { value: cv, form: cfl }; }
    }
    var compact = t.replace(/\s+/g, ''), noStar = compact.replace(/\*/g, '');
    var fs = expressionAnswerForms(P);
    for (var j = 0; j < fs.length; j++) if (compact.indexOf(fs[j]) >= 0 || noStar.indexOf(fs[j]) >= 0) return { form: fs[j] };
    // review fix 6-5: the answer in another order or with a dot ("4 + 8x", "(x + 2)·(x + 3)"), two factors joined by
    // words ("x + 2 and x + 3"), or a Factor problem's two numbers ("the numbers are 2 and 3")
    if (!P.numeric && !P.prime) { var rl = exprRunLeak(t, P); if (rl) return { form: rl }; }
    return null;
  }

  // Review fix 6-5: a math run of the hint (between words and punctuation, as wordsLeak cuts them) that is worth the
  // answer of a Simplify or Factor problem and is finished the way check() finishes it (at least 3 characters, as for
  // expressionAnswerForms: a short answer like 3x also turns up in examples such as "like 3x and 2x"), or (Factor) two runs joined by
  // "and / times / y / por" whose product is the answer. A run the problem itself writes is left alone. On a Factor
  // problem x² + bx + c with two whole-number roots, the two numbers listed ("the numbers are 2 and 3") leak too.
  var EXPR_JOIN = { and: 1, times: 1, y: 1, por: 1, '&': 1 };
  function exprRunLeak(t, P) {
    var v = P.variable, ans = P.expr, i, j;
    if (!ans || !P.poly) return null;
    var tightOf = function (x) { return String(x).toLowerCase().replace(/\s+/g, '').replace(/\*/g, ''); };
    var given = tightOf(normalize(P.body || P.normalized || ''));
    var parts = [];   // { run } or { word }, in order
    normalize(String(t)).split(/[;:?!,¿¡“”"«»‹›]|\.(?!\d)/).forEach(function (chunk) {
      var run = [];
      parts.push({ word: '|' });
      chunk.split(/\s+/).forEach(function (tok) {
        var word = (/^[a-záéíóúñ]+$/.test(tok) && (tok.length > 1 || tok !== v)) || tok === '&';
        if (word || !tok) { if (run.length) parts.push({ run: run.join(' ') }); run = []; if (tok) parts.push({ word: tok }); }
        else run.push(tok);
      });
      if (run.length) parts.push({ run: run.join(' ') });
    });
    var same = function (ex) { try { return sameExpr(ans, ex); } catch (e) { return false; } };
    var mine = function (ex) { return !ex.error && ex.vars.every(function (x) { return x === v; }); };
    var prev = null, joined = true;
    for (i = 0; i < parts.length; i++) {
      if (parts[i].word) { if (!EXPR_JOIN[parts[i].word]) joined = false; continue; }
      var r = parts[i].run, ex = parseExpr(r);
      if (mine(ex) && ex.vars.length && tightOf(r).length >= 3 && given.indexOf(tightOf(r)) < 0 && same(ex)) {
        var fin = false;
        try { fin = !!finished(P, { kind: 'expr', node: ex.node, vars: ex.vars, text: r }).done; } catch (e2) { fin = false; }
        if (fin) return r;
      }
      if (P.verb === 'factor' && prev && joined && mine(ex) && mine(prev.ex) && (ex.vars.length || prev.ex.vars.length)) {
        var both = parseExpr('(' + prev.r + ')*(' + r + ')');
        if (!both.error && given.indexOf(tightOf('(' + prev.r + ')(' + r + ')')) < 0 && same(both)) return prev.r + ' · ' + r;
      }
      prev = { r: r, ex: ex }; joined = true;
    }
    // x² + bx + c with two whole-number roots: the two numbers that multiply to c and add to b are the roots' opposites
    var c = P.poly;
    if (P.verb === 'factor' && c.length === 3 && c[2] === 1) {
      var roots = polyRealRoots(c);
      if (roots.length === 2 && roots[0] !== roots[1] && roots.every(function (x) { return Number.isInteger(x); })) {
        var rl = rootListLeak(answerSpellings(t, true, true), roots, v, P);
        if (rl) return rl;
      }
    }
    return null;
  }

  function valueLeak(t, v, value) {
    var forms = numberForms(value), texts = answerSpellings(t, true, false);
    for (var k = 0; k < forms.length; k++) if (statedValue(texts, v, forms[k], false, false)) return forms[k];
    return null;
  }

  // Review fix 6-1: the ways a hint can state "letter = value" in words. LEAK_VERBS joins a letter and its value
  // (longer phrases first); the letter may also be followed by "=", "<", ":", "->", "→" or "≡", and the value by "+".
  var LEAK_VERBS = 'is about|is approximately|is roughly|is close to|is equal to|is the number|is just|is|equals|equal to|' +
    'would be|should be|must be|has to be|will be|can only be|could be|can be|might be|may be|must equal|should equal|would equal|' +
    'comes out to be|comes out to|comes out as|turns out to be|ends up being|ends up as|ends up|has the value of|has the value|' +
    'es aproximadamente|es más o menos|es cerca de|es igual a|es|vale|sería|será|debe ser|tiene que ser|tiene que valer|' +
    'debe valer|da|queda|queda en|resulta ser|resulta|sale|equivale a|tiene el valor de|tiene el valor|podría ser|puede ser|' +
    'solo puede ser|sólo puede ser|termina siendo|acaba siendo';
  // Any one-letter name but the Spanish words "a", "e", "o", "y" (and "i"), for a hint that names another letter.
  var OTHER_LETTER = '(?![aeiouy]\\b)[a-z]';
  // Does one of the texts state letter v (a pattern) = the number written as e? withAnswer: the statement branch (also
  // "the answer is 2", "you should get 2", "2 is x", "try x as 2", "put 2 in for x"); else valueLeak's patterns. other: v
  // is another letter than the problem's, so a power ("2^x = 2^3") is not a value. The patterns the guard always had run
  // first on the text as written; the wider ones (review fix 6-1) skip a value followed by a letter ("x: 4x + 2x"), a
  // condition ("if x could be zero") and a question.
  var LEAK_VERBS_OLD = 'is about|is approximately|is roughly|is close to|is|equals|would be|should be|must be|has to be|' +
    'es aproximadamente|es más o menos|es cerca de|es igual a|es|vale|sería|debe ser|tiene que ser|da';
  function statedValue(texts, v, form, withAnswer, other) {
    var e = escRe(form), tail = '(?![0-9]|[./][0-9])', i, j, m;
    if (!other) {
      // "x = 6" and "6 = x" (the statement branch also takes a ± and spaces before the number, and "the answer is 6")
      var pm = '±?\\s*\\(?\\s*±?\\s*', olds = [
        new RegExp('\\b' + v + '(?:<=|>=|=|<|>|≈|\\s+(?:' + LEAK_VERBS_OLD + ')\\s+)' + (withAnswer ? pm : '\\(?') + e + tail),
        new RegExp('(?:^|[^0-9./a-z])' + e + '(?:<=|>=|=|<|>|≈)' + v + '\\b')
      ];
      if (withAnswer) olds.push(new RegExp('(?:answer|answers|solution|solutions|result|respuesta|respuestas|solución|soluciones|resultado)\\s+(?:is|are|will be|should be|es|son|será|serán|debe ser)\\s+(?:' + v + '(?:<=|>=|=|<|>))?' + pm + e + tail));
      // (every spelling: "Is x = 2,5?" says 2.5 as plainly as "Is x = 2.5?")
      for (j = 0; j < olds.length; j++) for (i = 0; i < texts.length; i++) if (olds[j].test(texts[i])) return true;
    }
    var tail2 = '(?![0-9^]|[./][0-9])(?![a-z(²³])', sign = '[+±]?\\s*\\(?\\s*[+±]?\\s*';
    var res = [
      new RegExp((other ? '(?:^|[^a-z0-9^])' : '\\b') + v + '(?:<=|>=|=|<|>|≈|\\s*(?::|->|→|≡)\\s*|\\s+(?:' + LEAK_VERBS + ')\\s*(?::\\s*)?)' + sign + e + tail2, 'g'),
      new RegExp('(?:^|[^0-9./a-z])' + e + '\\s+(?:is|es)\\s+' + v + '\\b(?![\'’(^])', 'g')
    ];
    if (other) res.push(new RegExp('(?:^|[^0-9./a-z])' + e + '(?:<=|>=|=|<|>|≈)' + v + '\\b(?![\'’(^])', 'g'));
    if (withAnswer) {
      res.push(new RegExp('(?:answer|answers|solution|solutions|result|respuesta|respuestas|solución|soluciones|resultado)(?:\\s+(?:is|are|will be|should be|es|son|será|serán|debe ser)\\s+|\\s*[:=]\\s*)(?:' + v + '(?:<=|>=|=|<|>))?' + sign + e + tail2, 'g'));
      res.push(new RegExp('\\b(?:you should get|you will get|you\'ll get|deberías obtener|debes obtener|obtendrás)\\s+(?:' + v + '(?:<=|>=|=|<|>))?' + sign + e + tail2 + '(?!\\s*[a-z(])', 'g'));
      res.push(new RegExp('\\b(?:try|prueba|usa)\\s+' + v + '\\s*(?:as|=|con|como|igual a)\\s*' + sign + e + tail2, 'g'));
      res.push(new RegExp('\\b(?:put|plug|pon|sustituye|reemplaza)\\s+' + sign + e + '\\s+(?:in\\s+)?(?:for|en lugar de|por|en vez de)\\s+(?:la\\s+)?' + v + '\\b', 'g'));
      // review fix S-2: "plug in 2 for x", "substitute 2 for x", "replace x with 2", "sustituye x por 2"
      res.push(new RegExp('\\b(?:plug|put)\\s+in\\s+' + sign + e + '\\s+for\\s+' + v + '\\b', 'g'));
      res.push(new RegExp('\\b(?:substitute|use)\\s+' + sign + e + '\\s+for\\s+' + v + '\\b', 'g'));
      res.push(new RegExp('\\b(?:replace|sustituye|reemplaza|cambia)\\s+(?:la\\s+)?' + v + '\\s+(?:with|por|con)\\s+' + sign + e + tail2, 'g'));
    }
    return statedIn(texts, res);
  }

  // Review fix 6-3: a problem with two or more answers (a quadratic's roots) leaks when a hint lists two of them after
  // "the roots / zeros / solutions / numbers are", "x could be", "try", "both" ("the roots are 2 and 3", "x puede ser 2 o 3",
  // "prueba 2 y 3"), lists their opposites the same way ("two numbers that multiply to 6 and add to -5 are -2 and -3"),
  // writes the factored form "(x - 2)(x - 3)" in either order, or sets both factors to zero ("x - 2 = 0 or x - 3 = 0").
  // A form the problem itself writes is left alone.
  var LIST_LEAD = '(?:\\b(?:roots?|zeros?|x-intercepts?|intercepts?|solutions?|answers?|results?|values?|numbers?|' +
    'ra[ií]z|ra[ií]ces|ceros?|soluciones|respuestas|resultados|valores|n[uú]meros|interceptos?)\\s*' +
    '(?:(?:of\\s+[a-z]\\s+|de\\s+[a-z]\\s+)?(?:are|is|will be|would be|should be|could be|might be|son|es|serán|serían|deben ser|pueden ser|est[aá]n)\\s+(?:(?:at|en)\\s+)?|[:=]\\s*)|' +
    '\\b(?:numbers?|values?|n[uú]meros|valores)\\b[^.!?\\n]{0,60}?\\s(?:are|son)\\s+|' +
    // review fix S-3: "crosses the x-axis at 2 and 3", "corta el eje x en 2 y 3", "works with 2 and with 3"
    '\\bcross(?:es)?\\s+(?:the\\s+x-axis\\s+)?at\\s+|\\bcorta\\s+(?:el\\s+eje\\s+x\\s+)?en\\s+|\\b(?:works|funciona)\\s+(?:with|con)\\s+|' +
    '\\b(?:try|test|check|use|both|either|prueba|usa|ambos|tanto|o bien)\\s+(?:(?:the\\s+numbers?|los\\s+n[uú]meros)\\s+)?)';
  var LIST_SEP = '(?:\\s*,\\s*(?:(?:and|or|y|o|como)\\s+)?|\\s+(?:and|y)\\s+(?:with|con)\\s+|\\s+(?:and|or|y|o|&|como)\\s+|\\s*\\/\\s*)';
  function rootListLeak(texts, vals, v, P) {
    var i, j, k, a, b, tail = '(?![0-9^]|[./][0-9])(?![a-z(²³])', sign = '[+±]?\\s*\\(?\\s*';
    var opt = '(?:' + v + '\\s*=\\s*)?';
    var res = [], pairs = [];
    for (i = 0; i < vals.length; i++) for (j = 0; j < vals.length; j++) if (i !== j) {
      pairs.push([vals[i], vals[j]]);
      if (vals.length === 2) pairs.push([-vals[i], -vals[j]]);
    }
    for (k = 0; k < pairs.length; k++) {
      var fa = numberForms(pairs[k][0]), fb = numberForms(pairs[k][1]);
      for (a = 0; a < fa.length; a++) for (b = 0; b < fb.length; b++) {
        res.push(new RegExp(LIST_LEAD + opt + sign + escRe(fa[a]) + '\\)?' + LIST_SEP + opt + sign + escRe(fb[b]) + tail, 'g'));
        // "2 and 3 both make it zero", "2 y 3 la hacen cero"
        res.push(new RegExp('(?:^|[^0-9./a-z])' + opt + sign + escRe(fa[a]) + '\\)?' + LIST_SEP + opt + sign + escRe(fb[b]) + tail +
          '\\s+(?:both\\s+|ambos\\s+|los\\s+dos\\s+)?(?:(?:make|give)s?\\s+(?:it\\s+|the\\s+equation\\s+)?(?:zero|0)|(?:la|lo)\\s+hacen\\s+cero|dan\\s+cero)\\b', 'g'));
      }
    }
    if (statedIn(texts, res)) return 'list';
    // the factors, from each answer that is a whole number or a fraction
    var given = String(P.normalized || '').toLowerCase().replace(/\s+/g, '').replace(/\*/g, '');
    var factors = [], zeros = [];
    for (i = 0; i < vals.length; i++) {
      var f = fmtNum(vals[i]);
      if (!/^-?\d+(?:\/\d+)?$/.test(f)) continue;
      var num = Number(f.split('/')[0]), den = f.indexOf('/') >= 0 ? Number(f.split('/')[1]) : 1;
      var lead = den === 1 ? v : den + v, inner = lead + (num < 0 ? '+' + (-num) : num === 0 ? '' : '-' + num);
      factors.push(num === 0 ? v : '(' + inner + ')');
      zeros.push(num === 0 ? null : inner + '=0');
    }
    for (k = 0; k < texts.length; k++) {
      var c = texts[k].replace(/\s+/g, '').replace(/\*/g, '');
      for (i = 0; i < factors.length; i++) for (j = 0; j < factors.length; j++) {
        if (i === j) continue;
        var prod = factors[i] + factors[j];
        if (prod.length >= 5 && c.indexOf(prod) >= 0 && given.indexOf(prod) < 0) return prod;
        if (zeros[i] && zeros[j] && c.indexOf(zeros[i]) >= 0 && c.indexOf(zeros[j]) >= 0 &&
          given.indexOf(zeros[i]) < 0) return zeros[i];
      }
    }
    return null;
  }

  // Does one of the global patterns res match one of the texts outside a condition ("if x could be zero") or a question?
  function statedIn(texts, res) {
    var i, j, m;
    for (i = 0; i < texts.length; i++) for (j = 0; j < res.length; j++) {
      res[j].lastIndex = 0;
      while ((m = res[j].exec(texts[i]))) {
        var before = texts[i].slice(0, m.index + (/^[^a-z0-9]/.test(m[0]) ? 1 : 0)), after = texts[i].slice(m.index + m[0].length);
        var cond = /(?:^|[^a-z])(?:if|whether|when|unless|si|cuando|aunque)\s+$/.test(before);
        var question = /^[^.!?\n]*\?/.test(after) || /¿[^.!?\n]*$/.test(before);
        if (!cond && !question) return true;
        if (res[j].lastIndex === m.index) res[j].lastIndex++;
      }
    }
    return false;
  }

  // Review fix 6-2: an inequality's answer said in words, the boundary and its direction ("x is less than 4",
  // "any number less than 4 works", "x es menor que 4", "cualquier número menor que 4"). INEQ_WORDS are the
  // direction words (longer phrases first); a letter or "number(s) / value(s)" comes before them, the boundary after.
  var INEQ_WORDS = '(?:less|smaller|lower|fewer|greater|more|bigger|larger|higher)\\s+than(?:\\s+or\\s+equal\\s+to)?|' +
    'at\\s+least|at\\s+most|no\\s+(?:more|less|bigger|smaller|greater|lower|higher)\\s+than|not\\s+(?:more|less)\\s+than|' +
    'up\\s+to|under|below|over|above|' +
    '(?:menor|mayor)(?:es)?(?:\\s+o\\s+igual(?:es)?)?\\s+(?:que|a)|más\\s+(?:pequeño|pequeña|grande|chico|chica)s?\\s+que|' +
    'menos\\s+de|más\\s+de|por\\s+debajo\\s+de|por\\s+encima\\s+de|al\\s+menos|como\\s+(?:máximo|mínimo)|' +
    'a\\s+lo\\s+sumo|no\\s+(?:más|menos)\\s+de|inferior(?:es)?\\s+a|superior(?:es)?\\s+a|debajo\\s+de|encima\\s+de';
  var INEQ_LINK = '(?:(?:' + LEAK_VERBS + '|stays?|needs\\s+to\\s+be|has\\s+to\\s+stay|está|esté|estar|debe\\s+estar|tiene\\s+que\\s+estar|' +
    'queda|se\\s+queda)\\s+)?(?:(?:anything|any\\s+number|any\\s+value|some\\s+number|cualquier\\s+(?:número|valor|cosa)|' +
    'un\\s+número)\\s+)?';
  function ineqWordLeak(texts, lets, form) {
    var e = escRe(form), sign = '[+±]?\\s*\\(?\\s*[+±]?\\s*', tail = '(?![0-9^]|[./][0-9])(?![a-z(²³])', res = [];
    for (var li = 0; li < lets.length; li++) {
      res.push(new RegExp((li > 0 ? '(?:^|[^a-z0-9^])' : '\\b') + lets[li] + '\\s+' + INEQ_LINK + '(?:' + INEQ_WORDS + ')\\s+' + sign + e + tail, 'g'));
    }
    res.push(new RegExp('\\b(?:numbers?|values?|números?|valores?)\\s+(?:(?:that\\s+are|that\\s+is|that\\s*\'s|que\\s+(?:sea|sean|son|es))\\s+)?' +
      '(?:' + INEQ_WORDS + ')\\s+' + sign + e + tail, 'g'));
    return statedIn(texts, res);
  }

  // Review fix 6-1: [t] and, when it differs, t with a number's other spellings made plain, for the patterns above,
  // which need a letter or "answer" next to the number: "5,5" -> 5.5, "2.0" / "5.50" -> 2 / 5.5, "22/4" -> 11/2 (with fractions),
  // "5 1/2" -> 11/2, "negative 3" / "x is minus 3" / "x = - 3" -> -3, and with words "two" -> 2, "five and a half" -> 5.5.
  var NUM_WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
    nineteen: 19, twenty: 20, cero: 0, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8,
    nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciséis: 16, diecisiete: 17,
    dieciocho: 18, diecinueve: 19, veinte: 20 };
  var NUM_WORD_RE = new RegExp('\\b(' + Object.keys(NUM_WORDS).join('|') + ')(\\s+(?:and a half|y medio|y media))?' +
    '(?=\\s*(?:$|[.,;:!?)]|(?:and|or|y|o|so|then|entonces|así)\\b))', 'g');
  function gcdInt(a, b) { while (b) { var r = a % b; a = b; b = r; } return a; }
  function answerSpellings(t, words, fractions) {
    var u = t;
    if (words) u = u.replace(NUM_WORD_RE, function (m, w, half) { return String(NUM_WORDS[w]) + (half ? '.5' : ''); });
    u = u.replace(/(\d)\s+(?:and a half|y medio|y media)\b/g, '$1.5')
      // a decimal comma as the engine reads one (normalize): never a point "(2,3)", a list "1,3,5" or a thousands comma
      // "1,000"; three digits after it are a decimal when the whole part is 0 ("0,125")
      .replace(/(^|[^\d(.,])(\d+),(\d+)(?![\d,])/g, function (m, a, ip, fp) { return fp.length !== 3 || /^0+$/.test(ip) ? a + ip + '.' + fp : m; })
      // trailing zeros after a decimal point
      .replace(/(\d\.\d*?)0+(?!\d)/g, '$1').replace(/(\d)\.(?!\d)/g, '$1')
      // a mixed number, then (with fractions) a fraction in lowest terms
      .replace(/(^|[^\d./])(\d+)\s+(\d+)\/(\d+)(?![\d.\/])/g, function (m, pre, a, b, c) {
        return +b < +c && +c > 0 ? pre + (+a * +c + +b) + '/' + c : m;
      })
      .replace(/(^|[^\d./])(\d+)\/(\d+)(?![\d.\/])/g, function (m, pre, a, b) {
        var g = gcdInt(+a, +b);
        if (!fractions || !+b || g <= 1) return m;
        return pre + (+a / g) + (+b / g === 1 ? '' : '/' + (+b / g));
      })
      // a negative said in words, or "- 3" with a space after a joiner
      .replace(/\b(?:negative|negativo|negativa)\s+(?=\d)/g, '-')
      .replace(/((?:^|[^a-z])[a-z](?:\s+(?:is|es|equals|will be|será|queda|vale|da)\s+|\s*[=:<>≈]\s*))(?:minus|menos|-)\s+(?=\d)/g, '$1-');
    // to stay on the safe side, three digits after a comma in two more spellings: a decimal ("x = 1,125" is 1.125 to a
    // reader who writes a decimal comma) and a thousands comma ("x = 2,000" is 2000, as normalize reads it)
    var out = [t];
    [u, u.replace(/(^|[^\d(.,])(\d+),(\d{3})(?![\d,])/g, '$1$2.$3'), u.replace(/(\d),(\d{3})(?!\d)/g, '$1$2')].forEach(function (x) {
      if (out.indexOf(x) < 0) out.push(x);
    });
    return out;
  }

  // Review fix 6-6: is one of the forms of an answer number said in t in another spelling? A form is found anywhere in
  // t with its digits made plain ("11.0", "11,0" -> 11), and after a verb, "=" or at the very start when a number word
  // stands for it ("the answer is eleven", "da once", "eleven"; "once you add" and "do this once" stay words). A form in
  // own (a number the problem writes) is found only after a verb or "=". The old patterns run before this one.
  var NUM_CTX = '(?:^\\s*|[=≈]\\s*|\\b(?:is|are|be|was|get|gets|got|equals?|makes?|gives?|comes? out to|about|around|' +
    'approximately|roughly|nearly|es|son|da|sale|queda|vale|obtienes|igual a|aproximadamente|cerca de)\\s+)' +
    '(?:about\\s+|aproximadamente\\s+)?-?\\s*';
  function numberSaid(t, forms, own) {
    var plain = answerSpellings(t, false, false), worded = answerSpellings(t, true, false), tail = '(?![0-9]|[./][0-9])';
    for (var k = 0; k < forms.length; k++) {
      var e = escRe(forms[k]), mine = own.indexOf(forms[k]) >= 0, i;
      var ctx = new RegExp((mine ? NUM_CTX.replace('^\\s*|', '') : NUM_CTX) + e + tail);
      if (!mine) {
        var bare = new RegExp('(?:^|[^0-9./a-z])' + e + tail);
        for (i = 0; i < plain.length; i++) if (bare.test(plain[i])) return forms[k];
      }
      for (i = 0; i < worded.length; i++) if (ctx.test(worded[i])) return forms[k];
    }
    return null;
  }

  // Words that give away a special-case answer, in English and Spanish.
  // "every number" alone is not a giveaway ("multiply every number in the parentheses"); "every number works" is.
  var SPECIAL_LEAK = new RegExp([
    'no (?:real )?solutions?', '\\bno (?:real )?roots?\\b(?!\\s+signs?)', 'roots (?:are not|aren[\'’]t) real', '\\bno real (?:answers?|numbers?)\\b', '\\bno answer\\b', '∅', 'empty set', 'infinitely many', 'infinite (?:number of )?solutions',
    'all real numbers', '\\ball reals\\b', '(?:answer|solution)s? (?:is|are) none',
    '(?:every|any|all) (?:real )?(?:numbers?|values?)(?: of [a-z])? (?:works?|will work|is a solution|are solutions|makes? it true|satisf)',
    '(?:true|works) for (?:every|any|all) (?:real )?(?:numbers?|values?)', '\\b[a-z] (?:can|could|may) be any (?:real )?(?:number|value)',
    '(?:always|never) (?:true|equal)',
    'no tiene soluci[oó]n', 'no hay soluci[oó]n', 'sin soluci[oó]n', 'ninguna soluci[oó]n', 'conjunto vac[ií]o', 'infinitas soluciones', 'soluciones infinitas',
    // roots, but not square roots ("sin raíces cuadradas")
    'no (?:tiene|hay|existen?) (?:ninguna )?ra[ií](?:z|ces)(?!\\s+cuadrad)', 'ninguna ra[ií]z(?!\\s+cuadrad)', 'sin ra[ií](?:z|ces)(?!\\s+cuadrad)', 'ra[ií]ces no son reales',
    'todos los n[uú]meros', '\\btodos los reales\\b', 'cualquier (?:n[uú]mero|valor) (?:funciona|sirve|es (?:una )?soluci[oó]n)', '\\b[a-z] puede ser cualquier (?:n[uú]mero|valor)',
    '(?:siempre|nunca) (?:es )?(?:verdad|cierto|igual)',
    // review fix 6-4: the same answers in everyday words. "Both sides are the same" is left out: it is a fair
    // observation one step before the answer (a worked example says it), not the answer itself.
    '(?:does not|doesn[\'’]t|do not|don[\'’]t|will not|won[\'’]t) have (?:a|any) (?:real )?solutions?',
    '\\bthere (?:is not|isn[\'’]t|are not|aren[\'’]t) (?:a |any )?(?:real )?solutions?', 'solution set is empty',
    '\\bno (?:real )?(?:values?|numbers?)(?: of [a-z])? (?:works?|will work|makes? it true|satisf)',
    '\\bno [a-z] (?:works?|will work|makes? it true|satisf)', '\\bnothing works\\b', '\\bno such [a-z]\\b',
    '\\b[a-z] (?:cannot|can[\'’]t|can not) be anything\\b', '\\b(?:is|it[\'’]s) an identity\\b',
    '\\b(?:any|every) [a-z] (?:works?|will work|makes? it true|is a solution)', '\\b[a-z] (?:can|could|may) be anything\\b',
    'no existe (?:ninguna )?soluci[oó]n', 'no se puede resolver',
    'ning[uú]n (?:n[uú]mero|valor)(?: de [a-z])? (?:funciona|sirve|es (?:una )?soluci)', '\\bno hay ning[uú]n [a-z]\\b',
    'conjunto soluci[oó]n (?:est[aá] )?vac[ií]o', '\\bno (?:hay|tiene) respuesta', '\\bes imposible\\b', '\\bes una identidad\\b',
    'cualquier [a-z] (?:funciona|sirve|es (?:una )?soluci)', '\\b[a-z] puede ser lo que sea',
    // review fix S-1: more everyday words for the same two answers
    '\\bno (?:values?|numbers?)(?: of [a-z])? makes? (?:it|this|the equation) true', '\\bthere(?: is|[\'’]s) no [a-z] that\\b',
    '\\b(?:can )?never (?:be )?(?:true|equal)', '\\bzero solutions', '\\b(?:works|true) for (?:every|all|any) [a-z]\\b',
    'cualquier (?:n[uú]mero|valor)(?: de [a-z])? (?:funciona|sirve)', '\\bno hay ning[uú]n (?:valor|n[uú]mero)(?: de [a-z])?',
    'ning[uú]n valor hace', '\\bnunca (?:va a ser|ser[aá]|es) (?:verdad|cierto)', '\\bpara todo [a-z]\\b', '\\bpara todos los valores'
  ].join('|'));

  // Words that give away an "every number except 2" answer (checked as well as SPECIAL_LEAK).
  var ALL_BUT_LEAK = new RegExp([
    // except / but / other than a number ("but 2x" is not one): "except 2", "but x = 2", "excepto el 2", "except zero"
    '\\b(?:except|but|other than|excluding|excepto|salvo)\\s+(?:(?:for|when|at|if)\\s+)?(?:(?:el|la)\\s+)?(?:[a-z]\\s*=\\s*)?(?:[-±]?\\s*\\d+(?:\\.\\d+)?(?:\\/\\d+)?(?![0-9a-z])|(?:zero|cero)\\b)',
    // "menos" only with an article or after "every number" ("5 menos 2" is arithmetic)
    '\\bmenos\\s+(?:el|la)\\s+[-±]?\\s*\\d', '(?:todos los (?:n[uú]meros|valores)|cualquier (?:n[uú]mero|valor))(?: reales?)?\\s+menos\\s+[-±]?\\s*\\d',
    // x ≠ 2 (looseText leaves ≠ as it is)
    '[a-z]\\s*(?:≠|!=|=\\/=)',
    // x can't be 2, x no puede ser 2
    '\\b[a-z]\\s+(?:can[\'’]?t|cannot|can not|must not|mustn[\'’]t|is not|isn[\'’]t|no puede|no debe)\\s+(?:be equal to|be|equal to|equal|ser igual a|ser|valer)\\s+[-±]?\\s*(?:\\d|(?:zero|cero)\\b)'
  ].join('|'), 'g');

  // An ALL_BUT_LEAK match in t that is an answer, or null. The same words also count lines, steps and terms
  // ("every line except 1", "but 2 terms changed"); those aren't answers.
  function allButLeak(t) {
    ALL_BUT_LEAK.lastIndex = 0;
    var m;
    while ((m = ALL_BUT_LEAK.exec(t))) {
      var before = t.slice(Math.max(0, m.index - 12), m.index), after = t.slice(m.index + m[0].length);
      if (/(?:lines?|l[ií]neas?|steps?|pasos?)\s*$/.test(before)) continue;
      if (/^\s*(?:terms?|steps?|lines?|sides?|times|t[eé]rminos?|pasos?|l[ií]neas?|lados?|veces)\b/.test(after)) continue;
      return m[0];
    }
    return null;
  }

  // Words that give away that a Factor problem's answer is "prime", in English and Spanish. "prime number",
  // "prime factor(s)" and "número primo" talk about numbers ("Is 49 a prime number?"), so they are left alone.
  var PRIME_LEAK = new RegExp([
    '\\bprime\\b(?!\\s+(?:numbers?|factors?|factori[sz]ation)\\b)', '\\bprimos?\\b', '\\birreducible\\b',
    "(?:does not|does ?n['’]?t|won['’]?t|will not|can['’]?t|cannot|can not|never) (?:be )?factor", '\\bnot factorable', '\\bunfactorable',
    "\\bis ?n['’]?t factorable", '(?:not possible|impossible|no way|unable) to factor', '\\bno factors\\b',
    'no se (?:puede )?factoriza', 'no (?:es )?factorizable', 'no tiene factores', 'no hay factores',
    'no (?:puedes|puede|podemos|se deja|es posible) factoriza', 'nunca se (?:puede )?factoriza',
    'no hay (?:forma|manera) de factoriza', 'imposible (?:de )?factoriza'
  ].join('|'), 'g');
  function primeLeak(t) {
    PRIME_LEAK.lastIndex = 0;
    var m;
    while ((m = PRIME_LEAK.exec(t))) {
      if (/^primos?$/.test(m[0]) && /(?:n[uú]meros?|factor(?:es)?)\s+$/.test(t.slice(0, m.index))) continue;
      return m[0];
    }
    return null;
  }

  function systemLeak(t, P, opts) {
    if (P.sys.type !== 'one') {
      var m = /every point|same line|la misma recta/.exec(t) || SPECIAL_LEAK.exec(t);
      return m ? { form: m[0] } : null;
    }
    var names = P.variables, pt = P.sys.point;
    for (var i = 0; i < 2; i++) {
      var f = valueLeak(t, names[i], pt[i]);
      if (f) return { value: pt[i], form: names[i] + ' = ' + f };
    }
    var compact = t.replace(/\s+/g, ''), xs = numberForms(pt[0]), ys = numberForms(pt[1]);
    for (var a = 0; a < xs.length; a++) for (var b = 0; b < ys.length; b++) {
      if (compact.indexOf('(' + xs[a] + ',' + ys[b] + ')') >= 0) return { form: '(' + xs[a] + ', ' + ys[b] + ')' };
    }
    // review fix 6-6: the point in another spelling ("(3; 2)", "(3.0, 2.0)", "3 comma 2"), and in an AI hint the two
    // values under two other letters ("x = 3, y = 2" on a system in a and b); one value alone is not the point
    var texts = answerSpellings(t, true, false);
    for (var k = 0; k < texts.length; k++) {
      var c = texts[k].replace(/\s+/g, '');
      for (a = 0; a < xs.length; a++) for (b = 0; b < ys.length; b++) {
        if (c.indexOf('(' + xs[a] + ';' + ys[b] + ')') >= 0 || c.indexOf('(' + xs[a] + ',' + ys[b] + ')') >= 0 ||
          new RegExp('(?:^|[^0-9./a-z])' + escRe(xs[a]) + '\\s*(?:comma|coma|;)\\s*' + escRe(ys[b]) + '(?![0-9]|[./][0-9])').test(texts[k])) {
          return { form: '(' + xs[a] + ', ' + ys[b] + ')' };
        }
      }
    }
    if (opts && opts.anyLetter) {
      var other = '(?:' + OTHER_LETTER + '|y(?=\\s*[=:≈]|\\s+(?:is|equals|will be|should be|must be)\\b))', fx = null, fy = null;
      for (a = 0; a < xs.length && !fx; a++) if (statedValue(texts, other, xs[a], false, true)) fx = xs[a];
      for (b = 0; b < ys.length && !fy; b++) if (statedValue(texts, other, ys[b], false, true)) fy = ys[b];
      if (fx && fy) return { form: '(' + fx + ', ' + fy + ')' };
    }
    return null;
  }

  // An AI-written example must be correct, finished, and not the student's own problem.
  function verifyExample(problemText, steps, studentP) {
    var funcP = studentP && studentP.kind === 'func' ? studentP : null;
    if (funcP) studentP = funcP.inner;   // function notation: the plain problem it stands for
    var r = check(problemText, steps || []);
    if (!r.ok) return { ok: false, reason: 'unreadable-problem' };
    if (r.firstWrong >= 0) return { ok: false, reason: 'wrong-step', index: r.firstWrong };
    if (r.firstUnreadable >= 0) return { ok: false, reason: 'unreadable-step', index: r.firstUnreadable };
    if (r.state !== 'complete') return { ok: false, reason: 'unfinished' };
    // an example in function notation stands for its plain problem too, so it is compared the same way; a graph phrase
    // (compare) is the same answer when it names the same change
    var ep = r.problem;
    if (ep.kind === 'func') {
      if (ep.mode === 'compare') {
        var fe = funcP && funcP.mode === 'compare' ? funcP.effect : null;
        return fe && fe.dir === ep.effect.dir && near(fe.value, ep.effect.value, 1e-9) ? { ok: false, reason: 'same-answer' } : { ok: true, result: r };
      }
      ep = ep.inner;
    }
    // graphs (extension 6, Part 4): never the student's own graph, line, points or question
    if (studentP && studentP.ok && ep.kind === 'graph' && studentP.kind === 'graph') return grKey(ep) === grKey(studentP) ? { ok: false, reason: 'same-item' } : { ok: true, result: r };
    if (studentP && studentP.ok && (studentP.kind === 'literal' || ep.kind === 'literal')) return ep.kind === studentP.kind && literalSame(ep, studentP) ? { ok: false, reason: 'same-answer' } : { ok: true, result: r };
    // vertex form (Part 3, extension 10): the same vertex is the same answer
    if (studentP && studentP.ok && ep.kind === studentP.kind && /^vertex-/.test(ep.kind)) return near(ep.h, studentP.h, 1e-9) && near(ep.k, studentP.k, 1e-9) ? { ok: false, reason: 'same-answer' } : { ok: true, result: r };
    // data lists (extension 13): never the student's own data, whatever the statistic
    if (studentP && studentP.ok && ep.kind === 'data' && studentP.kind === 'data') return dlSameItem(ep, studentP) ? { ok: false, reason: 'same-item' } : { ok: true, result: r };
    if (studentP && studentP.ok && ep.kind === 'expwrite' && studentP.kind === 'expwrite') return expWriteSame(ep, studentP) ? { ok: false, reason: 'same-answer' } : { ok: true, result: r };
    if (studentP && studentP.ok && ep.kind === studentP.kind && ep.kind === 'system') {
      var A = ep.sys, B = studentP.sys;
      if (A.type === B.type && (A.type !== 'one' || (near(A.point[0], B.point[0], 1e-9) && near(A.point[1], B.point[1], 1e-9)))) return { ok: false, reason: 'same-answer' };
    } else if (studentP && studentP.ok && ep.kind === studentP.kind && ep.kind === 'words') {
      // two expressions from words: the same target in one letter is the same answer (a words problem has no stmt)
      if (sameExpr(weInLetter(ep.target, ep.variable, 'n'), weInLetter(studentP.target, studentP.variable, 'n'))) return { ok: false, reason: 'same-answer' };
    } else if (studentP && studentP.ok && ep.kind === studentP.kind) {
      // a one-word classification (extension 7): never the student's own item (the same number, list or table, after
      // normalizing), whatever its word; the word itself is no reason, because the page shows classify examples only as a
      // balanced set chosen without the student's answer (src/examples.js pick)
      if (ep.kind === 'classify') return clItemKey(ep) === clItemKey(studentP) ? { ok: false, reason: 'same-item' } : { ok: true, result: r };
      // a meaning question (extension 9, Part 4): never the student's own question, whatever its choice
      if (ep.kind === 'interpret') return inItemKey(ep) === inItemKey(studentP) ? { ok: false, reason: 'same-item' } : { ok: true, result: r };
      var same = ep.kind === 'expr' ? sameExpr(ep.expr, studentP.expr) : sameSet(ep.stmt, studentP.stmt);
      if (same) return { ok: false, reason: 'same-answer' };
    }
    return { ok: true, result: r };
  }

  // ------------------------------------------------- where a line went wrong (small steps, part 1)
  // normalizeMap(raw): the same text normalize(raw) gives, with, for each character of it, where it came from in
  // the raw text: { text, from: [start index in raw], to: [end index in raw, exclusive] }. The page uses it to mark
  // a span of the normalized line (locate()) in the line as the student typed it. ok is false when the two texts
  // disagree (then the page marks the normalized copy instead); test/run.js checks they agree on every test line.
  function mapReplace(st, re, rep) {
    var t = st.t, from = st.from, to = st.to, out = '', nf = [], nt = [], last = 0, m, g = !!re.global;
    re.lastIndex = 0;
    while ((m = re.exec(t))) {
      var idx = m.index, len = m[0].length, k;
      out += t.slice(last, idx);
      for (k = last; k < idx; k++) { nf.push(from[k]); nt.push(to[k]); }
      var r = typeof rep === 'function' ? rep.apply(null, m.concat([idx, t])) : rep.replace(/\$(\d)/g, function (_, d) { return m[Number(d)] || ''; });
      var f0 = len ? from[idx] : (idx < t.length ? from[idx] : (nf.length ? nt[nf.length - 1] : 0));
      var t0 = len ? to[idx + len - 1] : f0;
      for (k = 0; k < r.length; k++) {
        // one new character for one old one keeps its own place; anything else covers the whole match
        if (r.length === len) { nf.push(from[idx + k]); nt.push(to[idx + k]); } else { nf.push(f0); nt.push(t0); }
      }
      out += r; last = idx + len;
      if (!g) break;
      if (!len) { if (idx < t.length) { out += t.charAt(idx); nf.push(from[idx]); nt.push(to[idx]); } last = idx + 1; re.lastIndex = idx + 1; }
    }
    out += t.slice(last);
    for (var j = last; j < t.length; j++) { nf.push(from[j]); nt.push(to[j]); }
    return { t: out, from: nf, to: nt };
  }
  function mapTrim(st) {
    var a = 0, b = st.t.length;
    while (a < b && /\s/.test(st.t.charAt(a))) a++;
    while (b > a && /\s/.test(st.t.charAt(b - 1))) b--;
    return { t: st.t.slice(a, b), from: st.from.slice(a, b), to: st.to.slice(a, b) };
  }
  function mapSlice(st, a, b) { return { t: st.t.slice(a, b), from: st.from.slice(a, b), to: st.to.slice(a, b) }; }
  // the mixed numbers (MIXED_RUN): the character before one keeps its own place, and the fraction written for it
  // covers exactly the typed "1 1/2", so a mark on "3/2" lands on the mixed number and not on the space before it
  function mapMixed(st, re, fn) {
    var t = st.t, out = '', nf = [], nt = [], last = 0, m, k;
    re = re || MIXED_RUN; fn = fn || mixedNumber;
    re.lastIndex = 0;
    while ((m = re.exec(t))) {
      var r = fn.apply(null, m);
      if (r === m[0]) continue;
      var start = m.index + m[1].length, end = m.index + m[0].length, frac = r.slice(m[1].length);
      out += t.slice(last, start);
      for (k = last; k < start; k++) { nf.push(st.from[k]); nt.push(st.to[k]); }
      for (k = 0; k < frac.length; k++) { nf.push(st.from[start]); nt.push(st.to[end - 1]); }
      out += frac; last = end;
    }
    out += t.slice(last);
    for (k = last; k < t.length; k++) { nf.push(st.from[k]); nt.push(st.to[k]); }
    return { t: out, from: nf, to: nt };
  }
  // P (optional): the problem (check()'s result.problem); a line of a kind whose lines are math (cleanable) is read
  // through lineSpan first, as check() and locate() read it, and the map still points at the typed characters
  function normalizeMap(raw, P) {
    var s0 = String(raw == null ? '' : raw), i, a = 0, b = s0.length;
    if (P && cleanable(P)) {
      var sp = lineSpan(s0);
      if (sp.note) { a = 0; b = 0; } else { a = sp.start; b = sp.end; }
    }
    var st = { t: s0.slice(a, b), from: [], to: [] };
    for (i = a; i < b; i++) { st.from.push(i); st.to.push(i + 1); }
    raw = st.t;
    var R = function (re, rep) { st = mapReplace(st, re, rep); };
    if (P && cleanable(P) && letterFree(P)) { R(TIMES_X, '$1$2×$3'); raw = st.t; }   // "2 x 9": x typed for times (timesX)
    st = mapBars(st);   // |x − 3| -> abs(x − 3), each piece of "abs(" on its bar
    R(/[−‒–—―﹣－]/g, '-'); R(/[×·∙⋅∗✕✖•]/g, '*'); R(DOLLAR, ''); R(DIV_FRAC, divFrac); R(/[÷∕]/g, '/'); R(/[≤⩽]/g, '<='); R(/[≥⩾]/g, '>='); R(/≠/g, '!=');
    R(SUP_RUN, superscriptRun);
    st = mapMixed(st, VULGAR_MIXED, vulgarMixed);   // "1½" becomes "3/2", covering the typed "1½"
    R(/½/g, '(1/2)'); R(/¼/g, '(1/4)'); R(/¾/g, '(3/4)'); R(/⅓/g, '(1/3)'); R(/⅔/g, '(2/3)');
    R(/\*\*/g, '^'); R(SET_BRACES, setBraces); R(/[\[{]/g, '('); R(/[\]}]/g, ')'); R(/\+\s*\/\s*-/g, '±'); R(PM_ASCII, pmAscii); R(/∓/g, '±');
    // lower case, one character at a time (a character that grows when lowered keeps its place)
    var low = '', lf = [], lt = [];
    for (i = 0; i < st.t.length; i++) { var c = st.t.charAt(i).toLowerCase(); if (c.length !== 1) c = st.t.charAt(i); low += c; lf.push(st.from[i]); lt.push(st.to[i]); }
    st = { t: low, from: lf, to: lt };
    R(/\s+/g, ' '); st = mapTrim(st);
    R(DECIMAL_COMMA, decimalComma);
    R(/(\d),(\d{3})(?!\d)/g, '$1$2');
    st = mapMixed(st);   // "1 1/2" becomes "3/2": the fraction covers the typed mixed number
    R(/[✓✔✗✘☑☒]/g, ' '); R(/\s+/g, ' '); st = mapTrim(st);
    R(/^(?:=>|->|→|⇒|∴|(?:therefore|so|then|thus)\b)\s*/, '');
    R(/^(?:final answer|answer|ans|solution|check)\s*[:\-]\s*/, '');
    R(VERB_STRIP, '');
    if (/^\(.*\)$/.test(st.t) && /[=<>]/.test(st.t)) {
      var inner = st.t.slice(1, -1), depth = 0, balanced = true;
      for (var ci = 0; ci < inner.length; ci++) {
        if (inner[ci] === '(') depth++;
        else if (inner[ci] === ')') { depth--; if (depth < 0) { balanced = false; break; } }
      }
      if (balanced && depth === 0) st = mapTrim(mapSlice(st, 1, st.t.length - 1));
    }
    R(/==/g, '='); R(/=>/g, '>='); R(/=</g, '<=');
    R(/^=(?![=<>])\s*/, '');
    R(/[.,;:\s]+$/, '');
    R(/(^|[^0-9.a-z])0(?=[box])/g, '$10*');
    R(/√\s*\(/g, 'sqrt(');
    R(/√\s*(-\s*)?([0-9.]+|[a-z])/g, function (m, neg, x) { return 'sqrt(' + (neg ? '-' : '') + x + ')'; });
    R(/(^|[^a-z])([a-z])\s*\(/g, '$1$2*(');
    var want = normalize(raw);
    return { ok: st.t === want, text: st.t, from: st.from, to: st.to };
  }

  // follows(prevText, lineText): does a line keep the same solutions (statements) or the same value (expressions) as
  // the line before it? true / false, or null when the two can't be compared (one can't be read, or they are
  // different kinds). The page uses it for the lines after the first flagged one: a line that continues an earlier
  // slip correctly isn't a new slip. Special lines ("no solution") compare against the line's own solutions.
  function follows(prevText, lineText, P) {
    if (cleanable(P)) { prevText = timesX(P, cleanLine(prevText)); lineText = timesX(P, cleanLine(lineText)); }
    if (P && P.kind === 'data') return null;   // data lists (extension 13): each line is its own claim about the data
    if (P && P.kind === 'graph') return null;   // graphs (extension 6): each line is its own claim about the graph
    if (P && P.kind === 'interpret') return null;   // meaning questions (extension 9): each line is its own pick
    if (P && P.round) return rdFollows(prevText, lineText, P);   // extension 8: a rounded last line keeps the value
    var A = parseLine(prevText), B = parseLine(lineText);
    if (A.error || B.error || A.kind === 'empty' || B.kind === 'empty' || A.kind === 'prime' || B.kind === 'prime') return null;
    try {
      if (A.kind === 'expr' && B.kind === 'expr') return sameExpr(A, B);
      if (A.kind === 'expr' && B.kind === 'statement' && !B.special && B.parts.length === 1 && isEquationOnly(B)) {
        return B.parts[0].sides.every(function (sd) { return sameExpr(A, sd); });
      }
      if (A.kind === 'statement' && B.kind === 'statement') {
        if (A.special || B.special || A.vars.length > 1 || B.vars.length > 1) return null;
        if (P && P.kind === 'vertex-point' && A.vars[0] !== B.vars[0]) return null;   // "x = 3", then "y = −9": the point's other number, not a next step (step A2)
        return sameSet(A, B);
      }
    } catch (e) { return null; }
    return null;
  }

  // locate(P, prevText, lineText): the smallest part of a wrong line that went wrong, as a span of the normalized
  // line, for the "look again" mark. Tried from small to large, the first that fits wins:
  //   symbol  the relation sign (<, ≤, =, ...): with another sign the line would follow
  //   sign    the sign of one term: flipped, the line would follow
  //   number  the number in one term (its coefficient, or a plain number): with another number there, it would follow
  //   term    one whole term: another term of any kind in its place would make it follow, or the term is extra
  //   terms   two to four neighbouring terms whose signs all flipped (a minus that should have reached them all)
  //   side    one side of an equation or inequality changed and the other is as it was
  //   line    anything else (two terms slipped at once, a term missing, a different shape)
  // Returns { level, start, end, text (the normalized line) }. P is the problem (analyzeProblem); prevText is the
  // line before (or the problem's body when it is the first line). The corrected line is never returned.
  var LOCATE_LEVELS = ['symbol', 'sign', 'number', 'term', 'terms', 'side', 'line'];
  // the limits of locate's search for one term's fix (a line past them is marked as a side or the whole line): the
  // `locate` section of src/steps-config.js, read through the config getter at the top of this file
  function locConfig() {
    var c = null;
    try { c = typeof getStepsConfig === 'function' ? getStepsConfig() : null; } catch (e) { c = null; }
    return c && c.locate ? c.locate : null;
  }
  function locate(P, prevText, lineText, opts) {
    if (cleanable(P)) { if (prevText != null) prevText = timesX(P, cleanLine(prevText)); lineText = timesX(P, cleanLine(lineText)); }
    var norm = normalize(lineText), whole = { level: 'line', start: 0, end: norm.length, text: norm };
    if (!P || !P.ok || P.kind === 'system') return whole;
    if (P.kind === 'literal') return whole;
    if (P.kind === 'data') return whole;   // data lists (extension 13): the whole line
    if (P.kind === 'graph') return whole;   // graphs (extension 6): the whole line
    if (P.kind === 'func') return whole;   // function notation: the whole line (its parts are checked resolved)
    // what the line must agree with: the problem, or (opts.fromPrev: a line after the first flagged one) the line
    // before it, so a line that continues an earlier slip is judged against that slip, not the problem
    var ref = { kind: P.kind, expr: P.expr, stmt: P.stmt, set: P.set, holes: P.holes };
    if (opts && opts.fromPrev && prevText != null) {
      var A0 = parseLine(prevText);
      if (A0.error || A0.kind === 'empty' || A0.kind === 'prime' || A0.special) return whole;
      if (A0.kind === 'expr') ref = { kind: 'expr', expr: A0 };
      else { try { ref = { kind: 'statement', stmt: A0, set: describeSet(A0, P.variable), holes: P.holes }; } catch (e8) { return whole; } }
    }
    // when every number or no number solves the reference (2x + 6 = 2x + 5), any line like it would match by set
    // alone, so the gap between the two sides must stay too (the engine's rule for lines after the x terms cancel)
    var degenerate = ref.kind === 'statement' && ref.set && (ref.set.all || ref.set.none);
    var gapOf = function (L) {
      if (L.parts.length !== 1 || L.parts[0].sides.length !== 2) return null;
      var a = evalAt(L.parts[0].sides[0], 0.37) - evalAt(L.parts[0].sides[1], 0.37), b = evalAt(L.parts[0].sides[0], 1.73) - evalAt(L.parts[0].sides[1], 1.73);
      return isFinite(a) && near(a, b, 1e-9) ? a : null;
    };
    var refGap = degenerate ? gapOf(ref.stmt) : null;
    var fits = ref.kind === 'expr' ?
      function (text) { var L = parseLine(text); if (L.error || L.kind !== 'expr') return false; try { return sameExpr(ref.expr, L); } catch (e) { return false; } } :
      function (text) {
        var L = parseLine(text);
        if (L.error || L.kind !== 'statement' || L.special) return false;
        try {
          if (!sameSet(ref.stmt, L, ref.holes)) return false;
          if (degenerate) { var g = gapOf(L); return refGap !== null && g !== null && (near(g, refGap, 1e-9) || near(g, -refGap, 1e-9)); }
          return true;
        } catch (e) { return false; }
      };
    var T;
    try { T = writtenTerms(norm); } catch (e0) { T = null; }
    if (!T || !T.ok || T.normalized !== norm) return sideLevel(P, prevText, norm, null) || whole;
    var splice = function (a, b, rep) { return norm.slice(0, a) + rep + norm.slice(b); };
    var sides = T.sides, s, i, t;
    // symbol: another relation sign
    if (T.kind !== 'expr' && sides.length === 2 && T.ops.length === 1) {
      var gapStart = sides[0].end, gapEnd = sides[1].start, gap = norm.slice(gapStart, gapEnd), at = gap.indexOf(T.ops[0]);
      if (at >= 0) {
        var opStart = gapStart + at, opEnd = opStart + T.ops[0].length, others = ['<', '<=', '>', '>=', '='].filter(function (o) { return o !== T.ops[0]; });
        var hits = others.filter(function (o) { return fits(splice(opStart, opEnd, o)); });
        if (hits.length) return { level: 'symbol', start: opStart, end: opEnd, text: norm };
      }
    }
    // the terms, outside parentheses (a term inside a group is left to the side or line level)
    var loose = [];
    for (s = 0; s < sides.length; s++) for (i = 0; i < sides[s].terms.length; i++) { t = sides[s].terms[i]; if (!t.group) loose.push({ t: t, s: s }); }
    // a very long line (a paste, or a runaway of hundreds of terms): the search below tries a fix for every term, and each
    // try parses the whole line again, so the time grows with the square of the length (seconds at 400 terms, with the
    // page frozen). Past the `locate` limits of src/steps-config.js the mark is the side that changed or the whole line.
    var lc = locConfig();
    if (lc && (loose.length > lc.maxTerms || norm.length > lc.maxChars)) return sideLevel(P, prevText, norm, T) || whole;
    var signOf = function (t) { var c = norm.charAt(t.start); return c === '+' || c === '-' ? c : null; };
    var bodyStart = function (t) { var k = t.start; if (signOf(t)) { k++; while (k < t.end && norm.charAt(k) === ' ') k++; } return k; };
    // the sizes a term of this line may have taken from the line before: its terms, a number times each term of a
    // group, two like terms put together. A sign flip that fits is a sign slip only when the size is one of these
    // (x − 8 = 3 from 4x − 8 = 12: flipping the 3 fits by chance, but 3 comes from nowhere; the 8 is the slip).
    var known = null, PT = null;
    try {
      PT = writtenTerms(prevText == null ? P.body : prevText);
      if (PT && PT.ok) {
        known = {};
        var addq = function (q) { if (q && q.d) known[fmtNum(Math.abs(q.n / q.d))] = true; };
        PT.sides.forEach(function (sd) {
          sd.terms.forEach(function (u) { addq(u.coef); });
          sd.groups.forEach(function (g) {
            sd.terms.forEach(function (u) { if (u.group === g.id) addq({ n: u.coef.n * g.factor.n, d: u.coef.d * g.factor.d }); });
          });
          for (var a1 = 0; a1 < sd.terms.length; a1++) for (var b1 = a1 + 1; b1 < sd.terms.length; b1++) {
            var ua = sd.terms[a1], ub = sd.terms[b1];
            if (ua.like !== ub.like) continue;
            addq({ n: ua.coef.n * ub.coef.d + ub.coef.n * ua.coef.d, d: ua.coef.d * ub.coef.d });
            addq({ n: ua.coef.n * ub.coef.d - ub.coef.n * ua.coef.d, d: ua.coef.d * ub.coef.d });
          }
        });
      }
    } catch (e9) { known = null; }
    try {
      // a dividing step: the line before is a single term (or a single group) against a single number, so the size
      // |b/a| its quotient produces is one a term of this line may carry (x = -8 from -5x = -40: the minus is the
      // slip). Not for a side with two or more terms (x - 8 = 3 from 4x - 8 = 12: 3 still comes from nowhere).
      if (known && PT && PT.ok && PT.sides.length === 2) {
        for (var qs = 0; qs < 2; qs++) {
          var one = PT.sides[qs], oth = PT.sides[1 - qs];
          if (oth.terms.length !== 1 || oth.terms[0].power || oth.terms[0].group) continue;
          var qb = oth.terms[0].coef, qa = null;
          if (one.terms.length === 1 && !one.terms[0].group && one.terms[0].power) qa = one.terms[0].coef;
          else if (one.groups && one.groups.length === 1 && one.terms.length && one.terms.every(function (u) { return u.group === one.groups[0].id; })) qa = one.groups[0].factor;
          if (qa && qa.n) addq({ n: qb.n * qa.d, d: qb.d * qa.n });
        }
      }
    } catch (e11) {}
    var carried = function (t) { return !known || !!known[fmtNum(Math.abs(t.coef.n / t.coef.d))]; };
    // a term written exactly as it was, on the same side of the line before (the 2x of "2x = -8" after "2x + 3 = 11"),
    // is not where the slip is: its sign is never marked (November rule 5b-4; Simplify review K14, part 4)
    var keptInPlace = function (t, s0) {
      if (!PT || !PT.ok || PT.sides.length !== sides.length || !PT.sides[s0]) return false;
      return PT.sides[s0].terms.some(function (u) { return !u.group && u.like === t.like && u.coef.n * t.coef.d === t.coef.n * u.coef.d; });
    };
    // a line of the answer's form: the letter alone on one side, one plain number on the other (x = -3, -3 = x)
    var answerForm = T.kind !== 'expr' && sides.length === 2 && loose.length === 2 && sides[0].terms.length === 1 && sides[1].terms.length === 1 &&
      sides.every(function (sd) { return !sd.groups || !sd.groups.length; }) &&
      sides.some(function (sd) { var u = sd.terms[0]; return u.variable && u.power === 1 && u.coef.n === u.coef.d && !signOf(u); }) &&
      sides.some(function (sd) { var u = sd.terms[0]; return !u.variable && !u.power; });
    // sign: one term's sign flipped
    var movedByKept = false;
    var flipOf = function (t) {
      var sg0 = signOf(t), body0 = norm.slice(bodyStart(t), t.end);
      return sg0 ? splice(t.start, t.end, (sg0 === '+' ? '-' : '+') + ' ' + body0) : splice(t.start, t.end, '-' + body0);
    };
    for (i = 0; i < loose.length; i++) {
      t = loose[i].t;
      if (!carried(t)) continue;
      // (on an answer line only the letter counts as kept: -3 = x from x - 3 = 0 keeps its mark on the number)
      if ((!answerForm || t.variable) && keptInPlace(t, loose[i].s)) { if (!movedByKept && fits(flipOf(t))) movedByKept = true; continue; }
      var sg = signOf(t);
      if (fits(flipOf(t))) {
        // never a new lone sign on an answer line (Simplify review K14, C6): when the kept term's flip would have been
        // the mark, the mark that moved onto a sign covers the signed number (-3 in x = -3 from x - 3 = 0), never the
        // lone "-"; a lone sign that was the mark before this rule (x = -3 from -2x = -6) stays as it was
        if (sg && movedByKept && answerForm) {
          var nsg = /^\(?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?\)?\s*$/.exec(norm.slice(bodyStart(t), t.end));
          if (nsg) return { level: 'number', start: t.start, end: t.end, text: norm };
        }
        return sg ? { level: 'sign', start: t.start, end: t.start + 1, text: norm } : { level: 'sign', start: t.start, end: t.end, text: norm };
      }
    }
    // number / term: another number in the term, or another term in its place (found by what the line is missing)
    var x0 = null;
    if (ref.kind === 'statement') {
      var set = ref.set || {};
      if (set.points && set.points.length) x0 = set.points[0];
      else if (set.intervals && set.intervals.length) { var iv = set.intervals[0]; x0 = isFinite(iv.lo) ? iv.lo : (isFinite(iv.hi) ? iv.hi : null); }
    }
    var letter = (T.variables && T.variables[0]) || P.variable || 'x';
    var kindText = function (q) { return q === 0 ? '' : q === 1 ? '*' + letter : '*' + letter + '^' + q; };
    var withTerm = function (t, k, q) { return splice(t.start, t.end, (signOf(t) ? '+ ' : '') + '(' + fmtNum(k) + ')' + kindText(q)); };
    var numberSpan = function (t) {
      var b = bodyStart(t), m = /^\(?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?\)?/.exec(norm.slice(b, t.end));
      if (!m || !/^\s*(?:\*?\s*[a-z](?:\^\d+)?)?$/.test(norm.slice(b + m[0].length, t.end))) return null;   // 5 * 4, x·3: the whole term
      return { start: b, end: b + m[0].length };
    };
    // every term that could be fixed on its own, then the one whose fix is the plainest number (a whole number
    // before a fraction, a small bottom before a big one), the leftmost when they tie
    var found = [];
    var plainness = function (k) { var f = fmtNum(k), q = f.indexOf('/'); return q < 0 ? 0 : (Number(f.slice(q + 1)) <= 4 ? 1 : 2); };
    // when two fixes are as plain, the one on the side the student worked on (2x + 3 = 14 from 2(x + 3) = 14: the 3)
    var kept = [false, false];
    try {
      var Ap = parseLine(prevText == null ? P.body : prevText), Wp = parseLine(norm);
      if (ref.kind === 'statement' && !Ap.error && Ap.kind === 'statement' && !Ap.special && Ap.parts.length === 1 && Ap.parts[0].sides.length === 2 &&
          !Wp.error && Wp.kind === 'statement' && !Wp.special && Wp.parts.length === 1 && Wp.parts[0].sides.length === 2) {
        var pz = Ap.parts[0].sides, wz = Wp.parts[0].sides;
        kept = [sameExpr(wz[0], pz[0]) || sameExpr(wz[0], pz[1]), sameExpr(wz[1], pz[1]) || sameExpr(wz[1], pz[0])];
      }
    } catch (e7) { kept = [false, false]; }
    var spanFor = function (t, level) {
      if (level === 'number') { var ns = numberSpan(t); return ns ? { level: 'number', start: ns.start, end: ns.end, text: norm } : { level: 'term', start: t.start, end: t.end, text: norm }; }
      return { level: level, start: t.start, end: t.end, text: norm };
    };
    // when two fixes are as plain, the number the student worked out is the slip, not a term carried over unchanged
    // from the line before (the 2x in "2x = 20" after "2x + 6 = 14") and not a bare letter, which has no written
    // number to be wrong (the x in "x = 9" after "x + 3 = 6"). Except when two or more terms sit where they were,
    // scaled by one factor (x + 6 = 7 from 2x + 6 = 14): the student divided those, and the slip is a term they did not.
    var prevLoose = [], ratioAt = [], scaledBy = null;
    if (PT && PT.ok) {
      var aligned = PT.sides.length === sides.length, seenRatio = {};
      for (s = 0; s < PT.sides.length; s++) {
        var pu = PT.sides[s].terms.filter(function (u) { return !u.group; }), lu = aligned ? sides[s].terms.filter(function (u) { return !u.group; }) : [];
        prevLoose = prevLoose.concat(pu);
        if (lu.length !== pu.length) { aligned = false; continue; }
        for (i = 0; i < lu.length; i++) {
          var rq = lu[i].like === pu[i].like && pu[i].coef.n !== 0 ? fmtNum((lu[i].coef.n * pu[i].coef.d) / (lu[i].coef.d * pu[i].coef.n)) : null;
          ratioAt.push(rq);
          if (rq !== null && rq !== '1' && seenRatio[rq]) scaledBy = rq;
          if (rq !== null) seenRatio[rq] = true;
        }
      }
      if (!aligned) scaledBy = null;
    }
    var unchanged = function (t) { return prevLoose.some(function (u) { return u.like === t.like && u.coef.n * t.coef.d === t.coef.n * u.coef.d; }); };
    var worked = function (t, j) {   // the tie-break above as a score: 1 for a term that is not where the slip is
      if (scaledBy !== null) return ratioAt[j] === scaledBy ? 3 : 0;   // a term scaled as the right step scales it (term A, Simplify review K14 part 4: S22)
      return (unchanged(t) ? 1 : 0) + (numberSpan(t) ? 0 : 1);
    };
    for (i = 0; i < loose.length; i++) {
      t = loose[i].t; s = loose[i].s;
      var zeroed = splice(t.start, t.end, signOf(t) ? '+ 0' : '0');
      if (fits(zeroed)) { found.push({ span: spanFor(t, 'term'), score: kept[s] ? 0.5 : 0, at: t.start }); continue; }   // an extra term
      // a ± forgotten after a square root (x = 7 from x² = 49, x - 3 = 5 from (x - 3)² = 25): the number as written
      // with ± in front fits, so the slip is that number, or the + or - written where the ± should be, never the
      // letter, whose only fix would change its power (x²/7 = 7)
      if (ref.kind === 'statement' && !t.variable) {
        var sgm = signOf(t), pm = splice(t.start, t.end, (sgm ? '± ' : '±') + norm.slice(bodyStart(t), t.end));
        if (fits(pm)) {
          found.push({ span: sgm ? { level: 'sign', start: t.start, end: t.start + 1, text: norm } : spanFor(t, 'number'), score: (kept[s] ? 0.5 : 0) + worked(t, i), at: t.start });
          continue;
        }
      }
      var need = null;   // what the term should be: k·x^q
      try {
        if (ref.kind === 'expr') {
          var rest = parseExpr(zeroed), diff = rest.error ? null : exprPoly(parseExpr('(' + ref.expr.text + ') - (' + rest.text + ')'));
          if (diff) {
            var nz = [];
            for (var d = 0; d < diff.length; d++) if (!near(diff[d], 0, 1e-9)) nz.push(d);
            if (nz.length === 1 && fits(withTerm(t, diff[nz[0]], nz[0]))) need = { k: diff[nz[0]], q: nz[0] };
          }
        } else if (x0 === null && degenerate && refGap !== null) {
          // no number solves the reference (or every number does): the term must bring the gap between the sides
          // back to the reference's gap, which only a plain number can do once the x terms cancel
          var Zg = parseLine(zeroed), g0 = Zg.error || Zg.kind !== 'statement' || Zg.special ? null : gapOf(Zg);
          if (g0 !== null) {
            var targets = [refGap, -refGap];
            for (var gi = 0; gi < targets.length && !need; gi++) {
              var kg = (targets[gi] - g0) * (s === 0 ? 1 : -1);
              if (isFinite(kg) && fits(withTerm(t, kg, 0))) need = { k: kg, q: 0 };
            }
          }
        } else if (x0 !== null) {
          var Z = parseLine(zeroed);
          if (!Z.error && Z.kind === 'statement' && !Z.special && Z.parts.length === 1 && Z.parts[0].sides.length === 2) {
            var r0 = evalAt(Z.parts[0].sides[0], x0) - evalAt(Z.parts[0].sides[1], x0), sgn = s === 0 ? 1 : -1;
            var tried = [t.power].concat([0, 1, 2].filter(function (q) { return q !== t.power; }));
            for (var qi = 0; qi < tried.length && !need; qi++) {
              var q = tried[qi], base = Math.pow(x0, q);
              if (!isFinite(r0) || near(base, 0, 1e-12)) continue;
              var k = -r0 / (sgn * base);
              if (isFinite(k) && fits(withTerm(t, k, q))) need = { k: k, q: q };
            }
          }
        }
      } catch (e1) { need = null; }
      if (need) {
        var signed = t.coef.n / t.coef.d, flips = need.q === t.power && (need.k < 0) !== (signed < 0) ? 0.25 : 0;
        // fromNowhere breaks a tie only: a fix whose size the line before never had (−3x − 4 + 2x = 10 from −3(x − 4) + 2x = 10:
        // 5x for −3x would fit, but 5 comes from nowhere; 12 for −4 is −3 times −4) is the less likely slip
        var nsp = spanFor(t, need.q === t.power ? 'number' : 'term');
        // a fix that only turns the number's sign (−8 for 8, when the sign loop above left the term alone): the signed
        // number is marked (−8), never the bare 8 or a lone sign (Simplify review K14, part 4)
        if (need.q === t.power && signOf(t) === '-' && nsp.level === 'number' && near(need.k, -signed, 1e-9)) nsp = { level: 'number', start: t.start, end: nsp.end, text: norm };
        found.push({ span: nsp, score: plainness(need.k) + (need.q === t.power ? 0 : 3) + (kept[s] ? 0.5 : 0) + flips + worked(t, i), at: t.start, kindChange: need.q !== t.power,
          fromNowhere: known && need.q === t.power && !known[fmtNum(Math.abs(need.k))] ? 1 : 0 });
      }
    }
    // terms: a run of 2 to 4 neighbouring terms with every sign flipped (a minus that should have reached them all)
    var termsRun = function () {
      for (var s2 = 0; s2 < sides.length; s2++) {
        var list = sides[s2].terms.filter(function (u) { return !u.group; });
        for (var len = 2; len <= 4; len++) {
          for (var i2 = 0; i2 + len <= list.length; i2++) {
            var run = list.slice(i2, i2 + len), text = norm, j;
            for (j = run.length - 1; j >= 0; j--) {
              var u = run[j], sgu = signOf(u), bu = norm.slice(bodyStart(u), u.end);
              text = text.slice(0, u.start) + (sgu ? (sgu === '+' ? '-' : '+') + ' ' + bu : '-' + bu) + text.slice(u.end);
            }
            if (fits(text)) return { level: 'terms', start: run[0].start, end: run[run.length - 1].end, text: norm };
          }
        }
      }
      return null;
    };
    if (found.length) {
      // a fix whose size the line before never had also outweighs a flipped sign (S02: 4x − 4 − 2x + 3 = 0 from
      // 4(x − 1) − 2(x + 3) = 0: + 3 for − 6 is a size the line before had, − 4 for − 13 is not; Simplify review K14)
      var fnw = function (a) { return a.score + (a.fromNowhere ? 0.5 : 0); };
      found.sort(function (a, b) { return fnw(a) - fnw(b) || a.score - b.score || a.at - b.at; });
      // a term whose only fix changes its kind (− 6x to + 8 in 5x² − 6x − 3 − x² − 3x − 4) is a strange slip: when a run
      // of flipped signs fits (the minus in front of the parentheses that did not reach − 3x − 4), the run is the mark
      if (found[0].kindChange) { var runFirst = termsRun(); if (runFirst) return runFirst; }
      return found[0].span;
    }
    var runLast = termsRun();
    if (runLast) return runLast;
    return sideLevel(P, prevText, norm, T) || whole;
  }
  // side: in an equation or inequality, the side that changed when the other one is as it was in the line before
  function sideLevel(P, prevText, norm, T) {
    if (!P || P.kind !== 'statement') return null;
    try {
      if (!T) { T = writtenTerms(norm); if (!T || !T.ok || T.normalized !== norm) return null; }
      if (T.kind === 'expr' || T.sides.length !== 2) return null;
      var A = parseLine(prevText == null ? P.body : prevText);
      if (A.error || A.kind !== 'statement' || A.special || A.parts.length !== 1 || A.parts[0].sides.length !== 2) return null;
      var W = parseLine(norm);
      if (W.error || W.kind !== 'statement' || W.special || W.parts.length !== 1) return null;
      var ps = A.parts[0].sides, ws = W.parts[0].sides, same = function (a, b) { try { return sameExpr(a, b); } catch (e) { return false; } };
      var keep = [same(ws[0], ps[0]) || same(ws[0], ps[1]), same(ws[1], ps[1]) || same(ws[1], ps[0])];
      if (keep[0] && !keep[1]) return { level: 'side', start: T.sides[1].start, end: T.sides[1].end, text: norm };
      if (keep[1] && !keep[0]) return { level: 'side', start: T.sides[0].start, end: T.sides[0].end, text: norm };
    } catch (e) { return null; }
    return null;
  }

  // ------------------------------------------------- equations with more than one letter (Algebra 1 plan, Part 3, extension 1)
  // Read: "Solve 3x + y = 12 for x", "Solve for x: 3x + y = 12", "Rewrite A = lw for w", "Solve ax + b = c for x", the
  // Spanish "Resuelve 3x + y = 12 para x" / "Despeja x en 3x + y = 12", "Write an inequality: 2x + 3y ≤ 30" (the hidden
  // target of a story: no letter to solve for, any line that says the same is the answer), and a bare two-letter
  // equation with one letter alone on a side (y = 2x + 1, also "Graph y = 2x + 1"), read as solved for that letter.
  // A problem object of kind 'literal':
  //   target   the letter to solve for (null for "Write an inequality / an equation: …")
  //   letters  every letter; others: the letters that stand for numbers; variable: the target (or the first letter)
  //   stmt     the statement as written (letters next to each other are a product: lw is l·w)
  //   draws    the values for the other letters every line is checked with (seeded by the problem, so the same
  //            problem always gets the same draws)
  //   answerText  the solved form ("x = (12 − y)/3", "w = a/l") or, with no target, the statement itself
  //   line     for y = mx + b with numbers (Part 4's grid): { y, x, slope, intercept }
  // Every line is checked by substitution: for each draw the line before and the written line become one-letter
  // statements in the target, and they must have the same solutions (sameSet) at every draw. Slips are named by the
  // one-letter detectors (mistakeRules) on the substituted lines, kept only when every draw names them. "x = <the other
  // letters>" is finished; a line with the target on both sides is not, and neither is one that divides by an
  // expression that can be 0 while the problem still has an answer (x = 12/y − 1/3 for xy + … : the case y = 0 is lost).
  var ML_VALUES = [2, 3, 5, 7, -2, -3, 4, -4, 6, -5, 9, -7, 0.5, 1.5, -0.5, 8, 11, -6, 10, -9];
  var ML_DRAWS = 5, ML_TRIES = 40;
  var ML_VERBS = '(?:solve|resuelve|resolver|rewrite|reescribe|reescribir|despeja|despejar|isolate|a[ií]sla|aislar)';
  var ML_FOR_FIRST = new RegExp('^\\s*' + ML_VERBS + '\\s+(?:for|para)\\s+([a-z])\\s*[:,.]?\\s+(.+?)\\s*\\.?\\s*$', 'i');
  var ML_DESPEJA = /^\s*(?:despeja|despejar|isolate|a[ií]sla|aislar)\s+(?:la\s+|the\s+)?([a-z])\s*(?:\ben\b|\bde\b|\bin\b|\bfrom\b|:|,)\s*(.+?)\s*\.?\s*$/i;
  // "Halla x: 2x + 3 = 11", "Encuentra x en …", "Calcula x: …": a letter named, then the equation; read only when the
  // equation has that letter alone (as Solve), so "Calcula …" stays an Evaluate verb elsewhere
  var ML_FIND = /^\s*(?:halla|hallar|encuentra|encontrar|calcula|calcular)\s+(?:la\s+)?([a-z])\s*(?:\ben\b|:)\s*(.+?)\s*\.?\s*$/i;
  var ML_FOR_LAST = new RegExp('^\\s*' + ML_VERBS + '\\s+(?:the\\s+(?:formula|equation)\\s+|la\\s+(?:f[oó]rmula|ecuaci[oó]n)\\s+)?(.+?)\\s*,?\\s+(?:for|para(?:\\s+(?:despejar|resolver))?)\\s+([a-z])(?:\\s+in\\s+terms\\s+of\\s+[a-z ,]+?|\\s+en\\s+t[eé]rminos\\s+de\\s+[a-z ,]+?)?\\s*\\.?\\s*$', 'i');
  var ML_WRITE = /^\s*(?:write|escribe|escribir)\s+(?:an?|una|the|la)\s+(?:linear\s+)?(inequality|desigualdad|inecuaci[oó]n|equation|ecuaci[oó]n)(?:\s+lineal)?\s*[:,]\s*(.+?)\s*\.?\s*$/i;
  var ML_GRAPH = /^\s*(?:graph|grafica|graficar|sketch|plot)\s+(.+?)\s*\.?\s*$/i;

  // letters next to each other are a product (lw, bh, 2ab): a * between them, except inside sqrt(, abs(, pi and the
  // words "and" / "or" that join two statements. A product right after "/" stays in the bottom (V/lw is V/(lw), as
  // s/2p is s/(2p)), unless a power or a group follows it.
  function mlJoin(s) {
    return s.replace(/sqrt\(/g, '§(').replace(/abs\(/g, '¤(').replace(/(^|[^a-z])pi(?![a-z])/g, '$1¶')
      .replace(/\s(and|or)\s/g, function (m, w) { return w === 'and' ? ' ‹ ' : ' › '; })
      .replace(/\/\s*(\d+(?:\.\d+)?)?([a-z]{2,})(?![a-z(^\d.])/g, '/($1$2)')
      .replace(/([a-z])(?=[a-z])/g, '$1*').replace(/§\(/g, 'sqrt(').replace(/¤\(/g, 'abs(').replace(/¶/g, 'pi')
      .replace(/ ‹ /g, ' and ').replace(/ › /g, ' or ');
  }
  // a seeded generator (plain ES5): the same problem text always gets the same draws
  function mlRng(seed) {
    var x = 7;
    for (var i = 0; i < seed.length; i++) x = (x * 31 + seed.charCodeAt(i)) % 2147483647;
    return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  }
  function mlListText(names) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }
  // a node with the named letters replaced by numbers
  function mlNodeAt(node, names, vals) {
    return node.transform(function (n) {
      if (!n.isSymbolNode) return n;
      var k = names.indexOf(n.name);
      return k < 0 ? n : new math.ParenthesisNode(new math.ConstantNode(vals[k]));
    });
  }
  // the statement with the other letters replaced by a draw's numbers: a one-letter (or number-only) statement
  function mlSubst(L, names, vals, dv) {
    if (!L || L.special) return L;
    var parts = [];
    for (var p = 0; p < L.parts.length; p++) {
      var ch = L.parts[p], bits = [];
      for (var s = 0; s < ch.sides.length; s++) {
        bits.push('(' + mlNodeAt(ch.sides[s].node, names, vals).toString() + ')');
        if (s < ch.ops.length) bits.push(ch.ops[s]);
      }
      parts.push(bits.join(' '));
    }
    var out = parseNormalized(normalize(parts.join(L.conn === 'and' ? ' and ' : ' or ')), dv);
    return out.error ? null : out;
  }
  // every side of a substituted statement has a value (no division by 0 at this draw)
  function mlDefined(S1) {
    if (!S1 || S1.special) return !!S1;
    for (var p = 0; p < S1.parts.length; p++) {
      for (var s = 0; s < S1.parts[p].sides.length; s++) {
        var sd = S1.parts[p].sides[s];
        if (!isFinite(evalAt(sd, 0.731)) && !isFinite(evalAt(sd, -1.913))) return false;
      }
    }
    return true;
  }
  // the degree of a one-letter equation or inequality (1 for a line, 0 when the letter cancelled); null when it isn't a polynomial
  function mlDegree(S1) {
    if (!S1 || S1.special || S1.parts.length !== 1 || S1.parts[0].ops.length !== 1) return null;
    var ch = S1.parts[0], ex = parseExpr('(' + ch.sides[0].node.toString() + ') - (' + ch.sides[1].node.toString() + ')');
    if (ex.error) return null;
    var pc = exprPoly(ex);
    return pc ? pc.length - 1 : null;
  }
  function mlParseLine(raw, P) {
    var s = normalize(raw);
    if (!s) return { kind: 'empty' };
    var r = parseNormalized(s, P.variable, P.letters);
    if (!r.error && r.special) { r.normalized = s; return r; }
    var joined = mlJoin(s);
    if (joined !== s || r.error) { var r2 = parseNormalized(joined, P.variable, P.letters); if (!r2.error || r.error) r = r2; }
    if (!r.error) r.normalized = joined;
    return r;
  }
  function mlPretty(text) {
    return String(text).replace(/\s*\*\s*/g, '*').replace(/(\d|\))\*(?=[a-z(])/g, '$1').replace(/([a-z])\*(?=[a-z(])/g, '$1')
      .replace(/\*/g, ' · ').replace(/\s*\/\s*/g, '/').replace(/(^|[(\s])-(?=[\da-z(])/g, '$1−').replace(/\s-\s/g, ' − ')
      .replace(/\s*\^\s*/g, '^').replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\s+/g, ' ').trim();
  }
  function mlSimplify(text) {
    try { return math.simplify(text).toString(); } catch (e) { return null; }
  }
  // multiplied out and collected when that keeps whole numbers (3(1 + y) − 3y is 3), else simplified as it is
  function mlClean(text) {
    try { var r = math.rationalize(text).toString(); if (!/\d\.\d|e-/.test(r)) return mlSimplify(r) || r; } catch (e) { /* not a rational expression */ }
    return mlSimplify(text);
  }
  // the rational form with whole numbers only, or null
  function mlRational(text) {
    try { var r = math.rationalize(text).toString(); return /\d\.\d|e-/.test(r) ? null : (mlSimplify(r) || r); } catch (e) { return null; }
  }
  function mlIsSum(text) { var ex = parseExpr(text); return !ex.error && isSum(ex.node); }
  // a denominator needs parentheses unless it is one letter or one number (v/(lw), c/(a + b), 12/3)
  function mlNeedsParens(text) { var ex = parseExpr(text); if (ex.error) return true; var n = strip(ex.node); return !(n.isSymbolNode || (n.isConstantNode && n.value >= 0)); }
  // a numerator with a group left (2(x + 1) + 3) is multiplied out when that gives whole numbers (2x + 5)
  function mlExpand(text) {
    if (text === null || !/\(/.test(text)) return text;
    try { var r = math.rationalize(text).toString(); return /\d\.\d/.test(r) ? text : (mlSimplify(r) || r); } catch (e) { return text; }
  }
  // the coefficient of v and the rest, for a statement that is linear in v: f = (left) − (right) = coef·v + rest
  function mlLinear(L, v) {
    var ch = L.parts[0];
    var f = '(' + ch.sides[0].node.toString() + ') - (' + ch.sides[1].node.toString() + ')';
    var ex = parseExpr(f);
    if (ex.error) return null;
    var at = function (val) { return mlNodeAt(ex.node, [v], [val]).toString(); };
    var rest0 = at(0), coef0 = '(' + at(1) + ') - (' + at(0) + ')', rest = null, coef = null, scale = 1;
    // fractions in front ((1/2)bh, x/2): both sides times the smallest whole number that clears them, as a student would
    for (var D = 1; D <= 12 && rest === null; D++) {
      var rr = mlRational(D === 1 ? rest0 : D + ' * (' + rest0 + ')'), cc = mlRational(D === 1 ? coef0 : D + ' * (' + coef0 + ')');
      if (rr !== null && cc !== null) { rest = rr; coef = cc; scale = D; }
    }
    if (rest === null) { rest = mlClean(rest0); coef = mlClean(coef0); }
    if (rest === null || coef === null) return null;
    // linear in v: f(2) − f(0) = 2·coef at every draw of the other letters (checked by value)
    var chk = parseExpr(scale + ' * ((' + at(2) + ') - (' + at(0) + ')) - 2 * (' + coef + ')');
    if (chk.error) return null;
    var others = chk.vars, pts = [[1.37, -2.11, 3.73, 0.59], [-0.83, 2.29, -4.17, 1.61]];
    for (var q = 0; q < pts.length; q++) {
      var scope = {};
      for (var i = 0; i < others.length; i++) scope[others[i]] = pts[q][i % 4] + i * 0.113;
      var val;
      try { val = chk.compiled.evaluate(scope); } catch (e) { return null; }
      if (typeof val !== 'number' || !near(val, 0, 1e-7 * Math.max(1, Math.abs(val)))) return null;
    }
    return { coef: coef, rest: rest };
  }
  // the solved form v (op) <expression in the other letters>; null when v isn't linear, or the coefficient of v has a
  // letter in an inequality (its sign would decide the direction)
  function mlSolved(L, v) {
    var op = L.parts[0].ops[0], lin = mlLinear(L, v);
    if (!lin) return null;
    var cex = parseExpr(lin.coef);
    if (cex.error) return null;
    var c = null;
    if (!cex.vars.length) { c = evalAt(cex, 0); if (!isFinite(c) || near(c, 0, 1e-12)) return null; }
    else if (op !== '=') return null;
    var num = mlExpand(mlSimplify('-(' + lin.rest + ')')), coefText = lin.coef;
    if (num === null) return null;
    // a letter coefficient written with a minus in front (−l from A = lw): both signs change, so w = a/l
    if (c === null && /^-/.test(coefText)) { coefText = mlSimplify('-(' + coefText + ')'); num = mlSimplify('-(' + num + ')'); if (coefText === null || num === null) return null; }
    var expr;
    if (c !== null && near(c, 1, 1e-12)) expr = num;
    else if (c !== null && near(c, -1, 1e-12)) expr = mlSimplify('-(' + num + ')');
    else {
      var cText = c !== null ? fmtNum(c) : coefText;
      if (c !== null && c < 0) { num = mlSimplify('-(' + num + ')'); cText = fmtNum(-c); }
      var numP = mlIsSum(num) ? '(' + num + ')' : num, frac = /^(\d+)\/(\d+)$/.exec(cText);
      // a fraction in front (2/3 or 1/2): times its flip, x = 3(4 − y)/2, x = 2(4 − y)
      if (frac) expr = frac[2] + (mlIsSum(num) ? numP : ' * ' + num) + (frac[1] === '1' ? '' : ' / ' + frac[1]);
      else expr = numP + ' / ' + (mlNeedsParens(cText) ? '(' + cText + ')' : cText);
    }
    // a letter in the bottom of the coefficient (x/y = 3): x = 3y, not 3/(1/y)
    if (c === null && /\//.test(coefText)) { var one = mlRational('(' + num + ') / (' + coefText + ')'); if (one !== null) expr = one; }
    if (expr === null) return null;
    var flipped = { '<': '>', '<=': '>=', '>': '<', '>=': '<=', '=': '=' };
    var opOut = c !== null && c < 0 ? flipped[op] : op;
    var sign = { '<': ' < ', '<=': ' ≤ ', '>': ' > ', '>=': ' ≥ ', '=': ' = ' }[opOut];
    return { op: opOut, expr: expr, num: num, coef: c !== null ? fmtNum(Math.abs(c)) : coefText, coefIsLetter: c === null, text: v + sign + mlPretty(expr) };
  }
  // the draws: distinct values within a draw, a value a letter already had in an earlier draw avoided (so no draw
  // repeats and each letter takes several values), and a negative value for each letter in the last draws when it has
  // had none yet (so a line true only for positive values, like 17 − 3|x|, is caught)
  function mlDraws(L, v, names, seed) {
    var rnd = mlRng(seed), draws = [], nonlinear = false, had = names.map(function () { return {}; }), keys = {};
    for (var t = 0; t < ML_TRIES && draws.length < ML_DRAWS; t++) {
      var vals = [], used = {};
      for (var i = 0; i < names.length; i++) {
        var val, guard = 0, needNeg = draws.length >= ML_DRAWS - 2 && !had[i].neg;
        do { val = ML_VALUES[Math.floor(rnd() * ML_VALUES.length)]; guard++; } while ((used[val] || (guard < 20 && had[i][val]) || (guard < 30 && needNeg && val > 0)) && guard < 40);
        used[val] = true; vals.push(val);
      }
      if (keys[vals.join()]) continue;
      var S1 = mlSubst(L, names, vals, v);
      if (!S1 || S1.special || !mlDefined(S1)) continue;
      var deg = mlDegree(S1);
      if (deg === null) continue;
      if (deg >= 2) { nonlinear = true; continue; }
      if (deg === 0) continue;
      draws.push({ names: names, vals: vals });
      keys[vals.join()] = true;
      for (var h = 0; h < vals.length; h++) { had[h][vals[h]] = true; if (vals[h] < 0) had[h].neg = true; }
    }
    return { draws: draws, nonlinear: nonlinear };
  }
  // the letter alone on one side, with no copy of it on the other side, or null
  function mlIsolatedIn(L) {
    var ch = L.parts[0];
    for (var k = 0; k < 2; k++) {
      var n = strip(ch.sides[k].node);
      if (n.isSymbolNode && /^[a-z]$/.test(n.name) && ch.sides[1 - k].vars.indexOf(n.name) < 0) return { name: n.name, side: k };
    }
    return null;
  }
  // the words of the instruction around the equation ("in", "when", "given", "using", "the area formula", "to solve",
  // the Spanish "en", "cuando", "la fórmula del área"): a word of two or more letters followed by a space and more of
  // the problem at the start, or after the math at the end, is the instruction, never letters multiplied together
  // (sqrt, abs and pi are math). "in terms of y:" before the equation goes too.
  var ML_MATH_WORD = /^(?:sqrt|abs|pi)$/i;
  var ML_LEAD_WORD = /^(?:in|when|given|using|if|where|with|en|cuando|si|dado|dada|usando|donde|con)$/i;
  function mlInstructionTrim(body) {
    var s = String(body).replace(/^\s*(?:in\s+terms\s+of|en\s+t[eé]rminos\s+de)\s+[a-z](?:\s*(?:,|and|y)\s*[a-z])*\s*[:,]\s*/i, '');
    var m;
    // before a minus sign only a known instruction word goes ("when −2x + 3y = 6"; "bx − 5 = n" is math)
    while ((m = /^\s*([a-záéíóúñ]{2,})\s+(?=[a-záéíóúñ0-9(]|([-−]))/i.exec(s)) && !ML_MATH_WORD.test(m[1]) && (!m[2] || ML_LEAD_WORD.test(m[1]))) s = s.slice(m[0].length);
    while ((m = /([a-záéíóúñ0-9)])\s+([a-záéíóúñ]{2,})\s*$/i.exec(s)) && !ML_MATH_WORD.test(m[2])) s = s.slice(0, m.index + 1);
    return s.replace(/^\s*[:,]\s*/, '').trim();
  }
  // a letter written both as a capital and as a small letter (A and a in A = (1/2)h(a + b)): the engine reads letters
  // without case, so the two would become one; such a formula is refused with a reason, never guessed
  function mlCaseClash(body) {
    var s = String(body).replace(/sqrt|abs|pi/gi, ' '), seen = {};
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (!/[a-z]/i.test(ch)) continue;
      var lo = ch.toLowerCase();
      if (seen[lo] && seen[lo] !== ch) return { u: lo.toUpperCase(), l: lo };
      seen[lo] = ch;
    }
    return null;
  }
  function readLiteral(raw) {
    var text0 = String(raw == null ? '' : raw).trim();
    if (!text0) return null;
    var m, target = null, body = null, write = false, graph = false, oneLetter = false, findOnly = false;
    if ((m = ML_FOR_FIRST.exec(text0))) { target = m[1].toLowerCase(); body = m[2]; }
    else if ((m = ML_DESPEJA.exec(text0))) { target = m[1].toLowerCase(); body = m[2]; oneLetter = true; }
    else if ((m = ML_FIND.exec(text0))) { target = m[1].toLowerCase(); body = m[2]; oneLetter = findOnly = true; }
    else if ((m = ML_FOR_LAST.exec(text0))) { target = m[2].toLowerCase(); body = m[1]; }
    else if ((m = ML_WRITE.exec(text0))) { body = m[2]; write = true; }
    else if ((m = ML_GRAPH.exec(text0))) { body = m[1]; graph = true; }
    else if (!/^[a-záéíóúñ]{2,}/i.test(text0)) body = text0;   // no verb: a bare equation
    else return null;
    if (body && (target || write || graph)) body = mlInstructionTrim(body);
    var s = body ? normalize(body) : '';
    if (!s || !HAS_COMP.test(s) || SPECIAL_NONE.test(s) || SPECIAL_ALL.test(s)) return null;
    // words still left between the letters ("Solve for w in a rectangle: A = lw"): not read, so never guessed
    if (/[a-z]\s+[a-z\d(]/.test(s.replace(/\s(?:and|or)\s/g, ' + '))) return null;
    var joined = mlJoin(s), L = parseNormalized(joined);
    // "Despeja x en 2x + 3 = 11" (or "Halla x: …"): the named letter is the only one, so it is a plain Solve problem
    if (oneLetter && !L.error && L.kind === 'statement' && L.vars.length === 1 && L.vars[0] === target) {
      var PS = analyzeProblem('Solve ' + body);
      if (PS && PS.ok) PS.raw = raw;
      return PS && PS.ok ? PS : null;
    }
    if (findOnly) return null;
    if (L.error || L.kind !== 'statement' || L.special || hasNeq(L) || L.parts.length !== 1 || L.parts[0].ops.length !== 1) return null;
    if (L.vars.length < 2) return null;
    var clash = mlCaseClash(body);
    if (clash) return withMsg({ ok: false, error: 'literal-case' }, 'problem-literal-case', clash);
    var letters = L.vars.slice().sort(), op = L.parts[0].ops[0], iso = mlIsolatedIn(L);
    if (target && letters.indexOf(target) < 0) return null;
    if (!target && !write) {
      // a bare equation (or "Graph y = 2x + 1"): the letter alone on one side is the one it is solved for
      if (!iso || op !== '=') return null;
      target = iso.name;
    }
    L.normalized = joined;
    var v = target || letters[0], others = letters.filter(function (x) { return x !== v; });
    var dr = mlDraws(L, v, others, joined + '|' + v);
    var refuse = function (key) { return withMsg({ ok: false, error: key.replace('problem-', '') }, key, { v: v }); };
    if (dr.nonlinear && target) return refuse('problem-literal-nonlinear');
    if (dr.draws.length < 2) return target ? refuse('problem-literal-degenerate') : null;
    var solved = target ? mlSolved(L, target) : null;
    if (target && !solved) return refuse(op === '=' ? 'problem-literal-nonlinear' : 'problem-literal-ineq-letter');
    var P = {
      ok: true, raw: text0, body: body.trim(), normalized: joined, kind: 'literal', verb: write ? 'write' : 'solve',
      topic: 'literal', variable: v, target: target, letters: letters, others: others, stmt: L, draws: dr.draws,
      inequality: op !== '=', graph: graph, answerText: solved ? solved.text : mlPretty(joined)
    };
    if (solved) P.solved = solved;
    // y = mx + b with numbers: its slope and intercept, for Part 4's grid
    if (target && iso && iso.name === target && op === '=' && others.length === 1) {
      var ex = parseExpr(L.parts[0].sides[1 - iso.side].node.toString());
      if (!ex.error) {
        var pc = fitPoly(function (x) { return evalAt(ex, x); }, 1);
        if (pc && pc.length <= 2) P.line = { y: target, x: others[0], slope: pc.length === 2 ? pc[1] : 0, intercept: pc[0] || 0 };
      }
    }
    return P;
  }
  // the draws at which both statements have a value everywhere (a draw that makes a denominator 0 is skipped)
  function mlPairs(P, prev, W) {
    var out = [];
    for (var d = 0; d < P.draws.length; d++) {
      var dr = P.draws[d], A = mlSubst(prev, dr.names, dr.vals, P.variable), B = mlSubst(W, dr.names, dr.vals, P.variable);
      if (!A || !B) return null;
      if (!mlDefined(A) || !mlDefined(B)) continue;
      out.push({ A: A, B: B });
    }
    return out.length >= 2 ? out : null;
  }
  // "divided only one term" on the other side (3x = 12 − y written as x = 12 − y/3, or as x = 4 − y): the line before
  // is the target times something equal to a sum, and the line is the target alone equal to that sum with one term
  // divided, or every term but one; an equation only. A slip the substituted lines can't show (there the sum is one number).
  function mlDividePart(P, prev, W) {
    if (prev.special || W.special || prev.parts.length !== 1 || W.parts.length !== 1 || prev.parts[0].ops[0] !== '=' || W.parts[0].ops[0] !== '=') return false;
    var v = P.target, wi = mlIsolatedIn(W);
    if (!v || !wi || wi.name !== v) return false;
    var ch = prev.parts[0];
    var hasV = function (n) { var f = false; n.traverse(function (q) { if (q.isSymbolNode && q.name === v) f = true; }); return f; };
    for (var s = 0; s < 2; s++) {
      if (ch.sides[s].vars.indexOf(v) < 0 || ch.sides[1 - s].vars.indexOf(v) >= 0) continue;
      // the target's term with other terms beside it (3x + y = 12 written as x = 12 − y/3): those terms moved across first
      var own = signedTerms(ch.sides[s].node), vt = own.filter(function (u) { return hasV(u.node); });
      if (vt.length !== 1) continue;
      var k = '(' + (vt[0].sign < 0 ? '-' : '') + '(' + mlNodeAt(vt[0].node, [v], [1]).toString() + '))', terms = signedTerms(ch.sides[1 - s].node);
      own.forEach(function (u) { if (u !== vt[0]) terms.push({ sign: -u.sign, node: u.node }); });
      if (terms.length < 2) continue;
      for (var i = 0; i < terms.length; i++) {
        for (var one = 0; one < 2; one++) {
          var text = v + ' = ' + terms.map(function (u, j) { return (j === i) === !one ? '(' + signedStr(u) + ')/' + k : signedStr(u); }).join(' + ');
          var C = parseNormalized(normalize(text));
          if (!C.error && C.kind === 'statement' && mlAgree(P, C, W) === 'ok') return true;
        }
      }
    }
    return false;
  }
  function mlSignSwap(P, W) {
    var ch = P.stmt.parts[0], op = ch.ops[0], a = '(' + ch.sides[0].node.toString() + ')', b = '(' + ch.sides[1].node.toString() + ')';
    var flip = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }, strict = { '<': '<=', '<=': '<', '>': '>=', '>=': '>' };
    return [flip[op], strict[op], flip[strict[op]]].some(function (o) {
      var C = parseNormalized(a + ' ' + o + ' ' + b);
      return !C.error && C.kind === 'statement' && mlAgree(P, C, W) === 'ok';
    });
  }
  // tags the one-letter detectors give on the substituted lines, kept only when every draw names them
  function mlTags(P, prev, W) {
    var dp = false;
    try { dp = mlDividePart(P, prev, W); } catch (e0) { dp = false; }
    if (dp) return ['divide-one-term'];
    var pairs = mlPairs(P, prev, W), tags = null;
    if (!pairs) return [];
    for (var d = 0; d < pairs.length; d++) {
      var got = [];
      if (pairs[d].A.special || pairs[d].B.special) return [];
      try { got = mistakeRules({ kind: 'statement' }, pairs[d].A, pairs[d].B); } catch (e) { got = []; }
      tags = tags === null ? got : tags.filter(function (t) { return got.indexOf(t) >= 0; });
      if (!tags.length) return [];
    }
    return tags || [];
  }
  // does W say the same as prev at every draw? 'ok' | 'wrong' | 'side' (a true line with no letter in it)
  function mlAgree(P, prev, W) {
    if (!W.special && W.vars.length === 0) {
      var allTrue = false;
      try { allTrue = stmtTruth(W, 0) === true; } catch (e0) { allTrue = false; }
      if (allTrue) return 'side';
    }
    var pairs = mlPairs(P, prev, W);
    if (!pairs) return 'wrong';
    for (var d = 0; d < pairs.length; d++) {
      var same;
      try { same = sameSet(pairs[d].A, pairs[d].B); } catch (e) { same = false; }
      if (!same) return 'wrong';
    }
    return 'ok';
  }
  // the problem's coefficient of the target at a point of the other letters (0: the problem has no single answer there)
  function mlCoefAt(P, names, vals) {
    var lin = mlLinear(P.stmt, P.target);
    if (!lin) return NaN;
    var ex = parseExpr(lin.coef);
    if (ex.error) return NaN;
    var scope = {};
    for (var i = 0; i < names.length; i++) scope[names[i]] = vals[i];
    try { var r = ex.compiled.evaluate(scope); return typeof r === 'number' ? r : NaN; } catch (e) { return NaN; }
  }
  // the solved line divides by something that can be 0 (a denominator with a letter in it) where the problem still has
  // one answer: then that case is lost (x = 12/y − 1/3 from 3xy + y = 12y... at y = 0)
  function mlLosesCase(P, node) {
    var dens = [];
    node.traverse(function (n) { if (n.isOperatorNode && n.fn === 'divide') dens.push(n.args[1]); });
    for (var i = 0; i < dens.length; i++) {
      var dex = parseExpr(dens[i].toString());
      if (dex.error || !dex.vars.length) continue;
      for (var k = 0; k < dex.vars.length; k++) {
        var u = dex.vars[k], base = P.draws[0], names = base.names.slice(), vals = base.vals.slice(), at = names.indexOf(u);
        if (at < 0) continue;
        // the value of u that makes this denominator 0 (it is linear in u at the draw's other values), checked by value
        var dAt = function (x) { vals[at] = x; var sc = {}; for (var j = 0; j < names.length; j++) sc[names[j]] = vals[j]; try { return dex.compiled.evaluate(sc); } catch (e) { return NaN; } };
        var d0 = dAt(0), d1 = dAt(1);
        if (!isFinite(d0) || !isFinite(d1) || near(d0, d1, 1e-12)) continue;
        var root = -d0 / (d1 - d0);
        if (!near(dAt(root), 0, 1e-9)) continue;
        vals[at] = root;
        var c = mlCoefAt(P, names, vals);
        if (isFinite(c) && !near(c, 0, 1e-9)) return true;
      }
    }
    return false;
  }
  function mlFinished(P, last) {
    if (last.special || !P.target) return { done: true };
    var v = P.target;
    if (last.parts.length !== 1 || last.parts[0].ops.length !== 1) return withMsg({ done: false }, 'fin-literal-isolate', { v: v });
    var ch = last.parts[0], iso = mlIsolatedIn(last);
    if (iso && iso.name === v) {
      return mlLosesCase(P, ch.sides[1 - iso.side].node) ? withMsg({ done: false }, 'fin-literal-zero', { v: v }) : { done: true };
    }
    if (ch.sides[0].vars.indexOf(v) >= 0 && ch.sides[1].vars.indexOf(v) >= 0) return withMsg({ done: false }, 'fin-literal-both', { v: v });
    if (last.vars.indexOf(v) < 0) return withMsg({ done: false }, 'fin-keep-going');
    return withMsg({ done: false }, 'fin-literal-isolate', { v: v });
  }
  function checkLiteral(P, lineTexts, opts) {
    var word = !!(opts && opts.word);
    var lines = [], firstWrong = -1, firstUnreadable = -1, stopped = false;
    var lastOk = P.stmt, lastOkIndex = -1, modelIndex = -1, nonEmpty = 0;
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (stopped) continue;
      var L = mlParseLine(lineTexts[i], P);
      if (L.kind === 'empty') { r.status = 'empty'; continue; }
      nonEmpty++;
      if (!L.error) {
        var extra = (L.vars || []).filter(function (x) { return P.letters.indexOf(x) < 0; });
        if (extra.length) L = err('variable', { expected: mlListText(P.letters) });
        else if (hasNeq(L)) L = err('neq');
      }
      if (L.error) {
        r.status = 'unreadable'; r.reason = L.error; unreadableMsg(r, L);
        firstUnreadable = i; stopped = true; continue;
      }
      r.normalized = L.normalized;
      // an expression is a side calculation (one side worked on its own), as in one-letter work
      if (L.kind === 'expr') { r.status = 'side'; r.note = 'side calculation'; continue; }
      var verdict = mlAgree(P, lastOk, L);
      if (verdict === 'side') { r.status = 'side'; r.note = 'side calculation'; continue; }
      if (word && modelIndex < 0) { modelIndex = i; r.model = true; }
      r.prevIndex = lastOkIndex;
      if (verdict === 'ok') {
        r.status = 'ok';
        lastOk = L; lastOkIndex = i;
      } else {
        r.status = 'wrong';
        r.reason = !L.special && L.vars.length === 0 ? 'false-arithmetic' : (r.model ? 'model-mismatch' : 'changes-solutions');
        r.diag = { tags: L.special ? [] : mlTags(P, lastOk, L), facts: { correctSolution: P.answerText } };
        // a statement to write (no letter to solve for) with the inequality sign turned around or its "or equal" changed:
        // "at least" and "at most" mixed up, as in a one-letter story (wordRules)
        if (!P.target && lastOkIndex < 0 && P.inequality && !L.special) { try { if (mlSignSwap(P, L)) r.diag.tags.unshift('inequality-words'); } catch (eW) { /* best effort */ } }
        firstWrong = i; stopped = true;
      }
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = nonEmpty ? 'no-steps' : 'empty';
    else {
      var fin = mlFinished(P, lastOk);
      state = fin.done ? 'complete' : 'incomplete';
      if (fin.message) msg = fin;
    }
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable,
      lastOkIndex: lastOkIndex, state: state, message: msg ? msg.message : null,
      messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: modelIndex
    };
  }
  // the leak guard (t: looseText of the hint): the solved form in any tight spelling ((12 − y)/3, 12/3 − y/3, 4 − y/3,
  // −(y − 12)/3, and "x = 12 − y" when the coefficient is 1); with no target, the statement and its sides (modelLeak)
  function literalLeak(t, P) {
    if (!P.target) return modelLeak(t, P.body) || mlRunsLeak(t, P);
    var tight = tightMath;
    var sv = P.solved, forms = [];
    var add = function (x) { if (x == null) return; var f = tight(x); if (f.length >= 3 && forms.indexOf(f) < 0) forms.push(f); };
    add(sv.expr); add(mlPretty(sv.expr)); add(mlSimplify(sv.expr));
    if (sv.coef !== '1') {
      add('(' + sv.num + ')/(' + sv.coef + ')'); add('-(' + mlSimplify('-(' + sv.num + ')') + ')/(' + sv.coef + ')');
      var terms = parseExpr(sv.num);
      if (!terms.error) {
        var split = signedTerms(terms.node);
        add(split.map(function (u, k) { return (u.sign < 0 ? '-' : (k ? '+' : '')) + u.node.toString() + '/' + sv.coef; }).join(''));
        // each term divided and simplified: 4 − y/3
        var each = split.map(function (u, k) { var q = mlSimplify('(' + u.node.toString() + ') / (' + sv.coef + ')'); return q === null ? null : (u.sign < 0 ? '-' : (k ? '+' : '')) + (mlIsSum(q) ? '(' + q + ')' : q); });
        if (each.every(function (q) { return q !== null; })) add(each.join(''));
      }
      if (!sv.coefIsLetter) add(mlSimplify('(' + sv.num + ')/' + sv.coef));
    }
    var compact = tight(t);
    if (mlSaysAnswer(t, P)) return { form: P.target + ' = …' };
    for (var i = 0; i < forms.length; i++) {
      // the whole solved side, or "x =" with it (a coefficient-1 answer like 12 − y is a leak only after "x =")
      if (sv.coef === '1' && !/\//.test(forms[i])) { if (compact.indexOf(P.target + '=' + forms[i]) >= 0 || compact.indexOf(forms[i] + '=' + P.target) >= 0) return { form: forms[i] }; continue; }
      if (compact.indexOf(forms[i]) >= 0) return { form: forms[i] };
    }
    return sv.coef === '1' ? null : mlRunsLeak(t, P);
  }
  // the math runs of a hint: its pieces between words (a word: letters that are not all letters of the problem) and
  // punctuation, as written
  function mlMathRuns(t, P) {
    var s = normalize(String(t)).replace(/[≤⩽]/g, '<=').replace(/[≥⩾]/g, '>='), out = [];
    s.split(/[;:?!,¿¡“”"«»‹›]|\.(?!\d)/).forEach(function (chunk) {
      var run = [];
      var flush = function () { if (run.length) out.push(run.join(' ')); run = []; };
      chunk.split(/\s+/).forEach(function (tok) {
        if (!tok) return;
        var word = /^[a-záéíóúñ]+$/.test(tok) && !ML_MATH_WORD.test(tok) && tok.split('').some(function (c) { return P.letters.indexOf(c) < 0; });
        if (word) flush(); else run.push(tok);
      });
      flush();
    });
    return out;
  }
  // the answer by value in any order or spelling: with a target, a piece worth the solved side at every draw
  // ("It is −y/3 + 4."); with none (a statement to write), a statement that says the same as the hidden one
  // ("y ≤ (30 − 2x)/3" for 2x + 3y ≤ 30)
  function mlRunsLeak(t, P) {
    var runs = mlMathRuns(t, P), sol = P.target ? parseExpr(mlJoin(normalize(P.solved.expr))) : null;
    if (sol && sol.error) return null;
    for (var i = 0; i < runs.length; i++) {
      var run = runs[i];
      if (!P.target) {
        if (!/[<>=]/.test(run)) continue;
        var C = parseNormalized(mlJoin(run));
        if (C.error || C.kind !== 'statement' || C.special || C.parts.length !== 1 || C.parts[0].ops.length !== 1 || !C.vars.length) continue;
        if (C.vars.some(function (x) { return P.letters.indexOf(x) < 0; })) continue;
        var ag = 'wrong';
        try { ag = mlAgree(P, P.stmt, C); } catch (e) { ag = 'wrong'; }
        if (ag === 'ok') return { form: run };
        continue;
      }
      var pieces = run.split(/<=|>=|=|<|>/);
      for (var j = 0; j < pieces.length; j++) {
        var ex = parseExpr(mlJoin(pieces[j].trim()));
        if (ex.error || !ex.vars.length || ex.vars.some(function (x) { return P.others.indexOf(x) < 0; })) continue;
        var same = true, tried = 0;
        for (var d = 0; d < P.draws.length && same; d++) {
          var sc = {}, dr = P.draws[d];
          for (var k = 0; k < dr.names.length; k++) sc[dr.names[k]] = dr.vals[k];
          var a, b;
          try { a = sol.compiled.evaluate(sc); b = ex.compiled.evaluate(sc); } catch (e2) { same = false; break; }
          if (typeof a !== 'number' || typeof b !== 'number' || !isFinite(a)) continue;
          tried++;
          if (!near(a, b, 1e-9 * Math.max(1, Math.abs(a)))) same = false;
        }
        if (same && tried >= 2) return { form: pieces[j].trim() };
      }
    }
    return null;
  }
  // a hint that writes "x = <something worth the answer>" (or "<…> = x"), in any spelling: checked by value at the draws
  function mlSaysAnswer(t, P) {
    var v = P.target, s = normalize(String(t)).replace(/[≤⩽]/g, '<=').replace(/[≥⩾]/g, '>=');
    var re = new RegExp('(?:^|[^a-z])' + v + '(?:\\s*(?:<=|>=|=|<|>)\\s*|\\s+(?:is|equals|is equal to|es|vale|es igual a)\\s+)([^=<>,;:?!]+)|([^=<>,;:?!]+?)\\s*(?:<=|>=|=|<|>)\\s*' + v + '(?![a-z])', 'g');
    var m, sol = parseExpr(mlJoin(normalize(P.solved.expr)));
    if (sol.error) return false;
    while ((m = re.exec(s))) {
      var piece = (m[1] || m[2] || '').replace(/\.\s*$/, '').trim(), words = piece.split(/\s+/);
      // keep the math at the near end: "so x = 4 − y/3 is" → "4 − y/3", "then 4 − y/3 = x" → "4 − y/3"
      while (words.length && /^[a-záéíóúñ]{2,}$/.test(m[1] ? words[words.length - 1] : words[0]) && !/^(?:sqrt|abs|pi)$/.test(m[1] ? words[words.length - 1] : words[0])) { if (m[1]) words.pop(); else words.shift(); }
      var ex = parseExpr(mlJoin(words.join(' ')));
      if (ex.error || ex.vars.indexOf(v) >= 0 || ex.vars.some(function (x) { return P.others.indexOf(x) < 0; })) continue;
      var same = true, tried = 0;
      for (var d = 0; d < P.draws.length && same; d++) {
        var sc = {}, dr = P.draws[d];
        for (var k = 0; k < dr.names.length; k++) sc[dr.names[k]] = dr.vals[k];
        var a, b;
        try { a = sol.compiled.evaluate(sc); b = ex.compiled.evaluate(sc); } catch (e) { same = false; break; }
        if (typeof a !== 'number' || typeof b !== 'number' || !isFinite(a)) continue;
        tried++;
        if (!near(a, b, 1e-9 * Math.max(1, Math.abs(a)))) same = false;
      }
      if (same && tried >= 2) return true;
    }
    return false;
  }
  // the same problem solved for the same letter (verifyExample: an example must not be the student's own answer)
  // after renaming letters too, as for words problems: 3x + z = 12 for x is 3x + y = 12 for x, and B = lw for w is
  // A = lw for w (the target to the target, the other letters in every order)
  function literalSame(A, B) {
    if (A.letters.length !== B.letters.length || !A.target !== !B.target) return false;
    var from = B.target ? [B.target].concat(B.others) : B.letters.slice(), to = A.target ? [A.target] : [], free = A.target ? A.others.slice() : A.letters.slice();
    var tryMap = function (picked, rest) {
      if (!rest.length) {
        var R = mlRename(B.stmt, from, picked);
        return !!R && mlAgree(A, A.stmt, R) === 'ok';
      }
      for (var i = 0; i < rest.length; i++) if (tryMap(picked.concat([rest[i]]), rest.slice(0, i).concat(rest.slice(i + 1)))) return true;
      return false;
    };
    return tryMap(to, free);
  }
  // a statement with its letters renamed (names[i] becomes to[i]), or null
  function mlRename(L, names, to) {
    if (!L || L.special || L.parts.length !== 1) return null;
    var ch = L.parts[0], bits = [];
    for (var s = 0; s < ch.sides.length; s++) {
      bits.push('(' + ch.sides[s].node.transform(function (n) {
        if (!n.isSymbolNode) return n;
        var k = names.indexOf(n.name);
        return k < 0 ? n : new math.SymbolNode(to[k]);
      }).toString() + ')');
      if (s < ch.ops.length) bits.push(ch.ops[s]);
    }
    var out = parseNormalized(normalize(bits.join(' ')));
    return out.error ? null : out;
  }
  // the next move from a line, for "What's next?" (src/steps.js): { ok: true, move, focus, flip } or { ok: false, finished }
  function literalNext(P, text) {
    var norm = normalize(text == null ? P.body : text), L = mlParseLine(norm, P);
    if (L.error || L.kind !== 'statement') return { ok: false, finished: false };
    if (L.special || !P.target || mlFinished(P, L).done) return { ok: false, finished: true };
    if (L.parts.length !== 1 || L.parts[0].ops.length !== 1) return { ok: false, finished: false };
    var v = P.target, ch = L.parts[0], op = ch.ops[0], m = COMP_SPLIT.exec(norm);
    if (!m) return { ok: false, finished: false };
    var trim = function (a, b) { while (a < b && norm.charAt(a) === ' ') a++; while (b > a && norm.charAt(b - 1) === ' ') b--; return { start: a, end: b }; };
    var spans = [trim(0, m.index), trim(m.index + m[0].length, norm.length)];
    var hasV = function (n) { var f = false; n.traverse(function (k) { if (k.isSymbolNode && k.name === v) f = true; }); return f; };
    var sideTerms = [0, 1].map(function (k) { return signedTerms(ch.sides[k].node); });
    var vOn = sideTerms.map(function (ts) { return ts.filter(function (u) { return hasV(u.node); }); });
    var oOn = sideTerms.map(function (ts) { return ts.filter(function (u) { return !hasV(u.node); }); });
    // parentheses around a sum with something in front, on a side with the target: distribute
    var g = /\(([^()]*[+\-][^()]*)\)/.exec(norm);
    if (g) {
      var gs = g.index, ge = gs + g[0].length, inner = parseExpr(g[1]), before = norm.slice(0, gs).replace(/\s+$/, ''), after = norm.slice(ge).replace(/^\s+/, '');
      var multiplied = /[\da-z)*]$/.test(before) || /^[\da-z(*]/.test(after);
      if (!inner.error && multiplied && inner.vars.indexOf(v) >= 0) return { ok: true, move: 'distribute', focus: { start: gs, end: ge } };
    }
    if (!vOn[0].length && !vOn[1].length) return { ok: false, finished: false };
    if (vOn[0].length && vOn[1].length) return { ok: true, move: 'undo-add-sub', focus: spans[vOn[0].length <= vOn[1].length ? 0 : 1] };
    var s = vOn[0].length ? 0 : 1;
    if (vOn[s].length >= 2) {
      var numeric = vOn[s].every(function (u) { var ex = parseExpr(u.node.toString()); return !ex.error && ex.vars.length === 1; });
      return { ok: true, move: numeric ? 'combine-like-terms' : 'factor', focus: spans[s] };
    }
    if (oOn[s].length) return { ok: true, move: 'undo-add-sub', focus: spans[s] };
    // the target times a number or letters: undo it (a negative number flips an inequality)
    var flip = false;
    if (op !== '=') {
      var one = parseExpr(mlNodeAt(ch.sides[s].node, [v], [1]).toString());
      if (!one.error && !one.vars.length) { var kv = evalAt(one, 0); flip = isFinite(kv) && kv < 0; }
    }
    return { ok: true, move: flip ? 'flip-inequality' : 'undo-mult-div', focus: spans[s], flip: flip };
  }
  MESSAGES['problem-literal-nonlinear'] = 'This prototype solves for {v} when {v} is not squared or multiplied by itself, like 3x + y = 12.';
  MESSAGES['problem-literal-degenerate'] = 'I can’t solve this for {v}: {v} cancels out.';
  MESSAGES['problem-literal-ineq-letter'] = 'To solve this inequality for {v}, the number in front of {v} needs to be a number, not a letter.';
  MESSAGES['problem-literal-case'] = 'This prototype reads {u} and {l} as the same letter. Try the problem with a different letter for one of them.';
  MESSAGES['fin-literal-isolate'] = 'Every step is correct so far. Keep going until {v} is by itself on one side.';
  MESSAGES['fin-literal-both'] = 'Every step is correct so far. {v} is still on both sides: bring the {v} terms to one side.';
  MESSAGES['fin-literal-zero'] = 'Every step is correct so far. Can you write it without dividing by a letter that could be 0?';


  // ------------------------------------------------- expressions from words (Algebra 1 plan, Part 3, extension 2)
  // "Write an expression for five more than twice a number", "Translate: 8 less than three times a number n",
  // "Escribe una expresión para cinco más que el doble de un número". readWords() reads the phrase with a small
  // grammar over a fixed list of phrases and builds the target expression; checkWords() checks line 1 against the
  // target and every later line against the line before (the same value), and calls the work finished when the last
  // line is simplified the way the engine judges an expression (isSimplified) or is written in the same shape as the
  // words (2(n + 3) for "twice the sum of a number and 3"). The problem's body stays the words, never the target, so
  // nothing that shows the problem shows the answer. "B less than A", "B fewer than A", "B subtracted from A" (and
  // "B menos que A", "B restado de A") are A − B: the line written B − A is tagged less-than-order.

  var WE_PREFIX = [
    /^\s*(?:write|give)\s+(?:an?|the)\s+(?:algebraic\s+)?expression(?:\s+(?:for|that\s+(?:represents|means|shows)|to\s+represent|of))?\s*[:,]?\s*/i,
    /^\s*translate(?:\s+(?:into|to|as)\s+(?:an?\s+)?(?:algebraic\s+)?expression)?\s*[:,]?\s*/i,
    /^\s*escrib[ea]\s+una\s+expresi[oó]n(?:\s+algebraica)?(?:\s+(?:para|que\s+(?:represente|muestre)|de))?\s*[:,]?\s*/i,
    /^\s*traduce(?:\s+(?:a|como)\s+una\s+expresi[oó]n(?:\s+algebraica)?)?\s*[:,]?\s*/i
  ];
  var WE_NUMBERS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
    cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
    trece: 13, catorce: 14, quince: 15, 'dieciséis': 16, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20
  };
  // infix phrases: op (add, sub, mul, div), swap (the right words are the first operand: "B more than A" is A + B),
  // rev (a "less than" subtraction, read in the opposite order to how it is said)
  var WE_INFIX = [
    { w: 'more than', op: 'add', swap: true }, { w: 'less than', op: 'sub', swap: true, rev: true }, { w: 'fewer than', op: 'sub', swap: true, rev: true },
    { w: 'subtracted from', op: 'sub', swap: true, rev: true }, { w: 'added to', op: 'add', swap: true },
    { w: 'plus', op: 'add' }, { w: 'minus', op: 'sub' }, { w: 'increased by', op: 'add' }, { w: 'decreased by', op: 'sub' },
    { w: 'reduced by', op: 'sub' }, { w: 'less', op: 'sub', notBefore: 'than' },
    { w: 'times', op: 'mul' }, { w: 'multiplied by', op: 'mul' }, { w: 'divided by', op: 'div' },
    { w: 'más que', op: 'add', swap: true }, { w: 'menos que', op: 'sub', swap: true, rev: true }, { w: 'restado de', op: 'sub', swap: true, rev: true },
    { w: 'sumado a', op: 'add', swap: true }, { w: 'más', op: 'add', notBefore: 'que' }, { w: 'menos', op: 'sub', notBefore: 'que' },
    { w: 'aumentado en', op: 'add' }, { w: 'aumentado por', op: 'add' }, { w: 'disminuido en', op: 'sub' }, { w: 'disminuido por', op: 'sub' },
    { w: 'veces', op: 'mul' }, { w: 'por', op: 'mul' }, { w: 'multiplicado por', op: 'mul' }, { w: 'dividido entre', op: 'div' }, { w: 'dividido por', op: 'div' }
  ];
  // "the sum of A and B" and the others: the words before A, the op, and the word between A and B
  var WE_PAIR = [
    { re: /^(?:the\s+)?sum\s+of\s+/, op: 'add', and: ' and ' }, { re: /^(?:the\s+)?difference\s+(?:of|between)\s+/, op: 'sub', and: ' and ' },
    { re: /^(?:the\s+)?product\s+of\s+/, op: 'mul', and: ' and ' }, { re: /^(?:the\s+)?quotient\s+of\s+/, op: 'div', and: ' and ' },
    { re: /^(?:la\s+)?suma\s+de\s+/, op: 'add', and: ' y ' }, { re: /^(?:la\s+)?diferencia\s+(?:de|entre)\s+/, op: 'sub', and: ' y ' },
    { re: /^(?:el\s+)?producto\s+de\s+/, op: 'mul', and: ' y ' }, { re: /^(?:el\s+)?cociente\s+de\s+/, op: 'div', and: ' y ' }
  ];
  // "twice A" and the others: the words before A and what is done to A
  var WE_UNARY = [
    { re: /^(?:twice|double)\s+/, k: 2 }, { re: /^(?:triple|thrice)\s+/, k: 3 },
    { re: /^(?:one\s+)?half\s+(?:of\s+)?/, d: 2 }, { re: /^(?:a|one)\s+third\s+of\s+/, d: 3 }, { re: /^(?:a|one)\s+(?:quarter|fourth)\s+of\s+/, d: 4 },
    { re: /^(?:the\s+)?square\s+of\s+/, sq: true },
    { re: /^(?:el\s+)?doble\s+de\s+/, k: 2 }, { re: /^(?:el\s+)?triple\s+de\s+/, k: 3 },
    { re: /^(?:la\s+)?mitad\s+de\s+/, d: 2 }, { re: /^(?:un\s+tercio|la\s+tercera\s+parte)\s+de\s+/, d: 3 },
    { re: /^(?:un\s+cuarto|la\s+cuarta\s+parte)\s+de\s+/, d: 4 }, { re: /^(?:el\s+)?cuadrado\s+de\s+/, sq: true }
  ];
  // a letter standing alone may name the number; never a, e, i, o, u or y (articles, "and", constants)
  var WE_LETTER = /^[b-df-hj-np-tv-xz]$/;

  function weNode(t, a, b, extra) { var n = { t: t, a: a, b: b }; if (extra) for (var k in extra) n[k] = extra[k]; return n; }
  function weAtom(s) {
    if (/^\d+(?:\.\d+)?$/.test(s)) return { t: 'num', v: Number(s) };
    if (Object.prototype.hasOwnProperty.call(WE_NUMBERS, s)) return { t: 'num', v: WE_NUMBERS[s] };
    var m = /^(?:(?:a|the|un|el)\s+(?:number|n[uú]mero))(?:\s+([a-z]))?$/.exec(s);
    if (m) return m[1] && !WE_LETTER.test(m[1]) ? null : { t: 'var', l: m[1] || null };
    if (WE_LETTER.test(s)) return { t: 'var', l: s };
    return null;
  }
  // every reading of s: [{ n: node, cls }] where cls says how tightly the words hold together: 'atom', 'group' (a
  // "the sum of", "twice" or "squared" phrase), 'mul' or 'add' (two parts joined by a word, no comma), 'comma' (joined
  // after a comma: the loosest). The rules that keep one reading: a part to the right of a joining word has no comma
  // and is not an 'add' phrase; the parts of 'times' and 'divided by' are not 'add' phrases; "twice", "half of", "the
  // square of" take an 'atom' or 'group'; "squared" takes an 'atom' (or everything before a comma).
  function weParse(s, memo, depth) {
    s = s.replace(/^\s+|\s+$/g, '');
    if (!s || depth > 40) return [];
    if (Object.prototype.hasOwnProperty.call(memo, s)) return memo[s];
    memo[s] = [];
    var out = [], i, k;
    var push = function (n, cls) { out.push({ n: n, cls: cls }); };
    var atom = weAtom(s);
    if (atom) push(atom, 'atom');
    var noComma = s.indexOf(',') < 0;
    // squared
    var sq = /^(.*?)\s*(,)?\s+(?:squared|al\s+cuadrado)$/.exec(s);
    if (sq) weParse(sq[1], memo, depth + 1).forEach(function (r) { if (sq[2] || r.cls === 'atom') push(weNode('pow', r.n, null), sq[2] ? 'comma' : 'group'); });
    if (noComma) {
      for (k = 0; k < WE_UNARY.length; k++) {
        var um = WE_UNARY[k].re.exec(s);
        if (!um) continue;
        var U = WE_UNARY[k];
        weParse(s.slice(um[0].length), memo, depth + 1).forEach(function (r) {
          if (r.cls !== 'atom' && r.cls !== 'group') return;
          push(U.sq ? weNode('pow', r.n, null) : U.k ? weNode('mul', { t: 'num', v: U.k }, r.n) : weNode('div', r.n, { t: 'num', v: U.d }), 'group');
        });
      }
      for (k = 0; k < WE_PAIR.length; k++) {
        var pm = WE_PAIR[k].re.exec(s);
        if (!pm) continue;
        var rest = s.slice(pm[0].length), W = WE_PAIR[k], at = rest.indexOf(W.and);
        while (at > 0) {
          var A = weParse(rest.slice(0, at), memo, depth + 1), B = weParse(rest.slice(at + W.and.length), memo, depth + 1);
          A.forEach(function (ra) { B.forEach(function (rb) { push(weNode(W.op, ra.n, rb.n), 'group'); }); });
          at = rest.indexOf(W.and, at + 1);
        }
      }
    }
    for (k = 0; k < WE_INFIX.length; k++) {
      var F = WE_INFIX[k], kw = ' ' + F.w + ' ';
      i = s.indexOf(kw);
      while (i > 0) {
        var left = s.slice(0, i), right = s.slice(i + kw.length), comma = /,\s*$/.test(left);
        var nb = F.notBefore && right.indexOf(F.notBefore + ' ') === 0;
        if (comma) left = left.replace(/\s*,\s*$/, '');
        if (!nb && right.indexOf(',') < 0 && left) {
          var Ls = weParse(left, memo, depth + 1), Rs = weParse(right, memo, depth + 1), mult = F.op === 'mul' || F.op === 'div';
          Ls.forEach(function (rl) {
            if (!comma && (rl.cls === 'comma' || (mult && rl.cls === 'add'))) return;
            if (F.swap && rl.cls === 'add') return;   // "B more than A": B is one part
            Rs.forEach(function (rr) {
              if (rr.cls === 'comma' || rr.cls === 'add' || (mult && !comma && rr.cls === 'mul')) return;
              var first = F.swap ? rr.n : rl.n, second = F.swap ? rl.n : rr.n;
              push(weNode(F.op, first, second, F.rev ? { rev: true } : null), comma ? 'comma' : (mult ? 'mul' : 'add'));
            });
          });
        }
        i = s.indexOf(kw, i + 1);
      }
    }
    memo[s] = out;
    return out;
  }
  // the node as a fully grouped math.js text (for checking), and as a student would write it (the answer text)
  function weMath(n, v) {
    switch (n.t) {
      case 'num': return '(' + String(n.v) + ')';
      case 'var': return v;
      case 'pow': return '(' + weMath(n.a, v) + ')^2';
      default: return '(' + weMath(n.a, v) + ({ add: '+', sub: '-', mul: '*', div: '/' })[n.t] + weMath(n.b, v) + ')';
    }
  }
  function wePretty(n, v) {
    var sum = function (x) { return x.t === 'add' || x.t === 'sub'; };
    var simple = function (x) { return x.t === 'num' || x.t === 'var'; };
    var wrap = function (x, cond) { var s = wePretty(x, v); return cond ? '(' + s + ')' : s; };
    switch (n.t) {
      case 'num': return String(n.v);
      case 'var': return v;
      case 'add': return wePretty(n.a, v) + ' + ' + wePretty(n.b, v);
      case 'sub': return wePretty(n.a, v) + ' - ' + wrap(n.b, sum(n.b));
      case 'pow': return wrap(n.a, !simple(n.a)) + '^2';
      case 'div': return wrap(n.a, !simple(n.a)) + '/' + wrap(n.b, !simple(n.b));
      case 'mul':
        var a = n.a, b = n.b;
        if (b.t === 'num' && a.t !== 'num') { a = n.b; b = n.a; }   // the number first: 4n, not n·4
        if (a.t === 'num' && b.t !== 'num') return String(a.v) + wrap(b, b.t !== 'var' && !(b.t === 'pow' && b.a.t === 'var'));
        return wrap(a, !simple(a)) + ' * ' + wrap(b, !simple(b));
    }
    return '';
  }
  // the target with one "less than" subtraction (or all of them) written in the order it is said: B − A
  function weReversed(n) {
    var out = [];
    var walk = function (x, rebuild) {
      if (!x || x.t === 'num' || x.t === 'var') return;
      if (x.t === 'sub' && x.rev) out.push(rebuild(weNode('sub', x.b, x.a)));
      walk(x.a, function (y) { return rebuild(weNode(x.t, y, x.b, x.rev ? { rev: true } : null)); });
      if (x.b) walk(x.b, function (y) { return rebuild(weNode(x.t, x.a, y, x.rev ? { rev: true } : null)); });
    };
    walk(n, function (y) { return y; });
    if (out.length > 1) {
      var all = function (x) { if (!x || x.t === 'num' || x.t === 'var') return x; var a = all(x.a), b = x.b ? all(x.b) : null; return x.t === 'sub' && x.rev ? weNode('sub', b, a) : weNode(x.t, a, b); };
      out.push(all(n));
    }
    return out;
  }
  function weLetters(n, out) {
    if (!n) return out;
    if (n.t === 'var' && n.l && out.indexOf(n.l) < 0) out.push(n.l);
    weLetters(n.a, out); weLetters(n.b, out);
    return out;
  }
  function weHasVar(n) { return !!n && (n.t === 'var' || weHasVar(n.a) || weHasVar(n.b)); }

  // The problem object for a words problem, or null when the text is not one (it then reads as before). A text with
  // the words "Write an expression" whose phrase the grammar can't read is refused with a kind message; one whose
  // rest is already math ("Write the expression 3x + 2x") is left to the ordinary reader.
  function readWords(raw) {
    var text0 = String(raw == null ? '' : raw).trim(), phrase = null, es = false;
    for (var k = 0; k < WE_PREFIX.length; k++) {
      var m = WE_PREFIX[k].exec(text0);
      if (m && m[0].length < text0.length) { phrase = text0.slice(m[0].length); es = k >= 2; break; }
    }
    if (phrase == null) return null;
    var L0 = parseLine(phrase);
    if (!L0.error && L0.kind !== 'empty') return null;
    var s = phrase.toLowerCase().replace(/[“”"«»]/g, '').replace(/[’]/g, "'").replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ')
      .replace(/[.?!;:]+\s*$/, '').trim();
    var refuse = function (key) { return withMsg({ ok: false, error: 'words' }, key); };
    if (!s || s.length > 200) return refuse('problem-words');
    var reads = [];
    try { reads = weParse(s, {}, 0); } catch (e) { reads = []; }
    reads = reads.filter(function (r) { return weHasVar(r.n); });
    if (!reads.length) return refuse('problem-words');
    var letters = [];
    reads.forEach(function (r) { weLetters(r.n, letters); });
    if (letters.length > 1) return refuse('problem-words');
    var v = letters[0] || 'n';
    // readings that give different expressions: the words can be read two ways
    var first = parseLine(weMath(reads[0].n, v));
    if (first.error || first.kind !== 'expr') return refuse('problem-words');
    for (var i = 1; i < reads.length; i++) {
      var Li = parseLine(weMath(reads[i].n, v));
      if (Li.error || !sameExpr(first, Li)) return refuse('problem-words-two-ways');
    }
    var tree = reads[0].n, pretty = wePretty(tree, v), Lp = parseLine(pretty);
    var answer = !Lp.error && Lp.kind === 'expr' && sameExpr(first, Lp) ? pretty : first.normalized;
    var P = { ok: true, raw: text0, body: phrase.trim(), normalized: s, kind: 'words', verb: 'write', topic: 'expression', variable: v, answerText: answer };
    P.target = first;
    P.poly = exprPoly(first);
    P.anyLetter = !letters.length;   // "a number" with no letter: any one letter will do
    P.lang = es ? 'es' : 'en';
    P.tree = tree;
    P.reversed = weReversed(tree).map(function (n) { return parseLine(weMath(n, v)); }).filter(function (L) { return !L.error && L.kind === 'expr' && !sameExpr(first, L); });
    return P;
  }

  // the line as an expression in the problem's letter (a line in another single letter, when the problem names none)
  function weInLetter(L, from, to) {
    if (from === to) return L;
    var node = L.node.transform(function (n) { return n.isSymbolNode && n.name === from ? new math.SymbolNode(to) : n; });
    var e = nodeExpr(node, to); e.normalized = L.normalized;
    return e;
  }
  // the shape of an expression up to the order of terms and factors: 2(n + 3), (3 + n)·2 and 2·(n + 3) are one shape
  function weShape(n) {
    n = strip(n);
    if (n.isConstantNode) return fmtNum(n.value);
    if (n.isSymbolNode) return n.name;
    if (n.isOperatorNode) {
      if (n.fn === 'add' || n.fn === 'subtract') {
        var terms = [];
        var flat = function (x, sign) {
          x = strip(x);
          if (x.isOperatorNode && (x.fn === 'add' || x.fn === 'subtract') && x.args.length === 2) { flat(x.args[0], sign); flat(x.args[1], x.fn === 'subtract' ? -sign : sign); }
          else if (x.isOperatorNode && x.fn === 'unaryMinus') flat(x.args[0], -sign);
          else terms.push((sign < 0 ? '-' : '+') + weShape(x));
        };
        flat(n, 1);
        return 'S[' + terms.sort().join(',') + ']';
      }
      if (n.fn === 'multiply') {
        var fs = [];
        var flatM = function (x) { x = strip(x); if (x.isOperatorNode && x.fn === 'multiply') x.args.forEach(flatM); else fs.push(weShape(x)); };
        flatM(n);
        return 'M[' + fs.sort().join(',') + ']';
      }
      if (n.fn === 'unaryMinus') return '-' + weShape(n.args[0]);
      if (n.fn === 'divide') return 'D[' + weShape(n.args[0]) + '/' + weShape(n.args[1]) + ']';
      if (n.fn === 'pow') return 'P[' + weShape(n.args[0]) + '^' + weShape(n.args[1]) + ']';
    }
    return n.toString();
  }

  function checkWords(P, lineTexts) {
    var lines = [], firstWrong = -1, firstUnreadable = -1, stopped = false, lastOk = null, lastOkIndex = -1, letter = P.anyLetter ? null : P.variable;
    var Pe = { ok: true, kind: 'expr', verb: 'simplify', topic: 'expression', variable: P.variable, expr: P.target, poly: P.poly, body: P.target.normalized, normalized: P.target.normalized };
    var nonEmpty = 0;
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (stopped) continue;
      var L = parseLine(lineTexts[i]);
      if (L.kind === 'empty') { r.status = 'empty'; continue; }
      nonEmpty++;
      if (!L.error && hasNeq(L)) L = err('neq');
      if (!L.error && letter == null && (L.vars || []).length === 1) letter = L.vars[0];
      if (!L.error) { var bad = varProblem(L, letter || P.variable); if (bad) L = bad; }
      if (L.error) { r.status = 'unreadable'; r.reason = L.error; unreadableMsg(r, L); firstUnreadable = i; stopped = true; continue; }
      r.normalized = L.normalized;
      // an expression, or a chain of equal expressions (2(n + 3) = 2n + 6): every side has the target's value
      var as = null, ok = false;
      if (L.kind === 'expr') { as = weInLetter(L, letter || P.variable, P.variable); ok = sameExpr(P.target, as); }
      else if (L.kind === 'statement' && !L.special && L.parts.length === 1 && isEquationOnly(L)) {
        var sides = L.parts[0].sides; ok = true;
        for (var s = 0; s < sides.length && ok; s++) { as = weInLetter(sides[s], letter || P.variable, P.variable); ok = sameExpr(P.target, as); }
      }
      if (!as) { r.status = 'wrong'; r.reason = 'changed-type'; r.prevIndex = lastOkIndex; r.diag = { tags: ['changed-type'], facts: {} }; firstWrong = i; stopped = true; continue; }
      var pc = exprPoly(as);
      if (pc) r.simplified = polyToString(pc, P.variable);
      r.prevIndex = lastOkIndex;
      if (ok) { r.status = 'ok'; lastOk = as; lastOkIndex = i; continue; }
      r.status = 'wrong';
      firstWrong = i; stopped = true;
      if (lastOk) {
        // a later line: the same value as the line before is the rule, and the expression slips are named as usual
        r.reason = 'not-equivalent';
        try { r.diag = diagnose(Pe, lastOk, as); } catch (e) { r.diag = { tags: [], facts: {} }; }
      } else {
        // the first line is the student's reading of the words: only a slip that comes from the words is named
        r.reason = 'words-mismatch';
        var tags = P.reversed.some(function (Lr) { return sameExpr(Lr, as); }) ? ['less-than-order'] : [];
        r.diag = { tags: tags, facts: {} };
      }
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = nonEmpty ? 'no-steps' : 'empty';
    else if (isSimplified(lastOk.node, P.variable) || weShape(lastOk.node) === weShape(P.target.node)) state = 'complete';
    else { state = 'incomplete'; msg = withMsg({}, 'fin-simplify'); }
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable,
      lastOkIndex: lastOkIndex, state: state, message: msg ? msg.message : null,
      messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1
    };
  }
  // the leak guard for a words problem: the answer as written, in the order written or with its two parts swapped,
  // and its simplified form, with no letter or digit just before or after
  function wordsLeak(t, P) {
    // a minus right after a word ("It should be −8 + 3n") keeps its space, so the swapped form −8 + 3n is still found
    var tight = function (x) { return normalize(x).toLowerCase().replace(/\*/g, '').replace(/([a-záéíóúñ]{2})\s+-(?=[\d(a-z])/g, '$1 \u0001').replace(/\s*([-+\/^()=<>])\s*/g, '$1').replace(/(\d)\s+(?=[a-z(])/g, '$1').replace(/\s+/g, ' ').replace(/\u0001/g, '-').trim(); };
    var c = tight(t), forms = [tight(P.answerText)];
    if (P.poly) forms.push(tight(polyToString(P.poly, P.variable)));
    var A = null;
    try { A = strip(math.parse(normalize(P.answerText))); } catch (e) { A = null; }
    if (A && A.isOperatorNode && A.fn === 'add' && A.args.length === 2) forms.push(tight(A.args[1].toString() + '+' + A.args[0].toString()));
    if (A && A.isOperatorNode && A.fn === 'subtract' && A.args.length === 2) forms.push(tight('-' + A.args[1].toString() + '+' + A.args[0].toString()));
    for (var i = 0; i < forms.length; i++) {
      var f = forms[i];
      if (f.length < 2) continue;
      // "a number" with no letter named: the student's own letter counts too (2x + 5 for 2n + 5)
      var body = P.anyLetter ? escRe(f).split(P.variable).join('[a-z]') : escRe(f);
      var re = new RegExp('(?:^|[^0-9a-z.])' + body + '(?![0-9a-z])');
      if (re.test(c)) return { form: f };
    }
    // any other spelling worth the answer (0.5n − 6 for n/2 − 6, 2(3 + n), n·2 + 5): each math run between words and
    // punctuation, in the problem's letter (or any one letter when the words name none), compared by value
    var runs = [];
    normalize(String(t)).split(/[;:?!,¿¡“”"«»‹›]|\.(?!\d)/).forEach(function (chunk) {
      var run = [];
      chunk.split(/\s+/).forEach(function (tok) {
        var word = /^[a-záéíóúñ]+$/.test(tok) && (tok.length > 1 || (!P.anyLetter && tok !== P.variable));
        if (word || !tok) { if (run.length) runs.push(run.join(' ')); run = []; } else run.push(tok);
      });
      if (run.length) runs.push(run.join(' '));
    });
    for (var j = 0; j < runs.length; j++) {
      var ex = parseExpr(runs[j]);
      if (ex.error || ex.vars.length !== 1 || (!P.anyLetter && ex.vars[0] !== P.variable)) continue;
      var as = weInLetter(ex, ex.vars[0], P.variable), same = false;
      try { same = sameExpr(P.target, as); } catch (e2) { same = false; }
      if (same) return { form: runs[j] };
    }
    return null;
  }

  // ------------------------------------------------- one-word classifications (Algebra 1 plan, Part 3, item 8; extension 7)
  // A classify problem asks for one word or short phrase from a fixed vocabulary: rational / irrational (a number, or a
  // sum or product of numbers), linear / exponential (a table, or a story that names a constant change or a constant
  // factor), function / not a function (pairs or a table), mean / median and IQR / standard deviation (a data list), and
  // arithmetic / geometric (step A2: a list of terms; "neither" is always an answer).
  // The engine judges from the numbers and the words of the problem alone (never an AI) and also gives, as plain data,
  // the right reason and one or two wrong ones ({ key, params, right }, keys in src/strings.js) in a shuffled but
  // deterministic order: the page asks "Why?" after the classification, so a lucky guess does not count as done.
  // readClassify(raw) → the problem object or null (the text is not a classify problem); checkClassify(P, lines) → the
  // same result shape check() returns. answerText is the right word in English (the leak guard protects it).
  // The statistics thresholds (the 1.5 × IQR outlier rule, and how far the mean may sit from the median before the data
  // counts as lopsided) live here, beside the rules that use them (the data and graph sections of src/steps-config.js
  // are the ones the engine reads from a config file).
  var CLASSIFY_STAT = { outlierIqr: 1.5, skewIqr: 0.2, skewRange: 0.08 };
  // the engine's sentences for a classify problem (Spanish in src/strings.js, engine table)
  MESSAGES['cl-why-rational'] = 'Look again at {x}. Can it be written as a fraction of two whole numbers, or does its decimal go on forever with no pattern?';
  MESSAGES['cl-why-table'] = 'Look at how the outputs change from one step to the next. Is the same amount added each time, or are they multiplied by the same number?';
  MESSAGES['cl-why-context'] = 'Read the story again. Does the amount change by the same number each time, or by the same factor or percent?';
  MESSAGES['cl-why-sequence'] = 'Look at how each term becomes the next one. Is the same number added each time, or is each term multiplied by the same number?';
  MESSAGES['cl-why-function'] = 'Look at the inputs, the first number of each pair. Does any input show up with two different outputs?';
  MESSAGES['cl-why-center'] = 'Look at the data again. Is there a value far from the rest, or is one side stretched out?';
  MESSAGES['cl-why-spread'] = 'Look at the data again. Is there a value far from the rest, or is one side stretched out?';
  MESSAGES['cl-fin-rational'] = 'Every line so far is fine. Now write your answer as one word: rational or irrational.';
  MESSAGES['cl-fin-table'] = 'Every line so far is fine. Now write your answer as one word: linear, exponential, or neither.';
  MESSAGES['cl-fin-context'] = 'Every line so far is fine. Now write your answer as one word: linear or exponential.';
  MESSAGES['cl-fin-sequence'] = 'Every line so far is fine. Now write your answer as one word: arithmetic, geometric, or neither.';
  MESSAGES['cl-fin-function'] = 'Every line so far is fine. Now write your answer: function or not a function.';
  MESSAGES['cl-fin-yesno'] = 'Every line so far is fine. Now write your answer as one word: yes or no.';
  MESSAGES['cl-fin-center'] = 'Every line so far is fine. Now write your answer as one word: mean or median.';
  MESSAGES['cl-fin-spread'] = 'Every line so far is fine. Now write your answer: IQR or standard deviation.';
  var CL_WORDS = {
    rational: { rational: ['rational', 'racional', 'rational number', 'a rational number', 'numero racional', 'un numero racional'],
      irrational: ['irrational', 'irracional', 'irrational number', 'an irrational number', 'numero irracional', 'un numero irracional'] },
    table: { linear: ['linear', 'lineal'], exponential: ['exponential', 'exponencial'], neither: ['neither', 'ninguno', 'ninguna', 'ni lineal ni exponencial', 'neither one',
      'neither linear nor exponential', 'neither linear or exponential', 'not linear or exponential', 'not linear nor exponential', 'not linear and not exponential',
      'no es lineal ni exponencial', 'no lineal ni exponencial'] },
    context: { linear: ['linear', 'lineal'], exponential: ['exponential', 'exponencial'] },
    sequence: { arithmetic: ['arithmetic', 'aritmetica', 'aritmetico', 'arithmetic sequence', 'an arithmetic sequence', 'sucesion aritmetica', 'una sucesion aritmetica', 'secuencia aritmetica'],
      geometric: ['geometric', 'geometrica', 'geometrico', 'geometric sequence', 'a geometric sequence', 'sucesion geometrica', 'una sucesion geometrica', 'secuencia geometrica'],
      neither: ['neither', 'neither one', 'ninguna', 'ninguno', 'ninguna de las dos', 'neither arithmetic nor geometric', 'neither arithmetic or geometric', 'not arithmetic or geometric', 'not arithmetic nor geometric',
        'ni aritmetica ni geometrica', 'no es aritmetica ni geometrica'] },
    'function': { 'function': ['function', 'a function', 'is a function', 'funcion', 'es funcion', 'es una funcion', 'una funcion', 'si es funcion', 'si es una funcion'],
      'not a function': ['not a function', 'not function', 'isnt a function', 'is not a function', 'no es funcion', 'no es una funcion', 'no funcion', 'no una funcion'] },
    yesno: { yes: ['yes', 'si', 'yes it is', 'si lo es'], no: ['no', 'no it is not', 'no it isnt', 'no lo es'] },
    center: { mean: ['mean', 'the mean', 'media', 'la media', 'promedio', 'el promedio', 'average', 'the average'], median: ['median', 'the median', 'mediana', 'la mediana'] },
    spread: { IQR: ['iqr', 'the iqr', 'interquartile range', 'the interquartile range', 'rango intercuartil', 'el rango intercuartil', 'rango intercuartilico', 'el rango intercuartilico', 'ric', 'el ric'],
      'standard deviation': ['standard deviation', 'the standard deviation', 'sd', 'desviacion estandar', 'la desviacion estandar', 'desviacion tipica', 'la desviacion tipica'] }
  };
  // the words the leak guard watches: the full phrases only (yes / no count only when they stand alone or follow
  // "the answer is", so a hint's "no input repeats" is not a leak)
  var CL_ES_WORD = { rational: 'racional', irrational: 'irracional', linear: 'lineal', exponential: 'exponencial', neither: 'ninguno', 'function': 'función', 'not a function': 'no es función',
    arithmetic: 'aritmética', geometric: 'geométrica', yes: 'sí', no: 'no', mean: 'media', median: 'mediana', IQR: 'rango intercuartil', 'standard deviation': 'desviación estándar' };
  function clPlain(s) {
    return stripAccents(String(s || '').toLowerCase())
      .replace(/[’']/g, '').replace(/[¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function clGcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function clFrac(n, d) { if (d < 0) { n = -n; d = -d; } var g = clGcd(n, d); return [n / g, d / g]; }
  function clFracText(f) { return f[1] === 1 ? String(f[0]) : f[0] + '/' + f[1]; }
  function clSquarefree(m) {   // m = k² · s with s squarefree: returns [k, s] (0 = 0² · 1)
    if (m === 0) return [0, 1];
    var k = 1, s = m, p = 2;
    while (p * p <= s) { while (s % (p * p) === 0) { s /= p * p; k *= p; } p++; }
    return [k, s];
  }
  // ---- a small exact number language for the rational question: terms c·√m·π^p with c a fraction, m squarefree
  function clTerm(c, m, p) { return { c: c, m: m || 1, p: p || 0 }; }
  function clMerge(terms) {
    var out = [], i, j;
    for (i = 0; i < terms.length; i++) {
      for (j = 0; j < out.length; j++) if (out[j].m === terms[i].m && out[j].p === terms[i].p) break;
      if (j < out.length) out[j] = clTerm(clFrac(out[j].c[0] * terms[i].c[1] + terms[i].c[0] * out[j].c[1], out[j].c[1] * terms[i].c[1]), out[j].m, out[j].p);
      else out.push(terms[i]);
    }
    return out.filter(function (t) { return t.c[0] !== 0; });
  }
  function clMulTerm(a, b) {
    var sq = clSquarefree(a.m * b.m);
    return clTerm(clFrac(a.c[0] * b.c[0] * sq[0], a.c[1] * b.c[1]), sq[1], a.p + b.p);
  }
  function clMul(A, B) { var out = []; A.forEach(function (a) { B.forEach(function (b) { out.push(clMulTerm(a, b)); }); }); return clMerge(out); }
  function clAdd(A, B) { return clMerge(A.concat(B)); }
  function clNeg(A) { return A.map(function (t) { return clTerm([-t.c[0], t.c[1]], t.m, t.p); }); }
  function clDiv(A, B) {
    if (B.length !== 1) return null;
    var b = B[0];
    if (b.c[0] === 0) return null;
    // 1 / (c√m π^p) = √m / (c m π^p)
    var inv = clTerm(clFrac(b.c[1], b.c[0] * b.m), b.m, -b.p);
    return clMul(A, [inv]);
  }
  function clSqrt(A) {
    if (A.length === 0) return [];
    if (A.length !== 1 || A[0].m !== 1 || A[0].p !== 0 || A[0].c[0] < 0) return null;
    var n = A[0].c[0], d = A[0].c[1], sq = clSquarefree(n * d);   // √(n/d) = √(nd)/d
    if (n === 0) return [];   // √0 = 0
    return [clTerm(clFrac(sq[0], d), sq[1], 0)];
  }
  function clPow(A, e) {
    if (e < 0 || e > 8 || e !== Math.floor(e)) return null;
    var out = [clTerm([1, 1], 1, 0)];
    for (var i = 0; i < e; i++) out = clMul(out, A);
    return out;
  }
  function clIsRational(A) { return A.every(function (t) { return t.m === 1 && t.p === 0; }); }
  function clValueText(A) {
    if (!A.length) return '0';
    return A.map(function (t, i) {
      var c = t.c, neg = c[0] < 0, ac = [Math.abs(c[0]), c[1]], body;
      if (t.m === 1 && t.p === 0) body = clFracText(ac);
      else {
        var coef = ac[0] === 1 && ac[1] === 1 ? '' : (ac[1] === 1 ? String(ac[0]) : clFracText(ac));
        body = coef + (t.m !== 1 ? '√' + t.m : '') + (t.p ? 'π' + (t.p !== 1 ? '^' + t.p : '') : '');
      }
      return (i === 0 ? (neg ? '−' : '') : (neg ? ' − ' : ' + ')) + body;
    }).join('');
  }
  // the digits hold three or more runs of the block, each longer than the one before (1 2 11 2 111): the textbook
  // irrational pattern 0.12112111..., where the block is only the last digits written
  function clGrowingRuns(digits, block) {
    var runs = [], i = 0, n;
    while (i < digits.length) {
      if (digits.substr(i, block.length) === block) { n = 0; while (digits.substr(i, block.length) === block) { n++; i += block.length; } runs.push(n); }
      else i++;
    }
    if (runs.length < 3) return false;
    for (i = 1; i < runs.length; i++) if (runs[i] <= runs[i - 1]) return false;
    return true;
  }
  // a decimal written with a repeating block: 0.333..., 0.(3), 0.3̅, 0.16 repeating → [the fraction, the block]
  function clRepeating(text) {
    var m = /^(\d*)\.(\d*?)(?:\((\d+)\)|(\d+)(?:\.\.\.|…)|((?:\d[̄̅])+)|(\d+)\s*(?:repeating|repeated|periodico|periodica|peri[oó]dico))$/i.exec(text.trim());
    if (!m) return null;
    var whole = m[1] || '0', pre = m[2] || '', block;
    if (m[3]) block = m[3];
    else if (m[5]) block = m[5].replace(/[̄̅]/g, '');
    else {
      // 0.333... or 0.1666... : the shortest block that the digits end with at least twice
      var digits = (m[4] || m[6]), found = null;
      for (var L = 1; L * 2 <= digits.length && !found; L++) if (digits.slice(-L) === digits.slice(-2 * L, -L)) found = digits.slice(-L);
      if (!found) return null;
      if (clGrowingRuns(digits, found)) return null;   // 0.12112111...: a pattern that never repeats, not a repeating block
      var head = digits.slice(0, digits.length - 2 * found.length);
      while (head.length >= found.length && head.slice(-found.length) === found) head = head.slice(0, head.length - found.length);
      pre += head; block = found;
    }
    var p = pre.length, b = block.length;
    var num = Number(whole + pre + block) - Number(whole + pre || '0'), den = (Math.pow(10, b) - 1) * Math.pow(10, p);
    return { frac: clFrac(num, den), block: block, pre: pre, whole: whole };
  }
  function clTokens(text) {
    var s = normalizeSymbols(String(text)).replace(DIV_FRAC, divFrac).replace(/\bpi\b/gi, 'π').replace(/\bsqrt\b/gi, '√').replace(/\s+/g, ' ');
    var out = [], i = 0, m;
    while (i < s.length) {
      var ch = s.charAt(i), rest = s.slice(i);
      if (ch === ' ') { i++; continue; }
      if ((m = /^\d*\.\d*(?:\(\d+\)|\d+(?:\.\.\.|…)|(?:\d[̄̅])+|\d+\s+(?:repeating|repeated|periodico|periodica|peri[oó]dico))/i.exec(rest))) {
        var rep = clRepeating(m[0]);
        if (!rep) return null;
        out.push({ t: 'num', v: rep.frac, rep: rep, text: m[0] }); i += m[0].length; continue;
      }
      if ((m = /^\d+(?:\.\d+)?|^\.\d+/.exec(rest))) {
        var txt = m[0], dec = txt.indexOf('.') >= 0 ? txt.split('.')[1].length : 0;
        out.push({ t: 'num', v: clFrac(Math.round(Number(txt) * Math.pow(10, dec)), Math.pow(10, dec)), dec: dec, text: txt }); i += txt.length; continue;
      }
      if (ch === 'π') { out.push({ t: 'pi' }); i++; continue; }
      if (ch === '√') { out.push({ t: 'sqrt' }); i++; continue; }
      if ('()+-*/^'.indexOf(ch) >= 0) { out.push({ t: ch }); i++; continue; }
      if (ch === '÷') { out.push({ t: '/' }); i++; continue; }
      return null;
    }
    return out;
  }
  // a recursive-descent parse of the tokens into the exact value; null when the text is not a number expression
  function clParse(tokens) {
    var k = 0, bad = false;
    function peek() { return tokens[k]; }
    function take() { return tokens[k++]; }
    function atom() {
      var tk = take();
      if (!tk) { bad = true; return []; }
      if (tk.t === 'num') return [clTerm(tk.v, 1, 0)];
      if (tk.t === 'pi') return [clTerm([1, 1], 1, 1)];
      if (tk.t === 'sqrt') { var inner = unary(); var sq = inner && clSqrt(inner); if (!sq) bad = true; return sq || []; }
      if (tk.t === '(') { var e = expr(); if (!peek() || take().t !== ')') bad = true; return e; }
      if (tk.t === '-') { return clNeg(atom()); }
      bad = true; return [];
    }
    function power() {
      var base = atom();
      if (peek() && peek().t === '^') {
        take();
        var ex = atom();
        if (ex.length !== 1 || ex[0].m !== 1 || ex[0].p !== 0 || ex[0].c[1] !== 1) { bad = true; return []; }
        var pw = clPow(base, ex[0].c[0]); if (!pw) bad = true; return pw || [];
      }
      return base;
    }
    function unary() { if (peek() && peek().t === '-') { take(); return clNeg(unary()); } return power(); }
    function term() {
      var v = unary();
      while (peek()) {
        var nx = peek();
        if (nx.t === '*') { take(); v = clMul(v, unary()); }
        else if (nx.t === '/') { take(); var dv = clDiv(v, unary()); if (!dv) { bad = true; return []; } v = dv; }
        else if (nx.t === '(' || nx.t === 'sqrt' || nx.t === 'pi' || nx.t === 'num') v = clMul(v, unary());   // 2√9, 3π, 2(1/3)
        else break;
      }
      return v;
    }
    function expr() {
      var v = term();
      while (peek() && (peek().t === '+' || peek().t === '-')) { var op = take().t, w = term(); v = op === '+' ? clAdd(v, w) : clAdd(v, clNeg(w)); }
      return v;
    }
    var out = expr();
    if (bad || k !== tokens.length) return null;
    return out;
  }
  // the rational question about one written number or a sum / product: the value, the kind of number and its reasons
  function clRational(text) {
    var tokens = clTokens(text);
    if (!tokens || !tokens.length) return null;
    var value;
    try { value = clParse(tokens); } catch (e) { value = null; }
    if (!value) return null;
    var rational = clIsRational(value), x = text.trim(), right, wrong = [], shape = 'compound';
    var nums = tokens.filter(function (t) { return t.t === 'num'; }), ops = tokens.filter(function (t) { return t.t !== 'num' && t.t !== '-' && t.t !== '(' && t.t !== ')'; });
    var simple = tokens.filter(function (t) { return t.t !== '-' && t.t !== '(' && t.t !== ')'; });
    if (simple.length === 1 && simple[0].t === 'num') shape = simple[0].rep ? 'repeating' : simple[0].dec ? 'decimal' : 'integer';
    else if (simple.length === 1 && simple[0].t === 'pi') shape = 'pi';
    else if (simple.length === 2 && simple[0].t === 'sqrt' && simple[1].t === 'num' && !simple[1].dec && !simple[1].rep) shape = 'root';
    else if (simple.length === 3 && simple[0].t === 'num' && simple[1].t === '/' && simple[2].t === 'num' && !nums.some(function (t) { return t.dec || t.rep; })) shape = 'fraction';
    var vtext = clValueText(value), frac = value.length === 1 && value[0].m === 1 && value[0].p === 0 ? value[0].c : null;
    if (shape === 'integer') { right = { key: 'cl-r-integer', params: { x: x } }; wrong = [{ key: 'cl-r-no-fraction', params: { x: x } }, { key: 'cl-r-never-ends', params: { x: x } }]; }
    else if (shape === 'fraction') { right = { key: 'cl-r-fraction', params: { x: x } }; wrong = [{ key: 'cl-r-never-ends', params: { x: x } }, { key: 'cl-r-no-fraction', params: { x: x } }]; }
    else if (shape === 'decimal') { right = { key: 'cl-r-decimal-ends', params: { x: x, f: clFracText(frac) } }; wrong = [{ key: 'cl-r-never-ends', params: { x: x } }, { key: 'cl-r-no-fraction', params: { x: x } }]; }
    else if (shape === 'repeating') { right = { key: 'cl-r-repeats', params: { x: x, f: clFracText(frac) } }; wrong = [{ key: 'cl-r-never-ends', params: { x: x } }, { key: 'cl-r-no-fraction', params: { x: x } }]; }
    else if (shape === 'pi') { right = { key: 'cl-r-pi', params: {} }; wrong = [{ key: 'cl-r-pi-fraction', params: {} }, { key: 'cl-r-pi-ends', params: {} }]; }
    else if (shape === 'root') {
      var m = simple[1].v[0], sq = clSquarefree(m);
      if (rational) { right = { key: 'cl-r-perfect-square', params: { m: m, k: sq[0] } }; wrong = [{ key: 'cl-r-root-never-ends', params: { m: m } }, { key: 'cl-r-all-roots', params: {} }]; }
      else { right = { key: 'cl-r-not-perfect', params: { m: m } }; wrong = [{ key: 'cl-r-root-fraction', params: { m: m } }, { key: 'cl-r-root-whole', params: { m: m } }]; }
    } else {
      // a sum or product (num-classify-sum-product): the part that stays irrational, or the plain value it works out to
      if (rational) { right = { key: 'cl-r-works-out', params: { x: x, v: vtext } }; wrong = [{ key: 'cl-r-has-root', params: {} }, { key: 'cl-r-part-never-ends', params: {} }]; }
      else {
        var irr = value.filter(function (t) { return t.m !== 1 || t.p !== 0; });
        // the part that stays, without its number in front: √3 for 2√3 + 1, π for 3π
        var bases = [];
        irr.forEach(function (t) { var b = clValueText([clTerm([1, 1], t.m, t.p)]); if (bases.indexOf(b) < 0) bases.push(b); });
        right = { key: 'cl-r-irrational-part', params: { x: x, i: bases.join(' + ') } };
        wrong = [{ key: 'cl-r-whole-part', params: {} }, { key: 'cl-r-can-round', params: { x: x } }];
      }
    }
    return { type: 'rational', vocab: CL_WORDS.rational, meaning: rational ? 'rational' : 'irrational', answer: rational ? 'rational' : 'irrational', right: right, wrong: wrong,
      skills: [shape === 'compound' ? 'num-classify-sum-product' : 'found-classify-rational'], topic: 'number', data: { shape: shape, value: vtext } };
  }
  // ---- tables and pairs
  var CL_TABLE_RE = /([a-z])\s*:\s*(-?\d+(?:\.\d+)?(?:\/\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?(?:\/\d+)?)+)\s*;\s*([a-z])\s*:\s*(-?\d+(?:\.\d+)?(?:\/\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?(?:\/\d+)?)+)/i;
  var CL_PAIR_RE = /\(\s*(-?\d+(?:\.\d+)?(?:\/\d+)?)\s*,\s*(-?\d+(?:\.\d+)?(?:\/\d+)?)\s*\)/g;
  function clNum(s) { var p = String(s).split('/'); return p.length === 2 ? Number(p[0]) / Number(p[1]) : Number(s); }
  // the minus signs a typed or pasted list may hold (−, –, the small and wide minus) read as '-'; one character for one,
  // so a match's place in the text stays the same
  function clDashes(text) { return String(text).replace(/[\u2212\u2013\uFE63\uFF0D]/g, '-'); }
  function clPairs(text) {
    text = clDashes(text);
    var m = CL_TABLE_RE.exec(text), pairs = [], i;
    if (m) {
      var xs = m[2].split(/\s*,\s*/).map(clNum), ys = m[4].split(/\s*,\s*/).map(clNum);
      if (xs.length !== ys.length || xs.length < 2) return null;
      for (i = 0; i < xs.length; i++) pairs.push([xs[i], ys[i]]);
      return { pairs: pairs, form: 'table', start: m.index, end: m.index + m[0].length };
    }
    var re = new RegExp(CL_PAIR_RE.source, 'g'), first = -1, last = -1, pm;
    while ((pm = re.exec(text))) { pairs.push([clNum(pm[1]), clNum(pm[2])]); if (first < 0) first = pm.index; last = pm.index + pm[0].length; }
    if (pairs.length < 2) return null;
    return { pairs: pairs, form: 'pairs', start: first, end: last };
  }
  function clTable(pairs) {
    var n = pairs.length, i, dx = pairs[1][0] - pairs[0][0], equal = true, diffs = [], ratios = [];
    for (i = 1; i < n; i++) {
      if (!near(pairs[i][0] - pairs[i - 1][0], dx, 1e-9)) equal = false;
      diffs.push(pairs[i][1] - pairs[i - 1][1]);
      ratios.push(pairs[i - 1][1] === 0 ? NaN : pairs[i][1] / pairs[i - 1][1]);
    }
    if (!equal || near(dx, 0, 1e-12) || n < 3) return null;
    var linear = diffs.every(function (d) { return near(d, diffs[0], 1e-9); });
    var expo = !linear && ratios.every(function (q) { return isFinite(q) && near(q, ratios[0], 1e-9); }) && !near(ratios[0], 1, 1e-9) && ratios[0] > 0;
    var y0 = pairs[0][1], y1 = pairs[1][1], d1 = diffs[0], k = ratios[0], right, wrong, answer;
    var fy = function (v) { return fmtNum(v); };
    if (linear) {
      answer = 'linear';
      right = { key: 'cl-r-same-amount', params: { d: fy(d1) } };
      wrong = [{ key: 'cl-r-same-factor-wrong', params: {} }, { key: d1 >= 0 ? 'cl-r-bigger-multiplies' : 'cl-r-smaller-divides', params: {} }];
    } else if (expo) {
      answer = 'exponential';
      right = { key: 'cl-r-same-factor', params: { k: fy(k) } };
      wrong = [{ key: 'cl-r-same-amount-wrong', params: {} }, { key: 'cl-r-first-step', params: { a: fy(y0), b: fy(y1), d: fy(d1) } }];
    } else {
      answer = 'neither';
      right = { key: 'cl-r-neither', params: {} };
      wrong = [{ key: 'cl-r-same-amount-wrong', params: {} }, { key: 'cl-r-same-factor-wrong', params: {} }];
    }
    return { answer: answer, right: right, wrong: wrong, data: { diffs: diffs, ratios: ratios } };
  }
  // ---- a list of terms: the same number added, or multiplied, each time (seq-identify-type; step A2), in exact
  // fractions. A list with no change at all is both, and fewer than three terms show no pattern: neither is asked
  var CL_SEQ_RE = /-?\d+(?:\.\d+)?(?:\/\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?(?:\/\d+)?){2,}/;
  function clSequence(text) {
    var m = CL_SEQ_RE.exec(clDashes(text)), i, terms, sub, div, d, k, right, wrong, answer;
    if (!m) return null;
    terms = m[0].split(/\s*,\s*/).map(function (x) {
      var p = x.split('/'), dec = (p[0].split('.')[1] || '').length, ten = Math.pow(10, dec);
      return clFrac(Math.round(Number(p[0]) * ten), ten * (p[1] ? Number(p[1]) : 1));
    });
    sub = function (a, b) { return clFrac(a[0] * b[1] - b[0] * a[1], a[1] * b[1]); };
    div = function (a, b) { return b[0] === 0 ? null : clFrac(a[0] * b[1], a[1] * b[0]); };
    // a value as the list writes its numbers: a decimal when the list has one, else a whole number or a fraction
    var say = function (f) { return m[0].indexOf('.') >= 0 ? String(Math.round(f[0] / f[1] * 1e6) / 1e6) : clFracText(f); };
    d = sub(terms[1], terms[0]); k = div(terms[1], terms[0]);
    if (terms.some(function (t) { return !isFinite(t[0]) || !isFinite(t[1]) || !t[1]; }) || d[0] === 0) return null;
    var adds = true, times = !!k && k[0] !== 0;
    for (i = 2; i < terms.length; i++) {
      var di = sub(terms[i], terms[i - 1]), ki = div(terms[i], terms[i - 1]);
      if (di[0] !== d[0] || di[1] !== d[1]) adds = false;
      if (!ki || !k || ki[0] !== k[0] || ki[1] !== k[1]) times = false;
    }
    if (adds) {
      answer = 'arithmetic';
      right = { key: 'cl-r-seq-diff', params: { d: say(d) } };
      wrong = [{ key: 'cl-r-seq-ratio-wrong', params: {} }, { key: d[0] > 0 ? 'cl-r-seq-grows' : 'cl-r-seq-shrinks', params: {} }];
    } else if (times) {
      answer = 'geometric';
      right = { key: 'cl-r-seq-ratio', params: { k: say(k) } };
      wrong = [{ key: 'cl-r-seq-diff-wrong', params: {} }, { key: 'cl-r-first-step', params: { a: say(terms[0]), b: say(terms[1]), d: say(d) } }];
    } else {
      answer = 'neither';
      right = { key: 'cl-r-seq-neither', params: {} };
      wrong = [{ key: 'cl-r-seq-diff-wrong', params: {} }, { key: 'cl-r-seq-ratio-wrong', params: {} }];
    }
    return { answer: answer, right: right, wrong: wrong, start: m.index, end: m.index + m[0].length, data: { terms: terms.map(function (t) { return t[0] / t[1]; }) } };
  }
  // ---- a story with a constant change or a constant factor (exp-linear-or-exp-context)
  var CL_CTX_EXP = /\b(doubles?|doubling|doubled|triples?|tripling|tripled|halves?|halving|halved|half of|loses half|half (?:its|of|the)|cut in half|quadruples?|multipl(?:y|ies|ied) by|by a factor of|por un factor de|times as (?:much|many|big|tall|large)|se duplica|se triplica|se reduce a la mitad|la mitad de|se multiplica por)\b|(\d+(?:[.,]\d+)?)\s*(%|percent|por ciento|porciento)/i;
  var CL_CTX_LIN = /\b(grows?|increases?|rises?|goes up|climbs?|gains?|adds?|earns?|saves?|charges?|costs?|pays?|puts? in|decreases?|drops?|falls?|loses?|shrinks?|declines?|goes down|takes? out|spends?|crece|aumenta|sube|gana|ahorra|cobra|cuesta|paga|agrega|añade|baja|pierde|disminuye|gasta|saca|quita)\b[^.;]*?\$?\s*(\d+(?:[.,]\d+)?)(?!\s*(?:%|percent|por ciento))/i;
  // the constant change is the number written next to "each week", "every year", "per day", "a month", "cada semana", ...
  var CL_CTX_EACH = /\$?\s*(\d+(?:[.,]\d+)?)(?!\s*(?:%|percent|por ciento))(?:\s+[a-záéíóúñ$]+){0,3}?\s+(?:each|every|per|a|an|cada|por|al)\s+[a-záéíóúñ]+/i;
  // which way a number in a story changes the amount: the word right before it ("loses 15%", "decreases by 20%",
  // "pierde el 15%"), else "80% as high" / "60% of the height" (the new amount is that part: 'of'), else "10% less",
  // else the last word of change before it in its sentence ("A town with less than 10,000 people grows 4%" grows)
  var CL_UP_W = /^(?:grows?|grew|growing|increas\w*|rises?|rising|rose|goes up|climbs?|climbing|gains?|gained|earns?|appreciat\w*|crec\w*|aumenta\w*|sub[eií]\w*|gan[aó]\w*)$/i;
  var CL_DOWN_W = /^(?:decreas\w*|drops?|falls?|fell|loses?|lost|losing|shrinks?|shrank|declin\w*|goes down|decays?|decaying|depreciat\w*|baj[aó]\w*|pierde\w*|perdi\w*|disminu\w*|reduc\w*|decrec\w*)$/i;
  function clDirection(s, at, end) {
    var sent = s.slice(0, at).split(/[.;!?](?!\d)/).pop(), after = s.slice(end), words, i;
    var prev = /([a-záéíóúñ]+)\s+(?:(?:by|about|around|nearly|almost|at|el|un|en|por|alrededor de|casi)\s+)*\$?\s*$/i.exec(sent);
    if (prev && CL_DOWN_W.test(prev[1])) return 'down';
    if (prev && CL_UP_W.test(prev[1])) return 'up';
    if (/^\s*(?:as (?:high|much|many|tall|large|big|long|far|heavy|fast)|of\b|del?\s)/i.test(after)) return 'of';
    if (/^\s*(?:less|smaller|lower|fewer|menos|menor)(?![a-z])/i.test(after)) return 'down';
    if (/^\s*(?:more|bigger|larger|higher|greater|m[aá]s|mayor)(?![a-z])/i.test(after)) return 'up';
    words = sent.replace(/goes (up|down)/gi, 'goes_$1').split(/[^a-záéíóúñ_]+/i);
    for (i = words.length - 1; i >= 0; i--) {
      var w = words[i].replace('_', ' ');
      if (CL_DOWN_W.test(w) || /^(?:less|smaller|fewer|menos|menor|halv\w*|half|mitad)$/i.test(w)) return 'down';
      if (CL_UP_W.test(w)) return 'up';
    }
    return 'up';
  }
  function clContext(story) {
    var s = String(story).replace(/\s+/g, ' ').trim(), em = CL_CTX_EXP.exec(s), lm = CL_CTX_LIN.exec(s), eachM = CL_CTX_EACH.exec(s);
    var right, wrong, answer, k = null, factorText;
    if (em) {
      var w = (em[1] || '').toLowerCase();
      if (em[2]) {
        var pct = Number(em[2].replace(',', '.')), dir = clDirection(s, em.index, em.index + em[0].length);
        k = dir === 'of' ? pct / 100 : dir === 'down' ? 1 - pct / 100 : 1 + pct / 100; factorText = String(Math.round(k * 10000) / 10000);
      }
      else if (/doubl|duplica/.test(w)) { k = 2; factorText = '2'; }
      else if (/tripl/.test(w)) { k = 3; factorText = '3'; }
      else if (/quadrupl/.test(w)) { k = 4; factorText = '4'; }
      else if (/half|halv|mitad/.test(w)) { k = 0.5; factorText = '1/2'; }
      else { var tm = /\b(?:by|por)\s+(?:a factor of\s+|un factor de\s+)?(\d+(?:[.,]\d+)?)/i.exec(s.slice(em.index)); factorText = tm ? tm[1] : null; }
      answer = 'exponential';
      right = { key: factorText ? 'cl-r-ctx-factor' : 'cl-r-ctx-factor-plain', params: { k: factorText } };
      wrong = [{ key: 'cl-r-ctx-add-wrong', params: {} }, em[2] ? { key: 'cl-r-ctx-percent-fixed', params: { p: em[2] } } : { key: 'cl-r-ctx-count-steps', params: {} }];
    } else if (lm) {
      answer = 'linear';
      right = { key: 'cl-r-ctx-same', params: { d: eachM ? eachM[1] : lm[2] } };
      var lnum = lm.index + lm[0].length - lm[2].length;
      wrong = [{ key: 'cl-r-ctx-mult-wrong', params: {} }, { key: clDirection(s, lnum, lnum + lm[2].length) === 'down' ? 'cl-r-ctx-shrinks-divides' : 'cl-r-ctx-grows-multiplies', params: {} }];
    } else return null;
    return { answer: answer, right: right, wrong: wrong, data: { factor: k } };
  }
  // ---- a relation given as pairs or a table (func-is-function)
  function clFunction(pairs) {
    var byX = {}, order = [], i, dup = null, outSeen = {}, outDup = null, distinct = 0;
    for (i = 0; i < pairs.length; i++) {
      var kx = String(pairs[i][0]), ky = String(pairs[i][1]);
      if (byX[kx] === undefined) { byX[kx] = ky; order.push(kx); }
      else if (byX[kx] !== ky && !dup) dup = { x: fmtNum(pairs[i][0]), a: fmtNum(Number(byX[kx])), b: fmtNum(pairs[i][1]) };
      if (outSeen[ky] && outSeen[ky] !== kx && !outDup) outDup = fmtNum(pairs[i][1]);
      if (!outSeen[ky]) { outSeen[ky] = kx; distinct++; }
    }
    var right, wrong;
    if (dup) {
      right = { key: 'cl-r-input-twice', params: dup };
      wrong = [{ key: 'cl-r-list-of-pairs', params: {} }, outDup ? { key: 'cl-r-output-twice-wrong', params: { y: outDup } } : { key: 'cl-r-rule-outputs', params: {} }];
    } else {
      right = { key: 'cl-r-inputs-once', params: {} };
      wrong = [outDup ? { key: 'cl-r-output-twice-not', params: { y: outDup } } : { key: 'cl-r-rule-outputs', params: {} }, { key: 'cl-r-list-of-pairs', params: {} }];
    }
    return { isFunction: !dup, right: right, wrong: wrong, data: { repeated: dup } };
  }
  // ---- a data list: outliers by the 1.5 × IQR rule, a lopsided shape by how far the mean sits from the median
  function clDataList(text) {
    text = clDashes(text);
    var re = /-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){3,}/g, best = null, m;
    while ((m = re.exec(text))) if (!best || m[0].length > best[0].length) best = m;
    if (!best) return null;
    return { values: best[0].split(/\s*,\s*/).map(Number), start: best.index, end: best.index + best[0].length };
  }
  function clMedianOf(a) { var n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
  function clStats(values) {
    var a = values.slice().sort(function (p, q) { return p - q; }), n = a.length, half = Math.floor(n / 2);
    var med = clMedianOf(a), q1 = clMedianOf(a.slice(0, half)), q3 = clMedianOf(a.slice(n - half)), iqr = q3 - q1;
    var mean = a.reduce(function (s, v) { return s + v; }, 0) / n, range = a[n - 1] - a[0];
    var lo = q1 - CLASSIFY_STAT.outlierIqr * iqr, hi = q3 + CLASSIFY_STAT.outlierIqr * iqr;
    var outliers = a.filter(function (v) { return v < lo - 1e-9 || v > hi + 1e-9; });
    var gap = Math.abs(mean - med), skewed = iqr > 0 ? gap > CLASSIFY_STAT.skewIqr * iqr : (range > 0 && gap > CLASSIFY_STAT.skewRange * range);
    return { sorted: a, mean: mean, median: med, q1: q1, q3: q3, iqr: iqr, range: range, outliers: outliers, skewed: skewed, min: a[0], max: a[n - 1] };
  }
  function clCenter(values, which) {
    var st = clStats(values), robust = st.outliers.length > 0 || st.skewed, right, wrong;
    var dec = function (v) { return String(Math.round(v * 100) / 100); };
    var mean = dec(st.mean), med = dec(st.median), out = st.outliers.map(dec).join(', '), spread = which === 'spread';
    if (st.outliers.length) {
      right = { key: spread ? 'cl-r-outlier-spread' : 'cl-r-outlier', params: { v: out } };
      wrong = [{ key: spread ? 'cl-r-sd-every-value' : 'cl-r-mean-every-value', params: {} }, { key: 'cl-r-balanced-wrong', params: {} }];
    } else if (st.skewed) {
      right = { key: 'cl-r-skewed', params: { m: mean, md: med } };
      wrong = [{ key: spread ? 'cl-r-sd-every-value' : 'cl-r-mean-every-value', params: {} }, { key: 'cl-r-balanced-wrong', params: {} }];
    } else {
      right = { key: 'cl-r-balanced', params: { m: mean, md: med } };
      wrong = [{ key: 'cl-r-max-outlier-wrong', params: { v: fmtNum(st.max) } }, { key: spread ? 'cl-r-iqr-always' : 'cl-r-median-always', params: {} }];
    }
    return { answer: spread ? (robust ? 'IQR' : 'standard deviation') : (robust ? 'median' : 'mean'), right: right, wrong: wrong,
      data: { mean: st.mean, median: st.median, iqr: st.iqr, outliers: st.outliers, skewed: st.skewed } };
  }
  // ---- the reader
  var CL_RAT_Q = /^(?:is|¿?\s*es)\s+(.+?)\s+(?:rational or irrational|irrational or rational|a rational or (?:an )?irrational number|racional o irracional|irracional o racional|un n[uú]mero racional o irracional)\s*\??\s*$/i;
  var CL_RAT_C = /^(?:classify|clasifica|clasifique)\s+(?:the number\s+|el n[uú]mero\s+)?(.+?)\s+(?:as|como)\s+(?:rational or irrational|racional o irracional)\s*\.?\s*$/i;
  var CL_RAT_S = /^(?:classify|clasifica|clasifique)\s+(?:the number\s+|el n[uú]mero\s+)?([^a-wyz]+?)\s*\.?\s*$/i;
  var CL_LIN_EXP = /\b(?:linear or exponential|exponential or linear|lineal o exponencial|exponencial o lineal)\b/i;
  // "arithmetic or geometric", in either order, with ", or neither" after it or not (a list of terms; step A2)
  var CL_SEQ = /\b(?:arithmetic\s*(?:,|or)\s+geometric|geometric\s*(?:,|or)\s+arithmetic|aritm[eé]tica\s*(?:,|o)\s+geom[eé]trica|geom[eé]trica\s*(?:,|o)\s+aritm[eé]tica)\b/i;
  var CL_TABLE_S = /^(?:classify|clasifica|clasifique)\s+(?:the table|this table|la tabla|esta tabla)\b/i;
  var CL_CTX_S = /^(?:classify|clasifica|clasifique)\s+(?:the change|this change|the situation|el cambio|este cambio|la situaci[oó]n)\s*(?::|\.(?!\d))?\s*/i;
  var CL_FUNC_Q = /^(?:is|does|¿?\s*es|¿?\s*(?:esta|la) relaci[oó]n es)\b[^?{(]*?\b(?:a function|function|una funci[oó]n|funci[oó]n)\b[^?{(]*\?/i;
  // "Is the relation {(1, 2), (2, 3), (1, 4)} a function?": the set written before the question word
  var CL_FUNC_SET = /^(?:is|¿?\s*es)\s+(?:the relation\s+|this relation\s+|the set\s+|la relaci[oó]n\s+|esta relaci[oó]n\s+|el conjunto\s+)?\{[^{}?]*\}\s+(?:a function|una funci[oó]n)\s*\?\s*$/i;
  var CL_FUNC_S = /^(?:classify|clasifica|clasifique)\s+(?:the relation|this relation|the set|la relaci[oó]n|esta relaci[oó]n|el conjunto)\b/i;
  var CL_ONE_OUT = /^(?:does (?:each|every) input have (?:just|only|exactly)? ?one output|¿?\s*(?:cada|toda) entrada tiene (?:una sola|solo una|exactamente una) salida)\s*\?/i;
  var CL_CENTER = /\b(?:mean or (?:the )?median|median or (?:the )?mean|which (?:measure of )?center|which measure of central tendency|(?:best|better) center|media o (?:la )?mediana|mediana o (?:la )?media|qu[eé] (?:medida de )?centro)\b/i;
  // the spread question names both choices, or asks which spread ("Find the standard deviation of ..." is not one)
  var CL_SPREAD = /\b(?:(?:the )?(?:iqr|interquartile range) or (?:the )?standard deviation|(?:the )?standard deviation or (?:the )?(?:iqr|interquartile range)|which (?:measure of )?spread|(?:best|better) (?:measure of )?spread|(?:el )?rango intercuart[ií]l(?:ico)? o (?:la )?desviaci[oó]n (?:est[aá]ndar|t[ií]pica)|(?:la )?desviaci[oó]n (?:est[aá]ndar|t[ií]pica) o (?:el )?rango intercuart[ií]l(?:ico)?|qu[eé] (?:medida de )?dispersi[oó]n)\b/i;
  var CL_COMPARE = /\b(?:greater|larger|bigger|smaller|less|lesser|higher|lower|more|mayor|menor|m[aá]s grande|m[aá]s peque[nñ])\b/i;
  function clSeed(text) { var hsh = 5381; for (var i = 0; i < text.length; i++) hsh = ((hsh << 5) + hsh + text.charCodeAt(i)) | 0; return hsh >>> 0; }
  // 32-bit integer multiply, written out (the same results as Math.imul). The engine's own code is ES5 syntax; a few
  // ES2015 library calls every supported browser has (Number.isInteger, Math.hypot) are used as they are.
  function clImul(x, y) {
    var xh = (x >>> 16) & 0xffff, xl = x & 0xffff, yh = (y >>> 16) & 0xffff, yl = y & 0xffff;
    return ((xl * yl) + (((xh * yl + xl * yh) << 16) >>> 0)) | 0;
  }
  function clShuffle(list, seed) {
    var a = seed >>> 0, out = list.slice();
    var rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = clImul(t ^ (t >>> 15), t | 1); t ^= t + clImul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var tmp = out[i]; out[i] = out[j]; out[j] = tmp; }
    return out;
  }
  function clFinish(text0, body, c) {
    var reasons = [{ key: c.right.key, params: c.right.params, right: true }].concat(c.wrong.map(function (w) { return { key: w.key, params: w.params, right: false }; }));
    var P = { ok: true, raw: text0, body: body, kind: 'classify', verb: 'classify', topic: c.topic, variable: null, answerText: c.answer, normalized: normalize(body) };
    P.classify = { type: c.type, vocab: c.vocab, answer: c.answer, answerEs: CL_ES_WORD[c.answer] || c.answer, meaning: c.meaning || c.answer, yesNo: !!c.yesNo, skills: c.skills, reasons: clShuffle(reasons, clSeed(clPlain(text0))), data: c.data || {} };
    return P;
  }
  // the story of a linear-or-exponential question: every sentence but the one that asks it
  function clStory(text) {
    var parts = String(text).match(/(?:[^.?!]|\.(?=\d))+[.?!]*/g) || [];   // a decimal point (0.5, 2.5%) is not a sentence end
    return parts.filter(function (p) { return !CL_LIN_EXP.test(p); }).join(' ').replace(/\s+/g, ' ').replace(/^\s*[¿?]\s*/, '');
  }
  function readClassify(raw) {
    var text0 = String(raw == null ? '' : raw).trim(), m, c, pairs, list;
    if (!text0) return null;
    // rational or irrational: a question, "classify … as …", or "classify <number>"
    if ((m = CL_RAT_Q.exec(text0)) || (m = CL_RAT_C.exec(text0)) || (!CL_TABLE_S.test(text0) && !CL_CTX_S.test(text0) && !CL_FUNC_S.test(text0) && (m = CL_RAT_S.exec(text0)))) {
      c = clRational(m[1]);
      return c ? clFinish(text0, m[1].trim(), c) : null;
    }
    // linear or exponential: a table or pairs, else a story
    if (CL_LIN_EXP.test(text0) || CL_TABLE_S.test(text0) || CL_CTX_S.test(text0)) {
      pairs = CL_CTX_S.test(text0) ? null : clPairs(text0);
      if (pairs) {
        c = clTable(pairs.pairs);
        if (!c) return null;
        return clFinish(text0, text0.slice(pairs.start, pairs.end), { type: 'table', vocab: CL_WORDS.table, answer: c.answer, right: c.right, wrong: c.wrong, skills: ['exp-linear-or-exp-table'], topic: 'exponential', data: c.data });
      }
      var story = CL_CTX_S.test(text0) ? text0.replace(CL_CTX_S, '') : clStory(text0);
      if (!story.trim()) return null;
      c = clContext(story);
      if (!c) return null;
      return clFinish(text0, story.trim(), { type: 'context', vocab: CL_WORDS.context, answer: c.answer, right: c.right, wrong: c.wrong, skills: ['exp-linear-or-exp-context'], topic: 'exponential', data: c.data });
    }
    // arithmetic or geometric: a list of at least three terms
    if (CL_SEQ.test(text0)) {
      c = clSequence(text0);
      return c ? clFinish(text0, text0.slice(c.start, c.end), { type: 'sequence', vocab: CL_WORDS.sequence, answer: c.answer, right: c.right, wrong: c.wrong, skills: ['seq-identify-type'], topic: 'exponential', data: c.data }) : null;
    }
    // a function? pairs or a table; a yes / no question, "does each input have one output?", or "classify the relation"
    if (CL_FUNC_Q.test(text0) || CL_FUNC_SET.test(text0) || CL_FUNC_S.test(text0) || CL_ONE_OUT.test(text0)) {
      pairs = clPairs(text0);
      if (!pairs) return null;
      c = clFunction(pairs.pairs);
      var yesNo = !CL_FUNC_S.test(text0), oneOut = CL_ONE_OUT.test(text0);
      var vocab = oneOut ? CL_WORDS.yesno : CL_WORDS['function'], answer = oneOut ? (c.isFunction ? 'yes' : 'no') : (c.isFunction ? 'function' : 'not a function');
      return clFinish(text0, text0.slice(pairs.start, pairs.end), { type: 'function', vocab: vocab, answer: answer, meaning: c.isFunction ? 'function' : 'not a function', yesNo: yesNo, right: c.right, wrong: c.wrong, skills: ['func-is-function'], topic: 'function', data: c.data });
    }
    // which center, which spread: a data list of at least four numbers
    var spread = CL_SPREAD.test(text0), center = CL_CENTER.test(text0);
    // "Which is greater, the mean or the median?" compares two values: not a question of which one fits the data
    if ((spread || center) && CL_COMPARE.test(text0)) return null;
    if (spread || center) {
      list = clDataList(text0);
      if (!list) return null;
      var which = spread && !center ? 'spread' : center && !spread ? 'center' : (/\b(?:spread|dispersi[oó]n)\b/i.test(text0) ? 'spread' : 'center');
      c = clCenter(list.values, which);
      return clFinish(text0, text0.slice(list.start, list.end), { type: which, vocab: CL_WORDS[which], answer: c.answer, right: c.right, wrong: c.wrong, skills: ['stat-shape-center'], topic: 'statistics', data: c.data });
    }
    return null;
  }
  // the item a classify problem asks about, as one key (verifyExample: an example on the student's own item is refused):
  // a number or a sum / product by its exact value, a table or pairs by its points (a table and a pairs list of the
  // same points are the same item, whatever the question), a data list by its sorted values, a story by its plain words
  function clItemKey(P) {
    if (!P || P.kind !== 'classify') return null;
    var type = P.classify.type, pr, dl;
    if (type === 'rational') {
      // by its exact value, so the same number reordered or respelled ("4 + √3" and "√3 + 4", "sqrt 8" and "√8") is the
      // same item
      var tk = clTokens(P.body), val = null;
      try { val = tk && tk.length ? clParse(tk) : null; } catch (e) { val = null; }
      if (val) return 'n:' + val.map(function (t) { return t.m + '|' + t.p + '|' + t.c[0] + '/' + t.c[1]; }).sort().join(';');
      return 'n:' + normalize(P.body).replace(/\s+/g, '');
    }
    if (type === 'table' || type === 'function') {
      pr = clPairs(P.raw);
      if (pr) return 'p:' + pr.pairs.map(function (q) { return fmtNum(q[0]) + ',' + fmtNum(q[1]); }).sort().join(';');
    }
    if (type === 'sequence') return 'l:' + P.classify.data.terms.join(',');
    if (type === 'center' || type === 'spread') {
      dl = clDataList(P.raw);
      if (dl) return 'd:' + dl.values.slice().sort(function (a, b) { return a - b; }).join(',');
    }
    return 's:' + clPlain(P.body);
  }
  // the classification a line gives: a word of the vocabulary (yes / no too on a yes / no question), or null. The
  // word may stand alone ("irrational", "La mediana"), close a short sentence ("√50 is irrational", "So it is not a
  // function"), or open one with its reason ("Median, because 40 is far away"); yes / no open the line ("No, 1 repeats").
  // A word right after "not" / "no" / "isn't" that is not itself a "not" phrase ("it is not rational") reads as nothing,
  // and so does a line with two different words: such a line is work before the answer and is not judged.
  var CL_FILLER = /^(?:the answer is|my answer is|answer|it is|its|it|this is|this|es|la respuesta es|respuesta|lo es|is|so)\s*:?\s*/;
  var CL_NEG = /(?:^| )(?:not|no|isnt|arent|cant|cannot|couldnt|wont|doesnt|nunca|never|jamas)(?: [a-z]+)?$/;
  // "the median is better than the mean", "the median is the best one", "the median instead of the mean": the word the
  // line chooses is the one before the comparison, so the comparison is left out before the word is read
  var CL_PREFER = / (?:(?:is|es|would be|seria) )?(?:(?:a|the|la|el) )?(?:better|best|mejor)(?: (?:one|choice|measure|fit|option|opcion|medida|eleccion))?(?: (?:than|then|over|que|instead of|en vez de|en lugar de)(?: .*)?)?$| (?:rather than|instead of|en vez de|en lugar de) .*$/;
  var CL_BECAUSE = /^(?:because|since|as|porque|ya que|pues)(?: |$)/;
  function clWordOf(P, raw) {
    var V = P.classify.vocab, t = clPlain(raw), k, i, form, best = null;
    var tp = t.replace(CL_PREFER, '').trim();
    if (tp && tp !== t) t = tp;
    var t2 = t.replace(CL_FILLER, '').trim();
    var yn = P.classify.yesNo && V !== CL_WORDS.yesno;
    var asKey = function (tb, key) { return tb === CL_WORDS.yesno && V !== CL_WORDS.yesno ? (key === 'yes' ? 'function' : 'not a function') : key; };
    var tables = yn ? [V, CL_WORDS.yesno] : [V];
    for (var ti = 0; ti < tables.length; ti++) {
      var tb = tables[ti], isYn = tb === CL_WORDS.yesno;
      for (k in tb) if (Object.prototype.hasOwnProperty.call(tb, k)) {
        for (i = 0; i < tb[k].length; i++) {
          form = tb[k][i];
          var where = null;
          if (t === form || t2 === form) where = 'all';
          else if (isYn) { if (t.indexOf(form + ' ') === 0) where = 'start'; }
          else if (t.length > form.length && t.slice(-form.length - 1) === ' ' + form) where = 'end';
          else if (t2.indexOf(form + ' ') === 0 && CL_BECAUSE.test(t2.slice(form.length + 1))) where = 'start';
          if (!where) continue;
          var negated = where === 'end' && !/(?:^| )(?:not|no|isnt)(?: |$)/.test(form) && CL_NEG.test(t.slice(0, t.length - form.length - 1));
          if (!best || form.length > best.form.length || (form.length === best.form.length && where === 'all')) best = { key: negated ? null : asKey(tb, k), form: form, where: where, yn: isYn };
        }
      }
    }
    if (!best || !best.key) return null;
    // "No, it is not a function" / "Yes, it is a function": the rest of the line may say the same thing, never the other
    if (best.yn && best.where === 'start') {
      var rest = t.slice(best.form.length + 1).trim(), other = rest ? clWordOf({ classify: { vocab: V, yesNo: false } }, rest) : null;
      if (other && other !== best.key) return null;
    }
    return best.key;
  }
  // a work line of a classify problem that holds a false number statement: each piece between ", " or ";" that has an
  // "=" and reads as numbers only (no letters, no "..." or "≈") is checked exactly
  function clFalseArithmetic(raw) {
    var pieces = String(raw || '').split(/;|,\s+/), j, L;
    for (j = 0; j < pieces.length; j++) {
      if (pieces[j].indexOf('=') < 0 || /\.\.\.|…|≈/.test(pieces[j])) continue;
      try { L = parseLine(normalize(pieces[j])); } catch (e) { L = null; }
      if (L && !L.error && L.kind === 'statement' && !L.special && !L.vars.length && !stmtTruth(L, 0)) return true;
    }
    return false;
  }
  function checkClassify(P, lineTexts, opts) {
    var lines = [], firstWrong = -1, firstUnreadable = -1, answered = -1, lastOkIndex = -1, nonEmpty = 0, i;
    for (i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (!String(lineTexts[i] || '').trim()) { r.status = 'empty'; continue; }
      nonEmpty++;
      if (answered >= 0 || firstWrong >= 0) continue;
      var w = clWordOf(P, lineTexts[i]);
      if (!w) {
        // work before the answer: its words are not judged, but a number statement in it must be true ("√49 = 8" or
        // "10 − 7 = 9" is flagged as in every other problem; "mean = 10.4" has a word and is left alone)
        r.normalized = normalize(lineTexts[i]);
        if (clFalseArithmetic(lineTexts[i])) { r.status = 'wrong'; r.reason = 'false-arithmetic'; r.prevIndex = lastOkIndex; r.diag = { tags: [], facts: {} }; firstWrong = i; continue; }
        r.status = 'side'; r.note = 'side calculation'; continue;
      }
      r.normalized = clPlain(lineTexts[i]); r.simplified = w; r.prevIndex = -1;
      if (w === P.classify.answer) { r.status = 'ok'; answered = i; lastOkIndex = i; }
      else {
        r.status = 'wrong'; r.reason = 'classify'; firstWrong = i;
        withMsg(r, 'cl-why-' + P.classify.type, { x: P.body });
        var tags = [];
        // the slip's name depends on the word written alone, never on the answer: naming it only when the answer is not
        // "neither" would let a student who wrote "linear" tell "exponential" from "neither" by whether a name shows
        if ((P.classify.type === 'table' || P.classify.type === 'context') && (w === 'linear' || w === 'exponential')) tags.push('add-vs-multiply');
        if (P.classify.type === 'sequence' && w !== 'neither') tags.push('add-vs-multiply');
        r.diag = { tags: tags, facts: { correctSolution: P.answerText, given: w } };
      }
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (answered >= 0) state = 'complete';
    else if (nonEmpty) { state = 'incomplete'; msg = withMsg({}, 'cl-fin-' + (P.classify.vocab === CL_WORDS.yesno ? 'yesno' : P.classify.type), {}); }
    else state = 'empty';
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable, lastOkIndex: lastOkIndex, state: state,
      message: msg ? msg.message : null, messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1,
      reasons: P.classify.reasons.map(function (x) { return { key: x.key, params: x.params, right: x.right }; })
    };
  }
  // the leak guard for a classify problem: a sentence that names the right word and no other option gives it away
  // ("Is it rational or irrational?" names both and is fine; "So it is rational." is a leak), and so does a sentence
  // that names no option but rules out every option but the right one ("It is not rational.", "No es racional.", "It
  // is not linear and it is not exponential."). Every way the checker reads an answer counts as naming it (the Spanish
  // words, "average", "promedio", "RIC", "SD", "no es una función", "ni lineal ni exponencial"), and so do
  // "exponentially" / "linearly" and "the middle value" for the median ("The average is close to the middle value"
  // names both). Yes / no count only when they stand alone, follow "the answer is", or open a sentence about the
  // relation ("No, it does not.", "Sí, es"), so a hint's "No input repeats" or "Yes, that's the move" is not a leak.
  var CL_ADVERB = { linear: ['linearly', 'linealmente'], exponential: ['exponentially', 'exponencialmente'],
    median: ['middle value', 'the middle value', 'valor del centro', 'el valor del centro', 'valor central', 'el valor central'] };
  var CL_LEAK_NEG = /(?:^| )(?:not|no|isnt|arent|cant|cannot|couldnt|wont|doesnt|never|nunca|jamas|ni|nor|neither)(?: [a-zñ]+){0,2} $/;
  var CL_LEAK_OPEN = /^\s*[¿¡]?\s*(yes|no|s[ií])\s*[,:—–-]?\s+(?:it|this relation|the relation|each input|every input|no es|es|lo es|no lo es|esta relaci[oó]n|la relaci[oó]n|cada entrada)(?![a-záéíóúñ])/i;
  function classifyLeak(t, P) {
    var V = P.classify.vocab, right = P.classify.answer, keys = Object.keys(V), forms = [], seen = {}, i;
    var yn = P.classify.yesNo && V !== CL_WORDS.yesno;
    function add(key, form) { var f = clPlain(form); if (f && !seen[key + '|' + f]) { seen[key + '|' + f] = true; forms.push({ key: key, form: f }); } }
    keys.forEach(function (key) {
      add(key, key); add(key, CL_ES_WORD[key] || '');
      V[key].forEach(function (f) { add(key, f); });
      (CL_ADVERB[key] || []).forEach(function (f) { add(key, f); });
    });
    if (yn) {
      CL_WORDS.yesno.yes.forEach(function (f) { add('function', f); });
      CL_WORDS.yesno.no.forEach(function (f) { add('not a function', f); });
    }
    forms.sort(function (a, b) { return b.form.length - a.form.length; });
    var raws = String(t).split(/(?:[!?;]|\.(?!\d))+/);   // a decimal point (10.4) is not a sentence end
    for (i = 0; i < raws.length; i++) {
      var rest = ' ' + clPlain(raws[i]) + ' ', pos = {}, neg = {}, opens = CL_LEAK_OPEN.exec(raws[i]);
      if (!rest.trim()) continue;
      forms.forEach(function (f) {
        var word = f.form;
        if (word === 'yes' || word === 'si' || word === 'no') {
          if (rest.trim() === word || new RegExp('(?:answer|respuesta) (?:is|es) ' + word + '(?: |$)').test(rest) || (opens && clPlain(opens[1]) === word)) pos[f.key] = true;
          return;
        }
        var re = new RegExp('(^| )' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?= |$)'), m;
        while ((m = re.exec(rest))) {
          var at = m.index + m[1].length;
          if (CL_LEAK_NEG.test(rest.slice(0, at))) neg[f.key] = true; else pos[f.key] = true;
          rest = rest.slice(0, at) + '#' + rest.slice(at + word.length);
        }
      });
      var named = Object.keys(pos);
      if (named.length === 1 && named[0] === right) return { form: right };
      if (!named.length && Object.keys(neg).length) {
        var left = keys.filter(function (key) { return !neg[key]; });
        if (left.length === 1 && left[0] === right) return { form: right };
      }
    }
    return null;
  }

  // ---- interpret (extension 9, Part 4) ----
  // A meaning question in context ("In C = 12n + 30, what does 30 mean?", "What does f(3) = 45 mean?", "What is a sensible
  // domain?", "Does this show that … causes …?", "Which grows faster after year 5?") answered by choosing one of 3 or 4
  // written options. The problem text carries its options in both languages and its own key, in markup the page never
  // shows (interpretShow gives the words without it):
  //   <English stem> (A) <option> (B) <option> (C) <option> [(D) <option>] [es] <Spanish stem> (A) … [key B] [skill <id>]
  //   [tag C <mistake id>] …
  // A text with only one language is "<stem> (A) …" (English) or "[es] <stem> (A) …" (Spanish; src/examples.js esProblem).
  // The engine judges the choice from that key alone (never an AI). A line is a choice when it gives one letter ("B",
  // "(b)", "B because …", "the answer is B", "opción B") or the words of one option in English or Spanish (the whole
  // option, or every word only that option has; a minus sign in front of a number counts, "−28" is not "28"); two letters
  // ("A or B"), "not B", or the words of two options are no answer, but one letter beside a refused one ("B, not D") is
  // that letter. A pick that is not the key is flagged with a short nudge chosen by that option's tag (a mistake id), never
  // the key's words or letter (interpretLeak checks every nudge, and a capital key letter standing alone, "Try B."). answerText is the key's letter, "(B)", the same in
  // both languages. The page asks for the meaning in the student's own words after the right pick and keeps them in
  // memory only; the engine never reads or grades them.
  //   readInterpret(raw) → P or null; checkInterpret(P, lines) → the result shape of check(); interpretLeak(text, P);
  //   inItemKey(P) (verifyExample: an example is never the student's own question); interpretText(raw, lang) → the
  //   problem in one language with its markup; interpretShow(raw, lang) → { stem, options: [{ letter, text }] } or null.
  MESSAGES['in-fin'] = 'Now choose one answer. Write its letter or the words of that choice.';
  MESSAGES['in-one'] = 'Pick just one answer. Write one letter or the words of one choice.';
  MESSAGES['in-nudge'] = 'Read the question again, then read each choice. Which one fits the story best?';
  MESSAGES['in-nudge-rate-start-swap'] = 'Look at which number goes with the letter that changes. Does that number change the total again and again, or only one time?';
  MESSAGES['in-nudge-input-output-swap'] = 'Look at the number inside the parentheses and the number after the equal sign. Which one is the input, and which one is the output?';
  MESSAGES['in-nudge-non-viable-answer'] = 'Think about the story. Could every one of those values really happen, like a negative time or half a ticket?';
  MESSAGES['in-nudge-intercept-axis-swap'] = 'Think about where each point sits on the graph. Is it where the graph meets the x-axis or the y-axis?';
  MESSAGES['in-nudge-mixed-measures'] = 'Compare the same kind of number for both groups. Which numbers tell the middle, and which tell how spread out the data is?';
  MESSAGES['in-nudge-center-only'] = 'A full comparison talks about the middle and the spread. Does that choice say something about both?';
  MESSAGES['in-nudge-correlation-as-cause'] = 'What else could make both of these change together? Read each choice again with that in mind.';
  MESSAGES['in-nudge-early-values-only'] = 'Look past the first few values. What happens to each one as the inputs keep growing?';
  var IN_MARK = /\[\s*(key|skill|tag)\s+([^\[\]]*?)\s*\]/gi;
  var IN_ES = /\s*\[\s*es\s*\]\s*/i;
  var IN_OPT = /(^|\s)\(([A-D])\)\s+/g;
  var IN_LETTERS = 'ABCD';
  var IN_STOP = { the: 1, a: 1, an: 1, of: 1, to: 1, 'in': 1, on: 1, 'for': 1, and: 1, or: 1, is: 1, are: 1, it: 1, its: 1, each: 1, per: 1, that: 1, 'this': 1,
    'with': 1, at: 1, by: 1, as: 1, be: 1, from: 1, than: 1, how: 1, what: 1, when: 1, which: 1, there: 1, they: 1, their: 1, has: 1, have: 1, was: 1, were: 1,
    el: 1, la: 1, los: 1, las: 1, un: 1, una: 1, unos: 1, unas: 1, de: 1, del: 1, al: 1, en: 1, por: 1, para: 1, y: 1, o: 1, es: 1, son: 1, que: 1, cada: 1,
    con: 1, se: 1, su: 1, sus: 1, lo: 1, como: 1, hay: 1, mas: 1, muy: 1 };
  // the words a student may put before or after a letter ("the answer is B", "B because …", "opción B")
  // (review fix: also the words that come before a pick of A, "I think a", "I'd go with a", "probably a", "creo que a")
  var IN_CUE = { answer: 1, option: 1, choice: 1, letter: 1, pick: 1, picked: 1, choose: 1, chose: 1, is: 1, opcion: 1, respuesta: 1, letra: 1, elijo: 1, escojo: 1, elegi: 1, es: 1, la: 1, el: 1, my: 1, mi: 1,
    think: 1, say: 1, guess: 1, 'with': 1, go: 1, probably: 1, maybe: 1, its: 1, que: 1, digo: 1, creo: 1, quizas: 1 };
  // the words that may come right after a pick of A ("A I think", "a is right", "a creo")
  var IN_A_NEXT = { i: 1, think: 1, is: 1, es: 1, creo: 1, yo: 1, probably: 1, maybe: 1, fits: 1 };
  var IN_BECAUSE = { because: 1, since: 1, cause: 1, bc: 1, porque: 1, pues: 1, ya: 1 };
  var IN_JOIN = { or: 1, o: 1, u: 1, and: 1, y: 1, e: 1 };   // "A or B", "A y C": a letter beside another
  var IN_NOT = { not: 1, no: 1, isnt: 1, nor: 1, ni: 1, never: 1, nunca: 1 };
  // the plain words of a text: lower case, no accents, no punctuation; a minus sign in front of a number is kept as the
  // word "neg" (review fix: "n = −28 shirts" and "n = 28 shirts" are two different choices), never a minus between two
  // terms ("t − 2", "x-2")
  function inPlain(s) {
    return stripAccents(String(s || '').toLowerCase().replace(/(^|[^a-z0-9)\]])[\u2212\u2013-](?=\d)/g, '$1 neg '), true)
      .replace(/[’']/g, '').replace(/[^a-z0-9ñ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function inSplit(part) {
    var marks = [], m, i;
    part = String(part || '').replace(/\s+/g, ' ').trim();
    if (!part) return null;
    IN_OPT.lastIndex = 0;
    while ((m = IN_OPT.exec(part))) marks.push({ letter: m[2], at: m.index + m[1].length, end: IN_OPT.lastIndex });
    if (marks.length < 3 || marks.length > 4) return null;
    for (i = 0; i < marks.length; i++) if (marks[i].letter !== IN_LETTERS.charAt(i)) return null;
    var stem = part.slice(0, marks[0].at).trim(), options = [];
    for (i = 0; i < marks.length; i++) options.push(part.slice(marks[i].end, i + 1 < marks.length ? marks[i + 1].at : part.length).trim());
    if (!stem || options.some(function (o) { return !o; })) return null;
    return { stem: stem, options: options };
  }
  // the markup of a text: { key, skill, tags: { letter: id }, en, es } (the two parts as written), or null
  function inParse(raw) {
    var text0 = String(raw == null ? '' : raw).trim(), out = { key: null, skill: null, tags: {}, en: '', es: '' }, m, bad = false;
    if (!/\[\s*key\s+[A-D]\s*\]/i.test(text0)) return null;
    IN_MARK.lastIndex = 0;
    while ((m = IN_MARK.exec(text0))) {
      var what = m[1].toLowerCase(), val = m[2];
      if (what === 'key') { if (out.key || !/^[A-D]$/i.test(val)) bad = true; else out.key = val.toUpperCase(); }
      else if (what === 'skill') out.skill = val;
      else { var tg = /^([A-D])\s+([a-z][a-z0-9-]*)$/i.exec(val); if (tg) out.tags[tg[1].toUpperCase()] = tg[2]; else bad = true; }
    }
    if (bad || !out.key) return null;
    var rest = text0.replace(IN_MARK, ' ').replace(/\s+/g, ' ').trim(), parts = rest.split(IN_ES);
    if (parts.length > 2 || /\[|\]/.test(rest.replace(IN_ES, ' '))) return null;
    out.en = parts[0].trim(); out.es = parts.length > 1 ? parts[1].trim() : '';
    return out;
  }
  function inDistinct(words, others) {
    return words.filter(function (w, i) { return !IN_STOP[w] && words.indexOf(w) === i && others.indexOf(w) < 0; });
  }
  function readInterpret(raw) {
    var M = inParse(raw);
    if (!M) return null;
    var A = M.en ? inSplit(M.en) : null, B = M.es ? inSplit(M.es) : null;
    if ((M.en && !A) || (M.es && !B) || (!A && !B)) return null;
    var n = (A || B).options.length;
    if (A && B && A.options.length !== B.options.length) return null;
    if (IN_LETTERS.indexOf(M.key) >= n) return null;
    var options = [], i;
    for (i = 0; i < n; i++) options.push({ letter: IN_LETTERS.charAt(i), en: A ? A.options[i] : B.options[i], es: B ? B.options[i] : A.options[i], tag: M.tags[IN_LETTERS.charAt(i)] || null });
    // the words only one option has, in each language (leaving out small words and the words of the question):
    // the choice reader takes them as that option, and the leak guard watches the key's
    var dist = { en: [], es: [] };
    ['en', 'es'].forEach(function (lg) {
      var stemW = inPlain(lg === 'en' ? (A || B).stem : (B || A).stem).split(' ');
      var ws = options.map(function (o) { return inPlain(o[lg]).split(' ').filter(Boolean); });
      ws.forEach(function (w, k) {
        var others = [];
        ws.forEach(function (o, j) { if (j !== k) others = others.concat(o); });
        var d = inDistinct(w, others.concat(stemW));
        if (!d.length) d = inDistinct(w, others);
        // numbers alone ("Farm 1" against "Farm 2", "−28" against "28") are no words of their own: then only the whole
        // choice counts
        dist[lg].push(d.every(function (x) { return /^\d+$/.test(x) || x === 'neg'; }) ? [] : d);
      });
    });
    var body = (A || B).stem + ' ' + options.map(function (o) { return '(' + o.letter + ') ' + (A ? o.en : o.es); }).join(' ');
    var P = { ok: true, raw: String(raw).trim(), body: body, kind: 'interpret', verb: 'interpret', topic: 'interpret', variable: null, lang: A ? 'en' : 'es',
      answerText: '(' + M.key + ')', normalized: inPlain(body) };
    P.interpret = { key: M.key, skill: M.skill, letters: IN_LETTERS.slice(0, n).split(''), stem: { en: A ? A.stem : B.stem, es: B ? B.stem : A.stem }, options: options, dist: dist,
      keyText: { en: options[IN_LETTERS.indexOf(M.key)].en, es: options[IN_LETTERS.indexOf(M.key)].es }, skills: M.skill ? [M.skill] : [] };
    return P;
  }
  // the choice a line makes: { letter } or { many: true } (two letters, or the words of two options) or null (no choice)
  function inChoice(P, raw) {
    var I = P.interpret, text = String(raw == null ? '' : raw), t = ' ' + inPlain(text) + ' ', words = {}, nWords = 0;
    if (!t.trim()) return null;
    // "(B)", "B)" and "b." at the start are letters for sure: written as one word the plain text keeps
    var marked = text.replace(/\(\s*([A-Da-d])\s*\)/g, ' optx$1 ').replace(/(^|\s)([A-Da-d])\)/g, '$1optx$2 ').replace(/^\s*([A-Da-d])\s*[.:,;\-–—]/, 'optx$1 ');
    var tp = ' ' + inPlain(marked) + ' ';
    // the words of an option, English or Spanish: the whole phrase first (taken off the text before letters are read)
    I.options.forEach(function (o) {
      ['en', 'es'].forEach(function (lg) {
        var ph = inPlain(o[lg]);
        if (ph && t.indexOf(' ' + ph + ' ') >= 0) { if (!words[o.letter]) nWords++; words[o.letter] = true; tp = tp.split(' ' + ph + ' ').join(' # '); }
      });
    });
    if (!nWords) {
      I.options.forEach(function (o, k) {
        ['en', 'es'].forEach(function (lg) {
          var d = I.dist[lg][k];
          if (d.length && d.every(function (w) { return t.indexOf(' ' + w + ' ') >= 0; })) { if (!words[o.letter]) nWords++; words[o.letter] = true; }
        });
      });
    }
    // a letter after "not" ("not B", "ni A ni B", "not A or B") is refused, not picked: one plain letter beside refused
    // ones is the pick ("B, not D"); refused letters alone are no answer (review fix)
    var tokens = tp.trim().split(' '), letters = {}, nLetters = 0, negated = false, negAt = {}, refused = {}, i;
    for (i = 0; i < tokens.length; i++) {
      var tok = tokens[i], L = null, prev = tokens[i - 1], prev2 = tokens[i - 2], next = tokens[i + 1];
      if (/^optx[a-d]$/.test(tok)) L = tok.charAt(4).toUpperCase();
      else if (/^[b-d]$/.test(tok)) L = tok.toUpperCase();
      else if (tok === 'a') {
        var endish = next === undefined || next === '#' || !!IN_BECAUSE[next], isL = function (x) { return /^(?:optx[a-d]|[a-d])$/.test(x || ''); }, joined = (!!IN_JOIN[next] && isL(tokens[i + 2])) || (!!IN_JOIN[prev] && isL(prev2)) || isL(next);
        if (tokens.length === 1 || joined || ((endish || !!IN_A_NEXT[next]) && (i === 0 || !!IN_CUE[prev] || (prev === 'is' && !!IN_CUE[prev2])))) L = 'A';
      }
      if (!L || I.letters.indexOf(L) < 0) continue;
      if ((prev && IN_NOT[prev]) || (prev && IN_JOIN[prev] && negAt[i - 2])) { negated = true; negAt[i] = true; refused[L] = true; continue; }
      if (!letters[L]) nLetters++;
      letters[L] = true;
    }
    if (!nLetters && negated) return null;
    var lk = Object.keys(letters), wk = Object.keys(words);
    if (lk.some(function (x) { return refused[x]; })) return null;   // "B, not B": no answer
    if (nLetters > 1) return { many: true };
    if (nLetters === 1) return wk.length && (wk.length > 1 || wk[0] !== lk[0]) ? { many: true } : { letter: lk[0] };
    if (nWords > 1) return { many: true };
    return nWords === 1 ? { letter: wk[0] } : null;
  }
  function checkInterpret(P, lineTexts) {
    var lines = [], firstWrong = -1, answered = -1, lastOkIndex = -1, nonEmpty = 0, many = false, picked = null, i;
    for (i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (!String(lineTexts[i] || '').trim()) { r.status = 'empty'; continue; }
      nonEmpty++;
      if (answered >= 0 || firstWrong >= 0) continue;
      var c = inChoice(P, lineTexts[i]);
      r.normalized = inPlain(lineTexts[i]);
      if (!c || c.many) { if (c && c.many) many = true; r.status = 'side'; r.note = 'not a choice'; continue; }
      r.simplified = c.letter; r.prevIndex = -1; picked = c.letter;
      if (c.letter === P.interpret.key) { r.status = 'ok'; answered = i; lastOkIndex = i; continue; }
      var opt = P.interpret.options[IN_LETTERS.indexOf(c.letter)], tag = opt && opt.tag;
      r.status = 'wrong'; r.reason = 'interpret'; firstWrong = i;
      withMsg(r, tag && MESSAGES['in-nudge-' + tag] ? 'in-nudge-' + tag : 'in-nudge', {});
      r.diag = { tags: tag ? [tag] : [], facts: { correctSolution: P.answerText + ' ' + P.interpret.keyText.en, given: c.letter } };
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (answered >= 0) state = 'complete';
    else if (nonEmpty) { state = 'incomplete'; msg = withMsg({}, many ? 'in-one' : 'in-fin', {}); }
    else state = 'empty';
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: -1, lastOkIndex: lastOkIndex, state: state,
      message: msg ? msg.message : null, messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1,
      interpret: { picked: picked, right: answered >= 0 }
    };
  }
  // the leak guard: a text gives the answer away when it holds the key's words (the whole option, or every word only the
  // key has, in English or Spanish) or names the key's letter as a choice ("(B)", "B)", "option B", "the answer is B",
  // "opción B", a sentence that is only "B")
  function interpretLeak(text, P) {
    var I = P.interpret, k = IN_LETTERS.indexOf(I.key), t = ' ' + inPlain(text) + ' ', lg, s;
    var langs = ['en', 'es'];
    for (var j = 0; j < langs.length; j++) {
      lg = langs[j];
      var ph = inPlain(I.options[k][lg]);
      if (ph && t.indexOf(' ' + ph + ' ') >= 0) return { form: I.options[k][lg] };
      var d = I.dist[lg][k];
      if (d.length && d.every(function (w) { return t.indexOf(' ' + w + ' ') >= 0; })) return { form: d.join(' ') };
    }
    var key = I.key, sentences = String(text || '').split(/(?:[!?;\n]|\.(?!\d))+/);
    // (the letter A is also a word: "pick a choice" names no letter, so A counts there only as a capital or in parentheses)
    var cueRe = new RegExp('(?:^|[^a-záéíóúñ])(?:option|choice|answer|letter|pick|choose|opci[oó]n|respuesta|letra|elige|escoge)\\s*(?:is\\s+|es\\s+|:\\s*)?(?:la\\s+|el\\s+)?(\\(?)\\s*(' + key + ')(?![a-z0-9])', 'gi');
    var cue = { test: function (x) { var m; cueRe.lastIndex = 0; while ((m = cueRe.exec(x))) { if (key !== 'A' || m[1] || m[2] === 'A') return true; } return false; } };
    for (var q = 0; q < sentences.length; q++) {
      s = sentences[q];
      if (new RegExp('^\\s*[¿¡]?\\s*\\(?\\s*' + key + '\\s*\\)?\\s*$', 'i').test(s)) return { form: key };
      if (new RegExp('\\(\\s*' + key + '\\s*\\)', 'i').test(s) || new RegExp('(?:^|\\s)' + key + '\\)', 'i').test(s) || cue.test(s)) return { form: key };
      if (new RegExp('(?:^|\\s)(?:is|es)\\s+(?:la\\s+)?' + key + '(?![A-Za-z0-9])').test(s)) return { form: key };
      if (inLetterAlone(s, key, P)) return { form: key };
    }
    return null;
  }
  // a capital key letter standing alone in a sentence names it (review fix): "Try B.", "B fits best.", "Go with D!",
  // "Is it D?", "Mira la B.", "La D es la buena." (and "la b" / "el b" in Spanish for B, C and D). A capital A as the
  // first word of a sentence followed by a word is the article ("A fee is paid …"). Never a letter in math: before
  // "=" or "(", after a number or "°" (a unit). When the problem's own words use the letter alone (a name like
  // "In C = 12n + 30" or "Class B"), only where it reads as a pick: after try, with, pick, it, la, el, …
  var IN_PICKY = /(?:^|[^a-záéíóúñ])(?:try|with|pick|picked|choose|chose|it|its|is|go|guess|say|la|el|mira|elige|escoge|prueba|toma|es)\s*$/i;
  function inLetterUsed(P, key) {
    var I = P.interpret, re = new RegExp('(^|[^A-Za-z])' + key + '(?![A-Za-z0-9])'), all = [I.stem.en, I.stem.es];
    I.options.forEach(function (o) { all.push(o.en, o.es); });
    return all.some(function (x) { return re.test(String(x || '')); });
  }
  function inLetterAlone(s, key, P) {
    if (key !== 'A' && new RegExp('(?:^|[^a-záéíóúñ])(?:la|el)\\s+' + key.toLowerCase() + '(?![a-z0-9])').test(s)) return true;
    var re = new RegExp('(^|[^A-Za-z0-9])' + key + '(?![A-Za-z0-9])', 'g'), m, used = inLetterUsed(P, key);
    while ((m = re.exec(s))) {
      var at = m.index + m[1].length, before = s.slice(0, at), after = s.slice(at + 1);
      if (/^\s*[=(]/.test(after) || /(?:\d\s*|°\s*)$/.test(before)) continue;   // math or a unit
      var first = /^[\s¿¡"“'(]*$/.test(before);
      if (key === 'A' && first && /^\s+[A-Za-záéíóúñ]/.test(after)) continue;   // the article
      // a lone letter before a lone small letter is a fragment, not a pick (a text with the student's own pieces taken
      // out, as src/visuals.js leakTexts gives it: "Cada casilla" with its a's gone is "C d  c sill")
      if (/^\s+[a-záéíóúñ](?![A-Za-záéíóúñ0-9])/.test(after)) continue;
      if (used && !IN_PICKY.test(before) && !(first && /^\s*[.!?]*\s*$/.test(after))) continue;
      return true;
    }
    return false;
  }
  // the question a problem asks, as one key: its stem and options in English (else Spanish), plain
  function inItemKey(P) {
    if (!P || P.kind !== 'interpret') return null;
    // the options as a set (review fix): the same question with its choices in another order is the same item
    var I = P.interpret, lg = P.lang === 'es' ? 'es' : 'en';
    return 'q:' + inPlain(I.stem[lg]) + ' | ' + I.options.map(function (o) { return inPlain(o[lg]); }).sort().join(' | ');
  }
  // the problem in one language, with its markup (key, skill, tags): what src/examples.js shows on the Spanish page
  function interpretText(raw, lang) {
    var M = inParse(raw);
    if (!M) return String(raw == null ? '' : raw);
    var part = lang === 'es' ? (M.es || M.en) : (M.en || M.es), marks = ' [key ' + M.key + ']' + (M.skill ? ' [skill ' + M.skill + ']' : '');
    Object.keys(M.tags).sort().forEach(function (L) { marks += ' [tag ' + L + ' ' + M.tags[L] + ']'; });
    return (lang === 'es' && M.es ? '[es] ' : '') + part + marks;
  }
  // the words a student sees, in one language, with no markup and no key: { stem, options: [{ letter, text }] }, or null
  function interpretShow(raw, lang) {
    var P = typeof raw === 'object' && raw && raw.kind === 'interpret' ? raw : readInterpret(raw);
    if (!P) return null;
    var lg = lang === 'es' ? 'es' : 'en';
    return { stem: P.interpret.stem[lg], options: P.interpret.options.map(function (o) { return { letter: o.letter, text: o[lg] }; }) };
  }

  // ------------------------------------------------------- rounding (extension 8, Part 3 item 9)
  // The owner's rule: "when a problem says 'round to the nearest …', accept answers within half of that place, and
  // read '≈'. Otherwise answers stay exact." rounding(text) reads the phrase (English or Spanish) at the end of a
  // problem ("Round to the nearest hundredth.", "to 2 decimal places", "redondea a la décima", "con dos decimales") or
  // the whole problem "Round 62.1504 to the nearest hundredth" (then the answer must be rounded: `required`).
  // readRounded() is the first reader of analyzeProblem(): it reads the problem without the phrase with every other
  // reader and sets P.round (a vertex, vertex-form or exponential-function problem, or a function problem with no
  // number to round, is refused with 'problem-round-kind': its answer is exact here). check() sends a literal, words
  // or classify problem to its own checker first (the phrase changes nothing there), then any other problem with
  // P.round to checkRounded(): it checks every line exactly, as today, with ≈ read as =, and the lines at the end may
  // be rounded values (a bare number, "x = 0.56 or x = −3.56", "s ≈ 2.55", "f(10) ≈ 671.96"): the calculator's value
  // and then the rounded answer, each within half of the place, is accepted, and the last one is the answer
  // ("Round 62.1504 …" wants it rounded to that place exactly); off by about one in the last place, or rounded to
  // another place, the last line is flagged with the reason 'rounding' (tag rounding-place); a decimal rounded on a
  // line before the end, when an exact line or a value outside half the place follows, keeps its exact verdict and
  // gets the tag rounded-early. The exact value is the engine's own: a number-only problem's value, the
  // points of an equation's solution set, or P.roundTargets / P.value when another reader sets them (a data list's
  // standard deviation, extension 13, rounds the same way).
  // Step A1 (the `rounding` section of src/steps-config.js, read through the config getter at the top of this file):
  // the LAST line finishes the work only when it is written to the place, with no digit past it (3.3 to the nearest
  // tenth; 50 to the nearest ten). A last line that is the right value with more places (3.33, 3.333), padded (3.30)
  // or, on a problem that rounding changes, the exact value (10/3, √13) is never flagged: every line stays ok and the
  // work is 'incomplete' with 'fin-round' ("now round"), as "Round 62.1504 …" already said for 62.1504. Lines before
  // the last keep their rule (the calculator's value, then the rounded answer), 3.4 for 3.333 stays the rounding slip,
  // and the note "rounded to …" is written only on a line that is written to the place. `strictLast: false` with
  // `exactFinishes: true` gives the verdicts as they were before the step. Such a result carries `unrounded: true`:
  // the student's own right answer would finish the work but for its rounding (src/regents.js counts it as finished
  // work with one rounding error). "Round 62.1504 …" answered with 62.1504, the number as given, does not carry it.
  var RD_PLACE_EN = '(thousandths?|hundredths?|tenths?|whole(?:\\s+numbers?)?|integers?|units?|ones?|tens?|hundreds?|thousands?|cents?|penny|dollars?|\\d*\\.?\\d+)(?![a-z0-9])';
  var RD_DP_EN = '(one|two|three|four|1|2|3|4)\\s+decimal\\s+places?';
  var RD_PLACE_ES = '(mil[eé]sim[ao]s?|cent[eé]sim[ao]s?|d[eé]cim[ao]s?|(?:n[uú]mero\\s+)?enteros?|unidad(?:es)?|decenas?|centenas?|millar(?:es)?|centavos?|d[oó]lar(?:es)?|\\d*\\.?\\d+)(?![a-záéíóúñ0-9])';
  var RD_DP_ES = '(uno|una|un|dos|tres|cuatro|1|2|3|4)\\s+(?:lugares\\s+|cifras\\s+)?decimal(?:es)?';
  var RD_TO_EN = '(?:correct\\s+)?to\\s+(?:(?:the\\s+nearest\\s+|(?=(?:thousandths|hundredths|tenths)(?![a-z0-9])))' + RD_PLACE_EN + '(?:\\s+of\\s+an?\\s+[a-z]+)?|' + RD_DP_EN + ')';
  var RD_TO_ES = '(?:(?:(?:a\\s+la|al)\\s+|a\\s+l[ao]s\\s+(?![0-9.]))' + RD_PLACE_ES + '(?:\\s+m[aá]s\\s+cercan[oa])?|(?:con|a)\\s+' + RD_DP_ES + ')';
  var RD_TAIL_EN = new RegExp('(?:[.,;:]\\s*|\\s+)\\(?\\s*(?:(?:and\\s+)?(?:then\\s+)?(?:round(?:ed|ing)?|give|write|express)(?:\\s+(?:your|each|the|all|both|every|its)?\\s*(?:final\\s+)?(?:answers?|results?|values?|solutions?|roots?|it|them))?(?:\\s+(?:correct|rounded))?\\s+)?' + RD_TO_EN + '(?:\\s+if\\s+necessary)?\\s*\\)?\\s*[.!?]?\\s*$', 'i');
  var RD_TAIL_ES = new RegExp('(?:[.,;:]\\s*|\\s+)\\(?\\s*(?:(?:y\\s+)?(?:redonde(?:a|ar|ando|ado|ada|en|e)|da|escribe|expresa)(?:\\s+(?:tu|tus|cada|la|las|el|los|ambas|ambos|su|sus)?\\s*(?:respuestas?|resultados?|valores?|soluciones|soluci[oó]n|ra[ií]ces|ra[ií]z))?(?:\\s+redondead[oa]s?)?\\s+)?' + RD_TO_ES + '(?:\\s+si\\s+es\\s+necesario)?\\s*\\)?\\s*[.!?]?\\s*$', 'i');
  var RD_WHOLE = new RegExp('^\\s*(round|redondea|redondear)\\s+(.+?)\\s+(?:' + RD_TO_EN + '|' + RD_TO_ES + ')\\s*[.!]?\\s*$', 'i');
  // the phrase before the equation: "Solve for x to the nearest tenth: x² + x − 5 = 0"
  var RD_LEAD = new RegExp('^\\s*(solve|resuelve)(\\s+(?:for|para)\\s+[a-z])?\\s*,?\\s+(?:' + RD_TO_EN + '|' + RD_TO_ES + ')\\s*[:,]\\s*(.+?)\\s*\\.?\\s*$', 'i');
  var RD_COUNT = { one: 1, two: 2, three: 3, four: 4, uno: 1, una: 1, un: 1, dos: 2, tres: 3, cuatro: 4 };
  var RD_WORD = {
    thousandth: 0.001, hundredth: 0.01, tenth: 0.1, whole: 1, integer: 1, unit: 1, one: 1, ten: 10, hundred: 100, thousand: 1000,
    cent: 0.01, penny: 0.01, dollar: 1,
    'milésima': 0.001, milesima: 0.001, 'centésima': 0.01, centesima: 0.01, 'décima': 0.1, decima: 0.1, entero: 1, unidad: 1,
    'milésimo': 0.001, milesimo: 0.001, 'centésimo': 0.01, centesimo: 0.01, 'décimo': 0.1, decimo: 0.1,
    decena: 10, centena: 100, millar: 1000, centavo: 0.01, 'dólar': 1, dolar: 1
  };
  var RD_NAMES = { '0.001': ['the nearest thousandth', 'la milésima más cercana'], '0.01': ['the nearest hundredth', 'la centésima más cercana'],
    '0.1': ['the nearest tenth', 'la décima más cercana'], '1': ['the nearest whole number', 'el entero más cercano'],
    '10': ['the nearest ten', 'la decena más cercana'], '100': ['the nearest hundred', 'la centena más cercana'], '1000': ['the nearest thousand', 'el millar más cercano'] };

  // the place a matched phrase names: [place word, decimal-place count] from the regex groups that matched
  function rdPlace(word, count) {
    if (count != null) { var c = RD_COUNT[String(count).toLowerCase()] || Number(count); return c >= 1 && c <= 4 ? Math.pow(10, -c) : null; }
    var w = String(word).toLowerCase().replace(/^n[uú]mero\s+/, '').replace(/\s+numbers?$/, '');
    if (/^\d*\.?\d+$/.test(w)) { var x = Number(w); return x > 0 && isFinite(x) ? x : null; }
    if (RD_WORD[w] != null) return RD_WORD[w];
    var s = w.replace(/s$/, '');
    if (RD_WORD[s] != null) return RD_WORD[s];
    // the Spanish plurals in -es: unidades, millares, dólares
    s = w.replace(/es$/, '');
    return RD_WORD[s] != null ? RD_WORD[s] : null;
  }
  // the first two non-empty groups after `from` of a match: the place word and the decimal-place count
  function rdFromMatch(m, from) {
    var g = [];
    for (var i = from; i < m.length; i++) g.push(m[i]);
    // EN: [place, dp]; ES: [place, dp] (the whole-problem form has both sets: EN then ES)
    for (var k = 0; k + 1 < g.length; k += 2) {
      if (g[k] != null) return rdPlace(g[k], null);
      if (g[k + 1] != null) return rdPlace(null, g[k + 1]);
    }
    return null;
  }
  function rdDecimals(place) {
    var s = String(place);
    if (/e-/.test(s)) return Number(s.split('e-')[1]);
    return s.indexOf('.') >= 0 ? s.split('.')[1].length : 0;
  }
  // a value rounded to the place, a 5 rounding away from zero (45 to 10 is 50, −45 is −50); the tiny nudge keeps a
  // decimal like 2.675 (stored as 2.67499…) rounding up as written
  function rdRound(value, place) {
    var q = Math.round(Math.abs(value) / place + 1e-9) * place;
    return value < 0 ? -q : q;
  }
  // a value written to the place: 0.5616 to 0.01 is "0.56", 47 to 10 is "50"
  function rdForm(value, place) {
    var d = rdDecimals(place), r = rdRound(value, place);
    var s = d > 0 ? r.toFixed(d) : String(Math.round(r));
    return /^-0(?:\.0*)?$/.test(s) ? s.slice(1) : s;
  }

  // { place, words, wordsEs, base, required } or null. base: the problem without the phrase.
  function rounding(problemText) {
    var text = String(problemText == null ? '' : problemText).trim();
    if (!text) return null;
    var m = text.match(RD_WHOLE), place = null, base = null, required = false, ml = m ? null : text.match(RD_LEAD);
    if (m) {
      place = rdFromMatch(m, 3);
      base = (/^redonde/i.test(m[1]) ? 'Simplifica ' : 'Simplify ') + m[2];
      required = true;
    } else if (ml) {
      // groups: verb, "for x", EN place / count, ES place / count, the equation
      place = rdFromMatch(ml.slice(0, 7), 3);
      base = ml[1] + ' ' + ml[7] + (ml[2] || '');
    } else {
      var me = text.match(RD_TAIL_EN), ms = me ? null : text.match(RD_TAIL_ES);
      var mm = me || ms;
      if (!mm) return null;
      // Spanish with no verb needs "más cercano" or "decimales" ("a la décima" alone is not enough)
      if (ms && !/redonde|cercan|decimal/i.test(mm[0])) return null;
      place = rdFromMatch(mm, 1);
      base = text.slice(0, mm.index).trim();
    }
    if (!place || !base) return null;
    var key = String(place), nm = RD_NAMES[key];
    return { place: place, words: nm ? nm[0] : 'the nearest ' + key, wordsEs: nm ? nm[1] : key, base: base, required: required };
  }

  // the exact values a rounded answer is compared with (sorted), or null when there is no list of numbers
  // the problem a rounded line is read against: a function problem's plain inner problem (find f(10): the number;
  // solve f(x) = 9 or find k: the equation), else the problem itself; null for a function problem with nothing to round
  function rdTarget(P) {
    if (!P || P.kind !== 'func') return P;
    return P.inner && (P.mode === 'evaluate' || P.mode === 'solve' || P.mode === 'findk') ? P.inner : null;
  }
  function roundTargets(P) {
    if (!P || !P.ok) return null;
    if (P.kind === 'func') { var T = rdTarget(P); return T ? roundTargets(T) : null; }
    if (P.roundTargets && P.roundTargets.length) return P.roundTargets.slice().sort(function (a, b) { return a - b; });
    if (typeof P.value === 'number' && isFinite(P.value)) return [P.value];
    if (P.kind === 'expr' && P.numeric) {
      var v = P.poly ? P.poly[0] || 0 : evalAt(P.expr, 0);
      return isFinite(v) ? [v] : null;
    }
    if (P.kind === 'statement' && P.set && !P.set.all && !P.set.none && !P.set.allBut && P.set.points.length && !P.set.intervals.length) {
      return P.set.points.slice().sort(function (a, b) { return a - b; });
    }
    return null;
  }
  function roundedText(P, E) {
    var place = P.round.place, T = rdTarget(P);
    if (P.kind === 'func' && P.mode === 'evaluate') return P.ask.name + '(' + P.ask.arg.text + ') ≈ ' + rdForm(E[0], place);
    if (T.kind === 'statement') return E.map(function (e) { return T.variable + ' ≈ ' + rdForm(e, place); }).join(' or ');
    return rdForm(E[0], place);
  }

  function readRounded(raw) {
    var RD = rounding(raw);
    if (!RD) return null;
    var P = analyzeProblem(RD.base);
    if (!P.ok) return RD.required ? null : P;
    if (RD.required && !(P.kind === 'expr' && P.numeric)) return null;
    // a vertex, vertex form, exponential function or a function problem with no number to round: exact answers only
    // here, so the problem is refused rather than read with a rounding no line could meet
    if (P.kind === 'vertex-form' || P.kind === 'vertex-point' || P.kind === 'expwrite' || (P.kind === 'func' && !roundTargets(P))) {
      return withMsg({ ok: false, error: 'round-kind' }, 'problem-round-kind');
    }
    P.raw = String(raw).trim();
    P.round = RD;
    var E = roundTargets(P);
    if (E) {
      RD.answer = roundedText(P, E);
      P.answerText = (P.answerText ? P.answerText + '; ' : '') + 'rounded: ' + RD.answer;
    }
    return P;
  }

  // ≈ (and ~=) read as = on a rounded problem
  function rdReadable(t) { return String(t == null ? '' : t).replace(/~=|≈|≒/g, '=').replace(/\$\s*(?=\d|\.\d)/g, ''); }
  var RD_NUM = /^([+-]?)\s*(±?)\s*(\d+(?:\.\d*)?|\.\d+)$/;
  // the values of a final line written as rounded numbers: "0.83", "x = 0.56 or x = -3.56", "x = ±2.24", "s = 2.55",
  // "2.5/3 = 0.83" (a number-only problem: the left side must be the exact value). null when it isn't that shape.
  // last: the line is the last one, where a solve's bare "3.33" or "±5.92" is its answer, as the exact check reads it
  // (judgeStatementLine, pmAnswer).
  function rdLineValues(text, P, E, last) {
    if (P.kind === 'func') {
      // "f(10) = 671.96" / "671.96" for find f(10); "x = 3.67" for solve f(x) = 9
      var T = rdTarget(P), s0 = rdReadable(text);
      if (!T) return null;
      if (P.mode === 'evaluate') {
        var hm = new RegExp('^\\s*' + P.ask.name + '\\s*\\(\\s*([^()]+?)\\s*\\)\\s*=(?!=)\\s*', 'i').exec(s0);
        if (hm) { var an = fnNumber(hm[1]); if (!an || !near(an.value, P.ask.arg.value, 1e-9)) return null; s0 = s0.slice(hm[0].length); }
      }
      return rdLineValues(s0, T, E, last);
    }
    var t = normalize(rdReadable(text));
    if (!t) return null;
    var v = P.kind === 'statement' ? P.variable : null;
    var sep = v === 'o' || v === 'y' ? /\s*(?:,|;|\bor\b|\band\b)\s*/ : /\s*(?:,|;|\bor\b|\band\b|\bo\b|\by\b)\s*/;
    var pieces = t.split(sep).filter(function (p) { return p; });
    if (!pieces.length || pieces.length > 4) return null;
    var values = [], letter = null, places = 0;
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i], m, rhs = null;
      if ((m = p.match(/^([a-z])\s*=\s*([^=]+)$/))) { if (letter && letter !== m[1]) return null; letter = m[1]; rhs = m[2]; }
      else if ((m = p.match(/^([^=]+?)\s*=\s*([a-z])$/))) { if (letter && letter !== m[2]) return null; letter = m[2]; rhs = m[1]; }
      else if ((m = p.match(/^([^=]+?)\s*=\s*([^=]+)$/))) {
        // "2.5/3 = 0.83": only on a number-only problem, and only when the left side is the exact value
        if (!(P.kind === 'expr' && P.numeric) || !E || E.length !== 1) return null;
        var lx = parseExpr(m[1]);
        if (lx.error || lx.vars.length || !near(evalAt(lx, 0), E[0], 1e-7)) return null;
        rhs = m[2];
      } else {
        if (P.kind === 'statement' && !letter) { if (!last) return null; letter = v; }   // a solve's answer names its letter first, except a bare answer on the last line
        rhs = p;
      }
      if (P.kind === 'statement' && letter !== v) return null;
      var nm = String(rhs).trim().match(RD_NUM);
      if (!nm) return null;
      var x = Number(nm[3]) * (nm[1] === '-' ? -1 : 1);
      if (!isFinite(x)) return null;
      if (nm[2]) values.push(x, -x); else values.push(x);
      var dp = nm[3].indexOf('.');
      places = Math.max(places, dp < 0 ? 0 : nm[3].length - dp - 1);
    }
    if (P.kind === 'expr' && values.length !== 1) return null;
    values.sort(function (a, b) { return a - b; });
    values.decimals = places;   // the most decimal places any of its numbers is written with ("3.30": 2)
    return values;
  }
  // 'within' (each value within half the place of its exact value), 'rounding' (each looks rounded: off by about one
  // in the last place, or rounded or cut off at a bigger place), or null
  function rdVerdict(W, E, place) {
    if (!W || !E || W.length !== E.length) return null;
    var within = true, looks = true;
    for (var i = 0; i < E.length; i++) {
      var w = W[i], e = E[i], d = Math.abs(w - e), eps = 1e-9 * Math.max(1, Math.abs(e)) + place * 1e-9;
      if (d > place / 2 + eps) within = false;
      if (d <= 1.5 * place + eps) continue;
      var close = false;
      for (var k = 1; k <= 3 && !close; k++) {
        var q = place * Math.pow(10, k), r1 = Math.round(e / q) * q, r2 = (e < 0 ? Math.ceil(e / q) : Math.floor(e / q)) * q;
        if ((r1 !== 0 && Math.abs(w - r1) <= q * 1e-6) || (r2 !== 0 && Math.abs(w - r2) <= q * 1e-6)) close = true;
      }
      if (!close) looks = false;
    }
    return within ? 'within' : looks ? 'rounding' : null;
  }
  // a wrong line before the end that rounds a decimal early: its values are near the exact ones (within five of the
  // place) and it has a decimal the problem doesn't
  function rdEarly(P, text, E) {
    var place = P.round.place, t = normalize(rdReadable(text)) || '';
    var decs = t.match(/\d*\.\d+/g) || [], own = (normalize(P.round.base) || '').match(/\d*\.\d+/g) || [];
    if (!decs.some(function (d) { return own.indexOf(d) < 0; })) return false;
    var T = rdTarget(P) || P, L = parseLine(t, T.kind === 'statement' ? T.variable : null), vals = null;
    if (L.error) return false;
    if (L.kind === 'statement' && T.kind === 'statement' && !L.special) {
      var S = describeSet(L, T.variable);
      if (!S.intervals.length) vals = S.points.slice().sort(function (a, b) { return a - b; });
    } else if (L.kind === 'expr' && !L.vars.length) vals = [evalAt(L, 0)];
    if (!vals || vals.length !== E.length) return false;
    for (var i = 0; i < E.length; i++) if (!(Math.abs(vals[i] - E[i]) <= 5 * place)) return false;
    return true;
  }

  // each value is its exact value rounded to the place ("Round 62.1504 to the nearest tenth" wants 62.2: 62.15 is
  // within half a tenth but not rounded to the tenth)
  function rdExact(W, E, place) {
    if (!W || !E || W.length !== E.length) return false;
    for (var i = 0; i < E.length; i++) if (Math.abs(W[i] - rdRound(E[i], place)) > place * 1e-6) return false;
    return true;
  }

  // A last line written to the asked decimal place (every number with at least that many decimals) whose value is
  // more than 1.5 places off: 3.00 or 3.30 for 3.333 to the hundredth. Not a rounding slip (Simplify review K06).
  function rdPadded(text, W, E, place) {
    if (!(place <= 0.1) || !W || !E || W.length !== E.length) return false;
    var need = Math.round(-Math.log(place) / Math.LN10), nums = (normalize(text) || '').match(/\d*\.?\d+/g) || [];
    if (!nums.length) return false;
    for (var k = 0; k < nums.length; k++) {
      var dot = nums[k].indexOf('.');
      if (dot < 0 || nums[k].length - dot - 1 < need) return false;
    }
    for (var i = 0; i < E.length; i++) if (Math.abs(W[i] - E[i]) > 1.5 * place * (1 + 1e-9)) return true;
    return false;
  }

  // Step A1: the `rounding` section of src/steps-config.js. strictLast: the last line must be written to the place to
  // finish the work; exactFinishes: the exact value finishes a "Solve … Round to …" problem (it never finishes
  // "Round 62.1504 …"). With no config to read, the rule is the strict one.
  function rdConfig() {
    var c = null;
    try { c = typeof getStepsConfig === 'function' ? getStepsConfig() : null; } catch (e) { c = null; }
    var r = c && c.rounding ? c.rounding : null;
    return { strictLast: !r || r.strictLast !== false, exactFinishes: !!r && r.exactFinishes === true };
  }
  // a whole number of places: 62.15 to the hundredth, 50 to the ten (not 47), 3.5 to the nearest 0.5
  function rdAtPlace(v, place) {
    var q = v / place;
    return Math.abs(q - Math.round(q)) <= 1e-7 * Math.max(1, Math.abs(q));
  }
  // W (rdLineValues of a line) is written to the place: no digit past it ("3.3" to the tenth; not "3.33", and not the
  // padded "3.30"), and each value a whole number of places. Zeros at the end may be left off ("3" for 3.0).
  function rdWritten(W, place) {
    if (!W || !W.length || !(W.decimals <= rdDecimals(place))) return false;
    for (var i = 0; i < W.length; i++) if (!rdAtPlace(W[i], place)) return false;
    return true;
  }

  // Step A1b: the lines after the rounded answer (end < k <= lastIdx), read by the exact check the way it reads a line
  // after the last exact line: the same work with the rounded lines left blank. Such a line may be a note in words, side
  // work (a check like "3(3.3) = 9.9"), a line the checker cannot read, or a line that is not true: each keeps that
  // verdict on its own line. The one thing that is no tail is a line the exact check takes as a correct step: the work
  // went on exactly after a rounded value, so the result is null and that value keeps its exact verdict
  // (rounded-early), as it always did. R: the exact check of the whole work; ro: its options.
  function rdTail(RD, texts, ro, R, stop, end, lastIdx) {
    var blank = texts.slice(), k, R2 = null;
    for (k = stop; k <= end; k++) blank[k] = '';
    try { R2 = check(RD.base, blank, ro); } catch (e) { R2 = null; }
    if (!R2 || !R2.ok || !R2.lines) return null;
    // the lines before the rounded ones must read as they did (nothing there leans on the lines left blank)
    for (k = 0; k < stop; k++) if (!R2.lines[k] || !R.lines[k] || R2.lines[k].status !== R.lines[k].status) return null;
    for (k = end + 1; k <= lastIdx; k++) if (!R2.lines[k] || R2.lines[k].status === 'ok') return null;
    return R2;
  }

  function checkRounded(P, lineTexts, opts) {
    var RD = P.round, word = !!(opts && opts.word), T = rdTarget(P) || P, CF = rdConfig();
    var texts = lineTexts.map(rdReadable);
    var ro = { rounded: true };
    for (var ok in (opts || {})) if (Object.prototype.hasOwnProperty.call(opts, ok)) ro[ok] = opts[ok];
    ro.rounded = true;
    var R = check(RD.base, texts, ro);
    if (!R.ok) return R;
    R.problem = P;
    R.lines.forEach(function (r, i) { r.raw = lineTexts[i]; });
    var lastIdx = -1;
    for (var i = 0; i < lineTexts.length; i++) if (normalize(texts[i])) lastIdx = i;
    var E = roundTargets(P);
    if (!E || lastIdx < 0 || !R.lines) return R;
    var clear = function (r) { delete r.reason; delete r.diag; delete r.message; delete r.messageKey; delete r.messageParams; delete r.note; };
    var stop = R.firstWrong >= 0 ? R.firstWrong : R.firstUnreadable;
    if (stop >= 0) {
      // from the line the exact check stopped at to the end: rounded values ("4.472", then "4.5"), each within half of
      // the place; the last one is the answer when it is written to the place (Step A1; rounded to the place exactly on
      // "Round 62.1504 …"), or off by about one in the last place (reason 'rounding'). Anything else there keeps the
      // exact verdict.
      // Step A1b: "the last one" is the last line of rounded numbers (`end`), not the last line of anything. Lines
      // written after it that are no lines of numbers (words such as "so x is about 3.3", a check such as
      // "3(3.3) = 9.9") used to end the reading here, and the rounded answer above them was then judged as a decimal
      // rounded in the middle of the work: flagged, rounded-early. They are the tail now (rdTail): each gets the verdict
      // the exact check gives such a line after an answer (a note, side work, "I can't read this line", or a line
      // that is not true, flagged on its own line), and the rounded answer is judged as the answer. A correct exact
      // step after a rounded value is still no tail: that value was rounded early (RD21).
      var end = lastIdx;
      while (end > stop && rdLineValues(texts[end], P, E, true) === null) end--;
      var verdicts = [], written = [], chain = true, j;
      for (j = stop; j <= end && chain; j++) {
        if (!normalize(texts[j])) { verdicts[j] = null; continue; }
        var W = rdLineValues(texts[j], P, E, j === end), vd = rdVerdict(W, E, RD.place);
        if (vd === 'within' && RD.required && j === end && !rdExact(W, E, RD.place)) vd = 'rounding';
        if (vd === 'within' || (vd === 'rounding' && j === end)) verdicts[j] = vd; else chain = false;
        written[j] = vd === 'within' && rdWritten(W, RD.place);
      }
      var tail = null;
      if (chain && end < lastIdx) { tail = rdTail(RD, texts, ro, R, stop, end, lastIdx); if (!tail) chain = false; }
      if (chain) {
        var prev = R.lastOkIndex;
        if (word && R.modelIndex < 0) { R.modelIndex = stop; R.lines[stop].model = true; }
        for (j = stop; j <= end; j++) {
          var r = R.lines[j];
          clear(r);
          if (!normalize(texts[j])) { r.status = 'empty'; continue; }
          r.normalized = normalize(texts[j]);
          r.prevIndex = prev;
          if (verdicts[j] === 'within') {
            // the note only on a line that is written to the place (4.5, not the calculator's 4.472 before it)
            r.status = 'ok'; prev = j;
            if (written[j]) { r.rounded = { place: RD.place }; r.note = 'rounded to ' + RD.words; }
          }
          else if (rdPadded(texts[j], rdLineValues(texts[j], P, E, true), E, RD.place)) {
            // a padded answer (3.00 or 3.30 for 3.333 to the hundredth): written to the place, but the value is off, so
            // it is not a rounding slip (Simplify review K06, piece 3); the status stays wrong
            r.status = 'wrong'; r.reason = T.kind === 'expr' ? 'not-equivalent' : 'changes-solutions'; r.diag = { tags: [], facts: {} };
          } else { r.status = 'wrong'; r.reason = 'rounding'; r.diag = { tags: ['rounding-place'], facts: { place: RD.place } }; }
        }
        R.firstUnreadable = -1;
        R.message = null; R.messageKey = null; R.messageParams = null;
        if (verdicts[end] === 'within') {
          R.firstWrong = -1; R.lastOkIndex = end;
          if (word && R.modelIndex === stop && T.kind === 'statement' && !(opts && opts.modelGiven)) { R.state = 'need-equation'; withMsg(R, 'need-equation', { v: T.variable }); }
          // Step A1: the right value, not written to the place yet (3.33 or 3.30 to the tenth): nothing flagged, keep going
          else if (CF.strictLast && !written[end]) { R.state = 'incomplete'; R.unrounded = true; withMsg(R, 'fin-round'); }
          else R.state = 'complete';
        } else { R.firstWrong = end; R.lastOkIndex = prev; R.state = 'wrong'; }
        if (tail) {
          // Step A1b: the lines after the answer. Under a flagged answer they are not checked (as after any flagged
          // line); under an answer that is fine each takes the exact check's verdict, and a line it cannot read or a
          // line that is not true there decides the state, as it does after any answer
          var flagged = verdicts[end] !== 'within', k;
          for (k = end + 1; k <= lastIdx; k++) {
            if (!normalize(texts[k])) { clear(R.lines[k]); R.lines[k].status = 'empty'; continue; }
            if (flagged) { clear(R.lines[k]); R.lines[k].status = 'unchecked'; continue; }
            var tl = tail.lines[k];
            tl.raw = lineTexts[k];
            if (tl.prevIndex !== undefined) tl.prevIndex = end;
            R.lines[k] = tl;
          }
          if (!flagged && (tail.firstWrong > end || tail.firstUnreadable > end)) {
            R.firstWrong = tail.firstWrong > end ? tail.firstWrong : -1;
            R.firstUnreadable = tail.firstUnreadable > end ? tail.firstUnreadable : -1;
            delete R.unrounded;
            if (R.firstWrong >= 0) { R.state = 'wrong'; R.message = null; R.messageKey = null; R.messageParams = null; }
            else { R.state = 'unreadable'; R.message = tail.message || null; R.messageKey = tail.messageKey || null; R.messageParams = tail.messageParams || null; }
          }
        }
        return R;
      }
    }
    if (R.firstWrong >= 0) {
      var w = R.lines[R.firstWrong];
      if (w.diag && w.diag.tags && w.diag.tags.indexOf('rounded-early') < 0 && rdEarly(P, texts[R.firstWrong], E)) w.diag.tags.unshift('rounded-early');
      return R;
    }
    if (R.state !== 'complete') return R;
    // the exact check finished the work on its last line. When rounding changes the exact value, it is not the answer
    // yet: always on "Round 62.1504 to the nearest hundredth", and on "Solve … Round to …" unless `exactFinishes`
    // (Step A1: 10/3, or the exact 3.25 when the tenth is asked).
    if (E.some(function (e) { return Math.abs(e / RD.place - Math.round(e / RD.place)) > 1e-7; })) {
      if (RD.required || !CF.exactFinishes) { R.state = 'incomplete'; if (!RD.required) R.unrounded = true; withMsg(R, 'fin-round'); }
      return R;
    }
    // rounding changes nothing (the exact value sits at the place): the answer as a fraction or a root is fine, and a
    // decimal must be written to the place (2.5 to the tenth, not the padded 2.50)
    var fin = R.lastOkIndex >= 0 ? rdLineValues(texts[R.lastOkIndex], P, E, true) : null;
    if (CF.strictLast && fin && rdVerdict(fin, E, RD.place) === 'within' && !rdWritten(fin, RD.place)) { R.state = 'incomplete'; R.unrounded = true; withMsg(R, 'fin-round'); }
    return R;
  }

  // follows() on a rounded problem (its third argument): ≈ reads as =, and a line of rounded numbers within half of
  // the place of the line before's values keeps them
  function rdFollows(prevText, lineText, P) {
    var a = rdReadable(prevText), b = rdReadable(lineText), f = follows(a, b);
    if (f === true) return true;
    var A = parseLine(a, P.kind === 'statement' ? P.variable : null), vals = null;
    if (A.error) return f;
    if (A.kind === 'expr' && !A.vars.length) vals = [evalAt(A, 0)];
    else if (A.kind === 'statement' && !A.special && P.kind === 'statement') {
      var SA = describeSet(A, P.variable);
      if (!SA.intervals.length && SA.points.length) vals = SA.points.slice().sort(function (x, y) { return x - y; });
    }
    if (!vals) return f;
    return rdVerdict(rdLineValues(b, P, vals), vals, P.round.place) === 'within' ? true : f;
  }

  // the rounded answer in a hint: a decimal written anywhere (also as ".73"; not one the problem writes), a whole
  // number after "=", "≈", "about", "is", "rounds to", "es", "redondea a" and the like
  function roundLeak(t, P) {
    var E = roundTargets(P);
    if (!E) return null;
    var own = (normalize(P.raw) || '').match(/\d*\.?\d+/g) || [];
    // review fix 6-6: a decimal comma or trailing zeros ("3,3", "3.30") made plain, and the value to one or two more
    // places than asked ("3.33", "3.333": the answer before its last rounding)
    var texts = answerSpellings(t, false, false);
    for (var i = 0; i < E.length; i++) {
      var f = rdForm(Math.abs(E[i]), P.round.place), forms = [f];
      [10, 100].forEach(function (d) {
        var mf = rdForm(Math.abs(E[i]), Number((P.round.place / d).toPrecision(1)));
        if (mf.indexOf('.') >= 0 && forms.indexOf(mf) < 0) forms.push(mf);
      });
      if (f.indexOf('.') >= 0) { var g = f.replace(/0+$/, '').replace(/\.$/, ''); if (forms.indexOf(g) < 0 && g !== '0') forms.push(g); }
      for (var z = forms.length - 1; z >= 0; z--) if (/^0\.\d/.test(forms[z]) && forms.indexOf(forms[z].slice(1)) < 0) forms.push(forms[z].slice(1));
      for (var k = 0; k < forms.length; k++) {
        var e = escRe(forms[k]), tail = '(?![0-9]|[./][0-9])';
        if (own.indexOf(forms[k]) >= 0) continue;
        var re = forms[k].indexOf('.') >= 0 ? new RegExp('(?:^|[^0-9./a-z])' + e + tail) :
          new RegExp('(?:=|≈|\\b(?:about|around|approximately|roughly|nearly|close to|near|is|are|be|was|equals?|gives?|gets?|makes?|to|aproximadamente|cerca de|m[aá]s o menos|alrededor de|es|son|sea|da|igual a|a))\\s*-?\\s*' + e + tail);
        for (var ti = 0; ti < texts.length; ti++) if (re.test(texts[ti])) return { value: E[i], form: forms[k] };
      }
    }
    return null;
  }

  // ---- data lists (extension 13, Part 4) ----
  // A data problem gives a list of numbers (or (x, y) pairs, or a table "x: …; y: …") and asks for a statistic: the
  // mean, median, mode, range, minimum or maximum, the first or third quartile, the IQR, the five-number summary, the
  // sample or population standard deviation, a count (how many values in an interval, above or below a number), the
  // correlation coefficient r, or the direction (and strength) of the association; in English or Spanish ("Halla la
  // mediana de 3, 8, 5", "el rango intercuartílico", "asociación positiva fuerte"). It may name a plot (dot plot,
  // histogram, box plot, scatter plot): the page draws it from the list (src/visuals.js), never marking an answer.
  // Quartiles follow the TI-84 / NY Regents convention: Q1 and Q3 are the medians of the lower and upper halves, and
  // when the count is odd the median itself is in neither half (clStats, from the classify section, gives every center
  // and spread, so the two readers can never disagree).
  // readData(raw) → the problem (kind 'data'; P.data below), null when the text is not a data problem (a function's
  // range over a domain, "the mean of 4, 8 and x is 9", a sequence, values of an expression), or a refusal with a
  // message (a list that can't be split safely, such as "12,500,8"; two lists, such as day numbers and the data; r or an
  // association with no pairs). checkData(P, lines) → the result check() returns. A line is a labeled value ("median =
  // 8", "Q1 = 4, Q3 = 9", "IQR = 9 − 4 = 5", "s ≈ 2.14", "r ≈ 0.98"), the list (in any order) or one of its halves, a
  // calculation ("3 + 8 + 5 = 16"), a number, or the association in words ("strong positive association", "asociación
  // negativa débil"). Every number is checked exactly against the data. A rounded value follows the problem's rounding
  // phrase (S.rounding, extension 8: the exact value rounded half-up to the place is the answer; the exact value itself,
  // or a value written to more places than asked that is the true value to those places, is fine but not finished). A
  // problem that changes the data or asks for a goal ("the score she needs", "a fourth score is added", "above the
  // mean", a number outside the list) is not read. With no phrase, a standard deviation or r is accepted as a
  // decimal correct to the places written when it has at least `unroundedDecimals` places. The thresholds (the strength
  // of r, those decimals, which standard deviation "standard deviation" alone means, the longest list) are the `data`
  // section of src/steps-config.js, read through the config getter at the top of this file.
  function dlConfig() {
    var c = null;
    try { c = typeof getStepsConfig === 'function' ? getStepsConfig() : null; } catch (e) { c = null; }
    return c && c.data ? c.data : null;
  }
  MESSAGES['problem-data-list'] = 'I can’t tell where one number ends and the next one starts. Separate the values with a comma and a space, like 3, 8, 5.';
  MESSAGES['problem-data-labels'] = 'I see numbers that may be labels, like day numbers, next to the data. Give just the data values, like 4, 6, 9.';
  MESSAGES['problem-data-pairs'] = 'For this, I need (x, y) pairs, like (1, 3), (2, 5), (3, 8).';
  MESSAGES['problem-data-flat'] = 'All the x values or all the y values are the same, so these points have no r.';
  MESSAGES['problem-data-many'] = 'This list is too long for this page. Use at most {max} values.';
  MESSAGES['problem-data-bins'] = 'These intervals overlap, so one value could go in two bars. Use intervals like 0–10, 10–20, 20–30.';
  MESSAGES['problem-data-config'] ='This page can’t check data problems.';
  MESSAGES['err-data-line'] = 'Write a line like median = 8, or a calculation like 3 + 5 = 8.';
  // trial step 2: a bare number written after every asked value was found, and answering none of them (the count, the
  // sum, the largest value ...), would leave the work ending on a number that is not the answer
  MESSAGES['err-data-after'] = 'Line {n} is a new number after your answer. Which number answers the question?';
  MESSAGES['dl-why-center'] = 'Line {n} gives a center that does not fit the data. Put the values in order and work it out again.';
  MESSAGES['dl-why-mean'] = 'Line {n} gives a mean that does not fit the data. Add every value, then divide by how many values there are.';
  MESSAGES['dl-why-median'] = 'Line {n} gives a median that does not fit the data. Find the middle of the values in order, and if two share the middle, use the number halfway between them.';
  MESSAGES['dl-why-spread'] = 'Line {n} gives a value that does not fit the ordered data. Check which values you used.';
  MESSAGES['dl-why-sd'] = 'Line {n} gives a standard deviation that does not fit the data. Check which one the problem asks for, and each step.';
  MESSAGES['dl-why-r'] = 'Line {n} gives an r that does not fit the points. Check how you entered the points.';
  MESSAGES['dl-why-assoc'] = 'Line {n} does not match how the points go. As x gets bigger, does y go up or down, and how close are the points to a line?';
  MESSAGES['dl-why-count'] = 'Line {n} gives a count that does not fit the data. Count again, and look closely at values on the edges.';
  MESSAGES['dl-why-list'] = 'Line {n} does not have the same values as the data. Check that every value is copied once.';
  MESSAGES['dl-why-value'] = 'Line {n} gives a number that does not come from this data. Look again at what the problem asks for.';
  MESSAGES['fin-data-more'] = 'Every line so far is fine. Keep going until you give every value the problem asks for.';
  MESSAGES['fin-data-exact'] = 'Every line so far is fine. Give the exact value, since the problem does not ask you to round.';
  MESSAGES['fin-data-decimals'] = 'Every line so far is fine. Give the value to at least {d} decimal places.';
  MESSAGES['fin-data-strength'] = 'Every line so far is fine. Now say how strong the association is, too.';

  // the text with accents taken off, lower case, the dashes as '-', Σ kept apart from σ (∑), ¿ ¡ dropped
  function dlFlat(s) {
    return stripAccents(String(s == null ? '' : s).replace(/Σ/g, '∑').toLowerCase()).replace(DASH_RE, '-').replace(/[¿¡]/g, ' ');
  }
  // the statistic a problem asks for, in the order tried: each phrase is taken out once found, so "standard deviation"
  // inside "sample standard deviation" and "range" inside "interquartile range" count once
  var DL_ASK = [
    ['five', /\bfive[ -]?number summary\b|\bresumen de (?:los )?cinco numeros\b/],
    ['iqr', /\binterquartile range\b|\biqr\b|\brango intercuartil(?:ico)?\b|\bric\b/],
    ['quartiles', /\bfirst and third quartiles?\b|\bprimer y (?:el )?tercer cuartil(?:es)?\b|\b(?:the )?quartiles\b|\blos cuartiles\b/],
    ['q1', /\bfirst quartile\b|\blower quartile\b|\bq1\b|\bprimer cuartil\b|\bcuartil inferior\b/],
    ['q3', /\bthird quartile\b|\bupper quartile\b|\bq3\b|\btercer cuartil\b|\bcuartil superior\b/],
    ['s', /\bsample standard deviation\b|\bdesviacion (?:estandar|tipica) muestral\b/],
    ['sigma', /\bpopulation standard deviation\b|\bdesviacion (?:estandar|tipica) (?:poblacional|de la poblacion)\b/],
    ['sd', /\bstandard deviation\b|\bdesviacion (?:estandar|tipica)\b/],
    ['r', /\bcorrelation coefficient(?: r)?\b|\bcoeficiente de correlacion(?: r)?\b|\b(?:find|calculate|compute|state|give|halla|calcula|encuentra|da) r\b|\bvalue of r\b|\bvalor de r\b/],
    ['association', /\bassociation\b|\basociacion\b|\bcorrelation\b|\bcorrelacion\b/],
    ['median', /\bmedian\b|\bmediana\b/],
    ['mean', /\bmean\b|\baverage\b|\bmedia\b|\bpromedio\b/],
    ['mode', /\bmode\b|\bmoda\b/],
    ['range', /\brange\b|\brango\b|\brecorrido\b/],
    ['min', /\bminimum(?: value)?\b|\bvalor minimo\b|\bminimo\b|\bsmallest value\b/],
    ['max', /\bmaximum(?: value)?\b|\bvalor maximo\b|\bmaximo\b|\blargest value\b/]
  ];
  var DL_PLOT = [['dot', /\bdot ?plot\b|\bline plot\b|\bdiagrama de puntos\b|\bgrafica de puntos\b/], ['histogram', /\bhistogram\b|\bhistograma\b/],
    ['box', /\bbox(?:-and-whisker| and whisker)? ?plot\b|\bdiagrama de caja(?: y bigotes)?\b|\bgrafica de caja\b/], ['scatter', /\bscatter ?plot\b|\bdiagrama de dispersion\b|\bgrafica de dispersion\b/]];
  // the words that make a list something other than data: a function's range over a domain, a sequence's terms, a
  // regression line, a probability, a rate, a letter to find ("Let s be her third score. What must s be …"); and the
  // strength question
  var DL_NOT = /\bdomain\b|\bdominio\b|\bsequences?\b|\bsucesion(?:es)?\b|\bsecuencias?\b|\bterms?\b|\bterminos?\b|\bnext\b|\bsiguientes?\b|\bregression\b|\bregresion\b|\bbest[ -]fit\b|\bmejor ajuste\b|\bslope\b|\bpendiente\b|\bpredict|\bpredec|\bprobabilit|\bprobabilidad\b|\bfunction\b|\bfuncion\b|\bequation\b|\becuacion\b|\bsolve\b|\bresuelve\b|\brates?\b|\btasas?\b|\blet [a-z] (?:be|represent|stand)|\bsea [a-z]\b|\bmust\b|\bdebe\b/;
  // the words of a problem that changes the data or asks for a goal ("What score does she need on the third test …",
  // "A fourth score of 100 is added", "if each value is doubled", "how many values are above the mean", "the mean
  // absolute deviation", "the sixth number"): the list is then not the whole question, so the problem is not read
  var DL_CHANGE = /\bneeds?\b|\bneeded\b|\bgoal\b|\bnew\b|\badded\b|\badd(?:s|ing)? (?:a|an|one|another)\b|\bremoved?\b|\bdropped\b|\breplaced?\b|\bdoubled?\b|\btripled?\b|\bhalved\b|\b(?:increased|decreased|multiplied|divided) by\b|\b(?:each|every) (?:value|number|score|data value)\b|\b(?:second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last|missing|another|one more|other) (?:number|value|score|test|quiz|exam|grade|game|data value)\b|\b(?:above|below|over|under|greater than|less than|more than|fewer than|higher than|lower than) (?:the )?(?:mean|median|average)\b|\babsolute deviation\b|\bmean deviation\b|\bnecesit|\bmeta\b|\bnuev[oa]s?\b|\bagreg|\ba[nñ]ad|\bquit(?:a|an|ado|ada)\b|\belimin|\bduplic|\bel doble\b|\btriplic|\bcada (?:valor|numero|dato|nota)\b|\b(?:segund|tercer|cuart|quint|sext|septim|octav|noven|decim)[oa]? (?:numero|valor|nota|examen|prueba|partido|dato|puntuacion)\b|\b(?:otr|ultim)[oa] (?:numero|valor|nota|examen|prueba|dato)\b|\bque falta\b|\b(?:por encima|por debajo|encima|debajo|mayores?|menores?|mas|menos) (?:de |que )?(?:la |el )?(?:media|mediana|promedio)\b|\bdesviacion (?:media )?absoluta\b|\bdesviacion media\b/;
  var DL_STRENGTH_Q = /\bstrength\b|\bstrong or weak\b|\bweak or strong\b|\bhow strong\b|\bfuerza\b|\bfuerte o debil\b|\bdebil o fuerte\b|\bque tan fuerte\b/;
  var DL_N = '-?\\d+(?:\\.\\d+)?';
  // how many values are in an interval, between two numbers, above or below one
  var DL_HOW_MANY = /\b(?:how many|cuant[oa]s)\b/;
  var DL_COUNT = new RegExp('(?:\\b(?:in|en) (?:the |el )?interval[o]? (' + DL_N + ')\\s*-\\s*(' + DL_N + ')|\\bbetween (' + DL_N + ') and (' + DL_N + ')|\\bentre (' + DL_N + ') y (' + DL_N + ')|\\bfrom (' + DL_N + ') to (' + DL_N + ')|\\bde (' + DL_N + ') a (' + DL_N + ')|\\b(mayores o iguales (?:que|a)|menores o iguales (?:que|a)|(?:greater|more) than or equal to|(?:less|fewer) than or equal to|greater than|more than|above|over|mayores? (?:que|de)|mas de|por encima de|less than|fewer than|below|under|menores? (?:que|de)|menos de|por debajo de|at least|al menos|como minimo|at most|no more than|como maximo|a lo sumo) (' + DL_N + '))');
  var DL_BINS = new RegExp('\\b(?:intervals|intervalos|bins|clases)\\b[^.?]*?((?:' + DL_N + ')\\s*-\\s*(?:' + DL_N + ')(?:\\s*(?:,|and|y)\\s*(?:and\\s+|y\\s+)?(?:' + DL_N + ')\\s*-\\s*(?:' + DL_N + '))+)');
  var DL_WIDTH = new RegExp('\\b(?:intervals?|intervalos?|bins?|clases?) (?:of width|with width|de ancho|con (?:un )?ancho de) (' + DL_N + ')(?:,? (?:starting at|que empiezan en|que empieza en|empezando en|desde) (' + DL_N + '))?');
  // a word for the labels of a list ("on days 1, 2, 3"): such a list is not the data
  var DL_LABEL_WORD = /(?:days?|weeks?|months?|years?|games?|rounds?|trials?|hours?|minutes?|tests? number|dias?|semanas?|mes(?:es)?|anos?|partidos?|rondas?|horas?|minutos?|juegos?)\s*$/;
  function dlCut(s, a, b) { var fill = ''; for (var i = a; i < b; i++) fill += ' '; return s.slice(0, a) + fill + s.slice(b); }
  // the numbers of a text in runs (a list): { runs: [{ values, start, end }], ambiguous }. A comma with no space
  // between digits and three digits after it is a thousands comma (1,000) when the list's other commas have a space;
  // a list that mixes commas with and without a space, or thousands commas with bare commas, can't be split safely.
  var DL_TOKEN = /[-+]?(?:\d{1,3}(?:,\d{3})+(?!\d|,\d)|\d+)(?:\.\d+)?|[-+]?\.\d+/g;
  function dlRuns(s) {
    var re = new RegExp(DL_TOKEN.source, 'g'), toks = [], m, runs = [], ambiguous = false;
    while ((m = re.exec(s))) {
      if (/[a-z0-9_.]/i.test(s.charAt(m.index - 1))) continue;   // "x2", "Q1": not data
      toks.push({ text: m[0], start: m.index, end: m.index + m[0].length });
    }
    var out = toks, cur = null;
    for (var i = 0; i < out.length; i++) {
      var tk = out[i], gap = cur ? s.slice(cur.end, tk.start) : null;
      var sep = gap === null ? null : /^,$/.test(gap) ? 'bare' : /^\s*[,;]\s*(?:(?:and|y|&)\s+)?$/.test(gap) || /^\s+(?:and|y|&)\s+$/.test(gap) || /^\s*,\s*(?:and|y)\s*$/.test(gap) ? 'spaced' : null;
      if (cur && sep) {
        // "12,500,8": a bare comma before three digits may be a thousands comma
        if (sep === 'bare' && /^\d{3}(?:\.|$)/.test(tk.text)) cur.seps.three = true;
        cur.values.push(tk.text); cur.end = tk.end; cur.seps[sep] = true;
      } else {
        if (cur) runs.push(cur);
        cur = { values: [tk.text], start: tk.start, end: tk.end, seps: {} };
      }
    }
    if (cur) runs.push(cur);
    runs.forEach(function (rn) {
      var grouped = rn.values.some(function (v) { return v.indexOf(',') >= 0; });
      if ((rn.seps.bare && rn.seps.spaced) || (grouped && rn.seps.bare) || rn.seps.three) ambiguous = true;
      if (grouped && rn.values.length === 1 && /^\d{1,3}(,\d{3}){2,}$/.test(rn.values[0])) rn.alone = true;   // "100,200,300": a list or a big number?
      rn.nums = rn.values.map(function (v) { return Number(v.replace(/,/g, '')); });
    });
    return { runs: runs, ambiguous: ambiguous };
  }
  function dlModes(a) {
    var cnt = {}, most = 0, keys = [];
    a.forEach(function (v) { var k = String(v); if (!cnt[k]) { cnt[k] = 0; keys.push(v); } cnt[k]++; if (cnt[k] > most) most = cnt[k]; });
    var modes = keys.filter(function (v) { return cnt[String(v)] === most; });
    if (most < 2 || modes.length === keys.length) modes = [];
    return { modes: modes.sort(function (p, q) { return p - q; }), most: most };
  }
  // every statistic of a list (clStats for the centers, quartiles and spread) and of a list of pairs (r)
  function dlStats(values, pairs) {
    var out = { n: 0 };
    if (values && values.length) {
      var st = clStats(values), a = st.sorted, n = a.length, half = Math.floor(n / 2);
      var sum = a.reduce(function (s, v) { return s + v; }, 0), ss = a.reduce(function (s, v) { return s + (v - st.mean) * (v - st.mean); }, 0), md = dlModes(a);
      out = { n: n, sorted: a, sum: sum, mean: st.mean, median: st.median, q1: st.q1, q3: st.q3, iqr: st.iqr, range: st.range, min: st.min, max: st.max,
        modes: md.modes, most: md.most, ss: ss, svar: n > 1 ? ss / (n - 1) : NaN, pvar: ss / n, s: n > 1 ? Math.sqrt(ss / (n - 1)) : NaN, sigma: Math.sqrt(ss / n),
        lower: a.slice(0, half), upper: a.slice(n - half) };
      // the quartiles with the median counted in both halves (another convention, and a common slip on Regents work)
      if (n % 2 === 1 && n >= 3) {
        out.lowerIn = a.slice(0, half + 1); out.upperIn = a.slice(n - half - 1);
        out.q1In = clMedianOf(out.lowerIn); out.q3In = clMedianOf(out.upperIn); out.iqrIn = out.q3In - out.q1In;
      }
      // the middle of the list as written, before sorting (the median-unsorted slip)
      var w = values, wn = w.length;
      out.unsortedMiddle = wn % 2 ? w[(wn - 1) / 2] : (w[wn / 2 - 1] + w[wn / 2]) / 2;
      out.midSum = n % 2 ? NaN : a[n / 2 - 1] + a[n / 2];
    }
    if (pairs && pairs.length >= 2) {
      var k = pairs.length, mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0;
      pairs.forEach(function (p) { mx += p[0] / k; my += p[1] / k; });
      pairs.forEach(function (p) { sxx += (p[0] - mx) * (p[0] - mx); syy += (p[1] - my) * (p[1] - my); sxy += (p[0] - mx) * (p[1] - my); });
      out.pairCount = k; out.meanX = mx; out.meanY = my;
      out.r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
      if (Math.abs(out.r) > 1) out.r = out.r > 0 ? 1 : -1;
    }
    return out;
  }
  // the direction and strength r gives (the `data.strength` thresholds)
  function dlAssoc(r, cfg) {
    var S = cfg.strength, a = Math.abs(r);
    if (a < S.none) return { dir: 'none', strength: null };
    return { dir: r > 0 ? 'positive' : 'negative', strength: a >= S.strong ? 'strong' : a >= S.weak ? 'moderate' : 'weak' };
  }
  var DL_STAT_EN = { mean: 'mean', median: 'median', mode: 'mode', range: 'range', min: 'min', max: 'max', q1: 'Q1', q3: 'Q3', iqr: 'IQR', s: 's', sigma: 'σ', sd: 'standard deviation', r: 'r', count: 'count' };
  // the statistics that are usually not a short decimal: with no rounding phrase, a decimal correct to its places is accepted
  var DL_IRRATIONAL = { s: true, sigma: true, sd: true, r: true };
  function dlText(v, irrational) {
    var d4 = Math.round(v * 10000) / 10000;
    return near(v, d4, 1e-12) ? String(d4) : irrational && !near(v, Number(fmtNum(v)), 1e-12) ? String(d4) : fmtNum(v);
  }
  function dlCountOf(values, c) {
    return values.filter(function (v) {
      var lo = c.lo == null || (c.loIn ? v >= c.lo - 1e-9 : v > c.lo + 1e-9), hi = c.hi == null || (c.hiIn ? v <= c.hi + 1e-9 : v < c.hi - 1e-9);
      return lo && hi;
    }).length;
  }
  function dlCountSpec(m) {
    var g = function (k) { return m[k] != null ? Number(m[k]) : null; };
    if (m[1] != null) return { lo: g(1), hi: g(2), loIn: true, hiIn: true, interval: true };
    if (m[3] != null) return { lo: g(3), hi: g(4), loIn: true, hiIn: true };
    if (m[5] != null) return { lo: g(5), hi: g(6), loIn: true, hiIn: true };
    if (m[7] != null) return { lo: g(7), hi: g(8), loIn: true, hiIn: true };
    if (m[9] != null) return { lo: g(9), hi: g(10), loIn: true, hiIn: true };
    var w = m[11], x = g(12);
    if (/^(?:greater than|more than|above|over|mayores? (?:que|de)|mas de|por encima de)$/.test(w)) return { lo: x, hi: null, loIn: false };
    if (/^(?:less than|fewer than|below|under|menores? (?:que|de)|menos de|por debajo de)$/.test(w)) return { lo: null, hi: x, hiIn: false };
    if (/^(?:at least|al menos|como minimo|mayores o iguales (?:que|a)|(?:greater|more) than or equal to)$/.test(w)) return { lo: x, hi: null, loIn: true };
    return { lo: null, hi: x, hiIn: true };
  }

  function readData(raw) {
    var text0 = String(raw == null ? '' : raw).trim();
    if (!text0 || /\.\.\.|…/.test(text0)) return null;
    var flat = dlFlat(text0).replace(/['’]/g, '').replace(/(\d)\s+(?:m|g|l|h)\b/g, '$1');
    // a function (f(x)), a letter in the math ("2x + 1", "and x is 9", "x = 1, 2, 3"): not a data problem
    if (/[a-z]\s*\(\s*[a-z]\s*\)/.test(flat) || DL_NOT.test(flat) || DL_CHANGE.test(flat)) return null;
    var scan = flat.replace(/\$/g, ' ').replace(/%/g, ' ');
    // pairs or a table "x: 1, 2, 3; y: 4, 5, 6" (clPairs, from the classify section)
    var pr = clPairs(scan), pairs = null;
    if (pr) { pairs = pr.pairs; scan = dlCut(scan, pr.start, pr.end); }
    scan = scan.replace(/\(\s*x\s*,\s*y\s*\)/g, function (s) { return dlCut(s, 0, s.length); });
    // the count question and the histogram's intervals
    var count = null, bins = null, width = null, hm = DL_HOW_MANY.exec(scan), cm = null, bm, wm;
    if (hm) {
      cm = DL_COUNT.exec(scan.slice(hm.index));
      if (cm && scan.slice(hm.index, hm.index + cm.index).indexOf('?') < 0) { count = dlCountSpec(cm); scan = dlCut(scan, hm.index + cm.index, hm.index + cm.index + cm[0].length); }
    }
    if ((bm = DL_BINS.exec(scan))) {
      bins = [];
      var bre = new RegExp('(' + DL_N + ')\\s*-\\s*(' + DL_N + ')', 'g'), b1;
      while ((b1 = bre.exec(bm[1]))) bins.push([Number(b1[1]), Number(b1[2])]);
      var bs = bm.index + bm[0].length - bm[1].length;
      scan = dlCut(scan, bs, bs + bm[1].length);
    } else if ((wm = DL_WIDTH.exec(scan))) {
      width = { w: Number(wm[1]), start: wm[2] != null ? Number(wm[2]) : null };
      scan = dlCut(scan, wm.index, wm.index + wm[0].length);
    }
    // Q1 and Q3 are read as asks below (from the text before they are blanked), never as a letter or a number
    var scanQ = scan;
    scan = scan.replace(/\bq\s*[13]\b/g, '  ');
    // a letter standing in the math: "2x", "x =", "+ n", a single letter word that is not a, e, i, o, r, s, u or y
    // ("between x and y", "entre x e y" name the two variables)
    if (/\d[a-z](?![a-z])/.test(scan) || /(?:^|[^a-z])[a-z]\s*(?:=|<|>|\^|\+|\*)/.test(scan) || /[=+*^\/<>]\s*[a-z](?![a-z])/.test(scan) ||
      /(?:^|[^a-z0-9ñ])[b-df-hj-nptv-xz](?![a-z0-9ñ])/.test(scan.replace(/\b(?:x|y)\s*-?\s*(?:values?|valores?|axis|eje)\b/g, ' ').replace(/\b(?:x (?:and|e|y) y|y (?:and|e|y) x)\b/g, ' '))) return null;
    // what is asked
    var words = scanQ, asks = [], k, wd;
    for (k = 0; k < DL_ASK.length; k++) {
      if (DL_ASK[k][1].test(words)) { asks.push(DL_ASK[k][0]); words = words.replace(new RegExp(DL_ASK[k][1].source, 'g'), ' '); }
    }
    if (count) asks.push('count');
    var strengthAsked = DL_STRENGTH_Q.test(flat), plot = null;
    if (strengthAsked && asks.indexOf('association') < 0) asks.push('association');
    for (k = 0; k < DL_PLOT.length; k++) if (DL_PLOT[k][1].test(flat)) { plot = DL_PLOT[k][0]; break; }
    // "Which is greater, the mean or the median?" compares two values: not read
    if (/\b(?:greater|larger|bigger|smaller|less|lesser|higher|lower|mayor|menor|which|cual)\b/.test(words) && asks.length > 1 && !count) return null;
    if (!asks.length) return null;
    var list = dlRuns(scan), runs = list.runs.filter(function (rn) { return rn.values.length >= 2; });
    var cfg = dlConfig();
    var refuse = function (key, params) { return withMsg({ ok: false, error: 'data' }, key, params); };
    var needPairs = asks.indexOf('r') >= 0 || asks.indexOf('association') >= 0;
    if (pairs) {
      if (runs.length || asks.some(function (a) { return a !== 'r' && a !== 'association'; })) return null;
    } else {
      if (list.ambiguous || (!runs.length && list.runs.some(function (rn) { return rn.alone; }))) return refuse('problem-data-list');
      if (runs.length > 1) return refuse('problem-data-labels');
      if (!runs.length) return null;
      if (DL_LABEL_WORD.test(scan.slice(0, runs[0].start).replace(/[\s(\[{:]+$/, ''))) return refuse('problem-data-labels');
      if (needPairs) return refuse('problem-data-pairs');
    }
    var n = pairs ? pairs.length : runs[0].nums.length;
    // a number on its own outside the list, the count and the intervals ("The mean of 6 numbers is 10", "a mean of
    // 88"): the question is about more than the list, so it is not read (the number of values, "the 5 scores", is fine)
    if (list.runs.some(function (rn) { return rn.values.length === 1 && rn.nums[0] !== n; })) return null;
    if (!cfg) return refuse('problem-data-config');
    if (n > cfg.maxValues) return refuse('problem-data-many', { max: cfg.maxValues });
    // intervals that overlap ("0–12, 10–20"): a value could sit in two bars, so the histogram and the count can't be read
    if (bins) {
      var sb = bins.slice().sort(function (p, q) { return p[0] - q[0]; });
      for (k = 1; k < sb.length; k++) if (sb[k][0] < sb[k - 1][1] - 1e-9) return refuse('problem-data-bins');
    }
    var values = pairs ? null : runs[0].nums, st = dlStats(values, pairs);
    if (pairs && !isFinite(st.r)) return refuse('problem-data-flat');
    if (!pairs && n < 2) return null;
    // the asks in order: the five-number summary is its five values; "the quartiles" both; plain "standard deviation" as
    // the config says (sample, population or either)
    var order = [];
    asks.forEach(function (a) {
      if (a === 'five') ['min', 'q1', 'median', 'q3', 'max'].forEach(function (x) { if (order.indexOf(x) < 0) order.push(x); });
      else if (a === 'quartiles') ['q1', 'q3'].forEach(function (x) { if (order.indexOf(x) < 0) order.push(x); });
      else if (a === 'sd') { var u = cfg.sdUnspecified === 'sample' ? 's' : cfg.sdUnspecified === 'population' ? 'sigma' : 'sd'; if (order.indexOf(u) < 0 && order.indexOf('s') < 0 && order.indexOf('sigma') < 0) order.push(u); }
      else if (order.indexOf(a) < 0) order.push(a);
    });
    if ((order.indexOf('s') >= 0 || order.indexOf('sd') >= 0) && !(n > 1)) return null;
    // the histogram's intervals: the ones the problem names, else equal widths from the width (and start) it names
    if (plot === 'histogram' && !bins && width && width.w > 0 && values) {
      var lo = width.start != null ? width.start : Math.floor(st.min / width.w) * width.w, list2 = [], whole = values.every(function (v) { return v === Math.round(v); });
      for (var b = lo; b <= st.max + 1e-9 && list2.length < 40; b += width.w) list2.push([b, whole ? b + width.w - 1 : b + width.w]);
      bins = list2;
    }
    // a count in one of those intervals follows the histogram's rule (histogramScene in src/visuals.js), so the bar the
    // page draws and the count it accepts agree: intervals that share edges ("0–10, 10–20") hold [a, b), the last one
    // closed; whole-number intervals one apart ("10–19, 20–29") hold both ends
    if (count && count.interval && bins && bins.length) {
      var shared = !(bins.every(function (q) { return q[1] === Math.round(q[1]); }) && bins.length > 1 && bins[1][0] === bins[0][1] + 1);
      for (k = 0; k < bins.length; k++) {
        if (near(bins[k][0], count.lo, 1e-9) && near(bins[k][1], count.hi, 1e-9)) { if (shared && k < bins.length - 1) count.hiIn = false; break; }
      }
    }
    var answers = {}, parts = [];
    order.forEach(function (a) {
      if (a === 'association') { answers.association = dlAssoc(st.r, cfg); return; }
      if (a === 'mode') { answers.mode = st.modes.slice(); parts.push('mode = ' + (st.modes.length ? st.modes.map(fmtNum).join(' and ') : 'no mode')); return; }
      if (a === 'count') { answers.count = dlCountOf(values, count); parts.push('count = ' + answers.count); return; }
      if (a === 'sd') { answers.sd = [st.s, st.sigma]; parts.push('s ≈ ' + dlText(st.s, true) + ' (or σ ≈ ' + dlText(st.sigma, true) + ')'); return; }
      answers[a] = st[a];
      parts.push(DL_STAT_EN[a] + (DL_IRRATIONAL[a] && !near(st[a], Number(fmtNum(st[a])), 1e-12) ? ' ≈ ' : ' = ') + dlText(st[a], DL_IRRATIONAL[a]));
    });
    if (answers.association) {
      var A = answers.association;
      parts.push(A.dir === 'none' ? 'no association' : (strengthAsked ? A.strength + ' ' : '') + A.dir + ' association');
    }
    var span = pairs ? [pr.start, pr.end] : [runs[0].start, runs[0].end], body = text0.slice(span[0], span[1]);
    var P = { ok: true, raw: text0, body: body, kind: 'data', verb: 'data', topic: 'statistics', variable: null, normalized: normalize(body), answerText: parts.join(', ') };
    P.data = { values: values, pairs: pairs, n: n, asks: order, plot: plot, count: count, bins: bins, width: width, strengthAsked: strengthAsked, stats: st, answers: answers };
    var numeric = order.filter(function (a) { return a !== 'association' && a !== 'mode'; });
    if (numeric.length === 1 && order.length === 1 && a1(numeric[0])) P.roundTargets = [a1(numeric[0])];
    function a1(a) { var v = a === 'sd' ? st.s : answers[a]; return typeof v === 'number' && isFinite(v) ? v : null; }
    // an association question alone is a choice between a few words: the check-up never asks it (src/diagnostic.js)
    if (order.length === 1 && order[0] === 'association') P.guessAs = 'data-association';
    return P;
  }

  // ---- the lines of a data problem
  var DL_LABELS = [
    ['lower', '(?:the )?(?:lower|bottom|first) half|(?:la )?mitad (?:inferior|de abajo|baja)'],
    ['upper', '(?:the )?(?:upper|top|second) half|(?:la )?mitad (?:superior|de arriba|alta)'],
    ['sorted', '(?:the )?(?:data )?(?:sorted|in order|ordered)|(?:los )?(?:datos )?(?:ordenad[oa]s|en orden)|(?:the )?data|(?:los )?datos'],
    ['sqdev', '(?:the )?squared deviations|(?:the )?deviations squared|(?:los )?cuadrados de las desviaciones|(?:las )?desviaciones al cuadrado'],
    ['dev', '(?:the )?deviations(?: from the mean)?|(?:las )?desviaciones(?: de la media)?'],
    ['iqr', '(?:the )?iqr|(?:the )?interquartile range|(?:el )?rango intercuartil(?:ico)?|(?:el )?ric'],
    ['q1', '(?:the )?q ?1|(?:the )?(?:first|lower) quartile|(?:el )?primer cuartil|(?:el )?cuartil inferior'],
    ['q3', '(?:the )?q ?3|(?:the )?(?:third|upper) quartile|(?:el )?tercer cuartil|(?:el )?cuartil superior'],
    ['svar', 's ?\\^ ?2|s²|(?:the )?sample variance|(?:la )?varianza muestral'],
    ['pvar', 'σ ?x? ?\\^ ?2|σx?²|(?:the )?population variance|(?:la )?varianza poblacional'],
    ['var', '(?:the )?variance|(?:la )?varianza'],
    ['s', '(?:the )?sample (?:standard deviation|sd)|(?:la )?desviacion (?:estandar|tipica) muestral|s ?x|s'],
    ['sigma', '(?:the )?population (?:standard deviation|sd)|(?:la )?desviacion (?:estandar|tipica) poblacional|σ ?x|σ|sigma'],
    ['sd', '(?:the )?standard deviation|sd|(?:la )?desviacion (?:estandar|tipica)'],
    ['r', '(?:the )?correlation coefficient(?: r)?|(?:el )?coeficiente de correlacion(?: r)?|r'],
    ['median', '(?:the )?median|(?:la )?mediana|med'],
    ['mean', '(?:the )?mean|(?:the )?average|(?:la )?media|(?:el )?promedio|x̄|xbar|x-bar|x bar'],
    ['mode', '(?:the )?modes?|(?:la )?modas?'],
    ['range', '(?:the )?range|(?:el )?rango|(?:el )?recorrido'],
    ['min', '(?:the )?(?:min|minimum|smallest value|lowest value)|(?:el )?(?:minimo|valor minimo|valor mas pequeno)|min'],
    ['max', '(?:the )?(?:max|maximum|largest value|highest value)|(?:el )?(?:maximo|valor maximo|valor mas grande)|max'],
    ['n', '(?:the )?number of values|(?:la )?cantidad de (?:datos|valores)|n'],
    ['count', '(?:the )?count|(?:el )?conteo|(?:la )?cantidad'],
    ['sum', '(?:the )?(?:sum|total)|(?:la )?suma|(?:el )?total|∑ ?x?']
  ];
  var DL_SEP = '\\s*(?:=|≈|~=|:|\\bis\\b|\\bes\\b|\\bequals\\b|\\bigual a\\b)';
  var DL_LABEL_RE = DL_LABELS.map(function (l) { return { id: l[0], re: new RegExp('^(?:' + l[1] + ')(?=' + DL_SEP + ')') }; });
  var DL_SPLIT = new RegExp('(^|[,;]\\s*|\\s(?:and|y)\\s+)(?:' + DL_LABELS.map(function (l) { return l[1]; }).join('|') + ')(?=' + DL_SEP + ')', 'g');
  var DL_FILLER = /^(?:so|then|thus|therefore|hence|entonces|asi que|luego|por lo tanto|the answer is|my answer is|answer|la respuesta es|respuesta)\s*[:,]?\s+/;
  var DL_DIR = { positive: /\bpositiv[ea]s?\b|\bpositivo\b/, negative: /\bnegativ[ea]s?\b|\bnegativo\b/ };
  var DL_STRENGTH = { strong: /\bstrong(?:ly)?\b|\bfuerte(?:mente)?\b/, moderate: /\bmoderate(?:ly)?\b|\bmoderad[oa]\b/, weak: /\bweak(?:ly)?\b|\bdebil(?:mente)?\b/ };
  var DL_NONE = /\bno (?:association|correlation|relationship|trend|asociacion|correlacion|relacion)\b|\bno (?:hay|tiene|existe) (?:ninguna )?(?:asociacion|correlacion|relacion)\b|\bsin (?:asociacion|correlacion|relacion)\b|\bninguna (?:asociacion|correlacion|relacion)\b|^(?:none|ninguna)$/;
  function dlLink(text) {
    var t = String(text).replace(/\$/g, '').trim();
    var um = /^([^a-z]*[\d)])\s*([a-z][a-z\s]*)$/.exec(t);
    if (um && !/sqrt/.test(um[2])) t = um[1].trim();   // "8 miles", "3 values": the unit words are left off
    if (!t) return null;
    var lit = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(t), frac = /^[+-]?\d+\/\d+$/.test(t);
    var nt = normalize(t);
    if (!nt || /[a-z]/.test(nt.replace(/sqrt/g, ''))) return null;
    var ex = parseExpr(nt);
    if (ex.error || ex.vars.length) return null;
    var v = evalAt(ex, 0);
    if (!isFinite(v)) return null;
    if (frac) { var fp = t.replace(/^[+-]/, '').split('/'); lit = Number(fp[1]) > 1 && gcd(Number(fp[0]), Number(fp[1])) === 1; }
    var dm = /\.(\d+)$/.exec(t);
    return { text: t, value: v, literal: lit, decimals: dm && lit ? dm[1].length : 0 };
  }
  // "9 − 4 = 5", "√7.5 ≈ 2.74": the links and the relation before each (rels[0] is the one after a label)
  // a link that only names statistics ("Q3 − Q1", "max − min", "sum/n", "(Q1 + Q3)/2"): the formula, skipped (the
  // numbers after it carry the claim)
  var DL_FORMULA = /^[\s()+\-*\/^√·×÷\d.]*(?:\b(?:q ?[13]|max(?:imum)?|min(?:imum)?|sum|total|n|mean|median|range|iqr|xbar|maximo|minimo|suma|media|mediana|rango)\b[\s()+\-*\/^√·×÷\d.]*)+$/;
  function dlChain(text, first) {
    var bits = String(text).split(/\s*(=|≈|~=)\s*/), links = [], rels = [], carry = null;
    for (var i = 0; i < bits.length; i += 2) {
      var rel = i === 0 ? first || null : bits[i - 1] === '=' ? '=' : '≈';
      if (carry !== null) rel = carry === '≈' || rel === '≈' ? '≈' : carry || rel;
      if (i + 2 < bits.length && /[a-z]/.test(bits[i]) && DL_FORMULA.test(bits[i])) { carry = rel || ''; continue; }
      carry = null;
      var l = dlLink(bits[i]);
      if (!l) return null;
      links.push(l); rels.push(rel);
    }
    return links.length ? { links: links, rels: rels } : null;
  }
  function dlNumList(text) {
    var t = String(text).replace(/[{}\[\]]/g, ' ').trim();
    if (!/^[-+]?\.?\d/.test(t)) return null;
    var R = dlRuns(t);
    if (R.ambiguous || R.runs.length !== 1 || R.runs[0].start > 0 || t.slice(R.runs[0].end).trim()) return null;
    return R.runs[0].nums;
  }
  function dlAssocWords(t) {
    var dir = null, strength = null, k, neg = /\b(?:not|no|isnt|nor|ni)\s+(?:very\s+|muy\s+|a\s+|an\s+|una?\s+)?$/;
    if (DL_NONE.test(t)) return { dir: 'none', strength: null };
    for (k in DL_DIR) if (Object.prototype.hasOwnProperty.call(DL_DIR, k)) { var m = DL_DIR[k].exec(t); if (m) { if (neg.test(t.slice(0, m.index)) || dir) return { bad: true }; dir = k; } }
    for (k in DL_STRENGTH) if (Object.prototype.hasOwnProperty.call(DL_STRENGTH, k)) { var s = DL_STRENGTH[k].exec(t); if (s) { if (neg.test(t.slice(0, s.index)) || strength) return { bad: true }; strength = k; } }
    return dir || strength ? { dir: dir, strength: strength } : null;
  }
  // a line as claims: [{ type: 'label' | 'list' | 'assoc' | 'chain' | 'bare' | 'pairs', ... }], or null (unreadable)
  function dlClaims(raw) {
    var t = dlFlat(raw).replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').trim(), prev;
    do { prev = t; t = t.replace(DL_FILLER, ''); } while (t !== prev);
    if (!t) return null;
    // "IQR = 5 because Q3 = 8 and Q1 = 3": the reason is more claims
    t = t.replace(/\s*,?\s+(?:because|since|porque|ya que|pues)\s+/g, ', ');
    var starts = [], m, re = new RegExp(DL_SPLIT.source, 'g');
    while ((m = re.exec(t))) { starts.push(m.index + m[1].length); if (m[0].length === 0) re.lastIndex++; }
    var pieces = [];
    if (!starts.length || starts[0] > 0) pieces.push({ text: t.slice(0, starts.length ? starts[0] : t.length).replace(/[\s,;]+$/, '').replace(/\s(?:and|y)$/, ''), label: null });
    for (var i = 0; i < starts.length; i++) {
      var seg = t.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : t.length).replace(/[\s,;]+$/, '').replace(/\s(?:and|y)$/, '').trim();
      pieces.push({ text: seg, label: true });
    }
    var claims = [];
    for (var p = 0; p < pieces.length; p++) {
      var pc = pieces[p];
      if (!pc.text) continue;
      if (pc.label) {
        var id = null, lm = null;
        for (var q = 0; q < DL_LABEL_RE.length && !id; q++) { lm = DL_LABEL_RE[q].re.exec(pc.text); if (lm) id = DL_LABEL_RE[q].id; }
        if (!id) return null;
        var rest = pc.text.slice(lm[0].length), sm = new RegExp('^' + DL_SEP + '\\s*').exec(rest), op = sm ? sm[0].trim() : '=';
        var val = rest.slice(sm ? sm[0].length : 0).trim(), extra = null, about = /^(?:about|approximately|around|roughly|aproximadamente|cerca de|alrededor de)\s+/.exec(val);
        if (about) { val = val.slice(about[0].length); op = '≈'; }
        // "r ≈ 0.98, strong positive": the words after a comma are a claim of their own
        var cut = /[,;]\s+(?=[a-z])/.exec(val);
        if (cut && id !== 'mode') { extra = val.slice(cut.index + cut[0].length); val = val.slice(0, cut.index).trim(); }
        var rel0 = op === '≈' || op === '~=' ? '≈' : '=';
        if (id === 'lower' || id === 'upper' || id === 'sorted') {
          var L = dlNumList(val);
          if (!L) return null;
          claims.push({ type: id === 'sorted' ? 'list' : 'half', half: id, values: L });
        } else if (id === 'sqdev' || id === 'dev') {
          var DV = dlNumList(val);
          if (!DV) return null;
          claims.push({ type: 'devs', squared: id === 'sqdev', values: DV });
        } else if (id === 'mode' && (DL_NONE.test(val) || /^(?:no mode|none|ninguna|no hay moda|sin moda|no tiene moda)$/.test(val))) {
          claims.push({ type: 'label', label: 'mode', none: true });
        } else if (id === 'mode' && /,|\band\b|\by\b/.test(val)) {
          var ml = dlNumList(val.replace(/\s(?:and|y)\s/g, ', '));
          if (!ml) return null;
          claims.push({ type: 'label', label: 'mode', set: ml });
        } else {
          // thousands commas ("2,000") and a decimal comma ("r ≈ 0,85", "media = 6,5"; three digits after it are a
          // thousands comma unless the number starts with 0)
          val = val.replace(/(^|[^\d,.])([1-9]\d{0,2}(?:,\d{3})+)(?![\d,])/g, function (s0, a, num) { return a + num.replace(/,/g, ''); })
            .replace(/(^|[^\d,])(\d+),(\d+)(?![\d,])/g, function (s0, a, ip, fp) { return fp.length !== 3 || /^0+$/.test(ip) ? a + ip + '.' + fp : s0; });
          var ch = dlChain(val, rel0);
          if (!ch) {
            // "the association is strong and positive": a label for words
            if (id === 'sorted') return null;
            return null;
          }
          claims.push({ type: 'label', label: id, links: ch.links, rels: ch.rels });
        }
        if (extra) { var ex2 = dlClaims(extra); if (!ex2) return null; claims = claims.concat(ex2); }
        continue;
      }
      var txt = pc.text, aw = dlAssocWords(txt);
      if (/^(?:there is )?no mode$|^(?:no hay|no tiene) moda$|^(?:sin|ninguna) moda$/.test(txt)) { claims.push({ type: 'label', label: 'mode', none: true }); continue; }
      if (aw) { if (aw.bad) return null; claims.push({ type: 'assoc', dir: aw.dir, strength: aw.strength }); continue; }
      var prs = clPairs(txt);
      if (prs && prs.start === 0 && !txt.slice(prs.end).trim()) { claims.push({ type: 'pairs', pairs: prs.pairs }); continue; }
      var nl = dlNumList(txt);
      if (nl && nl.length >= 2) { claims.push({ type: 'list', values: nl }); continue; }
      var c2 = dlChain(txt, null);
      if (!c2) return null;
      claims.push(c2.links.length > 1 ? { type: 'chain', links: c2.links, rels: c2.rels } : { type: 'bare', links: c2.links, rels: c2.rels });
    }
    return claims.length ? claims : null;
  }
  function dlSameMultiset(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    var x = a.slice().sort(function (p, q) { return p - q; }), y = b.slice().sort(function (p, q) { return p - q; });
    for (var i = 0; i < x.length; i++) if (!near(x[i], y[i], 1e-9)) return false;
    return true;
  }
  // w (a link) against the true value e of a statistic: { ok, finished } or { ok: false, rounding }
  function dlCompare(P, stat, link, approx, e) {
    var cfg = dlConfig(), RD = P.round, w = link.value;
    if (!isFinite(e)) return { ok: false };
    // with a rounding phrase, the rules of checkRounded (extension 8): the exact value is fine but not the answer yet
    // unless it already sits at the place; a value written to the place must be the exact value rounded half-up there
    // (4.5 to the nearest whole number is 5, not 4); a value with more places than asked must be the true value to its
    // places, and is fine on the way
    var atPlace = RD ? Math.abs(e / RD.place - Math.round(e / RD.place)) <= 1e-7 : true;
    if (near(w, e, 1e-9)) return RD && !atPlace ? { ok: true, finished: false, round: true } : { ok: true, finished: link.literal };
    if (!link.literal || link.text.indexOf('/') >= 0) return { ok: false };
    var d = link.decimals, own = Math.abs(w - e) <= 0.5 * Math.pow(10, -d) + 1e-9 * Math.max(1, Math.abs(e));
    if (RD) {
      var vd = rdVerdict([w], [e], RD.place), more = d > rdDecimals(RD.place);
      if (more) return own && rdExact([w], [e], Math.pow(10, -d)) ? { ok: true, finished: false, round: true } : { ok: false };
      if (vd === 'within' && rdExact([w], [e], RD.place)) return { ok: true, finished: true };
      return vd ? { ok: false, rounding: true } : { ok: false };
    }
    if (!own || d < 1) return { ok: false };
    if (DL_IRRATIONAL[stat]) return d >= cfg.unroundedDecimals ? { ok: true, finished: true } : { ok: true, finished: false, decimals: true };
    return approx ? { ok: true, finished: false, exact: true } : { ok: false };
  }
  // the true value(s) a label names: a number, or a list of accepted numbers (the standard deviations), or null
  function dlTruth(P, label) {
    var st = P.data.stats, A = P.data.answers, pairs = !!P.data.pairs;
    switch (label) {
      case 'mean': return pairs ? [st.meanX, st.meanY] : [st.mean];
      case 'sum': return pairs ? null : [st.sum];
      case 'n': return [P.data.n];
      case 'count': return P.data.count ? [A.count] : [P.data.n];
      case 'r': return pairs ? [st.r] : null;
      case 's': case 'sigma': return pairs ? null : [st[label]];
      case 'sd': return pairs ? null : P.data.asks.indexOf('s') >= 0 ? [st.s] : P.data.asks.indexOf('sigma') >= 0 ? [st.sigma] : [st.s, st.sigma];
      case 'svar': case 'pvar': return pairs ? null : [st[label]];
      case 'var': return pairs ? null : [st.svar, st.pvar];
      default: return pairs || st[label] == null ? null : [st[label]];
    }
  }
  // which asked statistic a label answers
  function dlAskOf(P, label) {
    var asks = P.data.asks;
    if (label === 'sd') return asks.indexOf('sd') >= 0 ? 'sd' : asks.indexOf('s') >= 0 ? 's' : asks.indexOf('sigma') >= 0 ? 'sigma' : null;
    if ((label === 's' || label === 'sigma') && asks.indexOf('sd') >= 0) return 'sd';
    if (label === 'count') return asks.indexOf('count') >= 0 ? 'count' : null;
    return asks.indexOf(label) >= 0 ? label : null;
  }
  // the sentence for a center that does not fit: order matters for a median read off the unsorted list and for a mode
  function dlWhyKey(stat, tags) {
    if (stat === 'mean') return 'dl-why-mean';
    if (stat === 'median' && (tags || []).indexOf('median-unsorted') < 0) return 'dl-why-median';
    return 'dl-why-' + (DL_GROUP[stat] || 'value');
  }
  var DL_GROUP = { mean: 'center', median: 'center', mode: 'center', range: 'spread', min: 'spread', max: 'spread', q1: 'spread', q3: 'spread', iqr: 'spread', s: 'sd', sigma: 'sd', sd: 'sd', svar: 'sd', pvar: 'sd', var: 'sd', r: 'r', count: 'count' };
  // the named slips for a value w given for a statistic
  function dlSlips(P, stat, w) {
    var st = P.data.stats, tags = [], is = function (v) { return isFinite(v) && near(w, v, 1e-9); };
    var close = function (v) { return isFinite(v) && dlCompare(P, stat, { value: w, literal: true, text: String(w), decimals: (String(w).split('.')[1] || '').length }, true, v).ok; };
    if (stat === 'median') { if (is(st.unsortedMiddle) && !is(st.median)) tags.push('median-unsorted'); else if (is(st.mean)) tags.push('mean-median-mixup'); }
    if (stat === 'mean' && is(st.median)) tags.push('mean-median-mixup');
    if ((stat === 'q1' && is(st.q1In)) || (stat === 'q3' && is(st.q3In)) || (stat === 'iqr' && is(st.iqrIn))) tags.push('quartile-include-median');
    if (stat === 'iqr' && is(st.range)) tags.push('iqr-vs-range');
    if ((stat === 's' && close(st.sigma)) || (stat === 'sigma' && close(st.s))) tags.push('population-sd');
    if (stat === 'mode' && is(st.most) && st.modes.indexOf(w) < 0) tags.push('freq-vs-value');
    if (stat === 'r' && close(-st.r)) tags.push('association-sign');
    if (stat === 'count' && P.data.count && P.data.values) {
      var c = P.data.count, vs = P.data.values, alt = [];
      var shift = function (o) { var x = {}; for (var k in c) if (Object.prototype.hasOwnProperty.call(c, k)) x[k] = c[k]; for (var j in o) if (Object.prototype.hasOwnProperty.call(o, j)) x[j] = o[j]; return x; };
      if (c.lo != null) alt.push(dlCountOf(vs, shift({ loIn: !c.loIn })), dlCountOf(vs, shift({ lo: c.lo - 1, loIn: true })));
      if (c.hi != null) alt.push(dlCountOf(vs, shift({ hiIn: !c.hiIn })), dlCountOf(vs, shift({ hi: c.hi + 1, hiIn: true })));
      if (alt.some(function (v) { return v === w; })) tags.push('histogram-bin-edge');
    }
    return tags;
  }
  // the values a bare number may stand for on the way (not an answer): the working values of the statistics
  function dlSupport(P) {
    var st = P.data.stats, out = [];
    ['sum', 'n', 'mean', 'median', 'q1', 'q3', 'min', 'max', 'range', 'iqr', 'ss', 'svar', 'pvar', 's', 'sigma', 'midSum', 'meanX', 'meanY', 'r'].forEach(function (k) { if (typeof st[k] === 'number' && isFinite(st[k])) out.push(st[k]); });
    if (st.lower && st.lower.length && st.lower.length % 2 === 0) out.push(st.lower[st.lower.length / 2 - 1] + st.lower[st.lower.length / 2]);
    return out;
  }
  function dlWorking(P, ask) {
    var st = P.data.stats, W = { mean: ['sum', 'n'], median: ['midSum'], range: ['min', 'max'], q1: ['median', 'min', 'max'], q3: ['median', 'min', 'max', 'q1'], iqr: ['q1', 'q3', 'median'],
      min: [], max: [], s: ['sum', 'n', 'mean', 'ss', 'svar', 'pvar'], sigma: ['sum', 'n', 'mean', 'ss', 'svar', 'pvar'], sd: ['sum', 'n', 'mean', 'ss', 'svar', 'pvar'], r: ['meanX', 'meanY'], mode: [], count: [] }[ask] || [];
    return W.map(function (k) { return st[k]; }).filter(function (v) { return typeof v === 'number' && isFinite(v); });
  }
  // judge one claim: { status: 'ok' | 'wrong', reason, tags, key, done: { ask: true }, assoc, decimals, exact }
  function dlJudge(P, c, last) {
    var D = P.data, st = D.stats, res = { status: 'ok', done: {} }, i;
    var wrong = function (reason, key, tags) { return { status: 'wrong', reason: reason, key: key, tags: tags || [] }; };
    var chainTrue = function (links, rels) {
      for (var k = 1; k < links.length; k++) {
        var a = links[k - 1].value, b = links[k];
        if (rels[k] === '=' ? !near(a, b.value, 1e-9) : !(b.literal && Math.abs(a - b.value) <= 0.5 * Math.pow(10, -b.decimals) + 1e-9 * Math.max(1, Math.abs(a)))) return false;
      }
      return true;
    };
    if (c.type === 'label' || c.type === 'chain' || c.type === 'bare') {
      if (c.links && !chainTrue(c.links, c.rels)) return wrong('false-arithmetic', null, []);
    }
    if (c.type === 'label') {
      var ask = dlAskOf(P, c.label);
      if (c.label === 'mode') {
        var got = c.none ? [] : c.set ? c.set : [c.links[c.links.length - 1].value];
        if (!c.none && !c.set && c.links.length > 1) got = [c.links[c.links.length - 1].value];
        if (dlSameMultiset(got, st.modes)) { if (ask) res.done[ask] = true; return res; }
        return wrong('data-value', 'dl-why-center', got.length === 1 ? dlSlips(P, 'mode', got[0]) : []);
      }
      var truth = dlTruth(P, c.label);
      if (!truth) return wrong('data-value', 'dl-why-value', []);
      var lk = c.links[c.links.length - 1], best = null, roundedOff = false, lastOk = false;
      // every link joined by "=" to the label holds the label's value: the first one is compared exactly when it is not
      // the last ("IQR = 9 − 4 = 5"); the last link is the claim, so it must hold too ("mean = 4.5 ≈ 4" rounds the
      // wrong way even though 4.5 is right)
      for (i = 0; i < truth.length; i++) {
        var bestI = null, lastI = false;
        for (var li = 0; li < c.links.length; li++) {
          // a link after a "≈" is the value rounded; one joined by "=" all the way is the value itself
          var cm = dlCompare(P, ask || c.label, c.links[li], c.rels.slice(0, li + 1).indexOf('≈') >= 0, truth[i]);
          if (cm.ok) { if (!bestI || (cm.finished && !bestI.finished)) bestI = cm; if (li === c.links.length - 1) lastI = true; }
          else if (cm.rounding && li === c.links.length - 1) roundedOff = true;
        }
        if (lastI && (!best || (bestI.finished && !best.finished))) { best = bestI; lastOk = true; }
      }
      if (best && lastOk) {
        if (ask && best.finished) res.done[ask] = true;
        if (best.decimals) res.decimals = true;
        if (best.exact) res.exact = true;
        if (best.round && !best.finished) res.round = true;
        return res;
      }
      var tags = dlSlips(P, c.label === 'sd' ? (ask || 's') : c.label, lk.value);
      // a named slip (the other standard deviation, say) wins over "rounded to another place"
      if (roundedOff && !tags.length) return wrong('rounding', null, ['rounding-place']);
      return wrong('data-value', dlWhyKey(c.label, tags), tags);
    }
    if (c.type === 'list' || c.type === 'half') {
      if (!D.values) return wrong('data-list', 'dl-why-list', []);
      var v = c.values;
      if (c.type === 'half') {
        var want = c.half === 'lower' ? st.lower : st.upper, inc = c.half === 'lower' ? st.lowerIn : st.upperIn;
        if (dlSameMultiset(v, want)) return res;
        return wrong('data-list', 'dl-why-spread', inc && dlSameMultiset(v, inc) ? ['quartile-include-median'] : []);
      }
      if (dlSameMultiset(v, D.values)) { res.note = 'the data'; return res; }
      if (dlSameMultiset(v, st.lower) || dlSameMultiset(v, st.upper)) { res.note = 'half of the data'; return res; }
      var five = ['min', 'q1', 'median', 'q3', 'max'];
      if (v.length === 5 && five.every(function (x) { return D.asks.indexOf(x) >= 0; })) {
        var bad = [], tg = [];
        five.forEach(function (x, j) { if (!near(v[j], st[x], 1e-9)) { bad.push(x); tg = tg.concat(dlSlips(P, x, v[j])); } });
        if (!bad.length) { five.forEach(function (x) { res.done[x] = true; }); return res; }
        return wrong('data-value', 'dl-why-spread', tg);
      }
      if (D.asks.indexOf('mode') >= 0 && dlSameMultiset(v, st.modes)) { res.done.mode = true; return res; }
      if ((st.lowerIn && dlSameMultiset(v, st.lowerIn)) || (st.upperIn && dlSameMultiset(v, st.upperIn))) return wrong('data-list', 'dl-why-spread', ['quartile-include-median']);
      return wrong('data-list', 'dl-why-list', []);
    }
    if (c.type === 'devs') {
      // "squared deviations: 9, 1, 16, 0": each value's distance from the mean (squared), in any order; a decimal written
      // to some places is fine when it is the true value to those places
      if (!D.values) return wrong('data-list', 'dl-why-value', []);
      var want2 = D.values.map(function (x) { var d0 = x - st.mean; return c.squared ? d0 * d0 : d0; }).sort(function (p, q) { return p - q; });
      var got2 = c.values.slice().sort(function (p, q) { return p - q; });
      var fits = got2.length === want2.length && got2.every(function (x, j) {
        if (near(x, want2[j], 1e-9)) return true;
        var dd = (String(x).split('.')[1] || '').length;
        return dd >= 1 && Math.abs(x - want2[j]) <= 0.5 * Math.pow(10, -dd) + 1e-9;
      });
      return fits ? res : wrong('data-list', 'dl-why-sd', []);
    }
    if (c.type === 'pairs') {
      if (!D.pairs) return wrong('data-list', 'dl-why-list', []);
      var key = function (ps) { return ps.map(function (p) { return fmtNum(p[0]) + ',' + fmtNum(p[1]); }).sort().join(';'); };
      return key(c.pairs) === key(D.pairs) ? res : wrong('data-list', 'dl-why-list', []);
    }
    if (c.type === 'assoc') {
      if (!D.pairs) return wrong('data-assoc', 'dl-why-value', []);
      var T = dlAssoc(st.r, dlConfig()), atags = [];
      if (c.dir && c.dir !== T.dir) {
        if ((c.dir === 'positive' && T.dir === 'negative') || (c.dir === 'negative' && T.dir === 'positive')) atags.push('association-sign');
        return wrong('data-assoc', 'dl-why-assoc', atags);
      }
      if (c.strength && (T.dir === 'none' || c.strength !== T.strength)) {
        if (st.r < 0 && T.strength === 'strong' && c.strength !== 'strong') atags.push('r-sign-strength');
        else atags.push('association-strength');
        return wrong('data-assoc', 'dl-why-assoc', atags);
      }
      res.assoc = { dir: c.dir, strength: c.strength };
      if (D.asks.indexOf('association') >= 0 && c.dir) res.done.association = true;
      return res;
    }
    // a calculation or a number on its own
    var w = c.links[c.links.length - 1], single = D.asks.length === 1 && D.asks[0] !== 'association' ? D.asks[0] : null;
    if (single && (c.type === 'bare' || last)) {
      var tv = single === 'mode' ? null : dlTruth(P, single === 'sd' ? 'sd' : single), hit = null;
      if (single === 'mode' && st.modes.length === 1 && near(w.value, st.modes[0], 1e-9)) hit = { ok: true, finished: w.literal };
      for (i = 0; tv && i < tv.length && !hit; i++) { var cc = dlCompare(P, single, w, c.rels.indexOf('≈') >= 0, tv[i]); if (cc.ok) hit = cc; else if (cc.rounding && last && !dlSlips(P, single === 'sd' ? 's' : single, w.value).length) return wrong('rounding', null, ['rounding-place']); }
      if (hit) { if (hit.finished) res.done[single] = true; if (hit.decimals) res.decimals = true; if (hit.exact) res.exact = true; if (hit.round && !hit.finished) res.round = true; return res; }
    }
    // a true calculation on the way; on the last line of a one-value question, it ends at the answer or at a value
    // on the way to it ("2 + 4 + 9 + 5 = 20"), never at another statistic ("(4 + 9)/2 = 6.5" for an unsorted median)
    if (c.type === 'chain' && !(last && single)) return res;
    var sup = last && single ? dlWorking(P, single) : dlSupport(P);
    // the number of values is on the way to a mean as a bare number, not as the end of a calculation ("20 / 5 = 4")
    if (c.type === 'chain') sup = sup.filter(function (v) { return !near(v, D.n, 1e-9) || near(v, st.sum, 1e-9); });
    for (i = 0; i < sup.length; i++) if (near(w.value, sup[i], 1e-9)) return res;
    var stags = single ? dlSlips(P, single, w.value) : [];
    return wrong('data-value', single ? dlWhyKey(single, stags) : 'dl-why-value', stags);
  }
  function checkData(P, lineTexts) {
    var D = P.data, lines = [], firstWrong = -1, firstUnreadable = -1, lastOkIndex = -1, stopped = false, nonEmpty = 0, lastIdx = -1, i;
    var done = {}, decimals = false, exact = false, round = false, assocDir = false, assocStrength = false;
    // every asked value found (the association with its strength when the problem asks for it)
    var allDone = function (d) { return D.asks.every(function (a) { return a === 'association' ? d.association && (!D.strengthAsked || assocStrength || (D.answers.association && D.answers.association.dir === 'none')) : d[a]; }); };
    for (i = 0; i < lineTexts.length; i++) if (String(lineTexts[i] || '').trim()) lastIdx = i;
    for (i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (!String(lineTexts[i] || '').trim()) { r.status = 'empty'; continue; }
      nonEmpty++;
      if (stopped) continue;
      r.normalized = dlFlat(lineTexts[i]).replace(/\s+/g, ' ').trim();
      var claims = dlClaims(lineTexts[i]);
      if (!claims) { r.status = 'unreadable'; r.reason = 'data-line'; withMsg(r, 'err-data-line'); firstUnreadable = i; stopped = true; continue; }
      var bad = null, got = {};
      for (var k = 0; k < claims.length && !bad; k++) {
        var j = dlJudge(P, claims[k], i === lastIdx && k === claims.length - 1);
        if (j.status === 'wrong') { bad = j; break; }
        for (var a in j.done) if (Object.prototype.hasOwnProperty.call(j.done, a)) got[a] = true;
        if (j.decimals) decimals = true;
        if (j.exact) exact = true;
        if (j.round) round = true;
        if (j.assoc) { if (j.assoc.dir) assocDir = true; if (j.assoc.strength) assocStrength = true; }
        if (j.note) r.note = j.note;
      }
      r.prevIndex = lastOkIndex;
      if (bad) {
        r.status = 'wrong'; r.reason = bad.reason;
        r.diag = { tags: bad.tags.concat(bad.reason === 'data-value' || bad.reason === 'data-list' ? ['data-value'] : []), facts: { correctSolution: P.answerText } };
        if (bad.key) withMsg(r, bad.key, { n: i + 1 });
        firstWrong = i; stopped = true; continue;
      }
      // trial step 2: every asked value is already found, and this line is bare numbers only (no label, no list) that
      // answer none of them (the count, the sum, the largest value ...): the work would end on a number that is not the
      // answer ("30/5", "6", "5" on a mean), so the line is flagged; a value on the way, before the answer, is still fine
      if (allDone(done) && !Object.keys(got).length && !r.note && claims.every(function (c) { return c.type === 'bare'; })) {
        r.status = 'wrong'; r.reason = 'data-after-answer'; r.prevIndex = lastOkIndex;
        r.diag = { tags: ['data-after-answer'], facts: { correctSolution: P.answerText } };
        withMsg(r, 'err-data-after', { n: i + 1 });
        firstWrong = i; stopped = true; continue;
      }
      for (var g in got) if (Object.prototype.hasOwnProperty.call(got, g)) done[g] = true;
      r.status = 'ok'; lastOkIndex = i;
    }
    var state, msg = null;
    var all = allDone(done);
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = nonEmpty ? 'no-steps' : 'empty';
    else if (all) state = 'complete';
    else {
      state = 'incomplete';
      var cfg = dlConfig();
      msg = round ? withMsg({}, 'fin-round') : decimals ? withMsg({}, 'fin-data-decimals', { d: cfg.unroundedDecimals }) : exact ? withMsg({}, 'fin-data-exact') :
        done.association && D.strengthAsked ? withMsg({}, 'fin-data-strength') : withMsg({}, 'fin-data-more');
    }
    return { ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable, lastOkIndex: lastOkIndex, state: state,
      message: msg ? msg.message : null, messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1 };
  }
  // the same data (sorted values, or the same pairs): an example on it would show the student's own work
  function dlSameItem(A, B) {
    if (!A || !B || A.kind !== 'data' || B.kind !== 'data') return false;
    if (A.data.pairs || B.data.pairs) {
      if (!A.data.pairs || !B.data.pairs) return false;
      var key = function (ps) { return ps.map(function (p) { return fmtNum(p[0]) + ',' + fmtNum(p[1]); }).sort().join(';'); };
      return key(A.data.pairs) === key(B.data.pairs);
    }
    return dlSameMultiset(A.data.values, B.data.values);
  }
  // the leak guard for a data problem: an asked value written in a hint (anywhere when the problem doesn't write that
  // number; after "=", "is", "es" and the like when it does, since a median is often a data value), any rounding of a
  // standard deviation or r to one, two or three places (".98" too), "no mode", and the direction (or the strength, when
  // the problem asks it) of the association said without its opposite
  // The direction said in other words, in one sentence (flattened by dlFlat): { pos, neg }. "positive" / "negative" and
  // the ways y moves ("y gets bigger as x gets bigger", "the points go up from left to right", "upward", "suben",
  // "aumentan", "disminuyen") count for their side; a "not" just before one counts for the other side ("not
  // negative", "no es negativa", "y does not go down"). A choice ("positive or negative", "up or down", "sube o baja")
  // and the way x moves ("as x gets bigger", "cuando x aumenta") say nothing; x getting smaller turns the moves around.
  var DL_UP_W = 'up|upwards?|uphill|increas(?:e|es|ed|ing)|ris(?:e|es|ing)|grow(?:s|ing)?|bigger|larger|higher|greater|climb(?:s|ing)?|suben?|subir|subiendo|aumentan?|aumentar|aumentando|crecen?|creciente|ascendente|hacia arriba';
  var DL_DOWN_W = 'down|downwards?|downhill|decreas(?:e|es|ed|ing)|fall(?:s|ing)?|drop(?:s|ping)?|smaller|lower|declin(?:e|es|ing)|bajan?|bajar|bajando|disminuyen?|disminuir|disminuyendo|decrecen?|decreciente|descendente|hacia abajo';
  var DL_DIR_W = 'positiv[ea]s?|positivo|negativ[ea]s?|negativo|' + DL_UP_W + '|' + DL_DOWN_W;
  var DL_CHOICE = new RegExp('\\b(?:' + DL_DIR_W + ')\\s*,?\\s*(?:or|o|u)\\s+(?:a |an |una? |go |goes |va |van )?(?:' + DL_DIR_W + ')\\b', 'g');
  var DL_X_SUBJ = '(?:x(?:[- ]values?)?|(?:the )?values? of x|(?:los )?valores? de x|(?:el )?valor de x)\\s+';
  var DL_X_UP = new RegExp('\\b' + DL_X_SUBJ + '(?:gets? (?:bigger|larger|greater|higher)|goes up|go up|going up|grows?|growing|increases?|increasing|rises?|rising|becomes? (?:bigger|larger|greater)|is (?:bigger|larger|greater)|aumentan?|crecen?|suben?|es mayor|son mayores|se hacen? mayor(?:es)?)\\b', 'g');
  var DL_X_DOWN = new RegExp('\\b' + DL_X_SUBJ + '(?:gets? (?:smaller|lower)|goes down|go down|going down|decreases?|decreasing|falls?|falling|drops?|becomes? (?:smaller|lower)|is (?:smaller|lower)|disminuyen?|decrecen?|bajan?|es menor|son menores|se hacen? menor(?:es)?)\\b', 'g');
  var DL_NEG_BEFORE = /\b(?:not|no|never|doesnt|dont|isnt|arent|wont|nunca|tampoco|ni)\b(?:\s+[^\s]+){0,2}\s*$/;
  function dlDirSignals(sentence) {
    var x = String(sentence).replace(DL_CHOICE, ' '), flip = false, out = { pos: false, neg: false };
    x = x.replace(DL_X_UP, ' ');
    if (DL_X_DOWN.test(x)) { flip = true; x = x.replace(DL_X_DOWN, ' '); }
    DL_X_DOWN.lastIndex = 0;
    var mark = function (re, side, canFlip) {
      var m, g = new RegExp('\\b(?:' + re + ')\\b', 'g');
      while ((m = g.exec(x))) {
        var sd = side;
        if (DL_NEG_BEFORE.test(x.slice(0, m.index))) sd = sd === 'pos' ? 'neg' : 'pos';
        if (canFlip && flip) sd = sd === 'pos' ? 'neg' : 'pos';
        out[sd] = true;
      }
    };
    mark('positiv[ea]s?|positivo', 'pos', false);
    mark('negativ[ea]s?|negativo', 'neg', false);
    mark(DL_UP_W, 'pos', true);
    mark(DL_DOWN_W, 'neg', true);
    return out;
  }
  function dataLeak(t, P) {
    var D = P.data, own = (normalize(P.raw) || '').match(/\d*\.?\d+/g) || [], tail = '(?![0-9]|[./][0-9])';
    var vals = [];
    D.asks.forEach(function (a) {
      if (a === 'association') return;
      if (a === 'mode') { D.answers.mode.forEach(function (v) { vals.push({ v: v, irr: false }); }); return; }
      if (a === 'sd') { vals.push({ v: D.stats.s, irr: true }, { v: D.stats.sigma, irr: true }); return; }
      if (typeof D.answers[a] === 'number' && isFinite(D.answers[a])) vals.push({ v: D.answers[a], irr: !!DL_IRRATIONAL[a] && !near(D.answers[a], Number(fmtNum(D.answers[a])), 1e-12) });
    });
    for (var i = 0; i < vals.length; i++) {
      var v = vals[i].v, forms = vals[i].irr ? [] : numberForms(v);
      if (vals[i].irr) [0.1, 0.01, 0.001, 0.0001].forEach(function (pl) { var f = rdForm(Math.abs(v), pl); if (forms.indexOf(f) < 0) forms.push(f); });
      forms = forms.map(function (f) { return f.replace(/^-/, ''); });
      forms.slice().forEach(function (f) { if (/^0\.\d/.test(f) && forms.indexOf(f.slice(1)) < 0) forms.push(f.slice(1)); });
      for (var k = 0; k < forms.length; k++) {
        var e = escRe(forms[k]);
        if (own.indexOf(forms[k]) < 0) { if (new RegExp('(?:^|[^0-9./a-z])' + e + tail).test(t)) return { value: v, form: forms[k] }; }
        else if (new RegExp('(?:=|≈|\\b(?:is|are|equals?|be|es|son|sea|igual a)\\s+)(?:about\\s+|aproximadamente\\s+)?-?' + e + tail).test(t)) return { value: v, form: forms[k] };
      }
      // review fix 6-6: other spellings ("five" after a verb, "5.0", "5,5"), a label and a colon ("median: 5"), and
      // "5 is in the middle"
      var said = numberSaid(t, forms, own);
      if (said) return { value: v, form: said };
      var texts = answerSpellings(t, true, false);
      for (k = 0; k < forms.length; k++) {
        e = escRe(forms[k]);
        if (statedIn(texts, [
          new RegExp('\\b(?:answer|respuesta|result|resultado|median|mediana|mean|media|average|promedio|mode|moda|range|rango|' +
            'iqr|q1|q3|minimum|maximum|m[ií]nimo|m[aá]ximo)\\s*[:=]\\s*(?:about\\s+|aproximadamente\\s+)?-?' + e + tail, 'g'),
          new RegExp('(?:^|[^0-9./a-z])' + e + '\\s+(?:is|es|est[aá]|sits|lies|queda)\\s+(?:right\\s+|justo\\s+)?' +
            '(?:in\\s+the\\s+(?:middle|center|centre)|en\\s+(?:el\\s+)?(?:medio|centro)|the\\s+middle|el\\s+del\\s+medio)', 'g')
        ])) return { value: v, form: forms[k] };
      }
    }
    if (D.asks.indexOf('mode') >= 0 && !D.answers.mode.length && /\bno mode\b|\bno (?:hay|tiene) moda\b|\bsin moda\b|\bninguna moda\b/.test(dlFlat(t))) return { form: 'no mode' };
    if (D.answers.association) {
      var A = D.answers.association, sents = dlFlat(t).split(/[.!?;]+(?!\d)/);
      for (var s = 0; s < sents.length; s++) {
        var x = sents[s], sg = A.dir === 'none' ? null : dlDirSignals(x);
        if (A.dir === 'none' ? DL_NONE.test(x) : A.dir === 'positive' ? sg.pos && !sg.neg : sg.neg && !sg.pos) return { form: A.dir };
        if (D.strengthAsked && A.strength) {
          var others = Object.keys(DL_STRENGTH).filter(function (q) { return q !== A.strength; });
          if (DL_STRENGTH[A.strength].test(x) && !others.some(function (q) { return DL_STRENGTH[q].test(x); })) return { form: A.strength };
        }
      }
    }
    return null;
  }

  // ------------------------------------------------- vertex form (Algebra 1 plan, Part 3, extension 10)
  // Two problem kinds, read before the generic ones (readVertex in analyzeProblem after the rounding, literal, words
  // and classify readers; checkVertex in check() before the generic checker):
  //  'vertex-form': "Write y = x² − 6x + 5 in vertex form" (also "Rewrite in vertex form: f(x) = …", "Complete the
  //    square to write … in vertex form", "Escribe … en forma de vértice"). The head ("y =", "f(x) =") is taken off
  //    the problem and off every line the same way; a line is then an expression checked for equivalence with the
  //    problem (any intermediate form, y = (x² − 6x + 9) − 9 + 5 included), a chain of equal expressions, a
  //    two-sided equation in x and y (y + 4 = (x − 3)², the "both sides" way), or a number-only side line. Finished
  //    exactly at a(x − h)² + k, by shape: one squared group (x ± number)² with a number in front or not, plus at most
  //    one plain number; the expanded form is "keep going".
  //  'vertex-point': "Find the vertex of y = (x − 3)² + 5" / "What is the vertex of f(x) = −2(x + 1)² − 4, and is it a
  //    maximum or a minimum?" / "Is the vertex of … a maximum or a minimum?" / "Halla el vértice de …". A typed point
  //    "(3, 5)", "vertex (3, 5)", "x = 3, y = 5" or "h = 3, k = 5" is the answer, checked exactly; "maximum" /
  //    "minimum" ("máximo" / "mínimo") is the other part when asked; both parts on one line ("(−1, −4), maximum")
  //    or on two. Working lines x = … / y = … with a number expression, lines equivalent to the function and true
  //    number lines are accepted on the way. The body may be in any form (standard form too: the vertex is computed).
  // Tags: 'vertex-sign' (a point with h's sign flipped, read off a body written in vertex form), 'sign' (k's sign, or
  // h's when the body is not in vertex form), 'complete-square-half' (b or b² used where half of b belongs),
  // 'complete-square-unbalanced' (the square completed but nothing taken away), 'complete-square-take-away' (half of b
  // used rightly but the number taken away is h instead of h², or h² instead of a·h² when a ≠ 1), plus the expression slips the
  // shape diagnosis already names. answerText holds the vertex form (with its head) or the point and the word.

  var VF_HEAD = /^\s*(?:([a-z])\s*\(\s*([a-z])\s*\)|([a-z]))\s*=\s*(?!=)/i;
  var VF_WRAP = /^\s*(?:the\s+)?(?:quadratic\s+)?(?:function|equation|expression|parabola|funci[oó]n|ecuaci[oó]n|expresi[oó]n|par[aá]bola)\s+/i;
  var VF_FORM = [
    /^\s*(?:re)?write\s+(.+?)\s+in\s+vertex\s+form\s*[.?!]?\s*$/i,
    /^\s*(?:re)?write\s+in\s+vertex\s+form\s*(?:[:,]|\.(?!\d))?\s*(.+?)\s*[.?!]?\s*$/i,
    /^\s*(?:complete\s+the\s+square\s+to\s+(?:re)?write|put|express|convert|change)\s+(.+?)\s+(?:in|into|to)\s+vertex\s+form\s*[.?!]?\s*$/i,
    /^\s*(?:re)?escribe\s+(.+?)\s+en\s+(?:la\s+)?forma\s+(?:de\s+)?v[eé]rtice\s*[.?!]?\s*$/i,
    /^\s*(?:re)?escribe\s+en\s+(?:la\s+)?forma\s+(?:de\s+)?v[eé]rtice\s*(?:[:,]|\.(?!\d))?\s*(.+?)\s*[.?!]?\s*$/i,
    /^\s*completa\s+el\s+cuadrado\s+para\s+(?:re)?escribir\s+(.+?)\s+en\s+(?:la\s+)?forma\s+(?:de\s+)?v[eé]rtice\s*[.?!]?\s*$/i
  ];
  var VP_TAIL_EN = '(?:\\s*[,.;?]?\\s*(?:and\\s+)?(?:is\\s+it|(?:say|tell|state|decide|determine)\\s+(?:whether|if)\\s+it\\s+is|whether\\s+it\\s+is)\\s+a\\s+maximum\\s+or\\s+(?:a\\s+)?minimum)?';
  var VP_TAIL_ES = '(?:\\s*[,.;?]?\\s*(?:y\\s+)?(?:(?:di|indica|decide|determina)\\s+si\\s+es|¿?\\s*es)\\s+(?:un\\s+)?m[aá]ximo\\s+o\\s+(?:un\\s+)?m[ií]nimo)?';
  var VP_FORM = [
    new RegExp('^\\s*(?:find|give|state|identify|name|write|what\\s+is|what’s|what\'s)\\s+the\\s+vertex\\s+of\\s+(.+?)' + VP_TAIL_EN + '\\s*[.?!]?\\s*$', 'i'),
    /^\s*(?:find|give|state|identify|what\s+is)\s+the\s+vertex(?:\s+and\s+(?:say\s+|tell\s+)?(?:whether|if)\s+it\s+is\s+a\s+maximum\s+or\s+(?:a\s+)?minimum)?\s*(?:of|for|:)\s*(.+?)\s*[.?!]?\s*$/i,
    /^\s*is\s+the\s+vertex\s+of\s+(.+?)\s+a\s+maximum\s+or\s+(?:a\s+)?minimum\s*[.?!]?\s*$/i,
    new RegExp('^\\s*¿?\\s*(?:halla|encuentra|da|escribe|identifica|cu[aá]l\\s+es)\\s+el\\s+v[eé]rtice\\s+de\\s+(.+?)' + VP_TAIL_ES + '\\s*[.?!]?\\s*$', 'i'),
    /^\s*¿?\s*el\s+v[eé]rtice\s+de\s+(.+?)\s+¿?es\s+(?:un\s+)?m[aá]ximo\s+o\s+(?:un\s+)?m[ií]nimo\s*[.?!]?\s*$/i
  ];
  var VP_WORD = '(maximum|minimum|max|min|m[aá]ximo|m[ií]nimo)';
  var VP_NUM = '([-+]?\\d+(?:\\.\\d+)?(?:\\/\\d+)?)';

  // The body of a vertex problem: an optional head ("y =", "f(x) =") and a quadratic in one letter, or null.
  function vfBody(text) {
    var s = String(text || '').trim().replace(VF_WRAP, ''), head = null, m = VF_HEAD.exec(s);
    if (m) {
      head = { text: m[0].replace(/\s*=\s*$/, '').replace(/\s+/g, '').toLowerCase(), letter: (m[1] || m[3]).toLowerCase(), arg: m[2] ? m[2].toLowerCase() : null, fn: !!m[1] };
      s = s.slice(m[0].length);
    }
    var L = parseLine(s);
    if (L.error || L.kind !== 'expr' || L.vars.length !== 1) return null;
    var v = L.vars[0];
    if (head && head.fn && head.arg !== v) return null;
    if (head && !head.fn && head.letter === v) return null;
    var poly = exprPoly(L);
    if (!poly || poly.length !== 3 || near(poly[2], 0, 1e-12)) return null;
    return { head: head, expr: L, poly: poly, v: v, rest: s.trim() };
  }
  // a(x − h)² + k as text, in the engine's answer style (x^2 - 6x + 5)
  function vfText(a, h, k, v) {
    var inside = near(h, 0, 1e-12) ? v : v + (h < 0 ? ' + ' + fmtNum(-h) : ' - ' + fmtNum(h));
    var sq = near(h, 0, 1e-12) ? v + '^2' : '(' + inside + ')^2';
    var lead = near(a, 1, 1e-12) ? '' : near(a, -1, 1e-12) ? '-' : fmtNum(a);
    var tail = near(k, 0, 1e-12) ? '' : k < 0 ? ' - ' + fmtNum(-k) : ' + ' + fmtNum(k);
    return lead + sq + tail;
  }
  function vfPointText(h, k) { return '(' + fmtNum(h) + ', ' + fmtNum(k) + ')'; }
  // the stand-in letter for the function's value in a student's two-sided line (y, or w when the problem's letter is y)
  function vfY(P) { return P.head && !P.head.fn ? P.head.letter : (P.variable === 'y' ? 'w' : 'y'); }

  // The shape a(x − h)² + k: { a, h, k } when node is one squared group (x ± c)², x² or (x)², with a number in front or
  // a minus or nothing, plus at most one plain number; null otherwise ((x − 3)² − 9 + 5 has two numbers: not yet).
  function vfParse(node, v) {
    var terms = [], parts = [];
    (function walk(n, sign) {
      while (n.isParenthesisNode && !(n.content.isOperatorNode && n.content.fn === 'pow')) n = n.content;
      if (n.isOperatorNode && n.fn === 'add' && n.args.length === 2) { walk(n.args[0], sign); walk(n.args[1], sign); return; }
      if (n.isOperatorNode && n.fn === 'subtract' && n.args.length === 2) { walk(n.args[0], sign); walk(n.args[1], -sign); return; }
      if (n.isOperatorNode && n.fn === 'unaryMinus') { walk(n.args[0], -sign); return; }
      if (n.isOperatorNode && n.fn === 'unaryPlus') { walk(n.args[0], sign); return; }
      parts.push({ node: n, sign: sign });
    }(node, 1));
    var sq = null, k = 0, kCount = 0;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], n = p.node, a = p.sign, inner = null;
      if (n.isOperatorNode && n.fn === 'multiply' && n.args.length === 2) {
        var c = constValue(n.args[0]), rest = n.args[1];
        if (c === null) { c = constValue(n.args[1]); rest = n.args[0]; }
        if (c === null || !isSimpleNumber(strip(n.args[0].toString() === rest.toString() ? n.args[1] : n.args[0]))) { inner = null; }
        else { a = a * c; inner = rest; }
        if (inner === null) { if (hasLetter(n)) return null; k += p.sign * (constValue(n) === null ? NaN : constValue(n)); kCount++; continue; }
      } else inner = n;
      if (!hasLetter(inner)) {
        var cv = constValue(inner);
        if (cv === null || !isSimpleNumber(strip(inner))) return null;
        k += p.sign * cv; kCount++; continue;
      }
      inner = strip(inner);
      if (!(inner.isOperatorNode && inner.fn === 'pow' && intOf(inner.args[1]) === 2)) return null;
      var base = strip(inner.args[0]), h = null;
      if (base.isSymbolNode && base.name === v) h = 0;
      else if (base.isOperatorNode && (base.fn === 'add' || base.fn === 'subtract') && base.args.length === 2) {
        var L0 = strip(base.args[0]), R0 = strip(base.args[1]);
        if (!(L0.isSymbolNode && L0.name === v)) return null;
        var cr = constValue(R0);
        if (cr === null || !isSimpleNumber(R0)) return null;
        h = base.fn === 'add' ? -cr : cr;
      } else return null;
      if (sq) return null;
      sq = { a: a, h: h };
    }
    if (!sq || kCount > 1 || !isFinite(k) || near(sq.a, 0, 1e-12)) return null;
    return { a: sq.a, h: sq.h, k: k };
  }

  function readVertex(raw) {
    var text0 = String(raw == null ? '' : raw).trim(), i, m, B;
    if (!text0) return null;
    for (i = 0; i < VF_FORM.length; i++) {
      m = VF_FORM[i].exec(text0);
      if (!m) continue;
      B = vfBody(m[1]);
      if (!B) return null;
      var c = B.poly[0], b = B.poly[1], a = B.poly[2], h = cleanNum(-b / (2 * a)), k = cleanNum(c - b * b / (4 * a));
      var vf = vfText(a, h, k, B.v);
      return { ok: true, raw: text0, body: m[1].trim(), kind: 'vertex-form', verb: 'vertex-form', topic: 'quadratic', variable: B.v, head: B.head, expr: B.expr, poly: B.poly,
        a: a, h: h, k: k, vertexText: vfPointText(h, k), formText: vf, answerText: (B.head ? B.head.text + ' = ' : '') + vf, normalized: normalize(B.rest) };
    }
    for (i = 0; i < VP_FORM.length; i++) {
      m = VP_FORM[i].exec(text0);
      if (!m) continue;
      B = vfBody(m[1]);
      if (!B) return null;
      var c2 = B.poly[0], b2 = B.poly[1], a2 = B.poly[2], h2 = cleanNum(-b2 / (2 * a2)), k2 = cleanNum(c2 - b2 * b2 / (4 * a2));
      var asks = { point: !/^\s*(?:is\s+the\s+vertex|¿?\s*el\s+v[eé]rtice\s+de)/i.test(text0), extreme: /maximum|m[aá]ximo/i.test(text0) };
      var written = null;
      try { written = vfParse(B.expr.node, B.v); } catch (e) { written = null; }
      var word = a2 > 0 ? 'minimum' : 'maximum', pt = vfPointText(h2, k2);
      return { ok: true, raw: text0, body: m[1].trim(), kind: 'vertex-point', verb: 'vertex', topic: 'quadratic', variable: B.v, head: B.head, expr: B.expr, poly: B.poly,
        a: a2, h: h2, k: k2, asks: asks, written: written, vertexText: pt, extremeWord: word,
        answerText: asks.point ? (asks.extreme ? pt + ', ' + word : pt) : word, normalized: normalize(B.rest) };
    }
    return null;
  }

  // a line's text with the problem's head taken off ("y = …", "f(x) = …"); a two-letter line keeps the function's
  // letter (f(x) + 4 = … becomes y + 4 = …)
  function vfStrip(raw, P) {
    var s = String(raw == null ? '' : raw), y = vfY(P), fnRe = P.head && P.head.fn ? new RegExp(P.head.letter + '\\s*\\(\\s*' + P.variable + '\\s*\\)', 'ig') : null;
    if (fnRe) s = s.replace(fnRe, y);
    var m = new RegExp('^\\s*' + y + '\\s*=\\s*(?!=)', 'i').exec(s);
    if (m && !/^\s*[-+]?\s*[\d(]*\s*$/.test(s.slice(m[0].length))) return { text: s.slice(m[0].length), head: true };
    return { text: s, head: false };
  }
  // the stand-in Simplify problem the shape diagnosis reads an expression slip against
  function vfExprProblem(P) {
    return { ok: true, raw: 'Simplify ' + P.normalized, body: P.normalized, kind: 'expr', verb: 'simplify', topic: 'expression', variable: P.variable, expr: P.expr, poly: P.poly, normalized: P.normalized, answerText: polyToString(P.poly, P.variable) };
  }
  // L − R is a nonzero multiple of y − E(x): the same relation as the problem, written with the function's letter on
  // either side (y + 4 = (x − 3)², y − 5 = x² − 6x)
  function vfSameRelation(sides, P, y) {
    var v = P.variable, pts = [[0.5, 1.25], [1.5, -2.5], [-1.25, 3.5], [2.75, 0.5], [-3.5, -1.5], [4.25, 2.25], [0.75, -0.25]], ratio = null;
    for (var i = 0; i < pts.length; i++) {
      var F = evalAt2(sides[0], [v, y], pts[i]) - evalAt2(sides[1], [v, y], pts[i]), G = pts[i][1] - evalAt(P.expr, pts[i][0]);
      if (!isFinite(F) || !isFinite(G)) return false;
      if (near(G, 0, 1e-9)) { if (!near(F, 0, 1e-7)) return false; continue; }
      var q = F / G;
      if (ratio === null) ratio = q; else if (!near(q, ratio, 1e-7)) return false;
    }
    return ratio !== null && !near(ratio, 0, 1e-9);
  }
  // the completing-the-square slips a wrong line in the shape a'(x − h')² + k' shows
  function vfSlipTags(P, W) {
    var f = null;
    try { f = W && W.kind === 'expr' ? vfParse(W.node, P.variable) : null; } catch (e) { f = null; }
    if (!f) {
      // not in vertex form yet: the line is the function plus a number, the square's number added and never taken
      // away ((x² − 6x + 9) + 5), or b² added where (b/2)² belongs ((x² − 6x + 36) + 5)
      var pw = null;
      try { pw = W && W.kind === 'expr' ? exprPoly(W) : null; } catch (e2) { pw = null; }
      if (!pw || pw.length > 3 || near(P.h, 0, 1e-9) || !near(pw[1] || 0, P.poly[1], 1e-9) || !near(pw[2] || 0, P.poly[2], 1e-9)) return [];
      var d = pw[0] - P.poly[0];
      if (near(d, P.a * P.h * P.h, 1e-9)) return ['complete-square-unbalanced'];
      if (near(d, 4 * P.a * P.h * P.h, 1e-9)) return ['complete-square-half'];
      // the square's number taken away without the number in front (2(x² + 6x + 9) − 9 + 5), or h taken away where h²
      // belongs ((x² − 6x + 9) − 3 + 5)
      if ((!near(P.a, 1, 1e-9) && near(d, P.a * P.h * P.h - P.h * P.h, 1e-9)) || near(d, P.a * P.h * P.h - P.a * P.h, 1e-9) ||
          near(d, P.a * P.h * P.h + P.a * P.h, 1e-9)) return ['complete-square-take-away'];
      return [];
    }
    var c = P.poly[0], a = P.a, h = P.h, tags = [];
    if (near(f.a, a, 1e-9) && !near(h, 0, 1e-9)) {
      if (near(f.h, 2 * h, 1e-9)) tags.push('complete-square-half');
      else if (near(f.h, h, 1e-9) && near(f.k, c - a * 4 * h * h, 1e-9)) tags.push('complete-square-half');
      // half of b used rightly, but the number taken away is h (not h²), or h² without the number in front (a ≠ 1,
      // the sign slip of a negative a among them: −(x − 2)² − 3 for −x² + 4x + 1)
      else if (near(f.h, h, 1e-9) && (near(f.k, c - a * h, 1e-9) || near(f.k, c + a * h, 1e-9) || (!near(a, 1, 1e-9) && near(f.k, c - h * h, 1e-9)))) tags.push('complete-square-take-away');
      else if (near(f.h, h, 1e-9) && near(f.k, c, 1e-9) && !near(P.k, c, 1e-9)) tags.push('complete-square-unbalanced');
      else if (near(f.h, -h, 1e-9) && near(f.k, P.k, 1e-9)) tags.push('sign');
    }
    return tags;
  }
  function vfResult(P, lines, firstWrong, firstUnreadable, lastOkIndex, state, msg) {
    return { ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable, lastOkIndex: lastOkIndex, state: state,
      message: msg ? msg.message : null, messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1 };
  }

  // One line of a vertex problem that is algebra about the function: the head taken off, then an expression (or a
  // chain of equal ones) checked against the problem, a two-sided line in x and y, or a number-only side line.
  // Returns { status, as, reason, diag, note } like the judges of check(), or null when the line is none of these.
  function vfJudgeAlgebra(P, raw, lastExpr, r) {
    var st = vfStrip(raw, P), norm = normalize(st.text), y = vfY(P), v = P.variable;
    r.normalized = norm;
    var L = parseLine(norm);
    if (L.kind === 'empty') return { status: 'empty' };
    if (L.error) { var u = { status: 'unreadable', reason: L.error }; unreadableMsg(u, L); return u; }
    if (!L.vars.length) {
      if (L.kind === 'statement' && !L.special && !stmtTruth(L, 0)) return { status: 'wrong', reason: 'false-arithmetic', as: L, diag: { tags: [], facts: {} } };
      return { status: 'side', note: 'side calculation' };
    }
    if (L.special) return { status: 'wrong', reason: 'changed-type', as: L, diag: { tags: ['changed-type'], facts: {} } };
    var two = !st.head && L.kind === 'statement' && L.parts.length === 1 && L.parts[0].sides.length === 2 && isEquationOnly(L) && L.vars.indexOf(y) >= 0;
    if (two) {
      if (L.vars.length !== 2 || L.vars.indexOf(v) < 0) { var u2 = { status: 'unreadable', reason: 'many-vars' }; unreadableMsg(u2, err('many-vars', { expected: v })); return u2; }
      return vfSameRelation(L.parts[0].sides, P, y) ? { status: 'ok', as: null } : { status: 'wrong', reason: 'not-equivalent', as: L, diag: { tags: [], facts: {} } };
    }
    var bad = varProblem(L, v);
    if (bad) { var u3 = { status: 'unreadable', reason: bad.error }; unreadableMsg(u3, bad); return u3; }
    var PX = vfExprProblem(P), j = judgeExprLine(PX, L);
    if (j.status === 'wrong') {
      // an equation in x alone ((x − 3)² − 4 = 0, x = 3): the function was turned into an equation to solve
      if (L.kind === 'statement') return { status: 'wrong', reason: 'changed-type', as: L, diag: { tags: ['changed-type'], facts: {} } };
      var W = j.as, d = { tags: [], facts: {} };
      try { d = diagnose(PX, lastExpr || P.expr, W); } catch (e) { d = { tags: [], facts: {} }; }
      vfSlipTags(P, W).forEach(function (t) { if (d.tags.indexOf(t) < 0) d.tags.unshift(t); });
      return { status: 'wrong', reason: j.reason, as: W, diag: d };
    }
    return { status: 'ok', as: j.as };
  }

  function checkVertexForm(P, lineTexts) {
    var lines = [], firstWrong = -1, firstUnreadable = -1, stopped = false, lastOkIndex = -1, lastExpr = null, lastAs = null, nonEmpty = 0, v = P.variable;
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (stopped) continue;
      var j = vfJudgeAlgebra(P, lineTexts[i], lastExpr, r);
      if (j.status === 'empty') { r.status = 'empty'; continue; }
      nonEmpty++;
      r.status = j.status;
      if (j.note) r.note = j.note;
      if (j.reason) r.reason = j.reason;
      if (j.message) { r.message = j.message; r.messageKey = j.messageKey; r.messageParams = j.messageParams; }
      if (j.as && j.as.kind === 'expr') { var pc = exprPoly(j.as); if (pc) r.simplified = polyToString(pc, v); }
      if (j.status === 'ok') { r.prevIndex = lastOkIndex; lastOkIndex = i; lastAs = j.as; if (j.as) lastExpr = j.as; }
      else if (j.status === 'wrong') { r.prevIndex = lastOkIndex; r.diag = j.diag; firstWrong = i; stopped = true; }
      else if (j.status === 'unreadable') { firstUnreadable = i; stopped = true; }
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = nonEmpty ? 'no-steps' : 'empty';
    else {
      var done = null;
      try { done = lastAs && lastAs.kind === 'expr' ? vfParse(lastAs.node, v) : null; } catch (e) { done = null; }
      if (done) state = 'complete'; else { state = 'incomplete'; msg = withMsg({}, 'fin-vertex-form'); }
    }
    return vfResult(P, lines, firstWrong, firstUnreadable, lastOkIndex, state, msg);
  }

  // a number written as a point's coordinate: an integer, a decimal or a fraction
  function vpNum(t) {
    var m = /^([-+]?)(\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(String(t).replace(/\s+/g, ''));
    if (!m) return NaN;
    var val = Number(m[2]) / (m[3] ? Number(m[3]) : 1);
    return m[1] === '-' ? -val : val;
  }
  function vpWord(w) { return /^(?:max|maximum|m[aá]ximo)$/i.test(w || '') ? 'maximum' : /^(?:min|minimum|m[ií]nimo)$/i.test(w || '') ? 'minimum' : null; }
  // the point and the word a line carries: { x, y } and/or { word }, or null when the line is neither
  function vpRead(raw, P) {
    var s = normalize(String(raw == null ? '' : raw).replace(/^\s*(?:the\s+|el\s+)?(?:vertex|v[eé]rtice)\s*(?:is|es|:|=|is\s+at|est[aá]\s+en)?\s*/i, ''));
    if (!s) return null;
    var lead = '(?:(?:it\\s+is|it\'s|it’s|is|es|and\\s+it\\s+is|y\\s+es|and|y)\\s+)?(?:a|an|un|una|the|el)?\\s*';
    var mw = new RegExp('^' + lead + VP_WORD + '(?:\\s+(?:point|value|punto|valor))?$', 'i').exec(s);
    if (mw) return { word: vpWord(mw[1]) };
    var mp = new RegExp('^\\(?\\s*' + VP_NUM + '\\s*,\\s*' + VP_NUM + '\\s*\\)?(?:\\s*[,;.]?\\s*' + lead + VP_WORD + '(?:\\s+(?:point|value|punto|valor))?)?$', 'i').exec(s);
    if (mp) return { x: vpNum(mp[1]), y: vpNum(mp[2]), word: mp[3] ? vpWord(mp[3]) : null };
    var y = vfY(P), v = P.variable;
    var mx = new RegExp('^([a-z])\\s*=\\s*' + VP_NUM + '\\s*(?:,|;|and|y)\\s*([a-z])\\s*=\\s*' + VP_NUM + '$', 'i').exec(s);
    if (mx) {
      var l1 = mx[1].toLowerCase(), l2 = mx[3].toLowerCase(), n1 = vpNum(mx[2]), n2 = vpNum(mx[4]);
      if ((l1 === v || l1 === 'h') && (l2 === y || l2 === 'k')) return { x: n1, y: n2, word: null };
      if ((l2 === v || l2 === 'h') && (l1 === y || l1 === 'k')) return { x: n2, y: n1, word: null };
    }
    return null;
  }
  function vpPointTags(P, x, y) {
    var h = P.h, k = P.k, tags = [];
    if (near(x, -h, 1e-9) && !near(h, 0, 1e-9)) tags.push(P.written ? 'vertex-sign' : 'sign');
    else if (near(x, h, 1e-9) && near(y, -k, 1e-9) && !near(k, 0, 1e-9)) tags.push('sign');
    return tags;
  }

  // "f(3) = 9 − 18 + 5" on a problem with a function head: { arg, val, plain } when the line is the function's
  // name at a number equal to a number expression, else null
  function vpCall(raw, P) {
    if (!P.head || !P.head.fn) return null;
    var m = new RegExp('^\\s*' + P.head.letter + '\\s*\\(\\s*([^()]+?)\\s*\\)\\s*=(?!=)\\s*(.+?)\\s*$', 'i').exec(String(raw == null ? '' : raw));
    if (!m) return null;
    var a = fnNumber(m[1]);
    if (!a) return null;
    var rhs = parseExpr(normalize(m[2]));
    if (rhs.error || rhs.vars.length) return null;
    var val = evalAt(rhs, 0);
    return isFinite(val) ? { arg: a.value, val: val, plain: isSimpleNumber(rhs.node) } : null;
  }

  function checkVertexPoint(P, lineTexts) {
    var lines = [], firstWrong = -1, firstUnreadable = -1, stopped = false, lastOkIndex = -1, lastExpr = null, nonEmpty = 0, v = P.variable, y = vfY(P);
    var gotPoint = false, gotWord = false, gotX = false, gotY = false;
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (stopped) continue;
      var raw = lineTexts[i], norm0 = normalize(raw);
      if (!norm0) { r.status = 'empty'; continue; }
      nonEmpty++;
      var pr = null;
      try { pr = vpRead(raw, P); } catch (e) { pr = null; }
      var j;
      if (pr) {
        r.normalized = norm0;
        var okPt = pr.x !== undefined ? near(pr.x, P.h, 1e-9) && near(pr.y, P.k, 1e-9) : true;
        var okWd = pr.word ? pr.word === P.extremeWord : true;
        if (pr.x !== undefined && !okPt) j = { status: 'wrong', reason: 'vertex-point', diag: { tags: vpPointTags(P, pr.x, pr.y), facts: { linePoint: vfPointText(pr.x, pr.y) } } };
        else if (!okWd) j = { status: 'wrong', reason: 'vertex-extreme', diag: { tags: [], facts: {} } };
        else { j = { status: 'ok' }; if (pr.x !== undefined) gotPoint = true; if (pr.word) gotWord = true; }
      } else {
        // x = …, y = … (h = …, k = …) with a number expression: one coordinate at a time
        // the formula's head ("x = −b/2a = 4/2 = 2", "x = −b/(2a) = …") is taken off, as the graph checker does
        var normC = norm0, fh = /^\s*([a-z])\s*=\s*-\s*b\s*\/\s*(?:\(\s*2\s*\*?\s*a\s*\)|2\s*\*?\s*a)\s*=(?!=)/i.exec(norm0);
        if (fh && v !== 'a' && v !== 'b' && (fh[1].toLowerCase() === v || fh[1].toLowerCase() === 'h')) normC = fh[1] + ' =' + norm0.slice(fh[0].length);
        var st = vfStrip(raw, P), L1 = parseLine(normC), coord = null, lin = null, call = vpCall(raw, P), chainFalse = false;
        if (!L1.error && L1.kind === 'statement' && !L1.special && L1.parts.length === 1 && L1.parts[0].sides.length === 2 && isEquationOnly(L1)) {
          var s0 = L1.parts[0].sides[0], s1 = L1.parts[0].sides[1];
          if (s0.node.isSymbolNode && !s1.vars.length) coord = { letter: s0.node.name, val: evalAt(s1, 0), plain: isSimpleNumber(s1.node) };
          else if (s1.node.isSymbolNode && !s0.vars.length) coord = { letter: s1.node.name, val: evalAt(s0, 0), plain: isSimpleNumber(s0.node) };
        }
        // one coordinate as a chain of numbers ("x = 4/2 = 2"): every link equal names the last one, a false link is
        // false arithmetic
        if (!coord && !L1.error && L1.kind === 'statement' && !L1.special && L1.parts.length === 1 && L1.parts[0].sides.length > 2 && isEquationOnly(L1) &&
            L1.parts[0].sides[0].node.isSymbolNode && L1.parts[0].sides.slice(1).every(function (sd) { return !sd.vars.length; })) {
          var cs = L1.parts[0].sides, cl = cs[0].node.name, cv = cs.slice(1).map(function (sd) { return evalAt(sd, 0); });
          if ([v, 'h', y, 'k'].indexOf(cl) >= 0 && cv.every(isFinite)) {
            if (cv.some(function (z) { return !near(z, cv[0], 1e-9); })) chainFalse = true;
            else coord = { letter: cl, val: cv[cv.length - 1], plain: isSimpleNumber(cs[cs.length - 1].node) };
          }
        }
        // an equation in x alone of the first degree ("x − 3 = 0": the x that makes the parentheses zero) names x
        if (!coord && !L1.error && L1.kind === 'statement' && !L1.special && L1.parts.length === 1 && L1.parts[0].sides.length === 2 && isEquationOnly(L1) &&
            L1.vars.length === 1 && L1.vars[0] === v && !(st.head && !P.head)) {
          var pa = exprPoly(L1.parts[0].sides[0]), pb = exprPoly(L1.parts[0].sides[1]);
          if (pa && pb) {
            var d0 = (pa[0] || 0) - (pb[0] || 0), d1 = (pa[1] || 0) - (pb[1] || 0), hi = false;
            for (var q = 2; q < Math.max(pa.length, pb.length); q++) if (!near((pa[q] || 0) - (pb[q] || 0), 0, 1e-9)) hi = true;
            if (!hi && !near(d1, 0, 1e-12)) lin = cleanNum(-d0 / d1);
          }
        }
        if (chainFalse) {
          r.normalized = norm0;
          j = { status: 'wrong', reason: 'false-arithmetic', diag: { tags: [], facts: {} } };
        } else if (call) {
          // f(3) = 9 − 18 + 5: the function's value at a number (at h it is the vertex's y)
          r.normalized = norm0;
          if (near(call.arg, P.h, 1e-9)) {
            if (near(call.val, P.k, 1e-9)) { j = { status: 'ok' }; if (call.plain) gotY = true; }
            else j = { status: 'wrong', reason: 'vertex-y', diag: { tags: near(call.val, -P.k, 1e-9) && !near(P.k, 0, 1e-9) ? ['sign'] : [], facts: {} } };
          } else if (near(call.val, evalAt(P.expr, call.arg), 1e-9)) j = { status: 'ok' };
          else j = { status: 'wrong', reason: 'false-arithmetic', diag: { tags: [], facts: {} } };
        } else if (lin !== null) {
          r.normalized = norm0;
          if (near(lin, P.h, 1e-9)) j = { status: 'ok' };
          else j = { status: 'wrong', reason: 'vertex-x', diag: { tags: vpPointTags(P, lin, P.k), facts: {} } };
        } else if (coord && (coord.letter === v || coord.letter === 'h') && !(st.head && !P.head)) {
          r.normalized = norm0;
          if (near(coord.val, P.h, 1e-9)) { j = { status: 'ok' }; if (coord.plain) gotX = true; }
          else j = { status: 'wrong', reason: 'vertex-x', diag: { tags: vpPointTags(P, coord.val, P.k), facts: {} } };
        } else if (coord && (coord.letter === y || coord.letter === 'k')) {
          r.normalized = norm0;
          if (near(coord.val, P.k, 1e-9)) { j = { status: 'ok' }; if (coord.plain) gotY = true; }
          else j = { status: 'wrong', reason: 'vertex-y', diag: { tags: near(coord.val, -P.k, 1e-9) && !near(P.k, 0, 1e-9) ? ['sign'] : [], facts: {} } };
        } else {
          j = vfJudgeAlgebra(P, raw, lastExpr, r);
          if (j.status === 'ok' && j.as) lastExpr = j.as;
          if (j.as && j.as.kind === 'expr') { var pc = exprPoly(j.as); if (pc) r.simplified = polyToString(pc, v); }
        }
      }
      r.status = j.status;
      if (j.note) r.note = j.note;
      if (j.reason) r.reason = j.reason;
      if (j.message) { r.message = j.message; r.messageKey = j.messageKey; r.messageParams = j.messageParams; }
      if (j.status === 'ok') { r.prevIndex = lastOkIndex; lastOkIndex = i; }
      else if (j.status === 'wrong') { r.prevIndex = lastOkIndex; r.diag = j.diag; firstWrong = i; stopped = true; }
      else if (j.status === 'unreadable') { firstUnreadable = i; stopped = true; }
    }
    var state, msg = null, havePoint = gotPoint || (gotX && gotY);
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = nonEmpty ? 'no-steps' : 'empty';
    else if ((P.asks.point ? havePoint : true) && (P.asks.extreme ? gotWord : true)) state = 'complete';
    else { state = 'incomplete'; msg = withMsg({}, P.asks.point && !havePoint ? 'fin-vertex-point' : 'fin-vertex-extreme'); }
    return vfResult(P, lines, firstWrong, firstUnreadable, lastOkIndex, state, msg);
  }

  function checkVertex(P, lineTexts) {
    return P.kind === 'vertex-form' ? checkVertexForm(P, lineTexts) : checkVertexPoint(P, lineTexts);
  }

  // What gives a vertex problem's answer away: the vertex form (with or without the number in front or the number
  // at the end, ^2 or ²), the point (h, k), "x = h" / "h = …" / "y = k" / "k = …", and, when the problem asks, the
  // right word alone ("maximum or minimum" may be asked).
  function vertexLeak(t, P) {
    var compact = t.replace(/\s+/g, '').replace(/\*/g, ''), v = P.variable, y = vfY(P), i, k2;
    var hs = numberForms(P.h), ks = numberForms(P.k);
    for (i = 0; i < hs.length; i++) for (k2 = 0; k2 < ks.length; k2++) {
      if (compact.indexOf('(' + hs[i] + ',' + ks[k2] + ')') >= 0) return { form: '(' + hs[i] + ', ' + ks[k2] + ')' };
    }
    var letters = [[v, P.h], ['h', P.h], [y, P.k], ['k', P.k]];
    for (i = 0; i < letters.length; i++) { var f = valueLeak(t, letters[i][0], letters[i][1]); if (f) return { value: letters[i][1], form: letters[i][0] + ' = ' + f }; }
    if (P.kind === 'vertex-form' && !near(P.h, 0, 1e-9)) {
      // the number inside the parentheses is |h|: (x + 3)² for h = −3 (numberForms(h) would give "x+-3")
      var inside = v + (P.h < 0 ? '+' : '-'), forms = [], ah = numberForms(Math.abs(P.h));
      for (i = 0; i < ah.length; i++) forms.push('(' + inside + ah[i] + ')^2', '(' + inside + ah[i] + ')²');
      for (i = 0; i < forms.length; i++) if (compact.indexOf(forms[i]) >= 0) return { form: forms[i] };
    }
    if (P.kind === 'vertex-point' && P.asks.extreme) {
      var right = P.extremeWord === 'maximum' ? /\b(?:maximum|m[aá]ximo)\b/ : /\b(?:minimum|m[ií]nimo)\b/, other = P.extremeWord === 'maximum' ? /\b(?:minimum|m[ií]nimo)\b/ : /\b(?:maximum|m[aá]ximo)\b/;
      var mr = right.exec(t);
      if (mr && !other.test(t)) return { form: mr[0] };
    }
    return null;
  }


  // ------------------------------------------------- exponential functions and geometric sequences as answers
  // Part 3, extension 11 (skills exp-write-points and seq-geom-write). A problem that asks for an exponential
  // function from two points, a table or a short story ("Write the exponential function through (0, 6) and (1, 18)",
  // "Write an exponential function for the table x: 0, 1, 2; y: 5, 10, 20", "A population of 500 doubles every year.
  // Write a function P(t).") or for a geometric sequence's formula ("Write an explicit formula for the geometric
  // sequence 2, 6, 18, 54, …", "Write a recursive formula …"), in English or Spanish, is its own kind, 'expwrite'.
  // The engine works out the target a(b)^x (or a₁·r^(n − 1)) exactly from the given numbers and refuses the problem
  // when b would not be a rational number (two points two steps apart whose ratio is not a perfect square, say).
  // Each line is checked by value: a function line ("y = 6(3)^x", "f(x) = 6 · 3^x", "P(t) = 500(2)^t", "a_n = 2(3)^(n − 1)",
  // "aₙ", "a(n)", "an") must equal the target at several integer and fractional inputs (n = 1 to 8 for a sequence);
  // a recursive rule (aₙ = 3aₙ₋₁) must make each term from the one before; a line about the parts ("b = 18/6",
  // "a = 6", "r = 3", "a₁ = 2", "f(2) = 54", "6b = 18") is a step that is right when the target's numbers make it true;
  // a line of numbers only ("18/6 = 3") is arithmetic. Finished at a number times a power with the letter alone in the
  // exponent (a(b)^x, a · b^x; n − 1 or n ± a whole number for a sequence); a recursive formula is finished with the
  // first term and the rule. check() hands these problems to checkExpWrite(); no other problem changes.
  MESSAGES['fin-exp-form'] = 'Every step is correct so far. Write the function as one number times a power, like a(b)^{v}.';
  MESSAGES['fin-seq-form'] = 'Every step is correct so far. Write the formula as the first term times a power, like a(r)^(n − 1).';
  MESSAGES['fin-seq-recursive'] = 'Every step is correct so far. A recursive formula needs the first term and the rule that makes each term from the one before.';

  var EW_NUM = '[-−]?\\d+(?:\\.\\d+)?(?:\\/\\d+)?';
  var EW_POINTS = [-2, -1, 0, 1, 2, 3, 0.5, 1.5, -0.5, 2.5];
  var EW_TERMS = [1, 2, 3, 4, 5, 6, 7, 8];

  function ewNum(s) {
    var t = String(s).replace(/−/g, '-').trim(), k = t.indexOf('/');
    return k >= 0 ? Number(t.slice(0, k)) / Number(t.slice(k + 1)) : Number(t);
  }
  // A number for the answer text: whole, a short decimal (1.05, 0.5), else a fraction (1/3).
  function ewStr(n) {
    if (near(n, Math.round(n), 1e-12)) return String(Math.round(n));
    var d4 = Math.round(n * 10000);
    if (near(n * 10000, d4, 1e-9)) return String(d4 / 10000);
    return fmtNum(n);
  }
  // The exact k-th root of a rational number (q > 0), or null when it is not rational.
  function ewRoot(q, k) {
    if (!(q > 0) || k < 1) return null;
    if (k === 1) return q;
    var den = denomOf(q);
    if (!den) return null;
    var num = Math.round(q * den);
    var iroot = function (m) {
      var g = Math.round(Math.pow(m, 1 / k));
      for (var c = Math.max(1, g - 1); c <= g + 1; c++) if (Math.pow(c, k) === m) return c;
      return null;
    };
    var rn = iroot(num), rd = iroot(den);
    return rn && rd ? rn / rd : null;
  }
  // The target function's value: a·b^x, or for a sequence a₁·r^(n − 1).
  function ewValue(P, x) { var T = P.ew; return T.seq ? T.a * Math.pow(T.b, x - 1) : T.a * Math.pow(T.b, x); }
  function ewPoints(P) { return P.ew.seq ? EW_TERMS : EW_POINTS; }

  // Reads the problem; null when it is not one of these.
  function readExpWrite(raw) {
    var text = String(raw == null ? '' : raw).trim();
    if (!text) return null;
    var low = text.toLowerCase().replace(/[−‒–—]/g, '-');
    while (/(\d),(\d{3})(?!\d)/.test(low)) low = low.replace(/(\d),(\d{3})(?!\d)/, '$1$2');
    var T = null, v = 'x', name = 'y';
    var fnm = /\b([a-z])\s*\(\s*([a-z])\s*\)/.exec(low), shown = /\b([A-Za-z])\s*\(\s*[a-z]\s*\)/.exec(text);
    // a geometric sequence's formula
    if (/\bgeom[eé]tric[oa]?\b/.test(low) && /\b(?:formula|f[oó]rmula|rule|regla)\b/.test(low)) {
      var ls = new RegExp('(?:sequence|sucesi[oó]n|secuencia|progresi[oó]n)\\b[^0-9-]*((?:' + EW_NUM + '\\s*,\\s*)+' + EW_NUM + ')').exec(low);
      if (!ls) return null;
      var terms = ls[1].split(',').map(ewNum);
      if (terms.length < 3 || terms.some(function (t) { return !isFinite(t); }) || near(terms[0], 0, 1e-12)) return null;
      var r = terms[1] / terms[0];
      if (near(r, 0, 1e-12) || near(r, 1, 1e-12)) return null;
      for (var i = 1; i < terms.length; i++) if (!near(terms[i], terms[i - 1] * r, 1e-9)) return null;
      var recursive = /\b(?:recursive|recursiva|recursivo|recurrente)\b/.test(low);
      T = { seq: true, recursive: recursive, a: terms[0], b: r, from: 'sequence', data: terms.map(function (t, k) { return [k + 1, t]; }) };
      v = 'n'; name = 'a';
    } else if (/\bexponen/.test(low) || /\b(?:write|escribe|escriba)\b/.test(low)) {
      if (!/\b(?:write|escribe|escriba|find|halla|encuentra|determine|determina)\b/.test(low)) return null;
      if (!/\b(?:function|funci[oó]n|formula|f[oó]rmula|equation|ecuaci[oó]n|model|modelo)\b/.test(low)) return null;
      if (/[=<>≤≥]/.test(low.replace(/\b[a-z]\s*[:=]/g, ''))) return null;
      var pts = [], pm, pre = new RegExp('\\(\\s*(' + EW_NUM + ')\\s*[,;]\\s*(' + EW_NUM + ')\\s*\\)', 'g');
      while ((pm = pre.exec(low))) pts.push([ewNum(pm[1]), ewNum(pm[2])]);
      var tb = new RegExp('\\bx\\s*[:=|]\\s*((?:' + EW_NUM + '\\s*,?\\s*)+)[;.|]?\\s*(?:and\\s+|y\\s+)?\\by\\s*[:=|]\\s*((?:' + EW_NUM + '\\s*,?\\s*)+)').exec(low);
      var data = null, from = null, story = null;
      if (pts.length >= 2 && /\bexponen/.test(low)) { data = pts; from = 'points'; }   // more than two must all fit
      else if (!pts.length && tb && /\bexponen/.test(low)) {
        var xs = tb[1].trim().split(/\s*,\s*|\s+/).map(ewNum), ys = tb[2].trim().split(/\s*,\s*|\s+/).map(ewNum);
        if (xs.length !== ys.length || xs.length < 2) return null;
        data = xs.map(function (x, k) { return [x, ys[k]]; });
        from = 'table';
      } else if (!pts.length && !tb) {
        story = ewStory(low);
        if (!story) return null;
        from = 'story';
      } else return null;
      if (data) {
        if (data.some(function (p) { return !isFinite(p[0]) || !isFinite(p[1]) || !Number.isInteger(p[0]) || near(p[1], 0, 1e-12); })) return null;
        var p0 = data[0], p1 = data[1], d = p1[0] - p0[0];
        if (!d) return null;
        var q = p1[1] / p0[1], b = ewRoot(d > 0 ? q : 1 / q, Math.abs(d));
        if (b === null || near(b, 1, 1e-12)) return null;
        var a = p0[1] / Math.pow(b, p0[0]);
        if (!isFinite(a) || near(a, 0, 1e-12)) return null;
        for (var k = 2; k < data.length; k++) if (!near(a * Math.pow(b, data[k][0]), data[k][1], 1e-9)) return null;
        T = { seq: false, a: a, b: b, from: from, data: data };
      } else {
        T = { seq: false, a: story.a, b: story.b, rate: story.rate, from: 'story', data: [[0, story.a], [1, story.a * story.b], [2, story.a * story.b * story.b]] };
        if (story.v) v = story.v;
      }
      if (fnm) { name = fnm[1]; v = fnm[2]; }
    } else return null;
    if (v === 'a' || v === 'b' || v === 'r' || v === 'e') return null;
    var coef = near(T.a, 1, 1e-12) ? '' : near(T.a, -1, 1e-12) ? '-' : ewStr(T.a);
    var answer;
    if (T.seq) answer = T.recursive ? name + '_1 = ' + ewStr(T.a) + ', ' + name + '_n = ' + ewStr(T.b) + name + '_(n - 1)' : name + '_n = ' + coef + '(' + ewStr(T.b) + ')^(n - 1)';
    else answer = (name === 'y' ? 'y' : (shown ? shown[1] : name) + '(' + v + ')') + ' = ' + coef + '(' + ewStr(T.b) + ')^' + v;
    T.diff = T.data.length >= 2 ? (T.data[1][1] - T.data[0][1]) / (T.data[1][0] - T.data[0][0]) : null;
    var body = text.replace(/^\s*\S+\s*/, '');
    return {
      ok: true, raw: text, body: body, normalized: normalize(body), kind: 'expwrite', verb: 'write', topic: 'exponential',
      variable: v, fname: name, seq: !!T.seq, recursive: !!T.recursive, ew: T, answerText: answer,
      skills: T.seq ? ['seq-geom-write'] : (T.from === 'story' ? ['exp-write-context'] : ['exp-write-points'])
    };
  }

  // "A population of 500 doubles every year." / "Una población de 500 se duplica cada año." / "grows by 5% each year":
  // the start (the last number before the change) and the factor; null when the story has neither.
  function ewStory(low) {
    var num = '(\\d+(?:\\.\\d+)?)';
    var rules = [
      [/\bdoubles\b|\bse\s+duplica\b/, 2], [/\btriples\b|\bse\s+triplica\b/, 3], [/\bquadruples\b|\bse\s+cuadruplica\b/, 4],
      [/\b(?:halves|is\s+halved|is\s+cut\s+in\s+half)\b|\bse\s+reduce\s+a\s+la\s+mitad\b/, 0.5],
      [new RegExp('\\b(?:grows|increases|rises|goes\\s+up|crece|aumenta|sube)\\s+(?:by\\s+|en\\s+un\\s+|en\\s+|un\\s+)?' + num + '\\s*%'), 1],
      [new RegExp('\\b(?:decreases|decays|shrinks|drops|falls|loses|goes\\s+down|disminuye|decrece|baja|pierde)\\s+(?:by\\s+|en\\s+un\\s+|en\\s+|un\\s+)?' + num + '\\s*%'), -1]
    ];
    for (var i = 0; i < rules.length; i++) {
      var m = rules[i][0].exec(low);
      if (!m) continue;
      var b = rules[i][1], rate = null;
      if (b === 1 || b === -1) { rate = Number(m[1]) / 100; if (!(rate > 0 && rate < (b === 1 ? 10 : 1))) return null; b = Math.round((1 + b * rate) * 1e6) / 1e6; }
      var before = low.slice(0, m.index).match(/\d+(?:\.\d+)?/g);
      if (!before) return null;
      var a = Number(before[before.length - 1]);
      if (!(a > 0)) return null;
      var lv = /\b(?:let|sea)\s+([a-z])\s+(?:be|represent|stand|el|la|los|las|represente)\b/.exec(low) ||
        // "after t years", "in n weeks", "después de t años": the letter the story counts time with
        /\b(?:after|in|despu[eé]s\s+de|en)\s+([a-z])\s+(?:years?|months?|weeks?|days?|hours?|minutes?|seconds?|decades?|a[nñ]os?|meses|mes|semanas?|d[ií]as?|horas?|minutos?|segundos?|d[eé]cadas?)\b/.exec(low);
      return { a: a, b: b, rate: rate, v: lv ? lv[1] : null };
    }
    return null;
  }

  // The work on a line, before it is split: subscripts (aₙ, a₁, aₙ₋₁) as a_(n), a_(1), a_(n-1), then the
  // engine's normal form.
  var EW_SUB = { 'ₙ': 'n', '₋': '-', '₊': '+', '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  function ewPrep(raw) {
    var s = String(raw == null ? '' : raw).replace(/[ₙ₋₊₀-₉]+/g, function (run) {
      var out = '';
      for (var i = 0; i < run.length; i++) out += EW_SUB[run.charAt(i)] || '';
      return '_(' + out + ')';
    });
    return normalize(s);
  }
  // A piece of a line as an expression in the letters named; null when it can't be read or has another letter.
  function ewExpr(text, allowed) {
    var ex = parseExpr(text);
    if (ex.error) return null;
    for (var i = 0; i < ex.vars.length; i++) if (allowed.indexOf(ex.vars[i]) < 0) return { bad: ex.vars[i] };
    return ex;
  }
  function ewEval(ex, scope) {
    var r;
    try { r = ex.compiled.evaluate(scope); } catch (e) { return NaN; }
    if (typeof r === 'number') return r;
    if (r && typeof r.re === 'number') return Math.abs(r.im) < 1e-12 ? r.re : NaN;
    return NaN;
  }
  // Is f(x) the target function at every test input?
  function ewSame(P, f) {
    var xs = ewPoints(P);
    for (var i = 0; i < xs.length; i++) {
      var want = ewValue(P, xs[i]), got = f(xs[i]);
      if (!isFinite(got) || !near(got, want, 1e-9)) return false;
    }
    return true;
  }
  function ewMatches(P, g, f) {
    var xs = ewPoints(P);
    for (var i = 0; i < xs.length; i++) {
      var want = g(xs[i]), got = f(xs[i]);
      if (!isFinite(want)) continue;
      if (!isFinite(got) || !near(got, want, 1e-9)) return false;
    }
    return true;
  }
  // Finished form: one number (or none) times one power of a plain number, the letter alone in the exponent (for a
  // sequence also n minus or plus a whole number).
  function ewFactors(n, out) {
    n = strip(n);
    if (n.isOperatorNode && n.fn === 'multiply') n.args.forEach(function (a) { ewFactors(a, out); });
    else out.push(n);
    return out;
  }
  function ewFinishedForm(node, P) {
    var n = strip(node);
    if (n.isOperatorNode && n.fn === 'unaryMinus') n = strip(n.args[0]);
    var fs = ewFactors(n, []), pows = 0, nums = 0;
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      if (f.isOperatorNode && f.fn === 'pow') {
        var base = strip(f.args[0]), ex = strip(f.args[1]);
        if (!isSimpleNumber(base)) return false;
        var okEx = ex.isSymbolNode && ex.name === P.variable;
        if (!okEx && P.seq && ex.isOperatorNode && (ex.fn === 'subtract' || ex.fn === 'add')) {
          var l = strip(ex.args[0]);
          okEx = l.isSymbolNode && l.name === P.variable && intOf(ex.args[1]) !== null;
        }
        if (!okEx) return false;
        pows++;
      } else if (isSimpleNumber(f)) nums++;
      else return false;
    }
    return pows === 1 && nums <= 1;
  }
  // A recursive rule's right side in finished form: the term before (q), times one number or none.
  function ewRuleForm(node) {
    var n = strip(node);
    if (n.isOperatorNode && n.fn === 'unaryMinus') n = strip(n.args[0]);
    // the term before over a number (a_(n-1)/2, or a_(n-1) · 1/2 read as (q·1)/2): the fraction is the one number
    if (n.isOperatorNode && n.fn === 'divide' && isSimpleNumber(strip(n.args[1]))) return ewRuleForm(n.args[0]);
    var fs = ewFactors(n, []), qs = 0, nums = 0;
    for (var i = 0; i < fs.length; i++) {
      if (fs[i].isSymbolNode && fs[i].name === 'q') qs++;
      else if (isSimpleNumber(fs[i])) nums++;
      else return false;
    }
    return qs === 1 && nums <= 1;
  }

  // The slips a wrong function line matches (tags): the difference used as the factor, or a line that adds the
  // change (add-vs-multiply), the start and the factor swapped (rate-start-swap), the percent rate as the factor
  // (growth-factor-rate); and, with no catalog entry yet, the ratio upside down (division-reversed), a start that is
  // not at x = 0 (start-not-at-zero) and n for n − 1 (n-not-n-minus-1).
  function ewSlips(P, f) {
    var T = P.ew, tags = [], d = T.diff, a = T.a, b = T.b, x0 = T.data.length ? T.data[0][0] : 0, y0 = T.data.length ? T.data[0][1] : a;
    var add = function (tag, g) { if (tags.indexOf(tag) < 0 && ewMatches(P, g, f)) tags.push(tag); };
    if (T.seq) {
      if (d !== null && !near(d, b, 1e-12)) add('add-vs-multiply', function (n) { return a * Math.pow(d, n - 1); });
      if (d !== null) add('add-vs-multiply', function (n) { return a + (n - 1) * d; });
      if (!near(a, b, 1e-12)) add('rate-start-swap', function (n) { return b * Math.pow(a, n - 1); });
      add('n-not-n-minus-1', function (n) { return a * Math.pow(b, n); });
      add('division-reversed', function (n) { return a * Math.pow(1 / b, n - 1); });
    } else {
      if (d !== null && d > 0 && !near(d, b, 1e-12)) add('add-vs-multiply', function (x) { return a * Math.pow(d, x); });
      if (d !== null) add('add-vs-multiply', function (x) { return y0 + d * (x - x0); });
      if (T.from === 'story') add('add-vs-multiply', function (x) { return a + b * x; });
      if (!near(a, b, 1e-12) && a > 0) add('rate-start-swap', function (x) { return b * Math.pow(a, x); });
      if (T.rate) add('growth-factor-rate', function (x) { return a * Math.pow(T.rate, x); });
      add('division-reversed', function (x) { return a * Math.pow(1 / b, x); });
      if (x0 !== 0) add('start-not-at-zero', function (x) { return y0 * Math.pow(b, x); });
      // two points more than one step apart: the ratio of the outputs used as the factor, with no root taken
      // (ratio-not-root, no catalog entry yet): 3(4)^x for (0, 3) and (2, 12)
      var gapQ = ewGapRatio(T);
      if (gapQ !== null) add('ratio-not-root', function (x) { return a * Math.pow(gapQ, x); });
    }
    return tags;
  }
  // the outputs' ratio across the first two given points when they are more than one step apart, else null
  function ewGapRatio(T) {
    if (T.seq || T.data.length < 2) return null;
    var gap = Math.abs(T.data[1][0] - T.data[0][0]), q = T.data[1][0] > T.data[0][0] ? T.data[1][1] / T.data[0][1] : T.data[0][1] / T.data[1][1];
    return gap > 1 && isFinite(q) && !near(q, T.b, 1e-12) ? q : null;
  }
  // A recursive rule that adds the difference (aₙ = aₙ₋₁ + 4) or multiplies by it (aₙ = 4aₙ₋₁): add-vs-multiply; the
  // ratio upside down: division-reversed.
  // off: 1 for a rule written for the next term (a_(n + 1) from a_n), where the letter is one less
  function ewRuleSlips(P, ex, off) {
    var T = P.ew, d = T.diff, tags = [];
    var rule = function (g) {
      for (var n = 2; n <= 8; n++) { var sc = { q: ewValue(P, n - 1) }; sc[P.variable] = n - (off || 0); if (!near(ewEval(ex, sc), g(sc.q), 1e-9)) return false; }
      return true;
    };
    if (d !== null && (rule(function (q) { return q + d; }) || (!near(d, T.b, 1e-12) && rule(function (q) { return q * d; })))) tags.push('add-vs-multiply');
    if (rule(function (q) { return q / T.b; })) tags.push('division-reversed');
    return tags;
  }
  // The same for a line that names one part (b = 12, r = 1/3, a = 3).
  function ewPartSlips(P, part, val) {
    var T = P.ew, tags = [], is = function (x) { return x !== null && isFinite(x) && near(val, x, 1e-9); };
    if (part === 'b') {
      if (is(T.diff) && !is(T.b)) tags.push('add-vs-multiply');
      if (is(T.a)) tags.push('rate-start-swap');
      if (T.rate && is(T.rate)) tags.push('growth-factor-rate');
      if (is(1 / T.b)) tags.push('division-reversed');
      if (is(ewGapRatio(T))) tags.push('ratio-not-root');
    } else if (part === 'a') {
      if (is(T.b)) tags.push('rate-start-swap');
      if (!T.seq && T.data.length && T.data[0][0] !== 0 && is(T.data[0][1])) tags.push('start-not-at-zero');
    }
    return tags;
  }
  // facts for a wrong function line: the first given input where it misses ({ value, previous: the given output,
  // line: the line's output }), so a hint can point at a number already in the problem
  function ewFacts(P, f) {
    var T = P.ew;
    for (var i = 0; i < T.data.length; i++) {
      var got = f(T.data[i][0]);
      if (!isFinite(got) || !near(got, T.data[i][1], 1e-9)) return { substitution: { value: T.data[i][0], previous: T.data[i][1], line: isFinite(got) ? got : null } };
    }
    return {};
  }

  // One piece of a line (lines may hold two, split by a comma, a semicolon or "and" / "y"): what it is and whether it
  // fits the target. { kind: 'fn' | 'rule' | 'part' | 'number' | 'template', ok, form, tags, facts } or
  // { unreadable: errorObject }.
  function ewPiece(P, s) {
    var v = P.variable, T = P.ew, sides = s.split('=');
    // a chain (b = 6/3 = 2, y = 3(2)^x = 3 · 2^x): every later side is checked against the first, and the chain is
    // what its last side is
    if (sides.length > 2) {
      var last = null, firstAny = false;
      for (var c = 1; c < sides.length; c++) {
        var link = ewPiece(P, sides[0] + '=' + sides[c]);
        if (link.unreadable || !link.ok) return link;
        if (link.first) firstAny = true;
        last = link;
      }
      var chained = {};
      for (var key in last) if (Object.prototype.hasOwnProperty.call(last, key)) chained[key] = last[key];
      chained.first = firstAny;
      return chained;
    }
    var params = T.seq ? ['a', 'r'] : ['a', 'b'];
    var paramVal = function (k) { return k === 'a' ? T.a : T.b; };
    var lhs = sides.length === 2 ? sides[0].trim() : null, rhs = (sides.length === 2 ? sides[1] : sides[0]).trim();
    if (!rhs || (lhs !== null && !lhs)) return { unreadable: err('empty-side') };
    var isFnName = lhs === null ? false :
      (!T.seq && lhs === 'y') ||
      new RegExp('^[a-z]\\*?\\(' + v + '\\)$').test(lhs) ||
      (T.seq && (/^[a-z]_\(?n\)?$/.test(lhs) || /^[a-z]n$/.test(lhs)));
    // a recursive rule written for the next term: a_(n + 1) = 2a_n
    var isNext = lhs !== null && T.seq && /^[a-z]_\(\s*n\s*\+\s*1\s*\)$/.test(lhs);
    var at = lhs === null ? null : (/^[a-z]_\(?(-?\d+)\)?$/.exec(lhs) || /^[a-z]\s*\*?\s*\(\s*(-?\d+)\s*\)$/.exec(lhs) || (T.seq ? /^[a-z](\d+)$/.exec(lhs) : null));
    if (lhs === null || isFnName || isNext) {
      var body = rhs, rule = false, off = isNext ? 1 : 0;
      if (isNext) {
        var bn = body.replace(/(^|[^a-z])[a-z]_(?:\(\s*n\s*\)|n(?![a-z0-9_(]))/g, '$1(q)');
        if (bn === body) return { unreadable: err('syntax') };
        rule = true;
        body = bn.replace(/(^|[^a-z])[a-z]_\(?\s*1\s*\)?(?![0-9])/g, '$1a');
      } else if (T.seq && lhs !== null) {
        var b2 = body.replace(/(^|[^a-z])[a-z]_\(\s*n\s*-\s*1\s*\)/g, '$1(q)').replace(/(^|[^a-z])[a-z]_n\s*-\s*1(?![0-9.])/g, '$1(q)');
        if (b2 === body && T.recursive) b2 = body.replace(new RegExp('(^|[^a-z])' + P.fname + '\\s*\\*\\s*\\(\\s*n\\s*-\\s*1\\s*\\)', 'g'), '$1(q)');
        rule = b2 !== body;
        // the first term written by name in a general form (a_n = a_1 · r^(n − 1)) is the letter a
        body = b2.replace(/(^|[^a-z])[a-z]_\(?\s*1\s*\)?(?![0-9])/g, '$1a');
      }
      if (/_/.test(body)) return { unreadable: err('syntax') };
      var ex = ewExpr(body, rule ? [v, 'q'] : [v]);
      if (!ex) return { unreadable: err('syntax') };
      if (ex.bad) {
        // the general form y = a(b)^x, a·b^x: a step, right when it is a·b^x for every a, b and x
        var tex = ewExpr(body, [v].concat(params));
        if (lhs !== null && tex && !tex.bad && tex.vars.indexOf(v) >= 0 && tex.vars.length === 3) {
          var tries = [[1.3, 2.1, 0.7], [2.5, 0.6, 1.9], [-1.2, 3.1, 2.3]], fits = true;
          tries.forEach(function (t) {
            var sc = {}; sc[params[0]] = t[0]; sc[params[1]] = t[1]; sc[v] = T.seq ? t[2] + 1 : t[2];
            var want = t[0] * Math.pow(t[1], T.seq ? t[2] : t[2]);
            if (!near(ewEval(tex, sc), want, 1e-9)) fits = false;
          });
          if (fits) return { kind: 'template', ok: true };
        }
        if (params.indexOf(ex.bad) < 0 && ex.bad !== 'q') return { unreadable: err('variable', { expected: v }) };
        return { unreadable: err('many-vars', { expected: v }) };
      }
      if (rule) {
        var okRule = true;
        for (var n = 2; n <= 8; n++) {
          var sc2 = { q: ewValue(P, n - 1) }; sc2[v] = n - off;
          if (!near(ewEval(ex, sc2), ewValue(P, n), 1e-9)) { okRule = false; break; }
        }
        return { kind: 'rule', ok: okRule, form: okRule && ewRuleForm(ex.node), tags: okRule ? [] : ewRuleSlips(P, ex, off), facts: {} };
      }
      if (!ex.vars.length && lhs === null) {
        var val0 = ewEval(ex, {});
        return isFinite(val0) ? { kind: 'number', ok: true } : { unreadable: err('syntax') };
      }
      var f = function (x) { var sc3 = {}; sc3[v] = x; return ewEval(ex, sc3); };
      if (!ex.vars.length) return { kind: 'fn', ok: false, form: false, tags: [], facts: ewFacts(P, f) };
      var okFn = ewSame(P, f);
      return { kind: 'fn', ok: okFn, form: okFn && ewFinishedForm(ex.node, P), tags: okFn ? [] : ewSlips(P, f), facts: okFn ? {} : ewFacts(P, f) };
    }
    // a value: f(2) = 54, a_4 = 54, a_1 = 2, a1 = 2
    if (at) {
      var exv = ewExpr(rhs, []);
      if (!exv || exv.bad) return { unreadable: err('syntax') };
      var k = Number(at[1]), got = ewEval(exv, {}), want = ewValue(P, k);
      var okv = isFinite(got) && near(got, want, 1e-9);
      return { kind: 'part', first: T.seq && k === 1 && okv, ok: okv, tags: !okv && T.seq && k === 1 ? ewPartSlips(P, 'a', got) : [] };
    }
    // b = 18/6, r = 3, a = 6; 6b = 18; 18 = a·b^1; 18/6 = 3
    var L = ewExpr(lhs, params), R = ewExpr(rhs, params);
    if (!L || !R) return { unreadable: err('syntax') };
    if (L.bad || R.bad) return { unreadable: err('variable', { expected: v }) };
    var scope = {}; params.forEach(function (p) { scope[p] = paramVal(p); });
    var lv = ewEval(L, scope), rv = ewEval(R, scope), okp = isFinite(lv) && isFinite(rv) && near(lv, rv, 1e-9);
    if (!L.vars.length && !R.vars.length) return { kind: 'number', ok: okp, arithmetic: true };
    var tags = [];
    if (!okp && /^[a-z]$/.test(lhs) && !R.vars.length) tags = ewPartSlips(P, T.seq && lhs === 'r' ? 'b' : lhs, rv);
    return { kind: 'part', first: T.seq && lhs === 'a' && okp && !R.vars.length, ok: okp, tags: tags };
  }

  function checkExpWrite(P, lineTexts, opts) {
    var lines = [], firstWrong = -1, firstUnreadable = -1, lastOkIndex = -1, stopped = false, nonEmpty = 0;
    var haveRule = false, haveFirst = false, lastDone = false, lastKind = null;
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (stopped) continue;
      var s = ewPrep(lineTexts[i]);
      if (!s) { r.status = 'empty'; continue; }
      nonEmpty++;
      r.normalized = s;
      // a sequence's domain note (", n ≥ 2", "for n ≥ 2", "para n > 1") says where the rule starts: not checked
      if (P.seq) {
        var sd = s.replace(/(^|[^a-z_])\s*(?:[,;]\s*)?(?:(?:for|where|when|if|with|para|donde|cuando|si|con)\s+)?(?:(?:all|every|todo|toda|cada)\s+)?n\s*(?:>=|>)\s*-?\d+/g, '$1').trim();
        if (sd) s = sd;
      }
      var pieces = s.split(/\s*[;,]\s*|\s+(?:and|y)\s+/).filter(function (x) { return x; }), bad = null, wrong = null, done = false, kinds = [];
      for (var j = 0; j < pieces.length && !bad && !wrong; j++) {
        var pc = ewPiece(P, pieces[j]);
        if (pc.unreadable) { bad = pc.unreadable; break; }
        kinds.push(pc);
        if (!pc.ok) wrong = pc;
      }
      if (bad) { r.status = 'unreadable'; r.reason = bad.error; unreadableMsg(r, bad); firstUnreadable = i; stopped = true; continue; }
      r.prevIndex = lastOkIndex;
      if (wrong) {
        r.status = 'wrong';
        r.reason = wrong.arithmetic ? 'false-arithmetic' : 'not-equivalent';
        r.diag = { tags: wrong.tags || [], facts: wrong.facts || {} };
        firstWrong = i; stopped = true; continue;
      }
      r.status = 'ok';
      kinds.forEach(function (k) {
        if (k.kind === 'rule' && k.form) haveRule = true;
        if (k.first) haveFirst = true;
        if (k.kind === 'fn' && k.form) done = true;
      });
      if (kinds.length && kinds.every(function (k) { return k.kind === 'part' || k.kind === 'number'; })) r.note = 'side calculation';
      lastDone = P.recursive ? kinds.some(function (k) { return (k.kind === 'rule' && k.form) || k.first; }) && haveRule && haveFirst : done;
      lastKind = kinds.some(function (k) { return k.kind === 'fn'; }) ? 'fn' : kinds.some(function (k) { return k.kind === 'rule'; }) ? 'rule' : 'part';
      lastOkIndex = i;
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = nonEmpty ? 'no-steps' : 'empty';
    else if (lastDone) state = 'complete';
    else {
      state = 'incomplete';
      msg = P.recursive ? withMsg({}, 'fin-seq-recursive') : P.seq ? withMsg({}, 'fin-seq-form') : withMsg({}, 'fin-exp-form', { v: P.variable });
    }
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable,
      lastOkIndex: lastOkIndex, state: state, message: msg ? msg.message : null,
      messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1
    };
  }

  // The leak guard for these problems: the target written out (6(3)^x, 6 · 3^x, 6*(3)^x, with a fraction or a
  // decimal, the sequence's (n − 1) exponent), a recursive rule (3a_(n − 1)), or the factor named (b = 3, r = 3).
  function ewTight(t) {
    return ewPrep(t).replace(/\s+/g, '').replace(/\*/g, '·').replace(/\(([0-9.\/]+)\)/g, '·$1').replace(/^·|([^0-9.)a-z])·/g, '$1').replace(/··+/g, '·');
  }
  function expWriteLeak(t, P) {
    var T = P.ew, v = P.variable, tight = ewTight(t), forms = [];
    var as = numberForms(T.a).concat(near(T.a, 1, 1e-12) ? [''] : []), bs = numberForms(T.b);
    var exps = T.seq ? ['^(n-1)', '^(-1+n)'] : ['^' + v, '^(' + v + ')'];
    as.forEach(function (a) { bs.forEach(function (b) { exps.forEach(function (e) { forms.push((a ? a + '·' : '') + b + e); }); }); });
    for (var i = 0; i < forms.length; i++) {
      var k = tight.indexOf(forms[i]);
      while (k >= 0) {
        var before = k > 0 ? tight.charAt(k - 1) : '';
        if (!/[0-9.\/]/.test(before) && !(forms[i].charAt(0) !== '-' && before === '-')) return { form: forms[i] };
        k = tight.indexOf(forms[i], k + 1);
      }
    }
    if (T.seq) {
      for (var j = 0; j < bs.length; j++) if (new RegExp('(?:^|[^0-9./])' + escRe(bs[j]) + '·?[a-z]_\\(n-1\\)').test(tight)) return { form: bs[j] + P.fname + '_(n-1)' };
    }
    var named = valueLeak(looseText(t), T.seq ? 'r' : 'b', T.b);
    if (named) return { value: T.b, form: (T.seq ? 'r' : 'b') + ' = ' + named };
    return ewValueLeak(t, P);
  }
  // The target in any form the engine accepts as right (3^x · 6, 18(3)^(x − 1), 9(6^x), 80(.25)^x, (2/3)(3)^n), a
  // recursive rule in any order or notation (a_(n − 1) · 3, a(n) = 3a(n − 1), aₙ₋₁ · 3), or the factor at the end of a
  // chain (b = 18/6 = 3): each piece of the text between "=" signs, commas or sentence ends, with the words taken out,
  // is read as an expression in the problem's letter and compared with the target at every test point.
  function ewValueLeak(t, P) {
    var T = P.ew, v = P.variable, bs = numberForms(T.b);
    var clauses = ewPrep(t).split(/[,;:?!\n]|\.(?!\d)/);
    for (var i = 0; i < clauses.length; i++) {
      var pieces = clauses[i].split('=');
      for (var j = 0; j < pieces.length; j++) {
        var raw = pieces[j].replace(/(^|[^a-záéíóúñü_])[a-záéíóúñü]{2,}(?=[^a-záéíóúñü_(]|$)/gi, '$1 ').trim();
        if (!raw) continue;
        // the factor named, then worked out on the same chain: b = 18/6 = 3
        if (j >= 2 && bs.indexOf(raw) >= 0 && /(?:^|\s)[br]$/.test(pieces[0].trim())) return { value: T.b, form: pieces[0].trim() + ' = ' + raw };
        if (T.seq) {
          // a rule: the term before written a_(n − 1), a_n − 1, a*(n − 1) (from a(n − 1)) becomes q
          var rb = raw.replace(/(^|[^a-z])[a-z](?:_\(\s*n\s*-\s*1\s*\)|_n\s*-\s*1(?![0-9.])|\*\(\s*n\s*-\s*1\s*\))/g, '$1(q)');
          if (rb !== raw) {
            var rx = ewExpr(rb, ['q', v]);
            if (rx && !rx.bad) {
              var okRule = true;
              for (var n = 2; n <= 8 && okRule; n++) { var sc = { q: ewValue(P, n - 1) }; sc[v] = n; if (!near(ewEval(rx, sc), ewValue(P, n), 1e-9)) okRule = false; }
              if (okRule) return { form: raw };
            }
            continue;
          }
        }
        var ex = ewExpr(raw, [v]);
        if (!ex || ex.bad || ex.vars.indexOf(v) < 0) continue;
        if (ewSame(P, function (x) { var sc2 = {}; sc2[v] = x; return ewEval(ex, sc2); })) return { form: raw };
      }
    }
    return null;
  }
  // verifyExample: two of these problems are the same when their targets are
  function expWriteSame(A, B) {
    return A.ew.seq === B.ew.seq && !!A.recursive === !!B.recursive && near(A.ew.a, B.ew.a, 1e-9) && near(A.ew.b, B.ew.b, 1e-9);
  }

  // ------------------------------------------------- function notation (Algebra 1 plan, Part 3, item 12; extension 12)
  // A problem that defines one or more functions by a rule in x (f(x) = 2x + 1, g(x) = f(x + 2)) and asks one thing:
  //   evaluate  "f(x) = 2x + 1. Find f(3)." / "Evaluate f(3) for f(x) = 2x + 1" / "Halla f(3)": a number chain;
  //   solve     "f(x) = x² − 4. Find x when f(x) = 5" / "Solve f(x) = 5": an equation in x;
  //   write     "f(x) = 2x + 1 and g(x) = f(x) + 3. Write g(x)." / "Escribe g(x)": an expression in x;
  //   findk     "f(x) = 2x + 1. If g(x) = f(x) + k and g(0) = 6, find k.": an equation in k;
  //   compare   "g(x) = f(x + 2). How does the graph of g compare to the graph of f?": one short phrase from a fixed
  //             vocabulary ("left 2", "up 3", "stretched by 3", "compressed by 1/2"; Spanish "izquierda 2", "arriba 3",
  //             "estirada por 3", "comprimida por 1/2"), decided by the engine from k's sign and the form.
  // Function names are f, g, h, p and q, the input letter is x. Every clause of the text must be read (a rule, a given
  // value like g(0) = 6, and exactly one question); anything else (a story that only mentions f(x)) is not this kind and
  // the old reading stands. The first four kinds stand for a plain problem the engine already checks (P.inner, from
  // P.innerRaw): each line has the function names resolved (f(3) → (2(3) + 1), a given value g(0) → 6), a leading
  // "f(3) =" or "g(x) =" of the asked function is dropped and a chain "g(x) = A = B" is checked part by part, so every
  // part is judged against the part before exactly like a line of the plain problem. A line that only restates a rule
  // of the problem, or a true number line with a function in it (f(0) = 1) in a solve, write or find-k problem, is a
  // side line; a false one (f(0) = 2 when f(0) is 1) is a false number line. A g(x) = f(x ± c) written the other way
  // round (2(x − 2) + 1 for f(x + 2)) is tagged shift-direction; so is "right 2" for f(x + 2) in a compare problem.
  var FN_NAMES = 'fghpq';
  var FN_NUM = '-?\\d+(?:\\.\\d+)?(?:/\\d+)?';
  MESSAGES['err-func-phrase'] = 'Write how the graph changes, like “up 3”, “left 2” or “stretched by 2”.';
  function fnPlain(s) {
    return stripAccents(normalizeSymbols(String(s || '')).toLowerCase()).replace(/\s+/g, ' ').trim();
  }
  function fnNumber(text) {
    var ex = parseExpr(normalize(String(text || '')));
    if (ex.error || ex.vars.length) return null;
    var v = evalAt(ex, 0);
    return isFinite(v) ? { value: v, text: ex.text } : null;
  }
  // the matching ")" for the "(" at s[j], or -1
  function fnClose(s, j) {
    var d = 0;
    for (var k = j; k < s.length; k++) {
      if (s.charAt(k) === '(') d++;
      else if (s.charAt(k) === ')') { d--; if (d === 0) return k; }
    }
    return -1;
  }
  // text with every call of a known function replaced by its rule (or by a given value), in parentheses; null when a
  // rule calls itself round in a circle
  function fnResolve(text, F, depth) {
    if ((depth || 0) > 8) return null;
    var s = String(text), out = '', i = 0;
    while (i < s.length) {
      var ch = s.charAt(i).toLowerCase();
      if (FN_NAMES.indexOf(ch) >= 0 && (F.defs[ch] || F.points[ch]) && (i === 0 || !/[a-z]/i.test(s.charAt(i - 1)))) {
        var j = i + 1;
        while (j < s.length && s.charAt(j) === ' ') j++;
        var k = s.charAt(j) === '(' ? fnClose(s, j) : -1;
        if (k > j) {
          var rep = fnCall(ch, s.slice(j + 1, k), F, (depth || 0) + 1);
          if (rep === null) return null;
          out += '(' + rep + ')'; i = k + 1; continue;
        }
      }
      out += s.charAt(i); i++;
    }
    return out;
  }
  function fnCall(name, argRaw, F, depth) {
    var arg = fnResolve(argRaw, F, depth);
    if (arg === null) return null;
    var an = fnNumber(arg), pts = F.points[name] || [];
    if (an) for (var p = 0; p < pts.length; p++) if (near(pts[p].at, an.value, 1e-12)) return pts[p].text;
    if (!F.defs[name]) return null;
    var body = fnResolve(F.defs[name].raw, F, depth);
    if (body === null) return null;
    var a = normalize(arg);
    return normalize(body).replace(/x/g, a === 'x' ? 'x' : '(' + a + ')');
  }
  // two texts are the same rule: equal at a few points for every letter in them
  function fnSame(a, b) {
    var A = parseExpr(normalize(a)), B = parseExpr(normalize(b));
    if (A.error || B.error) return false;
    var vars = unionVars([A, B]), pts = [0.37, 1.73, -2.19];
    for (var t = 0; t < pts.length; t++) {
      var sc = {};
      for (var q = 0; q < vars.length; q++) sc[vars[q]] = pts[t] + q * 0.61;
      var u, w;
      try { u = A.compiled.evaluate(sc); w = B.compiled.evaluate(sc); } catch (e) { return false; }
      if (typeof u !== 'number' || typeof w !== 'number' || !isFinite(u) || !isFinite(w) || !near(u, w, 1e-9 * Math.max(1, Math.abs(u)))) return false;
    }
    return true;
  }
  // the shape of a rule written from another function: f(x) + c, c + f(x), f(x + c), c·f(x), f(c·x), −f(x)
  function fnShape(body, F) {
    var t = fnPlain(body).replace(/\s+/g, '').replace(/\*/g, ''), m;
    var N = '(' + FN_NUM + '|\\(' + FN_NUM + '\\))', base = null;
    var num = function (s) { var v = fnNumber(s); return v ? v.value : null; };
    for (var i = 0; i < FN_NAMES.length; i++) {
      var f = FN_NAMES.charAt(i);
      if (!F.defs[f] && !F.points[f] && !F.named[f]) continue;
      if ((m = new RegExp('^' + f + '\\(x\\)([+-])' + N + '$').exec(t))) return { from: f, kind: 'vertical', k: (m[1] === '-' ? -1 : 1) * num(m[2]) };
      if ((m = new RegExp('^' + N + '\\+' + f + '\\(x\\)$').exec(t))) return { from: f, kind: 'vertical', k: num(m[1]) };
      if ((m = new RegExp('^' + f + '\\(x([+-])' + N + '\\)$').exec(t))) return { from: f, kind: 'horizontal', k: (m[1] === '-' ? -1 : 1) * num(m[2]) };
      if ((m = new RegExp('^' + N + f + '\\(x\\)$').exec(t))) return { from: f, kind: 'stretch', k: num(m[1]) };
      if ((m = new RegExp('^' + f + '\\(x\\)/' + N + '$').exec(t))) return { from: f, kind: 'stretch', k: 1 / num(m[1]) };
      if ((m = new RegExp('^' + f + '\\(' + N + 'x\\)$').exec(t))) return { from: f, kind: 'stretch', k: num(m[1]), inside: true };
      if (new RegExp('^-' + f + '\\(x\\)$').test(t)) return { from: f, kind: 'stretch', k: -1 };
      if (new RegExp('[^a-z]?' + f + '\\(').test(t)) base = f;
    }
    return base ? { from: base, kind: 'other', k: null } : null;
  }
  // the short graph phrase for a shape, as data: { dir: 'up'|'down'|'left'|'right'|'stretch'|'compress', value }
  function fnEffect(sh) {
    if (!sh || sh.k === null || !isFinite(sh.k) || sh.k === 0) return null;
    if (sh.kind === 'vertical') return { dir: sh.k > 0 ? 'up' : 'down', value: Math.abs(sh.k) };
    if (sh.kind === 'horizontal') return { dir: sh.k > 0 ? 'left' : 'right', value: Math.abs(sh.k) };
    if (sh.kind === 'stretch' && !sh.inside && sh.k > 0 && sh.k !== 1) return { dir: sh.k > 1 ? 'stretch' : 'compress', value: sh.k };
    return null;
  }
  var FN_DIR_WORDS = {
    up: ['up', 'upward', 'upwards', 'arriba', 'sube', 'subio', 'subida', 'subido'],
    down: ['down', 'downward', 'downwards', 'abajo', 'baja', 'bajo', 'bajada', 'bajado'],
    left: ['left', 'izquierda'],
    right: ['right', 'derecha'],
    stretch: ['stretched', 'stretch', 'stretches', 'estirada', 'estirado', 'estira', 'alargada', 'alargado', 'alarga'],
    compress: ['compressed', 'compress', 'compresses', 'shrunk', 'shrinks', 'shrink', 'squished', 'squish', 'squishes', 'aplastada', 'aplastado', 'comprimida', 'comprimido', 'comprime', 'encogida', 'encogido', 'encoge']
  };
  var FN_DIR_TEXT = { up: ['up', 'arriba'], down: ['down', 'abajo'], left: ['left', 'izquierda'], right: ['right', 'derecha'], stretch: ['stretched by', 'estirada por'], compress: ['compressed by', 'comprimida por'] };
  var FN_FILLER = ('it the graph of g h p q f is gets got was shifted shifts shift moved moves move translated translates translation slides slid goes went ' +
    'by a an factor units unit se la el grafica de del mueve movida movido desplaza desplazada desplazado ' +
    'traslada trasladada trasladado unidades unidad por un una factor hacia verticalmente horizontalmente es esta queda fue to').split(' ');
  // the axis a phrase names: "vertically" goes with up, down, stretched and compressed; "horizontally" with left and
  // right. A phrase that names the other axis ("horizontally stretched by 3" for 3f(x)) is read, and judged as a
  // different change (shift-axis-swap), never as the right one.
  var FN_AXIS_WORDS = { v: ['vertically', 'vertical', 'verticalmente'], h: ['horizontally', 'horizontal', 'horizontalmente'] };
  var FN_DIR_AXIS = { up: 'v', down: 'v', stretch: 'v', compress: 'v', left: 'h', right: 'h' };
  // a number written as a word ("left two", "izquierda dos")
  var FN_WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
  function fnDirOf(word) {
    for (var d in FN_DIR_WORDS) if (Object.prototype.hasOwnProperty.call(FN_DIR_WORDS, d) && FN_DIR_WORDS[d].indexOf(word) >= 0) return d;
    return null;
  }
  // one typed phrase → { dir, value } or null
  function fnPhrase(raw) {
    var t = fnPlain(raw).replace(/[¿?¡!,;:“”"']/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/(\d)\s*\/\s*(\d)/g, '$1/$2').replace(/g\s*\(\s*x\s*\)|f\s*\(\s*x\s*\)/g, ' ');
    var axis = null, axes = 0;
    var words = t.split(/\s+/).filter(function (w) {
      if (!w || FN_FILLER.indexOf(w) >= 0) return false;
      for (var ax in FN_AXIS_WORDS) if (Object.prototype.hasOwnProperty.call(FN_AXIS_WORDS, ax) && FN_AXIS_WORDS[ax].indexOf(w) >= 0) { if (axis !== ax) axes++; axis = ax; return false; }
      return true;
    }).map(function (w) { return Object.prototype.hasOwnProperty.call(FN_WORD_NUM, w) ? String(FN_WORD_NUM[w]) : w; });
    if (words.length !== 2 || axes > 1) return null;
    var d = fnDirOf(words[0]), n = words[1];
    if (!d) { d = fnDirOf(words[1]); n = words[0]; }
    if (!d || !new RegExp('^' + FN_NUM + '$').test(n)) return null;
    var v = fnNumber(n);
    if (!v || !(v.value > 0)) return null;
    // "compressed by 2" names the same change as "compressed by 1/2": a compression's factor is below 1
    var out = { dir: d, value: d === 'compress' && v.value > 1 ? 1 / v.value : v.value };
    if (axis && FN_DIR_AXIS[d] !== axis) out.axisSwap = true;
    return out;
  }
  // a compare phrase's change as a rule from the base function's rule (for the same-graph test), or null
  function fnEffectRule(e, base) {
    var b = '(' + base + ')', c = '(' + fmtNum(e.value) + ')';
    if (e.dir === 'up') return b + ' + ' + c;
    if (e.dir === 'down') return b + ' - ' + c;
    if (e.dir === 'stretch' || e.dir === 'compress') return c + ' * ' + b;
    var shifted = e.dir === 'left' ? '(x + ' + c + ')' : '(x - ' + c + ')';
    return b.replace(/x/g, shifted);
  }
  function fnEffectText(e, lang) { return FN_DIR_TEXT[e.dir][lang === 'es' ? 1 : 0] + ' ' + fmtNum(e.value); }

  // the clauses of the problem text
  var FN_ASK_EVAL = /^(?:find|evaluate|calculate|compute|what is|halla|encuentra|calcula|eval[uú]a|cu[aá]l es)\s+(?:the value of\s+|el valor de\s+)?([fghpq])\s*\(\s*([^()]+?)\s*\)$/i;
  var FN_ASK_SOLVE = /^(?:(?:find|halla|encuentra|solve for|resuelve para)\s+x\s+(?:when|if|so that|such that|for which|cuando|si|para que|tal que)|solve|resuelve|for what value of x is|para qu[eé] valor de x es)\s+([fghpq])\s*\(\s*x\s*\)\s*=\s*([^=<>]+)$/i;
  var FN_ASK_WRITE = /^(?:write|find|simplify|escribe|halla|encuentra|simplifica)\s+(?:the (?:rule|equation|function) for\s+|la (?:regla|ecuaci[oó]n|funci[oó]n) (?:de|para)\s+)?([fghpq])\s*\(\s*x\s*\)(?:\s+(?:in simplest form|in standard form|as a rule|en su forma m[aá]s simple|en forma est[aá]ndar|como una regla))?$/i;
  var FN_ASK_K = /^(?:find|halla|encuentra|what is|cu[aá]l es|solve for|resuelve para)\s+(?:the value of\s+|el valor de\s+)?([a-eijklmnorstuvwz])$/i;
  var FN_ASK_CMP = [
    /^(?:how does|how do|describe how) the graph of ([fghpq])(?:\s*\(\s*x\s*\))? (?:compare (?:to|with)|differ from|change from|relate to) (?:the graph of )?([fghpq])(?:\s*\(\s*x\s*\))?$/i,
    /^how is the graph of ([fghpq])(?:\s*\(\s*x\s*\))? (?:related to|different from) (?:the graph of )?([fghpq])(?:\s*\(\s*x\s*\))?$/i,
    /^describe the transformation (?:from|of) ([fghpq])(?:\s*\(\s*x\s*\))? (?:to|into) ([fghpq])(?:\s*\(\s*x\s*\))?$/i,
    /^(?:c[oó]mo se compara|c[oó]mo se relaciona|en qu[eé] se diferencia|c[oó]mo cambia) la gr[aá]fica de ([fghpq])(?:\s*\(\s*x\s*\))? (?:con|de) (?:la (?:gr[aá]fica )?de )?([fghpq])(?:\s*\(\s*x\s*\))?$/i,
    /^describe la transformaci[oó]n de ([fghpq])(?:\s*\(\s*x\s*\))? a ([fghpq])(?:\s*\(\s*x\s*\))?$/i
  ];
  var FN_DEF = /^([fghpq])\s*\(\s*x\s*\)\s*=\s*([^=<>]+)$/i;
  var FN_POINT = /^([fghpq])\s*\(\s*([^()a-z]+?)\s*\)\s*=\s*([^=<>a-z]+)$/i;
  var FN_LEAD = /^(?:and|y|then|entonces|also|tambi[eé]n|if|si|let|sea|given|dado que|dada|dado|suppose|supon que|where|donde)\s+/i;
  function fnClauses(raw) {
    var t = String(raw).replace(/[¿¡]/g, ' ').trim();
    // "Evaluate f(3) for f(x) = 2x + 1", "Find f(−2) if f(x) = …", "Halla f(3) si f(x) = …": the question, then the rule
    t = t.replace(/^((?:find|evaluate|calculate|compute|what is|write|simplify|halla|encuentra|calcula|eval[uú]a|cu[aá]l es|escribe|simplifica)\s+[fghpq]\s*\([^()]*\))\s*,?\s*(?:for|if|when|given|where|para|si|cuando|dado que|donde)\s+(?=[fghpq]\s*\(\s*x\s*\)\s*=)/i, '$1. ');
    // the graph question first, the rules after: "¿Cómo se compara la gráfica de g con la de f si f(x) = … y g(x) = …?"
    t = t.replace(/^((?:how|describe|c[oó]mo|en qu[eé])\b[^?.]*?)\s+(?:if|when|where|given|si|cuando|donde|dado que)\s+(?=[fghpq]\s*\(\s*x\s*\)\s*=)/i, '$1. ');
    var parts = t.split(/\.(?=\s|$)|;|\?|:(?=\s)/), out = [];
    parts.forEach(function (p) {
      p.split(/,\s*(?=(?:and\s+|y\s+|then\s+|entonces\s+)?(?:find|halla|encuentra|write|escribe|evaluate|eval[uú]a|calcula|calculate|what|cu[aá]l|how|c[oó]mo|solve|resuelve|if|si|let|sea|describe|simplify|simplifica)\b)|\s+(?:and|y)\s+(?=[fghpq]\s*\()|,\s*(?=[fghpq]\s*\()/i)
        .forEach(function (c) {
          c = c.trim();
          for (var g = 0; g < 3 && FN_LEAD.test(c); g++) c = c.replace(FN_LEAD, '').trim();
          if (c) out.push(c);
        });
    });
    return out;
  }

  function readFunc(raw) {
    var text0 = String(raw == null ? '' : raw).trim();
    if (!/[fghpq]\s*\(\s*x\s*\)/i.test(text0)) return null;
    var clauses = fnClauses(text0), F = { defs: {}, points: {}, named: {} }, ask = null, i, m;
    for (i = 0; i < clauses.length; i++) {
      var c = clauses[i], hit = null;
      if ((m = FN_DEF.exec(c))) {
        var nm = m[1].toLowerCase();
        if (F.defs[nm]) return null;
        F.defs[nm] = { raw: m[2].trim() }; continue;
      }
      if ((m = FN_POINT.exec(c))) {
        var at = fnNumber(m[2]), val = fnNumber(m[3]);
        if (!at || !val) return null;
        var pn = m[1].toLowerCase();
        (F.points[pn] = F.points[pn] || []).push({ at: at.value, text: val.text, value: val.value, atText: at.text });
        continue;
      }
      if ((m = FN_ASK_EVAL.exec(c)) && fnNumber(m[2])) hit = { mode: 'evaluate', name: m[1].toLowerCase(), arg: fnNumber(m[2]) };
      else if ((m = FN_ASK_SOLVE.exec(c)) && fnNumber(m[2])) hit = { mode: 'solve', name: m[1].toLowerCase(), value: fnNumber(m[2]) };
      else if ((m = FN_ASK_WRITE.exec(c))) hit = { mode: 'write', name: m[1].toLowerCase() };
      else if ((m = FN_ASK_K.exec(c))) hit = { mode: 'findk', letter: m[1].toLowerCase() };
      else {
        for (var q = 0; q < FN_ASK_CMP.length && !hit; q++) if ((m = FN_ASK_CMP[q].exec(c))) hit = { mode: 'compare', name: m[1].toLowerCase(), base: m[2].toLowerCase() };
      }
      if (!hit || ask) return null;
      ask = hit;
    }
    if (!ask) return null;
    var names = Object.keys(F.defs);
    if (!names.length) return null;
    names.forEach(function (n) { F.named[n] = true; });
    if (ask.base) F.named[ask.base] = true;
    var P = { ok: true, kind: 'func', mode: ask.mode, raw: text0, funcs: F, ask: ask, variable: 'x', inner: null, innerRaw: null };
    var r0, inner, gdef;
    if (ask.mode === 'evaluate') {
      if (!F.defs[ask.name]) return null;
      var fb = fnResolve(F.defs[ask.name].raw, F, 0);
      if (fb === null || parseExpr(normalize(fb)).error) return null;
      var bodyN = normalize(fb);
      inner = analyzeProblem('Evaluate ' + bodyN + ' for x = ' + ask.arg.text);
      if (!inner.ok || inner.kind !== 'expr') {
        r0 = fnCall(ask.name, ask.arg.text, F, 0);
        inner = r0 === null ? inner : analyzeProblem('Simplify ' + r0);
      }
      // a value that does not exist (f(0) for 1/x, f(−4) for √x) is not read: there is no answer to check against
      if (!inner.ok || inner.kind !== 'expr' || !inner.numeric || !inner.answerText) return null;
      P.answerText = ask.name + '(' + ask.arg.text + ') = ' + inner.answerText;
      P.doneKey = 'done-func-value';
    } else if (ask.mode === 'solve') {
      if (!F.defs[ask.name]) return null;
      r0 = fnCall(ask.name, 'x', F, 0);
      if (r0 === null) return null;
      inner = analyzeProblem('Solve ' + unwrapParens(r0) + ' = ' + ask.value.text);
      if (!inner.ok || inner.kind !== 'statement' || inner.variable !== 'x') return null;
      P.answerText = inner.answerText;
    } else if (ask.mode === 'write') {
      gdef = F.defs[ask.name];
      if (!gdef || !fnShape(gdef.raw, F)) return null;   // the rule must be written from another function
      r0 = fnCall(ask.name, 'x', F, 0);
      if (r0 === null) return null;
      inner = analyzeProblem('Simplify ' + unwrapParens(r0));
      if (!inner.ok || inner.kind !== 'expr' || inner.variable !== 'x' || inner.numeric || !inner.answerText) return null;
      P.shape = fnShape(gdef.raw, F);
      P.answerText = ask.name + '(x) = ' + inner.answerText;
      P.doneKey = 'done-func-rule';
    } else if (ask.mode === 'findk') {
      // the function whose rule has the letter, and one given value of it
      var withK = names.filter(function (n) { return new RegExp('(^|[^a-z])' + ask.letter + '(?![a-z])', 'i').test(fnPlain(F.defs[n].raw).replace(/sqrt/g, '')); });
      if (withK.length !== 1 || !(F.points[withK[0]] || []).length) return null;
      var gk = withK[0], pt = F.points[gk][0];
      gdef = F.defs[gk];
      var Fnp = { defs: F.defs, points: {}, named: F.named };   // the rule itself, not the given value
      Object.keys(F.points).forEach(function (n) { if (n !== gk) Fnp.points[n] = F.points[n]; });
      r0 = fnCall(gk, pt.atText, Fnp, 0);
      if (r0 === null) return null;
      inner = analyzeProblem('Solve ' + unwrapParens(r0) + ' = ' + pt.text);
      if (!inner.ok || inner.kind !== 'statement' || inner.variable !== ask.letter) return null;
      P.variable = ask.letter;
      P.shape = fnShape(gdef.raw, F);
      P.answerText = inner.answerText;
    } else {
      gdef = F.defs[ask.name];
      if (!gdef || ask.name === ask.base) return null;
      var sh = fnShape(gdef.raw, F), eff = sh && sh.from === ask.base ? fnEffect(sh) : null;
      if (!eff) return null;
      P.shape = sh; P.effect = eff;
      P.answerText = fnEffectText(eff, 'en');
      P.answerTextEs = fnEffectText(eff, 'es');   // the page shows the phrase in Spanish ("izquierda 4")
      P.body = P.normalized = fnPlain(gdef.raw);
      P.verb = 'describe'; P.topic = 'function'; P.variable = null;
      P.doneKey = 'done-func-compare';
      return P;
    }
    P.inner = inner; P.innerRaw = inner.raw;
    P.body = inner.body; P.normalized = inner.normalized;
    P.verb = inner.verb; P.topic = inner.topic;
    if (inner.numeric) P.numeric = true;
    if (inner.set) P.set = inner.set;
    if (inner.exact) P.exact = inner.exact;
    if (inner.nonPoly) P.nonPoly = true;
    return P;
  }

  // one written line → what the plain problem gets: { side: true } | { parts: [texts] } | { falseNumber: true }
  function fnLineParts(P, raw) {
    var F = P.funcs, ask = P.ask, t = String(raw == null ? '' : raw).trim();
    var hasCall = new RegExp('(^|[^a-z])[' + FN_NAMES + ']\\s*\\(', 'i').test(t);
    // a rule of the problem copied out (f(x) = 2x + 1): a side line
    var md = FN_DEF.exec(t);
    if (md) {
      var nm = md[1].toLowerCase(), asked = ask.mode === 'write' && nm === ask.name;
      if (F.defs[nm] && !asked) {
        var a = fnResolve(F.defs[nm].raw, F, 0), b = fnResolve(md[2], F, 0);
        if (a !== null && b !== null && fnSame(a, b)) return { side: true };
      }
    }
    if (ask.mode === 'evaluate' || ask.mode === 'write') {
      var pieces = t.split('='), out = [];
      if (pieces.length > 1 && !/[<>≤≥]/.test(t)) {
        var lead = /^\s*([a-z])\s*\(\s*([^()]*)\s*\)\s*$/i.exec(pieces[0]);
        if (lead && lead[1].toLowerCase() === ask.name) {
          var same = ask.mode === 'write' ? /^\s*x\s*$/i.test(lead[2]) : (function () { var v = fnNumber(lead[2]); return !!v && near(v.value, ask.arg.value, 1e-12); })();
          if (same) pieces = pieces.slice(1);
        }
        // a label that is no call of the problem ("y = 3.5(6) + 10", "a_6 = 31") in front of number-only work
        else if (!lead && ask.mode === 'evaluate' && pieces.length === 2 && numberLabel(t, P.variable)) {
          // the label on the left drops the left piece; on the right ("2(3) + 10 = y", Simplify review K02) the right
          // piece, and never a call of the problem's functions, which is the claim itself (7 = f(3) stays false)
          if (NUMBER_LABEL.test(t)) pieces = pieces.slice(1);
          else if (!new RegExp('^\\s*[' + FN_NAMES + ']\\s*\\(', 'i').test(pieces[1])) pieces = pieces.slice(0, 1);
        }
        for (var i = 0; i < pieces.length; i++) {
          if (!pieces[i].trim()) return { parts: [t] };   // "f(3) =": the engine names the empty side
          var r = fnResolve(pieces[i], F, 0);
          out.push(r === null ? pieces[i] : r);
        }
        return { parts: out };
      }
      var r1 = fnResolve(t, F, 0);
      return { parts: [r1 === null ? t : r1] };
    }
    // solve and find k: one statement, with a given value (g(0) = 6) used as that number
    var rs = fnResolve(t, F, 0);
    if (rs === null) rs = t;
    if (hasCall) {
      var L = parseLine(rs);
      if (!L.error && L.kind === 'statement' && !L.special && L.vars.length === 0 && L.parts.length === 1) return stmtTruth(L, 0) ? { side: true } : { falseNumber: true };
    }
    return { parts: [rs] };
  }
  // the resolved text of the last part of a line (for "What's next?"), or null
  function funcLine(P, raw) {
    if (!P || P.kind !== 'func' || !P.inner) return null;
    var lp = fnLineParts(P, raw);
    return lp.parts && lp.parts.length ? normalize(lp.parts[lp.parts.length - 1]) : null;
  }
  // shift-direction: for g(x) = f(x ± c), a part equal to f(x ∓ c), written with the shift (x ∓ c) or as the first line.
  // A first line that only matches by value is not tagged when the plain problem names the slip distribute-negative:
  // for a rule like 36 − 2x, distributing −2 over (x − 2) with the sign slipped gives f(x + 2) too, and the student
  // shifted the right way (the same line with the parentheses written first is named distribute-negative as well).
  function fnShiftSlip(P, partText, first, innerTags) {
    var sh = P.shape;
    if (!sh || sh.kind !== 'horizontal' || !sh.k || P.mode !== 'write') return false;
    var wrong = fnCall(sh.from, 'x - (' + fmtNum(sh.k) + ')', P.funcs, 0);
    if (wrong === null || !fnSame(partText, wrong)) return false;
    var c = Math.abs(sh.k), shown = new RegExp('\\(\\s*x\\s*' + (sh.k > 0 ? '-' : '\\+') + '\\s*' + escRe(fmtNum(c)) + '\\s*\\)');
    if (shown.test(normalize(partText))) return true;
    return first && (innerTags || []).indexOf('distribute-negative') < 0;
  }
  var FN_PUBLIC_FACTS = ['previousSimplified', 'lineSimplified', 'substitution', 'lineSolution', 'correctSolution', 'excludedValues'];

  function checkFunc(P, lineTexts, opts) {
    if (P.mode === 'compare') return checkFuncCompare(P, lineTexts);
    var plan = [], inner = [], owner = [], stop = -1, nonEmpty = 0;
    for (var i = 0; i < lineTexts.length; i++) {
      var raw = lineTexts[i];
      if (!normalize(raw)) { plan.push({ empty: true }); continue; }
      nonEmpty++;
      if (stop >= 0) { plan.push({ after: true }); continue; }
      var lp = fnLineParts(P, raw);
      if (lp.parts) {
        var idx = [];
        lp.parts.forEach(function (p) { idx.push(inner.length); inner.push(p); owner.push(i); });
        plan.push({ idx: idx, parts: lp.parts });
      } else {
        plan.push(lp);
        if (lp.falseNumber) stop = i;
      }
    }
    var R = inner.length ? check(P.innerRaw, inner, opts) : null;
    var lines = [], firstWrong = -1, firstUnreadable = -1, lastOkIndex = -1, stopped = false, firstCounted = true;
    for (i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' }, pl = plan[i];
      lines.push(r);
      if (pl.empty) { r.status = 'empty'; continue; }
      r.normalized = normalize(lineTexts[i]);
      if (stopped) continue;
      if (pl.side) { r.status = 'side'; r.note = 'side calculation'; continue; }
      if (pl.falseNumber) {
        r.status = 'wrong'; r.reason = 'false-arithmetic'; r.prevIndex = lastOkIndex;
        r.diag = { tags: [], facts: {} };
        firstWrong = i; stopped = true; continue;
      }
      var bad = null, last = null;
      for (var k = 0; k < pl.idx.length; k++) {
        var sl = R.lines[pl.idx[k]];
        if (sl.status === 'wrong' || sl.status === 'unreadable') { bad = sl; break; }
        if (sl.status === 'ok') last = sl;
        else if (sl.status === 'unchecked') break;
      }
      if (bad) {
        r.status = bad.status; r.reason = bad.reason;
        if (bad.message) { r.message = bad.message; r.messageKey = bad.messageKey; r.messageParams = bad.messageParams; }
        if (bad.solution) r.solution = bad.solution;
        if (bad.simplified) r.simplified = bad.simplified;
        if (bad.status === 'wrong') {
          r.prevIndex = lastOkIndex;
          var facts = {}, bf = (bad.diag && bad.diag.facts) || {};
          FN_PUBLIC_FACTS.forEach(function (f) { if (f in bf) facts[f] = bf[f]; });
          var tags = ((bad.diag && bad.diag.tags) || []).slice();
          if (fnShiftSlip(P, inner[bad.index], firstCounted && bad.index === pl.idx[0], tags)) tags.unshift('shift-direction');
          r.diag = { tags: tags, facts: facts };
          firstWrong = i;
        } else firstUnreadable = i;
        stopped = true; continue;
      }
      if (last && last.index === pl.idx[pl.idx.length - 1]) {
        r.status = 'ok'; r.prevIndex = lastOkIndex; lastOkIndex = i; firstCounted = false;
        if (last.solution) r.solution = last.solution;
        if (last.simplified) r.simplified = last.simplified;
      }
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (lastOkIndex < 0) state = nonEmpty ? 'no-steps' : 'empty';
    else { state = R.state; if (R.message) msg = { message: R.message, messageKey: R.messageKey, messageParams: R.messageParams }; }
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable, lastOkIndex: lastOkIndex, state: state,
      message: msg ? msg.message : null, messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1
    };
  }

  // another phrase for the same graph: when the problem gives f's rule, a change that makes the same g (for a line,
  // "left 2" is the same graph as "up 4" for f(x) = 2x)
  function fnSameGraph(P, got) {
    var F = P.funcs, base = P.ask.base;
    if (!F.defs[base]) return false;
    var g = fnCall(P.ask.name, 'x', F, 0), b = fnCall(base, 'x', F, 0);
    return g !== null && b !== null && fnSame(g, fnEffectRule(got, b));
  }
  function checkFuncCompare(P, lineTexts) {
    var lines = [], firstWrong = -1, firstUnreadable = -1, lastOkIndex = -1, stopped = false, nonEmpty = 0, want = P.effect;
    for (var i = 0; i < lineTexts.length; i++) {
      var r = { index: i, raw: lineTexts[i], status: 'unchecked' };
      lines.push(r);
      if (!normalize(lineTexts[i])) { r.status = 'empty'; continue; }
      nonEmpty++;
      r.normalized = fnPlain(lineTexts[i]);
      if (stopped) continue;
      var got = fnPhrase(lineTexts[i]);
      if (!got) {
        r.status = 'unreadable'; r.reason = 'func-phrase'; withMsg(r, 'err-func-phrase');
        firstUnreadable = i; stopped = true; continue;
      }
      r.normalized = fnEffectText(got, 'en');
      if (!got.axisSwap && ((got.dir === want.dir && near(got.value, want.value, 1e-9)) || fnSameGraph(P, got))) { r.status = 'ok'; r.prevIndex = lastOkIndex; lastOkIndex = i; continue; }
      var pair = got.dir + '/' + want.dir, tags = [];
      if (got.axisSwap) tags.push('shift-axis-swap');
      else if (near(got.value, want.value, 1e-9)) {
        if (pair === 'left/right' || pair === 'right/left') tags.push('shift-direction');
        else if (pair === 'up/down' || pair === 'down/up') tags.push('sign');
      }
      r.status = 'wrong'; r.reason = 'not-equivalent'; r.prevIndex = lastOkIndex;
      r.diag = { tags: tags, facts: {} };
      firstWrong = i; stopped = true;
    }
    var state = firstWrong >= 0 ? 'wrong' : firstUnreadable >= 0 ? 'unreadable' : lastOkIndex >= 0 ? 'complete' : (nonEmpty ? 'no-steps' : 'empty');
    return { ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable, lastOkIndex: lastOkIndex, state: state, message: null, messageKey: null, messageParams: null, modelIndex: -1 };
  }

  // the leak guard for a function problem: the plain problem's answer (the value, the solutions, g(x)'s simplified
  // rule), and for a compare problem the direction word said without its opposite, or next to the number
  function funcLeak(text, P, opts) {
    if (P.inner) {
      var li = leakCheck(text, P.inner, opts);
      if (li) return li;
      if (P.mode === 'write') {
        var compact = looseText(text).replace(/\s+/g, '').replace(/\*/g, ''), ans = normalize(P.inner.answerText).replace(/\s+/g, '').replace(/\*/g, '');
        if (ans.length >= 2 && compact.indexOf(ans) >= 0) return { form: P.inner.answerText };
        // the rule in another order ("q(x) = 5 + 2x" for 2x + 5): a piece of the text (between "=" signs, commas or
        // sentence ends, the words taken out) that is a finished expression in x with the answer's value
        var ansEx = parseExpr(normalize(P.inner.answerText)), segs = String(text).split(/=|[,;:?!\n]|\.(?!\d)/);
        for (var sg = 0; !ansEx.error && sg < segs.length; sg++) {
          var c = normalize(segs[sg].replace(/(^|[^a-záéíóúñü])[a-záéíóúñü]{2,}(?=[^a-záéíóúñü]|$)/gi, '$1 '));
          if (!c) continue;
          var ex = parseExpr(c);
          if (ex.error || ex.vars.length !== 1 || ex.vars[0] !== 'x') continue;
          if (sameExpr(ex, ansEx) && isSimplified(ex.node, 'x')) return { form: ex.text };
        }
      }
      return null;
    }
    if (!P.effect) return null;
    var t = ' ' + fnPlain(text).replace(/[^a-z0-9./\s-]/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ') + ' ';
    var own = FN_DIR_WORDS[P.effect.dir], opp = { up: 'down', down: 'up', left: 'right', right: 'left', stretch: 'compress', compress: 'stretch' }[P.effect.dir];
    var has = function (list) { for (var w = 0; w < list.length; w++) if (t.indexOf(' ' + list[w] + ' ') >= 0) return list[w]; return null; };
    var said = has(own);
    if (!said) return null;
    if (!has(FN_DIR_WORDS[opp])) return { form: said };
    var vf = numberForms(P.effect.value);
    for (var f = 0; f < vf.length; f++) {
      var near1 = new RegExp('(?:^|\\s)' + escRe(said) + '(?:\\s+(?:by|por|a|factor|of|de|un|unidades|units?))*\\s+' + escRe(vf[f]) + '(?![0-9])');
      var near2 = new RegExp('(?:^|\\s)' + escRe(vf[f]) + '(?:\\s+(?:units?|unidades?|hacia|to the|a la))*\\s+' + escRe(said) + '(?:\\s|$)');
      if (near1.test(t) || near2.test(t)) return { form: said + ' ' + vf[f] };
    }
    return null;
  }


  // ---- graphs (extension 6, Part 4) ----
  // A graph problem (kind 'graph') asks for a graph or asks what a graph shows. Every answer is a typed line; a later
  // page part (a keyboard / mouse grid) only writes these same lines. P.graph.mode is one of:
  //   plot     "Plot the point (2, 3)." / "Plot the points of y = 2x − 1 for x = 0, 1 and 2." / "Plot the points in the
  //            table x: 1, 2; y: 4, 5." / "Plot the point that is 3 units to the right of the origin and 2 units down." /
  //            "Plot −2.5 on a number line." (ES "Ubica …", "… en una recta numérica"). Lines: points "(2, 3)", several
  //            "(2, 3), (−1, 4)"; on a number line a number, "x = −2.5" or "point at −2.5" / "punto en −2.5".
  //   line     "Graph y = 2x + 1." / "Graph 2x − y = −1." / "Graph x = 3." / "Graph the line through (1, 2) with slope 3." /
  //            "Graph the line with slope 2 and y-intercept 1." Lines: points on the line, an equation of the line in any
  //            form, "through (0, 1) and (1, 3)" / "pasa por (0, 1) y (1, 3)", "slope 2" / "m = 2". Two points finish; an
  //            equation finishes only when the problem gave the line another way (a slope and a point).
  //   numline  "Graph x ≥ −2 on a number line." / "Graph the solution of 2x + 1 < 7 on a number line." Lines: "open circle
  //            at 3, shaded left" / "closed dot at −2, shaded right" (ES "círculo abierto en 3, sombreado a la izquierda",
  //            "punto cerrado en −2, sombreado a la derecha"), or the inequality "x ≥ −2" (it finishes unless it is the
  //            problem's own inequality), and the algebra steps before it.
  //   ineq     "Graph y > 2x − 1." / "Graph 2x + y ≤ 4." / "Graph the system y > x + 1 and y ≤ −2x + 4." Lines: "dashed line
  //            y = 2x − 1, shaded above" / "solid line …, shaded below" / "… shaded left | right" / "… shaded the side with
  //            (0, 0)" (ES "línea discontinua | punteada | continua | sólida …, sombreado arriba | abajo | a la izquierda |
  //            a la derecha | del lado de (0, 0)"), one part per inequality joined by ";". Dashed or solid comes from the
  //            sign; the side is judged by a test point. Also the inequality solved for y, "(0, 0) is in the solution".
  //   cross    "Graph y = x + 1 and y = −x + 5. Where do the lines cross?" (the point) / "Use the graphs of f(x) = … and
  //            g(x) = … to solve f(x) = g(x)." / "The table shows f and g. x: …; f(x): …; g(x): …. For what x is f(x) =
  //            g(x)?" (the x). Lines: points on either graph, the crossing "(2, 3)" or "x = 2, y = 3", "x = 2", values
  //            "f(2) = 3".
  //   curve    "Graph f(x) = |x − 2| + 1." / "Graph y = x² − 4x + 3. Label the vertex, the zeros and the y-intercept." /
  //            "Graph f(x) = x + 1 for x < 2 and f(x) = 7 − x for x ≥ 2." / "Graph y = 2^x." Lines: points on the graph
  //            (exact membership), labeled points "vertex (2, −1)", "zeros (1, 0), (3, 0)", "y-intercept (0, 3)",
  //            "axis of symmetry x = 2", "asymptote y = 0", dots "open dot at (2, 3)" / "closed dot at (2, 5)" (ES "vértice",
  //            "ceros", "intercepto con el eje y", "eje de simetría", "asíntota", "punto abierto | cerrado en"), parts
  //            joined by ";". The key points each kind needs and how many points in all: the `graph.curve` section of
  //            src/steps-config.js.
  //   read     "The graph of f is the parabola y = x² − 2x − 8. Where is f positive?" / "The graph shows the line through
  //            (−1, 2) and (3, 10). What is its slope?" / "The graph of f is the segment from (−2, 1) to (3, 6), with closed
  //            dots at both ends. State the domain and range." Lines: a value, points, "x = −2 and x = 4", a set in
  //            inequality or interval notation ("x > 2", "−2 ≤ x ≤ 3", "x < −2 or x > 4", "(−∞, 3]", "{1, 2, 3}",
  //            "all real numbers" / "todos los números reales"), labeled ("domain: …; range: …").
  //   compare  two functions shown different ways (a rule, a table, a graph in words) and "Which function has the greater
  //            y-intercept | rate of change | value at x = 4 | maximum?" (a name: "g", "g has the greater y-intercept")
  //            or "How much greater …?" (a number). Lines: values "f(0) = 2", the arithmetic, the answer.
  //   choose   "Which graph shows y = 3x + 2? A: the line through (0, 2) and (1, 5). B: … C: …" Line: the letter.
  //   move     "The point (2, −3) moves 5 units to the left and 4 units up. Where does it land?" (a point) / "The graph of
  //            y = |x| moves to y = |x − 2| + 3. Describe the move." ("right 2, up 3" / "derecha 2, arriba 3").
  // The engine decides every line exactly (a point is on a graph when its rule gives exactly that y). A choose problem,
  // and a compare problem whose answer is a name, is marked guessAs 'graph-choose' / 'graph-compare': the check-up and
  // the unlock check never ask it (src/tree-config.js guessKinds). For read, compare, choose and graph-cross problems
  // P.graph.draw is a plain-data picture of what the problem shows ({ window, fns, points, table, options }), never the
  // answer; the problem text itself says the same in words. readGraph runs early in analyzeProblem and leaves to the
  // other readers "Is it a function?" (classify), function notation (func), data plots (data) and equations to solve.
  var GR_SKIP = 0;   // > 0 while analyzeProblem reads a "Graph …" problem the graph reader refused with the other readers
  function grConfig() {
    var c = null;
    try { c = typeof getStepsConfig === 'function' ? getStepsConfig() : null; } catch (e) { c = null; }
    return c && c.graph ? c.graph : null;
  }
  MESSAGES['problem-graph'] = 'I can’t read this graph problem. Try one like “Graph y = 2x + 1” or “Plot the point (2, 3)”.';
  MESSAGES['problem-graph-config'] = 'This page can’t check graph problems.';
  // a line that can't be read: what a line of this mode looks like, with letters in place of numbers (never an answer)
  MESSAGES['err-graph-line-plot'] = 'Write each point as (x, y), like a point on a grid, or a number for a number line.';
  MESSAGES['err-graph-line-line'] = 'Write a point as (x, y), the line’s equation, or “through (a, b) and (c, d)”.';
  MESSAGES['err-graph-line-numline'] = 'Say what goes at the boundary and which way to shade. For example, “open circle at a, shaded left” or “closed dot at a, shaded right”.';
  MESSAGES['err-graph-line-ineq'] = 'Describe each boundary, like “dashed line y = mx + b, shaded above” or “solid line …, shaded below”.';
  MESSAGES['err-graph-line-cross'] = 'Write a point as (x, y), or the x-value as x = and a number.';
  MESSAGES['err-graph-line-curve'] = 'Write points as (x, y), or a labeled point like “vertex (h, k)”.';
  MESSAGES['err-graph-line-read'] = 'Write your answer with a label, like “domain: a ≤ x ≤ b” or “y-intercept: (0, b)”.';
  MESSAGES['err-graph-line-compare'] = 'Write the name of the function, f or g, or a number.';
  MESSAGES['err-graph-line-choose'] = 'Write the letter of the graph: A, B or C.';
  MESSAGES['gr-why-point'] = 'Line {n} has a point that is not on the graph. Put its x into the rule and check the y.';
  MESSAGES['gr-why-target'] = 'Line {n} has a point the problem does not ask for. Check each number again.';
  MESSAGES['gr-why-line'] = 'Line {n} gives a line that is not the line in the problem. Check the slope and where it crosses the y-axis.';
  MESSAGES['gr-why-boundary'] = 'Line {n} has a boundary line that does not fit. Check the sign: < and > give one kind of line, ≤ and ≥ the other.';
  MESSAGES['gr-why-side'] = 'Line {n} shades a side that does not fit. Test a point, like (0, 0), in the inequality.';
  MESSAGES['gr-why-label'] = 'Line {n} names a point that is on the graph, but it is not the point the label says.';
  MESSAGES['gr-why-dot'] = 'Line {n} has a dot that does not fit. Is that end point part of the graph or not?';
  MESSAGES['gr-why-set'] = 'Line {n} gives a set of numbers that does not fit the graph. Check the end points and which way it goes.';
  MESSAGES['gr-why-value'] = 'Line {n} gives a number that does not fit the graph. Look again at what the problem asks for.';
  MESSAGES['gr-why-cross'] = 'Line {n} has a point that is not on either graph. Check it in both rules.';
  MESSAGES['gr-why-pick'] = 'Line {n} picks an answer that does not fit. Compare the two again, feature by feature.';
  MESSAGES['gr-why-move'] = 'Line {n} does not match the move. Check which way each number goes.';
  MESSAGES['gr-why-solve'] = 'Line {n} has an equation whose answer does not fit the graph. Check that step again.';
  MESSAGES['gr-why-rule'] = 'Line {n} has a rule that does not match the graph in the problem. Check that step again.';
  MESSAGES['gr-why-count'] = 'Line {n} says how often the graphs meet, but that does not fit. Compare the two rules again.';
  MESSAGES['fin-graph-points'] = 'Every line so far is fine. Keep going until you give every point the problem asks for.';
  MESSAGES['fin-graph-line'] = 'Every line so far is fine. Now give two points on the line, each written as (x, y).';
  MESSAGES['fin-graph-numline'] = 'Every line so far is fine. Now say what goes at the boundary (an open or closed circle) and which way to shade.';
  MESSAGES['fin-graph-ineq'] = 'Every line so far is fine. For each inequality, say dashed or solid and which side to shade.';
  MESSAGES['fin-graph-cross'] = 'Every line so far is fine. Keep going until you find where the graphs meet.';
  MESSAGES['fin-graph-x'] = 'Every line so far is fine. Now give the x-value where they meet, written as x = and a number.';
  MESSAGES['fin-graph-curve'] = 'Every line so far is fine. Keep going until you give the key points and enough points to draw it.';
  MESSAGES['fin-graph-read'] = 'Every line so far is fine. Keep going until you answer every part of the question.';
  MESSAGES['fin-graph-number'] = 'Every line so far is fine. Work it down to one simple number.';
  MESSAGES['fin-graph-pick'] = 'Every line so far is fine. Now write your answer.';
  MESSAGES['fin-graph-move'] = 'Every line so far is fine. Keep going until the whole move is done.';
  MESSAGES['fin-graph-count'] = 'Every line so far is fine. Keep going until you can say if the graphs meet.';

  // ---- text and numbers
  // lower case, accents off, the dashes and inequality signs as plain text, spaces collapsed (same length is not kept)
  function grFlat(s) {
    return stripAccents(String(s == null ? '' : s).replace(DASH_RE, '-').replace(/[≤⩽]/g, '<=').replace(/[≥⩾]/g, '>=').replace(/≠/g, '!=')
      .toLowerCase()).replace(/[¿¡]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // |…| → abs(…): a bar opens after the start, an operator, "(" or "=", and closes otherwise
  function grBars(s) { return barsCore(s).t; }
  // |…| -> abs(…): a bar opens after the start, an operator, "(" or "=" and closes otherwise. src[k] is the index of
  // the typed character that output character k comes from (every piece of "abs(" from its bar), for normalizeMap.
  function barsCore(s) {
    s = String(s == null ? '' : s);
    var out = '', src = [], depth = 0, k;
    if (s.indexOf('|') < 0) { for (k = 0; k < s.length; k++) src.push(k); return { t: s, src: src }; }
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i), piece;
      if (ch !== '|') piece = ch;
      else {
        var before = out.replace(/\s+$/, ''), last = before.charAt(before.length - 1);
        var opens = depth === 0 || !before || /[+\-−*\/^(=<>,·×÷]/.test(last);
        if (opens && !(depth > 0 && /[\w)\]]/.test(last))) { piece = (before && /[\w)\]]/.test(last) ? '*' : '') + 'abs('; depth++; } else { piece = ')'; depth--; }
      }
      out += piece;
      for (k = 0; k < piece.length; k++) src.push(i);
    }
    return { t: out, src: src };
  }
  function mapBars(st) {
    var b = barsCore(st.t), nf = [], nt = [];
    for (var k = 0; k < b.src.length; k++) { nf.push(st.from[b.src[k]]); nt.push(st.to[b.src[k]]); }
    return { t: b.t, from: nf, to: nt };
  }
  // a number written with no letter ("−3", "1/2", "2.5", "√2"), or null
  function grNum(text) {
    var t = String(text == null ? '' : text).trim();
    if (!t || /[a-wyz]/i.test(t.replace(/sqrt|√/g, ''))) return null;
    if (/x/i.test(t)) return null;
    var v = fnNumber(grBars(t));
    return v && isFinite(v.value) ? v : null;
  }
  function grFmtPt(p) { return '(' + (p.xt || fmtNum(p.x)) + ', ' + (p.yt || fmtNum(p.y)) + ')'; }
  // a problem that asks to round ("Round to the nearest tenth."): while checkGraph judges its lines, a student's number
  // within half of that place of the exact one is the same number (the owner's rounding rule); otherwise 0 (exact)
  var GR_TOL = 0;
  function grClose(a, b) { return near(a, b, 1e-9) || (GR_TOL > 0 && isFinite(a) && isFinite(b) && Math.abs(a - b) <= GR_TOL * (1 + 1e-9)); }
  function grSamePt(a, b) { return grClose(a.x, b.x) && grClose(a.y, b.y); }
  function grHasPt(list, p) { for (var i = 0; i < list.length; i++) if (grSamePt(list[i], p)) return true; return false; }
  // the points "(a, b)" in a text, in order: [{ x, y, start, end }]
  function grPoints(text) {
    var s = String(text == null ? '' : text).replace(/[−‒–—﹣－]/g, '-'), re = /\(\s*([^(),;\[\]]+?)\s*,\s*([^(),;\[\]]+?)\s*\)/g, m, out = [];
    while ((m = re.exec(s))) {
      var a = grNum(m[1]), b = grNum(m[2]);
      if (a && b) out.push({ x: a.value, y: b.value, start: m.index, end: m.index + m[0].length });
    }
    return out;
  }
  // a text split on a separator character outside parentheses and brackets
  function grSplitTop(s, seps) {
    var out = [], cur = '', depth = 0;
    s = String(s);
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
      if (depth === 0 && seps.indexOf(ch) >= 0) { out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    out.push(cur);
    return out.map(function (x) { return x.trim(); }).filter(function (x) { return x; });
  }
  // the words of a text taken out (abs and sqrt kept), so "dashed line y = 2x − 1" leaves "y = 2x − 1"
  function grMathOnly(s) {
    return String(s).replace(/(^|[^a-záéíóúñü])(?!abs\b|sqrt\b)[a-záéíóúñü]{2,}(?=[^a-záéíóúñü(]|$)/gi, '$1 ').replace(/[:]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // ---- sets of real numbers: a list of intervals { lo, hi, loIn, hiIn } (a point is lo = hi, both in)
  // two ends are the same number (±∞ only equal themselves; near() would call every number near ∞)
  function grEq(a, b) { return a === b || (isFinite(a) && isFinite(b) && near(a, b, 1e-12)); }
  function grIv(lo, hi, loIn, hiIn) { return { lo: lo, hi: hi, loIn: !!loIn && isFinite(lo), hiIn: !!hiIn && isFinite(hi) }; }
  function grSetNorm(parts) {
    var a = parts.filter(function (p) { return p && (p.lo < p.hi - 1e-12 || (grEq(p.lo, p.hi) && p.loIn && p.hiIn)); })
      .map(function (p) { return grIv(p.lo, p.hi, p.loIn, p.hiIn); })
      .sort(function (p, q) { return p.lo - q.lo || (q.loIn ? 1 : 0) - (p.loIn ? 1 : 0); });
    var out = [];
    a.forEach(function (p) {
      var last = out[out.length - 1];
      if (last && (p.lo < last.hi - 1e-12 || (grEq(p.lo, last.hi) && (p.loIn || last.hiIn)))) {
        if (p.hi > last.hi + 1e-12) { last.hi = p.hi; last.hiIn = p.hiIn; } else if (grEq(p.hi, last.hi)) last.hiIn = last.hiIn || p.hiIn;
        if (grEq(p.lo, last.lo) && p.loIn) last.loIn = true;
      } else out.push(grIv(p.lo, p.hi, p.loIn, p.hiIn));
    });
    return out;
  }
  function grEnd(a, b) { return (!isFinite(a) && !isFinite(b) && (a > 0) === (b > 0)) || (isFinite(a) && isFinite(b) && (grEq(a, b) || grClose(a, b))); }
  // ends: false ignores whether an end point is in (an increasing interval may be written either way)
  function grSetEq(A, B, ends) {
    if (A.length !== B.length) return false;
    for (var i = 0; i < A.length; i++) {
      if (!grEnd(A[i].lo, B[i].lo) || !grEnd(A[i].hi, B[i].hi)) return false;
      if (ends !== false && (A[i].loIn !== B[i].loIn || A[i].hiIn !== B[i].hiIn)) return false;
    }
    return true;
  }
  function grInSet(S, v) {
    for (var i = 0; i < S.length; i++) {
      var p = S[i], lo = v > p.lo + 1e-12 || (p.loIn && grEq(v, p.lo)), hi = v < p.hi - 1e-12 || (p.hiIn && grEq(v, p.hi));
      if (lo && hi) return true;
    }
    return false;
  }
  var GR_ALL = [{ lo: -Infinity, hi: Infinity, loIn: false, hiIn: false }];
  function grIsAll(S) { return S.length === 1 && S[0].lo === -Infinity && S[0].hi === Infinity; }
  // a set in words or symbols: "−2 ≤ x ≤ 3", "x < −2 or x > 4", "(−∞, 3]", "{1, 2, 3}", "all real numbers"
  // F (optional): the function the set comes from, so an end that is an irrational zero is written exactly ("x > √5")
  function grSetText(S, letter, lang, F) {
    var v = letter || 'x', es = lang === 'es', nt = function (x) { return F ? grNumT(x, F) : fmtNum(x); };
    if (!S.length) return es ? 'ningún número' : 'no numbers';
    if (grIsAll(S)) return es ? 'todos los números reales' : 'all real numbers';
    if (S.every(function (p) { return grEq(p.lo, p.hi); })) return '{' + S.map(function (p) { return nt(p.lo); }).join(', ') + '}';
    return S.map(function (p) {
      if (grEq(p.lo, p.hi)) return v + ' = ' + nt(p.lo);
      if (p.lo === -Infinity) return v + (p.hiIn ? ' ≤ ' : ' < ') + nt(p.hi);
      if (p.hi === Infinity) return v + (p.loIn ? ' ≥ ' : ' > ') + nt(p.lo);
      return nt(p.lo) + (p.loIn ? ' ≤ ' : ' < ') + v + (p.hiIn ? ' ≤ ' : ' < ') + nt(p.hi);
    }).join(es ? ' o ' : ' or ');
  }
  function grIntervalText(S) {
    if (!S.length) return '∅';
    return S.map(function (p) { return (p.loIn ? '[' : '(') + (isFinite(p.lo) ? fmtNum(p.lo) : '−∞') + ', ' + (isFinite(p.hi) ? fmtNum(p.hi) : '∞') + (p.hiIn ? ']' : ')'); }).join(' ∪ ');
  }
  var GR_ALL_WORDS = /^(?:all real numbers|all reals|all the real numbers|every real number|any real number|all numbers|todos los (?:numeros )?reales|todos los numeros|cualquier numero real|r|ℝ)$/;
  var GR_INF = '(?:[-+]?\\s*(?:∞|inf(?:inity)?|infinito))';
  // a typed set → { set, letter } (letter: 'x', 'y' or null for interval notation and words), or null
  function grReadSet(raw) {
    var s = String(raw == null ? '' : raw).replace(/[−‒–—﹣－]/g, '-').replace(/≤|⩽/g, '<=').replace(/≥|⩾/g, '>=').trim();
    s = s.replace(/^\s*(?:the\s+|el\s+|la\s+)?(?:domain|range|dominio|rango|recorrido)?\s*(?:is|es|:|=)?\s*/i, '').replace(/[.;]\s*$/, '').trim();
    var flat = grFlat(s).replace(/\.$/, '');
    if (GR_ALL_WORDS.test(flat) || /^\(\s*-\s*(?:∞|inf(?:inity)?|infinito)\s*,\s*\+?\s*(?:∞|inf(?:inity)?|infinito)\s*\)$/.test(flat)) return { set: GR_ALL.slice(), letter: null };
    // set-builder "{x | x > 2}" → its condition
    var sb = /^\{\s*([a-z])\s*[|:]\s*(.+)\}$/.exec(s);
    if (sb) { var r0 = grReadSet(sb[2]); return r0 ? { set: r0.set, letter: r0.letter || sb[1].toLowerCase() } : null; }
    // a finite set "{1, 2, 3}"
    var fs = /^\{\s*([^{}]*)\}$/.exec(s);
    if (fs) {
      var vals = fs[1].split(/\s*[,;]\s*/).filter(Boolean).map(grNum);
      if (!vals.length || vals.some(function (v) { return !v; })) return null;
      return { set: grSetNorm(vals.map(function (v) { return grIv(v.value, v.value, true, true); })), letter: null };
    }
    var pieces = s.split(/\s*(?:∪|\bU\b|\bunion\b|\bor\b|\bo\b|\band\b|,(?=\s*[\[(]))\s*/i).filter(Boolean), parts = [], letter = null, i;
    for (i = 0; i < pieces.length; i++) {
      var pc = pieces[i].trim();
      // interval notation "[−2, 3)", "(−∞, 4]"
      var iv = new RegExp('^([\\[(])\\s*(' + GR_INF + '|[^,\\[\\]()]+?)\\s*,\\s*(' + GR_INF + '|[^,\\[\\]()]+?)\\s*([\\])])$', 'i').exec(pc);
      if (iv) {
        var lo = /∞|inf/i.test(iv[2]) ? (/^\s*\+/.test(iv[2]) ? NaN : -Infinity) : (grNum(iv[2]) || {}).value;
        var hi = /∞|inf/i.test(iv[3]) ? (/^\s*-/.test(iv[3]) ? NaN : Infinity) : (grNum(iv[3]) || {}).value;
        if (typeof lo !== 'number' || typeof hi !== 'number' || isNaN(lo) || isNaN(hi) || lo > hi) return null;
        parts.push(grIv(lo, hi, iv[1] === '[', iv[4] === ']'));
        continue;
      }
      // an inequality chain in one letter: "x > 2", "2 < x", "−2 <= x <= 3", "f(x) >= −4", "x = 3"
      var c = pc.replace(/\b([fghpq])\s*\(\s*x\s*\)/gi, 'y').replace(/\s+/g, '');
      var tok = c.split(/(<=|>=|<|>|=)/);
      if (tok.length < 3 || tok.length > 5 || tok.length % 2 === 0) return null;
      var at = -1, j;
      for (j = 0; j < tok.length; j += 2) if (/^[a-z]$/i.test(tok[j])) { if (at >= 0) return null; at = j; }
      if (at < 0) return null;
      var L = tok[at].toLowerCase();
      if (letter && letter !== L) return null;
      letter = L;
      var p = { lo: -Infinity, hi: Infinity, loIn: false, hiIn: false };
      for (j = 1; j < tok.length; j += 2) {
        var left = tok[j - 1], right = tok[j + 1], op = tok[j];
        var leftIsV = j - 1 === at, rightIsV = j + 1 === at;
        if (!leftIsV && !rightIsV) return null;
        var nv = grNum(leftIsV ? right : left);
        if (!nv) return null;
        // write it as "v op n"
        var o = leftIsV ? op : ({ '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' })[op];
        if (o === '=') { p.lo = p.hi = nv.value; p.loIn = p.hiIn = true; }
        else if (o === '>' || o === '>=') { p.lo = nv.value; p.loIn = o === '>='; }
        else { p.hi = nv.value; p.hiIn = o === '<='; }
      }
      if (p.lo > p.hi) return null;
      parts.push(grIv(p.lo, p.hi, p.loIn, p.hiIn));
    }
    if (!parts.length) return null;
    return { set: grSetNorm(parts), letter: letter };
  }

  // ---- functions: a rule in x (with |…|, √, powers), a piecewise rule, a table, points, a segment
  // F = { kind: 'linear' | 'const' | 'quadratic' | 'abs' | 'sqrt' | 'exp' | 'piecewise' | 'points' | 'other', rule, f(x) (NaN off
  //   its domain), dom (a set), pieces (piecewise: [{ rule, f, iv }]), pts (points), p (the kind's numbers: m, b; a, h, k; …) }
  function grRule(text) {
    var t = grBars(String(text == null ? '' : text).replace(/^\s*(?:y|[fghpq]\s*\(\s*x\s*\))\s*=\s*/i, ''));
    var ex = parseExpr(normalize(t));
    if (ex.error) return null;
    if (ex.vars.length > 1 || (ex.vars.length === 1 && ex.vars[0] !== 'x')) return null;
    return { ex: ex, text: ex.text, f: function (x) { var v = evalAt(ex, x); return typeof v === 'number' && isFinite(v) ? v : NaN; } };
  }
  function grInside(text, fn) {   // the linear rule inside abs( ) or sqrt( ): { p, q } for p·x + q, or null
    var m = new RegExp(fn + '\\(').exec(text);
    if (!m) return null;
    var j = m.index + m[0].length - 1, k = fnClose(text, j);
    if (k < 0) return null;
    var inner = grRule(text.slice(j + 1, k));
    if (!inner) return null;
    var q = inner.f(0), p = inner.f(1) - q;
    if (!near(inner.f(2), 2 * p + q, 1e-9) || near(p, 0, 1e-12)) return null;
    return { p: p, q: q };
  }
  function grFn(text, name) {
    var R = grRule(text);
    if (!R) return null;
    var f = R.f, t = R.text, F = { name: name || null, rule: t, f: f, dom: GR_ALL.slice(), p: {} };
    var poly = varInExponent(R.ex.node) || /abs\(|sqrt\(/.test(t) ? null : fitPoly(function (x) { return f(x); }, 2);
    if (poly) {
      if (poly.length <= 1) { F.kind = 'const'; F.p = { m: 0, b: poly[0] || 0 }; return F; }
      if (poly.length === 2) { F.kind = 'linear'; F.p = { m: poly[1], b: poly[0] }; return F; }
      var a = poly[2], b = poly[1], c = poly[0], h = -b / (2 * a);
      F.kind = 'quadratic'; F.p = { a: a, b: b, c: c, h: h, k: f(h) };
      return F;
    }
    var count = function (re) { return (t.match(re) || []).length; };
    if (count(/abs\(/g) === 1 && count(/sqrt\(/g) === 0) {
      var ia = grInside(t, 'abs');
      if (ia) {
        var hA = -ia.q / ia.p, kA = f(hA), aA = f(hA + 1) - kA;
        if (isFinite(kA) && near(f(hA - 1), kA + aA, 1e-9) && near(f(hA + 3), kA + 3 * aA, 1e-9) && !near(aA, 0, 1e-12)) { F.kind = 'abs'; F.p = { a: aA, h: hA, k: kA }; return F; }
      }
    }
    if (count(/sqrt\(/g) === 1 && count(/abs\(/g) === 0) {
      var is = grInside(t, 'sqrt');
      if (is) {
        var hS = -is.q / is.p, kS = f(hS), dir = is.p > 0 ? 1 : -1, u = 1 / Math.abs(is.p);
        var aS = f(hS + dir * u) - kS;
        if (isFinite(kS) && near(f(hS + 4 * dir * u) - kS, 2 * aS, 1e-9) && !near(aS, 0, 1e-12)) {
          F.kind = 'sqrt'; F.p = { a: aS, h: hS, k: kS, dir: dir, s: Math.abs(is.p) };
          F.dom = dir > 0 ? [grIv(hS, Infinity, true, false)] : [grIv(-Infinity, hS, false, true)];
          return F;
        }
      }
    }
    if (varInExponent(R.ex.node)) {
      var y0 = f(0), y1 = f(1), y2 = f(2), d1 = y1 - y0, d2 = y2 - y1;
      if (isFinite(y0) && !near(d1, 0, 1e-12)) {
        var base = d2 / d1, aE = d1 / (base - 1), kE = y0 - aE;
        if (base > 0 && !near(base, 1, 1e-9) && near(f(3), aE * Math.pow(base, 3) + kE, 1e-9) && near(f(-1), aE / base + kE, 1e-9)) { F.kind = 'exp'; F.p = { a: aE, b: base, k: kE }; return F; }
      }
    }
    F.kind = 'other';
    return F;
  }
  // a piecewise rule "x + 1 for x < 2 and 7 − x for x ≥ 2" (the pieces as { rule, cond } texts) → F, or null
  function grPiecewise(pieces, name) {
    var list = [], i;
    for (i = 0; i < pieces.length; i++) {
      var R = grRule(pieces[i].rule), S = grReadSet(pieces[i].cond);
      if (!R || !S || S.letter !== 'x' || S.set.length !== 1) return null;
      list.push({ rule: R.text, f: R.f, iv: S.set[0] });
    }
    // no two pieces share an input
    for (i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) {
      var A = list[i].iv, B = list[j].iv, lo = Math.max(A.lo, B.lo), hi = Math.min(A.hi, B.hi);
      if (lo < hi - 1e-12 || (near(lo, hi, 1e-12) && grInSet([A], lo) && grInSet([B], lo))) return null;
    }
    list.sort(function (p, q) { return p.iv.lo - q.iv.lo; });
    var F = { name: name || null, kind: 'piecewise', pieces: list, rule: list.map(function (p) { return p.rule + ' for ' + grSetText([p.iv], 'x', 'en'); }).join('; '), p: {} };
    F.f = function (x) { for (var k = 0; k < list.length; k++) if (grInSet([list[k].iv], x)) return list[k].f(x); return NaN; };
    F.dom = grSetNorm(list.map(function (p) { return p.iv; }));
    // every piece is a line or a number (a step function): kept simple, so every piece is drawn and read exactly
    for (i = 0; i < list.length; i++) {
      // five x-values spread over the piece's own inputs must lie on one line (|x| on x < 2 is not one, though it is near 1)
      var g = list[i].f, lo = list[i].iv.lo, hi = list[i].iv.hi, xs;
      if (isFinite(lo) && isFinite(hi)) xs = [0.1, 0.3, 0.5, 0.7, 0.9].map(function (t) { return lo + (hi - lo) * t; });
      else if (isFinite(hi)) xs = [0.5, 2, 5, 11, 23].map(function (d) { return hi - d; });
      else if (isFinite(lo)) xs = [0.5, 2, 5, 11, 23].map(function (d) { return lo + d; });
      else xs = [-9, -3, 0.5, 4, 10];
      var m0 = (g(xs[4]) - g(xs[0])) / (xs[4] - xs[0]), b0 = g(xs[0]) - m0 * xs[0];
      if (!isFinite(m0) || !isFinite(b0) || xs.some(function (x) { return !near(g(x), m0 * x + b0, 1e-9); })) return null;
      list[i].m = near(m0, 0, 1e-12) ? 0 : m0; list[i].b = b0;
    }
    return F;
  }
  // a line segment from P to Q (ends open or closed) as a function of x
  function grSegment(P, Q, inP, inQ, name) {
    if (near(P.x, Q.x, 1e-12)) return null;
    var A = P.x < Q.x ? P : Q, B = P.x < Q.x ? Q : P, inA = P.x < Q.x ? inP : inQ, inB = P.x < Q.x ? inQ : inP;
    var m = (B.y - A.y) / (B.x - A.x), b = A.y - m * A.x;
    var F = { name: name || null, kind: near(m, 0, 1e-12) ? 'const' : 'linear', p: { m: m, b: b }, rule: normalize(grLineText({ vertical: false, m: m, b: b }).replace(/^y = /, '')), seg: true };
    F.dom = [grIv(A.x, B.x, inA, inB)];
    F.raw = function (x) { return m * x + b; };
    F.f = function (x) { return grInSet(F.dom, x) ? m * x + b : NaN; };
    F.ends = [{ x: A.x, y: A.y, closed: !!inA }, { x: B.x, y: B.y, closed: !!inB }];
    return F;
  }
  function grFromPoints(pts, name) {
    var F = { name: name || null, kind: 'points', pts: pts.slice(), p: {}, rule: pts.map(grFmtPt).join(', ') };
    F.dom = grSetNorm(pts.map(function (p) { return grIv(p.x, p.x, true, true); }));
    F.f = function (x) { for (var i = 0; i < pts.length; i++) if (near(pts[i].x, x, 1e-12)) return pts[i].y; return NaN; };
    return F;
  }
  // a function restricted to a set of x ("for 0 ≤ x ≤ 5")
  function grRestrict(F, S) {
    var g = F.f, out = {};
    for (var k in F) if (Object.prototype.hasOwnProperty.call(F, k)) out[k] = F[k];
    out.dom = grSetNorm(F.dom.length ? (function () {
      var parts = [];
      F.dom.forEach(function (a) { S.forEach(function (b) {
        var lo = Math.max(a.lo, b.lo), hi = Math.min(a.hi, b.hi);
        var loIn = lo === a.lo && lo === b.lo ? a.loIn && b.loIn : lo === a.lo ? a.loIn : b.loIn;
        var hiIn = hi === a.hi && hi === b.hi ? a.hiIn && b.hiIn : hi === a.hi ? a.hiIn : b.hiIn;
        parts.push(grIv(lo, hi, loIn, hiIn));
      }); });
      return parts;
    })() : []);
    out.raw = F.raw || g;
    out.f = function (x) { return grInSet(out.dom, x) ? g(x) : NaN; };
    out.ends = [];
    out.dom.forEach(function (iv) {
      if (isFinite(iv.lo)) out.ends.push({ x: iv.lo, y: g(iv.lo), closed: iv.loIn });
      if (isFinite(iv.hi)) out.ends.push({ x: iv.hi, y: g(iv.hi), closed: iv.hiIn });
    });
    out.restricted = true;
    return out;
  }
  function grOn(F, p) {
    var y = F.f(p.x);
    if (isFinite(y) && near(y, p.y, 1e-9)) return true;
    if (!(GR_TOL > 0)) return false;
    // rounded: some point of the graph within half the place of (x, y) each way (the graph may cross the little box)
    var n = 200, prev = null;
    for (var i = 0; i <= n; i++) {
      var x = p.x - GR_TOL + 2 * GR_TOL * i / n, v = F.f(x), d = v - p.y;
      if (!isFinite(v)) { prev = null; continue; }
      if (Math.abs(d) <= GR_TOL * (1 + 1e-9)) return true;
      if (prev !== null && (prev > 0) !== (d > 0) && Math.abs(prev - d) <= 4 * GR_TOL + 1e-9) return true;
      prev = d;
    }
    return false;
  }

  // ---- lines and inequalities in x and y
  // the affine function g(x, y) = A·x + B·y + C a side difference is, or null
  function grAffine(ex) {
    if (/abs\(/.test(ex.text)) return null;   // |x − 4| is a line only on one side of 4
    var at = function (x, y) { var sc = { x: x, y: y }, v; try { v = ex.compiled.evaluate(sc); } catch (e) { return NaN; } return typeof v === 'number' ? v : NaN; };
    var c = at(0, 0), a = at(1, 0) - c, b = at(0, 1) - c;
    if (![a, b, c].every(isFinite)) return null;
    var probes = [[2.3, -1.7], [-3.1, 4.2], [0.6, 7.9], [11.7, -5.3], [-9.4, -2.2], [6.1, 3.3]];
    for (var i = 0; i < probes.length; i++) if (!near(at(probes[i][0], probes[i][1]), a * probes[i][0] + b * probes[i][1] + c, 1e-9)) return null;
    return { A: a, B: b, C: c };
  }
  function grSides(text, ops) {
    var s = normalize(grBars(text)), m = new RegExp('^(.*?)(' + ops + ')(.*)$').exec(s);
    if (!m || /<=|>=|<|>|=/.test(m[3]) || /<|>|=/.test(m[1])) return null;
    var L = parseExpr(m[1]), R = parseExpr(m[3]);
    if (L.error || R.error) return null;
    var vars = unionVars([L, R]);
    if (vars.some(function (v) { return v !== 'x' && v !== 'y'; })) return null;
    var D = parseExpr('(' + m[1] + ') - (' + m[3] + ')');
    if (D.error) return null;
    return { op: m[2], diff: D, vars: vars, left: m[1].trim(), right: m[3].trim() };
  }
  // a line A·x + B·y = C, scaled so that B = 1 (or A = 1 for a vertical line): { A, B, C, m, b, vertical }
  function grLineOf(aff) {
    if (!aff || (near(aff.A, 0, 1e-12) && near(aff.B, 0, 1e-12))) return null;
    var s = near(aff.B, 0, 1e-12) ? aff.A : aff.B, L = { A: aff.A / s, B: aff.B / s, C: -aff.C / s };
    if (near(L.A, 0, 1e-12)) L.A = 0;
    if (near(L.B, 0, 1e-12)) L.B = 0;
    L.vertical = L.B === 0;
    if (!L.vertical) { L.m = -L.A; L.b = L.C; } else L.x = L.C;
    return L;
  }
  function grLine(text) {
    var sd = grSides(text, '=');
    if (!sd) return null;
    return grLineOf(grAffine(sd.diff));
  }
  function grLineThrough(P, Q) {
    if (grSamePt(P, Q)) return null;
    return grLineOf({ A: Q.y - P.y, B: P.x - Q.x, C: -((Q.y - P.y) * P.x + (P.x - Q.x) * P.y) });
  }
  function grSameLine(L, M) { return !!L && !!M && near(L.A, M.A, 1e-9) && near(L.B, M.B, 1e-9) && near(L.C, M.C, 1e-9); }
  function grOnLine(L, p) { return near(L.A * p.x + L.B * p.y, L.C, 1e-9); }
  function grLineText(L) {
    if (L.vertical) return 'x = ' + fmtNum(L.x);
    if (near(L.m, 0, 1e-12)) return 'y = ' + fmtNum(L.b);
    var mt = fmtNum(Math.abs(L.m)), coef = mt === '1' ? '' : (/\//.test(mt) ? '(' + mt + ')' : mt);
    return 'y = ' + (L.m < 0 ? '−' : '') + coef + 'x' + (near(L.b, 0, 1e-12) ? '' : (L.b > 0 ? ' + ' : ' − ') + fmtNum(Math.abs(L.b)));
  }
  // two points to graph a line by: where it crosses the y-axis (or the x-axis for a vertical line), then one step on
  function grTwoPoints(L) {
    if (L.vertical) return [{ x: L.x, y: 0 }, { x: L.x, y: 1 }];
    var d = fmtNum(L.m).indexOf('/') >= 0 ? Number(fmtNum(L.m).split('/')[1]) : 1;
    return [{ x: 0, y: L.b }, { x: d, y: L.b + L.m * d }];
  }
  // an inequality in x and y → { A, B, C (the boundary line), strict, holds(x, y), side: 'above' | 'below' | 'left' | 'right' }
  var GR_FLIP = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
  function grIneq(text) {
    var sd = grSides(text, '<=|>=|<|>');
    if (!sd) return null;
    var aff = grAffine(sd.diff), L = grLineOf(aff);
    if (!L) return null;
    var op = sd.op, holds = function (x, y) {
      var v = aff.A * x + aff.B * y + aff.C;
      if (Math.abs(v) <= 1e-9 * Math.max(1, Math.abs(aff.C))) return op === '<=' || op === '>=';
      return op === '<' || op === '<=' ? v < 0 : v > 0;
    };
    var I = { line: L, strict: op === '<' || op === '>', holds: holds, op: op, vars: sd.vars };
    I.side = L.vertical ? (holds(L.x + 1, 0) ? 'right' : 'left') : (holds(0, L.b + 1) ? 'above' : 'below');
    // the coefficient of y on the side it starts on (a flip is needed to write y alone when it is negative)
    I.yCoef = aff.B;
    return I;
  }
  function grSideHolds(I, side) {
    var L = I.line;
    if (side === 'above' || side === 'below') { if (L.vertical) return null; return I.holds(0, L.b + (side === 'above' ? 1 : -1)); }
    if (near(L.A, 0, 1e-12)) return null;   // a horizontal line has no left or right
    var x0 = L.C / L.A;   // where the line crosses y = 0
    return I.holds(x0 + (side === 'right' ? 1 : -1), 0);
  }
  function grIneqText(I, lang) {
    var es = lang === 'es', t = I.strict ? (es ? 'línea discontinua ' : 'dashed line ') : (es ? 'línea continua ' : 'solid line ');
    var side = { above: es ? 'sombreado arriba' : 'shaded above', below: es ? 'sombreado abajo' : 'shaded below', left: es ? 'sombreado a la izquierda' : 'shaded left', right: es ? 'sombreado a la derecha' : 'shaded right' }[I.side];
    return t + grLineText(I.line) + ', ' + side;
  }
  // a one-letter inequality (a number line): { v, c, dir: 'gt' | 'lt', closed }, or null
  function grIneq1(text) {
    var s = normalize(String(text)), m = /^(.*?)(<=|>=|<|>)(.*)$/.exec(s);
    if (!m || /<|>|=/.test(m[3])) return null;
    var D = parseExpr('(' + m[1] + ') - (' + m[3] + ')');
    if (D.error || D.vars.length !== 1) return null;
    var v = D.vars[0], c0 = evalAt(D, 0), a = evalAt(D, 1) - c0;
    if (!isFinite(a) || near(a, 0, 1e-12) || !near(evalAt(D, 3), 3 * a + c0, 1e-9)) return null;
    var op = m[2];
    if (a < 0) op = GR_FLIP[op];
    return { v: v, c: -c0 / a, dir: op === '>' || op === '>=' ? 'gt' : 'lt', closed: op === '<=' || op === '>=', text: s };
  }
  function grIneq1Text(N, lang) {
    var es = lang === 'es';
    return (N.closed ? (es ? 'punto cerrado en ' : 'closed dot at ') : (es ? 'círculo abierto en ' : 'open circle at ')) + fmtNum(N.c) + ', ' +
      (N.dir === 'gt' ? (es ? 'sombreado a la derecha' : 'shaded right') : (es ? 'sombreado a la izquierda' : 'shaded left'));
  }

  // ---- what a function's graph shows (exact for the kinds above)
  // a number written exactly, so check() accepts it as an answer: fmtNum for a whole number or a fraction, else a zero of
  // the quadratic F as p ± q√r ("1 + √2", "−1/2 + √5/2"); null when it has no exact form here (a decimal never is one)
  function grExactText(v, F) {
    var t = fmtNum(v);
    if (!/\./.test(t)) return t;
    if (!F || F.kind !== 'quadratic') return null;
    var z = polyRealRoots([F.p.c, F.p.b, F.p.a]).sort(function (a, b) { return a - b; });
    if (z.length !== 2) return null;
    var pm = (z[0] + z[1]) / 2, half = (z[1] - z[0]) / 2, pt = fmtNum(pm), s2t = fmtNum(half * half);
    if (/\./.test(pt) || /\./.test(s2t) || /^-/.test(s2t)) return null;
    var fr = s2t.split('/'), n = Number(fr[0]), d = fr[1] ? Number(fr[1]) : 1, r = n * d, k = 1, f;
    if (!(r > 1) || r > 1e6) return null;
    for (f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; k *= f; }
    if (r === 1) return null;
    var g = gcd(k, d), num = k / g, den = d / g;
    var root = (num === 1 ? '' : num) + '√' + r + (den === 1 ? '' : '/' + den);
    var plus = near(v, pm + half, 1e-9);
    if (!plus && !near(v, pm - half, 1e-9)) return null;
    var out = near(pm, 0, 1e-12) ? (plus ? '' : '-') + root : pt + (plus ? ' + ' : ' - ') + root;
    var back = grNum(out);
    return back && near(back.value, v, 1e-9) ? out : null;
  }
  function grNumT(v, F) { return grExactText(v, F) || fmtNum(v); }
  // a point written exactly (xt / yt: its exact texts when they are not plain numbers), or null when one has no exact form
  function grExactPt(p, F) {
    var xt = grExactText(p.x, F), yt = grExactText(p.y, F);
    if (xt === null || yt === null) return null;
    var q = { x: p.x, y: p.y };
    if (xt !== fmtNum(p.x)) q.xt = xt;
    if (yt !== fmtNum(p.y)) q.yt = yt;
    return q;
  }

  // the x-values where the graph turns or breaks (a vertex, a piece's end), inside the domain
  function grTurns(F) {
    var out = [];
    if (F.kind === 'quadratic' || F.kind === 'abs') out.push(F.p.h);
    if (F.kind === 'piecewise') F.pieces.forEach(function (pc) { if (isFinite(pc.iv.lo)) out.push(pc.iv.lo); if (isFinite(pc.iv.hi)) out.push(pc.iv.hi); });
    return uniqSorted(out);
  }
  // the zeros of F inside its domain (sorted)
  function grZeros(F) {
    var z = [];
    if (F.kind === 'points') return uniqSorted(F.pts.filter(function (p) { return near(p.y, 0, 1e-12); }).map(function (p) { return p.x; }));
    if (F.kind === 'linear') z = [-F.p.b / F.p.m];
    else if (F.kind === 'quadratic') z = polyRealRoots([F.p.c, F.p.b, F.p.a]);
    else if (F.kind === 'abs') { var r = -F.p.k / F.p.a; if (r >= -1e-12) z = [F.p.h - r, F.p.h + r]; }
    else if (F.kind === 'sqrt') { var w = -F.p.k / F.p.a; if (w >= -1e-12) z = [F.p.h + F.p.dir * w * w / F.p.s]; }
    else if (F.kind === 'exp') { var e = -F.p.k / F.p.a; if (e > 0) z = [Math.log(e) / Math.log(F.p.b)]; }
    else if (F.kind === 'piecewise') F.pieces.forEach(function (pc) { if (near(pc.m, 0, 1e-12)) { if (near(pc.b, 0, 1e-12)) z.push(NaN); } else z.push(-pc.b / pc.m); });
    else if (F.kind === 'const' && near(F.p.b, 0, 1e-12)) z = [NaN];
    return uniqSorted(z.filter(function (x) { return isFinite(x) && grInSet(F.dom, x) && near(F.f(x), 0, 1e-9); }));
  }
  // the limit of F at +∞ or −∞ inside its domain: a number, Infinity or −Infinity (NaN when the domain stops)
  function grLimit(F, side) {
    var big = side > 0 ? 1e6 : -1e6;
    if (!grInSet(F.dom, big)) return NaN;
    if (F.kind === 'exp') { var grows = (F.p.b > 1) === (side > 0); return grows ? (F.p.a > 0 ? Infinity : -Infinity) : F.p.k; }
    if (F.kind === 'const') return F.p.b;
    if (F.kind === 'piecewise') { var pc = side > 0 ? F.pieces[F.pieces.length - 1] : F.pieces[0]; if (near(pc.m, 0, 1e-12)) return pc.b; return (pc.m > 0) === (side > 0) ? Infinity : -Infinity; }
    var v = F.f(big), u = F.f(big * 2);
    return Math.abs(u) > Math.abs(v) ? (u > 0 ? Infinity : -Infinity) : v;
  }
  // where F is above (s = 1) or below (s = −1) the x-axis, as a set
  function grSignSet(F, s) {
    if (F.kind === 'points') return grSetNorm(F.pts.filter(function (p) { return s > 0 ? p.y > 0 : p.y < 0; }).map(function (p) { return grIv(p.x, p.x, true, true); }));
    var cuts = uniqSorted(grZeros(F).concat(grTurns(F))), parts = [];
    F.dom.forEach(function (iv) {
      var xs = [iv.lo].concat(cuts.filter(function (c) { return c > iv.lo + 1e-12 && c < iv.hi - 1e-12; })).concat([iv.hi]);
      for (var i = 0; i < xs.length - 1; i++) {
        var a = xs[i], b = xs[i + 1], mid = !isFinite(a) && !isFinite(b) ? 0 : !isFinite(a) ? b - 1 : !isFinite(b) ? a + 1 : (a + b) / 2;
        var y = F.f(mid);
        if (!(s > 0 ? y > 1e-12 : y < -1e-12)) continue;
        // an end point counts when the graph is there and on that side
        var ya = isFinite(a) ? F.f(a) : NaN, yb = isFinite(b) ? F.f(b) : NaN;
        var aIn = isFinite(a) && (i === 0 ? iv.loIn : true) && (s > 0 ? ya > 1e-12 : ya < -1e-12);
        var bIn = isFinite(b) && (i === xs.length - 2 ? iv.hiIn : true) && (s > 0 ? yb > 1e-12 : yb < -1e-12);
        parts.push(grIv(a, b, aIn, bIn));
      }
    });
    return grSetNorm(parts);
  }
  // where F goes up (s = 1) or down (s = −1), as a set of open intervals (an end point may be written either way)
  function grMonoSet(F, s) {
    var cuts = grTurns(F), parts = [];
    if (F.kind === 'points') return [];
    F.dom.forEach(function (iv) {
      var xs = [iv.lo].concat(cuts.filter(function (c) { return c > iv.lo + 1e-12 && c < iv.hi - 1e-12; })).concat([iv.hi]);
      for (var i = 0; i < xs.length - 1; i++) {
        var a = xs[i], b = xs[i + 1], mid = !isFinite(a) && !isFinite(b) ? 0 : !isFinite(a) ? b - 1 : !isFinite(b) ? a + 1 : (a + b) / 2;
        var d = F.f(mid + 1e-4) - F.f(mid - 1e-4);
        if (s > 0 ? d > 1e-9 : d < -1e-9) parts.push(grIv(a, b, false, false));
      }
    });
    return grSetNorm(parts);
  }
  // the range: the image of each continuous piece of the domain (vertex, end points and limits), joined
  function grRange(F) {
    if (F.kind === 'points') return grSetNorm(F.pts.map(function (p) { return grIv(p.y, p.y, true, true); }));
    var raw = F.raw || F.f, pieces;
    if (F.kind === 'piecewise') pieces = F.pieces.map(function (pc) {
      return { iv: pc.iv, f: pc.f, turns: [], lim: function (side) { return grEq(pc.m, 0) ? pc.b : (pc.m > 0) === (side > 0) ? Infinity : -Infinity; } };
    });
    else pieces = F.dom.map(function (iv) { return { iv: iv, f: raw, turns: grTurns(F).filter(function (c) { return c > iv.lo && c < iv.hi; }), lim: function (side) { return grLimit(F, side); } }; });
    var parts = [];
    pieces.forEach(function (pc) {
      var iv = pc.iv, cand = [];
      cand.push(isFinite(iv.lo) ? { v: pc.f(iv.lo), inn: iv.loIn } : { v: pc.lim(-1), inn: false });
      cand.push(isFinite(iv.hi) ? { v: pc.f(iv.hi), inn: iv.hiIn } : { v: pc.lim(1), inn: false });
      pc.turns.forEach(function (c) { cand.push({ v: pc.f(c), inn: true }); });
      var lo = Infinity, hi = -Infinity, loIn = false, hiIn = false;
      cand.forEach(function (c) {
        if (isNaN(c.v)) return;
        if (c.v < lo - 1e-12) { lo = c.v; loIn = c.inn; } else if (grEq(c.v, lo)) loIn = loIn || c.inn;
        if (c.v > hi + 1e-12) { hi = c.v; hiIn = c.inn; } else if (grEq(c.v, hi)) hiIn = hiIn || c.inn;
      });
      if (lo === Infinity) return;
      // a flat piece reaches its one value inside the piece, whatever its ends
      if (grEq(lo, hi)) { loIn = hiIn = true; }
      parts.push(grIv(lo, hi, loIn, hiIn));
    });
    return grSetNorm(parts);
  }
  // the highest (s = 1) or lowest (s = −1) point, or null when there is none
  function grExtreme(F, s) {
    var R = grRange(F);
    if (!R.length) return null;
    var v = s > 0 ? R[R.length - 1].hi : R[0].lo, inn = s > 0 ? R[R.length - 1].hiIn : R[0].loIn;
    if (!isFinite(v) || !inn) return null;
    var xs = [];
    if (F.kind === 'points') F.pts.forEach(function (p) { if (near(p.y, v, 1e-12)) xs.push(p.x); });
    else grTurns(F).concat(F.dom.map(function (iv) { return iv.lo; }), F.dom.map(function (iv) { return iv.hi; })).forEach(function (x) { if (isFinite(x) && near(F.f(x), v, 1e-9)) xs.push(x); });
    xs = uniqSorted(xs);
    return { y: v, x: xs.length === 1 ? xs[0] : null };
  }
  // the ends of a graph's pieces: { x, y, closed } (y is the value the piece reaches there)
  function grEnds(F) {
    if (F.ends) return F.ends.slice();
    var out = [];
    if (F.kind === 'piecewise') F.pieces.forEach(function (pc) {
      if (isFinite(pc.iv.lo)) out.push({ x: pc.iv.lo, y: pc.m * pc.iv.lo + pc.b, closed: pc.iv.loIn });
      if (isFinite(pc.iv.hi)) out.push({ x: pc.iv.hi, y: pc.m * pc.iv.hi + pc.b, closed: pc.iv.hiIn });
    });
    if (F.kind === 'sqrt') out.push({ x: F.p.h, y: F.p.k, closed: true });
    // an end left out of one piece but on the graph through the next piece (no gap there) needs no open dot
    return out.filter(function (e, i) {
      if (!e.closed && grOn(F, e)) return false;
      for (var j = 0; j < i; j++) if (grSamePt(out[j], e) && out[j].closed === e.closed) return false;
      return true;
    });
  }
  // a point on the graph's mirror: the same shape with h's sign flipped (f(x − h) moved the other way)
  function grMirrorOn(F, p) {
    if ((F.kind !== 'abs' && F.kind !== 'sqrt' && F.kind !== 'quadratic') || near(F.p.h, 0, 1e-12)) return false;
    var y = F.f(p.x + 2 * F.p.h);
    return isFinite(y) && near(y, p.y, 1e-9) && !grOn(F, p);
  }
  // the window a picture of the given points and functions needs (the `graph.window` config: room past the points,
  // the smallest width), as whole numbers
  // named (step R6's review): every graph of the picture is told by points the problem names ("the line through (1, −4) and
  // (4, −13)"): the window holds those points with `named` squares to spare, and nothing worked out from them
  function grWindow(pts, cfg, named) {
    var pad = cfg && cfg.window ? (named && cfg.window.named != null ? cfg.window.named : cfg.window.pad) : 0, min = cfg && cfg.window ? cfg.window.min : 0;
    var xs = pts.map(function (p) { return p.x; }).filter(isFinite).concat([0]), ys = pts.map(function (p) { return p.y; }).filter(isFinite).concat([0]);
    var w = { xmin: Math.floor(Math.min.apply(null, xs)) - pad, xmax: Math.ceil(Math.max.apply(null, xs)) + pad, ymin: Math.floor(Math.min.apply(null, ys)) - pad, ymax: Math.ceil(Math.max.apply(null, ys)) + pad };
    if (w.xmax - w.xmin < min) { var gx = Math.ceil((min - (w.xmax - w.xmin)) / 2); w.xmin -= gx; w.xmax += gx; }
    if (w.ymax - w.ymin < min) { var gy = Math.ceil((min - (w.ymax - w.ymin)) / 2); w.ymin -= gy; w.ymax += gy; }
    return w;
  }
  // a function as picture data: its rule, its domain and its end dots (never a feature the problem asks for)
  function grDrawFn(F) {
    var d = { name: F.name, kind: F.kind };
    if (F.kind === 'points') { d.points = F.pts.map(function (p) { return { x: p.x, y: p.y }; }); return d; }
    if (F.kind === 'piecewise') d.pieces = F.pieces.map(function (pc) { return { expr: pc.rule, domain: [{ lo: pc.iv.lo, hi: pc.iv.hi, loIn: pc.iv.loIn, hiIn: pc.iv.hiIn }] }; });
    else d.expr = F.rule;
    d.domain = F.dom.map(function (iv) { return { lo: iv.lo, hi: iv.hi, loIn: iv.loIn, hiIn: iv.hiIn }; });
    d.ends = grEnds(F).map(function (e) { return { x: e.x, y: e.y, closed: e.closed }; });
    if (grNamed(F)) d.named = grNamed(F).map(function (p) { return { x: p.x, y: p.y }; });
    return d;
  }
  // the points the problem's own words name for a graph ("the line through (0, 4) and (3, 8)", "the parabola with vertex
  // (2, 5) through (3, 4)"), or null: the picture marks these and no other (never one the student has to find)
  function grNamed(F) { return F.through || F.given || null; }
  // points a picture of F should take in: the points the problem names for it; else its given ends and points, its
  // vertex, a few values near 0
  function grSpan(F) {
    var pts = [];
    if (grNamed(F)) return grNamed(F).slice();
    if (F.kind === 'points') return F.pts.slice();
    grEnds(F).forEach(function (e) { pts.push(e); });
    grTurns(F).forEach(function (x) { if (isFinite(F.f(x))) pts.push({ x: x, y: F.f(x) }); });
    [-3, 0, 3].forEach(function (x) { var y = F.f(x); if (isFinite(y) && Math.abs(y) < 60) pts.push({ x: x, y: y }); });
    return pts;
  }

  // ---- the reader
  // not a graph problem here: data plots (extension 13), "is it a function?" (classify), the vertical line test
  // (a scatter plot's question that never says "scatter plot": its association, correlation, trend or line of best fit)
  var GR_NOT = /\b(?:scatter ?plot|dot ?plot|line plot|box(?:-and-whisker| and whisker)? ?plot|histograms?|histogramas?|diagrama|dispersion|stem|data|datos|mean|median|media|mediana|association|associated|correlation|correlated|correlacion|correlacionad[oa]s?|asociacion|asociad[oa]s?|trend|tendencia|(?:line|curve) of best fit|best[- ]fit|mejor ajuste|recta de ajuste|linea de ajuste)\b|\bis (?:it|this|the relation|this relation) a function\b|\bes (?:una )?funcion\s*\?|\bvertical line test\b|\bprueba de la recta vertical\b/;
  var GR_VERB = /^(graph|plot|sketch|draw|grafica|traza|dibuja|ubica|representa)\s+/;
  var GR_PT = '\\(\\s*[^(),]+?\\s*,\\s*[^(),]+?\\s*\\)';
  var GR_N = '[-+]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:\\s*/\\s*\\d+)?';
  function grSentences(flat) {
    // a sentence ends at ". ", "? " or "! " (a decimal point has no space after it)
    var s = flat.replace(/([.?!])\s+(?=\S)/g, '$1\u0001');
    return s.split('\u0001').map(function (x) { return x.trim().replace(/[.?!]+$/, '').trim(); }).filter(Boolean);
  }
  // a list of items "A and B", "A; B", "A, B", "A junto con B" (top level only)
  function grList(s) {
    var parts = [];
    grSplitTop(s.replace(/\s+(?:and|junto con|together with)\s+/g, ';'), ';').forEach(function (p) { grSplitTop(p, ',').forEach(function (q) { parts.push(q); }); });
    return parts;
  }
  // the same, and a Spanish list joined by " y " ("y > x + 1 y y ≤ −2x + 4"): split where each side is a whole equation or
  // inequality in x and y (the letter y itself is never cut)
  function grListY(s) {
    var items = grList(s);
    if (items.length >= 2 || !/\sy\s/.test(s)) return items;
    var whole = function (t) { return !!(grIneq(t) || grLine(t) || (/^\s*(?:y|[fghpq]\s*\(\s*x\s*\))\s*=/.test(t) && grFn(t))); };
    var re = /\s+y\s+/g, m;
    while ((m = re.exec(s))) {
      var a = s.slice(0, m.index).trim(), b = s.slice(m.index + m[0].length).trim();
      if (a && b && whole(a) && whole(b)) return [a, b];
      re.lastIndex = m.index + 1;
    }
    return items;
  }
  // "the segment from (a, b) to (c, d), with closed dots at both ends" (and the other ways to say a graph): F, or null
  function grSource(text, name) {
    var s = String(text).trim().replace(/[.;]$/, '').trim(), ends = null, m, pts;
    // the end dots of a segment
    var DOT = '(?:(closed|open)\\s+(?:dot|circle)|(?:punto|circulo)\\s+(cerrado|abierto))';
    if ((m = /,?\s*(?:with|con)\s+(?:(closed|open)\s+(?:dots|circles)|(?:puntos|circulos)\s+(cerrados|abiertos))\s+(?:at both ends|on both ends|en (?:los dos|ambos) extremos)$/.exec(s))) {
      var both = /closed|cerrados/.test(m[1] || m[2]); ends = [both, both]; s = s.slice(0, m.index).trim();
    } else if ((m = new RegExp(',?\\s*(?:with|con)\\s+(?:a|an|un)\\s+' + DOT + '\\s+(?:at|en)\\s+(\\([^()]*\\))\\s+(?:and|y)\\s+(?:a|an|un)\\s+' + DOT + '\\s+(?:at|en)\\s+(\\([^()]*\\))$').exec(s))) {
      var mi = m.index; m = [m[0], m[1] || m[2], m[3], m[4] || m[5], m[6]]; m.index = mi;
      var e1 = grPoints(m[2])[0], e2 = grPoints(m[4])[0];
      if (!e1 || !e2) return null;
      ends = { a: e1, aIn: /closed|cerrado/.test(m[1]), b: e2, bIn: /closed|cerrado/.test(m[3]) };
      s = s.slice(0, m.index).trim();
    }
    s = s.replace(/^(?:the|a|an|el|la|los|las|un|una)\s+/, '');
    if ((m = new RegExp('^(?:segment|line segment|segmento)\\s+(?:from|de|desde)\\s+(' + GR_PT + ')\\s+(?:to|a|hasta)\\s+(' + GR_PT + ')$').exec(s))) {
      var P = grPoints(m[1])[0], Q = grPoints(m[2])[0];
      if (!P || !Q || !ends) return null;
      if (Array.isArray(ends)) return grSegment(P, Q, ends[0], ends[1], name);
      if (!(grSamePt(ends.a, P) && grSamePt(ends.b, Q)) && !(grSamePt(ends.a, Q) && grSamePt(ends.b, P))) return null;
      return grSegment(ends.a, ends.b, ends.aIn, ends.bIn, name);
    }
    if (ends) return null;
    var restrict = null;
    // "… for 0 ≤ x ≤ 5": the graph over those x only
    if ((m = /\s+(?:for|para)\s+([^a-z]*\bx\b[^a-z]*)$/.exec(s)) && /[<>]/.test(m[1])) {
      var Rs = grReadSet(m[1]);
      if (!Rs || Rs.letter !== 'x') return null;
      restrict = Rs.set; s = s.slice(0, m.index).trim();
    }
    var F = null;
    if ((m = new RegExp('^(?:line|recta)\\s+(?:through|que pasa por)\\s+(' + GR_PT + ')\\s+(?:and|y)\\s+(' + GR_PT + ')$').exec(s))) {
      var A = grPoints(m[1])[0], B = grPoints(m[2])[0], L = A && B ? grLineThrough(A, B) : null;
      if (!L || L.vertical) return null;
      F = grFn(grLineText(L).replace(/^y = /, ''), name);
      if (F) F.through = [A, B];
    } else if ((m = new RegExp('^(?:parabola)\\s+(?:with vertex|con vertice)\\s+(' + GR_PT + ')\\s+(?:through|that passes through|que pasa por)\\s+(' + GR_PT + ')$').exec(s))) {
      var V = grPoints(m[1])[0], W = grPoints(m[2])[0];
      if (!V || !W || near(V.x, W.x, 1e-12)) return null;
      var a = (W.y - V.y) / ((W.x - V.x) * (W.x - V.x));
      var sq = near(V.x, 0, 1e-12) ? 'x^2' : '(x ' + (V.x < 0 ? '+ ' + fmtNum(-V.x) : '- ' + fmtNum(V.x)) + ')^2';
      F = grFn((a === 1 ? '' : a === -1 ? '-' : '(' + fmtNum(a) + ')') + sq + (near(V.y, 0, 1e-12) ? '' : V.y < 0 ? ' - ' + fmtNum(-V.y) : ' + ' + fmtNum(V.y)), name);
      if (F) F.given = [V, W];
    } else if ((m = /^(?:points?|puntos?)\s+(.+)$/.exec(s))) {
      pts = grPoints(m[1]);
      if (!pts.length || grMathOnly(m[1].replace(new RegExp(GR_PT, 'g'), ' ').replace(/,|\band\b|\by\b/g, ' ')).replace(/\s+/g, '')) return null;
      F = grFromPoints(pts, name);
    } else {
      var r = s.replace(/^(?:graph of|grafica de|line|parabola|curve|recta|curva|function|funcion)\s+/, '');
      var rm = /^(?:y|([fghpq])\s*\(\s*x\s*\))\s*=\s*(.+)$/.exec(r);
      if (!rm) return null;
      F = grFn(rm[2], name || (rm[1] || null));
    }
    if (!F || F.kind === 'other') return null;
    return restrict ? grRestrict(F, restrict) : F;
  }
  // a table "x: 0, 1, 2; g(x): 5, 7, 9" (and more columns): { xs, cols: { g: [..] } }, or null
  function grTable(s) {
    var m = /\bx\s*:\s*([^;:]+?)\s*;\s*(.+)$/.exec(s);
    if (!m) return null;
    var xs = m[1].split(/\s*,\s*/).map(grNum);
    if (xs.length < 2 || xs.some(function (v) { return !v; })) return null;
    var cols = {}, names = [], rest = m[2].split(/\s*;\s*/);
    for (var i = 0; i < rest.length; i++) {
      var c = /^(?:([fghpq])\s*\(\s*x\s*\)|y)\s*:\s*(.+)$/.exec(rest[i].replace(/\.$/, ''));
      if (!c) return null;
      var ys = c[2].split(/\s*,\s*/).map(grNum), nm = c[1] || 'y';
      if (ys.length !== xs.length || ys.some(function (v) { return !v; }) || cols[nm]) return null;
      cols[nm] = ys.map(function (v) { return v.value; }); names.push(nm);
    }
    return { xs: xs.map(function (v) { return v.value; }), cols: cols, names: names, start: m.index, end: s.length };
  }
  // a table column as a function: a line when the change is constant, otherwise its points
  function grTableFn(T, name) {
    var pts = T.xs.map(function (x, i) { return { x: x, y: T.cols[name][i] }; }), m = null;
    if (pts.length >= 2) {
      m = (pts[1].y - pts[0].y) / (pts[1].x - pts[0].x);
      for (var i = 2; i < pts.length; i++) if (!near((pts[i].y - pts[i - 1].y) / (pts[i].x - pts[i - 1].x), m, 1e-9)) m = null;
    }
    var F = grFromPoints(pts, name);
    if (m !== null && isFinite(m)) { F.p = { m: m, b: pts[0].y - m * pts[0].x }; F.tableLinear = true; }
    return F;
  }
  // a feature of a function for a compare problem: the y-intercept, the rate of change, a value, the maximum or minimum
  function grFeature(F, ft) {
    if (ft.key === 'yint') { if (F.kind === 'points' && F.tableLinear) return F.p.b; var y0 = F.f(0); return isFinite(y0) ? y0 : NaN; }
    if (ft.key === 'rate') return F.kind === 'linear' || F.kind === 'const' || F.tableLinear ? F.p.m : NaN;
    if (ft.key === 'value') { var v = F.f(ft.at); if (!isFinite(v) && F.tableLinear) v = F.p.m * ft.at + F.p.b; return v; }
    if (ft.key === 'max' || ft.key === 'min') { var e = grExtreme(F, ft.key === 'max' ? 1 : -1); return e ? e.y : NaN; }
    return NaN;
  }
  var GR_FEATURES = [
    { key: 'yint', re: /^(?:y-intercept|y intercept|intercepto con el eje y|interseccion con el eje y|intercepto en y|intercepto y)$/ },
    { key: 'rate', re: /^(?:rate of change|slope|razon de cambio|tasa de cambio|pendiente)$/ },
    { key: 'max', re: /^(?:maximum|maximum value|maximo|valor maximo)$/ },
    { key: 'min', re: /^(?:minimum|minimum value|minimo|valor minimo)$/ },
    { key: 'value', re: new RegExp('^(?:value at x = (' + GR_N + ')|valor en x = (' + GR_N + '))$') }
  ];
  function grFeatureOf(words) {
    var w = String(words).trim().replace(/\s*=\s*/g, ' = ');
    for (var i = 0; i < GR_FEATURES.length; i++) {
      var m = GR_FEATURES[i].re.exec(w);
      if (m) return GR_FEATURES[i].key === 'value' ? { key: 'value', at: (grNum(m[1] || m[2]) || {}).value } : { key: GR_FEATURES[i].key };
    }
    return null;
  }
  // what a read problem asks, in order: [{ type, at? }]
  var GR_ASKS = [
    ['domain', /\bdomain\b|\bdominio\b/], ['range', /\brange\b|\brango\b|\brecorrido\b/],
    ['xint', /\bx-intercepts?\b|\bx intercepts?\b|\binterceptos? con el eje x\b|\bintersecci(?:on|ones) con el eje x\b|\bzeros\b|\bceros\b|\broots\b|\braices\b/],
    ['yint', /\by-intercept\b|\by intercept\b|\bintercepto con el eje y\b|\binterseccion con el eje y\b/],
    ['positive', /\bpositive\b|\bpositiva\b|\bpositivo\b/], ['negative', /\bnegative\b|\bnegativa\b|\bnegativo\b/],
    ['increasing', /\bincreasing\b|\bcreciente\b|\bcrece\b/], ['decreasing', /\bdecreasing\b|\bdecreciente\b|\bdecrece\b/],
    ['max', /\bmaximum\b|\bmaximo\b/], ['min', /\bminimum\b|\bminimo\b/],
    ['slope', /\bslope\b|\bpendiente\b/], ['vertex', /\bvertex\b|\bvertice\b/], ['axis', /\baxis of symmetry\b|\beje de simetria\b/]
  ];
  function grAsks(text) {
    var found = [], m, re = new RegExp('(?:find|what is|halla|cual es|evaluate|evalua)\\s+([fghpq])\\s*\\(\\s*(' + GR_N + ')\\s*\\)', 'g');
    while ((m = re.exec(text))) found.push({ type: 'value', name: m[1], at: grNum(m[2]).value, pos: m.index });
    GR_ASKS.forEach(function (a) { var mm = a[1].exec(text); if (mm) found.push({ type: a[0], pos: mm.index }); });
    found.sort(function (p, q) { return p.pos - q.pos; });
    return found;
  }
  // the right answer to one ask about F: { set } | { points } | { value } | { point } | { line }
  function grAnswer(F, a, cfg) {
    switch (a.type) {
      case 'domain': return { set: F.dom.slice(), letter: 'x' };
      case 'range': return { set: grRange(F), letter: 'y' };
      case 'positive': return { set: grSignSet(F, 1), letter: 'x' };
      case 'negative': return { set: grSignSet(F, -1), letter: 'x' };
      case 'increasing': return { set: grMonoSet(F, 1), letter: 'x', ends: cfg && cfg.monotoneEnds === 'either' ? false : true };
      case 'decreasing': return { set: grMonoSet(F, -1), letter: 'x', ends: cfg && cfg.monotoneEnds === 'either' ? false : true };
      case 'xint': { var z = grZeros(F); return { zeros: z }; }
      case 'yint': { var y0 = F.f(0); return isFinite(y0) ? { point: { x: 0, y: y0 }, value: y0 } : null; }
      case 'max': case 'min': { var e = grExtreme(F, a.type === 'max' ? 1 : -1); return e ? { value: e.y, point: e.x === null ? null : { x: e.x, y: e.y } } : null; }
      case 'slope': return F.kind === 'linear' || F.kind === 'const' ? { value: F.p.m } : null;
      case 'vertex': return F.kind === 'quadratic' || F.kind === 'abs' ? { point: { x: F.p.h, y: F.p.k } } : null;
      case 'axis': return F.kind === 'quadratic' || F.kind === 'abs' ? { axis: F.p.h } : null;
      case 'value': { var v = F.f(a.at); return isFinite(v) ? { value: v } : null; }
    }
    return null;
  }
  // every number of an answer has an exact form (an irrational zero as p ± q√r): false when one does not (log₂ 3)
  function grAnswerExact(A, F) {
    var nums = [];
    if (A.set) A.set.forEach(function (p) { if (isFinite(p.lo)) nums.push(p.lo); if (isFinite(p.hi)) nums.push(p.hi); });
    if (A.zeros) nums = nums.concat(A.zeros);
    if (A.point) nums.push(A.point.x, A.point.y);
    if (A.value !== undefined) nums.push(A.value);
    if (A.axis !== undefined) nums.push(A.axis);
    return nums.every(function (v) { return grExactText(v, F) !== null; });
  }
  function grAnswerText(a, A, lang, F) {
    var es = lang === 'es', lab = GR_LABEL_TEXT[a.type] ? GR_LABEL_TEXT[a.type][es ? 1 : 0] : '';
    var body;
    if (A.set) body = grSetText(A.set, A.letter, lang, F);
    else if (A.zeros) body = A.zeros.length ? A.zeros.map(function (z) { return grFmtPt(grExactPt({ x: z, y: 0 }, F) || { x: z, y: 0 }); }).join(', ') : (es ? 'ninguno' : 'none');
    else if (a.type === 'yint' || a.type === 'vertex') body = grFmtPt(A.point);
    else if (A.axis !== undefined) body = 'x = ' + fmtNum(A.axis);
    else body = fmtNum(A.value);
    return (a.type === 'value' ? a.name + '(' + fmtNum(a.at) + ')' : lab) + ': ' + body;
  }
  var GR_LABEL_TEXT = { domain: ['domain', 'dominio'], range: ['range', 'rango'], xint: ['x-intercepts', 'interceptos con el eje x'], yint: ['y-intercept', 'intercepto con el eje y'],
    positive: ['positive', 'positiva'], negative: ['negative', 'negativa'], increasing: ['increasing', 'creciente'], decreasing: ['decreasing', 'decreciente'],
    max: ['maximum', 'máximo'], min: ['minimum', 'mínimo'], slope: ['slope', 'pendiente'], vertex: ['vertex', 'vértice'], axis: ['axis of symmetry', 'eje de simetría'],
    zeros: ['zeros', 'ceros'], endpoint: ['endpoint', 'extremo'], asymptote: ['asymptote', 'asíntota'] };
  // the key points a curve needs (the `graph.curve` config for its kind, or the labels the problem asks for)
  function grCurveKeys(F, labels, cfg) {
    var kind = F.kind === 'linear' || F.kind === 'const' ? (F.restricted || F.seg ? 'segment' : 'linear') : F.kind;
    var c = cfg && cfg.curve ? cfg.curve[kind] : null;
    if (!c) return null;
    var keys = labels && labels.length ? labels.slice() : (c.keys || []).slice(), out = { keys: [], points: c.points || 0, bothSides: !!c.bothSides, perPiece: c.perPiece || 0, asymptote: !!c.asymptote, kind: kind };
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'vertex' && (F.kind === 'quadratic' || F.kind === 'abs')) out.keys.push({ key: 'vertex', pts: [{ x: F.p.h, y: F.p.k }] });
      else if (k === 'zeros') {
        var z = grZeros(F).map(function (x) { return grExactPt({ x: x, y: 0 }, F); });
        if (z.some(function (q) { return !q; })) return null;   // a zero with no exact form (2^x = 3): not asked here
        if (z.length) out.keys.push({ key: 'zeros', pts: z });
      }
      else if (k === 'yint') { var y0 = F.f(0); if (isFinite(y0)) out.keys.push({ key: 'yint', pts: [{ x: 0, y: y0 }] }); }
      else if (k === 'endpoint' && F.kind === 'sqrt') out.keys.push({ key: 'endpoint', pts: [{ x: F.p.h, y: F.p.k }] });
      else if (k === 'axis' && (F.kind === 'quadratic' || F.kind === 'abs')) out.keys.push({ key: 'axis', axis: F.p.h });
      else if (k === 'ends') out.keys.push({ key: 'ends', ends: grEnds(F) });
      else if (k === 'asymptote' && F.kind === 'exp') out.keys.push({ key: 'asymptote', y: F.p.k });
      else return null;
    }
    if (out.asymptote && F.kind === 'exp' && !out.keys.some(function (q) { return q.key === 'asymptote'; })) out.keys.push({ key: 'asymptote', y: F.p.k });
    return out;
  }
  var GR_LABEL_ASK = [['vertex', /\bvertex\b|\bvertice\b/], ['zeros', /\bzeros\b|\bceros\b|\bx-intercepts?\b|\binterceptos? con el eje x\b|\broots\b|\braices\b/],
    ['yint', /\by-intercept\b|\bintercepto con el eje y\b/], ['axis', /\baxis of symmetry\b|\beje de simetria\b/], ['endpoint', /\bend ?point\b|\bstarting point\b|\bextremo\b|\bpunto inicial\b/],
    ['asymptote', /\basymptote\b|\basintota\b/]];
  // "Label the vertex, the zeros and the y-intercept." / "Marca el vértice, los ceros y el intercepto con el eje y."
  function grLabels(s) {
    if (!/^(?:label|mark|show|give|find|marca|senala|muestra|da|halla)\b/.test(s)) return null;
    var out = [];
    GR_LABEL_ASK.forEach(function (a) { var m = a[1].exec(s); if (m) out.push({ key: a[0], pos: m.index }); });
    out.sort(function (p, q) { return p.pos - q.pos; });
    return out.length ? out.map(function (x) { return x.key; }) : null;
  }
  var GR_CROSS_Q = /^(?:where do (?:the )?(?:lines|graphs|two lines|two graphs) (?:cross|meet|intersect)|where do they (?:cross|meet|intersect)|what is the (?:point of intersection|solution)|find the (?:point of intersection|solution)|donde se (?:cruzan|cortan|intersecan|encuentran)(?: las (?:rectas|graficas))?|cual es (?:el punto de interseccion|la solucion)|halla (?:el punto de interseccion|la solucion))$/;

  function grFinish(P, cfg) {
    // the picture's window: what the problem shows, with room around it (the answer is never placed there on purpose)
    if (P.graph.draw) {
      var pts = [];
      (P.graph.draw.fnsF || []).forEach(function (F) { pts = pts.concat(grSpan(F)); });
      (P.graph.draw.points || []).forEach(function (p) { pts.push(p); });
      if (P.graph.draw.table) P.graph.draw.table.xs.forEach(function (x, i) { P.graph.draw.table.names.forEach(function (n) { pts.push({ x: x, y: P.graph.draw.table.cols[n][i] }); }); });
      (P.graph.draw.optionsF || []).forEach(function (o) { o.fns.forEach(function (F) { pts = pts.concat(grSpan(F)); }); });
      var drawn = (P.graph.draw.fnsF || []).concat.apply(P.graph.draw.fnsF || [], (P.graph.draw.optionsF || []).map(function (o) { return o.fns; }));
      P.graph.draw.window = grWindow(pts, cfg, drawn.length > 0 && !P.graph.draw.table && drawn.every(grNamed));
      P.graph.draw.fns = (P.graph.draw.fnsF || []).map(grDrawFn);
      if (P.graph.draw.optionsF) P.graph.draw.options = P.graph.draw.optionsF.map(function (o) { return { letter: o.letter, fns: o.fns.map(grDrawFn) }; });
      delete P.graph.draw.fnsF; delete P.graph.draw.optionsF;
    }
    return P;
  }
  function grProblem(text0, mode, g, body) {
    g.mode = mode;
    return { ok: true, kind: 'graph', raw: text0, body: body || text0, normalized: grFlat(body || text0), verb: 'graph', topic: 'graph', variable: null, graph: g };
  }
  function grRefuse() { return withMsg({ ok: false, error: 'graph' }, 'problem-graph'); }

  function readGraph(raw) {
    var text0 = String(raw == null ? '' : raw).trim();
    if (!text0) return null;
    var flat = grFlat(text0);
    if (GR_NOT.test(flat)) return null;
    // "f(x) = 2x + 7, and the table shows g: …" is two sentences in one
    var sents = grSentences(flat.replace(/,\s+(?:and|y)\s+(?=(?:the table shows|the graph of|la tabla muestra|la grafica de)\b)/g, '. ')), first = sents[0] || '', rest = sents.slice(1), cfg = grConfig(), m, P = null;
    var verb = GR_VERB.exec(first);
    if (verb) P = grReadVerb(text0, verb[1], first.slice(verb[0].length).trim(), rest, cfg);
    else P = grReadShown(text0, sents, cfg);
    if (P === null) return null;
    // a "Graph …" problem this reader can't read: analyzeProblem tries the other readers first, then gives this refusal
    if (P && !P.ok && verb && P.error === 'graph') P.grFallback = true;
    if (!P || !P.ok) return P || null;
    if (!cfg) return withMsg({ ok: false, error: 'graph-config' }, 'problem-graph-config');
    P = grFacts(P, cfg);
    return P && P.ok ? grFinish(P, cfg) : P;
  }

  // "Graph …", "Plot …", "Sketch …" (ES "Grafica …", "Ubica …", "Traza …", "Dibuja …")
  function grReadVerb(text0, verb, body, rest, cfg) {
    var m, sketch = verb === 'sketch' || verb === 'dibuja', preLabels = null, solSet = false;
    // "Graph and label the vertex of y = …" / "Grafica y marca el vértice de y = …": the labels, then the graph
    if ((m = /^(?:and|y)\s+((?:label|mark|show|find|give|marca|senala|muestra|halla|da)\b.+?)\s+(?:of|for|de|para)\s+((?:the (?:equation|function|graph of|parabola|curve)\s+|la (?:ecuacion|funcion|grafica de|parabola|curva)\s+)?(?:y|[fghpq]\s*\(\s*x\s*\))\s*=.+)$/.exec(body))) {
      preLabels = grLabels(m[1]);
      if (!preLabels || rest.length) return grRefuse();
      body = m[2];
    }
    // "the equation y = …", "the inequality …", "the function …", "la ecuación …": the same as the bare one
    body = body.replace(/^(?:the (?:equation|inequality|linear equation|linear inequality|function|graph of)|la (?:ecuacion|desigualdad|inecuacion|ecuacion lineal|desigualdad lineal|funcion|grafica de)|el grafico de)\s+(?=\S)/, '');
    // "the solution set of x > 3" (no number line named): a one-letter inequality goes on a number line
    if ((m = /^(?:the solution(?: set)? (?:of|to)|the set of solutions (?:of|to)|la solucion de|el conjunto solucion de|el conjunto de soluciones de)\s+(.+)$/.exec(body)) && !/\s+(?:on|in) (?:a|the) number line$|\s+en (?:una|la) recta numerica$/.test(body)) {
      body = m[1]; solSet = true;
      var N0 = grIneq1(body);
      if (N0 && !/[a-z]/.test(body.replace(new RegExp('\\b' + N0.v + '\\b', 'g'), '').replace(/sqrt|abs/g, ''))) {
        if (rest.length) return grRefuse();
        return grProblem(text0, 'numline', { one: N0, given: N0.text, isolated: new RegExp('^\\s*' + N0.v + '\\s*(?:<=|>=|<|>)\\s*' + GR_N + '\\s*$').test(body) });
      }
    }
    // "Plot (2, 3)." / "Plot (2, 3) and (−1, 4)." (points with no word before them)
    if (/^\(/.test(body) && grPoints(body).length && !rest.length) {
      var pts0 = grPoints(body);
      if (!grMathOnly(body.replace(new RegExp(GR_PT, 'g'), ' ').replace(/,|\band\b|\by\b/g, ' ')).replace(/\s+/g, '')) return grProblem(text0, 'plot', { dim: 2, targets: pts0, given: true });
    }
    // on a number line
    if ((m = /\s+(?:on|in) (?:a|the) number line$|\s+en (?:una|la) recta numerica$/.exec(body))) {
      if (rest.length) return grRefuse();
      var b1 = body.slice(0, m.index).trim(), sol = /^(?:the solution(?: set)? (?:of|to)|la solucion de|el conjunto solucion de)\s+(.+)$/.exec(b1);
      var N = grIneq1(sol ? sol[1] : b1);
      if (N) return grProblem(text0, 'numline', { one: N, given: N.text, isolated: !sol && new RegExp('^\\s*' + N.v + '\\s*(?:<=|>=|<|>)\\s*' + GR_N + '\\s*$').test(b1) });
      var nums = b1.replace(/^(?:the (?:numbers?|points?)|el (?:numero|punto)|los (?:numeros|puntos))\s+/, '').split(/\s*(?:,|\band\b|\by\b)\s*/).filter(Boolean).map(grNum);
      if (!nums.length || nums.some(function (v) { return !v; })) return grRefuse();
      return grProblem(text0, 'plot', { dim: 1, targets: nums.map(function (v) { return { x: v.value, y: 0 }; }) });
    }
    // the system
    if ((m = /^(?:the system|el sistema)(?:\s+(?:of|de)\s+(?:linear\s+)?(?:inequalities|equations|desigualdades|inecuaciones|ecuaciones)(?:\s+lineales)?)?\s*:?\s*(.+)$/.exec(body))) {
      var items = grListY(m[1]), ineqs = items.map(grIneq);
      if (ineqs.every(Boolean) && ineqs.length >= 2) return rest.length ? grRefuse() : grProblem(text0, 'ineq', { ineqs: ineqs, given: items });
      return grCross(text0, items, rest, sketch);
    }
    // points
    if ((m = /^(?:the points?|a point|el punto|los puntos|un punto)\s+(.+)$/.exec(body))) {
      if (rest.length) return grRefuse();
      var pb = m[1], d;
      // that is 3 units to the right of the origin and 2 units down
      if ((d = /^(?:that is|que esta)\s+(.+)$/.exec(pb))) {
        var mv = grMoves(d[1].replace(/\s+(?:of|from|del|desde el)\s+(?:the\s+)?(?:origin|origen)\b/g, ''));
        if (!mv) return grRefuse();
        return grProblem(text0, 'plot', { dim: 2, targets: [{ x: mv.dx, y: mv.dy }], from: { x: 0, y: 0 } });
      }
      // of y = 2x − 1 for x = 0, 1 and 2
      if ((d = new RegExp('^(?:of|de)\\s+(.+?)\\s+(?:for|para|when|cuando)\\s+x\\s*=\\s*(.+)$').exec(pb))) {
        var F0 = grFn(d[1]), xs = d[2].split(/\s*(?:,|\band\b|\by\b)\s*/).filter(Boolean).map(grNum);
        if (!F0 || F0.kind === 'other' || !/^\s*(?:y|[fghpq]\s*\(\s*x\s*\))\s*=/.test(d[1]) || !xs.length || xs.some(function (v) { return !v; })) return grRefuse();
        var tg = xs.map(function (v) { return { x: v.value, y: F0.f(v.value) }; });
        if (tg.some(function (p) { return !isFinite(p.y); })) return grRefuse();
        return grProblem(text0, 'plot', { dim: 2, targets: tg, fn: F0 });
      }
      // in the table x: 1, 2; y: 4, 5
      if ((d = /^(?:in|from|of|de|en)\s+(?:the|this|la|esta)\s+(?:table|tabla)\s*:?\s*(.+)$/.exec(pb))) {
        var T = grTable(d[1]);
        if (!T || T.names.length !== 1) return grRefuse();
        return grProblem(text0, 'plot', { dim: 2, targets: T.xs.map(function (x, i) { return { x: x, y: T.cols[T.names[0]][i] }; }), table: true });
      }
      var pts = grPoints(pb);
      if (!pts.length || grMathOnly(pb.replace(new RegExp(GR_PT, 'g'), ' ').replace(/,|\band\b|\by\b/g, ' ')).replace(/\s+/g, '')) return grRefuse();
      return grProblem(text0, 'plot', { dim: 2, targets: pts, given: true });
    }
    // the line through a point with a slope; the line with a slope and a y-intercept
    if ((m = new RegExp('^(?:the line|a line|la recta|una recta)\\s+(?:through|que pasa por)\\s+(' + GR_PT + ')\\s+(?:with slope|con pendiente)\\s+(' + GR_N + ')$').exec(body))) {
      var A = grPoints(m[1])[0], sl = grNum(m[2]);
      if (!A || !sl || rest.length) return grRefuse();
      return grProblem(text0, 'line', { line: grLineOf({ A: -sl.value, B: 1, C: sl.value * A.x - A.y }), eqFinishes: true });
    }
    if ((m = new RegExp('^(?:the line|a line|la recta|una recta)\\s+(?:with slope|con pendiente)\\s+(' + GR_N + ')\\s+(?:and|y|e)\\s+(?:a\\s+)?(?:y-intercept|y intercept|intercepto con el eje y|intercepto en y)\\s+(' + GR_N + ')$').exec(body))) {
      var s1 = grNum(m[1]), b2 = grNum(m[2]);
      if (!s1 || !b2 || rest.length) return grRefuse();
      return grProblem(text0, 'line', { line: grLineOf({ A: -s1.value, B: 1, C: -b2.value }), eqFinishes: true });
    }
    // a piecewise function: f(x) = x + 1 for x < 2 and f(x) = 7 − x for x ≥ 2
    var pw = grPieces(body);
    if (pw) {
      var labels = preLabels || grRestLabels(rest);
      if (labels === false) return grRefuse();
      var FP = grPiecewise(pw.pieces, pw.name);
      if (!FP) return grRefuse();
      return grProblem(text0, 'curve', { fn: FP, labels: labels, sketch: sketch });
    }
    var items2 = grListY(body);
    if (items2.length >= 2) {
      // "Graph y > x + 1 and y ≤ −2x + 4." is a system of inequalities, said without "the system"
      var ineqs2 = items2.map(grIneq);
      if (ineqs2.every(Boolean)) return rest.length ? grRefuse() : grProblem(text0, 'ineq', { ineqs: ineqs2, given: items2 });
      return grCross(text0, items2, rest, sketch);
    }
    var I = grIneq(body);
    if (I) return rest.length ? grRefuse() : grProblem(text0, 'ineq', { ineqs: [I], given: [body] });
    var L = grLine(body);
    var labels2 = preLabels || grRestLabels(rest);
    if (labels2 === false) return grRefuse();
    if (L && !(labels2 && labels2.length) && !/\s+(?:for|para)\s+/.test(body)) return grProblem(text0, 'line', { line: L, given: body, sketch: sketch });
    var F = grSource(body);
    if (!F) return grRefuse();
    if ((F.kind === 'linear' || F.kind === 'const') && !F.restricted && !(labels2 && labels2.length)) return grProblem(text0, 'line', { line: grLineOf({ A: -F.p.m, B: 1, C: -F.p.b }), given: body, sketch: sketch });
    return grProblem(text0, 'curve', { fn: F, labels: labels2, sketch: sketch });
  }
  // the sentences after "Graph …": the labels to give, nothing (null) or something else (false)
  function grRestLabels(rest) {
    if (!rest.length) return null;
    if (rest.length > 1) return false;
    var lb = grLabels(rest[0]);
    return lb || false;
  }
  // "f(x) = x + 1 for x < 2 and f(x) = 7 − x for x ≥ 2" → { name, pieces: [{ rule, cond }] }, or null
  function grPieces(body) {
    var re = /(?:^|\s+(?:and|y)\s+|\s*[;,]\s*)(?:([fghpq])\s*\(\s*x\s*\)|y)\s*=\s*(.+?)\s+(?:for|if|when|para|si|cuando)\s+(.+?)(?=\s+(?:and|y)\s+(?:[fghpq]\s*\(\s*x\s*\)|y)\s*=|\s*[;,]\s*(?:[fghpq]\s*\(\s*x\s*\)|y)\s*=|$)/g, m, out = [], name = null, pos = 0;
    while ((m = re.exec(body))) {
      if (m.index !== pos) return null;
      if (m[1]) { if (name && name !== m[1]) return null; name = m[1]; }
      out.push({ rule: m[2], cond: m[3] });
      pos = m.index + m[0].length;
      if (m[0].length === 0) break;
    }
    if (pos !== body.length || out.length < 2) return null;
    return { name: name, pieces: out };
  }
  // "3 units to the right … and 2 units down" → { dx, dy }, or null
  function grMoves(s) {
    var dx = 0, dy = 0, any = false, m, re = new RegExp('(' + GR_N + ')\\s+(?:units?|unidad(?:es)?|squares?|cuadros?|blocks?|cuadras?)\\s+(?:to the |a la |hacia (?:la )?)?(right|left|up|down|derecha|izquierda|arriba|abajo)', 'g'), used = '';
    while ((m = re.exec(s))) {
      var v = grNum(m[1]).value, d = m[2];
      if (d === 'right' || d === 'derecha') dx += v; else if (d === 'left' || d === 'izquierda') dx -= v; else if (d === 'up' || d === 'arriba') dy += v; else dy -= v;
      any = true; used += m[0];
    }
    var left = s.replace(re, ' ').replace(/\b(?:and|y|then|luego|,)\b/g, ' ').replace(/[,]/g, ' ').trim();
    if (!any || left) return null;
    return { dx: dx, dy: dy };
  }
  // two or more equations to graph: where they cross (a point), or nothing else
  function grCross(text0, items, rest, sketch) {
    if (rest.length > 1 || (rest.length === 1 && !GR_CROSS_Q.test(rest[0]))) return grRefuse();
    if (items.length !== 2) return grRefuse();
    var Fs = items.map(function (t) {
      var L = grLine(t);
      if (L) return L.vertical ? { vertical: L } : grFn(fmtNum(L.m) + '*x + (' + fmtNum(L.b) + ')');
      return /^\s*(?:y|[fghpq]\s*\(\s*x\s*\))\s*=/.test(t) ? grFn(t) : null;
    });
    if (Fs.some(function (F) { return !F || F.vertical || F.kind === 'other'; })) return grRefuse();
    var X = grCrossings(Fs[0], Fs[1]);
    if (!X || !X.length) {
      // two lines that never meet (parallel) or are one line: "no solution" / "infinitely many solutions"
      var none = Fs.every(function (F) { return F.kind === 'linear' || F.kind === 'const'; }) && near(Fs[0].p.m, Fs[1].p.m, 1e-12) ? (near(Fs[0].p.b, Fs[1].p.b, 1e-12) ? 'same' : 'never') : null;
      if (!none) return grRefuse();
      return grProblem(text0, 'cross', { fns: Fs, given: items, crossings: [], none: none, ask: 'point' });
    }
    return grProblem(text0, 'cross', { fns: Fs, given: items, crossings: X, ask: 'point' });
  }
  // where two functions meet: [{ x, y }] (exact for lines and quadratics; others at whole and half numbers in −20..20)
  function grCrossings(F, G) {
    var d = function (x) { return F.f(x) - G.f(x); }, xs = [];
    var poly = fitPoly(d, 2);
    if (poly && poly.length <= 1) return null;   // the same graph or never meeting
    if (poly) xs = polyRealRoots(poly);
    else for (var k = -40; k <= 40; k++) { var x = k / 2; if (isFinite(d(x)) && near(d(x), 0, 1e-9)) xs.push(x); }
    xs = uniqSorted(xs).filter(function (x) { return isFinite(F.f(x)) && isFinite(G.f(x)); });
    // a crossing must be a number a student can write: a whole number or a simple fraction
    if (xs.some(function (x) { return fmtNum(x).length > 6 || /\./.test(fmtNum(x)); })) return null;
    return xs.map(function (x) { return { x: x, y: F.f(x) }; });
  }

  // a problem that shows a graph or a table, or moves one
  function grReadShown(text0, sents, cfg) {
    var first = sents[0], m;
    // the point (2, −3) moves 5 units to the left and 4 units up. Where does it land?
    if ((m = new RegExp('^(?:the point|el punto)\\s+(' + GR_PT + ')\\s+(?:moves|is moved|is shifted|is translated|se mueve|se traslada|se desplaza)\\s+(.+)$').exec(first))) {
      var A = grPoints(m[1])[0], mv = grMoves(m[2]);
      if (!A || !mv || sents.length !== 2 || !/^(?:where does it (?:land|end up)|where is it now|what (?:is the new point|are its new coordinates)|donde queda|donde termina|cual es el (?:nuevo )?punto(?: nuevo)?)$/.test(sents[1])) return grRefuse();
      return grProblem(text0, 'move', { from: A, dx: mv.dx, dy: mv.dy, targets: [{ x: A.x + mv.dx, y: A.y + mv.dy }] });
    }
    // the graph of y = |x| moves to y = |x − 2| + 3. Describe the move.
    if ((m = /^(?:the graph of|la grafica de)\s+(.+?)\s+(?:moves to|is moved to|is shifted to|se mueve a|se traslada a)\s+(.+)$/.exec(first))) {
      if (sents.length !== 2 || !/^(?:describe the (?:move|shift|translation|transformation)|how did it move|describe el (?:movimiento|desplazamiento|cambio)|describe la (?:traslacion|transformacion)|como se movio)$/.test(sents[1])) return grRefuse();
      var B0 = grSource(m[1]), B1 = grSource(m[2]);
      if (!B0 || !B1 || B0.kind !== B1.kind || ['abs', 'quadratic', 'sqrt'].indexOf(B0.kind) < 0 || !near(B0.p.a, B1.p.a, 1e-9) || (B0.kind === 'sqrt' && (B0.p.dir !== B1.p.dir || !near(B0.p.s, B1.p.s, 1e-9)))) return grRefuse();
      var hx = B1.p.h - B0.p.h, ky = B1.p.k - B0.p.k;
      if (near(hx, 0, 1e-12) && near(ky, 0, 1e-12)) return grRefuse();
      var eff = [];
      if (!near(hx, 0, 1e-12)) eff.push({ dir: hx > 0 ? 'right' : 'left', value: Math.abs(hx) });
      if (!near(ky, 0, 1e-12)) eff.push({ dir: ky > 0 ? 'up' : 'down', value: Math.abs(ky) });
      return grProblem(text0, 'move', { base: B0, moved: B1, effects: eff });
    }
    // use the graphs of f(x) = … and g(x) = … to solve f(x) = g(x)
    if ((m = /^(?:use the graphs of|usa las graficas de)\s+(.+?)\s+(?:to solve|to find where|para resolver|para hallar donde)\s+([fghpq])\s*\(\s*x\s*\)\s*=\s*([fghpq])\s*\(\s*x\s*\)$/.exec(first))) {
      if (sents.length !== 1) return grRefuse();
      var parts = m[1].split(/\s+(?:and|y)\s+(?=[fghpq]\s*\()/);
      if (parts.length !== 2) return grRefuse();
      var Fs = parts.map(function (t) { var mm = /^([fghpq])\s*\(\s*x\s*\)\s*=\s*(.+)$/.exec(t.trim()); return mm ? grFn(mm[2], mm[1]) : null; });
      if (Fs.some(function (F) { return !F || F.kind === 'other'; }) || Fs[0].name === Fs[1].name) return grRefuse();
      var want = [m[2], m[3]].sort().join(), have = [Fs[0].name, Fs[1].name].sort().join();
      if (want !== have) return grRefuse();
      var X = grCrossings(Fs[0], Fs[1]);
      if (!X || !X.length) return grRefuse();
      return grProblem(text0, 'cross', { fns: Fs, crossings: X, ask: 'x', draw: { fnsF: Fs } });
    }
    // the table shows f and g. x: …; f(x): …; g(x): …. For what x is f(x) = g(x)?
    if (/^(?:the table shows|la tabla muestra)\s+([fghpq])\s+(?:and|y)\s+([fghpq])$/.test(first)) {
      var T = sents.length === 3 ? grTable(sents[1]) : null;
      if (!T || T.names.length !== 2 || T.names.some(function (n) { return n === 'y'; })) return grRefuse();
      if (!/^(?:for what (?:value of )?x is|for which x is|when is|para que (?:valor de )?x es|cuando es)\s+([fghpq])\s*\(\s*x\s*\)\s*=\s*([fghpq])\s*\(\s*x\s*\)$/.test(sents[2])) return grRefuse();
      var xs = T.xs.filter(function (x, i) { return near(T.cols[T.names[0]][i], T.cols[T.names[1]][i], 1e-12); });
      if (!xs.length) return grRefuse();
      var tf = T.names.map(function (n) { return grTableFn(T, n); });
      return grProblem(text0, 'cross', { fns: tf, crossings: xs.map(function (x) { return { x: x, y: tf[0].f(x) }; }), ask: 'x', table: T, draw: { table: { xs: T.xs, cols: T.cols, names: T.names } } });
    }
    // which graph shows y = 3x + 2? A: … B: … C: …
    if ((m = /^(?:which graph (?:shows|matches|is the graph of)|which is the graph of|que grafica (?:muestra|corresponde a|es la de)|cual es la grafica de)\s+(.+)$/.exec(first))) {
      var target = grSource(m[1]);
      if (!target) return grRefuse();
      var opts = [], i;
      for (i = 1; i < sents.length; i++) {
        var om = /^([a-d])\s*[:)]\s*(.+)$/.exec(sents[i]);
        if (!om) return grRefuse();
        var OF = grSource(om[2]);
        if (!OF) return grRefuse();
        opts.push({ letter: om[1].toUpperCase(), fn: OF });
      }
      if (opts.length < 2 || opts.length > 4 || opts.some(function (o, k) { return o.letter !== 'ABCD'.charAt(k); })) return grRefuse();
      var hits = opts.filter(function (o) { return grSameGraph(o.fn, target); });
      if (hits.length !== 1) return grRefuse();
      return grProblem(text0, 'choose', { target: target, options: opts, answer: hits[0].letter, choice: true, draw: { optionsF: opts.map(function (o) { return { letter: o.letter, fns: [o.fn] }; }) } });
    }
    // the graph of f is … / the graph shows … (then questions about it), or two functions to compare
    var srcs = [], asks = null, k, cmp = null, ruleOnly = 0;
    for (k = 0; k < sents.length; k++) {
      var s = sents[k], sm;
      if ((sm = /^(?:the graph of ([fghpq])(?:\s*\(\s*x\s*\))? is|la grafica de ([fghpq])(?:\s*\(\s*x\s*\))? es)\s+(.+)$/.exec(s))) { var Fa = grSource(sm[3], sm[1] || sm[2]); if (!Fa) return grRefuse(); srcs.push(Fa); continue; }
      if ((sm = /^(?:the graph shows|la grafica muestra)\s+(.+)$/.exec(s))) { var Fb = grSource(sm[1], null); if (!Fb) return grRefuse(); srcs.push(Fb); continue; }
      if ((sm = /^(?:the graph of|la grafica de)\s+((?:y|[fghpq]\s*\(\s*x\s*\))\s*=.+?)\s+(?:is shown|se muestra)$/.exec(s))) { var Fc = grSource(sm[1], null); if (!Fc) return grRefuse(); srcs.push(Fc); continue; }
      if ((sm = /^([fghpq])\s*\(\s*x\s*\)\s*=\s*(.+)$/.exec(s)) && !/\b(?:for|para)\b/.test(sm[2])) { var Fd = grFn(sm[2], sm[1]); if (!Fd || Fd.kind === 'other') return null; ruleOnly++; srcs.push(Fd); continue; }
      if ((sm = /^(?:the table shows|la tabla muestra)\s+([fghpq])\s*:?\s*(.+)$/.exec(s))) {
        var Tb = grTable(sm[2]);
        if (!Tb || Tb.names.length !== 1 || Tb.names[0] !== sm[1]) return grRefuse();
        var Ft = grTableFn(Tb, sm[1]); Ft.table = Tb; srcs.push(Ft); continue;
      }
      if ((sm = /^(?:which function has (?:the )?|que funcion tiene (?:el |la )?)(greater|larger|bigger|higher|smaller|lower|lesser|mayor|menor)\s+(.+)$/.exec(s))) {
        var ft = grFeatureOf(sm[2]);
        if (!ft || cmp || k !== sents.length - 1) return grRefuse();
        cmp = { feature: ft, more: /greater|larger|bigger|higher|mayor/.test(sm[1]), how: 'name' }; continue;
      }
      if ((sm = /^(?:how much (greater|larger|more|bigger|higher|less|smaller|lower) is the (.+?) of ([fghpq]) than (?:the (?:.+?) of |that of )?([fghpq])|cuanto (mayor|menor|mas) es (?:el |la )?(.+?) de ([fghpq]) que (?:el|la) (?:.+? )?de ([fghpq]))$/.exec(s))) {
        var ft2 = grFeatureOf(sm[2] || sm[6]);
        if (!ft2 || cmp || k !== sents.length - 1) return grRefuse();
        cmp = { feature: ft2, more: !/less|smaller|lower|menor/.test(sm[1] || sm[5]), how: 'value', a: sm[3] || sm[7], b: sm[4] || sm[8] }; continue;
      }
      if (srcs.length <= ruleOnly) return null;   // only rules so far: function notation's ("f(x) = … If g(x) = f(x) + k …")
      var aa = grAsks(s);
      if (!aa.length) return grRefuse();
      asks = (asks || []).concat(aa);
    }
    if (!srcs.length) return null;
    if (cmp) {
      if (srcs.length !== 2 || asks || !srcs[0].name || !srcs[1].name || srcs[0].name === srcs[1].name) return grRefuse();
      var v0 = grFeature(srcs[0], cmp.feature), v1 = grFeature(srcs[1], cmp.feature);
      if (!isFinite(v0) || !isFinite(v1) || near(v0, v1, 1e-9)) return grRefuse();
      var g = { fns: srcs, feature: cmp.feature, how: cmp.how, values: {}, draw: { fnsF: srcs.filter(function (F) { return !F.table && (F.seg || F.through || F.given || F.kind === 'points'); }) } };
      g.values[srcs[0].name] = v0; g.values[srcs[1].name] = v1;
      var tbl = srcs.filter(function (F) { return F.table; })[0];
      if (tbl) g.draw.table = { xs: tbl.table.xs, cols: tbl.table.cols, names: tbl.table.names };
      if (cmp.how === 'name') { g.answer = (cmp.more ? v0 > v1 : v0 < v1) ? srcs[0].name : srcs[1].name; g.choice = true; }
      else {
        if (!g.values[cmp.a] && g.values[cmp.a] !== 0 || (!g.values[cmp.b] && g.values[cmp.b] !== 0) || cmp.a === cmp.b) return grRefuse();
        g.value = cmp.more ? g.values[cmp.a] - g.values[cmp.b] : g.values[cmp.b] - g.values[cmp.a];
        if (!(g.value > 0)) return grRefuse();
      }
      return grProblem(text0, 'compare', g);
    }
    // a rule alone ("f(x) = 2x + 1. Find f(3).") is function notation's, not a graph the problem shows
    if (ruleOnly) return null;
    if (srcs.length !== 1 || !asks || !asks.length) return grRefuse();
    var F = srcs[0], ans = [], seenT = {};
    for (k = 0; k < asks.length; k++) {
      if (seenT[asks[k].type + (asks[k].at || '')]) continue;
      seenT[asks[k].type + (asks[k].at || '')] = true;
      if (asks[k].type === 'value' && F.name && asks[k].name !== F.name) return grRefuse();
      var A0 = grAnswer(F, asks[k], cfg);
      if (!A0 || !grAnswerExact(A0, F)) return grRefuse();   // an answer with no exact form (log₂ 3) is not asked here
      ans.push({ ask: asks[k], answer: A0 });
    }
    return grProblem(text0, 'read', { fn: F, asks: ans, draw: { fnsF: [F] } });
  }
  // two graphs are the same: the same domain and ends, the same y at every x tried
  function grSameGraph(F, G) {
    if (!grSetEq(F.dom, G.dom)) return false;
    var xs = [];
    F.dom.forEach(function (iv) { [iv.lo, iv.hi, (iv.lo + iv.hi) / 2, iv.lo + 0.37, iv.hi - 0.61].forEach(function (x) { if (isFinite(x)) xs.push(x); }); });
    [-7.3, -2.1, 0, 0.5, 1.9, 4.4, 9.1].forEach(function (x) { xs.push(x); });
    for (var i = 0; i < xs.length; i++) {
      var a = F.f(xs[i]), b = G.f(xs[i]);
      if (isFinite(a) !== isFinite(b) || (isFinite(a) && !near(a, b, 1e-9))) return false;
    }
    return true;
  }

  // ---- what each problem's answer is (P.answerText in English, P.answerTextEs), its skills, the guess mark
  function grPtsText(list) { return list.map(grFmtPt).join(', '); }
  function grXsText(xs, lang) { return xs.map(function (x) { return 'x = ' + fmtNum(x); }).join(lang === 'es' ? ' o ' : ' or '); }
  var GR_DIR_ES = { up: 'arriba', down: 'abajo', left: 'izquierda', right: 'derecha' };
  function grFacts(P, cfg) {
    var g = P.graph, en, es, skills = [], k;
    if (g.mode === 'plot' || (g.mode === 'move' && g.targets)) {
      en = es = g.dim === 1 ? g.targets.map(function (p) { return fmtNum(p.x); }).join(', ') : grPtsText(g.targets);
      skills = ['found-plot-points'];
      if (cfg.maxPoints && g.targets.length > cfg.maxPoints) return grRefuse();
    } else if (g.mode === 'line') {
      g.two = grTwoPoints(g.line);
      en = grLineText(g.line) + ' (through ' + grFmtPt(g.two[0]) + ' and ' + grFmtPt(g.two[1]) + ')';
      es = grLineText(g.line) + ' (pasa por ' + grFmtPt(g.two[0]) + ' y ' + grFmtPt(g.two[1]) + ')';
      skills = [g.sketch ? 'func-graph-story' : 'linf-graph-slope-intercept'];
    } else if (g.mode === 'numline') {
      en = grIneq1Text(g.one, 'en'); es = grIneq1Text(g.one, 'es');
      skills = ['found-inequality-graph'];
    } else if (g.mode === 'ineq') {
      en = g.ineqs.map(function (I) { return grIneqText(I, 'en'); }).join('; ');
      es = g.ineqs.map(function (I) { return grIneqText(I, 'es'); }).join('; ');
      skills = [g.ineqs.length > 1 ? 'sys-ineq-system-graph' : 'sys-ineq-graph'];
    } else if (g.mode === 'cross' && g.none) {
      en = g.none === 'never' ? 'no solution' : 'infinitely many solutions'; es = g.none === 'never' ? 'sin solución' : 'infinitas soluciones';
      skills = ['sys-graph-solve'];
    } else if (g.mode === 'cross') {
      if (g.ask === 'point') { en = es = grPtsText(g.crossings); skills = [g.fns.every(function (F) { return F.kind === 'linear' || F.kind === 'const'; }) ? 'sys-graph-solve' : 'sys-intersect-solve']; }
      else { en = grXsText(g.crossings.map(function (p) { return p.x; }), 'en'); es = grXsText(g.crossings.map(function (p) { return p.x; }), 'es'); skills = ['sys-intersect-solve']; }
    } else if (g.mode === 'curve') {
      g.need = grCurveKeys(g.fn, g.labels, cfg);
      if (!g.need) return grRefuse();
      var full = grCurveAnswer(g.fn, g.need);
      if (!full) return grRefuse();
      g.full = full;
      en = full.en.join('; '); es = full.es.join('; ');
      var kind = g.fn.kind;
      skills = kind === 'quadratic' ? ['quad-graph-features'] : kind === 'abs' || kind === 'sqrt' ? ['func-graph-abs-sqrt'] : kind === 'exp' ? ['exp-graph'] :
        kind === 'piecewise' ? ['func-piecewise-graph'] : g.need.kind === 'segment' ? ['func-graph-story'] : [];
    } else if (g.mode === 'read') {
      en = g.asks.map(function (x) { return grAnswerText(x.ask, x.answer, 'en', g.fn); }).join('; ');
      es = g.asks.map(function (x) { return grAnswerText(x.ask, x.answer, 'es', g.fn); }).join('; ');
      var t0 = g.asks[0].ask.type;
      skills = [t0 === 'slope' ? 'linf-slope-graph' : t0 === 'domain' || t0 === 'range' ? 'func-domain-range' : /^(?:xint|yint|positive|negative)$/.test(t0) ? 'func-intercepts-sign' :
        /^(?:increasing|decreasing|max|min)$/.test(t0) ? 'func-increase-decrease' : t0 === 'value' ? 'func-evaluate' : 'quad-graph-features'];
    } else if (g.mode === 'compare') {
      en = es = g.how === 'name' ? g.answer : fmtNum(g.value);
      skills = ['func-compare'];
      if (g.how === 'name') P.guessAs = 'graph-compare';
    } else if (g.mode === 'choose') {
      en = es = g.answer;
      skills = ['func-graph-story'];
      P.guessAs = 'graph-choose';
    } else if (g.mode === 'move') {
      en = g.effects.map(function (e) { return e.dir + ' ' + fmtNum(e.value); }).join(', ');
      es = g.effects.map(function (e) { return GR_DIR_ES[e.dir] + ' ' + fmtNum(e.value); }).join(', ');
      skills = [g.effects.some(function (e) { return e.dir === 'left' || e.dir === 'right'; }) ? 'func-transform-horizontal' : 'func-transform-vertical'];
    }
    P.answerText = en; P.answerTextEs = es; g.skills = skills;
    // what the leak guard protects: the answer's points, x-values, numbers and sets, and the words of a boundary and a side
    var shown = grPoints(P.raw), keep = { points: [], xs: [], ys: [], numbers: [], sets: [], words: [] };
    var addPt = function (p) {
      if (!p || !isFinite(p.x) || !isFinite(p.y) || grHasPt(shown, p) || grHasPt(keep.points, p)) return;
      var q = { x: p.x, y: p.y };
      if (p.xt) q.xt = p.xt;
      if (p.yt) q.yt = p.yt;
      keep.points.push(q);
    };
    if (g.targets) g.targets.forEach(addPt);
    if (g.mode === 'line' && !g.eqFinishes) { /* the line itself is the problem's: two points of it are only protected when the problem names none */ }
    // a point said as its two numbers ("x becomes −3 and y becomes 1", "the y-value there is 3")
    var addXY = function (p) { keep.xs.push(p.x); keep.ys.push(p.y); keep.numbers.push({ value: p.x, type: 'coord' }, { value: p.y, type: 'coord' }); };
    if (g.mode === 'move' && g.targets) g.targets.forEach(addXY);
    if (g.mode === 'cross') { g.crossings.forEach(addPt); g.crossings.forEach(addXY); }
    if (g.mode === 'curve') g.need.keys.forEach(function (q) {
      (q.pts || []).forEach(addPt);
      if (q.axis !== undefined) keep.xs.push(q.axis);
      // the vertex and the zeros said as "x = 2", "y = −1" ("x = 0" stays free: "put x = 0 in" finds any y-intercept)
      if (q.key === 'vertex' || q.key === 'zeros') q.pts.forEach(function (p) { if (!near(p.x, 0, 1e-12)) keep.xs.push(p.x); });
      if (q.key === 'vertex') q.pts.forEach(function (p) { keep.ys.push(p.y); keep.numbers.push({ value: p.y, type: 'vertex' }); });
      if (q.key === 'yint') q.pts.forEach(function (p) { keep.numbers.push({ value: p.y, type: 'yint' }); });
    });
    if (g.mode === 'read') g.asks.forEach(function (x) {
      var A = x.answer;
      if (A.point) addPt(A.point);
      if (A.zeros) A.zeros.forEach(function (z) { addPt({ x: z, y: 0 }); keep.xs.push(z); });
      if (A.value !== undefined) keep.numbers.push({ value: A.value, type: x.ask.type });
      if (A.axis !== undefined) keep.xs.push(A.axis);
      if (A.set) keep.sets.push({ set: A.set, letter: A.letter, type: x.ask.type });
    });
    if (g.mode === 'compare') { if (g.how === 'value') keep.numbers.push({ value: g.value, type: 'value' }); }
    if (g.mode === 'numline') { keep.words.push({ kind: 'dot', right: g.one.closed ? 'closed' : 'open' }); keep.words.push({ kind: 'side1', right: g.one.dir === 'gt' ? 'right' : 'left' }); }
    if (g.mode === 'ineq') g.ineqs.forEach(function (I) { keep.words.push({ kind: 'line', right: I.strict ? 'dashed' : 'solid' }); keep.words.push({ kind: 'side', right: I.side }); });
    g.keep = keep;
    return P;
  }
  // a full answer to a curve problem, part by part (English and Spanish): the key points it needs, then more points
  // until the count is reached (whole x-values near the key points, both sides of a vertex)
  function grCurveAnswer(F, need) {
    var en = [], es = [], have = [], i;
    var push = function (p) { if (!grHasPt(have, p)) have.push(p); };
    need.keys.forEach(function (q) {
      var lab = GR_LABEL_TEXT[q.key];
      if (q.pts) { en.push(lab[0] + ' ' + grPtsText(q.pts)); es.push(lab[1] + ' ' + grPtsText(q.pts)); q.pts.forEach(push); }
      else if (q.axis !== undefined) { en.push(lab[0] + ' x = ' + fmtNum(q.axis)); es.push(lab[1] + ' x = ' + fmtNum(q.axis)); }
      else if (q.y !== undefined) { en.push(lab[0] + ' y = ' + fmtNum(q.y)); es.push(lab[1] + ' y = ' + fmtNum(q.y)); }
      else if (q.ends) q.ends.forEach(function (e) {
        var p = { x: e.x, y: e.y };
        en.push((e.closed ? 'closed dot at ' : 'open dot at ') + grFmtPt(p)); es.push((e.closed ? 'punto cerrado en ' : 'punto abierto en ') + grFmtPt(p));
        if (e.closed) push(p);
      });
    });
    // more points: whole numbers out from the turn (or 0), on the graph, each piece in turn
    var centers = F.kind === 'piecewise' ? F.pieces.map(function (pc) { return isFinite(pc.iv.lo) && isFinite(pc.iv.hi) ? (pc.iv.lo + pc.iv.hi) / 2 : isFinite(pc.iv.lo) ? pc.iv.lo + 1 : pc.iv.hi - 1; }) :
      [F.kind === 'abs' || F.kind === 'quadratic' || F.kind === 'sqrt' ? F.p.h : 0];
    var extra = [], want = Math.max(need.points, F.kind === 'piecewise' ? 0 : 0);
    var perPiece = F.kind === 'piecewise' ? F.pieces.map(function () { return 0; }) : null;
    var pieceOf = function (p) { if (!perPiece) return -1; for (var j = 0; j < F.pieces.length; j++) if (grInSet([F.pieces[j].iv], p.x) && near(F.pieces[j].f(p.x), p.y, 1e-9)) return j; return -1; };
    if (perPiece) {
      // an end counts for a piece the way grDoneCurve counts it: a closed dot only inside the piece, an open dot at its end
      need.keys.forEach(function (q) { (q.ends || []).forEach(function (e) { for (var j = 0; j < F.pieces.length; j++) if (near(F.pieces[j].m * e.x + F.pieces[j].b, e.y, 1e-9) && (near(F.pieces[j].iv.lo, e.x, 1e-12) || near(F.pieces[j].iv.hi, e.x, 1e-12)) && (e.closed ? grInSet([F.pieces[j].iv], e.x) : true)) perPiece[j]++; }); });
      have.forEach(function (p) { var j = pieceOf(p); if (j >= 0 && !need.keys.some(function (q) { return q.ends; })) perPiece[j]++; });
    }
    for (var c = 0; c < centers.length; c++) {
      for (var step = 1; step <= 6; step++) {
        var done = perPiece ? perPiece[c] >= need.perPiece : have.length + extra.length >= want && (!need.bothSides || (grHasSide(have.concat(extra), F.p.h, -1) && grHasSide(have.concat(extra), F.p.h, 1)));
        if (done) break;
        // one step out on each side (a V needs both), the center itself last
        var cands = [Math.round(centers[c]) + step, Math.round(centers[c]) - step];
        if (step === 1) cands.push(Math.round(centers[c]));
        for (i = 0; i < cands.length; i++) {
          var x = cands[i], y = F.f(x);
          if (!isFinite(y) || Math.abs(y) > 1e6 || !near(y, Math.round(y * 4) / 4, 1e-9)) continue;
          var q = { x: x, y: y };
          if (grHasPt(have, q) || grHasPt(extra, q)) continue;
          if (perPiece) { var pj = pieceOf(q); if (pj !== c || perPiece[c] >= need.perPiece) continue; perPiece[c]++; }
          else if (have.length + extra.length >= want && (!need.bothSides || grHasSide(have.concat(extra), F.p.h, x < F.p.h ? -1 : 1))) continue;
          extra.push(q);
        }
      }
    }
    if (perPiece && perPiece.some(function (n) { return n < need.perPiece; })) return null;
    if (!perPiece && (have.length + extra.length < want || (need.bothSides && !(grHasSide(have.concat(extra), F.p.h, -1) && grHasSide(have.concat(extra), F.p.h, 1))))) return null;
    if (extra.length) { en.push(grPtsText(extra)); es.push(grPtsText(extra)); }
    return { en: en, es: es, points: have.concat(extra) };
  }
  function grHasSide(pts, h, s) { return pts.some(function (p) { return s < 0 ? p.x < h - 1e-12 : p.x > h + 1e-12; }); }

  // ---- reading one line
  // a numbers-only statement ("2(1) − 1 = 1", "0 > 2(0) − 1"): true or false, or null when the line is something else
  function grArith(raw) {
    var t = String(raw);
    if (t.indexOf(':') >= 0) t = t.slice(t.lastIndexOf(':') + 1);   // "test (0, 0): 0 > 2(0) − 1"
    t = t.replace(/\b(?:true|false|verdadero|falso|verdad|cierto|yes|no|si|sí|so|then|entonces|asi que|test|prueba|check|comprueba)\b/gi, ' ').replace(/[,;]\s*$/, '');
    if (!/[=<>≤≥]/.test(t) || /[a-z]/i.test(t.replace(/sqrt|abs|√/g, ''))) return null;
    var L;
    try { L = parseLine(normalize(grBars(t))); } catch (e) { L = null; }
    if (!L || L.error || L.kind !== 'statement' || L.special || L.vars.length) return null;
    var truth = stmtTruth(L, 0), negated = /\b(?:false|falso|not true|no es verdad)\b/i.test(raw);
    return negated ? !truth : truth;
  }
  // "f(2) = 3", "f(2) = 2(2) − 1 = 3", "y = 2(1) − 1 = 1": true or false, or null (the line is something else)
  function grClaim(raw, fns) {
    var t = String(raw).trim(), m = new RegExp('^([fghpq])\\s*\\(\\s*(' + GR_N + ')\\s*\\)\\s*=\\s*(.+)$', 'i').exec(t.replace(/[−‒–—﹣－]/g, '-'));
    var parts, want = null;
    if (m) {
      var F = null;
      for (var i = 0; i < (fns || []).length; i++) if (fns[i] && fns[i].name === m[1].toLowerCase()) F = fns[i];
      if (!F) return null;
      var at = grNum(m[2]).value;
      want = F.f(at);
      if (!isFinite(want) && F.tableLinear) want = F.p.m * at + F.p.b;
      parts = m[3].split('=');
    } else {
      var y = /^\s*y\s*=\s*(.+)$/i.exec(t);
      if (!y || /[a-z]/i.test(y[1].replace(/sqrt|abs|√/g, ''))) return null;
      parts = y[1].split('=');
      if (parts.length < 2) return null;   // "y = 3" alone is a line, not a calculation
    }
    var vals = parts.map(function (p) { return grNum(p); });
    if (vals.some(function (v) { return !v; })) return null;
    if (want === null) want = vals[0].value;
    return isFinite(want) && vals.every(function (v) { return near(v.value, want, 1e-9); });
  }
  // a line's label: { type, rest } (vertex, zeros, y-intercept, domain, open dot, …), or null
  var GR_LINE_LABELS = [
    ['open', /^(?:open|hollow|empty|abiert[oa]|vaci[oa]|hueco)\s+(?:dot|circle|point|punto|circulo)\s*(?:at|en)?\s*|^(?:punto|circulo)\s+(?:abierto|vacio|hueco)\s*(?:en)?\s*/],
    ['closed', /^(?:closed|filled|solid|full|cerrad[oa]|relleno|lleno)\s+(?:dot|circle|point|punto|circulo)\s*(?:at|en)?\s*|^(?:punto|circulo)\s+(?:cerrado|relleno|lleno)\s*(?:en)?\s*/],
    ['vertex', /^(?:the\s+|el\s+)?(?:vertex|vertice)\s*(?:is|es|at|en|:|=)?\s*/], ['axis', /^(?:the\s+|el\s+)?(?:axis of symmetry|axis|eje de simetria|eje)\s*(?:is|es|:)?\s*/],
    ['zeros', /^(?:the\s+|los\s+|las\s+)?(?:zeros|zeroes|zero|ceros|cero|x-intercepts?|x intercepts?|interceptos? con el eje x|intersecci(?:on|ones) con el eje x|roots|raices)\s*(?:are|is|son|es|at|en|:|=)?\s*/],
    ['yint', /^(?:the\s+|el\s+|la\s+)?(?:y-intercept|y intercept|intercepto con el eje y|interseccion con el eje y|intercepto en y|b)\s*(?:is|es|at|en|:|=)?\s*/],
    ['asymptote', /^(?:the\s+|la\s+)?(?:horizontal\s+)?(?:asymptote|asintota)(?:\s+horizontal)?\s*(?:is|es|at|en|:)?\s*/],
    ['endpoint', /^(?:the\s+|el\s+)?(?:end ?point|starting point|start|extremo|punto inicial)\s*(?:is|es|at|en|:|=)?\s*/],
    ['domain', /^(?:the\s+|el\s+)?(?:domain|dominio)\s*(?:is|es|:)?\s*/], ['range', /^(?:the\s+|el\s+)?(?:range|rango|recorrido)\s*(?:is|es|:)?\s*/],
    ['positive', /^(?:f\s+is\s+|f\s+es\s+)?(?:positive|positiva|positivo)\s*(?:when|on|for|cuando|en|:)?\s*/], ['negative', /^(?:f\s+is\s+|f\s+es\s+)?(?:negative|negativa|negativo)\s*(?:when|on|for|cuando|en|:)?\s*/],
    ['increasing', /^(?:f\s+is\s+|f\s+es\s+)?(?:increasing|creciente|crece)\s*(?:when|on|for|cuando|en|:)?\s*/], ['decreasing', /^(?:f\s+is\s+|f\s+es\s+)?(?:decreasing|decreciente|decrece)\s*(?:when|on|for|cuando|en|:)?\s*/],
    ['max', /^(?:the\s+|el\s+)?(?:maximum(?: value| point)?|maximo|valor maximo|max)\s*(?:is|es|at|en|:|=)?\s*/], ['min', /^(?:the\s+|el\s+)?(?:minimum(?: value| point)?|minimo|valor minimo|min)\s*(?:is|es|at|en|:|=)?\s*/],
    ['slope', /^(?:the\s+|la\s+)?(?:slope|pendiente|m)\s*(?:is|es|:|=)?\s*/]
  ];
  function grLabelOf(part) {
    var t = grFlat(part);
    for (var i = 0; i < GR_LINE_LABELS.length; i++) {
      var m = GR_LINE_LABELS[i][1].exec(t);
      if (m && m[0].trim() && (m[0].length < t.length || /^(?:open|closed)$/.test(GR_LINE_LABELS[i][0]))) {
        // "b = 3" and "m = 2" need their "=" (a lone "b" or "m" word is not a label)
        if (/^(?:b|m)\b/.test(t) && !/^(?:b|m)\s*(?:=|:|is|es)/.test(t)) continue;
        return { type: GR_LINE_LABELS[i][0], rest: t.slice(m[0].length).trim() };
      }
    }
    return null;
  }
  // a number line answer: { dot: 'open' | 'closed', at, side: 'left' | 'right' } (any of them may be missing), or null
  function grDotDesc(t) {
    var d = {}, any = false, m;
    if (/\b(?:open|hollow|empty|abiert[oa]|vaci[oa]|hueco)\b/.test(t)) { d.dot = 'open'; any = true; }
    if (/\b(?:closed|filled|solid|cerrad[oa]|relleno|llen[oa])\b/.test(t)) { if (d.dot) return null; d.dot = 'closed'; any = true; }
    if ((m = new RegExp('\\b(?:at|en)\\s+(' + GR_N + ')').exec(t))) { d.at = grNum(m[1]).value; any = true; }
    var L = /\b(?:left|izquierda)\b/.test(t), R = /\b(?:right|derecha)\b/.test(t);
    if (L && R) return null;
    if (L || R) { d.side = L ? 'left' : 'right'; any = true; }
    var rest = t.replace(/\b(?:open|hollow|empty|closed|filled|solid|abiert[oa]|vaci[oa]|hueco|cerrad[oa]|relleno|llen[oa]|circle|dot|point|circulo|punto|at|en|shaded?|shading|sombreado|sombrea|sombreada|to|the|a|la|hacia|arrow|flecha|line|linea|and|y|left|right|izquierda|derecha|del|de|lado|side|toward|towards|el|on|with|con|una|un|an)\b/g, ' ').replace(new RegExp(GR_N, 'g'), ' ').replace(/[,;.:]/g, ' ').trim();
    return any && !rest ? d : null;
  }
  // one part of a two-letter inequality answer: { type: 'dashed' | 'solid', line, ineq, side, testIn, testPt }, or null
  function grIneqDesc(part) {
    var t = grFlat(part), d = {}, any = false, m;
    if (/\b(?:dashed|dotted|broken|discontinua|punteada|entrecortada)\b/.test(t)) { d.type = 'dashed'; any = true; }
    if (/\b(?:solid|unbroken|continua|solida|llena)\b/.test(t)) { if (d.type) return null; d.type = 'solid'; any = true; }
    // the side, by a word or by a test point ("the side with (0, 0)", "del lado de (0, 0)")
    var sp = new RegExp('(?:side|region|half|lado|region|mitad)\\s+(?:with|that has|containing|that contains|where|con|de|que tiene|que contiene|donde esta)\\s+(' + GR_PT + ')|(?:toward|towards|hacia)\\s+(' + GR_PT + ')').exec(t);
    if (sp) { d.testPt = grPoints(sp[1] || sp[2])[0]; if (!d.testPt) return null; any = true; t = t.slice(0, sp.index) + ' ' + t.slice(sp.index + sp[0].length); }
    var sides = [];
    if (/\b(?:above|over|arriba|encima|por encima)\b/.test(t)) sides.push('above');
    if (/\b(?:below|under|abajo|debajo|por debajo)\b/.test(t)) sides.push('below');
    if (/\b(?:left|izquierda)\b/.test(t)) sides.push('left');
    if (/\b(?:right|derecha)\b/.test(t)) sides.push('right');
    if (sides.length > 1) return null;
    if (sides.length) { d.side = sides[0]; any = true; }
    // the boundary: what is left once the words are out
    var segs = grSplitTop(t, ','), eq = null;
    for (var i = 0; i < segs.length; i++) {
      var mo = grMathOnly(segs[i].replace(/\b(?:shaded|shade|shading|sombreado|sombrea|sombreada)\b[^,]*$/, ''));
      if (/[=<>]/.test(mo)) { if (eq) return null; eq = mo; }
    }
    if (eq) {
      if (/[<>]/.test(eq)) { d.ineq = grIneq(eq); if (!d.ineq) return null; }
      else { d.line = grLine(eq); if (!d.line) return null; }
      any = true;
    }
    return any ? d : null;
  }
  // the x-values a line gives ("x = 2", "x = −1 or x = 2", "x = −1, 2", "−2 and 4"), or null
  function grXValues(t) {
    var s = grFlat(t).replace(/^(?:the\s+)?(?:answer|solution|solucion|respuesta)\s*(?:is|es|:)?\s*/, '');
    if (!/^(?:x\s*=|[-+]?\d|[-+]?\.\d)/.test(s) || /[<>]|y\s*=/.test(s)) return null;
    var rest = s.replace(/\bx\s*=/g, ' ').replace(/\b(?:or|and|o|y)\b/g, ',');
    var vals = rest.split(/\s*,\s*/).filter(function (x) { return x.trim(); }).map(grNum);
    if (!vals.length || vals.some(function (v) { return !v; })) return null;
    return vals.map(function (v) { return v.value; });
  }
  // an equation in one letter ("−6x = −12", "(x − 1)(x − 3) = 0", "2y = 6", "−3(2) + 2 = y"): { v, set } with its exact
  // solution set (describeSet), or null when the line is something else
  function grSolve1(raw) {
    var s0 = String(raw == null ? '' : raw);
    if (!/=/.test(s0) || /[<>≤≥≠]|!=/.test(s0)) return null;
    var L;
    try { L = parseLine(normalize(grBars(s0))); } catch (e) { L = null; }
    if (!L || L.error || L.kind !== 'statement' || L.special || !L.vars || L.vars.length !== 1) return null;
    var S0;
    try { S0 = describeSet(L, L.vars[0]); } catch (e2) { S0 = null; }
    if (!S0) return null;
    return { v: L.vars[0], set: S0 };
  }
  function grTag(list, tag) { if (list.indexOf(tag) < 0) list.push(tag); return list; }

  // ---- one line, judged: { status: 'ok' | 'side' | 'wrong' | 'unreadable', tags, key, params }
  function grSideLine(raw, P) {
    var fns = P.graph.fns || (P.graph.fn ? [P.graph.fn] : P.graph.base ? [P.graph.base] : []);
    var c = grClaim(raw, fns);
    if (c === null) c = grArith(raw);
    if (c === null) return null;
    return c ? { status: 'side' } : { status: 'wrong', reason: 'false-arithmetic', tags: [] };
  }
  function grWrong(key, tags) { return { status: 'wrong', key: key, tags: tags || [] }; }
  function grUnread(P) { var m = P.graph.mode; return { status: 'unreadable', key: 'err-graph-line-' + (m === 'move' ? 'plot' : m) }; }

  // a point that is not on a graph (or not asked for): what slip it may be
  function grPointTags(p, onGraph, extra) {
    var tags = [];
    if (!near(p.x, p.y, 1e-12) && onGraph({ x: p.y, y: p.x })) tags.push('coordinates-swapped');
    if (extra) extra(tags);
    if (!tags.length && ((!near(p.y, 0, 1e-12) && onGraph({ x: p.x, y: -p.y })) || (!near(p.x, 0, 1e-12) && onGraph({ x: -p.x, y: p.y })))) tags.push('sign');
    return tags;
  }
  function grJudgePlot(P, st, raw) {
    var g = P.graph, t = grFlat(raw), pts = grPoints(raw);
    if (g.dim === 1) {
      var vs = grXValues(t.replace(/^(?:a\s+|the\s+|un\s+|el\s+)?(?:point|punto|dot)\s+(?:at|en)\s+/, '').replace(/\b(?:point|punto|dot)s?\s+(?:at|en)\s+/g, ''));
      if (!vs) { var s1 = grSideLine(raw, P); return s1 || grUnread(P); }
      pts = vs.map(function (x) { return { x: x, y: 0 }; });
    }
    if (!pts.length) { var s2 = grSideLine(raw, P); if (s2) return s2; return /^\s*\(/.test(raw) || /\d/.test(raw) ? grUnread(P) : grUnread(P); }
    var leftover = grMathOnly(String(raw).replace(new RegExp(GR_PT, 'g'), ' ').replace(/,|\band\b|\by\b/g, ' ')).replace(/[−\-]?\d+(?:\.\d+)?(?:\/\d+)?/g, '').trim();
    if (g.dim !== 1 && leftover && !/^[.;]*$/.test(leftover)) return grUnread(P);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (grHasPt(g.targets, p)) { if (!grHasPt(st.found, p)) st.found.push(p); continue; }
      // a move done one axis at a time: the point after only the left / right part, or only the up / down part
      if (g.mode === 'move' && (grSamePt(p, { x: g.from.x + g.dx, y: g.from.y }) || grSamePt(p, { x: g.from.x, y: g.from.y + g.dy }))) continue;
      var inT = function (q) { return grHasPt(g.targets, q); };
      var tags = grPointTags(p, inT, function (tg) {
        if (g.mode === 'move' && (grSamePt(p, { x: g.from.x - g.dx, y: g.from.y + g.dy }) || grSamePt(p, { x: g.from.x + g.dx, y: g.from.y - g.dy }) || grSamePt(p, { x: g.from.x - g.dx, y: g.from.y - g.dy }))) grTag(tg, 'sign');
        if (g.fn && g.targets.some(function (q) { return near(q.x, p.x, 1e-12); }) && !tg.length) grTag(tg, 'y-arithmetic');
      });
      return grWrong(g.dim === 1 ? 'gr-why-value' : 'gr-why-target', tags);
    }
    return { status: 'ok' };
  }
  function grDonePlot(P, st) { return P.graph.targets.every(function (p) { return grHasPt(st.found, p); }); }

  function grLineSlipTags(L, M) {
    var tags = [];
    if (L.vertical || M.vertical) { if ((L.vertical && !M.vertical && near(M.m, 0, 1e-12) && near(M.b, L.x, 1e-9)) || (M.vertical && !L.vertical && near(L.m, 0, 1e-12) && near(L.b, M.x, 1e-9))) tags.push('coordinates-swapped'); return tags; }
    if (!near(L.m, 0, 1e-12) && !near(Math.abs(L.m), 1, 1e-12) && near(M.m, 1 / L.m, 1e-9)) tags.push('slope-flipped');
    else if ((!near(L.m, 0, 1e-12) && near(M.m, -L.m, 1e-9) && near(M.b, L.b, 1e-9)) || (!near(L.b, 0, 1e-12) && near(M.m, L.m, 1e-9) && near(M.b, -L.b, 1e-9))) tags.push('sign');
    return tags;
  }
  function grJudgeLine(P, st, raw) {
    var g = P.graph, L = g.line, t = grFlat(raw), lab = grLabelOf(raw), m;
    // "y = 2x + 1 (through (0, 1) and (1, 3))" (the engine's own answer): the equation, then the points
    if ((m = /^(.*?\S)\s*\(\s*((?:through|passes through|pasa por)\s+.*)\)\s*\.?$/i.exec(String(raw))) && /=/.test(m[1])) {
      var r1 = grJudgeLine(P, st, m[1]);
      if (r1.status !== 'ok' && r1.status !== 'side') return r1;
      return grJudgeLine(P, st, m[2]);
    }
    // the intercepts, labeled: "x-intercept (2, 0)", "x-intercept: 2", "y-intercept (0, 3)"
    var xi = L.vertical ? L.x : near(L.A, 0, 1e-12) ? null : L.C / L.A, yi = L.vertical ? null : L.b;
    if (lab && (lab.type === 'zeros' || (lab.type === 'yint' && grPoints(raw).length))) {
      var lp = grPoints(lab.rest), isX = lab.type === 'zeros';
      if (!lp.length) {
        var lv = isX ? grXValues(lab.rest) : null;
        if (!lv || lv.length !== 1) return grUnread(P);
        lp = [{ x: lv[0], y: 0 }];
      }
      if (lp.length !== 1 || grMathOnly(lab.rest.replace(new RegExp(GR_PT, 'g'), ' ')).trim()) return grUnread(P);
      var ip = lp[0], want0 = isX ? (xi === null ? null : { x: xi, y: 0 }) : (yi === null ? null : { x: 0, y: yi });
      if (want0 && grSamePt(ip, want0)) { if (!grHasPt(st.found, ip)) st.found.push(ip); return { status: 'ok' }; }
      // the other intercept, or this one's number on the other axis: intercept-axis-swap
      var swaps = [];
      if (yi !== null) swaps.push({ x: 0, y: yi }, { x: yi, y: 0 });
      if (xi !== null) swaps.push({ x: xi, y: 0 }, { x: 0, y: xi });
      if (swaps.some(function (q) { return grSamePt(q, ip) && !(want0 && grSamePt(q, want0)); })) return grWrong(grOnLine(L, ip) ? 'gr-why-label' : 'gr-why-point', ['intercept-axis-swap']);
      return grWrong(grOnLine(L, ip) ? 'gr-why-label' : 'gr-why-point', grPointTags(ip, function (q) { return grOnLine(L, q); }));
    }
    if (lab && lab.type === 'slope') {
      var sv = grNum(lab.rest.replace(/^=\s*/, ''));
      if (!sv || L.vertical) return grUnread(P);
      if (near(sv.value, L.m, 1e-9)) return { status: 'ok' };
      return grWrong('gr-why-line', !near(L.m, 0, 1e-12) && !near(Math.abs(L.m), 1, 1e-12) && near(sv.value, 1 / L.m, 1e-9) ? ['slope-flipped'] : near(sv.value, -L.m, 1e-9) ? ['sign'] : []);
    }
    if (lab && lab.type === 'yint' && !grPoints(raw).length) {
      var bv = grNum(lab.rest.replace(/^=\s*/, ''));
      if (!bv || L.vertical) return grUnread(P);
      return near(bv.value, L.b, 1e-9) ? { status: 'ok' } : grWrong('gr-why-line', near(bv.value, -L.b, 1e-9) ? ['sign'] : []);
    }
    var pts = grPoints(raw);
    if (pts.length) {
      var words = grMathOnly(t.replace(new RegExp(GR_PT, 'g'), ' ').replace(/,|\band\b|\by\b/g, ' ').replace(/\b(?:through|passes through|goes through|the line|line|pasa por|la recta|recta|que|points?|puntos?|y-intercept|intercepto con el eje y)\b/g, ' ')).trim();
      if (words) return grUnread(P);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        if (grOnLine(L, p)) { if (!grHasPt(st.found, p)) st.found.push(p); continue; }
        var prev = st.found[st.found.length - 1];
        var tags = grPointTags(p, function (q) { return grOnLine(L, q); }, function (tg) {
          if (L.vertical || near(L.m, 0, 1e-12) || near(Math.abs(L.m), 1, 1e-12)) return;
          var flip = function (q, from) { return near(q.y - from.y, (q.x - from.x) / L.m, 1e-9) && !near(q.x, from.x, 1e-12); };
          if (flip(p, { x: 0, y: L.b }) || (prev && flip(p, prev))) grTag(tg, 'slope-flipped');
        });
        return grWrong('gr-why-point', tags);
      }
      return { status: 'ok' };
    }
    var M = grLine(raw.replace(/^\s*(?:the\s+)?(?:line|equation|la recta|recta|ecuacion|ecuación)\s*:?\s*/i, ''));
    if (M) {
      if (grSameLine(L, M)) { st.eq = true; return { status: 'ok' }; }
      // work toward an intercept ("3x = 6", "x = 2", "2y = 6", "y = 3" for 3x + 2y = 6): one letter, the intercept's value
      var E1 = !L.vertical && !near(L.m, 0, 1e-12) ? grSolve1(raw) : null;
      if (E1 && (E1.v === 'x' || E1.v === 'y') && E1.set.points.length === 1 && !E1.set.intervals.length && !E1.set.all && !E1.set.none) {
        var iv = E1.v === 'x' ? xi : yi;
        if (iv !== null && grClose(E1.set.points[0], iv)) return { status: 'ok' };
      }
      return grWrong('gr-why-line', grLineSlipTags(L, M));
    }
    var sd = grSideLine(raw, P);
    return sd || grUnread(P);
  }
  function grDoneLine(P, st) { return st.found.length >= 2 || (P.graph.eqFinishes && st.eq); }

  function grJudgeNumline(P, st, raw) {
    var g = P.graph, N = g.one, t = grFlat(raw), N2 = grIneq1(raw);
    if (N2) {
      if (N2.v !== N.v) return grUnread(P);
      if (near(N2.c, N.c, 1e-9) && N2.dir === N.dir && N2.closed === N.closed) {
        if (!g.isolated && new RegExp('^\\s*' + N.v + '\\s*(?:<=|>=|<|>)').test(normalize(raw))) st.done = true;
        return { status: 'ok' };
      }
      var tg = [];
      if (near(N2.c, N.c, 1e-9) && N2.dir === N.dir) tg.push('endpoint');
      else if (near(N2.c, N.c, 1e-9)) tg.push(grNeedsFlip(g.given) ? 'inequality-flip' : 'changed-symbol');
      return grWrong('gr-why-set', tg);
    }
    var d = grDotDesc(t);
    if (!d) { var sd = grSideLine(raw, P); return sd || grUnread(P); }
    if (d.at !== undefined && !near(d.at, N.c, 1e-9)) return grWrong('gr-why-value', []);
    if (d.dot && d.dot !== (N.closed ? 'closed' : 'open')) return grWrong('gr-why-dot', ['endpoint']);
    if (d.side && d.side !== (N.dir === 'gt' ? 'right' : 'left')) return grWrong('gr-why-side', ['shaded-wrong-side']);
    if (d.dot) st.dot = true; if (d.side) st.side = true; if (d.at !== undefined) st.at = true;
    if (st.dot && st.side && st.at) st.done = true;
    return { status: 'ok' };
  }
  // the problem's inequality had x times a negative number (writing x alone turns the sign around)
  function grNeedsFlip(text) {
    var s = normalize(String(text || '')), m = /^(.*?)(<=|>=|<|>)(.*)$/.exec(s);
    if (!m) return false;
    var D = parseExpr('(' + m[1] + ') - (' + m[3] + ')');
    if (D.error || D.vars.length !== 1) return false;
    var Lx = parseExpr(m[1]);
    if (Lx.error) return false;
    var a = evalAt(Lx, 1) - evalAt(Lx, 0), R = parseExpr(m[3]), b = R.error ? 0 : evalAt(R, 1) - evalAt(R, 0);
    return (a !== 0 && a < 0 && b === 0) || (a === 0 && b > 0);
  }

  function grJudgeIneq(P, st, raw) {
    var g = P.graph, parts = grSplitTop(raw, ';');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i], t = grFlat(part);
      // a point in the region: "(0, 3) is in the solution", "(0, 3) está en la solución"
      var pr = new RegExp('^(' + GR_PT + ')\\s+(?:is in|is a solution|lies in|esta en|es (?:una )?solucion)\\b').exec(t);
      if (pr) {
        var q = grPoints(pr[1])[0], inAll = q && g.ineqs.every(function (I) { return I.holds(q.x, q.y); });
        if (!q) return grUnread(P);
        if (!inAll) return grWrong('gr-why-side', ['shaded-wrong-side']);
        st.region = true; continue;
      }
      var a = grArith(part);
      if (a !== null) { if (!a) return { status: 'wrong', reason: 'false-arithmetic', tags: [] }; continue; }
      var d = grIneqDesc(part);
      if (!d) return grUnread(P);
      var line = d.ineq ? d.ineq.line : d.line, k = -1, j;
      if (line) { for (j = 0; j < g.ineqs.length; j++) if (grSameLine(g.ineqs[j].line, line)) k = j; }
      else if (g.ineqs.length === 1) k = 0;
      else return grUnread(P);
      if (k < 0) {
        var guess = g.ineqs[Math.min(i, g.ineqs.length - 1)];
        return grWrong('gr-why-line', grLineSlipTags(guess.line, line));
      }
      var I = g.ineqs[k], rec = st.parts[k] = st.parts[k] || {};
      rec.line = true;
      if (d.ineq) {
        var sameSide = d.ineq.side === I.side, sameStrict = d.ineq.strict === I.strict;
        if (!sameSide) return grWrong('gr-why-side', [I.yCoef < 0 && g.given && grFlat(g.given[k] || '').indexOf('y') >= 0 ? 'inequality-flip' : 'changed-symbol']);
        if (!sameStrict) return grWrong('gr-why-boundary', ['endpoint']);
      }
      if (d.type) { if ((d.type === 'dashed') !== I.strict) return grWrong('gr-why-boundary', ['boundary-dashed-solid']); rec.type = true; }
      if (d.side || d.testPt) {
        var holds = d.testPt ? (grOnLine(I.line, d.testPt) ? null : I.holds(d.testPt.x, d.testPt.y)) : grSideHolds(I, d.side);
        if (holds === null) return grUnread(P);
        if (!holds) return grWrong('gr-why-side', ['shaded-wrong-side']);
        rec.side = true;
      }
    }
    return { status: 'ok' };
  }
  function grDoneIneq(P, st) { return P.graph.ineqs.every(function (I, k) { return st.parts[k] && st.parts[k].type && st.parts[k].side; }); }

  // "no solution" / "they never cross" / "parallel" ('never'); "infinitely many solutions" / "the same line" ('same')
  var GR_NONE_WORDS = /^(?:(?:so|then|the answer is|answer|asi que|entonces|la respuesta es|respuesta)\s*:?\s*)?(?:(?:there is |there are |it has |hay |tiene )?(?:no solutions?|no real solutions?|none|no crossing|no point of intersection|no intersection|sin solucion|no (?:tiene|hay) solucion|ninguna(?: solucion)?|ninguno|no se (?:cruzan|cortan|intersecan|encuentran)|nunca se (?:cruzan|cortan|encuentran))|(?:they|the lines|the graphs) (?:do not|don'?t|never|will never) (?:cross|meet|intersect)|(?:they are |the lines are )?parallel(?: lines)?(?:, so (?:there is )?no solution)?|(?:son |las rectas son )?paralelas(?:, (?:asi que|entonces) no hay solucion)?)$/;
  var GR_SAME_WORDS = /^(?:(?:so|then|the answer is|answer|asi que|entonces|la respuesta es|respuesta)\s*:?\s*)?(?:(?:there are |it has |hay |tiene )?(?:infinitely many(?: solutions| points)?|infinite solutions|infinitas soluciones|soluciones infinitas|infinitos puntos)|(?:they are |it is |the lines are )?the same line|(?:son |es )?la misma recta|every point(?: on the line)?|todos los puntos(?: de la recta)?)$/;
  function grJudgeCross(P, st, raw) {
    var g = P.graph, t = grFlat(raw), on = function (F, p) { return grOn(F, p); };
    var tw = t.replace(/[.!]+$/, '').trim();
    if (GR_NONE_WORDS.test(tw) || GR_SAME_WORDS.test(tw)) {
      var said = GR_NONE_WORDS.test(tw) ? 'never' : 'same';
      if (g.none === said) { st.none = true; return { status: 'ok' }; }
      return grWrong('gr-why-count', []);
    }
    // two lines that never meet: a false statement right after an equation with no solution ("−1 = 3") ends the algebra
    if (g.none === 'never' && st.contra && grArith(raw) === false) return { status: 'ok' };
    var xy = new RegExp('^x\\s*=\\s*(' + GR_N + ')\\s*(?:,|;|and|y)\\s*y\\s*=\\s*(' + GR_N + ')$').exec(t);
    var pts = xy ? [{ x: grNum(xy[1]).value, y: grNum(xy[2]).value }] : grPoints(raw);
    if (pts.length) {
      var words = grMathOnly(t.replace(new RegExp(GR_PT, 'g'), ' ').replace(/,|\band\b|\by\b/g, ' ').replace(/\b(?:they (?:cross|meet) at|the lines cross at|cross at|meet at|se cruzan en|se cortan en|crossing|punto|point|solution|solucion|intersection|interseccion)\b/g, ' ')).trim();
      if (!xy && words) return grUnread(P);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], hits = g.fns.filter(function (F) { return on(F, p); }).length;
        if (hits === g.fns.length) { if (!grHasPt(st.found, p)) st.found.push(p); continue; }
        if (hits > 0) continue;
        var tags = grPointTags(p, function (q) { return grHasPt(g.crossings, q); });
        return grWrong('gr-why-cross', tags);
      }
      return { status: 'ok' };
    }
    var xs = grXValues(t);
    if (xs) {
      for (var j = 0; j < xs.length; j++) {
        var hx = g.crossings.filter(function (q) { return grClose(q.x, xs[j]); })[0];
        if (hx) { if (st.xs.indexOf(hx.x) < 0) st.xs.push(hx.x); continue; }
        return grWrong('gr-why-value', g.crossings.some(function (q) { return near(q.y, xs[j], 1e-9); }) ? ['input-output-swap'] : []);
      }
      return { status: 'ok' };
    }
    var sd = grSideLine(raw, P);
    // "y = 2 + 1 = 3" after "x = 2": a true chain that ends at that crossing's y finds it
    if (sd && sd.status === 'side' && /^\s*y\s*=/.test(raw)) {
      var yc = grNum(String(raw).split('=').pop());
      if (yc) g.crossings.forEach(function (q) { if (grClose(q.y, yc.value) && st.xs.some(function (x) { return near(x, q.x, 1e-9); }) && !grHasPt(st.found, q)) st.found.push(q); });
      if (yc && g.crossings.some(function (q) { return grClose(q.y, yc.value); })) return { status: 'ok' };
    }
    if (sd) return sd;
    // a given equation copied or rewritten ("y = −x + 5" for x + y = 5)
    var M = grLine(raw);
    if (M && !M.vertical && g.fns.some(function (F) { return (F.kind === 'linear' || F.kind === 'const') && near(F.p.m, M.m, 1e-9) && near(F.p.b, M.b, 1e-9); })) return { status: 'side', note: 'equation of a line' };
    var Fm = /^\s*(?:y|[fghpq]\s*\(\s*x\s*\))\s*=/.test(raw) ? grFn(raw) : null;
    if (Fm && g.fns.some(function (F) { return grSameGraph(F, Fm); })) return { status: 'side', note: 'equation of a line' };
    // algebra toward the crossing, checked exactly: the rules set equal and solved ("−3x + 2 = 3x − 10", "−6x = −12"),
    // a substitution ("x + (−2x + 4) = 4"), "y = 3" after "x = 2": an equation in one letter whose answers are crossing
    // values (some of them: one factor at a time)
    var E1 = grSolve1(raw);
    if (E1) {
      if (E1.v !== 'x' && E1.v !== 'y') return grUnread(P);
      if (g.none) {
        if ((g.none === 'never' && E1.set.none) || (g.none === 'same' && E1.set.all)) { st.contra = g.none === 'never'; return { status: 'ok' }; }
        return grWrong('gr-why-solve', []);
      }
      var want = uniqSorted(g.crossings.map(function (q) { return E1.v === 'x' ? q.x : q.y; }));
      var got = E1.set.all || E1.set.none || E1.set.allBut || E1.set.intervals.length ? null : uniqSorted(E1.set.points);
      if (got && got.length && got.every(function (v) { return want.some(function (w) { return grClose(v, w); }); })) {
        // (an equation still to solve gives no x yet; "x = 2" is read above)
        if (E1.v === 'y' && got.length === 1) {
          // "y = 3" after the x: that crossing is found
          g.crossings.forEach(function (q) { if (grClose(q.y, got[0]) && st.xs.some(function (x) { return near(x, q.x, 1e-9); }) && !grHasPt(st.found, q)) st.found.push(q); });
        }
        return { status: 'ok' };
      }
      return grWrong('gr-why-solve', got && got.length && E1.v === 'x' && got.every(function (v) { return g.crossings.some(function (q) { return grClose(q.y, v); }); }) ? ['input-output-swap'] : []);
    }
    if (M || Fm) return grWrong('gr-why-line', M && g.fns[0].kind === 'linear' ? grLineSlipTags(grLineOf({ A: -g.fns[0].p.m, B: 1, C: -g.fns[0].p.b }), M) : []);
    return grUnread(P);
  }
  function grDoneCross(P, st) {
    var g = P.graph;
    if (g.none) return !!st.none;
    return g.ask === 'point' ? g.crossings.every(function (p) { return grHasPt(st.found, p); }) : g.crossings.every(function (p) { return st.xs.some(function (x) { return near(x, p.x, 1e-9); }); });
  }

  // a curve: key points, dots, the axis, the asymptote and more points on the graph
  function grCurveSlip(F, p, tags) {
    if (grMirrorOn(F, p)) grTag(tags, F.kind === 'quadratic' ? 'vertex-sign' : 'shift-direction');
    // the shape turned the other way at its vertex (a V opening down instead of up): a sign slip
    if ((F.kind === 'abs' || F.kind === 'quadratic' || F.kind === 'sqrt') && isFinite(F.f(p.x)) && !near(F.f(p.x), F.p.k, 1e-9) && near(p.y, 2 * F.p.k - F.f(p.x), 1e-9)) grTag(tags, 'sign');
    if (F.kind === 'exp') {
      var a = F.p.a, b = F.p.b, k = F.p.k, y1 = F.f(p.x - 1), y2 = F.f(p.x - 2);
      // the change added each step instead of multiplied, or the base times the exponent
      if ((isFinite(y1) && isFinite(y2) && near(p.y, y1 + (y1 - y2), 1e-9)) || near(p.y, a * b * p.x + k, 1e-9) || near(p.y, a + (a * b - a) * p.x + k, 1e-9)) grTag(tags, 'add-vs-multiply');
    }
    return tags;
  }
  function grCurveTags(F, q, onG) {
    var tags = grPointTags(q, onG, function (tg) { grCurveSlip(F, q, tg); });
    if (!tags.length && isFinite(F.f(q.x))) tags.push('y-arithmetic');
    return tags;
  }
  var GR_DOT_OPEN = /\b(?:open|hollow|empty|abiert[oa]|vaci[oa]|hueco)\b/, GR_DOT_CLOSED = /\b(?:closed|filled|solid|full|cerrad[oa]|relleno|llen[oa])\b/;
  var GR_DOT_WORDS = /\b(?:open|hollow|empty|abiert[oa]|vaci[oa]|hueco|closed|filled|solid|full|cerrad[oa]|relleno|llen[oa]|dot|circle|point|punto|circulo|at|en|an?|the|el|un|una|is|es)\b/g;
  function grJudgeCurve(P, st, raw) {
    var g = P.graph, F = g.fn, parts = grSplitTop(raw, ';');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i], lab = grLabelOf(part), rest = lab ? lab.rest : grFlat(part), pts = grPoints(rest), key = null, q, j;
      // an open or closed dot said any way ("(2, 3) open", "open at (2, 3)", "(2, 3) (abierto)"): the dot, never a plain point
      var dw = grFlat(part), saysO = GR_DOT_OPEN.test(dw), saysC = GR_DOT_CLOSED.test(dw);
      if ((saysO || saysC) && !(lab && (lab.type === 'open' || lab.type === 'closed'))) {
        var dLeft = dw.replace(new RegExp(GR_PT, 'g'), ' ').replace(GR_DOT_WORDS, ' ').replace(/[(),.;:]/g, ' ').trim();
        if ((saysO && saysC) || dLeft) return grUnread(P);
        lab = { type: saysO ? 'open' : 'closed', rest: dw }; pts = grPoints(dw);
      }
      if (lab && (lab.type === 'axis' || lab.type === 'asymptote')) {
        var ax = new RegExp('^(x|y)\\s*=\\s*(' + GR_N + ')$').exec(rest.replace(/\s+/g, ' ').trim());
        if (!ax) return grUnread(P);
        var val = grNum(ax[2]).value;
        if (lab.type === 'axis') {
          if (!(F.kind === 'quadratic' || F.kind === 'abs')) return grWrong('gr-why-label', []);
          if (ax[1] === 'x' && grClose(val, F.p.h)) { st.keys.axis = true; continue; }
          return grWrong('gr-why-label', ax[1] === 'y' ? ['coordinates-swapped'] : near(val, -F.p.h, 1e-9) ? [F.kind === 'quadratic' ? 'vertex-sign' : 'shift-direction'] : []);
        }
        if (F.kind !== 'exp' || ax[1] !== 'y' || !grClose(val, F.p.k)) return grWrong('gr-why-label', []);
        st.keys.asymptote = true; continue;
      }
      if (lab && (lab.type === 'open' || lab.type === 'closed')) {
        if (pts.length !== 1) return grUnread(P);
        var e = pts[0], onG = grOn(F, e), isEnd = grEnds(F).some(function (x) { return grSamePt(x, e); });
        if (lab.type === 'closed') {
          if (!onG) return grWrong('gr-why-dot', isEnd ? ['endpoint'] : grPointTags(e, function (z) { return grOn(F, z); }, function (tg) { grCurveSlip(F, e, tg); }));
          if (!grHasPt(st.found, e)) st.found.push(e);
          if (isEnd) st.ends.push({ x: e.x, y: e.y, closed: true });
        } else {
          var openEnd = grEnds(F).some(function (x) { return grSamePt(x, e) && !x.closed; });
          if (onG) return grWrong('gr-why-dot', ['endpoint']);
          if (!openEnd) return grWrong('gr-why-dot', grPointTags(e, function (z) { return grEnds(F).some(function (x) { return !x.closed && grSamePt(x, z); }); }, function (tg) { grCurveSlip(F, e, tg); }));
          st.ends.push({ x: e.x, y: e.y, closed: false });
        }
        continue;
      }
      if (lab) {
        key = null;
        for (j = 0; j < g.need.keys.length; j++) if (g.need.keys[j].key === lab.type) key = g.need.keys[j];
        // a label the problem does not ask for is still checked against the graph
        var want = key ? key.pts : lab.type === 'vertex' && (F.kind === 'quadratic' || F.kind === 'abs') ? [{ x: F.p.h, y: F.p.k }] : lab.type === 'zeros' ? grZeros(F).map(function (x) { return { x: x, y: 0 }; }) :
          lab.type === 'yint' && isFinite(F.f(0)) ? [{ x: 0, y: F.f(0) }] : lab.type === 'endpoint' && F.kind === 'sqrt' ? [{ x: F.p.h, y: F.p.k }] : null;
        if (!want) return grWrong('gr-why-label', []);
        if (!pts.length) {
          // "zeros: x = 1 and x = 3", "y-intercept: 3"
          var xs = lab.type === 'zeros' ? grXValues(rest) : null, yv = lab.type === 'yint' ? grNum(rest.replace(/^y\s*=\s*/, '')) : null;
          if (xs) pts = xs.map(function (x) { return { x: x, y: 0 }; });
          else if (yv) pts = [{ x: 0, y: yv.value }];
          else if (lab.type === 'zeros' && /^(?:none|no zeros|ninguno|no hay)$/.test(rest) && !want.length) continue;
          else return grUnread(P);
        }
        for (j = 0; j < pts.length; j++) {
          q = pts[j];
          if (grHasPt(want, q)) { if (!grHasPt(st.found, q)) st.found.push(q); continue; }
          var tags = [];
          if (lab.type === 'yint' && near(q.y, 0, 1e-12) && near(q.x, F.f(0), 1e-9)) tags.push('intercept-axis-swap');
          if (lab.type === 'zeros' && near(q.x, 0, 1e-12) && grZeros(F).some(function (z) { return near(z, q.y, 1e-9); })) tags.push('intercept-axis-swap');
          if (!tags.length) tags = grPointTags(q, function (z) { return grHasPt(want, z); }, function (tg) { grCurveSlip(F, q, tg); });
          if (lab.type === 'vertex' && grOn(F, q)) return grWrong('gr-why-label', tags);
          return grWrong(grOn(F, q) ? 'gr-why-label' : 'gr-why-point', tags);
        }
        if (key && key.pts.every(function (z) { return grHasPt(st.found, z); })) st.keys[lab.type] = true;
        continue;
      }
      if (!pts.length) {
        var wk = grCurveWork(P, st, part);
        if (wk) { if (wk.status === 'wrong' || wk.status === 'unreadable') return wk; continue; }
        return grUnread(P);
      }
      // any word left that is not "points" or "and" makes the part unreadable (it is never read as a plain point claim)
      var words = rest.replace(new RegExp(GR_PT, 'g'), ' ').replace(/,|\band\b|\by\b|\be\b/g, ' ').replace(/\b(?:points?|puntos?|more points|mas puntos|also|tambien|the|los|las)\b/g, ' ').replace(/[.:]/g, ' ').trim();
      if (words) return grUnread(P);
      for (j = 0; j < pts.length; j++) {
        q = pts[j];
        if (grOn(F, q)) { if (!grHasPt(st.found, q)) st.found.push(q); continue; }
        var isOpen = grEnds(F).some(function (x) { return !x.closed && grSamePt(x, q); });
        return grWrong(isOpen ? 'gr-why-dot' : 'gr-why-point', isOpen ? ['endpoint'] : grCurveTags(F, q, function (z) { return grOn(F, z); }));
      }
    }
    return { status: 'ok' };
  }
  // ordinary work toward a curve, checked as algebra: the vertex by −b/2a ("x = −b/2a = 4/2 = 2"), a true calculation,
  // solving for the zeros ("(x − 1)(x − 3) = 0", "x = 1 or x = 3"), the curve's equation rewritten ("y + 1 = x²").
  // { status } or null when the part is none of these
  function grCurveWork(P, st, part) {
    var F = P.graph.fn, t = grFlat(part), m;
    var keyXs = grZeros(F).concat(F.kind === 'quadratic' || F.kind === 'abs' ? [F.p.h] : []);
    var isKey = function (v) { return keyXs.some(function (k) { return grClose(v, k); }); };
    if ((m = /^x\s*=\s*-\s*b\s*\/\s*(?:\(\s*2\s*a\s*\)|2\s*a)\s*=\s*(.+)$/.exec(t))) {
      if (F.kind !== 'quadratic') return grWrong('gr-why-solve', []);
      var hv = m[1].split('=').map(grNum);
      if (hv.some(function (z) { return !z; })) return grUnread(P);
      if (hv.some(function (z) { return !near(z.value, hv[0].value, 1e-9); })) return { status: 'wrong', reason: 'false-arithmetic', tags: [] };
      if (grClose(hv[0].value, F.p.h)) return { status: 'ok' };
      return grWrong('gr-why-solve', near(hv[0].value, -F.p.h, 1e-9) ? ['vertex-sign'] : []);
    }
    var sd = grSideLine(part, P);
    if (sd) return sd;
    var xs = grXValues(t);
    if (xs) {
      if (xs.every(isKey)) return { status: 'ok' };
      if (xs.length === 1 && grInSet(F.dom, xs[0])) return { status: 'side' };   // an x picked to make a point
      return grWrong('gr-why-solve', []);
    }
    var E1 = grSolve1(part);
    if (E1 && E1.v === 'x') {
      var S1 = E1.set;
      if (!S1.all && !S1.none && !S1.allBut && !S1.intervals.length && S1.points.length && S1.points.every(isKey)) return { status: 'ok' };
      // f(x) = c in another form (finding the x for a y): true work, not an answer
      return grFixedLevel(F, part) ? { status: 'side' } : grWrong('gr-why-solve', []);
    }
    if (E1 && E1.v === 'y') {
      var S2 = E1.set;
      if (S2.points.length === 1 && !S2.intervals.length && grInSet(grRange(F), S2.points[0])) return { status: 'side' };
      return grWrong('gr-why-value', []);
    }
    // the curve's own equation, rewritten: every point of the curve on it, the points just above it not
    var sd2 = grSides(part, '=');
    if (sd2 && sd2.vars.indexOf('y') >= 0 && sd2.vars.indexOf('x') >= 0 && F.kind !== 'piecewise') {
      var xsT = [-2.5, -1, 0.5, 1.5, 3.25].map(function (x) { return F.kind === 'sqrt' ? F.p.h + F.p.dir * (x + 3) / F.p.s : x; });
      var at = function (x, y) { var v; try { v = sd2.diff.compiled.evaluate({ x: x, y: y }); } catch (e) { v = NaN; } return typeof v === 'number' ? v : NaN; };
      var okAll = xsT.every(function (x) { var y = F.f(x); return isFinite(y) && Math.abs(at(x, y)) <= 1e-9 * Math.max(1, Math.abs(y)) && Math.abs(at(x, y + 1)) > 1e-9; });
      if (okAll) return { status: 'side' };
      return grWrong('gr-why-rule', []);
    }
    return null;
  }
  // an equation in x that says f(x) = c for some number c (k·(f(x) − c) = 0 written another way)
  function grFixedLevel(F, part) {
    var sd = grSides(part, '=');
    if (!sd || sd.vars.length !== 1 || sd.vars[0] !== 'x') return false;
    var D = function (x) { var v; try { v = sd.diff.compiled.evaluate({ x: x }); } catch (e) { v = NaN; } return typeof v === 'number' ? v : NaN; };
    var xs = [-2.3, -0.7, 0.4, 1.9, 3.6, 5.1].filter(function (x) { return isFinite(F.f(x)); });
    if (xs.length < 4) return false;
    var f0 = F.f(xs[0]), f1 = F.f(xs[1]), d0 = D(xs[0]), d1 = D(xs[1]);
    if (near(f0, f1, 1e-12)) return false;
    var k = (d1 - d0) / (f1 - f0);
    if (!isFinite(k) || near(k, 0, 1e-12)) return false;
    var c = f0 - d0 / k;
    return xs.every(function (x) { return near(D(x), k * (F.f(x) - c), 1e-9); });
  }
  function grDoneCurve(P, st) {
    var g = P.graph, F = g.fn, need = g.need;
    for (var i = 0; i < need.keys.length; i++) {
      var q = need.keys[i];
      if (q.pts && !q.pts.every(function (z) { return grHasPt(st.found, z); })) return false;
      if (q.axis !== undefined && !st.keys.axis) return false;
      if (q.y !== undefined && !st.keys.asymptote) return false;
      if (q.ends && !q.ends.every(function (e) { return e.closed ? grHasPt(st.found, e) : st.ends.some(function (x) { return !x.closed && grSamePt(x, e); }); })) return false;
    }
    if (F.kind === 'piecewise' && need.perPiece) {
      for (var k = 0; k < F.pieces.length; k++) {
        var pc = F.pieces[k], n = 0;
        st.found.forEach(function (p) { if (grInSet([pc.iv], p.x) && near(pc.f(p.x), p.y, 1e-9)) n++; });
        st.ends.forEach(function (e) { if (!e.closed && (near(e.x, pc.iv.lo, 1e-12) || near(e.x, pc.iv.hi, 1e-12)) && near(pc.m * e.x + pc.b, e.y, 1e-9)) n++; });
        if (n < need.perPiece) return false;
      }
      return true;
    }
    if (st.found.length < need.points) return false;
    if (need.bothSides && !(grHasSide(st.found, F.p.h, -1) && grHasSide(st.found, F.p.h, 1))) return false;
    return true;
  }

  // read: each part answers one question (by its label, or the first open question it fits)
  function grJudgeAsk(P, x, text, st) {
    var F = P.graph.fn, a = x.ask, A = x.answer, t = grFlat(text), pts, v, i;
    if (A.set) {
      var R = grReadSet(text);
      if (!R) return null;
      var ok = grSetEq(R.set, A.set, A.ends);
      var letterOk = !R.letter || R.letter === A.letter;
      if (ok && letterOk) return { status: 'ok', done: true };
      var tags = [];
      var other = a.type === 'domain' ? grRange(F) : a.type === 'range' ? F.dom : null;
      if ((other && grSetEq(R.set, other, true)) || (ok && !letterOk)) tags.push('input-output-swap');
      else if (grSetEq(R.set, A.set, false)) tags.push('endpoint');
      else if (/^(?:increasing|decreasing|positive|negative)$/.test(a.type)) {
        // the right interval written with y-values (the turn's y in place of its x)
        // one end or every end replaced by the graph's y there
        var yOf = function (x) { if (!isFinite(x)) return x; var y = F.f(x); if (!isFinite(y) && F.raw) y = F.raw(x); return y; };
        var variants = [A.set.map(function (p) { return grIv(yOf(p.lo), yOf(p.hi), p.loIn, p.hiIn); })];
        A.set.forEach(function (p, vi) {
          variants.push(A.set.map(function (q, vj) { return vj === vi ? grIv(yOf(q.lo), q.hi, q.loIn, q.hiIn) : q; }));
          variants.push(A.set.map(function (q, vj) { return vj === vi ? grIv(q.lo, yOf(q.hi), q.loIn, q.hiIn) : q; }));
        });
        if (variants.some(function (vs) { return vs.every(function (p) { return !isNaN(p.lo) && !isNaN(p.hi) && p.lo <= p.hi; }) && grSetEq(R.set, grSetNorm(vs), false) && !grSetEq(vs, A.set, false); })) tags.push('interval-uses-y');
      }
      return { status: 'wrong', key: 'gr-why-set', tags: tags };
    }
    if (A.zeros) {
      pts = grPoints(text);
      var xs = pts.length ? null : grXValues(t);
      if (!pts.length && !xs) return /^(?:none|no zeros|ninguno|no hay)$/.test(t) ? (A.zeros.length ? { status: 'wrong', key: 'gr-why-value', tags: [] } : { status: 'ok', done: true }) : null;
      var got = pts.length ? pts : xs.map(function (z) { return { x: z, y: 0 }; });
      for (i = 0; i < got.length; i++) {
        var q = got[i];
        var zHit = grClose(q.y, 0) ? A.zeros.filter(function (z) { return grClose(z, q.x); })[0] : undefined;
        if (zHit !== undefined) { st.zeros[fmtNum(zHit)] = true; continue; }
        var tg = [];
        if (near(q.x, 0, 1e-12) && A.zeros.some(function (z) { return near(z, q.y, 1e-9); })) tg.push('intercept-axis-swap');
        else if (isFinite(F.f(0)) && near(q.x, F.f(0), 1e-9) && near(q.y, 0, 1e-12)) tg.push('intercept-axis-swap');
        return { status: 'wrong', key: pts.length ? 'gr-why-point' : 'gr-why-value', tags: tg };
      }
      return { status: 'ok', done: A.zeros.every(function (z) { return st.zeros[fmtNum(z)]; }) };
    }
    if (a.type === 'yint' || a.type === 'vertex' || ((a.type === 'max' || a.type === 'min') && grPoints(text).length)) {
      pts = grPoints(text);
      var want = A.point;
      if (pts.length === 1) {
        var p = pts[0];
        if (want && grSamePt(p, want)) return { status: 'ok', done: true };
        var tg2 = [];
        if (a.type === 'yint' && near(p.y, 0, 1e-12) && want && near(p.x, want.y, 1e-9)) tg2.push('intercept-axis-swap');
        else if (want && !near(want.x, want.y, 1e-12) && grSamePt({ x: p.y, y: p.x }, want)) tg2.push('coordinates-swapped');
        else if (a.type === 'vertex' && grMirrorOn(F, p)) tg2.push(F.kind === 'quadratic' ? 'vertex-sign' : 'shift-direction');
        return { status: 'wrong', key: grOn(F, p) ? 'gr-why-label' : 'gr-why-point', tags: tg2 };
      }
      if (pts.length > 1) return null;
      if (a.type === 'vertex') return null;
    }
    if (a.type === 'axis') {
      var ax = /^(x|y)\s*=\s*(.+)$/.exec(t);
      v = ax ? grNum(ax[2]) : null;
      if (!v) return null;
      if (ax[1] === 'x' && grClose(v.value, A.axis)) return { status: 'ok', done: true };
      return { status: 'wrong', key: 'gr-why-value', tags: ax[1] === 'y' ? ['coordinates-swapped'] : near(v.value, -A.axis, 1e-9) ? [F.kind === 'quadratic' ? 'vertex-sign' : 'shift-direction'] : [] };
    }
    if (A.value !== undefined) {
      // a number, or a chain of numbers ("(10 − 2)/(3 − (−1)) = 8/4 = 2"), with "y =" or "m =" before it
      var chain = t.replace(/^(?:y|m|b|[fghpq]\s*\(\s*[^()]*\s*\))\s*=\s*/, '').split('=');
      var vals = chain.map(function (c) { return grNum(c); });
      if (vals.some(function (z) { return !z; })) return null;
      var bad = null;
      for (i = 0; i < vals.length; i++) if (!grClose(vals[i].value, A.value)) { bad = vals[i].value; break; }
      if (bad === null) {
        var last = parseExpr(normalize(chain[chain.length - 1]));
        return { status: 'ok', done: !last.error && isSimpleNumber(last.node) };
      }
      var tg3 = [];
      if (a.type === 'slope' && !near(A.value, 0, 1e-12) && !near(Math.abs(A.value), 1, 1e-12) && near(bad, 1 / A.value, 1e-9)) tg3.push('slope-flipped');
      else if (a.type === 'slope' && near(bad, -A.value, 1e-9) && !near(A.value, 0, 1e-12)) tg3.push('sign');
      else if (a.type === 'yint' && grZeros(F).some(function (z) { return near(z, bad, 1e-9); })) tg3.push('intercept-axis-swap');
      else if ((a.type === 'max' || a.type === 'min') && A.point && near(bad, A.point.x, 1e-9) && !near(A.point.x, A.point.y, 1e-12)) tg3.push('input-output-swap');
      return { status: 'wrong', key: 'gr-why-value', tags: tg3 };
    }
    return null;
  }
  function grJudgeRead(P, st, raw) {
    var g = P.graph, parts = grSplitTop(raw, ';');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i], lab = grLabelOf(part), t = grFlat(part), res = null, k;
      // "f(3) = 7" answers a value question; "rise = 8" and "run = 4" are work toward a slope
      var fv = new RegExp('^([fghpq])\\s*\\(\\s*(' + GR_N + ')\\s*\\)\\s*=').exec(t);
      if (fv) {
        for (k = 0; k < g.asks.length; k++) if (g.asks[k].ask.type === 'value' && near(g.asks[k].ask.at, grNum(fv[2]).value, 1e-12)) { res = grJudgeAsk(P, g.asks[k], part, st); if (res) { if (res.status === 'ok' && res.done) st.asked[k] = true; break; } }
        if (!res) { var c0 = grClaim(part, [g.fn]); if (c0 === null) return grUnread(P); if (!c0) return { status: 'wrong', reason: 'false-arithmetic', tags: [] }; continue; }
        if (res.status !== 'ok') return res;
        continue;
      }
      if (/^(?:rise|run|subida|avance|change in [xy]|cambio en [xy])\s*(?:=|:|is|es)/.test(t)) {
        var rr = /=\s*(.+)$/.exec(t), vals = rr ? rr[1].split('=').map(grNum) : [];
        if (!vals.length || vals.some(function (z) { return !z; })) return grUnread(P);
        if (vals.some(function (z) { return !near(z.value, vals[0].value, 1e-9); })) return { status: 'wrong', reason: 'false-arithmetic', tags: [] };
        var thr = g.fn.through, isY = /^(?:rise|subida|change in y|cambio en y)/.test(t);
        if (thr) {
          var dy = Math.abs(thr[1].y - thr[0].y), dx = Math.abs(thr[1].x - thr[0].x), w = Math.abs(vals[0].value);
          if (!near(w, isY ? dy : dx, 1e-9)) return grWrong('gr-why-value', near(w, isY ? dx : dy, 1e-9) ? ['slope-flipped'] : []);
        }
        continue;
      }
      if (lab) {
        var map = { zeros: 'xint' }, type = map[lab.type] || lab.type;
        for (k = 0; k < g.asks.length && !res; k++) if (g.asks[k].ask.type === type) { res = grJudgeAsk(P, g.asks[k], lab.rest, st); if (res && res.status === 'ok' && res.done) st.asked[k] = true; }
        if (!res) {
          // a feature the problem does not ask about, still checked against the graph
          var A0 = grAnswer(g.fn, { type: type }, grConfig());
          if (!A0) return grUnread(P);
          res = grJudgeAsk(P, { ask: { type: type }, answer: A0 }, lab.rest, { zeros: {} });
          if (!res) return grUnread(P);
          if (res.status === 'ok') { res = { status: 'side' }; }
        }
        if (res.status === 'wrong') return res;
        continue;
      }
      // no label: the first open question this part answers
      var first = null;
      for (k = 0; k < g.asks.length; k++) {
        if (st.asked[k]) continue;
        var r2 = grJudgeAsk(P, g.asks[k], part, st);
        if (!r2) continue;
        if (r2.status === 'ok') { res = r2; if (r2.done) st.asked[k] = true; break; }
        if (!first) first = r2;
      }
      if (res) continue;
      if (first) return first;
      var sd = grSideLine(part, P);
      if (sd) { if (sd.status === 'wrong') return sd; continue; }
      return grUnread(P);
    }
    return { status: 'ok' };
  }
  function grDoneRead(P, st) { return P.graph.asks.every(function (x, k) { return st.asked[k]; }); }

  // compare: the name of the function, or the number; on the way, facts about either function ("slope of g = 3",
  // "g: 3", "g goes up by 3", "f(0) = 2") and comparisons ("g has the smaller rate of change"), each checked exactly
  var GR_CMP_FEATS = [
    { key: 'rate', re: /\b(?:rate of change|rate|slope|goes up by|goes down by|increases by|rises by|grows by|changes by|razon de cambio|tasa de cambio|pendiente|sube|aumenta)\b/ },
    { key: 'yint', re: /\b(?:y-intercept|y intercept|starts at|intercepto con el eje y|intercepto en y|intercepto|interseccion con el eje y|empieza en)\b/ },
    { key: 'max', re: /\b(?:maximum value|maximum|max|valor maximo|maximo)\b/ },
    { key: 'min', re: /\b(?:minimum value|minimum|min|valor minimo|minimo)\b/ }
  ];
  var GR_CMP_NAME = /(?:^|[^a-z])([fghpq])(?:\s*\(\s*x\s*\))?(?=[^a-z(]|$|\s*\(\s*x)/g;
  function grCmpNames(g, t) {
    var names = [], m, re = new RegExp(GR_CMP_NAME.source, 'g');
    while ((m = re.exec(t))) if (names.indexOf(m[1]) < 0 && g.values[m[1]] !== undefined) names.push(m[1]);
    return names;
  }
  function grJudgeCompare(P, st, raw) {
    var t = grFlat(raw).replace(/[.!]+$/, ''), lead = /^(?:so|then|and|asi que|entonces)\s+/;
    // several facts on one line: "g(0) = 7, f(0) = 2" / "f(0) = 4, g(0) = 8, so g"
    var parts = [];
    grSplitTop(t, ',;').forEach(function (q) { q.split(/\s+(?:and so|so|then|and|asi que|entonces|y)\s+(?=[fghpq](?![a-z]))/).forEach(function (r) { if (r.trim()) parts.push(r.trim()); }); });
    if (parts.length <= 1) return grCompareOne(P, st, raw, t);
    var any = false;
    for (var i = 0; i < parts.length; i++) {
      var pt = parts[i].replace(lead, ''), r1 = grCompareOne(P, st, pt, pt);
      if (r1.status !== 'ok' && r1.status !== 'side') return r1;
      if (r1.status === 'ok') any = true;
    }
    return { status: any ? 'ok' : 'side' };
  }
  function grCompareOne(P, st, raw, t) {
    var g = P.graph, i;
    // "How much greater …?": a chain of numbers that is the answer all along ("7 − 2 = 5") is the answer
    if (g.how === 'value') {
      var vchain0 = t.split('='), vals0 = vchain0.map(grNum);
      if (!vals0.some(function (z) { return !z; }) && vals0.every(function (z) { return grClose(z.value, g.value); })) {
        var last0 = parseExpr(normalize(vchain0[vchain0.length - 1]));
        if (!last0.error && isSimpleNumber(last0.node)) st.done = true;
        return { status: 'ok' };
      }
    }
    var sd = grSideLine(raw, P);
    if (sd) return sd;
    var names = grCmpNames(g, t);
    var other = function (n) { return g.fns.filter(function (F) { return F.name !== n; })[0].name; };
    var fnOf = function (n) { return g.fns.filter(function (F) { return F.name === n; })[0]; };
    var named = null;
    for (i = 0; i < GR_CMP_FEATS.length && !named; i++) if (GR_CMP_FEATS[i].re.test(t)) named = { key: GR_CMP_FEATS[i].key };
    var cmpw = /\b(greater|larger|bigger|higher|more|steeper|smaller|lower|less|lesser|mayor|menor|mas)\b/.exec(t);
    // a fact about one function: its feature's value, worked out or not ("slope of g = (5 − 2)/(1 − 0) = 3", "g: 3")
    if (names.length === 1 && !cmpw) {
      var rem = t.replace(new RegExp(GR_CMP_NAME.source, 'g'), function (w0, n) { return w0.charAt(0) === n ? ' ' : w0.charAt(0) + ' '; });
      GR_CMP_FEATS.forEach(function (ft) { rem = rem.replace(new RegExp(ft.re.source, 'g'), ' '); });
      rem = rem.replace(/\b(?:of|for|de|para|the|el|la|is|es|by|at|en|function|funcion|has|tiene|its|su|value|valor|equals|vale|about)\b/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[:=]\s*/, '');
      if (/\d/.test(rem) && /^[-+0-9.\/()\s*=√]+$/.test(rem)) {
        var chain = rem.split('=').map(grNum), want = grFeature(fnOf(names[0]), named || g.feature);
        if (chain.some(function (z) { return !z; }) || !isFinite(want)) return grUnread(P);
        if (chain.every(function (z) { return grClose(z.value, want); })) return { status: 'side' };
        return grWrong('gr-why-value', []);
      }
    }
    if (g.how === 'value') {
      var vchain = t.split('='), vals = vchain.map(grNum);
      if (!vals.some(function (z) { return !z; })) {
        for (i = 0; i < vals.length; i++) if (!grClose(vals[i].value, g.value)) return grWrong('gr-why-value', []);
        var last = parseExpr(normalize(vchain[vchain.length - 1]));
        if (!last.error && isSimpleNumber(last.node)) st.done = true;
        return { status: 'ok' };
      }
      if (!(names.length === 1 && cmpw)) return grUnread(P);
    }
    // a comparison: "g has the smaller rate of change" (true or not, checked); the asked one said the asked way is the pick
    if (names.length === 1 && cmpw) {
      var N = names[0], more = !/smaller|lower|less|lesser|menor/.test(cmpw[1]), ft = named || g.feature;
      var a = grFeature(fnOf(N), ft), b = grFeature(fnOf(other(N)), ft);
      if (!isFinite(a) || !isFinite(b)) return grUnread(P);
      var holds = more ? a > b + 1e-9 : a < b - 1e-9;
      if (ft.key !== g.feature.key || g.how === 'value') return holds ? { status: 'side' } : grWrong('gr-why-pick', []);
      var askedMore = g.values[g.answer] > g.values[other(g.answer)];
      if (holds) { if (N === g.answer && more === askedMore) st.done = true; return { status: 'ok' }; }
      return grWrong('gr-why-pick', N !== g.answer ? grWrongFeatureTags(g, N) : []);
    }
    if (g.how === 'value') return grUnread(P);
    var words = t.replace(/(?:^|[^a-z])([fghpq])(?:\s*\(\s*x\s*\))?(?=[^a-z]|$)/g, ' ').replace(/\b(?:function|funcion|la|el|the|has|tiene|greater|larger|bigger|higher|smaller|lower|mayor|menor|y-intercept|y intercept|intercepto|con|eje|rate|of|change|razon|de|cambio|slope|pendiente|value|valor|at|en|maximum|minimum|maximo|minimo|it|is|es|answer|respuesta|so|asi|que|because|porque|x|y|=|\d+|[-.,:;])\b/g, ' ').replace(/[-=.,:;0-9]/g, ' ').trim();
    if (names.length !== 1 || words.split(/\s+/).filter(Boolean).length > 6) return names.length > 1 ? { status: 'side' } : grUnread(P);
    if (names[0] === g.answer) { st.done = true; return { status: 'ok' }; }
    return grWrong('gr-why-pick', grWrongFeatureTags(g, names[0]));
  }
  // the other function wins on a different feature (the student compared the wrong thing)
  function grWrongFeatureTags(g, other) {
    var tags = [], feats = [{ key: 'yint' }, { key: 'rate' }, { key: 'max' }, { key: 'min' }];
    var Fo = g.fns.filter(function (F) { return F.name === other; })[0], Fa = g.fns.filter(function (F) { return F.name === g.answer; })[0];
    feats.forEach(function (ft) {
      if (ft.key === g.feature.key || tags.length) return;
      var a = grFeature(Fo, ft), b = grFeature(Fa, ft);
      if (isFinite(a) && isFinite(b) && (g.feature.key === 'min' ? a < b : a > b) && !near(a, b, 1e-9)) tags.push('compare-wrong-feature');
    });
    return tags;
  }
  function grJudgeChoose(P, st, raw) {
    var t = grFlat(raw), m = /^(?:(?:the )?(?:answer|choice|option)(?: is)?|graph|grafica|opcion|(?:la )?respuesta(?: es)?)?\s*\(?([a-d])\)?(?:\s*[.,:;!]|\s+(?:because|since|porque|ya que)\b|$)/.exec(t);
    if (!m) { var sd = grSideLine(raw, P); return sd || { status: 'side' }; }
    if (m[1].toUpperCase() === P.graph.answer) { st.done = true; return { status: 'ok' }; }
    return grWrong('gr-why-pick', []);
  }
  function grJudgeMoveGraph(P, st, raw) {
    var g = P.graph, pieces = String(raw).split(/\s*(?:,|;|\band\b|\bthen\b|\by luego\b|\bluego\b)\s*|\s+y\s+(?=(?:shifted|moved|up|down|left|right|arriba|abajo|izquierda|derecha|\d))/i).filter(function (s) { return s.trim(); });
    var got = [];
    for (var i = 0; i < pieces.length; i++) {
      var e = fnPhrase(pieces[i]);
      if (!e || e.dir === 'stretch' || e.dir === 'compress' || e.axisSwap) return { status: 'unreadable', key: 'err-func-phrase' };
      got.push(e);
    }
    if (!got.length) return { status: 'unreadable', key: 'err-func-phrase' };
    var opp = { up: 'down', down: 'up', left: 'right', right: 'left' };
    for (var j = 0; j < got.length; j++) {
      var hit = g.effects.filter(function (x) { return x.dir === got[j].dir && near(x.value, got[j].value, 1e-9); })[0];
      if (hit) { st.effects[hit.dir] = true; continue; }
      var rev = g.effects.filter(function (x) { return x.dir === opp[got[j].dir] && near(x.value, got[j].value, 1e-9); })[0];
      return grWrong('gr-why-move', rev ? [rev.dir === 'left' || rev.dir === 'right' ? 'shift-direction' : 'sign'] : []);
    }
    return { status: 'ok' };
  }

  function grStart(P) { return { found: [], ends: [], keys: {}, parts: [], xs: [], zeros: {}, asked: {}, done: false, effects: {} }; }
  var GR_JUDGE = { plot: grJudgePlot, line: grJudgeLine, numline: grJudgeNumline, ineq: grJudgeIneq, cross: grJudgeCross, curve: grJudgeCurve, read: grJudgeRead, compare: grJudgeCompare, choose: grJudgeChoose };
  function grDone(P, st) {
    var m = P.graph.mode;
    if (m === 'plot' || (m === 'move' && P.graph.targets)) return grDonePlot(P, st);
    if (m === 'move') return P.graph.effects.every(function (e) { return st.effects[e.dir]; });
    if (m === 'line') return grDoneLine(P, st);
    if (m === 'numline') return !!st.done;
    if (m === 'ineq') return grDoneIneq(P, st);
    if (m === 'cross') return grDoneCross(P, st);
    if (m === 'curve') return grDoneCurve(P, st);
    if (m === 'read') return grDoneRead(P, st);
    return !!st.done;
  }
  function grFinKey(P, st) {
    var g = P.graph;
    if (g.mode === 'cross' && g.ask === 'x' && st.found.length) return 'fin-graph-x';
    if (g.mode === 'cross' && g.none) return 'fin-graph-count';
    if (g.mode === 'read' && g.asks.some(function (x, k) { return !st.asked[k] && x.answer.value !== undefined; }) && g.asks.length === 1) return 'fin-graph-number';
    if (g.mode === 'compare' && g.how === 'value') return 'fin-graph-number';
    return { plot: 'fin-graph-points', move: g.targets ? 'fin-graph-points' : 'fin-graph-move', line: 'fin-graph-line', numline: 'fin-graph-numline', ineq: 'fin-graph-ineq', cross: 'fin-graph-cross',
      curve: 'fin-graph-curve', read: 'fin-graph-read', compare: 'fin-graph-pick', choose: 'fin-graph-pick' }[g.mode];
  }
  function checkGraph(P, lineTexts) {
    // "Round to the nearest tenth.": ≈ reads as =, and a number within half of the place is the exact one (GR_TOL)
    var tol0 = GR_TOL;
    GR_TOL = P.round && P.round.place > 0 ? P.round.place / 2 : 0;
    try { return grCheckLines(P, lineTexts); } finally { GR_TOL = tol0; }
  }
  function grCheckLines(P, lineTexts) {
    var st = grStart(P), lines = [], firstWrong = -1, firstUnreadable = -1, lastOkIndex = -1, nonEmpty = 0, i;
    var judge = P.graph.mode === 'move' ? (P.graph.targets ? grJudgePlot : grJudgeMoveGraph) : GR_JUDGE[P.graph.mode];
    for (i = 0; i < lineTexts.length; i++) {
      var raw = lineTexts[i], r = { index: i, raw: raw, status: 'unchecked' };
      lines.push(r);
      if (!String(raw == null ? '' : raw).trim()) { r.status = 'empty'; continue; }
      nonEmpty++;
      if (firstWrong >= 0 || firstUnreadable >= 0) continue;
      r.normalized = grFlat(raw);
      var j = null;
      // a trailing period, comma or check mark is dropped, as normalize() drops it on every other kind
      var gt = String(raw).replace(/[✓✔✗✘☑☒]/g, ' ').replace(/[.,;:\s]+$/, '');
      try { j = judge(P, st, P.round ? rdReadable(gt) : gt); } catch (e) { j = null; }
      if (!j) j = grUnread(P);
      if (j.status === 'side') { r.status = 'side'; r.note = j.note || 'side calculation'; continue; }
      if (j.status === 'ok') { r.status = 'ok'; r.prevIndex = lastOkIndex; lastOkIndex = i; continue; }
      if (j.status === 'unreadable') {
        r.status = 'unreadable'; r.reason = 'graph-line';
        withMsg(r, j.key, j.params || {});
        firstUnreadable = i; continue;
      }
      r.status = 'wrong'; r.reason = j.reason || 'graph'; r.prevIndex = lastOkIndex;
      if (j.key) withMsg(r, j.key, { n: i + 1 });
      r.diag = { tags: (j.tags || []).slice(), facts: {} };
      firstWrong = i;
    }
    var state, msg = null;
    if (firstWrong >= 0) state = 'wrong';
    else if (firstUnreadable >= 0) state = 'unreadable';
    else if (!nonEmpty) state = 'empty';
    else if (grDone(P, st)) state = 'complete';
    else { state = 'incomplete'; msg = withMsg({}, grFinKey(P, st), {}); }
    return {
      ok: true, problem: P, lines: lines, firstWrong: firstWrong, firstUnreadable: firstUnreadable, lastOkIndex: lastOkIndex, state: state,
      message: msg ? msg.message : null, messageKey: msg ? msg.messageKey : null, messageParams: msg ? msg.messageParams : null, modelIndex: -1
    };
  }

  // ---- the leak guard: a hint, an example or a picture never names a key point, an x-value, a number or a set the
  // problem does not show, nor a boundary's kind (dashed / solid, an open / closed circle) or the side to shade said
  // without its other choice, nor a choose problem's letter or a compare problem's function with its comparison
  var GR_WORDS = {
    dashed: ['dashed', 'dotted', 'broken', 'discontinua', 'punteada', 'entrecortada'], solid: ['solid', 'continua', 'solida', 'unbroken'],
    open: ['open', 'hollow', 'empty', 'abierto', 'abierta', 'vacio', 'vacia', 'hueco'], closed: ['closed', 'filled', 'solid', 'cerrado', 'cerrada', 'relleno', 'rellena', 'lleno', 'llena'],
    above: ['above', 'arriba', 'encima'], below: ['below', 'abajo', 'debajo'], left: ['left', 'izquierda'], right: ['right', 'derecha']
  };
  var GR_OPP = { dashed: 'solid', solid: 'dashed', open: 'closed', closed: 'open', above: 'below', below: 'above', left: 'right', right: 'left' };
  function grSays(t, key) { var w = GR_WORDS[key]; for (var i = 0; i < w.length; i++) if (new RegExp('(?:^|[^a-z])' + w[i] + '(?![a-z])').test(t)) return w[i]; return null; }
  // "x becomes −3", "y ends up at 1", "x pasa a ser −3": a value said with a verb valueLeak does not know
  function grValueLeak(t, v, value) {
    var f = valueLeak(t, v, value);
    if (f) return f;
    var forms = numberForms(value);
    for (var k = 0; k < forms.length; k++) {
      var re = new RegExp('\\b' + v + '(?:-value|-coordinate| value| coordinate)?\\s+(?:becomes|will be|ends up(?: at| as)?|turns into|is now|changes to|goes to|se vuelve|queda en|pasa a ser|termina en|cambia a)\\s+\\(?' + escRe(forms[k]) + '(?![0-9]|[./][0-9])');
      if (re.test(t)) return forms[k];
    }
    return null;
  }
  function graphLeak(text, P) {
    var g = P.graph, keep = g.keep || { points: [], xs: [], ys: [], numbers: [], sets: [], words: [] }, raw = String(text || ''), t = looseText(raw), flat = grFlat(raw), i, k;
    var compact = t.replace(/\s+/g, '');
    var exactForm = function (s) { return looseText(s).replace(/\s+/g, ''); };
    for (i = 0; i < keep.points.length; i++) {
      var p = keep.points[i], xs = numberForms(p.x).concat(p.xt ? [exactForm(p.xt)] : []), ys = numberForms(p.y).concat(p.yt ? [exactForm(p.yt)] : []);
      for (var a = 0; a < xs.length; a++) for (var b = 0; b < ys.length; b++) if (compact.indexOf('(' + xs[a] + ',' + ys[b] + ')') >= 0) return { form: grFmtPt(p) };
    }
    for (i = 0; i < keep.xs.length; i++) { var f = grValueLeak(t, 'x', keep.xs[i]); if (f) return { value: keep.xs[i], form: 'x = ' + f }; }
    for (i = 0; i < (keep.ys || []).length; i++) { var fy = grValueLeak(t, 'y', keep.ys[i]); if (fy) return { value: keep.ys[i], form: 'y = ' + fy }; }
    var shownNums = (normalize(P.raw).match(/\d+(?:\.\d+)?(?:\/\d+)?/g) || []);
    for (i = 0; i < keep.numbers.length; i++) {
      var nf = numberForms(keep.numbers[i].value);
      for (k = 0; k < nf.length; k++) {
        if (shownNums.indexOf(nf[k].replace(/^-/, '')) >= 0 && keep.numbers[i].type !== 'slope') continue;
        var e = escRe(nf[k]);
        // a crossing's or a key point's own number needs its own word before it ("the y-value there is 3"): a bare "is 1"
        // is any number ("one square is 1 across")
        if (/^(?:coord|vertex|yint)$/.test(keep.numbers[i].type)) {
          if (new RegExp('(?:value|coordinate|coordenada|valor|intercept|intercepto|vertex|vertice|vértice)\\b[^.;,0-9()]{0,14}?' + e + '(?![0-9]|[./][0-9]|\\s*,)').test(t)) return { value: keep.numbers[i].value, form: nf[k] };
          continue;
        }
        var re = new RegExp('(?:slope|pendiente|\\bm|maximum|minimum|maximo|máximo|minimo|mínimo|\\bmax|\\bmin|intercept|intercepto|value|valor|answer|respuesta|difference|diferencia|greater by|mayor por|\\)|\\bis|\\bes|\\bequals|\\bvale)\\s*(?:is|es|of|de|=|:|equals|vale|about)?\\s*' + e + '(?![0-9]|[./][0-9])');
        if (re.test(t) || re.test(flat)) return { value: keep.numbers[i].value, form: nf[k] };
        // a slope worked out as a chain ends at it: "rise over run is 8/4 = 2"
        if (keep.numbers[i].type === 'slope' && new RegExp('(?:=|\\bequals|\\bes igual a)\\s*' + e + '(?![0-9]|[./][0-9])').test(t)) return { value: keep.numbers[i].value, form: nf[k] };
      }
    }
    for (i = 0; i < keep.sets.length; i++) {
      var S = keep.sets[i];
      if (grIsAll(S.set)) { var sm = SPECIAL_LEAK.exec(t); if (sm) return { form: sm[0] }; continue; }
      var forms = [grSetText(S.set, S.letter, 'en'), grSetText(S.set, S.letter, 'es'), grSetText(S.set, S.letter, 'en', g.fn), grIntervalText(S.set)].map(function (x) { return normalizeSymbols(x).toLowerCase().replace(/\s+/g, '').replace(/∞/g, '∞'); });
      var ct = normalizeSymbols(raw).toLowerCase().replace(/\s+/g, '');
      for (k = 0; k < forms.length; k++) if (forms[k].length >= 3 && ct.indexOf(forms[k]) >= 0) return { form: forms[k] };
    }
    // the kind of a boundary and the side to shade: named without its other choice
    var sents = flat.split(/[.!?;]+/);
    for (i = 0; i < keep.words.length; i++) {
      var w = keep.words[i], right = w.right, opp = GR_OPP[right];
      for (k = 0; k < sents.length; k++) {
        var s = ' ' + sents[k] + ' ', said = grSays(s, right);
        if (!said || grSays(s, opp)) continue;
        // a side word counts with a shading cue or alone ("the left side of the equation" is not about the graph)
        if ((w.kind === 'side' || w.kind === 'side1') && !/shad|sombre|region|half|mitad|arrow|flecha|toward|hacia/.test(s) && s.trim() !== said) continue;
        if (w.kind === 'dot' && !/circle|dot|point|circulo|punto/.test(s)) continue;
        if (w.kind === 'line' && !/line|linea|recta|boundary|borde|frontera/.test(s)) continue;
        return { form: said };
      }
    }
    if (g.mode === 'cross' && g.none) {
      var nm = SPECIAL_LEAK.exec(t) || /\b(?:parallel|paralelas?|never (?:cross|meet|intersect)|(?:do not|don't|doesn't|does not) (?:cross|meet|intersect)|no (?:se )?(?:cruzan|cortan|intersecan|encuentran)|nunca se (?:cruzan|cortan|encuentran)|same line|misma recta)\b/.exec(flat);
      if (nm) return { form: nm[0] };
    }
    if (g.mode === 'choose') {
      var letters = (raw.match(/(?:^|[^A-Za-z])([A-D])(?![A-Za-z])/g) || []).map(function (x) { return x.replace(/[^A-D]/g, ''); });
      var ctx = new RegExp('(?:graph|option|choice|answer|gráfica|grafica|opción|opcion|respuesta|pick|choose|select|circle|mark|elige|escoge|selecciona|marca)\\s*(?:is|es|:)?\\s*\\(?' + g.answer + '\\b', 'i');
      if (ctx.test(raw)) return { form: g.answer };
      var uniq = letters.filter(function (x, j) { return letters.indexOf(x) === j; });
      if (uniq.length === 1 && uniq[0] === g.answer && g.answer !== 'A') return { form: g.answer };
    }
    if (g.mode === 'compare' && g.how === 'name') {
      var other = g.fns.filter(function (F) { return F.name !== g.answer; })[0].name;
      var parts = flat.split(/[.!?;]+/);
      for (k = 0; k < parts.length; k++) {
        var s2 = ' ' + parts[k] + ' ', has = new RegExp('(?:^|[^a-z])' + g.answer + '(?:\\s*\\(\\s*x\\s*\\))?(?![a-z])').test(s2), hasO = new RegExp('(?:^|[^a-z])' + other + '(?:\\s*\\(\\s*x\\s*\\))?(?![a-z])').test(s2);
        if (has && !hasO && (/\b(?:greater|larger|bigger|higher|smaller|lower|more|less|mayor|menor|mas|answer|respuesta|wins|gana)\b/.test(s2) || s2.trim() === g.answer)) return { form: g.answer };
      }
    }
    if (g.mode === 'move' && g.effects) {
      for (k = 0; k < g.effects.length; k++) {
        var ef = g.effects[k], ow = FN_DIR_WORDS[ef.dir], op = FN_DIR_WORDS[{ up: 'down', down: 'up', left: 'right', right: 'left' }[ef.dir]];
        var tt = ' ' + flat.replace(/[^a-z0-9./\s-]/g, ' ').replace(/\.(?!\d)/g, ' ') + ' ', hasW = ow.some(function (x) { return tt.indexOf(' ' + x + ' ') >= 0; }), hasOp = op.some(function (x) { return tt.indexOf(' ' + x + ' ') >= 0; });
        if (hasW && !hasOp) return { form: ef.dir };
      }
    }
    return null;
  }
  // the item a graph problem is about, as one key (an example on the student's own item is refused)
  function grKey(P) {
    var g = P.graph, xs = [-2.3, 0.7, 3.1], fk = function (F) { return F.kind + ':' + xs.map(function (x) { var y = F.f(x); return isFinite(y) ? fmtNum(Math.round(y * 1e6) / 1e6) : '-'; }).join(',') + ':' + grIntervalText(F.dom); };
    if (g.targets) return 'pts:' + g.targets.map(grFmtPt).sort().join(';');
    if (g.mode === 'line') return 'line:' + [g.line.A, g.line.B, g.line.C].map(function (v) { return fmtNum(v); }).join(',');
    if (g.mode === 'numline') return 'num:' + fmtNum(g.one.c) + g.one.dir + g.one.closed;
    if (g.mode === 'ineq') return 'ineq:' + g.ineqs.map(function (I) { return [I.line.A, I.line.B, I.line.C].map(function (v) { return fmtNum(v); }).join(',') + I.side + I.strict; }).sort().join(';');
    if (g.mode === 'cross') return 'cross:' + g.fns.map(fk).sort().join(';');
    if (g.mode === 'curve') return 'curve:' + fk(g.fn);
    if (g.mode === 'read') return 'read:' + fk(g.fn) + ':' + g.asks.map(function (x) { return x.ask.type; }).join(',');
    if (g.mode === 'compare') return 'cmp:' + g.fns.map(fk).sort().join(';') + ':' + g.feature.key;
    if (g.mode === 'choose') return 'choose:' + fk(g.target);
    if (g.mode === 'move') return 'move:' + fk(g.base) + ':' + fk(g.moved);
    return 'graph:' + P.raw;
  }
  // a graph answer line in the other language's words (the math kept), for the page and the worked examples; null when
  // the line has no words to change
  var GR_PHRASES = [
    ['dashed line', 'línea discontinua'], ['solid line', 'línea continua'], ['shaded above', 'sombreado arriba'], ['shaded below', 'sombreado abajo'],
    ['shaded left', 'sombreado a la izquierda'], ['shaded right', 'sombreado a la derecha'], ['shaded the side with', 'sombreado del lado de'],
    ['open circle at', 'círculo abierto en'], ['closed circle at', 'círculo cerrado en'], ['open dot at', 'punto abierto en'], ['closed dot at', 'punto cerrado en'],
    ['point at', 'punto en'],
    ['axis of symmetry', 'eje de simetría'], ['y-intercept', 'intercepto con el eje y'], ['x-intercepts', 'interceptos con el eje x'], ['x-intercept', 'intercepto con el eje x'],
    ['all real numbers', 'todos los números reales'], ['vertex', 'vértice'], ['zeros', 'ceros'], ['asymptote', 'asíntota'], ['domain', 'dominio'], ['range', 'rango'],
    ['maximum', 'máximo'], ['minimum', 'mínimo'], ['slope', 'pendiente'], ['increasing', 'creciente'], ['decreasing', 'decreciente'], ['positive', 'positiva'], ['negative', 'negativa'],
    ['endpoint', 'extremo'], ['through', 'pasa por'], [' and ', ' y '], [' or ', ' o '], ['is in the solution', 'está en la solución'],
    ['right', 'derecha'], ['left', 'izquierda'], ['up', 'arriba'], ['down', 'abajo'], ['none', 'ninguno']
  ];
  function graphPhrase(text, lang) {
    var s = String(text == null ? '' : text), out = s, i, from = lang === 'es' ? 0 : 1, to = lang === 'es' ? 1 : 0;
    for (i = 0; i < GR_PHRASES.length; i++) {
      var w = GR_PHRASES[i][from], re = /^\s/.test(w) ? new RegExp('()' + escRe(w), 'gi') : new RegExp('(^|[^a-záéíóúñü-])' + escRe(w) + '(?![a-záéíóúñü])', 'gi');
      out = out.replace(re, function (m, pre) { return pre + GR_PHRASES[i][to]; });
    }
    return out === s ? null : out;
  }
  // a data answer line (extension 13) in the other language's words, the numbers kept ("median = 5" / "mediana = 5",
  // "strong negative association" / "asociación negativa fuerte"); null when the line has no words to change. Every
  // Spanish form is one the data checker reads back.
  var DL_PHRASES = [
    ['lower half', 'mitad inferior'], ['upper half', 'mitad superior'], ['no mode', 'no hay moda'], ['median', 'mediana'], ['mean', 'media'],
    ['mode', 'moda'], ['range', 'rango'], ['IQR', 'RIC'], ['minimum', 'mínimo'], ['maximum', 'máximo'], ['min', 'mínimo'], ['max', 'máximo'],
    ['sum', 'suma'], ['positive', 'positiva'], ['negative', 'negativa'], ['strong', 'fuerte'], ['moderate', 'moderada'], ['weak', 'débil'], ['and', 'y']
  ];
  function dataPhrase(text, lang) {
    var s = String(text == null ? '' : text), out = s, i, es = lang === 'es', from = es ? 0 : 1, to = es ? 1 : 0, W = '[a-záéíóúñü]';
    // the association: "strong negative association" is "asociación negativa fuerte", and back
    if (es) {
      out = out.replace(/(^|[^a-z])no association(?![a-z])/gi, '$1sin asociación')
        .replace(/(^|[^a-z])(?:(strong|moderate|weak) )?(positive|negative) association(?![a-z])/gi, function (m, pre, st, dir) { return pre + 'association ' + dir + (st ? ' ' + st : ''); })
        .replace(/(^|[^a-z])association(?![a-z])/gi, '$1asociación');
    } else {
      out = out.replace(new RegExp('(^|[^a-záéíóúñü])sin asociación(?!' + W + ')', 'gi'), '$1no association')
        .replace(new RegExp('(^|[^a-záéíóúñü])asociación (positiva|negativa)(?: (fuerte|moderada|débil))?(?!' + W + ')', 'gi'), function (m, pre, dir, st) { return pre + (st ? st + ' ' : '') + dir + ' asociación'; })
        .replace(new RegExp('(^|[^a-záéíóúñü])asociación(?!' + W + ')', 'gi'), '$1association');
    }
    for (i = 0; i < DL_PHRASES.length; i++) {
      var re = new RegExp('(^|[^a-záéíóúñü])' + escRe(DL_PHRASES[i][from]) + '(?!' + W + ')', DL_PHRASES[i][from] === 'IQR' || DL_PHRASES[i][from] === 'RIC' ? 'g' : 'gi');
      out = out.replace(re, function (m, pre) { return pre + DL_PHRASES[i][to]; });
    }
    return out === s ? null : out;
  }

  return {
    version: VERSION,
    normalize: normalize,
    normalizeMap: normalizeMap,
    cleanLine: cleanLine,
    lineSpan: lineSpan,
    locate: locate,
    locateLevels: LOCATE_LEVELS.slice(),
    follows: follows,
    parseLine: parseLine,
    terms: writtenTerms,
    rewrite: rewrite,
    analyzeProblem: analyzeProblem,
    classifyItem: clItemKey,
    interpretItem: inItemKey,
    interpretText: interpretText,
    interpretShow: interpretShow,
    check: check,
    // B8's fact (Simplify review; the words are K04's): finished work whose only line of the student's own is the answer.
    // { complete, own: the non-empty lines that are not a copy of the problem, answerOnly: complete with own === 1 }.
    // A line done for the student or from the sample is the page's to leave out before calling this.
    answerOnly: function (problemRaw, lines, opts) {
      var r = check(problemRaw, lines || [], opts);
      if (!r.ok) return { complete: false, own: 0, answerOnly: false };
      var body = (normalize(r.problem.body || '') || '').replace(/\s+/g, ''), own = 0;
      var swapped = body.split('=').length === 2 ? body.split('=')[1] + '=' + body.split('=')[0] : null;
      (lines || []).forEach(function (t) {
        var n = (normalize(t) || '').replace(/\s+/g, '');
        if (n && n !== body && n !== swapped) own++;
      });
      return { complete: r.state === 'complete', own: own, answerOnly: r.state === 'complete' && own === 1 };
    },
    // the number work after a label on a number-only problem ("x = -8 + 10", "-8 + 10 = x", "m = 12/3"), as check()
    // reads it, or null (never the Evaluate letter; Simplify review K02)
    labelWork: function (P, raw) { return P && P.ok && P.kind === 'expr' && P.numeric ? numberLabel(raw, P.evaluate ? P.evaluate.variable : null) : null; },
    funcLine: funcLine,
    // a graph phrase ("left 7", "shifted 2 units to the left") in one language's words ("izquierda 7"), or null
    funcPhrase: function (text, lang) { var g = fnPhrase(text); return g ? fnEffectText(g, lang) : null; },
    // graphs (extension 6, Part 4): a graph answer line in one language's words ("dashed line …, shaded above" /
    // "línea discontinua …, sombreado arriba"), or null; the item a graph problem is about
    graphPhrase: graphPhrase,
    // data lists (extension 13): a data answer line in one language's words ("median = 5" / "mediana = 5"), or null
    dataPhrase: dataPhrase,
    graphKey: function (P) { return P && P.ok && P.kind === 'graph' ? grKey(P) : null; },
    sameExpr: sameExpr,
    leakCheck: leakCheck,
    verifyExample: verifyExample,
    fmtNum: fmtNum,
    messages: MESSAGES,
    fillMessage: fillMessage,
    literalNext: literalNext,
    rounding: rounding,
    dataStats: dlStats,   // extension 13: every statistic of a list (and r of pairs), for the plots and the tests
    _internal: { isPrimeZ: isPrimeZ, fitPoly: fitPoly, polyRealRoots: polyRealRoots, isSimplified: isSimplified, isFactored: isFactored, evalAt: evalAt, sideGap: sideGap, xTermsCancel: xTermsCancel }
  };
}));
