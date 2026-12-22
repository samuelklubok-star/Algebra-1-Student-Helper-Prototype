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
 *   StepCheckBoot.failed                   '' or why the page did not start: 'old' (no DecompressionStream) or 'load'
 *                                          (the data is damaged: not base64, not gzip or not JSON; loading again can help)
 *
 * While the data unpacks the page shows its frame, its buttons off and the "Loading…" line at the bottom edge (#boot-line,
 * written by build.js in both languages; waiting() narrows it to the page's language; gone on ready and in fail()).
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

  var mods = [], names = [], all = null, started = false;
  var B = { ready: false, failed: '', data: data, add: add, start: start };

  function lang() {
    var loc = root.location || {}, nav = root.navigator || {};
    var m = /[?&]lang=(en|es)\b/.exec(loc.search || '');
    if (m) return m[1];
    return /^es\b/i.test((nav.languages && nav.languages[0]) || nav.language || '') ? 'es' : 'en';
  }

  // The plain message in place of the app: the title stays, everything that needs the app is hidden.
  function fail(kind) {
    var doc = root.document, page, kids, i, l, box, p, off;
    bootLineGone();   // K11: never "Loading…" over a message that says the page cannot start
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

  // While the page loads its buttons are off (src/shell.html gives them "disabled"; src/app.js boot() turns them on) and
  // the loading line at the bottom edge says "Loading…" ('boot-wait') in the page's language (K11: in view on a phone,
  // and the Feedback box stays empty, so a screen reader hears it once).
  function bootLine() { var doc = root.document; return doc && doc.getElementById ? doc.getElementById('boot-line') : null; }
  function bootLineGone() { var el = bootLine(); if (el && el.parentNode) el.parentNode.removeChild(el); }
  function waiting() {
    var el = bootLine(), w = WORDS && WORDS.wait, l = lang();
    if (!el || !w) return;
    el.textContent = w[l] || w.en || '';
    if (el.setAttribute) el.setAttribute('lang', l);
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
  }

  function add(name, fn) { if (mods) mods.push([name, fn]); }

  function run(fn) {
    try { fn(); } catch (e) { root.setTimeout(function () { throw e; }, 0); }
  }

  function start() {
    if (started || B.failed) return;
    started = true;
    (all || root.Promise.resolve([])).then(function (vals) {
      var list = mods, i;
      if (B.failed) return;
      for (i = 0; i < names.length; i++) root[names[i]] = vals[i];
      mods = null;
      for (i = 0; i < list.length; i++) run(list[i][1]);
      B.ready = true;
      bootLineGone();   // K11: the app is here
    }, function () { /* the message is already up */ });
  }

  return B;
}));
