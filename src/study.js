/*
 * Algebra Step Checker: the student page's side of the record by class number (step T5), as plain data. It does nothing
 * unless the class's server says the record is on (server/study.js, CLASS_STUDY=on), which needs the school's written yes.
 *
 *   numberOf(text) -> 1 to 40, or 0
 *   row(seen, c) -> { seen, body } the one message for a press of Check. seen: what the page remembers of this problem's
 *     checks (null at the start; it counts every check, so a number typed late has the real first check); c: { code, num, problem, skill, flagged, mistake, hintTop, assisted, finished, path,
 *     answerOnly }. Ids, counts and yes / no only. body is null when the skill is not known or the work is already finished
 *   readLink(search, has) -> [{ skill, n }] from ?checkin=<skill>.3,<skill>.2 (has(id): is it a skill of the map?), or []
 *   writeLink(asks) -> 'checkin=…'
 *   questions(asks, items, opts) -> [{ key, skill, text, textEs, story, storyEs }] held-out check-up items (data/diagnostic-items.json),
 *     never one a guess can answer, a graph or a meaning question; the ones in opts.used last. opts: { used, guess(text), rand() }
 *   init(questions), step(state, event), view(state): the check-in. Events: start, later, open, answer { ok, reason }, skip,
 *     stop, sent { ok: true | false | 'already' | 'over' }. It never says whether an answer was right: the teacher's page does.
 * A check-in question has no hint, example or coach. A typed answer is never kept here and never sent.
 * UMD (window.StepCheckStudy), plain ES5, no DOM, storage, clock or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckStudy = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAX_NUM = 40, MAX_ASKS = 10;
  // kinds with something to draw, or a choice: not for a typed question with no help
  var SKIP = ['graph', 'graph-choose', 'graph-compare', 'interpret', 'classify', 'data-association'];

  function numberOf(text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ''), n = /^\d{1,2}$/.test(s) ? Number(s) : 0;
    return n >= 1 && n <= MAX_NUM ? n : 0;
  }
  function row(seen, c) {
    var s = seen ? { who: seen.who, n: seen.n, first: seen.first, done: seen.done } : { who: '', n: 0, first: !c.flagged, done: false }, b, who = c.num ? c.code + ' ' + c.num : '';
    s.n++;
    if (!c.skill || s.done || !who) return { seen: s, body: null };
    // a problem belongs to the number it was first sent under: after a change of number or class it is sent no more, so no
    // student is given another's hints or first try
    s.who = s.who || who;
    if (s.who !== who) return { seen: s, body: null };
    b = { code: c.code, num: c.num, problem: c.problem, skill: c.skill, firstCheckRight: s.first, attempt: s.n, hintTop: Math.max(0, Math.min(5, c.hintTop || 0)), assisted: !!c.assisted };
    if (c.flagged && c.mistake) b.mistakes = [c.mistake];
    if (c.finished) { s.done = true; b.outcome = 'finished'; if (c.path) b.path = c.path; }
    if (c.answerOnly) b.answerOnly = true;
    return { seen: s, body: b };
  }

  function readLink(search, has) {
    var m = /[?&]checkin=([^&#]*)/.exec(search || ''), out = [], left = MAX_ASKS, v = '';
    if (!m) return out;
    try { v = decodeURIComponent(m[1]); } catch (e) { return out; }
    v.slice(0, 400).split(',').forEach(function (x) {
      var p = /^([a-z0-9-]+)\.([1-9])$/.exec(x), n = p ? Math.min(Number(p[2]), left) : 0;
      if (!n || !has(p[1]) || out.some(function (o) { return o.skill === p[1]; })) return;
      out.push({ skill: p[1], n: n }); left -= n;
    });
    return out;
  }
  function writeLink(asks) { return 'checkin=' + asks.map(function (a) { return a.skill + '.' + a.n; }).join(','); }

  function questions(asks, items, opts) {
    var used = opts.used || {}, out = [];
    asks.forEach(function (a) {
      var list = [], picked;
      items.forEach(function (it, i) {
        var key = 'item:' + it.skill + ':' + i;   // (the check-up's own name for it: src/diagnostic.js)
        if (it.skill !== a.skill || SKIP.indexOf(it.kind) >= 0 || /[[\]|{}]/.test(it.story || it.text) || opts.guess(it.text)) return;
        list.push({ key: key, skill: it.skill, text: it.text, textEs: it.textEs || null, story: it.story || null, storyEs: it.storyEs || null, level: it.level || 1, at: opts.rand() + (used[key] ? 1 : 0) });
      });
      picked = list.sort(function (x, y) { return x.at - y.at; }).slice(0, a.n).sort(function (x, y) { return x.level - y.level; });
      picked.forEach(function (q) { out.push({ key: q.key, skill: q.skill, text: q.text, textEs: q.textEs, story: q.story, storyEs: q.storyEs }); });
    });
    return out;
  }

  // solved, with the arithmetic left as it is ("x = 6/4"): the engine found the line equal to the problem and no letter is
  // left on the other side
  function solved(typed) { return /^\s*[a-z]\s*(?:=|[<>≤≥]=?)\s*[^a-z=<>≤≥]+$/i.test(typed); }
  function init(qs) { return { phase: qs.length ? 'offer' : 'none', qs: qs, at: 0, tries: 0, note: '', results: [], sent: null }; }
  function step(st, ev) {
    var s = {}, fx = [], k, q;
    for (k in st) s[k] = st[k];
    s.results = st.results.slice();
    function next(right) {
      q = s.qs[s.at];
      s.results.push({ skill: q.skill, right: right });
      s.at++; s.tries = 0; s.note = '';
      if (s.at >= s.qs.length) end();
    }
    function end() { s.phase = 'done'; s.note = ''; if (s.results.length) { s.sent = 'going'; fx.push({ type: 'send', questions: s.results.slice() }); } }
    if (ev.type === 'start' && (s.phase === 'offer' || s.phase === 'away')) s.phase = 'question';
    else if (ev.type === 'later' && s.phase === 'offer') s.phase = 'away';
    else if (ev.type === 'open' && s.phase === 'away') s.phase = 'offer';
    else if (ev.type === 'answer' && s.phase === 'question') {
      // an empty box asks again each time; typing that can't be read gets one more try. A step on the way ("2x = 6") is
      // not yet, with no word about it: a note there would say that the step is right
      if (ev.reason === 'empty') s.note = 'empty';
      else if (ev.reason === 'unreadable' && !s.tries) { s.tries = 1; s.note = 'unreadable'; }
      else next(ev.ok === true);
    } else if (ev.type === 'skip' && s.phase === 'question') next(false);
    else if (ev.type === 'stop' && s.phase === 'question') end();
    else if (ev.type === 'sent' && s.phase === 'done') s.sent = ev.ok === true ? 'yes' : ev.ok === 'already' || ev.ok === 'over' ? ev.ok : 'no';
    else if (ev.type === 'again' && s.phase === 'done' && s.sent === 'no') { s.sent = 'going'; fx.push({ type: 'send', questions: s.results.slice() }); }
    return { state: s, effects: fx };
  }
  function view(s) {
    return { phase: s.phase, total: s.qs.length, number: s.phase === 'question' ? s.at + 1 : 0, question: s.phase === 'question' ? s.qs[s.at] : null, last: s.at === s.qs.length - 1, note: s.note, sent: s.sent, answered: s.results.length };
  }
  return { numberOf: numberOf, row: row, readLink: readLink, writeLink: writeLink, questions: questions, solved: solved, init: init, step: step, view: view, MAX_NUM: MAX_NUM };
}));
