/*
 * Algebra Step Checker: the warm-up link's pick (Classroom-ready version 1, cluster K26 "The next day", resolved §4).
 * Pure: no DOM, storage, clock or network. UMD (Node require / window.StepCheckWarmup), plain ES5. The teacher page
 * (src/teacher.js) calls it on the private dashboard only; it picks by plain rules, never through the AI.
 *
 *   pick(input) -> { slips, choices, skill, why, picks, left }
 *     input.mistakes     the last practice day's class-wide counts: { mistakeId: problems where it came up }
 *     input.attempts     that day's problems started (finished + not finished)
 *     input.day          that day's problem ids (the bank ids counted that day)
 *     input.used         { id: true } for every problem counted in the last 7 days (never picked again)
 *     input.set          the set the dashboard link carries (never picked)
 *     input.problems     { id: [name, topic, main skill, level, story 0/1, guessable 0/1, 1 when it is arithmetic only and
 *                        counts for no skill (`warmOnly`, step A2)] } (the teacher page's data)
 *     input.order        every problem id in the bank's order
 *     input.mistakeSkills { mistakeId: home skill }
 *     input.skill        the skill the teacher picked in "Warm up on" (else the top slip's home skill)
 *     input.min          a slip counts when it came up in at least this many problems (the server's slipMin; 3)
 *     input.count        problems in the warm-up (3); input.maxLevel the hardest level used (2)
 *   slips: the named slips (never "other") that came up in at least min problems, most first, each with its home skill;
 *   choices: their home skills, then the main skills of that day's bank problems (each once, only skills with problems);
 *   why: 'slip' (the top slip's home skill), 'picked' (the teacher's pick) or 'none' (no slip reached min, nothing picked);
 *   picks: up to count problems of the skill, easiest first (level, plain before a story, the bank's order), at levels
 *   1 to maxLevel, not counted in the last 7 days, not in the set, never one a guess can answer, never one
 *   that counts for no skill (practice only); left: how many there were.
 * Ids and counts only. Nothing about a student.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckWarmup = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = { min: 3, count: 3, maxLevel: 2 };

  // a skill's problems in the order a student meets them (the picker's graded list): level, plain before a story, bank order
  function skillList(problems, order, skill) {
    var out = [], i;
    for (i = 0; i < order.length; i++) { var p = problems[order[i]]; if (p && p[2] === skill) out.push({ id: order[i], i: i, p: p }); }
    out.sort(function (a, b) { return a.p[3] - b.p[3] || a.p[4] - b.p[4] || a.i - b.i; });
    return out.map(function (x) { return x.id; });
  }

  function pick(input) {
    input = input || {};
    var min = input.min > 0 ? input.min : DEFAULTS.min, count = input.count > 0 ? input.count : DEFAULTS.count;
    var maxLevel = input.maxLevel > 0 ? input.maxLevel : DEFAULTS.maxLevel;
    var problems = input.problems || {}, order = input.order || [], homes = input.mistakeSkills || {};
    var mistakes = input.mistakes || {}, used = input.used || {}, inSet = {}, i;
    (input.set || []).forEach(function (id) { inSet[id] = true; });
    var has = function (sk) { return !!sk && skillList(problems, order, sk).length > 0; };
    var slips = Object.keys(mistakes).filter(function (id) { return id !== 'other' && mistakes[id] >= min; })
      .sort(function (a, b) { return mistakes[b] - mistakes[a] || (a < b ? -1 : a > b ? 1 : 0); })
      .map(function (id) { return { id: id, n: mistakes[id], skill: homes[id] || null }; });
    var choices = [];
    var addChoice = function (sk) { if (sk && choices.indexOf(sk) < 0 && has(sk)) choices.push(sk); };
    slips.forEach(function (s) { addChoice(s.skill); });
    (input.day || []).forEach(function (id) { var p = problems[id]; if (p) addChoice(p[2]); });
    var skill = null, why = 'none';
    if (input.skill && choices.indexOf(input.skill) >= 0) { skill = input.skill; why = 'picked'; }
    else {
      for (i = 0; i < slips.length; i++) if (slips[i].skill && has(slips[i].skill)) { skill = slips[i].skill; why = 'slip'; break; }
    }
    var fresh = skill ? skillList(problems, order, skill).filter(function (id) {
      var p = problems[id];
      return p[3] <= maxLevel && !p[5] && !p[6] && !used[id] && !inSet[id];
    }) : [];
    return { slips: slips, choices: choices, skill: skill, why: why, picks: fresh.slice(0, count), left: fresh.length, min: min, count: count, maxLevel: maxLevel };
  }

  return { pick: pick, skillList: skillList, DEFAULTS: DEFAULTS };
}));
