/*
 * Algebra Step Checker: teacher page, served by server/index.js at /teacher.
 * Make a class code, then see the class totals for the last 7 or 30 days: problems finished and not finished,
 * and the mistake types that came up most. The private dashboard link carries the class code and a secret key
 * after the # (#c=CODE&k=KEY), so the key is never sent in a page request or written to a server log.
 * Nothing is stored in the browser. Needs StepCheckData (src/problems.js) for problem and mistake names.
 * "What to reteach tomorrow" (ideas step 4): in the 7-day view, the top mistake types of those totals with the catalog's
 * question and warm-up questions for each (src/reteach.js, window.StepCheckReteachData), and a sheet to print for the
 * board ("Warm-ups", in the student page's words) with the answers on a page of their own; while it prints, the page's
 * title and address hold no class code or key. It reads only the counts the dashboard already shows.
 * "Make a link for my class" (ideas step 2): a link to the student page that opens one skill's problems, a standard's,
 * problems by id, or the teacher's own worksheet (one problem per line, read by the engine here, in the browser, so the
 * lines it can't read are named before the link is shared), with the class code if there is one, and (ideas step 5) the
 * unit the class is on ("Unit", ?unit=: the student's path follows it; a unit with no skill picked makes a link that
 * only sets the unit, and the summary says to share it in place of the plain join link). The rules of a link
 * are src/links.js's, the lists scripts/link-maker-data.js's (window.StepCheckLinkMaker). The worksheet is never sent:
 * the link is built in the page and copied by the teacher (or selected, where the browser does not copy).
 * "Read a card code" (ideas step 6): a student's closed hand-off card as a short code, typed here and drawn with the
 * student page's own renderer (src/cardcode.js); read in the browser, stored and sent nowhere.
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
    if (p) return p.story ? p.title : p.text;
    // a generated practice problem ("pool-<skill>-<n>", not carried on this page): named by its skill (ideas step 9 review)
    var pool = /^pool-(.+)-\d+$/.exec(id), names = window.StepCheckSkills || {};
    if (pool && Object.prototype.hasOwnProperty.call(names, pool[1])) return 'A practice problem: ' + names[pool[1]];
    return id;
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

  // ---------------------------------------------------------------- "What to reteach tomorrow" (ideas step 4)
  // In the 7-day view (the `period` of the config), above the mistakes table: the top mistake types of the totals the
  // server already sends (src/reteach.js pick: the catalog types only, "Other or unclear" left out, a type only once it
  // came up in `minEach` problems, ties by label as in the table), each with the catalog's label, how many problems it
  // came up in, its question as the teacher asks it at the board and, behind a closed "Warm-ups (3)", its warm-up
  // questions, easiest first (window.StepCheckReteachData, scripts/reteach-data.js: data/warmups.json with the answers the
  // engine gave at build time). Too few slips, or none that stands out: one line saying so.
  // "Print for the board" prints a sheet for the class, titled "Warm-ups" (each type by the student page's own words for
  // the slip, its question and its warm-ups: no catalog label, count, class code or name), then the key on a page of its
  // own for the teacher (the labels, the questions, the answers), with the student page's print styles (.print-sheet,
  // html.is-printing, .print-key). The browser prints the page's title and address in its header and footer, so while it
  // prints the title is the sheet's and the address has no # part (the class code and the key). Only counts the dashboard
  // already shows; nothing is sent or kept.
  var RT = window.StepCheckReteach, RTD = window.StepCheckReteachData || {};
  var RCFG = (window.StepCheckStepsConfig && window.StepCheckStepsConfig.reteach) || null;
  var RT_SHEET = 'Warm-ups';
  function rtOn() { return !!(RT && RCFG) && state.period === String(RCFG.period); }
  function rtHas(id) { return Object.prototype.hasOwnProperty.call(RTD, id) && !!RTD[id].items && RTD[id].items.length > 0; }
  function rtLabel(id) { return D.mistakeById(id).label; }
  // the types the box leaves out, as the table names them: "“Other or unclear”"
  function rtSkipped() { return (RCFG.skip || []).map(function (id) { return '“' + rtLabel(id) + '”'; }).join(' or '); }
  // math as the student page shows it (src/app.js mathNodes, the parts a warm-up needs): ≤ ≥ · √, a real minus sign, a
  // power raised and an index lowered ("a_n"); in words (prose) only a minus sign before a number or a letter, so
  // "x-axis" keeps its hyphen
  function mathText(text, prose) {
    var s = String(text == null ? '' : text).replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\*/g, '·').replace(/sqrt\(/g, '√(');
    s = prose ? s.replace(/(^|[\s(=<>+≤≥·])-(?=[\s0-9a-z(.])/g, '$1−') : s.replace(/-/g, function (m, i) {
      return /[A-Za-z]/.test(s.charAt(i - 1)) && /^[A-Za-z]{3,}(?![0-9^(])/.test(s.slice(i + 1)) ? '-' : '−';
    });
    var out = [], buf = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i), exp = '';
      if (ch === '^' || (ch === '_' && /[A-Za-z]/.test(s.charAt(i - 1)))) {
        if (s.charAt(i + 1) === '(') {
          var depth = 0, j = i + 1;
          for (; j < s.length; j++) {
            if (s.charAt(j) === '(') depth++;
            else if (s.charAt(j) === ')') { depth--; if (depth === 0) break; }
          }
          exp = s.slice(i + 2, j);
          if (exp) i = j;
        } else {
          var mm = /^[−-]?[0-9a-z.]+/.exec(s.slice(i + 1));
          if (mm) { exp = mm[0]; i += mm[0].length; }
        }
        if (exp) { if (buf) out.push(buf); buf = ''; out.push(h(ch === '^' ? 'sup' : 'sub', { text: exp })); continue; }
      }
      buf += ch;
    }
    if (buf) out.push(buf);
    return out;
  }
  // one warm-up question: the problem, a story's words or a meaning question's stem, and its choices
  function rtProblem(it) {
    return h('li', null, mathText(it.text, it.prose),
      it.choices ? h('ul', { class: 'rt-choices' }, it.choices.map(function (c) { return h('li', null, mathText(c, true)); })) : null);
  }
  // the line in place of the list: no slips; too few of the types it names; or no one type came up `each` times
  function rtFewText(r, sums) {
    var when = periodName(state.period), skipped = rtSkipped(), not = skipped ? ' (' + skipped + ' is not counted)' : '';
    var any = Object.keys(sums.mistakes || {}).some(function (id) { return sums.mistakes[id] > 0; });
    if (!r.total) return any ? 'No mistakes of a named type came up in ' + when + not + ', so there is nothing to reteach yet.' :
      'No mistakes came up in ' + when + ', so there is nothing to reteach yet.';
    if (r.total < r.need) return 'Only ' + plural(r.total, 'mistake', 'mistakes') + ' of a named type came up in ' + when + not + '. It takes at least ' + r.need + ' to choose what to reteach.';
    return 'No mistake type came up in ' + r.each + ' or more problems in ' + when + not + ', so none stands out to reteach yet.';
  }
  function rtBox(sums) {
    var sec = panel('rt-title', 'What to reteach tomorrow');
    sec.id = 'rt';
    sec.classList.add('t-reteach');
    var r = RT.pick(sums.mistakes, RCFG, { label: rtLabel, has: rtHas });
    if (!r.enough) {
      sec.appendChild(h('p', { class: 't-empty', id: 'rt-few', text: rtFewText(r, sums) }));
      return sec;
    }
    var skipped = rtSkipped();
    sec.appendChild(h('p', { class: 't-sub', id: 'rt-sub', text: (r.rows.length === 1 ? 'The mistake that came up most' : 'The ' + r.rows.length + ' mistakes that came up most') +
      ' in ' + periodName(state.period) + (skipped ? ', not counting ' + skipped : '') + ', each with a question to ask and ' + RCFG.warmups + ' warm-ups, easiest first.' }));
    sec.appendChild(h('ol', { class: 'rt-list', id: 'rt-list' }, r.rows.map(function (row, i) {
      var d = RTD[row.id], n = i + 1;
      return h('li', { class: 'rt-item', 'data-mistake': row.id },
        h('div', { class: 'rt-head' },
          h('h3', { class: 'rt-label', id: 'rt-' + n + '-title', text: rtLabel(row.id) }),
          h('p', { class: 'rt-count', text: 'Came up in ' + plural(row.n, 'problem', 'problems') + '.' })),
        h('p', { class: 'rt-ask' }, h('strong', { text: 'Ask: ' }), d.ask),
        h('details', { class: 'rt-warm-box' },
          h('summary', { id: 'rt-' + n + '-warm', text: 'Warm-ups (' + d.items.length + ')' }),
          h('ol', { class: 'rt-warm', 'aria-labelledby': 'rt-' + n + '-warm rt-' + n + '-title' }, d.items.map(rtProblem))));
    })));
    sec.appendChild(h('div', { class: 'check-row' },
      h('button', { type: 'button', class: 'btn btn--primary', id: 'rt-print', 'aria-describedby': 'rt-print-note', onclick: function () { rtPrint(r.rows); } }, 'Print for the board')));
    sec.appendChild(h('p', { class: 'field-note', id: 'rt-print-note', text: 'The questions and warm-ups for the class, then the answers starting on a new page.' }));
    return sec;
  }
  // the sheet for the board: each type in the student page's own words, its question and its warm-ups; then the key for
  // the teacher (the catalog label, "Ask:" and the answers, in the same order) on a page of its own
  function rtSheet(rows) {
    var sheet = h('section', { class: 'print-sheet rt-sheet', id: 'print-sheet', lang: 'en', 'aria-hidden': 'true', 'data-kind': 'reteach' },
      h('h1', { text: RT_SHEET }));
    var key = h('section', { class: 'print-key' }, h('h1', { text: 'Answer key' }));
    rows.forEach(function (row, i) {
      var d = RTD[row.id], n = (i + 1) + '. ';
      sheet.appendChild(h('section', { class: 'rt-sheet-type', 'data-mistake': row.id },
        h('h2', { text: n + d.name }),
        h('p', { class: 'rt-sheet-ask', text: d.ask }),
        h('ol', { class: 'rt-sheet-warm' }, d.items.map(rtProblem))));
      key.appendChild(h('section', { class: 'rt-key-type', 'data-mistake': row.id },
        h('h2', { text: n + rtLabel(row.id) }),
        h('p', { class: 'rt-key-ask' }, h('strong', { text: 'Ask: ' }), d.ask),
        h('ol', null, d.items.map(function (it) {
          return h('li', null, mathText(it.answer, it.answerProse), it.story ? ' (or an equivalent ' + (/[<>≤≥]/.test(it.answer) ? 'inequality' : 'equation') + ')' : null);
        }))));
    });
    sheet.appendChild(key);
    return sheet;
  }
  // one sheet in the page at a time, at the end of the body, printed with the browser's own print; the print styles show
  // only it while html.is-printing is on. The title and the address are the sheet's while it prints (the browser's header
  // and footer show them, and the address after # is the class code and the key); all three go back after printing, or
  // on the next press or key in a browser that never says printing is over.
  function rtPrint(rows) {
    var old = document.querySelector('.print-sheet');
    if (old) old.parentNode.removeChild(old);
    document.body.appendChild(rtSheet(rows));
    var root = document.documentElement, title = document.title, href = String(window.location.href), finished = false;
    var bare = href.indexOf('#') >= 0 && rtAddress(href.split('#')[0]);
    var done = function () {
      if (finished) return;
      finished = true;
      window.removeEventListener('afterprint', done);
      document.removeEventListener('pointerdown', done, true);
      document.removeEventListener('keydown', done, true);
      root.classList.remove('is-printing');
      if (document.title === RT_SHEET) document.title = title;
      if (bare && String(window.location.href) === href.split('#')[0]) rtAddress(href);
    };
    document.title = RT_SHEET;
    root.classList.add('is-printing');
    window.addEventListener('afterprint', done);
    window.setTimeout(function () {
      if (!finished) { document.addEventListener('pointerdown', done, true); document.addEventListener('keydown', done, true); }
    }, 0);
    try { window.print(); } catch (e) { done(); }
  }
  // the page's address, changed in place (no new history entry, no hashchange, nothing loaded); false when the browser refuses
  function rtAddress(url) {
    try { window.history.replaceState(window.history.state, '', url); return true; } catch (e) { return false; }
  }
  // The browser's own Print, not "Print for the board": it prints the page as it is, with the title in the header and the
  // address in the footer, and on the dashboard the address after # is the class code and the key that can delete the
  // class, and the title names the class. While it prints, the title is the plain page name and the address has no # part;
  // both come back when printing is over. Chromium takes the address for the footer before the page hears "beforeprint",
  // so Ctrl+P / Command+P is caught on the key: the address and the title change first, then the page prints, as "Print
  // for the board" does (html.is-printing, which does this itself). The browser's menu Print can only get the title.
  var PRINT_TITLE = 'Teacher dashboard · Algebra Step Checker', printGuard = null;
  function printPlainStart() {
    if (printGuard || document.documentElement.classList.contains('is-printing')) return false;
    var href = String(window.location.href);
    if (href.indexOf('#') < 0 && document.title === PRINT_TITLE) return false;
    printGuard = { href: href, title: document.title, bare: href.indexOf('#') >= 0 && rtAddress(href.split('#')[0]) };
    document.title = PRINT_TITLE;
    return true;
  }
  function printPlainEnd() {
    if (!printGuard) return;
    var g = printGuard;
    printGuard = null;
    document.removeEventListener('pointerdown', printPlainEnd, true);
    if (document.title === PRINT_TITLE) document.title = g.title;
    if (g.bare && String(window.location.href) === g.href.split('#')[0]) rtAddress(g.href);
  }
  window.addEventListener('beforeprint', printPlainStart);
  window.addEventListener('afterprint', printPlainEnd);
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || String(e.key).toLowerCase() !== 'p') return;
    if (!printPlainStart()) return;
    e.preventDefault();
    // the next turn, so the browser has the new address before it starts printing; a browser that never says printing
    // is over gets the address back on the next tap
    window.setTimeout(function () {
      try { window.print(); } catch (err) { printPlainEnd(); return; }
      if (printGuard) document.addEventListener('pointerdown', printPlainEnd, true);
    }, 0);
  });

  // ---------------------------------------------------------------- "Make a link for my class" (ideas step 2)
  // One panel, built once and moved into place on every render (render() clears #t-main), so what the teacher typed and
  // the focus stay. The engine reads a worksheet; math.js, which it needs, is loaded only when "My own worksheet" is
  // picked (lkLoadEngine: a <script> with the address and SRI hash build.js wrote, window.StepCheckMathJs), so the
  // dashboard, which holds the class's key, runs no code from the CDN, and its totals never wait for that download.
  var LKS = window.StepCheckLinks, LM = window.StepCheckLinkMaker || { units: [], skills: [], standards: [], ids: [] };
  var LCFG = (window.StepCheckStepsConfig && window.StepCheckStepsConfig.links) || (LKS && LKS.defaults) || {};
  var MJ = window.StepCheckMathJs || null;
  var LK_OFF = 'The checker did not load, so your problems can’t be read here. Check your connection and reload the page.';
  // the engine once math.js and the engine ran: 'idle', 'loading', 'ready' or 'failed'
  var lkMath = 'idle';
  function lkEngine() { var S = window.StepCheck; return S && typeof S.analyzeProblem === 'function' ? S : null; }
  function lkLoadEngine() {
    if (lkEngine()) { lkMath = 'ready'; return; }
    if (lkMath === 'loading') return;
    var run = function () {
      try { if (window.math && typeof window.StepCheckTeacherEngine === 'function') window.StepCheckTeacherEngine(); } catch (e) { /* not ready: said below */ }
      lkMath = lkEngine() ? 'ready' : 'failed';
      lkEngineState();
    };
    if (window.math) { run(); return; }
    if (!MJ || !MJ.src) { lkMath = 'failed'; lkEngineState(); return; }
    lkMath = 'loading';
    var sc = document.createElement('script');
    sc.src = MJ.src;
    if (MJ.integrity) { sc.integrity = MJ.integrity; sc.crossOrigin = 'anonymous'; }
    sc.onload = run;
    sc.onerror = function () { lkMath = 'failed'; lkEngineState(); };
    document.head.appendChild(sc);
  }
  function lkStateText() { return lkMath === 'loading' ? 'Getting the checker ready…' : lkMath === 'failed' ? LK_OFF : ''; }
  // the worksheet's status line follows the engine; a "Make the link" pressed while it loaded runs once it is there
  function lkEngineState() {
    var el = $('lk-sheet-state');
    if (el) { el.className = lkMath === 'failed' ? 'field-error' : 'field-note'; el.textContent = lkStateText(); }
    if (lk.pendingMake && lkMath !== 'loading') { lk.pendingMake = false; lkMake(); }
  }
  var LK_KINDS = [
    { id: 'skill', label: 'One skill' },
    { id: 'standard', label: 'A standard' },
    { id: 'set', label: 'Problems from the app (ids or links)' },
    { id: 'p', label: 'My own worksheet' }
  ];
  var lk = { node: null, kind: 'skill', skill: '', standard: '', ids: '', sheet: '', unit: '', cls: '', clsTouched: false, pageCode: '', made: null, error: '', notes: [], tip: false, pendingMake: false };
  var lkIds = null;
  function lkHasId(id) {
    if (!lkIds) { lkIds = {}; LM.ids.forEach(function (x) { lkIds[x] = true; }); }
    return Object.prototype.hasOwnProperty.call(lkIds, id);
  }
  function lkSkill(id) { for (var i = 0; i < LM.skills.length; i++) if (LM.skills[i].id === id) return LM.skills[i]; return null; }
  function lkStandard(code) { for (var i = 0; i < LM.standards.length; i++) if (LM.standards[i].code === code) return LM.standards[i]; return null; }
  function lkUnit(id) { for (var i = 0; i < LM.units.length; i++) if (LM.units[i].id === id) return LM.units[i]; return null; }
  // a link that only sets the unit: the default kind ("A skill") with no skill picked, as the Unit note says. Any other
  // kind with nothing picked or typed keeps its "Pick … first" line, so a link that opens nothing is never made by mistake
  function lkUnitOnly() { return lk.kind === 'skill' && !lk.skill; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  // the student page beside this one: "/" when the server serves this page at /teacher, standalone.html beside a
  // teacher.html opened from the files
  function studentBase() {
    var here = String(window.location.href).split(/[?#]/)[0];
    if (/teacher\.html$/i.test(here)) return here.replace(/teacher\.html$/i, 'standalone.html');
    if (/\/teacher\/?$/i.test(here)) return here.replace(/teacher\/?$/i, '');
    return window.location.origin + '/';
  }
  // the class code the page knows: the dashboard's, or the one just made
  function lkPageCode() { return state.view === 'dashboard' ? state.code : state.view === 'made' && state.made ? state.made.code : ''; }
  // The class code box follows the code the page knows (until the teacher types in it; another class, made or opened,
  // and it follows again). It reads the panel's own box, which may not be in the page yet; a code that changed takes
  // away a link made without it (review: a link made on the landing page stayed on screen, without the class, after a
  // class code was made, and the box looked empty while the link carried the code).
  function lkSyncCode() {
    var code = lkPageCode() || '';
    if (code !== lk.pageCode) { lk.pageCode = code; lk.clsTouched = false; }
    if (lk.clsTouched) return;
    var changed = code !== lk.cls;
    lk.cls = code;
    var input = lk.node && lk.node.querySelector('#lk-class');
    if (input && input.value !== lk.cls) input.value = lk.cls;
    if (changed) lkStale();
  }
  // what the teacher changed after making a link: the link shown is no longer theirs, so it goes
  function lkStale() {
    if (!lk.made && !lk.error && !lk.notes.length) return;
    lk.made = null; lk.error = ''; lk.notes = []; lk.tip = false;
    var out = lk.node && lk.node.querySelector('#lk-out');
    if (out) clear(out);
  }
  function lkField(id, label, control, note) {
    return h('div', { class: 't-field' }, h('label', { for: id, text: label }), control, note ? h('p', { class: 'field-note', id: id + '-note', text: note }) : null);
  }
  function lkPicker() {
    var box = h('div', { class: 'lk-pick', id: 'lk-pick' });
    if (lk.kind === 'skill') {
      var sel = h('select', { id: 'lk-skill', class: 'lk-select' }, h('option', { value: '', text: 'Pick a skill' }));
      LM.units.forEach(function (u) {
        var g = h('optgroup', { label: u.name });
        LM.skills.forEach(function (sk) { if (sk.unit === u.id) g.appendChild(h('option', { value: sk.id, text: sk.name + ' (' + plural(sk.n, 'problem', 'problems') + ')' })); });
        if (g.firstChild) sel.appendChild(g);
      });
      sel.value = lk.skill;
      sel.addEventListener('change', function () { lk.skill = sel.value; lkStale(); });
      box.appendChild(lkField('lk-skill', 'Skill', sel));
    } else if (lk.kind === 'standard') {
      var sst = h('select', { id: 'lk-standard', class: 'lk-select' }, h('option', { value: '', text: 'Pick a standard' }));
      LM.standards.forEach(function (st) { sst.appendChild(h('option', { value: st.code, text: st.code + ': ' + st.title + ' (' + plural(st.n, 'problem', 'problems') + ')' })); });
      sst.value = lk.standard;
      sst.addEventListener('change', function () { lk.standard = sst.value; lkStale(); });
      box.appendChild(lkField('lk-standard', 'NYS Algebra I standard', sst));
    } else if (lk.kind === 'set') {
      var ta = h('textarea', { id: 'lk-ids', class: 'lk-text', rows: '4', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'lk-ids-note' });
      ta.value = lk.ids;
      ta.addEventListener('input', function () { lk.ids = ta.value; lkStale(); });
      box.appendChild(lkField('lk-ids', 'Problem ids or links', ta,
        'Paste the links that “Copy a link to this problem” gives in the student page’s teacher view, or ids like lin-3, one per line or with commas. Up to ' + LCFG.maxSet + ', in the order you want them.'));
    } else {
      var tw = h('textarea', { id: 'lk-sheet', class: 'lk-text', rows: '7', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'lk-sheet-note lk-sheet-state' });
      tw.value = lk.sheet;
      tw.addEventListener('input', function () { lk.sheet = tw.value; lkStale(); });
      box.appendChild(lkField('lk-sheet', 'Your problems, one per line', tw,
        'Write each one as you would on the board, like “Solve 3x + 5 = 20” or “Factor x^2 − 9”. Up to ' + LCFG.maxTyped + '. The checker reads them here, in your browser; nothing is sent.'));
      box.appendChild(h('p', { class: lkMath === 'failed' ? 'field-error' : 'field-note', id: 'lk-sheet-state', role: 'status', text: lkStateText() }));
    }
    return box;
  }
  function lkRender(focusId) {
    var sec = lk.node;
    if (!sec) sec = lk.node = h('section', { class: 'panel t-links', id: 'lk', 'aria-labelledby': 'lk-title' });
    clear(sec);
    sec.appendChild(h('h2', { class: 'step-title', id: 'lk-title', tabindex: '-1' }, 'Make a link for my class'));
    sec.appendChild(h('p', { class: 't-sub', text: 'Students open the link and find the problems under “From your teacher” on the Practice tab. The link holds problems or a unit only, never anything about a student.' }));
    var fs = h('fieldset', { class: 'lk-kinds' }, h('legend', { text: 'What the link opens' }));
    LK_KINDS.forEach(function (k) {
      var r = h('input', { type: 'radio', name: 'lk-kind', id: 'lk-kind-' + k.id, value: k.id, checked: lk.kind === k.id });
      r.addEventListener('change', function () { if (!r.checked) return; lk.kind = k.id; lkStale(); if (k.id === 'p') lkLoadEngine(); lkRender('lk-kind-' + k.id); });
      fs.appendChild(h('div', { class: 'lk-kind' }, r, h('label', { for: 'lk-kind-' + k.id, text: k.label })));
    });
    sec.appendChild(fs);
    sec.appendChild(lkPicker());
    // class pacing (ideas step 5): the unit the class is on; the student's path, today's quest and "Today's session"
    // follow it (?unit=), and nothing is locked
    var su = h('select', { id: 'lk-unit', class: 'lk-select', 'aria-describedby': 'lk-unit-note' }, h('option', { value: '', text: 'No unit' }));
    LM.units.forEach(function (u) { su.appendChild(h('option', { value: u.id, text: u.name })); });
    su.value = lk.unit;
    su.addEventListener('change', function () { lk.unit = su.value; lkStale(); });
    sec.appendChild(lkField('lk-unit', 'Unit (optional)', su, 'Students’ suggested practice follows this unit. Nothing is locked. Leave the skill empty for a link that only sets the unit.'));
    var cls = h('input', { type: 'text', id: 'lk-class', class: 'lk-class', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters', maxlength: '12', 'aria-describedby': 'lk-class-note' });
    cls.value = lk.cls;
    cls.addEventListener('input', function () { lk.cls = cls.value; lk.clsTouched = true; lkStale(); });
    sec.appendChild(lkField('lk-class', 'Class code (optional)', cls, 'With a code, the problems your students finish count in that class’s totals. Leave it empty for no class.'));
    sec.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--primary', id: 'lk-make', onclick: lkMake }, 'Make the link')));
    var out = h('div', { class: 'lk-out', id: 'lk-out' });
    lkResult(out);
    sec.appendChild(out);
    // the way to the printables (ideas step 3): the student page's teacher view prints them for the open problem's skill
    sec.appendChild(h('p', { class: 'field-note', id: 'lk-print', text: 'To print an exit ticket or a “Find the mistake” sheet on a skill, open its link with &teacher=1 added at the end, turn on the teacher view in “For teachers” at the bottom of the page, and use “More to print”.' }));
    if (focusId && $(focusId)) $(focusId).focus();
    return sec;
  }
  // a worksheet line left out, in words, to the teacher: the checker's own tip when it helps here (not its words to a
  // student, "I can't check this kind of line yet"), or words it can read in place of a common wording (row.suggest)
  function lkLineNote(row) {
    var at = 'Line ' + row.n + ' (“' + (row.text.length > 60 ? row.text.slice(0, 57) + '…' : row.text) + '”)';
    if (row.why === 'heading') return at + ' looks like a heading or directions, so it is left out.';
    if (row.why === 'unreadable') {
      if (row.suggest) return at + ': the checker can’t read it yet, but it can read “' + row.suggest + '”. Type the line that way to put it in the link.';
      var tip = row.P && row.P.message ? row.P.message.replace(/^I can.t read this problem\.\s*/, '') : '';
      if (/^I\b|\bI can.t\b/.test(tip) || /words and units/.test(tip)) tip = '';
      return (at + ': the checker can’t read it yet. ' + tip).trim();
    }
    if (row.why === 'same') return at + ' is the same problem as line ' + row.same + ', so it is in the link once.';
    if (row.why === 'over') return at + ' is past the ' + LCFG.maxTyped + ' problems a link holds.';
    if (row.why === 'too-long') return at + ' is longer than ' + LCFG.maxTypedChars + ' characters.';
    if (row.why === 'address') return at + ' has a web or mail address in it.';
    if (row.why === 'by-id') return at + ' is a meaning question: its answer would be in the link. Send it by its id instead.';
    return at + ' has a character a link can’t carry.';
  }
  function lkMake() {
    var un = lkUnit(lk.unit), unitOnly = !!un && lkUnitOnly();
    var o = { kind: lk.kind, values: [], cls: lk.cls, unit: un ? un.id : '' }, notes = [], error = '', list = null, summary = '', tip = false;
    if (String(lk.cls || '').trim() && !LKS.classCode(lk.cls)) error = 'A class code has 6 letters and numbers, like K7M2QX. Check it, or leave the box empty.';
    if (unitOnly) summary = 'This link opens no problems. It sets the unit: students’ suggested practice follows “' + un.name + '”.';
    else if (lk.kind === 'skill') {
      var sk = lkSkill(lk.skill);
      if (!sk) error = error || 'Pick a skill first.';
      else { o.values = [sk.id]; summary = 'This link opens ' + plural(sk.n, 'problem', 'problems') + ' of the skill “' + sk.name + '”.'; }
    } else if (lk.kind === 'standard') {
      var st = lkStandard(lk.standard);
      if (!st) error = error || 'Pick a standard first.';
      else { o.values = [st.code]; summary = 'This link opens ' + plural(st.n, 'problem', 'problems') + ' for standard ' + st.code + ' (' + plural(st.skills, 'skill', 'skills') + ').'; }
    } else if (lk.kind === 'set') {
      var ids = LKS.idsFrom(lk.ids), known = ids.filter(lkHasId), unknown = ids.filter(function (x) { return !lkHasId(x); });
      if (unknown.length) notes.push((unknown.length === 1 ? 'Not a problem id in the app, so it is left out: ' : 'Not problem ids in the app, so they are left out: ') + unknown.join(', ') + '.');
      if (known.length > LCFG.maxSet) notes.push('A link holds ' + LCFG.maxSet + ' problems, so the ones after the first ' + LCFG.maxSet + ' are left out.');
      known = known.slice(0, LCFG.maxSet);
      if (!known.length) error = error || (ids.length ? 'None of these is a problem id in the app, so there is no link yet.' : 'Paste at least one problem id or link first.');
      else { o.values = known; summary = known.length === 1 ? 'This link opens this one problem.' : 'This link opens these ' + known.length + ' problems, in this order.'; }
    } else if (!lkEngine() && (lkLoadEngine(), !lkEngine())) {
      // math.js still on its way: the link is made once the checker is ready (lkEngineState); else it did not load
      if (lkMath === 'loading' && !error) { lk.pendingMake = true; return; }
      error = error || LK_OFF;
    } else {
      var w = LKS.worksheet(lk.sheet, lkEngine().analyzeProblem, LCFG);
      w.lines.forEach(function (row) { if (!row.ok) notes.push(lkLineNote(row)); });
      tip = w.lines.some(function (row) { return row.why === 'unreadable'; });
      if (!w.problems.length) error = error || (w.lines.length ? 'The checker can’t read any of these lines yet, so there is no link.' : 'Type at least one problem first.');
      else { o.values = w.problems; list = w.problems; summary = 'This link opens ' + (w.problems.length === 1 ? 'your problem.' : 'your ' + w.problems.length + ' problems, in this order.'); }
    }
    if (un && !unitOnly && summary) summary += ' Students’ suggested practice follows the unit “' + un.name + '”.';
    // only a student who opens this link follows the unit, not one who joins with the code or the join link at the top
    if (un && summary) summary += $('student-link') ? ' Share this link in place of the join link at the top: only students who open it follow the unit.' : ' Only students who open this link follow the unit.';
    var q = error ? '' : LKS.write(o, LCFG);
    if (!error && !q) error = 'There is nothing for this link to open yet.';
    lk.error = error; lk.notes = notes; lk.tip = tip;
    lk.made = error ? null : { url: studentBase() + '?' + q, summary: summary, list: list };
    var out = $('lk-out');
    clear(out);
    lkResult(out);
    if (lk.made) { focus('lk-link'); announce(summary + (notes.length ? ' ' + plural(notes.length, 'line', 'lines') + ' left out.' : '')); }
  }
  function lkResult(out) {
    if (lk.error) out.appendChild(h('p', { class: 'field-error', id: 'lk-error', role: 'alert', text: lk.error }));
    if (lk.notes.length) {
      out.appendChild(h('p', { class: 'lk-left-title', id: 'lk-left-title', text: lk.made ? 'Left out of the link:' : 'What the checker found:' }));
      out.appendChild(h('ul', { class: 't-facts lk-left', id: 'lk-left', 'aria-labelledby': 'lk-left-title' }, lk.notes.map(function (n) { return h('li', { text: n }); })));
      if (lk.tip) out.appendChild(h('p', { class: 'field-note', id: 'lk-tip', text: 'Start each problem with Solve, Simplify, Factor or Evaluate, then the math.' }));
    }
    if (!lk.made) return;
    out.appendChild(h('p', { class: 'lk-summary', id: 'lk-summary', text: lk.made.summary }));
    if (lk.made.list) out.appendChild(h('ol', { class: 'lk-list', id: 'lk-list', 'aria-label': 'The problems in the link' }, lk.made.list.map(function (t) { return h('li', { text: t }); })));
    var input = h('input', { type: 'text', id: 'lk-link', class: 't-copy-input', readonly: true, value: lk.made.url, 'aria-describedby': 'lk-copy-msg' });
    out.appendChild(h('div', { class: 't-field' },
      h('label', { for: 'lk-link', text: 'Your link' }),
      h('div', { class: 'custom-row' }, input, h('button', { type: 'button', class: 'btn btn--ghost', id: 'lk-copy', onclick: lkCopy }, 'Copy link')),
      h('p', { class: 'field-note', id: 'lk-copy-msg', role: 'status' })));
  }
  // Copy: the browser's clipboard, else the older copy command on the selected text; where neither works (a frame that
  // may not copy), the link stays selected and one line says how to copy it. Never a new window.
  function lkCopy() {
    var input = $('lk-link'), msg = $('lk-copy-msg');
    if (!input) return;
    var said = function (text) { msg.textContent = ''; setTimeout(function () { msg.textContent = text; }, 50); };
    var copied = function () { said('Copied. Paste it where your students will find it.'); };
    var fallback = function () {
      var ok = false;
      input.focus();
      input.select();
      try { ok = !!(document.execCommand && document.execCommand('copy')); } catch (e) { ok = false; }
      if (ok) copied();
      else said('Your browser did not copy it. The link is selected: press Ctrl+C (Command+C on a Mac) to copy it.');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) navigator.clipboard.writeText(input.value).then(copied, fallback);
      else fallback();
    } catch (e) { fallback(); }
  }
  // the panel in its place in #t-main (render() cleared it), with the class code the page knows
  function lkPlace(main) {
    if (!LKS) return;
    if (!lk.node) { lk.cls = lk.pageCode = lkPageCode() || ''; lkRender(); }
    main.appendChild(lk.node);
    lkSyncCode();
  }

  // ---------------------------------------------------------------- "Read a card code" (ideas step 6)
  // A student's closed hand-off card ("Show your teacher") carries a short card code; typed here, the card is drawn with
  // the student page's own renderer (src/cardcode.js draw(), every skill's English name from window.StepCheckSkills and
  // the catalog's labels), so the teacher reads it without walking over. Read in this browser; stored and sent nowhere.
  // One panel, built once and moved into place on every render, so what was typed and the card shown stay: on the
  // dashboard right under the totals, on the other screens before the link maker (a teacher reading codes in class
  // scrolls as little as it can be made).
  var CCD = window.StepCheckCardCode, SKN = window.StepCheckSkills || {};
  var cc = { node: null };
  function ccPlace(main) {
    if (!CCD) return;
    if (!cc.node) {
      cc.node = panel('cc-title', 'Read a card code');
      cc.node.id = 'cc-panel';
      cc.node.appendChild(CCD.reader(document, { id: 'cc', level: 3, name: function (id) { return SKN[id] || id; }, label: function (id) { return D.mistakeById(id).label; },
        intro: 'A student can show you a short code from under “Show your teacher”. Type it here to see their card on your screen. It is read here, in your browser, and kept nowhere.' }));
    }
    main.appendChild(cc.node);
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
    ccPlace(main);   // "Read a card code" before the link maker: a teacher reading codes in class finds it with less scrolling
    lkPlace(main);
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
    // no link maker here: this screen is for saving the private link (one link to copy less); the dashboard has it, with
    // the class code in its box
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
    ccPlace(main);
    lkPlace(main);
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
    if (!state.data) { main.appendChild(h('p', { class: 't-empty', text: 'Loading the totals…' })); ccPlace(main); lkPlace(main); return; }

    var sums = state.data.periods[state.period];
    var done = total(sums.finished), open = total(sums.unfinished), attempts = done + open;
    var body = h('div', { class: 't-body' + (state.loading ? ' is-loading' : ''), id: 't-body' });
    body.appendChild(h('div', { class: 't-tiles' },
      tile('Problems finished', done),
      tile('Started, not finished', open),
      tile('Share finished', pct(done, attempts), attempts ? 'of ' + attempts + ' problems started' : null)));
    // "Read a card code" (ideas step 6) right under the totals, before "What to reteach tomorrow" and the tables: a teacher
    // reading codes in class finds it on the first screen (it does not dim while the totals refresh: src/teacher.css)
    ccPlace(body);
    if (!attempts && !total(sums.mistakes)) {
      var empty = panel('empty-title', 'No practice counted in ' + periodName(state.period) + ' yet');
      empty.appendChild(h('p', { text: 'Totals appear here after students who joined with code ' + state.code + ' check their work. Share the code or the link above.' }));
      body.appendChild(empty);
    } else {
      var mis = panel('mistakes-title', 'Mistakes that came up most', 'Number of problems where each mistake type came up at least once.');
      mis.appendChild(mistakesTable(sums, attempts));
      if (rtOn()) body.appendChild(rtBox(sums));   // "What to reteach tomorrow", above the table (ideas step 4)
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
        h('li', { text: '“What to reteach tomorrow” is in the 7-day view: the mistake types that came up most, from the same counts. “Other or unclear” is left out of it.' }),
        h('li', { text: 'Only students who joined with your code are counted. Anyone with the code can join, so treat the totals as a guide, not a grade.' }),
        h('li', { text: 'If only one student practiced, these totals are that student’s. Keep this link inside your school.' }))));

    lkPlace(main);   // the link maker, above the one panel that deletes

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
    ccPlace(main);
    lkPlace(main);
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
