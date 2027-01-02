/*
 * Algebra Step Checker: the class plan, the groups and each student's progress for the Teacher app, as plain data.
 * Fixed rules over what the math engine saw; no AI decides anything here, and every suggestion carries the code and the
 * counts behind it. UMD (Node require / window.StepCheckTeacherProgress), plain ES5, no DOM, storage, clock or network.
 *
 * The record (the same shape for the made-up sample class of scripts/sample-class.js and for a real one):
 *   { today: 'YYYY-MM-DD', unit?: id, students: [{ num, name? }],
 *     rows: [{ day, num, problem, skill, firstCheckRight, attempt, hintTop, assisted, mistakes?, outcome?, path?, answerOnly? }],
 *       one row per press of Check, in the order they came. attempt is 1, 2, 3 … on one problem, outcome 'finished' on the
 *       check that finished it, path how (the words of server/classes.js: clean, alone, help, shown, answer)
 *     checkins: [{ day, num, skill, right }]   one row per check-in question (no hints, no examples) }
 *   It holds ids, counts, days and yes / no: never a line of work, an answer, a problem's text or a time of day.
 *
 *  - model(record, map, opts) reads it once. map: { skills: [{ id, unit, needs: [ids], extra? }] in the map's order,
 *    levels?: { problemId: [skill, level] } }; opts: { config, rules } (rules: { stuck, sameMistake, answerGuessing } of
 *    src/tree-config.js)
 *  - state(m, num, skill, asOf?) -> { state, alone, days, tried, helped, checkins, mistake?, … } with state one of STATES:
 *    'none', 'little', 'working', 'help', 'recheck', 'got'
 *  - gaps(m, num, skill) the earlier skills that hold this student back, nearest first; ready(m, num, skill)
 *  - unitOf(m), classSkill(m, unit?) -> { skill, why, … }; roadmap(m, unit?) the unit's skills with the class's counts
 *  - plan(m, edits?) the week: { unit, skill, why, groups, days, next, edits }. edits is a list of what the teacher changed
 *    ({ do: 'skill' | 'move' | 'swap' | 'remove' | 'unit', … }, EDITS below); taking the last one off is undo, and an edit
 *    that no longer fits is left out and named in `skipped`
 *  - grid(m, unit?, sort?) the skills table; weeks(m, num?) the weekly points; student(m, num) one student's page
 *  - compare(m, action) "Did it work?": check-ins before and after, never a claim about why
 *  - unpack(packed) the record from the sample class's short form; check(record, map) the reasons a record is refused
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./teacher-progress-config.js'));
  else root.StepCheckTeacherProgress = factory(root.StepCheckTeacherProgressConfig);
}(typeof self !== 'undefined' ? self : this, function (CONFIG) {
  'use strict';

  var STATES = ['none', 'little', 'working', 'help', 'recheck', 'got'];
  var PATHS = ['clean', 'alone', 'help', 'shown', 'answer'];
  var GROUPS = ['earlier', 'track', 'more'];
  var LESSONS = ['small-group', 'reteach', 'warm-up', 'one-on-one', 'practice', 'other'];
  var ROW = ['day', 'num', 'problem', 'skill', 'firstCheckRight', 'attempt', 'hintTop', 'assisted', 'mistakes', 'outcome', 'path', 'answerOnly'];
  var CHECKIN = ['day', 'num', 'skill', 'right'];
  var DAY_MS = 86400000;

  function has(list, x) { return list.indexOf(x) >= 0; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isDay(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && dayOf(ms(s)) === s; }
  function ms(day) { var p = day.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function dayOf(t) { return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : ''; }
  function addDays(day, n) { return dayOf(ms(day) + n * DAY_MS); }
  function between(a, b) { return Math.round((ms(b) - ms(a)) / DAY_MS); }
  function monday(day) { return addDays(day, -((new Date(ms(day)).getUTCDay() + 6) % 7)); }
  function uniq(list) { var out = []; list.forEach(function (x) { if (!has(out, x)) out.push(x); }); return out; }
  function share(a, b) { return b ? a / b : 0; }
  function count(list, f) { var n = 0; list.forEach(function (x) { if (f(x)) n++; }); return n; }

  // ---- reading the record

  // Why a record is refused: '' when it is fine. Any field it does not list is refused, so a name or a line of work can
  // never ride along in a row.
  function check(rec, map) {
    if (!rec || typeof rec !== 'object') return 'not a record';
    if (!isDay(rec.today)) return 'no day';
    if (!(rec.students instanceof Array) || !(rec.rows instanceof Array) || !(rec.checkins instanceof Array)) return 'a list is missing';
    var ids = {}, nums = {}, i, k, r;
    map.skills.forEach(function (s) { ids[s.id] = true; });
    for (i = 0; i < rec.students.length; i++) {
      var n = rec.students[i].num;
      if (!(n >= 1 && n <= 40 && Math.floor(n) === n) || nums[n]) return 'a class number that is not one of 1 to 40, or used twice';
      nums[n] = true;
    }
    for (i = 0; i < rec.rows.length; i++) {
      r = rec.rows[i];
      for (k in r) if (own(r, k) && !has(ROW, k)) return 'a field that is not listed: ' + k;
      if (!isDay(r.day) || !nums[r.num] || !own(ids, r.skill) || typeof r.problem !== 'string' || !(r.attempt >= 1)) return 'a row that does not read';
      if (r.path !== undefined && (r.outcome !== 'finished' || !has(PATHS, r.path))) return 'a path that does not read';
    }
    for (i = 0; i < rec.checkins.length; i++) {
      r = rec.checkins[i];
      for (k in r) if (own(r, k) && !has(CHECKIN, k)) return 'a field that is not listed: ' + k;
      if (!isDay(r.day) || !nums[r.num] || !own(ids, r.skill) || typeof r.right !== 'boolean') return 'a check-in that does not read';
    }
    return '';
  }

  // The sample class in short: one list per problem, [day index, num, problem index, checks, path index or -1, hintTop,
  // mistake indexes of each check that had one …], turned into the rows the page of a student would have sent.
  function unpack(p) {
    var rows = [], checkins = [];
    p.work.forEach(function (w) {
      var checks = w[3], path = w[4] >= 0 ? PATHS[w[4]] : null, slips = w.slice(6), i, row;
      for (i = 1; i <= checks; i++) {
        row = { day: p.days[w[0]], num: w[1], problem: p.problems[w[2]][0], skill: p.skills[p.problems[w[2]][1]], firstCheckRight: !slips.length,
          attempt: i, hintTop: i === 1 && checks > 1 ? 0 : w[5], assisted: path === 'help' || path === 'shown' || (!path && w[5] > 0) };
        if (slips[i - 1] !== undefined) row.mistakes = [p.mistakes[slips[i - 1]]];
        if (i === checks && path) { row.outcome = 'finished'; row.path = path; if (path === 'answer') row.answerOnly = true; }
        rows.push(row);
      }
    });
    p.checkins.forEach(function (c) { checkins.push({ day: p.days[c[0]], num: c[1], skill: p.skills[c[2]], right: c[3] === 1 }); });
    return { today: p.today, unit: p.unit, students: p.students.map(function (s) { return { num: s[0], name: s[1] }; }), rows: rows, checkins: checkins };
  }

  function model(rec, map, opts) {
    var o = opts || {}, m = { today: rec.today, unit: rec.unit || '', config: o.config || CONFIG, rules: o.rules || {}, students: rec.students.slice(),
      skills: map.skills, byId: {}, units: [], at: {}, tries: {}, tests: {}, memo: {}, levels: map.levels || {} };
    map.skills.forEach(function (s, i) { m.byId[s.id] = s; m.at[s.id] = i; if (!has(m.units, s.unit)) m.units.push(s.unit); });
    m.students.forEach(function (s) { m.tries[s.num] = {}; m.tests[s.num] = {}; });
    // one try per problem: it starts at attempt 1 and ends with its last check
    var openTry = {};
    rec.rows.forEach(function (r) {
      var mine = m.tries[r.num], k = r.num + ' ' + r.problem + ' ' + r.skill, t = openTry[k];
      if (!mine) return;
      if (!t || r.attempt === 1) {
        t = openTry[k] = { problem: r.problem, skill: r.skill, day: r.day, first: !!r.firstCheckRight, checks: 0, hint: 0, mistakes: [], path: null, assisted: false, answerOnly: false };
        (mine[r.skill] = mine[r.skill] || []).push(t);
      }
      t.day = r.day; t.checks++; t.hint = Math.max(t.hint, r.hintTop || 0);
      if (r.assisted) t.assisted = true;
      if (r.answerOnly) t.answerOnly = true;
      (r.mistakes || []).forEach(function (x) { if (!has(t.mistakes, x)) t.mistakes.push(x); });
      if (r.outcome === 'finished') t.path = r.path || (t.assisted ? 'help' : 'alone');
    });
    // one entry per check-in day and skill
    rec.checkins.forEach(function (c) {
      var mine = m.tests[c.num], list, d;
      if (!mine) return;
      list = mine[c.skill] = mine[c.skill] || [];
      d = list[list.length - 1];
      if (!d || d.day !== c.day) { d = { day: c.day, right: 0, of: 0 }; list.push(d); }
      d.of++; if (c.right) d.right++;
    });
    return m;
  }

  function triesOf(m, num, skill, asOf) { return ((m.tries[num] || {})[skill] || []).filter(function (t) { return !asOf || t.day <= asOf; }); }
  function testsOf(m, num, skill, asOf) { return ((m.tests[num] || {})[skill] || []).filter(function (t) { return !asOf || t.day <= asOf; }); }
  function isAlone(t) { return !t.assisted && (t.path === 'clean' || t.path === 'alone'); }
  // a check-in day says something only when most of its questions on the skill went one way: 1, 0 or -1
  function passed(m, d) { var s = d.right / d.of; return s >= m.config.state.got.pass - 1e-9 ? 1 : s < m.config.state.miss - 1e-9 ? -1 : 0; }
  // a student the record knows anything about
  function seen(m, num) { var k; for (k in m.tries[num]) return true; for (k in m.tests[num]) return true; return false; }

  // ---- one student on one skill

  function state(m, num, skill, asOf) {
    var key = num + ' ' + skill + ' ' + (asOf || '');
    if (own(m.memo, key)) return m.memo[key];
    var C = m.config.state, R = m.rules, T = triesOf(m, num, skill, asOf), D = testsOf(m, num, skill, asOf), questions = 0, out, i;
    D.forEach(function (d) { questions += d.of; });
    var alone = T.filter(isAlone), days = uniq(alone.map(function (t) { return t.day; })), different = uniq(alone.map(function (t) { return t.problem; }));
    out = { state: 'working', tried: T.length, alone: different.length, days: days.length, helped: count(T, function (t) { return t.path && !isAlone(t); }), open: count(T, function (t) { return !t.path; }),
      questions: questions, checkins: D.length, last: '', mistake: null, flags: [] };
    if (T.length) out.last = T[T.length - 1].day;
    if (D.length && D[D.length - 1].day > out.last) out.last = D[D.length - 1].day;
    // check-in days in a row, from the latest back: passed, or not
    var told = D.filter(function (d) { return passed(m, d) !== 0; }), run = 0, way = told.length ? passed(m, told[told.length - 1]) : 0;
    for (i = told.length - 1; i >= 0 && passed(m, told[i]) === way; i--) run++;
    out.passedRun = way > 0 ? run : 0; out.missedRun = way < 0 ? run : 0;
    // since the last problem solved alone: how many tried, how many shown in full; the same mistake since the last two
    // solved alone one after the other
    var since = 0, shown = 0, guesses = 0, slips = {};
    for (i = T.length - 1; i >= 0 && !isAlone(T[i]); i--) { since++; if (T[i].path === 'shown') shown++; }
    for (i = T.length - 1; i >= 0 && !(isAlone(T[i]) && i > 0 && isAlone(T[i - 1])); i--) {
      T[i].mistakes.forEach(function (x) { slips[x] = (slips[x] || 0) + 1; });
      if (T[i].answerOnly) guesses++;
    }
    var same = R.sameMistake || { times: 3, skip: [] }, stuck = R.stuck || { attempts: 8, fullSolutions: 2 }, guess = R.answerGuessing || { times: 1 };
    Object.keys(slips).sort().forEach(function (x) { if (!has(same.skip || [], x) && slips[x] >= same.times && (!out.mistake || slips[x] > out.mistake.n)) out.mistake = { id: x, n: slips[x] }; });
    if (since >= stuck.attempts || shown >= stuck.fullSolutions) out.flags.push('stuck');
    if (out.mistake) out.flags.push('same-mistake');
    if (guesses >= guess.times) out.flags.push('answer-guessing');
    if (out.missedRun >= C.checkinMisses) out.flags.push('missed-checkins');
    // solved alone after the last check-in day that was not passed
    var newer = out.missedRun ? uniq(alone.filter(function (t) { return t.day > told[told.length - 1].day; }).map(function (t) { return t.problem; })).length : 0;
    var did = (out.alone >= C.got.alone && out.days >= C.got.days) || out.passedRun >= C.got.checkins;
    if (!T.length && !D.length) out.state = 'none';
    else if (T.length + questions < C.minSeen) out.state = 'little';
    else if (out.missedRun && newer < C.clearAlone && did) out.state = out.missedRun >= C.checkinMisses ? 'help' : 'recheck';
    else if (did && !has(out.flags, 'stuck')) out.state = 'got';
    else if (has(out.flags, 'stuck') || out.mistake || (out.missedRun >= C.checkinMisses && newer < C.clearAlone)) out.state = 'help';
    return (m.memo[key] = out);
  }
  function lately(m, num, skill) { var l = state(m, num, skill).last; return !!l && between(l, m.today) <= m.config.pick.lately; }
  function isGot(m, num, skill) { return state(m, num, skill).state === 'got'; }

  // The share of the students with any work who have a skill
  function gotShare(m, skill) { var S = active(m); return share(count(S, function (s) { return isGot(m, s.num, skill); }), S.length); }
  function active(m) { return m.active || (m.active = m.students.filter(function (s) { return seen(m, s.num); })); }

  // The earlier skills that hold a student back from `skill`, nearest first: one they need help with, one a later check-in
  // asked again, or one most of the class has done and this student has no work on. Under a skill that needs help, a
  // skill of trouble it rests on comes first. Under a skill the student has, only one they needed help with lately counts
  // (they have shown the rest works). A skill nobody has data on is never called a gap: it is `unknown`.
  function gaps(m, num, skill) {
    var out = [], unknown = [], done = {};
    function trouble(id) {
      var st = state(m, num, id).state;
      if (st === 'help' || st === 'recheck') return st;
      if ((st === 'none' || st === 'little') && m.byId[id].unit === m.byId[skill].unit && gotShare(m, id) >= m.config.pick.missed) return 'missed';
      return '';
    }
    function walk(id, depth, had) {
      m.byId[id].needs.forEach(function (n) {
        if (done[n] || !m.byId[n]) return;
        done[n] = true;
        var why = trouble(n), at = out.length;
        if (had && !(why === 'help' && lately(m, num, n))) why = '';
        if (why) out.push({ skill: n, why: why, depth: depth, under: false });
        else if (has(['none', 'little'], state(m, num, n).state)) unknown.push(n);
        walk(n, depth + 1, had || isGot(m, num, n));
        if (why && out.length > at + 1) out[at].under = true;
      });
    }
    walk(skill, 1, false);
    out.sort(function (a, b) { return a.depth - b.depth || m.at[a.skill] - m.at[b.skill]; });
    return { list: out, unknown: unknown };
  }
  function ready(m, num, skill) { return !gaps(m, num, skill).list.length; }
  // where to start: the first gap with no gap of its own under it
  function startAt(list) { var i; for (i = 0; i < list.length; i++) if (!list[i].under) return list[i]; return list[0] || null; }

  // ---- the class

  function unitSkills(m, unit) { return m.skills.filter(function (s) { return s.unit === unit; }); }
  function unitOf(m) {
    if (m.unit && has(m.units, m.unit)) return m.unit;
    var from = addDays(m.today, -m.config.recentDays), n = {}, best = '';
    m.students.forEach(function (s) { Object.keys(m.tries[s.num]).forEach(function (id) { m.tries[s.num][id].forEach(function (t) { if (t.day > from) { var u = m.byId[id].unit; n[u] = (n[u] || 0) + 1; } }); }); });
    m.units.forEach(function (u) { if (n[u] && (!best || n[u] > n[best])) best = u; });
    return best || m.units[0];
  }
  function tally(m, skill) {
    var c = { none: 0, little: 0, working: 0, help: 0, recheck: 0, got: 0, ready: 0, of: active(m).length };
    active(m).forEach(function (s) { c[state(m, s.num, skill).state]++; if (ready(m, s.num, skill)) c.ready++; });
    return c;
  }
  function roadmap(m, unit, current) {
    return unitSkills(m, unit || unitOf(m)).map(function (s) {
      var c = tally(m, s.id);
      return { skill: s.id, extra: !!s.extra, counts: c, done: c.of > 0 && share(c.of - c.got, c.of) < m.config.pick.open, now: s.id === current };
    });
  }
  // The skill for the class, with the code of the sentence that says why:
  //  'next' (most are ready, most have not finished), 'most-ready' (none reaches the share: the one most are ready for),
  //  'unit-done' (most have every skill of the unit: the next unit's first), 'all-done' (the same, with no unit after it:
  //  its last skill), 'no-data', 'teacher'
  function classSkill(m, unit, not) {
    var u = unit || unitOf(m), P = m.config.pick, list = unitSkills(m, u).filter(function (s) { return !s.extra && !has(not || [], s.id); }), n = active(m).length, best = null, pick = null;
    if (!list.length) return null;
    if (!n) return { unit: u, skill: list[0].id, why: 'no-data', counts: tally(m, list[0].id) };
    list.forEach(function (s) {
      var c = tally(m, s.id);
      if (share(c.of - c.got, c.of) < P.open) return;
      if (!pick && share(c.ready, c.of) >= P.ready) pick = { unit: u, skill: s.id, why: 'next', counts: c };
      if (!best || c.ready > best.counts.ready) best = { unit: u, skill: s.id, why: 'most-ready', counts: c };
    });
    if (pick || best) return pick || best;
    var at = m.units.indexOf(u) + 1;
    if (at < m.units.length && !not) { var after = classSkill(m, m.units[at], []); if (after) { after.why = 'unit-done'; return after; } }
    return { unit: u, skill: list[list.length - 1].id, why: 'all-done', counts: tally(m, list[list.length - 1].id) };
  }

  // Each student's place for a class skill. earlier: why + the skill to start at; more: why 'got'; track: why 'ready',
  // 'working', 'help' (this very skill, with nothing earlier behind it) or 'no-data'.
  function place(m, num, skill) {
    var st = state(m, num, skill), g, at;
    if (!seen(m, num)) return { num: num, group: 'track', skill: skill, why: 'no-data', state: st.state };
    g = gaps(m, num, skill);
    // a student who has the skill goes on, unless an earlier one needs help right now
    at = startAt(st.state === 'got' ? g.list.filter(function (x) { return x.why === 'help' && lately(m, num, x.skill); }) : g.list);
    if (!at && st.state === 'got') return { num: num, group: 'more', skill: skill, why: 'got', state: st.state };
    if (at) {
      return { num: num, group: 'earlier', skill: at.skill, why: at.why, state: st.state, mistake: state(m, num, at.skill).mistake, gaps: g.list.map(function (x) { return x.skill; }) };
    }
    // stuck on the skill itself, with no gap seen under it: the nearest earlier skill is where to start again
    if (has(st.flags, 'stuck') && m.byId[skill].needs.length) {
      var weak = m.byId[skill].needs.filter(function (n) { return !!m.byId[n]; }).sort(function (a, b) { return state(m, num, a).alone - state(m, num, b).alone || m.at[b] - m.at[a]; })[0];
      if (weak) return { num: num, group: 'earlier', skill: weak, why: 'stuck', state: st.state, mistake: st.mistake, gaps: [weak] };
    }
    return { num: num, group: 'track', skill: skill, why: st.state === 'help' ? 'help' : st.state === 'none' ? 'ready' : 'working', state: st.state, mistake: st.mistake, unknown: g.unknown };
  }

  // { mistakeId: problems it came up in } for some students, in the last n days (the shape src/reteach.js pick() takes)
  function mistakes(m, nums, days, skills) {
    var from = addDays(m.today, -days), out = {};
    nums.forEach(function (num) {
      Object.keys(m.tries[num] || {}).forEach(function (id) {
        if (skills && !has(skills, id)) return;
        m.tries[num][id].forEach(function (t) { if (t.day > from) t.mistakes.forEach(function (x) { out[x] = (out[x] || 0) + 1; }); });
      });
    });
    return out;
  }
  function topMistakes(m, counts) {
    var skip = (m.rules.sameMistake && m.rules.sameMistake.skip) || ['other'];
    return Object.keys(counts).filter(function (x) { return !has(skip, x); }).sort(function (a, b) { return counts[b] - counts[a] || (a < b ? -1 : 1); }).map(function (x) { return { id: x, n: counts[x] }; });
  }
  // the skill most of the class has that it has met least recently: what a warm-up brings back
  function olderSkill(m, not) {
    var C = m.config.older, best = null;
    m.skills.forEach(function (s) {
      if (has(not, s.id) || s.extra || gotShare(m, s.id) < C.share) return;
      var last = '';
      active(m).forEach(function (x) { var l = state(m, x.num, s.id).last; if (l > last) last = l; });
      if (!last || between(last, m.today) < C.days) return;
      if (!best || last < best.last) best = { skill: s.id, last: last, days: between(last, m.today) };
    });
    return best;
  }

  // ---- the week

  // What a teacher can change. Each is checked against the plan as it stands; the ones that no longer fit are `skipped`.
  //  { do: 'unit', unit }            plan from another unit (the skill is picked again)
  //  { do: 'skill', skill }          another skill for the class (the groups are worked out again)
  //  { do: 'move', num, to }         a student to another group ('earlier' | 'track' | 'more')
  //  { do: 'swap', a, b }            two days trade places ('mon' … 'fri')
  //  { do: 'remove', day, part }     leave out a day's 'warm' or 'main'; { do: 'put', day, part } puts it back
  function plan(m, edits) {
    var unit = '', skill = '', moves = {}, order = m.config.week.map(function (w) { return w.day; }), off = {}, skipped = [], used = [], picked;
    (edits || []).forEach(function (e, i) {
      var ok = true, a, b;
      if (e.do === 'unit') { ok = has(m.units, e.unit); if (ok) { unit = e.unit; skill = ''; moves = {}; } }
      else if (e.do === 'skill') { ok = own(m.byId, e.skill); if (ok) { skill = e.skill; unit = m.byId[skill].unit; moves = {}; } }
      else if (e.do === 'move') { ok = has(GROUPS, e.to) && own(m.tries, e.num); if (ok) moves[e.num] = e.to; }
      else if (e.do === 'swap') { a = order.indexOf(e.a); b = order.indexOf(e.b); ok = a >= 0 && b >= 0 && a !== b; if (ok) { order[a] = e.b; order[b] = e.a; } }
      else if (e.do === 'remove' || e.do === 'put') { ok = has(order, e.day) && (e.part === 'warm' || e.part === 'main'); if (ok) off[e.day + ' ' + e.part] = e.do === 'remove'; }
      else ok = false;
      if (ok) used.push(e); else skipped.push(i);
    });
    if (skill) picked = { unit: unit, skill: skill, why: 'teacher', counts: tally(m, skill) };
    else picked = classSkill(m, unit || undefined);
    var S = picked.skill, places = m.students.map(function (s) { return place(m, s.num, S); });
    places.forEach(function (p) {
      var to = moves[p.num];
      if (!to || to === p.group) return;
      p.was = p.group; p.group = to; p.moved = true;
      // a student moved into "needs an earlier skill" by hand starts at the skill's first earlier skill
      if (to === 'earlier') p.skill = nearest(m, p.num, S); else p.skill = S;
    });
    var groups = GROUPS.map(function (id) {
      var mine = places.filter(function (p) { return p.group === id; }), by = {}, sets;
      mine.forEach(function (p) { (by[p.skill] = by[p.skill] || []).push(p); });
      sets = Object.keys(by).sort(function (a, b) { return by[b].length - by[a].length || m.at[a] - m.at[b]; }).map(function (k) { return { skill: k, students: by[k] }; });
      var counts = mistakes(m, mine.map(function (p) { return p.num; }), m.config.recentDays);
      return { id: id, size: mine.length, sets: sets, mistakes: counts, top: topMistakes(m, counts)[0] || null, level: id === 'more' ? m.config.links.harder : 0 };
    });
    var all = topMistakes(m, mistakes(m, m.students.map(function (s) { return s.num; }), m.config.recentDays)), turn = 0;
    var first = groups[0].sets[0] ? groups[0].sets[0].skill : null, older = olderSkill(m, [S, first]);
    var fallback = nearest(m, null, S);
    var what = {};
    m.config.week.forEach(function (w) {
      var warm = null;
      if (w.warm === 'earlier') warm = first || fallback !== S ? { kind: 'earlier', skill: first || fallback } : null;
      else if (w.warm === 'mistake') { if (all[turn]) warm = { kind: 'mistake', mistake: all[turn].id, n: all[turn].n }; turn++; }
      else if (w.warm === 'older' && older) warm = { kind: 'older', skill: older.skill, days: older.days };
      what[w.day] = { from: w.day, warm: warm, main: { kind: w.main, skill: S } };
      if (w.main === 'checkin') what[w.day].main.questions = older ? [{ skill: S, n: m.config.checkin.current }, { skill: older.skill, n: m.config.checkin.older }] : [{ skill: S, n: m.config.checkin.current + m.config.checkin.older }];
      if (w.main === 'mixed') what[w.day].main.older = older ? older.skill : null;
    });
    var start = nextMonday(m.today), days = m.config.week.map(function (w, i) {
      var d = what[order[i]], x = { day: w.day, date: addDays(start, i), from: d.from, warm: d.warm, main: d.main, off: [] };
      if (off[w.day + ' warm'] && x.warm) { x.off.push('warm'); }
      if (off[w.day + ' main']) { x.off.push('main'); }
      return x;
    });
    return { unit: picked.unit, skill: S, why: picked.why, counts: picked.counts, start: start, groups: groups, days: days, next: ahead(m, picked.unit, S), older: older, edits: used, skipped: skipped };
  }
  function nextMonday(day) { var mon = monday(day); return mon === day ? day : addDays(mon, 7); }
  // the earlier skill a student has the least on (or, for the class, the last one the skill rests on); the skill itself when it rests on none
  function nearest(m, num, skill) {
    var n = m.byId[skill].needs.filter(function (x) { return !!m.byId[x]; });
    if (!n.length) return skill;
    return n.sort(function (a, b) { return (num === null ? gotShare(m, a) - gotShare(m, b) : state(m, num, a).alone - state(m, num, b).alone) || m.at[b] - m.at[a]; })[0];
  }
  // the class skills that come after this week's, in the map's order, each only once what it rests on is done or planned
  function ahead(m, unit, skill) {
    var out = [], planned = [skill], list = unitSkills(m, unit).filter(function (s) { return !s.extra; });
    list.forEach(function (s) {
      if (out.length >= m.config.pick.ahead || s.id === skill || share(active(m).length - Math.round(gotShare(m, s.id) * active(m).length), active(m).length || 1) < m.config.pick.open) return;
      var fits = s.needs.every(function (n) { return has(planned, n) || m.byId[n].unit !== unit || gotShare(m, n) >= 1 - m.config.pick.open; });
      if (fits) { out.push({ skill: s.id, counts: tally(m, s.id) }); planned.push(s.id); }
    });
    return out;
  }

  // ---- the skills table

  var NEED = { help: 3, recheck: 2, working: 0, little: 0, none: 0, got: 0 };
  function grid(m, unit, sort) {
    var skills = unitSkills(m, unit || unitOf(m)).filter(function (s) { return !s.extra; }).map(function (s) { return s.id; });
    var rows = m.students.map(function (s) {
      var cells = skills.map(function (k) { return state(m, s.num, k); }), need = 0, got = 0;
      cells.forEach(function (c) { need += NEED[c.state]; if (c.state === 'got') got++; });
      return { num: s.num, name: s.name || '', cells: cells, need: need, got: got, seen: seen(m, s.num) };
    });
    rows.sort(function (a, b) { return (sort === 'need' ? b.need - a.need || a.got - b.got : sort === 'got' ? b.got - a.got : 0) || a.num - b.num; });
    return { skills: skills, rows: rows, counts: skills.map(function (k) { return tally(m, k); }) };
  }

  // ---- over time

  function firstDay(m) {
    var d = m.today;
    m.students.forEach(function (s) { [m.tries, m.tests].forEach(function (where) { Object.keys(where[s.num]).forEach(function (k) { where[s.num][k].forEach(function (x) { if (x.day < d) d = x.day; }); }); }); });
    return d;
  }
  // One point a week, for one student or (num left out) the class: the check-in, and practice kept apart from it
  function weeks(m, num) {
    var from = monday(m.first || (m.first = firstDay(m))), out = [], who = num === undefined || num === null ? m.students : m.students.filter(function (s) { return s.num === num; });
    for (var w = from; w <= m.today; w = addDays(w, 7)) out.push({ week: w, n: out.length + 1, checkin: { right: 0, of: 0 }, practice: { tried: 0, alone: 0, helped: 0, open: 0, first: 0 }, got: 0 });
    who.forEach(function (s) {
      Object.keys(m.tries[s.num]).forEach(function (id) { m.tries[s.num][id].forEach(function (t) {
        var p = out[Math.floor(between(from, t.day) / 7)].practice;
        p.tried++; if (isAlone(t)) p.alone++; else if (t.path) p.helped++; else p.open++;
        if (t.first && t.path && !t.assisted) p.first++;
      }); });
      Object.keys(m.tests[s.num]).forEach(function (id) { m.tests[s.num][id].forEach(function (d) { var c = out[Math.floor(between(from, d.day) / 7)].checkin; c.right += d.right; c.of += d.of; }); });
      var mine = uniq(Object.keys(m.tries[s.num]).concat(Object.keys(m.tests[s.num])));
      out.forEach(function (x) { var end = addDays(x.week, 6); x.got += count(mine, function (id) { return state(m, s.num, id, end < m.today ? end : undefined).state === 'got'; }); });
    });
    return out;
  }
  // The direction of the check-ins: null until there are enough weeks; the slope is least squares, in share of right a week
  function trend(m, list) {
    var C = m.config.student, P = list.filter(function (w) { return w.checkin.of > 0; }).map(function (w) { return [w.n, w.checkin.right / w.checkin.of]; }), n = P.length, mx = 0, my = 0, up = 0, down = 0;
    if (n < C.trendWeeks) return { way: 'too-early', weeks: n, need: C.trendWeeks };
    P.forEach(function (p) { mx += p[0] / n; my += p[1] / n; });
    P.forEach(function (p) { up += (p[0] - mx) * (p[1] - my); down += (p[0] - mx) * (p[0] - mx); });
    var k = down ? up / down : 0;
    return { way: k >= C.trendStep ? 'up' : k <= -C.trendStep ? 'down' : 'level', slope: k, at0: my - k * mx, weeks: n };
  }
  function student(m, num) {
    var C = m.config.student, W = weeks(m, num), tests = W.filter(function (w) { return w.checkin.of > 0; }), under = 0, i;
    for (i = tests.length - 1; i >= 0 && tests[i].checkin.right / tests[i].checkin.of < C.aim - 1e-9; i--) under++;
    var ids = Object.keys(m.tries[num] || {}), all = {}, fixed = {}, hints = 0, tried = 0;
    ids.forEach(function (id) { m.tries[num][id].forEach(function (t) {
      tried++; hints += t.hint;
      t.mistakes.forEach(function (x) { all[x] = (all[x] || 0) + 1; if (isAlone(t)) fixed[x] = (fixed[x] || 0) + 1; });
    }); });
    var who = m.students.filter(function (s) { return s.num === num; })[0] || { num: num };
    return { num: num, name: who.name || '', seen: seen(m, num), weeks: W, trend: trend(m, W), under: under, change: under >= C.underAim, aim: C.aim,
      mistakes: topMistakes(m, all).filter(function (x) { return x.n >= C.mistakeTimes; }).slice(0, C.mistakes).map(function (x) { return { id: x.id, n: x.n, alone: fixed[x.id] || 0 }; }),
      hint: tried ? hints / tried : 0, tried: tried, next: nextFor(m, num), flags: flagsOf(m, num) };
  }
  // the flags of the skills this student worked on lately, most urgent first
  function flagsOf(m, num) {
    var from = addDays(m.today, -m.config.recentDays), out = [], order = ['stuck', 'same-mistake', 'missed-checkins', 'answer-guessing'];
    m.skills.forEach(function (s) { var st = state(m, num, s.id); if (st.last > from && st.state !== 'got') st.flags.forEach(function (f) { out.push({ flag: f, skill: s.id, mistake: f === 'same-mistake' ? st.mistake : null }); }); });
    return out.sort(function (a, b) { return order.indexOf(a.flag) - order.indexOf(b.flag) || m.at[a.skill] - m.at[b.skill]; });
  }
  // The next skills for one student: what holds them back from the class's skill, what needs another look lately, the
  // class's skill, older trouble, then what opens next. why: 'gap-help' | 'gap-recheck' | 'gap-missed' | 'help' |
  // 'recheck' | 'class' | 'next'
  function nextFor(m, num, skill) {
    var S = skill || classSkill(m).skill, out = [], n = m.config.student.next, unit = m.byId[S].unit;
    function put(id, why) { if (out.length < n && !out.some(function (x) { return x.skill === id; })) out.push({ skill: id, why: why }); }
    if (!isGot(m, num, S)) gaps(m, num, S).list.slice().sort(function (a, b) { return b.depth - a.depth || m.at[a.skill] - m.at[b.skill]; }).forEach(function (g) { put(g.skill, 'gap-' + g.why); });
    function trouble(fresh) { m.skills.forEach(function (s) { var st = state(m, num, s.id).state; if ((st === 'recheck' || st === 'help') && s.id !== S && lately(m, num, s.id) === fresh) put(s.id, st); }); }
    trouble(true);
    if (!isGot(m, num, S)) put(S, 'class');
    trouble(false);
    for (var u = m.units.indexOf(unit); u < m.units.length && out.length < n; u++) unitSkills(m, m.units[u]).forEach(function (s) {
      if (s.extra || isGot(m, num, s.id) || !seen(m, num)) return;
      if (s.needs.every(function (x) { return !m.byId[x] || isGot(m, num, x) || out.some(function (y) { return y.skill === x; }) || state(m, num, x).state === 'none' && m.byId[x].unit !== s.unit; })) put(s.id, 'next');
    });
    return out;
  }

  // ---- "Did it work?"

  // action: { skill, nums: [..], day, what? }. Check-in days with this skill before the day and from the day after it on.
  // verdict: 'no-before', 'too-early' (and how many are still to come), 'too-few' (not enough questions on a side), 'higher',
  // 'same', 'lower'. It compares; it never
  // says the lesson was the reason.
  // A lesson the teacher wrote down is ids, numbers and a day only: what was done is one of LESSONS, never typed words
  function lessonOk(m, x) {
    return !!x && typeof x === 'object' && Object.keys(x).sort().join() === 'day,nums,skill,what' && has(LESSONS, x.what) && own(m.byId, x.skill) && /^\d{4}-\d\d-\d\d$/.test(x.day) && x.day <= m.today &&
      Array.isArray(x.nums) && x.nums.length > 0 && uniq(x.nums).length === x.nums.length && x.nums.every(function (n) { return own(m.tries, n); });
  }
  function compare(m, action) {
    var C = m.config.compare, by = {};
    action.nums.forEach(function (num) { testsOf(m, num, action.skill).forEach(function (d) { var x = by[d.day] = by[d.day] || { day: d.day, right: 0, of: 0, students: 0 }; x.right += d.right; x.of += d.of; x.students++; }); });
    var days = Object.keys(by).sort().map(function (k) { return by[k]; });
    var before = days.filter(function (d) { return d.day <= action.day; }).slice(-C.before), after = days.filter(function (d) { return d.day > action.day; });
    function sum(list) { var s = { right: 0, of: 0 }; list.forEach(function (d) { s.right += d.right; s.of += d.of; }); s.share = share(s.right, s.of); return s; }
    var b = sum(before), a = sum(after), out = { days: days, before: b, after: a, beforeDays: before.length, afterDays: after.length, need: C.after, more: Math.max(0, C.after - after.length) };
    out.verdict = after.length < C.after ? 'too-early' : !before.length ? 'no-before' : Math.min(b.of, a.of) < (C.questions || 0) ? 'too-few' : a.share - b.share >= C.apart - 1e-9 ? 'higher' : b.share - a.share >= C.apart - 1e-9 ? 'lower' : 'same';
    return out;
  }

  return { STATES: STATES, GROUPS: GROUPS, PATHS: PATHS, FIELDS: { row: ROW, checkin: CHECKIN }, check: check, unpack: unpack, model: model, state: state, gaps: gaps, ready: ready, seen: seen,
    unitOf: unitOf, classSkill: classSkill, roadmap: roadmap, tally: tally, place: place, mistakes: mistakes, topMistakes: topMistakes, plan: plan, grid: grid, weeks: weeks, trend: trend,
    student: student, nextFor: nextFor, compare: compare, LESSONS: LESSONS, lessonOk: lessonOk, addDays: addDays, monday: monday };
}));
