/*
 * Builds five files from src/:
 *  - dist/algebra-step-checker.html  page content for a Claude Artifact (the host adds <html>, <head>, <body>)
 *  - dist/standalone.html            a complete page for any web host or for opening locally (AI coach off)
 *  - dist/teacher.html               the teacher page that server/index.js serves at /teacher (class totals, "What to
 *                                    reteach tomorrow" with its warm-ups and their answers worked out here, "Make a
 *                                    link for my class", which loads math.js, with its SRI hash, only for a worksheet,
 *                                    then runs the engine it carries, and "Read a card code", src/cardcode.js)
 *  - dist/pictures-dev.html          the hidden dev page for reviewing the visual models (src/pictures*.js):
 *                                    not linked from any page and not served by server/index.js
 *  - dist/tree-explorer.html         the skill tree explorer (src/tree-explorer*): an audit mockup of a redesigned
 *                                    skill tree with the skill map, the problems and the content counts inline
 *                                    (scripts/tree-explorer-data.js), no math.js; noindex, linked from no page
 * The student page (the first two files) is built for size and speed (docs/page-size.md):
 *  - its data (scripts/page-data.js lists the pieces) is gzipped with Node's own zlib and written as base64 text; the
 *    page's first script (src/boot.js) unpacks it with the browser's DecompressionStream;
 *  - each module of src/ is wrapped in one function that src/boot.js runs when the data is ready, in the order of the
 *    <script> blocks of src/shell.html, the order they always ran in;
 *  - the comments are taken out of the page's own code (scripts/strip-comments.js: V8 itself confirms, file by file, that
 *    the program is the same; a file it cannot confirm is left as it is). The code is not compressed or minified.
 * The teacher page and the two review pages are built as before: they do not carry the student page's data, and the
 * review pages are read by people, comments included (the teacher page's copy of the engine, its config and
 * src/links.js is the student page's, without comments).
 * The dev page loads math.js with the <script> line copied from src/shell.html, and the teacher page with its address
 * (and an SRI hash of node_modules' copy), so the math.js version stays pinned in three places only (package.json,
 * src/shell.html, test/e2e.js).
 */
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const PD = require('./scripts/page-data.js');
const strip = require('./scripts/strip-comments.js');

// the page's own comments (<!-- -->) are notes for whoever edits src/shell.html: they stay there. The template holds only
// placeholders inside its <script> and <style> blocks, so nothing but HTML comments can match here.
let html = src('shell.html').replace(/[ \t]*<!--[\s\S]*?-->\n?/g, '');
// the icons in the page's own frame ({{icon:name}} in src/shell.html: the two main tabs) are drawn from src/look-icons.js,
// the same set the page draws by script, so they show before the scripts run
const Icons = require('./src/look-icons.js');
html = html.replace(/\{\{icon:([a-z-]+)\}\}/g, (m, name) => {
  const d = Icons.svg(name);
  if (!d) throw new Error('unknown icon in shell.html: ' + name);
  return '<svg viewBox="' + d.viewBox + '" width="1.25em" height="1.25em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" class="icon icon--' + name + '">' +
    d.paths.map((p) => '<path d="' + p.d + '"' + (p.fill ? ' fill="' + p.fill + '"' : '') + '/>').join('') + '</svg>';
});
// The page's data, packed (scripts/page-data.js): { global name: base64 of the gzipped JSON }. The skill names for the
// teacher view ({ id: name }) and each skill's prerequisites used to be written a second time beside the skill map; the
// page now builds both from window.StepCheckSkillMap (the SKILLS block below, at the place they were always defined).
const pageData = PD.values();
const packed = {};
pageData.forEach((d) => { packed[d.name] = PD.pack(d.value); });
const skillNames = '(function (root) { var names = {}, pre = {}; (root.StepCheckSkillMap || []).forEach(function (s) { names[s.id] = s.name; ' +
  'if ((s.prerequisites || []).length) pre[s.id] = s.prerequisites; }); root.StepCheckSkills = names; root.StepCheckSkillPrereqs = pre; ' +
  '}(typeof self !== \'undefined\' ? self : this));';
// The messages of src/boot.js (the two failures and "Loading…"), from src/strings.js (which has not run when they are needed).
const T = require('./src/strings.js');
const bootWords = { old: { en: T.en['boot-old'], es: T.es['boot-old'] }, load: { en: T.en['boot-load'], es: T.es['boot-load'] }, wait: { en: T.en['boot-wait'], es: T.es['boot-wait'] },
  // step Q10: the watchdog's message is the one src/app.js shows when math.js did not load, with its button; how long it
  // waits is src/look-config.js boot.mathWaitMs
  math: { en: T.en['no-math'], es: T.es['no-math'] }, again: { en: T.en['no-math-reload'], es: T.es['no-math-reload'] }, mathWaitMs: require('./src/look-config.js').boot.mathWaitMs,
  title: ['en', 'es'].reduce((o, l) => Object.assign(o, { [l]: ['title-a', 'title-b', 'title-c'].map((k) => T[l][k]) }), {}) };   // (step Q8: the title in the page's language while it loads)
if (!bootWords.old.en || !bootWords.old.es || !bootWords.load.en || !bootWords.load.es || !bootWords.wait.en || !bootWords.wait.es) throw new Error('boot-old / boot-load / boot-wait missing in src/strings.js');
if (!bootWords.math.en || !bootWords.math.es || !bootWords.again.en || !bootWords.again.es || !(bootWords.mathWaitMs > 0)) throw new Error('no-math / no-math-reload missing in src/strings.js, or boot.mathWaitMs in src/look-config.js');
if (!src('boot.js').includes('/*@@BOOT_WORDS@@*/null')) throw new Error('placeholder /*@@BOOT_WORDS@@*/ missing in src/boot.js');
const bootCode = src('boot.js').replace('/*@@BOOT_WORDS@@*/null', () => JSON.stringify(bootWords));
// The loading frame (K11; step Q10): from the first bytes, before the fonts and the stylesheet, the page is its own desk
// color with one "Loading…" line in the middle; when the top bar arrives its title joins it, and nothing else of the page
// shows until src/app.js has decided the first screen (StepCheckBoot.shown() in src/boot.js, or a message that the page
// cannot start). Before, the empty Practice sheet and its dead tabs flashed for a few seconds and then became the check-up.
//   the class is-booting on <html> does the hiding. A line of script puts it there, so a page with no JavaScript is as it
//   was (and the <noscript> rule of src/shell.html takes the line away)
//   the colors are the tokens --desk and --ink of src/style.css; the values after the comma are those tokens' own, read
//   from the stylesheet here, for the moment before it has arrived. Forced colors replace both
//   the line is fixed (it takes no room, so its going moves nothing), in both languages until src/boot.js narrows it
//   the tools of the top bar keep their room (visibility), so the bar has its height from the start; on a phone they can
//   wrap under the title when the fonts come, so there they wait with the rest and the title stays where it is
//   (480 px and narrower: they keep their room there too, in step Q8's fixed places, src/style.css)
//   the title waits for the start script, which writes it in the page's language and marks the line with that language
//   (step Q8: on a busy device the browser could paint the English title of a Spanish page for a frame or two first)
const escHtml = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DT = require('./scripts/design-tokens.js');
const bootColors = (mode) => { const t = DT.theme(DT.load(), mode, 'teal'); if (!DT.isHex(t.desk) || !DT.isHex(t.ink)) throw new Error('the tokens --desk and --ink were not read from src/style.css'); return 'background: var(--desk, ' + t.desk + '); color: var(--ink, ' + t.ink + ');'; };
const bootLine = '<script>document.documentElement.className += " is-booting";</script>\n<style id="boot-css">\n' +
  '.is-booting { ' + bootColors('light') + ' }\n@media (prefers-color-scheme: dark) { .is-booting { ' + bootColors('dark') + ' } }\n' +
  '#boot-line { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 50; display: flex; align-items: center; justify-content: center; gap: .4em; margin: 0; padding: 1rem; font: 1.25rem/1.4 system-ui, sans-serif; }\n' +
  '#boot-line[hidden] { display: none; }\n' +
  '.is-booting .page > *:not(.masthead):not(.boot-msg), .is-booting .masthead .views, .is-booting .masthead .lede { display: none !important; }\n' +
  '.is-booting #boot-line:not([lang]) ~ .page .masthead h1 { visibility: hidden; }\n' +
  '.is-booting .masthead .masthead__top { visibility: hidden; }\n@media (max-width: 39.99rem) { .is-booting .masthead .masthead__tools { display: none; } }\n</style>\n' +
  '<div id="boot-line" role="status">' +
  escHtml(bootWords.wait.en) + '<span aria-hidden="true"> · </span><span lang="es">' + escHtml(bootWords.wait.es) + '</span></div>';
function fill(template, parts) {
  for (const [k, v] of Object.entries(parts)) {
    if (/<\/script/i.test(v) || /<\/style/i.test(v)) throw new Error('closing tag inside ' + k);
    if (!template.includes(k)) throw new Error('placeholder ' + k + ' missing');
    template = template.replace(k, () => v);
  }
  return template;
}
// The student page: the engine, problems, words and skill names, then the pictures (V2 explore mode, "Explore with
// pictures": src/pictures-config.js, src/pictures.js, src/explore.js and src/pictures.css), the "Like terms practice"
// path and the "did it click" record (V4: src/fading.js, src/clicked.js), the skill tree (T1: src/tree-config.js and the
// whole skill map as window.StepCheckSkillMap; Part A: drawn by the explorer's student mode, src/tree-explorer-config.js,
// src/tree-explorer.js and src/tree-explorer.css, which build their model from that map in the browser, so nothing is
// inlined twice) its progress (T2: src/progress.js) and
// the check-up (T3: src/diagnostic.js) the save code (T4: src/savecode.js), the card code (ideas step 6:
// src/cardcode.js, the closed hand-off card as a short code and its one renderer; after src/savecode.js) and the game layer
// (T5: src/game.js), "What is it asking?" (src/asking.js, step-asking: after the engine, src/strings.js and src/steps.js,
// which it reads), "Find the mistake" (src/find.js, after src/steps.js, which it reads), "I get lost here" (src/lost.js:
// the panel under a worked example's line; after src/steps.js, which it reads), "Read aloud" (src/speak.js:
// the words to speak and the choice of a voice on the device; after src/steps-config.js, which holds its numbers), "math
// words you can tap" (src/glossary.js: which words of a block get the dotted underline and what the popover says; after
// the engine, the page's data, which carries data/glossary.json, and src/steps-config.js), the "Quick review"
// (src/review.js: which done skills are due, the questions and the flow; after src/tree-config.js, the engine,
// src/diagnostic.js and src/steps.js, which it reads), "Today's session" (src/session.js: the plan of one session and
// its flow; right after src/steps-config.js, which holds its numbers and is all it reads), teacher links (src/links.js:
// ?skill=, ?standard=, ?set= turned into problem ids; after src/steps-config.js), the print pack (src/printpack.js: fresh
// problems for paper and their answers; after src/steps-config.js), the adult brief (src/brief.js: the teacher view's
// few lines about the flagged line; reads the engine and src/steps.js when called), "Regents practice"
// (src/regents.js; its items and the reference sheet are in the page's data), the friendly look's line icons, small
// pictures and soft sounds (src/look-config.js, the one config file for the look's celebrations and sounds, then
// src/look-icons.js, src/look-art.js, src/sound.js: they read nothing), then the page logic. Every piece of
// data the modules read (the pool, the check-up items, the skill map, ...) is in scripts/page-data.js, never here.
// The student page's modules, in the order of the <script> blocks of src/shell.html: [placeholder, name, code].
const modules = [['ENGINE', 'engine.js'], ['PROBLEMS', 'problems.js'], ['STRINGS', 'strings.js'], ['SKILLS', 'skills (built from the skill map)', skillNames],
  ['TREE_CONFIG', 'tree-config.js'], ['PROGRESS', 'progress.js'], ['DIAGNOSTIC', 'diagnostic.js'], ['UNLOCK', 'unlock.js'], ['SAVECODE', 'savecode.js'], ['CARDCODE', 'cardcode.js'], ['GAME', 'game.js'],
  ['EXPLORER_CONFIG', 'tree-explorer-config.js'], ['EXPLORER', 'tree-explorer.js'], ['STEPS_CONFIG', 'steps-config.js'], ['STEPS', 'steps.js'], ['ASKING', 'asking.js'], ['SESSION', 'session.js'], ['LINKS', 'links.js'], ['PRINT', 'printpack.js'], ['BRIEF', 'brief.js'],
  ['SPEAK', 'speak.js'], ['GLOSSARY', 'glossary.js'], ['PICTURES_CONFIG', 'pictures-config.js'], ['PICTURES', 'pictures.js'], ['VISUALS', 'visuals.js'], ['EXAMPLES', 'examples.js'],
  ['EXPLORE', 'explore.js'], ['FADING', 'fading.js'], ['CLICKED', 'clicked.js'], ['WHICH', 'which.js'], ['FIND', 'find.js'], ['LOST', 'lost.js'], ['REVIEW', 'review.js'], ['STUDY', 'study.js'], ['REGENTS', 'regents.js'],
  ['LOOK_CONFIG', 'look-config.js'], ['LOOK_ICONS', 'look-icons.js'], ['LOOK_ART', 'look-art.js'], ['SOUND', 'sound.js'], ['APP', 'app.js']].map(([slot, name, code]) => ({ slot, name, code: code || src(name) }));
// the order above must be the order of the page: a module moved in src/shell.html is moved here too
const slotOrder = (html.match(/\/\*@@[A-Z_]+@@\*\//g) || []).map((m) => m.slice(4, -4)).filter((k) => !/CSS$/.test(k) && k !== 'BOOT' && k !== 'START');
if (slotOrder.join(' ') !== modules.map((m) => m.slot).join(' ')) throw new Error('the modules in build.js are not in the order of src/shell.html: ' + slotOrder.join(' '));
// Comments out of the page's own code (never out of the copies the other pages get). scripts/strip-comments.js gives a
// file back untouched when V8 does not confirm the program is the same; say so, because the page is then bigger.
const stripped = strip.safeStripAll([bootCode].concat(modules.map((m) => m.code)));
stripped.forEach((r, i) => { if (!r.stripped) console.warn('comments kept in ' + (i ? modules[i - 1].name : 'boot.js') + ': ' + r.why); });
const commentsSaved = stripped.reduce((n, r) => n + r.saved, 0);
// each module is one function for src/boot.js to run when the data is ready (in parentheses, so the browser compiles it
// once, as it did when it was a script of its own)
// The stylesheets go into the pages without their comments (scripts/strip-css.js, a tokenizer that leaves strings and
// url(…) alone; test/build.js checks the stripped sheet has the very same tokens as the source)
const STRIP_CSS = require('./scripts/strip-css.js');
const css = (f) => STRIP_CSS.strip(src(f));
const parts = { '/*@@CSS@@*/': css('style.css'), '/*@@PICTURES_CSS@@*/': css('pictures.css'), '/*@@EXPLORER_CSS@@*/': css('tree-explorer.css'),
  '/*@@BOOT@@*/': stripped[0].code + '\nStepCheckBoot.data(' + JSON.stringify(packed, null, 0).replace(/","/g, '",\n"') + ');',
  '/*@@START@@*/': 'StepCheckBoot.start();' };
modules.forEach((m, i) => { parts['/*@@' + m.slot + '@@*/'] = 'StepCheckBoot.add(' + JSON.stringify(m.name) + ', (function () {\n' + stripped[i + 1].code + '\n}));'; });
// K27: the full page (dist/full.html, the owner's link) is the same page with one ES5 line after src/look-config.js that
// turns core mode off; the student pages keep the config's own `core.on` (false since December 18, 2026: the full app). Nothing at run time switches it.
const lookAt = modules.findIndex((m) => m.slot === 'LOOK_CONFIG');
const fullParts = Object.assign({}, parts, { '/*@@LOOK_CONFIG@@*/': 'StepCheckBoot.add(' + JSON.stringify(modules[lookAt].name) + ', (function () {\n' + stripped[lookAt + 1].code +
  '\n(function (r) { if (r && r.StepCheckLookConfig && r.StepCheckLookConfig.core) r.StepCheckLookConfig.core.on = false; }(typeof self !== \'undefined\' ? self : this));\n}));' });
const fullHtml = fill(html, fullParts).replace('{{boot-line}}', () => bootLine);   // the same loading line (K11)
html = fill(html, parts);
if (html.split('{{boot-line}}').length !== 2) throw new Error('placeholder {{boot-line}} missing (or twice) in src/shell.html');
html = html.replace('{{boot-line}}', () => bootLine);
// The one Google Fonts <link> (with its two preconnects) lives in src/shell.html; the other pages get a copy of it in
// place of their <!--@@FONTS@@--> line, so every page asks for the same faces and weights.
const fontsTag = (src('shell.html').match(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n<link rel="stylesheet" media="print" onload="this\.media='all'" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+">/) || [])[0];
if (!fontsTag) throw new Error('the Google Fonts <link> lines were not found in shell.html');
const withFonts = (f) => {
  const t = src(f);
  if (t.split('<!--@@FONTS@@-->').length !== 2) throw new Error('placeholder <!--@@FONTS@@--> missing (or twice) in src/' + f);
  return t.replace('<!--@@FONTS@@-->', () => fontsTag);
};
// K24 / K25 / K26: the teacher page carries the names, levels and engine answers it needs (scripts/teacher-data.js), never
// src/problems.js (its hidden story equations, meaning-question keys and solutions); its links are written with
// src/links.js (below), the student page's own rules
const teacherData = '(function (root) { root.StepCheckTeacherData = ' + JSON.stringify(require('./scripts/teacher-data.js').build(), null, 0) + '; }(typeof self !== \'undefined\' ? self : this));';
// The math.js line of the student page: the dev page and the teacher page copy it, so its version is pinned in one place
// of the pages (src/shell.html)
const mathjsTag = (src('shell.html').match(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@[0-9.]+\/lib\/browser\/math\.js"><\/script>/) || [])[0];
if (!mathjsTag) throw new Error('math.js <script> line not found in shell.html');
// The teacher page: class totals, and "Make a link for my class" (ideas step 2), which reads typed problems with the
// engine in the teacher's browser (math.js, the engine's config and the engine, without their comments as on the student
// page, then src/links.js and the lists it offers, scripts/link-maker-data.js). The worksheet is never sent anywhere.
const strippedOf = {};
modules.forEach((m, i) => { strippedOf[m.name] = stripped[i + 1].code; });
const linkMakerData = '(function (root) { root.StepCheckLinkMaker = ' + JSON.stringify(require('./scripts/link-maker-data.js').build(), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
// The teacher page loads math.js only when the teacher picks "My own worksheet" (src/teacher.js lkEngine adds the
// <script> then), so the dashboard, which holds the class's key in its address, runs no code from the CDN; the
// <script> it adds carries the file's SRI hash (integrity, crossorigin="anonymous"), worked out here from the pinned copy
// in node_modules, which is the file the CDN serves for that version (npm's own files).
const mathjsSrc = mathjsTag.match(/src="([^"]+)"/)[1];
const mathjsVersion = (mathjsSrc.match(/mathjs@([0-9.]+)\//) || [])[1];
const mathjsFile = path.join(__dirname, 'node_modules', 'mathjs', 'lib', 'browser', 'math.js');
const mathjsPkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'node_modules', 'mathjs', 'package.json'), 'utf8'));
if (mathjsPkg.version !== mathjsVersion) throw new Error('node_modules has mathjs ' + mathjsPkg.version + ', src/shell.html loads ' + mathjsVersion + ': run npm ci');
const mathjsRef = '(function (root) { root.StepCheckMathJs = ' + JSON.stringify({ src: mathjsSrc, integrity: 'sha384-' + require('crypto').createHash('sha384').update(fs.readFileSync(mathjsFile)).digest('base64') }) +
  '; }(typeof self !== \'undefined\' ? self : this));';
// the engine, run by src/teacher.js once math.js is there (the engine reads window.math as it starts)
const teacherEngine = '(function (root) { root.StepCheckTeacherEngine = function () {\n' + strippedOf['engine.js'] + '\n}; }(typeof self !== \'undefined\' ? self : this));';
// "What to reteach tomorrow" (ideas step 4): the top mistake types of the class totals with their warm-up questions,
// whose answers the engine works out here, once (scripts/reteach-data.js), so the dashboard needs no math.js for them;
// the rules are src/reteach.js (a teacher-page module, with its comments as the page's own code is)
const reteachData = '(function (root) { root.StepCheckReteachData = ' + JSON.stringify(require('./scripts/reteach-data.js').build(), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
// "Read a card code" (ideas step 6): the save code's module (the card code numbers skills by its frozen list), the card
// code's (its decoder and the renderer the student page draws the closed card with) and every skill's English name
// (data/skills.json), so a card typed in is drawn here, in the browser, with the student page's words
const skillMap = require('./data/skills.json');
const teacherSkillNames = '(function (root) { root.StepCheckSkills = ' + JSON.stringify(Object.fromEntries((Array.isArray(skillMap) ? skillMap : skillMap.skills).map((s) => [s.id, s.name])), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
// what the student page at / (dist/standalone.html) does: core on or off, and whether it makes card codes and reads
// ?unit= (the rule of src/app.js featureOn: on with core off; with core on, kept with every id it needs). The teacher
// page hides or words its card code reader and the maker's Unit by it, so it never promises what that page doesn't do.
const lookCfg = require('./src/look-config.js');
const corePage = (lookCfg && lookCfg.core) || { on: false, keep: [], needs: {} };
const coreFeature = (id, seen) => {
  if (!corePage.on) return true;
  if ((corePage.keep || []).indexOf(id) < 0) return false;
  seen = seen || {}; if (seen[id]) return true; seen[id] = true;
  return ((corePage.needs || {})[id] || []).every((n) => coreFeature(n, seen));
};
const studentPage = '(function (root) { root.StepCheckStudentPage = ' + JSON.stringify({ core: !!corePage.on, cardcode: coreFeature('cardcode'), pacing: coreFeature('pacing'), find: coreFeature('find') }) +
  '; }(typeof self !== \'undefined\' ? self : this));';
// the class plan (step T2): the made-up sample class (scripts/sample-class.js, the same on every build), the two rules of
// the student page's teacher card it shares (src/tree-config.js: stuck, the same mistake) and the questions it prints
const treeCfg = require('./src/tree-config.js'), handoffCfg = treeCfg.handoff || treeCfg.progress.handoff;
const sampleClass = '(function (root) { root.StepCheckSampleClass = ' + JSON.stringify(require('./scripts/sample-class.js').build()) +
  '; root.StepCheckTeacherRules = ' + JSON.stringify({ stuck: treeCfg.progress.stuck, sameMistake: handoffCfg.sameMistake, answerGuessing: handoffCfg.answerGuessing }) +
  '; root.StepCheckCheckinData = ' + JSON.stringify(require('./scripts/checkin-data.js').build()) + '; }(typeof self !== \'undefined\' ? self : this));';
const teacherTemplate = withFonts('teacher.html');
const teacher = fill(teacherTemplate, { '/*@@CSS@@*/': css('style.css'), '/*@@TEACHER_CSS@@*/': css('teacher.css'), '/*@@MATHJS_REF@@*/': mathjsRef,
  '/*@@STEPS_CONFIG@@*/': strippedOf['steps-config.js'], '/*@@ENGINE@@*/': teacherEngine, '/*@@TEACHER_DATA@@*/': teacherData, '/*@@WARMUP@@*/': src('warmup.js'),
  '/*@@LINKS@@*/': strippedOf['links.js'], '/*@@LINK_DATA@@*/': linkMakerData, '/*@@RETEACH@@*/': src('reteach.js'), '/*@@RETEACH_DATA@@*/': reteachData,
  '/*@@SAVECODE@@*/': strippedOf['savecode.js'], '/*@@CARDCODE@@*/': strippedOf['cardcode.js'], '/*@@SKILL_NAMES@@*/': teacherSkillNames,
  '/*@@STUDENT_PAGE@@*/': studentPage, '/*@@TEACHER@@*/': src('teacher.js'),
  '/*@@PROGRESS_CONFIG@@*/': src('teacher-progress-config.js'), '/*@@PROGRESS@@*/': src('teacher-progress.js'), '/*@@SAMPLE_CLASS@@*/': sampleClass, '/*@@TEACHER_PLAN@@*/': src('teacher-plan.js'),
  '/*@@TEACHER_CHARTS@@*/': src('teacher-charts.js'), '/*@@TEACHER_VIEWS@@*/': src('teacher-views.js') });

// The dev page: the math.js line from shell.html, then the same engine and strings as the student page plus the pictures.
const devTemplate = withFonts('pictures-dev.html');
if (!devTemplate.includes('<!--@@MATHJS@@-->')) throw new Error('placeholder <!--@@MATHJS@@--> missing');
const dev = fill(devTemplate.replace('<!--@@MATHJS@@-->', () => mathjsTag), { '/*@@CSS@@*/': css('style.css'), '/*@@PICTURES_CSS@@*/': css('pictures.css'),
  '/*@@ENGINE@@*/': src('engine.js'), '/*@@STRINGS@@*/': src('strings.js'), '/*@@PICTURES_CONFIG@@*/': src('pictures-config.js'),
  '/*@@PICTURES@@*/': src('pictures.js'), '/*@@DEV@@*/': src('pictures-dev.js') });

// The skill tree explorer: its data built from the real files once, here (the engine names each hand-written problem's
// planted mistake now, so the page needs no math.js), then the real progress rules (src/tree-config.js,
// src/progress.js, src/game.js) for the student preview, the explorer's config and the explorer.
const explorerData = '(function (root) { root.StepCheckTreeExplorerData = ' + JSON.stringify(require('./scripts/tree-explorer-data.js').build(), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
const explorer = fill(withFonts('tree-explorer.html'), { '/*@@CSS@@*/': css('style.css'), '/*@@EXPLORER_CSS@@*/': css('tree-explorer.css'),
  '/*@@TREE_CONFIG@@*/': src('tree-config.js'), '/*@@PROGRESS@@*/': src('progress.js'), '/*@@GAME@@*/': src('game.js'),
  '/*@@EXPLORER_CONFIG@@*/': src('tree-explorer-config.js'), '/*@@DATA@@*/': explorerData, '/*@@EXPLORER@@*/': src('tree-explorer.js') });

// K11: the standalone's head holds only the meta tags and the title; the body starts with the loading line, then the
// fonts, the stylesheet and the page (content before a stylesheet in the body is drawn right away)
const split = html.indexOf('</title>') + '</title>'.length;
if (split < '</title>'.length) throw new Error('</title> not found in shell.html');
const standalone = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
  html.slice(0, split) + '</head>\n<body>\n' + html.slice(split) + '</body>\n</html>\n';

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'algebra-step-checker.html'), html);
fs.writeFileSync(path.join(__dirname, 'dist', 'standalone.html'), standalone);
const fullSplit = fullHtml.indexOf('</title>') + '</title>'.length;   // the same head as the standalone (K11), so the two differ by one line (K27)
fs.writeFileSync(path.join(__dirname, 'dist', 'full.html'), '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
  fullHtml.slice(0, fullSplit) + '</head>\n<body>\n' + fullHtml.slice(fullSplit) + '</body>\n</html>\n');
fs.writeFileSync(path.join(__dirname, 'dist', 'teacher.html'), teacher);

// Trial step 1, no third party (scripts/self-host.js): the same student page with its fonts and math.js from the host
// itself, so no outside host sees a student and a school's web filter can't block half the page.
//   dist/school/          the folder a static host serves as it is: index.html (school mode on: no AI coach, no photo
//                         reader, no teacher view), math.js, fonts/*.woff2, and fonts.css (the font rules server/index.js
//                         puts in the pages it sends, which then load /math.js and /fonts/ from this folder)
//   dist/school-teacher.html  the teacher's copy: the same page in one file (fonts and math.js inside), school mode on
//                         and the teacher view's switch kept; it stays on the teacher's own device, never on the host
const SH = require('./scripts/self-host.js');
const { schoolHtml } = require('./server/index.js');
const shellFaces = SH.googleFaces((fontsTag.match(/href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/) || [])[1]);
SH.FACES.forEach((f) => {
  if (String(shellFaces[f.family]) !== String(f.weights)) throw new Error('scripts/self-host.js FACES: ' + f.family + ' ' + f.weights + ', src/shell.html asks Google Fonts for ' + shellFaces[f.family]);
});
if (Object.keys(shellFaces).length !== SH.FACES.length) throw new Error('scripts/self-host.js FACES do not list every face src/shell.html loads');
const schoolDir = path.join(__dirname, 'dist', 'school');
fs.rmSync(schoolDir, { recursive: true, force: true });
fs.mkdirSync(path.join(schoolDir, 'fonts'), { recursive: true });
const schoolAssets = SH.assets();
Object.keys(schoolAssets).forEach((f) => fs.writeFileSync(path.join(schoolDir, f), schoolAssets[f]));
fs.writeFileSync(path.join(schoolDir, 'fonts.css'), SH.fontCss({ fonts: 'fonts/' }));
const schoolIndex = schoolHtml(SH.page(standalone, { fonts: 'fonts/', mathjs: 'math.js' }));
fs.writeFileSync(path.join(schoolDir, 'index.html'), schoolIndex);
const teacherCopy = SH.teacherCopy(schoolHtml(SH.page(standalone, { inline: true })));
fs.writeFileSync(path.join(__dirname, 'dist', 'school-teacher.html'), teacherCopy);
fs.writeFileSync(path.join(__dirname, 'dist', 'pictures-dev.html'), dev);
fs.writeFileSync(path.join(__dirname, 'dist', 'tree-explorer.html'), explorer);
// sizes in bytes as written (UTF-8), not characters: the math signs and the Spanish words take more than one byte
const kb = (text) => (Buffer.byteLength(text, 'utf8') / 1024).toFixed(1) + ' KB';
console.log('built dist/algebra-step-checker.html (' + kb(html) + '), dist/standalone.html (' + kb(standalone) + '), dist/full.html (core off), dist/teacher.html (' + kb(teacher) + '), dist/pictures-dev.html (' + kb(dev) + ') and dist/tree-explorer.html (' + kb(explorer) + ')');
console.log('no third party: dist/school/ (index.html ' + kb(schoolIndex) + ', math.js, ' + (Object.keys(schoolAssets).length - 1) + ' font files) and dist/school-teacher.html (' + kb(teacherCopy) + ')');
console.log('student page: ' + pageData.length + ' data pieces packed (' + kb(JSON.stringify(pageData.map((d) => d.value)).slice(1, -1)) + ' of JSON as ' + kb(Object.values(packed).join('')) + ' of text), ' + (commentsSaved / 1024).toFixed(1) + ' KB of comments left out of ' + stripped.filter((r) => r.stripped).length + ' of ' + stripped.length + ' code files');
