/*
 * Algebra Step Checker: the card code (ideas step 6). A short code under "Show your teacher" that holds the closed
 * hand-off card (src/progress.js handoff().short), so a teacher can read a student's card on their own screen, on the
 * teacher page (/teacher) or in the teacher view's "Read a card code", without walking over. Nothing is stored or sent:
 * the student shows the code or reads it out, the teacher types it, and it is read in the teacher's browser.
 *  - card(d, { times, gaps }) -> the card as plain data, from PG.handoff()'s result d: d.short, the focus skill's row
 *    (its most repeated mistake, for "the same mistake n times") and the check-up's credited skills; times is
 *    handoff.short.repeatMistake.times, gaps(id) the foundation skills behind a 'prerequisite-gap' flag (src/app.js)
 *  - encode(card) -> 'K7M2-QX4P-…'   decode(code) -> { ok: true, card } or { ok: false, reason } with reason 'empty',
 *    'short', 'letters', 'typo' (a check that does not add up, or bits that do not read), 'savecode' (a save code typed
 *    in the box) or 'newer' (a later format)
 *  - normalize(card): the card as the code carries it (decode(encode(c)).card deep-equals normalize(c))
 *  - items(card, ctx) / draw(doc, card, ctx): the closed card's at most five items in words (teacher text, English) and
 *    as a <ul class="ho-short">: the one renderer of the student page's short card (src/app.js hoShortList) and of a
 *    decoded card. ctx: { name(skillId), label(mistakeId), details } (details false: the "n more" words point at the
 *    student's own card, since a decoded card has no Details)
 *  - reader(doc, opts): the "Read a card code" box (a text box, a button, a kind line for a code that does not read,
 *    and the card), the same on the teacher page and in the teacher view
 *  - words: { moves, reasons, flags }: the English words of the hand-off codes (the codes are the `handoff` section of
 *    src/tree-config.js); src/app.js reads them from here for the rest of the card
 * The card holds ids and counts only, never a name, problem text, work, answer, date or class code:
 *   { totals: { alone, helped, answerOnly }, exit: null | { id, ok },
 *     focus: null | { id, source: 'flagged' | 'cleared', flags: [codes], move, n, gaps: [ids] }
 *                 | { id, source: 'checkup', reason: 'missed' | 'not-sure' | 'new', from, move },
 *     ('cleared': version 1's K09 "Cleared by the end", a repeat the student got past later in the visit)
 *     repeats: [{ id: mistake id, n, alone }], times (null with no repeats), repeatsMore,
 *     recheck: [ids], credited: [the ids of recheck credited by the check-up, not asked], recheckMore,
 *     unfinished: null | { n, mistake: mistake id or null } }   (problems started and not finished: Step Q15)
 * The format (version 3 for a card with problems started and not finished, else version 2; version 1 still reads), as bits, then Crockford base32 (as the save code: 0-9 and A-Z without I, L, O, U; any case;
 * O reads as 0, I and L as 1; dashes and spaces are skipped; a "Card code:" label copied in front is taken off) in groups of 4,
 * with 2 check characters at the end:
 *    3  format version (3 with the last field below, 2 without it, so a card with nothing unfinished has the same code as
 *         before Step Q15; a version-1 code reads with version 1's 6 flags and no cleared bit)
 *       totals: alone, helped, answerOnly, each in Elias gamma (+1)
 *    1  exit question? then 8 skill, 1 solved on the first check
 *    1  focus? then 8 skill, 1 source (0 flagged, 1 check-up), 4 move (MOVES, 0 none);
 *         flagged: 7 flags (one bit each, FLAGS order; version 1: 6, FLAGS_V1), then 1 cleared (not in version 1); with
 *         'same-mistake' its count in gamma; with 'prerequisite-gap' gamma(how many + 1) and 8 each;  check-up: 2 reason
 *         (REASONS), 1 from? then 8 skill
 *       repeats: gamma(how many + 1); with any, 1 (0: times is 2; 1: gamma(times) follows), then each 7 mistake
 *         (MISTAKES), gamma(n - times + 1), gamma(fixed alone + 1), then gamma(more + 1)
 *       recheck: gamma(how many + 1), each 8 skill and 1 credited; with any, gamma(more + 1)
 *       unfinished (version 3 only, never 0): gamma(how many), 1 mistake? then 7 mistake (MISTAKES)
 *    then 0 bits up to a whole character (a code with a whole character more, or a 1 there, does not read).
 * Skills are numbered by the save code's version 1 list (src/savecode.js lists[1], frozen), mistakes by MISTAKES below
 * * (append only: an index never changes). Lengths: a card with nothing on it is 4 characters, a typical card (a problem
 * or three, one flagged skill, one mistake twice, a skill or two to recheck) 13 to 19, the longest about 40;
 * "Started, not finished" adds 2 or 3.
 * The 2 check characters are a weighted sum of the others mod 1021 started from a salt of its own, so any one
 * mistyped character and any two swapped neighbours are caught, and a save code never reads as a card code (nor a
 * card code as a save code).
 * UMD (window.StepCheckCardCode; reads window.StepCheckSaveCode, so it comes after src/savecode.js). Plain ES5. No
 * storage, clock or network; the DOM only in draw() and reader(), when a page calls them.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./savecode.js'));
  else root.StepCheckCardCode = factory(root.StepCheckSaveCode);
}(typeof self !== 'undefined' ? self : this, function (SC) {
  'use strict';

  var ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var VERSION = 3;   // the newest format this file reads; encode() writes 3 only for a card with unfinished problems, else 2
  var SALT = 509;   // the check's start: a save code's is 0
  var MAX = 9999;   // a count never goes past this in a code
  var TIMES = 2;    // the repeats' threshold the code carries in one bit
  var SKILLS = SC.lists[1];
  // Version 1's mistake order (src/problems.js's catalog as of ideas step 6). Add new ones at the end only.
  var MISTAKES = ['distribute-partial', 'distribute-negative', 'move-term-sign', 'divide-one-term', 'inverse-operation', 'sign-slip',
    'arithmetic', 'combine-unlike', 'inequality-flip', 'inequality-endpoint', 'square-binomial', 'factoring', 'called-prime', 'zero-product',
    'lost-solution', 'extra-solution', 'exponent-rules', 'like-terms-exponent', 'setup-reversed-order', 'fraction-clearing', 'changed-symbol',
    'changed-type', 'substituted-same-equation', 'elimination-alignment', 'special-case-mixup', 'forgot-plus-minus', 'negative-square',
    'discriminant-sign', 'neg-b-dropped', 'formula-denominator', 'complete-square-unbalanced', 'word-setup', 'rate-start-swap', 'add-vs-multiply',
    'setup-wrong-operation', 'growth-factor-rate', 'inequality-words', 'one-side-only', 'order-of-operations', 'dropped-variable',
    'add-across-fractions', 'fraction-divide-flip', 'inverse-inside-side', 'slope-flipped', 'rate-ignores-x-step', 'variable-canceled-to-zero',
    'less-than-order', 'rounding-precision', 'exact-needed', 'vertex-sign', 'complete-square-half', 'complete-square-take-away', 'shift-direction',
    'median-unsorted', 'mean-median-mixup', 'quartile-include-median', 'iqr-vs-range', 'population-sd', 'association-sign', 'r-sign-strength',
    'freq-vs-value', 'histogram-bin-edge', 'sequence-n-off-by-one', 'exp-division-reversed', 'exp-ratio-not-root', 'exp-start-not-at-zero',
    'shift-axis-swap', 'association-strength', 'input-output-swap', 'non-viable-answer', 'intercept-axis-swap', 'mixed-measures', 'center-only',
    'correlation-as-cause', 'early-values-only', 'coordinates-swapped', 'boundary-dashed-solid', 'shaded-wrong-side', 'interval-uses-y',
    'compare-wrong-feature', 'other',
    // the merge with the Simplify review's version 1 (K06): its three new mistake types
    'divided-other-order', 'power-skipped-coefficient', 'zero-power-is-zero',
    // Step Q3: the plain numbers of one side put together to another total
    'combine-numbers'];
  // the flags in src/progress.js handoff()'s order (a row's flags come back in it), and the suggested moves (the values of
  // handoff.moves in src/tree-config.js). A new flag starts a new version (one bit each); a new move goes at the end of
  // MOVES (4 bits hold 15), with its words in WORDS.moves
  // Version 2 (the merge with the Simplify review's version 1): 'unnamed-repeat' (K09, slips the checker could not name)
  // in handoff()'s order, and a bit for a focus that was cleared by the end of the visit (K09). FLAGS_V1 reads older codes.
  var FLAGS_V1 = ['stuck', 'same-mistake', 'warm-up-not-cleared', 'rapid-hints', 'answer-guessing', 'prerequisite-gap'];
  var FLAGS = ['stuck', 'same-mistake', 'unnamed-repeat', 'warm-up-not-cleared', 'rapid-hints', 'answer-guessing', 'prerequisite-gap'];
  var MOVES = ['prerequisite-first', 'balance-objects', 'number-line', 'area-model', 'redo-aloud', 'sit-one-line', 'show-one-step',
    'warm-up-prereq', 'retry-warm-up', 'watch-one-problem', 'first-teach', 'ask-on-paper'];
  var REASONS = ['missed', 'not-sure', 'new'];

  // The English words of the codes (teacher text). src/app.js reads these for the rows under Details too.
  var WORDS = {
    moves: { 'balance-objects': 'a 3-minute balance re-teach with real objects', 'number-line': 'a number-line repair with the same numbers',
      'sit-one-line': 'sit with the student for one line', 'prerequisite-first': 'go one skill down the tree: practice the prerequisite first',
      'warm-up-prereq': 'a 2-minute warm-up on the foundation skill, then back to this one', 'area-model': 'draw the area model together, then watch one problem',
      'redo-aloud': 'have the student redo one line aloud while you watch', 'retry-warm-up': 'retry the warm-up questions together on paper',
      'watch-one-problem': 'watch one problem start to finish', 'first-teach': 'teach this move from the start, then watch one problem',
      'ask-on-paper': 'ask one question on this skill on paper, then teach from where it breaks', 'show-one-step': 'ask for one written step before the answer, then watch one problem' },
    reasons: { missed: 'missed', 'not-sure': 'not sure', 'new': 'new to them' },
    flags: { 'same-mistake': 'the same mistake {n} times', 'warm-up-not-cleared': 'a warm-up that did not clear it', 'rapid-hints': 'rapid hint clicks',
      'prerequisite-gap': 'a prerequisite gap (a foundation skill)', stuck: 'stuck (many tries, no solve alone)', 'answer-guessing': 'answers tried with no work shown',
      'unnamed-repeat': 'slips the checker could not name, again and again' }
  };

  function has(list, x) { return list.indexOf(x) >= 0; }
  function count(n) { n = Math.floor(+n || 0); return n < 0 ? 0 : n > MAX ? MAX : n; }
  function idOf(list, x) { return typeof x === 'string' && has(list, x) ? x : null; }

  // ---- the card, as plain data
  // the card exactly as a code carries it: known ids only, whole counts, every field there
  function normalize(c) {
    c = c || {};
    var T = c.totals || {}, i;
    var out = { totals: { alone: count(T.alone), helped: count(T.helped), answerOnly: count(T.answerOnly) }, exit: null, focus: null,
      repeats: [], times: null, repeatsMore: 0, recheck: [], credited: [], recheckMore: 0, unfinished: null };
    if (c.exit && idOf(SKILLS, c.exit.id)) out.exit = { id: c.exit.id, ok: c.exit.ok === true };
    var F = c.focus;
    if (F && idOf(SKILLS, F.id)) {
      var move = idOf(MOVES, F.move);
      if (F.source === 'checkup') {
        out.focus = { id: F.id, source: 'checkup', reason: idOf(REASONS, F.reason) || 'missed', from: idOf(SKILLS, F.from), move: move };
      } else {
        var flags = FLAGS.filter(function (f) { return F.flags instanceof Array && has(F.flags, f); });
        var gaps = [];
        if (has(flags, 'prerequisite-gap') && F.gaps instanceof Array) for (i = 0; i < F.gaps.length; i++) if (idOf(SKILLS, F.gaps[i]) && !has(gaps, F.gaps[i])) gaps.push(F.gaps[i]);
        out.focus = { id: F.id, source: F.source === 'cleared' ? 'cleared' : 'flagged', flags: flags, move: move, n: has(flags, 'same-mistake') ? Math.max(1, count(F.n)) : null, gaps: gaps };
      }
    }
    var times = Math.max(1, count(c.times == null ? TIMES : c.times));
    (c.repeats instanceof Array ? c.repeats : []).forEach(function (m) {
      if (!m || !idOf(MISTAKES, m.id)) return;
      var n = Math.max(times, count(m.n));
      out.repeats.push({ id: m.id, n: n, alone: Math.min(n, count(m.alone)) });
    });
    if (out.repeats.length) { out.times = times; out.repeatsMore = count(c.repeatsMore); }
    var cr = c.credited instanceof Array ? c.credited : [];
    (c.recheck instanceof Array ? c.recheck : []).forEach(function (id) {
      if (!idOf(SKILLS, id) || has(out.recheck, id)) return;
      out.recheck.push(id);
      if (has(cr, id)) out.credited.push(id);
    });
    if (out.recheck.length) out.recheckMore = count(c.recheckMore);
    if (c.unfinished && count(c.unfinished.n)) out.unfinished = { n: count(c.unfinished.n), mistake: idOf(MISTAKES, c.unfinished.mistake) };
    return out;
  }
  // the card of the page's hand-off data (PG.handoff's result): the closed card's items and what their words need
  function card(d, opts) {
    var S = (d && d.short) || {}, o = opts || {}, F = S.focus, f = null, i;
    if (F && F.source === 'checkup') f = { id: F.id, source: 'checkup', reason: F.reason, from: F.from, move: F.move };
    else if (F) {
      var most = 0, rows = (d && d.rows) || [];
      for (i = 0; i < rows.length; i++) if (rows[i].id === F.id) (rows[i].mistakes || []).forEach(function (m) { if (m.n > most) most = m.n; });
      f = { id: F.id, source: F.source === 'cleared' ? 'cleared' : 'flagged', flags: F.flags || [], move: F.move, n: most,
        gaps: F.flags && has(F.flags, 'prerequisite-gap') && typeof o.gaps === 'function' ? o.gaps(F.id) || [] : [] };
    }
    var cr = (d && d.checkup && d.checkup.credited) || [];
    return normalize({ totals: S.totals, exit: S.exit, focus: f, repeats: S.repeats, times: o.times, repeatsMore: S.repeatsMore,
      recheck: S.recheck, credited: (S.recheck || []).filter(function (id) { return has(cr, id); }), recheckMore: S.recheckMore, unfinished: S.unfinished });
  }

  // ---- bits
  function Writer() { this.bits = []; }
  Writer.prototype.put = function (value, n) { for (var i = n - 1; i >= 0; i--) this.bits.push(Math.floor(value / Math.pow(2, i)) % 2); };
  Writer.prototype.gamma = function (v) {   // v >= 1
    var n = 0, x = v;
    while (x > 1) { x = Math.floor(x / 2); n++; }
    this.put(0, n); this.put(v, n + 1);
  };
  function Reader(bits) { this.bits = bits; this.i = 0; }
  Reader.prototype.get = function (n) {
    var v = 0;
    for (var k = 0; k < n; k++) { if (this.i >= this.bits.length) throw new Error('short'); v = v * 2 + this.bits[this.i++]; }
    return v;
  };
  Reader.prototype.gamma = function () {
    var n = 0;
    while (this.get(1) === 0) { n++; if (n > 20) throw new Error('bad'); }
    return n ? Math.pow(2, n) + this.get(n) : 1;
  };
  function check(vals) {
    var sum = SALT;
    for (var i = 0; i < vals.length; i++) sum = (sum + (i + 1) * (vals[i] + 1)) % 1021;
    return [Math.floor(sum / 32), sum % 32];
  }

  function encode(c) {
    var C = normalize(c), w = new Writer(), i;
    var skill = function (id) { w.put(SKILLS.indexOf(id), 8); };
    w.put(C.unfinished ? 3 : 2, 3);
    w.gamma(C.totals.alone + 1); w.gamma(C.totals.helped + 1); w.gamma(C.totals.answerOnly + 1);
    w.put(C.exit ? 1 : 0, 1);
    if (C.exit) { skill(C.exit.id); w.put(C.exit.ok ? 1 : 0, 1); }
    var F = C.focus;
    w.put(F ? 1 : 0, 1);
    if (F) {
      skill(F.id);
      w.put(F.source === 'checkup' ? 1 : 0, 1);
      w.put(F.move ? MOVES.indexOf(F.move) + 1 : 0, 4);
      if (F.source === 'checkup') {
        w.put(REASONS.indexOf(F.reason), 2);
        w.put(F.from ? 1 : 0, 1);
        if (F.from) skill(F.from);
      } else {
        for (i = 0; i < FLAGS.length; i++) w.put(has(F.flags, FLAGS[i]) ? 1 : 0, 1);
        w.put(F.source === 'cleared' ? 1 : 0, 1);
        if (F.n != null) w.gamma(F.n);
        if (has(F.flags, 'prerequisite-gap')) { w.gamma(F.gaps.length + 1); F.gaps.forEach(skill); }
      }
    }
    w.gamma(C.repeats.length + 1);
    if (C.repeats.length) {
      if (C.times === TIMES) w.put(0, 1);
      else { w.put(1, 1); w.gamma(C.times); }
      C.repeats.forEach(function (m) { w.put(MISTAKES.indexOf(m.id), 7); w.gamma(m.n - C.times + 1); w.gamma(m.alone + 1); });
      w.gamma(C.repeatsMore + 1);
    }
    w.gamma(C.recheck.length + 1);
    C.recheck.forEach(function (id) { skill(id); w.put(has(C.credited, id) ? 1 : 0, 1); });
    if (C.recheck.length) w.gamma(C.recheckMore + 1);
    if (C.unfinished) {
      w.gamma(C.unfinished.n);
      w.put(C.unfinished.mistake ? 1 : 0, 1);
      if (C.unfinished.mistake) w.put(MISTAKES.indexOf(C.unfinished.mistake), 7);
    }
    while (w.bits.length % 5) w.bits.push(0);
    var vals = [];
    for (i = 0; i < w.bits.length; i += 5) vals.push(w.bits[i] * 16 + w.bits[i + 1] * 8 + w.bits[i + 2] * 4 + w.bits[i + 3] * 2 + w.bits[i + 4]);
    vals = vals.concat(check(vals));
    return vals.map(function (v) { return ALPHABET.charAt(v); }).join('').replace(/(.{4})(?=.)/g, '$1-');
  }

  // a copied line keeps its label ("Card code: 5D5S-…", from the student's screen): it is taken off first
  function clean(code) {
    return String(code || '').replace(/^\s*card\s*code\s*:?/i, '').toUpperCase().replace(/[\s\-–—_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  }
  function decode(code) {
    var s = clean(code), vals = [], i;
    if (!s.length) return { ok: false, reason: 'empty' };
    for (i = 0; i < s.length; i++) {
      var v = ALPHABET.indexOf(s.charAt(i));
      if (v < 0) return { ok: false, reason: 'letters' };
      vals.push(v);
    }
    if (s.length < 4) return { ok: false, reason: 'short' };
    var body = vals.slice(0, -2), want = check(body);
    if (want[0] !== vals[vals.length - 2] || want[1] !== vals[vals.length - 1]) {
      var sv = SC.decode(code);
      return { ok: false, reason: sv && sv.ok ? 'savecode' : 'typo' };
    }
    var bits = [];
    body.forEach(function (x) { for (var k = 4; k >= 0; k--) bits.push((x >> k) & 1); });
    try {
      var r = new Reader(bits), version = r.get(3);
      if (version < 1 || version > VERSION) return { ok: false, reason: version > VERSION ? 'newer' : 'typo' };
      var flagList = version === 1 ? FLAGS_V1 : FLAGS;
      var skill = function () { var x = r.get(8); if (x >= SKILLS.length) throw new Error('skill'); return SKILLS[x]; };
      var mistake = function () { var x = r.get(7); if (x >= MISTAKES.length) throw new Error('mistake'); return MISTAKES[x]; };
      var C = { totals: { alone: r.gamma() - 1, helped: r.gamma() - 1, answerOnly: r.gamma() - 1 }, exit: null, focus: null,
        repeats: [], times: null, repeatsMore: 0, recheck: [], credited: [], recheckMore: 0, unfinished: null };
      if (r.get(1)) C.exit = { id: skill(), ok: r.get(1) === 1 };
      if (r.get(1)) {
        var id = skill(), source = r.get(1), mv = r.get(4);
        if (mv > MOVES.length) throw new Error('move');
        var move = mv ? MOVES[mv - 1] : null;
        if (source) {
          var why = r.get(2);
          if (why >= REASONS.length) throw new Error('reason');
          C.focus = { id: id, source: 'checkup', reason: REASONS[why], from: r.get(1) ? skill() : null, move: move };
        } else {
          var flags = [], cleared = false;
          for (i = 0; i < flagList.length; i++) if (r.get(1)) flags.push(flagList[i]);
          if (version >= 2) cleared = r.get(1) === 1;
          var n = has(flags, 'same-mistake') ? r.gamma() : null, gaps = [];
          if (has(flags, 'prerequisite-gap')) { var g = r.gamma() - 1; for (i = 0; i < g; i++) gaps.push(skill()); }
          C.focus = { id: id, source: cleared ? 'cleared' : 'flagged', flags: FLAGS.filter(function (f) { return has(flags, f); }), move: move, n: n, gaps: gaps };
        }
      }
      var nr = r.gamma() - 1;
      if (nr) {
        C.times = r.get(1) ? r.gamma() : TIMES;
        for (i = 0; i < nr; i++) {
          var mid = mistake(), mn = r.gamma() - 1 + C.times;
          C.repeats.push({ id: mid, n: mn, alone: r.gamma() - 1 });
        }
        C.repeatsMore = r.gamma() - 1;
      }
      var nc = r.gamma() - 1;
      for (i = 0; i < nc; i++) { var rid = skill(); C.recheck.push(rid); if (r.get(1)) C.credited.push(rid); }
      if (nc) C.recheckMore = r.gamma() - 1;
      if (version >= 3) { C.unfinished = { n: r.gamma(), mistake: null }; if (r.get(1)) C.unfinished.mistake = mistake(); }
      // what is left is the padding to a whole character: fewer than 5 bits, all 0
      if (bits.length - r.i >= 5) return { ok: false, reason: 'typo' };
      while (r.i < bits.length) if (r.get(1)) return { ok: false, reason: 'typo' };
      // a card no student page could make (a count past the limit, a fixed-alone count past its count, a skill twice)
      var again = normalize(C);
      if (JSON.stringify(again) !== JSON.stringify(C)) return { ok: false, reason: 'typo' };
      return { ok: true, card: C };
    } catch (e) {
      return { ok: false, reason: 'typo' };
    }
  }

  // ---- the card in words: the closed card's items, in the spec's order (src/progress.js shortCard)
  function moveWords(code) { return WORDS.moves[code] || code || WORDS.moves['watch-one-problem']; }
  // "(missed on the check-up)", "(the check-up stepped down here after a miss on …)", "(not sure)", "(new to them on …)"
  function why(x, name) {
    if (x.reason === 'missed') return x.from && x.from !== x.id ? '(the check-up stepped down here after a miss on ' + name(x.from) + ')' : '(missed on the check-up)';
    return '(' + (WORDS.reasons[x.reason] || x.reason) + (x.from ? ' on ' + name(x.from) : '') + ')';
  }
  // a row's flags in words: "the same mistake 3 times", "a prerequisite gap (a foundation skill): A and B", …
  function flagWords(flags, n, gaps, name) {
    return flags.map(function (f) {
      var w = (WORDS.flags[f] || f).replace('{n}', String(n));
      return f === 'prerequisite-gap' && gaps && gaps.length ? w + ': ' + gaps.map(name).join(' and ') : w;
    });
  }
  function totalsWords(T) {
    return 'Finished alone: ' + T.alone + (T.answerOnly ? ' (' + T.answerOnly + ' with the answer only)' : '') + '. With help: ' + T.helped + '.';
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  // "1. Came up: Sign error with a negative and parentheses." / "3. Came up most: …" / "1." (no slip on them)
  function unfinishedWords(u, label) {
    if (!u.mistake) return u.n + '.';
    return u.n + '. ' + (u.n > 1 ? 'Came up most: ' : 'Came up: ') + (u.mistake === 'other' ? 'a slip the checker could not name' : cap(label(u.mistake))) + '.';
  }
  // the first item's lines when a problem was started and not finished: that first, then the totals under it (Step Q15:
  // one item of two short lines, so the closed card keeps to five)
  function unfinishedLines(c, label) {
    var w = totalsWords(c.totals), at = w.indexOf(':') + 1;
    return [['Started, not finished:', unfinishedWords(c.unfinished, label)], [w.slice(0, at), w.slice(at + 1)]];
  }
  // [{ kind, cls, text }] or, for the one skill that needs the teacher, [{ kind, attrs, lines: [[label, words]] }]
  function items(c, ctx) {
    var name = ctx.name, label = ctx.label, under = ctx.details === false ? ' more under Details on the student’s card' : ' more under Details', out = [];
    out.push(c.unfinished ? { kind: 'finished', cls: 'ho-totals', attrs: { 'data-unfinished': String(c.unfinished.n) }, lines: unfinishedLines(c, label) } :
      { kind: 'finished', cls: 'ho-totals', text: totalsWords(c.totals) });
    if (c.exit) out.push({ kind: 'exit', text: 'Exit question on ' + name(c.exit.id) + ': ' + (c.exit.ok ? 'solved on the first check.' : 'not yet on the first check.') });
    if (c.focus) {
      var F = c.focus;
      var whyWords = F.source !== 'checkup' ? flagWords(F.flags, F.n, F.gaps, name).join(', ') : 'where the check-up starts ' + why(F, name);
      // K09 (version 1): a repeat the student got past by the end of the visit says so, with no move
      out.push({ kind: 'focus', attrs: { 'data-focus': F.id, 'data-source': F.source }, lines: F.source === 'cleared' ?
        [['Cleared by the end:', name(F.id)], ['Why:', whyWords + ', then a problem solved with no help asked.']] :
        [['Needs you most:', name(F.id)], ['Why:', whyWords], ['Try:', moveWords(F.move)]] });
    }
    if (c.repeats.length) {
      out.push({ kind: 'repeats', text: 'Came up ' + (c.times === 2 ? 'twice' : c.times + ' times') + ' or more: ' +
        c.repeats.map(function (m) { return cap(label(m.id)) + ' (' + m.n + ' times; fixed alone ' + m.alone + ')'; }).join(', ') +
        (c.repeatsMore ? ', and ' + c.repeatsMore + under : '') + '.' });
    }
    var rname = function (id) { return name(id) + (has(c.credited, id) ? ' (credited, not asked)' : ''); };
    if (c.recheckMore) out.push({ kind: 'recheck', cls: 'ho-recheck-short', text: 'Recheck on paper another day: ' + c.recheck.map(rname).join('; ') + '; and ' + c.recheckMore + under + '.' });
    else out.push({ kind: 'recheck', cls: 'ho-recheck', text: 'Recheck on paper another day: ' + (c.recheck.length ? c.recheck.map(rname).join('; ') : 'none yet') + '.' });
    return out;
  }
  function draw(doc, c, ctx) {
    var ul = doc.createElement('ul');
    ul.className = 'ho-short';
    items(c, ctx).forEach(function (it) {
      var li = doc.createElement('li');
      if (it.attrs) Object.keys(it.attrs).forEach(function (k) { li.setAttribute(k, it.attrs[k]); });
      li.className = 'ho-item' + (it.cls ? ' ' + it.cls : '');
      li.setAttribute('data-item', it.kind);
      if (it.lines) {
        // three short lines with bold labels, so the item stays short on a phone
        it.lines.forEach(function (p, i) {
          if (i) li.appendChild(doc.createTextNode(' '));
          var span = doc.createElement('span'), strong = doc.createElement('strong');
          span.className = 'ho-line';
          strong.textContent = p[0];
          span.appendChild(strong);
          span.appendChild(doc.createTextNode(' ' + p[1]));
          li.appendChild(span);
        });
      } else li.textContent = it.text;
      ul.appendChild(li);
    });
    return ul;
  }
  // the code's letters one by one, for a screen reader ("K 7 M 2 - Q X 4 P"), as the save code's label
  function spell(code) { return String(code).split('').join(' '); }

  // ---- "Read a card code": the box, the same on the teacher page and in the teacher view (teacher text, English)
  //   reader(doc, { id: prefix for the ids, level: the card's heading level, name, label, intro }) -> the box's element
  // What is typed stays in the box; nothing is stored or sent. A code that does not read gets one kind line.
  var READ_NOTES = {
    empty: 'Type the code from under “Card for your teacher” on the student’s screen.',
    short: 'That code is too short. A card code has at least 4 letters and numbers; check it with the student.',
    letters: 'A card code has only letters, numbers and dashes. Check it with the student, then try again.',
    typo: 'That code doesn’t read. Ask the student to read it again, one letter at a time.',
    savecode: 'That is a save code, which keeps the student’s progress. The card code is the one under “Card for your teacher”.',
    newer: 'That code is from a newer version of the app. Reload this page and try again.'
  };
  function reader(doc, opts) {
    var o = opts || {}, pre = o.id || 'cc', lvl = Math.min(6, Math.max(2, o.level || 3));
    var el = function (tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    var box = el('div', 'cc-reader');
    box.id = pre;
    box.setAttribute('lang', 'en');
    if (o.intro) box.appendChild(el('p', 't-sub cc-intro', o.intro));
    var lab = el('label', null, 'Card code');
    lab.setAttribute('for', pre + '-input');
    var input = el('input', 'cc-input');
    input.type = 'text'; input.id = pre + '-input';
    input.setAttribute('autocomplete', 'off'); input.setAttribute('autocapitalize', 'characters'); input.setAttribute('spellcheck', 'false');
    input.setAttribute('placeholder', 'Like 5D5S-02GG-80ZB-D');
    var btn = el('button', 'btn btn--ghost', 'Show the card');
    btn.type = 'button'; btn.id = pre + '-read';
    var row = el('div', 'custom-row cc-row');
    row.appendChild(input); row.appendChild(btn);
    var field = el('div', 'cc-field');
    field.appendChild(lab); field.appendChild(row);
    box.appendChild(field);
    var note = el('p', 'field-error cc-note');
    note.id = pre + '-note';
    note.setAttribute('role', 'alert');
    note.hidden = true;
    box.appendChild(note);
    var out = el('div', 'cc-out');
    out.id = pre + '-out';
    box.appendChild(out);
    var shownFor = null;   // the words in the box when a card was last drawn from them
    function show() {
      var res = decode(input.value);
      while (out.firstChild) out.removeChild(out.firstChild);
      if (!res.ok) {
        shownFor = null;   // (the card is gone)
        note.textContent = READ_NOTES[res.reason] || READ_NOTES.typo;
        note.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', note.id);
        input.focus();
        return res;
      }
      shownFor = input.value;
      note.textContent = ''; note.hidden = true;
      input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
      var code = encode(res.card);
      var sec = el('section', 'ho-card ho-card--short cc-card');
      sec.id = pre + '-card';
      sec.setAttribute('lang', 'en');
      var title = el('h' + lvl, 'ho-card__title', 'The student’s card');
      title.id = pre + '-card-title';
      title.setAttribute('tabindex', '-1');
      sec.setAttribute('aria-labelledby', title.id);
      sec.appendChild(title);
      var from = el('p', 'cc-from');
      var seen = el('span', null, 'From card code ' + code + '.');
      seen.setAttribute('aria-hidden', 'true');
      from.appendChild(seen);
      from.appendChild(el('span', 'sr-only', 'From card code ' + spell(code) + '.'));
      sec.appendChild(from);
      sec.appendChild(draw(doc, res.card, { name: o.name, label: o.label, details: false }));
      sec.appendChild(el('p', 'field-note', 'Read here, in your browser, from the code alone; nothing is stored or sent. The rows for each skill stay on the student’s screen, under Details.'));
      out.appendChild(sec);
      title.focus();
      return res;
    }
    btn.addEventListener('click', show);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); show(); } });
    // back in the box for the next student's code: a code whose card is on show is selected, so typing replaces it (no
    // Ctrl+A first). Anything else (words not read yet, a code that did not read) is left as it is, so a page redraw that
    // gives the focus back mid-code keeps the caret. A click that lands in the box would otherwise put the caret where it
    // landed and undo the selection.
    var byClick = false;
    var readAlready = function () { return shownFor !== null && input.value === shownFor && input.value !== ''; };
    input.addEventListener('mousedown', function () { byClick = doc.activeElement !== input; });
    input.addEventListener('focus', function () { if (readAlready()) input.select(); });
    input.addEventListener('mouseup', function (e) {
      if (!byClick) return;
      byClick = false;
      if (!readAlready() || (input.selectionStart === 0 && input.selectionEnd === input.value.length)) return;
      e.preventDefault();
      input.select();
    });
    return box;
  }

  return { encode: encode, decode: decode, clean: clean, normalize: normalize, card: card, items: items, draw: draw, reader: reader, spell: spell,
    words: WORDS, moveWords: moveWords, why: why, flagWords: flagWords, totalsWords: totalsWords, unfinishedWords: unfinishedWords, notes: READ_NOTES,
    lists: { skills: SKILLS, mistakes: MISTAKES, flags: FLAGS, moves: MOVES, reasons: REASONS }, version: VERSION };
}));
