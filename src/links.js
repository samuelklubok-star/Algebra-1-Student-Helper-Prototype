/*
 * Teacher links (build step 5): a link a teacher shares opens the Practice tab on a short set of problems. No account,
 * no class list and nothing stored: the set is in the address and the page works it out again on every visit.
 *   ?skill=lin-distribute            the problems of a skill (problems whose main skill it is), up to maxSkills skills: ?skill=a,b
 *   ?standard=AI-A.REI.3             the problems of the skills tagged with that NYS Algebra I standard ("A.REI.3",
 *                                    "a-rei.3" and "AI-A.REI.3" are the same standard), up to maxSkills standards
 *   ?set=lin-1,lin-4,expr-2          these problems, in this order, up to maxSet
 *   ?p=Solve%203x%2B5%3D20&p=...     the teacher's own typed problems (ideas step 2), one p= for each problem, in that
 *                                    order, up to maxTyped. Each value is the problem written with encodeURIComponent;
 *                                    a "+" typed by hand stays a plus, and an address a form wrote again (a space as "+")
 *                                    still reads (readings()).
 *                                    The page reads each one with the engine (resolve's data.analyze, the reader "My own
 *                                    problem" uses); one it can't read, one longer than maxTypedChars, one with a web or
 *                                    mail address in it, and a meaning question (its key would be in the address) are
 *                                    skipped and counted (skipped). The same problem twice (as the engine reads it:
 *                                    "Solve: 3x+5=20" and "3x + 5 = 20") opens once. A problem with no verb opens with
 *                                    "Solve " or "Simplify " in front (withVerb), as a student sees every problem.
 *   ?find=lin-distribute             (step Q13) "Find the mistake" on that skill: the page opens on a round of it, a locked skill
 *                                    too, up to maxSkills skills (the first with a round opens, the others lead its list). It
 *                                    opens no problem of its own: resolve() gives its skills and no ids. The full page only.
 * When a link has more than one of them, the first in the order set, p, skill, standard, find is used.
 *   ?unit=quadratics                 class pacing (ideas step 5): the skill tree's region the class is on (a region id, or
 *                                    one of the config's unitAliases). It goes with any of the above and with class=: they
 *                                    choose the Practice list, the unit steers the path (src/game.js pace). unit(search,
 *                                    units) reads it, unitKey(text, units) gives the region id ('' when unknown).
 *   sound=off                        (step Q10) keeps the soft sounds off for everyone who opens the link: the Display panel's
 *                                    Sound group says so and can't be changed. It goes with any of the above and with
 *                                    class= alone; soundOff(search, hash) reads it, before or after the #. Sounds start off
 *                                    anyway (src/look-config.js sound.on), so a link without it leaves the choice to the student.
 * parse(search) reads the address's query; resolve(link, { problems, skills, analyze, config }) gives the problem ids (a
 * typed problem gets an id of its own, "link:1", "link:2", ..., and its words in `typed`). For the link maker on the
 * teacher page (src/teacher.js): write(o) gives the query of a link, idsFrom(text) the problem ids in pasted ids or
 * links, worksheet(text, analyze) a worksheet typed one problem per line, line by line (a heading named as one, and words
 * the engine reads suggested for a line in a common wording it can't: "Find the value of x: …"), and classCode(text) a class code
 * as the server writes it. The numbers are the links section of src/steps-config.js. UMD (window.StepCheckLinks), plain
 * ES5, no DOM, storage, clock or network. Tested by test/links.js.
 * The core page (Classroom-ready version 1, K23 "Assign by link" and K24 "Make a link for my class", merged in here from
 * its own src/link.js) reads the same keys for its set bar: where(search, hash) says which part of the address holds the
 * link (the query, or after the # when the query holds none of the keys: a host that passes only the hash);
 * items(part, data, config) numbers its problems in the order their keys appear (set= may repeat and go with p=, a
 * problem it can't use keeps its place as "do this one on paper", so the teacher's numbering never moves; with no
 * problem, one skill= is that skill's whole list in the page's order, and several skills or a standard are resolve()'s
 * ids); extras(part) reads version 1's extra keys: from=<n> (start at problem n), example=1 (a worked example first),
 * text=large|xl and lang=en|es (for this visit; class= is the class server's, read by the page). With config.strict a
 * typed problem also passes pSafe(text): K23's guard that no sentence, name or markup rides in a link, and a
 * classification goes by its id. write() takes the same extras (o.from, o.example, o.lang, o.text) and, with kind 'set',
 * o.p: the teacher's own problems after the set (the core page's maker writes both in one link).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckLinks = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = { maxProblems: 10, maxSet: 12, maxSkills: 3, maxChars: 400, maxTyped: 12, maxTypedChars: 200 };
  var KINDS = ['set', 'p', 'skill', 'standard', 'find'];
  // the id of the teacher's n-th typed problem in a link (a bank id never has a colon)
  var TYPED = 'link:';
  // a meaning question carries its key in its own words (markup), so typed into an address the key would be in sight:
  // it goes by its bank id (?set=) only
  var BY_ID_ONLY = { interpret: true };
  // the core page's stricter reading (config.strict, K23 rules guard C4): a classification, which a guess can answer, rides
  // by its id only too
  var BY_ID_STRICT = { interpret: true, classify: true };
  // K23 rules guard R2 (the core page, config.strict): a typed problem in a link is math characters and words a problem
  // uses; a sentence, a name, a web address or markup never rides in a link (a link shows its words to a student).
  // Letters alone (x, y, f) are always fine.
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
  // the reason a typed problem may not ride in a core link ('empty', 'too-long', 'markup', 'characters', 'words'), or
  // null: the characters and the words only (the engine reads it after). maxLen: the core's maxTypedChars.
  function pSafe(text, maxLen) {
    var t = String(text == null ? '' : text);
    if (!t.replace(/\s+/g, '')) return 'empty';
    if (t.length > (typeof maxLen === 'number' ? maxLen : DEFAULTS.maxTypedChars)) return 'too-long';
    if (/[#\[\]{}"`\\&@$%?!~]/.test(t) || t.indexOf('//') >= 0) return 'markup';
    if (/<\s*[a-zA-Z\/!]/.test(t)) return 'markup';
    if (!CHAR_OK.test(t)) return 'characters';
    var words = t.toLowerCase().match(/[a-záéíóúüñ]{2,}/g) || [];
    for (var i = 0; i < words.length; i++) if (!WORD_SET[words[i]]) return 'words';
    return null;
  }
  // a class code as server/classes.js makes them: six of these characters
  var CLASS_CODE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

  function cfg(c) {
    var o = {}, k;
    for (k in DEFAULTS) if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) o[k] = c && typeof c[k] === 'number' ? c[k] : DEFAULTS[k];
    return o;
  }
  function param(search, name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(search || '');
    if (!m) return null;
    try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return null; }
  }
  // every value of name in the query, in order, as the address holds it (not decoded)
  function params(search, name) {
    var re = new RegExp('[?&]' + name + '=([^&#]*)', 'g'), out = [], m;
    while ((m = re.exec(search || ''))) out.push(m[1]);
    return out;
  }
  // The ways to read a typed problem's value, the likeliest first ([] when it does not decode). A "+" in an address is a
  // plus when the link was written by encodeURIComponent (the maker: a space is %20, a plus %2B, never a "+") or typed by
  // hand ("Solve 3x+5=20"), and a space when a form or a page's URLSearchParams wrote the address again (a space is "+",
  // a plus %2B). So: a value with %20 or a space in it reads "+" as a plus; one with %2B and no %20 reads it as a space;
  // one with neither is read both ways (resolve keeps the first reading the engine can read), a space first when the
  // "+" sits right after a word ("Solve+x") or around a sign the way a form writes "a - b" or "a = b" ("4+-+x",
  // "2x+%3D+10"): nobody types "+-+", else a plus first ("x+1=2").
  function readings(raw) {
    var dec = function (x) { try { return decodeURIComponent(x); } catch (e) { return null; } };
    if (raw.indexOf('+') < 0) return dec(raw) == null ? [] : [dec(raw)];
    var spaced = /%20| /i.test(raw), plusCoded = /%2b/i.test(raw);
    var plus = dec(raw), space = dec(raw.replace(/\+/g, ' '));
    var out = spaced ? [plus] : plusCoded ? [space] : /[a-z]{2}\+|\+(?:[-=*\/]|%[0-9a-f]{2})\+/i.test(raw) ? [space, plus] : [plus, space];
    return out.filter(function (x, i) { return x != null && out.indexOf(x) === i; });
  }
  function split(v, max) {
    var out = [];
    String(v).split(/[,;\s]+/).forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
    return out.slice(0, max);
  }
  // a typed problem as one line: every run of spaces, tabs or line breaks one space, none at the ends
  function tidy(text) { return String(text == null ? '' : text).replace(/\s+/g, ' ').replace(/^ | $/g, ''); }
  // two typed problems that differ only in spaces and capitals are the same problem ("Solve 3x+5=20", "solve 3x + 5 = 20")
  function sameKey(text) { return tidy(text).toLowerCase().replace(/ /g, '').replace(/\u2212/g, '-'); }
  // Two typed problems are the same problem when the engine reads them the same way: the same first word (the verb:
  // "Evaluate 2x + 3 for x = 4" and "Simplify 2(4) + 3" stay two), the same kind and verb, and the same math as the
  // engine keeps it, spaces and capitals aside ("Solve: 3x+5=20", "a) 3x + 5 = 20" and "solve 3x + 5 = 20" are one).
  function problemKey(text, P) {
    if (!P || !P.ok) return sameKey(text);
    var first = /^[a-z]+/i.exec(tidy(text));
    return (first ? first[0].toLowerCase() : '') + '|' + P.kind + '|' + P.verb + '|' + sameKey(P.normalized != null ? P.normalized : text);
  }
  // A worksheet line with no verb ("3x + 5 = 20", "2(x + 3) - 4"), as a student sees every problem of the app: "Solve "
  // in front of an equation, an inequality or a system to solve, "Simplify " in front of an expression to simplify. Only
  // when the engine reads the line with the verb as the very same problem (the same kind, verb and math); else as typed.
  function withVerb(text, P, analyze) {
    if (!P || !P.ok || P.body !== P.raw || typeof analyze !== 'function') return text;
    var verb = (P.kind === 'statement' || P.kind === 'system') && P.verb === 'solve' ? 'Solve ' : P.kind === 'expr' && P.verb === 'simplify' ? 'Simplify ' : '';
    if (!verb) return text;
    var Q = null;
    try { Q = analyze(verb + text); } catch (e) { Q = null; }
    return Q && Q.ok && Q.kind === P.kind && Q.verb === P.verb && Q.body === P.body ? verb + text : text;
  }

  // A standard as data/skills.json writes it: AI-A.REI.3, AI-A.SSE.1a. Accepts "A.REI.3", "a-rei.3", "AI A.REI.3".
  // '' when it does not look like one.
  function standardKey(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase();
    s = s.replace(/^AI[-.]?/, '');
    s = s.replace(/^([A-Z])[-.]/, '$1.');
    var m = /^([A-Z])\.([A-Z]{1,4})\.(\d{1,2})([A-Z]?)$/.exec(s);
    if (!m) return '';
    return 'AI-' + m[1] + '.' + m[2] + '.' + m[3] + m[4].toLowerCase();
  }
  // a class code as typed ("k7m2qx", "K7M-2QX"): the code, or '' when it is not one
  function classCode(text) {
    var c = String(text == null ? '' : text).toUpperCase().replace(/[^0-9A-Z]/g, '');
    return CLASS_CODE.test(c) ? c : '';
  }

  // ---- class pacing (ideas step 5): ?unit=<region id>
  // A unit as typed ("quadratics", "Linear Equations", "linear_equations", "stats", "Ground work (grades 6–8)"): the
  // region id from `units` (the skill tree's regions, data/skills.json's `unit`), or one of config.unitAliases that names
  // one of them; '' when it is neither. Capitals do not matter, and every run of characters that are not letters or
  // digits (spaces, "_", ".", brackets, a dash) is one "-", so each region's English name works.
  function unitKey(text, units, config) {
    var list = units || [], al = (config && config.unitAliases) || {};
    var k = String(text == null ? '' : text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!k) return '';
    if (list.indexOf(k) >= 0) return k;
    var a = Object.prototype.hasOwnProperty.call(al, k) ? al[k] : '';
    return a && list.indexOf(a) >= 0 ? a : '';
  }
  // The unit in the address: { raw (as typed, decoded, at most maxChars), id (unitKey's, '' when the page does not know
  // it) }, or null when the address has no unit= (or an empty one). A unit= whose value does not decode ("quad%ratics")
  // is one the page does not know ({ raw: '', id: '' }), so the page says so. It goes with any other link (set, p, skill,
  // standard, class): those choose the Practice list, the unit only steers the path.
  function unit(search, units, config) {
    var c = cfg(config), v = param(search, 'unit');
    if (v == null) return /[?&]unit=[^&#]/.test(search || '') ? { raw: '', id: '' } : null;
    v = tidy(String(v).slice(0, c.maxChars));
    return v ? { raw: v, id: unitKey(v, units, config) } : null;
  }

  // { kind: 'set' | 'p' | 'skill' | 'standard' | 'find', values: [...] } or null when the address has none of them. For p,
  // `dropped` counts the values left out before reading: past maxTyped, or a piece of the address that does not decode.
  function parse(search, config) {
    var c = cfg(config);
    for (var i = 0; i < KINDS.length; i++) {
      if (KINDS[i] === 'p') {
        var raw = params(search, 'p');
        if (!raw.length) continue;
        var texts = [], alts = [], bad = 0;
        raw.forEach(function (x) {
          var rs = readings(x).map(tidy);
          if (!rs.length) { bad++; return; }
          if (!rs[0]) return;
          texts.push(rs[0]);
          alts.push(rs[1] && rs[1] !== rs[0] ? rs[1] : null);
        });
        var out = { kind: 'p', values: texts.slice(0, c.maxTyped), dropped: Math.max(0, texts.length - c.maxTyped) + bad };
        // a value read two ways: the other reading, at the same place (resolve tries it when the engine can't read the first)
        if (alts.slice(0, c.maxTyped).some(function (a) { return a != null; })) out.alt = alts.slice(0, c.maxTyped);
        return out;
      }
      var v = param(search, KINDS[i]);
      if (v == null) continue;
      v = String(v).slice(0, c.maxChars);
      var max = KINDS[i] === 'set' ? c.maxSet : c.maxSkills;
      return { kind: KINDS[i], values: split(v, max) };
    }
    return null;
  }

  // Whether a typed problem may open from a link: { ok, why, text, P }. why: 'empty', 'too-long' (over maxTypedChars),
  // 'characters' (a control character), 'address' (a web or mail address in it: a link shows its words to a student
  // under "From your teacher"), 'unreadable' (the engine can't read it: analyze(text).ok is false) or 'by-id' (a meaning
  // question). analyze is StepCheck.analyzeProblem; P is what it gave. A problem with no verb gets "Solve " or
  // "Simplify " in front (withVerb), so text is what a student sees.
  function typedCheck(text, analyze, config) {
    var c = cfg(config), t = tidy(text), P = null, strict = !!(config && config.strict);
    if (!t) return { ok: false, why: 'empty', text: t, P: null };
    if (t.length > c.maxTypedChars) return { ok: false, why: 'too-long', text: t, P: null };
    if (/[\u0000-\u0008\u000e-\u001f\u007f]/.test(t)) return { ok: false, why: 'characters', text: t, P: null };
    if (/:\/\/|\bwww\.|@/i.test(t)) return { ok: false, why: 'address', text: t, P: null };
    var safe = strict ? pSafe(t, c.maxTypedChars) : null;
    if (safe) return { ok: false, why: safe, text: t, P: null };
    if (typeof analyze === 'function') { try { P = analyze(t); } catch (e) { P = null; } }
    if (!P || !P.ok) return { ok: false, why: 'unreadable', text: t, P: P };
    if ((strict ? BY_ID_STRICT : BY_ID_ONLY)[P.kind]) return { ok: false, why: 'by-id', text: t, P: P };
    var v = strict ? t : withVerb(t, P, analyze);   // the core page keeps the teacher's words as typed (version 1)
    if (v.length > c.maxTypedChars) v = t;
    return { ok: true, why: null, text: v, P: P };
  }

  // a skill's problems: the hand-written ones first, then the generated pool, each in the bank's order
  function ownProblems(problems, id) {
    var hand = [], pool = [];
    problems.forEach(function (p) { if (p.skills && p.skills[0] === id && !p.warmOnly) (p.pool ? pool : hand).push(p.id); });   // (never a warm-up, step A2: a link to a skill asks the skill's own question)
    return hand.concat(pool);
  }
  // one from each list in turn, until max
  function interleave(lists, max) {
    var out = [], i = 0, any = true;
    while (out.length < max && any) {
      any = false;
      for (var k = 0; k < lists.length && out.length < max; k++) {
        if (i < lists[k].length) { any = true; if (out.indexOf(lists[k][i]) < 0) out.push(lists[k][i]); }
      }
      i++;
    }
    return out;
  }

  // { kind, ids, skills, standards, unknown, typed, skipped }: ids are the problems in the order to work them (bank ids
  // of data.problems, and for p the typed problems' own ids, whose words are typed[id]); skills the skill ids the link
  // named (or a standard's skills; none for typed problems: never a guess from a problem's shape); unknown the values the
  // page could not use; skipped the typed problems left out, { n: their place in the link (null for one left out before
  // reading), why }
  function resolve(link, data, config) {
    var c = cfg(config || (data && data.config));
    var problems = (data && data.problems) || [], skills = (data && data.skills) || [];
    var out = { kind: link ? link.kind : null, ids: [], skills: [], standards: [], unknown: [], typed: {}, skipped: [] };
    if (!link) return out;
    if (link.kind === 'p') {
      var seen = {};
      link.values.forEach(function (v, i) {
        var r = typedCheck(v, data && data.analyze, c), other = link.alt && link.alt[i];
        if (!r.ok && other) { var r2 = typedCheck(other, data && data.analyze, c); if (r2.ok) r = r2; }   // the value's other reading
        if (!r.ok) { out.skipped.push({ n: i + 1, why: r.why }); return; }
        var k = problemKey(r.text, r.P);
        if (seen[k] || out.ids.length >= c.maxTyped) return;   // the same problem twice: it opens once
        seen[k] = true;
        var id = TYPED + (out.ids.length + 1);
        out.ids.push(id);
        out.typed[id] = r.text;
      });
      for (var d = 0; d < (link.dropped || 0); d++) out.skipped.push({ n: null, why: 'left-out' });
      return out;
    }
    var byId = {};
    problems.forEach(function (p) { byId[p.id] = p; });
    var skillIds = {};
    skills.forEach(function (s) { skillIds[s.id] = s; });
    if (link.kind === 'set') {
      link.values.forEach(function (v) { if (byId[v]) { if (out.ids.indexOf(v) < 0) out.ids.push(v); } else out.unknown.push(v); });
      out.ids = out.ids.slice(0, c.maxSet);
      out.ids.forEach(function (id) { var s = byId[id].skills && byId[id].skills[0]; if (s && out.skills.indexOf(s) < 0) out.skills.push(s); });
      return out;
    }
    if (link.kind === 'skill' || link.kind === 'find') {
      link.values.forEach(function (v) { if (skillIds[v]) out.skills.push(v); else out.unknown.push(v); });
      if (link.kind === 'find') return out;   // the rounds are the page's (src/find.js): no problem of its own
    } else if (link.kind === 'standard') {
      link.values.forEach(function (v) {
        var key = standardKey(v), found = false;
        if (key) skills.forEach(function (s) { if ((s.standards || []).indexOf(key) >= 0) { found = true; if (out.skills.indexOf(s.id) < 0) out.skills.push(s.id); } });
        if (found) out.standards.push(key); else out.unknown.push(v);
      });
    }
    out.ids = interleave(out.skills.map(function (id) { return ownProblems(problems, id); }), c.maxProblems);
    return out;
  }

  // ---- the core page's reading (Classroom-ready version 1, K23; formerly src/link.js)
  var LINK_KEYS = ['set', 'p', 'skill', 'standard', 'from', 'example', 'lang', 'text'];
  var OPENS = { set: true, p: true, skill: true, standard: true };
  // the raw key=value pairs of one part of the address, in order (the values not decoded)
  function pairs(part) {
    var out = [], q = String(part || '').replace(/^[?#]/, '');
    if (!q) return out;
    q.split('&').forEach(function (b) {
      var at = b.indexOf('=');
      if (at <= 0) return;
      var k = b.slice(0, at);
      try { k = decodeURIComponent(k); } catch (e) { return; }
      out.push({ k: k, v: b.slice(at + 1) });
    });
    return out;
  }
  // Which part of the address holds the core page's link, as a query ("?…"): the query when it holds a key that opens
  // problems (set, p, skill, standard); else the part after the # when that does (a host that passes only the hash, K23
  // §1); else the query when it holds any of the link's keys (lang or text alone); else the hash. One place, never a mix.
  function where(search, hash) {
    var q = pairs(search), hs = pairs(hash);
    var opens = function (x) { return !!OPENS[x.k]; }, key = function (x) { return LINK_KEYS.indexOf(x.k) >= 0; };
    var src = q.some(opens) ? search : hs.some(opens) ? hash : q.some(key) ? search : hash;
    return '?' + String(src || '').replace(/^[?#]/, '');
  }
  // version 1's extra keys: { from: n or null, example: true when example=1, text: 'large' | 'xl' | null, lang: 'en' |
  // 'es' | null }; each from a fixed list or a whole number, else left out
  function extras(search) {
    var one = function (k) { var v = param(search, k); return v == null ? null : tidy(v); };
    var from = parseInt(one('from'), 10), tx = one('text'), lg = one('lang');
    return { from: isFinite(from) ? from : null, example: one('example') === '1', text: tx === 'large' || tx === 'xl' ? tx : null, lang: lg === 'en' || lg === 'es' ? lg : null };
  }
  // sound=off in the query or after the #: the teacher's link keeps the soft sounds off. Any other value is no choice.
  function soundOff(search, hash) {
    return /[?&#]sound=off(?=[&#]|$)/i.test(String(search || '')) || /[?&#]sound=off(?=[&#]|$)/i.test(String(hash || ''));
  }
  // The core page's numbered list (K23 §2): { kind: 'set' | 'skill' | null, items: [{ n, id } | { n, text } | { n,
  // dropped: true, why }], skill (skill= when it names a skill the page has; a set then shows under its name), from (1 ..
  // the list's length, at most fromMax), example, text, lang (extras), dropped: [n], ignored: ['skill'], assign (set, p,
  // skill or standard in the address: the page never turns the teacher view on from it) }. data: { problems, skills,
  // analyze, skillList(id) -> the skill's problem ids in the page's order }. config: the links section with its `core`.
  function items(search, data, config) {
    var base = config || {}, core = base.core || {}, c = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k) && k !== 'core') c[k] = base[k];
    for (k in core) if (Object.prototype.hasOwnProperty.call(core, k)) c[k] = core[k];
    var lim = cfg(c), fromMax = typeof c.fromMax === 'number' ? c.fromMax : 30;
    var problems = (data && data.problems) || [], byId = {};
    problems.forEach(function (p) { byId[p.id] = p; });
    var all = pairs(search), ex = extras(search);
    var out = { kind: null, items: [], skill: null, from: 1, example: ex.example, text: ex.text, lang: ex.lang, dropped: [], ignored: [], assign: false };
    out.assign = all.some(function (x) { return !!OPENS[x.k]; });
    var n = 0, typed = 0;
    for (var i = 0; i < all.length && out.items.length < lim.maxSet; i++) {
      var pr = all[i];
      if (pr.k === 'set') {
        var v = null;
        try { v = decodeURIComponent(pr.v.replace(/\+/g, ' ')); } catch (e) { v = ''; }
        var ids = String(v).slice(0, lim.maxChars).split(/[,;\s]+/);
        for (var j = 0; j < ids.length && out.items.length < lim.maxSet; j++) {
          var id = ids[j];
          if (!id) continue;
          n++;
          if (Object.prototype.hasOwnProperty.call(byId, id)) out.items.push({ n: n, id: id });
          else { out.items.push({ n: n, dropped: true, why: 'unknown-id' }); out.dropped.push(n); }
        }
      } else if (pr.k === 'p' && typed < lim.maxTyped) {
        typed++; n++;
        var rs = readings(pr.v).map(tidy), r = null;
        for (var q = 0; q < rs.length && !(r && r.ok); q++) r = typedCheck(rs[q], data && data.analyze, c);
        if (r && r.ok) out.items.push({ n: n, text: r.text });
        else { out.items.push({ n: n, dropped: true, why: r ? r.why : 'unreadable' }); out.dropped.push(n); }
      }
    }
    var skillIds = {};
    ((data && data.skills) || []).forEach(function (s) { skillIds[s.id] = true; });
    var sk = parse(search, c), known = [];
    var skillLink = sk && sk.kind === 'skill' ? sk : param(search, 'skill') != null ? { kind: 'skill', values: split(param(search, 'skill'), lim.maxSkills) } : null;
    if (skillLink) skillLink.values.forEach(function (v) { if (skillIds[v] && (!data.skillList || data.skillList(v).length)) known.push(v); });
    if (skillLink && !known.length) out.ignored.push('skill');
    if (known.length === 1) out.skill = known[0];
    if (out.items.length) out.kind = 'set';
    else if (known.length === 1 && data && data.skillList) {
      data.skillList(known[0]).forEach(function (id, x) { out.items.push({ n: x + 1, id: id }); });
      out.kind = out.items.length ? 'skill' : null;
    } else {
      // several skills, or a standard: resolve()'s problems (the bank's own order, one skill after another), as a set
      var std = param(search, 'standard') != null ? { kind: 'standard', values: split(String(param(search, 'standard')).slice(0, lim.maxChars), lim.maxSkills) } : null;
      var res = known.length > 1 ? resolve({ kind: 'skill', values: known }, data, c) : std ? resolve(std, data, c) : null;
      if (res) res.ids.slice(0, lim.maxSet).forEach(function (id, x) { out.items.push({ n: x + 1, id: id }); });
      if (res && out.items.length) out.kind = 'set';
    }
    if (out.kind && ex.from != null && ex.from >= 1) out.from = Math.min(ex.from, out.items.length, fromMax);
    // every problem dropped: nothing to open
    if (out.kind && !out.items.some(function (it) { return !it.dropped; })) out.kind = null;
    return out;
  }

  // ---- the link maker (the teacher page, src/teacher.js)

  // The query of a link: { kind: 'skill' | 'standard' | 'set' | 'p' | 'find', values: [...], cls, unit } ->
  // "class=K7M2QX&skill=lin-1&unit=linear-equations". The class code first, as the teacher view's links have it; each
  // value with encodeURIComponent (a typed problem's "+" is %2B, so it stays a plus); each value once, with the caps parse
  // has; the unit (ideas step 5: a region id, letters, digits and "-") last. A unit alone, with no problems, is a link
  // too (the class's pacing only). '' when there is nothing to open.
  // Version 1's extras (the core page's makers): o.from (start at problem n, when above 1), o.example (true: a worked example
  // first), o.lang ('es'), o.text ('large' or 'xl'), after the unit; and with kind 'set', o.p: the teacher's own problems
  // after the set's ids, one p= each (what the core page's reader numbers on after the set).
  // o.sound 'off' (step Q10): sound=off, last; with a class code it is a link of its own (the class's join link).
  function write(o, config) {
    var c = cfg(config), q = [], seen = [], typed = [];
    if (!o) return '';
    (o.values || []).forEach(function (v) { v = tidy(v); if (v && seen.indexOf(v) < 0) seen.push(v); });
    if (o.kind === 'p') seen = seen.slice(0, c.maxTyped);
    else if (o.kind === 'set') seen = seen.slice(0, c.maxSet);
    else if (o.kind === 'skill' || o.kind === 'standard' || o.kind === 'find') seen = seen.slice(0, c.maxSkills);
    else seen = [];
    if (o.kind === 'set' && o.p instanceof Array) o.p.forEach(function (v) { v = tidy(v); if (v && typed.indexOf(v) < 0 && typed.length < c.maxTyped) typed.push(v); });
    var un = typeof o.unit === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(o.unit) ? o.unit : '';
    var cls = classCode(o.cls), quiet = o.sound === 'off';
    if (!seen.length && !typed.length && !un && !(quiet && cls)) return '';
    if (cls) q.push('class=' + cls);
    if (o.kind === 'p') seen.forEach(function (v) { q.push('p=' + encodeURIComponent(v)); });
    else if (seen.length) q.push(o.kind + '=' + seen.map(encodeURIComponent).join(','));
    typed.forEach(function (v) { q.push('p=' + encodeURIComponent(v)); });
    if (un) q.push('unit=' + un);
    if (typeof o.from === 'number' && o.from > 1) q.push('from=' + Math.floor(o.from));
    if (o.example) q.push('example=1');
    if (o.lang === 'es') q.push('lang=es');
    if (o.text === 'large' || o.text === 'xl') q.push('text=' + o.text);
    if (quiet) q.push('sound=off');
    return q.join('&');
  }

  // The problem ids in what a teacher pasted: ids ("lin-3, lin-4" or one per line) and links with set= (the teacher
  // view's "Copy a link to this problem"), in order, each once. A piece that is some other link stays as it is (the
  // maker names it as one it does not know).
  function idsFrom(text) {
    var out = [];
    var push = function (x) { x = tidy(x); if (x && out.indexOf(x) < 0) out.push(x); };
    String(text == null ? '' : text).split(/\s+/).forEach(function (tok) {
      if (!tok) return;
      var m = /[?&#]set=([^&#]*)/.exec(tok);
      if (m) {
        var v = m[1];
        try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { /* as it is */ }
        v.split(/[,;\s]+/).forEach(push);
        return;
      }
      if (/[\/?=]/.test(tok)) { push(tok); return; }
      tok.split(/[,;]+/).forEach(push);
    });
    return out;
  }

  // a worksheet's own numbering in front of a problem ("1. ", "2) ", "(3) ", "a) "): left out, the problem stays
  var NUMBERED = /^(?:\(?\d{1,2}[.)]|\(?[a-h]\))\s+/i;
  // a typed line without its worksheet number ("1. ", "2) ", "(a) "), as worksheet() reads it: the core page's maker
  // (src/app.js mkTyped) takes "1. Solve 3x + 5 = 20" as the teacher page's maker does
  function unnumber(text) { return tidy(text).replace(NUMBERED, ''); }

  // a line the engine can't read with no digit and no "=" in it: a heading or directions ("Solve each equation.")
  function headingLike(t) { return !/[0-9=]/.test(t); }
  // A line the engine can't read, in a teacher's common wording, read again without it: what follows the last colon
  // ("Find the value of x: 3x + 5 = 20", "Solve and check: 2x + 1 = 9") or the line without the words in parentheses
  // or "Show your work." at its end ("3x + 5 = 20 (show your work)"). The words the engine reads (with their verb,
  // withVerb), else null. Only ever a suggestion: the maker names it and the teacher decides (the words before a colon
  // can change what is asked).
  function suggest(text, analyze, config) {
    var t = tidy(text), tries = [], i, r;
    var bare = t.replace(/\s*\([^()0-9=]*\)\s*\.?$/, '').replace(/\s*\b(?:show|check) (?:all )?your (?:work|answers?)\s*\.?$/i, '');
    if (bare && bare !== t) tries.push(bare);
    var at = bare.lastIndexOf(':');
    if (at > 0 && /[a-z]{2}/i.test(bare.slice(0, at))) tries.push(bare.slice(at + 1));
    for (i = 0; i < tries.length; i++) {
      r = typedCheck(tries[i], analyze, config);
      if (r.ok && r.text !== t) return r.text;
    }
    return null;
  }

  // A worksheet typed one problem per line: { problems: [the problems that open, in order], lines: [{ n: the line's
  // number in the box, text (as typed, the numbering left out), ok, why, same, P, suggest }] } for every line that is not
  // empty. why is typedCheck's, or 'heading' (a line with no math that the engine can't read: a heading or directions),
  // 'same' (the same problem as line `same`, as the engine reads it) or 'over' (past maxTyped problems). suggest: for a
  // line the engine can't read, words it can (suggest()), else null. A problem with no verb opens with "Solve " or
  // "Simplify " in front (typedCheck).
  function worksheet(text, analyze, config) {
    var c = cfg(config), out = { problems: [], lines: [] }, seen = {};
    String(text == null ? '' : text).split(/\r\n|\r|\n/).forEach(function (raw, i) {
      var t = tidy(raw).replace(NUMBERED, '');
      if (!t) return;
      var row = { n: i + 1, text: t, ok: false, why: null, same: 0, P: null, suggest: null };
      if (out.problems.length >= c.maxTyped) row.why = 'over';
      else {
        var r = typedCheck(t, analyze, c), k = r.ok ? problemKey(r.text, r.P) : null;
        row.P = r.P;
        if (!r.ok) {
          row.why = r.why === 'unreadable' && headingLike(t) ? 'heading' : r.why;
          if (r.why === 'unreadable' && row.why !== 'heading') row.suggest = suggest(t, analyze, c);
        } else if (seen[k]) { row.why = 'same'; row.same = seen[k]; }
        else { row.ok = true; seen[k] = i + 1; out.problems.push(r.text); }
      }
      out.lines.push(row);
    });
    return out;
  }

  return { parse: parse, resolve: resolve, standardKey: standardKey, typedCheck: typedCheck, write: write, idsFrom: idsFrom,
    worksheet: worksheet, classCode: classCode, unit: unit, unitKey: unitKey, typedPrefix: TYPED, defaults: DEFAULTS,
    where: where, extras: extras, soundOff: soundOff, items: items, pSafe: pSafe, unnumber: unnumber };
});
