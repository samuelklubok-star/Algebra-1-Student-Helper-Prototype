/*
 * Builds five files from src/:
 *  - dist/algebra-step-checker.html  page content for a Claude Artifact (the host adds <html>, <head>, <body>)
 *  - dist/standalone.html            a complete page for any web host or for opening locally (AI coach off)
 *  - dist/teacher.html               the teacher page that server/index.js serves at /teacher (class totals)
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
 * review pages are read by people, comments included.
 * The dev page loads math.js with the <script> line copied from src/shell.html, so the math.js version stays
 * pinned in three places only (package.json, src/shell.html, test/e2e.js).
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
const bootWords = { old: { en: T.en['boot-old'], es: T.es['boot-old'] }, load: { en: T.en['boot-load'], es: T.es['boot-load'] }, wait: { en: T.en['boot-wait'], es: T.es['boot-wait'] } };
if (!bootWords.old.en || !bootWords.old.es || !bootWords.load.en || !bootWords.load.es || !bootWords.wait.en || !bootWords.wait.es) throw new Error('boot-old / boot-load / boot-wait missing in src/strings.js');
if (!src('boot.js').includes('/*@@BOOT_WORDS@@*/null')) throw new Error('placeholder /*@@BOOT_WORDS@@*/ missing in src/boot.js');
const bootCode = src('boot.js').replace('/*@@BOOT_WORDS@@*/null', () => JSON.stringify(bootWords));
// K11: one "Loading…" line in view from the first bytes, before the fonts and the stylesheet: fixed at the bottom edge
// (it takes no room, so removing it moves nothing), system colors (it keeps its contrast in light, dark and forced colors
// before the page's tokens exist), both languages until src/boot.js runs and narrows it to the page's language, gone on
// ready or when a message replaces it. A <noscript> rule in src/shell.html hides it with no JavaScript.
const escHtml = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bootLine = '<div id="boot-line" role="status" style="position: fixed; left: 0; right: 0; bottom: 0; z-index: 50; margin: 0; padding: .75rem 1rem; ' +
  'font: 1rem/1.4 system-ui, sans-serif; background: Canvas; color: CanvasText; border-top: .0625rem solid CanvasText;">' +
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
// the check-up (T3: src/diagnostic.js) the save code (T4: src/savecode.js) and the game layer
// (T5: src/game.js), "Find the mistake" (src/find.js, after src/steps.js, which it reads), "Read aloud" (src/speak.js:
// the words to speak and the choice of a voice on the device; after src/steps-config.js, which holds its numbers), "math
// words you can tap" (src/glossary.js: which words of a block get the dotted underline and what the popover says; after
// the engine, the page's data, which carries data/glossary.json, and src/steps-config.js), the "Quick review"
// (src/review.js: which done skills are due, the questions and the flow; after src/tree-config.js, the engine,
// src/diagnostic.js and src/steps.js, which it reads), "Today's session" (src/session.js: the plan of one session and
// its flow; right after src/steps-config.js, which holds its numbers and is all it reads), "Regents practice"
// (src/regents.js; its items and the reference sheet are in the page's data), the friendly look's line icons, small
// pictures and soft sounds (src/look-config.js, the one config file for the look's celebrations and sounds, then
// src/look-icons.js, src/look-art.js, src/sound.js: they read nothing), then the page logic. Every piece of
// data the modules read (the pool, the check-up items, the skill map, ...) is in scripts/page-data.js, never here.
// The student page's modules, in the order of the <script> blocks of src/shell.html: [placeholder, name, code].
const modules = [['ENGINE', 'engine.js'], ['PROBLEMS', 'problems.js'], ['STRINGS', 'strings.js'], ['SKILLS', 'skills (built from the skill map)', skillNames],
  ['TREE_CONFIG', 'tree-config.js'], ['PROGRESS', 'progress.js'], ['DIAGNOSTIC', 'diagnostic.js'], ['UNLOCK', 'unlock.js'], ['SAVECODE', 'savecode.js'], ['GAME', 'game.js'],
  ['EXPLORER_CONFIG', 'tree-explorer-config.js'], ['EXPLORER', 'tree-explorer.js'], ['STEPS_CONFIG', 'steps-config.js'], ['STEPS', 'steps.js'], ['SESSION', 'session.js'],
  ['SPEAK', 'speak.js'], ['GLOSSARY', 'glossary.js'], ['PICTURES_CONFIG', 'pictures-config.js'], ['PICTURES', 'pictures.js'], ['VISUALS', 'visuals.js'], ['EXAMPLES', 'examples.js'],
  ['EXPLORE', 'explore.js'], ['FADING', 'fading.js'], ['CLICKED', 'clicked.js'], ['WHICH', 'which.js'], ['FIND', 'find.js'], ['REVIEW', 'review.js'], ['REGENTS', 'regents.js'], ['LINK', 'link.js'],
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
const parts = { '/*@@CSS@@*/': src('style.css'), '/*@@PICTURES_CSS@@*/': src('pictures.css'), '/*@@EXPLORER_CSS@@*/': src('tree-explorer.css'),
  '/*@@BOOT@@*/': stripped[0].code + '\nStepCheckBoot.data(' + JSON.stringify(packed, null, 0).replace(/","/g, '",\n"') + ');',
  '/*@@START@@*/': 'StepCheckBoot.start();' };
modules.forEach((m, i) => { parts['/*@@' + m.slot + '@@*/'] = 'StepCheckBoot.add(' + JSON.stringify(m.name) + ', (function () {\n' + stripped[i + 1].code + '\n}));'; });
// K27: the full page (dist/full.html, the owner's link) is the same page with one ES5 line after src/look-config.js that
// turns core mode off; the student pages keep the config's own `core.on` (true). Nothing at run time switches it.
const lookAt = modules.findIndex((m) => m.slot === 'LOOK_CONFIG');
const fullParts = Object.assign({}, parts, { '/*@@LOOK_CONFIG@@*/': 'StepCheckBoot.add(' + JSON.stringify(modules[lookAt].name) + ', (function () {\n' + stripped[lookAt + 1].code +
  '\n(function (r) { if (r && r.StepCheckLookConfig && r.StepCheckLookConfig.core) r.StepCheckLookConfig.core.on = false; }(typeof self !== \'undefined\' ? self : this));\n}));' });
const fullHtml = fill(html, fullParts).replace('{{boot-line}}', () => bootLine);   // the same loading line (K11)
html = fill(html, parts);
if (html.split('{{boot-line}}').length !== 2) throw new Error('placeholder {{boot-line}} missing (or twice) in src/shell.html');
html = html.replace('{{boot-line}}', () => bootLine);
// The one Google Fonts <link> (with its two preconnects) lives in src/shell.html; the other pages get a copy of it in
// place of their <!--@@FONTS@@--> line, so every page asks for the same faces and weights.
const fontsTag = (src('shell.html').match(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+">/) || [])[0];
if (!fontsTag) throw new Error('the Google Fonts <link> lines were not found in shell.html');
const withFonts = (f) => {
  const t = src(f);
  if (t.split('<!--@@FONTS@@-->').length !== 2) throw new Error('placeholder <!--@@FONTS@@--> missing (or twice) in src/' + f);
  return t.replace('<!--@@FONTS@@-->', () => fontsTag);
};
// K24 / K25 / K26: the teacher page carries the names, levels and engine answers it needs (scripts/teacher-data.js), never
// src/problems.js (its hidden story equations, meaning-question keys and solutions), and src/link.js to write the links
const teacherData = '(function (root) { root.StepCheckTeacherData = ' + JSON.stringify(require('./scripts/teacher-data.js').build(), null, 0) + '; }(typeof self !== \'undefined\' ? self : this));';
const teacher = fill(withFonts('teacher.html'), { '/*@@CSS@@*/': src('style.css'), '/*@@TEACHER_CSS@@*/': src('teacher.css'), '/*@@TEACHER_DATA@@*/': teacherData, '/*@@LINK@@*/': src('link.js'), '/*@@WARMUP@@*/': src('warmup.js'), '/*@@TEACHER@@*/': src('teacher.js') });

// The dev page: the math.js line from shell.html, then the same engine and strings as the student page plus the pictures.
const mathjsTag = (src('shell.html').match(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@[0-9.]+\/lib\/browser\/math\.js"><\/script>/) || [])[0];
if (!mathjsTag) throw new Error('math.js <script> line not found in shell.html');
const devTemplate = withFonts('pictures-dev.html');
if (!devTemplate.includes('<!--@@MATHJS@@-->')) throw new Error('placeholder <!--@@MATHJS@@--> missing');
const dev = fill(devTemplate.replace('<!--@@MATHJS@@-->', () => mathjsTag), { '/*@@CSS@@*/': src('style.css'), '/*@@PICTURES_CSS@@*/': src('pictures.css'),
  '/*@@ENGINE@@*/': src('engine.js'), '/*@@STRINGS@@*/': src('strings.js'), '/*@@PICTURES_CONFIG@@*/': src('pictures-config.js'),
  '/*@@PICTURES@@*/': src('pictures.js'), '/*@@DEV@@*/': src('pictures-dev.js') });

// The skill tree explorer: its data built from the real files once, here (the engine names each hand-written problem's
// planted mistake now, so the page needs no math.js), then the real progress rules (src/tree-config.js,
// src/progress.js, src/game.js) for the student preview, the explorer's config and the explorer.
const explorerData = '(function (root) { root.StepCheckTreeExplorerData = ' + JSON.stringify(require('./scripts/tree-explorer-data.js').build(), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
const explorer = fill(withFonts('tree-explorer.html'), { '/*@@CSS@@*/': src('style.css'), '/*@@EXPLORER_CSS@@*/': src('tree-explorer.css'),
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
fs.writeFileSync(path.join(__dirname, 'dist', 'pictures-dev.html'), dev);
fs.writeFileSync(path.join(__dirname, 'dist', 'tree-explorer.html'), explorer);
// sizes in bytes as written (UTF-8), not characters: the math signs and the Spanish words take more than one byte
const kb = (text) => (Buffer.byteLength(text, 'utf8') / 1024).toFixed(1) + ' KB';
console.log('built dist/algebra-step-checker.html (' + kb(html) + '), dist/standalone.html (' + kb(standalone) + '), dist/full.html (core off), dist/teacher.html (' + kb(teacher) + '), dist/pictures-dev.html (' + kb(dev) + ') and dist/tree-explorer.html (' + kb(explorer) + ')');
console.log('student page: ' + pageData.length + ' data pieces packed (' + kb(JSON.stringify(pageData.map((d) => d.value)).slice(1, -1)) + ' of JSON as ' + kb(Object.values(packed).join('')) + ' of text), ' + (commentsSaved / 1024).toFixed(1) + ' KB of comments left out of ' + stripped.filter((r) => r.stripped).length + ' of ' + stripped.length + ' code files');
