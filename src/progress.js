/*
 * Algebra Step Checker: progress on the skill tree for one visit (T2).
 *  - catalog(skills, problems, typedIds, opts): what the rules need from the map, once: each skill's prerequisites,
 *    its built-in practice problems (main skill first) and whether it can be finished now. A skill that can't is
 *    "coming soon" and never blocks the skills after it: they need only what is under it.
 *  - init(): an empty record. step(cat, state, ev, opts) -> the next record (the one given is never changed). Events:
 *      { type: 'solved', key, skills, help: [{ kind, asked }], today }   a problem finished (every line checks out)
 *      { type: 'flagged', key, skills }                                  a check flagged a line
 *      { type: 'help', key, skills, kind, asked }                        some help came up
 *      { type: 'explained', skills, words, today }                       a step explained in the student's own words
 *      { type: 'unlock', id } / { type: 'relock', id }                   the tutor opens a locked skill, or undoes it
 *      { type: 'unlock-check', id }                                       the unlock check passed (part 2, section 6)
 *      { type: 'mark-done', id, source, today }                          the check-up (T3)
 *      { type: 'restore', id, doneOn, freshOn }                          a save code (T4)
 *      { type: 'stumble', id, flagged }                                   a mistake of this skill's kind (small steps, 1e)
 *    After each event every skill that is open and meets the done rule becomes done (a done skill opens others,
 *    which may meet it already). A done skill never goes back.
 *  - status(cat, state, id, today): 'done' | 'refresh' | 'locked' | 'working' | 'open' | 'soon'.
 *  - view(cat, state, id, today): the status plus what the page shows (problems solved with no help, the need, the
 *    explanation, the skills still to do under a locked one, the help used).
 *  - tutor(cat, state, today): gaps (skills not done where help was needed or lines were flagged) and unlocks.
 * Keeps skill ids, problem keys (a practice id or a hash of a typed problem), counts and dates only: never problem
 * text, work or explanations. No DOM, storage, clock or network: the page passes today's date ('2026-10-26').
 * The rules: the `progress` section of src/tree-config.js. UMD (window.StepCheckProgress). Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'));
  else root.StepCheckProgress = factory(root.StepCheckTreeConfig);
}(typeof self !== 'undefined' ? self : this, function (CONFIG) {
  'use strict';

  function isObj(x) { return x && typeof x === 'object' && !(x instanceof Array); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over || {}) {
      if (Object.prototype.hasOwnProperty.call(over, k)) out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }
  function rules(opts) { return merge(CONFIG.progress, (opts && opts.config) || {}); }
  function has(list, x) { return list.indexOf(x) >= 0; }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function days(from, to) {
    var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(from || ''), b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(to || '');
    if (!a || !b) return 0;
    return Math.round((Date.UTC(+b[1], b[2] - 1, +b[3]) - Date.UTC(+a[1], a[2] - 1, +a[3])) / 86400000);
  }

  function catalog(skills, problems, typedIds, opts) {
    var R = rules(opts), cat = { ids: [], byId: {} }, i;
    for (i = 0; i < skills.length; i++) {
      cat.ids.push(skills[i].id);
      cat.byId[skills[i].id] = { id: skills[i].id, prerequisites: (skills[i].prerequisites || []).slice(), main: [], also: [] };
    }
    for (i = 0; i < (problems || []).length; i++) {
      var p = problems[i], sk = p.skills || [];
      for (var j = 0; j < sk.length; j++) if (cat.byId[sk[j]]) cat.byId[sk[j]][j ? 'also' : 'main'].push(p.id);
    }
    for (i = 0; i < cat.ids.length; i++) {
      var c = cat.byId[cat.ids[i]], n = c.main.length + c.also.length;
      c.problems = c.main.concat(c.also);
      c.typed = has(typedIds || [], c.id);
      c.canFinish = n >= R.canFinish.problems || (c.typed && n >= R.canFinish.withTyped);
    }
    return cat;
  }

  function init() { return { skills: {} }; }
  function rec(state, id) {
    return state.skills[id] || (state.skills[id] = { clean: [], helped: [], flagged: 0, help: {}, explained: false, done: false, doneOn: null, freshOn: null, source: null, unlocked: false, stale: false });
  }

  // A prerequisite is met when it is done, or when it is coming soon and everything under it is met.
  function met(cat, state, id, memo) {
    var r = state.skills[id], c = cat.byId[id];
    if (r && r.done) return true;
    if (!c || c.canFinish) return false;
    memo = memo || {};
    if (Object.prototype.hasOwnProperty.call(memo, id)) return memo[id];
    memo[id] = false;   // the map has no loops (scripts/check-skills.js); this only stops one from running forever
    var ok = true;
    for (var i = 0; i < c.prerequisites.length && ok; i++) ok = met(cat, state, c.prerequisites[i], memo);
    return (memo[id] = ok);
  }
  function missing(cat, state, id) {
    var c = cat.byId[id], out = [];
    if (!c) return out;
    for (var i = 0; i < c.prerequisites.length; i++) if (!met(cat, state, c.prerequisites[i])) out.push(c.prerequisites[i]);
    return out;
  }
  function isOpen(cat, state, id) {
    var r = state.skills[id];
    return !!(r && r.unlocked) || missing(cat, state, id).length === 0;
  }
  function meetsRule(R, r) {
    return r.clean.length >= R.done.problems && (!R.done.explanation.need || r.explained);
  }
  function countsAsHelp(R, h) {
    return has(R.done.help, h.kind) && (h.asked || R.done.autoHelpCounts);
  }
  function credited(R, cat, skills) {
    var list = (skills || []).filter(function (id) { return !!cat.byId[id]; });
    return R.done.credit === 'main' ? list.slice(0, 1) : list;
  }
  function settle(R, cat, state, today) {
    var changed = true;
    while (changed) {
      changed = false;
      for (var i = 0; i < cat.ids.length; i++) {
        var id = cat.ids[i], r = state.skills[id];
        if (!r || r.done || !cat.byId[id].canFinish || !meetsRule(R, r) || !isOpen(cat, state, id)) continue;
        r.done = true; r.doneOn = today || null; r.freshOn = today || null; r.source = 'practice';
        changed = true;
      }
    }
  }

  function step(cat, state, ev, opts) {
    var R = rules(opts), next = copy(state || init()), i;
    if (!ev || !ev.type) return next;
    var ids = credited(R, cat, ev.skills);
    if (ev.type === 'solved') {
      var helped = (ev.help || []).some(function (h) { return countsAsHelp(R, h); });
      for (i = 0; i < ids.length; i++) {
        var r = rec(next, ids[i]), key = String(ev.key || '');
        if (!key) continue;
        if (helped) { if (!has(r.helped, key)) r.helped.push(key); }
        else if (!has(r.clean, key)) r.clean.push(key);
        if (!helped && r.done && ev.today) r.freshOn = ev.today;   // solving it again keeps a done skill fresh
        if (!helped && r.done) r.stale = false;                     // and clears a "ready for a refresh" from a slip
      }
    } else if (ev.type === 'flagged') {
      for (i = 0; i < ids.length; i++) rec(next, ids[i]).flagged++;
    } else if (ev.type === 'help') {
      if (countsAsHelp(R, ev)) for (i = 0; i < ids.length; i++) { var hr = rec(next, ids[i]); hr.help[ev.kind] = (hr.help[ev.kind] || 0) + 1; }
    } else if (ev.type === 'explained') {
      var words = typeof ev.words === 'number' ? ev.words : 0;
      if (words >= R.done.explanation.minWords) for (i = 0; i < ids.length; i++) rec(next, ids[i]).explained = true;
    } else if (ev.type === 'unlock' && cat.byId[ev.id]) {
      var u = rec(next, ev.id); u.unlocked = true; u.unlockedBy = 'tutor';
    } else if (ev.type === 'unlock-check' && cat.byId[ev.id]) {
      var uc = rec(next, ev.id); uc.unlocked = true; uc.unlockedBy = 'check';
    } else if (ev.type === 'relock' && next.skills[ev.id]) {
      next.skills[ev.id].unlocked = false; next.skills[ev.id].unlockedBy = null;
    } else if (ev.type === 'restore' && cat.byId[ev.id]) {
      // from a save code (T4): done, with the dates it carries; a skill already done keeps the fresher date
      var rr = rec(next, ev.id);
      if (!rr.done) { rr.done = true; rr.doneOn = ev.doneOn || ev.today || null; rr.freshOn = ev.freshOn || ev.today || null; rr.source = 'code'; }
      else if (ev.freshOn && (!rr.freshOn || ev.freshOn > rr.freshOn)) rr.freshOn = ev.freshOn;
    } else if (ev.type === 'mark-done' && cat.byId[ev.id]) {
      var m = rec(next, ev.id);
      if (!m.done) { m.done = true; m.doneOn = ev.today || null; m.freshOn = ev.today || null; m.source = ev.source || 'tutor'; }
    } else if (ev.type === 'stumble' && cat.byId[ev.id]) {
      // a mistake of this skill's kind (small steps, part 1): a done skill stays done and glows "ready for a refresh"
      // until it is solved again with no help; a skill not done yet counts it as a flagged line ("working on it")
      var sm = rec(next, ev.id);
      if (sm.done) sm.stale = true; else if (!ev.flagged) sm.flagged++;   // ev.flagged: this check's flagged event already counted it
    }
    settle(R, cat, next, ev.today);
    return next;
  }

  function helpCount(r) { var n = 0; for (var k in r.help) if (Object.prototype.hasOwnProperty.call(r.help, k)) n += r.help[k]; return n; }
  function status(cat, state, id, today, opts) {
    var R = rules(opts), r = state.skills[id], c = cat.byId[id];
    if (!c) return null;
    if (r && r.done) return r.stale || (today && r.freshOn && days(r.freshOn, today) >= R.refresh.days) ? 'refresh' : 'done';
    if (!c.canFinish) return 'soon';
    if (!isOpen(cat, state, id)) return 'locked';
    if (r && (r.flagged >= R.working.flagged || helpCount(r) + r.helped.length >= R.working.help)) return 'working';
    return 'open';
  }
  function view(cat, state, id, today, opts) {
    var R = rules(opts), r = state.skills[id] || rec(init(), id), c = cat.byId[id];
    if (!c) return null;
    return { id: id, status: status(cat, state, id, today, opts), clean: r.clean.length, need: R.done.problems, explained: r.explained,
      needExplanation: !!R.done.explanation.need, missing: missing(cat, state, id), unlocked: r.unlocked, unlockedBy: r.unlockedBy || null, source: r.source, doneOn: r.doneOn,
      helped: r.helped.length, flagged: r.flagged, help: copy(r.help), problems: c.problems.slice(), canFinish: c.canFinish };
  }
  function tutor(cat, state, today, opts) {
    var gaps = [], unlocked = [], done = [];
    for (var i = 0; i < cat.ids.length; i++) {
      var id = cat.ids[i], r = state.skills[id];
      if (!r) continue;
      if (r.unlocked) unlocked.push(id);
      if (r.done) done.push(id);
      else if (r.flagged || r.helped.length || helpCount(r)) gaps.push({ id: id, flagged: r.flagged, helped: r.helped.length, clean: r.clean.length, help: copy(r.help), status: status(cat, state, id, today, opts) });
    }
    gaps.sort(function (a, b) { return (b.helped + b.flagged + helpCount(b)) - (a.helped + a.flagged + helpCount(a)); });
    return { gaps: gaps, unlocked: unlocked, done: done };
  }

  // What a save code keeps (T4): the done skills and how fresh each one is. Nothing else from the record.
  function snapshot(cat, state) {
    var done = [], fresh = {};
    for (var i = 0; i < cat.ids.length; i++) {
      var r = state.skills[cat.ids[i]];
      if (r && r.done) { done.push(cat.ids[i]); if (r.freshOn) fresh[cat.ids[i]] = r.freshOn; }
    }
    return { done: done, fresh: fresh };
  }

  return { catalog: catalog, init: init, step: step, status: status, view: view, tutor: tutor, snapshot: snapshot, config: CONFIG.progress };
}));
