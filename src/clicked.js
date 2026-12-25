/*
 * Algebra Step Checker: the "did it click" record of one visit (V4), for the teacher view.
 * The page tells it what happens (a like-terms problem started, each kind of help, each check, a finish, the why
 * question, a quick check), and summary() answers with English rows for the in-page teacher view. It clicked this
 * visit when all three parts hold: `need` different problems finished without help, of at least
 * varied.distinctShapes kinds; the why question right on the first try; and the later-day check, which the app never
 * does (it does not remember students between visits): the teacher does it on paper, from the hand-off card's "Recheck
 * on paper another day" list (Algebra 1 plan, Part 2, item 1). The thresholds are the clicked section of
 * src/pictures-config.js.
 * What it keeps: the practice problem's id or the word "custom" (typed) or "path" (made by the practice tab), the
 * kind of problem, skill ids, kinds of help and counts. Never the problem text a student typed or any line of work: a
 * typed problem is told apart from the others by a number made from it (a hash), never by its text. Nothing is
 * stored or sent. No DOM, no clock, no storage, no network. UMD like src/engine.js: Node require /
 * window.StepCheckClicked. Plain ES5.
 *
 * API
 *   init({ config })                     a new visit
 *   inScope(problemText, { config })     -> { ok, shape, reason }: a Simplify problem with one letter, whole numbers,
 *       powers up to clicked.scope.maxPower; shape: flat | flat-x2 | times-group | negative-times-group | minus-group
 *   step(state, event) -> { state }      pure: the state passed in is never changed
 *   whyDue(state, id)                    should the page ask the why question now (after this attempt's finish)?
 *   summary(state, { prereqs })          { status, parts, rows, bySkill, why, laterDay, notes }; prereqs: { skill id:
 *       [its prerequisite skill ids] } (data/skills.json), for the prerequisite rows under each skill
 *
 * Events: { type: 'start', id, problem: id | 'custom' | 'path', text, skills, source: 'page' | 'path', level,
 *   stage: 'worked' | 'partial' | 'fresh' | null, prefilled (a Finish problem with a line done for the student) }, { type: 'help', id, kind }, { type: 'check', id, flagged },
 *   { type: 'finish', id }, { type: 'whyAsked', id }, { type: 'why', id, source: 'explore' | 'path' | 'page', right,
 *   tries, skipped }, { type: 'prereq', item, skill, label, right, source }. Events for an attempt that is out of
 *   scope (or unknown) change nothing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./engine.js'), function () { return require('./pictures-config.js'); });
  } else {
    root.StepCheckClicked = factory(root.StepCheck, function () { return root.StepCheckPicturesConfig; });
  }
}(typeof self !== 'undefined' ? self : this, function (S, getConfig) {
  'use strict';

  var VERSION = 1;
  var SHAPES = ['flat', 'flat-x2', 'times-group', 'negative-times-group', 'minus-group'];
  // written forms that are another skill (products of letters, powers of a product): not like-terms problems
  var ODD_NOTES = ['letter-times-letter', 'number-times-number', 'power-of-product', 'number-power', 'letter-times-group'];
  // English, for the teacher view only
  var SHAPE_WORDS = { flat: 'no parentheses', 'flat-x2': 'x² terms', 'times-group': 'a number times parentheses',
    'negative-times-group': 'a negative number times parentheses', 'minus-group': 'a minus before parentheses' };
  var HELP_WORDS = { 'hint-1': 'hint 1', 'hint-2': 'hint 2', 'hint-3': 'the example', 'hint-4': 'the guided step', 'hint-5': 'the full solution', example: 'an example (See an example)',
    'next-4': 'an example (What\'s next? level 4)', card: 'a picture card', 'card-demo': 'the flip',
    explore: 'the explore panel', 'pictures-wrote': 'lines written with the pictures', sample: 'sample work', worked: 'a worked example',
    partial: 'line 1 done for them', flagged: 'a flagged line' };
  var STAGE_WORDS = { worked: 'Watch', partial: 'Finish', fresh: 'On your own' };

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
  function configOf(over) {
    var base = getConfig() || {}, all = merged(isPlain(base) ? base : {}, isPlain(over) ? over : {});
    return isPlain(all.clicked) ? all.clicked : {};
  }

  // -------------------------------------------------------------- which problems count, and their kind
  function inScope(text, opts) {
    var cfg = configOf(opts && isPlain(opts.config) ? opts.config : null), maxPower = (cfg.scope || {}).maxPower == null ? 2 : cfg.scope.maxPower;
    var A = S.analyzeProblem(String(text || ''));
    if (!A.ok) return { ok: false, reason: 'problem' };
    if (A.kind !== 'expr' || A.verb !== 'simplify') return { ok: false, reason: 'not-simplify' };
    var T = S.terms(A.body);
    if (!T.ok || T.kind !== 'expr') return { ok: false, reason: 'unreadable' };
    if (T.variables.length !== 1) return { ok: false, reason: 'letters' };
    var sd = T.sides[0], i, k, x2 = false;
    for (i = 0; i < sd.terms.length; i++) {
      var t = sd.terms[i];
      if (t.value.d !== 1 || t.coef.d !== 1 || t.written !== 'integer') return { ok: false, reason: 'not-whole' };
      if (t.power > maxPower) return { ok: false, reason: 'power' };
      for (k = 0; k < ODD_NOTES.length; k++) if (has(t.notes, ODD_NOTES[k])) return { ok: false, reason: 'written-form' };
      if (t.power === 2) x2 = true;
    }
    for (i = 0; i < sd.groups.length; i++) if (sd.groups[i].multiplier.d !== 1 || sd.groups[i].factor.d !== 1) return { ok: false, reason: 'not-whole' };
    var groups = sd.groups.filter(function (g) { return g.factor.n !== 1; }), shape;
    if (find(groups, function (g) { return g.factor.n === -1; })) shape = 'minus-group';
    else if (find(groups, function (g) { return g.factor.n < 0; })) shape = 'negative-times-group';
    else if (groups.length) shape = 'times-group';
    else shape = x2 ? 'flat-x2' : 'flat';
    // a body told apart from others by a number made from its normalized text (the text itself is not kept)
    return { ok: true, shape: shape, sig: hash(T.normalized.replace(/\s+/g, '')) };
  }

  // -------------------------------------------------------------- the record
  function init(opts) {
    var over = opts && isPlain(opts.config) ? clone(opts.config) : null;
    return { v: VERSION, over: over, cfg: configOf(over), attempts: [], why: [], asks: 0, prereqs: [] };
  }
  function attemptOf(st, id) { return find(st.attempts, function (a) { return a.id === id; }); }
  function onStart(st, ev) {
    if (attemptOf(st, ev.id)) return;
    var s = inScope(ev.text, { config: st.over });
    if (!s.ok) return;
    var problem = ev.problem === 'custom' || ev.problem === 'path' ? ev.problem : String(ev.problem || 'custom');
    // a practice problem keeps its own skills; a typed or made one gets the skills of its kind
    var skills = isArray(ev.skills) && ev.skills.length ? ev.skills.slice() : ((st.cfg.shapeSkills || {})[s.shape] || []).slice();
    // a Finish problem is help when a line was done for the student (its 'none' problems are the student's own lines)
    var help = ev.stage === 'worked' ? ['worked'] : ev.stage === 'partial' && ev.prefilled !== false ? ['partial'] : [];
    st.attempts.push({ id: ev.id, n: st.attempts.length + 1, problem: problem, sig: s.sig, shape: s.shape, skills: skills, source: ev.source === 'path' ? 'path' : 'page',
      level: ev.level == null ? null : ev.level, stage: ev.stage || null, help: help, checks: 0, flagged: 0, finished: false });
  }
  function step(state, ev) {
    var st = state ? clone(state) : init(), a;
    ev = ev || {};
    if (ev.type === 'start') onStart(st, ev);
    else if (ev.type === 'help') { a = attemptOf(st, ev.id); if (a && ev.kind && !has(a.help, ev.kind)) a.help.push(String(ev.kind)); }
    else if (ev.type === 'check') { a = attemptOf(st, ev.id); if (a) { a.checks++; if (ev.flagged) { a.flagged++; if (!has(a.help, 'flagged')) a.help.push('flagged'); } } }
    else if (ev.type === 'finish') { a = attemptOf(st, ev.id); if (a) a.finished = true; }   // final once seen, like the page's own "finished"
    else if (ev.type === 'whyAsked') st.asks++;
    else if (ev.type === 'why') st.why.push({ source: ev.source || 'page', right: !!ev.right, tries: Number(ev.tries) || 0, skipped: !!ev.skipped });
    else if (ev.type === 'prereq') st.prereqs.push({ item: String(ev.item || ''), skill: ev.skill || null, label: String(ev.label || ''), right: !!ev.right, source: ev.source || 'explore' });
    return { state: st };
  }

  // -------------------------------------------------------------- the summary
  function counted(cfg, a) { var kinds = isArray(cfg.helpKinds) ? cfg.helpKinds : []; return a.help.filter(function (k) { return has(kinds, k); }); }
  // an attempt counts when it was finished with no help, and no earlier attempt at the same problem had help
  // (clicked.sameProblemAfterHelp 'not'): a problem seen worked, or done with help, doesn't count when done again
  function judged(st) {
    var cfg = st.cfg, helpedSigs = [];
    return st.attempts.map(function (a) {
      var help = counted(cfg, a), earlier = has(helpedSigs, a.sig) && cfg.sameProblemAfterHelp !== 'counts';
      var result = a.stage === 'worked' ? 'worked example' : !a.finished ? 'not finished' : help.length ? 'finished with help' : earlier ? 'finished without help, but seen with help earlier' : 'finished without help';
      if (help.length) helpedSigs.push(a.sig);
      return { a: a, help: help, counts: a.finished && !help.length && !earlier && a.stage !== 'worked', result: result };
    });
  }
  function explanation(st) {
    var cfg = st.cfg, X = cfg.explanation || {};
    var good = find(st.why, function (w) { return !w.skipped && w.right && (X.counts === 'right' || w.tries === 1); });
    return { counts: !!good, good: good, source: good ? good.source : null, rows: st.why };
  }
  function whyWords(st) {
    var e = explanation(st), last = st.why.length ? st.why[st.why.length - 1] : null, src = function (w) { return w.source === 'explore' ? 'explore panel' : 'after a problem'; };
    if (e.counts) return 'right on try ' + e.good.tries + ' (' + src(e.good) + ')';
    if (!last) return 'not asked yet';
    if (last.skipped) return 'skipped';
    return last.right ? 'right on try ' + last.tries + ' (' + src(last) + '; counts only on try 1)' : 'reason shown after ' + last.tries + ' tries (' + src(last) + ')';
  }
  // should the page ask the why question after attempt id's finish? Only after a finish without help that counts,
  // while no explanation counts yet and the visit has asks left
  function whyDue(state, id) {
    var st = state, X = st.cfg.explanation || {};
    if (X.ask === false || st.asks >= (X.maxAsks == null ? 2 : X.maxAsks) || explanation(st).counts) return false;
    var j = find(judged(st), function (x) { return x.a.id === id; });
    return !!(j && j.counts);
  }
  function summary(state, opts) {
    var st = state, cfg = st.cfg, V = cfg.varied || {}, need = cfg.need, prereqMap = (opts && isPlain(opts.prereqs)) ? opts.prereqs : {};
    // a problem only opened (a topic tab picks its first problem by itself) with no check, no counted help and not a
    // Watch problem is not a try: no row and no "not finished" (review finding 12-8); the rows are numbered as shown
    var js = judged(st).filter(function (x) { return x.a.checks > 0 || x.a.finished || x.help.length || x.a.stage === 'worked'; }), sigs = [], shapes = [];
    js.forEach(function (x) { if (x.counts && !has(sigs, x.a.sig)) { sigs.push(x.a.sig); if (!has(shapes, x.a.shape)) shapes.push(x.a.shape); } });
    var must = isArray(V.mustInclude) ? V.mustInclude : [], distinct = V.distinctShapes == null ? 2 : V.distinctShapes;
    var part1 = sigs.length >= need && shapes.length >= distinct && must.every(function (m) { return has(shapes, m); });
    var part2 = explanation(st).counts, parts = (part1 ? 1 : 0) + (part2 ? 1 : 0);
    var rows = js.map(function (x, i) {
      var a = x.a;
      return { n: i + 1, problem: a.problem, where: a.source === 'path' ? 'Level ' + (a.level + 1) + ' ' + (STAGE_WORDS[a.stage] || '') : 'practice', kind: SHAPE_WORDS[a.shape], skills: a.skills.slice(),
        result: x.result, help: x.help.length ? x.help.map(function (k) { return HELP_WORDS[k] || k; }).join(', ') : (a.flagged ? 'none (fixed ' + a.flagged + (a.flagged === 1 ? ' flagged check' : ' flagged checks') + ' alone)' : 'none') };
    });
    // by skill: the skills practiced, each with its prerequisite skills under it (quick checks by skill id)
    var bySkill = [], listed = [];
    function counts(id) {
      var c = { without: 0, withHelp: 0, notFinished: 0 };
      js.forEach(function (x) {
        if (!has(x.a.skills, id) || x.a.stage === 'worked') return;
        if (x.counts) c.without++; else if (x.a.finished) c.withHelp++; else c.notFinished++;
      });
      return c;
    }
    function checks(id) {
      var list = st.prereqs.filter(function (p) { return p.skill === id; });
      return list.length ? list.map(function (p) { return '“' + p.label + '”: ' + (p.right ? 'right' : 'not yet'); }).join('; ') : 'none';
    }
    js.forEach(function (x) {
      x.a.skills.forEach(function (id) {
        if (has(listed, id)) return;
        listed.push(id);
        var c = counts(id);
        bySkill.push({ skill: id, depth: 0, without: c.without, withHelp: c.withHelp, notFinished: c.notFinished, checks: checks(id) });
        (prereqMap[id] || []).forEach(function (pid) {
          var pc = counts(pid), practiced = pc.without + pc.withHelp + pc.notFinished > 0;
          bySkill.push({ skill: pid, depth: 1, under: id, practiced: practiced, without: pc.without, withHelp: pc.withHelp, notFinished: pc.notFinished, checks: checks(pid) });
        });
      });
    });
    // quick checks about a skill no problem practiced
    st.prereqs.forEach(function (p) {
      if (p.skill && !find(bySkill, function (b) { return b.skill === p.skill; })) bySkill.push({ skill: p.skill, depth: 0, without: 0, withHelp: 0, notFinished: 0, checks: checks(p.skill), practiced: false });
    });
    var status = parts + ' of 3 parts this visit. Without help: ' + sigs.length + ' of ' + need + ' varied problems' +
      (shapes.length ? ' (kinds: ' + shapes.map(function (s) { return SHAPE_WORDS[s]; }).join('; ') + ')' : '') +
      (sigs.length >= need && !part1 ? '; needs ' + distinct + ' kinds' + (must.length ? ' including ' + must.map(function (s) { return SHAPE_WORDS[s]; }).join(', ') : '') : '') + '.';
    return {
      status: status, parts: parts, part1: part1, part2: part2, withoutHelp: sigs.length, shapes: shapes,
      why: 'Why terms go together: ' + whyWords(st) + '. Picking a reason shows recognizing it, not explaining it in their own words.',
      laterDay: 'Later-day check: the teacher’s, on paper, from the "Recheck on paper another day" list of “Card for your teacher” (the app does not remember students between visits).',
      rows: rows, bySkill: bySkill,
      notes: ['Outside the practice tab, a line that needs another look brings hint 1 by itself, so only a clean finish counts as without help there.',
        'Kept in this page only; nothing here is stored or sent.']
    };
  }

  return {
    version: VERSION,
    init: init,
    inScope: inScope,
    step: step,
    whyDue: whyDue,
    summary: summary,
    configOf: configOf,
    shapes: SHAPES.slice(),
    shapeWords: SHAPE_WORDS
  };
}));
