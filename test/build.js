/*
 * The build of the student page (page size and speed, item 7a), in Node. In `npm test` (after `npm run build`).
 * Usage: node test/build.js
 *
 * What it checks:
 *  1. the data (scripts/page-data.js): every piece packs and unpacks to the same value; a piece that is a whole file of
 *     data/ is that file; a piece that is part of a file holds exactly the fields the page needs and nothing else;
 *  2. the built pages (dist/standalone.html, dist/algebra-step-checker.html): every packed piece unpacks to the data of
 *     the files; no piece is in the page a second time as plain text; the skill names and prerequisites the page builds
 *     from the skill map are what build.js used to write; the modules stand in the order they always ran in; the page's
 *     own code has no comments left and is not compressed; still one file plus the math.js line;
 *  3. the start of the page (src/boot.js), run here with Node's own DecompressionStream and a stand-in page: the data is
 *     on its globals before the first module runs, the modules run once and in order, a module that throws does not stop
 *     the rest, a browser without DecompressionStream and data that does not unpack get the plain message (English or
 *     Spanish by ?lang= or the browser), and nothing is left uncaught;
 *  4. the comment stripper (scripts/strip-comments.js) on hard cases: "//" and "/*" inside strings, URLs, regular
 *     expressions and template text stay; real comments go; the program gives the same answer; and V8's check notices
 *     one changed character in a string, a regular expression and template text of the real source files, so a wrong
 *     guess by the reader can never reach the page;
 *  5. the stylesheets' comment stripper (scripts/strip-css.js, "Marked Work"): "/*" inside strings and url() stays; each
 *     stylesheet keeps every token, equals a plain removal of its comments, has none left, and is what the pages carry.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const PD = require('../scripts/page-data.js');
const strip = require('../scripts/strip-comments.js');
const makeBoot = require('../src/boot.js');
const T = require('../src/strings.js');

let checks = 0;
const fails = [];
function ok(cond, what, detail) { checks++; if (!cond) fails.push(what + (detail !== undefined ? '  -- ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 300) : '')); return !!cond; }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

(async () => {
  // ------------------------------------------------------------------ 1. the data
  const values = PD.values();
  ok(values.length === PD.BLOBS.length && values.length >= 13 && new Set(values.map((v) => v.name)).size === values.length, 'data: every piece once', values.map((v) => v.name));
  values.forEach((v) => {
    const text = PD.pack(v.value);
    ok(/^[A-Za-z0-9+/]+=*$/.test(text), 'data: ' + v.name + ' packs to base64 text (nothing that could end a <script>)');
    ok(same(PD.unpack(text), v.value), 'data: ' + v.name + ' unpacks to the same value');
    ok(text.length < JSON.stringify(v.value).length, 'data: ' + v.name + ' is smaller packed', [text.length, JSON.stringify(v.value).length]);
    if (v.whole) ok(JSON.stringify(v.value) === JSON.stringify(JSON.parse(read(v.file))), 'data: ' + v.name + ' is ' + v.file + ' as it is');
  });
  const byName = Object.fromEntries(values.map((v) => [v.name, v.value]));
  const skills = JSON.parse(read('data/skills.json'));
  ok(byName.StepCheckSkillMap.length === skills.length && byName.StepCheckSkillMap.every((s, i) => s.id === skills[i].id && s.name === skills[i].name && same(s.prerequisites, skills[i].prerequisites || []) &&
    s.shortName === skills[i].shortName && !!s.shortName &&   // (step Q16, changed on purpose: the page carries the short student name too)
    Object.keys(s).join() === 'id,name,shortName,unit,order,standards,studentDescription,prerequisites,commonMistakes,engineSupport,reviewNotes,moves'), 'data: the skill map holds every skill with the fields the tree shows');
  const gloss = JSON.parse(read('data/glossary.json'));
  ok(Object.keys(byName.StepCheckGlossaryData).join() === 'version,skip,terms' && same(byName.StepCheckGlossaryData.terms, gloss.terms) && same(byName.StepCheckGlossaryData.skip, gloss.skip), 'data: the glossary without its note to readers');
  const which = JSON.parse(read('data/which-move.json'));
  ok(byName.StepCheckWhichItems.items.length === which.items.length && byName.StepCheckWhichItems.items.every((it, i) => Object.keys(it).join() === 'id,text,bins' && it.id === which.items[i].id && it.text === which.items[i].text), 'data: the sort items without their solutions');
  const reg = JSON.parse(read('data/regents-items.json'));
  ok(byName.StepCheckRegentsItems.items.length === reg.items.length && byName.StepCheckRegentsItems.items.every((it, i) => !('template' in it) && !('seed' in it) &&
    same(it, Object.assign({}, reg.items[i], { template: undefined, seed: undefined }))), 'data: the Regents items without the generator\'s template and seed');
  // Every data global a module reads in the browser is a packed piece, a module's own global or one build.js writes
  // (the modules fall back quietly, `root.StepCheckWhichItems || { items: [] }`, so a renamed or missing piece would
  // empty a feature with no error), and every packed piece is read by some module.
  const allSrc = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => /\.js$/.test(f));
  const readsOf = new Set(), definedBy = new Set();
  allSrc.forEach((f) => {
    const code = read('src/' + f);
    (code.match(/\b(?:root|window)\.StepCheck[A-Za-z]+/g) || []).forEach((m) => readsOf.add(m.replace(/^\w+\./, '')));
    (code.match(/\broot\.StepCheck[A-Za-z]+\s*=[^=]/g) || []).forEach((m) => definedBy.add(m.replace(/^root\.|\s*=[^=]$/g, '')));
  });
  (read('build.js').match(/\broot\.StepCheck[A-Za-z]+\s*=[^=]/g) || []).forEach((m) => definedBy.add(m.replace(/^root\.|\s*=[^=]$/g, '')));
  const packedNames = new Set(PD.BLOBS.map((b) => b.name));
  const unknown = [...readsOf].filter((n) => !definedBy.has(n) && !packedNames.has(n));
  ok(unknown.length === 0, 'data: every StepCheck global a module reads is packed, a module\'s own or written by build.js', unknown);
  const unread = [...packedNames].filter((n) => !readsOf.has(n));
  ok(unread.length === 0, 'data: every packed piece is read by some module', unread);
  ok(definedBy.has('StepCheckSkills') && definedBy.has('StepCheckSkillPrereqs') && readsOf.size > 40, 'data: the scan of the modules found the globals', [readsOf.size, definedBy.size]);
  const derived = PD.derived(byName.StepCheckSkillMap);
  ok(same(derived.StepCheckSkills, Object.fromEntries(skills.map((s) => [s.id, s.name]))) &&
    same(derived.StepCheckSkillPrereqs, Object.fromEntries(skills.filter((s) => (s.prerequisites || []).length).map((s) => [s.id, s.prerequisites]))), 'data: the skill names and prerequisites built from the map are the lists build.js used to write');

  // ------------------------------------------------------------------ 2. the built pages
  const shell = read('src/shell.html');
  const slots = (shell.match(/\/\*@@[A-Z_]+@@\*\//g) || []).map((m) => m.slice(4, -4));
  const mathTag = (shell.match(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@[0-9.]+\/lib\/browser\/math\.js"><\/script>/) || [])[0];
  ok(slots.indexOf('BOOT') >= 0 && slots.indexOf('BOOT') < slots.indexOf('ENGINE') && slots[slots.length - 1] === 'START' && slots[slots.length - 2] === 'APP' &&
    shell.indexOf('/*@@BOOT@@*/') < shell.indexOf(mathTag) && shell.indexOf(mathTag) < shell.indexOf('/*@@ENGINE@@*/'), 'shell: the start script first, then math.js, then the modules, the page logic last, then the start', slots);
  const EXPECT_ORDER = ['engine.js', 'problems.js', 'strings.js', 'skills (built from the skill map)', 'tree-config.js', 'progress.js', 'diagnostic.js', 'unlock.js', 'savecode.js', 'cardcode.js', 'game.js', 'tree-explorer-config.js',
    'tree-explorer.js', 'steps-config.js', 'steps.js', 'asking.js', 'session.js', 'links.js', 'printpack.js', 'brief.js', 'speak.js', 'glossary.js', 'pictures-config.js', 'pictures.js', 'visuals.js', 'examples.js', 'explore.js', 'fading.js', 'clicked.js', 'which.js',
    'find.js', 'lost.js', 'review.js', 'study.js', 'regents.js', 'look-config.js', 'look-icons.js', 'look-art.js', 'sound.js', 'app.js'];
  // Classroom-ready version 1 (K10, K24, K25): the teacher page holds no teacher word, no copy of src/problems.js (its
  // stories' hidden equations, the meaning questions' keys, the worked solutions) and no markup; it names every problem
  {
    const tp = fs.readFileSync(path.join(__dirname, '..', 'dist', 'teacher.html'), 'utf8');
    const word = String((require('../src/look-config.js').teachers || {}).word || '');
    ok(!word || tp.toLowerCase().indexOf(word.toLowerCase()) < 0, 'dist/teacher.html: the teacher word is printed nowhere');
    ok(tp.indexOf('StepCheckTeacherData') >= 0 && !/root\.StepCheckData\s*=/.test(tp) && !/\bsolution\s*:/.test(tp), 'dist/teacher.html: its own names and answers, no copy of src/problems.js');
    const blob = (tp.match(/root\.StepCheckTeacherData = (\{[\s\S]*?\});\s*\}\(/) || [])[1];
    const TDj = blob ? JSON.parse(blob) : null;
    const Dp = require('../src/problems.js');
    ok(TDj && Object.keys(TDj.problems).length === Dp.problems.length, 'dist/teacher.html: a name for every problem');
    ok(TDj && !/\[\s*(key|tag|skill|es)\b/.test(JSON.stringify(TDj.problems)), 'dist/teacher.html: no markup in any name');
    const stories = Dp.problems.filter((p) => p.story && p.target);
    ok(TDj && stories.every((p) => TDj.problems[p.id][0].indexOf(p.target) < 0), 'dist/teacher.html: no story is named by its hidden equation (' + stories.length + ' stories)');
    global.math = global.math || require('mathjs');
    const S2 = require('../src/engine.js');
    ok(TDj && Dp.problems.every((p) => { const P = S2.analyzeProblem(p.target || p.text); return !P.ok || TDj.answers[p.id] === String(P.answerText); }), 'dist/teacher.html: every answer is the engine\'s own answerText');
  }
  // step Q1: the page as it is published (scripts/live-page.js): the wrapper around the built page, the page itself untouched
  {
    const LP = require('../scripts/live-page.js'), page = read('dist/algebra-step-checker.html'), live = LP.wrap(page);
    ok(!/<!doctype/i.test(page.slice(0, 2000)), 'live page: the built page leaves its outer HTML out, so the wrapper is needed');
    ok(/^<!doctype html><html><head>/.test(live) && /<meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">/.test(live.slice(0, 400)) && live.trim().endsWith('</body></html>'), 'live page: a doctype, the viewport with the safe areas, and the end tags');
    ok(live === LP.HEAD + page + LP.TAIL, 'live page: nothing inside the page changes');
    ok([live, '<p>no</p>'].every((x) => { try { LP.wrap(x); return false; } catch (e) { return true; } }), 'live page: a page that has its outer HTML, or is not the build\'s, is refused');
  }
  for (const f of ['dist/standalone.html', 'dist/algebra-step-checker.html']) {
    if (!ok(fs.existsSync(path.join(ROOT, f)), f + ' is built (run npm run build first)')) continue;
    const html = read(f);
    const m = /StepCheckBoot\.data\((\{[\s\S]*?\})\);/.exec(html);
    if (!ok(!!m, f + ': the packed data is there')) continue;
    const blobs = JSON.parse(m[1]);
    ok(Object.keys(blobs).join() === values.map((v) => v.name).join(), f + ': one packed piece per data piece, in the list\'s order', Object.keys(blobs));
    values.forEach((v) => {
      let got = null;
      try { got = JSON.parse(zlib.gunzipSync(Buffer.from(blobs[v.name] || '', 'base64')).toString('utf8')); } catch (e) { got = 'error: ' + e.message; }
      ok(same(got, v.value), f + ': ' + v.name + ' unpacks (Node\'s own gunzip) to the data of ' + v.file);
    });
    // step Q10: the kinds the opening check-up plans from are in the page, one for each check-up item and bank problem,
    // and each is what the engine says about that very text (the page itself never asks the engine for them)
    {
      const EN = require('../src/engine.js'), DP = require('../src/problems.js'), un = (n) => { try { return PD.unpack(blobs[n]); } catch (e) { return null; } };
      const say = (text) => { const Pk = EN.analyzeProblem(text); return Pk.guessAs || Pk.kind || ''; };
      const it2 = (un('StepCheckDiagnosticItems') || { items: [] }).items, po2 = (un('StepCheckProblemPool') || { problems: [] }).problems, bk2 = un('StepCheckBankKinds') || {};
      const offKinds = it2.concat(po2).filter((q) => !q.kind || q.kind !== say(q.target || q.text)).map((q) => (q.id || q.skill) + ': ' + q.kind)
        .concat(DP.base.filter((p) => !bk2[p.id] || bk2[p.id] !== say(p.target || p.text)).map((p) => p.id + ': ' + bk2[p.id]));
      ok(it2.length > 1000 && po2.length > 1000 && DP.base.length >= 60 && offKinds.length === 0, f + ': every check-up item and bank problem carries its kind, the engine\'s own', [it2.length, po2.length, DP.base.length, offKinds.length, offKinds.slice(0, 4)]);
    }
    // nothing twice: no data global is also written as plain text, and a few long pieces of the data are not in the page
    ok(!/root\.StepCheck(ProblemPool|DiagnosticItems|SkillMap|SkillMapEs|Moves|Warmups|SkillVisuals|ExamplesData|ExamplesPool|GlossaryData|WhichItems|RegentsItems|RegentsReference) = [\[{]/.test(html), f + ': no data piece is also in the page as plain text');
    const pool = byName.StepCheckProblemPool, longTexts = [];
    (function walk(x) { if (longTexts.length >= 400) return; if (typeof x === 'string') { if (x.length >= 60) longTexts.push(x); } else if (x && typeof x === 'object') Object.keys(x).forEach((k) => walk(x[k])); }(pool));
    const plainHits = longTexts.filter((s) => html.indexOf(s) >= 0 || html.indexOf(JSON.stringify(s).slice(1, -1)) >= 0);
    ok(longTexts.length >= 100 && plainHits.length === 0, f + ': the pool\'s long texts are in the page only inside the packed piece', [longTexts.length, plainHits.slice(0, 2)]);
    ok(!/root\.StepCheckSkills = \{"/.test(html) && !/root\.StepCheckSkillPrereqs = \{"/.test(html) && /root\.StepCheckSkills = names; root\.StepCheckSkillPrereqs = pre;/.test(html), f + ': the skill names and prerequisites are built from the map, not written a second time');
    // the page's own small script builds them the way PD.derived does
    const shim = /StepCheckBoot\.add\("skills \(built from the skill map\)", \(function \(\) \{\n([\s\S]*?)\n\}\)\);/.exec(html);
    if (ok(!!shim, f + ': the block that builds the skill names is there')) {
      const sandbox = { self: { StepCheckSkillMap: byName.StepCheckSkillMap } };
      vm.runInNewContext(shim[1], sandbox);
      ok(same(sandbox.self.StepCheckSkills, derived.StepCheckSkills) && same(sandbox.self.StepCheckSkillPrereqs, derived.StepCheckSkillPrereqs), f + ': the page builds the same skill names and prerequisites as before');
    }
    // the modules, in the order they always ran in; math.js before them; the start last
    const added = []; const re = /StepCheckBoot\.add\("([^"]+)", \(function \(\) \{\n/g; let a;
    while ((a = re.exec(html))) added.push(a[1]);
    ok(same(added, EXPECT_ORDER), f + ': the modules stand in the order they always ran in', added);
    const iBoot = html.indexOf('root.StepCheckBoot = factory('), iData = html.indexOf('StepCheckBoot.data('), iMath = html.indexOf(mathTag), iFirst = html.indexOf('StepCheckBoot.add('), iStart = html.lastIndexOf('StepCheckBoot.start();');
    ok(iBoot > 0 && iBoot < iData && iData < iMath && iMath < iFirst && iFirst < iStart && html.slice(iStart).replace(/StepCheckBoot\.start\(\);|<\/script>|<\/body>|<\/html>|\s/g, '') === '', f + ': start script and data, then math.js, then the modules, then the start, and nothing after it');
    ok((html.match(/<script src=/g) || []).length === 1 && html.split(mathTag).length === 2 && !/<script[^>]+src=(?!"https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@)/.test(html) && !/<link[^>]+href="(?!https:\/\/fonts\.)/.test(html) && !/\bimport\s*\(|\bimportScripts\b|new Worker\(/.test(html),
      f + ': still one file plus the math.js line (no other script, no other file)');
    // (the student page's frame is <div class="page page--app"> since the presentation review: one frame for both tabs)
    const iPage = html.search(/<div class="page( [^"]*)?">/);
    ok(iPage > 0 && iPage < iBoot && /id="btn-check"/.test(html.slice(0, iBoot)), f + ': the page\'s frame comes before any script, so it shows while the data unpacks');
    ok(!/<!--/.test(html.slice(0, iBoot)), f + ': the notes of src/shell.html (<!-- -->) stay in the source');
    // the code is plain text (not compressed, not minified): a few lines of the source are there letter for letter
    ok(html.indexOf('  function compare(') >= 0 || html.indexOf("  var VERSION = '") >= 0, f + ': the code is readable as written (not compressed)');
    ok(html.indexOf(' * Algebra Step Checker: math engine (prototype)') < 0 && html.indexOf('Decides whether each line of a student\'s work follows from the problem.') < 0, f + ': the source\'s comments are not in the page');
    ok(html.indexOf(T.en['boot-old']) > 0 && html.indexOf(T.es['boot-old']) > 0 && html.indexOf(T.en['boot-load']) > 0 && html.indexOf(T.es['boot-load']) > 0, f + ': the two plain messages are in the start script, English and Spanish');
    // every module compiles as it stands in the page
    const bad = [];
    const blk = /<script>\n([\s\S]*?)\n<\/script>/g; let b;
    while ((b = blk.exec(html))) { try { new vm.Script(b[1]); } catch (e) { bad.push(e.message + ' in ' + b[1].slice(0, 40)); } }
    ok(bad.length === 0, f + ': every <script> block compiles', bad);
  }
  // the other pages are built as before: no start script, their code with its comments
  ['dist/teacher.html', 'dist/pictures-dev.html', 'dist/tree-explorer.html'].forEach((f) => {
    if (fs.existsSync(path.join(ROOT, f))) ok(read(f).indexOf('StepCheckBoot') < 0, f + ': built as before (no packed data, no start script)');
  });

  // ------------------------------------------------------------------ 3. the start of the page
  const bootSrc = read('src/boot.js');
  ok(!/=>|\blet\b|\bconst\b|`/.test(bootSrc), 'boot.js is plain ES5');
  // the ES5 modules (CLAUDE.md's list) call no built-in that came after ES5 (Number.isInteger, Object.assign, .includes(),
  // ...). src/engine.js is left out: it has its own (Number.isInteger, Math.hypot), for the engine's reviewer.
  const ES5_MODULES = ['problems', 'pictures', 'pictures-config', 'explore', 'fading', 'clicked', 'tree-config', 'tree-explorer', 'tree-explorer-config', 'progress', 'diagnostic', 'savecode', 'cardcode',
    'game', 'steps', 'steps-config', 'asking', 'visuals', 'examples', 'find', 'speak', 'glossary', 'review', 'session', 'regents', 'look-config', 'look-icons', 'look-art', 'sound', 'boot', 'reteach'];
  const LATER = /\bNumber\.(?:isInteger|isFinite|isNaN|isSafeInteger|EPSILON|parseFloat|parseInt)\b|\bObject\.(?:assign|entries|values|fromEntries)\b|\bArray\.(?:from|of)\b|\.(?:includes|startsWith|endsWith|padStart|padEnd|repeat|find|findIndex)\(|\bMath\.(?:hypot|sign|trunc|log10|log2|cbrt)\b/;
  const laterUses = ES5_MODULES.filter((n) => LATER.test(read('src/' + n + '.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
  ok(laterUses.length === 0, 'the ES5 modules call no built-in added after ES5', laterUses);
  // a config number has one home, its config file: these modules read it from there with no second copy as a fallback
  // (`x || 4`, `x == null ? 60 : x`, `typeof x === 'number' ? x : 0.9`), so the two can never drift apart (review 14c-8)
  const CONFIG_READS = { speak: ['rate', 'voiceWaitMs', 'maxChars'], diagnostic: ['maxQuestions', 'maxCards', 'secondsPerCard', 'maxStartHere'],
    which: ['mixedItems', 'passSort'], find: ['choices'], fading: ['tries'], explore: ['perTerm', 'shift', 'outside', 'perList', 'tries'], clicked: ['need'] };
  const copies = [];
  Object.keys(CONFIG_READS).forEach((n) => {
    const code = read('src/' + n + '.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    CONFIG_READS[n].forEach((k) => {
      const re = new RegExp('\\.' + k + '\\b\\)?\\s*(\\|\\|\\s*\\[?\\s*\\d|==\\s*null\\s*\\?\\s*\\[?\\s*\\d|\\.length\\s*\\?\\s*[\\w.]+\\s*:\\s*\\[?\\s*\\d|:\\s*\\[?\\s*\\d)');
      const m = code.match(new RegExp('[^\\n]{0,30}' + re.source + '[^\\n]{0,10}'));
      if (m) copies.push(n + '.js: ' + m[0].trim());
    });
  });
  ok(copies.length === 0, 'config numbers have no fallback copy in the modules that read them', copies);
  ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\(|XMLHttpRequest|sendBeacon|innerHTML|\beval\(|new Function/.test(bootSrc), 'boot.js stores nothing, sends nothing, and never turns text into code');
  const WORDS = { old: { en: T.en['boot-old'], es: T.es['boot-old'] }, load: { en: T.en['boot-load'], es: T.es['boot-load'] } };
  ok(Object.values(WORDS).every((w) => w.en && w.es && w.en !== w.es), 'the two messages are in src/strings.js, English and Spanish');
  // a stand-in page: .page with a masthead and two more children
  function fakeRoot(over) {
    const made = [];
    const el = (cls) => ({ className: cls || '', hidden: false, children: [], attrs: {}, textContent: '', setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); return c; },
      querySelectorAll() { return this._inner || []; } });
    const page = el('page');
    const mast = el('masthead'), tools = el('masthead__tools'), lede = el('lede');
    page.children.push(mast, el('views'), el('view'));
    page._inner = [tools, lede];
    const timers = [];
    const root = Object.assign({ DecompressionStream: DecompressionStream, Response: Response, Blob: Blob, Promise: Promise, atob: atob, Uint8Array: Uint8Array,
      setTimeout: (fn) => { timers.push(fn); return 0; }, location: { search: '' }, navigator: { language: 'en-US', languages: ['en-US'] },
      document: { querySelector: (q) => (q === '.page' ? page : null), createElement: (tag) => { const e = el(''); e.tag = tag; made.push(e); return e; } } }, over || {});
    return { root: root, page: page, mast: mast, tools: tools, lede: lede, made: made, timers: timers };
  }
  // Wait for the state, never for a length of time: until the start script says how it ended (B.ready or B.failed). The
  // unpacking runs beside this file, so on a busy machine it takes as long as it takes (a fixed 30 ms was too short
  // there). BOOT_LIMIT_MS is only for a start that never ends: the check then fails by name.
  const BOOT_LIMIT_MS = 60000;
  const ended = async (B, what) => {
    const until = Date.now() + BOOT_LIMIT_MS;
    while (!B.ready && !B.failed && Date.now() < until) await new Promise((r) => setTimeout(r, 2));
    ok(B.ready || !!B.failed, 'boot, ' + what + ': the start came to an end, ready or failed, within ' + BOOT_LIMIT_MS / 1000 + ' seconds');
  };
  // Only for what must NOT happen after that (a module that runs all the same, a promise left rejected): a few more turns.
  const extraTurn = () => new Promise((r) => setTimeout(r, 30));
  const unhandled = [];
  process.on('unhandledRejection', (e) => unhandled.push(String(e && e.message || e)));
  {
    // the usual start: data first, then the modules once and in order
    const F = fakeRoot(), B = makeBoot(F.root, WORDS), order = [];
    B.data({ A: PD.pack({ a: [1, 2, 3], s: 'x² − 5 ≥ ñ' }), Pool: PD.pack(byName.StepCheckProblemPool) });
    B.add('one', function () { order.push('one:' + JSON.stringify(F.root.A) + ':' + (F.root.Pool ? 'pool' : 'no pool')); });
    B.add('two', function () { order.push('two'); throw new Error('module two broke'); });
    B.add('three', function () { order.push('three:' + B.ready); });
    ok(order.length === 0 && B.ready === false && F.root.A === undefined, 'boot: nothing runs before start()');
    B.start(); B.start();
    ok(order.length === 0, 'boot: start() waits for the data');
    await ended(B, 'the usual start');
    ok(same(order, ['one:{"a":[1,2,3],"s":"x² − 5 ≥ ñ"}:pool', 'two', 'three:false']), 'boot: the data is on its globals before the first module; the modules run once, in order, and one that throws does not stop the rest', order);
    ok(B.ready === true && B.failed === '' && same(F.root.Pool, byName.StepCheckProblemPool), 'boot: ready after the last module; the pool unpacked whole (math signs and Spanish letters too)');
    let thrown = null;
    try { F.timers.forEach((fn) => fn()); } catch (e) { thrown = e.message; }
    ok(F.timers.length === 1 && thrown === 'module two broke', 'boot: the module\'s error is thrown again on its own, so it is reported like a script\'s error', [F.timers.length, thrown]);
    ok(F.made.length === 0 && !F.page.children.some((c) => c.hidden), 'boot: no message and nothing hidden when the page starts');
    B.add('late', function () { order.push('late'); }); B.start(); await extraTurn();
    ok(order.indexOf('late') < 0, 'boot: nothing runs twice or after the start');
  }
  {
    // a browser too old: the plain message, English then Spanish, no module runs
    for (const c of [{ over: {}, lang: 'en' }, { over: { location: { search: '?lang=es' } }, lang: 'es' }, { over: { navigator: { language: 'es-MX', languages: ['es-MX', 'en'] } }, lang: 'es' },
      { over: { location: { search: '?x=1&lang=en' }, navigator: { language: 'es-MX' } }, lang: 'en' }]) {
      const F = fakeRoot(Object.assign({ DecompressionStream: undefined }, c.over)), B = makeBoot(F.root, WORDS);
      let ran = 0;
      B.data({ A: PD.pack([1]) }); B.add('one', function () { ran++; }); B.start(); await ended(B, 'no DecompressionStream'); await extraTurn();
      const box = F.page.children[F.page.children.length - 1];
      ok(B.failed === 'old' && B.ready === false && ran === 0, 'boot, no DecompressionStream (' + JSON.stringify(c.over) + '): the page does not start', [B.failed, ran]);
      ok(F.made.length === 2 && box.attrs.role === 'alert' && box.attrs.lang === c.lang && box.id === 'boot-msg' && box.children[0].textContent === WORDS.old[c.lang], 'boot, no DecompressionStream: the plain message in ' + c.lang, [box.attrs, box.children[0] && box.children[0].textContent]);
      ok(!F.mast.hidden && F.page.children.filter((k) => k !== box && k !== F.mast).every((k) => k.hidden) && F.tools.hidden && F.lede.hidden, 'boot, no DecompressionStream: the title stays, everything that needs the app is hidden');
    }
  }
  {
    // data that does not unpack: the other message, no module runs, nothing uncaught
    const F = fakeRoot({ location: { search: '?lang=es' } }), B = makeBoot(F.root, WORDS);
    let ran = 0;
    B.data({ A: PD.pack([1]), Bad: Buffer.from('this is not gzip at all').toString('base64') });
    await ended(B, 'data that does not unpack');
    B.add('one', function () { ran++; }); B.start(); await extraTurn();
    const box = F.page.children[F.page.children.length - 1];
    ok(B.failed === 'load' && ran === 0 && box.children[0].textContent === WORDS.load.es && F.made.length === 2, 'boot, data that does not unpack: the "load it again" message, and the page does not start', [B.failed, ran]);
    const G = fakeRoot(), B2 = makeBoot(G.root, WORDS);
    B2.data({ A: PD.pack([1]).slice(0, 20) + '!!!' }); B2.start(); await ended(B2, 'text that is not base64');   // not even base64
    ok(B2.failed === 'load' && G.made.length === 2 && G.page.children[G.page.children.length - 1].children[0].textContent === WORDS.load.en,
      'boot, text that is not base64: the "load it again" message (a damaged page, not an old browser), not an error', B2.failed);
    // a piece cut short at a length base64 never has (1 more than a multiple of 4): the same message
    const cut = PD.pack([1, 2, 3]).replace(/=+$/, ''), G2 = fakeRoot(), B2b = makeBoot(G2.root, WORDS);
    B2b.data({ A: cut.slice(0, cut.length - cut.length % 4 - 3) }); B2b.start(); await ended(B2b, 'a piece cut short');
    ok((cut.length - cut.length % 4 - 3) % 4 === 1 && B2b.failed === 'load' && G2.made.length === 2, 'boot, a piece cut short in the middle of a base64 group: the "load it again" message', B2b.failed);
    const H = fakeRoot(), B3 = makeBoot(H.root, WORDS);
    B3.data({ A: zlib.gzipSync(Buffer.from('{"not": json')).toString('base64') }); B3.start(); await ended(B3, 'unpacked text that is not JSON');
    ok(B3.failed === 'load', 'boot, unpacked text that is not JSON: the message', B3.failed);
  }
  // K11 (Simplify review, proof track): the "Loading…" line. In the built pages it comes before the fonts and the
  // stylesheet, in both languages, with system colors and no motion; boot.js narrows it to the page's language, never
  // writes the Feedback box, and removes it on ready and in fail(). Every static text of src/shell.html is its string.
  {
    for (const f of ['dist/standalone.html', 'dist/algebra-step-checker.html']) {
      const page = read(f), at = page.indexOf('id="boot-line"'), fonts = page.indexOf('fonts.googleapis.com'), style = page.indexOf('<style>\n');
      ok(at > 0 && at < fonts && at < style, 'K11: ' + f + ': the loading line comes before the fonts and the stylesheet', [at, fonts, style]);
      const tag = (/<div id="boot-line"[^>]*>[\s\S]*?<\/div>/.exec(page) || [''])[0], st = (/<style id="boot-css">\n([\s\S]*?)\n<\/style>/.exec(page) || ['', ''])[1];
      ok(/role="status"/.test(tag) && tag.indexOf(T.en['boot-wait']) > 0 && tag.indexOf('<span lang="es">' + T.es['boot-wait'] + '</span>') > 0, 'K11: ' + f + ': the line is a status with boot-wait in English and Spanish', tag);
      // changed on purpose (step Q10): the line had system colors on a white page; now the page wears its own desk color from
      // the first bytes. The two colors are the tokens, with the tokens' own values for the moment before the sheet is there
      const DT = require('../scripts/design-tokens.js'), TK = DT.load(), li = DT.theme(TK, 'light', 'teal'), dk = DT.theme(TK, 'dark', 'teal');
      const colorOf = (t) => 'background: var(--desk, ' + t.desk + '); color: var(--ink, ' + t.ink + ');';
      ok(st.indexOf('.is-booting { ' + colorOf(li) + ' }') >= 0 && st.indexOf('@media (prefers-color-scheme: dark) { .is-booting { ' + colorOf(dk) + ' } }') >= 0 && (st.match(/#[0-9a-f]{3,8}\b/gi) || []).length === 4 && !/rgb\(|hsl\(/.test(st),
        'Q10: ' + f + ': the loading frame wears the page\'s own desk and ink, light and dark, and no other color', st);
      ok(/#boot-line \{ position: fixed;/.test(st) && /align-items: center; justify-content: center/.test(st) && !/animation|transition/.test(st) && !/\dpx/.test(st), 'K11: ' + f + ': the line sits in the middle, takes no room, has rem sizes and no motion', st);
      ok(/\.is-booting \.page > \*:not\(\.masthead\):not\(\.boot-msg\), \.is-booting \.masthead \.views, \.is-booting \.masthead \.lede \{ display: none !important; \}/.test(st) && /\.is-booting \.masthead \.masthead__top \{ visibility: hidden; \}/.test(st),
        'Q10: ' + f + ': while it loads the tabs, the sheet and the footer are hidden, so only the title and the line show', st);
      // the class that hides them is put on by a line of script before anything it hides: no script, nothing hidden
      const put = page.indexOf('<script>document.documentElement.className += " is-booting";</script>');
      ok(put > 0 && put < at && put < page.indexOf('<div class="page') && !/<html[^>]*is-booting/.test(page), 'Q10: ' + f + ': the page with no JavaScript is not hidden');
      // the font rules never hold the page back: fetched as a print style, switched on when they are here
      const sheets = page.match(/<link[^>]+rel="stylesheet"[^>]*>/g) || [];
      ok(sheets.length === 1 && /media="print" onload="this\.media='all'" href="https:\/\/fonts\.googleapis\.com\/css2\?/.test(sheets[0]), 'Q10: ' + f + ': the font stylesheet does not block the page', sheets);
      ok((page.match(/id="boot-line"/g) || []).length === 1 && /<noscript><style>#boot-line \{ display: none; \}<\/style><\/noscript>/.test(page), 'K11: ' + f + ': one line, hidden with no JavaScript');
    }
    const sa = read('dist/standalone.html'), head = sa.slice(sa.indexOf('<head>'), sa.indexOf('</head>'));
    ok(head.indexOf('<div') < 0 && /<\/title>\n?$/.test(head), 'K11: the standalone\'s head holds only the meta tags and the title', head.slice(-80));
    // boot.js with a fake line
    const mk = (over) => {
      const F = fakeRoot(over), line = { textContent: 'Loading… · Cargando…', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, parentNode: null }, fb = { textContent: '' };
      const holder = { removeChild(c) { c.parentNode = null; holder.gone = true; } };
      line.parentNode = holder;
      F.root.document.documentElement = { className: 'a is-booting b' };
      F.root.document.getElementById = (id) => (id === 'boot-line' ? (line.parentNode ? line : null) : id === 'feedback-body' ? fb : null);
      return { F, line, fb, holder };
    };
    const W2 = Object.assign({}, WORDS, { wait: { en: T.en['boot-wait'], es: T.es['boot-wait'] } });
    {
      const X = mk({ location: { search: '?lang=es' } }), B = makeBoot(X.F.root, W2);
      B.data({ A: PD.pack([1]) });
      ok(X.line.textContent === T.es['boot-wait'] && X.line.attrs.lang === 'es' && X.fb.textContent === '', 'K11: boot.js narrows the line to the page\'s language and leaves the Feedback box empty', [X.line.textContent, X.line.attrs, X.fb.textContent]);
      B.add('one', function () {}); B.start(); await ended(B, 'the loading line, a page that starts');
      // changed on purpose (step Q10): the line went on ready, a few seconds before the first screen was drawn; it now goes
      // with the frame when the page says that screen is there
      ok(B.ready && !X.holder.gone && X.F.root.document.documentElement.className === 'a is-booting b', 'Q10: ready is not yet a screen: the loading frame stays');
      B.shown();
      ok(X.holder.gone === true && X.F.root.document.documentElement.className === 'a b', 'Q10: the line and the frame go together when the first screen is drawn', X.F.root.document.documentElement.className);
      B.shown();
      ok(X.F.root.document.documentElement.className === 'a b' && X.F.made.length === 0, 'Q10: shown() twice does nothing more');
    }
    // step Q8: the title is in the page's language while it loads (a Spanish page began with the English title, then changed it)
    {
      const built = /StepCheckBoot = factory\(root, (\{[^\n]*?\})\);/.exec(read('dist/standalone.html')), BW = built ? JSON.parse(built[1]) : {};
      for (const lg of ['en', 'es']) {
        const X = mk({ location: { search: '?lang=' + lg } }), h1 = ['Algebra ', 'Step', ' Checker'].map((x) => ({ textContent: x })), old = X.F.root.document.querySelectorAll;
        X.F.root.document.querySelectorAll = function (q) { return /h1/.test(q) ? h1 : old.apply(this, arguments); };
        makeBoot(X.F.root, Object.assign({}, W2, { title: BW.title })).data({ A: PD.pack([1]) });
        ok(h1.map((x) => x.textContent).join('') === T[lg]['title-a'] + T[lg]['title-b'] + T[lg]['title-c'] && X.F.root.document.documentElement.lang === lg, 'Q8 (' + lg + '): the title is in the page\'s language from the start, and the page says which language it is', [h1.map((x) => x.textContent), X.F.root.document.documentElement.lang]);
      }
    }
    for (const kind of ['old', 'load']) {
      const X = mk(kind === 'old' ? { DecompressionStream: undefined } : {}), B = makeBoot(X.F.root, W2);
      B.data(kind === 'old' ? { A: PD.pack([1]) } : { A: 'not base64 !!' }); B.start(); await ended(B, 'the loading line, a page that cannot start (' + kind + ')');
      ok(B.failed === kind && X.holder.gone === true && X.F.root.document.documentElement.className === 'a b', 'K11: the line (and the loading frame) is gone when the page cannot start (' + kind + ')', [B.failed, X.holder.gone]);
    }
    // step Q10: the page's own module breaks as it loads: it will draw no first screen, so the page says so
    {
      const X = mk(), B = makeBoot(X.F.root, W2);
      B.data({ A: PD.pack([1]) });
      B.add('one', function () {}); B.add('app.js', function () { throw new Error('app.js broke'); }); B.start(); await ended(B, 'the page itself breaks');
      ok(B.failed === 'load' && B.ready === false && X.holder.gone === true && X.F.made.length === 2 && X.F.made[1].textContent === WORDS.load.en, 'Q10: the page\'s own code breaks as it loads: the "load it again" message, never "Loading…" for good', [B.failed, X.F.made.length]);
    }
    // step Q10, the watchdog: a math.js host that never answers holds the page before its modules. After the config's wait the
    // page's own message comes, with its button; math.js that comes after all takes it away and the page starts
    {
      const LC = require('../src/look-config.js').boot, ms = LC.mathWaitMs;
      ok(ms >= 10000 && ms <= 20000, 'Q10: the wait for math.js is about 15 seconds (src/look-config.js boot.mathWaitMs)', ms);
      ok(read('src/boot.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').indexOf(String(ms)) < 0, 'Q10: boot.js has no copy of the number');
      const built = /StepCheckBoot = factory\(root, (\{[^\n]*?\})\);/.exec(read('dist/standalone.html')), BW = built ? JSON.parse(built[1]) : {};
      ok(BW.mathWaitMs === ms && BW.math && BW.math.en === T.en['no-math'] && BW.math.es === T.es['no-math'] && BW.again.en === T.en['no-math-reload'] && BW.again.es === T.es['no-math-reload'], 'Q10: the built start script has the wait and the page\'s own words for it', BW);
      const WD = Object.assign({}, W2, { math: BW.math, again: BW.again, mathWaitMs: ms });
      const mkW = (over) => { const X = mk(over); const set = [], off = []; X.F.root.setTimeout = (fn, t) => { set.push([fn, t]); return set.length; }; X.F.root.clearTimeout = (id) => { off.push(id); };
        X.F.page.appendChild = function (c) { this.children.push(c); c.parentNode = this; return c; }; X.F.page.removeChild = function (c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; };
        return Object.assign(X, { set, off, box: () => X.F.page.children.filter((c) => c.id === 'no-math') }); };
      for (const lg of ['en', 'es']) {
        const X = mkW({ location: { search: '?lang=' + lg, reload() { this.again = true; } } }), B = makeBoot(X.F.root, WD);
        B.data({ A: PD.pack([1]) });
        ok(X.set.length === 1 && X.set[0][1] === ms && X.box().length === 0, 'Q10 (' + lg + '): the start waits for math.js with one timer of the config\'s length');
        X.set[0][0]();
        const b = X.box()[0];
        ok(b && b.attrs.role === 'alert' && b.attrs.lang === lg && /boot-msg/.test(b.className) && b.children[0].textContent === T[lg]['no-math'] && b.children[1].textContent === T[lg]['no-math-reload'] && X.line.hidden === true && !X.holder.gone,
          'Q10 (' + lg + '): math.js never came: the plain message as an alert, with the button, in place of "Loading…"', b && [b.attrs, b.children.map((c) => c.textContent)]);
        ok(B.failed === '' && X.F.root.document.documentElement.className === 'a is-booting b', 'Q10 (' + lg + '): the page still waits underneath, its dead controls hidden');
        b.children[1].onclick();
        ok(X.F.root.location.again === true, 'Q10 (' + lg + '): the button loads the page again');
        // it comes after all
        X.F.root.math = {}; let ran = 0;
        B.add('app.js', function () { ran++; B.shown(); }); B.start();
        ok(X.box().length === 0 && X.line.hidden === false, 'Q10 (' + lg + '): math.js comes late: the message goes, "Loading…" is back');
        await ended(B, 'math.js that came late');
        ok(B.ready && ran === 1 && X.holder.gone === true && X.box().length === 0, 'Q10 (' + lg + '): and the page starts as always');
      }
      {
        // math.js is here but the rest of the page is still on its way: no message about math.js; a page that started: no timer left
        const X = mkW(), B = makeBoot(X.F.root, WD);
        B.data({ A: PD.pack([1]) }); X.F.root.math = {}; X.set[0][0]();
        ok(X.box().length === 0 && X.line.hidden !== true, 'Q10: math.js is here when the wait ends: no message, still "Loading…"');
        const Y = mkW(), C = makeBoot(Y.F.root, WD);
        C.data({ A: PD.pack([1]) }); C.add('app.js', function () { C.shown(); }); C.start(); await ended(C, 'the wait of a page that starts');
        ok(Y.off.indexOf(1) >= 0 && Y.box().length === 0, 'Q10: a page that started stops its watchdog');
        const Z = mkW({ DecompressionStream: undefined }), E = makeBoot(Z.F.root, WD);
        E.data({ A: PD.pack([1]) }); await ended(E, 'an old browser with the watchdog'); Z.set.forEach((s) => s[0]());
        ok(E.failed === 'old' && Z.box().length === 0, 'Q10: a browser that is too old gets its own message only');
      }
    }
    // the frame's static words are the strings' (so the wording rules hold for them too)
    const shell = read('src/shell.html'), dec = (x) => x.replace(/&rsquo;/g, '’').replace(/&lsquo;/g, '‘').replace(/&middot;/g, '·').replace(/&hellip;/g, '…').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&times;/g, '×').replace(/&minus;/g, '−');
    let n = 0; const differ = [];
    shell.replace(/<([a-z0-9]+)[^>]*\bdata-i18n="([^"]+)"[^>]*>([^<]*)<\/\1>/g, (m, tg, key, text) => { n++; if (T.en[key] != null && dec(text).trim() !== String(T.en[key]).trim()) differ.push(key + ': ' + text); return m; });
    ok(n >= 40 && differ.length === 0, 'K11: every static data-i18n text of src/shell.html is its English string (' + n + ' read)', differ);
  }
  await extraTurn();
  ok(unhandled.length === 0, 'boot: no promise is left rejected with nobody listening', unhandled);

  // ------------------------------------------------------------------ 4. the comment stripper
  const run = (code) => { try { return JSON.stringify(vm.runInNewContext(code, {})); } catch (e) { return 'throws ' + e.message; } };
  const B = '`';
  const HARD = [
    // [name, code, comments that must be gone, text that must stay]
    ['a URL in a string', 'var u = "https://example.test/a//b"; // gone-1\nvar v = \'http://x.test/*y*/\'; /* gone-2 */ [u, v]', ['gone-1', 'gone-2'], ['https://example.test/a//b', 'http://x.test/*y*/']],
    ['quotes inside quotes', 'var a = "it\'s // not"; var b = \'say "/* no */"\'; var c = "back\\\\"; // gone\n[a, b, c]', ['gone'], ['it\'s // not', 'say "/* no */"']],
    ['an escaped quote before //', 'var a = "x\\"//y"; var b = \'x\\\'//y\'; // gone\n[a, b]', ['gone'], ['x\\"//y', 'x\\\'//y']],
    ['a regular expression with slashes', 'var r = /\\/\\/[^/]*$/g; var s = /[/*]+\\//; // gone\n[r.source, s.source, "a//b".replace(r, "")]', ['gone'], ['/\\/\\/[^/]*$/g', '/[/*]+\\//']],
    ['a regular expression that looks like a comment start', 'var r = /a\\/*b/; /* gone */ var t = "x".split(/\\//); [r.test("a//b"), t]', ['gone'], ['/a\\/*b/', '.split(/\\//)']],
    ['division, not a regular expression', 'var a = 8, b = 2, c = 2; var d = a / b / c; // gone\nvar e = (a) / 2 /* gone-2 */ / 2; var f = [a][0] / 4; [d, e, f]', ['gone', 'gone-2'], ['a / b / c']],
    ['a regular expression after a keyword and a sign', 'function f(s) { return /\\/\\*x/.test(s); } var g = !/\\/\\//.test("a"); // gone\n[f("/*x"), g, typeof /\\/\\//]', ['gone'], ['return /\\/\\*x/.test', '!/\\/\\//.test']],
    ['template text', 'var n = 2; var t = ' + B + 'a // not ${n /* gone */ + 1} /* not */ ${"//" + n}' + B + '; // gone-2\nt', ['gone-2', '/* gone */'], ['a // not ', ' /* not */ ', '"//" + n']],
    ['template text over lines, with a nested one', 'var k = 3;\nvar t = ' + B + 'line 1 // stays\n  /* stays */ ${k > 2 ? ' + B + 'in ${k} // too' + B + ' : "}"}\n   \n// stays too' + B + ';\n// gone\nt', ['// gone'], ['line 1 // stays', '/* stays */', '// too', '\n   \n// stays too']],
    ['braces inside ${ }', 'var o = { a: 1 }; var t = ' + B + '${ { a: 2 }.a + (function () { return 1; /* gone */ }()) } // stays' + B + '; t', ['gone'], ['} // stays']],
    ['a comment with a line break after return', 'function f() { return /* gone\n gone */ 1; }\nfunction g() { return 2 /* gone-3 */; }\n[f(), g()]', ['gone'], ['return']],
    ['comments between code', 'var a = 1 /* gone */ + /* gone-2 */ 2; var b = a/* gone-3 */+a; var c = a /*gone-4*/ / /*gone-5*/ b; [a, b, c]', ['gone'], ['var a = 1', '2;']],
    ['a line that is only a comment, and one in a call', 'var list = [\n  // gone\n  1,\n  /* gone-2 */\n  2, // gone-3\n  3\n];\nvar s = String(/* gone-4 */ list.length);\n[list, s]', ['gone'], ['1,', '2,']],
    ['x++ / y and a /= b', 'var x = 4, y = 2; var z = x++ / y; /* gone */ x /= 2; // gone-2\n[x, z]', ['gone'], ['x++ / y', 'x /= 2']],
    ['a string kept over a line with \\', 'var s = "a // b \\\n c /* d */ e"; // gone\ns', ['gone'], ['a // b ', ' c /* d */ e']],
    ['words that hold keywords', 'var returns = 6, inn = 2; var q = returns / inn / 1; // gone\nq', ['gone'], ['returns / inn / 1']],
    ['no comments at all', 'var a = "//"; a', [], ['var a = "//"; a']]
  ];
  const results = strip.safeStripAll(HARD.map((h) => h[1]));
  HARD.forEach((h, i) => {
    const r = results[i];
    ok(run(r.code) === run(h[1]) && !/^throws/.test(run(h[1])), 'strip, ' + h[0] + ': the program gives the same answer', [run(h[1]), run(r.code)]);
    ok(r.stripped && h[2].every((g) => r.code.indexOf(g) < 0), 'strip, ' + h[0] + ': the comments are gone', r.stripped ? r.code : r.why);
    ok(h[3].every((k) => r.code.indexOf(k) >= 0), 'strip, ' + h[0] + ': strings, regular expressions and template text are untouched', r.code);
    ok(r.saved === Buffer.byteLength(h[1]) - Buffer.byteLength(r.code), 'strip, ' + h[0] + ': the bytes saved are counted');
  });
  // code the reader cannot follow is given back as it was, with the reason
  const odd = strip.safeStripAll(['var a = "never closed; // x', 'var o = {} / 1 + \'/\' + \'//oops\' + 2; // real\no', 'var ok = 1; // gone\nok']);
  ok(!odd[0].stripped && odd[0].code === 'var a = "never closed; // x' && /string/.test(odd[0].why), 'strip: code it cannot read is left as it was, with the reason', odd[0].why);
  ok(run(odd[1].code) === run('var o = {} / 1 + \'/\' + \'//oops\' + 2; // real\no') && odd[1].code.indexOf('//oops') > 0, 'strip: a division the reader takes for a regular expression never costs a string', [odd[1].stripped, odd[1].why, odd[1].code]);
  ok(odd[2].stripped && odd[2].code === 'var ok = 1;\nok', 'strip: one file left alone does not stop the next one', odd[2]);
  // V8's check itself: blanking a real comment is the same program; blanking inside a string, a regular expression or
  // template text is not, even when the code still compiles
  const blankAt = (code, piece) => { const i = code.indexOf(piece); return code.slice(0, i) + piece.replace(/./g, ' ') + code.slice(i + piece.length); };
  const V = 'var a = "x /* y */ z"; /* real */ var r = /a\\/\\/b/; var t = ' + B + 'p // q ${a} /* r */' + B + '; function f() { return "in /* f */ here"; } [a, r, t]';
  const sameP = strip.samePrograms([V, V, V, V, V, V], [blankAt(V, '/* real */'), blankAt(V, '/* y */'), blankAt(V, '\\/\\/'), blankAt(V, '// q'), blankAt(V, '/* r */'), blankAt(V, '/* f */')]);
  ok(same(sameP, [true, false, false, false, false, false]), 'V8\'s check: a blanked comment is the same program; a blanked piece of a string, of a regular expression, of template text or of a string inside a function is not', sameP);
  ok(strip.sameProgram('var a = 1;', 'var a = 1; ') === false && strip.sameProgram('var a = (', 'var a = (') === false, 'V8\'s check: a different length or code that does not compile is never "the same"');
  // on the real source: one changed letter inside a string of each file changes what V8 compiled; one inside a comment does not
  const real = ['src/strings.js', 'src/app.js', 'src/engine.js'].map((f) => ({ f: f, code: read(f) }));
  const mutants = [];
  real.forEach((x) => {
    const lines = x.code.split('\n');
    // the places to change: [line, column] of one letter, found by a pattern whose first group ends at that letter
    const pick = (re, n) => {
      const hits = [];
      lines.forEach((l, i) => { const m = re.exec(l); if (m) hits.push({ line: i, col: m.index + m[1].length - 1 }); });
      return [Math.floor(hits.length / 5), Math.floor(hits.length / 2), hits.length - 3].slice(0, n).map((k) => hits[Math.max(0, k)]).filter(Boolean);
    };
    const change = (h, kind) => { const copy = lines.slice(); const l = copy[h.line]; copy[h.line] = l.slice(0, h.col) + (l[h.col] === 'q' ? 'k' : 'q') + l.slice(h.col + 1); mutants.push({ f: x.f, kind: kind, code: copy.join('\n'), orig: x.code }); };
    pick(/(^\s+'[a-z0-9-]+': '[A-Za-z]{3})/, 3).forEach((h) => change(h, 'string'));   // a letter inside a quoted value
    pick(/(^[^'"`]*[(=!] ?\/\^?[a-z]{2})[a-z]*[^'"`\/]*\/[gi]*\.test\(/, 2).forEach((h) => change(h, 'regex'));   // a letter inside /word.../.test(
    pick(/(^\s*(?:\/\/|\*) [A-Za-z]{4})/, 1).forEach((h) => change(h, 'comment'));
  });
  const fpOrig = {};
  real.forEach((x) => { fpOrig[x.f] = strip.fingerprints([x.code])[0]; });
  const seen = { string: 0, regex: 0, comment: 0 };
  mutants.forEach((mu) => {
    const fp = strip.fingerprints([mu.code])[0];
    seen[mu.kind]++;
    if (mu.kind === 'comment') ok(fp === fpOrig[mu.f], 'V8\'s check on ' + mu.f + ': a changed letter in a comment is the same program');
    else ok(fp !== fpOrig[mu.f], 'V8\'s check on ' + mu.f + ': a changed character in a ' + mu.kind + ' is noticed');
  });
  ok(seen.string >= 6 && seen.regex >= 2 && seen.comment >= 3, 'V8\'s check: strings, regular expressions and comments of the real files were tried', seen);
  // and the real files strip: every one confirmed by V8, smaller, compiling
  const srcFiles = EXPECT_ORDER.filter((n) => /\.js$/.test(n)).concat(['boot.js']);
  const stripped = strip.safeStripAll(srcFiles.map((n) => read('src/' + n)));
  const kept = srcFiles.filter((n, i) => !stripped[i].stripped);
  ok(kept.length === 0, 'strip: every module of the page is confirmed by V8 and goes into the page without its comments', kept.map((n) => n + ': ' + stripped[srcFiles.indexOf(n)].why));
  ok(stripped.every((r, i) => r.code.length < read('src/' + srcFiles[i]).length && !/^\s*\/\/ |^\s*\/\*/m.test(r.code.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""'))), 'strip: no line of the page\'s code starts with a comment any more');
  const savedKB = stripped.reduce((n, r) => n + r.saved, 0) / 1024;

  // ------------------------------------------------------------------ K27: dist/full.html, the full page, is the student
  // page with one line added in its look-config slot: core.on false there, true on the student pages, every other key the same
  let fullNote = 'dist/full.html not built';
  if (fs.existsSync(path.join(ROOT, 'dist/full.html'))) {
    const sa = read('dist/standalone.html'), fu = read('dist/full.html'), saL = sa.split('\n'), fuL = fu.split('\n');
    let at = 0;
    while (at < saL.length && saL[at] === fuL[at]) at++;
    ok(fuL.length === saL.length + 1 && fuL.slice(at + 1).join('\n') === saL.slice(at).join('\n'), 'K27: dist/full.html is dist/standalone.html with one line added', [fuL.length - saL.length, at]);
    ok(fuL[at] === "(function (r) { if (r && r.StepCheckLookConfig && r.StepCheckLookConfig.core) r.StepCheckLookConfig.core.on = false; }(typeof self !== 'undefined' ? self : this));", 'K27: the added line turns core off and nothing else', fuL[at]);
    const slotOf = (text) => {
      const head = 'StepCheckBoot.add("look-config.js", (function () {\n', a = text.indexOf(head), ends = a < 0 ? [] : [text.indexOf('StepCheckBoot.add(', a + head.length), text.indexOf('</script>', a + head.length)].filter((x) => x >= 0), b = ends.length ? Math.min.apply(null, ends) : -1;
      if (a < 0 || b < 0) return null;
      const body = text.slice(a + head.length, b).replace(/\s+$/, '');
      return /\n\}\)\);$/.test(body) ? body.slice(0, -5) : null;
    };
    const runSlot = (code) => { const box = { self: {} }; box.self.self = box.self; vm.runInNewContext('var self = this.self; (function () {\n' + code + '\n}).call(self);', box); return box.self.StepCheckLookConfig; };
    const pagesCfg = [['dist/standalone.html', sa], ['dist/algebra-step-checker.html', read('dist/algebra-step-checker.html')], ['dist/full.html', fu]].map(([f, text]) => {
      const code = slotOf(text);
      ok(!!code, 'K27: ' + f + ' has its look-config slot');
      let cfg = null;
      try { cfg = code ? runSlot(code) : null; } catch (e) { ok(false, 'K27: ' + f + '\'s look-config slot runs in Node', e.message); }
      return [f, cfg];
    });
    const [[, cS], [, cA], [, cF]] = pagesCfg;
    // since December 18, 2026 the student pages follow the config's own core.on (false: the full app, the owner's choice)
    const LCfg = require('../src/look-config.js');
    ok(!!(cS && cS.core && cS.core.on === LCfg.core.on), 'K27: core.on on dist/standalone.html is the config\'s (' + LCfg.core.on + ')');
    ok(!!(cA && cA.core && cA.core.on === LCfg.core.on), 'K27: core.on on dist/algebra-step-checker.html is the config\'s (' + LCfg.core.on + ')');
    ok(!!(cF && cF.core && cF.core.on === false), 'K27: core.on is false on dist/full.html');
    const rest = (c) => { const x = JSON.parse(JSON.stringify(c || {})); if (x.core) delete x.core.on; return x; };
    ok(same(rest(cS), rest(cF)) && same(rest(cS), rest(cA)), 'K27: every other key of the look config is the same on the three pages');
    fullNote = 'dist/full.html = standalone + 1 line at line ' + (at + 1);
  }

  // the stylesheets' comments (scripts/strip-css.js, "Marked Work" December 2026): hard cases, then every stylesheet. The
  // stripped sheet must have the very same tokens as the source, the same text as a plain removal of the comments
  // (independent of the tokenizer; valid here because no source sheet has "/*" inside a string or url(), checked
  // first), no comment left, and it must be what the built pages carry
  {
    const SC = require('../scripts/strip-css.js');
    const CSS_HARD = [
      ['a{content:"/* no */"}', 'a{content:"/* no */"}'],
      ["a{content:'*/ x /*'}", "a{content:'*/ x /*'}"],
      ['a{background:url(data:x/*y*/z)}', 'a{background:url(data:x/*y*/z)}'],
      ['a{background:url( "p/*q*/r" )}', 'a{background:url( "p/*q*/r" )}'],
      ['a/* x */b{}', 'a b{}'],
      ['a{color:red/* x */;}', 'a{color:red;}'],
      ['a{content:"\\"/*"}/* y */', 'a{content:"\\"/*"}'],
      ['/* only */\n\n.x{}', '.x{}']
    ];
    CSS_HARD.forEach(([inp, want]) => ok(SC.strip(inp).trim() === want, 'css strip: ' + JSON.stringify(inp) + ' gives ' + JSON.stringify(want), SC.strip(inp)));
    ['style.css', 'pictures.css', 'tree-explorer.css', 'teacher.css'].forEach((f) => {
      const srcCss = read(path.join('src', f)), out = SC.strip(srcCss);
      ok(!SC.tokens(srcCss).some((t) => /^["']|^url\(/i.test(t) && /\/\*|\*\//.test(t)), 'css strip: src/' + f + ' has no "/*" inside a string or url() (the plain-removal check below relies on it)');
      ok(JSON.stringify(SC.tokens(srcCss)) === JSON.stringify(SC.tokens(out)), 'css strip: src/' + f + ' keeps every token (rules, selectors, declarations)');
      const plain = srcCss.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ''), got = out.replace(/\s+/g, '');
      ok(plain === got, 'css strip: src/' + f + ' is the source with its comments removed and nothing else');
      ok(!/\/\*/.test(out.replace(/(["'])(?:(?!\1)[^\\]|\\.)*\1/g, '')), 'css strip: no comment is left in src/' + f + ' once stripped');
      const pages = f === 'teacher.css' ? ['dist/teacher.html'] : f === 'style.css' ? ['dist/standalone.html', 'dist/teacher.html', 'dist/tree-explorer.html'] : ['dist/standalone.html'];
      pages.forEach((pg) => ok(read(pg).indexOf(out.trim()) >= 0, 'css strip: ' + pg + ' carries src/' + f + ' stripped'));
    });
  }

  fails.forEach((f) => console.log('FAIL build: ' + f));
  console.log('Full page (K27): ' + fullNote);
  console.log('Build: ' + values.length + ' data pieces, ' + srcFiles.length + ' code files (' + savedKB.toFixed(0) + ' KB of comments left out), ' + HARD.length + ' hard cases for the comment stripper, ' + mutants.length +
    ' changed characters tried on V8\'s check; ' + checks + ' checks: ' + (fails.length ? fails.length + ' failed' : 'all pass'));
  process.exitCode = fails.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
