/*
 * Algebra Step Checker: the like-terms explore mode (V2), "Explore with pictures".
 * A student on a Simplify / "Combine like terms" problem taps terms, sorts them into groups, guesses how many
 * tiles will be left, and takes away zero pairs. Each action that changes the work writes the next line, and
 * every such line is checked with StepCheck.check before it is written (the engine decides right and wrong, as
 * for a typed line). This file only decides the flow: which sentence comes next, which picture to show, when to
 * offer help. No DOM, no clock, no storage: the page sends events (timers arrive as tick events) and carries out
 * the effects. UMD like src/engine.js: Node require / window.StepCheckExplore. Plain ES5.
 *
 * API
 *   init({ config })              a new visit (config: overrides of src/pictures-config.js, like { explore: {...} })
 *   eligible(problem, lines, checkResult, { config })
 *       -> { ok, start: { index (-1: the problem itself), text, T }, reason, kinds }
 *       reason when not: problem, not-simplify, needs-look, finished, unreadable, not-an-expression, parentheses,
 *       letters, no-letter, term-count, not-whole, power, zero-term, written-form, nothing-to-combine, no-picture
 *   step(state, event) -> { state, effects }   pure: the state passed in is never changed
 *   view(state)                   what the panel shows now (prompt, note, picture, controls)
 *   chooseModel(on, canDraw, cfg), classifyGuess(T, like, guess), pickPrereq(cfg, family, ctx),
 *   whyQuestion(T, opts), teacherSummary(state)
 *
 * Events: { type: 'open', problem, lines, check }, { type: 'close' }, { type: 'tick', seconds, sheetEmpty,
 *   eligible, problem } (sheetEmpty/eligible/problem are only read while the panel is closed, for the quiet offer),
 *   { type: 'tap', id } (a term chip or picture), { type: 'pick', id } (a tile block; the same as tap), { type:
 *   'help' } ("Help me start"), { type: 'sortRest' } ("Sort the rest for me"), { type: 'guess', count, sign: 1 |
 *   -1 | 0 } (tiles; 0 = None left) or { type: 'guess', value } (number line), { type: 'removePair' }, { type:
 *   'removeAll' }, { type: 'join' } ("Put them together", or "Show where I end up" on the number line), { type:
 *   'another' } ("Show another way"), { type: 'pause' }, { type: 'resume' }, { type: 'visibility', hidden },
 *   { type: 'prereqAnswer', choice | value }, { type: 'whyChoice', choice }, { type: 'sheetChecked', result, lines }
 *   (after every check of the sheet, including the ones that follow a written line).
 * Effects, in the order to carry them out:
 *   { type: 'writeLine', text, index, replace, how }  put text at line index + 1 (replace: instead of that line),
 *       then run the page's check and send sheetChecked. Already checked ok with StepCheck.check here.
 *   { type: 'show', model: 'tiles' | 'numberLine' | 'termGroups' | 'shapes' | null, line, opts, aside }  draw
 *       StepCheckPictures[model](StepCheck.terms(line), opts); null clears the picture; aside: next to it instead.
 *   { type: 'mark', ids }  outline these terms in the chips and the picture (two-way highlight).
 *   { type: 'say', key, params, slot }  a sentence from src/strings.js. slot: 'note' (what just happened),
 *       'prompt' (what to do now; the whole prompt is said again when it changes), 'caption' (about the picture),
 *       'session' (the soft-limit note), 'pause', 'offer' (the quiet line while the panel is closed).
 *       Sentences come after every writeLine of the same step, so a total is never said before its line exists.
 *   { type: 'focus', target }  'prompt' | 'model' | 'guess' | 'removePair' | 'prereq' | 'why' | 'end' | 'resume' | 'entry'
 *   { type: 'record', event }  a row for the in-page teacher view (also kept in the state; never sent or stored).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), require('./pictures.js'), function () { return require('./pictures-config.js'); });
  } else {
    root.StepCheckExplore = factory(root.StepCheck, root.StepCheckPictures, function () { return root.StepCheckPicturesConfig; });
  }
}(typeof self !== 'undefined' ? self : this, function (S, P, getConfig) {
  'use strict';

  var VERSION = 1;
  var COMBINE = { tiles: true, numberLine: true };   // pictures that can put terms together
  var WAY_KEY = { tiles: 'lab-way-tiles', numberLine: 'lab-way-nl', termGroups: 'lab-way-groups', shapes: 'lab-way-shapes' };
  var FAMILIES = ['kinds', 'meaning', 'signs'];
  // written forms StepCheck.rewrite can't change one copy at a time (2x·3, x·x, (2x)², 2²x)
  var ODD_NOTES = ['letter-times-letter', 'number-times-number', 'power-of-product', 'number-power'];
  // phases a quick check may interrupt
  var CAN_INTERRUPT = { start: true, sort: true, predict: true, act: true, why: true };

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
  function find(list, fn) { for (var i = 0; i < (list || []).length; i++) if (fn(list[i], i)) return list[i]; return null; }
  function sum(list) { var s = 0; for (var i = 0; i < list.length; i++) s += list[i]; return s; }
  // the sheet without its trailing empty lines: a written line goes right after the last line with something on it
  function trimmed(lines) {
    var out = (lines || []).map(function (l) { return l == null ? '' : String(l); });
    while (out.length && !out[out.length - 1].trim()) out.pop();
    return out;
  }
  function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
  // a fixed order from a seed (the same problem always shows the choices in the same order)
  function shuffle(list, seed) {
    var x = seed % 2147483647, a = list.slice(), i, j, t;
    if (x <= 0) x += 2147483646;
    for (i = a.length - 1; i > 0; i--) {
      x = x * 16807 % 2147483647;
      j = Math.floor((x - 1) / 2147483646 * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // the explore section of the config file, with overrides merged in at every level
  function fullConfig(over) {
    var base = getConfig() || {};
    return merged(isPlain(base) ? base : {}, isPlain(over) ? over : {});
  }
  function configOf(over) { var c = fullConfig(over).explore; return isPlain(c) ? c : {}; }

  // -------------------------------------------------------------- terms
  function sideOf(T) { return T.sides[0]; }
  function termOf(T, id) { return find(sideOf(T).terms, function (t) { return t.id === id; }); }
  function ofKind(T, like) { return sideOf(T).terms.filter(function (t) { return t.like === like; }); }
  function powerOf(T, like) { var L = find(sideOf(T).likes, function (l) { return l.like === like; }); return L ? L.power : 0; }
  function kindName(power) { return power === 0 ? '1' : power === 1 ? 'x' : 'x2'; }
  function text(t) { return P.termText(t.value, t.variable, t.power, t.written); }
  function numText(n) { return P.numText({ n: n, d: 1 }); }
  function letterOf(T) { return (T && T.variables && T.variables[0]) || 'x'; }
  // the name of a kind's tiles, used inside other sentences: "x tiles", "unit tiles"
  function tileName(power, letter) {
    if (power === 0) return { key: 'lab-tiles-1', params: {} };
    return { key: power === 1 ? 'lab-tiles-x' : 'lab-tiles-x2', params: { letter: letter } };
  }
  // one term's tiles in words, the same words as the tiles picture: "3 x tiles."
  function tileWords(t) {
    var n = Math.abs(t.value.n);
    return { key: 'pic-tiles-' + kindName(t.power) + (t.value.n < 0 ? '-neg' : '') + (n === 1 ? '-1' : '-n'), params: { n: n, letter: t.variable } };
  }
  // exact counts of one kind: positive and negative tiles, the total, the sizes added, how many terms
  function countOf(T, like) {
    var out = { pos: 0, neg: 0, total: 0, sizes: 0, n: 0, ones: true };
    ofKind(T, like).forEach(function (t) {
      var v = t.value.n;
      out.n++;
      out.total += v;
      out.sizes += Math.abs(v);
      if (v > 0) out.pos += v; else out.neg -= v;
      if (Math.abs(v) !== 1) out.ones = false;
    });
    return out;
  }
  function pairsLeft(T, like) { var c = countOf(T, like); return Math.min(c.pos, c.neg); }
  // the kinds with 2 or more terms, in first-appearance order: what is left to put together
  function toCombine(T, min) {
    return sideOf(T).likes.filter(function (L) { return L.termIds.length >= (min || 2); }).map(function (L) { return L.like; });
  }
  // numbers written in a line (not the hidden 1 of x or −x): quick-check items avoid them
  function writtenNumbers(T) {
    var out = [];
    sideOf(T).terms.forEach(function (t) {
      if (has(t.notes, 'coefficient-1') || has(t.notes, 'coefficient-minus-1')) return;
      var n = Math.abs(t.value.n);
      if (!has(out, n)) out.push(n);
    });
    return out;
  }

  // -------------------------------------------------------------- eligibility
  function no(reason, extra) { var r = { ok: false, start: null, reason: reason }; if (extra) r.at = extra; return r; }
  // the line itself: one letter, whole numbers, powers up to maxPower, no parentheses, enough terms, a kind to
  // put together, and a picture that can do it
  function usable(T, cfg, over) {
    var E = cfg.eligible || {}, i, t;
    if (!T || !T.ok) return no('unreadable');
    if (T.kind !== 'expr') return no('not-an-expression');
    var sd = sideOf(T);
    if (E.parentheses === false && sd.groups.length) return no('parentheses');
    if (T.variables.length > 1) return no('letters');
    if (!T.variables.length) return no('no-letter');
    var n = sd.terms.length;
    if ((E.minTerms != null && n < E.minTerms) || (E.maxTerms != null && n > E.maxTerms)) return no('term-count');
    for (i = 0; i < n; i++) {
      t = sd.terms[i];
      if (E.wholeNumbers !== false && (t.value.d !== 1 || t.written !== 'integer')) return no('not-whole');
      if (E.maxPower != null && t.power > E.maxPower) return no('power');
      if (t.value.n === 0) return no('zero-term');
      for (var k = 0; k < ODD_NOTES.length; k++) if (has(t.notes, ODD_NOTES[k])) return no('written-form');
    }
    var kinds = toCombine(T, E.minLikeTerms || 2);
    if (!kinds.length) return no('nothing-to-combine');
    var tilesOk = P.tiles(T, { config: over || undefined }).ok;
    for (i = 0; i < kinds.length; i++) {
      if (!tilesOk && !P.numberLine(T, { like: kinds[i], hideEnd: true, config: over || undefined }).ok) return no('no-picture');
    }
    return { ok: true, kinds: kinds };
  }
  function eligible(problem, lines, checkResult, opts) {
    var over = opts && isPlain(opts.config) ? opts.config : null, cfg = configOf(over);
    var raw = typeof problem === 'string' ? problem : (problem && (problem.raw || problem.text)) || '';
    var A = S.analyzeProblem(raw);
    if (!A.ok) return no('problem');
    if (A.kind !== 'expr' || A.verb !== 'simplify') return no('not-simplify');
    var chk = checkResult && checkResult.ok && checkResult.problem && checkResult.problem.raw === A.raw ? checkResult : S.check(raw, lines || []);
    if (!chk.ok) return no('problem');
    if (chk.state === 'wrong' || chk.state === 'unreadable') {
      return no('needs-look', { line: (chk.firstWrong >= 0 ? chk.firstWrong : chk.firstUnreadable) + 1 });
    }
    if (chk.state === 'complete') return no('finished');
    var idx = chk.lastOkIndex, T, txt;
    if (idx >= 0) { T = S.terms(chk.lines[idx]); txt = chk.lines[idx].raw; } else { T = S.terms(A.body); txt = A.body; }
    var u = usable(T, cfg, over);
    if (!u.ok) return u;
    return { ok: true, start: { index: idx, text: txt, T: T }, reason: null, kinds: u.kinds };
  }

  // -------------------------------------------------------------- rules: pictures, guesses, quick checks, why
  // The first rule for event `on` whose model can be drawn (canDraw(model) or canDraw[model] !== false), else that
  // rule's fallback; null when no rule fits.
  function chooseModel(on, canDraw, cfg) {
    cfg = cfg || configOf();
    var ok = typeof canDraw === 'function' ? canDraw : function (m) { return !canDraw || canDraw[m] !== false; };
    var rules = isArray(cfg.choose) ? cfg.choose : [];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (!r || r.on !== on) continue;
      if (r.model && ok(r.model)) return r.model;
      if (r.fallback && ok(r.fallback)) return r.fallback;
    }
    return null;
  }

  // What a guess shows, from the exact counts of terms(). guess: { count, sign: 1 | -1 | 0 (None left) | null (not
  // asked: the kind's own sign) } or { value } (the number line). cls, the first that fits: right, sign (the right
  // number with the other sign), added (the sizes added, no zero pairs), terms (counted the terms, not the tiles),
  // mixed (counted another kind too, other names it: its total or its tiles added in), other.
  function classifyGuess(T, like, guess) {
    if (!guess || !T || !T.ok) return null;
    var c = countOf(T, like), g;
    if (typeof guess.value === 'number') g = guess.value;
    else {
      var sign = guess.sign;
      if (sign == null) sign = c.total < 0 ? -1 : 1;
      g = sign === 0 ? 0 : sign * Math.abs(guess.count);
    }
    g = g || 0;
    var count = Math.abs(g), out = { cls: 'other', g: g, total: c.total, other: null };
    if (g === c.total) { out.cls = 'right'; return out; }
    if (count === Math.abs(c.total) && c.total !== 0) { out.cls = 'sign'; return out; }
    if (count === c.sizes && c.sizes !== Math.abs(c.total)) { out.cls = 'added'; return out; }
    if (count === c.n && !c.ones) { out.cls = 'terms'; return out; }
    // letter kinds first (x with x²), then numbers
    var others = sideOf(T).likes.filter(function (L) { return L.like !== like; });
    others.sort(function (a, b) { return (b.power > 0 ? 1 : 0) - (a.power > 0 ? 1 : 0); });
    for (var i = 0; i < others.length; i++) {
      var o = countOf(T, others[i].like);
      if (g === c.total + o.total || count === Math.abs(c.total + o.total) || count === c.sizes + o.sizes) {
        out.cls = 'mixed'; out.other = others[i].like; out.otherPower = others[i].power; return out;
      }
    }
    return out;
  }

  // A quick check for a kind of trouble, or null: limits, checks already passed, x² only when the problem has x².
  // ctx: { hasX2, numbers (written in the problem), passed: { id: true }, problemCount, visitCount, seed }
  function pickPrereq(cfg, family, ctx) {
    var PR = cfg && cfg.prereq;
    ctx = ctx || {};
    if (!PR || !PR.checks) return null;
    if ((ctx.problemCount || 0) >= PR.maxPerProblem || (ctx.visitCount || 0) >= PR.maxPerVisit) return null;
    var list = PR.checks[family] || [];
    for (var i = 0; i < list.length; i++) {
      var id = list[i];
      if (ctx.passed && ctx.passed[id]) continue;
      if (id === 'meaning-x2' && !ctx.hasX2) continue;
      var item = prereqItem(PR, id, ctx);
      if (item) return item;
    }
    return null;
  }
  function prereqItem(PR, id, ctx) {
    var skill = (PR.skills || {})[id] || null, seed = ctx.seed || 1;
    if (id === 'meaning-3x') {
      return { id: id, skill: skill, key: 'lab-pre-3x', params: {}, label: 'What does 3x mean?', choices: shuffle([
        { id: 'copies', text: 'x + x + x', right: true, fb: 'lab-pre-3x-yes' },
        { id: 'plus', text: '3 + x', fb: 'lab-pre-3x-plus' },
        { id: 'power', text: 'x · x · x', fb: 'lab-pre-3x-power' }], seed) };
    }
    if (id === 'meaning-x2') {
      return { id: id, skill: skill, key: 'lab-pre-x2', params: {}, label: 'What does x² mean?', choices: shuffle([
        { id: 'times', text: 'x · x', right: true, fb: 'lab-pre-x2-yes' },
        { id: 'double', text: '2x', fb: 'lab-pre-x2-2x' },
        { id: 'plus', text: 'x + 2', fb: 'lab-pre-x2-plus' }], seed) };
    }
    if (id === 'integer-subtraction') {
      var pairs = isArray(PR.subtraction) && PR.subtraction.length ? PR.subtraction : [[5, 8]], nums = ctx.numbers || [];
      var pick = find(pairs, function (p) { return !has(nums, p[0]) && !has(nums, p[1]); }) || pairs[0];
      var a = pick[0], b = pick[1];
      return { id: id, skill: skill, key: 'lab-pre-sub', params: { a: a, b: b }, label: 'What is ' + a + ' − ' + b + '?', input: true, a: a, b: b, answer: a - b };
    }
    return null;
  }

  // The last question. A student who mixed up x and x² gets "why don't 4x and x² go together?"; everyone else
  // "why do 3x and −x go together?" about a like pair (letter terms first, with different signs when there is one).
  // opts: { mixedX2, seed }. Choices in a fixed order from the seed; exactly one is right.
  function whyQuestion(T, opts) {
    opts = opts || {};
    var terms = sideOf(T).terms, letter = letterOf(T), seed = opts.seed || 1;
    var x = find(terms, function (t) { return t.power === 1; }), x2 = find(terms, function (t) { return t.power === 2; });
    if (opts.mixedX2 && x && x2) {
      var a1 = text(x), b1 = text(x2);
      return { kind: 'why-not', key: 'lab-why-not', params: { a: a1, b: b1 }, ids: [x.id, x2.id], choices: shuffle([
        { id: 'kind', key: 'lab-whynot-kind', params: { b: b1, letter: letter }, right: true },
        { id: 'big', key: 'lab-whynot-big', params: {}, fb: 'lab-whynot-big-fb', fbParams: {} },
        { id: 'sign', key: 'lab-whynot-sign', params: {}, fb: 'lab-why-sign-fb', fbParams: {} },
        { id: 'can', key: 'lab-whynot-can', params: {}, fb: 'lab-whynot-can-fb', fbParams: { a: a1, b: b1, letter: letter } }], seed) };
    }
    var likes = sideOf(T).likes.filter(function (L) { return L.termIds.length >= 2; });
    likes.sort(function (p, q) { return ((p.power === 0) - (q.power === 0)) || ((p.power === 2) - (q.power === 2)); });
    var pair = null;
    likes.forEach(function (L) {
      if (pair && pair.mixed) return;
      var ts = L.termIds.map(function (id) { return termOf(T, id); });
      var pos = find(ts, function (t) { return t.value.n > 0; }), neg = find(ts, function (t) { return t.value.n < 0; });
      if (pos && neg) pair = { a: ts[0], b: ts[0] === pos ? neg : pos, mixed: true };
      else if (!pair) pair = { a: ts[0], b: ts[1], mixed: false };
    });
    if (!pair) return null;
    var a = text(pair.a), b = text(pair.b), pw = pair.a.power;
    return { kind: 'why', key: 'lab-why', params: { a: a, b: b }, ids: [pair.a.id, pair.b.id], choices: shuffle([
      { id: 'same', key: 'lab-why-same-' + kindName(pw), params: { letter: letter }, right: true },
      { id: 'next', key: 'lab-why-next', params: {}, fb: 'lab-why-next-fb', fbParams: {} },
      { id: 'sign', key: 'lab-why-sign', params: {}, fb: 'lab-why-sign-fb', fbParams: {} },
      { id: 'any', key: 'lab-why-any', params: {}, fb: 'lab-why-any-fb', fbParams: { letter: letter } }], seed) };
  }

  // -------------------------------------------------------------- the visit and one problem
  function init(opts) {
    opts = opts || {};
    var over = isPlain(opts.config) ? clone(opts.config) : null;
    return {
      v: VERSION, cfg: configOf(over), over: over, open: false, paused: false, hidden: false, p: null, refused: null,
      session: { problems: 0, seconds: 0, prereqs: 0, passed: {}, notedMax: false, notedSoft: false, log: [],
        idle: { key: null, seconds: 0, offered: false, showing: false } }
    };
  }
  function newProblem(st, problem, lines, e) {
    var A = S.analyzeProblem(problem), T = e.start.T, body = S.terms(A.body);
    var x2 = sideOf(T).terms.some(function (t) { return t.power === 2; }) || (body.ok && sideOf(body).terms.some(function (t) { return t.power === 2; }));
    var nums = writtenNumbers(T);
    if (body.ok) writtenNumbers(body).forEach(function (n) { if (!has(nums, n)) nums.push(n); });
    return {
      key: A.raw, problem: problem, letter: letterOf(T), hasX2: x2, numbers: nums, seed: hash(A.raw),
      lines: trimmed(lines), lineIndex: e.start.index, startIndex: e.start.index, T: T, text: T.normalized, T0: T, complete: false,
      phase: 'start', prompt: [], note: [], model: null, modelOpts: null, modelLine: null, focus: 'prompt', blocked: null,
      idle: 0, nudged: 0, numberTaps: 0, helps: 0,
      sorted: [], sortKind: null, sortAnchor: null, sortNext: null, kindsByHand: 0, sortDone: false,
      kind: null, kindT: null, kindMixed: false, guess: null, kindPairs: 0, usedAll: false, liveIndex: null, kindsDone: [], skipped: [], pick: [], restart: false,
      written: [], misses: { kinds: 0, meaning: 0, signs: 0 }, mixedX2: false, signMiss: false,
      prereq: null, prereqCount: 0, resume: null, why: null,
      another: { offered: false, highlighted: false, prefer: null, shown: [] },
      pauses: 0, seconds: 0, finished: false, byPictures: false, records: [], guard: []
    };
  }
  // what the teacher view keeps of a problem once the student moves on
  function archive(st) {
    var p = st.p;
    if (!p) return;
    st.session.log.push({ key: p.key, misses: p.misses, nudge2: p.nudged >= 2, finished: p.finished, byPictures: p.byPictures,
      records: p.records, written: p.written, startIndex: p.startIndex, seconds: p.seconds, pauses: p.pauses });
  }

  // -------------------------------------------------------------- effects
  function note(c, key, params) { c.notes.push({ key: key, params: params || {} }); }
  function extra(c, slot, key, params) { c.extras.push({ type: 'say', key: key, params: params || {}, slot: slot }); }
  function setPrompt(c, list) { c.st.p.prompt = list; c.promptSet = true; }
  function show(c, model, opts, T, aside) {
    var p = c.st.p, line = (T || p.T).normalized, o = opts || {};
    c.eff.push({ type: 'show', model: model, line: model ? line : null, opts: o, aside: !!aside });
    if (aside) return;
    p.model = model; p.modelOpts = o; p.modelLine = model ? line : null;
  }
  function mark(c, ids) { c.eff.push({ type: 'mark', ids: ids.slice() }); }
  function focus(c, target) {
    c.eff.push({ type: 'focus', target: target });
    if (c.st.p && target !== 'resume' && target !== 'entry') c.st.p.focus = target;
  }
  function record(c, ev) {
    var p = c.st.p;
    ev.at = p ? p.seconds : 0;
    if (p) p.records.push(ev);
    c.eff.push({ type: 'record', event: ev });
  }
  function canDraw(st, T, model, like) {
    var o = st.over || undefined;
    if (model === 'tiles') return P.tiles(T, { config: o }).ok;
    if (model === 'numberLine') return !!like && P.numberLine(T, { like: like, hideEnd: true, config: o }).ok;
    if (model === 'termGroups') return P.termGroups(T, { sorted: [], config: o }).ok;
    if (model === 'shapes') return P.shapes(T, { config: o }).ok;
    return false;
  }

  // Write the next line from a StepCheck.rewrite result: check it with StepCheck.check first (the engine decides),
  // write it only when it is ok. opts.replaceIndex: update that line instead (zeroPairs.linePer 'kind-live').
  // Returns { index, replace, check } or { held: true } (lastLine 'student' and it would finish) or null (refused).
  function write(c, r, how, opts) {
    var st = c.st, p = st.p, lines = trimmed(p.lines), idx = lines.length, replace = false;
    if (opts && opts.replaceIndex != null && opts.replaceIndex === lines.length - 1) { idx = opts.replaceIndex; replace = true; }
    var next = lines.slice(0, idx).concat([r.text]);
    var chk = S.check(p.problem, next), ln = chk && chk.ok ? chk.lines[idx] : null;
    if (!ln || ln.status !== 'ok' || (chk.state !== 'incomplete' && chk.state !== 'complete')) {
      p.guard.push({ how: how, text: r.text, state: chk && chk.state });
      record(c, { kind: 'guard', how: how, text: r.text });
      return null;
    }
    if (chk.state === 'complete' && st.cfg.lastLine === 'student') return { held: true, index: idx, check: chk };
    c.eff.push({ type: 'writeLine', text: r.text, index: idx, replace: replace, how: how });
    p.lines = next; p.lineIndex = idx; p.T = S.terms(ln); p.text = ln.normalized; p.complete = chk.state === 'complete';
    p.written.push({ index: idx, text: r.text, how: how, like: p.kind, replace: replace });
    record(c, { kind: 'line', index: idx, how: how, replace: replace });
    return { index: idx, replace: replace, check: chk };
  }
  // lastLine 'student': the pictures stop before the line that finishes, and the student types it
  function holdLast(c) {
    var p = c.st.p;
    p.phase = 'type-last'; p.pick = [];
    setPrompt(c, [{ key: 'lab-type-last' }]);
    record(c, { kind: 'type-last', like: p.kind });
  }

  // -------------------------------------------------------------- misses, help, stopping points
  function miss(c, event, detail) {
    var st = c.st, p = st.p, cfg = st.cfg, fam = (cfg.misses || {})[event] || null, ev = { kind: 'miss', event: event, family: fam };
    Object.keys(detail || {}).forEach(function (k) { ev[k] = detail[k]; });
    record(c, ev);
    if (!fam || !(fam in p.misses)) return;
    p.misses[fam]++;
    var A = cfg.anotherWay || {};
    if (A.highlightAfterMisses != null && sum(FAMILIES.map(function (f) { return p.misses[f]; })) >= A.highlightAfterMisses) p.another.highlighted = true;
    if (cfg.prereq && p.misses[fam] >= cfg.prereq.afterMisses && !c.pendingPrereq) c.pendingPrereq = fam;
  }
  function offer(c, point) {
    var A = c.st.cfg.anotherWay || {};
    if (has(A.offerAt, point)) c.st.p.another.offered = true;
  }
  function sessionNote(c, atEnd) {
    var st = c.st, ss = st.session, L = st.cfg.session || {};
    if (atEnd && !ss.notedMax && L.softProblems != null && ss.problems >= L.softProblems) {
      ss.notedMax = true;
      extra(c, 'session', 'lab-session-max', { k: ss.problems });
      record(c, { kind: 'session-note', problems: ss.problems });
      return;
    }
    if (!ss.notedSoft && L.softMinutes != null && ss.seconds >= L.softMinutes * 60) {
      ss.notedSoft = true;
      extra(c, 'session', 'lab-session-soft', {});
      record(c, { kind: 'session-note', minutes: Math.floor(ss.seconds / 60) });
    }
  }
  function nudge(c, level) {
    var p = c.st.p;
    if (level === 1) note(c, 'lab-nudge-1', { letter: p.letter });
    else {
      var ts = sideOf(p.T).terms, t = find(ts, function (x) { return x.power === 1; }) || find(ts, function (x) { return x.power > 0; });
      if (!t) return;
      note(c, 'lab-nudge-2', { term: text(t) });
      mark(c, [t.id]);
      level = 2;
    }
    p.nudged = Math.max(p.nudged, level);
    record(c, { kind: 'nudge', level: level });
  }
  function startPrompt(p) {
    return [p.letter === 'x' ? { key: 'lab-start', params: {} } : { key: 'lab-start-v', params: { letter: p.letter } }];
  }

  // -------------------------------------------------------------- 1. start: "Tap a term with an x."
  function startPhase(c) {
    var p = c.st.p;
    p.phase = 'start'; p.idle = 0;
    p.sorted = []; p.sortKind = null; p.sortAnchor = null; p.sortNext = null; p.sortDone = false;
    show(c, null);
    setPrompt(c, startPrompt(p));
    focus(c, 'prompt');
  }
  function startTap(c, t) {
    var st = c.st, p = st.p, cfg = st.cfg, first = !p.records.some(function (r) { return r.kind === 'first-tap'; });
    p.idle = 0;
    if (t.power >= 1) {
      var m = chooseModel('start-x', function (x) { return canDraw(st, p.T, x, t.like); }, cfg) || 'termGroups';
      if (first) record(c, { kind: 'first-tap', term: text(t), power: t.power, model: m });
      note(c, 'lab-start-yes', { term: text(t), letter: p.letter });
      p.phase = 'sort';
      mark(c, [t.id]);
      sortStartKind(c, t, m);
      return;
    }
    p.numberTaps++;
    var ms = chooseModel('start-number', function (x) { return canDraw(st, p.T, x, t.like); }, cfg);
    if (first) record(c, { kind: 'first-tap', term: text(t), power: 0, model: ms });
    note(c, 'lab-start-number', { term: text(t), letter: p.letter });
    if (ms) { show(c, ms, {}); extra(c, 'caption', 'lab-shapes', { letter: p.letter }); }
    mark(c, [t.id]);
    miss(c, 'start-number', { term: text(t) });
    var N = cfg.nudge;
    if (p.numberTaps >= 2 && p.nudged < 2 && N && N.secondNamesATerm !== false) nudge(c, 2);
  }

  // -------------------------------------------------------------- 2. sorting into term groups
  function unsorted(p) { return sideOf(p.T).terms.filter(function (t) { return !has(p.sorted, t.id); }); }
  function kindSorted(p, like) { return ofKind(p.T, like).every(function (t) { return has(p.sorted, t.id); }); }
  function showGroups(c, model) {
    var p = c.st.p;
    if (model && model !== 'termGroups') show(c, model, {});
    else show(c, 'termGroups', { sorted: p.sorted.slice() });
  }
  function sortStartKind(c, t, model) {
    var p = c.st.p;
    p.sortKind = t.like; p.sortAnchor = t.id; p.sortNext = null;
    p.sorted.push(t.id);
    showGroups(c, model);
    if (kindSorted(p, t.like)) return sortKindDone(c);
    setPrompt(c, [{ key: 'lab-sort', params: { term: text(t) } }]);
  }
  function sortSlip(c, t, wantPower) {
    var st = c.st, p = st.p, letter = p.letter, key;
    if (t.power === 0) key = 'lab-sort-number';
    else if (t.power === 1) key = wantPower === 2 ? 'lab-sort-not-x2' : 'lab-sort-has-x';
    else key = 'lab-sort-x2';
    note(c, key, { term: text(t), letter: letter });
    var x2 = t.power === 2 || wantPower === 2;
    if (x2 && (t.power === 1 || wantPower === 1)) p.mixedX2 = true;
    var m = chooseModel('sort-other-kind', function (x) { return canDraw(st, p.T, x, t.like); }, st.cfg);
    if (m) { show(c, m, {}); extra(c, 'caption', x2 ? 'lab-shapes-x2' : 'lab-shapes', { letter: letter }); }
    mark(c, [t.id]);
    miss(c, 'sort-other-kind', { term: text(t), into: wantPower });
  }
  function sortTap(c, t) {
    var p = c.st.p;
    if (has(p.sorted, t.id)) { mark(c, [t.id]); return; }
    if (p.sortKind) {
      if (t.like !== p.sortKind) return sortSlip(c, t, powerOf(p.T, p.sortKind));
      p.sorted.push(t.id);
      note(c, 'lab-sort-yes', { term: text(t) });
      mark(c, [t.id]);
      showGroups(c);
      if (kindSorted(p, t.like)) sortKindDone(c);
      return;
    }
    if (p.sortNext && t.like !== p.sortNext) return sortSlip(c, t, powerOf(p.T, p.sortNext));
    mark(c, [t.id]);
    sortStartKind(c, t);
  }
  function sortKindDone(c) {
    var p = c.st.p, anchor = termOf(p.T, p.sortAnchor);
    p.kindsByHand++;
    note(c, 'lab-sort-done', { term: text(anchor) });
    p.sortKind = null;
    var rest = unsorted(p);
    if (!rest.length) return sortFinished(c, false);
    var next = rest[0];
    p.sortNext = next.like;
    setPrompt(c, [{ key: next.power === 0 ? 'lab-sort-next-1' : next.power === 1 ? 'lab-sort-next-x' : 'lab-sort-next-x2', params: { letter: p.letter } }]);
  }
  function sortRestReady(st, p) {
    var n = (st.cfg.sort || {}).byHandBeforeSortRest;
    return p.phase === 'sort' && !p.sortDone && n != null && p.kindsByHand >= n;
  }
  function onSortRest(c) {
    var st = c.st, p = st.p;
    if (!sortRestReady(st, p)) return;
    // the kind being sorted first, then the other kinds in first-appearance order
    var order = [];
    if (p.sortKind) ofKind(p.T, p.sortKind).forEach(function (t) { order.push(t.id); });
    sideOf(p.T).likes.forEach(function (L) { L.termIds.forEach(function (id) { if (!has(order, id)) order.push(id); }); });
    p.sorted = p.sorted.concat(order.filter(function (id) { return !has(p.sorted, id); }));
    sortFinished(c, true);
  }
  function sortFinished(c, rest) {
    var st = c.st, p = st.p, S2 = st.cfg.sort || {};
    p.sortDone = true; p.sortKind = null; p.sortNext = null;
    record(c, { kind: 'sorted', byHand: p.kindsByHand, rest: !!rest });
    if (S2.writesLine === 'when-order-changes') {
      var r = S.rewrite(p.T, { type: 'group', order: S2.order || 'written' });
      if (r.ok) {
        var w = write(c, r, 'sort');
        if (w && !w.held) note(c, 'lab-sort-line', { n: w.index + 1 });
      } else if (r.reason === 'already') note(c, 'lab-sort-already');
    }
    p.sorted = sideOf(p.T).terms.map(function (t) { return t.id; });
    show(c, 'termGroups', { sorted: p.sorted.slice() });
    offer(c, 'sorted');
    sessionNote(c, false);
    if (p.complete) return finish(c);
    nextKind(c);
  }

  // -------------------------------------------------------------- 3. one kind at a time: guess, then act
  function nextKind(c) {
    var p = c.st.p;
    var K = find(toCombine(p.T), function (k) { return !has(p.skipped, k); });
    if (!K) {
      p.phase = 'type'; p.kind = null;
      setPrompt(c, [{ key: 'incomplete-default' }]);
      return;
    }
    startKind(c, K);
  }
  function signAsked(cfg, mixed) {
    var s = (cfg.predict || {}).signChoice;
    return s === 'always' || (s !== 'never' && mixed);
  }
  // the picture for putting a kind together: the one a missed guess asked for (when it can put terms together),
  // else the rules (combine-after-sign after a sign miss in this problem, then combine)
  function kindModel(c, K) {
    var st = c.st, p = st.p, can = function (m) { return canDraw(st, p.T, m, K); }, prefer = p.another.prefer;
    if (prefer && COMBINE[prefer] && can(prefer)) return { model: prefer, prefer: true };
    var m = p.signMiss ? chooseModel('combine-after-sign', can, st.cfg) : null;
    return { model: m && COMBINE[m] ? m : chooseModel('combine', can, st.cfg), prefer: false };
  }
  function startKind(c, K) {
    var st = c.st, p = st.p, cfg = st.cfg, pw = powerOf(p.T, K), cnt = countOf(p.T, K), mixed = cnt.pos > 0 && cnt.neg > 0;
    var km = kindModel(c, K), m = km.model;
    if (!m || !COMBINE[m]) {
      p.skipped.push(K);
      record(c, { kind: 'no-picture', like: K });
      return nextKind(c);
    }
    var tiles = tileName(pw, p.letter), ask = (cfg.predict || {}).ask !== false;
    p.kind = K; p.kindT = p.T; p.kindMixed = mixed; p.guess = null; p.kindPairs = 0; p.liveIndex = null; p.pick = []; p.usedAll = false;
    if (km.prefer) p.another.prefer = null;   // used; a picture that can't put terms together stays first for "Show another way"
    p.phase = ask ? 'predict' : 'act';
    var prompt = [];
    if (p.kindsDone.length) prompt.push({ key: 'lab-next-kind', params: { tiles: tiles } });
    if (ask) {
      if (m === 'numberLine') prompt.push({ key: 'pic-nl-ask', params: {} });
      else if (mixed) {
        prompt.push({ key: 'lab-predict-left', params: { tiles: tiles } });
        if (signAsked(cfg, mixed)) prompt.push({ key: 'lab-predict-sign', params: {} });
      } else {
        prompt.push({ key: 'lab-predict-all', params: { tiles: tiles } });
        if (signAsked(cfg, mixed)) prompt.push({ key: 'lab-predict-sign', params: {} });
      }
    } else prompt = prompt.concat(actPrompt(p, m));
    show(c, m, m === 'numberLine' ? { like: K, hideEnd: true } : { pair: null });
    setPrompt(c, prompt);
    focus(c, ask ? 'guess' : 'model');
    record(c, { kind: 'combine', like: K, model: m });
  }
  function actPrompt(p, model) {
    if (model === 'tiles' && pairsLeft(p.T, p.kind) > 0) return [{ key: 'lab-zp-how', params: {} }];
    return [];
  }
  function onGuess(c, ev) {
    var st = c.st, p = st.p, cfg = st.cfg;
    if (p.phase !== 'predict') return;
    var guess, max = (cfg.predict || {}).maxCount;
    if (p.model === 'numberLine') {
      // any whole number: the number line's own range is the page's slider (maxCount is a number of tiles)
      if (typeof ev.value !== 'number' || ev.value !== Math.floor(ev.value) || Math.abs(ev.value) > 1000) { note(c, 'lab-guess-empty'); return; }
      guess = { value: ev.value };
    } else {
      var n = ev.count;
      if (typeof n !== 'number' || n !== Math.floor(n) || n < 0 || (max != null && n > max)) { note(c, 'lab-guess-empty'); return; }
      var sign = null;
      if (signAsked(cfg, p.kindMixed)) {
        sign = ev.sign === 1 || ev.sign === -1 || ev.sign === 0 ? ev.sign : (n === 0 ? 0 : null);
        if (sign === null) { note(c, 'lab-predict-sign'); return; }
      }
      guess = { count: n, sign: sign };
    }
    var g = classifyGuess(p.T, p.kind, guess);
    p.guess = { count: guess.count, sign: guess.sign, value: g.g, cls: g.cls, other: g.other, otherPower: g.otherPower, model: p.model };
    // kept for the explanation and the teacher view; nothing about it is said until the result is on the sheet
    record(c, { kind: 'guess', like: p.kind, g: g.g, cls: g.cls, model: p.model });
    p.phase = 'act';
    note(c, p.model === 'numberLine' ? 'lab-guess-then-nl' : p.kindMixed ? 'lab-guess-then' : 'lab-guess-then-join');
    setPrompt(c, actPrompt(p, p.model));
    focus(c, 'model');
  }
  function pairWhy(a, b) {
    if (a.id === b.id) return 'same-term';
    if (a.group || b.group) return 'in-group';
    if (a.like !== b.like) return 'not-like';
    if (!a.value.n || !b.value.n) return 'zero-term';
    if ((a.value.n < 0) === (b.value.n < 0)) return 'same-sign';
    return null;
  }
  function actPick(c, t) {
    var p = c.st.p;
    if (p.model !== 'tiles') { mark(c, [t.id]); return; }   // the other pictures only highlight
    var sel = p.pick.slice(), at = sel.indexOf(t.id);
    if (at >= 0) {
      sel.splice(at, 1); p.pick = sel;
      mark(c, sel);
      show(c, 'tiles', { pair: null });
      return;
    }
    if (!sel.length || sel.length >= 2) {
      p.pick = [t.id];
      mark(c, p.pick);
      if (sel.length >= 2) show(c, 'tiles', { pair: null });
      note(c, 'lab-picked', { term: text(t), tiles: tileWords(t) });
      if (pairsLeft(p.T, t.like) > 0) note(c, 'lab-zp-other');
      return;
    }
    var a = termOf(p.T, sel[0]), why = a ? pairWhy(a, t) : 'no-such-term';
    if (why === 'not-like') {
      note(c, 'lab-zp-kinds');
      if ((a.power === 2 && t.power === 1) || (a.power === 1 && t.power === 2)) p.mixedX2 = true;
      p.pick = [t.id]; mark(c, p.pick);
      miss(c, 'pair-kinds', { a: text(a), b: text(t) });
      return;
    }
    if (why === 'same-sign') {
      note(c, a.value.n > 0 ? 'lab-zp-same-neg' : 'lab-zp-same-pos');
      p.pick = [t.id]; mark(c, p.pick);
      miss(c, 'pair-same-sign', { a: text(a), b: text(t) });
      return;
    }
    if (why) { p.pick = [t.id]; mark(c, p.pick); return; }
    p.pick = [a.id, t.id];
    mark(c, p.pick);
    show(c, 'tiles', { pair: { a: a.id, b: t.id } });
    note(c, 'lab-picked', { term: text(t), tiles: tileWords(t) });
    focus(c, 'removePair');
  }
  function liveOpts(p, like) {
    return p.liveIndex != null && like === p.kind ? { replaceIndex: p.liveIndex } : null;
  }
  function afterLine(c, w, how) {
    var st = c.st, p = st.p;
    if (st.cfg.zeroPairs && st.cfg.zeroPairs.linePer === 'kind-live' && how !== 'sort') p.liveIndex = w.index;
  }
  function lineNote(c, w, key) {
    var p = c.st.p;
    if (w.replace || key === 'lab-line-now') note(c, 'lab-line-now', { n: w.index + 1, line: p.lines[w.index] });
    else note(c, key, { n: w.index + 1 });
  }
  function onRemovePair(c) {
    var st = c.st, p = st.p, Z = st.cfg.zeroPairs || {};
    if (p.phase !== 'act' || p.model !== 'tiles') return;
    if (p.pick.length < 2) { note(c, p.pick.length ? 'lab-zp-other' : 'lab-zp-how'); return; }
    var n = Z.pairsPerPress || 1, r = S.rewrite(p.T, { type: 'zero-pair', a: p.pick[0], b: p.pick[1], count: n });
    if (!r.ok && r.reason === 'count') r = S.rewrite(p.T, { type: 'zero-pair', a: p.pick[0], b: p.pick[1], count: 'all' });
    if (!r.ok) {
      p.guard.push({ how: 'pair', reason: r.reason });
      record(c, { kind: 'guard', how: 'pair', reason: r.reason });
      p.pick = []; mark(c, []);
      note(c, 'lab-zp-how');
      return;
    }
    var like = r.like, w = write(c, r, 'pair', Z.linePer === 'kind-live' ? liveOpts(p, like) : null);
    if (!w) return;
    if (w.held) return holdLast(c);
    p.pick = []; mark(c, []);
    if (like === p.kind) p.kindPairs += r.pairs;
    afterLine(c, w, 'pair');
    lineNote(c, w, 'lab-zp-line');
    afterKindChange(c);
  }
  function removeAllReady(st, p) {
    var Z = st.cfg.zeroPairs || {};
    return p.phase === 'act' && p.model === 'tiles' && Z.removeAllAfter != null && p.kindPairs >= Z.removeAllAfter &&
      (!!p.guess || Z.removeAllNeedsGuess === false) && pairsLeft(p.T, p.kind) > 0;
  }
  function onRemoveAll(c) {
    var st = c.st, p = st.p, K = p.kind;
    if (!removeAllReady(st, p)) return;   // the button isn't there yet
    var T = p.T, r = null, n = 0;
    while (pairsLeft(T, K) > 0 && n++ < 60) {
      var pos = find(ofKind(T, K), function (t) { return t.value.n > 0; }), neg = find(ofKind(T, K), function (t) { return t.value.n < 0; });
      var rr = S.rewrite(T, { type: 'zero-pair', a: pos.id, b: neg.id, count: 'all' });
      if (!rr.ok) { r = null; break; }
      r = rr; T = S.terms(rr.normalized);
    }
    if (!r || pairsLeft(T, K) > 0) { record(c, { kind: 'guard', how: 'all' }); return; }
    var w = write(c, r, 'all', (st.cfg.zeroPairs || {}).linePer === 'kind-live' ? liveOpts(p, K) : null);
    if (!w) return;
    if (w.held) return holdLast(c);
    p.pick = []; mark(c, []);
    p.usedAll = true;
    record(c, { kind: 'remove-all', like: K });
    afterLine(c, w, 'all');
    lineNote(c, w, 'lab-line-now');
    afterKindChange(c);
  }
  // after a zero pair: the kind is done (one term or none left), or only one sign is left ("Put them together"),
  // or there are more pairs to take
  function afterKindChange(c) {
    var p = c.st.p, K = p.kind, cnt = countOf(p.T, K);
    if (p.complete || cnt.n <= 1) return kindDone(c);
    show(c, 'tiles', { pair: null });
    if (Math.min(cnt.pos, cnt.neg) === 0) setPrompt(c, [{ key: 'lab-zp-none', params: {} }]);
  }
  function onJoin(c) {
    var st = c.st, p = st.p, K = p.kind, Z = st.cfg.zeroPairs || {};
    if (p.phase !== 'act' || !K) return;
    var ids = ofKind(p.T, K).map(function (t) { return t.id; });
    if (ids.length < 2) return;
    if (p.model === 'tiles' && pairsLeft(p.T, K) > 0) { note(c, 'lab-zp-how'); return; }
    if (p.model !== 'tiles' && p.model !== 'numberLine') return;
    var kT = p.T, nl = p.model === 'numberLine', r = S.rewrite(p.T, { type: 'combine', ids: ids });
    if (!r.ok) { record(c, { kind: 'guard', how: 'join', reason: r.reason }); return; }
    var w = write(c, r, 'join', Z.linePer === 'kind-live' ? liveOpts(p, K) : null);
    if (!w) return;
    if (w.held) return holdLast(c);
    p.pick = []; mark(c, []);
    afterLine(c, w, 'join');
    lineNote(c, w, 'lab-join-line');
    // the number line now shows where the jumps end: the line with that total is on the sheet
    if (nl) show(c, 'numberLine', { like: K, hideEnd: false }, kT);
    else if (canDraw(st, p.T, 'tiles', K)) show(c, 'tiles', { pair: null });
    else show(c, 'numberLine', { like: K, hideEnd: false });   // 7x + 8x made 15x: too many tiles now
    kindDone(c);
  }
  // the kind's result is on the sheet: now the explanation tied to the guess, then the next kind
  function kindDone(c) {
    var st = c.st, p = st.p, cfg = st.cfg, K = p.kind, total = countOf(p.T, K).total, g = p.guess, k = numText(total);
    if (g) {
      var gt = numText(g.value), fbKey, fbParams = { g: gt, k: k };
      if (g.model === 'numberLine') fbKey = g.cls === 'right' ? 'lab-fb-nl-right' : 'lab-fb-nl-off';
      else if (g.cls === 'right') fbKey = total === 0 ? 'lab-fb-zero' : (p.kindMixed ? 'lab-fb-right-left' : 'lab-fb-right-all');
      else if (g.cls === 'added') fbKey = 'lab-fb-added';
      else if (g.cls === 'sign') { fbKey = total < 0 ? 'lab-fb-sign-neg' : 'lab-fb-sign-pos'; fbParams = {}; }
      else if (g.cls === 'mixed') { fbKey = 'lab-fb-mixed'; fbParams = { g: gt, other: tileName(g.otherPower || 0, p.letter) }; }
      else if (g.cls === 'terms') {
        var big = find(ofKind(p.kindT, K), function (t) { return Math.abs(t.value.n) !== 1; });
        if (big) { fbKey = 'lab-fb-terms'; fbParams = { g: gt, term: text(big), k: Math.abs(big.value.n) }; } else fbKey = 'lab-fb-other';
      } else fbKey = 'lab-fb-other';
      if (fbKey === 'lab-fb-zero') fbParams = {};
      note(c, fbKey, fbParams);
    }
    var next = g && g.cls !== 'right' ? chooseModel('guess-' + g.cls, null, cfg) : null;
    record(c, { kind: 'kind-done', like: K, total: total, cls: g ? g.cls : null, model: p.model, pairs: p.kindPairs, all: !!p.usedAll, next: next });
    p.kindsDone.push(K); p.usedAll = false;
    if (g && g.cls !== 'right') {
      var pk = powerOf(p.kindT, K);
      if (g.cls === 'mixed' && ((pk === 1 && g.otherPower === 2) || (pk === 2 && g.otherPower === 1))) p.mixedX2 = true;
      if (g.cls === 'sign' || g.cls === 'other') p.signMiss = true;
      miss(c, 'guess-' + g.cls, { like: K });
      p.another.prefer = next;   // the next kind uses it when it can put terms together; else "Show another way" starts there
    }
    offer(c, 'kind-done');
    p.kind = null; p.pick = []; p.liveIndex = null;
    if (p.complete) return finish(c);
    sessionNote(c, false);
    nextKind(c);
  }

  // -------------------------------------------------------------- 4. finished: the why question, then the end
  function finish(c) {
    var st = c.st, p = st.p, cfg = st.cfg, last = p.lines.length - 1;
    if (p.finished) return;
    p.finished = true; p.phase = 'end'; p.kind = null; p.pick = [];
    p.byPictures = p.written.some(function (w) { return w.index === last; });
    st.session.problems++;
    record(c, { kind: 'finished', byPictures: p.byPictures });
    note(c, 'done-simplify');
    var W = cfg.why || {}, q = W.format === 'choice' ? whyQuestion(p.T0, { mixedX2: p.mixedX2, seed: p.seed }) : null;
    if (q) {
      p.why = { q: q, tries: 0, done: false, right: null, shown: false };
      p.phase = 'why';
      setPrompt(c, [{ key: q.key, params: q.params }]);
      focus(c, 'why');
    } else {
      setPrompt(c, []);
      focus(c, 'end');
    }
    sessionNote(c, true);
  }
  function onWhyChoice(c, ev) {
    var st = c.st, p = st.p, W = st.cfg.why || {};
    if (p.phase !== 'why' || !p.why) return;
    var q = p.why.q, ch = find(q.choices, function (x) { return x.id === ev.choice; });
    if (!ch) return;
    p.why.tries++;
    record(c, { kind: 'why-try', choice: ch.id, right: !!ch.right, n: p.why.tries });
    if (ch.right) {
      note(c, 'lab-why-yes');
      p.why.right = true;
      return whyEnd(c);
    }
    note(c, ch.fb, ch.fbParams);
    if (p.why.tries >= (W.tries || 2)) {
      var rc = find(q.choices, function (x) { return x.right; });
      note(c, 'lab-why-reason', { reason: { key: rc.key, params: rc.params } });
      p.why.right = false; p.why.shown = true;
      return whyEnd(c);
    }
    setPrompt(c, [{ key: 'lab-why-try', params: {} }]);
  }
  function whyEnd(c) {
    var p = c.st.p;
    p.why.done = true;
    p.phase = 'end';
    record(c, { kind: 'why', right: p.why.right, tries: p.why.tries, shown: p.why.shown });
    setPrompt(c, []);
    focus(c, 'end');
  }

  // -------------------------------------------------------------- quick checks
  function flushPrereq(c) {
    var st = c.st, p = st.p, fam = c.pendingPrereq;
    if (!fam || !p || st.paused || p.blocked || !CAN_INTERRUPT[p.phase]) return;
    var item = pickPrereq(st.cfg, fam, { hasX2: p.hasX2, numbers: p.numbers, passed: st.session.passed,
      problemCount: p.prereqCount, visitCount: st.session.prereqs, seed: p.seed + p.prereqCount });
    if (!item) return;
    p.resume = { phase: p.phase, prompt: p.prompt, model: p.model, modelOpts: p.modelOpts, line: p.modelLine, focus: p.focus };
    p.prereq = item; p.phase = 'prereq'; p.prereqCount++; st.session.prereqs++;
    setPrompt(c, [{ key: 'lab-pre-intro', params: {} }, { key: item.key, params: item.params }]);
    focus(c, 'prereq');
    record(c, { kind: 'prereq-start', item: item.id, family: fam, skill: item.skill, label: item.label });
  }
  function onPrereqAnswer(c, ev) {
    var st = c.st, p = st.p, it = p.prereq, right, answer;
    if (p.phase !== 'prereq' || !it) return;
    if (it.input) {
      var v = typeof ev.value === 'number' ? ev.value : (ev.answer != null && String(ev.answer).trim() !== '' ? Number(String(ev.answer).replace('−', '-')) : NaN);
      if (typeof v !== 'number' || !isFinite(v)) { note(c, 'lab-guess-empty'); return; }
      right = v === it.answer; answer = numText(v);
      if (right) note(c, 'lab-pre-sub-yes', { a: it.a, b: it.b, c: numText(it.answer) });
      else {
        note(c, 'lab-pre-sub-not', { a: it.a, b: it.b });
        // the number line for a − b, next to the picture, with where it ends
        var T = S.terms(it.a + ' - ' + it.b);
        if (T.ok) show(c, 'numberLine', { like: '1', hideEnd: false }, T, true);
      }
    } else {
      var ch = find(it.choices, function (x) { return x.id === ev.choice; });
      if (!ch) return;
      right = !!ch.right; answer = ch.text;
      note(c, ch.fb);
    }
    if (right) st.session.passed[it.id] = true;
    record(c, { kind: 'prereq', item: it.id, label: it.label, skill: it.skill, answer: answer, right: right });
    note(c, right ? 'lab-pre-back' : 'lab-pre-back-help');
    var R = p.resume;
    p.prereq = null; p.resume = null;
    offer(c, 'prereq-done');
    if (!R || R.stale) { p.phase = 'type'; return restartFromLine(c); }
    p.phase = R.phase;
    if (R.model) show(c, R.model, R.modelOpts, { normalized: R.line });
    setPrompt(c, R.prompt);
    focus(c, R.focus || 'prompt');
  }

  // -------------------------------------------------------------- show another way
  function anotherOpts(p, model, K) {
    if (model === 'tiles') return { pair: null };
    if (model === 'numberLine') return { like: K, hideEnd: ofKind(p.T, K).length > 1 };
    if (model === 'termGroups') return { sorted: p.sortDone ? sideOf(p.T).terms.map(function (t) { return t.id; }) : p.sorted.slice() };
    return {};
  }
  function onAnother(c) {
    var st = c.st, p = st.p, A = st.cfg.anotherWay || {};
    if (!p.another.offered || p.phase === 'prereq') return;
    var order = isArray(A.order) ? A.order : [], cur = p.model, cands = [], i;
    var K = p.kind || toCombine(p.T)[0] || (sideOf(p.T).likes[0] || {}).like;
    if (p.another.prefer && p.another.prefer !== cur) cands.push(p.another.prefer);
    var at = order.indexOf(cur);
    for (i = 1; i <= order.length; i++) cands.push(order[(at + i + order.length) % order.length]);
    var chosen = find(cands, function (m) { return m !== cur && !!WAY_KEY[m] && canDraw(st, p.T, m, K); });
    if (!chosen) return;
    p.another.prefer = null;
    p.another.shown.push(chosen);
    p.pick = []; mark(c, []);
    show(c, chosen, anotherOpts(p, chosen, K));
    note(c, WAY_KEY[chosen]);
    focus(c, 'model');
    record(c, { kind: 'another', model: chosen });
  }

  // -------------------------------------------------------------- the sheet changed
  function restartFromLine(c) {
    var p = c.st.p;
    p.kind = null; p.pick = []; p.liveIndex = null; p.guess = null;
    if (p.complete) return finish(c);
    if (!p.sortDone) return startPhase(c);
    nextKind(c);
  }
  // after each check of the sheet: blocked by a line that needs another look, finished, the same line, or new work
  function resync(c, lines, chk) {
    var st = c.st, p = st.p;
    if (!chk || !chk.ok || !chk.problem || chk.problem.raw !== p.key) return 'other';
    var tl = trimmed(lines);
    if (chk.state === 'wrong' || chk.state === 'unreadable') {
      p.lines = tl;
      p.blocked = (chk.firstWrong >= 0 ? chk.firstWrong : chk.firstUnreadable) + 1;
      p.pick = [];
      if (st.open) extra(c, 'prompt', 'lab-fix-first', { n: p.blocked });
      record(c, { kind: 'blocked', line: p.blocked });
      return 'blocked';
    }
    var was = p.blocked;
    p.blocked = null;
    var idx = chk.lastOkIndex, T2 = idx >= 0 ? S.terms(chk.lines[idx]) : S.terms(chk.problem.body);
    var text2 = T2.ok ? T2.normalized : null;
    p.lines = tl;
    if (text2 === p.text) {
      p.lineIndex = idx;
      if (chk.state === 'complete' && !p.finished) { p.complete = true; finish(c); return 'finished'; }
      if (was && st.open) c.promptSet = true;   // say the prompt again
      return 'same';
    }
    record(c, { kind: 'resync', line: idx + 1 });
    // the picture was drawn from other work (maybe with a number line's end shown): it goes until a new one is drawn
    var was2 = p.model;
    p.model = null; p.modelOpts = null; p.modelLine = null;
    p.T = T2.ok ? T2 : p.T; p.text = text2; p.lineIndex = idx; p.pick = []; p.liveIndex = null;
    p.complete = chk.state === 'complete';
    if (p.complete) { if (!p.finished) finish(c); return 'finished'; }
    if (p.finished) {
      // the finished work changed (Undo of the last line): not finished any more, so the pictures go on from the line
      p.finished = false; p.byPictures = false; p.why = null;
      st.session.problems = Math.max(0, st.session.problems - 1);
      record(c, { kind: 'unfinished' });
    }
    if (p.phase === 'prereq' && p.resume) { p.resume.stale = true; return 'changed'; }
    var u = T2.ok ? usable(T2, st.cfg, st.over) : { ok: false };
    if (!u.ok) {
      p.phase = 'type'; p.kind = null;
      if (st.open) setPrompt(c, [{ key: 'incomplete-default' }]);
      return 'changed';
    }
    // Undo (or a line typed) while a kind is being put together: keep the guess and go on from the new line
    if ((p.phase === 'act' || p.phase === 'predict') && p.kind && COMBINE[was2] && ofKind(T2, p.kind).length >= 2 && canDraw(st, T2, was2, p.kind)) {
      p.kindT = p.phase === 'predict' ? T2 : p.kindT;
      p.model = was2; p.modelOpts = was2 === 'numberLine' ? { like: p.kind, hideEnd: true } : { pair: null }; p.modelLine = T2.normalized;
      if (st.open) {
        show(c, p.model, p.modelOpts);
        if (p.phase === 'act') setPrompt(c, actPrompt(p, p.model));
        else c.promptSet = true;
      }
      return 'changed';
    }
    if (st.open) restartFromLine(c);
    else p.restart = true;
    return 'changed';
  }

  // -------------------------------------------------------------- events
  function onOpen(c, ev) {
    var st = c.st, problem = String(ev.problem || ''), lines = ev.lines || [];
    var A = S.analyzeProblem(problem), key = A.ok ? A.raw : problem.trim();
    var chk = ev.check && ev.check.ok ? ev.check : (A.ok ? S.check(problem, lines) : null);
    if (st.p && st.p.key === key) {
      var p = st.p;
      st.open = true; st.paused = false; st.refused = null;
      var how = resync(c, lines, chk);
      if (how === 'same' || how === 'blocked' || how === 'other') {
        if (p.restart) { p.restart = false; restartFromLine(c); }
        else {
          if (p.model) show(c, p.model, p.modelOpts, { normalized: p.modelLine });
          else show(c, null);
          c.promptSet = !p.blocked;
        }
      }
      focus(c, 'prompt');
      record(c, { kind: 'open', again: true });
      return;
    }
    var e = eligible(problem, lines, chk, { config: st.over });
    if (!e.ok) { st.refused = e.reason; return; }
    archive(st);
    st.p = newProblem(st, problem, lines, e);
    st.open = true; st.paused = false; st.refused = null;
    st.session.idle.showing = false;
    record(c, { kind: 'open', line: e.start.index + 1, text: e.start.text });
    startPhase(c);
  }
  function onClose(c) {
    var st = c.st;
    if (!st.open) return;
    st.open = false; st.paused = false;
    if (st.p) { st.p.pick = []; record(c, { kind: 'close' }); }
    focus(c, 'entry');
  }
  function onTick(c, ev) {
    var st = c.st, s = Number(ev.seconds) || 0, cfg = st.cfg;
    if (s <= 0 || st.hidden) return;
    if (!st.open) {
      // the quiet offer: the panel is closed, the problem could use the pictures and the sheet stays empty
      var I = st.session.idle, key = String(ev.problem || '');
      if (I.key !== key) { I.key = key; I.seconds = 0; I.offered = false; I.showing = false; }
      if (!ev.eligible || !ev.sheetEmpty || cfg.offerAfterIdleSeconds == null || (st.p && st.p.key === key)) { I.seconds = 0; I.showing = false; return; }
      I.seconds += s;
      if (!I.offered && I.seconds >= cfg.offerAfterIdleSeconds) {
        I.offered = true; I.showing = true;
        extra(c, 'offer', 'lab-offer', {});
      }
      return;
    }
    if (st.paused) return;
    st.session.seconds += s;
    var p = st.p;
    if (!p) return;
    p.seconds += s;
    if (p.blocked || p.phase !== 'start') return;
    p.idle += s;
    var N = cfg.nudge;
    if (!N) return;
    if (N.firstAfterSeconds != null && p.nudged < 1 && p.idle >= N.firstAfterSeconds) nudge(c, 1);
    if (N.secondAfterSeconds != null && N.secondNamesATerm !== false && p.nudged < 2 && p.idle >= N.secondAfterSeconds) nudge(c, 2);
  }
  function onHelp(c) {
    var st = c.st, p = st.p;
    p.helps++;
    record(c, { kind: 'help', phase: p.phase });
    if (p.phase === 'start') { p.idle = 0; nudge(c, Math.min(2, p.nudged + 1)); return; }
    if (p.phase === 'sort') { note(c, 'lab-sort-more'); return; }
    if (p.phase === 'act' && p.model === 'tiles' && p.kind && pairsLeft(p.T, p.kind) > 0) { note(c, 'lab-zp-how'); return; }
    c.promptSet = true;   // say what to do again
  }
  function onPause(c) {
    var st = c.st;
    if (!st.open || !st.p || st.paused) return;
    st.paused = true;
    st.p.pauses++;
    extra(c, 'pause', 'lab-paused', {});
    focus(c, 'resume');
    record(c, { kind: 'pause' });
  }
  function onResume(c) {
    var st = c.st;
    if (!st.paused) return;
    st.paused = false;
    if (st.p.blocked) extra(c, 'prompt', 'lab-fix-first', { n: st.p.blocked });
    else c.promptSet = true;
    focus(c, st.p.focus || 'prompt');
    record(c, { kind: 'resume' });
  }
  function onTap(c, id) {
    var p = c.st.p, t = termOf(p.T, id);
    if (!t) return;
    if (p.phase === 'start') return startTap(c, t);
    if (p.phase === 'sort') return sortTap(c, t);
    if (p.phase === 'act') return actPick(c, t);
    mark(c, [t.id]);
    if (p.phase === 'predict') note(c, 'lab-picked', { term: text(t), tiles: tileWords(t) });
  }
  function handle(c, ev) {
    var st = c.st;
    switch (ev.type) {
      case 'open': return onOpen(c, ev);
      case 'close': return onClose(c);
      case 'tick': return onTick(c, ev);
      case 'visibility': st.hidden = !!ev.hidden; return;
      case 'pause': return onPause(c);
      case 'resume': return onResume(c);
      case 'sheetChecked': if (st.p) resync(c, ev.lines || [], ev.result); return;
    }
    if (!st.open || !st.p || st.paused || st.p.blocked) return;
    switch (ev.type) {
      case 'tap': case 'pick': return onTap(c, ev.id);
      case 'help': return onHelp(c);
      case 'sortRest': return onSortRest(c);
      case 'guess': return onGuess(c, ev);
      case 'removePair': return onRemovePair(c);
      case 'removeAll': return onRemoveAll(c);
      case 'join': return onJoin(c);
      case 'another': return onAnother(c);
      case 'prereqAnswer': return onPrereqAnswer(c, ev);
      case 'whyChoice': return onWhyChoice(c, ev);
    }
  }

  // step(state, event) -> { state, effects }. The state passed in is copied, never changed.
  function step(state, ev) {
    var st = state ? clone(state) : init(), c = { st: st, eff: [], notes: [], extras: [], promptSet: false, pendingPrereq: null };
    handle(c, ev || {});
    if (st.p) flushPrereq(c);
    // sentences last, so every line written in this step is on the sheet before anything is said about it
    var says = c.notes.map(function (n) { return { type: 'say', key: n.key, params: n.params, slot: 'note' }; });
    c.extras.filter(function (x) { return x.slot === 'caption'; }).forEach(function (x) { says.push(x); });
    if (c.promptSet && st.p) st.p.prompt.forEach(function (x) { says.push({ type: 'say', key: x.key, params: x.params || {}, slot: 'prompt' }); });
    c.extras.filter(function (x) { return x.slot !== 'caption'; }).forEach(function (x) { says.push(x); });
    if (st.p && (c.notes.length || c.promptSet)) st.p.note = c.notes.slice();
    return { state: st, effects: c.eff.concat(says) };
  }

  // -------------------------------------------------------------- what the panel shows now
  function view(state) {
    var st = state, p = st.p, cfg = st.cfg, I = st.session.idle;
    var v = { open: st.open, paused: st.paused, hidden: st.hidden, offer: !st.open && I.showing ? { key: 'lab-offer', params: {} } : null,
      phase: p ? p.phase : null, refused: st.refused };
    if (!p) return v;
    var K = p.kind, Z = cfg.zeroPairs || {}, tiles = K ? tileName(powerOf(p.T, K), p.letter) : null;
    v.blocked = p.blocked ? { key: 'lab-fix-first', params: { n: p.blocked } } : null;
    v.prompt = p.blocked ? [v.blocked] : p.prompt;
    v.note = p.note;
    v.picture = { model: p.model, line: p.modelLine, opts: p.modelOpts };
    v.chips = { label: p.lineIndex >= 0 ? { key: 'lab-chips', params: { n: p.lineIndex + 1 } } : { key: 'lab-chips-problem', params: {} },
      terms: sideOf(p.T).terms.map(function (t) { return { id: t.id, text: text(t), spoken: P.spoken(t.value, t.variable, t.power, t.written), sorted: has(p.sorted, t.id) }; }) };
    v.selected = p.pick.slice();
    var live = st.open && !st.paused && !p.blocked;
    var removeReason = p.pick.length === 1 ? { key: 'lab-zp-other', params: {} } : (p.pick.length ? null : { key: 'lab-zp-how', params: {} });
    v.controls = {
      helpStart: live && p.phase === 'start',
      sortRest: live && sortRestReady(st, p),
      guess: live && p.phase === 'predict' ? { model: p.model, tiles: tiles, sign: p.model !== 'numberLine' && signAsked(cfg, p.kindMixed),
        numberLine: p.model === 'numberLine', max: p.model === 'numberLine' ? null : (cfg.predict || {}).maxCount } : null,
      removePair: live && p.phase === 'act' && p.model === 'tiles' && K && pairsLeft(p.T, K) > 0 ? { enabled: p.pick.length === 2, reason: removeReason } : null,
      removeAll: live && removeAllReady(st, p),
      join: live && p.phase === 'act' && p.model === 'tiles' && !!K && ofKind(p.T, K).length >= 2 && pairsLeft(p.T, K) === 0,
      nlShow: live && p.phase === 'act' && p.model === 'numberLine' && !!K,
      another: { offered: live && p.another.offered && p.phase !== 'prereq', highlighted: p.another.highlighted },
      pause: st.open && !st.paused,
      resume: st.paused,
      prereq: live && p.phase === 'prereq' && p.prereq ? { id: p.prereq.id, key: p.prereq.key, params: p.prereq.params, input: !!p.prereq.input,
        choices: (p.prereq.choices || []).map(function (x) { return { id: x.id, text: x.text }; }) } : null,
      why: live && p.phase === 'why' && p.why ? { key: p.why.q.key, params: p.why.q.params, tries: p.why.tries,
        choices: p.why.q.choices.map(function (x) { return { id: x.id, key: x.key, params: x.params }; }) } : null,
      ownWords: live && p.phase === 'end' && !!p.why && (cfg.why || {}).freeText !== false,
      end: live && p.phase === 'end',
      lineMode: Z.linePer || 'pair'
    };
    return v;
  }

  // -------------------------------------------------------------- the teacher view (English, in the page only)
  var CLS_WORDS = { right: 'right', added: 'added the sizes', sign: 'right number, other sign', mixed: 'counted another kind too', terms: 'counted terms, not tiles', other: 'other' };
  var MODEL_WORDS = { tiles: 'tiles', numberLine: 'number line', termGroups: 'term groups', shapes: 'shapes' };
  var FAMILY_WORDS = { kinds: 'telling kinds of terms apart', meaning: 'what a term like 3x means', signs: 'signs' };
  var POWER_WORDS = ['number term', 'x term', 'x² term'];
  function kindWords(like) { return like === '1' ? 'number terms' : like.indexOf('^2') > 0 ? like.replace('^2', '²') + ' terms' : like + ' terms'; }
  function ranges(list) {
    var out = [], a = null, b = null;
    list.slice().sort(function (x, y) { return x - y; }).forEach(function (n) {
      if (a === null) { a = b = n; return; }
      if (n === b || n === b + 1) { b = n; return; }
      out.push(a === b ? String(a) : a + '–' + b); a = b = n;
    });
    if (a !== null) out.push(a === b ? String(a) : a + '–' + b);
    return out.join(', ');
  }
  function problemRows(p) {
    var rows = [], rec = p.records, i;
    var open = find(rec, function (r) { return r.kind === 'open' && !r.again; });
    if (open) rows.push(open.line > 0 ? 'Explored from line ' + open.line : 'Explored from the problem');
    var ft = find(rec, function (r) { return r.kind === 'first-tap'; });
    if (ft) rows.push('First tap: ' + ft.term + ' (' + POWER_WORDS[Math.min(2, ft.power)] + ')' + (ft.model ? ' → ' + MODEL_WORDS[ft.model] : ''));
    var nudges = rec.filter(function (r) { return r.kind === 'nudge'; }), helps = rec.filter(function (r) { return r.kind === 'help'; }).length;
    if (nudges.length || helps) {
      var top = Math.max.apply(null, nudges.map(function (r) { return r.level; }).concat([0]));
      rows.push('Help to start: ' + (top >= 2 ? 'a hint that named a term' : top === 1 ? 'one hint' : 'none') + (helps ? ' (Help pressed ' + helps + (helps === 1 ? ' time)' : ' times)') : ''));
    }
    var slips = rec.filter(function (r) { return r.kind === 'miss' && r.event === 'sort-other-kind'; });
    var sorted = find(rec, function (r) { return r.kind === 'sorted'; });
    if (sorted || slips.length) {
      rows.push('Sorting: ' + (slips.length ? slips.length + (slips.length === 1 ? ' slip (' : ' slips (') + slips.map(function (r) { return r.term; }).join(', ') + ')' : 'no slips') +
        (sorted && sorted.rest ? '; "Sort the rest" after ' + sorted.byHand + (sorted.byHand === 1 ? ' kind' : ' kinds') : ''));
    }
    rec.filter(function (r) { return r.kind === 'kind-done'; }).forEach(function (r) {
      var g = find(rec.slice(0, rec.indexOf(r)).reverse(), function (x) { return x.kind === 'guess' && x.like === r.like; });
      rows.push(kindWords(r.like) + ': ' + (g ? 'guessed ' + numText(g.g) + ' (' + CLS_WORDS[g.cls] + ') on the ' + MODEL_WORDS[g.model] : 'no guess') +
        ', result ' + numText(r.total) + (r.pairs ? '; ' + r.pairs + (r.pairs === 1 ? ' zero pair' : ' zero pairs') + ' by hand' : '') + (r.all ? ', then Remove all pairs' : '') +
        (r.next ? ' → next picture: ' + MODEL_WORDS[r.next] : ''));
    });
    var pairSlips = rec.filter(function (r) { return r.kind === 'miss' && (r.event === 'pair-same-sign' || r.event === 'pair-kinds'); });
    if (pairSlips.length) rows.push('Zero-pair picks that don’t make 0: ' + pairSlips.length);
    var lines = rec.filter(function (r) { return r.kind === 'line'; }).map(function (r) { return r.index + 1; });
    var uniq = [];
    lines.forEach(function (n) { if (!has(uniq, n)) uniq.push(n); });
    if (uniq.length) rows.push((uniq.length === 1 ? 'Line ' : 'Lines ') + ranges(uniq) + ' written with the pictures');
    rec.filter(function (r) { return r.kind === 'prereq'; }).forEach(function (r) {
      rows.push('Quick check “' + r.label + '”: answered ' + r.answer + (r.right ? ', right' : ', not yet') + (r.skill ? ' (' + r.skill + ')' : ''));
    });
    var why = find(rec, function (r) { return r.kind === 'why'; });
    if (why) rows.push('Why question: ' + (why.right ? 'right on try ' + why.tries : 'reason shown after ' + why.tries + ' tries'));
    var shown = rec.filter(function (r) { return r.kind === 'another'; }).map(function (r) { return MODEL_WORDS[r.model]; });
    if (shown.length) rows.push('Show another way: ' + shown.join(', '));
    var pauses = rec.filter(function (r) { return r.kind === 'pause'; }).length;
    if (pauses) rows.push('Breaks: ' + pauses);
    var guard = rec.filter(function (r) { return r.kind === 'guard'; }).length;
    if (guard) rows.push('Lines the engine refused (not written): ' + guard);
    var fin = find(rec, function (r) { return r.kind === 'finished'; });
    rows.push(fin ? (fin.byPictures ? 'Finished with the pictures' : 'Finished by typing') : 'Not finished yet');
    for (i = 0; i < rows.length; i++) rows[i] = String(rows[i]);
    return rows;
  }
  function teacherSummary(state) {
    var st = state, cfg = st.cfg, Tc = cfg.teacher || {}, ss = st.session, p = st.p;
    var all = ss.log.slice();
    if (p) all.push({ key: p.key, misses: p.misses, nudge2: p.nudged >= 2, finished: p.finished, records: p.records });
    var visit = ['Explore problems finished this visit: ' + ss.problems + ' · time in the picture helper: ' + Math.floor(ss.seconds / 60) + ' min'];
    var flags = [];
    FAMILIES.forEach(function (f) {
      var n = all.filter(function (x) { return x.misses && x.misses[f] > 0; }).length;
      if (Tc.persistentAfterProblems != null && n >= Tc.persistentAfterProblems) flags.push('Trouble this visit: ' + FAMILY_WORDS[f] + ' in ' + n + ' problems');
    });
    if (Tc.flagPrereqMiss) {
      all.forEach(function (x) {
        (x.records || []).filter(function (r) { return r.kind === 'prereq' && !r.right; }).forEach(function (r) {
          flags.push('Quick check missed: “' + r.label + '” (' + (r.skill || 'no skill id') + ')');
        });
      });
    }
    var named = all.filter(function (x) { return x.nudge2; }).length;
    if (Tc.flagNamedTermNudgeAfter != null && named >= Tc.flagNamedTermNudgeAfter) flags.push('Needed a hint naming a term in ' + named + ' problems');
    return {
      problem: p ? problemRows(p) : [],
      earlier: ss.log.map(function (x) { return { key: x.key, rows: problemRows(x) }; }),
      visit: visit.concat(flags),
      flags: flags
    };
  }

  return {
    version: VERSION,
    init: init,
    eligible: eligible,
    step: step,
    view: view,
    chooseModel: chooseModel,
    classifyGuess: classifyGuess,
    pickPrereq: pickPrereq,
    whyQuestion: whyQuestion,
    teacherSummary: teacherSummary,
    tileName: tileName,
    configOf: configOf
  };
}));
