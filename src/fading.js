/*
 * Algebra Step Checker: the "Like terms practice" path (V4), where the help fades.
 * Four levels (x terms and numbers; x² terms too; a minus sign before parentheses; subtracting polynomials, written
 * "Simplify (A) − (B)"). Each level has three stages: Watch (the pictures work a problem one line at a time), Finish
 * (a new problem with its first line done for the student, pictures on) and On your own (a fresh problem with no
 * pictures; a hint waits until the student asks). The student moves up or back only when they press "Next problem".
 * Problems are made here from the templates in the fading section of src/pictures-config.js, with a seed the page
 * picks for each visit (nothing is stored), and every planned line is checked with StepCheck.check before it is
 * used: the engine decides right and wrong. No DOM, no clock, no storage, no network. UMD like src/engine.js: Node
 * require / window.StepCheckFading. Plain ES5.
 *
 * API
 *   init({ config, seed })            a new visit (config: overrides of src/pictures-config.js, like { fading: {...} })
 *   generate(levelId, seed, avoid, { config }) -> { ok, problem } | { ok: false, reason }
 *       problem: { text ("Simplify ..."), level, body (normalized), answer (key), answerTerms, lines (the worked
 *       plan, see worked()), prefill (line 1 for a Finish problem), seen (every term of the problem and its worked
 *       lines, as 'power:value'), anchor }
 *   worked(text, { config }) -> { ok, lines: [{ text, step: 'open' | 'group' | 'kind', like, model, line, opts,
 *       marks, caption: [{ key, params }] }] }   every line already checked ok with StepCheck.check
 *   step(state, event) -> { state, effects }   pure: the state passed in is never changed
 *   view(state)                       what the path shows now (level, stages, intro, the worked lines shown so far)
 *   teacherSummary(state)             English rows for the in-page teacher view
 *
 * Events: { type: 'start' }, { type: 'reveal' } (Watch: "Next step"), { type: 'myTurn' } (Watch: "My turn"),
 *   { type: 'next', result: { finished, hintLevel, flaggedChecks, help: [kinds] } } ("Next problem": how the problem
 *   on the sheet went: hintLevel is the highest hint the student asked for (not one that opened by itself), help
 *   lists the kinds of help it had, from the click record; in Finish, 'pictures-wrote' counts like a hint), { type: 'prereqAnswer', id,
 *   skill, label, right }, { type: 'avoid', text } (a problem shown worked out elsewhere, like the AI coach's example: no
 *   later problem is it or has its answer).
 * Effects, in order: { type: 'setProblem', text, level, levelId, stage, prefill: [lines], pictures, cards, hintWaits (the
 *   page no longer reads it: hint 1 waits behind "I'd like a hint" on every topic),
 *   skills }, { type: 'reveal', index } (a worked line goes on), { type: 'say', key, params, slot: 'move' | 'step' },
 *   { type: 'prereq', family, level } (one quick check), { type: 'focus', target: 'next-step' | 'my-turn' | 'sheet' |
 *   'path' }, { type: 'record', event } (a row for the teacher view, kept in the state; never sent or stored).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), require('./pictures.js'), require('./explore.js'), function () { return require('./pictures-config.js'); });
  } else {
    root.StepCheckFading = factory(root.StepCheck, root.StepCheckPictures, root.StepCheckExplore, function () { return root.StepCheckPicturesConfig; });
  }
}(typeof self !== 'undefined' ? self : this, function (S, P, E, getConfig) {
  'use strict';

  var VERSION = 1;
  var STAGES = ['worked', 'partial', 'fresh'];
  // English, for the teacher view only (the student's words are in src/strings.js: fd-level-*, fd-stage-*)
  var LEVEL_WORDS = { 'like-x': 'Terms with x and numbers', 'like-x2': 'Terms with x² too', 'minus-group': 'A minus sign before parentheses',
    'poly-sub': 'Subtracting polynomials', mixed: 'Mixed practice' };
  var STAGE_WORDS = { worked: 'Watch', partial: 'Finish', fresh: 'On your own' };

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
  function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
  // a seeded stream of numbers in [0, 1): the same seed always makes the same problem
  function stream(seed) {
    var x = Math.abs(Math.floor(Number(seed) || 1)) % 2147483647;
    if (x <= 0) x += 2147483646;
    // a few steps first, so seeds next to each other (1, 2, 3) don't start with nearly the same number
    for (var i = 0; i < 4; i++) x = x * 16807 % 2147483647;
    return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; };
  }
  function between(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }

  function fullConfig(over) {
    var base = getConfig() || {};
    return merged(isPlain(base) ? base : {}, isPlain(over) ? over : {});
  }
  function configOf(over) { var c = fullConfig(over).fading; return isPlain(c) ? c : {}; }
  function levelsOf(cfg) { return isArray(cfg.levels) ? cfg.levels.filter(isPlain) : []; }
  function levelById(cfg, id) { return find(levelsOf(cfg), function (L) { return L.id === id; }); }

  // -------------------------------------------------------------- terms
  function sideOf(T) { return T.sides[0]; }
  function termOf(T, id) { return find(sideOf(T).terms, function (t) { return t.id === id; }); }
  function letterOf(T) { return (T && T.variables && T.variables[0]) || 'x'; }
  function key(power, q) { return power + ':' + q.n + '/' + q.d; }
  // the answer of a Simplify problem: each kind's exact total (terms() works out the signs of every group)
  function answerTerms(T) {
    return sideOf(T).likes.filter(function (L) { return L.total.n !== 0; }).map(function (L) { return key(L.power, L.total); }).sort();
  }
  function termKeys(T) { return sideOf(T).terms.map(function (t) { return key(t.power, t.value); }); }

  // -------------------------------------------------------------- making a problem
  // one term of a template: its size from c, its sign from the seed (or '+')
  function draw(spec, r) {
    var c = isArray(spec.c) ? spec.c : [1, 5], n = between(r, c[0], c[1]);
    return { p: spec.p || 0, n: spec.sign === '+' ? n : (r() < 0.5 ? -n : n) };
  }
  function joined(list, letter) {
    return list.map(function (t, i) {
      var body = P.termText({ n: Math.abs(t.n), d: 1 }, letter, t.p, 'integer');
      return i === 0 ? (t.n < 0 ? '−' : '') + body : (t.n < 0 ? ' − ' : ' + ') + body;
    }).join('');
  }
  function fromTemplate(tpl, r) {
    var first = (tpl.first || []).map(function (s) { return draw(s, r); }), minus = isArray(tpl.minus) ? tpl.minus.map(function (s) { return draw(s, r); }) : null;
    var txt = joined(first, 'x');
    if (tpl.firstParens) txt = '(' + txt + ')';
    if (minus) txt += ' − (' + joined(minus, 'x') + ')';
    var neg = first.concat(minus || []).filter(function (t) { return t.n < 0; }).length;
    return { text: 'Simplify ' + txt, negatives: neg };
  }

  // The lines the pictures write for a problem, each checked with StepCheck.check on the sheet so far: open the
  // parentheses (StepCheckPictures.symbols opened), put each kind together (StepCheck.rewrite group), then one line
  // per kind (zero pairs, then join, chained with StepCheck.rewrite). Each line carries the picture that shows it
  // and its caption, said only once the line is on the sheet.
  function worked(text, opts) {
    var over = opts && isPlain(opts.config) ? opts.config : null, cfg = configOf(over), W = cfg.worked || {};
    var A = S.analyzeProblem(String(text || ''));
    if (!A.ok || A.kind !== 'expr' || A.verb !== 'simplify') return { ok: false, reason: 'problem' };
    var T = S.terms(A.body), lines = [], out = [], o = over || undefined;
    if (!T.ok || T.kind !== 'expr' || T.variables.length !== 1) return { ok: false, reason: 'unreadable' };
    var letter = letterOf(T);
    function push(txt, item) {
      var chk = S.check(A.raw, lines.concat([txt])), ln = chk && chk.ok ? chk.lines[lines.length] : null;
      if (!ln || ln.status !== 'ok') return null;
      lines.push(txt);
      item.text = txt;
      out.push(item);
      return S.terms(ln);
    }
    // 1. open the parentheses: every group in parentheses with +1 or −1 in front (a number before parentheses is V5's)
    var groups = sideOf(T).groups;
    if (groups.length) {
      if (groups.some(function (g) { return !g.paren || g.multiplier.n !== 1 || g.multiplier.d !== 1 || g.parent; })) return { ok: false, reason: 'group' };
      var op = P.symbols(T, { state: 'opened', config: o });
      if (!op.ok || !P.tiles(T, { state: 'opened', config: o }).ok) return { ok: false, reason: 'open' };
      var minus = groups.some(function (g) { return g.factor.n < 0; });
      var T1 = push(P.pretty(op.joined), { step: 'open', like: null, model: 'tiles', line: T.normalized, opts: { state: 'opened' },
        marks: [], caption: [{ key: minus ? 'fd-w-frame' : 'fd-w-plain', params: { n: lines.length + 1 } }] });
      if (!T1) return { ok: false, reason: 'open-check' };
      T = T1;
    }
    // 2. each kind together
    if (W.groupLine !== false) {
      var g = S.rewrite(T, { type: 'group', order: W.groupOrder === 'written' ? 'written' : 'power' });
      if (g.ok) {
        var Tg = S.terms(g.normalized), n = lines.length + 1;
        var T2 = push(g.text, { step: 'group', like: null, model: 'termGroups', line: Tg.normalized,
          opts: { sorted: sideOf(Tg).terms.map(function (t) { return t.id; }) }, marks: [], caption: [{ key: 'fd-w-group', params: { n: n } }] });
        if (!T2) return { ok: false, reason: 'group-check' };
        T = T2;
      } else if (g.reason !== 'already') return { ok: false, reason: 'group-' + g.reason };
    }
    // 3. one line per kind with 2 or more terms
    var kinds = sideOf(T).likes.filter(function (L) { return L.termIds.length >= 2; }).map(function (L) { return L.like; });
    for (var k = 0; k < kinds.length; k++) {
      var like = kinds[k], cur = T, r = null, guard = 0, before = T;
      var L0 = find(sideOf(before).likes, function (L) { return L.like === like; });
      var ts0 = L0.termIds.map(function (id) { return termOf(before, id); });
      var pos = ts0.some(function (t) { return t.value.n > 0; }), neg = ts0.some(function (t) { return t.value.n < 0; });
      while (guard++ < 12) {
        var ks = sideOf(cur).terms.filter(function (t) { return t.like === like; });
        if (ks.length < 2) break;
        var a = find(ks, function (t) { return t.value.n > 0; }), b = find(ks, function (t) { return t.value.n < 0; });
        r = a && b ? S.rewrite(cur, { type: 'zero-pair', a: a.id, b: b.id, count: 'all' }) : S.rewrite(cur, { type: 'combine', ids: ks.map(function (t) { return t.id; }) });
        if (!r.ok) return { ok: false, reason: 'rewrite-' + r.reason };
        cur = S.terms(r.normalized);
        if (!cur.ok) return { ok: false, reason: 'reread' };
      }
      if (!r) continue;
      var model = null, mopts = null, models = isArray(W.models) && W.models.length ? W.models : ['tiles', 'numberLine', 'termGroups'];
      for (var m = 0; m < models.length && !model; m++) {
        var mo = models[m] === 'numberLine' ? { like: like, hideEnd: false } : models[m] === 'termGroups' ? { sorted: sideOf(before).terms.map(function (t) { return t.id; }) } : {};
        mo.config = o;
        if (typeof P[models[m]] === 'function' && P[models[m]](before, mo).ok) { model = models[m]; delete mo.config; mopts = mo; }
      }
      var lineNo = lines.length + 1, total = L0.total.n, tiles = E.tileName(L0.power, letter);
      var cap = total === 0 ? { key: 'fd-w-zero', params: { n: lineNo, tiles: tiles } } :
        pos && neg ? { key: 'fd-w-pairs', params: { n: lineNo, tiles: tiles } } : { key: 'fd-w-join', params: { n: lineNo, tiles: tiles } };
      var Tk = push(r.text, { step: 'kind', like: like, model: model, line: before.normalized, opts: mopts || {}, marks: L0.termIds.slice(), caption: [cap] });
      if (!Tk) return { ok: false, reason: 'kind-check' };
      T = Tk;
    }
    if (!out.length) return { ok: false, reason: 'nothing' };
    var end = S.check(A.raw, lines);
    if (!end.ok || end.state !== 'complete') return { ok: false, reason: 'not-complete' };
    out[out.length - 1].caption.push({ key: 'fd-w-done', params: {} });
    return { ok: true, problem: A.raw, lines: out };
  }

  // Is this problem one to use? The checks of the fading section's templates comment, plus the Finish line: it is
  // line 1 of the worked plan, checks incomplete (never the answer), and holds no answer term that isn't written in
  // the problem outside parentheses. avoid: { bodies, answers, seen } from earlier problems this visit.
  function vet(text, tpl, avoid, over, extra) {
    var A = S.analyzeProblem(text);
    if (!A.ok || A.kind !== 'expr' || A.verb !== 'simplify') return { ok: false, reason: 'problem' };
    var T = S.terms(A.body), o = over || undefined;
    if (!T.ok || T.kind !== 'expr') return { ok: false, reason: 'unreadable' };
    if (!P.tiles(T, { state: 'written', config: o }).ok || !P.tiles(T, { state: 'opened', config: o }).ok) return { ok: false, reason: 'tiles' };
    if (extra && extra.negatives < ((tpl && tpl.minNegative) || 0)) return { ok: false, reason: 'negatives' };
    var likes = sideOf(T).likes;
    if (likes.some(function (L) { return L.total.n === 0; })) return { ok: false, reason: 'zero-kind' };
    // a generated problem has 2 or more terms of every kind; an anchor (the owner's own problem) may have a lone one
    if (tpl && likes.some(function (L) { return L.termIds.length < 2; })) return { ok: false, reason: 'lone-kind' };
    var w = worked(A.raw, { config: over });
    if (!w.ok) return { ok: false, reason: 'worked-' + w.reason };
    var answer = answerTerms(T), body = T.normalized;
    avoid = avoid || {};
    if (has(avoid.bodies, body)) return { ok: false, reason: 'same-problem' };
    if (has(avoid.answers, answer.join(' '))) return { ok: false, reason: 'same-answer' };
    if (answer.some(function (a) { return has(avoid.seen, a); })) return { ok: false, reason: 'seen-term' };
    var prefill = w.lines[0].text, pc = S.check(A.raw, [prefill]);
    if (!pc.ok || pc.state !== 'incomplete') return { ok: false, reason: 'prefill-state' };
    // a term the problem shows outside parentheses, or the only term of its kind (an anchor's lone number: opening
    // the parentheses shows it, and no kind is put together), may be an answer term; any other may not
    var outside = sideOf(T).terms.filter(function (t) { return !t.group; }).map(function (t) { return key(t.power, t.value); });
    likes.forEach(function (L) { if (L.termIds.length === 1) outside.push(key(L.power, L.total)); });
    var Tp = S.terms(pc.lines[0]);
    if (!Tp.ok || termKeys(Tp).some(function (k) { return has(answer, k) && !has(outside, k); })) return { ok: false, reason: 'prefill-answer' };
    var seen = termKeys(T);
    w.lines.forEach(function (l) { var Tl = S.terms(l.text); if (Tl.ok) termKeys(Tl).forEach(function (k) { if (!has(seen, k)) seen.push(k); }); });
    return { ok: true, problem: { text: A.raw, body: body, answer: answer.join(' '), answerTerms: answer, lines: w.lines, prefill: prefill, seen: seen } };
  }

  // A problem for a level: its anchors first (in order), then candidates from its template, made from the seed.
  function generate(levelId, seed, avoid, opts) {
    var over = opts && isPlain(opts.config) ? opts.config : null, cfg = configOf(over), L = levelById(cfg, levelId);
    if (!L) return { ok: false, reason: 'level' };
    var tpl = (cfg.templates || {})[L.template || L.id], tries = cfg.tries == null ? 60 : cfg.tries, i, v, last = 'none';
    var anchors = isArray(L.anchors) ? L.anchors : [];
    for (i = 0; i < anchors.length; i++) {
      v = vet(String(anchors[i]), null, avoid, over, null);
      if (v.ok) { v.problem.level = L.id; v.problem.anchor = true; return v; }
    }
    if (!isPlain(tpl)) return { ok: false, reason: 'template' };
    var r = stream(hash(levelId + ':' + seed));
    for (i = 0; i < tries; i++) {
      var c = fromTemplate(tpl, r);
      v = vet(c.text, tpl, avoid, over, c);
      if (v.ok) { v.problem.level = L.id; v.problem.anchor = false; return v; }
      last = v.reason;
    }
    return { ok: false, reason: last };
  }

  // -------------------------------------------------------------- the path
  function init(opts) {
    opts = opts || {};
    var over = isPlain(opts.config) ? clone(opts.config) : null;
    return {
      v: VERSION, over: over, cfg: configOf(over), seed: Math.abs(Math.floor(Number(opts.seed) || 1)) || 1, count: 0,
      level: 0, stage: 'worked', finishAt: 0, mixed: false, again: {}, back: {}, prereqAsked: {}, up: 0, down: 0,
      problem: null, shown: 0, message: null, avoid: { bodies: [], answers: [], seen: {} }, history: [], prereqs: [], failed: 0, relaxed: 0
    };
  }
  function cur(st) { return levelsOf(st.cfg)[st.level] || null; }
  function say(c, key, params, slot) { c.eff.push({ type: 'say', key: key, params: params || {}, slot: slot || 'move' }); }
  function record(c, ev) { c.st.history.push(ev); c.eff.push({ type: 'record', event: ev }); }
  function levelName(L) { return { key: 'fd-level-' + L.id, params: {} }; }

  // a new problem for the level and stage the path is at now
  function newProblem(c) {
    var st = c.st, levels = levelsOf(st.cfg), L = cur(st);
    if (!L) return;
    if (st.mixed) {
      st.level = Math.floor(stream(hash(st.seed + ':mix:' + st.count))() * levels.length);
      L = cur(st);
    }
    // what to avoid: every problem and answer of this visit, and every number of this level's worked examples (no
    // Watch line may be a kind total of a later problem at its level)
    var seen = st.avoid.seen[L.id] || [], seed = hash(st.seed + ':' + st.count);
    var g = generate(L.id, seed, { bodies: st.avoid.bodies, answers: st.avoid.answers, seen: seen }, { config: st.over });
    // when no candidate is left: first an answer may repeat, then a worked number (still never the same problem)
    if (!g.ok) { st.relaxed++; g = generate(L.id, seed, { bodies: st.avoid.bodies, answers: [], seen: seen }, { config: st.over }); }
    if (!g.ok) g = generate(L.id, seed, { bodies: st.avoid.bodies, answers: [], seen: [] }, { config: st.over });
    st.count++;
    if (!g.ok) { st.failed++; st.problem = null; record(c, { kind: 'no-problem', level: L.id, reason: g.reason }); return; }
    var p = g.problem, F = isArray(L.finish) && L.finish.length ? L.finish : ['first-line'];
    var prefill = st.stage === 'partial' && F[Math.min(st.finishAt, F.length - 1)] === 'first-line' ? [p.prefill] : [];
    st.problem = { text: p.text, body: p.body, answer: p.answer, answerTerms: p.answerTerms, lines: p.lines, prefill: prefill, level: L.id, stage: st.stage, anchor: p.anchor };
    st.shown = 0;
    st.avoid.bodies.push(p.body);
    st.avoid.answers.push(p.answer);
    // a problem shown worked: none of its numbers may be the total of a kind in a later problem
    if (st.stage === 'worked') {
      st.avoid.seen[L.id] = seen.slice();
      p.seen.forEach(function (k) { if (!has(st.avoid.seen[L.id], k)) st.avoid.seen[L.id].push(k); });
    }
    var stg = st.stage === 'worked' ? {} : st.cfg[st.stage] || {};
    c.eff.push({ type: 'setProblem', text: p.text, level: st.level, levelId: L.id, stage: st.stage, prefill: prefill.slice(),
      pictures: st.stage === 'partial' && stg.pictures !== false, cards: st.stage === 'partial' && stg.cards !== false,
      hintWaits: st.stage === 'fresh' && stg.hintWaits !== false, skills: (L.skills || []).slice(), mixed: st.mixed });
    record(c, { kind: 'problem', level: L.id, stage: st.stage, finish: st.stage === 'partial' ? F[Math.min(st.finishAt, F.length - 1)] : null, text: p.text, mixed: st.mixed });
    c.eff.push({ type: 'focus', target: st.stage === 'worked' ? 'next-step' : 'sheet' });
  }
  function onStart(c) {
    var st = c.st;
    if (st.problem) return;
    var L = cur(st);
    if (!L) return;
    newProblem(c);
  }
  function onReveal(c) {
    var st = c.st, p = st.problem;
    if (!p || st.stage !== 'worked' || st.shown >= p.lines.length) return;
    c.eff.push({ type: 'reveal', index: st.shown });
    st.shown++;
    var l = p.lines[st.shown - 1];
    say(c, 'fd-step', { i: st.shown, n: p.lines.length }, 'step');
    l.caption.forEach(function (x) { say(c, x.key, x.params, 'step'); });
    c.eff.push({ type: 'focus', target: st.shown >= p.lines.length ? 'my-turn' : 'next-step' });
  }
  function onMyTurn(c) {
    var st = c.st, p = st.problem;
    if (!p || st.stage !== 'worked') return;
    record(c, { kind: 'watched', level: p.level, shown: st.shown, of: p.lines.length, early: st.shown < p.lines.length });
    st.stage = 'partial'; st.finishAt = 0;
    st.message = null;
    newProblem(c);
  }
  // a move back at a level: after prereq.afterMovesBack of them, one quick check about the level's trouble
  function movedBack(c, L) {
    var st = c.st, R = st.cfg.prereq || {};
    st.back[L.id] = (st.back[L.id] || 0) + 1;
    st.down++;
    if (R.afterMovesBack != null && st.back[L.id] >= R.afterMovesBack && !st.prereqAsked[L.id]) {
      var fam = (R.checks || {})[L.id];
      if (fam) { st.prereqAsked[L.id] = true; c.eff.push({ type: 'prereq', family: fam, level: L.id }); record(c, { kind: 'prereq-offer', level: L.id, family: fam }); }
    }
  }
  // "Next problem": how the problem went decides the next stage (the moves in the fading section of the config)
  function onNext(c, ev) {
    var st = c.st, L = cur(st), p = st.problem, res = isPlain(ev.result) ? ev.result : {};
    if (!L || st.stage === 'worked') return;
    // no problem could be made last time (st.failed): try again rather than stay stuck
    if (!p) { newProblem(c); return; }
    var levels = levelsOf(st.cfg), F = isArray(L.finish) && L.finish.length ? L.finish : ['first-line'];
    var finished = !!res.finished, hint = Number(res.hintLevel) || 0, flagged = Number(res.flaggedChecks) || 0;
    var help = isArray(res.help) ? res.help.filter(function (k) { return k !== 'worked' && k !== 'partial' && k !== 'flagged'; }) : [];
    var outcome = finished ? (help.length || hint ? 'with-help' : 'without-help') : 'not-finished', move = 'stay', msg = null;
    if (st.mixed) {
      move = 'mixed';
    } else if (st.stage === 'partial') {
      var P2 = st.cfg.partial || {};
      if ((P2.backHintLevel != null && hint >= P2.backHintLevel) || (P2.backFlaggedChecks != null && flagged >= P2.backFlaggedChecks)) {
        move = 'back'; st.stage = 'worked'; msg = 'fd-back-worked'; movedBack(c, L);
      } else if (finished && !hint && !has(help, 'pictures-wrote')) {
        if (st.finishAt + 1 < F.length) { move = 'finish-next'; st.finishAt++; msg = 'fd-again-partial'; } else { move = 'up'; st.stage = 'fresh'; msg = 'fd-up-fresh'; }
      } else if (finished) {
        // finished with a hint asked, or with lines the pictures wrote: one more like it (partial.again), then the
        // level's next Finish problem (the one with nothing done), and only then On your own
        st.again[L.id] = st.again[L.id] || 0;
        if (st.again[L.id] < (P2.again == null ? 1 : P2.again)) { move = 'again'; st.again[L.id]++; msg = 'fd-again-partial'; }
        else if (st.finishAt + 1 < F.length) { move = 'finish-next'; st.finishAt++; msg = 'fd-again-partial'; }
        else { move = 'up'; st.stage = 'fresh'; msg = 'fd-up-fresh'; }
      }
    } else if (st.stage === 'fresh') {
      var Fr = st.cfg.fresh || {};
      var back = (Fr.backOnHint !== false && (hint > 0 || help.length > 0)) || (Fr.backFlaggedChecks != null && flagged >= Fr.backFlaggedChecks) || (Fr.backOnLeave !== false && !finished);
      if (back) { move = 'back'; st.stage = 'partial'; st.finishAt = 0; msg = 'fd-back-partial'; movedBack(c, L); } else if (outcome === 'without-help') {
        st.ownLevel = (st.ownLevel || 0) + 1;
        if (st.ownLevel >= (Fr.upWithoutHelp == null ? 1 : Fr.upWithoutHelp)) {
          st.ownLevel = 0; st.up++;
          if (st.level + 1 < levels.length) { move = 'level'; st.level++; st.stage = 'worked'; st.finishAt = 0; msg = 'fd-up-level'; } else if (st.cfg.afterLast === 'stay') { move = 'stay'; msg = 'fd-up-level-stay'; } else { move = 'last'; st.mixed = true; msg = 'fd-last'; }
        }
      }
    }
    if (move === 'back' || move === 'level') st.ownLevel = 0;
    record(c, { kind: 'done', level: p.level, stage: p.stage, outcome: outcome, hintLevel: hint, flaggedChecks: flagged, help: help, move: move });
    st.message = msg ? { key: msg, params: msg === 'fd-up-level' ? { name: levelName(cur(st)) } : {} } : null;
    if (st.message) say(c, st.message.key, st.message.params, 'move');
    newProblem(c);
  }
  function onPrereq(c, ev) {
    var st = c.st;
    var row = { id: String(ev.id || ''), skill: ev.skill || null, label: String(ev.label || ''), right: !!ev.right, level: (cur(st) || {}).id };
    st.prereqs.push(row);
    record(c, { kind: 'prereq', id: row.id, skill: row.skill, label: row.label, right: row.right, level: row.level });
  }
  // a problem the page showed worked out some other way (the AI coach's example): no later problem of this visit is
  // that problem or has its answer
  function onAvoid(c, ev) {
    var A = S.analyzeProblem(String(ev.text || ''));
    if (!A.ok || A.kind !== 'expr') return;
    var T = S.terms(A.body);
    if (!T.ok || T.kind !== 'expr') return;
    if (!has(c.st.avoid.bodies, T.normalized)) c.st.avoid.bodies.push(T.normalized);
    var a = answerTerms(T).join(' ');
    if (!has(c.st.avoid.answers, a)) c.st.avoid.answers.push(a);
  }
  function step(state, ev) {
    var st = state ? clone(state) : init(), c = { st: st, eff: [] };
    ev = ev || {};
    if (ev.type === 'start') onStart(c);
    else if (ev.type === 'reveal') onReveal(c);
    else if (ev.type === 'myTurn') onMyTurn(c);
    else if (ev.type === 'next') onNext(c, ev);
    else if (ev.type === 'prereqAnswer') onPrereq(c, ev);
    else if (ev.type === 'avoid') onAvoid(c, ev);
    return { state: st, effects: c.eff };
  }

  // -------------------------------------------------------------- what the path shows now
  function view(state) {
    var st = state, levels = levelsOf(st.cfg), L = cur(st), p = st.problem;
    var v = { level: st.level, levels: levels.length, levelId: L ? L.id : null, mixed: !!st.mixed, stage: st.stage, message: st.message, problem: p ? p.text : null };
    v.name = st.mixed ? { key: 'fd-level-mixed', params: {} } : L ? levelName(L) : null;
    v.stages = STAGES.map(function (s, i) {
      var at = STAGES.indexOf(st.stage);
      return { id: s, key: 'fd-stage-' + s, status: st.mixed ? (s === 'fresh' ? 'now' : 'done') : i < at ? 'done' : i === at ? 'now' : 'later' };
    });
    var F = L && isArray(L.finish) && L.finish.length ? L.finish : ['first-line'];
    v.intro = st.stage === 'worked' ? { key: 'fd-worked-start', params: {} } :
      st.stage === 'partial' ? (p && p.prefill.length ? { key: 'fd-partial-start', params: {} } : { key: 'fd-partial-open', params: {} }) : { key: 'fd-fresh-start', params: {} };
    v.finishKind = st.stage === 'partial' ? F[Math.min(st.finishAt, F.length - 1)] : null;
    v.worked = st.stage === 'worked' && p ? { shown: st.shown, total: p.lines.length, lines: p.lines.slice(0, st.shown), done: st.shown >= p.lines.length } : null;
    return v;
  }

  // -------------------------------------------------------------- the teacher view (English, in the page only)
  function teacherSummary(state) {
    var st = state, L = cur(st), levels = levelsOf(st.cfg), rows = [];
    if (!L) return { path: '', rows: rows };
    var where = st.mixed ? 'Mixed practice (all ' + levels.length + ' levels done), ' + STAGE_WORDS.fresh :
      'Level ' + (st.level + 1) + ' of ' + levels.length + ' (' + (LEVEL_WORDS[L.id] || L.id) + '), ' + STAGE_WORDS[st.stage];
    st.history.forEach(function (h) {
      if (h.kind === 'watched') rows.push('Watched a worked example (' + (LEVEL_WORDS[h.level] || h.level) + '): ' + h.shown + ' of ' + h.of + ' steps' + (h.early ? ', pressed My turn early' : ''));
      else if (h.kind === 'done') {
        rows.push((STAGE_WORDS[h.stage] || h.stage) + ' (' + (LEVEL_WORDS[h.level] || h.level) + '): ' + (h.outcome === 'without-help' ? 'finished without help' : h.outcome === 'with-help' ? 'finished with help' : 'not finished') +
          (h.hintLevel ? ', hints up to ' + h.hintLevel : '') + (h.flaggedChecks ? ', ' + h.flaggedChecks + (h.flaggedChecks === 1 ? ' check' : ' checks') + ' flagged a line' : '') +
          ' → ' + ({ up: 'up to On your own', level: 'up a level', last: 'all levels done', back: 'back a stage', again: 'one more like it', 'finish-next': 'next Finish problem', stay: 'stays', mixed: 'mixed practice' }[h.move] || h.move));
      } else if (h.kind === 'prereq') rows.push('Quick check “' + h.label + '”: ' + (h.right ? 'right' : 'not yet') + (h.skill ? ' (' + h.skill + ')' : ''));
      else if (h.kind === 'no-problem') rows.push('No new problem could be made for ' + (LEVEL_WORDS[h.level] || h.level) + ' (' + h.reason + ')');
    });
    var flag = Object.keys(st.back).filter(function (k) { return st.back[k] >= 2; }).map(function (k) { return 'Moved back ' + st.back[k] + ' times at ' + (LEVEL_WORDS[k] || k); });
    return { path: 'Path: ' + where + '.', rows: rows, moves: { up: st.up, back: st.down }, flags: flag };
  }

  return {
    version: VERSION,
    init: init,
    generate: generate,
    worked: worked,
    step: step,
    view: view,
    teacherSummary: teacherSummary,
    configOf: configOf,
    levelWords: LEVEL_WORDS,
    stageWords: STAGE_WORDS
  };
}));
