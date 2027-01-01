/*
 * The Teacher app's two other class plan screens (the owner's plan of January 1, 2027, step T3): "Skills", every student on
 * every skill of a unit, and "One student", how one student is doing and what comes next. Drawn from the rules of
 * src/teacher-progress.js, opened from src/teacher-plan.js (which holds the class, its names and the way between screens).
 *   StepCheckTeacherViews.create(kit, S, N, go, names) -> { skills(main), student(main) }
 *     kit: src/teacher.js's helpers; S: the plan screen's state ({ m, unit, sort, every, cell, num, sample }); N: names of skills,
 *     mistakes, units and students; go(view, num): to another screen; why(x): the plan's "why this student is here"
 * A box of the table has an icon and a word, never color alone; pressing it says what was counted. Practice is called
 * practice; only check-ins (no hints) are called results. Nothing here guesses at a cause. English, like the page. Vanilla
 * JS. The sentences are in `words` (tested by test/teacher-plan.js); the screens by test/e2e.js (E2E_ONLY=teacher-student).
 */
(function (root) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var TP = node ? require('./teacher-progress.js') : root.StepCheckTeacherProgress, CFG = node ? require('./teacher-progress-config.js') : root.StepCheckTeacherProgressConfig;
  var CH = node ? require('./teacher-charts.js') : root.StepCheckTeacherCharts;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function date(day) { var p = day.split('-'); return MONTHS[+p[1] - 1] + ' ' + (+p[2]); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function lower(s) { return /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function share(a, b) { return b ? a / b : 0; }

  // a student's state on a skill: its word, and the sentence that says what the word means
  var STATE = {
    got: { word: 'Has it', icon: 'M5 12.5l4.5 4.5L19 7.5' },
    recheck: { word: 'Check again', icon: 'M18.5 9.5A7 7 0 1 0 19 13M19 5v5h-5' },
    help: { word: 'Needs help', icon: 'M12 5v9M12 18.2v.3' },
    working: { word: 'Working on it', icon: 'M6.5 12h.01M12 12h.01M17.5 12h.01' },
    little: { word: 'Not enough yet', icon: 'M8 12h8' },
    none: { word: 'Not started', icon: '' }
  };
  function means(k) {
    var C = CFG.state;
    return { got: C.got.alone + ' different problems solved alone on ' + C.got.days + ' or more days, or ' + C.got.checkins + ' check-ins passed in a row.',
      recheck: 'Had it, then missed it on the last check-in.', help: 'The same mistake again and again, ' + C.checkinMisses + ' check-ins missed in a row, or many problems with none solved alone.',
      working: 'Some work so far, and nothing that needs you yet.', little: 'Fewer than ' + C.minSeen + ' problems or questions, so the app does not say.', none: 'No work on it in the app.' }[k];
  }
  // what was counted for one student on one skill, a sentence each
  function facts(m, num, skill, N) {
    var st = TP.state(m, num, skill), out = [], right = 0, D = (m.tests[num] || {})[skill] || [];
    if (!st.tried && !D.length) return ['No work on it in the app yet.'];
    D.forEach(function (d) { right += d.right; });
    if (st.tried) {
      var parts = [], alone = st.tried - st.helped - st.open;
      if (alone) parts.push(alone + ' alone'); if (st.helped) parts.push(st.helped + ' with help'); if (st.open) parts.push(st.open + ' not finished');
      out.push('Practice: ' + plural(st.tried, 'problem', 'problems') + ', ' + parts.join(', ') + '.');
    } else out.push('No practice on it in the app.');
    if (D.length) out.push('Check-ins: ' + right + ' of ' + plural(st.questions, 'question', 'questions') + ' right, on ' + plural(D.length, 'day', 'days') + '.');
    if (st.mistake) out.push('The same mistake in ' + st.mistake.n + ' problems: ' + lower(N.mistake(st.mistake.id)) + '.');
    if (st.missedRun >= CFG.state.checkinMisses) out.push('Missed it on the last ' + st.missedRun + ' check-ins.');
    if (st.state === 'little') out.push('That is too little to say more.');
    out.push('Last seen ' + date(st.last) + '.');
    return out;
  }
  // why a skill is one of a student's next ones
  var NEXT = {
    'gap-help': 'The class’s skill builds on it, and it needs help now.', 'gap-recheck': 'The class’s skill builds on it, and the last check-in missed it.', 'gap-missed': 'The class’s skill builds on it. Most of the class has it, and this student has little or no work on it.',
    help: 'It needs help, apart from the class’s skill.', recheck: 'Had it, then missed it on the last check-in.', 'class': 'It is the class’s skill this week.', next: 'Every skill it builds on is done, or not seen yet.'
  };
  // which way the check-ins go, for a student or the class. W: the weeks
  function trendWords(t, W) {
    var with_ = W.filter(function (w) { return w.checkin.of > 0; }), last = with_[with_.length - 1];
    if (!with_.length) return 'No check-ins yet.';
    var now = 'The last one: ' + last.checkin.right + ' of ' + last.checkin.of + ' right.';
    if (t.way === 'too-early') return 'Too early to tell: ' + plural(t.weeks, 'week', 'weeks') + ' of check-ins, and it takes ' + t.need + '. ' + now;
    return { up: 'Going up over ', down: 'Going down over ', level: 'About the same over ' }[t.way] + t.weeks + ' weeks. ' + now;
  }
  function gotWords(W) {
    var a = W[W.length - 1].got, b = W.length > 4 ? W[W.length - 5].got : null;
    if (b === null) return plural(a, 'skill', 'skills') + ' so far.';
    return plural(a, 'skill', 'skills') + ' so far, ' + (a > b ? (a - b) + ' more than 4 weeks ago.' : a === b ? 'the same as 4 weeks ago.' : (b - a) + ' fewer than 4 weeks ago, after a check-in asked again.');
  }
  function aloneWords(W) {
    var t = 0, a = 0, last = W.slice(-4);
    last.forEach(function (w) { t += w.practice.tried; a += w.practice.alone; });
    var span = last.length === 1 ? 'week' : last.length + ' weeks';
    if (!t) return 'No practice in the last ' + span + '.';
    return 'In the last ' + span + ', ' + a + ' of ' + plural(t, 'problem was', 'problems were') + ' solved alone.';
  }

  function create(kit, S, N, go, why) {
    var h = kit.h;
    function icon(k) {
      var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      s.setAttribute('class', 'ts-icon'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
      p.setAttribute('d', STATE[k].icon || 'M0 0'); s.appendChild(p);
      return s;
    }
    function badge(k) { return h('span', { class: 'ts-state ts-' + k }, icon(k), h('span', { text: STATE[k].word })); }
    function select(id, label, options, value, change) {
      var sel = h('select', { id: id, class: 't-select', onchange: function () { change(sel.value); } }, options.map(function (o) { return h('option', { value: o[0], selected: String(o[0]) === String(value) }, o[1]); }));
      return h('div', { class: 't-field ts-pick' }, h('label', { for: id, text: label }), sel);
    }

    // ---------------------------------------------------------------- every student on every skill of a unit
    // where the table was moved to, read right before the page is drawn again
    function keep() { var b = document.getElementById('ts-box'); S.left = b ? b.scrollLeft : 0; }
    function skills(main) {
      var m = S.m, unit = S.unit || TP.unitOf(m), sort = S.sort || 'need', G = TP.grid(m, unit, sort);
      var used = G.skills.map(function (k, i) { return i; }).filter(function (i) { return G.rows.some(function (r) { return r.cells[i].state !== 'none'; }); });
      var show = S.every || !used.length ? G.skills.map(function (k, i) { return i; }) : used, left = G.skills.length - used.length, now = TP.classSkill(m).skill;
      var sec = h('section', { class: 'panel ts-skills', 'aria-labelledby': 'ts-title' },
        h('h2', { class: 'step-title', id: 'ts-title', tabindex: '-1' }, 'Skills: ' + N.unit(unit)),
        h('p', { class: 't-sub', text: 'Press a box to see what was counted. Press a name to see that student.' }),
        h('div', { class: 'ts-picks' },
          select('ts-unit', 'Unit', m.units.map(function (u) { return [u, N.unit(u)]; }), unit, function (v) { S.unit = v; S.cell = null; S.left = 0; S.at = null; kit.render(); kit.focus('ts-unit'); }),
          select('ts-sort', 'Order of the students', [['need', 'Needs help first'], ['got', 'Most skills first'], ['num', 'Class list']], sort, function (v) { keep(); S.sort = v; kit.render(); kit.focus('ts-sort'); })));
      if (used.length && left > 0) sec.appendChild(h('div', { class: 'ts-more' }, h('p', { text: S.every ? 'Every skill of the unit is shown.' : plural(left, 'skill of this unit has', 'skills of this unit have') + ' no work from anyone yet, so ' + (left === 1 ? 'it is' : 'they are') + ' left out.' }),
        h('button', { type: 'button', class: 'btn btn--quiet', id: 'ts-every', onclick: function () { S.every = !S.every; S.cell = null; S.left = 0; kit.render(); kit.focus('ts-every'); } }, S.every ? 'Show only skills with work' : 'Show every skill')));
      if (!used.length) sec.appendChild(h('p', { class: 't-empty', text: 'No one has worked on this unit yet.' }));
      // one Tab stop for the table; the arrow keys go from box to box (the ARIA grid pattern), Enter opens one
      var body = h('tbody', { role: 'rowgroup' }), at = S.at || { r: 0, c: -1 };
      if (at.r >= G.rows.length || at.c >= show.length) at = { r: 0, c: -1 };
      G.rows.forEach(function (r, ri) {
        var open = S.cell && S.cell.num === r.num && show.some(function (i) { return G.skills[i] === S.cell.skill; });
        function stop(ci) { return at.r === ri && at.c === ci ? '0' : '-1'; }
        body.appendChild(h('tr', { role: 'row' }, h('th', { scope: 'row', role: 'rowheader', class: 'ts-name' }, h('button', { type: 'button', class: 'ts-who', id: 'ts-n-' + r.num, tabindex: stop(-1), 'data-r': ri, 'data-c': -1, onclick: function () { keep(); S.at = { r: ri, c: -1 }; go('student', r.num); } }, N.who(r.num))),
          show.map(function (i, ci) {
            var k = G.skills[i], st = r.cells[i].state, on = open && S.cell.skill === k;
            return h('td', { role: 'gridcell' }, h('button', { type: 'button', class: 'ts-cell ts-' + st, id: 'ts-' + r.num + '-' + k, tabindex: stop(ci), 'data-r': ri, 'data-c': ci, 'aria-expanded': String(!!on), 'aria-controls': on ? 'ts-why' : null,
              'aria-label': N.who(r.num) + ', ' + N.skill(k) + ': ' + STATE[st].word, onclick: function () { keep(); S.at = { r: ri, c: ci }; S.cell = on ? null : { num: r.num, skill: k }; kit.render(); kit.focus('ts-' + r.num + '-' + k); if (!on) kit.announce(facts(m, r.num, k, N).join(' ')); } }, icon(st), h('span', { class: 'ts-word', text: STATE[st].word })));
          })));
        if (open) body.appendChild(h('tr', { role: 'row', class: 'ts-why-row' }, h('td', { role: 'gridcell', colspan: String(show.length + 1) }, cellWhy(r.num, S.cell.skill))));
      });
      var table = h('table', { class: 't-table ts-table', role: 'grid', 'aria-labelledby': 'ts-title', onkeydown: move }, h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, h('th', { scope: 'col', role: 'columnheader', text: 'Student' }), show.map(function (i) {
        var k = G.skills[i], c = G.counts[i];
        return h('th', { scope: 'col', role: 'columnheader', class: k === now ? 'is-now' : '' }, h('span', { class: 'ts-skill', text: N.skill(k) }), h('span', { class: 'ts-count', text: c.got + ' of ' + c.of + ' have it' }), k === now ? h('span', { class: 'ts-now', text: 'This week' }) : null);
      }))), body);
      var box = show.length ? h('div', { class: 'ts-box', id: 'ts-box' }, table) : null, left = S.left;
      if (box) sec.appendChild(box);
      sec.appendChild(h('dl', { class: 'ts-key' }, ['help', 'recheck', 'working', 'got', 'little', 'none'].map(function (k) { return h('div', null, h('dt', null, badge(k)), h('dd', { text: means(k) })); })));
      main.appendChild(sec);
      // drawn again, the table stays where it was moved to
      if (box && left) box.scrollLeft = left;
      // the class over the weeks
      var W = TP.weeks(m), big = Math.max.apply(null, W.map(function (w) { return w.practice.tried; }));
      main.appendChild(h('section', { class: 'panel', 'aria-labelledby': 'ts-time' }, h('h2', { class: 'step-title', id: 'ts-time' }, 'The class over time'), h('div', { class: 'tc-row' },
        checkins('tc-class', W, TP.trend(m, W), 'Everyone together, no hints.'), gotten('tc-class-got', W, 'Skills that students have, added up over the class.'), practice('tc-class-practice', W, big))));
    }
    function move(e) {
      var b = e.target.closest ? e.target.closest('[data-r]') : null, D = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], r, c, to;
      if (!b) return;
      r = +b.getAttribute('data-r'); c = +b.getAttribute('data-c');
      if (D) { r += D[0]; c += D[1]; } else if (e.key === 'Home') c = -1; else if (e.key === 'End') c = b.closest('tr').querySelectorAll('[data-c]').length - 2; else return;
      to = b.closest('table').querySelector('[data-r="' + r + '"][data-c="' + c + '"]');
      e.preventDefault();
      if (!to) return;
      b.setAttribute('tabindex', '-1'); to.setAttribute('tabindex', '0'); S.at = { r: r, c: c }; to.focus();
    }
    function cellWhy(num, skill) {
      var st = TP.state(S.m, num, skill).state;
      return h('div', { class: 't-box ts-why', id: 'ts-why', role: 'group', 'aria-label': N.who(num) + ', ' + N.skill(skill) },
        h('p', null, h('strong', { text: N.who(num) + ', ' + lower(N.skill(skill)) + ': ' }), badge(st)),
        h('ul', { class: 't-facts' }, facts(S.m, num, skill, N).map(function (t) { return h('li', { text: t }); })),
        h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'ts-see', onclick: function () { go('student', num); } }, 'See ' + N.who(num)),
          copy('ts-link', skill)), h('p', { class: 'tp-url', id: 'ts-link-link', text: kit.linkUrl({ kind: 'skill', values: [skill] }) }), kit.copyOff('ts-link'));
    }
    function copy(id, skill, words) { var url = kit.linkUrl({ kind: 'skill', values: [skill] }); return kit.copyBtn(id, words || 'Copy practice link', false, function () { return url; }, function () { kit.selectWords(document.getElementById(id + '-link')); }); }

    // ---------------------------------------------------------------- the three charts, for a student or the class
    function wk(W) { return W.map(function (w) { return { n: w.n, name: date(w.week) }; }); }
    function lead(w) { return 'Week ' + w.n + ' (' + date(w.week) + '): '; }
    function checkins(id, W, t, sub) {
      return CH.make(h, { id: id, title: 'Check-ins', sub: sub, says: trendWords(t, W), kind: 'line', weeks: wk(W), series: [{ key: 'line', name: 'Right' }], max: 1,
        values: W.map(function (w) { return [w.checkin.of ? w.checkin.right / w.checkin.of : null]; }), ticks: [{ at: 0, name: '0%' }, { at: 0.5, name: '50%' }, { at: 1, name: '100%' }], goal: { at: CFG.student.aim, name: 'Goal ' + Math.round(100 * CFG.student.aim) + '%' },
        read: function (i) { var c = W[i].checkin; return lead(W[i]) + (c.of ? c.right + ' of ' + c.of + ' right.' : 'no check-in.'); },
        table: { head: ['Week of', 'Right', 'Questions', 'Share'], rows: W.map(function (w) { var c = w.checkin; return [date(w.week), c.of ? c.right : '–', c.of || '–', c.of ? Math.round(100 * share(c.right, c.of)) + '%' : '–']; }) } });
    }
    function gotten(id, W, sub) {
      var max = CH.top(Math.max.apply(null, W.map(function (w) { return w.got; })));
      return CH.make(h, { id: id, title: 'Skills so far', sub: sub, says: gotWords(W), kind: 'bars', weeks: wk(W), series: [{ key: 'solid', name: 'Skills' }], max: max, values: W.map(function (w) { return [w.got]; }),
        ticks: [{ at: 0, name: '0' }, { at: max / 2, name: String(max / 2) }, { at: max, name: String(max) }], read: function (i) { return lead(W[i]) + plural(W[i].got, 'skill', 'skills') + '.'; },
        table: { head: ['Week of', 'Skills so far'], rows: W.map(function (w) { return [date(w.week), w.got]; }) } });
    }
    function practice(id, W, big) {
      var max = CH.top(big);
      return CH.make(h, { id: id, title: 'Practice', sub: 'Problems each week. Hints are allowed here, so this is practice, not a result.', says: aloneWords(W), kind: 'stack', weeks: wk(W), series: [{ key: 'solid', name: 'Solved alone' }, { key: 'striped', name: 'Solved with help' }, { key: 'empty', name: 'Not finished' }], max: max,
        values: W.map(function (w) { return [w.practice.alone, w.practice.helped, w.practice.open]; }), ticks: [{ at: 0, name: '0' }, { at: max / 2, name: String(max / 2) }, { at: max, name: String(max) }],
        read: function (i) { var p = W[i].practice; return lead(W[i]) + (p.tried ? p.alone + ' alone, ' + p.helped + ' with help, ' + p.open + ' not finished.' : 'no practice.'); },
        table: { head: ['Week of', 'Alone', 'With help', 'Not finished'], rows: W.map(function (w) { var p = w.practice; return [date(w.week), p.alone, p.helped, p.open]; }) } });
    }

    // ---------------------------------------------------------------- one student
    function student(main) {
      var m = S.m, num = S.num, x = TP.student(m, num), at = m.students.map(function (s) { return s.num; }).indexOf(num), name = N.who(num);
      function other(d) { var s = m.students[(at + d + m.students.length) % m.students.length]; return h('button', { type: 'button', class: 'btn btn--quiet', id: d < 0 ? 'tu-prev' : 'tu-next', onclick: function () { go('student', s.num, d < 0 ? 'tu-prev' : 'tu-next'); } }, (d < 0 ? 'Before: ' : 'Next: ') + N.who(s.num)); }
      var place = null;
      TP.plan(m, S.edits).groups.forEach(function (g) { g.sets.forEach(function (s) { s.students.forEach(function (y) { if (y.num === num) place = { g: g, x: y }; }); }); });
      main.appendChild(h('section', { class: 'panel tu-head', 'aria-labelledby': 'tu-title' },
        h('div', { class: 'tu-pick' }, select('tu-who', 'Student', m.students.map(function (s) { return [s.num, N.who(s.num)]; }), num, function (v) { go('student', +v, 'tu-who'); }), h('div', { class: 'tu-steps' }, other(-1), other(1))),
        h('h2', { class: 'step-title', id: 'tu-title', tabindex: '-1' }, name),
        place ? h('p', null, h('strong', { text: 'This week: ' + why.GROUP[place.g.id] + '. ' }), why.say(place.x)) : h('p', { text: 'No work from this student yet.' }),
        x.change ? h('p', { class: 'tu-change' }, h('strong', { text: 'Time to try something different. ' }), 'The last ' + x.under + ' check-ins are all under the goal of ' + Math.round(100 * x.aim) + '%.') : null));
      if (!x.seen) return;
      var big = Math.max.apply(null, x.weeks.map(function (w) { return w.practice.tried; }));
      main.appendChild(h('section', { class: 'panel', 'aria-labelledby': 'tu-time' }, h('h2', { class: 'step-title', id: 'tu-time' }, 'Week by week'), h('div', { class: 'tc-row' },
        checkins('tc-checkins', x.weeks, x.trend, 'A few questions each week, no hints.'), gotten('tc-got', x.weeks, 'How many skills this student has.'), practice('tc-practice', x.weeks, big))));
      main.appendChild(h('div', { class: 'tu-two' }, next(x), slips(x)));
      main.appendChild(every(x));
    }
    function next(x) {
      var sec = h('section', { class: 'panel', 'aria-labelledby': 'tu-next-title' }, h('h2', { class: 'step-title', id: 'tu-next-title' }, 'Next ' + plural(x.next.length, 'skill', 'skills')), x.next.length ? null : h('p', { class: 't-empty', text: 'Every skill here is done.' }));
      sec.appendChild(h('ol', { class: 'tu-list' }, x.next.map(function (s, i) {
        var id = 'tu-l-' + i, url = kit.linkUrl({ kind: 'skill', values: [s.skill] });
        return h('li', null, h('p', null, h('strong', { text: N.skill(s.skill) + '. ' }), NEXT[s.why]), h('div', { class: 'tp-link' }, h('p', { class: 'tp-url', id: id + '-link', text: url }), copy(id, s.skill, 'Copy link for ' + lower(N.skill(s.skill))), kit.copyOff(id)));
      })));
      return sec;
    }
    function slips(x) {
      var sec = h('section', { class: 'panel', 'aria-labelledby': 'tu-slips' }, h('h2', { class: 'step-title', id: 'tu-slips' }, 'Mistakes that repeat'));
      if (!x.mistakes.length) { sec.appendChild(h('p', { class: 't-empty', text: 'No mistake came up twice.' })); return sec; }
      sec.appendChild(h('ol', { class: 'tu-list' }, x.mistakes.map(function (s) {
        var d = kit.reteach[s.id];
        return h('li', null, h('p', null, h('strong', { text: N.mistake(s.id) + '. ' }), 'In ' + plural(s.n, 'problem', 'problems') + (s.alone ? ', fixed alone in ' + s.alone + '.' : '.')), d ? h('p', null, h('strong', { text: 'Ask: ' }), d.ask) : null);
      })));
      sec.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'tu-print', onclick: function () { kit.printReteach(x.mistakes.filter(function (s) { return kit.reteach[s.id]; })); } }, 'Print warm-ups for ' + (x.mistakes.length === 1 ? 'it' : 'these'))));
      return sec;
    }
    // every skill with any work, by unit
    function every(x) {
      var m = S.m, sec = h('section', { class: 'panel', 'aria-labelledby': 'tu-every' }, h('h2', { class: 'step-title', id: 'tu-every' }, 'Every skill so far')), box = h('div', { class: 'tu-units' });
      m.units.forEach(function (u) {
        var list = m.skills.filter(function (s) { return s.unit === u && TP.state(m, x.num, s.id).state !== 'none'; });
        if (list.length) box.appendChild(h('div', { class: 'tu-unit' }, h('h3', { class: 'step-title', text: N.unit(u) }), h('ul', { class: 'tu-skills' }, list.map(function (s) { return h('li', null, h('span', { text: N.skill(s.id) }), badge(TP.state(m, x.num, s.id).state)); }))));
      });
      sec.appendChild(box);
      return sec;
    }
    return { skills: skills, student: student };
  }

  root.StepCheckTeacherViews = { create: create, words: { STATE: STATE, means: means, facts: facts, NEXT: NEXT, trendWords: trendWords, gotWords: gotWords, aloneWords: aloneWords } };
  if (node) module.exports = root.StepCheckTeacherViews;
}(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this)));
