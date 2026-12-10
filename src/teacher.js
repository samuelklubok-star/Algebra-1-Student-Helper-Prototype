/*
 * Algebra Step Checker: teacher page, served by server/index.js at /teacher.
 * Classroom-ready version 1 (K24, K25, K26): the one teacher page.
 *  - Open (no key): "Make a link for your class" (regions, skills, problems to tick, Spanish, large text, a worked
 *    example first): the link and the pick path in words, "Open it as a student"; and "Make a class code". It shows no
 *    answers: anyone who knows the address can open it.
 *  - The private dashboard link (#c=CODE&k=KEY, after the server accepted the key): the same maker with the class code in
 *    the link, "Show answers" for the picked problems (closed on every load) and a printable answer list (printed from an
 *    address with no key), the totals for Today, Yesterday (the last day with practice before today), 7 and 30 days, in
 *    the set's order when the dashboard link carries the set (#…&set=), the top slip per problem (the server leaves the cell
 *    out under a minimum count), "Make a warm-up link" from Yesterday. The page refreshes itself while its tab is visible
 *    (quietly: focus and folds stay, nothing is announced, "Pause updates" stops it).
 * The private dashboard link carries the class code and a secret key after the # (#c=CODE&k=KEY), so the key is never
 * sent in a page request or written to a server log. Nothing is stored in the browser. Needs StepCheckTeacherData
 * (scripts/teacher-data.js: names, levels and the engine's answers) and StepCheckLink (src/link.js, write()).
 */
(function () {
  'use strict';

  var TD = window.StepCheckTeacherData || { problems: {}, answers: {}, skills: {}, units: [], mistakes: {} };
  var LK = window.StepCheckLink;
  var CLASS_CODE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
  var REFRESH_MS = 45000;          // the dashboard's own refresh while its tab is visible (K25: 30 to 60 s)
  var BACKOFF_MAX_MS = 300000;     // K25 §2: after failures the wait doubles, up to 5 minutes
  var MAX_PICK = (LK && LK.LIMITS && LK.LIMITS.pMax) || 8;

  // ---------------------------------------------------------------- DOM helpers (same as src/app.js)
  function $(id) { return document.getElementById(id); }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function announce(text) { var s = $('t-status'); s.textContent = ''; setTimeout(function () { s.textContent = text; }, 50); }
  function focus(id) { var el = $(id); if (el) el.focus(); }
  function clock(d) { return d ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''; }

  // ---------------------------------------------------------------- state and server calls
  var state = {
    view: 'make',          // make | made | dashboard | deleted
    code: '', key: '',     // the class open in the dashboard
    set: [], opts: {},     // the set the dashboard link carries (#…&set=), and its lang / text / example
    made: null,            // { code, key } just made
    data: null,            // { periods: { today, yesterday, 7, 30 }, yesterdayDay, today, slips, slipMin }
    period: 'today',
    loading: false, timed: false, error: '', updated: null, timedError: false, paused: false, fails: 0,
    confirm: false, deleteError: '', deleted: '',
    howOpen: false, answersOpen: false, keyOk: false,
    pick: { unit: '', skill: '', ticks: {}, es: false, large: false, example: false },
    warm: null
  };

  function readLink() {
    var p = {};
    (window.location.hash || '').replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i <= 0) return;
      try { p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { /* skip a broken part */ }
    });
    var code = String(p.c || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (!(CLASS_CODE.test(code) && p.k)) return null;
    var set = String(p.set || '').split(',').filter(function (id) { return /^[a-z0-9-]{1,64}$/.test(id) && Object.prototype.hasOwnProperty.call(TD.problems, id); }).slice(0, 10);
    return { code: code, key: p.k, set: set, opts: { lang: p.lang === 'es' ? 'es' : null, text: p.text === 'large' ? 'large' : null, example: p.example === '1' } };
  }
  function base() { return window.location.origin + '/'; }
  function studentLink(code) { return base() + '?class=' + code; }
  function dashboardHash(code, key, set) { return '#c=' + code + '&k=' + encodeURIComponent(key) + (set && set.length ? '&set=' + set.join(',') : ''); }

  function api(method, path, key) {
    var headers = { accept: 'application/json' };
    if (key) headers.authorization = 'Bearer ' + key;
    return window.fetch(path, { method: method, headers: headers, cache: 'no-store' }).then(function (res) {
      return res.json().then(null, function () { return {}; }).then(function (body) { return { status: res.status, body: body || {} }; });
    }, function () { return { status: 0, body: {} }; });
  }

  // ---------------------------------------------------------------- names and numbers
  function prob(id) { return Object.prototype.hasOwnProperty.call(TD.problems, id) ? TD.problems[id] : null; }
  function problemName(id) {
    if (id === 'custom') return 'Their own problems (counted together)';
    var p = prob(id);
    return p ? p[0] : id;
  }
  function topicName(id) { var p = prob(id); return p ? p[1] : ''; }
  function skillOf(id) { var p = prob(id); return p ? p[2] : ''; }
  function levelOf(id) { var p = prob(id); return p ? p[3] : 3; }
  function mistakeName(id) { return TD.mistakes[id] || id; }
  var ORDER = Object.keys(TD.problems);
  function problemOrder(id) { var i = ORDER.indexOf(id); return i < 0 ? ORDER.length : i; }
  // a skill's problems in the order a student meets them (the student page's skillOrder): easiest first, plain before a story
  function skillList(skill) {
    return ORDER.filter(function (id) { return TD.problems[id][2] === skill; }).map(function (id, i) { return { id: id, i: i }; }).sort(function (a, b) {
      return TD.problems[a.id][3] - TD.problems[b.id][3] || TD.problems[a.id][4] - TD.problems[b.id][4] || a.i - b.i;
    }).map(function (x) { return x.id; });
  }
  function total(counts) { return Object.keys(counts || {}).reduce(function (a, k) { return a + counts[k]; }, 0); }
  function pct(n, d) { return d ? Math.round(100 * n / d) + '%' : '–'; }
  function dayWords(day) {
    if (!day) return '';
    try { return new Date(day + 'T12:00:00Z').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); } catch (e) { return day; }
  }
  // K25 / K26: a name for every period (the captions, the empty lines and the announcement read it)
  function periodName(p) {
    if (p === 'today') return 'today';
    if (p === 'yesterday') return state.data && state.data.yesterdayDay ? 'the last day with practice before today (' + dayWords(state.data.yesterdayDay) + ')' : 'the last day with practice before today';
    return p === '7' ? 'the last 7 days' : 'the last 30 days';
  }
  function inPeriod(p) { return p === 'today' ? 'today' : 'in ' + periodName(p); }   // "No mistakes found today" / "in the last 7 days"
  var PERIODS = [['today', 'Today'], ['yesterday', 'Last practice day'], ['7', 'Last 7 days'], ['30', 'Last 30 days']];
  // K26 §2: the last practice day's button carries its date in words ("Last practice day, Tue, Dec 9")
  function periodLabel(p) { return p[0] === 'yesterday' && state.data && state.data.yesterdayDay ? p[1] + ', ' + dayWords(state.data.yesterdayDay) : p[1]; }

  // ---------------------------------------------------------------- where the page runs (K24: the localhost warning)
  function loopback(host) {
    host = String(host || '').toLowerCase().replace(/^\[|\]$/g, '');
    return !host || host === 'localhost' || /\.localhost$/.test(host) || /^127\./.test(host) || host === '::1' || host === '0.0.0.0';
  }
  function hostWarning() {
    var loc = window.location;
    if (loc.protocol === 'file:' || loopback(loc.hostname)) return 'Students can’t open this address. Ask the person who runs the server to put it on the school’s network over HTTPS.';
    if (loc.protocol === 'http:') return 'This page isn’t using HTTPS. Don’t use it with real students yet.';
    return null;
  }
  var warnSeq = 0;
  function warningEl() {
    var w = hostWarning();
    return w ? h('p', { class: 't-warn', id: 't-warn-' + (++warnSeq), role: 'note' }, h('span', { class: 't-warn__icon', 'aria-hidden': 'true', text: '⚠ ' }), w) : null;
  }

  // ---------------------------------------------------------------- pieces
  function closeAnswers() { if (state.answersOpen) { state.answersOpen = false; var det = $('t-answers'); if (det) det.open = false; } }
  function copyField(id, label, value, note) {
    var input = h('input', { type: 'text', id: id, class: 't-copy-input', readonly: true, value: value, 'aria-describedby': note ? id + '-note' : null });
    var btn = h('button', { type: 'button', class: 'btn btn--ghost', id: id + '-copy' }, 'Copy');
    btn.addEventListener('click', function () {
      closeAnswers();   // the answers close on Copy (K24 C14)
      var done = function (copied) {
        btn.textContent = copied ? 'Copied' : 'Copy';
        if (!copied) { input.focus(); input.select(); }
        announce(copied ? 'Copied.' : 'The link is selected. Press Ctrl+C or Command+C to copy it.');
        setTimeout(function () { btn.textContent = 'Copy'; }, 2500);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(input.value).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
    return h('div', { class: 't-field' },
      h('label', { for: id, text: label }),
      h('div', { class: 'custom-row' }, input, btn),
      note ? h('p', { class: 'field-note', id: id + '-note', text: note }) : null);
  }

  function tile(label, value, note) {
    return h('div', { class: 't-tile' },
      h('p', { class: 't-tile__label', text: label }),
      h('p', { class: 't-tile__value', text: String(value) }),
      note ? h('p', { class: 't-tile__note', text: note }) : null);
  }

  function panel(id, title, sub) {
    var sec = h('section', { class: 'panel', 'aria-labelledby': id },
      h('h2', { class: 'step-title', id: id, tabindex: '-1' }, title));
    if (sub) sec.appendChild(h('p', { class: 't-sub', text: sub }));
    return sec;
  }

  // ---------------------------------------------------------------- the link maker (K24)
  function pickedIds() {
    var P = state.pick, order = P.skill ? skillList(P.skill) : [];
    return Object.keys(P.ticks).filter(function (id) { return P.ticks[id]; }).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
  }
  function linkFor(cls) {
    var P = state.pick, ids = pickedIds();
    if (!LK || (!P.skill && !ids.length)) return '';
    var o = { base: base(), set: ids, lang: P.es ? 'es' : null, text: P.large ? 'large' : null, example: P.example, cls: cls || null };
    if (!ids.length) o.skill = P.skill;
    return LK.write(o);
  }
  // the pick path in words, in English and Spanish, for a host that drops the link; problem numbers only when the set is
  // the skill's first n in the graded order (else "use the link")
  function pickPath() {
    var P = state.pick, unit = null, i;
    for (i = 0; i < TD.units.length; i++) if (TD.units[i][0] === P.unit) unit = TD.units[i];
    if (!unit || !P.skill) return null;
    var ids = pickedIds(), list = skillList(P.skill), firstN = ids.length && ids.every(function (id, k) { return list[k] === id; });
    var en = 'Pick what to practice → ' + unit[1] + ' → ' + TD.skills[P.skill];
    var es = 'Elige qué practicar → ' + (unit[3] || unit[1]) + ' → ' + ((TD.skillsEs && TD.skillsEs[P.skill]) || TD.skills[P.skill]);
    if (ids.length) {
      en += firstN ? ' → problems 1 to ' + ids.length : ' (use the link for these problems)';
      es += firstN ? ' → problemas 1 a ' + ids.length : ' (usa el enlace para estos problemas)';
    }
    return { en: en, es: es };
  }
  function makerPanel(cls) {
    var P = state.pick;
    var sec = panel('maker-title', cls ? 'Make a link for class ' + cls : 'Make a link for your class',
      'Pick a topic and a skill; students who open the link start on its first problem.' + (cls ? '' : ' This page shows no answers.'));
    // the regions, then the region's skills: buttons that say which one is picked (aria-pressed), as the student picker does
    var pickList = function (id, label, items, now, onPick) {
      var ul = h('ul', { class: 'mk-list', id: id, 'aria-label': label });
      items.forEach(function (it) {
        ul.appendChild(h('li', null, h('button', { type: 'button', class: 'mk-pick', id: id + '-' + it.id, 'aria-pressed': it.id === now ? 'true' : 'false', onclick: function () { onPick(it.id); } },
          it.id === now ? '✓ ' : '', it.name)));
      });
      return h('div', { class: 'mk-row mk-row--col' }, h('p', { class: 'mk-label', text: label }), ul);
    };
    sec.appendChild(pickList('t-unit', 'Topic', TD.units.map(function (u) { return { id: u[0], name: u[1] }; }), P.unit, function (u) {
      P.unit = P.unit === u ? '' : u; P.skill = ''; P.ticks = {}; render(); focus('t-unit-' + u);
    }));
    if (P.unit) {
      var unit = TD.units.filter(function (u) { return u[0] === P.unit; })[0];
      sec.appendChild(pickList('t-skill', 'Skill', unit[2].filter(function (id) { return skillList(id).length; }).map(function (id) { return { id: id, name: TD.skills[id] }; }), P.skill, function (id) {
        P.skill = P.skill === id ? '' : id; P.ticks = {}; render(); focus('t-skill-' + id);
      }));
    }
    if (!P.skill) return sec;
    var picked = pickedIds().length;
    var fs = h('fieldset', { class: 'mk-problems' }, h('legend', { text: 'Problems: tick up to ' + MAX_PICK + ', or none for the whole list' }));
    skillList(P.skill).forEach(function (id, i) {
      var cb = h('input', { type: 'checkbox', id: 't-p-' + id, checked: !!P.ticks[id], disabled: !P.ticks[id] && picked >= MAX_PICK, onchange: function () { P.ticks[id] = cb.checked; render(); focus('t-p-' + id); } });
      fs.appendChild(h('p', { class: 'mk-check' }, cb, ' ', h('label', { for: 't-p-' + id, text: (i + 1) + '. ' + problemName(id) })));
    });
    if (picked >= MAX_PICK) fs.appendChild(h('p', { class: 'field-note', role: 'status', text: 'You picked ' + picked + '. That is the most for one link.' }));
    sec.appendChild(fs);
    var opt = function (id, label, key) {
      var cb = h('input', { type: 'checkbox', id: id, checked: !!P[key], onchange: function () { P[key] = cb.checked; render(); focus(id); } });
      return h('p', { class: 'mk-check' }, cb, ' ', h('label', { for: id, text: label }));
    };
    sec.appendChild(h('div', { class: 'mk-opts' }, opt('t-es', 'Spanish', 'es'), opt('t-large', 'Large text', 'large'), opt('t-example', 'A worked example first', 'example')));
    sec.appendChild(h('p', { class: 'field-note', text: 'Your own worksheet problems: type them in “Make a link for my class” under “For teachers” on the student page, where the checker reads each one before it goes in a link.' }));
    var forStudents = h('div', { class: 't-box t-box--students', role: 'group', 'aria-labelledby': 't-for-students' }, h('h3', { id: 't-for-students', text: 'For students' }));
    forStudents.appendChild(copyField('t-set-link', 'The link', linkFor(cls), 'Never share an address that has teacher=1 in it.'));
    var w = warningEl();
    if (w) { forStudents.appendChild(w); var f = forStudents.querySelector('#t-set-link'); if (f) f.setAttribute('aria-describedby', 't-set-link-note ' + w.id); }
    var pp = pickPath();
    if (pp) forStudents.appendChild(h('div', { class: 'mk-path', id: 't-path' }, h('p', { text: 'If the link does not open, students can pick:' }), h('p', { lang: 'en', text: pp.en }), h('p', { lang: 'es', text: pp.es })));
    // "Open it as a student": the set link without class= and teacher=1, in a new tab that cannot read this one (K24 C9)
    forStudents.appendChild(h('p', null, h('a', { class: 'btn btn--ghost', id: 't-open-student', href: linkFor(null), target: '_blank', rel: 'noopener noreferrer', onclick: closeAnswers }, 'Open it as a student')));
    sec.appendChild(forStudents);
    if (cls && state.keyOk) {
      var only = h('div', { class: 't-box', role: 'group', 'aria-labelledby': 't-only-you' }, h('h3', { id: 't-only-you', text: 'Only for you' }));
      only.appendChild(answersBox());
      var ids = pickedIds();
      if (ids.length) only.appendChild(copyField('t-dash-set', 'Your dashboard for this set: Today lists these problems in order', window.location.origin + '/teacher' + dashboardHash(state.code, state.key, ids)));
      sec.appendChild(only);
    }
    return sec;
  }
  // "Show answers" (K24 C1, C14): only on the private dashboard link after the server accepted its key; closed on every
  // load, below the student link; closed again on Copy and "Open it as a student". Each answer is the engine's own.
  function answersBox() {
    var ids = pickedIds().length ? pickedIds() : skillList(state.pick.skill);
    var det = h('details', { class: 't-answers', id: 't-answers', open: state.answersOpen, ontoggle: function () { state.answersOpen = det.open; } },
      h('summary', { text: 'Show answers' }));
    var ol = h('ol', { class: 't-answer-list' });
    ids.forEach(function (id) { ol.appendChild(h('li', null, h('span', { class: 't-problem', text: problemName(id) }), ' — ', h('strong', { text: TD.answers[id] || 'the checker will check this one' }))); });
    det.appendChild(ol);
    det.appendChild(h('button', { type: 'button', class: 'btn btn--ghost', id: 't-print-answers', onclick: function () { printAnswers(ids); } }, 'Print the answer list'));
    return det;
  }
  // printed from an address with no key and a title with no class code (K24 C2); the print view holds the list only
  function printAnswers(ids) {
    var box = $('t-print'), hash = window.location.hash, title = document.title;
    clear(box);
    box.appendChild(h('h2', { text: 'Answer list · ' + (TD.skills[state.pick.skill] || '') }));
    var ol = h('ol');
    ids.forEach(function (id) { ol.appendChild(h('li', { text: problemName(id) + ' — ' + (TD.answers[id] || '') })); });
    box.appendChild(ol);
    box.hidden = false;
    document.body.classList.add('t-printing');
    try { window.history.replaceState(null, '', '/teacher'); } catch (e) { /* the address stays */ }
    document.title = 'Answer list · Algebra Step Checker';
    var done = function () {
      document.body.classList.remove('t-printing'); box.hidden = true; clear(box);
      document.title = title;
      try { window.history.replaceState(null, '', '/teacher' + hash); } catch (e) { /* nothing */ }
    };
    try { window.print(); } catch (e) { /* no print here */ }
    setTimeout(done, 0);
  }

  // ---------------------------------------------------------------- the tables
  // Mistake types, most common first: one bar per type in a single color, with the number at the bar's end.
  function mistakesTable(sums, attempts) {
    var rows = Object.keys(sums.mistakes).filter(function (id) { return sums.mistakes[id] > 0; })
      .map(function (id) { return { id: id, n: sums.mistakes[id], label: mistakeName(id) }; })
      .sort(function (a, b) { return b.n - a.n || a.label.localeCompare(b.label); });
    if (!rows.length) return h('p', { class: 't-empty', text: 'No mistakes found ' + inPeriod(state.period) + '.' });
    var most = rows[0].n;
    var body = h('tbody');
    rows.forEach(function (r) {
      var bar = h('span', { class: 't-bar', 'aria-hidden': 'true' });
      bar.style.width = 'calc((100% - 3rem) * ' + (r.n / most).toFixed(4) + ')';
      body.appendChild(h('tr', { title: r.label + ': ' + r.n + ' of ' + attempts + ' problems (' + pct(r.n, attempts) + ')' },
        h('th', { scope: 'row', text: r.label }),
        h('td', { class: 't-bar-cell' }, h('div', { class: 't-bar-track' }, bar, h('span', { class: 't-bar-value', text: String(r.n) })))));
    });
    return h('div', { class: 'table-wrap' }, h('table', { class: 't-table', id: 't-mistakes' },
      h('caption', { class: 'sr-only', text: 'Mistake types and the number of problems where each came up, ' + periodName(state.period) }),
      h('thead', null, h('tr', null, h('th', { scope: 'col', text: 'Mistake type' }), h('th', { scope: 'col', text: 'Problems' }))),
      body));
  }

  // the top slip of one problem, in words with its unit; the server leaves it out under its minimum count
  // the top slip of one problem, in words with its unit; the server leaves out a slip that came up fewer than its minimum
  // times (K26 §3), so the browser never holds a small count
  function topSlipWords(sums, id) {
    var top = sums.top && sums.top[id], min = (state.data && state.data.slipMin) || 3;
    if (top) return mistakeName(top.id) + ': ' + top.n + ' of ' + top.tries + ' tries';
    if (!state.data || !state.data.slips) return '–';
    return 'No slip came up ' + min + ' or more times';
  }
  // Each problem students worked on: finished, not finished, the share finished as a small meter and the top slip. In
  // Today from a set's dashboard link, the set's problems come first in its order, "Not started" in words.
  function problemsTable(sums) {
    var live = state.period === 'today', setOrder = live || state.period === 'yesterday';
    var ids = Object.keys(sums.finished).concat(Object.keys(sums.unfinished)).filter(function (id, i, all) { return all.indexOf(id) === i; });
    var rows = ids.map(function (id) { return { id: id, done: sums.finished[id] || 0, open: sums.unfinished[id] || 0 }; })
      .filter(function (r) { return r.done + r.open > 0; });
    if (setOrder && state.set.length) {
      var inSet = {};
      state.set.forEach(function (id) { inSet[id] = true; });
      var head = state.set.map(function (id) { return { id: id, done: sums.finished[id] || 0, open: sums.unfinished[id] || 0, set: true }; });
      var restRows = rows.filter(function (r) { return !inSet[r.id]; }).sort(function (a, b) { return (a.id === 'custom') - (b.id === 'custom') || problemOrder(a.id) - problemOrder(b.id); });
      rows = head.concat(restRows);
    } else {
      // least finished first (7 and 30 days, Yesterday, and Today with no set); their own problems last
      rows.sort(function (a, b) { return (a.id === 'custom') - (b.id === 'custom') || b.open - a.open || b.done - a.done || problemOrder(a.id) - problemOrder(b.id); });
    }
    if (!rows.length) return h('p', { class: 't-empty', text: 'No problems counted ' + inPeriod(state.period) + '.' });
    var WR = state.warm && state.period === 'yesterday' ? warmPick() : null;   // the rows whose top slip the warm-up is for
    var body = h('tbody');
    rows.forEach(function (r, i) {
      var tries = r.done + r.open, share = tries ? r.done / tries : 0;
      var fill = h('span', { class: 't-meter__fill' });
      fill.style.width = (100 * share).toFixed(1) + '%';
      var warmMark = WR && WR.why === 'slip' && WR.slips[0] && sums.top && sums.top[r.id] && sums.top[r.id].id === WR.slips[0].id ? h('span', { class: 't-topic', text: 'behind the warm-up' }) : null;
      body.appendChild(h('tr', { 'data-id': r.id },
        h('th', { scope: 'row' }, r.set ? h('span', { class: 't-setno', text: 'Problem ' + (i + 1) + ': ' }) : null, h('span', { class: 't-problem', text: problemName(r.id) }),
          r.id !== 'custom' ? h('span', { class: 't-topic', text: topicName(r.id) }) : null, warmMark),
        h('td', { class: 't-num' }, tries ? String(r.done) : h('span', { class: 't-notyet', text: 'Not started' })),
        h('td', { class: 't-num', text: tries ? String(r.open) : '' }),
        h('td', { class: 't-share t-share-col' }, tries ? [h('span', { class: 't-meter', 'aria-hidden': 'true' }, fill), h('span', { class: 't-num', text: pct(r.done, tries) })] : null),
        h('td', { class: 't-slip', text: r.id === 'custom' || !tries ? '' : topSlipWords(sums, r.id) })));
    });
    return h('div', { class: 'table-wrap' }, h('table', { class: 't-table', id: 't-problems' },
      h('caption', { class: 'sr-only', text: 'Problems finished and not finished, and the slip that came up most, ' + periodName(state.period) }),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col', text: 'Problem' }), h('th', { scope: 'col', class: 't-num', text: 'Finished' }),
        h('th', { scope: 'col', class: 't-num', text: live ? 'Not finished yet' : 'Not finished' }), h('th', { scope: 'col', class: 't-share-col', text: 'Share finished' }),
        h('th', { scope: 'col', text: 'Slip that came up most' }))),
      body));
  }

  // ---------------------------------------------------------------- the warm-up link (K26)
  // From the last practice day (resolved K26 §4): the pick is src/warmup.js (pure, tested in Node): the top named slip's
  // home skill (a slip counts when it came up in slipMin problems or more; never "other"), three problems of that skill,
  // easiest first, levels 1 and 2, none counted in the last 7 days, none in the set, never one a guess can answer. The
  // teacher sees the reason, can pick another skill ("Warm up on"), sets the three options, and copies the link.
  var WU = window.StepCheckWarmup;
  function warmPick() {
    var sums = state.data && state.data.periods.yesterday, W = state.warm;
    if (!sums || !W || !WU) return null;
    var used = {}, week = state.data.periods['7'] || { finished: {}, unfinished: {} }, tries = {};
    [week, sums].forEach(function (x) { Object.keys(x.finished).concat(Object.keys(x.unfinished)).forEach(function (id) { used[id] = true; }); });
    Object.keys(sums.finished).concat(Object.keys(sums.unfinished)).forEach(function (id) { tries[id] = (sums.finished[id] || 0) + (sums.unfinished[id] || 0); });
    var day = Object.keys(tries).filter(function (id) { return id !== 'custom' && prob(id); }).sort(function (a, b) { return tries[b] - tries[a] || problemOrder(a) - problemOrder(b); });
    return WU.pick({ mistakes: sums.mistakes, day: day, used: used, set: state.set, problems: TD.problems, order: ORDER,
      mistakeSkills: TD.mistakeSkills || {}, skill: W.skill, min: state.data.slipMin || 3 });
  }
  function makeWarm() {
    if (!state.data || !state.data.periods.yesterday) return;
    state.warm = { at: new Date(), skill: null, opts: { es: state.opts.lang === 'es', large: !!state.opts.text, example: !!state.opts.example } };
    render();
    focus('warm-title');
  }
  function warmBox() {
    var W = state.warm, R = warmPick(), sec = panel('warm-title', 'A warm-up for the next class');
    if (!R) return sec;
    var sums = state.data.periods.yesterday, attempts = total(sums.finished) + total(sums.unfinished), dayW = dayWords(state.data.yesterdayDay);
    sec.appendChild(h('p', { id: 'warm-why', text: R.slips.length ?
      mistakeName(R.slips[0].id) + ' came up in ' + R.slips[0].n + ' of ' + attempts + ' problems on ' + dayW + '.' :
      'No slip came up in ' + R.min + ' or more problems on ' + dayW + '. Pick a skill to warm up on.' }));
    if (!R.choices.length) { sec.appendChild(h('p', { text: 'Nothing on that day points to a skill yet.' })); return sec; }
    var sel = h('select', { id: 'warm-skill', onchange: function () { W.skill = sel.value || null; render(); focus('warm-skill'); } });
    if (!R.skill) sel.appendChild(h('option', { value: '', text: 'Pick a skill' }));
    R.choices.forEach(function (sk) { sel.appendChild(h('option', { value: sk, selected: sk === R.skill, text: TD.skills[sk] || sk })); });
    sec.appendChild(h('div', { class: 't-field' }, h('label', { for: 'warm-skill', text: 'Warm up on' }), sel));
    if (R.skill) {
      if (R.picks.length) {
        sec.appendChild(h('p', { text: 'The easiest problems of this skill that the class did not practice in the last 7 days:' }));
        var ol = h('ol', { id: 'warm-list' });
        R.picks.forEach(function (id) { ol.appendChild(h('li', { 'data-id': id, text: problemName(id) + ' · for the warm-up' })); });
        sec.appendChild(ol);
        if (R.picks.length < R.count) sec.appendChild(h('p', { class: 'field-note', text: 'Only ' + R.picks.length + ' fresh problem' + (R.picks.length === 1 ? ' is' : 's are') + ' left for this skill.' }));
        var O = W.opts, opt = function (id, label, key) {
          var cb = h('input', { type: 'checkbox', id: id, checked: !!O[key], onchange: function () { O[key] = cb.checked; render(); focus(id); } });
          return h('p', { class: 'mk-check' }, cb, ' ', h('label', { for: id, text: label }));
        };
        sec.appendChild(h('div', { class: 'mk-opts' }, opt('warm-es', 'Spanish', 'es'), opt('warm-large', 'Large text', 'large'), opt('warm-example', 'A worked example first', 'example')));
        var link = LK ? LK.write({ base: base(), set: R.picks, cls: state.code, lang: O.es ? 'es' : null, text: O.large ? 'large' : null, example: O.example }) : '';
        sec.appendChild(copyField('warm-link', 'Warm-up link', link, 'Made from the totals at ' + clock(W.at) + '.'));
      } else sec.appendChild(h('p', { text: 'No fresh problem of this skill is left at levels 1 and 2. Pick another skill.' }));
    }
    sec.appendChild(h('p', { class: 'field-note', text: 'To finish that day’s set instead, send its link again with &from= and the number of the problem to start at.' }));
    return sec;
  }

  // ---------------------------------------------------------------- views
  function renderMake(main) {
    main.appendChild(makerPanel(null));
    var sec = panel('make-title', 'Make a class code');
    sec.appendChild(h('p', { text: 'Students join your class with a short code. You see how many problems the class finished, which ones were left unfinished, and which mistakes came up most.' }));
    sec.appendChild(h('ul', { class: 't-facts' },
      h('li', { text: 'No names, accounts or student work. Nothing tells one student from another.' }),
      h('li', { text: 'Totals older than 30 days are deleted automatically. You can delete everything sooner.' }),
      h('li', { text: 'You get a private dashboard link. Save it: it can’t be recovered.' })));
    sec.appendChild(h('div', { class: 'check-row' },
      h('button', { type: 'button', class: 'btn btn--primary', id: 'btn-make', disabled: state.loading, onclick: makeClass }, state.loading ? 'Making a code…' : 'Make a class code')));
    if (state.error) sec.appendChild(h('p', { class: 'field-error', role: 'alert', text: state.error }));
    main.appendChild(sec);
    // the one screen of setup words (about 250)
    var how = panel('use-title', 'Using it in class');
    how.appendChild(h('ol', { class: 't-facts' },
      h('li', { text: 'Make a class code, then pick a skill or tick a few problems above. Copy the link for students.' }),
      h('li', { text: 'Students open the link. They start on problem 1, write one step per line and press Check. A hint asks a question; it never gives the answer.' }),
      h('li', { text: 'Your private dashboard refreshes itself. Today shows each problem: finished, not finished yet, and the slip that came up most. A raised hand is still how a student asks for you.' }),
      h('li', { text: 'At the end, each student opens “Show your teacher”: one card per device, with Print and Copy. The app keeps nothing after the tab closes.' }),
      h('li', { text: 'The next day, “Last practice day” shows the class’s last day, and “Make a warm-up link” picks fresh problems of the skills that were hardest.' })));
    how.appendChild(h('p', { class: 'field-note', text: 'Share the student link only with your class, keep the dashboard link private, and delete the class at the end of a unit or year. The privacy review in the project’s docs says what is kept and where.' }));
    main.appendChild(how);
  }

  function renderMade(main) {
    var m = state.made;
    var sec = panel('made-title', 'Your class code');
    sec.appendChild(h('p', { class: 't-code', id: 'made-code', text: m.code }));
    sec.appendChild(h('div', { class: 't-box t-box--students', role: 'group', 'aria-labelledby': 't-made-students' }, h('h3', { id: 't-made-students', text: 'For students' }),
      copyField('student-link', 'Link for students', studentLink(m.code), 'Students can also press “Join a class” on the student page and type the code.'), warningEl()));
    sec.appendChild(h('div', { class: 't-keep t-box', role: 'group', 'aria-labelledby': 't-made-only' }, h('h3', { id: 't-made-only', text: 'Only for you' }),
      copyField('private-link', 'Your private dashboard link', window.location.origin + '/teacher' + dashboardHash(m.code, m.key)),
      h('p', null, h('strong', { text: 'Save this link now.' }), ' Bookmark it or keep it somewhere safe. Anyone with it can see your class totals, and it can’t be recovered if you lose it.')));
    sec.appendChild(h('div', { class: 'check-row' }, h('a', { class: 'btn btn--primary', id: 'open-dashboard', href: dashboardHash(m.code, m.key) }, 'Open my dashboard')));
    main.appendChild(sec);
  }

  function renderProblem(main) {
    var gone = state.error === 'gone', bad = state.error === 'bad-link';
    var sec = panel('problem-title', gone ? 'This class doesn’t exist anymore' : bad ? 'This dashboard link isn’t complete' : 'The server didn’t answer');
    sec.appendChild(h('p', {
      text: gone ? 'It may have been deleted, or 30 days passed with no practice. You can make a new class code.' :
        bad ? 'Copy the whole link, including everything after the #, and open it again.' :
          state.error === 'busy' ? 'Too many requests. Wait a minute and try again.' : 'Check your connection and try again.'
    }));
    sec.appendChild(h('div', { class: 'check-row' }, gone || bad ?
      h('a', { class: 'btn btn--ghost', href: '/teacher' }, 'Make a new class code') :
      h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-retry', onclick: function () { load(false); } }, 'Try again')));
    main.appendChild(sec);
  }

  function updatedWords() {
    return state.timedError ? 'Not updated since ' + clock(state.updated) + '. Trying again soon.' : state.updated ? 'Updated ' + clock(state.updated) + (state.paused ? ' · updates paused' : ' · updates by itself') : '';
  }
  function renderDashboard(main) {
    if (state.error && (state.error === 'gone' || state.error === 'bad-link' || !state.data)) { renderProblem(main); return; }
    main.appendChild(h('div', { class: 'panel t-share-panel' },
      copyField('student-link', 'Students join with code ' + state.code + ' or this link', studentLink(state.code)), warningEl()));

    main.appendChild(h('div', { class: 't-filter', role: 'group', 'aria-label': 'Time period' },
      PERIODS.map(function (p) {
        return h('button', {
          type: 'button', class: 'tab', id: 'period-' + p[0], 'aria-pressed': state.period === p[0] ? 'true' : 'false',
          onclick: function () { state.period = p[0]; render(); announce('Showing ' + periodName(p[0]) + '.'); }
        }, periodLabel(p));
      }),
      h('button', { type: 'button', class: 'btn btn--quiet', id: 'btn-refresh', onclick: function () { load(false); } }, state.loading && !state.timed ? 'Refreshing…' : 'Refresh'),
      h('button', { type: 'button', class: 'btn btn--quiet', id: 'btn-pause', 'aria-pressed': state.paused ? 'true' : 'false', onclick: function () {
        state.paused = !state.paused; render(); announce(state.paused ? 'Updates paused.' : 'Updates on.');
      } }, 'Pause updates'),
      h('span', { class: 't-updated', id: 't-updated', text: updatedWords() })));
    main.appendChild(h('p', { class: 'field-note t-board', text: 'This page is for your screen, not the board. In a small group the numbers can point to one student, and the address is your private link.' }));
    if (state.error && !state.timedError) main.appendChild(h('p', { class: 'field-error', role: 'alert', text: state.error === 'busy' ? 'Too many requests. Wait a minute and refresh.' : 'The server didn’t answer, so these totals may be old. Try Refresh.' }));
    if (!state.data) { main.appendChild(h('p', { class: 't-empty', text: 'Loading the totals…' })); return; }

    var sums = state.data.periods[state.period] || { finished: {}, unfinished: {}, mistakes: {} };
    var done = total(sums.finished), open = total(sums.unfinished), attempts = done + open;
    var body = h('div', { class: 't-body' + (state.loading && !state.timed ? ' is-loading' : ''), id: 't-body' });
    var live = state.period === 'today';
    body.appendChild(h('div', { class: 't-tiles' },
      tile('Problems finished', done),
      tile(live ? 'Not finished yet' : 'Started, not finished', open),
      tile(live ? 'Finished so far' : 'Share finished', pct(done, attempts), attempts ? 'of ' + attempts + ' problems started' : null)));
    if (!attempts && !total(sums.mistakes) && !(state.period === 'today' && state.set.length)) {
      var empty = panel('empty-title', 'No practice counted ' + inPeriod(state.period) + ' yet');
      empty.appendChild(h('p', { text: 'Totals appear here after students who joined with code ' + state.code + ' check their work. Share the code or the link above.' }));
      body.appendChild(empty);
    } else {
      var pro = panel('problems-title', 'Problems', (state.period === 'today' || state.period === 'yesterday') && state.set.length ? 'Your set first, in its order, then anything else students worked on.' : 'Problems students started, with the ones left unfinished most often first.');
      pro.appendChild(problemsTable(sums));
      body.appendChild(pro);
      var mis = panel('mistakes-title', 'Mistakes that came up most', 'Number of problems where each mistake type came up at least once.');
      mis.appendChild(mistakesTable(sums, attempts));
      body.appendChild(mis);
    }
    if (state.period === 'yesterday') {
      if (attempts) body.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-warm', onclick: makeWarm }, 'Make a warm-up link')));
      if (state.warm) body.appendChild(warmBox());
    }
    main.appendChild(body);

    main.appendChild(makerPanel(state.code));

    var how = h('details', { class: 'panel t-how', id: 't-how', open: state.howOpen, ontoggle: function () { state.howOpen = how.open; } },
      h('summary', { text: 'How these totals are counted' }),
      h('ul', { class: 't-facts' },
        h('li', { text: 'A problem counts as finished when every step checks out and the answer is reached.' }),
        h('li', { text: 'It counts as not finished from the student’s first check of it. If the student finishes it later, it moves to finished. A student who leaves the class after checking stays as not finished.' }),
        h('li', { text: 'Each mistake type counts once per problem. Mistakes in the sample work aren’t counted. A problem’s top slip shows only when it came up ' + ((state.data && state.data.slipMin) || 3) + ' or more times in that period; “Other or unclear” never does.' }),
        h('li', { text: 'Today and the last practice day are the school’s days. The last practice day is the last day with practice before today, so on a Monday it is the Friday. A count can move the next morning: a problem finished this morning leaves that day’s “not finished”.' }),
        h('li', { text: 'Only students who joined with your code are counted. Anyone with the code can join, so treat the totals as a guide, not a grade.' }),
        h('li', { text: 'If only one student practiced, these totals are that student’s. Keep this link inside your school.' })));
    main.appendChild(how);

    var del = panel('delete-title', 'Delete all class data');
    del.classList.add('t-danger');
    del.appendChild(h('p', { text: 'Deletes class ' + state.code + ' and every total now. Students using the code stop being counted. This can’t be undone.' }));
    del.appendChild(state.confirm ?
      h('div', { class: 'check-row', role: 'group', 'aria-label': 'Delete class ' + state.code + '?' },
        h('button', { type: 'button', class: 'btn t-btn-danger', id: 'btn-delete-yes', onclick: deleteAll }, 'Yes, delete everything'),
        h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-delete-no', onclick: function () { state.confirm = false; render(); focus('btn-delete'); } }, 'Cancel')) :
      h('div', { class: 'check-row' },
        h('button', { type: 'button', class: 'btn t-btn-outline', id: 'btn-delete', onclick: function () { state.confirm = true; state.deleteError = ''; render(); focus('btn-delete-no'); } }, 'Delete all class data')));
    if (state.deleteError) del.appendChild(h('p', { class: 'field-error', role: 'alert', text: state.deleteError }));
    main.appendChild(del);
  }

  function renderDeleted(main) {
    var sec = panel('deleted-title', 'Class ' + state.deleted + ' is deleted');
    sec.appendChild(h('p', { text: 'The class code and all its totals are gone from the server. Students using the code are no longer counted.' }));
    sec.appendChild(h('div', { class: 'check-row' }, h('a', { class: 'btn btn--ghost', href: '/teacher' }, 'Make a new class code')));
    main.appendChild(sec);
  }

  function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }
  function heads() {
    var dash = state.view === 'dashboard';
    setText($('t-title'), dash ? 'Class ' + state.code : 'For teachers');
    setText($('t-lede'), dash ? 'Totals for the whole class. No names, accounts or student work.' : 'Make a link for your class, and see how the class is doing without collecting names or student work.');
    var title = (dash ? 'Class ' + state.code + ' · ' : '') + 'Teacher dashboard · Algebra Step Checker';
    if (document.title !== title) document.title = title;
  }
  function build(main) {
    warnSeq = 0;
    if (state.view === 'made') renderMade(main);
    else if (state.view === 'dashboard') renderDashboard(main);
    else if (state.view === 'deleted') renderDeleted(main);
    else renderMake(main);
  }
  function render() {
    var active = document.activeElement && document.activeElement.id;
    var main = clear($('t-main'));
    heads();
    build(main);
    if (active && $(active) && document.activeElement !== $(active)) $(active).focus({ preventScroll: true });
  }
  // K25 §2: a timed refresh changes the page in place. The new page is built aside, then each node that is the same
  // element as before (same tag, id and data-id) is kept and only its words and attributes change; a row that is new or
  // moved is put in. So the focus, the open folds (a <details> keeps its own open state) and a text selection stay.
  function sameNode(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
    if (a.nodeType !== 1) return true;
    return (a.id || '') === (b.id || '') && (a.getAttribute('data-id') || '') === (b.getAttribute('data-id') || '');
  }
  function morph(a, b) {
    if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    var keepOpen = a.nodeName === 'DETAILS', i, n;
    for (i = a.attributes.length - 1; i >= 0; i--) { n = a.attributes[i].name; if (!b.hasAttribute(n) && !(keepOpen && n === 'open')) a.removeAttribute(n); }
    for (i = 0; i < b.attributes.length; i++) {
      n = b.attributes[i].name;
      if (keepOpen && n === 'open') continue;
      if (n === 'value' && a === document.activeElement) continue;
      if (a.getAttribute(n) !== b.attributes[i].value) a.setAttribute(n, b.attributes[i].value);
    }
    morphKids(a, b);
  }
  function morphKids(a, b) {
    var ak = Array.prototype.slice.call(a.childNodes), bk = Array.prototype.slice.call(b.childNodes), i;
    for (i = 0; i < bk.length; i++) {
      if (ak[i] && sameNode(ak[i], bk[i])) morph(ak[i], bk[i]);
      else if (ak[i]) a.replaceChild(bk[i], ak[i]);
      else a.appendChild(bk[i]);
    }
    for (; i < ak.length; i++) a.removeChild(ak[i]);
  }
  function renderQuiet() {
    var fresh = document.createElement('div');
    heads();
    build(fresh);
    morphKids($('t-main'), fresh);
  }

  // ---------------------------------------------------------------- actions
  function makeClass() {
    state.loading = true; state.error = ''; render();
    api('POST', '/api/class').then(function (r) {
      state.loading = false;
      if (r.status === 201 && r.body.code && r.body.key) { state.view = 'made'; state.made = { code: r.body.code, key: r.body.key }; }
      else state.error = r.status === 429 ? 'Too many class codes were made from this network. Try again in an hour.' :
        r.body.error === 'class_limit' ? 'This server can’t make more class codes right now. Ask the person who runs it.' :
          'The server didn’t answer. Try again in a moment.';
      render();
      if (state.view === 'made') { focus('made-title'); announce('Your class code is ' + state.made.code.split('').join(' ') + '.'); }
    });
  }

  // timed: the page's own refresh (K25): no dimming, nothing announced, an error said in the "Updated" line, never while
  // the delete question is open
  function load(timed) {
    if (state.loading) return;
    state.loading = true; state.timed = !!timed;
    if (!timed) render();
    api('GET', '/api/class/' + state.code + '/totals', state.key).then(function (r) {
      state.loading = false;
      var same = timed && r.status === 200 && r.body.periods && state.data && JSON.stringify(r.body) === JSON.stringify(state.data) && !state.timedError;
      if (r.status === 200 && r.body.periods) { state.data = r.body; state.error = ''; state.updated = new Date(); state.timedError = false; state.fails = 0; state.keyOk = true; }
      else {
        var err = r.status === 404 ? 'gone' : r.status === 403 ? 'bad-link' : r.status === 429 ? 'busy' : 'offline';
        if (timed && (err === 'busy' || err === 'offline') && state.data) { state.timedError = true; state.fails++; }
        else { state.error = err; state.timedError = false; }
        if (err === 'gone' || err === 'bad-link') { state.data = null; state.keyOk = false; }
      }
      state.timed = false;
      if (same) setText($('t-updated'), updatedWords());   // nothing changed: only the "Updated" time moves
      else if (timed && !state.confirm) renderQuiet();    // in place: focus, folds and a selection stay
      else if (!timed) render();
      if (!timed) announce(state.error ? 'The totals didn’t load.' : 'Totals updated.');
    });
  }
  var ticks = 0;
  function tick() {
    ticks++;
    if (state.view !== 'dashboard' || state.paused || state.confirm || state.loading || document.visibilityState !== 'visible') return;
    if (state.fails && ticks % Math.min(1 << state.fails, Math.floor(BACKOFF_MAX_MS / REFRESH_MS)) !== 0) return;   // wait longer between tries after each failure, at most 5 minutes
    load(true);
  }

  function deleteAll() {
    $('btn-delete-yes').disabled = true;
    api('DELETE', '/api/class/' + state.code, state.key).then(function (r) {
      if ((r.status === 200 && r.body.deleted) || r.status === 404) {
        state.deleted = state.code;
        state.view = 'deleted'; state.data = null; state.key = ''; state.code = ''; state.confirm = false; state.keyOk = false;
        try { window.history.replaceState(null, '', '/teacher'); } catch (e) { /* the old link no longer works anyway */ }
        render(); focus('deleted-title');
      } else {
        state.deleteError = r.status === 403 ? 'This link can’t delete the class. Open your full dashboard link and try again.' : 'The server didn’t answer, so nothing was deleted. Try again.';
        render(); focus('btn-delete-yes');
      }
    });
  }

  function boot() {
    var link = readLink();
    if (link) {
      if (state.view === 'dashboard' && state.code === link.code && state.key === link.key && state.set.join() === link.set.join()) return;   // the same dashboard
      state.view = 'dashboard'; state.code = link.code; state.key = link.key; state.set = link.set; state.opts = link.opts;
      state.data = null; state.error = ''; state.confirm = false; state.deleteError = ''; state.keyOk = false; state.answersOpen = false; state.warm = null;
      if (link.set.length) {   // the maker starts on the set's skill, ticked
        var sk = skillOf(link.set[0]);
        state.pick.skill = sk; state.pick.ticks = {};
        link.set.forEach(function (id) { if (skillOf(id) === sk) state.pick.ticks[id] = true; });
        TD.units.forEach(function (u) { if (u[2].indexOf(sk) >= 0) state.pick.unit = u[0]; });
      }
      render(); load(false);
    } else if (state.view === 'dashboard') {
      state.view = 'make'; state.code = ''; state.key = ''; state.data = null; state.keyOk = false;
      render();
    } else render();
  }
  window.addEventListener('hashchange', boot);
  setInterval(tick, REFRESH_MS);
  // back on the tab: one refresh when the numbers are older than the refresh time (K25 §2)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && state.view === 'dashboard' && !state.paused && state.data && !state.confirm &&
      (!state.updated || Date.now() - state.updated.getTime() >= REFRESH_MS)) load(true);
  });
  boot();
}());
