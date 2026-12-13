/*
 * Teacher links (build step 5): a link a teacher shares opens the Practice tab on a short set of problems. No account,
 * no class list and nothing stored: the set is in the address and the page works it out again on every visit.
 *   ?skill=lin-distribute            the problems of a skill (problems whose main skill it is), up to maxSkills skills: ?skill=a,b
 *   ?standard=AI-A.REI.3             the problems of the skills tagged with that NYS Algebra I standard ("A.REI.3",
 *                                    "a-rei.3" and "AI-A.REI.3" are the same standard), up to maxSkills standards
 *   ?set=lin-1,lin-4,expr-2          these problems, in this order, up to maxSet
 * When a link has more than one of them, the first in the order set, skill, standard is used.
 * parse(search) reads the address's query; resolve(link, { problems, skills, config }) gives the problem ids; nothing
 * else. The numbers are the links section of src/steps-config.js. UMD (window.StepCheckLinks), plain ES5, no DOM,
 * storage, clock or network. Tested by test/links.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckLinks = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = { maxProblems: 10, maxSet: 12, maxSkills: 3, maxChars: 400 };
  var KINDS = ['set', 'skill', 'standard'];

  function cfg(c) {
    var o = {}, k;
    for (k in DEFAULTS) if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) o[k] = c && typeof c[k] === 'number' ? c[k] : DEFAULTS[k];
    return o;
  }
  function param(search, name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(search || '');
    if (!m) return null;
    try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return null; }
  }
  function split(v, max) {
    var out = [];
    String(v).split(/[,;\s]+/).forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
    return out.slice(0, max);
  }

  // A standard as data/skills.json writes it: AI-A.REI.3, AI-A.SSE.1a. Accepts "A.REI.3", "a-rei.3", "AI A.REI.3".
  // '' when it does not look like one.
  function standardKey(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase();
    s = s.replace(/^AI[-.]?/, '');
    s = s.replace(/^([A-Z])[-.]/, '$1.');
    var m = /^([A-Z])\.([A-Z]{1,4})\.(\d{1,2})([A-Z]?)$/.exec(s);
    if (!m) return '';
    return 'AI-' + m[1] + '.' + m[2] + '.' + m[3] + m[4].toLowerCase();
  }

  // { kind: 'set' | 'skill' | 'standard', values: [...] } or null when the address has none of them
  function parse(search, config) {
    var c = cfg(config);
    for (var i = 0; i < KINDS.length; i++) {
      var v = param(search, KINDS[i]);
      if (v == null) continue;
      v = String(v).slice(0, c.maxChars);
      var max = KINDS[i] === 'set' ? c.maxSet : c.maxSkills;
      return { kind: KINDS[i], values: split(v, max) };
    }
    return null;
  }

  // a skill's problems: the hand-written ones first, then the generated pool, each in the bank's order
  function ownProblems(problems, id) {
    var hand = [], pool = [];
    problems.forEach(function (p) { if (p.skills && p.skills[0] === id) (p.pool ? pool : hand).push(p.id); });
    return hand.concat(pool);
  }
  // one from each list in turn, until max
  function interleave(lists, max) {
    var out = [], i = 0, any = true;
    while (out.length < max && any) {
      any = false;
      for (var k = 0; k < lists.length && out.length < max; k++) {
        if (i < lists[k].length) { any = true; if (out.indexOf(lists[k][i]) < 0) out.push(lists[k][i]); }
      }
      i++;
    }
    return out;
  }

  // { kind, ids, skills, standards, unknown }: ids are problem ids of data.problems in the order to work them; skills
  // the skill ids the link named (or a standard's skills); unknown the values the page could not use
  function resolve(link, data, config) {
    var c = cfg(config || (data && data.config));
    var problems = (data && data.problems) || [], skills = (data && data.skills) || [];
    var out = { kind: link ? link.kind : null, ids: [], skills: [], standards: [], unknown: [] };
    if (!link) return out;
    var byId = {};
    problems.forEach(function (p) { byId[p.id] = p; });
    var skillIds = {};
    skills.forEach(function (s) { skillIds[s.id] = s; });
    if (link.kind === 'set') {
      link.values.forEach(function (v) { if (byId[v]) { if (out.ids.indexOf(v) < 0) out.ids.push(v); } else out.unknown.push(v); });
      out.ids = out.ids.slice(0, c.maxSet);
      out.ids.forEach(function (id) { var s = byId[id].skills && byId[id].skills[0]; if (s && out.skills.indexOf(s) < 0) out.skills.push(s); });
      return out;
    }
    if (link.kind === 'skill') {
      link.values.forEach(function (v) { if (skillIds[v]) out.skills.push(v); else out.unknown.push(v); });
    } else if (link.kind === 'standard') {
      link.values.forEach(function (v) {
        var key = standardKey(v), found = false;
        if (key) skills.forEach(function (s) { if ((s.standards || []).indexOf(key) >= 0) { found = true; if (out.skills.indexOf(s.id) < 0) out.skills.push(s.id); } });
        if (found) out.standards.push(key); else out.unknown.push(v);
      });
    }
    out.ids = interleave(out.skills.map(function (id) { return ownProblems(problems, id); }), c.maxProblems);
    return out;
  }

  return { parse: parse, resolve: resolve, standardKey: standardKey, defaults: DEFAULTS };
});
