/*
 * Algebra Step Checker: the rules of "a short review at the start of a session" (six improvements, Part 2, item 4).
 * Retrieval practice on skills that are already done: a few typed final-answer questions, no hints before answering.
 * Never forced: "Start" or "Not today". The math engine decides right and not yet: the page checks the typed answer
 * with StepCheck.check (judge() below does exactly that) and tells this module only true, false or null.
 *
 *   due(cat, state, today, opts) -> [skill ids], oldest freshness first (ties: map order). A done skill is due when its
 *     freshOn is at least review.minDays days before today. opts: { config, skip: [skill ids reviewed this visit] }.
 *     Nothing due: no review is offered.
 *   pick(cat, state, today, { problems, seed, count, codeDay, used, skip, config }) -> [question]
 *     review.count questions (opts.count overrides it: "Today's session" asks 2), never two from one skill.
 *     - review.laterDaySlots (1) slot is saved for the later-day check: a due skill that is done on one day only (step
 *       C2: the record's `again`; a right answer finishes it for good), else one whose freshOn equals the save code's day
 *       (codeDay: a skill learned most recently); among several, the seed chooses;
 *     - the rest: the oldest freshness first; among skills equally old, a branch (unit) not chosen yet first, then the
 *       seed's order;
 *     - the questions are then put in an order where two in a row are never from the same branch while another branch
 *       has one left.
 *     A question is a bank or pool problem whose MAIN skill is that skill, with a worked solution of at least
 *     review.minLines lines, not one a guess can answer (src/diagnostic.js guessable; review.skipKinds adds kinds),
 *     not a story when a plain one is left, with review.preferLines worked lines or more when such a one is left, not in `used` (the keys asked or solved this visit: a problem id, or
 *     'problem:' + id; a map or a list),
 *     whose final answer the engine takes as finished, at the level review.levels prefers, in the seed's order. A skill
 *     with no such problem is skipped and the next oldest takes its slot. Fewer than count is fine; [] means no review.
 *     A question: { skill, branch, id, key, check (the text the engine reads: the story's hidden target for a story),
 *     text, textEs, story, storyEs, title, titleEs, level, laterDay, redo: false, worked: [{ n, line, move }] (the
 *     problem's own solution, each line with its move, a data/moves.json id or null: NEVER shown before the answer),
 *     alt: the redo question (another problem of the same skill by the same rules, redo: true) or null }.
 *   worked(problem) -> [{ n, line, move }]     finalAnswer(problem) -> the text of its final answer
 *   judge(question, typed) -> { ok: true | false | null, reason: null | 'empty' | 'unreadable' | 'unfinished' }
 *     StepCheck.check(question.check, [typed]): finished = true; a line the engine reads that is not the answer = false;
 *     unreadable or a step on the way = null. 'empty' is not an answer at all: the page asks again and sends nothing.
 *
 * The flow is a pure state machine (the record given is never changed):
 *   init(questions, { config }) -> state     step(state, event) -> { state, effects }     view(state) -> plain data
 *   offerAgain(state, solvedThisVisit) -> true exactly once: after "Not today", once a problem is solved this visit
 *   teacherSummary(state) -> ids and true / false only
 * Phases: 'none' (nothing to review) | 'offer' | 'away' (put away after "Not today") | 'question' | 'feedback' | 'done'.
 * Events (one that does not fit the phase changes nothing):
 *   { type: 'start' }        from the offer: the first question
 *   { type: 'not-today' }    the first time: put away ('away'); the second time: over for the visit
 *   { type: 'offer-again' }  the page shows the offer once more (send it when offerAgain() is true)
 *   { type: 'answer', ok }   true: right; false: not right; null: unreadable or unfinished, which gets review.retries
 *                            (1) more try on the same question and then counts as not yet (on a redo: at once)
 *   { type: 'next' }         from the feedback: the next question, or the end
 *   { type: 'stop' }         in the middle: over; what was answered stays, the open question counts for nothing
 *   { type: 'opened', key }  the problem with this key was opened on the Practice tab, where every help is: it is no
 *                            longer a question nobody helped with. Every question still to come with that key (the open
 *                            one too, while it is not answered) gives way to its `alt`, or is left out with no result,
 *                            no 'reviewed' and no XP; a redo waiting behind a question with that key is dropped. An
 *                            answered question stays as answered.
 * Effects:
 *   { type: 'question', index, skill, id, key, redo }   show this question (the page adds `key` to its used keys)
 *   { type: 'again', skill, key: 'rv-again' }           one more try on the same question
 *   { type: 'still-got-it', skill, key: 'rv-right' }    with { type: 'reviewed', id, ok: true } (send it to
 *                                                       src/progress.js with today's date) and { type: 'xp', amount }
 *   { type: 'worked', skill, id, lines, key }           the worked lines to show (rv-miss; on a redo rv-redo-not-yet), with
 *                                                       { type: 'reviewed', id, ok: false }, { type: 'practice', skill }
 *                                                       ("Practice this skill") and, when one is added,
 *                                                       { type: 'redo-added', skill, id }
 *   { type: 'redo', skill, ok }                         a redo answered: it never changes freshness and gives no XP
 *   { type: 'offer', second } | { type: 'put-away', again } | { type: 'done', stopped, declined }
 *   { type: 'replaced', index, skill, id } | { type: 'left-out', index, skill, id }   after 'opened': a question swapped
 *                                                       for its `alt`, or left out (then 'question' for the one that
 *                                                       is open now, or 'done' when none is left)
 * The redo (review.redo): after a miss, the question's `alt` comes back as the LAST question, at most one per skill, with
 * no hints and one try. It is there so the last thing the student does on that skill is a fresh try; it sends no
 * 'reviewed' event and no XP either way. When the skill has no other problem, there is no redo.
 * The state keeps the questions (bank text), ids and true / false: never a typed answer. Every number is the `review`
 * section of src/tree-config.js (opts.config overrides merge into it).
 * UMD (window.StepCheckReview). Plain ES5. No DOM, storage, clock or network: the page passes today's date and the seed.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./tree-config.js'), require('./engine.js'), require('./diagnostic.js'), require('./steps.js'));
  else root.StepCheckReview = factory(root.StepCheckTreeConfig, root.StepCheck, root.StepCheckDiagnostic, root.StepCheckSteps);
}(typeof self !== 'undefined' ? self : this, function (CONFIG, S, DG, ST) {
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
  function rules(opts) { return merge(CONFIG.review, (opts && opts.config) || {}); }
  function has(list, x) { return list.indexOf(x) >= 0; }
  function own(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  var DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
  function days(from, to) {
    var a = DATE.exec(from || ''), b = DATE.exec(to || '');
    if (!a || !b) return null;
    return Math.round((Date.UTC(+b[1], b[2] - 1, +b[3]) - Date.UTC(+a[1], a[2] - 1, +a[3])) / 86400000);
  }
  // a seeded order (the page picks the seed once a visit): the same seed always gives the same picks
  function hash(text) {
    var s = String(text), x = 2166136261, i;
    for (i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = (x + (x << 1) + (x << 4) + (x << 7) + (x << 8) + (x << 24)) >>> 0; }
    return x >>> 0;
  }
  function rng(seed) { var x = hash(seed); return function () { x = (x * 69069 + 1) % 4294967296; return x / 4294967296; }; }
  function shuffled(list, seed) {
    var out = list.slice(), r = rng(seed), i, j, t;
    for (i = out.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }

  // ------------------------------------------------------------------ when a review is due
  function dueRows(cat, state, today, opts) {
    var R = rules(opts), skip = (opts && opts.skip) || [], out = [], i;
    if (!cat || !state || !state.skills || !DATE.test(today || '')) return out;
    for (i = 0; i < cat.ids.length; i++) {
      var id = cat.ids[i], r = state.skills[id], d = r && r.done ? days(r.freshOn, today) : null;
      if (d === null || d < R.minDays || has(skip, id)) continue;
      out.push({ id: id, on: r.freshOn, at: i, again: r.again === true });
    }
    out.sort(function (a, b) { return a.on < b.on ? -1 : a.on > b.on ? 1 : a.at - b.at; });
    return out;
  }
  function due(cat, state, today, opts) { return dueRows(cat, state, today, opts).map(function (x) { return x.id; }); }

  // ------------------------------------------------------------------ the questions
  function textOf(p) { return p.story ? p.target : p.text; }
  // the final answer of a problem: its solution's last line (a system: the engine's own answer, both letters)
  function finalAnswer(p) {
    var P = null;
    try { P = S.analyzeProblem(textOf(p)); } catch (e) { P = null; }
    if (P && P.ok && P.kind === 'system' && P.answerText) return P.answerText;
    return p.solution[p.solution.length - 1];
  }
  // the engine takes the final answer, typed alone, as finished (the page checks a typed answer the same way)
  var FINISHES = {};
  function finishes(p) {
    var key = p.id + '|' + textOf(p) + '|' + p.solution.join('|');
    if (!own(FINISHES, key)) {
      var r = null;
      try { r = S.check(textOf(p), [finalAnswer(p)]); } catch (e) { r = null; }
      FINISHES[key] = !!(r && r.ok && r.state === 'complete');
    }
    return FINISHES[key];
  }
  // the worked lines of a problem's own solution, each with the move of its step: read from the two lines when the
  // checker is sure, else the move the line before calls for ("What's next?"), else null (the line is shown alone)
  function worked(p) {
    var text = textOf(p), word = !!p.story, P = null, out = [], i;
    try { P = S.analyzeProblem(text); } catch (e) { P = null; }
    for (i = 0; i < p.solution.length; i++) {
      var move = null, prev = i ? p.solution[i - 1] : null, r = null, pl = null;
      if (P && P.ok && ST) {
        try { r = ST.moveTaken(P, prev, p.solution[i], { word: word }); } catch (e1) { r = null; }
        if (r && r.sure && r.moves && r.moves.length) move = r.moves[0];
        else {
          try { pl = ST.plan(P, prev, { word: word, lines: p.solution.slice(0, i) }); } catch (e2) { pl = null; }
          if (pl && pl.ok && pl.move) move = pl.move;
        }
      }
      out.push({ n: i + 1, line: p.solution[i], move: move });
    }
    return out;
  }
  function usedTest(used) {
    if (used instanceof Array) return function (id) { return has(used, id) || has(used, 'problem:' + id); };
    used = used || {};
    return function (id) { return !!(used[id] || used['problem:' + id]); };
  }
  function fair(R) {
    // a question a guess can answer is never asked: the check-up's list of kinds (src/tree-config.js diagnostic.guessKinds),
    // and the kinds review.skipKinds adds
    var kinds = ((CONFIG.diagnostic && CONFIG.diagnostic.guessKinds) || []).concat(R.skipKinds instanceof Array ? R.skipKinds : []);
    return function (p) {
      if (!p || !(p.solution instanceof Array) || p.solution.length < R.minLines || !textOf(p)) return false;
      return !(DG && DG.guessable && DG.guessable(textOf(p), kinds));
    };
  }
  // a skill's possible questions, best first: plain problems before stories, then a worked solution of review.preferLines
  // lines or more (a miss has more to show; a shorter one only when no other is left), then the level review.levels
  // prefers, then the seed's order. Only problems whose main skill it is.
  function candidates(cat, id, byProblem, R, isFair, isUsed, seed) {
    var c = cat.byId[id], ids = c ? c.main : [], levels = R.levels instanceof Array && R.levels.length ? R.levels : [2], list = [], i;
    for (i = 0; i < ids.length; i++) {
      var p = byProblem[ids[i]];
      if (!p || p.warmOnly || !isFair(p) || isUsed(p.id)) continue;   // never a warm-up (step A2): it is not the skill's own question
      var lv = levels.indexOf(typeof p.level === 'number' ? p.level : levels[0]);
      list.push({ p: p, story: p.story ? 1 : 0, short: R.preferLines > 0 && p.solution.length < R.preferLines ? 1 : 0, level: lv < 0 ? levels.length : lv });
    }
    list = shuffled(list, 'q|' + id + '|' + seed).map(function (x, k) { x.at = k; return x; });
    list.sort(function (a, b) { return (a.story - b.story) || (a.short - b.short) || (a.level - b.level) || (a.at - b.at); });
    return list.map(function (x) { return x.p; });
  }
  function build(p, skill, branch, laterDay, redo) {
    return { skill: skill, branch: branch, id: p.id, key: p.id, check: textOf(p), text: p.story ? null : p.text, textEs: p.story ? null : p.textEs || null,
      story: p.story || null, storyEs: p.storyEs || null, title: p.title || null, titleEs: p.titleEs || null, level: typeof p.level === 'number' ? p.level : null,
      laterDay: !!laterDay, redo: !!redo, worked: worked(p), alt: null };
  }
  // two in a row never from the same branch while another branch has one left: the branch with the most left goes next
  // (never the branch just asked, unless it is the only one left); ties keep the order given
  function interleave(qs) {
    var left = qs.slice(), out = [], prev = null, i;
    while (left.length) {
      var n = {}, best = -1;
      for (i = 0; i < left.length; i++) n[left[i].branch] = (n[left[i].branch] || 0) + 1;
      for (i = 0; i < left.length; i++) {
        if (left[i].branch === prev) continue;
        if (best < 0 || n[left[i].branch] > n[left[best].branch]) best = i;
      }
      if (best < 0) best = 0;
      prev = left[best].branch;
      out.push(left.splice(best, 1)[0]);
    }
    return out;
  }
  function pick(cat, state, today, opts) {
    opts = opts || {};
    var R = rules(opts), count = typeof opts.count === 'number' ? opts.count : R.count, seed = opts.seed == null ? 0 : opts.seed;
    var rows = dueRows(cat, state, today, opts), byProblem = {}, taken = {}, i;
    if (!rows.length || !(count > 0)) return [];
    for (i = 0; i < (opts.problems || []).length; i++) byProblem[opts.problems[i].id] = opts.problems[i];
    var isFair = fair(R), isUsed = usedTest(opts.used);
    function questionFor(id, laterDay) {
      var list = candidates(cat, id, byProblem, R, isFair, isUsed, seed), first = null, alt = null, k;
      for (k = 0; k < list.length && !alt; k++) {
        if (taken[list[k].id] || !finishes(list[k])) continue;
        if (!first) first = list[k]; else alt = list[k];
      }
      if (!first) return null;
      var branch = (cat.byId[id] && cat.byId[id].unit) || '', q = build(first, id, branch, laterDay, false);
      taken[first.id] = true;
      if (alt) { taken[alt.id] = true; q.alt = build(alt, id, branch, laterDay, true); }
      return q;
    }
    var chosen = [], later = [], left = rows.slice(), rank = {}, q;
    shuffled(rows.map(function (x) { return x.id; }), 'tie|' + seed).forEach(function (id, k) { rank[id] = k; });
    // the later-day slot: a due skill still to be solved on a later day (step C2), else one whose freshness is the save
    // code's own day
    var slots = opts.codeDay || left.some(function (x) { return x.again; }) ? Math.min(R.laterDaySlots, count) : 0;
    if (slots > 0) {
      var recent = left.filter(function (x) { return x.again || (!!opts.codeDay && x.on === opts.codeDay); }).sort(function (a, b) { return (b.again ? 1 : 0) - (a.again ? 1 : 0) || rank[a.id] - rank[b.id]; });
      for (i = 0; i < recent.length && later.length < slots; i++) {
        q = questionFor(recent[i].id, true);
        left.splice(left.indexOf(recent[i]), 1);
        if (q) later.push(q);
      }
    }
    // the rest: the oldest first; among skills equally old, a branch not chosen yet first, then the seed's order
    function branchChosen(id) {
      var b = (cat.byId[id] && cat.byId[id].unit) || '';
      return chosen.concat(later).some(function (x) { return x.branch === b; }) ? 1 : 0;
    }
    while (chosen.length + later.length < count && left.length) {
      var oldest = left[0].on, group = left.filter(function (x) { return x.on === oldest; });
      group.sort(function (a, b) { return (branchChosen(a.id) - branchChosen(b.id)) || (rank[a.id] - rank[b.id]); });
      left.splice(left.indexOf(group[0]), 1);
      q = questionFor(group[0].id, false);   // no question: the skill is skipped and the next oldest takes its slot
      if (q) chosen.push(q);
    }
    return interleave(chosen.concat(later));
  }
  // the typed final answer, as the check-up reads one: the engine's call
  // the one judge the warm-up uses too (src/steps.js judgeAnswer, Simplify review K15): finished = true, flagged = false
  function judge(question, typed) {
    var text = String(typed == null ? '' : typed).replace(/^\s+|\s+$/g, ''), r = null;
    if (!text) return { ok: null, reason: 'empty' };
    if (ST && ST.judgeAnswer) {
      var j = ST.judgeAnswer(question.check, text);
      if (j.verdict === 'right') return { ok: true, reason: null };
      if (j.verdict === 'miss') return { ok: false, reason: null };
      r = j.r;
    } else {
      try { r = S.check(question.check, [text]); } catch (e) { r = null; }
    }
    if (!r || !r.ok || r.state === 'unreadable' || r.firstUnreadable >= 0) return { ok: null, reason: 'unreadable' };
    if (r.state === 'complete') return { ok: true, reason: null };
    if (r.firstWrong >= 0) return { ok: false, reason: null };
    return { ok: null, reason: r.state === 'empty' ? 'empty' : 'unfinished' };
  }

  // ------------------------------------------------------------------ the flow
  function init(questions, opts) {
    var R = rules(opts), qs = copy(questions || []).filter(function (q) { return q && q.skill && q.id; });
    return { phase: qs.length ? 'offer' : 'none', questions: qs, at: 0, tries: 0, results: [], redone: {}, last: null,
      started: false, total: 0, notToday: 0, reoffered: false, stopped: false, xp: 0,
      cfg: { xp: R.xp, redo: R.redo !== false, retries: R.retries } };
  }
  function ask(st) { var q = st.questions[st.at]; return { type: 'question', index: st.at, skill: q.skill, id: q.id, key: q.key, redo: !!q.redo }; }
  // The counter's numbers are given once, at Start: each question its place, and the total. The total never changes after
  // that: a redo is counted apart (it has no number), a swapped question keeps its place, and one left out leaves a gap.
  function step(state, ev) {
    var st = copy(state || init([])), fx = [], q = st.questions[st.at] || null;
    if (!ev || !ev.type) return { state: st, effects: fx };
    if (ev.type === 'start' && st.phase === 'offer') {
      st.phase = 'question'; st.started = true; st.at = 0; st.tries = 0;
      st.total = st.questions.length;
      st.questions.forEach(function (x, k) { x.number = k + 1; });
      fx.push(ask(st));
    } else if (ev.type === 'not-today' && st.phase === 'offer') {
      st.notToday++;
      // the first "Not today" puts the review away (one more offer after the first solved problem); the second ends it
      if (st.notToday === 1 && !st.reoffered) { st.phase = 'away'; fx.push({ type: 'put-away', again: true, key: 'rv-put-away' }); }
      else { st.phase = 'done'; fx.push({ type: 'put-away', again: false, key: 'rv-put-away' }); fx.push({ type: 'done', stopped: false, declined: true }); }
    } else if (ev.type === 'offer-again' && st.phase === 'away' && !st.reoffered) {
      st.phase = 'offer'; st.reoffered = true;
      fx.push({ type: 'offer', second: true, key: 'rv-offer-again' });
    } else if (ev.type === 'answer' && st.phase === 'question' && q) {
      var ok = ev.ok === true ? true : ev.ok === false ? false : null;
      if (ok === null && !q.redo && st.tries < st.cfg.retries) {
        st.tries++;
        fx.push({ type: 'again', skill: q.skill, key: 'rv-again' });
      } else {
        var right = ok === true, added = false;
        st.results.push({ skill: q.skill, ok: right, redo: !!q.redo, laterDay: !!q.laterDay });
        if (q.redo) {
          if (!right) fx.push({ type: 'worked', skill: q.skill, id: q.id, lines: copy(q.worked || []), key: 'rv-redo-not-yet' });
          fx.push({ type: 'redo', skill: q.skill, ok: right, key: right ? 'rv-redo-right' : 'rv-redo-not-yet' });
          if (!right) fx.push({ type: 'practice', skill: q.skill });
        } else if (right) {
          st.xp += st.cfg.xp;
          fx.push({ type: 'still-got-it', skill: q.skill, key: 'rv-right' });
          fx.push({ type: 'reviewed', id: q.skill, ok: true });
          fx.push({ type: 'xp', amount: st.cfg.xp });
        } else {
          fx.push({ type: 'worked', skill: q.skill, id: q.id, lines: copy(q.worked || []), key: 'rv-miss' });
          fx.push({ type: 'reviewed', id: q.skill, ok: false });
          fx.push({ type: 'practice', skill: q.skill });
          // one redo, as the LAST question: another problem of the same skill, so the last try on it is a fresh one
          if (st.cfg.redo && q.alt && !st.redone[q.skill]) {
            var redo = copy(q.alt);
            redo.redo = true; redo.alt = null; redo.number = null;
            st.questions.push(redo);
            st.redone[q.skill] = true;
            added = true;
            fx.push({ type: 'redo-added', skill: q.skill, id: redo.id, key: 'rv-redo-added' });
          }
        }
        st.last = { skill: q.skill, ok: right, redo: !!q.redo, redoAdded: added, xp: right && !q.redo ? st.cfg.xp : 0 };
        st.phase = 'feedback';
      }
    } else if (ev.type === 'next' && st.phase === 'feedback') {
      st.at++; st.tries = 0; st.last = null;
      if (st.at < st.questions.length) { st.phase = 'question'; fx.push(ask(st)); }
      else { st.phase = 'done'; fx.push({ type: 'done', stopped: false, declined: false }); }
    } else if (ev.type === 'opened' && typeof ev.key === 'string' && st.phase !== 'done' && st.phase !== 'none') {
      // the first question that can still change: the open one while it is not answered, else the one after it
      var from = st.phase === 'feedback' ? st.at + 1 : st.phase === 'question' ? st.at : 0, moved = false, i;
      for (i = st.questions.length - 1; i >= 0; i--) {
        var w = st.questions[i];
        if (w.alt && w.alt.key === ev.key) w.alt = null;   // a redo never asks it either
        if (i < from || w.key !== ev.key) continue;
        if (w.alt) {
          var sw = copy(w.alt);
          sw.redo = !!w.redo; sw.laterDay = !!w.laterDay; sw.alt = null; sw.number = w.number || null;
          st.questions[i] = sw;
          fx.push({ type: 'replaced', index: i, skill: w.skill, id: sw.id });
        } else {
          st.questions.splice(i, 1);
          fx.push({ type: 'left-out', index: i, skill: w.skill, id: w.id });
        }
        if (i === st.at && st.phase === 'question') moved = true;
      }
      if (moved) {
        st.tries = 0;
        if (st.at < st.questions.length) fx.push(ask(st));
        else { st.phase = 'done'; st.last = null; fx.push({ type: 'done', stopped: false, declined: false }); }
      } else if (!st.questions.length && (st.phase === 'offer' || st.phase === 'away')) st.phase = 'none';   // nothing left to offer
    } else if (ev.type === 'stop' && (st.phase === 'question' || st.phase === 'feedback')) {
      // stopping after the last question's feedback is simply the end
      st.stopped = !(st.phase === 'feedback' && st.at >= st.questions.length - 1);
      st.phase = 'done'; st.last = null;
      fx.push({ type: 'done', stopped: st.stopped, declined: false });
    }
    return { state: st, effects: fx };
  }
  // after "Not today": true once a problem is solved this visit, until the page shows the offer again ('offer-again')
  function offerAgain(state, solvedThisVisit) {
    return !!(state && state.phase === 'away' && !state.reoffered && state.notToday === 1 && (solvedThisVisit === true || solvedThisVisit > 0));
  }
  function idsOf(state, ok) {
    var out = [];
    state.results.forEach(function (r) { if (!r.redo && r.ok === ok && !has(out, r.skill)) out.push(r.skill); });
    return out;
  }
  // what the page shows: never the worked lines before the answer, never the redo waiting behind a question
  function showQ(q, st) {
    return { skill: q.skill, branch: q.branch, id: q.id, key: q.key, check: q.check, text: q.text, textEs: q.textEs, story: q.story, storyEs: q.storyEs,
      title: q.title, titleEs: q.titleEs, redo: !!q.redo, laterDay: !!q.laterDay, again: st.phase === 'question' && st.tries > 0 };
  }
  function view(state) {
    var st = state || init([]), q = st.questions[st.at] || null, asking = st.phase === 'question' || st.phase === 'feedback';
    // number: the question's place, null on a redo ("One more try on this skill": it is counted apart)
    var v = { phase: st.phase, offer: null, index: null, number: null, total: st.started ? st.total : st.questions.length, question: null, feedback: null, done: null,
      canStop: asking, xp: st.xp };
    if (st.phase === 'offer') v.offer = { count: st.questions.length, second: !!st.reoffered };
    if (asking && q) { v.index = st.at; v.number = q.redo ? null : q.number; v.question = showQ(q, st); }
    if (st.phase === 'feedback' && q && st.last) {
      v.feedback = { ok: st.last.ok, skill: q.skill, redo: !!q.redo, worked: st.last.ok ? null : copy(q.worked || []), practice: !st.last.ok,
        redoAdded: !!st.last.redoAdded, xp: st.last.xp, last: st.at >= st.questions.length - 1,
        key: q.redo ? (st.last.ok ? 'rv-redo-right' : 'rv-redo-not-yet') : (st.last.ok ? 'rv-right' : 'rv-miss') };
    }
    if (st.phase === 'done') {
      v.done = { stopped: !!st.stopped, declined: !st.started && st.notToday > 0, stillGotIt: idsOf(st, true), refresh: idsOf(st, false), xp: st.xp };
    }
    return v;
  }
  // for the hand-off card and the tutor view (English, built by the page): skill ids and true / false only
  function teacherSummary(state) {
    var st = state || init([]), reviewed = [], redo = [];
    st.results.forEach(function (r) {
      if (r.redo) redo.push({ id: r.skill, ok: !!r.ok });
      else reviewed.push({ id: r.skill, ok: !!r.ok, laterDay: !!r.laterDay });
    });
    return { offered: st.questions.length > 0, started: !!st.started, declined: !st.started && st.notToday > 0, declinedFirst: st.notToday > 0,
      stopped: !!st.stopped, finished: st.phase === 'done' && !!st.started && !st.stopped,
      reviewed: reviewed, stillGotIt: idsOf(st, true), refresh: idsOf(st, false), redo: redo };
  }

  return { due: due, pick: pick, worked: worked, finalAnswer: finalAnswer, judge: judge, interleave: interleave,
    init: init, step: step, view: view, offerAgain: offerAgain, teacherSummary: teacherSummary, config: CONFIG.review };
}));
