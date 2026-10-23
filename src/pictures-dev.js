/*
 * Algebra Step Checker: the hidden dev page for the visual models (dist/pictures-dev.html, built by build.js).
 * For review only: no page links here, server/index.js doesn't serve it, and it stores and sends nothing.
 * The page's own words are English, like the teacher view. The pictures' labels and text descriptions come
 * from src/strings.js, so ?lang=es (or the "Picture labels" switch) previews them in Spanish.
 *
 * For each expression the page shows the symbol chips, the algebra tiles as written and with the parentheses
 * opened, the shapes with labels, the term groups and one number line per kind of term, each with its text
 * description visible under it. The V2 explore-mode views are there too: the tiles with a zero pair picked,
 * and the term groups before sorting and with one kind sorted. When a picture isn't drawn it shows why, in the
 * student's words and as the reason code. Every picture is laid out for the width its box measures (redrawn
 * when the window is resized), never scaled.
 *
 * In Node, require() returns { matrix, explore }: the named test expressions of test/pictures.js, grouped (that
 * test checks the two lists agree, and test/e2e.js types each one into the page), and explore(T), the
 * explore-mode views a line gets. Plain ES5; the DOM is built with createElement and textContent (never
 * innerHTML).
 */
(function (root, factory) {
  var dev = factory();
  if (typeof module === 'object' && module.exports) module.exports = dev;
  else dev.start(root);
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // the named matrix, in the order of test/pictures.js (id = its group name)
  var MATRIX = [
    { id: 'plain', label: 'Plain terms', items: ['3x + 2', 'x', '−x', '7', '−4', '5 − 8'] },
    { id: 'written forms', label: 'Coefficient 1 and written forms', items: ['1x + 2', 'x + x + x', '−x + 4 − 2x', '2.0x'] },
    { id: 'x squared', label: 'x squared', items: ['x²', '−x²', 'x^2 + 3x − x^2', '−2x² + x − 1', '3x² + 2x + x²'] },
    { id: 'repeated', label: 'Repeated terms', items: ['3x + 2x − 5', '2x − 5x', '3x + 4 + 2x', '−4x + 7 − 2x − 3', '12x', '10 − 9', '12x − 11x'] },
    { id: 'like terms', label: 'Like terms (the V2 practice problems)', items: ['3x + 5 − x + 2', '2x − 5x + 4 − 6', '4x − 2 + x² − x + 3x²'] },
    { id: 'zeros', label: 'Zeros', items: ['x − x', 'x + (−x)', '3 − 3 + x', '0x + 3', '0', '0(x + 1) + x'] },
    { id: 'zero pairs', label: 'Zero pairs and alternating terms', items: ['3 − 3 + 3', 'x − x + x', '1 − 1 + 1 − 1 + 1 − 1', 'x − 2x + 3x − 4x + 5x', '10 + 1 − 1 + 1'] },
    { id: 'double signs', label: 'Double signs', items: ['x − −3', 'x − (−3)', 'x + −3', '−(−3x)', 'x − −3/4x', '5 + −1/2x', 'x − −1/2x + 1'] },
    { id: 'groups', label: 'Parentheses', items: ['(7x + 6) − (x + 2)', '3x − (2x − 5)', '−(x − 3) + 2x', '−(x + 2) + 4', '2(x + 3)',
      '5x − 3(x − 2)', '−3(x − 2)', '(−3)(x − 2)', '3(x − 4) + 2x', '5x² − 3x + 2 − (2x² + x − 7)'] },
    { id: 'other letter', label: 'Another letter', items: ['3n + 2 − n'] },
    { id: 'products', label: 'Products written as one term', items: ['x·x + x', '2x·3'] },
    { id: 'no tiles', label: 'No tiles, other pictures drawn', items: ['13x + 1', '6(2x + 3)', '6(x + 1)', '9x² − 25', '8x + 9x + 7 + 8',
      '0.5x + 1.5x', 'x/2 + 3', '(4x + 6)/2', 'x³ + 2x', '2x + 3y + x', '60x − 3', '200 + x', '4(x + 1)/2', '2(x + 1)/2',
      '4 − (x² + 2x + 3 + x² + 4x + 5 + x² + 6x + 7 + 8x + 9)'] },
    { id: 'refused', label: 'Refused by the engine', items: ['(x + 1)(x + 2)', 'x(x + 3)', '(x + 3)²', '2(3(x + 1) − x)', '√x + 1', 'x/2x',
      'x = 5 or x = −2', 'no solution'] },
    { id: 'equation', label: 'Equations (symbols only in V1)', items: ['3x + 2 = 5x − 4', '2(x + 3) ≤ x − 1'] }
  ];
  var FIRST = '5x − 3(x − 2)';
  var KIND_WORDS = { expr: 'an expression', equation: 'an equation', inequality: 'an inequality' };
  // the second state's caption: "Signs worked out" when the only groups are a minus before a negative (x − −3
  // has no parentheses to open)
  var STATE_WORDS = { written: 'As written', opened: 'Parentheses opened', signs: 'Signs worked out' };

  // The explore-mode views of a line (a terms() result): the first zero pair the tiles could take away (the first
  // kind with a positive and a negative term outside parentheses: its first term and the first one of the other
  // sign), and the terms of the first kind that isn't waiting in parentheses (sorted as one kind).
  // { pair: { a, b } | null, kind: [ids] | null }
  function explore(T) {
    var out = { pair: null, kind: null };
    if (!T || !T.ok || T.kind !== 'expr') return out;
    var side = T.sides[0], terms = {}, groups = {};
    side.terms.forEach(function (t) { terms[t.id] = t; });
    side.groups.forEach(function (g) { groups[g.id] = g; });
    side.likes.forEach(function (L) {
      var free = L.termIds.filter(function (id) { var g = groups[terms[id].group]; return !g || (g.factor.n === g.factor.d && !g.divided); });
      if (!out.kind && free.length) out.kind = free;
      if (out.pair) return;
      var loose = L.termIds.filter(function (id) { return !terms[id].group && terms[id].value.n !== 0; });
      if (!loose.length) return;
      var a = loose[0], neg = terms[a].value.n < 0, b = loose.filter(function (id) { return (terms[id].value.n < 0) !== neg; })[0];
      if (b) out.pair = { a: a, b: b };
    });
    return out;
  }

  function allItems() {
    var out = [];
    MATRIX.forEach(function (g) { g.items.forEach(function (x) { out.push(x); }); });
    return out;
  }

  function start(win) {
    var doc = win.document, S = win.StepCheck, P = win.StepCheckPictures, STR = win.StepCheckStrings;
    var lang = startLang(), current = { list: [], all: false }, lastWidth = 0, renders = 0, resizeTimer = null;
    function $(id) { return doc.getElementById(id); }

    // labels in the language of ?lang=, else the browser's (like the student page); never stored
    function startLang() {
      var m = /[?&]lang=(en|es)\b/.exec(win.location.search || ''), nav = win.navigator || {};
      if (m) return m[1];
      return /^es\b/i.test((nav.languages && nav.languages[0]) || nav.language || '') ? 'es' : 'en';
    }
    function t(key, params) {
      var table = STR[lang] || STR.en, text = table[key] != null ? table[key] : STR.en[key];
      return S.fillMessage(text == null ? key : text, params);
    }
    function say(text) { return P.words(text, t); }

    function h(tag, attrs, kids) {
      var e = doc.createElement(tag);
      Object.keys(attrs || {}).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'text') e.textContent = v;
        else e.setAttribute(k, String(v));
      });
      (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); });
      return e;
    }
    function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
    function kindLabel(L) { return L.power === 0 ? 'Number terms' : P.pretty(L.like) + ' terms'; }
    function kindShort(L) { return L.power === 0 ? 'numbers' : P.pretty(L.like); }

    // one picture: a caption, the SVG (or why it isn't drawn) and the text description under it. extra: an
    // explore-mode view { variant, caption, opts } (opts is also kept on the figure as data-opts, for the tests)
    function figure(parent, T, pic, state, L, note, extra) {
      var fig = h('figure', { 'class': 'pd-fig', 'data-pic': pic, 'data-state': state, 'data-like': L ? L.like : null,
        'data-variant': extra ? extra.variant : null, 'data-opts': extra ? JSON.stringify(extra.opts) : null });
      parent.appendChild(fig);
      var paren = T.sides.some(function (sd) { return sd.groups.some(function (g) { return g.paren; }); });
      var caption = extra ? extra.caption : STATE_WORDS[state === 'opened' && !paren ? 'signs' : state];
      fig.appendChild(h('figcaption', { 'class': 'pd-cap', text: (L ? kindLabel(L) + ' · ' : '') + caption + (note && !extra ? ' ' + note : '') }));
      var width = Math.floor(fig.getBoundingClientRect().width), opts = { width: width, state: state };
      if (L) opts.like = L.like;
      if (extra) Object.keys(extra.opts).forEach(function (k) { opts[k] = extra.opts[k]; });
      var sc = P[pic](T, opts), words = say(sc.text);
      fig.setAttribute('data-width', String(width));
      fig.setAttribute('data-ok', sc.ok ? '1' : '0');
      if (sc.ok) {
        var svg = P.draw(sc, doc, say);
        svg.setAttribute('lang', lang);
        fig.appendChild(svg);
        // for sighted reviewers only: the svg's aria-label already says it, so screen readers skip this copy
        fig.appendChild(h('p', { 'class': 'pd-desc', 'aria-hidden': 'true' }, [h('span', { 'class': 'pd-tag', text: 'Screen readers hear: ' }), h('span', { lang: lang, text: words })]));
      } else {
        fig.setAttribute('data-reason', sc.reason);
        fig.appendChild(h('p', { 'class': 'pd-why' }, [h('strong', { text: 'Not drawn. ' }), h('span', { lang: lang, text: words }), ' Reason: ', h('code', { text: sc.reason })]));
      }
      return fig;
    }
    function section(art, title) {
      var sec = h('section', { 'class': 'pd-kind' }, [h('h3', { text: title })]);
      art.appendChild(sec);
      return sec;
    }
    function pair(parent) { var p = h('div', { 'class': 'pd-pair' }); parent.appendChild(p); return p; }

    // everything for one expression
    function showExpr(expr, out) {
      var T = S.terms(expr), art = h('article', { 'class': 'panel pd-expr', 'data-expr': expr });
      out.appendChild(art);
      art.appendChild(h('h2', { 'class': 'pd-expr__title', text: expr }));
      if (!T.ok) {
        var norm = typeof T.normalized === 'string' ? T.normalized : '', at = T.at && norm ? norm.slice(T.at.start, T.at.end) : '';
        var refusal = P.symbols(T, {});
        art.setAttribute('data-ok', '0');
        art.setAttribute('data-reason', T.reason);
        art.appendChild(h('p', { 'class': 'pd-meta' }, norm ? ['The engine reads this as ', h('code', { text: norm }), ' but doesn’t split it into terms, so no picture is drawn.']
          : ['The engine can’t read this line, so no picture is drawn.']));
        art.appendChild(h('p', { 'class': 'pd-why pd-refused' }, [h('strong', { text: 'Not drawn. ' }), h('span', { lang: lang, text: say(refusal.text) }),
          ' Reason: ', h('code', { text: T.reason })].concat(at && at !== norm ? [' at ', h('code', { text: at })] : [])));
        art.setAttribute('data-done', '1');
        return;
      }
      var side = T.sides[0], expression = T.kind === 'expr', groups = expression ? side.groups.length : 0;
      var states = groups ? ['written', 'opened'] : ['written'], note = expression && !groups ? '(nothing to open)' : '';
      art.setAttribute('data-ok', '1');
      var meta = ['The engine reads ', h('code', { text: T.normalized }), ': ' + KIND_WORDS[T.kind]];
      if (expression) {
        meta.push(' with ' + plural(side.terms.length, 'term', 'terms') + ' of ' + plural(side.likes.length, 'kind', 'kinds') +
          ' (' + side.likes.map(kindShort).join(', ') + ')' + (groups ? ' and ' + plural(groups, 'group', 'groups') : '') + '.');
      } else meta.push('. The pictures draw one expression at a time for now; the symbols still show.');
      art.appendChild(h('p', { 'class': 'pd-meta' }, meta));

      var row = pair(section(art, 'Symbols')), more = explore(T), terms = {};
      side.terms.forEach(function (t) { terms[t.id] = t; });
      function said(id) { var t = terms[id]; return P.termText(t.value, t.variable, t.power, t.written); }
      states.forEach(function (st) { figure(row, T, 'symbols', st, null, note); });
      row = pair(section(art, 'Algebra tiles'));
      states.forEach(function (st) { figure(row, T, 'tiles', st, null, note); });
      if (more.pair) {
        figure(row, T, 'tiles', 'written', null, '', { variant: 'pair', opts: { pair: more.pair },
          caption: 'Explore: zero pair ' + said(more.pair.a) + ' and ' + said(more.pair.b) + ' picked' });
      }
      row = pair(section(art, 'Shapes with labels'));
      states.forEach(function (st) { figure(row, T, 'shapes', st, null, note); });
      row = pair(section(art, 'Term groups'));
      states.forEach(function (st) { figure(row, T, 'termGroups', st, null, note); });
      if (expression) {
        figure(row, T, 'termGroups', 'written', null, '', { variant: 'unsorted', opts: { sorted: [] }, caption: 'Explore: before sorting' });
        if (more.kind) {
          figure(row, T, 'termGroups', 'written', null, '', { variant: 'part-sorted', opts: { sorted: more.kind },
            caption: 'Explore: ' + more.kind.map(said).join(', ') + ' sorted' });
        }
      }
      var lines = section(art, 'Number lines');
      if (!expression) figure(pair(lines), T, 'numberLine', 'written');
      else side.likes.forEach(function (L) {
        var r = pair(lines);
        states.forEach(function (st) { figure(r, T, 'numberLine', st, L, note); });
      });
      art.setAttribute('data-done', '1');
    }

    function draw(list, all) {
      var out = $('pd-out');
      current = { list: list, all: !!all };
      while (out.firstChild) out.removeChild(out.firstChild);
      list.forEach(function (expr) { showExpr(expr, out); });
      lastWidth = out.clientWidth;
      out.setAttribute('data-render', String(++renders));
      Array.prototype.forEach.call(doc.querySelectorAll('.pd-ex'), function (b) {
        b.setAttribute('aria-pressed', !all && list.length === 1 && b.getAttribute('data-expr') === list[0] ? 'true' : 'false');
      });
      $('pd-all').setAttribute('aria-pressed', all ? 'true' : 'false');
      $('pd-status').textContent = all ? 'Drew all ' + list.length + ' test expressions.' : 'Drew ' + list.join(', ') + '.';
    }

    // the named matrix as buttons
    var box = $('pd-matrix');
    MATRIX.forEach(function (g, i) {
      var items = h('div', { 'class': 'pd-group__items' });
      g.items.forEach(function (expr) {
        var b = h('button', { type: 'button', 'class': 'pd-ex', 'data-expr': expr, 'aria-pressed': 'false', text: expr });
        b.addEventListener('click', function () { $('pd-input').value = expr; draw([expr], false); });
        items.appendChild(b);
      });
      box.appendChild(h('div', { 'class': 'pd-group', role: 'group', 'aria-labelledby': 'pd-group-' + i }, [h('h3', { id: 'pd-group-' + i, text: g.label }), items]));
    });
    $('pd-all').textContent = 'Show the whole list (' + allItems().length + ')';
    $('pd-all').addEventListener('click', function () { draw(allItems(), true); });

    $('pd-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var expr = $('pd-input').value.trim();
      if (!expr) { $('pd-status').textContent = 'Type an expression first.'; $('pd-input').focus(); return; }
      draw([expr], false);
    });

    Array.prototype.forEach.call(doc.querySelectorAll('input[name="pd-theme"]'), function (r) {
      r.addEventListener('change', function () {
        if (r.value === 'system') doc.documentElement.removeAttribute('data-theme');
        else doc.documentElement.setAttribute('data-theme', r.value);
      });
    });
    Array.prototype.forEach.call(doc.querySelectorAll('input[name="pd-lang"]'), function (r) {
      r.checked = r.value === lang;
      r.addEventListener('change', function () {
        if (!r.checked || r.value === lang) return;
        lang = r.value;
        draw(current.list, current.all);
      });
    });

    // pictures are laid out for the width they get, so draw again when it changes
    win.addEventListener('resize', function () {
      if (resizeTimer) win.clearTimeout(resizeTimer);
      resizeTimer = win.setTimeout(function () {
        if (current.list.length && $('pd-out').clientWidth !== lastWidth) draw(current.list, current.all);
      }, 150);
    });

    $('pd-input').value = FIRST;
    draw([FIRST], false);
  }

  return { matrix: MATRIX, explore: explore, start: start };
}));
