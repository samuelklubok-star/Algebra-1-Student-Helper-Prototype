/*
 * Algebra Step Checker: worked examples (small steps, part 1, section 4).
 *
 * The examples live in data/examples.json (on the page as window.StepCheckExamplesData) and, for the skills it does not
 * cover, the generated data/examples-pool.json (window.StepCheckExamplesPool, part 2): three per skill (easy,
 * typical, harder), every step a line with its move (data/moves.json) and a short why in English and Spanish, a story
 * for the word ones. This module picks the example to show for a student's problem and skills:
 *   fits(ex, P, opts)   the example checks out for this student: the engine finishes its steps (StepCheck.verifyExample;
 *                       an example marked check: 'second' has letters the engine can't read and is checked by
 *                       test/examples.js instead), it is not the student's problem or one of the problems in
 *                       opts.exclude (its practice set), and every word of it passes the answer-leak guard
 *   pick(skills, P, opts)  the first skill (in order) with examples that fit; { skill, items (the fitting ones, easy to
 *                       harder), at (the index of the preferred level, 'typical' unless opts.level) }, or null
 *   preferSkill(skills, problemSkill, prereqsOf)  the order to try: the problem's own skill first when the slip's home
 *                       skill (skills[0]) is a prerequisite of it, direct or through the map; else the order given
 *   esProblem(text)     the problem's words in Spanish (the verb and "for x =")
 * UMD like src/engine.js: Node require / window.StepCheckExamples. Plain ES5, no DOM, clock, storage or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), function () { return require('../data/examples.json'); }, function () { try { return require('../data/examples-pool.json'); } catch (e) { return null; } });
  else root.StepCheckExamples = factory(root.StepCheck, function () { return root.StepCheckExamplesData; }, function () { return root.StepCheckExamplesPool || null; });
}(typeof self !== 'undefined' ? self : this, function (S, getData, getPool) {
  'use strict';

  var VERSION = 1;
  var LEVELS = ['easy', 'typical', 'harder'];
  var VERBS = [
    [/^Solve\b/i, 'Resuelve'], [/^Simplify\b/i, 'Simplifica'], [/^Evaluate\b/i, 'Evalúa'], [/^Factor\b/i, 'Factoriza'],
    [/^Expand\b/i, 'Desarrolla'], [/^Combine\b/i, 'Combina'], [/^Distribute\b/i, 'Distribuye'],
    // Part 3, extension 1: a statement to write from a story (sys-create-ineq's examples)
    [/^Write an inequality\b/i, 'Escribe una desigualdad'], [/^Write an equation\b/i, 'Escribe una ecuación']
  ];

  // the hand-written examples (data/examples.json) first, then the generated pool (data/examples-pool.json, part 2) for
  // the skills the hand-written file does not cover; a skill in both keeps the hand-written three
  function data() {
    var d = typeof getData === 'function' ? getData() : null, p = typeof getPool === 'function' ? getPool() : null, out = { skills: {}, dropped: [] }, k;
    if (d && d.skills) { for (k in d.skills) if (Object.prototype.hasOwnProperty.call(d.skills, k)) out.skills[k] = d.skills[k]; out.dropped = (d.dropped || []).slice(); }
    if (p && p.skills) {
      for (k in p.skills) if (Object.prototype.hasOwnProperty.call(p.skills, k) && !out.skills[k]) out.skills[k] = p.skills[k];
      (p.dropped || []).forEach(function (x) { if (!out.skills[x.skill] && !out.dropped.some(function (y) { return y.skill === x.skill; })) out.dropped.push(x); });
    }
    return out;
  }
  function forSkill(id) { var list = data().skills[id]; return list ? list.slice() : []; }
  function skillsWithExamples() { return Object.keys(data().skills); }
  function dropped() { return (data().dropped || []).slice(); }
  function lines(ex) { return (ex.steps || []).map(function (st) { return st.line; }); }
  function esProblem(text) {
    var out = String(text);
    for (var i = 0; i < VERBS.length; i++) if (VERBS[i][0].test(out)) { out = out.replace(VERBS[i][0], VERBS[i][1]); break; }
    return out.replace(/\bfor\s+([a-z])\s*=/i, 'para $1 =').replace(/\bwhen\s+([a-z])\s*=/i, 'cuando $1 =').replace(/\bfor\s+([a-z])\s*$/i, 'para $1');
  }
  // the problem as the example shows it in one language: an example that carries its Spanish words (problemEs, an
  // expression from words) shows them; any other gets its verb translated
  function problemIn(ex, lang) { return lang === 'es' ? (ex.problemEs || esProblem(ex.problem)) : ex.problem; }
  // every word an example shows, in one language: the problem, the story, each line and each why
  function wordsOf(ex, lang) {
    var out = [problemIn(ex, lang)];
    if (ex.story) out.push(lang === 'es' && ex.storyEs ? ex.storyEs : ex.story);
    (ex.steps || []).forEach(function (st) { out.push(st.line); out.push(lang === 'es' && st.whyEs ? st.whyEs : st.why); });
    return out;
  }
  function norm(s) { try { return S.normalize(String(s || '')).replace(/\s+/g, ''); } catch (e) { return String(s || '').replace(/\s+/g, ''); } }
  function body(text) { return String(text || '').replace(/^\s*[A-Za-zÁÉÍÓÚáéíóúñ]+\s*/, ''); }
  // fits(ex, P, opts): { ok } or { ok: false, reason }
  //   P: the student's problem (StepCheck.analyzeProblem); opts.exclude: problem texts the example must not be (its
  //   practice set); opts.leak: the leak guard's options (a story's model); opts.lang: which words to guard ('en' or 'es';
  //   both when not given)
  function fits(ex, P, opts) {
    opts = opts || {};
    if (!ex || !ex.problem || !ex.steps || !ex.steps.length) return { ok: false, reason: 'empty' };
    var mine = norm(body(ex.problem)), i;
    if (P && P.ok && mine === norm(P.body || body(P.raw))) return { ok: false, reason: 'same-problem' };
    var ex2 = opts.exclude || [];
    for (i = 0; i < ex2.length; i++) if (norm(body(ex2[i])) === mine) return { ok: false, reason: 'in-practice-set' };
    if (ex.check !== 'second') {
      var v;
      try { v = S.verifyExample(ex.problem, lines(ex), P && P.ok ? P : null); } catch (e) { v = { ok: false, reason: 'error' }; }
      if (!v.ok) return { ok: false, reason: v.reason };
    } else if (P && P.ok) {
      return { ok: false, reason: 'letters' };   // an example with letters only for a problem the engine reads the same way: none yet
    }
    if (P && P.ok) {
      var langs = opts.lang ? [opts.lang] : ['en', 'es'];
      for (var k = 0; k < langs.length; k++) {
        var ws = wordsOf(ex, langs[k]);
        for (i = 0; i < ws.length; i++) {
          var leak = null;
          try { leak = S.leakCheck(ws[i], P, opts.leak); } catch (e2) { leak = null; }
          if (leak) return { ok: false, reason: 'leak', word: ws[i] };
        }
      }
    }
    return { ok: true };
  }
  function levelIndex(level) { var i = LEVELS.indexOf(level); return i < 0 ? 1 : i; }
  // pick(skills, P, opts): the examples of the first skill (in order) that has any fitting this student
  function pick(skills, P, opts) {
    opts = opts || {};
    var list = (skills || []).slice(), i;
    for (i = 0; i < list.length; i++) {
      var items = forSkill(list[i]).map(function (ex) { return { ex: ex, fit: fits(ex, P, opts) }; }).filter(function (x) { return x.fit.ok; }).map(function (x) { return x.ex; });
      if (!items.length) continue;
      items.sort(function (a, b) { return levelIndex(a.level) - levelIndex(b.level); });
      var want = levelIndex(opts.level || 'typical'), at = 0, best = 99;
      items.forEach(function (ex, j) { var d = Math.abs(levelIndex(ex.level) - want); if (d < best) { best = d; at = j; } });
      return { skill: list[i], items: items, at: at };
    }
    return null;
  }
  // under(id, top, prereqsOf): id is a prerequisite of top, directly or through the map (prereqsOf: skill id -> its
  // direct prerequisites, window.StepCheckSkillPrereqs on the page); a skill is never under itself
  function under(id, top, prereqsOf) {
    var seen = {}, stack = [top], cur, ps, i;
    while (stack.length) {
      cur = stack.pop();
      ps = (prereqsOf && prereqsOf[cur]) || [];
      for (i = 0; i < ps.length; i++) {
        if (ps[i] === id) return true;
        if (!seen[ps[i]]) { seen[ps[i]] = true; stack.push(ps[i]); }
      }
    }
    return false;
  }
  // preferSkill(skills, problemSkill, prereqsOf): the order pick() tries the skills in. skills is the page's order (the
  // slip's home skill first, then the problem's); when that home skill is a prerequisite of the problem's own skill
  // (direct or through the map), the problem's skill moves to the front, so a slip on a foundation step of a multi-step
  // problem gets a multi-step example when one fits; otherwise the order is kept. pick() still falls through to the
  // rest when the problem's skill has no fitting example.
  function preferSkill(skills, problemSkill, prereqsOf) {
    var list = (skills || []).filter(function (x) { return !!x; });
    if (!problemSkill || !list.length || list[0] === problemSkill || !under(list[0], problemSkill, prereqsOf)) return list;
    return [problemSkill].concat(list.filter(function (x) { return x !== problemSkill; }));
  }

  return {
    version: VERSION,
    levels: LEVELS.slice(),
    forSkill: forSkill,
    skillsWithExamples: skillsWithExamples,
    dropped: dropped,
    lines: lines,
    esProblem: esProblem,
    problemIn: problemIn,
    wordsOf: wordsOf,
    fits: fits,
    pick: pick,
    preferSkill: preferSkill
  };
}));
