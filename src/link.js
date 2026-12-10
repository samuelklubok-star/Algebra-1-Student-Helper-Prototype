/*
 * Algebra Step Checker: assignment links (Classroom-ready version 1, clusters K23 "Assign by link" and K24 "Make a link
 * for my class"). Pure: no DOM, storage, clock or network. UMD (Node require / window.StepCheckLink), plain ES5.
 *
 *   read(search, hash, env) -> the teacher's link, read ONCE at load from the query, or from after the # when the query
 *                              holds none of the keys (for a host that passes only the hash). The keys, numbered
 *                              in the order they appear (set= may repeat):
 *       skill=<id>              that skill's problems, easiest first (env.skillList gives the order)
 *       set=<id,id,...>         these bank problems in this order (at most LIMITS.setMax; each id checked with env.has)
 *       p=<problem>             the teacher's own problem (repeatable, at most LIMITS.pMax), read by the engine
 *                               (env.analyze); one it cannot read, or one holding markup, is kept as a numbered
 *                               "do this one on paper" place, so the teacher's numbering never moves
 *       from=<n>                start at problem n (clamped to the set)
 *       example=1               a worked example of the set's main skill before problem 1
 *       lang=en|es, text=large  the page's language and text size for this visit (nothing stored)
 *     Never read from here: teacher (owner decision 1: TEACHER_LINK stays on location.search) and class (the class
 *     server's query always arrives; src/app.js initClasses). A link with set, skill or p never turns the teacher view on.
 *     The link holds problem ids or the teacher's own problem text only, never anything about a student. It is read,
 *     never written back to the address or to storage.
 *   write(opts)            -> the link a teacher copies: skill, set, p, from, example, lang, text and class, all in the
 *                             query (p by encodeURIComponent, so a "+" stays a plus); never teacher=1.
 *   pSafe(text)            -> the reason a typed problem may not ride in a link, or null (the characters and words only).
 *   LIMITS                 -> the numbers.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckLink = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LIMITS = { setMax: 10, pMax: 8, pLength: 120, fromMax: 30 };
  var KEYS = ['skill', 'set', 'p', 'from', 'example', 'lang', 'text'];
  var ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
  // A typed problem in a link: math characters, and words a problem uses (a sentence, a name or a web address never
  // rides in a link: K23 rules guard R2). Letters alone (x, y, f) are always fine.
  var CHAR_OK = /^[0-9a-zA-ZáéíóúüñÁÉÍÓÚÜÑ \t+\-*\/^=<>≤≥≠().,;:'²³√−·×÷|_]*$/;
  var WORDS = ('solve simplify expand factor factorise factorize completely fully multiply out combine like terms term in write ' +
    'standard form evaluate for when find the value values of system equations equation linear and sqrt abs by using with ' +
    'completing square quadratic formula factoring substitution elimination graphing expression inequality mean median mode ' +
    'range subtract from add to is a an work at what slope intercept vertex ' +
    'resuelve resolver simplifica simplificar factoriza factorizar desarrolla desarrollar multiplica multiplicar combina ' +
    'combinar reduce reducir evalua evalúa evaluar calcula calcular halla el los las valor de del para en sistema ecuaciones ' +
    'ecuación ecuacion expresión expresion desigualdad semejantes términos terminos completamente cuando resta y media mediana moda rango').split(' ');
  var WORD_SET = {};
  for (var wi = 0; wi < WORDS.length; wi++) WORD_SET[WORDS[wi]] = true;

  // the raw key=value pairs of one part of the address, in order; a value is decoded with decodeURIComponent only, so a
  // "+" typed by hand stays a plus (form decoding would make it a space and change the problem: K23 rules guard R1)
  function pairs(part) {
    var out = [], s = String(part || '').replace(/^[?#]/, '');
    if (!s) return out;
    var bits = s.split('&');
    for (var i = 0; i < bits.length; i++) {
      var b = bits[i], at = b.indexOf('=');
      if (at <= 0) continue;
      var k = b.slice(0, at), v = b.slice(at + 1);
      try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (e) { continue; }
      out.push({ k: k, v: v });
    }
    return out;
  }

  function pSafe(text) {
    var t = String(text == null ? '' : text);
    if (!t.replace(/\s+/g, '')) return 'empty';
    if (t.length > LIMITS.pLength) return 'too-long';
    if (/[#\[\]{}"`\\&@$%?!~]/.test(t) || t.indexOf('//') >= 0) return 'markup';
    if (/<\s*[a-zA-Z\/!]/.test(t)) return 'markup';
    if (!CHAR_OK.test(t)) return 'characters';
    var words = t.toLowerCase().match(/[a-záéíóúüñ]{2,}/g) || [];
    for (var i = 0; i < words.length; i++) if (!WORD_SET[words[i]]) return 'words';
    return null;
  }

  // The kinds a guess can answer, or whose text holds its key in markup, ride only by id (K23 rules guard C4).
  var BY_ID_ONLY = { interpret: true, classify: true };

  function read(search, hash, env) {
    env = env || {};
    var q = pairs(search), hsh = pairs(hash), out = { any: false, kind: null, items: [], skill: null, from: 1, example: false,
      lang: null, text: null, dropped: [], ignored: [] };
    // K23 §1: the query is read; the keys after the # only when the query holds none of them (a host that passes only
    // the hash). One place, never a mix of the two.
    // The place is decided by the keys that open problems (skill, set, p), then by any key (lang, text alone).
    var opens = function (x) { return x.k === 'skill' || x.k === 'set' || x.k === 'p'; };
    var linkKey = function (x) { return KEYS.indexOf(x.k) >= 0; };
    var src = q.some(opens) ? q : hsh.some(opens) ? hsh : q.some(linkKey) ? q : hsh;
    function all(k) {
      var a = [];
      for (var i = 0; i < src.length; i++) if (src[i].k === k) a.push(src[i].v);
      return a;
    }
    function one(k) { var a = all(k); return a.length ? a[0] : null; }
    var lng = one('lang');
    if (lng === 'en' || lng === 'es') out.lang = lng;
    var tx = one('text');
    if (tx === 'large' || tx === 'xl') out.text = tx;
    out.example = one('example') === '1';

    var skill = one('skill');
    if (skill && ID_RE.test(skill) && (!env.hasSkill || env.hasSkill(skill))) out.skill = skill;
    else if (skill) out.ignored.push('skill');

    // set= (it may repeat) and p= are numbered in the order their keys appear (K23 §2), at most LIMITS.setMax in all
    var set = all('set'), ps = all('p'), n = 0, typed = 0, i, j;
    for (i = 0; i < src.length && out.items.length < LIMITS.setMax; i++) {
      var pr = src[i];
      if (pr.k === 'set') {
        var ids = String(pr.v).split(',');
        for (j = 0; j < ids.length && out.items.length < LIMITS.setMax; j++) {
          var id = ids[j].replace(/^\s+|\s+$/g, '');
          if (!id) continue;
          n++;
          if (ID_RE.test(id) && env.has && env.has(id)) out.items.push({ n: n, id: id });
          else { out.items.push({ n: n, dropped: true, why: 'unknown-id' }); out.dropped.push(n); }
        }
      } else if (pr.k === 'p' && typed < LIMITS.pMax) {
        typed++; n++;
        var text = String(pr.v).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''), why = pSafe(text), P = null;
        if (!why && env.analyze) {
          try { P = env.analyze(text); } catch (e) { P = null; }
          if (!P || !P.ok) why = 'unreadable';
          else if (BY_ID_ONLY[P.kind]) why = 'by-id-only';
        }
        if (why) { out.items.push({ n: n, dropped: true, why: why }); out.dropped.push(n); }
        else out.items.push({ n: n, text: text });
      }
    }
    if (out.items.length) out.kind = 'set';
    else if (out.skill && env.skillList) {
      var list = env.skillList(out.skill) || [];
      for (i = 0; i < list.length; i++) out.items.push({ n: i + 1, id: list[i] });
      out.kind = out.items.length ? 'skill' : null;
    }
    var from = parseInt(one('from'), 10);
    if (out.kind && isFinite(from) && from >= 1) out.from = Math.min(from, out.items.length, LIMITS.fromMax);
    // every item dropped: nothing to open
    if (out.kind && !out.items.some(function (it) { return !it.dropped; })) out.kind = null;
    out.any = !!(out.kind || out.lang || out.text);
    // set, skill or p in the address: the teacher view never turns on from this address (K23 rules guard C13)
    out.assign = !!(set.length || ps.length || skill);
    return out;
  }

  // the link a teacher copies (K24): base is the page's address with no query and no hash
  function write(o) {
    o = o || {};
    var q = [], hsh = [], i;
    var enc = function (v) { return encodeURIComponent(String(v)); };
    if (o.skill && ID_RE.test(o.skill)) q.push('skill=' + enc(o.skill));
    var ids = (o.set || []).filter(function (id) { return ID_RE.test(id); }).slice(0, LIMITS.setMax);
    if (ids.length) q.push('set=' + ids.map(enc).join(','));
    if (o.from && o.from > 1) q.push('from=' + Math.min(Math.floor(o.from), LIMITS.fromMax));
    if (o.example) q.push('example=1');
    if (o.lang === 'es') q.push('lang=es');
    if (o.text === 'large' || o.text === 'xl') q.push('text=' + o.text);
    if (o.cls && /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/.test(o.cls)) q.push('class=' + o.cls);
    // p= in the query too (encodeURIComponent, so a "+" stays a plus): the reader reads one place, the query first
    var ps = o.p || [];
    for (i = 0; i < ps.length && i < LIMITS.pMax; i++) if (!pSafe(ps[i])) q.push('p=' + enc(ps[i]));
    var base = String(o.base || '').replace(/[?#].*$/, '');
    return base + (q.length ? '?' + q.join('&') : '') + (hsh.length ? '#' + hsh.join('&') : '');
  }

  return { read: read, write: write, pSafe: pSafe, pairs: pairs, LIMITS: LIMITS, KEYS: KEYS };
}));
