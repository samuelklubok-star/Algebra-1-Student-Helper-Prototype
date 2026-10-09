/*
 * Algebra Step Checker: teacher page, served by server/index.js at /teacher.
 * Make a class code, then see the class totals for the last 7 or 30 days: problems finished and not finished,
 * and the mistake types that came up most. The private dashboard link carries the class code and a secret key
 * after the # (#c=CODE&k=KEY), so the key is never sent in a page request or written to a server log.
 * Nothing is stored in the browser. Needs StepCheckData (src/problems.js) for problem and mistake names.
 */
(function () {
  'use strict';

  var D = window.StepCheckData;
  var CLASS_CODE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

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

  // ---------------------------------------------------------------- state and server calls
  var state = {
    view: 'make',          // make | made | dashboard | deleted
    code: '', key: '',     // the class open in the dashboard
    made: null,            // { code, key } just made
    data: null,            // { periods: { 7: sums, 30: sums } }
    period: '7',
    loading: false, error: '', updated: null,
    confirm: false, deleteError: '', deleted: ''
  };

  function readLink() {
    var p = {};
    (window.location.hash || '').replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i <= 0) return;
      try { p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { /* skip a broken part */ }
    });
    var code = String(p.c || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    return CLASS_CODE.test(code) && p.k ? { code: code, key: p.k } : null;
  }
  function studentLink(code) { return window.location.origin + '/?class=' + code; }
  function dashboardHash(code, key) { return '#c=' + code + '&k=' + encodeURIComponent(key); }

  function api(method, path, key) {
    var headers = { accept: 'application/json' };
    if (key) headers.authorization = 'Bearer ' + key;
    return window.fetch(path, { method: method, headers: headers, cache: 'no-store' }).then(function (res) {
      return res.json().then(null, function () { return {}; }).then(function (body) { return { status: res.status, body: body || {} }; });
    }, function () { return { status: 0, body: {} }; });
  }

  // ---------------------------------------------------------------- names and numbers
  function problemById(id) {
    for (var i = 0; i < D.problems.length; i++) if (D.problems[i].id === id) return D.problems[i];
    return null;
  }
  function topicName(id) {
    for (var i = 0; i < D.topics.length; i++) if (D.topics[i].id === id) return D.topics[i].label;
    return '';
  }
  function problemName(id) {
    if (id === 'custom') return 'Problems students typed in';
    var p = problemById(id);
    return p ? (p.story ? p.title : p.text) : id;
  }
  function problemOrder(id) {
    for (var i = 0; i < D.problems.length; i++) if (D.problems[i].id === id) return i;
    return D.problems.length;
  }
  function total(counts) { return Object.keys(counts).reduce(function (a, k) { return a + counts[k]; }, 0); }
  function pct(n, d) { return d ? Math.round(100 * n / d) + '%' : '–'; }
  function periodName(p) { return p === '7' ? 'the last 7 days' : 'the last 30 days'; }

  // ---------------------------------------------------------------- pieces
  function copyField(id, label, value, note) {
    var input = h('input', { type: 'text', id: id, class: 't-copy-input', readonly: true, value: value, 'aria-describedby': note ? id + '-note' : null });
    var btn = h('button', { type: 'button', class: 'btn btn--ghost', id: id + '-copy' }, 'Copy');
    btn.addEventListener('click', function () {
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

  // Mistake types, most common first: one bar per type in a single color, with the number at the bar's end.
  // It is a real table, so screen readers read each name with its number.
  function mistakesTable(sums, attempts) {
    var rows = Object.keys(sums.mistakes).filter(function (id) { return sums.mistakes[id] > 0; })
      .map(function (id) { return { id: id, n: sums.mistakes[id], label: D.mistakeById(id).label }; })
      .sort(function (a, b) { return b.n - a.n || a.label.localeCompare(b.label); });
    if (!rows.length) return h('p', { class: 't-empty', text: 'No mistakes found in ' + periodName(state.period) + '.' });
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

  // Each problem students worked on: finished, not finished, and the share finished as a small meter.
  function problemsTable(sums) {
    var ids = Object.keys(sums.finished).concat(Object.keys(sums.unfinished)).filter(function (id, i, all) { return all.indexOf(id) === i; });
    var rows = ids.map(function (id) { return { id: id, done: sums.finished[id] || 0, open: sums.unfinished[id] || 0 }; })
      .filter(function (r) { return r.done + r.open > 0; })
      .sort(function (a, b) { return b.open - a.open || b.done - a.done || problemOrder(a.id) - problemOrder(b.id); });
    if (!rows.length) return h('p', { class: 't-empty', text: 'No problems counted in ' + periodName(state.period) + '.' });
    var body = h('tbody');
    rows.forEach(function (r) {
      var p = problemById(r.id), share = r.done / (r.done + r.open);
      var fill = h('span', { class: 't-meter__fill' });
      fill.style.width = (100 * share).toFixed(1) + '%';
      body.appendChild(h('tr', null,
        h('th', { scope: 'row' }, h('span', { class: 't-problem', text: problemName(r.id) }), p ? h('span', { class: 't-topic', text: topicName(p.topic) }) : null),
        h('td', { class: 't-num', text: String(r.done) }),
        h('td', { class: 't-num', text: String(r.open) }),
        h('td', { class: 't-share t-share-col' }, h('span', { class: 't-meter', 'aria-hidden': 'true' }, fill), h('span', { class: 't-num', text: pct(r.done, r.done + r.open) }))));
    });
    return h('div', { class: 'table-wrap' }, h('table', { class: 't-table', id: 't-problems' },
      h('caption', { class: 'sr-only', text: 'Problems finished and not finished, ' + periodName(state.period) }),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col', text: 'Problem' }), h('th', { scope: 'col', class: 't-num', text: 'Finished' }),
        h('th', { scope: 'col', class: 't-num', text: 'Not finished' }), h('th', { scope: 'col', class: 't-share-col', text: 'Share finished' }))),
      body));
  }

  // ---------------------------------------------------------------- views
  function renderMake(main) {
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
  }

  function renderMade(main) {
    var m = state.made;
    var sec = panel('made-title', 'Your class code');
    sec.appendChild(h('p', { class: 't-code', id: 'made-code', text: m.code }));
    sec.appendChild(copyField('student-link', 'Link for students', studentLink(m.code), 'Students can also press “Join a class” on the student page and type the code.'));
    sec.appendChild(h('div', { class: 't-keep' },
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
      h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-retry', onclick: load }, 'Try again')));
    main.appendChild(sec);
  }

  function renderDashboard(main) {
    if (state.error && (state.error === 'gone' || state.error === 'bad-link' || !state.data)) { renderProblem(main); return; }
    main.appendChild(h('div', { class: 'panel t-share-panel' },
      copyField('student-link', 'Students join with code ' + state.code + ' or this link', studentLink(state.code))));

    main.appendChild(h('div', { class: 't-filter', role: 'group', 'aria-label': 'Time period' },
      ['7', '30'].map(function (p) {
        return h('button', {
          type: 'button', class: 'tab', id: 'period-' + p, 'aria-pressed': state.period === p ? 'true' : 'false',
          onclick: function () { state.period = p; render(); announce('Showing ' + periodName(p) + '.'); }
        }, 'Last ' + p + ' days');
      }),
      h('button', { type: 'button', class: 'btn btn--quiet', id: 'btn-refresh', onclick: load }, state.loading ? 'Refreshing…' : 'Refresh'),
      h('span', { class: 't-updated', text: state.updated ? 'Updated ' + state.updated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '' })));
    if (state.error) main.appendChild(h('p', { class: 'field-error', role: 'alert', text: state.error === 'busy' ? 'Too many requests. Wait a minute and refresh.' : 'The server didn’t answer, so these totals may be old. Try Refresh.' }));
    if (!state.data) { main.appendChild(h('p', { class: 't-empty', text: 'Loading the totals…' })); return; }

    var sums = state.data.periods[state.period];
    var done = total(sums.finished), open = total(sums.unfinished), attempts = done + open;
    var body = h('div', { class: 't-body' + (state.loading ? ' is-loading' : ''), id: 't-body' });
    body.appendChild(h('div', { class: 't-tiles' },
      tile('Problems finished', done),
      tile('Started, not finished', open),
      tile('Share finished', pct(done, attempts), attempts ? 'of ' + attempts + ' problems started' : null)));
    if (!attempts && !total(sums.mistakes)) {
      var empty = panel('empty-title', 'No practice counted in ' + periodName(state.period) + ' yet');
      empty.appendChild(h('p', { text: 'Totals appear here after students who joined with code ' + state.code + ' check their work. Share the code or the link above.' }));
      body.appendChild(empty);
    } else {
      var mis = panel('mistakes-title', 'Mistakes that came up most', 'Number of problems where each mistake type came up at least once.');
      mis.appendChild(mistakesTable(sums, attempts));
      body.appendChild(mis);
      var pro = panel('problems-title', 'Problems', 'Problems students started, with the ones left unfinished most often first.');
      pro.appendChild(problemsTable(sums));
      body.appendChild(pro);
    }
    main.appendChild(body);

    main.appendChild(h('details', { class: 'panel t-how' },
      h('summary', { text: 'How these totals are counted' }),
      h('ul', { class: 't-facts' },
        h('li', { text: 'A problem counts as finished when every step checks out and the answer is reached.' }),
        h('li', { text: 'It counts as not finished when a student checked their work at least once, then went to another problem or left the page. If the student comes back and finishes, it moves to finished.' }),
        h('li', { text: 'Each mistake type counts once per problem. Mistakes in the sample work aren’t counted.' }),
        h('li', { text: 'Only students who joined with your code are counted. Anyone with the code can join, so treat the totals as a guide, not a grade.' }),
        h('li', { text: 'If only one student practiced, these totals are that student’s. Keep this link inside your school.' }))));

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

  function render() {
    var active = document.activeElement && document.activeElement.id;
    var main = clear($('t-main'));
    var dash = state.view === 'dashboard';
    $('t-title').textContent = dash ? 'Class ' + state.code : 'Class totals';
    $('t-lede').textContent = dash ? 'Totals for the whole class. No names and no student work.' : 'See how your class is doing without collecting names or student work.';
    document.title = (dash ? 'Class ' + state.code + ' · ' : '') + 'Teacher dashboard · Algebra Step Checker';
    if (state.view === 'made') renderMade(main);
    else if (dash) renderDashboard(main);
    else if (state.view === 'deleted') renderDeleted(main);
    else renderMake(main);
    if (active && $(active) && document.activeElement !== $(active)) $(active).focus();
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

  function load() {
    if (state.loading) return;
    state.loading = true; render();
    api('GET', '/api/class/' + state.code + '/totals', state.key).then(function (r) {
      state.loading = false;
      if (r.status === 200 && r.body.periods) { state.data = r.body; state.error = ''; state.updated = new Date(); }
      else {
        state.error = r.status === 404 ? 'gone' : r.status === 403 ? 'bad-link' : r.status === 429 ? 'busy' : 'offline';
        if (state.error === 'gone' || state.error === 'bad-link') state.data = null;
      }
      render();
      announce(state.error ? 'The totals didn’t load.' : 'Totals updated.');
    });
  }

  function deleteAll() {
    $('btn-delete-yes').disabled = true;
    api('DELETE', '/api/class/' + state.code, state.key).then(function (r) {
      if ((r.status === 200 && r.body.deleted) || r.status === 404) {
        state.deleted = state.code;
        state.view = 'deleted'; state.data = null; state.key = ''; state.code = ''; state.confirm = false;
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
      state.view = 'dashboard'; state.code = link.code; state.key = link.key;
      state.data = null; state.error = ''; state.confirm = false; state.deleteError = '';
      render(); load();
    } else if (state.view === 'dashboard') {
      state.view = 'make'; state.code = ''; state.key = ''; state.data = null;
      render();
    } else render();
  }
  window.addEventListener('hashchange', boot);
  boot();
}());
