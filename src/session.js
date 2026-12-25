/*
 * Algebra Step Checker: the rules of "Today's session" (six improvements, Part 2, item 5).
 * One ready-made session on ONE target skill: a short review (when something is due), one worked example, a few
 * practice problems, two short problems of other skills mixed in, then "One more on your own" (the exit
 * question) and a closing screen. This module only decides what happens and in which order, and keeps the record of
 * one session. It never checks math (the page does, with StepCheck.check) and never picks or asks a review question
 * (src/review.js does): it only says WHETHER the review step happens and how many questions it gets.
 *
 * Where to start
 *   target({ startHere, worked, path, statusOf }) -> skill id | null
 *       the first starting-point skill of the check-up that is not done (ids or { id }), else the skill last worked on
 *       this visit (worked: the last one first), else the next skill on the path (step R7: the page's one answer to
 *       "where is the student", src/app.js youNow); only a skill whose status is in session.targetStatuses (open or working on it; never done, ready for a
 *       refresh, locked or coming soon). null: no session is offered.  targetSource(same) -> 'start-here' | 'worked' | 'path'
 *       | null.
 *   primary({ doneCount, codeLoaded, checkup, target }) -> 'session' | null
 *       one primary start button per tab: the session, for a new student too (null when `target` is given and empty).
 *       The check-up is optional (the owner's choice, November 2026): it is never a tab's start button, whatever `checkup`,
 *       `doneCount` and `codeLoaded` say; the page shows it as an outlined button of its own. Since the owner's decision of
 *       December 20, 2026 the full page opens on the quick check-up once a visit, before any practice (src/app.js
 *       qcOpenInit): that is the page's first screen, not a tab's button, so primary() is unchanged.
 *   reviewCard({ tab, reviewDue, sessionDeclined, codeJustLoaded, sessionOn }) -> true when the separate "Quick review"
 *       card may show: only after "Not today" on the session, or on the tree tab beside a just-loaded save code.
 *
 * What goes in (helpers over the real bank; ids, levels and true / false only come out)
 *   hasAttempts(record) -> true when the skill's progress record (src/progress.js state.skills[id]) holds any try.
 *   related({ target, cat | (ids, prereqsOf, unitOf), isDone | statusOf }) -> done related skills, best first: the
 *       target's prerequisites nearest first (direct ones, then theirs), then other done skills of its branch.
 *   mixable({ ...the same, avoid }) -> [{ skill, done }], the skills the interleaved problems may come from, best first
 *       (step C2): the related ones, then every other done skill, then the skills open now (the target's branch first).
 *       avoid(id) -> true leaves a skill out (the page: a skill the student is stuck on).
 *   candidates({ skill, problems, solved, seen, guessable, check, finish }) -> the skill's bank problems not solved this
 *       visit: [{ key, skills, main, level, lines, guess, finish, seen }]. `guessable(text)` is
 *       StepCheckDiagnostic.guessable; `check` is StepCheck.check: `finish` is true only when the engine calls line 1
 *       of the problem's own solution right and the problem not finished (finishLine(problem, check) -> { ok, line }).
 *   gather({ target, cat, problems, isDone | statusOf, solved, seen, guessable, check, hasAttempts, reviewDue, example,
 *       learnLines, avoid, usesTarget, learnClear, seed }) -> the object plan() takes (practiceProblems and relatedDone built with the
 *       helpers above).
 *   learnLines(data, skill, lang) -> the Learn step's lines of a skill (ideas step 8, data/learn.json, the page's
 *       window.StepCheckLearn: { skill: { en: [...], es: [...] } }), each line a list of pieces { text, math }: a piece
 *       written between backticks is math (math: true, the backticks gone), the rest is words. [] when the skill has no
 *       lines in that language (never the other language's lines).
 *
 * The plan
 *   plan({ target, hasAttempts, reviewDue, example, practiceProblems, relatedDone, exitProblem, solved, seen, seed })
 *     -> { ok: true, target, firstSeen, seed, steps, line, review, learn, practice, mixed, exit, finish, skipped, kind }
 *        or { ok: false, reason: 'no-target' | 'no-problems' } (then no session is offered).
 *     reviewDue: how many done skills are due for review (a number, a list, or true); example: anything truthy when a
 *     worked example of the target skill exists; learnLines: how many Learn lines the target skill has (ideas step 8;
 *     a number, a list, or true); practiceProblems: candidates (or keys) of the target skill;
 *     relatedDone: [{ skill, problems, done }] best first (done: false = a skill open now, not done yet); usesTarget(key)
 *     -> true when a problem's worked solution uses the target skill in a step (it is then no problem "of another skill"
 *     for the done rule, so it is not mixed in); learnClear(key, { exit, practice }) -> true when the Learn step keeps its
 *     lines and its picture beside that problem (such a one is mixed in first); exitProblem: a key to use as the exit question (left out: the
 *     plan picks it; null: none).
 *     steps, in session.steps order, each only when it will really happen:
 *       { id: 'review', count }            session.review questions at most; skipped when nothing is due
 *       { id: 'learn', skill, example, lines }   the target skill's Learn lines (lines: how many; ideas step 8) above one
 *                                          worked example of it (example: true / false); skipped when it has neither
 *       { id: 'practice', problems: [{ key, skill, level, finish }] }   up to session.practice problems of the target
 *                                          skill, easy to harder, never the exit problem, never one solved this visit;
 *                                          when the skill has no attempts yet, problem 1 is a "Finish" problem (finish:
 *                                          true: the page fills in line 1 from the problem's own solution)
 *       { id: 'mixed', problems: [{ key, skill, level, done }] }   the interleaved problems, session.interleave of them,
 *                                          each of another skill (done: the student finished that skill); they
 *                                          sit right before the exit question; skipped when there is none
 *       { id: 'exit', key, guess }         "One more on your own": one new problem of the target skill, not seen this
 *                                          visit. One problem left: it is the exit question and practice is skipped.
 *                                          None left: no exit step, and the closing screen says nothing about it.
 *       { id: 'done' }                     the closing screen, always last
 *     line: the progress line, the steps that will really happen, at most session.line.max of review, learn, practice,
 *     exit, done (the mixed problem is part of practice). No timer and no minutes.
 *     skipped: [{ step, reason }] (the Learn step with neither lines nor an example: reason 'no-example'); kind: 'full'
 *     (a worked example, session.practice practice problems and the exit question) or 'short'.
 *
 * The flow: a pure state machine (the record given is never changed)
 *   init(plan) -> state     step(state, event) -> { state, effects }     view(state)     closing(state)
 *   teacherSummary(state)   teacherWords(summary, nameOf)   questCounts(state)   exitVerdict(checkResult)
 *   exitMixed(state) -> true when the exit question comes right after interleaved problems that were finished.
 *
 * One clean session can finish a skill (step C2; the done rule: src/progress.js meetsRule). Its parts, for a skill never
 * tried: three clean solves = practice problems 2 to 4 (problem 1 has line 1 done, so it counts as help) and the exit
 * question; the spaced solve = the exit question, since session.interleave (2) problems of other skills come right
 * before it, as many as progress.done.spaced.others asks for; the varied solve = the exit question too: it is served
 * mixed among problems of other skills, so the student picks the method again, and the page sends its solve as mixed
 * (exitMixed) when those problems were finished; the explanation = one step named on the tree, asked for once, when it is
 * the last thing left (src/app.js moreRender), which in such a session is right after the exit question. test/session.js
 * plays this through the real rules for every skill that gets a full session.
 * Events:
 *   { type: 'start' }
 *   { type: 'review-done', results: [{ id, ok }] }      the review step is over (src/review.js ran it)
 *   { type: 'example-seen' }                            the worked example was read ({ none: true }: there was none)
 *   { type: 'problem-done', key, alone: true | false, skill }   a session problem finished; the page still sends its
 *                                                       usual progress events: this only records alone / with help
 *   { type: 'next' }                                    go on: after a finished problem, the example, or the exit
 *                                                       question once it is decided; on an unfinished practice problem
 *                                                       it leaves the problem (a student is never held on one)
 *   { type: 'confidence', level: 'very' | 'kind' | 'not-very' }   "How sure are you about this answer?", before Check
 *   { type: 'exit-press' }                              Check pressed on the exit question: -> effect 'check' (run
 *                                                       the check now), or 'ask-confidence' first when
 *                                                       session.exit.ask is 'once' or 'required' (nothing checked)
 *   { type: 'exit-checked', ok, verdict }               the page checked the exit question (verdict: exitVerdict's)
 *   { type: 'exit-skip', verdict }                      "I'd like hints". Over lines typed it is the first Check
 *                                                       (step Q6; verdict: exitVerdict's): right or not yet as the
 *                                                       engine says. Nothing typed, work not finished or a line that
 *                                                       can't be read: not yet, `skipped` (the hints came first)
 *   { type: 'outside', key }                            a session problem was worked on outside the session while it
 *                                                       was stopped (the exit question is then left out)
 *   { type: 'stop' } / { type: 'keep-going' }           "Stop for now" keeps the place; "Keep going" resumes at the
 *                                                       same step and never repeats a finished problem
 *   { type: 'close' }                                   the session is over (from the closing screen, or early)
 *   An event that does not fit the moment changes nothing.
 * Effects: { type: 'review', count } | { type: 'example', skill } | { type: 'problem', key, skill, role: 'practice' |
 *   'mixed' | 'exit', finish, n, m } | { type: 'next-ready' } | { type: 'confidence', level } | { type: 'check' } |
 *   { type: 'ask-confidence', key } | { type: 'exit-again', reason: 'unfinished' | 'unreadable' | 'empty', key } |
 *   { type: 'exit-decided', ok, skipped } | { type: 'unhide' } | { type: 'paused', leaveProblem } | { type: 'resumed' } |
 *   { type: 'closing' } | { type: 'closed' }.
 *
 * The exit question's rules: "How sure are you about this answer?" stands by Check, and Check counts with it blank
 * (session.exit.ask 'optional', step Q6; 'once' asks before the first Check, 'required' until she picks). The
 * question is decided on its FIRST Check, and the result stays as first checked even when she fixes it afterwards (a
 * line the engine cannot read never decides; nothing flagged but not finished, which includes a story's answer written
 * with no equation yet, gets session.exit.unfinishedTries more tries, as in the check-up). Until that Check, view(state).hide lists what the page must hide (the hint button, "See
 * an example", "What's next?" and its idle offer, Explore, picture cards, the AI coach, Find the mistake); the
 * glossary and read aloud stay (view(state).keep). After it, the usual feedback returns.
 *
 * closing(state) -> { finished, target, practiced: [skill ids], reviewed: [skill ids], exit: 'right' | 'not-yet' | null,
 *   sentence: 'ss-close-right' | 'ss-close-notyet' | null, extra: 'ss-close-unsure' | null }: never a count of right
 *   answers. teacherSummary(state) -> ids, counts and true / false only; its tutorOnly part ({ sureButNotYet: true }
 *   when she picked "Very sure" and the exit question was not right) is for the tutor view alone: never on the hand-off
 *   card, never shown to the student.
 * Every number is the `session` section of src/steps-config.js (opts.config overrides merge into it).
 * UMD (window.StepCheckSession). Plain ES5. No DOM, storage, clock or network (the page passes the seed).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./steps-config.js'));
  else root.StepCheckSession = factory(root.StepCheckStepsConfig);
}(typeof self !== 'undefined' ? self : this, function (CONFIG) {
  'use strict';

  var VERSION = 1;
  // the student's words (src/strings.js); the module only names the keys
  var KEYS = {
    steps: { review: 'ss-step-review', learn: 'ss-step-learn', practice: 'ss-step-practice', exit: 'ss-step-exit', done: 'ss-step-done' },
    confidence: { very: 'ss-sure-very', kind: 'ss-sure-kind', 'not-very': 'ss-sure-not-very' },
    askFirst: 'ss-sure-first', unfinished: 'ss-exit-unfinished', unreadable: 'ss-exit-unread', empty: 'ss-exit-empty',
    right: 'ss-close-right', notYet: 'ss-close-notyet', unsure: 'ss-close-unsure'
  };

  // ---------------------------------------------------------------- small helpers
  function isArr(x) { return Object.prototype.toString.call(x) === '[object Array]'; }
  function isObj(x) { return !!x && typeof x === 'object' && !isArr(x); }
  function own(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }
  function has(list, x) { return !!list && list.indexOf(x) >= 0; }
  function copy(x) { return x === undefined ? x : JSON.parse(JSON.stringify(x)); }
  function merge(base, over) {
    var out = {}, k;
    for (k in base) if (own(base, k)) out[k] = base[k];
    for (k in over || {}) if (own(over, k)) out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    return out;
  }
  function rules(opts) { return merge(CONFIG.session, (opts && opts.config) || {}); }
  function count(n, fallback) { return typeof n === 'number' && n >= 0 && isFinite(n) ? Math.floor(n) : fallback; }
  // a list of keys, or a map { key: true } -> a map
  function setOf(x) {
    var out = {}, k;
    if (isArr(x)) { for (k = 0; k < x.length; k++) if (typeof x[k] === 'string') out[x[k]] = true; }
    else if (isObj(x)) { for (k in x) if (own(x, k) && x[k]) out[k] = true; }
    return out;
  }
  // a seeded order (the page passes the visit's seed; nothing here is random by itself)
  function mul32(a, b) { var ah = (a >>> 16) & 0xffff, al = a & 0xffff; return ((al * b) + (((ah * b) & 0xffff) << 16)) >>> 0; }
  function hash(text) {
    var h = 2166136261, s = String(text), i;
    for (i = 0; i < s.length; i++) { h = (h ^ s.charCodeAt(i)) >>> 0; h = mul32(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed, salt) {
    var s = hash(String(seed === undefined || seed === null ? 0 : seed) + '|' + (salt || ''));
    return function () { s = (mul32(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function shuffled(list, rnd) {
    var a = list.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ---------------------------------------------------------------- where to start
  function idOf(x) { return typeof x === 'string' ? x : x && typeof x.id === 'string' ? x.id : null; }
  function targetInfo(o, opts) {
    o = o || {};
    var R = rules(opts), statusOf = typeof o.statusOf === 'function' ? o.statusOf : null;
    // (worked: the skills worked on this visit, the last one first: between the check-up and the path)
    var lists = [['start-here', o.startHere], ['worked', o.worked], ['path', o.path]], i, j;
    for (i = 0; i < lists.length; i++) {
      var list = isArr(lists[i][1]) ? lists[i][1] : [];
      for (j = 0; j < list.length; j++) {
        var id = idOf(list[j]);
        if (id && (!statusOf || has(R.targetStatuses, statusOf(id)))) return { id: id, from: lists[i][0] };
      }
    }
    return { id: null, from: null };
  }
  function target(o, opts) { return targetInfo(o, opts).id; }
  function targetSource(o, opts) { return targetInfo(o, opts).from; }
  // The check-up is optional: "Today's session" is the way in from the first visit on (a new student's session starts on
  // the next skill of the path, since there is no starting point yet).
  function primary(o) {
    o = o || {};
    return own(o, 'target') && !o.target ? null : 'session';
  }
  // The separate "Quick review" card (Reviewer 2): not while the session is the way in; only after "Not today" on the
  // session, or on the tree tab beside a save code that was just loaded. Always false when nothing is due.
  function reviewCard(o) {
    o = o || {};
    var due = isArr(o.reviewDue) ? o.reviewDue.length > 0 : !!o.reviewDue;
    if (!due || o.sessionOn) return false;
    return !!o.sessionDeclined || (o.tab === 'tree' && !!o.codeJustLoaded);
  }

  // ---------------------------------------------------------------- what goes in
  function hasAttempts(r) {
    if (!r) return false;
    var n = function (x) { return isArr(x) ? x.length : 0; }, k;
    if (n(r.attempts) || n(r.clean) || n(r.helped) || n(r.fulls) || r.flagged > 0) return true;
    for (k in r.help || {}) if (own(r.help, k) && r.help[k]) return true;
    return false;
  }
  // a problem's level, as the page's graded sets read it: its own `level`, else from its solution's length
  function levelOf(p) { if (!p) return 3; if (p.level) return p.level; var n = (p.solution || []).length; return n <= 1 ? 1 : n === 2 ? 2 : 3; }
  // Line 1 of a "Finish" problem: the first line of the problem's own solution, only when the math engine (check:
  // StepCheck.check) calls it right and the problem not finished by it. Never the answer.
  function finishLine(p, check, opts) {
    var R = rules(opts), sol = (p && p.solution) || [];
    if (!p || sol.length < R.finish.minLines) return { ok: false, reason: 'short' };
    if (typeof check !== 'function') return { ok: false, reason: 'no-engine' };
    var r = null;
    try { r = check(p.target || p.text || '', [sol[0]], p.story ? { word: true } : undefined); } catch (e) { r = null; }
    if (!r || !r.ok || r.firstWrong >= 0 || r.firstUnreadable >= 0) return { ok: false, reason: 'not-right' };
    if (r.state !== 'incomplete') return { ok: false, reason: 'finishes' };
    return { ok: true, line: sol[0] };
  }
  function candidates(o, opts) {
    o = o || {};
    var skill = o.skill || o.target, solved = setOf(o.solved), seen = setOf(o.seen), list = o.problems || [], out = [], i;
    for (i = 0; i < list.length; i++) {
      var p = list[i], sk = (p && p.skills) || [];
      if (!p || typeof p.id !== 'string' || !has(sk, skill) || solved[p.id] || p.warmOnly) continue;   // (never a warm-up, step A2: it counts toward nothing)
      out.push({ key: p.id, skills: sk.slice(), main: sk[0] === skill, level: levelOf(p), lines: (p.solution || []).length, story: !!p.story,
        guess: typeof o.guessable === 'function' ? !!o.guessable(p.target || p.text || '') : false,
        finish: o.finish !== false && finishLine(p, o.check, opts).ok, seen: !!seen[p.id] });
    }
    return out;
  }
  function related(o, opts) {
    o = o || {};
    var R = rules(opts), cat = o.cat || null, tgt = o.target, out = [], seen = {}, i;
    var ids = o.ids || (cat && cat.ids) || [];
    var prereqsOf = function (id) {
      if (cat) return (cat.byId[id] && cat.byId[id].prerequisites) || [];
      return (typeof o.prereqsOf === 'function' ? o.prereqsOf(id) : (o.prereqsOf || {})[id]) || [];
    };
    var unitOf = function (id) {
      if (cat) return cat.byId[id] ? cat.byId[id].unit : null;
      return typeof o.unitOf === 'function' ? o.unitOf(id) : (o.unitOf || {})[id];
    };
    var isDone = typeof o.isDone === 'function' ? o.isDone : function (id) { var s = typeof o.statusOf === 'function' ? o.statusOf(id) : null; return s === 'done' || s === 'today' || s === 'refresh'; };
    if (!tgt) return out;
    seen[tgt] = true;
    // the prerequisites, nearest first: the direct ones, then theirs
    var level = prereqsOf(tgt).slice();
    while (level.length) {
      var deeper = [];
      for (i = 0; i < level.length; i++) {
        var p = level[i];
        if (seen[p]) continue;
        seen[p] = true;
        if (isDone(p)) out.push(p);
        deeper = deeper.concat(prereqsOf(p));
      }
      level = deeper;
    }
    // then another done skill of the same branch (map order)
    if (R.related.sameBranch) {
      var unit = unitOf(tgt);
      for (i = 0; i < ids.length; i++) if (!seen[ids[i]] && unit && unitOf(ids[i]) === unit && isDone(ids[i])) { seen[ids[i]] = true; out.push(ids[i]); }
    }
    return out;
  }
  // The skills the interleaved problems may come from, best first (step C2). A new student has no done skill at all, and
  // the last question is the spaced solve only after problems of other skills: so after the done related skills come
  // the other done ones, then (session.related.open) the skills open now, those of the target's branch first.
  function mixable(o, opts) {
    o = o || {};
    var R = rules(opts), tgt = o.target, cat = o.cat || null, ids = o.ids || (cat && cat.ids) || [], out = [], seen = {}, i;
    if (!tgt) return out;
    var avoid = typeof o.avoid === 'function' ? o.avoid : function () { return false; };
    var st = typeof o.statusOf === 'function' ? o.statusOf : function (id) { return typeof o.isDone === 'function' && o.isDone(id) ? 'done' : null; };
    var unitOf = function (id) { return cat ? (cat.byId[id] ? cat.byId[id].unit : null) : typeof o.unitOf === 'function' ? o.unitOf(id) : (o.unitOf || {})[id]; };
    var add = function (id, done) { if (id !== tgt && !seen[id] && !avoid(id)) { seen[id] = true; out.push({ skill: id, done: done }); } };
    related(o, opts).forEach(function (id) { add(id, true); });
    if (!R.related.open) return out;
    for (i = 0; i < ids.length; i++) { var s = st(ids[i]); if (s === 'done' || s === 'today' || s === 'refresh') add(ids[i], true); }
    var unit = unitOf(tgt), isOpen = function (id) { var x = st(id); return x === 'open' || x === 'working'; };
    for (i = 0; i < ids.length; i++) if (unitOf(ids[i]) === unit && isOpen(ids[i])) add(ids[i], false);
    for (i = 0; i < ids.length; i++) if (isOpen(ids[i])) add(ids[i], false);
    return out;
  }
  function gather(o, opts) {
    o = o || {};
    var R = rules(opts), tgt = o.target || null, rel = [], i;
    var base = { problems: o.problems, solved: o.solved, seen: o.seen, guessable: o.guessable };
    var practice = tgt ? candidates(merge(base, { skill: tgt, check: o.check, finish: !o.hasAttempts }), opts) : [];
    var ids = tgt && count(R.interleave, 0) > 0 ? mixable(o, opts) : [];
    // a few other skills are enough: the plan takes one problem from each of the first session.interleave that have one
    for (i = 0; i < ids.length && rel.length < count(R.interleave, 0) + 2; i++) {
      var c = candidates(merge(base, { skill: ids[i].skill, finish: false }), opts).filter(function (x) { return !has(x.skills, tgt); });
      if (c.length) rel.push({ skill: ids[i].skill, problems: c, done: ids[i].done });
    }
    var out = { target: tgt, hasAttempts: !!o.hasAttempts, reviewDue: o.reviewDue, example: o.example, learnLines: o.learnLines, practiceProblems: practice, relatedDone: rel,
      solved: o.solved, seen: o.seen, seed: o.seed };
    if (typeof o.usesTarget === 'function') out.usesTarget = o.usesTarget;
    if (typeof o.learnClear === 'function') out.learnClear = o.learnClear;
    if (own(o, 'exitProblem')) out.exitProblem = o.exitProblem;
    return out;
  }

  // ---------------------------------------------------------------- the Learn step's lines (ideas step 8)
  // One skill's lines in one language, each cut into pieces: `math` between backticks, words around it. The pieces of a
  // line join back to the line without its backticks. A line that is not text, or an unmatched backtick, is left out.
  function learnLines(data, skill, lang) {
    var entry = isObj(data) && typeof skill === 'string' && own(data, skill) && isObj(data[skill]) ? data[skill] : null;
    var list = entry && isArr(entry[lang === 'es' ? 'es' : 'en']) ? entry[lang === 'es' ? 'es' : 'en'] : [], out = [], i, j;
    for (i = 0; i < list.length; i++) {
      if (typeof list[i] !== 'string' || !list[i].replace(/\s+/g, '')) continue;
      var bits = list[i].split('\x60'), pieces = [];   // (a backtick)
      if (bits.length % 2 === 0) continue;
      for (j = 0; j < bits.length; j++) if (bits[j]) pieces.push({ text: bits[j], math: j % 2 === 1 });
      out.push(pieces);
    }
    return out;
  }

  // ---------------------------------------------------------------- the plan
  function norm(list, skill) {
    var out = [], keys = {}, i;
    for (i = 0; i < (list || []).length; i++) {
      var x = list[i], key = typeof x === 'string' ? x : x && typeof x.key === 'string' ? x.key : x && typeof x.id === 'string' ? x.id : null;
      if (!key || keys[key] || (isObj(x) && x.warmOnly)) continue;
      keys[key] = true;
      var c = isObj(x) ? x : {};
      out.push({ key: key, skill: skill, skills: isArr(c.skills) ? c.skills.slice() : [skill], main: c.main !== false,
        level: count(c.level, 2) || 2, guess: c.guess === true, finish: c.finish === true, seen: c.seen === true, story: c.story === true });
    }
    return out;
  }
  // the best of a list for a wanted level: main-skill problems first, then the nearest level (a lower one first), then
  // the seeded order the list is in; `prefer` (optional) comes before all of that
  function best(list, level, prefer) {
    var at = -1, score = null, i;
    for (i = 0; i < list.length; i++) {
      var c = list[i], d = Math.abs(c.level - level);
      var s = [prefer && !prefer(c) ? 1 : 0, c.main ? 0 : 1, d, c.level > level ? 1 : 0];
      if (score === null || less(s, score)) { at = i; score = s; }
    }
    return at;
  }
  function less(a, b) { for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; }
  function take(list, at) { return list.splice(at, 1)[0]; }

  function plan(o, opts) {
    o = o || {};
    var R = rules(opts), tgt = typeof o.target === 'string' && o.target ? o.target : null;
    if (!tgt) return { ok: false, reason: 'no-target' };
    var rnd = rng(o.seed, tgt), solved = setOf(o.solved), seen = setOf(o.seen), skipped = [], used = {}, i;
    var notSolved = function (c) { return !solved[c.key]; };
    var isSeen = function (c) { return c.seen || !!seen[c.key]; };
    var notGuess = function (c) { return !c.guess; };
    var C = shuffled(norm(o.practiceProblems, tgt).filter(notSolved), rnd);
    var L = R.levels || {}, wantPractice = count(R.practice, 0), firstSeen = !o.hasAttempts, plainFirst = R.plainFirst !== false;

    // (e) the exit question first, so no practice problem can be it: one new problem of the target skill
    var exit = null;
    if (own(o, 'exitProblem') && o.exitProblem !== undefined) {
      var given = idOf(o.exitProblem) || (o.exitProblem && o.exitProblem.key) || null;
      if (given && !solved[given] && !seen[given] && !(isObj(o.exitProblem) && o.exitProblem.warmOnly)) {
        var gAt = -1;
        for (i = 0; i < C.length; i++) if (C[i].key === given) gAt = i;
        var gc = gAt >= 0 ? C[gAt] : norm([o.exitProblem], tgt)[0];
        if (!isSeen(gc)) { exit = gc; if (gAt >= 0) take(C, gAt); }
      }
      if (!exit) skipped.push({ step: 'exit', reason: given ? 'seen-this-visit' : 'none-given' });
    } else {
      var fresh = C.filter(function (c) { return !isSeen(c); });
      if (R.exit.guessable === 'never') fresh = fresh.filter(notGuess);
      if (fresh.length) {
        var pick = fresh[best(fresh, count(L.exit, 2), notGuess)];
        exit = take(C, C.indexOf(pick));
      } else skipped.push({ step: 'exit', reason: !C.length ? 'no-problem-left' : C.some(function (c) { return !isSeen(c); }) ? 'only-guessable' : 'seen-this-visit' });
    }
    if (!exit && !C.length) return { ok: false, reason: 'no-problems', target: tgt };
    if (exit) used[exit.key] = true;

    // (c) practice: easy to harder; with no attempts yet, problem 1 is a "Finish" problem (line 1 done)
    var n = Math.min(wantPractice, C.length), slots = [], practice = [], finish = { wanted: firstSeen, given: false, reason: firstSeen ? null : 'has-attempts' };
    for (i = 0; i < n; i++) slots.push(isArr(L.practice) && L.practice.length ? count(L.practice[Math.min(i, L.practice.length - 1)], 1) : 1);
    if (firstSeen && n > 0) {
      var fin = C.filter(function (c) { return c.finish; });
      if (fin.length) {
        // (step Q1, session.plainFirst: a new skill starts with a plain problem of its own when there is one)
        var f = take(C, C.indexOf(fin[best(fin, slots[0], plainFirst ? function (c) { return c.main && !c.story; } : null)]));
        practice.push({ key: f.key, skill: tgt, level: f.level, finish: true });
        finish.given = true;
        slots.shift();
      } else finish.reason = 'no-line-1';
    } else if (firstSeen) finish.reason = 'no-practice';
    var rest = [];
    for (i = 0; i < slots.length; i++) rest.push(take(C, best(C, slots[i])));
    // easy to harder; with session.plainFirst (step Q1) the plain ones come before the stories, easy to harder in each
    rest = rest.map(function (c, idx) { return { c: c, idx: idx }; }).sort(function (a, b) { return (plainFirst ? (a.c.story ? 1 : 0) - (b.c.story ? 1 : 0) : 0) || a.c.level - b.c.level || a.idx - b.idx; }).map(function (x) { return x.c; });
    for (i = 0; i < rest.length; i++) practice.push({ key: rest[i].key, skill: tgt, level: rest[i].level, finish: false });
    for (i = 0; i < practice.length; i++) used[practice[i].key] = true;
    if (!practice.length) skipped.push({ step: 'practice', reason: wantPractice ? 'one-problem-left' : 'off' });
    else if (practice.length < wantPractice) skipped.push({ step: 'practice', reason: 'fewer-problems', planned: practice.length });

    // (d) the interleaved problems (step C2: session.interleave of them, so the last question is a spaced solve): short
    // ones, one from each skill, the done skills first, nearest first; a done skill gives a second one before a skill the
    // student has not done yet gives its first. A pick-one question has no steps to write, so it is taken only when no
    // other problem is left.
    // The Learn step's lines and picture are held back when a word of them could give away a problem of the session (the
    // page's leak guard): so of a skill's short problems the first one that leaves them on the page is taken (learnClear),
    // and with none, the best one as before (then the guard holds the picture back).
    var mixed = [], wantMixed = count(R.interleave, 0), rel = isArr(o.relatedDone) ? o.relatedDone : [], hadSkill = false;
    var uses = typeof o.usesTarget === 'function' ? o.usesTarget : function () { return false; };
    var fit = function (c) { return !isSeen(c) && !(plainFirst && c.story); };
    var plain = { exit: exit ? exit.key : null, practice: practice.map(function (x) { return x.key; }) };
    var clear = typeof o.learnClear === 'function' ? function (c) { return !!o.learnClear(c.key, plain); } : null, short1 = count(L.mixed, 1);
    var pools = [];
    for (i = 0; i < rel.length; i++) {
      var sk = rel[i] && idOf(rel[i].skill ? rel[i].skill : rel[i]);
      if (!sk || sk === tgt) continue;
      hadSkill = true;
      var all = shuffled(norm(rel[i].problems || (rel[i].key ? [rel[i].key] : []), sk).filter(function (c) { return notSolved(c) && !used[c.key] && !has(c.skills, tgt); }), rnd);
      pools.push({ skill: sk, done: rel[i].done !== false, steps: all.filter(notGuess), picks: all.filter(function (c) { return c.guess; }) });
    }
    [['steps', true], ['steps', false], ['picks', true], ['picks', false]].forEach(function (pass) {
      var kind = pass[0], done = pass[1];
      for (var round = 0; round < wantMixed; round++) {
        pools.forEach(function (pool) {
          if (pool.done !== done || mixed.length >= wantMixed || pool.took > round) return;
          while (pool[kind].length) {
            var m = take(pool[kind], best(pool[kind], short1, fit));
            if (used[m.key] || uses(m.key)) continue;   // (one that uses the target skill in a step is no problem of another skill)
            if (clear && fit(m) && !clear(m)) {
              var better = pool[kind].filter(function (c) { return fit(c) && c.main === m.main && c.level <= short1 + 1 && !used[c.key]; });
              while (better.length) {
                var b = take(better, best(better, short1, fit));
                if (clear(b) && !uses(b.key)) { take(pool[kind], pool[kind].indexOf(b)); pool[kind].push(m); m = b; break; }
              }
            }
            used[m.key] = true; pool.took = (pool.took || 0) + 1;
            mixed.push({ key: m.key, skill: pool.skill, level: m.level, done: pool.done });
            break;
          }
        });
      }
    });
    if (!mixed.length) skipped.push({ step: 'mixed', reason: !wantMixed ? 'off' : hadSkill ? 'no-related-problem' : 'no-related-done' });

    // (a) the review, (b) the worked example
    var due = o.reviewDue === true ? count(R.review, 0) : isArr(o.reviewDue) ? o.reviewDue.length : count(Number(o.reviewDue), 0);
    var reviewCount = Math.min(count(R.review, 0), due);
    if (!reviewCount) skipped.push({ step: 'review', reason: count(R.review, 0) ? 'nothing-due' : 'off' });
    // the Learn step: the skill's lines (ideas step 8) above its worked example; either one is enough
    var lines = o.learnLines === true ? 1 : isArr(o.learnLines) ? o.learnLines.length : count(Number(o.learnLines), 0);
    var learn = o.example || lines ? { skill: tgt, example: !!o.example, lines: lines } : null;
    if (!learn) skipped.push({ step: 'learn', reason: 'no-example' });

    var parts = { review: reviewCount ? { id: 'review', count: reviewCount } : null, learn: learn ? { id: 'learn', skill: tgt, example: learn.example, lines: lines } : null,
      practice: practice.length ? { id: 'practice', problems: practice } : null, mixed: mixed.length ? { id: 'mixed', problems: mixed } : null,
      exit: exit ? { id: 'exit', key: exit.key, level: exit.level, guess: !!exit.guess } : null };
    var order = (isArr(R.steps) ? R.steps : []).filter(function (id, idx, all) { return own(parts, id) && all.indexOf(id) === idx; });
    // the interleaved problems sit right before the exit question, whatever the order above says
    if (has(order, 'mixed') && has(order, 'exit')) { order.splice(order.indexOf('mixed'), 1); order.splice(order.indexOf('exit'), 0, 'mixed'); }
    var steps = [];
    for (i = 0; i < order.length; i++) if (parts[order[i]]) steps.push(parts[order[i]]);
    steps.push({ id: 'done' });
    var X = R.exit || {}, RL = R.line || {};
    var out = { ok: true, v: VERSION, target: tgt, firstSeen: firstSeen, seed: o.seed === undefined ? null : o.seed, steps: steps, line: [],
      review: parts.review ? { count: reviewCount } : null, learn: learn, practice: practice, mixed: mixed, exit: parts.exit ? { key: exit.key, level: exit.level, guess: !!exit.guess } : null,
      finish: finish, skipped: skipped,
      kind: learn && learn.example && exit && wantPractice > 0 && practice.length === wantPractice ? 'full' : 'short',
      rules: { ask: X.ask === 'required' || X.ask === 'optional' ? X.ask : 'once', unfinishedTries: count(X.unfinishedTries, 0), hide: (X.hide || []).slice(), keep: (X.keep || []).slice(),
        confidence: (R.confidence || []).slice(), mixedAs: RL.mixedAs || 'practice' } };
    out.line = lineOf(steps, RL);
    return out;
  }
  // the progress line: the steps that will really happen, by the names a student reads
  function lineName(id, mixedAs) { return id === 'mixed' ? mixedAs || 'practice' : id; }
  function lineOf(steps, RL) {
    var names = steps.map(function (s) { return lineName(s.id, RL.mixedAs); }), order = isArr(RL.order) ? RL.order : names;
    return order.filter(function (id, idx, all) { return has(names, id) && all.indexOf(id) === idx; }).slice(0, count(RL.max, 5));
  }

  // ---------------------------------------------------------------- the flow
  function init(plan0) {
    var st = { v: VERSION, phase: 'none', plan: null, at: -1, k: 0, review: null, learn: null, problems: [], exit: null };
    if (!plan0 || plan0.ok !== true || !isArr(plan0.steps)) return st;
    st.plan = copy(plan0);
    st.phase = 'ready';
    st.plan.steps.forEach(function (s) {
      if (s.id === 'practice' || s.id === 'mixed') (s.problems || []).forEach(function (p) { st.problems.push({ key: p.key, skill: p.skill, role: s.id, finish: p.finish === true, status: 'todo', alone: null, other: s.id === 'mixed' && p.done === false ? true : undefined }); });
      if (s.id === 'exit') st.exit = { key: s.key, guess: s.guess === true, confidence: null, asked: false, decided: false, ok: null, skipped: false, unfinished: 0, fixed: false, dropped: null };
    });
    return st;
  }
  // a record this module made (anything else is read as "no session")
  function valid(st) { return !!st && isObj(st.plan) && isArr(st.plan.steps) && isArr(st.plan.line) && isObj(st.plan.rules) && isArr(st.problems) && typeof st.phase === 'string'; }
  function stepAt(st) { return st.plan && st.at >= 0 ? st.plan.steps[st.at] || null : null; }
  function isProblemStep(s) { return !!s && (s.id === 'practice' || s.id === 'mixed'); }
  function entry(st, key) { for (var i = 0; i < st.problems.length; i++) if (st.problems[i].key === key) return st.problems[i]; return null; }
  function current(st) { var s = stepAt(st); return isProblemStep(s) && s.problems[st.k] ? entry(st, s.problems[st.k].key) : null; }
  function exitOpen(st) { return !!st.exit && !st.exit.decided && !st.exit.dropped; }
  function onExit(st) { var s = stepAt(st); return st.phase === 'running' && !!s && s.id === 'exit' && !!st.exit && !st.exit.dropped; }
  function show(st, eff) {
    var s = stepAt(st);
    if (!s) return;
    if (s.id === 'review') eff.push({ type: 'review', count: s.count });
    else if (s.id === 'learn') eff.push({ type: 'example', skill: s.skill });
    else if (isProblemStep(s)) { var c = current(st); eff.push({ type: 'problem', key: c.key, skill: c.skill, role: c.role, finish: c.finish, n: st.problems.indexOf(c) + 1, m: st.problems.length }); }
    else if (s.id === 'exit') eff.push({ type: 'problem', key: st.exit.key, skill: st.plan.target, role: 'exit', finish: false, n: 1, m: 1 });
    else if (s.id === 'done') eff.push({ type: 'closing' });
  }
  // go on to the next thing still to do: the next problem of this step, else the next step that has something left
  function advance(st, eff) {
    var steps = st.plan.steps, s = stepAt(st), k;
    if (isProblemStep(s)) {
      for (k = st.k + 1; k < s.problems.length; k++) if (entry(st, s.problems[k].key).status === 'todo') { st.k = k; show(st, eff); return; }
    }
    for (st.at = st.at + 1; st.at < steps.length - 1; st.at++) {
      s = steps[st.at];
      if (isProblemStep(s)) {
        var found = false;
        for (k = 0; k < s.problems.length && !found; k++) if (entry(st, s.problems[k].key).status === 'todo') { st.k = k; found = true; }
        if (found) break;
      } else if (s.id === 'exit') { if (exitOpen(st)) break; }
      else if (s.id === 'review') { if (!st.review) break; }
      else if (s.id === 'learn') { if (!st.learn) break; }
    }
    st.at = Math.min(st.at, steps.length - 1);
    st.k = isProblemStep(steps[st.at]) ? st.k : 0;
    if (steps[st.at].id === 'done') st.phase = 'done';
    show(st, eff);
  }
  function results(list) {
    var out = [], i;
    for (i = 0; i < (list || []).length; i++) if (list[i] && typeof list[i].id === 'string' && typeof list[i].ok === 'boolean') out.push({ id: list[i].id, ok: list[i].ok });
    return out;
  }
  function decide(st, eff, ok, skipped) {
    st.exit.decided = true; st.exit.ok = ok === true; st.exit.skipped = skipped === true;
    eff.push({ type: 'exit-decided', ok: st.exit.ok, skipped: st.exit.skipped });
    eff.push({ type: 'unhide' });
    eff.push({ type: 'next-ready' });
  }
  // Check on the exit question runs now when she has picked how sure she is, or was asked once already (ask: 'once'),
  // or the question is never asked ('optional'); with 'required', only once she has picked
  function checkNow(st) {
    var X = st.exit, ask = st.plan.rules.ask;
    return !!X.confidence || ask === 'optional' || (ask === 'once' && X.asked);
  }
  // a session problem worked on outside the session (while it was stopped, or another problem opened): a practice
  // problem solved there is not served again; the exit question is no longer new, so it is left out
  function outside(st, ev, solved) {
    var e = entry(st, ev.key);
    if (e && e.status === 'todo' && solved) { e.status = 'outside'; e.alone = e.finish ? false : ev.alone === true; }
    if (st.exit && st.exit.key === ev.key && exitOpen(st)) st.exit.dropped = 'outside';
  }

  function step(state, ev) {
    var st = copy(state), eff = [], type = ev && ev.type, s, c;
    if (!valid(st) || !type || st.phase === 'none' || st.phase === 'closed') return { state: st, effects: eff };
    s = stepAt(st);
    if (type === 'close') { st.finished = st.phase === 'done'; st.phase = 'closed'; eff.push({ type: 'closed' }); }
    else if (type === 'start') { if (st.phase === 'ready') { st.phase = 'running'; advance(st, eff); } }
    else if (type === 'stop') {
      if (st.phase === 'running') {
        st.phase = 'paused';
        // an exit question not yet decided leaves the sheet: the hidden help comes back with the usual page
        eff.push({ type: 'paused', leaveProblem: !!s && s.id === 'exit' && exitOpen(st) });
      }
    } else if (type === 'keep-going') {
      if (st.phase === 'paused') {
        st.phase = 'running';
        eff.push({ type: 'resumed' });
        c = current(st);
        var over = (isProblemStep(s) && (!c || c.status !== 'todo')) || (s.id === 'exit' && !exitOpen(st)) || (s.id === 'review' && !!st.review) || (s.id === 'learn' && !!st.learn);
        if (over) advance(st, eff); else show(st, eff);
      }
    } else if (type === 'outside') {
      if (typeof ev.key === 'string' && !(onExit(st) && st.exit.key === ev.key)) outside(st, ev, false);
    } else if (type === 'problem-done') {
      c = st.phase === 'running' ? current(st) : null;
      var key = typeof ev.key === 'string' ? ev.key : c ? c.key : onExit(st) ? st.exit.key : null;
      if (c && key === c.key) {
        if (c.status === 'todo') { c.status = 'done'; c.alone = c.finish ? false : ev.alone === true; eff.push({ type: 'next-ready' }); }
      } else if (onExit(st) && key === st.exit.key) {
        // the exit question finished: before any deciding Check, this is the first Check and it found the problem
        // finished; after it, she fixed it (the result stays as first checked)
        if (!st.exit.decided) decide(st, eff, true, false);
        else if (!st.exit.ok) st.exit.fixed = true;
      } else if (key) outside(st, { key: key, alone: ev.alone }, true);
    } else if (st.phase !== 'running') {
      // every other event needs a running session
    } else if (type === 'review-done') {
      if (s.id === 'review') { st.review = { results: results(ev.results) }; advance(st, eff); }
    } else if (type === 'example-seen') {
      if (s.id === 'learn') { st.learn = { seen: !(ev.none === true) }; advance(st, eff); }
    } else if (type === 'next') {
      if (s.id === 'review') { st.review = { results: [] }; advance(st, eff); }
      else if (s.id === 'learn') { st.learn = { seen: true }; advance(st, eff); }
      else if (isProblemStep(s)) { c = current(st); if (c && c.status === 'todo') c.status = 'left'; advance(st, eff); }
      else if (s.id === 'exit' && !exitOpen(st)) advance(st, eff);
    } else if (type === 'confidence') {
      if (onExit(st) && !st.exit.decided && has(st.plan.rules.confidence, ev.level)) { st.exit.confidence = ev.level; eff.push({ type: 'confidence', level: ev.level }); }
    } else if (type === 'exit-press') {
      if (onExit(st) && !st.exit.decided) {
        if (checkNow(st)) eff.push({ type: 'check' });
        else { st.exit.asked = true; eff.push({ type: 'ask-confidence', key: KEYS.askFirst }); }
      }
    } else if (type === 'exit-checked') {
      if (onExit(st)) {
        var X = st.exit, verdict = typeof ev.verdict === 'string' ? ev.verdict : ev.ok === true ? 'right' : 'not-yet';
        if (X.decided) { if (verdict === 'right' && !X.ok) X.fixed = true; }   // the first Check decided: a later one never changes it
        else if (verdict === 'empty') eff.push({ type: 'exit-again', reason: 'empty', key: KEYS.empty });
        else if (verdict === 'unreadable') eff.push({ type: 'exit-again', reason: 'unreadable', key: KEYS.unreadable });
        else if (verdict === 'unfinished' && X.unfinished < st.plan.rules.unfinishedTries) { X.unfinished++; eff.push({ type: 'exit-again', reason: 'unfinished', key: KEYS.unfinished }); }
        else decide(st, eff, verdict === 'right', false);
      }
    } else if (type === 'exit-skip') {
      // hints asked for over lines typed: the engine has read them, and what it says of real work is the result
      if (onExit(st) && !st.exit.decided) decide(st, eff, ev.verdict === 'right', ev.verdict !== 'right' && ev.verdict !== 'not-yet');
    }
    return { state: st, effects: eff };
  }

  // What the page checked, as the exit question reads it (r: StepCheck.check's result): 'right' only when the problem
  // is finished with every line right; 'unfinished' when no line is flagged and the problem is not finished (every line
  // right so far; a story with its answer but no equation yet, 'need-equation'; a line that is not a whole step,
  // 'no-steps'); 'unreadable' / 'empty' are not a Check at all; anything else is 'not-yet'.
  function exitVerdict(r) {
    if (!r || r.state === 'empty') return 'empty';
    if (!r.ok || r.state === 'unreadable' || r.firstUnreadable >= 0) return 'unreadable';
    if (r.firstWrong >= 0) return 'not-yet';
    if (r.state === 'complete') return 'right';
    if (r.state === 'incomplete' || r.state === 'need-equation' || r.state === 'no-steps') return 'unfinished';
    return 'not-yet';
  }

  // ---------------------------------------------------------------- what the page shows
  function view(state) {
    var st = state || {}, P = st.plan;
    if (!valid(st) || st.phase === 'none') return { ok: false, phase: 'none', paused: false, step: null, line: [], hide: [], keep: [], problem: null, exit: null, canNext: false, canStop: false, canKeepGoing: false, canClose: false };
    var s = stepAt(st), id = s ? s.id : null, running = st.phase === 'running', lineId = id ? lineName(id, P.rules.mixedAs) : null, at = P.line.indexOf(lineId), c = current(st);
    var over = st.phase === 'done' || (st.phase === 'closed' && st.finished === true);
    var line = P.line.map(function (name, idx) {
      return { id: name, key: KEYS.steps[name] || null, state: over ? (name === 'done' ? 'now' : 'done') : at < 0 ? 'todo' : idx < at ? 'done' : idx === at ? 'now' : 'todo' };
    });
    var X = st.exit, open = id === 'exit' && exitOpen(st), hiding = running && open;
    var out = { ok: true, phase: st.phase, paused: st.phase === 'paused', target: P.target, firstSeen: P.firstSeen === true,
      step: id, lineStep: lineId, line: line, lineAt: at >= 0 ? at + 1 : null, lineOf: P.line.length,
      n: null, m: null, problem: null,
      // until the exit question's first deciding Check: everything the page must hide; reading help always stays
      hide: hiding ? P.rules.hide.slice() : [], keep: P.rules.keep.slice(),
      exit: null, next: null, canNext: false, canStop: running && id !== 'done', canKeepGoing: st.phase === 'paused', canClose: st.phase !== 'closed' };
    if (id === 'review') { out.m = s.count; }
    if (c) { out.n = st.problems.indexOf(c) + 1; out.m = st.problems.length; out.problem = { key: c.key, skill: c.skill, role: c.role, finish: c.finish, finished: c.status !== 'todo', other: c.other === true }; }   // other: mixed in from a skill not done yet
    if (id === 'exit' && X && !X.dropped) {
      out.problem = { key: X.key, skill: P.target, role: 'exit', finish: false, finished: X.decided && (X.ok || X.fixed) };
      out.exit = { key: X.key, choices: P.rules.confidence.map(function (lv) { return { level: lv, key: KEYS.confidence[lv] || null, picked: X.confidence === lv }; }),
        confidence: X.confidence, canPick: running && !X.decided, asked: X.asked, checkNow: running && !X.decided && checkNow(st), canSkip: running && !X.decided,
        decided: X.decided, ok: X.decided ? X.ok : null, skipped: X.skipped, guess: X.guess };
    }
    if (running) {
      if (id === 'review' || id === 'learn') out.next = 'go-on';
      else if (c) out.next = c.status === 'todo' ? 'leave' : 'go-on';
      else if (id === 'exit') out.next = open ? null : 'go-on';
      out.canNext = !!out.next;
    }
    return out;
  }

  // The exit question is a mixed solve (progress.done.varied) when the interleaved problems before it were finished, on
  // the student's own or with help: the page sends its solve with mixed: true then (step C2, the header above).
  function exitMixed(state) {
    var st = state || {}, n = 0, done = 0;
    if (!valid(st) || !st.exit) return false;
    st.problems.forEach(function (p) { if (p.role === 'mixed') { n++; if (p.status === 'done') done++; } });
    return n > 0 && done === n;
  }

  // ---------------------------------------------------------------- the closing screen
  function uniq(list) { var out = []; list.forEach(function (x) { if (x && !has(out, x)) out.push(x); }); return out; }
  function closing(state) {
    var st = state || {}, P = st.plan;
    if (!valid(st)) return { finished: false, target: null, practiced: [], reviewed: [], exit: null, sentence: null, extra: null };
    var X = st.exit, decided = !!X && X.decided && !X.dropped, practiced = [];
    st.problems.forEach(function (p) { if (p.status === 'done' || p.status === 'outside') practiced.push(p.skill); });
    if (decided || practiced.indexOf(P.target) >= 0) practiced.unshift(P.target);
    return { finished: st.phase === 'done' || (st.phase === 'closed' && st.finished === true), target: P.target, practiced: uniq(practiced),
      reviewed: uniq(((st.review && st.review.results) || []).map(function (r) { return r.id; })),
      // ONE sentence about "One more on your own", never a count of right answers; nothing when there was no exit question
      exit: decided ? (X.ok ? 'right' : 'not-yet') : null, sentence: decided ? (X.ok ? KEYS.right : KEYS.notYet) : null,
      // only when she was not very sure and solved it
      extra: decided && X.ok && X.confidence === 'not-very' ? KEYS.unsure : null };
  }

  // ---------------------------------------------------------------- the teacher's data (ids, counts, true / false)
  function teacherSummary(state) {
    var st = state || {}, P = st.plan;
    if (!valid(st)) return null;
    var X = st.exit, decided = !!X && X.decided && !X.dropped, rev = st.review ? st.review.results : null;
    var tally = function (role) {
      var t = { planned: 0, alone: 0, helped: 0, left: 0 };
      st.problems.forEach(function (p) {
        if (p.role !== role) return;
        t.planned++;
        if (p.status === 'done' || p.status === 'outside') t[p.alone ? 'alone' : 'helped']++;
        else if (p.status === 'left') t.left++;
      });
      return t;
    };
    var practice = tally('practice'), mixedT = tally('mixed'), worked = decided || practice.alone + practice.helped > 0;
    practice.lineOneDone = st.problems.some(function (p) { return p.role === 'practice' && p.finish && p.status !== 'todo'; });
    var out = { target: P.target, firstSeenToday: P.firstSeen === true, started: st.phase !== 'ready', stopped: st.phase === 'paused',
      finished: st.phase === 'done' || (st.phase === 'closed' && st.finished === true), steps: P.line.slice(),
      review: P.review ? { planned: P.review.count, done: !!rev, results: rev ? copy(rev) : [], stillGotIt: rev ? rev.filter(function (r) { return r.ok; }).length : 0, needsRefresh: rev ? rev.filter(function (r) { return !r.ok; }).length : 0 } : null,
      learn: P.learn ? { seen: !!(st.learn && st.learn.seen) } : null,
      practice: practice,
      mixed: P.mixed.length ? { skills: uniq(P.mixed.map(function (m) { return m.skill; })), planned: P.mixed.length, alone: mixedT.alone, helped: mixedT.helped, left: mixedT.left } : null,
      // the hand-off card's exit slot (src/progress.js handoff(), extra.exit): the target skill and the result as first checked
      exit: decided ? { id: P.target, ok: X.ok } : null,
      exitPlanned: !!P.exit, exitSkipped: decided && X.skipped, exitGuess: !!X && X.guess, exitLeftOut: !!X && !!X.dropped,
      confidence: decided ? X.confidence : null,
      // the target skill goes on the card's "Recheck on paper another day" list once it was worked on in the session
      recheck: worked ? [P.target] : [],
      // for the tutor view ONLY: never on the hand-off card, never shown to the student
      tutorOnly: {} };
    if (decided && !X.ok && !X.skipped && X.confidence === 'very') out.tutorOnly.sureButNotYet = true;
    if (decided && !X.ok && X.fixed) out.tutorOnly.fixedAfter = true;
    return out;
  }
  // English words for the teacher (never for the student): one clause for the hand-off card's "Details", and the tutor
  // view's lines (the private line only there). nameOf(id) -> a skill's English name.
  var SURE = { very: 'very sure', kind: 'kind of sure', 'not-very': 'not very sure' };
  function teacherWords(sum, nameOf) {
    if (!sum || !isObj(sum.practice)) return { details: '', tutor: [] };
    var name = function (id) { var n = typeof nameOf === 'function' ? nameOf(id) : null; return n || id; };
    var exitWords = sum.exit ? (sum.exit.ok ? 'solved on the first check' : sum.exitSkipped ? 'not yet (the student asked for hints first)' : 'not yet on the first check') : sum.exitPlanned ? (sum.exitLeftOut ? 'left out' : 'not reached') : 'none';
    var p = sum.practice, lines = [];
    var details = 'Today\'s session on ' + name(sum.target) + (sum.firstSeenToday ? ' (first seen in the app today)' : '') + ': ' +
      (sum.review && sum.review.done && sum.review.results.length ? 'review: still got it ' + sum.review.stillGotIt + ', needs a refresh ' + sum.review.needsRefresh + '; ' : '') + 'practice alone ' + p.alone + ', with help ' + p.helped +
      (sum.exit && sum.confidence ? '; before checking the exit question the student felt ' + SURE[sum.confidence] : '') + (sum.finished ? '.' : sum.started ? '; not finished.' : '; not started.');
    lines.push('Target skill: ' + name(sum.target) + (sum.firstSeenToday ? ' (first seen in the app today).' : '.'));
    if (sum.review) lines.push('Review: ' + (sum.review.done ? 'still got it ' + sum.review.stillGotIt + ', needs a refresh ' + sum.review.needsRefresh + (sum.review.results.length ? ' (' + sum.review.results.map(function (r) { return name(r.id) + ': ' + (r.ok ? 'still got it' : 'needs a refresh'); }).join('; ') + ')' : '') + '.' : 'not done.'));
    lines.push('Practice: alone ' + p.alone + ', with help ' + p.helped + (p.left ? ', left unfinished ' + p.left : '') + ' (of ' + p.planned + ')' + (p.lineOneDone ? '; problem 1 had line 1 done by the app.' : '.'));
    if (sum.mixed) lines.push('Mixed in from ' + sum.mixed.skills.map(name).join(', ') + ': ' + (sum.mixed.alone + sum.mixed.helped + sum.mixed.left > 1 || (sum.mixed.planned || 1) > 1 ? 'alone ' + sum.mixed.alone + ', with help ' + sum.mixed.helped + (sum.mixed.left ? ', left unfinished ' + sum.mixed.left : '') + ' (of ' + (sum.mixed.planned || 1) + ').'
      : sum.mixed.alone ? 'solved alone.' : sum.mixed.helped ? 'solved with help.' : sum.mixed.left ? 'left unfinished.' : 'not reached.'));
    lines.push('Exit question: ' + exitWords + (sum.exitGuess && sum.exit ? ' (a pick-one question).' : '.'));
    if (sum.confidence) lines.push('Before checking, the student felt: ' + SURE[sum.confidence] + '.');
    if (sum.tutorOnly && sum.tutorOnly.fixedAfter) lines.push('The student fixed the exit question afterwards (the result above is the first check).');
    if (sum.tutorOnly && sum.tutorOnly.sureButNotYet) lines.push('Private: very sure, but the exit question needs another look.');
    return { details: details, tutor: lines };
  }

  // ---------------------------------------------------------------- today's quest
  // The session is today's quest: what it adds to the quest's count. `problems`: session problems finished (practice,
  // the mixed one and a solved exit question), `alone` / `helped` of those; `target`: the same for the target skill only.
  function questCounts(state) {
    var st = state || {}, P = valid(st) ? st.plan : null, out = { skill: P ? P.target : null, planned: 0, problems: 0, alone: 0, helped: 0, target: { problems: 0, alone: 0, helped: 0 }, finished: false };
    if (!P) return out;
    var add = function (skill, alone) {
      out.problems++; out[alone ? 'alone' : 'helped']++;
      if (skill === P.target) { out.target.problems++; out.target[alone ? 'alone' : 'helped']++; }
    };
    out.planned = st.problems.length + (P.exit ? 1 : 0);
    st.problems.forEach(function (p) { if (p.status === 'done' || p.status === 'outside') add(p.skill, p.alone === true); });
    var X = st.exit;
    if (X && X.decided && !X.dropped && (X.ok || X.fixed)) add(P.target, X.ok === true);
    out.finished = st.phase === 'done' || (st.phase === 'closed' && st.finished === true);
    return out;
  }

  return { target: target, targetSource: targetSource, primary: primary, reviewCard: reviewCard, hasAttempts: hasAttempts, related: related, mixable: mixable, exitMixed: exitMixed, candidates: candidates,
    finishLine: finishLine, levelOf: levelOf, gather: gather, learnLines: learnLines, plan: plan, init: init, step: step, view: view, closing: closing, teacherSummary: teacherSummary,
    teacherWords: teacherWords, questCounts: questCounts, exitVerdict: exitVerdict, keys: KEYS, config: CONFIG.session, VERSION: VERSION };
}));
