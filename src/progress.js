/*
 * Algebra Step Checker: progress on the skill tree for one visit (T2).
 *  - catalog(skills, problems, typedIds, opts): what the rules need from the map, once: each skill's prerequisites,
 *    its built-in practice problems (main skill first; `warm` names the warm-ups among them, problems marked warmOnly,
 *    which count toward nothing) and whether it can be finished now. A skill that can't is
 *    "coming soon" and never blocks the skills after it: they need only what is under it.
 *  - init(): an empty record. step(cat, state, ev, opts) -> the next record (the one given is never changed). Events:
 *      { type: 'solved', key, skills, used, help: [{ kind, asked }], today, mixed, firstMove, interpret, guess, answerOnly }
 *                                                                        a problem finished (every line checks out); mixed: true
 *                                                                        from the mixed set of "Which move comes first?";
 *                                                                        firstMove: 'distribute' | 'combine' | 'both-sides' | ...
 *                                                                        (src/which.js firstMoveOf), for the varied rule
 *                                                                        interpret: { firstTry, words } on a meaning question
 *                                                                        (Part 4, item 14): its skill counts it only when both
 *                                                                        guess: { firstTry } on a problem a guess can answer
 *                                                                        (Part 4 review, `guess`): counts only when firstTry;
 *                                                                        back: true when the page asked a missed question
 *                                                                        again (step C1: guessable() below)
 *                                                                        warmOnly: true on a warm-up problem (step A2: its
 *                                                                        text is arithmetic, not the skill's own question;
 *                                                                        the problem's flag, which this module never sees):
 *                                                                        a solve, a try and an explanation after it count
 *                                                                        toward nothing (the order of tries and a flagged
 *                                                                        line are kept)
 *      { type: 'work-shown', key, and a solve's fields }                 a problem solved with the answer only, checked again
 *                                                                        with work (build step 2). Since step C1 the answer
 *                                                                        alone is practice (progress.answerOnlyCounts false:
 *                                                                        its key goes to `helped` and `answerOnly`), and this
 *                                                                        event counts it as the solve it is now; with the
 *                                                                        switch on it only takes the key off `answerOnly`
 *      { type: 'used', key, used, help, mixed, firstMove, prevMove, interpret, guess }
 *                                                                        the step skills of a problem solved earlier (credit 'used'),
 *                                                                        sent late because the page held them while naming the
 *                                                                        skills was offered: counted as that solve was (the same
 *                                                                        help and fields; varied against prevMove, the first move
 *                                                                        of the problem solved before it, when given); the last
 *                                                                        move and the order of tries stay
 *      { type: 'attempt', key, skills }                                  the first check of a problem (the spacing rule, the guard)
 *      { type: 'flagged', key, skills, guess, back }                     a check flagged a line; guess: true on a problem a
 *                                                                        guess can answer (a first pick that missed)
 *      { type: 'help', key, skills, kind, asked }                        some help came up
 *      { type: 'explained', skills, used, words, named, today }          the done rule's explanation: named: true, a step (or
 *                                                                        the whole problem) named on the tree as the checker
 *                                                                        saw it (step C1); without it, words written in the
 *                                                                        free-text box, which count only with the switch
 *                                                                        done.explanation.written
 *      { type: 'unlock', id } / { type: 'relock', id }                   the tutor opens a locked skill, or undoes it
 *      { type: 'unlock-check', id }                                       the unlock check passed (part 2, section 6)
 *      { type: 'mark-done', id, source, today }                          the check-up (T3)
 *      { type: 'restore', id, doneOn, freshOn, again }                   a save code (T4); again: true, done on one day only
 *                                                                        (step C2: `again` below)
 *      { type: 'stumble', id, flagged }                                   a mistake of this skill's kind (small steps, 1e)
 *      { type: 'reviewed', id, ok, today }                                a review question on a done skill (src/review.js):
 *                                                                        ok: fresh today, "ready for a refresh" cleared (and
 *                                                                        on a later day the solve that finishes it for good);
 *                                                                        not ok: "ready for a refresh"; nothing else changes
 *      { type: 'named', id, result, scope, key, step, picked, move, seen } a step ('step') or the whole problem ('problem')
 *                                                                        named on the tree (Part B; src/steps.js compareSkills):
 *                                                                        result 'match' | 'close' | 'different' | 'notsure' on
 *                                                                        node id; once per key and step; with the switch
 *                                                                        progress.identifyCountsAsExplained (on since step
 *                                                                        C1), a step's match counts as a step explained
 *    Credit (progress.done.credit): 'used' (the default) counts a solve, and an explanation, for the skills the problem
 *    lists and the step skills the event carries (`used`: the skills of the steps src/steps.js skillsUsed was sure of on
 *    the student's own lines); 'all' for the listed skills only; 'main' for the first. Attempts, flagged checks and help
 *    stay with the listed skills (the step skills are known only once the work is finished).
 *    After each event every skill that is open and meets the done rule becomes done (a done skill opens others,
 *    which may meet it already). A done skill never goes back.
 *    The done rule (Algebra 1 plan, Part 2, item 4a): `problems` different problems solved with no help and with work,
 *    one step named on the tree (a skill whose problems never offer naming needs none), and of those solves at least `varied.need` varied (from the mixed set, or a first move unlike the first
 *    move of the problem solved just before it, any skill, both known) and at least `spaced.need` spaced (after
 *    `spaced.others` or more problems of other skills since the last try of this skill: its latest check of any of its
 *    problems before this sitting); one solve may be both. The wheel-spinning guard marks a skill `stuck` (never a
 *    status, never a lockout) after `stuck.attempts` problems tried since its last clean solve, or `stuck.fullSolutions`
 *    problems whose full solution was shown since then; a clean solve clears it. suggest(cat, state, id) -> { prereq, sibling } for a stuck skill: the nearest
 *    prerequisite not done and one other open skill of the same unit.
 *    A later day (step C2, progress.done.laterDay): a skill that meets the rule is done at once (it opens the skills after
 *    it, and it never goes back) and keeps `again`: true until one more solve with no help, or a right answer in the
 *    "Quick review", on a day after the day it was done. Until then its status is 'today' on that day ("Done today. Check
 *    again another day.") and 'refresh' from the next day on. A skill the check-up, the unlock check or the tutor marked
 *    done, or a version 1 save code brought back, has no `again`. With laterDay false nothing ever has it: the rule as it was.
 *  - status(cat, state, id, today): 'done' | 'today' | 'refresh' | 'locked' | 'working' | 'open' | 'soon'.
 *  - isDone(status): true for the three statuses of a done skill ('done', 'today', 'refresh').
 *  - view(cat, state, id, today): the status plus what the page shows (problems solved with no help, the need, the
 *    explanation, the skills still to do under a locked one, the help used, the varied and spaced counts, stuck; again: a
 *    solve on a later day is still to come; againNow: and today is a later day).
 *  - guessable(cat, state, id, { seen }): the miss rule (step C1, item 2) of a skill whose every counting problem a guess
 *    can answer, or null: its first tries in order (`firsts`: a problem key, right or missed, and its place among the
 *    tries; memory only), how many of the last `window` were right, the questions left, and the missed ones that may be
 *    asked again. The save code never carries it: a loaded code starts the window empty.
 *  - tutor(cat, state, today): gaps (skills not done where help was needed or lines were flagged) and unlocks.
 *  - handoff(cat, state, extra, { today, config }): the teacher hand-off card by tree node (Part 2, item 1), plain data.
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

  // guess: how many of its counting problems (warm-ups left out) a guess can answer (diagnostic.guessKinds, by the
  // problem's stored `kind`); names: how many the page offers naming on (not a kind of done.explanation.noNaming; none
  // with opts.naming false: a page with naming switched off never asks for it)
  function catalog(skills, problems, typedIds, opts) {
    var R = rules(opts), cat = { ids: [], byId: {} }, i, noNaming = (R.done.explanation || {}).noNaming || [], guessKinds = (CONFIG.diagnostic || {}).guessKinds || [];
    var naming = !(opts && opts.naming === false);
    for (i = 0; i < skills.length; i++) {
      cat.ids.push(skills[i].id);
      cat.byId[skills[i].id] = { id: skills[i].id, unit: skills[i].unit || '', prerequisites: (skills[i].prerequisites || []).slice(), main: [], also: [], warm: {}, guess: 0, names: 0 };
    }
    for (i = 0; i < (problems || []).length; i++) {
      var p = problems[i], sk = p.skills || [];
      for (var j = 0; j < sk.length; j++) {
        var cj = cat.byId[sk[j]];
        if (!cj) continue;
        cj[j ? 'also' : 'main'].push(p.id);
        if (p.warmOnly === true) { cj.warm[p.id] = true; continue; }
        if (has(guessKinds, p.kind)) cj.guess++;
        if (naming && !has(noNaming, p.kind)) cj.names++;
      }
    }
    for (i = 0; i < cat.ids.length; i++) {
      var c = cat.byId[cat.ids[i]], n = c.main.length + c.also.length - Object.keys(c.warm).length;   // a warm-up never helps a skill to be finished
      c.problems = c.main.concat(c.also);
      c.typed = has(typedIds || [], c.id);
      c.count = n;
      c.canFinish = n >= R.canFinish.problems || (c.typed && n >= R.canFinish.withTyped);
    }
    return cat;
  }

  // lastMove: the first move of the last problem solved (any skill, helped or clean; null when it had none); recent: the
  // tries this visit in order, each { key, skills } (ids only), one entry per sitting (the checks of one problem in a
  // row), for the spacing rule (Part 2, item 4a)
  function init() { return { skills: {}, lastMove: null, recent: [] }; }
  function rec(state, id) {
    return state.skills[id] || (state.skills[id] = { clean: [], helped: [], flagged: 0, help: {}, explained: false, done: false, doneOn: null, freshOn: null, source: null, unlocked: false, stale: false,
      varied: 0, spaced: 0, attempts: [], fulls: [], stuck: false });
  }
  // older records (before item 4a) get the new fields when they are read. attempts: the problems tried since the last
  // clean solve; fulls: the problems whose full solution (hint 5) was asked since then (keys, once each)
  function fill(r) {
    if (typeof r.varied !== 'number') r.varied = 0;
    if (typeof r.spaced !== 'number') r.spaced = 0;
    if (!(r.attempts instanceof Array)) r.attempts = [];
    if (!(r.fulls instanceof Array)) r.fulls = [];
    if (typeof r.stuck !== 'boolean') r.stuck = false;
    return r;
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
  function needOf(part) { return part && typeof part.need === 'number' ? part.need : 0; }
  // a meaning-question skill (Part 4, item 14): its own done rule, `interpret.firstTryRight` first-try-right solves
  function interpretSkill(R, id) { return !!(R.interpret && R.interpret.skills instanceof Array && has(R.interpret.skills, id)); }
  // The miss rule (step C1, item 2), or null for a skill it does not cover: { need, window, misses }. A meaning-question
  // skill has the numbers of progress.interpret; a skill whose every counting problem is another guessable kind keeps
  // needing done.problems, with at most interpret.wordMisses missed among them.
  function rowRule(R, cat, id) {
    var I = R.interpret || {}, c = cat.byId[id], misses = typeof I.wordMisses === 'number' ? I.wordMisses : 0;
    if (!c || !(I.window > 0)) return null;
    if (interpretSkill(R, id)) return { need: I.firstTryRight, window: Math.max(I.window, I.firstTryRight), misses: typeof I.misses === 'number' ? I.misses : 0 };
    if (!(c.count > 0 && c.guess === c.count) || (R.guess && R.guess.firstTry === false)) return null;
    return { need: R.done.problems, window: R.done.problems + misses, misses: misses };
  }
  // where the student stands: the last first tries, back to the one that would be a miss too many (or to the window's
  // start): how many were right, and how many missed. need - right more right tries finish it, so the count on the page
  // says what is left to do (a miss in a rule with no misses starts it again)
  function rowNow(W, r) {
    var list = r.firsts || [], out = { right: 0, missed: 0 };
    for (var i = list.length - 1; i >= 0 && out.right + out.missed < W.window; i--) {
      if (!list[i].ok && out.missed >= W.misses) break;
      if (list[i].ok) out.right++; else out.missed++;
    }
    return out;
  }
  function rowMet(W, r) { var n = rowNow(W, r); return n.right >= W.need && n.missed <= W.misses; }
  // a skill with both kinds of problem and none that offers naming needs at least guess.worked solves a guess can't give
  // (r.picked: the counted solves of guessable problems); where naming is offered, the named step asks for real work
  function workedNeed(R, cat, id) {
    var c = cat.byId[id];
    return c && c.guess > 0 && c.guess < c.count && c.names === 0 && R.guess && R.guess.firstTry !== false && typeof R.guess.worked === 'number' && !interpretSkill(R, id) ? R.guess.worked : 0;
  }
  function workedCount(r) { var pk = r.picked || []; return r.clean.filter(function (k) { return !has(pk, k); }).length; }
  // a skill whose problems never offer naming needs no explanation (step C1, item 3). With the free-text box counting
  // (done.explanation.written, the older rule) every skill needs one, as before.
  function needsExplaining(R, cat, id) {
    var c = cat.byId[id];
    return !!R.done.explanation.need && !interpretSkill(R, id) && (R.done.explanation.written === true || (R.identifyCountsAsExplained === true && !!c && c.names > 0));
  }
  function meetsRule(R, cat, r, id) {
    fill(r);
    var W = rowRule(R, cat, id);
    if (W && !r.row) return false;   // (kept once it was met: a miss after it takes nothing away)
    if (interpretSkill(R, id)) return !!W || r.clean.length >= R.interpret.firstTryRight;
    return r.clean.length >= R.done.problems && (!needsExplaining(R, cat, id) || r.explained) &&
      r.varied >= needOf(R.done.varied) && r.spaced >= needOf(R.done.spaced) && workedCount(r) >= workedNeed(R, cat, id);
  }
  // how many problems of other keys were tried since a first try (its place in state.recent)
  function othersSince(state, x) {
    var list = state.recent || [], n = 0;
    for (var i = x.at; i < list.length; i++) if (list[i].key !== x.key) n++;
    return n;
  }
  function comeBackRule(R) { var C = (R.interpret || {}).comeBack || {}; return { after: typeof C.after === 'number' ? C.after : 0, most: typeof C.most === 'number' ? C.most : 0 }; }
  // the questions asked a second time so far (each key at most twice in `firsts`)
  function cameBack(r) {
    var seen = {}, n = 0;
    (r.firsts || []).forEach(function (x) { if (seen[x.key]) n++; seen[x.key] = true; });
    return n;
  }
  // may this missed question be asked again: missed once, not asked again yet, fewer than `most` asked again so far, and
  // `after` other problems tried since. (That every question was used is the page's part: guessable().)
  function mayAskAgain(R, state, r, key) {
    var C = comeBackRule(R), mine = (r.firsts || []).filter(function (x) { return x.key === key; });
    return mine.length === 1 && !mine[0].ok && cameBack(r) < C.most && othersSince(state, mine[0]) >= C.after;
  }
  // a first try of a question, kept once per question (and once more when it came back): false when a right try can't
  // count, because the question's first try was a miss
  function noteFirst(R, cat, state, id, key, ok, back) {
    var W = rowRule(R, cat, id), r = rec(state, id), mine;
    if (!W || !key) return true;
    if (!(r.firsts instanceof Array)) r.firsts = [];
    mine = r.firsts.filter(function (x) { return x.key === key; });
    if (mine.length && !(back && mayAskAgain(R, state, r, key))) return mine[mine.length - 1].ok;
    r.firsts.push({ key: key, ok: ok, at: (state.recent || []).length });
    if (ok && rowMet(W, r)) r.row = true;
    return ok;
  }
  // The miss rule as the page reads it, or null: need, n (rowNow's right; need once it was met), met, tries, total and
  // left (the counting questions, and those not used yet this visit; seen: keys the page never serves again, like a
  // question whose worked lines were shown), tried (the questions whose first try is in), back (the missed questions that may be asked again now, oldest
  // first), wait (with none yet: how many other problems until the next one, else null) and over (every question was
  // used, none can come back this visit).
  function guessable(cat, state, id, opts) {
    var R = rules(opts), W = rowRule(R, cat, id), c = cat.byId[id], seen = (opts && opts.seen) || {};
    if (!W) return null;
    state = state || init();
    var r = fill(copy(state.skills[id] || rec(init(), id))), firsts = r.firsts || [], C = comeBackRule(R);
    var used = function (k) { return !!seen[k] || has(r.clean, k) || has(r.helped, k) || firsts.some(function (x) { return x.key === k; }); };
    var left = c.problems.filter(function (k) { return !c.warm[k] && !used(k); });
    var out = { need: W.need, n: r.row ? W.need : Math.min(W.need, rowNow(W, r).right), met: !!r.row, tries: firsts.length, total: c.count, left: left.length, tried: firsts.map(function (x) { return x.key; }), back: [], wait: null, over: false };
    if (left.length || r.done || r.row) return out;
    firsts.forEach(function (x, i) {
      if (x.ok || !has(c.problems, x.key) || seen[x.key] || firsts.some(function (y, j) { return j !== i && y.key === x.key; }) || cameBack(r) >= C.most) return;
      var more = C.after - othersSince(state, x);
      if (more <= 0) out.back.push(x.key);
      else if (out.wait === null || more < out.wait) out.wait = more;
    });
    if (out.back.length) out.wait = null;
    out.over = !out.back.length && out.wait === null;
    return out;
  }
  // "answer only" while it does not count (progress.answerOnlyCounts false): the problems of a skill whose answer alone
  // was written, not solved with work since. They are in `helped` (practice), and the teacher's card names them apart.
  function onlyAnswers(r) { return (r.answerOnly || []).filter(function (k) { return !has(r.clean, k); }); }
  function withHelp(r) { var ao = onlyAnswers(r); return r.helped.filter(function (k) { return !has(ao, k); }); }
  // The tries this visit, in order (ids only): the attempt, flagged and solved events of one problem in a row are one
  // sitting, one entry; a problem checked again after other problems is a new entry at the end, so "the last try of
  // the skill" is its latest check of any of its problems. spacedCount says how many problems came between the last
  // earlier try of `id` and this sitting (-1 when this is the first try of the skill).
  // A sitting's entry gains the skills a later event of it credits (the step skills of credit 'used'; with 'all' or
  // 'main' every event of a problem credits the same skills, so nothing changes).
  function noteTried(state, key, ids) {
    if (!key) return;
    if (!(state.recent instanceof Array)) state.recent = [];
    var last = state.recent[state.recent.length - 1], i;
    if (last && last.key === key) { for (i = 0; i < ids.length; i++) if (!has(last.skills, ids[i])) last.skills.push(ids[i]); return; }
    state.recent.push({ key: key, skills: ids.slice() });
  }
  // the latest sitting of `key` gains `ids` (a 'used' event: the step skills of a problem solved earlier)
  function noteTriedLate(state, key, ids) {
    var list = state.recent instanceof Array ? state.recent : [], at = list.length - 1, i;
    while (at >= 0 && list[at].key !== key) at--;
    if (at < 0) return;
    for (i = 0; i < ids.length; i++) if (!has(list[at].skills, ids[i])) list[at].skills.push(ids[i]);
  }
  // late: the sitting is the latest one of `key`, not only the last one (a 'used' event)
  function spacedCount(state, key, id, late) {
    var list = state.recent || [], at = list.length - 1, i;
    if (late) while (at >= 0 && list[at].key !== key) at--;
    if (at < 0 || list[at].key !== key) return -1;
    for (i = at - 1; i >= 0; i--) if (has(list[i].skills, id)) return at - i - 1;
    return -1;
  }
  // the wheel-spinning guard: `attempts` problems tried, or `fullSolutions` problems with a full solution, since the last
  // clean solve (both lists start again there); a clean solve clears it (and nothing else does); never on a done skill
  function guard(R, r) {
    fill(r);
    if (r.done) { r.stuck = false; return; }
    var G = R.stuck || {};
    var byTries = typeof G.attempts === 'number' && r.attempts.length >= G.attempts;
    var byFulls = typeof G.fullSolutions === 'number' && r.fulls.length >= G.fullSolutions;
    if (byTries || byFulls) r.stuck = true;
  }
  // the answer alone is taken back: its key leaves the practice list it was put on
  function dropAnswerOnly(r, key) {
    var not = function (x) { return x !== key; };
    r.answerOnly = r.answerOnly.filter(not); r.helped = r.helped.filter(not);
  }
  function countsAsHelp(R, h) {
    return has(R.done.help, h.kind) && (h.asked || R.done.autoHelpCounts);
  }
  // The skills an event counts for (progress.done.credit): 'main' the first skill it lists, 'all' every skill it lists,
  // 'used' every skill it lists and the step skills it carries (ev.used: the skills of the steps src/steps.js skillsUsed
  // was sure of on the student's own lines, never a guess). A 'used' event (the step skills of a problem solved earlier,
  // held while naming the skills was offered) counts for its step skills only, and only under 'used'.
  function known(cat) { return function (id) { return !!cat.byId[id]; }; }
  function credited(R, cat, ev) {
    var list = ev.type === 'used' ? [] : (ev.skills instanceof Array ? ev.skills : []).filter(known(cat)), i;
    if (R.done.credit === 'main') list = list.slice(0, 1);
    if (R.done.credit === 'used' && ev.used instanceof Array) {
      var own = ev.skills instanceof Array ? ev.skills : [];
      for (i = 0; i < ev.used.length; i++) if (cat.byId[ev.used[i]] && !has(list, ev.used[i]) && !(ev.type === 'used' && has(own, ev.used[i]))) list.push(ev.used[i]);
    }
    return list;
  }
  // ---- a later day (step C2). `again` is on a record only while the solve on a later day is still to come, so a record
  // with laterDay off is the record it always was.
  function laterDay(R) { return R.done.laterDay === true; }
  function isAgain(R, r) { return !!r && r.done === true && r.again === true && laterDay(R); }
  // a solve with no help, or a right answer in the "Quick review", on `day`: after the day the skill was done it is the
  // one that finishes it for good
  function solvedAgain(r, day) { if (r.again === true && day && r.doneOn && days(r.doneOn, day) > 0) delete r.again; }
  function settle(R, cat, state, today) {
    var changed = true;
    while (changed) {
      changed = false;
      for (var i = 0; i < cat.ids.length; i++) {
        var id = cat.ids[i], r = state.skills[id];
        if (!r || r.done || !cat.byId[id].canFinish || !meetsRule(R, cat, r, id) || !isOpen(cat, state, id)) continue;
        r.done = true; r.doneOn = today || null; r.freshOn = today || null; r.source = 'practice';
        if (laterDay(R)) r.again = true;   // done today; one more solve on a later day (step C2)
        changed = true;
      }
    }
  }

  function step(cat, state, ev, opts) {
    var R = rules(opts), next = copy(state || init()), i;
    if (!ev || !ev.type) return next;
    var ids = credited(R, cat, ev), evKey = String(ev.key || ''), late = ev.type === 'used', warm = ev.warmOnly === true;
    // step C1, item 1: the answer alone is practice, and the same problem with a step shown counts as a solve then
    var aoPractice = R.answerOnlyCounts !== true, shown = ev.type === 'work-shown' && aoPractice && evKey !== '' && ev.skills instanceof Array;
    if (shown) {   // the answer alone is taken back on every skill it was kept for (a step skill too), then it is counted below
      Object.keys(next.skills).forEach(function (sid) { var s0 = next.skills[sid]; if (s0.answerOnly instanceof Array && has(s0.answerOnly, evKey)) dropAnswerOnly(s0, evKey); });
      noteTriedLate(next, evKey, ids);
    }
    // the problems tried, in order, and each skill's attempts (item 4a: the spacing rule and the guard); a 'used' event
    // adds its step skills to the problem's own sitting (it is not a new try)
    if ((ev.type === 'attempt' || ev.type === 'flagged' || ev.type === 'solved' || late) && evKey) {
      if (late) noteTriedLate(next, evKey, ids); else noteTried(next, evKey, ids);
      // a warm-up's tries never feed the guard: a solve of one could not clear it (step A2)
      for (i = 0; i < ids.length && !warm; i++) { var ar = fill(rec(next, ids[i])); if (!has(ar.attempts, evKey)) ar.attempts.push(evKey); }
    }
    if (ev.type === 'solved' || shown || (late && ids.length)) {
      var helped = (ev.help || []).some(function (h) { return countsAsHelp(R, h); });
      var full = (ev.help || []).some(function (h) { return h && h.kind === 'hint-5'; });
      // the problem before: the last one solved; a 'used' event is counted as its solve was, so it compares with the
      // first move of the problem solved before that solve (ev.prevMove from the page, else lastPrev, kept by key) and
      // leaves the last move as it is
      var move = typeof ev.firstMove === 'string' && ev.firstMove ? ev.firstMove : null, last = next.lastMove || null;
      if (late || shown) last = typeof ev.prevMove === 'string' && ev.prevMove ? ev.prevMove : ev.prevMove === null ? null : next.lastPrev && next.lastPrev.key === evKey ? next.lastPrev.prev : null;
      // a problem a guess can answer (Part 4 review): only a solve whose first check that picked was right counts; a later
      // right answer counts toward nothing (not clean, not help, the guard and the counts untouched), for every skill
      var guessOff = !!(R.guess && R.guess.firstTry !== false && ev.guess && ev.guess.firstTry !== true);
      // (a warm-up problem, step A2, counts the same way: toward nothing)
      for (i = 0; i < ids.length && !guessOff && !warm; i++) {
        var r = fill(rec(next, ids[i])), key = evKey;
        if (!key) continue;
        // a meaning question (Part 4, item 14): only a first pick that was the key, with the student's own words after
        // it, counts; any other solve counts toward nothing (not clean, not help, the guard and the counts untouched)
        if (interpretSkill(R, ids[i]) && !(ev.interpret && ev.interpret.firstTry === true && ev.interpret.words === true)) continue;
        // the miss rule (step C1, item 2): this first try is kept; a question whose first try was a miss never counts
        if (!helped && !noteFirst(R, cat, next, ids[i], key, true, !!(ev.guess && ev.guess.back === true))) continue;
        // the answer alone on a problem with steps (step C1, item 1): practice, kept apart for the teacher's card. It is
        // no solve and no failed try, so it neither clears nor feeds the wheel-spinning guard
        if (!helped && aoPractice && ev.answerOnly === true) {
          if (!has(r.clean, key)) {
            if (!has(r.helped, key)) r.helped.push(key);
            if (!(r.answerOnly instanceof Array)) r.answerOnly = [];
            if (!has(r.answerOnly, key)) r.answerOnly.push(key);
          }
          r.attempts = r.attempts.filter(function (x) { return x !== key; });
          continue;
        }
        if (aoPractice && r.answerOnly instanceof Array && has(r.answerOnly, key)) dropAnswerOnly(r, key);   // solved again, with work or with help
        // fullKeys: the problems solved after the level-5 full solution (only made when one comes up): "Which move comes
        // first?" never opens on such a solve (src/which.js unlocked)
        if (full) { if (!(r.fullKeys instanceof Array)) r.fullKeys = []; if (!has(r.fullKeys, key)) r.fullKeys.push(key); }
        if (helped) { if (!has(r.helped, key)) r.helped.push(key); }
        else if (!has(r.clean, key)) {
          r.clean.push(key);
          // varied: from the mixed set, or a first move unlike the one of the problem solved just before (any skill;
          // both known); spaced: `others` or more problems of other skills since the last try of this skill
          if (ev.mixed === true || (move && last && move !== last)) r.varied++;
          var others = R.done.spaced && typeof R.done.spaced.others === 'number' ? R.done.spaced.others : 0;
          if (spacedCount(next, key, ids[i], late || shown) >= others) r.spaced++;
          if (ev.guess && workedNeed(R, cat, ids[i])) { if (!(r.picked instanceof Array)) r.picked = []; r.picked.push(key); }   // a solve a guess can give
        }
        // "answer only" (build step 2): a clean solve whose only line was the answer still counts; the key is kept for
        // the teacher card, and a later clean solve of the same problem with work takes it off
        if (!helped && ev.answerOnly === true) { if (!(r.answerOnly instanceof Array)) r.answerOnly = []; if (!has(r.answerOnly, key)) r.answerOnly.push(key); }
        else if (!helped && r.answerOnly instanceof Array) r.answerOnly = r.answerOnly.filter(function (x) { return x !== key; });
        if (!helped) { r.stuck = false; r.fulls = []; r.attempts = []; }   // a clean solve clears the guard and starts its counts again
        if (!helped && laterDay(R) && ev.today) r.solvedOn = ev.today;   // (the day of the last solve with no help: 'restore' reads it)
        if (!helped && r.done && ev.today) { r.freshOn = ev.today; solvedAgain(r, ev.today); }   // solving it again keeps a done skill fresh, and on a later day finishes it for good
        if (!helped && r.done) r.stale = false;                     // and clears a "ready for a refresh" from a slip
      }
      // a first pick that missed (step C1, item 2): kept for the skills with the miss rule
      if ((guessOff || (ev.interpret && ev.interpret.firstTry !== true)) && !warm) for (i = 0; i < ids.length; i++) noteFirst(R, cat, next, ids[i], evKey, false, !!(ev.guess && ev.guess.back === true));
      if (shown) next.lastMove = move;
      else if (!late) {
        next.lastMove = move;   // the problem before the next one, whatever it was (a problem with no first move too)
        next.lastPrev = evKey ? { key: evKey, prev: last } : null;   // for a 'used' event of this problem (a key and a move word only)
      }
    } else if (ev.type === 'work-shown' && evKey) {
      // the same problem, solved before with the answer line only, checked again with work (build step 2): it is no longer
      // "answer only" on any skill; nothing else in the record moves
      var wk = Object.keys(next.skills);
      for (i = 0; i < wk.length; i++) { var wr = next.skills[wk[i]]; if (wr && wr.answerOnly instanceof Array) wr.answerOnly = wr.answerOnly.filter(function (x) { return x !== evKey; }); }
    } else if (ev.type === 'missed') {
      // the first reason picked for a one-word classification did not fit (step C1, item 2; progress.guess.reason): the
      // miss is kept for the miss rule and nothing else moves (no flagged line, no help, no try of its own)
      for (i = 0; i < ids.length && !warm; i++) noteFirst(R, cat, next, ids[i], evKey, false, ev.back === true);
    } else if (ev.type === 'flagged') {
      for (i = 0; i < ids.length; i++) rec(next, ids[i]).flagged++;
      if (ev.guess === true && !warm) for (i = 0; i < ids.length; i++) noteFirst(R, cat, next, ids[i], evKey, false, ev.back === true);   // a first pick that missed (step C1, item 2)
    } else if (ev.type === 'help') {
      if (countsAsHelp(R, ev)) for (i = 0; i < ids.length; i++) { var hr = rec(next, ids[i]); hr.help[ev.kind] = (hr.help[ev.kind] || 0) + 1; }
      // a full solution counts once per problem (pressing it again on the same problem is the same problem)
      if (ev.kind === 'hint-5' && ev.asked && evKey) for (i = 0; i < ids.length; i++) { var fr = fill(rec(next, ids[i])); if (!has(fr.fulls, evKey)) fr.fulls.push(evKey); }
    } else if (ev.type === 'explained') {
      // step C1, item 3: a step named on the tree is what counts; the student's own words count only with the switch
      var words = typeof ev.words === 'number' ? ev.words : 0;
      var counts = ev.named === true ? R.identifyCountsAsExplained === true : R.done.explanation.written === true && words >= R.done.explanation.minWords;
      if (counts && !warm) for (i = 0; i < ids.length; i++) rec(next, ids[i]).explained = true;
    } else if (ev.type === 'named' && cat.byId[ev.id] && has(NAMED, ev.result)) {
      // naming the skills (Part B): a step (or the whole problem) named on the tree, compared with what the checker saw.
      // The first naming of a step counts (key and step: the same step named again after the feedback is not on the
      // student's own); a different pick keeps the pair (picked skill, the checker's move and skill: ids only)
      var nr = rec(next, ev.id), nkey = ev.key ? String(ev.key) + '|' + (ev.step == null ? 'all' : String(ev.step)) : null;
      if (!nr.named) nr.named = { match: 0, close: 0, different: 0, notsure: 0, keys: [], pairs: [] };
      if (!nkey || !has(nr.named.keys, nkey)) {
        if (nkey) nr.named.keys.push(nkey);
        nr.named[ev.result]++;
        if (ev.result === 'different') nr.named.pairs.push({ picked: typeof ev.picked === 'string' ? ev.picked : null, move: typeof ev.move === 'string' ? ev.move : null, seen: typeof ev.seen === 'string' ? ev.seen : ev.id });
        // the switch (src/tree-config.js progress.identifyCountsAsExplained): a step named as the checker saw it counts like a
        // step explained; off, the done rule is exactly as before
        if (R.identifyCountsAsExplained === true && ev.result === 'match' && ev.scope !== 'problem') nr.explained = true;
      }
    } else if (ev.type === 'unlock' && cat.byId[ev.id]) {
      var u = rec(next, ev.id); u.unlocked = true; u.unlockedBy = 'tutor';
    } else if (ev.type === 'unlock-check' && cat.byId[ev.id]) {
      var uc = rec(next, ev.id); uc.unlocked = true; uc.unlockedBy = 'check';
    } else if (ev.type === 'relock' && next.skills[ev.id]) {
      next.skills[ev.id].unlocked = false; next.skills[ev.id].unlockedBy = null;
    } else if (ev.type === 'restore' && cat.byId[ev.id]) {
      // from a save code (T4): done, with the dates it carries; a skill already done keeps the fresher date
      var rr = rec(next, ev.id);
      var fromDay = ev.doneOn || ev.today || null, still = ev.again === true && laterDay(R);
      if (!rr.done) {
        rr.done = true; rr.doneOn = fromDay; rr.freshOn = ev.freshOn || ev.today || null; rr.source = 'code';
        // (step C2) solved with no help this visit, before the code was typed: that is the later day's solve
        if (still) { rr.again = true; solvedAgain(rr, rr.solvedOn); if (rr.again !== true && rr.solvedOn > rr.freshOn) rr.freshOn = rr.solvedOn; }
      } else {
        if (ev.freshOn && (!rr.freshOn || ev.freshOn > rr.freshOn)) rr.freshOn = ev.freshOn;
        // (step C2) done again this visit and done on an earlier day in the code, or done for good in the code. Two codes
        // are one finish however far apart their days are (a code only says "on its day" or "before it"): the skill still
        // waits for its later day, whichever was typed first, and the earlier day is kept
        var earlier = !!fromDay && !!rr.doneOn && days(fromDay, rr.doneOn) > 0;
        if (rr.again === true && (!still || (earlier && rr.source !== 'code'))) delete rr.again;
        else if (rr.again === true && earlier) rr.doneOn = fromDay;
      }
    } else if (ev.type === 'mark-done' && cat.byId[ev.id]) {
      var m = rec(next, ev.id);
      if (!m.done) { m.done = true; m.doneOn = ev.today || null; m.freshOn = ev.today || null; m.source = ev.source || 'tutor'; }
      else solvedAgain(m, ev.today);   // (step C2) marked done by a check on a later day
    } else if (ev.type === 'stumble' && cat.byId[ev.id]) {
      // a mistake of this skill's kind (small steps, part 1): a done skill stays done and glows "ready for a refresh"
      // until it is solved again with no help; a skill not done yet counts it as a flagged line ("working on it")
      var sm = rec(next, ev.id);
      if (sm.done) sm.stale = true; else if (!ev.flagged) sm.flagged++;   // ev.flagged: this check's flagged event already counted it
    } else if (ev.type === 'reviewed' && cat.byId[ev.id]) {
      // a review question at the start of a session (six improvements, Part 2, item 4; src/review.js), on a done skill
      // only. Right: the skill is fresh today and a "ready for a refresh" is cleared. Not right: "ready for a refresh"
      // (the date it was last fresh stays, so it is due again next time). Done never goes back, and nothing else
      // changes: a review answer is not a solve (no clean solve, no help, no attempt).
      var rv = next.skills[ev.id];
      if (rv && rv.done) {
        if (ev.ok === true) { if (ev.today && (!rv.freshOn || ev.today > rv.freshOn)) rv.freshOn = ev.today; rv.stale = false; solvedAgain(rv, ev.today); }
        else rv.stale = true;
      }
    }
    settle(R, cat, next, ev.today);
    for (i = 0; i < ids.length && !warm; i++) guard(R, rec(next, ids[i]));
    if (ev.id && next.skills[ev.id]) guard(R, next.skills[ev.id]);
    return next;
  }

  // "Named it on your own" (Part B): matches count 1, close picks half
  var NAMED = ['match', 'close', 'different', 'notsure'];
  function namedScore(n) { return n ? n.match + n.close / 2 : 0; }
  function helpCount(r) { var n = 0; for (var k in r.help) if (Object.prototype.hasOwnProperty.call(r.help, k)) n += r.help[k]; return n; }
  function isDone(st) { return st === 'done' || st === 'today' || st === 'refresh'; }
  function status(cat, state, id, today, opts) {
    var R = rules(opts), r = state.skills[id], c = cat.byId[id];
    if (!c) return null;
    // step C2: done on one day only: 'today' on that day, and from the next day on ready for the solve that finishes it
    if (isAgain(R, r)) return r.stale || (today && r.doneOn && days(r.doneOn, today) > 0) ? 'refresh' : 'today';
    if (r && r.done) return r.stale || (today && r.freshOn && days(r.freshOn, today) >= R.refresh.days) ? 'refresh' : 'done';
    if (!c.canFinish) return 'soon';
    if (!isOpen(cat, state, id)) return 'locked';
    if (r && (r.flagged >= R.working.flagged || helpCount(r) + r.helped.length >= R.working.help)) return 'working';
    return 'open';
  }
  function view(cat, state, id, today, opts) {
    var R = rules(opts), r = fill(copy(state.skills[id] || rec(init(), id))), c = cat.byId[id];
    if (!c) return null;
    var inSk = interpretSkill(R, id);   // a meaning-question skill (Part 4, item 14): first-try-right solves with the student's words
    var W = rowRule(R, cat, id);   // the miss rule (step C1, item 2)
    return { id: id, status: status(cat, state, id, today, opts), clean: W ? (r.row ? W.need : Math.min(W.need, rowNow(W, r).right)) : r.clean.length, need: W ? W.need : inSk ? R.interpret.firstTryRight : R.done.problems, explained: r.explained,
      // row: the skill has the miss rule (`clean` is where its first tries stand, rowNow; window: how many of the last
      // ones count, 0 with no rule); solves: every solve that counted this visit;
      // worked / needWorked: of a skill with both kinds of problem, the solves a guess can't give
      row: !!W, window: W ? W.window : 0, solves: r.clean.length, worked: workedCount(r), needWorked: workedNeed(R, cat, id),
      interpret: inSk, needExplanation: needsExplaining(R, cat, id), missing: missing(cat, state, id), unlocked: r.unlocked, unlockedBy: r.unlockedBy || null, source: r.source, doneOn: r.doneOn,
      again: isAgain(R, r), againNow: isAgain(R, r) && !!today && !!r.doneOn && days(r.doneOn, today) > 0,   // a later day (step C2)
      helped: withHelp(r).length, answerOnly: onlyAnswers(r).length, flagged: r.flagged, help: copy(r.help), problems: c.problems.slice(), canFinish: c.canFinish,
      // mastery within a visit (item 4a): the varied and spaced solves against their need, the problems tried and the
      // problems with a full solution since the last clean solve, and the guard
      varied: r.varied, spaced: r.spaced, needVaried: inSk ? 0 : needOf(R.done.varied), needSpaced: inSk ? 0 : needOf(R.done.spaced), attempts: r.attempts.length, fulls: r.fulls.length, stuck: r.stuck === true,
      // naming the skills (Part B): "Named it on your own" this visit (a close pick counts half)
      named: namedScore(r.named) };
  }
  // For a stuck skill (item 4a): the nearest prerequisite not done (its direct prerequisites first, then theirs, the
  // ones that can be finished now), and one other open skill of the same unit to mix in (the most clean solves first,
  // then map order). Either is null when there is none.
  function suggest(cat, state, id, opts) {
    var c = cat.byId[id], out = { prereq: null, sibling: null };
    if (!c) return out;
    state = state || init();
    var level = c.prerequisites.slice(), seen = {}, i, j;
    seen[id] = true;
    while (level.length && !out.prereq) {
      var deeper = [];
      for (i = 0; i < level.length && !out.prereq; i++) {
        var p = level[i], pr = state.skills[p];
        if (seen[p] || !cat.byId[p]) continue;
        seen[p] = true;
        if (!(pr && pr.done) && cat.byId[p].canFinish) out.prereq = p;
        for (j = 0; j < cat.byId[p].prerequisites.length; j++) deeper.push(cat.byId[p].prerequisites[j]);
      }
      level = deeper;
    }
    var best = null, bestClean = -1;
    for (i = 0; i < cat.ids.length; i++) {
      var o = cat.ids[i], os = cat.byId[o];
      if (o === id || o === out.prereq || os.unit !== c.unit || (state.skills[o] && state.skills[o].stuck === true)) continue;
      var st = status(cat, state, o, null, opts);
      if (st !== 'open' && st !== 'working') continue;
      var n = state.skills[o] ? state.skills[o].clean.length : 0;
      if (n > bestClean) { best = o; bestClean = n; }
    }
    out.sibling = best;
    return out;
  }
  function tutor(cat, state, today, opts) {
    var gaps = [], unlocked = [], done = [];
    for (var i = 0; i < cat.ids.length; i++) {
      var id = cat.ids[i], r = state.skills[id];
      if (!r) continue;
      if (r.unlocked) unlocked.push(id);
      if (r.done) done.push(id);
      else if (r.flagged || withHelp(r).length || helpCount(r)) gaps.push({ id: id, flagged: r.flagged, helped: withHelp(r).length, clean: r.clean.length, help: copy(r.help), status: status(cat, state, id, today, opts) });
    }
    gaps.sort(function (a, b) { return (b.helped + b.flagged + helpCount(b)) - (a.helped + a.flagged + helpCount(a)); });
    return { gaps: gaps, unlocked: unlocked, done: done };
  }

  // The teacher hand-off card (Algebra 1 plan, Part 2, item 1): one row per node touched this visit, as plain data.
  //   handoff(cat, state, extra, { today, config }) -> { rows, recheck, totals, checkup, short }
  //   extra (what the page keeps outside the record, ids and counts only):
  //     cameUp:  { nodeId: { mistakeId: { n, alone, home } } }   mistakes that came up while working on the node (home: the
  //              mistake's home skill when it differs from the node)
  //     warmups: [{ skill, mistake, cleared }]                   warm-ups run and whether the spot was fixed after
  //     rapid:   { nodeId: count }                               hint rungs asked less than handoff.rapidHints.seconds after the one before
  //     units:   { skillId: unit }                               each skill's unit (for the prerequisite gap)
  //     checkup: { right, credited, startHere, missed }           the quick check-up's row (step N; checkupRow below)
  //     exit:    { id, ok }                                       the exit question's result ("Today's session"; shortCard below)
  //     recheck: [skillId]                                        skills to put on "Recheck on paper another day" whatever their
  //              record says ("Today's session": its target skill, first seen in the app today or not); ids in the
  //              catalog only, each once, in front of the skills done today
  //     unfinished: [{ skill, mistakes: [ids] }]                  the problems checked this visit and not finished, in the order
  //              the student came to them: the problem's main skill and the mistakes that came up on it, most often first
  //              (Step Q15; shortCard below; a row counts the ones of its skill as `unfinished`, only when there is one)
  //   A row: { id, alone, helped, flagged, mistakes: [{ id, n, alone }], deepest (0..rungs: the deepest hint rung asked),
  //   fulls (full solutions shown), flags: [codes], suggest: code, and on a node named this visit (Part B) named: { match,
  //   close, different, notsure, score, pairs: [{ picked, move, seen }] } }. Flags: 'stuck' (the record's stuck mark, set by the
  //   mastery work of item 3, read defensively), 'same-mistake', 'warm-up-not-cleared', 'rapid-hints', 'prerequisite-gap'.
  //   recheck: the skills done today (doneOn === today) by practice, the check-up or the unlock check (handoff.recheckSources;
  //   never a skill restored from a save code), for the teacher's paper check another day (the app keeps nothing between
  //   visits). totals: distinct problems finished alone and with help (a problem in both counts once, as alone; the rows
  //   too). A node reached only by a stumble (never tried) has no row. Thresholds and the move table: the
  //   `handoff` section of src/tree-config.js (opts.config overrides merge into it). No names, text, work or clock values.
  function handoffRules(opts) { return merge(CONFIG.handoff, (opts && opts.config) || {}); }
  function handoff(cat, state, extra, opts) {
    var H = handoffRules(opts), today = (opts && opts.today) || (extra && extra.today) || null, X = extra || {};
    var cameUp = X.cameUp || {}, warm = X.warmups || [], rapid = X.rapid || {}, units = X.units || {}, guessing = X.guessing || {};
    var rows = [], recheck = [], aloneKeys = [], helpedKeys = [], answerKeys = [], i, k;
    var sources = H.recheckSources instanceof Array ? H.recheckSources : ['practice', 'diagnostic', 'unlock-check'];
    state = state || init();
    // K09: each flag only when the visit shows it; `why` carries what set it (ids and counts only)
    var SM = H.sameMistake || {}, UR = H.unnamedRepeat || {}, PGc = H.prerequisiteGap || {};
    var smSkip = SM.skip instanceof Array ? SM.skip : [], urIds = UR.ids instanceof Array ? UR.ids : [], pgSkip = PGc.skip instanceof Array ? PGc.skip : [];
    function flagsFor(id, r, mistakes) {
      var flags = [], why = {}, resolved = [], j, best = null, unnamed = 0, unnamedOpen = false, bestOpen = false;
      if (r && r.stuck === true) flags.push('stuck');
      for (j = 0; j < mistakes.length; j++) {
        var mj = mistakes[j];
        if (has(urIds, mj.id)) { unnamed += mj.n; if (!mj.cleared) unnamedOpen = true; continue; }
        if (has(smSkip, mj.id)) continue;
        if (typeof SM.times === 'number' && mj.n >= SM.times && (!best || mj.n > best.n)) best = mj;
      }
      if (best) {
        flags.push('same-mistake'); why['same-mistake'] = { id: best.id, n: best.n };
        for (j = 0; j < mistakes.length; j++) if (mistakes[j].n >= SM.times && !has(smSkip, mistakes[j].id) && !has(urIds, mistakes[j].id) && !mistakes[j].cleared) bestOpen = true;
        if (!bestOpen) resolved.push('same-mistake');
      }
      if (typeof UR.times === 'number' && unnamed >= UR.times) {
        flags.push('unnamed-repeat'); why['unnamed-repeat'] = { n: unnamed };
        if (!unnamedOpen) resolved.push('unnamed-repeat');
      }
      for (j = 0; j < warm.length; j++) if (warm[j] && warm[j].skill === id && !warm[j].cleared) { flags.push('warm-up-not-cleared'); break; }
      if ((rapid[id] || 0) >= H.rapidHints.times) { flags.push('rapid-hints'); why['rapid-hints'] = { n: rapid[id] }; }
      if (H.answerGuessing && (guessing[id] || 0) >= H.answerGuessing.times) { flags.push('answer-guessing'); why['answer-guessing'] = { n: guessing[id] }; }
      if (units[id] && units[id] !== PGc.unit) {
        var byHome = {}, homes = [];
        for (j = 0; j < mistakes.length; j++) {
          var home = mistakes[j].home || id;
          if (home === id || units[home] !== PGc.unit || has(pgSkip, mistakes[j].id)) continue;
          if (!byHome[home]) { byHome[home] = { n: 0, alone: 0 }; homes.push(home); }
          byHome[home].n += mistakes[j].n; byHome[home].alone += mistakes[j].alone;
        }
        var gap = homes.filter(function (hm) { return byHome[hm].n >= (typeof PGc.times === 'number' ? PGc.times : 1) && byHome[hm].alone < byHome[hm].n; });
        if (gap.length) { flags.push('prerequisite-gap'); why['prerequisite-gap'] = { skills: gap }; }
      }
      return { flags: flags, why: why, resolved: resolved };
    }
    function suggestFor(flags, mistakes, helped) {
      var M = H.moves || {}, j, m;
      var dflt = H.defaultWhen === 'help-or-slip' && !helped && !mistakes.length ? null : (M['default'] || null);
      for (j = 0; j < (H.order || []).length; j++) {
        var rule = H.order[j];
        if (rule === 'default') return dflt;
        if (!has(flags, rule)) continue;
        if (rule === 'same-mistake') {
          for (m = 0; m < mistakes.length; m++) if (mistakes[m].n >= H.sameMistake.times && !has(smSkip, mistakes[m].id) && M[mistakes[m].id]) return M[mistakes[m].id];
        }
        if (M[rule]) return M[rule];
      }
      return dflt;
    }
    for (i = 0; i < cat.ids.length; i++) {
      var id = cat.ids[i], r = state.skills[id], cu = cameUp[id] || {}, mistakes = [], mids = Object.keys(cu);
      for (k = 0; k < mids.length; k++) {
        var e = cu[mids[k]] || {};
        mistakes.push({ id: mids[k], n: Number(e.n) || 0, alone: Number(e.alone) || 0, home: typeof e.home === 'string' ? e.home : id, cleared: e.cleared === true });
      }
      var helpN = r ? helpCount(r) : 0, deepest = 0, fulls = 0;
      if (r) {
        for (k = 1; k <= H.rungs; k++) if (r.help['hint-' + k]) { deepest = k; if (k === H.rungs) fulls = r.help['hint-' + k]; }
        for (k = 0; k < r.clean.length; k++) if (!has(aloneKeys, r.clean[k])) aloneKeys.push(r.clean[k]);
        // the answer alone (step C1): finished alone, whatever the done rule makes of it, and named apart
        for (k = 0; k < (r.answerOnly || []).length; k++) {
          var aoKey = r.answerOnly[k];
          if (!has(aloneKeys, aoKey)) aloneKeys.push(aoKey);
          if (!has(answerKeys, aoKey)) answerKeys.push(aoKey);
        }
        var helpKeys = withHelp(r);
        for (k = 0; k < helpKeys.length; k++) if (!has(helpedKeys, helpKeys[k])) helpedKeys.push(helpKeys[k]);
        if (r.done && today && r.doneOn === today && has(sources, r.source)) recheck.push(id);
      }
      // a problem solved with help and later solved alone counts once, as alone (the better outcome, never a penalty)
      var helpedOnly = r ? withHelp(r).filter(function (key) { return !has(r.clean, key); }) : [];
      // worked on this visit: a problem tried, solved or helped on it, or a spot that came up on it. A node reached only
      // through a stumble (a slip's home skill, never worked on) gets no row: its mistake shows on the node worked on.
      var worked = !!(r && ((r.attempts && r.attempts.length) || r.clean.length || r.helped.length || helpN || r.stuck === true || r.named));
      var touched = worked || mistakes.length > 0 || (rapid[id] || 0) > 0 || (guessing[id] || 0) > 0;
      if (!touched) continue;
      var F = flagsFor(id, r, mistakes), flags = F.flags, hide = (H.short && H.short.hideFlags instanceof Array) ? H.short.hideFlags : [];
      var helpKinds = {};
      if (r && r.help) for (var hk in r.help) if (Object.prototype.hasOwnProperty.call(r.help, hk) && typeof r.help[hk] === 'number') helpKinds[hk] = r.help[hk];
      rows.push({ id: id, alone: r ? r.clean.length + onlyAnswers(r).length : 0, helped: helpedOnly.length, flagged: r ? r.flagged : 0,
        mistakes: mistakes.map(function (m) { return { id: m.id, n: m.n, alone: m.alone }; }),
        deepest: deepest, fulls: fulls, flags: flags, suggest: suggestFor(flags, mistakes, helpN > 0),
        // K09: the flags the closed card draws (hidden and resolved ones out), the resolved ones, and what set each
        shortFlags: flags.filter(function (f) { return !has(hide, f) && !has(F.resolved, f); }), resolved: F.resolved, why: F.why,
        help: helpKinds, worked: worked });
      // "answer only" (build step 2): of the problems finished alone, how many had only the answer line (only when some did)
      var aoN = r && r.answerOnly instanceof Array ? r.answerOnly.length : 0;
      if (aoN) rows[rows.length - 1].answerOnly = aoN;
      // Step Q15: problems of this skill started and not finished (only when there is one)
      var ufN = (X.unfinished instanceof Array ? X.unfinished : []).filter(function (u) { return u && u.skill === id; }).length;
      if (ufN) rows[rows.length - 1].unfinished = ufN;
      // naming the skills (Part B): "Named it: matched / close / different / not sure", and each different pick as ids
      // (the skill picked, the move and skill the checker saw); only on a node named this visit
      if (r && r.named) rows[rows.length - 1].named = { match: r.named.match, close: r.named.close, different: r.named.different, notsure: r.named.notsure, score: namedScore(r.named), pairs: copy(r.named.pairs) };
    }
    // the rows a teacher should see first: flagged nodes, then the most help and mistakes
    var weight = function (row) { var n = 0; for (var j = 0; j < row.mistakes.length; j++) n += row.mistakes[j].n; return row.flags.length * 100 + row.helped * 3 + n * 2 + row.deepest; };
    rows = rows.map(function (row, idx) { return { row: row, idx: idx }; }).sort(function (a, b) { return (weight(b.row) - weight(a.row)) || (a.idx - b.idx); }).map(function (x) { return x.row; });
    var totals = { alone: aloneKeys.length, helped: helpedKeys.filter(function (key) { return !has(aloneKeys, key); }).length,
      answerOnly: answerKeys.length };   // of the problems finished alone, those with only the answer line (build step 2)
    // extra.recheck ("Today's session": its target skill): in front, so the closed card names it
    var asked = [];
    if (X.recheck instanceof Array) for (i = 0; i < X.recheck.length; i++) if (typeof X.recheck[i] === 'string' && cat.byId[X.recheck[i]] && !has(asked, X.recheck[i])) asked.push(X.recheck[i]);
    // K09: a node with a repeat (cleared or not) goes on the next-day line too, in front of the skills done today
    for (i = 0; i < rows.length; i++) if ((has(rows[i].flags, 'same-mistake') || has(rows[i].flags, 'unnamed-repeat')) && !has(asked, rows[i].id)) asked.push(rows[i].id);
    if (asked.length) recheck = asked.concat(recheck.filter(function (x) { return !has(asked, x); }));
    var checkup = checkupRow(cat, state, X.checkup, H, recheck);
    return { rows: rows, recheck: recheck, totals: totals, checkup: checkup, short: shortCard(cat, H, rows, recheck, totals, checkup, X.exit, X.unfinished) };
  }
  // The closed card (Reviewer 5, point B: "the hand-off card stays short"): the at most five items a teacher reads first,
  // as plain data. The page puts everything else (the rows, the full check-up row, the line to copy) under "Details".
  //   short: { totals, unfinished, exit, focus, repeats, repeatsMore, recheck, recheckMore, items }
  //   1 totals   { alone, helped, answerOnly }: problems finished alone and with help (always shown); answerOnly: of
  //              the alone ones, those whose only line was the answer (build step 2)
  //     unfinished  null, or { n, mistake }: how many problems were started and not finished (extra.unfinished), and the
  //              mistake that came up on the most of them (null when none came up). It is the first line of item 1, over
  //              the totals, so the card keeps to five items (Step Q15). On a tie, the one of the problem worked on last;
  //              an id in short.unfinished.last ("other") only when no other mistake came up.
  //   2 exit     the exit question's result, or null. "Today's session" (src/session.js teacherSummary().exit) passes
  //              extra.exit = { id: the session's target skill, ok: true | false, as first checked } and it comes back
  //              here as { id, ok }; anything else (no id in the catalog, no true / false) is null.
  //   3 focus    the ONE skill that most needs the teacher, or null: the top flagged row { id, source: 'flagged', flags,
  //              move }, or, when no row is flagged, the check-up's first Start here skill { id, source: 'checkup',
  //              reason, from, move } (never one that is only a step up from what the student got right, reason 'above')
  //   4 repeats  [{ id, n, alone }]: mistakes that came up short.repeatMistake.times or more this visit, every skill
  //              together, most often first, at most .show of them (repeatsMore counts the rest; an id in .skip never)
  //   5 recheck  the first short.recheck.show ids of `recheck` (recheckMore counts the rest; always shown, "none yet")
  //   items      how many of the five the closed card shows: totals and recheck always, the others when they hold something
  function unfinishedOf(list, U) {
    var on = {}, order = [], last = U.last instanceof Array ? U.last : [], best = null, n = 0, i;
    if (U.show === false || !(list instanceof Array)) return null;
    for (i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      n++;
      (list[i].mistakes instanceof Array ? list[i].mistakes : []).forEach(function (id, k) {
        if (typeof id !== 'string') return;
        if (!on[id]) { on[id] = { id: id, n: 0 }; order.push(id); }
        on[id].n++; on[id].at = i; on[id].place = k;   // the last problem it came up on, and its place there (0: most often)
      });
    }
    if (!n) return null;
    order.forEach(function (id) {
      var a = on[id];
      if (!best) { best = a; return; }
      var la = has(last, a.id), lb = has(last, best.id);
      if (la !== lb ? lb : a.n !== best.n ? a.n > best.n : a.at !== best.at ? a.at > best.at : a.place < best.place) best = a;
    });
    return { n: n, mistake: best ? best.id : null };
  }
  function shortCard(cat, H, rows, recheck, totals, checkup, exit, unfinished) {
    var S = H.short || {}, RM = S.repeatMistake || {}, RC = S.recheck || {}, skip = RM.skip instanceof Array ? RM.skip : [];
    var cap = function (list, n) { return typeof n === 'number' && n >= 0 ? list.slice(0, n) : list.slice(); };
    var focus = null, byId = {}, order = [], repeats = [], i, j;
    // K09: the focus comes only from the flags the closed card draws; else a repeat the student got past ("Cleared by
    // the end"); else, before any problem was worked this visit, the check-up's starting point (never "Needs you most")
    var flagsOf = function (row) { return row.shortFlags instanceof Array ? row.shortFlags : row.flags; };
    for (i = 0; i < rows.length && !focus; i++) if (flagsOf(rows[i]).length) focus = { id: rows[i].id, source: 'flagged', flags: flagsOf(rows[i]).slice(), move: rows[i].suggest };
    for (i = 0; i < rows.length && !focus; i++) if (rows[i].resolved && rows[i].resolved.length) focus = { id: rows[i].id, source: 'cleared', flags: rows[i].resolved.slice(), move: null };
    var anyWork = false;
    for (i = 0; i < rows.length; i++) if (rows[i].worked) anyWork = true;
    // (step Q9: a starting point one step up from right answers, reason 'above', is no need for the teacher: no focus)
    var st = checkup ? checkup.starting.filter(function (x) { return x.reason !== 'above'; })[0] : null;
    if (!focus && st && !(S.checkupFocus === 'before-work' && anyWork)) {
      focus = { id: st.id, source: 'checkup', reason: st.reason, from: st.from, move: st.move };
    }
    for (i = 0; i < rows.length; i++) for (j = 0; j < rows[i].mistakes.length; j++) {
      var m = rows[i].mistakes[j];
      if (has(skip, m.id)) continue;
      if (!byId[m.id]) { byId[m.id] = { id: m.id, n: 0, alone: 0 }; order.push(m.id); }
      byId[m.id].n += m.n;
      byId[m.id].alone += m.alone;
    }
    for (i = 0; i < order.length; i++) if (typeof RM.times === 'number' && byId[order[i]].n >= RM.times) repeats.push({ item: byId[order[i]], idx: i });
    repeats = repeats.sort(function (a, b) { return (b.item.n - a.item.n) || (a.idx - b.idx); }).map(function (x) { return x.item; });
    var shownRepeats = cap(repeats, RM.show), shownRecheck = cap(recheck, RC.show);
    var ex = exit && typeof exit.id === 'string' && cat.byId[exit.id] && typeof exit.ok === 'boolean' ? { id: exit.id, ok: exit.ok } : null;
    return { totals: { alone: totals.alone, helped: totals.helped, answerOnly: totals.answerOnly || 0 }, unfinished: unfinishedOf(unfinished, S.unfinished || {}), exit: ex, focus: focus,
      repeats: shownRepeats, repeatsMore: repeats.length - shownRepeats.length,
      recheck: shownRecheck, recheckMore: recheck.length - shownRecheck.length,
      items: 2 + (ex ? 1 : 0) + (focus ? 1 : 0) + (shownRepeats.length ? 1 : 0) };
  }
  // The check-up row (step N): what the quick check-up found, kept neutral (the student shows the card). extra.checkup =
  // { right: [ids asked and answered right], credited: [ids credited from them], startHere: [{ id, reason }], missed: [ids
  // asked and missed] } (memory only). -> null, or { checked, credited, starting: [{ id, reason, from, move }], missed,
  // recheck } (missed, step Q9: the ones not done and not a starting point, in the order given; from: the chain skill the
  // reason belongs to, when Start here moved down from it to a prerequisite; else null) where checked and credited keep only
  // skills still done, `move` is the handoff.moves code ('checkup-new', 'checkup-not-sure', 'checkup-above', 'checkup-missed', or
  // 'checkup-missed-under' when a skill under it is also Start here or not done) and recheck lists the check-up's skills
  // among the card's "Recheck on paper another day" (all of them: a check-up credit is checked once).
  function checkupRow(cat, state, C, H, recheck) {
    if (!C || !(C.right || C.credited || C.startHere || C.missed)) return null;
    var M = H.moves || {}, done = function (id) { var r = state.skills[id]; return !!(r && r.done); };
    var starts = (C.startHere || []).filter(function (s) { return s && cat.byId[s.id] && !done(s.id); });
    var startIds = starts.map(function (s) { return s.id; });
    function under(id) {
      var seen = {}, out = [];
      (function down(k) { var c = cat.byId[k]; (c ? c.prerequisites : []).forEach(function (p) { if (!seen[p]) { seen[p] = true; out.push(p); down(p); } }); }(id));
      return out;
    }
    var checked = (C.right || []).filter(done), credited = (C.credited || []).filter(function (id) { return done(id) && !has(checked, id); });
    var missed = (C.missed || []).filter(function (id, i, a) { return cat.byId[id] && a.indexOf(id) === i && !done(id) && !has(startIds, id); });
    return { checked: checked, credited: credited, missed: missed,
      starting: starts.map(function (s) {
        var code = s.reason === 'new' ? 'checkup-new' : s.reason === 'not-sure' ? 'checkup-not-sure' : s.reason === 'above' ? 'checkup-above' : 'checkup-missed';
        if (s.reason === 'missed' && under(s.id).some(function (u) { var c = cat.byId[u]; return has(startIds, u) || (c && c.canFinish && !done(u)); })) code = 'checkup-missed-under';
        return { id: s.id, reason: s.reason, from: s.from && s.from !== s.id ? s.from : null, move: M[code] || M['default'] || null };
      }),
      recheck: recheck.filter(function (id) { return has(checked, id) || has(credited, id); }) };
  }

  // What a save code keeps (T4): the done skills, how fresh each one is and (step C2) which of them still need a solve on
  // a later day (their date is the day they were done, so the code knows whether "later" has come). Nothing else from
  // the record.
  function snapshot(cat, state, opts) {
    var R = rules(opts), done = [], fresh = {}, again = [];
    for (var i = 0; i < cat.ids.length; i++) {
      var r = state.skills[cat.ids[i]];
      if (!r || !r.done) continue;
      done.push(cat.ids[i]);
      if (isAgain(R, r)) { again.push(cat.ids[i]); if (r.doneOn) fresh[cat.ids[i]] = r.doneOn; }
      else if (r.freshOn) fresh[cat.ids[i]] = r.freshOn;
    }
    return { done: done, fresh: fresh, again: again };
  }

  // K08: one order for a skill's problems, used by "Next problem", "Practice this skill" and the core picker. The problems
  // whose MAIN skill is `id`, the ones that count first (a warm-up, `warmOnly`, last: step A2), then by level, then plain before story within a level, then list order. byId: problem id ->
  // problem (the page's bank and pool). problemLevel: the problem's `level`, else 1 / 2 / 3 by its solution's length.
  function problemLevel(p) { if (!p) return 3; if (p.level) return p.level; var n = (p.solution || []).length; return n <= 1 ? 1 : n === 2 ? 2 : 3; }
  function skillOrder(cat, id, byId) {
    var c = cat && cat.byId && cat.byId[id];
    if (!c) return [];
    var rows = [];
    for (var i = 0; i < c.main.length; i++) { var p = byId[c.main[i]]; if (p) rows.push({ id: p.id, warm: p.warmOnly ? 1 : 0, lv: problemLevel(p), story: p.story ? 1 : 0, at: i }); }
    rows.sort(function (a, b) { return a.warm - b.warm || a.lv - b.lv || a.story - b.story || a.at - b.at; });
    var out = [];
    for (i = 0; i < rows.length; i++) out.push(rows[i].id);
    return out;
  }
  // the first problem after currentId in skillOrder not in skip (an object of ids); at the end it wraps to the first one
  // not in skip; null when none is left
  function nextInSkill(cat, id, byId, currentId, skip) {
    var list = skillOrder(cat, id, byId), at = list.indexOf(currentId), n = list.length;
    skip = skip || {};
    for (var k = 1; k <= n; k++) {
      var q = list[((at < 0 ? -1 : at) + k + n) % n];
      if (q !== currentId && !skip[q]) return q;
    }
    return null;
  }
  // K21: the picker's lists, one pure builder. regions: the units in `order`, each with its skills in map order (only
  // skills with problems; no skill leaves its region). word: the word problems (topic 'word') whose main skill is mostly
  // stories (more than `wordShare` of its problems), never a `neverEnter` skill, the hand-written ones first in list
  // order, then the pool by level and list order.
  function pickerModel(cat, map, problems, cfg) {
    cfg = cfg || {};
    var share = cfg.wordShare == null ? 0.5 : cfg.wordShare, never = cfg.neverEnter || [], order = cfg.order || [], byId = {}, at = {}, i;
    for (i = 0; i < problems.length; i++) { byId[problems[i].id] = problems[i]; at[problems[i].id] = i; }
    var units = [];
    for (i = 0; i < map.length; i++) if (units.indexOf(map[i].unit) < 0) units.push(map[i].unit);
    units.sort(function (a, b) { var x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    var regions = [];
    for (i = 0; i < units.length; i++) {
      var sk = [];
      for (var j = 0; j < map.length; j++) if (map[j].unit === units[i] && skillOrder(cat, map[j].id, byId).length) sk.push(map[j].id);
      if (sk.length) regions.push({ unit: units[i], skills: sk });
    }
    var mostly = {};
    for (i = 0; i < map.length; i++) {
      var c = cat.byId[map[i].id], w = 0;
      if (!c || !c.main.length || never.indexOf(map[i].id) >= 0) continue;
      for (j = 0; j < c.main.length; j++) if (byId[c.main[j]] && byId[c.main[j]].topic === 'word') w++;
      if (w / c.main.length > share) mostly[map[i].id] = true;
    }
    var hand = [], pool = [];
    for (i = 0; i < problems.length; i++) {
      var p = problems[i];
      if (p.topic !== 'word' || !p.skills || !mostly[p.skills[0]]) continue;
      (p.pool ? pool : hand).push(p);
    }
    pool.sort(function (a, b) { return problemLevel(a) - problemLevel(b) || at[a.id] - at[b.id]; });
    var word = [];
    for (i = 0; i < hand.length; i++) word.push(hand[i].id);
    for (i = 0; i < pool.length; i++) word.push(pool[i].id);
    return { regions: regions, word: word };
  }
  // K20: the one competence line after a solve, from one notion of "pressed help" the teacher card can share.
  // pressed(help): any help the student asked for (asked: true) that showed something (not progress.done.showedNothing).
  function pressed(help, config) {
    var none = ((config || CONFIG.progress).done || {}).showedNothing || [];
    help = help || [];
    for (var i = 0; i < help.length; i++) if (help[i] && help[i].asked && none.indexOf(help[i].kind) < 0) return true;
    return false;
  }
  // competence(o): { key, params } or null. o: { sample, partial, help, lookedExample, guess, answerOnly, slips: [{ n, same }] }
  // (slips: the lines the engine flagged on the student's own Checks of this problem, n the line number, same: the lines
  // above it are as they were). First match wins: the sample or a line done for the student, any press, a warm-up answer
  // seen, a guessable pick, an answer alone, fixed slips, else every step on your own. Words only: nothing is recorded.
  function competence(o, config) {
    o = o || {};
    if (o.sample || o.partial) return null;
    if (pressed(o.help, config)) return null;
    if (o.lookedExample) return { key: 'cele-example', params: {} };
    if (o.guess) return null;
    if (o.answerOnly) return { key: 'cele-answer-only', params: {} };   // K04 part 2's words (one key)
    var slips = o.slips || [];
    if (slips.length) {
      var ns = [], moved = false;
      for (var i = 0; i < slips.length; i++) { if (!slips[i].same) moved = true; else if (ns.indexOf(slips[i].n) < 0) ns.push(slips[i].n); }
      ns.sort(function (a, b) { return a - b; });
      if (moved || !ns.length || ns.length > 2) return { key: 'cele-fixed', params: {} };
      return ns.length === 1 ? { key: 'cele-fixed-1', params: { n: ns[0] } } : { key: 'cele-fixed-2', params: { a: ns[0], b: ns[1] } };
    }
    return { key: 'cele-alone', params: {} };
  }
  return { catalog: catalog, init: init, step: step, status: status, isDone: isDone, view: view, guessable: guessable, suggest: suggest, tutor: tutor, handoff: handoff, snapshot: snapshot, config: CONFIG.progress, handoffConfig: CONFIG.handoff,
    skillOrder: skillOrder, nextInSkill: nextInSkill, problemLevel: problemLevel, pressed: pressed, competence: competence, pickerModel: pickerModel };
}));
