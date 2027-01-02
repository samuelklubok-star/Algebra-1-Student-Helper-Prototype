/*
 * The Teacher app's class plan (the owner's plan of January 1, 2027, step T2): "This week's plan" for one class, drawn from
 * the rules of src/teacher-progress.js. Today it opens for the made-up sample class only ("See a sample class" on the
 * first screen, or teacher.html#sample): no sign-in, no server, nothing stored or sent, and every screen and printed
 * sheet says "Sample class: made-up students".
 *   StepCheckTeacherPlan.create(kit) -> { open(record, map, opts), close(), render(main), title(), isOpen() }
 *     kit: the page's own helpers (src/teacher.js: h, clear, panel, focus, announce, linkUrl, copyBtn, copyOff, selectWords,
 *     mathText, printSheet, reteach (the board sheet's data), TD) so a link, a copy or a print works as it does elsewhere
 * Four screens, each with its own address (#sample, #sample-skills, #sample-student-6, #sample-worked): this one, and "Skills",
 * "One student" and "Did it work?" (src/teacher-views.js).
 * The screen: what the class works on and why; three groups with their students, one thing to watch for, a practice link
 * and something to print; Monday to Friday; the skills after this week and the whole unit. The teacher can pick another
 * skill, move a student, trade two days or leave a piece out. Every change goes on one list (`edits`), so Undo takes the
 * last one off and "Start over" all of them. The list lives in this tab only.
 * Every sentence says what was counted. No sentence comes from the AI, and none names a cause. English, like the page.
 * Vanilla JS; the words are this file's W. Tested by test/teacher-plan.js and test/e2e.js (E2E_ONLY=teacher-plan).
 */
(function (root) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var TP = node ? require('./teacher-progress.js') : root.StepCheckTeacherProgress, CFG = node ? require('./teacher-progress-config.js') : root.StepCheckTeacherProgressConfig, CK = root.StepCheckCheckinData || {};

  var DAYS = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday' };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var GROUP = { earlier: 'Needs an earlier skill first', track: 'On track', more: 'Ready for more' };
  var SAMPLE = 'Sample class: made-up students';
  // what each group does on each kind of day. {s} the class's skill, {g} the group's own skill, {o} the older skill
  var TASK = {
    introduce: { main: 'Teach “{s}”. Work one example together, one step at a time.',
      earlier: '3 problems on {g} first. Then the example.', track: 'The example, then 3 problems.', more: 'The example, then the harder problems from their link.' },
    practice: { main: 'Practice “{s}” in the app.',
      earlier: 'Their link, sitting near you.', track: 'Their link. They ask for a hint before they ask you.', more: 'Their link, then explain one answer to a partner.' },
    groups: { main: 'Small groups.', first: ' Start with “{f}”.',
      earlier: 'With you for 10 minutes: each solves one problem aloud.', track: 'In pairs: one solves, one checks each step.', more: 'Write a problem with a mistake in it. A partner finds it.' },
    mixed: { main: 'Mix “{s}” with earlier work.', mixedOlder: 'Mix “{s}” with “{o}”.',
      earlier: '2 problems on {g}, then 2 with the class.', track: 'Mixed problems, no hints for the first try.', more: 'Mixed problems, the harder ones.' },
    checkin: { main: 'Check-in: {n} questions, no hints.', all: 'Everyone takes the same check-in.' }
  };

  function fill(text, o) { return text.replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : String(o[k]); }); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function lower(s) { return /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function dateWords(day) { var p = day.split('-'); return MONTHS[+p[1] - 1] + ' ' + (+p[2]); }

  // ---- the sentences, as plain functions of the plan (tested without a page). names: { skill(id), long(id), mistake(id), who(num), unit(id) }

  function whyClass(p, N) {
    var c = p.counts, open = c.of - c.got, of = plural(c.of, 'student', 'students'), have = function (n) { return n === 1 ? ' has' : ' have'; };
    if (p.why === 'no-data') return 'No work yet, so this is the first skill of the unit.';
    var left = (!c.got ? 'No one has' : !open ? 'Everyone has' : c.got + have(c.got)) + ' finished it' + (c.got ? '.' : ' yet.');
    var ready = c.ready + ' of ' + of + have(c.ready) + ' the earlier skills it needs. ';
    if (p.why === 'teacher') return 'You picked this skill. ' + ready + left;
    if (p.why === 'unit-done') return 'Most of the class has finished the unit before, so this is the first skill of “' + N.unit(p.unit) + '”.';
    if (p.why === 'all-done') return 'Most of the class has finished this unit. This is its last skill.';
    if (p.why === 'most-ready') return 'No skill is ready for half the class yet. This one has the most: ' + c.ready + ' of ' + of + '.';
    return ready + left;
  }
  // why one student is in the group: what was counted, never a guess about the student
  function whyStudent(m, x, N) {
    var st = TP.state(m, x.num, x.skill), skill = '“' + N.skill(x.skill) + '”';
    function trouble() {
      if (st.missedRun >= CFG.state.checkinMisses) return 'Missed ' + skill + ' on ' + st.missedRun + ' check-ins in a row.';
      if (st.mistake) return 'The same mistake in ' + st.mistake.n + ' problems of ' + skill + ': ' + lower(N.mistake(st.mistake.id)) + '.';
      return 'No problem of ' + skill + ' solved alone for a while: ' + plural(st.tried, 'problem', 'problems') + ' tried so far.';
    }
    if (x.why === 'no-data') return 'No work from this student yet.';
    if (x.why === 'stuck') return 'Stuck on the class’s skill, so this starts one skill earlier: ' + skill + '.';
    if (x.moved && x.group === 'earlier') return 'You moved this student. ' + skill + ' comes just before the class’s skill.';
    if (x.why === 'help' || (x.group === 'track' && st.state === 'help')) return trouble();
    if (x.why === 'recheck') return 'Had ' + skill + ', then missed it on the last check-in.';
    if (x.why === 'missed') return 'Little or no work on ' + skill + ' yet. Most of the class has finished it.';
    if (st.state === 'got') return st.passedRun >= CFG.state.got.checkins ? 'Passed ' + skill + ' on ' + st.passedRun + ' check-ins in a row.' : 'Solved ' + plural(st.alone, 'problem', 'problems') + ' of ' + skill + ' alone, on ' + plural(st.days, 'day', 'days') + '.';
    if (st.state === 'none') return 'Ready to start ' + skill + '. No work on it yet.';
    return 'Working on ' + skill + ': ' + (st.alone ? plural(st.alone, 'problem', 'problems') + ' solved alone so far.' : 'none solved alone yet.');
  }
  function warmWords(w, N) {
    if (!w) return '';
    if (w.kind === 'mistake') return 'Fix a common mistake: ' + lower(N.mistake(w.mistake)) + ' (' + plural(w.n, 'problem', 'problems') + ' in the last ' + CFG.recentDays + ' days).';
    if (w.kind === 'earlier') return 'Get ready: ' + CFG.checkin.warm + ' questions on “' + N.skill(w.skill) + '”.';
    return 'Keep it fresh: ' + CFG.checkin.warm + ' questions on “' + N.skill(w.skill) + '”, last used ' + w.days + ' days ago.';
  }
  // groups: the plan's three, so the small groups start with the first one that has a student in it
  function mainWords(d, N, groups) {
    var t = TASK[d.main.kind], o = { s: N.skill(d.main.skill), o: d.main.older ? N.skill(d.main.older) : '' };
    if (d.main.kind === 'checkin') {
      o.n = d.main.questions.reduce(function (n, q) { return n + q.n; }, 0);
      return fill(t.main, o) + ' ' + d.main.questions.map(function (q, i) { return q.n + ' on “' + N.skill(q.skill) + '”'; }).join(' and ') + '.';
    }
    var first = t.first && groups.filter(function (g) { return g.size; })[0];
    return fill(d.main.older && t.mixedOlder ? t.mixedOlder : t.main, o) + (first ? fill(t.first, { f: GROUP[first.id] }) : '');
  }
  function taskWords(d, g, skill, N) {
    var t = TASK[d.main.kind];
    if (!g.size) return '';
    var s = g.sets.length > 1 ? 'their own skill' : '“' + N.skill(g.sets[0].skill) + '”';
    return t.all || fill(t[g.id], { s: N.skill(skill), g: s });
  }
  function editWords(e, N) {
    if (e.do === 'unit') return 'Planned from “' + N.unit(e.unit) + '”';
    if (e.do === 'skill') return 'The class works on “' + N.skill(e.skill) + '”';
    if (e.do === 'move') return N.who(e.num) + ' moved to “' + GROUP[e.to] + '”';
    if (e.do === 'swap') return DAYS[e.a] + ' and ' + DAYS[e.b] + ' traded places';
    return DAYS[e.day] + '’s ' + (e.part === 'warm' ? 'warm-up' : 'lesson') + (e.do === 'remove' ? ' left out' : ' put back');
  }

  function create(kit) {
    var h = kit.h, TD = kit.TD, S = { view: 'plan' }, V;
    function reset() { S = { m: null, sample: false, edits: [], open: null, day: null, pick: false, view: 'plan', num: null, unit: '', sort: '', every: false, cell: null, at: null, left: 0, lessons: [], draft: null, names: false, tools: null, fix: null }; V = null; }
    var unitOf = {};
    TD.units.forEach(function (u) { unitOf[u[0]] = u; });
    var N = {
      skill: function (id) { return (TD.pickNames && TD.pickNames[id] && TD.pickNames[id][0]) || TD.skills[id] || id; },
      long: function (id) { return TD.skills[id] || id; },
      mistake: function (id) { return TD.mistakes[id] || id; },
      unit: function (id) { return unitOf[id] ? unitOf[id][4] || unitOf[id][1] : id; },
      who: function (num) { var s = S.m && S.m.students.filter(function (x) { return x.num === num; })[0]; return s && s.name ? s.name : 'Student ' + num; }
    };

    function open(record, map, opts) {
      reset();
      S.sample = !!(opts && opts.sample);
      // a real class (step T5): the class code for its links, and what the page can do with the record (src/teacher.js)
      S.tools = opts && opts.tools || null;
      S.m = TP.model(record, map, { rules: opts && opts.rules });
      S.lessons = (opts && opts.lessons || []).filter(function (x) { return TP.lessonOk(S.m, x); });
      V = root.StepCheckTeacherViews.create(kit, S, N, go, { GROUP: GROUP, SAMPLE: SAMPLE, say: function (x) { return whyStudent(S.m, x, N); } });
    }
    // the record again (a student deleted, names added, Refresh): the screen, the plan's changes and the lessons stay
    function again(record, map, opts) { var o = S; open(record, map, opts); ['edits', 'view', 'num', 'unit', 'sort', 'every', 'lessons', 'names', 'trOpen'].forEach(function (k) { S[k] = o[k]; }); if (o.fix && S.m.students.length) S.fix = { num: S.m.students.some(function (s) { return s.num === o.fix.num; }) ? o.fix.num : S.m.students[0].num, day: '', to: '', sure: false, on: o.fix.on }; if (!S.m.students.some(function (s) { return s.num === S.num; })) { S.num = null; if (S.view === 'student') S.view = 'plan'; } V = root.StepCheckTeacherViews.create(kit, S, N, go, { GROUP: GROUP, SAMPLE: SAMPLE, say: function (x) { return whyStudent(S.m, x, N); } }); }
    function close() { reset(); }
    // the screens, each with an address of its own: '' (the plan), '-skills', '-student-6', '-worked'. show() reads one
    function hash() { return S.view === 'skills' ? '-skills' : S.view === 'worked' ? '-worked' : S.view === 'student' ? '-student-' + S.num : ''; }
    function show(part) {
      var k = /^-student-(\d+)$/.exec(part || ''), has = k && S.m.students.some(function (s) { return s.num === +k[1]; });
      S.view = has ? 'student' : part === '-skills' ? 'skills' : part === '-worked' ? 'worked' : 'plan';
      if (has) S.num = +k[1];
    }
    // (focusId: where the focus goes, else the screen's title)
    function go(view, num, focusId) {
      S.view = view; if (view === 'student') S.num = num || S.num || S.m.students[0].num;
      kit.address(hash()); kit.render();
      if (!focusId) window.scrollTo(0, 0);
      kit.focus(focusId || { plan: 'tp-title', skills: 'ts-title', student: 'tu-title', worked: 'tw-title' }[S.view]);
    }
    function edit(e, id, words) { S.edits = S.edits.concat([e]); kit.render(); if (id) kit.focus(id); kit.announce(words || editWords(e, N) + '.'); }

    // ---- links and sheets
    function levelOf(id) { return TD.problems[id] ? TD.problems[id][3] : 0; }
    // "Ready for more" gets the skill's harder problems (the level of the config) when there are enough of them
    function linkOf(g, skill) {
      if (g.id === 'more') {
        var hard = kit.skillList(skill).filter(function (id) { return levelOf(id) >= g.level; }).slice(0, CFG.links.problems);
        if (hard.length >= 3) return kit.linkUrl({ kind: 'set', values: hard, cls: S.tools && S.tools.code });
      }
      return kit.linkUrl({ kind: 'skill', values: [skill], cls: S.tools && S.tools.code });
    }
    function questions(skill, part, n) {
      var list = CK[skill] || [], at = CFG.checkin.current + CFG.checkin.older;
      return (part === 'checkin' ? list.slice(0, at) : list.slice(at)).slice(0, n);
    }
    function qNode(q) { return h('li', null, kit.mathText(q[0], !!q[2])); }
    function sheetHead(title, line) { return [h('h1', { text: title }), line ? h('p', { text: line }) : null, S.sample ? h('p', { class: 'tp-sheet-note', text: SAMPLE }) : null]; }
    // the week's warm-ups one under another, the check-in on a page of its own, then the answers on theirs
    function weekSheet(p) {
      var sheet = h('section', { class: 'print-sheet tp-sheet', id: 'print-sheet', lang: 'en', 'aria-hidden': 'true', 'data-kind': 'week' });
      var key = h('section', { class: 'print-key' }, h('h1', { text: 'Answer key' }), h('p', { text: 'For the teacher. Week of ' + dateWords(p.start) + '.' }));
      function part(title, list, name) {
        if (!list.length) return;
        sheet.appendChild(h('section', { class: 'tp-sheet-part' + (name ? ' tp-sheet-own' : '') }, sheetHead(title, name ? 'Name ____________________' : null), h('ol', null, list.map(function (q) { var li = qNode(q.ask); if (name) li.appendChild(h('div', { class: 'print-work' })); return li; }))));
        key.appendChild(h('section', { class: 'tp-key-part' }, h('h2', { text: title }), h('ol', null, list.map(function (q) { return h('li', null, kit.mathText(q.answer, q.prose)); }))));
      }
      p.days.forEach(function (d) {
        if (d.warm && d.off.indexOf('warm') < 0) {
          var list = [];
          if (d.warm.kind === 'mistake') { var r = kit.reteach[d.warm.mistake]; list = r ? r.items.map(function (it) { return { ask: [it.text, 0, it.prose ? 1 : 0], answer: it.answer, prose: it.answerProse }; }) : []; }
          else list = questions(d.warm.skill, 'warm', CFG.checkin.warm).map(function (q) { return { ask: q, answer: q[1] }; });
          part(DAYS[d.day] + ' warm-up', list, false);
        }
        if (d.main.kind === 'checkin' && d.off.indexOf('main') < 0) {
          var all = [];
          d.main.questions.forEach(function (x) { questions(x.skill, 'checkin', x.n).forEach(function (q) { all.push({ ask: q, answer: q[1] }); }); });
          part(DAYS[d.day] + ' check-in', all, true);
        }
      });
      if (!key.querySelector('ol')) sheet.appendChild(h('p', { text: 'These skills have no ready-made questions. Use problems from their links.' }));
      else sheet.appendChild(key);
      return sheet;
    }
    // the plan on paper, for the teacher
    function planSheet(p) {
      var sheet = h('section', { class: 'print-sheet tp-sheet tp-plan-sheet', id: 'print-sheet', lang: 'en', 'aria-hidden': 'true', 'data-kind': 'plan' },
        sheetHead('This week’s plan: ' + N.long(p.skill), 'Week of ' + dateWords(p.start) + '. ' + whyClass(p, N)));
      sheet.appendChild(h('h2', { text: 'Groups' }));
      p.groups.forEach(function (g) {
        sheet.appendChild(h('div', { class: 'tp-sheet-group' }, h('h3', { text: GROUP[g.id] + ' (' + g.size + ')' }),
          g.size ? g.sets.map(function (s) { return h('p', null, h('strong', { text: N.skill(s.skill) + ': ' }), s.students.map(function (x) { return N.who(x.num); }).join(', ')); }) : h('p', { text: 'No one this week.' })));
      });
      sheet.appendChild(h('h2', { text: 'The week' }));
      sheet.appendChild(h('table', { class: 'tp-sheet-week' }, h('thead', null, h('tr', null, ['Day', 'Warm-up', 'Lesson'].concat(TP.GROUPS.map(function (g) { return GROUP[g]; })).map(function (t) { return h('th', { scope: 'col', text: t }); }))),
        h('tbody', null, p.days.map(function (d) {
          var off = d.off.indexOf('main') >= 0;
          return h('tr', null, h('th', { scope: 'row', text: DAYS[d.day] + ' ' + dateWords(d.date) }), h('td', { text: d.off.indexOf('warm') >= 0 ? 'Left out' : warmWords(d.warm, N) || '–' }), h('td', { text: off ? 'Left out' : mainWords(d, N, p.groups) }),
            p.groups.map(function (g) { return h('td', { text: off ? '' : taskWords(d, g, p.skill, N) || '–' }); }));
        }))));
      return sheet;
    }

    // ---- the screen
    function render(main) {
      if (S.tools && !S.m.students.length) { main.appendChild(classBar()); main.appendChild(h('section', { class: 'panel', 'aria-labelledby': 'tp-title' }, h('h2', { class: 'step-title', id: 'tp-title', tabindex: '-1' }, 'No student has typed a class number yet'), h('p', { text: 'Give each student a number from 1 to 40 on paper. They type it under the class code, each visit. The plan starts with their first check.' }))); main.appendChild(roster()); return; }
      var p = TP.plan(S.m, S.edits);
      if (!S.num) S.num = (p.groups[0].size ? p.groups[0].sets[0].students[0] : S.m.students[0]).num;
      if (S.sample) main.appendChild(h('div', { class: 'tp-sample', id: 'tp-sample' },
        h('p', null, h('strong', { text: SAMPLE + '.' }), ' Ten weeks of invented work, to show what this page does with a class. No real student is in it.'),
        h('button', { type: 'button', class: 'btn btn--quiet', id: 'tp-leave', onclick: kit.leave }, 'Leave the sample')));
      if (S.tools) main.appendChild(classBar());
      main.appendChild(h('nav', { class: 'tp-tabs', 'aria-label': 'The class' }, [['plan', 'This week'], ['skills', 'Skills'], ['student', 'One student'], ['worked', 'Did it work?']].map(function (t) {
        return h('button', { type: 'button', class: 'tp-tab', id: 'tp-tab-' + t[0], 'aria-current': S.view === t[0] ? 'page' : null, onclick: function () { go(t[0]); } }, t[1]);
      })));
      if (S.view === 'skills') { V.skills(main); return; }
      if (S.view === 'student') { V.student(main); return; }
      if (S.view === 'worked') { V.worked(main); return; }
      main.appendChild(head(p));
      main.appendChild(groups(p));
      main.appendChild(week(p));
      main.appendChild(after(p));
      if (S.tools) { main.appendChild(roster()); main.appendChild(fixing()); }
      main.appendChild(V.keep());
      main.appendChild(how());
    }

    // ---- a real class (step T5): what it is and how far it goes, the names, and putting a record right
    function classBar() {
      return h('div', { class: 'tp-sample', id: 'tp-class' }, h('p', null, h('strong', { text: 'Class ' + S.tools.code + '.' }), ' By class number, ' + (S.tools.keep.until ? 'kept until ' + dateWords(S.tools.keep.until) : 'the last ' + S.tools.keep.days + ' days') + '. Names stay in this tab.'),
        h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--quiet', id: 'tp-again', onclick: function () { S.tools.reload('tp-again', 'The record is up to date.'); } }, 'Refresh'), h('button', { type: 'button', class: 'btn btn--quiet', id: 'tp-totals', onclick: S.tools.back }, 'Back to the class totals')),
        S.tools.error() ? h('p', { class: 'field-error', id: 'tp-trouble', text: S.tools.error() }) : null);
    }
    function roster() {
      var area = h('textarea', { id: 'tr-list', class: 'tr-list', rows: '6', spellcheck: 'false', autocomplete: 'off', 'aria-describedby': 'tr-note' });
      area.value = S.tools.rosterText();
      area.addEventListener('input', function () { S.tools.typed(area.value); });   // (a redraw keeps what was typed)
      return h('details', { class: 'panel t-fold', id: 'tr', open: !S.m.students.length || S.trOpen || null, ontoggle: function () { var d = document.getElementById('tr'); if (d) S.trOpen = d.open; } }, h('summary', { text: 'Student names' }),
        h('div', { class: 't-field' }, h('label', { for: 'tr-list', text: 'One student on each line: the number, then the name' }), area,
          h('p', { class: 'field-note', id: 'tr-note', text: 'For example: 12, Ana. Names are never sent or saved, so paste the list again next time.' })),
        h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'tr-use', onclick: function () { S.tools.names(area.value); } }, 'Use these names')), h('p', { class: 'field-note', id: 'tr-said' }));
    }
    // one number's rows moved (a slip caught the same day) or deleted; the server does it at once, so a delete asks first
    function fixing() {
      var F = S.fix = S.fix || { num: S.m.students[0].num, day: '', to: '', sure: false, on: false }, days = S.tools.days(F.num), list = days.indexOf(F.day) >= 0 ? F.day : '';
      function pick(id, label, opts, value, set) { var el = h('select', { id: id, class: 't-select', onchange: function () { set(el.value); F.sure = false; F.on = true; kit.render(); kit.focus(id); } }, opts.map(function (o) { return h('option', { value: o[0], selected: String(o[0]) === String(value) }, o[1]); })); return h('div', { class: 't-field ts-pick' }, h('label', { for: id, text: label }), el); }
      var who = N.who(F.num), what = list ? who + '’s rows of ' + dateWords(list) : 'everything kept for ' + who;
      var box = h('details', { class: 'panel t-fold', id: 'tf', open: F.on || null, ontoggle: function () { var d = document.getElementById('tf'); if (d && S.fix) S.fix.on = d.open; } }, h('summary', { text: 'Fix or delete a student’s record' }),
        h('div', { class: 'ts-picks' }, pick('tf-num', 'Student', S.m.students.map(function (s) { return [s.num, s.name ? s.num + ', ' + s.name : 'Student ' + s.num]; }), F.num, function (v) { F.num = Number(v); F.day = ''; }),
          pick('tf-day', 'Day', [['', 'Every day']].concat(days.map(function (d) { return [d, dateWords(d)]; })), list, function (v) { F.day = v; }),
          list ? pick('tf-to', 'Move to number', [['', 'Pick a number']].concat(Array.apply(null, Array(40)).map(function (x, i) { return [i + 1, String(i + 1)]; }).filter(function (o) { return o[0] !== F.num; })), F.to, function (v) { F.to = v; }) : null),
        F.sure ? h('p', { id: 'tf-ask' }, h('strong', { text: 'Delete ' + what + '? ' }), 'This can’t be undone.') : h('p', { class: 'field-note', text: 'Typed the wrong number? Pick the day, then move it. Deleting takes the rows off the server at once.' }),
        h('div', { class: 'check-row' }, F.sure ? [h('button', { type: 'button', class: 'btn btn--ghost', id: 'tf-yes', onclick: function () { F.sure = false; S.tools.remove(F.num, list); } }, 'Yes, delete'), h('button', { type: 'button', class: 'btn btn--quiet', id: 'tf-no', onclick: function () { F.sure = false; kit.render(); kit.focus('tf-delete'); } }, 'Keep it')] : [
          list && F.to ? h('button', { type: 'button', class: 'btn btn--ghost', id: 'tf-move', onclick: function () { S.tools.move(list, F.num, Number(F.to)); } }, 'Move to number ' + F.to) : null,
          h('button', { type: 'button', class: 'btn btn--ghost', id: 'tf-delete', onclick: function () { F.sure = true; F.on = true; kit.render(); kit.focus('tf-no'); kit.announce('Delete ' + what + '? This can’t be undone.'); } }, list ? 'Delete this day' : 'Delete this student'),
          h('button', { type: 'button', class: 'btn btn--quiet', id: 'tf-save', onclick: function () { var f = 'number-' + F.num + '-record.csv', done = kit.saveFile(f, 'text/csv', root.StepCheckTeacherViews.words.csv(S.tools.rows(F.num))); kit.announce(done ? 'Saved ' + f + '.' : 'Your browser did not save the file.'); } }, 'Save this record (CSV)')]));
      return box;
    }

    function head(p) {
      var sec = h('section', { class: 'panel tp-head', 'aria-labelledby': 'tp-title' },
        h('p', { class: 'tp-when', text: 'Week of ' + dateWords(p.start) + ' · ' + N.unit(p.unit) }),
        h('h2', { class: 'step-title', id: 'tp-title', tabindex: '-1' }, 'This week: ' + lower(N.long(p.skill))),
        h('p', { class: 'tp-why', id: 'tp-why', text: whyClass(p, N) }));
      var list = p.edits;
      sec.appendChild(h('div', { class: 'check-row tp-actions' },
        h('button', { type: 'button', class: 'btn btn--primary', id: 'tp-print', onclick: function () { kit.printSheet(planSheet(p), 'Class plan'); } }, 'Print this plan'),
        h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-print-week', onclick: function () { kit.printSheet(weekSheet(p), 'Warm-ups and check-in'); } }, 'Print warm-ups and check-in'),
        h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-pick', 'aria-expanded': String(S.pick), 'aria-controls': 'tp-pick-box', onclick: function () { S.pick = !S.pick; kit.render(); kit.focus(S.pick ? 'tp-skill' : 'tp-pick'); } }, 'Change the skill')));
      if (S.pick) sec.appendChild(picker(p));
      if (list.length) sec.appendChild(h('div', { class: 'tp-edits', id: 'tp-edits' },
        h('p', null, h('strong', { text: 'You changed: ' }), list.map(function (e) { return editWords(e, N); }).join('; ') + '.'),
        h('div', { class: 'check-row' },
          h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-undo', onclick: function () {
            var last = S.edits[S.edits.length - 1];
            S.edits = S.edits.slice(0, -1); kit.render(); kit.focus(S.edits.length ? 'tp-undo' : 'tp-title'); kit.announce('Undone: ' + editWords(last, N) + '.');
          } }, 'Undo the last change'),
          h('button', { type: 'button', class: 'btn btn--quiet', id: 'tp-reset', onclick: function () { S.edits = []; kit.render(); kit.focus('tp-title'); kit.announce('Back to the plan the app made.'); } }, 'Start over'))));
      return sec;
    }
    function picker(p) {
      var sel = h('select', { id: 'tp-skill', class: 't-select' }, TD.units.map(function (u) {
        return h('optgroup', { label: N.unit(u[0]) }, u[2].filter(function (id) { return S.m.byId[id]; }).map(function (id) { return h('option', { value: id, selected: id === p.skill }, N.skill(id)); }));
      }));
      return h('div', { class: 't-field tp-pick-box', id: 'tp-pick-box' }, h('label', { for: 'tp-skill', text: 'What should the class work on?' }), h('div', { class: 'tp-pick-row' }, sel,
        h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-use', onclick: function () {
          var id = sel.value;
          S.pick = false; S.open = null;
          if (id === p.skill) { kit.render(); kit.focus('tp-pick'); return; }
          edit({ do: 'skill', skill: id }, 'tp-title', 'The class now works on “' + N.skill(id) + '”. The groups are worked out again.');
        } }, 'Use this skill')), h('p', { class: 'field-note', text: 'The three groups are worked out again for the skill you pick.' }));
    }

    function groups(p) {
      var sec = h('section', { class: 'tp-groups', 'aria-labelledby': 'tp-groups-title' }, h('h2', { class: 't-group-title', id: 'tp-groups-title', tabindex: '-1' }, 'Three groups'),
        h('p', { class: 't-sub', text: 'Press a name to see why the student is there, or to move them.' }));
      sec.appendChild(h('div', { class: 'tp-cards' }, p.groups.map(function (g) { return card(p, g); })));
      return sec;
    }
    function card(p, g) {
      var id = 'tp-g-' + g.id, box = h('section', { class: 'panel tp-card', id: id, 'aria-labelledby': id + '-t' },
        h('h3', { class: 'step-title', id: id + '-t', tabindex: '-1' }, GROUP[g.id], h('span', { class: 'tp-size', text: ' · ' + plural(g.size, 'student', 'students') })));
      if (!g.size) { box.appendChild(h('p', { class: 't-empty', text: g.id === 'earlier' ? 'No one is missing an earlier skill this week.' : g.id === 'more' ? 'No one has finished this skill yet.' : 'No one is in this group this week.' })); return box; }
      g.sets.forEach(function (s, i) {
        var sid = id + '-' + i, url = linkOf(g, s.skill), part = h('div', { class: 'tp-set' },
          h('p', { class: 'tp-set-skill', id: sid + '-t' }, h('strong', { text: g.id === 'earlier' ? 'Start with: ' : g.id === 'more' ? 'Harder problems: ' : 'Working on: ' }), N.skill(s.skill)),
          h('ul', { class: 'tp-names', 'aria-labelledby': sid + '-t' }, s.students.map(function (x) {
            var on = S.open === x.num;
            return h('li', null, h('button', { type: 'button', class: 'mk-pick tp-name', id: 'tp-s-' + x.num, 'aria-expanded': String(on), 'aria-controls': on ? 'tp-who' : null, onclick: function () { S.open = on ? null : x.num; kit.render(); kit.focus('tp-s-' + x.num); } }, N.who(x.num), x.moved ? h('span', { class: 'tp-moved', text: ' (moved)' }) : null));
          })));
        s.students.forEach(function (x) { if (x.num === S.open) part.appendChild(who(x, g)); });
        if (url) part.appendChild(h('div', { class: 'tp-link' }, h('p', { class: 'tp-url', id: sid + '-link', text: url }),
          kit.copyBtn(sid, 'Copy link' + (g.sets.length > 1 ? ' for ' + lower(N.skill(s.skill)) : ''), false, function () { return url; }, function () { kit.selectWords(document.getElementById(sid + '-link')); }), kit.copyOff(sid)));
        box.appendChild(part);
      });
      var look = g.id === 'track' ? [].concat.apply([], g.sets.map(function (s) { return s.students; })).filter(function (x) { return x.why === 'help'; }) : [];
      if (look.length) box.appendChild(h('p', { class: 'tp-look' }, h('strong', { text: 'Check on: ' }), look.map(function (x) { return N.who(x.num) + ' (' + lower(whyStudent(S.m, x, N)).replace(/\.$/, '') + ')'; }).join('; ') + '.'));
      if (g.top && kit.reteach[g.top.id]) box.appendChild(h('div', { class: 'tp-watch' },
        h('p', null, h('strong', { text: 'Watch for: ' }), lower(N.mistake(g.top.id)) + ' (' + plural(g.top.n, 'problem', 'problems') + ' in ' + CFG.recentDays + ' days).'),
        h('p', null, h('strong', { text: 'Ask: ' }), kit.reteach[g.top.id].ask),
        h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: id + '-print', 'aria-label': 'Print 3 warm-ups for “' + GROUP[g.id] + '”', onclick: function () { kit.printReteach([{ id: g.top.id, n: g.top.n }]); } }, 'Print 3 warm-ups'))));
      return box;
    }
    function who(x, g) {
      return h('div', { class: 't-box tp-who', id: 'tp-who', role: 'group', 'aria-label': N.who(x.num) },
        h('p', null, h('strong', { text: N.who(x.num) + '. ' }), whyStudent(S.m, x, N)),
        h('div', { class: 'check-row' }, TP.GROUPS.filter(function (k) { return k !== g.id; }).map(function (k) {
          return h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-to-' + k, onclick: function () { S.open = null; edit({ do: 'move', num: x.num, to: k }, 'tp-s-' + x.num); } }, 'Move to “' + GROUP[k] + '”');
        }), h('button', { type: 'button', class: 'btn btn--quiet', id: 'tp-see', onclick: function () { go('student', x.num); } }, 'See ' + N.who(x.num) + '’s progress')));
    }

    function week(p) {
      var sec = h('section', { class: 'panel tp-week', id: 'tp-week', 'aria-labelledby': 'tp-week-title' }, h('h2', { class: 'step-title', id: 'tp-week-title', tabindex: '-1' }, 'Monday to Friday'));
      var cols = ['Day', 'Warm-up', 'Lesson'].concat(TP.GROUPS.map(function (g) { return GROUP[g]; }));
      var body = h('tbody', { role: 'rowgroup' });
      p.days.forEach(function (d) {
        var noWarm = d.off.indexOf('warm') >= 0, noMain = d.off.indexOf('main') >= 0, on = S.day === d.day;
        var tr = h('tr', { role: 'row', id: 'tp-d-' + d.day }, h('th', { scope: 'row', role: 'rowheader' }, h('span', { class: 'tp-day', text: DAYS[d.day] }), h('span', { class: 'tp-date', text: dateWords(d.date) }),
          h('button', { type: 'button', class: 'btn btn--quiet tp-change', id: 'tp-change-' + d.day, 'aria-expanded': String(on), 'aria-controls': on ? 'tp-day-box' : null, 'aria-label': 'Change ' + DAYS[d.day], onclick: function () { S.day = on ? null : d.day; kit.render(); kit.focus('tp-change-' + d.day); } }, 'Change')));
        tr.appendChild(cell(cols[1], noWarm ? 'Left out' : warmWords(d.warm, N) || 'None', noWarm || !d.warm));
        tr.appendChild(cell(cols[2], noMain ? 'Left out' : mainWords(d, N, p.groups), noMain));
        if (d.main.kind === 'checkin' && !noMain) { var all = cell('Everyone', TASK.checkin.all); all.setAttribute('colspan', '3'); all.classList.add('tp-all'); tr.appendChild(all); }
        else p.groups.forEach(function (g, i) { tr.appendChild(cell(cols[3 + i], noMain ? '' : taskWords(d, g, p.skill, N) || 'No one', noMain || !g.size)); });
        body.appendChild(tr);
        if (on) body.appendChild(h('tr', { role: 'row', class: 'tp-day-row' }, h('td', { role: 'cell', colspan: '6' }, dayBox(p, d, noWarm, noMain))));
      });
      sec.appendChild(h('div', { class: 'tp-table-box' }, h('table', { class: 't-table tp-table', role: 'table', 'aria-labelledby': 'tp-week-title' },
        h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, cols.map(function (t) { return h('th', { scope: 'col', role: 'columnheader', text: t }); }))), body)));
      var quiz = S.tools ? p.days.filter(function (d) { return d.main.kind === 'checkin' && d.off.indexOf('main') < 0; })[0] : null;
      if (quiz) { var url = S.tools.checkinLink(quiz.main.questions.filter(function (q) { return CFG.checkin.paperOnly.indexOf(q.skill) < 0; })); if (url) sec.appendChild(h('div', { class: 'tp-link tp-quiz' }, h('p', null, h('strong', { text: DAYS[quiz.day] + '’s check-in on devices. ' }), 'Each number can do one a week, with no hints.'), h('p', { class: 'tp-url', id: 'tp-quiz-link', text: url }),
        kit.copyBtn('tp-quiz', 'Copy the check-in link', false, function () { return url; }, function () { kit.selectWords(document.getElementById('tp-quiz-link')); }), kit.copyOff('tp-quiz'))); }
      return sec;
    }
    function cell(label, text, quiet) { return h('td', { role: 'cell', class: (quiet ? 'tp-quiet' : '') + (text ? '' : ' tp-none') }, h('span', { class: 'tp-label', 'aria-hidden': 'true', text: label }), text); }
    function dayBox(p, d, noWarm, noMain) {
      var sel = h('select', { id: 'tp-swap', class: 't-select' }, p.days.filter(function (x) { return x.day !== d.day; }).map(function (x) { return h('option', { value: x.day }, DAYS[x.day]); })), back = 'tp-change-' + d.day;
      function put(part, off) { return function () { S.day = null; edit({ do: off ? 'put' : 'remove', day: d.day, part: part }, back); }; }
      return h('div', { class: 't-box tp-day-box', id: 'tp-day-box', role: 'group', 'aria-label': 'Change ' + DAYS[d.day] },
        h('div', { class: 't-field' }, h('label', { for: 'tp-swap', text: 'Trade ' + DAYS[d.day] + ' with' }), h('div', { class: 'tp-pick-row' }, sel,
          h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-swap-go', onclick: function () { var b = sel.value; S.day = null; edit({ do: 'swap', a: d.day, b: b }, back); } }, 'Trade days'))),
        h('div', { class: 'check-row' },
          d.warm ? h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-warm-off', onclick: put('warm', noWarm) }, noWarm ? 'Put the warm-up back' : 'Leave out the warm-up') : null,
          h('button', { type: 'button', class: 'btn btn--ghost', id: 'tp-main-off', onclick: put('main', noMain) }, noMain ? 'Put the lesson back' : 'Leave out the lesson')));
    }

    // what comes after: the next skills, then the whole unit with how many students have each skill
    function after(p) {
      var road = TP.roadmap(S.m, p.unit, p.skill).filter(function (r) { return !r.extra || r.now; }), next = p.next.map(function (x) { return x.skill; });
      var sec = h('section', { class: 'panel tp-after', 'aria-labelledby': 'tp-after-title' }, h('h2', { class: 'step-title', id: 'tp-after-title', tabindex: '-1' }, 'After this week'),
        h('p', { class: 't-sub', text: p.next.length ? 'The order the app suggests. It changes as students finish skills.' : 'This is the last skill the class has left in this unit.' }));
      sec.appendChild(h('ol', { class: 'tp-road' }, road.map(function (r) {
        var at = next.indexOf(r.skill), word = r.now ? 'This week' : r.done ? 'Most have it' : at === 0 ? 'Next' : at > 0 ? 'Then' : 'Later', c = r.counts;
        return h('li', { class: 'tp-step' + (r.now ? ' is-now' : r.done ? ' is-done' : ''), 'aria-current': r.now ? 'step' : null },
          h('span', { class: 'tp-step-word' }, r.done && !r.now ? h('span', { 'aria-hidden': 'true', text: '✓ ' }) : null, word),
          h('span', { class: 'tp-step-name', text: N.skill(r.skill) }),
          h('span', { class: 'tp-step-n' }, h('span', { class: 't-meter', 'aria-hidden': 'true' }, h('span', { class: 't-meter__fill', style: 'width:' + Math.round(100 * (c.of ? c.got / c.of : 0)) + '%' })), c.got + ' of ' + c.of + ' have it'));
      })));
      return sec;
    }
    function how() {
      var C = CFG.state;
      return h('details', { class: 'panel t-fold t-how', id: 'tp-how' }, h('summary', { text: 'How this plan is made' }), h('ul', { class: 't-facts' },
        h('li', { text: 'The math engine checks each line a student writes. This page counts those checks with fixed rules. No AI sorts students or picks the skill.' }),
        h('li', { text: 'A student has a skill after ' + C.got.alone + ' different problems solved alone on ' + C.got.days + ' or more days, or ' + C.got.checkins + ' check-ins passed in a row.' }),
        h('li', { text: 'The class’s skill is the first one in the unit that at least half the class is ready for and at least half has not finished.' }),
        h('li', { text: '“Needs an earlier skill first” means an earlier skill needs help, was missed on the last check-in, or was never practiced while most of the class finished it.' }),
        h('li', { text: 'It counts what students did in the app. You know more than that, so change anything that looks off.' })));
    }

    reset();
    return { open: open, again: again, close: close, show: show, render: render, isOpen: function () { return !!S.m; }, title: function () { return S.sample ? 'Sample class' : 'Class plan'; }, names: N };
  }

  root.StepCheckTeacherPlan = { create: create, words: { whyClass: whyClass, whyStudent: whyStudent, warmWords: warmWords, mainWords: mainWords, taskWords: taskWords, editWords: editWords, GROUP: GROUP, DAYS: DAYS, SAMPLE: SAMPLE, TASK: TASK } };
  if (node) module.exports = root.StepCheckTeacherPlan;
}(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this)));
