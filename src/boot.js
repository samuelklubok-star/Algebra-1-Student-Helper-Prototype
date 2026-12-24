/*
 * Algebra Step Checker: the start of the student page (page size and speed, item 7a).
 *
 * build.js packs the page's data (practice problems, check-up items, worked examples, Regents-format questions, the skill
 * map: scripts/page-data.js lists them) as gzip in base64 text, about a fifth of its size as plain text. This file is the
 * first script of the page. It unpacks that data with the browser's own DecompressionStream, puts each piece on the
 * global its readers expect (window.StepCheckProblemPool and so on), and only then runs the page's modules, in the order
 * they stand in src/shell.html, the order they always ran in. Nothing is stored or sent: the data is already in the page.
 *
 *   StepCheckBoot.data({ name: base64 })   starts unpacking (right away, while math.js is still on its way)
 *   StepCheckBoot.add(name, fn)            a module: build.js wraps each file of src/ in one function
 *   StepCheckBoot.start()                  the page's last script: when the data is ready, run the modules in order
 *   StepCheckBoot.ready                    true once every module has run
 *   StepCheckBoot.shown()                  src/app.js boot() calls it as it draws the first screen: the loading frame goes
 *   StepCheckBoot.failed                   '' or why the page did not start: 'old' (no DecompressionStream) or 'load'
 *                                          (the data is damaged: not base64, not gzip or not JSON; loading again can help)
 *
 * While the page loads it shows its title and one "Loading…" line in the middle, in the page's own colors (step Q10: the
 * class is-booting on <html> and #boot-line, both written by build.js; waiting() narrows the line to the page's language).
 * They stay until shown(), so the student never sees the empty sheet or dead tabs before the first screen; a message that
 * the page cannot start takes their place.
 * math.js stands between this script and the modules, and a host that never answers would hold the page there for good. So
 * a watchdog waits WORDS.mathWaitMs (src/look-config.js boot.mathWaitMs), then shows the page's own "The math checker
 * didn't load" with its button. The page goes on waiting underneath: math.js that comes after all takes the message away.
 * A browser without DecompressionStream (Chrome and Edge before 80, Firefox before 113, Safari before 16.4) or a page whose data does not
 * unpack gets a plain message in English or Spanish instead of the app, never a blank page and never an uncaught error.
 * The words are 'boot-old' and 'boot-load' of src/strings.js (build.js writes them in here, because the strings module
 * itself has not run yet); the language is ?lang= or the browser's, as in src/app.js.
 *
 * A module that throws is reported the way a script of its own would be (an uncaught error, after the others have run).
 * UMD: on the page window.StepCheckBoot; in Node the factory itself, for test/build.js. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.StepCheckBoot = factory(root, /*@@BOOT_WORDS@@*/null);
}(typeof self !== 'undefined' ? self : this, function (root, WORDS) {
  'use strict';

  var mods = [], names = [], all = null, started = false, watch = null, late = null;
  var B = { ready: false, failed: '', data: data, add: add, start: start, shown: shown };

  function lang() {
    var loc = root.location || {}, nav = root.navigator || {};
    var m = /[?&]lang=(en|es)\b/.exec(loc.search || '');
    if (m) return m[1];
    return /^es\b/i.test((nav.languages && nav.languages[0]) || nav.language || '') ? 'es' : 'en';
  }

  // The plain message in place of the app: the title stays, everything that needs the app is hidden.
  function fail(kind) {
    var doc = root.document, page, kids, i, l, box, p, off;
    shown();   // K11: never "Loading…" over a message that says the page cannot start
    if (B.failed) return;
    B.failed = kind;
    page = doc && doc.querySelector && doc.querySelector('.page');
    if (!page) return;
    l = lang();
    kids = page.children;
    for (i = 0; i < kids.length; i++) if (!/(^|\s)masthead(\s|$)/.test(kids[i].className || '')) kids[i].hidden = true;
    off = page.querySelectorAll('.masthead__top, .masthead .lede, .masthead .views');   // the English label, the language and AI buttons, the lede, the two tabs
    for (i = 0; i < off.length; i++) off[i].hidden = true;
    box = doc.createElement('section');
    box.className = 'panel boot-msg';
    box.id = 'boot-msg';
    box.setAttribute('role', 'alert');
    box.setAttribute('lang', l);
    p = doc.createElement('p');
    p.textContent = (WORDS && WORDS[kind] && WORDS[kind][l]) || '';
    box.appendChild(p);
    page.appendChild(box);
  }

  // The first screen is drawn, or a message takes its place: the loading frame goes, all of it at once.
  function shown() {
    var el = root.document && root.document.documentElement;
    if (watch !== null && root.clearTimeout) root.clearTimeout(watch);
    watch = null;
    lateGone();
    bootLineGone();
    if (el && el.className) el.className = el.className.replace(/(^|\s)is-booting(?=\s|$)/g, '');
  }

  // The watchdog: math.js has not come. The page's own message for that ('no-math', the one src/app.js shows when the file
  // could not be loaded), with its button, in the place of the "Loading…" line. The loading frame stays on, so lateGone()
  // is all it takes to go on when the file comes after all (start() runs only once math.js has loaded or given up).
  function mathLate() {
    var doc = root.document, page, el, l, p, b;
    watch = null;
    if (root.math || started || B.failed || late) return;
    page = doc && doc.querySelector && doc.querySelector('.page');
    if (!page) return;
    l = lang();
    late = doc.createElement('section');
    late.className = 'panel boot-msg';
    late.id = 'no-math';
    late.setAttribute('role', 'alert');
    late.setAttribute('lang', l);
    p = doc.createElement('p');
    p.textContent = WORDS.math[l];
    b = doc.createElement('button');
    b.setAttribute('type', 'button');
    b.className = 'btn btn--primary';
    b.textContent = WORDS.again[l];
    b.onclick = function () { root.location.reload(); };
    late.appendChild(p);
    late.appendChild(b);
    el = bootLine();
    if (el) el.hidden = true;
    page.appendChild(late);
  }
  function lateGone() {
    var el = bootLine();
    if (late && late.parentNode) late.parentNode.removeChild(late);
    late = null;
    if (el) el.hidden = false;
  }

  // While the page loads its buttons are off (src/shell.html gives them "disabled"; src/app.js boot() turns them on) and
  // the loading line says "Loading…" ('boot-wait') in the page's language (K11: in view on a phone, and the Feedback box
  // stays empty, so a screen reader hears it once).
  function bootLine() { var doc = root.document; return doc && doc.getElementById ? doc.getElementById('boot-line') : null; }
  function bootLineGone() { var el = bootLine(); if (el && el.parentNode) el.parentNode.removeChild(el); }
  function waiting() {
    var el = bootLine(), w = WORDS && WORDS.wait, l = lang();
    if (!el || !w) return;
    el.textContent = w[l] || w.en || '';
    if (el.setAttribute) el.setAttribute('lang', l);
    titleIn(l);
  }
  // Step Q8: and the title over it is in the page's language from the start (WORDS.title, the 'title-' words of
  // src/strings.js), so it does not change its words, and on a phone its lines, when the first screen comes.
  function titleIn(l) {
    var doc = root.document, t = WORDS && WORDS.title && WORDS.title[l], at = doc && doc.querySelectorAll ? doc.querySelectorAll('.masthead h1 [data-i18n]') : [], i;
    if (!t || at.length !== t.length) return;
    for (i = 0; i < t.length; i++) at[i].textContent = t[i];
    if (doc.documentElement) doc.documentElement.lang = l;   // (src/app.js sets the same when it starts)
  }

  function unpack(text) {
    var bin = root.atob(text), n = bin.length, bytes = new root.Uint8Array(n), i;
    for (i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i);
    return new root.Response(new root.Blob([bytes]).stream().pipeThrough(new root.DecompressionStream('gzip'))).text()
      .then(function (json) { return JSON.parse(json); });
  }

  function data(blobs) {
    var jobs = [], k;
    waiting();
    if (typeof root.DecompressionStream !== 'function' || typeof root.Response !== 'function' || typeof root.Blob !== 'function' ||
        typeof root.Promise !== 'function' || typeof root.atob !== 'function' || typeof root.Uint8Array !== 'function') { fail('old'); return; }
    try {
      for (k in blobs) if (Object.prototype.hasOwnProperty.call(blobs, k)) { names.push(k); jobs.push(unpack(blobs[k])); }
    } catch (e) { fail('load'); return; }   // text that is not base64: damaged data, not an old browser (those were turned away above)
    all = root.Promise.all(jobs);
    all.then(null, function () { fail('load'); });   // data that does not unpack: the message, and no error left uncaught
    if (WORDS && WORDS.mathWaitMs > 0 && !root.math) watch = root.setTimeout(mathLate, WORDS.mathWaitMs);
  }

  function add(name, fn) { if (mods) mods.push([name, fn]); }

  function run(fn) {
    try { fn(); return true; } catch (e) { root.setTimeout(function () { throw e; }, 0); return false; }
  }

  function start() {
    if (started || B.failed) return;
    started = true;
    lateGone();   // math.js came after all: back to "Loading…" for the rest of the start
    (all || root.Promise.resolve([])).then(function (vals) {
      var list = mods, i, app = true;
      if (B.failed) return;
      for (i = 0; i < names.length; i++) root[names[i]] = vals[i];
      mods = null;
      for (i = 0; i < list.length; i++) app = run(list[i][1]);
      // the last module is the page itself (src/app.js): one that broke as it loaded draws no first screen, so say so
      if (!app) { fail('load'); return; }
      B.ready = true;   // the loading frame goes with shown(), when the page has its first screen
    }, function () { /* the message is already up */ });
  }

  return B;
}));
