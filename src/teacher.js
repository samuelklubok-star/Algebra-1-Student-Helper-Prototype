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
 * (scripts/teacher-data.js: names, levels and the engine's answers; never src/problems.js) and StepCheckLinks
 * (src/links.js: the links are written with the student page's own rules).
 * From main (the merge): "What to reteach tomorrow" (ideas step 4): in the 7-day view, the top mistake types of those
 * totals with the catalog's question and warm-up questions for each (src/reteach.js, window.StepCheckReteachData), and a
 * sheet to print for the board ("Warm-ups", in the student page's words) with the answers on a page of their own; while
 * it prints, the page's title and address hold no class code or key. It reads only the counts the dashboard already
 * shows. "Make a link to a standard, a worksheet or a unit" (ideas step 2): a link to the student page that opens one skill's problems, a
 * standard's, problems by id, or the teacher's own worksheet (one problem per line, read by the engine here, in the
 * browser, so the lines it can't read are named before the link is shared), with the class code if there is one, and
 * (ideas step 5) the unit the class is on ("Unit", ?unit=). The rules of a link are src/links.js's, the lists
 * scripts/link-maker-data.js's (window.StepCheckLinkMaker). The worksheet is never sent. "Read a card code" (ideas step
 * 6): a student's closed hand-off card as a short code, typed here and drawn with the student page's own renderer
 * (src/cardcode.js); read in the browser, stored and sent nowhere.
 * The Teacher app (December 20, 2026, the owner's decision): this page is the teacher's own app, signed in to with a
 * class code and its teacher key (no password, no account). The first screen (no valid #c=…&k=… in the address) is
 * "Sign in to your class" beside "Make a new class", then the tools that need no sign-in (the card code reader, both
 * link makers). A typed sign-in is checked with GET /api/class/:code/totals and the key as a Bearer header (no new
 * route): a wrong code or key gets one kind line that never says which part was wrong, a refused try (429) says how
 * long to wait. The key then lives in this page's memory only: never in localStorage, sessionStorage, a cookie or the
 * address (the typed fields are emptied; "Open my dashboard" after making a class does the same). The new class's
 * screen shows the code and the key once, with Copy and Print, and the old private link as an optional extra. The
 * private link (#c=…&k=…) still signs in in one step, as before. "Sign out" (in the header, on a class's dashboard)
 * forgets the code and the key and takes the # part out of the address.
 * "Trail", step R9 (December 2026): the page's look and layout (src/teacher.css; docs/design-system.md, "The Teacher
 * app"). The night top bar with the page's name; ONE filled button on a screen. The dashboard: one compact band (the
 * class code large, the students' link with "Copy link", the days), the totals in one full-width row under it in every
 * state, then "Read a card code", the tables of the days shown and "Plan the next class" (always there: "What to reteach
 * tomorrow" from the last 7 days and the warm-up link from the last practice day, whatever days the tables show); an
 * empty class leads with "No practice counted today yet" over the code and the link. "Start at problem" in "Make a link
 * to one skill" takes the place of a hand-edited &from=. The print sheets did not join the page (they need the whole
 * problem bank with its answers, which this page, open to anyone, never carries), and no list of read cards is kept.
 * After the design review: the band's code and link are large enough for the back of the room and the band says "For your
 * screen, not the board."; the tables are Mistakes, Problems, "How students finished"; on a phone each problem is lines;
 * a student's card has "Clear card"; the new class's filled button is "Copy the code and key" until they are copied; the
 * second link maker is named for what only it does; "Print sheets for a skill" is a closed fold with three steps; the
 * page says "mistake" and "problems started"; a printed dashboard is headed "Class totals", never the class code.
 */
(function () {
  'use strict';

  var TD = window.StepCheckTeacherData || { problems: {}, answers: {}, skills: {}, units: [], mistakes: {} };
  var LKS = window.StepCheckLinks, LM = window.StepCheckLinkMaker || { units: [], skills: [], standards: [], ids: [] };
  var LCFG = (window.StepCheckStepsConfig && window.StepCheckStepsConfig.links) || (LKS && LKS.defaults) || {};
  var CLASS_CODE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
  var REFRESH_MS = 45000;          // the dashboard's own refresh while its tab is visible (K25: 30 to 60 s)
  var BACKOFF_MAX_MS = 300000;     // K25 §2: after failures the wait doubles, up to 5 minutes
  var MAX_PICK = (LCFG.core && LCFG.core.maxTyped) || 8;   // the core page's limit (K24: tick up to 8)
  // what the student page at / does (build.js, from src/look-config.js): on the core page there is no card code and no
  // ?unit=, so "Read a card code" and the maker's Unit stay away and its words say what is true there. No value: the
  // full page (every tool, its words as before).
  var SP = window.StepCheckStudentPage || { core: false, cardcode: true, pacing: true, find: true };
  // the link keys only the core page reads (docs/teacher-links.md): from= (start at problem n), text=large and example=1.
  // On the full page "Start at problem" leaves the earlier problems out of the link instead, and the two options the
  // page would not act on ("Large text", "A worked example first") are not offered.
  var CORE_KEYS = !!SP.core;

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
    view: 'signin',        // signin | made | dashboard | deleted | sample (the class plan on the made-up class)
    via: '',               // how the dashboard opened: 'link' (the private link's # part) or 'memory' (a typed sign-in, "Open my dashboard")
    code: '', key: '',     // the class open in the dashboard (memory only)
    set: [], opts: {},     // the set the dashboard link carries (#…&set=), and its lang / text / example
    made: null,            // { code, key } just made
    data: null,            // { periods: { today, yesterday, 7, 30 }, yesterdayDay, today, slips, slipMin }
    period: 'today',
    loading: false, timed: false, error: '', updated: null, timedError: false, paused: false, fails: 0,
    confirm: false, deleteError: '', deleted: '',
    howOpen: false, printOpen: false, answersOpen: false, keyOk: false,
    pick: { unit: '', skill: '', ticks: {}, es: false, large: false, example: false, from: 1 },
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
  function studentLink(code) { return studentBase() + '?class=' + code; }
  function dashboardHash(code, key, set) { return '#c=' + code + '&k=' + encodeURIComponent(key) + (set && set.length ? '&set=' + set.join(',') : ''); }

  // (retry: the seconds of a 429's Retry-After, for the sign-in's "Wait a minute" line)
  function api(method, path, key, send) {
    var headers = { accept: 'application/json' };
    if (key) headers.authorization = 'Bearer ' + key;
    if (send) headers['content-type'] = 'application/json';
    return window.fetch(path, { method: method, headers: headers, cache: 'no-store', body: send ? JSON.stringify(send) : undefined }).then(function (res) {
      var retry = Number(res.headers && res.headers.get('retry-after')) || 0;
      return res.json().then(null, function () { return {}; }).then(function (body) { return { status: res.status, body: body || {}, retry: retry }; });
    }, function () { return { status: 0, body: {}, retry: 0 }; });
  }
  // A sign-in or a sign-out starts a new generation: an answer that comes back for an earlier one (a refresh still on its
  // way when the teacher signed out) is dropped, so it never fills the page with another class's totals.
  var gen = 0;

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
  // a skill's problems in the order a student meets them (the student page's skillOrder): the ones that count
  // before the practice-only ones (step A2), then easiest first, plain before a story
  function skillList(skill) {
    return ORDER.filter(function (id) { return TD.problems[id][2] === skill; }).map(function (id, i) { return { id: id, i: i }; }).sort(function (a, b) {
      return (TD.problems[a.id][6] || 0) - (TD.problems[b.id][6] || 0) || TD.problems[a.id][3] - TD.problems[b.id][3] || TD.problems[a.id][4] - TD.problems[b.id][4] || a.i - b.i;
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
  // the clipboard, where the browser allows it; done(true) once the words are on it, done(false) when they are not
  function toClipboard(text, done) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    } catch (e) { done(false); }
  }
  // the words of an element on the page, selected for Ctrl+C
  function selectWords(el) {
    try {
      var r = document.createRange(), sel = window.getSelection();
      r.selectNodeContents(el);
      sel.removeAllRanges(); sel.addRange(r);
    } catch (e) { /* nothing to select with */ }
  }
  var COPY_OFF = 'This browser did not copy it. The link is selected: press Ctrl+C or Command+C.';
  // the Copy button of a link: "Copied" on the button; where the browser does not copy, the link is selected and one line
  // under it says so, on screen and read out (value: what to copy, read at the press; select: selects it on the page)
  function copyBtn(id, word, filled, value, select) {
    var btn = h('button', { type: 'button', class: 'btn ' + (filled ? 'btn--primary' : 'btn--ghost'), id: id + '-copy' }, word);
    btn.addEventListener('click', function () {
      closeAnswers();   // the answers close on Copy (K24 C14)
      toClipboard(value(), function (copied) {
        var off = $(id + '-off');
        btn.textContent = copied ? 'Copied' : word;
        if (off) off.textContent = copied ? '' : COPY_OFF;
        if (copied) announce('Copied.'); else select();
        setTimeout(function () { btn.textContent = word; }, 2500);
      });
    });
    return btn;
  }
  function copyOff(id) { return h('p', { class: 'field-note t-copy-off', id: id + '-off', role: 'status' }); }
  // (word: the button's words, "Copy" when none is given)
  function copyField(id, label, value, note, word) {
    var input = h('input', { type: 'text', id: id, class: 't-copy-input', readonly: true, value: value, 'aria-describedby': note ? id + '-note' : null });
    return h('div', { class: 't-field' },
      h('label', { for: id, text: label }),
      h('div', { class: 'custom-row' }, input, copyBtn(id, word || 'Copy', false, function () { return input.value; }, function () { input.focus(); input.select(); })),
      copyOff(id),
      note ? h('p', { class: 'field-note', id: id + '-note', text: note }) : null);
  }

  function tile(label, value, note) {
    return h('div', { class: 't-tile' },
      h('p', { class: 't-tile__value', text: String(value) }),
      h('div', { class: 't-tile__words' },
        h('p', { class: 't-tile__label', text: label }),
        note ? h('p', { class: 't-tile__note', text: note }) : null));
  }

  // (level: 2, a section of the page; 3, a part inside one: "Plan the next class", "Links for students")
  function panel(id, title, sub, level) {
    var sec = h('section', { class: 'panel', 'aria-labelledby': id },
      h(level === 3 ? 'h3' : 'h2', { class: 'step-title', id: id, tabindex: '-1' }, title));
    if (sub) sec.appendChild(h('p', { class: 't-sub', text: sub }));
    return sec;
  }

  // ---------------------------------------------------------------- the link maker (K24)
  function pickedIds() {
    var P = state.pick, order = P.skill ? skillList(P.skill) : [];
    return Object.keys(P.ticks).filter(function (id) { return P.ticks[id]; }).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
  }
  // the student page's address and a query written by src/links.js (with version 1's extras: lang, text, example)
  function linkUrl(o) { var q = LKS ? LKS.write(o, LCFG) : ''; return q ? studentBase() + '?' + q : ''; }
  // the numbered list the link is about: the ticked problems in the skill's order, or with none ticked the whole skill
  function linkList() { var ids = pickedIds(); return ids.length ? ids : state.pick.skill ? skillList(state.pick.skill) : []; }
  // "Start at problem n" (step R9, in place of a hand-edited &from=): 1 to the list's length
  function pickFrom() { var n = linkList().length, f = Math.floor(Number(state.pick.from) || 1); return Math.max(1, Math.min(f, n || 1)); }
  // the problems a link that starts at problem n holds on the full page, which reads no from=: the list from n on, as
  // many as a link holds
  function pickSent() { var f = pickFrom(); return CORE_KEYS || f === 1 ? linkList() : linkList().slice(f - 1, f - 1 + LCFG.maxSet); }
  function linkFor(cls) {
    var P = state.pick, ids = pickedIds(), from = pickFrom();
    if (!LKS || (!P.skill && !ids.length)) return '';
    var o = { kind: ids.length ? 'set' : 'skill', values: ids.length ? ids : [P.skill], lang: P.es ? 'es' : null, text: CORE_KEYS && P.large ? 'large' : null, example: CORE_KEYS && P.example, cls: cls || null };
    if (from > 1 && CORE_KEYS) o.from = from;                                // the core page starts the list at problem n
    else if (from > 1) { o.kind = 'set'; o.values = pickSent(); }            // the full page: the link holds problem n and the ones after it
    return linkUrl(o);
  }
  // what "Start at problem n" does, in words, under its box
  function fromWords() {
    var list = linkList(), from = pickFrom(), n = list.length;
    if (from <= 1) return 'Students start at problem 1. To pick up where a class stopped, choose the problem to start at.';
    var before = from === 2 ? 'Problem 1 is' : 'Problems 1 to ' + (from - 1) + ' are';
    if (CORE_KEYS) return 'Students start at problem ' + from + ' of ' + n + '. ' + before + ' still in the list.';
    var sent = pickSent(), last = from + sent.length - 1;
    return 'The link opens ' + (sent.length === 1 ? 'problem ' + from : 'problems ' + from + ' to ' + last) + ' of the ' + n + '. ' + before + ' left out' +
      (last < n ? ', and a link holds ' + LCFG.maxSet + ' problems.' : '.');
  }
  // the pick path in words, in English and Spanish, for a host that drops the link; problem numbers only when the set is
  // the skill's first n in the graded order (else "use the link")
  function pickPath() {
    var P = state.pick, unit = null, i;
    for (i = 0; i < TD.units.length; i++) if (TD.units[i][0] === P.unit) unit = TD.units[i];
    if (!unit || !P.skill) return null;
    // (the problems the students do: with "Start at problem n", from n on. A run of the skill's own list is named by its
    // numbers there; any other choice says to use the link)
    var ids = pickedIds(), list = skillList(P.skill), from = pickFrom(), sent = linkList().slice(from - 1);
    if (from > 1 && !CORE_KEYS) sent = pickSent();
    var at = list.indexOf(sent[0]), run = sent.length > 0 && at >= 0 && sent.every(function (id, k) { return list[at + k] === id; });
    // (the names the students' list shows, step Q16: scripts/teacher-data.js)
    var shown = (TD.pickNames && TD.pickNames[P.skill]) || [TD.skills[P.skill], TD.skills[P.skill]];
    var en = 'Pick what to practice → ' + (unit[4] || unit[1]) + ' → ' + shown[0];
    var es = 'Elige qué practicar → ' + (unit[3] || unit[1]) + ' → ' + shown[1];
    if (ids.length || from > 1) {
      en += !run ? ' (use the link for these problems)' : sent.length === 1 ? ' → problem ' + (at + 1) : ' → problems ' + (at + 1) + ' to ' + (at + sent.length);
      es += !run ? ' (usa el enlace para estos problemas)' : sent.length === 1 ? ' → problema ' + (at + 1) : ' → problemas ' + (at + 1) + ' a ' + (at + sent.length);
    }
    return { en: en, es: es };
  }
  function makerPanel(cls) {
    var P = state.pick;
    // (its own name, so it reads apart from the other link maker beside it: the fixer's review of version 1)
    var sec = panel('maker-title', cls ? 'Make a link to one skill for class ' + cls : 'Make a link to one skill',
      'Pick a topic and a skill; students who open the link start on its first problem.' + (cls ? '' : ' This page shows no answers.'), 3);
    sec.id = 'mk';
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
      P.unit = P.unit === u ? '' : u; P.skill = ''; P.ticks = {}; P.from = 1; render(); focus('t-unit-' + u);
    }));
    if (P.unit) {
      var unit = TD.units.filter(function (u) { return u[0] === P.unit; })[0];
      sec.appendChild(pickList('t-skill', 'Skill', unit[2].filter(function (id) { return skillList(id).length; }).map(function (id) { return { id: id, name: TD.skills[id] }; }), P.skill, function (id) {
        P.skill = P.skill === id ? '' : id; P.ticks = {}; P.from = 1; render(); focus('t-skill-' + id);
      }));
    }
    // (the review's fix) with a topic picked the card takes the row (src/teacher.css .is-picking), and with a skill picked
    // its two halves sit side by side there: the problems on the left, the link on the right
    if (P.unit) sec.classList.add('is-picking');
    if (!P.skill) return sec;
    var half = h('div', { class: 'mk-half' }), other = h('div', { class: 'mk-half' });
    sec.appendChild(h('div', { class: 'mk-halves' }, half, other));
    var picked = pickedIds().length;
    var fs = h('fieldset', { class: 'mk-problems' }, h('legend', { text: 'Problems: tick up to ' + MAX_PICK + ', or none for the whole list' }));
    skillList(P.skill).forEach(function (id, i) {
      var cb = h('input', { type: 'checkbox', id: 't-p-' + id, checked: !!P.ticks[id], disabled: !P.ticks[id] && picked >= MAX_PICK, onchange: function () { P.ticks[id] = cb.checked; render(); focus('t-p-' + id); } });
      fs.appendChild(h('p', { class: 'mk-check' }, cb, ' ', h('label', { for: 't-p-' + id, text: (i + 1) + '. ' + problemName(id) })));
    });
    if (picked >= MAX_PICK) fs.appendChild(h('p', { class: 'field-note', role: 'status', text: 'You picked ' + picked + '. That is the most for one link.' }));
    half.appendChild(fs);
    // "Start at problem n": a list of the numbers (a choice changes the link at once, with nothing half typed)
    var count = linkList().length, from = pickFrom();
    P.from = from;
    var sf = h('select', { id: 't-from', class: 'lk-select t-from', 'aria-describedby': 't-from-note', onchange: function () { P.from = Number(sf.value) || 1; render(); focus('t-from'); } });
    for (var k = 1; k <= count; k++) sf.appendChild(h('option', { value: String(k), selected: k === from, text: String(k) }));
    half.appendChild(h('div', { class: 't-field t-field--from' }, h('label', { for: 't-from', text: 'Start at problem' }), sf,
      h('p', { class: 'field-note', id: 't-from-note', text: fromWords() })));
    var opt = function (id, label, key) {
      var cb = h('input', { type: 'checkbox', id: id, checked: !!P[key], onchange: function () { P[key] = cb.checked; render(); focus(id); } });
      return h('p', { class: 'mk-check' }, cb, ' ', h('label', { for: id, text: label }));
    };
    half.appendChild(h('div', { class: 'mk-opts' }, opt('t-es', 'Spanish', 'es'), CORE_KEYS ? opt('t-large', 'Large text', 'large') : null, CORE_KEYS ? opt('t-example', 'A worked example first', 'example') : null));
    half.appendChild(h('p', { class: 'field-note', id: 't-other-maker', text: 'Your own worksheet problems, a standard or problems by id: use “' + LK_TITLE + '” on this page, where the checker reads each problem before it goes in a link.' }));
    var forStudents = h('div', { class: 't-box t-box--students', role: 'group', 'aria-labelledby': 't-for-students' }, h('h3', { id: 't-for-students', text: 'For students' }));
    forStudents.appendChild(copyField('t-set-link', 'The link', linkFor(cls), 'Never share an address that has teacher=1 in it.'));
    var w = warningEl();
    if (w) { forStudents.appendChild(w); var f = forStudents.querySelector('#t-set-link'); if (f) f.setAttribute('aria-describedby', 't-set-link-note ' + w.id); }
    var pp = pickPath();
    if (pp) forStudents.appendChild(h('div', { class: 'mk-path', id: 't-path' }, h('p', { text: 'If the link does not open, students can pick:' }), h('p', { lang: 'en', text: pp.en }), h('p', { lang: 'es', text: pp.es })));
    // "Open it as a student": the set link without class= and teacher=1, in a new tab that cannot read this one (K24 C9)
    forStudents.appendChild(h('p', null, h('a', { class: 'btn btn--ghost', id: 't-open-student', href: linkFor(null), target: '_blank', rel: 'noopener noreferrer', onclick: closeAnswers }, 'Open it as a student')));
    other.appendChild(forStudents);
    if (cls && state.keyOk) {
      var only = h('div', { class: 't-box', role: 'group', 'aria-labelledby': 't-only-you' }, h('h3', { id: 't-only-you', text: 'Only for you' }));
      only.appendChild(answersBox());
      var ids = pickedIds();
      // (the Teacher app: this link signs in in one step, so its note says it holds the teacher key)
      if (ids.length) only.appendChild(copyField('t-dash-set', 'Your dashboard for this set: Today lists these problems in order', window.location.origin + '/teacher' + dashboardHash(state.code, state.key, ids),
        'This link has your teacher key in it. Keep it private.'));
      other.appendChild(only);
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
  // Trial step 6: how students finished (the page's one word for a finished problem, server/classes.js PATHS), the trial's
  // measure of "students fix their own slips": of the finished problems that had a mistake or used help, how many were
  // fixed alone. Counts only, from the totals the server already sends; nothing new is asked for.
  // (each: the server's word, the page's words, the saved file's words, which stay as they were so a week's file can be
  // set beside an earlier one)
  var PATH_WORDS = [['clean', 'First try, no mistake', 'First try, no slip'], ['alone', 'A mistake, fixed alone', 'A slip, fixed alone'], ['help', 'With help', 'With help'],
    ['shown', 'Solution shown', 'Solution shown'], ['answer', 'The answer alone, no steps', 'The answer alone, no steps']];
  // the line that says why the list adds up to fewer than "Problems finished", when it does ("9 of the 10 finished
  // problems. For 1, the app could not tell how.")
  function pathsGap(n, done) { return done > n ? n + ' of the ' + done + ' finished problems. For ' + (done - n) + ', the app could not tell how.' : null; }
  // the last line, a plain count: true for each case (a problem finished with help may have had no mistake at all)
  function pathsLast(P) {
    var alone = P.alone || 0, helped = (P.help || 0) + (P.shown || 0), hard = alone + helped;
    if (!hard) return 'No finished problem had a mistake or used help ' + inPeriod(state.period) + '.';
    if (!helped) return hard === 1 ? 'The 1 problem with a mistake was fixed alone.' : (hard === 2 ? 'Both' : 'All ' + hard) + ' problems with a mistake were fixed alone.';
    if (hard === 1) return 'The 1 problem with a mistake or help was finished with help.';
    return alone + ' of the ' + hard + ' problems with a mistake or help ' + (alone === 1 ? 'was' : 'were') + ' fixed alone.';
  }
  function pathsPanel(sums, done) {
    var P = sums.paths || {}, n = total(P);
    if (!n) return null;
    var sec = panel('paths-title', 'How students finished', pathsGap(n, done));
    sec.id = 't-paths';
    if (sec.querySelector('.t-sub')) sec.querySelector('.t-sub').id = 't-paths-gap';
    var ul = h('ul', { class: 't-paths', id: 't-paths-list' });
    PATH_WORDS.forEach(function (w) { ul.appendChild(h('li', { 'data-path': w[0] }, h('span', { class: 't-paths__n', text: String(P[w[0]] || 0) }), ' ', h('span', { text: w[1] }))); });
    sec.appendChild(ul);
    sec.appendChild(h('p', { class: 't-paths__last', id: 't-paths-share', text: pathsLast(P) }));
    return sec;
  }
  // Trial step 6: the totals of the view on screen as a CSV file the teacher saves (made here, in the browser; nothing is
  // sent): one row per number, with the view and its days, so a week's numbers can be kept past the 30 days
  function csvOf(sums) {
    var q = function (s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    var view = periodLabel(PERIODS.filter(function (p) { return p[0] === state.period; })[0] || [state.period, state.period]);
    var rows = [['view', 'kind', 'name', 'count']];
    Object.keys(sums.finished || {}).forEach(function (id) { rows.push([view, 'finished', problemName(id), sums.finished[id]]); });
    Object.keys(sums.unfinished || {}).forEach(function (id) { rows.push([view, 'not finished', problemName(id), sums.unfinished[id]]); });
    Object.keys(sums.mistakes || {}).forEach(function (id) { rows.push([view, 'mistake', mistakeName(id), sums.mistakes[id]]); });
    PATH_WORDS.forEach(function (w) { if ((sums.paths || {})[w[0]]) rows.push([view, 'how finished', w[2], sums.paths[w[0]]]); });
    return rows.map(function (r) { return r.map(q).join(','); }).join('\r\n') + '\r\n';
  }
  function csvSave(sums) {
    var name = 'class-totals-' + String(state.period).replace(/[^a-z0-9]+/gi, '-') + '.csv';
    announce(saveFile(name, 'text/csv', csvOf(sums)) ? 'Saved ' + name + '.' : 'Your browser did not save the file.');
  }
  // a file made here and saved on the teacher's own computer; nothing is sent
  function saveFile(name, type, text) {
    try {
      var url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
      var a = h('a', { href: url, download: name });
      document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return true;
    } catch (e) { return false; }
  }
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
      body.appendChild(h('tr', { title: r.label + ': ' + r.n + ' of ' + attempts + ' problems started (' + pct(r.n, attempts) + ')' },
        h('th', { scope: 'row', text: r.label }),
        h('td', { class: 't-bar-cell' }, h('div', { class: 't-bar-track' }, h('span', { class: 't-bar-value', text: String(r.n) }), bar))));   // the count first: the numbers line up in a column of their own (Step Q15)
    });
    return h('div', { class: 'table-wrap' }, h('table', { class: 't-table', id: 't-mistakes' },
      h('caption', { class: 'sr-only', text: 'Mistake types and the number of problems where each came up, ' + periodName(state.period) }),
      h('thead', null, h('tr', null, h('th', { scope: 'col', text: 'Mistake type' }), h('th', { scope: 'col', text: 'Problems' }))),
      body));
  }

  // the mistake that came up most on one problem, in words with its unit; the server leaves out one that came up fewer
  // than its minimum times (K26 §3), so the browser never holds a small count
  // "Marked Work" (December 2026): a row with no mistake to name shows a dash; its words stay for a screen reader (and the
  // copied text), so the column reads quietly when most rows say the same thing
  // (span "Came up most:": on a phone, where the column's heading is not on screen; the heading says it to a screen reader)
  function slipCell(top, words) {
    if (!words) return cell('t-slip');
    if (!top) return cell('t-slip t-slip--none', h('span', { 'aria-hidden': 'true', text: '\u2014' }), h('span', { class: 'sr-only', text: words }));
    return cell('t-slip', h('span', { class: 't-row-word', 'aria-hidden': 'true', text: 'Came up most: ' }), words);
  }
  function topSlip(sums, id) { return (sums.top && sums.top[id]) || null; }
  function topSlipWords(sums, id) {
    var top = topSlip(sums, id), min = (state.data && state.data.slipMin) || 3;
    if (top) return mistakeName(top.id) + ': ' + top.n + ' of ' + top.tries + ' problems started';
    if (!state.data || !state.data.slips) return '–';
    return 'No mistake came up ' + min + ' or more times';
  }
  // (the review's fix) where the Problems table is narrow (a phone, large text) src/teacher.css draws each row as lines:
  // the name, "3 finished · 1 not finished yet", the share, then the mistake that came up most. It stays one table: the
  // roles are written out, because a browser drops a table's own roles when its rows are drawn as blocks. The words a line
  // needs beside its number (.t-row-word) are on screen only there and never read out: the headings say them.
  function cell(cls) {
    var td = h('td', { class: cls, role: 'cell' });
    for (var i = 1; i < arguments.length; i++) add(td, arguments[i]);
    return td;
  }
  function rowWord(text) { return h('span', { class: 't-row-word', 'aria-hidden': 'true', text: ' ' + text }); }
  // Each problem students worked on: finished, not finished, the share finished as a small meter and the mistake that came up most. In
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
    var WR = state.warm && state.period === 'yesterday' ? warmPick() : null;   // the rows whose top mistake the warm-up is for
    var body = h('tbody', { role: 'rowgroup' }), openWord = live ? 'not finished yet' : 'not finished';
    rows.forEach(function (r, i) {
      var tries = r.done + r.open, share = tries ? r.done / tries : 0;
      var fill = h('span', { class: 't-meter__fill' });
      fill.style.width = (100 * share).toFixed(1) + '%';
      var warmMark = WR && WR.why === 'slip' && WR.slips[0] && sums.top && sums.top[r.id] && sums.top[r.id].id === WR.slips[0].id ? h('span', { class: 't-topic', text: 'behind the warm-up' }) : null;
      body.appendChild(h('tr', { 'data-id': r.id, role: 'row' },
        h('th', { scope: 'row', role: 'rowheader' }, r.set ? h('span', { class: 't-setno', text: 'Problem ' + (i + 1) + ': ' }) : null, h('span', { class: 't-problem', text: problemName(r.id) }),
          r.id !== 'custom' ? h('span', { class: 't-topic', text: topicName(r.id) }) : null, warmMark),
        cell('t-num t-done', tries ? [String(r.done), rowWord('finished')] : h('span', { class: 't-notyet', text: 'Not started' })),
        cell('t-num t-open', tries ? [String(r.open), rowWord(openWord)] : null),
        cell('t-share t-share-col', tries ? [h('span', { class: 't-meter', 'aria-hidden': 'true' }, fill), h('span', { class: 't-num', text: pct(r.done, tries) })] : null),
        r.id === 'custom' || !tries ? slipCell(null, '') : slipCell(topSlip(sums, r.id), topSlipWords(sums, r.id))));
    });
    return h('div', { class: 'table-wrap t-rows' }, h('table', { class: 't-table', id: 't-problems', role: 'table' },
      h('caption', { class: 'sr-only', text: 'Problems finished and not finished, and the mistake that came up most, ' + periodName(state.period) }),
      h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' },
        h('th', { scope: 'col', role: 'columnheader', text: 'Problem' }), h('th', { scope: 'col', role: 'columnheader', class: 't-num', text: 'Finished' }),
        h('th', { scope: 'col', role: 'columnheader', class: 't-num', text: live ? 'Not finished yet' : 'Not finished' }), h('th', { scope: 'col', role: 'columnheader', class: 't-share-col', text: 'Share finished' }),
        h('th', { scope: 'col', role: 'columnheader', text: 'Mistake that came up most' }))),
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
  // Step R9: the box is always in "Plan the next class", whatever days the tables show. With no practice day before
  // today it says so; else one line says which day it uses, with "Make a warm-up link"; once made, the pick and the link.
  function warmBox() {
    var W = state.warm, sec = panel('warm-title', 'A warm-up for the next class', null, 3);
    sec.id = 'warm';
    sec.classList.add('t-warm', 't-noprint');
    var day = state.data && state.data.periods.yesterday, tries = day ? total(day.finished) + total(day.unfinished) : 0;
    if (!tries) {
      sec.appendChild(h('p', { class: 't-empty', id: 'warm-none', text: 'A warm-up link is made from the last day with practice before today. There is no such day yet.' }));
      return sec;
    }
    if (!W) {
      sec.appendChild(h('p', { class: 't-sub', id: 'warm-sub', text: 'Fresh problems to start the next class, picked from the last practice day (' + dayWords(state.data.yesterdayDay) + ').' }));
      sec.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-warm', onclick: makeWarm }, 'Make a warm-up link')));
      return sec;
    }
    var R = warmPick();
    if (!R) return sec;
    var sums = state.data.periods.yesterday, attempts = total(sums.finished) + total(sums.unfinished), dayW = dayWords(state.data.yesterdayDay);
    sec.appendChild(h('p', { id: 'warm-why', text: R.slips.length ?
      mistakeName(R.slips[0].id) + ' came up in ' + R.slips[0].n + ' of ' + attempts + ' problems started on ' + dayW + '.' :
      'No mistake came up in ' + R.min + ' or more problems on ' + dayW + '. Pick a skill to warm up on.' }));
    if (!R.choices.length) { sec.appendChild(h('p', { text: 'Nothing on that day points to a skill yet.' })); return sec; }
    var sel = h('select', { id: 'warm-skill', class: 'lk-select', onchange: function () { W.skill = sel.value || null; render(); focus('warm-skill'); } });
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
        sec.appendChild(h('div', { class: 'mk-opts' }, opt('warm-es', 'Spanish', 'es'), CORE_KEYS ? opt('warm-large', 'Large text', 'large') : null, CORE_KEYS ? opt('warm-example', 'A worked example first', 'example') : null));
        var link = linkUrl({ kind: 'set', values: R.picks, cls: state.code, lang: O.es ? 'es' : null, text: CORE_KEYS && O.large ? 'large' : null, example: CORE_KEYS && O.example });
        sec.appendChild(copyField('warm-link', 'Warm-up link', link, 'Made from the totals at ' + clock(W.at) + '.'));
      } else sec.appendChild(h('p', { text: 'No fresh problem of this skill is left at levels 1 and 2. Pick another skill.' }));
    }
    sec.appendChild(h('p', { class: 'field-note', id: 'warm-finish', text: 'To finish that day’s set instead, pick its problems in “Make a link to one skill” and choose where to start under “Start at problem”.' }));
    return sec;
  }

  // ---------------------------------------------------------------- "What to reteach tomorrow" (ideas step 4)
  // In "Plan the next class", always (step R9; it was in the 7-day view only), from the config's `period`, the last 7
  // days: the top mistake types of the totals the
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
  // (step R9: the box is always in "Plan the next class"; it reads the config's period, the last 7 days, whatever days
  // the tables show, and its words name those days)
  function rtOn() { return !!(RT && RCFG); }
  function rtPeriod() { return String(RCFG.period); }
  function rtHas(id) { return Object.prototype.hasOwnProperty.call(RTD, id) && !!RTD[id].items && RTD[id].items.length > 0; }
  function rtLabel(id) { return mistakeName(id); }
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
    var when = periodName(rtPeriod()), skipped = rtSkipped(), not = skipped ? ' (' + skipped + ' is not counted)' : '';
    var any = Object.keys(sums.mistakes || {}).some(function (id) { return sums.mistakes[id] > 0; });
    if (!r.total) return any ? 'No mistakes of a named type came up in ' + when + not + ', so there is nothing to reteach yet.' :
      'No mistakes came up in ' + when + ', so there is nothing to reteach yet.';
    if (r.total < r.need) return 'Only ' + plural(r.total, 'mistake', 'mistakes') + ' of a named type came up in ' + when + not + '. It takes at least ' + r.need + ' to choose what to reteach.';
    return 'No mistake type came up in ' + r.each + ' or more problems in ' + when + not + ', so none stands out to reteach yet.';
  }
  function rtBox(sums) {
    var sec = panel('rt-title', 'What to reteach tomorrow', null, 3);
    sec.id = 'rt';
    sec.classList.add('t-reteach');
    var r = RT.pick(sums.mistakes, RCFG, { label: rtLabel, has: rtHas });
    if (!r.enough) {
      sec.appendChild(h('p', { class: 't-empty', id: 'rt-few', text: rtFewText(r, sums) }));
      return sec;
    }
    var skipped = rtSkipped();
    sec.appendChild(h('p', { class: 't-sub', id: 'rt-sub', text: (r.rows.length === 1 ? 'The mistake that came up most' : 'The ' + r.rows.length + ' mistakes that came up most') +
      ' in ' + periodName(rtPeriod()) + (skipped ? ', not counting ' + skipped : '') + ', each with a question to ask and ' + RCFG.warmups + ' warm-ups, easiest first.' }));
    sec.appendChild(h('ol', { class: 'rt-list', id: 'rt-list' }, r.rows.map(function (row, i) {
      var d = RTD[row.id], n = i + 1;
      return h('li', { class: 'rt-item', 'data-mistake': row.id },
        h('div', { class: 'rt-head' },
          h('h4', { class: 'rt-label', id: 'rt-' + n + '-title', text: rtLabel(row.id) }),
          h('p', { class: 'rt-count', text: plural(row.n, 'problem', 'problems') + ' in ' + periodName(rtPeriod()) })),
        h('p', { class: 'rt-ask' }, h('strong', { text: 'Ask: ' }), d.ask),
        h('details', { class: 'rt-warm-box' },
          h('summary', { id: 'rt-' + n + '-warm', text: 'Warm-ups (' + d.items.length + ')' }),
          h('ol', { class: 'rt-warm', 'aria-labelledby': 'rt-' + n + '-warm rt-' + n + '-title' }, d.items.map(rtProblem))));
    })));
    sec.appendChild(h('div', { class: 'check-row' },
      h('button', { type: 'button', class: 'btn btn--ghost', id: 'rt-print', 'aria-describedby': 'rt-print-note', onclick: function () { rtPrint(r.rows); } }, 'Print for the board')));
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
  function rtPrint(rows) { printSheet(rtSheet(rows), RT_SHEET); }
  function printSheet(sheet, name) {
    var old = document.querySelector('.print-sheet');
    if (old) old.parentNode.removeChild(old);
    document.body.appendChild(sheet);
    var root = document.documentElement, title = document.title, href = String(window.location.href), finished = false;
    var bare = href.indexOf('#') >= 0 && rtAddress(href.split('#')[0]);
    var done = function () {
      if (finished) return;
      finished = true;
      window.removeEventListener('afterprint', done);
      document.removeEventListener('pointerdown', done, true);
      document.removeEventListener('keydown', done, true);
      root.classList.remove('is-printing');
      if (document.title === name) document.title = title;
      if (bare && String(window.location.href) === href.split('#')[0]) rtAddress(href);
    };
    document.title = name;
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
  // (the Teacher app, December 2026: the plain page name is the app's)
  var PRINT_TITLE = 'Teacher app · Algebra Step Checker', printGuard = null;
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

  // ---------------------------------------------------------------- "Make a link to a standard, a worksheet or a unit" (ideas step 2)
  // One panel, built once and moved into place on every render (render() clears #t-main), so what the teacher typed and
  // the focus stay. The engine reads a worksheet; math.js, which it needs, is loaded only when "My own worksheet" is
  // picked (lkLoadEngine: a <script> with the address and SRI hash build.js wrote, window.StepCheckMathJs), so the
  // dashboard, which holds the class's key, runs no code from the CDN, and its totals never wait for that download.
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
  // (the review's fix) the panel is named for what only it does, and starts on "A standard". "One skill" stays, last: the
  // first maker writes no unit and no other class's code, so a skill with either still comes from here. A unit alone has a
  // choice of its own (it was "One skill" with no skill picked). The core student page reads no ?unit=: no unit there.
  var LK_TITLE = SP.pacing ? 'Make a link to a standard, a worksheet or a unit' : 'Make a link to a standard or a worksheet';
  var LK_KINDS = [
    { id: 'standard', label: 'A standard' },
    { id: 'p', label: 'My own worksheet' },
    { id: 'set', label: 'Problems from the app (ids or links)' },
    SP.pacing ? { id: 'unit', label: 'A unit only' } : null,
    SP.find ? { id: 'find', label: 'Find the mistake, on one skill' } : null,   // (step Q13)
    { id: 'skill', label: 'One skill' }
  ].filter(Boolean);
  var lk = { node: null, kind: 'standard', skill: '', standard: '', ids: '', sheet: '', unit: '', quiet: false, cls: '', clsTouched: false, pageCode: '', made: null, error: '', notes: [], tip: false, pendingMake: false };
  var lkIds = null;
  function lkHasId(id) {
    if (!lkIds) { lkIds = {}; LM.ids.forEach(function (x) { lkIds[x] = true; }); }
    return Object.prototype.hasOwnProperty.call(lkIds, id);
  }
  function lkSkill(id) { for (var i = 0; i < LM.skills.length; i++) if (LM.skills[i].id === id) return LM.skills[i]; return null; }
  function lkStandard(code) { for (var i = 0; i < LM.standards.length; i++) if (LM.standards[i].code === code) return LM.standards[i]; return null; }
  function lkUnit(id) { for (var i = 0; i < LM.units.length; i++) if (LM.units[i].id === id) return LM.units[i]; return null; }
  // a link that only sets the unit has its own choice, "A unit only". Every kind with nothing picked or typed keeps its
  // "Pick … first" line, so a link that opens nothing is never made by mistake
  function lkUnitOnly() { return lk.kind === 'unit'; }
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
      sel.setAttribute('aria-describedby', 'lk-skill-note');
      box.appendChild(lkField('lk-skill', 'Skill', sel, 'To tick its problems or choose where to start, use “Make a link to one skill”. Use this one ' + (SP.pacing ? 'to add a unit or another class’s code.' : 'for another class’s code.')));
    } else if (lk.kind === 'find') {
      var sf = h('select', { id: 'lk-find', class: 'lk-select', 'aria-describedby': 'lk-find-note' }, h('option', { value: '', text: 'Pick a skill' }));
      LM.units.forEach(function (u) {
        var g = h('optgroup', { label: u.name });
        LM.skills.forEach(function (sk) { if (sk.unit === u.id && sk.find) g.appendChild(h('option', { value: sk.id, text: sk.name })); });
        if (g.firstChild) sf.appendChild(g);
      });
      sf.value = lkSkill(lk.skill) && lkSkill(lk.skill).find ? lk.skill : '';
      sf.addEventListener('change', function () { lk.skill = sf.value; lkStale(); });
      box.appendChild(lkField('lk-find', 'Skill', sf, 'Students look at a student’s work and find the first slip. The link opens it even when the skill is still locked for them.'));
    } else if (lk.kind === 'unit') {
      box.appendChild(lkUnitField('Unit', 'Pick a unit'));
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
  // class pacing (ideas step 5): the unit the class is on; the student's path, today's quest and "Today's session" follow
  // it (?unit=), and nothing is locked. Optional beside a skill, a standard or problems; with "A unit only", the link's
  // one thing
  function lkUnitField(label, none) {
    var su = h('select', { id: 'lk-unit', class: 'lk-select', 'aria-describedby': 'lk-unit-note' }, h('option', { value: '', text: none }));
    LM.units.forEach(function (u) { su.appendChild(h('option', { value: u.id, text: u.name })); });
    su.value = lk.unit;
    su.addEventListener('change', function () { lk.unit = su.value; lkStale(); });
    return lkField('lk-unit', label, su, 'Students’ suggested practice follows this unit. Nothing is locked.');
  }
  function lkRender(focusId) {
    var sec = lk.node;
    if (!sec) sec = lk.node = h('section', { class: 'panel t-links t-noprint', id: 'lk', 'aria-labelledby': 'lk-title' });
    clear(sec);
    sec.appendChild(h('h3', { class: 'step-title', id: 'lk-title', tabindex: '-1' }, LK_TITLE));
    sec.appendChild(h('p', { class: 't-sub', text: SP.core ? 'For a standard, problems by id or your own worksheet. Students who open the link start on its first problem. The link holds problems only, never anything about a student.'
      : 'Students open the link and find the problems under “From your teacher” on the Practice tab. The link holds problems or a unit only, never anything about a student.' }));
    // two columns where they fit (src/teacher.css .lk-cols): what the link opens, then what goes with it and the button
    var what = h('div', { class: 'lk-col' }), rest = h('div', { class: 'lk-col' });
    var fs = h('fieldset', { class: 'lk-kinds' }, h('legend', { text: 'What the link opens' }));
    LK_KINDS.forEach(function (k) {
      var r = h('input', { type: 'radio', name: 'lk-kind', id: 'lk-kind-' + k.id, value: k.id, checked: lk.kind === k.id });
      r.addEventListener('change', function () { if (!r.checked) return; lk.kind = k.id; lkStale(); if (k.id === 'p') lkLoadEngine(); lkRender('lk-kind-' + k.id); });
      fs.appendChild(h('div', { class: 'lk-kind' }, r, h('label', { for: 'lk-kind-' + k.id, text: k.label })));
    });
    what.appendChild(fs);
    what.appendChild(lkPicker());
    // (the unit only when the student page reads ?unit=: the core page has no path for a unit to steer)
    if (!SP.pacing) lk.unit = '';
    else if (lk.kind !== 'unit') rest.appendChild(lkUnitField('Unit (optional)', 'No unit'));
    var cls = h('input', { type: 'text', id: 'lk-class', class: 'lk-class', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters', maxlength: '12', 'aria-describedby': 'lk-class-note' });
    cls.value = lk.cls;
    cls.addEventListener('input', function () { lk.cls = cls.value; lk.clsTouched = true; lkStale(); });
    rest.appendChild(lkField('lk-class', 'Class code (optional)', cls, 'With a code, the problems your students finish count in that class’s totals. Leave it empty for no class.'));
    // sound=off (step Q10): the soft sounds start off for everyone; with this no student who opens the link can turn them on
    var qt = h('input', { type: 'checkbox', id: 'lk-quiet', checked: lk.quiet, 'aria-describedby': 'lk-quiet-note' });
    qt.addEventListener('change', function () { lk.quiet = qt.checked; lkStale(); });
    // (the note is on the box's own line: under it, this column made the card end 97 px under its neighbour)
    rest.appendChild(h('p', { class: 'mk-check' }, qt, ' ', h('label', { for: 'lk-quiet', text: 'Keep sound off' }),
      h('span', { class: 'field-note', id: 'lk-quiet-note', text: 'Students can’t turn it on.' })));
    rest.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'lk-make', onclick: lkMake }, 'Make the link')));
    sec.appendChild(h('div', { class: 'lk-cols' }, what, rest));
    var out = h('div', { class: 'lk-out', id: 'lk-out' });
    lkResult(out);
    sec.appendChild(out);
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
    var o = { kind: lkUnitOnly() ? 'skill' : lk.kind, values: [], cls: lk.cls, unit: un ? un.id : '', sound: lk.quiet ? 'off' : '' }, notes = [], error = '', list = null, summary = '', tip = false;
    if (String(lk.cls || '').trim() && !LKS.classCode(lk.cls)) error = 'A class code has 6 letters and numbers, like K7M2QX. Check it, or leave the box empty.';
    if (lkUnitOnly() && !un) error = error || 'Pick a unit first.';
    else if (unitOnly) summary = 'This link opens no problems. It sets the unit: students’ suggested practice follows “' + un.name + '”.';
    else if (lk.kind === 'skill') {
      var sk = lkSkill(lk.skill);
      if (!sk) error = error || 'Pick a skill first.';
      else { o.values = [sk.id]; summary = 'This link opens ' + plural(sk.n, 'problem', 'problems') + ' of the skill “' + sk.name + '”.'; }
    } else if (lk.kind === 'find') {
      var fk = lkSkill(lk.skill);
      if (!fk || !fk.find) error = error || 'Pick a skill first.';
      else { o.values = [fk.id]; summary = 'This link opens “Find the mistake” on the skill “' + fk.name + '”.'; }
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
    if (lk.quiet && summary) summary += ' Sound stays off.';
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
    if (!lk.node) { lk.cls = lk.pageCode = lkPageCode() || ''; lkRender(); lk.node.setAttribute('data-keep', '1'); }
    main.appendChild(keepIn(lk.node));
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
    if (!CCD || !SP.cardcode) return;   // the core student page makes no card code (cardcode is off there)
    if (!cc.node) {
      cc.node = panel('cc-title', 'Read a card code');
      cc.node.id = 'cc-panel';
      cc.node.classList.add('t-noprint');
      cc.node.appendChild(CCD.reader(document, { id: 'cc', level: 3, name: function (id) { return SKN[id] || id; }, label: function (id) { return mistakeName(id); },
        intro: 'Type the short code a student shows you from under “Card for your teacher” to see their card. It is read here, in your browser, and kept nowhere.' }));
      cc.node.querySelector('#cc-read').addEventListener('click', ccDress);
      cc.node.querySelector('#cc-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') ccDress(); });
    }
    if (!cc.node.getAttribute('data-keep')) cc.node.setAttribute('data-keep', '1');
    main.appendChild(keepIn(cc.node));
  }
  // (the review's fix) "Clear card", beside the card's heading: the card leaves the screen and the box, the code leaves the
  // field, and the focus goes back to the field for the next student. The reader is the student page's own module and stays
  // as it is; this runs after it, on the same press, and adds the button to the card it drew. Sign out clears it too.
  function ccDress() {
    var title = cc.node.querySelector('#cc-card-title');
    if (!title || cc.node.querySelector('#cc-clear')) return;
    title.parentNode.insertBefore(h('button', { type: 'button', class: 'btn btn--quiet', id: 'cc-clear', onclick: function () { ccClear(); focus('cc-input'); announce('Card cleared.'); } }, 'Clear card'), title.nextSibling);
  }
  function ccClear() {
    if (!cc.node) return;
    var input = cc.node.querySelector('#cc-input'), note = cc.node.querySelector('#cc-note');
    clear(cc.node.querySelector('#cc-out'));
    input.value = '';
    input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
    if (note) { note.textContent = ''; note.hidden = true; }
  }

  // ---------------------------------------------------------------- views
  // Each screen leads with its task; the other tools sit lower, apart, and the two link makers together under "Links for
  // students" (the review's fix: no "More tools" heading over that one). Sections are h2, one level under the page's h1.
  function moreTools(main) {
    var more = h('div', { class: 't-more', id: 't-more' });
    main.appendChild(more);
    return more;
  }
  // "Links for students": the two link makers, each with its own name (they stay apart, as earlier review rounds asked),
  // side by side on a wide screen, ending near each other (src/teacher.css .t-links-pair), then how to print sheets
  function linksGroup(more, cls) {
    var pair = h('div', { class: 't-links-pair', id: 't-links-pair' });
    var g = h('section', { class: 't-links-group', id: 't-links-group', 'aria-labelledby': 't-links-title' }, h('h2', { class: 't-group-title', id: 't-links-title' }, 'Links for students'), pair);
    more.appendChild(g);
    pair.appendChild(makerPanel(cls)).classList.add('t-noprint');
    lkPlace(pair);
    g.appendChild(printHow());
    return g;
  }
  // The way to the printables (ideas step 3): the student page's teacher view prints them for a skill. No button opens it
  // (the rule "never share an address with teacher=1 in it"), so the steps are behind a closed fold, and they say the
  // address stays on the teacher's own screen.
  function printHow() {
    var det = h('details', { class: 'panel t-fold t-noprint', id: 'lk-print', open: state.printOpen, ontoggle: function () { state.printOpen = det.open; } },
      h('summary', { text: 'Print sheets for a skill' }),
      h('p', { text: 'An exit ticket or a “Find the mistake” sheet, with its answer key.' }),
      h('ol', { class: 't-facts' },
        h('li', { text: 'In “Make a link to one skill”, pick the skill and press “Open it as a student”. It opens in a new tab.' }),
        h('li', null, 'In that tab, click at the end of the address, type ', h('code', { text: '&teacher=1' }), ' and press Enter.'),
        h('li', { text: 'At the bottom of that page, open “For teachers” and turn on the teacher view. The sheets are under “More to print”.' })),
      h('p', { class: 'field-note', text: 'Keep that tab to yourself and close it when you have printed: with teacher=1 in its address it can show the answers. Students get the plain link.' }));
    return det;
  }
  // The Teacher app's first screen (no valid #c=…&k=… in the address): "Sign in to your class" beside "Make a new
  // class", in one section (the card code reader still comes right after it), then the tools that need no sign-in.
  function renderSignin(main) {
    if (CP) main.appendChild(h('section', { class: 't-sample', id: 't-sample', 'aria-labelledby': 't-sample-title' },
      h('div', { class: 't-sample__words' }, h('h2', { class: 'step-title', id: 't-sample-title' }, 'Plan a week for the whole class'),
        h('p', { text: 'One skill for the class, three groups inside it, and something ready to print for each day. Try it with 24 made-up students.' })),
      h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-sample', onclick: function () { openSample(true); } }, 'See a sample class')));
    var gate = h('section', { class: 't-gate', id: 't-gate', 'aria-label': 'Sign in or make a new class' });
    siPlace(gate);
    var sec = panel('make-title', 'Make a new class');
    sec.appendChild(h('p', { text: 'Students join your class with a short code. You see how many problems the class finished, which ones were left unfinished, and which mistakes came up most.' }));
    sec.appendChild(h('ul', { class: 't-facts' },
      h('li', { text: 'No names, accounts or student work. You see totals for the class, never one student’s work.' }),
      h('li', { text: 'Totals older than 30 days are deleted automatically. You can delete everything sooner.' }),
      h('li', { text: 'You get a class code and a teacher key. Save them: you sign in with them, and the key can’t be shown again.' })));
    sec.appendChild(h('div', { class: 'check-row' },
      h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-make', disabled: state.loading, onclick: makeClass }, state.loading ? 'Making a code…' : 'Make a class code')));
    if (state.error) sec.appendChild(h('p', { class: 'field-error', role: 'alert', text: state.error }));
    gate.appendChild(sec);
    main.appendChild(gate);
    // the two tasks above; the rest under them: the links for students, "Read a card code", how to use it
    var more = moreTools(main);
    linksGroup(more, null);
    ccPlace(more);   // "Read a card code" (ideas step 6)
    // the one screen of setup words (about 250)
    var how = panel('use-title', 'Using it in class');
    how.appendChild(h('ol', { class: 't-facts' },
      h('li', { text: 'Make a new class and save its class code and teacher key. Next time, sign in with them on this page.' }),
      h('li', { text: 'Make a link: pick a skill and tick a few problems in “Make a link to one skill”, or use “' + LK_TITLE + '”. Copy the link for students.' }),
      h('li', { text: 'Students open the link. It opens on its first problem. They write one step per line and press Check my work. A hint asks a question; it never gives the answer. At home they can use the student app without a class code.' }),
      h('li', { text: 'Your dashboard refreshes itself. Today shows each problem: finished, not finished yet, and the mistake that came up most. A raised hand is still how a student asks for you.' }),
      // (the card's own buttons: the core page's card has Print and Copy; the full page's has Print and a card code, read on this page)
      h('li', { text: SP.cardcode ? 'At the end, each student opens “Card for your teacher”: one card per device, with Print and a short card code you can type into “Read a card code” on this page. The app keeps nothing after the tab closes.' :
        'At the end, each student opens “Card for your teacher”: one card per device, with Print and Copy. The app keeps nothing after the tab closes.' }),
      h('li', { text: 'The next day, “Last practice day” shows the class’s last day, and “Make a warm-up link” picks fresh problems of the skills that were hardest.' })));
    how.appendChild(h('p', { class: 'field-note', text: 'Share the student link only with your class, keep the teacher key and any private sign-in link to yourself, and delete the class at the end of a unit or year. The privacy review in the project’s docs says what is kept and where.' }));
    more.appendChild(how);
  }

  // ---------------------------------------------------------------- the class plan (src/teacher-plan.js, step T2)
  // "See a sample class" (or teacher.html#sample) opens it on the made-up class that build.js put in the page: no sign-in,
  // no server call, nothing stored. Leaving it, or a class's private link in the address, closes it.
  var SAMPLE = window.StepCheckSampleClass || null, SAMPLE_HASH = '#sample';
  var CP = SAMPLE && window.StepCheckTeacherPlan && window.StepCheckTeacherProgress ? window.StepCheckTeacherPlan.create({
    h: h, clear: clear, panel: panel, focus: focus, announce: announce, render: function () { render(); }, linkUrl: linkUrl, copyBtn: copyBtn, copyOff: copyOff, selectWords: selectWords,
    address: function (part) { if (state.view !== 'sample') return; var to = String(window.location.href).split('#')[0] + SAMPLE_HASH + part; if (String(window.location.href) !== to) { try { window.history.pushState(null, '', to); } catch (e) { /* stays */ } } },
    saveFile: saveFile, mathText: mathText, printSheet: printSheet, printReteach: function (rows) { var sheet = rtSheet(rows); if (state.view === 'sample') sheet.insertBefore(h('p', { class: 'tp-sheet-note', text: window.StepCheckTeacherPlan.words.SAMPLE }), sheet.children[1]); printSheet(sheet, RT_SHEET); }, reteach: RTD, skillList: skillList, TD: TD, leave: leaveSample
  }) : null;
  function openSample(pressed) {
    gen++;
    state.view = 'sample'; state.loading = false; state.error = '';
    CP.open(window.StepCheckTeacherProgress.unpack(SAMPLE.packed), SAMPLE.map, { sample: true, rules: window.StepCheckTeacherRules, lessons: SAMPLE.actions });
    if (!pressed) CP.show(String(window.location.hash).slice(SAMPLE_HASH.length));
    if (pressed) rtAddress(String(window.location.href).split('#')[0] + SAMPLE_HASH);
    render();
    if (pressed) { window.scrollTo(0, 0); focus('tp-title'); announce('The sample class is open.'); }
  }
  function leaveSample() {
    CP.close();
    state.view = 'signin';
    rtAddress(String(window.location.href).split('#')[0]);
    render(); window.scrollTo(0, 0); focus('btn-sample'); announce('The sample class is closed.');
  }

  // ---------------------------------------------------------------- the class plan of a real class (step T5)
  // Only when the class's server says its record by class number is on (server/study.js). The rows come with the teacher
  // key in the header and stay in this tab. Names are typed or pasted here each visit and never leave it. The address never
  // holds a number or a name.
  var ST = { rec: null, names: {}, text: '', error: '' };
  function stClear() { ST.rec = null; ST.names = {}; ST.text = ''; ST.error = ''; }
  function stPlace(main) {
    if (!CP || !state.data || state.data.study !== true) return;
    var sec = panel('st-title', 'Your class plan');
    sec.id = 'st';
    sec.appendChild(h('p', { text: 'A plan for the week, three groups, and each student’s progress, by class number.' }));
    sec.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--primary', id: 'btn-plan', onclick: function () { stLoad('tp-title', 'The class plan is open.'); } }, 'Open the class plan')));
    if (ST.error) sec.appendChild(h('p', { class: 'field-error', role: 'alert', id: 'st-error', text: ST.error }));
    main.appendChild(sec);
  }
  function stRecord() {
    var r = ST.rec, nums = {};
    r.students.forEach(function (s) { nums[s.num] = true; });
    Object.keys(ST.names).forEach(function (n) { nums[n] = true; });
    return { today: r.today, students: Object.keys(nums).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { return ST.names[n] ? { num: n, name: ST.names[n] } : { num: n }; }), rows: r.rows, checkins: r.checkins };
  }
  function stOpts() {
    return { rules: window.StepCheckTeacherRules, tools: { code: state.code, keep: ST.rec.keep || { days: 30 }, rosterText: function () { return ST.text; }, typed: function (text) { ST.text = text; }, error: function () { return ST.error; }, back: stBack, reload: stLoad,
      checkinLink: function (asks) { return !asks.length ? '' : studentBase() + '?class=' + state.code + '&checkin=' + asks.map(function (a) { return a.skill + '.' + a.n; }).join(','); },
      days: function (num) { var d = {}; ST.rec.rows.concat(ST.rec.checkins).forEach(function (r) { if (r.num === num) d[r.day] = true; }); return Object.keys(d).sort().reverse(); },
      // everything kept for one number, for a parent who asks: the decision paper's "one student's rows on request"
      rows: function (num) {
        function mine(r) { return r.num === num; }
        return [['Day', 'Number', 'Kind', 'Problem', 'Skill', 'First check right', 'Check', 'Deepest hint', 'Help used', 'Mistakes', 'Finished', 'Right']].concat(ST.rec.rows.filter(mine).map(function (r) {
          return [r.day, num, 'practice', r.problem, r.skill, r.firstCheckRight ? 'yes' : 'no', r.attempt, r.hintTop, r.assisted ? 'yes' : 'no', (r.mistakes || []).join(' '), r.outcome ? r.path || 'yes' : 'no', ''];
        }), ST.rec.checkins.filter(mine).map(function (c) { return [c.day, num, 'check-in', '', c.skill, '', '', '', '', '', '', c.right ? 'yes' : 'no']; }));
      },
      names: stNames,
      remove: function (num, day) { stDo('DELETE', '/' + num + (day ? '/' + day : ''), undefined, 'Deleted.'); },
      move: function (day, from, to) { stDo('POST', '/move', { day: day, from: from, to: to }, 'Moved to number ' + to + '.'); } } };
  }
  function stNames(text) {
    var out = {}, bad = 0, n = 0;
    String(text).split(/\r?\n/).forEach(function (line) {
      if (!line.trim()) return;
      var m = /^\s*"?(\d{1,2})"?\s*[,;\t .]\s*"?([^"]+?)"?\s*$/.exec(line), k = m ? Number(m[1]) : 0;
      if (!(k >= 1 && k <= 40) || out[k]) { bad++; return; }
      out[k] = m[2].trim().slice(0, 40); n++;
    });
    ST.names = out; ST.text = String(text);
    CP.again(stRecord(), SAMPLE.map, stOpts());
    render();
    if ($('tr')) $('tr').open = true;
    var said = plural(n, 'name is', 'names are') + ' in use.' + (bad ? ' ' + plural(bad, 'line', 'lines') + ' did not start with a new number from 1 to 40, so ' + (bad === 1 ? 'it was' : 'they were') + ' left out.' : '');
    setText($('tr-said'), said); focus('tr-use'); announce(said);
  }
  function stLoad(focusId, words) {
    var g = gen;
    ST.error = '';
    api('GET', '/api/study/' + state.code, state.key).then(function (r) {
      if (g !== gen) return;
      var ok = r.status === 200 && window.StepCheckTeacherProgress.check({ today: r.body.today, students: r.body.students, rows: r.body.rows, checkins: r.body.checkins }, SAMPLE.map) === '';
      if (!ok) { stTrouble(r.status === 429 ? 'Too many requests. Wait a minute, then try again.' : 'The record didn’t load. Try again in a moment.'); return; }
      ST.rec = r.body;
      if (state.view === 'plan') CP.again(stRecord(), SAMPLE.map, stOpts());
      else { state.view = 'plan'; CP.open(stRecord(), SAMPLE.map, stOpts()); window.scrollTo(0, 0); }
      render(); focus($(focusId) ? focusId : 'tp-title'); announce(words);
    });
  }
  function stTrouble(words) {
    ST.error = words; render(); focus(state.view === 'plan' ? 'tp-again' : 'btn-plan'); announce(words);
  }
  function stDo(method, path, body, words) {
    var g = gen;
    api(method, '/api/study/' + state.code + path, state.key, body).then(function (r) {
      if (g !== gen) return;
      if (r.status === 200) stLoad('tf-num', words); else stTrouble('The server didn’t say that this was done. Press Refresh to see the record as it is now.');
    });
  }
  function stBack() { gen++; ST.error = ''; CP.close();   // (an answer still on its way does not open the plan again)
    state.view = 'dashboard'; render(); window.scrollTo(0, 0); focus('btn-plan'); load(false); }

  // ---------------------------------------------------------------- "Sign in to your class"
  // One panel, built once and moved into place on every render (render() clears #t-main), so what the teacher typed and
  // the focus stay through a redraw. A <form> for Enter, with no action, no method and no name on any field: nothing it
  // holds can ever go into an address. The fields are emptied once the sign-in worked, and the key goes nowhere but the
  // Authorization header of the check and the page's memory.
  var si = { node: null, busy: false };
  var SI_BAD = 'That class code and teacher key don’t go together. Check both and try again.';
  function siKeyOf(s) { return String(s || '').replace(/\s+/g, ''); }
  function siBuild() {
    var sec = panel('signin-title', 'Sign in to your class');
    sec.id = 'signin';
    sec.appendChild(h('p', { class: 't-sub', text: 'Type the class code and the teacher key you saved when you made the class. New here? Start with “Make a new class”.' }));
    var code = h('input', { type: 'text', id: 'si-code', class: 't-si-input t-si-code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '12', 'aria-describedby': 'si-code-note si-msg' });
    var key = h('input', { type: 'password', id: 'si-key', class: 't-si-input t-si-key', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'si-key-note si-msg' });
    // "Show": the key in plain letters while the teacher checks what was typed; the words say what a press does
    var show = h('button', { type: 'button', class: 'btn btn--ghost t-si-show', id: 'si-show', 'aria-controls': 'si-key', 'aria-label': 'Show the key' }, 'Show');
    show.addEventListener('click', function () {
      var shown = key.type === 'password';
      key.type = shown ? 'text' : 'password';
      show.textContent = shown ? 'Hide' : 'Show';
      show.setAttribute('aria-label', shown ? 'Hide the key' : 'Show the key');
    });
    var go = h('button', { type: 'submit', class: 'btn btn--primary', id: 'si-go' }, 'Sign in');
    var form = h('form', { class: 't-signin', id: 'si-form', novalidate: true, autocomplete: 'off' },
      h('div', { class: 't-field' }, h('label', { for: 'si-code', text: 'Class code' }), code,
        h('p', { class: 'field-note', id: 'si-code-note', text: '6 letters and numbers, like K7M2QX.' })),
      h('div', { class: 't-field' }, h('label', { for: 'si-key', text: 'Teacher key' }), h('div', { class: 'custom-row t-si-row' }, key, show),
        h('p', { class: 'field-note', id: 'si-key-note', text: 'Capital and small letters count. Spaces don’t matter.' })),
      h('p', { class: 'field-error t-si-msg', id: 'si-msg', role: 'alert' }),
      h('div', { class: 'check-row' }, go));
    form.addEventListener('submit', function (e) { e.preventDefault(); signIn(); });
    [code, key].forEach(function (el) { el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) siSay(''); }); });
    sec.appendChild(form);
    sec.appendChild(h('p', { class: 'field-note', text: 'Lost the key? It can’t be shown again: make a new class, and delete the old one from its dashboard if you still can.' }));
    return sec;
  }
  function siPlace(parent) {
    if (!si.node) si.node = siBuild();
    parent.appendChild(si.node);
  }
  // the one line under the fields (empty: none); a line about the code and key together marks both fields, never one
  function siSay(text, mark) {
    var msg = si.node && si.node.querySelector('#si-msg');
    if (msg) { msg.textContent = ''; if (text) setTimeout(function () { msg.textContent = text; }, 50); }
    ['si-code', 'si-key'].forEach(function (id) {
      var el = si.node && si.node.querySelector('#' + id);
      if (!el) return;
      if (mark === 'both' || mark === id) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    });
  }
  function siBusy(on) {
    si.busy = on;
    var go = si.node && si.node.querySelector('#si-go');
    if (go) { go.disabled = on; go.textContent = on ? 'Signing in…' : 'Sign in'; }
  }
  // empties both fields and hides the key again (after a sign-in, and on Sign out)
  function siReset() {
    if (!si.node) return;
    var code = si.node.querySelector('#si-code'), key = si.node.querySelector('#si-key'), show = si.node.querySelector('#si-show');
    code.value = ''; key.value = ''; key.type = 'password';
    show.textContent = 'Show'; show.setAttribute('aria-label', 'Show the key');
    siSay('');
  }
  function waitWords(secs) {
    var min = Math.max(1, Math.ceil((secs || 60) / 60));
    return 'Too many tries. Wait ' + (min === 1 ? 'a minute' : min + ' minutes') + ' and try again.';
  }
  function signIn() {
    if (si.busy) return;
    var codeIn = si.node.querySelector('#si-code'), keyIn = si.node.querySelector('#si-key');
    var code = String(codeIn.value || '').toUpperCase().replace(/[^0-9A-Z]/g, ''), key = siKeyOf(keyIn.value);
    if (!code || !key) {
      siSay(!code && !key ? 'Type your class code and your teacher key.' : !code ? 'Type your class code.' : 'Type your teacher key.', !code && !key ? 'both' : !code ? 'si-code' : 'si-key');
      (code ? keyIn : codeIn).focus();
      return;
    }
    // a code or key that can't be one gets the same line as a wrong one, with no request
    if (!CLASS_CODE.test(code) || !/^[A-Za-z0-9_-]{8,128}$/.test(key)) { siSay(SI_BAD, 'both'); codeIn.focus(); return; }
    siSay('');
    siBusy(true);
    var g = ++gen;
    api('GET', '/api/class/' + code + '/totals', key).then(function (r) {
      siBusy(false);
      if (g !== gen) return;   // the page moved on meanwhile (a new class made, a private link opened): this answer is dropped
      if (r.status === 200 && r.body.periods) {
        siReset();
        openClass(code, key, 'memory', r.body);
        focus('t-title');
        announce('Signed in to class ' + code.split('').join(' ') + '.');
        return;
      }
      if (r.status === 403 || r.status === 404) { siSay(SI_BAD, 'both'); codeIn.focus(); return; }
      siSay(r.status === 429 ? waitWords(r.retry) : 'The server didn’t answer. Check your connection and try again.');
      $('si-go').focus();
    });
  }
  // the dashboard of a class whose key the page holds in memory (a typed sign-in, "Open my dashboard"): the address is
  // left as it is, so the key is never in it; with the totals the sign-in already has, no second request
  function openClass(code, key, via, data) {
    gen++; stClear();
    state.view = 'dashboard'; state.via = via; state.code = code; state.key = key; state.set = []; state.opts = {};
    state.made = null; state.error = ''; state.confirm = false; state.deleteError = ''; state.answersOpen = false; state.warm = null;
    state.period = 'today'; state.paused = false; state.fails = 0; state.timedError = false; state.loading = false; state.timed = false;
    state.pick = { unit: '', skill: '', ticks: {}, es: false, large: false, example: false, from: 1 };
    if (data) { state.data = data; state.updated = new Date(); state.keyOk = true; render(); }
    else { state.data = null; state.updated = null; state.keyOk = false; render(); load(false); }
  }
  // Sign out: the code, the key, the totals and the class's set leave the page's memory, the # part (the private link's
  // code and key) leaves the address without a new history entry, and the sign-in screen comes back
  function signOut() {
    gen++; stClear(); if (CP) CP.close();
    state.view = 'signin'; state.via = ''; state.code = ''; state.key = ''; state.set = []; state.opts = {}; state.made = null;
    state.data = null; state.error = ''; state.confirm = false; state.deleteError = ''; state.keyOk = false; state.answersOpen = false;
    state.warm = null; state.period = 'today'; state.paused = false; state.fails = 0; state.updated = null; state.timedError = false;
    state.loading = false; state.timed = false;
    state.pick = { unit: '', skill: '', ticks: {}, es: false, large: false, example: false, from: 1 };
    if (String(window.location.href).indexOf('#') >= 0) rtAddress(String(window.location.href).split('#')[0]);
    siReset();
    ccClear();   // a student's card on screen goes too
    render();
    focus('signin-title');
    announce('Signed out. The class code and key are gone from this page.');
  }

  // The new class: its code and teacher key once, with Copy and Print; the class code again, large, with the student link;
  // the private link as an optional extra ("Copy my private sign-in link": it holds the key, and the words say so); "Open
  // my dashboard" signs in from memory (the key stays out of the address). The one filled button is the thing to do next
  // (the review's fix): "Copy the code and key" until they are copied, then "Open my dashboard", which can be pressed at
  // any time (a teacher who printed the sheet or wrote the key down goes on without copying).
  function keyGroups(key) { return String(key || '').replace(/(.{4})(?=.)/g, '$1 '); }
  function appUrl() {
    var here = String(window.location.href).split(/[?#]/)[0];
    return /teacher\.html$/i.test(here) ? here : window.location.origin + '/teacher';
  }
  function renderMade(main) {
    var m = state.made;
    var sec = panel('made-title', 'Your new class');
    var copyMsg = h('p', { class: 'field-note', id: 'made-copy-msg', role: 'status' });
    var cred = h('dl', { class: 't-cred', id: 'made-cred' },
      h('div', { class: 't-cred__row' }, h('dt', { text: 'Class code' }), h('dd', { class: 't-code', id: 'made-code', text: m.code })),
      h('div', { class: 't-cred__row' }, h('dt', { text: 'Teacher key' }), h('dd', { class: 't-key', id: 'made-key', text: keyGroups(m.key) })));
    sec.appendChild(h('div', { class: 't-keep t-box', role: 'group', 'aria-labelledby': 't-made-only' },
      h('h3', { id: 't-made-only', text: 'Only for you: how you sign in' }),
      cred,
      h('p', { class: 't-save', id: 'made-save' }, h('strong', { text: 'Save these.' }), ' You need them to sign in. We can’t show the key again.'),
      h('p', { class: 'field-note', text: 'Capital and small letters in the key count. The spaces are only there to make it easier to read.' }),
      h('div', { class: 'check-row' },
        h('button', { type: 'button', class: 'btn', id: 'made-copy', onclick: function () { copyCred(m, copyMsg); } }, 'Copy the code and key'),
        h('button', { type: 'button', class: 'btn btn--ghost', id: 'made-print', onclick: function () { printCred(m); } }, 'Print')),
      copyMsg,
      copyField('private-link', 'Your private sign-in link (optional)', appUrl() + dashboardHash(m.code, m.key),
        'This link has your teacher key in it: anyone who has it can see your class totals and delete the class. Save this link now only if you want to sign in with one click, and keep it private.',
        'Copy my private sign-in link')));
    sec.appendChild(h('div', { class: 't-box t-box--students', role: 'group', 'aria-labelledby': 't-made-students' }, h('h3', { id: 't-made-students', text: 'For students' }),
      h('div', { class: 't-join' },
        h('div', { class: 't-join__code' }, h('p', { class: 't-join__label', text: 'Class code' }), h('p', { class: 't-code t-code--band', id: 'made-code-students', text: m.code })),
        joinWay(m.code, false)),
      h('p', { class: 'field-note', text: 'Students can also press “Join a class” on the student app and type the code. At home they can use the app without it.' }), warningEl()));
    sec.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn', id: 'open-dashboard', onclick: function () {
      openClass(m.code, m.key, 'memory', null);
      focus('t-title');
    } }, 'Open my dashboard')));
    main.appendChild(sec);
    madeNext();
  }
  // which of the two buttons is filled; changed in place, so the focus and the line that says "Copied" stay
  function madeNext() {
    var done = !!(state.made && state.made.copied);
    [['made-copy', !done], ['open-dashboard', done]].forEach(function (x) {
      var b = $(x[0]);
      if (b) { b.classList.toggle('btn--primary', x[1]); b.classList.toggle('btn--ghost', !x[1]); }
    });
  }
  function credText(m) {
    return 'Algebra Step Checker · Teacher app\nSign in at: ' + appUrl() + '\nClass code: ' + m.code + '\nTeacher key: ' + m.key + '\nStudents join at: ' + studentLink(m.code);
  }
  // Copy: the code, the key (as it is, no spaces) and where to sign in; where the browser does not copy, the page says so
  // and the two lines on screen are selected for Ctrl+C
  function copyCred(m, msg) {
    toClipboard(credText(m), function (copied) {
      if (copied) { m.copied = true; madeNext(); } else if ($('made-cred')) selectWords($('made-cred'));
      msg.textContent = '';
      setTimeout(function () {
        msg.textContent = copied ? 'Copied the code and key. Keep them somewhere private.' :
          'This browser did not copy them. The code and key are selected: press Ctrl+C or Command+C. You can also print them, or write them down.';
      }, 50);
    });
  }
  // Print: a sheet with where to sign in, the code and the key (and the student link), printed from the made screen,
  // whose address has no # part; the title is the sheet's while it prints
  function printCred(m) {
    var box = $('t-print'), title = document.title;
    clear(box);
    box.appendChild(h('h2', { text: 'Teacher app sign-in' }));
    box.appendChild(h('p', { text: 'Sign in at ' + appUrl() }));
    box.appendChild(h('dl', { class: 't-cred' },
      h('div', { class: 't-cred__row' }, h('dt', { text: 'Class code' }), h('dd', { class: 't-code', text: m.code })),
      h('div', { class: 't-cred__row' }, h('dt', { text: 'Teacher key' }), h('dd', { class: 't-key', text: keyGroups(m.key) }))));
    box.appendChild(h('p', { text: 'Capital and small letters in the key count. Keep this sheet private: anyone with the key can see the class totals and delete the class.' }));
    box.appendChild(h('p', { text: 'Students join with the class code, or at ' + studentLink(m.code) }));
    box.hidden = false;
    document.body.classList.add('t-printing');
    document.title = 'Teacher app sign-in · Algebra Step Checker';
    var done = function () { document.body.classList.remove('t-printing'); box.hidden = true; clear(box); document.title = title; };
    try { window.print(); } catch (e) { /* no print here */ }
    setTimeout(done, 0);
  }

  function renderProblem(main) {
    var gone = state.error === 'gone', bad = state.error === 'bad-link';
    var sec = panel('problem-title', gone ? 'This class doesn’t exist anymore' : bad ? 'This dashboard link isn’t complete' : 'The server didn’t answer');
    sec.appendChild(h('p', {
      text: gone ? 'It may have been deleted, or 30 days passed with no practice. You can make a new class.' :
        bad ? 'Copy the whole link, including everything after the #, and open it again. Or sign in with your class code and teacher key.' :
          state.error === 'busy' ? 'Too many requests. Wait a minute and try again.' : 'Check your connection and try again.'
    }));
    sec.appendChild(h('div', { class: 'check-row' }, gone || bad ?
      h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-back-signin', onclick: signOut }, 'Back to sign-in') :
      h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-retry', onclick: function () { load(false); } }, 'Try again')));
    main.appendChild(sec);
    ccPlace(main);
    lkPlace(main);
  }

  // ("updates by itself" is about the screen: it stays off a printed page, which keeps the time)
  function updatedParts() {
    if (state.timedError) return ['Not updated since ' + clock(state.updated) + '. ', 'Trying again soon.'];
    return state.updated ? ['Updated ' + clock(state.updated), state.paused ? ' · updates paused' : ' · updates by itself'] : ['', ''];
  }
  function updatedEl() {
    var w = updatedParts();
    return h('span', { class: 't-updated', id: 't-updated' }, h('span', { text: w[0] }), h('span', { class: 't-noprint', text: w[1] }));
  }
  function updatedSet() {
    var el = $('t-updated'), w = updatedParts();
    if (el) { setText(el.firstChild, w[0]); setText(el.lastChild, w[1]); }
  }
  // ---------------------------------------------------------------- the dashboard ("Trail", step R9)
  // One compact band on top: the class code large, the students' link with the screen's one filled button ("Copy
  // link"), then the days to show. With nothing counted for those days the band leads with that, in words, over the
  // code and the link. The totals are one full-width row under the band in every state. Then, in the page's order:
  // "Read a card code" (right under the totals), the tables of the days shown (mistakes, the problems, how students
  // finished) and "Plan the next class" (always there: what to reteach, from the last 7 days, and the warm-up link,
  // from the last practice day). On a wide screen the tables are the left column and the two tools the right one
  // (src/teacher.css .t-cols), so "Plan the next class" is beside the tables there and after them on a phone. "Links for
  // students", how the totals are counted and "Delete all class data" follow, and what is kept and who should see this
  // screen is at the foot.
  // (the review's fix) What is kept and who should see the screen, once, at the foot of the dashboard, in place of the
  // footer's line (heads()): no names are kept, and a small group's numbers can still point to one student. A short
  // reminder is in the band beside "Updated …" (metaRow).
  function boardNote() {
    // (a typed sign-in leaves the key out of the address, so only the private link's dashboard says the address is private)
    return h('p', { class: 'field-note t-board t-noprint', id: 't-board', text: 'This page is for your screen, not the board. No names, accounts or student work are kept, but in a small group the numbers can point to one student' +
      (state.via === 'link' ? ', and the address is your private link.' : '. Sign out when you leave this computer.') });
  }
  // The class code at the size of the totals and the link in large letters, to read from the back of the room. The link is
  // plain words that wrap at a dot or a slash, the "?class=CODE" part kept whole, so all of it shows at any width; "Copy
  // link" copies it.
  // (joinWay: the link's half, on the dashboard's band and on the new class's screen; filled: the band's "Copy link")
  function joinWay(code, filled) {
    var url = studentLink(code), at = url.indexOf('?');
    var words = h('p', { class: 't-join__link', id: 'student-link' });
    url.slice(0, at).split(/([.\/:]+)/).forEach(function (part) { if (part) { words.appendChild(document.createTextNode(part)); if (/^[.\/:]/.test(part)) words.appendChild(h('wbr')); } });
    words.appendChild(h('span', { class: 't-join__end', text: url.slice(at) }));
    return h('div', { class: 't-join__way', role: 'group', 'aria-labelledby': 't-link-label' }, h('p', { class: 't-join__label', id: 't-link-label', text: 'Students join with the code or this link' }),
      h('div', { class: 't-join__row' }, words, copyBtn('student-link', 'Copy link', filled, function () { return url; }, function () { if ($('student-link')) selectWords($('student-link')); })),
      copyOff('student-link'));
  }
  function joinRow() {
    return h('div', { class: 't-join t-noprint', id: 't-join' },
      h('div', { class: 't-join__code' }, h('p', { class: 't-join__label', id: 't-code-label', text: 'Class code' }),
        h('p', { class: 't-code t-code--band', id: 't-class-code', text: state.code })),
      joinWay(state.code, true));
  }
  // a choice of days; the last practice day's date is a part of its own, so a phone sets it on a second line
  function dayWord(p) {
    var date = p[0] === 'yesterday' && state.data && state.data.yesterdayDay ? dayWords(state.data.yesterdayDay) : '';
    return h('span', { class: 't-day' }, h('span', { class: 't-day__name', text: p[1] }), date ? [h('span', { class: 't-day__sep', text: ', ' }), h('span', { class: 't-day__date', text: date })] : null);
  }
  function periodRow() {
    return h('div', { class: 't-filter', role: 'group', 'aria-label': 'Time period' },
      h('div', { class: 't-days' }, PERIODS.map(function (p) {
        return h('button', {
          type: 'button', class: 'tab', id: 'period-' + p[0], 'aria-pressed': state.period === p[0] ? 'true' : 'false',
          onclick: function () { state.period = p[0]; render(); announce('Showing ' + periodName(p[0]) + '.'); }
        }, dayWord(p));
      })),
      h('div', { class: 't-tools' },
        h('button', { type: 'button', class: 'btn btn--quiet', id: 'btn-refresh', onclick: function () { load(false); } }, state.loading && !state.timed ? 'Refreshing…' : 'Refresh'),
        // (the label says what a press does: "Resume updates" while paused; no aria-pressed, so the name and state never disagree)
        h('button', { type: 'button', class: 'btn btn--quiet', id: 'btn-pause', onclick: function () {
          state.paused = !state.paused; render(); announce(state.paused ? 'Updates paused.' : 'Updates on.');
        } }, state.paused ? 'Resume updates' : 'Pause updates')),
      h('div', { class: 't-meta' }, updatedEl(), h('span', { class: 't-screen-note t-noprint', id: 't-screen-note', text: 'For your screen, not the board.' })));
  }
  // "Plan the next class": always on the dashboard, each part saying which days it reads
  function planSection() {
    var sec = h('section', { class: 't-plan', id: 't-plan', 'aria-labelledby': 'plan-title' },
      h('h2', { class: 't-group-title', id: 'plan-title', tabindex: '-1' }, 'Plan the next class'));
    if (rtOn()) sec.appendChild(rtBox(state.data.periods[rtPeriod()] || { finished: {}, unfinished: {}, mistakes: {} }));
    sec.appendChild(warmBox());
    return sec;
  }
  function renderDashboard(main) {
    if (state.error && (state.error === 'gone' || state.error === 'bad-link' || !state.data)) { renderProblem(main); return; }
    var sums = state.data ? state.data.periods[state.period] || { finished: {}, unfinished: {}, mistakes: {} } : null;
    var done = sums ? total(sums.finished) : 0, open = sums ? total(sums.unfinished) : 0, attempts = done + open;
    var live = state.period === 'today';
    var emptyNow = !!sums && !attempts && !total(sums.mistakes) && !(state.period === 'today' && state.set.length);
    // (t-noprint on the join row: the forms and controls stay off a printed page, so Ctrl+P prints the totals and tables)
    var band = h('section', { class: 'panel t-band', id: 't-band', 'aria-label': 'Class ' + state.code.split('').join(' ') + ': how students join, and the days shown' });
    if (emptyNow) {
      // the last practice day with no day before today to show: said plainly, not "in the last day with practice before today"
      var noDay = state.period === 'yesterday' && !(state.data && state.data.yesterdayDay);
      band.appendChild(h('div', { class: 't-lead', id: 't-lead' },
        h('h2', { class: 'step-title', id: 'empty-title', tabindex: '-1' }, noDay ? 'No earlier practice day yet' : 'No practice counted ' + inPeriod(state.period) + ' yet'),
        h('p', { id: 'empty-words', class: 't-noprint', text: noDay ? 'This view shows the most recent day before today when students who joined with code ' + state.code + ' checked their work. It fills in after a day of practice.' :
          'Totals appear here after students who joined with code ' + state.code + ' check their work. Share the code or the link.' })));
    }
    band.appendChild(joinRow());
    var warn = warningEl();
    if (warn) { warn.classList.add('t-noprint'); band.appendChild(warn); }
    band.appendChild(periodRow());
    main.appendChild(band);
    if (state.error && !state.timedError) main.appendChild(h('p', { class: 'field-error', role: 'alert', text: state.error === 'busy' ? 'Too many requests. Wait a minute and refresh.' : 'The server didn’t answer, so these totals may be old. Try Refresh.' }));
    if (!state.data) { main.appendChild(h('p', { class: 't-empty', text: 'Loading the totals…' })); ccPlace(main); lkPlace(main); main.appendChild(boardNote()); return; }

    stPlace(main);
    var body = h('div', { class: 't-body' + (state.loading && !state.timed ? ' is-loading' : ''), id: 't-body' });
    body.appendChild(h('div', { class: 't-tiles', id: 't-tiles', role: 'group', 'aria-label': 'Totals, ' + periodName(state.period) },
      tile('Problems finished', done),
      tile(live ? 'Not finished yet' : 'Started, not finished', open),
      tile(live ? 'Finished so far' : 'Share finished', pct(done, attempts), attempts ? 'of ' + attempts + ' problems started' : null)));
    var cols = h('div', { class: 't-cols' + (emptyNow ? ' t-cols--empty' : ''), id: 't-cols' });
    ccPlace(cols);                       // "Read a card code" (ideas step 6): right under the totals
    if (!emptyNow) {
      var data = h('div', { class: 't-data', id: 't-data' });
      var mis = panel('mistakes-title', 'Mistakes that came up most', 'Number of problems where each mistake type came up at least once.');
      mis.classList.add('t-mis');
      mis.appendChild(mistakesTable(sums, attempts));
      data.appendChild(mis);
      var pro = panel('problems-title', 'Problems', (state.period === 'today' || state.period === 'yesterday') && state.set.length ? 'Your set first, in its order, then anything else students worked on.' : 'Problems students started, with the ones left unfinished most often first.');
      pro.id = 't-problems-panel';
      pro.appendChild(problemsTable(sums));
      if (attempts) pro.appendChild(h('div', { class: 'check-row t-noprint' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-csv', onclick: function () { csvSave(sums); } }, 'Download these totals (CSV)')));
      data.appendChild(pro);
      var pp = pathsPanel(sums, done);   // trial step 6: last, so the problems are under the mistakes (the review's fix)
      if (pp) data.appendChild(pp);
      cols.appendChild(data);
    }
    cols.appendChild(planSection());     // "Plan the next class": always there; beside the tables on a wide screen, after them on a narrow one
    body.appendChild(cols);
    main.appendChild(body);

    var more = moreTools(main);
    more.classList.add('t-noprint');
    linksGroup(more, state.code);

    var how = h('details', { class: 'panel t-fold t-how t-noprint', id: 't-how', open: state.howOpen, ontoggle: function () { state.howOpen = how.open; } },
      h('summary', { text: 'How these totals are counted' }),
      h('ul', { class: 't-facts' },
        h('li', { text: 'A problem counts as finished when every step checks out and the answer is reached.' }),
        h('li', { text: 'It counts as not finished from the student’s first check of it. If the student finishes it later, it moves to finished. A student who leaves the class after checking stays as not finished.' }),
        h('li', { text: 'Each mistake type counts once per problem. Mistakes in the sample work aren’t counted. A problem’s top mistake shows only when it came up ' + ((state.data && state.data.slipMin) || 3) + ' or more times in that period; “Other or unclear” never does.' }),
        h('li', { text: 'Today and the last practice day are the school’s days. The last practice day is the last day with practice before today, so on a Monday it is the Friday. A count can move the next morning: a problem finished this morning leaves that day’s “not finished”.' }),
        h('li', { text: '“How students finished” counts the finished problems the app could tell about: right the first time, a mistake fixed alone, with a hint or an example, after the full solution, or the answer with no steps. The trial’s main number is its last line: of the problems with a mistake or help, how many the student fixed alone.' }),
        h('li', { text: '“Plan the next class” is always on this page. “What to reteach tomorrow” reads the last 7 days: the mistake types that came up most, from the same counts, with “Other or unclear” left out. The warm-up link reads the last practice day.' }),
        h('li', { text: 'Only students who joined with your code are counted. Anyone with the code can join, so treat the totals as a guide, not a grade.' }),
        h('li', { text: 'If only one student practiced, these totals are that student’s. Keep this link inside your school.' })));
    more.appendChild(how);

    var del = panel('delete-title', 'Delete all class data');
    del.classList.add('t-danger', 't-noprint');
    del.appendChild(h('p', { text: 'Deletes class ' + state.code + ' and every total now. Students using the code stop being counted. This can’t be undone.' }));
    // (step R9: Cancel comes first and has the focus. The question appears where the first button was, so the second
    // click of a double click could land on "Yes, delete everything": a click that is the second of a double click
    // (its detail is 2 or more) deletes nothing. One click, or Enter or Space, does.)
    del.appendChild(state.confirm ?
      h('div', { class: 'check-row', role: 'group', 'aria-label': 'Delete class ' + state.code + '?' },
        h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-delete-no', onclick: function () { state.confirm = false; render(); focus('btn-delete'); } }, 'Cancel'),
        h('button', { type: 'button', class: 'btn t-btn-danger', id: 'btn-delete-yes', onclick: function (e) { if (e && e.detail > 1) return; deleteAll(); } }, 'Yes, delete everything')) :
      h('div', { class: 'check-row' },
        h('button', { type: 'button', class: 'btn t-btn-outline', id: 'btn-delete', onclick: function () { state.confirm = true; state.deleteError = ''; render(); focus('btn-delete-no'); } }, 'Delete all class data')));
    if (state.deleteError) del.appendChild(h('p', { class: 'field-error', role: 'alert', text: state.deleteError }));
    more.appendChild(del);
    main.appendChild(boardNote());
  }

  function renderDeleted(main) {
    var sec = panel('deleted-title', 'Class ' + state.deleted + ' is deleted');
    sec.appendChild(h('p', { text: 'The class code and all its totals are gone from the server. Students using the code are no longer counted.' }));
    sec.appendChild(h('div', { class: 'check-row' }, h('button', { type: 'button', class: 'btn btn--ghost', id: 'btn-back-signin', onclick: function () {
      state.view = 'signin'; render(); focus('make-title');
    } }, 'Make a new class or sign in')));
    main.appendChild(sec);
    ccPlace(main);
    lkPlace(main);
  }

  function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }
  // The Teacher app's header: its name, or on a class's dashboard the class ("Class K7M2QX") with Sign out beside the
  // student app's link; the line under the name says where students go (the student page beside this one)
  function heads() {
    var dash = state.view === 'dashboard', plan = state.view === 'sample' || state.view === 'plan';
    setText($('t-title'), dash ? 'Class ' + state.code : plan ? CP.title() : 'Teacher app');
    setText($('t-lede'), dash ? 'Totals for the whole class. No names, accounts or student work.' :
      state.view === 'made' ? 'Your new class is ready. Save its code and key before you leave this screen.' :
        'Sign in to see how your class is doing. No names or student work are collected.');
    // ("Trail", step R9) on a class's dashboard the two lines about the app step aside (the footer's line says what is
    // kept), so the class's band is the first thing under the bar; the bar then says "Teacher app" beside the class
    var page = $('t-page'), intro = $('t-intro');
    if (page) page.classList.toggle('is-dash', dash);
    if (intro && intro.hidden !== (dash || plan)) intro.hidden = dash || plan;
    var out = $('t-signout');
    if (out) out.hidden = !dash && state.view !== 'plan';
    var base = studentBase(), url = $('t-student-url'), app = $('t-student-app');
    if (url && url.getAttribute('href') !== base) { url.setAttribute('href', base); url.textContent = base; }
    if (app && app.getAttribute('href') !== base) app.setAttribute('href', base);
    // (the review's fix) the dashboard's own foot note says what is kept, so the footer's line steps aside there; on paper
    // the page is named "Class totals" with the day, never the class code (src/teacher.css, print)
    var line = $('t-foot-line'), paper = $('t-paper-title');
    if (line && line.hidden !== dash) line.hidden = dash;
    setText(paper, dash ? 'Class totals' + (state.data && state.data.today ? ' · ' + dayWords(state.data.today) : '') : '');
    var title = (dash ? 'Class ' + state.code + ' · ' : '') + PRINT_TITLE;
    if (document.title !== title) document.title = title;
  }
  function build(main) {
    warnSeq = 0;
    if (state.view === 'made') renderMade(main);
    else if (state.view === 'sample' || state.view === 'plan') CP.render(main);
    else if (state.view === 'dashboard') renderDashboard(main);
    else if (state.view === 'deleted') renderDeleted(main);
    else renderSignin(main);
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
    if (a.getAttribute('data-keep') === '1') return;   // a panel built once (the link maker, the card code reader): as it is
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
  // The panels built once and moved into place (main's link maker and card code reader: what the teacher typed and the
  // focus stay) are never moved by a quiet refresh: the fresh page holds a stand-in with the same id (keepIn), morph
  // leaves the live panel as it is, and a stand-in that landed in the page is swapped for its panel at the end.
  var QUIET = false;
  function keepIn(node) { return QUIET ? h(node.tagName.toLowerCase(), { id: node.id, 'data-keep': 'stand-in' }) : node; }
  function renderQuiet() {
    var fresh = document.createElement('div');
    heads();
    QUIET = true;
    try { build(fresh); } finally { QUIET = false; }
    morphKids($('t-main'), fresh);
    Array.prototype.forEach.call($('t-main').querySelectorAll('[data-keep="stand-in"]'), function (ph) {
      var real = ph.id === 'lk' ? lk.node : ph.id === 'cc-panel' ? cc.node : null;
      if (real) ph.parentNode.replaceChild(real, ph); else ph.parentNode.removeChild(ph);
    });
  }

  // ---------------------------------------------------------------- actions
  function makeClass() {
    gen++;   // a sign-in still on its way never takes the screen that shows the new key once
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
    var g = gen;
    api('GET', '/api/class/' + state.code + '/totals', state.key).then(function (r) {
      if (g !== gen) return;   // signed out (or another class opened) while it was on its way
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
      if (same) updatedSet();   // nothing changed: only the "Updated" time moves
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
    var g = gen;
    api('DELETE', '/api/class/' + state.code, state.key).then(function (r) {
      if (g !== gen) return;
      if ((r.status === 200 && r.body.deleted) || r.status === 404) {
        gen++; stClear();
        state.deleted = state.code;
        state.view = 'deleted'; state.via = ''; state.data = null; state.key = ''; state.code = ''; state.confirm = false; state.keyOk = false;
        if (String(window.location.href).indexOf('#') >= 0) rtAddress(String(window.location.href).split('#')[0]);   // the old link no longer works anyway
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
      gen++; stClear(); state.loading = false; state.timed = false;   // an answer still on its way for another class is dropped
      state.view = 'dashboard'; state.via = 'link'; state.code = link.code; state.key = link.key; state.set = link.set; state.opts = link.opts;
      state.data = null; state.error = ''; state.confirm = false; state.deleteError = ''; state.keyOk = false; state.answersOpen = false; state.warm = null;
      if (link.set.length) {   // the maker starts on the set's skill, ticked
        var sk = skillOf(link.set[0]);
        state.pick.skill = sk; state.pick.ticks = {};
        link.set.forEach(function (id) { if (skillOf(id) === sk) state.pick.ticks[id] = true; });
        TD.units.forEach(function (u) { if (u[2].indexOf(sk) >= 0) state.pick.unit = u[0]; });
      }
      if (CP) CP.close();
      render(); load(false);
    } else if (CP && /^#sample(-|$)/.test(window.location.hash)) {
      if (state.view !== 'sample') openSample(false); else { CP.show(window.location.hash.slice(SAMPLE_HASH.length)); render(); }
    } else if (state.view === 'sample') {   // (Back, or the # part taken out of the address by hand)
      CP.close(); state.view = 'signin'; render();
    } else if ((state.view === 'dashboard' || state.view === 'plan') && state.via === 'link') {
      // the private link left the address: back to the sign-in screen, as Sign out does (a typed sign-in has no link to lose)
      gen++; stClear(); if (CP) CP.close();
      state.view = 'signin'; state.via = ''; state.code = ''; state.key = ''; state.data = null; state.keyOk = false; state.loading = false;
      render();
    } else render();
  }
  window.addEventListener('hashchange', boot);
  if ($('t-signout')) $('t-signout').addEventListener('click', signOut);
  setInterval(tick, REFRESH_MS);
  // back on the tab: one refresh when the numbers are older than the refresh time (K25 §2)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && state.view === 'dashboard' && !state.paused && state.data && !state.confirm &&
      (!state.updated || Date.now() - state.updated.getTime() >= REFRESH_MS)) load(true);
  });
  boot();
}());
